/** RotMG-shaped class defs: weapon (mouse) + ability (Space / mana) */

export const TILE = 32;
export const VIEW_W = 800;
export const VIEW_H = 600;

/** @typedef {{
 *  id: string, name: string, blurb: string, color: string, accent: string,
 *  maxHp: number, maxMp: number, att: number, def: number, spd: number,
 *  dex: number, vit: number, wis: number,
 *  weapon: string, ability: string, armor: string
 * }} ClassDef */

/** @type {ClassDef[]} */
export const CLASSES = [
  {
    id: "knight",
    name: "Knight",
    blurb: "Sword + Shield. Face-tank gods until you don't.",
    color: "#6ec6ff",
    accent: "#d7e9ff",
    maxHp: 200,
    maxMp: 100,
    att: 15,
    def: 12,
    spd: 45,
    dex: 40,
    vit: 50,
    wis: 40,
    weapon: "Iron Sword",
    ability: "Steel Shield",
    armor: "Chainmail",
  },
  {
    id: "archer",
    name: "Archer",
    blurb: "Bow + Quiver. Kite forever. Die to one spiral.",
    color: "#8bc34a",
    accent: "#dcedc8",
    maxHp: 150,
    maxMp: 120,
    att: 18,
    def: 4,
    spd: 55,
    dex: 55,
    vit: 40,
    wis: 45,
    weapon: "Shortbow",
    ability: "Poison Quiver",
    armor: "Leather Armor",
  },
  {
    id: "wizard",
    name: "Wizard",
    blurb: "Staff + Spell. Delete packs. Get deleted back.",
    color: "#ff9800",
    accent: "#ffe0b2",
    maxHp: 120,
    maxMp: 180,
    att: 22,
    def: 0,
    spd: 50,
    dex: 50,
    vit: 35,
    wis: 60,
    weapon: "Fire Staff",
    ability: "Nova Spell",
    armor: "Robe",
  },
  {
    id: "priest",
    name: "Priest",
    blurb: "Wand + Tome. Heal yourself. Still die angry.",
    color: "#f5f5f5",
    accent: "#fff59d",
    maxHp: 160,
    maxMp: 160,
    att: 14,
    def: 5,
    spd: 48,
    dex: 45,
    vit: 45,
    wis: 65,
    weapon: "Holy Wand",
    ability: "Healing Tome",
    armor: "Linen Robe",
  },
];

export const STAT_LABELS = ["ATT", "DEF", "SPD", "DEX", "VIT", "WIS"];

/** Equipment templates that can drop */
export const ITEM_POOL = [
  { slot: "weapon", name: "Dirk", rarity: 0, att: 2, dex: 2 },
  { slot: "weapon", name: "Golden Sword", rarity: 1, att: 5, dex: 3 },
  { slot: "weapon", name: "Doom Bow", rarity: 2, att: 9, dex: 6 },
  { slot: "ability", name: "Snake Oil", rarity: 0, wis: 2 },
  { slot: "ability", name: "Helm of the Juggernaut", rarity: 2, def: 4, wis: 3 },
  { slot: "armor", name: "Wolfskin", rarity: 0, def: 2, spd: 2 },
  { slot: "armor", name: "Acropolis Armor", rarity: 2, def: 8, vit: 3 },
  { slot: "ring", name: "Ring of Speed", rarity: 0, spd: 4 },
  { slot: "ring", name: "Ring of Attack", rarity: 1, att: 4 },
  { slot: "ring", name: "Ring of Exalted Health", rarity: 2, maxHp: 40, vit: 4 },
  { slot: "potion", name: "Life Potion", rarity: 1, maxHp: 5 },
  { slot: "potion", name: "Mana Potion", rarity: 1, maxMp: 5 },
  { slot: "potion", name: "Attack Potion", rarity: 1, att: 1 },
  { slot: "potion", name: "Defense Potion", rarity: 1, def: 1 },
  { slot: "potion", name: "Speed Potion", rarity: 1, spd: 1 },
  { slot: "potion", name: "Dexterity Potion", rarity: 1, dex: 1 },
  { slot: "potion", name: "Vitality Potion", rarity: 1, vit: 1 },
  { slot: "potion", name: "Wisdom Potion", rarity: 1, wis: 1 },
];

