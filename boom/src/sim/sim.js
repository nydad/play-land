// 우르르 쾅 — the rules, no drawing. Fixed 30 Hz steps; the same seed and inputs always give the same night.
import { W, H, GATE, CELL, GW, GH, STEP, CAP, WATCHES, WATCH_SECONDS, GATE_HP, WALL, BOMB, KINDS, KIND, WATCH, NIGHT, LEVELS, meritOf, CARDS, BETS, GROUNDS, ZEAL, ROLL, GOB, PACKS, PAIR, twist, BOSS, SLIDE } from './data.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BIG = 0.85, N = GW * GH, at = (cx, cy) => cy * GW + cx;
const B = 0.5, BW = Math.ceil(W / B) + 2, BH = Math.ceil((H + 2) / B) + 2; // neighbour buckets

export function createNight({ seed = 1, heat = 0, pack: who = 'gunner' } = {}) {
  const PACK = PACKS[who] || PACKS.gunner, T = twist(heat), gate0 = Math.min(PACK.gate || GATE_HP, T.gate || GATE_HP);
  const rand = rng(seed * 7919 + 13), dice = rng(seed * 31337 + 5), draw = rng(seed * 104729 + 7);
  const ground = GROUNDS[Math.floor(rand() * GROUNDS.length)], flip = rand() < 0.5;
  const rocks = ground.rocks.map(([x, y, r]) => [flip ? W - x : x, y + (rand() - 0.5) * 0.5, r * (0.95 + rand() * 0.1)]);
  const s = {
    seed, heat, t: 0, phase: 'run', watch: 1, wt: 0, gate: gate0, gateMax: PACK.gate || GATE_HP, blind: !!PACK.blind, ground: ground.name, rocks,
    n: 0, x: new Float32Array(CAP), y: new Float32Array(CAP), px: new Float32Array(CAP), py: new Float32Array(CAP), vx: new Float32Array(CAP), vy: new Float32Array(CAP),
    hp: new Float32Array(CAP), max: new Float32Array(CAP), kind: new Uint8Array(CAP), r: new Float32Array(CAP), sp: new Float32Array(CAP), jump: new Float32Array(CAP), hot: new Float32Array(CAP), uid: new Int32Array(CAP), ph: new Float32Array(CAP), jam: new Float32Array(CAP), pack: new Float32Array(CAP), stone: new Float32Array(CAP), flame: new Float32Array(CAP), cold: new Float32Array(CAP),
    solid: new Uint8Array(N), wall: new Float32Array(N), wallMax: new Float32Array(N), wallAge: new Float32Array(N), press: new Float32Array(N),
    wood: WALL.wood, ammo: BOMB.max, reload: 0, bombs: [], hits: [], fires: [], devices: [], chains: new Map(),
    cards: {}, offer: null, level: 0, merit: 0, bar: 0, rerolls: 2, pend: 0, bets: null, bet: null, put: null, betCards: 0,
    who, zeal: 0, fever: 0, fevers: 0, rock: null, roll: null, gob: null, events: [], stats: { kills: 0, best: 0, blasts: 0, walls: 0, broke: 0, leaks: 0, throws: 0, thrown: 0, backs: 0, byBomb: 0, by: {}, src: {} },
  };
  const has = k => s.cards[k] || 0, emit = (type, d) => s.events.push({ type, ...d });
  const flow = new Float32Array(N), fx = new Float32Array(N), fy = new Float32Array(N), busy = new Float32Array(N);
  let gobAt = 1e9, wildAt = 0, dirty = true, uid = 1, chainId = 1, spawnAcc = 0, flowAt = -1; const head = new Int32Array(BW * BH), next = new Int32Array(CAP);

  const near4 = new Float32Array(N);
  function carve() {
    s.solid.fill(0); for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) { const x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL; for (const [a, b, r] of rocks) if ((x - a) ** 2 + (y - b) ** 2 < r * r) s.solid[at(cx, cy)] = 1; }

    // walking right along a rock costs a little, so packs use the middle of a pass too
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) { let q = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = cx + a, y = cy + b; if (x < 0 || x >= GW || y >= 0 && y < GH && s.solid[at(x, y)]) q = Math.max(q, 1 / Math.hypot(a, b)); } near4[at(cx, cy)] = q * 0.5; }
  }
  carve();

  // ---- the way down: distance to the gate over the ground, a wall counting as a long detour ----------
  const heap = new Int32Array(N * 6), key = new Float32Array(N * 6);
  function solve() {
    dirty = false; flowAt = s.t; flow.fill(1e9); busy.fill(0); for (let i = 0; i < s.n; i++) { const c = cellOf(s.x[i], s.y[i]); if (c >= 0) busy[c] += 1; } let size = 0;
    const push = (i, d) => { let k = size++; while (k > 0) { const p = (k - 1) >> 1; if (key[p] <= d) break; heap[k] = heap[p]; key[k] = key[p]; k = p; } heap[k] = i; key[k] = d; };
    const pop = () => { const top = heap[0]; const i = heap[--size], d = key[size]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= size) break; if (c + 1 < size && key[c + 1] < key[c]) c++; if (key[c] >= d) break; heap[k] = heap[c]; key[k] = key[c]; k = c; } heap[k] = i; key[k] = d; return top; };
    const gy = Math.min(GH - 1, Math.floor(GATE / CELL)); for (let cx = 0; cx < GW; cx++) { flow[at(cx, gy)] = Math.abs(cx - GW / 2) * 0.12; push(at(cx, gy), flow[at(cx, gy)]); }
    while (size) {
      const d = key[0], i = pop(); if (d > flow[i] + 1e-4) continue; const cx = i % GW, cy = (i / GW) | 0;
      for (let k = 0; k < 8; k++) {
        const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = at(nx, ny); if (s.solid[j]) continue;
        if (k > 3 && (s.solid[at(cx + DX[k], cy)] || s.solid[at(cx, cy + DY[k])])) continue;
        const nd = d + (k > 3 ? 1.414 : 1) * (1 + near4[j]) + busy[j] * 0.55 + (s.wall[j] > 0 ? WALL.cost * (0.35 + 0.65 * s.wall[j] / s.wallMax[j]) : 0); if (nd < flow[j] - 1e-4) { flow[j] = nd; push(j, nd); }
      }
    }
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
      const i = at(cx, cy); if (s.solid[i]) { let gx = 0, gy2 = 0; for (const [a, b] of rocks) { const X = (cx + 0.5) * CELL - a, Y = (cy + 0.5) * CELL - b, q = Math.hypot(X, Y) || 1; gx += X / q / q; gy2 += Y / q / q; } const q = Math.hypot(gx, gy2) || 1; fx[i] = gx / q; fy[i] = gy2 / q; continue; }
      let best = flow[i], bx = 0, by = 1; for (let k = 0; k < 8; k++) { const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = at(nx, ny); if (flow[j] < best) { best = flow[j]; bx = DX[k]; by = DY[k]; } }
      const q = Math.hypot(bx, by) || 1; fx[i] = bx / q; fy[i] = by / q;
    }
  }

  // ---- bodies --------------------------------------------------------------------------------------
  const grow = () => 1 + NIGHT.hpGrow * (s.watch - 1) + 0.0022 * s.wt + heat * 0.06;
  function spawn(kind, x, y) {
    if (s.n >= CAP) return -1; const K = KINDS[kind], i = s.n++, hp = K.hp * (kind === 'boss' ? 1 + heat * 0.12 : grow());
    s.x[i] = s.px[i] = x; s.y[i] = s.py[i] = y; s.vx[i] = 0; s.vy[i] = K.sp; s.hp[i] = s.max[i] = hp; s.kind[i] = K.id; s.r[i] = K.r; s.sp[i] = K.sp * (0.88 + rand() * 0.24) * (s.bet?.haste || 1) * T.haste;
    s.jump[i] = 0; s.hot[i] = 0; s.jam[i] = 0; s.pack[i] = s.stone[i] = s.flame[i] = s.cold[i] = 0; s.uid[i] = uid++; s.ph[i] = rand() * 6.28; if (kind === 'run' ? !s.ran : kind !== 'yeok') emit('arrive', { kind, x, y }); if (kind === 'run') s.ran = true; if (kind === 'boss') { const was = s.ammo; s.ammo = Math.max(was, Math.min(maxAmmo(), was + BOSS.shells)); if (s.ammo > was) emit('shells', { n: s.ammo - was }); } return i;
  }
  const drop = i => { const j = --s.n; if (i !== j) for (const a of [s.x, s.y, s.px, s.py, s.vx, s.vy, s.hp, s.max, s.kind, s.r, s.sp, s.jump, s.hot, s.uid, s.ph, s.jam, s.pack, s.stone, s.flame, s.cold]) a[i] = a[j]; };
  function pack(kind, count) { const lane = 1.3 + rand() * 7.4, wide = kind === 'yeok' ? (1.6 + count * 0.022) * NIGHT.loose : 1.1; for (let k = 0; k < count; k++) spawn(kind, clamp(lane + (rand() - 0.5) * 2 * wide, 0.3, W - 0.3), -0.4 - rand() * (kind === 'yeok' ? (1.6 + count * 0.03) * NIGHT.loose : 0.9)); }
  function buckets() { head.fill(-1); for (let i = 0; i < s.n; i++) { const b = (clamp(((s.y[i] + 2) / B) | 0, 0, BH - 1)) * BW + clamp((s.x[i] / B) | 0, 0, BW - 1); next[i] = head[b]; head[b] = i; } }
  function near(x, y, r, fn) { const x0 = clamp(((x - r) / B) | 0, 0, BW - 1), x1 = clamp(((x + r) / B) | 0, 0, BW - 1), y0 = clamp(((y + 2 - r) / B) | 0, 0, BH - 1), y1 = clamp(((y + 2 + r) / B) | 0, 0, BH - 1); for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) for (let i = head[by * BW + bx]; i >= 0; i = next[i]) { const dx = s.x[i] - x, dy = s.y[i] - y; if (dx * dx + dy * dy < r * r) fn(i, dx, dy); } }

  // ---- the loose boulder, and the goblin ----------------------------------------------------------------
  function setRock() { s.rock = null; for (let k = 0; k < 80; k++) { const x = 1.2 + rand() * 7.6, y = ROLL.y[0] + rand() * (ROLL.y[1] - ROLL.y[0]), c = cellOf(x, y); if (c < 0 || s.solid[c] || near4[c] < 0.2 || near4[c] > 0.26 || s.wall[c] > 0 || flow[c] > 1e8) continue; s.rock = { x, y }; return; } }
  function dusk() { if (SLIDE.includes(s.watch)) slide(); if (!s.rock) setRock(); gobAt = GOB.from + rand() * (GOB.to - GOB.from); }
  // One rock slides somewhere else in its own band. Kept only if every way in still leads to the gate and no row chokes shut.
  function slide() {
    for (let k = 0; k < 40; k++) {
      const i = Math.floor(rand() * rocks.length), old = rocks[i], x = 1 + rand() * 8, y = clamp(old[1] + (rand() - 0.5) * 3.4, 3.4, 13.2); if (old[2] < 0.7 || Math.abs(x - old[0]) < 2.2) continue; rocks[i] = [x, y, Math.min(old[2], 1.45)]; carve(); let ok = true;
      for (let cy = 12; cy < GH - 12 && ok; cy++) { let open = 0; for (let cx = 0; cx < GW; cx++) if (!s.solid[at(cx, cy)]) open++; if (open < 13) ok = false; } if (ok) { solve(); for (let cx = 0; cx < GW && ok; cx++) if (!s.solid[cx] && flow[cx] > 1e8) ok = false; }
      if (!ok) { rocks[i] = old; carve(); dirty = true; continue; }
      for (let j = 0; j < N; j++) if (s.solid[j]) s.wall[j] = 0; if (s.rock && s.solid[cellOf(s.rock.x, s.rock.y)]) s.rock = null; s.slides = (s.slides || 0) + 1; dirty = true; emit('slide', { x, y, r: rocks[i][2] }); return true;
    }
    return false;
  }
  function rollOff(chain) { const r = s.rock; if (!r) return; s.rock = null; s.roll = { x: r.x, y: r.y, vx: 0, vy: 0, t: 0, rot: 0, chain: s.chains.has(chain) ? chain : open('bomb') }; emit('roll', { x: r.x, y: r.y }); }
  function runRoll(dt) {
    const r = s.roll; if (!r) return; r.t += dt; const c = cellOf(r.x, r.y); let dx = c >= 0 ? fx[c] : 0, dy = c >= 0 ? fy[c] : 1; const sp = ROLL.speed * Math.min(1, 0.25 + r.t * 1.6), k = Math.min(1, dt * 6); r.vx += (dx * sp - r.vx) * k; r.vy += (dy * sp - r.vy) * k; if (r.vy < 0.6) r.vy = 0.6; r.x = clamp(r.x + r.vx * dt, 0.4, W - 0.4); r.y += r.vy * dt; r.rot += dt * sp * 1.3;
    near(r.x, r.y, ROLL.r + 0.3, (i, ax, ay) => { if (Math.hypot(ax, ay) < ROLL.r + s.r[i]) hurt(i, s.kind[i] === 6 ? 160 * dt : ROLL.power * grow() * dt * 8, s.chains.has(r.chain) ? r.chain : 0, 'rock'); }); const ch = s.chains.get(r.chain); if (ch) ch.t = 0;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const j = cellOf(r.x + a * CELL, r.y + b * CELL); if (j >= 0 && s.wall[j] > 0 && Math.hypot(a, b) * CELL < ROLL.r) harm(j, 999, true); }
    if (r.y > GATE - 0.9 || r.t > 7) { emit('rockEnd', { x: r.x, y: r.y }); blast(r.x, r.y, 1.1, 24, s.chains.has(r.chain) ? r.chain : open('bomb'), 0, 0); s.roll = null; }
  }
  function moveGob(i, dt) { const g = s.gob; if (!g) { s.hp[i] = 0; return; } g.t += dt; s.px[i] = s.x[i]; s.py[i] = s.y[i]; s.vx[i] += (g.dir * s.sp[i] - s.vx[i]) * Math.min(1, dt * 5); s.vy[i] += ((g.y + Math.sin(g.t * 2.2) * 1.5 - s.y[i]) * 2 - s.vy[i]) * Math.min(1, dt * 5); s.x[i] += s.vx[i] * dt; s.y[i] += s.vy[i] * dt; if (s.hot[i] > 0) s.hot[i] -= dt; if (g.dir > 0 ? s.x[i] > W + 0.4 : s.x[i] < -0.4) { if (++g.pass >= GOB.passes) { g.gone = true; } else { g.dir *= -1; g.y = clamp(g.y + 1.6, 3, 11); } } }
  // the drum: everything the finger draws for the next seconds comes down as shells, and all of it is one count
  function beat() { if (s.phase !== 'run' || s.fever > 0 || s.zeal < ZEAL.full) return false; s.zeal = 0; s.fevers++; s.fever = ZEAL.time * (has('rush') ? 2 : 1); s.feverChain = open('bomb'); s.lastFree = -1; emit('fever', { time: s.fever }); return true; }

  // ---- force running from body to body -----------------------------------------------------------------
  const cellOf = (x, y) => { const cx = (x / CELL) | 0, cy = (y / CELL) | 0; return cx < 0 || cy < 0 || cx >= GW || cy >= GH || y < 0 ? -1 : at(cx, cy); };
  const onIce = (x, y) => { for (const d of s.devices) if (d.kind === 'ice' && (d.x - x) ** 2 + (d.y - y) ** 2 < CARDS.ice.r ** 2) return true; return false; };
  function hurt(i, dmg, chain, by) { // true when it dies
    if (s.hp[i] <= 0) return false; if (s.kind[i] === 6 && by === 'bomb' && s.hot[i] <= 0) dmg *= BOSS.direct; if (onIce(s.x[i], s.y[i]) || s.cold[i] > 0) dmg *= 2; if (s.kind[i] === 6) { if (s.kneel > 0) dmg *= BOSS.soft; const q = chain && s.chains.get(chain); if (q) q.lord = true; } s.hp[i] -= dmg; s.hot[i] = 0.12; if (s.hp[i] > 0) return false;
    const k = KIND[s.kind[i]]; s.stats.kills++; s.stats.by[by] = (s.stats.by[by] || 0) + 1; emit('die', { x: s.x[i], y: s.y[i], kind: s.kind[i], r: s.r[i], vx: s.vx[i], vy: s.vy[i], by });
    const c = chain && s.chains.get(chain); if (c) { s.stats.src[c.src] = (s.stats.src[c.src] || 0) + 1; c.n += s.kind[i] === 6 ? 40 : s.kind[i] === 3 ? 6 : 1; c.t = 0; c.x += s.x[i]; c.y += s.y[i]; c.m++; } else gain(by === 'arrow' ? 0.5 : 0.8);
    if (k === KINDS.bloat) blast(s.x[i], s.y[i], 1.05, 26, chain || open('bloat'), 0.05, 0);
    if (k === KINDS.boss) { emit('bossdown', { x: s.x[i], y: s.y[i] }); for (let q = 0; q < 6; q++) blast(s.x[i] + Math.cos(q) * q * 0.32, s.y[i] - 0.5 + Math.sin(q) * q * 0.3, 1.5, 60 * grow(), chain || open('boss'), 0.1 + q * 0.09, 0); }
    if (k === KINDS.gob) { s.gob = null; s.pend++; s.zeal = Math.min(ZEAL.full, s.zeal + 30); s.stats.gobs = (s.stats.gobs || 0) + 1; emit('gobdown', { x: s.x[i], y: s.y[i] }); }
    return true;
  }
  const open = src => { const id = chainId++; s.chains.set(id, { n: 0, t: 0, x: 0, y: 0, m: 0, src }); return id; };
  function blast(x, y, r, power, chain, delay = 0, wall = 1) { s.hits.push({ t: s.t + delay, x, y, r, power, chain, wall, area: true, still: s.chains.get(chain)?.src !== 'bomb' }); }
  function boom(h) {
    emit('boom', { x: h.x, y: h.y, r: h.r, chain: h.chain }); const e0 = h.power; near(h.x, h.y, h.r + BIG, (i, dx, dy) => { const d = Math.max(0, Math.hypot(dx, dy) - s.r[i]); if (d < h.r) s.hits.push({ t: s.t + d * 0.03, uid: s.uid[i], i, e: e0 * (1 - 0.35 * d / h.r), chain: h.chain, by: 'bomb', still: h.still }); });
    if (s.rock && !h.still && Math.hypot(s.rock.x - h.x, s.rock.y - h.y) < h.r + 0.55) rollOff(h.chain);
    if (has('wild') && !h.still) near(h.x, h.y, h.r, i => { if (s.flame[i] === 0) s.flame[i] = 2.6; });
    if (has('mine') && !h.still) { const R = h.r + 0.12; let k = 0; for (let j = 0; j < N; j++) if (s.wall[j] > 0) { const x = (j % GW + 0.5) * CELL, y = (((j / GW) | 0) + 0.5) * CELL, d = Math.hypot(x - h.x, y - h.y); if (d < R) { s.wall[j] = 0; dirty = true; if (k++ % 2 === 0) blast(x, y, 0.85, 36 * grow(), h.chain, 0.04 + d * 0.09); emit('break', { x, y, own: true }); } } }
    if (h.wall && BOMB.wall) { const R = h.r * 0.8, c0 = Math.max(0, ((h.x - R) / CELL) | 0), c1 = Math.min(GW - 1, ((h.x + R) / CELL) | 0), r0 = Math.max(0, ((h.y - R) / CELL) | 0), r1 = Math.min(GH - 1, ((h.y + R) / CELL) | 0); for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const j = at(cx, cy); if (s.wall[j] > 0 && ((cx + 0.5) * CELL - h.x) ** 2 + ((cy + 0.5) * CELL - h.y) ** 2 < R * R) harm(j, BOMB.wall * h.wall, true); } }
    for (const d of s.devices) if (d.kind === 'oil' && !d.lit && d.cd <= 0 && Math.hypot(d.x - h.x, d.y - h.y) < h.r + CARDS.oil.r) { d.lit = 5; d.chain = h.chain; emit('ignite', { x: d.x, y: d.y }); }
  }
  // How much of its force a body hands on: next to nothing alone, nearly all of it when it is packed in. Fills `touching`.
  const touching = [];
  function carry(i) { touching.length = 0; const R = s.r[i]; near(s.x[i], s.y[i], R + 0.95, (j, dx, dy) => { if (j !== i && s.hp[j] > 0 && Math.hypot(dx, dy) - R - s.r[j] <= BOMB.touch) touching.push(j); }); return Math.min(0.985, BOMB.hop + 0.03 * has('hop') + BOMB.pack * Math.min(6, touching.length)); }
  function runHits() {
    if (!s.hits.length) return; let guard = 0; const due = s.hits.filter(h => h.t <= s.t), wait = s.hits.filter(h => h.t > s.t); s.hits = wait; due.sort((a, b) => a.t - b.t);
    for (const h of due) {
      if (h.area) { boom(h); continue; } let i = h.i; if (i >= s.n || s.uid[i] !== h.uid) { i = -1; for (let k = 0; k < s.n; k++) if (s.uid[k] === h.uid) { i = k; break; } } if (i < 0 || s.hp[i] <= 0 || guard++ > 4000) continue;
      const dead = hurt(i, h.e, h.chain, h.by), K = s.kind[i]; if (h.still || K === 3 && !dead) continue; const e = h.e * carry(i) * (dead ? 1 : 0.62); if (has('thunder') && touching.length < 3) { const c = s.chains.get(h.chain); if (c && (c.leaps = (c.leaps || 0) + 1) < 26) { let b = -1, bd = 1.9; near(s.x[i], s.y[i], 1.9, (j, dx, dy) => { const d = Math.hypot(dx, dy); if (j !== i && s.hp[j] > 0 && s.hot[j] <= 0 && d < bd && d > 0.4) { bd = d; b = j; } }); if (b >= 0) { s.hot[b] = 0.12; emit('zap', { x: s.x[i], y: s.y[i], x2: s.x[b], y2: s.y[b] }); s.hits.push({ t: s.t + 0.05, uid: s.uid[b], i: b, e: Math.max(e, 20), chain: h.chain, by: h.by }); } } }
      if (e < BOMB.floor) continue;
      for (const j of touching) { const last = s.hot[j]; if (last > 0.09 && s.kind[j] !== 6) continue; s.hot[j] = 0.12; s.hits.push({ t: s.t + BOMB.hopTime, uid: s.uid[j], i: j, e: s.kind[j] === 6 ? Math.min(e, BOSS.body) : e, chain: h.chain, by: h.by }); }
    }
  }
  // What a throw at (x, y) would take right now: the same force, run ahead over the bodies as they stand.
  const seen = new Float32Array(CAP);
  function forecast(x, y, list) {
    x = clamp(x, 0.1, W - 0.1); y = clamp(y, 0.2, GATE - 0.3); const R = BOMB.radius * (1 + 0.25 * has('powder') + 0.3 * has('maw')), P = BOMB.power * (1 + 0.12 * has('powder') + 0.25 * has('maw')); seen.fill(0, 0, s.n); let edge = [], n = 0; const lit = (x, y) =>
    near(x, y, R + BIG, (i, dx, dy) => { const d = Math.max(0, Math.hypot(dx, dy) - s.r[i]); if (d < R) { if (!seen[i]) edge.push(i); seen[i] += P * (1 - 0.35 * d / R); } }); lit(x, y); if (has('twin')) lit(clamp(x + (x < 5 ? 0.75 : -0.75), 0.1, W - 0.1), y - 0.55);
    while (edge.length) { const out = []; for (const i of edge) { const dead = seen[i] >= s.hp[i]; if (dead) { n++; list?.push(i); } if (s.kind[i] === 3 && !dead) continue; const e = seen[i] * carry(i) * (dead ? 1 : 0.62); if (e < BOMB.floor) continue; for (const j of touching) if (!seen[j]) { seen[j] = e; out.push(j); } } edge = out; }
    return n;
  }
  function gain(m) { m *= 1 + 0.25 * has('merit'); s.merit += m; s.bar += m; while (s.level < LEVELS.length ? s.bar >= LEVELS[s.level] : s.bar >= LEVELS.at(-1) * 1.2) { s.bar -= s.level < LEVELS.length ? LEVELS[s.level] : LEVELS.at(-1) * 1.2; s.level++; s.pend += 1 + (PACK.blind && s.level % 2 === 0 ? 1 : 0); } }
  function closeChains() { for (const [id, c] of s.chains) { c.t += STEP; if (c.t < 0.45 || s.fever > 0 && id === s.feverChain) continue; if (c.t < 2.2 && (s.hits.some(h => h.chain === id) || s.bombs.some(b => b.chain === id))) continue; s.chains.delete(id); if (!c.n) continue; if (c.lord && c.n >= BOSS.floor && !(s.kneel > 0) && bossUp()) { s.kneel = BOSS.kneel; s.pound = 0; emit('kneel', { x: c.x / c.m, y: c.y / c.m }); } const back = c.src === 'bomb' && c.n >= backAt() ? 1 : 0; if (back) { s.ammo = Math.min(maxAmmo(), s.ammo + 1); } if (c.src === 'bomb' && id !== s.feverChain && c.n >= ZEAL.from) { const was = s.zeal; s.zeal = Math.min(ZEAL.full, s.zeal + c.n * ZEAL.per * (PACK.zeal || 1)); if (was < ZEAL.full && s.zeal >= ZEAL.full) emit('zeal', {}); } const fever = id === s.feverChain, m = fever ? c.n * ZEAL.merit : meritOf(c.n); gain(m); s.stats.byBomb += c.n; s.stats.blasts++; if (c.src === 'bomb') { s.stats.throws++; s.stats.thrown += c.n; s.stats.backs += back; } if (fever) s.stats.feverBest = Math.max(s.stats.feverBest || 0, c.n); else if (c.n > s.stats.best) s.stats.best = c.n; emit('chain', { n: c.n, x: c.x / c.m, y: c.y / c.m, merit: m, back, fever, best: c.n >= s.stats.best }); } }

  // ---- walls ---------------------------------------------------------------------------------------
  const wallHp = () => WALL.hp * (1 + 0.6 * has('thick')), backAt = () => BOMB.back + T.bar + BOMB.step * (s.watch - 1) - 8 * has('refund'), maxWood = () => WALL.wood + 3 * has('wood'), maxAmmo = () => Math.max(1, BOMB.max + (PACK.ammo || 0) + has('ammo') + T.ammo + (s.bet?.ammo || 0));
  function harm(j, d, own) {
    s.wall[j] -= d; if (s.wall[j] > 0) return; s.wall[j] = 0; dirty = true; s.stats.broke++; const cx = j % GW, cy = (j / GW) | 0, x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL; emit('break', { x, y, own: !!own });
    if (has('trap') && !own) blast(x, y, 0.55 + 0.2 * has('trap'), 14 + 8 * has('trap'), s.trapChain && s.chains.has(s.trapChain) ? s.trapChain : (s.trapChain = open('trap')), 0, 0);
    if (!own) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const nx = cx + a, ny = cy + b; if (nx >= 0 && ny >= 0 && nx < GW && ny < GH) { const k = at(nx, ny); if (s.wall[k] > 0) s.wall[k] = Math.max(0.5, s.wall[k] - s.wallMax[k] * WALL.collapse * (1 - Math.hypot(a, b) / 5)); } }
  }
  // points: [[x, y], …] in units. Costs wood by the cell; stops when the wood does. Returns what was built.
  function buildWall(points) {
    if (s.phase !== 'run' || points.length < 2) return 0; let made = 0, last = null; const cells = [], hp = wallHp();
    for (let k = 1; k < points.length; k++) { const [ax, ay] = points[k - 1], [bx, by] = points[k], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / (CELL * 0.4))); for (let q = 0; q <= n; q++) { const x = ax + (bx - ax) * q / n, y = ay + (by - ay) * q / n; if (y < 0.4 || y > GATE - 0.5) { last = null; continue; } const j = cellOf(x, y); if (j < 0 || j === last) continue; if (last !== null) { const lx = last % GW, ly = (last / GW) | 0, cx = j % GW, cy = (j / GW) | 0; if (lx !== cx && ly !== cy) cells.push(at(cx, ly)); } cells.push(j); last = j; } }
    for (const j of cells) { if (s.solid[j] || s.wall[j] > 0) continue; if (s.wood < CELL) break; s.wood -= CELL; s.wall[j] = s.wallMax[j] = hp; s.wallAge[j] = s.t; made += CELL; emit('stake', { x: (j % GW + 0.5) * CELL, y: (((j / GW) | 0) + 0.5) * CELL, k: made }); }
    if (made) { s.stats.walls++; dirty = true; let total = 0; for (let j = 0; j < N; j++) if (s.wall[j] > 0) total += CELL; const lim = WALL.stand + 4 * has('wood'); while (total > lim) { let old = -1, oa = 1e9; for (let j = 0; j < N; j++) if (s.wall[j] > 0 && s.wallAge[j] < oa) { oa = s.wallAge[j]; old = j; } if (old < 0) break; s.wall[old] = 0; total -= CELL; } }
    return made;
  }
  // The end of a stroke that stops just short of a rock (or the edge) is carried on to it. dir: -1 left, 1 right.
  function snap(x, y, dir) { const c = cellOf(x, y); if (c < 0 || s.phase !== 'run') return 0; const cy = (c / GW) | 0; let cx = c % GW, k = 0; while (k < 4) { cx += dir; k++; if (cx < 0 || cx >= GW || s.solid[at(cx, cy)]) { return k > 1 ? buildWall([[x, y], [x + dir * (k - 1) * CELL, y]]) : 0; } } return 0; }
  function throwBomb(x, y) {
    if (s.phase === 'run' && s.fever > 0) { if (s.t - s.lastFree < ZEAL.gap) return false; s.lastFree = s.t; s.bombs.push({ x: clamp(x, 0.1, W - 0.1), y: clamp(y, 0.2, GATE - 0.3), t: 0, fly: 0.3, fuse: 0.05, chain: s.feverChain, k: ZEAL.radius, p: ZEAL.power }); emit('throw', { x, y, free: true }); return true; }
    if (s.phase !== 'run' || s.ammo < 1) return false; s.ammo--; const c = open('bomb'), slow = has('maw') ? 0.85 : has('pull') ? 0.45 : 0; y = clamp(y, 0.2, GATE - 0.3); x = clamp(x, 0.1, W - 0.1); s.bombs.push({ x, y, t: 0, fly: BOMB.fly, fuse: BOMB.fuse + slow, chain: c }); if (has('twin')) s.bombs.push({ x: clamp(x + (x < 5 ? 0.75 : -0.75), 0.1, W - 0.1), y: y - 0.55, t: -0.22, fly: BOMB.fly, fuse: BOMB.fuse + slow, chain: c }); emit('throw', { x, y }); return true; }

  // ---- a step --------------------------------------------------------------------------------------
  function moveBodies(dt) {
    const gongs = s.devices.filter(d => d.kind === 'gong' && d.on > 0), slick = s.devices.filter(d => d.kind === 'oil'), bells = []; for (let i = 0; i < s.n; i++) if (s.kind[i] === 4) bells.push(i);
    s.press.fill(0); let lord = -1; for (let i = 0; i < s.n; i++) if (s.kind[i] === 6 && s.y[i] > 0.5) lord = i; const post = lord >= 0 && s.y[lord] >= GATE - 0.4; s.lord = lord >= 0; if (s.kneel > 0) s.kneel -= dt;
    for (let i = 0; i < s.n; i++) {
      if (s.kind[i] === 7) { moveGob(i, dt); continue; }
      s.px[i] = s.x[i]; s.py[i] = s.y[i]; if (s.hot[i] > 0) s.hot[i] -= dt; if (s.stone[i] > 0) s.stone[i] -= dt; const K = KIND[s.kind[i]]; let x = s.x[i], y = s.y[i], sp = s.sp[i], dx = 0, dy = 1; const c = cellOf(x, y), off = Math.sin(s.ph[i] * 5) * 0.55, o = y > 0 ? cellOf(x + off, y) : -1;
      if (c >= 0) { dx = fx[c]; dy = fy[c]; if (o >= 0 && s.stone[i] <= 0 && !s.solid[o] && s.wall[o] <= 0) { dx = (dx + fx[o]) * 0.5; dy = (dy + fy[o]) * 0.5; } } dx += Math.sin(s.t * 1.7 + s.ph[i]) * 0.16;
      for (const g of gongs) { const gx = g.x - x, gy = g.y - y, q = Math.hypot(gx, gy); if (q < 3.4 && s.kind[i] !== 6) { dx = gx / (q + 0.01) * Math.min(1, q * 2); dy = gy / (q + 0.01) * Math.min(1, q * 2); sp *= 1.25; } }
      if (lord >= 0 && s.kind[i] !== 6) { const gx = s.x[lord] - x, gy = (post ? GATE - 1.3 : s.y[lord]) - y, q = Math.hypot(gx, gy); if (q < BOSS.call) { const near1 = q < 1.1; dx = near1 ? 0 : gx / q; dy = near1 ? (post ? 0 : 0.3) : gy / q; if (post && y > GATE - 0.7) dy = -1; sp *= near1 ? 0.6 : 1.1; } }
      if (s.kind[i] === 6 && s.kneel > 0) { dx = 0; dy = -1; sp = Math.max(0, s.kneel - BOSS.kneel + 0.7) / 0.7 * BOSS.shove * 2.6 * (y > 2 ? 1 : 0); }
      for (const o of slick) if ((o.x - x) ** 2 + (o.y - y) ** 2 < CARDS.oil.r ** 2) sp *= 0.62;
      if (s.kind[i] === 4 && y > 3.5) sp *= 0.55; if (s.cold[i] > 0) { sp *= 0.12; s.cold[i] -= dt; if (s.cold[i] <= 0) s.cold[i] = -2.4; } else if (s.cold[i] < 0) s.cold[i] = Math.min(0, s.cold[i] + dt);
      const q = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 7); s.vx[i] += (dx / q * sp - s.vx[i]) * k; s.vy[i] += (dy / q * sp - s.vy[i]) * k;
      if (has('pull')) for (const b of s.bombs) if (!b.k && b.t > b.fly) { const gx = b.x - x, gy = b.y - y, d = Math.hypot(gx, gy), R = has('maw') ? 3.7 : 2.3, F = has('maw') ? 17 : 9; if (d < R && d > 0.05 && s.kind[i] !== 6) { s.vx[i] += gx / d * F * dt; s.vy[i] += gy / d * F * dt; } }
    }
    for (const b of bells) near(s.x[b], s.y[b], 1.9, (i, dx, dy) => { if (i === b || s.kind[i] === 6) return; const d = Math.hypot(dx, dy) || 1; s.vx[i] += dx / d * 2.6 * dt; s.vy[i] += dy / d * 2.6 * dt; });
    // Bodies push each other apart, twice; a step that would enter stone or stakes slides along instead, and leans on the stakes.
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 0) for (let i = 0; i < s.n; i++) if (s.kind[i] !== 7) step1(i, s.vx[i] * dt, s.vy[i] * dt, dt);
      buckets(); for (let i = 0; i < s.n; i++) { if (s.kind[i] === 7) continue; const ri = s.r[i], x = s.x[i], y = s.y[i]; let ax = 0, ay = 0, m = 0; near(x, y, ri + (s.kind[i] === 6 ? 0.4 : 0.36), (j, dx, dy) => { if (j === i) return; const d = Math.hypot(dx, dy), o = ri + s.r[j] - d; if (o <= 0) return; const w = s.r[j] / (ri + s.r[j]), u = d > 1e-4 ? 1 / d : 0; ax -= (d > 1e-4 ? dx * u : 0.5 - (s.uid[i] & 1)) * o * w; ay -= (d > 1e-4 ? dy * u : 0.1) * o * w; m++; }); if (pass) s.pack[i] += (m - s.pack[i]) * 0.12; if (m) { const q = Math.hypot(ax, ay), cap = 0.07; const f = 0.55 * (q > cap ? cap / q : 1); step1(i, ax * f, ay * f, 0); } }
    }
  }
  function step1(i, mx, my, dt) {
    let x = s.x[i], y = s.y[i]; const K = KIND[s.kind[i]];
    const free = (a, b) => { if (a < 0.08 || a > W - 0.08) return false; const c = cellOf(a, b); return c < 0 || !s.solid[c] && (s.wall[c] <= 0 || s.jump[i] > 0); };
    const nx = x + mx, ny = y + my; if (s.jump[i] > 0 && dt) { const q = cellOf(x, y); s.jump[i] = Math.max(s.jump[i] - dt, q >= 0 && s.wall[q] > 0 ? 0.05 : 0); }
    if (free(nx, ny)) { s.x[i] = nx; s.y[i] = ny; if (dt) s.jam[i] = Math.max(0, s.jam[i] - dt); return; }
    if (dt) { // leaning
      const j = cellOf(nx, ny); if (j >= 0 && s.wall[j] > 0) { s.jam[i] += dt; if (s.kind[i] === 5) { if (s.jam[i] > 0.7) { s.jump[i] = 0.75; s.jam[i] = 0; emit('leap', { x, y }); } } else { let crowd = 0; near(x, y - 0.35, 0.62, () => crowd++); if (s.cold[i] <= 0) harm(j, (K.push + (s.wt > WATCH_SECONDS + 20 ? (s.wt - WATCH_SECONDS - 20) * 0.6 : 0)) * (1 + crowd * 0.28) * dt * 1.55); if (has('frost') && s.kind[i] !== 6 && s.cold[i] === 0) s.cold[i] = 1.5; if (has('spike')) hurt(i, (2.2 + 2.6 * has('spike')) * dt * grow(), 0, 'spike'); } }
    }
    const c = cellOf(x, y); if (c >= 0 && (s.solid[c] || s.wall[c] > 0 && s.jump[i] <= 0)) { if (s.solid[c]) { s.x[i] = clamp(x + fx[c] * 0.05, 0.1, W - 0.1); s.y[i] = y + fy[c] * 0.05; } else s.y[i] = y - 0.06; return; }
    if (free(nx, y)) s.x[i] = nx; else if (free(x, ny)) s.y[i] = ny;
    if (dt) { const j = cellOf(nx, ny); if (j >= 0 && s.solid[j]) { s.stone[i] = Math.max(0.6, s.stone[i] + dt * 2); if (s.stone[i] > 2.4 && c >= 0) { let b = c; for (let k = 0; k < 4; k++) { const q = cellOf(x + DX[k] * CELL, y + DY[k] * CELL); if (q >= 0 && !s.solid[q] && s.wall[q] <= 0 && flow[q] < flow[b]) b = q; } s.x[i] = (b % GW + 0.5) * CELL; s.y[i] = (((b / GW) | 0) + 0.5) * CELL; s.stone[i] = 0.6; } } }
  }
  // 불바다: a burning body lights the ones it touches, a little weaker each time
  function runWild(dt) {
    const id = s.wildChain && s.chains.has(s.wildChain) ? s.wildChain : 0; let live = id; const spread = s.t >= wildAt; if (spread) wildAt = s.t + 0.13;
    for (let i = 0; i < s.n; i++) { if (s.flame[i] <= 0 || s.hp[i] <= 0) continue; const f = s.flame[i]; s.flame[i] = f - dt; if (s.flame[i] <= 0) s.flame[i] = -9; if (!live) live = s.wildChain = open('fire'); if (spread && f > 1.1) { carry(i); for (const j of touching) if (s.flame[j] === 0) s.flame[j] = f * 0.8; } hurt(i, 5.2 * grow() * dt, live, 'fire'); }
  }
  function runDevices(dt) {
    for (const d of s.devices) {
      d.cd = Math.max(0, d.cd - dt);
      if (d.kind === 'hwacha' && d.cd <= 0) { let best = -1, bv = 5; const all = !!d.aim, from = d.aim || d, reach = all ? 2.2 : 6.5; d.aim = null; for (let k = 0; k < 14 && s.n; k++) { const i = (d.seed = (d.seed * 1103515245 + 12345) >>> 0) % s.n; if (Math.hypot(s.x[i] - from.x, s.y[i] - from.y) > reach || s.y[i] < 0.5) continue; let c = 0; near(s.x[i], s.y[i], 0.8, () => c++); if (c > bv) { bv = c; best = i; } } if (best >= 0) { d.cd = 6.2; const c = open('hwacha'); emit('volley', { x: d.x, y: d.y, tx: s.x[best], ty: s.y[best] }); for (let k = 0; k < (all ? 20 : 9); k++) blast(s.x[best] + (dice() - 0.5) * (all ? 2.4 : 1.7), s.y[best] + (dice() - 0.5) * (all ? 2.4 : 1.7), 0.32, 13 * grow(), c, 0.42 + k * 0.05, 0); } }
      if (d.kind === 'gong') { d.on = Math.max(0, (d.on || 0) - dt); if (d.cd <= 0) { let c = 0; near(d.x, d.y, 3.2, () => c++); if (c > 8) { d.cd = 9.5; d.on = 3; emit('gong', { x: d.x, y: d.y }); if (has('storm')) for (const h of s.devices) if (h.kind === 'hwacha') { h.cd = 1.5; h.aim = d; } } } }
      if (d.kind === 'oil' && d.lit > 0) { d.lit -= dt; near(d.x, d.y, CARDS.oil.r, i => hurt(i, 13 * dt * grow(), s.chains.has(d.chain) ? d.chain : 0, 'fire')); if (d.lit <= 0) { d.lit = 0; d.cd = 7; } }
    }
    for (const f of s.fires) { f.t -= dt; near(f.x, f.y, f.r, i => hurt(i, f.dps * dt, 0, 'fire')); } s.fires = s.fires.filter(f => f.t > 0);
    // The gate's own bowmen take the stragglers, never the mass.
    s.arrow = (s.arrow || 0) - dt; if (s.arrow <= 0) { let best = -1, by = has('militia') ? 1 : GATE - 3.2 - 0.5 * has('archer'); for (let i = 0; i < s.n; i++) if (s.y[i] > by && s.kind[i] < 6) { by = s.y[i]; best = i; } if (best >= 0) { s.arrow = 0.36 / (1 + 0.7 * has('archer') + 1.2 * has('militia')); emit('arrow', { x: s.x[best], y: s.y[best] }); hurt(best, NIGHT.arrow * (1 + 0.35 * has('archer')) * Math.sqrt(grow()), 0, 'arrow'); } }
  }
  function spawnAll(dt) {
    const w = WATCH[s.watch - 1], more = NIGHT.crowd * (1 + heat * 0.03 + (s.bet?.more || 0)), p = s.wt / WATCH_SECONDS, was = s.wt - dt; if (s.wt > WATCH_SECONDS) { if (bossUp()) { spawnAcc += dt * more * w.rate[1] * 0.55; while (spawnAcc >= 1) { spawnAcc--; spawn('yeok', 0.4 + rand() * 9.2, -0.3 - rand() * 0.5); } const q = s.wt - WATCH_SECONDS; if (Math.floor(q / BOSS.surge) !== Math.floor((q - dt) / BOSS.surge)) { emit('surge', { n: BOSS.crowd }); pack('yeok', Math.round(BOSS.crowd * more * 0.6)); } } return; }
    spawnAcc += dt * more * (w.rate[0] + (w.rate[1] - w.rate[0]) * p); const sum = Object.values(w.mix).reduce((a, b) => a + b, 0);
    while (spawnAcc >= 1) { spawnAcc--; let r = rand() * sum, k = 'yeok'; for (const [a, b] of Object.entries(w.mix)) { if ((r -= b) <= 0) { k = a; break; } } spawn(k, 0.4 + rand() * 9.2, -0.3 - rand() * 0.5); }
    for (const [t, c] of w.surge) if (was < t && s.wt >= t) { emit('surge', { n: Math.round(c * more) }); pack('yeok', Math.round(c * more)); }
    for (const [t, k, c] of w.bring) if (was < t && s.wt >= t) pack(k, c);
    if (was < gobAt && s.wt >= gobAt && !s.gob) { const dir = rand() < 0.5 ? 1 : -1, i = spawn('gob', dir > 0 ? -0.3 : W + 0.3, 4 + rand() * 3); if (i >= 0) { s.gob = { dir, y: s.y[i], t: 0, pass: 0, uid: s.uid[i] }; s.sp[i] = KINDS.gob.sp; } }
    if (T.jang && s.watch >= T.jang && s.watch < WATCHES && was < 26 && s.wt >= 26) pack('jang', s.watch > 2 ? 3 : 1);
    if (T.bell && s.watch > 1) for (const [t] of w.surge) if (was < t + 1 && s.wt >= t + 1) pack('bell', 1);
    if (T.boss === s.watch && was < 30 && s.wt >= 30) pack('boss', 1);
    if (s.bet?.jang && was < 8 && s.wt >= 8) pack('jang', s.bet.jang);
  }
  function fall(K) { s.gate = 0; s.phase = 'lost'; s.killer = K.name; for (const c of s.chains.values()) if (c.n) { gain(meritOf(c.n)); if (c !== s.chains.get(s.feverChain)) s.stats.best = Math.max(s.stats.best, c.n); } emit('lost', { kind: K.name }); }
  const bossUp = () => { for (let i = 0; i < s.n; i++) if (s.kind[i] === 6 && s.hp[i] > 0) return true; return false; };
  function step() {
    if (s.phase !== 'run') return; const dt = STEP; s.t += dt; s.wt += dt; if (dirty && s.t - flowAt > 0.09 || s.t - flowAt > 0.5) solve();
    s.wood = Math.min(maxWood(), s.wood + dt * WALL.regen * (1 + 0.4 * has('wood')) * (s.bet?.wood || 1) * T.wood);
    const ma = maxAmmo(); if (s.ammo < ma) { s.reload += dt / (BOMB.reload / (1 + 0.22 * has('ammo')) / (PACK.reload || 1)); if (s.reload >= 1) { s.reload = 0; s.ammo++; emit('loaded', {}); } } else s.reload = 0;
    spawnAll(dt); moveBodies(dt);
    for (const b of s.bombs) { b.t += dt; if (b.t >= b.fly + b.fuse) { b.done = true; blast(b.x, b.y, BOMB.radius * (1 + 0.25 * has('powder') + 0.3 * has('maw')) * (b.k || 1), BOMB.power * (1 + 0.12 * has('powder') + 0.25 * has('maw')) * (b.p || 1), s.chains.has(b.chain) ? b.chain : open('bomb')); if (has('burn') && !b.k) s.fires.push({ x: b.x, y: b.y, r: 1.05 * (1 + 0.15 * has('powder')), t: 4, dps: (4 + 4 * has('burn')) * grow() }); } } s.bombs = s.bombs.filter(b => !b.done);
    runRoll(dt); if (has('wild')) runWild(dt); if (s.fever > 0) { s.fever -= dt; if (s.fever <= 0) { s.fever = 0; emit('feverEnd', {}); } } runHits(); runDevices(dt); closeChains();
    for (let i = s.n - 1; i >= 0; i--) { if (s.hp[i] <= 0) { drop(i); continue; } if (s.kind[i] === 7) { if (s.gob?.gone) { s.gob = null; emit('gobgone', { x: s.x[i], y: s.y[i] }); drop(i); } continue; } if (s.kind[i] === 6 && s.y[i] >= GATE - 0.35 && !(s.kneel > 0)) { s.y[i] = GATE - 0.35; s.vy[i] = 0; s.pound = (s.pound || 0) + dt; if (s.pound >= BOSS.beat) { s.pound = 0; s.gate -= BOSS.blow; emit('bite', { x: s.x[i], n: 30, kind: 6 }); if (s.gate <= 0) { fall(KINDS.boss); return; } } continue; }
      if (s.y[i] >= GATE) { const K = KIND[s.kind[i]]; s.gate -= K.bite; s.stats.leaks++; emit('bite', { x: s.x[i], n: K.bite, kind: s.kind[i] }); drop(i); if (s.gate <= 0) { fall(K); return; } } }
    buckets();
    if (s.wt > WATCH_SECONDS && s.watch >= WATCHES && !s.fever && !s.roll && !bossUp()) { if (!s.chains.size) { s.phase = 'dawn'; emit('dawn', {}); } return; }
    if (s.wt > WATCH_SECONDS && s.watch < WATCHES && (s.n === 0 || s.n < 14 && !bossUp() && !s.gob && !s.roll && !s.fever && s.wt > WATCH_SECONDS + 2)) { if (!s.chains.size) { s.phase = 'bet'; s.bets = betOffer(); emit('watchEnd', { watch: s.watch }); return; } }
    if (s.pend > 0 && !s.chains.size && !s.fever && !s.roll && s.phase === 'run') { s.phase = 'card'; roll(); emit('card', {}); }
  }

  // ---- choices -------------------------------------------------------------------------------------
  function roll() {
    const pool = Object.entries(CARDS).filter(([k, c]) => has(k) < c.max && (k !== 'mend' || s.gate < s.gateMax * 0.75) && (!c.of || c.of.every(has))).map(([k]) => ({ k, w: k === 'mend' ? 2.2 : k === 'merit' ? 0.7 : has(k) ? 1.35 : PAIR[k] && has(PAIR[k][0]) && !has(PAIR[k][1]) ? 2.4 : 1 })); const out = [], ready = pool.findIndex(p => CARDS[p.k].of); if (ready >= 0) { out.push(pool[ready].k); for (let i = pool.length - 1; i >= 0; i--) if (CARDS[pool[i].k].of) pool.splice(i, 1); }
    while (out.length < 3 && pool.length) { let r = draw() * pool.reduce((a, p) => a + p.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++; out.push(pool.splice(i, 1)[0].k); } s.offer = out;
  }
  function pick(i) {
    const k = s.phase === 'card' && s.offer?.[i]; if (!k) return false; s.cards[k] = has(k) + 1; s.offer = null; emit('pick', { k }); if (k === 'mend') s.gate = Math.min(s.gateMax, s.gate + 35); if (k === 'ammo') s.ammo++; if (k === 'wood') s.wood = maxWood();
    if (CARDS[k].put) { s.phase = 'put'; s.put = k; return true; } done(); return true;
  }
  const canPut = (x, y) => { const c = cellOf(x, y); return c >= 0 && !s.solid[c] && y > 0.8 && y < GATE - 0.6; };
  function put(x, y) { if (s.phase !== 'put' || !canPut(x, y)) return false; s.devices.push({ kind: s.put, x, y, cd: 1, lit: 0, on: 0, seed: (seed * 7 + s.devices.length * 131) >>> 0 }); emit('put', { k: s.put, x, y }); s.put = null; done(); return true; }
  function done() { s.pend--; if (s.pend > 0) { s.phase = 'card'; roll(); } else { s.pend = 0; s.phase = 'run'; } }
  function reroll() { if (s.phase !== 'card' || s.rerolls < 1) return false; s.rerolls--; roll(); return true; }
  function betOffer() { const ks = Object.keys(BETS); const a = ks.splice(Math.floor(draw() * ks.length), 1)[0], b = ks.splice(Math.floor(draw() * ks.length), 1)[0]; return [a, b]; }
  function bet(k) { if (s.phase !== 'bet') return false; const b = k ? BETS[k] : null; if (k && !s.bets.includes(k)) return false; s.bet = b; s.bets = null; s.watch++; s.wt = 0; spawnAcc = 0; s.phase = 'run'; dusk(); if (b?.mend) s.gate = Math.min(s.gateMax, s.gate + b.mend); if (b?.card) s.pend += b.card; s.ammo = Math.min(s.ammo, maxAmmo()); emit('watch', { watch: s.watch }); if (s.pend > 0) { s.phase = 'card'; roll(); } return true; }

  const refresh = () => { buckets(); solve(); };
  for (const k of PACK.cards || []) s.cards[k] = 1; if (PACK.put) { s.cards[PACK.put] = 1; s.put = PACK.put; s.phase = 'put'; s.pend = 1; } s.ammo = maxAmmo(); s.wood = Math.min(s.wood, maxWood());
  refresh(); dusk(); emit('watch', { watch: 1 });
  return { state: s, step, buildWall, throwBomb, pick, put, canPut, reroll, bet, refresh, maxWood, maxAmmo, backAt, beat, setRock, slide, snap, bossUp, spawn, cellOf, near, forecast, flow, has, drain() { const e = s.events; s.events = []; return e; } };
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
