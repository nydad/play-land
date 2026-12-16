import { isMainThread, workerData } from 'node:worker_threads';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { navigator } from '../src/sim/bot-nav.js';
import { coverage, routes, reachOf, NOMINAL_REACH } from '../src/sim/world.js';
import { MAP } from '../src/data/map.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { PAD } from '../src/data/constants.js';
import { STORY_STAGES } from '../src/data/late.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { garrisons } from '../src/data/garrisons.js';
import { CAMPAIGNS, runOver } from '../src/data/campaigns.js';
import { GATE_SEEDS } from './targets-spring.mjs';
import { PAUSED, checkMonitor, median, parseOptions, runJobs, serveJobs } from './fun-metrics.mjs';
import { recommendedBuild } from '../src/ui/counters.js';

// Port of the original fun/newbie mover and hintFollower, including its
// reaction delay, first-card picks and independent seeded decisions.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function lcg(seed) {
  let n = (seed * 2654435761) >>> 0 || 1;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}
const lengths = new Map(MAP.paths.map(p => [p.id, p.points.slice(1).reduce((sum, [x, z], i) =>
  sum + Math.hypot(x - p.points[i][0], z - p.points[i][1]), 0)]));
const remaining = e => (lengths.get(e.pathId) ?? 100) - e.d;
// 3.8.0 봄숲: a 2부 sim plays on its dealt board (sim.map, the whole forest board): its own roads, road lengths and walkable ground (the
// story stays on MAP and the tables above).
const springSim = sim => !!sim.rules?.deal;
const boardRoads = new WeakMap();
function roadsOf(sim) {
  if (!springSim(sim)) return { lanes, remaining };
  if (!boardRoads.has(sim.map)) {
    const own = routes(sim.map);
    boardRoads.set(sim.map, { lanes: own, remaining: e => (own.get(e.pathId)?.length ?? 100) - e.d });
  }
  return boardRoads.get(sim.map);
}

function makeMover(sim, rnd) {
  const s = sim.state, nav = springSim(sim) ? navigator(s, sim.map, sim) : navigator(s);
  let path = [], replan = 0, anchor = null, stalled = 0, bypass = null, bypassTime = 0, moving = false, lastKey = null;
  return {
    stop() { sim.setMove(0, 0); moving = false; stalled = 0; bypass = null; },
    // returns true when arrived
    go(goal, dt) {
      const h = s.hero;
      if (!goal) { this.stop(); return true; }
      const key = goal.key ?? (Math.round(goal.x * 2) + ',' + Math.round(goal.z * 2));
      if (key !== lastKey) { replan = 0; lastKey = key; }
      replan -= dt;
      if (dist(h, goal) <= (goal.radius ?? 0.4)) { this.stop(); return true; }
      if (!anchor || dist(h, anchor) > 0.35) { anchor = { x: h.x, z: h.z }; stalled = 0; }
      else if (moving) stalled += dt;
      if (stalled > 0.75) {
        const a = rnd() * Math.PI * 2;
        bypass = { x: Math.cos(a), z: Math.sin(a) }; bypassTime = 0.35; replan = stalled = 0;
      }
      if (bypass) { sim.setMove(bypass.x, bypass.z); bypassTime -= dt; if (bypassTime <= 0) bypass = null; return false; }
      if (replan <= 0) { path = nav.route(h, goal); replan = 0.5; }
      while (path.length && dist(h, path[0]) < 0.22) path.shift();
      const p = path[0];
      if (!p) { sim.setMove(0, 0); moving = false; return false; }
      const dx = p.x - h.x, dz = p.z - h.z;
      const speed = 6 * (1 + 0.1 * (s.perks.owned.find(o => o.id === 'speed')?.stacks ?? 0));
      const scale = Math.max(speed * dt, Math.hypot(dx, dz));
      sim.setMove(dx / scale, dz / scale); moving = true;
      return false;
    },
  };
}

function piles(s, filter = () => true) {
  const map = new Map();
  for (const q of s.coins) {
    if (q.state !== 'rest' || !filter(q)) continue;
    const key = Math.floor(q.x / 3) + ',' + Math.floor(q.z / 3);
    let p = map.get(key);
    if (!p) { p = { x: 0, z: 0, value: 0, key: 'pile' + key }; map.set(key, p); }
    p.x += q.x * q.value; p.z += q.z * q.value; p.value += q.value;
  }
  const out = [...map.values()];
  for (const p of out) { p.x /= p.value; p.z /= p.value; p.radius = 1; }
  return out;
}

const padOf = p => ({ x: p.padX, z: p.padZ, radius: 0.45, key: 'pad' + p.id });
const introHint = { mouse: 'sling', weasel: 'sling', ant: 'cannon', mole: 'trap', snail: 'cannon', crow: 'sling', caterpillar: 'hive',
  butterfly: 'sling', beetle: 'shroom', hedgehog: 'hive' };
// A newcomer builds the first tower a todo line names after its dash ("다음은 떼로 와요 — 밤송이
// 대포를 세워요", "단단한 적 — 벌집·번개 초소가 좋아요"). Full and short card names both count.
const hintNames = TOWER_ORDER.flatMap(f => [[TOWERS[f].name, f], [TOWERS[f].name.split(' ').at(-1), f]])
  .concat([['대포', 'cannon'], ['새총', 'sling'], ['번개', 'shroom'], ['햇살', 'mirror'], ['벌집', 'hive']])
  .filter(([name]) => name.length >= 2);
function todoHint(todo) {
  for (const l of todo) {
    const advice = l.includes('—') ? l.slice(l.indexOf('—') + 1) : null;
    if (!advice) continue;
    let best = null, at = Infinity;
    for (const [name, family] of hintNames) {
      const i = advice.indexOf(name);
      if (i >= 0 && i < at) { best = family; at = i; }
    }
    if (best) return best;
  }
  return null;
}
function ultButton(sim, rnd, lo, hi, needEnemy) {
  const s = sim.state; let at = null;
  return now => {
    if (!s.hero.ultReady) { at = null; return; }
    if (at === null) at = now + lo + (hi - lo) * rnd();
    if (now >= at && (s.phase === 'wave' || s.phase === 'countdown')) {
      if (needEnemy && !s.enemies.some(e => dist(e, s.hero) <= 10)) return;
      sim.cmd({ type: 'ult' }); at = null;
    }
  };
}

