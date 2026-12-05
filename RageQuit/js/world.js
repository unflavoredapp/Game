import { WORLD } from "./config.js";
import {
  angleTo,
  clamp,
  createBullet,
  createEnemy,
  damagePlayer,
  dist,
  gainXp,
  rollLoot,
} from "./entities.js";

const SPAWN_PAD = 80;

export class World {
  constructor(player, audio, hooks = {}) {
    this.player = player;
    this.audio = audio;
    this.hooks = hooks;
    this.enemies = [];
    this.bullets = [];
    this.loot = [];
    this.particles = [];
    this.wave = 0;
    this.score = 0;
    this.elapsed = 0;
    this.nextWaveAt = 0;
    this.bossSpawned = false;
    this.killedBy = null;
    this.camera = { x: 0, y: 0 };
  }

  start() {
    this.wave = 0;
    this.scheduleWave(0.2);
  }

  scheduleWave(delaySec) {
    this.nextWaveAt = this.elapsed + delaySec;
  }

  update(dt, input, now) {
    this.elapsed += dt;
    const p = this.player;

    // Movement
    const mv = input.moveVector();
    p.x = clamp(p.x + mv.x * p.speed * 60 * dt, p.r, WORLD.width - p.r);
    p.y = clamp(p.y + mv.y * p.speed * 60 * dt, p.r, WORLD.height - p.r);
    p.facing = angleTo(p, { x: input.mouse.worldX, y: input.mouse.worldY });

    // Player fire
    if (input.wantsShoot() && now - p.lastShot >= p.fireRate) {
      this.playerShoot(now);
      p.lastShot = now;
    }

    if (this.elapsed >= this.nextWaveAt) this.spawnWave();

    this.updateEnemies(dt, now);
    this.updateBullets(dt, now);
    this.updateLoot(now);
    this.updateParticles(dt);
    this.camera.x = clamp(p.x - 480, 0, WORLD.width - 960);
    this.camera.y = clamp(p.y - 270, 0, WORLD.height - 540);
    input.syncWorld(this.camera);
  }

  playerShoot(now) {
    const p = this.player;
    const base = p.facing;
    const n = p.shots;
    for (let i = 0; i < n; i++) {
      const offset = n === 1 ? 0 : (i - (n - 1) / 2) * p.spread;
      const jitter = (Math.random() - 0.5) * p.spread * 0.35;
      this.bullets.push(
        createBullet({
          x: p.x + Math.cos(base) * (p.r + 4),
          y: p.y + Math.sin(base) * (p.r + 4),
          angle: base + offset + jitter,
          speed: p.bulletSpeed,
          damage: p.atk,
          color: p.color,
          r: p.bulletSize,
          from: "player",
          pierce: p.pierce,
        })
      );
    }
    this.audio.shoot();
  }

  spawnWave() {
    this.wave += 1;
    const w = this.wave;
    this.hooks.onWave?.(w);

    const packs = [];
    const grubN = 3 + Math.floor(w * 1.4);
    const spitN = Math.floor(w * 0.7);
    const spinN = w >= 3 ? Math.floor((w - 2) * 0.45) : 0;
    const bruteN = w >= 4 ? Math.floor((w - 3) * 0.35) : 0;

    for (let i = 0; i < grubN; i++) packs.push("grub");
    for (let i = 0; i < spitN; i++) packs.push("spitling");
    for (let i = 0; i < spinN; i++) packs.push("spinner");
    for (let i = 0; i < bruteN; i++) packs.push("brute");

    if (w > 0 && w % 5 === 0 && !this.bossSpawned) {
      packs.push("madgod");
      this.bossSpawned = true;
      this.hooks.onToast?.("RAGE SOVEREIGN has entered the realm");
    } else if (w % 5 === 1) {
      this.bossSpawned = false;
    }

    for (const type of packs) this.spawnEnemyAway(type);

    // Next wave scales a bit slower as density rises
    const delay = clamp(10 - w * 0.35, 5.5, 10);
    this.scheduleWave(delay);
  }

