// 판매대 + 울타리 밖에 줄 서는 손님들. 식당 창구(구이를 사는 손님과 덮밥을 사는 미식가)도 같은 가게다.
// 판매대 A·B는 스테이크만 판다. 세 줄로 나눠 서면 세로 폰에서도 더 많은 손님이 보인다(queue.lanes).
// 줄마다 맨 앞 손님이 집고, 한 사람이 집는 박자는 줄 수만큼 늦춰 한 줄일 때와 같은 빠르기로 판다.
// 식당 창구의 scan은 한 줄을 전제로 미식가를 건너뛰어 받는다.
import * as THREE from 'three';
import { DECK_Y } from './config.js';
import { Stack, layouts } from './stack.js';
import { ICON } from './ui.js';
import { STEAK_H } from './art/items.js';
import { Lean } from './player.js';
import { HEAD_TOP } from './art/survivor.js';

const _p = new THREE.Vector3();
const val = (v) => (typeof v === 'function' ? v() : v);

let NEXT_ID = 1;

class Customer {
  // avatar는 가게가 미리 만든다(인스턴스 묶음이 꽉 차면 손님을 아예 만들지 않으려고)
  constructor(shop, avatar, gourmet = false) {
    const g = shop.game;
    const cfg = shop.cfg;
    this.id = NEXT_ID++;
    this.avatar = avatar;
    this.root = this.avatar.root;
    // 줄이 서는 쪽(sx: 동쪽 +1, 서쪽 -1) 바깥으로 흩어져 나타나 카운터 쪽을 본다
    const sx = shop.sx;
    this.root.position.set(cfg.spawn[0] + sx * Math.random() * (cfg.spawnSpread ?? 2), DECK_Y, cfg.spawn[1] + (Math.random() - 0.5) * 0.4);
    this.root.rotation.y = -sx * (Math.PI / 2);
    g.scene.add(this.root);
    // 무엇을 몇 개 사러 왔나: 미식가는 덮밥 한 그릇, 나머지 손님은 가게의 첫 종류
    this.gourmet = gourmet;
    if (gourmet) {
      this.kind = cfg.gourmet.kind;
      // 4단계부터는 미식가가 여러 그릇을 산다(gourmet.want: [적어도, 많아야]). 그 전에는 한 그릇이고 난수를 뽑지 않는다
      const gw = cfg.gourmet.want ? val(cfg.gourmet.want) : null;
      this.want = gw ? gw[0] + Math.floor(Math.random() * (gw[1] - gw[0] + 1)) : 1;
      this.asked = this.want;
    } else {
      const sc = shop.customerCfg();
      // 여러 종류를 파는 창(4단계 북 팔: 꼬치·김밥·초밥, cfg.mix)은 손님마다 하나를 고른다(그 판매대만 난수를 하나 더 쓴다)
      this.kind = shop.cfg.mix ? shop.pickKind() : shop.kinds[0];
      // 설비 등급의 곱빼기(4단계는 TIERS_PARTY)를 더할 때 난수를 새로 뽑지 않아 1~3단계 난수 차례가 맞는다.
      this.want = sc.want[0] + Math.floor(Math.random() * (sc.want[1] - sc.want[0] + 1)) + (cfg.facility ? g.tierWant(cfg.facility) : 0);
    }
    this.got = 0;
    // 손님은 산 물건을 머리 위로 번쩍 들고 간다(머리 꼭대기 위에 탑으로 쌓는다). 요리도 스테이크와 두께가 같다
    this.avatar.carry.position.set(0, HEAD_TOP * this.avatar.size + STEAK_H / 2, 0.0);
    this.basket = new Stack(g, this.avatar.carry, layouts.tower(STEAK_H), 12);
    this.lean = new Lean(this.avatar.carry);
    this.maxSpeed = 2.4 + Math.random() * 0.6;
    this.speed = 0;
    this.entered = false;
    this.ready = false;
    // 여러 줄로 서는 가게: 선 줄, 그 줄의 맨 앞인지, 줄 뒤로 돌아 들어가는 길(Shop.spawn이 넣는다)
    this.lane = 0;
    this.front = false;
    this.steps = null;
    this.path = null;
    this.buyT = 0;
    this.payT = 0;
    this.happyT = 0;
    // 미식가: 자리에서 기다린 시간(인내심), 못 먹고 돌아가는 중인지
    this.waitT = 0;
    this.missed = false;
  }

  moveToward(x, z, dt) {
    const p = this.root.position;
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      this.speed = 0;
      return true;
    }
    const step = Math.min(d, this.maxSpeed * dt);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
    const yaw = Math.atan2(dx, dz);
    this.root.rotation.y += Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y)) * Math.min(1, dt * 10);
    this.speed = this.maxSpeed;
    return false;
  }

  faceYaw(yaw, dt) {
    this.root.rotation.y += Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y)) * Math.min(1, dt * 8);
  }
}

