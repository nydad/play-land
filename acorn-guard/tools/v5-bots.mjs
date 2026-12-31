// 5.0.0 봇: 공개 명령만 쓴다 (setMove, cmd, buildOptions, towerInfo). 1초마다 한 번 생각한다.
//   plan  { build: [[터, 종류, 2단?, 3단?], ...], ... } 순서대로 짓고 진화한다.  random: true 아무거나.  links: false 완성형을 이음 없이 바란다(못 연다).
import { createSim } from '../src/sim/index.js';
import { V5_GROW } from '../src/data/v5/grow.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_TOWERS, V5_FORMS } from '../src/data/v5/towers.js';

export const DT = 1 / 30;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// roll: 'early' 지나는 놈이 여섯이면 굴린다, 'late' 우두머리가 지날 때(아니면 곳간 45 아래에서), false 안 쓴다. fell: 'E' | 'W', 없으면 초소가 얇은 쪽을 막는다. mound: 두더지 왕을 흙더미에서 막는다. guard: 예고를 보고 받아친다 (돌진과 가시밭 앞에 꿀, 앉은 까마귀 왕 밑의 바위).
// kit: 공방에서 들고 온 것 (data/v5/shop.js kitOf). stay: 이기면 더 버티기. limit을 넉넉히 준다.
// vary, night(0~5): 바뀐 판과 밤. log.steps는 script()가 그대로 되풀이할 수 있는 차례다.
// draft: 비법 셋 가운데 'random' 아무거나, 'good' 판에 맞는 것, 수 k면 늘 k번째, false면 안 고른다. 'force:id'는 처음 두 번을 그 장 두 겹으로 바꿔 들고 나머지는 안 고른다 (한 장의 힘을 재는 자). brace: 새로 살 것이 없고 도토리가 넉넉하면 제일 싼 완성형을 덧대러 간다.
// soak: 곳간을 이만큼 크게 두고 끝까지 간다. log.leak이 새어 나간 양이다: 이기고 지는 것보다 촘촘해서 장 하나, 물건 하나의 힘을 스무 판 남짓으로 견줄 수 있다. 마지막 종과 '진다'는 안 온다.
// think(s, sim, bag): 다음 할 일 하나 { plotId, cmd } 또는 null. 기다리는 동안 대장은 도둑을 쫓거나 초소를 받친다.
export function play({ stage, seed = 1, think, skills = true, chase = true, early = false, risk = 0, roll = 'early', fell = null, mound = false, guard = false, vary = 0, night = false, limit = 900, data = null, watch = null, draft = 'random', brace = false, first = false, time = null, kit = null, stay = false, soak = 0 }) {
  const sim = createSim({ campaign: 'v5', stage, seed, nearTowers: true, manualUpgrade: true, autoBuild: false, holdIntro: false, data, vary, night, first, kit }), cards = rng(seed * 104729 + stage);
  const s = sim.state, bag = { rand: rng(seed * 7919 + stage), plots: new Map(s.plots.map(p => [p.id, p])), links: new Map() };
  for (const p of s.plots) bag.links.set(p.id, []);
  for (const [a, b] of s.links) { bag.links.get(a).push(b); bag.links.get(b).push(a); }
  const log = { stage, seed, branchCan: null, branchAt: null, finaleWave: null, finales: 0, resos: 0, lostOrdinary: 0, lostBoss: 0, spilled: 0, sets: [], steps: [], open: 0, thieves: 0, back: 0, spent: 0, forms: [], rejects: {}, waveBarn: [] };
  sim.cmd({ type: 'skipIntro' }); if (soak) s.barn.hp = s.barn.maxHp = soak;
  let warned = null, job = null, next = 0, target = null, stuck = 0, side = 1, last = [0, 0];
  for (let tick = 0; s.phase !== 'lost' && s.t < limit; tick++) {
    // stay: 이기면 더 버티기로 간다. log.won은 이긴 때의 것이고 log.climb은 다 막은 웨이브다.
    if (s.phase === 'chapterClear') { if (!stay) break; log.cleared = { t: Math.round(s.t), barn: Math.round(s.barn.hp) }; sim.cmd({ type: 'stay' }); }
    if (log.branchCan === null && s.towers.some(t => t.level === 1 && s.money >= Math.min(...Object.values(V5_TOWERS[t.type].forms).filter(f => f.stage === 2).map(f => f.cost)))) log.branchCan = s.t;
    // 돌진이나 가시밭이 시작한 바로 뒤 손이 닿으면 꿀단지를 던진다.
    const hit = guard && warned && s.t < warned.until ? s.enemies.find(x => x.id === warned.id) : null;
    if (hit && !s.hero.honeyCd && s.t >= warned.at && Math.hypot(hit.x - s.hero.x, hit.z - s.hero.z) < 5.5) sim.cmd({ type: 'honey', targetId: hit.id });
    if (s.grow.draft && draft !== false) pickSecret(sim, draft, cards);
    if (s.t >= next) {
      next = s.t + 1;
      if (s.risk?.kind === 'pines') sim.cmd({ type: 'fell', side: fell ?? weakSide(s, sim.map, bag) });
      else if (s.risk) sim.cmd({ type: 'risk', pick: typeof risk === 'function' ? risk(s, bag) : risk });
      if (roll && s.set?.state === 'ready' && rollNow(s, roll)) job = { plotId: s.set.plotId, cmd: { type: 'roll' } };
      job ??= think(s, sim, bag);
      if (job && job.idle) job = null;
      // 새로 살 것이 없으면 제일 싼 덧대기를 하러 간다. 마지막 두 웨이브에서는 있는 대로, 그 앞에서는 넉넉할 때만. brace 'wise': 다음 초소나 진화를 모으는 중(bag.saving)이면 그 돈을 안 깬다. 마지막 웨이브에서만 턴다.
      if (!job && brace && !(brace === 'wise' && bag.saving && s.wave.latest < 7)) { const t = s.towers.filter(x => x.braceCost).sort((x, y) => x.braceCost - y.braceCost)[0]; if (t && s.money >= t.braceCost * (s.wave.latest >= 6 ? 1 : 1.6)) job = { plotId: t.plotId, cmd: { type: 'brace' } }; }
      if (skills && s.phase === 'wave') {
        const near = s.enemies.filter(e => Math.hypot(e.x - s.hero.x, e.z - s.hero.z) < 6).length;
        if (!s.hero.honeyCd && !(guard && s.bosses.length) && (near >= 5 || s.bosses.length && near)) sim.cmd({ type: 'honey' });
        if (s.hero.ultReady && s.hero.logPreview && (s.hero.logPreview.boss || s.hero.logPreview.count >= 4)) sim.cmd({ type: 'ult' });
      }
      if (early && s.wave.canCall && s.wave.nextIn !== null && s.phase === 'countdown' && !job) sim.cmd({ type: 'callWave' });
      // 할 일이 없으면: 도둑이 있으면 쫓고, 없으면 가장 앞선 적 가까운 초소를 받친다.
      target = null;
      if (!job) {
        const thief = chase && s.enemies.filter(e => e.home).sort((a, b) => Math.hypot(a.x - s.hero.x, a.z - s.hero.z) - Math.hypot(b.x - s.hero.x, b.z - s.hero.z))[0];
        if (thief) target = { x: thief.x, z: thief.z, r: 3 };
        else if (s.towers.length) {
          const lead = s.enemies.filter(e => e.hp > 0 && !e.home).sort((a, b) => b.d - a.d)[0];
          const score = t => (lead ? Math.hypot(t.x - lead.x, t.z - lead.z) : 0) - t.level * 2;
          const t = [...s.towers].sort((a, b) => score(a) - score(b))[0];
          target = { x: t.x, z: t.z, r: 1.7 };
        }
      }
    }
    if (hit && !s.hero.honeyCd) target = { x: hit.x, z: hit.z, r: 3 };
    if (job) { const p = bag.plots.get(job.plotId); target = { x: p.x, z: p.z, r: 1.6 }; }
    if (mound && s.set?.state === 'open' && s.enemies.some(e => e.type === 'moleking' && e.pathId === 'E' && e.d > 22 && e.d < 48)) target = { x: s.set.x, z: s.set.z, r: 1 };
    if (target) {
      const dx = target.x - s.hero.x, dz = target.z - s.hero.z, d = Math.hypot(dx, dz);
      if (d > target.r) {
        // 막히면 옆으로 돈다.
        if (tick % 15 === 0) { stuck = Math.hypot(s.hero.x - last[0], s.hero.z - last[1]) < 0.3 ? stuck + 1 : 0; last = [s.hero.x, s.hero.z]; if (stuck && stuck % 6 === 0) side = -side; }
        const turn = stuck ? side * 1.2 : 0, cs = Math.cos(turn), sn = Math.sin(turn);
        sim.setMove((dx * cs - dz * sn) / d, (dx * sn + dz * cs) / d);
      } else { sim.setMove(0, 0); stuck = 0; }
    } else sim.setMove(0, 0);
    if (job && s.hero.padPlotId === job.plotId) {
      const out = sim.cmd({ ...job.cmd, plotId: job.plotId });
      if (!out.ok) log.rejects[out.reason] = (log.rejects[out.reason] ?? 0) + 1;
      if (out.ok && (job.cmd.type === 'build' || job.cmd.type === 'evolve')) log.steps.push([job.plotId, job.cmd.family ?? job.cmd.form]);
      job.done?.(out); job = null; next = Math.min(next, s.t + 0.5);
    }
    if (time) { const a = performance.now(); sim.step(DT); time(performance.now() - a, s.enemies.length); } else sim.step(DT);
    for (const e of sim.drainEvents()) {
      if (e.type === 'evolve') { log.forms.push([e.form, Math.round(s.t), s.wave.latestIndex + 1]); if (e.level === 2) log.branchAt ??= s.t; else { log.finales++; log.finaleWave ??= s.wave.latestIndex + 1; } }
      else if (e.type === 'sackLost') log.lostOrdinary += e.value;
      else if (e.type === 'leak') log.lostBoss += e.bite;
      else if (e.type === 'thief') log.thieves++;
      else if (e.type === 'sackBack') { log.back++; log.lostOrdinary += e.spilled; log.spilled += e.spilled; }
      else if (e.type === 'set') log.sets.push(e.state + (e.side ?? ''));
      else if (e.type === 'bossDown') (log.bossLife ??= []).push(Math.round(s.t - log.bossAt[e.id]));
      else if (e.type === 'spawn' && e.boss) (log.bossAt ??= {})[e.id] = s.t;
      else if (e.type === 'bossPhase' && (e.phase === 2 || e.move === 'ram' || e.move === 'tunnel')) log.phase2 = true;
      else if (e.type === 'bossOpen') log.open++;
      else if (e.type === 'bossTell' && e.line && (e.move === 'charge' || e.move === 'thorns')) warned = { id: e.id, at: s.t + e.t + 0.1, until: s.t + e.t + 2.2 };
      else if (e.type === 'waveClear') log.waveBarn.push(Math.round(s.barn.hp));
      watch?.(e, s, sim);
    }
  }
  if (soak) log.leak = Math.round(soak - s.barn.hp);
  log.won = s.phase === 'chapterClear' || !!log.cleared; log.climb = s.grow.climb?.best ?? null; log.barn = Math.round(s.barn.hp); log.wave = s.wave.latestIndex + 1; log.t = Math.round(s.t); log.medals = s.medals;
  log.resos = s.towers.filter(t => t.reso).length; log.spent = s.towers.reduce((n, t) => n + t.invested, 0); log.money = s.money;
  log.towers = s.towers.map(t => ({ plot: t.plotId, type: t.type, form: t.form, level: t.level, reso: t.reso, kills: t.kills, dmg: Math.round(t.dmgDealt) }));
  return log;
}