// (1) Does exactly what the todo lines and the gold "추천" band say, 1.5–3 s late.
// style (ported from the old newcomer harness): 'turtle' keeps to the barn (no pickups or chases
// beyond 14 m of it); 'wanderer' now and then strolls to a random open pad for a few seconds.
function hintFollower(sim, rnd, mover, style = null) {
  let wanderUntil = -1, wanderGoal = null;
  const nearBarn = p => dist(p, sim.state.barn) <= 14;
  const s = sim.state, plot = id => s.plots.find(p => p.id === id);
  let now = 0, action = null, pending = null, onPadSince = null, branchAt = null, hinted = null;
  const seen = new Set();
  const ult = ultButton(sim, rnd, 2, 4, false);
  const react = () => 1.5 + 1.5 * rnd();
  function desired(todo, rec) {
    const has = txt => todo.some(l => l.includes(txt));
    if (has('기절했어요') || has('들쑤셔요')) {
      let best = null;
      for (const t of s.towers) if ((t.stunned || t.disabled) && (!best || dist(t, s.hero) < dist(best, s.hero))) best = t;
      if (best) return { key: 'wake' + best.id, kind: 'wake', plot: plot(best.plotId) };
    }
    if (has('곳간이 위험해요')) {
      let lead = null;
      for (const e of s.enemies) if (e.type !== 'toad' && (!lead || remaining(e) < remaining(lead))) lead = e;
      if (lead && remaining(lead) < 30) return { key: 'guard', kind: 'chase', target: lead };
    }
    if (s.crates.length) {
      let c = null;
      for (const q of s.crates) if (!c || dist(q, s.hero) < dist(c, s.hero)) c = q;
      return { key: 'crate' + c.id, kind: 'point', goal: { x: c.x, z: c.z, radius: 0.75, key: 'crate' + c.id } };
    }
    const r = rec ? plot(rec) : null;
    if (r && !r.towerId) {
      const card = family(r, todo);
      if (card && !card.affordable && piles(s).length) return { key: 'coin', kind: 'coin' };
      return { key: 'build' + r.id, kind: 'build', plot: r };
    }
    if (has('도토리를 주워요')) return { key: 'coin', kind: 'coin' };
    if (has('보스가 곳간에')) {
      const boss = s.enemies.find(e => e.boss);
      if (boss) return { key: 'boss', kind: 'chase', target: boss };
    }
    if (r) {
      // An upgrade button they cannot pay for yet sends the newcomer to pick up acorns first.
      if (piles(s).length && sim.towerInfo(r.towerId)?.due > s.money) return { key: 'coin', kind: 'coin' };
      return { key: 'up' + r.id, kind: 'upgrade', plot: r };
    }
    if (has('강화돼요')) {
      let best = null;
      for (const t of s.towers) if (t.level < 5 && (!best || dist(plot(t.plotId), s.hero) < dist(plot(best.plotId), s.hero))) best = t;
      if (best) return { key: 'up' + best.plotId, kind: 'upgrade', plot: plot(best.plotId) };
    }
    return null;
  }
  // The todo line first, then the card with the "추천" ribbon, then the new-animal notice. A wanted
  // card may be too dear: the newcomer saves (and picks up acorns) for it. Else the leftmost card.
  function family(p, todo) {
    const options = sim.buildOptions(p.id);
    const usable = options.filter(o => !o.locked && o.covers !== false);
    if (!usable.length) return null;
    // The todo line and the ribbon are followed as shown; the new-animal notice only while the
    // newcomer has fewer than three of that tower. A leaf trap goes up only where it reaches a road
    // none of theirs reaches yet ("닿는 길" on the card).
    const wants = [[todoHint(todo), Infinity], [recommendedBuild(options, s), Infinity],
      [hinted && hinted.until > now ? hinted.family : null, 3]];
    for (const [want, cap] of wants) {
      const o = want && usable.find(o => o.family === want);
      if (!o) continue;
      const owned = s.towers.filter(t => t.type === want);
      if (want === 'trap' ? o.lanes.some(id => !owned.some(t => sim.towerInfo(t.id).lanes.includes(id)))
        : owned.length < cap) return o;
    }
    return usable.find(o => o.affordable) ?? null;
  }
  return {
    reset() { action = pending = null; onPadSince = branchAt = null; },
    tick(dt, { todo, rec }) {
      now += dt;
      if (style === 'wanderer') {
        if (now < wanderUntil) { mover.go(wanderGoal, dt); return; }
        if (rnd() < 0.004) {
          const open = s.plots.filter(p => p.open);
          const p = open[Math.floor(rnd() * open.length)];
          wanderGoal = { x: p.padX + 1, z: p.padZ + 1, radius: 0.6, key: 'wander' + p.id };
          wanderUntil = now + 4;
        }
      }
      for (const e of s.enemies) if (!seen.has(e.type)) {
        seen.add(e.type);
        if (introHint[e.type] && s.unlocked.includes(introHint[e.type])) hinted = { family: introHint[e.type], until: now + 60 };
      }
      ult(now);
      const want = desired(todo, rec);
      if ((want?.key ?? null) !== (action?.key ?? null)) {
        if (!pending || pending.key !== (want?.key ?? null)) pending = { key: want?.key ?? null, at: now + react() };
        if (now >= pending.at) { action = want; pending = null; onPadSince = branchAt = null; }
      } else { pending = null; if (want) action = want; }
      const a = action;
      if (!a) { mover.stop(); return; }
      if (style === 'turtle' && (a.kind === 'chase' || a.kind === 'point' || a.kind === 'coin')) {
        const target = a.kind === 'point' ? a.goal : a.kind === 'chase' ? s.enemies.find(e => e.id === a.target.id) : null;
        if (a.kind === 'coin') {
          const near = piles(s).filter(nearBarn).sort((x, y) => dist(x, s.hero) - dist(y, s.hero))[0];
          if (near) mover.go(near, dt); else mover.stop();
          return;
        }
        if (!target || !nearBarn(target)) { mover.stop(); return; }
      }
      if (a.kind === 'chase') {
        const t = s.enemies.find(e => e.id === a.target.id) ?? s.enemies.find(e => e.boss);
        if (!t) { mover.stop(); return; }
        mover.go({ x: t.x, z: t.z, radius: 3.2, key: 'chase' + t.id }, dt); return;
      }
      if (a.kind === 'point') { mover.go(a.goal, dt); return; }
      if (a.kind === 'coin') {
        let best = null, score = 0;
        for (const p of piles(s)) { const r = p.value / (1 + dist(s.hero, p) / 6); if (r > score) { score = r; best = p; } }
        if (best) mover.go(best, dt); else mover.stop();
        return;
      }
      const p = a.plot;
      const arrived = mover.go(padOf(p), dt) && s.hero.padPlotId === p.id;
      if (!arrived) { onPadSince = null; return; }
      if (onPadSince === null) onPadSince = now;
      if (a.kind === 'build' && !p.towerId && now - onPadSince >= 1 + rnd()) {
        const card = family(p, todo);
        if (card?.affordable) sim.cmd({ type: 'build', plotId: p.id, family: card.family });
      }
      if (a.kind === 'upgrade' || a.kind === 'wake') {
        const t = s.towers.find(o => o.id === p.towerId);
        if (t?.level === 3 && !t.branch) {
          if (branchAt === null) branchAt = now + react();
          else if (now >= branchAt) {
            // The newcomer takes the card with the "추천" ribbon, else the left card.
            const advised = sim.towerInfo(t.id).branchChoice?.find(b => b.recommended)?.key ?? 'A';
            sim.cmd({ type: 'branch', plotId: p.id, branch: advised }); branchAt = null;
          }
        }
      }
    },
  };
}

// (2) v2.1 yardstick for careless play ("대충"): spends every acorn without a plan. A random open pad
// gets a random card it can pay for, or a random tower gets its next level (the button is mashed while
// the acorns last); counters, roads and trees are luck. Presses a lit skill button, picks up acorns
// when there is nothing to buy. `only` keeps it to one family ("새총만").
function casual(sim, rnd, mover, only = null) {
  const s = sim.state, plot = id => s.plots.find(p => p.id === id), pick = list => list[Math.floor(rnd() * list.length)];
  const ult = ultButton(sim, rnd, 2, 4, true);
  const cards = p => sim.buildOptions(p.id).filter(o => o.affordable && !o.locked && o.covers !== false && (!only || o.family === only));
  let now = 0, job = null, think = 0;
  function plan() {
    const pads = s.plots.filter(p => p.open && !p.towerId && cards(p).length);
    const grown = s.towers.filter(t => t.level < 5 && sim.towerInfo(t.id).due <= s.money);
    if (!pads.length && !grown.length) return null;
    if (!grown.length || (pads.length && rnd() < 0.5)) { const p = pick(pads); return { kind: 'build', plot: p, family: pick(cards(p)).family }; }
    const t = pick(grown);
    return { kind: 'upgrade', plot: plot(t.plotId), level: t.level, until: now + 6 };
  }
  return {
    reset() { job = null; think = 0; mover.stop(); },
    tick() {
      now += dt; ult(now);
      if (!job && (think -= dt) <= 0) { job = plan(); think = 1 + rnd(); }
      if (!job) {
        const pile = nearest(piles(s), s.hero);
        if (pile) mover.go(pile, dt); else mover.stop();
        return;
      }
      const p = job.plot, t = s.towers.find(o => o.id === p.towerId);
      if (job.kind === 'build' ? t : !t || t.level > job.level || now > job.until) { job = null; return; }
      if (!mover.go(padOf(p), dt) || s.hero.padPlotId !== p.id) return;
      if (job.kind === 'build') {
        if (cards(p).some(o => o.family === job.family)) sim.cmd({ type: 'build', plotId: p.id, family: job.family });
        job = null;
      } else if (t.level === 3 && !t.branch) {
        const legal = sim.towerInfo(t.id).branchChoice;
        if (legal.length) sim.cmd({ type: 'branch', plotId: p.id, branch: pick(legal).key });
      }
    },
  };
}

