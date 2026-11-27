// 보이는 성장은 해금을 사는 순간 좋아진 설비에서 작고 짧게(1초 남짓) 보여 준다.
//   - 바닥 고리(공용 물결 고리 ripples를 바닥 높이로) · 갈래 색
//   - 갈래 맛: 속도 = 띠 색 불꽃이 옆으로 휙(레이저는 고리가 잠깐 더 빨리 돈다) · 담는 양 = 물건이 새 칸으로 떨어진다 ·
//     값 = 금빛 반짝임이 위로 · 일손 = 일꾼이 손을 들어 '준비됐어요' · 승진 = 옷 둘레 반짝임 · 등급 = 표식 밑에 먼지 고리
//   - 제자리 업그레이드는 그 설비가 한 번 숨 쉬듯 부푼다(0.5초, 7%)
//   - 떠오르는 글 한 줄(+ 작은 둘째 줄): 무엇이 얼마나 좋아졌나('썰매 16 → 24개', '썰기 ×2 빠르게'). 숫자는 늘 config에서 읽는다
// 오래 남는 모양(띠 색·요리 금테·옷·표식)은 그 설비를 짓는 쪽과 upgradelook.js·mastery.js가 맡는다(불러와도 같은 모양: 판에서 셈한다).
// 동작 줄이기: 흔들림·부풂·불꽃 없이 고리(퍼지지 않고 그 자리에서 옅어진다)와 글만. 머리 없는 판(ui.headless)은 글을 띄우지 않는다.
// 판은 건드리지 않는다: 모든 연출은 quiet(fx.js) 안의 난수로, 화면 흔들림은 더하지 않는다(해금 흔들림은 game.unlock 그대로)
import * as THREE from 'three';
import { DECK_Y, ECON, UNLOCKS } from './config.js';
import { quiet } from './fx.js';
import { dishStyle } from './art/dishes.js';

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

// 갈래: 고리 색, 불꽃 색, 글 색(style.css .float.up.*), 고리 크기
const CAT = {
  speed: { ring: '#ffc94a', sparks: ['#ffd23a', '#ffffff', '#ff8a1c'], cls: 'sp', r: 1.5 },
  value: { ring: '#ffd34d', sparks: ['#ffd34d', '#fff3c0', '#f2b632'], cls: 'val', r: 1.5 },
  cap: { ring: '#7fe8c0', sparks: ['#e8745a', '#f4a582', '#fff1e0'], cls: 'cap', r: 1.3 },
  help: { ring: '#ffffff', sparks: ['#ffffff', '#cfe9ff', '#fff6d6'], cls: '', r: 0.9 },
  promo: { ring: '#fff1c2', sparks: ['#fff1c2', '#ffffff', '#f2c14e'], cls: 'val', r: 0.9 },
  tier: { ring: '#ff9fd0', sparks: ['#f6c344', '#ffffff', '#c58ae6'], cls: 'tier', r: 1.2 },
  new: { ring: '#ffffff', sparks: null, cls: '', r: 1.6 },
  lv: { ring: '#ffd34d', sparks: ['#ffd34d', '#ffffff', '#ffe9a0'], cls: 'lv', r: 1.1 },
};

const x = (v) => `×${Math.round(v * 100) / 100}`;
// 어림 배율(손님 간격처럼 셈해서 나온 값): 소수 한 자리
const x1 = (v) => `×${Math.round(v * 10) / 10}`;
const pct = (v) => `${Math.round(v * 100)}%`;
const mid = (r) => (r[0] + r[1]) / 2;
const list = (...a) => a.flat().filter(Boolean);
const lastOf = (a) => (a && a.length ? a[a.length - 1] : null);
const crew = (g, ...labels) => labels.map((l) => g.crew.get(l));
const K = (g) => g.kitchen || {};
const MK = (g) => g.market || {};
const H = (g) => g.harbor || {};
const KG = (g) => g.kingdom || {};

