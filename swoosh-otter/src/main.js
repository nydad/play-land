// 슝달 썰매: 화면 흐름(시작 → 스테이지 → 경주 → 결과)과 한 판의 진행.
// 한 판 = 슝달이와 맞수 넷의 경주. 3·2·1·출발! → 결승선 등수 → 큰 점프대(x1~x5) → 결과.
import { audio } from './audio.js';
import { Input } from './input.js';
import { initPlayLand } from './playland.js';
import { View } from './render/view.js';
import {
  endlessOpen, load, PLACE_BONUS, riderOpts, starCount, STAR_NAMES, store, unlocked, UPGRADES,
} from './save.js';
import { Bot } from './sim/bot.js';
import { Race } from './sim/race.js';
import { endlessCourse, STAGES, stageCourse, WORLDS } from './sim/stages.js';
import { $, buildMap, buildShop, fmt, hideAll, PLACE_TEXT, popup, show, stageLabel, titleInfo, toast } from './ui.js';

const STEP = 1 / 60;
// 검사용: ?bot=0.9면 봇이 슝달이를 탄다(?speed=4면 네 배 빠르게)
const params = new URLSearchParams(location.search);
const AUTO = params.has('bot') ? Number(params.get('bot')) || 0.9 : 0;
const SPEED = AUTO ? Math.max(1, Math.min(8, Number(params.get('speed')) || 1)) : 1;
const TIPS = {
  steer: '화면을 좌우로 밀어서 피하고 조개를 모아요',
  hop: '울타리·통나무 앞에서 톡! 깡충 넘어요',
  pad: '노란 화살표를 밟으면 슝! 빨라져요',
  flip: '높이 뜨면 톡! 공중제비\n착지하면 더 빨라져요 (다 돌고 내려야 해요)',
  finale: '패드 셋을 다 밟고 점프대 위 금빛 패드까지!\n멀리 날수록 배수가 커져요 (최고 x5)',
};

class Game {
  constructor() {
    this.save = load();
    this.view = new View($('game'));
    this.input = new Input($('game'), { onPress: () => audio.unlock(), onPause: () => this.onBack() });
    this.state = 'boot';
    this.run = null;
    this.armed = null;
    this.last = performance.now();
    this.lastShells = -1;
    this.lastPlace = 0;
    this.tipKey = null;
    this.tags = new Map();
    audio.setSfx(this.save.sfx);
    audio.setMusic(this.save.music);
    this.bind();
    // ← play land: 타던 판의 조개도 챙기고 저장한다(목록으로 나갈 때와 같게)
    initPlayLand({ save: () => { this.bankQuit(); this.saveNow(); } });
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

  // 다음에 탈 스테이지: 아직 못 깬 첫 스테이지(다 깼으면 별이 덜 찬 첫 스테이지)
  get nextIndex() {
    const i = this.save.cleared.findIndex((c, k) => !c && unlocked(this.save, k));
    if (i >= 0) return i;
    const j = this.save.stars.findIndex((b) => b !== 7);
    return j < 0 ? STAGES.length - 1 : j;
  }

  bind() {
    const tap = (id, fn) => $(id).addEventListener('click', (e) => { audio.unlock(); audio.click(); fn(e); });
    tap('btn-play', () => this.startStage(this.nextIndex));
    tap('btn-map', () => this.openMap());
    tap('btn-shop', () => this.openShop());
    tap('btn-endless', () => {
      if (!endlessOpen(this.save)) return toast('1-5를 3등 안에 들면 열려요');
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
      const run = this.run;
      if (!run) return this.openMap();
      if (!run.cleared) return this.restart();
      if (run.index + 1 < STAGES.length) this.startStage(run.index + 1);
      else this.openMap();
    });
    tap('btn-again', () => this.restart());
    tap('btn-list', () => this.openMap());
    tap('btn-retry', () => this.restart());
    tap('btn-fail-list', () => this.toTitle());
  }

  saveNow() { store(this.save); }

  // ── 화면
  // 시작 화면·목록 뒤: 다음 스테이지 출발선에 다섯이 나란히(카메라가 슝달이 둘레를 돈다)
  titleScene() {
    const i = this.nextIndex;
    const c = stageCourse(i);
    if (!this.titleRace || this.titleRace.c !== c || this.view.course !== c) {
      this.titleRace = new Race(c, { rivals: STAGES[i].rivals, seed: 5 });
      this.view.setRace(c, this.titleRace.riders, { sled: this.save.sled });
    }
    this.view.setSled(this.save.sled);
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
    this.run = null;
    if (!this.titleRace || this.view.course !== this.titleRace.c) this.titleScene();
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
        } else if (s.stars) toast(`별 ${s.stars}개를 모으면 열려요`);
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
    this.begin({ index: i, endless: false, course: stageCourse(i), label: stageLabel(i), world: st.world, rivals: st.rivals, tutorial: !!st.tutorial });
  }
  startEndless() {
    this.begin({ index: -1, endless: true, course: endlessCourse(), label: '끝없는 비탈', world: 0, rivals: null });
  }
  begin(spec) {
    const race = new Race(spec.course, {
      player: riderOpts(this.save), rivals: spec.rivals, endless: spec.endless, autopilot: AUTO, seed: (this.save.plays * 7919 + 13) % 100000,
    });
    this.view.setRace(spec.course, race.riders, { sled: this.save.sled });
    this.titleRace = null;
    this.run = { ...spec, race, rider: race.player, ended: false, endT: 0, slowT: 0, banked: false, cleared: false, flew: false };
    this.state = 'play';
    this.input.clear();
    this.input.enabled = true;
    hideAll();
    $('hud').hidden = false;
    $('hud-stage').textContent = spec.label;
    $('hud-dist').hidden = !spec.endless;
    $('hud-aval').hidden = !spec.endless;
    $('place').hidden = spec.endless;
    $('start-hint').hidden = false;
    $('tip').hidden = true;
    $('count').hidden = true;
    $('popups').textContent = '';
    this.tipKey = null;
    this.lastShells = -1;
    this.lastPlace = 0;
    this.drawDots();
    this.clearTags();
    this.save.plays++;
    this.saveNow();
    audio.playSong(spec.endless ? 0 : spec.world);
  }
  restart() {
    if (!this.run) return;
    this.bankQuit();
    const { index, endless } = this.run;
    if (endless) this.startEndless(); else this.startStage(index);
  }
  quitToMap() {
    this.bankQuit();
    this.openMap();
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    this.input.enabled = false;
    audio.slide(0, false, 0);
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
    else if (this.state === 'fail') this.toTitle();
  }

