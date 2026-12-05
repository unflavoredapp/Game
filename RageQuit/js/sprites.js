/**
 * OpenRealm / GraveBound sprite pipeline (8×8 lo-fi, nearest-neighbor).
 * Sheets live in assets/openrealm/ — see ATTRIBUTION.md
 */

const SCALE_CHAR = 4; // 8px → 32px
const SCALE_TILE = 4; // 8px → 32px world tiles

/** @type {Record<string, HTMLImageElement>} */
const images = {};
/** @type {Record<string, any>} */
let classAnims = {};
let ready = false;
const cache = new Map();

export const ASSET_PATHS = {
  classes: "assets/openrealm/gravebound-classes.png",
  enemies8: "assets/openrealm/8x_Enemy_Spritesheet_01.png",
  enemies16: "assets/openrealm/16x_Enemy_Spritesheet_01.png",
  bosses: "assets/openrealm/gravebound-bosses.png",
  terrain: "assets/openrealm/gravebound-terrain.png",
  ground: "assets/openrealm/GroundTiles_8x_01.png",
  walls: "assets/openrealm/WallTiles_8x_01.png",
  misc: "assets/openrealm/gravebound-misc.png",
  portals: "assets/openrealm/gravebound-portals.png",
  projectiles: "assets/openrealm/gravebound-projectiles.png",
  items: "assets/openrealm/gravebound-items.png",
  features: "assets/openrealm/lofi_dungeon_features.png",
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
  const [loaded, animJson] = await Promise.all([
    Promise.all(entries.map(([, src]) => loadImage(src))),
    fetch("assets/openrealm/class_anims.json").then((r) => r.json()),
  ]);
  entries.forEach(([key], i) => {
    images[key] = loaded[i];
  });
  classAnims = Object.fromEntries(
    animJson.map((a) => {
      const id =
        a.className === "Trapper"
          ? "archer"
          : String(a.className || "").toLowerCase();
      return [id, a];
    })
  );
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
  const { flipX = false } = opts;
  return bake(
    key,
    (ctx) => {
      if (flipX) {
        ctx.translate(sw * scale, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(sheet, sx, sy, sw, sh, 0, 0, sw * scale, sh * scale);
    },
    sw * scale,
    sh * scale
  );
}

function cell(sheetKey, col, row, size = 8, scale = SCALE_CHAR, cacheKey = "") {
  const sheet = images[sheetKey];
  if (!sheet) return placeholder(size * scale);
  return slice(
    sheet,
    col * size,
    row * size,
    size,
    size,
    scale,
    cacheKey || `${sheetKey}:${col}:${row}:${size}:${scale}`
  );
}

/** dir: 0 down/south, 1 left/west, 2 right/east, 3 up/north */
export function dirFromAngle(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // OpenRealm: side / front / back
  if (a >= Math.PI * 0.25 && a < Math.PI * 0.75) return 0; // down
  if (a >= Math.PI * 0.75 && a < Math.PI * 1.25) return 1; // left
  if (a >= Math.PI * 1.25 && a < Math.PI * 1.75) return 3; // up
  return 2; // right
}

function animFrame(classId, dir, frame, attacking) {
  const anim = classAnims[classId] || classAnims.knight;
  if (!anim) return { col: 0, row: 0, flipX: false, w: 8 };
  let key = "idle_front";
  let flipX = false;
  if (attacking) {
    if (dir === 3) key = "attack_up";
    else if (dir === 0) key = "attack_down";
    else {
      key = "attack_side";
      flipX = dir === 1;
    }
  } else if (frame) {
    if (dir === 3) key = "walk_back";
    else if (dir === 0) key = "walk_front";
    else {
      key = "walk_side";
      flipX = dir === 1;
    }
  } else {
    if (dir === 3) key = "idle_back";
    else if (dir === 0) key = "idle_front";
    else {
      key = "idle_side";
      flipX = dir === 1;
    }
  }
  const track = anim.animations[key] || anim.animations.idle_front;
  const frames = track.frames;
  const f = frames[frame % frames.length];
  return {
    col: f.col,
    row: f.row,
    flipX,
    w: f.spriteWidth || anim.spriteSize || 8,
  };
}

export function getPlayerSprite(_body, _accent, dir, frame = 0, classId = "knight") {
  const sheet = images.classes;
  if (!sheet) return placeholder(32);
  // Caller passes 1 while attacking, otherwise walkFrame 0/1
  const isAttack = frame === 1;
  const step = isAttack ? 1 : frame % 2;
  const f = animFrame(classId, dir, step, isAttack);
  const h = 8;
  const w = f.w;
  return slice(
    sheet,
    f.col * 8,
    f.row * 8,
    w,
    h,
    SCALE_CHAR,
    `p:${classId}:${dir}:${frame}:${f.col}:${f.row}:${w}`,
    { flipX: f.flipX }
  );
}

/**
 * OpenRealm 8× enemy sheet rows (col 0) + 16× bosses for gods.
 * Indices from enemies.json on grave-bound game-data.
 */
const ENEMY_DEF = {
  pirate: { sheet: "enemies8", col: 0, row: 17, size: 8 }, // Goblin Clubber
  snake: { sheet: "enemies16", col: 0, row: 2, size: 16 }, // Deepcoil Serpent
  medusa: { sheet: "enemies16", col: 0, row: 7, size: 16 }, // Duskweb Broodmother
  djinn: { sheet: "enemies8", col: 0, row: 10, size: 8 }, // Crimson Mystic
  ent: { sheet: "enemies8", col: 0, row: 18, size: 8 }, // Goblin Axeguard
  ghost: { sheet: "enemies16", col: 0, row: 3, size: 16 }, // Wraith Sovereign
  demon: { sheet: "enemies16", col: 0, row: 11, size: 16 }, // Fallen Warlord
};

export function getEnemySprite(type, frame = 0) {
  const def = ENEMY_DEF[type] || ENEMY_DEF.pirate;
  const scale = def.size === 16 ? 3 : SCALE_CHAR;
  const col = def.col + (frame % 2 === 1 && def.size === 8 ? 1 : 0);
  return cell(def.sheet, col, def.row, def.size, scale, `e:${type}:${col}:${def.row}:${scale}`);
}

export function getTileSprite(kind, variant = 0) {
  // OpenRealm tile ids → sheet cells (8×8)
  if (kind === "grass") {
    const variants = [
      [20, 1],
      [22, 1],
      [14, 1],
      [5, 1],
    ];
    const [c, r] = variants[variant % variants.length];
    return cell("terrain", c, r, 8, SCALE_TILE, `t:grass:${c}:${r}`);
  }
  if (kind === "path") {
    const variants = [
      [4, 4],
      [5, 4],
      [6, 4],
      [7, 4],
    ];
    const [c, r] = variants[variant % variants.length];
    return cell("ground", c, r, 8, SCALE_TILE, `t:path:${c}:${r}`);
  }
  if (kind === "stone") {
    const variants = [
      [7, 0],
      [4, 0],
      [5, 0],
    ];
    const [c, r] = variants[variant % variants.length];
    return cell("ground", c, r, 8, SCALE_TILE, `t:stone:${c}:${r}`);
  }
  if (kind === "nexus") {
    // Wood plaza floor — nexus hub feel
    const variants = [
      [4, 2],
      [5, 2],
    ];
    const [c, r] = variants[variant % variants.length];
    return cell("ground", c, r, 8, SCALE_TILE, `t:nexus:${c}:${r}`);
  }
  if (kind === "wall") {
    const variants = [
      [1, 0],
      [2, 0],
      [3, 0],
    ];
    const [c, r] = variants[variant % variants.length];
    return cell("walls", c, r, 8, SCALE_TILE, `t:wall:${c}:${r}`);
  }
  return cell("terrain", 20, 1, 8, SCALE_TILE, "t:fallback");
}

export function getPropSprite(kind, frame = 0) {
  if (kind === "torch") {
    // Misc row 4 trees / lit props — use candle-ish gem + tree pulse
    return cell("misc", 4 + (frame % 2), 4, 8, SCALE_TILE, `prop:torch:${frame % 2}`);
  }
  if (kind === "bush") return cell("misc", 1, 4, 8, SCALE_TILE, "prop:bush");
  if (kind === "rock") return cell("misc", 0, 5, 8, SCALE_TILE, "prop:rock");
  if (kind === "flower") return cell("misc", 8, 5, 8, SCALE_TILE, "prop:flower");
  return cell("misc", 1, 4, 8, SCALE_TILE, "prop:fallback");
}

export function getBulletSprite(shape, _color) {
  // gravebound-projectiles.png — 8×8 strip
  const map = {
    sword: 0,
    arrow: 2,
    bolt: 4,
    wand: 5,
    enemy: 7,
    star: 9,
    ring: 11,
  };
  const idx = map[shape] ?? 7;
  return cell("projectiles", idx, 0, 8, 2, `b:${shape}:${idx}`);
}

export function getItemSprite(_color, slot = "weapon") {
  // gravebound-items.png — 8×8 grid (~19 cols)
  const map = {
    weapon: [0, 0],
    ability: [2, 0],
    armor: [4, 1],
    ring: [6, 2],
    potion: [1, 3],
  };
  const [c, r] = map[slot] || map.weapon;
  return cell("items", c, r, 8, 3, `i:${slot}:${c}:${r}`);
}

export function getPortalSprite(frame = 0) {
  // OpenRealm glowing nexus portal (misc 6,1) — scale pulse only, no sheet flicker
  const pulse = 5 + (frame % 2);
  return cell("misc", 6, 1, 8, pulse, `portal:misc:6:${pulse}`);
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
