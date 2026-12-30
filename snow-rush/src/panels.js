import { icon } from './art.js';
import { PALETTES, validTrail } from './trails.js';
import { COURSE, MAP_ORDER, timeText, km } from './course.js';
import { media } from './gfx.js';
import { challenge, progress, streakText, currentDay } from './daily.js';
import { KITS, MAX_STARS, goals, hex, totalStars, canEquip } from './progression.js';
const $ = (id) => document.getElementById(id);
const key = (text) => `<kbd>${text}</kbd>`;
const action = (id, kind, symbol, name) =>
  `<button class="slanted ${kind}" id="${id}"><span>${icon(symbol)}${name}</span></button>`;
const head = (title, symbol, close = true, controls = '') =>
  `<header><i>${icon(symbol)}</i><h2 id="panel-title">${title}</h2>${controls}${close ? '<button class="close circle" id="back" aria-label="닫기">' + icon('close') + '</button>' : ''}</header>`;
const instruction = (glyph, title, copy) =>
  `<div class="control-row"><div class="key">${glyph}</div><div><b>${title}</b><small>${copy}</small></div></div>`;

// The legacy mountain IDs stay in their save slots. Only the display order
// changes, including next course, badge pages and the numbers on the cards.
const DAILY = COURSE.length;
const district = (id) => Math.floor(MAP_ORDER.indexOf(id) / 3);
const districts = Array.from({ length: MAP_ORDER.length / 3 }, (_, i) => MAP_ORDER.slice(i * 3, i * 3 + 3));
const areaNames = ['도심', '세계', '모험', '설산'];
const cupNames = areaNames.map((name) => name + ' 컵');
function cupAction(area, cup) {
  const name = cupNames[area];
  const { round = 0, best = 0 } = cup || {};
  const title = round ? `컵 계속 ${round + 1}/3` : name;
  const detail = [round ? name : '3코스 합산', best ? `최고 ${best}위` : ''].filter(Boolean).join(' · ');
  return `<span>${icon('trophy')}<span class="cup-label">${title}<small>${detail}</small></span></span>`;
}
function cupScore(area, result) {
  const { round, points, place } = result;
  return `<div class="cup-score${round === 3 && place === 1 ? ' winner' : ''}">
    <span class="cup-round">${icon('trophy')}<span>${cupNames[area]}<small>${round}/3</small></span></span>
    <span class="cup-place"><b>${round === 3 ? '최종' : '종합'} ${place}위</b><strong>${points}점</strong></span>
    <span class="cup-rival"></span>
  </div>`;
}
const skyline =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M2 21h20M3 21V10h5m0 11V5l8-2v18m0-9h5v9M12 8h.1M12 12h.1M12 16h.1"/></svg>';
const globe =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9.6"/><ellipse cx="12" cy="12" rx="4.3" ry="9.6"/><path d="M3 9h18M3 15h18"/></svg>';
const compass =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="9.6"/><path d="M17 7l-3 7-7 3 3-7zM10 10l4 4"/></svg>';
const areaIcons = [skyline, globe, compass, icon('mountain')];
const areaButtons = (target) =>
  `<div class="area-pick" role="group" aria-label="지역 선택">
    ${areaNames.map((name, i) => `<button data-area="${i}" aria-controls="${target}">${areaIcons[i]}${name}</button>`).join('')}
  </div>`;
