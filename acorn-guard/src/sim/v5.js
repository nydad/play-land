// 5.0.0 본편의 규칙 (docs/V5.md §1-§4): 이음, 진화, 공명, 첫 초소 값, 물렁한 상성, 도둑의 자루, 대장의 받침, 위험 고르기, 메달.
// 모두 c.rules.v5 (data/v5/tuning.js) 뒤에서만 불린다: 1부·봄숲·끝없는 숲은 여기를 지나지 않는다. 난수를 뽑지 않는다.
import { DT, HERO, PAD, HIGH_GROUND, STATUS, PERK_RULE } from '../data/constants.js';
import { ENEMIES, flies } from '../data/enemies.js';
import { V5_TOWERS, V5_FORMS } from '../data/v5/towers.js';
import { V5_MATCH, V5_ROLL } from '../data/v5/tuning.js';
import { stageOf } from '../data/v5/stages.js';
import { TOWER_ORDER } from '../data/towers.js';
import { addMoney, earnMoney, bump, dist2, dec } from './world.js';
import { towerMemory, plotCoverage, panelDps, auras } from './towers.js';
import { expectedDps } from './damage-forecast.js';
import { removeEnemy, turnHome } from './enemies.js';
import { preview, callState } from './waves.js';
import { charge, lay, launchArc } from './combat.js';

const NONE = Object.freeze([]);
const five = n => Math.round(n / 5) * 5;

// ---- 판을 연다 ----
export function openStage(c, stage) {
  const s = c.s, links = new Map(s.plots.map(p => [p.id, []]));
  for (const [a, b] of c.data.MAP.links) { links.get(a).push(b); links.get(b).push(a); }
  c.v5 = { links, still: 0, ...fresh() };
  s.stage5 = stage; s.links = c.data.MAP.links; s.risk = null; s.evolveCut = 0; s.medals = null; s.hero.boost = null;
}
// 재도전이 되돌리는 것: 어느 웨이브에 위험을 받았나, 냈던 위험, 할인, 메달 셈.
const fresh = () => ({ bold: [], offered: [], families: [], peak: 0, lost: 0 });
export const v5Saved = c => ({ bold: [...c.v5.bold], offered: [...c.v5.offered], families: [...c.v5.families], peak: c.v5.peak, lost: c.v5.lost, cut: c.s.evolveCut });
export function v5Restore(c, row) {
  const { cut = 0, ...rest } = row ?? {};
  Object.assign(c.v5, fresh(), structuredClone(rest), { still: 0 });
  c.s.evolveCut = cut; c.s.risk = null; c.s.medals = null; c.s.hero.boost = null;
  refreshLinks(c, true);
}

// ---- 이음과 공명 ----
export const linkedTowers = (c, plotId) => (c.v5.links.get(plotId) ?? NONE).map(id => c.towerById.get(c.plotById.get(id)?.towerId)).filter(Boolean);
const grown = t => t.level >= 2;
const partnerOf = (c, t, def) => linkedTowers(c, t.plotId).find(o => o.type === def.partner && grown(o)) ?? null;
// 판이 바뀌면(짓기, 팔기, 진화, 되돌리기) 부른다: 공명을 다시 맺고 모든 초소의 숫자와 예보를 새로 읽게 한다 (c.revision).
export function refreshLinks(c, quiet = false) {
  const s = c.s, v = c.v5;
  for (const t of s.towers) {
    const def = t.form ? V5_FORMS[t.form] : null, on = def?.stage === 3 && !!partnerOf(c, t, def);
    if (on !== t.reso) { t.reso = on; if (!quiet) c.emit('resonance', { towerId: t.id, on }); }
    if (!v.families.includes(t.type)) v.families.push(t.type);
  }
  v.peak = Math.max(v.peak, s.towers.length);
  c.revision++;
  auras(c);
}