export const RARITY_COLOR = ["#bdbdbd", "#66bb6a", "#42a5f5", "#ab47bc", "#ffd54f"];

/**
 * Enemy kits inspired by RotMG gods / realm trash.
 * Patterns: chase, shotgun, spiral, star, ring, blink_shot, boss_medusa
 */
export const ENEMY_TYPES = {
  pirate: {
    name: "Pirate",
    color: "#8d6e63",
    outline: "#5d4037",
    hp: 40,
    speed: 1.4,
    xp: 10,
    fame: 1,
    r: 11,
    contact: 10,
    pattern: "chase",
    sprite: "pirate",
  },
  snake: {
    name: "Snake",
    color: "#7cb342",
    outline: "#33691e",
    hp: 55,
    speed: 1.8,
    xp: 14,
    fame: 1,
    r: 10,
    contact: 12,
    pattern: "shotgun",
    fireRate: 1100,
    bulletSpeed: 4.5,
    bulletDamage: 18,
    pellets: 3,
    spread: 0.35,
    sprite: "snake",
  },
  medusa: {
    name: "Medusa",
    color: "#26a69a",
    outline: "#004d40",
    hp: 180,
    speed: 1.1,
    xp: 60,
    fame: 8,
    r: 14,
    contact: 20,
    pattern: "star",
    fireRate: 900,
    bulletSpeed: 3.6,
    bulletDamage: 25,
    arms: 8,
    sprite: "medusa",
    god: true,
  },
  djinn: {
    name: "Djinn",
    color: "#7e57c2",
    outline: "#311b92",
    hp: 160,
    speed: 1.5,
    xp: 55,
    fame: 8,
    r: 13,
    contact: 18,
    pattern: "spiral",
    fireRate: 140,
    bulletSpeed: 3.2,
    bulletDamage: 20,
    arms: 2,
    sprite: "djinn",
    god: true,
  },
  ent: {
    name: "Ent Ancient",
    color: "#558b2f",
    outline: "#1b5e20",
    hp: 220,
    speed: 0.7,
    xp: 70,
    fame: 10,
    r: 16,
    contact: 25,
    pattern: "ring",
    fireRate: 1600,
    bulletSpeed: 2.8,
    bulletDamage: 22,
    arms: 12,
    sprite: "ent",
    god: true,
  },
  ghost: {
    name: "Ghost God",
    color: "#eceff1",
    outline: "#90a4ae",
    hp: 140,
    speed: 1.6,
    xp: 50,
    fame: 8,
    r: 12,
    contact: 15,
    pattern: "blink_shot",
    fireRate: 700,
    bulletSpeed: 5.2,
    bulletDamage: 28,
    sprite: "ghost",
    god: true,
  },
  white_demon: {
    name: "White Demon",
    color: "#fafafa",
    outline: "#ff7043",
    hp: 700,
    speed: 1.2,
    xp: 250,
    fame: 40,
    r: 20,
    contact: 35,
    pattern: "boss_medusa",
    fireRate: 520,
    bulletSpeed: 3.8,
    bulletDamage: 30,
    sprite: "demon",
    god: true,
    boss: true,
  },
};

export function xpForLevel(level) {
  return Math.floor(50 + level * 35 + level * level * 8);
}

/** Convert RotMG-ish SPD (0-75) to pixels/frame scale */
export function moveSpeedFromSpd(spd) {
  return 1.8 + spd * 0.055;
}

/** DEX → ms between shots */
export function fireDelayFromDex(dex) {
  return Math.max(90, 420 - dex * 3.2);
}
