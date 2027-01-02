import { STORY_STAGES } from './late.js';
import { VISITORS } from './visitors.js';
import { WILD_SPECIES } from './v6/wild/species.js';

function animal(name, hp, speed, bite, coin, xp, armor, size, traits, desc, counter, ability = {}) {
  return { name, hp, speed, bite, coin, xp, armor, size, traits, desc, counter, ability };
}
function boss(name, hp, speed, bite, coin, xp, armor, size, traits, desc, counter, ability) {
  return { ...animal(name, hp, speed, bite, coin, xp, armor, size, ['boss', ...traits], desc, counter, ability), boss: true };
}
// v1.2 bites: a small animal costs the 100-HP barn 1–2, so a leaking column visibly empties it.
// Crowned elites bite WAVE.eliteBite× (see economy.leaks).
export const ENEMIES = {
  mouse: animal('들쥐', 32, 1.7, 1, 5, 4, 0, 0.55, [], '작은 발로 곳간을 향해 달려요', '새총으로 한 마리씩 막아요'),
  weasel: animal('족제비', 22, 3.2, 1.1, 4, 1, 0, 0.54, ['fast'], '몸을 낮추고 빠르게 달려요', '대포 폭발은 거의 안 들어요 · 연발 새총·번개 버섯'),
  ant: animal('개미', 9, 2.0, 0.5, 1, 1, 0, 0.28, ['swarm'], '친구들과 줄지어 와요', '솔방울은 절반만 · 밤송이 대포·얼음 샘으로 한꺼번에'),
  // v3.1.6 전투개미 (debut in stage 8; later stages turn part of the ant files into squads of them): HP about 6.5 ants and
  // not fodder-capped (CAPPED below), armour 3. The `armored` archetype makes pine cones glance off (MATCHUP.armored), the
  // species' own `resist` keeps the leaf trap from springing fully; venom, mortar shells and lightning work.
  soldierAnt: animal('전투개미', 58, 1.75, 1, 4, 3, 3, 0.4, ['armored'], '투구를 쓴 개미 분대가 줄지어 와요', '솔방울·덫은 투구에 막혀요 · 여왕벌 독·박격포·번개 버섯'),
  snail: animal('달팽이', 110, 0.9, 1.5, 10, 3, 5, 0.65, ['armored'], '껍데기가 깨지면 빨라져요', '솔방울은 껍데기에 막혀요 · 대포·벌·번개', { threshold: 0.5, crackedSpeed: 1.3 }),
  raccoon: animal('너구리', 70, 2, 1, 7, 3, 0, 0.65, ['thief'], '바닥의 도토리를 자루에 담아요', '먼저 줍거나 자루를 되찾아요'),
  // v2.1: moles bob on one beat (sim time): every mole on the map digs for `dig` s, then peeks for `peek` s.
  mole: animal('두더지', 60, 1.6, 1, 8, 4, 0, 0.52, ['hidden'], '땅속으로 오다가 다 함께 고개를 내밀어요', '땅속에 있을 땐 못 겨눠요 · 낙엽 덫을 밟으면 퐁 튀어나와요', { dig: 2.4, peek: 1.2 }),
  crow: animal('까마귀', 40, 2.3, 2, 6, 17, 0, 0.55, ['flying'], '날개를 펴고 길 위로 날아와요', '대포·분수·번개는 못 맞혀요 · 연발 새총·거울'),
  caterpillar: animal('애벌레', 70, 1.2, 3, 5, 16, 0, 0.6, ['transform'], '나비로 변하면 굴에서 한 마리가 더 나와요', '하늘을 겨눌 새총도 준비해요', { children: 2 }),
  butterfly: animal('나비', 18, 2.6, 1, 2, 1, 0, 0.4, ['flying'], '애벌레가 걷던 길 위를 날아요', '대포·번개는 못 맞혀요 · 연발 새총이 따라가요'),
  glider: animal('날다람쥐', 44, 2.25, 1.5, 7, 12, 0, 0.54, ['glide'], '길을 달리다가 앞뒤 발을 쫙 펴고 날아요', '날 때는 대포와 번개가 닿지 않아요 · 새총으로 막아요', { interval: 4.5, duration: 1.5 }),
  beetle: animal('장수풍뎅이', 260, 0.9, 3, 18, 30, 12, 0.77, ['armored'], '등에 두꺼운 갑옷을 입었어요', '솔방울은 갑옷에 막혀요 · 벌 독이 갑옷을 깎아요 · 번개·햇살이 뚫어요'),
  hedgehog: animal('고슴도치', 90, 1.5, 3, 9, 20, 0, 0.6, ['rolling'], '동그랗게 말아 빠르게 굴러요', '구를 때 솔방울·대포가 잘 안 들어요 · 번개 버섯', { interval: 4.5, duration: 1.6, speedMul: 1.8 }),
  ladybug: animal('무당벌레', 55, 1.5, 2, 8, 22, 0, 0.47, ['healer'], '곁에 있는 친구들의 체력을 채워요', '무당벌레부터 돌려보내요 · 감전 버섯은 기절시켜요', { radius: 3, heal: 0.04, bossHeal: 0.005 }),
  // 3.6.0 겨울 황금 두꺼비: from stage 9 and endless wave 25 the toad is slick (constants.js TOAD): no tower touches it and the hero catches it.
  toad: animal('황금 두꺼비', 120, 3.7, 0, 120, 10, 0, 0.64, ['event'], '도토리를 가득 안고 뛰어요', '초소가 잡으면 대박 · 9스테이지·숲 25웨이브부터는 대장이 잡아요'),
  // 3.3.0 three visitors (docs/GAME.md, "손님"). No authored wave holds them: sim/visitors.js brings each in as a small squad appended after a wave's own
  // groups (VISITORS in data/visitors.js: debut stage, size, how often), taking a share of the wave's health. Each has one rule of its own.
  // 산토끼: hops in bounds (an `interval` s cycle, `air` s of it in the air at `leap` times its pace, the rest of the cycle at `rest` times it, so its
  // average pace is about the species' own). While it is airborne the leaf traps do not spring under it and slows (honey, wet, ice) do not hold it:
  // only direct fire answers a leap. `height` is the arc's top in metres.
  hare: animal('산토끼', 26, 2.3, 1, 5, 6, 0, 0.5, ['fast','hopper'], '폴짝폴짝 뛰어와요. 뛰는 동안은 덫도 꿀도 닿지 않아요', '뛰는 동안은 낙엽 덫과 꿀이 안 통해요 · 새총·번개 버섯으로 바로 맞혀요',
    { interval: 1.5, air: 0.6, leap: 2.2, rest: 0.5, height: 0.95 }),
  // 스컹크: when a tower's shot hits it (not the hero's boomerang, not venom or fire) and it lives, it sprays a cloud of `r` m for `time` s on the spot
  // (a field on c.fields, kind 'musk'): a tower inside fires at `rate` of its speed. It sprays again no sooner than `every` s.
  skunk: animal('스컹크', 90, 1.4, 1.5, 9, 14, 0, 0.62, ['sprayer'], '맞으면 냄새 구름을 뿜어요. 구름 속 초소는 느려져요', '구름 속 초소는 느리게 쏴요 · 멀리서 한 번에 잡거나 대장의 부메랑으로 잡아요',
    { every: 3.2, r: 3.6, time: 4.5, rate: 0.5 }),
  // 박쥐: a small flier that zigzags across its road (`amp` m to each side over `length` m of the road) and comes in tight flocks. It flies by night
  // (trait 'nocturnal'): a night rule (밤, 떼 지은 밤) makes it DUSK times as fast (data/omens.js).
  bat: animal('박쥐', 12, 2.6, 0.5, 2, 3, 0, 0.34, ['flying','flock','nocturnal'], '떼를 지어 지그재그로 날아와요. 밤에는 더 빨라요', '대포·번개는 못 맞혀요 · 연발 새총·벌집·거울이 따라가요',
    { amp: 1, length: 4.6 }),
  // 3.5.0 다섯 손님 more (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): visitors like the three above (data/visitors.js), each with one rule a board
  // stacked on one answer meets (sim/guests.js holds the rules; GUESTS below lists them). None flies, none stops a tower, none wears armour (no
  // 'armored' chip), and none carries a role tag (roles.speciesTags): what they ask is when, how hard, with what support, where and how mixed.
  // 3.5.0 balance: a squad's health comes out of its wave's own animals, so a light squad is a free one: at the spec's 100/96/75/60 every beetle,
  // worm, deer and frog fell in the first 10-45% of its road on every bot board. Raised so a squad is 3-6% of its wave (spec §7 asks 2-8%; the
  // beetle's ball counts, visitors.js weight), and the deer and frog bite 2 where they get through. The badger keeps 150: its toll is the breach, 2
  // (was 4: the skilled bot, which leaves some 삽 spots bare, lost 5-7 barn a stage 16 run to it, and the normal bot lost one it cleared at 24).
  // 쇠똥구리: it pushes a snowball that takes every hit first (venom too; fire melts it at once). The ball starts at `start` of the beetle's
  // health and grows `grow` of it per metre walked, up to `max`; once broken or melted it never comes back, and the beetle is dazed `daze` s.
  dungBeetle: animal('쇠똥구리', 110, 1.0, 2, 11, 14, 0, 0.5, ['roller'],
    '눈덩이를 굴려 와요. 굴릴수록 커지고, 눈덩이가 먼저 맞아요',
    '곳간 앞에선 눈덩이가 커져요 · 굴 가까운 초소로 눈덩이를 일찍 깨뜨려요 · 불 통나무에 녹아요',
    { start: 0.35, grow: 0.03, max: 1.8, daze: 1.2 }),
  // 지렁이: a direct hit of `cut` of a plain worm of its wave or more (the species' health × waveHp, halved per generation: sim/enemies.js wormCut)
  // does no damage and splits it in two (each half: half its health, half its max health, size × shrink); a half splits once more (`gens`), a quarter
  // takes hits as they come. Venom and fire ticks, the burning log's crush and the acorn bombardment never split it, nor does a hit when it has `floor`
  // of its health or less, or the field is full. Halves pay, bite and teach half (economy), so four quarters are one worm. `gap` m: how far each half
  // steps aside on the road. 3.5.0 review: `cut` was 0.25 of the body's own (adapted, tiered) health, which no tower's hit reached on stage 13 (an L5
  // cannon's hit is 1-7% of a worm there): only a 연쇄 폭발 pop ever split one. At 0.04 of the plain worm, cannons and lightning split 77-83% of the
  // stage-13 worms (normal and good bot, seeds 1-6); a fountain's, a hive's or a rapid sling's small hits seldom do.
  worm: animal('지렁이', 220, 1.0, 2, 8, 12, 0, 0.6, ['splitter'],
    '센 한 방을 맞으면 둘로 갈라져요. 작아진 지렁이는 한 번 더 갈라져요',
    '센 한 방은 둘로 가를 뿐이에요 · 대포·번개 버섯으로 한꺼번에, 연발 새총으로 여러 번',
    { cut: 0.04, gens: 2, floor: 0.2, shrink: 0.8, gap: 0.35 }),
  // 고라니: while it runs free it takes `guard` of every hit (venom and splash too). Held (any slow: water, honey, an ice sheet, the hero's
  // stagger; or frozen, or stunned: a leaf trap's toss, a coil) and for `winded` s after, it takes full damage. Not 'fast' (no runner matchup:
  // MATCHUP.fast would stack with the guard).
  waterDeer: animal('고라니', 260, 2.3, 2, 9, 12, 0, 0.6, ['galloper'],
    '눈밭을 겅중겅중 달려요. 달리는 동안은 공격이 30%만 들어가요',
    '달릴 땐 공격이 30%만 들어가요 · 분수·꿀·덫으로 붙잡으면 다 들어가요',
    { guard: 0.3, winded: 1.2 }),
  // 오소리: it walks to a dig spot (guests.digSpot: `before` m before its road's own branch meets another open road, at most `share` of the road,
  // at least `min` m from the burrow, moved back up the road until an open site is within `cover` m) and digs there `digTime` s, standing and
  // targetable. A freeze or a stun pauses the dig, and so does the hero standing within HERO.wakeR. Done, it breaks out under the barn: a leak
  // that bites `breach` (with the stage's bite rules). Never `dig` in this row: moveEnemies starts the mole beat for any ability.dig.
  // 3.5.0 review: its words say what the sim does: towers that reach the 삽 spot fell it there (an ordinary hit never pauses the dig), a freeze, a
  // stun, a knockback or the hero beside it stop the dig. Its dig is a 땅굴 (not 굴 파기: the crowned 굴파기 정예 hides underground, another rule).
  badger: animal('오소리', 150, 1.25, 1.5, 12, 18, 0, 0.68, ['digger'],
    '길 한가운데 멈춰 곳간까지 땅굴을 파요. 다 파면 곳간을 세게 물어요',
    '곳간 앞 초소는 닿지 않아요 · 삽 자리에 닿는 초소로 쓰러뜨려요 · 얼리기·기절·밀치기나 대장이 곁에 서면 파기가 멈춰요',
    { before: 8, min: 5, share: 0.6, cover: 7.5, digTime: 8, breach: 2 }),
  // 청개구리: a direct hit from a tower paints it in that tower's family (e.tint). From then on that family's damage (its venom ticks too) does
  // `take`; a hit from any other family lands in full and repaints it. The hero (boomerang, log, bombardment) is never reduced and never paints it.
  treeFrog: animal('청개구리', 220, 1.7, 2, 7, 10, 0, 0.45, ['mimic'],
    '마지막으로 맞힌 초소의 색으로 물들어요. 같은 색 초소의 공격은 35%만 들어가요',
    '한 종류 초소만으론 35%만 · 다른 종류 초소가 번갈아 맞혀요',
    { take: 0.35 }),
  boar: boss('멧돼지 대장', 2400, 1.1, 38, 250, 40, 3, 1.25, [], '포효로 초소를 놀라게 하고 돌진해요', '초소 곁에 가서 깨워요',
    { interval: 9, duration: 2.5, speedMul: 2.2, roarRadius: 9, stun: 4 }),
  // v2.1 (playtest: "스테이지2 보스는 뭐가 없었어"): each time it surfaces it buries the `bury` nearest towers within
  // `radius` (disabled until the hero digs them out, `disable` s at most) and at `flankAt` of its health it
  // sends `flankCount` moles down another road.
  moleking: boss('두더지 왕', 7000, 1.13, 52, 500, 70, 0, 1.25, ['hidden'], '땅 위로 솟을 때마다 곁의 초소 셋을 흙으로 덮어요', '표시된 초소 곁에 미리 서면 흙을 곧바로 파내요 · 길에 깔린 낙엽 덫은 계속 터져요',
    { burrow: 5, surface: 5, warn: 2, radius: 7, bury: 3, disable: 9, summon: 'mole', count: 4, flankAt: 0.5, flank: 'mole', flankCount: 8 }),
  // v2.1: its swoop comes with a screech that stuns the towers within screechRadius for `stun` s.
  crowking: boss('까마귀 왕', 12000, 1.12, 44, 800, 100, 0, 1.35, ['flying', 'thief'], '내려와 도토리를 훔치고, 울음으로 곁의 초소를 멈춰요', '새총과 벌집을 세우고 멈춘 초소를 깨워요 · 도토리를 먼저 주워요',
    { swoopEvery: 8, radius: 14, summonEvery: 12, summon: 'crow', count: 4, screechRadius: 7, stun: 3 }),
  // v2.1: every shell that breaks sends a shockwave: towers within `shock` are stunned for `stun` s.
  kingbeetle: boss('대왕 풍뎅이', 45000, 1.18, 80, 1200, 140, 20, 1.4, ['armored'], '껍데기가 깨질 때마다 충격파로 초소를 멈추고, 끝내 날개를 펴요', '갑옷을 뚫고 하늘도 겨누는 초소를 세워요 · 멈춘 초소를 깨워요',
    { thresholds: [0.75, 0.5, 0.25], armor: [12, 6, 0], takeoffAt: 0.5, summon: 'beetle', count: 2, shock: 8, stun: 3 }),
  bear: boss('대왕 곰', 150000, 0.73, 0, 2000, 0, 8, 1.7, ['armored'], '발을 쿵 구르고 큰 소리로 울어요', '표시된 초소 곁에서 파내거나, 발을 구른 뒤 응원 나팔이 울리면 모두 깨어나요',
    { roarEvery: 10, roarRadius: 6, stun: 4, slamEvery: 14, warn: 2, slamCount: 2, disable: 8, enrageAt: 0.3, speedMul: 1.4, summonEvery: 8, summon: 'ant', count: 20 }),
  // v3.1.7 four leaders for the late stages (docs/CONTENT-3.2.md section 6; lineups in late.js). Each has one gimmick, a disable colour
  // (view/disable-looks.js) and a change at half health. Their health here is the spec's starting number: a late finale gives a leader
  // the weight of the slot it takes (tuning.js), so the stage's roads and fronts stay as they were.
  // 개미왕: every `summonEvery` s a squad of `count` 전투개미 comes out of its burrow; ants within `aura` m run `auraSpeed` times as
  // fast and take `auraGuard` of the damage; every `acidEvery` s the `acidCount` nearest towers (within `acidRadius`) are marked `warn` s
  // ahead and then stop for `stun` s (the hero's touch cleans them); at `callAt` of its health every open burrow sends `callCount` ants.
  antking: boss('개미왕', 30000, 0.8, 70, 1400, 120, 10, 1.5, ['armored'], '왕관 쓴 거대한 붉은 개미예요. 전투개미 분대를 낳고, 곁의 개미를 북돋워요', '독·박격포·번개로 갑옷을 깎아요 · 개미산에 멈춘 초소는 손길로 닦아요',
    { summonEvery: 7, summon: 'soldierAnt', count: 4, aura: 6, auraSpeed: 1.25, auraGuard: 0.8, acidEvery: 12, acidCount: 2, acidRadius: 16, warn: 1.5, stun: 6,
      callAt: 0.5, call: 'ant', callCount: 12 }),
  // 서리 여우: every `blinkEvery` s it crouches `blinkWarn` s on a frost mark `blinkDist` m ahead and jumps there; every `freezeEvery` s the
  // `bury` nearest towers within `radius` are marked `warn` s ahead and frozen `disable` s (the hero stands beside one 0.3 s to break it);
  // at `cloneAt` of its health `clones` look-alikes (`cloneHp` of its health, no bite) walk beside it and flicker every `flicker` s.
  frostfox: boss('서리 여우', 16000, 1.6, 40, 900, 90, 2, 1.3, [], '큰 꼬리의 은빛 여우예요. 서리 자국 앞으로 뛰어넘고, 곁의 초소를 얼려요', '서리 자국 앞에 초소를 미리 두어요 · 반으로 갈라지면 깜빡이는 쪽은 가짜예요',
    { blinkEvery: 10, blinkWarn: 1.2, blinkDist: 6, freezeEvery: 14, radius: 9, bury: 3, warn: 2, disable: 5, cloneAt: 0.5, clones: 2, cloneHp: 0.15, flicker: 1 }),
  // 수리부엉이: flies. Every `darkEvery` s a circle of `darkRadius` m appears (`warn` s ahead) and for `darkDur` s the towers inside reach
  // `darkReach` of their range; every `summonEvery` s it calls `count` crows. At `huntAt` of its health the night hunt begins (and
  // repeats every `huntEvery` s): `huntDur` s up high, `speedMul` times as fast, and only a tower that aims at the sky can hit it.
  owl: boss('수리부엉이', 20000, 1.2, 46, 1000, 100, 0, 1.4, ['flying'], '큰 눈의 회색 부엉이예요. 하늘에서 어둠을 드리워 초소의 사거리를 줄여요', '새총·벌집·거울로 맞혀요 · 어둠 밖에서 쏴요 · 까마귀 떼도 막아요',
    { darkEvery: 14, warn: 1.5, darkRadius: 7, darkDur: 6, darkReach: 0.5, summonEvery: 12, summon: 'crow', count: 4, huntAt: 0.5, huntDur: 6, huntEvery: 20, speedMul: 1.4 }),
  // 고슴도치 대왕: every `curlEvery` s it curls for `curl` s (`speedMul` times as fast; only lightning does more than `curlGuard` of its
  // damage) and when it unrolls the `thorns` nearest towers within `thornRadius`, marked `warn` s before, stop `stun` s; at `rainAt` of its
  // health the curl lasts `curl2` s and the thorns reach `thorns2` towers.
  hedgeking: boss('고슴도치 대왕', 26000, 1.0, 60, 1100, 100, 6, 1.5, [], '가시 왕관을 쓴 커다란 고슴도치예요. 웅크려 굴러가다 풀면서 초소에 가시를 박아요', '웅크릴 땐 번개 버섯만 잘 들어가요 · 풀기를 기다려 쏴요 · 가시 맞은 초소는 손길로 깨워요',
    { curlEvery: 12, curl: 3, speedMul: 2, curlGuard: 0.2, warn: 1.5, thorns: 3, thornRadius: 16, stun: 4, rainAt: 0.5, curl2: 5, thorns2: 5 }),
  // 3.7.0 솔숲 (docs/SEQUEL.md F4, F5): the pine zone's natives. `spring` rows are the endless forest's only: tools/stage-digest.mjs catalogAt and
  // ui/counters.js leave them out, so no 1부 digest moves. 제비: `dip.time` s of every `dip.every` s it flies low (a ground body then; sim moveEnemies),
  // shadowed `dip.warn` s ahead. 독수리 대장 (a master: no last stand): every `wind.every[beat]` s a gust `wind.back` m long pushes the animals behind
  // it ×`wind.mul` for `wind.time` s, shown `wind.warn` s ahead; a seed net grounds it `net.ground` s (then `net.immune` s not) and puts the next
  // gust back `net.delay` s. Its health is the crow king's, so a seated eagle's hpScale is 1.
  swallow: { ...animal('제비', 34, 3.0, 1, 5, 12, 0, 0.45, ['flying'], '빠르게 날다 5초마다 길로 내려와요', '내려올 땐 대포도 닿아요 · 연발 새총',
    { dip: { every: 5, time: 1, warn: 0.6 } }), spring: true },
  eagle: { ...boss('독수리 대장', 12000, 1.2, 44, 800, 100, 0, 1.45, ['flying'], '날개 바람으로 뒤의 동물을 밀어 줘요', '홀씨 그물에 걸리면 땅으로 내려와요',
    { wind: { every: [12, 10, 7], back: 10, mul: 1.5, time: 4, warn: 1, first: 3 }, net: { ground: 1.0, immune: 1.5, delay: 4 } }), spring: true, master: true },
  // 3.8.0 봄숲 1막 · 버섯 개울 (docs/SEQUEL.md F4-F6): 수달 walks a shallows band `shallows` times as fast (every other animal 0.85, ZONE.shallows.pace)
  // and is wet in it all the same. 수달 대장 (a master: no last stand) dives every `dive.every[beat]` s when it is dry: hidden for `dive.time[beat]` s
  // it swims `dive.swim` m, shown `dive.warn` s ahead; wet (the shallows, a fountain, the boots' honey) it cannot. A finale's first try comes
  // `dive.first` s after it spawns, a visit's when it is first hit or near its band (`visitFirst`). Its base health is a unit: bossHpMul,
  // returnBossHp and the endless seat set the real one.
  otter: { ...animal('수달', 55, 2.0, 1, 6, 6, 0, 0.58, [], '개울에서는 쏜살같이 헤엄쳐 와요',
    '수달은 물에서 빨라요 · 젖은 수달엔 번개 버섯!', { shallows: 1.6 }), spring: true },
  otterking: { ...boss('수달 대장', 12000, 1.15, 40, 700, 90, 6, 1.35, [], '잠수해서 숨었다가 앞으로 나와요',
    '젖어 있으면 못 숨어요 · 여울이나 분수로 적셔요',
    { dive: { every: [12, 9, 7], time: [1.5, 1.5, 2], swim: 4, warn: 1, first: 3, visitFirst: 'contact' } }), master: true, spring: true },
  // 3.9.0 봄숲 3막 · 꽃밭 (docs/SEQUEL.md F4-F6): 도롱뇽 leaves a slime piece every `slime.every` m it walks (each lasts `life` s, at most `perBody` of
  // its own and `cap` on the field); another ground body (not a leader) on a piece walks ×`speed`, and `after` s more; a fountain's water washes the
  // pieces it reaches and hits a salamander ×`fountain` (sim/enemies.js slime, combat.js). 꽃사마귀 여왕 (a master: no last stand) every
  // `stop.every[beat]` s marks the `stop.towers` nearest towers within `stop.radius` m `stop.warn` s ahead and stops them `stop.time` s (a scarecrow takes
  // it); at a bar's break it leaps `leap.metres` m along its road (the landing shown `leap.preview` s ahead), or, standing in honey, is held
  // `leap.honeyHold` s instead. Its base health is a unit, as the 수달 대장's: bossHpMul, returnBossHp and the endless seat set the real one.
  salamander: { ...animal('도롱뇽', 140, 1.1, 2, 10, 10, 0, 0.56, [], '꼬리를 끌며 미끌미끌한 자국을 남겨요', '도롱뇽은 미끌미끌한 자국을 남겨요 · 분수로 씻어요',
    { slime: { every: 1, life: 4, perBody: 12, cap: 48, speed: 1.25, after: 1, fountain: 1.5 } }), spring: true },
  mantis: { ...boss('꽃사마귀 여왕', 12000, 1.1, 46, 800, 100, 4, 1.45, [], '곁의 초소 둘을 멈추고 앞으로 뛰어요',
    '허수아비가 여왕의 멈춤을 대신 맞아요 · 둘이면 더 든든해요',
    { stop: { every: [12, 10.5, 9], towers: 2, radius: 5, time: 3, warn: 1, first: 3 }, leap: { metres: 8, preview: 1, honeyHold: 1.5 } }),
    master: true, spring: true },
  // 4.0.0 풍차 언덕 (docs/SEQUEL.md F4-F6; the M4 brief §3.P 7, first values: track (a) writes the rules and tunes the numbers). 거북: losing `shell.lose`
  // of its health within `shell.window` s it hides in its shell for `shell.time` s (hits × `shell.guard`, but poison, fire, the beam and burning
  // pass), then not for `shell.rest` s; a leaf trap or a log flips it (`flip.time` s still, hits × `flip.take`). 큰뿔 사슴 (a master: no last stand)
  // charges every `charge.every[beat]` s (`charge.warn` s of warning, `charge.run` m at × `charge.pace`); a log or the ult in the warning or the run
  // puts it down (`down`), a charge started in honey slips (`slip`). Its base health is a unit, as the 수달 대장's.
  turtle: { ...animal('거북', 220, 0.85, 3, 16, 20, 8, 0.7, [], '놀라면 껍데기에 숨어요 · 숨으면 거의 안 아파요',
    '벌집 독과 거울 햇살은 그대로 아파요 · 덫으로 뒤집어요',
    { shell: { lose: 0.12, window: 1, time: 2, guard: 0.1, rest: 4, pass: ['poison', 'fire', 'beam'] }, flip: { time: 2, take: 1.75 } }), spring: true },
  stag: { ...boss('큰뿔 사슴', 12000, 1.1, 40, 700, 90, 6, 1.5, [], '뿔을 낮추면 곧 돌진해요 · 꿀 위에선 미끄러져요',
    '돌진 예고에 불 통나무를 던져요 · 콰당 넘어져요',
    { charge: { every: [10, 8, 6], warn: 1, run: 6, pace: 3 }, down: { time: 2, take: 1.5 }, slip: { time: 1.5, take: 1.3 } }), master: true, spring: true },
  // 6.0.0 the new animals of a flagged run (data/v6/wild): only their own rules and waves bring them.
  ...WILD_SPECIES,
};
// 3.5.0 the five guests whose rule lives in sim/guests.js (a spawned body of one carries m.guest), in debut order.
export const GUESTS = Object.freeze(['dungBeetle', 'worm', 'waterDeer', 'badger', 'treeFrog']);
// What an animal with the `transform` trait leaves where it dies: `ability.children` of this species, down the same road.
export const TRANSFORMS = Object.freeze({ caterpillar: 'butterfly' });
// The species a wave row brings along: the animal and what it turns into.
export const withTransform = type => TRANSFORMS[type] ? [type, TRANSFORMS[type]] : [type];
// Does it take to the air? Fliers do, a flying squirrel glides, and a caterpillar's butterflies fly on its road.
export const flies = type => {
  const traits = ENEMIES[type].traits;
  return traits.includes('flying') || traits.includes('glide') || (type in TRANSFORMS && flies(TRANSFORMS[type]));
};
// May a body of this species wear a crown (a champion)? Not a boss, a swarm animal or an event animal; an elite file is never crowned either
// (sim/waves.js championEligible). A saved crown plan names groups by index, so the wave data keeps these files where they were.
export const crownable = type => !ENEMIES[type].boss && !ENEMIES[type].traits.includes('swarm') && !ENEMIES[type].traits.includes('event');
// The small ordinary bodies: waves.js packs them in tight packets, a surge pulls them to its road, and their health is capped (storyHealth).
export const FODDER = Object.freeze(['mouse', 'ant']);
// The types whose story health is capped: the fodder and what a transformation turns into.
const CAPPED = new Set([...FODDER, ...Object.values(TRANSFORMS)]);
// v3.0.7 species matchups (damage type -> multiplier, on top of the archetypes' MATCHUP): a ladybug mends what
// poison eats, so venom barely holds on a healer's flock.
ENEMIES.ladybug.resist = { poison: 0.5 };
// v3.1.6: a soldier ant's helmet and shell keep a leaf trap from springing fully (the archetype already halves pine cones).
ENEMIES.soldierAnt.resist = { spring: 0.7 };

