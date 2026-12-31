// 5.0.0 본편의 규칙 (docs/V5.md §1-§4): 이음, 진화, 공명, 첫 초소 값, 물렁한 상성, 도둑의 자루, 대장의 받침, 위험 고르기, 메달.
// 모두 c.rules.v5 (data/v5/tuning.js) 뒤에서만 불린다: 1부·봄숲·끝없는 숲은 여기를 지나지 않는다. 난수를 뽑지 않는다.
import { DT, HERO, PAD, HIGH_GROUND, STATUS, PERK_RULE } from '../data/constants.js';
import { ENEMIES, flies } from '../data/enemies.js';
import { V5_TOWERS, V5_FORMS } from '../data/v5/towers.js';
import { V5_MATCH, V5_ROLL } from '../data/v5/tuning.js';
import { V5_GROW } from '../data/v5/grow.js';
import { hordeWave, isSmall, thicken } from '../data/v5/horde.js';
import { stageOf, V5_BREATHERS } from '../data/v5/stages.js';
import { V5_TRAITS, TRAIT_REACH, V5_NIGHTS, traitsOf, shutsOf, V5_VARY_HP, swapsOf, swapWave, nightWave, moonStep, moonOf, moonWave } from '../data/v5/vary.js';
import { cleanKit } from '../data/v5/shop.js';
import { CLIMB, climbWave } from '../data/v5/climb.js';
import { TOWER_ORDER } from '../data/towers.js';
import { addMoney, earnMoney, bump, dist2, dec, sampleRoute } from './world.js';
import { towerMemory, plotCoverage, panelDps, auras } from './towers.js';
import { countdownBefore } from './omen.js';
import { expectedDps } from './damage-forecast.js';
import { removeEnemy, turnHome, status } from './enemies.js';
import { preview, callState } from './waves.js';
import { charge, lay, launchArc } from './combat.js';
import { bossFell, freshBosses } from './v5-bosses.js';
import { openGrow, savedGrow, restoreGrow, growTick, growRush, growEvolve, shelve, addDraft, priceBrace, braceBlock, braceMax, loneAt } from './v5-grow.js';
import { climbNo, twistOf, climbHold, openClimb, climbBreath, climbStart, climbHeld } from './v5-climb.js';
import { openSet, savedSet, shutPlots, setTick, setWave, homeRoad, lateRoad, moved, offerPines, fell } from './v5-set.js';

const NONE = Object.freeze([]);
const five = n => Math.round(n / 5) * 5;

// ---- 판을 연다 ----
// vary: 0이면 정해진 판, k면 k번째 바뀐 판. 밤은 늘 바뀐 판이다. seed는 그 판을 만든 씨앗이다 (이어서 할 때만 준다).
// first: 처음 하는 사람 (첫 비법이 늘 같은 셋이다).  night: 달의 단 0~5 (true는 1). s.night은 밤인가, s.moon은 몇 단인가.
// kit: 공방에서 들고 온 것 (data/v5/shop.js kitOf). 이어서 하는 판은 그 판을 시작할 때의 kit(grow.kit)을 그대로 든다.
export function openStage(c, stage, { vary = 0, night = false, seed = c.s.run.seed, first = false, kit = null, grow = null } = {}) {
  const s = c.s, links = new Map(s.plots.map(p => [p.id, []]));
  for (const [a, b] of c.data.MAP.links) { links.get(a).push(b); links.get(b).push(a); }
  c.v5 = { links, still: 0, waveTick: 0, holdAt: null, point: null, seed, kit: cleanKit(grow ? grow.kit : kit), dark: night ? V5_NIGHTS[stage - 1] : null, swaps: NONE, shuts: NONE, hp: 1, ...freshBosses(), ...fresh() };
  s.stage5 = stage; s.map = c.data.MAP; s.links = c.data.MAP.links; s.risk = null; s.riskDue = []; s.medals = null; s.hero.boost = null; s.bellUsed = false; s.loss = null;
  s.moon = moonStep(night); s.night = s.moon > 0; s.vary = Number.isSafeInteger(vary) && vary > 0 ? vary : s.night ? 1 : 0;
  // 밤이 스스로 터를 닫는 판(1판)은 그것으로 족하다.
  if (s.vary) { c.v5.swaps = swapsOf(seed, stage, s.vary); if (!c.v5.dark?.shut) c.v5.shuts = shutsOf(seed, stage, s.vary); for (const [id, trait] of Object.entries(traitsOf(seed, stage, s.vary))) { const p = c.plotById.get(id); if (p) p.trait = trait; } }
  c.v5.hp = c.v5.dark?.hp ?? (s.vary ? V5_VARY_HP[stage - 1] : 1);
  openSet(c); openGrow(c, { first }); wear(c);
  if (grow) return;   // 이어서 하는 판: 나머지는 restore가 쓴다
  s.barn.hp = moonOf(s.moon, 'barn') ?? s.barn.hp;
  addMoney(s, c.v5.kit.start);
  if (c.v5.kit.lamp) s.hero.ult = LAMP;
  if (c.v5.kit.early1) addDraft(c, 'start');
}
// 5.2.0 공방의 숫자: 장작더미의 통나무, 망치가 깎는 몫, 큰 종이 채우는 곳간.
const LAMP = 0.3, HAMMER = 0.8, BELL = 10;
// 대장이 입은 것은 옛 캠페인의 규칙 그대로다 (data/gear.js, combat.js honeyPools, towers.js moveHero). 새로 얻었다는 알림(gearGain)은 안 낸다.
function wear(c) {
  const on = c.v5.kit.worn.filter(id => id !== 'pin');
  if (on.length) c.data.gear = Object.freeze(Object.fromEntries(on.map(id => [id, true])));
  c.featherTold = c.bootsTold = c.basketTold = c.pinwheelTold = true;
}
// waves.js chapter(): 판의 터와 길을 연 바로 뒤.
export function v5Board(c) { shutPlots(c); c.s.wave.breather = false; }
// latched: 문 빗장을 썼다, hammered: 망치를 썼다. 재도전이 되돌리는 것: 어느 웨이브 앞에서 위험을 받았나, 냈던 위험, 메달 셈, 도둑이 가져간 것(took: 종류마다 자루와 곳간, holes: 빠져나간 자리), 굴이 난 뒤 뺏긴 자루, 이어서 하는 판인가, 첫 발을 쏜 완성형.
const fresh = () => ({ bold: [], offered: [], peak: 0, high: false, lines: 0, resos: 0, caught: 0, took: {}, holes: {}, dug: 0, resumed: false, debuted: [], latched: false, hammered: false, ledger: {}, wary: {} });
const KEPT = Object.keys(fresh());
export const v5Saved = c => ({ stage: c.s.stage5, vary: c.s.vary, night: c.s.moon, seed: c.v5.seed, ...structuredClone(Object.fromEntries(KEPT.map(k => [k, c.v5[k]]))), ...(c.s.risk && { offered: c.v5.offered.filter(w => w !== c.s.risk.wave) }), set: savedSet(c), bell: c.s.bellUsed, grow: savedGrow(c) });
export function v5Restore(c, row, latest) {
  const { set = null, bell = false, grow = null, stage, vary, night, seed, ...rest } = row ?? {}, s = c.s;
  Object.assign(c.v5, fresh(), structuredClone(rest), freshBosses(), { still: 0, waveTick: c.tick, holdAt: null });
  s.risk = null; s.medals = null; s.loss = null; s.hero.boost = null; s.bellUsed = bell;
  openSet(c, set); restoreGrow(c, grow); dues(c, latest);
  const late = lateRoad(c);
  s.openPaths = [...c.data.CHAPTERS[0].newPaths, ...(late ? [late] : [])];
  refreshLinks(c, true);
  c.s.grow.wary = [];   // 다음 웨이브가 시작할 때 다시 센다
}