function pickSecret(sim, how, cards) {
  const g = sim.state.grow, { options } = g.draft;
  if (typeof how === 'string' && how.startsWith('force:')) {
    const id = how.slice(6), rank = (g.held.find(h => h.id === id)?.rank ?? 0) + 1;
    if (rank > 2) return;
    options[0] = { id, rank, mate: null, lack: null }; sim.cmd({ type: 'draft', pick: 0 }); return;
  }
  sim.cmd({ type: 'draft', pick: how === 'random' ? Math.floor(cards() * 3) : how === 'good' ? options.map((o, i) => [worth(sim.state, o), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1] : how });
}
// 잘 고르는 사람: 못 쓰는 장은 피하고, 센 장과 어울리는 장을 먼저 본다.
function worth(s, o) {
  if (o.gift) return o.gift === 'barn' ? (s.barn.hp < 70 ? 6 : 1) : 2;
  return (GOOD[o.id] ?? 1) * (o.rank === 2 ? 0.8 : 1) + (o.mate ? 1 : 0) - (o.lack ? 9 : 0);
}
const GOOD = { relay: 5, popsack: 5, shatter: 5, boil: 5, throw: 4.5, momentum: 4, sticky: 3.5, trapjam: 3, twopots: 3, fuel: 3, static: 1.5, birdfall: 1, steam: 1 };   // v5-gates --only=force로 잰 차례

const legGap = (e, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((e.x - a[0]) * dx + (e.z - a[1]) * dz) / len)); return Math.hypot(e.x - a[0] - t * dx, e.z - a[1] - t * dz); };
function rollNow(s, how) {
  const way = V5_STAGES[s.stage5 - 1].set.way, near = s.enemies.filter(e => e.hp > 0 && !e.flying && !e.hidden && legGap(e, way.at(-2), way.at(-1)) < 3.5), boss = near.some(e => e.boss);
  // 바위는 앉은 까마귀 왕 밑에서 굴린다.
  const seat = s.enemies.some(e => e.type === 'crowking' && !e.flying && Math.hypot(e.x - s.set.x, e.z - s.set.z) < 1);
  return seat || boss || near.length >= 6 && (how === 'early' ? s.wave.latestIndex >= 3 : s.barn.hp < 45);
}
// 소나무: 초소가 덜 보는 쪽을 막는다.
function weakSide(s, map, bag) {
  const seen = { E: 0, W: 0 };
  for (const t of s.towers) { const c = cover(map, bag.plots.get(t.plotId)); map.paths.forEach((p, i) => { if (p.id in seen) seen[p.id] += c[i] * t.level; }); }
  return seen.E <= seen.W ? 'E' : 'W';
}
const byPlot = (s, id) => s.towers.find(t => t.plotId === id);
const linked = (s, bag, id) => bag.links.get(id).map(q => byPlot(s, q)).filter(Boolean);
const costOf = (sim, plotId, family) => sim.buildOptions(plotId).find(o => o.family === family).cost;