const lanes = routes(MAP);
const attacks = level => !!(level.dmg || level.sting || level.beam);
const families = TOWER_ORDER.filter(f => [...TOWERS[f].levels,
  ...Object.values(TOWERS[f].branches).flatMap(b => b.levels)].some(attacks));
// §20.D D4: every damage family is also tried with the support families (fountain) beside
// it, and the hero alone. Acceptance takes the best variant.
const supported = families.filter(f => TOWERS[f].kind === 'attack');
// D4: a mono family also tries both of its branches side by side (mono-X-mix alternates A and B). 3.4.0: and each branch alone. mono-X takes
// the A branch (mono-sling and mono-cannon the B branch, sling-only and cannon-only the A branch), mono-X-b the B branch.
const pureB = supported.filter(f => f !== 'sling' && f !== 'cannon');
// The no-X controls take one family out of the normal bot's plan (data/garrisons.js), so a family the plan never builds (the dandelion,
// 3.4.0) has none: it would be the mixed bot again. mixed+dandelion is its reverse, the plan with the family put in.
const planned = supported.filter(f => garrisons.some(g => g.orders.some(([, type]) => type === f)));
// 3.4.0: the normal bot with one of the new towers in its normal build (the plan and the garrisons hold only the old seven).
const NEW_TOWER_BUILDS = ['mixed+dandelion', 'mixed+dandelion-splash', 'mixed+scarecrow'];
const policies = ['cannon-only', 'single-tower', 'sling-only', ...families.map(f => 'mono-' + f),
  ...supported.map(f => 'mono-' + f + '-mix'), ...pureB.map(f => 'mono-' + f + '-b'), ...supported.map(f => 'mono-' + f + '+sup'), 'hero-only',
  'wide-lv1', 'tall', 'mixed', ...NEW_TOWER_BUILDS, 'hint-follower', 'newbie-turtle', 'newbie-wanderer', 'misplaced', 'bad-sites',
  ...planned.map(f => 'no-' + f)];
const familyOf = policy => policy === 'sling-only' ? 'sling' : policy === 'cannon-only' ? 'cannon' :
  policy.startsWith('mono-') ? policy.slice(5).replace('+sup', '').replace(/-(mix|b)$/, '') : null;
const supportsOf = policy => policy.endsWith('+sup');
const isNewbie = policy => policy === 'hint-follower' || policy.startsWith('newbie-');
// A newcomer is judged on more seeds than the others: 4 of the first 5.
const NEWBIE_SEEDS = 5, NEWBIE_NEEDED = 4;
// Policies the normal bot drives itself (cards, intros and chapter changes included): the mixed bot and its controls.
//   misplaced (v2): its chapter 3-5 towers on rotated plots; no-<family>: without one family;
//   bad-sites (3.0.12, PT-31, "같은 초소를 짓더라도 위치를 이상하게 하면 잘안되야"): its own towers in its own order, on the legal
//   sites that cover the least road and touch no merge.
//   3.4.0 (the new towers in a normal build, run through the same bot): mixed+dandelion puts a dandelion on the seat of the plan's
//   stage-3 sling (W3, on the west road the crows come down at their debut, the dandelion's spotlight stage: the plan's anti-air buy
//   there), mixed+dandelion-splash on the seat of its second cannon (A2, stage 6, its second splash tower); the bot sees the dandelion's
//   card in place of the planned one on that seat and builds, upgrades and brands it as it does any tower the plan does not name.
//   mixed+scarecrow builds one scarecrow beside its strongest tower once its planned seats so far stand, from stage 1 (every leader stops
//   towers, the stage 1 boar with its roar), then hands the scarecrow to the bot to upgrade like any other tower.
const BOT_CONTROLS = { mixed: {}, misplaced: { shuffle: true }, 'bad-sites': { sites: 'worst' },
  'mixed+dandelion': { swap: { W3: ['sling', 'dandelion'] } }, 'mixed+dandelion-splash': { swap: { A2: ['cannon', 'dandelion'] } },
  'mixed+scarecrow': { guard: 'scarecrow' },
  // 3.8.0 봄숲 (2부 only, --campaign=spring; M2-build §3.7 item 6): bad-site, the normal bot's towers in its order, each on the open,
  // non-resting free site with the least road coverage (leastCover below).
  'bad-site': { sites: 'worst', least: true },
  ...Object.fromEntries(planned.map(f => ['no-' + f, { ban: f }])) };
// A swap names a seat the plan holds for that family, else the policy would quietly be the mixed bot.
for (const { swap } of Object.values(BOT_CONTROLS)) for (const [id, [was]] of Object.entries(swap ?? {}))
  if (!garrisons.some(g => g.orders.some(([seat, type]) => seat === id && type === was))) throw Error('바꿀 수비대 자리가 없어요. ' + id + ' ' + was);
const botPolicy = policy => Object.hasOwn(BOT_CONTROLS, policy);
// The stage that opens a family: the first whose unlock list holds it (the sim reads CHAPTERS[].unlock, TOWERS[].unlockChapter only
// mirrors it). 3.4.0 unlock-all: stage 1 for all nine, so no control warms up on the mixed bot any more (see the mono deadline below).
const unlockStage = family => CHAPTERS.find(ch => ch.unlock.includes(family))?.id ?? 1;
const unlock = policy => familyOf(policy) ? unlockStage(familyOf(policy)) : 1;
const dt = 0.1;

function command(sim, cmd) {
  const result = sim.cmd(cmd);
  if (!result.ok) throw Error(cmd.type + ' 명령을 실행할 수 없어요. ' + result.reason);
}

function nearest(list, hero, point = x => x) {
  let best = null, distance = Infinity;
  for (const item of list) {
    const d = dist(hero, point(item));
    if (d < distance) { best = item; distance = d; }
  }
  return best;
}

// Use actual lane intersections at both ends of the upgrade path. Prefer
// uncovered approaches when several pads can buy the same tower.
function bestPad(s, family, branch, wide, roads = lanes) {
  const f = TOWERS[family], top = f.branches[branch].levels.at(-1);
  const start = f.levels[0].range;
  const reach = wide ? start : top.range;
  const air = wide ? f.air : f.branches[branch].air ?? f.air;
  let best = null, highest = -Infinity;
  for (const p of s.plots) {
    if (!p.open || p.towerId) continue;
    let score = 0;
    for (const id of s.openPaths) {
      const route = roads.get(id);
      if (route.air && !air) continue;
      const owned = s.towers.filter(t => coverage(route, t.x, t.z, t.range + 0.5) >= 2).length;
      score += (coverage(route, p.x, p.z, reach + 0.5) +
        coverage(route, p.x, p.z, start + 0.5)) / (1 + owned);
    }
    score -= dist(s.hero, padOf(p)) / 8;
    if (score > highest) { best = p; highest = score; }
  }
  return best;
}

