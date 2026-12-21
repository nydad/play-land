// 자동 플레이 봇. 점검과 회귀 테스트에 쓴다.
// 주소 뒤에 ?bot 을 붙이거나(?bot=lazy, ?bot=idle) window.tunaDock.bot(true, mode, route) 로 켠다.
// 모드: full(기본) 요리 마당·주문 썰매·금빛 물결까지 다 하는 봇
//       lazy 기본 루틴(스테이크만 나른다). 패드는 다 사고, 우연히 손에 든 요리는 창구에 갖다 놓는다
//       idle 로봇팔·일꾼까지는 기본 루틴, 그 뒤로는 패드값만큼 돈만 줍고 서 있는다
// route: 해금 이름 목록(?bot=full&route=armA,expand1,…). 주면 그 순서로만 산다(이미 산 것은 건너뛴다, 다 사면 더 안 산다)
import { HARPOONS, ECON, LAYOUT, UNLOCKS, MARKET, HARBOR, KINGDOM, RECOMMEND, zoneCenter, islandOn, inZone, stageOf } from './config.js';
// 정해 둔 해금은 짝이 되는 해금 바로 뒤에 산다(나눔 일꾼 ← 3번 레이저, 캠프 조 승진 ← 항구 크레인, 시장 조 승진 ← 가두리 1호). 순수 자료 조각이라 바로 부른다
import { RECOMMEND_CORE6 } from './config/core6.js';
// 4~6단계 사건 감독 이름(partyTime·fleet·tasting) → 단계 모듈 열쇠: 사건 중에 든 물건이 그 사건이 바라는 것인지 묻는다(urgentKind)
import { EVENT_DIRECTORS } from './stages.js';
import { NavGrid } from './navgrid.js';

const MODES = ['full', 'lazy', 'idle'];
// 방치 봇은 이 해금을 다 가진 뒤에 손을 놓는다. 그 전에 서 있으면 들어오는 돈이 아예 없다(로봇팔이 참치를 대고
// 일꾼이 판매대로 날라야 서 있어도 장사가 된다). 자유 테크트리라 어떤 해금 '뒤'가 아니라 이 둘을 가졌는지로 본다
const IDLE_NEEDS = ['armA', 'worker1'];
// 다음 패드를 살 수 없어도 돈다발이 이만큼 쌓이면 주우러 간다. full은 나르는 시간을 아끼려고 높게(lazy 401: 정수 금액이라 400 초과)
const CASH_PILE = { full: 1500, lazy: 401 };
// 집으러 간 자리에서 이만큼 못 집으면(길이 막혔거나 일꾼이 먼저 다 가져갔거나) 그만 집는다
const PICK_STALL = 8;
// 창구 덮밥 칸에 미리 올려 둘 그릇 수: 미식가는 자리에 서서 30초만 기다린다(온 뒤에 짓기 시작하면 늦는다)
const JEON_SHELF = 3;

const space = (s) => s.capacity - s.count;
const at = ([x, z], why) => ({ x, z, why });

// 섞어 싣기: 한 길에 상자를 더 싣는(묶음 길) 수출선 남은 시간 문턱(초). 선반에 들렀다가 배가 떠나면 상자를 든 채 다음 배를 기다린다:
// 빈손으로 가는 상자 길(12초)보다 넉넉히
const COMBO_SHIP_T = 20;
// 덮밥 강화: 한 단계 더 올린 몫(mastery.gainPerMin, 최근 3분 판매)으로 이만큼(분) 안에 본전이면 해금 패드보다 먼저 산다.
const DON_PAYBACK = 3;
// 모둠 접시대(4단계)의 초밥 칸이 이만큼 아래면 봇이 초밥 바 재료를 댄다(lateSupply)
const SUSHI_LOW = 8;
// 막힌 틈 쪽 칸을 막아 두는 초(NavGrid.banToward)
const BAN_T = 30;

export class Autopilot {
  constructor(game) {
    this.game = game;
    this.enabled = false;
    this.mode = 'full';
    // 손에 든 것을 어디로 가져가려고 집었는지: 'order' | 'grill' | 'pot' | 'counter' | null.
    // 손이 빌 때까지 유지한다(0.3초마다 판단이 바뀌어 창구와 솥 사이를 오가지 않게)
    this.intent = null;
    // 지금 집고 있는 자리 { intent, kind, src, why, got, t }: 정한 만큼 다 집을 때까지 그 자리에 머문다.
    // 없으면 첫 한두 개를 집자마자(다음 판단 때) 손에 든 것이 생겨 배달하러 떠나 버린다
    this.pick = null;
    // startPick을 부른 수(봇 셈만, 판을 바꾸지 않는다): 모듈 할 일이 집기였는지 가린다(decideCore 0-1)
    this.picks = 0;
    this.goal = null;
    this.decideT = 0;
    this.path = null;
    this.pathT = 0;
    this.nav = null;
    this.stuck = { x: 0, z: 0, t: 0, n: 0, hits: 0, hx: 0, hz: 0 };
    // 살 순서(null이면 늘 가장 싼 보이는 패드부터). 순서가 막혀 경고한 해금(같은 경고를 한 번만 낸다)
    this.route = null;
    this.routeWarned = new Set();
    // 섞어 싣기(화물 썰매·쾌속 썰매, carry.mixed): 든 종류마다 왜 집었는지(kind → intent). this.intent는 지금 내려놓으러 가는 종류(lead)의 의도다.
    // combo: 이번 길(빈손 → 빈손)에 이미 해 본 묶음 집기(같은 것을 되풀이해 그 자리에서 맴돌지 않게)
    this.intents = new Map();
    this.lead = null;
    this.combo = new Set();
    // 걸음 기록(읽기만 한다. 측정 칸): 빈손으로·들고 걸은 초, 길(빈손 → 빈손) 수, 두 종류 넘게 실은 길(묶음 길) 수,
    // 한 길에 실은 종류 수별 길 수, 한 짐을 가장 오래 든 초(내려놓지 못하고 든 채로 있는 버릇을 찾는다)
    // long: 60초 넘게 하나도 못 내려놓고 든 짐 [시작, 끝, 종류들, 그동안 가장 많이 한 일(why)](앞 20개)
    this.meter = { walkEmpty: 0, walkLoaded: 0, trips: 0, combos: 0, kinds: {}, maxHold: 0, holdKind: null, long: [] };
    this.trip = null;
  }

  // route: 해금 이름 배열이나 쉼표로 이은 글자. 모르는 이름은 경고하고 뺀다. 빈 목록이면 아무것도 사지 않는다
  set(on, mode = 'full', route = null) {
    this.enabled = !!on;
    if (!MODES.includes(mode)) {
      if (mode) console.warn(`봇 모드 '${mode}'는 없어요: full로 돌려요 (${MODES.join(' | ')})`);
      mode = 'full';
    }
    this.mode = mode;
    this.route = null;
    this.routeWarned.clear();
    if (route != null) {
      const list = Array.isArray(route) ? route : String(route).split(',');
      const ids = list.map((s) => String(s).trim()).filter(Boolean);
      const bad = ids.filter((id) => !UNLOCKS.some((u) => u.id === id));
      if (bad.length) console.warn(`봇 순서에 모르는 해금이 있어요: ${bad.join(', ')} (빼고 가요)`);
      this.route = ids.filter((id) => !bad.includes(id));
    }
    // 사람이 놀던 판에 켜거나 모드를 바꾸면 하던 판단을 버린다. 걷기 지도도 새로 짓는다: 봇이 쉬는 동안 사람이 산
    // 설비(새 바닥, 그릴, 솥)를 지도에 넣어 다시 켠 직후 울타리나 기계로 걸어 들어가지 않게 한다
    this.intent = null;
    this.pick = null;
    this.intents.clear();
    this.lead = null;
    this.combo.clear();
    this.goal = null;
    this.path = null;
    this.decideT = 0;
    this.pathT = 0;
    this.stuck.n = 0;
    if (this.nav) this.nav.t = 0;
    if (!on) this.game.input.override = null;
  }

  // 돈을 낼 패드 후보. 해금 패드(buyablePads)가 하나도 없을 때만 강화 패드 하나(masteryNext).
  // 덮밥 강화는 곧 본전이면(donNext) 해금 패드보다 먼저다
  buyable() {
    const list = this.buyablePads();
    const don = this.donNext();
    if (don) return [don, ...list];
    if (list.length) return list;
    const m = this.masteryNext();
    return m ? [m] : list;
  }

  // 덮밥 강화는 값·팁을 올리고, 솥을 빠르게 하고, 선반·창구를 넓히고, 보통 손님도 덮밥을 사게 한다. 한 단계 더 올린 몫(mastery.gainPerMin)은
  // 최근 판매의 값 상승분에 더 팔 덮밥 몫(kitchen.donExtra)을 더해 1분치로 센다. DON_PAYBACK분 안에 본전이면 그 패드를 먼저 산다.
  // 판매 기록이 모자라면 더 팔 덮밥 몫은 빠진다. 다 하는 봇(full)만, 순서(route)를 준 봇은 그 순서만 산다
  donNext() {
    const g = this.game;
    if (this.mode !== 'full' || this.route || !g.mastery) return null;
    const p = g.mastery.pads.find((q) => q.track.id === 'don');
    if (!p || !p.visible) return null;
    const v = g.mastery.gainPerMin(p.track);
    return v > 0 && p.remaining <= v * DON_PAYBACK ? p : null;
  }

