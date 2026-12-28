// Starts everything: loads the scene, then connects scrolling, clicking and the interface.
import { content } from './content.js';
import { UI, dial } from './ui.js';

const params = new URLSearchParams(location.search);
// Less movement for people whose system asks for it, unless they switched it back on here.
const memory = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const systemCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const calm = params.has('calm') || (systemCalm && memory.get('motion') !== 'on');
const ui = new UI({ calm, systemCalm });
const gauge = dial();
gauge.turn(0);
document.querySelector('.arrival').prepend(gauge.box);

const start = async () => {
  const [{ LoadingManager }, { World }, { livingRoom }, { favouritesRoom }, { workshopRoom }, { studyRoom }, { lobbyRoom }, { basementRoom }, { Robot }, { RecordPlayer, Ambience }] = await Promise.all([
    import('three'), import('./scene/world.js'), import('./rooms/living.js'), import('./rooms/favourites.js'), import('./rooms/workshop.js'), import('./rooms/study.js'), import('./rooms/lobby.js'), import('./rooms/basement.js'), import('./robot.js'), import('./audio.js'),
  ]);
  const manager = new LoadingManager();
  const loaded = new Promise((resolve) => { manager.onLoad = resolve; });
  manager.onProgress = (_, done, total) => { gauge.turn(done / total); };
  await Promise.all(['700 40px "Josefin Sans"', '40px "Tilt Neon"'].map((f) => document.fonts.load(f)));

  // ?scene=night (or sunrise, day, sunset) opens the site in that scene
  const wanted = ['sunrise', 'day', 'sunset', 'night'].includes(params.get('scene')) ? params.get('scene') : 'auto';
  const world = new World(document.getElementById('scene'), {
    content, manager, calm, scene: wanted,
    rooms: { about: livingRoom, favourites: favouritesRoom, workshop: workshopRoom, now: studyRoom, lobby: lobbyRoom, basement: basementRoom },
  });

  let choice = wanted;
  ui.showScene(choice, world.daylight.name);
  ui.on('scene', (key) => { choice = key; world.setScene(key); ui.showScene(key, world.daylight.name); });

  ui.on('motion', (on) => { world.calm = ui.calm = !on; memory.set('motion', on ? 'on' : 'off'); });

  const resize = () => world.resize(innerWidth, innerHeight, ui.freeArea());
  addEventListener('resize', resize);
  resize();

  /* Spinel */
  const sound = new Ambience();
  const robot = new Robot(world, { say: (text, seconds) => { ui.say(text, seconds); sound.play('chirp'); }, lines: content.robot });
  ui.on('floor', (id) => { robot.arrive(id); sound.play('ding'); });
  ui.on('ride', (i) => { if (world.rig.cellar) up(); world.lookCloser(null); world.ride(i); });
  ui.on('sound', () => { sound.toggle(!sound.on); ui.showSound(sound.on); memory.set('sound', sound.on ? 'on' : 'off'); sound.play('ding'); });
  // browsers only allow sound after a click or key press
  if (memory.get('sound') === 'on') {
    const wake = (e) => { removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); if (!sound.on && !e.target.closest?.('.sound')) { sound.toggle(true); ui.showSound(true); } };
    addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  }
  const counts = {};
  const reply = (key, seconds = 3) => { const t = [content.robot[key]].flat(); counts[key] = (counts[key] ?? -1) + 1; robot.idle = 0; robot.say(t[counts[key] % t.length], seconds); };

  /* the hidden floor */
  let moving = false;
  const lift = async (below) => {
    if (moving || world.rig.cellar === below) return;
    moving = true;
    world.lookCloser(null); gauge.turn(below ? -0.12 : 0);
    await ui.doors(true);
    world.setCellar(below); ui.cellar(below);
    if (below) { robot.feel('wide', 3); if (!robot.greeted.has('basement')) { robot.greeted.add('basement'); reply('basement', 5); } }
    sound.play('ding');
    await ui.doors(false);
    moving = false;
  };
  const up = () => lift(false);
  ui.on('up', up);
  let typed = '';
  addEventListener('keydown', (e) => { if (e.key.length === 1) typed = (typed + e.key.toLowerCase()).slice(-6); if (typed === 'spinel') { typed = ''; lift(true); } });

  /* the record player */
  const music = new RecordPlayer(content.favourites.record.file);
  const room = world.rooms.favourites, record = 3;
  let playing = false;
  const lookAt = (key) => world.lookCloser({ ...room.focus[key], stop: record });
  const toggleRecord = async () => {
    playing = !playing;
    ui.setPlaying(playing); room.setPlaying(playing);
    if (!playing) { music.stop(); world.lookCloser(null); return; }
    lookAt('record');
    if (!(await music.start())) robot.say(content.robot.noRecord, 5);
  };
  // the cases unfold from the shelf, and the list in the panel follows along
  const openShelf = (key) => { robot.idle = 0; ui.quiet(); lookAt('shelf'); ui.shelf(key, true); ui.choose(room.cases.show(key)); sound.play('flap'); };
  const chosen = (i) => { if (i < 0) return; robot.idle = 0; ui.choose(i); sound.play('tick'); };
  const openCase = (i) => { if (room.cases.showing !== ui.category) openShelf(ui.category); chosen(room.cases.choose(i)); };
  addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by && room.cases.showing && !e.target.closest?.('.tabs')) chosen(room.cases.step(by)); });
  let swipe = null;
  addEventListener('touchstart', (e) => { swipe = e.touches.length === 1 && onScene(e) ? e.touches[0] : null; }, { passive: true });
  addEventListener('touchend', (e) => { const end = e.changedTouches[0], x = swipe && end.clientX - swipe.clientX; if (swipe && Math.abs(x) > 40 && Math.abs(x) > 1.5 * Math.abs(end.clientY - swipe.clientY)) chosen(room.cases.step(x < 0 ? 1 : -1)); swipe = null; }, { passive: true });
  const look = (id, key) => { robot.idle = 0; world.lookCloser({ ...world.rooms[id].focus[key], stop: ui.indexOf(id) }); };
  const openLink = (i) => {
    const link = content.lobby.links[i]; sound.play('flap'); ui.mark('lobby', i);
    if (link.url) window.open(link.url, '_blank', 'noopener'); else reply('emptyBox');
  };
  world.handlers = {
    look, link: openLink, basement: () => lift(true),
    project: (i) => { look('workshop', i); ui.mark('workshop', i); },
    tick: () => sound.play('tick'), paint: () => { sound.play('splat'); robot.feel('wide', 1.6); reply('paint'); },
    bell: () => { sound.play('bell'); robot.spin = world.calm ? 0 : 1; reply('bell', 2.4); }, stars: () => reply('stars'),
    crystal: () => { sound.play('crystal'); robot.feel('love', 2.4); reply('crystal', 4); },
    record: toggleRecord, shelf: openShelf, case: openCase, closer: (on) => { room.cases.show(null); ui.choose(-1); if (on) robot.override = world.rig.focused.robot; ui.showBack(on); },
  };
  ui.on('record', toggleRecord); ui.on('shelf', openShelf); ui.on('case', openCase); ui.on('back', () => world.lookCloser(null));
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (world.rig.cellar) up(); else world.lookCloser(null); });
  let through = false;
  world.updaters.push((state) => {
    const { rig } = world;
    sound.update({ time: state.time, look: state.look, height: rig.now.pos.y, inside: rig.depth, room: rig.room, cellar: rig.cellar, burning: world.rooms.about.burning });
    if (through !== rig.inside) { through = rig.inside; if (!rig.cellar) sound.play('window'); }
    robot.dancing = playing && Math.abs(state.stop - record) < 0.5 && !world.riding;
    robot.update(state);
    const from = world.project(robot.root.position), tip = world.project(robot.root.position.clone().add(BUBBLE));
    ui.placeBubble({ ...tip, size: (tip.x - from.x) * 2 + 8 });
  });
  const BUBBLE = { x: 0.3, y: 0.4, z: 0 };

  const onScene = (e) => !e.target.closest?.('.panel, #lift, #top, .welcome, #back, #loader');
  let hover = null;
  addEventListener('pointermove', (e) => {
    world.rig.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    hover = e.pointerType === 'mouse' && onScene(e) ? world.pick(e.clientX, e.clientY) : null;
    document.body.style.cursor = hover ? 'pointer' : '';
    world.hovered = hover?.object ?? null;
    if (hover) robot.idle = 0;
    ui.hint(hover?.label, e.clientX, e.clientY);
  }, { passive: true });

  // Whoever stops scrolling halfway is taken the rest of the way, so the camera never hangs in the air.
  let lastY = scrollY, down = true, touching = false, idle = 0;
  const finish = () => {
    const at = ui.readScroll(), part = at % 1;
    if (world.calm || world.riding || world.rig.cellar || touching || part < 0.02 || part > 0.98) return;
    ui.go(ui.stopAt(down ? (part > 0.1 ? Math.ceil(at) : Math.floor(at)) : part < 0.9 ? Math.floor(at) : Math.ceil(at)));
  };
  const wait = () => { clearTimeout(idle); idle = setTimeout(finish, 260); };
  addEventListener('scroll', () => { ui.hint(null); if (scrollY !== lastY) down = scrollY > lastY; if (world.rig.cellar && Math.abs(scrollY - lastY) > 2) up(); lastY = scrollY; wait(); }, { passive: true });
  addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, (e) => { touching = e.touches.length > 0; wait(); }, { passive: true });
  addEventListener('click', (e) => { if (!onScene(e)) return; const hit = world.pick(e.clientX, e.clientY); if (hit) hit.action(); else if (world.rig.focused) world.lookCloser(null); });

  await loaded;
  world.stop = world.goal = ui.readScroll();
  await world.prepare();
  world.warmUp();

  let last = null, scene = world.daylight.name;
  const loop = (now) => {
    const dt = Math.min(0.1, (now - (last ?? now)) / 1000);
    last = now;
    world.goal = ui.readScroll();
    world.frame(dt);
    ui.update(world);
    if (scene !== world.daylight.name) { scene = world.daylight.name; ui.showScene(choice, scene); }
  };
  world.tune();
  ui.update(world);
  robot.wave(5);
  world.renderer.setAnimationLoop(loop);
  document.body.classList.remove('loading');
  window.tower = world; // for tinkering in the browser console
};

start().catch((error) => {
  // Without 3D the same words are still there, as a normal page.
  console.error(error);
  document.body.classList.remove('loading');
  document.body.classList.add('flat');
});