// ---- 이음과 공명 ----
export const linkedTowers = (c, plotId) => (c.v5.links.get(plotId) ?? NONE).map(id => c.towerById.get(c.plotById.get(id)?.towerId)).filter(Boolean);
const grown = t => t.level >= 2;
const partnerOf = (c, t, def) => linkedTowers(c, t.plotId).find(o => o.type === def.partner && grown(o)) ?? null;
// A1 산 줄: 이은 터에 선 다른 종류의 2단 이상, 셋까지.
export const linesOf = (c, plotId, family) => Math.min(c.rules.v5.lineMax, linkedTowers(c, plotId).filter(o => o.type !== family && grown(o)).length);
// 판이 바뀌면(짓기, 팔기, 진화, 되돌리기) 부른다: 공명을 다시 맺고 모든 초소의 숫자와 예보를 새로 읽게 한다 (c.revision).
export function refreshLinks(c, quiet = false) {
  const s = c.s, v = c.v5;
  for (const t of s.towers) {
    const def = t.form ? V5_FORMS[t.form] : null, on = def?.stage === 3 && !!partnerOf(c, t, def);
    const lines = linesOf(c, t.plotId, t.type), asleep = def?.stage === 3 && !lines, was = t.lines;
    if (on !== t.reso) { t.reso = on; if (!quiet) c.emit('resonance', { towerId: t.id, on }); }
    if (lines !== was || asleep !== t.asleep) { t.lines = lines; t.asleep = asleep; if (!quiet && def?.stage === 3) c.emit('lines', { towerId: t.id, lines, asleep }); }
    if (def?.stage === 3) v.lines = Math.max(v.lines, lines);
    if (c.plotById.get(t.plotId).high) v.high = true;
    priceBrace(c, t);
  }
  v.peak = Math.max(v.peak, s.towers.length); v.resos = Math.max(v.resos, s.towers.filter(t => t.reso).length);
  c.revision++;
  auras(c);
}

// ---- 값 ----
const copiesOf = (c, family, except) => c.s.towers.reduce((n, t) => n + (t.type === family && t !== except ? 1 : 0), 0);
export function buildCost(c, family, except = null) {
  const mul = c.rules.v5.copies;
  return five(V5_TOWERS[family].baseCost * mul[Math.min(mul.length - 1, copiesOf(c, family, except))]);
}
// 손에 익은 망치: 첫 2단 진화 하나가 싸다.
const hammers = (c, def) => def.stage === 2 && c.v5.kit.hammer && !c.v5.hammered;
// 2단 값: 같은 종류의 2단 이상이 둘 있으면 셋째부터 비싸진다. 완성형은 종류마다 하나뿐이라 제값이다.
function growCost(c, t, def) {
  const mul = c.rules.v5.growCopies, n = c.s.towers.reduce((k, o) => k + (o !== t && o.type === t.type && grown(o) ? 1 : 0), 0);
  return def.stage === 2 ? five(def.cost * mul[Math.min(mul.length - 1, n)] * (hammers(c, def) ? HAMMER : 1)) : def.cost;
}
export const v5Refund = (c, t) => t.level === 1 && t.buildT < c.rules.v5.undo ? t.invested : Math.floor(t.invested * (t.level === 3 ? c.rules.v5.refundFinale : c.rules.v5.refund) + 1e-9);

// ---- 한 초소의 숫자 (towers.js model과 같은 꼴) ----
const rowOf = (family, form) => form ? V5_FORMS[form].row : V5_TOWERS[family].base;
export function v5Model(c, family, form, reach, { reso = false, aim = 0, stretch = 0, lines = 0, brace = 0 } = {}) {
  // A1: 산 줄이 없는 완성형은 새 능력과 공명이 쉰다. 줄마다 공격 초소는 피해가, 분수와 허수아비는 박자가 는다.
  const f = V5_TOWERS[family], def = form ? V5_FORMS[form] : null, b = rowOf(family, form), last = def?.stage === 3, awake = last && lines > 0, ab = !last || awake ? def?.ability ?? null : null, on = reso && awake ? def.reso : null;
  const power = last ? c.rules.v5.lineBase * (1 + c.rules.v5.linePower * lines) * (brace >= 1 ? 1 + V5_GROW.brace.power : 1) * (brace > 3 ? 1 + V5_GROW.brace.climb.power * (brace - 3) : 1) : 1, beat = f.kind === 'support' ? power : 1, hard = f.kind === 'support' ? 1 : power;
  const damage = hard * (b.dmg ?? b.sting ?? b.beam?.base ?? 0), level = def?.stage ?? 1, prey = on?.groundPrey ? { ...b.prey, swarm: on.groundPrey } : b.prey ?? null;
  return {
    id: def?.look ?? null, form, level, reso: on, cap: c.rules.v5.cap[level - 1], dtype: def?.dtype ?? f.dtype, air: f.air || !!on?.air, dmg: damage,
    rate: b.rate && !b.beam ? b.rate * beat : b.pulse ? beat / b.pulse : 4, range: (b.range ?? 0) * reach * (1 + stretch) * (brace >= 2 ? 1 + V5_GROW.brace.range : 1), minRange: b.minRange ?? 0,
    splash: (b.splash ?? 0) * (1 + (on?.wide ?? 0)), knock: b.knock ?? 0, burst: b.burst ? { ...b.burst, dmg: b.burst.dmg * hard } : null, slow: b.slow ?? 0, wet: b.wet ?? 0, pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? 1, bees: b.bees ? b.bees + (ab?.bees ?? 0) : 0, poison: (b.poison ?? 0) * hard, poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, melt: b.melt ?? 0, hunt: prey ? { mul: 1, tags: NONE, prey } : null, chains: (b.chains ?? 1) + (ab?.chains ?? 0), jump: b.jump ?? 0, stun: b.stun ?? 0,
    traps: b.traps ?? 0, pop: b.pop ?? 0, surface: b.surface ?? 0, bare: b.bare ?? 0, crit: damage ? Math.min(PERK_RULE.maxCrit, STATUS.baseCrit + (b.crit ?? 0) + aim) : 0,
    armorPierce: b.armorPierce ?? 0, beam: b.beam ? { ...b.beam, base: b.beam.base * hard } : null, airBurst: !!b.airBurst, ground: b.ground ?? 0,
    guard: b.guard ?? 0, cover: b.cover ?? 0, restraw: b.restraw ?? 0, scare: b.scare ?? 0, taunt: b.taunt ?? 0, ring: b.ring ?? 0, dig: b.dig ?? 0, ability: ab,
  };
}
// 고지는 모두, 터의 성질(plot.trait)은 맞는 종류만 더 멀리 닿는다.
const reachAt = (c, plotId, family) => { const p = c.plotById.get(plotId); return (p?.high ? HIGH_GROUND.range : 1) * (V5_TRAITS[p?.trait]?.includes(family) ? TRAIT_REACH : 1) * (1 + (loneAt(c, plotId)?.range ?? 0)); };
// 이은 공명이 이 새총에게 주는 것: 독침 벌집은 치명, 쌍둥이는 사거리.
function lent(c, t) {
  let aim = 0, stretch = 0;
  if (t.type === 'sling') for (const o of linkedTowers(c, t.plotId)) if (o.reso) {
    const r = V5_FORMS[o.form].reso;
    aim = Math.max(aim, r.hunt ?? 0); stretch = Math.max(stretch, r.sling ?? 0);
  }
  return { aim, stretch };
}
export const v5TowerModel = (c, t) => v5Model(c, t.type, t.form, reachAt(c, t.plotId, t.type), { reso: t.reso, lines: t.lines, brace: t.brace, ...lent(c, t) });

