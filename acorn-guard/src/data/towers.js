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
export const ROLE_TAGS = Object.freeze(['swarm', 'fast', 'armored', 'flying', 'hidden', 'tank']);
// 3.4.0 (owner: "초소 2종류 발굴해봐"): the dandelion and the scarecrow go at the END, so the Digit1-7 hotkeys, the tray
// order and every old family's perk mods stay where they were.
export const TOWER_ORDER = ['sling', 'cannon', 'trap', 'fountain', 'hive', 'shroom', 'mirror', 'dandelion', 'scarecrow'];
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
// v3.0.7: `hunt` multiplies the damage against the animals its tags name. 'runner' is a fast animal that keeps its feet
// (the weasel; the rolling hedgehog is the thunder mushroom's), 'flying' whatever is airborne.
// `boss` (optional): what a boss takes instead of `mul`; the 3.0.7 type bonuses are 1 there, so no stage boss got easier.
const SWARMS = mul => ({ hunt: { mul, tags: ['swarm'], boss: 1 } });
const RUNNERS = (mul, boss = 1) => ({ hunt: { mul, tags: ['runner', 'flying'], boss } });
// 3.4.0 dandelion: a seed puff (`airBurst`) bursts in the air, so its splash reaches flyers too; `ground` (branch B)
// is how long a puff grounds a bird. FLYERS is the flyer hunt every dandelion level carries (bosses take base damage).
const puff = (dmg, rate, range, splash, extra = {}) => ({ dmg, rate, range, splash, airBurst: true, ...extra });
const FLYERS = mul => ({ hunt: { mul, tags: ['flying'], boss: 1 } });
// v34 balance: the coil's hunt on elites, bosses and ladybugs; its branch text reads the same number.
const COIL_HUNT = 2;
// 3.4.0 scarecrow: `pulse` s between rattles (dmg to every animal in range), `guard` m it shelters up to `cover`
// towers from a leader's stop, `restraw` s it lies fallen after taking one, `scare` the extra damage a rattled animal
// takes. RANGE_SCALE reaches `range` only, so `guard` and `ring` stay as written.
const ward = (dmg, pulse, range, guard, cover, restraw, scare, extra = {}) => ({ dmg, pulse, range, guard, cover, restraw, scare, ...extra });
// target (v2.1): the target mode a new tower of the family starts with (default 'first'; the player can change it).
// unlockChapter: the stage that opens the family. 3.4.0 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): 1 for every family,
// so stage 1 lists them all (data/chapters.js) and the codex never dims one.
function family(id, name, role, unlockChapter, baseCost, air, dtype, tags, levels, A, B, target = 'first') {
  return { family: id, name, role, unlockChapter, baseCost, air, dtype, ground: true, ...tags,
    levels, branches: { A, B }, target };
}

