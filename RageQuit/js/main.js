import { CLASSES, RARITY_COLOR } from "./config.js";
import { CONDITIONS } from "./conditions.js";
import { useBagItem } from "./entities.js";
import { Game } from "./game.js";
import { loadAssets, getPlayerSprite } from "./sprites.js";

const $ = (id) => document.getElementById(id);

const screens = {
  title: $("screen-title"),
  class: $("screen-class"),
  play: $("screen-play"),
  death: $("screen-death"),
};

function show(name) {
  for (const [key, el] of Object.entries(screens)) {
    if (!el) continue;
    el.hidden = key !== name;
  }
  $("run-meta").hidden = name !== "play";
}

async function renderClasses() {
  const grid = $("class-grid");
  grid.innerHTML = "";
  try {
    await loadAssets();
  } catch (err) {
    console.warn(err);
  }
  for (const c of CLASSES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "class-card";
    const spr = getPlayerSprite(c.color, c.accent, 0, 0, c.id);
    const icon = document.createElement("canvas");
    icon.width = spr.width;
    icon.height = spr.height;
    icon.className = "class-icon";
    icon.style.imageRendering = "pixelated";
    icon.style.width = "48px";
    icon.style.height = "48px";
    icon.getContext("2d").drawImage(spr, 0, 0);
    btn.appendChild(icon);
    const body = document.createElement("div");
    body.innerHTML = `
      <h3 style="color:${c.color}">${c.name}</h3>
      <p>${c.blurb}</p>
      <ul>
        <li><span>HP</span> ${c.maxHp} · <span>MP</span> ${c.maxMp}</li>
        <li><span>ATT</span> ${c.att} · <span>DEF</span> ${c.def} · <span>SPD</span> ${c.spd}</li>
        <li><span>WPN</span> ${c.weapon}</li>
        <li><span>ABL</span> ${c.ability}</li>
      </ul>
    `;
    btn.appendChild(body);
    btn.addEventListener("click", () => startRun(c.id));
    grid.appendChild(btn);
  }
}

const game = new Game({
  canvas: $("game"),
  onHud: updateHud,
  onDeath: showDeath,
  onToast: showToast,
  onMeta: updateMeta,
});

let lastClass = "knight";
let lastPlayer = null;

async function startRun(classId) {
  lastClass = classId;
  show("play");
  showToast("Loading OpenRealm sprites…");
  await game.start(classId);
}

function updateHud(p) {
  lastPlayer = p;
  const c = p.combat;
  $("hp-fill").style.transform = `scaleX(${Math.max(0, p.hp / c.maxHp)})`;
  $("mp-fill").style.transform = `scaleX(${Math.max(0, p.mp / c.maxMp)})`;
  $("xp-fill").style.transform = `scaleX(${Math.max(0, p.xp / p.xpNext)})`;
  $("hp-text").textContent = `${Math.ceil(p.hp)}/${Math.ceil(c.maxHp)}`;
  $("mp-text").textContent = `${Math.ceil(p.mp)}/${Math.ceil(c.maxMp)}`;
  $("xp-text").textContent = `Lv ${p.level}`;
  $("stat-att").textContent = String(Math.round(c.att));
  $("stat-def").textContent = String(Math.round(c.def));
  $("stat-spd").textContent = String(Math.round(c.spd));
  $("stat-dex").textContent = String(Math.round(c.dex));
  $("stat-vit").textContent = String(Math.round(c.vit));
  $("stat-wis").textContent = String(Math.round(c.wis));

  const gear = $("gear-list");
  const rows = [
    ["Weapon", p.gear.weapon],
    ["Ability", p.gear.ability],
    ["Armor", p.gear.armor],
    ["Ring", p.gear.ring],
  ];
  gear.innerHTML = rows
    .map(([label, item]) => {
      const color = item ? RARITY_COLOR[item.rarity] || RARITY_COLOR[0] : "inherit";
      return `<li><span>${label}</span><b style="color:${color}">${item ? item.name : "—"}</b></li>`;
    })
    .join("");

  const bag = $("bag-list");
  if (!p.bag.length) {
    bag.innerHTML = `<li class="empty"><span>Empty</span><b>—</b></li>`;
  } else {
    bag.innerHTML = p.bag
      .map((item, index) => {
        const color = RARITY_COLOR[item.rarity] || RARITY_COLOR[0];
        return `<li><button type="button" class="bag-item" data-index="${index}" title="Click to use/equip"><span>${item.slot}</span><b style="color:${color}">${item.name}</b></button></li>`;
      })
      .join("");
  }

  const cond = $("conditions");
  if (!p.conditions?.length) {
    cond.innerHTML = "";
  } else {
    cond.innerHTML = p.conditions
      .map((cnd) => {
        const meta = CONDITIONS[cnd.id];
        return `<span class="cond" style="--c:${meta?.color || "#fff"}">${meta?.label || cnd.id}</span>`;
      })
      .join("");
  }

  const log = $("combat-log");
  log.innerHTML = (p.log || [])
    .map((line) => `<li class="tone-${line.tone}">${line.text}</li>`)
    .join("");
}

function updateMeta({ wave, kills, className, fame, realm }) {
  $("meta-class").textContent = className;
  $("meta-wave").textContent = realm ? `Wave ${wave}` : "Nexus";
  $("meta-kills").textContent = `${kills} kills`;
  $("meta-fame").textContent = `${fame} fame`;
}

let toastHide = 0;
function showToast(msg) {
  const el = $("toast");
  el.hidden = false;
  el.textContent = msg;
  clearTimeout(toastHide);
  toastHide = setTimeout(() => {
    el.hidden = true;
  }, 1400);
}

function showDeath(stats) {
  $("death-cause").textContent = `Slain by ${stats.cause}. Fame base locked.`;
  $("death-stats").innerHTML = `
    <li>Class <span>${stats.className}</span></li>
    <li>Level <span>${stats.level}</span></li>
    <li>Wave <span>${stats.wave}</span></li>
    <li>Kills <span>${stats.kills}</span></li>
    <li>Gods <span>${stats.gods}</span></li>
    <li>Fame <span>${stats.fame}</span></li>
    <li>Survived <span>${stats.time}s</span></li>
  `;
  show("death");
}

$("bag-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".bag-item");
  if (!btn || !lastPlayer) return;
  const index = Number(btn.dataset.index);
  const msg = useBagItem(lastPlayer, index);
  if (msg) showToast(msg);
  updateHud(lastPlayer);
});

$("btn-enter").addEventListener("click", () => show("class"));
$("btn-back-title").addEventListener("click", () => show("title"));
$("btn-again").addEventListener("click", () => startRun(lastClass));
$("btn-menu").addEventListener("click", () => {
  game.stop();
  show("title");
});

renderClasses();
show("title");
