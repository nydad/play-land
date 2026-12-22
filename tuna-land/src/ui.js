// HUD, 상태 딱지, 말풍선, 떠오르는 숫자, 토스트, 시작/메뉴/완성 화면.
import * as THREE from 'three';
import { moneyNum } from './money.js';

export const ICON = {
  // 3단계: 대뱃살 접시(남색 접시에 마블링 세 점), 정어리, 참다랑어, 왕관
  otoro:
    '<svg viewBox="0 0 28 20" width="27" height="19" aria-hidden="true"><rect x="1.5" y="9" width="25" height="9" rx="3" fill="#1f2440" stroke="#e0b23c" stroke-width="1.2"/><g stroke="#fff0ee" stroke-width=".9"><path d="M5 13.5l5-8 4 2.5-5 8z" fill="#f08a94"/><path d="M11.5 15l2-9.5 4.6 1-2 9.5z" fill="#f08a94"/><path d="M18 15.5l-1-9.6 4.6-.5 1 9.6z" fill="#f08a94"/></g><path d="M6.8 11.2l3.2 1.9M12.8 9.5l3.6.8M18.4 9.3l3.6-.4" stroke="#fff6f2" stroke-width="1.1" stroke-linecap="round"/></svg>',
  sardine:
    '<svg viewBox="0 0 28 18" width="27" height="17" aria-hidden="true"><path d="M3 9c4-5.5 13-6 19-1.4l4-3.2-1 4.6 1 4.6-4-3.2C16 15 7 14.5 3 9z" fill="#9fc4d8" stroke="#2d5a78" stroke-width="1.2" stroke-linejoin="round"/><path d="M4.5 8.2c4.5-3.6 11.5-3.8 16.6-.6" stroke="#2d5a78" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="7" cy="8.6" r="1.2" fill="#141c24"/><g fill="#1d2f3f"><circle cx="11" cy="9.4" r=".7"/><circle cx="13.5" cy="9.6" r=".7"/><circle cx="16" cy="9.5" r=".7"/></g></svg>',
  bluefin:
    '<svg viewBox="0 0 30 18" width="28" height="17" aria-hidden="true"><path d="M2 9.5c4.5-6.2 15-6.8 21.5-2l4.5-4-1.2 6 1.2 6-4.5-4C17 16.4 6.5 15.8 2 9.5z" fill="#2f5d8f" stroke="#17324d" stroke-width="1.2" stroke-linejoin="round"/><path d="M3.6 10.6c5 3.1 12.4 3 18.2-.4" stroke="#cfe3f2" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 4.6l2.4-2.8 1.6 3.2" fill="#f6c344" stroke="#17324d" stroke-width=".8"/><circle cx="6.4" cy="8.7" r="1.3" fill="#fff"/><circle cx="6.4" cy="8.7" r=".6" fill="#141c24"/></svg>',
  // 4단계: 돛단배(할 일 줄 '배를 타고 바다로 나가요')
  boat:
    '<svg viewBox="0 0 24 22" width="22" height="20" aria-hidden="true"><path d="M11.4 1.5v12.2H3.6z" fill="#ffffff" stroke="#2f7fb0" stroke-width="1.2" stroke-linejoin="round"/><path d="M13.2 4v9.7h6.4z" fill="#ffd04a" stroke="#c9922a" stroke-width="1.2" stroke-linejoin="round"/><path d="M2.4 15.2h19.2l-3 4.6H5.6z" fill="#b5673a" stroke="#7a4a2c" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  crown:
    '<svg viewBox="0 0 24 20" width="22" height="18" aria-hidden="true"><path d="M3 16 1.6 5.2l5.6 4.4L12 2.4l4.8 7.2 5.6-4.4L21 16z" fill="#ffd24a" stroke="#6b3a00" stroke-width="1.3" stroke-linejoin="round"/><rect x="2.6" y="15" width="18.8" height="3.6" rx="1.2" fill="#c98a12" stroke="#6b3a00" stroke-width="1.1"/><circle cx="12" cy="11" r="1.6" fill="#4fd1ff"/></svg>',
  steak:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#eef3f8" stroke="#a9bfd8" stroke-width="1"/><circle cx="12" cy="12" r="8.5" fill="#ef7742"/><path d="M5.4 10.6c2-3 5-4.2 8-3.6M6 14.4c2.6-3.6 7-4.6 11.2-2.6M8.6 18.4c2-2.2 5-3 8.6-2" stroke="#ffc39d" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="12" cy="14.8" r="2.4" fill="#8f2f33"/><path d="M12 15.4l-2.4 8.2h4.8z" fill="#eef3f8"/></svg>',
  sushi:
    '<svg viewBox="0 0 28 20" width="27" height="19" aria-hidden="true"><rect x="3" y="9" width="22" height="8.5" rx="4.2" fill="#fbf8f1" stroke="#e6dccb"/><path d="M2 9.4c3.2-5.4 20.8-5.4 24 0l-.8 2H2.8z" fill="#f0566a"/><path d="M8 6.6l2 4M14 6l.6 4.6M20 6.6l-1.6 4" stroke="#ffd0d6" stroke-width="1.1"/></svg>',
  heart:
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 21s-8.2-5.3-8.2-11.1A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.2 3.1C20.2 15.7 12 21 12 21z" fill="#ff5a7a"/><path d="M7.4 8.6a2.2 2.2 0 0 1 2.4-.9" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></svg>',
  cash:
    '<svg viewBox="0 0 40 26" width="34" height="22" aria-hidden="true"><rect x="5" y="1" width="34" height="20" rx="3" fill="#2f8a4b"/><rect x="1" y="5" width="34" height="20" rx="3" fill="#58c477" stroke="#2f8a4b" stroke-width="1.6"/><circle cx="18" cy="15" r="6" fill="#86dc9a"/><text x="18" y="19.2" font-size="11" font-family="Arial, sans-serif" font-weight="700" text-anchor="middle" fill="#23733b">$</text></svg>',
  // 참치 구이: 나무 판 위에 둥글게 구운 살과 석쇠 자국 세 줄
  gui:
    '<svg viewBox="0 0 28 20" width="27" height="19" aria-hidden="true"><rect x="1" y="11" width="26" height="7.5" rx="2.4" fill="#a86f3a"/><rect x="1" y="9.6" width="26" height="6.4" rx="2.6" fill="#dca56a"/><ellipse cx="14" cy="10.4" rx="9.6" ry="5.4" fill="#9c4526"/><ellipse cx="14" cy="8.9" rx="9.6" ry="5" fill="#e07a45"/><path d="M8.6 6.6l3.4 5M12.8 5.2l3.8 6M17.4 4.7l3.2 4.8" stroke="#6b2a1c" stroke-width="1.5" stroke-linecap="round"/><path d="M7.2 7.6c1.4-1.7 3.6-2.6 5.8-2.7" stroke="#ffc39d" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg>',
  // 참치 꼬치: 나무 꼬치 둘에 구운 토막 셋씩
  skewer:
    '<svg viewBox="0 0 28 22" width="26" height="20" aria-hidden="true"><path d="M2 16.5L26 5.5M2 20.5L26 9.5" stroke="#d9c08e" stroke-width="1.6" stroke-linecap="round"/><g fill="#c4632f" stroke="#6b2a1c" stroke-width=".8"><rect x="6" y="11.2" width="5" height="4.4" rx="1.2" transform="rotate(-24 8.5 13.4)"/><rect x="12" y="8.5" width="5" height="4.4" rx="1.2" transform="rotate(-24 14.5 10.7)"/><rect x="18" y="5.8" width="5" height="4.4" rx="1.2" transform="rotate(-24 20.5 8)"/><rect x="6" y="15.2" width="5" height="4.4" rx="1.2" transform="rotate(-24 8.5 17.4)"/><rect x="12" y="12.5" width="5" height="4.4" rx="1.2" transform="rotate(-24 14.5 14.7)"/><rect x="18" y="9.8" width="5" height="4.4" rx="1.2" transform="rotate(-24 20.5 12)"/></g><path d="M7.4 12.6l1.6 2M13.4 9.9l1.6 2M19.4 7.2l1.6 2" stroke="#ffd7a6" stroke-width=".9" stroke-linecap="round"/></svg>',
  // 상자(2단계 항구): 납작한 송판 상자에 파란 참치 딱지
  crate:
    '<svg viewBox="0 0 28 20" width="27" height="19" aria-hidden="true"><path d="M2 8.5l3.5-5h17l3.5 5z" fill="#f0cf9f" stroke="#b98a58" stroke-width=".8"/><rect x="2" y="8.5" width="24" height="9" rx="1.6" fill="#e2bd8a" stroke="#b98a58" stroke-width=".9"/><path d="M2.4 12.8h23.2" stroke="#b98a58" stroke-width=".9"/><rect x="10" y="10" width="8" height="5.6" rx="1.4" fill="#2f6fa8"/><ellipse cx="13.6" cy="12.8" rx="2.4" ry="1.2" fill="#fff8ea"/><path d="M15.6 12.8l1.6-1.2v2.4z" fill="#fff8ea"/></svg>',
  // 참치 덮밥(내부 이름 jeon): 김이 오르는 남색 사발, 흰 밥 위에 구운 살 두 점
  jeon:
    '<svg viewBox="0 0 28 24" width="26" height="22" aria-hidden="true"><path d="M9.5 6.6c-1.8-1.7 1.8-3.3 0-5.4M14 5.8c-1.8-1.7 1.8-3.3 0-5.4M18.5 6.6c-1.8-1.7 1.8-3.3 0-5.4" stroke="#b9c8d8" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M2.4 12.6h23.2c0 5.8-5 9.6-11.6 9.6S2.4 18.4 2.4 12.6z" fill="#2c4f8a" stroke="#1b3157" stroke-width=".8"/><path d="M4.6 16h18.8" stroke="#f2eee6" stroke-width="1.2"/><path d="M3.4 12.6c1.4-3.6 5.6-5.2 10.6-5.2s9.2 1.6 10.6 5.2z" fill="#faf6ee" stroke="#e2dccf" stroke-width=".6"/><g transform="rotate(-24 10.4 10.2)"><rect x="6.8" y="8.4" width="7.2" height="3.8" rx="1.5" fill="#8f4320"/><rect x="8" y="9.4" width="4.8" height="1.8" rx=".8" fill="#e9857a"/></g><g transform="rotate(-24 17.6 10.2)"><rect x="14" y="8.4" width="7.2" height="3.8" rx="1.5" fill="#8f4320"/><rect x="15.2" y="9.4" width="4.8" height="1.8" rx=".8" fill="#e9857a"/></g></svg>',
};