  // 도중에 그만두면 모은 조개만(배수·보너스 없이) 챙긴다
  bankQuit() {
    const run = this.run;
    if (!run || run.banked) return;
    run.banked = true;
    if (run.rider.shells > 0) this.save.shells += run.rider.shells;
    this.saveNow();
  }

  // ── 매 틱
  frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const run = this.run;
    if (this.state === 'play' && run) this.tick(dt);
    const t = now / 1000;
    if (run && (this.state === 'play' || this.state === 'pause' || this.state === 'result' || this.state === 'fail')) {
      const race = run.race;
      // 결과 화면 뒤에서도 맞수들은 마저 달린다
      if (this.state === 'result' || this.state === 'fail') {
        const n = Math.max(1, Math.ceil(dt / STEP - 1e-6));
        for (let k = 0; k < n; k++) race.step(dt / n, {});
        for (const rd of race.riders) rd.events.length = 0;
        race.events.length = 0;
      }
      const mode = race.state === 'countdown' ? 'count' : 'ride';
      this.view.render(this.state === 'pause' ? 0 : dt, { mode, t, avalanche: race.avalanche });
      if (this.state === 'play') this.drawTags();
    } else if (this.titleRace) {
      this.view.render(dt, { mode: 'title', t });
    }
    requestAnimationFrame((ts) => this.frame(ts));
  }

  tick(dt) {
    const run = this.run, race = run.race, r = run.rider;
    const raw = this.input.take();
    const inp = { du: raw.du, axis: raw.axis, tap: raw.flip };
    // 결승 점프에서 잠깐 느리게
    let simDt = dt * SPEED;
    if (run.slowT > 0) { run.slowT -= dt; simDt *= 0.4; }
    const n = Math.max(1, Math.ceil(simDt / STEP - 1e-6));
    const h = simDt / n;
    for (let k = 0; k < n; k++) {
      race.step(h, k === 0 ? inp : { axis: inp.axis });
      this.events();
    }
    audio.slide(r.v, r.riding && !r.air, r.surf);
    this.hud();
    // 사건을 놓쳐도(검사용으로 감았을 때) 판이 끝났으면 끝낸다
    if (!run.ended && race.done) this.endRun(race.caught ? 'caught' : 'finish');
    if (run.ended) {
      run.endT -= dt;
      if (run.endT <= 0 && this.state === 'play') this.finishScreen();
    }
  }

  events() {
    const run = this.run, race = run.race, view = this.view, fx = view.fx, c = run.course;
    for (const e of race.events) {
      if (e.type === 'count') {
        audio.count(e.n);
        this.showCount(String(e.n));
      } else if (e.type === 'go') {
        audio.count(0);
        this.showCount('출발!', true);
        $('start-hint').hidden = true;
      }
    }
    race.events.length = 0;
    for (const rd of race.riders) {
      const me = rd === run.rider;
      const hv = view.viewOf(rd);
      for (const e of rd.events) {
        const at = c.toWorld(e.s, e.u, e.y);
        switch (e.type) {
          case 'shell':
            if (!me) break;
            audio.shell(e.combo);
            view.world.hideShell(e.p.id);
            fx.burst('shell', c.toWorld(e.p.s, e.p.u, e.p.y - 0.2));
            if (e.combo > 0 && e.combo % 10 === 0) popup(`${e.combo} 콤보!`, 'gold', 0.34);
            break;
          case 'boost':
            if (!me) break;
            audio.perfect();
            popup(e.perfect ? '완벽한 출발!' : '출발 부스트!', 'gold big', 0.3);
            view.shake(0.3);
            break;
          case 'pad':
            if (me) {
              audio.pad(e.gold);
              view.shake(0.25);
              if (e.gold) popup('금빛 패드!', 'gold', 0.36);
            }
            fx.burst('pad', at, { gold: e.gold });
            break;
          case 'hop':
            if (me) audio.jump(false);
            break;
          case 'jump':
            if (!me) break;
            audio.jump(e.ramp);
            if (c.finish && rd.s > c.finish.lip - 3 && !run.flew) {
              run.flew = true;
              run.slowT = 1.1;
              popup('날아라!', 'big', 0.26);
            }
            break;
          case 'flip':
            if (me) audio.whoosh();
            break;
          case 'land': {
            const k = Math.min(1, (e.impact || 0) / 16);
            if (hv) hv.landed(e.impact || 0);
            fx.burst('land', at, { k });
            if (!me) break;
            audio.land(k);
            if (k > 0.5) view.shake(0.35 * k);
            if (e.flips > 0) {
              audio.flip(e.flips);
              popup(e.flips > 1 ? `공중제비 x${e.flips}! 슝!` : '공중제비! 슝!', 'gold', 0.3);
            }
            break;
          }
          case 'finale':
            fx.burst('land', at, { k: 1 });
            if (!me) break;
            audio.finish(e.mult);
            fx.burst('confetti', at, { n: 160 });
            popup(`x${e.mult}!`, 'big gold', 0.32);
            view.shake(0.5);
            this.endRun('finish');
            break;
          case 'line':
            if (!me || run.endless) break;
            {
              const p = rd.place || race.place;
              popup(`${PLACE_TEXT[p]}${p <= 3 ? '!' : ''}`, p <= 3 ? 'big gold' : 'big', 0.2);
              if (p <= 3) audio.placeUp();
            }
            break;
          case 'soft':
            fx.burst('smash', at, { color: e.kind === 'hay' ? '#f0c74a' : e.kind === 'pumpkin' ? '#ff9a3a' : '#ffffff' });
            view.world.hideObstacle(e.o);
            if (!me) break;
            audio.soft();
            popup('푹!', '', 0.36);
            break;
          case 'crash':
            fx.burst('smash', at, { color: '#ffffff' });
            if (!me) break;
            audio.crash();
            view.shake(1);
            popup(e.cause === 'flip' ? '착지 실패!' : '꽈당!', 'red', 0.32);
            break;
          case 'fall':
            if (e.cause === 'splash') {
              fx.burst('splash', c.toWorld(e.s, e.u, e.level > -1e8 ? e.level + 0.1 : e.y));
              if (me) { audio.splash(); popup('풍덩!', 'red', 0.32); }
            } else if (me) {
              audio.fallAway();
              popup('으아아~', 'red', 0.32);
            }
            break;
          case 'wall':
            if (me) { audio.wall(); fx.burst('wall', at); }
            break;
          case 'bump':
            if (me) { audio.bump(); view.shake(0.3); }
            break;
          case 'caught':
            if (me) { audio.fail(); this.endRun('caught'); }
            break;
          default:
        }
      }
      rd.events.length = 0;
    }
  }

  showCount(text, go = false) {
    const el = $('count');
    el.hidden = false;
    el.textContent = text;
    el.className = `count${go ? ' go' : ''}`;
    void el.offsetWidth;
    el.classList.add('pop');
    clearTimeout(this.countTimer);
    this.countTimer = setTimeout(() => { el.hidden = true; }, go ? 800 : 900);
  }

  endRun(how) {
    const run = this.run;
    if (run.ended) return;
    run.ended = how;
    run.endT = how === 'finish' ? 2.3 : 1.4;
  }

  // 결과: 3등 안이면 다음 스테이지가 열린다. 조개 = (모은 조개 + 등수 보너스) × 배수
  finishScreen() {
    const run = this.run, race = run.race, r = run.rider;
    this.input.enabled = false;
    audio.slide(0, false, 0);
    this.clearTags();
    run.banked = true;
    if (run.endless) return this.endlessScreen();
    this.state = 'result';
    const i = run.index;
    const place = r.place || race.place;
    const mult = Math.max(1, r.mult || 1);
    const bonus = PLACE_BONUS[place] || 0;
    const reward = (r.shells + bonus) * mult;
    const cleared = place <= 3;
    run.cleared = cleared;
    const firstClear = cleared && !this.save.cleared[i];
    const before = this.save.stars[i];
    let bits = before;
    if (cleared) bits |= 1;
    if (place === 1) bits |= 2;
    if (mult >= 5) bits |= 4;
    const newOnes = [0, 1, 2].filter((k) => (bits & (1 << k)) && !(before & (1 << k)));
    this.save.stars[i] = bits;
    if (cleared) this.save.cleared[i] = true;
    this.save.best[i] = this.save.best[i] ? Math.min(this.save.best[i], place) : place;
    this.save.bestMult[i] = Math.max(this.save.bestMult[i], mult);
    this.save.shells += reward;
    this.saveNow();
    show('result');
    $('res-stage').textContent = run.label;
    $('res-title').textContent = cleared ? (place === 1 ? '1등 골인!' : '골인!') : '아쉬워요!';
    const pl = $('res-place');
    pl.textContent = PLACE_TEXT[place];
    pl.className = `podium p${place}`;
    $('res-stars').querySelectorAll('i').forEach((el, k) => {
      el.className = bits & (1 << k) ? `on${newOnes.includes(k) ? ' new' : ''}` : '';
      el.title = STAR_NAMES[k];
      el.style.animationDelay = `${0.35 + Math.max(0, newOnes.indexOf(k)) * 0.3}s`;
    });
    newOnes.forEach((k, n) => setTimeout(() => audio.star(n), 380 + n * 300));
    const missing = [0, 1, 2].filter((k) => !(bits & (1 << k)));
    $('res-star-note').textContent = missing.length ? `다음 별: ${STAR_NAMES[missing[0]]}` : '별 셋 다 모았어요!';
    $('res-shells').textContent = fmt(r.shells);
    $('res-bonus').textContent = `+${fmt(bonus)}`;
    $('res-x').textContent = `x${mult}`;
    this.countUp($('res-total'), reward);
    // 순위표(아직 결승선을 안 넘은 맞수는 지금 자리 순서대로)
    const ol = $('res-standings');
    ol.textContent = '';
    for (const rd of race.standings()) {
      const li = document.createElement('li');
      li.className = rd === r ? 'me' : '';
      li.innerHTML = `<i style="background:${rd === r ? '#2f8cff' : rd.info.sled}"></i><span>${rd === r ? '슝달' : rd.info.name}</span>`;
      ol.append(li);
    }
    const notes = [];
    if (!cleared) notes.push('3등 안에 들면 다음 스테이지가 열려요');
    if (firstClear && i % 5 === 4 && i + 1 < STAGES.length) notes.push(`${WORLDS[STAGES[i + 1].world].name}이(가) 열렸어요!`);
    if (firstClear && i === 4) notes.push('끝없는 비탈도 열렸어요!');
    if (newOnes.length) notes.push(`새 별 ${newOnes.length}개 · 모두 ${starCount(this.save)}/60`);
    if (cleared && mult < 5) notes.push('패드 셋 + 금빛 패드를 밟으면 x5!');
    $('res-note').textContent = notes.slice(0, 2).join(' · ');
    $('btn-next').textContent = !cleared ? '다시 도전!' : i + 1 < STAGES.length ? '다음 스테이지 ▶' : '스테이지 목록';
    if (!cleared) audio.fail();
  }

  endlessScreen() {
    const run = this.run, r = run.rider;
    this.state = 'fail';
    const dist = Math.round(r.s);
    const best = dist > this.save.endless;
    if (best) this.save.endless = dist;
    this.save.shells += r.shells;
    this.saveNow();
    show('fail');
    $('fail-line').textContent = `${fmt(dist)} m${best ? ' · 최고 기록!' : ''}`;
    $('fail-prog').style.width = '0';
    requestAnimationFrame(() => { $('fail-prog').style.width = `${Math.min(100, (dist / Math.max(dist, this.save.endless)) * 100)}%`; });
    $('fail-note').textContent = `최고 ${fmt(this.save.endless)} m · 모은 조개 ${fmt(r.shells)}개`;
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
  hud() {
    const run = this.run, race = run.race, r = run.rider;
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
    const dots = $('prog-dots').children;
    if (!run.endless) {
      const p = r.place || race.place;
      if (p !== this.lastPlace) {
        const box = $('place');
        $('place-n').textContent = p;
        box.className = `place p${p}`;
        if (this.lastPlace && p < this.lastPlace && race.state === 'race') {
          audio.placeUp();
          void box.offsetWidth;
          box.classList.add('up');
        }
        this.lastPlace = p;
      }
      race.riders.forEach((rd, k) => { if (dots[k]) dots[k].style.left = `${rd.progress * 100}%`; });
      $('prog-fill').style.width = `${r.progress * 100}%`;
    } else {
      $('hud-dist').textContent = `${fmt(r.s)} m`;
      const gap = Math.max(0, r.s - race.avalanche.s);
      $('aval-gap').textContent = fmt(gap);
      $('hud-aval').classList.toggle('near', gap < 25);
      const k = (r.s % 1000) / 1000;
      $('prog-fill').style.width = `${k * 100}%`;
      if (dots[0]) dots[0].style.left = `${k * 100}%`;
    }
    if (race.state === 'race' && !$('start-hint').hidden) $('start-hint').hidden = true;
    this.tips(r);
  }
  tips(r) {
    const run = this.run, c = run.course;
    let key = null;
    if (!run.endless && run.index <= 2) {
      for (const sgn of c.signs) if (r.s > sgn.s - 26 && r.s < sgn.s + 6) key = sgn.key;
      if (!key && c.finish && r.s > c.finish.runup - 10 && r.s < c.finish.lip - 18) key = 'finale';
    }
    if (key && !run.tutorial && (this.save.seen[key] || 0) > 2) key = null;
    if (key !== this.tipKey) {
      if (key) this.save.seen[key] = (this.save.seen[key] || 0) + 1;
      this.tipKey = key;
      const tip = $('tip');
      tip.hidden = !key;
      if (key) tip.innerText = TIPS[key] || '';
    }
  }
  drawDots() {
    const box = $('prog-dots');
    box.textContent = '';
    for (const rd of this.run.race.riders) {
      const el = document.createElement('b');
      if (rd === this.run.rider) el.className = 'me';
      else el.style.background = rd.info.sled;
      box.append(el);
    }
  }
  // 맞수 머리 위 이름표
  drawTags() {
    const run = this.run, view = this.view, r = run.rider;
    const box = $('tags');
    for (const rd of run.race.riders) {
      if (rd === r) continue;
      let el = this.tags.get(rd);
      if (!el) {
        el = document.createElement('span');
        el.className = 'tag';
        el.textContent = rd.info.name;
        el.style.setProperty('--c', rd.info.sled);
        box.append(el);
        this.tags.set(rd, el);
      }
      const hv = view.viewOf(rd);
      const ds = rd.s - r.s;
      const p = hv && ds > -4 && ds < 70 && hv.root.visible ? view.screenOf(hv.pos.clone().setY(hv.pos.y + 1.9)) : null;
      if (!p) { el.hidden = true; continue; }
      el.hidden = false;
      el.style.transform = `translate(${p.x.toFixed(0)}px, ${p.y.toFixed(0)}px) translate(-50%, -100%)`;
      el.style.opacity = String(Math.max(0.4, Math.min(1, 1.25 - ds / 60)));
    }
  }
  // 검사용: 경주를 그리지 않고 s미터까지 감는다(봇이 탄다)
  skipTo(s) {
    const run = this.run;
    if (!run) return;
    const bot = new Bot(run.rider, { skill: 0.9, seed: 3, shells: true });
    for (let k = 0; k < 60 * 300 && run.rider.s < s && !run.race.done; k++) {
      run.race.step(STEP, run.race.state === 'countdown' ? {} : bot.input(STEP));
      for (const rd of run.race.riders) rd.events.length = 0;
      run.race.events.length = 0;
    }
  }
  clearTags() {
    for (const el of this.tags.values()) el.remove();
    this.tags.clear();
  }
}

const game = new Game();
window.__swoosh = game; // 브라우저 검사(tests/smoke.mjs)가 상태를 읽는다
game.boot();