// ---- 물렁한 상성 (§1-5) ----
const MATCH = new Map(), TAGS = new Map();
function tagsOf(type) {
  if (!TAGS.has(type)) {
    const a = ENEMIES[type], t = a.traits;
    TAGS.set(type, { swarm: t.includes('swarm'), fast: !a.boss && t.includes('fast'), rolling: t.includes('rolling'), armored: t.includes('armored'), flying: flies(type), hidden: t.includes('hidden'),
      healer: t.includes('healer'), boss: !!a.boss });
  }
  return TAGS.get(type);
}
function speciesMatch(type) {
  if (!MATCH.has(type)) {
    const tags = tagsOf(type), row = Object.create(null);
    for (const tag of ['fast', 'flying', 'hidden', 'swarm']) if (tags[tag]) for (const [d, mul] of Object.entries(V5_MATCH[tag])) row[d] = (row[d] ?? 1) * mul;
    MATCH.set(type, row);
  }
  return MATCH.get(type);
}
export function v5Prey(e, hunt, boss) {
  const prey = hunt?.prey;
  if (!prey) return 1;
  if (boss) return prey.boss ?? 1;
  const tags = tagsOf(e.type);
  let up = 0, down = e.elite ? Math.min(1, prey.elite ?? 1) : 1;
  for (const tag of ['swarm', 'fast', 'rolling', 'armored', 'hidden', 'healer']) if (tags[tag] && prey[tag] !== undefined) { if (prey[tag] >= 1) up = Math.max(up, prey[tag]); else down *= prey[tag]; }
  if (prey.flying && (e.flying || e.grounded || tags.flying)) up = Math.max(up, prey.flying);
  if (e.elite && prey.elite > 1) up = Math.max(up, prey.elite);
  return (up || 1) * down;
}
// cut: 갑옷이 벗겨진 몫(0-1). 관통력(armorPierce)과 더 큰 쪽을 센다. 갑옷은 여기서만 센다 (깎는 점수는 없다).
export function v5Affinity(c, e, dtype, hunt, { cut = 0, pierce = 0, boss = e.boss } = {}) {
  const rule = c.rules.v5, tags = tagsOf(e.type);
  let mul = speciesMatch(e.type)[dtype] ?? 1;
  if (tags.armored && e.armor > 0) { const m = V5_MATCH.armored[dtype] ?? 1; mul *= m < 1 ? m + (1 - m) * Math.max(cut, pierce) : m; }
  if (e.elite || boss) mul *= V5_MATCH.tank[dtype] ?? 1;
  if (e.rolling) mul *= V5_ROLL[dtype] ?? 1;
  return Math.max(rule.floor, Math.min(rule.ceil, mul * v5Prey(e, hunt, boss)));
}

// ---- 숲이 익숙해진다 (5.2.0) ----
// 큰 놈이 초소 t에게 맞는 몫. 왕관과 우두머리의 가죽은 완성형만 제대로 뚫고(hide), 요즘 너무 많이 쓴 종류에는 대비하고 온다(c.v5.wary).
export const v5Wary = (c, e, t) => (1 - (c.v5.wary[t.type] ?? 0)) * ((e.boss || e.elite) && t.level < 3 ? c.rules.v5.hide[c.s.stage5 - 1] : 1);
export function v5Dealt(c, t, dmg) { c.v5.ledger[t.type] = (c.v5.ledger[t.type] ?? 0) + dmg; }
// 장부(종류마다 큰 놈에게 준 피해)에서 종류마다 깎이는 몫. 많이 쓴 둘이 거의 다 잡았으면 둘 다 익숙해진다 (duo).
export function waryCuts(ledger, W) {
  const sum = Object.values(ledger).reduce((a, b) => a + b, 0), out = {};
  if (!(sum > 0)) return out;
  const top = Object.entries(ledger).sort((a, b) => b[1] - a[1]).slice(0, 2), both = top.reduce((a, [, d]) => a + d, 0) >= W.duo.share * sum;
  for (const family of TOWER_ORDER) {
    const part = (ledger[family] ?? 0) / sum, cut = Math.max(both && part >= W.duo.least && top.some(([id]) => id === family) ? W.duo.cut : 0, Math.min(W.max, W.slope * (part - W.share)));
    if (cut > 0) out[family] = Math.round(cut * 100) / 100;
  }
  return out;
}
// 웨이브가 시작할 때 (v5WaveStart). 놈들은 그 웨이브 내내 그 몸으로 온다.
function learn(c, index) {
  const v = c.v5, W = c.rules.v5.wary;
  v.wary = index >= W.from ? waryCuts(v.ledger, W) : {};
  for (const family of Object.keys(v.ledger)) v.ledger[family] *= W.fade;
  c.s.grow.wary = Object.entries(v.wary).filter(([, cut]) => cut >= W.tell).map(([family, cut]) => ({ family, cut }));
  if (c.s.grow.wary.length) c.emit('wary', { wave: index, list: c.s.grow.wary.map(o => ({ ...o })) });
}

