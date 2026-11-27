// 4~6단계의 큰 사건은 EventDirector의 시간표·pity·짧은 배너·끝 조건 알림을 쓴다.
// 파티 타임(partyTime, 4단계) · 바다 건너 손님 배(fleet, 5단계) · 임금님 시식회(tasting, 6단계)가 이 감독을 물려받는다.
// 큰 소쿠리·김밥 말이대·등롱 줄 같은 파티 소품은 src/art/party.js에서 만든다.
//
// 감독의 한 바퀴는 off(시계가 돈다) → warn(예고 warn초) → live(dur초 동안 받는다) → leave(끝 연출 leave초) → off다.
// 시계가 다 됐는데 다른 큰 사건이 와 있거나 대왕 고래 시계가 다 됐거나 시작할 수 없으면 적어도 쉼이 끝날 때까지 미룬다(game.eventBusy·eventRestLeft).
// 바라는 수는 다 채운 수(stat)로 고르고(wants, 끝 값 되풀이), 같은 수를 pity.after번 내리 놓치면 pity.less 적게(첫 수 아래로는 안 내린다).
// 끝 조건(그 단계 끝 해금의 needs[stat])만큼 차면 그 사건이 끝난 뒤 한 번 알린다(FIRSTS `${stat}3`: parties3·fleets3·tastings3).
// 다음 단계 문을 사면 바탕 감독은 새 사건을 부르지 않는다(retired). 대연회 뒤 손님 배는 돌아오고 임금님 시식회는 계속 열린다.
// 파티 타임은 6단계 문에서 모둠 창이 닫혀 끝없는 판에서도 오지 않는다.
// 저장에는 다음 사건까지 남은 초와 연달아 놓친 수를 적는다. 진행 중에 저장하면 다음 사건까지 가장 긴 간격을 두고, 예고·진행 중이던 사건은 놓친 것으로 센다.
//
// 물려받는 쪽이 채우는 고리(없으면 기본값):
//   title()·sub(need, less)   시작 배너 제목·아랫줄      onWarn() · onLive() · onTick(dt) · onLeave(full)   연출
//   got()                     지금까지 받은 수(기본 this.gotN)      payout(total, full)   받은 값을 어디로 보낼지 정한다.
//   canStart()                지금 시작해도 되나(기본 true: 손이 다른 일 중이면 false)
//   startBlock()              시작을 막는 손 쪽 까닭: 'away'(허브에서 멀다) · 'idle'(한동안 안 움직였다) · 그 밖의 값(기다리면 풀린다) · null
//
// 미뤄진 까닭은 waitWhy()가 준다('busy' · 'away' · 'idle' · null): 할 일 줄·끝 조건 줄이 멈춘 초읽기 대신 까닭을 말하게 한다.
// 'busy'일 때 막는 사건은 waitOn()(열쇠), 그 이름은 EVENT_NAME[열쇠]다.
import { finiteNum, STAGES } from './config.js';
import { clock } from './tide.js';

// 쉼 때문에 미룰 때 쉼보다 이만큼 더(초): 쉼이 끝난 뒤 첫 프레임에 시작한다
const REST_PAD = 0.05;
// 마지막 끝 해금(대연회)을 열면 물러난 감독도 다시 사건을 부른다(retired)
const LAST_FINALE = STAGES[STAGES.length - 1].finale;
// 큰 사건 열쇠(game.eventLive) → 화면 이름: 미뤄진 사건이 무엇 때문에 기다리는지 말할 때 쓴다
export const EVENT_NAME = { royal: '왕실 행차', whale: '대왕 고래', guest: '배웅 고래 차례', party: '파티 타임', nation: '손님 배', fest: '임금님 시식회' };

export class EventDirector {
  // name: 감독 이름(partyTime·fleet·tasting), key: 단계 모듈 열쇠(party·nation·fest: game.eventBusy의 열쇠·배너 꾸밈 t-…),
  // cfg: { first, every, everyPre?, everyLate?, warn?, dur, leave?, wants, pity?, payMult, tip, compactFrom?, resumeClamp },
  // stat: 다 채운 수 통계(parties·fleets·tastings), missStat: 놓친 수 통계, finale: 그 단계 끝 해금 id(연 뒤로는 everyLate)
  constructor(game, mod, { name, key, cfg, stat, missStat, finale }) {
    this.game = game;
    this.mod = mod;
    this.name = name;
    this.key = key;
    this.cfg = cfg;
    this.stat = stat;
    this.missStat = missStat;
    this.finale = finale;
    // 다음 단계 문을 사면 바탕 감독이 새 사건을 부르지 않는다. 마지막 단계에는 다음 문이 없다.
    const si = STAGES.findIndex((S) => S.finale === finale);
    this.until = si >= 0 && STAGES[si + 1] ? STAGES[si + 1].door : null;
    this.state = 'off';
    this.t = cfg.first;
    this.missRun = 0;
    this.held = 0;
    this.need = 0;
    this.gotN = 0;
    this.tLeft = 0;
    // 끝 조건만큼 찬 사건 뒤의 한 번 알림을 기다리나
    this.readyDue = false;
  }

