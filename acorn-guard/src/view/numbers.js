import { FEEL, NUMBER_STYLE } from './feel.js';
export class Numbers {
  constructor(canvas, camera) {
    this.camera = camera;
    this.screen = {};
    this.clock = 0;
    this.el = document.createElement('canvas');
    this.el.id = 'fx2d';
    this.el.setAttribute('aria-hidden', 'true');
    Object.assign(this.el.style, {
      position: 'absolute',
      pointerEvents: 'none',
      left: '0',
      top: '0',
      zIndex: '1',
    });
    canvas.after(this.el);
    this.canvas = canvas;
    this.ctx = this.el.getContext('2d');
    this.pool = Array.from({ length: FEEL.numberLimit }, () => ({ active: false }));
    this.screenHits = [];
  }
  resize(w, h) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.el.width = Math.round(w * ratio);
    this.el.height = Math.round(h * ratio);
    Object.assign(this.el.style, {
      width: w + 'px',
      height: h + 'px',
      left: this.canvas.offsetLeft + 'px',
      top: this.canvas.offsetTop + 'px',
    });
    this.w = w;
    this.h = h;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  add(id, value, x, y, z, style, blocked = false) {
    let chosen = null,
      oldest = this.pool[0];
    for (const n of this.pool) {
      if (
        n.active &&
        n.id === id &&
        this.clock - n.born < FEEL.numberWindow &&
        (style === 'heal') === (n.style === 'heal')
      ) {
        n.value += value;
        n.blocked ||= blocked;
        if (style === 'crit' || (n.style === 'blocked' && style !== 'blocked')) n.style = style;
        this.label(n);
        return;
      }
      if (!n.active && !chosen) chosen = n;
      if (n.born < oldest.born) oldest = n;
    }
    const n = chosen || oldest;
    Object.assign(n, {
      id,
      value,
      x,
      y: y + 0.35,
      z,
      style,
      blocked,
      born: this.clock,
      active: true,
      lift: 0,
      drift: (Math.random() - 0.5) * 20,
    });
    this.label(n);
  }
  label(n) {
    const amount = Math.max(1, Math.round(n.value));
    n.text = (n.blocked ? '🛡︎ ' : '') + (n.style === 'crit' ? '치명! ' : n.style === 'heal' ? '+' : '') + amount;
    const [color, size] = NUMBER_STYLE[n.style];
    n.color = color;
    n.font = size + 'px Jua, "Malgun Gothic", sans-serif';
    this.ctx.font = n.font;
    n.width = this.ctx.measureText(n.text).width + 6;
    n.height = size + 2;
  }
  update(dt) {
    this.clock += dt;
  }
  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#332333';
    this.screenHits.length = 0;
    for (const n of this.pool) {
      if (!n.active) continue;
      const k = (this.clock - n.born) / FEEL.numberLife;
      if (k >= 1) {
        n.active = false;
        continue;
      }
      const v = this.camera.project(n.x, n.y, n.z, this.screen);
      if (!v.onScreen) continue;
      const scale =
        k < 0.12
          ? 0.78 + 0.45 * Math.sin((k / 0.12) * Math.PI * 0.68)
          : 1 + 0.16 * Math.max(0, 1 - (k - 0.12) * 5);
      const x = v.x + n.drift * k, y = v.y - 10 - 39 * k;
      n.left = x - n.width * scale * 0.5;
      n.right = x + n.width * scale * 0.5;
      const half = n.height * scale * 0.5;
      let center = y - n.lift;
      // Successive hits on a packed swarm should not look like one long number.
      // Place in descending screen order so one scan finds the next clear row.
      for (const other of this.screenHits) {
        if (n.right < other.left || n.left > other.right) continue;
        if (center + half > other.top && center - half < other.bottom) center = other.top - half - 1;
      }
      n.lift = y - center;
      n.top = center - half;
      n.bottom = center + half;
      let at = this.screenHits.length;
      while (at && this.screenHits[at - 1].top < n.top) at--;
      this.screenHits.splice(at, 0, n);
      c.save();
      c.translate(x, center);
      c.scale(scale, scale);
      c.globalAlpha = Math.min(1, (1 - k) * 3.3);
      c.font = n.font;
      c.lineWidth = n.style === 'crit' ? 5.5 : 4.5;
      c.strokeText(n.text, 0, 0);
      c.fillStyle = n.color;
      c.fillText(n.text, 0, 0);
      c.restore();
    }
  }
  reset() {
    for (const n of this.pool) n.active = false;
    this.clock = 0;
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
  dispose() {
    this.el.remove();
  }
}