function trailRow(selected, stars, album, runs) {
  const items = PALETTES.map(({ left, right, need, name }, index) => {
    if (index === 5 && album.keeps[7].cranes !== 7 && runs.routes[7].cranes !== 7) return '';
    const locked = index !== validTrail(index, stars, album, runs);
    return `<button data-trail="${index}" class="trail" style="--left:${left};--right:${right}"
      aria-label="${name} 불빛${locked ? ' · 별 ' + need + '개 필요' : ''}" aria-pressed="${index === selected}" ${locked ? 'disabled' : ''}>
      <i aria-hidden="true"></i><span>${locked ? icon('star') + need : name}</span>
    </button>`;
  });
  return '<div class="trails" role="group" aria-label="부스트 불빛"><b>부스트<br>불빛</b>' + items.join('') + '</div>';
}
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
    this.dialog.scrollLeft = 0;
    // Older WebViews without overflow:clip can retain offsets between panels.
    this.panel.scrollTop = 0;
    this.panel.scrollLeft = 0;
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
    if (this.open === 'summit') return this.game.home();
    if (this.open === 'welcome') return this.game.home();
    if (this.open === 'map') return this.game.resume();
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
    if (this.open === 'routes') return this.game.downhill();
    if (this.open === 'summit') return $('next-run')?.click();
    if (this.open === 'villages') return this.game.adventureStart();
    if (this.open === 'welcome') return document.querySelector('#next-village, #home')?.click();
    if (this.open === 'paused') this.game.resume();
    else if (this.open === 'results') this.game.start();
    else if (this.open === 'courses') this.applyCourse();
    else this.dismiss();
  }
  trap(e) {
    const list = Array.from(this.panel.querySelectorAll('button:enabled,input:enabled')).filter(
      (el) => el.getClientRects().length,
    );
    const now = list.indexOf(document.activeElement);
    const dir = e.shiftKey ? -1 : 1;
    list[now < 0 ? (dir === 1 ? 0 : list.length - 1) : (now + dir + list.length) % list.length]?.focus();
    e.preventDefault();
  }
  areaPage(group, target) {
    this.area = group;
    for (const button of this.panel.querySelectorAll('[data-area]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.area) === group));
      button.onclick = () => {
        const step = Number(button.dataset.area) - this.area;
        if (step) this.switchCourseTab(step);
      };
    }
    const game = this.game;
    const records = target === 'records';
    $(target).innerHTML = districts[group]
      .map((id) => {
        const c = COURSE[id],
          mask = game.stars[id],
          best = timeText(game.best[id]?.time);
        if (records) {
          return `<div class="course-goals"><div><strong>${c.name}</strong><small>${best}</small></div>
          ${challenges(id, mask)}</div>`;
        }
        const stars = totalStars([mask]);
        const number = String(MAP_ORDER.indexOf(id) + 1).padStart(2, '0');
        return `<button class="course${c.city ? ' urban' : ''}" data-num="${id}" style="--tint:${c.color}">
        <div class="cover"><img src="${media(c.sky + '.webp')}" draggable="false" alt=""><span class="tag">${number}</span><i class="tick">${icon('check')}</i></div>
        <div class="course-meta">
          <strong>${c.name}${stars ? '<span class="course-stars">' + icon('star') + stars + '/5</span>' : ''}</strong>
          <div class="trail-line"><small>${c.level}</small><span>${km(c.length)}</span></div>
          <div class="best-line"><span>${icon('trophy')}최고 기록</span><b>${best}</b></div>
        </div>
      </button>`;
      })
      .join('');
    if (!records) {
      $('cup-start').innerHTML = cupAction(group, game.cups?.[group]);
      for (const el of this.panel.querySelectorAll('[data-num]')) {
        el.onclick = () => {
          game.audio.click();
          this.select(Number(el.dataset.num));
        };
      }
    }
  }
  showCourses() {
    const game = this.game;
    const task = (this.task = challenge());
    const history = game.daily,
      record = history.day === task.day && history.best;
    const streak = streakText(history, task.day),
      won = history.last === task.day;
    const daily =
      `<button id="daily" data-num="${DAILY}" aria-pressed="false"><i class="day-icon">` +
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
      head('코스 선택', 'flag', true, areaButtons('routes')) +
        '<div id="routes" class="course-grid"></div>' +
        daily +
        '<div class="choose-action">' +
        action('launch', 'primary', 'play', '레이스 시작') +
        '<button id="cup-start" class="slanted secondary" aria-keyshortcuts="C"></button>' +
        '</div>',
    );
    this.areaPage(district(game.course), 'routes');
    this.select(game.course);
    $('launch').onclick = () => this.applyCourse();
    $('cup-start').onclick = () => game.cupStart(this.area);
  }
  switchCourseTab(step = 1) {
    const next = (this.area + step + districts.length) % districts.length;
    this.game.audio.click();
    if (this.open === 'locker') {
      this.areaPage(next, 'records');
      return;
    }
    const slot = Math.max(0, districts[this.area].indexOf(this.choice));
    this.select(districts[next][slot]);
  }
  moveCourse(step) {
    const ids = [...districts[this.area], DAILY];
    this.select(ids[(ids.indexOf(this.choice) + step + ids.length) % ids.length]);
  }
  select(choice) {
    if (choice !== DAILY && district(choice) !== this.area) this.areaPage(district(choice), 'routes');
    this.choice = choice;
    for (const el of this.panel.querySelectorAll('[data-num]')) {
      const yes = Number(el.dataset.num) === this.choice;
      el.classList.toggle('selected', yes);
      el.setAttribute('aria-pressed', String(yes));
    }
  }
  applyCourse() {
    const g = this.game;
    if (this.choice === DAILY) {
      if (this.task.day !== currentDay()) {
        this.showCourses();
        this.select(DAILY);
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
        locked = !canEquip(i, n, g.album, g.runs);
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
    this.render(
      'locker',
      head('도전 과제와 장비', 'trophy') +
        '<div class="gear" style="--picture:url(' +
        media('outfits.webp') +
        ')">' +
        suits +
        '</div>' +
        trailRow(g.trail, n, g.album, g.runs) +
        '<div class="record-heading"><b>코스별 도전 과제</b>' +
        areaButtons('records') +
        '<span>' +
        icon('star') +
        n +
        ' / ' +
        MAX_STARS +
        '</span></div>' +
        '<div class="record-book" id="records"></div>' +
        action('done-locker', 'primary', 'check', '확인'),
    );
    this.areaPage(district(g.course), 'records');
    $('done-locker').onclick = () => this.dismiss();
    for (const b of this.panel.querySelectorAll('.trail:not(:disabled)'))
      b.onclick = () => {
        g.trail = Number(b.dataset.trail);
        g.save();
        g.audio.click();
        for (const other of this.panel.querySelectorAll('.trail:not(:disabled)'))
          other.setAttribute('aria-pressed', String(other === b));
      };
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
    if (this.game.descent || this.game.state === 'menu') return this.game.runUI.help();
    if (this.game.adventure) return this.game.quest.help();
    const t = this.game.touch;
    this.render(
      'help',
      head('조작법', 'gamepad') +
        '<p>동그란 대야 썰매를 타고 라이벌 다섯을 제쳐 <b>1위</b>에 도전하세요!</p><div class="control-list">' +
        instruction(
          t ? '<i class="pull-key">' + icon('jump') + '</i>' : key('SPACE'),
          '고무줄을 당겨 출발',
          t
            ? '대야를 아래로 당겼다 놓으세요. 길게 당길수록 빨라져요.'
            : '대야를 아래로 당겼다 놓으세요. 스페이스바나 패드 A를 길게 눌렀다 놓아도 돼요.',
        ) +
        instruction(
          t ? '<i class="stick-key"></i>' : key(icon('left')) + key(icon('right')),
          '방향 전환',
          (t ? '왼쪽 원형 스틱을 엄지로 움직이세요.' : '좌우 방향키나 A · D, 패드의 왼쪽 스틱으로 조종하세요.') +
            ' 대야끼리 부딪히면 옆으로 밀립니다.',
        ) +
        instruction(
          key(t ? icon('jump') : 'SPACE'),
          t ? '점프와 공중 트릭' : '점프와 공중 트릭 · 패드 A',
          '공중에서 한 번 더 누르면 회전해요. 트릭을 마치고 착지하면 부스트가 차요.',
        ) +
        instruction(
          key(t ? icon('bolt') : 'SHIFT'),
          t ? '부스트' : '부스트 · 패드 X 또는 RT',
          '번개를 모아 32%부터 가속하세요. 100%에서 최고 270 km/h로 질주해요.',
        ) +
        instruction(
          '<i style="color:#5cefff;font-size:1.36em">' +
            icon('pad') +
            '</i><i style="color:#ffad31;font-size:1.36em">' +
            icon('pad') +
            '</i>',
          '가속 패드와 점프대',
          '파란 패드는 가속, 주황 점프대는 자동 점프! 공중에서도 좌우로 착지점을 옮길 수 있어요.',
        ) +
        '</div><p class="tip">지붕에서 다음 <b class="roof-mark">지붕</b>으로 뛰면 환승! <b class="street-mark">도로</b>로 내려와도 다음 점프대에서 다시 올라갈 수 있어요.</p>' +
        action('ok', 'primary', 'check', '확인'),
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
        '<p class="setting-explain">고스트는 레이스에서만 나타나요. 그래픽 설정은 다음에 시작할 때 적용돼요.</p></div>' +
        action('ok', 'primary', 'check', '확인'),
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
    if (game.descent) return game.runUI.pause();
    if (game.adventure) return game.quest.pause();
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
        '조작법</button></div>',
    );
    $('resume').onclick = () => game.resume();
    $('restart').onclick = () => game.start();
    $('home').onclick = () => game.home();
    $('pause-settings').onclick = () => this.setup();
    $('pause-help').onclick = () => this.help();
  }
  results(record) {
    if (this.game.descent) return this.game.runUI.results();
    if (this.game.adventure) return this.game.quest.welcome();
    const g = this.game,
      r = g.race,
      s = r.stats;
    const place = r.finishPlace;
    g.isRecord = record;
    const delta = record && g.previousBest ? ' −' + (g.previousBest.time - r.me.finish).toFixed(2) + '초' : '';
    const prize = g.reward.trail ? g.reward.trail.name + ' 불빛' : g.reward.outfits.map((o) => o.name).join(' · ');
    const prizeName = prize ? prize + ' 해제!' : '장비';
    const task = g.dayTask,
      cup = g.cupResult,
      nextId = MAP_ORDER[MAP_ORDER.indexOf(g.course) + 1],
      backToCourses = task || (cup ? cup.round === 3 : nextId === undefined);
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
        false,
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
        (COURSE[r.id].city
          ? metric('지붕 착지 · 환승', s.roofs + '<small>회 · </small>' + s.transfers + '<small>회</small>')
          : metric('공중 트릭', s.tricks + '<small> 회</small>')) +
        '</div>' +
        (dailyResult || challenges(r.id, g.stars[r.id], g.reward.gained)) +
        (cup ? cupScore(district(g.course), cup) : '') +
        '<div class="row-btn">' +
        action('retry', 'primary', 'reload', '다시 도전') +
        action(
          'next',
          'secondary',
          cup && !backToCourses ? 'trophy' : 'flag',
          backToCourses ? '코스 선택' : '다음 코스',
        ) +
        '</div><div class="result-links"><button id="home" class="text-link">' +
        icon('home') +
        '메인 화면</button><button id="replay" class="text-link">' +
        icon('film') +
        '리플레이</button><button id="prize" class="text-link ' +
        (prize ? 'new' : '') +
        '">' +
        icon('trophy') +
        prizeName +
        '</button></div>',
    );
    if (cup) {
      this.panel.classList.add('cup-results');
      const rival = cup.standings.find((rider) => rider.id !== 0);
      const target = this.panel.querySelector('.cup-rival');
      target.textContent = `${rival.place === 1 ? '선두' : rival.place + '위'} ${rival.name}`;
      const score = document.createElement('strong');
      score.textContent = rival.points + '점';
      target.append(score);
    }
    $('prize').onclick = () => this.locker();
    $('replay').onclick = () => g.playback.begin();
    $('retry').onclick = () => g.start();
    $('next').onclick = () => {
      if (backToCourses) {
        g.home();
        this.showCourses();
        return;
      }
      if (cup) return g.cupNext();
      g.course = nextId;
      g.save();
      g.start();
    };
    $('home').onclick = () => g.home();
  }
}
