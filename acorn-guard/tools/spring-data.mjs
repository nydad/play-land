// 3.8.0 봄숲: validate-data's 2부 lines (M2-build §3.7 item 7, P's): the counts behind the written tables of src/data/spring/ and the checks of
// the boards, the stages and the stream. validate-data imports checkSpring() into its PASS line and runs the writers on --spring-legal,
// --stream, --strength and --gifts (each with --write). Pure: it reads the data layer and prices waves through the sim's own functions.
import { readFileSync, writeFileSync } from 'node:fs';
import { MAP } from '../src/data/map.js';
import { ENDLESS_MAP } from '../src/data/endless-forest.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, TRANSFORMS } from '../src/data/enemies.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { SPRING_MAPS, SPRING_LEGAL, SPRING_RESTING, ACT_MEDIAN, THAW_STREAM, CROSSING_PLOT, HEAD_ROAD, ACT_HEADS, SLOTS, MOVES, MOVE_GAP, gatesFor,
  headLength, restingOf, openRoads, actOfStage, movesFrom, movesOf } from '../src/data/spring/layout.js';
import { SPRING_STRENGTH } from '../src/data/spring/standin.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_CHAPTERS, SPRING_GIFTS } from '../src/data/spring/chapters.js';
import { KEPT_STRENGTH, SPRING_TUNING, WRITTEN } from '../src/data/spring/tuning.js';
import { roadHealth, groupCount } from '../src/sim/waves.js';
import { baseBounty } from '../src/sim/economy.js';
import { BUILT_STAGES, countLegal, whyNot } from './spring-legal.mjs';

const RULES = CAMPAIGNS.spring;
const isLeader = id => !!ENEMIES[id]?.boss;
const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;
const firstIndex = (waves, stage) => 1 + waves.slice(0, stage - 1).reduce((n, w) => n + w.length, 0);
// The 1부 rows a 2부 stage is held against: its strength stage's, all of them (stage 1: the five rows the stand-in keeps, w1-w3, w5, w6).
const STAGE1_ROWS = [0, 1, 2, 4, 5];
const strengthRows = st => {
  const k = SPRING_STRENGTH[st - 1], rows = WAVES[k - 1].map((w, j) => ({ w, j }));
  return st === 1 ? rows.filter(({ j }) => STAGE1_ROWS.includes(j)) : rows;
};
// A pricing context: 1부 as played (its roadFactor, its global wave numbers), or 2부 at median heads (every slot's road at its act median, so the
// head scale is 1), normal difficulty.
// 3.9.0: per act (a stage of act 2 is priced at act 2's medians, so its head scale is 1 too).
const MEDIAN_PATHS = new Map(Object.entries(ACT_MEDIAN).map(([act, m]) => [+act, new Map(Object.entries(m).map(([id, length]) => [id, { id, length }]))]));
function winterCtx(k) {
  return { s: { mode: 'story', chapter: k, difficulty: 'normal' }, paths: new Map(MAP.paths.map(p => [p.id, p])), data: { TUNING, WAVES } };
}
function springCtx(st, tuning = SPRING_TUNING) {
  return { s: { mode: 'story', chapter: st, difficulty: 'normal', run: { campaign: 'spring' } }, rules: RULES, paths: MEDIAN_PATHS.get(actOfStage(st)),
    data: { TUNING: tuning, WAVES: SPRING_WAVES, CHAPTERS: SPRING_CHAPTERS } };
}
const ordinary = groups => groups.filter(g => !isLeader(g.enemy));
const sum = totals => Object.values(totals).reduce((a, b) => a + b, 0);

