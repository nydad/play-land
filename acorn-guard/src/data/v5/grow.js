// 5.1.0 "쑥쑥"의 숫자 모두 (docs/V5-GROWTH.md §1, §4). 자라는 일의 규칙은 sim/v5-grow.js, 비법 열여덟 장은 secrets.js에 있다.
// c.rules.v5인 판에서만 읽는다. 이 파일은 아무것도 부르지 않는다.
const freeze = Object.freeze;
const deep = o => { for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deep(v); return freeze(o); };

export const V5_GROW = deep({
  // §1.1 작은 놈: 다섯 판 내내 같은 체력, 도토리. 그 밖의 동물은 V5_RULES.hp / coins 그대로다.
  small: { hp: { ant: 45, bat: 60, mouse: 120, weasel: 150 }, coins: { ant: 0.33, bat: 0.5, mouse: 1.6, weasel: 1.33 } },
  // §1.2 잡으면 쌓이는 점수. 왕관은 crown배, 보스와 보스가 불러낸 놈은 0.
  score: { ant: 1, bat: 1, mouse: 3, weasel: 3, crow: 5, mole: 6, soldierAnt: 6, ladybug: 6, hedgehog: 9, snail: 12, raccoon: 12, beetle: 24 }, crown: 3,
  // §1.1 떼. 마릿수 = 지금 수 × max(1, 지금 체력 ÷ 고정 체력) × dens[판-1][웨이브-1]. add[판-1][웨이브]: [길, 동물, 수, 간격, 늦게].
  horde: {
    dens: [
      [1, 1, 1, 1.4, 1, 1, 1.1],
      [1, 1, 1, 1.3, 1.1, 1, 0.75],
      [1, 1.1, 1, 1.4, 1.1, 1.1, 0.9],
      [1.1, 1.2, 1.5, 1.7, 2, 2.2, 1.7],
      [1.1, 1.35, 1.5, 1.7, 1.7, 2.2, 1.2],
    ],
    add: [
      {},
      { 1: ['E', 'ant', 24, 0.3, 3], 2: ['W', 'ant', 30, 0.25, 9], 3: ['E', 'ant', 40, 0.2, 12], 4: ['W', 'ant', 70, 0.08, 16] },
      { 1: ['E', 'ant', 20, 0.35, 3] },
      { 1: ['N', 'ant', 24, 0.3, 5], 2: ['W', 'ant', 30, 0.3, 4], 3: ['N', 'ant', 40, 0.2, 12] },
      { 2: ['W', 'ant', 30, 0.3, 4], 4: ['W', 'ant', 50, 0.15, 8] },
    ],
    // 1판 첫 웨이브는 통째로 이것이다: [길, 동물, 수, 간격, 늦게].
    opening: [['N', 'mouse', 6, 1.6], ['N', 'ant', 36, 0.3, 4]],
    // 간격의 바닥(초), 들판에 한꺼번에, 길 가로로 흩어져 보이는 몫(±m, 그림만: sim은 길 한가운데를 걷게 한다), 자루를 무는 개미·박쥐는 몇에 하나, 바뀐 판과 밤의 배수가 마릿수에 드는 꼭대기.
    gap: 0.05, field: 240, side: 1.1, sackEvery: 3, crowd: 1.5,
    // 큰 놈과 보스의 체력 배수 (판 순서). 어려움은 이 두 줄로만 맞춘다 (§6).
    big: [1.75, 1, 0.94, 0.94, 1.02], boss: [1.8, 0.85, 1.65, 1.45, 1.25],
    // 보스 웨이브의 개미는 이 사이에 고르게 흐른다(초).
    bossFlow: [4, 45],
  },
  build: 15, hurry: 3,
  // 몰려온다: 웨이브마다 제일 큰 떼 하나를 time초 안에 count만큼. 넘는 수는 after초 뒤 rest 간격으로. warn초 앞에 알린다. order: 떼가 될 동물.
  rush: { waves: [[3, 5, 6], [4, 5, 6], [3, 5, 6], [4, 5, 6], [3, 5, 6]], count: [70, 110], time: 8, after: 10, rest: 0.2, warn: 4, order: ['ant', 'weasel', 'bat'] },
  // §1.2 대장. at: 그 판 점수 합의 몫 (레벨 2~9). dmg × power^(레벨-1), cap 레벨에서 멈춘다. stages: 모습이 바뀌는 레벨.
  hero: { at: [0.012, 0.06, 0.13, 0.22, 0.33, 0.46, 0.62, 0.8], dmg: 14, power: 1.15, cap: 13, stages: [3, 5, 7, 9, 13, 17], size: 0.04, sizeMax: 1.35,
    stomp: { r: 3.5, push: 1, stun: 0.4 } },
  // §1.3 비법 화면. wait: 레벨이 오르고 뜰 때까지, gap: 두 화면 사이 (들판이 비면 안 기다린다), risk: 위험 카드가 준 비법이 다음 웨이브가 시작하고 뜰 때까지.
  draft: { cards: 3, slots: 6, rerolls: 1, wait: 0.5, gap: 12, risk: 4 },
  gifts: { acorns: 200, barn: 10, log: 1 },
  // 비법의 세기 K = base + step × (레벨-2). 정예는 elite배까지, 보스는 한 번에 체력의 boss까지. 비법이 낸 폭발은 비법을 chain번만 더 부른다.
  secret: { base: 48, step: 7, elite: 2, boss: 0.01, chain: 1, perSecond: 24, tell: 0.15 },
  // §1.4 위험 카드가 주는 도토리 (받는 웨이브마다). 비법 하나가 딸려 온다.
  risk: { 3: 80, 5: 120 },
  // §1.5 덧대기: 완성형이 될 때까지 든 도토리의 몫, 단마다 느는 것. 셋째 단은 우두머리가 못 멈춘다. climb: 더 버티기에서는 max번까지, 넷째부터 힘만 power씩, 값은 앞의 grow배.
  brace: { cost: [0.12, 0.25, 1], power: 0.1, range: 0.06, tall: 0.06, climb: { max: 10, power: 0.08, grow: 1.35 } },
  // §1.6 완성형의 첫 발과 2단의 신바람. 5.2.0: 진화하고 after초 뒤, 사거리 안에 놈이 있으면 soon초 안에 그 자리에서 쏜다. 없으면 처음 들어오는 떼를 기다린다: 작은 놈이 crowd마리면 곧, some마리면 settle초, 그보다 적으면 hold초까지 모은다.
  // 들판에 놈이 있는데 lost초 동안 아무도 안 들어오면 제일 가까운 떼(반지름 far)로 날아간다.
  debut: { after: 0.9, soon: 1.8, crowd: 14, some: 5, settle: 1.2, hold: 6, lost: 45, far: 6, big: 0.25, boss: 0.03, second: { time: 5, haste: 1.5 }, tall: 1.25, height: 3.4 },
  // §1.7 통나무: 그 판 점수 합의 share면 한 번 찬다.
  log: { share: 0.15, elite: 0.35, boss: 0.05 },
  // §1.8 전적.
  notch: [40, 150, 400],
  // §4 싹쓸이: window초 안에 쓰러진 수. quiet초 동안 더 안 쓰러지면 센다. 2·3단은 gap초에 한 번.
  sweep: { window: 0.6, at: [8, 15, 30], quiet: 0.15, gap: 2 },
  // 몰아치기: time초 안에 이어 잡는다 (들판에 thin이 안 되면 thinTime초). 단마다 한 판에 한 번 도토리와 통나무.
  streak: { time: 2.5, thin: 5, thinTime: 4, at: [30, 80, 150, 250], acorns: 10, log: 0.05, tell: 30 },
  // 보스의 틈과 터짐.
  boss: { cracks: [0.75, 0.5], open: 2.5, mul: 1.5, burst: 12 },
  // 그림이 읽는 것: 튕겨 나는 몸, 숫자, 카메라.
  view: { bodies: 40, bodyTime: 0.5, numberMin: 60, numbers: 8, near: 14, crowd: 15, camera: [14.5, 17.5], lean: 5, wide: 1.5 },
});

// §7.4 새 이벤트의 이름 모두. 'rush'는 곳간 냄새를 맡고 달리는 놈의 옛 이벤트({id})라 떼가 나오는 순간은 rushStart다.
export const V5_GROW_EVENTS = freeze(['heroLevel', 'draftOffer', 'draftTaken', 'secret', 'sweep', 'streak', 'streakEnd', 'rushComing', 'rushStart', 'debut', 'braced', 'notch',
  'bossCrack', 'bossBurst', 'stay', 'climbTwist', 'climbOver', 'latched', 'wary']);