// 부풀릴 물체(그림만 얹힌 뿌리: 레이저 몸·꼬치 화로·가두리 그물). 로봇팔·그물 윈치처럼 뿌리의 행렬이 판(집게 끝 자리 등)에 쓰이는 물체는
// 부풀리지 않는다: 띠가 대신 펼쳐지거나 한 번 부푼다(upgradelook.js syncSpeed)
const lasers = (g) => g.lines.map((l) => l && l.laser && l.laser.root);
// 4~6단계 모듈(party·nation·fest)은 제 해금의 연출 칸을 모듈 showoff(id)로 준다(modShow).
// 해금 id → { cat, at(g): 좋아진 물건(Object3D·{root}·{md}·{model}·{x, z}) 목록, text(g): 글 한 줄 또는 [줄, 작은 줄], h: 글 높이,
// breath(g): 제자리 업그레이드라 한 번 부풀 물체들(그림만 얹힌 뿌리), r: 고리 크기 }. 없는 해금은 패드 자리에 흰 고리만(새 설비는 튀어나오며 이미 말한다)
const SHOW = {
  // ── 1단계 ──
  armA: { cat: 'new', at: (g) => [lastOf(g.arms)] },
  orders: { cat: 'new', at: (g) => [g.orders] },
  worker1: { cat: 'help', at: (g) => crew(g, 'worker1'), text: () => `스테이크 ${ECON.helperCarry}장씩 날라요` },
  sled: { cat: 'cap', at: (g) => [g.player.sled], text: () => `품 ${ECON.carry} → ${ECON.carryBag}개`, h: 1.6 },
  skewerA: { cat: 'value', at: (g) => [g.tables[0] && g.tables[0].trough], text: () => `꼬치 값 ${x(ECON.skewer.price / ECON.steakPrice)}`, h: 2.0 },
  laserA: { cat: 'speed', at: (g) => g.lines.map((l) => l && l.laser), text: () => `썰기 ${x(ECON.laserMult)} 빠르게`, h: 3.0, breath: lasers },
  boots: { cat: 'speed', at: (g) => [g.player], text: () => `달리기 ${x(ECON.bootsMult)}`, h: 2.0, r: 0.8 },
  expand1: { cat: 'new', at: () => [{ x: -3.6, z: 9.5 }], r: 2.4 },
  netA: { cat: 'new', at: (g) => [lastOf(g.nets)] },
  tableB: { cat: 'new', at: (g) => [g.tables[1] && g.tables[1].model] },
  lineB: { cat: 'new', at: (g) => [g.lines[1] && g.lines[1].laser] },
  armB: { cat: 'new', at: (g) => [lastOf(g.arms)] },
  skewerB: { cat: 'value', at: (g) => [g.tables[1] && g.tables[1].trough], text: () => `꼬치 값 ${x(ECON.skewer.price / ECON.steakPrice)}`, h: 2.0 },
  worker2: { cat: 'help', at: (g) => crew(g, 'worker2'), text: () => `스테이크 ${ECON.helperCarry}장씩 날라요` },
  flags: { cat: 'value', at: (g) => g.pennants || [], text: () => [`손님 ${x1(mid(ECON.customer.interval) / mid(ECON.customerFlags.interval))} 자주`, '더 많이 사요'], h: 3.0, r: 1.0 },
  yard: { cat: 'new', at: (g) => [K(g).grill], r: 2.2 },
  netB: { cat: 'new', at: (g) => [lastOf(g.nets)] },
  cook: { cat: 'help', at: (g) => [K(g).cook], text: () => '요리사가 대신 구워요' },
  server: { cat: 'help', at: (g) => [K(g).server], text: () => `구이 ${ECON.server.carry}판씩 날라요` },
  sled2: { cat: 'cap', at: (g) => [g.player.sled], text: () => `썰매 ${ECON.carryBag} → ${ECON.carryBag2}개`, h: 1.6 },
  pot: { cat: 'new', at: (g) => [K(g).pot] },
  turbo: { cat: 'speed', at: (g) => list(g.arms, g.nets, g.lines.map((l) => l && l.laser)), text: () => [`로봇팔·그물 ${x(ECON.turboMult)}`, `썰기 ${x(ECON.turboLaser)}`], h: 3.0, breath: lasers },
  recipe: { cat: 'value', at: (g) => list(g.upgradeLook && g.upgradeLook.jar, K(g).counter && K(g).counter.md, K(g).menu), text: () => `구이·덮밥 값 ${x(ECON.recipeMult)}`, h: 2.0, r: 1.0 },
  premium: { cat: 'value', at: (g) => list(g.lines.map((l) => l && l.laser), g.tables.map((t) => t && t.model)), text: () => `파는 값 ${x(ECON.premiumMult)}`, h: 3.0, breath: lasers },
  sled3: { cat: 'cap', at: (g) => [g.player.sled], text: () => [`썰매 ${ECON.carryBag2} → ${ECON.carryBag3}개`, '섞어 실어요'], h: 1.6 },
  // ── 2단계 ──
  sushi: { cat: 'new', at: (g) => [MK(g).sushi] },
  prep: { cat: 'help', at: (g) => [K(g).prep], text: () => '그릴 넣기를 맡아요' },
  bowl: { cat: 'help', at: (g) => [K(g).bowl], text: () => `솥·창구 ${ECON.bowl.carry}개씩 날라요` },
  chef: { cat: 'help', at: (g) => [MK(g).sushi && MK(g).sushi.chef], text: () => [`초밥 ${ECON.sushi.chefTime}초에 하나`, '장인이 대신 썰어요'] },
  stage: { cat: 'new', at: (g) => [MK(g).stage] },
  sauce: { cat: 'value', at: (g) => g.tables.map((t) => t && t.trough), text: () => `꼬치 값 ${x(ECON.skewer.sauce)}`, h: 2.0, breath: (g) => g.tables.map((t) => t && t.trough && t.trough.root) },
  lineC: { cat: 'new', at: (g) => [g.lines[2] && g.lines[2].laser] },
  harpoon2: { cat: 'speed', at: (g) => [g.harpoon && g.harpoon.pos], text: () => [`작살 ${x(ECON.harpoon2.speed)} 빠르게`, `황금 ${pct(ECON.harpoon2.goldChance)}`], h: 2.6 },
  hauler: { cat: 'help', at: (g) => [g.hauler], text: () => [`${ECON.core.hauler.carry}장씩`, '모자란 더미로 날라요'] },
  worker3: { cat: 'help', at: (g) => [MK(g).worker3], text: () => `초밥 재료 ${ECON.sushi.workerCarry}장씩` },
  tour: { cat: 'new', at: (g) => [MK(g).sushi] },
  twin: { cat: 'speed', at: (g) => g.arms, text: () => `로봇팔 ${x(ECON.twinMult)} 빠르게`, h: 3.4 },
  harbor: { cat: 'new', at: () => [{ x: 22.6, z: -9.5 }], r: 2.4 },
  packer: { cat: 'new', at: (g) => [H(g).packer] },
  ship: { cat: 'new', at: (g) => [H(g).ship] },
  promo1: { cat: 'promo', at: (g) => crew(g, 'worker1', 'worker2', 'prep'), text: () => [`일꾼 품 ${x(ECON.core.promo.carryMul)}`, '요리 몫 먼저'] },
  packhand: { cat: 'help', at: (g) => [H(g).packhand], text: () => '포장 쟁반을 채워요' },
  crane: { cat: 'new', at: (g) => [H(g).crane], text: () => '상자를 배에 실어요', h: 3.2 },
  belt: { cat: 'speed', at: (g) => [MK(g).sushi && MK(g).sushi.belt && MK(g).sushi.belt.md], text: () => [`장인 ${ECON.sushi.chefTime} → ${ECON.belt.chefTime}초`, `카운터 ${ECON.sushi.counterCap} → ${ECON.belt.counterCap}접시`], h: 2.6 },
  // ── 3단계 ──
  sardine: { cat: 'new', at: (g) => [KG(g).net] },
  pen: { cat: 'new', at: (g) => [KG(g).pens && KG(g).pens[0]] },
  promo2: { cat: 'promo', at: (g) => list(crew(g, 'worker3', 'packhand'), H(g).pallet), text: () => [`반장 품 ${x(ECON.core.promo.carryMul)}`, `깔판 ${ECON.core.pallet.cap}칸`] },
  omakase: { cat: 'new', at: (g) => [KG(g).bar] },
  dogsled: { cat: 'cap', at: (g) => [g.player.sled], text: () => [`썰매 ${ECON.carryBag3} → ${ECON.kingdom.carryBag4}개`, `달리기 ${x(ECON.kingdom.dogSpeed)}`], h: 1.6 },
  royalport: { cat: 'tier', at: (g) => supplyMarks(g, 'royalport'), text: () => [`상자 값 ${x(ECON.kingdom.supply.port)}`, '돈은 저절로'], h: 2.8 },
  cutter: { cat: 'help', at: (g) => [KG(g).bar && KG(g).bar.cutter], text: () => '장인이 대신 해체해요' },
  pen2: { cat: 'new', at: (g) => [KG(g).pens && KG(g).pens[1]] },
  royal: { cat: 'new', at: (g) => [KG(g).bar] },
  boat: { cat: 'help', at: (g) => [KG(g).boat], text: () => '그물이 혼자 돌아요', h: 2.4 },
  goldnet: { cat: 'speed', at: (g) => g.nets, text: () => [`그물 ${ECON.netCatch} → ${ECON.kingdom.goldnet.catch}마리`, `황금 ${x(ECON.kingdom.goldnet.goldMult)}`], h: 2.6 },
  royalsushi: { cat: 'tier', at: (g) => supplyMarks(g, 'royalsushi'), text: () => [`초밥 값 ${x(ECON.kingdom.supply.sushi)}`, '돈은 저절로'], h: 1.2 },
  palace: { cat: 'new', at: (g) => [KG(g).palace], text: () => '귀족이 더 자주 와요', h: 3.4, r: 2.4 },
  plasma: { cat: 'speed', at: (g) => g.lines.map((l) => l && l.laser), text: () => `썰기 ${x(ECON.kingdom.laserMult)} 빠르게`, h: 3.0, breath: lasers },
  royalstand: { cat: 'tier', at: (g) => supplyMarks(g, 'royalstand'), text: () => [`판매대 값 ${x(ECON.kingdom.supply.stand)}`, '돈은 저절로'], h: 0.9 },
  feeder: { cat: 'help', at: (g) => [KG(g).feeder], text: () => `정어리 ${ECON.kingdom.feeder.carry}마리씩` },
  goldpen: { cat: 'speed', at: (g) => (KG(g).pens || []).map((p) => p && p.model), text: () => [`자라기 ${x(ECON.kingdom.goldpen.growMult)}`, `황금 ${pct(ECON.kingdom.goldpen.goldChance)}`], h: 2.2, breath: (g) => (KG(g).pens || []).map((p) => p && p.model) },
  royaldiner: { cat: 'tier', at: (g) => supplyMarks(g, 'royaldiner'), text: () => [`구이·덮밥 ${x(ECON.kingdom.supply.diner)}`, '돈은 저절로'], h: 1.0 },
  // ── 4~6단계: 공용 표에 둔 해금(나머지는 모듈 showoff(id)가 준다: modShow) ──
  // 5단계 고래 감개(whale.js가 짓는다): 밧줄이 덜 들고 더 세게 당기며, 고래고기가 rope배
  whalewinch: {
    cat: 'speed',
    at: (g) => [(g.whale && g.whale.winch) || { x: ECON.whale.winch[0], z: ECON.whale.winch[1] }],
    text: () => [`밧줄 ${ECON.whale.hooks} → ${ECON.whale.hooksWinch}개 · 당기기 ${x(ECON.whale.tug.winchMult)}`, `고래고기 ${x(ECON.nation.whaleMeat.rope)}`],
    h: 2.0,
  },
};

