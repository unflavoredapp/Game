const PLAYER_KEY = "airshare.playerId";
const CALLSIGN_KEY = "airshare.callsign";

function playerId() {
  let id = localStorage.getItem(PLAYER_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(PLAYER_KEY, id);
  }
  return id;
}

/** Pretty Device Pass like AS-3BXVVV-TY from the stable player id. */
function devicePassFromId(id) {
  const hex = String(id).replace(/[^a-f0-9]/gi, "").toUpperCase().padEnd(12, "0");
  const a = hex.slice(0, 6);
  const b = hex.slice(6, 8);
  return `AS-${a}-${b}`;
}

function headers(extra = {}) {
  return {
    "X-AirShare-Player": playerId(),
    ...extra,
  };
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: {
      ...headers(opts.json ? { "Content-Type": "application/json" } : {}),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || "request failed");
  return data;
}

function formatBytes(n) {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
}

function toast(title, blurb) {
  const stack = document.getElementById("toast-stack");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(
    blurb || ""
  )}</span>`;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 280ms ease";
    setTimeout(() => el.remove(), 300);
  }, 4200);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyPlayer(player, unlocked = []) {
  if (!player) return;
  document.getElementById("lvl").textContent = `L${player.level}`;
  document.getElementById("callsign").textContent = player.callsign || "RECRUIT";
  document.getElementById("device-pass-code").textContent = devicePassFromId(
    player.id || playerId()
  );
  const pct = Math.min(
    100,
    Math.round((player.xpInto / Math.max(1, player.xpNext)) * 100)
  );
  document.getElementById("xp-fill").style.width = `${pct}%`;
  document.getElementById("xp-label").textContent = `${player.xpInto} / ${player.xpNext} XP`;
  renderAchievements(player.catalog || []);
  for (const a of unlocked) {
    toast(`${a.icon || "★"} ${a.title}`, `+${a.xp} XP · ${a.blurb}`);
    const card = document.querySelector(`[data-ach="${a.id}"]`);
    if (card) {
      card.classList.add("earned", "pop");
    }
  }
}

function renderAchievements(catalog) {
  const grid = document.getElementById("achieve-grid");
  grid.innerHTML = catalog
    .map(
      (a) => `
    <article class="ach ${a.earned ? "earned" : ""}" data-ach="${escapeHtml(a.id)}">
      <div class="ico" aria-hidden="true">${escapeHtml(a.icon)}</div>
      <h3>${escapeHtml(a.title)}</h3>
      <p>${escapeHtml(a.blurb)}</p>
      <div class="xp">+${a.xp} XP</div>
    </article>`
    )
    .join("");
}

function renderDrops(drops) {
  const root = document.getElementById("drops");
  if (!drops.length) {
    root.innerHTML = `<p class="empty">No live drops yet. Arm an IPA to open the hangar.</p>`;
    return;
  }
  root.innerHTML = drops
    .map(
      (d) => `
    <a class="drop-card" href="/drop/${escapeHtml(d.id)}">
      <div class="t">${escapeHtml(d.title)}</div>
      <div class="s">${escapeHtml(d.bundleId)} · v${escapeHtml(
        d.version
      )} · ${formatBytes(d.bytes)} · ${d.installTaps || 0} installs</div>
    </a>`
    )
    .join("");
}

function showArmed(drop) {
  const box = document.getElementById("armed");
  box.hidden = false;
  const meta = document.getElementById("armed-meta");
  meta.innerHTML = `
    <dt>Title</dt><dd>${escapeHtml(drop.title)}</dd>
    <dt>Bundle</dt><dd>${escapeHtml(drop.bundleId)}</dd>
    <dt>Version</dt><dd>${escapeHtml(drop.version)}</dd>
    <dt>Size</dt><dd>${formatBytes(drop.bytes)}</dd>
    <dt>Drop ID</dt><dd>${escapeHtml(drop.id)}</dd>
  `;

  const install = document.getElementById("install-link");
  install.href = drop.installUrl;
  install.onclick = async (e) => {
    // Record the tap; Safari still follows itms-services.
    try {
      const data = await api(`/api/drops/${drop.id}/install-tap`, {
        method: "POST",
        json: true,
        body: JSON.stringify({ playerId: playerId() }),
      });
      applyPlayer(data.player, data.unlocked || []);
    } catch {
      /* still allow navigation */
    }
  };

  document.getElementById("ipa-dl").href = drop.ipaUrl;

  const hint = document.getElementById("https-hint");
  if (!drop.httpsReady) {
    hint.className = "hint warn";
    hint.textContent =
      "This origin is not HTTPS. Safari will only install when AIRSHARE_PUBLIC_BASE points at an https URL (or you terminate TLS in front of AirShare).";
  } else {
    hint.className = "hint";
    hint.textContent =
      "Open the install link in Safari on the signed device. Other browsers ignore itms-services.";
  }

  const qrWrap = document.getElementById("qr-wrap");
  const canvas = document.getElementById("qr");
  const img = new Image();
  img.onload = () => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    qrWrap.hidden = false;
  };
  img.src = `/d/${drop.id}/qr.png?t=${Date.now()}`;

  document.getElementById("copy-link").onclick = async () => {
    try {
      await navigator.clipboard.writeText(drop.pageUrl || drop.installUrl);
      toast("Link copied", drop.pageUrl || drop.installUrl);
    } catch {
      toast("Copy failed", "Select the install URL manually");
    }
  };

  history.replaceState({}, "", `/drop/${drop.id}`);
}

async function refreshMe() {
  const callsign = localStorage.getItem(CALLSIGN_KEY) || "";
  const q = callsign ? `?callsign=${encodeURIComponent(callsign)}` : "";
  const data = await api(`/api/me${q}`);
  applyPlayer(data.player);
}

async function refreshDrops() {
  const data = await api("/api/drops");
  renderDrops(data.drops || []);
}

async function loadDropFromPath() {
  const m = location.pathname.match(/^\/drop\/([a-z0-9]+)$/i);
  if (!m) return;
  try {
    const data = await api(`/api/drops/${m[1]}`);
    showArmed(data.drop);
    document.getElementById("hangar").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    document.getElementById("upload-status").textContent = err.message;
    document.getElementById("upload-status").className = "status err";
  }
}

function wireUpload() {
  const form = document.getElementById("upload-form");
  const input = document.getElementById("ipa-input");
  const hit = document.getElementById("dz-hit");
  const fileRow = document.getElementById("dz-file");
  const nameEl = document.getElementById("dz-name");
  const status = document.getElementById("upload-status");

  hit.addEventListener("click", () => input.click());

  ["dragenter", "dragover"].forEach((ev) => {
    form.addEventListener(ev, (e) => {
      e.preventDefault();
      form.classList.add("is-drag");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    form.addEventListener(ev, (e) => {
      e.preventDefault();
      form.classList.remove("is-drag");
    });
  });
  form.addEventListener("drop", (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f) {
      input.files = e.dataTransfer.files;
      nameEl.textContent = f.name;
      fileRow.hidden = false;
    }
  });

  input.addEventListener("change", () => {
    const f = input.files?.[0];
    if (!f) return;
    nameEl.textContent = f.name;
    fileRow.hidden = false;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = input.files?.[0];
    if (!f) return;
    status.className = "status";
    status.textContent = "Arming payload…";

    const body = new FormData();
    body.append("ipa", f);
    const callsign = localStorage.getItem(CALLSIGN_KEY);
    if (callsign) body.append("callsign", callsign);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: headers(),
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "upload failed");
      status.textContent = "Payload armed.";
      applyPlayer(data.player, data.unlocked || []);
      showArmed(data.drop);
      await refreshDrops();
      toast("Payload armed", `${data.drop.title} · ${formatBytes(data.drop.bytes)}`);
    } catch (err) {
      status.className = "status err";
      status.textContent = err.message;
    }
  });
}

function wireCallsign() {
  const dialog = document.getElementById("callsign-dialog");
  const input = document.getElementById("callsign-input");
  document.getElementById("edit-callsign").addEventListener("click", () => {
    input.value = localStorage.getItem(CALLSIGN_KEY) || "";
    dialog.showModal();
  });
  document.getElementById("save-callsign").addEventListener("click", async (e) => {
    e.preventDefault();
    const value = input.value.trim().slice(0, 24);
    if (!value) return;
    localStorage.setItem(CALLSIGN_KEY, value);
    try {
      const data = await api("/api/me/callsign", {
        method: "POST",
        json: true,
        body: JSON.stringify({ callsign: value, playerId: playerId() }),
      });
      // Re-fetch so Callsign Locked unlocks apply
      await refreshMe();
      applyPlayer(data.player);
      toast("Callsign locked", value.toUpperCase());
    } catch (err) {
      toast("Could not save", err.message);
    }
    dialog.close();
  });
}

document.getElementById("refresh-drops").addEventListener("click", () => {
  refreshDrops().catch(() => {});
});

wireUpload();
wireCallsign();
document.getElementById("device-pass-code").textContent = devicePassFromId(
  playerId()
);
refreshMe()
  .then(refreshDrops)
  .then(loadDropFromPath)
  .catch((err) => {
    document.getElementById("upload-status").textContent = err.message;
    document.getElementById("upload-status").className = "status err";
  });
