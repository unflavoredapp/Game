import {
  CLASSES,
  ENEMY_TYPES,
  ITEM_POOL,
  RARITY_COLOR,
  fireDelayFromDex,
  moveSpeedFromSpd,
  xpForLevel,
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

function baseGear(def) {
  return {
    weapon: { slot: "weapon", name: def.weapon, rarity: 0, att: 0, dex: 0 },
    ability: { slot: "ability", name: def.ability, rarity: 0, wis: 0 },
    armor: { slot: "armor", name: def.armor, rarity: 0, def: 0 },
    ring: null,
  };
}

export function createPlayer(classId, spawn) {
  const def = CLASSES.find((c) => c.id === classId) || CLASSES[0];
  const p = {
    id: id(),
    kind: "player",
    classId: def.id,
    className: def.name,
    color: def.color,
    accent: def.accent,
    x: spawn.x,
    y: spawn.y,
    r: 11,
    // base stats
    maxHp: def.maxHp,
    maxMp: def.maxMp,
    att: def.att,
    def: def.def,
    spd: def.spd,
    dex: def.dex,
    vit: def.vit,
    wis: def.wis,
    hp: def.maxHp,
    mp: def.maxMp,
    level: 1,
    xp: 0,
    xpNext: xpForLevel(1),
    fame: 0,
    gear: baseGear(def),
    bag: [],
    lastShot: 0,
    lastAbility: 0,
    invulnUntil: 0,
    attackUntil: 0,
    facing: 0,
    walkFrame: 0,
    walkAcc: 0,
    kills: 0,
    godsKilled: 0,
    damageTaken: 0,
    conditions: [],
    log: [],
    alive: true,
    inNexus: true,
  };
  recomputeCombat(p);
  return p;
}

export function recomputeCombat(p) {
  let att = p.att;
  let def = p.def;
  let spd = p.spd;
  let dex = p.dex;
  let vit = p.vit;
  let wis = p.wis;
  let bonusHp = 0;
  let bonusMp = 0;
  for (const g of Object.values(p.gear)) {
    if (!g) continue;
    att += g.att || 0;
    def += g.def || 0;
    spd += g.spd || 0;
    dex += g.dex || 0;
    vit += g.vit || 0;
    wis += g.wis || 0;
    bonusHp += g.maxHp || 0;
    bonusMp += g.maxMp || 0;
  }
  p.combat = {
    att,
    def,
    spd,
    dex,
    vit,
    wis,
    maxHp: p.maxHp + bonusHp,
    maxMp: p.maxMp + bonusMp,
    move: moveSpeedFromSpd(spd),
    fireDelay: fireDelayFromDex(dex),
  };
  p.hp = Math.min(p.hp, p.combat.maxHp);
  p.mp = Math.min(p.mp, p.combat.maxMp);
}

export function createEnemy(typeKey, x, y) {
  const t = ENEMY_TYPES[typeKey];
  return {
    id: id(),
    kind: "enemy",
    type: typeKey,
    name: t.name,
    color: t.color,
    outline: t.outline,
    sprite: t.sprite,
    x,
    y,
    r: t.r,
    hp: t.hp,
    maxHp: t.hp,
    speed: t.speed,
    xp: t.xp,
    fame: t.fame,
    contact: t.contact,
    pattern: t.pattern,
    fireRate: t.fireRate || 0,
    bulletSpeed: t.bulletSpeed || 0,
    bulletDamage: t.bulletDamage || 0,
    pellets: t.pellets || 0,
    spread: t.spread || 0,
    arms: t.arms || 0,
    god: !!t.god,
    boss: !!t.boss,
    lastShot: 0,
    angle: Math.random() * Math.PI * 2,
    phase: 0,
    alive: true,
  };
}

export function createBullet(opts) {
  return {
    id: id(),
    kind: "bullet",
    x: opts.x,
    y: opts.y,
    vx: Math.cos(opts.angle) * opts.speed,
    vy: Math.sin(opts.angle) * opts.speed,
    r: opts.r ?? 5,
    damage: opts.damage,
    color: opts.color,
    shape: opts.shape || "enemy",
    from: opts.from,
    ownerName: opts.ownerName || null,
    pierce: opts.pierce || 0,
    effect: opts.effect || null, // { id, duration, power }
    hit: new Set(),
    born: performance.now(),
    life: opts.life || 2200,
    alive: true,
  };
}

export function createXpOrb(x, y, value) {
  return {
    id: id(),
    kind: "xporb",
    x,
    y,
    value,
    r: 5,
    born: performance.now(),
    alive: true,
  };
}

export function pushLog(player, text, tone = "info") {
  player.log.unshift({ text, tone, at: performance.now() });
  if (player.log.length > 8) player.log.length = 8;
}

export function rollDrop(x, y, god = false) {
  const pool = god
    ? ITEM_POOL.filter((i) => i.rarity >= 1)
    : ITEM_POOL;
  const item = { ...pool[Math.floor(Math.random() * pool.length)] };
  return {
    id: id(),
    kind: "loot",
    x,
    y,
    r: 10,
    item,
    color: RARITY_COLOR[item.rarity] || RARITY_COLOR[0],
    born: performance.now(),
    alive: true,
  };
}

export function gainXp(player, amount, onLevel) {
  player.xp += amount;
  while (player.xp >= player.xpNext) {
    player.xp -= player.xpNext;
    player.level += 1;
    player.xpNext = xpForLevel(player.level);
    player.maxHp += 10;
    player.maxMp += 5;
    player.att += 1;
    player.def += player.level % 3 === 0 ? 1 : 0;
    player.spd += player.level % 4 === 0 ? 1 : 0;
    player.dex += 1;
    player.vit += 1;
    player.wis += 1;
    recomputeCombat(player);
    player.hp = player.combat.maxHp;
    player.mp = player.combat.maxMp;
    pushLog(player, `Level up → ${player.level}`, "good");
    onLevel?.(player.level);
  }
}

export function damagePlayer(player, raw, now) {
  if (!player.alive || now < player.invulnUntil) return 0;
  // RotMG-ish: DEF helps but never trivializes bullet/contact hits
  const dmg = Math.max(2, Math.floor(raw - player.combat.def * 0.25));
  player.hp -= dmg;
  player.damageTaken += dmg;
  player.invulnUntil = now + 220;
  if (player.hp <= 0) {
    player.hp = 0;
    player.alive = false;
  }
  return dmg;
}

export function applyItem(player, item, opts = {}) {
  const { fromBag = false } = opts;
  if (item.slot === "potion") {
    if (item.maxHp) player.maxHp += item.maxHp;
    if (item.maxMp) player.maxMp += item.maxMp;
    if (item.att) player.att += item.att;
    if (item.def) player.def += item.def;
    if (item.spd) player.spd += item.spd;
    if (item.dex) player.dex += item.dex;
    if (item.vit) player.vit += item.vit;
    if (item.wis) player.wis += item.wis;
    recomputeCombat(player);
    const msg = `Drunk ${item.name}`;
    pushLog(player, msg, "loot");
    return msg;
  }
  const slot = item.slot;
  if (["weapon", "ability", "armor", "ring"].includes(slot)) {
    const prev = player.gear[slot];
    player.gear[slot] = item;
    recomputeCombat(player);
    if (prev && !fromBag) player.bag.push(prev);
    else if (prev && fromBag) player.bag.push(prev);
    const msg = `Equipped ${item.name}`;
    pushLog(player, msg, "loot");
    return msg;
  }
  player.bag.push(item);
  const msg = `Bagged ${item.name}`;
  pushLog(player, msg, "loot");
  return msg;
}

/** Equip/use bag item by index; swaps gear back into bag */
export function useBagItem(player, index) {
  if (index < 0 || index >= player.bag.length) return null;
  const item = player.bag.splice(index, 1)[0];
  if (item.slot === "potion") return applyItem(player, item, { fromBag: true });
  if (["weapon", "ability", "armor", "ring"].includes(item.slot)) {
    const prev = player.gear[item.slot];
    player.gear[item.slot] = item;
    if (prev) player.bag.push(prev);
    recomputeCombat(player);
    const msg = `Equipped ${item.name}`;
    pushLog(player, msg, "loot");
    return msg;
  }
  player.bag.push(item);
  return null;
}

export function weaponProfile(player) {
  switch (player.classId) {
    case "archer":
      return { shape: "arrow", speed: 11, size: 4, pierce: 1, shots: 1, spread: 0, color: player.color };
    case "wizard":
      return { shape: "bolt", speed: 9, size: 5, pierce: 2, shots: 1, spread: 0, color: player.color };
    case "priest":
      return { shape: "wand", speed: 10, size: 4, pierce: 0, shots: 1, spread: 0, color: "#fff59d" };
    default:
      return { shape: "sword", speed: 8, size: 6, pierce: 0, shots: 1, spread: 0, color: player.color };
  }
}