function supplyMarks(g, id) {
  return (g.supplyMarks && g.supplyMarks[id]) || [];
}

// 물건 → 월드 자리(바닥 기준). 없으면 null
function posOf(o, out) {
  if (!o) return null;
  if (o.isObject3D) {
    o.updateWorldMatrix(true, false);
    return o.getWorldPosition(out);
  }
  if (o.root && o.root.isObject3D) return posOf(o.root, out);
  if (o.md && o.md.root && o.md.root.isObject3D) return posOf(o.md.root, out);
  if (o.md && o.md.isObject3D) return posOf(o.md, out);
  if (o.model && o.model.isObject3D) return posOf(o.model, out);
  if (o.mesh && o.mesh.isObject3D) return posOf(o.mesh, out);
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) return out.set(o.x, Number.isFinite(o.y) ? o.y : DECK_Y, o.z);
  return null;
}
export class Showoff {
  constructor(game) {
    this.game = game;
    // 검사가 읽는다: 지난 연출 몇 개({ id, cat, n: 좋아진 물건 수, at: [x, z] 글 자리, text })
    this.log = [];
    this.last = null;
    // 해금을 다 세운 뒤(game.applyUnlock 끝의 emit). 불러온 판(animate false)은 아무것도 하지 않는다: 모양은 짓는 쪽이 판에서 셈한다
    game.on('unlock', (id, animate) => {
      if (animate) quiet(() => this.play(id));
    });
  }

