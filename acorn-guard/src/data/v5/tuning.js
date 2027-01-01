// 5.0.0 본편의 규칙 숫자 (docs/V5.md §1). 여기 있는 것은 CAMPAIGNS.v5.v5로 c.rules를 거쳐서만 읽힌다. 1부·봄숲·끝없는 숲은 읽지 않는다.
const freeze = Object.freeze;
export const V5_RULES = freeze({
  // §1-4 같은 종류 n번째 초소의 1단 값, 팔 때 돌려받는 몫, 다 돌려받는 무르기 시간(초).
  copies: freeze([0.8, 1, 1.15, 1.35, 1.7, 2.2, 2.8]), refund: 0.9, refundFinale: 0.7, undo: 4,
  // A1 완성형은 산 줄(다른 종류 2단 이상과 이은 줄) 하나마다 힘이 이만큼 는다, 셋까지. 하나도 없으면 새 능력과 공명이 쉰다. lineBase: 완성형의 바탕 힘. 두 초소에 다 거는 놀이를 누른다.
  lineBase: 0.94, linePower: 0.4, lineMax: 3,
  // §1-1 한 단계에 드는 값(1단 값의 배수): 누적 1 : 2.6 : 7.
  stages: freeze([1, 1.6, 3.6]),
  // 같은 종류의 2단 이상이 이미 이만큼 있으면 다음 2단 값에 곱한다: 셋째부터 비싸다.
  growCopies: freeze([1, 1, 1.4, 1.8, 2.3, 2.8]),
  // §1-5 상성의 바닥과 꼭대기, 폭발을 온전히 맞는 마릿수(단계마다)와 그 뒤의 몫.
  floor: 0.35, ceil: 2.2, cap: freeze([6, 8, 10]), spill: 0.15,
  // 5.2.0 숲이 익숙해진다: from 웨이브부터, 웨이브가 시작할 때 요즘 초소 피해의 share를 넘게 낸 종류에게 큰 놈(작은 네 종 밖의 모두와 왕관, 우두머리)이 대비하고 온다. 넘은 몫 × slope만큼 덜 아프고 max에서 멈춘다. fade: 웨이브마다 옛 셈이 남는 몫.
  // 한 종류로 도배한 판에게 다른 답을 묻는 것이다: 무엇에 익숙한지는 웨이브 앞에 말해 준다 (s.grow.wary, 이벤트 wary). duo: 두 종류가 share 넘게 잡았으면 둘 다 (least는 넘은 것만) cut만큼. hide: 왕관과 우두머리는 완성형이 아닌 초소에게 이만큼만 아프다 (판 순서, 뒤로 갈수록 두껍다). 셈은 sim/v5.js.
  wary: freeze({ from: 4, share: 0.35, slope: 2, max: 0.8, fade: 0.4, tell: 0.1, duo: freeze({ share: 0.92, least: 0.1, cut: 0.65 }) }), hide: freeze([0.6, 0.75, 0.1, 0.2, 0.2]),
  // §1-6 도둑: 돌아가는 걸음, 대장이 도둑에게 주는 피해, 왕관 쓴 놈의 자루.
  homePace: 1.6, heroHome: 3, eliteSack: 2, eliteHp: 3,
  // §1-10 대장: 서 있어야 하는 초, 닿는 거리, 빨라지는 몫, 꿀단지 대기 배수. 던지기 피해는 레벨로 는다 (grow.js hero).
  boostAfter: 1, boostReach: 2.4, boost: 0.3, honeyCd: 1.8,
  // §1-9 일찍 부르면 남은 초만큼 꿀단지가, 남은 초 / ultSeconds만큼 통나무가 돌아온다. 쉬는 틈은 들판이 비어도 이만큼은 남는다.
  ultSeconds: 70,
  // B0 숨 돌리는 틈: 들판이 비거나 마지막 놈이 나온 지 이만큼 지나면 센다. 마지막 종은 곳간이 처음 이 아래로 갈 때.
  holdMax: 26, bellAt: 30, resumeBarn: 0.3, resumeRest: 20,
  // B 비틀거리는 우두머리가 받는 피해, A7 끌려 나온 두더지가 땅 위에 있는 초.
  open: 1.5, surface: 1.5,
  // 웨이브마다 동물이 튼튼해지는 몫 (대장은 아니다).
  rise: 0.15,
  hp: freeze({ mouse: 48, weasel: 52, ant: 13, soldierAnt: 95, snail: 190, raccoon: 190, mole: 95, crow: 80, bat: 22, beetle: 460, hedgehog: 150, ladybug: 90,
    boar: 3000, crowking: 3600, moleking: 4600, hedgeking: 6200, antking: 6500, bear: 8500 }),
  coins: freeze({ mouse: 4, weasel: 4, ant: 1, soldierAnt: 6, snail: 10, raccoon: 10, mole: 6, crow: 6, bat: 1.5, beetle: 20, hedgehog: 9, ladybug: 7,
    boar: 60, crowking: 60, moleking: 60, hedgeking: 60, antking: 60, bear: 0 }),
  // 문에 닿은 보통 동물이 무는 자루(곳간 100 가운데)와 보스가 온전한 몸으로 왔을 때 무는 몫(남은 체력에 비례, bossBiteMax까지). 까마귀 왕과 두더지 왕은 거의 다 깎였어도 다 문다: 초소 몇 개로 보스를 흘려보내고 이기는 판을 막는다.
  sacks: freeze({ mouse: 4, weasel: 4, ant: 1, soldierAnt: 4, snail: 6, raccoon: 8, mole: 5, crow: 5, bat: 1, beetle: 10, hedgehog: 6, ladybug: 4 }),
  bossBite: freeze({ boar: 60, crowking: 3000, moleking: 1000, hedgeking: 135, antking: 70, bear: 90 }), bossBiteMin: 6, bossBiteMax: 100,
});
// §1-5 물렁한 상성. 한 칸은 (그 특징을 가진 동물에게 그 피해가 드는 몫). 여러 특징이면 곱하고 V5_RULES.floor-ceil로 자른다. 땅 초소가 하늘을 못 치는 것만 완전 무효다.
export const V5_MATCH = freeze({
  armored: freeze({ phys: 0.6, poison: 1.25, spring: 0.9 }),
  fast: freeze({ blast: 0.45, poison: 0.4, beam: 0.65, spring: 0.65 }),   // 5.2.0 spring: 빠른 놈은 덫을 반쯤 뛰어넘는다
  flying: freeze({ poison: 0.5, pierce: 0.8 }),
  hidden: freeze({ blast: 0.8, poison: 0.7, elec: 0.8 }),
  swarm: freeze({ phys: 0.55, pierce: 0.4, poison: 0.4, beam: 0.45, spring: 0.7 }),
  tank: freeze({ beam: 1.4, pierce: 1.25, blast: 0.8, elec: 0.85, spring: 1 }),
});
export const V5_ROLL = freeze({ phys: 0.6, pierce: 0.7, blast: 0.7, frost: 0.8, poison: 0.7, elec: 1.4 });
// 젖은 적에게 번개, 언 적에게 폭발이 더 든다.
export const V5_WET_ELEC = 0.25, V5_FROZEN_BLAST = 0.3;
// 특징의 이름. 화면이 beats/loses의 id를 읽는다.
export const V5_TAGS = freeze({ swarm: '떼', fast: '빠른 적', armored: '갑옷', flying: '새', hidden: '숨은 적', tank: '정예·우두머리' });
// curve: 웨이브마다 체력에 더 곱하는 몫 (판의 긴장 곡선, docs/V5-DIRECTION.md B0).
export const tuningFor = ({ hp = 1, boss = hp, ult = 5200, curve = [] } = {}) => freeze({ curve: freeze(curve), countMul: [1], intervalMul: [1], tempo: [1], coinMul: [1], chapterHpMul: [hp], bossHpMul: [boss], speedMul: [1.29],
  roadFactor: {}, returnBossHp: [1], returnBossSpeed: [1], finaleBossSpeed: {}, finaleHpByBoss: {}, xpBase: 1e9, xpGrowth: 1, ultCost: [ult] });
