// 완성 카드. 1~3단계 카드는 index.html에 있고(#finale·#finale2·#finale3), 4단계 카드는 단계 조각 파일의 자료(cardSpec)로 여기서 짓는다
// (한 꼴: 머리글 = 이야기, 소문 한 줄, 걸린 시간·앞 단계까지·이 단계 시간, 단계 줄들, 총 매출, 기록 줄, 알림 줄, 단추들: '기록 자랑하기'는 share.js가 끼운다).
// 마지막 카드(4단계 개장의 밤, 참치랜드 완성!)는 판 전체를 맺는다. 트로피와 전체 시간, 단계마다 걸린 시간을 늘 펼쳐 둔다(runBlock).
// 화면을 아끼려고 시간은 시간줄에만, 바다 친구 같은 기록은 잡은 것 줄에만 보인다.
// 시간은 한 꼴로만 쓴다(12:34, 한 시간이 넘으면 1:02:03). 끝은 '끝까지 함께해 줘서 고마워요!'로 맺는다.
// 카드 이름 목록(CARD_IDS)은 멈춤·포커스·Esc·가릴 화면 목록이 다 이것을 읽는다
import { STAGES } from './config.js';
import { formatClock } from './ui.js';

export const CARD_IDS = STAGES.map((s) => s.card);

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 판 전체 기록이 붙는 카드: 마지막 단계
const LAST = STAGES[STAGES.length - 1];
// 판 전체 기록의 잡은 것 한 줄: [통계, 이름, 단위]('대왕 참치 12마리 · 황금 참치 340마리 · 이긴 고래 3마리 · 바다 친구 3마리').
// 0인 기록은 뺀다. 네 항목만 모아 폰에서도 카드가 화면에 들어가게 한다.
const RUN_FEATS = [
  ['giants', '대왕 참치', '마리'],
  ['gold', '황금 참치', '마리'],
  ['whales', '이긴 고래', '마리'],
  ['friends', '바다 친구', '마리'],
];
// 마지막 카드의 맺음 줄
const RUN_THANKS = '끝까지 함께해 줘서 고마워요!';
// 트로피(금빛 잔)
const TROPHY =
  '<svg class="run-trophy" viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M13 9.5h22v4c0 8-4.6 14.4-11 14.4S13 21.5 13 13.5z" fill="#f6c344" stroke="#c9922a" stroke-width="2"/>' +
  '<path d="M13 12.5H7.2v2.6a7 7 0 0 0 7.1 7M35 12.5h5.8v2.6a7 7 0 0 1-7.1 7" fill="none" stroke="#c9922a" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M18 14.5c.4 4.6 2.2 8.2 5 9.6" fill="none" stroke="#fff6d6" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>' +
  '<path d="M21.2 28h5.6v6.4h-5.6z" fill="#e3ad3a"/>' +
  '<rect x="14.5" y="34" width="19" height="6.6" rx="2.2" fill="#f6c344" stroke="#c9922a" stroke-width="2"/>' +
  '<path d="M24 3.2l1.5 3 3.3.5-2.4 2.3.6 3.3L24 10.7l-3 1.6.6-3.3-2.4-2.3 3.3-.5z" fill="#fff3c4" stroke="#e0a92e" stroke-width="1"/>' +
  '</svg>';

// 판 전체 시간줄: 트로피와 처음부터 끝까지 걸린 시간, 그 밑(가로 화면은 옆)에 네 단계 시간을 한 줄로 이은 시간줄
function runBlock() {
  const cells = STAGES.map((t) => `<li><span>${t.n}단계</span><b data-k="run${t.n}"></b></li>`).join('');
  return (
    '<div class="run-rec">' +
    `<div class="run-hero">${TROPHY}<p class="run-total"><span>처음부터 끝까지</span><b data-k="runTotal"></b></p></div>` +
    `<ol class="run-splits" aria-label="단계마다 걸린 시간">${cells}</ol>` +
    '</div>'
  );
}

// 판 전체 기록을 채운다(game.showStageCard가 마지막 단계 카드를 띄울 때). s: game.stats.
// 단계 시간은 그 단계 끝 시각 - 앞 단계 끝 시각(1단계는 처음부터). 어느 한쪽 시각이 없는 판(옛 저장)은 '-'
export function fillRunBlock(el, s) {
  const rec = el && el.querySelector('.run-rec');
  if (!rec) return false;
  const set = (k, v) => {
    const node = el.querySelector(`[data-k="${k}"]`);
    if (node) node.textContent = v;
  };
  const at = (k) => (Number.isFinite(s[k]) && s[k] > 0 ? s[k] : null);
  let prev = 0;
  let long = false;
  for (const t of STAGES) {
    const end = at(t.timeStat);
    const txt = end !== null && prev !== null && end >= prev ? formatClock(end - prev) : '-';
    set(`run${t.n}`, txt);
    // 한 시간이 넘는 구간(1:02:03)
    if (txt.length > 5) long = true;
    prev = end;
  }
  // 한 시간이 넘는 구간이 하나라도 있으면 모든 칸을 함께 줄여 좁은 폰에서도 숫자가 칸을 넘지 않게 한다(.run-splits.long).
  const ol = rec.querySelector('.run-splits');
  if (ol) ol.classList.toggle('long', long);
  const total = at(LAST.timeStat) ?? (Number(s.time) || 0);
  set('runTotal', formatClock(total));
  // '바다 친구 3마리 ·'처럼 이름과 수, 가운뎃점을 한 마디로 묶어 쪼개지거나 줄이 '·'로 시작하지 않게 한다.
  const feats = el.querySelector('[data-k="feats"]');
  if (feats) {
    feats.textContent = '';
    const list = RUN_FEATS.filter(([k]) => Number(s[k]) > 0);
    list.forEach(([k, name, unit], i) => {
      const span = document.createElement('span');
      span.className = 'nobr';
      span.textContent = `${name} ${Number(s[k]).toLocaleString('en-US')}${unit}${i < list.length - 1 ? ' ·' : ''}`;
      if (i) feats.append(' ');
      feats.append(span);
    });
  }
  return true;
}

