// 4단계 「참치 파티」 모듈(stages.js 등록 열쇠 'party').
// 참치 왕(플레이어)이 섬에서 돌아와 캠프에서 즉위 파티를 연다.
//   문(partygate)   캠프 동쪽 울타리(PARTY.cut)를 걷고, 판매대 A·B와 식당 창구 D가 동쪽으로 미끄러져 줄 가판(PARTY.line)이 된다.
//                   그 사이에 파티 마당(PARTY.yard)과 왕의 길이 열린다. 왕의 길은 다리 얼음길에서 ㄷ 입구까지 이어진다.
//                   김밥 말이대와 섬 임금님 귀빈석을 놓고, 첫 손님 물결(ECON_PARTY.hello)이 김밥을 바란다. 일꾼 품은 ECON_PARTY.helpers에 맞춰 늘린다.
//   ㄷ자 가판(ucounter) 두 끝이 접혀 ㄷ(fold): 북 팔 = 옛 A(김밥만), 동쪽 막대 = 모둠 창(접시대와 함께) · 빈 카운터(6단계 연회 차림대) · 옛 B(5단계 문까지 쉬는 창),
//                   남 팔 = 옛 D(구이, 모둠 접시대부터 둘째 모둠 창). 손님은 바깥 세 면에 선다.
//   사슬            스테이크 → 김밥 말이대(ECON_PARTY.roller) → 북 팔. 구이(그릴) + 초밥(초밥 레일) → 모둠 접시대 → 모둠 창 둘 → 파티 손님.
//   수급            참치 어선(1번 로봇팔이 배 창고에서 바로 집는다) · 3번 줄 큰 그물(초밥 레일과 함께). 문부터 더미 상한은 ECON_PARTY.heapCap.
//   정리            문부터 꼬치·덮밥·미식가·주문 썰매·관광 썰매가 쉰다(1~3단계 손님 길은 김밥·모둠으로). 남은 꼬치는 1번 더미 스테이크로,
//                   덮밥은 바탕값으로 돈다발에 판다(retireOld: 새 돈을 만들지 않는다).
//   사건            파티 타임(src/stagekit.js EventDirector)은 ECON_PARTY.partyTime.warn초 예고 뒤 시작한다. 모둠 창 손님은 ECON_PARTY.partyTime.wants만큼 모둠을 바란다.
//                   dur초까지 세 면에 손님이 몰린다. 다 채우면 받은 값에 payMult를 곱하고 tip을 더해 덤을 모둠 창 돈다발로 보낸다.
//   끝              왕의 파티 패드에 낸 돈에 따라 등롱 줄·왕관 깃발·꽃가루 아치가 선다. 열면 손님이 고깔을 던지고 참치 왕에 파티 리본이 달린다.
// 같은 씨앗의 1~3단계 판이 그대로이게 그림만 짓는 물체는 모두 quiet 안에서 짓는다(난수 차례). 모듈은 문을 산 뒤에만 선다.
import * as THREE from 'three';
import { registerStage, StageModule, stageIds, stageByKey, DOOR_TEACH } from './stages.js';
import { EventDirector, EVENT_NAME } from './stagekit.js';
import { registerKindArt } from './pools.js';
import { DECK_Y, ECON, TABLES, KITCHEN, MARKET, ZONES, CAMERA, FEST, zoneCenter, inZone, finiteNum, asList } from './config.js';
import { PARTY, ECON_PARTY, PARTY_NEEDS, TEXT_PARTY, UNLOCKS_PARTY } from './config/stage4.js';
import { Stack, layouts } from './stack.js';
import { Lane } from './lane.js';
import { Shop } from './shop.js';
import { Helper, roomOf } from './helpers.js';
import { CashPile } from './cash.js';
import { STEAK_H } from './art/items.js';
import { makeBench } from './art/props.js';
import { makeFootButton, pressFootButton } from './art/machines.js';
import { SurvivorBatch, Survivor, look, HEAD_TOP } from './art/survivor.js';
import { makeTuna } from './art/tunaProxy.js';
import { addRoad } from './art/decor.js';
import { makeRoyalCrown } from './art/royal.js';
import { NetWinch, FishTub } from './net.js';
import { ease, quiet } from './fx.js';
import { ICON } from './ui.js';
import { registerIcon, DECAL } from './textures.js';
import { clock } from './tide.js';
import { withSubj } from './josa.js';
import * as ART from './art/party.js';

const P = PARTY;
const E = ECON_PARTY;
const W = E.partyTime;
// 파티 시계를 붙잡는 큰 사건의 이름(game.eventLive 열쇠 → 말): '대왕 고래가 끝나면 파티'
const EVENT_NAMES = { ...EVENT_NAME, fest: '시식회' };
// 문 다음의 4단계 설비(첫 안내: 하나라도 샀으면 첫 1분 안내가 패드 안내를 막지 않는다)
const UNLOCKS_LATER = UNLOCKS_PARTY.map((u) => u.id).filter((id) => id !== 'partygate');
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
// 물건 이름(ㄷ자 가판 안내 말)과 빈 창 띠에 그리는 그림 이름
const KIND_NAME = { steak: '스테이크', gui: '구이', jeon: '덮밥', skewer: '꼬치', sushi: '초밥', kimbap: '김밥', moduum: '모둠', otoro: '대뱃살', crate: '상자', sardine: '정어리', canbox: '참치캔', whalemeat: '고래고기', whalesteak: '고래 스테이크', roast: '통구이' };
const ICON_NAME = { kimbap: 'kimbap', moduum: 'moduum', sushi: 'sushi', skewer: 'skewer', steak: 'skewer', gui: 'gui', jeon: 'pot', whalesteak: 'whalesteak' };
const kindName = (k) => KIND_NAME[k] || k;
// 받침 글자가 있으면 '을', 없으면 '를'
const objJosa = (w) => {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '을' : '를';
};
// 5·6단계 모듈의 봇 집기 이름(nation.js nfleet·nsteak·nmeat, festival.js course·vip): 그 짐은 그 모듈이 나른다
const FOREIGN_INTENTS = new Set(['nfleet', 'nsteak', 'nmeat', 'course', 'vip']);

// 패드 아이콘·말풍선 그림·물건 그림(불러올 때 한 번, 난수·물체 없음: 물건 층은 처음 꺼낼 때 quiet 안에서 짓는다)
for (const [k, draw] of Object.entries(ART.PARTY_ICONS)) registerIcon(k, draw);
ICON.kimbap = ART.PARTY_SVG.kimbap;
ICON.moduum = ART.PARTY_SVG.moduum;
registerKindArt('kimbap', () => ART.partyItemAssets().kimbap);
registerKindArt('moduum', () => ART.partyItemAssets().moduum);

// 이 단계의 사람 묶음(사람 묶음은 처음 지을 때 용량이 정해져 있다: 4단계 몫은 따로 짓고 game.people이 같이 돌린다)
function batch(game, key, variant, cap, opts) {
  const B = game.people.batches;
  if (!B[key]) B[key] = new SurvivorBatch(game.scene, variant, cap, opts);
  return B[key];
}
// 파티 손님 옷(밝은 파카·고깔모자는 따로 얹는다)
const GUEST_COATS = ['#ff7aa2', '#ffc94a', '#5fc8ff', '#7ddc8a', '#c58ae6', '#ff9a5a'];
const GUEST_HATS = ['#ffffff', '#fff1c2', '#ffe0ef'];

// 소리
function fanfare(g) {
  const A = g.audio;
  if (!A.ok || !A.ok('partyFan', 200)) return;
  [523, 659, 784, 1047].forEach((f, i) => A.tone({ freq: f, type: 'triangle', dur: 0.18, gain: 0.18, delay: i * 0.09 }));
}
function rumble(g) {
  const A = g.audio;
  if (!A.ok || !A.ok('partyRumble', 200)) return;
  A.noise({ dur: 0.6, gain: 0.25, freq: 220, to: 60, q: 0.7, type: 'lowpass' });
}

// 바닥 칸 그림 찾기(game.zoneDecal로 깐 그림은 들고 있지 않아 장면에서 찾는다: 칸 가운데·크기가 같은 판)
function findDecal(g, zone) {
  const [cx, cz] = zoneCenter(zone);
  const w = zone.x1 - zone.x0;
  const d = zone.z1 - zone.z0;
  for (const o of g.scene.children) {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'PlaneGeometry') continue;
    const pr = o.geometry.parameters;
    if (Math.abs(o.position.x - cx) < 1e-4 && Math.abs(o.position.z - cz) < 1e-4 && Math.abs(pr.width - w) < 1e-4 && Math.abs(pr.height - d) < 1e-4) return o;
  }
  return null;
}
// 장애물 칸 찾기(같은 값의 칸)
function findObstacle(g, r) {
  return g.obstacles.find((o) => o.x0 !== undefined && Math.abs(o.x0 - r.x0) < 1e-6 && Math.abs(o.x1 - r.x1) < 1e-6 && Math.abs(o.z0 - r.z0) < 1e-6 && Math.abs(o.z1 - r.z1) < 1e-6) || null;
}
const setZone = (z, r) => {
  z.x0 = r.x0;
  z.x1 = r.x1;
  z.z0 = r.z0;
  z.z1 = r.z1;
};
const setXZ = (a, b) => {
  a[0] = b[0];
  a[1] = b[1];
};
// 가판 하나의 막는 칸(벤치 길이 len, axis 'z' 동쪽 막대 / 'x' 팔)
const benchBox = (pos, len, axis) => (axis === 'z' ? { x0: pos[0] - 0.62, x1: pos[0] + 0.62, z0: pos[1] - len / 2 - 0.15, z1: pos[1] + len / 2 + 0.15 } : { x0: pos[0] - len / 2 - 0.15, x1: pos[0] + len / 2 + 0.15, z0: pos[1] - 0.62, z1: pos[1] + 0.62 });

// ───────────── 누르는 설비(김밥 말이대 · 모둠 접시대) ─────────────
// 넣는 칸(sink: 재료) → 발판에 서 있으면(장인이면 저절로) time초에 하나 → 꺼내는 칸(source) → slide초마다 창 진열대로 미끄러진다.
// 손 주문(손님 배·시식회)이 그 요리를 바라면 그만큼은 꺼내는 칸에 남긴다. 조이스틱이 doze초 안 움직이면 발판이 멈춘다('졸고 있어요').
// 넣는 칸에는 재료 깃발, 꺼내는 칸에는 요리 깃발이 선다(game.foodFlags)
class Press {
  constructor(game, party, cfg, spec, animate) {
    const g = game;
    this.game = g;
    this.party = party;
    this.cfg = cfg;
    this.spec = spec;
    this.kind = spec.kind;
    this.master = false;
    this.state = 'idle';
    this.t = 0;
    this.slideT = 0;
    this.made = 0;
    this.gold = false;
    this.doze = false;
    this.hand = false;
    const B = cfg.body;
    const md = spec.kind === 'kimbap' ? ART.makeRoller(B.w, B.d) : ART.makePlateTable(B.w, B.d);
    this.md = md;
    md.root.position.set(B.pos[0], DECK_Y, B.pos[1]);
    g.scene.add(md.root);
    g.obstacles.push({ x0: B.pos[0] - B.w / 2 - 0.05, x1: B.pos[0] + B.w / 2 + 0.05, z0: B.pos[1] - B.d / 2 - 0.05, z1: B.pos[1] + B.d / 2 + 0.05 });
    // 넣는 칸 진열(몸통 윗면 둘레): 재료마다 더미
    this.ins = {};
    const inAt = zoneCenter(cfg.in);
    spec.ins.forEach(([k, cap], i) => {
      const grp = new THREE.Group();
      grp.position.set(inAt[0] + (i - (spec.ins.length - 1) / 2) * 0.5, DECK_Y + 0.05, inAt[1]);
      g.scene.add(grp);
      this.ins[k] = new Stack(g, grp, layouts.grid(2, 2, 0.42, 0.36, STEAK_H, 0.15, CAMERA.yaw), cap);
    });
    const outAt = zoneCenter(cfg.out);
    const og = new THREE.Group();
    og.position.set(outAt[0], DECK_Y + 0.05, outAt[1]);
    g.scene.add(og);
    this.out = new Stack(g, og, layouts.grid(2, 2, 0.48, 0.4, STEAK_H, 0.15, CAMERA.yaw), spec.outCap);
    this.inDecal = g.zoneDecal(cfg.in, DECAL.in, animate);
    this.outDecal = g.zoneDecal(cfg.out, DECAL.out || DECAL.in, animate);
    this.btn = makeFootButton();
    this.btn.position.set(cfg.spot.x, DECK_Y, cfg.spot.z);
    g.scene.add(this.btn);
    this.sink = {
      kind: spec.kind,
      zone: cfg.in,
      stand: cfg.inStand,
      refuse: spec.refuse,
      accepts: (k) => !!this.ins[k],
      canAccept: (k) => !!this.ins[k] && !this.ins[k].full,
      push: (m) => this.ins[m.userData.kind].add(m, { dur: 0.3, arc: 0.8 }),
      flag: spec.ins.map(([k]) => k),
    };
    g.sinks.push(this.sink);
    // 꺼내는 칸에서는 내려놓을 곳(창 빈자리 + 손 주문 몫 + 연회 차림대)만큼만 집는다. 그새 창이 차서 더 들게 됐으면 꺼내는 칸에 되돌린다(back).
    // 두 조건이 겹치지 않아 집고 되돌리기를 되풀이하지 않는다(덮밥 솥 선반과 같은 규칙).
    // 6단계 임금님 자리 발판(시식회)이 모둠 꺼내는 칸과 겹친다: 그 발판에 선 동안에는 집지 않는다(시식회 접시는 연회 차림대에서)
    const carried = () => g.player.carry.countOf(spec.kind);
    const vip = () => spec.kind === 'moduum' && party.onVipPad();
    const returning = (k) => k === spec.kind && carried() > party.dropRoom(spec.kind) && !vip();
    this.source = {
      kind: spec.kind,
      zone: cfg.out,
      stack: this.out,
      stand: cfg.outStand,
      canTake: () => carried() < party.dropRoom(spec.kind) && !vip(),
      hold: () => (vip() ? null : carried() > 0 ? '놓을 곳만큼 들었어요' : `${kindName(spec.kind)} 창이 가득 찼어요`),
      flag: spec.kind,
      flagGold: () => !!this.out.count && !!this.out.items[this.out.count - 1].userData.gold,
    };
    g.sources.push(this.source);
    this.back = {
      kind: spec.kind,
      zone: cfg.out,
      stand: cfg.outStand,
      accepts: returning,
      canAccept: (k) => returning(k) && this.out.count + (this.state === 'press' ? spec.per : 0) < this.out.capacity + g.player.carry.capacity,
      push: (m) => this.out.add(m, { dur: 0.3, arc: 0.7 }),
    };
    g.sinks.push(this.back);
    if (animate) {
      g.popIn(md.root, 0.6);
      g.popIn(this.btn, 0.5);
    }
  }

  // 플레이어가 발판에서 움직이는 동안에는 장인이 있어도 손 빠르기(selfTime)로 누른다.
  // 장인은 플레이어가 발판을 비우거나 졸고 있을 때 장인 빠르기(masterTime)로 누른다.
  time() {
    const S = this.spec.econ;
    return this.master && !this.hand ? S.masterTime : S.selfTime;
  }

  // 재료가 다 있나
  ready() {
    for (const [k, n] of this.spec.need) if (this.ins[k].count < n) return false;
    return true;
  }

  get onSpot() {
    const p = this.game.player;
    return inZone(this.cfg.spot, p.x, p.z);
  }

  // 장인: 발판 곁에 장인이 서서 대신 누른다
  hireMaster(animate) {
    if (this.master) return;
    this.master = true;
    const g = this.game;
    const a = new Survivor(batch(g, 'partyStaff', 'cook', 8), look({ coat: this.kind === 'kimbap' ? '#3f8f5a' : '#8b3fbf', hat: '#fbfaf6', pants: '#3a4668' }));
    a.root.position.set(this.cfg.spot.x, DECK_Y, this.cfg.spot.z + 0.15);
    a.root.rotation.y = Math.PI;
    g.scene.add(a.root);
    this.chef = a;
    if (animate) g.popIn(a.root, 0.5);
  }

  update(dt, t) {
    const g = this.game;
    const on = this.onSpot;
    // 졸고 있어요: 장인 전, 발판에 서서 조이스틱을 doze초 안 움직였다(봇은 빼고)
    const sleepy = g.idleT > this.spec.econ.doze && !(g.autopilot && g.autopilot.enabled) && !(this.kind === 'moduum' && this.party.partyTime && this.party.partyTime.hands);
    this.doze = !this.master && on && sleepy;
    this.hand = on && !sleepy;
    const run = this.master || (on && !this.doze);
    pressFootButton(this.btn, on && !this.doze, dt, t);
    if (this.doze) g.ui.bubble(`doze-${this.kind}`, _p.set(g.player.x, DECK_Y + 2.2, g.player.z), '졸고 있어요 · 움직여요', 'warn');
    if (this.state === 'idle') {
      if (run && this.ready() && this.out.space() >= this.spec.per) {
        this.state = 'press';
        this.t = 0;
        this.gold = false;
        for (const [k, n] of this.spec.need) {
          for (let i = 0; i < n; i++) {
            const m = this.ins[k].take();
            if (m.userData.gold) this.gold = true;
            const at = this.md.root.position;
            g.tweens.fly(m, _p.set(at.x, DECK_Y + 0.95, at.z), { dur: 0.22, arc: 0.4, scaleTo: 0.4, onDone: (o) => g.pools.release(o) });
          }
        }
      }
    } else if (this.state === 'press') {
      // 누르는 동안 발판을 떠나면 멈춰 기다린다(장인은 늘 돈다)
      if (run) this.t += dt;
      if (this.md.pin) this.md.pin.position.x = Math.sin(this.t * 14) * 0.25;
      if (this.t >= this.time()) this.pop(!this.master);
    }
    // 꺼내는 칸 → 창 진열대(손 주문 몫 handKeep은 남긴다)
    this.slideT -= dt;
    if (this.slideT <= 0 && this.out.count > 0) {
      this.slideT = this.spec.econ.slide;
      const keep = this.party.handKeep(this.kind);
      const dst = this.party.windowStack(this.kind);
      if (dst && !dst.full && this.out.count > keep && this.party.slidesTo(this, dst)) {
        const m = this.out.take();
        dst.add(m, { dur: 0.35, arc: 0.7 });
      }
    }
  }

