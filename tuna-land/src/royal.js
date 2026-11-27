// 3단계 왕실 등급은 1·2단계 설비를 제자리에서 강화한다.
// 왕국이 열리면 1·2단계 설비 넷이 왕실 등급으로 올라간다(해금 royalstand·royaldiner·royalsushi·royalport, 패드는 그 설비 곁).
// 해금 하나가 세 가지를 한다:
//   값    그 설비 물건 값 × ECON.kingdom.supply. 값을 매기는 곳이 해금을 본다(game.priceOf: 판매대, game.dishPrice: 식당 창구·초밥 바·
//         메뉴판, game.gourmetTip: 미식가 팁, harbor.js CargoShip.finish: 상자). 강화·황금·양념·황금 레이저와 곱한다
//   돈    그 설비 돈다발이 금고 자리가 된다(cash.js setAuto): 쌓여 있던 돈은 산 순간 지갑으로, 그 뒤 돈은 들어오는 대로 지갑으로.
//         봇은 금고를 주우러 가지 않는다(autopilot.pickPile). 금고의 total은 늘 0이라 목표 안내의 '돈다발을 챙겨요'에도 안 든다
//   표시  그 설비에 보라·금 왕실 깃발이나 왕관이 선다(art/royal.js). 산 순간 튀어나온다
// 돈다발과 표시:
//   royalstand  1·2번 판매대 돈 자리(1번에는 주문 썰매 돈, 2번에는 식당 돈도 쌓인다) · 두 판매대의 참치 간판 위에 왕관 받침
//   royaldiner  2번 판매대 돈 자리(식당 돈이 쌓이는 곳 KITCHEN.counter.cashTable: 판매대를 먼저 올렸으면 이미 금고다) · 메뉴판 위 왕관
//   royalsushi  시장 돈다발 둘(초밥 바·해체쇼 무대) · 초밥 바 지붕 북쪽 끝에 깃발
//   royalport   수출 돈다발 · 부두 동쪽 깃발, 수출선 조타실 위 왕관과 이물 돛대의 왕실 깃발
// 저장: 해금이라 다시 열면 game.restore가 applyUnlock으로 금고를 먼저 세우고, 그 뒤 돈다발을 채운다(금고면 저장된 돈이 지갑으로)
import * as THREE from 'three';
import { DECK_Y, CAMERA, KITCHEN, MARKET } from './config.js';
import { makeRoyalCrest, makeRoyalTopper, makeRoyalCrown, makeRoyalPennant } from './art/royal.js';
import { SHIP } from './art/harbor.js';

// 판매대 표시: 판매대마다 울타리 밖 참치 간판(game.addTable, art/props.js makeFishSign: 판 가운데 높이 1.55, 테 1.84 × 1.08) 윗변 위.
// 판매대 곁에 깃발을 세우면 45° 화면에서 북쪽 끝은 간판을, 남쪽 끝은 진열대 꼬치를 가린다
const SIGN_TOP = 2.1;
const SIGN_W = 1.84;
// 메뉴판 윗변 높이(art/kitchen.js MENU: 판 가운데 1.31, 높이 0.46, 테 0.05)
const MENU_TOP = 1.6;
// 초밥 바 지붕 마루(art/market.js makeSushiCounter: 마루 x -0.52, 높이 2.38, 길이 len + 0.4): 그 북쪽 끝
const SUSHI_RIDGE = { dx: -0.52, y: 2.42, inset: 0.15, h: 0.95 };
// 부두 깃발: 수출 돈다발(HARBOR.cash) 동쪽, 동쪽 난간 곁(사람이 다니는 선반 → 싣는 칸 길 밖. 더 북쪽이면 45° 화면에서 등대 밑동을 가린다)
const PORT_FLAG = [29.55, -9.0];
// 수출선(art/harbor.js makeCargoShip, 배 기준 좌표): 조타실 지붕 위 왕관, 이물 돛대 가로대(갑판 + 1.35)에 왕실 깃발
const SHIP_CROWN = [2.2, 1.64];
const SHIP_FLAG = [-2.42, 1.33];
const _v = new THREE.Vector3();

export function applyRoyalSupply(game, id, animate) {
  const g = game;
  const piles = [];
  const marks = [];
  const put = (obj, x, y, z, parent = g.scene, yaw = CAMERA.yaw) => {
    obj.position.set(x, y, z);
    obj.rotation.y = yaw;
    parent.add(obj);
    marks.push(obj);
  };
  switch (id) {
    case 'royalstand':
      for (const tb of g.tables) {
        piles.push(tb.cash);
        // 간판의 자식으로(간판이 이미 카메라를 본다)
        put(makeRoyalTopper(SIGN_W), 0, SIGN_TOP, 0, tb.sign, 0);
      }
      break;
    case 'royaldiner': {
      const tb = g.tables[KITCHEN.counter.cashTable];
      if (tb) piles.push(tb.cash);
      const [x, z] = KITCHEN.counter.menuBoard;
      put(makeRoyalTopper(), x, DECK_Y + MENU_TOP, z);
      if (g.kitchen) g.kitchen.redrawMenu();
      break;
    }
    case 'royalsushi': {
      if (g.market) piles.push(...g.market.cashPiles());
      const C = MARKET.sushi.counter;
      const R = SUSHI_RIDGE;
      put(makeRoyalCrest(R.h), C.pos[0] + R.dx, DECK_Y + R.y, C.pos[1] - (C.len + 0.4) / 2 + R.inset);
      break;
    }
    case 'royalport': {
      if (g.harbor) piles.push(g.harbor.cash);
      put(makeRoyalCrest(), PORT_FLAG[0], DECK_Y, PORT_FLAG[1]);
      // 수출선: 배와 같이 들어오고 떠난다(배가 대면 남쪽 뱃전이 카메라 쪽이라 깃발 면이 보인다)
      const ship = g.harbor && g.harbor.ship;
      if (ship) {
        put(makeRoyalCrown(0.3), SHIP_CROWN[0], SHIP.deck + SHIP_CROWN[1], 0, ship.md.root, 0);
        put(makeRoyalPennant(0.4, 0.55), SHIP_FLAG[0], SHIP.deck + SHIP_FLAG[1], 0.04, ship.md.root, 0);
      }
      break;
    }
    default:
      return;
  }
  for (const p of piles) p.setAuto(animate);
  (g.supplyMarks || (g.supplyMarks = {}))[id] = marks;
  if (!animate) return;
  for (const m of marks) {
    g.popIn(m, 0.7);
    m.updateWorldMatrix(true, false);
    m.getWorldPosition(_v);
    _v.y += 1.2;
    g.particles.emit(_v, { count: 30, colors: ['#f6c344', '#8b3fbf', '#ffffff'], speed: 2.4, up: 3, size: 0.08, life: 0.8 });
  }
}