// 정한 차례대로: steps = [[plotId, 종류 또는 form], ...]. 한 칸을 못 하면(돈) 기다린다. 거절되면 건너뛴다.
export function script(steps, { every = null } = {}) {
  let at = 0;
  return (s, sim) => {
    for (; at < steps.length; at++) {
      const [plotId, what] = steps[at], t = byPlot(s, plotId), form = V5_FORMS[what];
      if (!form) {
        if (t) continue;
        if (s.money < costOf(sim, plotId, what)) return null;
        return { plotId, cmd: { type: 'build', family: what }, done: out => { if (out.ok || out.reason !== 'money') at++; } };
      }
      if (!t || t.type !== form.family || t.level >= form.stage) continue;
      const row = sim.towerInfo(t.id).evolve.find(e => e.id === what);
      if (!row || row.reason === 'unique' || row.reason === 'needsNeighbour') continue;
      if (row.reason === 'money') return null;
      return { plotId, cmd: { type: 'evolve', form: what }, done: out => { if (out.ok || out.reason !== 'money') at++; } };
    }
    return every?.(s, sim) ?? null;
  };
}

// 터의 값: 1단 사거리 7에 드는 길의 길이 (높은 터 1.35배). sites 'good' | 'bad'.
const chord = (path, p, r) => { let n = 0; for (let i = 1; i < path.points.length; i++) { const [ax, az] = path.points[i - 1], [bx, bz] = path.points[i], len = Math.hypot(bx - ax, bz - az); for (let k = 0.25; k < len; k += 0.5) if (Math.hypot(ax + (bx - ax) * k / len - p.x, az + (bz - az) * k / len - p.z) <= r) n += 0.5; } return n; };
const COVER = new Map();
export function cover(map, p) {
  const key = map.plots.length + p.id + p.x + p.z;
  if (!COVER.has(key)) COVER.set(key, map.paths.map(path => chord(path, p, p.high ? 9.4 : 7)));
  return COVER.get(key);
}