const mixedOrder = ['sling', 'cannon', 'trap', 'hive', 'fountain', 'shroom', 'mirror'];
const preferred = { sling: 'A', cannon: 'A', trap: 'B', fountain: 'A', hive: 'B', shroom: 'A', mirror: 'A' };
function scripted(sim, policy, seed, variant) {
  const s = sim.state, rng = lcg(seed), mover = makeMover(sim, rng), board = roadsOf(sim), remaining = board.remaining;
  const single = policy === 'single-tower', wide = policy === 'wide-lv1', tall = policy === 'tall';
  const forced = variant?.family ?? familyOf(policy), sup = supportsOf(policy);
  const mix = policy.endsWith('-mix');
  const branchFor = f => variant?.branch ?? (sup && f !== forced ? 'A' :
    mix ? (s.towers.filter(t => t.type === f && t.branch).length % 2 ? 'B' : 'A') :
    policy === 'mono-sling' || policy === 'mono-cannon' || policy.endsWith('-b') ? 'B' : preferred[f] ?? 'A');
  const allowedTypes = new Set([forced, ...(sup ? ['fountain'] : [])]);
  let job = null, timer = 0;
  const pad = id => s.plots.find(p => p.id === id);
  function plan() {
    if (policy === 'hero-only') return null;
    const foreign = forced && s.towers.find(t => !allowedTypes.has(t.type) ||
      (single && variant.branch && t.branch && t.branch !== variant.branch));
    if (foreign) return { kind: 'sell', plot: pad(foreign.plotId) };
    const allowed = mixedOrder.filter(f => s.unlocked.includes(f));
    const counts = f => s.towers.filter(t => t.type === f).length;
    // A supported damage family keeps three damage towers per support.
    const weight = f => f === forced ? 3 : 1;
    const family = sup ? [...allowedTypes].filter(f => s.unlocked.includes(f))
      .sort((a, b) => counts(a) / weight(a) - counts(b) / weight(b) || weight(b) - weight(a))[0]
      : forced ?? allowed.sort((a, b) => counts(a) - counts(b))[0];
    const upgrading = s.towers.filter(t => t.level < 5);
    // Tall commits each tower to Lv5 before opening the next of three slots.
    // Mono buys a first pair for coverage before growing one branch at a time.
    if (!wide && upgrading.length && (single || tall || s.towers.length >= 2) && s.money > 0) {
      const t = upgrading.sort((a, b) => b.level - a.level || b.dmgDealt - a.dmgDealt)[0];
      return { kind: 'upgrade', plot: pad(t.plotId) };
    }
    const limit = single ? 1 : tall ? 3 : Infinity;
    if (s.towers.length < limit && s.money >= TOWERS[family].baseCost && s.plots.some(p => p.open && !p.towerId)) {
      const p = bestPad(s, family, branchFor(family), wide, board.lanes);
      if (p && sim.buildOptions(p.id).some(o => o.family === family && o.affordable && !o.locked))
        return { kind: 'build', plot: p, family };
    }
    if (single && s.towers[0]?.level === 5 && s.money > 0)
      return { kind: 'boost', plot: pad(s.towers[0].plotId) };
    return null;
  }
  return {
    reset() { job = null; timer = 0; mover.stop(); },
    tick() {
      const here = s.hero.padPlotId && pad(s.hero.padPlotId);
      if (wide && here?.towerId) command(sim, { type: 'holdSell', on: true, plotId: here.id });
      if (s.hero.ultReady && s.enemies.some(e => dist(s.hero, e) < 9 + e.size))
        sim.cmd({ type: 'ult' });
      timer -= dt;
      if (timer <= 0) { job = plan(); timer = 0.5; }
      if (job) {
        const { plot: p, kind } = job;
        if (!mover.go(padOf(p), dt) || s.hero.padPlotId !== p.id) return;
        if (kind === 'build') {
          if (!p.towerId && sim.buildOptions(p.id).some(o => o.family === job.family && o.affordable))
            command(sim, { type: 'build', plotId: p.id, family: job.family });
        } else if (kind === 'sell' && p.towerId) {
          command(sim, { type: 'sell', plotId: p.id });
        } else {
          const t = s.towers.find(t => t.id === p.towerId);
          if (t?.level === 3 && !t.branch) {
            const choice = sim.towerInfo(t.id).branchChoice;
            const branch = choice.find(b => b.key === branchFor(t.type)) ?? choice[0];
            // Since 3.0.7 the branch card buys Lv4 at once, so it only goes through when the acorns are there; a
            // player short of them stands on the pad and presses it as soon as they are (the tick runs again).
            if (branch) sim.cmd({ type: 'branch', plotId: p.id, branch: branch.key });
          }
        }
        timer = 0;
        return;
      }
      const boss = s.enemies.find(e => e.boss);
      let lead = null;
      for (const e of s.enemies) if (e.type !== 'toad' && (!lead || remaining(e) < remaining(lead))) lead = e;
      let goal = boss || (lead && remaining(lead) < 12 ? lead : null);
      if (!goal) goal = nearest(s.crates, s.hero) ?? nearest(piles(s), s.hero) ?? lead;
      if (goal) mover.go({ ...goal, key: goal.key ?? 'target' + goal.id, radius: goal.hp ? 2.5 : 0.7 }, dt);
      else mover.stop();
    },
  };
}

// mixed+dandelion: the bot reads the swapped family's card under the planned family's name on that seat (its price, reach and lock), and
// its build press there builds the swapped family. Everything else reaches the sim untouched.
function swapSeats(sim, swap) {
  const seat = id => Object.hasOwn(swap, id) ? swap[id] : null;
  const buildOptions = id => {
    const list = sim.buildOptions(id), [want, family] = seat(id) ?? [];
    if (!want) return list;
    const card = list.find(o => o.family === family);
    return list.map(o => o.family === want ? { ...card, family: want } : o);
  };
  const cmd = c => {
    const [want, family] = c?.type === 'build' ? seat(c.plotId) ?? [] : [];
    return sim.cmd(want && c.family === want ? { ...c, family } : c);
  };
  return new Proxy(sim, { get: (target, key) => key === 'buildOptions' ? buildOptions : key === 'cmd' ? cmd : target[key] });
}

// bad-site (3.8.0 봄숲): the bot's `sites:'worst'` seat search (bot.js seatFor) ranks the legal free sites by their placement card, resting
// ones last. Here every card's placement reads the site's whole road coverage (c.coverage: each open road's length within the nominal reach
// of the site, summed), so each planned tower goes to the open, non-resting site that covers the least road, where that tower can stand.
// Nothing else the bot reads changes: only that search reads the placement.
function leastCover(sim) {
  const roads = [...routes(sim.map)], rows = new Map(sim.map.plots.map(p =>
    [p.id, new Map(roads.map(([id, route]) => [id, coverage(route, p.x, p.z, NOMINAL_REACH * reachOf(p))]))]));
  const cover = id => sim.state.openPaths.reduce((sum, road) => sum + (rows.get(id)?.get(road) ?? 0), 0);
  const buildOptions = id => sim.buildOptions(id).map(o => ({ ...o, placement: { ...o.placement, shared: [], unique: cover(id) } }));
  return new Proxy(sim, { get: (target, key) => key === 'buildOptions' ? buildOptions : target[key] });
}

// mixed+scarecrow: while the board has no scarecrow, every seat the plan named so far stands and the wallet holds one, the hero walks to
// the free site within a Lv1 scarecrow's guard reach of the strongest tower (most damage dealt; the next strongest when none is in reach)
// and builds it there. Among those sites the one the plan fills latest (or never) goes first, so the plan keeps its seats, then the
// nearest. Otherwise (and in every other phase) the normal bot plays.
const PLAYING = new Set(['build', 'countdown', 'wave']);
const plannedAt = new Map();
garrisons.forEach((g, i) => g.orders.forEach(([id]) => { if (!plannedAt.has(id)) plannedAt.set(id, i + 1); }));
function withGuard(sim, bot, seed, family) {
  const s = sim.state, mover = makeMover(sim, lcg(seed * 7349 + 3)), reach = TOWERS[family].levels[0].guard;
  const seated = () => garrisons.slice(0, s.chapter).every(g => g.orders.every(([id]) => {
    const p = s.plots.find(q => q.id === id);
    return !p?.open || p.towerId;
  }));
  function site() {
    const strong = s.towers.filter(t => t.type !== family).sort((a, b) => b.dmgDealt - a.dmgDealt || b.level - a.level || a.id - b.id);
    for (const t of strong) {
      let best = null;
      for (const p of s.plots) {
        const d = dist(p, t);
        if (!p.open || p.towerId || d > reach) continue;
        const card = sim.buildOptions(p.id).find(o => o.family === family);
        if (!card || card.locked) continue;
        const later = plannedAt.get(p.id) ?? Infinity;
        if (!best || later > best.later || (later === best.later && d < best.d)) best = { p, later, d };
      }
      if (best) return best.p;
    }
    return null;
  }
  let goal = null;
  return {
    reset() { goal = null; mover.stop(); },
    tick(step) {
      const want = PLAYING.has(s.phase) && !s.towers.some(t => t.type === family) && s.money >= TOWERS[family].baseCost && seated();
      if (want && (!goal || goal.towerId || !goal.open)) goal = site();
      if (!want || !goal) {
        if (goal) { goal = null; mover.stop(); }
        bot.tick(step);
        return;
      }
      if (mover.go(padOf(goal), step) && s.hero.padPlotId === goal.id) command(sim, { type: 'build', plotId: goal.id, family });
    },
  };
}