// 일 진행 말풍선(그릴·솥·초밥 도마·포장대): 아이콘 + 20칸 막대. 값이 21가지뿐이라 아이콘마다 한 번씩 지어 두고 같은 글을 돌려준다
const WORK_BARS = {};
export function workBar(icon, frac) {
  const i = Math.ceil(Math.min(1, frac) * 20);
  const row = WORK_BARS[icon] || (WORK_BARS[icon] = []);
  return row[i] || (row[i] = `${ICON[icon]}<span class="pat work" style="--p:${(i / 20).toFixed(2)}"></span>`);
}

// 대화 상자(계획 화면)가 떠 있는 동안 아래 화면(ids)을 건드릴 수 없게 막거나(blocked) 푼다
export function setInert(ids, blocked) {
  for (const id of ids) {
    const n = document.getElementById(id);
    if (!n) continue;
    if (blocked) n.setAttribute('inert', '');
    else n.removeAttribute('inert');
  }
}

const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
// 알림·배너 상자 r { x0, x1, y0, y1 }가 말풍선 화면 상자 t [x0, y0, x1, y1]와 겹치나(둘 중 하나가 없으면 false)
const boxHits = (r, t) => !!r && !!t && r.x1 > t[0] && r.x0 < t[2] && r.y1 > t[1] && r.y0 < t[3];
// 오래 떠 있는 경고 말풍선(재료가 없어요, 더미가 꽉 찼어요 …)을 느낌표 하나로 접는 기준. 초는 게임 시간(stats.time)이라
// 메뉴에 멈춘 동안에는 흐르지 않는다. near/far는 플레이어와 말풍선 자리의 바닥 거리로, 둘 사이를 비워 경계에서 깜빡이지 않게 한다.
// grace: 조건이 잠깐 끊겨 말풍선이 사라졌다 같은 글로 돌아오면 이 초 안에서는 접힌 상태를 이어 간다
const FOLD = { after: 3.5, near: 2.4, far: 3.2, grace: 2 };
// 1~3단계 설비의 경고(구이 화로·초밥 바·대뱃살 바·가두리, 옛 판매대가 비었다는 말). 4단계 문을 연 판에서는 접힌 채 뜨고 가까이 가야 펼쳐진다(foldWarn: 옛 설비의 빨간 줄이 새 단계 화면 가장자리를 늘 채우지 않게)
const OLD_WARN = /^(grill|sushi-warn|omakase-warn|pen-\d)/;
const OLD_EMPTY = new Set(['스테이크가 떨어졌어요', '요리가 떨어졌어요', '초밥이 떨어졌어요', '대뱃살이 떨어졌어요']);
// 같은 가장자리에 붙잡은 말풍선(endFrame: edge-l·r은 세로로, edge-u·d는 가로로)을 화면 위 순서대로 STACK_GAP px씩 띄워 줄 세운다.
// 한 가장자리의 말풍선은 모두 그 끝에 붙어 있어서 다른 쪽 축으로는 늘 겹친다. 끝(아래·오른쪽)을 넘으면 거꾸로 밀어 넣는다
const STACK_GAP = 4;
const EDGES = ['edge-l', 'edge-r', 'edge-u', 'edge-d'];
function unstack(list, w, h) {
  for (const side of EDGES) {
    const g = list.filter((el) => el._edge === side);
    if (g.length < 2) continue;
    const vert = side === 'edge-l' || side === 'edge-r';
    // 말풍선 상자의 시작(위·왼쪽)과 길이. below는 기준점 아래 6px에서, 나머지는 기준점 위로 선다(endFrame과 같다)
    const start = (el) => (vert ? (el._cls.includes('below') ? el._y + 6 : el._y - el._h) : el._x - el._w / 2);
    const size = (el) => (vert ? el._h : el._w);
    const move = (el, d) => {
      if (vert) el._y += d;
      else el._x += d;
    };
    g.sort((a, b) => start(a) - start(b));
    let end = -Infinity;
    for (const el of g) {
      const s = start(el);
      if (s < end + STACK_GAP) move(el, end + STACK_GAP - s);
      end = start(el) + size(el);
    }
    let lim = vert ? h - 15 : w - 8;
    for (let i = g.length - 1; i >= 0; i--) {
      const el = g[i];
      const e = start(el) + size(el);
      if (e > lim) move(el, lim - e);
      lim = start(el) - STACK_GAP;
    }
  }
}
// 가장자리 말풍선 el의 상자가 HUD 상자(hud: [x0, y0, x1, y1])와 겹치면 그 상자 바로 밑으로 내린다. 내린 자리가 다음 상자(목표 띠 밑의
// 할 일 줄)와 또 겹칠 수 있어 위에서부터 차례로 본다. 화면 아래 끝(h)은 넘지 않는다
function belowHud(el, hud, h) {
  const below = el._cls.includes('below');
  const x0 = el._x - el._w / 2;
  const x1 = el._x + el._w / 2;
  for (const b of [...hud].sort((a, c) => a[1] - c[1])) {
    const y0 = below ? el._y + 6 : el._y - el._h;
    if (x1 > b[0] && x0 < b[2] && y0 + el._h > b[1] && y0 < b[3]) el._y = below ? b[3] + 1 - 6 : b[3] + 1 + el._h;
  }
  el._y = Math.min(el._y, below ? h - 14 - el._h : h - 15);
}
// 줄다리기가 알림을 가릴 때 남은 시간이 이 값(ms)보다 길면 줄 맨 앞에 다시 세운다.
const TOAST_REQUEUE = 700;
// 이벤트 배너가 떠 있는 시간(ms: 보통·짧은 배너), 줄에서 기다리다 뜬 배너가 적어도 떠 있는 시간, 사라지는 시간, 줄에서 기다릴 수 있는 배너 수
const BANNER_MS = 3200;
const BANNER_COMPACT_MS = 1800;
const BANNER_MIN_MS = 2000;
const BANNER_OUT = 320;
const BANNER_QUEUE = 4;
// 돈 글씨('12,345'): 매 프레임 toLocaleString('en-US')을 부르지 않고 형식기 하나를 돌려 쓴다
const MONEY_FMT = new Intl.NumberFormat('en-US');
export const formatMoney = (v) => MONEY_FMT.format(v);
// 폭이 430px 이하이면 백만 달러부터 줄여 쓴다(setMoney: 계획 칩이 넓어져도 돈의 끝자리를 가리지 않게)
const NARROW_Q = '(max-width: 430px)';
// #money.bump(style.css)와 같은 움직임. CSS 애니메이션의 ease-out은 구간마다 걸리니 키프레임마다 둔다.
// 번 돈이 클수록 크게 튄다: $100에 1.15배, $10,000에 1.22배(금액을 모르면 1.12배)
const bumpKeys = (gained) => {
  const peak = gained > 0 ? 1.08 + Math.min(0.14, 0.035 * Math.log10(gained)) : 1.12;
  return [{ transform: 'scale(1)', easing: 'ease-out' }, { transform: `scale(${peak.toFixed(3)})`, offset: 0.4, easing: 'ease-out' }, { transform: 'scale(1)' }];
};
// setStatus의 칸: 받는 이름 → 요소 id와, 켜고 끄는 꾸밈 클래스(그 꾸밈을 켜는 인자 이름)
const STATUS = [
  { key: 'rate', id: 'rate' },
  { key: 'order', id: 'chip-order', mod: 'almost', flag: 'orderAlmost' },
  { key: 'gourmet', id: 'chip-gourmet' },
  { key: 'tide', id: 'chip-tide', mod: 'warn', flag: 'tideWarn' },
  { key: 'giant', id: 'chip-giant', mod: 'warn', flag: 'giantWarn' },
  { key: 'tour', id: 'chip-tour', mod: 'warn', flag: 'tourWarn' },
  { key: 'ship', id: 'chip-ship', mod: 'warn', flag: 'shipWarn' },
  { key: 'royal', id: 'chip-royal', mod: 'warn', flag: 'royalWarn' },
  // 4단계 사건(land.js chips()의 첫 칸). 꾸밈은 src/css/stage4.css
  { key: 'ev4', id: 'chip-ev4', mod: 'warn', flag: 'ev4Warn' },
  // 대왕 고래(3단계부터, whale.js statusText). 꾸밈은 src/css/whale.css
  { key: 'whale', id: 'chip-whale', mod: 'warn', flag: 'whaleWarn' },
  // 자리 비움(game.awayChip) 딱지는 상태 묶음 끝에 붙인다(awayNode). idle.css가 꾸민다.
  { key: 'away', id: 'chip-away' },
];