  // 해금 id의 산 순간 연출
  play(id) {
    const g = this.game;
    const def = UNLOCKS.find((d) => d.id === id);
    // 단계 끝(축제·박람회·대관식…)은 celebrate가 크게 맡는다. 단계의 문은 화면이 새 터를 비춘다
    if (!def || g.isFinale(id)) return;
    const S = SHOW[id] || modShow(g, id) || { cat: 'new' };
    const cat = CAT[S.cat] || CAT.new;
    let raw = [];
    try {
      raw = (S.at ? S.at(g) : []) || [];
    } catch {
      raw = [];
    }
    const pts = [];
    const objs = [];
    for (const o of raw) {
      const p = posOf(o, new THREE.Vector3());
      if (!p) continue;
      pts.push(p);
      objs.push(o);
    }
    // 좋아진 물건을 못 찾으면 패드 자리(새 설비는 거기서 튀어나온다)
    if (!pts.length && def.pad) pts.push(new THREE.Vector3(def.pad[0], DECK_Y, def.pad[1]));
    const calm = !!g.reduceMotion;
    const r = S.r || cat.r;
    pts.slice(0, 8).forEach((p, i) => {
      g.ripples.spawn(p.x, p.z, r, calm ? 1.2 : 0.9, DECK_Y + 0.045, cat.ring, !calm);
      if (!calm && i < 6) this.flavour(S.cat, cat, p, objs[i]);
    });
    if (!calm && S.breath) for (const o of (S.breath(g) || []).slice(0, 8)) this.breathe(o);
    const text = S.text ? S.text(g) : null;
    const at = text ? this.say(pts, text, cat.cls, S.h || 2.4) : null;
    this.note({ id, cat: S.cat, n: objs.length, pts: pts.slice(0, 8).map((p) => [Math.round(p.x * 1000) / 1000, Math.round(p.z * 1000) / 1000]), at, text: text ? [].concat(text).join(' · ') : '' });
  }