  // 하나 다 만들었다: 꺼내는 칸에 per개(황금 재료가 섞이면 황금)
  pop(byHand) {
    const g = this.game;
    this.state = 'idle';
    const at = this.md.root.position;
    for (let i = 0; i < this.spec.per; i++) {
      const m = g.pools.take(this.kind, this.gold);
      m.position.set(at.x, DECK_Y + 1.0, at.z);
      g.scene.add(m);
      this.out.add(m, { dur: 0.3, arc: 0.6, delay: i * 0.05 });
    }
    this.made += this.spec.per;
    if (this.kind === 'moduum' && this.party.partyTime) this.party.partyTime.made(this.spec.per);
    g.stats[`${this.kind}Made`] = (g.stats[`${this.kind}Made`] || 0) + this.spec.per;
    g.audio.pop(at.x, at.z);
    if (byHand) this.party.pressBuzz();
    g.particles.emit(_p.set(at.x, DECK_Y + 1.1, at.z), { count: 6, colors: ['#ffffff', '#ffd261', '#ff8a5a'], speed: 1.2, up: 1.6, size: 0.05, life: 0.4 });
  }

  serialize() {
    const ins = {};
    for (const k of Object.keys(this.ins)) ins[k] = this.ins[k].goldFlags();
    // 누르던 것은 재료로 되돌린다(값 없음)
    if (this.state === 'press') for (const [k, n] of this.spec.need) for (let i = 0; i < n; i++) ins[k].push(this.gold && i === 0 ? 1 : 0);
    return { ins, out: this.out.goldFlags(), made: this.made };
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const ins = d.ins && typeof d.ins === 'object' ? d.ins : {};
    for (const [k] of this.spec.ins) this.ins[k].refill(asList(ins[k]).slice(0, this.ins[k].capacity + 4), k, 4);
    // 되돌린 짐과 옛 저장에 상한 없이 쌓인 짐도 같은 선반에 그대로 둔다.
    const out = asList(d.out).slice(0, this.out.capacity + 64);
    this.out.refill(out, this.kind, Math.max(0, out.length - this.out.capacity));
    const m = Math.floor(finiteNum(d.made));
    if (m > 0) this.made = Math.min(1e7, m);
  }
}

// 3번 줄 큰 그물: 얼음 통을 작게(tubScale) 지어 시장 북쪽 해안 길(바다 턱 ↔ 레이저 기둥)을 1.4 m 넘게 연다(config/stage4.js PARTY.net)
class BigNet extends NetWinch {
  makeTub(cfg, animate) {
    const g = this.game;
    const tub = new FishTub(g, cfg.tub, animate);
    const k = cfg.tubScale || 1;
    if (k !== 1) {
      tub.root.scale.setScalar(k);
      // FishTub이 방금 넣은 몸통 칸을 줄인 크기로(가운데 그대로)
      const o = g.obstacles[g.obstacles.length - 1];
      const hx = ((o.x1 - o.x0) / 2 - 0.05) * k + 0.05;
      const hz = ((o.z1 - o.z0) / 2 - 0.05) * k + 0.05;
      o.x0 = cfg.tub[0] - hx;
      o.x1 = cfg.tub[0] + hx;
      o.z0 = cfg.tub[1] - hz;
      o.z1 = cfg.tub[1] + hz;
    }
    return tub;
  }
}

// ───────────── 파티 타임(사건 감독 'partyTime', src/stagekit.js EventDirector의 시간표·pity·짧은 배너) ─────────────
// off → warn(예고 배너) → live(모둠 창에 파티 손님이 몰리고 모둠 need판을 바란다) → leave → off.
// 다 채우면 그 파도에 세 면에서 받은 값(value) × payMult + tip을 바탕이 셈하고, 이미 받은 값을 뺀 나머지(덤)를 모둠 창 돈다발로 쏟는다.
// 못 채우면 받은 만큼 제값이다. 플레이어가 최근 움직였을 때 시작한다.
class PartyTime extends EventDirector {
  constructor(game, mod) {
    super(game, mod, { name: 'partyTime', key: 'party', cfg: W, stat: 'parties', missStat: 'partiesMissed', finale: 'kingparty' });
    this.rev = 0;
  }

  // 6단계 문에서 모둠 창이 닫혀 파티 타임은 끝없는 판에서도 돌아오지 않는다.
  get retired() {
    return super.retired || !!this.mod.eastRetired;
  }

  // 시작 배너는 예고 말(시작하는 순간에는 아직 off), 딱지·안내는 '파티 타임'
  title() {
    return this.state === 'off' ? `${W.warn}초 뒤 파티 손님!` : '파티 타임';
  }

  // 모둠 창이 둘(모둠 접시대부터 남 팔)이면 두 면을 다 말한다
  sub(need, less) {
    if (this.fresh) return `${less || this.pityLess ? '조금만 · ' : ''}모둠 ${need}판을 새로 차리면 대성공 · 발판에서 장인을 거들어요`;
    const where = this.mod.moduumWindows() > 1 ? '동쪽·남쪽 모둠 창으로' : '동쪽 모둠 창으로';
    return `${less ? '조금만 · ' : ''}모둠 ${need}판을 채우면 대성공 · ${where}`;
  }

  // 장인이 있으면 파도 동안 새로 차린 판을 센다
  start() {
    this.fresh = !!this.mod.table?.master;
    this.madeN = 0;
    super.start();
  }

  // masterWant는 수 하나 또는 wants처럼 다 채운 파티 수로 고르는 줄(끝 값 되풀이): 장인 뒤 파티도 차츰 어려워질 수 있게
  needFor() {
    this.pityLess = false;
    if (!this.mod.table?.master) return super.needFor();
    const P = W.pity;
    const MW = W.masterWant;
    const base = Array.isArray(MW) ? MW[Math.min(this.game.stats[this.stat] || 0, MW.length - 1)] : MW;
    // 모둠 창 손님이 파도 동안 살 수 있는 만큼(창마다 초당 rate명, 한 명이 customerM.want판)의 0.9를 넘지 않는다
    const cw = E.customerM.want;
    const want = Math.min(base, Math.floor(0.9 * W.dur * W.rate * this.mod.moduumWindows() * ((cw[0] + cw[1]) / 2)));
    // 바탕 start()는 wants와 견줘 '조금만'을 가린다: 장인 뒤에는 여기서 적어 둔다
    this.pityLess = !!P && this.missRun >= P.after;
    const alone = Math.ceil(W.dur / E.platter.masterTime);
    return this.pityLess ? Math.min(want, Math.max(alone + 1, want - P.less)) : want;
  }

  // 접시대가 파도 동안 차린 판(Press.pop이 알린다)
  made(n) {
    if (this.state === 'live') this.madeN += n;
  }

  // 새로 차린 판만큼(그만큼 팔렸을 때까지) 센다. 진열대 차례(먼저 놓인 것부터 팔리는지)와 상관없이 손이 더한 만큼 오른다
  got() {
    return this.fresh ? Math.min(this.gotN, this.madeN) : this.gotN;
  }

  // 플레이어 손이 필요한 파도(장인이 있어도 발판에 서야 채운다)
  get hands() {
    return this.state === 'live' && !!this.fresh;
  }

  get preparing() {
    return !this.retired && !!this.mod.table?.master && (this.live || (this.state === 'off' && this.dueIn() <= W.stockLead));
  }

  startBlock() {
    const g = this.game;
    if (g.idleT < W.moved || g.autopilot?.enabled || g.alwaysPresent) return null;
    const pressing = [this.mod.roller, this.mod.table].some((press) => press?.onSpot && g.idleT <= press.spec.econ.doze);
    return pressing ? null : 'idle';
  }

  canStart() {
    return !this.startBlock();
  }

  // 시계가 다 됐는데 못 여는 까닭(할 일 줄·왕의 파티 조건 줄이 말한다): 'idle' · { busy: 와 있는 큰 사건 열쇠 } | null.
  // 다른 큰 사건 때문에 미루는 동안은 시계가 5초에서 멈춰 있어 까닭 없이는 '파티 0:15 뒤'가 그대로 서 있는다
  waitWhy() {
    if (this.state !== 'off' || !(this.held > 0) || this.retired) return null;
    // 와 있는 큰 사건, 또는 먼저 자리를 받을 대왕 고래(stagekit waitOn)
    const live = this.game.eventLive(this.key) || this.waitOn();
    if (live) return { busy: live };
    return this.startBlock();
  }

  onWarn() {
    this.rev = 0;
    this.game.audio.horn();
  }

  onLive() {
    const g = this.game;
    this.mod.burst(true);
    g.audio.bell();
    g.cheer(1, 1.6);
  }

  // 파도 동안 손님이 낸 값(세 면)과 모둠 창에서 판 모둠
  paid(c, total, face) {
    if (this.state !== 'live') return;
    this.rev += total;
    if (this.mod.moduumFace(face)) this.gotN += c.basket.countOf('moduum');
  }

  value() {
    return this.rev;
  }

  // 덤(다 채웠을 때 바탕이 셈한 값 − 이미 받은 값)을 모둠 창 돈다발로
  payout(total, full) {
    const g = this.game;
    if (!full) return 0;
    const bonus = Math.max(0, Math.round(total - this.rev));
    this.mod.payM(bonus, true);
    g.addRevenue(bonus);
    g.stats.partyRevenue = (g.stats.partyRevenue || 0) + bonus;
    g.emit('sale', 'moduum', bonus);
    return bonus;
  }

  onLeave(full) {
    const g = this.game;
    this.mod.burst(false);
    if (full) {
      // 다른 큰 사건(왕실 행차·손님 배·시식회)처럼 끝까지 몇 번 남았나를 먼저 말한다
      const k = g.stats[this.stat] || 0;
      const need = g.needGoal(this.stat);
      const head = need > 0 && k <= need ? `왕의 파티까지 ${k}/${need}` : `모둠 ${this.got()}/${this.need}`;
      g.announce('파티 대성공!', `${head} · 받은 값 ×${W.payMult} + 팁`, 'party');
      g.audio.orderDone();
      g.cheer(1, 2.2);
      g.buzz([30, 50, 30, 50, 60]);
      this.mod.lanternFlash();
    } else {
      // 장인 뒤 파티는 새로 차린 판만 센다: 미리 쌓아 둔 모둠으로는 못 이기니 이길 길을 말한다
      const tip = this.fresh ? '예고 때 구이를 채우고 발판에서 거들어요' : '받은 값은 그대로예요';
      g.announce('다음 파티에 또 와요', `모둠 ${this.got()}/${this.need} · ${tip}`, 'party', { hold: 2000 });
    }
  }
}

// ───────────── 4단계 모듈 ─────────────
class Party extends StageModule {
  static ids = stageIds(4);

  // 문을 산 순간(animate) 또는 불러온 판(game이 quiet 안에서 부른다): 울타리·가판 밀림·마당·왕의 길·말이대·귀빈석
  build(animate) {
    const g = this.game;
    this.t = 0;
    this.phase = 'line';
    this.says = {};
    this.buzzAt = -Infinity;
    this.eastOpen = true;
    this.hello = null;
    this.waveOn = false;
    this.piles = [];
    this.rail = null;
    this.net = null;
    this.boat = null;
    // 남 팔(D)이 둘째 모둠 창인가(모둠 접시대부터), 다른 단계가 꺼내는 칸 요리를 받아 갈 곳(setOutlet)
    this.dModuum = false;
    this.outlets = {};
    // 면 간판(옛 B는 문부터, 김밥·모둠은 접히면 뜬다)
    this.signs = {};
    this.partyTime = null;
    this.table = null;
    this.M = null;
    this.deco = null;
    this.looks = { kimbap: -1, moduum: -1 };
    this.eventLine = { got: -1, need: -1, sec: -1, text: '' };
    g.pools.ensureKind('kimbap');
    g.pools.ensureKind('moduum');
    // 고깔모자 층과 파티 손님 묶음
    this.hats = ART.makeHatLayer(64);
    g.scene.add(this.hats);
    this.guests = new Set();
    this.open(animate);
    // 6단계 문을 사면(불러온 판도) 동쪽 줄 자리를 연회 상에 넘긴다.
    g.on('unlock', (id, an) => {
      if (id === 'festgate') this.retireEast(an);
      // 5단계 문(참치 나라): 쉬던 동쪽 막대 옛 B 창이 고래 스테이크 창으로 열린다(고래 수레가 whaleSink로 나른다)
      if (id === 'nationgate') this.addWhaleWindow(an);
    });
  }

  // ── 문: 울타리를 걷고 가판이 밀린다 ──
  open(animate) {
    const g = this.game;
    const C = g.camp;
    const slow = animate && !g.reduceMotion;
    // 마당 바닥과 걷는 칸
    this.floor = C.addArea('party', P.yard, animate);
    g.walkRects.push([P.yard.x0, P.yard.x1, P.yard.z0, P.yard.z1]);
    // 동쪽 울타리 토막을 걷고, 판매대와 창구가 떠난 틈은 메운다.
    C.openGap(P.cut.x - 0.1, P.cut.x + 0.1, P.cut.z0, P.cut.z1, animate);
    this.fills = P.fill.map((pts) => C.fence(pts, animate));
    // 마당 북·남 가장자리 낮은 울타리(줄 가판일 때만)
    this.lineFences = [C.fence(P.lineFence.north, animate, { low: 0.6 }), C.fence(P.lineFence.south, animate, { low: 0.6 })];
    // 왕의 길(다리 얼음길이 z 0 줄로 ㄷ 입구까지)
    this.road = ART.makeIceRoad(P.road);
    this.road.position.y = DECK_Y + 0.008;
    g.scene.add(this.road);
    if (animate) {
      this.road.material.opacity = 0;
      g.tweens.animate(1.2, (k) => (this.road.material.opacity = 0.85 * k), { delay: 0.6 });
    }
    // 마당에 서 있던 구경꾼은 동쪽 눈밭으로(구경 무리)
    this.moveCrowd();
    // 옛 A 돈 자리(왕실 금고)는 왕의 길에서 비킨다
    const A0 = g.tables[0];
    if (A0) this.movePile(A0.cash, P.cashA);
    if (g.tables[1]) this.movePile(g.tables[1].cash, P.cashB);
    // 가판 셋이 동쪽으로 미끄러진다
    this.units = {};
    if (g.tables[0]) this.units.A = this.tableUnit(0);
    if (g.tables[1]) this.units.B = this.tableUnit(1);
    if (g.kitchen) this.units.D = this.dinerUnit();
    const L = P.line;
    for (const [key, u] of Object.entries(this.units)) this.place(u, L[key], { rot: 0, ext: 0 }, slow, key === 'A' ? 0 : key === 'B' ? 0.25 : 0.5);
    this.setShops('line');
    // 가판 받는 칸은 어느 창의 물건이든 받는다(addDrop)
    for (const key of ['A', 'B', 'D']) this.addDrop(key);
    if (g.kitchen) g.kitchen.counter.refuse = null;
    // 옛 꼬치·덮밥 장사를 접고(남은 것은 스테이크로 돌리거나 바탕값으로 판다) 더미 상한을 줄인다
    const [x, z] = P.cash.overflow;
    this.overflowCash = new CashPile(g, P.cash.overflow, { x, z, r: P.cashR }, animate);
    this.piles.push(this.overflowCash);
    this.capHeaps();
    this.retireOld(!!this.game.restoring);
    // 가판이 길어지는 만큼 판매대·서빙 일꾼 품을 늘린다(ECON_PARTY.helpers). 마당 일꾼은 더 빠르고 더 많이 든다(ECON_PARTY.crew)
    this.boostCrew();
    // 썰매는 마당 북쪽 가장자리로
    if (g.orders) g.orders.setStation(P.sled.line);
    // 김밥 말이대가 선다.
    this.roller = new Press(g, this, P.roller, { kind: 'kimbap', ins: [['steak', E.roller.inCap]], need: [['steak', E.roller.per]], per: E.roller.out, outCap: E.roller.outCap, econ: E.roller, refuse: '여기는 스테이크만 받아요' }, animate);
    // 섬 임금님 귀빈석을 놓는다(그림만).
    this.vip = this.makeVip(animate);
    // 빈 창 깜빡이
    this.blinks = {};
    if (slow) {
      g.showcase = { x: P.showcase[0], z: P.showcase[1], t0: g.stats.time, t1: g.stats.time + 4.2 };
      rumble(g);
      g.after(0.4, () => fanfare(g));
    }
    // 첫 물결(ECON_PARTY.hello)은 김밥을 바라는 손님을 부른다.
    if (animate) this.sayHello('kimbap');
    g.ejectFromObstacles(g.player);
  }

  // 판매대 i(A·B)를 옮길 수 있는 꾸러미로: 모델·막는 칸·받는 칸 그림·간판·화로·길
  tableUnit(i) {
    const g = this.game;
    const tb = g.tables[i];
    const cfg = tb.cfg;
    return {
      key: i === 0 ? 'A' : 'B',
      kind: 'table',
      tb,
      shop: tb.shop,
      root: tb.model.root,
      len: 3.3,
      obstacle: findObstacle(g, { x0: cfg.pos[0] - 0.62, x1: cfg.pos[0] + 0.62, z0: cfg.pos[1] - 1.8, z1: cfg.pos[1] + 1.8 }),
      decal: findDecal(g, cfg.drop),
      zone: cfg.drop,
      stand: cfg.stand,
      pos: cfg.pos,
      sign: tb.sign,
      road: tb.road,
      ext: null,
    };
  }

  // 식당 창구 D
  dinerUnit() {
    const g = this.game;
    const K = g.kitchen;
    const D = K.counter;
    const C = KITCHEN.counter;
    return {
      key: 'D',
      kind: 'diner',
      shop: D.shop,
      counter: D,
      root: D.root,
      len: C.len,
      obstacle: findObstacle(g, { x0: C.pos[0] - 0.62, x1: C.pos[0] + 0.62, z0: C.pos[1] - C.len / 2 - 0.15, z1: C.pos[1] + C.len / 2 + 0.15 }),
      decal: D.decal || findDecal(g, C.drop),
      zone: C.drop,
      stand: C.stand,
      pos: C.pos,
      road: D.road,
      menu: K.menu,
      ext: null,
    };
  }

