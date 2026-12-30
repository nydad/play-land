import { clamp, lerp, TAU } from './course.js';

const $ = (id) => document.getElementById(id);
const keys = ['Space', 'ArrowDown', 'Enter'];
export class Controller {
  constructor(game) {
    this.game = game;
    this.pad = $('joystick');
    this.knob = $('thumb');
    this.stick = null;
    this.pull = null;
    this.axis = 0;
    const pad = this.pad;
    pad.addEventListener('pointerdown', (e) => {
      if (this.stick || game.state !== 'race' || game.race.aiming) return;
      e.preventDefault();
      e.stopPropagation();
      pad.setPointerCapture(e.pointerId);
      const box = pad.getBoundingClientRect();
      this.stick = { id: e.pointerId, x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width * 0.335 };
      pad.classList.add('held');
      this.move(e);
    });
    pad.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      pad.addEventListener(type, (e) => {
        if (this.stick?.id === e.pointerId) this.center();
      });
    $('release').onclick = () => {
      if (game.state === 'race' && game.race.aiming) {
        game.race.release(game.race.village ? 1 : 0.76, 0);
        game.last = performance.now();
        game.hud.setAiming(false);
        this.reset();
        document.activeElement?.blur();
      }
    };
    this.reset();
  }
  move(e) {
    const d = this.stick;
    if (!d || e.pointerId !== d.id) return;
    const x = (e.clientX - d.x) / d.r,
      y = (e.clientY - d.y) / d.r;
    const len = Math.max(1, Math.hypot(x, y));
    const dx = x / len,
      dy = y / len;
    this.knob.style.transform = 'translate3d(' + dx * d.r + 'px,' + dy * d.r + 'px,0)';
    if (this.game.race?.village) {
      const scale = clamp((Math.hypot(dx, dy) - 0.09) / 0.84) / Math.max(0.001, Math.hypot(dx, dy));
      this.axis = dx * scale;
      this.depth = dy * scale;
      return;
    }
    const sign = Math.sign(dx);
    const raw = clamp((Math.abs(dx) - 0.07) / 0.86);
    this.axis = sign * raw * (0.77 + 0.23 * raw);
  }
  center() {
    this.stick = null;
    this.axis = this.depth = 0;
    this.knob.style.transform = '';
    this.pad.classList.remove('held');
  }
  reset() {
    this.center();
    this.pull = null;
    this.step = 0;
    this.lastPulse = -1;
    if (this.game.race?.aiming) this.game.race.aim();
  }
  isKey(key) {
    return keys.includes(key);
  }
  start(id, x = 0, y = 0) {
    if (this.pull || !this.game.race.aiming) return;
    this.pull = { id, x, y, drag: false, t: performance.now(), power: 0, direction: 0 };
    this.update();
  }
  drag(e) {
    const a = this.pull;
    if (!a || a.id !== e.pointerId) return;
    const width = innerWidth,
      height = innerHeight;
    const limit = Math.max(48, Math.min(176, height * 0.214, Math.max(57, (height - a.y) * 0.8)));
    const length = e.clientY - a.y;
    if (length > 6 || a.drag) {
      a.drag = true;
      a.power = clamp(length / limit);
    }
    a.direction = clamp((a.x - e.clientX) / Math.min(144, width * 0.24), -1, 1);
    this.update();
  }
  update() {
    const a = this.pull;
    if (!a || !this.game.race.aiming) return;
    if (!a.drag) a.power = clamp((performance.now() - a.t) / 830);
    if (typeof a.id === 'string') a.direction = this.game.axis();
    const n = Math.floor(a.power * 10);
    if (n > this.step) this.game.audio.stretch(n);
    this.step = n;
    this.game.race.aim(a.power, a.direction);
  }
  end(id, commit = true) {
    if (this.pull?.id !== id) return;
    const r = this.game.race;
    this.update();
    const a = this.pull;
    this.pull = null;
    this.step = 0;
    if (!r?.aiming) return;
    if (commit && this.game.state === 'race' && (!a.drag || a.power > 0.055)) {
      const power = a.power > 0.09 || a.drag ? a.power : 0.48;
      r.release(power, a.direction);
      this.game.last = performance.now();
      this.game.hud.setAiming(false);
    } else r.aim();
  }
}