  // 강화 패드: 박람회만 남았는데(살 해금 패드가 없다) 박람회 조건의 강화 단계가 모자라면, 지금 뜬 강화 패드 가운데 다음 단계가
  // 가장 싼 것(같으면 가까운 것). 조건만큼만 산다(채운 뒤에는, 박람회를 연 뒤에도 더 사지 않는다)
  // 박람회 뒤에는 대관식의 강화 단계 합도 같은 방식으로 맞춘다
  masteryNext() {
    const g = this.game;
    // 끝 조건 'xxxLv'(4~6단계: 그 단계 강화 줄 하나의 단계)가 모자라면 그 줄의 패드를 먼저(끝 패드가 떠 있을 때만, 조건만큼만).
    // 1~3단계 강화 줄(gui·jeon·sushi …)은 이런 조건이 없어 건너뛴다
    for (const p of g.mastery.pads) {
      if (!p.visible) continue;
      const key = p.track.id + 'Lv';
      const lid = g.needGoalId(key);
      const lfin = lid ? g.padById.get(lid) : null;
      if (lfin && lfin.visible && p.level < g.needsOf(lid)[key]) return p;
    }
    const fid = g.needGoalId('mastery');
    const fin = fid ? g.padById.get(fid) : null;
    const need = g.mastery.expoNeed();
    if (!fin || !fin.visible || !need || g.mastery.total() >= need) return null;
    return g.mastery.cheapest();
  }

  // 4~6단계 모듈의 봇 할 일(단계 계약 botIntents(bot, phase, kind, full, O) → { x, z, why, hint? } | null).
  // phase: 'urgent' 사건, 'carry' 든 것을 어디로, 'work' 손일. 지어진 차례(4 → 5 → 6)로 첫 답 하나
  modJob(phase, kind, full, O) {
    for (const m of this.game.modList()) {
      const j = m.botIntents(this, phase, kind, full, O);
      if (j) return j;
    }
    return null;
  }

  // 4~6단계 판인가(단계 모듈이 하나라도 지어졌다: 4단계 문 뒤)
  late() {
    return this.game.modList().length > 0;
  }

  // 해금 패드 후보(남은 값이 적은 순). 순서(route)가 있으면 그 순서에서 아직 안 산 첫 해금 하나뿐이다.
  // 그 패드가 아직 안 보이면(선행 해금이 빠진 순서) 한 번 경고하고 가장 싼 것부터 산다: 봇이 멈춰 서지 않게
  buyablePads() {
    const g = this.game;
    const open = (pd) => pd.visible && !pd.done && g.padOpen(pd);
    if (this.route) {
      const id = this.route.find((r) => !g.unlocked.has(r));
      if (!id) return [];
      const pd = g.padById.get(id);
      // 미리 보이기만 하는 패드(선행이 없는 축제)는 아직 못 사는 패드다: 아래의 '막힌 순서'로 넘긴다
      if (pd.visible && g.reqsMet(pd.def)) return open(pd) ? [pd] : [];
      if (!this.routeWarned.has(id)) {
        this.routeWarned.add(id);
        console.warn(`봇 순서: '${id}'가 아직 안 보여요(${g.missingReqs(pd.def).join(', ')} 먼저). 그동안 가장 싼 패드부터 사요`);
      }
    }
    // 정해 둔 해금(RECOMMEND_CORE6)은 짝이 되는 해금 바로 뒤에 산다: 그 해금이 같은 마디에 떠 있고 아직 안 샀으면 미루고, 산 뒤에는
    // 맨 앞에 둔다(패드값이 바뀌어도 나눔 일꾼을 3번 레이저 뒤에 사게)
    const after = (pd) => RECOMMEND_CORE6[pd.def.id];
    const later = (pd) => {
      const q = after(pd) ? g.padById.get(after(pd)) : null;
      return !!q && q.visible && !q.done;
    };
    const list = g.pads.filter((pd) => open(pd) && !later(pd)).sort((a, b) => (after(b) ? 1 : 0) - (after(a) ? 1 : 0) || a.remaining - b.remaining);
    // 4~6단계 해금은 추천 차례(RECOMMEND: 바닥의 '추천' 띠와 같다)대로 하나씩 산다: 뜬 것 가운데 차례가 가장
    // 앞선 하나만 후보다(돈이 모자라도 더 싼 뒤 차례를 먼저 사지 않는다). 1~3단계 해금은 가장 싼 것부터
    const late = list.filter((pd) => stageOf(pd.def.id) >= 4);
    if (!late.length) return list;
    const rank = (pd) => {
      const i = RECOMMEND.indexOf(pd.def.id);
      return i < 0 ? RECOMMEND.length : i;
    };
    const now = g.stepNow();
    late.sort((a, b) => Number(b.def.step === now) - Number(a.def.step === now) || rank(a) - rank(b) || a.remaining - b.remaining);
    return [...list.filter((pd) => stageOf(pd.def.id) < 4), late[0]];
  }

