export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
    this.abilityPressed = false;
    this._abilityEdge = false;
    this.canvas = canvas;

    window.addEventListener("keydown", (e) => {
      const tag = e.target?.tagName;
      const typing =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;
      if (typing) return;
      if (!this.keys.has(e.code) && (e.code === "Space" || e.code === "ShiftLeft" || e.code === "KeyE")) {
        this._abilityEdge = true;
      }
      this.keys.add(e.code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;
      this.keys.delete(e.code);
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.mouse.down = false;
    });

    canvas.addEventListener("mousemove", (e) => this.#trackMouse(e));
    canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0) this.mouse.down = true;
      this.#trackMouse(e);
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.mouse.down = false;
    });
    canvas.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        this.mouse.down = true;
        this.#trackTouch(e);
      },
      { passive: false }
    );
    canvas.addEventListener(
      "touchmove",
      (e) => {
        e.preventDefault();
        this.#trackTouch(e);
      },
      { passive: false }
    );
    canvas.addEventListener("touchend", () => {
      this.mouse.down = false;
    });
  }

  #trackMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = this.canvas.width / rect.width;
    const sy = this.canvas.height / rect.height;
    this.mouse.x = (e.clientX - rect.left) * sx;
    this.mouse.y = (e.clientY - rect.top) * sy;
  }

  #trackTouch(e) {
    const t = e.touches[0];
    if (!t) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = this.canvas.width / rect.width;
    const sy = this.canvas.height / rect.height;
    this.mouse.x = (t.clientX - rect.left) * sx;
    this.mouse.y = (t.clientY - rect.top) * sy;
  }

  syncWorld(camera) {
    this.mouse.worldX = this.mouse.x + camera.x;
    this.mouse.worldY = this.mouse.y + camera.y;
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len };
  }

  wantsShoot() {
    return this.mouse.down;
  }

  wantsAbility() {
    if (this._abilityEdge) {
      this._abilityEdge = false;
      return true;
    }
    return false;
  }
}