// ---- 공명이 발사체에 싣는 것 ----
export function v5Payload(b, p) {
  p.cap = b.cap; p.reach = b.level;
  const r = b.reso;
  if (!r) return p;
  if (r.mark) p.mark = r.mark;
  if (r.soak) p.soak = r.soak;
  if (r.venomed) p.venomed = r.venomed;
  if (r.wetPoison) p.wetPoison = r.wetPoison;
  if (r.burn) p.scorch = r;
  if (r.boss) p.bossStun = r.boss;
  if (r.lay) p.lay = true;
  return p;
}
export const v5Vuln = (e, p) => (p.soak && (e.wet || e.frozen) ? p.soak : 0) + (p.venomed && e.poison ? p.venomed : 0);
// 표식 걸린 놈부터(번개 폭주), 이은 말벌이 노리는 놈부터(새총). 없으면 null: 늘 하던 대로 고른다.
export function v5Aim(c, t, b, inReach) {
  if (b.reso?.marked) {
    let best = null;
    for (const e of c.grid.near(t.x, t.z, t.range, c.targets)) if (inReach(e) && c.mob.get(e).mark > 0 && !e.home && (!best || e.maxHp > best.maxHp || (e.maxHp === best.maxHp && e.id < best.id))) best = e;
    return best;
  }
  if (t.type === 'sling') for (const o of linkedTowers(c, t.plotId)) {
    if (!o.reso || !V5_FORMS[o.form].reso.hunt) continue;
    const e = c.enemyById.get(o.targetId);
    if (e && inReach(e) && e.poison && dist2(e, t) <= (t.range + e.size) ** 2) return e;
  }
  return null;
}
// 폭풍새총: 여섯 번 쏠 때마다 번개가 셋에게 튄다.
export function v5Volley(c, t, m, b, e) {
  const r = b.reso;
  if (!r?.arcEvery || (m.arc = (m.arc ?? 0) + 1) % r.arcEvery) return;
  launchArc(c, t, b, e, r.arcs, b.dmg * r.arcDmg);
}
// 해일: 이은 덫 초소의 덫을 모두 다시 깐다.
export function v5Surge(c, t, b) {
  if (!b.reso?.relay) return;
  for (const o of linkedTowers(c, t.plotId)) if (o.type === 'trap' && !o.stunned && !o.disabled) { const ob = towerMemory(c, o).base; while (lay(c, o, ob, true)); }
}
// 하늘 그물: 새가 떨어진 자리에 이은 덫 초소의 덫 하나.
export function v5Drop(c, e, owner) {
  const t = c.towerById.get(owner), trap = t && linkedTowers(c, t.plotId).find(o => o.type === 'trap');
  if (!trap || e.home || c.s.traps.length >= 80) return;
  const q = { id: c.nextId++, owner: trap.id, pathId: e.pathId, d: e.d, x: e.x, z: e.z, armT: 0, free: true };
  c.s.traps.push(q);
  c.emit('trapLay', { towerId: trap.id, id: q.id, x: t.x, z: t.z, tx: q.x, tz: q.z });
}

// ---- 진화 ----
function refusal(c, t, def, cost) {
  if (def.stage === 3) {
    if (c.s.towers.some(o => o !== t && o.type === t.type && o.level === 3)) return 'unique';
    if (!linkedTowers(c, t.plotId).some(o => o.type !== t.type && grown(o))) return 'needsNeighbour';
  }
  return c.s.money < cost ? 'money' : null;
}
const nextForms = t => Object.values(V5_TOWERS[t.type].forms).filter(f => f.stage === t.level + 1 && f.from === (t.form ?? null));
export function evolve(c, cmd) {
  const p = c.plotById.get(cmd.plotId), t = p && c.towerById.get(p.towerId);
  if (!p || typeof cmd.form !== 'string') return 'badArg';
  if (c.s.hero.padPlotId !== p.id) return 'notOnPad';
  const def = t && nextForms(t).find(f => f.id === cmd.form);
  if (!def) return 'badArg';
  const cost = growCost(c, t, def), reason = refusal(c, t, def, cost);
  if (reason) return reason;
  // 무르기: 진화한 지 undo초 안이면 고르기 전으로 돌아간다 (undoEvolve).
  t.back = { level: t.level, form: t.form, branchId: t.branchId, targetMode: t.targetMode, cost, ...(hammers(c, def) && { hammered: true }) };
  if (t.back.hammered) c.v5.hammered = true;
  addMoney(c.s, -cost); bump(t, 'invested', cost);
  c.everUpgrade = true;
  t.level = def.stage; t.form = def.id; t.branchId = def.look; t.buildT = 0;
  if (def.target) t.targetMode = def.target;
  if (c.s.hero.swapTowerId === t.id) c.s.hero.swapTowerId = undefined;
  // 덫의 꼴이 바뀌면 깔린 것은 걷고 새로 깐다.
  if (t.type === 'trap') { const keep = c.s.traps.filter(q => q.owner !== t.id); c.s.traps.length = 0; c.s.traps.push(...keep); }
  c.emit('evolve', { towerId: t.id, plotId: p.id, family: t.type, form: def.id, level: t.level });
  refreshLinks(c); growEvolve(c, t);
  if (t.level === 3) c.emit('lines', { towerId: t.id, lines: t.lines, asleep: t.asleep });
}

export const canUndo = (c, t) => !!t.back && t.buildT < c.rules.v5.undo;
export function undoEvolve(c, cmd) {
  const p = c.plotById.get(cmd.plotId), t = p && c.towerById.get(p.towerId);
  if (!t) return 'badArg';
  if (c.s.hero.padPlotId !== p.id) return 'notOnPad';
  if (!canUndo(c, t)) return 'used';
  const { cost, hammered, ...was } = t.back;
  if (hammered) c.v5.hammered = false;
  Object.assign(t, was); t.back = null; t.buildT = c.rules.v5.undo;
  addMoney(c.s, cost); bump(t, 'invested', -cost);
  if (t.type === 'trap') { const keep = c.s.traps.filter(q => q.owner !== t.id); c.s.traps.length = 0; c.s.traps.push(...keep); }
  c.emit('undoEvolve', { towerId: t.id, plotId: p.id, cost });
  refreshLinks(c);
}

