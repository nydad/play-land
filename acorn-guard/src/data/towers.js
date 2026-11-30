// All levels are independent. rate is attacks/s; pulse and beam.rampTime are seconds.
// sling: dmg, rate, range, shots, crit
// cannon: dmg, rate, range, minRange, splash, knock, burst:{count,dmg,splash}
// fountain: pulse, dmg, range, slow, wet, freezeEvery, freezeDur, knock, pierce
// hive: rate, range, bees, sting, poison (DPS/stack), poisonMax, shred (armor/stack)
// shroom: dmg, rate, range, chains (total targets), jump, stun, splash
// mirror: range, beam:{base,mult,rampTime,beams}
// trap: dmg (pop damage), rate (traps laid per s), range (traps lie on road points within this many m of the tower),
//   traps (most traps this tower has on the road at once), stun (toss: s the popped animal is stopped, D3 rules),
//   pop (0 = only the frontmost animal on the trap; > 0 = every ground animal within pop m of it), surface (s a
//   popped mole stays above ground), bare (s the popped animal's armour counts 0 for every hit), armorPierce, hunt.
//
// v1.2 roles: every family has `kind` ('attack' | 'support'), `strong` and `weak`
// lists of ROLE_TAGS and, for supports, `support` ('slow'). A branch may override
// `strong`/`weak` when its mechanics change the matchup (e.g. the armor-piercing sniper).
// Upgrade efficiency rises with level (see EFFICIENCY below and efficiencyTable()).
export const ROLE_TAGS = Object.freeze(['swarm', 'fast', 'armored', 'flying', 'hidden', 'rolling', 'healer', 'tank']);
export const RAPID_BOUNCE = Object.freeze({ range: 2.4, damage: 0.5 });
export const TOWER_ORDER = ['sling', 'cannon', 'trap', 'fountain', 'hive', 'shroom', 'mirror'];
export const COST_MULT = [1, 1.08, 1.92, 3.36, 6];
const shot = (dmg, rate, range, extra = {}) => ({ dmg, rate, range, ...extra });
const sling = (dmg, rate, range, extra) => shot(dmg, rate * 1.2, range * 1.2, extra);
const water = (pulse, dmg, slow, range, extra = {}) => ({ pulse, dmg, slow, range, wet: 2, ...extra });
const hive = (bees, sting, poison, poisonMax = 5, shred = 1, melt = 0) => ({ bees, sting, poison, poisonMax, shred, melt, range: 6, rate: 1 });
const arc = (dmg, rate, range, chains, jump = 2.5) => ({ dmg, rate, range, chains, jump });
const light = (base, range, mult = 4, rampTime = 1.5, beams = 1) => ({ range, beam: { base, mult, rampTime, beams } });
const snare = (dmg, rate, range, traps, stun, extra = {}) => ({ dmg, rate, range, traps, stun, pop: 0, surface: 2.5, ...extra });
const branch = (id, name, desc, levels, overrides = {}) => ({ id, name, desc, levels, ...overrides });
const roles = (kind, strong, weak, support = null) => ({ kind, strong, weak, support });
// target (v2.1): the target mode a new tower of the family starts with (default 'first'; the player can change it).
function family(id, name, role, unlockChapter, baseCost, air, dtype, tags, levels, A, B, target = 'first') {
  return { family: id, name, role, unlockChapter, baseCost, air, dtype, ground: true, ...tags,
    levels, branches: { A, B }, target };
}

