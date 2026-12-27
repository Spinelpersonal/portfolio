// Plays the record. Browsers only allow sound after a click, which is exactly when this runs.
export class RecordPlayer {
  constructor(file) {
    this.file = file;
    this.volume = 0.6;
  }

  // Resolves to true when music is really playing, false when there is no (working) file.
  async start() {
    if (!this.file) return false;
    this.audio ??= Object.assign(new Audio(this.file), { loop: true });
    this.audio.volume = this.volume;
    try { await this.audio.play(); return true; } catch { return false; }
  }

  stop() { this.audio?.pause(); }
}

// Background sound and small effects, all made on the spot instead of loaded from files.
// Nothing plays until the visitor turns the sound on.
export class Ambience {
  constructor() { this.on = false; this.levels = {}; this.next = 0; }

  toggle(on) {
    this.on = on;
    if (on && !this.ctx) this.#build();
    if (!this.ctx) return;
    if (on) this.ctx.resume();
    this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.25);
    if (!on) setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 1200);
  }

  #build() {
    const ctx = this.ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const limit = ctx.createDynamicsCompressor(); this.master.connect(limit).connect(ctx.destination);
    this.back = ctx.createGain(); this.back.gain.value = 0.42; this.back.connect(this.master); // the background stays behind the effects

    // four seconds of white noise, and a softer brown version of it
    const make = (brown) => {
      const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = brown ? last * 3.2 : w; }
      for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); } // hides the seam
      return b;
    };
    this.white = make(false); this.brown = make(true);
    const layer = (name, buffer, filters, rate = 1) => {
      const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true; src.loopEnd = 4 - 4000 / ctx.sampleRate; src.playbackRate.value = rate;
      let node = src; const made = filters.map(([type, frequency, Q = 0.7]) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; node = node.connect(f); return f; });
      const gain = ctx.createGain(); gain.gain.value = 0; node.connect(gain).connect(this.back); src.start(0, Math.random() * 3);
      this.levels[name] = { gain, filters: made };
    };
    layer('wind', this.brown, [['bandpass', 380, 0.8]]);
    layer('city', this.brown, [['lowpass', 210]], 0.8);
    layer('rain', this.white, [['highpass', 900], ['lowpass', 7000]]);
    layer('fire', this.brown, [['lowpass', 320]], 1.3);
    layer('cave', this.brown, [['lowpass', 110]], 0.5);
  }

  // Called every frame with where the visitor is.
  update({ time, look, height, inside, room, cellar, burning }) {
    if (!this.on || !this.ctx) return;
    const now = this.ctx.currentTime, out = cellar ? 0 : 1 - inside * 0.8, high = Math.min(1, Math.max(0, height / 150));
    const set = (name, v) => this.levels[name].gain.gain.setTargetAtTime(v, now, 0.25);
    set('wind', out * (0.12 + high * 0.5) * (0.75 + Math.sin(time * 0.37) * 0.25));
    this.levels.wind.filters[0].frequency.setTargetAtTime(330 + Math.sin(time * 0.23) * 90 + high * 120, now, 0.5);
    set('city', cellar ? 0 : (0.95 - high * 0.6) * (1 - inside * 0.62));
    set('rain', cellar ? 0 : look.rain * (0.13 - inside * 0.075));
    this.levels.rain.filters[1].frequency.setTargetAtTime(7000 - inside * 5600, now, 0.2);
    set('fire', room === 'about' && burning ? 0.35 : 0); set('cave', cellar ? 0.7 : 0);
    if (time < this.next) return;
    this.next = time + 0.06 + Math.random() * 0.3;
    if (room === 'about' && burning) this.#click(900 + Math.random() * 2600, 0.08 + Math.random() * 0.25);
    if (cellar && Math.random() < 0.09) this.#tone(700 + Math.random() * 900, 0.05, 0.7, 'sine', 0.35);
    if (!cellar && Math.random() < 0.006) { const f = 290 + Math.random() * 90; for (const k of [1, 1.26]) this.#tone(f * k, 0.018 * out * (1.2 - high), 0.5, 'sawtooth', 1, 700); } // a car horn far below
  }

  #tone(freq, volume, length, type = 'sine', slide = 1, cut = 0, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); let node = o;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + length * 0.5);
    if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; node = o.connect(f); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    node.connect(g).connect(this.master); o.start(t); o.stop(t + length + 0.05);
  }

  #click(freq, volume, length = 0.03) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.white; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4;
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 3, length + 0.02);
  }

  play(name) {
    if (!this.on || !this.ctx) return;
    const bell = (f, v, l) => { for (const [k, q] of [[1, 1], [2.76, 0.4], [5.4, 0.18]]) this.#tone(f * k, v * q, l / Math.sqrt(k)); };
    if (name === 'ding') bell(880, 0.16, 1.3);
    if (name === 'bell') bell(1568, 0.22, 1.9);
    if (name === 'tick') this.#click(2400, 1.6, 0.025);
    if (name === 'flap') { this.#click(1100, 1.8, 0.06); this.#tone(210, 0.3, 0.16, 'triangle'); }
    if (name === 'splat') { this.#click(480, 2.4, 0.14); this.#tone(170, 0.45, 0.18, 'sine', 0.5); }
    if (name === 'window') this.#click(700, 0.7, 0.4);
    if (name === 'crystal') [0, 0.09, 0.18, 0.3].forEach((d, i) => this.#tone([1047, 1319, 1568, 2093][i], 0.1, 1.4, 'sine', 1, 0, d));
    if (name === 'chirp') { const f = 620 + Math.random() * 260; for (let i = 0; i < 3; i++) this.#tone(f * (1 + Math.random() * 0.5), 0.17, 0.1, 'triangle', 0.8 + Math.random() * 0.7, 0, i * 0.085); }
  }
}
