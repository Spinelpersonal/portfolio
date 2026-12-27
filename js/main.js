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
  const [{ LoadingManager }, { World }, { simpleRoom }, { favouritesRoom }, { Robot }, { RecordPlayer }] = await Promise.all([
    import('three'), import('./scene/world.js'), import('./rooms/simple.js'), import('./rooms/favourites.js'), import('./robot.js'), import('./audio.js'),
  ]);
  const manager = new LoadingManager();
  const loaded = new Promise((resolve) => { manager.onLoad = resolve; });
  manager.onProgress = (_, done, total) => { gauge.turn(done / total); };
  await Promise.all(['700 40px "Josefin Sans"', '40px "Tilt Neon"'].map((f) => document.fonts.load(f)));

  // ?scene=night (or sunrise, day, sunset) opens the site in that scene
  const wanted = ['sunrise', 'day', 'sunset', 'night'].includes(params.get('scene')) ? params.get('scene') : 'auto';
  const world = new World(document.getElementById('scene'), {
    content, manager, calm, scene: wanted,
    rooms: {
      about: simpleRoom({ wall: '#c08a6c', wainscot: '#ece4d4', curtain: '#e9dcc2' }),
      favourites: favouritesRoom,
      workshop: simpleRoom({ wall: '#cdbf9c', curtain: '#8d9a80' }),
      now: simpleRoom({ wall: '#6b8aa6', wainscot: '#e6e2d8', curtain: '#d8c7a6' }),
      lobby: simpleRoom({ wall: '#f1e4cf', wallMaterial: 'marble', floor: 'marble', trim: '#e3cf9f', door: 2.4, doorColor: '#7a5a34' }),
    },
  });

  let choice = wanted;
  ui.showScene(choice, world.daylight.name);
  ui.on('scene', (key) => { choice = key; world.setScene(key); ui.showScene(key, world.daylight.name); });

  ui.on('motion', (on) => { world.calm = ui.calm = !on; memory.set('motion', on ? 'on' : 'off'); });

  const resize = () => world.resize(innerWidth, innerHeight, ui.freeArea());
  addEventListener('resize', resize);
  resize();

  /* Spinel */
  const robot = new Robot(world, { say: (text, seconds) => ui.say(text, seconds), lines: content.robot });
  ui.on('floor', (id) => robot.arrive(id));
  ui.on('ride', (i) => { world.lookCloser(null); world.ride(i); });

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
  const openShelf = (key) => { robot.idle = 0; lookAt('shelf'); ui.shelf(key, true); };
  world.handlers = { record: toggleRecord, shelf: openShelf, closer: (on) => { if (on) robot.override = world.rig.focused.robot; ui.showBack(on); } };
  ui.on('record', toggleRecord); ui.on('shelf', openShelf); ui.on('back', () => world.lookCloser(null));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') world.lookCloser(null); });
  world.updaters.push((state) => {
    robot.dancing = playing && Math.abs(state.stop - record) < 0.5 && !world.riding;
    robot.update(state);
    const from = world.project(robot.root.position), tip = world.project(robot.root.position.clone().add(BUBBLE));
    ui.placeBubble({ ...tip, size: (tip.x - from.x) * 2 + 8 });
  });
  const BUBBLE = { x: 0.3, y: 0.4, z: 0 };

  const onScene = (e) => !e.target.closest?.('.panel, #lift, #top, .welcome, #back');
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
    if (world.calm || world.riding || touching || part < 0.02 || part > 0.98) return;
    ui.go(ui.stopAt(down ? (part > 0.1 ? Math.ceil(at) : Math.floor(at)) : part < 0.9 ? Math.floor(at) : Math.ceil(at)));
  };
  const wait = () => { clearTimeout(idle); idle = setTimeout(finish, 260); };
  addEventListener('scroll', () => { ui.hint(null); if (scrollY !== lastY) down = scrollY > lastY; lastY = scrollY; wait(); }, { passive: true });
  addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, (e) => { touching = e.touches.length > 0; wait(); }, { passive: true });
  addEventListener('click', (e) => { if (!onScene(e)) return; const hit = world.pick(e.clientX, e.clientY); if (hit) hit.action(); else if (world.rig.focused) world.lookCloser(null); });

  await loaded;
  world.stop = world.goal = ui.readScroll();
  await world.renderer.compileAsync(world.scene, world.rig.camera);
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
