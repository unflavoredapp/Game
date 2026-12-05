import { TILE, VIEW_H, VIEW_W } from "./config.js";
import {
  applyCondition,
  conditionMoveMul,
  hasCondition,
  tickConditions,
  CONDITIONS,
} from "./conditions.js";
import {
  angleTo,
  applyItem,
  clamp,
  createBullet,
  createEnemy,
  createXpOrb,
  damagePlayer,
  dist,
  gainXp,
  pushLog,
  rollDrop,
  weaponProfile,
} from "./entities.js";
import { blockedAt, buildPlayMap, drawMap, tryMove } from "./map.js";
import { mapFromDungeon } from "./dungeon.js";
import {
  dirFromAngle,
  drawDamageText,
  drawShadow,
  drawSprite,
  getBulletSprite,
  getEnemySprite,
  getItemSprite,
  getPlayerSprite,
} from "./sprites.js";

export class World {
  constructor(player, audio, hooks = {}, mapDoc = null) {
    this.player = player;
    this.audio = audio;
    this.hooks = hooks;
    this.map = mapDoc ? mapFromDungeon(mapDoc) : buildPlayMap();
    this.enemies = [];
    this.bullets = [];
    this.loot = [];
    this.orbs = [];
    this.floats = [];
    this.particles = [];
    this.wave = 0;
    this.score = 0;
    this.elapsed = 0;
    this.nextWaveAt = 1.5;
    this.bossSpawned = false;
    this.killedBy = null;
    this.camera = { x: 0, y: 0 };
    this.portalFrame = 0;
    this.realmOpened = false;
  }

  start() {
    const spawn = this.map.spawn;
    if (spawn) {
      this.player.x = spawn.x;
      this.player.y = spawn.y;
    } else {
      const n = this.map.nexusRect;
      this.player.x = n.x + n.w / 2;
      this.player.y = n.y + n.h / 2 + 24;
    }
    const label = this.map.name ? `Nexus — ${this.map.name}` : "Nexus safe zone — enter the portal";
    pushLog(this.player, label, "info");
    this.hooks.onToast?.(this.map.name ? `${this.map.name} — enter the portal` : "Nexus — walk into the portal");
  }

  update(dt, input, now) {
    this.elapsed += dt;
    this.portalFrame = Math.floor(this.elapsed * 4);
    const p = this.player;

    // Regen (VIT / WIS) — bleed overrides feel
    p.hp = Math.min(p.combat.maxHp, p.hp + p.combat.vit * 0.35 * dt);
    p.mp = Math.min(p.combat.maxMp, p.mp + p.combat.wis * 0.45 * dt);
    tickConditions(p, now, dt, (dmg) => {
      this.float(p.x, p.y - 10, Math.ceil(dmg), "#ef5350");
      if (!p.alive) this.killedBy = "Bleed";
    });

    const moveMul = conditionMoveMul(p, now);
    const mv = input.moveVector();
    const moving = Math.abs(mv.x) + Math.abs(mv.y) > 0;
    if (moving) {
      p.walkAcc += dt * 8;
      p.walkFrame = Math.floor(p.walkAcc) % 2;
      const nx = p.x + mv.x * p.combat.move * moveMul * 60 * dt;
      const ny = p.y + mv.y * p.combat.move * moveMul * 60 * dt;
      tryMove(this.map, p, nx, ny);
    }

    p.facing = angleTo(p, { x: input.mouse.worldX, y: input.mouse.worldY });

    if (!this.realmOpened && dist(p, this.map.portal) < this.map.portal.r) {
      this.realmOpened = true;
      this.player.inNexus = false;
      p.y = this.map.portal.y - TILE * 3;
      p.x = this.map.portal.x;
      pushLog(p, "Entered the Realm — gods hunt here", "warn");
      this.hooks.onToast?.("Entered the Realm");
      this.spawnWave(true);
    }

    if (input.wantsShoot() && now - p.lastShot >= p.combat.fireDelay) {
      this.playerShoot(now);
      p.lastShot = now;
      p.attackUntil = now + 120;
    }
    if (input.wantsAbility() && now - p.lastAbility >= 400) {
      this.playerAbility(now);
      p.lastAbility = now;
    }

    if (this.realmOpened && this.elapsed >= this.nextWaveAt) this.spawnWave(false);

    this.updateEnemies(dt, now);
    this.updateBullets(dt, now);
    this.updateLoot(now);
    this.updateOrbs(dt);
    this.updateFloats(dt);
    this.updateParticles(dt);

    this.camera.x = clamp(p.x - VIEW_W / 2, 0, this.map.width - VIEW_W);
    this.camera.y = clamp(p.y - VIEW_H / 2, 0, this.map.height - VIEW_H);
    input.syncWorld(this.camera);
  }

