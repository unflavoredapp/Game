import { TILE } from "./config.js";
import {
  getActiveDungeonId,
  getDungeon,
  mapFromDungeon,
  ensureSeedDungeons,
} from "./dungeon.js";
import { drawSprite, getPortalSprite, getPropSprite, getTileSprite } from "./sprites.js";

/** Prefer active custom dungeon; else procedural realm */
export function buildPlayMap() {
  ensureSeedDungeons();
  const id = getActiveDungeonId();
  const doc = id ? getDungeon(id) : null;
  if (doc) return mapFromDungeon(doc);
  return buildRealm();
}

/** 0 grassA, 1 grassB, 2 path, 3 stone, 4 nexus, 5 wall */
export function buildRealm() {
  const cols = 64;
  const rows = 64;
  const tiles = new Uint8Array(cols * rows);
  const solids = new Uint8Array(cols * rows);
  const props = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const edge = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
      if (edge) {
        tiles[i] = 5;
        solids[i] = 1;
        continue;
      }
      if (x >= 28 && x <= 35 && y >= 28 && y <= 35) {
        tiles[i] = 4;
        continue;
      }
      if ((x >= 30 && x <= 33) || (y >= 30 && y <= 33)) {
        tiles[i] = 2;
        continue;
      }
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const r = n - Math.floor(n);
      if (r > 0.93 && !(x > 26 && x < 37 && y > 26 && y < 37)) {
        tiles[i] = 5;
        solids[i] = 1;
      } else if (r > 0.8) {
        tiles[i] = 3;
      } else {
        tiles[i] = (x + y) % 2;
      }

      // Decorative props on walkable grass/stone
      if (!solids[i] && tiles[i] !== 4 && tiles[i] !== 2) {
        const p = Math.sin(x * 91.7 + y * 23.3) * 23347.1;
        const pr = p - Math.floor(p);
        if (pr > 0.97) props.push({ kind: "bush", x: (x + 0.5) * TILE, y: (y + 0.55) * TILE });
        else if (pr > 0.945) props.push({ kind: "rock", x: (x + 0.5) * TILE, y: (y + 0.55) * TILE });
        else if (pr > 0.93) props.push({ kind: "flower", x: (x + 0.5) * TILE, y: (y + 0.55) * TILE });
      }
    }
  }

  // Clear ring around nexus + place plaza torches
  for (let y = 26; y <= 37; y++) {
    for (let x = 26; x <= 37; x++) {
      const i = y * cols + x;
      if (tiles[i] === 5 && !(x === 0 || y === 0 || x === cols - 1 || y === rows - 1)) {
        tiles[i] = 2;
        solids[i] = 0;
      }
    }
  }
  props.push(
    { kind: "torch", x: 28.3 * TILE, y: 28.3 * TILE },
    { kind: "torch", x: 35.7 * TILE, y: 28.3 * TILE },
    { kind: "torch", x: 28.3 * TILE, y: 35.7 * TILE },
    { kind: "torch", x: 35.7 * TILE, y: 35.7 * TILE }
  );

  return {
    cols,
    rows,
    tiles,
    solids,
    props,
    width: cols * TILE,
    height: rows * TILE,
    portal: { x: 32.5 * TILE, y: 27.5 * TILE, r: 22 },
    nexusRect: { x: 28 * TILE, y: 28 * TILE, w: 8 * TILE, h: 8 * TILE },
  };
}

export function blockedAt(map, x, y, radius = 10) {
  const samples = [
    [x - radius, y],
    [x + radius, y],
    [x, y - radius],
    [x, y + radius],
    [x, y],
  ];
  for (const [sx, sy] of samples) {
    const tx = Math.floor(sx / TILE);
    const ty = Math.floor(sy / TILE);
    if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return true;
    if (map.solids[ty * map.cols + tx]) return true;
  }
  return false;
}

export function tryMove(map, ent, nx, ny) {
  if (!blockedAt(map, nx, ent.y, ent.r * 0.7)) ent.x = nx;
  if (!blockedAt(map, ent.x, ny, ent.r * 0.7)) ent.y = ny;
}

export function drawMap(ctx, map, camera, portalFrame = 0) {
  const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
  const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
  const x1 = Math.min(map.cols - 1, Math.ceil((camera.x + 800) / TILE) + 1);
  const y1 = Math.min(map.rows - 1, Math.ceil((camera.y + 600) / TILE) + 1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = map.tiles[y * map.cols + x];
      let kind = "grass";
      let variant = 0;
      if (t === 0) {
        kind = "grass";
        variant = 0;
      } else if (t === 1) {
        kind = "grass";
        variant = 1;
      } else if (t === 2) kind = "path";
      else if (t === 3) kind = "stone";
      else if (t === 4) kind = "nexus";
      else if (t === 5) kind = "wall";
      const spr = getTileSprite(kind, variant);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, x * TILE, y * TILE, TILE, TILE);
    }
  }

  for (const p of map.props) {
    if (
      p.x < camera.x - 40 ||
      p.y < camera.y - 40 ||
      p.x > camera.x + 840 ||
      p.y > camera.y + 640
    ) {
      continue;
    }
    drawSprite(ctx, getPropSprite(p.kind, portalFrame), p.x, p.y);
  }

  const portal = getPortalSprite(portalFrame);
  drawSprite(ctx, portal, map.portal.x, map.portal.y);

  // Portal prompt
  ctx.fillStyle = "rgba(255,245,157,0.95)";
  ctx.font = "bold 11px 'IBM Plex Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("REALM PORTAL", map.portal.x, map.portal.y - 28);
}