export const TOWERS = {
  sling: family('sling', '솔방울 새총', '한 마리씩 빠르게 쏴요 · 하늘도 맞혀요', 1, 100, true, 'phys',
    roles('attack', ['fast', 'flying'], ['armored', 'swarm']),
    [sling(10.5, 1.6, 5.5), sling(19.5, 1.8, 5.5), sling(33, 2, 6)],
    branch('sniper', '저격 망루', '보스·정예·갑옷 한 마리에 좋아요 · 그들에게 3배, 아주 멀리서',
      [sling(216, 0.55, 10, { hunt: { mul: 3, tags: ['tank', 'armored'] } }),
       sling(317, 0.6, 12, { crit: 0.25, hunt: { mul: 3, tags: ['tank', 'armored'] } })],
      { air: true, dtype: 'pierce', limit: 8, strong: ['tank', 'armored', 'flying'], weak: ['swarm'] }),
    branch('rapid', '연발 새총', '빠르거나 나는 적에게 2.4배로 쏴요. 첫 탄은 곁의 한 마리도 맞혀요',
      [sling(32, 1.5, 6, { shots: 3, hunt: { mul: 2.4, tags: ['fast', 'flying'] } }),
       sling(40, 1.8, 6.5, { shots: 4, hunt: { mul: 2.4, tags: ['fast', 'flying'] } })],
      { strong: ['fast', 'flying'], weak: ['armored', 'swarm'] })),
  cannon: family('cannon', '밤송이 대포', '펑! 땅 위에 몰린 무리를 한꺼번에 맞혀요', 1, 150, false, 'blast',
    roles('attack', ['swarm', 'armored'], ['fast', 'flying', 'hidden']),
    [shot(24.64, 0.6, 6, { splash: 1.4 }), shot(43.68, 0.65, 6, { splash: 1.5 }), shot(72.8, 0.7, 6.5, { splash: 1.7 })],
    branch('mortar', '박격포', '갑옷 행렬·큰 적에 좋아요 · 멀리서 껍데기를 깨뜨려요',
      [shot(259.84, 0.4, 9.5, { minRange: 2, hunt: { mul: 1.85, tags: ['armored'] }, splash: 1.6, knock: 0.6, armorPierce: 0.5 }),
       shot(406.56, 0.45, 10.5, { minRange: 2, hunt: { mul: 1.85, tags: ['armored'] }, splash: 1.9, knock: 0.8, armorPierce: 0.5 })],
      { strong: ['armored', 'tank'], weak: ['fast', 'flying', 'hidden'] }),
    branch('burst', '가시 폭탄', '가까이 몰린 떼에 좋아요 · 터지며 가시가 흩어져요',
      [shot(99.68, 0.7, 7, { hunt: { mul: 1.8, tags: ['swarm'] }, splash: 1.4, burst: { count: 3, dmg: 28, splash: 0.8 } }),
       shot(151.2, 0.8, 7, { hunt: { mul: 1.8, tags: ['swarm'] }, splash: 1.5, burst: { count: 4, dmg: 38.64, splash: 0.8 } })],
      { strong: ['swarm'], weak: ['fast', 'flying', 'hidden', 'tank'] })),
  fountain: family('fountain', '옹달샘 분수', '물결로 적셔서 느리게 해요', 2, 120, false, 'frost',
    roles('support', ['swarm'], ['tank', 'flying'], 'slow'),
    [water(1.2, 4, 0.30, 5.0), water(1.1, 7, 0.35, 5.3), water(1, 12, 0.40, 5.6)],
    branch('freeze', '얼음 샘', '빠른 무리를 묶어 둘 때 · 가끔 얼려요',
      // v2: a support, not a wall: Lv5 freezes for 1 s every third pulse (about a third of the time).
      [water(1, 23, 0.4, 5.6, { freezeEvery: 4, freezeDur: 0.8 }), water(1, 43, 0.45, 6.0, { freezeEvery: 3, freezeDur: 1.0 })],
      { strong: ['swarm'] }),
    branch('jet', '물대포', '뒤따라오는 무당벌레를 물줄기로 밀어내요',
      [water(1, 25, 0, 6, { knock: 1.6, pierce: 1 }), water(1.2, 61, 0.3, 6.5, { knock: 2.4, pierce: 3 })],
      { strong: ['healer'], weak: ['tank', 'flying'] })),
  hive: family('hive', '꿀벌집', '독이 쌓이면 갑옷이 약해져요 · 하늘도 쫓아요', 3, 175, true, 'poison',
    roles('attack', ['armored', 'tank'], ['swarm', 'rolling']),
    [hive(2, 4.25, 4.8), hive(3, 7.45, 8), hive(4, 11.7, 14.3)],
    branch('queen', '여왕벌', '갑옷 입은 적이 줄지어 오면 벌이 흩어져 독을 쌓아요', [hive(7, 15.95, 19, 5, 1.5), hive(10, 20.2, 24, 8, 1.5)],
      { strong: ['armored'], weak: ['swarm', 'rolling'] }),
    // Third round: the hornet's poison melts its target, which takes +20 % / +30 % from every tower.
    branch('hornet', '말벌', '보스 한 마리에 좋아요 · 독 맞은 적이 모든 피해를 더 받아요', [hive(4, 38, 14.3, 5, 3, 0.2), hive(6, 55, 16, 5, 3, 0.3)],
      { strong: ['tank'], weak: ['swarm'] })),
  // v2: lightning runs through the ground, so mushrooms leave the sky to slings, hives and mirrors.
  shroom: family('shroom', '번개 버섯', '번개가 땅 위 적들 사이를 튀어 다녀요', 4, 200, false, 'elec',
    roles('attack', ['rolling'], ['flying', 'hidden']),
    [arc(32, 0.9, 5.5, 3), arc(56, 1, 5.5, 3), arc(92, 1, 6.0, 4)],
    branch('storm', '천둥 버섯', '구르는 고슴도치 사이로 번개가 열 마리까지 튀어요',
      [arc(134, 1, 6.0, 7, 3.2), arc(197, 1.2, 6.5, 10, 3.2)],
      { strong: ['rolling'], weak: ['tank', 'flying'] }),
    branch('coil', '감전 버섯', '구르는 고슴도치 한 마리에 번개를 집중해 멈춰 세워요',
      [{ ...arc(269, 0.8, 6.0, 1), stun: 0.5, splash: 0.3, hunt: { mul: 2.4, tags: ['rolling'] } },
       { ...arc(482, 0.9, 6.5, 1), stun: 0.5, splash: 0.4, hunt: { mul: 2.4, tags: ['rolling'] } }],
      { strong: ['rolling'], weak: ['swarm', 'flying'] })),
  mirror: family('mirror', '햇살 거울', '한 적을 오래 비출수록 뜨거워져요', 5, 250, true, 'beam',
    roles('attack', ['tank', 'healer'], ['swarm', 'fast']),
    [light(20.1, 6.5), light(40.25, 6.5), light(77.6, 7)],
    // Third round: the lens heats up in 2.5 s (was 4), so it clearly leads on elites and bosses.
    branch('lens', '돋보기', '보스·정예에 좋아요 · 한 적을 빠르게 아주 뜨겁게', [light(76.2, 7, 8, 2.5), light(152.4, 8, 8, 2.5)]),
    branch('prism', '프리즘', '서로 치료하는 무당벌레 무리에 빛을 나눠 비춰요', [light(67.55, 7, 3, 1.5, 3), light(80.5, 7.5, 3, 1.5, 5)],
      { strong: ['healer', 'armored'], weak: ['swarm'] }),
    // v2.1: a beam heats only while it stays on one body, and "곳간에 가까운" kept jumping to the newest ant or mouse at
    // the front, so a Lv5 mirror dealt about 1 % of chapter 5's damage. A new mirror starts on '강한' (the largest
    // body in reach: crowned elites, bosses, beetles), the targets its verb is for.
    'strong'),
  // v2.1 (playtest: "타워별 특성 잘 드러나도록 반딧불은 없어도될거같고 다른거 찾아서 잘 대체해줘"): the leaf trap
  // replaces the lantern. It is the only tower that works the road ahead of the animals: it flicks leaf-covered
  // spring traps onto the road, and whatever steps on one (a mole digging into it from below too) is popped and
  // tossed. Laid traps keep working while the tower is stunned or buried, which every boss does to towers.
  trap: family('trap', '낙엽 덫', '길에 낙엽 덫을 깔아요 · 밟으면 퐁!', 2, 130, false, 'spring',
    roles('attack', ['hidden'], ['swarm', 'flying']),
    [snare(48, 0.5, 5, 3, 0.6), snare(74, 0.65, 5, 4, 0.7), snare(120, 0.8, 5.5, 5, 0.8)],
    // The flip lays at the feet of the heaviest armoured or crowned animal and turns it over: its armour
    // counts nothing for any tower while it is bare. 'hidden' stays a strength at every level and in both
    // branches, so upgrading never takes a road's mole answer away.
    branch('flip', '뒤집기 덫', '갑옷·정예에 좋아요 · 큰 적 발밑에서 퐁, 뒤집히면 갑옷이 안 통해요',
      [snare(331, 0.55, 6, 3, 1.0, { surface: 3, armorPierce: 1, bare: 3, hunt: { mul: 1.6, tags: ['tank', 'armored'] } }),
       snare(576, 0.6, 6.5, 4, 1.2, { surface: 3, armorPierce: 1, bare: 3, hunt: { mul: 1.6, tags: ['tank', 'armored'] } })],
      { strong: ['armored', 'tank', 'hidden'], weak: ['swarm', 'fast', 'flying'] }),
    branch('carpet', '줄줄이 덫', '두더지가 떼로 오면 덫 하나로 여럿을 튕겨요',
      [snare(67, 1.4, 5.5, 8, 0.35, { pop: 1.1, surface: 3.5 }), snare(92, 1.8, 6, 10, 0.35, { pop: 1.3, surface: 3.5 })],
      { strong: ['swarm', 'hidden'], weak: ['tank', 'flying'] })),
};
// v2 playtest ("타워 밀도가 낮고 커버 범위가 작다", "레벨 높은 장비의 메리트를 못 느낀다"): every
// tower reaches RANGE_SCALE× farther, and branch levels hit harder (Lv4 ×HIGH_LEVEL[0], Lv5 ×HIGH_LEVEL[1])
// on every damage field, so the efficiency curve rises to 1.3 / 1.6 (EFFICIENCY.curve).
const RANGE_SCALE = 1.15, HIGH_LEVEL = [1.08, 1.18];
for (const f of Object.values(TOWERS)) {
  const all = [...f.levels, ...Object.values(f.branches).flatMap(b => b.levels)];
  for (const b of all) if (b.range) b.range = Math.round(b.range * RANGE_SCALE * 100) / 100;
  // Preserve the rising return per acorn at Lv2 and Lv3 after raising their prices.
  f.levels.slice(1).forEach((b,i)=>{
    const gain=[1.085,1.13][i];
    if (b.rate) b.rate*=gain;
    if (b.pulse) b.pulse/=gain;
    if (b.beam) b.beam.base*=gain;
    if (b.poison) b.poison*=gain;
  });
  for (const br of Object.values(f.branches)) br.levels.forEach((b, i) => {
    const k = HIGH_LEVEL[i];
    for (const key of ['dmg', 'sting', 'poison']) if (b[key]) b[key] *= k;
    if (b.beam) b.beam.base *= k;
    if (b.burst) b.burst.dmg *= k;
  });
}
export function levelCost(family, level) {
  return Math.round(TOWERS[family].baseCost * COST_MULT[level - 1]);
}
// Role tags of a family at a level (Lv4–5 use the branch's override when it has one).
export function towerRoles(family, level = 1, key = null) {
  const f = TOWERS[family], b = level >= 4 && key ? f.branches[key] : null;
  return { kind: f.kind, support: f.support, strong: [...(b?.strong ?? f.strong)], weak: [...(b?.weak ?? f.weak)] };
}

