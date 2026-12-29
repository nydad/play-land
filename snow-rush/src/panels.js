import { icon } from './art.js';
import { COURSE, timeText } from './course.js';
import { media } from './gfx.js';
import { challenge, progress, streakText, currentDay } from './daily.js';
import { KITS, goals, hex, totalStars } from './progression.js';
const $ = (id) => document.getElementById(id);
const key = (text) => `<kbd>${text}</kbd>`;
const action = (id, kind, symbol, name) =>
  `<button class="slanted ${kind}" id="${id}"><span>${icon(symbol)}${name}</span></button>`;
const head = (title, symbol, close = true) =>
  `<header><i>${icon(symbol)}</i><h2 id="panel-title">${title}</h2>${close ? '<button class="close circle" id="back" aria-label="닫기">' + icon('close') + '</button>' : ''}</header>`;
const instruction = (glyph, title, copy) =>
  `<div class="control-row"><div class="key">${glyph}</div><div><b>${title}</b><small>${copy}</small></div></div>`;
function challenges(id, mask, gained = 0) {
  return (
    '<div class="challenges">' +
    goals(id)
      .map(({ label }, i) => {
        const bit = 1 << i,
          done = !!(mask & bit);
        return (
          '<span aria-label="' +
          label +
          (done ? ' 달성' : ' 미달성') +
          '" class="' +
          (done ? 'earned' : '') +
          (gained & bit ? ' latest' : '') +
          '" style="--n:' +
          i +
          '">' +
          icon('star') +
          '<b>' +
          label +
          '</b></span>'
        );
      })
      .join('') +
    '</div>'
  );
}
export class Panels {
  constructor(game) {
    this.game = game;
    this.dialog = $('dialog');
    this.panel = $('panel');
    this.open = '';
    this.dialog.addEventListener('click', (e) => {
      if (e.target === this.dialog) this.dismiss();
    });
  }
  render(kind, html) {
    if (!this.open) this.previous = document.activeElement;
    this.open = kind;
    this.game.clearKeys();
    this.game.audio.click();
    this.dialog.hidden = false;
    $('options').hidden = true;
    this.panel.className = kind;
    this.panel.innerHTML = html;
    this.dialog.scrollTop = 0;
    if ($('back')) $('back').onclick = () => this.dismiss();
    this.panel.setAttribute('tabindex', '-1');
    this.panel.focus({ preventScroll: true });
    $('menu').inert = true;
    $('hud').inert = true;
  }
  close() {
    this.open = '';
    this.dialog.hidden = true;
    this.panel.innerHTML = '';
    $('menu').inert = false;
    $('hud').inert = false;
    $('options').hidden = this.game.state !== 'menu';
    if (this.previous?.isConnected) this.previous.focus({ preventScroll: true });
  }
  dismiss() {
    if (this.open === 'locker' && this.game.state === 'results') {
      this.results(this.game.isRecord);
      return;
    }
    if (this.open === 'results') return this.game.home();
    if (this.open === 'paused') return this.game.resume();
    if (this.game.state === 'paused') return this.pause();
    this.game.audio.click(false);
    this.close();
  }
  enter() {
    if (this.open === 'paused') this.game.resume();
    else if (this.open === 'results') this.game.start();
    else if (this.open === 'courses') this.applyCourse();
    else this.dismiss();
  }
  trap(e) {
    const list = Array.from(this.panel.querySelectorAll('button:enabled,input:enabled')).filter(
      (el) => el.getClientRects().length
    );
    const now = list.indexOf(document.activeElement);
    const dir = e.shiftKey ? -1 : 1;
    list[now < 0 ? (dir === 1 ? 0 : list.length - 1) : (now + dir + list.length) % list.length]?.focus();
    e.preventDefault();
  }
  showCourses() {
    const game = this.game;
    this.choice = game.course;
    const cards = COURSE.map((c) => {
      const b = game.best[c.id],
        stars = totalStars([game.stars[c.id]]);
      return `<button class="course" data-num="${c.id}" style="--tint:${c.color}">
     <div class="cover"><img src="${media(c.sky + '.webp')}" draggable="false" alt=""><span class="tag">0${c.id + 1}</span><i class="tick">${icon('check')}</i></div>
     <div class="course-meta">
       <strong>${c.name}${stars ? '<span class="course-stars">' + icon('star') + stars + '/5</span>' : ''}</strong>
       <div class="trail-line"><small>${c.level}</small><span>${(c.length / 1000).toFixed(1)} km</span></div>
       <div class="best-line"><span>${icon('trophy')}최고 기록</span><b>${b ? timeText(b.time) : '--:--.--'}</b></div>
     </div>
    </button>`;
    }).join('');
    const task = (this.task = challenge());
    const history = game.daily,
      record = history.day === task.day && history.best;
    const streak = streakText(history, task.day),
      won = history.last === task.day;
    const daily =
      '<button id="daily" data-num="3" aria-pressed="false"><i class="day-icon">' +
      icon('bolt') +
      '</i><div class="day-desc"><strong>오늘의 레이스 <small>' +
      task.date +
      '</small></strong>' +
      '<span>' +
      task.name +
      ' · ' +
      task.goal +
      '</span></div><div class="day-time">' +
      (record ? '<b>' + timeText(record.time) + '</b>' : '') +
      '<small>' +
      (won ? icon('check') : '') +
      (streak || '매일 자정 갱신') +
      '</small></div><i class="daily-mark">' +
      icon('check') +
      '</i></button>';
    this.render(
      'courses',
      head('코스 선택', 'mountain') +
        '<div class="course-grid">' +
        cards +
        '</div>' +
        daily +
        '<div class="choose-action">' +
        action('launch', 'primary', 'play', '레이스 시작') +
        '</div>'
    );
    this.select(this.choice);
    for (let el of this.panel.querySelectorAll('[data-num]'))
      el.onclick = () => {
        game.audio.click();
        this.select(Number(el.dataset.num));
      };
    $('launch').onclick = () => this.applyCourse();
  }
  select(choice) {
    const count = COURSE.length + 1;
    this.choice = (choice + count) % count;
    for (let el of this.panel.querySelectorAll('[data-num]')) {
      const yes = Number(el.dataset.num) === this.choice;
      el.classList.toggle('selected', yes);
      el.setAttribute('aria-pressed', String(yes));
    }
  }
  applyCourse() {
    const g = this.game;
    if (this.choice === COURSE.length) {
      if (this.task.day !== currentDay()) {
        this.showCourses();
        this.select(COURSE.length);
        return;
      }
      g.normalCourse = g.course;
      g.dayTask = this.task;
      g.course = this.task.id;
    } else g.course = this.choice;
    g.save();
    g.start();
  }
  locker() {
    const g = this.game,
      n = totalStars(g.stars);
    const suits = KITS.map((kit, i) => {
      const active = i === g.kit,
        locked = n < kit.need;
      return (
        '<button data-suit="' +
        i +
        '" class="suit" style="--accent:' +
        hex(kit.scarf) +
        ';--offset:' +
        (i * 100) / 3 +
        '%" aria-pressed="' +
        active +
        '" ' +
        (locked ? 'disabled' : '') +
        '>' +
        '<div class="model"></div><strong>' +
        kit.name +
        '</strong><small>' +
        (locked ? icon('lock') + '별 ' + kit.need + '개' : active ? icon('check') + '장착 중' : '장착') +
        '</small></button>'
      );
    }).join('');
    const progress = COURSE.map(
      (c) =>
        '<div class="course-goals"><div><strong>' +
        c.name +
        '</strong><small>' +
        timeText(g.best[c.id]?.time) +
        '</small></div>' +
        challenges(c.id, g.stars[c.id]) +
        '</div>'
    ).join('');
    this.render(
      'locker',
      head('도전 과제와 장비', 'trophy') +
        '<div class="gear" style="--picture:url(' +
        media('outfits.webp') +
        ')">' +
        suits +
        '</div>' +
        '<div class="record-heading"><b>코스별 도전 과제</b><span>' +
        icon('star') +
        n +
        ' / 15</span></div>' +
        '<div class="record-book">' +
        progress +
        '</div>' +
        '<p class="gear-note">별을 모으면 새 장비가 열립니다. 모든 장비의 속도는 같습니다.</p>' +
        action('done-locker', 'primary', 'check', '확인')
    );
    $('done-locker').onclick = () => this.dismiss();
    for (const b of this.panel.querySelectorAll('.suit:not(:disabled)'))
      b.onclick = () => {
        g.kit = Number(b.dataset.suit);
        g.save();
        g.audio.click();
        for (const other of this.panel.querySelectorAll('.suit:not(:disabled)')) {
          other.setAttribute('aria-pressed', String(other === b));
          other.querySelector('small').innerHTML = other === b ? icon('check') + '장착 중' : '장착';
        }
      };
  }
  help() {
    const t = this.game.touch;
    this.render(
      'help',
      head('조작법', 'gamepad') +
        '<p>결승선까지 자동으로 가속합니다. 라이벌 다섯 명을 추월해 <b>1위</b>로 들어오세요.</p><div class="control-list">' +
        instruction(
          key(icon('left')) + key(icon('right')),
          '방향 전환',
          t
            ? '화살표를 누르거나 화면을 좌우로 드래그하세요.'
            : '방향키나 A · D로 회전합니다. 마우스로 드래그해도 됩니다.'
        ) +
        instruction(
          key(t ? icon('jump') : 'SPACE'),
          '점프와 공중 트릭',
          '울타리는 뛰어넘고 바위는 피하세요. 공중에서 한 번 더 누르면 트릭! 평지에서 연속으로 뛰면 추가 가속이 줄어듭니다.'
        ) +
        instruction(
          key(t ? icon('bolt') : 'SHIFT'),
          '부스트',
          '번개를 모으거나 앞선 선수를 바짝 따라 충전하세요. 32%부터 쓸 수 있고, 100%에서는 최고 270 km/h까지 가속합니다.'
        ) +
        instruction(
          '<i style="color:#5cefff;font-size:1.36em">' +
            icon('pad') +
            '</i><i style="color:#ffad31;font-size:1.36em">' +
            icon('pad') +
            '</i>',
          '가속 패드와 점프대',
          '파란 패드는 순간 가속, 주황 점프대는 높이 도약합니다.'
        ) +
        '</div><p class="tip">카운트다운에 숫자 1이 보일 때 부스트를 누르세요.</p>' +
        action('ok', 'primary', 'check', '확인')
    );
    $('ok').onclick = () => this.dismiss();
  }
  setup() {
    const g = this.game,
      s = g.settings;
    const style = (label, attr, symbol, options) =>
      `<div class="setting"><span>${icon(symbol)}${label}</span><div class="picker">${options.map(([id, name]) => `<button data-prop="${attr}" data-opt="${id}" aria-pressed="${attr === 'ghost' ? s.ghost === (id === 'on') : s[attr] === id}">${name}</button>`).join('')}</div></div>`;
    const range = (prop, label, symbol) =>
      `<label class="setting"><span>${icon(symbol)}${label}</span><input id="val-${prop}" type="range" min="0" max="100" step="1" value="${s[prop]}" aria-label="${label}"><output id="n-${prop}">${s[prop]}</output></label>`;
    this.render(
      'settings-panel',
      head('설정', 'settings') +
        '<div class="settings-block">' +
        range('music', '배경 음악', 'music') +
        range('sfx', '효과음', 'sound') +
        style('화면 효과', 'motion', 'eye', [
          [true, '켬'],
          [false, '줄이기'],
        ]) +
        style('최고 기록 고스트', 'ghost', 'watch', [
          ['on', '표시'],
          ['off', '숨김'],
        ]) +
        style('그래픽', 'quality', 'gauge', [
          ['auto', '자동'],
          ['high', '고화질'],
          ['low', '경량'],
        ]) +
        '<p class="setting-explain">고스트는 내 최고 기록을 따라 달립니다. 고스트와 그래픽 설정은 다음 레이스부터 적용됩니다.</p></div>' +
        action('ok', 'primary', 'check', '확인')
    );
    for (const name of ['music', 'sfx']) {
      $('val-' + name).oninput = (e) => {
        s[name] = Number(e.target.value);
        $('n-' + name).textContent = s[name];
        if (s[name] && s.mute) g.mute();
        g.audio.setLevels();
        g.save();
      };
      $('val-' + name).onchange = () => g.audio.click();
    }
    for (const b of this.panel.querySelectorAll('[data-opt]')) {
      b.onclick = () => {
        const { prop, opt } = b.dataset;
        s[prop] = prop === 'motion' ? opt === 'true' : prop === 'ghost' ? opt === 'on' : opt;
        for (const el of this.panel.querySelectorAll('[data-prop="' + prop + '"]'))
          el.setAttribute('aria-pressed', String(el === b));
        g.audio.click();
        g.save();
      };
    }
    $('ok').onclick = () => this.dismiss();
  }
  pause() {
    const game = this.game;
    this.render(
      'paused',
      head('일시 정지', 'pause', false) +
        `<div class="pause-title">${COURSE[game.course].name} &nbsp; · &nbsp; ${timeText(Math.max(0, game.race.time))}</div>` +
        '<div class="panel-buttons">' +
        action('resume', 'primary', 'play', '계속하기') +
        action('restart', 'secondary', 'reload', '다시 시작') +
        action('home', 'secondary', 'home', '메인 화면') +
        '</div>' +
        '<div class="pause-links"><button id="pause-settings">' +
        icon('settings') +
        '설정</button><button id="pause-help">' +
        icon('gamepad') +
        '조작법</button></div>'
    );
    $('resume').onclick = () => game.resume();
    $('restart').onclick = () => game.start();
    $('home').onclick = () => game.home();
    $('pause-settings').onclick = () => this.setup();
    $('pause-help').onclick = () => this.help();
  }
  results(record) {
    const g = this.game,
      r = g.race,
      s = r.stats;
    const place = r.finishPlace;
    g.isRecord = record;
    const delta = record && g.previousBest ? ' −' + (g.previousBest.time - r.me.finish).toFixed(2) + '초' : '';
    const prize = g.reward.outfits.map((o) => o.name).join(' · ');
    const prizeName = prize ? prize + ' 해제!' : '장비';
    const task = g.dayTask,
      backToCourses = task || g.course === 2;
    const meter = task ? progress(task, r) : null;
    const dailyResult = task
      ? '<div class="daily-result ' +
        (meter.pass ? 'won' : '') +
        '"><b>' +
        icon(meter.pass ? 'check' : 'bolt') +
        (meter.pass ? '미션 성공' : '다시 도전') +
        '</b><span>' +
        meter.text +
        '</span><strong>' +
        streakText(g.daily, task.day) +
        '</strong></div>'
      : '';
    const metric = (label, value) => '<div><span>' + label + '</span><b>' + value + '</b></div>';
    this.render(
      'results',
      head(
        task ? '오늘의 레이스 · ' + task.name : COURSE[g.course].name + ' · 레이스 결과',
        place === 1 ? 'crown' : 'flag',
        false
      ) +
        '<div class="finish-pos">' +
        place +
        '<small>위</small></div>' +
        '<div class="finish-time"><b>' +
        timeText(r.me.finish) +
        '</b>' +
        (record ? '<small>개인 신기록' + delta + '</small>' : '') +
        '</div>' +
        '<div class="stats">' +
        metric('최고 속도', Math.round(s.maxSpeed) + ' <small>km/h</small>') +
        metric(task ? '오늘 최고 기록' : '코스 최고 기록', timeText(g.recordToBeat().time)) +
        metric('번개 획득', s.sparks + '<small> 개</small>') +
        metric('공중 트릭', s.tricks + '<small> 회</small>') +
        '</div>' +
        (dailyResult || challenges(r.id, g.stars[r.id], g.reward.gained)) +
        '<div class="row-btn">' +
        action('retry', 'primary', 'reload', '다시 도전') +
        action('next', 'secondary', 'mountain', backToCourses ? '코스 선택' : '다음 코스') +
        '</div><div class="result-links"><button id="home" class="text-link">' +
        icon('home') +
        '메인 화면</button><button id="replay" class="text-link">' +
        icon('film') +
        '리플레이</button><button id="prize" class="text-link ' +
        (prize ? 'new' : '') +
        '">' +
        icon('trophy') +
        prizeName +
        '</button></div>'
    );
    $('prize').onclick = () => this.locker();
    $('replay').onclick = () => g.playback.begin();
    $('retry').onclick = () => g.start();
    $('next').onclick = () => {
      if (backToCourses) {
        g.home();
        this.showCourses();
        return;
      }
      g.course++;
      g.save();
      g.start();
    };
    $('home').onclick = () => g.home();
  }
}
