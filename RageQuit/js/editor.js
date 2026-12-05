/**
 * In-browser dungeon editor — OpenRealm-style layers + brushes.
 */

import {
  GROUND,
  GROUND_BRUSHES,
  OBJECT_BRUSHES,
  OBJ,
  createDungeon,
  createAdminHall,
  deleteDungeon,
  ensureSeedDungeons,
  exportDungeonJson,
  getActiveDungeonId,
  getDungeon,
  importDungeonJson,
  listDungeons,
  resizeDungeon,
  saveDungeon,
  setActiveDungeonId,
} from "./dungeon.js";
import { loadAssets, getTileSprite, getPropSprite, getPortalSprite, drawSprite } from "./sprites.js";

const CELL = 20; // editor preview cell size (px)

export class DungeonEditor {
  constructor(ui) {
    this.ui = ui;
    this.canvas = ui.canvas;
    this.ctx = this.canvas.getContext("2d");
    this.doc = null;
    this.layer = "0"; // "0" ground | "1" objects
    this.brush = GROUND.wood;
    this.brushSize = 1;
    this.showGrid = true;
    this.painting = false;
    this.dirty = false;
    this.zoom = 1;
    this.ox = 0;
    this.oy = 0;
    this.status = "Ready";
    this._bound = false;
  }

  async open(id = null) {
    await loadAssets();
    ensureSeedDungeons();
    const list = listDungeons();
    const want = id || getActiveDungeonId() || list[0]?.id;
    this.doc = getDungeon(want) || saveDungeon(createAdminHall());
    setActiveDungeonId(this.doc.id);
    this.dirty = false;
    this.status = `Editing ${this.doc.name}`;
    this.#bind();
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  #bind() {
    if (this._bound) return;
    this._bound = true;
    const c = this.canvas;
    c.addEventListener("mousedown", (e) => this.#pointer(e, true));
    c.addEventListener("mousemove", (e) => {
      if (this.painting) this.#pointer(e, true);
      else this.#hover(e);
    });
    window.addEventListener("mouseup", () => {
      this.painting = false;
    });
    c.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  #fit() {
    if (!this.doc) return;
    const pad = 24;
    const needW = this.doc.width * CELL + pad * 2;
    const needH = this.doc.height * CELL + pad * 2;
    this.canvas.width = Math.max(640, needW);
    this.canvas.height = Math.max(480, needH);
    this.ox = pad;
    this.oy = pad;
  }

  #cellAt(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    const sy = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    const x = Math.floor((sx - this.ox) / CELL);
    const y = Math.floor((sy - this.oy) / CELL);
    if (x < 0 || y < 0 || x >= this.doc.width || y >= this.doc.height) return null;
    return { x, y };
  }

