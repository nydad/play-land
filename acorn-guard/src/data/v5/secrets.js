// 5.1.0 비법 열여덟 장 (docs/V5-GROWTH.md §1.3). 규칙은 sim/v5-grow.js와 저마다의 자리에 있다.
//   text   [첫 겹, 둘째 겹]의 화면 글.   v  [첫 겹, 둘째 겹]의 숫자. k는 세기 K(V5_GROW.secret)의 배수, one은 몇에 하나.
//   fits   이 초소가 있으면 더 좋은 종류.   mates  어울리는 비법 (한쪽에만 적혀 있어도 서로 어울린다).
//   needs  없으면 못 쓰는 것, 모두 있어야 한다: 종류들의 배열(그 가운데 하나), 'line'(이은 초소 한 쌍), 'alone'(이은 터가 다 빈 초소), 'bird'(남은 웨이브에 새가 온다. 없으면 안 뽑힌다). null이면 늘 쓴다.
//   locked 공방에서 연다.
const freeze = Object.freeze;
const list = a => freeze([...a]);
const card = (name, text, v, { fits = [], needs = null, mates = [], locked = false } = {}) => freeze({ name, text: list(text), v: freeze(v.map(freeze)), fits: list(fits), needs: needs && freeze(needs.map(n => Array.isArray(n) ? list(n) : n)), mates: list(mates), locked });

