/**
 * Custom dungeon document format for RAGEQUIT.
 * Inspired by OpenRealm maps (layer "0" ground, layer "1" objects/collision).
 */

import { TILE } from "./config.js";

/** Ground palette — matches map.js tile bytes */
export const GROUND = {
  grassA: 0,
  grassB: 1,
  path: 2,
  stone: 3,
  wood: 4,
  wall: 5,
};

/** Object palette on layer 1 (0 = empty) */
export const OBJ = {
  empty: 0,
  torch: 1,
  bush: 2,
  rock: 3,
  flower: 4,
  portal: 10,
  spawn: 11,
};

export const GROUND_BRUSHES = [
  { id: GROUND.grassA, label: "Grass A", kind: "grass", variant: 0 },
  { id: GROUND.grassB, label: "Grass B", kind: "grass", variant: 1 },
  { id: GROUND.path, label: "Path", kind: "path", variant: 0 },
  { id: GROUND.stone, label: "Stone", kind: "stone", variant: 0 },
  { id: GROUND.wood, label: "Wood / Plaza", kind: "nexus", variant: 0 },
  { id: GROUND.wall, label: "Wall", kind: "wall", variant: 0 },
];

export const OBJECT_BRUSHES = [
  { id: OBJ.empty, label: "Erase", kind: null },
  { id: OBJ.torch, label: "Torch", kind: "torch" },
  { id: OBJ.bush, label: "Bush", kind: "bush" },
  { id: OBJ.rock, label: "Rock", kind: "rock" },
  { id: OBJ.flower, label: "Flower", kind: "flower" },
  { id: OBJ.portal, label: "Portal", kind: "portal" },
  { id: OBJ.spawn, label: "Spawn", kind: "spawn" },
];

const STORE_KEY = "ragequit.dungeons.v1";
const ACTIVE_KEY = "ragequit.activeDungeon";

export function blankLayer(w, h, fill = 0) {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}

export function createDungeon({
  id = `dungeon-${Date.now()}`,
  name = "New Dungeon",
  width = 32,
  height = 32,
} = {}) {
  const ground = blankLayer(width, height, GROUND.grassA);
  const objects = blankLayer(width, height, OBJ.empty);
  // Border walls
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        ground[y][x] = GROUND.wall;
      }
    }
  }
  // Small plaza + portal + spawn
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  for (let y = cy - 3; y <= cy + 3; y++) {
    for (let x = cx - 3; x <= cx + 3; x++) {
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) ground[y][x] = GROUND.wood;
    }
  }
  objects[cy - 2][cx] = OBJ.portal;
  objects[cy + 2][cx] = OBJ.spawn;
  objects[cy - 3][cx - 3] = OBJ.torch;
  objects[cy - 3][cx + 3] = OBJ.torch;
  objects[cy + 3][cx - 3] = OBJ.torch;
  objects[cy + 3][cx + 3] = OBJ.torch;

  return {
    id,
    name,
    width,
    height,
    tileSize: TILE,
    layers: { "0": ground, "1": objects },
    updatedAt: Date.now(),
  };
}

/** Seed hall similar to the Admin Hall screenshot */
export function createAdminHall() {
  const w = 32;
  const h = 32;
  const d = createDungeon({ id: "admins-only-hall", name: "AdminsOnly Hall", width: w, height: h });
  const g = d.layers["0"];
  const o = d.layers["1"];
  // Clear interior to stone floors
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      g[y][x] = GROUND.stone;
      o[y][x] = OBJ.empty;
    }
  }
  // Outer thick wall already on border; add inner wall ring
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (x === 2 || y === 2 || x === w - 3 || y === h - 3) g[y][x] = GROUND.wall;
      else g[y][x] = GROUND.stone;
    }
  }
  // Central rug / wood dais
  for (let y = 10; y <= 20; y++) {
    for (let x = 10; x <= 21; x++) g[y][x] = GROUND.wood;
  }
  // Garden corner
  for (let y = 22; y <= 28; y++) {
    for (let x = 22; x <= 28; x++) {
      if (g[y][x] !== GROUND.wall) g[y][x] = GROUND.grassA;
    }
  }
  // Path cross
  for (let x = 3; x < w - 3; x++) g[15][x] = GROUND.path;
  for (let y = 3; y < h - 3; y++) g[y][15] = GROUND.path;

  o[12][15] = OBJ.portal;
  o[18][15] = OBJ.spawn;
  o[11][12] = OBJ.torch;
  o[11][19] = OBJ.torch;
  o[19][12] = OBJ.torch;
  o[19][19] = OBJ.torch;
  o[24][24] = OBJ.bush;
  o[25][26] = OBJ.bush;
  o[26][24] = OBJ.flower;
  o[27][27] = OBJ.rock;
  o[8][8] = OBJ.rock;
  o[8][23] = OBJ.bush;
  return d;
}

