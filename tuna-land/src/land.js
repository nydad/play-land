// 4단계 「참치랜드」 단계 모듈(코드 이름 land). 등록표와 계약은 src/stages.js, 값은 src/config/stage4.js.
// 여기는 이야기의 차례와 저장만 맡는다. 부두는 pier.js, 항해는 sail.js, 이동과 놀이기구는 rides.js가 돌린다.
//
//   출항(seagate) → 눈더미에서 배가 나오고 부두가 선다. 공원 터를 고른다(울타리는 아직 닫혀 있다)
//   항해          → 부두 끝 발판에 서면 나간다. 바다는 사귄 친구 수가 정한다(nextVoyage). 하트·먹이·강화는 여기 모아 다음 항해에 넘긴다
//   친구          → 그 친구가 태워다 주는 길이 곧 놀이기구를 짓는 일이다(Park.ferry). 땅에 다시 서면 해금된다. 가는 길에 창을 닫아도
//                   owed에 적혀 있어, 다음에 부두로 가면 그 친구가 기다리고 있다
//   친구 셋       → 공원 광장에 끝 패드(개장의 밤)가 뜬다. 그 뒤의 배는 깊은 바다로 나간다
import { PARK, STAGES, UNLOCKS } from './config.js';
import { GIANT, HEARTS, BAIT, PICKS } from './config/sail.js';
import { StageModule, registerStage, stageIds, DOOR_TEACH } from './stages.js';
import { registerIcon } from './textures.js';
import { PARK_ICONS } from './art/parkicons.js';
import { fireworks } from './fireworks.js';
import { startVoyage } from './sail.js';
import { Park } from './rides.js';
import { GrandNight } from './grandnight.js';
import { Pier, BOARD, SHORE } from './pier.js';
import { SEAS, TICKET, LAND_VIEW } from './config/stage4.js';

for (const [name, draw] of Object.entries(PARK_ICONS)) registerIcon(name, draw);

const LAND = UNLOCKS.filter((u) => stageIds(4).has(u.id));
const FINALE = LAND.at(-1);
const STAGE = STAGES.find((s) => s.key === 'land');
// 친구 하나에 놀이기구 하나(마디 차례)
const RIDES = LAND.filter((u) => u.by === 'play').map((u) => u.id);
const GATE = PARK.gate;
const DOCK = [BOARD.x, BOARD.z];
// 공원이 열린 뒤 울타리 줄을 막는 칸의 두께: 열린 토막 말고는 울타리를 못 넘는다(걸음 반지름 0.38까지 더해 한 걸음에 건너뛸 수 없는 폭이 된다)
const FENCE = 0.2;
// 깊은 바다 기록은 판이 아니라 기기에 남는다(처음부터 다시 해도 지킨다)
const DEEP_KEY = 'tuna-camp-deep-v1';

const int = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const three = (a, max) => [0, 1, 2].map((i) => int(Array.isArray(a) ? a[i] : 0, max(i)));

function deepBest() {
  try {
    return int(Number(localStorage.getItem(DEEP_KEY)), 99999);
  } catch {
    return 0;
  }
}

export class Land extends StageModule {
  static ids = stageIds(4);

  build(animate) {
    const g = this.game;
    this.gate = false;
    this.voyages = 0;
    this.hearts = [0, 0, 0];
    this.bait = [0, 0, 0];
    this.ups = {};
    this.isle = false; // 첫 항해에서 섬이 눈을 떴다
    this.theft = false; // 문어가 왕관을 가져갔다
    this.owed = 0; // 사귀었지만 아직 태워다 주지 못한 친구
    this.deep = deepBest();
    if (!Number.isFinite(g.stats.friends)) g.stats.friends = 0;
    g.world.clearPark(animate);
    g.decor.removePark(animate);
    this.park = g.park = new Park(g, { onBuilt: (n, anim) => n === 1 && this.openGate(anim), onTicket: (n) => this.ticket(n) });
    this.pier = new Pier(g, { onBoard: () => this.board() });
  }

  get friends() {
    return this.game.stats.friends;
  }

