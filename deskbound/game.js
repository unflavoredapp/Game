(() => {
  const D = window.DESKBOUND;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const state = {
    ...structuredClone(D.start),
    lean: 0,
    flags: {},
    mailQueue: [],
    log: [],
    openApp: null,
    alive: false,
  };

  const el = {
    boot: $("#boot"),
    desktop: $("#desktop"),
    ending: $("#ending"),
    icons: $("#icon-grid"),
    dock: $("#dock"),
    toast: $("#toast-stack"),
    clock: $("#clock"),
    loginClock: $("#login-clock"),
    leanKnob: $("#lean-knob"),
    nameInput: $("#player-name"),
    window: $("#app-window"),
    winTitle: $("#win-title"),
    winBody: $("#win-body"),
    menuApp: $("#menu-app"),
  };

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function pickWeighted(outcomes) {
    const total = outcomes.reduce((s, o) => s + o.w, 0);
    let r = Math.random() * total;
    for (const o of outcomes) {
      r -= o.w;
      if (r <= 0) return o;
    }
    return outcomes[outcomes.length - 1];
  }

  function riskLabel(risk) {
    return { low: "low heat", med: "med heat", high: "high heat" }[risk] || risk;
  }

  function macClockLabel() {
    const hour = 9 + ((state.day * 3 + (5 - state.energy) * 2) % 14);
    const mins = state.energy % 2 === 0 ? "04" : "37";
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dow = days[(state.day + 4) % 7];
    const h12 = ((hour + 11) % 12) + 1;
    const ampm = hour >= 12 ? "PM" : "AM";
    return `${dow} ${h12}:${mins} ${ampm}`;
  }

  function toast(msg) {
    const node = document.createElement("div");
    node.className = "toast";
    node.innerHTML = `<strong style="display:block;margin-bottom:2px;font-size:0.72rem;opacity:0.75">Deskbound</strong>${msg}`;
    el.toast.appendChild(node);
    setTimeout(() => node.remove(), 3400);
  }

  function renderStats() {
    $$(".stat").forEach((node) => {
      const k = node.dataset.k;
      if (!k) return;
      const val = state[k];
      const b = $("b", node);
      if (!b) return;
      if (k === "cash") b.textContent = `$${Math.floor(val)}`;
      else if (k === "energy") b.textContent = `${val}/${state.maxEnergy}`;
      else b.textContent = String(Math.floor(val));
    });
    const dayEl = $("#stat-day");
    if (dayEl) dayEl.textContent = String(state.day);
    const leanPct = ((clamp(state.lean, -20, 20) + 20) / 40) * 100;
    el.leanKnob.style.left = `${leanPct}%`;
  }

  function updateClock() {
    const label = macClockLabel();
    el.clock.textContent = label;
    if (el.loginClock) el.loginClock.textContent = label;
  }

  function setMenuApp(appId) {
    el.menuApp.textContent = (D.appTitles && D.appTitles[appId]) || "Finder";
  }

  function markDockActive(appId) {
    $$(".dock-item", el.dock).forEach((node) => {
      node.classList.toggle("active", node.dataset.app === appId);
    });
  }

  function applyDelta(delta = {}, opts = {}) {
    const keys = ["cash", "heat", "rep", "stress", "energy", "lean"];
    for (const k of keys) {
      if (delta[k] != null) state[k] += delta[k];
    }
    state.cash = Math.floor(state.cash);
    state.heat = clamp(state.heat, 0, 100);
    state.rep = clamp(state.rep, 0, 100);
    state.stress = clamp(state.stress, 0, 100);
    state.energy = clamp(state.energy, 0, state.maxEnergy);
    state.lean = clamp(state.lean, -25, 25);
    if (delta.flag) state.flags[delta.flag] = true;
    if (delta.text && !opts.silent) {
      state.log.unshift(delta.text);
      toast(delta.text);
    }
    renderStats();
    updateClock();
    checkEnd();
  }

  function spendEnergy(n = 1) {
    if (state.energy < n) {
      toast("Out of energy. Open Sleep to start tomorrow.");
      return false;
    }
    state.energy -= n;
    renderStats();
    updateClock();
    return true;
  }

  function checkEnd() {
    if (!state.alive) return;
    if (state.heat >= 100) return finish("busted");
    if (state.stress >= 100) return finish("burnout");
    if (state.day > D.maxDay) {
      if (state.lean <= -6) return finish("ghost");
      if (state.lean >= 6) return finish("guide");
      return finish("gray");
    }
  }

  function finish(key) {
    state.alive = false;
    closeWindow();
    const end = D.endings[key];
    el.desktop.classList.remove("active");
    el.ending.classList.add("active");
    $("#ending-title").textContent = end.title;
    $("#ending-body").textContent = end.body;
    $("#ending-stats").innerHTML = [
      ["Cash", `$${state.cash}`],
      ["Heat", state.heat],
      ["Reputation", state.rep],
      ["Stress", state.stress],
      ["Day", Math.min(state.day, D.maxDay)],
      ["Lean", state.lean >= 6 ? "Guide" : state.lean <= -6 ? "Ghost" : "Gray"],
    ]
      .map(
        ([k, v]) =>
          `<div class="bank-tile"><div class="k">${k}</div><div class="v">${v}</div></div>`
      )
      .join("");
  }

  function maybeQueueMail() {
    if (state.mailQueue.length >= 2) return;
    const pool = D.mailEvents.filter((m) => {
      if (m.id === "mod-offer" && state.flags.redditTrial) return false;
      if (m.id === "heat-notice" && state.heat < 25) return false;
      return !state.flags[`mail_${m.id}_${state.day}`];
    });
    if (!pool.length) return;
    if (Math.random() < 0.55 || state.day === 1) {
      const mail = structuredClone(pool[Math.floor(Math.random() * pool.length)]);
      state.mailQueue.push(mail);
      state.flags[`mail_${mail.id}_${state.day}`] = true;
    }
  }

  function resolveMule() {
    const roll = Math.random();
    if (roll < 0.45) {
      applyDelta({
        cash: 180,
        heat: 22,
        stress: 14,
        lean: -3,
        text: "Mule drop done. Envelope thick. Hands colder.",
      });
    } else if (roll < 0.75) {
      applyDelta({
        cash: 60,
        heat: 28,
        stress: 18,
        lean: -3,
        text: "You got paid half. The other half 'bounced'. Sure.",
      });
    } else {
      applyDelta({
        cash: -40,
        heat: 35,
        stress: 24,
        lean: -4,
        text: "Setup. You dump the bag and run. Heat sticks anyway.",
      });
    }
  }

  function closeWindow() {
    el.window.classList.remove("open");
    state.openApp = null;
    setMenuApp("finder");
    markDockActive(null);
  }

  function openWindow(appId) {
    if (!state.alive) return;
    state.openApp = appId;
    el.winTitle.textContent = (D.appTitles && D.appTitles[appId]) || appId;
    setMenuApp(appId);
    markDockActive(appId);
    el.winBody.innerHTML = "";
    const renderers = {
      browser: renderBrowser,
      relay: renderRelay,
      discord: renderDiscord,
      reddit: renderReddit,
      mail: renderMail,
      bank: renderBank,
      notes: renderNotes,
      sleep: renderSleep,
    };
    (renderers[appId] || (() => {}))();
    el.window.classList.remove("open");
    void el.window.offsetWidth;
    el.window.classList.add("open");
  }

  function actionButtons(actions, style) {
    const wrap = document.createElement("div");
    wrap.className = "action-list";
    for (const action of actions) {
      const btn = document.createElement("button");
      btn.className = "action-card";
      btn.type = "button";
      const cost = action.cost ?? 0;
      const needEnergy = action.energy ?? 1;
      const broke = cost > 0 && state.cash < cost;
      const tired = state.energy < needEnergy;
      const laidLow = state.flags.layLow && style === "risk";
      btn.disabled = broke || tired || laidLow;
      const meta =
        style === "risk"
          ? `<span class="meta risk">${riskLabel(action.risk)}${cost ? ` · −$${cost}` : ""}</span>`
          : `<span class="meta">−${needEnergy} energy</span>`;
      btn.innerHTML = `<div class="title-row"><strong>${action.title}</strong>${meta}</div><p>${action.blurb}</p>`;
      btn.addEventListener("click", () => runAction(action, style));
      wrap.appendChild(btn);
    }
    if (state.flags.layLow && style === "risk") {
      const note = document.createElement("p");
      note.className = "empty";
      note.textContent = "You're laying low tonight. Relay stays closed until you sleep.";
      wrap.prepend(note);
    }
    return wrap;
  }

  function runAction(action, style) {
    const cost = action.cost ?? 0;
    const needEnergy = action.energy ?? 1;
    if (cost > state.cash) return toast("Not enough cash.");
    if (!spendEnergy(needEnergy)) return;
    if (cost) state.cash -= cost;
    const outcome = pickWeighted(action.outcomes);
    applyDelta({
      cash: outcome.cash || 0,
      heat: outcome.heat || 0,
      rep: outcome.rep || 0,
      stress: outcome.stress || 0,
      lean: outcome.lean || 0,
      text: outcome.text,
    });
    if (style === "risk" && (outcome.heat || 0) >= 15 && Math.random() < 0.35) {
      state.mailQueue.push({
        id: `echo-${Date.now()}`,
        title: "Forwarded: 'weird wallet activity'",
        body: "A contact says your pattern looks loud. Maybe nothing.",
        choices: [
          { label: "Acknowledge", stress: 4, text: "You stare at the screen a second too long." },
          {
            label: "Burn a hop (−$25, −heat)",
            cash: -25,
            heat: -8,
            stress: 2,
            text: "You rotate a wallet. Paranoia tax paid.",
          },
        ],
      });
    }
    openWindow(state.openApp);
  }

  function renderBrowser() {
    el.winBody.innerHTML = `<p class="lead">Safari — local news, gig boards, a half-written reply you'll never send.</p>`;
    el.winBody.appendChild(actionButtons(D.browserActions, "mix"));
  }

  function renderRelay() {
    el.winBody.innerHTML = `<p class="lead">Fictional onion bazaar. Fast cash. Loud heat. Listings are game pieces — not a how-to.</p>`;
    el.winBody.appendChild(actionButtons(D.relayListings, "risk"));
  }

  function renderDiscord() {
    el.winBody.innerHTML = `<p class="lead">#mod-chat is quiet. #reports is not. Your nickname is green.</p>`;
    el.winBody.appendChild(actionButtons(D.discordActions, "help"));
  }

  function renderReddit() {
    el.winBody.innerHTML = `<p class="lead">Mod queue: ${12 + (state.day % 7)} items. Automod is trying its best.</p>`;
    el.winBody.appendChild(actionButtons(D.redditActions, "help"));
  }

  function renderMail() {
    if (!state.mailQueue.length) {
      el.winBody.innerHTML = `<p class="empty">Inbox zero. Consequences are just late.</p>`;
      return;
    }
    el.winBody.innerHTML = "";
    state.mailQueue.forEach((mail, idx) => {
      const card = document.createElement("div");
      card.className = "mail-item";
      card.innerHTML = `<h3>${mail.title}</h3><p>${mail.body}</p>`;
      const row = document.createElement("div");
      row.className = "choice-row";
      mail.choices.forEach((choice) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-ghost";
        b.textContent = choice.label;
        if (choice.req?.cash && state.cash < choice.req.cash) b.disabled = true;
        b.addEventListener("click", () => {
          state.mailQueue.splice(idx, 1);
          if (choice.resolve === "mule") resolveMule();
          else
            applyDelta({
              cash: choice.cash || 0,
              heat: choice.heat || 0,
              rep: choice.rep || 0,
              stress: choice.stress || 0,
              lean: choice.lean || 0,
              flag: choice.flag,
              text: choice.text,
            });
          openWindow("mail");
        });
        row.appendChild(b);
      });
      card.appendChild(row);
      el.winBody.appendChild(card);
    });
  }

  function renderBank() {
    el.winBody.innerHTML = `
      <div class="bank-grid">
        <div class="bank-tile"><div class="k">Balance</div><div class="v">$${state.cash}</div></div>
        <div class="bank-tile"><div class="k">Heat exposure</div><div class="v">${state.heat}</div></div>
        <div class="bank-tile"><div class="k">Rep credit</div><div class="v">${state.rep}</div></div>
        <div class="bank-tile"><div class="k">Stress load</div><div class="v">${state.stress}</div></div>
      </div>
      <p class="lead">No loans. Just the number and what you did to earn it.</p>
    `;
  }

  function renderNotes() {
    el.winBody.innerHTML = `<ul class="notes-list">${D.notesPages
      .map((n) => `<li>${n}</li>`)
      .join("")}</ul>`;
  }

  function renderSleep() {
    el.winBody.innerHTML = `
      <p class="lead">Close the lid. Tomorrow resets energy — and advances the clock toward day ${D.maxDay}.</p>
      <div class="choice-row">
        <button type="button" class="btn btn-primary" id="do-sleep">Sleep</button>
        <button type="button" class="btn btn-ghost" id="cancel-sleep">Stay up</button>
      </div>
    `;
    $("#do-sleep", el.winBody).addEventListener("click", sleep);
    $("#cancel-sleep", el.winBody).addEventListener("click", closeWindow);
  }

  function sleep() {
    closeWindow();
    state.day += 1;
    state.energy = state.maxEnergy;
    delete state.flags.layLow;

    state.stress = clamp(state.stress - 6, 0, 100);
    if (state.heat > 0) state.heat = clamp(state.heat - 3, 0, 100);

    const night = D.nightEvents.find((e) => e.when(state));
    if (night) {
      applyDelta({
        cash: night.cash || 0,
        heat: night.heat || 0,
        rep: night.rep || 0,
        stress: night.stress || 0,
        lean: night.lean || 0,
        text: night.text,
      });
    }

    maybeQueueMail();
    if (state.flags.redditTrial && state.day % 3 === 0) {
      applyDelta({
        cash: 50,
        rep: 3,
        stress: 4,
        text: "Trial mod stipend lands: $50. Queue doesn't care.",
      });
    }

    renderStats();
    updateClock();
    checkEnd();
    if (state.alive && state.mailQueue.length) toast("New mail.");
  }

  function buildDesktopIcons() {
    el.icons.innerHTML = "";
    for (const icon of D.desktopIcons) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "desk-icon";
      b.dataset.app = icon.id;
      b.innerHTML = `<span class="glyph" aria-hidden="true">${icon.glyph}</span><span class="label">${icon.label}</span>`;
      b.addEventListener("click", () => openWindow(icon.id));
      el.icons.appendChild(b);
    }
  }

  function buildDock() {
    el.dock.innerHTML = "";
    for (const app of D.dockApps) {
      if (app.id === "sep") {
        const sep = document.createElement("div");
        sep.className = "dock-sep";
        sep.setAttribute("aria-hidden", "true");
        el.dock.appendChild(sep);
        continue;
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dock-item";
      b.dataset.app = app.id;
      b.setAttribute("aria-label", app.label);
      b.innerHTML = `<span class="tip">${app.label}</span><span class="app-icon" aria-hidden="true">${app.glyph}</span>`;
      b.addEventListener("click", () => openWindow(app.id));
      el.dock.appendChild(b);
    }
  }

  function startGame() {
    const name = (el.nameInput.value || "guest").trim().slice(0, 18);
    Object.assign(state, structuredClone(D.start), {
      name,
      lean: 0,
      flags: {},
      mailQueue: [],
      log: [],
      openApp: null,
      alive: true,
    });
    el.boot.classList.add("hidden");
    el.ending.classList.remove("active");
    el.desktop.classList.add("active");
    $("#user-pill").textContent = state.name;
    buildDesktopIcons();
    buildDock();
    setMenuApp("finder");
    renderStats();
    updateClock();
    maybeQueueMail();
    toast(`Welcome, ${state.name}. Two tabs open.`);
  }

  function resetToBoot() {
    el.ending.classList.remove("active");
    el.desktop.classList.remove("active");
    el.boot.classList.remove("hidden");
    closeWindow();
  }

  $("#start-btn").addEventListener("click", startGame);
  el.nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") startGame();
  });
  $("#win-close").addEventListener("click", closeWindow);
  $("#win-min")?.addEventListener("click", closeWindow);
  $("#win-zoom")?.addEventListener("click", () => {
    el.window.classList.toggle("zoomed");
  });
  $("#restart-btn").addEventListener("click", resetToBoot);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWindow();
  });

  renderStats();
  updateClock();
})();