// cfg(판매대 A·B의 칸): id, model { root, anchor }, stackLayout, capacity, queue, approachZ, spawn, exit, cash, maxQueue, zone, stand
// 식당 창구가 더 넘기는 칸(모두 생략 가능):
//   queue.lanes / queue.laneGap: 줄 수(기본 1)와 줄 사이 거리. 여러 줄은 동서로 서는 줄(dir [±1, 0])에 scan 1일 때만 쓴다.
//     서쪽 줄(dir [-1, 0])은 줄 뒤·나가는 길·나타나는 자리가 서쪽으로 뒤집힌다(spawnSpread: 나타나는 자리가 흩어지는 폭, 기본 2)
//   kinds: 파는 종류(기본 ['steak']). 보통 손님은 kinds[0]을 산다
//   stacks: 종류별 진열 더미 { kind: Stack }(기본: stackLayout·capacity로 만든 더미 하나)
//   customer(): 손님 간격·살 개수 { interval, want }(기본 game.customerCfg())
//   facility: 설비 이름('stand'·'diner'·'sushi'). 그 설비 등급의 곱빼기(game.tierWant)만큼 보통 손님이 더 산다
//   price(item): 한 개 값(기본 game.priceOf)
//   gourmet: { kind, chance, max, reserve, patience, tip, active, onMissed(c) } 미식가(chance·active·max는 값이나 함수).
//     미식가는 줄에 max명까지 선다. 미식가가 오는 동안에는 줄의 reserve 자리(없으면 max)를 미식가 몫으로 떼어 둔다
//     (보통 손님은 maxQueue - reserve 명까지만 선다. 식당 창구는 덮밥 강화로 max가 늘어도 reserve는 바탕 2 그대로)
//   extra: { kind, chance, keep, seen(had, p) } 덮밥 손님. 보통 손님이 제 몫을 다 집은 뒤 진열대에 kind가 keep개 넘게 있으면
//     chance(값이나 함수)로 하나 더 집는다(keep개는 미식가 몫으로 늘 남는다). 값만 내고 팁은 없다. seen: 그 손님이 그때 덮밥을 볼 수 있었나와
//     확률(덮밥 강화 '1분 +$N' 기록, kitchen.js). 난수는 진열대에 keep개 넘게 있고 확률이 0보다 클 때만 굴린다
//   scan: 앞에서 몇 명까지 건너뛰며 받나(기본 1 = 맨 앞 손님만)
//   emptyText / emptyWarn / warnReady(): 물건이 떨어졌다는 말풍선 문구·기다린 초·띄워도 되는지
//   look(rnd, gourmet): 손님 생김새(null이면 보통 구경꾼 옷)
//   onPaid(c, total): 계산이 끝난 뒤(없으면 판매대처럼 stats.sold를 센다)
//   onStock(item): 진열대에 하나 올라간 뒤
//   (만든 뒤) setConvert(from, to, make): 받는 종류(from)를 진열 종류(to)로 바꿔 올린다(꼬치 판매대: 스테이크 → 꼬치)
// 4단계 파티 가판(party.js)이 더 넘기는 칸이다. 1~3단계 판매대는 쓰지 않는다.
//   mix(): [[종류, 몫], …] 보통 손님이 고르는 종류(진열대에 있는 종류 가운데 몫대로, 다 비었으면 몫대로)
//   windows(): 창 수(집는 박자를 창 수로 나눈다: 줄 수가 같아도 창이 둘이면 두 배로 판다)
//   queue.face: 줄에 선 손님이 보는 쪽(yaw, 없으면 줄의 반대쪽). via: 한 줄 가게의 손님이 오는 길에 거치는 자리
//   avatar(rnd, gourmet): 손님 생김새를 이 가게가 짓는다(파티 손님 묶음) · onSpawn(c): 손님을 세운 뒤
//   closed(): 새 손님을 받지 않는다(6단계 연회 상이 동쪽 줄 자리를 쓸 때) · floatMerge: '+$' 글을 이만큼(초)에 하나로 합친다
//   (만든 뒤) reconfigure(patch)는 가판을 밀거나 접을 때 쓴다. 줄에 있던 손님은 바꾸기 전 나가는 길로 돌려보낸다.
export class Shop {
  constructor(game, cfg) {
    this.game = game;
    this.cfg = cfg;
    this.kinds = cfg.kinds || ['steak'];
    this.stacks = cfg.stacks || { [this.kinds[0]]: new Stack(game, cfg.model.anchor, cfg.stackLayout, cfg.capacity) };
    // 판매대 코드(저장·일꾼)가 읽는 더미는 첫 종류의 더미다
    this.stack = this.stacks[this.kinds[0]];
    this.scan = cfg.scan || 1;
    this.lanes = (cfg.queue && cfg.queue.lanes) || 1;
    this.laneGap = (cfg.queue && cfg.queue.laneGap) || 0.92;
    // 줄이 서는 쪽: 동쪽(+1, 판매대·창구·초밥 바) 또는 서쪽(-1, 3단계 대뱃살 카운터: 손님이 궁전에서 온다)
    this.sx = cfg.queue && cfg.queue.dir && cfg.queue.dir[0] < 0 ? -1 : 1;
    if (this.lanes > 1 && this.scan !== 1) throw new Error(`가게 ${cfg.id}: 여러 줄은 건너뛰어 받기(scan)와 함께 쓸 수 없어요`);
    // 길이 줄의 어느 쪽에 있나(+1: 남쪽). 길에 붙은 줄의 손님은 곧장 길로 나가고, 안쪽 줄은 줄 사이 틈으로 빠져나간다
    this.roadSide = cfg.queue ? Math.sign(cfg.approachZ - cfg.queue.start[1]) || 1 : 1;
    this.queue = [];
    this.leaving = [];
    this.serving = null;
    this.spawnT = 0.8;
    this.emptyT = 0;
    this.kind = this.kinds[0];
    this.zone = cfg.zone;
    this.stand = cfg.stand;
    // { from, to, make(item) → 새 물건 }: 받는 종류를 진열 종류로 바꿔 올린다(없으면 받은 그대로)
    this.convert = null;
    // '+$' 합치기(floatMerge): 모은 돈과 시계
    this.floatSum = 0;
    this.floatT = 0;
    this.floatGold = false;
    this.floatTip = false;
  }