// Project the anchors in the same camera as the tub. All distances below
// are in CSS pixels, with k equal to the projected size of one world metre.
function anchor(ctx, p, sign) {
  const s = p.k;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);
  ctx.rotate(0.038 * sign);
  ctx.fillStyle = '#04214653';
  ctx.beginPath();
  ctx.ellipse(-0.17, 0.026, 0.482, 0.132, 0, 0, TAU);
  ctx.fill();
  const paint = (width, stops) => {
    const grad = ctx.createLinearGradient(-width, 0, width, 0);
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
    return grad;
  };
  const steel = paint(0.169, ['#052352', '#255284', '#70a4bf', '#22507b', '#031b38']);
  const plastic = paint(0.2, ['#b92c04', '#ff6b06', '#ffb600', '#ff8c00', '#bb3205']);
  ctx.fillStyle = steel;
  ctx.fillRect(-0.126, -1.51, 0.252, 1.494);
  for (const [y, r, h, col] of [
    [0, 0.23, 0.26, steel],
    [-0.21, 0.19, 0.125, plastic],
    [-0.48, 0.131, 0.14, '#fdfeeb'],
    [-0.698, 0.131, 0.26, plastic],
    [-0.944, 0.163, 0.2, steel],
    [-1.176, 0.137, 0.117, '#bffbff'],
    [-1.37, 0.163, 0.21, plastic],
  ]) {
    ctx.fillStyle = col;
    ctx.fillRect(-r, y - h, r * 2, h);
    ctx.beginPath();
    ctx.ellipse(0, y, r, r * 0.29, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#ffec82';
  ctx.beginPath();
  ctx.ellipse(0, -1.58, 0.162, 0.053, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath();
  ctx.ellipse(-0.018, -1.585, 0.116, 0.029, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}
export function slingArt(g, view, r, w, h, clock) {
  const projected = view.slingProjection?.();
  if (!projected) return;
  const { left, right, rider: b } = projected;
  const { power, direction } = r.sling;
  const sx = w / innerWidth,
    sy = h / innerHeight;
  g.save();
  g.scale(sx, sy);
  const k = b.k;
  // Forward-pointing markings stay clear of the penguin's silhouette.
  if (power > 0.035) {
    const length = Math.min(k * 2.53, innerHeight * 0.31);
    g.save();
    g.translate(b.x, b.y - k * 1.91);
    g.rotate(direction * 0.68);
    for (let i = 0; i < 3; i++) {
      const size = k * (0.53 - i * 0.077);
      const u = (i + ((clock * 2.68) % 1)) / 3;
      const y = -length * u * 0.87;
      g.globalAlpha = clamp(1.8 * power) * (0.92 - 0.64 * u);
      for (const [stroke, t] of [
        ['#002c5a', 0.2],
        ['#00e8ff', 0.148],
        [power > 0.899 ? '#ffed3c' : '#fff', 0.082],
      ]) {
        g.beginPath();
        g.moveTo(-size, y + size * 0.53);
        g.lineTo(0, y);
        g.lineTo(size, y + size * 0.53);
        g.strokeStyle = stroke;
        g.lineWidth = t * k;
        g.lineJoin = g.lineCap = 'round';
        g.stroke();
      }
    }
    g.restore();
  }
  anchor(g, left, -1);
  anchor(g, right, 1);
  const a = left.y - left.k * 1.044,
    z = right.y - right.k * 1.044;
  const strength = power > 0.89;
  const t = r.aiming ? 0 : clamp(r.time / 0.098);
  const mid = lerp(b.y - 0.258 * k, (a + z) / 2, t);
  const axis = lerp(b.x, (left.x + right.x) * 0.5, t);
  const side = 0.77 * k * (1 - t);
  // The elastic curls round the rear of the bowl, then straightens on release.
  for (const [paint, line, off] of [
    ['#250c23', 0.162, 0],
    ['#b11924', 0.127, 0],
    [strength ? '#ffb400' : '#ff4527', 0.088, -0.017],
    ['#ffdb8a', 0.018, -0.038],
  ]) {
    const y = mid + off * k;
    g.beginPath();
    g.moveTo(left.x, a + off * k);
    g.lineTo(axis - side, y - 0.146 * side);
    g.quadraticCurveTo(axis, y + 0.146 * side, axis + side, y - 0.146 * side);
    g.lineTo(right.x, z + off * k);
    g.strokeStyle = paint;
    g.lineWidth = Math.max(0.7, line * k * (1 - 0.207 * power));
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }
  for (const p of [left, right]) {
    g.fillStyle = '#142842';
    g.fillRect(p.x - 0.086 * p.k, p.y - 1.148 * p.k, 0.172 * p.k, 0.22 * p.k);
    g.fillStyle = '#39f9ff';
    g.fillRect(p.x - 0.045 * p.k, p.y - 1.094 * p.k, 0.09 * p.k, 0.089 * p.k);
  }
  g.restore();
}
