import { clamp } from '../math.js';
const $ = (id) => document.getElementById(id);
const axes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const hotkeys = {
  Escape: 'pause',
  KeyP: 'pause',
  KeyC: 'camera',
  Digit1: 'first',
  Digit2: 'quarter',
  Digit3: 'chase',
  KeyM: 'mute',
  KeyR: 'retry',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyB: 'boost',
  Space: 'roll',
  KeyQ: 'left',
  KeyE: 'right',
};
const stop = (e) => {
  if (e.cancelable) e.preventDefault();
};
function radial(x, y, dead, limit, out) {
  const d = Math.hypot(x, y);
  const k = d < dead || !d ? 0 : Math.min(1, (d - dead) / (limit - dead)) / d;
  out.x = x * k;
  out.y = y * k;
}
export class Controls {
  constructor(opt, active, action) {
    this.opt = opt;
    this.active = active;
    this.action = action;
    this.el = $('hud');
    this.pad = $('stick');
    this.handle = $('knob');
    this.held = new Set();
    this.presses = new Map();
    this.touch = { x: 0, y: 0 };
    this.padVec = { x: 0, y: 0 };
    this.reset();
    window.addEventListener('keydown', (e) => this.key(e));
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    this.el.addEventListener('pointerdown', (e) => this.start(e));
    this.el.addEventListener('pointermove', (e) => this.drag(e));
    for (const type of ['pointerup', 'lostpointercapture', 'pointercancel'])
      this.el.addEventListener(type, (e) => this.end(e));
    for (const type of ['contextmenu', 'selectstart', 'touchmove', 'dragstart'])
      this.el.addEventListener(type, stop, { passive: false });
    for (const id of ['boost', 'roll'])
      $(id).addEventListener('click', (e) => {
        if (!e.detail && this.active()) this.action(id);
      });
    window.addEventListener('gamepadconnected', () => (this.connected = true));
    this.connected = false;
    this.last = 0;
    this.initPad();
  }
  initPad() {
    try {
      this.connected = Array.from(navigator.getGamepads?.() || []).some(Boolean);
    } catch {}
  }
  reset() {
    this.held.clear();
    for (const el of this.presses.values()) el.classList.remove('pressed');
    this.presses.clear();
    this.padId = null;
    this.x = this.y = this.touch.x = this.touch.y = 0;
    this.pad.classList.remove('active');
    this.pad.style.transform = '';
    this.handle.style.transform = '';
    this.el.classList.remove('drag');
  }
  key(e) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    const key = e.code;
    if (!this.active()) {
      if (!e.repeat && key === 'Escape') {
        stop(e);
        this.action('back');
      }
      if (!e.repeat && key === 'KeyP') this.action('continue');
      if (!e.repeat && key === 'KeyR' && e.target.tagName !== 'INPUT') this.action('retry');
      if (e.repeat || e.target.closest?.('button,a,input,select')) return;
      if (key === 'Enter' || key === 'Space') {
        stop(e);
        this.action('enter');
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        this.action(key === 'ArrowRight' ? 'next' : 'prev');
      }
      return;
    }
    if (!axes.includes(key) && !hotkeys[key]) return;
    if ((key === 'Space' || key === 'Enter') && e.target.matches('button:focus-visible')) return;
    stop(e);
    if (e.repeat) return;
    this.held.add(key);
    if (hotkeys[key]) this.action(hotkeys[key]);
  }
  start(e) {
    if (!this.active() || e.button > 0) return;
    const btn = e.target.closest('button');
    if (btn) {
      if (btn.id !== 'boost' && btn.id !== 'roll') return;
      stop(e);
      btn.setPointerCapture?.(e.pointerId);
      btn.classList.add('pressed');
      this.presses.set(e.pointerId, btn);
      this.action(btn.id);
      return;
    }
    if (this.padId !== null) return;
    stop(e);
    this.el.setPointerCapture?.(e.pointerId);
    this.padId = e.pointerId;
    // On a mouse-only device the idle pad is hidden. Measure it only
    // after revealing it so the origin follows the start of the drag.
    this.pad.classList.add('active');
    const box = this.pad.getBoundingClientRect();
    const d = box.width || 120;
    this.radius = d * 0.35;
    const x = box.x + d / 2,
      y = box.y + d / 2;
    const follow = !box.width || Math.hypot(e.clientX - x, e.clientY - y) > d * 0.58;
    this.ox = follow ? e.clientX : x;
    this.oy = follow ? e.clientY : y;
    if (follow && box.width) {
      const px = clamp(e.clientX, d * 0.5 + 6, innerWidth - d * 0.5 - 6);
      const py = clamp(e.clientY, d * 0.5 + 5, innerHeight - d * 0.5 - 5);
      this.pad.style.transform = 'translate3d(' + (px - x) + 'px,' + (py - y) + 'px,0)';
    }
    this.el.classList.add('drag');
    this.drag(e);
  }
  drag(e) {
    if (this.padId !== e.pointerId || !this.active()) return;
    stop(e);
    const x = e.clientX - this.ox,
      y = this.oy - e.clientY;
    radial(x, y, this.radius * 0.066, this.radius, this.touch);
    const r = Math.min(1, this.radius / (Math.hypot(x, y) || 1));
    this.handle.style.transform = 'translate3d(' + (x * r).toFixed(1) + 'px,' + (-y * r).toFixed(1) + 'px,0)';
  }
  end(e) {
    if (this.presses.has(e.pointerId)) {
      const el = this.presses.get(e.pointerId);
      this.presses.delete(e.pointerId);
      if (![...this.presses.values()].includes(el)) el.classList.remove('pressed');
    }
    if (e.pointerId !== this.padId) return;
    this.padId = null;
    this.touch.x = this.touch.y = 0;
    this.pad.classList.remove('active');
    this.el.classList.remove('drag');
    this.pad.style.transform = this.handle.style.transform = '';
  }
  gamepad(paused = false) {
    if (!this.connected) return null;
    let gp;
    try {
      gp = Array.from(navigator.getGamepads()).find(Boolean);
    } catch {
      this.connected = false;
    }
    if (!gp) {
      this.connected = false;
      this.last = 0;
      return null;
    }
    radial(gp.axes[0] || 0, -gp.axes[1] || 0, 0.14, 0.98, this.padVec);
    const actions = ['roll', 'boost', 'camera', null, 'left', 'right', 'boost', 'boost', null, 'pause'];
    let mask = 0;
    for (let i = 0; i < actions.length; i++) {
      if (gp.buttons[i]?.pressed && actions[i]) {
        mask |= 1 << i;
        if (!(this.last & (1 << i))) {
          if (!paused) this.action(actions[i]);
          else if (actions[i] === 'pause') this.action('continue');
        }
      }
    }
    this.last = mask;
    return this.padVec;
  }
  sample() {
    const h = this.held,
      o = this.touch;
    const key = (c, a) => (h.has('Arrow' + a) || h.has('Key' + c) ? 1 : 0);
    const x = key('D', 'Right') - key('A', 'Left'),
      y = key('W', 'Up') - key('S', 'Down');
    const p = this.gamepad() || {};
    this.x = clamp(x + o.x + (p.x || 0), -1, 1);
    this.y = clamp(y + o.y + (p.y || 0), -1, 1) * (this.opt.invert ? -1 : 1);
    return this;
  }
}
