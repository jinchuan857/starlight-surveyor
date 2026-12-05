// Starlight Surveyor — keyboard and mouse input.
// Keys steer the ship; the mouse picks targets and planets.
// All handlers are attached once and cleaned up by the caller if needed.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.clicks = [];
    this.onKey = null;
    this._keydown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        if (this.onKey) this.onKey(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      }
    };
    this._keyup = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._move = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.inside = true;
    };
    this._click = (e) => {
      this._move(e);
      this.clicks.push({ x: this.mouse.x, y: this.mouse.y });
    };
    this._leave = () => { this.mouse.inside = false; };
    window.addEventListener('keydown', this._keydown);
    window.addEventListener('keyup', this._keyup);
    canvas.addEventListener('mousemove', this._move);
    canvas.addEventListener('click', this._click);
    canvas.addEventListener('mouseleave', this._leave);
  }

  thrust() {
    let x = 0, y = 0;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    return { x, y };
  }

  consumeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  destroy() {
    window.removeEventListener('keydown', this._keydown);
    window.removeEventListener('keyup', this._keyup);
    this.canvas.removeEventListener('mousemove', this._move);
    this.canvas.removeEventListener('click', this._click);
    this.canvas.removeEventListener('mouseleave', this._leave);
  }
}
