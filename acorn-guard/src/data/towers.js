import { MAX_MONEY } from '../sim/world.js';

// Lv1–5 are independent. rate is attacks/s; pulse and beam.rampTime are seconds.
// sling: dmg, rate, range, shots, crit
// cannon: dmg, rate, range, minRange, splash, knock, burst:{count,dmg,splash}
// fountain: pulse, dmg, range, slow, wet, freezeEvery, freezeDur, knock, pierce
// hive: rate, range, bees, sting, poison (DPS/stack), poisonMax, shred (armor/stack)
// shroom: dmg, rate, range, chains (total targets), jump, stun, splash
// mirror: range, beam:{base,mult,rampTime,beams}
// lantern: detect, fear (slow), rangeBuff, dmgBuff, range, owls:{count,dmg,rate,armorPierce}
// tree: yield, direct, waveBonus, goldShare. All distances are meters, chances are fractions.
//
// v1.2 roles: every family has `kind` ('attack' | 'support' | 'economy'), `strong` and `weak`
// lists of ROLE_TAGS and, for supports, `support` ('slow' | 'reveal'). A branch may override
// `strong`/`weak` when its mechanics change the matchup (e.g. the armor-piercing sniper).
// Upgrade efficiency rises with level (see EFFICIENCY below and efficiencyTable()).
export const ROLE_TAGS = Object.freeze(['swarm', 'fast', 'armored', 'flying', 'hidden', 'tank']);
export const TOWER_ORDER = ['sling', 'cannon', 'tree', 'lantern', 'fountain', 'hive', 'shroom', 'mirror'];
export const COST_MULT = [1, 0.9, 1.6, 2.8, 5];
const shot = (dmg, rate, range, extra = {}) => ({ dmg, rate, range, ...extra });
const sling = (dmg, rate, range, extra) => shot(dmg*1.3, rate*1.2, range*1.2, extra);
export const SLING_PIERCE = Object.freeze({ distance: 1.2, damage: 0.5 });
const water = (pulse, dmg, slow, range, extra = {}) => ({ pulse, dmg, slow, range, wet: 2, ...extra });
const hive = (bees, sting, poison, poisonMax = 5, shred = 0, melt = 0) => ({ bees, sting, poison, poisonMax, shred, melt, range: 6, rate: 1 });
const arc = (dmg, rate, range, chains, jump = 2.5) => ({ dmg, rate, range, chains, jump });
// pierce: the share of the ray's heat that the animals standing in it behind the target take (0: none).
const light = (base, range, mult = 4, rampTime = 1.5, beams = 1, pierce = 0.5) => ({ range, beam: { base, mult, rampTime, beams, pierce } });
const lamp = (detect, fear, rangeBuff, dmgBuff = 0) => ({ detect, fear, rangeBuff, dmgBuff });
const owl = (detect, count, dmg) => ({
  ...lamp(detect, 0.15, 0), range: detect, owls: { count, dmg, rate: 0.9, armorPierce: 0.5 },
});
const tree = (income, goldShare = 0, direct = false, waveBonus = 0) => ({ yield: income, goldShare, direct, waveBonus });
const branch = (id, name, desc, levels, overrides = {}) => ({ id, name, desc, levels, ...overrides });
const roles = (kind, strong, weak, support = null) => ({ kind, strong, weak, support });
function family(id, name, role, unlockChapter, baseCost, air, dtype, tags, levels, A, B) {
  return { family: id, name, role, unlockChapter, baseCost, air, dtype, ground: true, ...tags,
    limit: id === 'tree' ? 5 : null, levels, branches: { A, B } };
}

