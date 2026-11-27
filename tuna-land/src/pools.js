// 스테이크·구이·덮밥(jeon)·지폐 대리 객체 재활용. 그림은 아이템 층(인스턴스)이 한 번에 그린다.
// 모든 물건은 userData.kind('steak' | 'gui' | 'jeon' | 'skewer' | 'sushi' | 'crate' | 'otoro' | 'sardine' | 'cash' | 4~6단계 KINDS6)와 userData.gold로 제 종류를 안다.
import { ItemLayer, itemAssets } from './art/items.js';
import { dishAssets, dishAssets3 } from './art/dishes.js';
import { crateAssets } from './art/harbor.js';
import { quiet } from './fx.js';

// 층이 다 차면(capacity) 대리 객체는 계속 나오고 게임 쪽 셈도 그대로지만, 넘친 것은 그려지지 않는다
// (ItemLayer.update가 capacity에서 멈춘다). 그래서 요리 층은 넘칠 수 없게 잡는다.
// 구이가 한꺼번에 있을 수 있는 최대: 그릴 출구 16 + 창구 24 + 솥 받침 6 + 솥 안 1 + 서빙 3 + 플레이어 16 + 주문 8
// + 줄 선 손님 7×3 + 나가는 손님 약 10×3 ≈ 130. 금빛 물결에는 황금 구이가 절반을 넘을 수 있어 황금 층도 넉넉히 둔다.
// 덮밥 최대는 솥 출구 24 + 창구 20(덮밥 강화, 불러올 때 넘친 몫 별도) + 플레이어 32 + 주문 2
// + 미식가 바구니 10 남짓 ≈ 92라 DISH_CAP.jeon(120)이면 넉넉하다. 황금 덮밥은 금빛 물결 때 절반 남짓.
// 꼬치: 판매대 둘 30 + 30 + 일꾼 품 6 + 6 + 줄 선 손님 9 × 2 × 5 + 나가는 손님 ≈ 200(황금은 금빛 물결 때 절반 남짓)
// 초밥: 카운터 24 + 재료가 된 접시 + 줄 선 손님 9 × 3 + 관광객 러시 때 나가는 손님 ≈ 130.
// 회전 초밥을 사면 카운터가 40(+ 불러올 때 넘친 몫 6)이고 손님이 더 자주 와 나가는 손님도 늘어 ≈ 160
const DISH_CAP = { gui: 200, ggui: 140, jeon: 120, gjeon: 80, skewer: 260, gskewer: 140, sushi: 190, gsushi: 100, otoro: 170, gotoro: 90, sardine: 150 };
// 3단계 대뱃살: 카운터 30 + 해체대 1 + 왕실 썰매 20 + 줄 선 손님 9 × 4 + 나가는 손님 ≈ 120.
// 정어리 상자: 정어리 상자 32 + 먹이 칸 12 × 2 + 플레이어 32 + 먹이 일꾼 8 + 그물에서 쏟아지는 8 + 날아가는 것 ≈ 110
// 2단계 항구의 상자(crate): 선반 8(+저장 접기 4) + 크레인 1 + 플레이어 24 + 배 짐칸 10 + 날아가는 것 몇 개 ≈ 50
const CRATE_CAP = { crate: 64, gcrate: 40 };

// ───────────── 4~6단계 물건 종류(계약 이름, src/stages.js) ─────────────
// kimbap 참치김밥 · moduum 참치 모둠(4단계) · canbox 캔 상자 · whalemeat 고래고기 · whalesteak 고래 스테이크(5단계) · roast 대왕 참치 통구이(6단계).
// 층은 처음 꺼낼 때 quiet 안에서 짓는다(1~3단계 난수 차례를 밀지 않게). 그림은 단계 모듈 파일이 처음 꺼내기 전에 registerKindArt로 건다.
// 층의 칸 수는 단계 모듈이 쓰는 양에 맞춰 이 표에서 정한다(cap 보통, goldCap 황금, goldCap 0이면 황금 층이 없다).
export const KINDS6 = {
  kimbap: { cap: 160, goldCap: 80 },
  moduum: { cap: 80, goldCap: 40 },
  canbox: { cap: 110, goldCap: 40 },
  whalemeat: { cap: 180, goldCap: 0 },
  // 5단계(여객선·고래 수레)와 6단계(연회 코스·통구이)가 쓰는 양 가운데 큰 쪽
  whalesteak: { cap: 130, goldCap: 45 },
  roast: { cap: 140, goldCap: 60 },
};
const KIND_ART = {};
// 단계 모듈의 그림: fn() → { geo, mat, goldMat? }. 이미 층을 지었으면 늦다(다음 판부터): 모듈 파일 머리에서 건다
export function registerKindArt(kind, fn) {
  KIND_ART[kind] = fn;
}

