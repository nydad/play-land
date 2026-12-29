import { Race } from '../src/race.js';
import { sweep, RIM } from '../src/obstacles.js';
import { STEP } from '../src/recording.js';
import { elevation } from '../src/rooftops.js';
import { COURSE, clamp, rng } from '../src/course.js';
import { drive } from './drive.mjs';
// Exercise normal lines, daily variants and intentionally bad steering.
// Run outside the unit suite. The arguments select trials per map and the
// half-open course ID interval so the 360 starts can run in parallel.
const [n = 30, start = 0, end = COURSE.length] = process.argv.slice(2).map(Number);
if (![n, start, end].every(Number.isInteger) || n < 1 || end > COURSE.length || start < 0 || start >= end)
  throw Error('usage: node tests/endurance.mjs [starts] [firstCourse] [endExclusive]');
const aggregation = {},
  worst = {},
  totals = {};
const pb = () => ({ ticks: 0, done: 0, stalls: 0, hits: 0, falls: 0, transfers: 0, boost: 0, v: 0, jump: 0, peak: 0 });
let currentCase, currentT, topAxis;
const r3 = (x) => +x.toFixed(4);
const pose = (p) => [
  p.s,
  p.x,
  p.v,
  p.vx,
  p.deck,
  p.y,
  p.onRamp,
  p.air,
  p.vy,
  p.stun,
  p.slideAt,
  p.slideDir,
  p.hazard,
  p.hit,
  p.dropped ? 1 : 0,
];
function log(kind, r, p, old, measure, memo = '') {
  const id = r.id,
    key = kind + (p.id ? '-ai' : '-me');
  totals[key] = (totals[key] || 0) + 1;

  if (!worst[key] || worst[key].measure < measure) {
    worst[key] = {
      id,
      N: currentCase,
      tick: currentT,
      axis: r3(topAxis),
      rider: p.id,
      measure: r3(measure),
      old: old.map(r3),
      pose: pose(p).map(r3),
      memo,
    };
  }
  if (!aggregation[id][kind]) aggregation[id][kind] = 0;
  aggregation[id][kind]++;
}
function sim(id, N) {
  const daily = N % 5 === 4 ? 20800 + N : 0,
    seed = 83 * N;
  const r = new Race(id, seed, false, daily),
    c = r.course,
    p = r.me;
  const rand = rng(0x13243 + N * 343 + id * 53),
    direction = N % 6 === 0 ? 0 : N % 6 === 1 ? -1 : N % 6 === 2 ? 1 : rand() * 2 - 1;
  const og = r.riders.map(() => Array(15).fill(0)),
    stall = new Uint16Array(6),
    ag = aggregation[id],
    f = r.riders;
  r.release(1, direction);
  const mode = N % 10;
  let axis = 0,
    next = 0;
  for (let tick = 0; tick < 120 * 190 && !r.done; tick++) {
    currentT = tick;
    if (mode === 0) axis = 0;
    else if (mode === 1) axis = Math.sign(Math.cos(r.time * 0.335));
    else if (mode === 2) axis = Math.sin(r.time * (2 + N * 0.08));
    else if (mode === 3 || mode === 4) {
      if (tick >= next) {
        axis = mode === 3 ? Math.sign(0.5 - rand()) : 2 * rand() - 1;
        next = tick + Math.floor(15 + rand() * 150);
      }
    } else if (mode === 5) {
      const roof = c.roof(p.s + 6);
      axis = clamp(
        (roof
          ? (N % 3 === 2 ? roof.hi : roof.lo) + (N % 3 === 2 ? 1.15 : -1.15) * Math.cos(r.time * 4.3)
          : 6 * Math.sin(r.time * 1.62)) - p.x,
        -1,
        1,
      );
    } else if (mode === 6) {
      const o = c.obstacles.find((b) => b.s > p.s - 1);
      axis = o ? clamp((o.x - p.x) * 0.7, -1, 1) : 0;
    } else if (mode === 7) {
      const o = c.ramps.find((b) => b.s > p.s - 2);
      axis = o ? clamp((o.x + o.width * 0.53 * Math.cos(r.time * 7.78) - p.x) * 0.67, -1, 1) : 0;
    } else axis = drive(r, 3, N % 2 === 0);
    if (tick && [1, 2, 4, 6, 7].includes(mode) && rand() < 0.09 && !p.boost && r.charge > (N % 4 === 0 ? 0.995 : 0.39))
      r.inputBoost();
    if (tick && [1, 2, 3, 4, 5, 7].includes(mode) && rand() < [0.003, 0.018, 0.037, 0.093][N % 4]) r.inputJump();
    topAxis = axis;
    for (let j = 0; j < 6; j++) {
      const b = f[j],
        o = og[j];
      o[0] = b.s;
      o[1] = b.x;
      o[2] = b.v;
      o[3] = b.vx;
      o[4] = b.deck;
      o[5] = b.y;
      o[6] = b.onRamp;
      o[7] = b.air;
      o[8] = b.vy;
      o[9] = b.stun;
      o[10] = b.slideAt;
      o[11] = b.slideDir;
      o[12] = b.hazard;
      o[13] = b.hit;
      o[14] = b.dropped ? 1 : 0;
    }
    r.step(STEP, axis);
    r.messages.length = 0;
    ag.ticks++;
    for (let j = 0; j < 6; j++) {
      const b = f[j],
        old = og[j];
      if (Number.isFinite(b.finish)) continue;
      const ds = b.s - old[0],
        dx = Math.abs(b.x - old[1]),
        h = b.y + b.deck + b.onRamp,
        oldH = old[4] + old[5] + old[6],
        dh = h - oldH;
      if (!Number.isFinite(dx + ds + h + b.v + b.vx)) throw Error('NaN at ' + [id, N, tick, j]);
      if (ds < 0) log('back', r, b, old, -ds);
      if (ds > 75 * STEP + 0.0001) log('forward', r, b, old, ds);
      if (dx > 0.45) log('warpX', r, b, old, dx);
      if (Math.abs(dh) > 0.46) log('warpY', r, b, old, Math.abs(dh), { dy: dh });
      const extent = Math.abs(b.x) - c.width(b.s) + 0.71;
      if (extent > 0.03) log('wall', r, b, old, extent);
      if (ds < 0.001) stall[j]++;
      else {
        ag.stalls = Math.max(ag.stalls, stall[j]);
        stall[j] = 0;
      }
      if (stall[j] > 120) log('stall', r, b, old, stall[j]);
      const roof = c.roof(b.s);
      if (roof) {
        const H = elevation(roof, b.s),
          X = Math.min(b.x - roof.lo, roof.hi - b.x);
        if (H > h + 0.365 && X > 0) log('insideRoof', r, b, old, H - h, { roof: roof.idx, H, X });

        if (b.deck > 1 && X < -0.04 && !b.air) log('floatingDeck', r, b, old, -X, { roof: roof.idx, H, X });
      }
      const ramp = c.ramp(b.s, b.x);
      if (ramp > 0) {
        const under = c.deck(b.s, b.x) + ramp - h;
        if (under > 0.025) log('underRamp', r, b, old, under, { ramp });
      }
      for (let k = b.hazard; k < c.obstacles.length; k++) {
        const o = c.obstacles[k],
          z = b.s - o.s;
        if (z < -4) break;
        if (z > 4 || Math.abs(b.x - o.x) > o.radius + 1.2) continue;
        const y = h - c.deck(o.s, o.x);
        if (y >= -0.67 && sweep(o, b.x - o.x, z, 0, 0, y) === 0)
          log('obstacle', r, b, old, Math.max(0, RIM + o.depth - Math.abs(z)), { k, s: o.s, x: o.x, w: o.width });
      }
      for (let k = j + 1; k < 6; k++) {
        const a = f[k],
          dz = a.s - b.s;
        if (Math.abs(dz) > 1.4 || Number.isFinite(a.finish)) continue;
        const q = a.x - b.x,
          d2 = q * q + dz * dz;
        if (d2 < 1.16 * 1.16 && Math.abs(a.deck + a.y + a.onRamp - h) < 0.43)
          log('sled', r, b, old, 2 * RIM - Math.sqrt(d2), { k, ds: dz, dx: q });
      }
    }
  }
  ag.done += Number(r.done);
  ag.hits += r.stats.hits;
  ag.falls += r.stats.drops;
  ag.transfers += r.stats.roofs;
  ag.boost += r.stats.boosts;
  ag.jump += r.stats.jumps;
  ag.v = Math.max(ag.v, r.stats.maxSpeed);
  ag.peak = Math.max(ag.peak, Math.round(r.time));
}
for (let id = start; id < end; id++) {
  aggregation[id] = pb();
  for (let N = 0; N < n; N++) {
    currentCase = N;
    sim(id, N);
  }
  console.log(id, JSON.stringify(aggregation[id]));
  if (aggregation[id].done !== n) throw Error('Incomplete races on ' + COURSE[id].name);
}
const stats = Object.values(aggregation);
console.log(
  'Completed',
  stats.reduce((acc, a) => acc + a.done, 0),
  'races in',
  stats.reduce((acc, a) => acc + a.ticks, 0),
  'steps',
);
if (Object.keys(totals).length) {
  console.error(JSON.stringify({ totals, worst }, null, 2));
  process.exitCode = 1;
}