// ---- --strength: chapterHpMul of stages 1-4, so each stage's ordinary health equals its strength stage's (SEQUEL §5; ±10% is the check). ----
export function winterStrength(st) {
  const k = SPRING_STRENGTH[st - 1], c = winterCtx(k), first = firstIndex(WAVES, k);
  return strengthRows(st).reduce((n, { w, j }) => n + sum(roadHealth(c, first + j, ordinary(w.groups))), 0);
}
export function springStrength(st, tuning = SPRING_TUNING) {
  const c = springCtx(st, tuning), first = firstIndex(SPRING_WAVES, st);
  return SPRING_WAVES[st - 1].reduce((n, w, j) => n + sum(roadHealth(c, first + j, ordinary(w.groups))), 0);
}
// The chapterHpMul that prices stage st's ordinary bodies at its strength stage's (bisection: the capped species make it not quite linear).
export function solveStrength(st) {
  const target = winterStrength(st), at = m => springStrength(st, { ...SPRING_TUNING, chapterHpMul: SPRING_TUNING.chapterHpMul.map((v, i) => i === st - 1 ? m : v) });
  let lo = 0.01, hi = 200;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (at(mid) < target) lo = mid; else hi = mid; }
  return round((lo + hi) / 2);
}
export function strengthTable() {
  return BUILT_STAGES.map(st => {
    const winter = winterStrength(st), spring = springStrength(st);
    return { st, k: SPRING_STRENGTH[st - 1], winter: Math.round(winter), spring: Math.round(spring), ratio: spring / winter, written: WRITTEN.chapterHpMul[st - 1], solved: solveStrength(st) };
  });
}

// ---- --gifts: the acorns a stage's opening hands out, so the planned purse at its start is its strength stage's in 1부 (M2-build §3.a.1). ----
// Planned income of a wave: every body's bounty (a transforming animal's litter too) at median heads, normal difficulty, no omen.
function waveIncome(c, index, groups) {
  let n = 0;
  for (const g of groups) {
    if (!ENEMIES[g.enemy]) continue;
    const count = groupCount(c, g, undefined, c.s.chapter), into = TRANSFORMS[g.enemy];
    n += count * (baseBounty(c, g.enemy, index, !!g.elite, 1) + (into ? ENEMIES[g.enemy].ability.children * baseBounty(c, into, index, false, 1) : 0));
  }
  return n;
}
// 1부's planned purse at the start of stage k: start money, every earlier wave's income and the gifts up to k.
export function winterPurse(k) {
  let purse = CHAPTERS[0].startMoney;
  for (let st = 1; st < k; st++) {
    const c = winterCtx(st), first = firstIndex(WAVES, st);
    WAVES[st - 1].forEach((w, j) => { purse += waveIncome(c, first + j, w.groups); });
  }
  for (let st = 2; st <= k; st++) purse += CHAPTERS[st - 1].gift ?? 0;
  return purse;
}
// 2부's before its stage-st gift: start money, the earlier stages' income at median heads and the earlier gifts (`gifts`: stage → acorns).
export function springPurse(st, gifts = SPRING_GIFTS) {
  let purse = SPRING_CHAPTERS[0].startMoney;
  for (let s = 1; s < st; s++) {
    const c = springCtx(s), first = firstIndex(SPRING_WAVES, s);
    SPRING_WAVES[s - 1].forEach((w, j) => { purse += waveIncome(c, first + j, w.groups); });
    if (s >= 2) purse += gifts[s] ?? 0;
  }
  return purse;
}
// 1부's own stage-2 and stage-3 gifts are the stage-2 floor (2부 stage 2 skips 1부 stage 2's whole income); later stages are never negative.
export const GIFT_FLOOR = Object.freeze({ 2: (CHAPTERS[1].gift ?? 0) + (CHAPTERS[2].gift ?? 0) });
export function solveGifts() {
  const gifts = {};
  for (const st of BUILT_STAGES.slice(1)) gifts[st] = Math.max(GIFT_FLOOR[st] ?? 0, Math.round(winterPurse(SPRING_STRENGTH[st - 1]) - springPurse(st, gifts)));
  return gifts;
}
export function giftTable() {
  const solved = solveGifts();
  return BUILT_STAGES.slice(1).map(st => ({ st, k: SPRING_STRENGTH[st - 1], winter: Math.round(winterPurse(SPRING_STRENGTH[st - 1])),
    before: Math.round(springPurse(st)), written: SPRING_GIFTS[st], solved: solved[st] }));
}

