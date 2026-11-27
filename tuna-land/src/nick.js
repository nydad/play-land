// 기록 링크에 담는 닉네임을 다듬고 메뉴 설정에서 정한다.

// 이름 길이는 입력 칸과 같이 UTF-16 단위로 12까지
export const NAME_MAX = 12;

// ───────────── 이름 다듬기 ─────────────
// 제어 글자는 빈칸으로. 보이지 않는 글자는 뺀다: 유니코드 기본 무시 글자(Default_Ignorable_Code_Point: 한글 채움 문자, 폭 없는 글자,
// 글 방향 글자, 태그 글자, 변이 선택자, 소프트 하이픈, U+1BCA0~1BCA3 …)와 서식 글자(Cf: 행간 주석 U+FFF9~FFFB, 이집트 상형 서식
// U+13430~ …), 빈칸처럼 보이는 점자 빈칸(U+2800). 글자를 숨길 수 없는 자리의 셋만 남긴다: 두 그림 글자 사이의 ZWJ(가족·무지개 깃발
// 같은 이어 붙인 그림 글자), 그림 글자 뒤의 VS16(하트 U+2764 뒤 U+FE0F 같은), 두 글자 사이의 ZWNJ(페르시아어 낱말 등). 모두 \u{…} 꼴로 적는다.
// 이 판이 모르는 속성 이름이면(아주 오래된 브라우저) 좁은 꼴로 내려앉는다: 모듈이 통째로 안 열리지 않게
function safeRe(source, flags, fallback) {
  try {
    return new RegExp(source, flags);
  } catch {
    return new RegExp(fallback, flags);
  }
}
const CONTROL = /[\u{0}-\u{1F}\u{7F}-\u{9F}]/gu;
const HIDDEN = safeRe(
  '[\\p{Default_Ignorable_Code_Point}\\p{Cf}\\u{2800}]',
  'gu',
  '[\\u{AD}\\u{34F}\\u{61C}\\u{115F}\\u{1160}\\u{17B4}\\u{17B5}\\u{180B}-\\u{180F}\\u{200B}-\\u{200F}\\u{202A}-\\u{202E}\\u{2060}-\\u{206F}\\u{2800}\\u{3164}\\u{FE00}-\\u{FE0F}\\u{FEFF}\\u{FFA0}\\u{FFF9}-\\u{FFFB}\\u{13430}-\\u{1343F}\\u{1BCA0}-\\u{1BCA3}\\u{1D173}-\\u{1D17A}\\u{E0000}-\\u{E0FFF}]',
);
const PICT = safeRe('\\p{Extended_Pictographic}', 'u', '[\\u{2600}-\\u{27BF}\\u{1F000}-\\u{1FAFF}]');
const LETTER = /\p{L}/u;
// 같은 글자에 겹쳐 붙는 표시(결합 문자)는 둘까지만(글자 위아래로 넘쳐 다른 줄을 덮지 않게)
const MARKS = /(\p{M}{2})\p{M}+/gu;
const LEAD_MARKS = /^\p{M}+/u;
const EDGE_JOINERS = /^[\u{200C}\u{200D}]+|[\u{200C}\u{200D}]+$/gu;
const VISIBLE = /[\p{L}\p{N}]/u;

// i 바로 앞의 글자(서로게이트 쌍이면 둘을 함께)
function charBefore(str, i) {
  if (i <= 0) return '';
  const lo = str.charCodeAt(i - 1);
  if (lo >= 0xdc00 && lo <= 0xdfff && i >= 2) {
    const hi = str.charCodeAt(i - 2);
    if (hi >= 0xd800 && hi <= 0xdbff) return str.slice(i - 2, i);
  }
  return str[i - 1];
}
// i 앞의 그림 글자 바탕: VS16·피부색 표시는 건너뛴다
function baseBefore(str, i) {
  for (let j = i; ; ) {
    const c = charBefore(str, j);
    if (!c) return '';
    const cp = c.codePointAt(0);
    if (cp === 0xfe0f || (cp >= 0x1f3fb && cp <= 0x1f3ff)) {
      j -= c.length;
      continue;
    }
    return c;
  }
}
const charAt = (str, j) => (j < str.length ? String.fromCodePoint(str.codePointAt(j)) : '');

// 보이지 않는 글자 ch(str의 i 자리)를 남길까
function keepHidden(ch, str, i) {
  const cp = ch.codePointAt(0);
  if (cp === 0x200d) return PICT.test(baseBefore(str, i)) && PICT.test(charAt(str, i + 1));
  if (cp === 0xfe0f) return PICT.test(charBefore(str, i));
  if (cp === 0x200c) return LETTER.test(charBefore(str, i)) && LETTER.test(charAt(str, i + 1));
  return false;
}

// 이름 다듬기. 글자가 아닌 것(손댄 저장소 값 등)과, 보이는 글자나 숫자가 하나도 없는 이름은 빈 이름으로 친다.
// 길이는 UTF-16 단위로 NAME_MAX까지(코드 포인트 단위로 잘라 이모지가 반으로 갈리지 않게, 잘린 끝의 ZWJ·ZWNJ는 뺀다).
// 기록 링크에 넣을 이름과 받은 링크에서 화면에 보여 줄 이름을 같은 꼴로 다듬는다
export function cleanName(s) {
  if (typeof s !== 'string') return '';
  const flat = s
    .replace(CONTROL, ' ')
    .replace(HIDDEN, (ch, i, str) => (keepHidden(ch, str, i) ? ch : ''))
    .replace(MARKS, '$1')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(LEAD_MARKS, '');
  let out = '';
  for (const ch of flat) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xd800 && cp <= 0xdfff) continue; // 짝 없는 서로게이트 반쪽
    if (out.length + ch.length > NAME_MAX) break;
    out += ch;
  }
  out = out.replace(EDGE_JOINERS, '').trim();
  return VISIBLE.test(out) ? out : '';
}