export const TOWERS = {
  sling: family('sling', '솔방울 새총', '뒤따르는 한 마리까지 빠르게 쏴요', 1, 100, true, 'phys',
    roles('attack', ['fast', 'flying', 'tank'], ['armored', 'swarm']),
    // v2: Lv2 hits 13 (was 12), so the first upgrade adds more damage per acorn than a new Lv1 sling.
    [sling(7, 1.6, 5.5), sling(13, 1.8, 5.5), sling(22, 2, 6)],
    // Third/fourth round: the two branches split their prey (`hunt`). The sniper keeps the long reach,
    // the crit and the armour-piercing dart and hits elites, bosses and armour 2.4× (at Lv5 it did
    // 160-200 DPS on anything, the least per acorn of every Lv5 branch); the rapid sling hits runners
    // and anything in the air 1.6×.
    // Fifth round (value check): at 2.4× the Lv5 sniper sat fifth per acorn on elites and below
    // half the queen on armour, so a maxed sniper felt like a plain sling. Now 3× (the crit stays
    // inside the D9 budget): the cheapest boss killer per acorn (the lens still hits a boss twice as
    // hard per plot), behind the dear mirrors on crowned columns. 2.6× left newcomers stuck in
    // chapter 2 and did not change the no-hive control (the reach, not the multiplier, decides it).
    branch('sniper', '저격 망루', '보스·정예·갑옷 한 마리에 좋아요 · 그들에게 3배, 아주 멀리서',
      [sling(154, 0.55, 10, { hunt: { mul: 3, tags: ['tank', 'armored'] } }),
       sling(230, 0.6, 12, { crit: 0.25, hunt: { mul: 3, tags: ['tank', 'armored'] } })],
      { air: true, dtype: 'pierce', limit: 8, strong: ['tank', 'armored', 'flying'], weak: ['swarm'] }),
    // Fifth round: 2.4× (was 1.6×); on its own prey it did half the queen's damage per acorn.
    branch('rapid', '연발 새총', '빠른 적과 하늘 무리에 좋아요 · 그들에게 2.4배',
      [sling(19, 1.5, 6, { shots: 3, hunt: { mul: 2.4, tags: ['fast', 'flying'] } }),
       sling(23, 1.8, 6.5, { shots: 4, hunt: { mul: 2.4, tags: ['fast', 'flying'] } })],
      { strong: ['fast', 'flying'], weak: ['armored', 'swarm'] })),
  cannon: family('cannon', '밤송이 대포', '밤송이가 터져 땅 위의 무리를 맞혀요', 1, 150, false, 'blast',
    roles('attack', ['swarm', 'armored'], ['fast', 'flying', 'hidden']),
    [shot(22, 0.6, 6, { splash: 1.4 }), shot(39, 0.65, 6, { splash: 1.5 }), shot(65, 0.7, 6.5, { splash: 1.7 })],
    // Third round: the burst's spikes outdid the mortar everywhere. The mortar now fires heavier
    // shells with a tighter blast that crack armour (half of it), from far enough to cover two bends;
    // the burst keeps its spikes for close swarms with fewer, lighter shards.
    branch('mortar', '박격포', '갑옷 행렬·큰 적에 좋아요 · 아주 멀리서 갑옷을 깨는 큰 포탄',
      [shot(232, 0.4, 9.5, { minRange: 2, splash: 1.6, knock: 0.6, armorPierce: 0.5 }),
       shot(363, 0.45, 10.5, { minRange: 2, splash: 1.45, knock: 0.8, armorPierce: 0.5 })],
      { strong: ['armored', 'tank'], weak: ['fast', 'flying', 'hidden'] }),
    branch('burst', '가시 폭탄', '가까이 몰린 떼에 좋아요 · 터지며 가시가 흩어져요',
      [shot(89, 0.7, 7, { splash: 1.4, burst: { count: 3, dmg: 25, splash: 0.8 } }),
       shot(135, 0.8, 7, { splash: 1.5, burst: { count: 4, dmg: 34.5, splash: 0.8 } })],
      { strong: ['swarm'], weak: ['fast', 'flying', 'hidden', 'tank'] })),
  fountain: family('fountain', '옹달샘 분수', '물결이 적을 적시고 느리게 해요', 2, 120, false, 'frost',
    roles('support', ['fast'], ['tank'], 'slow'),
    [water(1.2, 4, 0.30, 5.0), water(1.1, 7, 0.35, 5.3), water(1, 12, 0.40, 5.6)],
    branch('freeze', '얼음 샘', '빠른 무리를 묶어 둘 때 · 가끔 얼려요',
      // v2: a support, not a wall: Lv5 freezes for 1 s every third pulse (about a third of the time).
      [water(1, 23, 0.4, 5.6, { freezeEvery: 4, freezeDur: 0.8 }), water(1, 43, 0.45, 6.0, { freezeEvery: 3, freezeDur: 1.0 })],
      { strong: ['fast', 'swarm'] }),
    branch('jet', '물대포', '곳간 앞에서 밀어낼 때 · 뒤로 밀어요',
      [water(1, 25, 0, 6, { knock: 1.6, pierce: 1 }), water(1.2, 61, 0.3, 6.5, { knock: 2.4, pierce: 3 })],
      { weak: ['tank', 'flying'] })),
  hive: family('hive', '꿀벌집', '벌떼가 갑옷을 뚫는 독침을 쏴요', 3, 175, true, 'poison',
    roles('attack', ['armored', 'flying'], ['swarm']),
    // v2: stings and poison a quarter stronger at every level, so the hive owns armored and sky roads.
    // Third round: then 15 % less at every level; the cheapest of the dear towers had become the best
    // at everything, above the shroom and the mirror on their own roads (tools/tower-duel.mjs).
    // v3.1 (owner: "벌이 별로 안좋네 독데미지를 더 올리고 방어력 하락같은 추가 버프"): poison half again as strong at
    // every level and branch, and every hive's poison now wears armour down (shred per stack; the hornet more).
    [hive(2, 4.25, 4.8, 5, 1), hive(3, 7.45, 8, 5, 1), hive(4, 11.7, 14.3, 5, 1)],
    // Fourth round: the tags follow tools/tower-duel.mjs. The queen leads on air, armour and runners
    // (and even crowned columns); the hornet only on a lone boss, plus its melt for every tower.
    // Fifth round: the duels put the queen first per acorn on armour, runners and air, but on the real
    // map the hives already trail: the chapter 5 west road held better with Lv5 slings in their place
    // (the sniper's reach covers two roads and a sky lane; strategy-probe no-hive, ten seeds). Kept.
    branch('queen', '여왕벌', '하늘·갑옷·빠른 무리에 좋아요 · 벌이 흩어져요', [hive(7, 15.95, 19, 5, 1.5), hive(10, 20.2, 24, 8, 1.5)],
      { strong: ['flying', 'armored', 'fast'], weak: ['swarm'] }),
    // Third round: the hornet's poison melts its target, which takes +20 % / +30 % from every tower.
    branch('hornet', '말벌', '보스 한 마리에 좋아요 · 독 맞은 적이 모든 피해를 더 받아요', [hive(4, 38, 14.3, 5, 3, 0.2), hive(6, 55, 16, 5, 3, 0.3)],
      { strong: ['tank'], weak: ['swarm'] })),
  // v2: lightning runs through the ground, so mushrooms leave the sky to slings, hives, mirrors and owls.
  shroom: family('shroom', '번개 버섯', '땅 위의 적에게 번개가 튀어요', 4, 200, false, 'elec',
    roles('attack', ['swarm', 'armored', 'fast'], ['tank', 'flying']),
    // v2 third round: ground-only and dearer than the hive, so every level hits 2.2× the earlier v2
    // numbers: on its roads (armour, runners, ground crowds) it beats the hive and the cannon
    // (tools/tower-duel.mjs).
    [arc(32, 0.9, 5.5, 3), arc(56, 1, 5.5, 3), arc(92, 1, 6.0, 4)],
    branch('storm', '천둥 버섯', '빠른 무리·줄지은 갑옷에 좋아요 · 번개가 열 마리까지 튀어요',
      [arc(134, 1, 6.0, 7, 3.2), arc(197, 1.2, 6.5, 10, 3.2)],
      { strong: ['fast', 'armored'], weak: ['tank', 'flying'] }),
    branch('coil', '감전 버섯', '정예·보스 한 마리에 좋아요 · 그들에게 1.8배, 큰 번개와 기절',
      // Third round: a tighter bolt (splash 0.3/0.4) so the coil is the single-target branch and the
      // storm owns crowds and runners. Fourth round: 1.8× on elites and bosses (`hunt`), where it
      // trailed the cheaper sniper per acorn.
      [{ ...arc(269, 0.8, 6.0, 1), stun: 0.5, splash: 0.3, hunt: { mul: 1.8, tags: ['tank'] } },
       { ...arc(482, 0.9, 6.5, 1), stun: 0.5, splash: 0.4, hunt: { mul: 1.8, tags: ['tank'] } }],
      { strong: ['tank', 'armored'], weak: ['swarm', 'flying'] })),
  // v3.1: nobody could tell when to build it. Now it has one plain job: a ray that goes THROUGH a file of
  // animals and grows hotter the longer the mirror keeps shining, so it belongs at the end of a straight.
  mirror: family('mirror', '햇살 거울', '빛줄기가 줄지은 적을 꿰뚫어요 · 곧은 길 끝에 세워요', 5, 250, true, 'beam',
    // Third round: the role tags follow the duels. A beam that has to start over on every new body is
    // poor against swarms and runners and best on long-lived armour, elites and bosses.
    roles('attack', ['tank', 'armored', 'swarm'], ['fast']),
    // v2: a quarter brighter at every level; elites and bosses also take beam ×1.5 (MATCHUP.tank).
    // Third round: 15 % brighter again, so the dearest tower leads on its own roads.
    [light(20.1, 6.5), light(40.25, 6.5), light(77.6, 7)],
    // Third round: the lens heats up in 2.5 s (was 4), so it clearly leads on elites and bosses.
    branch('lens', '돋보기', '보스·정예를 녹여요 · 한 줄기를 아주 뜨겁게', [light(76.2, 7, 8, 2.5), light(152.4, 8, 8, 2.5)]),
    branch('prism', '프리즘', '길이 굽은 곳에 좋아요 · 빛을 여러 갈래로 나눠요', [light(67.55, 7, 3, 1.5, 3, 0.25), light(80.5, 7.5, 3, 1.5, 5, 0.25)],
      { strong: ['armored', 'tank', 'flying'], weak: ['swarm'] })),
  lantern: family('lantern', '반딧불 등', '숨은 적을 찾고 곁의 초소를 도와요', 2, 125, false, 'phys',
    roles('support', ['hidden'], [], 'reveal'),
    [lamp(5.4, 0.1, 0.1), lamp(5.8, 0.12, 0.12), lamp(6.2, 0.15, 0.15)],
    branch('bell', '경보 종', '곁에 초소가 많을 때 · 피해를 키워요', [lamp(6.2, 0.15, 0.15, 0.2), lamp(7.0, 0.15, 0.2, 0.3)]),
    branch('owl', '부엉이 둥지', '하늘·숨은 적이 올 때 · 부엉이가 사냥해요', [owl(6.2, 1, 45), owl(6.6, 2, 70)],
      { air: true, dtype: 'phys', strong: ['hidden', 'flying'] })),
  tree: family('tree', '도토리 나무', '웨이브마다 도토리가 열려요', 1, 60, false, 'phys',
    roles('economy', [], []),
    // §20.D D8: a new tree pays back in 6–8 waves, each upgrade in 4–6 (golden pieces are worth
    // COIN.goldMul, markets add their clear-bonus share); TUNING.treeMul scales the table per chapter.
    [tree(8), tree(18), tree(36)],
    branch('goldtree', '황금 도토리나무', '귀한 황금 도토리가 열려요', [tree(37, 0.2), tree(67, 0.2)]),
    branch('market', '도토리 장터', '지갑을 채우고 웨이브 보너스를 늘려요',
      [tree(64, 0, true, 0.08), tree(116, 0, true, 0.15)])),
};
// v2 playtest ("타워 밀도가 낮고 커버 범위가 작다", "레벨 높은 장비의 메리트를 못 느낀다"): every
// tower reaches RANGE_SCALE× farther, and branch levels hit harder (Lv4 ×HIGH_LEVEL[0], Lv5 ×HIGH_LEVEL[1])
// on every damage field, so the efficiency curve rises to 1.3 / 1.6 (EFFICIENCY.curve).
const RANGE_SCALE = 1.15, HIGH_LEVEL = [1.08, 1.18];
for (const f of Object.values(TOWERS)) {
  if (f.kind === 'economy') continue;
  const all = [...f.levels, ...Object.values(f.branches).flatMap(b => b.levels)];
  for (const b of all) if (b.range) b.range = Math.round(b.range * RANGE_SCALE * 100) / 100;
  for (const br of Object.values(f.branches)) br.levels.forEach((b, i) => {
    const k = HIGH_LEVEL[i];
    for (const key of ['dmg', 'sting', 'poison']) if (b[key]) b[key] *= k;
    if (b.beam) b.beam.base *= k;
    if (b.owls) b.owls.dmg *= k;
    if (b.burst) b.burst.dmg *= k;
  });
}
export function levelCost(family, level, discount = 1) {
  const base = TOWERS[family].baseCost, k = Math.max(0, level - 5);
  const cost = k ? Math.round(base * COST_MULT[4]) * 1.28 ** k : base * COST_MULT[level - 1];
  return Math.min(MAX_MONEY, Math.round(Math.round(cost) * discount));
}
// Role tags of a family at a level (branched towers use the branch's override when it has one).
export function towerRoles(family, level = 1, key = null) {
  const f = TOWERS[family], b = level >= 4 && key ? f.branches[key] : null;
  return { kind: f.kind, support: f.support, strong: [...(b?.strong ?? f.strong)], weak: [...(b?.weak ?? f.weak)] };
}