  spawnEnemyAway(type) {
    const p = this.player;
    let x;
    let y;
    let tries = 0;
    do {
      x = SPAWN_PAD + Math.random() * (WORLD.width - SPAWN_PAD * 2);
      y = SPAWN_PAD + Math.random() * (WORLD.height - SPAWN_PAD * 2);
      tries += 1;
    } while (Math.hypot(x - p.x, y - p.y) < 320 && tries < 40);
    this.enemies.push(createEnemy(type, x, y));
  }

  updateEnemies(dt, now) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.phase += dt;

      if (e.pattern === "chase" || e.pattern === "charge") {
        const a = angleTo(e, p);
        if (e.pattern === "charge") {
          if (now > e.chargeUntil && dist(e, p) < 260) {
            e.chargeUntil = now + 700;
            e.chargeDir = a;
          }
          if (now < e.chargeUntil) {
            e.x += Math.cos(e.chargeDir) * e.speed * 2.6 * 60 * dt;
            e.y += Math.sin(e.chargeDir) * e.speed * 2.6 * 60 * dt;
          } else {
            e.x += Math.cos(a) * e.speed * 60 * dt;
            e.y += Math.sin(a) * e.speed * 60 * dt;
          }
        } else {
          e.x += Math.cos(a) * e.speed * 60 * dt;
          e.y += Math.sin(a) * e.speed * 60 * dt;
        }
      } else if (e.pattern === "aimed" || e.pattern === "spiral" || e.pattern === "boss") {
        const a = angleTo(e, p);
        const desired = dist(e, p);
        const band = e.pattern === "boss" ? 220 : 180;
        if (desired > band + 40) {
          e.x += Math.cos(a) * e.speed * 60 * dt;
          e.y += Math.sin(a) * e.speed * 60 * dt;
        } else if (desired < band - 40) {
          e.x -= Math.cos(a) * e.speed * 60 * dt;
          e.y -= Math.sin(a) * e.speed * 60 * dt;
        } else {
          // circle
          e.x += Math.cos(a + Math.PI / 2) * e.speed * 0.7 * 60 * dt;
          e.y += Math.sin(a + Math.PI / 2) * e.speed * 0.7 * 60 * dt;
        }
      }

      e.x = clamp(e.x, e.r, WORLD.width - e.r);
      e.y = clamp(e.y, e.r, WORLD.height - e.r);

      // Contact damage
      if (dist(e, p) < e.r + p.r - 2) {
        const dealt = damagePlayer(p, e.contact, now);
        if (dealt) {
          this.audio.hurt();
          this.burst(p.x, p.y, "#d62828", 6);
          if (!p.alive) this.killedBy = e.name;
        }
      }