// v2.1 tiers (playtest: "같은 애들이 나오지 않고 스테이지 넘어가면 색깔 바꿔서 강화버전"): an animal that comes
// back in a later chapter wears that chapter's colour and is tougher, faster and worth more. Its tier is
// the number of chapters since its species first appeared (DEBUT; bosses and the toad have no tier), so a
// newcomer always looks plain in its own chapter. `tint` multiplies the model's colours in the view.
// Each tier also behaves differently (trait), so a chapter's old acquaintances ask for different towers:
//   enrage (붉은): below TIER_TRAIT.enrageAt of its health it runs enrageSpeed times as fast: finish it quickly.
//   frost  (푸른): slows, freezes and stuns reach it at frostResist of their strength and length: bring damage.
//   regen  (보랏빛): after regenAfter s without a hit it heals regen of its health per second: keep hitting it.
//   shield (검은): the first hit on it does nothing: many small hits beat one big one.
// v3.1.6 two late colours: the black ladder saturated at stage 8 (everything black), so the stages that replay the three wave
// sets wear one more colour each, by STAGE (not by species debut): 은빛 in stages 13-16 and 그림자 in stages 17-20. They keep black's
// health (the new trait is their difficulty, and the wave data's road and front decisions stay what they were), a little more pace and coin.
//   silver (은빛): slows, freezes and stuns reach it at half their strength and length, and the first hit is still absorbed (the black shield).
//   shadow (그림자): every TIER_TRAIT.shadowEvery s it blurs for TIER_TRAIT.shadowBlur s (a per-body phase by id, so a crowd shimmers instead
//                    of blinking together): single-target aiming skips it while it is blurred; traps, splash, lightning arcs and pulses still hit.
export const TIERS = Object.freeze([
  { prefix: '', tint: 0xffffff, hp: 1, speed: 1, coin: 1, trait: null, note: '' },
  { prefix: '붉은', tint: 0xff8e78, hp: 1.25, speed: 1.04, coin: 1.15, trait: 'enrage', note: '다치면 더 빨리 달려요' },
  { prefix: '푸른', tint: 0x7fb4ff, hp: 1.5, speed: 1.08, coin: 1.3, trait: 'frost', note: '느려짐·얼음·기절이 덜 들어요' },
  { prefix: '보랏빛', tint: 0xc08cff, hp: 1.8, speed: 1.12, coin: 1.45, trait: 'regen', note: '가만두면 상처가 아물어요' },
  { prefix: '검은', tint: 0x6a6878, hp: 2.2, speed: 1.16, coin: 1.6, trait: 'shield', note: '첫 한 방을 막아요' },
  { prefix: '은빛', tint: 0xdbe6f5, hp: 2.2, speed: 1.17, coin: 1.7, trait: 'silver', note: '느려짐·얼음이 반만 들어요 · 첫 한 방을 막아요' },
  { prefix: '그림자', tint: 0x7d5fb8, hp: 2.2, speed: 1.18, coin: 1.8, trait: 'shadow', note: '3초마다 0.6초 흐려져 겨냥이 안 돼요 · 덫과 범위는 들어요' },
]);
export const TIER_TRAIT = Object.freeze({ enrageAt: 0.5, enrageSpeed: 1.3, frostResist: 0.6, regenAfter: 2, regen: 0.025,
  silverResist: 0.5, shadowEvery: 3, shadowBlur: 0.6, shadowPhases: 5 });
