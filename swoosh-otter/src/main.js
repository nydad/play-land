// 슝달 썰매: 화면 흐름(시작 → 스테이지 → 달리기 → 골인/꽈당)과 한 판의 진행.
import { audio } from './audio.js';
import { Input } from './input.js';
import { initPlayLand } from './playland.js';
import { View } from './render/view.js';
import { SLEDS } from './render/models.js';
import {
  endlessOpen, load, pearlCount, riderOpts, store, unlocked, UPGRADES,
} from './save.js';
import { Bot } from './sim/bot.js';
import { Rider, stageReward } from './sim/rider.js';
import { endlessCourse, STAGES, stageCourse, WORLDS } from './sim/stages.js';
import { $, buildMap, buildShop, fmt, hideAll, popup, show, stageLabel, titleInfo, toast } from './ui.js';

const STEP = 1 / 60;
// 검사용: ?bot=1이면 봇이 달린다(?speed=4면 네 배 빠르게)
const params = new URLSearchParams(location.search);
const AUTO = params.has('bot') ? Number(params.get('bot')) || 1 : 0;
const SPEED = AUTO ? Math.max(1, Math.min(8, Number(params.get('speed')) || 1)) : 1;
const TIPS = {
  steer: '화면을 좌우로 밀어서 장애물을 피해요',
  pad: '노란 화살표를 밟으면 슝! 빨라져요',
  flip: '점프하면 화면을 톡! 공중제비를 돌아요\n땅에 닿기 전에 다 돌아야 해요',
  soft: '눈사람·짚더미는 부딪혀도 괜찮지만 느려져요',
  fish: '물고기를 먹으면 신바람! 잠깐 아무것도 무섭지 않아요',
  gap: '빠르게 달려서 구멍을 훌쩍 넘어요',
  finale: '패드를 셋 다 밟고 점프대 위 금빛 패드까지!\n멀리 날수록 배수가 커져요 (최고 x5)',
};

// 시작 화면에서 슝달이가 쉬는 자리: 출발 문에서 떨어지고 둘레에 장애물·구멍·점프대가 없는 곳
function titleSpot(c) {
  const busy = (s) => c.obstacles.some((o) => Math.abs(o.s - s) < 16) || c.ramps.some((r) => r.s0 < s + 14 && r.s0 + r.len > s - 14)
    || c.pads.some((p) => Math.abs(p.s - s) < 10);
  for (let s = 40; s < Math.min(260, c.length - 20); s += 2) {
    let hole = false;
    for (let i = Math.floor(s - 12); i < s + 16; i++) if (c.hole[i]) hole = true;
    if (!hole && !busy(s)) return s;
  }
  return 40;
}

class Game {
  constructor() {
    this.save = load();
    this.view = new View($('game'));
    this.input = new Input($('game'), { onPress: () => this.onPress(), onPause: () => this.onBack() });
    this.state = 'boot';
    this.run = null;
    this.armed = null;
    this.last = performance.now();
    this.slowT = 0;
    this.lastShells = -1;
    this.tipKey = null;
    audio.setSfx(this.save.sfx);
    audio.setMusic(this.save.music);
    this.bind();
    // ← play land: 타던 판의 조개도 챙기고 저장한다(목록으로 나갈 때와 같게)
    initPlayLand({ save: () => { if (this.run && !this.run.ended) this.bankFail(); this.saveNow(); } });
    $('version').textContent = `v${typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'}`;
  }

