// 6.0.0 흙먼지 떼 (data/v6/dust.js DUST; owner: THREAT; docs/V6.md sections 12 and 13). The valley before a horde, the ball it runs in, and its weight.
// Every call is made only in a flagged run (c.v6), reads c.v6.dust (null: the neutral answer) and never draws from c.rng. Nothing here is saved.
// A dusty body: e.hidden is true and e.dusty says which ball of its horde it is in (1 the first; false once it is out, absent on everybody else). `hidden` keeps every aim, card and awakening off it; `dusty` names the exceptions.
// What a horde keeps while it runs (gone with the wave): c.dust (live: how many balls have not burst), its id -> { size (bodies a ball), balls: [{ at (metres its head has run), tick, n (bodies out
// so far), bodies, open }] }. A body knows its ball (m.dustBall, its number m.ballK) and its place behind the ball's head (m.inBall, metres).
import { DT } from '../data/constants.js';
import { ENEMIES, platedWeight } from '../data/enemies.js';
import { enemyHp } from './enemies.js';
import { groupCount, firstGlobal } from './waves.js';
import { dist2 } from './world.js';
import { wildOn } from '../data/v6/wild/index.js';

const at = (list, stage) => list[Math.min(list.length, Math.max(1, stage)) - 1];
const small = (w, type) => w.kinds.includes(type);

