/** Tiny WebAudio SFX — no assets required */
export class AudioBus {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur = 0.08, type = "square", gain = 0.04, slide = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() {
    this.tone(520, 0.05, "square", 0.03, -220);
  }

  hit() {
    this.tone(180, 0.07, "sawtooth", 0.035, -80);
  }

  hurt() {
    this.tone(110, 0.16, "triangle", 0.05, -60);
  }

  pickup() {
    this.tone(660, 0.06, "sine", 0.04, 200);
    this.tone(990, 0.08, "sine", 0.03, 120);
  }

  death() {
    this.tone(220, 0.2, "sawtooth", 0.06, -160);
    this.tone(90, 0.45, "triangle", 0.05, -40);
  }

  level() {
    this.tone(440, 0.08, "square", 0.04, 0);
    this.tone(660, 0.1, "square", 0.04, 0);
    this.tone(880, 0.12, "square", 0.04, 0);
  }
}