  async boot() {
    try { await document.fonts.load('40px Jua'); } catch { /* 글꼴 없이도 */ }
    this.toTitle();
    requestAnimationFrame((t) => this.frame(t));
    document.body.classList.remove('boot');
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.state === 'play') this.pause();
        audio.pause(true);
      } else audio.pause(false);
    });
  }

  // 다음에 탈 스테이지: 아직 못 깬 첫 스테이지(다 깼으면 마지막)
  get nextIndex() {
    const i = this.save.cleared.findIndex((c, k) => !c && unlocked(this.save, k));
    return i < 0 ? STAGES.length - 1 : i;
  }

  bind() {
    const tap = (id, fn) => $(id).addEventListener('click', (e) => { audio.unlock(); audio.click(); fn(e); });
    tap('btn-play', () => this.startStage(this.nextIndex));
    tap('btn-map', () => this.openMap());
    tap('btn-shop', () => this.openShop());
    tap('btn-endless', () => {
      if (!endlessOpen(this.save)) return toast('1-5 헛간 지름길을 깨면 열려요');
      this.startEndless();
    });
    for (const id of ['btn-sfx', 'btn-sfx2']) tap(id, () => { this.save.sfx = !this.save.sfx; audio.setSfx(this.save.sfx); this.saveNow(); titleInfo(this.save, this.nextIndex); });
    for (const id of ['btn-music', 'btn-music2']) tap(id, () => { this.save.music = !this.save.music; audio.setMusic(this.save.music); this.saveNow(); titleInfo(this.save, this.nextIndex); });
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { audio.click(); this.toTitle(); }));
    document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
      audio.click();
      document.querySelectorAll('.tab').forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', String(x === t)); });
      $('shop-sleds').hidden = t.dataset.tab !== 'sleds';
      $('shop-ups').hidden = t.dataset.tab !== 'ups';
    }));
    tap('btn-pause', () => this.pause());
    tap('btn-resume', () => this.resume());
    tap('btn-restart', () => this.restart());
    tap('btn-quit', () => this.quitToMap());
    tap('btn-next', () => {
      const i = this.run.index;
      if (i + 1 < STAGES.length) this.startStage(i + 1);
      else this.openMap();
    });
    tap('btn-again', () => this.restart());
    tap('btn-list', () => this.openMap());
    tap('btn-retry', () => { this.bankFail(); this.restart(); });
    tap('btn-fail-list', () => { this.bankFail(); this.openMap(); });
    tap('btn-revive', () => this.revive());
  }

  saveNow() { store(this.save); }

  // ── 화면
  titleScene() {
    const i = this.nextIndex;
    const c = this.run?.course && this.state !== 'play' ? this.run.course : stageCourse(i);
    if (this.view.course !== c) this.view.setCourse(c, { sled: this.save.sled });
    this.titleRider = new Rider(c, riderOpts(this.save));
    const at = titleSpot(c);
    this.titleRider.s = at;
    this.titleRider.y = c.groundAt(at, 0) ?? c.elevAt(at);
    audio.playSong(4);
  }
  toTitle() {
    this.state = 'title';
    this.run = null;
    this.input.enabled = false;
    $('hud').hidden = true;
    show('title');
    titleInfo(this.save, this.nextIndex);
    this.titleScene();
  }
  openMap() {
    if (this.run) this.run = null;
    if (this.state === 'play' || this.state === 'pause' || this.state === 'result' || this.state === 'fail' || !this.titleRider) this.titleScene();
    this.state = 'map';
    this.input.enabled = false;
    $('hud').hidden = true;
    show('map');
    buildMap(this.save, (i) => { audio.click(); this.startStage(i); }, this.nextIndex);
  }
  openShop() {
    this.state = 'shop';
    show('shop');
    this.armed = null;
    this.refreshShop();
  }
  refreshShop() {
    buildShop(this.save, {
      armed: this.armed,
      onSled: (s, own, can) => {
        audio.click();
        if (own) {
          if (!this.save.owned.includes(s.id)) this.save.owned.push(s.id);
          this.save.sled = s.id;
          this.view.setSled(s.id);
          this.saveNow();
          toast(`${s.name}! 멋져요`);
        } else if (s.pearls) toast(`진주 ${s.pearls}개를 모으면 열려요`);
        else if (!can) toast(`조개가 ${fmt(s.price - this.save.shells)}개 더 있어야 해요`);
        else if (this.armed !== s.id) this.armed = s.id;
        else {
          this.save.shells -= s.price;
          this.save.owned.push(s.id);
          this.save.sled = s.id;
          this.view.setSled(s.id);
          this.armed = null;
          this.saveNow();
          audio.buy();
          toast(`${s.name}을(를) 샀어요!`);
        }
        this.refreshShop();
      },
      onUp: (key, price) => {
        if (this.save.shells < price) return;
        this.save.shells -= price;
        this.save.up[key]++;
        this.saveNow();
        audio.buy();
        toast(`${UPGRADES[key].name} 강화!`);
        this.refreshShop();
      },
    });
  }

  // ── 한 판
  startStage(i) {
    const st = STAGES[i];
    const course = stageCourse(i);
    this.begin({ index: i, endless: false, course, label: stageLabel(i), world: st.world });
  }
  startEndless() {
    this.begin({ index: -1, endless: true, course: endlessCourse(), label: '끝없는 비탈', world: 0 });
  }
  begin(run) {
    this.view.setCourse(run.course, { sled: this.save.sled });
    this.run = { ...run, rider: new Rider(run.course, riderOpts(this.save)), revives: 0, started: false, ended: false, endT: 0 };
    this.bot = AUTO ? new Bot(this.run.rider, { skill: AUTO, seed: 7 }) : null;
    this.state = 'play';
    this.slowT = 0;
    this.input.clear();
    this.input.enabled = true;
    hideAll();
    $('hud').hidden = false;
    $('hud-stage').textContent = run.label;
    $('hud-dist').hidden = !run.endless;
    $('hud-pearls').hidden = run.endless;
    $('start-hint').hidden = false;
    $('fever').hidden = true;
    $('tip').hidden = true;
    $('popups').textContent = '';
    this.tipKey = null;
    this.lastShells = -1;
    this.drawHearts(true);
    this.drawPearls();
    this.drawCheckpoints();
    this.save.plays++;
    audio.playSong(run.endless ? 0 : run.world);
    audio.setFever(false);
  }
  restart() {
    if (!this.run) return;
    const { index, endless } = this.run;
    if (endless) this.startEndless(); else this.startStage(index);
  }
  quitToMap() {
    if (this.run && !this.run.ended) this.bankShells(this.run.rider.shells);
    this.openMap();
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    this.input.enabled = false;
    show('pause');
  }
  resume() {
    if (this.state !== 'pause') return;
    this.state = 'play';
    this.input.clear();
    this.input.enabled = true;
    hideAll();
    this.last = performance.now();
  }
  // Esc·안드로이드 뒤로
  onBack() {
    if (this.state === 'play') this.pause();
    else if (this.state === 'pause') this.resume();
    else if (this.state === 'map' || this.state === 'shop') this.toTitle();
    else if (this.state === 'result') this.openMap();
    else if (this.state === 'fail') { this.bankFail(); this.openMap(); }
  }
  onPress() {
    audio.unlock();
    const r = this.run?.rider;
    if (this.state === 'play' && r && r.state === 'ready') this.go();
  }
  go() {
    const r = this.run.rider;
    r.start();
    this.run.started = true;
    $('start-hint').hidden = true;
  }

  bankShells(n) {
    if (n > 0) this.save.shells += n;
    this.saveNow();
  }
  bankFail() {
    const run = this.run;
    if (!run || run.banked) return;
    run.banked = true;
    this.bankShells(run.rider.shells);
  }

  // ── 매 틱
  frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.state === 'play' && this.run) this.tick(dt);
    const run = this.run;
    if (run && (this.state === 'play' || this.state === 'pause' || this.state === 'result' || this.state === 'fail')) {
      this.view.render(this.state === 'pause' ? 0 : dt, run.rider, 'ride');
    } else if (this.titleRider) {
      this.view.render(dt, this.titleRider, 'title');
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  tick(dt) {
    const run = this.run, r = run.rider;
    const inp = this.input.take();
    if (r.state === 'ready' && (Math.abs(inp.du) > 0.05 || inp.axis || this.bot)) this.go();
    // 결승 점프에서 잠깐 느리게
    let simDt = dt * SPEED;
    if (this.slowT > 0) { this.slowT -= dt; simDt *= 0.45; }
    const n = Math.max(1, Math.ceil(simDt / STEP - 1e-6));
    const h = simDt / n;
    for (let k = 0; k < n; k++) {
      r.step(h, this.bot ? this.bot.input(h) : k === 0 ? inp : { axis: inp.axis });
      this.events(r);
    }
    // 미끄러지는 소리
    audio.slide(r.v, r.riding && !r.air, r.surf);
    this.hud(r, dt);
    // 끝난 뒤 잠깐 보여 주고 결과
    if (run.ended) {
      run.endT -= dt;
      if (run.endT <= 0 && this.state === 'play') this.finishScreen();
    }
  }

  events(r) {
    const view = this.view, fx = view.fx;
    for (const e of r.events) {
      const at = this.view.course.toWorld(e.s, e.u, e.y);
      switch (e.type) {
        case 'shell': {
          audio.shell(e.combo);
          fx.burst('shell', e.at ? this.view.course.toWorld(e.at.s, e.at.u, e.at.y) : at);
          if (e.combo > 0 && e.combo % 10 === 0) popup(`${e.combo} 콤보!`, 'gold', 0.34);
          break;
        }
        case 'fever':
          audio.fish();
          audio.setFever(true);
          fx.burst('fish', at);
          popup('신바람!', 'pink big', 0.3);
          view.shake(0.5);
          break;
        case 'feverEnd': audio.setFever(false); break;
        case 'pearl':
          audio.pearl();
          fx.burst('pearl', e.at ? this.view.course.toWorld(e.at.s, e.at.u, e.at.y) : at);
          popup('진주!', 'mint big', 0.3);
          this.drawPearls();
          break;
        case 'pad':
          audio.pad(e.gold);
          fx.burst('pad', at, { gold: e.gold });
          if (e.gold) popup('금빛 패드!', 'gold', 0.36);
          view.shake(0.25);
          break;
        case 'boost': audio.pad(false); popup('출발 부스트!', 'gold', 0.36); break;
        case 'jump':
          audio.jump(e.ramp);
          if (e.finale) { this.slowT = 0.55; popup('날아라!', 'big', 0.28); }
          break;
        case 'flipDone': audio.flip(e.n); break;
        case 'land': {
          const k = Math.min(1, (e.impact || 0) / 16);
          audio.land(k);
          fx.burst('land', at, { k });
          view.hero.bump(0.6 + k);
          if (k > 0.5) view.shake(0.35 * k);
          if (e.flips > 0 && !e.finale) popup(e.flips > 1 ? `공중제비 x${e.flips}! +${e.flips * 3}` : `공중제비! +3`, 'gold', 0.3);
          if (e.finale) {
            if (e.flips > 0) popup(`공중제비 x${e.flips}! +${e.flips * 10}`, 'gold', 0.24);
            popup(`x${e.mult}`, 'big', 0.36);
          }
          break;
        }
        case 'hit': fx.burst('smash', at, { color: '#ffffff' }); break;
        case 'crash':
          audio.crash();
          view.shake(1);
          popup(e.cause === 'flip' ? '착지 실패!' : '꽈당!', 'red', 0.32);
          break;
        case 'soft':
          audio.soft();
          fx.burst('smash', at, { color: e.kind === 'hay' ? '#f0c74a' : '#ffffff' });
          popup('푹!', '', 0.36);
          break;
        case 'smash':
          audio.smash();
          fx.burst('smash', at, { color: '#ffffff' });
          popup('+2', 'gold', 0.38);
          break;
        case 'fall':
          if (e.cause === 'splash') {
            audio.splash();
            const c = this.view.course;
            fx.burst('splash', c.toWorld(e.s, e.u, c.below[Math.floor(e.s)] + 0.1));
            popup('풍덩!', 'red', 0.32);
          } else {
            audio.fallAway();
            popup('으아아~', 'red', 0.32);
          }
          break;
        case 'wall': audio.wall(); fx.burst('wall', at); break;
        case 'heart': audio.heart(); this.drawHearts(); break;
        case 'respawn': this.drawHearts(); break;
        case 'checkpoint': audio.checkpoint(); popup('체크포인트!', 'mint', 0.3); break;
        case 'dead': this.endRun('dead'); break;
        case 'finish':
          audio.finish(e.mult);
          fx.burst('confetti', at, { n: 160 });
          this.endRun('finish');
          break;
        default:
      }
    }
    r.events.length = 0;
  }

  endRun(how) {
    const run = this.run;
    run.ended = how;
    run.endT = how === 'finish' ? 2.0 : 1.0;
    audio.setFever(false);
    if (how === 'dead') audio.fail();
  }

  finishScreen() {
    const run = this.run, r = run.rider;
    this.input.enabled = false;
    audio.slide(0, false, 0);
    if (run.endless) return this.endlessScreen();
    if (run.ended === 'dead') {
      this.state = 'fail';
      show('fail');
      $('fail-stage').textContent = run.label;
      $('fail-line').textContent = '하트를 다 썼어요';
      $('fail-prog').style.width = '0';
      requestAnimationFrame(() => { $('fail-prog').style.width = `${Math.round(r.progress * 100)}%`; });
      $('fail-note').textContent = `${Math.round(r.progress * 100)}% 왔어요 · 모은 조개 ${fmt(r.shells)}개는 챙겨요`;
      this.reviveButton();
      return;
    }
    // 골인
    this.state = 'result';
    const i = run.index;
    const reward = stageReward(r);
    const firstClear = !this.save.cleared[i];
    const before = this.save.pearls[i];
    let bits = before;
    for (const k of r.pearls) bits |= 1 << k;
    const newOnes = [0, 1, 2].filter((k) => (bits & (1 << k)) && !(before & (1 << k)));
    this.save.pearls[i] = bits;
    this.save.cleared[i] = true;
    this.save.bestMult[i] = Math.max(this.save.bestMult[i], r.finishMult);
    this.save.shells += reward;
    this.saveNow();
    show('result');
    $('res-stage').textContent = run.label;
    const m = $('res-mult');
    m.textContent = `x${r.finishMult}`;
    m.className = `mult m${r.finishMult}`;
    $('res-pearls').querySelectorAll('i').forEach((el, k) => {
      el.className = bits & (1 << k) ? `on${newOnes.includes(k) ? ' new' : ''}` : '';
      el.style.animationDelay = `${0.3 + newOnes.indexOf(k) * 0.25}s`;
    });
    $('res-shells').textContent = fmt(r.shells);
    $('res-x').textContent = `x${r.finishMult}`;
    this.countUp($('res-total'), reward);
    const notes = [];
    if (firstClear && i % 5 === 4 && i + 1 < STAGES.length) notes.push(`${WORLDS[STAGES[i + 1].world].name}이(가) 열렸어요!`);
    if (firstClear && i === 4) notes.push('끝없는 비탈도 열렸어요!');
    if (newOnes.length) notes.push(`새 진주 ${newOnes.length}개 · 모두 ${pearlCount(this.save)}/60`);
    if (r.finishMult < 5) notes.push('패드 셋 + 금빛 패드를 밟으면 x5!');
    $('res-note').textContent = notes.slice(0, 2).join(' · ');
    $('btn-next').textContent = i + 1 < STAGES.length ? '다음 스테이지 ▶' : '스테이지 목록';
  }

  endlessScreen() {
    const run = this.run, r = run.rider;
    this.state = 'fail';
    const dist = Math.round(r.s);
    const best = dist > this.save.endless;
    if (best) this.save.endless = dist;
    this.saveNow();
    show('fail');
    $('fail-stage').textContent = '끝없는 비탈';
    $('fail-line').textContent = `${fmt(dist)} m${best ? ' · 최고 기록!' : ''}`;
    $('fail-prog').style.width = `${Math.min(100, (dist / Math.max(dist, this.save.endless)) * 100)}%`;
    $('fail-note').textContent = `최고 ${fmt(this.save.endless)} m · 모은 조개 ${fmt(r.shells)}개는 챙겨요`;
    this.reviveButton();
  }

  reviveCost() { return 150 + 100 * this.run.revives; }
  reviveButton() {
    const cost = this.reviveCost();
    const have = this.save.shells + this.run.rider.shells;
    const b = $('btn-revive');
    b.hidden = this.run.rider.state !== 'dead';
    b.disabled = have < cost;
    b.innerHTML = `<i class="ico-shell"></i> ${fmt(cost)}개로 이어 타기`;
  }
  revive() {
    const run = this.run, r = run.rider;
    const cost = this.reviveCost();
    if (r.state !== 'dead' || this.save.shells + r.shells < cost) return;
    const fromRun = Math.min(r.shells, cost);
    r.shells -= fromRun;
    this.save.shells -= cost - fromRun;
    this.saveNow();
    run.revives++;
    r.revive(1);
    r.events.length = 0;
    if (this.bot) this.bot = new Bot(r, { skill: AUTO, seed: 8 });
    run.ended = false;
    this.state = 'play';
    this.input.clear();
    this.input.enabled = true;
    hideAll();
    this.drawHearts(true);
    audio.playSong(run.endless ? 0 : run.world);
  }

  countUp(el, to) {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 900);
      el.textContent = fmt(to * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ── 표시
  hud(r, dt) {
    if (r.shells !== this.lastShells) {
      const el = $('hud-shells');
      el.textContent = fmt(r.shells);
      if (this.lastShells >= 0) {
        const chip = el.parentElement;
        chip.classList.remove('bump');
        void chip.offsetWidth;
        chip.classList.add('bump');
      }
      this.lastShells = r.shells;
    }
    const p = r.progress;
    if (!this.run.endless) {
      $('prog-fill').style.width = `${p * 100}%`;
      $('prog-otter').style.left = `${p * 100}%`;
    } else {
      const m = Math.round(r.s);
      $('hud-dist').textContent = `${fmt(m)} m`;
      const span = 1000;
      const k = (r.s % span) / span;
      $('prog-fill').style.width = `${k * 100}%`;
      $('prog-otter').style.left = `${k * 100}%`;
    }
    const fever = $('fever');
    if (r.feverT > 0 && r.riding) {
      fever.hidden = false;
      $('fever-fill').style.width = `${(r.feverT / r.opts.feverTime) * 100}%`;
    } else fever.hidden = true;
    this.tips(r);
    void dt;
  }
  tips(r) {
    const c = this.run.course;
    let key = null;
    for (const sgn of c.signs) if (r.s > sgn.s - 26 && r.s < sgn.s + 6) key = sgn.key;
    if (!key && c.finish && this.run.index <= 2 && r.s > c.finish.lip - 128 && r.s < c.finish.lip - 18) key = 'finale';
    if (key !== this.tipKey) {
      this.tipKey = key;
      const tip = $('tip');
      tip.hidden = !key;
      if (key) tip.innerText = TIPS[key];
    }
  }
  drawHearts(reset = false) {
    const r = this.run.rider;
    const box = $('hearts');
    if (reset || box.children.length !== r.maxHearts) {
      box.textContent = '';
      for (let k = 0; k < r.maxHearts; k++) box.append(document.createElement('i'));
    }
    [...box.children].forEach((el, k) => {
      const off = k >= r.hearts;
      if (off && !el.classList.contains('off')) el.classList.add('lose');
      el.classList.toggle('off', off);
    });
  }
  drawPearls() {
    const r = this.run.rider;
    const had = this.run.index >= 0 ? this.save.pearls[this.run.index] : 0;
    $('hud-pearls').querySelectorAll('i').forEach((el, k) => {
      el.classList.toggle('on', r.pearls.includes(k));
      el.style.opacity = !r.pearls.includes(k) && had & (1 << k) ? '0.75' : '';
    });
  }
  drawCheckpoints() {
    const c = this.run.course;
    const box = $('prog-cps');
    box.textContent = '';
    if (this.run.endless || !c.finish) return;
    for (let k = 1; k < c.checkpoints.length; k++) {
      const el = document.createElement('i');
      el.style.left = `${(c.checkpoints[k].s / c.finish.lip) * 100}%`;
      box.append(el);
    }
  }
}

void SLEDS;
const game = new Game();
window.__swoosh = game; // 브라우저 검사(tests/smoke.mjs)가 상태를 읽는다
game.boot();