// waves.js scheduledGroups: the slots of the wave's own groups, before the crowns are laid on them. The forecast, the damage price and the live spawner all read
// this one list. The weight sets `hpScale` of the horde's slots; the hush moves whoever would leave a burrow in the seconds before a horde behind the
// last horde of the wave, in the same order and as far apart as before (nobody is lost). `local` is the wave's place in its stage (0..5).
export function dustSchedule(c, groups, schedule, local, mod = null, lane = null) {
  const rule = c.v6.dust, rows = groups.filter(g => g.horde);
  if (!rule || !rows.length) return;
  weigh(c, rule.weight, groups, schedule, rows, firstGlobal(c) + local, mod, lane);
  const end = Math.max(...rows.map(g => g.delay + g.count * g.interval));
  for (const g of [...rows].sort((a, b) => a.delay - b.delay)) for (const slot of schedule) {
    if (slot.horde || ENEMIES[slot.enemy].boss || slot.at < g.delay - rule.hush || slot.at >= g.delay) continue;
    slot.at = end + (slot.at - (g.delay - rule.hush));
  }
}
// The health of everything ordinary in a wave.
function ordinary(c, groups, index, mod, lane) {
  let wave = 0;
  for (const g of groups) if (!g.horde && !g.visitor && ENEMIES[g.enemy] && !ENEMIES[g.enemy].boss)
    wave += platedWeight(g, groupCount(c, g, mod, c.s.chapter, lane)) * enemyHp(c, g.enemy, g.path, index, g.elite, mod, g.hpScale);
  return wave;
}
// finale.js: how many times its own health each of `count` bodies called out in the middle of wave `index` has, so that all of them are `share` of it.
export const crowdScale = (c, groups, index, type, path, count, share) => {
  const mod = c.waveById.get(index)?.mod ?? null;
  return Math.max(1, share * ordinary(c, groups, index, mod, c.s.wave.surge) / (count * enemyHp(c, type, path, index, false, mod, 1)));
};
function weigh(c, w, groups, schedule, rows, index, mod, lane) {
  const stage = c.s.chapter;
  // wild: a horde with a trick of its own weighs what its group says (`share`), from the first stage on: its trick is the danger, so it has to live to show it.
  const own = rows.filter(g => g.share > 0);
  if (!w || (stage < w.from && !own.length)) return;
  const wave = ordinary(c, groups, index, mod, lane);
  if (!(wave > 0)) return;
  const heavy = rows.filter(g => !small(w, g.enemy)).length;
  for (const g of rows) {
    const little = small(w, g.enemy);
    if (stage < w.from && !(g.share > 0)) continue;
    const share = g.share > 0 ? g.share : at(little ? w.small : w.big, stage) / (little ? 1 : heavy);
    const want = share * wave / (g.count * enemyHp(c, g.enemy, g.path, index, false, mod, 1)), scale = little ? Math.max(g.hpScale ?? 1, want) : want || (g.hpScale ?? 1);
    const gi = groups.indexOf(g);
    for (const slot of schedule) if (slot.g === gi) slot.hpScale = scale;
  }
}
const ballsOf = (rule, n) => Math.max(1, Math.round(n / rule.ball)), sizeOf = (rule, n) => Math.ceil(n / ballsOf(rule, n));
// Where ball k of a horde opens, metres of its road: the share of the road (data until), each ball a step before the one ahead of it.
// wild: a horde with a trick shows it early: the dust of all its balls falls `open` metres from the burrow (data/v6/wild).
const opensAt = (c, route, k, open) => open > 0 ? open * route.length : Math.max(0, at(c.v6.dust.until, c.s.chapter) * route.length - k * c.v6.dust.step);
const trickOpen = (c, trick) => trick && wildOn(c.v6, trick) ? c.v6.wild[trick].open : 0;
// damage-forecast.js: the metres of this road a file of group g walks before anything can hurt it.
export const dustFrom = (c, g, route) => {
  const rule = c.v6.dust;
  return rule && rule.kinds.includes(g.enemy) ? opensAt(c, route, (ballsOf(rule, g.count) - 1) / 2, trickOpen(c, g.trick)) : 0;
};
// horde.js hordeSpawned, each body of a horde as it leaves the burrow (c.mob.get(e).horde is set). Sets e.mass, and e.hidden and e.dusty on a dusty one.
// true: it runs in dust, and the horde's `hordeStart` says dust: true.
export function dustSpawn(c, e) {
  const rule = c.v6.dust;
  if (!rule) return false;
  e.mass = true;
  if (!rule.kinds.includes(e.type)) return false;
  const m = c.mob.get(e), h = m.horde, all = c.dust ??= Object.assign(new Map(), { live: 0 });
  let own = all.get(h.id);
  if (!own) all.set(h.id, own = { size: h.trick && wildOn(c.v6, h.trick) && c.v6.wild[h.trick].oneBall ? h.count : sizeOf(rule, h.count), balls: [] });
  let ball = own.balls.at(-1);
  if (!ball || ball.n >= own.size) { all.live++; own.balls.push(ball = { at: 0, tick: c.tick, n: 0, bodies: [], open: false }); }
  // Its place behind the head, metres: the first one out of a ball runs at its front.
  m.dustBall = ball; m.ballK = own.balls.length - 1; m.inBall = rule.each * ball.n++;
  // Its ball has burst already (somebody put a pot at the burrow's mouth): it comes out bare.
  if (ball.open) return true;
  ball.bodies.push(e);
  e.hidden = true; e.dusty = m.ballK + 1;   // (which ball, from 1: the view draws one cloud a ball)
  return true;
}
// enemies.js moveEnemies: the pace of body e for this tick, after every rule but the slows. Also where the road, the water and a puddle of honey settle it.
export function dustPace(c, e, m, route, nominal) {
  if (!e.dusty) return nominal;
  const rule = c.v6.dust, h = m.horde, own = c.dust?.get(h?.id), ball = m.dustBall;
  if (!own) { e.dusty = e.hidden = false; return nominal; }
  if (rule.water && (e.wet > 0 || e.frozen)) { settle(c, e, 'water'); return nominal; }
  const pools = c.s.pools;
  for (let i = 0; i < pools.length; i++) if (dist2(e, pools[i]) <= pools[i].r ** 2) { settle(c, e, 'pot'); return nominal; }
  const open = opensAt(c, route, m.ballK, trickOpen(c, h.trick));
  if (e.d >= open - m.inBall - 1e-6) { settle(c, e, 'road'); return nominal; }
  // The head of the ball moves once a tick, by the pace of the first of its bodies that is asked.
  const run = Math.min(rule.cap, nominal * rule.mul);
  if (ball.tick !== c.tick) { ball.tick = c.tick; ball.at = Math.min(open, ball.at + DT * run * (ball === own.balls.at(-1) && ball.n < own.size && h.spawned < h.count ? rule.gather : 1)); }
  return Math.max(0, Math.min(run * rule.chase, (ball.at - m.inBall - e.d) / DT));
}
// The dust falls off e: by 'road' | 'hold' | 'pot' | 'log' | 'water'. Called for a dusty body only. HANDS and combat.js call it too. Whoever of a ball is
// touched, the whole ball bursts: one `dustOpen` says how many came out, where (their middle) and `k`, which ball of its horde it was (0 the first).
export function settle(c, e, by) {
  if (!e.dusty) return;
  const m = c.mob.get(e), ball = c.dust?.get(m?.horde?.id) && m.dustBall;
  if (!ball) { e.dusty = e.hidden = false; return; }
  let n = 0, x = 0, z = 0;
  for (const o of ball.bodies) if (o.dusty) { o.dusty = o.hidden = false; if (o.hp > 0) { n++; x += o.x; z += o.z; } }
  ball.bodies.length = 0; ball.open = true; c.dust.live--;
  if (n) c.emit('dustOpen', { id: m.horde.id, by, n, k: m.ballK, x: x / n, z: z / n });
}
// combat.js hit: what a dusty body takes of any hit.
export const dustGuard = (c, e) => c.v6.dust?.guard ?? 1;
// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function dustReset(c) { c.dust = null; }