// 생각하는 봇. families: 쓸 종류. forms: { 종류: [2단, 3단] }를 정해 줄 수도 있다. linkedOnly false면 이음을 안 본다.
//   must: 둘째 초소부터 이 종류를 먼저 하나씩 세운다 (그 종류가 있어야 쓰는 비법을 잴 때).
//   다음 두 웨이브의 위협과 길을 보고, 1단을 넓히다가 진화하고, 완성형은 이은 짝을 찾아 세운다.
export function planner({ families = Object.keys(V5_TOWERS), max = 99, sites = 'good', useLinks = true, evolveOk = true, finaleOk = true, maxFinales = 9, wide = null, g2 = 1.7, g3 = 5, lot = 0.55, slip = 0, local = 0, sky = 0, alarm = 0, spare = 0.6, must = null } = {}) {
  return (s, sim, bag) => {
    const map = sim.map, w = s.wave, threat = {}, road = {};
    const see = (rows, k) => { for (const r of rows ?? []) for (const [enemy, n] of Object.entries(r.counts ?? {})) { const v = worthOf(s, w, enemy) * n * k; for (const tag of TAGSOF[enemy]) threat[tag] = (threat[tag] ?? 0) + v; road[r.pathId] = (road[r.pathId] ?? 0) + v; } };
    see(w.preview, 1); see(w.preview2, 0.8);
    const near5 = {}; const seeRoad = (rows, k) => { for (const r of rows ?? []) for (const [enemy, n] of Object.entries(r.counts ?? {})) for (const tag of TAGSOF[enemy]) (near5[r.pathId] ??= {})[tag] = (near5[r.pathId][tag] ?? 0) + worthOf(s, w, enemy) * n * k; };
    seeRoad(w.preview, 1); seeRoad(w.preview2, 0.8);
    const total = Object.values(road).reduce((a, b) => a + b, 0) || 1, all = Object.values(threat).reduce((a, b) => a + b, 0) || 1;
    // 이미 세운 초소가 길마다 답한 몫.
    const held = {}, answered = {}, met = {}, airy = {};
    for (const t of s.towers) {
      const def = t.form ? V5_FORMS[t.form] : V5_TOWERS[t.type], c = cover(map, bag.plots.get(t.plotId)), weight = t.level === 1 ? 1 : t.level === 2 ? 2.8 : 7.5;
      map.paths.forEach((p, i) => { if (c[i] > 5) held[p.id] = (held[p.id] ?? 0) + weight * c[i] / 20; if (def.air && t.type !== 'scarecrow') airy[p.id] = (airy[p.id] ?? 0) + weight * Math.min(1.5, c[i] / 15); });
      for (const tag of def.beats) { answered[tag] = (answered[tag] ?? 0) + weight; map.paths.forEach((p, i) => { (met[p.id] ??= {})[tag] = (met[p.id][tag] ?? 0) + weight * Math.min(1.5, c[i] / 15); }); }
    }
    // 길마다 그 위협에 아직 답이 없는 몫. local은 길을 가리는 몫.
    const need = (tag, p) => {
      const wide = (threat[tag] ?? 0) / all * 8 / (1 + (answered[tag] ?? 0)); if (!local) return wide;
      const c = cover(map, p); return (1 - local) * wide + local * map.paths.reduce((n, path, i) => n + Math.min(1.5, c[i] / 15) * (near5[path.id]?.[tag] ?? 0) / all * 8 / (1 + (met[path.id]?.[tag] ?? 0)), 0);
    };
    const fit = (def, p) => def.beats.reduce((n, tag) => n + need(tag, p), 0.6) - def.loses.reduce((n, tag) => n + 0.25 * need(tag, p), 0) - (def.air === false && threat.flying ? 0.15 : 0);
    // 새가 오는 길에 새를 맞히는 초소가 없으면 그것부터 본다 (sky). 예고에 길이 적혀 있으니 꼼꼼한 사람은 안다.
    const birds = (def, p) => !sky || !def.air ? 0 : cover(map, p).reduce((n, len, i) => n + sky * Math.min(1.5, len / 15) * (near5[map.paths[i].id]?.flying ?? 0) / all * 8 / (1 + (airy[map.paths[i].id] ?? 0)), 0);
    const place = p => cover(map, p).reduce((n, len, i) => { const id = map.paths[i].id; return n + len / 20 * (0.15 + (road[id] ?? 0) / total) / (0.4 + 0.35 * (held[id] ?? 0)); }, 0);
    // 길 하나에 초소 둘 몫은 있어야 완성형을 바란다.
    const thin = map.paths.some(p => (road[p.id] ?? 0) > 0.12 * total && (held[p.id] ?? 0) < 2);
    const acts = []; bag.saving = false;
    for (const p of s.plots) {
      const t = byPlot(s, p.id);
      if (t) {
        if (!evolveOk) continue;
        for (const row of sim.towerInfo(t.id).evolve) {
          if (row.reason === 'unique' || row.reason === 'needsNeighbour') continue;
          if (row.stage === 3 && (!finaleOk || s.towers.filter(x => x.level === 3).length >= maxFinales)) continue;
          const def = V5_FORMS[row.id], last = def.stage === 3 ? def : Object.values(V5_TOWERS[t.type].forms).find(f => f.from === def.id), pal = useLinks && linked(s, bag, p.id).some(o => o.type === last.partner);
          const gain = (def.stage === 3 ? g3 : g2) * (thin && def.stage === 3 ? 0.6 : 1);
          acts.push({ plotId: p.id, cost: row.cost, score: gain * (fit(def, p) + birds(def, p)) * (0.35 + place(p)) * (pal ? 1.3 : 1) / row.cost * 100, cmd: { type: 'evolve', form: row.id } });
        }
      } else if (s.towers.length < max && p.open) {
        const near = linked(s, bag, p.id);
        for (const o of sim.buildOptions(p.id)) {
          if (!families.includes(o.family)) continue;
          const f = V5_TOWERS[o.family], support = f.kind === 'support', mix = useLinks && near.some(n => n.type !== o.family);
          const friend = useLinks && near.some(n => Object.values(V5_TOWERS[n.type].forms).some(x => x.partner === o.family && x.stage === 3) || Object.values(f.forms).some(x => x.partner === n.type));
          const lots = s.towers.length >= (wide ?? 3 + map.paths.length) ? lot : 1, spot = sites === 'bad' ? 1 / (0.2 + place(p)) * 0.4 : place(p);
          if (support && s.towers.filter(t => V5_TOWERS[t.type].kind === 'support').length * 3 >= s.towers.length) continue;
          acts.push({ plotId: p.id, cost: o.cost, score: (fit(f, p) + birds(f, p)) * spot * lots * (mix ? 1.15 : 1) * (friend ? 1.2 : 1) / o.cost * 100 * (support ? 0.5 : 1) * (must?.includes(o.family) && s.towers.length && !s.towers.some(t => t.type === o.family) ? 6 : 1), cmd: { type: 'build', family: o.family } });
        }
      }
    }
    if (!acts.length) return null;
    acts.sort((a, b) => b.score - a.score);
    let best = acts[0];
    // 보통 사람: 셋에 하나쯤은 제일 나은 것 말고 그럴듯한 열 가지 가운데 아무거나 고르고, 살 때까지 마음을 안 바꾼다.
    if (slip) {
      const board = s.towers.map(t => t.plotId + t.level).join(), all = [...acts];
      if (bag.board !== board) { bag.board = board; bag.want = bag.rand() < slip ? all[Math.floor(bag.rand() * Math.min(all.length, 24))] : null; if (bag.want) bag.want = { plotId: bag.want.plotId, key: JSON.stringify(bag.want.cmd) }; }
      if (bag.want) best = all.find(a => a.plotId === bag.want.plotId && JSON.stringify(a.cmd) === bag.want.key) ?? best;
    }
    // 비싼 것을 기다리느라 노는 돈은 살 수 있는 것 가운데 그럴듯한 것에 쓴다.
    // alarm: 도둑이 열둘 넘게 뛰고 있으면 모으지 않고 당장 살 수 있는 것을 산다. (셋이던 때는 떼가 없었다. 떼에서는 셋이 늘 뛰어서 완성형 값을 못 모았다.)
    // 마지막 웨이브면 아낄 까닭이 없다: 되는 것 가운데 제일 나은 것을 산다.
    if (best.cost > s.money && s.wave.latest >= 7 && !s.grow.climb) { const now = acts.find(a => a.cost <= s.money); if (now) return now; }
    const rush = alarm && s.enemies.filter(e => e.home).length >= 12, floor = rush ? alarm : spare;
    if (slip < 0.3 && spare && best.cost > s.money * (rush ? 1 : 1.6)) { const sure = acts.find(a => a.cost <= s.money && a.score > floor * best.score); if (sure) best = sure; }
    bag.saving = best.cost > s.money;
    return best.cost <= s.money ? best : null;
  };
}
const TAGSOF = { mouse: [], weasel: ['fast'], ant: ['swarm'], soldierAnt: ['armored'], snail: ['armored'], raccoon: [], mole: ['hidden'], crow: ['flying'], bat: ['flying'], beetle: ['armored'], hedgehog: ['fast'], ladybug: [], boar: ['tank'], crowking: ['tank', 'flying'], moleking: ['tank', 'hidden'], hedgeking: ['tank'], antking: ['tank', 'armored'], bear: ['tank', 'armored'] };
// 작은 놈은 체력이 안 느는 대신 수가 는다: 그 판 그 웨이브의 자로 되돌려 잰다 (worthOf).
const VALUE = { mouse: 48, weasel: 52, ant: 13, soldierAnt: 95, snail: 150, raccoon: 190, mole: 95, crow: 80, bat: 22, beetle: 400, hedgehog: 150, ladybug: 90, boar: 1500, crowking: 1800, moleking: 2000, hedgeking: 2500, antking: 2800, bear: 3500 };

