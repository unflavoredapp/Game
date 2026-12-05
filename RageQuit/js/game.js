import { VIEW_H, VIEW_W } from "./config.js";
import { AudioBus } from "./audio.js";
import { createPlayer } from "./entities.js";
import { Input } from "./input.js";
import { assetsReady, loadAssets } from "./sprites.js";
import { World, drawWorld } from "./world.js";

export class Game {
  constructor(ui) {
    this.ui = ui;
    this.canvas = ui.canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = this.canvas.getContext("2d");
    this.input = new Input(this.canvas);
    this.audio = new AudioBus();
    this.world = null;
    this.classId = "knight";
    this.running = false;
    this.last = 0;
    this.raf = 0;
    this.assetsPromise = loadAssets().catch((err) => {
      console.error(err);
      this.ui.onToast?.("Sprite pack failed to load");
    });
  }

  async start(classId, mapDoc = null) {
    this.classId = classId;
    this.audio.ensure();
    await this.assetsPromise;
    if (!assetsReady()) {
      this.ui.onToast?.("Missing OpenRealm sprites");
      return;
    }
    const player = createPlayer(classId, { x: 0, y: 0 });
    this.world = new World(
      player,
      this.audio,
      {
        onToast: (msg) => this.ui.onToast?.(msg),
        onWave: () => this.ui.onMeta?.(this.#meta()),
      },
      mapDoc
    );
    this.world.start();
    this.running = true;
    this.last = performance.now();
    this.ui.onMeta?.(this.#meta());
    this.ui.onHud?.(player);
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  #meta() {
    const p = this.world.player;
    return {
      wave: this.world.wave,
      kills: p.kills,
      className: p.className,
      fame: p.fame,
      realm: this.world.realmOpened,
    };
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  loop(now) {
    if (!this.running || !this.world) return;
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;

    if (this.world.player.alive) {
      this.world.update(dt, this.input, now);
      this.ui.onHud?.(this.world.player);
      this.ui.onMeta?.(this.#meta());
    } else {
      this.running = false;
      this.audio.death();
      const p = this.world.player;
      this.ui.onDeath?.({
        cause: this.world.killedBy || "the realm",
        wave: this.world.wave,
        kills: p.kills,
        gods: p.godsKilled,
        score: this.world.score,
        fame: p.fame,
        level: p.level,
        className: p.className,
        time: Math.floor(this.world.elapsed),
      });
    }

    this.draw();
    if (this.running) this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawWorld(ctx, this.world);

    ctx.fillStyle = "rgba(236,239,241,0.9)";
    ctx.font = "600 12px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    const label = this.world.realmOpened ? `REALM  WAVE ${this.world.wave}` : "NEXUS";
    ctx.fillText(label, 12, 20);
    ctx.fillStyle = "rgba(255,213,79,0.95)";
    ctx.fillText(`FAME ${this.world.player.fame}`, 12, 38);
  }
}
