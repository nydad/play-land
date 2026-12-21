// Reads the rules' state and its events, and paints them. Never changes the rules.
import { W, GATE, CELL, GW, KIND, CARDS, BOMB, WATCHES, WATCH_SECONDS } from '../sim/data.js';
import { createGL } from './gl.js';
import { buildAtlas } from './art.js';
import { paintGround, BOX } from './ground.js';

const NAME = ['yeok', 'run', 'bloat', 'jang', 'bell', 'rope', 'boss'];
// drawn size in units (w, h) and how far the feet sit under the middle, as a share of h
const SIZE = [[0.56, 0.945, 0.4], [0.6, 0.9, 0.4], [0.84, 1.03, 0.38], [1.12, 1.38, 0.38], [0.86, 1.03, 0.38], [0.84, 0.9, 0.4], [2.7, 3.18, 0.4]];
const DUSK = [0.74, 0.67, 0.68], NIGHT = [0.56, 0.62, 0.74], GREY = [0.7, 0.72, 0.8], DAWN = [1.35, 1.18, 1.0];
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
export function createScene(canvas) {
  const R = createGL(canvas); if (!R) return null; const { canvas: atlas, U } = buildAtlas(); R.setAtlas(atlas);
  const P = [], MAXP = 1500, decals = [], lights = [], order = []; let time = 0, shake = 0, sx = 0, sy = 0, sim = null, view = { scale: 40, cx: 5, cy: 8, top: 0, w: 1, h: 1, dpr: 1 }, reduced = false; const wallSeen = new Map();
  const part = (u, x, y, o) => { if (P.length >= MAXP) P.shift(); P.push({ u, x, y, vx: 0, vy: 0, z: 0, vz: 0, life: 1, age: 0, s: 0.3, grow: 0, rot: 0, vr: 0, r: 1, g: 1, b: 1, a: 1, mode: 0, drag: 2, asp: 1, ...o }); };
  const rand = (a = 1) => (Math.random() - 0.5) * 2 * a;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5), w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, top = 52, bot = 92; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const scale = Math.min(w / W, (h - top - bot) / 17.9); view = { scale, w, h, dpr, cx: W / 2, cy: 18 - (h - bot) / scale + h / scale / 2, top: 0 };
  }
  const toWorld = (px, py) => [(px - view.w / 2) / view.scale + view.cx, (py - view.h / 2) / view.scale + view.cy];
  const toScreen = (x, y) => [(x - view.cx) * view.scale + view.w / 2, (y - view.cy) * view.scale + view.h / 2];
  function reset(s) { sim = s; P.length = decals.length = lights.length = 0; wallSeen.clear(); shake = 0; R.setGround(paintGround(s)); }
  const light = (x, y, r, p, t) => { lights.push({ x, y, r, p, p0: p, t, t0: t }); if (lights.length > 26) lights.shift(); };

  function onEvent(e) {
    if (e.type === 'boom') {
      const big = e.r > 0.8, k = Math.min(1.7, e.r); light(e.x, e.y, 3.4 * k + 1, big ? 1.6 : 0.8, big ? 0.55 : 0.3); if (big) shake = Math.min(1, shake + 0.34);
      part(U.glow, e.x, e.y, { s: e.r * 3.2, grow: 3, life: 0.2, r: 1, g: 0.8, b: 0.5, mode: 1 }); part(U.ring, e.x, e.y, { s: e.r * 0.8, grow: e.r * 9, life: 0.28, r: 1, g: 0.7, b: 0.4, a: 0.8, mode: 1, asp: 0.8 });
      for (let i = 0; i < (big ? 9 : 3); i++) part(U.fire, e.x + rand(e.r * 0.5), e.y + rand(e.r * 0.4), { vx: rand(1.6), vy: rand(1.2) - 0.5, s: 0.7 * k + Math.random() * 0.7 * k, grow: 1, life: 0.28 + Math.random() * 0.24, rot: rand(3), vr: rand(2), mode: 1 });
      for (let i = 0; i < (big ? 6 : 2); i++) part(U.smoke, e.x + rand(e.r * 0.7), e.y + rand(e.r * 0.5), { vx: rand(0.5), vy: -0.5 - Math.random() * 0.6, s: 1.1 * k, grow: 1.1, life: 1.1 + Math.random() * 0.9, rot: rand(3), vr: rand(0.5), a: 0.8, mode: 2, drag: 1 });
      for (let i = 0; i < (big ? 14 : 4); i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 6; part(U.spark, e.x, e.y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, s: 0.09, asp: 4.6, rot: a - 1.57, life: 0.22 + Math.random() * 0.25, mode: 1, drag: 4 }); }
      decals.push({ u: U.scorch, x: e.x, y: e.y, s: e.r * 2.5, rot: rand(3), t: 26 }); if (decals.length > 70) decals.shift();
    } else if (e.type === 'die') {
      const s = SIZE[e.kind], hot = e.by === 'bomb'; if (hot) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2.4; if (P.length < MAXP - 260) part(U[NAME[e.kind] + (e.kind ? '0' : ((Math.random() * 6) | 0) + '0')], e.x, e.y - 0.3, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 0.8, z: 0.01, vz: 2.6 + Math.random() * 2.6, s: s[0], asp: s[1] / s[0], rot: 0, vr: rand(9), life: 0.45 + Math.random() * 0.2, r: 0.5, g: 0.3, b: 0.2, mode: 0, drag: 0.6, body: true });
        if (Math.random() < 0.5) part(U.fire, e.x, e.y - 0.2, { vy: -0.8, s: 0.55 + Math.random() * 0.4, life: 0.26 + Math.random() * 0.2, rot: rand(3), mode: 1 }); if (Math.random() < 0.14) light(e.x, e.y, 2.4, 0.8, 0.3); }
      else part(U.ash, e.x, e.y - 0.25, { vy: -0.6, s: 0.5, grow: 0.5, life: 0.5, rot: rand(3), vr: rand(2), mode: 0 });
      if (Math.random() < 0.6) part(U.rag, e.x, e.y - 0.3, { vx: rand(2), vy: rand(1.4) - 0.7, z: 0.01, vz: 2 + Math.random() * 2, s: 0.2 + Math.random() * 0.12, rot: rand(3), vr: rand(8), life: 0.6 + Math.random() * 0.4, mode: 0, drag: 1 });
      if (e.kind === 6) { shake = 1; for (let i = 0; i < 70; i++) part(U.fire, e.x + rand(1.1), e.y - 1 + rand(1.2), { vx: rand(3), vy: rand(3), s: 1 + Math.random() * 1.6, life: 0.5 + Math.random() * 0.9, rot: rand(3), mode: 1 }); light(e.x, e.y, 14, 2, 1.6); }
    } else if (e.type === 'break') { for (let i = 0; i < 4; i++) part(U.splinter, e.x, e.y - 0.2, { vx: rand(2.6), vy: rand(1.6) + 0.8, z: 0.01, vz: 2 + Math.random() * 2.4, s: 0.12 + Math.random() * 0.08, asp: 2.4, rot: rand(3), vr: rand(12), life: 0.5 + Math.random() * 0.3, mode: 0, drag: 0.8 }); if (!e.own) shake = Math.min(0.6, shake + 0.05); }
    else if (e.type === 'stake') part(U.smoke, e.x, e.y + 0.05, { s: 0.35, grow: 0.7, life: 0.3, a: 0.6, mode: 2 });
    else if (e.type === 'bite') { shake = Math.min(0.8, shake + 0.06 * e.n); for (let i = 0; i < 3; i++) part(U.splinter, e.x, GATE, { vx: rand(2), vy: -1 - Math.random(), z: 0.01, vz: 2.5, s: 0.12, asp: 2.4, rot: rand(3), vr: rand(9), life: 0.5, mode: 0 }); part(U.glow, e.x, GATE, { s: 1.6, life: 0.25, r: 1, g: 0.2, b: 0.1, a: 0.7, mode: 1 }); }
    else if (e.type === 'arrow') part(U.arrow, e.x, e.y - 0.3, { s: 0.09, asp: 5, rot: Math.PI + Math.atan2(e.x - 5, GATE - e.y) * 0.6, life: 0.16, mode: 2, vy: -6, drag: 0 });
    else if (e.type === 'volley') for (let k = 0; k < 9; k++) { const t = 0.42 + k * 0.05, tx = e.tx + rand(0.8), ty = e.ty + rand(0.8); part(U.spark, e.x, e.y - 0.5, { vx: (tx - e.x) / t, vy: (ty - e.y + 0.5) / t, z: 0.01, vz: 4, gv: 8 / t, s: 0.12, asp: 5, rot: Math.atan2(ty - e.y, tx - e.x) - 1.57, life: t, mode: 1, drag: 0, trail: true }); }
    else if (e.type === 'gong') { for (let i = 0; i < 3; i++) part(U.ring, e.x, e.y - 0.3, { s: 0.5 - i * 0.12, grow: 7 - i * 1.6, life: 0.9, r: 0.95, g: 0.78, b: 0.4, a: 0.5, mode: 1, asp: 0.8 }); }
    else if (e.type === 'lost') { shake = 1; for (let i = 0; i < 70; i++) part(i % 3 ? U.splinter : U.smoke, 5 + rand(1.4), GATE + rand(0.4), i % 3 ? { vx: rand(4.5), vy: 1 + Math.random() * 2.5, z: 0.01, vz: 2 + Math.random() * 5, s: 0.16 + Math.random() * 0.2, asp: 2.4, rot: rand(3), vr: rand(12), life: 0.9 + Math.random() * 0.6, mode: 0, drag: 0.6 } : { vx: rand(1), vy: -0.4, s: 1.2, grow: 1.6, life: 1.6, a: 0.9, mode: 2 }); light(5, GATE, 7, 1.3, 0.9); }
    else if (e.type === 'leap') part(U.smoke, e.x, e.y, { s: 0.4, grow: 0.7, life: 0.4, a: 0.5, mode: 2 });
    else if (e.type === 'put') { shake = Math.min(0.5, shake + 0.2); for (let i = 0; i < 6; i++) part(U.smoke, e.x + rand(0.6), e.y + 0.4, { vx: rand(1), s: 0.7, grow: 0.8, life: 0.7, a: 0.7, mode: 2 }); }
  }

  // aim: { x, y, list (body indexes the throw would take), n } or null; ghost: a card's thing under the finger
  function draw(alpha, dt, { aim = null, ghost = null, slow = 1 } = {}) {
    time += dt; const s = sim.state, L = [], put = R.put; shake = Math.max(0, shake - dt * 1.9); const am = reduced ? 0 : shake * shake * 0.34; sx = Math.sin(time * 71) * am; sy = Math.cos(time * 83) * am;
    for (let i = lights.length - 1; i >= 0; i--) { const l = lights[i]; l.t -= dt; if (l.t <= 0) lights.splice(i, 1); else { l.p = l.p0 * (l.t / l.t0); L.push(l); } } L.sort((a, b) => b.p * b.r - a.p * a.r); L.length = Math.min(L.length, 6);
    const flick = 0.42 + Math.sin(time * 9) * 0.025 + Math.sin(time * 23) * 0.02; L.push({ x: 5, y: GATE + 0.6, r: 5.4, p: flick }); const hotOil = s.devices.find(d => d.lit > 0) || s.fires[0]; if (hotOil) L.push({ x: hotOil.x, y: hotOil.y, r: 4, p: 0.8 + Math.sin(time * 17) * 0.1 });
    // dusk, the dead of night, first grey, and morning if it comes
    const day = (s.watch - 1 + Math.min(1, s.wt / WATCH_SECONDS)) / WATCHES, sky = s.phase === 'dawn' ? DAWN : day < 0.25 ? DUSK : day > 0.93 ? GREY : NIGHT; for (let i = 0; i < 3; i++) R.amb[i] += (sky[i] - R.amb[i]) * Math.min(1, dt * (s.phase === 'dawn' ? 1.3 : 0.4));
    R.begin(view.cx + sx, view.cy + sy, 2 * view.scale / view.w, -2 * view.scale / view.h, L);
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t -= dt; if (d.t <= 0) decals.splice(i, 1); else put(d.u, d.x, d.y, d.s, d.s * 0.82, d.rot, 1, 1, 1, Math.min(0.85, d.t / 9), 2); }
    for (const d of s.devices) { if (d.kind === 'oil') { put(U.oil, d.x, d.y, CARDS.oil.r * 2.1, CARDS.oil.r * 2.1, 0, 1, 1, 1, d.cd > 0 && !d.lit ? 0.4 : 0.9, 0); if (d.lit > 0) for (let k = 0; k < 9; k++) { const a = k * 2.4 + 1, r = Math.sqrt((k + 0.5) / 9) * 1.1, f = 0.5 + 0.5 * Math.sin(time * 13 + k * 2); put(U.fire, d.x + Math.cos(a) * r, d.y + Math.sin(a) * r * 0.85 - 0.3 - f * 0.12, 0.8 + f * 0.25, 1.1 + f * 0.4, 0, 1, 1, 1, 0.85 * Math.min(1, d.lit), 1); } } else if (d.kind === 'ice') put(U.ice, d.x, d.y, CARDS.ice.r * 2.1, CARDS.ice.r * 2.1, 0, 1, 1, 1, 0.8, 0); }
    for (const f of s.fires) for (let k = 0; k < 7; k++) { const a = k * 2.4, r = Math.sqrt((k + 0.5) / 7) * f.r * 0.85, q = 0.5 + 0.5 * Math.sin(time * 14 + k * 2.2); put(U.fire, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.85 - 0.2, 0.55 + q * 0.2, 0.75 + q * 0.3, 0, 1, 1, 1, 0.7 * Math.min(1, f.t), 1); }
    if (aim) { const r = BOMB.radius * (1 + 0.25 * sim.has('powder')) * 2.1, hot = aim.n >= sim.backAt(); put(U.aim, aim.x, aim.y, r, r, time * 0.6, 1, hot ? 0.45 : 0.85, hot ? 0.15 : 0.7, 0.95, 1); put(U.glow, aim.x, aim.y, r * 1.5, r * 1.5, 0, 1, 0.5, 0.2, 0.3, 1); }
    // everything that stands up, back to front
    order.length = 0; for (let i = 0; i < s.n; i++) order.push(i); const ys = i => i < 100000 ? s.py[i] + (s.y[i] - s.py[i]) * alpha : i < 200000 ? (((i - 100000) / GW | 0) + 0.8) * CELL : i < 300000 ? s.devices[i - 200000].y + 0.4 : 0;
    for (let j = 0; j < s.wall.length; j++) if (s.wall[j] > 0) order.push(100000 + j); s.devices.forEach((d, i) => { if (d.kind === 'hwacha' || d.kind === 'gong') order.push(200000 + i); });
    const key = new Float32Array(order.length); for (let k = 0; k < order.length; k++) key[k] = ys(order[k]); const idx = order.map((_, k) => k).sort((a, b) => key[a] - key[b]); const lit = aim?.list?.length ? new Set(aim.list) : null;
    for (const k of idx) {
      const i = order[k], y = key[k]; if (i >= 200000) { const d = s.devices[i - 200000]; if (d.kind === 'hwacha') { const rc = Math.max(0, d.cd - 5.6) * 0.3; put(U.cart, d.x, d.y - 0.25 + rc, 1.5, 1.32, 0); if (d.cd > 0) put(U.px, d.x - 0.5 + (1 - d.cd / 6.2) * 0.5, d.y + 0.5, (1 - d.cd / 6.2), 0.06, 0, 1, 0.7, 0.35, 0.8, 2); } else { const w = d.on > 0 ? Math.sin(time * 40) * 0.05 : 0; put(U.gong, d.x + w, d.y - 0.25, 1.15, 1.25, w * 0.6); } continue; }
      if (i >= 100000) { const j = i - 100000, cx = j % GW, h = s.wall[j] / s.wallMax[j], age = s.t - s.wallAge[j], pop = age < 0.16 ? 0.4 + age / 0.16 * 0.75 : age < 0.24 ? 1.15 - (age - 0.16) * 1.9 : 1, was = wallSeen.get(j) ?? h, hit = was - h > 0.0004; wallSeen.set(j, h); const jx = (hash(j) - 0.5) * 0.09, wob = hit ? Math.sin(time * 50 + j) * 0.035 * (1.6 - h) : 0, tilt = (hash(j + 9) - 0.5) * (0.16 + (1 - h) * 0.75), q = 0.55 + h * 0.45; put(U['stake' + (j & 3)], (cx + 0.5) * CELL + jx + wob, y - 0.26 * pop + (1 - h) * 0.07, 0.37, 0.86 * pop * (0.86 + 0.14 * h), tilt, 1, q, q * 0.95, 1, 0); if (h < 0.4) put(U.glow, (cx + 0.5) * CELL, y - 0.2, 0.5, 0.7, 0, 1, 0.25, 0.1, (0.4 - h) * (0.7 + 0.3 * Math.sin(time * 18)), 1); continue; }
      const kd = s.kind[i], S = SIZE[kd], x = s.px[i] + (s.x[i] - s.px[i]) * alpha, sp = Math.hypot(s.vx[i], s.vy[i]), rate = kd === 1 ? 13 : kd === 6 ? 3 : kd === 3 ? 5 : 8, moved = Math.hypot(s.x[i] - s.px[i], s.y[i] - s.py[i]) * 30, ph = time * rate * (0.35 + Math.min(1, moved / 0.8) * 0.65) + s.ph[i] * 3, fr = Math.sin(ph) > 0.35 ? 1 : Math.sin(ph) < -0.35 ? 2 : 0, u = U[kd ? NAME[kd] + fr : 'yeok' + (s.uid[i] % 6) + fr]; let z = Math.abs(Math.sin(ph)) * 0.035; if (s.jump[i] > 0) z += Math.sin((1 - s.jump[i] / 0.75) * 3.14) * 0.75;
      const sq = Math.min(1, s.pack[i] / 4.2), hot = s.hot[i] > 0 ? 1 : 0, sway = Math.sin(ph * 0.5) * 0.05 + s.vx[i] * 0.07, red = kd < 2 || kd === 5 ? sq * 0.5 : 0; const shade = 0.9 + hash(s.uid[i]) * 0.16; put(u, x, y - S[1] * S[2] - z, S[0], S[1], sway, (shade + red * 0.5) * (1 + hot * 0.6), shade - red * 0.28, shade - red * 0.78, 1, 0); if (sq > 0.45 && kd !== 6) put(U.glow, x, y - 0.3, 0.7, 0.85, 0, 1, 0.36, 0.08, (sq - 0.45) * (0.34 + 0.08 * Math.sin(time * 4 + x * 2 + y)), 1);
      if (lit?.has(i)) put(U.glow, x, y - 0.25, 0.62, 0.8, 0, 1, 0.42, 0.12, 0.62, 1); if (kd === 6) { const h = s.hp[i] / s.max[i]; put(U.px, x, y - 3.05, 2.1, 0.13, 0, 0, 0, 0, 0.7, 2); put(U.px, x - 1 + h, y - 3.05, 2 * h, 0.08, 0, 1, 0.4, 0.2, 1, 2); } else if (kd === 3 && s.hp[i] < s.max[i]) { const h = s.hp[i] / s.max[i]; put(U.px, x, y - 1.25, 0.8, 0.07, 0, 0, 0, 0, 0.6, 2); put(U.px, x - 0.38 + 0.38 * h, y - 1.25, 0.76 * h, 0.045, 0, 1, 0.5, 0.25, 1, 2); }
    }
    for (const b of s.bombs) { if (b.t < 0) continue; const f = Math.min(1, b.t / b.fly), x = 5 + (b.x - 5) * f, y = GATE - 0.4 + (b.y - GATE + 0.4) * f, z = Math.sin(f * 3.1416) * 2.6, land = b.t > b.fly; put(U.shadow, x, y + 0.08, 0.6 - z * 0.08, 0.26, 0, 1, 1, 1, 0.9, 2); put(U.bomb, x, y - z - 0.12, 0.5, 0.5, land ? 0 : b.t * 9); const q = 0.6 + 0.4 * Math.sin(time * 60); put(U.glow, x + 0.08, y - z - 0.36, 0.5 * q + 0.3, 0.5 * q + 0.3, 0, 1, 0.75, 0.35, 1, 1); if (land) { const r = BOMB.radius * (1 + 0.25 * sim.has('powder')) * 2; put(U.aim, b.x, b.y, r, r, 0, 1, 0.4, 0.15, 0.8, 1); } if (Math.random() < 0.6) part(U.dot, x + 0.08, y - z - 0.36, { vx: rand(1), vy: rand(1), s: 0.05, life: 0.25, r: 1, g: 0.75, b: 0.35, mode: 1 }); }
    if (ghost) { const k = ghost.kind, ok = ghost.ok; if (k === 'oil' || k === 'ice') put(U[k], ghost.x, ghost.y, CARDS[k].r * 2.1, CARDS[k].r * 2.1, 0, 1, ok ? 1 : 0.4, ok ? 1 : 0.4, 0.75, 2); else { put(U[k === 'hwacha' ? 'cart' : 'gong'], ghost.x, ghost.y - 0.25, 1.4, 1.3, 0, 1, ok ? 1 : 0.4, ok ? 1 : 0.4, 0.8, 2); const r = k === 'hwacha' ? 13 : 6.8; put(U.aim, ghost.x, ghost.y, r, r, 0, 1, 0.75, 0.4, 0.35, 1); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.age += dt; if (p.age >= p.life) { if (p.body) { part(U.ash, p.x, p.y - p.z, { s: 0.45, grow: 0.6, life: 0.5, rot: rand(3), vy: -0.4 }); } P.splice(P.indexOf(p), 1); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vz || p.z) { p.vz -= (p.gv || 9) * dt; p.z = Math.max(0, p.z + p.vz * dt); } p.rot += p.vr * dt; p.s += p.grow * dt; const f = 1 - p.age / p.life; put(p.u, p.x, p.y - p.z, p.s, p.s * p.asp, p.rot, p.r, p.g, p.b, p.a * (p.body ? Math.min(1, f * 3) : f), p.mode); }
    for (const m of [-1, 1]) { put(U.glow, 5 + m * 2.05, GATE + 0.22, 1.5, 1.5, 0, 1, 0.55, 0.22, 0.5 + flick * 0.3, 1); put(U.dot, 5 + m * 2.05, GATE + 0.22, 0.24, 0.3, 0, 1, 0.6, 0.25, 1, 2); }
    R.end(BOX, time);
  }
  return { resize, reset, onEvent, draw, toWorld, toScreen, get view() { return view; }, set reduced(v) { reduced = v; }, bump(v) { shake = Math.min(1, shake + v); }, atlas, count: R.count };
}