  // 여러 종류를 파는 창(cfg.mix): 진열대에 있는 종류 가운데 몫대로 하나(다 비었으면 몫대로). 몫이 0인 종류는 고르지 않는다
  pickKind() {
    const pairs = this.cfg.mix().filter(([k, w]) => w > 0 && this.stacks[k]);
    if (!pairs.length) return this.kinds[0];
    const stocked = pairs.filter(([k]) => this.stacks[k].count > 0);
    const list = stocked.length ? stocked : pairs;
    let sum = 0;
    for (const [, w] of list) sum += w;
    let x = Math.random() * sum;
    for (const [k, w] of list) {
      if (x < w) return k;
      x -= w;
    }
    return list[list.length - 1][0];
  }

  // 창 수(집는 박자를 나눈다). 없으면 1
  windows() {
    const w = this.cfg.windows ? Number(val(this.cfg.windows)) : 1;
    return w > 0 ? w : 1;
  }

  // 줄 자리·꼴을 바꾼다(4단계 가판이 밀리고 접힐 때). patch의 칸(queue·approachZ·spawn·exit·via·zone·stand·maxQueue·scan·windows)을 덮어쓰고
  // 줄 수·서는 쪽·길 쪽을 다시 센다. 손님은 바꾸기 전 나가는 길로 돌려보내고 집은 물건은 진열대로 돌린다.
  reconfigure(patch) {
    const old = this.cfg.exit;
    for (const c of this.queue) {
      while (c.basket.count) {
        const m = c.basket.take();
        const st = this.stacks[m.userData.kind];
        if (st && !st.full) st.add(m, { instant: true });
        else this.game.pools.release(m);
      }
      c.got = 0;
      c.happyT = 0;
      c.path = old.map(([x, z]) => [x, z]);
      this.leaving.push(c);
    }
    this.queue.length = 0;
    this.serving = null;
    Object.assign(this.cfg, patch);
    if (patch.zone) this.zone = patch.zone;
    if (patch.stand) this.stand = patch.stand;
    if (patch.scan !== undefined) this.scan = patch.scan || 1;
    const q = this.cfg.queue;
    this.lanes = (q && q.lanes) || 1;
    this.laneGap = (q && q.laneGap) || 0.92;
    this.sx = q && q.dir && q.dir[0] < 0 ? -1 : 1;
    this.roadSide = q ? Math.sign(this.cfg.approachZ - q.start[1]) || 1 : 1;
    this.laneCount = null;
    this.spawnT = 0.6;
  }

  // 판매대를 꼬치 판매대로: 진열대의 스테이크를 그 자리에서 꼬치로 바꾸고, 앞으로 올라오는 스테이크도 꼬치로 올린다.
  // 손님은 꼬치를 산다(줄에 선 손님도). 진열 더미·자리·상한은 그대로다
  setConvert(from, to, make) {
    const st = this.stacks[from] || this.stack;
    const old = [];
    while (st.count) old.push(st.take());
    this.convert = { from, to, make };
    this.kinds = [to];
    this.kind = to;
    this.stacks = { [to]: st };
    this.stack = st;
    for (let i = old.length - 1; i >= 0; i--) st.add(make(old[i]), { instant: true });
    for (const c of this.queue) if (!c.gourmet) c.kind = to;
  }

  customerCfg() {
    return this.cfg.customer ? this.cfg.customer() : this.game.customerCfg();
  }

  // 미식가 몫으로 떼어 둔 줄 자리(gourmet.reserve, 없으면 gourmet.max). 줄 길이를 넘지 않는다
  reserve() {
    const G = this.cfg.gourmet;
    if (!G) return 0;
    const r = G.reserve != null ? val(G.reserve) : val(G.max);
    return Math.max(0, Math.min(this.cfg.maxQueue, Number(r) || 0));
  }