// ---- 값 ----
const copiesOf = (c, family, except) => c.s.towers.reduce((n, t) => n + (t.type === family && t !== except ? 1 : 0), 0);
export function buildCost(c, family, except = null) {
  const mul = c.rules.v5.copies;
  return five(V5_TOWERS[family].baseCost * mul[Math.min(mul.length - 1, copiesOf(c, family, except))]);
}
export const evolveCost = (c, def) => five(def.cost * (1 - c.s.evolveCut));
export const v5Refund = (c, t) => t.level === 1 && t.buildT < c.rules.v5.undo ? t.invested : Math.floor(t.invested * c.rules.v5.refund);

// ---- 한 초소의 숫자 (towers.js model과 같은 꼴) ----
const rowOf = (family, form) => form ? V5_FORMS[form].row : V5_TOWERS[family].base;
export function v5Model(c, family, form, reach, { reso = false, aim = 0, stretch = 0 } = {}) {
  const f = V5_TOWERS[family], def = form ? V5_FORMS[form] : null, b = rowOf(family, form), ab = def?.ability ?? null, on = reso ? def.reso : null;
  const damage = b.dmg ?? b.sting ?? b.beam?.base ?? 0, level = def?.stage ?? 1, prey = on?.groundPrey ? { ...b.prey, swarm: on.groundPrey } : b.prey ?? null;
  return {
    id: def?.look ?? null, form, level, reso: on, cap: c.rules.v5.cap[level - 1], dtype: def?.dtype ?? f.dtype, air: f.air || !!on?.air, dmg: damage,
    rate: b.rate && !b.beam ? b.rate : b.pulse ? 1 / b.pulse : 4, range: (b.range ?? 0) * reach * (1 + stretch), minRange: b.minRange ?? 0,
    splash: (b.splash ?? 0) * (1 + (on?.wide ?? 0)), knock: b.knock ?? 0, burst: b.burst ? { ...b.burst } : null, slow: b.slow ?? 0, wet: b.wet ?? 0, pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? 1, bees: b.bees ? b.bees + (ab?.bees ?? 0) : 0, poison: b.poison ?? 0, poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, melt: b.melt ?? 0, hunt: prey ? { mul: 1, tags: NONE, prey } : null, chains: (b.chains ?? 1) + (ab?.chains ?? 0), jump: b.jump ?? 0, stun: b.stun ?? 0,
    traps: b.traps ?? 0, pop: b.pop ?? 0, surface: b.surface ?? 0, bare: b.bare ?? 0, crit: damage ? Math.min(PERK_RULE.maxCrit, STATUS.baseCrit + (b.crit ?? 0) + aim) : 0,
    armorPierce: b.armorPierce ?? 0, beam: b.beam ? { ...b.beam } : null, airBurst: !!b.airBurst, ground: b.ground ?? 0,
    guard: b.guard ?? 0, cover: b.cover ?? 0, restraw: b.restraw ?? 0, scare: b.scare ?? 0, taunt: b.taunt ?? 0, ring: b.ring ?? 0, dig: b.dig ?? 0, ability: ab,
  };
}
const reachAt = (c, plotId) => c.plotById.get(plotId)?.high ? HIGH_GROUND.range : 1;
// 이은 공명이 이 새총에게 주는 것: 치명독은 치명, 분신상은 사거리.
function lent(c, t) {
  let aim = 0, stretch = 0;
  if (t.type === 'sling') for (const o of linkedTowers(c, t.plotId)) if (o.reso) {
    const r = V5_FORMS[o.form].reso;
    aim = Math.max(aim, r.hunt ?? 0); stretch = Math.max(stretch, r.sling ?? 0);
  }
  return { aim, stretch };
}
export const v5TowerModel = (c, t) => v5Model(c, t.type, t.form, reachAt(c, t.plotId), { reso: t.reso, ...lent(c, t) });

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
// 표식 걸린 놈부터(과전류), 이은 말벌이 노리는 놈부터(새총). 없으면 null: 늘 하던 대로 고른다.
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
// 폭풍노: 여섯 번 쏠 때마다 번개가 셋에게 튄다.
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
// 천라망: 새가 떨어진 자리에 이은 덫 초소의 덫 하나.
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
  const cost = evolveCost(c, def), reason = refusal(c, t, def, cost);
  if (reason) return reason;
  addMoney(c.s, -cost); bump(t, 'invested', cost);
  c.s.evolveCut = 0; c.everUpgrade = true;
  t.level = def.stage; t.form = def.id; t.branchId = def.look; t.buildT = 0;
  if (def.target) t.targetMode = def.target;
  if (c.s.hero.swapTowerId === t.id) c.s.hero.swapTowerId = undefined;
  // 덫의 꼴이 바뀌면 깔린 것은 걷고 새로 깐다.
  if (t.type === 'trap') { const keep = c.s.traps.filter(q => q.owner !== t.id); c.s.traps.length = 0; c.s.traps.push(...keep); }
  c.emit('evolve', { towerId: t.id, plotId: p.id, family: t.type, form: def.id, level: t.level });
  refreshLinks(c);
}