  // 패드 밖 가장 가까운 설 자리(패드 중심에서 1.6: 2×2 패드의 모서리 밖)
  stepOff(pd) {
    const g = this.game;
    const p = g.player;
    let best = null;
    let bd = Infinity;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const x = pd.x + Math.sin(a) * 1.6;
      const z = pd.z + Math.cos(a) * 1.6;
      if (!g.walkable(x, z, 0.4)) continue;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) {
        bd = d;
        best = { x, z, why: 'pad' };
      }
    }
    return best || { x: pd.x, z: pd.z, why: 'pad' };
  }

  pickPile() {
    // 3단계 왕실 등급으로 금고가 된 돈다발(auto)은 돈이 저절로 들어온다: 주우러 가지 않는다.
    // 가득 찬 돈다발(cash.js full: 그 계산대가 기다린다)부터, 그다음 큰 것부터
    const piles = this.game.cashPiles().filter((c) => c.total > 0);
    piles.sort((a, b) => (b.manualFull ? 1 : 0) - (a.manualFull ? 1 : 0) || b.total - a.total);
    return piles[0] || null;
  }

  // 스테이크를 집을 더미(라인 source) 하나: 집을 수가 need장 이상인 더미. 나눔 일꾼이 없으면 가장 많은 더미(같으면 앞 라인).
  // 나눔 일꾼이 있으면 집을 수 = 지금 수 − 다른 일꾼·나눔 일꾼이 일판에 잡아 둔 몫이고, 나눔 일꾼이 채우는 더미(받는 쪽)는
  // 건너뛰며(채우는 더미를 비우지 않는다), 가장 찬 더미(heapNeed fill)부터. 이미 서서 집던 더미가 그대로 괜찮으면 거기서 마저 집는다
  // (한두 장 집을 때마다 가장 많은 더미가 바뀌어도 같은 길에서 더미 사이를 오가지 않게)
  pickHeap(need) {
    const g = this.game;
    const H = g.hauler;
    if (!H) {
      let best = null;
      for (const l of g.lines) if (l && (!best || l.source.stack.count > best.stack.count)) best = l.source;
      return best && best.stack.count >= need ? best : null;
    }
    const bd = g.board;
    const recv = H.recvIndex();
    const p = g.player;
    let best = null;
    let bf = -Infinity;
    for (const r of g.heapNeed()) {
      if (r.i === recv) continue;
      const src = g.lines[r.i].source;
      const avail = r.count - bd.onSource(src.stack);
      if (avail >= 1 && inZone(src.zone, p.x, p.z)) return src;
      if (avail >= need && r.fill > bf) {
        best = src;
        bf = r.fill;
      }
    }
    return best;
  }

  // 그 라인 source가 나눔 일꾼이 지금 채우는 더미인가
  filling(src) {
    const H = this.game.hauler;
    const i = H ? H.recvIndex() : -1;
    return i >= 0 && !!this.game.lines[i] && this.game.lines[i].source.stack === src.stack;
  }

  // 수출선에 들고 갈 상자 수(항구가 정한 수: 깔판이 이미 맡은 몫은 뺀다. 없으면 배가 더 살 수)
  crateWant() {
    const HB = this.game.harbor;
    if (!HB || !HB.ship) return 0;
    return typeof HB.crateWant === 'function' ? HB.crateWant() : HB.ship.left();
  }

  // ── 섞어 싣기(화물 썰매·쾌속 썰매) ──
  // 든 종류 가운데 지금 내려놓으러 갈 종류(lead)를 고르고 그 의도를 this.intent에 둔다. 한 종류뿐이면 그 종류. 여럿이면 큰 사건이 바라는 것
  // (파티 타임·손님 배·시식회가 바라는 물건)부터, 아니면 스테이크 말고 내려놓을 곳이 가장 가까운 종류(같으면 위 줄), 그런 것이 없으면 스테이크.
  // 스테이크를 뒤로 미는 까닭: decide에서 스테이크 배달은 돈다발 줍기 뒤라, 스테이크가 앞서면 같이 든 덮밥을 내려놓지 못한다.
  // 갈 곳이 없는 종류뿐이면 맨 위 종류
  leadIn(K, O, full) {
    const g = this.game;
    const c = g.player.carry;
    const runs = c.runs();
    let lead = runs[runs.length - 1][0];
    if (runs.length > 1) lead = this.urgentKind() || this.nearestDrop(runs, K, O, full, 'steak') || this.nearestDrop(runs, K, O, full) || lead;
    const prev = this.lead;
    this.lead = lead;
    // 표에 없는 종류: 여럿을 들었거나 다른 종류에서 넘어왔으면 정한 곳이 없다. 한 종류를 이어서 들고 있으면(화물 썰매를 막 산 판) 그대로
    if (this.intents.has(lead)) this.intent = this.intents.get(lead);
    else if (runs.length > 1 || (prev !== null && prev !== lead)) this.intent = null;
    return lead;
  }

  urgentKind() {
    const g = this.game;
    const c = g.player.carry;
    // 4~6단계 모듈의 급한 물건(사건 중에 든 그 단계 물건: 모듈 urgentKind(carry) → 종류 | null). 고리가 없는 모듈은 그 모듈의 사건 감독
    // (EVENT_DIRECTORS: partyTime·fleet·tasting)이 와 있는 동안 든 종류 가운데 감독이 바라는 것(wants(kind)), 감독에 wants가 없으면
    // 그 종류를 든 채 모듈의 'urgent' 할 일이 있는 것(위 줄부터)
    for (const m of g.modList()) {
      const k = m.urgentKind ? m.urgentKind(c) : this.eventKind(m, c);
      if (k) return k;
    }
    return null;
  }

  // 모듈 m의 사건이 와 있는 동안 든 종류 가운데 그 사건이 바라는 것(없으면 null). 판단을 바꾸지 않게 의도·집기는 되돌린다
  eventKind(m, c) {
    for (const [name, key] of Object.entries(EVENT_DIRECTORS)) {
      const D = m[name];
      if (!D || !D.live || this.game.mods[key] !== m) continue;
      const runs = c.runs();
      for (let i = runs.length - 1; i >= 0; i--) {
        const k = runs[i][0];
        if (typeof D.wants === 'function') {
          if (D.wants(k)) return k;
          continue;
        }
        const save = [this.intent, this.pick];
        const j = m.botIntents(this, 'urgent', k, true, null);
        [this.intent, this.pick] = save;
        if (j) return k;
      }
    }
    return null;
  }

  // skip: 이 종류는 빼고 본다
  nearestDrop(runs, K, O, full, skip = null) {
    const p = this.game.player;
    let best = null;
    let bd = Infinity;
    for (let i = runs.length - 1; i >= 0; i--) {
      const k = runs[i][0];
      if (k === skip) continue;
      const at = this.dropSpot(k, K, O, full);
      if (!at) continue;
      const d = Math.hypot(at[0] - p.x, at[1] - p.z);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }

  // 그 종류만 들었다면 내려놓으러 갈 자리([x, z], 없으면 null: 아직 더 모으는 중이거나 받을 곳이 없다). 아래 decide의 2·2-2·3과 같은 차례를
  // 짧게 옮긴 것이다(내려놓을 종류를 고르는 데만 쓴다. 실제 길은 decide가 그 종류로 다시 정한다). 4~6단계 물건은 모듈이 답한다
  dropSpot(k, K, O, full) {
    const g = this.game;
    const c = g.player.carry;
    const it = this.intents.get(k) ?? null;
    const wants = (q) => !!O && O.wants(q);
    const save = this.intent;
    this.intent = it;
    const mj = this.modJob('carry', k, full, O);
    this.intent = save;
    if (mj) return [mj.x, mj.z];
    const HB = g.harbor;
    switch (k) {
      case 'jeon':
        if (!K) return null;
        if (wants('jeon')) return O.stand;
        if (!K.counter.canAccept('jeon') && K.pot && K.pot.back.canAccept('jeon')) return K.pot.back.stand;
        return K.stands.counterJeon;
      case 'gui': {
        if (!K) return null;
        const potRoom = K.pot ? space(K.pot.in) : 0;
        if (wants('gui') && it === 'order') return O.stand;
        if (potRoom > 0 && it === 'pot') return K.stands.potIn;
        if (K.counter.canAccept('gui')) return K.stands.counterGui;
        if (wants('gui')) return O.stand;
        return potRoom > 0 ? K.stands.potIn : K.stands.counterGui;
      }
      case 'crate':
        if (HB && HB.ship && HB.ship.wants()) return HARBOR.loadStand;
        if (HB && HB.pallet && HB.pallet.sink.canAccept('crate')) return HB.pallet.sink.stand;
        if (HB && HB.packer && HB.packer.back.canAccept('crate')) return HARBOR.packer.outStand;
        return HARBOR.loadStand;
      case 'sardine': {
        const KD = g.kingdom;
        if (!KD) return null;
        const open = KD.pens.filter((pn) => pn && !pn.tray.full).sort((a, b) => a.tray.count - b.tray.count);
        return open.length ? open[0].cfg.stand : null;
      }
      case 'steak': {
        if (it === 'pack' && HB && HB.packer && space(HB.packer.in) > 0) return HARBOR.packer.inStand;
        if (it === 'sushi' && g.market && g.market.sushi && space(g.market.sushi.in) > 0) return MARKET.sushi.inStand;
        // 정한 곳 없이 든 스테이크(지나가다 더미 칸에서 집힌 것): 자리가 있는 판매대로(가득 차기 전에는 decide 3이 안 보낸다)
        if (!it && !c.full) {
          const open = this.openTables();
          return open.length ? open[0].cfg.stand : null;
        }
        if (wants('steak') && it !== 'grill') return O.stand;
        if (full && K && !K.prep && space(K.grill.in) >= 2) return K.stands.grillIn;
        const open = this.openTables();
        return open.length ? open[0].cfg.stand : null;
      }
      default:
        return null;
    }
  }

  // 묶음 길: 집기를 막 마친 뒤 손에 자리가 있으면 같은 길에 다른 종류를 더 싣는다. 이번 길에 이미 해 본 것은 다시 안 한다(combo)
  // (1) 주문 썰매: 썰매가 바라는 덮밥 → 구이 → 스테이크를 한 번에. 스테이크는 맨 끝(스테이크를 든 채 마당을 지나면 그릴 입구 칸에 들어간다)
  // (2) 요리 마당(덮밥 일꾼 전): 솥에 올릴 구이 + 창구에 올릴 덮밥
  // (3) 시장(크레인 전): 초밥·포장대에 댈 스테이크 + 대 있는 수출선이 바라는 상자
  comboPick(K, O) {
    const g = this.game;
    const c = g.player.carry;
    const has = (k) => c.countOf(k) > 0;
    const once = (key) => {
      if (this.combo.has(key)) return false;
      this.combo.add(key);
      return true;
    };
    let order = false;
    for (const v of this.intents.values()) if (v === 'order') order = true;
    const P = K && K.pot;
    const G = K && K.grill;
    const potOut = P ? { stack: P.out, stand: K.stands.potOut } : null;
    const grillOut = G ? { stack: G.out, stand: K.stands.grillOut } : null;
    if (O && order) {
      if (!has('steak')) {
        const nj = O.left('jeon') - c.countOf('jeon');
        if (P && nj > 0 && P.out.count > 0 && c.fits('jeon') && once('order:jeon')) return this.startPick('order', 'jeon', potOut, 'orderPick');
        const ng = O.left('gui') - c.countOf('gui');
        if (G && ng > 0 && G.out.count >= Math.min(ng, 4) && c.fits('gui') && once('order:gui')) return this.startPick('order', 'gui', grillOut, 'orderPick');
      }
      const ns = O.left('steak') - c.countOf('steak');
      if (ns > 0 && c.fits('steak')) {
        const h = this.pickHeap(Math.min(ns, 8));
        if (h && once('order:steak')) return this.startPick('order', 'steak', h, 'orderPick');
      }
    }
    if (P && !K.bowl) {
      const C = K.counter;
      if (this.intents.get('gui') === 'pot' && !has('jeon') && P.out.count > 0 && C.canAccept('jeon') && (C.gourmetsWaiting() > 0 || C.jeonCount() < JEON_SHELF || P.out.count >= 2) && c.fits('jeon') && once('yard:jeon')) {
        return this.startPick('counter', 'jeon', potOut, 'jeongol');
      }
      if (this.intents.get('jeon') === 'counter' && !has('gui') && space(P.in) >= ECON.jeon.gui && G.out.count >= ECON.jeon.gui && c.fits('gui')) {
        const soon = C.jeonCount() + c.countOf('jeon') + P.out.count + Math.floor(P.in.count / ECON.jeon.gui) + (P.state === 'simmer' ? 1 : 0);
        const need = Math.max(JEON_SHELF + 1, C.gourmetsWaiting()) + (O && O.wants('jeon') ? O.left('jeon') : 0);
        if (soon < need && once('yard:gui')) return this.startPick('pot', 'gui', grillOut, 'gui');
      }
    }
    const HB = g.harbor;
    const st = this.intents.get('steak');
    if (HB && HB.packer && HB.ship && !HB.crane && (st === 'sushi' || st === 'pack') && !has('crate')) {
      const S = HB.ship;
      if (S.wants() && HB.packer.out.count > 0 && S.tLeft > COMBO_SHIP_T && this.crateWant() > 0 && c.fits('crate') && once('ship:crate')) return this.startPick('ship', 'crate', HB.packer.source, 'crate');
    }
    return null;
  }

  // 판단 끝에(섞어 실은 품만): 집는 종류·내려놓으러 가는 종류의 의도를 kind → intent 표에 적고, 손에 없는 종류는 지운다
  noteIntent() {
    const c = this.game.player.carry;
    const pk = this.pick;
    if (pk) this.intents.set(pk.kind, pk.intent);
    else if (this.lead && c.countOf(this.lead) > 0) {
      if (this.intent) this.intents.set(this.lead, this.intent);
      else this.intents.delete(this.lead);
    }
    for (const k of [...this.intents.keys()]) if (c.countOf(k) === 0 && !(pk && pk.kind === k)) this.intents.delete(k);
  }

  // 판매대들이 더 받을 스테이크 수(받을 수 있는 판매대의 빈자리 합)
  tableRoom() {
    let n = 0;
    for (const t of this.game.tables) if (t.shop.canAccept()) n += space(t.shop.stack);
    return n;
  }

  // 스테이크를 받을 판매대: 덜 찬 곳, 같으면 가까운 곳
  openTables() {
    const g = this.game;
    const p = g.player;
    return g.tables
      .filter((t) => t.shop.canAccept())
      .sort((a, b) => a.shop.stack.count - b.shop.stack.count || Math.hypot(a.cfg.stand[0] - p.x, a.cfg.stand[1] - p.z) - Math.hypot(b.cfg.stand[0] - p.x, b.cfg.stand[1] - p.z));
  }

  // 그물: 돌던 그물은 끝까지, 아니면 상자에 자리가 있는 라인. 물때에는 더미가 꽉 차도 상자 자리만 본다
  // (황금 참치를 상자에 하나라도 더 담는 게 이득이다)
  pickNet(tide) {
    const g = this.game;
    const p = g.player;
    const busy = g.nets.find((n) => n.state !== 'idle');
    if (busy) return busy;
    const dist = (n) => Math.hypot(n.zone.x - p.x, n.zone.z - p.z);
    const nets = g.nets.filter((n) => n.tub.space() >= n.catchN() && (tide || !n.line.laser.heap.full));
    nets.sort((a, b) => a.tub.count - b.tub.count || (tide ? dist(a) - dist(b) : 0));
    return nets[0] || null;
  }

  // src = { stack, stand } (라인 더미의 source, 그릴·솥의 내놓는 칸). 같은 자리를 이어서 집으면 시계를 다시 재지 않는다
  startPick(intent, kind, src, why) {
    this.picks++;
    this.intent = intent;
    const pk = this.pick;
    if (!pk || pk.src.stack !== src.stack || pk.intent !== intent || pk.kind !== kind) this.pick = { intent, kind, src, why, got: this.have(kind), t: this.game.stats.time };
    return at(src.stand, why);
  }

  // 손에 든 kind의 수: 섞어 실은 품은 그 종류만(countOf), 아니면 든 수 전부(한 종류뿐이다)
  have(kind) {
    const c = this.game.player.carry;
    return c.mixed ? c.countOf(kind) : c.count;
  }

  // kind를 하나 더 집을 자리가 있나. ECON.core.carry.slots가 비어 있어 모든 종류가 한 개에 1칸을 쓴다
  room(kind) {
    const c = this.game.player.carry;
    return c.mixed ? c.fits(kind) : !c.full;
  }

  // 이번에 손에 들고 갈 개수(그 종류의 수): 받을 곳의 빈자리만큼(주문은 남은 수만큼). 그 종류만 들었을 때
  // 들 수 있는 수는 품 한도를 그 종류의 칸 수로 나눈 몫이다. 4~6단계 모듈의 pickWant는 품 한도를 받아 제 의도(pk.intent)만 답한다
  pickWant(pk, K, O) {
    const c = this.game.player.carry;
    const slots = c.capacity;
    const cap = Math.floor(slots / c.slotsOf(pk.kind));
    for (const m of this.game.modList()) {
      const v = m.pickWant ? m.pickWant(pk, slots) : undefined;
      if (v !== undefined) return v;
    }
    switch (pk.intent) {
      case 'royal':
        return Math.min(cap, this.game.kingdom?.royal?.owed(pk.kind) || 0);
      case 'order':
        return O ? Math.min(cap, O.left(pk.kind)) : 0;
      case 'grill':
        return K ? Math.min(cap, space(K.grill.in)) : 0;
      case 'pot':
        return K && K.pot ? Math.min(cap, space(K.pot.in)) : 0;
      // 창구 칸의 빈자리(덮밥 칸 상한은 Kitchen.setDonLevel이 don.counter로 맞춘다)
      case 'counter':
        return K ? Math.min(cap, space(K.counter.stacks[pk.kind])) : 0;
      // 섞어 싣기: 판매대 몫(판매대 빈자리 합만큼)
      case 'table':
        return Math.min(cap, this.tableRoom());
      case 'sushi': {
        const B = this.game.market && this.game.market.sushi;
        return B ? Math.min(cap, space(B.in)) : 0;
      }
      // 2단계 항구: 포장대 쟁반의 빈자리만큼 스테이크, 대 있는 수출선이 더 살 만큼 상자
      case 'pack': {
        const P = this.game.harbor && this.game.harbor.packer;
        return P ? Math.min(cap, space(P.in)) : 0;
      }
      // 깔판(시장 조 승진)이 이미 맡은 몫은 빼고(항구 crateWant: 같은 상자를 두 번 나르지 않게)
      case 'ship':
        return Math.min(cap, this.crateWant());
      // 5단계 손님 배(fleetGather): 배 셋이 그 종류를 더 바라는 만큼(든 것 포함)
      case 'fleet': {
        const fn = this.fleetNeed();
        return fn ? Math.min(cap, c.countOf(pk.kind) + (fn.need[pk.kind] || 0)) : 0;
      }
      // 3단계 가두리 먹이: 먹이 칸 빈자리를 다 합친 만큼(정어리 상자에서는 그보다 더 집히지 않는다: SardineBox canTake)
      case 'feed': {
        const KD = this.game.kingdom;
        return KD ? Math.min(cap, KD.feedRoom()) : 0;
      }
      default:
        return cap;
    }
  }

  // 그릴이 굽고 있거나 곧 굽는다(1.2초마다 한 판이 나온다)
  static grillBusy(G) {
    return G.running && (G.state === 'cook' || G.in.count >= ECON.gui.steaks);
  }

  // 그릴 출구에서 솥 몫(덮밥 솥 받침의 빈자리, 서빙 일꾼이 남겨 둔 만큼)이나 주문 몫을 집는데 출구가 비었다: 서빙 일꾼이 먼저
  // 집어 갔을 뿐이고 요리사가 굽고 있으면 곧 다음 판이 나온다. 그만큼 모일 때까지 그 자리에서 기다린다
  waitGrill(pk, K, O) {
    if (!K || pk.src.stack !== K.grill.out || !Autopilot.grillBusy(K.grill)) return false;
    const n = this.have(pk.kind);
    if (pk.intent === 'pot') return n < Math.min(this.pickWant(pk, K, O), ECON.pot.share);
    if (pk.intent === 'order') return n < this.pickWant(pk, K, O);
    return false;
  }

  continuePick(kind, K, O) {
    const pk = this.pick;
    if (!pk) return null;
    const c = this.game.player.carry;
    const n = this.have(pk.kind);
    // 섞어 실은 품은 다른 종류를 든 채로도 마저 집는다(묶음 길). 다만 주문 몫 스테이크를 집던 더미를 나눔 일꾼이 채우기 시작했으면 그만 집는다
    const ok = c.mixed || !kind || kind === pk.kind;
    if ((pk.src.stack.count > 0 || this.waitGrill(pk, K, O)) && this.room(pk.kind) && ok && n < this.pickWant(pk, K, O) && !(pk.intent === 'order' && pk.kind === 'steak' && this.filling(pk.src))) {
      if (n !== pk.got) {
        pk.got = n;
        pk.t = this.game.stats.time;
      }
      // 시계는 게임 시간이다(game.t는 메뉴에 멈춘 동안에도 흘러서, 그것으로 재면 메뉴를 닫자마자 '못 집었다'로 보고 그만둔다)
      if (this.game.stats.time - pk.t < PICK_STALL) {
        this.intent = pk.intent;
        return at(pk.src.stand, pk.why);
      }
    }
    this.pick = null;
    // 집은 게 있으면 정한 곳으로 배달하고, 하나도 못 집었으면 의도도 버린다(섞어 실은 품은 그 종류의 의도를 표에 적는다)
    if (c.mixed) {
      if (n > 0) this.intents.set(pk.kind, pk.intent);
      else this.intents.delete(pk.kind);
      if (!c.count) this.intent = null;
      return null;
    }
    if (!kind) this.intent = null;
    else if (kind === pk.kind) this.intent = pk.intent;
    return null;
  }

  // 3단계 왕국(섬)의 손일: 정어리를 든 손은 먹이 칸으로, 빈손이면 해체 발판(도마에 참다랑어가 있으면) → 먹이 나르기 → 그물 발판.
  // 일손(해체 장인·먹이 일꾼·정어리 배)을 산 일은 맡긴다. 할 일이 없으면 null
  kingdomJob(kind) {
    const g = this.game;
    const KD = g.kingdom;
    const E = ECON.kingdom;
    const pens = KD.pens.filter(Boolean);
    const bar = KD.bar;
    const cut = bar && !bar.cutterHired && bar.onBoard && bar.canPlate() ? at([KINGDOM.spot.x, KINGDOM.spot.z], 'cut') : null;
    if (kind === 'sardine') {
      const open = pens.filter((p) => !p.tray.full).sort((a, b) => a.tray.count - b.tray.count);
      if (open.length) return at(open[0].cfg.stand, 'feed');
      // 먹이 칸이 다 찼다: 손이 안 드는 해체부터, 아니면 가장 먼저 비울 가두리 앞에서 기다린다
      if (cut) return cut;
      return pens.length ? at(pens[0].cfg.stand, 'wait') : null;
    }
    if (kind) return null;
    if (cut) return cut;
    const hungry = pens.some((p) => p.tray.count < 4 && p.ripe.length < E.ripeMax);
    if (KD.net && !KD.feeder && hungry && KD.net.tub.count >= 6) return this.startPick('feed', 'sardine', KD.net.tub.source, 'sardineBox');
    if (KD.net && !KD.boat && KD.net.tub.space() >= E.catch && (hungry || KD.net.tub.count < 16 || KD.net.state !== 'idle')) return at(KINGDOM.sardine.button, 'sardineNet');
    return null;
  }

  // 그 종류를 집을 가장 가까운 곳(game.sources: 더미·꺼내는 칸·선반, 단계 모듈이 등록한 것까지). min개 넘게 있는 곳만
  sourceOf(k, min = 1) {
    const g = this.game;
    const p = g.player;
    let best = null;
    let bd = Infinity;
    for (const s of g.sources) {
      const sk = s.kind || (s.stack && s.stack.kind);
      if (sk !== k || !s.stack || !s.stand || s.stack.count < min || (s.canTake && !s.canTake())) continue;
      const d = Math.hypot(s.stand[0] - p.x, s.stand[1] - p.z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  // 바다 건너 손님 배(5단계 사건 'fleet')가 예고·머무는 동안 모자란 것(배 셋 주문 − 실은 것 − 든 것)
  fleetNeed() {
    const NA = this.game.mods && this.game.mods.nation;
    const F = NA && NA.fleet;
    if (!F || !F.live || !Array.isArray(F.ships)) return null;
    const c = this.game.player.carry;
    const need = {};
    for (const s of F.ships) for (const k in s.order || {}) need[k] = (need[k] || 0) + Math.max(0, (s.order[k] || 0) - ((s.got && s.got[k]) || 0));
    for (const k in need) need[k] = Math.max(0, need[k] - c.countOf(k));
    return { F, need };
  }

  // 손님 배: 한 종류씩 먼 부두를 오가면 머무는 동안 다 채우기 어렵다. 예고가 시작되면
  // 모자란 종류를 품이 허락하는 만큼 한 길에 모은다(gather) → 다 모았거나 더 집을 곳이 없으면 그 종류의 배 싣는 칸(배마다 따로: Fleet.loadSpot)에 선다
  fleetGather() {
    const fn = this.fleetNeed();
    if (!fn) return null;
    const { F, need } = fn;
    if (typeof F.loadSpot !== 'function') return null;
    const wants = (k) => F.ships.some((sh) => ((sh.order && sh.order[k]) || 0) > ((sh.got && sh.got[k]) || 0));
    // 고래 스테이크가 꺼내는 칸에 모자라면 먼저 화덕을 돌린다(요리사 전 손일: 나라 모듈 ovenPrep)
    const NA = this.game.mods && this.game.mods.nation;
    const prep = need.whalesteak > 0 && NA && NA.ovenPrep ? NA.ovenPrep(this, need.whalesteak) : null;
    if (prep) return prep;
    // 시간이 넉넉하면 더 모은다: 예고 동안, 머무는 동안은 든 것이 없으면 남은 시간이 25초 넘을 때, 든 것이 있으면 처음 20초만(그 뒤는 싣고 다시 온다)
    const more = (have) => F.state === 'warn' || F.tLeft > (have ? F.cfg.dur - 20 : 25);
    return this.gather({ need, wants, stand: (k) => F.loadSpot(k), more, intent: 'fleet', pickWhy: 'fleetPick', why: 'nFleet' });
  }

  // 여러 종류를 한 길에 모아 싣기(손님 배): need 종류마다 더 모을 수, wants(k) 받는 곳이 아직 그 종류를 바라나, stand(k) 그 종류의 싣는 칸,
  // more(have) 더 모아도 되나(have: 바라는 것을 이미 들었다), intent 집는 의도(pickWant가 멈출 수). 집는 곳은 sourceOf.
  // 집던 것은 마저 집고, 더 집을 수 있으면 이번에 가장 많이 실을 종류를 고른다. 더 집지 않고 바라는 것을 들고 있으면 든 종류의 싣는 칸으로 간다
  gather({ need, wants, stand, more, intent, pickWhy, why }) {
    const g = this.game;
    const c = g.player.carry;
    if (this.pick && this.pick.intent === intent) {
      const j = this.continuePick(c.count ? c.kind : null, g.kitchen, null);
      if (j) return j;
    }
    let held = null;
    let mine = 0;
    let total = 0;
    for (const k of Object.keys(need)) {
      total += need[k] || 0;
      if (c.countOf(k) > 0 && wants(k)) {
        if (!held) held = k;
        mine += c.countOf(k);
      }
    }
    // 품이 상관없는 것(초밥 바에 대려던 스테이크 등)으로 거의 찼으면 먼저 그것을 내려놓게 둔다(null: 아래 차례가 든 것을 나른다). 그대로 모으면
    // 한 번에 조금씩만 실어 부두를 여러 번 오가게 된다
    if (!held && c.count - mine > 0 && c.space() < Math.min(total, 8)) return null;
    if (more(!!held)) {
      // c.fits(k)를 통과한 종류를 c.space()로 셈해 가장 많이 실을 종류를 고른다. 같으면 그 종류의 싣는 칸에서 먼 곳부터 집어 마지막 걸음을 줄인다
      let best = null;
      let bn = 0;
      let bd = -Infinity;
      for (const k in need) {
        if (!(need[k] > 0) || !c.fits(k)) continue;
        const sc = this.sourceOf(k);
        if (!sc || !sc.stand || !sc.stack || !(sc.stack.count > 0)) continue;
        const n = Math.min(need[k], sc.stack.count, Math.floor(c.space() / c.slotsOf(k)));
        const st = stand(k);
        const d = Math.hypot(sc.stand[0] - st[0], sc.stand[1] - st[1]);
        if (n > bn || (n === bn && d > bd)) {
          bn = n;
          bd = d;
          best = [k, sc];
        }
      }
      if (best && bn > 0) return this.startPick(intent, best[0], best[1], pickWhy);
    }
    if (!held) return null;
    this.intent = intent;
    return at(stand(held), why);
  }

  // 모둠 접시대 초밥 대기(위 2-0b): 접시대 초밥 칸이 SUSHI_LOW 아래이고 초밥 바 재료 칸에 8장 넘게 자리가 있으면 가장 찬 더미에서 초밥 몫(의도 sushi)
  lateSupply() {
    const g = this.game;
    const PT = g.mods && g.mods.party;
    const T = PT && PT.table;
    const SB = g.market && g.market.sushi;
    if (!T || !T.ins || !T.ins.sushi || !SB || T.ins.sushi.count >= SUSHI_LOW || space(SB.in) < 8) return null;
    const h = this.pickHeap(Math.min(space(SB.in), 12));
    return h ? this.startPick('sushi', 'steak', h, 'sushiFeed') : null;
  }

  // decide()는 게임을 바꾸지 않는다(가만히 선 사람에게 힌트를 줄 때 game.updateHint도 부른다).
  // 바뀌는 것은 봇 자신의 intent·pick뿐이다
  decide() {
    const goal = this.decideCore();
    // 섞어 실은 품: 이번 판단의 의도를 종류마다 적는다(다음 판단이 내려놓을 종류를 바꿔도 각 종류가 왜 실렸는지 남게)
    if (this.game.player.carry.mixed) this.noteIntent();
    return goal;
  }

  decideCore() {
    const g = this.game;
    const p = g.player;
    const c = p.carry;
    const mixed = c.mixed;
    // 축제처럼 조건(미식가·주문)이 덜 찬 패드는 돈이 있어도 못 산다: 목표와 '다음 값'에서 뺀다
    const pads = this.buyable();
    for (const pd of pads) {
      if (g.money < pd.remaining) continue;
      // 발밑에 막 생긴 패드는 한 번 내려섰다 다시 밟아야 돈을 받는다(pads.js armed): 패드 밖으로 한 걸음 나갔다 온다
      return pd.armed === false ? this.stepOff(pd) : { x: pd.x, z: pd.z, why: 'pad' };
    }
    const nextCost = pads.length ? pads[0].remaining : Infinity;
    const pile = this.pickPile();
    const party = g.mods.party;
    const wave = this.mode === 'full' && party?.partyTime?.live && !g.unlocked.has('kingparty');
    const waveCash = pile === party?.M?.cash || pile === party?.units?.D?.shop.cfg.cash;
    // 가득 찬 돈다발은 그 계산대를 멈추게 하니, 집으러 가는 길이 아니면 먼저 줍는다
    if (pile && pile.manualFull && !this.pick && (!wave || waveCash)) return at(zoneCenter(pile.zone), 'cash');
    let cashTotal = 0;
    for (const cp of g.cashPiles()) cashTotal += cp.total;
    // 든 종류(섞어 싣기 전에는 한 종류: 맨 위). 섞어 실은 품은 아래에서 '지금 내려놓으러 갈 종류'(leadIn)로 바꾼다
    let kind = c.count ? c.kind : null;
    // 손이 비면 의도를 버린다. 다만 집으러 가는 길이면(아직 하나도 못 집었다) 그 의도를 지킨다
    if (!kind && !this.pick) this.intent = null;
    if (!c.count) {
      if (!this.pick) this.intents.clear();
      this.lead = null;
      this.combo.clear();
    }
    const mode = this.mode === 'idle' && !IDLE_NEEDS.every((id) => g.unlocked.has(id)) ? 'lazy' : this.mode;

    if (mode === 'idle') {
      this.pick = null;
      if (!kind) this.intent = null;
      if (pile && g.money + cashTotal >= nextCost) return at(zoneCenter(pile.zone), 'cash');
      return at(LAYOUT.playerStart, 'wait');
    }

    const full = mode === 'full';
    const K = g.kitchen;
    // 주문은 썰매가 서서 기다릴 때만 받는다(오가는 동안 칸이 닫힌다). lazy는 주문을 안 챙긴다
    const O = full && g.orders && g.orders.state === 'waiting' ? g.orders : null;
    const wants = (k) => !!O && O.wants(k);
    if (mixed && c.count) kind = this.leadIn(K, O, full);
    // 요리(구이·덮밥)를 들었나: 큰 사건(행차·물결·대왕 참치·고래)에는 요리를 먼저 내려놓는다. 섞어 실은 품은 어느 줄에든 있으면
    const dish = mixed ? c.countOf('gui') + c.countOf('jeon') > 0 : kind === 'gui' || kind === 'jeon';

    // 0. 왕실 행차(3단계): 오는 동안·기다리는 동안 임금님 발판(장인 전에 해체대에 참다랑어가 있으면 해체 발판)에 선다. 그 자리에 서 있어야
    //    대뱃살이 왕에게 간다(놓치면 왕실 만족 · 대관식 조건을 못 채운다). 금빛 물결·대왕 참치보다 먼저(행차가 값이 크고 75초뿐이다).
    //    바칠 것이 사슬에 하나도 없으면(카운터·해체대·레일·가두리가 다 비었다) 아래 차례대로 다른 일(섬 손일: 먹이 나르기·그물)을 한다:
    //    일손이 덜 갖춰진 섬에서 그대로 서 있으면 가두리가 굶어 끝내 못 바친다. 요리는 먼저 내려놓는다
    const RY = full && g.kingdom ? g.kingdom.royal : null;
    if (RY?.live && RY.menu) {
      const KD = g.kingdom;
      if (this.pick?.intent === 'royal') {
        const job = this.continuePick(kind, K, O);
        if (job) return job;
      }
      if (RY.hasLoad()) return at(KD.serveSpot(), 'royal');
      for (const source of RY.pickupSources()) {
        if (g.canPick(source.kind) && source.stack.count > 0 && (!source.canTake || source.canTake())) return this.startPick('royal', source.kind, source, 'royal');
      }
      if (RY.owed('otoro') > 0 && KD.bar?.shop.stack.count > 0) return at(KD.serveSpot(), 'royal');
    }
    if (RY && RY.live && !RY.menu && !dish) {
      const KD = g.kingdom;
      const B = KD.bar;
      const stock = !!B && (!!B.onBoard || B.shop.stack.count > 0 || KD.pens.some((pn) => pn && (!!pn.rail.load || pn.ripe.length > 0 || pn.growing)));
      if (stock) return at(KD.serveSpot(), 'royal');
    }

    // 0-1. 4~6단계 사건(파티 타임·바다 건너 손님 배·임금님 시식회): 모듈이 맡는다(botIntents 'urgent'). 손님 배는 그 앞에서 봇이 한 길에 모아 싣는다
    if (full) {
      const fj = this.fleetGather();
      if (fj) return fj;
    }
    // 사건 할 일이 집기인데(모듈이 startPick을 불렀다) 품에 그 종류 자리가 없으면 버린다: 갈 수는 있어도 못 집고 그 자리에 선다.
    // 같은 자리를 이어 집을 때도 확인한다(startPick이 같은 집기 객체를 그대로 둔다). 품이 김밥으로 가득 찬 채 파티 썰매 몫을 더 집으러 가면
    // 꺼내는 칸에 서서 썰매가 떠날 때까지 못 집는다
    const pickJob = (k) => {
      const save = [this.intent, this.pick, this.picks];
      const j = this.modJob('urgent', k, full, O);
      if (j && this.picks !== save[2] && this.pick && !c.fits(this.pick.kind)) {
        [this.intent, this.pick] = save;
        return null;
      }
      return j;
    };
    let urgent = pickJob(kind);
    // 4~6단계: 사건(시식회·파티 타임)이 와 있는데 든 것이 그 사건과 상관없으면 모듈은 할 일을 안 준다. 그대로 두면 스테이크를 든 채 초밥 바를
    // 오가느라 사건을 놓칠 수 있어, 빈손일 때의 사건 할 일(임금님 자리 발판·바라는 요리 집기)을 든 채로 한다.
    // 집는 할 일인데 품에 그 종류 자리가 없으면 버린다(위 pickJob)
    // 손님 배는 fleetGather 한 길이 맡는다(그 길이 '먼저 든 것을 내려놓으라'고 비워 둔 때에 나라 모듈의 한 종류 집기로 다시 들어가지 않게)
    if (!urgent && kind && full && c.mixed && this.late() && !this.fleetNeed()) urgent = pickJob(null);
    if (urgent) return urgent;

    // 1. 금빛 물결: 그물을 밟으러 간다(스테이크는 들고 가도 된다. 요리는 먼저 내려놓는다).
    //    3단계 황금 그물을 샀으면 물결 동안 그물이 혼자 던진다(밟아도 빨라지지 않는다): 가지 않는다
    if (full && g.tide && g.tide.state === 'on' && !g.unlocked.has('goldnet') && !dish) {
      const n = this.pickNet(true);
      if (n) return { x: n.zone.x, z: n.zone.z, why: 'tide' };
    }

    // 1-2. 대왕 참치: 맴도는 동안 작살 발판에 선다(스테이크는 들고 가도 된다. 요리는 먼저 내려놓는다).
    //      lazy도 간다(가만히 서 있는 사람은 아니어도, 몇 분마다 한 번 오는 큰 몫이다)
    if (g.giant && g.giant.active && !dish) return at(HARPOONS.main.pos, 'giant');

    // 1-3. 대왕 고래(3단계부터, whale.js botJob): 예고에는 다리 가운데, 쫓을 때 물기둥 발판(가짜 거품이면 두 발판 사이에서 기다린다),
    //      줄다리기는 쉬는 동안 발판, 버둥대기 예고가 시작되고 0.25초 뒤 내려섰다가 끝나고 0.25초 뒤 돌아온다. 요리는 먼저 내려놓는다.
    //      lazy도 간다(대왕 참치처럼 몇 분마다 오는 큰 몫). 보물 더미는 아래 돈다발 규칙이 줍는다
    if (g.whale && !dish) {
      const wj = g.whaleCall('botJob');
      if (wj) return wj;
    }

    // 집던 것은 정한 만큼 다 집고 떠난다
    const load = this.continuePick(kind, K, O);
    if (load) return load;

    // 1-2b. 섞어 싣기: 집기를 막 마쳤으면 내려놓을 종류를 다시 고르고(방금 집은 종류도 후보), 손에 자리가 있으면 같은 길에 더 싣는다(묶음 길)
    if (mixed && c.count) {
      kind = this.leadIn(K, O, full);
      const add = full ? this.comboPick(K, O) : null;
      if (add) return add;
    }

    // 1-3. 4~6단계: 든 것은 모듈이 어디로 갈지 맡는다(botIntents 'carry'). 주문 썰매는 4단계 문부터 오지 않는다
    const carryJob = kind ? this.modJob('carry', kind, full, O) : null;
    if (carryJob) return carryJob;

    // 2. 요리를 들고 있으면 어느 모드든 꼭 내려놓는다(요리를 든 채로 다른 일을 하면 그 요리는 영영 안 팔린다).
    //    덮밥은 주문 썰매, 창구에 자리가 있으면 창구, 둘 다 못 받으면 솥 선반에 되돌린다(Pot.back: 사람처럼. 꽉 찬 창구 앞에 서 있지 않게)
    if (kind === 'jeon') {
      if (wants('jeon')) return at(O.stand, 'order');
      if (!K.counter.canAccept('jeon') && K.pot && K.pot.back.canAccept('jeon')) return at(K.pot.back.stand, 'jeonBack');
      return at(K.stands.counterJeon, 'dinerJeon');
    }
    if (kind === 'gui') {
      if (wants('gui') && this.intent === 'order') return at(O.stand, 'order');
      const potRoom = K.pot ? space(K.pot.in) : 0;
      if (potRoom > 0 && this.intent === 'pot') return at(K.stands.potIn, 'potIn');
      if (K.counter.canAccept('gui')) return at(K.stands.counterGui, 'dinerGui');
      // 창구가 꽉 찼으면 주문이나 덮밥 솥으로 돌리고, 둘 다 안 되면 창구 앞에서 자리가 나기를 기다린다
      // (식당 손님은 계속 와서 구이를 사 간다: 기다리면 반드시 자리가 난다)
      if (wants('gui')) return at(O.stand, 'order');
      if (potRoom > 0) return at(K.stands.potIn, 'potIn');
      return at(K.stands.counterGui, 'wait');
    }

    // 2-0. 4~6단계 손일(빈손이거나 모듈 물건을 들었을 때): 모듈이 맡는다(botIntents 'work'). 그 단계 벌이의 바탕이라 섬 손일보다 먼저
    const work = this.modJob('work', kind, full, O);
    if (work) return work;

    // 2-0b. 4~6단계 재료 대기: 모둠 접시대(4단계)의 초밥이 모자라면 캠프 더미의 스테이크를 초밥 바로 나른다(쪽문 길). 접시대 초밥은 초밥 바
    //       카운터가 rail.keep접시 넘을 때만 레일로 온다. 초밥 바 재료 칸이 비면 시장 손님 몫도 못 채워 모둠에 갈 초밥이 모자란다.
    //       모둠 한 판은 초밥 수십 접시 값이라 시장 손님보다 앞선다
    if (full && this.late() && !kind) {
      const sup = this.lateSupply();
      if (sup) return sup;
    }

    // 2-1. 3단계 왕국: 정어리는 가두리 말고 받는 곳이 없다. 빈손이면 섬의 손일(해체·먹이·그물)부터: 3단계 벌이의 바탕이다.
    //      다만 바닥의 돈다발만 주우면 다음 패드를 살 수 있으면 그쪽이 먼저다(섬 손일은 늘 할 거리가 있어서, 이 줄이 없으면
    //      땅에 돈이 쌓여도 줍지 못해 다음 패드를 못 산다)
    if (full && g.kingdom && pile && g.money < nextCost && g.money + cashTotal >= nextCost) return at(zoneCenter(pile.zone), 'cash');
    if (full && g.kingdom && (kind === 'sardine' || !kind)) {
      const kj = this.kingdomJob(kind);
      if (kj) return kj;
    }

    // 2-2. 상자(2단계 항구)는 수출선 말고 받는 곳이 없다: 배가 대 있으면 싣는 칸으로. 배가 더 안 받으면 남는 상자를 선반에 되돌린다
    //      (선반 칸에 서면 든 수가 배가 살 만큼으로 맞춰진다). 선반이 꽉 찼거나 배가 들어오는 중이면 싣는 칸 앞에서 기다린다
    const HB = g.harbor;
    //      시장 조 승진(부두 깔판) 뒤에는 실을 배가 없으면 싣는 칸의 깔판에 내려놓는다(선반으로 되돌리기보다 먼저: 깔판 상자는 배가 오면 먼저 실린다)
    if (kind === 'crate') {
      if (HB && HB.ship && HB.ship.wants()) return at(HARBOR.loadStand, 'ship');
      if (HB && HB.pallet && HB.pallet.sink.canAccept('crate')) return at(HB.pallet.sink.stand, 'cratePallet');
      if (HB && HB.packer && HB.packer.back.canAccept('crate')) return at(HARBOR.packer.outStand, 'crateBack');
      return at(HARBOR.loadStand, 'wait');
    }

    // 3. 스테이크: 가득 찼거나, 더미가 다 비었거나, 갖다 줄 곳을 정하고 집었으면 내려놓으러 간다
    const heapsEmpty = g.lines.every((l) => l.source.stack.count === 0);
    const SB = full && g.market ? g.market.sushi : null;
    const PK = full && HB ? HB.packer : null;
    if (kind === 'steak' && PK && this.intent === 'pack' && space(PK.in) > 0) return at(HARBOR.packer.inStand, 'packIn');
    if (kind === 'steak' && SB && this.intent === 'sushi' && space(SB.in) > 0) return at(MARKET.sushi.inStand, 'sushiIn');
    if (kind === 'steak' && (c.full || heapsEmpty || this.intent)) {
      if (wants('steak') && this.intent !== 'grill') return at(O.stand, 'order');
      // 그릴 입구는 판매대보다 값이 크다. 요리사가 굽고 있으면 자리가 곧 나므로 그 앞에서 마저 넣는다.
      // 다만 구이 출구가 꽉 차면 요리사가 멈춰서 입구 자리가 영영 안 난다: 그때는 남은 스테이크를 판매대에 팔고 돌아온다.
      // 주방 보조(2단계)가 있으면 그릴 입구는 보조 몫이다(마당으로 내려가지 않는다)
      if (full && K && !K.prep && (space(K.grill.in) >= 2 || (this.intent === 'grill' && K.grill.cookHired && !K.grill.out.full))) return at(K.stands.grillIn, 'grillIn');
      const open = this.openTables();
      if (open.length) return at(open[0].cfg.stand, 'table');
    }

    // 항구(2단계): 수출선이 대 있고 크레인이 없으면 선반의 상자를 싣는다(배는 시간이 정해져 있다: 다른 일보다 먼저).
    // 남은 시간이 넉넉할 때만 집는다: 다 못 싣고 배가 떠나면 상자를 든 채 다음 배까지 기다린다
    if (PK && !kind) {
      const S = HB.ship;
      // 깔판이 이미 배가 바라는 만큼 쥐고 있으면(crateWant 0) 선반 상자를 집지 않는다(같은 몫을 두 번 나르지 않게)
      if (S && !HB.crane && S.wants() && PK.out.count > 0 && S.tLeft > 12 && this.crateWant() > 0) return this.startPick('ship', 'crate', PK.source, 'crate');
    }

    // 초밥 바(2단계): 장인이 없으면 재료가 있는 동안 도마 발판에 서서 썬다.
    // 재료 칸에 자리가 넉넉하면(일꾼 3호가 있어도 관광객 러시 때는) 가장 넉넉한 더미에서 스테이크를 댄다
    // 바닥의 돈다발만 주우면 다음 패드를 살 수 있을 때는 초밥 일보다 그쪽이 먼저다: 장인을 사기 전 초밥 바는 손님이 끊이지 않아
    // 썰기·재료 대기만 하다 보면 돈다발에 장인 값이 쌓여도 주우러 가지 않는다
    if (SB && !kind && pile && g.money < nextCost && g.money + cashTotal >= nextCost) return at(zoneCenter(pile.zone), 'cash');
    // 포장대가 스테이크를 받을 수 있으면(아래 8-2와 같은 조건) 초밥 재료보다 포장이 먼저다(스테이크 한 장이 상자로 훨씬 비싸다).
    // 회전 초밥은 손님이 잦아 초밥 재료부터 대면 포장할 스테이크가 줄어든다.
    // 관광객 러시 동안은 초밥 재료부터 댄다
    const packSrc = PK && !kind && space(PK.in) >= ECON.packer.pack && !PK.out.full && (!HB.packhand || PK.in.count < ECON.packer.pack) ? HB.feedSource() : null;
    const packOpen = !!(packSrc && packSrc.stack.count >= ECON.packer.pack);
    if (SB && !kind) {
      const counterRoom = SB.shop.canAccept('sushi');
      if (!SB.chefHired && (SB.in.count > 0 || SB.onBoard) && counterRoom) return at([MARKET.sushi.spot.x, MARKET.sushi.spot.z], 'sushiSpot');
      const rush = g.market.tour && g.market.tour.rushing;
      if (space(SB.in) >= 8 && (!g.market.worker3 || rush || SB.in.count < 3) && (rush || !packOpen)) {
        const src = g.market.steakSource();
        if (src && src.stack.count >= 4) return this.startPick('sushi', 'steak', src, 'heap');
      }
    }

    if (full && K) {
      const G = K.grill;
      const grillOut = { stack: G.out, stand: K.stands.grillOut };
      // 4. 요리사가 오기 전에는 내가 발판을 밟아야 그릴이 돈다(굽던 판은 끝까지 굽는다)
      if (!G.cookHired && K.stands.cookSpot && (G.in.count >= 2 || G.state === 'cook') && !G.out.full) return at(K.stands.cookSpot, 'cookSpot');
      const P = K.pot;
      const potOut = P ? { stack: P.out, stand: K.stands.potOut } : null;
      const busy = Autopilot.grillBusy(G);
      // 5. 빈손이면 주문에 실을 요리부터 챙긴다(구이는 출구에 모였거나 그릴이 굽고 있으면 그 앞에서 받는다)
      if (O && !kind) {
        if (wants('jeon') && P && P.out.count > 0) return this.startPick('order', 'jeon', potOut, 'orderPick');
        if (wants('gui') && (G.out.count >= Math.min(O.left('gui'), 4) || busy)) return this.startPick('order', 'gui', grillOut, 'orderPick');
      }
      // 6. 덮밥을 창구로: 미식가가 기다리거나, 창구 덮밥 칸이 JEON_SHELF 그릇이 안 되거나, 두 그릇 이상 나왔을 때.
      //    덮밥 일꾼(2단계)이 있으면 6·7은 일꾼 몫이다(주문에 실을 덮밥·구이는 5에서 그대로 챙긴다)
      const bowl = !!K.bowl;
      if (!kind && P && !bowl && P.out.count > 0 && (K.counter.gourmetsWaiting() > 0 || K.counter.jeonCount() < JEON_SHELF || P.out.count >= 2) && K.counter.canAccept('jeon')) return this.startPick('counter', 'jeon', potOut, 'jeongol');
      // 7. 덮밥 솥: 곧 나올 덮밥(창구·내놓는 칸·솥 받침·짓는 중)이 창구 몫보다 하나 더, 또는 기다리는 미식가와 주문 수보다
      //    적으면 그릴 출구에 서서 구이를 받아 솥에 올린다. 서빙 일꾼이 솥 몫(ECON.pot.share)을 남겨 두고, 모자라면
      //    요리사가 굽는 동안 그 자리에서 기다린다(waitGrill). 창구에 올린 덮밥은 주문에 못 싣는다: 주문 몫은 따로 더한다
      if (!kind && P && !bowl && space(P.in) >= ECON.jeon.gui) {
        const soon = K.counter.jeonCount() + P.out.count + Math.floor(P.in.count / ECON.jeon.gui) + (P.state === 'simmer' ? 1 : 0);
        const need = Math.max(JEON_SHELF + 1, K.counter.gourmetsWaiting()) + (wants('jeon') ? O.left('jeon') : 0);
        if (soon < need && (G.out.count >= ECON.jeon.gui || busy)) return this.startPick('pot', 'gui', grillOut, 'gui');
      }
      // 서빙 일꾼이 없을 때만 창구에 구이를 직접 나른다
      if (!kind && G.out.count >= 4 && !K.server && K.counter.guiCount() < 8) return this.startPick('counter', 'gui', grillOut, 'gui');
    }

    // 8. 돈다발: 다음 패드를 살 수 있을 때, 아니면 많이 쌓였을 때만
    if (pile && (g.money + cashTotal >= nextCost || pile.total >= CASH_PILE[mode])) return at(zoneCenter(pile.zone), 'cash');

    // 8-2. 포장대(2단계 항구): 상자가 초밥보다 훨씬 비싸다. 쟁반에 자리가 넉넉하고 선반이 안 찼으면
    //      스테이크를 댄다(포장 일꾼이 있으면 쟁반이 비어 갈 때만). 선반·쟁반이 다 차면(배를 기다리는 동안) 다른 일로 돌아간다
    if (packOpen) return this.startPick('pack', 'steak', packSrc, 'heap');

    // 9. 주문 썰매에 실을 스테이크(빈손이거나 스테이크를 덜 들었을 때)
    if (O && wants('steak') && this.room('steak') && (!kind || kind === 'steak')) {
      const left = O.left('steak');
      const have = this.have('steak');
      if (have >= left) {
        this.intent = 'order';
        return at(O.stand, 'order');
      }
      // 가장 많은 더미(나눔 일꾼이 있으면 가장 찬 더미, 채우는 더미는 빼고: pickHeap)
      const h = this.pickHeap(Math.min(left - have, 8));
      if (h) return this.startPick('order', 'steak', h, 'orderPick');
    }

    // 10. 그릴 입구에 자리가 있으면 가장 가까운 더미(2번, 2번 손질대 없이 연 마당이면 1번)에서 댄다. 일꾼이 더미를 계속 비워서
    //     큰 몫이 쌓이기를 기다리면 그릴이 굶는다. 작은 몫이라도 자주 나른다. 주방 보조가 있으면 보조 몫이다
    if (full && K && !K.prep && !c.full && (!kind || kind === 'steak')) {
      const room = space(K.grill.in);
      const hA = g.lines[0].source;
      const near = g.lines[1] ? g.lines[1].source : hA;
      if (room >= 4 && near.stack.count >= 3) return this.startPick('grill', 'steak', near, 'heap');
      // 요리사가 빨리 굽는다: 2번 더미가 바닥나면 1번 더미에서라도 댄다
      // (판매대 쪽은 일꾼이 이미 손님 수만큼 채우고 있어 내가 나르는 몫이 거의 안 팔린다)
      if (near !== hA && K.grill.cookHired && room >= 8 && hA.stack.count >= 8) return this.startPick('grill', 'steak', hA, 'heap');
    }

    // 11. 기본 루틴: 더미 → 판매대, 남은 것 → 판매대, 그물, 작살, 돈다발, 대기
    // 남은 칸(c.space)만큼, 다섯 장 넘게 있는 더미(pickHeap: 나눔 일꾼이 채우는 더미는 빼고 가장 찬 더미)
    //     섞어 싣는 품(화물 썰매부터)은 판매대가 받을 만큼만, 판매대 몫(의도 table)으로 집어 다 집으면 바로 나른다: 정한 곳 없는 스테이크가 품에 남아
    //     다른 물건을 집을 칸을 막지 않게 한다
    const heap = c.full ? null : this.pickHeap(Math.min(c.space(), 5));
    if (heap && c.mixed) {
      if (this.tableRoom() >= Math.min(c.space(), 5)) return this.startPick('table', 'steak', heap, 'heap');
    } else if (heap) return at(heap.stand, 'heap');
    if (kind === 'steak') {
      // 들고 있던 스테이크는 그릴에 자리가 있으면 그릴로(판매대 몫은 일꾼이 채운다. 주방 보조가 있으면 보조 몫)
      if (full && K && !K.prep && space(K.grill.in) >= 2) return at(K.stands.grillIn, 'grillIn');
      const open = g.tables.filter((t) => t.shop.canAccept());
      if (open.length) return at(open[0].cfg.stand, 'table');
      // 4~6단계: 판매대가 다 찼으면 초밥 바 재료 칸 → 김밥 말이대 넣는 칸(썰매가 떠나 든 채 남은 스테이크를 들고 서 있지 않게)
      if (full && this.late()) {
        if (SB && space(SB.in) > 0) {
          this.intent = 'sushi';
          return at(MARKET.sushi.inStand, 'sushiIn');
        }
        const R = g.mods && g.mods.party && g.mods.party.roller;
        if (R && R.sink && R.sink.canAccept('steak')) return at(R.sink.stand, 'partyRoll');
        // 통조림 공장 쟁반 · 그릴 넣는 칸(주방 보조가 있어도 자리가 있으면): 든 채 'wait'로 서 있지 않게
        if (PK && space(PK.in) > 0) {
          this.intent = 'pack';
          return at(HARBOR.packer.inStand, 'packIn');
        }
        if (K && space(K.grill.in) > 0) return at(K.stands.grillIn, 'grillIn');
      }
    }
    const n = this.pickNet(false);
    if (n) return { x: n.zone.x, z: n.zone.z, why: 'net' };
    const lineA = g.lines[0];
    if (lineA.hoist.canAccept() && !lineA.laser.heap.full) return at(HARPOONS.main.pos, 'harpoon');
    if (pile) return at(zoneCenter(pile.zone), 'cash');
    // 마당이 있으면 그릴 입구 앞에서 기다린다(들고 있던 스테이크가 저절로 들어간다. 주방 보조가 있으면 1번 더미 앞에서)
    return at(full && K && !K.prep ? K.stands.grillIn : g.lines[0].source.stand, 'wait');
  }

  // 걸음 기록(읽기만 한다): 빈손으로·들고 걸은 초(지난 프레임 움직인 빠르기 0.6 넘게), 길(빈손 → 든 손 → 빈손)마다 실은 종류 수,
  // 한 짐을 내려놓지 못하고 든 가장 긴 초(그 짐의 종류). 판은 바꾸지 않는다
  measure(dt) {
    const g = this.game;
    const p = g.player;
    const c = p.carry;
    const M = this.meter;
    const T = this.trip;
    if (dt > 0 && T && Math.hypot(p.x - T.x, p.z - T.z) / dt > 0.6) {
      if (c.count) M.walkLoaded += dt;
      else M.walkEmpty += dt;
    }
    const now = g.stats.time;
    // 못 내려놓고 든 토막이 끝났다(내려놓았거나 빈손이 됐다): 60초 넘었으면 적는다
    const longHold = (R) => {
      if (now - R.t > 60 && M.long.length < 20) {
        let why = null;
        let wn = 0;
        for (const [k, v] of Object.entries(R.why)) if (v > wn) [why, wn] = [k, v];
        M.long.push([Math.round(R.t), Math.round(now), [...R.seg].join('+'), why]);
      }
    };
    if (c.count) {
      if (!T || !T.on) this.trip = { x: p.x, z: p.z, on: true, kinds: new Set(), seg: new Set(), n: c.count, t: now, why: {} };
      const R = this.trip;
      // kinds: 이번 길에 실은 종류, seg: 지금 토막(마지막으로 내려놓은 뒤)에 든 종류
      for (const m of c.items) {
        R.kinds.add(m.userData.kind);
        R.seg.add(m.userData.kind);
      }
      // 내려놓으면(든 수가 줄면) 든 시간을 다시 잰다
      if (c.count < R.n) {
        longHold(R);
        R.t = now;
        R.why = {};
        R.seg = new Set();
        for (const m of c.items) R.seg.add(m.userData.kind);
      }
      R.n = c.count;
      const w = this.goal ? this.goal.why : '?';
      R.why[w] = (R.why[w] || 0) + dt;
      const hold = now - R.t;
      if (hold > M.maxHold) {
        M.maxHold = hold;
        M.holdKind = c.kind;
      }
    } else if (T && T.on) {
      longHold(T);
      const n = T.kinds.size;
      M.trips++;
      M.kinds[n] = (M.kinds[n] || 0) + 1;
      if (n >= 2) M.combos++;
      T.on = false;
    }
    if (this.trip) {
      this.trip.x = p.x;
      this.trip.z = p.z;
    } else this.trip = { x: p.x, z: p.z, on: false };
  }

  update(dt) {
    const g = this.game;
    // 배·놀이기구는 제 손으로 몬다
    if (g.pilot) {
      this.goal = null;
      this.path = null;
      this.pathT = 0;
      if (g.pilot.bot) g.pilot.bot(dt);
      return;
    }
    const p = g.player;
    // 섬이 솟으면 섬까지, 4단계 문 뒤(모듈이 지어지면) 새 부두까지 덮는 격자로 새로 짓는다
    if (!this.nav || this.nav.island !== islandOn() || this.nav.late !== g.modList().length > 0) this.nav = new NavGrid(g);
    this.nav.update(dt);
    this.measure(dt);
    this.decideT -= dt;
    this.pathT -= dt;
    // 대왕 고래 줄다리기: 0.25초 경계(내려서기·돌아오기)를 판단 간격(0.3초)이 놓치지 않게 그때 다시 판단한다
    if (g.whale && g.whale.state === 'tug') {
      const wk = g.whaleCall('botWake');
      if (wk < this.decideT) this.decideT = wk;
    }
    // 집던 몫을 다 집었으면 바로 다시 판단한다: 판단은 0.3초에 한 번인데 손은 0.05초에 하나씩 집어서,
    // 그대로 두면 받을 곳의 빈자리보다 네댓 개를 더 집고 그 나머지를 든 채 서 있게 된다
    if (this.pick) {
      const O = this.mode === 'full' && g.orders && g.orders.state === 'waiting' ? g.orders : null;
      if (this.have(this.pick.kind) >= this.pickWant(this.pick, g.kitchen, O) || (p.carry.mixed && !this.room(this.pick.kind))) this.decideT = 0;
    }
    if (this.decideT <= 0 || !this.goal) {
      const prev = this.goal;
      this.goal = this.decide();
      this.decideT = 0.3;
      if (!prev || prev.x !== this.goal.x || prev.z !== this.goal.z) this.pathT = 0;
    }
    if (this.pathT <= 0) {
      this.path = this.nav.find(p.x, p.z, this.goal.x, this.goal.z);
      this.pathT = 1.0;
    }
    // 막힘 풀기: 목표가 먼데 0.6초씩 두 번 내리 거의 못 움직였으면 걷기 지도와 길을 바로 새로 만든다
    // (새 설비가 길 위에 막 생겨 1.5초마다 짓는 지도에 아직 안 들어왔을 때)
    const st = this.stuck;
    st.t += dt;
    if (st.t >= 0.6) {
      const far = Math.hypot(this.goal.x - p.x, this.goal.z - p.z) > 0.4;
      st.n = far && Math.hypot(p.x - st.x, p.z - st.z) < 0.1 ? st.n + 1 : 0;
      st.x = p.x;
      st.z = p.z;
      st.t = 0;
      if (st.n >= 2) {
        st.n = 0;
        this.nav.t = 0;
        this.pathT = 0;
        // 4~6단계: 같은 자리에서 두 번 내리 막혔으면(격자 길은 있는데 몸이 못 지나가는 틈: ㄷ 북동 모서리 등) 가려던 쪽 칸을 BAN_T초 막고
        // 다른 길을 찾아 같은 틈에서 다시 막히지 않게 한다
        if (this.nav.late) {
          st.hits = Math.hypot(p.x - st.hx, p.z - st.hz) < 0.3 ? st.hits + 1 : 1;
          st.hx = p.x;
          st.hz = p.z;
          if (st.hits >= 2) {
            const w = this.path && this.path.length ? this.path[0] : [this.goal.x, this.goal.z];
            this.nav.banToward(p.x, p.z, w[0], w[1], g.stats.time + BAN_T);
            st.hits = 0;
          }
        }
      }
    }
    let tx = this.goal.x;
    let tz = this.goal.z;
    while (this.path && this.path.length) {
      const [wx, wz] = this.path[0];
      if (Math.hypot(wx - p.x, wz - p.z) < 0.35 && this.path.length > 1) this.path.shift();
      else {
        tx = wx;
        tz = wz;
        break;
      }
    }
    if (this.path && this.path.length === 1 && Math.hypot(this.path[0][0] - p.x, this.path[0][1] - p.z) < 0.35) {
      tx = this.goal.x;
      tz = this.goal.z;
    }
    const dx = tx - p.x;
    const dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.2) {
      g.input.override = { x: 0, y: 0 };
      return;
    }
    const f = g.camForward;
    const r = g.camRight;
    const s = Math.min(1, d / 0.5);
    const nx = dx / d;
    const nz = dz / d;
    g.input.override = { x: (nx * r.x + nz * r.z) * s, y: (nx * f.x + nz * f.z) * s };
  }
}