// ---- Upgrade efficiency budget (§20.11 with §20.D D9) ----
// Each branch is measured on its primary metric per acorn invested (cumulative level costs):
// focused branches on single-target DPS, crowd branches on throughput = single-target DPS × typical
// targets. Lv2–3 use the family metric. Targets: about 1.05× (Lv2), 1.1× (Lv3), 1.2× (Lv4) and at
// most 1.35× (Lv5) of Lv1 on the same metric. Lanterns (support) and trees (payback) are excluded.
export const EFFICIENCY = Object.freeze({ curve: Object.freeze([1, 1.05, 1.1, 1.3, 1.6]), spacing: 1.2, baseCrit: 0.06,
  crowd: Object.freeze({ cannon: true, fountain: true, shroom: true, storm: true, prism: true, queen: true, mortar: true,
    burst: true, freeze: true }) });
function singleTarget(b) {
  const crit = 1 + EFFICIENCY.baseCrit + (b.crit ?? 0);
  if (b.beam) return b.beam.base * b.beam.mult * crit;
  if (b.owls) return b.owls.dmg * b.owls.rate * b.owls.count * crit;
  if (b.bees) return b.bees * b.sting * b.rate * crit + b.poison * b.poisonMax;
  if (b.pulse) return b.dmg / b.pulse * crit;
  return (b.dmg ?? 0) * (b.rate ?? 0) * (b.shots ?? 1) * crit;
}
function targets(b) {
  if (b.beam?.beams > 1) return b.beam.beams;
  if (b.chains > 1) return (1 - 0.8 ** b.chains) / (1 - 0.8);
  if (b.pulse) return 1 + b.range / EFFICIENCY.spacing;
  if (b.splash) return 1 + b.splash / EFFICIENCY.spacing;
  return 1;
}
export function efficiencyMetric(b, crowd) {
  if (!crowd) return singleTarget(b);
  let total = singleTarget(b) * targets(b);
  // A spike lands inside the column with ~60% probability. There it can splash neighbours
  // on either side, unlike the primary shell aimed at the front of the column.
  if (b.burst) total += b.burst.count * b.burst.dmg * b.rate * 0.6 * (1+2*b.burst.splash/EFFICIENCY.spacing);
  if (b.bees > 1 && b.poisonMax) total += b.poison * b.poisonMax * (Math.min(b.bees, 3) - 1); // a spread swarm poisons up to 3 bodies
  return total;
}
// [{ level, key, id, ratio }] for every attacking level of a family (ratio vs Lv1 on the same metric).
export function efficiencyTable(family) {
  const f = TOWERS[family], rows = [];
  if (f.kind === 'economy' || family === 'lantern') return rows;
  let invested = 0;
  const cum = [];
  for (let l = 1; l <= 5; l++) { invested += levelCost(family, l); cum.push(invested); }
  const familyCrowd = !!EFFICIENCY.crowd[family];
  const per = (b, l, crowd) => efficiencyMetric(b, crowd) / cum[l - 1];
  f.levels.forEach((b, i) => rows.push({ level: i + 1, key: null, id: null,
    ratio: per(b, i + 1, familyCrowd) / per(f.levels[0], 1, familyCrowd) }));
  for (const [key, br] of Object.entries(f.branches)) {
    const crowd = !!EFFICIENCY.crowd[br.id];
    br.levels.forEach((b, i) => rows.push({ level: i + 4, key, id: br.id,
      ratio: per(b, i + 4, crowd) / per(f.levels[0], 1, crowd) }));
  }
  return rows;
}