// 카드가 뜨거나 화면 크기가 바뀌어 카드가 화면을 넘으면 소문 줄을 접는다(.tight).
// 최고 기록 줄이 붙어 그래도 넘치면 줄 사이와 칸 안쪽을 더 좁힌다(.tighter).
// 화면에 들어가면 소문 줄(다음 단계 예고)을 보인다
export function fitCard(el) {
  const card = el && !el.hidden ? el.querySelector('.card') : null;
  if (!card) return false;
  // 동작 줄이기의 짧은 전환도 끄고(.fitting) 바뀐 높이를 바로 잰다.
  card.classList.add('fitting');
  card.classList.remove('tight', 'tighter');
  const over = () => card.scrollHeight > card.clientHeight + 1;
  let tight = false;
  if (over()) {
    tight = true;
    card.classList.add('tight');
    if (over()) card.classList.add('tighter');
  }
  card.classList.remove('fitting');
  return tight;
}

// 열린 카드는 화면 크기가 바뀌거나 글꼴 조각이 도착하면 다시 잰다. 대체 글꼴과 한글 웹폰트의 높이가 다르다.
function refitOpen() {
  for (const id of CARD_IDS) {
    const el = document.getElementById(id);
    if (el && !el.hidden) fitCard(el);
  }
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('resize', refitOpen);
  try {
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refitOpen);
  } catch {
    /* 글꼴 API가 없으면 화면 크기만 본다 */
  }
}

// 4단계부터: 단계 표의 cardSpec으로 #finaleN을 짓는다(이미 있으면 그대로). 단추는 #btn-continueN·#btn-retryN.
// 마지막 단계 카드는 시간 칸 셋을 판 전체 시간줄로 모은다. RUN_FEATS와 겹치는 칸은 잡은 것 줄에만 둔다.
export function buildStageCards(root = document.body) {
  // 1~3단계 카드 바로 뒤에 끼운다(같은 z 층에서는 계획·받은 기록·오류 화면을 뒤에 두어 그 화면들이 위에 그려지게 한다)
  let after = document.getElementById('finale3');
  for (const s of STAGES) {
    const C = s.cardSpec;
    if (!C || document.getElementById(s.card)) continue;
    const last = s === LAST;
    const sec = document.createElement('section');
    sec.id = s.card;
    sec.className = 'screen dim';
    sec.hidden = true;
    sec.setAttribute('role', 'dialog');
    sec.setAttribute('aria-modal', 'true');
    sec.setAttribute('aria-labelledby', `${s.card}-title`);
    const feat = new Set(RUN_FEATS.map(([k]) => k));
    const rows = (C.rows || [])
      .filter((r) => !last || !feat.has(r.k))
      .map((r) => `<div><dt>${esc(r.label)}</dt><dd data-k="${esc(r.k)}"></dd></div>`)
      .join('');
    const times = last ? '' : `<div class="wide total"><dt>${esc(C.total)}</dt><dd data-k="total"></dd></div><div><dt>${esc(C.prev)}</dt><dd data-k="prev"></dd></div><div><dt>${esc(C.split)}</dt><dd data-k="split"></dd></div>`;
    sec.innerHTML =
      `<div class="card finale-card ${esc(C.cls || '')}${last ? ' has-run' : ''}">` +
      `<p class="kicker" data-k="kicker">${esc(C.kicker || '')}</p>` +
      `<h2 id="${s.card}-title">${esc(C.title || `${s.n}단계 완성!`)}</h2>` +
      '<p class="rumor" data-k="rumor"></p>' +
      (last ? runBlock() : '') +
      `<dl class="stats${last ? ' run-stats' : ''}">` +
      times +
      rows +
      '<div><dt>총 매출</dt><dd data-k="revenue"></dd></div>' +
      '</dl>' +
      (last ? '<p class="run-feats" data-k="feats"></p>' : '') +
      '<p class="best-line" data-k="best"></p>' +
      '<p class="best-line" data-k="note"></p>' +
      (last ? `<p class="run-thanks">${esc(RUN_THANKS)}</p>` : '') +
      '<div class="finale-actions">' +
      `<button id="btn-continue${s.n}" class="cta" type="button">계속 장사하기</button>` +
      `<button id="btn-retry${s.n}" class="ghost" type="button">새 캠프로 기록 도전</button>` +
      '</div></div>';
    if (after) {
      after.after(sec);
      after = sec;
    } else root.appendChild(sec);
  }
}

// 카드 하나라도 떠 있나
export function anyCardOpen() {
  return CARD_IDS.some((id) => {
    const el = document.getElementById(id);
    return !!el && !el.hidden;
  });
}