  // 덮밥 손님(cfg.extra)은 보통 손님 c가 제 몫을 집은 뒤 한 번만 본다. 진열대에 extra.kind가 keep개 넘게 있으면 확률로 하나 더
  // 집는다(바구니 맨 위: pay가 그 값은 팁 셈에서 뺀다). 더 집었으면 true(부르는 쪽이 한 개 집는 박자만큼 계산을 미룬다)
  addExtra(c) {
    const X = this.cfg.extra;
    if (!X || c.gourmet || c.extraSeen) return false;
    c.extraSeen = true;
    const st = this.stacks[X.kind];
    if (!st) return false;
    const p = Math.max(0, Number(val(X.chance)) || 0);
    const had = st.count > (Number(val(X.keep)) || 0);
    if (X.seen) X.seen(had, p);
    if (!had || p <= 0 || !(Math.random() < p)) return false;
    c.basket.add(st.take(), { dur: 0.28, arc: 0.6 });
    c.extra = 1;
    this.game.audio.pop(c.root.position.x, c.root.position.z);
    return true;
  }

  priceOf(m) {
    const price = this.cfg.price ? this.cfg.price(m) : this.game.priceOf(m);
    return this.cfg.fullPrice?.() ? price : this.game.salePrice(m, price);
  }

  // 이 종류를 받는 가게인가(손에 든 종류가 다르면 내려놓지 않는다). 꼬치 판매대는 스테이크를 받아 꼬치로 올린다
  accepts(kind) {
    return !this.cfg.closed?.() && (this.kinds.includes(kind) || (!!this.convert && kind === this.convert.from));
  }

  // 받는 종류를 들고 섰는데 진열대에 자리가 없을 때의 말(game.interact)
  fullText() {
    return '진열대가 가득 찼어요';
  }

  // 일꾼은 인자 없이 묻는다: 판매대는 스테이크(꼬치 판매대면 꼬치) 더미에 자리가 있나
  canAccept(kind = 'steak') {
    if (this.cfg.closed?.()) return false;
    const k = this.convert && kind === this.convert.from ? this.convert.to : kind;
    const s = this.stacks[k];
    return !!s && !s.full;
  }

  inStock(kind) {
    const s = this.stacks[kind];
    return !!s && s.count > 0;
  }

  // opts: 진열대로 날아가는 모양(다른 창의 받는 칸에서 보낸 물건은 더 멀리 난다)
  push(item, opts = { dur: 0.3, arc: 0.8 }) {
    if (this.convert && item.userData.kind === this.convert.from) item = this.convert.make(item);
    const s = this.stacks[item.userData.kind];
    // 안 파는 종류를 밀어 넣는 건 부르는 쪽 잘못이다(accepts·canAccept를 먼저 묻는다): 조용히 삼키지 않는다
    if (!s) throw new Error(`가게 ${this.cfg.id}는 ${item.userData.kind}를 팔지 않아요`);
    s.add(item, opts);
    this.game.stats.stocked++;
    if (this.cfg.onStock) this.cfg.onStock(item);
  }

  // 한 줄인 판매대(scan 1)는 줄 첫 사람, 창구는 자리에 선 첫 사람을 맨 앞 손님으로 친다.
  // 여러 줄이면 아직 덜 산 채 맨 앞에 서 있는 첫 손님(빈 진열대 말풍선이 이 손님을 본다)
  head() {
    if (this.lanes > 1) {
      let first = null;
      for (const c of this.queue) {
        if (!c.front) continue;
        if (c.ready && c.got < c.want) return c;
        if (!first) first = c;
      }
      return first;
    }
    if (this.scan === 1) return this.queue[0] || null;
    for (const c of this.queue) if (c.ready) return c;
    return null;
  }

  slot(i, out) {
    const q = this.cfg.queue;
    return out.set(q.start[0] + q.dir[0] * q.gap * i, DECK_Y, q.start[1] + q.dir[1] * q.gap * i);
  }

  // ── 여러 줄 ──
  laneZ(lane) {
    return this.cfg.queue.start[1] + (lane - (this.lanes - 1) / 2) * this.laneGap;
  }

  // 줄 맨 뒤(줄이 서는 쪽 끝)의 x: 새 손님은 길을 따라 여기까지 와서 자기 줄로 꺾어 들어온다(다른 줄에 선 사람을 뚫고 지나가지 않게)
  backX() {
    const q = this.cfg.queue;
    // 더하는 차례가 같아야 같은 씨앗 판에서 손님 자리 값이 비트까지 같다(동쪽 줄은 sx = 1).
    return q.start[0] + this.sx * q.gap * Math.ceil(this.cfg.maxQueue / this.lanes) + this.sx * 0.6;
  }

  // 줄 lane의 k번째 자리: 가운데 줄이 판매대 정면, 양옆 줄은 반 칸쯤 어긋나게 선다(줄이 아니라 무리로 읽히게)
  laneSlot(lane, k, out) {
    const q = this.cfg.queue;
    const stagger = lane === (this.lanes - 1) / 2 ? 0 : 0.3;
    // 같은 씨앗 판에서 손님 자리 값이 비트까지 같게 더하는 차례를 지킨다(backX와 같다).
    return out.set(q.start[0] + this.sx * stagger + this.sx * q.gap * k, DECK_Y, this.laneZ(lane));
  }

  // 새 손님이 설 줄: 가장 짧은 줄(같으면 가운데부터)
  pickLane() {
    const n = new Array(this.lanes).fill(0);
    for (const c of this.queue) n[c.lane]++;
    const mid = Math.floor((this.lanes - 1) / 2);
    let best = mid;
    for (let d = 0; d < this.lanes; d++) {
      for (const l of [mid - d, mid + d]) if (l >= 0 && l < this.lanes && n[l] < n[best]) best = l;
    }
    return best;
  }

