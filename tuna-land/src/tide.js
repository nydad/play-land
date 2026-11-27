// 금빛 물결(코드에서는 tide): 몇 분마다 바다에 금빛 물결이 몰려오고, 그동안 그물로 퍼 올린 참치가 황금일 때가 많다.
// 그물은 발판을 밟고 있어야 돌아서 이 값은 손으로 뛴 만큼만 나온다(로봇팔은 그물을 안 쓴다).
// game.goldChanceNet()이 state를 보고 그물의 황금 확률을 정한다. 저장하지 않는다(다음 물때까지의 시간만 events.tideIn).
import * as THREE from 'three';
import { DECK_Y, ECON } from './config.js';

const T = ECON.tide;
// 물때 도중(예고·물결)에 저장한 판이 다시 열 때 기다리는 가장 긴 값: 예고 + 물결 + 간격의 긴 끝(배율 1). 불러올 때 위 끝(resumeClamp[1])이
// 이보다 짧으면 이 값까지 받는다(자르면 그냥 기다린 것보다 일찍 온다)
const LONGEST = T.warn + T.dur + T.every[1];
const _p = new THREE.Vector3();
// 물때 물결 색(fx.Ripples의 색 칸). 팔레트에 없는 효과 색이라 여기 둔다
const RIPPLE_GOLD = '#ffd04a';
// 5단계(참치 나라)부터 물때 이름은 '참치 떼', 물결은 은빛이다.
const RIPPLE_SCHOOL = '#cfeaff';
// 참치 떼인가(5단계 모듈이 섰다)
const school = (g) => !!(g.mods && g.mods.nation);

export function clock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class TideDirector {
  // rnd: 다음 물때까지의 간격을 고르는 난수(시험용으로 바꿔 끼운다)
  constructor(game, rnd = Math.random) {
    this.game = game;
    this.rnd = rnd;
    // off → warn(T.warn초 예고) → on(T.dur초) → off
    this.state = 'off';
    this.t = T.firstDelay;
    // 이번 물때에 그물로 건진 황금 참치 수
    this.n = 0;
    this.rippleT = 0;
  }

  // 지금 단계에서 남은 초
  get left() {
    return Math.max(0, this.t);
  }

  get active() {
    return this.state === 'on';
  }

  get warning() {
    return this.state === 'warn';
  }

  // 그물이 황금 참치를 건질 때 net.js가 부른다
  onGold() {
    if (this.state === 'on') this.n++;
  }

  update(dt) {
    const g = this.game;
    this.t -= dt;
    switch (this.state) {
      case 'off':
        if (this.t <= 0) {
          this.state = 'warn';
          this.t = T.warn;
          // 시간이 적힌 예고라 줄을 서지 않고 바로 띄운다(앞 알림 뒤에서 기다리면 'n초 뒤'가 틀린 말이 된다).
          // 3단계 황금 그물을 산 뒤로는 그물이 혼자 던진다(net.js): 할 일이 없는 소식이라 짧은 배너로 줄을 선다
          if (school(g)) g.announce('참치 떼가 몰려와요!', `${T.warn}초 뒤 · 큰 그물이 한 번에 더 많이 떠요`, 'tide', { compact: true });
          else if (g.unlocked && g.unlocked.has('goldnet')) g.announce('금빛 물결!', `${T.warn}초 뒤 · 황금 그물이 혼자 던져요`, 'tide', { compact: true });
          else g.announce('금빛 물결이 몰려와요!', `${T.warn}초 뒤 · 그물 발판을 밟으면 황금 참치가 잘 걸려요`, 'tide', { urgent: true });
          g.audio.tide();
        }
        break;
      case 'warn':
        if (this.t <= 0) {
          this.state = 'on';
          this.t = T.dur;
          this.n = 0;
          g.stats.tides++;
          g.audio.tideOn();
          g.buzz([30, 50, 30]);
          for (let i = 0; i < 8; i++) this.ripple(1.4 + Math.random() * 0.8);
          if (g.emit) g.emit('tideOn');
        }
        break;
      case 'on':
        if (this.t <= 0) {
          // 끝났다는 알림은 띄우지 않는다. 건진 것이 있으면 가까운 그물 위에 몇 마리였는지만 띄운다
          g.audio.tideOff();
          if (this.n > 0 && g.nets.length) {
            const p = g.player;
            let near = g.nets[0];
            for (const n of g.nets) if (Math.hypot(n.mx - p.x, n.mz - p.z) < Math.hypot(near.mx - p.x, near.mz - p.z)) near = n;
            g.ui.floatText(_p.set(near.mx, DECK_Y + 2.6, near.mz), `황금 참치 ${this.n}마리!`, 'money tip big');
          }
          this.state = 'off';
          // 다음 물결까지의 간격은 5단계 왕관 등대 빛(crownlight)이 줄인다(game.tideScale, 난수는 한 번만 뽑는다).
          this.t = (T.every[0] + this.rnd() * (T.every[1] - T.every[0])) * (g.tideScale ? g.tideScale() : 1);
          if (g.emit) g.emit('tideOff', this.n);
        }
        break;
      default:
        break;
    }
    // 예고부터 끝까지 그물이 던지는 바다에 물결이 인다(어디로 가면 되는지 보인다)
    if (this.state === 'off') return;
    this.rippleT -= dt;
    if (this.rippleT > 0) return;
    this.rippleT = 0.3;
    this.ripple(1.1 + Math.random() * 0.6);
  }

  // 그물마다 던지는 바다 위 아무 자리에 금빛 물결 하나
  ripple(size) {
    const g = this.game;
    for (const n of g.nets) {
      n.local(0.5 + (Math.random() - 0.5) * 2.6, 0.03, -(n.reach[0] + Math.random() * (n.reach[1] - n.reach[0])), _p);
      g.ripples.spawn(_p.x, _p.z, size, 1.3, 0.03, school(g) ? RIPPLE_SCHOOL : RIPPLE_GOLD);
    }
  }

  // 상태 칩 문구(null이면 숨김)
  statusText() {
    const name = school(this.game) ? '참치 떼' : '금빛 물결';
    if (this.state === 'warn') return `${name} 곧 · ${clock(this.t)}`;
    if (this.state === 'on') return `${name} ${clock(this.t)}`;
    return null;
  }

  // events.tideIn: 다음 물때 예고까지 남은 초. 물때 도중(예고·물결)이면 다시 열 때 그 물때는 끝난 것이고, 다음 예고는 남은 물때 시간
  // (예고 중이면 물결 길이까지) + 간격의 긴 끝(지금 배율로) 뒤다. 다시 열어도 그냥 기다린 것보다 일찍 오지 않는다(왕실 행차·대왕 참치와 같다).
  // 난수 차례를 지키려고 간격은 물결이 끝날 때 굴린다. 아직 정한 값이 없으므로 긴 끝을 적는다.
  serialize() {
    if (this.state === 'off') return Math.max(0, this.t);
    const g = this.game;
    const left = Math.max(0, this.t) + (this.state === 'warn' ? T.dur : 0);
    return left + T.every[1] * (g.tideScale ? g.tideScale() : 1);
  }

  restore(tideIn) {
    const [a, b] = T.resumeClamp;
    this.state = 'off';
    this.n = 0;
    this.t = typeof tideIn === 'number' && Number.isFinite(tideIn) ? Math.min(Math.max(b, LONGEST), Math.max(a, tideIn)) : T.firstDelay;
  }
}
