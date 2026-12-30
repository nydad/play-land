import { icon } from './art.js';
import { timeText } from './course.js';
import { media } from './gfx.js';
import { pictures } from './village-party.js';
import { btn, head, cranes, reward } from './village-ui.js';
import { DescentWorld } from './descent-world.js';
import { digits, distance, recordRun } from './descent-records.js';

const $ = (id) => document.getElementById(id);
const names = [
  '달빛 시장',
  '유리 회랑',
  '바닷가 지붕',
  '종탑 광장',
  '철교 아래',
  '고가 철도',
  '돛의 항구',
  '구름 고개',
];
const pulse = (el, scale = 1.16) =>
  el.animate?.([{ transform: 'scale(' + scale + ')' }, { transform: 'scale(1)' }], {
    duration: 290,
    easing: 'ease-out',
  });
const set = (el, val) => {
  if (el.textContent !== val) el.textContent = val;
};
const stat = (name, val, unit = '') =>
  '<div><small>' + name + '</small><strong>' + val + '</strong>' + (unit ? '<em>' + unit + '</em>' : '') + '</div>';
const lengths = [];
export class DescentUI {
  constructor(game) {
    this.g = game;
    this.score = $('run-score');
    this.pace = $('pace');
    this.speed = $('velocity');
    this.fill = $('distance-fill');
    this.combo = $('streak');
    this.bonus = $('air-bonus');
    this.charge = $('reserve').firstElementChild;
    this.jump = $('jump');
    this.turbo = $('turbo');
  }
  begin(j) {
    this.result = null;
    this.ring = this.percent = -1;
    this.points = -1;
    this.streak = -1;
    this.air = this.kick = null;
    this.combo.hidden = this.bonus.hidden = true;
    this.linger = 0;
    this.burn = false;
    this.pace.classList.remove('burn');
    this.fill.style.transform = 'scaleX(0)';
    $('crane-track').innerHTML = j.village.cranes
      .map((q) => '<i style="left:' + ((q.s / j.village.length) * 100).toFixed(2) + '%">' + icon('crane') + '</i>')
      .join('');
    this.cranes = Array.from($('crane-track').children);
  }
  update(j, dt, events) {
    const p = j.me;
    const motion = this.g.settings.motion;
    let reward = 0;
    for (const e of events) {
      if ((e.type === 'roof' && e.perfect) || e.type === 'crane' || (e.type === 'land' && e.trick)) reward += e.points;
      if (e.type === 'crane') {
        const badge = this.cranes[e.index];
        badge.classList.add('gold');
        if (motion) {
          pulse(badge.firstElementChild, 1.8);
          if (this.g.mode !== 'low') this.g.hud.weather.flash.push({ age: 0, x: 0.5 });
        }
      }
      if (e.type === 'low' && motion) pulse(this.turbo, 1.1);
    }
    if (j.aiming) return;
    if (reward) {
      this.linger = 0.85;
      this.bonus.hidden = false;
      set(this.bonus.lastElementChild, '+' + digits(reward));
      if (motion) pulse(this.bonus, 1.24);
    } else if (this.linger > 0 && (this.linger -= dt) <= 0) this.bonus.hidden = true;
    const speed = Math.round(p.v * 3.6);
    if (this.velocity !== speed) {
      this.velocity = speed;
      set(this.speed, String(speed));
    }
    if (this.points !== Math.round(j.score)) {
      this.points = Math.round(j.score);
      set(this.score, digits(this.points));
    }
    // Only send a transform when the position has changed at screen scale.
    const percent = Math.round(j.progress * 1000);
    if (percent !== this.percent) {
      this.fill.style.transform = 'scaleX(' + percent / 1000 + ')';
      this.percent = percent;
    }
    if (this.streak !== j.combo) {
      this.streak = j.combo;
      this.combo.hidden = j.combo <= 1;
      set(this.combo, '×' + j.combo);
      if (motion && j.combo > 1) pulse(this.combo, 1.27);
    }
    if (this.burn !== !!p.boost) {
      this.burn = !!p.boost;
      this.pace.classList.toggle('burn', this.burn);
    }
    if (this.air !== !!p.air || this.kick !== p.kickReady) {
      this.air = !!p.air;
      this.kick = p.kickReady;
      this.jump.classList.toggle('ready', this.air && this.kick);
      this.jump.classList.toggle('spent', this.air && !this.kick);
    }
    const ring = Math.round(j.charge * 100);
    if (this.ring !== ring) {
      this.ring = ring;
      this.charge.style.transform = 'scaleX(' + j.charge + ')';
      this.turbo.style.setProperty('--fuel', ring + '%');
      this.turbo.classList.toggle('dry', j.charge < 0.35);
    }
  }
  choose() {
    const g = this.g;
    let html = head('다운힐 코스', 'map') + '<div class="town-cards hill-cards">';
    for (let i = 0; i < pictures.length; i++) {
      const b = g.runs.routes[i];
      const len = lengths[i] ?? (lengths[i] = new DescentWorld(i).length);
      const caption = b.runs ? digits(b.score) + '점' : distance(len);
      const best = b.runs ? '<span class="hill-pb">' + timeText(b.time) + '</span>' : '';
      html +=
        '<button class="town-card' +
        (i === g.runs.theme ? ' selected' : '') +
        '" data-slope="' +
        i +
        '" aria-label="' +
        names[i] +
        ' ' +
        caption +
        ' 시작">' +
        '<img draggable="false" alt="" src="' +
        media(pictures[i]) +
        '">' +
        best +
        '<b>' +
        names[i] +
        '</b>' +
        '<span class="hill-info">' +
        (b.runs ? icon('trophy') : '') +
        caption +
        '</span>' +
        cranes(b) +
        '</button>';
    }
    g.panels.render('routes', html + '</div>');
    g.panels.panel.classList.add('villages');
    for (const b of g.panels.panel.querySelectorAll('[data-slope]'))
      b.onclick = () => g.downhill(Number(b.dataset.slope));
  }
  help() {
    const g = this.g,
      t = g.touch;
    const row = (glyph, name, s) =>
      '<div class="control-row"><div class="key">' +
      glyph +
      '</div><div><b>' +
      name +
      '</b><small>' +
      s +
      '</small></div></div>';
    g.panels.render(
      'help',
      head('다운힐 조작법', 'gamepad') +
        '<div class="control-list">' +
        row(
          icon('rush'),
          '발사',
          t
            ? '대야를 아래로 당겼다 놓으세요. 손을 떼면 계속 내려가요.'
            : '마우스로 아래로 당기거나 스페이스바를 길게 눌렀다 떼세요.',
        ) +
        row(
          '<i class="stick-key"></i>',
          '길 고르기',
          t
            ? '스틱을 좌우로 기울여요. 위로 밀면 더 멀리 뛰고, 아래로 당기면 짧게 착지해요.'
            : 'A·D로 방향을 바꾸고 W로 가속해요. S를 누르면 짧게 착지해요. 방향키도 쓸 수 있어요.',
        ) +
        row(
          icon('jump'),
          '공중 점프',
          (t ? '위쪽 화살표 버튼' : '스페이스바') +
            '으로 뛰고, 공중에서 한 번 더 눌러요. 금빛 고리는 지붕 착지점이에요.',
        ) +
        row(
          icon('bolt'),
          '부스트',
          '푸른 결정을 모으고 ' + (t ? '번개 버튼' : 'Shift') + '으로 가속하세요. 차양과 돛은 높이 튕겨 줘요.',
        ) +
        row(
          icon('crane'),
          '지붕 타기',
          '구조물을 연달아 밟으면 콤보가 쌓여요. 한 코스의 종이학 세 마리를 모으면 장비가 열려요.',
        ) +
        '</div>' +
        btn('ok', 'primary', 'check', '확인'),
    );
    $('ok').onclick = () => g.panels.dismiss();
  }
  pause() {
    const g = this.g,
      j = g.race;
    g.panels.render(
      'paused',
      head('일시 정지', 'pause', false) +
        '<div class="pause-title">' +
        Math.round(j.progress * 100) +
        '% &nbsp; · &nbsp; ' +
        digits(j.score) +
        '점</div>' +
        '<div class="panel-buttons">' +
        btn('resume', 'primary', 'play', '계속하기') +
        btn('restart', 'secondary', 'reload', '다시 시작') +
        btn('home', 'secondary', 'home', '메인 화면') +
        '</div><div class="pause-links"><button id="pause-settings">' +
        icon('settings') +
        '설정</button><button id="pause-help">' +
        icon('gamepad') +
        '조작법</button></div>',
    );
    $('resume').onclick = () => g.resume();
    $('restart').onclick = () => g.downhill();
    $('home').onclick = () => g.home();
    $('pause-settings').onclick = () => g.panels.setup();
    $('pause-help').onclick = () => this.help();
  }
  finish() {
    const g = this.g;
    this.result = recordRun(g.runs, g.race);
    g.save();
    this.results();
  }
  results() {
    const g = this.g,
      j = g.race,
      b = g.runs.routes[g.runs.theme],
      r = this.result;
    const record = r.score && !r.first;
    const done = record ? '최고 점수 경신' : !r.first && r.fast ? '최단 시간 경신' : '다운힐 완주';
    const prize = r.reward
      ? reward(g.runs.theme) + ' 획득'
      : b.cranes === 7
        ? '종이학 수집 완료'
        : '종이학 ' + [1, 2, 4].filter((bit) => b.cranes & bit).length + ' / 3';
    g.panels.render(
      'summit',
      head(done, 'flag', false) +
        '<div class="run-total"><b>' +
        digits(j.score) +
        '</b><span>점</span><small>' +
        icon('trophy') +
        ' ' +
        digits(b.score) +
        '</small></div>' +
        '<div class="recap">' +
        stat('최고 속도', Math.round(j.topSpeed * 3.6), 'km/h') +
        stat('활강 시간', timeText(j.time)) +
        stat('구조물 착지', j.transfers, '회') +
        stat('최대 콤보', '×' + j.bestCombo) +
        '</div>' +
        '<div class="run-prize">' +
        cranes(b) +
        '<span>' +
        prize +
        '</span></div>' +
        '<div class="run-actions">' +
        btn('next-run', 'primary', 'rush', '다음 코스') +
        btn('restart', 'secondary', 'reload', '한 번 더') +
        btn('home', 'secondary', 'home', '메인 화면') +
        '</div>',
    );
    $('next-run').onclick = () => g.downhill((g.runs.theme + 1) % pictures.length);
    $('restart').onclick = () => g.downhill();
    $('home').onclick = () => g.home();
  }
}