// The tier traits that hold the first-hit shield (black and silver) and how much of a slow, freeze or stun lands (blue 60%, silver 50%).
export const tierShields = trait => trait === 'shield' || trait === 'silver';
export const frostResistOf = trait => trait === 'frost' ? TIER_TRAIT.frostResist : trait === 'silver' ? TIER_TRAIT.silverResist : 1;
// Is this body blurred at `age` s after it spawned? `id` shifts its phase by one of shadowPhases equal steps of one blur, so a fifth of a
// crowd is blurred at any moment (the 3 s cycle is exactly five 0.6 s windows).
export const blurredAt = (id, age) => (age + (id % TIER_TRAIT.shadowPhases) * TIER_TRAIT.shadowBlur) % TIER_TRAIT.shadowEvery < TIER_TRAIT.shadowBlur;
const DEBUT = Object.freeze({ mouse: 1, weasel: 1, ant: 1, mole: 2, snail: 2, raccoon: 2, crow: 3, caterpillar: 3, butterfly: 3,
  beetle: 4, hedgehog: 4, ladybug: 4, glider: 5, soldierAnt: 8,
  // 3.3.0 the visitors (data/visitors.js): a newcomer is plain in its debut stage and puts on the colour ladder after it.
  ...Object.fromEntries(Object.entries(VISITORS.species).map(([id, row]) => [id, row.from])) });
