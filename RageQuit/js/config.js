/** @typedef {{ id: string, name: string, blurb: string, color: string, hp: number, speed: number, atk: number, def: number, fireRate: number, bulletSpeed: number, bulletSize: number, pierce: number, spread: number, shots: number }} ClassDef */

/** @type {ClassDef[]} */
export const CLASSES = [
  {
    id: "knight",
    name: "Knight",
    blurb: "Close-range steel. High defense, short fuse.",
    color: "#6ec6ff",
    hp: 140,
    speed: 4.2,
    atk: 14,
    def: 8,
    fireRate: 220,
    bulletSpeed: 9,
    bulletSize: 6,
    pierce: 0,
    spread: 0,
    shots: 1,
  },
  {
    id: "archer",
    name: "Archer",
    blurb: "Long-range pins. Kite or eat dirt.",
    color: "#9dff57",
    hp: 100,
    speed: 5.1,
    atk: 11,
    def: 2,
    fireRate: 160,
    bulletSpeed: 12,
    bulletSize: 4,
    pierce: 1,
    spread: 0.04,
    shots: 1,
  },
  {
    id: "wizard",
    name: "Wizard",
    blurb: "Glass cannon spray. Beautiful until you die.",
    color: "#ffb347",
    hp: 80,
    speed: 4.6,
    atk: 9,
    def: 0,
    fireRate: 140,
    bulletSpeed: 10,
    bulletSize: 5,
    pierce: 2,
    spread: 0.18,
    shots: 3,
  },
];

export const WORLD = {
  width: 2200,
  height: 2200,
  tile: 40,
};

export const PLAYER_RADIUS = 12;
export const ENEMY_RADIUS = 14;

/** Enemy archetypes — RotMG-flavored bullet patterns */
export const ENEMY_TYPES = {
  grub: {
    name: "Grub",
    color: "#7cb342",
    hp: 28,
    speed: 1.7,
    xp: 8,
    score: 10,
    radius: 12,
    contact: 8,
    pattern: "chase",
  },
  spitling: {
    name: "Spitling",
    color: "#c0ca33",
    hp: 36,
    speed: 1.3,
    xp: 14,
    score: 20,
    radius: 13,
    contact: 6,
    pattern: "aimed",
    fireRate: 900,
    bulletSpeed: 4.2,
    bulletDamage: 10,
  },
  spinner: {
    name: "Spinner",
    color: "#ff7043",
    hp: 55,
    speed: 0.9,
    xp: 22,
    score: 35,
    radius: 15,
    contact: 10,
    pattern: "spiral",
    fireRate: 120,
    bulletSpeed: 3.4,
    bulletDamage: 8,
    arms: 3,
  },
  brute: {
    name: "Brute",
    color: "#8d6e63",
    hp: 90,
    speed: 2.2,
    xp: 28,
    score: 40,
    radius: 18,
    contact: 16,
    pattern: "charge",
  },
  madgod: {
    name: "Rage Sovereign",
    color: "#d62828",
    hp: 520,
    speed: 1.15,
    xp: 200,
    score: 500,
    radius: 28,
    contact: 22,
    pattern: "boss",
    fireRate: 90,
    bulletSpeed: 3.8,
    bulletDamage: 12,
  },
};

export function xpToLevel(level) {
  return Math.floor(24 + level * 18 + level * level * 4);
}
