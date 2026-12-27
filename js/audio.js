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
