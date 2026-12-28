// Text panels, the lift, the scene switch and Spinel's speech bubble.
import { content } from './content.js';
import { STOPS } from './scene/layout.js';

const NAMES = { arrive: 'Outside', roof: 'Roof terrace', about: 'About me', favourites: 'Favourites', workshop: 'Projects', now: 'Right now', lobby: 'Links' };

// Makes an element. Text in [brackets] is highlighted as still to be filled in.
export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== false) node.setAttribute(k === 'cls' ? 'class' : k, v);
  }
  for (const kid of kids.flat()) {
    if (typeof kid !== 'string') { if (kid) node.append(kid); continue; }
    for (const bit of kid.split(/(\[[^\]]+\])/)) {
      if (!bit) continue;
      if (/^\[.+\]$/.test(bit)) { const t = document.createElement('span'); t.className = 'todo'; t.textContent = bit; node.append(t); }
      else node.append(bit);
    }
  }
  return node;
}

// The half-round floor dial above the lift doors. `turn(0…1)` moves the needle.
export function dial() {
  const at = (k, r) => { const a = (-80 + k * 160) * Math.PI / 180; return [60 + Math.sin(a) * r, 58 - Math.cos(a) * r]; };
  const floors = STOPS.slice(1).reverse(), n = floors.length - 1;
  const ticks = floors.map((_, i) => { const [a, b] = at(i / n, 50), [c, d] = at(i / n, 44); return `<path d="M${a} ${b}L${c} ${d}"/>`; }).join('');
  const marks = floors.map((s, i) => { const [x, y] = at(i / n, 34); return `<text x="${x}" y="${y + 4}">${s.label}</text>`; }).join('');
  const box = document.createElement('div');
  box.className = 'dial'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 120 66"><path class="face" d="M4 60a56 56 0 0 1 112 0v4H4z"/><path class="ring" d="M9 60a51 51 0 0 1 102 0"/><g class="ticks">${ticks}</g><g class="marks">${marks}</g><g class="needle"><path d="M58.3 58 60 15l1.7 43z"/></g><circle class="hub" cx="60" cy="58" r="5.5"/></svg>`;
  const needle = box.querySelector('.needle');
  return { box, turn: (k) => { needle.style.transform = `rotate(${-80 + Math.min(1, Math.max(-0.12, k)) * 160}deg)`; } };
}