// The five first tiers follow the species' own debut (a newcomer is plain in its chapter); the black ladder ends there until the
// late colours take over by stage (silver from LATE_TIERS.silverFrom, shadow from LATE_TIERS.shadowFrom).
export const LATE_TIERS = Object.freeze({ silverFrom: 13, shadowFrom: 17 });
const BLACK = 4;
export const tierOf = (type, chapter) => {
  if (!DEBUT[type]) return 0;
  const tier = Math.max(0, Math.min(BLACK, chapter - DEBUT[type]));
  return tier < BLACK ? tier : BLACK + (chapter >= LATE_TIERS.shadowFrom ? 2 : chapter >= LATE_TIERS.silverFrom ? 1 : 0);
};
// "붉은 들쥐" in chapter 2, plain "들쥐" in chapter 1; `plated` puts the armour word in front ("갑옷 붉은 들쥐").
export const tierName = (type, chapter, plated = false) => {
  const prefix = TIERS[tierOf(type, chapter)].prefix;
  return (plated ? PLATED.prefix + ' ' : '') + (prefix ? prefix + ' ' : '') + (ENEMIES[type]?.name ?? type);
};

// The share a variant rule takes of a wave: none before stage `rule.from`, then a straight line from `shareFrom` there to `shareTo` at the last stage.
const risingShare = (stage, rule) => stage < rule.from ? 0 :
  rule.shareFrom + (rule.shareTo - rule.shareFrom) * Math.min(1, (stage - rule.from) / (STORY_STAGES - rule.from));