// ---- 판과 카드가 읽는 것 (§4) ----
const linkRow = (c, plotId) => (c.v5.links.get(plotId) ?? NONE).map(id => { const o = c.towerById.get(c.plotById.get(id).towerId); return { plotId: id, towerId: o?.id ?? null, family: o?.type ?? null, level: o?.level ?? 0, form: o?.form ?? null }; });
const round = n => Math.round(n * 10) / 10;
const brief = (c, p, family, b, variant, base, mode) => ({ dps: panelDps(c, family, b), range: round(b.range), rate: Math.round(b.rate * 100) / 100, expected: expectedDps(c, p, family, b, variant, base, mode) });
export function v5Info(c, t) {
  const p = c.plotById.get(t.plotId), f = V5_TOWERS[t.type], def = t.form ? V5_FORMS[t.form] : null, m = towerMemory(c, t), b = m.base, kin = linkedTowers(c, p.id);
  const now = brief(c, p, t.type, b, 'now', b, t.targetMode), placement = plotCoverage(c, p, b);
  const row = {
    family: t.type, name: f.name, level: t.level, form: t.form, formName: def?.name ?? null, title: def?.name ?? f.name, desc: def?.desc ?? f.role, job: (def ?? f).job, beats: [...(def ?? f).beats], loses: [...(def ?? f).loses],
    kind: f.kind, support: f.support, strong: [...(def ?? f).beats], weak: [...(def ?? f).loses], dtype: b.dtype, air: b.air, dps: now.dps, expectedDps: now.expected, range: b.range, rate: b.rate,
    stars: 0, branchId: t.branchId, branchName: def?.name ?? null, targetMode: t.targetMode, kills: t.kills, dmgDealt: t.dmgDealt, chapterDamage: m.chapterDamage, chapterKills: m.chapterKills,
    recentDamage: m.recent.total, lanes: [...placement.lanes], placement, high: !!p.high, sellValue: v5Refund(c, t), invested: t.invested, nextCost: 0, paid: 0, due: 0, next: null, nextPreview: null, branchChoice: null,
    boosted: c.s.hero.boost === t.id, links: linkRow(c, p.id),
    resonance: def?.stage === 3 ? { active: t.reso, text: def.resoText, partner: def.partner } : null,
    evolve: nextForms(t).map(d => {
      const cost = evolveCost(c, d), reason = refusal(c, t, d, cost), ready = d.partner ? kin.some(o => o.type === d.partner && grown(o)) : false;
      const after = v5Model(c, t.type, d.id, reachAt(c, p.id), { reso: ready, ...lent(c, t) });
      // 2단 카드도 완성형과 짝을 미리 말한다.
      const last = d.stage === 3 ? d : Object.values(f.forms).find(x => x.from === d.id);
      return { id: d.id, name: d.name, stage: d.stage, desc: d.desc, job: d.job, beats: [...d.beats], loses: [...d.loses], cost, fullCost: d.cost, ok: reason === null, reason, partner: last.partner,
        partnerReady: kin.some(o => o.type === last.partner && grown(o)), resoText: last.resoText, finale: { id: last.id, name: last.name, desc: last.desc }, before: now, after: brief(c, p, t.type, after, d.id, null, d.target ?? t.targetMode) };
    }),
  };
  if (b.traps) row.traps = b.traps;
  return row;
}
export function v5Options(c, plotId, swap) {
  const p = c.plotById.get(plotId), budget = c.s.money + (swap?.invested ?? 0), near = p ? linkRow(c, p.id).filter(l => l.towerId !== null) : NONE;
  return TOWER_ORDER.map(family => {
    const f = V5_TOWERS[family], cost = buildCost(c, family, swap), copies = copiesOf(c, family, swap), b = v5Model(c, family, null, reachAt(c, plotId)), placement = plotCoverage(c, p, b), forms = Object.values(f.forms).filter(x => x.stage === 3);
    return { family, name: f.name, role: f.role, cost, firstDiscount: copies ? 0 : Math.round((1 - c.rules.v5.copies[0]) * 100) / 100, copies, job: f.job, beats: [...f.beats], loses: [...f.loses],
      affordable: budget >= cost, shortfall: Math.max(0, cost - budget), locked: !p?.open, covers: placement.lanes.length > 0, lanes: [...placement.lanes], placement, range: b.range, high: !!p?.high, air: f.air, traps: b.traps,
      kind: f.kind, support: f.support, strong: [...f.beats], weak: [...f.loses], dps: panelDps(c, family, b), expectedDps: p ? expectedDps(c, p, family, b) : 0,
      // 이은 터의 초소마다: 다른 종류면 서로 완성형을 열어 준다. mine·theirs는 그 이웃과 공명하는 완성형 이름.
      linksHere: near.map(l => ({ ...l, opens: l.family !== family, mine: forms.filter(x => x.partner === l.family).map(x => x.id),
        theirs: Object.values(V5_TOWERS[l.family].forms).filter(x => x.stage === 3 && x.partner === family && (l.level === 1 || x.id === l.form || x.from === l.form)).map(x => x.id) })) };
  });
}
export const v5Tag = (c, t) => ({ family: t.type, level: t.level, form: t.form, reso: t.reso, branchPending: false, nextCost: 0, paid: 0, starLevel: 0, starMax: null, starCost: null, starDue: null,
  ready: nextForms(t).some(d => refusal(c, t, d, evolveCost(c, d)) === null), dps: panelDps(c, t.type, towerMemory(c, t).base), next: null });

