import { createMachine } from './ui/slot/machine.js';
import { SYMBOLS } from './ui/slot/symbols.js';
import { icon } from './ui/icons.js';
import { el } from './ui/dom.js';

const $ = selector => document.querySelector(selector);
$('.brand-mark').innerHTML = icon('acorn');
$('.field-mark').innerHTML = icon('leaf');

// A still, layered field illustration keeps the workbench usable offline.
// Each tree is stamped from one carving, with its shadow anchored at the roots.
function forest() {
  const at = (type, x, y, size = 1, color = '') =>
    `<use href="#field-${type}" transform="translate(${x} ${y}) scale(${size})" style="color:${color || '#d99249'}"/>`;
  const grove = (type, items) => items.map(args => at(type, ...args)).join('');
  const route = 'M44 144C67 179 127 142 168 161S222 208 183 227C146 245 101 226 79 248S75 285 109 295C155 314 195 286 239 309Q284 329 288 369';
  return `<svg viewBox="0 0 360 740" preserveAspectRatio="xMidYMin slice" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <defs>
      <linearGradient id="field-sun" x2=".4" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f8deb0"/><stop offset=".19" stop-color="#ded5a2"/><stop offset=".5" stop-color="#aec080"/><stop offset="1" stop-color="#829e69"/></linearGradient>
      <linearGradient id="field-meadow" x2=".6" y2="1"><stop stop-color="#c8cc8c"/><stop offset=".52" stop-color="#b7c37c"/><stop offset="1" stop-color="#9eac68"/></linearGradient>
      <pattern id="field-grass" width="43" height="32" patternUnits="userSpaceOnUse"><path d="m3 8 2 2 2-4m18 18 1.5 2 2-3" fill="none" stroke="#788b57" opacity=".48" stroke-width="1.2"/><path d="m12 19 2-1m21-11 2-1" stroke="#f1dc9e" stroke-width="1.6"/></pattern>
      <g id="field-maple">
        <ellipse cx="5" cy="0" rx="20" ry="5" fill="#6f8053" opacity=".38"/>
        <path d="m-5 0 2-20-8-9 3-3 8 6 5-14 4 3-4 16 1 21 5 3-10-1-10 2z" fill="#95704a" stroke="#6e5638" stroke-width="1.8"/>
        <path d="m0-3 1-16m-4-5-4-5" fill="none" stroke="#c99961" stroke-width="1.6"/>
        <path d="m-19-21-8-5 5-6-6-3 7-7-3-4 10-4-1-6 7 1 4-10 6 8 6-4 2 7 9-1-1 7 8 3-4 5 7 8-7 3 1 7-9 1-3 5-9-3-7 3-5-4z" fill="currentColor" stroke="#80633b" stroke-width="1.7"/>
        <path d="m-26-33 9 3 7-4 5 6 9-3 7 3 10-6 6 1-6 3 1 7-9 1-3 5-9-3-7 3-5-4-8 0-8-5z" fill="#8f6639" opacity=".34"/>
        <path d="m-17-40 5-5 1 3m8-11 3 4 5-2m6 13 4-3 3 2" fill="none" stroke="#ffe1a0" stroke-width="2.2" opacity=".85"/>
      </g>
      <g id="field-pine">
        <ellipse cx="4" cy="0" rx="18" ry="4.5" fill="#698052" opacity=".4"/><path d="m-4 0 2-25h5L4 1z" fill="#946c43" stroke="#615b40" stroke-width="1.6"/>
        <path d="m0-61 12 21-5-1 12 17-6-1 10 13q-21 10-44-1l10-13-7 2 12-17-6 1z" fill="currentColor" stroke="#546546" stroke-width="1.7"/>
        <path d="m0-59 1 20 7-1m-10 7 4 6 8-2m-19 10 8 2 7-1" fill="none" stroke="#bfd099" stroke-width="1.7" opacity=".8"/>
        <path d="m3-56 9 16-5-1 12 17-6-1 10 13q-8 4-20 4l6-7-5-1 5-9-4 1 3-12-5 2z" fill="#385c49" opacity=".35"/>
      </g>
      <g id="field-bush"><ellipse cy="1" rx="13" ry="3" fill="#839058"/><path d="M-14-1q-3-8 4-9 2-8 8-5q8-5 10 3 8 1 6 10-10 5-28 1z" fill="currentColor" stroke="#7d8553" stroke-width="1.3"/><path d="m-7-9 3-2m6 3 3-1" stroke="#e3d899" stroke-width="1.5"/></g>
      <g id="field-stone"><ellipse cy="1" rx="10" ry="2" fill="#8c9767"/><path d="m-9-1 4-7 9-2 6 7-3 4z" fill="#b4b29a" stroke="#858674" stroke-width="1.2"/><path d="m-5-6 7-2 3 2" fill="none" stroke="#dad5b6" stroke-width="1.3"/></g>
      <g id="field-flowers"><path d="m-4 0-1-7m7 7 2-10" stroke="#7a8e4d" stroke-width="1.5"/><path d="M-8-9q-1-3 2-3 2-3 3 0 4 0 2 3 1 3-3 2-3 1-4-2m9-4q-1-3 2-3 2-3 3 0 3 1 1 4-3 2-6-1" fill="#fff1c6"/><path d="m-5-9 1-1m7-3 2-1" stroke="#e5a44e" stroke-width="2"/></g>
      <g id="field-fence" fill="#b38b5e" stroke="#755e3e" stroke-width="1.4"><path d="m-23-9 47-10 1 4-48 11z"/><path d="m-21 1-1-15 3-3 3 1 1 16zm18-4-1-15 3-4 3 2 1 15zm20-5-1-15 4-3 3 2v14z"/></g>
      <g id="field-cave"><ellipse cy="1" rx="27" ry="6" fill="#87925c"/><path d="M-32 0q1-22 25-30 24-6 34 13l5 15z" fill="#9c9266" stroke="#7a7956" stroke-width="2"/><path d="M-18 0q1-19 13-22Q10-24 13-1z" fill="#675943"/><path d="M-11 0q2-15 10-17Q6-17 7-1z" fill="#464b3b"/><path d="m-29-10 8-12 11-5 9 2 6-5 11 7 4 6-11-3-6 3-6-3-9 6-8-1z" fill="#9eaa70" stroke="#858961" stroke-width="1.3"/></g>
      <g id="field-outpost">
        <ellipse cx="3" cy="2" rx="24" ry="6" fill="#81905a" opacity=".6"/>
        <path d="M-20-10q17-10 39-1v12q-19 9-39-1z" fill="#b4804d" stroke="#785838" stroke-width="2"/>
        <ellipse cy="-10" rx="20" ry="7" fill="#dfb876" stroke="#795d3b" stroke-width="2"/>
        <path d="m-13-4 1 6m8-5v7m13-8v6" stroke="#8b633f" stroke-width="1.5"/>
        <path d="m-15-11 7-13 12-2 11 11-5 6-16 2z" fill="#a27447" stroke="#715333" stroke-width="2"/><path d="m-11-13 4-5 5 1m6 0 3-3" fill="none" stroke="#ddab6a" stroke-width="2"/>
        <path d="m-3-20 1-11-10-11 4-5 10 12 8-15 5 3-10 19-1 9z" fill="#cd9958" stroke="#795431" stroke-width="2.2"/>
        <path d="m-10-44 10 4 12-8" fill="none" stroke="#795a39" stroke-width="2"/><path d="m-1-30 7-2-1 5-7 2z" fill="#568faa" stroke="#4b6260" stroke-width="1.3"/>
      </g>
      <g id="field-apiary">
        <ellipse cx="3" cy="2" rx="24" ry="6" fill="#7f915d" opacity=".55"/><path d="M-20-8q17-9 39-1v11q-22 7-39-2z" fill="#bc8a51" stroke="#7b613f" stroke-width="1.8"/><ellipse cy="-9" rx="20" ry="6" fill="#e2bd7e" stroke="#82633f" stroke-width="1.5"/>
        <path d="M-16-11q1-21 14-24 15-2 20 22-8 9-34 2z" fill="#e8b54b" stroke="#987338" stroke-width="2"/><path d="M-12-24q10 4 21-1m-24 8q16 5 29-1" fill="none" stroke="#bc852f" stroke-width="2.4"/><path d="M-2-10q0-10 6-10 5 0 5 9z" fill="#735337"/><path d="m-2-35 1-16" stroke="#82623c" stroke-width="2"/><path d="m-1-50 14 2-5 5-9-1z" fill="#71a4ac" stroke="#577775" stroke-width="1.3"/>
      </g>
      <g id="field-lodge">
        <ellipse cx="3" cy="1" rx="39" ry="10" fill="#7c8856" opacity=".6"/>
        <path d="m-31-36 34-8 29 16-2 27-27 8-32-9z" fill="#d7a36a" stroke="#7b583e" stroke-width="2"/><path d="M3-32v38l27-8 2-27z" fill="#b48252"/>
        <path d="m-34-35 14-20 33-10 26 31-34 11z" fill="#bb7045" stroke="#795539" stroke-width="2.5"/>
        <path d="m-30-38 14-13 29-9 20 24" fill="none" stroke="#dfa064" stroke-width="2.5"/>
        <path d="m-19-49-9 13m22-17-10 19m23-21-9 24" fill="none" stroke="#995f42" stroke-width="2"/>
        <path d="m-23-4 1-15q5-9 13-1l1 20z" fill="#715440" stroke="#765234" stroke-width="2"/>
        <path d="m-27-25 16-2 8 6-3 4-23-3z" fill="#78a4a7" stroke="#78654a" stroke-width="1.5"/><path d="m-22-24 4-1-1 6-5-1m11-6 3 1 2 6-5-1z" fill="#f9deb2"/>
        <path d="m11-19 11-3-1 10-10 3z" fill="#f8d784" stroke="#836341" stroke-width="2"/><path d="m16-20-1 9" stroke="#916d43"/>
      </g>
    </defs>
    <path fill="url(#field-sun)" d="M0 0h360v740H0z"/>
    <circle cx="259" cy="58" r="26" fill="#f9e5b8"/><path d="M0 93Q41 51 95 70t93 4q49-35 92-17t80-3v60H0z" fill="#c3c19c"/>
    <path d="M0 97q55-25 102-9t87-3q59-29 99-13t72-10v64H0z" fill="#a7b48b"/>
    ${grove('pine', [[16,105,.43,'#91a684'],[35,100,.33,'#95ab88'],[63,103,.4,'#97a982'],[201,92,.34,'#99aa87'],[224,91,.47,'#8b9f7b'],[300,94,.4,'#95a581'],[325,91,.54,'#8ea17f'],[349,93,.49,'#869c79']])}
    <path d="M0 106q70-19 138-8t127-8q53-4 95 8v642H0z" fill="url(#field-meadow)"/>
    <path d="M0 127q80-22 143-9t146-11m-66 28q69-17 138-5M-10 335q67-22 118-7m-86 28q55-15 106-9m93 64q66-18 145-10" stroke="#91a66c" stroke-width="2" opacity=".47" fill="none"/>
    <path d="M0 105h360v635H0z" fill="url(#field-grass)"/>
    <path d="M273 96q-27 24-1 40t40 40q14 23-5 55t24 46l44 17" fill="none" stroke="#92a97b" stroke-width="23"/>
    <path d="M273 96q-27 24-1 40t40 40q14 23-5 55t24 46l44 17" fill="none" stroke="#90bcb2" stroke-width="17"/>
    <path d="M260 117q-2 10 7 14m42 36 5 9m-3 44-4 9m20 44 15 5" fill="none" stroke="#d8e2c3" stroke-width="2"/>
    <path d="${route}" fill="none" stroke="#9c9c65" stroke-width="27"/><path d="${route}" fill="none" stroke="#dac08b" stroke-width="23"/><path d="${route}" fill="none" stroke="#e7cd96" stroke-width="16"/>
    <path d="${route}" fill="none" stroke="#ad885c" stroke-width="2.3" stroke-dasharray="2 10" opacity=".8"/>
    ${grove('maple', [[-2,131,.82,'#c27f49'],[19,127,.66,'#d6a45e'],[81,131,.46,'#d1a258'],[102,125,.54,'#bac07b'],[338,139,.86,'#c98851'],[363,136,.99,'#d58e50']])}
    ${grove('pine', [[130,128,.54,'#7a9670'],[146,120,.4,'#8da77d'],[220,124,.55,'#839a72'],[239,130,.69,'#78946f']])}
    ${at('cave',41,146,.95)}${at('bush',13,151,.72,'#94a360')}
    ${grove('bush', [[92,141,.61,'#aab373'],[206,142,.72,'#b6b66b'],[286,171,.78,'#9da86c'],[223,210,.7,'#b4af6c'],[6,283,1.4,'#93a566'],[337,319,1.05,'#a1af6c'],[153,383,.72,'#b9b873']])}
    ${grove('stone', [[15,165,.65],[92,147,.6],[238,220,.79],[246,218,.44],[271,177,.55],[119,275,.67],[125,279,.49],[29,308,.62],[305,301,1],[307,308,.55]])}
    ${at('fence',235,162,.77)}${at('outpost',118,213,1.02)}${at('flowers',101,220,.83)}
    ${grove('maple', [[-5,222,1.19,'#c78147'],[22,234,.85,'#d7a04d'],[359,226,1.17,'#cf8b4b']])}
    ${at('pine',337,248,.97,'#789466')}${at('bush',343,253,.82,'#9ba661')}
    ${at('apiary',222,270,1.03)}${at('flowers',200,271,.8)}${at('flowers',141,286,.74)}
    ${at('fence',33,275,.75)}${at('flowers',54,286,.8)}
    ${grove('pine', [[-6,349,1.35,'#6b8a63'],[19,347,.96,'#789267'],[153,345,.5,'#8b9e6d']])}
    ${at('fence',244,363,.83)}${at('lodge',294,369,1.06)}${at('bush',324,374,.85,'#98a266')}
    ${grove('maple', [[24,401,1.2,'#d1974b'],[-9,409,1.5,'#bf7848'],[345,421,1.23,'#cd8d4b'],[369,419,1.5,'#b97a48']])}
    ${at('flowers',88,363,.9)}${at('flowers',209,390,.8)}${at('stone',102,404,1.03)}
    <path d="M0 433q52-29 104-18t92 1q88-25 164 2v322H0z" fill="#a5af70"/>
    ${grove('bush', [[4,443,1.4,'#88995f'],[40,445,1.2,'#b7a960'],[131,432,.82,'#a3ac6a'],[320,447,1.41,'#9fa45f'],[357,440,1.3,'#b3a35e']])}
    <path d="M0 431h360v309H0z" fill="url(#field-grass)"/>
  </svg>`;
}
$('.landscape').innerHTML = forest();