const svg = (paths) => { const s = document.createElement('span'); s.style.display = 'grid'; s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`; return s; };
const ICONS = {
  arrive: '<path d="M5 21v-7h3V8h2.5V4.5L12 2l1.5 2.5V8H16v6h3v7zM3 21h18M12 21v-4"/>',
  sunrise: '<path d="M3 19h18M6 15a6 6 0 0 1 12 0M12 3v4M9.5 5.5 12 3l2.5 2.5M3.5 10l1.5 1M20.5 10 19 11"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M5 19l1.7-1.7M17.3 6.7 19 5"/>',
  sunset: '<path d="M3 19h18M6 15a6 6 0 0 1 12 0M12 3v4M9.5 4.5 12 7l2.5-2.5M3.5 10l1.5 1M20.5 10 19 11"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="waves" d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/><path class="mute" d="m16 9.5 5 5m0-5-5 5"/>',
  night: '<path d="M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5 3.3 3.3 0 0 1-.5 6.5zM8 18.5 7 21M12.5 18.5l-1 2.5M17 18.5 16 21"/>',
};

export class UI {
  constructor({ calm, systemCalm }) {
    this.calm = calm;
    this.systemCalm = systemCalm;
    this.handlers = {};
    this.goalStop = 0;
    this.#floors(); this.#lift(); this.#top();
    this.bubble = document.getElementById('bubble');
    document.addEventListener('focusin', (e) => {
      const f = e.target.closest?.('.floor');
      if (f && e.target.matches(':focus-visible') && f.dataset.id !== STOPS[Math.round(this.goalStop)].id) this.go(f.dataset.id);
    });
  }

  on(name, fn) { this.handlers[name] = fn; }
  emit(name, ...args) { return this.handlers[name]?.(...args); }

  #floors() {
    const c = content, main = document.getElementById('floors');
    const panel = (id, ...body) => el('article', { cls: 'panel' }, el('header', { cls: 'plate' }, el('span', { cls: 'no', 'aria-hidden': 'true' }, STOPS.find((s) => s.id === id).label), el('h2', {}, c[id].title)), ...body);
    const list = (items) => el('ul', {}, items.map((i) => el('li', {}, i)));

    const views = {
      arrive: el('div', { cls: 'welcome' }, el('h1', {}, c.arrive.title), el('p', {}, c.arrive.text), el('button', { cls: 'enter', type: 'button', onclick: () => this.go('roof') }, 'Come in'), this.#motion()),
      roof: panel('roof', el('p', { cls: 'lead' }, c.roof.name), el('p', {}, c.roof.bio)),
      about: panel('about', el('p', {}, c.about.text), list(c.about.facts)),
      favourites: panel('favourites', ...this.#favourites()),
      workshop: panel('workshop', el('p', {}, c.workshop.text), el('ul', {}, c.workshop.projects.map((p) => el('li', {}, el('strong', {}, p.link ? el('a', { href: p.link, target: '_blank', rel: 'noopener' }, p.name) : p.name), p.text)))),
      now: panel('now', el('dl', {}, c.now.items.flatMap((i) => [el('dt', {}, i.label), el('dd', {}, i.text)]))),
      lobby: panel('lobby', el('p', {}, c.lobby.text), el('ul', {}, c.lobby.links.map((l) => el('li', {}, l.url ? el('a', { href: l.url, target: '_blank', rel: 'me noopener' }, l.name) : l.name)))),
    };
    this.sections = STOPS.map((s) => {
      const view = views[s.id];
      const section = el('section', { cls: 'floor', id: s.id, 'aria-label': NAMES[s.id] }, el('div', { cls: 'pin' }, view));
      section.dataset.id = s.id;
      main.append(section);
      return { id: s.id, section, view };
    });
  }

  // Only shown when the visitor's system asks websites for less movement.
  #motion() {
    if (!this.systemCalm) return null;
    const text = () => (this.calm ? 'Turn motion on' : 'Turn motion off');
    const button = el('button', { cls: 'link', type: 'button', onclick: () => { this.emit('motion', this.calm); button.textContent = text(); } }, text());
    return el('p', { cls: 'motion soft' }, 'Your device asks for less motion. ', button);
  }

  #favourites() {
    const f = content.favourites;
    this.play = el('button', { cls: 'action', type: 'button', onclick: () => this.emit('record') }, 'Play');
    const record = el('div', { cls: 'record' }, el('strong', {}, f.record.song), this.play, el('span', { cls: 'soft' }, f.record.artist));
    const box = el('div', { id: 'shelf', role: 'tabpanel' });
    const tabs = {};
    this.shelf = (key, quiet) => {
      if (this.category !== key) {
        this.category = key;
        this.cases = f[key].map((c, i) => el('button', { type: 'button', onclick: () => this.emit('case', i) }, c.image ? el('img', { src: c.image, alt: '', loading: 'lazy' }) : null, c.title));
        box.replaceChildren(el('ul', {}, this.cases.map((c) => el('li', {}, c))));
      }
      for (const k in tabs) { tabs[k].setAttribute('aria-selected', String(k === key)); tabs[k].tabIndex = k === key ? 0 : -1; }
      if (!quiet) this.emit('shelf', key);
    };
    const keys = ['music', 'games', 'anime'];
    const bar = el('div', { cls: 'tabs', role: 'tablist', 'aria-label': 'Favourites' }, keys.map((k, i) => (tabs[k] = el('button', {
      type: 'button', role: 'tab', 'aria-controls': 'shelf',
      // after a mouse click the arrow keys leaf through the cases, not the tabs
      onclick: (e) => { this.shelf(k); if (e.detail) e.currentTarget.blur(); },
      onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = keys[(i + d + 3) % 3]; this.shelf(n); tabs[n].focus(); } },
    }, k[0].toUpperCase() + k.slice(1)))));
    this.shelf('music', true);
    return [record, bar, box];
  }

  // Marks the case that is in front, or none.
  choose(i) { this.cases.forEach((c, k) => (k === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'))); this.cases[i]?.scrollIntoView({ block: 'nearest' }); }

  setPlaying(on) { this.play.textContent = on ? 'Stop' : 'Play'; }

  #lift() {
    const nav = document.getElementById('lift');
    this.dial = dial();
    this.buttons = STOPS.map((s) => el('button', { type: 'button', onclick: () => this.go(s.id), 'aria-label': NAMES[s.id] }, s.id === 'arrive' ? svg(ICONS.arrive) : s.label, el('span', { cls: 'tag', 'aria-hidden': 'true' }, NAMES[s.id])));
    nav.append(this.dial.box, ...this.buttons);
  }

  #top() {
    const names = { sunrise: 'Sunrise', day: 'Day', sunset: 'Sunset', night: 'Rainy night' };
    this.sceneButtons = {};
    const make = (key, label, body, cls) => (this.sceneButtons[key] = el('button', { type: 'button', cls, title: label, 'aria-label': label, onclick: () => this.emit('scene', key) }, body));
    const bar = el('div', { cls: 'switch', role: 'group', 'aria-label': 'Time of day' }, make('auto', 'Follow my clock', 'Now', 'auto'), ...Object.entries(names).map(([k, n]) => make(k, n, svg(ICONS[k]))));
    this.soundButton = el('button', { type: 'button', cls: 'sound', title: 'Sound', 'aria-label': 'Sound', 'aria-pressed': 'false', onclick: () => this.emit('sound') }, svg(ICONS.sound));
    document.getElementById('top').append(bar, el('div', { cls: 'switch' }, this.soundButton));
  }

  showSound(on) { this.soundButton.setAttribute('aria-pressed', String(on)); }

  // Marks one line of a list, for example the project whose plan was clicked.
  mark(id, i) {
    const lines = this.sections.find((s) => s.id === id).view.querySelectorAll('li');
    lines.forEach((l, k) => l.classList.toggle('marked', k === i));
    lines[i]?.scrollIntoView({ block: 'nearest', behavior: this.calm ? 'auto' : 'smooth' });
  }

  // The lift doors, and the text card of the hidden floor
  doors(shut) { document.body.classList.toggle('shut', shut); return new Promise((done) => setTimeout(done, this.calm ? 80 : 1050)); }

  cellar(on) {
    document.body.classList.toggle('below', on);
    this.card ??= document.body.appendChild(el('aside', { id: 'cellar', cls: 'panel' }, el('header', { cls: 'plate' }, el('span', { cls: 'no', 'aria-hidden': 'true' }, 'B'), el('h2', {}, content.basement.title)), el('p', {}, content.basement.text), el('button', { cls: 'enter', type: 'button', onclick: () => this.emit('up') }, 'Back up')));
    this.card.hidden = !on;
    if (on) this.dial.turn(-0.12);
  }

  showScene(choice, actual) {
    document.body.dataset.scene = actual;
    for (const [k, b] of Object.entries(this.sceneButtons)) b.setAttribute('aria-pressed', String(k === choice));
  }

  // Scroll position that lines up exactly with a floor.
  centre(i) {
    const s = this.sections[i].section, vh = innerHeight;
    return i === 0 ? 0 : i === STOPS.length - 1 ? document.documentElement.scrollHeight - vh : s.offsetTop + (s.offsetHeight - vh) / 2;
  }

  stopAt(i) { return STOPS[i].id; }
  indexOf(id) { return STOPS.findIndex((s) => s.id === id); }

  go(id) {
    const i = STOPS.findIndex((s) => s.id === id);
    scrollTo({ top: this.centre(i), behavior: 'instant' });
    this.emit('ride', i);
  }

  // Turns the scroll position into a floor number, resting a while on each floor.
  readScroll() {
    const y = scrollY;
    let i = 0;
    while (i < STOPS.length - 2 && y >= this.centre(i + 1)) i++;
    const t = Math.min(1, Math.max(0, (y - this.centre(i)) / (this.centre(i + 1) - this.centre(i))));
    const rest = i === 0 ? 0.08 : 0.2;
    return (this.goalStop = i + Math.min(1, Math.max(0, (t - rest) / (1 - rest * 2))));
  }

  update({ stop, leg, riding }) {
    this.sections.forEach(({ view }, i) => {
      // on a ride only the first and last floor show their text
      const away = riding ? (i === leg.to ? 1 - leg.t : i === leg.from ? leg.t : 9) : Math.abs(stop - i);
      const show = Math.max(0, Math.min(1, 1.5 - away * 5)).toFixed(2);
      if (view.dataset.show === show) return;
      if (show === '0.00') view.querySelectorAll('.marked').forEach((l) => l.classList.remove('marked'));
      view.dataset.show = show;
      view.style.setProperty('--show', show);
      view.classList.toggle('away', show < 0.4);
    });
    if (!document.body.classList.contains('below')) this.dial.turn(1 - (Math.max(1, stop) - 1) / (STOPS.length - 2));
    const at = leg.t < 0.5 ? leg.from : leg.to;
    if (at !== this.at) {
      this.at = at;
      this.buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === at)));
      this.emit('floor', STOPS[at].id);
    }
  }

  // The part of the window the scene can use without hiding behind a panel.
  freeArea() {
    const w = innerWidth, h = innerHeight;
    if (w <= 820 || w / h <= 1) return { left: 0, top: 56, width: w - 54, height: h * 0.56 - 56 };
    const panel = Math.min(400, w * 0.33) + 84 + 36;
    return { left: 0, top: 30, width: w - panel, height: h - 50 };
  }

  // Small name tag next to the cursor for things you can click.
  hint(text, x, y) {
    this.tag ??= document.body.appendChild(el('div', { id: 'hint', 'aria-hidden': 'true' }));
    this.tag.classList.toggle('on', Boolean(text));
    if (!text) return;
    this.tag.textContent = text;
    this.tag.style.transform = `translate(${Math.min(x + 16, innerWidth - 160)}px, ${y + 18}px)`;
  }

  showBack(on) {
    this.back ??= document.body.appendChild(el('button', { id: 'back', type: 'button', onclick: () => this.emit('back') }, 'Step back'));
    this.back.hidden = !on;
  }

  say(text, seconds = 4) {
    this.bubble.textContent = text;
    this.bubble.classList.add('on');
    clearTimeout(this.hush);
    this.hush = setTimeout(() => this.bubble.classList.remove('on'), seconds * 1000);
  }
  quiet() { this.bubble.classList.remove('on'); }

  placeBubble(p) {
    if (!this.bubble.classList.contains('on')) return;
    const w = this.bubble.offsetWidth, h = this.bubble.offsetHeight, free = this.freeArea(), flip = p.x + w + 20 > free.left + free.width;
    this.bubble.classList.toggle('flip', flip);
    const x = Math.max(8, flip ? p.x - w - (p.size ?? 60) : p.x + 12), y = STOPS[this.at]?.below ? p.y + (p.size ?? 60) * 1.1 : Math.max(66, p.y - h - 8);
    this.bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
