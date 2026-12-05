import { CLASSES } from "./config.js";
import { Game } from "./game.js";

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
    const active = key === name;
    el.hidden = !active;
    if (active) el.dataset.active = "true";
    else delete el.dataset.active;
  }
  $("run-meta").hidden = name !== "play";
}

function renderClasses() {
  const grid = $("class-grid");
  grid.innerHTML = "";
  for (const c of CLASSES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "class-card";
    btn.innerHTML = `
      <h3 style="color:${c.color}">${c.name}</h3>
      <p>${c.blurb}</p>
      <ul>
        <li><span>HP</span> ${c.hp} · <span>SPD</span> ${c.speed.toFixed(1)}</li>
        <li><span>ATK</span> ${c.atk} · <span>DEF</span> ${c.def}</li>
        <li><span>FIRE</span> ${c.shots}x @ ${c.fireRate}ms</li>
      </ul>
    `;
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

function startRun(classId) {
  lastClass = classId;
  show("play");
  game.start(classId);
}

function updateHud(p) {
  const hpPct = p.maxHp ? p.hp / p.maxHp : 0;
  const xpPct = p.xpNext ? p.xp / p.xpNext : 0;
  $("hp-fill").style.transform = `scaleX(${Math.max(0, hpPct)})`;
  $("xp-fill").style.transform = `scaleX(${Math.max(0, xpPct)})`;
  $("hp-text").textContent = `${Math.ceil(p.hp)}/${Math.ceil(p.maxHp)}`;
  $("xp-text").textContent = `Lv ${p.level}`;
  $("stat-atk").textContent = String(Math.round(p.atk));
  $("stat-def").textContent = String(Math.round(p.def));
  $("stat-spd").textContent = p.speed.toFixed(1);
}

function updateMeta({ wave, kills, className }) {
  $("meta-class").textContent = className;
  $("meta-wave").textContent = `Wave ${wave}`;
  $("meta-kills").textContent = `${kills} kills`;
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
  $("death-cause").textContent = `Slain by ${stats.cause}. Classic.`;
  $("death-stats").innerHTML = `
    <li>Class <span>${stats.className}</span></li>
    <li>Wave <span>${stats.wave}</span></li>
    <li>Kills <span>${stats.kills}</span></li>
    <li>Score <span>${stats.score}</span></li>
    <li>Level <span>${stats.level}</span></li>
    <li>Survived <span>${stats.time}s</span></li>
  `;
  show("death");
}

$("btn-enter").addEventListener("click", () => show("class"));
$("btn-back-title").addEventListener("click", () => show("title"));
$("btn-again").addEventListener("click", () => startRun(lastClass));
$("btn-menu").addEventListener("click", () => {
  game.stop();
  show("title");
});

renderClasses();
show("title");
