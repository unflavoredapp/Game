import {
  CLASSES,
  ENEMY_TYPES,
  PLAYER_RADIUS,
  WORLD,
  xpToLevel,
} from "./config.js";

let nextId = 1;
const id = () => nextId++;

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function createPlayer(classId) {
  const def = CLASSES.find((c) => c.id === classId) || CLASSES[0];
  return {
    id: id(),
    kind: "player",
    classId: def.id,
    className: def.name,
    color: def.color,
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    r: PLAYER_RADIUS,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    atk: def.atk,
    def: def.def,
    fireRate: def.fireRate,
    bulletSpeed: def.bulletSpeed,
    bulletSize: def.bulletSize,
    pierce: def.pierce,
    spread: def.spread,
    shots: def.shots,
    level: 1,
    xp: 0,
    xpNext: xpToLevel(1),
    lastShot: 0,
    invulnUntil: 0,
    facing: 0,
    kills: 0,
    damageTaken: 0,
    alive: true,
  };
}

export function createEnemy(typeKey, x, y) {
  const t = ENEMY_TYPES[typeKey];
  return {
    id: id(),
    kind: "enemy",
    type: typeKey,
    name: t.name,
    color: t.color,
    x,
    y,
    r: t.radius,
    hp: t.hp,
    maxHp: t.hp,
    speed: t.speed,
    xp: t.xp,
    score: t.score,
    contact: t.contact,
    pattern: t.pattern,
    fireRate: t.fireRate || 0,
    bulletSpeed: t.bulletSpeed || 0,
    bulletDamage: t.bulletDamage || 0,
    arms: t.arms || 0,
    lastShot: 0,
    phase: 0,
    angle: Math.random() * Math.PI * 2,
    chargeUntil: 0,
    chargeDir: 0,
    alive: true,
  };
}

export function createBullet({
  x,
  y,
  angle,
  speed,
  damage,
  color,
  r = 4,
  from,
  ownerName = null,
  pierce = 0,
  life = 2200,
}) {
  return {
    id: id(),
    kind: "bullet",
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r,
    damage,
    color,
    from,
    ownerName,
    pierce,
    hit: new Set(),
    born: performance.now(),
    life,
    alive: true,
  };
}

export function createLoot(x, y, type = "xp") {
  const table = {
    xp: { color: "#9dff57", value: 18, label: "+XP" },
    hp: { color: "#d62828", value: 28, label: "+HP" },
    atk: { color: "#ffb347", value: 2, label: "+ATK" },
    def: { color: "#6ec6ff", value: 1, label: "+DEF" },
    spd: { color: "#f3e6d8", value: 0.15, label: "+SPD" },
  };
  const t = table[type] || table.xp;
  return {
    id: id(),
    kind: "loot",
    type,
    x,
    y,
    r: 7,
    color: t.color,
    value: t.value,
    label: t.label,
    born: performance.now(),
    alive: true,
  };
}

export function rollLoot(x, y) {
  const roll = Math.random();
  if (roll < 0.55) return createLoot(x, y, "xp");
  if (roll < 0.72) return createLoot(x, y, "hp");
  if (roll < 0.84) return createLoot(x, y, "atk");
  if (roll < 0.93) return createLoot(x, y, "def");
  return createLoot(x, y, "spd");
}

export function gainXp(player, amount, onLevel) {
  player.xp += amount;
  while (player.xp >= player.xpNext) {
    player.xp -= player.xpNext;
    player.level += 1;
    player.xpNext = xpToLevel(player.level);
    player.maxHp += 8;
    player.hp = Math.min(player.maxHp, player.hp + 20);
    player.atk += 1.5;
    if (player.level % 2 === 0) player.def += 1;
    player.speed += 0.05;
    onLevel?.(player.level);
  }
}

export function damagePlayer(player, raw, now) {
  if (!player.alive || now < player.invulnUntil) return 0;
  const dmg = Math.max(1, raw - player.def * 0.55);
  player.hp -= dmg;
  player.damageTaken += dmg;
  player.invulnUntil = now + 350;
  if (player.hp <= 0) {
    player.hp = 0;
    player.alive = false;
  }
  return dmg;
}
