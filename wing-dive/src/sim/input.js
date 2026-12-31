import { clamp, damp, smooth } from '../math.js';
const moves = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const controls = {
  KeyC: 'camera',
  Digit1: 'first',
  Digit2: 'quarter',
  Escape: 'escape',
  KeyP: 'pause',
  Space: 'space',
  KeyZ: 'rewind',
  KeyT: 'pace',
  KeyR: 'retry',
  KeyM: 'mute',
  KeyH: 'hud',
  KeyF: 'expand',
  KeyE: 'deploy',
  Enter: 'enter',
};
const cancel = (e) => {
  if (e.cancelable) e.preventDefault();
};
// Sensitivity shapes fine corrections. Keep the last 18% of travel
// equivalent on every setting, with a strictly increasing response.
export function axis(n, gain = 1) {
  const v = Math.pow(clamp((Math.abs(n) - 0.04) / 0.96), 1.34);
  return Math.sign(n) * v * (1 + (gain - 1) * (1 - Math.min(1, v / 0.75) ** 2));
}

// Suppress slight horizontal drift on a deliberate up/down stroke.
// No knowledge of the site, flight, or pilot heading enters this curve.
export function thumbAxes(out, x, y, options) {
  const len = Math.hypot(x, y) || 1;
  const vertical = Math.abs(y);
  const assist = options.assist !== false;
  const upright = assist ? smooth((vertical / len - 0.8) / 0.18) : 0;
  const extra = 0.12 * upright * smooth((vertical - 0.43) / 0.34);
  const n = axis(clamp(len + extra), options.sensitivity) / len;
  const lock = assist
    ? smooth((vertical - 0.18) / 0.3) * (1 - smooth((Math.abs(x) / Math.max(0.01, vertical) - 0.12) / 0.14))
    : 0;
  out.a = clamp(x * n * (1 - lock), -1, 1);
  out.b = clamp(y * n, -1, 1);
}

