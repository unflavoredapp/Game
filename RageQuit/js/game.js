import { AudioBus } from "./audio.js";
import { createPlayer } from "./entities.js";
import { Input } from "./input.js";
import { World, drawWorld } from "./world.js";

export class Game {
  /**
   * @param {{
   *  canvas: HTMLCanvasElement,
   *  onHud: Function,
   *  onDeath: Function,
   *  onToast: Function,
   *  onMeta: Function,
   * }} ui
   */
  constructor(ui) {
    this.ui = ui;
    this.canvas = ui.canvas;
    this.ctx = this.canvas.getContext("2d");
    this.input = new Input(this.canvas);
    this.audio = new AudioBus();
    this.world = null;
    this.classId = "knight";
    this.running = false;
    this.last = 0;
    this.raf = 0;
    this.toastTimer = 0;
  }

  start(classId) {
    this.classId = classId;
    this.audio.ensure();
    const player = createPlayer(classId);
    this.world = new World(player, this.audio, {
      onToast: (msg) => this.toast(msg),
      onWave: (w) => this.ui.onMeta?.({ wave: w, kills: player.kills, className: player.className }),
    });
    this.world.start();
    this.running = true;
    this.last = performance.now();
    this.ui.onMeta?.({ wave: 0, kills: 0, className: player.className });
    this.ui.onHud?.(player);
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  toast(msg) {
    this.ui.onToast?.(msg);
  }

  loop(now) {
    if (!this.running || !this.world) return;
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;

    if (this.world.player.alive) {
      this.world.update(dt, this.input, now);
      this.ui.onHud?.(this.world.player);
      this.ui.onMeta?.({
        wave: this.world.wave,
        kills: this.world.player.kills,
        className: this.world.player.className,
      });
    } else {
      this.running = false;
      this.audio.death();
      this.ui.onDeath?.({
        cause: this.world.killedBy || "the realm",
        wave: this.world.wave,
        kills: this.world.player.kills,
        score: this.world.score,
        level: this.world.player.level,
        className: this.world.player.className,
        time: Math.floor(this.world.elapsed),
      });
    }

    this.draw();
    if (this.running) this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawWorld(ctx, this.world);

    // Wave banner
    ctx.fillStyle = "rgba(243,230,216,0.85)";
    ctx.font = "600 12px 'IBM Plex Mono', monospace";
    ctx.fillText(`WAVE ${this.world.wave}`, 14, 22);
    ctx.fillStyle = "rgba(255,179,71,0.9)";
    ctx.fillText(`SCORE ${this.world.score}`, 14, 40);
  }
}
