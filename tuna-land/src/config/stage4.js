// 4단계 「참치랜드」 조각(코드 이름 land). 순수 자료만 둔다(config.js가 합친다: 이 파일은 config.js를 부르지 않는다).
// 공원 터(PARK), 끝 조건(LAND_NEEDS), 해금 줄(UNLOCKS_LAND), 추천 차례(RECOMMEND_LAND), 알림 말(TEXT_LAND), 완성 카드(CARD_LAND).
// 마디는 3단계 끝(대관식, 마디 STAGE3_LAST) 다음부터 하나에 하나씩 센다: 출항 → 놀이기구 셋(바다 친구를 사귈 때마다) → 개장의 밤.
import { GAME_NAME } from '../brand.js';

// 3단계 끝(대관식) 마디. config.js와 맞는지 tests/tree.mjs가 본다
export const STAGE3_LAST = 23;
const S = (k) => STAGE3_LAST + k;

// 공원 터: 캠프 남쪽(요리 마당 울타리 z 14.5 너머). 출항 뒤부터 땅을 고르고, 첫 바다 친구가 오면 울타리 토막(gate)을 걷어 걸어 들어간다.
// plaza: 광장 가운데(바닥 물결 고리의 가운데, 끝 패드 자리)
export const PARK = { x0: -10, x1: 15, z0: 14.5, z1: 36, gate: { x0: -4.0, x1: -1.2 }, plaza: [1, 24] };

// 개장의 밤을 열 조건. friends: 사귄 바다 친구(놀이기구 셋)
export const LAND_NEEDS = { friends: 3 };

const FIRST = '배를 타고 바다로 나가요';

// by: 'play' — 돈으로 사지 않고 놀아서 얻는 해금. 패드는 바닥에 뜨지 않고, 그 자리(pad)는 놀이기구가 설 곳이다.
// 단계 모듈(src/land.js)이 플레이어가 해냈을 때 game.unlock(id)로 준다. 값은 0이다.
export const UNLOCKS_LAND = [
  { id: 'seagate', step: S(1), name: '출항', desc: '바다 너머 친구를 만나러 배를 띄워요', sub: FIRST, cost: 50000, pad: [-8.9, -6.6], requires: ['coronation'], icon: 'boat' },
  { id: 'ridewhale', step: S(2), name: '고래 물기둥', desc: '첫 바다 친구를 사귀면 공원에 서요', cost: 0, by: 'play', pad: [-5.0, 21.0], requires: ['seagate'], icon: 'whale' },
  { id: 'rideocto', step: S(3), name: '문어 회전그네', desc: '둘째 바다 친구를 사귀면 공원에 서요', cost: 0, by: 'play', pad: [8.0, 21.0], requires: ['ridewhale'], icon: 'octo' },
  { id: 'rideribbon', step: S(4), name: '산갈치 하늘열차', desc: '셋째 바다 친구를 사귀면 공원에 서요', cost: 0, by: 'play', pad: [1.0, 32.0], requires: ['rideocto'], icon: 'ribbon' },
  { id: 'grandnight', step: S(5), name: '개장의 밤', desc: `${GAME_NAME} 문을 활짝 열어요 · 마지막 단계 끝!`, cost: 1000000, pad: [1.0, 24.0], requires: ['rideribbon'], icon: 'festival', needs: LAND_NEEDS },
];

// 한 마디에 하나뿐이라 마디 차례 그대로 권한다
export const RECOMMEND_LAND = UNLOCKS_LAND.map((u) => u.id);

// 바다마다의 말. go: 처음 나갈 때, again: 만난 뒤 다시 갈 때, wait: 사귄 친구가 부두에서 기다릴 때
export const SEAS = [
  { name: '햇살 바다', friend: '달님이', go: FIRST, again: '눈 뜬 섬을 다시 만나요', wait: '달님이가 부두에서 기다려요' },
  { name: '폭풍 바다', friend: '먹돌이', go: '폭풍 바다로 나가 봐요', again: '먹돌이와 또 놀아요', wait: '먹돌이가 부두에서 기다려요' },
  { name: '별 바다', friend: '은비', go: '별 바다로 나가 봐요', again: '은비를 또 만나요', wait: '은비가 부두에서 기다려요' },
];

// 매표소: 놀이기구가 한 바퀴(every분에 한 번쯤) 돌 때 캠프 분당 벌이의 share만큼을 번다
export const TICKET = { share: 0.1, every: 0.5 };

// 부두에 서면 화면 과녁이 여기까지 간다(배와 바다가 보이게)
export const LAND_VIEW = { pierX: -9, pierZ: -9.5 };

// padHint: 앞 단계를 다 지어 문 패드가 떴을 때 '4단계가 열렸어요!' 밑의 한 줄(방향은 화면 기준). first: 문을 산 뒤의 첫 줄,
// goalHint: '4단계 목표: 개장의 밤!' 밑의 한 줄
export const TEXT_LAND = {
  padHint: '캠프 왼쪽 위 바닷가의 출항 패드를 밟아요',
  goalHint: `바다 친구 ${LAND_NEEDS.friends}마리를 사귀면 열려요`,
  first: FIRST,
};

// 완성 카드(cards.js buildStageCards)
export const CARD_LAND = {
  delay: 4000,
  cls: 'land',
  title: `${GAME_NAME} 완성!`,
  kicker: '바다 친구들과 개장의 밤을 열었어요!',
  total: '개장의 밤까지 걸린 시간',
  prev: '대관식까지',
  split: '4단계 시간',
  // 마지막 카드는 friends를 '잡은 것' 줄(cards.js RUN_FEATS)에 보이고 칸에서는 뺀다
  rows: [
    { k: 'friends', label: '사귄 바다 친구', unit: '마리' },
    { k: 'orders', label: '채운 주문', unit: '번' },
    { k: 'royals', label: '왕실 만족', unit: '번' },
  ],
};