  // 다 산 손님이 나가는 길: 길에 붙은 줄은 곧장 길로, 안쪽 줄은 길 쪽 줄과의 틈으로 줄 뒤까지 나가서 길로 꺾는다
  lanePath(c) {
    const cfg = this.cfg;
    const hx = c.root.position.x;
    const exitZ = cfg.exit[0][1];
    const far = cfg.exit[cfg.exit.length - 1];
    const roadLane = this.roadSide > 0 ? this.lanes - 1 : 0;
    const sx = this.sx;
    if (c.lane === roadLane) return [[hx + sx * 0.35, exitZ], [far[0], far[1]]];
    const gap = this.laneZ(c.lane) + (this.roadSide * this.laneGap) / 2;
    const bx = this.backX() - sx * 0.5;
    return [[hx + sx * 0.3, gap], [bx, gap], [bx + sx * 0.9, exitZ], [far[0], far[1]]];
  }

  // 새 손님 하나. 생김새 묶음이 다 차서 사람을 못 만들면 0.5초 뒤 다시 해 본다(예외로 멈추지 않는다)
  spawn() {
    const cfg = this.cfg;
    const G = cfg.gourmet;
    let gourmet = false;
    if (G && val(G.active)) {
      let n = 0;
      for (const c of this.queue) if (c.gourmet) n++;
      gourmet = n < val(G.max) && Math.random() < val(G.chance);
      // 미식가 자리는 따로 떼어 둔다: 구이가 떨어져 보통 손님이 줄을 꽉 채우면(기다리다 돌아가지 않는다) 미식가가 설 자리가 없다.
      // 다시 굴리는 간격은 평소 손님 간격 그대로다(0.5초마다 굴리면 줄이 막힌 동안 미식가만 네 배 자주 온다)
      if (!gourmet && this.queue.length - n >= cfg.maxQueue - this.reserve()) {
        const sc = this.customerCfg();
        this.spawnT = sc.interval[0] + Math.random() * (sc.interval[1] - sc.interval[0]);
        return;
      }
    }
    const look = cfg.look ? cfg.look(Math.random, gourmet) : null;
    const avatar = cfg.avatar ? cfg.avatar(Math.random, gourmet) : this.game.people.makeCustomer(Math.random, look);
    if (!avatar) {
      this.spawnT = 0.5;
      return;
    }
    const c = new Customer(this, avatar, gourmet);
    if (this.lanes > 1) {
      c.lane = this.pickLane();
      const back = this.backX() + this.sx * Math.random() * 0.4;
      c.steps = [[back, cfg.approachZ], [back, this.laneZ(c.lane)]];
    } else if (cfg.via) c.steps = cfg.via.map(([x, z]) => [x, z]);
    this.queue.push(c);
    if (cfg.onSpawn) cfg.onSpawn(c);
    const sc = this.customerCfg();
    this.spawnT = sc.interval[0] + Math.random() * (sc.interval[1] - sc.interval[0]);
  }

