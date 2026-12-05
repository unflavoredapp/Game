/**
 * Higher-detail RotMG-style 2D pixel sprites.
 * Tiny grids → scaled canvases with imageSmoothingEnabled=false.
 */

const cache = new Map();

function bake(key, rows, palette, scale = 3) {
  if (cache.has(key)) return cache.get(key);
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = rows[y].padEnd(w, ".");
    for (let x = 0; x < w; x++) {
      const ch = row[x];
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
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  const num = parseInt(full, 16);
  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0xff) + amt;
  let b = (num & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function dirFromAngle(angle) {
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round(a / (Math.PI / 2)) % 4;
}

function playerPalette(body, accent) {
  return {
    B: body,
    b: shade(body, -45),
    D: shade(body, -70),
    A: accent,
    a: shade(accent, -35),
    S: "#f0c8a0",
    s: "#c48a5a",
    E: "#1a120c",
    O: "#3e2723",
    o: "#5d4037",
    W: "#eceff1",
    M: "#ffd54f",
    m: "#ffb300",
    R: "#ef5350",
    C: "#90caf9",
    G: "#aed581",
    X: "#b0bec5",
    Y: "#ffe082",
  };
}

/** 16-wide detailed player sheets with class weapon silhouettes */
const PLAYER = {
  down: [
    "......OOOOOO......",
    ".....OSSSSSSO.....",
    "....OSESSESESO....",
    "....OSSSSSSSSO....",
    ".....OSSSSSSO.....",
    "......BBBBBB......",
    "....BBBBBBBBBB....",
    "...BBBABABAABBB...",
    "...BBBBBBBBBBBB...",
    "...BBBBBBBBBBBB...",
    "....BBBBDBBBBB....",
    ".....BB....BB.....",
    ".....bb....bb.....",
    ".....DD....DD.....",
  ],
  up: [
    "......OOOOOO......",
    ".....OSSSSSSO.....",
    "....OSSSSSSSSO....",
    "....OSSSSSSSSO....",
    ".....OSSSSSSO.....",
    "......BBBBBB......",
    "....BBBBBBBBBB....",
    "...BBBBBBBBBBBB...",
    "...BBBBBBBBBBBB...",
    "...BBBBBBBBBBBB...",
    "....BBBBDBBBBB....",
    ".....BB....BB.....",
    ".....bb....bb.....",
    ".....DD....DD.....",
  ],
  side: [
    "......OOOO........",
    ".....OSSSSO.......",
    "....OSESSSO.......",
    "....OSSSSSO.......",
    ".....OSSSSO.......",
    "......BBBB........",
    "....BBBBBBB.......",
    "...BBBABBBB.......",
    "...BBBBBBBB.......",
    "...BBBBBBBB.......",
    "....BBBDBBB.......",
    ".....BB..BB.......",
    ".....bb..bb.......",
    ".....DD..DD.......",
  ],
};

const WEAPON_OVERLAY = {
  knight: {
    0: ["................YY", "...............Ym.", "..............Ym..", ".............Ym...", "............XX...."],
    1: [".........Y........", ".........Y........", ".........m........", ".........X........", ".........X........"],
    2: ["YY................", ".mY...............", "..mY..............", "...mY.............", "....XX............"],
    3: [".........Y........", ".........Y........", ".........m........", ".........X........", ".........X........"],
  },
  archer: {
    0: ["................G.", "...............G..", "..............G...", ".............C....", "............C....."],
    1: ["........G.........", ".......G.G........", "......G...G.......", ".......CCC........"],
    2: [".G................", "..G...............", "...G..............", "....C.............", ".....C............"],
    3: ["........G.........", ".......G.G........", "......G...G.......", ".......CCC........"],
  },
  wizard: {
    0: ["................R.", "...............Rm.", "..............Rm..", ".............XX...", "............XX...."],
    1: [".........R........", ".........m........", ".........R........", ".........X........", ".........X........"],
    2: [".R................", ".mR...............", "..mR..............", "...XX.............", "....XX............"],
    3: [".........R........", ".........m........", ".........R........", ".........X........", ".........X........"],
  },
  priest: {
    0: ["................Y.", "...............YW.", "..............YW..", ".............XX...", "............XX...."],
    1: [".........Y........", ".........W........", ".........Y........", ".........X........", ".........X........"],
    2: [".Y................", ".WY...............", "..WY..............", "...XX.............", "....XX............"],
    3: [".........Y........", ".........W........", ".........Y........", ".........X........", ".........X........"],
  },
};

function mergeOverlay(baseRows, overlayRows) {
  const h = Math.max(baseRows.length, overlayRows.length);
  const w = Math.max(
    ...baseRows.map((r) => r.length),
    ...overlayRows.map((r) => r.length)
  );
  const out = [];
  for (let y = 0; y < h; y++) {
    let row = (baseRows[y] || "").padEnd(w, ".");
    const ov = (overlayRows[y] || "").padEnd(w, ".");
    let merged = "";
    for (let x = 0; x < w; x++) {
      merged += ov[x] !== "." ? ov[x] : row[x] || ".";
    }
    out.push(merged);
  }
  return out;
}

function flipRows(rows) {
  return rows.map((r) => r.split("").reverse().join(""));
}

export function getPlayerSprite(body, accent, dir, frame = 0, classId = "knight") {
  const pal = playerPalette(body, accent);
  const walk = frame % 2;
  let rows;
  if (dir === 1) rows = PLAYER.down.map((r) => r);
  else if (dir === 3) rows = PLAYER.up.map((r) => r);
  else rows = PLAYER.side.map((r) => r);

  if (walk) {
    if (dir === 1 || dir === 3) {
      rows[11] = rows[11].replace("BB....BB", "bb....BB");
      rows[12] = rows[12].replace("bb....bb", "BB....bb");
    } else {
      rows[11] = rows[11].replace("BB..BB", "bb..BB");
      rows[12] = rows[12].replace("bb..bb", "BB..bb");
    }
  }

  const overlays = WEAPON_OVERLAY[classId] || WEAPON_OVERLAY.knight;
  let ov = overlays[dir] || overlays[1];
  if (dir === 2) {
    rows = flipRows(rows);
    ov = flipRows(overlays[0]);
  }
  rows = mergeOverlay(rows, ov);

  const key = `p2:${body}:${accent}:${dir}:${walk}:${classId}`;
  return bake(key, rows, pal, 3);
}

const ENEMY = {
  pirate: [
    "......oooooo......",
    ".....oRRRRRRo.....",
    "....oREEREERRo....",
    "....oRRRRRRRRo....",
    ".....oRRRRRRo.....",
    "......BBBBBB......",
    "....BBBWBBWBBB....",
    "...BBBBBBBBBBBB...",
    "...BBBBBBBBBBBB...",
    "....BBB..BBB......",
    "....bb....bb......",
    "....DD....DD......",
  ],
  snake: [
    "..................",
    "......GGGGGG......",
    "....GGYGGGYGGG....",
    "...GGEEEEEEGGG....",
    "...GGGGYGGGGGG....",
    "....GGGGGGGGGG....",
    ".....GGGGGGGG.....",
    "......GG..GG......",
    ".....GG....GG.....",
    "....G........G....",
  ],
  medusa: [
    ".Y.Y..Y..Y..Y.Y...",
    "..G.GGGGGGGG.G....",
    ".GGGGEEEEEEGGGG...",
    ".GGGGGGGGGGGGGG...",
    "..GGGGYGGYGGGG....",
    "...GGGGGGGGGG.....",
    "..GGGGGGGGGGGG....",
    ".GG..GGGGGG..GG...",
    "G......GG......G..",
    ".......GG.........",
  ],
  djinn: [
    "......WWWWWW......",
    "....WWPPPPPPWW....",
    "...WPPEEEPPEEPW...",
    "...WPPPPPPPPPPW...",
    "....WWPPPPPPWW....",
    ".....WWWWWWWW.....",
    "....W..WWWW..W....",
    "...W....WW....W...",
    "..W......W.....W..",
    ".W..............W.",
  ],
  ent: [
    ".....DDDDDDDD.....",
    "...DDGGGGGGGGDD...",
    "..DDGEGEGEGEGGDD..",
    "..DDGGGGGGGGGGDD..",
    "...DDGGGGGGGGDD...",
    "....DDDDDDDDDD....",
    "....D..DDDD..D....",
    "...D...DDDD...D...",
    "..D....DDDD....D..",
    ".D.....DDDD.....D.",
  ],
  ghost: [
    "......WWWWWW......",
    "....WWEEEEEEWW....",
    "...WWWWWWWWWWWW...",
    "...WWWWWWWWWWWW...",
    "...WWWWWWWWWWWW...",
    "...WW.WWWWWW.WW...",
    "...W...WWWW...W...",
    "...W....WW....W...",
    "..................",
  ],
  demon: [
    "R.....WWWWWW.....R",
    ".R..WWEEEEEEWW..R.",
    "..RWWWWWWWWWWWWR..",
    "...WWWRRRRRRWWW...",
    "...WWWWWWWWWWWW...",
    "..WWWWWWWWWWWWWW..",
    "..W.WWWWWWWWWW.W..",
    ".W...WWWWWWWW...W.",
    "W.....WWWWWW.....W",
    ".......WWWW.......",
  ],
};

const ENEMY_PAL = {
  pirate: {
    o: "#4e342e",
    R: "#8d6e63",
    E: "#1a120c",
    B: "#6d4c41",
    W: "#eceff1",
    b: "#5d4037",
    D: "#3e2723",
  },
  snake: { G: "#7cb342", Y: "#ffee58", E: "#1b5e20" },
  medusa: { G: "#26a69a", Y: "#66bb6a", E: "#004d40" },
  djinn: { W: "#b39ddb", P: "#7e57c2", E: "#311b92" },
  ent: { D: "#5d4037", G: "#558b2f", E: "#1b5e20" },
  ghost: { W: "#eceff1", E: "#90a4ae" },
  demon: { W: "#fafafa", E: "#ff7043", R: "#d62828" },
};

export function getEnemySprite(type, frame = 0) {
  const rows = (ENEMY[type] || ENEMY.pirate).map((r) => r);
  if (frame % 2 && (type === "ghost" || type === "djinn")) {
    // bob: shift content hint via bottom transparency already; nudge palette flash
  }
  return bake(`e2:${type}:${frame % 2}`, rows, ENEMY_PAL[type] || ENEMY_PAL.pirate, 3);
}

const TILES = {
  grassA: [
    "gggggggggggggggg",
    "gGgggggGgggggggg",
    "gggggggggggGgggg",
    "gggGgggggggggggg",
    "gggggggGgggggGgg",
    "gGgggggggggggggg",
    "gggggGggggGggggg",
    "gggggggggggggggg",
    "ggGggggggggggGgg",
    "gggggggGgggggggg",
    "gggggggggggGgggg",
    "gGgggggggggggggg",
    "gggggGgggggggGgg",
    "ggggggggGggggggg",
    "gggGgggggggggggg",
    "gggggggggggggggg",
  ],
  grassB: [
    "gggggggggggggggg",
    "ggggGgggggggGggg",
    "ggggggggGggggggg",
    "gGgggggggggggggg",
    "ggggggggggGggggg",
    "gggGggggggggggGg",
    "gggggggGgggggggg",
    "gggggggggggggggg",
    "ggGgggggggGggggg",
    "gggggggggggggGgg",
    "gggggGgggggggggg",
    "ggggggggggGggggg",
    "gGgggggggggggggg",
    "ggggggGggggggggg",
    "gggggggggggGgggg",
    "gggggggggggggggg",
  ],
  path: [
    "pppppppppppppppp",
    "pPppppPppppPpppp",
    "pppppppppppppppp",
    "ppPppppppPpppppp",
    "ppppppPppppppPpp",
    "pPpppppppppppppp",
    "ppppPppppPpppppp",
    "pppppppppppppppp",
    "ppPppppppppPpppp",
    "ppppppPppppppppp",
    "pPppppppppPppppp",
    "ppppPppppppppPpp",
    "ppppppppPppppppp",
    "ppPppppppppPpppp",
    "ppppppPppppppppp",
    "pppppppppppppppp",
  ],
  stone: [
    "ssssssssssssssss",
    "sSSSssSsssSSSsss",
    "sSsssSssssSsssSs",
    "ssssssSsssssssss",
    "sSsssssssSssssSs",
    "ssSsssSssssSssss",
    "sSsssssssSssSsss",
    "ssssSsssssssssss",
    "sSSSsssSsssSSSss",
    "sSsssSsssssSsssS",
    "ssssssssSsssssss",
    "sSsssssSsssssSss",
    "ssSsssSssssSssss",
    "sSsssssssSssSsss",
    "ssssSssssssssSss",
    "ssssssssssssssss",
  ],
  nexus: [
    "nnnnnnnnnnnnnnnn",
    "nNNnNNnNNnNNnNnn",
    "nNnnnnnnnnnnnnNn",
    "nNnnnGGGGnnnnnNn",
    "nNnnnGyyGnnnnnNn",
    "nNnnnGyyGnnnnnNn",
    "nNnnnGGGGnnnnnNn",
    "nNnnnnnnnnnnnnNn",
    "nNnnnnnnnnnnnnNn",
    "nNnnnGGGGnnnnnNn",
    "nNnnnGyyGnnnnnNn",
    "nNnnnGyyGnnnnnNn",
    "nNnnnGGGGnnnnnNn",
    "nNnnnnnnnnnnnnNn",
    "nNNnNNnNNnNNnNnn",
    "nnnnnnnnnnnnnnnn",
  ],
  wall: [
    "XXXXXXXXXXXXXXXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XxxxxxxxxxxxxxxX",
    "XxXXxXXxXXxXXxXX",
    "XXXXXXXXXXXXXXXX",
  ],
};

export function getTileSprite(kind, variant = 0) {
  if (kind === "grass") {
    const rows = variant % 2 === 0 ? TILES.grassA : TILES.grassB;
    return bake(`t2:grass:${variant % 2}`, rows, { g: "#2e7d32", G: "#43a047" }, 2);
  }
  if (kind === "path") return bake("t2:path", TILES.path, { p: "#6d4c41", P: "#8d6e63" }, 2);
  if (kind === "stone") return bake("t2:stone", TILES.stone, { s: "#546e7a", S: "#78909c" }, 2);
  if (kind === "nexus") {
    return bake("t2:nexus", TILES.nexus, { n: "#455a64", N: "#607d8b", G: "#ffd54f", y: "#fff176" }, 2);
  }
  if (kind === "wall") return bake("t2:wall", TILES.wall, { X: "#263238", x: "#546e7a" }, 2);
  return getTileSprite("grass", 0);
}

const PROPS = {
  bush: [
    "..gggg..",
    ".gGggGg.",
    "gGgggGgg",
    "ggGgggGg",
    ".ggGGgg.",
    "..dddd..",
  ],
  rock: [
    "..ssss..",
    ".sSSSss.",
    "sSsssSSs",
    "ssSsssSs",
    ".ssssss.",
  ],
  flower: [
    "...y....",
    "..yRy...",
    "...y....",
    "...g....",
    "...g....",
  ],
  torch: [
    "....yy....",
    "...yoyy...",
    "..yyooyy..",
    "...yoy....",
    "....XX....",
    "....XX....",
    "....XX....",
    "...XXXX...",
  ],
};

export function getPropSprite(kind, frame = 0) {
  if (kind === "torch") {
    const rows = PROPS.torch.map((r) => r);
    if (frame % 2) rows[0] = "..y.y...";
    return bake(`prop:torch:${frame % 2}`, rows, { y: "#ffee58", o: "#ff9800", X: "#5d4037", R: "#ef5350" }, 3);
  }
  if (kind === "bush") return bake("prop:bush", PROPS.bush, { g: "#2e7d32", G: "#66bb6a", d: "#5d4037" }, 3);
  if (kind === "rock") return bake("prop:rock", PROPS.rock, { s: "#78909c", S: "#90a4ae" }, 3);
  if (kind === "flower") return bake("prop:flower", PROPS.flower, { y: "#ffd54f", R: "#ef5350", g: "#7cb342" }, 3);
  return getPropSprite("rock");
}

const BULLET = {
  sword: ["..Y..", ".YmY.", "YmYmY", ".YmY.", "..Y.."],
  arrow: ["..W..", "..W..", ".WCW.", "..C..", "..C.."],
  bolt: [".MM.", "MRRM", "MRRM", ".MM."],
  wand: ["..A..", ".AWA.", "AWAWA", ".AWA.", "..A.."],
  enemy: [".RR.", "RYYR", "RYYR", ".RR."],
  star: ["..Y..", ".YRY.", "YRYRY", ".YRY.", "..Y.."],
  ring: [".OOO.", "O...O", "O...O", "O...O", ".OOO."],
};

export function getBulletSprite(shape, color) {
  const rows = BULLET[shape] || BULLET.enemy;
  const pal = {
    Y: color,
    m: shade(color, -40),
    W: "#fffde7",
    C: shade(color, -30),
    M: color,
    R: shade(color, 30),
    A: color,
    O: color,
  };
  return bake(`b2:${shape}:${color}`, rows, pal, 2);
}

const ITEM = {
  weapon: ["..X..", ".Xix.", "XiiiX", ".XiX.", "..X.."],
  ability: [".YYY.", "YiiiY", "YiiiY", "YiiiY", ".YYY."],
  armor: [".XXX.", "XiiiX", "XiXiX", "XiiiX", ".XXX."],
  ring: [".....", ".YYY.", "Y...Y", ".YYY.", "....."],
  potion: ["..W..", ".WiW.", ".iii.", ".iii.", "..i.."],
};

export function getItemSprite(color, slot = "weapon") {
  const rows = ITEM[slot] || ITEM.weapon;
  return bake(`i2:${slot}:${color}`, rows, {
    X: shade(color, -55),
    Y: shade(color, -20),
    i: color,
    W: "#fffde7",
  }, 3);
}

const PORTAL = [
  "....PPPPPP....",
  "...PggggggP...",
  "..PgGGGGGGgP..",
  ".PgGGyyyyGGgP.",
  ".PgGyyyyyyGgP.",
  ".PgGyyWWyyGgP.",
  ".PgGyyWWyyGgP.",
  ".PgGyyyyyyGgP.",
  ".PgGGyyyyGGgP.",
  "..PgGGGGGGgP..",
  "...PggggggP...",
  "....PPPPPP....",
];

export function getPortalSprite(frame = 0) {
  const glow = frame % 2 === 0 ? "#69f0ae" : "#00e676";
  const core = frame % 2 === 0 ? "#fff59d" : "#ffd54f";
  return bake(`portal2:${frame % 2}`, PORTAL, {
    P: "#1b2a2f",
    g: "#1b5e20",
    G: glow,
    y: core,
    W: "#ffffff",
  }, 3);
}

const SHADOW = [
  "..xxxx..",
  ".xxxxxx.",
  "xxxxxxxx",
  ".xxxxxx.",
  "..xxxx..",
];

export function getShadowSprite() {
  return bake("shadow", SHADOW, { x: "rgba(0,0,0,0.35)" }, 3);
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

export function drawShadow(ctx, x, y, size = 1) {
  const s = getShadowSprite();
  drawSprite(ctx, s, x, y + 10 * size, { scale: size, alpha: 0.9 });
}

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