  playerShoot(now) {
    const p = this.player;
    const wp = weaponProfile(p);
    const dmg = Math.floor(p.combat.att * (wp.shape === "sword" ? 1.15 : 1));
    for (let i = 0; i < wp.shots; i++) {
      const jitter = (Math.random() - 0.5) * wp.spread;
      this.bullets.push(
        createBullet({
          x: p.x + Math.cos(p.facing) * 14,
          y: p.y + Math.sin(p.facing) * 14,
          angle: p.facing + jitter,
          speed: wp.speed,
          damage: dmg,
          color: wp.color,
          shape: wp.shape,
          r: wp.size,
          from: "player",
          pierce: wp.pierce,
        })
      );
    }
    this.audio.shoot();
  }

  playerAbility(now) {
    const p = this.player;
    if (hasCondition(p, "quiet", now)) {
      pushLog(p, "Quiet — ability blocked", "warn");
      this.hooks.onToast?.("Quiet!");
      return;
    }
    const cost = p.classId === "wizard" ? 40 : p.classId === "priest" ? 35 : 30;
    if (p.mp < cost) {
      this.hooks.onToast?.("Not enough MP");
      return;
    }
    p.mp -= cost;

    if (p.classId === "knight") {
      p.invulnUntil = now + 700;
      applyCondition(p, "armored", 1200, now, 1);
      this.burst(p.x, p.y, p.color, 16);
      for (const e of this.enemies) {
        if (dist(e, p) < 70) {
          e.hp -= p.combat.att * 0.6;
          this.float(e.x, e.y - 12, Math.floor(p.combat.att * 0.6), "#6ec6ff");
          if (e.hp <= 0) this.killEnemy(e);
        }
      }
      this.hooks.onToast?.("Shield bash!");
    } else if (p.classId === "archer") {
      for (let i = -2; i <= 2; i++) {
        this.bullets.push(
          createBullet({
            x: p.x,
            y: p.y,
            angle: p.facing + i * 0.12,
            speed: 12,
            damage: Math.floor(p.combat.att * 0.85),
            color: "#c6ff00",
            shape: "arrow",
            r: 4,
            from: "player",
            pierce: 2,
          })
        );
      }
      this.hooks.onToast?.("Quiver volley!");
    } else if (p.classId === "wizard") {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.bullets.push(
          createBullet({
            x: p.x,
            y: p.y,
            angle: a,
            speed: 7,
            damage: Math.floor(p.combat.att * 0.7),
            color: "#ff9800",
            shape: "bolt",
            r: 5,
            from: "player",
            pierce: 1,
            life: 900,
          })
        );
      }
      this.hooks.onToast?.("Nova!");
    } else if (p.classId === "priest") {
      const heal = 25 + p.combat.wis * 0.4;
      p.hp = Math.min(p.combat.maxHp, p.hp + heal);
      this.float(p.x, p.y - 16, `+${Math.floor(heal)}`, "#69f0ae");
      this.burst(p.x, p.y, "#fff59d", 12);
      this.hooks.onToast?.("Tome heal!");
    }
    this.audio.level();
  }

  spawnWave(first) {
    this.wave += 1;
    const w = this.wave;
    this.hooks.onWave?.(w);

    // Keep density RotMG-ish — never carpet the whole realm
    const room = Math.max(0, 36 - this.enemies.length);
    if (room <= 0) {
      this.nextWaveAt = this.elapsed + 4;
      return;
    }

    const packs = [];
    const add = (type, n) => {
      for (let i = 0; i < n; i++) packs.push(type);
    };
    add("pirate", Math.min(6, 3 + Math.floor(w * 0.8)));
    add("snake", Math.min(4, 1 + Math.floor(w * 0.45)));
    if (w >= 2) add("medusa", Math.min(2, 1 + Math.floor(w * 0.2)));
    if (w >= 3) add("djinn", Math.min(2, Math.floor((w - 2) * 0.3)));
    if (w >= 4) add("ent", 1);
    if (w >= 3) add("ghost", Math.min(2, Math.floor((w - 2) * 0.25)));
    if (w > 0 && w % 5 === 0 && !this.bossSpawned) {
      packs.push("white_demon");
      this.bossSpawned = true;
      this.hooks.onToast?.("White Demon has entered the realm");
    } else if (w % 5 === 1) this.bossSpawned = false;

    for (const type of packs.slice(0, room)) this.spawnEnemyAway(type);
    this.nextWaveAt = this.elapsed + (first ? 10 : clamp(12 - w * 0.35, 6.5, 12));
  }

  spawnEnemyAway(type) {
    const p = this.player;
    let x;
    let y;
    let tries = 0;
    do {
      // Prefer a ring around the player so trash actually engages
      const ang = Math.random() * Math.PI * 2;
      const rad = 180 + Math.random() * 220;
      x = p.x + Math.cos(ang) * rad;
      y = p.y + Math.sin(ang) * rad;
      tries++;
    } while (
      (x < TILE * 2 ||
        y < TILE * 2 ||
        x > this.map.width - TILE * 2 ||
        y > this.map.height - TILE * 2 ||
        blockedAt(this.map, x, y, 12)) &&
      tries < 60
    );
    if (tries >= 60) return;
    this.enemies.push(createEnemy(type, x, y));
  }

  updateEnemies(dt, now) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.phase += dt;
      const a = angleTo(e, p);
      const d = dist(e, p);

      let mx = 0;
      let my = 0;
      if (e.pattern === "chase") {
        mx = Math.cos(a) * e.speed;
        my = Math.sin(a) * e.speed;
      } else if (e.god || e.pattern === "shotgun") {
        const band = e.boss ? 200 : 160;
        if (d > band + 30) {
          mx = Math.cos(a) * e.speed;
          my = Math.sin(a) * e.speed;
        } else if (d < band - 40) {
          mx = -Math.cos(a) * e.speed;
          my = -Math.sin(a) * e.speed;
        } else {
          mx = Math.cos(a + Math.PI / 2) * e.speed * 0.8;
          my = Math.sin(a + Math.PI / 2) * e.speed * 0.8;
        }
      }
      tryMove(this.map, e, e.x + mx * 60 * dt, e.y + my * 60 * dt);

      if (d < e.r + p.r - 2) {
        const dealt = damagePlayer(p, e.contact, now);
        if (dealt) {
          this.audio.hurt();
          this.float(p.x, p.y - 14, dealt, "#ff5252");
          this.burst(p.x, p.y, "#d62828", 6);
          if (!p.alive) this.killedBy = e.name;
        }
      }
      this.enemyFire(e, now);
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  enemyFire(e, now) {
    if (!e.fireRate || now - e.lastShot < e.fireRate) return;
    e.lastShot = now;
    const p = this.player;
    const aim = angleTo(e, p);

    const shoot = (angle, shape = "enemy", extra = {}) => {
      this.bullets.push(
        createBullet({
          x: e.x,
          y: e.y,
          angle,
          speed: extra.speed ?? e.bulletSpeed,
          damage: e.bulletDamage,
          color: e.color,
          shape,
          r: 5,
          from: "enemy",
          ownerName: e.name,
          effect: extra.effect || null,
          life: extra.life,
        })
      );
    };

    if (e.pattern === "shotgun") {
      for (let i = 0; i < e.pellets; i++) {
        const o = (i - (e.pellets - 1) / 2) * e.spread;
        shoot(aim + o, "enemy", { effect: { id: "slow", duration: 1400, power: 1 } });
      }
    } else if (e.pattern === "spiral") {
      e.angle += 0.5;
      for (let i = 0; i < e.arms; i++) {
        shoot(e.angle + (i * Math.PI * 2) / e.arms, "star", {
          effect: { id: "bleed", duration: 1600, power: 1 },
        });
      }
    } else if (e.pattern === "star") {
      for (let i = 0; i < e.arms; i++) {
        shoot(aim + (i * Math.PI * 2) / e.arms, "star", {
          effect: { id: "quiet", duration: 900, power: 1 },
        });
      }
    } else if (e.pattern === "ring") {
      for (let i = 0; i < e.arms; i++) {
        shoot((i * Math.PI * 2) / e.arms, "ring", {
          life: 3000,
          speed: e.bulletSpeed,
          effect: { id: "slow", duration: 1000, power: 1 },
        });
      }
    } else if (e.pattern === "blink_shot") {
      const side = aim + (Math.PI / 2) * (Math.random() > 0.5 ? 1 : -1);
      tryMove(this.map, e, e.x + Math.cos(side) * 40, e.y + Math.sin(side) * 40);
      shoot(angleTo(e, p), "bolt", {
        speed: e.bulletSpeed + 1.2,
        effect: { id: "quiet", duration: 700, power: 1 },
      });
    } else if (e.pattern === "boss_medusa") {
      e.angle += 0.18;
      const rings = e.hp / e.maxHp > 0.5 ? 1 : 2;
      for (let r = 0; r < rings; r++) {
        const n = 10 + r * 4;
        for (let i = 0; i < n; i++) {
          shoot(e.angle + (i * Math.PI * 2) / n + r * 0.15, r ? "star" : "ring", {
            speed: e.bulletSpeed + r * 0.4,
            life: 3400,
          });
        }
      }
      for (let i = -1; i <= 1; i++) shoot(aim + i * 0.15, "bolt");
    }
  }

  updateBullets(dt, now) {
    const p = this.player;
    for (const b of this.bullets) {
      if (!b.alive) continue;
      b.x += b.vx * 60 * dt;
      b.y += b.vy * 60 * dt;
      if (
        now - b.born > b.life ||
        b.x < 0 ||
        b.y < 0 ||
        b.x > this.map.width ||
        b.y > this.map.height ||
        blockedAt(this.map, b.x, b.y, 2)
      ) {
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
            this.float(e.x, e.y - 10, Math.floor(b.damage), "#fff59d");
            this.burst(b.x, b.y, b.color, 3);
            if (e.hp <= 0) this.killEnemy(e);
            if (b.pierce <= 0) {
              b.alive = false;
              break;
            }
            b.pierce -= 1;
          }
        }
      } else if (p.alive && dist(b, p) < b.r + p.r) {
        let raw = b.damage;
        if (hasCondition(p, "armored", now)) raw *= 0.7;
        const dealt = damagePlayer(p, raw, now);
        b.alive = false;
        if (dealt) {
          this.audio.hurt();
          this.float(p.x, p.y - 14, dealt, "#ff5252");
          this.burst(p.x, p.y, "#d62828", 5);
          if (b.effect) {
            applyCondition(p, b.effect.id, b.effect.duration, now, b.effect.power || 1);
            const meta = CONDITIONS[b.effect.id];
            if (meta) pushLog(p, `${meta.label} from ${b.ownerName || "shot"}`, "warn");
          }
          if (!p.alive) this.killedBy = b.ownerName || "enemy fire";
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive);
  }

  killEnemy(e) {
    e.alive = false;
    this.player.kills += 1;
    if (e.god) this.player.godsKilled += 1;
    this.player.fame += e.fame;
    this.score += e.fame * 10;
    pushLog(this.player, `Slain ${e.name} (+${e.fame} fame)`, e.god ? "good" : "info");
    // XP orbs fly to player instead of instant dump
    const chunks = Math.max(1, Math.min(5, Math.ceil(e.xp / 12)));
    const each = Math.ceil(e.xp / chunks);
    for (let i = 0; i < chunks; i++) {
      this.orbs.push(
        createXpOrb(e.x + (Math.random() - 0.5) * 20, e.y + (Math.random() - 0.5) * 20, each)
      );
    }
    if (Math.random() < (e.god ? 0.85 : 0.45) || e.boss) {
      this.loot.push(rollDrop(e.x, e.y, e.god));
    }
    if (e.boss) {
      this.loot.push(rollDrop(e.x + 16, e.y, true));
      pushLog(this.player, "White Demon down — loot rains", "good");
      this.hooks.onToast?.("White Demon slain — loot rains");
    }
    this.burst(e.x, e.y, e.color, 16);
  }

  updateOrbs(dt) {
    const p = this.player;
    for (const o of this.orbs) {
      if (!o.alive) continue;
      const a = angleTo(o, p);
      const d = dist(o, p);
      const pull = d < 140 ? 180 : 40;
      o.x += Math.cos(a) * pull * dt;
      o.y += Math.sin(a) * pull * dt;
      if (d < 14) {
        o.alive = false;
        gainXp(p, o.value, (lvl) => {
          this.audio.level();
          applyCondition(p, "inspired", 2500, performance.now(), 1);
          this.hooks.onToast?.(`Level ${lvl}`);
        });
      }
    }
    this.orbs = this.orbs.filter((o) => o.alive);
  }

  updateLoot(now) {
    const p = this.player;
    for (const l of this.loot) {
      if (!l.alive) continue;
      if (dist(l, p) < l.r + p.r + 4) {
        l.alive = false;
        const msg = applyItem(p, l.item);
        this.audio.pickup();
        this.hooks.onToast?.(msg);
      } else if (now - l.born > 25000) l.alive = false;
    }
    this.loot = this.loot.filter((l) => l.alive);
  }

  float(x, y, text, color) {
    // Start well above nameplate so numbers don't cover heads / labels
    this.floats.push({ x: x + (Math.random() * 10 - 5), y: y - 48, text: String(text), color, age: 0, life: 0.9 });
  }

  updateFloats(dt) {
    for (const f of this.floats) {
      f.age += dt;
      f.y -= 28 * dt;
    }
    this.floats = this.floats.filter((f) => f.age < f.life);
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 50 + Math.random() * 100;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.3 + Math.random() * 0.3,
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
    }
    this.particles = this.particles.filter((pt) => pt.age < pt.life);
  }
}