// ---- --stream: THAW_STREAM's constraints and CROSSING_PLOT (M2-build §3.2). ----
const segX = (a, b, c, d) => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, x: a[0] + r[0] * t, z: a[1] + r[1] * t } : null;
};
const pathOf = id => SPRING_MAPS.ew.paths.find(p => p.id === id);
// A head's own stretch: mouth to its first merge with a head of another road (where the two lines meet within 0.3 m). A head of the same road is
// never open with it (Nx runs into N's mouth, Es into E's), so it does not end the stretch: the two share their road's crossing.
function ownLength(id) {
  const pts = pathOf(id).points, others = Object.values(ACT_HEADS[1]).flat().filter(o => HEAD_ROAD[o] !== HEAD_ROAD[id]).map(o => pathOf(o).points);
  let along = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= len; d += 0.05) {
      const x = ax + (bx - ax) * d / len, z = az + (bz - az) * d / len;
      if (others.some(o => o.some(([ox, oz], j) => j && near(x, z, o[j - 1], [ox, oz]) < 0.05))) return along + d;
    }
    along += len;
  }
  return along;
}
function near(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], dd = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / dd));
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
}
// Where the stream crosses head `id`: [{x, z, along}] in metres from its mouth.
export function crossingsOf(id) {
  const pts = pathOf(id).points, out = [];
  let along = 0;
  for (let i = 1; i < pts.length; i++) {
    for (const line of THAW_STREAM) for (let j = 1; j < line.length; j++) {
      const hit = segX(pts[i - 1], pts[i], line[j - 1], line[j]);
      if (hit && !out.some(o => Math.hypot(o.x - hit.x, o.z - hit.z) < 0.5)) out.push({ x: hit.x, z: hit.z, along: along + hit.t * Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) });
    }
    along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return out;
}
const ANSWER = 4.5, MOUTH_GAP = 6, DOOR_GAP = 6, APART = 10;
// The legal combinations that open head `id`, per board and stage: [{order, stage, heads}].
const opening = id => ['ew', 'we'].flatMap(order => BUILT_STAGES.flatMap(stage => SPRING_LEGAL[order][stage].filter(h => Object.values(h).includes(id)).map(heads => ({ order, stage, heads }))));
// The site answering a crossing on a combination: open by the stage, not resting under the heads, within ANSWER m (nearest first).
function answers(cross, { order, stage, heads }) {
  const resting = restingOf(order, stage, heads), map = SPRING_MAPS[order];
  return map.plots.filter(p => p.chapter <= stage && !resting.includes(p.id) && Math.hypot(p.x - cross.x, p.z - cross.z) <= ANSWER + 1e-9)
    .sort((a, b) => Math.hypot(a.x - cross.x, a.z - cross.z) - Math.hypot(b.x - cross.x, b.z - cross.z));
}
export function streamTable() {
  const heads = Object.values(ACT_HEADS[1]).flat(), door = pathOf('N').points.at(-1);
  return heads.map(id => {
    const list = crossingsOf(id), own = ownLength(id), mouth = pathOf(id).points[0], x = list[0];
    const combos = opening(id), answered = x ? combos.map(combo => answers(x, combo)[0]?.id ?? null) : [];
    const nearest = x ? [...ENDLESS_MAP.plots].sort((a, b) => Math.hypot(a.x - x.x, a.z - x.z) - Math.hypot(b.x - x.x, b.z - x.z))[0] : null;
    return { id, count: list.length, at: x ? x.along / own : null, own, mouth: x ? Math.hypot(x.x - mouth[0], x.z - mouth[1]) : null,
      door: x ? Math.hypot(x.x - door[0], x.z - door[1]) : null, x, answered, plot: answered.find(Boolean) ?? nearest?.id ?? null,
      nearest: nearest && x ? Math.hypot(nearest.x - x.x, nearest.z - x.z) : null };
  });
}
// En's crossing has no site within 4.5 m on any board (its nearest, E1, is 6.0 m off): the brief's known exemption until track (a) moves the points.
export const STREAM_EXEMPT = Object.freeze(['En']);
export function checkStream(rows = streamTable()) {
  const errors = [], byId = new Map(rows.map(r => [r.id, r]));
  for (const r of rows) {
    const name = 'spring stream ' + r.id;
    if (r.count !== 1) { errors.push(name + ': crosses ' + r.count + ' times'); continue; }
    if (r.at < 0.3 - 1e-9 || r.at > 0.7 + 1e-9) errors.push(name + ': crossing at ' + Math.round(r.at * 100) + '% of its own stretch');
    if (r.mouth < MOUTH_GAP) errors.push(name + ': crossing ' + r.mouth.toFixed(1) + ' m from its mouth');
    if (r.door < DOOR_GAP) errors.push(name + ': crossing ' + r.door.toFixed(1) + ' m from the barn door');
    if (!STREAM_EXEMPT.includes(r.id) && r.answered.some(a => !a)) errors.push(name + ': a legal board leaves the crossing unanswered');
    if (CROSSING_PLOT[r.id] !== r.plot) errors.push(name + ': CROSSING_PLOT is ' + CROSSING_PLOT[r.id] + ', the count says ' + r.plot);
  }
  if (!MAP.plots.some(p => p.id === CROSSING_PLOT.N && p.chapter === 1)) errors.push('spring stream N: its answering site is not a stage-1 site');
  for (const order of ['ew', 'we']) for (const stage of BUILT_STAGES) for (const heads of SPRING_LEGAL[order][stage]) {
    const open = Object.values(heads).map(id => byId.get(id)?.x).filter(Boolean);
    for (let i = 0; i < open.length; i++) for (let j = i + 1; j < open.length; j++) {
      const a = open[i], b = open[j];
      if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) > 1e-6 && Math.hypot(a.x - b.x, a.z - b.z) < APART) errors.push('spring stream ' + order + ' stage ' + stage + ' ' + Object.values(heads).join('/') + ': crossings within ' + APART + ' m');
    }
  }
  return [...new Set(errors)];
}