export class Pools {
  constructor(game) {
    this.game = game;
    const A = itemAssets();
    const D = dishAssets();
    const s = game.scene;
    this.layers = {
      steak: new ItemLayer(s, A.steak, A.steakMat, 1400),
      gsteak: new ItemLayer(s, A.steak, A.goldMat, 240),
      cash: new ItemLayer(s, A.bill, A.billMat, 1400),
      gui: new ItemLayer(s, D.gui.geo, D.gui.mat, DISH_CAP.gui),
      ggui: new ItemLayer(s, D.gui.geo, D.gui.goldMat, DISH_CAP.ggui),
      jeon: new ItemLayer(s, D.jeon.geo, D.jeon.mat, DISH_CAP.jeon),
      gjeon: new ItemLayer(s, D.jeon.geo, D.jeon.goldMat, DISH_CAP.gjeon),
      skewer: new ItemLayer(s, D.skewer.geo, D.skewer.mat, DISH_CAP.skewer),
      gskewer: new ItemLayer(s, D.skewer.geo, D.skewer.goldMat, DISH_CAP.gskewer),
      sushi: new ItemLayer(s, D.sushi.geo, D.sushi.mat, DISH_CAP.sushi),
      gsushi: new ItemLayer(s, D.sushi.geo, D.sushi.goldMat, DISH_CAP.gsushi),
    };
    // 3단계 층(대뱃살·정어리)은 quiet 안에서 짓는다(three uuid가 쓰는 Math.random 때문에 1·2단계 판의 난수 차례가 밀리지 않게).
    quiet(() => {
      const D3 = dishAssets3();
      this.layers.otoro = new ItemLayer(s, D3.otoro.geo, D3.otoro.mat, DISH_CAP.otoro);
      this.layers.gotoro = new ItemLayer(s, D3.otoro.geo, D3.otoro.goldMat, DISH_CAP.gotoro);
      this.layers.sardine = new ItemLayer(s, D3.sardine.geo, D3.sardine.mat, DISH_CAP.sardine);
    });
    const C = crateAssets();
    this.layers.crate = new ItemLayer(s, C.geo, C.mat, CRATE_CAP.crate);
    this.layers.gcrate = new ItemLayer(s, C.geo, C.goldMat, CRATE_CAP.gcrate);
  }

  // 상자(2단계 항구): 포장대가 스테이크 6장으로 하나. 황금이면 황금 상자
  crate(gold = false) {
    return this.tag(this.layers[gold ? 'gcrate' : 'crate'].take(), 'crate', gold);
  }

  steak(gold = false) {
    return this.tag(this.layers[gold ? 'gsteak' : 'steak'].take(), 'steak', gold);
  }

  gui(gold = false) {
    return this.tag(this.layers[gold ? 'ggui' : 'gui'].take(), 'gui', gold);
  }

  jeon(gold = false) {
    return this.tag(this.layers[gold ? 'gjeon' : 'jeon'].take(), 'jeon', gold);
  }

  skewer(gold = false) {
    return this.tag(this.layers[gold ? 'gskewer' : 'skewer'].take(), 'skewer', gold);
  }

  sushi(gold = false) {
    return this.tag(this.layers[gold ? 'gsushi' : 'sushi'].take(), 'sushi', gold);
  }

  // 3단계: 대뱃살 접시(황금 참다랑어에서 나오면 황금), 정어리 상자(황금이 없다)
  otoro(gold = false) {
    return this.tag(this.layers[gold ? 'gotoro' : 'otoro'].take(), 'otoro', gold);
  }

