import { views, labels, viewOf } from './views.js';
import { regions, source } from './regions.js';
import { routes } from './sim-routes.js';
import { KIT_FILES, SUITS } from './pilot-canvas.js';
import { icon } from './icons.js';
import { points, clock, grade, meters } from './record.js';

const $ = (id) => document.getElementById(id);
const svg = (name) => (name ? icon(name) : '');
const button = (id, label, name, cl = 'option') =>
  '<button type="button" class="' + cl + '" id="' + id + '">' + svg(name) + label + '</button>';
const select = (key, label, yes) =>
  '<button class="switch" role="switch" aria-checked="' +
  yes +
  '" data-switch="' +
  key +
  '"><span>' +
  label +
  '</span><i></i></button>';
const choices = (title, name, selected, keys, labels) =>
  '<div class="quality"><span>' +
  title +
  '</span><div>' +
  keys
    .map(
      (q, i) =>
        '<button data-' + name + '="' + q + '" aria-pressed="' + (q === selected) + '">' + labels[i] + '</button>',
    )
    .join('') +
  '</div></div>';
const stat = (value, name) => '<div><b>' + value + '</b><small>' + name + '</small></div>';
const head = (name, label, small = '') =>
  '<div class="panel-top"><h2 id="panel-head">' +
  icon(name) +
  label +
  '</h2>' +
  (small ? '<span>' + small + '</span>' : '') +
  '<button id="close" class="square" aria-label="닫기">' +
  icon('close') +
  '</button></div>';
const footer = (action) => '<div class="panel-actions">' + action + '</div>';
const selected = (active) => ' aria-pressed="' + !!active + '"';
const row = (glyph, title, info) =>
  '<div class="explain">' + icon(glyph) + '<div><h3>' + title + '</h3><p>' + info + '</p></div></div>';
const mapInfo = (i) => meters(routes[i].length);
const resultScore = (data, total) => {
  const r = data.r;
  const label = grade(r.score, total);
  return (
    '<div class="result-score"><em class="rank rank-' +
    label +
    '">' +
    label +
    '</em><div><span>' +
    (data.top && data.prev.runs ? '최고 점수 경신' : '비행 점수') +
    '</span><b>' +
    points(r.score) +
    '</b></div></div>'
  );
};
const help = (opt) =>
  [
    row(
      'stick',
      '선회 · 고도 조절',
      '스틱을 좌우로 밀면 선회합니다. ' +
        (opt.invert ? '아래로 밀어 상승하고 위로 밀어 급강하하세요.' : '위로 밀어 상승하고 아래로 밀어 급강하하세요.'),
    ),
    row(
      'ring',
      '링 · 분기',
      '링의 중심에 가까울수록 점수가 높아요. 금색 링은 보너스, 두 갈래에서는 한쪽만 지나면 됩니다.',
    ),
    row(
      'camera',
      '비행 시점',
      '카메라를 누르면 추적, 1인칭, 쿼터뷰 순으로 바뀝니다. 숫자 키로 바로 바꿀 수도 있어요. 1은 1인칭, 2는 쿼터뷰, 3은 추적입니다.',
    ),
    row('boost', '부스트', '링과 지형 근접 비행으로 충전합니다. 한 번에 35%를 써서 가속해요.'),
    row(
      'roll',
      '회전 · 나이프 에지',
      '회전 중 날개가 수직에 가까울 때 링 중심이나 다리 밑을 통과하면 추가 점수를 얻어요.',
    ),
    row(
      'ramp',
      '급강하 · 상승',
      '수면이나 지면에서 9 m 안까지 파고든 뒤 빠르게 끌어올려 보세요. 정면으로 충돌하면 연속 기록이 끊깁니다.',
    ),
    row('record', '기록 추격', '완주하면 내 최단 시간 경로가 저장됩니다. 다음 비행에서 청록색 잔상을 따라잡으세요.'),
  ].join('');
const controls = (opt) =>
  '<p class="keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 또는 방향키로 비행　<kbd>Space</kbd> 회전　<kbd>Shift</kbd> 부스트　<kbd>C</kbd> 시점　<kbd>R</kbd> 재시작　<kbd>Esc</kbd> 일시 정지</p>' +
  '<p class="keys compact">게임패드　왼쪽 스틱 비행 · A 회전 · B 부스트 · X 시점</p>';

