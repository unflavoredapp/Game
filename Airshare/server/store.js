"use strict";

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { evaluate, levelFromXp, catalogPublic } = require("./achievements");

function emptyStats() {
  return {
    uploads: 0,
    manifests: 0,
    installTaps: 0,
    maxBytes: 0,
    liveDrops: 0,
    nightOps: 0,
    callsign: "",
    xp: 0,
    level: 1,
  };
}

class Store {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.dropsDir = path.join(dataDir, "drops");
    this.dbPath = path.join(dataDir, "db.json");
    fs.mkdirSync(this.dropsDir, { recursive: true });
    this.db = this.#load();
  }

  #load() {
    if (!fs.existsSync(this.dbPath)) {
      return { drops: {}, players: {} };
    }
    try {
      return JSON.parse(fs.readFileSync(this.dbPath, "utf8"));
    } catch {
      return { drops: {}, players: {} };
    }
  }

  #save() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.db, null, 2));
  }

  getOrCreatePlayer(playerId, callsign) {
    const id = String(playerId || "").slice(0, 64) || randomUUID();
    if (!this.db.players[id]) {
      this.db.players[id] = {
        id,
        callsign: "",
        stats: emptyStats(),
        unlocked: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      this.#save();
    }
    const p = this.db.players[id];
    if (callsign && typeof callsign === "string") {
      const clean = callsign.trim().slice(0, 24);
      if (clean && p.callsign !== clean) {
        p.callsign = clean;
        p.stats.callsign = clean;
        this.#award(p);
        this.#save();
      }
    }
    return p;
  }

  setCallsign(playerId, callsign) {
    const player = this.getOrCreatePlayer(playerId);
    const had = new Set(player.unlocked);
    const clean = String(callsign || "").trim().slice(0, 24);
    let unlocked = [];
    if (clean) {
      player.callsign = clean;
      player.stats.callsign = clean;
      unlocked = this.#award(player);
      this.#save();
      unlocked = unlocked.filter((a) => !had.has(a.id));
    }
    return { player, unlocked };
  }

  #award(player) {
    const live = Object.values(this.db.drops).filter(
      (d) => d.playerId === player.id
    ).length;
    player.stats.liveDrops = live;
    player.stats.level = levelFromXp(player.stats.xp).level;
    const newly = evaluate(player.stats, player.unlocked);
    const gained = [];
    for (const a of newly) {
      player.unlocked.push(a.id);
      player.stats.xp += a.xp;
      gained.push(a);
    }
    player.stats.level = levelFromXp(player.stats.xp).level;
    player.updatedAt = Date.now();
    return gained;
  }

  addDrop({ playerId, callsign, meta, bytes, filename }) {
    const player = this.getOrCreatePlayer(playerId, callsign);
    const id = randomUUID().replace(/-/g, "").slice(0, 16);
    const drop = {
      id,
      playerId: player.id,
      filename: filename || `${id}.ipa`,
      bytes,
      ...meta,
      createdAt: Date.now(),
      installTaps: 0,
    };
    this.db.drops[id] = drop;

    player.stats.uploads += 1;
    player.stats.manifests += 1;
    player.stats.maxBytes = Math.max(player.stats.maxBytes, bytes);
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 5) player.stats.nightOps += 1;
    player.stats.xp += 50;
    const unlocked = this.#award(player);
    this.#save();
    return { drop, player, unlocked };
  }

  listDrops(limit = 40) {
    return Object.values(this.db.drops)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  getDrop(id) {
    return this.db.drops[id] || null;
  }

  dropPath(id) {
    const drop = this.getDrop(id);
    if (!drop) return null;
    const p = path.join(this.dropsDir, `${id}.ipa`);
    if (!fs.existsSync(p)) return null;
    return p;
  }

  recordInstallTap(id, playerId) {
    const drop = this.getDrop(id);
    if (!drop) return null;
    drop.installTaps += 1;
    const player = this.getOrCreatePlayer(playerId || drop.playerId);
    player.stats.installTaps += 1;
    player.stats.xp += 75;
    const unlocked = this.#award(player);
    this.#save();
    return { drop, player, unlocked };
  }

  deleteDrop(id, playerId) {
    const drop = this.getDrop(id);
    if (!drop) return false;
    if (playerId && drop.playerId !== playerId) return false;
    const file = path.join(this.dropsDir, `${id}.ipa`);
    try {
      fs.unlinkSync(file);
    } catch {
      /* missing ok */
    }
    delete this.db.drops[id];
    if (this.db.players[drop.playerId]) {
      this.#award(this.db.players[drop.playerId]);
    }
    this.#save();
    return true;
  }

  playerView(player) {
    const prog = levelFromXp(player.stats.xp);
    return {
      id: player.id,
      callsign: player.callsign || "RECRUIT",
      xp: player.stats.xp,
      level: prog.level,
      xpInto: prog.into,
      xpNext: prog.next,
      stats: { ...player.stats, level: prog.level },
      unlocked: [...player.unlocked],
      catalog: catalogPublic().map((a) => ({
        ...a,
        earned: player.unlocked.includes(a.id),
      })),
    };
  }
}

module.exports = { Store };
