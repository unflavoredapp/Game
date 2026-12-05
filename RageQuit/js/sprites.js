/**
 * RotMG-style 2D pixel sprites drawn from tiny grids, then scaled with
 * imageSmoothingEnabled=false so they stay crisp.
 */

const cache = new Map();

/** Parse a compact row string: `.` empty, letters map to palette keys */
function bake(key, rows, palette, scale = 3) {
  if (cache.has(key)) return cache.get(key);
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (!ch || ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  cache.set(key, c);
  return c;
}

function shade(hex, amt) {
  const n = hex.replace("#", "");
  const num = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0xff) + amt;
  let b = (num & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/** 4-direction index from angle */
export function dirFromAngle(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // 0 right, 1 down, 2 left, 3 up
  const q = Math.round(a / (Math.PI / 2)) % 4;
  return q;
}

function playerPalette(body, accent) {
  return {
    B: body,
    b: shade(body, -40),
    A: accent,
    S: "#f0c8a0",
    s: "#c48a5a",
    E: "#1a120c",
    O: "#2a1a10",
    W: "#eceff1",
    M: "#ffd54f",
  };
}

const PLAYER_DOWN = [
  "..OOOOOO..",
  ".OSSSSSSO.",
  ".OSESSESO.",
  ".OSSSSSSO.",
  "..BBBBBB..",
  ".BBBBBBBB.",
  ".BBABABBB.",
  ".BBBBBBBB.",
  "..BB..BB..",
  "..bb..bb..",
];

const PLAYER_UP = [
  "..OOOOOO..",
  ".OSSSSSSO.",
  ".OSSSSSSO.",
  ".OSSSSSSO.",
  "..BBBBBB..",
  ".BBBBBBBB.",
  ".BBBBBBBB.",
  ".BBBBBBBB.",
  "..BB..BB..",
  "..bb..bb..",
];

const PLAYER_SIDE = [
  "..OOOO....",
  ".OSSSSO...",
  ".OSESSO...",
  ".OSSSSO...",
  "..BBBB....",
  ".BBBBBB...",
  ".BBABBB...",
  ".BBBBBB...",
  "..BB.BB...",
  "..bb.bb...",
];

export function getPlayerSprite(body, accent, dir, frame = 0) {
  const pal = playerPalette(body, accent);
  const walk = frame % 2;
  let rows;
  let flip = false;
  if (dir === 1) {
    rows = PLAYER_DOWN.map((r) => r);
    if (walk) rows[8] = "..bb..BB..";
  } else if (dir === 3) {
    rows = PLAYER_UP.map((r) => r);
    if (walk) rows[8] = "..bb..BB..";
  } else if (dir === 0) {
    rows = PLAYER_SIDE;
  } else {
    rows = PLAYER_SIDE;
    flip = true;
  }
  const key = `p:${body}:${accent}:${dir}:${walk}:${flip}`;
  if (cache.has(key)) return { canvas: cache.get(key), flip: false };
  const baked = bake(`raw-${key}`, rows, pal, 3);
  if (!flip) {
    cache.set(key, baked);
    return { canvas: baked, flip: false };
  }
  const c = document.createElement("canvas");
  c.width = baked.width;
  c.height = baked.height;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.translate(c.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(baked, 0, 0);
  cache.set(key, c);
  return { canvas: c, flip: false };
}

const ENEMY_TEMPLATES = {
  pirate: [
    "..OOOOOO..",
    ".ORRRRRO..",
    ".OREEREO..",
    ".ORRRRRO..",
    "..BBBBBB..",
    ".BBBBBBBB.",
    ".BBBWBBBB.",
    "..BB..BB..",
  ],
  snake: [
    "..........",
    "...GGGG...",
    "..GGEEGG..",
    ".GGGGGGGG.",
    ".GGYGGGGG.",
    "..GGGGGG..",
    "...G..G...",
    "..........",
  ],
  medusa: [
    ".Y.Y.Y.Y..",
    "..GGGGGG..",
    ".GGEEEGGG.",
    ".GGGGGGGG.",
    "..GGGGGG..",
    ".GGGGGGGG.",
    "..G....G..",
    ".G......G.",
  ],
  djinn: [
    "...WWWW...",
    "..WPPPPW..",
    ".WPPEEPPW.",
    ".WPPPPPPW.",
    "..WPPPPW..",
    "...WWWW...",
    "..W....W..",
    ".W......W.",
  ],
  ent: [
    "..DDDDDD..",
    ".DDGGGGDD.",
    ".DGEGEGDD.",
    ".DDGGGGDD.",
    "..DDDDDD..",
    "..D.DD.D..",
    ".D..DD..D.",
    "D...DD...D",
  ],
  ghost: [
    "...WWWW...",
    "..WWEEWW..",
    ".WWWWWWWW.",
    ".WWWWWWWW.",
    ".WWWWWWWW.",
    ".W.WWWW.W.",
    ".W..WW..W.",
    "..........",
  ],
  demon: [
    "R..WWWW..R",
    ".RWWEEWWR.",
    ".WWWWWWWW.",
    ".WWWRRWWW.",
    "..WWWWWW..",
    ".WWWWWWWW.",
    ".W.WWWW.W.",
    "W...WW...W",
  ],
};

const ENEMY_PAL = {
  pirate: { O: "#5d4037", R: "#8d6e63", E: "#1a120c", B: "#6d4c41", W: "#eceff1" },
  snake: { G: "#7cb342", E: "#1b5e20", Y: "#ffee58" },
  medusa: { G: "#26a69a", E: "#004d40", Y: "#66bb6a" },
  djinn: { W: "#b39ddb", P: "#7e57c2", E: "#311b92" },
  ent: { D: "#5d4037", G: "#558b2f", E: "#1b5e20" },
  ghost: { W: "#eceff1", E: "#90a4ae" },
  demon: { W: "#fafafa", E: "#ff7043", R: "#d62828" },
};

export function getEnemySprite(type) {
  const rows = ENEMY_TEMPLATES[type] || ENEMY_TEMPLATES.pirate;
  const pal = ENEMY_PAL[type] || ENEMY_PAL.pirate;
  return bake(`e:${type}`, rows, pal, 3);
}

const TILE_GRASS_A = [
  "gggggggg",
  "gGgggGgg",
  "gggggggg",
  "ggGggggg",
  "gggggGgg",
  "gGgggggg",
  "ggggGggg",
  "gggggggg",
];
const TILE_GRASS_B = [
  "gggggggg",
  "gggGgggg",
  "gGggggGg",
  "gggggggg",
  "gggGgggg",
  "gggggGgg",
  "gGgggggg",
  "gggggggg",
];
const TILE_STONE = [
  "ssssssss",
  "sSSSssSs",
  "sSssssSs",
  "ssssSsss",
  "sSssssSs",
  "ssSsssSs",
  "sSssSsss",
  "ssssssss",
];
const TILE_NEXUS = [
  "nnnnnnnn",
  "nNNnNNnn",
  "nNnnnnNn",
  "nnnGGnnn",
  "nnnGGnnn",
  "nNnnnnNn",
  "nNNnNNnn",
  "nnnnnnnn",
];
const TILE_WALL = [
  "XXXXXXXX",
  "XxxxxxxX",
  "XxXXxXxX",
  "XxxxxxxX",
  "XxXXxXxX",
  "XxxxxxxX",
  "XxXXxXxX",
  "XXXXXXXX",
];
const TILE_PATH = [
  "pppppppp",
  "pPpppPpp",
  "pppppppp",
  "ppPppppp",
  "pppppPpp",
  "pPpppppp",
  "pppPpppp",
  "pppppppp",
];

export function getTileSprite(kind, variant = 0) {
  if (kind === "grass") {
    const rows = variant % 2 === 0 ? TILE_GRASS_A : TILE_GRASS_B;
    return bake(`t:grass:${variant % 2}`, rows, { g: "#2e7d32", G: "#388e3c" }, 4);
  }
  if (kind === "stone") {
    return bake("t:stone", TILE_STONE, { s: "#546e7a", S: "#78909c" }, 4);
  }
  if (kind === "nexus") {
    return bake("t:nexus", TILE_NEXUS, { n: "#455a64", N: "#607d8b", G: "#ffd54f" }, 4);
  }
  if (kind === "wall") {
    return bake("t:wall", TILE_WALL, { X: "#37474f", x: "#546e7a" }, 4);
  }
  if (kind === "path") {
    return bake("t:path", TILE_PATH, { p: "#6d4c41", P: "#8d6e63" }, 4);
  }
  return getTileSprite("grass", 0);
}

const BULLET_SHAPES = {
  sword: ["..Y..", ".YYY.", "YYYYY", ".YYY.", "..Y.."],
  arrow: ["..W..", "..W..", ".WWW.", "..C..", "..C.."],
  bolt: [".MM.", "MMMM", "MMMM", ".MM."],
  wand: ["..A..", ".AAA.", "AAAAA", ".AAA.", "..A.."],
  enemy: [".RR.", "RRRR", "RRRR", ".RR."],
  star: ["..Y..", ".YYY.", "YYYYY", ".YYY.", "..Y.."],
  ring: [".OO.", "O..O", "O..O", ".OO."],
};

export function getBulletSprite(shape, color) {
  const rows = BULLET_SHAPES[shape] || BULLET_SHAPES.enemy;
  const pal = {
    Y: color,
    W: color,
    C: shade(color, -30),
    M: color,
    A: color,
    R: color,
    O: color,
  };
  return bake(`b:${shape}:${color}`, rows, pal, 2);
}

const ITEM_ICON = [
  "........",
  "..XXXX..",
  ".XiiiiX.",
  ".XiiiiX.",
  ".XiiiiX.",
  ".XiiiiX.",
  "..XXXX..",
  "........",
];

export function getItemSprite(color) {
  return bake(`i:${color}`, ITEM_ICON, { X: shade(color, -50), i: color }, 3);
}

const PORTAL = [
  "...PPPP...",
  "..PggggP..",
  ".PgGGGGgP.",
  ".PgGyyGgP.",
  ".PgGyyGgP.",
  ".PgGGGGgP.",
  "..PggggP..",
  "...PPPP...",
];

export function getPortalSprite(frame = 0) {
  const glow = frame % 2 === 0 ? "#69f0ae" : "#00e676";
  return bake(`portal:${frame % 2}`, PORTAL, {
    P: "#263238",
    g: "#1b5e20",
    G: glow,
    y: "#ffd54f",
  }, 4);
}

export function drawSprite(ctx, canvas, x, y, opts = {}) {
  const { anchor = "center", scale = 1, alpha = 1 } = opts;
  const w = canvas.width * scale;
  const h = canvas.height * scale;
  const dx = anchor === "center" ? x - w / 2 : x;
  const dy = anchor === "center" ? y - h / 2 : y;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  ctx.drawImage(canvas, dx, dy, w, h);
  ctx.restore();
}

/** Floating damage / heal numbers */
export function drawDamageText(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = "bold 12px 'IBM Plex Mono', monospace";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#000";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