export const SECRETS = freeze({
  relay: card('이어쏘기', ['일곱 번 쏘면 이은 초소 하나가 덤으로 쏜다', '다섯 번만 쏴도 이은 초소 하나가 덤으로 쏜다'], [{ every: 7, gap: 7 }, { every: 5, gap: 6 }], { needs: ['line'], mates: ['static', 'momentum'] }),
  lone: card('외딴 초소', ['이웃 터가 다 비면 더 멀리, 더 빨리 쏜다', '외딴 초소가 더 멀리, 더 빨리 쏜다'], [{ range: 0.2, rate: 0.25 }, { range: 0.3, rate: 0.4 }], { needs: ['alone'], mates: ['markshare'], locked: true }),
  throw: card('바쁜 손', ['초소를 받치면서도 부메랑을 던진다', '받친 힘이 이은 초소에도 간다'], [{ lend: false }, { lend: true }], { mates: ['relay', 'sticky'] }),
  sticky: card('꿀 발자국', ['뛴 자리에 꿀이 남는다. 밟은 작은 놈은 발이 붙는다', '꿀 발자국이 더 오래 남고 더 오래 붙든다'], [{ r: 1.9, time: 3, max: 8, big: 0.6, glue: 0.7 }, { r: 1.9, time: 5, max: 10, big: 0.6, glue: 1.1 }], { mates: ['boil', 'shatter'] }),
  twopots: card('꿀단지 두 개', ['꿀단지가 하나 더 떨어진다. 둘 다 오래 간다', '꿀단지 둘이 다 더 넓고 더 오래 간다'], [{ area: 1.25, apart: 4, last: 1.5 }, { area: 1.7, apart: 4, last: 2 }], { mates: ['boil', 'shatter'] }),
  boil: card('끓는 꿀', ['꿀을 밟으면 덴다', '꿀이 훨씬 뜨거워진다'], [{ k: 0.45 }, { k: 0.7 }], { mates: ['sticky', 'twopots', 'trapjam'] }),
  backroll: card('되도는 통나무', ['끝까지 굴러갔다가 되굴러온다', '되굴러올 때도 큰 놈을 그대로 친다'], [{ big: 0.5 }, { big: 1 }], { mates: ['fuel'], locked: true }),
  fuel: card('땔감 줍기', ['한 번에 열 넘게 쓰러지면 통나무가 찬다', '한 번에 열 넘게 쓰러지면 통나무가 더 찬다'], [{ at: 10, charge: 0.12, gap: 1 }, { at: 10, charge: 0.18, gap: 1 }], { mates: ['backroll', 'popsack'] }),
  popsack: card('터지는 자루', ['작은 놈 일곱에 하나가 죽으면서 터진다', '작은 놈 여섯에 하나가 죽으면서 더 넓게 터진다'], [{ one: 7, r: 1.2, k: 1 }, { one: 6, r: 1.3, k: 1 }], { mates: ['static', 'fuel'] }),
  momentum: card('신바람', ['마흔을 잡을 때마다 모든 초소가 4초 빨라진다', '서른을 잡을 때마다 모든 초소가 4초 빨라진다'], [{ kills: 40, haste: 1.3, time: 4 }, { kills: 30, haste: 1.3, time: 4 }], { mates: ['relay', 'popsack'] }),
  steam: card('뜨거운 김', ['젖은 놈이 불에 닿으면 펑 터진다', '김이 더 넓게 터진다'], [{ r: 1.8, k: 1.8, gap: 2 }, { r: 2.4, k: 1.8, gap: 2 }], { fits: ['fountain', 'mirror'], needs: [['fountain'], ['mirror']], mates: ['afterglow', 'static'] }),
  shatter: card('와장창', ['느려진 놈 셋에 하나가 죽으면서 깨진다', '느려진 놈 둘에 하나가 죽으면서 깨진다'], [{ one: 3, r: 1.6, k: 1 }, { one: 2, r: 1.6, k: 1 }], { fits: ['fountain'], mates: ['sticky', 'twopots'] }),
  spores: card('번지는 독', ['독 든 놈이 죽으면 독 구름이 남는다', '독 구름이 더 넓고 오래 남는다'], [{ r: 1.4, time: 2, k: 0.4 }, { r: 2, time: 3, k: 0.4 }], { fits: ['hive'], needs: [['hive']], mates: ['shatter'], locked: true }),
  static: card('정전기', ['번개 맞은 놈은 폭발에 더 아프다', '번개 맞은 놈은 폭발에 훨씬 더 아프다'], [{ more: 0.4, time: 3 }, { more: 0.7, time: 3 }], { fits: ['shroom'], needs: [['shroom']], mates: ['popsack', 'birdfall', 'steam'] }),
  markshare: card('덤으로 찍기', ['표식이 옆의 둘에게도 번진다', '표식이 옆의 넷에게도 번진다'], [{ more: 2, r: 3 }, { more: 4, r: 3 }], { fits: ['scarecrow'], needs: [['scarecrow']], mates: ['lone', 'afterglow'], locked: true }),
  afterglow: card('탄 자국', ['거울이 쏜 자리가 탄다', '탄 자국이 더 오래 탄다'], [{ r: 1, time: 1.5, k: 0.6 }, { r: 1, time: 2.5, k: 0.6 }], { fits: ['mirror'], needs: [['mirror']], mates: ['steam', 'markshare'], locked: true }),
  birdfall: card('추락 주의', ['하늘에서 죽은 새가 땅을 친다', '떨어지는 새가 더 세게 친다'], [{ r: 1.5, k: 1.2 }, { r: 1.5, k: 2 }], { fits: ['dandelion', 'sling'], needs: ['bird', ['dandelion', 'sling']], mates: ['static'] }),
  trapjam: card('끈끈한 덫', ['덫이 터진 자리에 꿀이 남는다', '덫 자리의 꿀이 더 오래 남는다'], [{ r: 1.4, time: 2 }, { r: 1.4, time: 3 }], { fits: ['trap'], needs: [['trap']], mates: ['boil', 'shatter'] }),
});
// 뽑는 차례. 뒤의 다섯(locked)은 공방에서 열어야 나온다 (kit.secrets, sim/v5-grow.js hand).
export const SECRET_ORDER = freeze(['relay', 'throw', 'sticky', 'twopots', 'boil', 'fuel', 'popsack', 'momentum', 'steam', 'shatter', 'static', 'birdfall', 'trapjam', 'lone', 'backroll', 'markshare', 'spores', 'afterglow']);
// 처음 하는 사람의 첫 비법: 셋 다 바로 눈에 보인다.
export const FIRST_THREE = freeze(['popsack', 'relay', 'sticky']);
export const matesOf = id => Object.keys(SECRETS).filter(o => o !== id && (SECRETS[id].mates.includes(o) || SECRETS[o].mates.includes(id)));