// ---- 판과 카드가 읽는 것 (§4) ----
const linkRow = (c, plotId) => (c.v5.links.get(plotId) ?? NONE).map(id => { const o = c.towerById.get(c.plotById.get(id).towerId); return { plotId: id, towerId: o?.id ?? null, family: o?.type ?? null, level: o?.level ?? 0, form: o?.form ?? null }; });
const round = n => Math.round(n * 10) / 10;
const brief = (c, p, family, b, variant, base, mode) => ({ dps: panelDps(c, family, b), range: round(b.range), rate: Math.round(b.rate * 100) / 100, expected: expectedDps(c, p, family, b, variant, base, mode) });
const COUNT = ['', '하나', '둘', '셋'];
const powerOf = (c, def, lines) => {
  if (def?.stage !== 3) return { lines, pct: 0, text: '' };
  const pct = Math.round(100 * c.rules.v5.linePower * lines);
  return { lines, pct, text: lines ? `이은 줄 ${COUNT[lines]}. 힘 +${pct}%` : '이은 줄이 없다. 새 능력이 쉰다' };
};
export function v5Info(c, t) {
  const p = c.plotById.get(t.plotId), f = V5_TOWERS[t.type], def = t.form ? V5_FORMS[t.form] : null, m = towerMemory(c, t), b = m.base, kin = linkedTowers(c, p.id);
  const now = brief(c, p, t.type, b, 'now', b, t.targetMode), placement = plotCoverage(c, p, b);
  const row = {
    family: t.type, name: f.name, level: t.level, form: t.form, formName: def?.name ?? null, title: def?.name ?? f.name, desc: def?.desc ?? f.role, job: (def ?? f).job, beats: [...(def ?? f).beats], loses: [...(def ?? f).loses],
    kind: f.kind, support: f.support, strong: [...(def ?? f).beats], weak: [...(def ?? f).loses], dtype: b.dtype, air: b.air, dps: now.dps, expectedDps: now.expected, range: b.range, rate: b.rate,
    stars: 0, branchId: t.branchId, branchName: def?.name ?? null, targetMode: t.targetMode, kills: t.kills, dmgDealt: t.dmgDealt, chapterDamage: m.chapterDamage, chapterKills: m.chapterKills,
    recentDamage: m.recent.total, lanes: [...placement.lanes], placement, high: !!p.high, sellValue: v5Refund(c, t), invested: t.invested, nextCost: 0, paid: 0, due: 0, next: null, nextPreview: null, branchChoice: null,
    boosted: c.s.hero.boost === t.id, power: powerOf(c, def, t.lines), links: linkRow(c, p.id),
    // 덧대기: 완성형만. step 댄 단, cost 다음 값(다 댔으면 null), reason null | 'max' | 'money'.
    brace: def?.stage === 3 ? { step: t.brace, cost: t.braceCost, max: braceMax(c), ok: braceBlock(c, t) === null, reason: braceBlock(c, t) } : null,
    resonance: def?.stage === 3 ? { active: t.reso, text: def.resoText, partner: def.partner } : null,
    evolve: nextForms(t).map(d => {
      const cost = growCost(c, t, d), lines = linesOf(c, p.id, t.type), reason = refusal(c, t, d, cost), ready = d.partner ? kin.some(o => o.type === d.partner && grown(o)) : false;
      const after = v5Model(c, t.type, d.id, reachAt(c, p.id, t.type), { reso: ready, lines, ...lent(c, t) });
      // 2단 카드도 완성형과 짝을 미리 말한다.
      const last = d.stage === 3 ? d : Object.values(f.forms).find(x => x.from === d.id);
      return { id: d.id, name: d.name, stage: d.stage, desc: d.desc, job: d.job, beats: [...d.beats], loses: [...d.loses], cost, power: powerOf(c, d, lines), ok: reason === null, reason, partner: last.partner,
        partnerReady: kin.some(o => o.type === last.partner && grown(o)), resoText: last.resoText, finale: { id: last.id, name: last.name, desc: last.desc }, before: now, after: brief(c, p, t.type, after, d.id, null, d.target ?? t.targetMode) };
    }),
  };
  if (b.traps) row.traps = b.traps;
  return row;
}
export function v5Options(c, plotId, swap) {
  const p = c.plotById.get(plotId), budget = c.s.money + (swap?.invested ?? 0), near = p ? linkRow(c, p.id).filter(l => l.towerId !== null) : NONE;
  return TOWER_ORDER.map(family => {
    const f = V5_TOWERS[family], cost = buildCost(c, family, swap), copies = copiesOf(c, family, swap), b = v5Model(c, family, null, reachAt(c, plotId, family)), placement = plotCoverage(c, p, b), forms = Object.values(f.forms).filter(x => x.stage === 3);
    return { family, name: f.name, role: f.role, cost, firstDiscount: copies ? 0 : Math.round((1 - c.rules.v5.copies[0]) * 100) / 100, copies, job: f.job, beats: [...f.beats], loses: [...f.loses],
      affordable: budget >= cost, shortfall: Math.max(0, cost - budget), locked: !p?.open, covers: placement.lanes.length > 0, lanes: [...placement.lanes], placement, range: b.range, high: !!p?.high, air: f.air, traps: b.traps,
      kind: f.kind, support: f.support, strong: [...f.beats], weak: [...f.loses], dps: panelDps(c, family, b), expectedDps: p ? expectedDps(c, p, family, b) : 0,
      // 이은 터의 초소마다: 다른 종류면 서로 완성형을 열어 준다. mine·theirs는 그 이웃과 공명하는 완성형 이름.
      linksHere: near.map(l => ({ ...l, opens: l.family !== family, mine: forms.filter(x => x.partner === l.family).map(x => x.id),
        theirs: Object.values(V5_TOWERS[l.family].forms).filter(x => x.stage === 3 && x.partner === family && (l.level === 1 || x.id === l.form || x.from === l.form)).map(x => x.id) })) };
  });
}
export const v5Tag = (c, t) => ({ family: t.type, level: t.level, form: t.form, reso: t.reso, lines: t.lines, asleep: t.asleep, branchPending: false, nextCost: 0, paid: 0, starLevel: 0, starMax: null, starCost: null, starDue: null,
  ready: nextForms(t).some(d => refusal(c, t, d, growCost(c, t, d)) === null), dps: panelDps(c, t.type, towerMemory(c, t).base), next: null });