      this.enemyFire(e, now);
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  enemyFire(e, now) {
    if (!e.fireRate) return;
    if (now - e.lastShot < e.fireRate) return;
    e.lastShot = now;
    const p = this.player;

    if (e.pattern === "aimed") {
      this.bullets.push(
        createBullet({
          x: e.x,
          y: e.y,
          angle: angleTo(e, p),
          speed: e.bulletSpeed,
          damage: e.bulletDamage,
          color: "#c6ff00",
          r: 5,
          from: "enemy",
          ownerName: e.name,
        })
      );
    } else if (e.pattern === "spiral") {
      e.angle += 0.45;
      for (let i = 0; i < e.arms; i++) {
        const a = e.angle + (i * Math.PI * 2) / e.arms;
        this.bullets.push(
          createBullet({
            x: e.x,
            y: e.y,
            angle: a,
            speed: e.bulletSpeed,
            damage: e.bulletDamage,
            color: "#ff7043",
            r: 4,
            from: "enemy",
            ownerName: e.name,
            life: 2800,
          })
        );
      }
    } else if (e.pattern === "boss") {
      e.angle += 0.22;
      const hpRatio = e.hp / e.maxHp;
      const rings = hpRatio > 0.6 ? 1 : hpRatio > 0.3 ? 2 : 3;
      for (let ring = 0; ring < rings; ring++) {
        const count = 8 + ring * 2;
        for (let i = 0; i < count; i++) {
          const a = e.angle + (i * Math.PI * 2) / count + ring * 0.2;
          this.bullets.push(
            createBullet({
              x: e.x,
              y: e.y,
              angle: a,
              speed: e.bulletSpeed + ring * 0.35,
              damage: e.bulletDamage,
              color: ring === 0 ? "#ff5a1f" : "#ffb347",
              r: 5,
              from: "enemy",
              ownerName: e.name,
              life: 3200,
            })
          );
        }
      }
      this.bullets.push(
        createBullet({
          x: e.x,
          y: e.y,
          angle: angleTo(e, p),
          speed: e.bulletSpeed + 1.5,
          damage: e.bulletDamage + 4,
          color: "#fff3e0",
          r: 6,
          from: "enemy",
          ownerName: e.name,
        })
      );
    }
  }

  updateBullets(dt, now) {
    const p = this.player;
    for (const b of this.bullets) {
      if (!b.alive) continue;
      b.x += b.vx * 60 * dt;
      b.y += b.vy * 60 * dt;
      if (now - b.born > b.life || b.x < -40 || b.y < -40 || b.x > WORLD.width + 40 || b.y > WORLD.height + 40) {
        b.alive = false;
        continue;
      }

      if (b.from === "player") {
        for (const e of this.enemies) {
          if (!e.alive || b.hit.has(e.id)) continue;
          if (dist(b, e) < b.r + e.r) {
            e.hp -= b.damage;
            b.hit.add(e.id);
            this.audio.hit();
            this.burst(b.x, b.y, b.color, 4);
            if (e.hp <= 0) this.killEnemy(e);
            if (b.pierce <= 0) {
              b.alive = false;
              break;
            }
            b.pierce -= 1;
          }
        }
      } else if (p.alive && dist(b, p) < b.r + p.r) {
        const dealt = damagePlayer(p, b.damage, now);
        b.alive = false;
        if (dealt) {
          this.audio.hurt();
          this.burst(p.x, p.y, "#d62828", 5);
          if (!p.alive) this.killedBy = b.ownerName || "enemy fire";
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive);
  }

  killEnemy(e) {
    e.alive = false;
    this.player.kills += 1;
    this.score += e.score;
    gainXp(this.player, e.xp, (lvl) => {
      this.audio.level();
      this.hooks.onToast?.(`Level ${lvl}`);
    });
    if (Math.random() < 0.65 || e.type === "madgod") {
      this.loot.push(rollLoot(e.x, e.y));
    }
    if (e.type === "madgod") {
      this.loot.push(rollLoot(e.x + 12, e.y));
      this.loot.push(rollLoot(e.x - 12, e.y + 8));
      this.hooks.onToast?.("Sovereign shattered — loot rains");
    }
    this.burst(e.x, e.y, e.color, 14);
  }

  updateLoot(now) {
    const p = this.player;
    for (const l of this.loot) {
      if (!l.alive) continue;
      if (dist(l, p) < l.r + p.r + 6) {
        l.alive = false;
        this.applyLoot(l);
        this.audio.pickup();
        this.hooks.onToast?.(l.label);
      } else if (now - l.born > 20000) {
        l.alive = false;
      }
    }
    this.loot = this.loot.filter((l) => l.alive);
  }

  applyLoot(l) {
    const p = this.player;
    if (l.type === "xp") gainXp(p, l.value, (lvl) => this.hooks.onToast?.(`Level ${lvl}`));
    if (l.type === "hp") p.hp = Math.min(p.maxHp, p.hp + l.value);
    if (l.type === "atk") p.atk += l.value;
    if (l.type === "def") p.def += l.value;
    if (l.type === "spd") p.speed += l.value;
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.35,
        age: 0,
        color,
        r: 2 + Math.random() * 2,
      });
    }
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
    }
    this.particles = this.particles.filter((pt) => pt.age < pt.life);
  }
}