// v3.1.6 갑옷 변종 (armoured variants): from stage PLATED.from a deterministic share of these animals wears an acorn-cap helmet and
// bark plates: `armor` more armour, `hp` times the health. The share rises from shareFrom (stage 9) to shareTo (stage 20) and is written
// into the wave data (waves.js sets a group's `plated` count, the bodies spread evenly through the file), so the forecast, a retry and
// a reload agree without any random draw. A crowned elite or a pack is never plated.
export const PLATED = Object.freeze({ species: Object.freeze(['mouse', 'weasel', 'raccoon', 'hedgehog']), from: 9,
  armor: 3, hp: 1.25, prefix: '갑옷', shareFrom: 0.15, shareTo: 0.40 });
export const platedShare = stage => risingShare(stage, PLATED);
// 전투개미 squads (v3.1.6): stage 8 brings the first two, then every late stage turns this share of its ant bodies into soldier
// squads, by health (waves.js), so a wave's budget holds. A squad is a file of 5-6.
export const SQUADS = Object.freeze({ species: 'soldierAnt', from: 9, shareFrom: 0.30, shareTo: 0.60, size: Object.freeze([5, 6]) });
export const squadShare = stage => risingShare(stage, SQUADS);
// How many of a group's `count` bodies are plated (a count modifier scales the authored number), and whether body `j` of `count` is
// one of them: Bresenham spacing, so the armoured ones are spread through the file instead of coming last.
export const platedCount = (g, count) => g.plated ? Math.min(count, Math.round(g.plated * count / g.count)) : 0;
// The health of an expanded group in bodies' worth: its `count` plus the plated share's extra (PLATED.hp times the health each).
export const platedWeight = (g, count) => count + platedCount(g, count) * (PLATED.hp - 1);
export const isPlated = (j, count, plated) => plated > 0 && Math.floor((j + 1) * plated / count + 1e-9) > Math.floor(j * plated / count + 1e-9);

// Small ordinary bodies stay within one contemporary cannon shell. Stars, armour and bosses
// carry the extra health on longer routes. Elite versions keep the full wave multiplier.
export function storyHealth(type, stage, pathFactor, waveScale, elite, eliteScale = 4) {
  const tier = TIERS[tierOf(type,stage)].hp;
  const hp = ENEMIES[type].hp * waveScale * tier * pathFactor * (elite ? eliteScale : 1);
  return CAPPED.has(type) && !elite ? Math.min(hp, (type === 'ant' ? 9 : 16) * (1 + (stage-1)*0.45)) : hp;
}

// All authored encounters use one scale for finale leaders and one for visiting bosses.
export function bossScale(tuning, chapter, finale, type) {
  const scale=(finale ? tuning.bossHpMul : tuning.returnBossHp)?.[chapter-1] ?? 1;
  return scale*(finale ? tuning.finaleHpByBoss?.[chapter]?.[type]??1 : 1);
}