export function newPlayer(sim, policy, seed, variant) {
  if (botPolicy(policy)) {
    const { swap, guard, least, ...controls } = BOT_CONTROLS[policy];
    const bot = createBot(swap ? swapSeats(sim, swap) : least ? leastCover(sim) : sim, { skill: 'normal', seed, ...controls });
    return guard ? withGuard(sim, bot, seed, guard) : bot;
  }
  if (policy.startsWith('casual')) {
    const rng = lcg(seed * 104729 + 7);
    return casual(sim, rng, makeMover(sim, rng), policy.split('-')[1] ?? null);
  }
  const newbie = { 'hint-follower': null, 'newbie-turtle': 'turtle', 'newbie-wanderer': 'wanderer' };
  if (!(policy in newbie)) return scripted(sim, policy, seed, variant);
  const rng = lcg(seed * 7919 + 13), player = hintFollower(sim, rng, makeMover(sim, rng), newbie[policy]);
  return { reset: player.reset, tick() {
    player.tick(dt, { todo: sim.todo(), rec: sim.recommendPlotId() });
  } };
}

function advance(sim) {
  const s = sim.state;
  let ticks = 0;
  for (let i = 0; i < 6; i++) {
    const n = sim.step(1 / 60);
    ticks += n;
    if (!n || PAUSED.has(s.phase)) break;
  }
  return ticks;
}

// The game buys upgrades with a button: a scripted or newcomer player who stands still on a tower pad
// (what used to pour acorns in) presses it. The bot-driven policies press it themselves; the Lv1-only
// policy never does. v2.2: at a Lv5 tower the button buys the next star upgrade and spins its roulette; the player
// watches it land (STAR_PRESS s) before pressing again, so a stand buys one star per spin, not one per tick.
const STAR_PRESS = 2.2, starPressed = new WeakMap();
function pressUpgrade(sim, policy) {
  const s = sim.state, id = s.hero.padPlotId;
  if (botPolicy(policy) || policy === 'wide-lv1' || !id || s.hero.armT < PAD.arm - 1e-9) return;
  const towerId = s.plots.find(p => p.id === id)?.towerId, t = towerId != null && s.towers.find(o => o.id === towerId);
  if (!t) return;
  const star = t.level === 5;
  // (A retry or a reload turns the clock back: a press 'after' now is forgotten.)
  const last = starPressed.get(sim);
  if (star && last !== undefined && s.t >= last && s.t < last + STAR_PRESS) return;
  if (sim.cmd({ type: 'upgrade', plotId: id }).ok && star) starPressed.set(sim, s.t);
}
// 3.8.0 봄숲: `spent` is the losses the run had before this stage (2부 counts five a run, the story five a stage: it passes 0). A 2부 row
// also says whether the stage's leader was held: some leader came, and none reached the barn on the try that cleared it (null: no leader).
export function playChapter(sim, player, policy, introTicks = 0, spent = 0) {
  const s = sim.state, losses = [], retried = new Set(), spring = springSim(sim);
  let ticks = introTicks, chapterRetry = false, furthestWave = 0;
  let builds = 0, upgrades = 0, maxTowers = s.towers.length, maxLevel = 0, leader = false, leaderLeaks = 0;
  function events() {
    for (const e of sim.drainEvents()) {
      if (spring && e.type === 'spawn' && e.boss) leader = true;
      if (spring && e.type === 'bossLeak') leaderLeaks++;
      if (e.type === 'build') builds++;
      if (e.type === 'upgrade') {
        upgrades++;
        if (policy === 'wide-lv1') throw Error('1단계 전략에서 강화가 일어났어요.');
      }
    }
  }
  while (true) {
    events();
    furthestWave = Math.max(furthestWave, s.wave.latest);
    maxTowers = Math.max(maxTowers, s.towers.length);
    if (policy === 'single-tower' && maxTowers > 1) throw Error('한 초소 전략의 초소 수가 늘었어요.');
    if (s.phase === 'victory' || s.phase === 'chapterClear') break;
    if (s.phase === 'lost') {
      const wave = s.wave.latest;
      const from = spent + losses.length >= 5 ? null :
        !isNewbie(policy) && retried.has(wave) && !chapterRetry ? 'chapter' : 'wave';
      losses.push({ wave, from });
      if (!from) break;
      command(sim, { type: 'retry', from });
      leaderLeaks = 0;
      retried.add(wave);
      if (from === 'chapter') chapterRetry = true;
      player.reset?.();
      continue;
    }
    if (!botPolicy(policy) && s.phase === 'perk') {
      const offer = s.perks.offer;
      let index = 0;
      if (!isNewbie(policy)) {
        const family = s.towers[0]?.type;
        const priorities = ['chainPop', 'bossHunter', ...(family === 'cannon' ? ['shrapnel'] : []),
          'allRange', 'blessing', 'crit', 'allDmg', 'heroDmg'];
        for (const id of priorities) {
          const i = offer.cards.findIndex(c => c.id === id);
          if (i >= 0) { index = i; break; }
        }
      }
      command(sim, { type: 'pickPerk', offerId: offer.id, index });
      continue;
    }
    if (s.phase === 'chapterIntro' && !botPolicy(policy)) {
      if (isNewbie(policy)) { sim.todo(); sim.recommendPlotId(); }
      sim.setMove(0, 0);
    }
    else {
      player.tick(dt);
      pressUpgrade(sim, policy);
    }
    ticks += advance(sim);
    if (ticks > 4 * 3600 * 60) throw Error('장 측정 시간을 초과했어요. ' + policy);
  }
  for (const t of s.towers) maxLevel = Math.max(maxLevel, t.level);
  // board (3.4.0): the towers standing when the stage ended ('site:family level/branch', stars after '*'), to read what a policy built.
  return { chapter: s.chapter, result: s.phase === 'lost' ? 'failed' : losses.length ? 'retry' : 'first',
    losses: losses.length, retries: losses, hp: 100 * s.barn.hp / s.barn.maxHp, minutes: ticks / 3600,
    furthestWave, builds, upgrades, maxTowers, endMaxLevel: maxLevel,
    board: s.towers.map(t => t.plotId + ':' + t.type + t.level + (t.branchId ? '/' + t.branchId : '') + (t.stars ? '*' + t.stars : '')),
    ...(spring && { leader: leader ? s.phase !== 'lost' && !leaderLeaks : null }) };
}