// ---- 도둑 (§1-6) ----
// 곳간이나 굴에 닿은 하나. 들판에서 나가면 true.
export function v5Arrive(c, e) {
  const s = c.s, rule = c.rules.v5;
  if (!e.boss && !e.home) {
    e.sack = (rule.sacks[e.type] ?? 4) * (e.elite ? rule.eliteSack : 1);
    c.emit('thief', { id: e.id, sack: e.sack, enemy: e.type, x: e.x, z: e.z });
    turnHome(c, e);
    return false;
  }
  const bite = e.boss ? Math.max(rule.bossBiteMin, Math.ceil(rule.bossBite[e.type] * e.hp / e.maxHp)) : e.sack, before = s.barn.hp;
  removeEnemy(c, e);
  s.barn.hp = Math.max(0, before - bite); s.barn.hitT = 0;
  bump(s.stats, 'leaks'); bump(s.stats.chapterStats, 'leaks');
  if (e.boss) c.emit('leak', { id: e.id, enemy: e.type, bite, hp: s.barn.hp });
  else { c.v5.lost++; bump(s.stats, 'stolen', bite); c.emit('sackLost', { value: bite, id: e.id, enemy: e.type, x: e.x, z: e.z, hp: s.barn.hp }); }
  if (e.boss) c.emit('bossLeak', { id: e.id, enemy: e.type, bite, lost: s.barn.hp === 0 });
  if (before >= 30 && s.barn.hp < 30 && s.barn.hp) c.emit('barnLow', { hp: s.barn.hp });
  return true;
}