export function listDungeons() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Object.values(map).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function getDungeon(id) {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[id] || null;
  } catch {
    return null;
  }
}

export function saveDungeon(doc) {
  const raw = localStorage.getItem(STORE_KEY);
  const map = raw ? JSON.parse(raw) : {};
  doc.updatedAt = Date.now();
  map[doc.id] = doc;
  localStorage.setItem(STORE_KEY, JSON.stringify(map));
  return doc;
}

export function deleteDungeon(id) {
  const raw = localStorage.getItem(STORE_KEY);
  const map = raw ? JSON.parse(raw) : {};
  delete map[id];
  localStorage.setItem(STORE_KEY, JSON.stringify(map));
  if (getActiveDungeonId() === id) setActiveDungeonId(null);
}

export function exportDungeonJson(doc) {
  return JSON.stringify(doc, null, 2);
}

export function importDungeonJson(text) {
  const doc = JSON.parse(text);
  if (!doc || !doc.layers || !doc.width || !doc.height) {
    throw new Error("Invalid dungeon JSON");
  }
  if (!doc.id) doc.id = `import-${Date.now()}`;
  if (!doc.name) doc.name = "Imported Dungeon";
  return saveDungeon(doc);
}

export function setActiveDungeonId(id) {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else localStorage.removeItem(ACTIVE_KEY);
}

export function getActiveDungeonId() {
  return localStorage.getItem(ACTIVE_KEY);
}

export function ensureSeedDungeons() {
  const list = listDungeons();
  if (list.length) return list;
  const hall = saveDungeon(createAdminHall());
  setActiveDungeonId(hall.id);
  return [hall];
}

/** Convert dungeon doc → runtime map used by World */
export function mapFromDungeon(doc) {
  const cols = doc.width;
  const rows = doc.height;
  const tiles = new Uint8Array(cols * rows);
  const solids = new Uint8Array(cols * rows);
  const props = [];
  const ground = doc.layers["0"];
  const objects = doc.layers["1"] || blankLayer(cols, rows, 0);

  let portal = null;
  let spawn = null;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const t = ground[y]?.[x] ?? GROUND.grassA;
      tiles[i] = t;
      if (t === GROUND.wall) solids[i] = 1;

      const obj = objects[y]?.[x] ?? 0;
      const px = (x + 0.5) * TILE;
      const py = (y + 0.55) * TILE;
      if (obj === OBJ.torch) props.push({ kind: "torch", x: px, y: py });
      else if (obj === OBJ.bush) props.push({ kind: "bush", x: px, y: py });
      else if (obj === OBJ.rock) props.push({ kind: "rock", x: px, y: py });
      else if (obj === OBJ.flower) props.push({ kind: "flower", x: px, y: py });
      else if (obj === OBJ.portal) portal = { x: px, y: py - 4, r: 22 };
      else if (obj === OBJ.spawn) spawn = { x: px, y: py };
    }
  }

  if (!portal) {
    portal = { x: (cols / 2) * TILE, y: (rows / 2 - 2) * TILE, r: 22 };
  }
  if (!spawn) {
    spawn = { x: (cols / 2) * TILE, y: (rows / 2 + 2) * TILE };
  }

  // Nexus safe zone = wood tiles bounding box around spawn, fallback plaza
  let minX = cols;
  let minY = rows;
  let maxX = 0;
  let maxY = 0;
  let wood = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (tiles[y * cols + x] === GROUND.wood) {
        wood++;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  const nexusRect =
    wood > 0
      ? {
          x: minX * TILE,
          y: minY * TILE,
          w: (maxX - minX + 1) * TILE,
          h: (maxY - minY + 1) * TILE,
        }
      : {
          x: spawn.x - 3 * TILE,
          y: spawn.y - 3 * TILE,
          w: 6 * TILE,
          h: 6 * TILE,
        };

  return {
    cols,
    rows,
    tiles,
    solids,
    props,
    width: cols * TILE,
    height: rows * TILE,
    portal,
    spawn,
    nexusRect,
    name: doc.name,
    dungeonId: doc.id,
  };
}

export function resizeDungeon(doc, width, height, fill = GROUND.grassA) {
  const ng = blankLayer(width, height, fill);
  const no = blankLayer(width, height, OBJ.empty);
  const og = doc.layers["0"];
  const oo = doc.layers["1"] || [];
  const copyH = Math.min(height, doc.height);
  const copyW = Math.min(width, doc.width);
  for (let y = 0; y < copyH; y++) {
    for (let x = 0; x < copyW; x++) {
      ng[y][x] = og[y][x];
      no[y][x] = oo[y]?.[x] ?? 0;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) ng[y][x] = GROUND.wall;
    }
  }
  doc.width = width;
  doc.height = height;
  doc.layers = { "0": ng, "1": no };
  return doc;
}