// ---- 도둑 (§1-6) ----
// 곳간이나 굴에 닿은 하나. 들판에서 나가면 true.
export function v5Arrive(c, e) {
  const s = c.s, rule = c.rules.v5;
  // 5.1.0: 개미와 박쥐는 셋에 하나만 자루를 문다. 나머지는 문 앞에서 그냥 사라진다.
  if ((e.type === 'ant' || e.type === 'bat') && isSmall(e) && !e.home && e.id % V5_GROW.horde.sackEvery) { removeEnemy(c, e); c.emit('decoyGone', { id: e.id, x: e.x, z: e.z }); return true; }
  if (!e.boss && !e.home) {
    // 5.2.0 문 빗장: 첫 놈은 자루를 못 물고 빈손으로 돌아선다.
    if (c.v5.kit.latch && !c.v5.latched) {
      c.v5.latched = true; e.sack = 0; c.emit('latched', { id: e.id, enemy: e.type, x: e.x, z: e.z });
      e.pathId = homeRoad(c, e.pathId); turnHome(c, e); return false;
    }
    e.sack = (rule.sacks[e.type] ?? 4) * (e.elite ? rule.eliteSack : 1) + (twistOf(c)?.sack ?? 0);
    c.emit('thief', { id: e.id, sack: e.sack, enemy: e.type, x: e.x, z: e.z });
    hole(c, e, e.sack);
    e.pathId = homeRoad(c, e.pathId);
    turnHome(c, e);
    return false;
  }
  if (!e.boss && !e.sack) { removeEnemy(c, e); return true; }   // 문 빗장에 막힌 놈
  const bite = e.boss ? Math.min(c.s.grow.climb ? CLIMB.bite : rule.bossBiteMax, Math.max(rule.bossBiteMin, Math.ceil(rule.bossBite[e.type] * e.hp / e.maxHp))) : e.sack, before = s.barn.hp;
  if (e.boss) hole(c, e, bite);
  removeEnemy(c, e);
  s.barn.hp = Math.max(0, before - bite); s.barn.hitT = 0;
  const took = c.v5.took[e.type] ??= { sacks: 0, value: 0 };
  took.sacks++; took.value += Math.min(before, bite);
  bump(s.stats, 'leaks'); bump(s.stats.chapterStats, 'leaks');
  if (e.boss) c.emit('leak', { id: e.id, enemy: e.type, bite, hp: s.barn.hp });
  else { if (lateRoad(c)) c.v5.dug++; bump(s.stats, 'stolen', bite); c.emit('sackLost', { value: bite, id: e.id, enemy: e.type, x: e.x, z: e.z, hp: s.barn.hp }); }
  if (e.boss) c.emit('bossLeak', { id: e.id, enemy: e.type, bite, lost: s.barn.hp === 0 });
  low(c, before);
  return true;
}
// 도둑이 자루를 물고 돌아선 자리: 들어온 길에서 초소가 마지막으로 닿는 곳. 짐 카드의 점이 된다 (s.loss.at).
function hole(c, e, weight) {
  const route = c.mob.get(e).route, at = {}, reach = t => t.range > 0 && (!e.flying || towerMemory(c, t).base.air) && dist2(at, t) <= t.range * t.range;
  let d = route.length;
  for (; d > 0; d -= 1) { sampleRoute(route, d, at); if (c.s.towers.some(reach)) break; }
  if (d <= 0) sampleRoute(route, route.length / 2, at);
  const key = Math.round(at.x) + ',' + Math.round(at.z);
  c.v5.holes[key] = (c.v5.holes[key] ?? 0) + weight;
}
// B0 마지막 종: 곳간이 처음 30 아래로 가면 멈춘 초소가 다 깨고 통나무가 찬다. 한 판에 한 번.
function low(c, before) {
  const s = c.s, at = c.rules.v5.bellAt;
  if (!(before >= at && s.barn.hp < at && s.barn.hp > 0)) return;
  c.emit('barnLow', { hp: s.barn.hp });
  if (s.bellUsed) return;
  s.bellUsed = true;
  for (const t of s.towers) if (t.stunned || t.disabled || t.straw) { t.stunned = t.disabled = t.straw = t.wakeDwell = 0; c.emit('wake', { towerId: t.id, what: 'bell' }); }
  if (s.hero.casting) c.cast.crateCharge = 1; else charge(c, 1);
  const heal = c.v5.kit.bell ? BELL : 0;
  s.barn.hp = Math.min(s.barn.maxHp, s.barn.hp + heal);
  c.emit('lastBell', heal ? { heal } : {});
}
// A3 도둑을 잡았다: 대장(던지기, 꿀단지, 통나무, 비법)과 판의 물건이 잡으면 자루가 온전하고, 초소가 잡으면 반(올림)만 돌아오고 나머지는 곳간에서 준다. 쏟은 자루로는 1 아래로 안 간다.
const SAFE = new Set(['hero', 'ult', 'log', 'fire', 'set', 'secret']);
export function v5Caught(c, e, m) {
  if (!e.sack) return;
  const s = c.s, safe = SAFE.has(m.lastBy), value = safe ? e.sack : Math.ceil(e.sack / 2), spilled = e.sack - value, before = s.barn.hp;
  if (safe) c.v5.caught++;
  if (spilled && before > 1) { s.barn.hp = Math.max(1, before - spilled); s.barn.hitT = 0; bump(s.stats, 'stolen', before - s.barn.hp); }
  c.emit('sackBack', { value, spilled, by: safe ? 'hero' : 'tower', left: Math.max(0, m.route.length - e.d), id: e.id, x: e.x, z: e.z });
  low(c, before);
}
export function v5Down(c, e, m, t) { const reward = bossFell(c, e); c.emit('bossDown', { id: e.id, enemy: e.type, x: e.x, z: e.z, byTower: t?.id ?? null, byForm: t?.form ?? null, byHero: SAFE.has(m.lastBy), ...(reward && { reward }) }); }
// A7 땅속 놈을 끌어올린다: 종소리, 박격포와 왕대포의 착탄, 꿀단지. 우두머리는 아니다.
export function v5Surface(c, e, time = c.rules.v5.surface) {
  if (e.boss) return;
  const m = c.mob.get(e);
  if (!m.species.ability?.dig) return;
  m.surfaceT = Math.max(m.surfaceT, time);
  if (e.hidden) { e.hidden = false; status(c, e, 'surface', true); }
}

// ---- 짐의 까닭 (D1) ----
export function v5Loss(c) {
  shelve(c);
  const s = c.s, v = c.v5, most = rows => Object.entries(rows).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  const top = most(Object.fromEntries(Object.entries(v.took).map(([k, r]) => [k, r.value]))), at = most(v.holes)?.[0].split(',').map(Number), n = s.wave.latestIndex + 1;
  const boss = s.bosses.length ? Math.max(1, Math.round(100 * Math.max(...s.bosses.map(b => b.hp / b.maxHp)))) : 0;
  s.loss = { top: top ? { enemy: top[0], ...v.took[top[0]] } : null, line: lossLine(c, n, boss), ...(boss && { bossPct: boss }), at: at ? { x: at[0], z: at[1] } : null };
}
// 그 판의 물건 한 줄. 아직 물건이 안 나선 웨이브면 null이고 화면이 제 말을 한다.
function lossLine(c, n, boss) {
  const s = c.s, row = stageOf(s.stage5).set, { kind, state, side } = s.set;
  if (kind === 'fence') {
    if (state !== 'broken' && !state.startsWith('hit') && !c.v5.ram) return null;
    const near = s.towers.filter(t => t.range > 0 && dist2(t, row) <= t.range ** 2).length;
    return near < 2 ? `첫 굽이에 초소가 ${near ? '하나뿐이었다' : '없었다'}. 울타리는 거기서 지킨다` : state === 'broken' && !s.towers.some(t => t.range > 0 && dist2(t, { x: 4, z: -9.6 }) <= 36) ? '울타리가 뚫린 뒤 새 길이 비어 있었다' : null;
  }
  if (kind === 'rock') return state === 'ready' ? '바위를 끝까지 안 썼다' : state === 'gone' && s.bosses.length ? '바위를 굴린 채 까마귀 왕을 맞았다. 아껴 두면 떨어뜨릴 수 있다' : null;
  if (kind === 'mound') return state !== 'open' || !c.v5.dug ? null : `굴이 난 뒤로 자루 ${c.v5.dug}개를 뺏겼다. ` + (s.towers.some(t => dist2(t, row) <= 81) ? '굴 앞이 얇았다' : '굴 앞 터가 비어 있었다');
  if (kind === 'pines') return side === 'E' ? '동쪽을 막고 졌다. 서쪽을 막으면 족제비가 북쪽으로 온다' : side === 'W' ? '서쪽을 막고 졌다. 동쪽을 막으면 갑옷이 북쪽으로 온다' : n >= row.before ? '소나무를 하나도 안 쓰러뜨렸다' : null;
  return state === 'ready' ? '더미를 끝까지 안 썼다' : state === 'gone' && boss ? '더미는 이미 썼다' : null;
}