  get live() {
    return this.state === 'warn' || this.state === 'live';
  }

  get busy() {
    return this.state !== 'off';
  }

  // 다음 단계 문을 사고 대연회를 열기 전에는 바탕 감독이 새 사건을 부르지 않는다.
  get retired() {
    const u = this.game.unlocked;
    return !!this.until && u.has(this.until) && !u.has(LAST_FINALE);
  }

  // 지금까지 받은 수(물려받는 쪽이 셈을 따로 하면 덮는다)
  got() {
    return this.gotN;
  }

  // 다음 사건까지 [짧게, 길게]: 끝 조건이 남은 동안 everyPre, 그 뒤 every, 끝을 연 뒤로는 everyLate
  gap() {
    const C = this.cfg;
    const g = this.game;
    if (C.everyPre && (g.stats[this.stat] || 0) < g.needGoal(this.stat)) return C.everyPre;
    if (C.everyLate && this.finale && g.unlocked.has(this.finale)) return C.everyLate;
    return C.every;
  }

  // 지난 사건 수(다 채운 것 + 놓친 것)
  past() {
    const st = this.game.stats;
    return (st[this.stat] || 0) + (st[this.missStat] || 0);
  }

  // 다음 사건이 바랄 수(난수를 안 쓴다). wants가 없으면 0(물려받는 쪽이 따로 센다)
  needFor() {
    const W = this.cfg.wants;
    if (!Array.isArray(W) || !W.length) return 0;
    const base = W[Math.min(this.game.stats[this.stat] || 0, W.length - 1)];
    const P = this.cfg.pity;
    return P && this.missRun >= P.after ? Math.max(W[0], base - P.less) : base;
  }

  canStart() {
    return true;
  }

  // 시작을 막는 손 쪽 까닭(물려받는 쪽이 덮는다). 기본은 없음
  startBlock() {
    return null;
  }

  // 시계가 다 된 대왕 고래(곧 온다)가 사건 자리를 먼저 갖는다: 고래가 쉼·다른 사건을 기다리는 동안 이 사건도 같이 기다린다.
  // 그러지 않으면 쉼이 끝난 첫 프레임에 이 사건이 먼저 시작해 고래가 몇 분씩 밀린다(5단계 손님 배). 문턱 전(gated) 고래는 안 본다.
  // 고래를 막는 것이 큰 사건·쉼이 아니면(단계 끝 축하 · 곧 올 대왕 참치) 기다리지 않는다: 그것까지 기다리면 이 사건이 끝없이 밀릴 수 있다
  whaleDue() {
    const g = this.game;
    const W = g.whale;
    if (!W || W.gated || W.state !== 'off' || !(W.t <= 0)) return false;
    if (g.eventLive('whale') !== null || g.eventRestLeft() > 0) return true;
    return typeof W.canStart === 'function' && W.canStart() === true;
  }

  // 배웅 고래가 오기 전에는 아직 차례를 기다리는 중이다.
  waitOn() {
    const g = this.game;
    const k = g.eventLive(this.key);
    if (k !== null) return k;
    if (g.whaleCall('guestWaiting') === true) return 'guest';
    return this.whaleDue() ? 'whale' : null;
  }

  // 왜 미뤄졌나(읽기만 한다): 'busy' 다른 큰 사건이 와 있거나 대왕 고래가 곧 온다(waitOn) · 'away' 플레이어가 허브에서 멀다 ·
  // 'idle' 플레이어가 한동안 안 움직였다 · 'berth' 손님 배 칸에 화물선이 아직 있다 · null 미뤄지지 않았다(사건 뒤 쉼만 남았으면 시계가 그대로 돌아 까닭을 말할 것이 없다).
  // 미뤄 다시 센 시계(held초부터) 안에서만 본다: 손으로 늦춘 시계(t > held)는 미룬 것이 아니다.
  // 파티 타임의 startBlock은 허브 밖을 'yard'라고 부른다: 'away'로 읽는다
  waitWhy() {
    if (this.state !== 'off' || !(this.held > 0) || this.t > this.held || this.retired) return null;
    if (this.waitOn() !== null) return 'busy';
    const b = this.startBlock();
    if (b === 'away' || b === 'yard') return 'away';
    // 'berth'(손님 배: 문 때 대 있던 화물선이 아직 배 칸에 있다)는 그대로 넘긴다: 까닭 없이 짧은 초읽기만 되풀이하지 않게
    return b === 'idle' || b === 'berth' ? b : null;
  }

  title() {
    return this.name;
  }

  sub(need, less) {
    return less ? `조금만 바라요 · ${need}` : `${need}`;
  }

  onWarn() {}

  onLive() {}

  onTick(dt) {
    void dt;
  }

  onLeave(full) {
    void full;
  }

  // 받은 값을 내주고 실제 낸 돈을 돌려준다. 다 채운 보상은 바탕이 배율과 팁을 적용해 넘긴다.
  payout(total, full) {
    void full;
    return total;
  }