function worthOf(s, w, enemy) {
  const fixed = V5_GROW.small.hp[enemy], t = V5_STAGES[s.stage5 - 1].data.TUNING, i = Math.min(7, w.next ?? 7) - 1;
  return fixed ? fixed / (t.chapterHpMul[0] * (1 + 0.15 * i) * t.curve[i]) : VALUE[enemy];
}

// 완성형을 열자마자 이은 이웃을 파는 봇.
export function seller(opt) {
  const think = planner(opt), done = new Set();
  return (s, sim, bag) => {
    for (const t of s.towers) if (t.level === 3) for (const o of linked(s, bag, t.plotId)) if (o.level < 3 && !done.has(o.id)) return { plotId: o.plotId, cmd: { type: 'sell' }, done: () => done.add(o.id) };
    return think(s, sim, bag);
  };
}
// 아무거나: 아무 터에 아무 종류, 아무 갈래. 돈이 되는 것 가운데 하나를 1초마다 고른다.
export function wild({ families = Object.keys(V5_TOWERS) } = {}) {
  return (s, sim, bag) => {
    const acts = [];
    for (const p of s.plots) {
      const t = byPlot(s, p.id);
      if (t) { for (const row of sim.towerInfo(t.id).evolve) if (row.ok) acts.push({ plotId: p.id, cmd: { type: 'evolve', form: row.id } }); }
      else if (p.open) for (const o of sim.buildOptions(p.id)) if (o.affordable && families.includes(o.family)) acts.push({ plotId: p.id, cmd: { type: 'build', family: o.family } });
    }
    if (!acts.length) return null;
    // 한 번은 짓기, 한 번은 진화: 짓기 후보가 훨씬 많아 진화가 묻히지 않게.
    const evolve = acts.filter(a => a.cmd.type === 'evolve'), build = acts.filter(a => a.cmd.type === 'build'), pool = evolve.length && (!build.length || bag.rand() < 0.5) ? evolve : build;
    return pool[Math.floor(bag.rand() * pool.length)];
  };
}
export { V5_STAGES, V5_TOWERS, V5_FORMS };