  onUnlock(id, animate) {
    const g = this.game;
    if (id === STAGE.door) {
      this.pier.build(animate);
      this.pier.record(this.deep);
      return;
    }
    const k = RIDES.indexOf(id) + 1;
    if (k) {
      // 해금이 먼저 온 판(불러오기·debugJump)도 친구 수가 맞게
      g.stats.friends = Math.max(this.friends, k);
      this.isle = true;
      if (k > 1) this.theft = true;
      this.park.open(k, animate);
      // 선로를 그리지 않고 셋째가 선 판(건너뛰기·점검)도 하늘열차는 달린다. 불러오는 판의 선로는 restore가 놓는다
      if (k === RIDES.length && !this.park.rail && !g.restoring) this.park.track = null;
      this.park.setLetters(k, animate);
      g.mood.setNight(k, animate ? 5 : 0);
      this.wearCrown();
    }
    // 산 순간의 「개장의 밤」은 celebrate가 opening()으로 연다. 불러오거나 건너뛴 판은 다 열린 모습으로 선다
    if (id === FINALE.id && (!animate || g.ui.headless)) this.park.setLetters(RIDES.length + 1);
  }

  // 「개장의 밤」을 연다(game.celebrate가 부른다). 열었으면 true: 팡파르와 불꽃은 이 장면이 맡고, 완성 카드는 끝난 뒤에 뜬다
  opening() {
    const g = this.game;
    if (g.ui.headless) return false;
    const night = this.night || (this.night = new GrandNight(this.park, { sea: (done) => this.golden(done) }));
    if (night.start(() => g.save())) return true;
    // 바로 열 수 없는 때(다른 것을 타는 중)에는 불꽃으로 대신한다
    this.park.setLetters(RIDES.length + 1, true);
    fireworks(g, [FINALE.pad, [PARK.x0 + 3, 28], [PARK.x1 - 3, 28]], 12);
    return false;
  }

  // 개장의 밤 가운데의 바다: 은비가 내려 준 자리에 배가 기다리고, 황금 떼를 두른다. 돌려주는 함수는 그만두기
  golden(done) {
    const g = this.game;
    const p = g.player.root.position;
    const { whale, ribbon } = this.park.giants;
    const show = (on) => {
      for (const o of [whale, ribbon]) if (o) o.root.visible = on;
    };
    // 바다에서는 항해의 은비와 아기 고래가 함께 간다
    show(false);
    const s = startVoyage(g, { grand: true, sea: 3, at: { x: p.x, z: p.z }, friends: this.friends, hearts: [...this.hearts], ups: { ...this.ups }, onDone: () => { show(true); done(); } });
    return () => {
      show(true);
      s.abort();
    };
  }

  // 바다 친구를 n마리째까지 사귀었다: 세고, 그만큼의 놀이기구를 차례대로 세운다
  befriend(n) {
    const g = this.game;
    n = Math.max(this.friends, Math.min(RIDES.length, Math.floor(n) || 0));
    g.stats.friends = n;
    if (this.owed <= n) this.owed = 0;
    for (const id of RIDES.slice(0, n)) g.unlock(id);
  }

  // 울타리 토막을 걷는다(한 번). 걸을 바닥은 공원(rides.js)이 넓힌다
  openGate(animate) {
    if (this.gate) return;
    this.gate = true;
    const g = this.game;
    g.camp.openGap(GATE.x0, GATE.x1, PARK.z0 - 0.1, PARK.z0 + 0.1, animate);
    g.obstacles.push({ x0: PARK.x0 - 1, x1: GATE.x0, z0: PARK.z0, z1: PARK.z0 + FENCE }, { x0: GATE.x1, x1: PARK.x1 + 1, z0: PARK.z0, z1: PARK.z0 + FENCE });
  }

  // ───────────── 바다 ─────────────
  // 이번에 나갈 바다: 친구 수가 바다를, 본 이야기가 장면을 정한다. 셋 다 사귄 뒤에는 깊은 바다
  nextVoyage() {
    const n = this.friends;
    if (n >= RIDES.length) return { sea: 3, deep: true };
    const sea = n + 1;
    if (sea === 1 && !this.isle) return { sea, scene: 'reveal' };
    if (sea === 2 && !this.theft) return { sea, scene: 'theft' };
    return { sea };
  }

  // 발판에 섰다: 기다리는 친구가 있으면 그 친구에게 타고, 아니면 배를 낸다
  board() {
    if (this.owed > this.friends) this.ferry(this.owed);
    else this.sail();
  }