  update(dt, t) {
    const g = this.game;
    const cfg = this.cfg;
    this.spawnT -= dt;
    // 손님 간격이 숫자가 아니게 되면(간격 설정이 무한·0 나누기) 이 창은 손님이 영영 안 온다: 0.5초 뒤 다시 본다
    if (this.spawnT !== this.spawnT) this.spawnT = 0.5;
    if (this.spawnT <= 0 && this.queue.length < cfg.maxQueue && !(cfg.closed && cfg.closed())) this.spawn();
    else if (this.spawnT <= 0) this.spawnT = 0.5;

    const multi = this.lanes > 1;
    if (multi) {
      // 줄마다 앞에서부터 자리를 준다. 새 손님은 줄 뒤로 돌아 들어온다(steps)
      const seen = this.laneCount || (this.laneCount = new Array(this.lanes));
      seen.fill(0);
      for (const c of this.queue) {
        const k = seen[c.lane]++;
        c.front = k === 0;
        if (c.steps && c.steps.length) {
          if (c.moveToward(c.steps[0][0], c.steps[0][1], dt)) c.steps.shift();
          c.ready = false;
          continue;
        }
        this.laneSlot(c.lane, k, _p);
        const arrived = c.moveToward(_p.x, _p.z, dt);
        if (arrived) c.faceYaw(cfg.queue.face !== undefined ? cfg.queue.face : -this.sx * (Math.PI / 2), dt);
        c.ready = arrived;
      }
    } else {
      for (let i = 0; i < this.queue.length; i++) {
        const c = this.queue[i];
        this.slot(i, _p);
        // 울타리 뒤 길로 와서 자기 자리 앞에서 꺾어 들어온다(cfg.via: 그 길에 오기 전에 거치는 자리)
        if (!c.entered) {
          if (c.steps && c.steps.length) {
            if (c.moveToward(c.steps[0][0], c.steps[0][1], dt)) c.steps.shift();
          } else if (c.moveToward(_p.x, cfg.approachZ, dt)) c.entered = true;
          c.ready = false;
        } else {
          const arrived = c.moveToward(_p.x, _p.z, dt);
          if (arrived) c.faceYaw(cfg.queue.face !== undefined ? cfg.queue.face : -this.sx * (Math.PI / 2), dt);
          c.ready = arrived;
        }
        // 미식가의 인내심은 자리에 서서 그릇을 다 받을 때까지 줄어든다.
        if (c.gourmet && c.ready && c.got < c.want) c.waitT += dt;
      }
    }

    // 오래 기다린 미식가는 받은 그릇만 계산한다. 한 그릇도 못 받았으면 돌아간다.
    const G = cfg.gourmet;
    if (G) {
      for (let i = this.queue.length - 1; i >= 0; i--) {
        const c = this.queue[i];
        if (!c.gourmet || c.got >= c.want || c.waitT <= G.patience) continue;
        if (c.got > 0) {
          c.want = c.got;
          continue;
        }
        this.queue.splice(i, 1);
        if (this.serving === c) this.serving = null;
        c.missed = true;
        c.happyT = 1.2;
        c.path = cfg.exit.map(([x, z]) => [x, z]);
        this.leaving.push(c);
        // 벌은 없지만 조용히 지나가지는 않는다(축제 조건 하나를 놓친 것이다). 플레이어가 멀리(ECON.missQuiet 넘게) 있으면 소리와 진동만 뺀다
        g.missCue(cfg.stand[0], cfg.stand[1]);
        if (G.onMissed) G.onMissed(c);
      }
      // 솥을 사면 미식가 몫의 자리를 비운다. 보통 손님이 그 자리까지 섰으면 아무것도 못 받은 맨 뒤 손님부터 돌려보낸다.
      if (val(G.active)) {
        let regular = 0;
        for (const c of this.queue) if (!c.gourmet) regular++;
        const seats = cfg.maxQueue - this.reserve();
        for (let i = this.queue.length - 1; i >= 0 && regular > seats; i--) {
          const c = this.queue[i];
          if (c.gourmet || c.got > 0) continue;
          this.queue.splice(i, 1);
          regular--;
          if (this.serving === c) this.serving = null;
          c.happyT = 0;
          c.path = cfg.exit.map(([x, z]) => [x, z]);
          this.leaving.push(c);
        }
      }
    }

    // 빈 진열대 말풍선은 계산하기 전의 맨 앞 손님을 본다. 방금 계산한 손님이 맨 앞이면 그 프레임에는 안 띄운다.
    const head = this.head();
    // 누구를 받나: 받던 손님이 아직 살 수 있으면(물건이 있거나 계산 중) 계속 받는다. 아니면 앞에서 scan명 안에서
    // 지금 줄 수 있는 첫 손님을 받는다(건너뛰어 받기: 덮밥을 기다리는 미식가가 구이 손님을 막지 않는다. scan 1이면 맨 앞만).
    if (multi) this.serveLanes(dt);
    const n = multi ? 0 : Math.min(this.scan, this.queue.length);
    // 자리에 선 미식가는 줄 어디에 있어도 받는다(앞의 구이 손님 때문에 떠나지 않게). 상태 칩도 그 미식가까지 센다.
    const reach = (c, i) => i < n || c.gourmet;
    let cur = multi ? null : this.serving;
    if (cur && !(cur.ready && this.queue.includes(cur) && (cur.got >= cur.want || this.inStock(cur.kind)))) cur = null;
    if (!cur && !multi) {
      for (let i = 0; i < this.queue.length; i++) {
        const c = this.queue[i];
        if (reach(c, i) && c.ready && (c.got >= c.want || this.inStock(c.kind))) {
          cur = c;
          break;
        }
      }
    }
    this.serving = cur;
    // 물건이 없어도 집는 박자는 흐른다. 물건이 오면 기다리던 손님이 바로 집는다.
    for (let i = 0; i < this.queue.length; i++) {
      const c = this.queue[i];
      if (reach(c, i) && c.ready && c.got < c.want) c.buyT -= dt;
    }
    if (cur) {
      if (cur.got < cur.want) {
        if (cur.buyT <= 0) {
          cur.basket.add(this.stacks[cur.kind].take(), { dur: 0.28, arc: 0.6 });
          cur.got++;
          cur.buyT = cfg.windows ? 0.17 / this.windows() : 0.17;
          g.audio.pop(cur.root.position.x, cur.root.position.z);
        }
      } else {
        // 덮밥 손님: 다 집은 뒤 한 번 덮밥을 더 집으면 한 개 집는 박자만큼 계산이 늦다
        if (this.addExtra(cur)) cur.payT = -0.17;
        cur.payT += dt;
        // 돈 자리가 가득 차면 다 집은 손님이 카운터에서 기다린다(payable)
        if (cur.payT > 0.3 && this.payable(cur.kind)) {
          this.pay(cur);
          this.queue.splice(this.queue.indexOf(cur), 1);
          this.serving = null;
          cur.path = cfg.exit.map(([x, z]) => [x, z]);
          cur.happyT = 1.4;
          cur.avatar.play('yes', 1.3);
          this.leaving.push(cur);
        }
      }
    }

    // 손님은 기다리는데 그 손님이 살 물건이 한참 비어 있으면 어디가 막혔는지 보여 준다.
    // 건너뛰어 받는 창구는 아무도 못 받을 때만 센다: 덮밥을 기다리는 미식가 옆으로 구이가 팔리는 동안은
    // 미식가 말풍선과 상태 칩이 이미 알려 준다. scan 1은 맨 앞 손님이 살 물건이 없으면 센다.
    const out = !this.inStock(head ? head.kind : this.kinds[0]);
    this.emptyT = out && (this.scan === 1 || !cur) ? this.emptyT + dt : 0;
    // 판매대는 튜토리얼이 끝난 뒤에만: 처음에는 판매대가 비어 있는 게 당연하다. 돈 자리가 가득 차 계산을 못 하는 동안에는 띄우지 않는다
    // (진열대가 빈 까닭은 다 집고 기다리는 손님이다: 돈다발의 '가득 찼어요' 말풍선이 알린다)
    const warnOk = (cfg.warnReady ? cfg.warnReady() : g.tut >= 4) && this.payable();
    if (warnOk && head && head.ready && head.got < head.want && this.emptyT > (cfg.emptyWarn ?? 2.5)) {
      _p.copy(cfg.model.root.position);
      // 여러 줄이면 줄 맨 앞 손님 셋의 말풍선이 판매대 바로 옆에 모인다: 그 위로 올려 글이 가려지지 않게
      _p.y += multi ? 3.4 : 2.3;
      const et = typeof cfg.emptyText === 'function' ? cfg.emptyText(head.kind) : cfg.emptyText;
      g.ui.bubble(`empty-${cfg.id}`, _p, et || '스테이크가 떨어졌어요', 'warn');
    }

    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const c = this.leaving[i];
      c.happyT -= dt;
      if (c.happyT > 0.9) {
        c.speed = 0;
        continue;
      }
      const [x, z] = c.path[0];
      if (c.moveToward(x, z, dt)) {
        c.path.shift();
        if (!c.path.length) {
          c.basket.clear((m) => g.pools.release(m));
          c.avatar.dispose();
          this.leaving.splice(i, 1);
        }
      }
    }

