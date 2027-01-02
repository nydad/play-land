// 6.0.0 판자 든 들쥐 떼: a file two abreast, each under a board taller than itself; push the last one and the whole file goes over (data/v6/wild/plank.js; ANIMALS.md section 2).
// Row (s.wild.plank): { id (the horde's), pathId, n (how many still have a board), of, chain (bodies over in the running chain, 0: none), dir 1|-1, best, d, x, z, yaw (the first
//   one), out (everybody has left the burrow), ready (out of the dust and closed up: a push at the back would run down most of the file), back: { d, x, z, yaw } (the last one) }. trick: 'plank' (behind its board), 'under' (pushed from in front: it lies under its board),
// 'brace' (up again, braced against that), 'bare' (pushed from behind: its board is gone, it lies there), null. Events: plankPush { id, dir, by: 'hero'|'log'|'ball', x, z },
// plankFall { id, body, k, dir, felled, x, z, yaw } one a body, plankEnd { id, n, dir, felled, x, z }, plankBrace { id, x, z } (he ran against a braced front: nothing).
import { DT } from '../../data/constants.js';
import { dist2, sampleRoute } from '../world.js';
import { T, blow, down, pays } from './common.js';
import { own, rows, rule } from './index.js';

const files = c => Object.values(own(c, 'plank'));
const up = e => e.hp > 0 && !e.stunned && !e.frozen && !e.dusty;
const AT = {};
// The chain begins at body e. dir: 1 down the road (from behind), -1 up it.
function begin(c, g, e, dir, by) {
  g.fall = { dir, at: e.d, next: c.tick, n: 0, felled: 0, x: e.x, z: e.z };
  g.row.chain = 0; g.row.dir = dir;
  // (From in front it works once: then the whole file knows him, whoever of them went down.)
  if (dir < 0) g.brace = c.tick + T(rule(c, 'plank').down + rule(c, 'plank').brace);
  c.emit('plankPush', { id: g.row.id, dir, by, x: e.x, z: e.z });
}
// A ball that rolls into a board starts the chain the way it rolls (ball.js): a braced front is no match for it.
export function ballPush(c, e, dir) {
  const g = c.mob.get(e)?.w?.g;
  if (g && !g.fall && up(e) && (e.trick === 'plank' || e.trick === 'brace')) begin(c, g, e, dir, 'ball');
}
// He runs into one: which way does it go over? From behind is from behind: along the road, not across it. From in front only the head of the file goes over: whoever runs back along
// it to get behind them brushes past their boards and nothing more.
function pushed(c, g, list) {
  const P = rule(c, 'plank').push, h = c.s.hero;
  if (h.speed < P.v) return;
  for (const e of list) {
    if (!up(e) || dist2(e, h) > P.r ** 2) continue;
    const way = Math.sin(h.yaw) * Math.sin(e.yaw) + Math.cos(h.yaw) * Math.cos(e.yaw), dir = way >= P.behind ? 1 : way <= -P.behind && g.row.d - e.d <= P.head ? -1 : 0;
    if (!dir) continue;
    if (dir > 0 || Math.max(g.brace, c.mob.get(e).w.brace) <= c.tick) { begin(c, g, e, dir, 'hero'); return; }
    if (c.tick - g.told > 30) { g.told = c.tick; c.emit('plankBrace', { id: g.row.id, x: e.x, z: e.z }); }
  }
}
// Is the file closed up, and its last one on his feet? `list` stands by metres, the first one first: how many would go over if he were pushed now.
function readyNow(c, g, list) {
  const R = rule(c, 'plank');
  if (!g.row.out || !up(list.at(-1)) || list.some(e => e.dusty)) return false;
  let n = 1;
  while (n < list.length && list[list.length - n - 1].d - list[list.length - n].d <= R.next) n++;
  return n >= R.ready * list.length;
}
// The next one within reach goes over, and the next, faster and faster, until there is a gap. (Its own way only: `-0.12` is the other one of the pair.)
function topple(c, g, list) {
  const R = rule(c, 'plank'), f = g.fall, row = g.row;
  while (f.next <= c.tick) {
    let e = null, near = Infinity;
    for (const o of list) {
      const q = (o.d - f.at) * f.dir;
      if (o.hp > 0 && c.mob.get(o).w.fell !== f && q >= -0.12 && q < near) { near = q; e = o; }
    }
    if (!e || near > R.next) {
      row.best = Math.max(row.best, f.n); row.chain = 0; g.fall = null;
      c.emit('plankEnd', { id: row.id, n: f.n, dir: f.dir, felled: f.felled, x: f.x, z: f.z });
      return;
    }
    const m = c.mob.get(e), w = m.w;
    w.fell = f; f.at = e.d; f.x = e.x; f.z = e.z; row.chain = ++f.n;
    f.next += Math.max(1, T(Math.max(R.step.least, R.step.first - R.step.less * f.n)));
    if (f.dir > 0) {
      // His board goes, he lies on it, and everybody behind him has hit him in the back.
      w.bare = true; w.firm = false; w.open = c.tick + T(R.down); e.trick = 'bare';
      pays(c, m, R.down);
      blow(c, e, Math.min(R.chain.most, R.chain.base + R.chain.more * f.n) / R.open2, e.x - Math.sin(e.yaw), e.z - Math.cos(e.yaw));
      if (e.hp > 0) down(c, e, m, R.down); else f.felled++;
    } else { e.trick = 'under'; down(c, e, m, R.down); }
    c.emit('plankFall', { id: row.id, body: e.id, k: f.n, dir: f.dir, felled: e.hp <= 0, x: e.x, z: e.z, yaw: e.yaw });
  }
}
export const plank = {
  join(c, e, m, h) {
    let g = own(c, 'plank')[h.id];
    if (!g) {
      const row = { id: h.id, pathId: h.pathId, n: 0, of: h.count, chain: 0, dir: 0, best: 0, d: 0, x: e.x, z: e.z, yaw: e.yaw, out: false, ready: false, back: { d: 0, x: e.x, z: e.z, yaw: e.yaw } };
      rows(c, 'plank').push(row);
      g = own(c, 'plank')[h.id] = { row, h, route: m.route, list: [], d: 0, pace: 1.4, fall: null, brace: 0, told: -99 };
    }
    // (firm: shoulder to shoulder, no shove takes one of them out of the file. enemies.js m.firm)
    m.w = { g, rank: g.list.push(e) - 1, firm: true, bare: false, brace: 0, open: 0, fell: null };
    e.trick = 'plank';
  },
  tick(c) {
    for (const g of files(c)) {
      const row = g.row, live = c.s.wild.plank;
      g.list = g.list.filter(e => e.hp > 0);
      for (const e of g.list) {
        const w = c.mob.get(e).w;
        if (e.trick === 'bare' && !e.stunned) e.trick = null;
        else if (e.trick === 'under' && !e.stunned) { e.trick = 'brace'; w.brace = c.tick + T(rule(c, 'plank').brace); }
        else if (e.trick === 'brace' && c.tick >= w.brace) e.trick = 'plank';
      }
      const list = g.list.filter(e => !c.mob.get(e).w.bare);
      row.n = list.length; row.out = g.h.spawned >= g.h.count;
      if (!list.length) {
        if (g.fall) topple(c, g, list);
        // (Nobody has a board any more: no file to push.)
        if (row.out && live.includes(row)) live.splice(live.indexOf(row), 1);
        continue;
      }
      // Who walks where, four times a second: by pairs, from the front.
      if (c.tick % 15 === 0) { list.sort((a, b) => b.d - a.d || a.id - b.id); list.forEach((e, i) => { c.mob.get(e).w.rank = i; }); row.ready = readyNow(c, g, list); }
      let front = list[0], last = list[0];
      for (const e of list) { if (e.d > front.d) front = e; if (e.d < last.d) last = e; }
      row.d = front.d; row.x = front.x; row.z = front.z; row.yaw = front.yaw;
      Object.assign(row.back, { d: last.d, x: last.x, z: last.z, yaw: last.yaw });
      // The head of the file goes at its own pace; the others keep their distance behind it, and nobody is left behind: it waits for them.
      const late = row.out && g.d - rule(c, 'plank').gap * (c.mob.get(last).w.rank >> 1) - last.d > rule(c, 'plank').wait;
      g.d = late ? Math.max(g.d, front.d) : up(front) && c.mob.get(front).held !== 1 ? Math.min(front.d + 0.4, Math.max(g.d, front.d) + DT * g.pace * rule(c, 'plank').pace) : front.d;
      if (g.fall) topple(c, g, list); else pushed(c, g, list);
    }
  },
  pace(c, e, m, route, n) {
    const { g, rank, bare } = m.w;
    if (e.dusty || bare || m.holdRun > c.tick) return n;
    g.pace = n;
    return Math.max(0, Math.min(n * 1.8, (g.d - rule(c, 'plank').gap * (rank >> 1) - e.d) / DT));
  },
  // Two abreast. (From the road's middle: one that lies is not put on its road again this tick.)
  place(c, e, m) {
    if (e.dusty || m.w.bare) return;
    const o = sampleRoute(m.route, e.d, AT), side = (m.w.rank % 2 ? 1 : -1) * rule(c, 'plank').side;
    e.x = o.x + side * Math.cos(o.yaw); e.z = o.z - side * Math.sin(o.yaw);
  },
  take(c, e, m, p) {
    const w = m.w, R = rule(c, 'plank');
    if (w.open > c.tick) return R.open2;
    if (w.bare || e.dusty || p.by === 'dot' || p.by === 'fire') return 1;
    if (e.trick === 'under') return R.guard;
    const t = c.towerById.get(p.owner) ?? (p.owner === 'hero' ? c.s.hero : null);
    if (!t) return 1;
    const dx = t.x - e.x, dz = t.z - e.z;
    return (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / (Math.hypot(dx, dz) || 1) > R.front ? R.guard : 1;
  },
  log(c, log) {
    for (const g of files(c)) if (!g.fall) {
      const e = g.list.find(e => up(e) && !c.mob.get(e).w.bare && dist2(e, log) < 1.44);
      if (e) begin(c, g, e, log.dir, 'log');
    }
  },
};