export class Panels {
  constructor(profile, run) {
    this.profile = profile;
    this.run = run;
    this.stack = [];
    this.panel = $('panel');
    this.panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { track, kit, opt, response, view, switch: toggle } = b.dataset;
      if (track !== undefined) run('course', +track);
      else if (kit !== undefined) run('kit', +kit);
      else if (opt) run('quality', opt);
      else if (response) run('response', response);
      else if (view) run('view', view);
      else if (toggle) run('toggle', toggle);
      else run(b.id);
    });
    $('veil').addEventListener('click', (e) => {
      if (e.target === $('veil')) run('close');
    });
    this.panel.addEventListener('keydown', (e) => {
      if (e.code !== 'Tab') return;
      const a = [...this.panel.querySelectorAll('button:not([disabled]), a')];
      if (!a.length) return;
      if (e.shiftKey && (e.target === a[0] || e.target === this.panel)) {
        e.preventDefault();
        a[a.length - 1].focus();
      } else if (!e.shiftKey && e.target === a[a.length - 1]) {
        e.preventDefault();
        a[0].focus();
      }
    });
  }
  get current() {
    return this.stack[this.stack.length - 1];
  }
  get view() {
    return this.current?.name;
  }
  close() {
    this.stack.length = 0;
    $('veil').hidden = true;
    this.panel.innerHTML = '';
    $('title').inert = $('hud').inert = false;
    if (this.focus && this.focus.isConnected && !this.focus.closest('[hidden]'))
      this.focus.focus({ preventScroll: true });
    this.focus = null;
  }
  pop() {
    this.stack.pop();
    if (!this.stack.length) this.close();
    else this.update();
  }
  open(name, j, data) {
    if (!this.current) this.focus = document.activeElement;
    this.stack.push({ name, j, data });
    this.update();
  }
  update() {
    const { name, j, data } = this.current;
    const profile = this.profile,
      i = profile.course,
      rec = profile.best[i],
      opt = profile.opt,
      region = regions[i],
      count = routes[i].line.length;
    const h = this.panel;
    $('title').inert = $('hud').inert = true;
    $('veil').hidden = false;
    h.className = 'panel ' + name;
    switch (name) {
      case 'choose':
      case 'records': {
        const log = name === 'records';
        const runs = profile.best.reduce((sum, r) => sum + r.runs, 0);
        h.innerHTML =
          head(log ? 'cup' : 'mountain', log ? '비행 기록' : '코스 선택', log ? '완주 ' + points(runs) + '회' : '') +
          '<div class="maps">' +
          regions
            .map((m, k) => {
              const best = profile.best[k],
                played = best.runs > 0;
              const badge = played ? grade(best.score, routes[k].line.length) : '';
              const caption = log
                ? played
                  ? points(best.score) + ' 점　' + clock(best.time)
                  : '첫 기록에 도전하세요'
                : mapInfo(k) + '　' + routes[k].line.length + ' 링';
              return (
                '<button class="map" data-track="' +
                k +
                '"' +
                selected(i === k) +
                '><img alt="" src="' +
                source(m.file) +
                '"><span>' +
                m.number +
                '</span>' +
                (played ? '<em class="rank rank-' + badge + '">' + badge + '</em>' : '') +
                '<div><b>' +
                m.title +
                '</b><small>' +
                caption +
                '</small></div></button>'
              );
            })
            .join('') +
          '</div>' +
          (log
            ? '<div class="board">' +
              (rec.runs
                ? stat(points(rec.score), '최고 점수') +
                  stat(clock(rec.time), '최단 시간') +
                  stat(points(rec.speed) + ' <small>km/h</small>', '최고 속도') +
                  stat(rec.combo, '최장 연속')
                : '<p>' + region.title + '에서 비행을 마치면 이곳에 기록이 남습니다.</p>') +
              '</div>'
            : '') +
          footer(button('launch', '비행 시작', 'wing', 'primary'));
        break;
      }
      case 'kits':
        h.innerHTML =
          head('suit', '슈트') +
          '<div class="suits">' +
          SUITS.map(
            (k, n) =>
              '<button class="kit" data-kit="' +
              n +
              '" style="--dye:#' +
              k.color.toString(16).padStart(6, '0') +
              '"' +
              selected(profile.kit === n) +
              '><img alt="" src="' +
              source(KIT_FILES[n]) +
              '"><b>' +
              k.name +
              '</b><i>' +
              icon('check') +
              '</i></button>',
          ).join('') +
          '</div>' +
          footer(button('ok', '선택 완료', 'check', 'primary'));
        break;
      case 'settings':
        h.innerHTML =
          head('settings', '설정') +
          choices('시점', 'view', viewOf(opt), views, labels) +
          choices('그래픽', 'opt', opt.quality, ['auto', 'high', 'low'], ['자동', '고화질', '경량']) +
          choices('조작 감도', 'response', opt.response, ['fine', 'normal', 'quick'], ['정밀', '표준', '민첩']) +
          '<div class="toggles">' +
          [
            ['assist', '조종 보조'],
            ['invert', '상하 반전'],
            ['cursor', '비행 예측점'],
            ['motion', '화면 흔들림과 잔상'],
            ['line', '내 기록 추격'],
            ['music', '배경음악'],
            ['effects', '효과음'],
            ...(navigator.vibrate ? [['haptic', '진동']] : []),
            ['sound', '전체 소리'],
          ]
            .map(([k, v]) => select(k, v, opt[k]))
            .join('') +
          '</div>' +
          footer(button('ok', '완료', 'check', 'primary'));
        break;
      case 'tips':
        h.innerHTML =
          head('pad', '조작법') +
          '<div class="explanations">' +
          help(opt) +
          '</div>' +
          controls(opt) +
          footer(button('ok', '확인', 'check', 'primary'));
        break;
      case 'pause':
        h.innerHTML =
          head('pause', '일시 정지') +
          '<div class="pause-info"><span>' +
          region.title +
          '</span><b>' +
          points(j.score) +
          ' 점</b></div>' +
          '<div class="pause-line"><i style="width:' +
          clampPc(j.progress) +
          '%"></i></div>' +
          choices('시점', 'view', viewOf(opt), views, labels) +
          '<div class="option-list">' +
          button('resume', '계속 비행', 'play', 'primary') +
          button('retry', '다시 시작', 'retry') +
          button('tips', '조작법', 'pad') +
          button('settings', '설정', 'settings') +
          button('home', '처음으로', 'home') +
          '</div>';
        break;
      case 'finish': {
        const { r, best, prev, fast } = data;
        const mark = fast && prev.runs ? '최단 시간 경신' : '비행 시간';
        h.innerHTML =
          head('flag', '비행 완료', region.title) +
          resultScore(data, count) +
          '<div class="board">' +
          stat(r.rings + ' <small>/ ' + count + '</small>', '통과한 링') +
          stat(r.combo, '최장 연속') +
          stat(clock(r.time), mark) +
          stat(points(r.speed) + ' <small>km/h</small>', '최고 속도') +
          stat(j.threads, '다리 통과') +
          stat(j.knives, '나이프 에지') +
          stat(r.near + ' <small>m</small>', '근접 비행') +
          stat(j.crashes, '충돌') +
          '</div>' +
          '<p class="personal">' +
          (data.stored
            ? '코스 최고 ' + points(best.score) + ' 점　 ·　 최단 시간 ' + clock(best.time)
            : '저장 공간이 부족해 이 창에서만 기록이 유지됩니다.') +
          '</p>' +
          footer(
            button('retry', '다시 비행', 'retry', 'primary') +
              button('advance', '다음 코스', 'right') +
              button('home', '처음으로', 'home', 'option home-btn'),
          );
        break;
      }
      case 'fault':
        h.innerHTML =
          head('pilot', '비행 준비 실패') +
          '<p class="fault-msg">그래픽을 불러오지 못했습니다. 다시 시도해 주세요.</p>' +
          footer(button('launch', '다시 시도', 'retry', 'primary') + button('home', '처음으로', 'home'));
        break;
    }
    h.scrollTop = 0;
    h.focus({ preventScroll: true });
  }
}
function clampPc(progress) {
  return Math.round(Math.min(1, Math.max(progress, 0)) * 100);
}