    // 합친 '+$'(floatMerge): 시계가 다 되면 가판 위에 한 번
    if (this.floatT > 0) {
      this.floatT -= dt;
      if (this.floatT <= 0 && this.floatSum > 0) {
        _p.copy(cfg.model.root.position);
        _p.y += 2.4;
        g.ui.floatText(_p, `+$${this.floatSum.toLocaleString('en-US')}${this.floatGold ? ' 황금!' : ''}`, this.floatGold ? 'money tip big' : this.floatTip ? 'money tip' : 'money');
        this.floatSum = 0;
        this.floatGold = false;
        this.floatTip = false;
      }
    }

    // 말풍선은 앞의 몇 명만(판매대 둘, 창구는 건너뛰어 받는 셋)
    const shown = Math.max(2, this.scan);
    for (let i = 0; i < this.queue.length; i++) {
      const c = this.queue[i];
      c.avatar.update(dt, c.speed, c.basket.count > 0 ? 'up' : false);
      c.lean.update(dt, 0, c.speed > 0.3 ? -0.05 : 0, c.speed > 0.3 ? Math.abs(Math.sin(c.avatar.phase)) * 0.045 : 0);
      // 미식가는 뒤에 서 있어도 인내심 막대를 보여 준다(위에서 받는 것과 같은 까닭)
      if ((multi ? c.front : i < shown || c.gourmet) && c.ready) {
        const left = c.want - c.got;
        _p.copy(c.root.position);
        _p.y += 1.95;
        const now = multi ? c.lane === (this.lanes - 1) / 2 : this.scan === 1 ? i === 0 : c === this.serving;
        let html = left > 0 ? `${ICON[c.kind]}<b>${left}</b>` : ICON.heart;
        let cls = now ? 'order now' : 'order';
        if (c.gourmet) {
          // 인내심 막대(--p 1 → 0). 20칸으로 끊어 말풍선 내용이 매 프레임 바뀌지 않게 한다. 30% 아래면 곧 떠난다(late)
          const pat = Math.ceil(Math.max(0, 1 - c.waitT / G.patience) * 20) / 20;
          if (left > 0) html += `<span class="pat" style="--p:${pat.toFixed(2)}"></span>`;
          cls += left > 0 && pat < 0.3 ? ' gourmet late' : ' gourmet';
          // 곧 떠난다: 막대가 빨개지는 순간 한 번 두드려 알린다
          if (left > 0 && pat < 0.3 && !c.nudged) {
            c.nudged = true;
            g.audio.nudge(c.root.position.x, c.root.position.z);
          }
        }
        g.ui.bubble(`c${c.id}`, _p, html, cls);
      }
    }
    for (const c of this.leaving) {
      c.avatar.update(dt, c.speed, c.basket.count > 0 ? 'up' : false);
      c.lean.update(dt, 0, c.speed > 0.3 ? -0.05 : 0, c.speed > 0.3 ? Math.abs(Math.sin(c.avatar.phase)) * 0.045 : 0);
      if (c.happyT > 0) {
        _p.copy(c.root.position);
        _p.y += 1.95;
        if (c.missed) g.ui.bubble(`c${c.id}`, _p, '다음에 올게요', 'warn');
        else g.ui.bubble(`c${c.id}`, _p, c.tip ? `${ICON.heart}<b>팁!</b>` : ICON.heart, 'happy');
      }
    }
  }

  // 여러 줄: 줄마다 맨 앞 손님이 집고, 다 집으면 계산하고 나간다. 한 개 집는 박자는 한 줄일 때(0.17초)의 줄 수 배라
  // 줄 셋이 함께 집어도 가게가 파는 빠르기는 같다(물건이 없어도 박자는 흐른다: 물건이 오면 기다리던 손님이 바로 집는다)
  serveLanes(dt) {
    const g = this.game;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const c = this.queue[i];
      if (!c.front || !c.ready) continue;
      if (c.got < c.want) {
        c.buyT -= dt;
        if (c.buyT <= 0 && this.inStock(c.kind)) {
          c.basket.add(this.stacks[c.kind].take(), { dur: 0.28, arc: 0.6 });
          c.got++;
          c.buyT = this.cfg.windows ? (0.17 * this.lanes) / this.windows() : 0.17 * this.lanes;
          g.audio.pop(c.root.position.x, c.root.position.z);
        }
        continue;
      }
      if (this.addExtra(c)) c.payT = -0.17 * this.lanes;
      c.payT += dt;
      if (c.payT <= 0.3 || !this.payable(c.kind)) continue;
      this.pay(c);
      this.queue.splice(i, 1);
      c.path = this.lanePath(c);
      c.happyT = 1.4;
      c.avatar.play('yes', 1.3);
      this.leaving.push(c);
    }
    this.serving = null;
  }

  // 계산할 수 있나: 이 가게의 돈 자리가 가득 찼으면(cash.js CashPile.full, 자리 비움 동안의 금고도 같다) 아니다. 그동안 다 집은 손님은
  // 카운터에서 기다리고 뒤 손님도 못 받는다(가득 차면 선다는 게임의 문법). 돈을 주우면(또는 돌아오면) 바로 다시 계산한다
  payable(kind = this.kind) {
    const cash = this.cfg.cash;
    return !cash || !(this.cfg.manualCash?.(kind) ? cash.manualFull : cash.full);
  }

  pay(c) {
    const g = this.game;
    const cfg = this.cfg;
    const bills = c.basket.items.map((m) => this.priceOf(m));
    let total = bills.reduce((a, b) => a + b, 0);
    // 덮밥 손님이 더 집은 덮밥(바구니 맨 위)은 값만 낸다: 우연 팁은 제 몫(구이)에만 붙는다
    const extra = c.extra && bills.length ? bills[bills.length - 1] : 0;
    if (c.gourmet) {
      // 미식가는 늘 정해진 팁을 얹는다(우연 팁은 없다). 기다리다 받은 그릇만 계산하면 팁도 받은 몫만큼이다
      const part = c.asked > c.want ? c.want / c.asked : 1;
      const tip = part < 1 ? Math.max(5, Math.round((cfg.gourmet.tip * part) / 5) * 5) : cfg.gourmet.tip;
      bills.push(tip);
      total += tip;
      c.tip = tip;
    } else if (Math.random() < 0.12) {
      const tip = Math.max(5, Math.round(((total - extra) * 0.5) / 5) * 5);
      bills.push(tip);
      total += tip;
      c.tip = tip;
    }
    _p.copy(c.root.position);
    _p.y += 1.2;
    const manual = cfg.manualCash?.(c.kind);
    bills.forEach((v, i) => cfg.cash.addBill(v, _p, i * 0.06, false, manual));
    _p.y += 1.0;
    const gold = c.basket.items.some((m) => m.userData.gold);
    if (cfg.floatMerge) {
      // 면마다 floatMerge초에 한 번만 띄운다(손님이 몰리는 파티 가판: update가 모은 돈을 띄운다)
      this.floatSum += total;
      this.floatGold = this.floatGold || gold;
      this.floatTip = this.floatTip || !!c.tip;
      if (this.floatT <= 0) this.floatT = cfg.floatMerge;
    } else g.ui.floatText(_p, `+$${total.toLocaleString('en-US')}${gold ? ' 황금!' : ''}`, gold ? 'money tip big' : c.tip ? 'money tip' : 'money');
    g.audio.coin(c.root.position.x, c.root.position.z);
    if (gold) g.audio.sparkle();
    // 매출은 game 한 곳으로 모은다(분당 매출 표시가 같은 기록을 읽는다)
    g.addRevenue(total);
    if (cfg.onPaid) cfg.onPaid(c, total);
    else g.stats.sold += c.basket.count;
    // 요리별 판매(강화 패드의 '1분 +$N' 추정이 듣는다): 물건마다 그 값, 팁은 그 손님이 산 종류 몫(셋째 값 0: 물건 수에는 안 든다). 셈을 다 끝낸 뒤에 알린다
    c.basket.items.forEach((m, i) => g.emit('sale', m.userData.kind, bills[i]));
    if (c.tip) g.emit('sale', c.kind, c.tip, 0);
  }
}