  sail() {
    const g = this.game;
    const V = this.nextVoyage();
    const i = V.sea - 1;
    this.voyages++;
    startVoyage(g, {
      ...V,
      voyage: this.voyages === 1 && !this.isle ? 1 : Math.max(2, this.voyages),
      friends: this.friends,
      hearts: [...this.hearts],
      bait: [...this.bait],
      ups: { ...this.ups },
      shore: SHORE,
      onReveal: () => this.saw(V.scene),
      onHeart: (key, n) => {
        this.hearts[i] = int(n, HEARTS[V.sea]);
        // 하트가 다 찬 순간부터 친구다: 장면 도중에 창을 닫거나 돌아와도 부두에서 기다린다
        if (this.hearts[i] >= HEARTS[V.sea]) this.owed = V.sea;
        g.save();
      },
      onPick: (id) => {
        if (PICKS[id]) this.ups[id] = Math.min(PICKS[id].max, (this.ups[id] || 0) + 1);
      },
      onFriend: (key, sail) => this.met(Object.values(GIANT).indexOf(key) + 1, sail),
      onHome: (r) => this.home(r, V),
      onEnd: () => {
        // 배로 돌아왔는데 친구를 사귀었다면(바다에서 바로 옮겨 타지 못한 판) 부두에서 태워 간다
        if (this.owed > this.friends) g.after(0.35, () => !g.pilot && this.ferry(this.owed));
        g.save();
      },
    });
  }

  saw(scene) {
    if (scene === 'theft') {
      this.theft = true;
      this.wearCrown();
    } else {
      this.isle = true;
      // 배를 타라던 말은 이제 옛말이다: 항해하는 동안 밀려 있었으면 버린다
      const U = this.game.ui;
      U.toastQueue = U.toastQueue.filter((q) => q[1] !== STAGE.first);
    }
    this.game.save();
  }

  // 친구가 되는 장면이 끝났다: 그 자리에서 옮겨 타고 캠프로 간다(배는 저 혼자 돌아와 있다). true: 끝맺음을 여기서 맡았다
  met(n, sail) {
    this.owed = n;
    this.hearts[n - 1] = HEARTS[n];
    sail.aboard(() => this.ferry(n));
    return true;
  }

  // 잡은 것을 캠프에 부렸다
  home(r, V) {
    const g = this.game;
    g.addMoney(r.money);
    if (V.deep) {
      if (r.depth > this.deep && !g.opts.noSave && !g.run.taint) {
        try {
          localStorage.setItem(DEEP_KEY, String(Math.round(r.depth)));
        } catch {
          /* 저장할 수 없는 브라우저에서는 이 판에서만 */
        }
      }
      this.deep = Math.max(this.deep, Math.round(r.depth || 0));
      this.pier.record(this.deep);
    } else this.bait[V.sea - 1] = int(r.bait, BAIT[V.sea]);
    // 이야기 장면은 잃을 수 없다: 시작한 장면은 도중에 돌아와도 본 것으로 치고, 시작하기 전에 돌아왔으면 다음 항해에 다시 온다
    if (V.scene && r.seen) this.saw(V.scene);
    g.save();
  }

  // 문어가 가져간 동안 왕관은 플레이어의 머리에 없다
  wearCrown() {
    const c = this.game.kingdom && this.game.kingdom.playerCrown;
    if (c) c.visible = !this.theft || this.friends >= 2 || this.owed >= 2;
  }

  // ───────────── 이동과 놀이기구 ─────────────
  ferry(n) {
    this.wearCrown();
    return this.park.ferry(n, () => {
      this.befriend(n);
      this.game.save();
    });
  }

  // 놀이기구가 한 바퀴 돌 때마다 매표소에 드는 값: 놀이기구 하나가 캠프 벌이의 일부를 더 번다
  ticket(n) {
    const g = this.game;
    const v = Math.round(g.rate(false) * TICKET.share * TICKET.every);
    void n;
    if (v > 0) g.addMoney(v);
  }

  // ───────────── 안내 ─────────────
  // 지금 할 바다 일 한 줄
  line() {
    const n = this.friends;
    if (this.owed > n) return SEAS[this.owed - 1].wait;
    if (n >= RIDES.length) return STAGE.first;
    const V = this.nextVoyage();
    if (V.scene === 'reveal') return STAGE.first;
    const S = SEAS[n];
    return V.scene || !(this.hearts[n] || (n === 0 && this.isle) || (n === 1 && this.theft)) ? S.go : S.again;
  }

  teach() {
    return !this.friends && !this.isle && this.doorAge() < DOOR_TEACH.first ? { key: 'lt0', text: STAGE.first, at: DOCK, here: false, must: true } : null;
  }