// ---- Upgrade efficiency budget (§20.11 with §20.D D9) ----
// Each branch is measured on its primary metric per acorn invested (cumulative level costs):
// focused branches on single-target DPS, crowd branches on throughput = single-target DPS × typical
// targets. Lv2–3 use the family metric. Targets: about 1.05× (Lv2), 1.1× (Lv3), 1.2× (Lv4) and at
// most 1.35× (Lv5) of Lv1 on the same metric.
export const EFFICIENCY = Object.freeze({ curve: Object.freeze([1, 1.05, 1.1, 1.3, 1.6]), spacing: 1.2, baseCrit: 0.06,
  crowd: Object.freeze({ cannon: true, fountain: true, shroom: true, storm: true, prism: true, queen: true, mortar: true,
    burst: true, freeze: true, carpet: true }) });
function singleTarget(b) {
  const crit = 1 + EFFICIENCY.baseCrit + (b.crit ?? 0);
  if (b.beam) return b.beam.base * b.beam.mult * crit;
  if (b.bees) return b.bees * b.sting * b.rate * crit + b.poison * b.poisonMax;
  if (b.pulse) return b.dmg / b.pulse * crit;
  return (b.dmg ?? 0) * (b.rate ?? 0) * (b.shots ?? 1) * crit;
}
function targets(b) {
  if (b.beam?.beams > 1) return b.beam.beams;
  if (b.chains > 1) return (1 - 0.8 ** b.chains) / (1 - 0.8);
  if (b.pulse) return 1 + b.range / EFFICIENCY.spacing;
  if (b.pop) return 1 + b.pop / EFFICIENCY.spacing;   // v2.1: a carpet pop tosses everyone within pop m
  if (b.splash) return 1 + b.splash / EFFICIENCY.spacing;
  return 1;
}
export function efficiencyMetric(b, crowd) {
  if (!crowd) return singleTarget(b);
  let total = singleTarget(b) * targets(b);
  // A shard landing inside a column can splash neighbours on either side.
  if (b.burst) total += b.burst.count * b.burst.dmg * b.rate * 0.6 * (1 + 2*b.burst.splash/EFFICIENCY.spacing);
  if (b.bees > 1 && b.poisonMax) total += b.poison * b.poisonMax * (Math.min(b.bees, 3) - 1); // a spread swarm poisons up to 3 bodies
  return total;
}
// [{ level, key, id, ratio }] for every attacking level of a family (ratio vs Lv1 on the same metric).
export function efficiencyTable(family) {
  const f = TOWERS[family], rows = [];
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