// ---- The boards and the stages. ----
// 3.9.0: 솔숲 opens five sites at stage 5 (G1-G5), 꽃밭 five at 9 (R1-R5). 4.0.0: 풍차 언덕 two at 13 (P1, P2).
const OPEN_PLOTS = { ew: [12, 19, 21, 23, 28, 28, 28, 28, 33, 33, 33, 33, 35, 35, 35, 35], we: [12, 14, 21, 23, 28, 28, 28, 28, 33, 33, 33, 33, 35, 35, 35, 35] };
// A 2부 row is ENDLESS_MAP's with its stage in `chapter` (the endless opening wave, `from`, has no meaning on a stage board).
const rowKey = r => JSON.stringify(Object.keys(r).filter(k => k !== 'chapter' && k !== 'from').sort().map(k => [k, r[k]]));
const sameRow = (a, b) => rowKey(a) === rowKey(b);
export function checkBoards() {
  const errors = [], gone = new Set(['SE', 'SEb', 'T1', 'T2', 'southEast']);
  const gates = gatesFor(MAP.regions);
  if (JSON.stringify(gates) !== JSON.stringify(MAP.barricades.map(({ chapter, x, z, len, yaw }) => ({ chapter, x, z, len, yaw }))))
    errors.push('spring boards: gatesFor(MAP.regions) is not MAP.barricades');
  for (const order of ['ew', 'we']) {
    const map = SPRING_MAPS[order], name = 'spring board ' + order;
    for (const key of ['paths', 'plots', 'burrows']) {
      const id = key === 'burrows' ? 'pathId' : 'id', want = ENDLESS_MAP[key].filter(r => !gone.has(r[id]));
      if (map[key].length !== want.length || map[key].some((r, i) => r[id] !== want[i][id] || !sameRow(r, want[i]))) errors.push(name + ': ' + key + ' differ from ENDLESS_MAP beyond their stages');
    }
    for (const key of Object.keys(ENDLESS_MAP)) if (!['paths', 'plots', 'burrows', 'regions', 'crateSpots', 'barricades'].includes(key) && map[key] !== ENDLESS_MAP[key])
      errors.push(name + ': ' + key + ' is not ENDLESS_MAP\'s');
    const regions = ENDLESS_MAP.regions.filter(r => !gone.has(r.id));
    if (map.regions.length !== regions.length || map.regions.some((r, i) => JSON.stringify(r.rect) !== JSON.stringify(regions[i].rect))) errors.push(name + ': regions differ from ENDLESS_MAP beyond their stages');
    for (const stage of BUILT_STAGES) {
      const open = map.plots.filter(p => p.chapter <= stage).length;
      if (open !== OPEN_PLOTS[order][stage - 1]) errors.push(name + ' stage ' + stage + ': ' + open + ' open sites, not ' + OPEN_PLOTS[order][stage - 1]);
      for (const heads of SPRING_LEGAL[order][stage]) {
        const roads = new Set(Object.values(heads).map(id => HEAD_ROAD[id]));
        if (roads.size > 4 || roads.size !== Object.keys(heads).length) errors.push(name + ' stage ' + stage + ': ' + Object.values(heads).join('/') + ' is not one head a road');
        if (JSON.stringify([...roads].sort()) !== JSON.stringify(openRoads(order, stage).sort())) errors.push(name + ' stage ' + stage + ': the open roads are not the slots opened');
      }
      // Woods never close: a region open at a stage stays open at the next (its chapter is a stage, so it does by construction; checked anyway).
      const woods = map.regions.filter(r => r.id);
      if (woods.some(r => r.chapter <= stage) && stage < 5) errors.push(name + ' stage ' + stage + ': a wood opens in act 1');
    }
  }
  return errors;
}
// Newness: every stage brings a new road and at least one new thing; no wave of stages 1-4 holds two of a new friend, a guest's first wave, the
// visit, the event or the finale (M2-build §2 invariant 9). In P's stand-ins the new things are the debuts and the finale.
export function checkNewness(chapters = SPRING_CHAPTERS, waves = SPRING_WAVES) {
  const errors = [], seen = new Set();
  for (const st of BUILT_STAGES) {
    const row = chapters[st - 1], list = waves[st - 1];
    // 3.9.0: from stage 5 every slot is open; the deal and the act's own things are the stage's news.
    if (st <= 4 && (row.newPaths.length !== 1 || row.newPaths[0] !== SLOTS[st - 1])) errors.push('spring stage ' + st + ': opens ' + row.newPaths.join(',') + ', not slot ' + SLOTS[st - 1]);
    if (st > 4 && row.newPaths.length) errors.push('spring stage ' + st + ': opens ' + row.newPaths.join(',') + ' after every slot is open');
    list.forEach((w, i) => {
      const things = [];
      // New friends count once a wave (the briefing and the codex meet them together); the other things each once.
      const fresh = [...new Set(w.groups.filter(g => !isLeader(g.enemy) && !seen.has(g.enemy)).map(g => g.enemy))];
      if (fresh.length) things.push('new ' + fresh.join('+'));
      if (row.visit === i + 1) things.push('visit');
      if (row.event === i + 1) things.push('event');
      if (i === list.length - 1) things.push('finale');
      if (things.length > 1) errors.push('spring stage ' + st + ' wave ' + (i + 1) + ': ' + things.join(', '));
      for (const g of w.groups) if (!isLeader(g.enemy)) seen.add(g.enemy);
    });
  }
  return errors;
}
// 4.0.0 풍차 언덕: the burrow moves (layout.js MOVES, movesFrom). For every stage with moves, both boards, every legal deal and both first roads: the
// waves are MOVES', each move board is legal (whyNot) and rests no site outside SPRING_RESTING, each moves its road's mouth MOVE_GAP m or more,
// and only that road's head changes. Then seeds 1-200 deal their moves without a throw (movesOf).
const MOUTH = new Map(ENDLESS_MAP.burrows.map(b => [b.pathId, b]));
export function checkMoves() {
  const errors = [];
  for (const stage of Object.keys(MOVES).map(Number)) for (const order of ['ew', 'we']) for (const deal of SPRING_LEGAL[order][stage] ?? []) for (const first of ['E', 'S']) {
    const name = 'spring moves ' + order + ' stage ' + stage + ' ' + Object.values(deal).join('/') + ' first ' + first;
    let moves;
    try { moves = movesFrom(order, stage, deal, first); } catch { errors.push(name + ': no legal move'); continue; }
    if (JSON.stringify(moves.map(m => m.wave)) !== JSON.stringify(MOVES[stage])) errors.push(name + ': waves ' + moves.map(m => m.wave).join(',') + ', not MOVES\'');
    let heads = deal;
    for (const m of moves) {
      const why = whyNot(order, stage, m.heads), gap = Math.hypot(MOUTH.get(m.from).x - MOUTH.get(m.to).x, MOUTH.get(m.from).z - MOUTH.get(m.to).z);
      if (why) errors.push(name + ' wave ' + m.wave + ': ' + why);
      if (gap < MOVE_GAP - 1e-6) errors.push(name + ' wave ' + m.wave + ': the mouth moves ' + gap.toFixed(2) + ' m');
      const changed = SLOTS.filter(slot => heads[slot] !== m.heads[slot]);
      if (changed.length !== 1 || heads[changed[0]] !== m.from || m.heads[changed[0]] !== m.to || HEAD_ROAD[m.to] !== m.road) errors.push(name + ' wave ' + m.wave + ': not one move of road ' + m.road);
      const rest = restingOf(order, stage, m.heads).filter(id => !SPRING_RESTING[order][stage].includes(id));
      if (rest.length) errors.push(name + ' wave ' + m.wave + ': rests ' + rest.join(',') + ' outside SPRING_RESTING');
      heads = m.heads;
    }
  }
  for (let seed = 1; seed <= 200; seed++) for (const stage of Object.keys(MOVES).map(Number)) {
    try { movesOf(seed, stage); } catch { errors.push('spring moves seed ' + seed + ' stage ' + stage + ': throws'); }
  }
  return errors;
}
export function checkSpring() {
  const errors = [], count = countLegal();
  for (const order of ['ew', 'we']) for (const stage of BUILT_STAGES) {
    if (JSON.stringify(count.legal[order][stage]) !== JSON.stringify(SPRING_LEGAL[order][stage])) errors.push('spring legal ' + order + ' stage ' + stage + ': rerun --spring-legal --write');
    if (JSON.stringify(count.resting[order][stage]) !== JSON.stringify(SPRING_RESTING[order][stage])) errors.push('spring resting ' + order + ' stage ' + stage + ': rerun --spring-legal --write');
  }
  for (const act of Object.keys(count.medians)) if (JSON.stringify(count.medians[act]) !== JSON.stringify(ACT_MEDIAN[act])) errors.push('spring ACT_MEDIAN ' + act + ': rerun --spring-legal --write');
  for (const r of strengthTable()) {
    if (Math.abs(r.ratio - 1) > 0.1) errors.push('spring strength stage ' + r.st + ': ordinary health ' + Math.round(r.ratio * 100) + '% of 1부 stage ' + r.k + '\'s (rerun --strength --write)');
  }
  for (const r of giftTable()) if (r.written !== r.solved) errors.push('spring gift stage ' + r.st + ': written ' + r.written + ', the count says ' + r.solved + ' (rerun --gifts --write)');
  return [...errors, ...checkBoards(), ...checkNewness(), ...checkStream(), ...checkMoves()];
}

