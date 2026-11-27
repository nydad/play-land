// 배치, 경제, 해금 순서를 한곳에서 읽는다.
// 4~6단계 값은 src/config/stage4.js·stage5.js·stage6.js에 두고 여기서 합친다.
import { fbm2 } from './noise.js';
import { GAME_NAME } from './brand.js';
import { PARTY, ECON_PARTY, UNLOCKS_PARTY, RECOMMEND_PARTY, MASTERY_PARTY, TIERS_PARTY, CARD_PARTY, TEXT_PARTY, PARTY_READY, RETIRED_PARTY } from './config/stage4.js';
import { NATION, ECON_NATION, UNLOCKS_NATION, RECOMMEND_NATION, MASTERY_NATION, TIERS_NATION, CARD_NATION, TEXT_NATION, NATION_READY, RETIRED_NATION } from './config/stage5.js';
import { FEST, ECON_FEST, UNLOCKS_FEST, RECOMMEND_FEST, MASTERY_FEST, TIERS_FEST, CARD_FEST, TEXT_FEST, FEST_READY, RETIRED_FEST } from './config/stage6.js';
// 대왕 고래 값과 자리다. 고래는 3단계부터 다리에 놀러 온다(src/whale.js).
import { ECON_LADDER, ECON_WHALE } from './config/whale.js';
// 일꾼 일판·나눔 일꾼·승진·섞어 싣기·덮밥의 값(ECON.core)과 해금을 가져온다.
import { ECON_CORE, UNLOCKS_CORE6, RECOMMEND_CORE6 } from './config/core6.js';

export { PARTY, NATION, FEST };

export const DECK_Y = 0.5;

// 카메라: 남동쪽 위에서 북서쪽 바다를 내려다본다.
export const CAMERA = {
  yaw: (-20 * Math.PI) / 180,
  pitch: (45 * Math.PI) / 180,
  fov: 32,
  minWidth: 7.4,
  minHeight: 12.6,
  lead: 0.9, // 화면 위쪽(바다 쪽)으로 미리 보여 주는 거리
  eastFrom: 0.5, // 이보다 동쪽에 서면 손님 쪽으로 화면을 민다
  eastLead: 1.4,
  harpoonLead: 0.62, // 작살 발판에 서면 레일 시작점 쪽으로 이 비율만큼 화면을 당긴다
  tutLead: 0.6, // 첫 안내(작살 발판) 동안 발판 쪽으로 이 비율만큼 화면을 당긴다
  // zYard: 요리 마당을 열면 남쪽 끝(카운터·덮밥 솥)까지 화면이 내려간다
  // xMarket: 부두 시장을 열면 동쪽 끝(초밥 바 손님 줄)까지 화면이 간다
  // zHarbor: 항구를 열면 북쪽 끝(시장 북쪽 바다의 부두, 그 끝에 대는 수출선)까지 화면이 올라간다
  // xWest: 3단계 참치 왕국을 열면 서쪽 끝(섬의 궁전·손님 줄)까지 화면이 간다
  // 4~6단계 모듈은 cameraBounds(cb, b)로 그 터만큼 넓힌다(src/stages.js)
  bounds: { x0: -6.6, x1: 5.6, z0: -8.6, z1: 7.4, zLocked: 0.9, zYard: 11.9, xMarket: 27.6, zHarbor: -11.8, xWest: -33.2 },
  // 세로 화면(폰을 세로로 쥔 것): 더 넓게, 더 높이서 본다. 화면비 full 이하면 이 값 그대로, 1.0 이상이면 위 가로 값 그대로,
  // 그 사이는 화면비로 섞는다(game.js camView). 여기 없는 칸은 가로 값을 쓴다.
  portrait: {
    full: 0.62,
    minWidth: 9.6,
    pitch: (52 * Math.PI) / 180,
    lead: 0.9,
    // 넓게 보니 덜 당겨도 된다: 첫 안내 때 플레이어가 아래 조이스틱 쪽으로 내려가지 않게, 작살 발판에서 화면 끝에 붙지 않게,
    // 창구·판매대에서 손님 줄과 함께 그릴 입구·더미도 보이게
    tutLead: 0.4,
    harpoonLead: 0.45,
    eastLead: 0.7,
    // 멀리 본 땅이 위아래로 길어져 그림자 상자를 조금 넓히고 가운데를 플레이어 쪽으로 당긴다(보이는 캠프 땅 100% 덮음)
    sunAhead: 2.5,
    shadowScale: 1.15,
    // zYard는 마당 남쪽까지 보여 주면서 아래쪽이 빈 눈밭으로 차지 않게 잡는다.
    // zHarbor는 화면 위쪽이 빈 바다로 차지 않으면서 부두 끝 수출선이 보이게 잡는다.
    bounds: { x0: -6.6, x1: 5.6, z0: -8.6, z1: 7.4, zLocked: 0.9, zYard: 10.6, xMarket: 27.6, zHarbor: -11.2, xWest: -33.2 },
  },
  // 메뉴의 '화면 거리: 가까이'는 어느 방향으로 쥐든 카메라 거리를 이만큼 줄인다
  near: 0.8,
};

// 캠프 바닥(걸어 다닐 수 있는 곳). 확장하면 남쪽 마당이 붙고, 요리 마당을 열면 그 남쪽이 또 붙는다.
export const CAMP = {
  base: { x0: -10, x1: 4, z0: -8, z1: 3 },
  south: { x0: -10, x1: 4, z0: 3, z1: 10 },
  yard2: { x0: -10, x1: 4, z0: 10, z1: 14.5 },
  // 2단계: 바닷가 나무 부두(축제 때 서쪽 어귀만, 부두 시장을 사면 동쪽 끝까지)와 그 동쪽 시장 바닥.
  // 시장은 1번 판매대 손님 길(z -1.05) 북쪽에만 선다: 손님 길과 구경꾼 1~3번 자리는 그대로다
  wharf: { x0: 4, x1: 12, z0: -8, z1: -5.4 },
  market: { x0: 12, x1: 30, z0: -8, z1: -1.9 },
};
// 요리 마당 전까지 남쪽 울타리에 낮은 쪽문이 서 있다(그 너머가 열릴 자리라는 걸 미리 보여 준다)
export const YARD_GATE = { x0: -7.8, x1: -5.8, z: 10, h: 0.9 };