// These are explicit art-direction fixtures. The view never chooses a result.
const boards = [
  [['sling','cannon','shroom'], ['fountain','hive','mirror'], ['tree','lantern','seed']],
  [['hive','wild','lantern'], ['seed','tree','fountain'], ['mirror','feather','cannon']],
  [['tree','shroom','sling'], ['feather','mirror','hive'], ['wild','seed','fountain']],
];
const sampleLine = [[0,0],[1,1],[2,2]];
const middleRow = [[0,1],[1,1],[2,1]];
const wholeBoard = [0,1,2].flatMap(i => [0,1,2].map(row => [i,row]));
const top = ['tree','sling','seed'], bottom = ['shroom','fountain','wild'];
const clone = g => g.map(col => [...col]);
const feedback = message => { $('output').textContent = message; };
let board, held, enabled, peeks, tabs, arrows, gauge, fixture, revision = 0;
const machine = createMachine($('.mount'), {
  labels: { spin: '돌려요', hold: '잡기', locked: '잠김' },
  onSpin: () => turn(false),
  onReelTap: toggleHold,
  onReelSwipe: shift,
  onCellTap(row, reel) {
    machine.highlight([[reel, row]], 'pick');
    const name = SYMBOLS[board[reel][row]]?.name;
    feedback(name ? name + ' 패를 골랐어요.' : '빈 패를 골랐어요.');
  },
  onRowTap(row) {
    machine.highlight([0,1,2].map(i => [i,row]), 'row');
    feedback(`${row + 1}번째 줄을 골랐어요.`);
  },
});
function toggleHold(i) {
  held[i] = !held[i];
  machine.setHold(i, held[i]);
  updateControls();
  feedback(`${i + 1}번째 축을 ${held[i] ? '잡았어요.' : '풀었어요.'}`);
}
async function turn(quick) {
  if (quick && machine.skip()) return;
  if (!enabled) return;
  const turnId = ++revision;
  fixture = (fixture + 1) % boards.length;
  board = board.map((col, i) => held[i] ? col : [...boards[fixture][i]]);
  feedback(quick ? '패를 바로 펼쳐요.' : '보급판을 누르면 바로 봐요.');
  await machine.spin({ result: board, quick });
  if (revision === turnId) feedback('새 나무패가 도착했어요.');
}
async function shift(reel, dir) {
  const turnId = ++revision;
  const col = board[reel];
  board[reel] = dir === 1 ? [top[reel], col[0], col[1]] : [col[1], col[2], bottom[reel]];
  await machine.nudge(reel, dir, board[reel]);
  if (revision === turnId) feedback(`${reel + 1}번째 축을 ${dir === 1 ? '아래' : '위'}로 밀었어요.`);
}
function showMark(kind) {
  revision++;
  board = clone(boards[0]);
  const cells = { line: sampleLine, row: middleRow, big: wholeBoard, near: [[0,0],[1,1]], pick: [[1,1]] }[kind];
  if (kind !== 'pick') for (const [reel,row] of cells) board[reel][row] = kind === 'row' ? 'hive' : 'sling';
  machine.setGrid(board);
  machine.highlight(cells, kind);
  feedback({ line: '새총 세 패를 끈으로 이었어요.', row: '벌집 한 줄을 묶었어요.', big: '아홉 패가 모였어요.', near: '새총 두 패를 짚었어요.', pick: '가운데 패를 골랐어요.' }[kind]);
}
function harvest(level) {
  if (level === 3) showMark('big');
  machine.celebrate(level);
  feedback(['축하 장식을 거뒀어요.', '잎사귀가 날아요.', '잎과 반짝이가 피어요.', '온 숲이 모였어요!'][level]);
}