// ---- 위험 고르기 (A5): 지금 받고 두 웨이브 뒤에 치른다 ----
const riskAt = (c, wave) => stageOf(c.s.stage5).risks.find(r => r.wave === wave) ?? null;
const listOf = more => more.map(g => ({ enemy: g.enemy, count: g.count, path: g.path }));
// 받아 놓고 아직 안 치른 것 (s.riskDue). c.v5.bold(받은 웨이브들)에서 늘 다시 만든다.
function dues(c, at = c.s.wave.latestIndex + 1) { c.s.riskDue = c.v5.bold.map(w => riskAt(c, w)).filter(r => r && r.due > at).map(r => ({ wave: r.due, enemies: listOf(r.more) })); }
function offerRisk(c) {
  const s = c.s, w = s.wave;
  if (s.risk || !w.breather || w.next === null || c.v5.offered.includes(w.next)) return;
  const r = riskAt(c, w.next);
  if (offerPines(c, i => v5Wave(c, i).groups)) { c.v5.offered.push(w.next); return; }
  if (!r) return;
  c.v5.offered.push(w.next);
  s.risk = { wave: w.next, options: [{ id: 'safe', name: '안 받는다', desc: '정해진 웨이브만 온다', enemies: [], dueWave: null, reward: {} }, { id: 'bold', name: `지금 도토리 ${r.reward.acorns}`, desc: r.desc, enemies: listOf(r.more), dueWave: r.due, reward: { ...r.reward } }] };
  c.emit('riskOffer', { options: s.risk.options, wave: w.next });
}
export function pickRisk(c, cmd) {
  const s = c.s;
  if (!s.risk || (cmd.pick !== 0 && cmd.pick !== 1)) return 'badArg';
  if (s.risk.kind === 'pines') return fell(c, s.risk.options[cmd.pick].side);
  const { wave } = s.risk, r = riskAt(c, wave);
  s.risk = null;
  if (cmd.pick) { c.v5.bold.push(wave); earnMoney(c, r.reward.acorns); for (let i = 0; i < r.reward.draft; i++) addDraft(c, 'risk'); dues(c); preview(c); c.damageForecast = null; }
  c.emit('riskTaken', { pick: cmd.pick, wave, dueWave: cmd.pick ? r.due : null, reward: cmd.pick ? { ...r.reward } : {} });
}
const SPECS = new WeakMap(), HERDS = new WeakMap();
function herded(stage, index, wave, crowd) {
  if (!HERDS.has(wave)) HERDS.set(wave, new Map());
  const kept = HERDS.get(wave);
  if (!kept.has(crowd)) kept.set(crowd, hordeWave(stage, index, wave, crowd));
  return kept.get(crowd);
}
// 이 웨이브가 부르는 무리: 두 웨이브 앞에서 받은 위험이 있으면 그만큼 더, 소나무로 막은 길은 북쪽으로. 같은 판에서는 늘 같은 물건이다 (waves.js scheduledGroups).
export function v5Wave(c, index) {
  if (c.v5 && climbNo(c, index)) return climbed(c, index);
  const day = c.v5?.swaps.includes(index) ? swapWave(c.s.stage5, index) : c.data.WAVES[0][index - 1];
  if (!day || !c.v5) return day;
  // 5.1.0: 이 판의 대본(바뀐 판의 다른 대본과 밤도)은 떼로 온다 (data/v5/horde.js). 밖에서 넣은 웨이브는 적힌 그대로다.
  const night = nightWave(day, c.v5.dark, index), row = stageOf(c.s.stage5), own = c.data.WAVES === row.data.WAVES, base = moonWave(own ? herded(row, index, night, c.v5.hp) : night, c.s.moon);
  const r = c.v5.bold.map(w => riskAt(c, w)).find(x => x?.due === index), side = c.s?.set?.side ?? null;
  if (!r && !side) return base;
  const key = c.s.stage5 + (r ? '!' : '.') + (side ?? '');
  if (!SPECS.has(base)) SPECS.set(base, new Map());
  const kept = SPECS.get(base);
  if (!kept.has(key)) kept.set(key, Object.freeze({ ...base, groups: Object.freeze(moved(c, index, r ? [...base.groups, ...r.more] : base.groups, side)) }));
  return kept.get(key);
}
// 더 버티기의 웨이브. 밤의 것(새가 먼저, 함께, 체력의 몫, 떼, 왕관)도 그대로 얹힌다.
function climbed(c, index) {
  const kept = c.v5.climbed ??= new Map();
  if (!kept.has(index)) kept.set(index, moonWave(thicken(nightWave(climbWave(c.s.stage5, c.v5.seed, climbNo(c, index)), c.v5.dark), Math.min(V5_GROW.horde.crowd, c.v5.hp), CLIMB.cap), c.s.moon));
  return kept.get(index);
}
// 다음다음 웨이브: 길마다 동물과 마릿수.
export function v5Later(c) {
  const next = c.s.wave.next, wave = next === null ? null : v5Wave(c, next + 1), rows = new Map();
  for (const g of wave?.groups ?? NONE) {
    const key = g.path + (g.risk ? '!' : '');
    if (!rows.has(key)) rows.set(key, { pathId: g.path, enemies: [], counts: {}, crowns: {}, ...(g.risk && { risk: true }) });
    const row = rows.get(key);
    if (g.elite) row.crowns[g.enemy] = (row.crowns[g.enemy] ?? 0) + g.count;
    if (!row.enemies.includes(g.enemy)) row.enemies.push(g.enemy);
    row.counts[g.enemy] = (row.counts[g.enemy] ?? 0) + g.count;
  }
  return [...rows.values()];
}

