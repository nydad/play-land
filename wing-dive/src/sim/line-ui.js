import { icon } from './icons.js';
import { source } from './biomes.js';
import { read, save } from './session.js';
import { LINES } from './section.js';

export const lineNames = {
  knife: {
    title: '칼날 협곡',
    time: 10,
    tag: '연속 선회',
    goal: '오른쪽 벽부터 차례로 스치세요. 양쪽 벽 10 m 이내에서 각각 30 m 이상 날아야 합니다.',
    first: '왼쪽',
    label: '벽',
  },
  towers: {
    title: '유리 절벽',
    time: 15,
    tag: '빌딩 사이로',
    goal: '오른쪽과 왼쪽 타워를 차례로 스치세요. 각 타워 10 m 이내에서 20 m씩 비행하세요.',
    first: '오른쪽',
    label: '타워',
  },
  mesa: {
    title: '붉은 동굴',
    time: 10,
    tag: '급강하',
    goal: '급강하로 200 km/h를 넘기고 동굴 안에서 기수를 들어 출구까지 통과하세요.',
  },
};
const $ = (id) => document.getElementById(id);
const btn = (id, label, ico, style = 'secondary') =>
  '<button class="' +
  style +
  '" id="' +
  (id === 'lines' ? 'pick-line' : id) +
  '" data-action="' +
  id +
  '">' +
  icon(ico) +
  label +
  '</button>';