const glyphs = {
  turn:'M4 13a7 7 0 1 1 2 5m-3-9 1 5 5-2', fast:'m3 6 6 6-6 6m9-12 6 6-6 6',
  up:'M12 20V4m-7 7 7-7 7 7', down:'M12 4v16m-7-7 7 7 7-7', clamp:'m5 19 3-8 9-7 3 3-7 10-8 2zm4-7 4 3',
  peek:'M2 12q10-14 20 0-10 14-20 0zm8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0', tabs:'M9 5h12M9 12h12M9 19h12M3 11l2 1-2 1',
  lock:'M6 10h12v10H6zm3 0V7a3 3 0 0 1 6 0v3', seed:'M4 20 17 7M7 16Q4 4 20 3q1 13-13 13z',
  line:'m4 5 8 7 8 7M3 5h2m6 7h2m6 7h2', row:'M3 12h18M5 8v8m7-8v8m7-8v8',
  big:'M3 3h18v18H3zm6 0v18m6-18v18M3 9h18M3 15h18', near:'M3 8h6v7H3zm11 0h6v7h-6z',
  pick:'m4 4 15 8-7 2-3 6z', clear:'m5 6 13 13m0-13L5 19', spark:'m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
};
const panels = [['motions','보급판'],['effects','연출 보기'],['symbols','무늬 도감']];
const nav = $('.book-nav');
for (const [id, name] of panels) {
  const b = el('button', '', name);
  b.type = 'button';
  b.setAttribute('aria-controls', id);
  b.setAttribute('aria-pressed', String(id === 'motions'));
  b.onclick = () => {
    for (const tab of nav.children) {
      const active = tab === b;
      tab.setAttribute('aria-pressed', String(active));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
  };
  nav.append(b);
}
function group(panel, title) {
  const field = el('fieldset'), buttons = el('div', 'buttons');
  field.append(el('legend', '', title), buttons);
  document.getElementById(panel).append(field);
  return buttons;
}
function action(parent, name, glyph, click) {
  const b = el('button', 'example');
  b.type = 'button';
  b.innerHTML = `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[glyph]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  b.append(el('span', '', name));
  b.onclick = click;
  parent.append(b);
  return b;
}
const moves = group('motions', '축을 움직여요');
const spinKey = action(moves, '판을 돌려요', 'turn', () => turn(false));
spinKey.classList.add('primary');
const quickKey = action(moves, '바로 봐요', 'fast', () => turn(true));
action(moves, '위로 밀어요', 'up', () => shift(1,-1));
action(moves, '아래로 밀어요', 'down', () => shift(1,1));
const settings = group('motions', '보급판을 바꿔요');
const holdKey = action(settings, '가운데 축 잡기', 'clamp', () => toggleHold(1));
const peekKey = action(settings, '다음 패 보기', 'peek', () => {
  peeks = !peeks; machine.setPeek(peeks ? top : [], peeks ? bottom : []); updateControls();
  feedback(peeks ? '위아래 패가 보여요.' : '위아래 패를 접었어요.');
});
const tabKey = action(settings, '줄 선택 탭', 'tabs', () => {
  tabs = !tabs; machine.setRowTabs(tabs); updateControls();
  feedback(tabs ? '왼쪽 잎촉으로 줄을 골라요.' : '줄 선택 탭을 접었어요.');
});
const lockKey = action(settings, '손잡이 잠금', 'lock', () => {
  enabled = !enabled; machine.setEnabled(enabled); updateControls();
  feedback(enabled ? '손잡이를 풀었어요.' : '손잡이를 잠갔어요.');
});
const arrowKey = action(settings, '밀기 화살표', 'down', () => {
  arrows = !arrows;
  machine.setNudgeDirections(arrows ? [[-1],[-1,1],[1]] : null);
  updateControls();
  feedback(arrows ? '잎촉을 눌러 한 칸 밀어요.' : '밀기 화살표를 접었어요.');
});
action(settings, '빈 패 보기', 'pick', () => {
  revision++; board[1][1] = null; machine.setGrid(board); feedback('가운데 패를 비웠어요.');
});
const supply = group('motions', '보급 수치를 확인해요');
action(supply, '새싹을 키워요', 'seed', () => {
  gauge = (gauge + 1) % 5; machine.setPity({ value: gauge, max: 4, label: '새싹' });
  feedback(`새싹 눈금이 ${gauge}칸이에요.`);
});
action(supply, '보급표를 더해요', 'clamp', () => {
  ticketCount++; machine.setCounter({ tickets: ticketCount, acorns: 24 }); feedback(`보급표가 ${ticketCount}장이에요.`);
});
const marks = group('effects', '나무패를 표시해요');
for (const [kind, name] of [['line','대각선 잇기'],['row','가로줄 잇기'],['big','아홉 패 표시'],['near','두 패 표시'],['pick','한 패 고르기']]) action(marks, name, kind, () => showMark(kind));
action(marks, '표시 지우기', 'clear', () => { machine.highlight([], null); feedback('패 표시를 지웠어요.'); });
const fx = group('effects', '수확을 축하해요');
['장식 거두기','작은 수확','넉넉한 수확','온 숲의 수확'].forEach((name, i) => action(fx, name, ['clear','seed','spark','big'][i], () => harvest(i)));
const list = el('ul', 'symbol-list');
for (const symbol of Object.values(SYMBOLS)) {
  const swatch = el('li');
  swatch.innerHTML = symbol.svg;
  swatch.append(el('span', '', symbol.name));
  list.append(swatch);
}
$('#symbols').append(list);
let ticketCount;
function updateControls() {
  for (const [button,value] of [[holdKey,held[1]],[peekKey,peeks],[tabKey,tabs],[lockKey,!enabled],[arrowKey,arrows]]) button.setAttribute('aria-pressed', String(value));
  spinKey.disabled = quickKey.disabled = !enabled;
}
function reset() {
  revision++;
  fixture = 0; board = clone(boards[0]); held = [false,false,false];
  enabled = true; peeks = tabs = arrows = false; ticketCount = 2; gauge = 1;
  machine.setGrid(board); machine.setPeek([], []); machine.setEnabled(true); machine.setRowTabs(false);
  machine.setNudgeDirections(null);
  held.forEach((value, i) => machine.setHold(i, value));
  machine.setCounter({ tickets: ticketCount, acorns: 24 }); machine.setPity({ value: gauge, max: 4, label: '새싹' });
  updateControls(); feedback('보급판이 준비됐어요.');
}
$('.reset').onclick = reset;
reset();

// On a phone the same controls can fold over the landscape, keeping the
// moving board in sight. Moving the panel preserves its selection and handlers.
const small = matchMedia('(max-width: 760px)');
const portrait = $('.portrait'), workshop = $('.workshop'), opener = $('.tray-open');
function dockControls(open) {
  portrait.classList.toggle('tools-open', open);
  opener.setAttribute('aria-expanded', String(open));
  opener.textContent = open ? '접어요' : '조작판';
  if (open) {
    portrait.insertBefore(workshop, $('.mount'));
    portrait.scrollIntoView({ block: 'end', behavior: 'instant' });
    nav.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  } else {
    $('main').append(workshop);
    if (small.matches) opener.focus({ preventScroll: true });
  }
}
opener.onclick = () => dockControls(!portrait.classList.contains('tools-open'));
$('.tray-close').onclick = () => dockControls(false);
$('.jump').onclick = e => { if (small.matches) { e.preventDefault(); dockControls(true); } };
small.addEventListener('change', () => { if (!small.matches && portrait.contains(workshop)) dockControls(false); });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && portrait.contains(workshop)) dockControls(false); });