  #hover(e) {
    const cell = this.#cellAt(e);
    if (!cell) return;
    this.status = `${this.doc.name} · (${cell.x}, ${cell.y}) · layer ${this.layer}`;
    this.ui.onStatus?.(this.status);
  }

  #pointer(e, paint) {
    const cell = this.#cellAt(e);
    if (!cell) return;
    this.painting = paint;
    if (!paint) return;
    const erase = e.buttons === 2 || e.shiftKey;
    this.paintAt(cell.x, cell.y, erase);
  }

  paintAt(cx, cy, erase = false) {
    const r = Math.max(0, this.brushSize - 1);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= this.doc.width || y >= this.doc.height) continue;
        if (this.layer === "0") {
          this.doc.layers["0"][y][x] = erase ? GROUND.grassA : this.brush;
        } else {
          let val = erase ? OBJ.empty : this.brush;
          // Only one portal / spawn
          if (val === OBJ.portal || val === OBJ.spawn) {
            this.#clearObj(val);
          }
          this.doc.layers["1"][y][x] = val;
        }
      }
    }
    this.dirty = true;
    this.status = "Unsaved changes";
    this.render();
    this.ui.onChange?.(this);
  }

  #clearObj(kind) {
    const layer = this.doc.layers["1"];
    for (let y = 0; y < this.doc.height; y++) {
      for (let x = 0; x < this.doc.width; x++) {
        if (layer[y][x] === kind) layer[y][x] = OBJ.empty;
      }
    }
  }

  setLayer(layer) {
    this.layer = layer;
    // Default brush for layer
    this.brush = layer === "0" ? GROUND.wood : OBJ.torch;
    this.ui.onChange?.(this);
    this.render();
  }

  setBrush(id) {
    this.brush = id;
    this.ui.onChange?.(this);
  }

  setBrushSize(n) {
    this.brushSize = Math.max(1, Math.min(8, n | 0));
    this.ui.onChange?.(this);
  }

  setName(name) {
    this.doc.name = name || "Untitled";
    this.dirty = true;
    this.render();
    this.ui.onChange?.(this);
  }

  save() {
    saveDungeon(this.doc);
    setActiveDungeonId(this.doc.id);
    this.dirty = false;
    this.status = "Saved!";
    this.ui.onStatus?.(this.status);
    this.ui.onChange?.(this);
    return this.doc;
  }

  newBlank() {
    this.doc = saveDungeon(createDungeon({ name: "New Dungeon" }));
    setActiveDungeonId(this.doc.id);
    this.dirty = false;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  loadSeedHall() {
    this.doc = saveDungeon(createAdminHall());
    setActiveDungeonId(this.doc.id);
    this.dirty = false;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  loadId(id) {
    const d = getDungeon(id);
    if (!d) return;
    this.doc = d;
    setActiveDungeonId(id);
    this.dirty = false;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  removeCurrent() {
    if (!this.doc) return;
    deleteDungeon(this.doc.id);
    const list = ensureSeedDungeons();
    this.doc = list[0];
    setActiveDungeonId(this.doc.id);
    this.dirty = false;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  resize(w, h) {
    resizeDungeon(this.doc, w, h);
    this.dirty = true;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  download() {
    const blob = new Blob([exportDungeonJson(this.doc)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(this.doc.name || "dungeon").replace(/\s+/g, "_").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async uploadFile(file) {
    const text = await file.text();
    const doc = importDungeonJson(text);
    this.doc = doc;
    setActiveDungeonId(doc.id);
    this.dirty = false;
    this.#fit();
    this.render();
    this.ui.onChange?.(this);
  }

  fillLayer(id) {
    const layer = this.doc.layers[this.layer];
    for (let y = 0; y < this.doc.height; y++) {
      for (let x = 0; x < this.doc.width; x++) {
        if (this.layer === "0" && (x === 0 || y === 0 || x === this.doc.width - 1 || y === this.doc.height - 1)) {
          layer[y][x] = GROUND.wall;
        } else {
          layer[y][x] = id;
        }
      }
    }
    this.dirty = true;
    this.render();
    this.ui.onChange?.(this);
  }

  render() {
    const ctx = this.ctx;
    const doc = this.doc;
    if (!doc) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0a0710";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (let y = 0; y < doc.height; y++) {
      for (let x = 0; x < doc.width; x++) {
        const t = doc.layers["0"][y][x];
        const brush = GROUND_BRUSHES.find((b) => b.id === t) || GROUND_BRUSHES[0];
        const spr = getTileSprite(brush.kind, brush.variant || 0);
        const dx = this.ox + x * CELL;
        const dy = this.oy + y * CELL;
        ctx.drawImage(spr, dx, dy, CELL, CELL);

        const obj = doc.layers["1"][y][x];
        if (obj && obj !== OBJ.empty) {
          if (obj === OBJ.portal) {
            const p = getPortalSprite(0);
            ctx.drawImage(p, dx + 2, dy + 2, CELL - 4, CELL - 4);
          } else if (obj === OBJ.spawn) {
            ctx.fillStyle = "rgba(105, 240, 174, 0.85)";
            ctx.fillRect(dx + 4, dy + 4, CELL - 8, CELL - 8);
            ctx.fillStyle = "#000";
            ctx.font = "9px monospace";
            ctx.fillText("S", dx + 7, dy + 14);
          } else {
            const kind = OBJECT_BRUSHES.find((b) => b.id === obj)?.kind;
            if (kind) {
              const sprO = getPropSprite(kind, 0);
              drawSprite(ctx, sprO, dx + CELL / 2, dy + CELL / 2, { scale: CELL / Math.max(sprO.width, 1) });
            }
          }
        }
      }
    }

    if (this.showGrid) {
      ctx.strokeStyle = "rgba(230,181,92,0.18)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= doc.width; x++) {
        ctx.beginPath();
        ctx.moveTo(this.ox + x * CELL + 0.5, this.oy);
        ctx.lineTo(this.ox + x * CELL + 0.5, this.oy + doc.height * CELL);
        ctx.stroke();
      }
      for (let y = 0; y <= doc.height; y++) {
        ctx.beginPath();
        ctx.moveTo(this.ox, this.oy + y * CELL + 0.5);
        ctx.lineTo(this.ox + doc.width * CELL, this.oy + y * CELL + 0.5);
        ctx.stroke();
      }
    }

    // Active layer badge
    ctx.fillStyle = "rgba(18,14,28,0.85)";
    ctx.fillRect(8, 8, 220, 28);
    ctx.fillStyle = "#e6b55c";
    ctx.font = "12px 'IBM Plex Mono', monospace";
    ctx.fillText(
      `${doc.name}  ${doc.width}×${doc.height}  L${this.layer}${this.dirty ? " *" : ""}`,
      16,
      26
    );
  }
}

export { GROUND_BRUSHES, OBJECT_BRUSHES, listDungeons };
