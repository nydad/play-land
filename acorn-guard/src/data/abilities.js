// 초소 각성 (tower awakening, 3.1.5, docs/CONTENT-3.2.md section 4). A Lv5 tower that has bought AWAKEN_AT[0] star upgrades
// is awakened (각성, "Lv10": 5단계 + ★5); AWAKEN_AT[1] stars awaken it a second time (각성 II, "Lv13"). Every one of the 18
// branches (14 until 3.4.0) has one ability, derived from its branch id and the bought star count (starUps.length): nothing is saved, so every
// existing save simply has the ability from its next load. The table lives in its own module (not in TOWERS or constants.js)
// so the numbers can be tuned without touching the stage digests' inputs; sim/towers.js model() copies the tier's row into
// the tower's numbers as `ability`, sim/awaken.js plays it, view/ and ui/ read the names and texts from here.
//
// A row: { id, tier, ...numbers }. Flags the sim looks at: `timed` (a cooldown in seconds: `every`), `kill` (the ability
// fires when the tower's own kill dies). Texts are written from the numbers below so they cannot drift from the rules.
// tools/tower-duel.mjs --awaken measures each row's gain against the same tower with the ability switched off (the duel
// injects `ABILITIES: {}` through createSim's `data`).
import { percent } from './units.js';

export const AWAKEN_AT = Object.freeze([5, 8]);

const num = value => Number(value.toFixed(2));
const second = value => num(value) + '초';
const times = n => (['', '한', '두', '세'][n] ?? n) + ' 번';

function entry(id, name, tiers, line) {
  const rows = tiers.map((numbers, i) => Object.freeze({ id, tier: i + 1, ...numbers }));
  return Object.freeze({ id, name, tiers: Object.freeze(rows), text: Object.freeze(rows.map(line)) });
}