  // 받은 것의 값(물려받는 쪽이 센다: 기본 0)
  value() {
    return 0;
  }

  start() {
    const g = this.game;
    const C = this.cfg;
    this.held = 0;
    this.need = this.needFor();
    this.gotN = 0;
    const W = C.wants;
    const less = Array.isArray(W) && W.length && this.need < W[Math.min(g.stats[this.stat] || 0, W.length - 1)];
    const compact = C.compactFrom && this.past() + 1 >= C.compactFrom;
    g.announce(this.title(), this.sub(this.need, less), this.key, compact ? { compact: true } : {});
    if (C.warn > 0) {
      this.state = 'warn';
      this.tLeft = C.warn;
      this.onWarn();
    } else this.goLive();
  }

  goLive() {
    this.state = 'live';
    this.tLeft = this.cfg.dur;
    this.onLive();
  }

  // full: 다 받았다. 받은 값(다 채웠으면 payMult배 + tip)을 내주고 통계를 센다
  finish(full) {
    const g = this.game;
    const C = this.cfg;
    if (this.state !== 'live') return 0;
    this.state = 'leave';
    this.tLeft = C.leave || 0;
    let total = this.value();
    if (full) total = total * (C.payMult || 1) + (C.tip || 0);
    total = Math.round(total);
    const paid = this.payout(total, full);
    if (full) {
      g.stats[this.stat] = (g.stats[this.stat] || 0) + 1;
      this.missRun = 0;
      const need = g.needGoal(this.stat);
      if (need > 0 && g.stats[this.stat] === need) this.readyDue = true;
    } else {
      g.stats[this.missStat] = (g.stats[this.missStat] || 0) + 1;
      this.missRun++;
    }
    this.onLeave(full);
    if (!(this.tLeft > 0)) this.toOff();
    return paid;
  }

  toOff() {
    this.state = 'off';
    const [a, b] = this.gap();
    this.t = a + Math.random() * (b - a);
  }

  update(dt) {
    const g = this.game;
    switch (this.state) {
      case 'off': {
        // 물러난 사건의 시계는 짧은 간격 아래로 내려가지 않는다. 손님 배는 대연회 뒤 이 시계부터 다시 센다.
        if (this.retired) {
          this.t = Math.max(this.t, this.gap()[0]);
          this.held = 0;
          break;
        }
        this.t -= dt;
        if (this.t <= 0 && (g.eventBusy(this.key) || this.whaleDue() || !this.canStart())) {
          this.t = Math.max(5, g.eventRestLeft(this.key) + REST_PAD);
          this.held = this.t;
        }
        if (this.t <= 0) this.start();
        break;
      }
      case 'warn':
        this.tLeft -= dt;
        if (this.tLeft <= 0) this.goLive();
        break;
      case 'live':
        this.tLeft -= dt;
        this.onTick(dt);
        if (this.state === 'live' && (this.got() >= this.need || this.tLeft <= 0)) this.finish(this.got() >= this.need);
        break;
      case 'leave':
        this.tLeft -= dt;
        if (this.tLeft <= 0) this.toOff();
        break;
      default:
        break;
    }
    // 끝 조건만큼 찬 사건 뒤 한 번 알림(사건이 끝나 쉴 때: 결과 배너와 겹치지 않게)
    if (this.readyDue && this.state === 'off') {
      const fk = `${this.stat}3`;
      if (g.firsts.has(fk)) this.readyDue = false;
      else if (g.canNotifyOnce(fk)) {
        const fin = g.needGoalId(this.stat);
        g.notifyOnce(fk, `${g.finaleName(fin) || '끝'} 조건을 채웠어요!`, fin ? g.needsCount(g.padById.get(fin).def, true) : '');
        this.readyDue = false;
      }
    }
  }

  // 다음 사건까지 남은 초(딱지): 사건 사이 쉼이 더 남았으면 쉼이 끝날 때까지
  dueIn() {
    return Math.max(0, this.t, this.game.eventRestLeft(this.key));
  }

  statusText() {
    if (this.state === 'warn') return `${this.title()} · ${clock(this.tLeft)}`;
    if (this.state === 'live') return `${this.title()} ${Math.min(this.got(), this.need)}/${this.need} · ${clock(this.tLeft)}`;
    return null;
  }

  serialize() {
    const t = this.state === 'off' ? Math.max(0, Math.round(this.t * 10) / 10) : this.gap()[1];
    return { t, miss: this.missRun, cut: this.live };
  }

  restore(d) {
    const [a, b] = this.cfg.resumeClamp || [5, 260];
    const o = d && typeof d === 'object' ? d : {};
    const v = finiteNum(o.t);
    const top = this.gap()[1];
    this.t = Math.min(Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : top, top);
    const n = Math.floor(finiteNum(o.miss));
    this.missRun = Number.isFinite(n) ? Math.max(0, Math.min(99, n)) : 0;
    if (o.cut === true) {
      this.missRun = Math.min(99, this.missRun + 1);
      this.game.stats[this.missStat] = (this.game.stats[this.missStat] || 0) + 1;
    }
  }
}