  // 갈래 맛(그 물건 자리 p, 물건 o)
  flavour(kind, cat, p, o) {
    const g = this.game;
    const P = g.particles;
    if (!cat.sparks) return;
    if (kind === 'speed') {
      // 띠 색 불꽃이 옆으로 휙: 낮게 넓게 퍼지고 금방 사라진다. 레이저는 구슬 고리가 잠깐 더 빨리 돈다
      P.emit(_q.set(p.x, p.y + 1.4, p.z), { count: 10, colors: cat.sparks, speed: 4.2, up: 0.6, size: 0.07, life: 0.45, gravity: 0, drag: 3.5, flat: true });
      if (o && o.st && o.st.ring) o.spinUp = 1;
    } else if (kind === 'cap') {
      // 담는 양: 물건 조각이 위에서 새 칸으로 떨어진다
      P.emit(_q.set(p.x, p.y + 1.8, p.z), { count: 10, colors: cat.sparks, speed: 0.5, up: -1.2, size: 0.11, life: 0.75, gravity: -12, drag: 0.4, floor: p.y + 0.3 });
    } else if (kind === 'value' || kind === 'lv') {
      // 값: 금빛 반짝임이 물건에서 위로
      P.emit(_q.set(p.x, p.y + 0.9, p.z), { count: 10, colors: cat.sparks, speed: 0.9, up: 2.6, size: 0.06, life: 0.8, gravity: -2, drag: 1.2 });
    } else if (kind === 'help' || kind === 'promo') {
      // 일손·승진: 일꾼이 손을 들어 '준비됐어요'(아바타 환호), 발밑과 머리 둘레에 반짝임
      const a = o && (o.avatar || (o.cheer ? o : null));
      if (a && a.cheer) a.cheer(kind === 'promo' ? 1.0 : 0.8);
      P.emit(_q.set(p.x, p.y + (kind === 'promo' ? 1.5 : 0.3), p.z), { count: 8, colors: cat.sparks, speed: 1.2, up: 1.6, size: 0.06, life: 0.6, gravity: -3, drag: 1.5 });
    } else if (kind === 'tier') {
      // 등급: 표식이 찍힌 자리에 먼지 고리
      P.emit(_q.set(p.x, DECK_Y + 0.1, p.z), { count: 8, colors: ['#f3efe6', '#ffffff', cat.sparks[0]], speed: 2.0, up: 0.5, size: 0.07, life: 0.5, gravity: -4, drag: 2.5, flat: true, floor: DECK_Y + 0.02 });
    }
  }