  // 가판 하나를 새 자리(spec)로: 막는 칸·받는 칸·서는 자리는 같은 물체의 값을 바꾼다(일꾼·봇·안내가 들고 있는 것). 그림은 미끄러지며(slow) 돈다.
  // rot: 모델이 도는 각(0: 길이가 z, π/2: 북 팔, −π/2: 남 팔), ext: 팔 늘림 벤치 길이(그 벤치는 모델 자식으로)
  place(u, spec, { rot = 0, ext = 0, extAt = 0 }, slow, delay = 0) {
    const g = this.game;
    const root = u.root;
    const from = [root.position.x, root.position.z, root.rotation.y];
    const to = [spec.pos[0], spec.pos[1], rot];
    // 막는 칸: 팔이면 늘림 벤치까지 덮는다
    const box = spec.axis === 'x' ? benchBox(spec.pos, spec.len, 'x') : benchBox(spec.pos, u.len, 'z');
    if (spec.axis === 'x') {
      box.x0 = spec.pos[0] - spec.len / 2 - 0.15;
      box.x1 = spec.pos[0] + spec.len / 2 + 0.15;
    }
    if (u.obstacle) Object.assign(u.obstacle, box);
    else {
      u.obstacle = { ...box };
      g.obstacles.push(u.obstacle);
    }
    // 받는 칸·서는 자리(같은 물체)
    if (u.decal) u.decal.removeFromParent();
    setZone(u.zone, spec.drop);
    setXZ(u.stand, spec.stand);
    if (u.kind === 'table') setXZ(u.pos, spec.pos);
    u.decal = g.zoneDecal(u.zone, DECAL.counter, false);
    if (u.kind === 'diner') {
      const C = KITCHEN.counter;
      setXZ(C.pos, spec.pos);
      setXZ(C.guiStand, spec.guiStand);
      setXZ(C.jeonStand, spec.jeonStand);
      u.counter.decal = u.decal;
    }
    // 팔 늘림 벤치(모델의 자식: 같이 돈다)
    if (ext > 0 && !u.ext) {
      const b = makeBench(ext);
      b.root.rotation.y = Math.PI / 2;
      b.root.position.z = extAt;
      root.add(b.root);
      u.ext = b;
      // 늘림 벤치 위 진열(북 팔: 초밥)
      if (slow) g.popIn(b.root, 0.5);
    }
    // 화로(꼬치 판매대): 손님 쪽 0.8
    if (u.tb && u.tb.trough) this.placeTrough(u, spec, rot, slow, delay);
    const k0 = slow ? 0 : 1;
    const apply = (k) => {
      const e = ease.inOutCubic(k);
      root.position.x = from[0] + (to[0] - from[0]) * e;
      root.position.z = from[1] + (to[1] - from[1]) * e;
      root.rotation.y = from[2] + (to[2] - from[2]) * e;
    };
    if (k0 >= 1) apply(1);
    else g.tweens.animate(1.6, apply, { delay });
    g.ejectFromObstacles(g.player);
  }

  placeTrough(u, spec, rot, slow, delay) {
    const g = this.game;
    const tr = u.tb.trough.root;
    // 손님 쪽(모델 +x가 손님 쪽)
    const out = [Math.cos(rot), -Math.sin(rot)];
    const to = [spec.pos[0] + out[0] * 0.8, spec.pos[1] + out[1] * 0.8, rot];
    const from = [tr.position.x, tr.position.z, tr.rotation.y];
    const apply = (k) => {
      const e = ease.inOutCubic(k);
      tr.position.x = from[0] + (to[0] - from[0]) * e;
      tr.position.z = from[1] + (to[1] - from[1]) * e;
      tr.rotation.y = from[2] + (to[2] - from[2]) * e;
    };
    if (!slow) apply(1);
    else g.tweens.animate(1.6, apply, { delay });
  }

  // 돈다발(금고) 자리를 옮긴다(줍는 칸도 같은 물체의 값을 바꾼다)
  movePile(pile, xz) {
    pile.group.position.x = xz[0];
    pile.group.position.z = xz[1];
    if (pile.zone && pile.zone.r !== undefined) {
      pile.zone.x = xz[0];
      pile.zone.z = xz[1];
    }
  }

  // 마당·주머니에 서 있던 구경꾼(1·3번 덩어리)을 동쪽 눈밭 구경 무리로(정해진 자리, 난수 없음)
  moveCrowd() {
    const g = this.game;
    const R = P.crowd;
    const list = g.crowd.filter((c) => {
      const p = c.a.root.position;
      return p.x > 3.8 && p.x < R.x0 && p.z > -4.3 && p.z < 14.6;
    });
    const rows = 4;
    list.forEach((c, i) => {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const x = R.x0 + col * 0.85 + (row % 2) * 0.42;
      const z = R.z0 + row * ((R.z1 - R.z0) / (rows - 1));
      c.a.root.position.set(x, DECK_Y, z);
      c.a.root.rotation.y = Math.atan2(P.hub[0] - x, P.hub[1] - z);
    });
  }

  // 긴 가판을 오가는 판매대·서빙 일꾼의 품을 ECON_PARTY.helpers에 맞춰 늘린다. 승진한 일꾼은 승진 배율도 적용한다.
  boostCrew() {
    const g = this.game;
    const H = E.helpers;
    const mul = ECON.core && ECON.core.promo ? ECON.core.promo.carryMul : 1.5;
    for (const label of ['worker1', 'worker2']) {
      const h = g.crew.get(label);
      if (!h) continue;
      h.carry0 = Math.max(h.carry0 || 0, H.table);
      h.carry.capacity = Math.max(h.carry.capacity, Math.round(H.table * (h.promo ? mul : 1)));
      if (h.promo) h.promo.cap = Math.max(h.promo.cap || 0, h.carry.capacity);
    }
    const C = E.crew;
    const K = g.kitchen;
    for (const [h, carry, speed] of [[K && K.server, H.server, ECON.server.speed], [K && K.bowl, C.carry.bowl, ECON.bowl.speed]]) {
      if (!h) continue;
      h.carry0 = Math.max(h.carry0 || 0, carry);
      h.carry.capacity = Math.max(h.carry.capacity, Math.round(carry * (h.promo ? mul : 1)));
      if (h.promo) h.promo.cap = Math.max(h.promo.cap || 0, h.carry.capacity);
      h.walkSpeed = Math.max(h.walkSpeed, speed * C.speedMul);
    }
  }

  // ── 똑똑한 일꾼(ECON_PARTY.crew): 일판 점수에 지금 모자란 곳(rank)을 더한다 ──
  // 모둠이 모자라면 구이는 접시대로 먼저, 김밥이 모자라면 말이대에 스테이크. 플레이어가 서 있는 집는 칸에서는 집지 않는다.
  // 모둠이 모자란가: 모둠 창 둘 + 접시대 꺼내는 칸이 moduumLow 아래, 파티 타임(예고·파도), 손 주문(배·시식회), 6단계 연회 차림대 모둠 칸에 자리
  moduumShort() {
    const T = this.table;
    if (!T) return false;
    const g = this.game;
    let n = T.out.count;
    for (const f of this.faces()) if (this.moduumFace(f.key) && this.faceOpen(f.key)) n += f.shop.stacks.moduum.count;
    if (n < E.crew.moduumLow) return true;
    if (this.partyTime?.preparing || this.partyTime?.live) return true;
    if (this.handKeep('moduum') > 0) return true;
    const F = g.mods && g.mods.fest;
    const tray = F && F.station && F.station.trays && F.station.trays.moduum;
    return !!tray && F.courseOpen('moduum') && tray.space() > 0;
  }

  // 김밥이 모자란가: 북 팔 김밥 + 말이대 꺼내는 칸이 kimbapLow 아래이거나 손 주문이 김밥을 바란다
  kimbapShort() {
    const R = this.roller;
    if (!R) return false;
    const A = this.windowStack('kimbap');
    return (A ? A.count : 0) + R.out.count < E.crew.kimbapLow || this.handKeep('kimbap') > 0;
  }

  // 구이가 모자란가(그릴 넣는 칸이 grillLow 아래): 모둠이 모자라거나 접시대 전 남 팔 구이 손님이 진열보다 많다
  grillShort() {
    const K = this.game.kitchen;
    return !!K && K.grill.in.count < E.crew.grillLow && (this.moduumShort() || this.dWantsGui());
  }

  // 접시대 전 남 팔(D)에 구이를 기다리는 손님이 진열보다 많다
  dWantsGui() {
    const K = this.game.kitchen;
    if (!K || this.dModuum) return false;
    const sh = K.counter.shop;
    let n = 0;
    for (const c of sh.queue) if (c.ready && c.kind === 'gui' && c.got < c.want) n++;
    return n > 0 && sh.stacks.gui.count < n;
  }

  // 플레이어(봇도)가 그 집는 칸에 서서 집을 수 있다: 일꾼은 그 칸에서 집지 않는다
  playerAt(src) {
    const p = this.game.player;
    return !!src.zone && inZone(src.zone, p.x, p.z) && p.carry.fits(src.kind || src.stack.kind);
  }

  // 일꾼 일판의 모양(설비가 바뀌면 game.wireCrew가 다시 짠다)
  crewSig() {
    return ['p4', this.phase, !!this.roller, !!this.roller?.master, !!this.table, !!this.table?.master, this.dModuum].join('');
  }

  // 캠프·마당 일꾼과 장인 곁 일꾼의 일 목록. base는 game이 짠 바탕 일판({ jobs, rest } | null). 4단계 몫이 없는 일꾼이면 base 그대로.
  // 옛 꼬치 창 대신 비어 있는 말이대·구이 창·모둠 창을 채운다.
  crewJobs(label, h, base = null) {
    const K = this.game.kitchen;
    const J = this.crewJobSet();
    const list = (...jobs) => jobs.filter(Boolean);
    if (label === 'server' && K && K.grill) return { jobs: list(J.plate(true) || J.counter(true)), rest: KITCHEN.grill.outStand };
    if (label === 'bowl' && K && K.grill) return {
      jobs: list(J.serve('moduum'), J.plate(false) || J.counter(true), !this.table && J.rollHeap(false)),
      rest: KITCHEN.bowlRest,
    };
    if (base && ['worker1', 'worker2', 'prep'].includes(label)) {
      const jobs = base.jobs.filter((j) => !String(j.id).startsWith('table'));
      if (K && label === 'worker1' && !jobs.some((j) => j.id === 'grill')) {
        const grill = this.game.grillJob('grill', this.game.lines[0].source, false);
        grill.ok = () => this.grillShort();
        jobs.push(grill);
      }
      if (label === 'worker1' || label === 'prep') {
        const grill = jobs.find((j) => j.id === 'grill');
        if (grill) grill.bonus = () => (this.grillShort() ? E.crew.rank.moduum : 0);
      }
      if (label === 'worker1') jobs.push(...list(J.rollHeap(false)));
      if (label === 'worker2') jobs.push(...list(J.rollHeap(true, this.game.lines[1]?.source), J.serve('kimbap')));
      return { ...base, jobs };
    }
    if (label === 'rollhand') return { jobs: list(J.rollHeap(true), J.plate(false)), rest: [4.0, 2.6] };
    if (label === 'guihand') return { jobs: list(J.plate(true)), rest: [7.4, 3.6] };
    return base;
  }

  // 일 하나씩 짓는 함수들(primary: 그 일꾼의 제 일). 설비가 없으면 null
  crewJobSet() {
    const g = this.game;
    const party = this;
    const K = g.kitchen;
    const C = E.crew;
    const RK = C.rank;
    const tier = ECON.core.tier.grill;
    // 집는 곳: 플레이어가 그 칸에 서 있으면 0
    const stockOf = (src, keep = 0) => () => (party.playerAt(src) ? 0 : Math.max(0, src.stack.count - keep));
    const grill = K && K.grill ? K.grill.source : null;
    const counter = K && K.counter;
    const out = {};
    out.plate = (primary) => {
      const T = this.table;
      if (!T || !grill) return null;
      const sink = { kind: 'gui', key: T.ins.gui, zone: P.table.in, stand: P.table.inStand, canAccept: () => !T.ins.gui.full, push: (m) => T.ins.gui.add(m, { dur: 0.3, arc: 0.8 }) };
      const bonus = () => (party.partyTime?.preparing || party.partyTime?.live ? RK.party : party.moduumShort() ? RK.moduum : RK.fill);
      const want = () => Math.max(0, (party.partyTime?.preparing || party.partyTime?.live ? T.ins.gui.capacity : E.stock.gui) - T.ins.gui.count);
      const ok = () => !party.partyTime?.preparing || T.ins.gui.space() >= E.stock.guiBatch;
      return { id: 'plate', tier, primary, kind: 'gui', source: grill, sink, want, stock: stockOf(grill), bonus, ok };
    };
    // 접시대 전: 그릴 구이 → 남 팔 구이 칸(구이 손님이 진열보다 많으면 품만큼 더, 아니면 guiShelf까지만)
    out.counter = (primary) => {
      if (!counter || !grill || this.dModuum) return null;
      const guiStack = counter.stacks.gui;
      const sink = { ...K.counterGuiSink(), key: guiStack };
      return {
        id: 'counter',
        tier,
        primary,
        kind: 'gui',
        source: grill,
        sink,
        want: (h) => Math.max(0, Math.min(roomOf(guiStack), C.guiShelf + (party.dWantsGui() ? (h ? h.carry.capacity : C.guiShelf) : 0) - guiStack.count)),
        stock: stockOf(grill),
        bonus: () => (party.dWantsGui() ? RK.urgent : RK.fill),
      };
    };
    out.rollHeap = (primary, src = g.lines[0]?.source) => {
      const R = this.roller;
      if (!R || !src) return null;
      const sink = { kind: 'steak', key: R.ins.steak, zone: P.roller.in, stand: P.roller.inStand, canAccept: () => !R.ins.steak.full, push: (m) => R.ins.steak.add(m, { dur: 0.3, arc: 0.8 }) };
      return { id: 'rollHeap', tier: ECON.core.tier.table, primary, kind: 'steak', source: src, sink, want: () => R.ins.steak.space(), stock: stockOf(src, 4), bonus: () => (party.kimbapShort() ? RK.roller : RK.fill) };
    };
    out.serve = (kind) => {
      const press = kind === 'kimbap' ? this.roller : this.table;
      const unit = this.units[kind === 'kimbap' ? 'A' : 'D'];
      const stack = unit?.shop.stacks[kind];
      if (!press?.master || !stack) return null;
      const sink = { kind, key: stack, stand: unit.stand, canAccept: () => unit.shop.canAccept(kind), push: (m) => unit.shop.push(m) };
      const src = press.source;
      const low = kind === 'kimbap' ? C.kimbapLow : C.moduumLow;
      const want = () => Math.max(0, Math.min(roomOf(stack), low + press.spec.per - stack.count));
      const stock = () => this.playerAt(src) ? 0 : Math.max(0, src.stack.count - this.handKeep(kind));
      return { id: `serve-${kind}`, tier, primary: true, kind, source: src, sink, want, stock, bonus: () => RK.roller };
    };
    return out;
  }

  // 일꾼 일판에 그 일(id로 시작하는 일)이 있나(봇은 일꾼이 하는 일을 손으로 하지 않는다)
  crewHas(id) {
    const g = this.game;
    const K = g.kitchen;
    const hs = [K && K.server, K && K.bowl, g.crew.get('worker1'), g.crew.get('worker2'), ...(this.faceHands || [])];
    return hs.some((h) => h && h.planner && h.planner.jobs.some((j) => String(j.id).startsWith(id)));
  }

  // ── 가게 설정(줄 가판 · ㄷ) ──
  setShops(phase) {
    const g = this.game;
    const S = phase === 'line' ? P.line : P.fold;
    const party = this;
    for (const [key, u] of Object.entries(this.units)) {
      const s = S[key];
      const trough = u.tb && u.tb.trough ? 0.35 : 0;
      const q = { ...s.queue, start: [...s.queue.start] };
      // 화로가 있는 판매대는 손님이 한 걸음 물러선다(줄이 서는 쪽으로)
      if (trough) {
        if (s.axis === 'z') q.start[0] += trough;
        else q.start[1] += s.queue.face === 0 ? -trough : trough;
      }
      const patch = { queue: q, approachZ: s.approachZ, spawn: s.spawn, exit: s.exit, via: s.via || null, floatMerge: E.floatMerge };
      if (s.maxQueue) patch.maxQueue = s.maxQueue;
      patch.windows = () => party.windowsOf(key);
      patch.manualCash = (k) => k === 'kimbap' || k === 'moduum' || k === 'whalesteak';
      patch.avatar = (rnd, gourmet) => party.avatarFor(key, rnd, gourmet);
      patch.onSpawn = (c) => party.spawned(key, c);
      patch.closed = () => party.closedFace(key);
      const base = u.shop.cfg;
      if (!u.wrapped) {
        u.wrapped = true;
        const cust = base.customer || (() => g.customerCfg());
        patch.customer = () => party.custCfg(key, cust());
        patch.fullPrice = () => party.partyTime?.state === 'live';
        const paidOld = base.onPaid;
        patch.onPaid = (c, total) => {
          if (paidOld) paidOld(c, total);
          else g.stats.sold += c.basket.count;
          party.facePaid(key, c, total);
        };
      }
      if (key === 'A') {
        // 북 팔은 김밥만 판다(요리 값 game.dishPrice: 이 모듈의 김밥 강화). 여러 줄(줄 가판)은 맨 앞만, 한 줄(ㄷ)은 앞의 셋을 건너뛰며 받는다
        patch.mix = null;
        patch.price = (m) => g.dishPrice(m);
        patch.scan = s.queue.lanes ? 1 : 3;
        patch.emptyText = '김밥이 떨어졌어요';
      }
      // 식당 창구(D): 한 줄 그대로(건너뛰어 받기), 남 팔에서는 손님이 가판과 나란히 선다
      u.shop.reconfigure(patch);
      // 손님 길은 동쪽 막대에 이어 쓰고, 북·남 팔의 주머니는 눈길로 덮는다.
      if (u.road) u.road.removeFromParent();
      u.road = quiet(() => (s.axis === 'z' ? addRoad(g.scene, s, { x0: s.pos[0] + 0.3 }) : this.pocketRoad(s)));
      if (u.kind === 'diner') u.counter.road = u.road;
      else u.tb.road = u.road;
    }
    // 북 팔(A)의 김밥·초밥 진열대
    this.ensureAStacks();
    // 줄 가판에는 참치 간판이 따라오고, ㄷ자 가판에는 면마다 글 간판이 하나씩 선다.
    this.placeSigns(phase);
  }