// ---- Writers: each rewrites one marked block in place (the block's first and last lines are found by the names they hold). ----
const fileOf = rel => new URL('../src/data/spring/' + rel, import.meta.url);
function rewrite(rel, from, to, text) {
  const file = fileOf(rel), src = readFileSync(file, 'utf8'), a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw Error(rel + ': block ' + from + ' not found');
  writeFileSync(file, src.slice(0, a) + text + src.slice(b + to.length));
}
const tableJs = (legal, pad = '  ') => '{\n' + ['ew', 'we'].map(order => pad + order + ': {\n' + BUILT_STAGES.map(st => pad + '  ' + st + ': ' +
  JSON.stringify(legal[order][st]).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=[{'\w])/g, ', ').replace(/{(?=\w)/g, '{ ').replace(/'}/g, "' }") + ',').join('\n') + '\n' + pad + '},').join('\n') + '\n}';
export function writeLegal() {
  const count = countLegal();
  rewrite('layout.js', 'export const SPRING_LEGAL = deepFreeze(', '});\n', 'export const SPRING_LEGAL = deepFreeze(' + tableJs(count.legal).slice(0, -1) + '});\n');
  rewrite('layout.js', 'export const SPRING_RESTING = deepFreeze(', '});\n', 'export const SPRING_RESTING = deepFreeze({\n' + ['ew', 'we'].map(order => '  ' + order + ': { ' +
    BUILT_STAGES.map(st => st + ': ' + JSON.stringify(count.resting[order][st]).replace(/"/g, "'").replace(/,/g, ', ')).join(', ') + ' },').join('\n') + '\n});\n');
  rewrite('layout.js', 'export const ACT_MEDIAN = Object.freeze(', ') });\n', 'export const ACT_MEDIAN = Object.freeze({ ' + Object.entries(count.medians).map(([act, m]) =>
    act + ': Object.freeze({ ' + Object.entries(m).map(([k, v]) => k + ': ' + v).join(', ') + ' })').join(',\n  ') + ' });\n');
}
export function writeStream() {
  const rows = streamTable();
  rewrite('layout.js', 'export const CROSSING_PLOT = Object.freeze(', '});\n', 'export const CROSSING_PLOT = Object.freeze({ ' +
    rows.map(r => r.id + ": '" + r.plot + "'").join(', ') + ' });\n');
}
export function writeStrength() {
  // 3.9.0: act 1 is frozen (its four were tuned inside the ±10% window by hand, M2's balance); only stages 5 on are solved, but for KEPT_STRENGTH.
  // 4.0.0: acts 1-3 are frozen as 3.9.0 wrote them (stages 1-12 kept); only act 4 and stage 16 are solved, but for KEPT_STRENGTH.
  const solved = BUILT_STAGES.map(st => st <= 12 || KEPT_STRENGTH.includes(st) ? WRITTEN.chapterHpMul[st - 1] : solveStrength(st));
  rewrite('tuning.js', 'export const WRITTEN = Object.freeze(', '});\n', 'export const WRITTEN = Object.freeze({ chapterHpMul: Object.freeze([' + solved.join(', ') + ']) });\n');
}
export function writeGifts() {
  const gifts = solveGifts();
  rewrite('chapters.js', 'export const SPRING_GIFTS = Object.freeze(', '});\n', 'export const SPRING_GIFTS = Object.freeze({ ' +
    Object.entries(gifts).map(([k, v]) => k + ': ' + v).join(', ') + ' });\n');
}
// The report validate-data prints for a spring flag.
export function report(flag) {
  if (flag === 'strength') for (const r of strengthTable())
    console.log('spring stage %d (strength %d): 1부 %d, 2부 %d (%s%%), chapterHpMul written %s, solved %s', r.st, r.k, r.winter, r.spring, (r.ratio * 100).toFixed(1), r.written, r.solved);
  if (flag === 'gifts') for (const r of giftTable())
    console.log('spring stage %d (strength %d): 1부 purse %d, 2부 before the gift %d, gift written %s, solved %s', r.st, r.k, r.winter, r.before, r.written, r.solved);
  if (flag === 'stream') for (const r of streamTable())
    console.log('stream %s: %d crossing(s)%s', r.id, r.count, r.x ? ' at ' + (r.at * 100).toFixed(0) + '% of ' + r.own.toFixed(1) + ' m, ' + r.mouth.toFixed(1) +
      ' m from its mouth, ' + r.door.toFixed(1) + ' m from the door, answered by ' + (r.answered.map(a => a ?? '-').join('/') || '-') + ', plot ' + r.plot +
      (STREAM_EXEMPT.includes(r.id) ? ' (exempt: nearest ' + r.nearest.toFixed(1) + ' m)' : '') : '');
  if (flag === 'spring-legal') {
    const count = countLegal();
    for (const order of ['ew', 'we']) for (const st of BUILT_STAGES) console.log('legal %s stage %d: %d of %d, resting %s', order, st, count.legal[order][st].length,
      count.all[order][st].length, count.resting[order][st].join(',') || '-');
    for (const act of Object.keys(count.medians)) console.log('ACT_MEDIAN %s:', act, JSON.stringify(count.medians[act]));
  }
}
