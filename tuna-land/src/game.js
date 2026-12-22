// 게임 본체: 세계를 짓고, 설비를 엮고, 매 프레임 돌린다.
import * as THREE from 'three';
import { CAMERA, LAYOUT, DECK_Y, ECON, UNLOCKS, TIERS, LEGACY_REQUIRES, RECOMMEND, STAGE2_IDS, STAGE3_IDS, STEPS, LAST_STEP1, LAST_STEP2, KINGDOM, ZONES, CAMP, PARK, LINES, TABLES, HARPOONS, HEAP_PAD, KITCHEN, MARKET, MONEY_MAX, saveNum, asList, inZone, zoneCenter, setIsland, STAGES, LAST_STEP, STAGE_IDS, STAGE_PADS, BUNDLES, STAGE_BY_FINALE, stageOf, STAGE_READY, stageReadyOf, LAST_READY, LATE_DOOR, trackCost } from './config.js';
import { OLD_STAGE45, OLD_STAGE456, RETIRED } from './config/oldlate.js';
import { GAME_NAME } from './brand.js';
import { toJosa, objJosa } from './josa.js';
import { buildWorld } from './world.js';
import { Tweens, Particles, Ripples, Puffs, ease, setCullCamera, cullShadows, setShadowDir, quiet as quietly, aside, cacheMatrices } from './fx.js';
import { Sound } from './audio.js';
import { UI, formatTime, formatClock } from './ui.js';
import { Input } from './input.js';
import { FishSchool } from './fish.js';
import { Shoal } from './shoal.js';
import { Hoist } from './hoist.js';
import { Harpoon } from './harpoon.js';
import { RobotArm } from './robotarm.js';
import { LaserStation } from './laser.js';
import { NetWinch } from './net.js';
import { Camp, makeSaleTable } from './camp.js';
import { Shop } from './shop.js';
import { CashPile, savePileTimes, loadPileTimes } from './cash.js';
import { Helper, boardOf, roomOf, tierOf } from './helpers.js';
import { Hauler } from './hauler.js';
import { CORE6_IDS, CREWS } from './config/core6.js';
import { Pad } from './pads.js';
import { Mastery } from './mastery.js';
import { Player } from './player.js';
import { Pools } from './pools.js';
import { PostFX } from './postfx.js';
import { installShade } from './render/shade.js';
import { Mood } from './render/mood.js';
import { Life } from './render/life.js';
import { wireLamps } from './render/lamps.js';
import { Juice } from './render/juice.js';
import { Survivor } from './art/survivor.js';
import { Autopilot } from './autopilot.js';
import { Kitchen } from './kitchen.js';
import { OrderDesk } from './orders.js';
import { TideDirector } from './tide.js';
import { GiantTuna } from './giant.js';
import { Market } from './market.js';
import { Harbor } from './harbor.js';
import { Kingdom } from './kingdom.js';
import { Seal } from './seal.js';
import { WhaleDirector } from './whale.js';
import { makeBoardwalk, makeShopBanner } from './art/market.js';
import { installHookBatch, installButtonBatch } from './art/machines.js';
import { makeGrillTrough } from './art/kitchen.js';
import { glazeSkewers } from './art/dishes.js';
import { layouts } from './stack.js';
import { STEAK_H } from './art/items.js';
import { People } from './art/people.js';
import { initHeroTunas, makeTuna } from './art/tunaProxy.js';
import { tunaMaterials, staticTunaGeometry } from './art/tuna.js';
import { makeFishSign, makePennant, makeLightString, installPennantLayers } from './art/props.js';
import { applyRoyalSupply } from './royal.js';
import { fillRunBlock, fitCard, anyCardOpen } from './cards.js';
// 4단계 모듈(참치랜드)은 불러올 때 스스로 등록한다(stages.js). game은 등록된 모듈을 돌린다.
import { STAGE_MODS, stageModFor, FINALE_STATS, NEED_WORDS, LAND_TEACH, LAND_FIRSTS } from './stages.js';
import './land.js';
// 시작 화면 금빛 참치는 완주한 판 수만큼 뜬다.
import { bootTitleTunas, addFinal } from './titletunas.js';
// 참치 왕 차림(왕홀)
import { Outfit, OUTFIT_BY_STAGE } from './outfit.js';
// 할 일 줄의 음식 그림
import { foodIconHTML } from './art/foodicon.js';
// 1~3단계 설비의 모양을 바꾸는 꾸밈은 사건 창구(on·emit)에서 해금을 듣는다.
import { initUpgradeLook } from './upgradelook.js';
// 보이는 성장: 산 순간 좋아진 그 설비에서 작은 연출과 '무엇이 얼마나' 한 줄(showoff.js)
import { Showoff } from './showoff.js';
import { buildDecor, addRoad } from './art/decor.js';
import * as M from './models.js';
import * as TX from './textures.js';

// 한 판을 가리키는 이름표(24자리 16진수): 완주 수(addFinal)가 같은 판을 한 번만 센다
function newRunId() {
  const b = new Uint8Array(12);
  try {
    crypto.getRandomValues(b);
  } catch {
    for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  }
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const validRunId = (id) => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id);

const SAVE_KEY = 'tuna-camp-save-v1';
// 저장에 적는 규칙 번호다. 불러올 때 이 값으로 가른다.
// 3: 솥 입구의 생 스테이크를 그릴 입구로 옮긴다. 4(STEP_RULES)·5(EXPO_RULES): 아래 상수.
// 6: 1~3단계는 지금 규칙, 옛 4·5단계 진행은 3단계 끝으로 접고 낸 돈을 돌려준다(foldOld45, 접은 판은 run.legacy).
// 7: 4.1까지의 4~6단계(참치 파티·참치 나라·참치 페스티벌). 그 진행도 3단계 끝으로 접고 낸 돈을 돌려준다(foldLate410, 접은 판은 run.legacy).
// 8: 네 단계(4단계 참치랜드).
// 6·7·8이 아닌 저장(번호 없음 포함)은 옛 판(run.legacy: 기록에 안 남는다)이고, 선행이 모자란 해금은 LEGACY_REQUIRES로 세운다.
const RULES = 8;
// 1~3단계 규칙이 지금과 같은 번호: 접을 진행이 없으면 그대로 이어 간다.
const RULES_SAME13 = new Set([6, 7, RULES]);
// 저장 꼴 v4·v5는 모듈 칸을 mods에, 단계 카드를 본 표시를 stageSeen에 둔다. v5의 mods·stageSeen은 네 단계의 것이다(v4의 것은 접는다). v2·v3도 읽는다.
const SAVE_V = 5;
// 옛 강화 줄 단계를 셀 때의 상한(config MASTERY.maxLevel과 같다: 손댄 저장의 터무니없는 단계)
const MASTERY_MAX_LV = 40;
// 박람회 조건(수출선·강화)이 붙은 규칙 번호. 이보다 앞선 저장의 '박람회 준비 완료'·'2단계 목표' 알림은 지금 조건으로 한 번 더 띄운다
const EXPO_RULES = 5;
// 마디 공개를 알릴 저장을 가르는 번호다. 이보다 낮거나 번호가 없는 저장을 처음 이어 할 때 알린다(firsts의 newrules).
const STEP_RULES = 4;
// 최고 기록은 저장과 따로 둔다(처음부터 다시 해도 남는다)
// v5: 박람회까지의 전체 시간 { time, fest: 그 판의 1단계 시간 | null, at }
const BEST_KEY = 'tuna-camp-best-v5';
// 3단계 대관식까지의 이 기기 최고 기록 { time, expo: 그 판의 박람회 시각 | null, at }
const BEST3_KEY = 'tuna-camp-best3-v1';
// 저장할 때 더미 상한을 넘는 스테이크를 라인마다 이만큼까지 들고 간다(저장이 끝없이 커지지 않게,
// 꽉 찬 더미로 다시 열기를 거듭해도 잘리지 않을 만큼 넉넉히)
const BACKLOG_MAX = 1200;
// 캠프 조 일판을 쓰는 일꾼 이름표다(wireCrew). 서빙 일꾼은 덮밥 일꾼을 산 뒤부터 쓴다.
const CAMP_CREW = ['worker1', 'worker2', 'prep', 'server', 'bowl'];
// pools.item이 늘 만드는 물건 종류(모듈이 pools.addKind로 더한 종류는 pools.extra)
const POOL_KINDS = new Set(['steak', 'gui', 'jeon', 'skewer', 'sushi', 'crate', 'otoro', 'sardine']);
// 통계 칸과 그 꼴: n = 세는 수(저장에서 정수로만 받는다), v = 돈·시간(초). 이 차례가 stats의 칸 차례다(저장에도 이 차례로 적힌다).
// 칸을 더할 때는 여기 한 곳에만 적는다(세는 칸인지도 여기서 정한다)
// - 1단계 바탕: caught·gold·sold·stocked·collected·revenue·time. festTime: 축제(1단계 끝)를 연 시각, expoTime: 박람회(2단계 끝)를 연 시각
// - 요리 마당·주문 썰매·금빛 물결. dishes는 창구에서 판 구이, jeongol은 미식가에게 판 덮밥을 센다(저장 열쇠 이름을 지킨다).
//   giants: 해체한 대왕 참치, skewers: 꼬치 판매대에서 판 꼬치
// - 2단계: sushi 판 초밥 접시, shows 해체쇼, tourists 관광객 러시 때 산 손님(…Revenue는 그 매출).
//   masteryLevels는 강화 패드에서 산 단계 수다.
// - 2단계 항구: packed 포장대가 싼 상자, crates 수출선에 실어 보낸 상자, ships 가득 실은 수출선(박람회 조건), shipsMissed 시간이 다 돼
//   덜 싣고 떠난 배, shipRevenue 그 매출
// - 3단계 왕국: sardines 잡은 정어리, bluefin 해체한 참다랑어, otoro 판 대뱃살 접시(otoroRevenue 그 매출),
//   royals 다 받은 왕실 행차(대관식 조건), royalsMissed 덜 받고 돌아간 행차, royalRevenue 행차 매출. coroTime: 대관식(3단계 끝)을 연 시각
const STATS = {
  caught: 'n', gold: 'n', sold: 'n', stocked: 'n', collected: 'v', revenue: 'v', time: 'v', festTime: 'v', expoTime: 'v',
  cooked: 'n', potted: 'n', dishes: 'n', jeongol: 'n', gourmets: 'n', gourmetsMissed: 'n', orders: 'n', ordersMissed: 'n', dishRevenue: 'v', orderRevenue: 'v',
  tides: 'n', giants: 'n', skewers: 'n', sushi: 'n', sushiRevenue: 'v', shows: 'n', showRevenue: 'v', tourists: 'n', masteryLevels: 'n',
  packed: 'n', crates: 'n', ships: 'n', shipsMissed: 'n', shipRevenue: 'v',
  sardines: 'n', bluefin: 'n', otoro: 'n', otoroRevenue: 'v', royals: 'n', royalsMissed: 'n', royalRevenue: 'v', coroTime: 'v',
  // 대왕 고래(3단계부터, whale.js). whales는 줄다리기에서 이긴 고래, whaleGolds는 그 가운데 황금 고래, whaleMisses는 돌아간 고래를 센다.
  whales: 'n', whaleGolds: 'n', whaleMisses: 'n',
  // 4단계는 끝 조건과 단계 끝 시각을 통계에 더한다(stages.js FINALE_STATS).
  // 옛 4~6단계 저장은 3단계 끝으로 접고 지금 표에 없는 통계는 읽지 않는다.
  ...FINALE_STATS,
};
const STAT_KEYS = Object.keys(STATS);
// 세는 통계(정수로만 받는다). 나머지는 시간(초)과 돈
const COUNT_STATS = new Set(STAT_KEYS.filter((k) => STATS[k] === 'n'));
// 단계 끝 시각은 그 단계를 끝낸 순간에 적는다.
const LATE_STATS = new Set(['festTime', 'expoTime', 'coroTime', ...STAGES.filter((S) => S.n >= 4).map((S) => S.timeStat)]);
// 단계 끝 해금(1단계 축제부터 4단계 개장의 밤까지): 돈 말고 조건(needs)이 붙고, 사면 celebrate가 팡파르·불꽃·긴 진동을 건다.
// 안내 말(stage·name: 마디를 다 지은 알림, head: 목표 띠·잠긴 패드의 머리말, ready…: 조건을 다 채운 순간의 알림과 그 firsts 이름)과
// waivable은 옛 저장의 조건 면제(prepWaived)를 적용할지 정한다. 축제에만 붙는다.
const FINALE = {
  festival: { stage: '1단계', name: '축제', head: '축제 준비', readyKey: 'needs', readyTitle: '축제 준비 완료!', readySub: '이제 축제를 열 수 있어요', waivable: true },
  expo: { stage: '2단계', name: '박람회', head: '박람회 준비', readyKey: 'needs-expo', readyTitle: '박람회 준비 완료!', readySub: '이제 박람회를 열 수 있어요', waivable: false },
  coronation: { stage: '3단계', name: '대관식', head: '대관식 준비', readyKey: 'needs-coro', readyTitle: '대관식 준비 완료!', readySub: '이제 대관식을 열 수 있어요', waivable: false },
  // 4단계 끝(개장의 밤)은 단계 표의 fest에서 짓는다. 준비 완료 알림 열쇠는 needs-<단계 열쇠>다.
  ...Object.fromEntries(
    STAGES.filter((S) => S.n >= 4).map((S) => [S.finale, { stage: `${S.n}단계`, name: S.fest, head: `${S.fest} 준비`, readyKey: `needs-${S.key}`, readyTitle: `${S.fest} 준비 완료!`, readySub: `이제 ${S.fest}${objJosa(S.fest)} 열 수 있어요`, waivable: false }]),
  ),
};
const FINALES = Object.keys(FINALE);
// 단계 끝 조건(needs)의 칸: 통계 이름과 안내에 쓰는 말 mastery는 통계가 아니라 강화 패드 단계의 합이다(needValue)
const NEED_LABEL = { gourmets: '미식가', orders: '주문', sushi: '초밥', shows: '해체쇼', ships: '수출선', mastery: '강화', otoro: '대뱃살', royals: '왕실 만족', ...Object.fromEntries(Object.entries(NEED_WORDS).map(([k, w]) => [k, w[0]])) };
// 조건을 말로 풀 때 숫자 뒤에 붙이는 말('미식가 6명 · 주문 3번'). 모르는 칸은 숫자만
const NEED_UNIT = { gourmets: '명', orders: '번', sushi: '접시', shows: '번', ships: '척', mastery: '단계', otoro: '접시', royals: '번', ...Object.fromEntries(Object.entries(NEED_WORDS).map(([k, w]) => [k, w[1]])) };
// 조건 칸 하나를 말로 쓴다('미식가 6명').
const needWord = (k, v) => `${NEED_LABEL[k] || k} ${v}${NEED_UNIT[k] || ''}`;
// 한 번만 띄우는 안내의 단계 이름(저장의 firsts). 모르는 이름은 불러올 때 버린다
// choice: 살 것이 여럿 생긴 첫 순간의 한 줄, goal: 튜토리얼 뒤 '목표: 참치 축제!', gold1·gold2: 황금 참치 알림(두 번만),
// giant: 대왕 참치를 처음 해체했다(그 뒤로는 안내 띠를 작게)
// 2단계: stage2 '부두 시장' 첫 알림, m1·m2 초밥 바 첫 안내, show1 첫 해체쇼, needs-expo 박람회 조건을 다 채운 알림,
// goal2 시장을 산 뒤 '2단계 목표: 참치 박람회!'. newrules: 옛 규칙 저장을 처음 이어 할 때의 새 규칙 알림.
// 옛 저장의 firsts 열쇠 stage3·stage3back을 지킨다.
// stage3pad는 참치 왕국 문 패드가 떴다는 알림이다.
// mastery: 강화 패드에서 처음 한 단계를 산 알림('사라지지 않아요')
// ship1 수출선이 처음 댄 알림(항구)
// 3단계: goal3 왕국을 연 뒤 '3단계 목표: 대관식!', needs-coro 대관식 조건을 다 채운 알림, s1·s2·s3 왕국 첫 안내(그물 발판 → 가두리 먹이 → 해체 발판)
const FIRSTS = ['orders', 'yard', 'k1', 'k2', 'k3', 'p1', 'p2', 'gourmet', 'needs', 'choice', 'goal', 'gold1', 'gold2', 'giant', 'stage2', 'stage2wait', 'm1', 'm2', 'show1', 'needs-expo', 'goal2', 'newrules', 'stage3', 'stage3pad', 'mastery', 'ship1', 'goal3', 'needs-coro', 's1', 's2', 's3', 'stage3back',
  // aim: 겨눔 고리에 처음 딱 맞췄다(작살, 그 뒤로는 한 줄 안내를 띄우지 않는다)
  'aim',
  // lane: 다리 얼음길을 처음 밟은 알림
  'lane',
  // tour1: 첫 관광 썰매(그 뒤로는 짧은 배너)
  'tour1',
  // 4단계(stages.js LAND_FIRSTS·LAND_TEACH)는 문 패드 알림(stage4pad), 단계 목표(goal4), 끝 조건을 다 채운 알림(needs-land)과 모듈의 첫 안내를 적는다.
  ...LAND_FIRSTS,
  ...LAND_TEACH,
  // whale1: 처음 온 대왕 고래의 큰 글씨 안내('물기둥이 솟는 발판으로 달려가요'). 밧줄을 한 번 걸면 끝(whale.js)
  'whale1',
  // spill은 해체쇼 고기가 덜 찬 더미로 쏟아진다는 한 번 알림이다(giant.js).
  'spill',
  // tier3는 안내 띠가 처음 캠프 쪽 가게의 왕실 등급을 권할 때의 알림이다.
  'tier3',
  // pickStand: 집는 칸을 걸어서 지나간 첫 순간의 '잠깐 서면 실려요' 알림(interact)
  'pickStand',
  // 1~3단계의 작은 재미: 꼬마 왕자(prince.js)와 낮잠 물범(seal.js)이 처음 나온 순간의 한 줄
  'prince1', 'seal1'];
// 3단계 왕실 등급 패드는 config의 TIERS에서 왕실 줄을 읽는다. 안내 띠가 처음 이 가운데 하나를 권하면 tier3 알림을 띄운다.
const ROYAL_TIER_IDS = Object.values(TIERS.find((t) => t.key === 'royal').ids);
// 해금 알림에 붙이는 한 줄. 설명은 패드 위에서 이미 읽었으니, 사자마자 새로 할 일이 생기는 것만 적는다
// 방향은 화면 기준(위·아래·왼쪽·오른쪽)으로 말한다: 화면 위쪽이 북쪽쯤이라 '북동쪽'보다 '오른쪽 위'가 바로 읽힌다
const UNLOCK_SUB = {
  sled: '빈 썰매는 타고 달려요',
  expand1: '새 마당에 2번 판매대가 섰어요',
  netA: '발판을 밟아 보세요',
  lineB: '로봇팔 2호가 참치를 대 줘요',
  orders: '썰매가 곧 와요',
  skewerA: '스테이크를 올리면 꼬치가 돼요',
  skewerB: '홍보 깃발을 보고 손님이 더 자주 와요',
  // 요리 마당·요리사·덮밥 솥을 사자마자 할 일을 알려 준다.
  yard: '그릴에 스테이크를 넣고 발판에서 구워요',
  cook: '구워서 나르는 건 맡겨요 · 그릴에 스테이크만 채워요',
  pot: '구이를 솥에 올려요 · 기계도 다 빨라졌어요',
  market: '부두를 따라 오른쪽으로 가요',
  sushi: '재료 칸에 스테이크를 놓아요',
  // 대왕 참치는 작살 발판에서 잡는다(무대에서 기다리면 안 온다)
  stage: '대왕 참치를 잡으면 무대에서 쇼를 해요',
  chef: '두 판매대 꼬치 값도 절반 더 받아요',
  lineC: '일꾼들이 스테이크를 나눠 날라 줘요',
  harpoon2: '작살 발판에 다시 서 보세요 · 로봇팔도 빨라졌어요',
  tour: '관광 썰매가 곧 와요',
  // 2단계 항구
  harbor: '시장 북쪽 부두로 가요 · 쟁반에 스테이크를 놓아요',
  ship: '수출선이 곧 와요 · 포장 일꾼도 왔어요',
  crane: '크레인이 실어 줘요 · 캠프 일꾼이 더 많이 들어요',
  // 3단계 왕국
  kingdom: '임금님의 섬나라가 떠올랐어요 · 왼쪽 다리로 가요',
  sardine: '발판을 밟아 정어리를 잡아요',
  pen: '정어리를 가두리 먹이 칸에 놓아요',
  omakase: '해체 발판에 서서 대뱃살을 썰어요',
  // 섬 일손이 맡는 일과 손으로 할 일을 알린다. 새 가두리는 먹이 칸이 비어 있다(먹이 일꾼 전에는 손으로 채운다)
  cutter: '장인이 대뱃살을 썰어요 · 새 가두리도 먹여요',
  royal: `임금님이 곧 와요 · ${ECON.coronationNeeds.royals}번 만족하면 왕관!`,
  boat: '일꾼이 가두리를 먹여요 · 섬 일이 저절로 돌아요',
  dogsled: `이제 ${ECON.kingdom.carryBag4}개 들고 더 빨리 달려요`,
  // 화물 썰매부터 종류를 섞어 싣는다.
  sled3: '이제 여러 종류를 한 번에 실어요',
  goldnet: '금빛 물결 때는 혼자 던져요 · 레이저도 빨라졌어요',
  // 3단계 왕실 등급(네 설비 한 번에): 값이 오르고 그 설비 돈다발이 금고가 된다(royal.js)
  royalport: '값이 다 올랐어요 · 돈이 저절로 들어와요',
};
// 큰 글씨로 띄우는 안내(처음 배우는 순간들): 튜토리얼 네 단계와 새 설비의 첫 안내, 첫 패드를 살 때(buy1)
// 4단계 모듈의 첫 안내도 왕실 행차(royal1)처럼 크게 띄운다(LAND_TEACH).
// 처음 온 대왕 고래(whale1)도 크게
const TEACH = new Set(['tut0', 'tut1', 'tut2', 'tut3', 'buy1', 'orders', 'k1', 'k2', 'k3', 'p1', 'p2', 'giant1', 'm1', 'm2', 's1', 's2', 's3', 'royal1', ...LAND_TEACH, 'whale1']);
// 주방 안내(k1~p2)는 요리 마당에 들어서야 뜨고(z YARD_IN 이상), 더미를 다녀오는 동안(z YARD_KEEP 이상)은 그대로 둔다
const YARD_IN = 9.5;
const YARD_KEEP = 4.5;
// 설비의 첫 안내(요리 마당 k1~p2, 시장 m1·m2)는 그 자리에 들어선 처음 이만큼(초)은 살 수 있는 패드가 있어도 띄운다.
// 살 돈이 있는 사람도 처음 쓰는 법을 보게 한다.
const STATION_TEACH = 8;
// 서서 싣기 발밑 고리(interact·drawPickRing)의 마디 수
const PICK_RING_SEGS = 40;
// 할 일 줄(readTodos)을 다시 읽는 초와 줄의 꼴: low 모자라요 · event 사건 · go 할 일 · run 혼자 도는 중(흐리게)
const TODO_EVERY = 0.25;
const TODO_STATES = new Set(['low', 'run', 'event', 'go']);
// 새 마디가 열리면 화면 밖에 뜬 추천 패드를 이만큼(초) 가리킨다.
const PEEK_NEW = 4;
// 대왕 고래 줄다리기의 목표 띠 열쇠(whale.js step): 화살표를 바닥 고리 안에 작게 둔다(updateGoal)
const WHALE_TUG_STEPS = new Set(['whale-pull', 'whale-tell', 'whale-let']);
// 돈이 모자란 채 이만큼(초) 가만히 있으면 추천 패드를 가리키고, HINT_IDLE부터는 봇이 고른 할 일(HINTS)을 가리킨다
const IDLE_PEEK = 2.5;
const HINT_IDLE = 5;
// 자동 화질 조절(watchPerf): 90프레임 평균 간격이 PERF_SLOW초를 넘으면 한 계단 내리고, PERF_GOOD초 안쪽이 PERF_UP_S초 이어지면
// 한 계단 되돌린다(사이의 띠가 오르내림을 막는다). 같은 창의 JS(update + render)가 자르지 않은 간격 평균의 PERF_CPU 넘게면 CPU 쪽 느림이다:
// AO·블룸·렌더 배율은 CPU를 줄이지 않으니 건드리지 않고 CPU를 줄이는 마지막 단계만 쓴다
const PERF_SLOW = 1 / 38;
const PERF_GOOD = 1 / 50;
const PERF_UP_S = 20;
const PERF_UP_TRIES = 3;
const PERF_CPU = 0.75;
// 가만히 서 있으면 봇이 고른 다음 할 일을 이 문구로 알려 준다
const HINTS = {
  net: '그물 발판을 밟아요',
  heap: '스테이크를 날라요',
  table: '판매대에 올려요',
  harpoon: '작살로 참치를 잡아요',
  cash: '돈다발을 챙겨요',
  order: '주문 썰매에 실어요',
  orderPick: '주문에 실을 것을 챙겨요',
  grillIn: '스테이크를 그릴에 넣어요',
  cookSpot: '그릴 뒤 발판에서 구워요',
  gui: '구이를 챙겨요',
  dinerGui: '구이를 창구에 올려요',
  potIn: '구이를 덮밥 솥에 올려요',
  jeongol: '덮밥을 챙겨요',
  dinerJeon: '덮밥을 창구에 올려요',
  tide: '금빛 물결! 그물을 밟아요',
  giant: '대왕 참치! 작살 발판으로',
  sushiIn: '스테이크를 초밥 재료 칸에',
  sushiSpot: '도마 발판에 서서 썰어요',
  packIn: '스테이크를 포장대에 놓아요',
  crate: '상자를 챙겨요',
  crateBack: '남는 상자를 선반에 놓아요',
  ship: '상자를 수출선에 실어요',
  // 3단계 왕국
  sardineNet: '정어리 그물 발판을 밟아요',
  sardineBox: '정어리 상자에서 정어리를 들어요',
  feed: '정어리를 가두리 먹이 칸에 놓아요',
  cut: '해체 발판에 서서 대뱃살을 썰어요',
  // 섬에 있으면 행차 안내(royalStep)가 먼저 뜬다. 섬 밖에서도 대관식에 왕실 만족이 모자란 동안은 royalStep이 섬으로 부른다:
  // 이 줄은 그 뒤(덤으로 오는 행차) 캠프 쪽에서 가만히 있을 때만
  royal: '왕실 행차! 섬으로 가요',
  jeonBack: '남는 덮밥을 솥 선반에 놓아요',
  // 작은 재미
  coins: '동전을 따라가요',
  prince: '꼬마 왕자를 데려와요',
};
const media = (q) => {
  try {
    return !!(window.matchMedia && window.matchMedia(q).matches);
  } catch {
    return false;
  }
};
const _v = new THREE.Vector3();
// 카메라 과녁 범위(매 프레임 다시 채운다)
const _cb = { x0: 0, x1: 0, z0: 0, z1: 0 };
// 구경꾼 무리: 동쪽 눈밭에 줄지어 서서 캠프를 보고 환호한다(덩어리마다 몇 줄 몇 칸으로 선다)
// 0번 덩어리: 1번 판매대 줄 뒤(북쪽), 1번 덩어리: 두 판매대 사이(홍보 깃발 해금 때)
// 2번 덩어리: 2번 판매대 줄 남쪽(2번 판매대를 열 때), 3번 덩어리: 식당 창구 줄 남쪽(요리 마당을 열면 2번이 옮겨 간다)
// 0번 덩어리는 1번 판매대 손님 세 줄(가장 북쪽 줄 z -3.92)에서 한 걸음 띄워 그 북쪽에 선다(맨 뒷줄도 해안에서 0.7 넘게 안쪽).
// 1번 덩어리는 주문 썰매 길(z 1.2~2.3)을 비켜 그 남쪽에서 시작하고(세 줄, 36명), 2번 판매대 손님 줄(가장 북쪽 줄 z 5.68) 앞에서 끝난다.
// 2번 덩어리 자리에는 요리 마당을 열면 식당 손님 줄이 선다: 그래서 그때 3번 자리로 옮긴다
// 줄 간격은 키의 0.8배쯤: 45°로 내려다봐도 앞줄이 뒷줄의 몸통을 가리지 않는다
// (더 촘촘하면 모자만 보여서 사람이 아니라 공 무더기로 읽힌다)
const CROWD_BLOCKS = [
  { x0: 5.2, z0: -4.95, cols: 13, rows: 4, dx: 0.9, dz: -1.04, look: [0.5, -1.5] },
  { x0: 5.75, z0: 2.85, cols: 12, rows: 3, dx: 0.9, dz: 0.98, look: [0.5, 2.5] },
  { x0: 5.3, z0: 11.3, cols: 13, rows: 3, dx: 0.9, dz: 1.14, look: [0.5, 8.0] },
  { x0: 6.9, z0: 15.3, cols: 13, rows: 3, dx: 0.8, dz: 1.14, look: [0.5, 12.3] },
  // 4번: 축제 때 0번 덩어리가 옮겨 가는 자리(초밥 바 손님 줄 북쪽, 시장 동쪽 밖 눈밭).
  // 5번: 해체쇼 무대를 지으면 모이는 부두 남쪽 한 줄. 무대 전에는 비워 둔다: 이 줄의 머리가 부두 패드 값표를 가린다.
  // 화면 위쪽이 북북동이라 머리는 동쪽으로 기울어 보인다: 강철 작살 패드(x 9.2~)에 닿지 않게 x 9 안쪽에 선다
  { x0: 31.7, z0: -6.95, cols: 11, rows: 2, dx: 0.9, dz: -0.98, look: [29.5, -5.4] },
  { x0: 4.95, z0: -4.92, cols: 7, rows: 1, dx: 0.67, dz: -1, look: [7.6, -9.4] },
];
// 축제 때 4번 자리로 옮겨 가는 머릿수, 해체쇼 무대 구경꾼 수(5번)
const CROWD_MARKET = [22, 7];
// 2번 판매대 남쪽 구경꾼 수(요리 마당을 열면 이만큼 3번 자리로 옮긴다)
const CROWD_TABLE_B = 39;
// 4단계 문을 산 뒤의 구경꾼 수: 공원을 그릴 몫을 남긴다(addCrowd·trimCrowd)
const CROWD_LATE = 20;
// 한꺼번에 여러 패드가 열리면 이 간격으로 하나씩 튀어나온다(초)
const PAD_STAGGER = 0.12;
// 1~3단계는 불꽃을 본 뒤 완성 카드가 뜰 때까지 벽시계로 잰다.
// 4단계는 cardSpec.delay를 게임 시계로 잰다(cardTick). 메뉴나 숨은 탭에서 연출이 멈추면 카드도 기다린다.
const FINALE_DELAY = 3800;
// 큰 사건(왕실 행차·대왕 고래·4단계 모듈의 사건)이 끝나면 게임 시계로 이만큼(초) 쉰다(eventBusy).
// 쉬는 시간을 잴 때 난수를 쓰지 않는다.
const EVENT_REST = 25;
// 4단계 모듈 열쇠 → 그 사건의 HUD 딱지 열쇠(ui.js STATUS의 ev4)
const EV_CHIP = Object.fromEntries(STAGES.filter((S) => S.n >= 4).map((S) => [S.key, `ev${S.n}`]));
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _v3 = new THREE.Vector3();
const _box = new THREE.Box3();
// 물건의 덩치: 키 0.7, 반지름 0.35가 넘으면 { x, z, r }, 아니면 null(소품·고리·발판)
function heft(obj) {
  obj.updateWorldMatrix(true, false);
  _box.setFromObject(obj);
  if (_box.isEmpty() || _box.max.y - _box.min.y < 0.7) return null;
  const r = Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z) / 2;
  return r < 0.35 ? null : { x: (_box.min.x + _box.max.x) / 2, z: (_box.min.z + _box.max.z) / 2, r: Math.min(3.2, r) };
}
const rect = (r) => [r.x0, r.x1, r.z0, r.z1];
// 값에 따른 반응 단계(pads.js·audio.js와 같은 금): $1,000 미만 0, $4,000 미만 1, 그 위 2
const TIER_SHAKE = [0.4, 0.5, 0.6];
const TIER_BUZZ = [20, [25, 30, 25], [30, 40, 30, 40, 60]];

// 저장의 강화 줄 칸에 돈을 쓴 적이 있나. 저장은 안 산 줄도 { lv: 0, paid: 0 }으로 적으니, 칸이 있다는 것만으로는 그 단계에 간 판이 아니다
const trackUsed = (m) => !!m && typeof m === 'object' && (saveNum(m.lv) >= 1 || saveNum(m.paid) >= 1);

export class Game {
  constructor(canvas, opts = {}) {
    // 1~3단계 판도 섬 없는 지도에서 시작한다. 같은 페이지에서 판을 다시 지어도 앞 판의 섬이 남지 않게 한다.
    setIsland(false);
    this.canvas = canvas;
    this.opts = opts;
    const coarse = media('(pointer: coarse)');
    this.mobile = coarse || Math.min(window.innerWidth, window.innerHeight) < 600;
    this.reduceMotion = media('(prefers-reduced-motion: reduce)');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // 그림자 패스에서 화면(+여유) 밖 물체를 뺀다(fx.js)
    cullShadows(this.renderer);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = opts.noFx ? THREE.NeutralToneMapping : THREE.NoToneMapping;
    this.maxDpr = opts.dpr || 2;
    this.scene = new THREE.Scene();
    // 행렬은 render()가 한 번 갱신한다. 렌더러가 이 장면을 그릴 때마다(RenderPass 등) 수백 개 대리 객체를 다시 훑지 않게.
    // 화면에 그리는 길은 전부 render()를 지나고(멈춤 화면 포함), 해와 해 과녁도 장면 안에 있어 그림자 카메라까지 같이 맞는다.
    // update() 중에 월드 행렬을 읽는 곳(attach, updateWorldMatrix)은 스스로 갱신한다. 카메라는 장면 밖이라 three가 따로 갱신한다
    this.scene.matrixWorldAutoUpdate = false;
    // 바뀐 물체의 행렬만 다시 짠다. 결과는 three가 짠 값과 같다(fx.js cacheMatrices).
    cacheMatrices();
    // 모든 재질이 함께 쓰는 명암·테두리 빛·안개·등불(render/shade.js). 첫 재질이 컴파일되기 전에 건다
    installShade();
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 1, 220);
    this.camForward = new THREE.Vector3(-Math.sin(CAMERA.yaw), 0, -Math.cos(CAMERA.yaw));
    this.camRight = new THREE.Vector3(Math.cos(CAMERA.yaw), 0, -Math.sin(CAMERA.yaw));
    this.camTarget = new THREE.Vector3(LAYOUT.playerStart[0], DECK_Y, LAYOUT.playerStart[1]);
    this.camDist = 30;
    // 메뉴의 화면 거리: camNear면 '가까이'. camZoom은 지금 거리 배율(바꾸면 그쪽으로 미끄러진다)
    this.camNear = false;
    this.camZoom = 1;

    this.people = new People(this.scene, { mobile: this.mobile });
    this.tweens = new Tweens();
    this.particles = new Particles(this.scene);
    this.ripples = new Ripples(this.scene);
    // 걷기를 대신 맡은 것(setPilot)과, 그리기 직전에 부르는 것들(바다의 물고기 묶음 등)
    this.pilot = null;
    this.drawHooks = [];
    this.audio = new Sound();
    this.ui = new UI(this);
    this.input = new Input(canvas, this.ui);
    this.input.onFirst = () => this.audio.init();
    this.pools = new Pools(this);
    this.obstacles = [];

    this.money = 0;
    this.unlocked = new Set();
    // 이 접속에서 산 해금의 순서와 시각(측정 칸). 저장하지 않는다:
    // 불러온 판의 해금은 시각 없이(null) 붙는다
    this.unlockLog = [];
    // 이번 접속에서 사서(연출과 함께) 연 해금의 게임 시각(4단계 문 뒤 첫 안내: stages.js doorAge). 저장하지 않는다(불러온 판·건너뛰기는 없다)
    this.boughtAt = new Map();
    // 요리 마당·주문·물때·시장·항구 모듈은 이 칸들을 ++/+=로 센다: 처음부터 숫자여야 한다
    this.stats = {};
    for (const k of STAT_KEYS) if (!LATE_STATS.has(k)) this.stats[k] = 0;
    this.tut = 0;
    this.finale = false;
    this.finaleSeen = false;
    // 박람회를 연 순간 이 기기의 최고 기록을 새로 썼는지(2단계 완성 카드가 알린다)
    this.newRecord = false;
    // 판 이름표는 완주 수(addFinal)에 같은 판을 한 번만 세는 데 쓴다.
    // taint: 봇이나 디버그 손잡이를 쓴 판. legacy: 옛 규칙의 저장에서 이어 온 판
    this.run = { id: newRunId(), taint: false, legacy: false };
    // 요리 마당·주문 썰매·금빛 물결은 그 해금을 살 때부터 생긴다.
    this.kitchen = null;
    this.orders = null;
    this.tide = null;
    // 대왕 참치는 로봇팔을 산 뒤부터 온다(작살이 놀기 시작하는 때)
    this.giant = null;
    // 2단계 부두 시장(부두 시장을 사기 전까지 없다)
    this.market = null;
    // 2단계 항구(항구를 사기 전까지 없다)
    this.harbor = null;
    // 3단계 참치 왕국(문 패드 '참치 왕국'을 사기 전까지 없다). coroDone: 대관식(3단계 끝)을 열었다, coroSeen: 그 완성 카드를 봤다
    this.kingdom = null;
    // 대왕 고래(whale.js): 왕국을 열 때(사거나 불러온 판) quiet 안에서 짓는다. 그 전에는 없다(1·2단계 판·난수 차례 그대로)
    this.whale = null;
    this.coroDone = false;
    this.coroSeen = false;
    this.newRecord3 = false;
    // 나눔 일꾼은 hauler 해금을 사면 짓는다(hauler.js).
    this.hauler = null;
    // 이름표(label) → 일꾼(helpers.js Helper가 지을 때 스스로 적는다). game.helperJobs·승진이 이름표로 찾는다
    this.crew = new Map();
    // 캠프 조 일판을 마지막으로 짠 설비 모양(wireCrew: 바뀔 때만 다시 짠다)
    this.crewSig = '';
    // 4단계 모듈(stages.js에 등록된 것). 문을 사면 지어진다: { land }. lateDone[4]: 그 단계의 끝을 열었다, lateSeen[4]: 그 카드를 봤다
    this.mods = {};
    this.modArr = [];
    // 큰 사건 돌림(eventBusy): 지금 와 있는 큰 사건의 열쇠('royal'·'whale'·모듈 열쇠, 없으면 null)와 마지막으로 끝난 큰 사건
    // { key, at: 끝난 게임 시각 }(trackEvents가 적는다. 그 뒤 EVENT_REST초는 다른 큰 사건이 쉰다. 저장 events.restIn·restKey)
    this.eventNow = null;
    this.eventEnd = { key: null, at: -Infinity };
    // 게임 시계로 기다리는 4단계 완성 카드 [{ n: 단계, at: 띄울 게임 시각 }](celebrate가 걸고 cardTick이 띄운다. 저장하지 않는다:
    // 카드를 보기 전에 닫은 판은 다시 열 때 begin이 띄운다)
    this.cardsDue = [];
    // 작은 사건 창구(on·emit): 모듈이 core 파일을 고치지 않고 듣는다. 듣는 쪽은 그림만 짓는다면 quiet 안에서(1~3단계 난수 차례)
    this.listeners = {};
    initUpgradeLook(this);
    // upgradelook 뒤에 듣는다: 새 띠·장식이 선 뒤에 그 자리를 비춘다
    this.showoff = new Showoff(this);
    // 시작 화면 금빛 참치(끝까지 간 판 수만큼: titletunas.js)
    bootTitleTunas(this);
    // 단계 모듈의 static boot(game): 문을 사기 전의 예고물을 위해 사건을 듣는다
    for (const Cls of STAGE_MODS.values()) if (Cls.boot) Cls.boot(this);
    this.lateDone = {};
    this.lateSeen = {};
    // 참치 왕 차림(왕홀: 4단계 끝을 열면, outfit.js)
    this.outfit = new Outfit(this);
    // 옛 4~6단계 저장을 3단계 끝으로 접었나(restore가 정한다: 그 판의 첫 알림·검사용) { ids, refund }
    this.folded = null;
    // 4.1 전에 없앤 해금의 값을 돌려받았나(restore가 정한다: begin의 알림·검사용) { ids, refund }
    this.retired = null;
    // 4단계 기록이 이번 판에 새로 섰나(카드 머리글): { 4: { total, split } }
    this.newRecords = {};
    // 옛 v2 저장에서 황금 레이저까지 산 판은 축제 조건(미식가·주문)을 면제한다: 끝을 한 걸음 앞둔 사람을 막지 않게
    this.prepWaived = false;
    // 한 번만 띄우는 안내를 끝낸 단계(저장한다: 다시 열어도 같은 안내가 또 뜨지 않게)
    this.firsts = new Set();
    // 지난 1분 매출 [{ t, v }](분당 $ 표시). 저장하지 않고 접속마다 새로 잰다: rateT0가 이번 접속을 시작한 게임 시각
    this.revenueLog = [];
    this.rateT0 = 0;
    this.statusT = 0;
    // 다른 종류를 든 채 더미 칸에 머문 시간("한 종류만" 말풍선은 0.4초 뒤에: 지나가기만 하면 깜빡이지 않게)
    this.mixT = 0;
    // 받는 곳 칸에 그곳이 안 받는 것을 들고 선 시간(0.4초 뒤에 말풍선)
    this.refuseT = 0;
    this.fullT = 0;
    // 지금은 못 집는 곳(솥 선반: 창구가 꽉 찼다)에 선 시간(0.4초 뒤에 말풍선)
    this.holdT = 0;
    // 서서 싣기: 지금 선 집는 칸(zone 객체)과 그 칸에 서 있은 초, 집는 칸을 걸어서 지난 초(한 번 안내), 발밑 채움 고리(처음 쓸 때 짓는다)
    this.pickZone = null;
    this.pickT = 0;
    this.passT = 0;
    this.pickRing = null;
    // 이 게임 시각(stats.time)까지 목표 화살표가 추천 패드를 가리킨다(새 마디가 막 열렸을 때)
    this.peekUntil = -1;
    // 설비 첫 안내마다 그 자리에서 보낸 초(STATION_TEACH). 저장하지 않는다
    this.teachTs = {};
    // 마디 공개 전 규칙(자유 테크트리)의 저장에서 이어 온 판이면 true(restore가 정한다)
    this.oldRules = false;
    // 추천 패드가 화면에 들어와 멀리서도 이름표를 다는 패드(pads.js)
    this.recLabel = null;
    this.started = false;
    this.paused = false;
    this.saveOk = null;
    this.t = 0;
    this.xferT = 0;
    this.saveT = 0;
    this.goldToastT = -99;
    this.goalPad = null;
    // 지금 마디(stepNow)를 해금 수가 바뀔 때만 다시 센다
    this.stepAt = -1;
    this.stepCur = 1;
    this.payPad = null;
    this.hint = null;
    this.hintT = 0;
    this.idleT = 0;
    this.initPresence();
    this.rumorN = -1;
    this.rumorCfg = null;
    this.frameTimes = [];
    // 같은 90프레임의 JS 시간(update + render)과 자르지 않은 프레임 간격(초): CPU 쪽 느림과 GPU 쪽 느림을 가른다(watchPerf)
    this.frameJs = [];
    this.frameRaw = [];
    // 30Hz 잠금 판정용: 시험 삼아 화질을 내리는 중인지, 화면 제한으로 결론 났는지
    this.perfProbe = null;
    this.perfCapped = false;
    this.perfT = 0;
    // 내린 화질 계단(되돌릴 때 뒤에서부터 하나씩): { kind: 'post' | 'dpr' | 'low', from?, probe? }
    this.perfSteps = [];
    // 되돌리기: 넉넉한 창이 이어진 시간(goodT)이 upNeed초를 넘으면 한 계단 올린다. 올린 뒤 다시 내리면(upFails) upNeed를 두 배로,
    // 세 번이면 더는 올리지 않는다(오르내림이 끝없이 되풀이되지 않게)
    this.goodT = 0;
    this.upNeed = PERF_UP_S;
    this.upFails = 0;
    this.upOpen = false;
    this.perfBound = '';
    this.resizePending = false;
    this.flags = { fast: false, gold: false, turbo: false };

    this.world = buildWorld(this);
    // 시간대(render/mood.js): 단계의 문을 열 때마다 하루가 흘러간다
    this.mood = new Mood(this);
    this.life = aside(() => new Life(this));
    this.juice = aside(() => new Juice(this));
    wireLamps(this);
    Survivor.onStep = (root, phase, size) => this.life.step(root, phase, size);
    // 화면 밖 거르기가 그림자가 떨어지는 자리까지 보도록 해 방향을 알려 준다(fx.js)
    setShadowDir(this.world.sunOffset);
    tunaMaterials(this.world.env);
    // 황금 묶음: 라인 둘의 상자·레일·레이저·그물이 전부 황금으로 찼을 때 + 바다의 황금 참치·로봇팔·작살 몫
    // 2단계 3번 손질대(레일·로봇팔·레이저)와 강철 작살의 황금 참치 몫을 더한다
    this.heroTunas = initHeroTunas(this.scene, 112, 2 * (ECON.tubCap + ECON.hoistCapacity + 1 + ECON.netCatch) + ECON.hoistCapacity + 20);
    // 집게 갈고리(호이스트 트롤리·레이저·가두리)의 대리 객체는 각각 만들고, 재질별 인스턴스 둘로 한꺼번에 그린다.
    // 그리기만 하는 것이라 따로 도는 난수 안에서(fx.js aside, art/machines.js HookBatch)
    this.hookBatch = aside(() => installHookBatch(this.scene));
    // 발자국 발판도 몰아서 그려, 화면의 발판 수와 상관없이 그리기 네 번과 그림자 세 번으로 끝낸다(art/machines.js ButtonBatch).
    this.buttonBatch = aside(() => installButtonBatch(this.scene));
    // 홍보 깃발 넷(장대·구슬·천 둘)도 같은 식으로 층 셋이 그린다(art/props.js makePennant: 깃발을 처음 지을 때 aside 안에서 층을 짓는다)
    this.pennantLayers = installPennantLayers(this.scene);
    this.obstacles.push(...this.world.obstacles);
    this.camp = new Camp(this);
    this.decor = buildDecor(this);
    this.walkRects = [rect(CAMP.base)];
    this.school = new FishSchool(this);
    this.shoal = new Shoal(this, this.mobile ? 260 : 420);
    this.lines = [];
    this.sources = [];
    this.sinks = [];
    // 할 일 줄(단계 모듈의 todo(): 최대 3줄). todoT: 다시 읽기까지 남은 초
    this.todos = [];
    this.todoT = 0;
    this.tables = [];
    this.arms = [];
    this.nets = [];
    // 1~3단계의 작은 재미(썰매 타기·물범·꼬마 왕자·황금 대왕 참치). 끄면 그 넷이 없던 판과 똑같이 돈다
    this.fun = opts.fun !== false;
    this.spots = { key: '', list: [] };
    this.seal = this.fun ? new Seal(this) : null;
    this.camBias = new THREE.Vector2();
    // 시작 화면 구도가 섞인 정도(1: 타이틀 카메라, 0: 플레이 카메라). 시작하면 0으로 미끄러진다
    this.titleK = 1;
    this.helpers = [];
    this.crowd = [];
    this.addLine(0, false);
    this.addTable(0, false);
    this.harpoon = new Harpoon(this, HARPOONS.main, this.lines[0].hoist);
    this.player = new Player(this);
    this.crowdSlots = CROWD_BLOCKS.map(() => 0);
    this.addCrowd(0, 52);
    // 박람회 뒤 마디의 패드와 CORE6_IDS 패드(나눔 일꾼·승진)는 quiet 안에서 짓는다. uuid를 만드는 Math.random이
    // 1·2단계의 난수 차례를 밀지 않아 같은 씨앗의 판이 그대로다.
    this.pads = UNLOCKS.map((d) => (d.step > LAST_STEP2 || CORE6_IDS.has(d.id) ? quietly(() => new Pad(this, d)) : new Pad(this, d)));
    // 해금 id → 패드(pads는 이 뒤로 바뀌지 않고 def는 UNLOCKS의 그 칸이다)
    this.padById = new Map(this.pads.map((p) => [p.def.id, p]));
    // 목표 띠의 남은 조건 줄(needsStrip): 채운 수가 그대로면 지난 글을 그대로 쓴다
    this.strip = { pad: null, needs: null, sig: [], text: '', ratio: 0 };
    // 조건(needs)이 붙은 패드: 조건이 처음 채워진 순간 알림을 띄우려고 들고 있다
    this.needsPads = this.pads.filter((p) => p.def.needs);
    // 사라지지 않는 강화 패드는 해금표 밖에 따로 둔다. 돈 받을 패드 고르기·매 프레임 돌리기·다시 그리기에는 두 목록을 합쳐 쓴다.
    this.mastery = new Mastery(this);
    this.allPads = [...this.pads, ...this.mastery.pads];

    this.arrow = M.makeArrow();
    this.arrow.visible = false;
    this.scene.add(this.arrow);
    const tri = new THREE.Shape();
    tri.moveTo(0, 0.36);
    tri.lineTo(0.26, -0.12);
    tri.lineTo(0, -0.02);
    tri.lineTo(-0.26, -0.12);
    tri.closePath();
    const pg = new THREE.ShapeGeometry(tri);
    pg.rotateX(-Math.PI / 2);
    this.pointer = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: '#ff7a2f', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    this.pointer.renderOrder = 4;
    this.pointer.visible = false;
    this.scene.add(this.pointer);

    this.mood.apply();
    if (!opts.noFx) {
      // 후처리 버퍼는 RGBA16F, 폰의 AO 반해상도 깊이는 R32F다. 그릴 수 없는 형식이면 예외 없이 프레임버퍼만 불완전해져
      // 화면이 까매지므로 미리 확인한다: 16비트도 못 그리면 후처리 없이, 32비트만 못 그리면 AO 반해상도 없이
      const ext = this.renderer.extensions;
      const floatTargets = ext.has('EXT_color_buffer_float');
      try {
        if (!floatTargets && !ext.has('EXT_color_buffer_half_float')) throw new Error('부동소수 렌더 타깃을 지원하지 않음');
        this.post = new PostFX(this.renderer, this.scene, this.camera, { mobile: this.mobile, floatTargets });
      } catch (e) {
        console.warn('후처리를 끄고 진행합니다', e);
        this.post = null;
        this.renderer.toneMapping = THREE.NeutralToneMapping;
      }
    }
    this.autopilot = new Autopilot(this);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.updateCamera(0, true);
  }

  // ───────────── 설비 조립 ─────────────
  addLine(i, animate) {
    const cfg = LINES[i];
    const line = { ...cfg, index: i };
    line.hoist = new Hoist(this, cfg.rail);
    line.laser = new LaserStation(this, line, animate);
    if (this.flags.fast) line.laser.setFast(true);
    if (this.flags.gold) line.laser.setGold(true);
    if (this.flags.turbo) line.laser.setTurbo(true);
    // 3단계 플라즈마 레이저를 산 뒤에 선 라인(불러온 판의 순서)도 같이
    if (this.unlocked.has('plasma')) line.laser.setPlasma(true);
    line.source = { kind: 'steak', zone: ZONES[`heap${cfg.id}`], stack: line.laser.heap, stand: [cfg.heap[0] + HEAP_PAD.hx + 0.5, cfg.heap[1]] };
    // 불러온 판에서 더미에 다 못 올린 스테이크(황금 여부 0/1). 더미에 자리가 나는 대로 레이저에서 마저 나온다
    line.backlog = [];
    line.backlogT = 0;
    this.sources.push(line.source);
    this.lines[i] = line;
    return line;
  }

  addTable(i, animate) {
    const cfg = TABLES[i];
    const t = makeSaleTable();
    t.anchor.position.y += STEAK_H / 2;
    t.root.position.set(cfg.pos[0], DECK_Y, cfg.pos[1]);
    this.scene.add(t.root);
    if (animate) this.popIn(t.root);
    this.obstacles.push({ x0: cfg.pos[0] - 0.62, x1: cfg.pos[0] + 0.62, z0: cfg.pos[1] - 1.8, z1: cfg.pos[1] + 1.8 });
    const cash = new CashPile(this, cfg.cash, ZONES[`cash${cfg.id}`], animate);
    this.zoneDecal(cfg.drop, TX.DECAL.in, animate);
    const shop = new Shop(this, {
      id: cfg.id,
      model: t,
      stackLayout: layouts.grid(3, 1, 1.05, 0, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2),
      capacity: ECON.tableCap,
      queue: { ...cfg.queue, start: [...cfg.queue.start] },
      approachZ: cfg.approachZ,
      spawn: cfg.spawn,
      exit: cfg.exit,
      cash,
      maxQueue: ECON.maxQueue,
      zone: ZONES[`table${cfg.id}`],
      stand: cfg.stand,
    });
    // 울타리 밖 참치 간판(카메라를 본다)
    const sign = makeFishSign(staticTunaGeometry(1), tunaMaterials().body);
    sign.position.set(cfg.pos[0] + 0.55, DECK_Y, cfg.pos[1] - 2.75);
    sign.rotation.y = CAMERA.yaw;
    this.scene.add(sign);
    if (animate) this.popIn(sign);
    const road = addRoad(this.scene, cfg);
    if (animate) {
      road.material = road.material.clone();
      road.material.opacity = 0;
      this.tweens.animate(0.8, (k) => (road.material.opacity = k));
    }
    this.tables[i] = { cfg, model: t, cash, shop, sign, road };
    this.sinks.push(shop);
  }

  // 판매대를 꼬치 판매대로: 손님 쪽에 숯불 화로를 놓고(손님 줄은 한 걸음 물러선다), 올라오는 스테이크를 꼬치로 바꿔 올린다.
  // 진열대에 이미 있던 스테이크도 그 자리에서 꼬치가 된다. 일꾼은 하던 대로 스테이크를 나른다
  upgradeTable(i, animate) {
    const tb = this.tables[i];
    if (!tb || tb.trough) return;
    const [x, z] = tb.cfg.pos;
    const tr = makeGrillTrough(3.0);
    tr.root.position.set(x + 0.8, DECK_Y, z);
    this.scene.add(tr.root);
    if (animate) this.popIn(tr.root);
    tb.trough = tr;
    tb.puffT = Math.random();
    // 화로 연기는 둥근 김 덩이(공용 불티로 내면 흰 네모로 보인다)
    if (!this.troughPuffs) this.troughPuffs = new Puffs(this.scene, 48);
    tb.shop.cfg.queue.start[0] += 0.35;
    tb.shop.cfg.emptyText = '꼬치 구울 스테이크가 없어요';
    tb.shop.cfg.onPaid = (c) => {
      this.stats.sold += c.basket.count;
      this.stats.skewers += c.basket.count;
    };
    const toSkewer = (m) => {
      const s = this.pools.skewer(!!m.userData.gold);
      if (m.parent) {
        m.parent.add(s);
        s.position.copy(m.position);
        s.quaternion.copy(m.quaternion);
      } else this.scene.add(s);
      this.pools.release(m);
      return s;
    };
    tb.shop.setConvert('steak', 'skewer', toSkewer);
    // 양념 꼬치를 이미 샀으면(옛 저장을 불러온 순서 등) 새 화로도 바로 양념을 바른다
    if (this.unlocked.has('sauce')) this.sauceTables(false);
    if (animate) {
      // 진열대가 한꺼번에 꼬치로 바뀌는 순간: 연기와 불티
      _v2.set(x + 0.8, DECK_Y + 1.0, z);
      this.particles.emit(_v2, { count: 40, colors: ['#ffb066', '#ff6a2a', '#fff1d6'], speed: 2.2, up: 3.5, size: 0.09, life: 0.9 });
      this.audio.unlock(1);
    }
  }

  // 양념 꼬치(2단계): 두 화로에 양념 단지가 서고 굽는 꼬치와 진열대 꼬치가 붉게 윤이 난다(값은 priceOf가 올린다)
  sauceTables(animate) {
    glazeSkewers();
    for (const tb of this.tables) {
      const tr = tb.trough;
      if (!tr || tr.sauced) continue;
      tr.sauced = true;
      tr.meatMat.color.set('#a8341c');
      tr.sauce.visible = true;
      if (animate) {
        this.popIn(tr.sauce, 0.5);
        const [x, z] = tb.cfg.pos;
        _v2.set(x + 0.8, DECK_Y + 1.1, z);
        this.particles.emit(_v2, { count: 36, colors: ['#c0391c', '#ff8a5a', '#fff1d6'], speed: 2.0, up: 3.2, size: 0.08, life: 0.9 });
      }
    }
  }

  // 꼬치 화로의 숯이 일렁이고, 가끔 연기가 오른다(진열대에 꼬치가 있을 때 더 자주)
  updateTroughs(dt, t) {
    if (this.troughPuffs) this.troughPuffs.update(dt);
    for (const tb of this.tables) {
      if (!tb.trough) continue;
      tb.trough.setHeat(t);
      tb.puffT -= dt;
      if (tb.puffT > 0) continue;
      tb.puffT = tb.shop.stack.count > 0 ? 0.35 + Math.random() * 0.3 : 0.9 + Math.random() * 0.6;
      const [x, z] = tb.cfg.pos;
      _v2.set(x + 0.8, DECK_Y + 0.95, z + (Math.random() - 0.5) * 2.4);
      this.troughPuffs.emit(_v2, { count: 1, size: 0.12, life: 1.5, up: 1.0, spread: 0.2, color: '#f1ece6' });
      if (Math.random() < 0.35) this.particles.emit(_v2, { count: 1, colors: ['#ffb066', '#ff6a2a'], speed: 0.6, up: 2.2, size: 0.035, life: 0.6, gravity: -1.5 });
    }
  }

  addCrowd(block, n, animate = false) {
    if (this.isLate()) n = Math.min(n, CROWD_LATE - this.crowd.length);
    const B = CROWD_BLOCKS[block];
    for (let k = 0; k < n; k++) {
      const j = this.crowdSlots[block]++;
      if (j >= B.cols * B.rows) break;
      const row = Math.floor(j / B.cols);
      const col = j % B.cols;
      const a = this.people.makeCrowd();
      if (!a) break;
      const x = B.x0 + col * B.dx + (row % 2) * B.dx * 0.5 + (Math.random() - 0.5) * 0.14;
      const z = B.z0 + row * B.dz + (Math.random() - 0.5) * 0.12;
      a.root.position.set(x, DECK_Y, z);
      a.root.rotation.y = Math.atan2(B.look[0] - x, B.look[1] - z) + (Math.random() - 0.5) * 0.3;
      this.scene.add(a.root);
      if (animate) this.popIn(a.root, 0.4 + Math.random() * 0.3);
      // 덩어리 번호를 기억한다: 요리 마당을 열면 2번 덩어리만 골라 옮긴다
      this.crowd.push({ a, t: Math.random() * 14, block });
    }
  }

  // 한 덩어리의 구경꾼을 다른 자리로 옮긴다: 줄어들며 사라졌다가 새 자리에서 튀어나온다(불러온 판은 바로)
  moveCrowd(from, to, n, animate) {
    const gone = this.crowd.filter((c) => c.block === from);
    // 옮길 사람이 없으면(불러온 판에서 이미 새 자리에 세웠다) 새로 세우지 않는다
    if (!gone.length) return;
    this.crowd = this.crowd.filter((c) => c.block !== from);
    if (!animate) {
      for (const c of gone) c.a.dispose();
      this.addCrowd(to, n, false);
      return;
    }
    for (const c of gone) {
      const r = c.a.root;
      const s = r.scale.x;
      this.tweens.animate(0.35, (k) => r.scale.setScalar(Math.max(0.01, s * (1 - k))), { onDone: () => c.a.dispose() });
    }
    this.tweens.animate(0.35, () => {}, { onDone: () => this.addCrowd(to, n, true) });
  }

  // 4단계 문을 산 순간: 공원 터에 선 구경꾼을 비우고, 나머지는 고르게 솎아 CROWD_LATE명만 남기고 그림자를 끈다(공원을 그릴 몫)
  trimCrowd() {
    this.people.batches.crowd.mesh.castShadow = false;
    this.people.batches.crowdFlap.mesh.castShadow = false;
    const rest = this.crowd.filter(({ a: { root: { position: p } } }) => p.x < PARK.x0 || p.x > PARK.x1 || p.z < PARK.z0 || p.z > PARK.z1);
    const n = Math.min(CROWD_LATE, rest.length);
    const keep = new Set(Array.from({ length: n }, (_, i) => rest[Math.floor((i * rest.length) / n)]));
    this.crowd = this.crowd.filter((c) => {
      if (keep.has(c)) return true;
      c.a.dispose();
      return false;
    });
  }

  // 구경꾼 전체 환호(판매·해금 때)
  cheer(share = 1, sec = 1.4) {
    for (const c of this.crowd) if (Math.random() < share) c.a.cheer(sec * (0.7 + Math.random() * 0.6));
  }

  // ───────────── 기본 도구 ─────────────
  addDecal(x, z, w, d, opts) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: TX.zoneTexture(w, d, opts), transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, DECK_Y + 0.018, z);
    m.renderOrder = 1;
    this.scene.add(m);
    return m;
  }

  // 바닥 칸(zone) 그림: 칸 가운데에 칸 크기로 깐다(style: textures.js DECAL). animate면 튀어나온다
  zoneDecal(zone, style, animate = false) {
    const [cx, cz] = zoneCenter(zone);
    const m = this.addDecal(cx, cz, zone.x1 - zone.x0, zone.z1 - zone.z0, style);
    if (animate) this.popIn(m);
    return m;
  }

  // 새로 선 것이 튀어나온다. 덩치 있는 것은 위로 쭉 뽑혔다가 쿵 눌리고(먼지·고리) 출렁이며 자리를 잡고, 작은 것은 통 튄다.
  // 그림만 다르다: 걸리는 시간과 마지막 크기는 같다
  popIn(obj, dur = 0.6) {
    const s = obj.scale.clone();
    const big = !this.ui.headless && heft(obj);
    obj.scale.setScalar(0.01);
    if (!big) {
      this.tweens.animate(dur, (k) => {
        const q = Math.max(0.01, k);
        obj.scale.set(s.x * q, s.y * q, s.z * q);
      }, { ease: ease.outBack });
      return;
    }
    const HIT = 0.3;
    let down = false;
    this.tweens.animate(dur, (k) => {
      let y = 1;
      let w = 1;
      if (k < HIT) {
        const q = ease.outCubic(k / HIT);
        y = 0.01 + 1.29 * q;
        w = 0.01 + 0.77 * q;
      } else if (k < 1) {
        const u = (k - HIT) / (1 - HIT);
        const d = Math.exp(-3.6 * u) * Math.cos(u * 10) * (1 - u * u);
        y = 1 + 0.3 * d;
        w = 1 - 0.22 * d;
        if (!down && u > 0.1) {
          down = true;
          this.juice.land(big.x, big.z, big.r);
        }
      }
      obj.scale.set(s.x * w, s.y * y, s.z * w);
    });
  }

  // 지금 흐를 곡: 배·놀이기구가 정하면(pilot.theme() → [곡, 열기]) 그것, 아니면 지금 단계의 곡.
  // 대왕 참치·대왕 고래·금빛 물결이 와 있는 동안은 북이 붙는다
  playTheme() {
    const own = this.pilot && this.pilot.theme && this.pilot.theme();
    if (own) {
      this.audio.setTheme(own[0], own[1] || 0);
      return;
    }
    const name = this.modArr.length ? 'park' : this.kingdom ? 'kingdom' : this.market ? 'market' : 'camp';
    const hot = (this.whale && this.whale.busy()) || (this.giant && this.giant.active);
    this.audio.setTheme(name, hot ? 0.9 : this.tide && this.tide.active ? 0.5 : 0);
  }

  // 한 방의 무게: 짧은 멈칫(그림 프레임에서만)과 화면이 살짝 다가갔다 돌아오는 것
  punch(stop = 0.05, push = 0.02) {
    if (this.ui.headless || this.reduceMotion) return;
    if (stop) this.hitstop = Math.max(this.hitstop || 0, stop);
    this.push = Math.max(this.push || 0, push);
  }

  // 키만 0에서 자란다(부두 바닥처럼 납작하고 넓은 것: popIn처럼 사방으로 커지면 옆 바닥을 덮으며 튄다)
  riseIn(obj, dur = 0.6) {
    const s = obj.scale.y;
    obj.scale.y = 0.01;
    this.tweens.animate(dur, (k) => (obj.scale.y = Math.max(0.01, s * k)), { ease: ease.outBack });
  }

  splash(x, z, size = 1) {
    this.particles.emit(_v.set(x, 0.05, z), { count: Math.round(16 * size), colors: ['#ffffff', '#e3f7fb', '#a8e6f0'], speed: 2.2 * size, up: 4.6 * size, size: 0.1, life: 0.8, gravity: -11, drag: 0.6, floor: -0.05 });
    this.ripples.spawn(x, z, 1.7 * size, 1.0);
    this.juice.spray(x, z, size);
    this.audio.splash(Math.min(1.4, size), x, z);
  }

  inUnion(x, z) {
    for (const [x0, x1, z0, z1] of this.walkRects) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return true;
    return false;
  }

  walkable(x, z, r) {
    if (!this.inUnion(x, z) || !this.inUnion(x + r, z) || !this.inUnion(x - r, z) || !this.inUnion(x, z + r) || !this.inUnion(x, z - r)) return false;
    for (const o of this.obstacles) {
      if (o.r != null) {
        if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2) return false;
      } else if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return false;
    }
    return true;
  }

  collide(x, z, nx, nz, r) {
    // 장애물 안에 갇혔으면(새 설비가 발밑에 생긴 경우) 빠져나오는 걸 허용
    if (!this.walkable(x, z, r)) return [nx, nz];
    if (this.walkable(nx, nz, r)) return [nx, nz];
    // 막혔으면 멈추지 않고 장애물 겉을 따라 미끄러진다: 가려던 자리를 걸린 장애물 밖 가장 가까운 곳으로 밀어낸다
    // 둥근 통은 둘레를 돌고 상자·기계는 면을 따라가서 비스듬히 닿아도 미끄러진다.
    let px = nx;
    let pz = nz;
    for (let it = 0; it < 3; it++) {
      for (const o of this.obstacles) {
        if (o.r != null) {
          const dx = px - o.x;
          const dz = pz - o.z;
          const d = Math.hypot(dx, dz);
          const need = o.r + r + 0.001;
          if (d < need && d > 1e-5) {
            px = o.x + (dx / d) * need;
            pz = o.z + (dz / d) * need;
          }
        } else if (px > o.x0 - r && px < o.x1 + r && pz > o.z0 - r && pz < o.z1 + r) {
          const l = px - (o.x0 - r);
          const rr = o.x1 + r - px;
          const u = pz - (o.z0 - r);
          const dn = o.z1 + r - pz;
          const m = Math.min(l, rr, u, dn);
          if (m === l) px = o.x0 - r - 0.001;
          else if (m === rr) px = o.x1 + r + 0.001;
          else if (m === u) pz = o.z0 - r - 0.001;
          else pz = o.z1 + r + 0.001;
        }
      }
      if (this.walkable(px, pz, r)) return [px, pz];
    }
    // 울타리(바닥 끝)나 좁은 틈: 축 하나만 살린다
    if (this.walkable(nx, z, r)) return [nx, z];
    if (this.walkable(x, nz, r)) return [x, nz];
    return [x, z];
  }

  // 설비 등급 배율: 그 설비(stand·diner·sushi·port)가 받은 등급(config TIERS)의 값 배율을 다 곱한다. 등급을 하나도 안 받았으면 1
  // (1·2단계 값은 그대로다)
  tierMult(facility) {
    let m = 1;
    for (const t of TIERS) if (this.unlocked.has(t.ids[facility])) m *= t.mult[facility];
    return m;
  }

  // 물건 종류가 속한 설비의 등급 배율(주문 썰매도 같은 값을 쳐 준다): 스테이크·꼬치는 판매대, 구이·덮밥은 식당, 초밥은 초밥 바
  kindTier(kind) {
    return kind === 'steak' || kind === 'skewer' ? this.tierMult('stand') : kind === 'gui' || kind === 'jeon' ? this.tierMult('diner') : kind === 'sushi' ? this.tierMult('sushi') : 1;
  }

  // 판매대의 한 개 값: 스테이크, 꼬치 판매대면 꼬치(황금 레이저는 둘 다에 붙는다)
  priceOf(m) {
    const sk = m.userData.kind === 'skewer';
    let v = sk ? ECON.skewer.price * (m.userData.gold ? ECON.skewer.goldMult : 1) * (this.unlocked.has('sauce') ? ECON.skewer.sauce : 1) : ECON.steakPrice * (m.userData.gold ? ECON.goldMult : 1);
    // 3단계 왕실 판매대(왕국 전에는 없다: 1·2단계 값은 그대로)
    v *= this.tierMult('stand');
    if (this.flags.gold) v *= ECON.premiumMult;
    return Math.round(v);
  }

  // 식당 창구의 한 개 값. userData의 kind·gold만 읽는다(메뉴판은 물건 없이 { userData }만 넘긴다).
  // 양념 비법은 구이·덮밥에만, 황금 레이저는 모든 판매에 붙는다(미식가 팁에는 안 붙는다: 팁은 shop.js가 따로 얹는다)
  // 강화 패드 배율(dishMult)은 구이·덮밥·초밥에 곱한다
  dishPrice(m) {
    for (const md of this.modList()) {
      const v = md.dishPrice ? md.dishPrice(m) : undefined;
      if (v !== undefined) return v;
    }
    const k = m.userData.kind;
    if (k === 'steak' || k === 'skewer') return this.priceOf(m);
    if (k === 'sushi') {
      // 초밥: 황금 레이저만 붙는다(양념 비법은 구이·덮밥 몫)
      let v = ECON.sushi.price * (m.userData.gold ? ECON.sushi.goldMult : 1) * this.dishMult(k);
      v *= this.tierMult('sushi');
      if (this.flags.gold) v *= ECON.premiumMult;
      return Math.round(v);
    }
    if (k === 'otoro') {
      // 3단계 대뱃살: 황금 레이저·대뱃살 강화가 붙는다
      let v = ECON.kingdom.price * (m.userData.gold ? ECON.kingdom.goldMult : 1) * this.dishMult(k);
      if (this.flags.gold) v *= ECON.premiumMult;
      return Math.round(v);
    }
    const E = k === 'jeon' ? ECON.jeon : ECON.gui;
    let v = E.price * (m.userData.gold ? E.goldMult : 1) * this.dishMult(k);
    if (this.unlocked.has('recipe')) v *= ECON.recipeMult;
    v *= this.tierMult('diner');
    if (this.flags.gold) v *= ECON.premiumMult;
    return Math.round(v);
  }

  // 큰 사건의 보상(왕실 행차·대왕 고래의 보물): 4단계부터는 지금 수입 minutes분어치로 커진다. 바탕값의 ECON.rewardCap배를 넘지 않는다
  rateReward(base, minutes, mult = 1) {
    if (!this.isLate()) return base;
    return Math.round(Math.min(base * ECON.rewardCap, Math.max(base, this.rate(false) * minutes)) * mult);
  }

  // 요리 값에 붙는 강화 배율은 구이(gui)·덮밥(jeon)·초밥(sushi)마다 1 + 단계 × MASTERY.step이다. 다른 종류는 1이다.
  // 요리 값을 매기는 곳은 다 이것을 곱한다(dishPrice: 식당 창구·초밥 바·메뉴판, gourmetTip: 미식가 팁, orders.js itemBase: 주문 썰매)
  dishMult(kind) {
    return this.mastery ? this.mastery.mult(kind) : 1;
  }

  // 미식가가 덮밥 값에 얹는 팁에는 덮밥 강화와 왕실 식당 배율만 붙는다.
  gourmetTip() {
    return Math.round(ECON.jeon.gourmetTip * this.dishMult('jeon') * this.tierMult('diner'));
  }

  // 그물이 참치를 건질 때(net.js) 황금일 확률: 금빛 물결 동안만 높다
  goldChanceNet() {
    const base = this.tide && this.tide.active ? ECON.tide.goldChance : ECON.goldChance;
    // 3단계 황금 그물은 큰 그물 둘의 황금 확률을 올린다. 금빛 물결 때도 곱하되 거의 다 황금이 되지 않게 goldnet.cap에서 막는다.
    return this.unlocked.has('goldnet') ? Math.min(ECON.kingdom.goldnet.cap, base * ECON.kingdom.goldnet.goldMult) : base;
  }

  // 매출은 전부 여기로 모은다(판매대·식당 창구·미식가·주문 썰매). 분당 $ 표시가 같은 기록을 읽는다
  addRevenue(v) {
    this.stats.revenue += v;
    this.revenueLog.push({ t: this.stats.time, v });
    this.pruneRevenue();
  }

  pruneRevenue() {
    const from = this.stats.time - ECON.rateWindow;
    const log = this.revenueLog;
    let i = 0;
    while (i < log.length && log[i].t < from) i++;
    if (i) log.splice(0, i);
  }

  // 지난 1분 매출(분당 $). 이번 접속의 첫 1분은 지금까지 번 것을 1분으로 늘려 잡는다.
  // 20초 전에는 null: 첫 판매 한두 번이 분당 값으로 부풀어 보이지 않게
  rate(project = true) {
    this.pruneRevenue();
    const elapsed = this.stats.time - this.rateT0;
    if (project && !(elapsed >= 20)) return null;
    let sum = 0;
    for (const e of this.revenueLog) sum += e.v;
    return project && elapsed < ECON.rateWindow ? (sum * ECON.rateWindow) / elapsed : sum;
  }

  // 조건 칸 하나의 지금 값: 보통은 통계, mastery는 강화 패드 단계의 합(통계로 두면 손댄 저장의 숫자만으로 조건이 풀린다)
  needValue(k) {
    if (k === 'mastery') return this.mastery ? this.mastery.total() : 0;
    return this.stats[k] || 0;
  }

  needsMet(n) {
    return Object.keys(n).every((k) => this.needValue(k) >= n[k]);
  }

  // 조건을 채운 몫(0~1)은 목표에서 멈춘다.
  needsRatio(n) {
    let got = 0;
    let all = 0;
    for (const k of Object.keys(n)) {
      got += Math.min(this.needValue(k), n[k]);
      all += n[k];
    }
    return all ? got / all : 1;
  }

  // 조건이 붙은 패드의 머리말('축제 준비' / '박람회 준비')
  needsHead(def) {
    return (FINALE[def.id] || FINALE.festival).head;
  }

  // 해금 id의 조건을 면제받았나(옛 저장의 축제: prepWaived)
  needsWaived(id) {
    return this.prepWaived && !!FINALE[id] && FINALE[id].waivable;
  }

  // 판매대·식당·시장의 돈다발 전부(목표 안내와 봇이 가장 큰 것을 고른다)
  cashPiles() {
    const out = this.tables.map((t) => t.cash);
    if (this.market) out.push(...this.market.cashPiles());
    if (this.harbor) out.push(this.harbor.cash);
    if (this.kingdom) out.push(...this.kingdom.cashPiles());
    for (const m of this.modList()) if (m.cashPiles) out.push(...m.cashPiles());
    // 대왕 고래의 보물 더미(처음 이긴 뒤에 생긴다)
    if (this.whale) {
      const wp = this.whaleCall('cashPile');
      if (wp) out.push(wp);
    }
    return out;
  }

  // 4단계 문(출항)을 열었나. 뒤 단계의 살림(구경꾼 수·섬 금고·사건 보상·자리 비움 상한·목표 띠)은 모두 이것 하나로 가른다
  isLate() {
    return this.unlocked.has(LATE_DOOR);
  }

  // 지어진 단계 모듈을 짓는 차례대로 준다. 매 프레임 부르는 곳이 많아 배열을 새로 만들지 않는다.
  modList() {
    return this.modArr;
  }

  // 해금 id를 맡는 지어진 모듈(없으면 null)
  modFor(id) {
    const key = stageModFor(id);
    return key ? this.mods[key] || null : null;
  }

  // 끝 패드(조건이 붙은 패드)에 돈을 넣는 동안 25·50·75%를 넘을 때 pads.js가 부른다(k 1~3): 그 단계 모듈이 끝 자리를 한 칸씩 꾸민다.
  // 1~3단계 끝 패드는 맡는 모듈이 없어 아무 일도 없다(난수·돈·판은 그대로). 불러온 판은 모듈이 finaleStepOf로 다시 꾸민다
  finaleStep(id, k, animate = true) {
    const m = this.modFor(id);
    if (m && m.finaleStep) this.guard('finaleStep', () => m.finaleStep(id, k, animate));
  }

  // 끝 패드에 넣은 돈의 칸(0~3, 다 사면 4): 25%마다 한 칸
  finaleStepOf(id) {
    if (this.unlocked.has(id)) return 4;
    const p = this.pads.find((q) => q.def.id === id);
    return p && p.def.cost > 0 ? Math.min(3, Math.floor((4 * p.paid) / p.def.cost)) : 0;
  }

  // 지금 와 있는 큰 사건(왕실 행차·대왕 고래·4단계 모듈의 사건)의 열쇠: 'royal' · 'whale' · 모듈 열쇠(land).
  // 없으면 null. except: 그 열쇠는 빼고 본다. 1·2단계에는 큰 사건이 없다(왕국·고래·모듈이 없다)
  eventLive(except = null) {
    const R = this.kingdom && this.kingdom.royal;
    if (except !== 'royal' && R && R.state !== 'off') return 'royal';
    if (except !== 'whale' && this.whale && this.whaleCall('busy')) return 'whale';
    for (const k in this.mods) {
      const m = this.mods[k];
      if (k !== except && m.busy && m.busy()) return k;
    }
    return null;
  }

  // 큰 사건이 끝난 뒤 남은 쉼을 게임 시계로 잰다(EVENT_REST). 같은 사건도 쉰다.
  eventRestLeft() {
    const E = this.eventEnd;
    return E.key === null ? 0 : Math.max(0, EVENT_REST - (this.stats.time - E.at));
  }

  // 큰 사건이 지금 와 있거나, 하나가 끝난 지 EVENT_REST초가 안 됐나. except: 묻는 쪽 자신(모듈 열쇠 또는 'royal'·'whale').
  // 사건끼리 겹치지 않고 사이에 숨 돌릴 틈이 있게 다음 사건은 이것이 false일 때만 시작한다(대왕 참치·금빛 물결은 큰 사건이 아니다).
  eventBusy(except = null) {
    // 이번 프레임에 끝난 사건부터 적는다(trackEvents). 왕국 update에서 행차가 끝난 프레임에도 고래와 모듈이 남은 쉼을 본다.
    this.trackEvents();
    return this.eventLive(except) !== null || this.eventRestLeft() > 0;
  }

  // 진행 중 매 프레임: 큰 사건이 끝난 순간(와 있던 것이 사라진 순간)을 적는다. 그때부터 EVENT_REST초가 쉼이다.
  // 난수를 안 쓰고, 1·2단계에는 큰 사건이 없어 아무것도 바뀌지 않는다
  trackEvents() {
    const k = this.eventLive();
    if (k === this.eventNow) return;
    if (this.eventNow !== null) {
      this.eventEnd.key = this.eventNow;
      this.eventEnd.at = this.stats.time;
    }
    this.eventNow = k;
  }

  // 저장 칸 events.restIn·restKey: 쉼이 남은 초와 그 쉼을 만든 사건 열쇠. 사건이 와 있으면 그 사건이 지금 끝난 것으로(쉼을 꽉 채워) 적는다
  restSave() {
    const live = this.eventNow;
    const left = live !== null ? EVENT_REST : this.eventRestLeft();
    if (!(left > 0)) return { restIn: null, restKey: null };
    return { restIn: Math.round(left * 100) / 100, restKey: live !== null ? live : this.eventEnd.key };
  }

  // 불러온 판의 쉼: 열쇠가 아는 큰 사건('royal'·'whale'·모듈 열쇠)이고 남은 초가 0~EVENT_REST면 지금 게임 시각에 맞춰 되살린다.
  // 이 칸이 없는 옛 저장이나 엉뚱한 값은 쉼 없이 시작한다
  restRestore(ev) {
    const left = saveNum(ev.restIn);
    const key = ev.restKey;
    const known = key === 'royal' || key === 'whale' || (typeof key === 'string' && STAGE_MODS.has(key));
    this.eventNow = null;
    if (known && left > 0) {
      this.eventEnd.key = key;
      this.eventEnd.at = this.stats.time - (EVENT_REST - Math.min(EVENT_REST, left));
    } else {
      this.eventEnd.key = null;
      this.eventEnd.at = -Infinity;
    }
  }

  // 대왕 고래(whale.js)를 부르는 곳은 이것으로: guard와 같은 약속(오류는 콘솔에 남기고 판·저장은 그대로)을 클로저 없이(매 프레임 부르는 곳이 있다:
  // update·eventBusy·목표 띠·돈다발). 고래가 없거나 오류면 undefined
  whaleCall(name, a, b) {
    const W = this.whale;
    if (!W) return undefined;
    try {
      return W[name](a, b);
    } catch (e) {
      this.hookErrors = (this.hookErrors || 0) + 1;
      if (this.hookErrors <= 20) console.error(`[whale ${name}]`, e);
      return undefined;
    }
  }

  // 그 자리의 걸음 배율이다(player.js). 왕국을 열면 다리 얼음길(ECON.kingdom.bridgeSpeed), 4단계 모듈이 깐 길은 그 길의 배율을 쓴다.
  // (모듈 laneMult(x, z): 그 자리에서의 배율, 큰 쪽을 쓴다). player.speedMult(털장화·쾌속 썰매)와는 따로다
  laneMult(x, z) {
    let k = 1;
    if (this.kingdom) {
      const B = KINGDOM.bridge;
      if (x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1) k = ECON.kingdom.bridgeSpeed;
    }
    for (const m of this.modArr) if (m.laneMult) k = Math.max(k, m.laneMult(x, z));
    return k;
  }

  // 돈을 낼 수 있는 패드인가: 선행 해금을 갖췄고, 조건(needs)이 없거나, 옛 저장이라 면제거나, 조건을 다 채웠다.
  // 옛 저장의 면제(prepWaived)는 축제 조건에만 붙는다.
  padOpen(pad) {
    const n = pad.def.needs;
    if (!this.reqsMet(pad.def)) return false;
    return !n || this.needsWaived(pad.def.id) || this.needsMet(n);
  }

  // 잠긴 패드에 적는 남은 조건. 채운 수는 목표에서 멈춘다(7/6처럼 넘치게 읽히지 않게).
  // 선행 해금이 아직 없으면(미리 보이는 축제 패드) 그것부터 말한다: '요리 마당부터'
  needsText(def) {
    const n = def.needs;
    if (!n) return '';
    if (!this.reqsMet(def)) {
      const first = this.reqList(def).find((r) => !this.unlocked.has(r));
      const d = UNLOCKS.find((u) => u.id === first);
      return `${d ? d.name : first}부터`;
    }
    return this.needsCount(def);
  }

  // 조건마다 지금까지 채운 수('미식가 2/6 · 주문 1/3'). 선행 해금과 상관없이 센다(계획 화면이 처음부터 보여 준다).
  // 강화 합(mastery)은 '강화 3/6' 꼴이다.
  // left: 아직 못 채운 칸만(목표 띠: 박람회 네 칸을 다 적으면 320px 폰에서 뒤가 잘린다)
  needsCount(def, left = false) {
    const n = def.needs;
    if (!n) return '';
    let keys = Object.keys(n);
    if (left && keys.some((k) => this.needValue(k) < n[k])) keys = keys.filter((k) => this.needValue(k) < n[k]);
    return keys.map((k) => this.needCell(k, n[k])).join(' · ');
  }

  // 조건 칸 하나를 쓴다('미식가 2/6', '바다 친구 1/3'). 채운 수는 목표에서 멈춘다.
  needCell(k, need) {
    return `${NEED_LABEL[k] || k} ${Math.min(this.needValue(k), need)}/${need}`;
  }

  // 글꼴이 늦게 오면(main.js) 캔버스 글씨 간판을 다시 그린다
  refreshSigns() {
    if (this.kitchen) this.kitchen.redrawMenu();
    if (this.market) this.market.redrawSigns();
    if (this.harbor) this.harbor.redrawSigns();
    if (this.kingdom) this.kingdom.redrawSigns();
    for (const m of this.modList()) if (m.redrawSigns) m.redrawSigns();
    if (this.gateBanner) this.gateBanner.userData.redraw();
  }

  // 홍보 깃발 전까지는 해금할 때마다 입소문이 나서 손님이 조금씩 더 자주 온다.
  // 판매대마다 매 프레임 부르므로 해금 수가 바뀔 때만 새로 만든다.
  customerCfg() {
    if (this.unlocked.has('flags')) return ECON.customerFlags;
    const n = this.unlocked.size;
    if (this.rumorN !== n) {
      const c = ECON.customer;
      const k = 1 / (1 + ECON.rumorPerUnlock * Math.min(ECON.rumorMaxUnlocks, n));
      this.rumorN = n;
      this.rumorCfg = { ...c, interval: [c.interval[0] * k, c.interval[1] * k] };
    }
    return this.rumorCfg;
  }

  // 돈은 MONEY_MAX에서 멈춘다. 손댄 돈다발 값이 무한대가 되어 저장에 null로 적히고 다음에 $0으로 열리는 일을 막는다.
  // 유한한 값만 더한다
  addMoney(v) {
    if (!Number.isFinite(v)) return;
    this.money = Math.min(MONEY_MAX, this.money + v);
    this.stats.collected = Math.min(MONEY_MAX, this.stats.collected + v);
    this.ui.bumpMoney(v);
  }

  // 값에 따른 반응 단계(해금 소리·꽃가루·흔들림이 같은 금을 쓴다)
  costTier(cost) {
    return cost < 1000 ? 0 : cost < 4000 ? 1 : 2;
  }

  // 게임 시간으로 sec초 뒤에 한 번 부른다(메뉴에 멈춘 동안에는 기다린다)
  after(sec, fn) {
    this.tweens.animate(sec, () => {}, { onDone: fn });
  }

  spend(v) {
    this.money -= v;
  }

  // quiet: 그물이 한 마리씩 쏟을 때(황금 소리는 그물이 음을 올려 가며 낸다)
  onCatch(mesh, quiet = false) {
    this.stats.caught++;
    if (mesh.userData.gold) {
      this.stats.gold++;
      // 알림은 처음 두 번만: 그 뒤로는 반짝임과 '황금!' 글씨가 알려 준다
      const key = !this.firsts.has('gold1') ? 'gold1' : !this.firsts.has('gold2') ? 'gold2' : null;
      if (key && this.t - this.goldToastT > 20) {
        this.goldToastT = this.t;
        // 다른 알림이 떠 있어 버려지면 적지 않는다(다음 황금 참치 때 다시 띄운다)
        this.notifyOnce(key, '황금 참치!', '썰면 세 배 값이에요', 'gold');
      }
      if (!quiet) this.audio.sparkle();
      this.buzz([15, 30, 15]);
    }
  }

  onGoldSpawn() {}

  // 폰 진동. 화면을 한 번도 안 눌렀으면 브라우저가 막고 콘솔 경고만 남기므로 부르지 않는다.
  buzz(pattern) {
    if (this.ui.headless) return;
    try {
      const ua = navigator.userActivation;
      if (ua && !ua.hasBeenActive) return;
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {
      /* 진동 없는 기기 */
    }
  }

  // 놓친 손님·주문·배의 실패음과 진동. 플레이어가 그 자리(x, z)에서 ECON.missQuiet보다 멀면 뺀다(2단계에 시장·항구에서 일하는 동안
  // 마당 미식가나 썰매가 떠날 때마다 울리지 않게. 말풍선·통계는 부르는 쪽 몫이다)
  missCue(x, z) {
    if (Math.hypot(this.player.x - x, this.player.z - z) <= ECON.missQuiet) {
      this.audio.miss();
      this.buzz(40);
    }
  }

  // 단계 끝 해금(FINALE: 1~4단계 끝)인가: 그 소리·진동은 celebrate가 건다(해금 소리·TIER 진동을 겹치지 않는다)
  isFinale(id) {
    return FINALES.includes(id);
  }

  // ───────────── 해금 ─────────────
  unlock(id, animate = true) {
    if (this.unlocked.has(id)) return;
    // 이번 프레임에 골라 둔 추천 패드(recNow)는 해금 수가 바뀌면 다시 고른다
    this.recNow = undefined;
    // 사기 전의 마디(산 뒤에 재면 이미 다음 마디라, 마디가 넘어간 순간을 알 수 없다)
    const stepWas = this.stepNow();
    this.addUnlock(id, animate);
    // 묶여 오는 것(config.js in)까지 세운 뒤에 알림·흔들림·저장을 한 번만 한다
    this.grantBundled(animate);
    this.ejectFromObstacles(this.player);
    for (const h of this.helpers) this.ejectFromObstacles(h);
    const def = UNLOCKS.find((d) => d.id === id);
    if (animate) {
      // 비싼 것을 살수록 크게: 인파는 다 같이 터지고, 화면이 값만큼 흔들린다(축제는 celebrate가 더 크게 건다)
      const tier = def ? this.costTier(def.cost) : 0;
      this.cheer(1, 2);
      if (!this.reduceMotion) this.shake = Math.max(this.shake || 0, TIER_SHAKE[tier]);
      // 단계 끝은 celebrate가 더 긴 진동을 이미 걸었다(여기서 다시 걸면 그 진동을 덮는다)
      if (!this.isFinale(id)) this.buzz(TIER_BUZZ[tier]);
    }
    // 새 패드가 늦게 튀어나오는 초(padHold: 3단계 왕국은 섬이 솟은 뒤. 다른 해금은 0). 화살표도 그만큼 더 가리킨다(아래 peekUntil)
    const held = animate ? this.padHold || 0 : 0;
    // 패드부터 새로 띄운다(몇 개가 새로 생겼는지 알림이 쓴다)
    const fresh = this.refreshPads(animate);
    if (animate && def) {
      // 설명은 패드 위에서 이미 읽었다: 제목만 띄운다. 사자마자 새로 할 일이 생기는 것과,
      // 고를 것이 여럿 생긴 첫 순간(첫 해금 뒤 패드 셋), 마디를 다 사서 다음 마디가 뜬 순간에만 한 줄을 붙인다.
      let sub = UNLOCK_SUB[id] || (def && def.sub) || '';
      // 'choice'는 이 알림이 실제로 뜰 때 적는다(줄에서 버려지면 다음 기회에)
      let once = null;
      const stepped = fresh > 0 && this.stepNow() !== stepWas;
      if (fresh >= 3 && !this.firsts.has('choice')) {
        once = 'choice';
        sub = `살 것 ${fresh}개가 생겼어요 · 골라서 사요`;
      } else if (stepped) {
        // 마디가 넘어갈 때 단계 끝 패드가 뜨면 그 조건을 알린다. 그 밖의 새 마디는 설비 첫 안내 뒤에 새 패드 수를 붙인다.
        sub = this.stepFinale() || !sub ? this.stepSub() : `${sub} · 새 설비 ${fresh}개`;
        // 단계 끝의 조건을 이미 채웠으면 이 알림이 '준비 완료'를 대신한다: 실제로 뜰 때 적는다(버려지면 updateStatus가 나중에 띄운다)
        once = this.stepReadyKey();
      }
      // 새 마디의 패드는 화면 밖에 뜨기 쉽다. 늦게 뜨는 패드도 뜬 뒤 PEEK_NEW초 동안 목표 화살표로 가리킨다.
      if (stepped) this.peekUntil = this.stats.time + PEEK_NEW + held;
      // 3·4단계 문을 사면 해금 이름 대신 단계 이름을 알린다(참치 왕국·참치랜드).
      // 단계 끝(축제·박람회·대관식·개장의 밤)은 불꽃과 연출, 완성 카드로 알린다.
      const door = STAGES.find((st) => st.n >= 3 && st.door === id);
      if (!this.isFinale(id)) this.ui.toast(door ? `${door.n}단계: ${door.name}!` : `${def.name} 완료!`, sub, '', once);
      this.save();
    }
  }

  addUnlock(id, animate) {
    this.unlocked.add(id);
    this.unlockLog.push({ id, time: Math.round(this.stats.time) });
    if (animate) this.boughtAt.set(id, this.stats.time);
    this.applyUnlock(id, animate);
  }

  // host를 가진 묶음(config.js in: 제 패드가 없는 해금)을 세운다. 몸으로 기대는 선행이 아직 없는 것은 그것이 생기는 해금 때 다시 본다
  // (차례를 건너뛰어 산 옛 저장). 세운 id들을 돌려준다
  grantBundled(animate) {
    const got = [];
    for (let grew = true; grew; ) {
      grew = false;
      for (const { def } of this.pads) {
        if (!def.in || this.unlocked.has(def.id) || !this.unlocked.has(def.in) || !this.reqsMet(def)) continue;
        this.addUnlock(def.id, animate);
        got.push(def.id);
        grew = true;
      }
    }
    return got;
  }

  // 산 패드 수(묶여 온 해금은 세지 않는다): 해금 칩·메뉴의 '해금 n/전체'
  boughtCount() {
    let n = 0;
    for (const p of this.pads) if (!p.def.in && this.unlocked.has(p.def.id)) n++;
    return n;
  }

  // 사건이 시작하면 화면 위 가운데 배너를 띄운다(ui.banner). 왕실 행차·대왕 고래와 4단계 모듈의 사건도 이곳을 쓴다.
  // 토스트 줄과 따로 돈다: 떠 있으면 줄을 서고, 줄이 넘치면 짧은 배너·급하지 않은 배너의 가장 오래된 것부터
  // 버린다(급한 배너는 버리지 않는다: ui.banner·trimBanners). 버려졌거나 같은 제목이 이미 있으면 false.
  // 알림 소리와 짧은 진동은 배너가 실제로 뜰 때 ui.showBanner가 낸다(줄에서 기다린 배너는 뜰 때: 화면에 없는 배너가 울리지 않게)
  // theme은 style.css .ebanner.t-…(giant·tide·tour·ship·royal·whale·goldwhale)
  // opts: { urgent, compact, hold, icon } (ui.banner).
  announce(title, sub = '', theme = '', opts = {}) {
    return this.ui.banner(title, sub, theme, opts);
  }

  // 한 번만 띄우는 알림: 실제로 화면에 뜬 순간에 firsts에 적는다(ui.toast의 once). 떠 있거나 줄에서 기다리는 동안은 다시 줄 세우지 않고,
  // 버려졌으면 다음에 부를 때 다시 띄운다. 띄웠거나 줄을 세웠으면 true
  notifyOnce(key, title, sub = '', cls = '') {
    if (!this.canNotifyOnce(key)) return false;
    return this.ui.toast(title, sub, cls, key);
  }

  // 한 번만 띄우는 알림 key를 지금 띄울 수 있나(아직 안 띄웠고, 떠 있거나 줄에서 기다리는 중도 아니다)
  canNotifyOnce(key) {
    return !this.firsts.has(key) && !this.ui.toastWaiting(key);
  }

  // 해금 id의 조건(needs) 묶음. 조건이 없거나 모르는 해금이면 null. 숫자는 늘 패드 정의에서 읽는다(조건이 바뀌어도 안내가 맞게)
  needsOf(id) {
    const p = this.padById.get(id);
    return p && p.def.needs ? p.def.needs : null;
  }

  // 조건 칸 key의 목표 수다. 그 칸을 가진 단계 끝 가운데 아직 안 연 첫 것의 수를 쓴다. 다 열었거나 면제받았으면
  // (옛 저장의 축제) 0: 조건을 세는 알림·떠오르는 숫자('주문 완료! 2/3', '수출선 가득! 1/3')가 아직 셀 때인지를 이것 하나로 본다.
  // 강화(mastery)는 박람회와 대관식 둘 다에 있다: 박람회를 열면 대관식 몫으로 넘어간다
  needGoal(key) {
    const id = this.needGoalId(key);
    return id ? this.needsOf(id)[key] || 0 : 0;
  }

  // needGoal(key)가 지금 세는 단계 끝의 id(없으면 null)
  needGoalId(key) {
    for (const id of FINALES) {
      if (!stageReadyOf(id)) continue;
      const n = this.needsOf(id);
      if (!n || n[key] === undefined) continue;
      if (this.unlocked.has(id) || this.needsWaived(id)) continue;
      return id;
    }
    return null;
  }

  // 단계 끝 id를 축제·박람회·대관식·개장의 밤 이름으로 읽는다.
  finaleName(id) {
    return FINALE[id] ? FINALE[id].name : '';
  }

  // 단계 끝 fin의 조건을 다 채웠는지 본다. 옛 저장에서 면제받은 축제는 채운 것으로 친다.
  finaleReady(fin) {
    return this.needsWaived(fin) || this.needsMet(this.needsOf(fin));
  }

  // 단계 끝 fin의 '준비 완료' 알림 열쇠(firsts)를 읽는다. 축제는 needs, 박람회는 needs-expo다.
  readyKey(fin) {
    return FINALE[fin] ? FINALE[fin].readyKey : `needs-${fin}`;
  }

  // 조건을 말로: '미식가 6명 · 주문 3번을'(끝에 목적격 조사까지 붙인다: 앞말 받침에 맞춰 을/를)
  needsWordsObj(n) {
    const words = Object.keys(n)
      .map((k) => needWord(k, n[k]))
      .join(' · ');
    return `${words}${objJosa(words)}`;
  }

  // 화면에 들어와 있나(바닥 높이, 가장자리 margin px 안쪽)
  onScreen(x, z, margin = 16) {
    const p = this.ui.project(_v.set(x, DECK_Y, z));
    return p.ok && p.x >= margin && p.x <= this.width - margin && p.y >= margin && p.y <= this.height - margin;
  }

  // 검사·점검용이다. 참치 왕국의 해금 마디에 이르면 패드를 산 것처럼 알림을 띄우고 저장한다.
  openKingdom() {
    if (this.unlocked.has('kingdom') || this.stepNow() !== this.padById.get('kingdom').def.step) return false;
    this.unlock('kingdom', true);
    return true;
  }

  // 지금 마디가 단계 끝 마디면 그 해금 id를 돌려준다. 없으면 null이다.
  stepFinale() {
    const ids = STEPS[this.stepNow() - 1] || [];
    return ids.find((id) => FINALES.includes(id)) || null;
  }

  // 지금 마디가 단계 끝이고 그 조건을 이미 채웠으면 그때 뜰 '준비 완료' 알림의 이름(firsts: 'needs' / 'needs-expo'), 아니면 null.
  // 마디를 넘긴 알림이 이 이름을 달고 뜬다(0.25초 뒤에 같은 말을 한 번 더 하지 않게. 줄에서 버려지면 적지 않는다)
  stepReadyKey() {
    const fin = this.stepFinale();
    return fin && this.finaleReady(fin) ? this.readyKey(fin) : null;
  }

  // 마디를 다 사서 다음 마디가 뜬 순간의 알림 아랫줄: 단계 끝 패드가 떴으면 그것, 아니면 새로 뜬 패드 수.
  // 단계 끝의 조건(needs)을 이미 채웠으면 바로 열 수 있다고 말한다
  stepSub() {
    const ids = STEPS[this.stepNow() - 1] || [];
    const fin = this.stepFinale();
    if (fin) {
      const { stage, name } = FINALE[fin];
      return this.finaleReady(fin) ? `${stage} 설비를 다 지었어요 · 이제 ${name}${objJosa(name)} 열 수 있어요` : `${stage} 설비를 다 지었어요 · ${name} 패드가 떴어요`;
    }
    // 새 패드는 화면 밖에 뜨기 쉽다: 목표 화살표가 잠깐 그쪽을 가리킨다(peekUntil)
    return `다음 설비 ${ids.filter((x) => !this.unlocked.has(x)).length}개 · 화살표를 따라가요`;
  }

  // 튜토리얼이 끝난 순간: 끝이 어디인지와 그 조건부터 알린다(축제 패드는 1단계 설비를 다 지은 뒤에 뜬다). 조건은 축제 패드의 needs에서 읽는다
  tutorialDone() {
    this.refreshPads(true);
    this.peekUntil = this.stats.time + PEEK_NEW;
    // 키보드로 튜토리얼을 마친 사람에게도 딱지가 패드 이름표를 덮지 않게
    this.ui.joyTip(false);
    const fest = this.needsOf('festival');
    this.notifyOnce('goal', '목표: 참치 축제!', fest ? `설비를 다 짓고 ${this.needsWordsObj(fest)} 채우면 열려요` : '설비를 다 지으면 열려요');
  }

  // 새 설비가 발밑에 생기면 가장 가까운 빈 자리로 살짝 밀어낸다
  ejectFromObstacles(who) {
    const pos = who.root ? who.root.position : null;
    const x0 = who.x ?? pos.x;
    const z0 = who.z ?? pos.z;
    if (this.walkable(x0, z0, 0.38)) return;
    for (let r = 0.3; r < 4; r += 0.2) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        const x = x0 + Math.cos(a) * r;
        const z = z0 + Math.sin(a) * r;
        if (!this.walkable(x, z, 0.38)) continue;
        if (who.x != null) {
          who.x = x;
          who.z = z;
        }
        if (pos) {
          const from = pos.clone();
          this.tweens.animate(0.25, (k) => pos.set(from.x + (x - from.x) * k, pos.y, from.z + (z - from.z) * k));
        }
        return;
      }
    }
  }

  refreshPads(animate = true) {
    const fresh = [];
    for (const pad of this.pads) {
      if (this.unlocked.has(pad.def.id)) {
        pad.done = true;
        pad.visible = false;
        pad.mesh.visible = false;
        continue;
      }
      // 놀아서 얻는 해금(by: 'play')은 패드가 없다: 단계 모듈이 플레이어가 해낸 순간 unlock으로 준다
      // 묶여 오는 해금(in)도 패드가 없다: 묶인 해금을 살 때 같이 온다
      if (pad.def.by === 'play' || pad.def.in) continue;
      // 지금 마디의 패드만 뜬다(선행 해금은 앞 마디에 있어 늘 갖췄다. 옛 저장에서 빠진 선행이 있으면 그 패드는 기다린다).
      if (!pad.visible && this.reqsMet(pad.def) && this.stepShown(pad.def)) fresh.push(pad);
    }
    // 여러 패드가 한꺼번에 열리면 가까운 것부터 하나씩 튀어나온다(한 번에 다 뜨면 무엇이 새로 생겼는지 안 읽힌다)
    const p = this.player;
    if (animate) fresh.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    // padHold: 이번 한 번만 이만큼 늦게 튀어나온다(3단계 왕국: 섬이 솟고 마루가 깔린 뒤에)
    const hold = animate ? this.padHold || 0 : 0;
    this.padHold = 0;
    fresh.forEach((pad, i) => pad.show(animate, hold + i * PAD_STAGGER));
    // 강화 패드(사라지지 않는 패드): 뜰 때가 되면 같이 뜬다. 새로 뜬 수(알림의 '새 설비 N개')에는 세지 않는다
    if (this.mastery) this.mastery.refresh(animate);
    return fresh.length;
  }

  // 지금 마디(1부터): 안 산 패드가 남은 첫 마디. 다 샀으면 마디 수 + 1. 해금은 늘기만 하니 해금 수가 바뀔 때만 다시 센다.
  // 옛 저장(자유 테크트리로 산 판)은 마디가 듬성듬성 비어 있다: 빈 곳이 남은 첫 마디부터 채운다(축제를 먼저 산 판도
  // 1단계에 남은 패드를 사야 2단계 마디가 뜬다)
  stepNow() {
    if (this.stepAt === this.unlocked.size) return this.stepCur;
    let n = STEPS.length + 1;
    for (let i = 0; i < STEPS.length; i++) {
      if (STEPS[i].some((id) => !this.unlocked.has(id))) {
        n = i + 1;
        break;
      }
    }
    this.stepAt = this.unlocked.size;
    this.stepCur = n;
    return n;
  }

  // 바닥에 띄울 마디의 패드인가. 옛 저장에서 축제 조건을 면제받은 판(prepWaived: 황금 레이저까지 산 v2)의 축제는
  // 마디와 상관없이 보인다: 그 판은 옛 규칙으로 축제 바로 앞까지 온 판이다
  stepShown(def) {
    // 단계 준비 표를 본다. STAGE_READY가 모두 참이라 네 단계 모두 이 검사를 통과한다.
    if (!stageReadyOf(def.id)) return false;
    if (this.needsWaived(def.id)) return true;
    return def.step === this.stepNow();
  }

  // 패드가 보일 선행 해금을 다 갖췄나. 옛 저장에서 조건을 면제받은 판(prepWaived)의 축제는 옛 표의 선행
  // (황금 레이저·털장화)만 갖춰도 보인다: 그 판은 요리 마당 없이 축제 바로 앞까지 온 판이다
  reqsMet(def) {
    const has = (r) => this.unlocked.has(r);
    if (def.requires.every(has)) return true;
    const old = this.prepWaived && def.needs ? LEGACY_REQUIRES[def.id] : null;
    return !!old && old.every(has);
  }

  // 아직 없는 선행 해금(보이면 빈 목록). 계획 화면·목표 안내가 "먼저 ○○"를 고를 때 쓴다
  missingReqs(def) {
    return this.reqsMet(def) ? [] : this.reqList(def).filter((r) => !this.unlocked.has(r));
  }

  // 안내는 def.requires를 따라간다. 축제 조건을 면제받은 옛 저장에서 지금 선행이 모자라면
  // LEGACY_REQUIRES의 황금 레이저와 털장화를 가리킨다. 그 판은 요리 마당 없이 축제로 갈 수 있다.
  reqList(def) {
    const old = this.prepWaived && def.needs ? LEGACY_REQUIRES[def.id] : null;
    if (old && !def.requires.every((r) => this.unlocked.has(r))) return old;
    return def.requires;
  }

  padPos(id) {
    return UNLOCKS.find((d) => d.id === id).pad;
  }

  // 해금하면 패드에서 걸어 나오고(via를 거쳐), 불러온 저장에서는 더미 옆에서 바로 시작한다
  helperFor(lineIdx, tableIdx, label, scarf, animate = true, via = null) {
    const line = this.lines[lineIdx];
    const table = this.tables[tableIdx];
    this.helpers.push(new Helper(this, {
      start: animate ? this.padPos(label) : line.source.stand,
      via: animate ? via : null,
      source: line.source,
      sink: { kind: 'steak', zone: table.shop.zone, stand: table.cfg.stand, canAccept: () => table.shop.canAccept(), push: (m) => table.shop.push(m) },
      label,
      scarf,
      tableIdx,
    }));
    // 주방 보조(2단계)를 먼저 들인 판이면 같은 더미를 쓰는 새 일꾼도 보조 몫을 남긴다
    if (this.kitchen) this.kitchen.shareWithPrep();
  }

  // 해금은 어떤 순서로 와도 맞게 선다(자유 테크트리): 나중에 놓는 기계는 이미 산 강화(레이저 강화·터보·황금 레이저)를
  // 가지고 태어나고, 강화는 지금 있는 기계에 다 붙는다. 기대는 설비(2번 라인, 2번 판매대, 요리 마당)는 requires가 보장한다
  applyUnlock(id, animate) {
    switch (id) {
      case 'armA':
        this.arms.push(new RobotArm(this, this.lines[0], animate));
        if (this.flags.turbo) this.arms[this.arms.length - 1].setTurbo(true);
        if (this.unlocked.has('twin')) this.arms[this.arms.length - 1].setTwin(true);
        // 로봇팔이 바다를 맡으면 작살이 논다: 그때부터 몇 분마다 대왕 참치가 작살 앞바다에 온다
        if (!this.giant) this.giant = new GiantTuna(this);
        break;
      case 'skewerA':
        this.upgradeTable(0, animate);
        break;
      case 'skewerB':
        this.upgradeTable(1, animate);
        break;
      case 'sled3':
        this.player.setCapacity(ECON.carryBag3);
        this.player.setSled(2);
        // 화물 썰매부터 종류를 섞어 싣는다(game.interact, stack.js mixed).
        this.player.carry.mixed = true;
        break;
      case 'armB':
        this.arms.push(new RobotArm(this, this.lines[1], animate));
        if (this.flags.turbo) this.arms[this.arms.length - 1].setTurbo(true);
        if (this.unlocked.has('twin')) this.arms[this.arms.length - 1].setTwin(true);
        break;
      case 'sled':
        this.player.setCapacity(Math.max(this.player.carry.capacity, ECON.carryBag));
        this.player.setSled(false);
        break;
      case 'sled2':
        this.player.setCapacity(ECON.carryBag2);
        this.player.setSled(true);
        break;
      case 'worker1':
        // 패드에서 더미로 곧장 가면 더미 A 탑을 가로지른다: 탑 남동쪽 모서리 밖으로 돌아간다
        this.helperFor(0, 0, 'worker1', '#3a4668', animate, [[1.1, -0.6]]);
        break;
      case 'worker2':
        this.helperFor(1, 1, 'worker2', '#3f8f84', animate);
        break;
      case 'netA':
        // 터보를 그물 윈치보다 먼저 살 수 있다(터보 ← 레이저 강화 + 2번 손질대)
        this.nets.push(new NetWinch(this, this.lines[0], animate));
        if (this.flags.turbo) this.nets[this.nets.length - 1].setTurbo(true);
        if (this.unlocked.has('goldnet')) this.nets[this.nets.length - 1].setGoldNet();
        break;
      case 'netB':
        this.nets.push(new NetWinch(this, this.lines[1], animate));
        if (this.flags.turbo) this.nets[this.nets.length - 1].setTurbo(true);
        if (this.unlocked.has('goldnet')) this.nets[this.nets.length - 1].setGoldNet();
        // 밧줄이 지나가는 자리의 울타리는 걷어 낸다
        this.camp.openGap(-10.3, -9.7, 2.2, 6.0, animate);
        // 그물이 둘이 되면 금빛 물결이 오기 시작한다. 이어 하는 판에서는 restore가 남은 시간을 채운다.
        this.tide = new TideDirector(this);
        break;
      case 'laserA':
        this.flags.fast = true;
        for (const l of this.lines) l.laser.setFast(true);
        break;
      case 'boots':
        this.player.setBoots();
        break;
      case 'expand1':
        this.clearProps(this.world.yard, animate);
        this.camp.expandSouth(animate);
        this.decor.addYard(animate);
        this.walkRects.push(rect(CAMP.south));
        break;
      case 'lineB':
        this.addLine(1, animate);
        break;
      case 'tableB':
        this.addTable(1, animate);
        // 꼬치 화로 2호는 2번 판매대 뒤에만 선다(requires). 불러온 판에서 순서가 뒤섞여 와도 맞게
        if (this.unlocked.has('skewerB')) this.upgradeTable(1, animate);
        // 요리 마당까지 산 저장을 불러오는 중이면 처음부터 3번 자리에(만들었다 옮기며 버리지 않게)
        this.addCrowd(this.restoring && this.restoring.has('yard') ? 3 : 2, CROWD_TABLE_B, animate);
        break;
      case 'flags': {
        const cols = [['#d9564c', '#e6c462'], ['#4a92d2', '#f2eeea'], ['#6aae9d', '#d9564c'], ['#e6c462', '#4a92d2']];
        [[4.35, -7.3], [4.35, -0.7], [4.35, 2.3], [4.35, 9.1]].forEach(([x, z], i) => {
          const f = makePennant(cols[i]);
          f.position.set(x, DECK_Y, z);
          f.rotation.y = CAMERA.yaw - Math.PI / 2;
          this.scene.add(f);
          this.pennants = this.pennants || [];
          this.pennants.push(f);
          if (animate) this.popIn(f);
        });
        this.addCrowd(1, 36, animate);
        break;
      }
      case 'orders':
        this.orders = new OrderDesk(this, animate);
        break;
      case 'yard':
        this.openYard(animate);
        break;
      case 'cook':
        this.kitchen.addCook(animate);
        break;
      case 'pot':
        // 솥은 패드 자리에 선다: unlock()이 플레이어를 몸통 밖으로 밀어낸다
        this.kitchen.addPot(animate);
        break;
      case 'server':
        this.kitchen.addServer(animate);
        break;
      case 'recipe':
        // 값은 dishPrice가 해금을 보고 매긴다. 메뉴판만 새로 쓴다(요리 마당이 나중에 서면 그때 새 값으로 그린다)
        if (this.kitchen) this.kitchen.redrawMenu();
        break;
      case 'turbo':
        this.flags.turbo = true;
        for (const a of this.arms) a.setTurbo(true);
        for (const n of this.nets) n.setTurbo(true);
        for (const l of this.lines) l.laser.setTurbo(true);
        break;
      case 'premium':
        this.flags.gold = true;
        for (const l of this.lines) l.laser.setGold(true);
        if (this.kitchen) this.kitchen.redrawMenu();
        break;
      case 'festival':
        this.festivalDecor();
        this.festivalGate(animate);
        if (animate) {
          this.recordFest();
          this.celebrate('festival');
        } else this.finale = true;
        break;
      // ── 2단계 ──
      case 'market':
        this.market = new Market(this, animate);
        // 부두 시장을 열면 0번 덩어리 자리(부두) 구경꾼은 이미 축제 때 옮겨 갔다
        break;
      case 'lineC':
        this.market.addLineC(animate);
        break;
      case 'sushi':
        this.market.addSushi(animate);
        // 일꾼 3호가 먼저 와 있으면(불러온 판의 순서) 이제 붙인다
        if (this.unlocked.has('worker3')) this.market.addWorker3(animate);
        if (this.unlocked.has('chef')) this.market.sushi.hireChef(animate);
        if (this.unlocked.has('belt')) this.market.sushi.setBelt(animate);
        break;
      case 'chef':
        if (this.market.sushi && !this.market.sushi.chefHired) this.market.sushi.hireChef(animate);
        break;
      case 'worker3':
        this.market.addWorker3(animate);
        // 포장 일꾼이 먼저 와 있으면(불러온 판의 순서) 3번 더미를 나눠 받게 한다
        if (this.harbor) this.harbor.shareHeapC();
        break;
      case 'stage':
        this.market.addStage(animate);
        // 무대가 서면 구경꾼이 부두 남쪽 울타리 밖에 모인다(불러온 판에서 두 번 세우지 않는다)
        if (!this.crowd.some((c) => c.block === 5)) this.addCrowd(5, CROWD_MARKET[1], animate);
        break;
      case 'harpoon2':
        // 작살·대왕 참치가 해금을 직접 본다(harpoon.js, giant.js)
        break;
      // ── 2단계 제자리 업그레이드: 1단계 설비가 그 자리에서 올라간다 ──
      case 'sauce':
        this.sauceTables(animate);
        break;
      case 'prep':
        if (this.kitchen) this.kitchen.addPrep(animate);
        break;
      // ── 덮밥 일꾼(마당 손일), 회전 초밥(초밥 바가 올라간다) ──
      case 'bowl':
        if (this.kitchen) this.kitchen.addBowl(animate);
        break;
      case 'belt':
        if (this.market && this.market.sushi) this.market.sushi.setBelt(animate);
        break;
      case 'twin':
        for (const a of this.arms) a.setTwin(true);
        if (animate) {
          for (const a of this.arms) {
            _v2.set(a.x, DECK_Y + 2.6, a.z);
            this.particles.emit(_v2, { count: 30, colors: ['#ffd261', '#f2b632', '#ffffff'], speed: 2.4, up: 3, size: 0.08, life: 0.8 });
          }
        }
        break;
      case 'tour':
        this.market.addTour(animate);
        break;
      // ── 2단계 항구(harbor.js): 부두 → 포장대·수출선 → 포장 일꾼·크레인 ──
      case 'harbor':
        this.harbor = new Harbor(this, animate);
        break;
      case 'packer':
        this.harbor.addPacker(animate);
        break;
      case 'ship':
        this.harbor.addShip(animate);
        break;
      case 'crane':
        this.harbor.addCrane(animate);
        break;
      case 'packhand':
        this.harbor.addPackhand(animate);
        break;
      case 'expo':
        this.expoDecor();
        if (animate) {
          this.recordBest();
          this.celebrate('expo');
        } else this.expoDone = true;
        // 박람회를 열면 강화 패드 값을 다시 매긴다.
        if (this.mastery) this.mastery.reprice();
        break;
      // ── 3단계 참치 왕국(kingdom.js) ──
      case 'kingdom': {
        // 왕국 문 전까지는 섬 없는 지도 그대로다(setIsland). 문을 열면 땅·거리장·참치 구역을 바꾸고 땅을 올린 뒤
        // 왕국(다리·마루·울타리)을 짓는다. animate면 섬이 다 솟은 뒤에 차례로 서고, 첫 섬 마디 패드도 그 뒤에 뜬다(padHold).
        setIsland(true);
        const rise = this.world.raiseIsland(animate);
        this.school.islandRaised();
        this.people.openKingdom();
        this.kingdom = new Kingdom(this, animate, rise);
        // 대왕 고래는 ECON.whale.gateStep 마디가 열리고 firstDelay초 뒤에 처음 온다. 고래를 지을 때도 quiet로 같은 씨앗 판의 난수 차례를 지킨다.
        if (!this.whale) this.whale = this.guard('whale 짓기', () => quietly(() => new WhaleDirector(this))) || null;
        if (animate) {
          this.padHold = rise + 1.0;
          // 화면이 섬(동쪽 반과 다리 어귀)을 비추다가 새 패드가 뜨면 플레이어에게 돌아온다(동작 줄이기면 그대로).
          // 시각은 this.t(anim: 메뉴에 멈춘 동안에도 간다): 섬이 솟는 움직임(tweens)과 같은 시계라야 도중에 메뉴를 열었다 닫아도 어긋나지 않는다
          if (!this.reduceMotion) this.showcase = { x: -27, z: -1.2, t0: this.t, t1: this.t + rise + 1.7, anim: true };
        }
        break;
      }
      case 'sardine':
        this.kingdom.addSardine(animate);
        break;
      case 'pen':
        this.kingdom.addPen(0, animate);
        break;
      case 'pen2':
        this.kingdom.addPen(1, animate);
        break;
      case 'omakase':
        this.kingdom.addOmakase(animate);
        if (this.unlocked.has('cutter')) this.kingdom.hireCutter(animate);
        break;
      case 'cutter':
        this.kingdom.hireCutter(animate);
        break;
      case 'feeder':
        this.kingdom.addFeeder(animate);
        break;
      case 'palace':
        this.kingdom.buildPalace(animate);
        break;
      case 'royal':
        this.kingdom.addRoyal(animate);
        break;
      case 'boat':
        this.kingdom.addBoat(animate);
        break;
      case 'goldpen':
        this.kingdom.setGoldPen(animate);
        break;
      // 1·2단계 설비가 제자리에서 올라간다: 황금 그물(그물 수·황금 확률·금빛 물결 때 혼자 던지기는 net.js·goldChanceNet이 해금을 본다),
      // 플라즈마 레이저, 쾌속 썰매(id dogsled: 32개 + 더 빨리)
      case 'goldnet':
        for (const n of this.nets) {
          n.setGoldNet();
          if (animate) this.particles.emit(_v2.set(n.mx, DECK_Y + 2.2, n.mz), { count: 30, colors: ['#ffd261', '#f2b632', '#ffffff'], speed: 2.4, up: 3, size: 0.08, life: 0.8 });
        }
        break;
      case 'plasma':
        for (const l of this.lines) {
          l.laser.setPlasma(true);
          // 산 순간 레이저마다 초록 불꽃(빛이 바뀐 것을 그 자리에서 보이게)
          if (animate) this.particles.emit(_v2.set(l.rail.end[0], DECK_Y + 1.6, l.rail.end[1]), { count: 30, colors: ['#5dffb1', '#b7ffe0', '#ffffff'], speed: 2.4, up: 3, size: 0.08, life: 0.8 });
        }
        break;
      case 'dogsled':
        this.player.setCapacity(ECON.kingdom.carryBag4);
        this.player.setSled(2);
        this.player.setDogSpeed();
        this.player.carry.mixed = true;
        break;
      // ── 나눔 일꾼(hauler.js)과 승진(품·옷은 wireCrew, 시장 조는 market.js·harbor.js의 promoted('market')) ──
      case 'hauler':
        if (!this.hauler) this.hauler = new Hauler(this, animate);
        break;
      case 'promo1':
      case 'promo2':
        break;
      // 3단계 왕실 등급(royal.js): 값 배율은 priceOf·dishPrice·gourmetTip·harbor.js가 해금을 본다. 여기서는 돈다발을 금고로 바꾸고 왕실 표시를 세운다
      case 'royalstand':
      case 'royaldiner':
      case 'royalsushi':
      case 'royalport':
        applyRoyalSupply(this, id, animate);
        break;
      case 'coronation':
        if (this.kingdom) this.kingdom.crown(animate);
        this.decor.removeNW(animate);
        if (animate) {
          this.recordBest3();
          this.celebrate('coronation');
        } else this.coroDone = true;
        break;
      default: {
        // 4단계 해금(stages.js에 등록된 모듈이 맡는다): 문을 사면 모듈을 짓고(quiet 난수: 1~3단계 난수 차례를 밀지 않게), 해금을 넘긴다
        if (id === LATE_DOOR) {
          // 이제부터 플레이어는 바다와 공원에 있다: 구경꾼을 솎고, 섬 돈다발은 왕실 금고가 된다(섬에 없어도 돈이 쌓여 막히지 않게)
          this.trimCrowd();
          if (this.kingdom?.bar) quietly(() => this.kingdom.bar.cash.setAuto(animate));
        }
        const m = this.ensureMod(id, animate);
        if (m && m.onUnlock) this.guard(`${id} onUnlock`, () => m.onUnlock(id, animate));
        const S = STAGE_BY_FINALE[id];
        if (S && S.n >= 4) {
          // 4단계 끝: 기록·카드는 game이, 연출은 모듈이(onUnlock). 참치 왕 차림이 하나 는다(왕홀)
          if (OUTFIT_BY_STAGE[S.n]) this.outfit.wear(OUTFIT_BY_STAGE[S.n], animate);
          if (animate) {
            this.recordBestN(S.n);
            this.celebrate(id);
          } else this.setStageDone(S.n);
        }
        break;
      }
    }
    // 캠프 조 일판과 승진: 설비가 바뀌었으면 일 목록을 다시 짜고, 승진한 조의 일꾼에게 품·옷을 입힌다
    this.wireCrew(animate);
    // 해금을 세운 뒤(불러올 때도 animate=false로 온다)
    this.emit('unlock', id, animate);
  }

  // ───────────── 일판·승진·나눔 일꾼 ─────────────
  // 종류를 섞어 실은 품에서 kind에 해당하는 물건 수를 센다.
  carryCount(kind) {
    return this.player.carry.countOf(kind);
  }

  // 승진했나: crew 'camp'(promo1: 일꾼 1·2호·주방 보조) · 'market'(promo2: 일꾼 3호·포장 일꾼)
  promoted(crew) {
    const c = CREWS[crew];
    return !!c && this.unlocked.has(c.unlock);
  }

  // 일 등급(helpers.js tierOf): ECON.core.tier
  tierOf(name) {
    return tierOf(this, name);
  }

  // 이 판의 일판이다(helpers.js boardOf). 몫을 잡거나 윗 등급이 바라는 수를 볼 때 쓴다. autopilot과 검사도 game.board로 읽는다.
  get board() {
    return boardOf(this);
  }

  // 값 먼저(승진한 일꾼의 일이 남길 몫): 일꾼 h가 승진했고 더미 heap을 tier보다 윗 등급(쟁반 일·나눔 일꾼)이 바라는 동안은 reserve장, 아니면 0.
  // 판매대 일(tableJob)이 쓰고, 시장 조의 초밥·포장대 일도 stock: (h) => heap.count - g.tierKeep(heap, tier, h)로 쓰면 그릴에 양보한다
  tierKeep(heap, tier, h) {
    return h && h.promo && boardOf(this).wantAbove(heap, tier) > 0 ? ECON.core.promo.reserve : 0;
  }

  // 지어진 더미마다(라인 차례) { i: 라인 번호, count: 지금 수, cap: 상한, inbound: 오는 중인 몫(나눔 일꾼 등이 일판에 잡아 둔 몫 + 레이저 밀린 몫),
  // need: 이 더미에서 집는 윗 등급 쟁반(그릴·초밥·포장대 일, 일판에 붙은 일)이 더 받을 수(0이면 판매대 몫만), fill: (count + inbound) / cap,
  // top: 그 가운데 자리가 있는 쟁반 일의 가장 높은 등급(없으면 0) }.
  // 나눔 일꾼(받는 쪽·주는 쪽 고르기)과 해체쇼 고기 쏟기(가장 덜 찬 더미)가 쓴다
  heapNeed() {
    const bd = boardOf(this);
    const tier = ECON.core.tier.table;
    const out = [];
    for (const l of this.lines) {
      if (!l) continue;
      const st = l.laser.heap;
      const inbound = bd.onSink(st) + l.backlog.length;
      out.push({ i: l.index, count: st.count, cap: st.capacity, inbound, need: bd.wantAbove(st, tier), fill: (st.count + inbound) / st.capacity, top: bd.topAbove(st, tier) });
    }
    return out;
  }

  // 일꾼에게 일판을 붙인다. helperId는 이름표('worker3'·'packhand' 등)나 일꾼(Helper)이다. jobs는 helpers.js 머리말의
  // 일(job) 목록, opts: { rest: [x, z] 할 일이 없을 때 서는 자리 }. 붙인 일판(makePlanner)을 돌려준다(일꾼이 아직 없으면 null)
  helperJobs(helperId, jobs, opts = {}) {
    const h = typeof helperId === 'string' ? this.crew.get(helperId) : helperId;
    if (!h || !h.useJobs) return null;
    return h.useJobs(jobs, opts);
  }

  // 캠프 조 일판이다. 일꾼 1·2호는 제 판매대에서 다른 판매대 순으로 채운다(승진 뒤에는 그릴 쟁반도). 주방 보조는 그릴 쟁반에서 2번 판매대로 나른다.
  // 덮밥 일꾼을 사면 서빙과 덮밥 일도 붙는다. 설비가 바뀔 때만 일판을 다시 짜고, 승진한 조에는 품과 옷을 준다.
  wireCrew(animate = false) {
    const K = this.kitchen;
    const sig = [this.lines.length, this.tables.length, !!K, !!(K && K.pot), !!(K && K.bowl), this.promoted('camp'), ...CAMP_CREW.map((l) => this.crew.has(l))].join();
    if (sig !== this.crewSig) {
      this.crewSig = sig;
      for (const label of CAMP_CREW) {
        const h = this.crew.get(label);
        if (!h) continue;
        const plan = this.crewJobs(label, h);
        if (plan) h.useJobs(plan.jobs, { rest: plan.rest });
      }
    }
    for (const [crew, c] of Object.entries(CREWS)) {
      if (!this.unlocked.has(c.unlock)) continue;
      for (const label of c.labels) {
        const h = this.crew.get(label);
        if (h && !h.promo) h.promote(crew, animate);
      }
    }
  }

  // 판매대 i의 받는 곳(일판 열쇠는 그 가게: 꼬치로 바뀌어도 같다)
  tableSink(i) {
    const tb = this.tables[i];
    if (!tb) return null;
    if (!tb.boardSink) tb.boardSink = { kind: 'steak', key: tb.shop, zone: tb.shop.zone, stand: tb.cfg.stand, canAccept: () => tb.shop.canAccept(), push: (m) => tb.shop.push(m) };
    return tb.boardSink;
  }

  // 더미 src(라인 source)에서 판매대 i로 가는 일. 승진한 캠프 조는 그 더미를 윗 등급(그릴 쟁반·나눔 일꾼)이 바라는 동안 reserve장을 남긴다
  tableJob(id, src, i, primary) {
    const tb = this.tables[i];
    const sink = this.tableSink(i);
    const tier = ECON.core.tier.table;
    const heap = src.stack;
    // 남길 몫: 승진했고 윗 등급이 이 더미를 바라면 reserve장
    const keep = (h) => this.tierKeep(heap, tier, h);
    return {
      id,
      tier,
      primary,
      kind: 'steak',
      source: src,
      sink,
      want: () => roomOf(tb.shop.stack),
      stock: (h) => Math.max(0, heap.count - keep(h)),
      // 판매대가 받을 수 있는데 남겨 둔 몫('요리 몫은 남겨요' 말풍선)
      held: (h) => {
        const k = keep(h);
        if (!k || heap.count <= 0) return 0;
        const room = roomOf(tb.shop.stack) - boardOf(this).onSink(sink.key, h);
        return room > 0 ? Math.min(heap.count, k, room) : 0;
      },
    };
  }

  // 그릴 쟁반(구이 재료) 받는 곳
  grillSink() {
    const K = this.kitchen;
    if (!K) return null;
    if (!K.boardGrill) {
      const G = K.grill;
      K.boardGrill = { kind: 'steak', key: G.in, zone: ZONES.grillIn, stand: KITCHEN.grill.inStand, canAccept: () => !G.in.full, push: (m) => G.in.add(m, { dur: 0.3, arc: 0.8 }) };
    }
    return K.boardGrill;
  }

  grillJob(id, src, primary) {
    const K = this.kitchen;
    const game = this;
    // 일을 고를 때마다 등급을 읽는다(tierOf)
    return {
      id,
      get tier() {
        return tierOf(game, 'grill');
      },
      primary,
      kind: 'steak',
      source: src,
      sink: this.grillSink(),
      want: () => roomOf(K.grill.in),
      stock: () => src.stack.count,
    };
  }

  // 캠프 조 일꾼 하나의 일 목록과 쉬는 자리({ jobs, rest } 또는 일판을 안 쓰면 null)
  crewJobs(label, h) {
    const K = this.kitchen;
    const A = this.lines[0];
    const B = this.lines[1];
    const promo = this.promoted('camp');
    if (label === 'worker1' || label === 'worker2') {
      const mine = label === 'worker1' ? 0 : 1;
      const line = this.lines[mine] || A;
      const src = line.source;
      const jobs = [this.tableJob(`table${mine}`, src, mine, true)];
      if (this.tables[1 - mine]) jobs.push(this.tableJob(`table${1 - mine}`, src, 1 - mine, false));
      if (promo && K) jobs.push(this.grillJob('grill', src, false));
      return { jobs, rest: [src.stand[0], src.stand[1]] };
    }
    if (label === 'prep') {
      if (!K) return null;
      // 주방 보조가 서는 자리(kitchen.addPrep: 더미 동쪽 가장자리를 따라 0.75 남쪽)는 그 일꾼이 처음 받은 source.stand 그대로
      const line = B || A;
      if (!h.prepStand) h.prepStand = h.source && h.source.stack === line.source.stack ? [h.source.stand[0], h.source.stand[1]] : [line.source.stand[0], line.source.stand[1]];
      const src = { ...line.source, stand: h.prepStand };
      const jobs = [this.grillJob('grill', src, true)];
      if (this.tables[1]) jobs.push(this.tableJob('table1', src, 1, false));
      return { jobs, rest: h.prepStand };
    }
    if (label === 'server' || label === 'bowl') {
      // 서빙 일꾼은 덮밥 일꾼을 산 뒤 일판을 쓴다. 그 전에는 구이를 창구로 나른다.
      if (!K || !K.pot || !K.bowl) return null;
      return { jobs: this.yardJobs(label), rest: label === 'bowl' ? KITCHEN.bowlRest : KITCHEN.grill.outStand };
    }
    return null;
  }

  // 마당 일 셋(서빙·덮밥 일꾼이 나눠 한다): 구이 → 창구(서빙 일꾼의 제 일), 구이 → 솥 받침·덮밥 → 창구(덮밥 일꾼의 제 일).
  // 구이 → 창구는 솥 몫(솥 받침 빈자리만큼, ECON.pot.share판까지: 남이 솥으로 잡아 둔 몫 빼고)을 그릴 출구에 남긴다. 덮밥 → 창구는 미식가가 빈 창구에서
  // 기다리면 먼저 한다(bonus).
  yardJobs(label) {
    const K = this.kitchen;
    const P = K.pot;
    const C = K.counter;
    const bd = boardOf(this);
    const tier = ECON.core.tier.grill;
    const out = K.grill.source;
    const guiStack = C.stacks.gui;
    const jeonStack = C.stacks.jeon;
    const toCounter = { ...K.counterGuiSink(), key: guiStack };
    const toPot = {
      kind: 'gui',
      key: P.in,
      zone: ZONES.potIn,
      stand: KITCHEN.pot.inStand,
      canAccept: () => !P.in.full,
      push: (m) => P.sink.push(m),
      // 솥 출구가 꽉 차 솥이 멈췄으면 든 구이는 창구로(서로 기다리다 멎지 않게)
      divert: () => (P.out.full && P.state === 'idle' && toCounter.canAccept() ? toCounter : null),
    };
    const toJeon = { kind: 'jeon', key: jeonStack, zone: ZONES.tableD, stand: KITCHEN.counter.jeonStand, canAccept: () => C.canAccept('jeon'), push: (m) => C.push(m) };
    const potKeep = () => Math.max(0, Math.min(ECON.pot.share, P.in.space() - bd.onSink(P.in)));
    const urgent = () => C.jeonCount() === 0 && C.gourmetsWaiting() > 0;
    const server = label === 'server';
    return [
      { id: 'counter', tier, primary: server, kind: 'gui', source: out, sink: toCounter, want: () => roomOf(guiStack), stock: () => Math.max(0, out.stack.count - potKeep()) },
      { id: 'pot', tier, primary: !server, kind: 'gui', source: out, sink: toPot, want: () => P.in.space(), stock: () => out.stack.count },
      { id: 'jeon', tier, primary: !server, kind: 'jeon', source: P.source, sink: toJeon, want: () => roomOf(jeonStack), stock: () => P.out.count, bonus: () => (urgent() ? 0.5 : 0) },
    ];
  }

  // 해금 id를 맡는 단계 모듈을 찾는다. 처음 지을 때는 quiet로 1~3단계 난수 차례를 지킨다. 맡는 모듈이 없으면 null이다.
  ensureMod(id, animate) {
    const key = stageModFor(id);
    if (!key) return null;
    if (!this.mods[key]) {
      const m = this.guard(`${key} 짓기`, () => quietly(() => new (STAGE_MODS.get(key))(this, animate)));
      if (!m) return null;
      this.mods[key] = m;
      this.modArr.push(m);
    }
    return this.mods[key];
  }

  // 단계 모듈과 사건을 듣는 쪽의 오류는 여기서 받아 판이 계속 돌게 한다.
  // 오류는 콘솔에 남기고 hookErrors로 센다(검사가 콘솔 에러와 hookErrors를 센다). 불러오기 중에도 이 오류 때문에 저장이 깨진 것으로 처리되지 않게 한다(main.js).
  guard(label, fn) {
    try {
      return fn();
    } catch (e) {
      this.hookErrors = (this.hookErrors || 0) + 1;
      if (this.hookErrors <= 20) console.error(`[${label}]`, e);
      return undefined;
    }
  }

  // 사건 창구다. 'unlock'(id, animate)은 해금을 세운 뒤 보낸다(불러올 때도).
  on(evt, fn) {
    (this.listeners[evt] || (this.listeners[evt] = [])).push(fn);
  }

  emit(evt, ...args) {
    const L = this.listeners[evt];
    if (!L) return;
    for (const fn of L) {
      try {
        fn(...args);
      } catch (e) {
        this.hookErrors = (this.hookErrors || 0) + 1;
        if (this.hookErrors <= 20) console.error(`[on ${evt}]`, e);
      }
    }
  }

  // 금빛 물결 사이 시간에는 모듈들의 tideScale()을 곱한다.
  tideScale() {
    let k = 1;
    for (const m of this.modArr) if (m.tideScale) k *= m.tideScale();
    return k;
  }

  // 단계 n의 끝을 연 깃발을 세운다(1 축제·2 박람회·3 대관식·4 개장의 밤)
  setStageDone(n) {
    if (n === 1) this.finale = true;
    else if (n === 2) this.expoDone = true;
    else if (n === 3) this.coroDone = true;
    else if (n >= 4) this.lateDone[n] = true;
  }

  // 디버그·검사(tunaDock.jump(n)): n단계 시작 상태. 앞 단계 해금을 다 사고(그림 없이), 앞 단계 끝 조건(통계·강화)을 채우고,
  // 앞 단계 카드는 본 것으로, 돈은 n단계 문 값만큼. 기록에 안 남게 taint
  debugJump(n) {
    n = Math.max(1, Math.min(STAGES.length, Math.floor(n) || 1));
    this.run.taint = true;
    this.tut = 4;
    const last = LAST_STEP[n - 1] || 0;
    let mast = 0;
    for (const S of STAGES) {
      if (S.n >= n) continue;
      const nd = this.needsOf(S.finale) || {};
      for (const [k, v] of Object.entries(nd)) {
        if (k === 'mastery') mast = Math.max(mast, v);
        else this.stats[k] = Math.max(this.stats[k] || 0, v);
      }
    }
    // 강화: 앞 단계에서 뜨는 줄(when 해금이 다 앞 단계)에 고르게 나눠 조건만큼(Lv.1부터 요리 그림·별 줄이 바뀐다)
    const before = new Set(UNLOCKS.filter((u) => u.step <= last).map((u) => u.id));
    const pads = this.mastery ? this.mastery.pads.filter((p) => p.track.when.every((id) => before.has(id))) : [];
    if (pads.length && mast > 0) {
      const each = Math.ceil(mast / pads.length);
      for (const p of pads) if (p.level < each) p.setLevel(each);
    }
    for (const p of this.pads) if (p.def.step <= last && !this.unlocked.has(p.def.id)) this.unlock(p.def.id, false);
    if (this.mastery) for (const p of this.mastery.pads) if (p.level > 0) this.mastery.apply(p.track.id);
    for (const S of STAGES) {
      if (S.n >= n) continue;
      if (!Number.isFinite(this.stats[S.timeStat])) this.stats[S.timeStat] = this.stats.time;
    }
    this.finaleSeen = n > 1 || this.finaleSeen;
    this.expoSeen = n > 2 || this.expoSeen;
    this.coroSeen = n > 3 || this.coroSeen;
    for (const S of STAGES) if (S.n >= 4 && n > S.n) this.lateSeen[S.n] = true;
    const door = STAGES[n - 1].door;
    const dp = door ? this.padById.get(door) : null;
    if (dp && this.money < dp.remaining) this.addMoney(dp.remaining - this.money);
    this.refreshPads(false);
    this.recNow = undefined;
  }

  // 단계 n의 끝을 열었나
  stageDone(n) {
    return n === 1 ? !!this.finale : n === 2 ? !!this.expoDone : n === 3 ? !!this.coroDone : n >= 4 ? !!this.lateDone[n] : false;
  }

  // 단계 n의 끝까지 다 지었다: 끝을 열었고 그 단계 마디도 다 샀다(다음 단계 문이 뜰 때)
  stageBuilt(n) {
    return this.stageDone(n) && this.stepNow() > LAST_STEP[n];
  }

  // 연습 판은 기록과 완주 수에 남지 않는다.
  practiceRun() {
    return this.opts.noSave || this.autopilot.enabled || this.run.taint;
  }

  // 공정한 판은 기록을 남길 수 있는 현재 규칙의 판이다.
  fairRun() {
    return !this.practiceRun() && !this.run.legacy;
  }

  // 단계 n 끝의 기록 칸. fair는 기록 링크(share.js)와 완주 수(celebrate의 addFinal)가 읽는다
  stageResult(n) {
    const elapsed = this.stats[STAGES[n - 1].timeStat];
    const time = Number.isFinite(elapsed) ? elapsed : null;
    const fair = this.fairRun();
    return { n, time, fair };
  }

  // 축제: 본 캠프 북동쪽 울타리를 열고 부두 어귀(나무 발판)를 깐다. 생선 상자는 치우고, 0번 덩어리 구경꾼은
  // 시장 동쪽 밖(4번)으로 옮겨 간다(부두 남쪽 5번은 해체쇼 무대를 지을 때). 어귀에는 '부두 시장' 패드가 뜬다(2단계의 시작)
  festivalGate(animate) {
    if (this.gateOpen) return;
    this.gateOpen = true;
    this.decor.removeNE(animate);
    this.camp.openGate(animate);
    const L = MARKET.landing;
    const deck = makeBoardwalk(L, { seed: 2 });
    this.scene.add(deck);
    if (animate) this.popIn(deck, 0.6);
    this.landing = deck;
    this.walkRects.push(rect(L));
    const b = makeShopBanner('부두', { bg: '#2f6fa8', edge: '#f6c344' });
    b.position.set(L.x0 + 0.35, DECK_Y, L.z0 + 0.45);
    b.rotation.y = CAMERA.yaw;
    this.scene.add(b);
    if (animate) this.popIn(b, 0.7);
    this.gateBanner = b;
    this.moveCrowd(0, 4, CROWD_MARKET[0], animate);
    // 1번 판매대 참치 간판은 북쪽 끝(어귀 자리)을 비우고 남쪽 끝 바깥으로 옮긴다
    const sign = this.tables[0] && this.tables[0].sign;
    if (sign) {
      const [ax, az] = TABLES[0].pos;
      const to = new THREE.Vector3(ax + 0.6, DECK_Y, az + 2.55);
      if (!animate) sign.position.copy(to);
      else {
        const from = sign.position.clone();
        this.tweens.animate(0.5, (k) => {
          sign.position.lerpVectors(from, to, k);
          sign.position.y = DECK_Y + Math.sin(k * Math.PI) * 0.6;
        });
      }
    }
  }

  // 박람회는 시장 울타리에 전구 줄을 달아 시장 가운데 통로를 비워 둔다.
  expoDecor() {
    if (this.expoLights) return;
    const M = CAMP.market;
    const lights = makeLightString(
      [
        [[M.x0, M.z1], [M.x1, M.z1]],
        [[M.x0, CAMP.wharf.z1], [M.x0, M.z1]],
      ],
      DECK_Y + 1.0,
    );
    this.scene.add(lights);
    this.expoLights = lights;
  }

  // 설비 자리를 차지한 소품을 치운다. 사는 순간에는 줄어들며 사라지고, 불러올 때는 바로 빠진다.
  clearProps(list, animate) {
    for (const o of list) {
      if (!animate) o.removeFromParent();
      else {
        const s = o.scale.x;
        this.tweens.animate(0.35, (k) => o.scale.setScalar(Math.max(0.01, s * (1 - k))), { onDone: () => o.removeFromParent() });
      }
    }
  }

  // 요리 마당(캠프 확장처럼 한 번에): 남쪽 울타리와 쪽문을 걷고 바닥을 넓히고, 빈터의 나무를 치우고,
  // 2번 판매대 남쪽 구경꾼을 식당 손님 줄 밖(3번 자리)으로 옮긴 뒤 그릴·식당 창구·메뉴판을 세운다.
  // 카메라가 남쪽 끝까지 내려가는 것은 updateCamera가 해금을 보고 정한다
  openYard(animate) {
    this.clearProps(this.world.yard2, animate);
    this.camp.expandYard2(animate);
    this.decor.addYard2(animate);
    this.walkRects.push(rect(CAMP.yard2));
    this.moveCrowd(2, 3, CROWD_TABLE_B, animate);
    // 식당 창구는 2번 판매대의 돈 자리를 같이 쓴다(요리 마당 ← 2번 판매대라 늘 있다)
    this.kitchen = new Kitchen(this, animate);
    // 축제를 먼저 열었으면(옛 저장의 조건 면제) 전구 줄을 밀려난 울타리에 다시 건다
    if (this.festLights) this.festivalLights();
  }

  // 전구 줄은 울타리 위에 걸친다: 판매대·식당 창구 자리와 그물 밧줄이 지나는 틈은 건너뛴다.
  // 요리 마당이 있으면 남쪽 울타리가 그 끝(z 14.5)까지 밀려나 있다
  festivalLights() {
    if (this.festLights) {
      this.festLights.removeFromParent();
      this.festLights.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    const B = CAMP.base;
    const yard = this.unlocked.has('yard');
    const z1 = yard ? CAMP.yard2.z1 : CAMP.south.z1;
    const benchA = TABLES[0].pos[1];
    const benchB = TABLES[1].pos[1];
    // 식당 창구 자리(z 10.45~14.15): 판매대처럼 창구가 울타리 노릇을 한다
    const C = KITCHEN.counter;
    const c0 = C.pos[1] - C.len / 2 - 0.35;
    const c1 = C.pos[1] + C.len / 2 + 0.35;
    const east = yard ? [[[B.x1, z1], [B.x1, c1]], [[B.x1, c0], [B.x1, benchB + 1.9]]] : [[[B.x1, z1], [B.x1, benchB + 1.9]]];
    const lights = makeLightString(
      [
        [[B.x0, B.z0 + 0.6], [B.x0, 2.0]],
        [[B.x0, 6.2], [B.x0, z1]],
        [[B.x0, z1], [B.x1, z1]],
        ...east,
        [[B.x1, benchB - 1.9], [B.x1, benchA + 1.9]],
        // 1번 판매대 북쪽: 축제 때 열린 부두 어귀 문(MARKET.gate) 앞까지만
        [[B.x1, benchA - 1.9], [B.x1, MARKET.gate.z1]],
      ],
      DECK_Y + 1.0,
    );
    this.scene.add(lights);
    this.festLights = lights;
  }

  // 축제는 울타리에 전구 줄을 달아 캠프 가운데 길을 비워 둔다.
  festivalDecor() {
    this.festivalLights();
  }

  // 단계 끝을 열면 공통 불꽃을 터뜨리고 그 단계의 완성 카드를 띄운다.
  celebrate(kind = 'festival') {
    const stage = STAGE_BY_FINALE[kind] || STAGES[0];
    this.setStageDone(stage.n);
    // 마지막 단계 끝(개장의 밤): 이 기기에서 끝까지 간 판 수(시작 화면 금빛 참치, titletunas.js). 공정한 판만
    if (stage.n === STAGES.length && this.stageResult(stage.n).fair) addFinal(this.run.id);
    // 축하부터 완성 카드를 닫을 때까지 목표 띠·화살표는 쉰다(updateGoal: 그 단계 카드를 보고 닫았으면 다시 뜬다). 화면만 바꾼다(저장하지 않는다)
    this.goalRest = stage.n;
    // 마지막 단계는 제 잔치(개장의 밤)를 직접 연다. 카드는 그 장면이 끝나고 숨을 돌린 뒤에 뜬다
    const mod = this.mods[stage.key];
    if (mod && mod.opening && this.guard(`${stage.name} 열기`, () => mod.opening())) {
      this.cardsDue.push({ n: stage.n, at: this.stats.time + 1 });
      return;
    }
    this.audio.fanfare();
    // 잠깐 숨을 멈췄다가(0.25초) 터진다
    this.hitstop = 0.25;
    if (!this.reduceMotion) this.shake = 0.8;
    const colors = ['#ef5a3c', '#f6c344', '#3a8ad6', '#4fd17c', '#ffffff', '#ff8fb1', '#b38cff'];
    for (let i = 0; i < 10; i++) {
      setTimeout(() => {
        // 폰 화면에도 들어오도록 플레이어 둘레 낮은 하늘에서 불꽃을 터뜨린다.
        const r = Math.random;
        _v2.set(this.player.x + (r() - 0.5) * 7, DECK_Y + 3 + r() * 2, this.player.z - 1 + (r() - 0.5) * 5);
        this.particles.emit(_v2, { count: 70, colors, speed: 7, up: 3, size: 0.14, life: 1.8, gravity: -4, drag: 1.4, flat: true });
        this.audio.firework();
      }, 250 + i * 260);
    }
    this.cheer(1, 4);
    this.buzz([40, 60, 40, 60, 120]);
    // 1~3단계는 마지막 불꽃이 질 때까지 벽시계로 잰다(FINALE_DELAY).
    // 4단계는 cardSpec.delay를 게임 시계로 잰다(cardTick). 메뉴나 숨은 탭에서 느려지거나 멈춘 연출을 카드가 앞지르지 않게 한다.
    const spec = stage.cardSpec;
    if (spec && Number.isFinite(spec.delay)) this.cardsDue.push({ n: stage.n, at: this.stats.time + spec.delay / 1000 });
    else setTimeout(() => this.showStageCardFor(stage.n), FINALE_DELAY);
  }

  // 게임 시계로 기다리는 4단계 완성 카드(celebrate가 건 cardsDue): 진행 중인 프레임마다(update) 때가 됐으면 띄운다. 멈춘 동안(메뉴·계획
  // 화면)과 숨은 탭(프레임이 안 돈다)에는 게임 시계가 서 있으니 카드도 기다린다. 한 번에 하나(카드가 게임을 멈춘다).
  // 자동 플레이 판도 사람 판과 같다: 카드를 닫을 사람이 없는 도구는 1~3단계 카드처럼 제가 닫는다.
  cardTick() {
    const c = this.cardsDue[0];
    if (!c || this.stats.time < c.at || this.pilot || this.modArr.some((m) => m.busy && m.busy())) return;
    this.cardsDue.shift();
    this.showStageCardFor(c.n);
  }

  // 완성 카드의 계속 단추는 다음 문으로 갈 수 있으면 단계 이름을 쓴다('4단계: 참치랜드로').
  // 다음 문이 없거나 이미 샀거나 앞 단계에 남은 설비가 있으면 '계속 장사하기'를 쓴다.
  nextStageCta(n) {
    const nx = STAGES[n];
    if (!nx || !nx.door || !STAGE_READY[nx.n] || this.unlocked.has(nx.door) || !this.stageBuilt(n)) return '계속 장사하기';
    return `${nx.n}단계: ${nx.name}${toJosa(nx.name)}`;
  }

  // 단계 n의 완성 카드
  showStageCardFor(n) {
    if (n === 1) this.showFinale();
    else if (n === 2) this.showExpo();
    else if (n === 3) this.showCoronation();
    else this.showStageCard(n);
  }

  // 4단계 끝에서 처음부터 그 끝까지의 전체 시간과 그 단계 구간 최고를 같은 칸에 적는다(진짜 완주만).
  recordBestN(n) {
    const S = STAGES[n - 1];
    const s = this.stats;
    const time = s.time;
    s[S.timeStat] = time;
    if (!this.fairRun()) return;
    const best = Game.loadBestN(n);
    const p = s[STAGES[n - 2].timeStat];
    const prevEnd = Number.isFinite(p) && p > 0 && p < time ? p : null;
    const split = prevEnd === null ? null : time - prevEnd;
    const newTotal = !best || time < best.time;
    const newSplit = split !== null && (!best || best.split === null || split < best.split);
    if (!newTotal && !newSplit) return;
    const rec = newTotal ? { time, prevEnd, prev: best ? best.time : null, at: Date.now() } : { time: best.time, prevEnd: best.prevEnd, prev: best.prev, at: best.at };
    rec.split = newSplit ? split : best ? best.split : null;
    try {
      localStorage.setItem(S.bestKey, JSON.stringify(rec));
      this.newRecords[n] = { total: newTotal, split: newSplit };
    } catch {
      /* 저장소가 막혀 있으면 기록 없이 */
    }
  }

  // 4단계 최고 기록 { time, prevEnd, split, prev, at } 또는 null
  static loadBestN(n) {
    try {
      const raw = localStorage.getItem(STAGES[n - 1].bestKey);
      const b = raw ? JSON.parse(raw) : null;
      if (!b || typeof b.time !== 'number' || !Number.isFinite(b.time) || b.time <= 0) return null;
      const pos = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
      const prev = pos(b.prev);
      return { time: b.time, prevEnd: pos(b.prevEnd), split: pos(b.split), prev: prev !== null && prev > b.time ? prev : null, at: pos(b.at) };
    } catch {
      return null;
    }
  }

  // 4단계 완성 카드(#finale4)는 단계 조각 파일의 cardSpec을 읽어 src/cards.js가 짓는다.
  // 마지막 단계 카드(판 전체를 맺는 카드)는 시간을 한 꼴(12:34)로만 쓴다: 시간줄(cards.js fillRunBlock)과 기록 줄·머리글이 같은 꼴
  showStageCard(n) {
    const S = STAGES[n - 1];
    const el = document.getElementById(S.card);
    if (!el) return;
    const s = this.stats;
    const last = n === STAGES.length;
    const fmt = last ? formatClock : formatTime;
    const set = (k, v) => {
      const node = el.querySelector(`[data-k="${k}"]`);
      if (node) node.textContent = v;
    };
    const total = Number.isFinite(s[S.timeStat]) ? s[S.timeStat] : s.time;
    const pe = s[STAGES[n - 2].timeStat];
    const prevEnd = Number.isFinite(pe) && pe <= total ? pe : null;
    set('total', formatTime(total));
    set('prev', prevEnd === null ? '-' : formatTime(prevEnd));
    set('split', prevEnd === null ? '-' : formatTime(total - prevEnd));
    // 줄 값은 통계에서 읽는다(강화 합 mastery는 needValue가 강화 패드에서 읽는다).
    for (const r of (S.cardSpec && S.cardSpec.rows) || []) {
      const v = this.needValue(r.k);
      set(r.k, `${v.toLocaleString('en-US')}${r.unit || ''}`);
    }
    set('revenue', `$${s.revenue.toLocaleString('en-US')}`);
    set('rumor', S.rumor);
    // 머리글(대관식 카드와 같은 규칙): 처음 끝낸 판은 이야기 줄(카드 자료의 kicker), 앞 기록을 깬 판만 새 기록과 빨라진 시간
    const best = Game.loadBestN(n);
    const near = (a, b) => a !== null && b !== null && Math.abs(a - b) < 1e-6;
    const fresh = (this.newRecords[n] && this.newRecords[n].total) || (!!best && near(best.time, total));
    const freshSplit = (this.newRecords[n] && this.newRecords[n].split) || (!!best && prevEnd !== null && near(best.split, total - prevEnd));
    const story = S.cardSpec ? S.cardSpec.kicker : '';
    const firstRun = !best || (fresh && best.prev === null);
    const gain = fresh && best && best.prev !== null ? Math.floor(best.prev - total) : 0;
    const short = last ? formatClock : (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}분 ${String(sec % 60).padStart(2, '0')}초` : `${sec}초`);
    set('kicker', firstRun ? story : fresh ? (gain >= 1 ? `새 기록! ${short(gain)} 빨라졌어요` : '새 기록이에요!') : freshSplit ? `${n}단계 새 기록이에요!` : story);
    const keep = (str) => str.replace(/ /g, '\u00a0');
    const bests = best ? [`${S.post} 최고 ${fmt(best.time)}`, best.split !== null ? `${n}단계 최고 ${fmt(best.split)}` : ''].filter(Boolean) : [];
    set('best', bests.map(keep).join('\u00a0· '));
    const practice = this.practiceRun();
    set('note', this.run.legacy ? '예전 버전 캠프라 기록이 남지 않아요' : practice ? '연습 판이라 기록이 남지 않아요' : '');
    // 마지막 단계 카드는 판 전체 시간줄과 잡은 것 줄(대왕 참치·황금 참치·이긴 고래·바다 친구)을 늘 펼쳐 둔다.
    fillRunBlock(el, s);
    // 다음 문 패드로 갈 수 있으면 단추에 그 단계 이름을 쓴다. 마지막 단계는 '계속 장사하기'다.
    const cont = document.getElementById(`btn-continue${n}`);
    if (cont) cont.textContent = this.nextStageCta(n);
    if (this.onFinale) this.onFinale(n, el);
    el.hidden = false;
    // 카드가 화면을 넘으면 소문 줄을 접는다(레이아웃을 한 번 읽는다: 카드가 뜰 때 한 번)
    fitCard(el);
    this.paused = true;
    if (n >= 4) this.lateSeen[n] = true;
    this.save();
    try {
      const btn = document.getElementById(`btn-continue${n}`);
      if (btn) btn.focus();
    } catch {
      /* 포커스를 못 줘도 진행 */
    }
  }

  // 대관식(3단계 끝): 처음부터 대관식까지의 전체 시간을 이 기기 기록으로. 박람회 기록과 같은 규칙으로
  // 진짜 완주만 적는다: 봇·저장 안 함·디버그 손잡이를 쓴 판·옛 버전에서 이어 온 판은 적지 않는다
  // 같은 기록 칸에 3단계 구간 최고(split = 대관식 - 박람회)도 둔다: 전체 기록이 아니어도 3단계가 더 빨랐으면 그것만 고쳐 적는다.
  // prev: 이 전체 기록이 깬 앞 기록(카드가 얼마나 빨라졌는지 말한다. 새로 고친 뒤 다시 띄워도 같게)
  recordBest3() {
    const s = this.stats;
    const time = s.time;
    s.coroTime = time;
    if (!this.fairRun()) return;
    const best = Game.loadBest3();
    const expo = Number.isFinite(s.expoTime) && s.expoTime > 0 && s.expoTime < time ? s.expoTime : null;
    const split = expo === null ? null : time - expo;
    const newTotal = !best || time < best.time;
    const newSplit = split !== null && (!best || best.split === null || split < best.split);
    if (!newTotal && !newSplit) return;
    const rec = newTotal ? { time, expo, prev: best ? best.time : null, at: Date.now() } : { time: best.time, expo: best.expo, prev: best.prev, at: best.at };
    rec.split = newSplit ? split : best ? best.split : null;
    try {
      localStorage.setItem(BEST3_KEY, JSON.stringify(rec));
      if (newTotal) this.newRecord3 = true;
      if (newSplit) this.newSplit3 = true;
    } catch {
      /* 저장소가 막혀 있으면 기록 없이 */
    }
  }

  // 대관식 최고 기록 { time, expo, split, prev, at } 또는 null. split(3단계 최고) 칸이 없던 기록은 그 판의 3단계 시간으로 친다
  static loadBest3() {
    try {
      const raw = localStorage.getItem(BEST3_KEY);
      const b = raw ? JSON.parse(raw) : null;
      if (!b || typeof b.time !== 'number' || !Number.isFinite(b.time) || b.time <= 0) return null;
      const pos = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
      const expo = typeof b.expo === 'number' && Number.isFinite(b.expo) ? b.expo : null;
      const split = pos(b.split) ?? (expo !== null && expo > 0 && expo < b.time ? b.time - expo : null);
      const prev = pos(b.prev);
      return { time: b.time, expo, split, prev: prev !== null && prev > b.time ? prev : null, at: pos(b.at) };
    } catch {
      return null;
    }
  }

  // 3단계 완성 카드
  showCoronation() {
    const el = document.getElementById('finale3');
    if (!el) return;
    const s = this.stats;
    const set = (k, v) => {
      const n = el.querySelector(`[data-k="${k}"]`);
      if (n) n.textContent = v;
    };
    const total = Number.isFinite(s.coroTime) ? s.coroTime : s.time;
    const t2 = Number.isFinite(s.expoTime) && s.expoTime <= total ? s.expoTime : null;
    set('total', formatTime(total));
    set('expo', t2 === null ? '-' : formatTime(t2));
    set('time3', t2 === null ? '-' : formatTime(total - t2));
    set('otoro', `${s.otoro.toLocaleString('en-US')}접시`);
    set('royals', `${s.royals.toLocaleString('en-US')}번`);
    set('bluefin', `${s.bluefin.toLocaleString('en-US')}마리`);
    set('revenue', `$${s.revenue.toLocaleString('en-US')}`);
    // 대관식 직후 새로 고쳐 다시 띄울 때도 이번 판이 기록이면 그렇게 말한다(전체 기록, 아니면 3단계 구간 기록)
    const best = Game.loadBest3();
    const split = t2 === null ? null : total - t2;
    const near = (a, b) => a !== null && b !== null && Math.abs(a - b) < 1e-6;
    const fresh = this.newRecord3 || (!!best && near(best.time, total));
    const freshSplit = this.newSplit3 || (!!best && near(best.split, split));
    // 새 전체 기록이면 깬 앞 기록보다 얼마나 빨라졌는지. 320px 폰에서 머리글이 한 줄에 들어가게 짧게('1분 05초', '42초')
    const gain = fresh && best && best.prev !== null ? Math.floor(best.prev - total) : 0;
    const short = (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}분 ${String(sec % 60).padStart(2, '0')}초` : `${sec}초`);
    // 머리글: 처음 끝낸 판은 이야기 줄, 앞 기록을 깬 판만 새 기록(3단계 구간 기록도 앞 구간 기록이 있을 때만)
    const story = '참치 왕이 되었어요!';
    const firstRun = !best || (fresh && best.prev === null);
    set('kicker', firstRun ? story : fresh ? (gain >= 1 ? `새 기록! ${short(gain)} 빨라졌어요` : '새 기록이에요!') : freshSplit ? '3단계 새 기록이에요!' : story);
    set('rumor', STAGES[2].rumor);
    // '대관식 최고 … · 3단계 최고 …': 좁은 폰에서는 두 마디 사이에서만 줄을 바꾼다(마디 안은 붙는 띄어쓰기, 가운뎃점은 앞 마디에 붙어 줄이
    // '·'로 시작하지 않는다). 줄을 더 늘리지 않는다
    const keep = (str) => str.replace(/ /g, '\u00a0');
    const bests = best ? [`대관식 최고 ${formatTime(best.time)}`, best.split !== null ? `3단계 최고 ${formatTime(best.split)}` : ''].filter(Boolean) : [];
    set('best', bests.map(keep).join('\u00a0· '));
    const practice = this.practiceRun();
    set('note', this.run.legacy ? '예전 버전 캠프라 기록이 남지 않아요' : practice ? '연습 판이라 기록이 남지 않아요' : '');
    const cont = document.getElementById('btn-continue3');
    if (cont) cont.textContent = this.nextStageCta(3);
    if (this.onFinale) this.onFinale();
    el.hidden = false;
    fitCard(el);
    this.paused = true;
    this.coroSeen = true;
    this.save();
    try {
      const btn = document.getElementById('btn-continue3');
      if (btn) btn.focus();
    } catch {
      /* 포커스를 못 줘도 진행 */
    }
  }

  // 축제(1단계 끝): 1단계 시간을 적어 둔다(완성 카드와 박람회 카드의 구간 시간). 기록은 박람회 때 정해진다(recordBest)
  recordFest() {
    this.stats.festTime = this.stats.time;
  }

  // 박람회(2단계 끝): 이 판의 기록(처음부터 박람회까지의 전체 시간)을 적는다.
  // 진짜 완주만 이 기기의 최고 기록에 올린다: 봇·저장 안 함·디버그 손잡이를 쓴 판·옛 규칙에서 이어 온 판은 적지 않는다
  recordBest() {
    const s = this.stats;
    const time = s.time;
    s.expoTime = time;
    if (!this.fairRun()) return;
    const best = Game.loadBest();
    if (best && best.time <= time) return;
    const fest = Number.isFinite(s.festTime) && s.festTime > 0 && s.festTime < time ? s.festTime : null;
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify({ time, fest, at: Date.now(), prev: best ? best.time : null }));
      this.newRecord = true;
    } catch {
      /* 저장소가 막혀 있으면 기록 없이 */
    }
  }

  showExpo() {
    const el = document.getElementById('finale2');
    if (!el) return;
    const s = this.stats;
    const set = (k, v) => {
      const n = el.querySelector(`[data-k="${k}"]`);
      if (n) n.textContent = v;
    };
    const total = Number.isFinite(s.expoTime) ? s.expoTime : s.time;
    const t1 = Number.isFinite(s.festTime) && s.festTime <= total ? s.festTime : null;
    set('total', formatTime(total));
    set('time1', t1 === null ? '-' : formatTime(t1));
    set('time2', t1 === null ? '-' : formatTime(total - t1));
    set('sushi', `${s.sushi.toLocaleString('en-US')}접시`);
    set('shows', `${s.shows.toLocaleString('en-US')}번`);
    set('tourists', `${s.tourists.toLocaleString('en-US')}명`);
    set('revenue', `$${s.revenue.toLocaleString('en-US')}`);
    // 박람회 직후 새로 고침해서 다시 띄울 때도 이번 판이 최고 기록이면 새 기록으로 알린다
    const best = Game.loadBest();
    const fresh = this.newRecord || (!!best && Math.abs(best.time - total) < 1e-6);
    // 머리글: 처음 끝낸 판은 이야기 줄, 앞 기록을 깬 판만 '새 기록'(처음 끝낸 순간에 이야기가 덮이지 않게)
    set('kicker', fresh && best && best.prev !== null ? '새 기록이에요!' : '부두 시장에 박람회가 열렸어요');
    set('rumor', STAGES[1].rumor);
    set('best', best ? `최고 기록 ${formatTime(best.time)}` : '');
    // 카드를 닫으면 3단계 문(참치 왕국 패드)이 뜨는 판이면 그쪽으로 이끈다(축제 카드의 '2단계: 부두 시장으로'처럼).
    // 2단계에 빈 곳이 남은 옛 저장(패드는 남은 것을 다 사야 뜬다)과 이미 왕국을 연 판은 그대로
    const cont = document.getElementById('btn-continue2');
    if (cont) cont.textContent = this.unlocked.has('kingdom') || !this.stageBuilt(2) ? '계속 장사하기' : '3단계: 참치 왕국으로';
    // 카드가 뜨기 전에 연 캠프 계획을 닫는다(main.js)
    if (this.onFinale) this.onFinale();
    el.hidden = false;
    fitCard(el);
    this.paused = true;
    this.expoSeen = true;
    this.save();
    try {
      const btn = document.getElementById('btn-continue2');
      if (btn) btn.focus();
    } catch {
      /* 포커스를 못 줘도 진행 */
    }
  }

  // 저장의 판 이름표를 이어 쓰고, 쓸 수 있는 이름표가 없으면 새로 짓는다
  static savedRunId(d) {
    const run = d && d.run && typeof d.run === 'object' ? d.run : null;
    return run && validRunId(run.id) ? run.id : newRunId();
  }

  showFinale() {
    const el = this.ui.el.finale;
    const s = this.stats;
    const set = (k, v) => {
      const n = el.querySelector(`[data-k="${k}"]`);
      if (n) n.textContent = v;
    };
    set('time', formatTime(s.festTime ?? s.time));
    set('caught', `${s.caught.toLocaleString('en-US')}마리`);
    set('sold', `${s.sold.toLocaleString('en-US')}장`);
    set('revenue', `$${s.revenue.toLocaleString('en-US')}`);
    // 식당 창구에서 판 요리(구이는 손님, 덮밥은 미식가), 대접한 미식가, 다 채운 주문
    set('dishes', `구이 ${s.dishes.toLocaleString('en-US')}판 · 덮밥 ${s.jeongol.toLocaleString('en-US')}그릇`);
    set('gourmets', `${s.gourmets.toLocaleString('en-US')}명`);
    set('orders', `${s.orders.toLocaleString('en-US')}번`);
    // 요리 마당도 주문 썰매도 없이 끝낸 판(옛 저장의 조건 면제)은 세 칸을 접는다: '구이 0판 · 덮밥 0그릇'만 늘어서지 않게
    const noKitchen = !this.unlocked.has('yard') && !this.unlocked.has('orders') && !s.dishes && !s.jeongol && !s.gourmets && !s.orders;
    for (const k of ['dishes', 'gourmets', 'orders']) {
      const n = el.querySelector(`[data-k="${k}"]`);
      if (n && n.parentElement) n.parentElement.hidden = noKitchen;
    }
    // 1단계는 구간이다(기록은 박람회 때 정해진다): 이 기기 최고 기록 판의 1단계 시간만 견줄 수 있게 보여 준다
    const best = Game.loadBest();
    set('kicker', '캠프에 축제가 열렸어요');
    set('rumor', STAGES[0].rumor);
    set('best', best && best.fest !== null ? `최고 기록 판은 1단계를 ${formatTime(best.fest)}에 마쳤어요` : '');
    // 박람회에서 기록이 되는 판만 그렇게 말한다(recordBest가 건너뛰는 판: 옛 버전에서 이어 온 판, 자동 플레이·저장 안 함·디버그 판)
    const practice = this.practiceRun();
    set('note', this.run.legacy ? '예전 버전 캠프라 기록이 남지 않아요' : practice ? '연습 판이라 기록이 남지 않아요' : '시계는 계속 가요 · 다음 기록은 2단계 참치 박람회예요');
    // 좁은 화면에서도 가운뎃점과 박람회 이름은 한 덩어리로 줄을 바꾼다
    const note = el.querySelector('[data-k="note"]');
    if (note && !this.run.legacy && !practice) {
      const nobr = (t) => Object.assign(document.createElement('span'), { className: 'nobr', textContent: t });
      note.replaceChildren(nobr('시계는 계속 가요 ·'), ' 다음 기록은 ', nobr('2단계 참치 박람회예요'));
    }
    const cont = document.getElementById('btn-continue');
    // 시장 패드가 아직 없는 판(옛 규칙으로 1단계에 빈 곳을 남기고 축제를 연 판)에는 시장으로 가라고 하지 않는다
    if (cont) cont.textContent = this.unlocked.has('market') || this.stepNow() <= LAST_STEP1 ? '계속 장사하기' : '2단계: 부두 시장으로';
    if (this.onFinale) this.onFinale();
    el.hidden = false;
    fitCard(el);
    this.paused = true;
    this.finaleSeen = true;
    this.save();
    try {
      const btn = document.getElementById('btn-continue');
      if (btn) btn.focus();
    } catch {
      /* 포커스를 못 줘도 진행 */
    }
  }

  // ───────────── 상호작용 ─────────────
  // 화물 썰매 전에는 한 종류만 든다. 화물 썰매·쾌속 썰매(carry.mixed)부터는 종류를 섞어 싣는다.
  // 집는 곳(source)은 그 칸에 ECON.core.carry.pick.dwell초 서 있어야(걸음 pick.still 이하) 싣기 시작한다: 지나가기만 해서는 안 실린다.
  // 시작한 뒤에는 그 칸 안에서 움직여도 계속 싣고, 칸을 나가면 처음부터. 서 있는 동안 발밑 고리(pickRing)가 찬다.
  // 내려놓는 곳(sink)은 밟으면 바로 받는 종류만 받는다(판매대는 스테이크, 덮밥 솥은 구이, 식당 창구는 구이·덮밥, 주문 썰매는 아직 모자란 종류).
  // 칸 안의 받는 곳마다(배열 차례) 품의 맨 위 줄부터 내려가며 그곳이 지금 받는 첫 줄의 맨 위 하나를 내려놓는다: 주문 썰매는 모자란 종류를
  // 한 번 서서 다 받는다. 집는 곳은 섞어 싣기 전에는 손에 든 것과 같은 종류일 때만 집는다.
  // 옮기기는 every초에 하나씩이다(프레임이 every보다 길면 한 프레임에 여럿: 30·60·120fps 모두 초당 약 30개)
  interact(dt) {
    if (this.pilot) return;
    const p = this.player;
    const c = p.carry;
    const mixed = c.mixed;
    const here = (z) => inZone(z, p.x, p.z);
    const takes = (sink, k) => (sink.accepts ? sink.accepts(k) : k === 'steak');
    const PK = ECON.core.carry.pick;
    const still = p.speed <= PK.still;
    // 서서 싣기: 지금 선 집는 칸(칸 객체로 센다: 같은 칸을 쓰는 꺼내는 칸·되돌리는 선반은 한 시계). 문턱 전에 움직이면 처음부터(패드와 같다)
    let zone = null;
    for (const src of this.sources) {
      if (here(src.zone)) {
        zone = src.zone;
        break;
      }
    }
    if (zone !== this.pickZone) {
      this.pickZone = zone;
      this.pickT = 0;
    }
    if (!zone || (this.pickT < PK.dwell && !still)) this.pickT = 0;
    else this.pickT += dt;
    const armed = !!zone && this.pickT >= PK.dwell;
    const waiting = !!zone && !armed && this.sources.some((s) => s.zone === zone && this.pickable(s));
    this.drawPickRing(waiting && this.pickT > 0 ? this.pickT / PK.dwell : 0);
    // 집을 것이 있는 칸을 0.5초 넘게 걸어서 지나면 한 번 알려 준다(옛 규칙에 익은 판)
    this.passT = waiting && !still ? this.passT + dt : 0;
    if (this.passT > 0.5) this.notifyOnce('pickStand', '잠깐 서면 실려요', '지나가기만 하면 안 실려요 · 발밑 고리가 차면 실어요', 'info');
    // 말풍선 넷('한 종류만'·'안 받아요'·'꽉 찼어요'·'못 집어요')은 서 있는 동안만 0.4초를 센다: 지나가기만 하면 뜨지 않게
    let mixing = false;
    if (c.count > 0 && !c.full && !mixed) {
      for (const src of this.sources) {
        if (src.stack.count > 0 && here(src.zone) && src.kind !== c.kind) mixing = true;
      }
    }
    this.mixT = mixing && still ? this.mixT + dt : 0;
    if (this.mixT > 0.4) this.ui.bubble('mix', _v.set(p.x, DECK_Y + 2.2, p.z), '한 종류만 들 수 있어요', 'warn');
    // 그곳이 받지 않는 물건을 들고 서 있으면 왜 내려놓을 수 없는지 알려 준다.
    // 그 칸의 받는 곳 하나라도 품의 어느 종류든 받으면 말하지 않는다. 말은 받는 곳마다(sink.refuse: 글 또는 종류를 받아 글을 돌려주는 함수)
    let refuse = null;
    if (c.count > 0 && !mixing) {
      const kinds = mixed ? c.kinds() : [c.kind];
      for (const sink of this.sinks) {
        if (!here(sink.zone)) continue;
        if (kinds.some((k) => takes(sink, k))) {
          refuse = null;
          break;
        }
        const r = typeof sink.refuse === 'function' ? sink.refuse(c.kind) : sink.refuse;
        if (r && !refuse) refuse = r;
      }
    }
    this.refuseT = refuse && still ? this.refuseT + dt : 0;
    if (this.refuseT > 0.4) this.ui.bubble('refuse', _v.set(p.x, DECK_Y + 2.2, p.z), refuse, 'warn');
    // 받는 종류를 들고 섰는데 자리가 없다(sink.fullText: 글 또는 종류를 받아 글을 돌려주는 함수, 없으면 말하지 않는다).
    // 되돌리는 칸처럼 일부러 안 받는 곳은 fullText를 두지 않는다. 그 칸의 받는 곳 하나라도 지금 받으면 말하지 않는다
    let full = null;
    if (c.count > 0 && !mixing && !refuse) {
      const kinds = mixed ? c.kinds() : [c.kind];
      for (const sink of this.sinks) {
        if (!here(sink.zone)) continue;
        const ks = kinds.filter((k) => takes(sink, k));
        if (!ks.length) continue;
        if (ks.some((k) => sink.canAccept(k))) {
          full = null;
          break;
        }
        const t = typeof sink.fullText === 'function' ? sink.fullText(ks[0]) : sink.fullText;
        if (t && !full) full = t;
      }
    }
    this.fullT = full && still ? this.fullT + dt : 0;
    if (this.fullT > 0.4) this.ui.bubble('full', _v.set(p.x, DECK_Y + 2.2, p.z), full, 'warn');
    // 집는 곳에 섰는데 지금은 못 집는다(src.hold가 있는 곳만: 솥 선반은 식당 창구가 받을 만큼만 집힌다). 왜 안 집히는지 알린다
    let hold = null;
    if (!c.full && !mixing && !refuse && !full) {
      for (const src of this.sources) {
        if (!src.hold || src.stack.count === 0 || !here(src.zone)) continue;
        if (c.count > 0 && !mixed && c.kind !== src.kind) continue;
        if (src.canTake && !src.canTake()) hold = typeof src.hold === 'function' ? src.hold() : src.hold;
      }
    }
    this.holdT = hold && still ? this.holdT + dt : 0;
    if (this.holdT > 0.4) this.ui.bubble('hold', _v.set(p.x, DECK_Y + 2.2, p.z), hold, 'warn');
    // 내려놓기가 먼저다(내려놓을 것이 있는 동안은 집지 않는다). 옮길 것이 없으면 시계를 0에 둔다: 쉬는 동안 몫을 모으지 않고,
    // 쉰 뒤 첫 프레임은 하나만 옮긴다(그 프레임의 dt는 칸에 오기 전의 시간이다)
    if (this.xferT > 0) this.xferT -= dt;
    while (this.xferT <= 0) {
      let every = 0;
      if (this.dropOne()) every = ECON.core.carry.drop.every;
      else if (armed && this.pickOne()) every = PK.every;
      if (!every) {
        this.xferT = 0;
        break;
      }
      this.xferT += every;
    }
  }

  // 썰매 타기(player.js)가 비켜 갈 일터 자리: 집고 놓는 칸, 돈다발, 서서 일하는 발판, 지금 뜬 패드. 산 것이나 뜬 패드가 바뀔 때만 다시 모은다
  rideSpots() {
    let pads = 0;
    for (const p of this.pads) if (p.visible && !p.done) pads = (pads * 31 + p.def.step + 1) % 1e9;
    const royal = this.kingdom && this.kingdom.royal;
    const live = !!royal && royal.live;
    const key = `${this.unlocked.size}|${pads}|${this.sources.length}|${this.sinks.length}|${live}`;
    if (key !== this.spots.key) {
      const zones = new Set();
      for (const s of this.sources) zones.add(s.zone);
      for (const s of this.sinks) zones.add(s.zone);
      for (const p of this.cashPiles()) zones.add(p.zone);
      for (const n of this.nets) zones.add(n.zone);
      if (this.harpoon) zones.add(this.harpoon.zone);
      if (this.kitchen) zones.add(ZONES.cookSpot);
      if (this.market && this.unlocked.has('sushi')) zones.add(ZONES.sushiSpot);
      if (this.kingdom) {
        if (this.kingdom.net) zones.add(this.kingdom.net.zone);
        if (this.kingdom.bar) zones.add(KINGDOM.spot);
        if (live) zones.add(KINGDOM.royalServe);
      }
      for (const p of this.pads) if (p.visible && !p.done) zones.add({ x: p.x, z: p.z, r: 1 });
      zones.delete(undefined);
      this.spots = { key, list: [...zones] };
    }
    return this.spots.list;
  }

  // 플레이어가 집는 곳 src에서 지금 하나 집을 수 있나(서 있기 문턱은 따로 본다)
  pickable(src) {
    const c = this.player.carry;
    if (src.stack.count === 0) return false;
    if (c.mixed) {
      if (!c.fits(src.kind || src.stack.kind)) return false;
    } else if (c.full || (c.count > 0 && c.kind !== src.kind)) return false;
    // 지금은 집을 수 없는 곳(포장대 선반: 수출선이 더 살 만큼만 집는다)
    return !src.canTake || src.canTake();
  }

  // 선 칸의 받는 곳에 하나 내려놓는다. 내려놓았으면 true
  dropOne() {
    const p = this.player;
    const c = p.carry;
    if (c.count === 0) return false;
    for (const sink of this.sinks) {
      if (!inZone(sink.zone, p.x, p.z)) continue;
      let item = null;
      if (!c.mixed) {
        const k = c.kind;
        if (!(sink.accepts ? sink.accepts(k) : k === 'steak') || !sink.canAccept(k)) continue;
        item = c.take();
      } else {
        const k = this.dropKind(sink);
        if (!k) continue;
        item = c.takeKind(k);
      }
      sink.push(item);
      this.audio.drop(c.count);
      return true;
    }
    return false;
  }

  // 선 칸의 집는 곳에서 하나 집는다. 집었으면 true
  pickOne() {
    const p = this.player;
    const c = p.carry;
    for (const src of this.sources) {
      if (!inZone(src.zone, p.x, p.z) || !this.pickable(src)) continue;
      c.add(src.stack.take(), { dur: 0.22, arc: 0.7 });
      this.audio.pick(c.count);
      return true;
    }
    return false;
  }

  // 발밑 채움 고리: f(0..1)만큼 찬 고리를 플레이어 발밑에 그린다(0이면 숨긴다). 처음 쓸 때 따로 도는 난수 안에서 짓는다(fx.js aside)
  drawPickRing(f) {
    if (f <= 0) {
      if (this.pickRing) this.pickRing.visible = false;
      return;
    }
    if (!this.pickRing) {
      this.pickRing = aside(() => {
        const geo = new THREE.RingGeometry(0.52, 0.64, PICK_RING_SEGS, 1, Math.PI / 2, Math.PI * 2);
        const mat = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 2;
        this.scene.add(m);
        return m;
      });
    }
    const p = this.player;
    this.pickRing.position.set(p.x, p.root.position.y + 0.04, p.z);
    this.pickRing.geometry.setDrawRange(0, 6 * Math.max(1, Math.ceil(PICK_RING_SEGS * Math.min(1, f))));
    this.pickRing.visible = true;
  }

  // 섞어 실은 품에서 받는 곳 sink에 내려놓을 종류: 맨 위 줄부터 내려가며 그곳이 받고 지금 자리가 있는 첫 종류(없으면 null)
  dropKind(sink) {
    const runs = this.player.carry.runs();
    for (let i = runs.length - 1; i >= 0; i--) {
      const k = runs[i][0];
      if ((sink.accepts ? sink.accepts(k) : k === 'steak') && sink.canAccept(k)) return k;
    }
    return null;
  }

  // 안내가 보는 손(섞어 실은 품도): kind를 들었나 / 지금 kind를 더 집을 수 있나(빈손, 같은 종류, 섞어 싣는 품이면 자리만 있으면)
  holds(kind) {
    return this.player.carry.countOf(kind) > 0;
  }

  canPick(kind) {
    const c = this.player.carry;
    if (c.count === 0) return true;
    if (!c.fits(kind)) return false;
    return c.mixed || c.kind === kind;
  }

  // ───────────── 목표 안내 ─────────────
  // dt: 지난 프레임 길이(진행 중이 아니면 0 → 힌트 시계가 멈춘다)
  updateGoal(t, dt = 0) {
    // 배·놀이기구를 모는 동안은 그쪽이 띠와 화살표를 쓴다
    if (this.pilot && this.pilot.goal) {
      this.goalPad = null;
      this.arrow.visible = false;
      this.pointer.visible = false;
      this.pilot.goal(t, dt);
      return;
    }
    let text = '';
    // 문구가 바뀌어도 같은 단계면 띠가 다시 튀어나오지 않게 하는 열쇠(금액은 넣지 않는다)
    let stage = '';
    let ratio = null;
    let hinting = false;
    let tx = null;
    let tz = 0;
    // 할 일 줄(4단계 모듈의 todo()). 첫 줄이 쉬는 동안의 화살표를 맡는다(봇 힌트 대신). 새 마디 엿보기(peek) 동안은 숨긴다
    let todos = [];
    let peek = false;
    // 이번 띠가 큰 일(4단계 사건·대왕 고래·대왕 참치)을 가리키나: 그 자리가 화면 밖이면 가장자리 핀을 단다(아래)
    let bigGoal = false;
    let doorMust = false;
    this.goalPad = null;
    const s = this.stats;
    const A = TABLES[0];
    switch (this.tut) {
      case 0:
        text = '발판을 밟아 참치를 잡아요';
        stage = 'tut0';
        [tx, tz] = HARPOONS.main.pos;
        if (s.caught > 0) this.tut = 1;
        break;
      case 1:
        text = '스테이크를 주워요';
        stage = 'tut1';
        // 더미의 앞(남쪽) 가장자리를 가리킨다: 45°로 내려다보면 높이 뜬 화살표는 그만큼 북쪽에 있는 것처럼 보여서,
        // 더미 한가운데 위에 띄우면 그 북쪽의 로봇팔 패드를 가리키는 것으로 읽힌다(아래에서 높이도 낮춘다)
        [tx, tz] = [LINES[0].heap[0], LINES[0].heap[1] + HEAP_PAD.hz];
        if (this.player.carry.count > 0) this.tut = 2;
        break;
      case 2:
        text = '판매대에 스테이크를 올려요';
        stage = 'tut2';
        [tx, tz] = [(A.drop.x0 + A.drop.x1) / 2, (A.drop.z0 + A.drop.z1) / 2];
        if (s.stocked > 0) this.tut = 3;
        break;
      case 3:
        text = '손님이 낸 돈을 챙겨요';
        stage = 'tut3';
        [tx, tz] = this.tables[0].cash.stack.count > 0 ? A.cash : [(A.drop.x0 + A.drop.x1) / 2, (A.drop.z0 + A.drop.z1) / 2];
        if (s.collected > 0) {
          this.tut = 4;
          this.tutorialDone();
        }
        break;
      default: {
        todos = this.readTodos(dt);
        const todoAt = todos.length && todos[0].at ? todos[0].at : null;
        // 추천 패드(pad): 바닥에 뜬 패드 가운데 추천 순서(RECOMMEND)에서 가장 앞선 것. 조건이 남은 축제처럼 돈을 못 내는
        // 패드는 다른 패드가 다 팔린 뒤에야 목표가 된다. open: 그중 지금 돈을 낼 수 있는 패드.
        // 꼬치 화로·캠프 확장처럼 벌이를 늘리는 설비를 싼 패드보다 먼저 권할 수 있다.
        const rec = this.recPad();
        let pad = rec;
        let open = rec && this.padOpen(rec) ? rec : null;
        if (!pad) {
          for (const p of this.pads) {
            if (!p.visible || p.done) continue;
            if (!pad || p.remaining < pad.remaining) pad = p;
          }
        }
        const canBuy = !!open && this.money >= open.remaining;
        // 새 설비를 처음 쓸 때의 안내. 축제를 연 뒤에는 띄우지 않는다(조건을 채우며 이미 다 해 본 판이다).
        // 다만 조건을 면제받은 옛 저장은 축제까지 끝낸 뒤에야 주문 썰매와 요리 마당을 처음 산다: 그 판에는 띄운다.
        // 주문 안내는 시계가 있어 늘 먼저다. 주방 안내(k1~p2)는 요리 마당에 있을 때만 띄운다(본 캠프에서 "그릴에 넣어요"가 떠 있지 않게).
        // 살 수 있는 패드가 있으면 그 자리에 들어선 처음 몇 초만(아래 teach)
        let step = this.finale && !this.prepWaived ? null : this.onboarding();
        // 대왕 참치는 30초 동안만 있다: 주문처럼 시계가 있는 일이라 다른 안내보다 먼저 띄운다.
        // 초밥 바 첫 안내(m1·m2)와 주방 첫 안내는 지금 살 수 있는 패드가 없을 때, 그리고 그 자리(시장·요리 마당)에 들어선
        // 처음 STATION_TEACH초 동안은 살 수 있는 패드가 있어도 띄운다(돈이 넉넉한 사람도 처음 쓰는 법은 보게)
        const teach = (key, here) => {
          const sec = (this.teachTs[key] || 0) + (here ? dt : 0);
          this.teachTs[key] = sec;
          return !canBuy || (here && sec < STATION_TEACH);
        };
        // 섬(다리 서쪽 끝부터)에 있는 동안은 왕실 행차 안내가 먼저다. 대왕 참치 안내는 섬에서는 띄우지 않는다(처음 오는 대왕 참치만):
        // 작살 발판 쪽 화살표가 섬 첫 안내나 왕실 행차 안내를 덮지 않게 한다. 알림과 상태 딱지는 그대로 뜬다.
        const isle = !!this.kingdom && this.player.x <= KINGDOM.floor.x1 + 1;
        const rs = isle ? this.royalStep(true) : null;
        // 시간이 있는 대왕 고래 안내를 대왕 참치 안내보다 먼저 본다.
        // 4단계 문을 막 산 뒤 첫 1분(must)의 첫 안내는 대왕 고래·대왕 참치 안내보다 먼저다: 그 둘은 배너와 상태 딱지가 이미 알리고,
        // 띠를 빼앗기면 새 단계의 첫 일을 놓친다. 1~3단계에는 단계 모듈이 없어 늘 null이다
        const door = rs ? null : this.modStep('teach');
        doorMust = !!door && !!door.must;
        const ws = rs || doorMust || !this.whale ? null : this.whaleCall('step');
        let gi = rs || ws || doorMust ? null : this.giantStep();
        if (gi && isle && gi.key !== 'giant1') gi = null;
        // 섬 밖(캠프·다리)에서는 대왕 참치 다음으로 왕실 행차가 섬으로 부른다(대관식에 왕실 만족이 아직 모자랄 때만: royalStep).
        // 행차가 오면 캠프에서 패드를 사는 중에도 띠와 화살표로 섬을 가리킨다.
        const ro = rs || ws || gi || isle ? null : this.royalStep(false);
        const ms = rs || ws || gi || ro ? null : this.marketStep();
        const ks = rs || ws || gi || ro || ms ? null : this.kingdomStep();
        // 4단계 모듈의 급한 사건 안내는 대왕 고래와 대왕 참치보다 앞선다. 첫 안내는 섬 첫 안내 뒤다.
        const es = rs ? null : this.modStep('eventStep');
        const mt = rs || es || ws || gi || ro || ms || ks ? null : door;
        if (rs) step = rs;
        else if (es) step = es;
        else if (ws) step = ws;
        else if (gi) step = gi;
        else if (ro) step = ro;
        else if (ms && teach(ms.key, this.player.x >= CAMP.market.x0 - 1)) step = ms;
        else if (ks && teach(ks.key, isle)) step = ks;
        // 4단계 문을 막 산 뒤의 첫 줄은 살 수 있는 패드가 있어도 먼저 띄운다(stages.js DOOR_TEACH, must).
        else if (mt && (mt.must || teach(mt.key, !!mt.here))) step = mt;
        else if (step && step.key !== 'orders') {
          const z = this.player.z;
          const inYard = z >= YARD_IN || (this.yardStep && z >= YARD_KEEP);
          this.yardStep = inYard && teach(step.key, inYard);
          if (!this.yardStep) step = null;
        }
        if (step) {
          text = step.text;
          stage = step.key;
          ratio = step.ratio ?? null;
          if (step.at) [tx, tz] = step.at;
          bigGoal = step === es || step === ws || step === gi || (this.isLate() && (step === rs || step === ro));
          break;
        }
        // 새 마디가 막 열린 동안(PEEK_NEW초)은 돈이 모자라도 화살표가 추천 패드 자리를 가리킨다
        peek = s.time < this.peekUntil;
        if (pad) {
          this.goalPad = pad;
          if (open && this.money >= open.remaining) {
            this.goalPad = open;
            // 처음 사는 패드: 멈춰 서야 돈이 들어간다는 것을 큰 글씨로 한 번(조이스틱을 민 채 지나가면 안 산다)
            if (!this.unlocked.size) {
              text = `${open.def.name} 패드에 멈춰 서요`;
              stage = 'buy1';
            } else {
              text = `${open.def.name} 설치하러 가요`;
              stage = `go-${open.def.id}`;
            }
            tx = open.x;
            tz = open.z;
          } else if (pad !== open) {
            // 가장 가까운 목표가 조건이 남은 단계 끝 패드다: 무엇이 모자란지와 그쪽 길을 보여 준다
            const n = pad.def.needs;
            const met = this.reqsMet(pad.def);
            const nt = met ? this.needsTarget(n) : null;
            let strip = null;
            if (nt && nt.text) text = nt.text;
            else if (!met) text = `${this.needsHead(pad.def)} · ${this.needsText(pad.def)}`;
            else {
              strip = this.needsStrip(pad);
              text = strip.text;
            }
            stage = `needs-${pad.def.id}`;
            ratio = strip ? strip.ratio : this.needsRatio(n);
            if (peek) [tx, tz] = [pad.x, pad.z];
            else if (nt && nt.at) [tx, tz] = nt.at;
            else if (todoAt) [tx, tz] = todoAt;
          } else {
            // 낸 돈과 가진 돈을 합쳐 값의 몇 할인지: 나눠 내는 동안에는 그대로고, 벌수록 차오른다
            ratio = Math.min(1, Math.max(0, (pad.paid + this.money) / pad.def.cost));
            // 바닥에 쌓인 돈다발까지 합치면 살 수 있으면 가장 큰 돈다발로 안내한다
            let cash = 0;
            let most = 0;
            let pile = null;
            for (const cp of this.cashPiles()) {
              const v = cp.total;
              cash += v;
              if (v > most) {
                most = v;
                pile = cp;
              }
            }
            // '추천 · 패드 $값'은 쓰는 갈래에서만 짓는다(돈을 모으는 동안 매 프레임 지나간다)
            if (peek) {
              text = this.recText(pad);
              stage = `next-${pad.def.id}`;
              [tx, tz] = [pad.x, pad.z];
            } else if (pile && this.money + cash >= pad.remaining) {
              text = `돈다발을 챙겨요 · ${pad.def.name}`;
              stage = `cash-${pad.def.id}`;
              [tx, tz] = zoneCenter(pile.zone);
            } else if (todos.length) {
              // 4단계: 봇이 고른 힌트 대신 할 일 줄 첫 줄로 화살표를 돌린다(띠 글은 추천 패드 그대로)
              text = this.recText(pad);
              stage = `next-${pad.def.id}`;
              if (todoAt) [tx, tz] = todoAt;
              else if (this.idleT >= IDLE_PEEK) [tx, tz] = [pad.x, pad.z];
            } else {
              hinting = true;
              this.updateHint(dt);
              const h = this.hint;
              if (h) {
                text = h.text;
                stage = 'hint';
                tx = h.x;
                tz = h.z;
              } else {
                text = this.recText(pad);
                stage = `next-${pad.def.id}`;
                // 돈이 모자란 채 가만히 서 있으면 먼저 추천 패드가 어디 있는지 보여 주고(IDLE_PEEK초부터), 그다음 봇이 고른 할 일(HINT_IDLE초부터)
                if (this.idleT >= IDLE_PEEK) [tx, tz] = [pad.x, pad.z];
              }
            }
          }
        } else if (this.playUnlock()) {
          // 지금 마디가 놀아서 얻는 해금이면 권할 패드가 없다: 무엇을 하면 얻는지 그 단계 모듈이 말한다(없으면 단계 첫 줄)
          const id = this.playUnlock();
          const m = this.modFor(id);
          const pg = m ? this.guard('playGoal', () => m.playGoal(id)) : null;
          text = pg ? pg.text : STAGES[stageOf(id) - 1].first;
          stage = `play-${id}`;
          ratio = pg?.ratio ?? null;
          if (pg?.at) [tx, tz] = pg.at;
          else if (todoAt) [tx, tz] = todoAt;
        } else if (this.finale) {
          // 다 지은 뒤: 다음 단계가 가장 싼 강화 패드를 살 돈이 있으면 그것을 권한다(화살표는 가만히 IDLE_PEEK초 서 있으면)
          const mp = this.allBuilt() ? this.mastery.cheapest() : null;
          if (mp && this.money >= mp.remaining) {
            text = `강화할 수 있어요 · ${mp.track.name} Lv.${mp.level + 1}`;
            stage = 'post-mastery';
            if (this.idleT >= IDLE_PEEK) [tx, tz] = [mp.x, mp.z];
          } else {
            // 최근에 끝낸 단계의 post를 쓴다(축제·박람회·참치 왕·개장의 밤). 네 단계를 다 끝내면 게임 이름을 쓴다.
            let post = STAGES[0].post;
            for (const st of STAGES) if (this.stageDone(st.n)) post = st.post;
            text = `${this.stageDone(STAGES.length) ? GAME_NAME : post} 장사 중 · 총 매출 $${s.revenue.toLocaleString('en-US')}`;
            stage = 'post';
            if (todoAt) [tx, tz] = todoAt;
          }
        }
      }
    }
    if (!hinting) this.hint = null;
    // 안내 띠가 처음 캠프 쪽 가게의 왕실 등급을 권할 때 알린다. 섬 일과 가게를 올리는 일이 임금님 단골 이야기로 이어진다.
    // 이번 프레임에 정한 띠(goalPad)로 본다: 섬 첫 안내·왕실 행차 안내가 띠를 쓰는 동안(goalPad 없음)에는 캠프로 부르지 않는다.
    // 진행 중일 때만(dt): 메뉴에 멈춘 동안이나 검사가 띠만 다시 그릴 때는 알림을 줄 세우지 않는다. 왕실 등급을 이미 하나라도 산 판은 건너뛴다
    const gp = this.goalPad;
    if (dt > 0 && gp && ROYAL_TIER_IDS.includes(gp.def.id) && this.canNotifyOnce('tier3') && !ROYAL_TIER_IDS.some((id) => this.unlocked.has(id))) {
      this.notifyOnce('tier3', '옛 가게도 왕실 가게로!', '임금님 단골이 돼요 · 가게 곁 왕실 패드를 밟아요');
    }
    // 단계 끝 축하부터 완성 카드를 닫을 때까지 목표 띠와 화살표를 숨긴다. 다음 설비 추천이 축하 화면을 덮지 않게 한다.
    // 목표 패드와 힌트는 계속 고르고 첫 안내 시계도 그대로 간다.
    // 카드가 뜨는 프레임에도 띠가 숨도록 카드를 닫았는지까지 본다.
    if (this.goalRest && this.stageSeen(this.goalRest) && !anyCardOpen()) this.goalRest = 0;
    const rest = !!this.goalRest;
    // 할 일 줄은 큰 글씨 첫 안내·엿보기·카드가 없을 때만(1~3단계에는 줄이 없다)
    this.ui.setTodos(!rest && todos.length && !peek && !TEACH.has(stage) && !anyCardOpen() ? todos : null);
    // 처음 배우는 순간의 안내(튜토리얼, 새 설비의 첫 안내)만 크게 띄운다. 나머지는 얇은 줄 그대로
    this.ui.setGoal(rest ? '' : text, this.boughtCount(), this.tut >= 4 ? this.unlockTotal() : 0, rest ? 'rest' : stage, !rest && TEACH.has(stage));
    this.ui.setGoalProgress(rest ? null : ratio);
    // 달리는 시계(튜토리얼 뒤). 축제(1단계 끝)를 지나도 계속 가고, 박람회를 연 뒤에는 기록(전체 시간)에서 멈춘다.
    // 3단계 왕국을 열면 다시 간다(대관식까지의 시간), 대관식을 열면 거기서 멈춘다
    // 4단계도 문을 사면 다시 가고 단계 끝을 열면 멈춘다.
    const clockAt = this.clockTime();
    this.ui.setClock(this.tut < 4 ? null : clockAt);
    const has = tx !== null && this.started && !rest;
    const pdx = tx === null ? 0 : tx - this.player.x;
    const pdz = tx === null ? 0 : tz - this.player.z;
    this.arrow.visible = has && pdx * pdx + pdz * pdz > 1.2;
    if (has) {
      // 대왕 고래 줄다리기의 자리(발판·바로 앞 내려설 자리)가 플레이어 곁이면 화살표를 바닥 고리 안에 작게 둔다: 머리 높이에 띄우면
      // 발판에 선 플레이어와 품의 돈다발을 덮는다(줄다리기 말풍선은 그 위로 뜬다: whale.js bubbleY)
      const low = WHALE_TUG_STEPS.has(stage) && pdx * pdx + pdz * pdz < 6.25;
      if (low !== this.arrowLow) {
        this.arrowLow = low;
        this.arrow.scale.setScalar(low ? 0.55 : 1);
      }
      const bob = Math.abs(Math.sin(t * 3.4));
      this.arrow.position.set(tx, DECK_Y + (low ? 0.12 + bob * 0.12 : (this.tut === 1 ? 1.3 : 2.3) + bob * 0.5), tz);
      this.arrow.rotation.y = CAMERA.yaw + Math.sin(t * 2) * 0.35;
      const d = Math.hypot(pdx, pdz);
      this.pointer.visible = d > 3;
      if (this.pointer.visible) {
        this.pointer.position.set(this.player.x + (pdx / d) * 1.6, DECK_Y + 0.04, this.player.z + (pdz / d) * 1.6);
        this.pointer.rotation.y = Math.atan2(pdx, pdz);
        this.pointer.material.opacity = 0.65 + Math.sin(t * 6) * 0.3;
      }
    } else this.pointer.visible = false;
    if (!rest && this.started && this.isLate()) {
      let edge = bigGoal && this.arrow.visible && !this.onScreen(tx, tz, 24) ? [tx, tz] : null;
      if (!edge && doorMust && this.whale) {
        const at = this.whaleCall('step')?.at;
        if (at && !this.onScreen(at[0], at[1], 24)) edge = at;
      }
      if (edge) this.ui.bubble('goal-edge', _v.set(edge[0], DECK_Y + 2.3, edge[1]), '이쪽!', 'goal-edge');
    }
  }

  // 지금 마디가 놀아서 얻는 해금(by: 'play')이면 그 id, 아니면 null
  playUnlock() {
    const ids = STEPS[this.stepNow() - 1];
    return (ids && ids.find((id) => !this.unlocked.has(id) && this.padById.get(id).def.by === 'play')) || null;
  }

  // 할 일 줄을 맡는 단계 모듈: 문을 산 가장 늦은 단계(없으면 null: 1~3단계)
  todoMod() {
    let m = null;
    for (const st of STAGES) {
      if (st.n < 4 || !this.mods[st.key] || !this.unlocked.has(st.door)) continue;
      m = this.mods[st.key];
    }
    return m;
  }

  // 단계 모듈의 todo() → 최대 3줄 { kind?, text, at?, ratio?, state? }를 0.25초마다 읽어 다듬는다(손댄 값·없는 칸은 버리거나 기본값).
  // 모듈의 todo()는 읽기만 한다(게임 상태·난수를 바꾸지 않는다). icon: 그 음식 그림(HTML)
  readTodos(dt) {
    this.todoT -= dt;
    if (this.todoT > 0) return this.todos;
    this.todoT = TODO_EVERY;
    const m = this.todoMod();
    const raw = m && typeof m.todo === 'function' ? this.guard('todo', () => m.todo()) : null;
    const rows = [];
    if (Array.isArray(raw)) {
      for (const r of raw) {
        if (rows.length >= 3) break;
        if (!r || typeof r.text !== 'string' || !r.text) continue;
        const at = Array.isArray(r.at) && Number.isFinite(r.at[0]) && Number.isFinite(r.at[1]) ? [r.at[0], r.at[1]] : null;
        const ratio = typeof r.ratio === 'number' && Number.isFinite(r.ratio) ? Math.min(1, Math.max(0, r.ratio)) : null;
        const kind = typeof r.kind === 'string' ? r.kind : null;
        rows.push({ kind, icon: kind ? foodIconHTML(kind) : '', text: r.text, at, ratio, state: TODO_STATES.has(r.state) ? r.state : 'go' });
      }
    }
    this.todos = rows;
    return rows;
  }

  // 목표 띠의 추천 줄
  recText(pad) {
    return `추천 · ${pad.def.name} $${pad.remaining.toLocaleString('en-US')}`;
  }

  // 목표 띠의 남은 조건 줄과 채운 몫(조건이 남은 단계 끝 패드). 남은 조건만 적는다: 셋 이상 남았으면 머리말('박람회 준비 · ')을 빼서
  // 320px 폰에서도 다 보이게, 넷이 다 남았으면 가운뎃점 둘레의 빈칸도 뺀다(띠 안쪽 폭 270px). 칸마다 채운 수(목표에서 멈춘 값)와
  // 목표가 지난번과 같으면 지난 글을 그대로 돌려준다(매 프레임 다시 짓지 않게: 글과 몫은 이 수들로만 정해진다)
  needsStrip(pad) {
    const n = pad.def.needs;
    const c = this.strip;
    let same = c.pad === pad && c.needs === n;
    let i = 0;
    for (const k in n) {
      const v = Math.min(this.needValue(k), n[k]);
      if (c.sig[i] !== v || c.sig[i + 1] !== n[k]) {
        same = false;
        c.sig[i] = v;
        c.sig[i + 1] = n[k];
      }
      i += 2;
    }
    if (same && c.sig.length === i) return c;
    c.sig.length = i;
    c.pad = pad;
    c.needs = n;
    const left = this.needsCount(pad.def, true);
    const parts = left.split(' · ');
    c.text = parts.length > 3 ? parts.join('·') : parts.length > 2 ? left : `${this.needsHead(pad.def)} · ${left}`;
    c.ratio = this.needsRatio(n);
    return c;
  }

  // 초밥 바 첫 안내: m1 재료 칸에 스테이크를 놓는다 → m2 도마 발판에 서서 썬다(장인을 먼저 샀으면 건너뛴다)
  marketStep() {
    const M = this.market;
    if (!M || !M.sushi) return null;
    const F = this.firsts;
    const B = M.sushi;
    const c = this.player.carry;
    if (!F.has('m1')) {
      if (B.in.count > 0 || B.made > 0 || B.onBoard) F.add('m1');
      else {
        // 손에 든 것부터: 스테이크면 재료 칸, 다른 것(구이·덮밥)을 들었고 스테이크를 더 못 집으면 그것을 내려놓을 곳, 아니면 더미
        const heap = M.steakSource();
        return { key: 'm1', text: '스테이크를 초밥 재료 칸에 놓아요', at: this.holds('steak') ? MARKET.sushi.inStand : this.canPick('steak') ? heap.stand : this.handsSpot(c.kind) };
      }
    }
    if (!F.has('m2')) {
      if (B.made > 0 || B.chefHired) F.add('m2');
      // 값은 패드 설명에 있다(320px 폰에서 큰 글씨로 한 줄에 들어가게 짧게)
      else return { key: 'm2', text: '도마 발판에 서서 초밥을 썰어요', at: [MARKET.sushi.spot.x, MARKET.sushi.spot.z] };
    }
    return null;
  }

  // 단계 n의 완성 카드를 봤나(1 축제·2 박람회·3 대관식·4 개장의 밤)
  stageSeen(n) {
    return n === 1 ? !!this.finaleSeen : n === 2 ? !!this.expoSeen : n === 3 ? !!this.coroSeen : n >= 4 ? !!this.lateSeen[n] : false;
  }

  // 4단계는 앞 단계 카드를 닫고 그 단계 마디를 다 사면 문 패드가 떴다고 한 번 알린다(stage3pad와 같은 꼴).
  // (목표 화살표가 잠깐 패드를 가리킨다), 문을 사면 그 단계 끝과 조건을 한 번. 말은 단계 조각 파일의 text에서 읽는다.
  // 알림은 실제로 뜰 때 적는다(notifyOnce): 다른 알림 뒤에서 기다리거나 버려지면 다음 프레임에 다시
  stageNotices() {
    if (this.tut < 4) return;
    for (const st of STAGES) {
      if (st.n < 4 || !STAGE_READY[st.n]) continue;
      const T = st.text || {};
      if (this.stageSeen(st.n - 1) && !this.unlocked.has(st.door) && this.stageBuilt(st.n - 1) && this.notifyOnce(`stage${st.n}pad`, `${st.n}단계가 열렸어요!`, T.padHint || '')) this.peekUntil = this.stats.time + PEEK_NEW;
      if (this.unlocked.has(st.door) && !this.stageDone(st.n) && this.canNotifyOnce(`goal${st.n}`)) {
        const need = this.needsOf(st.finale);
        if (need) this.notifyOnce(`goal${st.n}`, `${st.n}단계 목표: ${st.post}!`, T.goalHint || `설비를 다 짓고 ${this.needsWordsObj(need)} 채우면 열려요`);
      }
    }
  }

  // 단계 모듈에서 사건 안내(eventStep)나 첫 안내(teach)를 찾아 첫 것 하나를 준다. 없으면 null이다.
  modStep(fn) {
    for (const m of this.modList()) {
      const r = m[fn] ? m[fn]() : null;
      if (r) return r;
    }
    return null;
  }

  // 3단계 섬 첫 안내: s1 그물 발판에 서서 정어리를 잡는다 → s2 정어리를 들어 가두리 먹이 칸에 놓는다 → s3 해체 발판에 서서 썬다.
  // 일손(정어리 배·먹이 일꾼·해체 장인)을 먼저 샀으면 그 단계는 건너뛴다. 끝났는지는 통계·가두리로 본다(불러와도 같다)
  kingdomStep() {
    const KD = this.kingdom;
    if (!KD) return null;
    const F = this.firsts;
    if (F.has('s1') && F.has('s2') && F.has('s3')) return null;
    const c = this.player.carry;
    if (!F.has('s1') && KD.net) {
      if (this.stats.sardines > 0 || KD.boat) F.add('s1');
      // 발판은 무엇을 들고 있어도 밟으면 돈다: 화살표는 늘 발판(든 것의 자리로 보내면 큰 글씨와 화살표가 엇갈린다)
      else return { key: 's1', text: '그물 발판을 밟아 정어리를 잡아요', at: KINGDOM.sardine.button };
    }
    const pens = KD.pens.filter(Boolean);
    if (!F.has('s2') && KD.net && pens.length) {
      if (KD.feeder || this.stats.bluefin > 0 || pens.some((p) => p.tray.count > 0 || p.food > 0 || p.growing || p.ripe.length)) F.add('s2');
      else if (this.holds('sardine')) return { key: 's2', text: '정어리를 가두리 먹이 칸에 놓아요', at: pens[0].cfg.stand };
      else if (KD.net.tub.count > 0) return { key: 's2', text: '정어리 상자에서 정어리를 들어요', at: this.canPick('sardine') ? KINGDOM.sardine.boxStand : this.handsSpot(c.kind) };
    }
    const B = KD.bar;
    if (!F.has('s3') && B) {
      if (B.cutterHired || B.made > 0) F.add('s3');
      else if (B.onBoard) return { key: 's3', text: '해체 발판에 서서 대뱃살을 썰어요', at: [KINGDOM.spot.x, KINGDOM.spot.z] };
    }
    return null;
  }

  // 추천 패드: 지금 바닥에 떠서 돈을 낼 수 있는 패드 가운데 추천 순서에서 가장 앞선 것(없으면 조건이 남은 패드 포함, 그래도 없으면 null).
  // 매 프레임 부르므로 해금 수·보이는 패드가 바뀔 때만 다시 고른다(조건이 풀리는 순간은 needs 문구가 달라질 때 다시 본다)
  recPad() {
    const rank = (p) => {
      const i = RECOMMEND.indexOf(p.def.id);
      return i < 0 ? RECOMMEND.length : i;
    };
    // 축제를 열었는데 시장이 아직이면 부두 시장부터(2단계의 시작). 남은 1단계 패드는 그다음
    if (this.finale && !this.unlocked.has('market')) {
      const mk = this.padById.get('market');
      if (mk && mk.visible && !mk.done) return mk;
    }
    let best = null;
    let lockedBest = null;
    for (const p of this.pads) {
      if (!p.visible || p.done || !this.reqsMet(p.def)) continue;
      if (this.padOpen(p)) {
        if (!best || rank(p) < rank(best)) best = p;
      } else if (!lockedBest || rank(p) < rank(lockedBest)) lockedBest = p;
    }
    return best || lockedBest;
  }

  // 바닥 패드 위쪽 띠: 지금 마디의 추천 패드에 '추천'(마디 안에서 무엇부터 살지 한 번 더 짚는다). 튜토리얼 동안은 띄우지 않는다
  // (강화 패드는 '추천' 대신 단계를 단다: MasteryPad.tag)
  padTag(pad) {
    if (this.tut < 4 || pad.done || !pad.visible) return null;
    // 개장의 밤까지 열고 마디를 다 샀으면 더 권할 해금 패드가 없다. 단계 끝을 먼저 연 옛 저장에는 남은 패드를 권한다.
    if (this.allBuilt()) return null;
    // 패드 루프 동안은 update가 이번 프레임에 고른 것(recNow)을 쓴다
    const rec = this.recNow !== undefined ? this.recNow : this.recPad();
    return rec === pad ? '추천' : null;
  }

  // 마지막 단계 끝(개장의 밤)을 열고 그 단계 마디까지 다 샀나. STAGE_READY가 모두 참이라 LAST_READY는 4다.
  allBuilt() {
    return this.stageBuilt(LAST_READY);
  }

  // 단계 n의 공개 준비 여부다. 지금은 네 단계가 모두 준비돼 있다.
  stageReady(n) {
    return !!STAGE_READY[n];
  }

  // 화면 위 시계가 보여 줄 시간: 가장 최근에 연 단계 끝에서 멈추고, 다음 단계 문을 사면 다시 간다(축제는 멈추지 않는다)
  clockTime() {
    const s = this.stats;
    for (let n = STAGES.length; n >= 2; n--) {
      if (!this.stageDone(n)) continue;
      const t = s[STAGES[n - 1].timeStat];
      const next = STAGES[n];
      const opened = next ? this.unlocked.has(next.door) : false;
      return !opened && Number.isFinite(t) ? t : s.time;
    }
    return s.time;
  }

  // 해금 칩의 전체 수는 끝낸 단계와 다음 단계까지 센다(대관식 뒤 4단계).
  unlockTotal() {
    let done = 0;
    for (const st of STAGES) if (this.stageDone(st.n)) done = st.n;
    let n = 0;
    for (const st of STAGES) if (st.n <= done + 1 && STAGE_READY[st.n]) n += STAGE_PADS[st.n];
    return n;
  }

  // 대왕 참치가 맴도는 동안의 안내: 작살 발판으로 가라고, 서 있으면 몇 번 남았는지. 처음 한 번은 크게
  giantStep() {
    const G = this.giant;
    if (!G || !(G.active || G.warning)) return null;
    const need = G.need();
    const on = inZone(this.harpoon.zone, this.player.x, this.player.z);
    // 한 번 잡아 봤으면 작은 띠(해체 알림이 다른 알림에 밀려 아직 안 떴어도: 그 알림은 뜰 때 'giant'를 적는다)
    const key = this.firsts.has('giant') || this.stats.giants > 0 ? 'giant' : 'giant1';
    if (G.warning) return { key, text: '대왕 참치가 와요 · 작살 발판으로', at: HARPOONS.main.pos };
    return { key, text: on ? `대왕 참치 ${G.hits}/${need} · 그대로 서 있어요` : `대왕 참치! 작살 발판에 서요 · ${G.hits}/${need}`, at: HARPOONS.main.pos, ratio: G.hits / need };
  }

  // 왕실 행차(3단계)가 오는 동안·기다리는 동안의 안내. 섬(isle)에서는 임금님 발판으로(장인 전에 해체대에 참다랑어가 있으면 해체 발판으로),
  // 서 있으면 몇 접시째인지 알린다. 섬 밖에서는 대관식에 왕실 만족이 모자랄 때만 섬으로 불러 캠프와 4단계의 안내를 지킨다.
  // 만족도 놓침도 없는 판의 첫 행차는 크게 띄운다.
  royalStep(isle = true) {
    const KD = this.kingdom;
    const R = KD && KD.royal;
    if (!R?.live) return null;
    if (!isle && this.stats.royals >= this.needGoal('royals')) return null;
    const key = this.stats.royals > 0 || this.stats.royalsMissed > 0 ? 'royal' : 'royal1';
    const block = KD.serveAtBlock();
    const at = KD.serveSpot();
    if (!isle) return R.state === 'come' ? { key, text: '왕실 행차가 와요 · 섬으로 가요', at } : { key, text: `왕실 행차! 섬으로 가요 · ${R.got}/${R.need}`, at, ratio: R.got / R.need };
    // 꼬마 왕자를 처음 만났다: 데려올 때까지 왕자를 가리킨다(그동안에도 대뱃살은 왕에게 간다)
    const P = R.prince;
    if (P && P.loose && P.fresh) return { key, text: `꼬마 왕자를 데려와요 · ${R.got}/${R.need}`, at: [P.position.x, P.position.z], ratio: R.got / R.need };
    if (R.state === 'come') return { key, text: block ? '왕실 행차가 와요 · 해체 발판으로' : '왕실 행차가 와요 · 임금님 발판으로', at };
    const on = R.onPad || (block && KD.bar.pressed);
    const text = on ? `왕실 행차 ${R.got}/${R.need} · 그대로 서 있어요` : block ? `왕실 행차! 해체 발판에 서요 · ${R.got}/${R.need}` : `왕실 행차! 임금님 발판에 서요 · ${R.got}/${R.need}`;
    return { key, text, at, ratio: R.got / R.need };
  }

  // 새 설비를 처음 쓸 때 한 번만 띄우는 안내. { key, text, at: [x, z] | null, ratio? } 또는 null.
  // 끝났는지는 통계·더미로 보고, 끝낸 단계는 firsts에 적는다: 저장을 불러와도, 안내를 보기 전에 먼저 해 버려도 맞게 넘어간다
  onboarding() {
    const F = this.firsts;
    const s = this.stats;
    const c = this.player.carry;
    const O = this.orders;
    if (O && !F.has('orders')) {
      // 첫 주문이 썰매에 서 있는 동안: 빈손이면 스테이크가 있는 더미로(1번이 비었으면 2번), 스테이크를 들었으면 싣는 칸으로
      if (!O.first) F.add('orders');
      else if (O.state === 'waiting') {
        // 다른 것을 들었으면 그것부터 내려놓는다(그 손으로는 스테이크를 못 집는다)
        const heap = (this.lines.find((l) => l.source.stack.count > 0) || this.lines[0]).source;
        return { key: 'orders', text: `썰매에 스테이크 ${O.need.steak}개 실어요`, at: this.holds('steak') ? O.stand : this.canPick('steak') ? heap.stand : this.handsSpot(c.kind), ratio: O.got.steak / O.need.steak };
      }
    }
    const K = this.kitchen;
    if (!K) return null;
    const G = K.grill;
    const st = K.stands;
    if (!F.has('yard')) {
      if (!F.has('k1')) {
        if (G.in.count >= ECON.gui.steaks || s.cooked > 0) F.add('k1');
        else {
          // 빈손이면 스테이크가 있는 가까운 더미로(2번 더미가 비었거나 없으면 1번), 스테이크를 들었으면 그릴 입구로
          const B = this.lines[1];
          const heap = B && B.source.stack.count > 0 ? B.source : this.lines[0].source;
          return { key: 'k1', text: '스테이크를 그릴에 넣어요', at: this.holds('steak') ? st.grillIn : heap.stand };
        }
      }
      // 요리사를 이미 고용했으면 발판이 없다: 건너뛴다
      if (!F.has('k2')) {
        if (s.cooked > 0 || G.cookHired) F.add('k2');
        else return { key: 'k2', text: '그릴 뒤 발판에 서서 구워요', at: st.cookSpot };
      }
      if (!F.has('k3')) {
        if (K.counter.stockedOnce) F.add('k3');
        else {
          const price = this.dishPrice({ userData: { kind: 'gui', gold: false } });
          // 손에 든 것부터: 구이면 창구, 구이를 더 집을 수 있으면(빈손·섞어 싣는 썰매) 그릴 출구, 아니면 스테이크는 그릴 입구·덮밥은 창구
          const at = this.holds('gui') ? st.counterGui : this.canPick('gui') ? st.grillOut : this.holds('steak') ? st.grillIn : this.holds('jeon') ? st.counterJeon : st.grillOut;
          return { key: 'k3', text: `구이를 창구에 올려요 · 한 판 $${price.toLocaleString('en-US')}`, at };
        }
      }
      F.add('yard');
    }
    const P = K.pot;
    if (!P) return null;
    // 솥이 밥을 짓기 시작하면 올리는 일은 끝났다: 다음 안내(덮밥 나르기)로 넘어간다
    if (!F.has('p1')) {
      if (s.potted > 0 || P.state === 'simmer') F.add('p1');
      else {
        // 빈손이면 그릴 출구로(서빙 일꾼이 솥 몫을 남겨 둔다), 구이를 들었으면 솥 받침으로, 스테이크를 들었으면 그릴 입구부터
        // (그 손으로는 구이를 못 집는다)
        return { key: 'p1', text: '구이를 덮밥 솥에 올려요', at: this.holds('gui') ? st.potIn : this.canPick('gui') ? st.grillOut : this.holds('steak') ? st.grillIn : st.grillOut };
      }
    }
    if (!F.has('p2')) {
      // 덮밥을 창구에 한 번 올리면 배운 것이다(미식가가 사 갈 때까지 띠를 붙들지 않는다)
      if (s.gourmets > 0 || K.counter.jeonOnce) F.add('p2');
      else {
        // 손에 든 것부터(미식가 안내와 같은 규칙): 덮밥이면 창구, 구이면 솥 받침, 스테이크면 그릴 입구
        const at = this.holds('jeon') ? st.counterJeon : this.canPick('jeon') && P.out.count > 0 ? st.potOut : this.holds('gui') ? st.potIn : this.holds('steak') ? st.grillIn : P.out.count > 0 ? st.potOut : null;
        return { key: 'p2', text: '덮밥을 창구에 올려요', at };
      }
    }
    if (s.gourmets > 0) F.add('gourmet');
    return null;
  }

  // 축제 조건 안내: 아직 모자란 쪽으로 { at: [x, z] | null, text: 문구 | null }. 문구가 null이면 부르는 쪽이 '미식가 n/6 · 주문 m/3'을 쓴다.
  // 미식가는 덮밥에서(들고 있으면 창구, 나와 있으면 솥 출구, 구이를 들었으면 솥 받침, 아니면 그릴 출구). 솥이 아직 없으면 먼저 살 패드를 가리킨다.
  // 주문은 썰매가 서서 기다릴 때 싣는 칸으로. 주문 썰매를 아직 안 샀으면 그 패드로, 썰매가 오가는 중이면 곧 온다고만 알린다.
  // 아무것도 안 알려 주면 축제를 목표로 정한 사람이 화살표도 없이 '0/6 · 0/3'만 보고 서 있게 된다
  needsTarget(n) {
    for (const m of this.modList()) {
      const r = m.finaleNeeds(n);
      if (r) return r;
    }
    if (n.otoro !== undefined || n.royals !== undefined) {
      // 대관식: 왕실 행차가 기다리면 그것부터(시간이 있는 일), 아니면 대뱃살·먹이 나르기, 그다음 강화 단계, 다 되면 행차를 기다리는 줄
      const KD = this.kingdom;
      const k = KD ? KD.needsTarget(n) : null;
      if (k) return k;
      const m = this.masteryTarget(n, '대관식 준비');
      if (m) return m;
      if (KD && n.royals && this.stats.royals < n.royals) {
        if (!KD.royal) return this.stepPointer('royal', `대관식 준비 · 왕실 만족 ${this.stats.royals}/${n.royals}`);
        const w = KD.waitText(this.stats.royals, n.royals);
        if (w) return { at: null, text: w };
      }
      return null;
    }
    if (n.sushi !== undefined || n.shows !== undefined || n.ships !== undefined) {
      // 박람회: 수출선이 대 있으면(시간이 있는 일) 그것부터, 아니면 시장 조건(초밥·해체쇼), 그다음 수출선, 다 됐으면 강화 단계(masteryTarget)
      const H = this.harbor;
      if (H && H.urgent(n)) return H.needsTarget(n);
      // 가리킬 곳이 있는 첫 안내를 고른다. 기다리는 줄(at null)은 다른 조건에도 할 일이 없을 때만 띄운다.
      let wait = null;
      const pick = (r) => {
        if (!r) return null;
        if (r.at) return r;
        wait = wait || r;
        return null;
      };
      const m = pick(this.market ? this.market.needsTarget(n) : null);
      if (m) return m;
      if (n.ships !== undefined) {
        const h = pick(H ? H.needsTarget(n) : null);
        if (h) return h;
        const ptr = !H && (this.stats.ships || 0) < n.ships ? this.stepPointer('ship', `박람회 준비 · 수출선 ${Math.min(this.stats.ships, n.ships)}/${n.ships}`) : null;
        if (ptr) return ptr;
      }
      return pick(this.masteryTarget(n)) || wait;
    }
    const s = this.stats;
    const K = this.kitchen;
    const O = this.orders;
    if (s.gourmets < n.gourmets) {
      if (K && K.pot) {
        // 손에 든 것으로 할 수 있는 곳부터(화물 썰매 전에는 한 종류만 든다: 구이를 든 손으로는 덮밥을, 스테이크를 든 손으로는 구이를 못 집는다)
        if (this.holds('jeon')) return { at: K.stands.counterJeon, text: null };
        if (this.canPick('jeon') && K.pot.out.count > 0) return { at: K.stands.potOut, text: null };
        if (this.holds('gui')) return { at: K.stands.potIn, text: null };
        if (this.holds('steak')) return { at: K.stands.grillIn, text: null };
        if (K.pot.out.count > 0) return { at: K.stands.potOut, text: null };
        return { at: K.stands.grillOut, text: null };
      }
      const ptr = this.stepPointer('pot', `축제 준비 · 미식가 ${Math.min(s.gourmets, n.gourmets)}/${n.gourmets}`);
      if (ptr) return ptr;
    }
    if (s.orders < n.orders) {
      const line = `축제 준비 · 주문 ${Math.min(s.orders, n.orders)}/${n.orders}`;
      if (!O) {
        const ptr = this.stepPointer('orders', line);
        if (ptr) return ptr;
      } else if (O.state === 'waiting') return { at: this.orderSpot(O), text: null };
      else return { at: null, text: `${line} · 썰매가 곧 와요` };
    }
    return null;
  }

  // 서서 기다리는 주문 썰매로 가는 길, 손에 든 것부터: 썰매가 아직 받는 것이면 싣는 칸, 받지 않는 것이면 그것을 내려놓을 곳,
  // 빈손이면 썰매가 아직 기다리는 것이 있는 곳(스테이크는 더미, 구이는 그릴 출구, 덮밥은 솥 출구)
  orderSpot(O) {
    const c = this.player.carry;
    // 섞어 실은 품은 썰매가 받는 종류가 하나라도 있으면 싣는 칸으로, 없고 자리가 남았으면 모자란 것을 가지러 간다
    if (c.count) {
      if (c.kinds().some((k) => O.wants(k))) return O.stand;
      if (!c.mixed || c.full) return this.handsSpot(c.kind);
    }
    const K = this.kitchen;
    if (O.left('steak') > 0) {
      const l = this.lines.find((x) => x.source.stack.count > 0) || this.lines[0];
      return l.source.stand;
    }
    if (O.left('gui') > 0 && K) return K.stands.grillOut;
    if (O.left('jeon') > 0 && K && K.pot) return K.pot.out.count > 0 ? K.stands.potOut : K.stands.potIn;
    return O.stand;
  }

  // 지금 안내가 그 손으로는 못 하는 일을 가리킬 때, 손에 든 것을 쓸 곳: 스테이크는 그릴 입구(요리 마당이 없으면 1번 판매대),
  // 구이·덮밥은 식당 창구, 상자는 배가 사면 싣는 칸, 아니면 선반(되돌릴 자리도 없으면 null)
  handsSpot(kind) {
    for (const m of this.modList()) {
      const s = m.handsSpot ? m.handsSpot(kind) : null;
      if (s) return s;
    }
    const K = this.kitchen;
    // 3단계 정어리는 가두리 먹이 칸 말고 받는 곳이 없다: 자리가 있는 먹이 칸, 다 찼고 남는 정어리면 정어리 상자(되돌리는 자리)
    if (kind === 'sardine') {
      const KD = this.kingdom;
      const pens = KD ? KD.pens.filter(Boolean) : [];
      const open = pens.find((p) => !p.tray.full);
      if (open) return open.cfg.stand;
      if (KD && KD.net && KD.net.tub.back.canAccept('sardine')) return KD.net.tub.back.stand;
      return pens.length ? pens[0].cfg.stand : null;
    }
    if (kind === 'gui') return K ? K.stands.counterGui : null;
    // 덮밥: 주문 썰매가 기다리면 썰매, 창구에 자리가 있으면 창구, 창구가 꽉 찼고 남는 덮밥이면 솥 선반(되돌리는 자리)
    if (kind === 'jeon') {
      if (!K) return null;
      if (this.orders && this.orders.wants('jeon')) return this.orders.stand;
      if (!K.counter.canAccept('jeon') && K.pot && K.pot.back.canAccept('jeon')) return K.pot.back.stand;
      return K.stands.counterJeon;
    }
    if (kind === 'crate') {
      const H = this.harbor;
      if (!H || !H.packer) return null;
      if (H.crateWant() > 0 && H.ship) return H.ship.sink.stand;
      // 시장 조 승진 뒤: 실을 배가 없으면 부두 깔판에 내려놓는다(선반으로 되돌리기보다 먼저)
      if (H.pallet && H.pallet.sink.canAccept('crate')) return H.pallet.sink.stand;
      return H.packer.back.canAccept('crate') ? H.packer.back.stand : null;
    }
    return K ? K.stands.grillIn : TABLES[0].stand;
  }

  // 강화 합(needs.mastery, 박람회·대관식)이 모자라면 다음 단계가 가장 싼 강화 패드로: '박람회 준비 · 강화 2/6 ← 구이 강화'
  // (강화 패드가 아직 하나도 안 떴으면 문구만). 다 채웠거나 조건이 없으면 null
  masteryTarget(n, head = '박람회 준비') {
    const need = n.mastery || 0;
    const got = this.needValue('mastery');
    if (!need || got >= need) return null;
    const line = `${head} · 강화 ${got}/${need}`;
    const pad = this.mastery.cheapest();
    return pad ? { at: [pad.x, pad.z], text: `${line} ← ${pad.def.name}` } : { at: null, text: line };
  }

  // 잠긴 축제 패드 위 말풍선과 계획 화면이 쓰는 한 줄(목표 띠와 같은 말): 무엇이 모자라고 먼저 무엇을 사야 하는지
  needsLine(def) {
    const nt = this.reqsMet(def) ? this.needsTarget(def.needs) : null;
    return (nt && nt.text) || `${this.needsHead(def)} · ${this.needsText(def)}`;
  }

  // 해금 id로 가는 지금의 패드: 그 패드를 살 수 있게 떠 있으면 그것, 아니면 requires를 적힌 차례대로 거슬러 올라가
  // 처음 만나는 '지금 살 수 있게 떠 있는' 패드. 없으면 null
  stepToward(id) {
    const byId = (x) => this.padById.get(x);
    const goal = byId(id);
    if (!goal || goal.done) return null;
    // 미리 보이기만 하는 패드(선행이 없는 축제)는 아직 갈 곳이 아니다
    const ready = (p) => p.visible && !p.done && this.reqsMet(p.def);
    if (ready(goal)) return goal;
    const seen = new Set();
    const walk = (p) => {
      for (const r of this.reqList(p.def)) {
        if (this.unlocked.has(r) || seen.has(r)) continue;
        seen.add(r);
        const q = byId(r);
        if (!q) continue;
        if (ready(q)) return q;
        const deeper = walk(q);
        if (deeper) return deeper;
      }
      return null;
    };
    return walk(goal);
  }

  // '← 먼저 {패드}' 안내: 해금 id로 가는 지금의 패드(stepToward)를 가리키고, 안내 줄 line 뒤에 그 패드 이름을 붙인다. 갈 패드가 없으면 null
  stepPointer(id, line) {
    const pad = this.stepToward(id);
    return pad ? { at: [pad.x, pad.z], text: `${line} ← 먼저 ${pad.def.name}` } : null;
  }

  // 계획 화면이 읽는 해금 표: 패드 있는 UNLOCKS 한 줄에 한 칸(묶여 오는 해금은 그 칸의 along에 이름으로), 배열 순서(= 마디 순서) 그대로. 보이는지·살 수 있는지는 지금 바닥의 패드 그대로.
  // missing: 아직 안 산 requires(지금 마디인데 옛 저장이라 선행이 빠진 패드만), lock: 조건(needs)이 남았으면 그 문구.
  // when: 그 해금의 마디가 지금 마디보다 앞(done) · 지금(now) · 바로 다음(next) · 그 뒤(later)
  treeState() {
    const rec = this.tut >= 4 && !this.allBuilt() ? this.recPad() : null;
    const now = this.stepNow();
    return this.pads.filter((p) => !p.def.in).map((p) => {
      const d = p.def;
      const owned = this.unlocked.has(d.id);
      const visible = !owned && p.visible && this.reqsMet(d);
      const open = !owned && this.padOpen(p);
      const when = d.step < now ? 'done' : d.step === now ? 'now' : d.step === now + 1 ? 'next' : 'later';
      return {
        step: d.step,
        when,
        // 단계의 끝(조건 needs가 붙은 패드): 계획 화면 맨 아래 줄에 이름째 보인다
        final: !!d.needs,
        id: d.id,
        name: d.name,
        desc: d.desc,
        icon: d.icon,
        cost: d.cost,
        remaining: owned ? 0 : p.remaining,
        owned,
        visible,
        affordable: visible && open && this.money >= p.remaining,
        missing: owned || visible || when !== 'now' ? [] : d.requires.filter((r) => !this.unlocked.has(r)),
        // 돈이 아니라 놀아서 얻는 해금(바닥 패드가 없다)
        play: d.by === 'play',
        // 이 칸을 사면 같이 오는 설비 이름
        along: (BUNDLES[d.id] || []).map((id) => this.padById.get(id).def.name),
        lock: !owned && d.needs && !open && visible ? this.needsText(d) : null,
        // 조건이 남은 단계 끝: 무엇부터 하면 되는지 한 줄(목표 띠·패드 말풍선과 같은 말)
        hint: !owned && d.needs && !open && visible ? this.needsLine(d) : null,
        // 지금 추천하는 칸(바닥의 '추천' 띠와 같은 패드)
        rec: !owned && rec === p,
        // 2단계(축제 뒤) 해금, 3단계(박람회 뒤) 해금
        stage2: STAGE2_IDS.has(d.id),
        stage3: STAGE3_IDS.has(d.id),
        stage: stageOf(d.id),
      };
    });
  }

  // 0.25초마다: 돈 아래 상태 딱지(분당 매출·주문·미식가·물때)와, 단계 끝 조건이 처음 채워진 순간의 알림
  updateStatus(dt) {
    this.statusT -= dt;
    if (this.statusT > 0) return;
    this.statusT = 0.25;
    // 단계 끝 패드가 보이고 조건을 실제로 다 채웠을 때 한 번(면제받은 옛 저장은 잠긴 적이 없으니 알리지 않는다)
    for (const p of this.needsPads) {
      // 축제는 'needs', 박람회는 'needs-expo'(면제받은 옛 저장의 축제는 잠긴 적이 없으니 알리지 않는다)
      const key = this.readyKey(p.def.id);
      if (this.firsts.has(key) || this.needsWaived(p.def.id)) continue;
      if (!p.visible || p.done || !this.reqsMet(p.def) || !this.needsMet(p.def.needs)) continue;
      const F = FINALE[p.def.id] || FINALE.festival;
      // 실제로 뜰 때 적는다(줄에서 기다리는 동안은 다시 울리지 않는다)
      if (!this.notifyOnce(key, F.readyTitle, F.readySub)) continue;
      this.audio.orderDone();
      this.audio.sparkleNotes(0.15);
      this.buzz([20, 40, 20, 40, 60]);
      break;
    }
    const r = this.tut >= 4 ? this.rate() : null;
    const O = this.orders;
    const T = this.tide;
    const st = {
      rate: r === null ? null : `1분에 $${Math.round(r).toLocaleString('en-US')}`,
      order: O ? O.statusText() : null,
      orderAlmost: !!O && O.almost,
      gourmet: this.kitchen ? this.kitchen.gourmetText() : null,
    };
    // 시계가 있는 일(금빛 물결·대왕 참치·관광 썰매·수출선): 딱지 글(statusText)과 곧 온다는 꾸밈(warning)
    const timed = [['tide', 'tideWarn', T], ['giant', 'giantWarn', this.giant], ['tour', 'tourWarn', this.market && this.market.tour], ['ship', 'shipWarn', this.harbor && this.harbor.ship], ['royal', 'royalWarn', this.kingdom && this.kingdom.royal]];
    for (const [k, w, x] of timed) {
      st[k] = x ? x.statusText() : null;
      st[w] = !!x && x.warning;
    }
    // 대왕 고래 딱지: '대왕 고래가 와요' · '대왕 고래 밧줄 1/3 · 0:32' · '줄다리기 64% · 0:12'
    st.whale = this.whale ? this.whaleCall('statusText') || null : null;
    st.whaleWarn = !!this.whale && this.whale.state === 'warn';
    // 4단계 사건 딱지(ev4): 그 단계 모듈 chips()의 첫 칸 { text, warn }
    for (const S of STAGES) {
      if (S.n < 4) continue;
      const m = this.mods[S.key];
      const c = m && m.chips ? m.chips() : null;
      const c0 = c && c.length ? c[0] : null;
      st[`ev${S.n}`] = c0 ? c0.text : null;
      st[`ev${S.n}Warn`] = !!c0 && !!c0.warn;
    }
    // 왕실 행차·4단계 사건·고래가 와 있고 그 딱지가 떠 있으면 그 딱지가 앞장선다. 폰에서는 그 딱지와 '1분에 $'만 보인다.
    // (style.css .status.lead. 숨은 딱지의 일은 저마다 말풍선·소리가 따로 알린다). 1·2단계에는 큰 사건이 없다
    const ev = this.eventNow;
    const lead = ev === null ? null : ev === 'royal' || ev === 'whale' ? ev : EV_CHIP[ev] || null;
    st.lead = lead && st[lead] ? lead : null;
    st.away = this.awayChip();
    // 4단계 문을 산 판(모듈이 있다): 폰 딱지 두 줄까지(ui.setStatus late). 1~3단계 판은 그대로
    st.late = this.modArr.length > 0;
    this.ui.setStatus(st);
  }

  // ───────────── 자리 비움 ─────────────
  // 입력(걷기·화면이나 단추 누르기·키·메뉴)이 ECON.core.idle.awaySec초(게임 시간) 동안 없으면 자리 비움(away). 봇은 늘 자리에 있다.
  // alwaysPresent(시험용 스위치)는 일꾼만 도는 판을 자리 비움 없이 잰다(tunaDock.game.alwaysPresent = true). 돈 자리가 차지 않는다.
  // (cash.js full). 저장하지 않는다(불러온 판은 자리에 있는 채 시작한다).
  // 자리 비움 동안 금고는 지갑 대신 제 안에 모으고 돈다발은 줍지 않는다(cash.js), 딱지 하나가 뜬다. 멈추지도, 창을 띄우지도 않는다.
  // 돌아오면 금고가 들고 있던 돈을 쏟아 준다(welcomeBack)
  initPresence() {
    this.awayT = 0;
    this.away = false;
    this.alwaysPresent = false;
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const back = () => {
      this.awayT = 0;
    };
    // 잡는 단계에서 듣는다: 조이스틱·단추·메뉴가 기본 동작을 막아도 먼저 받는다
    for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, back, { capture: true, passive: true });
  }

  get present() {
    return !this.away;
  }

  updatePresence(dt, iv) {
    if (iv.x || iv.y || this.alwaysPresent || this.autopilot.enabled) this.awayT = 0;
    else this.awayT += dt;
    const away = this.awayT >= ECON.core.idle.awaySec;
    if (away === this.away) return;
    this.away = away;
    // 딱지는 다음 프레임에 바로
    this.statusT = 0;
    if (!away) this.welcomeBack();
  }

  // 돌아왔다: 금고마다 자리 비움 동안 들고 있던 돈을 지갑으로(금고가 제 벌이의 몇 분어치까지만 들고 있으니 작은 환영 인사다).
  // 돌려주는 값: 쏟은 돈
  welcomeBack() {
    let v = 0;
    for (const cp of this.cashPiles()) if (cp.held > 0) v += cp.pour();
    if (v > 0) {
      const p = this.player;
      this.ui.floatText(_v3.set(p.x, DECK_Y + 2.6, p.z), '돌아왔어요 · +$' + Math.round(v).toLocaleString('en-US'), 'money tip');
      this.ui.bumpMoney(v, true);
      this.audio.coin(p.x, p.z);
    }
    return v;
  }

  // 자리 비움 딱지 글(튜토리얼 동안은 띄우지 않는다)
  awayChip() {
    return this.away && this.tut >= 4 ? '자리 비움 · 움직이면 다시 돌아요' : null;
  }

  // 돈을 모으는 동안 손을 놓고 있으면 봇에게 지금 할 일을 물어 그쪽을 가리킨다.
  // decide()는 읽기만 하므로 불러도 게임이 바뀌지 않는다(0.5초에 한 번만).
  // HINT_IDLE초 가만히 있어야 뜬다: 그 앞(IDLE_PEEK초부터)은 목표 화살표가 추천 패드 자리를 먼저 가리킨다(updateGoal)
  updateHint(dt) {
    const p = this.player;
    let h = this.hint;
    if (h) {
      h.t += dt;
      if (h.t > 10) {
        // 4단계 모듈도 움직임 시계(idleT)를 읽을 수 있으니 힌트만 쉰다.
        if (this.isLate()) this.hintT = HINT_IDLE;
        else this.idleT = 0;
      }
      if (h.t > 10 || Math.hypot(h.x - p.x, h.z - p.z) < 1.3) {
        this.hint = null;
        h = null;
      }
    }
    if (this.autopilot.enabled) {
      this.hint = null;
      return;
    }
    if (!dt || (!h && this.idleT < HINT_IDLE)) return;
    this.hintT -= dt;
    if (this.hintT > 0) return;
    this.hintT = 0.5;
    const d = this.autopilot.decide();
    const htext = HINTS[d.why] || d.hint || null;
    const far = !!htext && Math.hypot(d.x - p.x, d.z - p.z) >= 1.3;
    if (h) {
      // 봇의 판단이 바뀌면 띠를 내렸다 올리지 않고 그 자리에서 문구와 화살표만 바꾼다
      if (d.why !== h.why || Math.abs(d.x - h.x) > 0.01 || Math.abs(d.z - h.z) > 0.01) this.hint = far ? { x: d.x, z: d.z, why: d.why, text: htext, t: h.t } : null;
    } else if (far) {
      this.hint = { x: d.x, z: d.z, why: d.why, text: htext, t: 0 };
    }
  }

  // ───────────── 루프 ─────────────
  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // 접힌 iframe처럼 크기가 0인 순간에는 아무것도 바꾸지 않는다(화면비 0/0 = NaN이 카메라 과녁에 들어가면 다시 안 빠진다)
    if (!(w > 0 && h > 0)) return;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.maxDpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.post) this.post.setSize(w, h);
    this.fitCamera();
  }

  // 화면비에 맞춘 카메라 값: 화면비 1.0 이상은 CAMERA 그대로(PC·가로), CAMERA.portrait.full 이하는 세로 값,
  // 그 사이는 선형으로 섞는다. 세로 값에 없는 칸은 가로 값을 쓴다
  camView(aspect) {
    if (!Number.isFinite(aspect) || aspect <= 0) aspect = 1;
    const P = CAMERA.portrait;
    const k = Math.max(0, Math.min(1, (1 - aspect) / (1 - P.full)));
    const mix = (a, b) => (typeof b === 'number' ? a + (b - a) * k : a);
    const bounds = {};
    for (const key of Object.keys(CAMERA.bounds)) bounds[key] = mix(CAMERA.bounds[key], P.bounds && P.bounds[key]);
    const v = { k, bounds };
    for (const key of ['minWidth', 'minHeight', 'pitch', 'lead', 'eastLead', 'harpoonLead', 'tutLead']) v[key] = mix(CAMERA[key], P[key]);
    // 가로 화면에서는 해 과녁(그림자 상자 가운데)을 카메라 앞 4칸에 두고 그림자 상자 크기를 그대로 쓴다.
    v.sunAhead = mix(4, P.sunAhead);
    v.shadowScale = mix(1, P.shadowScale);
    return v;
  }

  fitCamera() {
    const v = (this.view = this.camView(this.camera.aspect));
    const tanH = Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2));
    this.camDist = Math.min(62, Math.max(v.minWidth / (2 * tanH * this.camera.aspect), v.minHeight / (2 * tanH)));
    // 멀리 본 세로 화면에서도 보이는 땅에 그림자가 떨어지게 그림자 상자를 넓힌다(가로는 world.js가 정한 크기 그대로)
    const sc = this.world.sun.shadow.camera;
    if (this.shadowExtent === undefined) this.shadowExtent = sc.right;
    const e = this.shadowExtent * v.shadowScale;
    if (sc.right !== e) {
      sc.left = -e;
      sc.right = e;
      sc.top = e;
      sc.bottom = -e;
      sc.updateProjectionMatrix();
    }
  }

  // 단계 모듈의 화면 거리 배율(모듈 camDistMult(x, z): 플레이어 자리에서, 큰 쪽). 모듈이 없으면 1(1~3단계 그대로)
  modZoom() {
    let k = 1;
    for (const m of this.modArr) if (m.camDistMult) k = Math.max(k, m.camDistMult(this.player.x, this.player.z));
    return k;
  }

  // 화면 거리 '가까이'(on) / '멀리'. snap이 아니면 다음 프레임부터 그 거리로 미끄러진다
  setCamNear(on, snap = false) {
    this.camNear = !!on;
    if (snap) this.camZoom = this.camNear ? CAMERA.near : 1;
  }

  // ── 조종(pilot) ──
  // 배를 몰거나 놀이기구를 타는 동안 걷기를 대신 맡는 것(sail.js·rides.js). 한 번에 하나이고, 없으면 null이다.
  //   drive(dt, t, iv)       걷기 대신 몸을 움직인다. player.x·z·vx·vz·speed·root까지 맞춘다
  //   camera(dt, snap)       이번 프레임의 화면 { x, y?, z, yaw?, pitch?, zoom?, rate?, zoomRate?, eye?, look?, fov?, roll? }.
  //                          eye·look(Vector3)이 있으면 그 자리에서 그쪽을 보는 자유 화면으로 0.7초에 걸쳐 섞는다
  //   goal(t, dt)            목표 띠·화살표를 대신 쓴다(부르는 동안 캠프 안내는 쉰다)
  //   bot(dt)                봇의 손: input.override를 정한다
  //   quiet                  true면 캠프의 말풍선·떠오르는 숫자·딱지를 감춘다(ui.js. 열쇠가 'sail'로 시작하는 말풍선은 보인다)
  setPilot(p) {
    if (this.pilot === p) return;
    this.pilot = p || null;
    document.body.classList.toggle('piloting', !!p);
    // 배와 놀이기구에서는 든 짐과 돈다발을 감춘다(셈은 그대로다): 키보다 높은 탑이 풍경을 가린다
    for (const s of [this.player.carry, this.player.cash]) s.parent.visible = !p;
    if (p) {
      // 썰매를 타던 중이면 내려서, 하던 작은 재미는 치우고 나간다
      if (this.player.ridePose) this.player.updateSled(true);
      if (this.seal) this.seal.reset();
      const royal = this.kingdom && this.kingdom.royal;
      if (royal && royal.prince) royal.prince.reset();
    } else {
      const q = this.player;
      q.vx = q.vz = q.speed = 0;
      if (q.sled) {
        q.sled.visible = q.rope.visible = true;
        q.updateSled(true);
      }
      this.idleT = 0;
    }
  }

  pilotCamera(dt, shot, snap) {
    const view = this.view;
    const slide = (rate) => (snap ? 1 : 1 - Math.exp(-dt * rate));
    _v.set(shot.x, shot.y ?? DECK_Y, shot.z);
    this.camTarget.lerp(_v, slide(shot.rate ?? 5));
    const pitch = shot.pitch ?? view.pitch;
    const P = this.pilotView || (this.pilotView = { yaw: CAMERA.yaw, pitch: view.pitch });
    const kz = slide(shot.zoomRate ?? 2);
    this.camZoom += ((shot.zoom ?? 1) - this.camZoom) * kz;
    P.pitch += (pitch - P.pitch) * kz;
    P.yaw += ((shot.yaw ?? CAMERA.yaw) - P.yaw) * kz;
    this.shake = Math.max(0, (this.shake || 0) - dt * 1.4);
    const sk = this.reduceMotion ? 0 : this.shake * this.shake;
    const dist = this.camDist * this.camZoom;
    const cp = Math.cos(P.pitch);
    const T = this.camTarget;
    this.camera.position.set(T.x + Math.sin(P.yaw) * cp * dist, T.y + Math.sin(P.pitch) * dist, T.z + Math.cos(P.yaw) * cp * dist);
    _v3.copy(T);
    if (sk > 0) {
      const ox = Math.sin(this.t * 61) * sk * 0.5;
      const oy = Math.sin(this.t * 47 + 1) * sk * 0.35;
      this.camera.position.x += ox;
      this.camera.position.y += oy;
      _v3.x += ox;
      _v3.y += oy;
    }
    this.camera.lookAt(_v3);
    const sun = this.world.sun;
    _v2.copy(T).addScaledVector(this.camForward, view.sunAhead);
    sun.position.copy(_v2).add(this.world.sunOffset);
    sun.target.position.copy(_v2);
    this.eyeView(dt, shot.eye ? shot : null, snap);
  }

  // 자유 화면(놀이기구에서 보는 풍경)을 보통 화면과 섞는다. 끝나면 마지막 자리에서 보통 화면으로 미끄러져 돌아온다
  eyeView(dt, shot, snap) {
    const E = this.eye || (this.eye = { k: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: CAMERA.fov });
    if (!shot && E.k <= 0) return;
    E.k = snap ? (shot ? 1 : 0) : Math.max(0, Math.min(1, E.k + (shot ? dt : -dt) / 0.7));
    const cam = this.camera;
    if (shot) {
      const { position: p0, quaternion: q0 } = cam;
      _v2.copy(p0);
      _q.copy(q0);
      cam.position.copy(shot.eye);
      cam.lookAt(shot.look);
      if (shot.roll) cam.rotateZ(shot.roll);
      E.pos.copy(cam.position);
      E.quat.copy(cam.quaternion);
      E.fov = shot.fov ?? CAMERA.fov;
      cam.position.copy(_v2);
      cam.quaternion.copy(_q);
    }
    const e = E.k * E.k * (3 - 2 * E.k);
    cam.position.lerp(E.pos, e);
    cam.quaternion.slerp(E.quat, e);
    const fov = CAMERA.fov + (E.fov - CAMERA.fov) * e;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  updateCamera(dt, snap = false) {
    if (this.debugCam) {
      const d = this.debugCam;
      const cp = Math.cos(d.pitch);
      this.camTarget.set(d.x, d.y ?? DECK_Y, d.z);
      this.camera.position.set(d.x + Math.sin(d.yaw) * cp * d.dist, (d.y ?? DECK_Y) + Math.sin(d.pitch) * d.dist, d.z + Math.cos(d.yaw) * cp * d.dist);
      this.camera.lookAt(this.camTarget);
      const sun = this.world.sun;
      sun.position.copy(this.camTarget).add(this.world.sunOffset);
      sun.target.position.copy(this.camTarget);
      return;
    }
    const shot = this.pilot && this.pilot.camera && this.pilot.camera(dt, snap);
    if (shot) {
      this.pilotCamera(dt, shot, snap);
      return;
    }
    this.pilotView = null;
    // 세로 화면은 더 넓고 높게(camView): 기울기·앞당김·과녁 범위가 화면비를 따른다
    const view = this.view;
    const b = view.bounds;
    const p = this.player;
    _v.set(p.x + p.vx * 0.18, DECK_Y, p.z + p.vz * 0.18);
    _v.x -= Math.sin(CAMERA.yaw) * view.lead;
    _v.z -= Math.cos(CAMERA.yaw) * view.lead;
    const east = Math.max(0, Math.min(1, (p.x - CAMERA.eastFrom) / 3));
    _v.x += east * east * (3 - 2 * east) * view.eastLead;
    // 과녁 범위. 서쪽 끝: 왕국을 열면 섬까지, 동쪽 끝: 시장을 열면 시장까지
    // 남쪽 끝: 요리 마당을 열면 식당 창구·덮밥 솥까지, 캠프 확장 뒤에는 남쪽 마당까지, 그 전에는 본 캠프까지
    // 북쪽 끝: 항구를 열면 부두 끝(수출선이 대는 자리)까지. 4단계 모듈이 그 터만큼 넓힌다(cameraBounds(cb, b))
    const cb = _cb;
    cb.x0 = this.kingdom ? b.xWest : b.x0;
    cb.x1 = this.market ? b.xMarket : b.x1;
    cb.z0 = this.harbor ? b.zHarbor : b.z0;
    cb.z1 = this.unlocked.has('yard') ? b.zYard : this.unlocked.has('expand1') ? b.z1 : b.zLocked;
    for (const m of this.modArr) if (m.cameraBounds) m.cameraBounds(cb, b);
    _v.x = Math.max(cb.x0, Math.min(cb.x1, _v.x));
    _v.z = Math.max(cb.z0, Math.min(cb.z1, _v.z));
    // 그물 발판을 밟고 있으면 그물이 화면에 들어오게 바다 쪽으로 당긴다
    let bx = 0;
    let bz = 0;
    for (const n of this.nets) {
      if (n.camLead && n.pressed) {
        bx += n.out[0] * n.camLead;
        bz += n.out[1] * n.camLead;
      }
    }
    // 3단계 정어리 그물도 같다
    const kn = this.kingdom && this.kingdom.net;
    if (kn && kn.camLead && kn.pressed) {
      bx += kn.out[0] * kn.camLead;
      bz += kn.out[1] * kn.camLead;
    }
    // 작살 발판에서는 레일 쪽으로 당긴다: 잡은 참치가 갈고리에 걸리고 레이저로 가는 게 한 화면에 보이게
    if (this.harpoon && inZone(this.harpoon.zone, p.x, p.z)) {
      const a = this.lines[0].hoist.a;
      bx += (a.x - p.x) * view.harpoonLead;
      bz += (a.z - p.z) * view.harpoonLead;
    } else if (this.tut === 0 && this.started) {
      // 첫 목표인 작살 발판은 출발점에서 일곱 걸음 북쪽이라, 그대로면 발판과 화살표가 화면 위쪽 띠 밑에 숨는다
      const [hx, hz] = HARPOONS.main.pos;
      bx += (hx - p.x) * view.tutLead;
      bz += (hz - p.z) * view.tutLead;
    }
    // 대왕 고래가 와 있는 동안 다리 위에 있으면 바다(북쪽) 쪽으로 조금 당긴다: 고래와 물기둥이 화면에 들어오게(whale.js camLead)
    if (this.whale) bz -= this.whale.camLead || 0;
    // 해체쇼(2단계): 대왕 참치가 무대로 끌려가 해체되는 동안은 화면이 무대 쪽으로 간다(작살 발판에서는 무대가 화면 밖이다)
    const GT = this.giant;
    if (GT && this.market && this.market.stage && (GT.state === 'haul' || GT.state === 'cut')) {
      bx += (GT.land.x - p.x) * 0.75;
      bz += (GT.land.z + 2.4 - p.z) * 0.75;
    }
    const kb = snap ? 1 : 1 - Math.exp(-dt * 2.2);
    this.camBias.x += (bx - this.camBias.x) * kb;
    this.camBias.y += (bz - this.camBias.y) * kb;
    _v.x += this.camBias.x;
    _v.z += this.camBias.y;
    // 3단계 섬이 바다에서 솟는 동안 화면이 섬 쪽으로 갔다가 돌아온다(showcase { x, z, t0, t1, anim? }: 게임 시각 stats.time,
    // anim이면 this.t). 문 패드는 시장 동쪽 끝이라 그대로면 섬이 화면 밖에서 솟는다. 섬이 솟는 움직임(world.raiseIsland tweens)은
    // 메뉴에 멈춘 동안에도 가므로 섬은 anim으로 건다(stats.time이면 메뉴를 열었다 닫은 뒤 다 솟은 섬을 더 비춘다)
    const sc = this.showcase;
    if (sc) {
      const now = sc.anim ? this.t : this.stats.time;
      if (now >= sc.t1) this.showcase = null;
      else {
        const w = Math.max(0, Math.min(1, (now - sc.t0) / 0.6, (sc.t1 - now) / 0.7));
        const e = w * w * (3 - 2 * w);
        _v.x += (sc.x - _v.x) * e;
        _v.z += (sc.z - _v.z) * e;
      }
    }
    if (snap) this.camTarget.copy(_v);
    else this.camTarget.lerp(_v, 1 - Math.exp(-dt * 5));
    this.shake = Math.max(0, (this.shake || 0) - dt * 1.4);
    const sk = this.shake * this.shake;
    // 시작 화면에서는 카메라가 캠프를 천천히 훑는다(살아 있는 장면이 곧 타이틀 그림이다).
    // 시작하면 1.3초에 걸쳐 플레이 구도로 미끄러져 들어간다. 순간 이동(snap)이면 바로 플레이 구도
    // 4단계 모듈이 그 터에서 화면을 조금 멀리 볼 수 있다(modZoom)
    const zt = (this.camNear ? CAMERA.near : 1) * this.modZoom();
    this.camZoom = snap ? zt : this.camZoom + (zt - this.camZoom) * (1 - Math.exp(-dt * 6));
    let yaw = CAMERA.yaw;
    let pitch = view.pitch;
    if (this.push > 0) this.push = this.push < 0.0004 ? 0 : this.push * Math.exp(-dt * 7);
    let dist = this.camDist * this.camZoom * (1 - (this.push || 0));
    let tx = this.camTarget.x;
    let tz = this.camTarget.z;
    if (this.titleK > 0) {
      if (this.started) this.titleK = snap ? 0 : Math.max(0, this.titleK - dt / 1.3);
      const e = this.titleK * this.titleK * (3 - 2 * this.titleK);
      const s = this.reduceMotion ? 0 : this.t * 0.07;
      const south = this.unlocked.has('expand1');
      tx += (0.2 + Math.sin(s) * 2.4 - tx) * e;
      tz += ((south ? 0.6 : -3.4) + Math.sin(s * 2 + 0.6) * (south ? 4.2 : 1.5) - tz) * e;
      yaw += (Math.sin(s * 1.4 + 1) * 0.2 - 0.06) * e;
      pitch += (Math.sin(s * 0.9) * 0.025 - 0.1) * e;
      dist *= 1 + 0.16 * e;
    }
    const cp = Math.cos(pitch);
    _v.set(tx, this.camTarget.y, tz);
    this.camera.position.set(_v.x + Math.sin(yaw) * cp * dist, _v.y + Math.sin(pitch) * dist, _v.z + Math.cos(yaw) * cp * dist);
    _v3.copy(_v);
    if (sk > 0) {
      // 자리와 눈길을 같이 밀어 lookAt이 화면의 흔들림을 줄이지 않게 한다.
      const ox = Math.sin(this.t * 61) * sk * 0.5;
      const oy = Math.sin(this.t * 47 + 1) * sk * 0.35;
      this.camera.position.x += ox;
      this.camera.position.y += oy;
      _v3.x += ox;
      _v3.y += oy;
    }
    this.camera.lookAt(_v3);
    const sun = this.world.sun;
    _v2.copy(_v).addScaledVector(this.camForward, view.sunAhead);
    sun.position.copy(_v2).add(this.world.sunOffset);
    sun.target.position.copy(_v2);
    this.eyeView(dt, null, snap);
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    const live = this.started && !this.paused;
    if (live) {
      this.stats.time += dt;
      if (this.autopilot.enabled) {
        // 봇이 한 번이라도 대신 뛴 판은 연습 판이다(기록에 안 남는다)
        this.run.taint = true;
        this.autopilot.update(dt);
      }
      const iv = this.input.get();
      this.tap = this.input.takeTap();
      // 손을 놓고 있던 시간(오래 가만히 있으면 할 일을 알려 준다)
      this.idleT = iv.x || iv.y ? 0 : this.idleT + dt;
      this.updatePresence(dt, iv);
      if (this.pilot) this.pilot.drive(dt, t, iv);
      else this.player.update(dt, t, iv);
      // 멀리서 나는 소리(레이저, 손님, 그릴)는 플레이어와의 거리만큼 작아진다
      this.audio.listen(this.player.x, this.player.z);
      this.playTheme();
      // 대왕 참치는 튜토리얼이 끝난 뒤에만 다가온다(로봇팔은 튜토리얼 뒤에 산다: 불러온 판의 첫 프레임에도 맞게)
      // 배·놀이기구에 있는 동안(pilot) 때맞춰 오는 일의 시계는 멈춘다: 캠프를 비운 사이 놓치는 것이 없다
      const here = !this.pilot;
      if (here && this.giant && this.tut >= 4) this.giant.update(dt, t);
      this.harpoon.update(dt, t);
      for (const a of this.arms) a.update(dt, t);
      for (const n of this.nets) n.update(dt, t);
      for (const l of this.lines) {
        l.hoist.update(dt, t);
        l.laser.update(dt, t);
        if (l.backlog.length && !l.laser.heap.full) {
          l.backlogT -= dt;
          if (l.backlogT <= 0) {
            l.backlogT = 0.25;
            l.laser.spawnSteak(!!l.backlog.pop());
          }
        }
      }
      for (const tb of this.tables) {
        tb.shop.update(dt, t);
        tb.cash.update(dt);
      }
      this.updateTroughs(dt, t);
      for (const h of this.helpers) h.update(dt, t);
      // 나눔 일꾼은 다른 일꾼들 다음, 요리 마당·시장보다 먼저 돌린다.
      if (this.hauler) this.hauler.update(dt, t);
      // 요리 마당·주문 썰매·금빛 물결은 저마다 돈다. 손으로 옮기기(interact)보다 먼저 돌린다.
      if (this.kitchen) this.kitchen.update(dt, t);
      if (here && this.orders) this.orders.update(dt, t);
      if (here && this.tide) this.tide.update(dt, t);
      if (this.market) this.market.update(dt, t);
      // 항구는 시장 뒤에: 3번 더미를 같이 쓰는 일꾼 3호(시장)가 먼저 움직인다(포장 일꾼과 번갈아 받는 셈이 그 차례에 기댄다)
      if (this.harbor) this.harbor.update(dt, t);
      if (this.kingdom) this.kingdom.update(dt, t);
      // 돈더미 위의 낮잠 물범(seal.js)
      if (here && this.seal) this.seal.update(dt, t);
      // 참치 왕 차림(왕홀)이 몸을 따라간다
      this.outfit.update();
      // 대왕 고래(왕국 뒤): 튜토리얼이 끝난 판에서만(왕국은 늘 그 뒤다)
      if (here && this.whale && this.tut >= 4) this.whaleCall('update', dt, t);
      // 축제 완성 카드를 닫고 돌아온 순간: 2단계를 한 번 알린다. 시장 패드는 1단계 설비를 다 산 뒤에 뜬다: 옛 규칙으로 축제를
      // 먼저 연 판(1단계에 빈 곳이 남은 판)에는 남은 설비부터라고 먼저 알리고, 시장 패드가 뜨면 그때 시장을 알린다
      // 알림은 실제로 뜰 때 적는다(notifyOnce): 다른 알림 뒤에서 기다리거나 버려져도 그다음 프레임에 다시 띄운다
      if (this.finale && this.finaleSeen && !this.firsts.has('stage2') && !this.unlocked.has('market') && this.tut >= 4) {
        if (this.stepNow() > LAST_STEP1) this.notifyOnce('stage2', '2단계: 부두 시장', '오른쪽 위 문 밖 나무 발판에서 시장을 열어요');
        else this.notifyOnce('stage2wait', '2단계: 부두 시장', '1단계에 남은 설비를 다 지으면 시장 패드가 떠요');
      }
      // 시장을 열면 2단계의 끝(박람회)과 그 조건을 한 번 알린다(축제의 '목표: 참치 축제!'처럼: '부두 시장 완료!' 뒤에 줄을 선다).
      // 조건은 박람회 패드의 needs에서 읽는다
      // (떠 있거나 줄에서 기다리는 동안은 문구를 짓지 않는다: canNotifyOnce)
      if (this.market && !this.expoDone && this.tut >= 4 && this.canNotifyOnce('goal2')) {
        const expo = this.needsOf('expo');
        if (expo) this.notifyOnce('goal2', '2단계 목표: 참치 박람회!', `설비를 다 짓고 ${this.needsWordsObj(expo)} 채우면 열려요`);
      }
      // 마디 공개 전 규칙(자유 테크트리)의 저장을 처음 이어 할 때: 규칙이 바뀌었다고 한 번
      if (this.oldRules && this.tut >= 4 && !this.firsts.has('newrules')) {
        this.notifyOnce('newrules', '새 규칙: 설비가 1~3개씩 떠요', this.finale ? '지금 차례를 다 지으면 다음 설비가 떠요' : '지금 차례를 다 지으면 다음 설비가 떠요 · 축제는 맨 끝');
      }
      // 박람회를 열고 2단계 마디를 다 사면 시장 동쪽 끝(박람회 패드 곁)에 참치 왕국 문 패드가 뜬다.
      // 그때 한 번 알리고 목표 화살표가 패드를 잠깐 가리킨다(박람회 카드를 닫은 뒤에: 카드 위로 알림을 띄우지 않는다).
      // 옛 저장의 firsts 열쇠는 지키고, 이 알림은 stage3pad로 한 번 센다. 버려지면 다음 프레임에 다시 띄운다.
      if (this.expoSeen && !this.unlocked.has('kingdom') && this.stageBuilt(2) && this.tut >= 4 && this.notifyOnce('stage3pad', '3단계가 열렸어요!', '시장 동쪽 끝의 참치 왕국 패드를 밟아요')) this.peekUntil = this.stats.time + PEEK_NEW;
      // 왕국을 열면 3단계의 끝(대관식)과 그 조건을 한 번 알린다(조건은 대관식 패드의 needs에서 읽는다)
      if (this.kingdom && !this.coroDone && this.tut >= 4 && this.canNotifyOnce('goal3')) {
        const coro = this.needsOf('coronation');
        if (coro) this.notifyOnce('goal3', '3단계 목표: 대관식!', `설비를 다 짓고 ${this.needsWordsObj(coro)} 채우면 열려요`);
      }
      for (const m of this.modArr) {
        if (!m.update) continue;
        try {
          m.update(dt, t);
        } catch (e) {
          this.hookErrors = (this.hookErrors || 0) + 1;
          if (this.hookErrors <= 20) console.error('[모듈 update]', e);
        }
      }
      // 왕국·고래·모듈을 돌린 뒤 큰 사건이 끝난 순간을 적는다. 그때부터 사건 사이 쉼을 잰다.
      this.trackEvents();
      this.stageNotices();
      if (this.gateBanner) this.gateBanner.userData.sway(t);
      this.interact(dt);
      // 패드가 겹친 자리에서는 중심이 가장 가까운 패드 하나만 돈을 받는다
      const px = this.player.x;
      const pz = this.player.z;
      let near = Infinity;
      // 이름표는 가장 가까운 패드 하나에만(1.6칸 안): 패드 둘 사이에 서도 이름표 둘이 겹쳐 뜨지 않게
      let nameD = 2.6;
      this.payPad = null;
      this.namePad = null;
      // 살 순서를 준 4단계 봇은 작업 발판과 겹쳐도 사러 온 패드에만 낸다.
      const bot = this.autopilot;
      const ordered = bot.enabled && bot.route && this.isLate();
      const goal = bot.goal;
      // 강화 패드도 같이 고른다(allPads)
      for (const p of this.allPads) {
        if (!p.visible || p.done || this.pilot) continue;
        const d = (p.x - px) ** 2 + (p.z - pz) ** 2;
        if (d < nameD) {
          nameD = d;
          this.namePad = p;
        }
        const paying = !ordered || (bot.route.length > 0 && goal?.why === 'pad' && goal.x === p.x && goal.z === p.z);
        if (paying && d < near && p.inside(px, pz)) {
          near = d;
          this.payPad = p;
        }
      }
      // 추천 패드는 화면에 들어와 있으면 멀리서도 이름표를 단다(새로 뜬 패드가 어느 것인지 보이게).
      // 가장 가까운 패드의 이름표와 겹칠 만큼 붙어 있으면 그쪽 하나만
      this.recLabel = null;
      if (this.tut >= 4) {
        // 이번 프레임의 추천 패드: 아래 패드 루프의 '추천' 띠(padTag)가 패드마다 다시 고르지 않게 들고 있다가 루프 뒤에 비운다.
        // 루프 안에서 해금하거나(unlock) 강화가 오르면(Mastery.levelUp: 박람회 조건이 바뀐다) 그 자리에서 비운다
        const rp = (this.recNow = this.recPad());
        const np = this.namePad;
        // 3단계 섬 광장(카운터·해체대·임금님 발판·돈다발)은 붐빈다: 섬 패드의 이름표를 멀리서 달지 않는 때가 있다.
        // 왕실 행차 동안, 그리고 조건이 있는 패드(대관식)는 뜬 순간(PEEK_NEW초)과 지금 살 수 있을 때만 단다. 그 넓은 이름표가 카운터
        // 말풍선과 임금님 발판을 덮는다(곁에 서면 이름표가 뜨고, 띠가 남은 조건과 할 일을 말한다)
        const KD = this.kingdom;
        let crowded = false;
        if (KD && rp && rp.x <= KINGDOM.floor.x1 + 1) {
          const buyNow = this.padOpen(rp) && this.money >= rp.remaining;
          crowded = (!!KD.royal && KD.royal.live) || (!!rp.def.needs && this.stats.time >= this.peekUntil && !buyNow);
        }
        // 4단계 끝 축하(goalRest)부터 카드를 닫을 때까지는 다음 문 패드의 이름표를 멀리서 달지 않는다(불꽃 위에 뜨지 않게)
        if (this.goalRest >= 4) crowded = true;
        if (rp && !crowded && rp !== np && (!np || Math.hypot(rp.x - np.x, rp.z - np.z) > 3.4) && this.onScreen(rp.x, rp.z)) this.recLabel = rp;
      }
      for (const p of this.allPads) p.update(dt, t);
      this.recNow = undefined;
      this.mastery.update(dt, t);
      this.saveT += dt;
      if (this.saveT > 5) {
        this.saveT = 0;
        this.save();
      }
      if (Math.random() < dt * 0.08) this.audio.gull();
      this.updateStatus(dt);
      // 4단계 완성 카드는 게임 시계로 기다린다. 1~3단계에는 이 줄이 늘 비어 있다.
      if (this.cardsDue.length) this.cardTick();
    } else {
      // 레일은 시작 화면(아직 안 시작)에서만 그림처럼 돈다. 메뉴·계획 화면으로 멈춘 동안 돌리면 시계는 서 있는데
      // 통에서 참치를 꺼내 레이저 앞까지 나른다(멈췄다 풀 때마다 그만큼 앞서 간다)
      if (!this.started) for (const l of this.lines) l.hoist.update(dt, t);
      // 발밑 고리는 interact가 돌 때만 그린다: 카드·메뉴로 멈춘 동안 반쯤 찬 채 남지 않게
      this.drawPickRing(0);
      this.player.avatar.update(dt, 0, this.player.armsFull || this.player.cash.count > 0);
      // 메뉴·완성 카드 뒤에서 그릴 지글거리는 소리가 이어지지 않게
      if (this.kitchen) this.kitchen.quiet();
      if (this.market) this.market.idle(t);
      if (this.harbor) this.harbor.idle(t);
      if (this.kingdom) this.kingdom.idle(t);
      this.outfit.update();
      for (const m of this.modArr) {
        if (!m.idle) continue;
        try {
          m.idle(t);
        } catch (e) {
          this.hookErrors = (this.hookErrors || 0) + 1;
          if (this.hookErrors <= 20) console.error('[모듈 idle]', e);
        }
      }
      if (this.gateBanner) this.gateBanner.userData.sway(t);
    }
    for (const c of this.crowd) {
      c.t -= dt;
      if (c.t <= 0) {
        // 평소에는 열에 하나쯤만 환호한다(6~14초에 한 번, 1초 남짓): 늘 절반이 환호하면 해금·주문 때 다 같이 터져도
        // 평소와 달라 보이지 않는다. 축제가 열린 뒤에는 끊임없이 환호한다.
        if (this.finale) {
          c.a.cheer(1.0 + Math.random() * 1.4);
          c.t = 0.9 + Math.random() * 3.2;
        } else {
          c.a.cheer(0.8 + Math.random() * 0.6);
          c.t = 6 + Math.random() * 8;
        }
      }
      c.a.update(dt, 0, false);
    }
    if (this.pennants) for (const [i, f] of this.pennants.entries()) for (const [k, fl] of f.userData.flags.entries()) fl.rotation.y = Math.sin(t * 3.2 + i + k) * 0.25;
    this.school.update(dt, t, live);
    this.shoal.update(dt, t);
    this.world.update(dt, t);
    this.tweens.update(dt);
    this.particles.update(dt);
    this.ripples.update(dt);
    this.updateCamera(dt);
    this.life.update(dt, t);
    this.juice.update();
    this.updateGoal(t, live ? dt : 0);
    this.ui.setMoney(this.money, dt);
  }

  render(dt) {
    this.world.skyDome.update(this.t, this.camera);
    if (this.post) this.post.fitInk(this.camera.position.distanceTo(this.camTarget));
    // 인스턴스 묶음들이 대리 객체 위치를 읽어 간다. 장면 자동 갱신을 꺼 뒀으니 프레임마다 여기 한 번뿐이다
    this.scene.updateMatrixWorld();
    tunaMaterials().uniforms.uTime.value = this.t;
    // 인스턴스 묶음이 화면 밖 인스턴스를 빼도록 이번 프레임 카메라를 알려 준다(fx.js setCullCamera). 카메라는 장면 밖이라
    // three가 그릴 때야 행렬을 맞추니 여기서 먼저 맞춘다(lookAt은 자리·방향만 바꾸고 행렬은 그대로 둔다)
    this.camera.updateMatrixWorld();
    setCullCamera(this.camera);
    // 장면 행렬을 바로 위에서 갱신했다. 묶음은 대리의 matrixWorld를 읽고 조상 행렬은 다시 짜지 않는다(true).
    this.people.update(true);
    this.heroTunas.update(true);
    this.shoal.batch.update(true);
    this.pools.update();
    this.hookBatch.update();
    this.buttonBatch.update();
    this.pennantLayers.update();
    for (const f of this.drawHooks) f();
    // 가장 낮은 화질 단계에서는 그림자 맵을 두 프레임에 한 번만 다시 그린다(lowestTier)
    if (this.lowGeo) this.renderer.shadowMap.needsUpdate = (this.shadowTick = (this.shadowTick + 1) & 1) === 1;
    if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
    this.ui.endFrame();
  }

  // 마지막 화질 단계(watchPerf): 후처리·렌더 배율을 다 내렸는데도 버거운 기기, 또는 CPU 쪽이 느린 기기(이 단계만 CPU를 줄인다).
  // on false: 되돌린다(넉넉한 창이 오래 이어졌을 때)
  lowestTier(on = true) {
    if (!on) {
      this.lowGeo = false;
      // 참치 떼를 다 그리고(limit 없음 = 처음 값) 그림자 맵을 다시 프레임마다 그린다
      this.shoal.batch.limit = undefined;
      this.renderer.shadowMap.autoUpdate = true;
      this.renderer.shadowMap.needsUpdate = true;
      return;
    }
    this.lowGeo = true;
    // 참치 떼를 절반 남짓만 그린다
    this.shoal.setDensity(0.55);
    // 그림자 맵은 두 프레임에 한 번만 다시 그린다(render): 그림자 패스가 그리기 수의 큰 몫이다. 건너뛴 프레임은
    // 지난 맵을 그 맵을 그린 그림자 행렬과 같이 쓰니 멈춘 물체의 그림자는 그대로이고, 움직이는 것의 그림자만 30Hz로 따라온다
    this.renderer.shadowMap.autoUpdate = false;
    this.shadowTick = 0;
  }

  frame(dt) {
    const t0 = performance.now();
    // 화질 조절이 바꾼 렌더 배율은 다음 프레임 맨 앞에서 적용한다(그린 직후에 캔버스 크기를 바꾸면 그 프레임이 비어 보인다).
    // 버퍼·재질을 새로 지으며 three uuid가 Math.random을 먹으니 따로 도는 난수로(fx.js aside): 화질이 바뀌어도 게임·장식 난수 차례는 그대로다
    if (this.resizePending) {
      this.resizePending = false;
      aside(() => this.resize());
    }
    // 큰 순간(축제) 직전의 짧은 멈칫: 그동안은 시간이 열 배 느리게 흐른다
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      dt *= 0.1;
    }
    // frozen: 점검용 정지 화면(카메라만 움직인다)
    if (this.frozen) this.updateCamera(0, true);
    else this.update(dt);
    this.render(dt);
    // 이 프레임의 JS 시간(update + render)과 자르지 않은 프레임 간격(지난 frame 시작부터): 화질 판정이 CPU 쪽·GPU 쪽 느림을 가른다
    const raw = this.frameAt === undefined ? dt : (t0 - this.frameAt) / 1000;
    this.frameAt = t0;
    this.watchPerf(dt, (performance.now() - t0) / 1000, raw);
  }

  // dt: 이 프레임 간격(0.05초에서 자른 것, 축하 멈칫이면 그 비율만큼 줄인 것), js: 이 프레임 JS 시간(update + render, 초),
  // raw: 자르지 않은 간격(초). 화질을 바꾸는 일은 따로 도는 난수로 한다(fx.js aside: 렌더 타깃·재질을 새로 짓는다)
  watchPerf(dt, js = 0, raw = dt) {
    if (!this.post || this.opts.fixedQuality) return;
    // 시작 화면·메뉴에서는 재지 않는다(창을 비우고 돌아온 뒤 처음부터 잰다)
    if (!this.started || this.paused) {
      this.perfWindow();
      this.goodT = 0;
      return;
    }
    // 창을 밖에서 비웠으면(검사 도구가 frameTimes만 비운다) 세 줄을 같이 비워 같은 프레임끼리 맞춘다
    if (this.frameJs.length !== this.frameTimes.length) this.perfWindow();
    this.frameTimes.push(dt);
    this.frameJs.push(js);
    this.frameRaw.push(raw);
    if (this.frameTimes.length > 90) {
      this.frameTimes.shift();
      this.frameJs.shift();
      this.frameRaw.shift();
    }
    this.perfT += dt;
    if (this.perfT < 3 || this.frameTimes.length < 90) return;
    let sum = 0;
    let locked = 0;
    for (const v of this.frameTimes) {
      sum += v;
      if (v >= 0.03 && v <= 0.037) locked++;
    }
    const n = this.frameTimes.length;
    if (sum / n <= PERF_SLOW) {
      // 시험 삼아 내린 뒤 빨라졌으면 GPU가 박자를 놓치던 것이다: 내린 화질을 그대로 둔다(되돌리기는 아래 넉넉한 창에서)
      if (this.perfProbe) {
        for (const s of this.perfSteps) s.probe = false;
        this.perfProbe = null;
      }
      // 오래 넉넉하면 한 계단 되돌린다(마지막에 내린 것부터). 문턱(1/38초)보다 한참 아래(1/50초)여야 센다
      if (sum / n <= PERF_GOOD) {
        this.goodT += dt;
        if (this.goodT >= this.upNeed && this.perfSteps.length && this.upFails < PERF_UP_TRIES) aside(() => this.perfUp());
      } else this.goodT = 0;
      return;
    }
    this.goodT = 0;
    // CPU 쪽인가: 같은 창의 JS가 자르지 않은 간격 평균의 4분의 3을 넘는다
    let jsSum = 0;
    let rawSum = 0;
    for (let i = 0; i < n; i++) {
      jsSum += this.frameJs[i];
      rawSum += this.frameRaw[i];
    }
    const cpu = jsSum > PERF_CPU * rawSum;
    this.perfBound = cpu ? 'cpu' : 'gpu';
    this.perfWindow();
    aside(() => this.perfDown(cpu, locked >= n * 0.88));
  }

  // 판정 창을 비운다(다음 판정은 3초·90프레임 뒤)
  perfWindow() {
    this.frameTimes.length = 0;
    this.frameJs.length = 0;
    this.frameRaw.length = 0;
    this.perfT = 0;
  }

  // 한 계단 내린다. cpu: CPU 쪽 느림, locked: 창의 열에 아홉이 30~37ms(30Hz에 묶인 화면일 수 있다)
  perfDown(cpu, locked) {
    const steps = this.perfSteps;
    // 계단 하나를 적는다. 되돌린 뒤 다시 내리면(30Hz 시험 포함) 그 되돌림은 실패다: 다음 되돌림까지 두 배 오래 기다린다
    // (PERF_UP_TRIES번이면 더는 되돌리지 않는다)
    const push = (s) => {
      if (this.upOpen) {
        this.upOpen = false;
        this.upFails++;
        this.upNeed *= 2;
      }
      steps.push(s);
    };
    if (cpu) {
      // CPU 쪽: AO·블룸·렌더 배율은 CPU를 줄이지 않는다(그림만 잃는다). CPU를 줄이는 마지막 단계(참치 떼 절반 남짓, 그림자 맵 격 프레임)만
      if (this.perfProbe) {
        // 30Hz 시험 중이었으면 시험으로 내린 것은 남긴다(되돌리기가 하나씩 올린다)
        for (const s of steps) s.probe = false;
        this.perfProbe = null;
      }
      if (!this.lowGeo) {
        this.lowestTier();
        push({ kind: 'low' });
      }
      return;
    }
    // 렌더 배율은 실제 배율부터 줄인다(배율 1 화면에서 2 → 1.65 → 1.3 → 1처럼 헛걸음하며 버퍼를 다시 만들지 않게)
    const dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    if (locked) {
      // 프레임 대부분(열에 아홉: 가끔 튀는 프레임에 판정이 깨지지 않게)이 30~37ms다. 화면이 30Hz에 묶였거나
      // (iOS 저전력 모드, 숨은 iframe: 화질을 내려도 그대로다) GPU가 매번 한 박자씩 놓치는 것(내리면 60이 된다)인데
      // 겉으로는 구분이 안 된다. 되돌릴 수 있는 것부터 내려 본다: AO 두 단계, 그다음 렌더 배율(AO가 아니라 픽셀 수가
      // 병목인 기기). 그래도 그대로면 화면 제한으로 보고 전부 되돌린 뒤 더는 건드리지 않는다
      if (this.perfCapped) return;
      const probe = this.perfProbe || (this.perfProbe = { from: this.post.level, dpr: this.maxDpr, steps: 0, dprTried: false });
      if (probe.steps < 2 && this.post.level < 2) {
        this.post.degrade();
        push({ kind: 'post', probe: true });
        probe.steps++;
        return;
      }
      if (!probe.dprTried && dpr > 1) {
        probe.dprTried = true;
        push({ kind: 'dpr', from: this.maxDpr, probe: true });
        this.maxDpr = Math.max(1, dpr * 0.7);
        this.resizePending = true;
        return;
      }
      this.post.restore(probe.from);
      if (probe.dprTried) {
        this.maxDpr = probe.dpr;
        this.resizePending = true;
      }
      this.perfSteps = steps.filter((s) => !s.probe);
      this.perfProbe = null;
      this.perfCapped = true;
      return;
    }
    this.perfProbe = null;
    for (const s of steps) s.probe = false;
    if (this.post.level < 3) {
      this.post.degrade();
      push({ kind: 'post' });
    } else if (dpr > 1) {
      push({ kind: 'dpr', from: this.maxDpr });
      this.maxDpr = Math.max(1, dpr - 0.35);
      this.resizePending = true;
    } else if (!this.lowGeo) {
      // 화면 쪽을 다 줄였는데도 버거우면 마지막 단계(참치 떼 절반, 그림자 맵 격 프레임)
      this.lowestTier();
      push({ kind: 'low' });
    }
  }

  // 마지막에 내린 계단 하나를 되돌린다(넉넉한 창이 upNeed초 이어졌다)
  perfUp() {
    const s = this.perfSteps.pop();
    if (!s) return;
    if (s.kind === 'low') this.lowestTier(false);
    else if (s.kind === 'dpr') {
      this.maxDpr = s.from;
      this.resizePending = true;
    } else this.post.restore(this.post.level - 1);
    this.upOpen = true;
    this.goodT = 0;
    this.perfWindow();
  }

  simulate(seconds, dt = 1 / 30) {
    // 그리지 않고 빨리 감는 동안은 화면 밖 거르기를 끈다: 카메라는 움직이는데 절두체는 마지막으로 그린 프레임에 묶여 있다(fx.js)
    setCullCamera(null);
    const steps = Math.round(seconds / dt);
    for (let i = 0; i < steps; i++) {
      this.update(dt);
      this.ui.endFrame();
      if (this.paused) break;
    }
  }

  // ───────────── 저장 ─────────────
  serialize() {
    const paid = {};
    for (const p of this.pads) if (!p.done && p.paid > 0) paid[p.def.id] = p.paid;
    // 아직 스테이크가 안 된 참치(상자·레일·그물·집게·작살·레이저)는 그 라인 더미 몫으로,
    // 일꾼 품과 아직 돈을 안 낸 손님 바구니의 스테이크는 판매대 몫으로 접어 넣는다.
    // 폰에서 백그라운드 탭이 버려졌다 다시 열려도 만들던 것을 잃지 않게. 읽기만 한다(스냅숏도 쓴다).
    // 더미·판매대 상한을 넘는 몫은 버리지 않고 backlog로 따로 적는다(불러온 뒤 자리가 나는 대로 나온다).
    const n = ECON.steaksPerTuna;
    const heaps = this.lines.map((l) => l.laser.heap.goldFlags());
    const tables = this.tables.map((tb) => tb.shop.stack.goldFlags());
    const fold = (list, m, k = n) => {
      if (!list || !m) return;
      for (let j = 0; j < k; j++) list.push(m.userData.gold ? 1 : 0);
    };
    // 다시 연 판은 다음 출몰을 기다리므로 이미 잡은 몫을 한 번 접는다.
    const gi = this.giant;
    let gp = null;
    if (gi && gi.foldPending) gp = gi.foldPending(heaps);
    // 아직 썰지 않은 참치(상자·레일·그물·집게·작살, 레이저에 막 내려가던 것)는 마릿수 그대로 적는다(황금 여부 0/1).
    // 다시 열면 그 라인 얼음 통(없으면 레일)으로 돌아가 레이저가 써는 시간을 지킨다.
    const tuna = this.lines.map(() => []);
    const raw = (i, m) => {
      if (m && tuna[i]) tuna[i].push(m.userData.gold ? 1 : 0);
    };
    this.lines.forEach((l, i) => {
      if (l.hoist.tub) for (const m of l.hoist.tub.fish) raw(i, m);
      for (const it of l.hoist.items) raw(i, it.fish);
      const lz = l.laser;
      // 썰기 시작한 참치의 남은 몫만 스테이크로(이미 썬 조각은 더미에 있다)
      if (lz.state === 'cut') fold(heaps[i], lz.fish, n - lz.cuts);
      else if (lz.state === 'drop') raw(i, lz.fish);
    });
    for (const net of this.nets) for (const m of net.caught) raw(net.line.index, m);
    for (const a of this.arms) raw(a.line.index, a.mesh);
    raw(0, this.harpoon.fishMesh);
    for (const h of this.helpers) for (const m of h.carry.items) fold(tables[h.tableIdx], m, 1);
    this.tables.forEach((tb, i) => {
      for (const c of tb.shop.queue) for (const m of c.basket.items) {
        const k = m.userData.kind;
        if (k === 'steak' || k === 'skewer') fold(tables[i], m, 1);
      }
    });
    // 판매대에 다 못 올리는 몫은 같은 번호 라인(아직 없으면 1번) 더미로 돌린다
    tables.forEach((list, i) => {
      if (list.length > ECON.tableCap) heaps[this.lines[i] ? i : 0].push(...list.splice(ECON.tableCap));
    });
    this.lines.forEach((l, i) => heaps[i].push(...l.backlog));
    // 나눔 일꾼의 저장 칸을 읽어 오고, 든 짐은 실어 온 더미 목록에 접는다(hauler.js serialize(heaps)).
    const haul = this.hauler ? this.guard('hauler 저장', () => this.hauler.serialize(heaps)) : undefined;
    // 요리 마당: 기계 속(석쇠·솥 안)은 그 앞 단계로, 서빙 품과 안 낸 손님 바구니는 창구로 접는다(kitchen.js).
    // 그릴 입구에 다 못 들어가는 스테이크는 2번 더미 몫으로, 2번 손질대 없이 연 요리 마당이면 1번 더미 몫으로 돌린다
    const kitchen = this.kitchen ? this.kitchen.serialize(heaps[1] || heaps[0]) : undefined;
    // 2단계 항구: 쟁반·선반·수출선(harbor.js). 쟁반·선반에 다 못 두는 몫은 3번 더미(없으면 1번) 몫으로
    const harbor = this.harbor ? this.harbor.serialize(heaps[2] || heaps[0]) : undefined;
    const cash = this.tables.map((tb) => tb.cash.serialize());
    const addPileBill = (d, bill) => (Array.isArray(d) ? d : d.pile).push(bill);
    // 주문 도중이면 실은 몫을 시간이 다 됐을 때처럼 값을 매겨 1번 돈 자리에 얹어 둔다(다시 열어 얻는 것도 잃는 것도 없다)
    const ord = this.orders ? this.orders.serialize() : null;
    if (ord && ord.bill > 0) addPileBill(cash[0], ord.bill);
    // 그 값은 시간이 다 됐을 때처럼 매출로도 친다. 진짜 stats는 건드리지 않는다(5초마다 저장하고, 주문은 아직 다 받을 수 있다)
    // 접을 것이 없어도 사본을 적어 저장 칸을 고칠 때 살아 있는 통계가 바뀌지 않게 한다.
    const stats = ord && ord.bill > 0 ? { ...this.stats, revenue: this.stats.revenue + ord.bill, orderRevenue: this.stats.orderRevenue + ord.bill } : { ...this.stats };
    if (gp) {
      stats.giants++;
      stats.caught++;
      stats.gold++;
      if (gp.show > 0) Object.assign(stats, { shows: stats.shows + 1, showRevenue: stats.showRevenue + gp.show, revenue: stats.revenue + gp.show });
    }
    const market = this.market ? this.market.serialize() : undefined;
    // 대왕 고래: 다음 고래까지(오던 고래는 끝난 것으로 쳐서 남은 사건 시간 + 가장 짧은 간격 뒤), 황금 고래 차례, 보물 더미 금액(whale.js)
    const wh = this.whale ? this.guard('whale 저장', () => this.whale.serialize()) : null;
    // 해체쇼 팁은 무대의 수금 방식대로 접는다(금고가 된 돈다발은 { pile, vault }: cash.js).
    if (gp?.show > 0 && market?.stageCash) {
      const stageCash = market.stageCash;
      if (Array.isArray(stageCash)) stageCash.push(gp.show);
      else stageCash.vault = Math.min(MONEY_MAX, stageCash.vault + gp.show);
    }
    const c = this.player.carry;
    const mods = Object.fromEntries(Object.entries(this.mods).map(([k, m]) => [k, m.serialize ? this.guard(`${k} 저장`, () => m.serialize()) : undefined]));
    return {
      v: SAVE_V,
      rules: RULES,
      money: this.money,
      unlocked: [...this.unlocked],
      paid,
      tut: this.tut,
      stats,
      finale: this.finale,
      finaleSeen: this.finaleSeen,
      run: { id: this.run.id, taint: this.run.taint, legacy: this.run.legacy },
      player: [this.player.x, this.player.z],
      // carry는 황금 여부 목록이다. carryKind는 맨 위 물건 종류다.
      // 섞어 실은 종류는 carryKinds에 아래 줄부터 [종류, 수]로 적는다. 이 칸이 없는 저장은 carryKind 하나로 읽는다.
      carryKind: c.count ? c.kind : 'steak',
      carry: c.goldFlags(),
      carryKinds: c.runs(),
      // 더미 몫은 상한까지, 넘친 몫은 밀린 몫으로
      heaps: heaps.map((h) => h.slice(0, ECON.heapCap)),
      backlog: heaps.map((h) => h.slice(ECON.heapCap, ECON.heapCap + BACKLOG_MAX)),
      tuna,
      tables,
      cash,
      kitchen,
      // 다음 주문 썰매·다음 금빛 물결까지 남은 초(진행 중이던 주문·물때 자체는 저장하지 않는다)
      events: {
        orderIn: ord ? ord.orderIn : null,
        // 기다리던 주문(남은 시간·실은 짐째로 다시 선다)
        order: ord && ord.open ? ord.open : null,
        tideIn: this.tide ? this.tide.serialize() : null,
        giantIn: this.giant ? this.giant.serialize() : null,
        tourIn: this.market && this.market.tour ? this.market.tour.serialize() : null,
        whaleIn: wh ? wh.in : null,
        whaleSinceGold: wh ? wh.sinceGold : null,
        // 큰 사건 사이 쉼: 남은 초와 그 쉼을 만든 사건(eventRestLeft). 사건이 와 있던 중이면 그 사건이 지금 끝난 것으로 친다
        // (다시 열면 와 있던 사건은 놓친 것으로 접히고 제 시계로 다시 기다린다). 쉼이 없으면 null
        ...this.restSave(),
      },
      // 2단계 시장: 초밥 재료·카운터·시장 돈다발(market.js)
      market,
      // 강화 패드는 줄마다 { lv, paid }를 적는다. 이 칸이 없는 옛 저장은 0단계로 연다.
      mastery: this.mastery.serialize(),
      // 2단계 항구: 포장대 쟁반·선반, 수출선(다음 배까지, 대 있던 배), 수출 돈다발(harbor.js)
      harbor,
      expoSeen: !!this.expoSeen,
      // 3단계 왕국: 정어리 상자·가두리·해체대·카운터·행차 시계(kingdom.js). 대관식 완성 카드를 봤나
      kingdom: this.kingdom ? this.kingdom.serialize() : undefined,
      whale: wh ? wh.save : undefined,
      coroSeen: !!this.coroSeen,
      // 나눔 일꾼의 저장 칸은 hauler.js가 정한다.
      hauler: haul ?? undefined,
      // 돈다발마다 돈이 쌓인 시간을 적어 다시 열어도 상한을 지킨다(cash.js savePileTimes).
      idle: savePileTimes(this.cashPiles()),
      // 4단계 모듈 칸(mods.land)과 그 단계 카드를 봤나(stageSeen[4])
      mods,
      stageSeen: Object.fromEntries(STAGES.filter((S) => S.n >= 4).map((S) => [S.n, !!this.lateSeen[S.n]])),
      firsts: [...this.firsts],
      prepWaived: this.prepWaived,
      // 옛 저장의 pin·log 칸은 읽지 않는다.
    };
  }

  // 4.0 앞 저장의 4·5단계 진행은 OLD_STAGE45로 찾아 3단계 끝(4단계 문 앞)으로 접는다.
  // 옛 4·5단계에서 산 해금과 강화 값, 나눠 낸 돈을 돌려준다.
  // 접은 판은 run.legacy로 표시한다. d는 그대로 두고 접은 사본을 돌려준다. 접을 것이 없으면 null이다.
  static foldOld45(d) {
    // v4·규칙 7부터의 저장에 같은 이름의 해금이 있어도 이 표의 것이 아니다(foldLate410이 맡는다)
    if (!d || typeof d !== 'object' || d.v >= 4 || d.rules >= 7) return null;
    const O = OLD_STAGE45;
    const old = new Set(O.ids);
    const list = Array.isArray(d.unlocked) ? d.unlocked : [];
    const owned = list.filter((id) => typeof id === 'string' && old.has(id));
    const paidIn = d.paid && typeof d.paid === 'object' ? d.paid : {};
    const part = Object.keys(paidIn).filter((id) => old.has(id) && !owned.includes(id));
    const ms = d.mastery && typeof d.mastery === 'object' && !Array.isArray(d.mastery) ? d.mastery : {};
    const tracks = Object.keys(O.tracks).filter((id) => trackUsed(ms[id]));
    const stats = d.stats && typeof d.stats === 'object' ? d.stats : {};
    const lateTime = O.timeStats.some((k) => typeof stats[k] === 'number' && stats[k] > 0);
    if (!owned.length && !part.length && !tracks.length && !lateTime) return null;
    let refund = 0;
    for (const id of owned) refund += O.costs[id] || 0;
    for (const id of part) {
      const v = saveNum(paidIn[id]);
      if (Number.isFinite(v) && v > 0 && v <= MONEY_MAX) refund += Math.min(Math.floor(v), O.costs[id] || 0);
    }
    for (const id of tracks) {
      const T = O.tracks[id];
      const lv = Math.floor(saveNum(ms[id].lv));
      const n = Number.isFinite(lv) ? Math.max(0, Math.min(MASTERY_MAX_LV, lv)) : 0;
      for (let k = 1; k <= n; k++) refund += trackCost(T, k, true);
      const v = saveNum(ms[id].paid);
      if (Number.isFinite(v) && v > 0 && v <= MONEY_MAX) refund += Math.min(Math.floor(v), trackCost(T, n + 1, true) - 1);
    }
    refund = Math.min(MONEY_MAX, refund);
    const paid = Object.fromEntries(Object.entries(paidIn).filter(([id]) => !old.has(id)));
    const mastery = Object.fromEntries(Object.entries(ms).filter(([id]) => !O.tracks[id]));
    // 옛 4·5단계 끝 시각(feastTime·farewellTime)은 옮기지 않는다.
    const st = Object.fromEntries(Object.entries(stats).filter(([k]) => !O.timeStats.includes(k)));
    // 옛 4·5단계 진행을 접으면서 저장에 남은 사건 쉼도 비운다.
    const ev = d.events && typeof d.events === 'object' ? { ...d.events, restIn: null, restKey: null } : d.events;
    // 옛 4·5단계의 문 패드·목표 알림을 지워 4단계 문이 뜨고 목표가 생길 때 다시 알린다.
    const firsts = Array.isArray(d.firsts) ? d.firsts.filter((k) => !/^(stage[456]pad|goal[456])$/.test(k)) : d.firsts;
    return { d: { ...d, unlocked: list.filter((id) => !old.has(id)), paid, mastery, stats: st, events: ev, firsts }, ids: [...owned, ...part], tracks, refund };
  }

  // 4.1 저장(v4)의 4~6단계(참치 파티·참치 나라·참치 페스티벌) 진행을 3단계 끝으로 접는다. 값은 얼려 둔 표 OLD_STAGE456에서만 읽는다.
  // 돌려주는 돈: 산 해금 + 나눠 낸 돈(값까지) + 강화 줄 단계와 나눠 낸 돈 + 그 단계 돈다발에 아직 놓여 있던 돈.
  // 접을 진행이 없어도 고친 사본을 돌려준다(3단계까지의 설비 돈다발이 금고 꼴이거나 옛 4단계 알림이 남아 있을 수 있다). folded: 접은 진행이 있었나.
  // d는 그대로 둔다. v4가 아니면 null이다
  static foldLate410(d) {
    if (!d || typeof d !== 'object' || d.v !== 4) return null;
    const O = OLD_STAGE456;
    const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
    const amount = (x) => {
      const v = saveNum(x);
      return Number.isFinite(v) && v > 0 && v <= MONEY_MAX ? Math.floor(v) : 0;
    };
    const old = (id) => Object.prototype.hasOwnProperty.call(O.costs, id);
    const list = Array.isArray(d.unlocked) ? d.unlocked : [];
    const owned = [...new Set(list.filter((id) => typeof id === 'string' && old(id)))];
    const paidIn = obj(d.paid);
    const part = Object.keys(paidIn).filter((id) => old(id) && !owned.includes(id) && amount(paidIn[id]) > 0);
    const ms = obj(d.mastery);
    const tracks = Object.keys(O.tracks).filter((id) => trackUsed(ms[id]));
    const stats = obj(d.stats);
    let refund = 0;
    for (const id of owned) refund += O.costs[id];
    for (const id of part) refund += Math.min(amount(paidIn[id]), O.costs[id]);
    for (const id of tracks) {
      // 여섯 단계 값이 적힌 표: 그 위 단계(더 옛 판에서 이어 온 저장)는 마지막 값을 되풀이한다
      const costs = O.tracks[id];
      const cost = (k) => costs[Math.min(k, costs.length) - 1];
      const lv = Math.floor(saveNum(ms[id].lv));
      const n = Number.isFinite(lv) ? Math.max(0, Math.min(MASTERY_MAX_LV, lv)) : 0;
      for (let k = 1; k <= n; k++) refund += cost(k);
      refund += Math.min(amount(ms[id].paid), cost(n + 1) - 1);
    }
    // 돈다발 저장은 지폐 값 목록이거나, 금고가 된 돈다발이면 { pile, vault }다
    const bills = (c) => (Array.isArray(c) ? c : c && typeof c === 'object' ? [...(Array.isArray(c.pile) ? c.pile : []), c.vault] : []).filter((v) => amount(v) > 0);
    const mods = obj(d.mods);
    const party = obj(mods.party);
    for (const c of [party.cash, obj(party.M).cash, obj(mods.nation).cash, obj(mods.fest).cash]) for (const v of bills(c)) refund += amount(v);
    const folded = owned.length > 0 || part.length > 0 || tracks.length > 0 || refund > 0 || O.timeStats.some((k) => amount(stats[k]) > 0);
    // 금고 꼴은 4단계 문이 열린 판에서만 읽는다(cash.js restore): 문 앞으로 돌아간 판에서 그 돈이 사라지지 않게 지폐 목록으로 편다
    const flat = (c) => (c && typeof c === 'object' && !Array.isArray(c) ? bills(c) : c);
    const flatIn = (box, key) => (box && typeof box === 'object' && box[key] !== undefined ? { ...box, [key]: flat(box[key]) } : box);
    const market = flatIn(flatIn(d.market, 'cash'), 'stageCash');
    let kingdom = d.kingdom;
    if (kingdom && typeof kingdom === 'object') {
      kingdom = { ...kingdom, bar: flatIn(kingdom.bar, 'cash') };
      // 옛 4~6단계 메뉴의 진행 중이던 행차는 접는다
      if (kingdom.royal && typeof kingdom.royal === 'object') kingdom.royal = { t: kingdom.royal.t, visits: kingdom.royal.visits };
    }
    return {
      d: {
        ...d,
        unlocked: list.filter((id) => !old(id)),
        paid: Object.fromEntries(Object.entries(paidIn).filter(([id]) => !old(id))),
        mastery: Object.fromEntries(Object.entries(ms).filter(([id]) => !O.tracks[id])),
        stats: Object.fromEntries(Object.entries(stats).filter(([k]) => !O.timeStats.includes(k))),
        cash: Array.isArray(d.cash) ? d.cash.map(flat) : d.cash,
        market,
        harbor: flatIn(d.harbor, 'cash'),
        kingdom,
        events: d.events && typeof d.events === 'object' ? { ...d.events, restIn: null, restKey: null } : d.events,
        // 옛 단계의 알림과 첫 안내를 지운다: 새 4단계가 같은 이름(stage4pad·goal4)을 다시 쓴다
        firsts: Array.isArray(d.firsts) ? d.firsts.filter((k) => !O.firsts.test(k)) : d.firsts,
        mods: undefined,
        stageSeen: undefined,
      },
      folded,
      ids: [...owned, ...part],
      tracks,
      refund: Math.min(MONEY_MAX, refund),
    };
  }

  // 4.1 전에 없앤 해금(config/oldlate.js RETIRED): 저장에서 산 것은 값을, 나눠 낸 것은 낸 만큼(값까지) 돌려주고 그 id를 뺀다.
  // 지금 해금표에 있는 id는 건드리지 않는다. 판을 옛 판(run.legacy)으로 만들지 않는다. d는 그대로 두고 고친 사본을 돌려준다. 없으면 null
  static retiredRefund(d) {
    if (!d || typeof d !== 'object') return null;
    const R = RETIRED;
    const live = new Set(UNLOCKS.map((u) => u.id));
    const isOld = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(R, id) && !live.has(id);
    const cost = (id) => (typeof R[id] === 'number' && Number.isFinite(R[id]) && R[id] > 0 ? Math.floor(R[id]) : 0);
    const list = Array.isArray(d.unlocked) ? d.unlocked : [];
    const owned = [...new Set(list.filter(isOld))];
    const paidIn = d.paid && typeof d.paid === 'object' ? d.paid : {};
    const part = Object.keys(paidIn).filter((id) => isOld(id) && !owned.includes(id));
    if (!owned.length && !part.length) return null;
    let refund = 0;
    for (const id of owned) refund += cost(id);
    for (const id of part) {
      const v = saveNum(paidIn[id]);
      if (Number.isFinite(v) && v > 0 && v <= MONEY_MAX) refund += Math.min(Math.floor(v), cost(id));
    }
    const paid = Object.fromEntries(Object.entries(paidIn).filter(([id]) => !isOld(id)));
    return { d: { ...d, unlocked: list.filter((id) => !isOld(id)), paid }, ids: [...owned, ...part], refund: Math.min(MONEY_MAX, refund) };
  }

  // v2~v5 저장을 읽는다. 옛 4~6단계 진행이 있는 저장은 먼저 3단계 끝으로 접는다(v2·v3는 foldOld45, v4는 foldLate410).
  // 접은 저장은 다음에 v5로 적히니 두 번 돌려주지 않는다.
  restore(d) {
    if (!d || ![2, 3, 4, SAVE_V].includes(d.v)) return false;
    const old = Game.foldOld45(d) || Game.foldLate410(d);
    if (old) d = old.d;
    const fold = old && old.folded !== false ? old : null;
    this.folded = fold ? { ids: fold.ids, tracks: fold.tracks, refund: fold.refund } : null;
    // 4.1 전에 없앤 해금의 값(접은 뒤의 저장으로 본다: 옛 4~6단계 id는 위에서 이미 돌려줬다)
    const retired = Game.retiredRefund(d);
    if (retired) d = retired.d;
    this.retired = retired ? { ids: retired.ids, refund: retired.refund } : null;
    // v3부터 칸이 많다(요리 마당·시장·항구·왕국·강화 패드·firsts…)
    const rich = d.v >= 3;
    // 손댄 저장·다른 버전 저장도 게임을 깨뜨리지 않게 값마다 확인한다
    // 숫자 칸에 묶음 같은 엉뚱한 값이 들어 있으면 Number()가 예외를 낸다(그러면 저장 전체를 못 쓰게 된다): 숫자·숫자 글자만 받는다(saveNum)
    const money = saveNum(d.money);
    this.money = Number.isFinite(money) ? Math.max(0, Math.min(MONEY_MAX, Math.floor(money))) : 0;
    this.ui.shown = this.money;
    const tut = Math.floor(saveNum(d.tut));
    this.tut = Number.isFinite(tut) ? Math.max(0, Math.min(4, tut)) : 0;
    const st = d.stats && typeof d.stats === 'object' ? d.stats : {};
    // 통계는 0 이상의 유한한 값만, 세는 칸은 정수로(음수·1e100 같은 손댄 값이 축제 조건을 영영 못 채우게 묶지 않게)
    for (const k of STAT_KEYS) {
      const v = st[k];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MONEY_MAX) continue;
      this.stats[k] = COUNT_STATS.has(k) ? Math.floor(v) : v;
    }
    // 해금 목록의 선행은 지금 표로 본다. v2 저장(옛 규칙으로 산 판)은 옛 표(LEGACY_REQUIRES)로도 본다: 지금 표로만 보면
    // 요리 마당 없이 산 축제가 빠진다. v2에서 이어 와 v3로 다시 저장된 판(run.legacy, 조건 면제)도 같다: 그 판의 v3 저장에는
    // 요리 마당 없는 축제가 그대로 들어 있다. 어느 표든 지금 설비가 기대는 선행(2번 라인, 2번 판매대, 요리 마당)은 지킨다.
    // 목록 순서에 기대지 않는다: 선행이 갖춰지는 대로 세우고, 하나라도 섰으면 남은 것을 다시 본다(순서가 뒤섞인 저장도
    // 가진 것을 잃지 않는다). 선행이 끝내 없는 것만 빠진다(없는 라인에 로봇팔을 붙이다 터지지 않게).
    // 털장화 없이 산 해금도 살린다(털장화에 기대는 설비가 없다). 규칙 번호가 없는 v3도 옛 저장으로 본다.
    // 규칙 6부터는 1~3단계 선행 조건을 지금 표로 본다(아래에서 run.legacy와 prepWaived도 확인한다).
    const sameRules = RULES_SAME13.has(d.rules);
    const oldRun = !sameRules || !!(d.run && typeof d.run === 'object' && d.run.legacy === true) || d.prepWaived === true;
    const met = (list) => list.every((r) => r === 'boots' || this.unlocked.has(r));
    const ready = (def) => met(def.requires) || (oldRun && !!LEGACY_REQUIRES[def.id] && met(LEGACY_REQUIRES[def.id]));
    let waiting = [];
    // 해금을 다시 세우는 동안 무엇을 다 세울지(구경꾼처럼 뒤의 해금이 옮겨 갈 것을 처음부터 제자리에 둔다)
    this.restoring = new Set(Array.isArray(d.unlocked) ? d.unlocked.filter((x) => typeof x === 'string') : []);
    for (const id of Array.isArray(d.unlocked) ? d.unlocked : []) {
      const def = UNLOCKS.find((u) => u.id === id);
      if (def && !waiting.includes(def)) waiting.push(def);
    }
    for (let grew = true; grew && waiting.length; ) {
      grew = false;
      const rest = [];
      for (const def of waiting) {
        if (!ready(def)) {
          rest.push(def);
          continue;
        }
        this.unlocked.add(def.id);
        this.applyUnlock(def.id, false);
        grew = true;
      }
      waiting = rest;
    }
    // 5.0에서 묶인 해금: host를 이미 산 판에는 같이 오는 것을 세워 준다
    this.grantBundled(false);
    this.restoring = null;
    // 축제 조건 면제: v2에서 황금 레이저까지 산 판만. v3는 저장된 값 그대로(true일 때만).
    // 패드를 다시 띄우기 전에 정한다(면제받은 판의 축제 패드는 요리 마당 없이도 보인다: reqsMet)
    this.prepWaived = d.v === 2 ? this.unlocked.has('premium') : d.prepWaived === true;
    this.finale = !!d.finale || this.unlocked.has('festival');
    // 옛 저장에는 이 칸이 없다: 이미 끝낸 판이면 본 것으로 친다
    this.finaleSeen = typeof d.finaleSeen === 'boolean' ? d.finaleSeen : this.finale;
    // 판 이름표가 없거나 망가진 저장은 새 이름표를 받는다
    const run = d.run && typeof d.run === 'object' ? d.run : null;
    this.run.id = Game.savedRunId(d);
    this.run.taint = !!(run && run.taint);
    // 지금 규칙(자유 테크트리)으로 쓴 저장이 아니면 옛 규칙으로 달린 시간이 섞여 있다: v2(정해진 해금 순서, 축제 조건 없음)도,
    // 규칙 번호가 없는 v3(정해진 순서로 사던 중간 공개판)도 끝냈든 아니든 기록에 안 남는다. 지금 규칙의 저장은 표시 그대로
    // run 칸이 없거나 망가진 지금 규칙의 저장도 출처를 알 수 없어 기록에 안 남는다(run 칸을 지워서 연습 판 표시를 벗지 못하게)
    // 접은 판은 옛 4~6단계에서 보낸 시간이 남아 있어 run.legacy로 표시한다.
    this.run.legacy = sameRules && !fold ? !run || !validRunId(run.id) || !!run.legacy : true;
    for (const p of this.pads) {
      if (p.def.by === 'play' || (this.unlocked.has(p.def.id) && !p.def.in)) continue;
      const v = d.paid && typeof d.paid === 'object' ? saveNum(d.paid[p.def.id]) : NaN;
      if (!(v > 0)) continue;
      // 다른 해금에 묶여 패드가 없어진 것: 나눠 낸 돈은 돌려준다
      if (p.def.in) {
        if (v <= MONEY_MAX) {
          this.money = Math.min(MONEY_MAX, this.money + Math.floor(v));
          this.ui.shown = this.money;
        }
        continue;
      }
      p.paid = Math.min(p.def.cost - 1, v);
      // 끝 패드의 25%칸(pads.js finaleStep): 불러온 몫까지는 이미 지난 칸이다(모듈은 finaleStepOf로 꾸밈을 다시 세운다)
      if (p.def.needs) p.fstep = Math.min(3, Math.floor((4 * p.paid) / p.def.cost));
      // 값이 내린 패드(주문 썰매 등)에 옛 값으로 더 내 둔 몫은 돈으로 돌려준다(나눠 낸 돈이 잘려 사라지지 않게).
      // 손댄 값 때문에 돈이 무한대가 되지 않게 MONEY_MAX 안에서만 돌려준다.
      if (Number.isFinite(v) && v > p.paid && v <= MONEY_MAX) {
        this.money = Math.min(MONEY_MAX, this.money + Math.floor(v - p.paid));
        this.ui.shown = this.money;
      }
    }
    // 강화 패드의 단계와 나눠 낸 돈(해금을 다 세운 뒤에: 그 패드가 뜰 해금이 없는 손댄 값은 0단계로). 값보다 더 낸 몫은 돌려준다
    const back = this.mastery.restore(rich ? d.mastery : null);
    if (back > 0) {
      this.money = Math.min(MONEY_MAX, this.money + back);
      this.ui.shown = this.money;
    }
    // 옛 4~6단계에 낸 돈을 돌려준다(접은 판)
    if (fold && fold.refund > 0) {
      this.money = Math.min(MONEY_MAX, this.money + fold.refund);
      this.ui.shown = this.money;
    }
    if (retired && retired.refund > 0) {
      this.money = Math.min(MONEY_MAX, this.money + retired.refund);
      this.ui.shown = this.money;
    }
    // 플레이어를 저장한 자리에 세운 뒤 패드를 띄운다. 발밑 패드는 한 발 나갔다 돌아왔을 때
    // 돈을 받도록 저장한 자리에서 처음부터 판정한다.
    const pl = d.player;
    if (Array.isArray(pl) && Number.isFinite(pl[0]) && Number.isFinite(pl[1]) && this.walkable(pl[0], pl[1], 0.38)) {
      this.player.x = pl[0];
      this.player.z = pl[1];
      // 시작 화면에서는 Player.update가 안 돌아서 몸도 같이 옮겨야 썰매·카메라와 한자리에 선다
      this.player.root.position.set(this.player.x, DECK_Y, this.player.z);
    }
    this.refreshPads(false);
    this.player.updateSled(true);
    this.restoreCarry(d);
    // 더미에 다 못 들어가는 몫(지금 상한보다 큰 옛 저장)은 버리지 않고 밀린 몫으로
    asList(d.heaps).forEach((h, i) => {
      const l = this.lines[i];
      if (!l || !Array.isArray(h)) return;
      const st = l.laser.heap;
      const n0 = st.count;
      st.refill(h, 'steak');
      this.toBacklog(l, h.slice(st.count - n0));
    });
    asList(d.backlog).forEach((b, i) => {
      if (Array.isArray(b)) this.toBacklog(this.lines[i] || this.lines[0], b);
    });
    // 썰지 않은 참치: 그 라인 얼음 통에 자리만큼, 그다음 레일에, 그래도 남으면 스테이크로(옛 저장에는 이 칸이 없다)
    asList(d.tuna).forEach((arr, i) => {
      const l = this.lines[i];
      if (!l || !Array.isArray(arr)) return;
      for (const v of arr.slice(0, 64)) this.restoreTuna(l, !!v);
    });
    // 꼬치 판매대면 진열대의 것은 꼬치다(저장에는 황금 여부만 있다: 해금이 종류를 정한다)
    asList(d.tables).forEach((h, i) => this.tables[i] && this.tables[i].shop.stack.refill(h, this.tables[i].shop.kind));
    asList(d.cash).forEach((c, i) => this.tables[i] && this.tables[i].cash.restore(c));
    // 요리 마당 더미들(kitchen.restore가 칸마다 목록인지 보고 상한까지만 채운다). 요리사·솥·서빙은 위의 해금이 이미 세웠다
    // 규칙 3 저장의 솥 입구는 생 스테이크다. 그릴 입구로 옮긴다.
    // 나머지 규칙의 솥 입구는 구이로 읽는다.
    if (this.kitchen && rich) {
      // 그릴 입구와 솥 입구의 상한을 넘는 몫은 2번 더미(없으면 1번)의 밀린 몫으로 돌린다.
      const spill = this.kitchen.restore(d.kitchen, d.rules === 3 ? 'steak' : 'gui');
      this.toBacklog(this.lines[1] || this.lines[0], spill || []);
    }
    // 다음 썰매·물때까지의 시간. 엉뚱한 값이면 각 모듈이 기본값(20초·40초)을 쓴다
    const ev = d.events && typeof d.events === 'object' ? d.events : {};
    if (this.orders) this.orders.restore(ev.orderIn, rich ? ev.order : null);
    if (this.tide) this.tide.restore(ev.tideIn);
    if (this.giant) this.giant.restore(ev.giantIn);
    if (this.market) {
      if (rich) this.market.restore(d.market);
      if (this.market.tour) this.market.tour.restore(ev.tourIn);
    }
    // 2단계 항구: 쟁반·선반을 지금 상한으로 다시 접어 채우고(넘친 스테이크는 3번 더미 밀린 몫으로), 수출선을 되살린다
    if (this.harbor && rich) {
      this.toBacklog(this.lines[2] || this.lines[0], this.harbor.restore(d.harbor));
    }
    this.expoSeen = d.expoSeen === true || (this.expoDone && d.expoSeen !== false);
    // 나눔 일꾼을 해금으로 세우고 더미를 채운 뒤 일꾼의 저장 칸을 읽는다.
    if (this.hauler) this.guard('hauler 불러오기', () => this.hauler.restore(rich ? d.hauler : null));
    // 3단계 왕국: 해금이 설비를 이미 세웠다. 상자·가두리·해체대·카운터·행차 시계를 채운다
    if (this.kingdom && rich) this.kingdom.restore(d.kingdom);
    // 대왕 고래: 다음 고래까지·황금 고래 차례·보물 더미, 소라 줄은 통계로 다시 짓는다(이 칸이 없는 옛 저장은 첫 고래 문턱부터)
    if (this.whale) this.guard('whale 불러오기', () => this.whale.restore(d.whale, ev));
    // 큰 사건 사이 쉼(events.restIn·restKey. 없으면 쉼 없이)
    this.restRestore(ev);
    this.coroSeen = d.coroSeen === true || (this.coroDone && d.coroSeen !== false);
    // 4단계 모듈은 해금으로 먼저 세우고 mods[key]를 읽는다.
    const mods = d.v === SAVE_V && d.mods && typeof d.mods === 'object' ? d.mods : {};
    for (const [k, m] of Object.entries(this.mods)) if (m.restore) this.guard(`${k} 불러오기`, () => m.restore(mods[k]));
    const seen = d.v === SAVE_V && d.stageSeen && typeof d.stageSeen === 'object' ? d.stageSeen : {};
    for (const S of STAGES) if (S.n >= 4) this.lateSeen[S.n] = seen[S.n] === true || (!!this.lateDone[S.n] && seen[S.n] !== false);
    this.firsts = new Set(rich && Array.isArray(d.firsts) ? d.firsts.filter((k) => FIRSTS.includes(k)) : []);
    // 규칙 5보다 낮거나 번호가 없는 저장에서 박람회를 아직 열지 않았다면
    // 지금 조건으로 '박람회 준비 완료'와 '2단계 목표'를 다시 알릴 수 있게 표시를 지운다.
    if (!(typeof d.rules === 'number' && d.rules >= EXPO_RULES) && !this.unlocked.has('expo')) {
      this.firsts.delete('needs-expo');
      this.firsts.delete('goal2');
    }
    // 4단계 끝 조건을 못 채웠으면 그 '준비 완료' 알림 열쇠를 지운다(손댄 저장·조건이 바뀐 빌드: 지금 조건을 채우는 순간 다시 알린다). 박람회처럼.
    // 해금·통계·강화 단계를 다 세운 뒤라 지금 값으로 본다
    for (const fin of STAGES.filter((S) => S.n >= 4).map((S) => S.finale)) {
      const n = this.needsOf(fin);
      if (n && !this.unlocked.has(fin) && !this.needsMet(n)) this.firsts.delete(this.readyKey(fin));
    }
    // 마디 공개 전 규칙(자유 테크트리, 규칙 번호가 없거나 STEP_RULES 앞)의 저장: 이어 하면 새 규칙을 한 번 알린다(update)
    this.oldRules = !(typeof d.rules === 'number' && d.rules >= STEP_RULES);
    // 해금 순서(측정용): 불러온 해금은 시각 없이(null) 붙인다. 옛 저장의 log 칸은 읽지 않는다
    this.unlockLog = [...this.unlocked].map((id) => ({ id, time: null }));
    this.boughtAt = new Map();
    // 분당 매출은 이번 접속부터 잰다
    this.revenueLog.length = 0;
    this.rateT0 = this.stats.time;
    // 돈다발마다 돈이 쌓인 시간을 채운다. 이 칸이 없는 옛 저장의 돈은 다 쌓인 것으로 친다. 판은 자리에 있는 채 시작한다.
    loadPileTimes(this.cashPiles(), d.idle);
    this.awayT = 0;
    this.away = false;
    // 시작 화면에서도 패드에 낸 돈과 잠금 문구가 맞게 보이게(패드는 진행 중에만 스스로 다시 그린다)
    for (const p of this.allPads) p.redraw();
    this.updateCamera(0, true);
    return true;
  }

  // 저장한 품에서 스테이크 외의 물건은 해금으로 세운 받는 곳(sinks)이 그 종류를 받아야 되살린다.
  // v2 저장과 모르는 값은 스테이크로 읽는다. 단계 모듈이 더한 물건도 받을 칸이 있어야 내려놓을 수 있다.
  carryKindOk(d, k) {
    if (!(d.v >= 3) || typeof k !== 'string') return false;
    if (k === 'steak') return true;
    // 물건 층이 있는 종류만(pools.item이 못 만드는 종류를 받는 곳이 있어도 불러오기가 예외로 저장을 통째로 잃지 않게)
    if (!POOL_KINDS.has(k) && !(this.pools.extra && this.pools.extra.has(k))) return false;
    return this.sinks.some((s) => typeof s.accepts === 'function' && s.accepts(k) === true);
  }

  // 저장한 품은 carry의 황금 여부를 carryKinds의 [종류, 수]로 나눠 아래 줄부터 채운다.
  // 줄마다 수가 0 이상의 정수이고 합이 carry 길이와 같아야 한다. 어긋나면 carryKind 하나로 읽고, 모르는 종류는 스테이크로 읽는다.
  // 품의 칸(ECON.core.carry.slots)이 모자라도 저장한 수만큼 싣고(내려놓을 때까지 넘친 채로 든다), 물건 수가 capacity에 닿으면 멈춘다.
  restoreCarry(d) {
    const c = this.player.carry;
    const flags = Array.isArray(d.carry) ? d.carry : [];
    const runs = Array.isArray(d.carryKinds) ? d.carryKinds : null;
    const kindOf = (k) => (this.carryKindOk(d, k) ? k : 'steak');
    let plan = null;
    if (runs && runs.every((r) => Array.isArray(r) && r.length === 2 && Number.isInteger(r[1]) && r[1] >= 0)) {
      const total = runs.reduce((a, r) => a + r[1], 0);
      if (total === flags.length) plan = runs.map(([k, n]) => [kindOf(k), n]);
    }
    if (!plan) plan = [[kindOf(d.carryKind), flags.length]];
    let i = 0;
    for (const [k, n] of plan) {
      for (let j = 0; j < n; j++, i++) {
        if (c.count >= c.capacity) return;
        const m = this.pools.item(k, !!flags[i]);
        this.scene.add(m);
        c.add(m, { instant: true });
      }
    }
  }

  // 불러온 판: 황금 여부 목록 bits를 그 라인의 밀린 몫(backlog)에 붙인다(라인마다 BACKLOG_MAX까지)
  toBacklog(line, bits) {
    for (const v of bits) if (line.backlog.length < BACKLOG_MAX) line.backlog.push(v ? 1 : 0);
  }

  // 저장에서 되살린 참치 한 마리: 그 라인 얼음 통에 자리가 있으면 통에, 없으면 레일에, 그래도 안 되면 스테이크 여섯 장으로
  // 밀린 몫(backlog)에 넣는다. 통은 그물을 산 라인에만 있다
  restoreTuna(line, gold) {
    const tub = line.hoist.tub;
    if (tub && tub.space() > 0) {
      const m = makeTuna(1.12 + Math.random() * 0.14, gold);
      this.scene.add(m);
      tub.addFish(m, 0, true);
      return;
    }
    if (line.hoist.canAccept()) {
      const m = makeTuna(1.12 + Math.random() * 0.14, gold);
      this.scene.add(m);
      m.position.copy(line.hoist.a);
      m.position.y -= line.hoist.hangLength(m);
      line.hoist.add(m, false);
      return;
    }
    for (let k = 0; k < ECON.steaksPerTuna && line.backlog.length < BACKLOG_MAX; k++) line.backlog.push(gold ? 1 : 0);
  }

  // 썼으면 true, 건너뛰거나 실패하면 false. saveOk는 실제로 써 본 마지막 결과만 담는다.
  // 시작 화면에 머문 탭이 숨겨질 때 다른 탭의 새 저장을 덮지 않게 시작한 뒤에만 쓴다.
  save() {
    if (this.opts.noSave || !this.started || this.saveBlocked) return false;
    try {
      // 이 탭이 마지막으로 읽거나 쓴 저장과 지금 저장 칸이 다르면 다른 탭이 그사이 썼다: 덮지 않고 멈춘다.
      // 백그라운드 탭이 닫힐 때도 최신 진행을 덮지 않도록 한다. saveSeen이 없으면 이 검사를 건너뛴다.
      if (this.saveSeen !== undefined && localStorage.getItem(SAVE_KEY) !== this.saveSeen) {
        this.saveBlocked = true;
        this.saveOk = false;
        if (this.onSaveConflict) this.onSaveConflict();
        return false;
      }
      const raw = JSON.stringify(this.serialize());
      localStorage.setItem(SAVE_KEY, raw);
      if (this.saveSeen !== undefined) this.saveSeen = raw;
      this.saveOk = true;
    } catch {
      /* 사생활 보호 모드·용량 초과 등에서는 저장 없이 진행 */
      this.saveOk = false;
    }
    return this.saveOk;
  }

  // 이 기기의 최고 기록 { time: 박람회까지의 전체 시간, fest: 그 판의 1단계 시간 | null } 또는 null. 손댄 값은 버린다
  static loadBest() {
    try {
      const d = JSON.parse(localStorage.getItem(BEST_KEY));
      if (!d || typeof d !== 'object' || !Number.isFinite(d.time) || d.time <= 0) return null;
      const fest = Number.isFinite(d.fest) && d.fest > 0 && d.fest < d.time ? d.fest : null;
      // prev: 이 기록이 깬 앞 기록(없으면 처음 끝낸 판)
      const prev = Number.isFinite(d.prev) && d.prev > d.time ? d.prev : null;
      return { time: d.time, fest, prev };
    } catch {
      return null;
    }
  }

  static loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  // 저장 칸의 글자 그대로(없으면 null, 읽을 수 없으면 undefined). 두 탭 덮어쓰기 막기의 기준점
  static readSaveRaw() {
    try {
      return localStorage.getItem(SAVE_KEY);
    } catch {
      return undefined;
    }
  }

  static clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* 무시 */
    }
  }

  begin() {
    this.started = true;
    this.audio.init();
    this.refreshPads(true);
    // 이어 하는 판(튜토리얼을 마친)에는 '끌어서 이동' 딱지를 띄우지 않는다
    if (this.tut >= 4) this.ui.joyTip(false);
    // 축제를 사고 완성 카드가 뜨기 전에 창을 닫았으면 지금 보여 준다(박람회·대관식도 같다)
    if (this.finale && !this.finaleSeen) this.showFinale();
    else if (this.expoDone && !this.expoSeen) this.showExpo();
    else if (this.coroDone && !this.coroSeen) this.showCoronation();
    else {
      const S = STAGES.find((st) => st.n >= 4 && this.lateDone[st.n] && !this.lateSeen[st.n]);
      if (S) this.showStageCard(S.n);
    }
    // 옛 4~6단계 저장을 접은 뒤 한 번 알린다. 다음 저장은 v5라 다시 접지 않는다.
    if (this.folded) {
      const r = this.folded.refund;
      this.ui.toast('4단계부터 새로 바뀌었어요!', r > 0 ? `예전 4~6단계에 낸 $${Math.round(r).toLocaleString('en-US')}를 돌려받았어요` : '바닷가 출항 패드에서 다시 시작해요');
    }
    if (this.retired && this.retired.refund > 0) this.ui.toast('정리된 시설 값을 돌려받았어요', `+$${Math.round(this.retired.refund).toLocaleString('en-US')}`);
  }
}