// 확인된 이름만 기록 링크에 담는다. 저장이 막히면 이번 접속 동안만 이름을 기억한다.
const NAME_KEY = 'tuna-camp-name-v1';
const NAME_OK_KEY = 'tuna-camp-name-ok-v1';
let memoryName = null;
let blocked = null;
let probedAt = 0;

function readJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function storedName() {
  return memoryName ?? cleanName(readJSON(NAME_KEY));
}

export function loadName() {
  const n = storedName();
  return n && (memoryName !== null || readJSON(NAME_OK_KEY) === 1) ? n : '';
}

const nameNeedsConfirm = () => memoryName === null && !!storedName() && readJSON(NAME_OK_KEY) !== 1;

function saveName(name) {
  const n = cleanName(name);
  try {
    if (n) {
      localStorage.setItem(NAME_KEY, JSON.stringify(n));
      localStorage.setItem(NAME_OK_KEY, '1');
    } else {
      localStorage.removeItem(NAME_KEY);
      localStorage.removeItem(NAME_OK_KEY);
    }
    memoryName = null;
    blocked = false;
  } catch {
    memoryName = n;
    blocked = true;
    probedAt = Date.now();
  }
  return n;
}

// 처음과 막힌 뒤 30초마다 저장을 확인한다. 다시 쓸 수 있으면 기억해 둔 이름도 저장한다.
function storageBlocked() {
  if (blocked === null || (blocked && Date.now() - probedAt >= 30000)) {
    probedAt = Date.now();
    try {
      localStorage.setItem('tuna-camp-probe', '1');
      localStorage.removeItem('tuna-camp-probe');
      blocked = false;
      if (memoryName !== null) saveName(memoryName);
    } catch {
      blocked = true;
    }
  }
  return blocked;
}

const $ = (id) => document.getElementById(id);
const NICK_MENU_HELP = '기록 자랑하기 링크에 들어가는 이름이에요 · 진짜 이름 말고 별명을 써요';
const NICK_BLOCKED = '이 브라우저는 저장이 막혀 있어요 · 닉네임은 이번에만 써요';
const NICK_OLD_HELP = '예전에 적어 둔 이름이에요 · 이대로 쓰면 기록 링크에 들어가요';

// 한국어 줄바꿈: 가운뎃점은 앞 낱말에 붙여 한 덩어리로 둔다(줄이 '·'로 시작하지 않게).
// 띄어쓰기 글자는 그대로라 글(textContent)은 바뀌지 않는다
const GLUE = /\S+ ·/g;
function glued(el, text) {
  let last = 0;
  for (const m of text.matchAll(GLUE)) {
    if (m.index > last) el.append(text.slice(last, m.index));
    const span = document.createElement('span');
    span.className = 'nobr';
    span.textContent = m[0];
    el.append(span);
    last = m.index + m[0].length;
  }
  if (last < text.length) el.append(text.slice(last));
}

function fill(el, text) {
  el.textContent = '';
  glued(el, text);
}

// 확인 표시가 없는 이름은 '이대로 쓰기'를 누른 뒤부터 링크에 담는다
export function initNickMenu() {
  const form = $('nick-menu');
  const input = $('nick-menu-name');
  const btn = $('btn-nick-save');
  const help = $('nick-menu-help');
  if (!form || !input || !btn) return { open() {} };
  input.maxLength = NAME_MAX;
  // 줄 앞에 '닉네임' 이름표가 있으니 칸 안에는 길이만(낮은 가로 화면에서 칸이 좁다)
  input.placeholder = `${NAME_MAX}자까지`;
  const sync = () => {
    const saved = loadName();
    const old = nameNeedsConfirm() ? storedName() : '';
    const v = cleanName(input.value);
    const confirm = !!old && v === old;
    // 확인 전인 예전 이름은 칸을 비우면 지울 수 있다(진짜 이름일 수 있다)
    const clearOld = !!old && input.value === '';
    btn.disabled = v === saved && !confirm && !clearOld;
    btn.textContent = confirm ? '이대로 쓰기' : clearOld ? '지우기' : saved ? '바꾸기' : '정하기';
    form.classList.toggle('dirty', v !== saved || clearOld);
    if (help) fill(help, storageBlocked() ? NICK_BLOCKED : old ? NICK_OLD_HELP : NICK_MENU_HELP);
  };
  input.addEventListener('input', sync);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = loadName();
    const v = cleanName(input.value);
    if (v === saved && !nameNeedsConfirm()) return;
    if (!v && input.value !== '') {
      // 보이는 글자가 없는 글(빈칸·채움 문자만)은 지우기로 치지 않는다: 칸을 아주 비워야 지운다
      input.value = saved || storedName();
      sync();
      return;
    }
    saveName(v);
    input.value = v;
    btn.disabled = true;
    btn.textContent = v ? (saved ? '바꿨어요' : '정했어요') : '지웠어요';
    form.classList.remove('dirty');
  });
  return {
    // 메뉴를 열 때: 지금 닉네임(확인 전인 예전 이름도)으로 채운다
    open() {
      input.value = loadName() || storedName();
      sync();
    },
  };
}