  playGoal() {
    const n = Math.min(this.friends, RIDES.length - 1);
    const all = HEARTS[n + 1];
    const got = this.owed > this.friends ? all : this.hearts[n];
    return { text: `${this.line()} · 하트 ${got}/${all}`, at: DOCK, ratio: got / all };
  }

  todo() {
    if (this.friends < RIDES.length) return null;
    return [{ kind: 'boat', text: this.deep ? `깊은 바다 · 최고 ${this.deep}m` : '깊은 바다로 나갈 수 있어요', at: DOCK }];
  }

  finaleNeeds(n) {
    if (n.friends === undefined || this.friends >= n.friends) return null;
    return { at: DOCK, text: `바다 친구 ${this.friends}/${n.friends} · ${this.line()}` };
  }

  // 배와 놀이기구에 있는 동안은 큰 사건이 와 있는 것으로 친다: 캠프의 사건이 겹쳐 오지 않고, 돌아온 뒤에도 숨 돌릴 틈이 있다
  busy() {
    return !!this.game.pilot || !!(this.night && this.night.on);
  }

  get alertHold() {
    return !!this.game.pilot;
  }

  // ───────────── 화면 ─────────────
  cameraBounds(cb) {
    if (this.pier.on) {
      cb.z0 = Math.min(cb.z0, LAND_VIEW.pierZ);
      cb.x0 = Math.min(cb.x0, LAND_VIEW.pierX);
    }
    if (this.gate) this.park.cameraBounds(cb);
  }

  navSpots() {
    const out = [{ name: '배 타는 자리', x: BOARD.x, z: BOARD.z, r: 0.5, ch: 'B' }];
    if (!this.gate) return out;
    out.push({ name: FINALE.name, x: FINALE.pad[0], z: FINALE.pad[1], r: 0.5, ch: 'R' });
    for (const p of this.park.pads()) out.push({ name: p.name, x: p.x, z: p.z, r: 0.5, ch: 'R' });
    return out;
  }

  // ───────────── 진행 ─────────────
  update(dt, t) {
    super.update(dt, t);
    this.pier.update(dt);
    this.park.update(dt, t);
  }

  // ───────────── 봇 ─────────────
  // 친구가 다 모일 때까지 배를 탄다. 든 것이 있으면 먼저 내려놓게 둔다
  botIntents(bot, phase, kind) {
    if (phase !== 'work' || kind || this.friends >= RIDES.length || !this.pier.on) return null;
    // 살 차례를 받은 봇은 그 차례의 다음 것이 놀이기구일 때만 나간다(빈 차례면 아무것도 열지 않는다)
    if (bot.route && bot.route.find((id) => !this.game.unlocked.has(id)) !== RIDES[this.friends]) return null;
    return { x: BOARD.x, z: BOARD.z, why: 'sail', hint: { text: this.line(), at: DOCK } };
  }

  // ───────────── 저장 ─────────────
  serialize() {
    const { friends, voyages, hearts, bait, ups, isle, theft, owed } = this;
    return { friends, voyages, hearts, bait, ups, isle, theft, owed, track: this.park.track };
  }

  // 해금을 다 세운 뒤에 온다. 친구 수는 세운 놀이기구 수를 따른다: 둘이 어긋난 저장에서 다음 친구를 못 사귀는 일이 없게
  restore(d) {
    const n = (this.game.stats.friends = RIDES.filter((id) => this.game.unlocked.has(id)).length);
    const o = d && typeof d === 'object' ? d : {};
    this.voyages = int(o.voyages, 1e6);
    this.hearts = three(o.hearts, (i) => (i < n ? HEARTS[i + 1] : HEARTS[i + 1]));
    this.bait = three(o.bait, (i) => BAIT[i + 1]);
    this.ups = {};
    for (const id of Object.keys(PICKS)) {
      const lv = int(o.ups && o.ups[id], PICKS[id].max);
      if (lv) this.ups[id] = lv;
    }
    this.isle = n > 0 || o.isle === true;
    this.theft = n > 1 || o.theft === true;
    // 하트가 다 찼는데 친구가 되지 못한 저장도 부두에서 만난다
    this.owed = int(o.owed, RIDES.length) === n + 1 || this.hearts[n] >= HEARTS[n + 1] ? n + 1 : 0;
    if (n >= RIDES.length) this.park.track = o.track;
    this.wearCrown();
  }
}

registerStage('land', Land);
