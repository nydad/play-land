// 세 거인의 값: 공격의 예고와 세기, 빛나는 자리, 틈의 길이. 단위는 칸·초·칸/초·라디안이고, 각은 월드 방향이다(0 = +z, π/2 = +x).
// 모든 공격은 가만히 서 있던 배도 0.5초 늦게 알아채고 비킬 수 있어야 한다. tests/giants.mjs가 이 값으로 통째로 돌려 본다.
const deg = (a) => (a * Math.PI) / 180;

export const FIGHT = {
  gap: 0.6, // 공격 사이의 숨
  first: 0.5, // 새 판의 첫 공격까지
  more: 2, // 틈을 놓칠 때마다 다음 틈이 길어지는 초
  heart: 1.7, // 하트를 얻고 웃는 동안(시계가 선다)
  full: 60, // 배가 이만큼 부르면 바로 틈이 난다
  snack: 3,
  feed: 7, // 간식이 닿는 거리(몸 겉면까지)
  leash: 17, // 이보다 멀어지면 물살이 거인 쪽으로 부드럽게 민다
  bump: 14, // 몸에 닿은 배가 밀려나는 빠르기
};

// 빛나는 자리 둘레의 점: 배가 지나간 쪽부터 켜지고 틈이 끝나도 꺼지지 않는다. need만큼 켜지면 줄을 묶지 않아도 하트다
export const RING = { n: 24, need: 22, far: 4.4 };

export const GIANTS = {
  // 엄마 고래 달님이: 물결은 밀기만 하고, 꼬리와 하품은 물고기를 쏟게 한다
  whale: {
    name: '달님이',
    window: [9, 9],
    plan: [
      { attacks: ['sigh', 'tail'], weak: 'stand' },
      { attacks: ['sigh', 'tail', 'yawn'], weak: 'doze' },
    ],
    enter: 2.8,
    ending: 9.4,
    near: 10.5, // 배가 이보다 멀면 천천히 다가온다
    swim: 4.4,
    lie: deg(54), // 화면 아래쪽에서 이만큼 비껴 눕는다: 얼굴과 꼬리가 다 보이고 세로 화면에도 들어온다
    turn: 2.6,
    sigh: { tell: 1.3, r0: 4, r1: 17, v: 7, w: 1.5, gap: deg(56), off: [deg(15), deg(42)], push: 23 },
    tail: { tell: 1.75, w: 4.5, l: 12, mid: 7, side: deg(50), back: deg(118), lead: 0.9 },
    yawn: { tell: 0.7, sec: 3, pull: 4, reach: 13, r: 2.7, mouth: 7.6, push: 26 },
    // 꼬리만 물 밖으로 나온 물구나무 / 턱을 들고 꾸벅꾸벅
    stand: { r: 1.8, solid: 1.6 },
    doze: { r: 3.1, solid: 3.5 },
  },
  // 대왕 문어 먹돌이
  octo: {
    name: '먹돌이',
    window: [9, 9, 8],
    plan: [
      { attacks: ['slam', 'slam'], weak: 'arm' },
      { attacks: ['ink', 'fan'], weak: 'arm' },
      { attacks: ['slam', 'fan'], weak: 'spin' },
    ],
    enter: 3,
    ending: 8.4,
    near: 7,
    swim: 4,
    solid: 2,
    slam: { tell: 1.25, w: 1.6, l: 6.8, mid: 5.2, spot: 5.9, r: 1.6, lead: 0.9 },
    fan: { n: 3, gap: 0.45, wide: deg(36) },
    ink: { n: 3, tell: 1.4, r: 2.2, sec: 6, slow: 0.6, lead: [0.35, 0.85, 1.35] },
    // 다리 하나가 시곗바늘처럼 돈다. 배가 더 빨라서 달아나면 한 바퀴가 묶인다. 닿아도 앞으로 밀어 줄 뿐이다
    spin: { tell: 1.2, v: deg(80), l: 7, back: deg(125), r: 2.6, w: 0.62, shove: 12 },
  },
  // 산갈치 은비
  ribbon: {
    name: '은비',
    window: [9, 9, 8],
    plan: [
      { attacks: ['skip', 'wrap'], weak: 'knot' },
      { attacks: ['skip', 'skip', 'wrap'], weak: 'knot' },
      { attacks: ['skip'], weak: 'chase' },
    ],
    enter: 3.6,
    ending: 9.5,
    roam: { r: 8.5, v: 8, turn: 2.4 },
    skip: { tell: 1.3, w: 2, l: 22, n: 4, v: 18, h: 2.9, lead: 0.9, tilt: deg(32) },
    wrap: { tell: 1, r0: 6.5, r1: 3, sec: 4.5, v: 9, track: 1.4, body: 0.55 },
    knot: { r: 2.2, solid: 1.9 },
    chase: { sec: 6, v: 6, turn: 2.5, r: 1.2, touch: 1.35, wait: 2.6, shove: 14 },
    curl: { r: 2.4, solid: 2.1 },
  },
};
