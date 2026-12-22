// 기록 링크: 끝낸 기록을 링크 하나에 담아 서로 자랑한다(주소 뒤 #r=…).
// - 완성 카드의 '기록 자랑하기'로 공유 창을 열거나 기록 글과 링크를 복사한다
// - 링크를 연 사람에게는 시작 화면 위에 '…의 참치랜드 기록' 카드가 뜨고 '나도 해 보기'로 닫힌다
// 링크에 담는 것: 닉네임, 끝낸 단계마다 처음부터 걸린 시간(초), 총 매출, 잡은 참치, 공정한 판인지(봇·디버그 손잡이를 쓴 판은 '연습 판').
// 링크 속 글자는 남이 만든 것이라 화면에는 textContent로만 넣고, 숫자는 범위를 검사한다(모양이 어긋나면 카드를 띄우지 않는다).
// 기록은 보낸 사람 기기에서 잰 것이다: 서버가 확인하지 않는다(카드에 그렇게 적는다)
import { STAGES } from './config.js';
import { OLD_STAGE_NAMES } from './config/oldlate.js';
import { GAME_NAME } from './brand.js';
import { CARD_IDS } from './cards.js';
import { loadName, cleanName, NAME_MAX } from './nick.js';
import { formatClock } from './ui.js';
import { PLAY_LAND } from './playland.js';

// 링크 모양의 판. 1: 여섯 단계이던 때(4.1.0까지) 나눈 링크 — 그때의 단계 이름으로 그대로 보여 준다. 2: 네 단계
const VERSION = 2;
const STAGES_OF = { 1: OLD_STAGE_NAMES, 2: STAGES };
const MAX_SEC = 360000; // 100시간
const MAX_MONEY = 1e15;
const $ = (id) => document.getElementById(id);
const money = (v) => `$${Math.round(v).toLocaleString('en-US')}`;

function encode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// 이 판의 기록(끝낸 단계까지). 아직 1단계도 안 끝냈으면 null
function shareRecord(game) {
  const s = game.stats;
  const t = [];
  for (const st of STAGES) {
    const v = s[st.timeStat];
    if (!Number.isFinite(v) || v <= 0) break;
    t.push(Math.round(v));
  }
  if (!t.length) return null;
  const fair = game.stageResult(t.length).fair;
  return { v: VERSION, n: loadName() || '', t, r: Math.round(s.revenue || 0), c: Math.round(s.caught || 0), f: fair ? 1 : 0 };
}

// play land 안드로이드 앱 안의 주소는 https://localhost/…라서 받은 사람이 열 수 없다: 사이트의 공개 주소로 보낸다
const APP_SHARE_BASE = 'https://nydad.github.io/play-land/tuna-land/';

// 지금 주소에서 ?…·#…만 뗀다(파일로 연 판은 location.origin이 'null'인 브라우저가 있어 origin을 쓰지 않는다)
function shareUrl(rec) {
  const base = PLAY_LAND && globalThis.Capacitor?.isNativePlatform?.() ? APP_SHARE_BASE : location.href.replace(/[?#].*$/, '');
  return `${base}#r=${encode(rec)}`;
}

// 링크의 기록을 읽는다: 모양이 어긋나면 null
function readShare(hash = location.hash) {
  const m = /^#r=([A-Za-z0-9_-]{8,2000})$/.exec(hash || '');
  if (!m) return null;
  let p;
  try {
    p = decode(m[1]);
  } catch {
    return null;
  }
  const stages = p && typeof p === 'object' && Object.hasOwn(STAGES_OF, p.v) ? STAGES_OF[p.v] : null;
  if (!stages || !Array.isArray(p.t)) return null;
  const t = p.t;
  if (t.length < 1 || t.length > stages.length) return null;
  for (let i = 0; i < t.length; i++) {
    if (!Number.isInteger(t[i]) || t[i] <= 0 || t[i] > MAX_SEC || (i > 0 && t[i] <= t[i - 1])) return null;
  }
  const num = (v, max) => (Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : 0);
  const name = typeof p.n === 'string' ? cleanName(p.n).slice(0, NAME_MAX) : '';
  return { stages, name, t, revenue: num(p.r, MAX_MONEY), caught: num(p.c, 1e9), fair: p.f === 1 };
}

// 공유 창에는 '길동의 참치랜드 기록 · 3단계 대관식 47:12 · 매출 $1,234,567'처럼 적는다
function shareText(rec) {
  const n = rec.t.length;
  const st = STAGES[n - 1];
  const who = rec.n ? `${rec.n}의 ` : '';
  return `${who}${GAME_NAME} 기록 · ${n}단계 ${st.fest} ${formatClock(rec.t[n - 1])} · 매출 ${money(rec.r)}`;
}

// 완성 카드마다 '기록 자랑하기' 단추
export function initShareButtons({ getGame }) {
  for (const id of CARD_IDS) {
    const box = $(id) && $(id).querySelector('.finale-actions');
    if (!box) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ghost share-btn';
    b.textContent = '기록 자랑하기';
    // '계속 장사하기' 바로 뒤
    box.insertBefore(b, box.children[1] || null);
    b.addEventListener('click', async () => {
      const game = getGame();
      const rec = game && shareRecord(game);
      if (!rec) return;
      const url = shareUrl(rec);
      const text = shareText(rec);
      if (navigator.share) {
        try {
          await navigator.share({ title: GAME_NAME, text, url });
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
      let ok = false;
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        ok = true;
      } catch {
        ok = false;
      }
      if (!ok) {
        // 클립보드가 막힌 브라우저: 링크를 직접 고를 수 있게 보여 준다
        window.prompt('이 링크를 복사해서 보내요', url);
        return;
      }
      b.textContent = '링크를 복사했어요!';
      setTimeout(() => (b.textContent = '기록 자랑하기'), 2200);
    });
  }
}

// 받은 링크의 기록 카드(시작 화면 위). 띄웠으면 true
export function showSharedRecord({ onClose = () => {} } = {}) {
  const rec = readShare();
  const sec = $('shared');
  if (!rec || !sec) return false;
  const n = rec.t.length;
  const { stages } = rec;
  const all = n === stages.length;
  $('shared-kicker').textContent = all ? `${stages.length === 6 ? '여섯' : '네'} 단계를 다 끝낸 기록` : `${n}단계 ${stages[n - 1].fest}까지 간 기록`;
  $('shared-title').textContent = rec.name ? `${rec.name}의 ${GAME_NAME} 기록` : `친구의 ${GAME_NAME} 기록`;
  const dl = $('shared-stats');
  dl.textContent = '';
  const row = (label, value, cls = '') => {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    d.append(dt, dd);
    dl.append(d);
  };
  row(all ? '처음부터 끝까지' : `처음부터 ${stages[n - 1].fest}까지`, formatClock(rec.t[n - 1]), 'wide total');
  for (let i = 0; i < n; i++) row(`${i + 1}단계 ${stages[i].fest}`, `${formatClock(rec.t[i] - (i ? rec.t[i - 1] : 0))}`);
  row('총 매출', money(rec.revenue));
  if (rec.caught) row('잡은 참치', `${rec.caught.toLocaleString('en-US')}마리`);
  $('shared-note').textContent = `${rec.fair ? '' : '연습 판 기록이에요 · '}보낸 사람 기기에서 잰 기록이에요`;
  sec.hidden = false;
  const close = () => {
    sec.hidden = true;
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      /* 주소를 못 바꿔도 카드는 닫힌다 */
    }
    onClose();
  };
  $('btn-shared-play').onclick = (e) => {
    e.stopPropagation();
    close();
  };
  $('btn-shared-play').focus();
  return true;
}