// ---- 미리 주는 몫과 꿀의 자리 ----
// 그 웨이브의 마지막 놈이 나오면 보수의 한 몫(wave.soon)을 먼저 준다. 나머지는 다 막은 뒤에 준다 (economy.js clearBonus). waveSpawned의 bonus가 그 값이다.
export function v5Soon(c, index) {
  const bonus = v5Wave(c, index)?.soon ?? 0;
  if (bonus) earnMoney(c, bonus);
  return bonus;
}
// 열린 길 위의 가장 가까운 점. 꿀단지는 늘 길에 떨어진다.
export function roadSpot(c, x, z) {
  let best = { x, z }, gap = Infinity;
  for (const id of c.s.openPaths) {
    const { points } = c.paths.get(id);
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], dx = points[i][0] - ax, dz = points[i][1] - az, len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len)) : 0;
      const at = { x: ax + t * dx, z: az + t * dz }, d = dist2(at, { x, z });
      if (d < gap - 1e-9) { gap = d; best = at; }
    }
  }
  return best;
}
// ---- 한 틱 ----
export function v5Tick(c) {
  const s = c.s, h = s.hero, v = c.v5, rule = c.rules.v5;
  v.still = h.speed < PAD.still ? v.still + DT : 0;
  let boost = null;
  if (v.still >= rule.boostAfter - 1e-9) {
    let best = rule.boostReach ** 2;
    for (const t of s.towers) { const d = dist2(t, h); if (d < best - 1e-9 && !t.stunned && !t.disabled) { best = d; boost = t.id; } }
  }
  if (boost !== h.boost) { h.boost = boost; c.emit('boost', { towerId: boost }); }
  // 비틀거리는 우두머리는 그동안 서 있다.
  for (const hud of s.bosses) {
    const e = c.enemyById.get(hud.id);
    if (!(e?.openT > 0)) continue;
    e.openT = dec(e.openT, DT); c.mob.get(e).hold = e.openT ? 2 * DT : 0;
  }
  if (s.phase === 'chapterClear') { growTick(c); return; }
  // E2: 첫 판은 둘째 초소가 서면 곧 시작한다.
  const { hurry } = stageOf(s.stage5);
  if (hurry && s.phase === 'build' && s.phaseT > hurry && s.towers.length >= 2) s.phaseT = s.wave.nextIn = hurry;
  climbHeld(c);
  setTick(c);
  if (v.holdAt !== null && c.tick - v.holdAt >= Math.round(rule.holdMax / DT)) breather(c);
  offerRisk(c);
  growTick(c);
}
// ---- 숨 돌리는 틈 (B0) ----
// 다음이 3·5·7웨이브면 마지막 놈이 나온 뒤 들판이 비기를 기다린다 (waves.js spawner, complete).
export function v5Hold(c) {
  if (c.s.grow.climb ? !climbHold(c) : !V5_BREATHERS.includes(c.s.wave.next)) return false;
  c.v5.holdAt = c.tick;
  return true;
}
export function breather(c) {
  const s = c.s, w = s.wave;
  if (c.v5.holdAt !== null) {
    c.v5.holdAt = null;
    if (s.grow.climb) climbBreath(c);
    w.nextIn = s.grow.climb ? CLIMB.rest : countdownBefore(c, s.chapter, w.next); w.breather = true;
    c.emit('breather', { seconds: w.nextIn, before: w.next });
  }
  // 여기가 '다시'의 자리다: 들판이 정말 비었을 때만 돈과 초소와 물건과 곳간을 그대로 적어 둔다. 놈들이 남은 채 틈이 시작했으면 빌 때 적고, 못 비우고 다음 웨이브가 오면 앞의 자리가 남는다.
  if (!w.breather || w.running.length || s.enemies.length) return;
  const kept = { ...c.cp }, seen = c.events.length;
  c.checkpoint(w.next);
  const { retried, ...cp } = c.cp.wave;
  c.v5.point = { wave: w.next, data: Object.freeze({ ...cp, waveStart: null, countdownLeft: Math.max(w.nextIn ?? 0, DT) }) };
  Object.assign(c.cp, kept); c.events.length = seen;
}
// ---- 더 버티기 (docs/V5-GROWTH.md §3): 이긴 판 그대로 8웨이브로 간다 ----
export function stay(c) {
  if (c.s.phase !== 'chapterClear' || c.s.grow.climb) return 'badArg';
  openClimb(c);
  c.v5.holdAt = c.tick; c.phase('countdown');
  refreshLinks(c); breather(c); preview(c); callState(c);
}
export const retryPoint = c => c.v5?.point ? { ...c.v5.point } : null;
// createSim({ resume }): 그 틈의 처음부터 잇는다. 곳간은 그때 그대로이고 적어도 3할은 채워 준다. 이어서 깨면 '깬다' 메달만 받는다.
export function resumeAt(c, data) {
  if (data?.v5?.stage !== c.s.stage5 || !(data.countdownLeft > 0)) throw Error('badSave');
  const cp = structuredClone(data), floor = c.rules.v5.resumeBarn * cp.barn.maxHp;
  cp.barn.hp = Math.max(cp.barn.hp, floor); cp.v5.resumed = true; cp.countdownLeft = Math.max(cp.countdownLeft, c.rules.v5.resumeRest);
  c.cp = { wave: cp, chapter: cp };
  return cp;
}
// restore()가 끝난 뒤: 다시 숨 돌리는 틈이고, 또 져도 여기로 온다.
export function resumed(c, data) { c.s.wave.breather = true; c.v5.point = { wave: c.s.wave.next, data }; callState(c); }
// 일찍 부른 만큼 대장의 기술이 돌아온다 (§1-9).
export function v5Called(c) {
  const s = c.s, seconds = (s.phase === 'build' ? 0 : s.wave.nextIn ?? 0) + c.skippedCountdown;
  if (!(seconds > 0)) return;
  if (s.hero.honeyCd && !(s.hero.honeyCd = dec(s.hero.honeyCd, seconds))) c.emit('honeyReady', {});
  charge(c, seconds / c.rules.v5.ultSeconds);
}
// 부른 웨이브가 시작한다: 답하지 않은 위험은 그대로 간 것이다.
export function v5WaveStart(c) {
  const v = c.v5, w = c.s.wave;
  c.s.risk = null; w.breather = false; Object.assign(v, freshBosses()); v.holdAt = null; v.waveTick = c.tick;
  c.s.riskDue = c.s.riskDue.filter(r => r.wave > w.next);
  climbStart(c, w.next); setWave(c); learn(c, w.next); growRush(c, w.next);
}

// ---- 메달 (§3, D4): 한 판에서 한 번이라도 이룬 것이면 된다 ----
export function v5Medals(c) {
  const s = c.s, v = c.v5;
  const special = { threeLines: v.lines >= 3, sixTowers: v.peak <= 6, fiveCatches: v.caught >= 5, noHigh: !v.high, threeResonances: v.resos >= 3 }[stageOf(s.stage5).special.id];
  s.medals = { clear: true, barn: !v.resumed && s.barn.hp >= 0.8 * s.barn.maxHp, special: !v.resumed && special };
  return s.medals;
}