  sardine() {
    return this.tag(this.layers.sardine.take(), 'sardine', false);
  }

  // 단계 물건 종류를 더한다(모듈이 터를 지을 때, quiet 안에서. 4~6단계 계약 종류는 ensureKind가 부른다): { geo, mat, goldMat?, cap, goldCap? }.
  // 꺼낼 때는 pools.take(kind, gold) 또는 pools.item(kind, gold). 이미 있으면 그대로 둔다
  addKind(kind, { geo, mat, goldMat = null, cap = 120, goldCap = 60 }) {
    if (this.layers[kind]) return;
    const s = this.game.scene;
    this.layers[kind] = new ItemLayer(s, geo, mat, cap);
    if (goldMat) this.layers[`g${kind}`] = new ItemLayer(s, geo, goldMat, goldCap);
    this.extra = this.extra || new Set();
    this.extra.add(kind);
  }

  // 4~6단계 물건 종류(KINDS6)의 층이 없으면 짓는다(quiet, 그림만 짓는 난수). 모르는 종류면 false.
  ensureKind(kind) {
    if (this.layers[kind]) return true;
    const K = KINDS6[kind];
    if (!K) return false;
    quiet(() => {
      const art = KIND_ART[kind](kind);
      this.addKind(kind, { geo: art.geo, mat: art.mat, goldMat: K.goldCap > 0 ? art.goldMat || null : null, cap: K.cap, goldCap: K.goldCap });
    });
    return true;
  }

  // addKind로 더한 종류(와 KINDS6)를 꺼낸다(황금 층이 없으면 보통 층)
  take(kind, gold = false) {
    this.ensureKind(kind);
    const L = (gold && this.layers[`g${kind}`]) || this.layers[kind];
    return this.tag(L.take(), kind, gold && !!this.layers[`g${kind}`]);
  }

  // 저장에서 되살릴 때처럼 종류 이름으로 꺼낸다. 모르는 종류는 조용히 스테이크로 바꾸지 않고 멈춘다
  item(kind, gold = false) {
    if ((this.extra && this.extra.has(kind)) || KINDS6[kind]) return this.take(kind, gold);
    if (kind === 'steak') return this.steak(gold);
    if (kind === 'gui') return this.gui(gold);
    if (kind === 'jeon') return this.jeon(gold);
    if (kind === 'skewer') return this.skewer(gold);
    if (kind === 'sushi') return this.sushi(gold);
    if (kind === 'crate') return this.crate(gold);
    if (kind === 'otoro') return this.otoro(gold);
    if (kind === 'sardine') return this.sardine();
    throw new Error(`알 수 없는 물건 종류: ${kind}`);
  }

  tag(o, kind, gold) {
    o.userData.kind = kind;
    o.userData.gold = !!gold;
    return o;
  }

  showOnLane(m) {
    const L = this.layers;
    const { layer, kind, gold } = m.userData;
    const key = `lane-${gold ? 'g' : ''}${kind}`;
    if (!L[key]) L[key] = quiet(() => new ItemLayer(this.game.scene, layer.mesh.geometry, layer.mesh.material, 32, { shadow: false }));
    const view = quiet(() => L[key].take());
    m.userData.laneView = view;
    m.visible = false;
    m.add(view);
  }

  hideOnLane(m) {
    const view = m.userData.laneView;
    if (!view) return;
    view.userData.layer.release(view);
    delete m.userData.laneView;
    m.visible = true;
  }

  cash(value) {
    const o = this.layers.cash.take();
    o.userData.kind = 'cash';
    o.userData.value = value;
    return o;
  }

  release(m) {
    if (!m) return;
    this.hideOnLane(m);
    this.game.tweens.cancel(m);
    if (m.userData.layer) m.userData.layer.release(m);
    else m.removeFromParent();
  }

  // 프레임마다 Object.values 배열을 짓지 않게 for-in으로 돈다. 층은 addKind로 나중에도 는다.
  update() {
    const L = this.layers;
    for (const k in L) L[k].update();
  }
}