export function drawWorld(ctx, world) {
  const { camera, player: p, map } = world;
  const tick = Math.floor(performance.now() / 120);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawMap(ctx, map, camera, world.portalFrame);

  for (const o of world.orbs) {
    ctx.beginPath();
    ctx.fillStyle = "#b2ff59";
    ctx.arc(o.x, o.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.stroke();
  }

  for (const l of world.loot) {
    drawShadow(ctx, l.x, l.y, 0.55);
    drawSprite(ctx, getItemSprite(l.color, l.item.slot), l.x, l.y + Math.sin(performance.now() / 200 + l.x) * 2);
    ctx.fillStyle = l.color;
    ctx.font = "9px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(l.item.name, l.x, l.y - 16);
  }

  const ents = [...world.enemies].sort((a, b) => a.y - b.y);
  for (const e of ents) {
    drawShadow(ctx, e.x, e.y, e.boss ? 1.35 : e.god ? 1.1 : 0.9);
    const spr = getEnemySprite(e.sprite, tick);
    const flash = e.hp < e.maxHp && tick % 2 === 0 && e.hp / e.maxHp < 0.3;
    drawSprite(ctx, spr, e.x, e.y, { alpha: flash ? 0.7 : 1 });
    const barW = e.boss ? 40 : 30;
    if (e.hp < e.maxHp || e.god) {
      ctx.fillStyle = "#000";
      ctx.fillRect(e.x - barW / 2, e.y - 26, barW, 4);
      ctx.fillStyle = e.god ? "#ff7043" : "#66bb6a";
      ctx.fillRect(e.x - barW / 2, e.y - 26, barW * (e.hp / e.maxHp), 4);
    }
    if (e.god) {
      ctx.fillStyle = "rgba(255,213,79,0.95)";
      ctx.font = "bold 10px 'IBM Plex Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(e.boss ? `★ ${e.name}` : e.name, e.x, e.y - 32);
    }
  }

  if (p.alive) {
    drawShadow(ctx, p.x, p.y, 1);
    const now = performance.now();
    const blinking = now < p.invulnUntil && Math.floor(now / 50) % 2;
    if (!blinking) {
      const dir = dirFromAngle(p.facing);
      const attackFrame = now < p.attackUntil ? 1 : p.walkFrame;
      const canvas = getPlayerSprite(p.color, p.accent, dir, attackFrame, p.classId);
      const bob = attackFrame ? -1 : 0;
      drawSprite(ctx, canvas, p.x, p.y, { bob });
    }
    // nameplate + bars (RotMG / OreoBound-ish)
    ctx.textAlign = "center";
    ctx.font = "bold 11px 'IBM Plex Mono', monospace";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#ff5252";
    ctx.strokeText("ragequit", p.x, p.y - 42);
    ctx.fillText("ragequit", p.x, p.y - 42);
    ctx.font = "9px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#80deea";
    ctx.strokeText(`[${p.className}]`, p.x, p.y - 31);
    ctx.fillText(`[${p.className}]`, p.x, p.y - 31);
    const bw = 36;
    ctx.fillStyle = "#000";
    ctx.fillRect(p.x - bw / 2, p.y - 26, bw, 3);
    ctx.fillStyle = "#ef5350";
    ctx.fillRect(p.x - bw / 2, p.y - 26, bw * (p.hp / p.combat.maxHp), 3);
    ctx.fillStyle = "#000";
    ctx.fillRect(p.x - bw / 2, p.y - 22, bw, 3);
    ctx.fillStyle = "#42a5f5";
    ctx.fillRect(p.x - bw / 2, p.y - 22, bw * (p.mp / p.combat.maxMp), 3);
    ctx.fillStyle = "#ffd54f";
    ctx.font = "9px 'IBM Plex Mono', monospace";
    ctx.fillText(`★${p.fame | 0}`, p.x + 28, p.y - 42);

    // condition pills
    if (p.conditions?.length) {
      let ox = p.x - ((p.conditions.length - 1) * 8) / 2;
      for (const c of p.conditions) {
        const meta = CONDITIONS[c.id];
        ctx.fillStyle = meta?.color || "#fff";
        ctx.fillRect(ox - 4, p.y + 18, 8, 8);
        ctx.strokeStyle = "#000";
        ctx.strokeRect(ox - 4, p.y + 18, 8, 8);
        ox += 10;
      }
    }
  }

  for (const b of world.bullets) {
    const spr = getBulletSprite(b.shape, b.color);
    drawSprite(ctx, spr, b.x, b.y);
  }

  for (const pt of world.particles) {
    ctx.globalAlpha = 1 - pt.age / pt.life;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
    ctx.globalAlpha = 1;
  }

  for (const f of world.floats) {
    drawDamageText(ctx, f.x, f.y, f.text, f.color);
  }

  ctx.restore();
  drawMinimap(ctx, world);
  drawAimLine(ctx, world);
}

function drawAimLine(ctx, world) {
  const p = world.player;
  if (!p?.alive) return;
  const cam = world.camera;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const ang = p.facing;
  ctx.strokeStyle = "rgba(255,245,157,0.28)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(ang) * 16, sy + Math.sin(ang) * 16);
  ctx.lineTo(sx + Math.cos(ang) * 42, sy + Math.sin(ang) * 42);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMinimap(ctx, world) {
  const mw = 132;
  const mh = 132;
  const ox = VIEW_W - mw - 10;
  const oy = 10;
  ctx.fillStyle = "rgba(8,12,10,0.75)";
  ctx.fillRect(ox, oy, mw, mh);
  ctx.strokeStyle = "rgba(255,213,79,0.45)";
  ctx.strokeRect(ox, oy, mw, mh);
  const sx = mw / world.map.width;
  const sy = mh / world.map.height;

  // nexus
  const n = world.map.nexusRect;
  ctx.fillStyle = "rgba(255,213,79,0.35)";
  ctx.fillRect(ox + n.x * sx, oy + n.y * sy, n.w * sx, n.h * sy);

  for (const e of world.enemies) {
    ctx.fillStyle = e.god ? "#ff7043" : "#81c784";
    ctx.fillRect(ox + e.x * sx - 1, oy + e.y * sy - 1, e.boss ? 4 : 2, e.boss ? 4 : 2);
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(ox + world.player.x * sx - 2, oy + world.player.y * sy - 2, 4, 4);
}