// The previous chapter is already clear. Walk to each off-family tower and
// take its actual sell refund before the next chapter checkpoint is captured.
function liquidate(sim, seed) {
  const s = sim.state, mover = makeMover(sim, lcg(seed));
  let ticks = 0;
  while (s.towers.length) {
    if (s.phase === 'perk') {
      command(sim, { type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
      continue;
    }
    // Standing anywhere on the pad is enough to sell; the pad centre can sit a hair out of reach.
    const p = nearest(s.plots.filter(p => p.towerId), s.hero, padOf);
    if (s.hero.padPlotId === p.id) command(sim, { type: 'sell', plotId: p.id });
    else mover.go(padOf(p), dt);
    ticks += sim.step(dt);
    sim.drainEvents();
    if (ticks > 600 * 60) throw Error('이전 장의 초소를 거두지 못했어요. ' + s.chapter + ' ' +
      s.towers.map(t => t.plotId).join(',') + ' 대장 ' + s.hero.x.toFixed(1) + ',' + s.hero.z.toFixed(1));
  }
  mover.stop();
}

// Every candidate receives the same unmodified, cleared story checkpoint. Carry
// only the best candidate forward. Never splice towers or wallet into a save.
// 3.8.0 봄숲: `campaign` 'spring' plays 2부 the same way, stage by stage from the cleared checkpoint, with the run's loss budget carried.
function singleTower(seed, end, campaign = null) {
  const chapters = [];
  let save = null, spent = 0;
  for (let ch = 1; ch <= end; ch++) {
    const candidates = [];
    for (const family of families.filter(f => unlockStage(f) <= ch)) {
      for (const [branch, def] of Object.entries(TOWERS[family].branches)) {
        if (!def.levels.some(attacks)) continue;
        const sim = createSim({ seed, save, practice: true, manualUpgrade: true, ...(campaign && { campaign }) });
        const variant = { family, branch };
        const row = playChapter(sim, newPlayer(sim, 'single-tower', seed, variant), 'single-tower', 0, spent);
        candidates.push({ row: { ...row, ...variant }, save: ch < end && row.result !== 'failed' ? sim.save() : null });
      }
    }
    candidates.sort((a, b) => a.row.losses - b.row.losses || b.row.furthestWave - a.row.furthestWave ||
      b.row.hp - a.row.hp || a.row.minutes - b.row.minutes);
    const best = candidates[0];
    chapters.push({ ...best.row, candidates: candidates.map(c => c.row) });
    if (best.row.result === 'failed') break;
    save = best.save;
    if (campaign) spent += best.row.losses;
  }
  return chapters;
}

function play({ seed: index, policy, end, from = 1, campaign = null }) {
  if (campaign === 'spring') return playSpring(index, policy);
  const seed = index + from - 1;
  if (policy === 'single-tower') return { policy, seed: index, chapters: singleTower(seed, end) };
  const sim = createSim({ seed, practice: true, manualUpgrade: true }), activeFrom = unlock(policy);
  const chapters = [];
  let current, player, introTicks = 0;
  for (let ch = 1; ch <= end; ch++) {
    const effective = ch < activeFrom ? 'mixed' : policy;
    if (effective !== current) player = newPlayer(sim, effective, seed);
    current = effective;
    const row = playChapter(sim, player, effective, introTicks);
    chapters.push({ ...row, warmup: ch < activeFrom });
    if (row.result === 'failed' || ch === end) break;
    if (ch + 1 === activeFrom) liquidate(sim, seed);
    if (botPolicy(effective)) player.tick(dt);
    else command(sim, { type: 'nextChapter' });
    player.reset?.();
    // The normal bot issues nextChapter from tick(), then the meter advances
    // the first decision interval of the intro before it can skip the camera.
    introTicks = botPolicy(effective) && ch + 1 !== activeFrom ? advance(sim) : 0;
  }
  return { policy, seed: index, actualSeed: seed, chapters };
}

function summarize(runs, options) {
  const summary = {};
  for (const policy of policies) {
    summary[policy] = {};
    for (const ch of options.chapters) {
      const peers = runs.filter(r => r.policy === policy && (r.seed <= options.seeds || ch <= 2));
      const rows = peers.flatMap(r => r.chapters.filter(c => c.chapter === ch && !c.warmup));
      const count = status => rows.filter(r => r.result === status).length;
      summary[policy][ch] = { seeds: peers.length, locked: ch < unlock(policy), first: count('first'),
        retry: count('retry'), failed: count('failed'), unreached: peers.length - rows.length,
        losses: rows.reduce((n, r) => n + r.losses, 0),
        hp: median(rows.map(r => r.hp)), minutes: median(rows.map(r => r.minutes)) };
    }
  }
  return summary;
}

// The middle of the twenty stages: every control that leans on one thing (one family, one tower, the hero alone, bad sites) has
// to have failed a stage by here (PT-31). The cap on the run (--chapters) can stop earlier, then the check reads n/a.
export const MID_STAGE = STORY_STAGES / 2;
export function strategyChecks(runs, options) {
  const checks = [], end = options.chapters.at(-1);
  function check(policy, name, chapter, predicate, needed = options.seeds, sample = options.seeds) {
    const peers = runs.filter(r => r.policy === policy && r.seed <= sample);
    const eligible = end >= chapter && peers.length > 0;
    const passed = eligible ? peers.filter(predicate).length : null;
    checks.push({ policy, name, chapter, passed, sample, needed,
      status: !eligible ? 'n/a' : passed >= needed ? 'PASS' : 'FAIL' });
  }
  // A run failed by the deadline when it gave up a stage. A bad-site board is a soft control (a stubborn player retries a wave until it
  // works), so `stuck` also counts a stage lost that many times: the seed that crept through stage 2 with 3 losses and 17 barn.
  const failedBy = (deadline, stuck = Infinity) => r =>
    r.chapters.some(c => !c.warmup && c.chapter <= deadline && (c.result === 'failed' || c.losses >= stuck));
  const runOf = (policy, seed) => runs.find(r => r.policy === policy && r.seed === seed);
  // A run that failed by the deadline, or ended that chapter at `share` or less of the mixed bot's barn on the same seed.
  const failedOrBelow = (run, deadline, share) => {
    if (failedBy(deadline)(run)) return true;
    const mixed = runOf('mixed', run.seed)?.chapters.find(c => c.chapter === deadline);
    const own = run.chapters.find(c => c.chapter === deadline);
    return !!mixed && !!own && own.hp <= share * mixed.hp;
  };
  // v2: like every mono build, one cannon family fails by stage 2. One tower, the sling alone and the hero alone fail by stage 5
  // (3.0.12: a single good tower holds stages 1-3, which stay forgiving; it is gone by 4 or 5).
  const early = (policy, deadline) => check(policy, deadline + '장까지 실패', deadline, failedBy(deadline));
  early('cannon-only', 2);
  for (const policy of ['single-tower', 'sling-only', 'hero-only']) early(policy, 5);
  // 3.4.0: a scarecrow shelters towers and marks animals, its rattle barely hurts them: a scarecrow-only board falls on stage 1.
  if (families.includes('scarecrow')) early('mono-scarecrow', 1);
  // The mono deadline: three stages after the family opens, at most stage 6. Until 3.3 the hive, the thunder mushroom and the mirror opened
  // at 3, 4 and 5 and their mono runs played the mixed bot up to there (deadline 6); with every family open at stage 1 (3.4.0) every mono
  // run starts on the empty stage 1 board and the deadline is stage 4 for all nine. That is the stage the fourth and last early road
  // opens, after the hidden moles (2), the flyers (3) and the armour (4) have come: a one-family board has met every early animal by then,
  // and stages 2-3 are the ones meant to punish a weak foundation. A later deadline for the families the briefing puts first later
  // (spotlight) would give the same empty-board start more time for no reason the board has.
  for (const family of families) {
    const policy = 'mono-' + family, deadline = Math.min(6, unlock(policy) + 3), share = 0.75;
    // The dedicated sling and cannon policies prefer the other branch.
    // Either branch surviving the deadline disproves the family-level target.
    // 3.4.0: X+sup (the family beside the fountain) is a two-family build since unlock-all opens the fountain at stage 1, so it is judged
    // on its own below and not as one of the family's variants (the sling beside a fountain held stage 4 on one seed in 3.4.0).
    const variants = policies.filter(p => familyOf(p) === family && !supportsOf(p));
    // §20.D D20: every variant fails by the deadline or ends that chapter >= 25 % below the mixed bot.
    check(policy, deadline + '장까지 실패 또는 곳간 ' + 100 * (1 - share) + '%↓', deadline, r => variants.every(p =>
      failedOrBelow(runOf(p, r.seed) ?? { chapters: [] }, deadline, share)));
    // 3.0.12 (PT-31): and every variant of the family has failed a stage by the middle of the twenty.
    check(policy, MID_STAGE + '장까지 실패(모든 갈래)', MID_STAGE, r => variants.every(p =>
      failedBy(MID_STAGE)(runOf(p, r.seed) ?? { chapters: [] })));
  }
  // 3.4.0: a family with the fountain beside it fails a stage by the middle of the twenty or ends it >= 25 % below the mixed bot,
  // on two seeds of three.
  for (const family of supported) check('mono-' + family + '+sup', MID_STAGE + '장까지 실패 또는 곳간 25%↓', MID_STAGE,
    r => failedOrBelow(r, MID_STAGE, 0.75), Math.ceil(2 * options.seeds / 3));
  const clearsAll = r => r.chapters.length === end && r.chapters.every(c => c.result !== 'failed');
  check('mixed', end + '장 통과', end, clearsAll);
  // 3.4.0: a normal build with a new tower in it still clears (how it compares with mixed is printed, compareMixed).
  for (const policy of NEW_TOWER_BUILDS) check(policy, end + '장 통과', end, clearsAll);
  // v2: placement and every attack family matter. Summed over all seeds and the chapters from..end, a
  // control "pays" against the mixed bot when it clears fewer chapters, loses more often, or keeps
  // ≤ 90 % of the mixed barn total (a failed or unreached chapter counts 0). One verdict per control.
  function pays(policy, from, share = 0.9) {
    const total = name => {
      let barn = 0, losses = 0, clears = 0;
      for (const r of runs.filter(x => x.policy === name && x.seed <= options.seeds))
        for (let ch = from; ch <= end; ch++) {
          const c = r.chapters.find(x => x.chapter === ch);
          if (c && c.result !== 'failed') { barn += c.hp; clears++; }
          losses += c?.losses ?? 0;
        }
      return { barn, losses, clears };
    };
    const mine = total(policy), base = total('mixed');
    return mine.clears < base.clears || mine.losses > base.losses || mine.barn <= share * base.barn;
  }
  // `text` follows 'from~end장 '; a share other than the default is part of the label.
  function aggregate(policy, text, from, share) {
    const ran = runs.some(r => r.policy === policy) && runs.some(r => r.policy === 'mixed');
    const passed = ran && end >= 5 ? Number(pays(policy, from, share)) : null;
    checks.push({ policy, name: from + '~' + end + '장 ' + text, chapter: 5, passed, sample: 1, needed: 1,
      status: passed === null ? 'n/a' : passed ? 'PASS' : 'FAIL' });
  }
  aggregate('misplaced', '길에 안 맞는 초소면 손해(합계)', 3);
  // 3.0.12 (PT-31, "같은 초소를 짓더라도 위치를 이상하게 하면 잘안되야"): the mixed bot's towers on the sites that cover the least
  // road lose clearly (a fifth of the barn total or more, or a failed stage) and fail a stage by the middle of the twenty.
  const keep = 0.8;
  aggregate('bad-sites', '가장 안 닿는 터면 곳간 합계 ' + 100 * keep + '%↓·실패', 2, keep);
  check('bad-sites', MID_STAGE + '장까지 실패(또는 한 스테이지에서 세 번 패배)', MID_STAGE, failedBy(MID_STAGE, 3));
  for (const family of planned) aggregate('no-' + family, '이 초소 없으면 손해(합계)', unlockStage(family));
  check('hint-follower', '1장 첫 시도 통과', 1,
    r => r.chapters[0].result === 'first', NEWBIE_NEEDED, NEWBIE_SEEDS);
  check('hint-follower', '2장 웨이브 재시도 두 번 이내 통과', 2,
    r => r.chapters.some(c => c.chapter === 2 && c.result !== 'failed' && c.losses <= 2 &&
      c.retries.every(retry => retry.from === 'wave')), NEWBIE_NEEDED, NEWBIE_SEEDS);
  return checks;
}

// One run's fate over the probed stages: the stage it gave up, or how far it cleared, with its losses and its last barn.
export function fate(run) {
  const played = run.chapters.filter(c => !c.warmup), losses = played.reduce((n, c) => n + c.losses, 0);
  const failed = played.find(c => c.result === 'failed');
  return failed ? '실패 ' + failed.chapter + '장(' + played.filter(c => c.result !== 'failed').length + '개 통과, 패배 ' + losses + ')'
    : '통과 ' + (played.at(-1)?.chapter ?? 0) + '장(패배 ' + losses + ', 곳간 ' + Math.round(played.at(-1)?.hp ?? 0) + ')';
}
// 3.4.0: the normal builds with a new tower against the mixed bot, summed over every seed and stage (a failed or unreached stage counts 0).
export function compareMixed(runs, options) {
  const end = options.chapters.at(-1);
  const total = policy => {
    let barn = 0, losses = 0, clears = 0, seeds = 0;
    for (const r of runs.filter(x => x.policy === policy && x.seed <= options.seeds)) {
      seeds++;
      for (let ch = 1; ch <= end; ch++) {
        const c = r.chapters.find(x => x.chapter === ch);
        if (c && c.result !== 'failed') { barn += c.hp; clears++; }
        losses += c?.losses ?? 0;
      }
    }
    return { policy, seeds, clears, losses, barn: Math.round(barn) };
  };
  return ['mixed', ...NEW_TOWER_BUILDS].filter(p => runs.some(r => r.policy === p)).map(total);
}

function print(report) {
  const { options, summary, checks } = report;
  const fmt = v => v === null ? '—' : Number(v.toFixed(2));
  console.log('규칙 ' + report.rules + ' · 씨앗 1–' + options.seeds + ' · 초보자 기준은 씨앗 1–' + NEWBIE_SEEDS + '예요.');
  console.log('첫 통과/재시도 통과/실패/미도달 · 총 패배 · 종료 곳간 % 중앙값 · 실제 플레이 분 중앙값');
  console.log(['전략', ...options.chapters.map(ch => ch + '장')].join(' | '));
  for (const [policy, cols] of Object.entries(summary)) {
    console.log([policy, ...options.chapters.map(ch => {
      const r = cols[ch];
      if (r.locked) return '잠김';
      return [r.first, r.retry, r.failed, r.unreached].join('/') +
        ' · ' + r.losses + ' · ' + fmt(r.hp) + ' · ' + fmt(r.minutes);
    })].join(' | '));
  }
  for (const r of report.runs.filter(r => r.policy === 'single-tower'))
    console.log('한 초소 · 씨앗 ' + r.seed + ' | ' + r.chapters.filter(c => options.chapters.includes(c.chapter))
      .map(c => c.chapter + '장 ' + c.family + '/' + c.branch).join(' | '));
  console.log('\n씨앗별 결과');
  for (const policy of Object.keys(summary)) {
    const own = report.runs.filter(r => r.policy === policy && r.seed <= options.seeds).sort((a, b) => a.seed - b.seed);
    if (own.length) console.log(policy + ' | ' + own.map(fate).join(' | '));
  }
  console.log('\n새 초소를 넣은 보통 봇 | 씨앗 | 통과 스테이지 | 패배 | 곳간 합계');
  for (const row of report.comparison) console.log([row.policy, row.seeds, row.clears, row.losses, row.barn].join(' | '));
  console.log('\n전략 | 목표 | 맞춘 판 | 필요 | 판정');
  for (const c of checks) console.log([c.policy, c.name, c.passed === null ? '—' : c.passed + '/' + c.sample,
    c.needed + '/' + c.sample, c.status].join(' | '));
}

// ---- 3.8.0 봄숲: --campaign=spring (M2-build §3.7 item 6; the PT-31 control group of stages 1-4, §5 gate 8) ----
// One sim from stage 1 per run: nextChapter after each clear, until the run is over (data/campaigns.js runOver: the waiting save after the
// last built stage). A lost stage is retried from its checkpoint (the story's wave-then-stage rule), five losses a run, and the sixth ends
// the run. single-tower keeps its stage-by-stage search from the cleared checkpoint. The seeds are the gate seeds (targets-spring.mjs)
// unless --seeds=a,b,… names others.
const BUILT = CAMPAIGNS.spring.built;
const SINGLE_BUILDS = ['cannon-only', 'sling-only', 'single-tower', 'hero-only'];
// The gate list (single builds, bad-site, one mono run a family); --policies may add mixed and the other mono variants.
const SPRING_DEFAULT = [...SINGLE_BUILDS, 'bad-site', ...families.map(f => 'mono-' + f)];
const SPRING_POLICIES = new Set([...SPRING_DEFAULT, 'mixed', ...policies.filter(p => p.startsWith('mono-'))]);

function playSpring(seed, policy) {
  if (policy === 'single-tower') return { policy, seed, chapters: singleTower(seed, BUILT, 'spring') };
  const sim = createSim({ seed, campaign: 'spring', practice: true, manualUpgrade: true }), s = sim.state;
  const player = newPlayer(sim, policy, seed), chapters = [];
  let introTicks = 0, spent = 0;
  while (true) {
    const row = playChapter(sim, player, policy, introTicks, spent);
    chapters.push(row);
    spent += row.losses;
    if (row.result === 'failed' || runOver(s)) break;
    if (botPolicy(policy)) player.tick(dt);
    else command(sim, { type: 'nextChapter' });
    player.reset?.();
    introTicks = botPolicy(policy) ? advance(sim) : 0;
  }
  return { policy, seed, chapters };
}

function springSummary(runs, names) {
  const summary = {};
  for (const policy of names) {
    const own = runs.filter(r => r.policy === policy);
    summary[policy] = {};
    for (let ch = 1; ch <= BUILT; ch++) {
      const rows = own.flatMap(r => r.chapters.filter(c => c.chapter === ch));
      const count = status => rows.filter(r => r.result === status).length;
      summary[policy][ch] = { first: count('first'), retry: count('retry'), failed: count('failed'), unreached: own.length - rows.length,
        losses: rows.reduce((n, r) => n + r.losses, 0), hp: median(rows.map(r => r.hp)), minutes: median(rows.map(r => r.minutes)) };
    }
  }
  return summary;
}

// The M2 proxy for SEQUEL's PT-31 line (M2-build §5 gate 8, tunable there):
// - a single build pays on a seed when its run gives up one of stages 1-4 or does not hold the last stage's leader (a failed or unreached
//   stage holds none); it passes on 4 of 6 seeds (two thirds), or when its last-stage barn has a median of 40 or less (failed or unreached: 0);
// - bad-site pays on a seed when its run gives up stage 1 or 2, or loses three times in stages 1-4 (SEQUEL as written); on every seed,
//   as the story's bad-sites line;
// - mono-* is reported only (its line, "one branch only loses by 6", needs stage 6).
export function springChecks(runs, names) {
  const checks = [], last = (r) => r.chapters.find(c => c.chapter === BUILT);
  const gaveUp = (r, by = BUILT) => r.chapters.some(c => c.chapter <= by && c.result === 'failed');
  const unheld = r => { const c = last(r); return !c || c.result === 'failed' || c.leader === false; };
  const barn = rows => median(rows.map(r => last(r) && last(r).result !== 'failed' ? last(r).hp : 0));
  // `low`: the single builds' other way to pass, a low barn at the last stage.
  const push = (policy, name, rows, paid, needed, { low = false, report = false } = {}) => {
    const n = rows.length, passed = n ? rows.filter(paid).length : null, mid = n ? barn(rows) : null;
    checks.push({ policy, name, passed, sample: n, needed, barn: mid,
      status: passed === null ? 'n/a' : report ? '보고' : passed >= needed || (low && mid <= 40) ? 'PASS' : 'FAIL' });
  };
  for (const policy of names) {
    const rows = runs.filter(r => r.policy === policy), n = rows.length;
    if (SINGLE_BUILDS.includes(policy)) push(policy, '1–' + BUILT + ' 실패·대장 못 막음, 또는 ' + BUILT + ' 곳간 중앙값 40↓', rows,
      r => gaveUp(r) || unheld(r), Math.ceil(2 * n / 3), { low: true });
    else if (policy === 'bad-site') push(policy, '2까지 실패 또는 1–' + BUILT + '에서 세 번 패배', rows,
      r => gaveUp(r, 2) || r.chapters.reduce((k, c) => k + c.losses, 0) >= 3, n);
    else if (policy.startsWith('mono-')) push(policy, '1–' + BUILT + ' 실패(보고만)', rows, r => gaveUp(r), n, { report: true });
  }
  return checks;
}

function printSpring(report) {
  const { seeds, summary, checks, runs } = report;
  const fmt = v => v === null || v === undefined ? '—' : Number(v.toFixed(2));
  console.log('2부 대조군(PT-31) · 규칙 ' + report.rules + ' · 씨앗 ' + seeds.join(', ') + ' · 스테이지 1–' + BUILT + ' 이어서 · 패배 한 판에 다섯 번까지');
  console.log('첫 통과/재시도 통과/실패/미도달 · 총 패배 · 종료 곳간 % 중앙값 · 실제 플레이 분 중앙값');
  console.log(['전략', ...Array.from({ length: BUILT }, (_, i) => i + 1 + '스테이지')].join(' | '));
  for (const [policy, cols] of Object.entries(summary))
    console.log([policy, ...Object.values(cols).map(r => [r.first, r.retry, r.failed, r.unreached].join('/') +
      ' · ' + r.losses + ' · ' + fmt(r.hp) + ' · ' + fmt(r.minutes))].join(' | '));
  for (const r of runs.filter(r => r.policy === 'single-tower'))
    console.log('한 초소 · 씨앗 ' + r.seed + ' | ' + r.chapters.map(c => c.chapter + '스테이지 ' + c.family + '/' + c.branch).join(' | '));
  console.log('\n씨앗별 결과 (' + BUILT + '스테이지 대장: 막음/놓침/—)');
  for (const policy of Object.keys(summary)) {
    const own = runs.filter(r => r.policy === policy).sort((a, b) => seeds.indexOf(a.seed) - seeds.indexOf(b.seed));
    if (own.length) console.log(policy + ' | ' + own.map(r => {
      const c = r.chapters.find(x => x.chapter === BUILT);
      return r.seed + ': ' + fate(r) + ' · 대장 ' + (!c || c.leader === null ? '—' : c.leader ? '막음' : '놓침');
    }).join(' | '));
  }
  console.log('\n전략 | 목표 | 맞춘 판 | 필요 | ' + BUILT + '스테이지 곳간 중앙값 | 판정');
  for (const c of checks) console.log([c.policy, c.name, c.passed === null ? '—' : c.passed + '/' + c.sample,
    c.needed + '/' + c.sample, fmt(c.barn), c.status].join(' | '));
}

async function runSpringProbe(argv) {
  let names = SPRING_DEFAULT, seeds = [...GATE_SEEDS], json = null;
  for (const arg of argv) {
    const m = /^--(policies|seeds|json)=(.+)$/.exec(arg);
    if (!m) throw Error('2부 대조군 옵션을 확인해 주세요(--policies, --seeds=1,2,…, --json). ' + arg);
    if (m[1] === 'json') json = m[2];
    else if (m[1] === 'seeds') {
      seeds = m[2].split(',').map(Number);
      if (!seeds.every(n => Number.isSafeInteger(n) && n >= 1)) throw Error('씨앗은 1,2,13처럼 양의 정수로 입력해 주세요.');
    } else {
      names = m[2].split(',');
      for (const name of names) if (!SPRING_POLICIES.has(name)) throw Error('2부 대조군에 없는 전략이에요. ' + name);
    }
  }
  await checkMonitor();
  const jobs = names.flatMap(policy => seeds.map(seed => ({ seed, policy, campaign: 'spring' })));
  const runs = await runJobs(new URL(import.meta.url), jobs, { probe: true });
  const report = { schema: 1, rules: RULES_VERSION, campaign: 'spring', seeds, policies: names, runs,
    summary: springSummary(runs, names), checks: springChecks(runs, names) };
  printSpring(report);
  if (json) {
    await mkdir(dirname(json), { recursive: true });
    await writeFile(json, JSON.stringify(report, null, 2) + '\n');
  }
  return report;
}

export async function runStrategyProbe(argv = []) {
  // 3.8.0 봄숲: --campaign=spring plays 2부's control group (above); without it the story probe runs as before.
  if (argv.includes('--campaign=spring')) return runSpringProbe(argv.filter(arg => arg !== '--campaign=spring'));
  if (argv.some(arg => arg.startsWith('--campaign='))) throw Error('--campaign은 spring만 있어요.');
  // --policies=a,b runs a subset (checks for absent policies read n/a).
  const pick = argv.find(arg => arg.startsWith('--policies='));
  const only = pick ? new Set(pick.slice(11).split(',')) : null;
  for (const name of only ?? []) if (!policies.includes(name)) throw Error('없는 전략이에요. ' + name);
  const options = parseOptions(argv.filter(arg => arg !== pick), false);
  await checkMonitor();
  const end = options.chapters.at(-1), jobs = [];
  for (const policy of policies) {
    if (unlock(policy) > end || (only && !only.has(policy))) continue;
    const seeds = isNewbie(policy) ? Math.max(NEWBIE_SEEDS, options.seeds) : options.seeds;
    for (let seed = 1; seed <= seeds; seed++)
      jobs.push({ seed, policy, from: options.from, end: seed <= options.seeds ? end : Math.min(2, end) });
  }
  const runs = await runJobs(new URL(import.meta.url), jobs, { probe: true });
  const report = { schema: 1, rules: RULES_VERSION, options, runs,
    summary: summarize(runs, options), checks: strategyChecks(runs, options), comparison: compareMixed(runs, options) };
  print(report);
  if (options.json) {
    await mkdir(dirname(options.json), { recursive: true });
    await writeFile(options.json, JSON.stringify(report, null, 2) + '\n');
  }
  return report;
}

if (!isMainThread && workerData?.probe) serveJobs(play);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await runStrategyProbe(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