// ───────────── 2단계: 부두 시장 ─────────────
// 축제를 열면 본 캠프 동쪽 울타리의 북쪽 토막(gate: 작살 거치대 남쪽 ~ 1번 판매대 북쪽 끝)이 열리고, 그 앞에 부두 어귀(landing)가
// 깔린다. 생선 상자가 있던 자리는 비고, 어귀에 '부두 시장' 패드가 뜬다. 시장을 사면 부두가 동쪽 끝(시장)까지 이어진다
export const MARKET = {
  gate: { x: 4, z0: -7.5, z1: -5.35 },
  landing: { x0: 4, x1: 6.4, z0: -8, z1: -5.4 },
  // 초밥 바: 시장 동쪽 울타리(x 30)에 걸친 카운터. 손님은 동쪽에 세 줄로 서고, 손님 길은 줄 남쪽(1번 판매대 손님 길과 따로)
  sushi: {
    counter: { pos: [30, -5.2], len: 3.4 },
    queue: { start: [31.2, -5.2], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
    approachZ: -3.3,
    spawn: [50, -3.3],
    // 나가는 길은 관광 썰매가 서는 자리(z -1.85) 북쪽으로
    exit: [[32.0, -2.7], [50, -2.7]],
    cash: [27.4, -2.75],
    // 재료 칸(스테이크를 내려놓는 곳)과 서는 자리. 재료는 도마대 북쪽 끝 쟁반에 쌓인다
    in: { x0: 26.4, x1: 27.7, z0: -7.1, z1: -5.9 },
    inStand: [27.05, -6.5],
    // 도마대(길이 방향 z)와 도마 발판(장인을 쓰기 전에는 여기 서야 썬다)
    board: { pos: [28.3, -5.6], len: 2.0 },
    spot: { x: 27.2, z: -4.85, r: 0.75 },
  },
  // 해체쇼 무대: 부두 북쪽 물 위에 띄운 무대(대왕 참치가 이리로 끌려 나온다). 구경꾼 팁 돈다발은 부두 위에
  stage: { pos: [7.6, -9.75], cash: [7.6, -6.65] },
  // 관광 썰매가 서는 자리: 초밥 바 손님 길 남쪽 길가(1번 판매대 손님 길 z -1.05와 사이). 관광객은 썰매에서 내려 줄을 선다
  tour: { stop: [33.0, -1.85], from: [58, -1.85] },
  // 시장 입구 아치(부두 끝 x 12)와 생선 노점(남서쪽 구석, 서쪽 울타리에 붙인다).
  // 노점과 3번 레이저 사이를 1.45 띄운다. 3번 손질대 패드 남쪽 끝에서 사도 노점과 레이저 사이에 갇히지 않게 한다.
  arch: [12.15, -6.6],
  stall: [12.65, -3.55],
  // 시장을 열면 1번 판매대 손님이 이만큼 동쪽에서 나타나고 사라진다(시장 동쪽 끝에서 손님이 툭 튀어나오지 않게)
  tableASpawnX: 44,
};

// ───────────── 2단계: 항구(두 번째 지도 확장) ─────────────
// 일꾼 3호 마디 뒤에 시장 북쪽 가장자리에 '항구' 패드가 혼자 뜬다. 사면 시장 북쪽 바다 위로 나무 부두(quay)가 깔리고, 그 북쪽 끝에
// 수출선이 댄다. 사슬: 3번 더미 → 포장대 쟁반(스테이크) → 상자 → 선반 → 싣는 칸 → 수출선.
// 자리: 시장 북쪽은 바다라 손님 길(초밥 바 줄 x 31~, 관광 썰매 z -1.85, 1번 판매대 길 z -1.05)과 만나지 않고, 대왕 참치·작살 바다(x 2 언저리)와
// 해체쇼 무대(x 7.6)에서 멀다. 서쪽 끝은 얼음 덩어리(16.8, -11.8, 둘레 x 19.2까지)를 비켜 x 20.4. 부두는 시장 바닥(z -8)에 통째로 붙어서
// 시장에서 북쪽으로 그냥 걸어 올라간다(따로 좁은 다리를 두면 선반 → 싣는 칸 길이 그 다리로 돌아간다).
// 동선(사람): 3번 더미 북쪽 끝 → 쟁반 약 2, 쟁반 → 선반 약 3, 선반 → 싣는 칸 약 3. 일꾼 길: 일꾼 3호(3번 더미 동쪽 → 초밥 재료 칸)는
// 쟁반·선반·싣는 칸을 지나지 않고, 포장 일꾼(3번 더미 북쪽 → 쟁반 서쪽 끝)은 사람이 서는 쟁반 가운데·선반·싣는 칸을 지나지 않는다.
// 키 큰 것(크레인·등대·간판)은 부두 서·북·동쪽 끝에 둔다: 45°로 내려다보면 제 키만큼 북북동쪽 바닥을 가린다(부두 패드·칸을 가리지 않게)
export const HARBOR = {
  // 걸어 다니는 부두 바닥
  quay: { x0: 20.4, x1: 30.0, z0: -12.2, z1: -8.0 },
  packer: {
    // 본체 가운데(모델 root), 막는 자리(본체 + 남쪽 쟁반 + 동쪽 선반)
    pos: [22.25, -8.85],
    body: { x0: 21.0, x1: 23.55, z0: -9.75, z1: -8.0 },
    // 쟁반 칸(스테이크를 넣는 곳, 시장 바닥 쪽)과 사람이 서는 자리, 포장 일꾼이 서는 자리(쟁반 서쪽 끝)
    in: { x0: 20.7, x1: 22.9, z0: -7.85, z1: -6.75 },
    inStand: [22.2, -7.3],
    handStand: [21.15, -7.3],
    // 선반 칸(상자를 꺼내는 곳)과 서는 자리
    out: { x0: 23.6, x1: 24.8, z0: -9.75, z1: -8.25 },
    outStand: [24.25, -9.0],
  },
  // 싣는 칸(부두 북쪽 끝)과 서는 자리. 배는 그 북쪽에 댄다(배 가운데, 이물이 서쪽)
  load: { x0: 24.4, x1: 27.6, z0: -12.1, z1: -10.9 },
  loadStand: [26.0, -11.4],
  berth: [26.0, -13.75],
  // 배는 동쪽 먼바다에서 들어와 마지막 열 칸은 부두와 나란히 곧게 대고(arrive: 4점 베지어), 떠날 때는 이물이 서쪽인 채로 북쪽 먼바다로
  // 비켜난 뒤(departBack) 그 자리에서 북쪽으로 돌아 동쪽을 보고(departTurn) 동쪽 먼바다로 나간다(departEnd). 부두 곁에서 돌면 고물이
  // 부두를 쓸고 지나간다(배 길이 7.6: 돌 때 배 가운데가 부두 끝에서 4 넘게 떨어져야 한다)
  arrive: [[66, -17.8], [44, -17.8], [37, -13.75], [26, -13.75]],
  departBack: [25.5, -17.8],
  departTurn: [27.5, -18.3],
  departEnd: [66, -18.3],
  crane: [23.2, -11.2],
  cash: [28.6, -9.5],
  // 포장 일꾼이 3번 더미에서 서는 자리(더미 북쪽 가장자리: 일꾼 3호는 동쪽 가장자리에 선다)
  heapStand: [19.4, -5.0],
  // 간판(서쪽 끝)과 등대(북동쪽 모서리: 댄 배의 고물 모서리에서 0.3 넘게)
  sign: [20.75, -10.6],
  lighthouse: [29.5, -11.45],
  // 배경 참치 떼(shoal.js 북쪽 띠)가 항구를 크게 돌아가는 폭과 그 시작(x 13부터 21까지 차츰): 배가 도는 바다(z -20 언저리)보다 북쪽으로
  shoal: { from: 13, full: 21, shift: 11 },
};

// ───────────── 3단계: 참치 왕국(서쪽 섬) ─────────────
// 박람회 뒤 21차례 '참치 왕국'은 값이 있는 보통 패드다(시장 동쪽 끝, 박람회 패드 곁). 사면 캠프 서쪽 울타리(x -10)의 z -2.7~-0.5 토막이 열리고
// 서쪽 바다 위로 다리(bridge)가 섬 동쪽 끝까지 놓인다. 섬(ISLAND)은 그때 바다에서 솟는 눈 섬이고 그 위에 나무 마루(floor)를 깐다.
// 사슬: 정어리 그물(북쪽 해안) → 정어리 상자 → 가두리 먹이 칸(남쪽 부잔교 끝) → 가두리에서 참다랑어가 자란다 → 가두리 레일이
// 다 자란 참다랑어를 해체대 받침(rack)으로 → 해체대(발판 / 해체 장인) → 대뱃살 접시 → 대뱃살 카운터 → 귀족 손님.
// 손님은 궁전 문(북서쪽 구석)에서 나와 카운터 서쪽에 세 줄로 서고(Shop dir [-1, 0]), 다 사면 줄 북쪽 길로 궁전에 돌아간다.
// 키 큰 것(궁전)은 북서쪽 구석에 둔다: 45°로 내려다보면 제 키만큼 북북서쪽 바닥을 가린다(그쪽은 바다다)
export const KINGDOM = {
  // 섬 위 나무 마루(걸을 곳). 해안(ISLAND)에서 1.5 넘게 안쪽
  floor: { x0: -38, x1: -24, z0: -8, z1: 5 },
  // 다리: 캠프 서쪽 울타리 → 섬 마루 동쪽 끝(마루에 0.2 겹친다). 그 위로 배경 참치 떼 서쪽 띠가 지나간다
  bridge: { x0: -24.2, x1: -10, z0: -2.7, z1: -0.5 },
  // 캠프 서쪽 울타리(x -10)에서 걷어 낼 토막(z). 그 자리 소품(통 둘·생선 상자)은 왕국을 열 때 치운다(decor 'w')
  gap: [-2.95, -0.25],
  // 궁전 터(북서쪽 구석)와 문(남쪽 가운데). 왕국을 열면 성문(작은 얼음 문)이, 얼음 궁전을 사면 큰 궁전이 선다
  palace: { x0: -38, x1: -34.2, z0: -8, z1: -3.6, door: [-36.1, -3.1] },
  // 정어리 그물: 북쪽 해안 기계(테는 북쪽 바다로), 발판, 정어리 상자(줍는 칸은 상자 남쪽)
  sardine: {
    machine: [-28.6, -7.25],
    out: [0, -1],
    reach: [4.0, 5.0],
    button: [-28.6, -5.45],
    box: [-25.6, -6.9],
    boxZone: { x0: -26.6, x1: -24.6, z0: -6.3, z1: -5.2 },
    boxStand: [-25.6, -5.75],
  },
  // 대뱃살 카운터(길이 방향 z, 손님은 서쪽에 세 줄), 해체대(카운터 동쪽, 길이 방향 z), 해체 발판(해체대 동쪽)
  counter: { pos: [-32.2, 2.2], len: 3.4 },
  queue: { start: [-33.4, 2.2], gap: 0.95, dir: [-1, 0], lanes: 3, laneGap: 0.92 },
  approachZ: 0.3,
  spawn: [-36.1, -3.1],
  exit: [[-34.0, -0.35], [-36.1, -3.1]],
  block: { pos: [-30.4, 2.2], len: 2.0 },
  spot: { x: -29.0, z: 2.2, r: 0.75 },
  // 받침: 레일이 다 자란 참다랑어를 걸어 두는 자리(해체대 남쪽 끝). 가두리마다 자기 갈고리 자리
  rack: [[-30.75, 3.85], [-30.05, 3.85]],
  // 대뱃살 바 돈다발(카운터 북동쪽, 광장 쪽)
  cash: [-30.0, -1.25],
  // 가두리 둘: 남쪽 바다. 부잔교(마루 남쪽 끝 → 가두리 북쪽 테)와 그 끝의 먹이 칸·서는 자리
  // via: 먹이 일꾼이 정어리 상자에서 그 먹이 칸으로 갈 때 거쳐 가는 자리(해체 발판·받침 기둥을 비킨다. 돌아올 때는 거꾸로)
  pens: [
    { pos: [-30.6, 8.7], jetty: { x0: -31.35, x1: -29.85, z0: 4.85, z1: 7.4 }, feed: { x0: -31.3, x1: -29.9, z0: 5.9, z1: 6.75 }, stand: [-30.6, 6.3], via: [[-28.2, 4.45], [-30.6, 4.6]] },
    { pos: [-26.4, 8.7], jetty: { x0: -27.15, x1: -25.65, z0: 4.85, z1: 7.4 }, feed: { x0: -27.1, x1: -25.7, z0: 5.9, z1: 6.75 }, stand: [-26.4, 6.3], via: [[-26.4, 4.6]] },
  ],
  penR: 1.5,
  // 왕실 행차: 썰매가 궁전 문에서 나와 서는 자리(카운터 북쪽, 손님 나가는 길 동쪽)
  royalStop: [-32.6, -1.6],
  // 임금님 발판: 행차가 오는 동안·기다리는 동안만 보이는 발판(썰매 남쪽 앞, 썰매와 카운터 북쪽 끝 사이). 여기 서 있어야 대뱃살이 왕에게 간다.
  // 썰매 북쪽은 45° 화면에서 썰매 지붕(높이 2.5)에 가려서 남쪽에 둔다. 손님 나가는 길(x -34 서쪽)·대뱃살 바 돈다발·궁전 터와 떨어져 있다
  royalServe: { x: -32.55, z: -0.45, r: 0.75 },
  // 총애가 오르면 왕의 자리부터 궁전 앞과 다리까지 한 줄씩 꾸민다.
  favorDecor: [
    { crowns: [[-34.05, -3.25], [-30.9, -2.55]] },
    { lanterns: [[[-36.9, -3.45], [-33.5, -3.45]]] },
    { flags: [[[-23.65, -2.8], [-23.65, -0.4]]] },
    { flags: [[[-37.5, -3.1], [-37.5, 1.75]]] },
    { lanterns: [[[-22.8, -2.62], [-16.7, -2.62]]] },
    { crowns: [[-37.35, 2.9], [-33.65, 4.55], [-24.7, 3.7]] },
    { flags: [[[-33.65, -7.4], [-29.75, -7.4]], [[-27.0, 4.75], [-24.7, 4.75]]] },
    { lanterns: [[[-16.7, -0.58], [-10.5, -0.58]]], flags: [[[-10.55, -2.6], [-10.55, -0.6]]] },
  ],
};

// 요리 마당: 그릴(요리사) → 구이 → 식당 창구(손님), 구이 → 덮밥 솥(밥 위에 올린다) → 덮밥 → 미식가.
// 들고 가는 길(그릴 출구 → 창구, 그릴 출구 → 솥 받침, 솥 출구 → 창구)이 다른 칸을 밟지 않게 자리를 잡는다.
export const KITCHEN = {
  grill: {
    body: { x0: -3.6, x1: -1.6, z0: 10.25, z1: 11.75 }, h: 1.2, cookAt: [-2.6, 10.55],
    in: { x0: -1.3, x1: -0.2, z0: 10.35, z1: 11.85 }, inStand: [-0.75, 11.1],
    out: { x0: -3.6, x1: -1.6, z0: 11.95, z1: 12.75 }, outStand: [-2.6, 12.35],
    spot: { x: -2.6, z: 9.8, r: 0.5 },
  },
  pot: {
    body: { x: -6.7, z: 11.2, r: 0.8 }, plank: { x0: -7.3, x1: -6.1, z0: 12.0, z1: 12.5 },
    in: { x0: -5.6, x1: -4.6, z0: 10.5, z1: 11.9 }, inStand: [-5.1, 11.2],
    out: { x0: -7.5, x1: -5.7, z0: 13.05, z1: 13.95 }, outStand: [-6.6, 13.5],
  },
  counter: {
    id: 'D', pos: [4.0, 12.3], len: 3.0, drop: { x0: 1.9, x1: 3.3, z0: 10.75, z1: 13.85 },
    stand: [2.6, 12.3], guiStand: [2.6, 11.6], jeonStand: [2.6, 13.3], cashTable: 1,
    queue: { start: [5.15, 12.3], gap: 0.95, dir: [1, 0] }, approachZ: 13.75, spawn: [22, 13.75],
    exit: [[6.0, 10.0], [31, 10.0]], menuBoard: [4.35, 10.45],
  },
  cookWalk: [[-4.6, 9.9], [-2.6, 9.9]],
  cookSpeed: 3.0,
  serverVia: [[-8.4, 13.2]],
  // 덮밥 일꾼이 할 일이 없을 때 서 있는 자리다. 그릴 출구와 솥 사이에서 어느 칸도 밟지 않으며, 패드에서 처음 들어올 때도 여기를 거친다.
  bowlRest: [-4.4, 12.9],
};

// 주문 썰매: 동쪽 울타리 밖 길로 와서 선다. 싣는 칸은 1번 더미 → 2번 판매대 길을 비켜 x 2.3부터.
// 첫 해금 바로 뒤에 살 수 있어서 칸이 본 캠프 안(남쪽 울타리 z 3 앞)에 들어온다
export const ORDER_STATION = {
  zone: { x0: 2.3, x1: 3.3, z0: 0.95, z1: 2.55 }, stand: [2.8, 1.75],
  bed: [6.1, 1.75], laneZ: 1.75, laneFrom: 26, porters: [[7.7, 1.5], [7.7, 2.0]],
};

// 손질 라인: (얼음 통) → 레일 → 레이저 링 → 스테이크 더미. 로봇팔과 그물 윈치가 참치를 댄다.
// A는 북쪽 해안, B는 확장한 남쪽 마당의 서쪽 해안.
export const LINES = [
  {
    id: 'A',
    rail: { start: [-3.5, -7.6], end: [-3.5, -3.3], height: 5.0 },
    heap: [-0.9, -2.4],
    arm: { pos: [-0.8, -7.4], out: Math.PI },
    // 얼음 통은 윈치 옆 해안 쪽에 붙인다. 통 남쪽과 레이저 북쪽 기둥 사이를 1.44 띄워 그물 발판에서 1번 더미로 가는 길을 비운다.
    net: { machine: [-6.2, -6.95], button: [-6.2, -5.15], tub: [-3.35, -6.7], out: [0, -1], reach: [5.6, 6.6], cam: 1.6 },
  },
  {
    id: 'B',
    // 레일 끝(레이저)은 얼음 통에서 1.4칸 넘게 띄운다: 통 ↔ 레이저 사이가 남쪽 마당 서쪽을 남북으로 잇는 길이다
    // (덮밥 솥·그물 2호 발판 ↔ 북쪽, 2단계 시장 ↔ 솥)
    rail: { start: [-8.7, 6.5], end: [-4.45, 6.5], height: 5.0 },
    heap: [-2.0, 7.3],
    arm: { pos: [-9.25, 9.0], out: -Math.PI / 2 },
    net: { machine: [-9.25, 4.1], button: [-7.5, 4.1], tub: [-7.9, 5.4], out: [-1, 0], reach: [3.9, 4.4], cam: 3.1 },
  },
  {
    id: 'C',
    // 2단계 시장의 3번 손질대: 1번 라인처럼 해안에서 남쪽으로 내려오는 레일. 그물·작살은 없고 로봇팔 3호만 참치를 댄다
    rail: { start: [15.6, -7.7], end: [15.6, -4.6], height: 5.0 },
    heap: [18.6, -3.5],
    arm: { pos: [13.2, -7.45], out: Math.PI },
  },
];

export const HARPOONS = {
  main: { pos: [1.7, -6.85], out: [0, -1], line: 'A' },
};

// 판매대: 동쪽 울타리에 걸쳐 놓고, 손님은 캠프 밖 동쪽에 서서 서쪽(캠프)을 본다.
// 손님은 세 줄로 선다(lanes): 한 줄로 길게 서면 폰 세로 화면에는 앞의 셋만 들어온다. 줄 남쪽으로 오는 길(approachZ)과
// 나가는 길(exit)이 나란히 있다: 오는 길은 가장 남쪽 줄(가운데 + laneGap)에서 한 걸음 넘게 띄운다
export const TABLES = [
  {
    id: 'A',
    pos: [4.0, -3.0],
    axis: 'z',
    drop: { x0: 1.9, x1: 3.3, z0: -4.7, z1: -1.3 },
    stand: [2.6, -3.0],
    cash: [2.55, -0.15],
    queue: { start: [5.15, -3.0], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
    approachZ: -1.05,
    spawn: [30, -1.05],
    exit: [[6.0, 0.4], [30, 0.4]],
  },
  {
    id: 'B',
    pos: [4.0, 6.6],
    axis: 'z',
    drop: { x0: 1.9, x1: 3.3, z0: 4.9, z1: 8.3 },
    stand: [2.6, 6.6],
    cash: [2.55, 9.2],
    queue: { start: [5.15, 6.6], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
    approachZ: 8.55,
    spawn: [31, 8.55],
    exit: [[6.0, 10.0], [31, 10.0]],
  },
];

export const LAYOUT = {
  playerStart: [0.4, 0.1],
};

// 땅은 캠프보다 넉넉히: 해안선이 구불거려도 캠프 바닥이 물에 잠기지 않게
const LANDS = [{ x0: -10.9, x1: 90, z0: -8.75, z1: 90 }];
const COAST_WARP = 0.45;
// 서쪽 바다의 섬(3단계 참치 왕국). 둥근 사각형(모서리 반지름 round), 해안은 fbm으로 구불구불(±0.45).
// 섬은 왕국을 열 때 바다에서 솟는다(setIsland, world.raiseIsland). 그 전의 지도(땅·잡히는 참치 구역·얼음 덩어리)는 바꾸지 않는다.
// 같은 씨앗의 1~3단계 판이 그대로이게 잡히는 참치 자리와 난수 차례를 지킨다.
export const ISLAND = { x0: -40, x1: -22.3, z0: -10, z1: 7, round: 3 };
// 자리 지킴 섬(먼 남서쪽 구석의 점). 섬을 올린 뒤에도 그대로 둔다(그 자리 땅을 다시 굽지 않게)
const ISLET = { x: -60, z: -60, r: 0.1 };
// 섬이 솟았나(왕국을 연 판)
let islandUp = false;

// 바다에 뜬 얼음 덩어리 [x, z, 크기]: 물고기는 이 둘레를 돌아서 간다.
// 넷째는 3단계 다리 길 위라 섬이 솟을 때 북쪽으로 떠밀려 간다(ISLAND_SHIFT)
export const ICEBERGS = [
  [-13.6, -13.4, 0.8],
  [7.4, -14.4, 0.9],
  [16.8, -11.8, 0.85],
  [-16.2, -1.6, 0.8],
  [-15.4, 8.4, 0.7],
];

// 잡을 수 있는 참치가 헤엄치는 곳. 서쪽 구역은 섬이 솟으면 섬(x -22.3까지)을 비켜 x -21.5부터(ISLAND_SHIFT)
export const FISH_ZONES = [
  { x0: -26, x1: 18, z0: -27, z1: -11 },
  { x0: -28, x1: -13.2, z0: -11, z1: 14 },
];

// 섬이 솟으면 바뀌는 자리(섬 전 → 섬 뒤): 넷째 얼음 덩어리, 잡히는 참치의 서쪽 구역 서쪽 끝, 바다 끝에서 들어오는 서쪽 자리(fish.js)
export const ISLAND_SHIFT = { berg: 3, bergFrom: [-16.2, -1.6], bergTo: [-17.0, -6.2], zone: 1, zoneX0: [-28, -21.5], edgeX: [-27, -21] };

// 섬을 올리거나(on) 내린다(검사가 되돌릴 때). 다른 파일이 ICEBERGS·FISH_ZONES를 들고 있어 그 자리에서 값만 바꾼다
export function setIsland(on) {
  islandUp = !!on;
  const S = ISLAND_SHIFT;
  const [bx, bz] = islandUp ? S.bergTo : S.bergFrom;
  ICEBERGS[S.berg][0] = bx;
  ICEBERGS[S.berg][1] = bz;
  FISH_ZONES[S.zone].x0 = S.zoneX0[islandUp ? 1 : 0];
}

export function islandOn() {
  return islandUp;
}

export const ECON = {
  steakPrice: 10,
  goldMult: 3,
  goldChance: 0.05,
  premiumMult: 1.5,
  steaksPerTuna: 6,
  playerSpeed: 5.4,
  bootsMult: 1.28,
  carry: 6,
  carryBag: 10,
  carryBag2: 16,
  carryBag3: 24,
  helperCarry: 6,
  helperSpeed: 3.8,
  cutInterval: 0.42,
  laserMult: 2,
  hoistCapacity: 4,
  craneRest: 1.3,
  turboMult: 1.7,
  netCatch: 6,
  tubCap: 12,
  heapCap: 108,
  tableCap: 30,
  cashCap: 240,
  customer: { interval: [1.7, 2.6], want: [1, 4] },
  customerFlags: { interval: [1.1, 1.8], want: [2, 5] },
  // 입소문: 홍보 깃발 전까지는 해금할 때마다 손님이 조금씩 더 자주 온다(최대 rumorMaxUnlocks번까지)
  rumorPerUnlock: 0.035,
  rumorMaxUnlocks: 8,
  // 판매대 하나에 기다리는 손님(세 줄 × 세 명)
  maxQueue: 9,
  fishCount: 11,
  // ───── 요리 마당 · 주문 · 금빛 물결 ─────
  // 구이: 스테이크 2장. 재료 중 하나라도 황금이면 황금 구이(값 두 배)
  gui: { price: 45, steaks: 2, goldMult: 2 },
  // 덮밥은 구이 gui판을 솥의 밥 위에 올려 만든다. 내부 이름 jeon은 저장·통계 열쇠로 쓴다.
  // 미식가와 주문이 덮밥을 찾는다. 창구에 미식가 몫보다 덮밥이 많으면 보통 손님도 한 그릇 더 살 수 있다(kitchen.js).
  // price는 미식가 한 명이 주는 총액을 맞추는 바탕값이다.
  // 미식가는 덮밥 값에 팁을 얹어 준다(팁에는 황금 레이저 배율이 붙지 않는다)
  jeon: { price: 140, gui: 1, goldMult: 1.5, gourmetTip: 120 },
  // 꼬치(꼬치 화로를 놓은 판매대): 스테이크 한 장이 꼬치 한 접시가 된다. 판매대가 손님 앞에서 바로 굽는다.
  // sauce: 2단계 '양념 꼬치'를 사면 두 판매대 꼬치 값에 곱한다
  skewer: { price: 20, goldMult: 3, sauce: 1.5 },
  // 2단계 '쌍집게 로봇팔': 로봇팔 셋이 이만큼 빨라진다(기계 터보와 곱한다)
  twinMult: 1.5,
  // 대왕 참치(giant.js): 로봇팔을 산 뒤 firstDelay초에 처음, 그 뒤 every초마다. warn초 동안 다가와 dur초 맴돈다.
  // 작살로 hits번(작살 강화면 hits2번) 맞히면 끌려 나와 스테이크 steaks장(goldEvery장마다 황금)으로 해체된다
  // everyStage: 해체쇼 무대를 산 뒤(2단계)의 간격. 박람회 조건에 해체쇼가 있어 너무 오래 기다리지 않게
  giant: { firstDelay: 70, every: [140, 200], everyStage: [95, 140], warn: 5, dur: 30, radius: 1.7, speed: 2.4, hits: 3, hits2: 2, steaks: 24, goldEvery: 3, resumeIn: 45, resumeClamp: [10, 240] },
  // ── 2단계 ──
  // 초밥: 스테이크 한 장이 초밥 한 접시. 직접 썰면 selfTime, 장인은 chefTime. 재료 쟁반 inCap, 카운터 진열 counterCap.
  // 재료 쟁반은 화물 썰매 한 짐을 한 번에 받는다. workerCarry는 일꾼 3호가 한 번에 드는 장수다.
  // 3번 줄은 그물과 작살이 없어 재료를 대는 손이 많이 간다. 초밥 값과 장인 속도로 그 손일의 벌이를 맞춘다.
  sushi: { price: 80, goldMult: 2, inCap: 24, counterCap: 24, selfTime: 1.0, chefTime: 0.55, maxQueue: 9, customer: { interval: [1.2, 1.9], want: [1, 3] }, emptyWarn: 3, emptyWarnChef: 2.5, fullWarn: 2, workerCarry: 12 },
  // 관광 썰매: 사고 first초 뒤 처음, 그 뒤 every초마다. drive초 동안 들어오고, dur초 동안 관광객이 몰려온다(그동안 손님 간격·살 개수).
  tour: { first: 40, every: [150, 210], drive: 3.2, dur: 40, customer: { interval: [0.4, 0.65], want: [2, 4] }, resumeIn: 60, resumeClamp: [15, 260] },
  // ───── 덮밥 일꾼 · 회전 초밥 · 멀리서 놓친 손님 ─────
  // 덮밥 일꾼(bowl)은 그릴 출구에서 솥 받침으로 구이를, 솥 출구에서 창구로 덮밥을 나른다. 걸음은 서빙 일꾼과 같고 품은 ECON.core.don.bowlCarry다.
  bowl: { carry: ECON_CORE.don.bowlCarry, speed: 3.0 },
  // 회전 초밥(belt): 장인은 chefTime초에 한 접시를 썬다. 카운터는 counterCap접시까지 받고 늘어난 몫은 서쪽 띠를 타고 돈다.
  // 보통 초밥 손님 간격은 customerMult배가 된다(관광객 간격은 그대로다). speed는 띠가 도는 빠르기다.
  belt: { chefTime: 0.3, counterCap: 40, customerMult: 0.6, speed: 0.35 },
  // 미식가가 덮밥을 못 받고 돌아가거나 주문 썰매가 시간이 다 돼 떠날 때, 플레이어가 그 자리(식당 창구·주문 칸)에서 이보다 멀면
  // 실패음과 진동을 내지 않는다(말풍선과 통계는 그대로). 시장처럼 멀리서 일할 때 마당 손님의 실패음이 울리지 않게 한다.
  missQuiet: 15,
  // 해체쇼: 대왕 참치 한 마리에 기본 팁과 부두·시장 구경꾼 한 명당 팁을 받는다. 스테이크는 1번 더미로 간다.
  show: { base: 1500, perHead: 50 },
  // 강철 작살: 작살질이 이만큼 빨라지고, 작살로 잡은 보통 참치가 이 확률로 황금이 된다(대왕 참치는 hits2번)
  harpoon2: { speed: 1.6, goldChance: 0.2 },
  // ── 2단계 항구 ──
  // 포장대: 쟁반에 스테이크 inCap장(어느 더미 것이든, 황금 그대로). time초에 pack장을 상자 하나로(goldMin장 이상 황금이면 황금 상자).
  // 선반에 outCap개까지. 막힌 곳 말풍선: 쟁반이 모자란 채 emptyWarn초, 선반이 꽉 찬 채 fullWarn초
  packer: { inCap: 24, pack: 6, time: 2.5, goldMin: 3, outCap: 8, emptyWarn: 4, fullWarn: 2 },
  // 수출선: 사고 first초 뒤 처음 온다. arrive초 동안 들어와 대고 stay초까지 기다린다(almost초 남으면 서두르라고 깜빡인다).
  // 상자를 처음 wants[0]개, 그다음 wants[1]개, 그 뒤로는 끝 값만큼 산다. 한 상자 perCrate(황금 상자 goldMult배, 황금 레이저 premiumMult배),
  // 가득 실으면 fullMult배. 가득 차면 바로 떠나고(depart초), 시간이 다 되면 실은 것만 제값에 받고 떠난다(놓친 배). 떠난 뒤 every초 뒤에 다음 배.
  // 불러온 판: 대 있던 배는 남은 시간·실은 상자째로 다시 선다. 오던 배·떠나던 배는 남은 시간 그대로(resumeClamp로 자른다).
  // 첫 배는 포장대가 있고 상자가 하나라도(선반이나 손에) 생겨야 들어온다. 포장대가 선 뒤 상자 없이 firstWait초를 기다렸으면 그래도 온다
  // 배가 가득 실려 떠나는 판에서는 배가 오는 간격 every가 수출 횟수를 정한다.
  ship: { first: 3, firstWait: 60, arrive: 7, depart: 9, stay: 75, almost: 15, wants: [6, 8, 10], perCrate: 1800, goldMult: 2, fullMult: 1.5, every: [26, 42], resumeIn: 30, resumeClamp: [5, 200] },
  // 항구 크레인은 선반에서 상자 batch개를 한꺼번에 매달아 팔을 덜 휘두른다.
  // 한 바퀴에 cycle × batch초가 걸리므로 상자 한 개를 싣는 빠르기는 cycle로 정한다.
  crane: { cycle: 0.6, batch: 2 },
  // 참치 박람회(2단계 끝)를 열 조건. ships: 가득 실어 보낸 수출선. mastery: 강화 패드 셋의 단계를 합친 수(어느 요리를 키울지는 고르기 나름: MASTERY)
  expoNeeds: { sushi: 150, shows: 2, ships: 3, mastery: 6 },
  // ── 3단계 참치 왕국 ──
  // 정어리 그물: 한 번 던져 catch마리(상자 boxCap마리까지). 기계 빠르기는 1단계 그물 윈치와 같은 자세(던지기·뜨기·끌기·쏟기)
  // 가두리: 먹이 칸 feedCap마리, eat초에 한 마리씩 먹는다. perFish마리를 먹으면 참다랑어 한 마리가 grow초에 자란다(한 번에 하나씩).
  //   다 자란 것은 ripeMax마리까지 가두리에서 기다린다. 레일 갈고리가 railTime초에 받침으로 나른다(받침은 가두리마다 하나)
  // 해체대: 참다랑어 한 마리가 대뱃살 plates접시. 발판에 서면 selfTime초, 해체 장인은 cutterTime초에 한 접시. 카운터는 counterCap접시
  // 대뱃살: 한 접시 price(황금 참다랑어는 goldMult배). 귀족 손님 간격·접시 수(customer), 얼음 궁전을 사면 간격이 palaceMult배
  // 왕실 행차: 사고 first초 뒤 처음, 그 뒤 every초마다(대관식 조건의 왕실 만족이 남은 동안은 everyPre초마다: 끝에 행차 시계만 기다리지 않게).
  //   drive초에 궁전에서 나와 서고, stay초 안에 wants접시(차례로, 끝 값 되풀이)를 받으면 '왕실 만족'(접시값 payMult배 + tip).
  //   접시는 플레이어가 임금님 발판(KINGDOM.royalServe)에 서 있을 때만 왕에게 간다(장인 전에는 해체 발판에서 직접 썰어도 된다).
  //   그동안 귀족 손님이 rush로 몰려온다. 시간이 다 되면 받은 것만 제값에 내고 돌아간다
  // 먹이 일꾼은 정어리 상자에서 먹이 칸이 더 빈 가두리로 carry마리씩 나른다(한 짐의 2/3 이상 비었을 때만 간다).
  // 분당 77마리까지 날라 보통 가두리 둘이 먹는 분당 60마리를 댈 수 있다.
  // 정어리 배를 사면 발판을 밟을 때와 같은 빠르기로 그물이 저절로 돈다.
  // 황금 그물(큰 그물 둘): 한 번에 catch마리, 황금 확률 goldMult배, 금빛 물결 동안에는 발판 없이 혼자 던진다(net.js).
  // 플라즈마 레이저: 레이저 셋이 laserMult배 빨리 썬다
  // 쾌속 썰매(id dogsled): 32개 든다(carryBag4), 플레이어가 dogSpeed배 빨리 달린다(털장화와 곱한다).
  // 황금 가두리: 가두리가 growMult배 빨리 자라고 goldChance가 황금 참다랑어
  // 왕실 등급(supply): 1·2단계 설비가 왕실 등급으로 올라가면 그 설비 물건 값에 곱한다(강화·황금·양념·황금 레이저와 곱한다).
  //   stand 두 판매대(스테이크·꼬치), diner 식당 창구(구이·덮밥·미식가 팁), sushi 초밥 바, port 수출선(상자 값).
  //   그 설비의 돈다발은 그때부터 바닥에 쌓이지 않고 지갑으로 바로 들어간다(cash.js setAuto)
  kingdom: {
    catch: 8,
    boxCap: 32,
    feedCap: 12,
    eat: 0.5,
    perFish: 6,
    grow: 12,
    ripeMax: 2,
    railTime: 2.6,
    plates: 10,
    selfTime: 0.6,
    cutterTime: 0.35,
    counterCap: 30,
    // 대뱃살을 만드는 데 손이 많이 가는 만큼 접시 값을 잡는다.
    price: 480,
    goldMult: 2,
    customer: { interval: [1.6, 2.4], want: [2, 4] },
    maxQueue: 9,
    palaceMult: 0.7,
    // 총애의 상한(장식 세트 수까지)과 레벨당 행차 보상 배율.
    royalFavor: { cap: 8, payStep: 0.15 },
    // 4~6단계 행차의 상차림과 최소 만족 보상.
    royalMenus: {
      4: { dishes: { moduum: 6, kimbap: 6 }, base: 450000 },
      5: { dishes: { whalesteak: 6, canbox: 6 }, base: 750000 },
      6: { dishes: { otoro: 6, canbox: 6, whalesteak: 6 }, base: 2000000 },
    },
    // 4~6단계 간격은 everyParty(놓치면 everyLate), 막힌 행차는 retry초마다 다시 확인한다.
    royal: { first: 20, every: [100, 130], everyPre: [60, 80], everyParty: [150, 200], everyLate: [160, 210], retry: 5, drive: 4, stay: 75, almost: 15, wants: [12, 16, 20], payMult: 2, tip: 20000, rush: { interval: [0.6, 0.9], want: [2, 4] }, resumeIn: 30, resumeClamp: [5, 200] },
    feeder: { carry: 12, speed: 4.2 },
    goldnet: { catch: 8, goldMult: 2.5, cap: 0.6 },
    laserMult: 1.5,
    carryBag4: 32,
    dogSpeed: 1.15,
    // 다리 얼음길: 왕국을 열면 다리 가운데에 얼음 썰매길이 깔리고, 그 위에서는 이만큼 빨리 달린다(털장화·쾌속 썰매와 곱한다).
    // 돈다발·왕실 등급·행사 때문에 다리를 오갈 때 걸리는 시간을 줄인다.
    bridgeSpeed: 1.6,
    goldpen: { growMult: 1.5, goldChance: 0.25 },
    supply: { stand: 3, diner: 3, sushi: 3, port: 2 },
    emptyWarn: 3,
    fullWarn: 2,
  },
  // 대관식(3단계 끝)을 열 조건. otoro: 판 대뱃살 접시, royals: 왕실 만족(다 받은 행차), mastery: 강화 패드 넷의 단계 합
  coronationNeeds: { otoro: 300, royals: 3, mastery: 12 },
  // 양념 비법은 구이·덮밥에 recipeMult를 곱한다. 요리 매출은 손으로 대는 스테이크 수에 묶인다.
  recipeMult: 1.5,
  grill: { cookTime: 1.2, selfTime: 1.4, inCap: 24, outCap: 16, emptyWarn: 3, fullWarn: 2 },
  // 덮밥 솥: simmer초에 한 그릇. inCap 구이 받침(판 둘 × 셋), outCap 남쪽 선반. share: 서빙 일꾼이 솥 몫으로 그릴 출구에 남기는 구이.
  // 솥의 시간과 받침·선반·창구의 바탕 칸은 ECON.core.don에서 읽는다. 강화 단계마다 늘어나는 몫은 kitchen.js가 정한다.
  pot: { simmer: ECON_CORE.don.simmer, inCap: ECON_CORE.don.tray, outCap: ECON_CORE.don.shelf, blub: 0.4, share: 3 },
  counter: { guiCap: 24, jeonCap: ECON_CORE.don.counter, emptyWarn: 4 },
  diner: { interval: [1.6, 2.4], want: [1, 3], maxQueue: 7, scan: 3, gourmetChance: 0.2, gourmetChanceFest: 0.3, gourmetMax: 2, patience: 30 },
  server: { carry: 3, speed: 3.0 },
  orders: {
    firstDelay: 6, first: { steak: 8, time: 60 }, gap: [55, 90], arrive: 3.5, depart: 3.5,
    // 판매대가 하나뿐인 동안, 다 채운 주문 뒤에 다음 썰매가 오기까지(orders.js finish)
    gapSingle: [14, 24],
    mult: 1.8, fastMult: 1.25, fastShare: 0.4,
    baseTime: 30, perSteak: 2.0, perGui: 8, perJeon: 20,
    // early: 캠프 확장 전(판매대 하나, 라인 하나)에는 작은 주문만 온다
    steaks: { early: [8, 10, 12], base: [18, 24, 30], worker2: [24, 30, 36], netB: [30, 36, 42] }, festScale: 1.25,
    gui: { yard: [[0, 0.5], [4, 0.5]], netB: [[0, 0.25], [4, 0.5], [6, 0.25]], festBonus: 2 },
    jeonChance: 0.3, jeonChanceFest: 0.4, billMax: 100, billsMax: 24,
    // 불러온 판: 주문 중이었으면 이만큼 뒤에 새 썰매가 온다(실은 몫은 저장할 때 돈으로 바꿔 둔다)
    resumeIn: 20, resumeClamp: [5, 120],
  },
  // 금빛 물결 동안 그물이 잡는 참치의 황금 확률에 goldChance를 쓴다(game.goldChanceNet).
  tide: { firstDelay: 40, every: [150, 210], warn: 10, dur: 28, goldChance: 0.35, resumeClamp: [10, 240] },
  turboLaser: 1.4,
  // 패드는 밟고 이만큼 서 있어야 돈을 받기 시작한다(바닥에 패드가 많아도 지나가는 걸음이 돈을 쓰지 않게)
  padDwell: 0.45,
  festNeeds: { gourmets: 6, orders: 3 },
  rateWindow: 60,
  // 4단계부터 일반 판매는 요리의 첫 단계와 지금 단계 사이만큼 값을 낮춘다.
  fade: [1, 1, 0.5, 0.35],
  dishHome: { steak: 1, skewer: 1, gui: 1, jeon: 1, sushi: 2, crate: 2, otoro: 3, kimbap: 4, moduum: 4, canbox: 5, whalesteak: 5, roast: 6 },
  // 사건 보상은 분당 매출로 올리되 바탕값의 이 배를 넘지 않는다.
  rewardCap: 4,
};
// 4·5·6단계 값(조각 파일)
ECON.party = ECON_PARTY;
ECON.nation = ECON_NATION;
ECON.fest = ECON_FEST;
ECON.whale = ECON_WHALE;
ECON.ladder = ECON_LADDER;
ECON.core = ECON_CORE;
// 없앤 4~6단계 해금 id → 값(game.restore가 옛 저장에서 산 몫·나눠 낸 몫을 돌려준다)
ECON.retired = { ...RETIRED_PARTY, ...RETIRED_NATION, ...RETIRED_FEST };

// ───────────── 설비 등급(확장용 표) ─────────────
// 단계가 오를 때마다 1·2단계 설비(stand 두 판매대 · diner 식당 창구 · sushi 초밥 바 · port 수출선)가 등급을 받는다. 한 줄이 한 등급이다.
//   ids: 그 등급을 주는 해금 · mult: 그 설비 물건 값 배율(앞 등급·강화·황금과 곱한다). game.tierMult(설비)가 가진 등급을 다 곱한다.
// 3단계는 왕실(임금님의 단골 가게), 4단계는 파티(party), 5단계는 나라(nation), 6단계는 페스티벌(fest) 등급이다.
// 한 줄에 없는 설비(파티 등급의 port)는 그 등급을 받지 않는다.
// want(있으면): 그 등급을 받은 설비의 손님이 한 번에 더 사는 수(4단계 파티 등급 '곱빼기'). game.tierWant(설비)가 더한다
export const TIERS = [{ key: 'royal', stage: 3, name: '왕실', ids: { stand: 'royalstand', diner: 'royaldiner', sushi: 'royalsushi', port: 'royalport' }, mult: ECON.kingdom.supply }, ...TIERS_PARTY, ...TIERS_NATION, ...TIERS_FEST];

// 해금표. requires에는 몸으로 기대는 것만 둔다(2번 라인이 있어야 로봇팔 2호, 같은 자리 패드는 앞 것을 산 뒤 등).
// 바닥에 언제 뜨는지는 step(마디)이 정한다: 지금 마디(안 산 패드가 남은 첫 마디)의 패드 2~3개만 뜨고, 그 마디를 다 사면 다음
// 마디가 열린다. 각 단계의 끝은 그 단계의 다른 패드를 다 산 뒤 마지막 마디에 혼자 뜬다.
// 마디 규칙(tests/tree.mjs가 본다): requires는 앞 마디에만 기댄다(한 마디 안의 패드는 어느 순서로 사도 된다), 한 마디 안의
// 패드는 서로 겹치지 않는다. 마디가 다르면 함께 보이지 않으니 지난 마디의 패드 자리를 다시 써도 된다
// (로봇팔 → 꼬치 화로 → 강철 작살 → 쌍집게 로봇팔 자리는 하나다).
// 패드 값이 내려가면 저장에서 나눠 낸 돈 중 현재 값을 넘는 몫을 돌려준다(game.restore).
// 새 조건은 needs(내는 조건)에 둔다.
// 배열 순서 = 마디 순서(선행 해금이 늘 앞에 온다. navmap·회귀 테스트가 이 순서로 연다).
// dwell: 밟고 이만큼 서 있어야 돈이 들어가기 시작한다(지나가는 길 위의 패드가 돈을 먹지 않게, 기본 ECON.padDwell)
export const UNLOCKS = [
  // ── 1단계 ──
  // 마디 1: 튜토리얼 바로 뒤
  { id: 'armA', step: 1, name: '로봇팔', desc: '참치를 대신 잡아 줘요', cost: 150, pad: [-0.8, -5.3], requires: [], icon: 'arm' },
  // 마디 2: 싼 손 셋(새 벌이 · 자동 · 더 많이 들기)
  // 주문 썰매: 판매대 하나로는 손님 수에 막히는 동안 손으로 더 벌 곳. 패드가 싣는 칸 자리에 깔린다
  // 패드는 1번 돈 줍는 원과 남동쪽 모서리 랜턴을 비킨다.
  // 1번 더미에서 2번 판매대로 가는 길이 패드 서쪽 끝을 0.4~0.5초 밟고 지나가므로 dwell을 0.6초로 둔다.
  { id: 'orders', step: 2, name: '주문 썰매', desc: `실어 주면 돈을 더 줘요 · 축제에 ${ECON.festNeeds.orders}번`, cost: 400, pad: [2.6, 2.0], requires: ['armA'], icon: 'order', dwell: 0.6 },
  { id: 'worker1', step: 2, name: '일꾼 고용', desc: '스테이크를 판매대로 날라 줘요', cost: 380, pad: [-5.8, 1.1], requires: ['armA'], icon: 'worker' },
  { id: 'sled', step: 2, name: '썰매', desc: `${ECON.carry}개 → ${ECON.carryBag}개 들어요`, cost: 220, pad: [-8.0, 1.2], requires: ['armA'], icon: 'sled' },
  // 마디 3: 판매대가 요리 장사로(꼬치 화로), 기계가 빨라지고(레이저), 내가 빨라진다(털장화).
  // 꼬치 화로: 판매대 손님 쪽에 숯불 화로를 놓고, 일꾼이 나르는 스테이크를 그 자리에서 꼬치로 구워 판다. 로봇팔 자리(로봇팔은 해안에 선다)에 뜬다
  { id: 'skewerA', step: 3, name: '꼬치 화로', desc: `1번 판매대가 꼬치를 팔아요 · 값 ${ECON.skewer.price / ECON.steakPrice}배`, cost: 1200, pad: [-0.8, -5.3], requires: ['armA'], icon: 'skewer' },
  { id: 'laserA', step: 3, name: '레이저 강화', desc: '레이저가 더 빨리 썰어요', cost: 550, pad: [-6.4, -1.3], requires: ['armA'], icon: 'laser' },
  { id: 'boots', step: 3, name: '털장화', desc: '더 빨리 달려요', cost: 600, pad: [-1.6, 0.5], requires: ['armA'], icon: 'boots' },
  // 마디 4: 캠프가 남쪽으로 넓어진다 · 그물
  { id: 'expand1', step: 4, name: '캠프 확장', desc: '새 판매대·요리 마당 자리가 생겨요', cost: 1100, pad: [-3.6, 0.8], requires: ['armA'], icon: 'expand' },
  { id: 'netA', step: 4, name: '큰 그물', desc: `밟으면 참치 ${ECON.netCatch}마리를 한꺼번에`, cost: 700, pad: [-6.2, -5.15], requires: ['armA'], icon: 'net' },
  // 마디 5: 넓어진 마당의 두 번째 판매대와 두 번째 손질 라인
  { id: 'tableB', step: 5, name: '2번 판매대', desc: '손님 줄이 하나 더', cost: 1300, pad: [2.0, 6.6], requires: ['expand1'], icon: 'table' },
  { id: 'lineB', step: 5, name: '2번 레이저', desc: '참치를 썰 레이저가 하나 더', cost: 1300, pad: [-4.45, 6.5], requires: ['expand1'], icon: 'line' },
  // 마디 6: 2번 라인·판매대를 굴리는 셋
  { id: 'armB', step: 6, name: '로봇팔 2호', desc: '2번 레이저에 참치를 대 줘요', cost: 1600, pad: [-8.9, 8.8], requires: ['lineB'], icon: 'arm2' },
  // 2번 판매대에도 숯불 화로. 남쪽 마당 가운데 빈터(2번 레이저 북쪽, 홍보 깃발 서쪽)
  { id: 'skewerB', step: 6, name: '꼬치 화로 2호', desc: `2번 판매대도 꼬치를 팔아요 · 값 ${ECON.skewer.price / ECON.steakPrice}배`, cost: 1800, pad: [-3.4, 4.2], requires: ['tableB'], icon: 'skewer2' },
  // 요리 마당에서 돌아오는 길이 이 패드를 0.3~0.4초 밟고 지나간다
  { id: 'worker2', step: 6, name: '일꾼 2호', desc: '2번 판매대로 날라 줘요', cost: 1900, pad: [1.0, 9.0], requires: ['lineB', 'tableB'], icon: 'worker2', dwell: 0.6 },
  // 마디 7: 손님(홍보 깃발) · 요리 마당 · 두 번째 그물
  // 남쪽 마당 2번 판매대 옆. 본 캠프 ↔ 요리 마당 길목이라 1번 더미 → 그릴 입구 길이 걸음으로 0.48초 밟고 지나간다: 일꾼 2호처럼 0.6초
  { id: 'flags', step: 7, name: '홍보 깃발', desc: '손님이 더 자주, 더 많이 사요', cost: 1100, pad: [0.9, 4.3], requires: ['tableB'], icon: 'flag', dwell: 0.6 },
  // 식당 창구가 2번 판매대의 돈 자리와 길을 같이 쓴다
  { id: 'yard', step: 7, name: '요리 마당', desc: '아래쪽에 그릴과 식당이 열려요', cost: 1800, pad: [-6.8, 8.6], requires: ['tableB'], icon: 'grill' },
  { id: 'netB', step: 7, name: '큰 그물 2호', desc: '큰 그물 하나 더 · 금빛 물결이 와요', cost: 2800, pad: [-7.5, 4.1], requires: ['lineB'], icon: 'net2' },
  // 마디 8: 요리 마당 일손 · 대형 썰매
  { id: 'cook', step: 8, name: '요리사 고용', desc: '요리사가 대신 구워요', cost: 1200, pad: [-6.7, 11.4], requires: ['yard'], icon: 'cook' },
  { id: 'server', step: 8, name: '서빙 일꾼', desc: '구이를 창구로 날라 줘요', cost: 2400, pad: [-8.9, 11.0], requires: ['yard'], icon: 'server' },
  // 썰매 자리에 다시 뜬다
  { id: 'sled2', step: 8, name: '대형 썰매', desc: `${ECON.carryBag}개 → ${ECON.carryBag2}개 들어요`, cost: 3200, pad: [-8.0, 1.2], requires: ['sled', 'expand1'], icon: 'sled2' },
  // 마디 9: 덮밥 솥(미식가) · 기계 터보 · 양념 비법.
  // 덮밥 솥은 요리사 패드 자리에 선다. 구이를 밥 위에 올려 덮밥을 내며 저장·통계 열쇠는 jeon이다.
  { id: 'pot', step: 9, name: '덮밥 솥', desc: `구이 1판 + 밥 → 덮밥 · 축제에 미식가 ${ECON.festNeeds.gourmets}명`, cost: 3000, pad: [-6.7, 11.4], requires: ['cook'], icon: 'pot' },
  // 레이저 강화 자리에 다시 뜬다. 지금 있는 기계와 나중에 놓는 기계 모두에 붙는다
  { id: 'turbo', step: 9, name: '기계 터보', desc: '로봇팔·그물·레이저가 다 빨라져요', cost: 2500, pad: [-6.4, -1.3], requires: ['laserA', 'lineB'], icon: 'turbo' },
  { id: 'recipe', step: 9, name: '양념 비법', desc: '구이·덮밥 값을 절반 더 받아요', cost: 4000, pad: [-8.9, 11.0], requires: ['server'], icon: 'spice' },
  // 마디 10: 큰 배수 · 화물 썰매
  // 캠프 확장이 있던 자리
  { id: 'premium', step: 10, name: '황금 레이저', desc: `파는 값이 다 ${ECON.premiumMult}배로 올라요`, cost: 6500, pad: [-3.6, 0.8], requires: ['turbo'], icon: 'premium' },
  // 썰매 자리에 한 번 더: 탑 셋을 싣는 화물 썰매
  // 화물 썰매부터 종류를 섞어 싣는다(game.interact, stack.js mixed).
  { id: 'sled3', step: 10, name: '화물 썰매', desc: `${ECON.carryBag2}개 → ${ECON.carryBag3}개 · 종류를 섞어 실어요`, cost: 4200, pad: [-8.0, 1.2], requires: ['sled2'], icon: 'sled3' },
  // 마디 11은 1단계 끝이다. 다른 1단계 패드를 다 산 뒤 혼자 뜬다.
  // needs는 돈 외에 채울 조건이다(game.padOpen). 황금 레이저를 산 옛 저장은 game.prepWaived로 이 조건을 면제받는다.
  // 그 판에서는 요리 마당을 열기 전이나 남은 마디가 있을 때도 축제 패드가 보인다(game.reqsMet, game.stepShown).
  { id: 'festival', step: 11, name: '참치 축제', desc: '여기서 축제를 열면 1단계 끝!', cost: 25000, pad: [0.4, 1.6], requires: ['yard'], icon: 'festival', needs: ECON.festNeeds },
  // ── 2단계: 부두 시장(축제 뒤) ──
  // 새 자리(부두·시장)는 초밥 장사 한 줄기만 두고, 나머지는 1단계 설비가 제자리에서 올라간다(양념 꼬치·주방 보조·쌍집게 로봇팔·강철 작살):
  // 새 지도는 시장과 항구뿐이고 나머지는 제자리 업그레이드다. 업그레이드 패드는 그 설비 곁(지난 마디의 패드 자리)에 뜬다
  // 마디 12: 시장 열기
  { id: 'market', step: 12, name: '부두 시장', desc: '바닷가 부두와 시장이 열려요', cost: 8000, pad: [5.2, -6.7], requires: ['festival'], icon: 'sign' },
  // 마디 13: 초밥 바 · 요리 마당이 손 없이 돈다(주방 보조·덮밥 일꾼).
  // 시장으로 떠나도 요리 마당이 저절로 구이를 대고 덮밥을 나르게 마당 일손을 초밥 바와 같은 마디에 둔다.
  { id: 'sushi', step: 13, name: '초밥 바', desc: `스테이크 1장 → 초밥 $${ECON.sushi.price}`, cost: 9000, pad: [27.2, -4.85], requires: ['market'], icon: 'sushi' },
  // 주방 보조: 서빙 일꾼 자리에 뜬다(2번 더미 → 그릴 입구를 대신 나른다)
  { id: 'prep', step: 13, name: '주방 보조', desc: '스테이크를 그릴에 넣어 줘요', cost: 6000, pad: [-8.9, 11.0], requires: ['cook', 'market'], icon: 'prep' },
  // 덮밥 일꾼은 요리 마당 패드가 있던 마당 어귀에 뜬다. 주방 보조 패드와 겹치지 않는다.
  { id: 'bowl', step: 13, name: '덮밥 일꾼', desc: '구이는 솥에, 덮밥은 창구로 날라 줘요', cost: 7000, pad: [-6.8, 8.6], requires: ['pot', 'market'], icon: 'bowl' },
  // 마디 14: 초밥 장인 · 해체쇼 무대 · 두 판매대 꼬치가 올라간다(홍보 깃발 자리, 2번 판매대 곁).
  // 초밥 장인을 일찍 열어 플레이어가 도마 발판을 지키는 시간을 줄이고 주문·요리 마당도 돌볼 수 있게 한다.
  { id: 'chef', step: 14, name: '초밥 장인', desc: '장인이 대신 초밥을 썰어요', cost: 8000, pad: [24.2, -6.6], requires: ['sushi'], icon: 'cook' },
  { id: 'stage', step: 14, name: '해체쇼 무대', desc: '대왕 참치를 무대에서 · 팁이 쏟아져요', cost: 7000, pad: [7.6, -6.7], requires: ['market'], icon: 'saw' },
  { id: 'sauce', step: 14, name: '양념 꼬치', desc: '두 판매대 꼬치 값을 절반 더 받아요', cost: 5000, pad: [0.9, 4.3], requires: ['skewerA', 'skewerB', 'market'], icon: 'sauce' },
  // 마디 15: 초밥 재료 라인 · 작살이 올라간다(작살 발판 곁, 로봇팔 자리)
  // 3번 손질대는 2번 레이저도 먼저(라인은 번호 자리로 산다: game.lines[1]이 비면 라인을 도는 곳마다 빈칸을 밟는다)
  { id: 'lineC', step: 15, name: '3번 레이저', desc: '로봇팔 3호가 참치를 대 줘요', cost: 7500, pad: [15.6, -5.3], requires: ['market', 'lineB'], icon: 'line3' },
  { id: 'harpoon2', step: 15, name: '강철 작살', desc: `빠르고 가끔 황금 · 대왕 참치를 ${ECON.giant.hits2}번에 잡아요`, cost: 4000, pad: [-0.8, -5.3], requires: ['market'], icon: 'harpoon' },
  // 마디 16: 초밥 재료 일꾼 · 관광 썰매 · 로봇팔 셋이 올라간다(로봇팔 자리). 일꾼 3호와 쌍집게는 3번 손질대(마디 15) 뒤다
  // 관광 썰매·박람회 패드는 시장 남쪽 울타리(z -1.9)에서 1.4 떨어뜨린다: 더 붙이면 통나무가 패드 아랫단 값을 가린다(45° 화면)
  { id: 'worker3', step: 16, name: '일꾼 3호', desc: '스테이크를 초밥 재료 칸으로 날라 줘요', cost: 6000, pad: [21.7, -6.6], requires: ['lineC', 'sushi'], icon: 'worker3' },
  { id: 'tour', step: 16, name: '관광 썰매', desc: '관광객이 몰려와 초밥을 잔뜩 사요', cost: 12000, pad: [24.7, -3.5], requires: ['sushi'], icon: 'truck' },
  { id: 'twin', step: 16, name: '쌍집게 로봇팔', desc: '로봇팔 셋이 다 빨라져요', cost: 9000, pad: [-0.8, -5.3], requires: ['armB', 'lineC'], icon: 'twin' },
  // ── 2단계 항구(두 번째 지도 확장, HARBOR): 수출 사슬(포장대 → 상자 → 수출선)과 그 일손 ──
  // 마디 17: 항구 열기(시장처럼 혼자). 패드는 부두가 붙을 시장 북쪽 가장자리(3번 더미 → 초밥 재료 길 북쪽). 3번 더미 탑이 45° 화면에서
  // 북북동쪽으로 제 키만큼 가리는 자리(x 21.3까지)를 비킨다. 시장 서쪽 입구 → 초밥 재료 칸으로 곧장 가는 길이 패드 남쪽 끝을 지날 수 있어
  // 길목 패드처럼 0.6초 서 있어야 돈이 들어간다.
  { id: 'harbor', step: 17, name: '항구', desc: '시장 북쪽 바다에 부두가 생겨요', cost: 40000, pad: [22.6, -7.0], requires: ['market'], icon: 'anchor', dwell: 0.6 },
  // 마디 18: 포장대(패드 자리에 선다: 3번 더미 북쪽) · 수출선(패드가 싣는 칸 자리) · 포장 일꾼
  { id: 'packer', step: 18, name: '포장대', desc: `스테이크 ${ECON.packer.pack}장 → 상자 1개`, cost: 28000, pad: [22.2, -9.0], requires: ['harbor'], icon: 'crate' },
  { id: 'ship', step: 18, name: '수출선', desc: '배가 와서 상자를 비싸게 사 가요', cost: 36000, pad: [26.0, -11.2], requires: ['harbor'], icon: 'ship' },
  // 포장 일꾼(3번 더미 → 쟁반, 패드는 3번 더미 북서쪽: 탑 그늘과 레이저 링을 비킨다. 시장 입구 → 초밥 재료 칸 길이 지날 수 있어 0.6초).
  // 회전 초밥이 초밥 손님을 늘리기 전에 포장 일꾼을 둬 3번 더미의 스테이크를 포장대에도 댄다.
  { id: 'packhand', step: 18, name: '포장 일꾼', desc: '3번 더미 → 포장대 쟁반', cost: 150000, pad: [16.9, -6.9], requires: ['harbor', 'lineC'], icon: 'packhand', dwell: 0.6 },
  // 마디 19: 항구 크레인(선반 → 배, 패드 자리에 선다: 부두 서북쪽, 선반 → 싣는 칸 길 서쪽) · 캠프 조 승진(core6.js) · 회전 초밥
  { id: 'crane', step: 19, name: '항구 크레인', desc: '상자를 배에 실어 줘요', cost: 70000, pad: [23.2, -11.2], requires: ['packer', 'ship'], icon: 'crane' },
  // 회전 초밥은 관광 썰매 패드 자리에 뜬다. 항구 큰길과 초밥 강화 패드를 비킨다.
  { id: 'belt', step: 19, name: '회전 초밥', desc: '장인이 더 빨리 · 손님이 더 자주 와요', cost: 50000, pad: [24.7, -3.5], requires: ['chef'], icon: 'belt' },
  // 마디 20: 2단계 끝. 다른 2단계 패드를 다 산 뒤 혼자 뜬다(조건: 초밥·해체쇼·가득 실은 수출선·강화 단계)
  // 박람회 값은 조건을 다 채운 뒤 돈만 모으는 시간이 길어지지 않게 잡는다.
  { id: 'expo', step: 20, name: '참치 박람회', desc: '여기서 박람회를 열면 2단계 끝!', cost: 140000, pad: [22.3, -3.5], requires: ['sushi', 'stage'], icon: 'lighthouse', needs: ECON.expoNeeds },
  // ── 3단계: 참치 왕국(박람회 뒤, 서쪽 섬) ──
  // 마디 21: 왕국 열기. 박람회 패드 곁(시장 동쪽 끝)에 보통 패드로 뜬다. 사면 서쪽 바다에서 섬나라가 솟고 다리가 놓인다.
  // 첫 고래는 정어리 그물·가두리 1호·시장 조 승진을 다 사서 ECON.whale.gateStep이 열리고 firstDelay초가 지나면 온다.
  { id: 'kingdom', step: 21, name: '참치 왕국', desc: '섬나라로 가는 다리를 놓아요', cost: 15000, pad: [24.9, -3.5], requires: ['expo'], icon: 'crown' },
  // 마디 22: 정어리 그물(패드 자리가 발판) · 가두리 1호(부잔교가 시작하는 마루 남쪽 끝)
  { id: 'sardine', step: 22, name: '정어리 그물', desc: '발판을 밟으면 정어리를 퍼 올려요', cost: 20000, pad: [-28.6, -5.45], requires: ['kingdom'], icon: 'sardine' },
  { id: 'pen', step: 22, name: '가두리 1호', desc: `정어리 ${ECON.kingdom.perFish}마리 → 참다랑어 1마리`, cost: 30000, pad: [-30.6, 3.95], requires: ['kingdom'], icon: 'pen' },
  // 왕국이 열리면 캠프 전체가 한 단계 올라간다: 섬 사슬 사이사이에 1·2단계 설비의 왕실 등급(값이 오르고 돈이 저절로 들어온다)과
  // 제자리 업그레이드(쾌속 썰매·황금 그물·플라즈마 레이저)가 한 마디에 하나씩 끼어 있다. 왕실 등급 패드는 그 설비 곁에 뜬다.
  // 마디 23: 대뱃살 바(해체대 + 카운터 + 귀족 손님) · 쾌속 썰매(썰매 자리) · 왕실 항구(부두 가운데: 선반 → 싣는 칸 큰길 동쪽, 수출 돈다발 서쪽.
  // 선반 → 수출 돈다발 길이 패드를 지난다: 0.6초). 왕실 등급은 섬에서 먼 설비부터 산다(항구 → 시장 → 판매대 → 식당): 섬에서 가장 먼 돈부터
  // 저절로 들어와야 다리를 건너 돈 주우러 가는 걸음이 일찍 준다.
  { id: 'omakase', step: 23, name: '대뱃살 바', desc: `참다랑어 1마리 → 대뱃살 ${ECON.kingdom.plates}접시`, cost: 81000, pad: [-30.4, 2.2], requires: ['pen'], icon: 'omakase' },
  { id: 'dogsled', step: 23, name: '쾌속 썰매', desc: `${ECON.kingdom.carryBag4}개 들고 더 빨리 달려요`, cost: 63000, pad: [-8.0, 1.2], requires: ['sled3', 'kingdom'], icon: 'sled4', dwell: 0.6 },
  { id: 'royalport', step: 23, name: '왕실 항구', desc: `임금님 단골 · 상자 값 ${ECON.kingdom.supply.port}배, 돈은 저절로`, cost: 112000, pad: [26.3, -9.2], requires: ['ship', 'kingdom'], icon: 'royalport', dwell: 0.6 },
  // 마디 24: 해체 장인(해체 발판 곁) · 가두리 2호 · 왕실 행차(썰매가 서는 자리). 행차는 궁전이 없어도 온다: 왕의 썰매는 왕국을 열 때
  // 서는 성문(궁전 터 문)에서 나온다. 대뱃살을 받을 대뱃살 바가 필요하다.
  { id: 'cutter', step: 24, name: '해체 장인', desc: '장인이 대신 참다랑어를 해체해요', cost: 110000, pad: [-27.5, 0.9], requires: ['omakase'], icon: 'cutter' },
  { id: 'pen2', step: 24, name: '가두리 2호', desc: '가두리가 하나 더 생겨요', cost: 130000, pad: [-26.4, 3.95], requires: ['pen'], icon: 'pen2' },
  { id: 'royal', step: 24, name: '왕실 행차', desc: '임금님이 대뱃살을 맛보러 와요', cost: 170000, pad: [-32.6, -1.6], requires: ['omakase'], icon: 'royal' },
  // 마디 25: 정어리 배(그물 서쪽) · 황금 그물(1단계 큰 그물 자리) · 왕실 초밥 바(관광 썰매·회전 초밥 패드가 있던 자리).
  // 초밥 바를 올리면 시장 돈다발 둘(초밥 바·해체쇼 무대)이 다 저절로 들어온다.
  // 정어리 배는 그물을 저절로 돌려 플레이어가 그물 발판을 지키는 시간을 줄인다.
  { id: 'boat', step: 25, name: '정어리 배', desc: '그물이 발판 없이 돌아요', cost: 180000, pad: [-31.8, -5.6], requires: ['sardine'], icon: 'boat' },
  { id: 'goldnet', step: 25, name: '황금 그물', desc: `한 번에 ${ECON.kingdom.goldnet.catch}마리 · 금빛 물결 때는 혼자 던져요`, cost: 100000, pad: [-6.2, -5.15], requires: ['netA', 'netB', 'kingdom'], icon: 'goldnet' },
  { id: 'royalsushi', step: 25, name: '왕실 초밥 바', desc: `임금님 단골 · 초밥 값 ${ECON.kingdom.supply.sushi}배, 시장 돈은 저절로`, cost: 130000, pad: [24.7, -3.5], requires: ['sushi', 'kingdom'], icon: 'royalsushi', dwell: 0.6 },
  // 마디 26: 황금 가두리(두 가두리 사이 마루 끝) · 플라즈마 레이저(레이저 강화 자리) · 왕실 판매대(두 판매대 사이 동쪽 울타리 곁: 주문 칸 남쪽,
  // 2번 판매대 내려놓는 칸 북쪽. 남쪽 마당 통(3.45, 4.25)을 비킨다). 식당 돈도 2번 판매대 돈 자리에 쌓여서(KITCHEN.counter.cashTable)
  // 판매대를 올리면 식당 돈까지 저절로 들어온다
  { id: 'goldpen', step: 26, name: '황금 가두리', desc: '빨리 자라고 가끔 황금 참다랑어', cost: 380000, pad: [-28.5, 3.95], requires: ['pen', 'pen2'], icon: 'goldpen' },
  { id: 'plasma', step: 26, name: '플라즈마 레이저', desc: `레이저 셋이 ${ECON.kingdom.laserMult}배 빨라요`, cost: 110000, pad: [-6.4, -1.3], requires: ['laserA', 'lineB', 'kingdom'], icon: 'plasma', dwell: 0.6 },
  { id: 'royalstand', step: 26, name: '왕실 판매대', desc: `임금님 단골 · 두 판매대 값 ${ECON.kingdom.supply.stand}배, 돈은 저절로`, cost: 160000, pad: [1.9, 3.85], requires: ['tableB', 'kingdom'], icon: 'royalstand', dwell: 0.6 },
  // 마디 27: 먹이 일꾼(정어리 상자 남쪽) · 얼음 궁전(궁전 문 앞) · 왕실 식당(식당 창구
  // 내려놓는 칸 서쪽, 구이 강화 패드 남쪽. 솥 출구 → 창구 길(덮밥 일꾼 몫)이 패드 남쪽을 지난다: 길목 패드처럼 0.6초)
  { id: 'feeder', step: 27, name: '먹이 일꾼', desc: '정어리를 가두리에 날라 줘요', cost: 250000, pad: [-25.6, -3.9], requires: ['sardine', 'pen'], icon: 'feeder' },
  { id: 'palace', step: 27, name: '얼음 궁전', desc: '궁전을 다시 세워요 · 귀족이 더 자주 와요', cost: 75000, pad: [-36.1, -1.6], requires: ['omakase'], icon: 'palace' },
  { id: 'royaldiner', step: 27, name: '왕실 식당', desc: `임금님 단골 · 구이·덮밥·팁 ${ECON.kingdom.supply.diner}배`, cost: 210000, pad: [0.85, 13.4], requires: ['yard', 'kingdom'], icon: 'royaldiner', dwell: 0.6 },
  // 마디 28: 3단계 끝. 다른 3단계 패드를 다 산 뒤 혼자 뜬다(조건: 대뱃살·왕실 만족·강화 단계)
  { id: 'coronation', step: 28, name: '대관식', desc: '임금님이 왕관을 물려줘요 · 3단계 끝!', cost: 755000, pad: [-27.4, -1.6], requires: ['omakase', 'royal'], icon: 'coronation', needs: ECON.coronationNeeds },
  // ── 4단계 참치 파티(마디 29~36), 5단계 참치 나라(37~44), 6단계 참치 페스티벌(45~52): 조각 파일 ──
  ...UNLOCKS_PARTY,
  ...UNLOCKS_NATION,
  ...UNLOCKS_FEST,
];
// core6.js의 해금(나눔 일꾼·캠프 조 승진·시장 조 승진)은 제 마디 자리에 끼운다.
// 배열 순서가 마디 순서다(같은 마디의 맨 뒤). 마디표·단계 묶음은 이 뒤에 센다
for (const u of UNLOCKS_CORE6) {
  const i = UNLOCKS.findIndex((v) => v.step > u.step);
  UNLOCKS.splice(i < 0 ? UNLOCKS.length : i, 0, u);
}

// 마디표: STEPS[n - 1] = n번째 마디의 해금 id들(배열 순서). LAST_STEP1 = 1단계 끝(축제) 마디.
// 빈 마디는 빈 목록에 두고 다 산 것으로 친다.
export const STEPS = (() => {
  const out = [];
  for (const u of UNLOCKS) (out[u.step - 1] = out[u.step - 1] || []).push(u.id);
  for (let i = 0; i < out.length; i++) if (!out[i]) out[i] = [];
  return out;
})();
export const LAST_STEP1 = UNLOCKS.find((u) => u.id === 'festival').step;

// 2단계 끝(박람회) 마디
export const LAST_STEP2 = UNLOCKS.find((u) => u.id === 'expo').step;

// 2단계(축제 뒤 ~ 박람회) 해금: 축제 마디 뒤의 마디. 축제 전에는 해금 칩·계획 화면의 '해금 n/전체'에서 뺀다
export const STAGE2_IDS = new Set(UNLOCKS.filter((u) => u.step > LAST_STEP1 && u.step <= LAST_STEP2).map((u) => u.id));
// 3단계(박람회 뒤 ~ 대관식) 해금. 박람회 전에는 해금 칩·계획 화면의 전체 수에서 뺀다
export const LAST_STEP3 = UNLOCKS.find((u) => u.id === 'coronation').step;
export const STAGE3_IDS = new Set(UNLOCKS.filter((u) => u.step > LAST_STEP2 && u.step <= LAST_STEP3).map((u) => u.id));

// ───────────── 단계 표 ─────────────
// 단계 번호(n), 이름(name), 끝(finale) 해금, 문(door) 해금, 이 기기 최고 기록 키(bestKey), 완성 카드(card), 소문 한 줄(rumor)을 둔다.
// 끝을 연 시각 통계(timeStat), 끝 장사 안내 이름(post), 끝 잔치 이름(fest), 첫 화면 한 줄(first)도 둔다.
// 4~6단계는 카드 내용(cardSpec), 알림 말(text), 준비 여부(ready)도 둔다. 단계 끝 처리·카드·기록·계획 화면이 이 표를 읽는다.
// key는 그 단계 모듈의 열쇠(src/stages.js registerStage)이자 HUD 사건 딱지(ev4~ev6)·저장 칸(mods[key])의 이름이다
export const STAGES = [
  { n: 1, key: 'camp', name: '참치 캠프', fest: '참치 축제', finale: 'festival', door: null, bestKey: null, card: 'finale', rumor: '소문이 바닷가 마을까지 퍼졌어요', timeStat: 'festTime', post: '축제', first: null },
  { n: 2, key: 'market', name: '부두 시장', fest: '참치 박람회', finale: 'expo', door: 'market', bestKey: 'tuna-camp-best-v5', card: 'finale2', rumor: '소문이 섬나라 임금님 귀에 들어갔어요', timeStat: 'expoTime', post: '박람회', first: null },
  { n: 3, key: 'kingdom', name: '참치 왕국', fest: '대관식', finale: 'coronation', door: 'kingdom', bestKey: 'tuna-camp-best3-v1', card: 'finale3', rumor: '참치 왕 즉위 파티 소문에 이웃 마을이 몰려와요', timeStat: 'coroTime', post: '참치 왕', first: null },
  { n: 4, key: 'party', name: '참치 파티', fest: '왕의 파티', finale: 'kingparty', door: 'partygate', bestKey: 'tuna-camp-best4-v2', card: 'finale4', rumor: '파티 소문이 바다 건너 마을들에 닿았어요', timeStat: 'time4', post: '왕의 파티', first: TEXT_PARTY.first, cardSpec: CARD_PARTY, text: TEXT_PARTY, ready: PARTY_READY },
  { n: 5, key: 'nation', name: '참치 나라', fest: '참치 나라의 날', finale: 'nationday', door: 'nationgate', bestKey: 'tuna-camp-best5-v2', card: 'finale5', rumor: '온 나라가 페스티벌을 기다려요', timeStat: 'time5', post: '나라의 날', first: TEXT_NATION.first, cardSpec: CARD_NATION, text: TEXT_NATION, ready: PARTY_READY && NATION_READY },
  { n: 6, key: 'fest', name: '참치 페스티벌', fest: '대연회', finale: 'banquet', door: 'festgate', bestKey: 'tuna-camp-best6-v1', card: 'finale6', rumor: `작은 캠프가 ${GAME_NAME}가 됐어요`, timeStat: 'time6', post: '대연회', first: TEXT_FEST.first, cardSpec: CARD_FEST, text: TEXT_FEST, ready: PARTY_READY && NATION_READY && FEST_READY },
];
// 옛 저장(규칙 6 이하)의 4·5단계 해금과 강화다. 그 저장은 3단계 끝으로 접고 낸 돈을 돌려준다(game.restore).
// 고래 감개(whalewinch)는 지금 단계와 id가 겹쳐도 그 저장의 4·5단계에 산 몫을 돌려준다. 금빛 작살대(launcher)·금빛 다리(goldbridge)는 6단계에서 없앤 id(RETIRED_FEST)와도
// 겹친다: 규칙 6 이하 저장은 이 표(foldOld45)가 먼저 돌려주고 id를 지우므로 ECON.retired가 다시 돌려주지 않는다(한 번만).
export const OLD_STAGE45 = {
  ids: ['feastgate', 'onimold', 'bigport', 'snack', 'bigstand', 'whalewinch', 'omaster', 'twingrill', 'bigsushi', 'oserver', 'bigpot', 'bigbasket', 'jcart', 'mayo', 'bigdiner', 'bigtable', 'bigfeast',
    'nursegate', 'feedtub', 'releasegate', 'pearltill', 'pondkeeper', 'goldbridge', 'greet', 'launcher', 'eggnet', 'pearlport', 'goldlight', 'eggworker', 'pearlsushi', 'slide', 'pearlstand', 'pearldiner', 'farewell'],
  // 해금에 낸 돈을 돌려줄 때 이 표의 값을 쓴다. 그 저장이 낸 값이라 바꾸지 않는다.
  costs: { feastgate: 430000, onimold: 260000, bigport: 370000, snack: 430000, bigstand: 580000, whalewinch: 500000, omaster: 600000, twingrill: 990000, bigsushi: 800000, oserver: 780000, bigpot: 710000, bigbasket: 710000, jcart: 1050000, mayo: 1990000, bigdiner: 570000, bigtable: 1420000, bigfeast: 1560000,
    nursegate: 2690000, feedtub: 1560000, releasegate: 1820000, pearltill: 2110000, pondkeeper: 2360000, goldbridge: 2360000, greet: 4600000, launcher: 1190000, eggnet: 2750000, pearlport: 2600000, goldlight: 2040000, eggworker: 2750000, pearlsushi: 3100000, slide: 2960000, pearlstand: 1300000, pearldiner: 2200000, farewell: 5400000 },
  // 강화에 낸 돈은 이 줄의 값 배율(costMult, costFrom 1)로 trackCost에서 다시 센다.
  tracks: { onigiri: { costMult: 50, costFrom: 1 }, pearl: { costMult: 200, costFrom: 1 } },
  // 그 저장의 끝 시각 통계(feastTime·farewellTime)와 이 기기 기록 열쇠: 읽기만 하고 계획 화면·카드에 쓰지 않는다.
  timeStats: ['feastTime', 'farewellTime'],
  bestKeys: ['tuna-camp-best4-v1', 'tuna-camp-best5-v1'],
};
// 단계 n의 끝 마디(LAST_STEP[n])와 그 단계 해금 묶음(STAGE_IDS[n]). 단계 n은 앞 단계 끝 마디 뒤 ~ 자기 끝 마디
export const LAST_STEP = Object.fromEntries(STAGES.map((s) => [s.n, UNLOCKS.find((u) => u.id === s.finale).step]));
export const STAGE_IDS = Object.fromEntries(STAGES.map((s) => [s.n, new Set(UNLOCKS.filter((u) => u.step > (LAST_STEP[s.n - 1] || 0) && u.step <= LAST_STEP[s.n]).map((u) => u.id))]));
// 해금 id가 몇 단계인지(모르는 id는 0)
const STAGE_OF = new Map(STAGES.flatMap((s) => [...STAGE_IDS[s.n]].map((id) => [id, s.n])));
export const stageOf = (id) => STAGE_OF.get(id) || 0;
// 단계 끝 해금 id → 단계 표 줄
export const STAGE_BY_FINALE = Object.fromEntries(STAGES.map((s) => [s.finale, s]));
// 단계가 다 지어졌나(1~3단계는 늘, 4~6단계는 조각 파일의 READY). 준비 안 된 단계는 문 패드·알림·목표·계획 화면 줄이 뜨지 않는다
export const STAGE_READY = Object.fromEntries(STAGES.map((s) => [s.n, s.ready !== false]));
// 해금 id의 단계가 준비됐나(모르는 id는 준비된 것으로)
export const stageReadyOf = (id) => {
  const n = stageOf(id);
  return !n || !!STAGE_READY[n];
};
// 가장 뒤의 준비된 단계
export const LAST_READY = Math.max(...STAGES.filter((s) => s.ready !== false).map((s) => s.n));

// 한 마디 안에서 권하는 차례다(안내 줄·바닥의 '추천' 띠·계획 화면). 벌이가 바로 느는 것을 앞세운다.
// 이 차례가 아니어도 된다: 지금 바닥에 뜬 패드 가운데 이 순서에서 가장 앞선 것 하나를 권할 뿐이다
export const RECOMMEND = [
  'armA', 'orders', 'worker1', 'sled', 'skewerA', 'laserA', 'boots', 'expand1', 'netA', 'tableB', 'lineB', 'armB', 'skewerB', 'worker2',
  'flags', 'yard', 'netB', 'cook', 'server', 'sled2', 'pot', 'turbo', 'recipe', 'premium', 'sled3', 'festival',
  // 13마디는 시장으로 떠나기 전에 마당이 저절로 돌게 마당 일손부터, 15마디는 3번 손질대 다음 강철 작살을 권한다.
  'market', 'prep', 'bowl', 'sushi', 'chef', 'sauce', 'stage', 'lineC', 'harpoon2', 'worker3', 'twin', 'tour',
  // 항구: 포장대가 먼저(상자를 쌓아 둬야 배가 왔을 때 바로 싣는다), 일손은 싼 쪽(포장 일꾼)부터
  'harbor', 'packer', 'ship', 'packhand', 'crane',
  'belt',
  'expo',
  // 3단계: 마디마다 섬 사슬(싼 것)부터, 그다음 왕실 등급(먼 설비부터: 그 돈이 저절로 들어온다), 제자리 업그레이드는 그 뒤
  'kingdom', 'sardine', 'pen', 'omakase', 'royalport', 'dogsled', 'cutter', 'pen2', 'royal', 'boat', 'royalsushi', 'goldnet',
  'goldpen', 'royalstand', 'plasma', 'feeder', 'palace', 'royaldiner',
  'coronation',
  // 4·5·6단계(조각 파일)
  ...RECOMMEND_PARTY,
  ...RECOMMEND_NATION,
  ...RECOMMEND_FEST,
];
// core6.js의 해금은 정한 해금 바로 뒤에 권한다(나눔 일꾼은 3번 레이저, 캠프 조 승진은 포장대, 시장 조 승진은 가두리 1호 뒤).
for (const [id, after] of Object.entries(RECOMMEND_CORE6)) {
  const i = RECOMMEND.indexOf(after);
  RECOMMEND.splice(i < 0 ? RECOMMEND.length : i + 1, 0, id);
}

// ───────────── 강화 패드 ─────────────
// 사도 사라지지 않고 단계(Lv)만 오르는 패드 셋: 요리 줄마다 하나씩, 그 요리를 만드는 설비 곁에 뜬다(src/mastery.js).
// 해금표(UNLOCKS)·마디(STEPS)·해금 수·'다음 설비 N개' 알림에는 들지 않는다. 1단계를 다 짓고 when을 다 갖춘 뒤에 뜬다.
// 값: 한 단계마다 그 요리 바탕값의 step(25%)씩 더 받는다(더하기: Lv.4 = 2배). 황금 레이저·양념 비법·황금 요리 배율과 곱한다
// (game.dishMult가 한 곳에서 매긴다). 단계 값은 prices, 그 뒤로는 grow배씩 올려 깔끔한 수로 맞춘다(masteryCost). 끝은 없다:
// 박람회 뒤에도 계속 올린다. 박람회 조건 ECON.expoNeeds.mastery는 세 패드 단계의 합이다(어느 쪽으로 나눠도 된다).
// 패드 자리(pad): 그 설비 곁, 걸어 다니는 칸(내려놓는 칸·집는 칸·발판·돈다발)과 함께 뜰 수 있는 2단계 패드를 비킨 곳(tests/tree.mjs가 본다).
//   구이: 그릴 입구와 식당 창구 사이 · 덮밥: 솥 남서쪽 구석(솥 출구 서쪽) · 초밥: 초밥 재료 칸 서쪽(초밥 장인 패드가 쓰던 자리)
// when: 패드가 뜨는 데 필요한 해금. 초밥 강화는 초밥 바가 아니라 장인 뒤에 뜬다: 초밥 바 곁에는 장인·일꾼 3호·관광 썰매·박람회 패드와
//   겹치지 않는 빈 땅이 없어서, 장인 패드가 비운 자리를 쓴다(장인은 초밥 바 바로 다음 마디라 한 차례 늦을 뿐이다)
// kind: 값이 오르는 요리(아이템 종류). unit: 알림에 쓰는 셈 말. crest: 단계 별(설비 위에 뜨는 별 줄)의 [x, 높이, z]
// dwell(줄마다, 없으면 MASTERY.dwell): 구이 패드는 그릴 입구와 식당 창구 사이 길목(그릴 출구 → 창구 길 위)에 있어 1초.
//   마당에는 칸·설비·함께 뜨는 패드를 다 비키면서 그 길을 벗어나는 2×2 자리가 없다(패드를 옮기지 않고 잠깐 멈춘 걸음에 돈이 빠지지 않게)
export const MASTERY = {
  step: 0.25,
  prices: [6000, 10000, 17000, 29000, 50000, 85000],
  grow: 1.7,
  // 손댄 저장의 터무니없는 단계는 여기서 자른다(Lv.40 한 단계 값이 이미 돈 상한 $1조를 넘는다)
  maxLevel: 40,
  // 늘 바닥에 있는 패드라 길목 패드(일꾼 2호·홍보 깃발)처럼 조금 더 오래 서 있어야 돈을 받는다
  dwell: 0.6,
  tracks: [
    // costMult는 costFrom 단계부터 붙는 값 배율이다. 요리마다 팔리는 양이 달라 줄마다 배율을 둔다.
    // 박람회 조건인 강화 6단계를 세 줄에서 Lv.2씩 채우는 값은 바탕 사다리 그대로다.
    { id: 'gui', retireAt: 'partygate', name: '구이 강화', dish: '구이', unit: '한 판', kind: 'gui', icon: 'gui', desc: '구이 값을 더 받아요', pad: [0.88, 11.2], when: ['market', 'cook'], crest: [-2.6, 2.3, 10.45], dwell: 1.0, costMult: 0.6, costFrom: 3 },
    // 4~6단계에서 덮밥 강화를 Lv.4에서 Lv.5로 올릴 때 늘어나는 매출에 맞춰 costLate로 값을 더 곱한다.
    // 박람회·대관식 조건을 가장 싸게 채우는 길은 Lv.4까지라 이 배율이 붙지 않는다.
    // 덮밥 강화 단계마다 값과 팁이 오르고 솥이 빨라진다. 받침·선반·창구가 넓어지고 보통 손님이 덮밥을 더 사는 확률도 오른다(ECON.core.don, kitchen.js).
    { id: 'don', retireAt: 'partygate', name: '덮밥 강화', dish: '덮밥', unit: '한 그릇', kind: 'jeon', icon: 'pot', desc: '값·팁이 오르고 솥이 빨라지고 선반이 넓어져요', pad: [-8.8, 13.05], when: ['market', 'pot'], crest: [-6.7, 1.75, 11.2], costMult: 0.6, costFrom: 3, costLate: [5, 3] },
    // 초밥 강화는 한 접시 값에 따라 단계마다 늘어나는 매출을 고려해 costMult를 둔다.
    { id: 'sushi', retireAt: 'partygate', name: '초밥 강화', dish: '초밥', unit: '한 접시', kind: 'sushi', icon: 'sushi', desc: '초밥 값을 더 받아요', pad: [25.0, -6.6], when: ['chef'], crest: [29.48, 2.62, -5.2], costMult: 1.3, costFrom: 3 },
    // 대뱃살 강화는 대뱃살 바 뒤에 광장 동쪽(다리 어귀 남쪽, 가두리 2호 패드 북쪽)에 뜬다. 대뱃살은 팔리는 양이 많아 costMult를 높게 둔다.
    // 3단계 동안 대뱃살 매출이 늘어나는 만큼 높은 단계는 costLate로 값을 더 곱한다.
    { id: 'otoro', retireAt: 'nationgate', name: '대뱃살 강화', dish: '대뱃살', unit: '한 접시', kind: 'otoro', icon: 'otoro', desc: '대뱃살 값을 더 받아요', pad: [-25.2, 1.0], when: ['omakase'], crest: [-32.2, 2.4, 2.2], costMult: 3.5, costFrom: 1, costLate: [2, 2] },
    // 4·5·6단계(조각 파일): 모둠 강화(moduum)·고래 강화(whale)·코스 강화(course)
    ...MASTERY_PARTY,
    ...MASTERY_NATION,
    ...MASTERY_FEST,
  ],
};

// n번째 단계(1부터)의 값. prices 뒤로는 마지막 값에서 grow배씩 올리고, 앞 두 자리의 반 단위로 맞춘다
// (예: 144,500 → 145,000, 1,206,878 → 1,200,000)
export function masteryCost(n) {
  const P = MASTERY.prices;
  const k = Math.max(1, Math.floor(n) || 1);
  if (k <= P.length) return P[k - 1];
  const v = P[P.length - 1] * MASTERY.grow ** (k - P.length);
  const unit = 10 ** (Math.floor(Math.log10(v)) - 1) / 2;
  return Math.round(v / unit) * unit;
}

// 줄 track의 n번째 단계 값: 바탕 사다리(masteryCost)에 그 줄의 값 배율(costFrom 단계부터 costMult)을 곱해 세 자리로 맞춘다.
// 배율이 없는 단계는 바탕 사다리 그대로다. 새 줄(4~6단계)은 그 요리가 처음 팔리는 양에 맞춰 배율을 정한다.
// Lv.1 값은 처음 매출로 4~6분에 걸쳐 벌 수 있게 잡는다.
export function trackCost(track, n, late = true) {
  const k = Math.max(1, Math.floor(n) || 1);
  if (track?.costs) return track.costs[Math.min(k, track.costs.length) - 1];
  const base = masteryCost(n);
  // 박람회 전(late=false)에는 costMult를 적용하지 않아 박람회에 필요한 낮은 강화 단계가 바탕 사다리 값이다.
  let m = late && track && track.costMult && k >= (track.costFrom || 1) ? track.costMult : 1;
  // costLate [단계, 배율]은 그 단계부터 배율을 한 번 더 곱한다.
  // 박람회 전에 높은 단계를 미리 사서 배율을 피할 수 없게 박람회 전에도 적용한다.
  if (track && track.costLate && k >= track.costLate[0]) m *= track.costLate[1];
  if (m === 1) return base;
  const v = base * m;
  const unit = 10 ** (Math.floor(Math.log10(v)) - 2);
  return Math.round(v / unit) * unit;
}

// 옛 저장에서 해금 순서를 확인할 때 쓰는 requires다.
// 요리 마당 없이 축제를 산 판도 해금 목록을 복원할 수 있게 그 저장의 선행 조건을 그대로 둔다. 고치지 않는다.
export const LEGACY_REQUIRES = {
  armA: [],
  sled: ['armA'],
  worker1: ['armA'],
  netA: ['worker1'],
  laserA: ['worker1'],
  boots: ['sled'],
  expand1: ['laserA', 'netA'],
  tableB: ['expand1'],
  lineB: ['expand1'],
  armB: ['lineB'],
  worker2: ['lineB', 'tableB'],
  flags: ['tableB'],
  netB: ['armB', 'flags'],
  sled2: ['sled', 'netB'],
  turbo: ['netB', 'worker2'],
  premium: ['turbo', 'sled2'],
  festival: ['premium', 'boots'],
};

// 스테이크 탑 패드: 탑 3×2개가 서는 자리(HEAP_PAD)와, 그 둘레에서 집을 수 있는 범위
export const HEAP_PAD = { hx: 1.5, hz: 1.0, cols: 3, rows: 2, gap: 0.98, perTower: 18 };
function heapZone([x, z]) {
  return { x0: x - HEAP_PAD.hx - 0.95, x1: x + HEAP_PAD.hx + 0.95, z0: z - HEAP_PAD.hz - 0.95, z1: z + HEAP_PAD.hz + 0.95 };
}

export const ZONES = {
  harpoon: { x: HARPOONS.main.pos[0], z: HARPOONS.main.pos[1], r: 0.95 },
  netA: { x: LINES[0].net.button[0], z: LINES[0].net.button[1], r: 0.9 },
  netB: { x: LINES[1].net.button[0], z: LINES[1].net.button[1], r: 0.9 },
  heapA: heapZone(LINES[0].heap),
  heapB: heapZone(LINES[1].heap),
  heapC: heapZone(LINES[2].heap),
  // 2단계 시장: 초밥 재료 칸, 도마 발판, 초밥 바 돈다발, 해체쇼 무대 돈다발(부두 위)
  sushiIn: MARKET.sushi.in,
  sushiSpot: MARKET.sushi.spot,
  sushiCash: { x: MARKET.sushi.cash[0], z: MARKET.sushi.cash[1], r: 1.1 },
  stageCash: { x: MARKET.stage.cash[0], z: MARKET.stage.cash[1], r: 1.1 },
  // 2단계 항구: 포장대 쟁반·선반, 수출선 싣는 칸, 수출 돈다발
  packIn: HARBOR.packer.in,
  packOut: HARBOR.packer.out,
  shipLoad: HARBOR.load,
  harborCash: { x: HARBOR.cash[0], z: HARBOR.cash[1], r: 1.1 },
  tableA: TABLES[0].drop,
  tableB: TABLES[1].drop,
  // 돈 줍는 원은 돈다발 깔개(±0.95)를 덮고 주문 썰매 패드 아래 끝을 비킨다.
  cashA: { x: TABLES[0].cash[0], z: TABLES[0].cash[1], r: 1.1 },
  cashB: { x: TABLES[1].cash[0], z: TABLES[1].cash[1], r: 1.1 },
  orderLoad: ORDER_STATION.zone,
  grillIn: KITCHEN.grill.in,
  grillOut: KITCHEN.grill.out,
  cookSpot: KITCHEN.grill.spot,
  potIn: KITCHEN.pot.in,
  potOut: KITCHEN.pot.out,
  tableD: KITCHEN.counter.drop,
  // 3단계 왕국: 정어리 그물 발판, 정어리 상자(줍는 칸), 해체 발판, 가두리 먹이 칸, 대뱃살 바 돈다발
  sardineBtn: { x: KINGDOM.sardine.button[0], z: KINGDOM.sardine.button[1], r: 0.9 },
  sardineBox: KINGDOM.sardine.boxZone,
  blockSpot: KINGDOM.spot,
  feed1: KINGDOM.pens[0].feed,
  feed2: KINGDOM.pens[1].feed,
  kingdomCash: { x: KINGDOM.cash[0], z: KINGDOM.cash[1], r: 1.1 },
  royalServe: KINGDOM.royalServe,
};

// ── 저장 읽기(손댄 저장의 엉뚱한 값이 게임을 깨뜨리지 않게) ──
// 저장에서 받는 돈·통계·낸 돈의 상한(터무니없는 값이 무한대·NaN으로 번지지 않게)
export const MONEY_MAX = 1e12;
// 저장 칸의 숫자: 숫자와 숫자 글자만 받는다(묶음 같은 엉뚱한 값은 NaN: Number()가 예외를 내면 저장 전체를 못 쓰게 된다)
export const saveNum = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
// 유한한 숫자만(글자 숫자도 받지 않는다). 아니면 NaN
export const finiteNum = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
// 목록이 아니면 빈 목록
export const asList = (a) => (Array.isArray(a) ? a : []);

export function inZone(zone, x, z) {
  if (zone.r != null) return (x - zone.x) ** 2 + (z - zone.z) ** 2 <= zone.r * zone.r;
  return x >= zone.x0 && x <= zone.x1 && z >= zone.z0 && z <= zone.z1;
}

export function zoneCenter(zone) {
  if (zone.r != null) return [zone.x, zone.z];
  return [(zone.x0 + zone.x1) / 2, (zone.z0 + zone.z1) / 2];
}

function sdRect(x, z, r) {
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  const dx = Math.abs(x - cx) - (r.x1 - r.x0) / 2;
  const dz = Math.abs(z - cz) - (r.z1 - r.z0) / 2;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
}

// 둥근 사각형까지의 거리(음수 = 안쪽)
function sdRoundRect(x, z, r) {
  const k = r.round || 0;
  const dx = Math.abs(x - (r.x0 + r.x1) / 2) - ((r.x1 - r.x0) / 2 - k);
  const dz = Math.abs(z - (r.z0 + r.z1) / 2) - ((r.z1 - r.z0) / 2 - k);
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - k;
}

// 해안선까지의 거리(음수 = 땅 안쪽). 땅은 구불구불, 부두는 반듯하게.
export function terrainSdf(x, z) {
  let d = Infinity;
  for (const l of LANDS) d = Math.min(d, sdRect(x, z, l));
  d += (fbm2(x * 0.16 + 3.1, z * 0.16 - 7.7) - 0.5) * 2 * COAST_WARP;
  // fbm2 ≥ 0이라 섬 항은 base - 0.45보다 작아질 수 없다: 그래도 d를 못 이기면 노이즈를 계산하지 않는다(값은 그대로).
  // 섬이 솟기 전에는 자리 지킴 섬만 있고, 솟은 뒤에는 3단계 섬이 더해진다
  const islet = Math.hypot(x - ISLET.x, z - ISLET.z) - ISLET.r;
  const base = islandUp ? Math.min(islet, sdRoundRect(x, z, ISLAND)) : islet;
  if (base - 0.45 >= d) return d;
  const isl = base + (fbm2(x * 0.5, z * 0.5) - 0.5) * 0.9;
  return Math.min(d, isl);
}

export function landSdf(x, z) {
  return terrainSdf(x, z);
}