export const ABILITIES = Object.freeze({
  // 저격 망루: every `every`-th shot is a piercing round through `line` bodies in a straight line; crowned elites and bosses
  // take `big` times that shot.
  sniper: entry('vital', '급소 사격', [
    { every: 4, line: 3, big: 2 },
    { every: 3, line: 3, big: 3 },
  ], a => `${a.every}발마다 일직선 ${a.line}마리를 꿰뚫어요 · 정예·보스에게 ${num(a.big)}배`),
  // 연발 새총: every `every` s one pinecone at every body in reach (at most `max`), `mul` times as hard.
  // v34 balance: at most 8 (tier II 10) bodies, was 16. At 16 tier I added +53 % on the bat flock (+74 % at four times its health), above
  // the band, and at ★5 the rapid took the bats column from the fluff (179.7 vs 140.7 per 100): the rapid won three columns and the
  // dandelion none. The weasel and crow rows stay in the band (tools/tower-duel.mjs --awaken).
  rapid: entry('shower', '솔방울 소나기', [
    { timed: true, every: 6, mul: 2.4, max: 8 },
    { timed: true, every: 4, mul: 3, max: 10 },
  ], a => `${second(a.every)}마다 사거리 안 적 ${a.max}마리까지 한 발씩 (${num(a.mul)}배)`),
  // 박격포: the shell's landing spot burns for `time` s over radius `r`; `burn` of the shell's damage per second.
  mortar: entry('ember', '불씨 포탄', [
    { r: 2.2, time: 3, burn: 0.25 },
    { r: 2.8, time: 4, burn: 0.5 },
  ], a => `내 포탄이 떨어진 곳 ${num(a.r)}m가 ${second(a.time)} 타요 · 들어선 적만 아파요 (초당 탄 피해의 ${percent(a.burn)}%)`),
  // 가시 폭탄: an animal this tower killed bursts into `spikes` spikes; what those spikes kill bursts again with half as many,
  // `chain` times in all (each generation halves); `dmg` times a shard's damage.
  burst: entry('chainSpike', '연쇄 가시', [
    { kill: true, spikes: 4, dmg: 1, chain: 1 },
    { kill: true, spikes: 8, dmg: 1.6, chain: 2 },
  ], a => `이 초소가 잡은 적이 가시 ${a.spikes}개로 터져요 · 가시가 잡아도 ${times(a.chain)} 더 터져요`),
  // 뒤집기 덫: every `every`-th pop is a giant trap (radius `r`, `mul` times the pop); a boss is turned over `bare` s, every
  // other animal in it is stunned `stun` s at least.
  // v34 balance: r 0.6 (was 1.6), mul 1.75 / 2.05 (was 2 / 2.3). At 1.6 m the giant pop tossed a whole line: tier I added +510 % on a
  // snail line and +80 % on its own beetle row, and at ★5 the flip won four of eleven columns (snail, hedgehog, mole, healer) and the
  // trap family five. Now it is a heavier pop at the feet of the big animal it was laid for, plus whoever the stun has bunched against
  // it: tier I +26 % on elites, +44 % on the beetle line, tier II +18 % / +19 % more (tower-duel --awaken). The armoured beetle line
  // always reads about 20 points over the elites (the pop's extra damage is all past the armour), so 1.8 / 2.1 put it at +49 %.
  // stun 1.2: the Lv5 flip's own stun, which the giant pop always kept (giantTrap takes the larger), so the card says what happens.
  flip: entry('giantTrap', '거대 덫', [
    { every: 3, r: 0.6, mul: 1.75, bare: 2.5, stun: 1.2 },
    { every: 2, r: 0.6, mul: 2.05, bare: 2.5, stun: 1.2 },
  ], a => `${a.every}번째 덫이 커져요 (${num(a.mul)}배) · 보스는 ${num(a.bare)}초 뒤집히고 일반 적은 ${num(a.stun)}초 기절`),
  // 줄줄이 덫: a popped trap is armed again `again` more time(s) and pops `mul` times as hard the second time; `pop` widens the
  // toss radius by that share.
  carpet: entry('minefield', '지뢰밭', [
    { again: 1, pop: 0, mul: 0.35 },
    { again: 1, pop: 0.3, mul: 0.42 },
  ], a => a.pop ? `터진 덫이 한 번 더 장전돼요 · 튕김 반경 +${percent(a.pop)}%` : '터진 덫이 한 번 더 장전돼요'),
  // 얼음 샘: every `every`-th pulse leaves an ice sheet (radius `r`, `time` s, `slow`); tier II freezes `freeze` s whatever
  // steps on it (not a boss).
  freeze: entry('iceField', '빙결 지대', [
    { every: 3, r: 2.5, time: 4, slow: 0.5, freeze: 0 },
    { every: 3, r: 2.5, time: 4, slow: 0.5, freeze: 0.3 },
  ], a => `${a.every}번째 물결마다 길에 ${second(a.time)} 얼음판 (${percent(a.slow)}% 느림)${a.freeze ? ' · 들어온 적은 바로 얼어요 (보스 제외)' : ''}`),
  // 물대포: every `every` s a wave pushes every ground animal in reach `push` m (a boss `boss` m) and hits it `dmg` times.
  jet: entry('tsunami', '해일', [
    { timed: true, every: 10, push: 3, boss: 1, dmg: 1 },
    { timed: true, every: 7, push: 3, boss: 1, dmg: 2 },
  ], a => `${second(a.every)}마다 사거리 안 땅 적을 ${num(a.push)}m 밀어요 (보스 ${num(a.boss)}m)${a.dmg > 1 ? ` · 피해 ${a.dmg}배` : ''}`),
  // 여왕벌: `bees` more bees; a sting that poisons a new body passes the poison on to `spread` bodies beside it.
  queen: entry('legion', '벌떼 군단', [
    { bees: 3, spread: 1 },
    { bees: 5, spread: 2 },
  ], a => `벌 +${a.bees}마리 · 독이 옆 적 ${a.spread}마리로 번져요`),
  // 말벌: a body the hornet's venom had melted spreads it (and the melt) to the `bodies` nearest within `r` m when it dies, `time` s.
  // v34 balance: one generation (sim/awaken.js lethalVenom): what caught the venom this way spreads nothing more when it dies; 2 / 3 bodies,
  // tier II 4.5 s. Tier I now adds +25 % / +22 % on its pack and dash rows (tier II +14 % / +23 % more) and +82 % on a dense ant swarm,
  // +65 % on a horde, +45 % on stage-like mouse packs (was +1822 %, +1662 %, +575 %). With 3 / 5 bodies the swarm still read +122 %.
  hornet: entry('lethal', '치명 독', [
    { r: 3.2, time: 4, bodies: 2 },
    { r: 3.6, time: 4.5, bodies: 3 },
  ], a => `독에 녹은 적이 죽으면 ${num(a.r)}m 안 가까운 적 ${a.bodies}마리도 ${second(a.time)} 녹아요 · 옮은 독은 다시 번지지 않아요`),
  // 천둥 버섯: every `every` s a bolt from the sky strikes the toughest ground animal within `reach` times the reach, `mul`
  // times as hard, and the arcs run on from there.
  storm: entry('bolt', '낙뢰', [
    { timed: true, every: 6, mul: 4, reach: 2 },
    { timed: true, every: 2.5, mul: 8, reach: 2 },
  ], a => `${second(a.every)}마다 사거리 ${a.reach}배 안 가장 튼튼한 적에게 벼락 (${num(a.mul)}배)`),
  // 감전 버섯: the big bolt arcs on to `chains` more bodies (each carries `falloff` of the one before), each stunned as well,
  // and a boss is stunned `boss` s.
  coil: entry('overcharge', '과충전', [
    { chains: 2, boss: 0.5, falloff: 0.15 },
    { chains: 3, boss: 0.5, falloff: 0.3 },
  ], a => `기절이 ${a.chains}마리 더 튀어요 · 보스도 ${num(a.boss)}초 기절`),
  // 돋보기: a new target starts with `keep` of the heat of the last one; at full heat the beam runs `pierce` m on through the
  // bodies behind its target (`share` of its power). Tier II heats `heat` times as fast.
  lens: entry('focus', '태양 집광', [
    { keep: 0.2, pierce: 6, share: 0.5, heat: 1 },
    { keep: 0.3, pierce: 6, share: 0.5, heat: 2.4 },
  ], a => `표적을 바꿔도 열이 남아요 · 다 뜨거우면 ${num(a.pierce)}m 꿰뚫어요${a.heat > 1 ? ` · 열이 ${num(a.heat)}배 빨리 올라요` : ''}`),
  // 프리즘: every kill adds a beam for `time` s (every kill renews the time), up to `max` more.
  prism: entry('rainbow', '무지개 분광', [
    { kill: true, max: 5, time: 5 },
    { kill: true, max: 6, time: 5 },
  ], a => `처치마다 ${second(a.time)} 동안 빛줄기 +1 (최대 +${a.max})`),
  // 3.4.0 rows for the two new families (data only here: sim/awaken.js plays them in the dandelion and scarecrow tracks).
  // 솜털 폭죽: every `every`-th puff also sends a small puff at the `seeds` other flyers nearest its target within reach
  // (by distance, then id), each `mul` times the hit and without splash.
  fluff: entry('seedShower', '홀씨 소나기', [
    { every: 3, seeds: 4, mul: 0.8 },
    { every: 2, seeds: 5, mul: 0.8 },
  ], a => `${a.every}번째 홀씨마다 다른 하늘 적 ${a.seeds}마리에게 작은 홀씨 (${percent(a.mul)}%)`),
  // 홀씨 그물: a grounded bird stays down `more` s longer and takes `mark` more damage while it is down.
  seednet: entry('stickySeed', '끈끈 홀씨', [
    { more: 2, mark: 0.3 },
    { more: 2, mark: 0.55 },
  ], a => `떨어진 새가 ${second(a.more)} 더 머물고 ${percent(a.mark)}% 더 아파요`),
  // 큰 허수아비: the second figure takes the first `twins` leader stops of each wave standing, and a leader the decoy fooled takes its
  // taunt for `tauntTime` s (WARD.tauntTime otherwise). 3.4.0 review: the spec's rows (a fall takes two stops every time; tier II lies
  // 60% of its restraw) broke the lead's gate, one stop in each 30 s beside one decoy Lv5: two stops per fall left 31.5 s between the
  // ant king's and the hedgehog king's stops, and WARD.minStraw leaves no room for a shorter fall. The longer taunt is the sniper's
  // gain instead (tools/tower-duel.mjs --awaken, 60 s: +6-8% at ★5 and +9-13% at ★8 in the ant king's and the crow king's standoffs).
  decoy: entry('strawTwin', '짚 분신', [
    { twins: 1, tauntTime: 6 },
    { twins: 1, tauntTime: 9 },
  ], a => `웨이브마다 대장의 ${a.twins > 1 ? `공격 ${times(a.twins)}은` : '첫 공격은'} 분신이 막아요 · 속은 대장은 ${second(a.tauntTime)} 동안 더 아파요`),
  // 풍경 허수아비: a tower the chime wakes fires `haste` times as fast for `time` s. v34 balance: 4 s (was 3) and ★8 50% for 5 s (was
  // 40% for 4 s). At 3 s tier I added +3% to the sniper beside it in the bear's standoff, under the guard band (tier I >= +5%, tier II
  // 3 points over it, tests/awaken.test.mjs); now +7% and +16%. Giving both scarecrow awakenings one more sheltered tower (cover +1/+2)
  // was tried first and left both rows under the attack band with four snipers beside it (tier I: decoy +9-16%, chime +1%; tier II +1-5%
  // on top).
  chime: entry('bellCheer', '종소리 응원', [
    { haste: 1.25, time: 4 },
    { haste: 1.5, time: 5 },
  ], a => `풍경에 깬 초소가 ${second(a.time)} 동안 ${percent(a.haste - 1)}% 빨리 쏴요`),
});

