/**
 * Open-source RotMG-inspired 8×8 / lo-fi sprites (CC0).
 * See assets/open/ATTRIBUTION.md
 */

const SCALE_CHAR = 4; // 8px → 32px (RotMG client feel)
const SCALE_TILE = 2; // 16px → 32px world tiles

/** @type {Record<string, HTMLImageElement>} */
const images = {};
let ready = false;
const cache = new Map();

export const ASSET_PATHS = {
  rotmg: "assets/open/rotmg_chars.png",
  glacialan: "assets/open/glacialan_chars.png",
  charpack: "assets/open/charpack8.png",
  dungeon: "assets/open/puny_dungeon.png",
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export async function loadAssets() {
  if (ready) return;
  const entries = Object.entries(ASSET_PATHS);
  const loaded = await Promise.all(entries.map(([, src]) => loadImage(src)));
  entries.forEach(([key], i) => {
    images[key] = loaded[i];
  });
  ready = true;
}

export function assetsReady() {
  return ready;
}

function bake(key, drawFn, w, h) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx);
  cache.set(key, c);
  return c;
}

function slice(sheet, sx, sy, sw, sh, scale, key, opts = {}) {
  const { flipX = false, chroma = null } = opts;
  return bake(
    key,
    (ctx) => {
      if (flipX) {
        ctx.translate(sw * scale, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(sheet, sx, sy, sw, sh, 0, 0, sw * scale, sh * scale);
      if (chroma) {
        const id = ctx.getImageData(0, 0, sw * scale, sh * scale);
        const d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] === chroma[0] && d[i + 1] === chroma[1] && d[i + 2] === chroma[2]) d[i + 3] = 0;
        }
        ctx.putImageData(id, 0, 0);
      }
    },
    sw * scale,
    sh * scale
  );
}

/** doomista RotMG-inspired pack indices */
const CLASS_INDEX = {
  knight: 1, // yellow paladin / knight
  archer: 3, // teal ranger with bow
  wizard: 2, // red hooded mage
  priest: 0, // green adventurer stand-in
};

export function dirFromAngle(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round(a / (Math.PI / 2)) % 4;
}

export function getPlayerSprite(_body, _accent, dir, frame = 0, classId = "knight") {
  const sheet = images.rotmg;
  if (!sheet) return placeholder(32);
  const n = CLASS_INDEX[classId] ?? 1;
  const sx = n * 68 + 2;
  const sy = 2;
  const flipX = dir === 2;
  const bobKey = frame % 2;
  return slice(sheet, sx, sy, 66, 66, 0.55, `p:${classId}:${dir}:${bobKey}`, { flipX });
  // 66 * 0.55 ≈ 36px — readable RotMG-ish size
}

/** Glacialan 8×8 sheet (16×5). coords are [col,row] */
const ENEMY_XY = {
  pirate: [8, 3], // green goblin/orc row
  snake: [0, 4], // green slime
  medusa: [12, 2], // horned demon
  djinn: [14, 2], // purple/blue demon
  ent: [10, 4], // brown beast
  ghost: [15, 2], // pale/grey
  demon: [11, 2], // red demon boss
};

export function getEnemySprite(type, frame = 0) {
  const sheet = images.glacialan;
  if (!sheet) return placeholder(32);
  const [x, y] = ENEMY_XY[type] || ENEMY_XY.pirate;
  const scale = type === "demon" || type === "medusa" ? SCALE_CHAR + 1 : SCALE_CHAR;
  const fx = frame % 2 === 0 ? x : Math.min(15, x + (type === "snake" ? 1 : 0));
  return slice(sheet, fx * 8, y * 8, 8, 8, scale, `e:${type}:${fx}:${scale}`);
}

/** Puny dungeon 16×16, 26 cols */
function dungeonTile(index, scale = SCALE_TILE) {
  const sheet = images.dungeon;
  if (!sheet) return placeholder(32);
  const cols = 26;
  const sx = (index % cols) * 16;
  const sy = Math.floor(index / cols) * 16;
  return slice(sheet, sx, sy, 16, 16, scale, `dtile:${index}:${scale}`);
}

export function getTileSprite(kind, variant = 0) {
  // Puny Dungeon indices (see numbered sheet): grass 8–15, stone 0–7, walls 142+
  if (kind === "grass") return dungeonTile(8 + (variant % 4));
  if (kind === "path") return dungeonTile(34 + (variant % 4));
  if (kind === "stone") return dungeonTile(2 + (variant % 3));
  if (kind === "nexus") return dungeonTile(4 + (variant % 2));
  if (kind === "wall") return dungeonTile(142 + (variant % 3));
  return dungeonTile(8);
}

export function getPropSprite(kind, frame = 0) {
  if (kind === "torch") return dungeonTile(16 + (frame % 8), 2);
  if (kind === "bush") return dungeonTile(10);
  if (kind === "rock") return dungeonTile(6);
  if (kind === "flower") return dungeonTile(11);
  return dungeonTile(10);
}

export function getBulletSprite(shape, _color) {
  // Puny dungeon projectile strips (vertical beams / fire / void)
  const map = {
    sword: 68,
    arrow: 120,
    bolt: 94,
    wand: 69,
    enemy: 71,
    star: 97,
    ring: 74,
  };
  const idx = map[shape] ?? 71;
  return dungeonTile(idx, 1);
}

export function getItemSprite(_color, slot = "weapon") {
  const sheet = images.charpack;
  if (!sheet) return dungeonTile(42, 2);
  const map = {
    weapon: [0, 6],
    ability: [1, 6],
    armor: [2, 5],
    ring: [0, 7],
    potion: [3, 7],
  };
  const [cx, cy] = map[slot] || map.weapon;
  return slice(sheet, cx * 8, cy * 8, 8, 8, 3, `i:${slot}`, { chroma: [255, 0, 255] });
}

export function getPortalSprite(frame = 0) {
  // Arch / portal object tiles
  return dungeonTile(frame % 2 === 0 ? 60 : 86, 3);
}

function placeholder(size) {
  return bake(
    `ph:${size}`,
    (ctx) => {
      ctx.fillStyle = "#444";
      ctx.fillRect(0, 0, size, size);
    },
    size,
    size
  );
}

export function getShadowSprite() {
  return bake(
    "shadow",
    (ctx) => {
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(12, 6, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    24,
    12
  );
}

export function drawSprite(ctx, canvas, x, y, opts = {}) {
  const { anchor = "center", scale = 1, alpha = 1, bob = 0 } = opts;
  const w = canvas.width * scale;
  const h = canvas.height * scale;
  const dx = anchor === "center" ? x - w / 2 : x;
  const dy = (anchor === "center" ? y - h / 2 : y) + bob;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  ctx.drawImage(canvas, dx, dy, w, h);
  ctx.restore();
}

export function drawShadow(ctx, x, y, size = 1) {
  drawSprite(ctx, getShadowSprite(), x, y + 10 * size, { scale: size });
}

export function drawDamageText(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = "bold 11px 'IBM Plex Mono', monospace";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#000";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