  // 팔(북·남) 손님 주머니의 눈길
  pocketRoad(s) {
    const g = this.game;
    const x0 = s.pos[0] - s.len / 2;
    const x1 = s.pos[0] + s.len / 2 + 1.4;
    const z0 = Math.min(s.queue.start[1], s.approachZ) - 0.6;
    const z1 = Math.max(s.queue.start[1], s.approachZ) + 0.6;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ color: '#d9e0ea', roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, DECK_Y + 0.006, (z0 + z1) / 2);
    m.receiveShadow = true;
    m.renderOrder = -1;
    g.scene.add(m);
    return m;
  }

  // 북 팔(A) 진열대: 옛 꼬치 더미(문부터 비어 있다)는 벤치 한쪽으로, 김밥은 곁에. 북 팔은 김밥만 판다
  ensureAStacks() {
    const g = this.game;
    const u = this.units.A;
    if (!u) return;
    const sh = u.shop;
    const st = sh.stack;
    if (!u.relaid) {
      u.relaid = true;
      const base = layouts.grid(3, 2, 0.45, 0.36, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2);
      st.layout = (i) => {
        const L = base(i);
        L[0] -= 0.75;
        return L;
      };
      st.relayout(0, true);
    }
    const anchor = st.parent;
    if (!sh.stacks.kimbap) {
      const grp = new THREE.Group();
      grp.position.set(0.85, 0, 0);
      anchor.add(grp);
      sh.stacks.kimbap = new Stack(g, grp, layouts.grid(2, 2, 0.48, 0.42, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2), E.window.kimbapCap);
    }
    sh.kinds = ['kimbap'];
    this.growWindows();
  }

  // 다른 단계가 이 모듈의 꺼내는 칸 요리를 받아 갈 곳(6단계 연회 차림대 모둠 칸). fn() → Stack | null. windowStack이 창보다 먼저 묻는다
  setOutlet(kind, fn) {
    if (typeof fn === 'function') this.outlets[kind] = fn;
    else delete this.outlets[kind];
  }

  // 그 종류가 미끄러져 갈 곳(말이대·접시대 꺼내는 칸이 미끄러뜨려 놓는 곳): 받아 갈 곳(setOutlet)이 자리가 있으면 거기, 아니면 그 종류를 파는 창.
  // 모둠은 열린 모둠 창 둘(동쪽 M · 남 팔 D) 가운데 자리가 더 많은 쪽. 6단계 문 뒤 동쪽 M은 닫힌다
  windowStack(kind) {
    const fn = this.outlets[kind];
    const o = fn ? fn() : null;
    if (o && !o.full) return o;
    if (kind === 'kimbap') return this.units.A ? this.units.A.shop.stacks.kimbap : null;
    if (kind !== 'moduum') return null;
    let best = null;
    for (const f of this.faces()) {
      if (!this.moduumFace(f.key) || !this.faceOpen(f.key)) continue;
      const st = f.shop.stacks.moduum;
      if (!best || st.space() > best.space()) best = st;
    }
    return best;
  }

  slidesTo(press, dst) {
    if (!press.master || this.partyTime?.live) return true;
    const kind = press.kind;
    const kimbap = kind === 'kimbap';
    const unit = this.units[kimbap ? 'A' : 'D'];
    const low = kimbap ? E.crew.kimbapLow : E.crew.moduumLow;
    return dst !== unit?.shop.stacks[kind] || dst.count < low || press.out.count > low / 2 || !this.crewHas(`serve-${kind}`);
  }

  // 모둠을 파는 면인가(동쪽 모둠 창 M, 모둠 접시대부터 남 팔 D)
  moduumFace(key) {
    return key === 'M' || (key === 'D' && this.dModuum);
  }

  // 열린 모둠 창 수(파티 타임이 바라는 수를 셈한다)
  moduumWindows() {
    let n = 0;
    for (const f of this.faces()) if (this.moduumFace(f.key) && this.faceOpen(f.key)) n += this.windowsOf(f.key);
    return Math.max(1, n);
  }

  // ── 한 가판(ㄷ자 가판 받는 칸은 어느 창의 물건이든 받는다) ──
  // 면마다 { key, shop }: 북 팔 A, 동쪽 막대 옛 B, 모둠 창 M, 남 팔 D
  faces() {
    const out = [];
    const add = (key, shop) => shop && out.push({ key, shop });
    add('A', this.units.A && this.units.A.shop);
    add('B', this.units.B && this.units.B.shop);
    add('M', this.M && this.M.shop);
    add('D', this.units.D && this.units.D.shop);
    return out;
  }

  faceOpen(key) {
    return !this.closedFace(key) && !(key === 'M' && this.eastRetired);
  }

  // 물건 k를 받을 창: 그 물건을 파는 열린 창 가운데 own(지금 선 받는 칸의 창)이 먼저, 아니면 자리가 가장 많은 창. 생 스테이크는 보내지 않는다.
  // ignoreRoom이면 자리가 없어도 고른다(받는 종류인가만 본다)
  sellerFor(k, own, ignoreRoom = false) {
    if (!k || k === 'steak') return null;
    let best = null;
    let room = -1;
    for (const f of this.faces()) {
      if (!f.shop.kinds.includes(k) || !this.faceOpen(f.key)) continue;
      const ok = f.shop.canAccept(k);
      if (!ok && !ignoreRoom) continue;
      if (f.key === own) return f;
      const st = f.shop.stacks[k];
      const sp = st ? st.space() : 0;
      if (sp > room) {
        best = f;
        room = sp;
      }
    }
    return best;
  }

  // 받는 칸 own에 내려놓은 물건을 그 물건을 파는 창 진열대로(다른 창이면 더 멀리 날아간다)
  routeTo(m, own) {
    const k = m.userData.kind;
    const t = this.sellerFor(k, own) || this.sellerFor(k, own, true);
    t.shop.push(m, t.key === own ? undefined : { dur: 0.55, arc: 1.6 });
  }

  counterRefuse(k) {
    if (k === 'steak') return '스테이크는 김밥 말이대에 올려요';
    const n = kindName(k);
    return `ㄷ자 가판은 ${n}${objJosa(n)} 안 팔아요`;
  }

  // 닫힌 창의 까닭: 옛 B는 5단계 문까지 쉬는 창, 6단계 문 뒤 동쪽 막대는 연회 상 몫
  closedText(key) {
    return key === 'B' && this.eastOpen ? '쉬는 창이에요' : '이 창은 닫혔어요';
  }

  // 김밥·모둠을 내려놓을 곳의 빈자리: 손 주문 몫 + 그 물건을 파는 열린 창의 빈자리 + 6단계 연회 차림대 칸
  dropRoom(kind) {
    let n = this.handKeep(kind);
    for (const f of this.faces()) {
      const st = f.shop.stacks[kind];
      if (st && f.shop.kinds.includes(kind) && this.faceOpen(f.key)) n += st.space();
    }
    const F = this.game.mods && this.game.mods.fest;
    const tray = F && F.station && F.station.trays && F.station.trays[kind];
    if (tray && F.courseOpen(kind)) n += tray.space();
    return n;
  }

  counterFullText(k) {
    const press = k === 'kimbap' ? this.roller : k === 'moduum' ? this.table : null;
    const back = press && press.back.canAccept(k) ? ' · 꺼내는 칸에 되돌려요' : '';
    return `${kindName(k === 'steak' ? 'skewer' : k)} 창이 가득 찼어요${back}`;
  }

  // 면 key의 받는 칸에 '아무 물건이나 받는' 칸을 더한다(같은 칸 물체: 원래 받는 곳 뒤에 서서 원래 물건은 원래대로 받는다).
  // 그 창이 파는 물건은 바로, 다른 창 물건은 칸에 counter.dwell초 서 있어야 내려간다. 그 창이 파는 음식 깃발이 선다(닫힌 창은 숨긴다)
  addDrop(key) {
    const u = key === 'M' ? this.M : this.units[key];
    if (!u) return;
    this.drops = this.drops || {};
    if (this.drops[key]) return;
    const party = this;
    const native = u.sink || u.counter || u.shop;
    const i = this.game.sinks.indexOf(native);
    // 원래 창의 우선순위는 지킨다(일꾼 칸은 그대로). 닫힌 창은 받지 않는다
    if (i >= 0) this.game.sinks[i] = {
      kind: native.kind,
      zone: native.zone,
      stand: native.stand,
      accepts: (k) => party.faceOpen(key) && native.accepts(k),
      canAccept: (k) => party.faceOpen(key) && native.canAccept(k),
      push: (m) => native.push(m),
      fullText: (k) => party.counterFullText(k),
      refuse: () => (!party.faceOpen(key) ? party.closedText(key) : null),
    };
    const shopOf = () => (key === 'M' ? u.shop : party.units[key] && party.units[key].shop);
    const d = {
      kind: 'counter',
      face: key,
      zone: u.zone,
      stand: key === 'M' ? u.shop.stand : u.stand,
      inT: 0,
      accepts: (k) => party.faceOpen(key) && !!party.sellerFor(k, key, true),
      canAccept: (k) => {
        if (!party.faceOpen(key)) return false;
        const t = party.sellerFor(k, key);
        return !!t && (t.key === key || d.inT >= E.counter.dwell);
      },
      push: (m) => party.routeTo(m, key),
      // 자리 있는 창이 있으면 아직 덜 머문 것뿐이다(가득 찼다고 말하지 않는다)
      fullText: (k) => (party.sellerFor(k, key) ? null : party.counterFullText(k)),
      refuse: (k) => (!party.faceOpen(key) ? party.closedText(key) : party.counterRefuse(k)),
      flag: () => (party.faceOpen(key) && shopOf() ? shopOf().kinds : []),
    };
    this.drops[key] = d;
    this.game.sinks.push(d);
  }

  // 매 프레임: 받는 칸 안에서 가만히 선 시간만 센다.
  updateDrops(dt) {
    if (!this.drops) return;
    const p = this.game.player;
    const still = p.speed <= E.counter.stopSpeed;
    for (const d of Object.values(this.drops)) {
      d.inT = still && inZone(d.zone, p.x, p.z) ? d.inT + dt : 0;
    }
  }

  // ㄷ자 가판의 창 진열대는 더 많이 받는다(ECON_PARTY.window.fold). 격자를 넓혀 탑을 낮춘다(한 번)
  growWindows() {
    if (this.phase !== 'fold') return;
    const F = E.window.fold;
    const yaw = CAMERA.yaw - Math.PI / 2;
    const grow = (st, cap, layout) => {
      if (!st) return;
      st.capacity = Math.max(st.capacity, cap);
      if (st.grown) return;
      st.grown = true;
      st.layout = layout;
      st.relayout(0, true);
    };
    const A = this.units.A && this.units.A.shop;
    if (A) grow(A.stacks.kimbap, F.kimbapCap, layouts.grid(4, 2, 0.36, 0.4, STEAK_H, 0.13, yaw));
    if (this.M) grow(this.M.stack, F.moduumCap, layouts.grid(3, 2, 0.7, 0.4, STEAK_H, 0.13, yaw));
    const B = this.units.B && this.units.B.shop;
    if (B) grow(B.stacks.whalesteak, F.whaleCap, layouts.grid(3, 2, 0.36, 0.42, STEAK_H, 0.13, yaw));
  }

  // ㄷ자 가판에서는 북·남 팔의 창이 둘씩이고, 동쪽 모둠 창은 하나다.
  windowsOf(key) {
    if (this.phase === 'fold' && (key === 'A' || key === 'D')) return 2;
    return 1;
  }

  totalWindows() {
    let n = 0;
    for (const k of Object.keys(this.units)) n += this.windowsOf(k);
    if (this.M) n += this.windowsOf('M');
    return n;
  }

  // 연회 상이 동쪽 손님 줄 자리를 쓰면 동쪽 막대(옛 B·모둠 창)는 새 손님을 받지 않는다.
  setEastQueue(on) {
    this.eastOpen = !!on;
  }

  // ── 5단계와의 고리: 쉬던 동쪽 막대 옛 B 창이 고래 스테이크 창으로 열린다(옛 꼬치 더미는 비어 있다). 참치 나라 모듈이 있을 때만 ──
  addWhaleWindow(animate) {
    const g = this.game;
    const u = this.units.B;
    if (!u || u.shop.stacks.whalesteak || !(g.mods && g.mods.nation)) return;
    const sh = u.shop;
    const st = sh.stack;
    // 옛 꼬치 더미는 벤치 한쪽으로, 고래 스테이크는 다른 쪽
    const base = layouts.grid(3, 2, 0.45, 0.36, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2);
    st.layout = (i) => {
      const L = base(i);
      L[0] -= 0.75;
      return L;
    };
    st.relayout(0, true);
    const grp = new THREE.Group();
    grp.position.set(0.85, 0, 0);
    st.parent.add(grp);
    sh.stacks.whalesteak = new Stack(g, grp, layouts.grid(2, 2, 0.48, 0.42, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2), E.window.whaleCap || 20);
    sh.kinds = ['whalesteak'];
    sh.convert = null;
    sh.reconfigure({ mix: null, scan: sh.cfg.queue && sh.cfg.queue.lanes > 1 ? 1 : 3, price: (m) => g.dishPrice(m), emptyText: '고래 스테이크가 떨어졌어요' });
    this.growWindows();
    this.refreshSigns();
    void animate;
  }

  // 고래 스테이크 받는 곳(참치 나라 고래 수레가 나른다: nation.js partySink). 참치 나라 문 뒤에만
  whaleSink() {
    const u = this.units.B;
    const st = u && u.shop.stacks.whalesteak;
    if (!st) return null;
    if (!this.whaleSinkObj) {
      this.whaleSinkObj = {
        kind: 'whalesteak',
        key: st,
        zone: u.zone,
        stand: u.stand,
        accepts: (k) => k === 'whalesteak',
        canAccept: (k = 'whalesteak') => k === 'whalesteak' && !st.full && !this.closedFace('B'),
        push: (m) => u.shop.push(m),
      };
    }
    return this.whaleSinkObj;
  }

  // 6단계 문(festgate)을 열면 동쪽 막대 바깥(x 11.6~15)이 연회 상이 된다. 동쪽 줄(옛 B·모둠 창)은 새 손님을 받지 않고 서 있던 손님은 돌아간다.
  // 손님 길 그림과 귀빈석을 걷고 구경 무리를 더 동쪽으로 옮긴다. 모둠 창이 닫혀 파티 타임은 끝없는 판에서도 돌아오지 않는다(retired, 시계도 멈춘다).
  retireEast(animate) {
    if (this.eastRetired) return;
    this.eastRetired = true;
    const g = this.game;
    this.setEastQueue(false);
    const shops = [this.units.B && this.units.B.shop, this.M && this.M.shop].filter(Boolean);
    for (const sh of shops) sh.reconfigure({});
    this.drainEast();
    for (const r of [this.units.B && this.units.B.road, this.M && this.M.road]) if (r) r.visible = false;
    if (this.vip) {
      this.vip.root.visible = false;
      this.vip.king.root.visible = false;
    }
    const R = P.crowd;
    for (const c of g.crowd) {
      const p = c.a.root.position;
      if (p.x >= R.x0 - 0.5 && p.x < R.x0 + 20 && p.z > R.z0 - 0.6 && p.z < R.z1 + 0.6) p.x += R.shift;
    }
    if (this.partyTime) {
      if (this.partyTime.live) this.burst(false);
      this.partyTime.state = 'off';
      this.partyTime.t = Infinity;
    }
    void animate;
  }

  // 닫힌 창: 옛 B는 5단계 문(고래 스테이크 창)까지 쉰다. 6단계 문 뒤 동쪽 막대(옛 B·모둠 창)는 연회 상 몫이다
  closedFace(key) {
    if (key === 'B' && !this.units.B?.shop.stacks.whalesteak) return true;
    return !this.eastOpen && (key === 'B' || key === 'M');
  }

  // 손님 간격·살 개수: 첫 물결에는 각 대상 창, 파티 타임에는 모둠 창에만 손님이 몰린다.
  custCfg(key, base) {
    const w = this.windowsOf(key);
    if (this.waveOn && this.moduumFace(key)) {
      const iv = 1 / (W.rate * w);
      return { interval: [iv, iv * 1.15], want: base.want };
    }
    // 첫 물결은 남은 손님이 있을 때만 간격을 다시 센다. n이 0인 채로 나누면 창의 손님 시계가 멎는다.
    if (this.hello && this.hello.n > 0 && this.hello.faces.includes(key)) {
      const iv = Math.max(1 / (W.rate * w), this.hello.dur / this.hello.n);
      return { interval: [iv, iv * 1.2], want: base.want };
    }
    if (w > 1) return { interval: [base.interval[0] / w, base.interval[1] / w], want: base.want };
    return base;
  }

  // 파티 손님(고깔모자, 따로 묶음)인가: 모둠 창은 늘, 다른 창은 물결·파도 동안
  partyGuest(key) {
    return this.moduumFace(key) || (this.hello && this.hello.faces.includes(key) && this.hello.n > 0);
  }

  avatarFor(key, rnd, gourmet) {
    const g = this.game;
    if (!gourmet && this.partyGuest(key)) {
      const b = batch(g, 'partyGuests', 'beanie', 56, { detail: 0.6 });
      if (b.actors.length < b.capacity) {
        const k = Math.floor(rnd() * GUEST_COATS.length);
        return new Survivor(b, look({ coat: GUEST_COATS[k], hat: GUEST_HATS[k % GUEST_HATS.length], pants: '#3a4668' }));
      }
    }
    return g.people.makeCustomer(rnd, null);
  }

  // 손님을 세운 뒤: 파티 손님 표시(고깔모자), 첫 물결 손님은 바라는 것을 정한다
  spawned(key, c) {
    if (this.partyGuest(key) && !c.gourmet) {
      c.party = true;
      this.guests.add(c);
      const H = this.hello;
      if (H && H.n > 0 && H.faces.includes(key)) {
        H.n--;
        if (H.kind && this.units.A && key === 'A') c.kind = H.kind;
      }
    }
  }

  // 그 면에서 손님이 값을 냈다: 파티 타임 셈, 김밥·모둠 통계
  facePaid(key, c, total) {
    const g = this.game;
    const st = g.stats;
    const k = c.basket.countOf('kimbap');
    if (k) st.kimbap = (st.kimbap || 0) + k;
    const m = c.basket.countOf('moduum');
    if (m) this.countModuum(m);
    if (this.partyTime) this.partyTime.paid(c, total, key);
    this.guests.delete(c);
  }

  countModuum(n) {
    const g = this.game;
    const st = g.stats;
    const before = st.moduum || 0;
    st.moduum = before + n;
    const need = g.needGoal('moduum');
    if (need > 0 && before < need && Math.floor(Math.min(st.moduum, need) / 20) > Math.floor(before / 20)) {
      const at = this.M ? this.M.root.position : _q.set(11, 0, 2.6);
      g.ui.floatText(_p.set(at.x, DECK_Y + 2.8, at.z), `모둠 ${Math.min(st.moduum, need)}/${need}`, 'money tip');
    }
  }

  // ── 작은 물결(문·접힘) ──
  sayHello(kind) {
    const H = E.hello;
    this.hello = { n: H.n, t: H.dur, dur: H.dur, kind, faces: kind === 'kimbap' ? ['A'] : Object.keys(this.units).filter((k) => !this.closedFace(k)) };
  }

  // 파티 타임 동안 모둠 창에 손님이 몰린다(손님 간격은 custCfg가 읽는다).
  burst(on) {
    this.waveOn = !!on;
    if (!on) return;
    for (const f of this.faces()) if (this.moduumFace(f.key)) f.shop.spawnT = Math.min(f.shop.spawnT, 0.3);
  }

  // ── ㄷ자 가판(접힘) ──
  fold(animate) {
    if (this.phase === 'fold') return;
    const g = this.game;
    const slow = animate && !g.reduceMotion;
    this.phase = 'fold';
    const F = P.fold;
    for (const f of this.lineFences) g.camp.removeFence(f, animate);
    this.lineFences = [];
    // 북 팔: 옛 A가 서쪽으로 돌아 접히고 늘림 벤치가 붙는다(모델 +x가 북쪽 손님 쪽)
    const A0 = this.units.A;
    if (A0) {
      const s = F.A;
      const bench = 3.3;
      const east = s.pos[0] + s.len / 2 - bench / 2;
      this.place(A0, { ...s, pos: [east, s.pos[1]] }, { rot: Math.PI / 2, ext: s.len - bench, extAt: -(bench + (s.len - bench)) / 2 }, slow, 0);
      A0.obstacle.x0 = s.pos[0] - s.len / 2 - 0.15;
      A0.obstacle.x1 = s.pos[0] + s.len / 2 + 0.15;
      TABLES[0].pos[0] = east;
    }
    const B0 = this.units.B;
    if (B0) this.place(B0, F.B, { rot: 0 }, slow, 0.2);
    // 남 팔: 옛 D가 서쪽으로 돌아 접힌다(모델 +x가 남쪽 손님 쪽)
    const D0 = this.units.D;
    if (D0) {
      const s = F.D;
      const east = s.pos[0] + s.len / 2 - D0.len / 2;
      const extLen = s.len - D0.len;
      this.place(D0, { ...s, pos: [east, s.pos[1]] }, { rot: -Math.PI / 2, ext: extLen, extAt: (D0.len + extLen) / 2 }, slow, 0.4);
      D0.obstacle.x0 = s.pos[0] - s.len / 2 - 0.15;
      D0.obstacle.x1 = s.pos[0] + s.len / 2 + 0.15;
    }
    // 동쪽 막대 북쪽(모둠 창 자리)·가운데(빈 카운터)
    this.eastFence = g.camp.fence([[11, P.sideDoor.foldWalk.z1], [11, 4.4], null, [11, F.mid.z0], [11, F.mid.z1]], animate, { low: 0.7 });
    this.openFoldDoor();
    this.setShops('fold');
    // 썰매는 남 팔 동쪽 끝 썰매 문으로
    if (g.orders) g.orders.setStation(P.sled.fold);
    if (slow) {
      g.showcase = { x: P.showcase[0], z: P.showcase[1], t0: g.stats.time, t1: g.stats.time + 3.2 };
      rumble(g);
      g.after(1.2, () => fanfare(g));
    }
    if (animate) this.sayHello(null);
    g.ejectFromObstacles(g.player);
  }

  // ── 면 간판(ㄷ에서 면마다 하나: 북 팔 김밥 · 동쪽 모둠 · 옛 B 쉬는 창(5단계 고래 스테이크) · 남 팔은 메뉴판) ──
  placeSigns(phase) {
    const g = this.game;
    const S = P.signs;
    const A = this.units.A;
    if (A && A.sign) {
      A.sign.visible = phase === 'line';
      if (phase === 'line') A.sign.position.set(A.pos[0] + 0.55, DECK_Y, A.pos[1] - 2.75);
    }
    // 옛 B의 참치 간판 대신 글 간판(줄 가판일 때도)
    if (this.units.B) {
      if (this.units.B.sign) this.units.B.sign.visible = false;
      quiet(() => {
        if (!this.signs.B) {
          this.signs.B = ART.makeFaceSign(this.signText('B'), '#6c7a8a');
          this.signs.B.root.rotation.y = CAMERA.yaw;
          g.scene.add(this.signs.B.root);
        }
        const at = phase === 'line' ? S.Bline : S.B;
        this.signs.B.root.position.set(at[0], DECK_Y, at[1]);
      });
    }
    const D = this.units.D;
    if (D && D.menu) {
      const at = phase === 'line' ? [11.7, 10.6] : S.D;
      const r = D.menu.root;
      const dx = at[0] - r.position.x;
      const dz = at[1] - r.position.z;
      r.position.x = at[0];
      r.position.z = at[1];
      // 왕실 식당 왕관(메뉴판 위)도 같이
      for (const m of (g.supplyMarks && g.supplyMarks.royaldiner) || []) {
        m.position.x += dx;
        m.position.z += dz;
      }
    }
    if (phase !== 'fold') return;
    quiet(() => {
      if (!this.signs.A) {
        this.signs.A = ART.makeFaceSign(this.signText('A'), '#c8453a');
        this.signs.A.root.position.set(S.A[0], DECK_Y, S.A[1]);
        this.signs.A.root.rotation.y = CAMERA.yaw;
        g.scene.add(this.signs.A.root);
        g.popIn(this.signs.A.root, 0.5);
      }
      if (!this.signs.M) {
        this.signs.M = ART.makeFaceSign(this.signText('M'), '#8b3fbf');
        this.signs.M.root.position.set(S.M[0], DECK_Y, S.M[1]);
        this.signs.M.root.rotation.y = CAMERA.yaw;
        g.scene.add(this.signs.M.root);
        g.popIn(this.signs.M.root, 0.5);
      }
      // 참치 간판 위 왕실 판매대 왕관은 면 간판 위로 옮긴다.
      for (const m of (g.supplyMarks && g.supplyMarks.royalstand) || []) {
        if (m.parent === this.signs.A.board || m.parent === this.signs.M.board) continue;
        const to = m.parent === (this.units.B && this.units.B.sign) ? this.signs.M : this.signs.A;
        to.root.add(m);
        m.position.set(0, 2.32, 0);
        m.rotation.y = 0;
      }
    });
  }

  // 면 간판 글은 강화에 맞춰 바뀐다.
  signText(key) {
    const g = this.game;
    const lv = (id) => (g.mastery ? g.mastery.levelOf(id) : 0);
    if (key === 'A') return lv('kimbap') >= 2 ? '참치마요김밥' : '참치김밥';
    if (key === 'M') {
      if (!this.M) return '파티석';
      return lv('moduum') >= 4 ? '뱃살 모둠' : '참치 모둠';
    }
    if (key === 'B') return this.units.B?.shop.stacks.whalesteak ? '고래 스테이크' : '쉬는 창';
    return '';
  }

  refreshSigns() {
    for (const key of ['A', 'M', 'B']) {
      const s = this.signs[key];
      if (s) quiet(() => s.set(this.signText(key)));
    }
  }

  // ── 섬 임금님 귀빈석(섬 임금님은 앉아만 있다) ──
  makeVip(animate) {
    const g = this.game;
    return quiet(() => {
      const root = ART.makeVipSeat();
      root.position.set(P.vip[0], DECK_Y, P.vip[1]);
      root.rotation.y = -Math.PI / 2;
      g.scene.add(root);
      const king = new Survivor(batch(g, 'partyStaff', 'cook', 8), look({ coat: '#8b3fbf', hat: '#f2c14e', pants: '#3a2b55' }));
      king.root.position.set(P.vip[0] - 0.05, DECK_Y + 0.28, P.vip[1]);
      king.root.rotation.y = -Math.PI / 2;
      g.scene.add(king.root);
      const crown = makeRoyalCrown(0.2);
      crown.position.set(0, HEAD_TOP * 1.45 + 0.02, 0);
      king.root.add(crown);
      if (animate) {
        g.popIn(root, 0.6);
        g.popIn(king.root, 0.6);
      }
      return { root, king };
    });
  }

  // ── 모둠 접시대(32): 동쪽 모둠 창 · 남 팔이 둘째 모둠 창 · 그릴이 쌍화덕(구이는 모둠 재료) ──
  addTable(animate) {
    if (this.table) return;
    const g = this.game;
    this.table = new Press(g, this, P.table, { kind: 'moduum', ins: [['gui', E.platter.guiCap], ['sushi', E.platter.sushiCap]], need: [['gui', E.platter.gui], ['sushi', E.platter.sushi]], per: 1, outCap: E.platter.outCap, econ: E.platter, refuse: '여기는 구이·초밥만 받아요' }, animate);
    this.addModuumWindow(animate);
    this.dToModuum(animate);
    const K = g.kitchen;
    if (K && K.grill) quiet(() => K.grill.setTwin(E.platter.twin, animate));
  }

  // 남 팔(D)이 둘째 모둠 창이 된다: 구이 손님 대신 파티 손님이 모둠을 산다(돈은 옛 B 돈다발로). 남은 구이는 접시대 구이 칸으로(넘치면 그릴 꺼내는 칸)
  dToModuum(animate) {
    const u = this.units.D;
    if (!u || this.dModuum || this.phase !== 'fold') return;
    const g = this.game;
    const party = this;
    this.dModuum = true;
    const sh = u.shop;
    const grp = quiet(() => {
      const o = new THREE.Group();
      (u.ext ? u.ext.anchor : sh.cfg.model.anchor).add(o);
      sh.stacks.moduum = new Stack(g, o, layouts.grid(3, 2, 0.7, 0.4, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2), E.window.fold.moduumCap);
      return o;
    });
    sh.kinds = ['moduum'];
    sh.reconfigure({
      facility: null,
      gourmet: null,
      extra: null,
      mix: null,
      customer: () => party.custCfg('D', E.customerM),
      price: (m) => g.dishPrice(m),
      fullPrice: () => this.partyTime?.state === 'live',
      emptyText: '모둠이 떨어졌어요',
      warnReady: () => true,
      onPaid: (c, total) => {
        g.stats.sold += c.basket.count;
        party.facePaid('D', c, total);
      },
    });
    this.retireOld(!!this.game.restoring);
    if (animate) g.popIn(grp, 0.5);
  }

  // 모둠 창: 동쪽 막대 북쪽의 새 판매대(파티 손님이 세 줄로). 돈은 마당 쪽 모둠 돈다발로(보이는 돈)
  addModuumWindow(animate) {
    if (this.M) return;
    const g = this.game;
    const s = P.fold.M;
    const outer = new THREE.Group();
    const b = makeBench(s.len);
    b.root.rotation.y = Math.PI / 2;
    outer.add(b.root);
    b.anchor.position.y += STEAK_H / 2;
    outer.position.set(s.pos[0], DECK_Y, s.pos[1]);
    g.scene.add(outer);
    if (this.eastFence) this.eastFence.userData.spots.forEach((sp) => {
      if (sp[1] < 4.42) sp[5] = 0;
    });
    if (this.eastFence) this.eastFence.userData.place(1);
    const obstacle = benchBox(s.pos, s.len, 'z');
    g.obstacles.push(obstacle);
    const cash = new CashPile(g, P.cash.M, { x: P.cash.M[0], z: P.cash.M[1], r: P.cashR }, animate);
    this.piles.push(cash);
    const stack = new Stack(g, b.anchor, layouts.grid(2, 2, 0.95, 0.4, STEAK_H, 0.13, CAMERA.yaw - Math.PI / 2), E.window.moduumCap);
    const zone = { ...s.drop };
    const party = this;
    const shop = new Shop(g, {
      id: 'M',
      model: { root: outer, anchor: b.anchor },
      kinds: ['moduum'],
      stacks: { moduum: stack },
      queue: { ...s.queue, start: [...s.queue.start] },
      approachZ: s.approachZ,
      spawn: s.spawn,
      exit: s.exit,
      cash,
      maxQueue: s.maxQueue,
      zone,
      stand: [...s.stand],
      customer: () => party.custCfg('M', E.customerM),
      price: (m) => g.dishPrice(m),
      fullPrice: () => this.partyTime?.state === 'live',
      emptyText: '모둠이 떨어졌어요',
      warnReady: () => true,
      windows: () => party.windowsOf('M'),
      avatar: (rnd, gourmet) => party.avatarFor('M', rnd, gourmet),
      onSpawn: (c) => party.spawned('M', c),
      closed: () => party.closedFace('M'),
      floatMerge: E.floatMerge,
      onPaid: (c, total) => party.facePaid('M', c, total),
    });
    this.M = { shop, root: outer, cash, stack, zone, obstacle };
    // 6단계 문 뒤(동쪽 줄을 연회 상에 넘김)에는 받지 않는다(손님이 없다. 임금님 자리 발판과도 겹친다)
    this.M.sink = { kind: 'moduum', key: shop, zone, stand: shop.stand, accepts: (k) => shop.accepts(k), canAccept: (k) => shop.canAccept(k), push: (m) => shop.push(m) };
    g.sinks.push(this.M.sink);
    this.addDrop('M');
    this.growWindows();
    this.M.decal = g.zoneDecal(zone, DECAL.counter, animate);
    this.M.road = quiet(() => addRoad(g.scene, s, { x0: s.pos[0] + 0.3 }));
    if (animate) g.popIn(outer, 0.6);
    g.ejectFromObstacles(g.player);
    this.refreshSigns();
  }

  // 모둠 창 돈다발에 값을 쏟는다(파티 대성공 돈)
  payM(v, big = false) {
    const g = this.game;
    if (!this.M || !(v > 0)) return;
    const at = this.M.root.position;
    const n = Math.min(16, Math.max(1, Math.round(v / 20000)));
    const each = Math.floor(v / n);
    for (let i = 0; i < n; i++) this.M.cash.addBill(i === n - 1 ? v - each * (n - 1) : each, _p.set(at.x, DECK_Y + 1.6, at.z), i * 0.04);
    if (big) g.ui.floatText(_q.set(at.x, DECK_Y + 3.0, at.z), `+$${v.toLocaleString('en-US')} 파티 대성공!`, 'money tip big');
  }

  // ── 초밥 레일 · 북동 쪽문(31) ──
  addRail(animate) {
    if (this.rail) return;
    const g = this.game;
    const R = P.rail;
    const SD = P.sideDoor;
    // 북동 쪽문: 걷는 디딤 둘, 시장 남서 모서리 울타리를 걷는다
    for (const w of SD.walks) g.walkRects.push([w.x0, w.x1, w.z0, w.z1]);
    for (const gp of SD.gaps) g.camp.openGap(gp.x0, gp.x1, gp.z0, gp.z1, animate);
    this.doorOpen = true;
    this.openFoldDoor();
    // 초밥 바가 막 썬 접시: 모둠 접시대 초밥 칸이 반 아래면 카운터(시장 손님)보다 먼저 레일로(레일 머리로 날아간다)
    const S = g.market && g.market.sushi;
    if (S && S.shop && !S.shop.railWrapped) {
      S.shop.railWrapped = true;
      const push = S.shop.push.bind(S.shop);
      S.shop.push = (m) => {
        if (!this.railClaim(m)) push(m);
      };
    }
    // 줄 가판의 북쪽 낮은 울타리는 쪽문 자리(x 10.2~)를 비워 둔다.
    this.rail = new Lane(g, { ...R, ...E.rail }, animate);
    const plank = ART.makePlank(SD.plank.from, SD.plank.to, SD.plank.w);
    plank.position.y = DECK_Y + 0.004;
    g.scene.add(plank);
    if (animate) g.riseIn(plank, 0.5);
    this.rail.plank = plank;
    // 3번 줄 큰 그물(시장 북쪽 해안)도 함께 선다: 초밥 재료가 넉넉해진다
    this.addNet(animate);
  }

  // ㄷ으로 접혔고 쪽문 디딤이 깔렸으면 ㄷ 안 → 쪽문 띠를 연다(한 번)
  openFoldDoor() {
    if (this.foldWalked || this.phase !== 'fold' || !this.doorOpen) return;
    this.foldWalked = true;
    const w = P.sideDoor.foldWalk;
    this.game.walkRects.push([w.x0, w.x1, w.z0, w.z1]);
  }

  // 레일: 초밥 바 카운터에 keep접시 넘게 있으면 한 접시씩 실어 나른다. 끝에서 모둠 접시대 초밥 칸에 내려놓는다(차면 기다린다)
  updateRail(dt) {
    const R = this.rail;
    const dst = this.railDst();
    const low = !!dst && dst.count + R.items.length < this.railLine();
    const prep = this.railFill();
    R.speed = prep ? E.rail.speedParty : E.rail.speed;
    R.feed(dt, this.game.market?.sushi?.shop.stack, this.railRoom(),
      low ? E.rail.keepLow : E.rail.keep, low ? E.rail.everyLow : E.rail.every, this.railMax(),
      prep ? E.rail.flightParty : undefined);
    R.update(dt, (m) => {
      if (!dst || dst.full) return false;
      dst.add(m, { dur: 0.35, arc: 0.6 });
      return true;
    });
  }

  // 플레이어가 6단계 임금님 자리 발판(FEST.vipPad, 시식회) 위에 있나(시식회를 산 뒤)
  onVipPad() {
    const g = this.game;
    const F = g.mods && g.mods.fest;
    const v = FEST && FEST.vipPad;
    if (!F || !F.tasting || !v) return false;
    const p = g.player;
    return Math.hypot(p.x - v.x, p.z - v.z) < v.r + 0.1;
  }

  // 레일이 먼저 가져갈 때인가: 모둠 접시대 초밥 칸(+레일 위)이 반 아래이고 레일에 자리가 있다
  railLow() {
    const T = this.table;
    const R = this.rail;
    return !!T && !!R && R.items.length < this.railMax() && T.ins.sushi.count + R.items.length < this.railLine();
  }

  // 장인 뒤 파티 타임(준비부터)에는 레일이 접시대 초밥 칸을 끝까지 채우고 더 많이 싣는다(rail.maxParty)
  railFill() {
    return !!this.partyTime?.preparing;
  }

  railMax() {
    return this.railFill() ? E.rail.maxParty : E.rail.max;
  }

  // 접시대 초밥 칸 + 레일 위가 이만큼 아래면 레일이 먼저 가져간다
  railLine() {
    const ts = this.table.ins.sushi;
    return this.railFill() ? ts.capacity : E.stock.sushi;
  }

  // 초밥 바가 막 썬 접시를 레일 머리로(railLow일 때만). 가져가면 true
  railClaim(m) {
    if (!this.railLow() || !this.rail.canLoad(this.railMax()) || this.railRoom() <= this.rail.items.length) return false;
    this.rail.load(m, { dur: this.railFill() ? E.rail.flightParty : 0.45, arc: 0.8 });
    return true;
  }

  // 레일 끝: 모둠 접시대 초밥 칸(접시대 전에는 없다: 레일이 싣지 않는다)
  railDst() {
    return this.table ? this.table.ins.sushi : null;
  }

  railRoom() {
    const d = this.railDst();
    return d ? d.space() : 0;
  }

  // ── 참치 어선(30): 1번 로봇팔 곁에 서서 배 창고를 채운다. 로봇팔이 물고기를 기다리지 않고 배 창고에서 바로 집는다 ──
  addBoat(animate) {
    if (this.boat) return;
    const g = this.game;
    const B = P.boat;
    const md = ART.makeTunaBoat();
    md.root.position.set(B.pos[0], 0.12, B.pos[1]);
    md.root.rotation.y = B.yaw;
    g.scene.add(md.root);
    // 배 창고 안 참치(그림만): 수만큼 보인다
    const tunaMat = new THREE.MeshStandardMaterial({ color: '#3d5a8a', roughness: 0.5, metalness: 0.2 });
    const geo = new THREE.CapsuleGeometry(0.1, 0.42, 3, 8);
    geo.rotateZ(Math.PI / 2);
    const fish = [];
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(geo, tunaMat);
      f.position.set(-0.45 + (i % 3) * 0.3, 0.06 + Math.floor(i / 3) * 0.12, (i % 2 ? 0.18 : -0.18));
      f.visible = false;
      md.hold.add(f);
      fish.push(f);
    }
    const arm = g.arms.find((a) => a.line && a.line.id === 'A');
    this.boat = { md, fish, hold: E.trawler.start, t: E.trawler.every, arm, picking: null, bob: 0 };
    if (arm) this.hookArm(arm);
    if (animate) {
      md.root.position.x -= 8;
      g.tweens.animate(2.0, (k) => (md.root.position.x = B.pos[0] - 8 * (1 - ease.outQuad(k))));
    }
  }

  // 로봇팔에 배 창고 집기를 끼운다(robotarm.js를 고치지 않고 그 팔의 update를 감싼다): 쉬는 중이고 갈고리에 자리가 있으면 배 창고로
  hookArm(arm) {
    const party = this;
    const orig = arm.update.bind(arm);
    arm.boatUpdate = orig;
    arm.update = (dt, t) => {
      const B = party.boat;
      if (B && B.picking) return party.armBoat(arm, dt, t);
      if (B && arm.state === 'rest' && B.hold > 0 && arm.t - dt * arm.speed <= 0 && arm.hoist.canAccept()) {
        B.picking = 'aim';
        arm.hoist.reserve();
        const [hx, hz] = P.boat.hold;
        arm.moveTo(_q.set(hx, DECK_Y + 1.5, hz), 0.55);
        return party.armBoat(arm, dt, t);
      }
      return orig(dt, t);
    };
  }

  armBoat(arm, dt, t) {
    const g = this.game;
    const B = this.boat;
    const [hx, hz] = P.boat.hold;
    switch (B.picking) {
      case 'aim':
        arm.open += (1 - arm.open) * Math.min(1, dt * 8);
        if (arm.step(dt)) {
          B.picking = 'dip';
          arm.moveTo(_q.set(hx, 0.75, hz), 0.28);
        }
        break;
      case 'dip':
        if (arm.step(dt)) {
          const gold = Math.random() < g.goldChanceNet();
          arm.mesh = makeTuna(0.62 + Math.random() * 0.08, gold);
          g.scene.add(arm.mesh);
          B.hold = Math.max(0, B.hold - 1);
          B.picked = (B.picked || 0) + 1;
          g.splash(hx, hz, 0.4);
          arm.moveTo(_q.set(arm.tip.x, DECK_Y + 2.8, arm.tip.z), 0.4);
          B.picking = 'lift';
        }
        break;
      case 'lift':
        arm.open += (0 - arm.open) * Math.min(1, dt * 12);
        if (arm.step(dt)) {
          arm.moveTo(arm.hook, 0.8);
          B.picking = 'swing';
        }
        break;
      case 'swing':
        if (arm.step(dt)) {
          arm.hoist.add(arm.mesh);
          g.onCatch(arm.mesh);
          arm.mesh = null;
          arm.state = 'back';
          arm.moveTo(arm.rest, 0.6);
          B.picking = null;
        }
        break;
      default:
        B.picking = null;
    }
    // 매달린 참치(로봇팔 update와 같은 모양)
    arm.solve(arm.tip);
    if (arm.mesh) {
      arm.clawWorld(_p);
      arm.mesh.position.set(_p.x, _p.y - 0.75, _p.z);
      arm.mesh.rotation.set(0, CAMERA.yaw, -Math.PI / 2, 'YXZ');
    }
  }

  updateBoat(dt, t) {
    const B = this.boat;
    B.t -= dt;
    if (B.t <= 0) {
      B.t = E.trawler.every;
      if (B.hold < E.trawler.cap) B.hold++;
    }
    const n = Math.min(B.fish.length, Math.ceil((B.hold / E.trawler.cap) * B.fish.length));
    B.fish.forEach((f, i) => (f.visible = i < n));
    B.md.root.position.y = 0.12 + Math.sin(t * 1.3) * 0.05;
    B.md.root.rotation.z = Math.sin(t * 0.9) * 0.03;
    B.md.flag.rotation.y = Math.sin(t * 3) * 0.3;
  }

  // ── 3번 줄 큰 그물(31, 초밥 레일과 함께): 1번 그물과 같은 꼴, 잡은 참치는 3번 레일 곁 상자로 ──
  addNet(animate) {
    if (this.net) return;
    const g = this.game;
    const L = g.lines[2];
    if (!L) return;
    const line = { ...L, net: P.net, hoist: L.hoist };
    this.net = new BigNet(g, line, animate);
    if (g.unlocked.has('turbo')) this.net.setTurbo(true);
    if (g.unlocked.has('goldnet')) this.net.setGoldNet();
  }

  // ── 장인 곁 일꾼(김밥 장인 rollhand · 모둠 장인 guihand): 일판(crewJobs)으로 지금 모자란 곳에 나른다. rollhand는 말이대 스테이크가 제 일, guihand는 접시대 구이가 제 일 ──
  addHand(label, animate) {
    const g = this.game;
    this.faceHands = this.faceHands || [];
    if (this.faceHands.some((h) => h.label === label)) return;
    const C = E.crew;
    const plan = this.crewJobs(label, null);
    if (!plan || !plan.jobs.length) return;
    const h = new Helper(g, {
      start: animate ? g.padPos(label === 'rollhand' ? 'rollmaster' : 'platmaster') : plan.rest,
      source: null,
      sink: null,
      rest: plan.rest,
      label,
      carry: C.carry.face,
      speed: C.face.speed,
      avatar: new Survivor(batch(g, 'partyStaff', 'cook', 8), look({ coat: label === 'rollhand' ? '#3f8f5a' : '#c8453a', hat: '#ffd84a', pants: '#3a4668' })),
    });
    h.useJobs(plan.jobs, { rest: plan.rest });
    this.faceHands.push(h);
  }

  // ── 끝(왕의 파티) 꾸밈: 25·50·75%마다 등롱 줄 → 왕관 깃발 → 꽃가루 아치 ──
  finaleStep(id, k, animate) {
    if (id !== 'kingparty') return;
    this.buildDeco(k, animate);
  }

  buildDeco(k, animate) {
    const g = this.game;
    const D = this.deco || (this.deco = { k: 0, parts: [] });
    quiet(() => {
      while (D.k < Math.min(3, k)) {
        D.k++;
        let o = null;
        if (D.k === 1) o = ART.makeLanternRuns([[[4.3, -0.9], [10.6, -0.9]], [[11.9, 0.4], [11.9, 10.1]], [[4.3, 11.4], [10.6, 11.4]]], 2.3);
        else if (D.k === 2) o = ART.makeCrownFlags([[4.25, -0.9], [11.9, -0.9], [11.9, 11.4], [4.25, 11.4]], P.deco.poleH);
        else {
          o = ART.makeConfettiArch(P.deco.archW, 2.7);
          o.position.set(P.deco.arch[0], 0, P.deco.arch[1]);
        }
        o.position.y = DECK_Y;
        g.scene.add(o);
        D.parts.push(o);
        if (D.k === 1) this.lamps = o.userData.lit;
        if (animate) {
          g.popIn(o, 0.7);
          g.particles.emit(_p.set(P.showcase[0], DECK_Y + 2.2, P.showcase[1]), { count: 30, colors: ['#ff5d8f', '#ffd84a', '#5fd1ff', '#ffffff'], speed: 2.6, up: 3.2, size: 0.08, life: 1.0 });
          g.audio.sparkle();
        }
      }
    });
  }

  // 파티 대성공: 지붕 등불이 켜진다(등롱 줄이 있으면 반짝, 없으면 마당 위 불꽃만)
  lanternFlash() {
    const g = this.game;
    this.flashT = 3;
    g.particles.emit(_p.set(P.showcase[0], DECK_Y + 2.6, P.showcase[1]), { count: 50, colors: ['#ffd84a', '#ff8a5a', '#ffffff', '#ff5d8f'], speed: 3.0, up: 4.0, size: 0.09, life: 1.2 });
  }

  // 왕의 파티를 열었다: 손님이 고깔을 던지고 섬 임금님과 춤, 참치 왕에 파티 리본
  celebrate(animate) {
    const g = this.game;
    this.buildDeco(3, false);
    if (!animate) return;
    g.cheer(1, 3);
    this.lanternFlash();
    for (const c of this.guests) {
      c.avatar.play && c.avatar.play('yes', 2.2);
      if (c.root) g.particles.emit(_p.set(c.root.position.x, DECK_Y + 2.1, c.root.position.z), { count: 6, colors: ['#ff5d8f', '#ffd84a', '#5fd1ff'], speed: 2.4, up: 4.4, size: 0.07, life: 1.0 });
    }
    if (this.vip && this.vip.king.play) this.vip.king.play('yes', 3);
  }

  // ── 강화 겉모양(mastery.js apply가 quiet 안에서 부른다): 단계 문턱에서 물건 그림과 창 간판 이름을 바꾼다 ──
  setMasteryLv(trackId, lv) {
    if (trackId !== 'kimbap' && trackId !== 'moduum') return;
    if (this.looks[trackId] === lv) return;
    this.looks[trackId] = lv;
    ART.setItemLook(this.game.pools, trackId, lv);
    this.refreshSigns();
  }

  // 플레이어가 발판으로 만든 것 하나마다 짧은 진동(바로 앞 진동과 gap초 안이면 건너뛴다)
  pressBuzz() {
    const B = E.pressBuzz;
    if (this.t - this.buzzAt < B.gap) return;
    this.buzzAt = this.t;
    this.game.buzz(B.ms);
  }

  // 김밥·모둠 한 개 값(판매대 등급·강화·황금 레이저)
  // 물건(m.userData.kind·gold) 또는 종류 이름('kimbap'·'moduum': 6단계 연회 코스 값이 읽는다, 황금 아님)
  dishPrice(m) {
    const k = typeof m === 'string' ? m : m && m.userData && m.userData.kind;
    if (k !== 'kimbap' && k !== 'moduum') return undefined;
    const gold = typeof m !== 'string' && !!m.userData.gold;
    const g = this.game;
    let v = E[k].price * (gold ? E[k].goldMult : 1) * this.kindMult(k);
    if (g.flags.gold) v *= ECON.premiumMult;
    return Math.round(v);
  }

  // 김밥·모둠 값 배율(황금 레이저 빼고): 김밥은 북 팔이 판매대라 판매대 등급, 둘 다 제 강화 줄
  kindMult(k) {
    const g = this.game;
    const lv = g.dishMult(k);
    return k === 'kimbap' ? lv * g.tierMult('stand') : lv;
  }

  // ── 매 프레임 ──
  update(dt, t) {
    const g = this.game;
    this.t += dt;
    this.updateDrops(dt);
    if (this.roller) this.roller.update(dt, t);
    if (this.table) this.table.update(dt, t);
    if (this.M) {
      this.M.shop.update(dt, t);
      this.M.cash.update(dt);
    }
    for (const p of this.piles) if (p !== (this.M && this.M.cash)) p.update(dt);
    if (this.rail) this.updateRail(dt);
    if (this.boat) this.updateBoat(dt, t);
    if (this.net) this.net.update(dt, t);
    if (this.partyTime) this.partyTime.update(dt);
    if (this.faceHands) for (const h of this.faceHands) h.update(dt, t);
    // 작은 물결: 다 왔거나 시간이 다 되면 끝
    if (this.hello) {
      this.hello.t -= dt;
      if (this.hello.n <= 0 || this.hello.t <= 0) this.hello = null;
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.lamps) this.lamps.emissiveIntensity = Math.max(0, this.flashT) * 0.6 * (0.6 + 0.4 * Math.sin(t * 12));
    } else if (this.lamps) this.lamps.emissiveIntensity = g.unlocked.has('kingparty') ? 0.9 : 0.15;
    this.updateHats();
    this.updateBlinks(dt, t);
    if (this.vip && this.vip.king.update) this.vip.king.update(dt, 0, false);
    if (this.chefs) for (const c of this.chefs) c.update(dt, 0, false);
    for (const P2 of [this.roller, this.table]) if (P2 && P2.chef) P2.chef.update(dt, 0, false);
  }

  idle(t) {
    if (this.boat) this.updateBoat(0, t);
  }

  // 파티 손님 머리 위 고깔모자(인스턴스 한 묶음)
  updateHats() {
    const H = this.hats;
    let n = 0;
    const m = this.hatM || (this.hatM = new THREE.Matrix4());
    for (const c of this.guests) {
      if (!c.root || !c.root.parent) {
        this.guests.delete(c);
        continue;
      }
      if (n >= 64) break;
      const p = c.root.position;
      m.makeTranslation(p.x, p.y + HEAD_TOP * (c.avatar.size || 1.45) - 0.02, p.z);
      H.setMatrixAt(n++, m);
    }
    H.count = n;
    H.instanceMatrix.needsUpdate = true;
  }

  // 손님이 기다리는 창의 진열대가 비면 창 앞 바닥 띠가 붉게 깜빡인다.
  updateBlinks(dt, t) {
    const g = this.game;
    const faces = [['A', this.units.A && this.units.A.shop], ['M', this.M && this.M.shop], ['D', this.units.D && this.units.D.shop]];
    for (const [key, sh] of faces) {
      if (!sh) continue;
      const head = sh.head();
      const empty = !!head && head.ready && head.got < head.want && !sh.inStock(head.kind) && sh.emptyT > 1.5;
      let b = this.blinks[key];
      if (!b && empty) {
        // 띠 가운데에 손님이 바라는 물건 그림(띠의 자식: 같이 깜빡이고 같이 사라진다)
        b = this.blinks[key] = quiet(() => {
          const m = ART.makeBlink(1.4, 1.2);
          const icon = ART.makeWantIcon(0.8);
          icon.rotation.z = CAMERA.yaw;
          m.add(icon);
          m.userData.icon = icon;
          return m;
        });
        g.scene.add(b);
      }
      if (!b) continue;
      const [x, z] = zoneCenter(sh.zone);
      b.position.set(x, DECK_Y + 0.025, z);
      b.material.opacity = empty ? 0.25 + 0.2 * Math.sin(t * 8) : Math.max(0, b.material.opacity - dt * 2);
      const icon = b.userData.icon;
      if (icon) {
        if (empty && b.userData.iconKind !== head.kind) {
          b.userData.iconKind = head.kind;
          icon.userData.draw(ICON_NAME[head.kind] || head.kind);
        }
        icon.material.opacity = empty ? 0.95 : Math.max(0, icon.material.opacity - dt * 2);
        icon.visible = icon.material.opacity > 0.01;
      }
    }
  }

  // ── game이 부르는 창구 ──
  onUnlock(id, animate) {
    const g = this.game;
    switch (id) {
      case 'ucounter':
        this.fold(animate);
        break;
      case 'sushirail':
        this.addRail(animate);
        break;
      case 'platter':
        this.addTable(animate);
        break;
      case 'trawler':
        this.addBoat(animate);
        break;
      case 'rollmaster':
        if (this.roller)
          quiet(() => {
            this.roller.hireMaster(animate);
            this.addHand('rollhand', animate);
          });
        break;
      case 'platmaster':
        if (this.table)
          quiet(() => {
            this.table.hireMaster(animate);
            this.addHand('guihand', animate);
          });
        break;
      case 'partytime':
        if (!this.partyTime) this.partyTime = new PartyTime(g, this);
        if (this.eastRetired) this.partyTime.t = Infinity;
        break;
      case 'kingparty':
        this.celebrate(animate);
        break;
      default:
        break;
    }
  }

  redrawSigns() {
    for (const s of Object.values(this.signs || {})) s.redraw();
  }

  // 산 순간 연출 칸(showoff.js modShow: SHOW 한 칸 꼴)
  showoff(id) {
    const x = (v) => `×${Math.round(v * 100) / 100}`;
    const S = {
      partygate: { cat: 'new', at: () => [{ x: P.showcase[0], z: P.showcase[1] }], text: () => ['파티 마당이 열렸어요', '김밥 말이대'], h: 2.6, r: 3.0 },
      trawler: { cat: 'speed', at: () => [this.boat && this.boat.md.root], text: () => ['배 창고에서 바로 집어요', `1번 줄 약 ${x(E.trawler.mult)}`], h: 2.6 },
      ucounter: { cat: 'new', at: () => [this.units.A && this.units.A.root, this.units.D && this.units.D.root], text: () => ['ㄷ자 가판', '북쪽 김밥 · 남쪽 구이'], h: 2.4, r: 2.4 },
      sushirail: { cat: 'new', at: () => [this.rail && this.rail.plank, this.net && this.net.root], text: () => ['초밥이 접시대까지 와요', '시장 쪽문 · 3번 줄 큰 그물'], h: 3.0 },
      platter: { cat: 'new', at: () => [this.table && this.table.md.root, this.units.D && this.units.D.root], text: () => ['구이 + 초밥 = 모둠', '모둠 창 둘'], h: 2.4 },
      rollmaster: { cat: 'help', at: () => [this.roller && this.roller.chef && this.roller.chef.root], text: () => [`장인 ${E.roller.masterTime}초 · 손 ${E.roller.selfTime}초`, '장인이 대신 말아요'] },
      partytime: { cat: 'new', at: () => [this.M && this.M.root], text: () => '파티 손님이 몰려와요', h: 2.6 },
      platmaster: { cat: 'help', at: () => [this.table && this.table.chef && this.table.chef.root], text: () => [`장인 ${E.platter.masterTime}초 · 손 ${E.platter.selfTime}초`, '장인이 대신 차려요'] },
    };
    return S[id] || null;
  }

  cashPiles() {
    return this.piles;
  }

  // 세로 화면에 ㄷ자 가판과 세 면의 손님이 함께 보이게 파티 마당에서 카메라 거리를 늘린다(game.modZoom).
  camDistMult(x, z) {
    const Z = P.zoom;
    if (!(x >= Z.x0 && x <= Z.x1 && z >= Z.z0 && z <= Z.z1)) return 1;
    // 세로 화면(game.view.k: 1이 폰 세로)일수록 멀리. 가로 화면은 그대로 넉넉하다
    const v = this.game.view;
    const k = v && Number.isFinite(v.k) ? v.k : 1;
    return 1 + (Z.k - 1) * k;
  }

  // 화면 동쪽 끝을 동쪽 손님 앞(구경 무리)까지
  cameraBounds(cb) {
    cb.x1 = Math.max(cb.x1, P.crowd.x0);
  }

  // 왕의 길: 다리 얼음길과 같은 빠르기
  laneMult(x, z) {
    const R = P.road;
    return x >= R.x0 && x <= R.x1 && z >= R.z0 && z <= R.z1 ? ECON.kingdom.bridgeSpeed : 1;
  }

  busy() {
    return !!this.partyTime && this.partyTime.live;
  }

  chips() {
    const d = this.partyTime;
    const text = d ? d.statusText() : null;
    if (!text) return [];
    return [{ text, warn: d.state === 'warn' || (d.state === 'live' && d.tLeft < 12) }];
  }

  // 든 것을 가져갈 곳: 김밥은 북 팔, 모둠은 자리가 더 많은 모둠 창. 구이·초밥은 접시대가 받으면 접시대(접시대 전 구이는 game에 맡긴다)
  handsSpot(kind) {
    if (kind === 'kimbap') return this.units.A ? this.units.A.stand : null;
    if (kind === 'moduum') return this.moduumStand();
    if ((kind === 'sushi' || kind === 'gui') && this.table && !this.table.ins[kind].full) return P.table.inStand;
    // 남 팔이 모둠 창이면 구이를 받는 곳은 접시대뿐이다(꽉 찼어도 비는 대로 받는다)
    if (kind === 'gui' && this.dModuum && this.table) return P.table.inStand;
    return null;
  }

  // 모둠을 들고 갈 창의 서는 자리(열린 모둠 창 가운데 자리가 더 많은 쪽). 없으면 null
  moduumStand() {
    let best = null;
    let room = -1;
    for (const f of this.faces()) {
      if (!this.moduumFace(f.key) || !this.faceOpen(f.key)) continue;
      const sp = f.shop.stacks.moduum.space();
      if (sp > room) {
        best = f.key === 'M' ? this.M.shop.stand : this.units.D.stand;
        room = sp;
      }
    }
    return best;
  }

  // ── 안내 ──
  say(slot, key, text, at, ratio = undefined) {
    const o = this.says[slot] || (this.says[slot] = {});
    o.key = key;
    o.text = text;
    o.at = at;
    o.ratio = ratio;
    return o;
  }

  // 파티 타임이 와 있으면: 모둠을 만들어 모둠 창으로
  eventStep() {
    const d = this.partyTime;
    if (!d || !d.live) return null;
    const g = this.game;
    const at = this.liveStep();
    const L = this.eventLine;
    const sec = Math.ceil(d.tLeft);
    const got = d.got();
    if (L.got !== got || L.need !== d.need || L.sec !== sec || L.at !== at) {
      L.got = got;
      L.need = d.need;
      L.sec = sec;
      L.at = at;
      L.text = d.state === 'warn' ? this.warnText(d, at) : `파티 타임 모둠 ${got}/${d.need} · ${at ? at.text : '모둠 창을 채워요'}`;
    }
    // 첫 파티는 큰 글씨 첫 안내(pt4: stages.js TEACH6)
    const st = g.stats;
    const key = (st.parties || 0) + (st.partiesMissed || 0) > 0 ? 'party' : 'pt4';
    return this.say('event', key, L.text, at ? at.at : P.fold.M.stand, got / Math.max(1, d.need));
  }

  // 파티가 와 있을 때 갈 곳: { text, at } | null. 장인 뒤 파티는 파도 동안 새로 차린 판만 세므로 미리 쌓은 모둠으로는 못 이긴다:
  // 예고에는 접시대 구이 칸을 채워 두게 하고, 파도에는 재료가 비어도 '모둠 창을 채워요' 대신 접시대 발판으로 부른다
  liveStep() {
    const d = this.partyTime;
    const T = this.table;
    if (!d || !d.fresh || !T) return this.makeStep();
    const g = this.game;
    const warn = d.state === 'warn';
    if (warn && !T.ins.gui.full) return { text: '접시대에 구이를 채워요', at: g.player.carry.countOf('gui') > 0 ? P.table.inStand : KITCHEN.grill.outStand };
    const step = warn ? null : this.makeStep();
    if (step) return step;
    const M = g.market;
    if (T.ins.sushi.count + (this.rail?.items.length || 0) < E.platter.sushi && M?.sushi?.in.count === 0) {
      const h = M.worker3;
      if (h?.sink?.key !== M.sushi.in || !h.carry.countOf('steak')) {
        const at = g.player.carry.countOf('steak') > 0 ? MARKET.sushi.inStand : M.steakSource().stand;
        return { text: '초밥 바 재료 칸에 스테이크를', at };
      }
    }
    const spot = [P.table.spot.x, P.table.spot.z];
    return { text: warn ? '접시대 발판에서 기다려요' : '접시대 발판에서 재료를 기다려요', at: spot };
  }

  // 예고 줄: 장인 뒤 파티는 남은 초와 할 일, 그 전에는 바라는 수
  warnText(d, at) {
    return d.fresh && at ? `파티 ${Math.ceil(d.tLeft)}초 전 · ${at.text}` : `파티 손님이 와요 · 모둠 ${d.need}판`;
  }

  // 파티 시계가 다 됐는데 못 여는 까닭 한 줄(PartyTime.waitWhy): { text, at } | null
  waitLine() {
    const w = this.partyTime ? this.partyTime.waitWhy() : null;
    if (!w) return null;
    if (w === 'idle') return { text: '움직이면 파티 타임', at: null };
    if (w.busy === 'guest') return { text: '배웅 고래가 지나가면 파티', at: null };
    return { text: `${withSubj(EVENT_NAMES[w.busy] || '큰 사건')} 끝나면 파티`, at: null };
  }

  // 모둠을 만들러 갈 곳(손에 든 것부터): { text, at } | null
  makeStep() {
    const g = this.game;
    const T = this.table;
    if (!T) return null;
    const c = g.player.carry;
    if (c.countOf('moduum') > 0) return { text: '모둠을 모둠 창에', at: this.moduumStand() || P.table.outStand };
    if ((c.countOf('gui') > 0 && !T.ins.gui.full) || (c.countOf('sushi') > 0 && !T.ins.sushi.full)) return { text: '접시대에 올려요', at: P.table.inStand };
    if (!T.master && T.ready()) return { text: '접시대 발판에 서요', at: [P.table.spot.x, P.table.spot.z] };
    if (this.partyTime && this.partyTime.hands && (T.ready() || T.state === 'press')) return { text: '접시대 발판에 서서 장인을 거들어요', at: [P.table.spot.x, P.table.spot.z] };
    const K = g.kitchen;
    if (T.ins.gui.count < E.platter.gui && K && K.grill.out.count > 0) return { text: '그릴에서 구이를 들어요', at: KITCHEN.grill.outStand };
    return null;
  }

  // 김밥을 만들러 갈 곳(손에 든 것부터): { text, at } | null
  rollStep() {
    const R = this.roller;
    if (!R) return null;
    const g = this.game;
    const c = g.player.carry;
    if (c.countOf('kimbap') > 0) return { text: '김밥을 북쪽 김밥 창에', at: this.units.A ? this.units.A.stand : null };
    if (c.countOf('steak') > 0 && !R.ins.steak.full) return { text: '스테이크를 말이대에', at: P.roller.inStand };
    if (!R.master && (R.ready() || R.state === 'press')) return { text: '말이대 발판에 서요', at: [P.roller.spot.x, P.roller.spot.z] };
    if (R.ins.steak.count < E.roller.per && g.lines[0]) return { text: '스테이크 → 말이대', at: g.lines[0].source.stand };
    return null;
  }

  // 왕의 파티 조건 안내(game.needsTarget이 부른다): 세 조건을 한 줄에, 화살표는 가장 덜 찬 조건의 할 일로
  finaleNeeds(n) {
    if (n !== PARTY_NEEDS && !(n && n.parties !== undefined && n.moduum !== undefined)) return null;
    const g = this.game;
    if (this.partyTime && this.partyTime.live) {
      const m = this.partyTime.fresh ? this.liveStep() : null;
      if (m) return this.say('need', null, `파티 타임! ${m.text}`, m.at);
      return this.say('need', null, '파티 타임! 모둠을 모둠 창에', this.moduumStand());
    }
    const have = (k) => Math.min(g.needValue(k, n), n[k]);
    const left = [
      ['moduum', '모둠'],
      ['parties', '대성공'],
      ['royals', '왕실 행차'],
    ].filter(([k]) => n[k] > 0 && have(k) < n[k]);
    if (!left.length) return null;
    const counts = left.map(([k, w]) => `${w} ${have(k)}/${n[k]}`).join(left.length > 2 ? '·' : ' · ');
    const text = left.length === 1 ? `왕의 파티 준비 · ${counts}` : counts;
    // 가장 덜 찬 조건(채운 몫이 가장 작은 것)
    let worst = left[0][0];
    for (const [k] of left) if (have(k) / n[k] < have(worst) / n[worst]) worst = k;
    if (worst === 'moduum') {
      const m = this.makeStep();
      return this.say('need', null, text, m ? m.at : P.table.inStand);
    }
    if (worst === 'royals') {
      const royal = g.royalStep();
      return this.say('need', null, royal?.key === 'royalPrep' ? royal.text : text, royal?.at || null);
    }
    if (!this.partyTime) return g.stepPointer ? g.stepPointer('partytime', text) : this.say('need', null, text, null);
    return this.say('need', null, text, this.waitLine()?.at ?? null);
  }

  // 할 일 줄(game.readTodos가 0.25초마다 읽는다. 읽기만 한다): 막힌 것·지금 할 만한 것만, 최대 3줄.
  // 파티가 와 있으면 그 줄, 말이대에 스테이크가 없으면 '스테이크 → 말이대', 접시대에 구이가 없고 그릴에 구이가 있으면 '그릴 구이 → 접시대', 그다음 파티 시계
  todo() {
    const g = this.game;
    const rows = [];
    const d = this.partyTime;
    if (d && d.live) {
      const m = this.liveStep();
      rows.push({ kind: 'moduum', text: d.state === 'warn' ? this.warnText(d, m) : `파티 타임 모둠 ${d.got()}/${d.need}`, at: m ? m.at : this.moduumStand(), ratio: d.got() / Math.max(1, d.need), state: 'event' });
    }
    const R = this.roller;
    const c = g.player.carry;
    // 일꾼이 말이대에 스테이크를 나르거나 김밥 쪽이 꽉 찼으면 막힌 게 아니다
    if (!g.unlocked.has('festgate') && R && R.ins.steak.count < E.roller.per && !this.crewHas('roll') && R.out.space() >= E.roller.out && this.dropRoom('kimbap') > 0) {
      const at = c.countOf('steak') > 0 ? P.roller.inStand : g.lines[0] ? g.lines[0].source.stand : P.roller.inStand;
      rows.push({ kind: 'steak', text: '스테이크 → 말이대', at, state: 'low' });
    }
    const T = this.table;
    const K = g.kitchen;
    if (!g.unlocked.has('festgate') && T && T.ins.gui.count < E.platter.gui && !this.crewHas('plate') && T.out.space() > 0 && K && K.grill.out.count > 0) {
      const at = c.countOf('gui') > 0 ? P.table.inStand : KITCHEN.grill.outStand;
      rows.push({ kind: 'gui', text: '그릴 구이 → 접시대', at, state: 'low' });
    }
    if (d && !d.retired && d.state === 'off' && Number.isFinite(d.t)) {
      // 시계가 붙잡혀 있으면 까닭을(마당 밖이면 화살표도 마당으로), 아니면 남은 시간을
      const wl = this.waitLine();
      rows.push(wl ? { kind: 'moduum', text: wl.text, at: wl.at, state: 'run' } : { kind: 'moduum', text: `파티 ${clock(d.dueIn() + W.warn)} 뒤`, state: 'run' });
    }
    return rows.slice(0, 3);
  }

  // 첫 안내: party1 말이대(스테이크 넣기 → 발판) · party2 접시대(뜰 때 알림)
  // 문 뒤 첫 1분(stages.js DOOR_TEACH)은 살 수 있는 패드가 있어도 이 안내가 먼저다(must): 첫 줄(TEXT_PARTY.first)과 화살표가 말이대 사슬
  teach() {
    const g = this.game;
    const R = this.roller;
    if (!R) return null;
    // 문 뒤 다른 4단계 설비를 하나라도 샀으면 첫 1분 안내가 패드 안내를 막지 않는다(사 가며 앞서 나간 플레이어).
    // 모둠 접시대를 샀으면 말이대 첫 안내는 끝낸다(접시대 안내 pt2가 잇는다): 지나간 일을 큰 글씨로 붙잡고 있지 않게
    const moved = UNLOCKS_LATER.some((id) => g.unlocked.has(id));
    this.mustNow = !moved && this.doorAge() < DOOR_TEACH.money;
    if (!g.firsts.has('pt1')) {
      if (R.made > 0 || R.master || g.unlocked.has('platter')) g.firsts.add('pt1');
      else return this.teachRoller();
    }
    // pt2: 모둠 접시대(구이·초밥을 올리고 발판)
    const T = this.table;
    if (T && !g.firsts.has('pt2')) {
      if (T.made > 0 || T.master) g.firsts.add('pt2');
      else {
        const p = g.player;
        const here = p.x >= 6.8 && p.x <= 10.6 && p.z >= 0.6 && p.z <= 4.6;
        if (T.ready() || T.state === 'press') return this.teachSay('pt2', '접시대 발판에 서서 모둠을 차려요', [P.table.spot.x, P.table.spot.z], here);
        const m = this.makeStep();
        return this.teachSay('pt2', TEXT_PARTY.folded, m ? m.at : P.table.inStand, here);
      }
    }
    return null;
  }

  teachRoller() {
    const g = this.game;
    const R = this.roller;
    const p = g.player;
    const here = p.x >= 3.8 && p.x <= 7.5 && p.z >= 2.2 && p.z <= 6.5;
    const c = p.carry;
    // 문 뒤 DOOR_TEACH.first초는 첫 줄을 지킨다(마당 일꾼이 말이대에 스테이크를 먼저 채워도)
    if (this.doorAge() >= DOOR_TEACH.first && (R.ins.steak.count > 0 || R.state === 'press')) return this.teachSay('pt1', '말이대 발판에 서서 김밥을 말아요', [P.roller.spot.x, P.roller.spot.z], here);
    const at = c.countOf('steak') > 0 ? P.roller.inStand : g.lines[0] ? g.lines[0].source.stand : P.roller.inStand;
    return this.teachSay('pt1', stageByKey('party').first, at, here);
  }

  teachSay(key, text, at, here) {
    const o = this.says[key] || (this.says[key] = { key });
    o.text = text;
    o.at = at;
    o.here = here;
    o.must = !!this.mustNow;
    return o;
  }

  // 봇: autopilot.js가 부르는 botIntents
  // urgent: 파티 타임이면 모둠 사슬. carry: 든 김밥·모둠·구이·초밥·스테이크를 어디로. work: 빈손 손일(발판 → 꺼내기 → 재료 나르기)
  botIntents(bot, phase, kind, full) {
    if (!full) return null;
    const at = ([x, z], why) => ({ x, z, why });
    const R = this.roller;
    const T = this.table;
    const press = kind === 'kimbap' ? R : kind === 'moduum' ? T : null;
    const mStand = kind === 'moduum' ? this.moduumStand() : null;
    if (phase === 'urgent') {
      if (!this.partyTime || !this.partyTime.live) return null;
      if (kind === 'moduum' && mStand && this.dropRoom('moduum') > this.handKeep('moduum')) return at(mStand, 'partyM');
      if (press && press.back.canAccept(kind)) return at(press.back.stand, `${kind}Back`);
      if ((kind === 'gui' || kind === 'sushi') && T && !T.ins[kind].full) return at(P.table.inStand, 'partyIn');
      if (kind) return null;
      return this.workJob(bot, true);
    }
    if (phase === 'carry') {
      // 5·6단계 모듈이 집게 한 것(여객선·손님 배·축제 썰매·연회 코스·시식회)은 그 모듈이 나른다
      if (bot.intent && FOREIGN_INTENTS.has(bot.intent)) return null;
      // 내려놓을 곳보다 많이 들었으면 꺼내는 칸에 되돌린다(Press.back: 사람처럼)
      if (press && press.back.canAccept(kind)) return at(press.back.stand, `${kind}Back`);
      if (kind === 'kimbap') return this.units.A.shop.canAccept(kind) ? at(this.units.A.stand, 'partyKimbap') : null;
      // 열린 모둠 창(6단계 문 뒤 동쪽은 닫힌다: 남 팔 둘째 창이나 연회 쪽 축제 모듈에 맡긴다)
      if (kind === 'moduum') return mStand && this.dropRoom('moduum') > this.handKeep('moduum') ? at(mStand, 'partyM') : null;
      if (kind === 'steak' && bot.intent === 'roller' && R && !R.ins.steak.full) return at(P.roller.inStand, 'partyRoll');
      if ((kind === 'gui' || kind === 'sushi') && bot.intent === 'plate' && T && !T.ins[kind].full) return at(P.table.inStand, 'partyIn');
      return null;
    }
    if (phase === 'work') {
      if (kind) return null;
      return this.workJob(bot, false);
    }
    return null;
  }

  // 손으로 집어 갈 몫: 지금 열린 손 주문(주문 썰매, 5단계 손님 배·여객선, 6단계 축제 썰매·시식회)이 바라는 이 종류 수.
  // 하나라도 열려 있으면 적어도 handKeep.min. 김밥 말이대·모둠 접시대 꺼내는 칸은 이만큼 남기고 창으로 미끄러뜨린다(다른 모듈도 쓴다)
  handKeep(kind) {
    // 받아 갈 곳(setOutlet)이 있는 종류는 꺼내는 칸이 더 집는 곳이 아니다(6단계: 모둠은 연회 차림대로 다 미끄러진다)
    if (this.outlets && this.outlets[kind]) return 0;
    const g = this.game;
    let n = 0;
    let open = false;
    const add = (v) => {
      const k = Math.max(0, v || 0);
      if (k > 0) open = true;
      n += k;
    };
    if (g.orders && g.orders.left) add(g.orders.left(kind));
    add(g.kingdom?.royal?.owed(kind));
    const N = g.mods && g.mods.nation;
    if (N) {
      // 손님 배는 예고 때 주문이 정해진다: 예고 동안에도 그 몫을 꺼내는 칸에 남긴다(nation.steakKeep과 같다)
      if (N.fleet && N.fleet.owed) add(N.fleet.owed(kind));
    }
    const F = g.mods && g.mods.fest;
    if (F && F.tastingWants && F.tastingWants(kind)) add(1);
    return open ? Math.max(E.handKeep.min, n) : 0;
  }

  // 봇: 여러 종류를 들었을 때 먼저 내려놓을 급한 4단계 물건(autopilot.urgentKind). 파티 타임(예고·파도)의 모둠
  urgentKind(carry) {
    if (!carry) return null;
    if (this.partyTime && this.partyTime.live && this.moduumStand() && carry.countOf('moduum') > 0) return 'moduum';
    return null;
  }

  workJob(bot, rush) {
    const g = this.game;
    const at = ([x, z], why) => ({ x, z, why });
    const pick = (intent, kind, src, why) => bot.startPick(intent, kind, src, why);
    const R = this.roller;
    const T = this.table;
    // 접시대 발판(장인 전): 재료가 다 있으면
    if (T && (!T.master || (this.partyTime && this.partyTime.hands)) && (T.ready() || T.state === 'press') && T.out.space() > 0) return at([P.table.spot.x, P.table.spot.z], 'partyPress');
    // 구이를 접시대로(일꾼이 접시대 일을 맡기 전): 그릴 출구에 구이가 있고 접시대 구이 칸이 비었으면
    const K = g.kitchen;
    if (T && !this.crewHas('plate') && T.ins.gui.count < 2 && K && K.grill.out.count >= (rush ? 1 : 2)) return pick('plate', 'gui', { kind: 'gui', zone: ZONES.grillOut, stack: K.grill.out, stand: KITCHEN.grill.outStand }, 'partyGui');
    if (rush) return null;
    // 말이대 발판(장인 전)
    if (R && !R.master && (R.ready() || R.state === 'press') && R.out.space() >= E.roller.out) return at([P.roller.spot.x, P.roller.spot.z], 'partyRollPress');
    // 스테이크를 말이대로(일꾼이 말이대 일을 맡기 전): 1번 더미에서
    if (R && !this.crewHas('roll') && R.ins.steak.space() >= 6) {
      const l = g.lines[0];
      if (l && l.source.stack.count >= 8) return pick('roller', 'steak', l.source, 'partySteak');
    }
    return null;
  }

  pickWant(pk, cap) {
    switch (pk.intent) {
      case 'roller':
        return this.roller ? Math.min(cap, this.roller.ins.steak.space()) : 0;
      case 'plate':
        return this.table ? Math.min(cap, this.table.ins.gui.space()) : 0;
      default:
        return undefined;
    }
  }

  navSpots() {
    const out = [
      { name: 'party roller in', x: P.roller.inStand[0], z: P.roller.inStand[1], ch: 'm' },
      { name: 'party roller spot', x: P.roller.spot.x, z: P.roller.spot.z, ch: 'm' },
      { name: 'party A', x: this.units.A ? this.units.A.stand[0] : 0, z: this.units.A ? this.units.A.stand[1] : 0, ch: 'm' },
    ];
    if (this.table) out.push({ name: 'party table in', x: P.table.inStand[0], z: P.table.inStand[1], ch: 'm' }, { name: 'party table spot', x: P.table.spot.x, z: P.table.spot.z, ch: 'm' });
    out.push({ name: 'party steak overflow cash', x: P.cash.overflow[0], z: P.cash.overflow[1], r: P.cashR, ch: 'C' });
    if (this.M) out.push({ name: 'party M cash', x: P.cash.M[0], z: P.cash.M[1], r: 0.8, ch: 'C' });
    return out;
  }

  // 6단계 문 뒤 닫힌 동쪽 창(모둠 창 M · 옛 B 고래 스테이크 창)에 남은 요리는 연회 차림대 쟁반으로(넘쳐도 받는다).
  // 차림대가 없으면 모둠은 남 팔 모둠 창으로, 그래도 못 두면 버린다(새 돈을 만들지 않는다). 몇 번 불러도 같다
  drainEast() {
    const g = this.game;
    const F = g.mods && g.mods.fest;
    const S = F && F.station;
    const Dm = this.dModuum && this.units.D && this.units.D.shop.stacks.moduum;
    const list = [
      [this.M && this.M.shop.stacks.moduum, 'moduum'],
      [this.units.B && this.units.B.shop.stacks.whalesteak, 'whalesteak'],
    ];
    for (const [st, kind] of list) {
      while (st && st.count) {
        const m = st.take();
        g.scene.attach(m);
        m.visible = true;
        if (S && S.trays[kind]) S.back(m);
        else if (kind === 'moduum' && Dm && !Dm.full) Dm.add(m, { instant: true });
        else g.pools.release(m);
      }
    }
  }

  // ── 문부터 쉬는 옛 장사 정리(산 순간 · 남 팔이 모둠 창이 될 때 · 불러온 판의 끝: 몇 번 불러도 같다) ──
  // 북 팔은 김밥만, 옛 B는 쉰다: 꼬치를 굽던 화로를 걷고 진열대의 꼬치는 1번 더미 스테이크로(상한까지, 넘치면 버린다).
  // 덮밥 솥은 쉰다(Kitchen.retirePot): 솥 받침의 구이는 그릴 꺼내는 칸으로, 덮밥(솥 선반·남 팔 창구)은 바탕값으로 옛 B 돈다발에 판다.
  // 남 팔이 모둠 창이면 창구의 구이는 접시대 구이 칸으로(넘치면 그릴 꺼내는 칸, 그래도 넘치면 바탕값으로). 새 돈을 만들지 않는다.
  // restoring: 불러오는 길(restore)이면 덮밥 말고는 팔지 않는다(저장이 일꾼 품을 솥·더미·옛 진열대에 접어 둔 몫이라 팔면 다시 열 때마다
  // 돈이 생긴다). 스테이크·꼬치는 1번 줄 밀린 몫(backlog)의 스테이크로, 구이는 접시대·그릴 칸으로, 자리가 없으면 버린다. 덮밥은 옛 저장에만
  // 남는 물건이라 바탕값으로 판다. 일꾼이 든 구이도 그대로 둔다(접시 일이 이어 나른다)
  retireOld(restoring = false) {
    const g = this.game;
    const heap = g.lines[0] && g.lines[0].laser && g.lines[0].laser.heap;
    const tb = g.tables[1] || g.tables[0];
    const pile = tb && tb.cash;
    const at = _q.set(P.cashB[0], DECK_Y + 1.2, P.cashB[1]);
    // 바탕값(강화 배율 없이): 꼬치·스테이크·구이·덮밥
    const base = (m) => {
      const k = m.userData.kind;
      const gold = !!m.userData.gold;
      if (k === 'skewer') return ECON.skewer.price * (gold ? ECON.skewer.goldMult : 1);
      if (k === 'steak') return ECON.steakPrice * (gold ? ECON.goldMult : 1);
      const E2 = k === 'gui' ? ECON.gui : ECON.jeon;
      return E2.price * (gold ? E2.goldMult : 1);
    };
    const line0 = g.lines[0];
    const park = (m) => {
      const k = m.userData.kind;
      if (k === 'gui') {
        const st = [this.table && this.table.ins.gui, g.kitchen && g.kitchen.grill.out].find((x) => x && !x.full);
        if (st) return st.add(m, { instant: true });
      } else if (line0 && line0.backlog.length < 1200) line0.backlog.push(m.userData.gold ? 1 : 0); // game.js BACKLOG_MAX
      g.pools.release(m);
    };
    const sell = (m) => {
      const k = m.userData.kind;
      if (restoring && k !== 'jeon') return park(m);
      const v = Math.round(base(m));
      g.pools.release(m);
      if (v > 0 && pile) pile.addBill(v, at, 0, true, true);
    };
    // 꼬치·스테이크는 1번 더미 스테이크로(빈자리만큼), 자리가 없으면 바탕값으로 판다
    const toHeap = (st) => {
      while (st && st.count) {
        const m = st.take();
        if (!heap || heap.full) {
          sell(m);
          continue;
        }
        const gold = m.userData.gold ? 1 : 0;
        g.pools.release(m);
        heap.refill([gold], 'steak');
      }
    };
    for (const key of ['A', 'B']) {
      const u = this.units[key];
      if (!u || !u.tb) continue;
      const sh = u.shop;
      sh.convert = null;
      if (key === 'A') sh.kinds = ['kimbap'];
      if (u.tb.trough) {
        u.tb.trough.root.removeFromParent();
        u.tb.trough = null;
      }
      for (const [k, st] of Object.entries(sh.stacks)) if (k === 'skewer' || k === 'steak') toHeap(st);
    }
    const K = g.kitchen;
    if (!K) return;
    const give = (m, ...stacks) => {
      const st = stacks.find((s) => s && !s.full);
      if (!st) return sell(m);
      st.add(m, { instant: true });
    };
    const fresh = !restoring && !!(K.pot && !K.pot.retired);
    const leftovers = K.retirePot ? K.retirePot() : [];
    for (const m of leftovers) (m.userData.kind === 'gui' ? give(m, K.grill.out) : sell(m));
    const C = K.counter;
    while (C.stacks.jeon.count) sell(C.stacks.jeon.take());
    // 덮밥 일꾼이 들고 가던 덮밥도, 플레이어가 든 덮밥도(받는 곳이 없다)
    for (const c of [K.server && K.server.carry, K.bowl && K.bowl.carry, g.player && g.player.carry]) while (c && c.countOf('jeon')) sell(c.takeKind('jeon'));
    // 솥으로 가던 덮밥 일꾼의 구이는 그릴 꺼내는 칸으로(솥은 더 받지 않는다)
    if (fresh && K.bowl) while (K.bowl.carry.countOf('gui')) give(K.bowl.carry.takeKind('gui'), K.grill.out);
    if (this.dModuum) while (C.stacks.gui.count) give(C.stacks.gui.take(), this.table && this.table.ins.gui, K.grill.out);
    C.shop.kinds = this.dModuum ? ['moduum'] : ['gui'];
  }

  // 문을 살 때 새 상한을 넘는 스테이크를 정리한다. 옛 저장의 초과분은 game.restore가 밀린 몫으로 받는다.
  capHeaps() {
    const g = this.game;
    for (const l of g.lines) {
      const h = l && l.laser && l.laser.heap;
      if (!h) continue;
      h.capacity = Math.min(h.capacity, E.heapCap);
      let value = 0;
      while (h.count > h.capacity) {
        const m = h.take();
        if (!g.restoring) value += g.steakOverflowValue(m.userData.gold);
        g.pools.release(m);
      }
      this.sellSteakOverflow(value);
    }
  }

  sellSteakOverflow(value) {
    if (!(value > 0)) return;
    const pile = this.overflowCash;
    quiet(() => pile.addBill(value, pile.group.position, 0, true));
    this.game.addRevenue(value);
  }

  // ── 저장 ──
  serialize() {
    const out = { v: 1, cash: this.overflowCash.serialize() };
    out.roller = this.roller ? this.roller.serialize() : null;
    out.table = this.table ? this.table.serialize() : null;
    // 나르던 완성품은 꺼내는 칸으로, 계산한 것으로 처리하지 않는다.
    for (const [label, kind, press] of [['worker2', 'kimbap', out.roller], ['bowl', 'moduum', out.table]]) {
      if (!press) continue;
      const carry = this.game.crew.get(label)?.carry;
      for (const m of carry?.items || []) if (m.userData.kind === kind) press.out.push(m.userData.gold ? 1 : 0);
    }
    const shelfOf = (sh, kind) => {
      const flags = sh.stacks[kind]?.goldFlags() || [];
      for (const c of sh.queue) for (const m of c.basket.items) if (m.userData.kind === kind) flags.push(m.userData.gold ? 1 : 0);
      return flags;
    };
    const A = this.units.A && this.units.A.shop;
    if (A) out.A = { kimbap: shelfOf(A, 'kimbap') };
    const B = this.units.B && this.units.B.shop;
    if (B?.stacks.whalesteak) out.Bw = shelfOf(B, 'whalesteak');
    if (this.M) out.M = { stack: shelfOf(this.M.shop, 'moduum'), cash: this.M.cash.serialize() };
    if (this.dModuum) out.D = shelfOf(this.units.D.shop, 'moduum');
    if (this.rail) out.rail = this.rail.goldFlags();
    if (this.boat) out.boat = { hold: this.boat.hold };
    if (this.partyTime) out.wave = this.partyTime.serialize();
    // 장인 곁 일꾼 품(받는 곳으로)
    if (this.faceHands) out.hands = this.faceHands.map((h) => [h.carry.kind || null, h.carry.goldFlags()]);
    out.stats = {};
    for (const k of ['kimbap', 'kimbapMade', 'moduum', 'moduumMade', 'parties', 'partiesMissed', 'partyRevenue']) out.stats[k] = this.game.stats[k] || 0;
    return out;
  }

  // 꾸밈은 저장 칸이 없다: 끝 패드에 낸 돈(game.finaleStepOf)으로 다시 세운다(game이 패드 돈을 채운 뒤에 부른다).
  // 옛 저장(없앤 해금): 냉동 창고 재고는 1번 더미 스테이크로(상한까지), 북 팔 초밥은 접시대 초밥 칸 → 시장 초밥 바 진열대로(넘치면 버린다).
  // 끝에 retireOld로 game이 채운 옛 꼬치·덮밥을 정리한다
  restore(d) {
    const g = this.game;
    const k = g.finaleStepOf('kingparty');
    if (k > 0) this.buildDeco(k, false);
    if (d && typeof d === 'object') this.restoreData(d);
    this.capHeaps();
    this.retireOld(true);
    if (this.eastRetired) this.drainEast();
  }

  restoreData(d) {
    const g = this.game;
    // 게임 저장이 이미 채운 통계와 비교해 큰 값을 쓴다. kimbapMade·moduumMade는 여기서만 저장된다.
    const S = d.stats && typeof d.stats === 'object' ? d.stats : {};
    for (const key of ['kimbap', 'kimbapMade', 'moduum', 'moduumMade', 'parties', 'partiesMissed', 'partyRevenue']) {
      const v = finiteNum(S[key]);
      if (v >= 0 && v < 1e13) g.stats[key] = Math.max(g.stats[key] || 0, key === 'partyRevenue' ? v : Math.floor(v));
    }
    if (d.cash !== undefined) this.overflowCash.restore(d.cash);
    if (this.roller) this.roller.restore(d.roller);
    if (this.table) this.table.restore(d.table);
    const A = this.units.A && this.units.A.shop;
    if (A && d.A && typeof d.A === 'object') {
      if (A.stacks.kimbap) A.stacks.kimbap.refill(asList(d.A.kimbap).slice(0, A.stacks.kimbap.capacity + 8), 'kimbap', 8);
      // 옛 북 팔 초밥 칸
      const sushi = asList(d.A.sushi).slice(0, 64);
      for (const st of [this.table && this.table.ins.sushi, g.market && g.market.sushi && g.market.sushi.shop.stack]) {
        if (!st || !sushi.length) continue;
        const n0 = st.count;
        st.refill(sushi, 'sushi');
        sushi.splice(0, st.count - n0);
      }
    }
    const Bw = this.units.B && this.units.B.shop.stacks.whalesteak;
    if (Bw && Array.isArray(d.Bw)) Bw.refill(d.Bw.slice(0, Bw.capacity + 8), 'whalesteak', 8);
    if (this.M && d.M && typeof d.M === 'object') {
      this.M.stack.refill(asList(d.M.stack).slice(0, this.M.stack.capacity + 12), 'moduum', 12);
      if (d.M.cash !== undefined) this.M.cash.restore(d.M.cash);
    }
    const Dm = this.dModuum && this.units.D.shop.stacks.moduum;
    if (Dm && Array.isArray(d.D)) Dm.refill(d.D.slice(0, Dm.capacity + 12), 'moduum', 12);
    // 레일 위 접시는 모둠 접시대 초밥 칸으로(넘치면 버린다)
    if (this.rail && this.table && Array.isArray(d.rail)) this.table.ins.sushi.refill(d.rail.slice(0, E.rail.maxParty), 'sushi', 16);
    // 옛 냉동 창고(없앤 해금): 창고·꺼내는 칸의 스테이크를 1번 더미로(상한까지)
    const heap = g.lines[0] && g.lines[0].laser && g.lines[0].laser.heap;
    if (heap && d.store && typeof d.store === 'object') {
      const stock = Math.max(0, Math.min(E.heapCap, Math.floor(finiteNum(d.store.stock)) || 0));
      const gold = Math.max(0, Math.min(stock, Math.floor(finiteNum(d.store.gold)) || 0));
      const list = [...asList(d.store.tray).slice(0, E.heapCap), ...Array.from({ length: stock }, (_, i) => (i < gold ? 1 : 0))];
      heap.refill(list.slice(0, heap.space()), 'steak');
    }
    if (this.boat && d.boat && typeof d.boat === 'object') {
      const h = Math.floor(finiteNum(d.boat.hold));
      if (h >= 0) this.boat.hold = Math.min(E.trawler.cap, h);
    }
    if (this.partyTime) this.partyTime.restore(d.wave);
    // 6단계 문 뒤에는 파티 타임이 오지 않는다(retired). 불러온 시계도 멈춘다
    if (this.partyTime && this.eastRetired) this.partyTime.t = Infinity;
    // 장인 곁 일꾼(옛 면 일꾼) 품: 말이대(스테이크)·접시대(구이)
    if (Array.isArray(d.hands)) {
      for (const [kind, flags] of d.hands.filter(Array.isArray)) {
        if (kind === 'steak' && this.roller) this.roller.ins.steak.refill(asList(flags).slice(0, 12), 'steak', 12);
        if (kind === 'gui' && this.table) this.table.ins.gui.refill(asList(flags).slice(0, 12), 'gui', 12);
      }
    }
  }
}

registerStage('party', Party);