export function drawWorld(ctx, world) {
  const { camera, player: p } = world;
  const tile = 40;

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Terrain
  const x0 = Math.floor(camera.x / tile) * tile;
  const y0 = Math.floor(camera.y / tile) * tile;
  for (let y = y0; y < camera.y + 560; y += tile) {
    for (let x = x0; x < camera.x + 980; x += tile) {
      const checker = ((x / tile) + (y / tile)) % 2 === 0;
      ctx.fillStyle = checker ? "#132018" : "#101c15";
      ctx.fillRect(x, y, tile, tile);
      if ((x * 13 + y * 7) % 17 === 0) {
        ctx.fillStyle = "rgba(157, 255, 87, 0.05)";
        ctx.fillRect(x + 8, y + 8, 6, 6);
      }
    }
  }

  // Realm border
  ctx.strokeStyle = "rgba(255, 90, 31, 0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, WORLD.width - 4, WORLD.height - 4);

  // Loot
  for (const l of world.loot) {
    ctx.beginPath();
    ctx.fillStyle = l.color;
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.stroke();
  }

  // Enemies
  for (const e of world.enemies) {
    drawEntity(ctx, e, true);
  }

  // Player
  if (p.alive) {
    const flash = performance.now() < p.invulnUntil && Math.floor(performance.now() / 50) % 2 === 0;
    if (!flash) drawEntity(ctx, p, false);
    // aim line
    ctx.strokeStyle = "rgba(243,230,216,0.25)";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(p.facing) * 36, p.y + Math.sin(p.facing) * 36);
    ctx.stroke();
  }

  // Bullets
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.fillStyle = b.color;
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Particles
  for (const pt of world.particles) {
    const a = 1 - pt.age / pt.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Minimap
  drawMinimap(ctx, world);
}

function drawEntity(ctx, e, isEnemy) {
  ctx.beginPath();
  ctx.fillStyle = e.color;
  ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.stroke();

  // HP pip
  if (isEnemy && e.hp < e.maxHp) {
    const w = e.r * 2;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(e.x - w / 2, e.y - e.r - 8, w, 3);
    ctx.fillStyle = "#d62828";
    ctx.fillRect(e.x - w / 2, e.y - e.r - 8, w * (e.hp / e.maxHp), 3);
  }

  // Boss crown
  if (e.type === "madgod") {
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(e.x - 10, e.y - e.r - 4);
    ctx.lineTo(e.x - 5, e.y - e.r - 14);
    ctx.lineTo(e.x, e.y - e.r - 6);
    ctx.lineTo(e.x + 5, e.y - e.r - 14);
    ctx.lineTo(e.x + 10, e.y - e.r - 4);
    ctx.fill();
  }
}

function drawMinimap(ctx, world) {
  const mw = 120;
  const mh = 120;
  const ox = 960 - mw - 12;
  const oy = 12;
  ctx.fillStyle = "rgba(8,6,5,0.7)";
  ctx.fillRect(ox, oy, mw, mh);
  ctx.strokeStyle = "rgba(255,90,31,0.4)";
  ctx.strokeRect(ox, oy, mw, mh);

  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  for (const e of world.enemies) {
    ctx.fillStyle = e.type === "madgod" ? "#ff5a1f" : "#9dff57";
    ctx.fillRect(ox + e.x * sx - 1, oy + e.y * sy - 1, 3, 3);
  }
  ctx.fillStyle = "#f3e6d8";
  ctx.fillRect(ox + world.player.x * sx - 2, oy + world.player.y * sy - 2, 4, 4);
}