const key = (line) => 'wing.dive.segment.' + line.id;
const scores = new Map();
const precision = new Set();
const gold = (line) => precision.has(line.id) || read(key(line) + '.gold', false) === true;
const extreme = (line) => (line.id === 'mesa' ? '220 km/h 이상 · 동굴 간격 4 m 이내' : '양쪽 모두 3 m 이내로 스치기');
function best(line) {
  const s = scores.get(line.id) || read(key(line), 0);
  return s > 0 && Number.isFinite(s) ? s : 0;
}
function units(line) {
  return line.id === 'mesa' ? 'km/h' : 'm';
}
export function recordLine(run) {
  const prev = best(run.line);
  if (run.tight) {
    precision.add(run.line.id);
    save(key(run.line) + '.gold', true);
  }
  const improved = run.won && run.score > prev;
  if (improved) {
    save(key(run.line), run.score);
    scores.set(run.line.id, run.score);
  }
  return { prev, improved, best: improved ? run.score : prev };
}
export function openLines(panel) {
  const wins = LINES.filter(best).length;
  const cards = LINES.map((line, i) => {
    const meta = lineNames[line.id];
    const s = best(line);
    return (
      '<button data-line="' +
      line.id +
      '" class="line-tile">' +
      '<img alt="" src="' +
      source('line-' + line.id + '.webp') +
      '">' +
      '<div><small>0' +
      (i + 1) +
      ' &nbsp; / &nbsp; ' +
      meta.tag +
      '</small>' +
      '<strong>' +
      meta.title +
      '</strong>' +
      '<span class="' +
      (gold(line) ? 'gold' : '') +
      '">' +
      (s
        ? icon(gold(line) ? 'medal' : 'check') + '최고 ' + s.toFixed(1) + ' ' + units(line)
        : '약 ' + meta.time + '초') +
      '</span></div>' +
      icon('right') +
      '</button>'
    );
  }).join('');
  panel.show(
    'lines',
    '구간 도전',
    'PROXIMITY &nbsp; ' + wins + ' / ' + LINES.length,
    '<div class="line-grid">' + cards + '</div>',
  );
}
export function prepareBrief(line, input) {
  const meta = lineNames[line.id];
  $('line-number').textContent = '0' + (LINES.indexOf(line) + 1) + '  /  ' + meta.tag;
  $('line-time').textContent = '약 ' + meta.time + '초';
  const bonus = $('line-bonus');
  bonus.hidden = !best(line);
  bonus.innerHTML = icon('medal') + extreme(line);
  $('line-name').textContent = meta.title;
  $('line-task').textContent = meta.goal;
  const pilot = input.analog ? '스틱' : '방향키';
  let tip;
  if (line.id === 'mesa') {
    tip = input.options.reverse ? '아래로 급강하 · 위로 당기기' : '위로 급강하 · 아래로 당기기';
    tip = pilot + ' 끝까지 · ' + tip;
  } else {
    tip = meta.first + (input.analog ? '으로 스틱을 절반만 밀고' : ' 방향키를 누르고') + ' 신호에 놓으세요.';
  }
  $('line-tip').innerHTML = icon(input.analog ? 'hand' : 'compass') + '<span>' + tip + '</span>';
  $('line-label-a').textContent = meta.label ? '오른쪽 ' + meta.label : '급강하';
  $('line-label-b').textContent = meta.label ? '왼쪽 ' + meta.label : '동굴';
}
export function openLinePause(app) {
  const { line } = app.run;
  const meta = lineNames[line.id];
  app.panel.show(
    'pause',
    '일시정지',
    meta.title,
    '<p>' +
      meta.goal +
      '</p>' +
      '<div class="line-links">' +
      btn('lines', '구간 선택', 'skim') +
      btn('home', '시작 화면', 'home') +
      '</div>',
    '<footer>' + btn('retry', '다시 도전', 'retry') + btn('resume', '계속하기', 'play', 'primary') + '</footer>',
  );
}
function guidance(app) {
  const { flight: f, run, lineReport: record } = app;
  const { id, goal } = run.line;
  const wall = lineNames[id].label;
  if (run.won) {
    const unit = ' ' + units(run.line);
    if (record.improved && record.prev)
      return (
        '이전 최고 기록에서 ' +
        (run.score - record.prev).toFixed(1) +
        unit +
        (wall ? ' 더 날았습니다.' : ' 더 빨라졌습니다.')
      );
    if (run.tight) return '완주와 한계 도전을 함께 달성했습니다.';
    if (wall)
      return (
        '양쪽 최소 간격은 오른쪽 ' + run.rightGap.toFixed(2) + ' m, 왼쪽 ' + run.leftGap.toFixed(2) + ' m입니다.'
      );
    return '동굴에서 가장 가까웠던 암벽과의 간격은 ' + run.boreGap.toFixed(2) + ' m입니다.';
  }
  if (run.timedOut) return '30초 안에 구간을 빠져나오세요. 크게 돌아갈수록 시간이 부족해집니다.';
  if (f.impact) {
    if (id === 'mesa') {
      if (-f.z < 1300) return '동굴 앞 지면에 닿았습니다. 조금 더 늦게 급강하하세요.';
      if (f.impact.ny > 0.34) return '바닥에 닿았습니다. 조금 더 일찍 기수를 들어 보세요.';
      if (f.impact.ny < -0.34) return '천장에 닿았습니다. 기수를 조금 더 늦게 들어 보세요.';
      return -f.z < 1340
        ? '급강하 신호에 맞춰 스틱을 끝까지 밀어 입구를 겨냥하세요.'
        : '좌우로 기울지 않게 출구를 정면에 두세요.';
    }
    const left = f.impact.part === 'left' || (f.impact.part !== 'right' && f.terrainSide < 0);
    const hint = left ? '조금 더 일찍 오른쪽으로 기울여 보세요.' : '조금 더 일찍 왼쪽으로 기울여 보세요.';
    return (left ? '왼쪽' : '오른쪽') + '에 닿았습니다. ' + hint;
  }
  if (id === 'mesa') {
    if (!run.right) return '입구를 놓쳤습니다. 급강하 신호에 맞춰 최대한 몸을 숙이세요.';
    return !run.left
      ? '동굴 안에서 기수를 들고 출구를 향해 빠져나오세요.'
      : '속도가 부족합니다. 급강하할 때 스틱을 끝까지 미세요.';
  }
  const right = run.missed === 1;
  const short = Math.max(0, goal - (right ? run.right : run.left));
  return (
    (right ? '오른쪽 ' : '왼쪽 ') +
    wall +
    ' 근접 거리가 ' +
    (Math.ceil(short * 10) / 10).toFixed(1) +
    ' m 부족합니다. ' +
    (right ? '오른쪽' : '왼쪽') +
    '에 더 붙어 보세요.'
  );
}
export function openLineReport(app) {
  const { run, lineReport: report, flight: f } = app;
  const line = run.line,
    meta = lineNames[line.id];
  const next = LINES[(LINES.indexOf(line) + 1) % LINES.length];
  const title = run.tight
    ? '한계 도전 성공'
    : run.won
      ? report.improved && report.prev
        ? '최고 기록 경신'
        : '구간 통과'
      : run.timedOut
        ? '시간 초과'
        : f.impact
          ? line.id === 'mesa'
            ? '암벽 충돌'
            : meta.label + ' 충돌'
          : '목표 미달';
  const unit = units(line);
  const number = Number.isFinite(run.gap) && run.gap < 32 ? run.gap.toFixed(1) + ' m' : '–';
  const metric = (label, value, ok = false) =>
    '<div><span>' + label + '</span><b>' + (ok ? icon('check') : '') + value + '</b></div>';
  const items =
    line.id === 'mesa'
      ? metric('최고 속도', run.peak.toFixed(1) + ' km/h', run.peak >= line.goal) +
        metric('동굴 통과', run.left && run.right ? '성공' : run.right ? '진입' : '미진입', run.left && run.right)
      : metric('오른쪽 ' + meta.label, run.right.toFixed(1) + ' m', run.right >= line.goal) +
        metric('왼쪽 ' + meta.label, run.left.toFixed(1) + ' m', run.left >= line.goal);
  const action = run.won
    ? '<button class="secondary" data-line="' + next.id + '">다음 구간' + icon('arrow') + '</button>'
    : btn('lines', '구간 선택', 'skim');
  const score =
    '<div class="line-score">' +
    (run.won
      ? '<strong>' + run.score.toFixed(1) + '</strong> ' + unit
      : '<strong>' + (f.time - line.start).toFixed(2) + '</strong> 초') +
    '<small>' +
    (report.best
      ? '최고 ' + report.best.toFixed(1) + ' ' + unit
      : meta.label
        ? '각 ' + line.goal + ' m 이상'
        : '목표 200 km/h') +
    '</small></div>';
  const links =
    '<div class="line-links">' +
    (run.won ? btn('lines', '구간 선택', 'skim') : '') +
    btn('replay', '리플레이', 'watch') +
    btn('home', '시작 화면', 'home') +
    '</div>';
  const bonus = run.won
    ? '<div class="line-bonus' +
      (run.tight ? ' earned' : '') +
      '">' +
      icon('medal') +
      '<span>' +
      (run.tight ? '달성' : '한계 도전') +
      ' · ' +
      extreme(line) +
      '</span></div>'
    : '';
  const body =
    '<div id="line-result" data-win="' +
    run.won +
    '">' +
    score +
    '<div class="line-marks">' +
    items +
    metric('최소 간격', number) +
    metric(
      meta.label ? '최고 속도' : '비행 시간',
      meta.label ? Math.round(run.peak) + ' km/h' : (f.time - line.start).toFixed(2) + ' 초',
    ) +
    '</div><p>' +
    guidance(app) +
    '</p>' +
    bonus +
    links +
    '</div>';
  app.panel.show(
    'results',
    title,
    meta.title + ' &nbsp; / &nbsp; ' + meta.tag,
    body,
    '<footer>' + btn('retry', '다시 도전', 'retry', 'primary') + action + '</footer>',
    false,
  );
  $('retry').focus({ preventScroll: true });
}
export function checkMarks(run, sound) {
  const { goal, id } = run.line;
  const dive = id === 'mesa';
  if (!run.markA && (dive ? run.peak >= goal : run.right >= goal)) {
    sound.event({ type: 'line', side: dive ? 0 : 1 });
    run.markA = true;
  }
  if (!run.markB && (dive ? run.left && run.right : run.left >= goal)) {
    sound.event({ type: 'line', side: dive ? 0 : -1 });
    run.markB = true;
  }
  if (dive && run.right && !run.entered) {
    sound.event({ type: 'pass', side: 0 });
    run.entered = true;
  }
}