// 자리 비움 딱지 요소: index.html에 없으면 상태 묶음 끝에 숨긴 채 붙인다
function awayNode(status) {
  let el = document.getElementById('chip-away');
  if (el || !status) return el;
  el = document.createElement('span');
  el.id = 'chip-away';
  el.className = 'chip away';
  el.hidden = true;
  status.appendChild(el);
  return el;
}

// 한 화면에 띄우는 경고 말풍선 수
const WARN_MAX = 3;

export class UI {
  constructor(game) {
    this.game = game;
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'),
      money: $('money'),
      moneyNum: $('money-num'),
      goal: $('goal'),
      goalText: $('goal-text'),
      goalStep: $('goal-step'),
      goalBar: $('goal-bar'),
      labels: $('labels'),
      joy: $('joy'),
      knob: $('joy-knob'),
      toast: $('toast'),
      ebanner: $('ebanner'),
      start: $('start'),
      menu: $('menu'),
      finale: $('finale'),
      status: $('status'),
      // 해금 수 칩(누르면 캠프 계획)과 그 안의 달리는 시계
      plan: $('btn-plan'),
      clock: $('run-clock'),
    };
    this.clockShown = null;
    // 상태 딱지마다 지금 DOM에 쓰여 있는 글과 꾸밈(바뀔 때만 쓰려고 들고 있다). HTML에서 모두 숨긴 채 시작한다
    awayNode(this.el.status);
    this.chips = STATUS.map((s) => ({ ...s, node: $(s.id), text: null, on: false }));
    this.statusH = 0;
    // 딱지 줄 수·글꼴 때문에 높이가 바뀌면 목표 띠·알림을 그만큼 내리고, 그려지기 전에 할 일 줄을 띠 밑으로 옮긴다.
    // ResizeObserver로 레이아웃이 끝난 뒤 받는다(쓰자마자 offsetHeight를 읽으면 그 자리에서 레이아웃이 돈다)
    if (this.el.status && typeof ResizeObserver === 'function') {
      this.statusRO = new ResizeObserver(() => {
        this.syncStatusH();
        if (this.placeTodo()) this.resetGoalB();
      });
      this.statusRO.observe(this.el.status);
      if (this.el.goal) this.statusRO.observe(this.el.goal);
    }
    this.bubbles = new Map();
    // 이번 프레임에 화면 가장자리에 붙잡은 말풍선(endFrame이 겹치지 않게 줄 세운다)
    this.edged = [];
    // 이번 프레임에 띄운 숫자들: 폭 재기와 자리 쓰기를 endFrame에 모은다
    this.floats = [];
    // HUD 조각들의 화면 상자(말풍선이 그 위로 겹치면 감춘다). 0.5초마다 다시 잰다
    this.hudNodes = [this.el.money, this.el.status, this.el.goal, document.querySelector('.hud-buttons')];
    this.hudBoxes = [];
    this.hudAt = 0;
    // 방금 사라진 경고 말풍선의 접힘 상태(열쇠 → { html, t, fold, gone })
    this.folded = new Map();
    this.used = new Set();
    // 할 일 줄(setTodos가 처음 띄울 때 짓는다): 지금 쓴 줄의 열쇠, 목표 띠 밑 자리(px), 자리 재기 프레임 셈
    this.el.todo = null;
    this.todoSig = '';
    this.todoTop = null;
    this.todoFrame = 0;
    this.shown = 0;
    // 폰(NARROW_Q)인가: 돈 글씨가 매 프레임 묻지 않게 폭이 바뀔 때만 다시 안다(setMoney)
    this.narrow = false;
    try {
      const mq = window.matchMedia ? window.matchMedia(NARROW_Q) : null;
      if (mq) {
        this.narrow = mq.matches;
        const on = () => {
          this.narrow = mq.matches;
        };
        if (mq.addEventListener) mq.addEventListener('change', on);
        else if (mq.addListener) mq.addListener(on);
      }
    } catch {
      /* 모르면 넓은 화면으로 친다 */
    }
    this.goalShown = '';
    this.goalChip = '';
    this.goalStage = null;
    this.goalBarV = -1;
    // 알림 시계: 0 없음, 1 떠 있음, 2 사라지는 중. 남은 시간(ms)은 그린 프레임마다 줄인다(endFrame)
    this.toastPhase = 0;
    this.toastLeft = 0;
    this.toastClock = 0;
    // 숨은 탭에서는 프레임이 안 돈다: 돌아온 첫 프레임이 그 공백을 한꺼번에 세지 않게 시계를 다시 맞춘다
    document.addEventListener('visibilitychange', () => {
      this.toastClock = 0;
    });
    this.toastNow = null;
    // 떠 있는 알림 { title, sub, cls, once }(줄다리기가 시작되면 다시 줄 세운다)
    this.toastCur = null;
    this.toastQueue = [];
    // 이벤트 배너: [title, sub, theme] 줄. 떠 있는 배너는 bannerCur, 남은 시간 bannerLeft(ms), 단계 bannerPhase(0 없음·1 떠 있음·2 사라지는 중)
    this.bannerQueue = [];
    this.bannerCur = null;
    this.bannerPhase = 0;
    this.bannerLeft = 0;
    this.bannerClock = 0;
    this.toastBox = null;
    this.toastSee = false;
  }

  // 대왕 고래 줄다리기 동안 플레이어가 다리 위에 있으면 true(whale.js hold: 줄다리기가 살아 있는 프레임에만 서고, 다리를 떠나면 바로 풀린다).
  // 알림과 급하지 않은 배너는 줄에서 기다렸다가 끝나면 뜬다('당겨요!·놓아요!' 말풍선을 덮지 않게). 떠 있던 것은 줄 맨 앞에 다시 세우고,
  // 급한 배너는 말풍선을 덮으면 옅게(coverToast). 붙잡는 동안은 알림을 버리지 않는다. 4단계 모듈이 alertHold === true를 세워도 같다
  get alertHold() {
    const W = this.game.whale;
    if (W && W.hold === true) return true;
    const M = this.game.modArr;
    if (M) for (const m of M) if (m.alertHold === true) return true;
    return false;
  }

  // out에 결과를 채운다. endFrame에서는 말풍선마다 같은 객체를 돌려 쓴다.
  project(pos, out = { x: 0, y: 0, ok: false }) {
    _v.copy(pos).project(this.game.camera);
    const w = this.game.width;
    const h = this.game.height;
    out.x = (_v.x * 0.5 + 0.5) * w;
    out.y = (-_v.y * 0.5 + 0.5) * h;
    out.ok = _v.z < 1 && _v.z > -1;
    return out;
  }

  setMoney(value, dt) {
    const diff = value - this.shown;
    if (Math.abs(diff) < 1) this.shown = value;
    else this.shown += diff * Math.min(1, dt * 12) + Math.sign(diff) * Math.min(Math.abs(diff), dt * 40);
    // 1억 달러부터, 폭이 좁으면 백만 달러부터 줄여 쓴다(계획 칩이 돈의 끝자리를 덮지 않게)
    const r = Math.round(this.shown);
    const txt = r >= 1e8 || (this.narrow && r >= 1e6) ? moneyNum(r, true) : MONEY_FMT.format(r);
    if (txt !== this.el.moneyNum.textContent) this.el.moneyNum.textContent = txt;
  }

  // 챙긴 돈이 돈 알약으로 날아간다: from(월드 자리)에서 지폐 몇 장이 곡선을 그리며 들어가고, 닿을 때마다 알약이 튄다.
  // 돈 자체는 이미 더해져 있다(그림만). 노드 스물넷을 돌려 쓴다
  flyMoney(from, gained) {
    if (this.headless || this.game.reduceMotion || this.hush() || typeof this.el.money.animate !== 'function') return;
    const p = this.project(from);
    if (!p.ok) return;
    if (!this.bills) {
      this.bills = Array.from({ length: 24 }, () => {
        const el = document.createElement('i');
        el.className = 'fly-bill';
        this.el.labels.appendChild(el);
        return el;
      });
      this.billI = 0;
    }
    const r = this.el.money.getBoundingClientRect();
    const tx = r.left + 22;
    const ty = r.top + r.height / 2;
    const n = Math.min(9, 2 + Math.floor(Math.log10(Math.max(10, gained)) * 1.4));
    for (let i = 0; i < n; i++) {
      const el = this.bills[(this.billI = (this.billI + 1) % this.bills.length)];
      const a = (i / n) * 6.283;
      const sx = p.x + Math.cos(a) * 26;
      const sy = p.y + Math.sin(a) * 16;
      const mx = (sx + tx) / 2 + 60 + i * 6;
      const my = Math.min(sy, ty) + 40 + Math.abs(sy - ty) * 0.25;
      const anim = el.animate(
        [
          { transform: `translate(${p.x}px,${p.y}px) scale(.3) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${sx}px,${sy}px) scale(1.1) rotate(${-20 + i * 9}deg)`, opacity: 1, offset: 0.22 },
          { transform: `translate(${mx}px,${my}px) scale(1) rotate(${40 - i * 11}deg)`, opacity: 1, offset: 0.62 },
          { transform: `translate(${tx}px,${ty}px) scale(.55) rotate(0deg)`, opacity: 0.9 },
        ],
        { duration: 520, delay: i * 38, easing: 'cubic-bezier(.45,.05,.6,1)', fill: 'backwards' },
      );
      if (i === 0 || i === n - 1) anim.onfinish = () => this.bumpMoney(gained, true);
    }
  }

  // gained: 이번에 번 돈(클수록 크게 튄다). force: 돈다발을 다 주운 마무리처럼 꼭 보여야 하는 튀김
  bumpMoney(gained = 0, force = false) {
    if (this.headless) return;
    const m = this.el.money;
    // 돈을 주울 때마다 불린다: 클래스를 뗐다 붙이며 offsetWidth로 레이아웃을 강제하지 않고 Web Animations로 다시 튼다
    if (typeof m.animate === 'function') {
      if (this.game.reduceMotion) return;
      // 돈다발을 줍는 동안에는 0.03초마다 불린다: 그때마다 처음부터 다시 틀면 1.05배 언저리에서 떨기만 한다.
      // 튀기 시작한 지 0.15초가 안 됐으면 그 튀김을 끝까지 둔다
      const now = performance.now();
      if (!force && this.bumpAnim && now - this.bumpAt < 150) return;
      this.bumpAt = now;
      if (this.bumpAnim) this.bumpAnim.cancel();
      this.bumpAnim = m.animate(bumpKeys(gained), { duration: force ? 340 : 280 });
      return;
    }
    m.classList.remove('bump');
    void m.offsetWidth;
    m.classList.add('bump');
  }

  // stage가 바뀔 때만 등장 애니메이션(투명에서 시작)을 다시 튼다. 분할 납부 중 금액이 매 프레임 바뀌어도 띠가 깜빡이지 않게
  // teach: 처음 배우는 순간의 안내(튜토리얼, 새 설비의 첫 안내). 그때만 크고 밝게 띄운다
  setGoal(text, step, total, stage = text, teach = false) {
    const el = this.el;
    let refit = false;
    if (teach !== this.goalTeach) {
      this.goalTeach = teach;
      el.goal.classList.toggle('teach', teach);
      refit = true;
    }
    const chip = total ? `${step}/${total}` : '';
    if (text !== this.goalShown) {
      el.goalText.textContent = text;
      this.goalShown = text;
      refit = true;
    }
    if (chip !== this.goalChip) {
      el.goalStep.textContent = chip;
      this.goalChip = chip;
      // 칩이 곧 계획 버튼이다: 튜토리얼 동안(칩이 비어 있으면) 숨긴다
      if (el.plan) {
        el.plan.hidden = !chip;
        el.plan.setAttribute('aria-label', chip ? `캠프 계획 열기 · 해금 ${chip}` : '캠프 계획 열기');
      }
    }
    if (el.goal.hidden !== !text) el.goal.hidden = !text;
    if (refit) this.fitGoal();
    if (stage === this.goalStage) return;
    this.goalStage = stage;
    if (!text || this.headless) return;
    el.goal.classList.remove('flip');
    void el.goal.offsetWidth;
    el.goal.classList.add('flip');
  }

  // 큰 글씨 첫 안내(teach)가 띠 폭을 넘으면 한 단계 작게 쓴다(.goal.teach.fit). 그래도 넘치면 두 줄로 접는다(.goal.teach.wrap).
  // 큰 글씨 안내의 글이나 꼴이 바뀔 때(setGoal)와 글꼴이 늦게 왔을 때(remeasure)만 폭을 잰다.
  fitGoal() {
    if (this.headless) return;
    const g = this.el.goal;
    const want = !!this.goalTeach && !!this.goalShown;
    if (!want && !this.goalFit) return;
    const t = this.el.goalText;
    if (this.goalFit) {
      this.goalFit = false;
      g.classList.remove('fit', 'wrap');
      if (this.goalBroke) {
        this.goalBroke = false;
        t.textContent = this.goalShown || '';
      }
    }
    if (!want) return;
    const over = () => t.scrollWidth > t.clientWidth + 0.5;
    if (over()) {
      this.goalFit = true;
      g.classList.add('fit');
      if (over()) {
        g.classList.add('wrap');
        // 두 줄은 ' · '에서 나눈다(낱말 사이 빈칸은 붙여 둔다: '…구워 / 팔아요'처럼 문장 가운데서 접히지 않게). 한 토막이 한 줄을 넘으면 그냥 접는다
        const s = this.goalShown;
        const i = s.indexOf(' · ');
        if (i > 0) {
          t.textContent = `${s.slice(0, i).replace(/ /g, '\u00a0')}\u00a0· ${s.slice(i + 3).replace(/ /g, '\u00a0')}`;
          this.goalBroke = true;
          if (over()) {
            this.goalBroke = false;
            t.textContent = s;
          }
        }
      }
    }
  }

  // 할 일 줄: 목표 띠 아래 최대 3줄 [{ icon, text, ratio, state }](game.readTodos가 다듬은 것), null이면 숨김.
  // 줄의 열쇠가 바뀔 때만 다시 쓴다. 줄은 처음 뜰 때 짓는다(1~3단계에는 DOM도 없다)
  setTodos(rows) {
    if (this.headless) return;
    const sig = rows ? rows.map((r) => `${r.state}|${r.text}|${r.icon.length}|${r.ratio === null ? '' : Math.round(r.ratio * 20)}`).join('/') : '';
    if (sig === this.todoSig) return;
    this.todoSig = sig;
    let ol = this.el.todo;
    if (!rows) {
      if (ol) ol.hidden = true;
      this.resetGoalB();
      return;
    }
    if (!ol) {
      ol = this.el.todo = document.createElement('ol');
      ol.id = 'todo';
      ol.className = 'todo';
      ol.setAttribute('aria-label', '지금 할 일');
      this.el.goal.insertAdjacentElement('afterend', ol);
      this.hudNodes.push(ol);
    }
    const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    ol.innerHTML = rows
      .map((r) => {
        const gauge = r.ratio === null ? '' : `<i class="todo-gauge" style="--p:${(Math.round(r.ratio * 20) / 20).toFixed(2)}"></i>`;
        return `<li class="todo-row ${r.state}">${r.icon ? `<span class="todo-ico">${r.icon}</span>` : ''}<span class="todo-t">${esc(r.text)}</span>${gauge}</li>`;
      })
      .join('');
    ol.hidden = false;
    this.placeTodo();
    this.resetGoalB();
  }

  // 할 일 줄을 목표 띠 바로 밑에 둔다(띠의 자리·높이는 화면·딱지 줄 수마다 다르다). 바뀌었으면 true
  // 띠는 딱지 줄 수가 바뀌면 0.25초 미끄러진다(style.css .goal transition): 미끄러지는 중이면 지금 자리 대신 닿을 자리를 쓰고,
  // 할 일 줄도 같은 전환으로 같이 미끄러져(stage4.css .todo) 두 줄이 겹치지 않는다
  placeTodo() {
    const ol = this.el.todo;
    const goal = this.el.goal;
    if (!ol || ol.hidden || !goal || goal.hidden) return false;
    let gt = goal.offsetTop;
    const run = goal.getAnimations ? goal.getAnimations().find((a) => a.transitionProperty === 'top') : null;
    if (run && run.effect && run.effect.getKeyframes) {
      const k = run.effect.getKeyframes();
      const end = k.length ? parseFloat(k[k.length - 1].top) : NaN;
      if (Number.isFinite(end)) gt = end;
    }
    const top = Math.round(gt) + goal.offsetHeight + 4;
    if (top === this.todoTop) return false;
    this.todoTop = top;
    ol.style.setProperty('--todo-t', `${top}px`);
    return true;
  }

  // 알림·배너의 기준 자리(goalBottom)가 바뀌었다: 다시 재게 한다
  resetGoalB() {
    // HUD 상자도 다음 프레임에 다시 잰다(새로 뜬 할 일 줄·딱지 밑에 말풍선이 0.5초까지 남지 않게)
    this.hudAt = 0;
    this.toastGoalB = undefined;
    this.bannerGoalB = undefined;
    if (this.toastPhase === 1) this.placeToast();
    if (this.bannerPhase === 1 && this.placeBanner()) this.measureBanner();
  }

  // ratio 0..1이면 목표 띠 아래 얇은 막대, null이면 숨김. 매 프레임 불리므로 바뀔 때만 쓴다
  setGoalProgress(ratio) {
    const bar = this.el.goalBar;
    if (this.headless || !bar) return;
    const v = typeof ratio === 'number' && Number.isFinite(ratio) ? Math.round(Math.min(1, Math.max(0, ratio)) * 100) : -1;
    if (v === this.goalBarV) return;
    this.goalBarV = v;
    if (v < 0) {
      bar.hidden = true;
      return;
    }
    bar.style.setProperty('--p', String(v / 100));
    bar.hidden = false;
  }

  // 해금 칩 옆의 달리는 시계(12:34). sec가 null이면 비운다. 매 프레임 불리므로 초가 바뀔 때만 쓴다
  setClock(sec) {
    const el = this.el.clock;
    if (!el) return;
    const txt = typeof sec === 'number' && Number.isFinite(sec) ? formatClock(sec) : '';
    if (txt === this.clockShown) return;
    this.clockShown = txt;
    el.textContent = txt;
  }

  // 돈 아래 상태 딱지(분당 매출, 주문, 미식가, 금빛 물결). 글은 그대로 보일 문구이고 null이면 그 딱지를 숨긴다.
  // orderAlmost/tideWarn은 주문 딱지의 almost(깜빡임), 물때 딱지의 warn(곧 온다) 꾸밈을 켠다.
  // lead: 큰 사건이 와 있으면 그 사건 딱지의 칸 이름(royal·ev4·whale). 그 딱지와 묶음에 lead를 달면 폰에서는 그 딱지와
  // 분당 매출만 보인다(style.css .status.lead: 큰 사건 동안 화면 위가 딱지로 덮이지 않게)
  // Game.update가 0.25초마다 부르니 글이나 꾸밈이 바뀐 칸만 DOM에 쓴다. 받는 칸 이름은 STATUS 표(없는 칸은 숨김·꾸밈 끔)
  setStatus(args = {}) {
    if (this.headless || !this.el.status) return;
    let shown = 0;
    let changed = false;
    const lead = args.lead || null;
    // late: 4단계 문을 산 판(style.css .status.late: 폰에서 딱지 두 줄까지, 돈·사건 딱지가 앞)
    const late = !!args.late;
    if (late !== !!this.statusLate) {
      this.statusLate = late;
      this.el.status.classList.toggle('late', late);
      changed = true;
    }
    if (lead !== (this.statusLead || null)) {
      this.statusLead = lead;
      for (const c of this.chips) if (c.node && c.key !== 'rate') c.node.classList.toggle('lead', c.key === lead);
      this.el.status.classList.toggle('lead', !!lead);
      changed = true;
    }
    for (const c of this.chips) {
      if (!c.node) continue;
      const v = args[c.key];
      const text = v === null || v === undefined || v === '' ? null : String(v);
      if (text !== c.text) {
        if (text !== null) c.node.textContent = text;
        if ((text === null) !== (c.text === null)) c.node.hidden = text === null;
        c.text = text;
        changed = true;
      }
      if (c.mod) {
        const on = !!args[c.flag];
        if (on !== c.on) {
          c.node.classList.toggle(c.mod, on);
          c.on = on;
        }
      }
      if (text !== null) shown++;
    }
    const st = this.el.status;
    if (st.hidden !== !shown) {
      st.hidden = !shown;
      changed = true;
    }
    // ResizeObserver가 없는 브라우저만 여기서 바로 잰다(글이 바뀐 때만)
    if (changed && !this.statusRO) this.syncStatusH();
  }

  // 딱지 묶음 높이(+간격)를 --status-h로 넘긴다. style.css가 세로 화면의 목표 띠와 알림을 그만큼 내린다
  syncStatusH() {
    const st = this.el.status;
    const h = st && !st.hidden ? st.offsetHeight : 0;
    const v = h > 0 ? Math.ceil(h) + 4 : 0;
    if (v === this.statusH) return;
    this.statusH = v;
    document.documentElement.style.setProperty('--status-h', `${v}px`);
  }

  hush() {
    const p = this.game.pilot;
    return !!(p && p.quiet);
  }

  bubble(key, pos, html, cls = '') {
    if (this.headless) return;
    // 배·놀이기구를 모는 동안 캠프의 말풍선은 쉰다(제 말풍선은 열쇠가 'sail'로 시작한다)
    if (this.hush() && !key.startsWith('sail')) return;
    let el = this.bubbles.get(key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'bubble';
      this.el.labels.appendChild(el);
      this.bubbles.set(key, el);
      el._html = '';
      el._cls = '';
      el._w = -1;
      el._h = 0;
      el._pos = new THREE.Vector3();
    }
    if (el._html !== html) {
      el.innerHTML = html;
      el._html = html;
      el._w = -1;
    }
    if (el._cls !== cls) {
      el.className = `bubble ${cls}`;
      el._cls = cls;
      el._w = -1;
      el._fold = false;
      el._foldHtml = null;
      // 화면 밖이어도 가장자리 안에 붙잡을 말풍선(endFrame): 경고(warn)와 지금 받는 주문(now). 클래스를 새로 썼으니 가장자리 표시도 처음부터
      el._keep = / (warn|now|goal-edge) /.test(` ${cls} `);
      el._edge = '';
    }
    // 여기서는 월드 위치만 적어 둔다(부르는 쪽이 임시 벡터를 돌려 쓰니 복사). 화면 좌표는 카메라가 이번 프레임
    // 자리로 옮겨 간 뒤 endFrame()에서 계산한다: update() 도중에 바로 투영하면 걸을 때 한 프레임씩 뒤처진다
    el._pos.copy(pos);
    if (` ${cls} `.includes(' warn ')) this.foldWarn(key, el);
    this.used.add(key);
  }

  // 경고 말풍선은 처음에는 글 그대로 뜨고, 플레이어가 멀리 있는 채로 FOLD.after초가 지나면 느낌표로 접힌다.
  // 글이 바뀌면(상태가 바뀌면) 새로 뜬 것처럼 다시 펼치고, 플레이어가 다가오면 펼친 채 시계를 처음으로 돌린다
  foldWarn(key, el) {
    const g = this.game;
    const now = g.stats ? g.stats.time : 0;
    const old = this.oldWarn(key, el._html);
    let fold = el._fold;
    if (el._foldHtml !== el._html || !(now >= el._foldT)) {
      const m = el._foldHtml === undefined || el._foldHtml === null ? this.folded.get(key) : null;
      const keep = !!m && m.html === el._html && now >= m.gone && now - m.gone <= FOLD.grace && now >= m.t;
      el._foldHtml = el._html;
      el._foldT = keep ? m.t : now;
      fold = keep ? m.fold : old;
    } else if (old && !el._old) fold = true;
    el._old = old;
    const p = g.player;
    const d = p ? Math.hypot(el._pos.x - p.x, el._pos.z - p.z) : Infinity;
    if (d < FOLD.near) {
      fold = false;
      el._foldT = now;
    } else if (!fold && d > FOLD.far && now - el._foldT >= FOLD.after) fold = true;
    if (fold !== el._fold) {
      el._fold = fold;
      el.classList.toggle('mini', fold);
      el._w = -1;
    }
  }

  // 4단계 문을 연 판에서 1~3단계 설비의 경고인가(OLD_WARN): 접힌 채 시작한다. 1~3단계 판은 늘 false라 그대로다
  oldWarn(key, html) {
    return this.game.isLate() && (OLD_WARN.test(key) || (key.startsWith('empty-') && OLD_EMPTY.has(html)));
  }

  // Game.render()가 그린 직후(카메라 확정 뒤) 부른다. 헤드리스 simulate()는 스텝마다 부르니 가볍게
  endFrame() {
    const now = this.game.stats ? this.game.stats.time : 0;
    for (const [k, m] of this.folded) if (!(now >= m.gone && now - m.gone <= FOLD.grace)) this.folded.delete(k);
    // 이번 프레임에 안 쓴 말풍선은 치운다(경고는 접힘 상태를 잠깐 기억해 둔다)
    for (const [k, el] of this.bubbles) {
      if (!this.used.has(k)) {
        if (el._foldHtml) this.folded.set(k, { html: el._foldHtml, t: el._foldT, fold: el._fold, gone: now });
        el.remove();
        this.bubbles.delete(k);
      }
    }
    this.used.clear();
    // 할 일 줄은 목표 띠를 따라간다(딱지 줄 수가 바뀌어 띠가 오르내릴 때). 여덟 프레임에 한 번만 잰다
    if (this.el.todo && !this.el.todo.hidden && ++this.todoFrame % 8 === 0 && this.placeTodo()) this.resetGoalB();
    this.tickBanner();
    this.tickToast();
    this.coverToast();
    // 폭은 내용이 바뀐 것만 잰다. 읽기를 모아 위치 쓰기보다 먼저 해서 레이아웃이 한 번만 돌게
    for (const el of this.bubbles.values()) {
      if (el._w < 0) {
        el._w = el.offsetWidth;
        el._h = el.offsetHeight;
      }
    }
    // 떠오르는 숫자의 폭과 HUD 상자(hudRects)를 모아 잰 뒤 숫자 자리를 쓴다. 위치를 먼저 쓰면 상자를 잴 때 레이아웃이 한 번 더 돈다.
    if (this.floats.length) for (const f of this.floats) f.half = f.el.offsetWidth * 0.58 + 8;
    const hud = this.bubbles.size ? this.hudRects() : this.hudBoxes;
    if (this.floats.length) {
      for (const f of this.floats) f.el.style.left = `${Math.max(f.half, Math.min(this.game.width - f.half, f.x)).toFixed(1)}px`;
      this.floats.length = 0;
    }
    const w = this.game.width;
    const h = this.game.height;
    const edged = this.edged;
    edged.length = 0;
    const late = !!this.statusLate;
    const p = this._proj || (this._proj = { x: 0, y: 0, ok: false });
    for (const el of this.bubbles.values()) {
      this.project(el._pos, p);
      // 화면 가장자리에서 글이 잘리지 않게 중심을 안쪽으로 당긴다(기준점이 화면을 벗어나면 같이 밀려 나간다).
      // 경고(warn)와 지금 받는 주문(now)은 화면 밖에서도 가장자리에 붙이고 꼬리를 그쪽으로 돌린다(edge-l·r·u·d).
      const keep = el._keep;
      const lo = 8 + el._w / 2;
      const hi = w - lo;
      let x = p.x;
      let edge = '';
      // 4단계 문을 산 판(statusLate)에서는 가장자리 말풍선의 글도 잘리지 않게 화면 안에 붙인다.
      // 기준점이 말풍선 반 폭(높이)보다 멀리 나가면 감춘다. 멀리 있는 일꾼의 말이 가장자리에 쌓이지 않게 한다.
      let far = false;
      if (keep) {
        if (x < lo) edge = 'edge-l';
        else if (x > hi) edge = 'edge-r';
        x = Math.max(lo, Math.min(hi, x));
      } else if (late) {
        far = x < -el._w / 2 || x > w + el._w / 2;
        x = Math.max(lo, Math.min(hi, x));
      } else if (x < 0) x += lo;
      else if (x > w) x += hi - w;
      else x = Math.max(lo, Math.min(hi, x));
      // 세로도 같은 규칙: below는 기준점 아래에 붙고, 나머지는 기준점 위에 서서 꼬리를 단다
      const below = el._cls.includes('below');
      const top = below ? 2 : 8 + el._h;
      const bottom = below ? h - 14 - el._h : h - 15;
      let y = p.y;
      if (keep) {
        if (!edge && y < top) edge = 'edge-u';
        else if (!edge && y > bottom) edge = 'edge-d';
        y = Math.max(top, Math.min(bottom, y));
      } else if (late) {
        far = far || y < -el._h || y > h + el._h;
        y = Math.max(top, Math.min(bottom, y));
      } else if (y < 0) y += top;
      else if (y > h) y += bottom - h;
      else y = Math.max(top, Math.min(bottom, y));
      if (edge !== el._edge) {
        if (el._edge) el.classList.remove(el._edge);
        if (edge) el.classList.add(edge);
        el._edge = edge;
      }
      el._x = x;
      el._y = y;
      // 4단계: 접힌 1~3단계 설비 경고가 화면 밖이면 가장자리 느낌표도 감춘다(새 단계 일을 가리지 않게)
      const hideOld = late && !!edge && el._old && el._fold;
      el._ok = p.ok && !far && !hideOld;
      if (edge && p.ok && !hideOld) edged.push(el);
    }
    // 경고는 같은 글이면 플레이어에게 가까운 것 하나만, 모두 합쳐 셋까지만 띄운다(판이 커지면 화면이 경고로 덮인다)
    this.thinWarns(edged);
    // 4단계: 가장자리 말풍선이 HUD(돈·딱지·목표 띠·할 일 줄·버튼)에 걸리면 그 밑으로 내린다. 1~3단계는 걸린 동안 숨긴다(아래 over)
    if (late) for (const el of edged) belowHud(el, hud, h);
    // 같은 가장자리에 붙인 말풍선은 뒤 글이 비치지 않게 그 가장자리를 따라 줄 세운다.
    if (edged.length > 1) unstack(edged, w, h);
    // 줄 세운 뒤에도 가장자리 말풍선은 잰 폭대로 화면 안에 둔다(오른쪽 끝에서 글이 잘리지 않게)
    if (late) for (const el of edged) el._x = Math.max(8 + el._w / 2, Math.min(w - 8 - el._w / 2, el._x));
    for (const el of this.bubbles.values()) {
      const x = el._x;
      const y = el._y;
      const below = el._cls.includes('below');
      const anchor = below ? 'translate(-50%, 6px)' : 'translate(-50%, -100%)';
      // 자리와 보임은 바뀐 때만 쓴다. 말풍선이 제자리에 있을 때 프레임마다 같은 스타일을 쓰지 않게 한다.
      const tf = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${anchor}`;
      if (el._tf !== tf) {
        el._tf = tf;
        el.style.transform = tf;
      }
      // 화면 위 끝에 걸린 말풍선(멀리 북쪽의 주문 썰매, 판매대 손님)이 돈·딱지·안내 줄·버튼을 덮지 않게 한다:
      // HUD 조각과 겹치는 동안에는 감춘다(그 정보는 HUD의 딱지가 이미 말하고 있다)
      const x0 = x - el._w / 2;
      const x1 = x + el._w / 2;
      const y0 = below ? y + 6 : y - el._h;
      const y1 = below ? y + 6 + el._h : y;
      // 화면 상자(알림·배너가 줄다리기 말풍선을 덮는지 coverToast가 본다)
      const bx = el._box || (el._box = [0, 0, 0, 0]);
      bx[0] = x0;
      bx[1] = y0;
      bx[2] = x1;
      bx[3] = y1;
      let over = false;
      for (const b of hud) {
        if (x1 > b[0] && x0 < b[2] && y1 > b[1] && y0 < b[3]) {
          over = true;
          break;
        }
      }
      const vis = el._ok && !over ? 'visible' : 'hidden';
      if (el._vis !== vis) {
        el._vis = vis;
        el.style.visibility = vis;
      }
    }
  }

  // HUD 조각들의 화면 상자 [x0, y0, x1, y1]. 숨은 조각은 뺀다
  hudRects() {
    const now = performance.now();
    if (this.hudAt && now - this.hudAt < 500) return this.hudBoxes;
    this.hudAt = now;
    const out = [];
    for (const n of this.hudNodes) {
      if (!n || n.hidden) continue;
      const b = n.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) out.push([b.left - 3, b.top - 3, b.right + 3, b.bottom + 3]);
    }
    this.hudBoxes = out;
    return out;
  }

  thinWarns(edged) {
    const warns = this.warns || (this.warns = []);
    warns.length = 0;
    const p = this.game.player;
    for (const el of this.bubbles.values()) {
      if (!el._ok || !/(^| )warn( |$)/.test(el._cls)) continue;
      el._near = Math.hypot(el._pos.x - p.x, el._pos.z - p.z);
      warns.push(el);
    }
    if (warns.length < 2) return;
    warns.sort((a, b) => a._near - b._near);
    const seen = new Set();
    let n = 0;
    for (const el of warns) {
      const key = el._foldHtml || el._html;
      if (seen.has(key) || n >= WARN_MAX) {
        el._ok = false;
        const i = edged.indexOf(el);
        if (i >= 0) edged.splice(i, 1);
        continue;
      }
      seen.add(key);
      n++;
    }
  }

  // force: floatMute 둘레여도 띄운다(줄다리기 자신의 글)
  floatText(pos, html, cls = '', force = false) {
    if (this.headless || (!force && this.hush())) return;
    // floatMute { x, z, r }: 대왕 고래 줄다리기 동안 플레이어 둘레의 판매 숫자가 '놓아요!' 말풍선을 가리지 않게(whale.js가 켜고 끈다)
    const fm = this.floatMute;
    if (fm && !force) {
      const dx = pos.x - fm.x;
      const dz = pos.z - fm.z;
      if (dx * dx + dz * dz < fm.r * fm.r) return;
    }
    const p = this.project(pos);
    if (!p.ok) return;
    const el = document.createElement('div');
    el.className = `float ${cls}`;
    el.innerHTML = html;
    el.style.left = '0px';
    el.style.top = `${p.y}px`;
    this.el.labels.appendChild(el);
    // 화면 끝에서 잘리지 않게 안쪽으로 당긴다(떠오르며 1.15배까지 커지니 여유를 둔다). 폭 재기와 자리 쓰기는 endFrame이 모아 한다
    // (돈다발을 주울 때 지폐마다 레이아웃을 돌리지 않게)
    this.floats.push({ el, x: p.x, half: 0 });
    // 산 순간의 '무엇이 좋아졌나' 글(up: showoff.js)은 조금 더 오래 떠 있다(style.css .float.up)
    setTimeout(() => el.remove(), cls.includes('up') ? 2300 : 1300);
  }

  // 웹폰트가 늦게 도착하면 말풍선 폭을 다시 잰다(큰 글씨 안내가 띠에 들어가는지도)
  remeasure() {
    for (const el of this.bubbles.values()) el._w = -1;
    this.fitGoal();
  }

  // 보이는 토스트를 덮어쓰지 않고 줄 세운다(방금 산 설비 설명이 '황금 참치!'에 묻히지 않게).
  // once: 한 번만 띄우는 안내의 이름(firsts). 실제로 화면에 뜬 순간에 적어, 버려지거나 줄에서 기다리면 다음 기회에 다시 띄운다(헤드리스는 띄운 것으로 친다).
  // 줄은 셋까지지만 줄다리기 동안(alertHold)은 넘쳐도 남겼다가 끝나면 띄운다. 황금 알림(gold)과 같은 제목은 거른다. 띄웠거나 줄을 세웠으면 true
  toast(title, sub = '', cls = '', once = null) {
    if (this.headless) {
      if (once) this.game.firsts.add(once);
      return true;
    }
    const hold = this.alertHold;
    if (this.toastNow !== null || hold) {
      const q = this.toastQueue;
      if (` ${cls} `.includes(' gold ') || (q.length >= 3 && !hold) || title === this.toastNow || q.some((x) => x[0] === title)) return false;
      q.push([title, sub, cls, once]);
      return true;
    }
    this.showToast(title, sub, cls, once);
    return true;
  }

  // 이벤트 배너(game.announce가 부른다): 화면 위 가운데에 크게 3초 남짓, 토스트와 따로 돈다. 떠 있으면 줄을 세운다(같은 제목은 한 번).
  // 줄은 BANNER_QUEUE개까지(trimBanners). theme: style.css의 .ebanner.t-… 꾸밈. 띄웠거나 줄에 남았으면 true
  // opts: urgent(줄을 서지 않고 지금: 시간이 적힌 예고), compact(제목만 짧게 1.8초: 자주 오는 사건의 두 번째부터), hold(떠 있는 ms),
  // icon(왼쪽 동그라미에 넣을 HTML)
  banner(title, sub = '', theme = '', opts = {}) {
    if (this.headless || !this.el.ebanner) return true;
    const cur = this.bannerCur;
    if ((cur && cur.title === title) || this.bannerQueue.some((x) => x[0] === title)) return false;
    // 대왕 고래 줄다리기 동안(alertHold)은 떠 있는 배너가 없어도 줄을 세운다(끝나면 뜬다: tickBanner)
    if ((cur || this.alertHold) && !opts.urgent) {
      const entry = [title, sub, theme, { ...opts, queued: true }];
      this.bannerQueue.push(entry);
      this.trimBanners();
      return this.bannerQueue.includes(entry);
    }
    // 급한 배너가 떠 있던 배너를 밀어내면, 다 읽기 전이었으면 줄 맨 앞에 다시 세운다(넘치면 위 규칙대로 덜 급한 것부터 버린다)
    if (cur && this.bannerPhase === 1 && this.bannerLeft > 900) {
      this.bannerQueue.unshift([cur.title, cur.sub, cur.theme, { ...cur.opts, queued: true }]);
      this.trimBanners();
    }
    this.showBanner(title, sub, theme, opts);
    return true;
  }

  // 배너 줄이 BANNER_QUEUE개를 넘으면 덜 급한 것부터 버린다: 짧은 배너(compact: 자주 오는 사건의 되풀이) 가운데 가장 오래된 것,
  // 없으면 급하지 않은 배너 가운데 가장 오래된 것. 급한 배너(urgent: 시간이 적힌 예고)는 버리지 않는다(급한 것만 남으면 상한을 넘겨 둔다)
  trimBanners() {
    const q = this.bannerQueue;
    while (q.length > BANNER_QUEUE) {
      let i = q.findIndex((x) => x[3].compact && !x[3].urgent);
      if (i < 0) i = q.findIndex((x) => !x[3].urgent);
      if (i < 0) break;
      q.splice(i, 1);
    }
  }

  // 배너를 띄운다(줄에서 기다리던 것도). 알림 소리와 짧은 진동은 여기서, 실제로 뜰 때 한 번(game.announce는 줄만 세운다: 화면에 없는 배너가
  // 울리면 무엇이 왔는지 모른다). 다 읽기 전에 밀려나 다시 뜨는 배너(rang)는 다시 울리지 않는다
  showBanner(title, sub, theme, opts = {}) {
    const el = this.el.ebanner;
    this.bannerCur = { title, sub, theme, opts: { ...opts, rang: true } };
    if (!opts.rang && !this.headless) {
      this.game.audio.alert(theme === 'goldwhale' || theme === 'tide' ? 1 : 0);
      this.game.buzz([25, 40, 25]);
    }
    const compact = !!opts.compact;
    el.querySelector('b').textContent = title;
    const s = el.querySelector('span');
    s.textContent = compact ? '' : sub;
    s.hidden = compact || !sub;
    const ico = el.querySelector('.eb-ico');
    if (ico) {
      ico.innerHTML = opts.icon || '';
      ico.hidden = !opts.icon;
    }
    el.className = `ebanner${theme ? ` t-${theme}` : ''}${compact ? ' compact' : ''}${opts.icon ? ' has-ico' : ''}`;
    el.hidden = false;
    this.bannerGoalB = undefined;
    this.placeBanner();
    // 숨김을 푼 같은 프레임에 show를 붙이면 등장 전환이 건너뛰어진다: 레이아웃을 한 번 읽고 붙인다
    void el.offsetWidth;
    el.classList.add('show');
    this.bannerPhase = 1;
    this.bannerFrame = 0;
    // 줄에서 기다리다 뜬 배너도 적어도 BANNER_MIN_MS는 떠 있는다
    this.bannerLeft = Math.max(opts.queued ? BANNER_MIN_MS : 0, opts.hold || (compact ? BANNER_COMPACT_MS : BANNER_MS));
    this.measureBanner();
    // 떠 있는 알림(토스트)은 배너 밑으로 내려 다시 잰다
    this.toastGoalB = undefined;
    if (this.toastPhase === 1) this.placeToast();
  }

  // 배너 상자(transform 전): 토스트 자리와 플레이어 가림(coverToast)에 쓴다
  measureBanner() {
    const el = this.el.ebanner;
    const w = el.offsetWidth;
    this.bannerBox = { x0: el.offsetLeft - w / 2, x1: el.offsetLeft + w / 2, y0: el.offsetTop, y1: el.offsetTop + el.offsetHeight };
  }

  // 배너는 안내 띠 바로 아래에 둔다. 띠가 오르내리면 따라간다. 자리가 바뀌었으면 true다.
  placeBanner() {
    const el = this.el.ebanner;
    const b = this.goalBottom();
    if (b === this.bannerGoalB) return false;
    this.bannerGoalB = b;
    if (b === null) el.style.removeProperty('--goal-b');
    else el.style.setProperty('--goal-b', `${b}px`);
    return true;
  }

  // 안내 띠 아래 끝(화면 px), 띠가 없으면 null. offsetTop은 띠의 등장 애니메이션(transform)을 타지 않는다.
  // 할 일 줄이 떠 있으면 그 아래 끝(알림·배너가 줄을 덮지 않게)
  goalBottom() {
    const goal = this.el.goal;
    const todo = this.el.todo;
    const box = todo && !todo.hidden && todo.offsetHeight > 0 ? todo : goal;
    if (!box || box.hidden || !(box.offsetHeight > 0)) return null;
    const op = box.offsetParent;
    const top = op ? op.getBoundingClientRect().top + op.clientTop : 0;
    return Math.round(top + box.offsetTop + box.offsetHeight);
  }

  // 배너 시계(endFrame이 프레임마다 부른다). 토스트처럼 게임이 멈춘 동안·숨은 탭에서는 흐르지 않는다
  tickBanner() {
    const now = performance.now();
    const dt = this.bannerClock ? now - this.bannerClock : 0;
    this.bannerClock = now;
    if (this.game.paused || document.hidden) return;
    // 줄다리기(alertHold) 동안 줄에 세운 배너는 줄다리기가 끝나면 차례로 띄운다
    if (!this.bannerPhase) {
      if (!this.alertHold && this.bannerQueue.length) this.showBanner(...this.bannerQueue.shift());
      return;
    }
    // 줄다리기가 시작될 때 떠 있던 급하지 않은 배너는 바로 걷고, 다 읽기 전이었으면 줄 맨 앞에 다시 세운다(끝나면 다시 뜬다)
    const bc = this.bannerCur;
    if (this.alertHold && this.bannerPhase === 1 && bc && !(bc.opts && bc.opts.urgent)) {
      if (this.bannerLeft > 900) {
        this.bannerQueue.unshift([bc.title, bc.sub, bc.theme, { ...bc.opts, queued: true }]);
        this.trimBanners();
      }
      this.bannerLeft = 0;
    }
    // 떠 있는 동안 안내 띠가 오르내리면(상태 딱지 줄) 따라간다. 네 프레임에 한 번만 잰다
    if (this.bannerPhase === 1 && ++this.bannerFrame % 4 === 0 && this.placeBanner()) {
      this.measureBanner();
      this.toastGoalB = undefined;
      if (this.toastPhase === 1) this.placeToast();
    }
    this.bannerLeft -= dt;
    if (this.bannerLeft > 0) return;
    const el = this.el.ebanner;
    if (this.bannerPhase === 1) {
      el.classList.remove('show');
      this.bannerPhase = 2;
      this.bannerLeft = BANNER_OUT;
      return;
    }
    el.hidden = true;
    this.bannerPhase = 0;
    this.bannerCur = null;
    this.bannerBox = null;
    this.toastGoalB = undefined;
    if (this.toastPhase === 1) this.placeToast();
    const next = this.alertHold ? null : this.bannerQueue.shift();
    if (next) this.showBanner(...next);
  }

  // 한 번만 띄우는 안내 once가 지금 떠 있거나 줄에서 기다리는 중인가(같은 안내를 두 번 줄 세우지 않게)
  toastWaiting(once) {
    return (!!this.toastCur && this.toastCur.once === once) || this.toastQueue.some((x) => x[3] === once);
  }

  showToast(title, sub, cls, once = null) {
    const t = this.el.toast;
    this.toastNow = title;
    this.toastCur = { title, sub, cls, once };
    if (once) this.game.firsts.add(once);
    // 알림은 안내 띠 바로 밑에 붙는다(style.css가 --goal-b에 간격을 더한다). 띠의 자리와 높이는 화면·딱지 줄 수마다 달라서
    // 띄울 때 재고, 떠 있는 동안에도 다시 잰다(placeToast)
    this.toastGoalB = undefined;
    this.placeToast();
    t.querySelector('b').textContent = title;
    t.querySelector('span').textContent = sub;
    t.className = `toast ${cls}`;
    this.toastSee = false;
    t.hidden = false;
    // 다 펼쳐진 자리(transform 전)의 상자: 플레이어를 가리는지 프레임마다 견준다(coverToast)
    const w = t.offsetWidth;
    this.toastBox = { x0: t.offsetLeft - w / 2, x1: t.offsetLeft + w / 2, y0: t.offsetTop, y1: t.offsetTop + t.offsetHeight };
    t.classList.add('show');
    this.toastPhase = 1;
    this.toastLeft = 2300;
    this.toastFrame = 0;
  }

  // 알림의 기준 자리(안내 띠 아래 끝)를 재서 --goal-b로 넘긴다. 바뀌었으면 true.
  // offsetTop은 띠의 등장 애니메이션(transform)을 타지 않는다(기준 상자의 화면 위치만 더한다). 띠가 없으면 style.css의 기본 자리
  placeToast() {
    const t = this.el.toast;
    let b = this.goalBottom();
    // 이벤트 배너가 떠 있으면 그 아래 끝에서(배너는 안내 띠 바로 아래에 뜬다)
    const eb = this.el.ebanner;
    if (this.bannerPhase === 1 && eb && !eb.hidden && eb.offsetHeight > 0) b = Math.max(b === null ? 0 : b, Math.round(eb.offsetTop + eb.offsetHeight));
    if (b === this.toastGoalB) return false;
    this.toastGoalB = b;
    if (b === null) t.style.removeProperty('--goal-b');
    else t.style.setProperty('--goal-b', `${b}px`);
    return true;
  }

  // 알림 시계(endFrame이 프레임마다 부른다). 게임이 멈춘 동안과 숨은 탭에서는 흐르지 않는다(메뉴 뒤에서 한 번만 뜨는 알림이 지나가지 않게)
  tickToast() {
    const now = performance.now();
    // 벽시계로 센다(프레임이 느린 기기에서도 알림 길이는 같다). 탭이 숨었다 돌아온 첫 프레임은 세지 않는다(아래 생성자의 visibilitychange)
    const dt = this.toastClock ? now - this.toastClock : 0;
    this.toastClock = now;
    if (this.game.paused || document.hidden) return;
    // 줄다리기(alertHold) 동안 줄에 세운 알림은 줄다리기가 끝나면 차례로 띄운다
    if (!this.toastPhase) {
      if (!this.alertHold && this.toastQueue.length) this.showToast(...this.toastQueue.shift());
      return;
    }
    // 줄다리기가 시작될 때 떠 있던 알림은 바로 걷고, 다 읽기 전이었으면 줄 맨 앞에 다시 세운다(끝나면 다시 뜬다)
    if (this.alertHold && this.toastPhase === 1 && this.toastCur) {
      const cur = this.toastCur;
      if (this.toastLeft > TOAST_REQUEUE) this.toastQueue.unshift([cur.title, cur.sub, cur.cls, null]);
      this.toastLeft = 0;
    }
    // 안내 띠가 움직이면 토스트도 옮겨 띠를 덮지 않게 한다(네 프레임에 한 번 잰다)
    if (this.toastPhase === 1 && ++this.toastFrame % 4 === 0 && this.placeToast() && this.toastBox) {
      const t = this.el.toast;
      const w = t.offsetWidth;
      this.toastBox = { x0: t.offsetLeft - w / 2, x1: t.offsetLeft + w / 2, y0: t.offsetTop, y1: t.offsetTop + t.offsetHeight };
    }
    this.toastLeft -= dt;
    if (this.toastLeft > 0) return;
    const t = this.el.toast;
    if (this.toastPhase === 1) {
      t.classList.remove('show');
      this.toastPhase = 2;
      this.toastLeft = 400;
      return;
    }
    t.hidden = true;
    this.toastPhase = 0;
    this.toastNow = null;
    this.toastCur = null;
    this.toastBox = null;
    if (this.headless) this.toastQueue.length = 0;
    const next = this.alertHold ? null : this.toastQueue.shift();
    if (next) this.showToast(...next);
  }

  // 카메라가 캠프 끝에 걸려 플레이어가 화면 위쪽에 오면 알림이 플레이어를 덮을 수 있다: 그동안은 옅게 비친다
  coverToast() {
    let see = false;
    const b = this.toastBox;
    const p = this.game.player;
    if (b && this.toastNow !== null && !this.headless && p && p.root) {
      const y = p.root.position.y;
      const head = this.project(_w.set(p.x, y + 1.7, p.z));
      const feet = this.project(_w.set(p.x, y, p.z)).y;
      see = head.ok && head.x + 26 > b.x0 && head.x - 26 < b.x1 && feet > b.y0 && head.y - 6 < b.y1;
    }
    // 대왕 고래 줄다리기 동안 그 말풍선('당겨요!·놓아요!')을 덮는 알림·배너도 옅게(이때 뜨는 것은 급한 배너와 걷히는 중인 알림뿐이다)
    const tug = this.alertHold ? this.bubbles.get('whale-tug') : null;
    const tb = tug && tug._box && tug._vis === 'visible' ? tug._box : null;
    if (!see && this.toastNow !== null && boxHits(b, tb)) see = true;
    if (see !== this.toastSee) {
      this.toastSee = see;
      this.el.toast.classList.toggle('see', see);
    }
    // 이벤트 배너도 플레이어를 덮는 동안은 옅게
    let bsee = false;
    const bb = this.bannerBox;
    if (bb && this.bannerPhase === 1 && !this.headless && p && p.root) {
      const y = p.root.position.y;
      const head = this.project(_w.set(p.x, y + 1.7, p.z));
      const feet = this.project(_w.set(p.x, y, p.z)).y;
      bsee = head.ok && head.x + 26 > bb.x0 && head.x - 26 < bb.x1 && feet > bb.y0 && head.y - 6 < bb.y1;
    }
    if (!bsee && this.bannerPhase === 1 && boxHits(bb, tb)) bsee = true;
    if (bsee !== this.bannerSee) {
      this.bannerSee = bsee;
      this.el.ebanner.classList.toggle('see', bsee);
    }
  }

  // ── 조이스틱(input.js가 부른다. 좌표는 화면 CSS px) ──
  // r: 고리 반지름. rest: 터치 화면이면 쉬는 조이스틱을 늘 띄운다(자리는 style.css의 #joy-home이 정한다). tip: '끌어서 이동' 안내
  layoutJoystick(r, rest, tip) {
    const j = this.el.joy;
    document.documentElement.style.setProperty('--joy-r', `${r}px`);
    const home = document.getElementById('joy-home');
    const b = home ? home.getBoundingClientRect() : null;
    this.joyHome = b ? { x: b.left, y: b.top } : { x: window.innerWidth / 2, y: window.innerHeight - r - 26 };
    this.joyRest = rest;
    j.classList.toggle('tip', !!tip);
    if (!this.joyActive) this.parkJoystick(false);
  }

  joyTip(on) {
    this.el.joy.classList.toggle('tip', on);
  }

  // 손가락 밑으로 바로 온다(쉬던 자리에서 미끄러지지 않는다: 손이 닿은 곳이 곧 중심)
  showJoystick(x, y) {
    const j = this.el.joy;
    this.joyActive = true;
    j.classList.remove('rest', 'home');
    j.hidden = false;
    j.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.el.knob.style.transform = 'translate3d(0px, 0px, 0)';
    j.style.setProperty('--m', '0');
  }

  // m: 지금 세기 0..1(고리 가장자리에 미는 쪽이 밝아진다)
  moveJoystick(ox, oy, dx, dy, m = 0) {
    const j = this.el.joy;
    j.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    this.el.knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    j.style.setProperty('--m', m.toFixed(2));
    if (m > 0) j.style.setProperty('--a', `${Math.round((Math.atan2(dx, -dy) * 180) / Math.PI)}deg`);
  }

  // 손을 뗐다: 쉬는 조이스틱이면 손잡이가 튕겨 돌아가고 제자리로 미끄러진다. 아니면(마우스만 있는 기기) 숨긴다
  hideJoystick() {
    this.joyActive = false;
    this.parkJoystick(true);
  }

  parkJoystick(ease) {
    const j = this.el.joy;
    if (!this.joyRest) {
      j.hidden = true;
      return;
    }
    const h = this.joyHome;
    j.classList.toggle('home', ease);
    j.classList.add('rest');
    j.hidden = false;
    j.style.transform = `translate3d(${h.x}px, ${h.y}px, 0)`;
    this.el.knob.style.transform = 'translate3d(0px, 0px, 0)';
    j.style.setProperty('--m', '0');
  }
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}분 ${String(s).padStart(2, '0')}초`;
}

// 달리는 시계 꼴: 12:34, 한 시간이 넘으면 1:02:03
export function formatClock(sec) {
  const t = Math.max(0, Math.floor(sec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