  // 제자리 업그레이드: 그 물체가 0.5초 동안 한 번 7% 부풀었다 돌아온다(튀어나오는 중인 물체·이미 부푸는 물체는 건너뛴다)
  breathe(obj) {
    if (!obj || obj.userData._breath || obj.userData._flight) return;
    const s0 = obj.scale.clone();
    if (s0.x < 0.5) return;
    obj.userData._breath = true;
    this.game.tweens.animate(
      0.5,
      (k) => {
        const f = 1 + Math.sin(k * Math.PI) * 0.07;
        obj.scale.set(s0.x * f, s0.y * f, s0.z * f);
      },
      {
        onDone: () => {
          obj.scale.copy(s0);
          obj.userData._breath = false;
        },
      },
    );
  }

  // 글: 화면 안에 든 물건 가운데 플레이어에게 가장 가까운 것 위에. 다 화면 밖이면 플레이어 머리 위에(알림이 이미 이름을 말한다)
  say(pts, text, cls, h) {
    const g = this.game;
    const pl = g.player;
    let best = null;
    let bd = Infinity;
    for (const p of pts) {
      if (!g.onScreen(p.x, p.z, 24)) continue;
      const d = Math.hypot(p.x - pl.x, p.z - pl.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) _p.set(best.x, best.y + h, best.z);
    else _p.set(pl.x, DECK_Y + 2.4, pl.z);
    const [a, b] = [].concat(text);
    g.ui.floatText(_p, b ? `${esc(a)}<small>${esc(b)}</small>` : esc(a), `up ${cls}`);
    return [Math.round(_p.x * 100) / 100, Math.round(_p.z * 100) / 100];
  }

  note(e) {
    this.last = e;
    this.log.push(e);
    if (this.log.length > 24) this.log.shift();
  }

  // ── 강화 패드(mastery.js levelUp): 좋아진 설비(별 줄 자리)에서. 글은 한 개 값의 변화와 모양 문턱(Lv.1 색 · Lv.3 금테 · Lv.5 금박) ──
  level(track, lv, before, after) {
    quiet(() => {
      const g = this.game;
      const [cx, ch, cz] = track.crest;
      const calm = !!g.reduceMotion;
      g.ripples.spawn(cx, cz, CAT.lv.r, calm ? 1.2 : 0.9, DECK_Y + 0.045, CAT.lv.ring, !calm);
      // 4~6단계 줄은 모듈이 제 문턱 말(levelLook(track, lv))을 줄 수 있다(모둠: Lv.2 파 참치 곁들임 등)
      const mod = trackMod(g, track);
      const look = (mod && mod.levelLook ? mod.levelLook(track.id, lv) : null) || LV_LOOK[lv] || '';
      const line = `${track.dish} $${before.toLocaleString('en-US')} → $${after.toLocaleString('en-US')}`;
      const at = this.say([new THREE.Vector3(cx, DECK_Y, cz)], look ? [line, look] : line, CAT.lv.cls, ch + 0.7);
      this.note({ id: `mastery-${track.id}`, cat: 'lv', n: 1, pts: [[cx, cz]], at, text: look ? `${line} · ${look}` : line });
    });
  }

  // 지금 모양의 작은 지문(검사가 불러오기 전후를 견준다): 띠 단계, 요리 모양, 썰매, 왕실 표식, 승진 옷, 별 줄
  looks() {
    const g = this.game;
    const dish = {};
    for (const k of ['gui', 'jeon', 'sushi', 'otoro', 'skewer']) {
      const s = dishStyle(k);
      dish[k] = ['up', 'sauce', 'rim', 'leaf'].filter((f) => s[f]).join('+') || '-';
    }
    const sled = g.player.sled;
    const promo = [];
    for (const [label, h] of g.crew) if (h && h.promo) promo.push(`${label}:${h.promo.crew}`);
    const crests = {};
    if (g.mastery) for (const [id, c] of Object.entries(g.mastery.crests)) crests[id] = c.stars.filter((m) => m.visible).length;
    return {
      bands: g.upgradeLook ? g.upgradeLook.bandLook().map((b) => `${b.kind}${b.tier}`).sort().join(',') : '',
      dish,
      sled: sled ? `${g.player.carry.capacity}${sled.userData.dogTrim ? '+trim' : ''}` : '-',
      royal: Object.keys(g.supplyMarks || {}).sort().join(','),
      promo: promo.sort().join(','),
      crests,
      mod: modLooks(g),
    };
  }
}

// 강화 단계마다 모양 문턱(art/dishes.js: Lv.1 그 요리의 특별 색, Lv.3 금테, Lv.5 금박)
const LV_LOOK = { 1: '모양이 바뀌었어요', 3: '금테를 둘렀어요', 5: '금박을 얹었어요' };
// 강화 줄의 단계 모듈(4~6단계 줄: when 해금을 맡는 모듈) | null
function trackMod(g, track) {
  try {
    return g.modFor && track.when && track.when.length ? g.modFor(track.when[0]) : null;
  } catch {
    return null;
  }
}

// 4~6단계 모듈이 제 해금의 연출 칸을 줄 수 있다(mod.showoff(id) → SHOW 한 칸 꼴)
function modShow(g, id) {
  const m = g.modFor ? g.modFor(id) : null;
  if (!m || !m.showoff) return null;
  try {
    return m.showoff(id) || null;
  } catch {
    return null;
  }
}
// 4~6단계 모양(검사가 불러오기 전후를 견준다): 모듈이 looks()로 제 모양의 작은 지문 글을 준다(없으면 표식 marks의 이름)
function modLooks(g) {
  const out = {};
  for (const [k, m] of Object.entries(g.mods || {})) {
    let v = null;
    try {
      v = m.looks ? m.looks() : Object.keys(m.marks || {}).sort().join('+');
    } catch {
      v = null;
    }
    if (v) out[k] = v;
  }
  return out;
}

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