// The row a branch has at `bought` star upgrades, or null before the first awakening. `table` is ABILITIES unless the sim
// was given another one (c.data.ABILITIES; the duel tool passes {} to switch the abilities off).
// 6.0.0: `at` is the run's own thresholds (data/v6/awaken.js); AWAKEN_AT by default.
export function abilityFor(table, branchId, bought, at = AWAKEN_AT) {
  const row = branchId ? table[branchId] : null, tier = tierAt(bought, at);
  return row && tier ? row.tiers[tier - 1] : null;
}
export const tierAt = (bought, at) => bought >= at[1] ? 2 : bought >= at[0] ? 1 : 0;
export const awakenTier = bought => tierAt(bought, AWAKEN_AT);

// What the tray says: the ability a tower has now (tier 0: none yet) and the next unlock.
//   { id, name, tier, text, next, nextName, nextText }  next = the star count that unlocks the next tier (null at tier II).
export function awakenInfo(branchId, bought, table = ABILITIES, at = AWAKEN_AT) {
  const row = branchId ? table[branchId] : null;
  if (!row) return null;
  const tier = tierAt(bought, at), next = tier < 2 ? at[tier] : null;
  return { id: row.id, name: row.name, tier, text: tier ? row.text[tier - 1] : '',
    next, nextName: next === null ? null : tier ? row.name + ' II' : row.name, nextText: next === null ? '' : row.text[tier] };
}
// 각성 / 각성 II, by tier.
export const AWAKEN_NAME = Object.freeze(['', '각성', '각성 II']);
// The tray's one-line promise before the unlock: "★5에서 각성: 급소 사격".
export const awakenPromise = (info, bought) => info?.next == null ? '' :
  '★' + info.next + '에서 ' + AWAKEN_NAME[info.tier + 1] + ': ' + info.nextName + (bought != null && bought < info.next ? ' · 별 ' + (info.next - bought) + '번 더' : '');