export class Input {
  constructor(element, options, mode, onAction) {
    this.element = element;
    this.options = options;
    this.mode = mode;
    this.action = onAction;
    this.stick = document.querySelector('#stick');
    this.thumb = document.querySelector('#thumb');
    this.look = { x: 0, y: 0, zoom: 1 };
    this.keys = new Set();
    this.touched = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
    this.analog = this.touched;
    this.element.classList.toggle('touch', this.touched);
    this.reset();
    element.addEventListener('pointerdown', (e) => this.press(e));
    addEventListener('pointermove', (e) => this.move(e), { passive: false });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      addEventListener(event, (e) => this.release(e));
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    element.addEventListener('contextmenu', cancel);
    element.addEventListener(
      'wheel',
      (e) => {
        if ((mode() === 'flying' || mode() === 'replay') && !this.options.first) {
          cancel(e);
          this.look.zoom = clamp(this.look.zoom * Math.exp(e.deltaY * 0.00082), 0.74, 2.3);
        }
      },
      { passive: false },
    );
  }
  reset() {
    this.keys.clear();
    this.left = this.right = null;
    this.x = this.y = this.a = this.b = 0;
    this.holdX = this.holdY = 0;
    this.dx = this.dy = this.yaw = this.pitch = 0;
    this.look.x = 0;
    this.look.y = 0;
    this.look.zoom = 1;
    this.spring = false;
    this.tilt = false;
    this.keyMotion = false;
    this.stick.classList.remove('press');
    this.stick.style.removeProperty('transform');
    this.thumb.style.transform = '';
    this.atStop = false;
    this.stick.classList.remove('stop');
  }
  key(e, down) {
    const code = e.code;
    if (!down) {
      this.keys.delete(code);
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if ((code === 'Enter' || code === 'Space') && e.target.matches('button:focus-visible,a:focus-visible,input'))
      return;
    if (e.target.matches('input[type="range"]') && moves.includes(code)) return;
    if (moves.includes(code)) {
      if (this.mode() === 'flying') {
        cancel(e);
        this.analog = false;
        this.keys.add(code);
      }
      return;
    }
    if (!controls[code]) return;
    cancel(e);
    if (!e.repeat) this.action(controls[code]);
  }
  press(e) {
    if (e.target.closest('button,a,input,dialog,.modal,[data-no-drag]')) return;
    const state = this.mode();
    const pilot = state === 'flying';
    if (!pilot && state !== 'replay' && state !== 'ready') return;
    const mouse = e.pointerType === 'mouse';
    const steer = pilot && ((mouse && e.button === 0) || (!mouse && e.clientX < innerWidth * 0.58));
    const slot = steer ? 'left' : 'right';
    if (this[slot] !== null) return;
    if (e.pointerType === 'touch' && !this.touched) {
      this.touched = true;
      this.element.classList.add('touch');
    }
    cancel(e);
    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {}
    this[slot] = e.pointerId;
    if (steer) {
      this.analog = true;
      this.stick.classList.add('press');
      const r = this.stick.getBoundingClientRect();
      const ox = r.left + r.width * 0.5,
        oy = r.top + r.height * 0.5;
      this.radius = r.width * 0.365;
      const within = Math.hypot(e.clientX - ox, e.clientY - oy) < r.width * 0.54;
      this.cx = within ? ox : clamp(e.clientX, 24, innerWidth - 24);
      this.cy = within ? oy : clamp(e.clientY, 24, innerHeight - 24);
      this.stick.style.transform = 'translate3d(' + (this.cx - ox) + 'px,' + (this.cy - oy) + 'px,0)';
      this.updatePointer(e);
    } else {
      this.sx = e.clientX;
      this.sy = e.clientY;
      this.baseYaw = this.look.x;
      this.basePitch = this.look.y;
      this.spring = false;
    }
  }
  updatePointer(e) {
    const x = (e.clientX - this.cx) / this.radius,
      y = (e.clientY - this.cy) / this.radius;
    const len = Math.hypot(x, y) || 1,
      f = clamp(len) / len;
    thumbAxes(this, x, y, this.options);
    this.thumb.style.transform = 'translate3d(' + x * f * this.radius + 'px,' + y * f * this.radius + 'px,0)';
  }
  move(e) {
    if (e.pointerId === this.left) {
      cancel(e);
      this.updatePointer(e);
    } else if (e.pointerId === this.right) {
      cancel(e);
      const span = Math.max(300, Math.min(innerWidth, innerHeight));
      const max = this.options.first ? 1.19 : Math.PI;
      this.yaw = clamp(this.baseYaw + (2.65 * (e.clientX - this.sx)) / span, -max, max);
      this.pitch = clamp(this.basePitch - (2.11 * (e.clientY - this.sy)) / span, -1.31, 1.43);
    }
  }
  release(e) {
    if (e.pointerId === this.right) {
      this.right = null;
      this.spring = this.mode() !== 'replay';
    }
    if (e.pointerId === this.left) {
      this.left = null;
      this.a = this.b = 0;
      this.thumb.style.transform = '';
      this.atStop = false;
      this.stick.classList.remove('stop');
      this.stick.style.removeProperty('transform');
      this.stick.classList.remove('press');
    }
  }
  poll(dt) {
    const keys = this.keys;
    const sx = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    const sy = Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'));
    this.holdX = sx && sx === this.dx ? this.holdX + dt : 0;
    this.holdY = sy && sy === this.dy ? this.holdY + dt : 0;
    this.dx = sx;
    this.dy = sy;
    const k = this.options.sensitivity;
    const px = sx * (0.36 * k + (1 - 0.36 * k) * smooth(this.holdX / (0.94 + (1 - k) * 0.4))),
      py = sy * (0.57 + 0.43 * smooth(this.holdY / (0.62 + (1 - k) * 0.28)));
    this.x = clamp(this.a + px, -1, 1);
    this.y = clamp(this.b + py, -1, 1) * (this.options.reverse ? -1 : 1);
    const stop = Math.abs(this.y) >= 0.86;
    if (stop !== this.atStop) {
      this.atStop = stop;
      if (stop) this.stick.classList.add('stop');
      else this.stick.classList.remove('stop');
    }
    if (this.left === null && (this.keyMotion || sx || sy)) {
      this.keyMotion = !!(sx || sy);
      const cap = ((36.5 / 37) * 100) / Math.max(1, Math.hypot(px, py));
      this.thumb.style.transform = this.keyMotion ? 'translate3d(' + px * cap + '%,' + py * cap + '%,0)' : '';
    }
    if (this.spring) {
      this.yaw = this.pitch = 0;
    }
    const rate = this.spring ? 6.5 : 23;
    if (Math.abs(this.look.x - this.yaw) > 0.0001) this.look.x = damp(this.look.x, this.yaw, rate, dt);
    else this.look.x = this.yaw;
    if (Math.abs(this.look.y - this.pitch) > 0.0001) this.look.y = damp(this.look.y, this.pitch, rate, dt);
    else this.look.y = this.pitch;
  }
}