export const TOWERS = {
  sling: family('sling', '솔방울 새총', '한 마리씩 빠르게 쏴요 · 하늘도 맞혀요', 1, 100, true, 'phys',
    roles('attack', ['fast', 'flying'], ['armored', 'swarm']),
    // v3.0.7: runners and flyers take 1.9x from every sling (the claim on its card), the rapid branch 3.6x.
    // v2: Lv2 hits 13 (was 12), so the first upgrade adds more damage per acorn than a new Lv1 sling.
    [sling(7, 1.6, 5.5, RUNNERS(1.9)), sling(13, 1.8, 5.5, RUNNERS(1.9)), sling(22, 2, 6, RUNNERS(1.9))],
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
      { air: true, dtype: 'pierce', strong: ['tank', 'armored'], weak: ['swarm', 'fast'] }),
    // v3.0.7: 3.6× (was 2.4×) on runners and flyers, so the rapid sling beats the queen there (tools/tower-duel.mjs):
    // it is the answer to the weasel and the crow, and poor against armour and swarms.
    branch('rapid', '연발 새총', '빠른 적과 하늘 무리에 좋아요 · 그들에게 3.6배',
      [sling(19, 1.5, 6, { shots: 3, ...RUNNERS(3.6, 2.4) }),
       sling(23, 1.8, 6.5, { shots: 4, ...RUNNERS(3.6, 2.4) })],
      { strong: ['fast', 'flying'], weak: ['armored', 'swarm'] })),
  cannon: family('cannon', '밤송이 대포', '펑! 땅 위에 몰린 무리를 한꺼번에 맞혀요', 1, 150, false, 'blast',
    roles('attack', ['swarm', 'armored'], ['fast', 'flying', 'hidden']),
    [shot(24.64, 0.6, 6, { splash: 1.4, ...SWARMS(1.35) }), shot(43.68, 0.65, 6, { splash: 1.5, ...SWARMS(1.35) }), shot(72.8, 0.7, 6.5, { splash: 1.7, ...SWARMS(1.35) })],
    // Third round: the burst's spikes outdid the mortar everywhere. The mortar now fires heavier
    // shells with a tighter blast that crack armour (half of it), from far enough to cover two bends;
    // the burst keeps its spikes for close swarms with fewer, lighter shards.
    branch('mortar', '박격포', '느리게 뭉쳐 오는 갑옷 행렬에 좋아요 · 갑옷에 1.6배, 아주 멀리서',
      [shot(259.84, 0.4, 9.5, { minRange: 2, splash: 1.6, knock: 0.6, armorPierce: 0.5, hunt: { mul: 1.6, tags: ['armored'], boss: 1 } }),
       shot(406.56, 0.45, 10.5, { minRange: 2, splash: 1.9, knock: 0.8, armorPierce: 0.5, hunt: { mul: 1.6, tags: ['armored'], boss: 1 } })],
      { strong: ['armored'], weak: ['fast', 'flying', 'hidden'] }),
    branch('burst', '가시 폭탄', '가까이 몰린 떼에 좋아요 · 떼에 1.5배, 터지며 가시가 흩어져요',
      [shot(99.68, 0.7, 7, { splash: 1.4, ...SWARMS(1.5), burst: { count: 3, dmg: 28, splash: 0.8 } }),
       // v34 balance: Lv5 has a wider blast and one more shard (splash 1.5, four shards before). Lv4 already one-shot its swarm targets,
       // so the heavier Lv5 shell added little: with a neutral roll it reached 0.64 of the best on the swarm, now 0.77 (0.82 over 20 s).
       // A faster shell (125 at 1/s, the plan's 0.93) wiped the awakening rows' ant horde at ★8, so 연쇄 가시's tier II added nothing there.
       shot(151.2, 0.8, 7, { splash: 1.6, ...SWARMS(1.5), burst: { count: 5, dmg: 38.64, splash: 0.8 } })],
      { strong: ['swarm'], weak: ['fast', 'flying', 'hidden', 'tank'] })),
  fountain: family('fountain', '옹달샘 분수', '물결로 적셔서 느리게 해요 · 젖은 적은 번개에 약해요', 1, 120, false, 'frost',
    roles('support', ['fast'], ['tank'], 'slow'),
    [water(1.2, 2, 0.30, 5.0), water(1.1, 3.6, 0.35, 5.3), water(1, 6.3, 0.40, 5.6)],
    branch('freeze', '얼음 샘', '떼를 묶어 둘 때 · 가끔 얼려요 · 언 적은 대포를 더 세게 맞아요',
      // v2: a support, not a wall: Lv5 freezes for 1 s every third pulse (about a third of the time).
      [water(1, 12, 0.4, 5.6, { freezeEvery: 4, freezeDur: 0.8 }), water(1, 22.5, 0.45, 6.0, { freezeEvery: 3, freezeDur: 1.0 })],
      { strong: ['fast', 'swarm'] }),
    branch('jet', '물대포', '곳간 앞에서 밀어낼 때 · 뒤로 밀어 적을 뭉치게 해요(대포가 한꺼번에 맞혀요)',
      // 3.4.1 economy audit: Lv4 had no slow (Lv3 40%, Lv5 30%), so its 403 acorns left the partner worse off than a Lv3 fountain
      // (storm Lv5 on hedgehogs x1.07 against x2.36). With 30% the partner gains more than before in 11 of 15 duel pairs (cannon Lv3 on
      // beetles x2.42 -> x2.92, storm Lv5 on hedgehogs x1.36); pierce 2 was tried too and dropped: it made a cannon on the ant swarm worse
      // than alone and moved the 추천 ribbon to jet on stage 4's storm site, where freeze gives the storm x2.26 against jet's x1.39.
      [water(1, 14, 0.3, 6, { knock: 1.6, pierce: 1 }), water(1.2, 32, 0.3, 6.5, { knock: 2.4, pierce: 3 })],
      { weak: ['tank', 'flying'] })),
  hive: family('hive', '꿀벌집', '독이 쌓이면 갑옷이 약해져요 · 하늘도 쫓아요', 1, 175, true, 'poison',
    roles('attack', ['armored'], ['swarm']),
    // v3.0.7 roles: the hive was the best tower per acorn against five of the nine animal types. Its stings and poison are a
    // fifth weaker and runners, flyers and moles shake most venom off (MATCHUP poison x0.6): it keeps armour, where the
    // poison also shreds the armour for every other tower (SYNERGY.sting).
    // v2: stings and poison a quarter stronger at every level, so the hive owns armored and sky roads.
    // Third round: then 15 % less at every level; the cheapest of the dear towers had become the best
    // at everything, above the shroom and the mirror on their own roads (tools/tower-duel.mjs).
    [hive(2, 3.4, 3.85), hive(3, 5.95, 6.4), hive(4, 9.35, 11.45)],
    // Fourth round: the tags follow tools/tower-duel.mjs. The queen leads on air, armour and runners
    // (and even crowned columns); the hornet only on a lone boss, plus its melt for every tower.
    // Fifth round: the duels put the queen first per acorn on armour, runners and air, but on the real
    // map the hives already trail: the chapter 5 west road held better with Lv5 slings in their place
    // (the sniper's reach covers two roads and a sky lane; strategy-probe no-hive, ten seeds). Kept.
    branch('queen', '여왕벌', '줄지은 갑옷에 좋아요 · 벌이 흩어져 독을 쌓고, 독이 갑옷을 깎아요', [hive(7, 14, 16.7, 5, 1.5), hive(10, 17.8, 21.1, 8, 1.5)],
      { strong: ['armored'], weak: ['swarm', 'tank'] }),
    // Third round: the hornet's poison melts its target, which takes +20 % / +40 % from every tower (v34 balance: Lv5 0.4, was 0.3;
    // the melt pair, a sniper beside a hornet Lv5, dealt 57.5 per 100 acorns as a team, below the sniper alone at 62.6. At 0.4 the
    // sniper beside it deals x1.33 on crowned elites; 0.45 read the same, as the venom is not on every elite the sniper shoots).
    branch('hornet', '말벌', '보스 한 마리에 좋아요 · 독 맞은 적이 모든 피해를 더 받아요', [hive(4, 33.5, 12.6, 5, 3, 0.2), hive(6, 48.4, 14.1, 5, 3, 0.4)],
      { strong: ['tank'], weak: ['swarm'] })),
  // v2: lightning runs through the ground, so mushrooms leave the sky to slings, hives and mirrors.
  shroom: family('shroom', '번개 버섯', '번개가 땅 위 적들 사이를 튀어 다녀요 · 젖은 적 사이로는 더 튀어요', 1, 200, false, 'elec',
    roles('attack', ['fast', 'armored'], ['tank', 'flying']),
    // v2 third round: ground-only and dearer than the hive, so every level hits 2.2× the earlier v2
    // numbers: on its roads (armour, runners, ground crowds) it beats the hive and the cannon
    // (tools/tower-duel.mjs).
    [arc(32, 0.9, 5.5, 3), arc(56, 1, 5.5, 3), arc(92, 1, 6.0, 4)],
    branch('storm', '천둥 버섯', '구르는 고슴도치·빠른 무리에 좋아요 · 번개가 열 마리까지 튀어요',
      [{ ...arc(134, 1, 6.0, 7, 3.2), hunt: { mul: 1.3, tags: ['rolling'], boss: 1 } }, { ...arc(197, 1.2, 6.5, 10, 3.2), hunt: { mul: 1.3, tags: ['rolling'], boss: 1 } }],
      { strong: ['fast', 'armored'], weak: ['tank', 'flying'] }),
    branch('coil', '감전 버섯', `정예·보스·무당벌레 한 마리에 좋아요 · 그들에게 ${COIL_HUNT}배, 큰 번개와 기절`,
      // Third round: a tighter bolt (splash 0.3/0.4) so the coil is the single-target branch and the
      // storm owns crowds and runners. Fourth round: 1.8× on elites and bosses (`hunt`), where it
      // trailed the cheaper sniper per acorn.
      // v34 balance: 2x (was 1.8). With neutral rolls the coil led the healer column by only x1.04 over the storm.
      [{ ...arc(269, 0.8, 6.0, 1), stun: 0.5, splash: 0.3, hunt: { mul: COIL_HUNT, tags: ['tank', 'healer'] } },
       { ...arc(482, 0.9, 6.5, 1), stun: 0.5, splash: 0.4, hunt: { mul: COIL_HUNT, tags: ['tank', 'healer'] } }],
      { strong: ['tank', 'armored'], weak: ['swarm', 'flying'] })),
  mirror: family('mirror', '햇살 거울', '한 적을 오래 비출수록 뜨거워져요', 1, 250, true, 'beam',
    // Third round: the role tags follow the duels. A beam that has to start over on every new body is
    // poor against swarms and runners and best on long-lived armour, elites and bosses.
    roles('attack', ['tank', 'armored'], ['swarm', 'fast']),
    // v2: a quarter brighter at every level; elites and bosses also take beam ×2 (MATCHUP.tank, ×1.5 before v2.1).
    // Third round: 15 % brighter again, so the dearest tower leads on its own roads.
    [light(20.1, 6.5), light(40.25, 6.5), light(77.6, 7)],
    // Third round: the lens heats up in 2.5 s (was 4), so it clearly leads on elites and bosses.
    // v34 balance: Lv4 88 (was 76.2). The Lv4 lens was worth less per acorn than a mirror Lv3 on elites (52.7 vs 61.5) and the prism Lv4 beat it there.
    branch('lens', '돋보기', '보스·정예에 좋아요 · 한 적을 빠르게 아주 뜨겁게', [light(88, 7, 8, 2.5), light(152.4, 8, 8, 2.5)]),
    branch('prism', '프리즘', '갑옷 무리·정예·하늘에 좋아요 · 빛을 나눠 여럿을 달궈요', [light(67.55, 7, 3, 1.5, 3), light(80.5, 7.5, 3, 1.5, 5)],
      { strong: ['armored', 'tank', 'flying'], weak: ['swarm'] }),
    // v2.1: a beam heats only while it stays on one body, and "곳간에 가까운" kept jumping to the newest ant or mouse at
    // the front, so a Lv5 mirror dealt about 1 % of chapter 5's damage. A new mirror starts on '강한' (the largest
    // body in reach: crowned elites, bosses, beetles), the targets its verb is for.
    'strong'),
  // v2.1 (playtest: "타워별 특성 잘 드러나도록 반딧불은 없어도될거같고 다른거 찾아서 잘 대체해줘"): the leaf trap
  // replaces the lantern. It is the only tower that works the road ahead of the animals: it flicks leaf-covered
  // spring traps onto the road, and whatever steps on one (a mole digging into it from below too) is popped and
  // tossed. Laid traps keep working while the tower is stunned or buried, which every boss does to towers.
  trap: family('trap', '낙엽 덫', '길에 낙엽 덫을 깔아요 · 밟으면 퐁!', 1, 130, false, 'spring',
    roles('attack', ['hidden', 'fast'], ['swarm', 'flying']),
    [snare(48, 0.5, 5, 3, 0.6), snare(74, 0.65, 5, 4, 0.7), snare(120, 0.8, 5.5, 5, 0.8)],
    // The flip lays at the feet of the heaviest armoured or crowned animal and turns it over: its armour
    // counts nothing for any tower while it is bare. 'hidden' stays a strength at every level and in both
    // branches, so upgrading never takes a road's mole answer away.
    branch('flip', '뒤집기 덫', '갑옷·정예에 좋아요 · 큰 적 발밑에서 퐁, 뒤집히면 모든 초소가 갑옷 없이 때려요',
      [snare(331, 0.55, 6, 3, 1.0, { surface: 3, armorPierce: 1, bare: 3, hunt: { mul: 1.6, tags: ['tank', 'armored'] } }),
       snare(576, 0.6, 6.5, 4, 1.2, { surface: 3, armorPierce: 1, bare: 3, hunt: { mul: 1.6, tags: ['tank', 'armored'] } })],
      { strong: ['armored', 'tank', 'hidden'], weak: ['swarm', 'fast', 'flying'] }),
    branch('carpet', '줄줄이 덫', '두더지 줄에 좋아요 · 숨은 적에 1.8배, 덫을 줄줄이 깔아 여럿을 한꺼번에 튕겨요',
      [snare(67, 1.4, 5.5, 8, 0.35, { pop: 1.1, surface: 3.5, hunt: { mul: 1.8, tags: ['hidden'], boss: 1 } }), snare(92, 1.8, 6, 10, 0.35, { pop: 1.3, surface: 3.5, hunt: { mul: 1.8, tags: ['hidden'], boss: 1 } })],
      { strong: ['hidden', 'swarm'], weak: ['tank', 'flying'] })),
  // 3.4.0 (owner: "초소 2종류 발굴해봐"): a sky splash for bat flocks and crows. It aims at flyers first and still hits
  // ground animals at base damage. 3.4.0 review: the line says the flyer bonus, not a ground penalty: '땅에는 조금' read as
  // useless on the ground while the card's forecast ranked it second on stage 1 (it held a ground road alone to wave 4).
  dandelion: family('dandelion', '민들레 홀씨포', '홀씨가 하늘에서 펑! 나는 무리에게 더 아파요 · 땅 위 무리도 맞혀요', 1, 140, true, 'phys',
    roles('attack', ['flying'], ['armored', 'tank']),
    [puff(12, 0.8, 5.5, 1.4, FLYERS(1.4)), puff(24, 0.8, 5.5, 1.45, FLYERS(1.4)), puff(45, 0.8, 6.0, 1.5, FLYERS(1.4))],
    branch('fluff', '솜털 폭죽', '박쥐·까마귀 떼에 좋아요 · 하늘 무리에 2배, 크게 터져요',
      [puff(80, 0.8, 6.5, 2.1, FLYERS(2)), puff(124, 0.85, 7, 2.3, FLYERS(2))],
      { strong: ['flying', 'swarm'], weak: ['armored', 'tank'] }),
    branch('seednet', '홀씨 그물', '날개에 홀씨가 붙어 땅에 떨어져요 · 떨어진 새는 대포·번개·분수·덫도 맞혀요',
      // 3.4.1 economy audit: Lv5 reached 7 (Lv4 6.5). Birds land about 4 m past the net's reach, so the extra 0.6 m of road dropped them
      // beyond the partner it grounds them for: storm Lv5 beside a net 4 m upstream fell on bats 931 -> 429 DPS for the 840 acorns.
      // With Lv4's reach the partner gains at Lv5 in 15 of 18 duel layouts (12 before) and the pair in 18 of 18; the net's own DPS still doubles.
      [puff(84, 0.8, 6.5, 1.5, { ...FLYERS(1.4), ground: 1.5 }), puff(128, 0.85, 6.5, 1.6, { ...FLYERS(1.4), ground: 2 })],
      { strong: ['flying'], weak: ['armored', 'tank', 'swarm'] })),
  // 3.4.0: a support against leaders. It takes a leader's stun, burial or darkness in place of a tower beside it, falls
  // for `restraw` s, and its rattle marks the animals around it (the mark takes the max, it never stacks).
  // Decoy numbers per the lead: cover 3 at Lv4/Lv5, so one decoy cannot lock a leader out by itself. Lv5 lies 10.7 s (the lead's 9,
  // tuned within 8-12 by the cap gate, tools/tower-duel.mjs --standoff), longer than the 10.5 s between the ant king's and the
  // hedgehog king's marks and the boar's 9 s roars, so beside one decoy Lv5 they still land a stop every other time (the frost fox's
  // 12 s would need 13.5). 3.4.0 review: that is WARD.minStraw, the floor under every scarecrow whatever card it has, and stars no
  // longer shorten it (the gate was tuned as 12 over the level roll's growth step, which ★2 then took below the boar's roars). Lv4
  // lies 11 s (the lead's 10), so the stand-up time falls at every paid step (12, 11, 10.7); at 10 the Lv5 upgrade made it slower.
  // The chime's Lv5 lies its table's 11 s too (9.8 s over the growth step, which the hedgehog king and the ant king never got past),
  // and its Lv4 11.5 s: at 12 it stood up on the beat of their 12 s marks and its ring woke the sniper the tick each stop landed.
  scarecrow: family('scarecrow', '짚 허수아비', '대장이 노리는 초소를 대신 맞아요 · 딸랑이에 놀란 적은 더 아파요', 1, 120, true, 'phys',
    roles('support', ['tank'], ['swarm', 'hidden'], 'guard'),
    [ward(5, 2.5, 4.0, 5.5, 2, 16, 0.08), ward(10.5, 2.5, 4.0, 6.0, 2, 14, 0.10), ward(19, 2.5, 4.3, 6.5, 3, 12, 0.12)],
    branch('decoy', '큰 허수아비', '대장에 좋아요 · 더 넓게 감싸고 빨리 일어나요 · 속은 대장은 더 아파요',
      [ward(28, 2.2, 4.6, 7.5, 3, 11, 0.12, { taunt: 0.2 }), ward(42, 2.0, 5.0, 8.5, 3, 10.7, 0.15, { taunt: 0.25 })]),
    branch('chime', '풍경 허수아비', '멈춘 초소를 깨워요 · 풍경 소리에 곁의 초소가 깨고 냄새 구름이 흩어져요',
      [ward(20, 1.6, 5.0, 6.5, 3, 11.5, 0.15, { ring: 6, dig: 2.5 }), ward(30, 1.4, 5.4, 7.0, 3, 11, 0.18, { ring: 7, dig: 3 })],
      { strong: ['tank', 'swarm'], weak: ['hidden', 'armored'] })),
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
    burst: true, freeze: true, carpet: true,
    // 3.4.0: the puff's splash and the rattle's pulse both reach a crowd (splash and pulse metrics below).
    dandelion: true, fluff: true, seednet: true, scarecrow: true, decoy: true, chime: true }) });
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
function efficiencyMetric(b, crowd) {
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