// ---- 위험 고르기 (§1-8) ----
const riskAt = (c, wave) => stageOf(c.s.stage5).risks.find(r => r.wave === wave) ?? null;
function offerRisk(c) {
  const s = c.s, w = s.wave;
  if (s.risk || w.next === null || w.nextIn === null || c.v5.offered.includes(w.next)) return;
  const r = riskAt(c, w.next);
  if (!r) return;
  c.v5.offered.push(w.next);
  const enemies = r.more.map(g => ({ enemy: g.enemy, count: g.count, path: g.path }));
  s.risk = { wave: w.next, options: [{ id: 'safe', name: '그대로 간다', desc: '아무 일도 없다', enemies: [], reward: {} }, { id: 'bold', name: '더 부른다', desc: r.desc, enemies, reward: { ...r.reward } }] };
  c.emit('riskOffer', { options: s.risk.options, wave: w.next });
}
export function pickRisk(c, cmd) {
  const s = c.s;
  if (!s.risk || (cmd.pick !== 0 && cmd.pick !== 1)) return 'badArg';
  const { wave } = s.risk, r = riskAt(c, wave);
  s.risk = null;
  if (cmd.pick) {
    c.v5.bold.push(wave);
    if (r.reward.acorns) earnMoney(c, r.reward.acorns);
    if (r.reward.evolve) s.evolveCut = r.reward.evolve;
    preview(c); c.damageForecast = null;
  }
  c.emit('riskTaken', { pick: cmd.pick, wave, reward: cmd.pick ? { ...r.reward } : {} });
}
const SPECS = new WeakMap();
// 이 웨이브가 부르는 무리: 받은 위험이 있으면 그만큼 더.
export function v5Wave(c, index) {
  const base = c.data.WAVES[0][index - 1];
  if (!base || !c.v5?.bold.includes(index)) return base;
  if (!SPECS.has(base)) SPECS.set(base, Object.freeze({ ...base, groups: Object.freeze([...base.groups, ...riskAt(c, index).more]) }));
  return SPECS.get(base);
}
// 다음다음 웨이브: 길마다 동물과 마릿수.
export function v5Later(c) {
  const next = c.s.wave.next, wave = next === null ? null : v5Wave(c, next + 1), rows = new Map();
  for (const g of wave?.groups ?? NONE) {
    if (!rows.has(g.path)) rows.set(g.path, { pathId: g.path, enemies: [], counts: {} });
    const row = rows.get(g.path);
    if (!row.enemies.includes(g.enemy)) row.enemies.push(g.enemy);
    row.counts[g.enemy] = (row.counts[g.enemy] ?? 0) + g.count;
  }
  return [...rows.values()];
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
  offerRisk(c);
}
// 일찍 부른 만큼 대장의 기술이 돌아온다 (§1-9).
export function v5Called(c) {
  const s = c.s, seconds = (s.phase === 'build' ? 0 : s.wave.nextIn ?? 0) + c.skippedCountdown;
  if (!(seconds > 0)) return;
  if (s.hero.honeyCd && !(s.hero.honeyCd = dec(s.hero.honeyCd, seconds))) c.emit('honeyReady', {});
  charge(c, seconds / c.rules.v5.ultSeconds);
}
// 부른 웨이브가 시작한다: 답하지 않은 위험은 그대로 간 것이다.
export const v5WaveStart = c => { c.s.risk = null; };

// ---- 메달 (§3) ----
export function v5Medals(c) {
  const s = c.s, v = c.v5, done = s.towers.filter(t => t.level === 3);
  const special = { noCannon: !v.families.includes('cannon'), sixTowers: v.peak <= 6, noSack: v.lost === 0, fourFinales: done.length >= 4, twoResonances: done.filter(t => t.reso).length >= 2 }[stageOf(s.stage5).special.id];
  s.medals = { clear: true, barn: s.barn.hp >= 0.8 * s.barn.maxHp, special };
  return s.medals;
}
