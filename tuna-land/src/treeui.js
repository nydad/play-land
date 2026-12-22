// 캠프 계획 화면: 해금을 마디(바닥에 함께 뜨는 2~3개 묶음) 차례로 보여 준다. 한꺼번에 다 펼치지 않는다:
// 지은 것은 그림 띠로 접는다. 지금과 다음 마디는 칸으로, 그 뒤는 남은 수로 보여 준다.
// 단계 끝은 가야 할 곳이 늘 보이게 맨 아래에 이름째 둔다. 차례는 바닥 패드와 같다.
// 무엇을 지었고 지금 무엇을 살 수 있는지는 game.treeState()만 읽는다.
// 대화 상자 규칙: 게임이 멈추고, 아래 화면은 inert, Tab은 안에서만 돌고, Esc·닫기 버튼으로 닫는다.
import { STEPS, STAGES as STAGE_TABLE, LAST_STEP } from './config.js';
import { objJosa } from './josa.js';
import { drawIcon } from './textures.js';
import { formatClock, setInert } from './ui.js';
import { CARD_IDS } from './cards.js';

// 계획 화면이 떠 있는 동안 건드릴 수 없게 막아 둘 아래쪽 화면들
const BEHIND = ['start', 'menu', ...CARD_IDS, 'hud'];
const $ = (id) => document.getElementById(id);
const MONEY = new Intl.NumberFormat('en-US');
const LOCK = '<svg class="g-lock" viewBox="0 0 12 14" width="10" height="12" aria-hidden="true"><rect x="1" y="6" width="10" height="7.5" rx="1.8" fill="currentColor"/><path d="M3.4 6.4V4.5a2.6 2.6 0 0 1 5.2 0v1.9" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
const CHECK = '<svg class="g-check" viewBox="0 0 14 14" width="13" height="13" aria-hidden="true"><path d="M2.5 7.4l3 3 6-6.6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// 돈으로 사지 않고 놀아서 여는 칸(by: 'play')이 열리는 까닭
const PLAY_HOW = '바다에서 새 친구를 만나면 열려요';
// 단계 줄(config 단계 표): 단계 n은 앞 단계 끝 마디 뒤 ~ 제 끝 마디. 앞 단계 끝 이름(game.finaleName)은 '…을 열면 이어져요'에 쓴다
const STAGES = STAGE_TABLE.filter((s) => s.ready !== false).map((s) => ({ n: s.n, name: `${s.n}단계 · ${s.n === 1 ? '참치 캠프' : s.name}`, first: (LAST_STEP[s.n - 1] || 0) + 1, last: LAST_STEP[s.n] }));

// 패드 그림(바닥 패드와 같은 drawIcon)을 작은 그림으로. 웹 글꼴이 오기 전 그림(숫자 딱지)은 글꼴이 오면 다시 그린다
const icons = new Map();
function iconURL(name) {
  let fontReady = true;
  try {
    fontReady = !document.fonts || document.fonts.check('20px Jua');
  } catch {
    /* 글꼴 API가 없으면 그대로 */
  }
  const key = `${name}|${fontReady}`;
  let url = icons.get(key);
  if (url) return url;
  const c = document.createElement('canvas');
  c.width = c.height = 72;
  const g = c.getContext('2d');
  drawIcon(g, name, 36, 39, 54);
  url = c.toDataURL();
  icons.set(key, url);
  return url;
}

// 칸의 생김새: 지었다 · 지금 살 수 있다(돈이 모자라면 open) · 잠겼다(다음 차례, 단계 끝, 옛 저장에서 선행이 빠진 칸)
function kindOf(s) {
  if (s.owned) return 'owned';
  if (s.visible) return s.affordable ? 'open can' : 'open';
  return 'locked';
}

// getGame(): 지금 게임(없으면 null). onToggle(open, { fromMenu }): 열리고 닫힐 때(멈춤 상태·메뉴로 돌아가기는 main.js가 맞춘다)
export function initPlanUI({ getGame, onToggle }) {
  const el = {
    root: $('plan'),
    rows: $('plan-rows'),
    detail: $('plan-detail'),
    meta: $('plan-meta'),
    legend: $('plan-legend'),
    close: $('btn-plan-close'),
  };
  let opener = null;
  let fromMenu = false;
  let selected = null;
  let state = [];
  const nodes = new Map();

  el.legend.innerHTML = `<span class="lg own">${CHECK}지었어요</span><span class="lg can">$ 지금 살 수 있어요</span><span class="lg lock">${LOCK}앞 차례를 다 지으면 열려요</span>`;

  // 고른 칸의 설명 칸: 한 번 만들어 두고 글만 바꾼다
  const hint = document.createElement('p');
  hint.className = 'pd-hint';
  hint.textContent = '바닥에는 지금 차례의 설비만 떠요 · 칸을 누르면 무엇이 좋아지는지 보여요';
  const body = document.createElement('div');
  body.className = 'pd-body';
  body.innerHTML = '<div class="pd-top"><img class="pi" alt="" /><div class="pd-titles"><b class="pd-name"></b><span class="pd-state"></span></div></div><p class="pd-desc"></p><p class="pd-need"></p>';
  el.detail.append(body, hint);
  // 넓은 화면(설명 칸이 줄 묶음 오른쪽 옆: style.css 700px). 넓으면 칸을 골라 둔 채 열고, 안내 한 줄은 설명 밑에 늘 둔다
  const wide = () => typeof matchMedia === 'function' && matchMedia('(min-width: 700px)').matches;
  const pd = {
    icon: body.querySelector('.pi'),
    name: body.querySelector('.pd-name'),
    state: body.querySelector('.pd-state'),
    desc: body.querySelector('.pd-desc'),
    need: body.querySelector('.pd-need'),
  };

  const isOpen = () => !el.root.hidden;

  // 칸 아래 한 줄: 지었으면 ✓, 지금 차례면 값, 다음 차례·단계 끝이면 자물쇠와 까닭(강화 칸은 다음 단계 값, 단계는 칸 위 꼬리표)
  function statusHTML(s) {
    if (s.owned) return `${CHECK}<span>${s.play ? '열었어요' : '지었어요'}</span>`;
    if (s.play) return `${LOCK}<span>친구를 만나면</span>`;
    if (s.visible) return `$${MONEY.format(s.remaining)}`;
    if (s.missing.length) return `${LOCK}<span>${s.missing.length > 1 ? `${s.missingNames[0]} 외 ${s.missing.length - 1}` : s.missingNames[0]} 필요</span>`;
    if (s.final) return `${LOCK}<span>다 지으면</span>`;
    return `${LOCK}<span>$${MONEY.format(s.remaining)}</span>`;
  }

  function nodeLabel(s) {
    let st;
    if (s.owned) st = s.play ? '열었어요' : '지었어요';
    else if (s.play) st = PLAY_HOW;
    else if (s.visible && s.lock) st = `${MONEY.format(s.remaining)}달러, ${s.lock} 채워야 열려요`;
    else if (s.visible) st = `${MONEY.format(s.remaining)}달러${s.affordable ? ', 지금 살 수 있어요' : ''}`;
    else if (s.missing.length) st = `잠김, 먼저 ${s.missingNames.join(', ')} 필요`;
    else if (s.final) st = `${MONEY.format(s.remaining)}달러, 이 단계 설비를 다 지으면 열려요${s.progress ? `, 지금 ${s.progress}` : ''}`;
    else st = `${MONEY.format(s.remaining)}달러, 지금 차례를 다 지으면 열려요`;
    if (s.mastery) return `${s.name} 레벨 ${s.level}, ${st}`;
    return `${s.name}, ${st}${s.rec ? ', 추천' : ''}`;
  }

  // 줄 하나: 머리글(작은 글씨) + 칸들
  function row(label, cls) {
    const r = document.createElement('div');
    r.className = `plan-row ${cls}`;
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', label);
    const h = document.createElement('h3');
    h.textContent = label;
    const chain = document.createElement('div');
    chain.className = 'plan-chain';
    r.append(h, chain);
    el.rows.appendChild(r);
    return chain;
  }

  function node(chain, s) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = s.id;
    b.className = `plan-node ${kindOf(s)}${s.lock ? ' cond' : ''}${s.rec ? ' rec' : ''}`;
    const img = document.createElement('img');
    img.className = 'pi';
    img.alt = '';
    img.src = iconURL(s.icon);
    const nm = document.createElement('span');
    nm.className = 'pn';
    nm.textContent = s.name;
    const st = document.createElement('span');
    st.className = 'ps';
    st.innerHTML = statusHTML(s);
    b.append(img, nm, st);
    // 바닥에 뜬 잠긴 칸은 남은 조건을 보여 준다. 아직 안 뜬 단계 끝은 어디까지 왔는지 보이게 채운 수를 적는다.
    const cond = s.owned ? null : s.lock || (s.final && s.progress ? s.progress : null);
    if (cond) {
      const c = document.createElement('span');
      c.className = 'pc';
      c.textContent = cond;
      b.appendChild(c);
    }
    const tag = document.createElement('span');
    tag.className = 'pt';
    tag.setAttribute('aria-hidden', 'true');
    b.appendChild(tag);
    b.addEventListener('click', () => {
      selected = s.id;
      paint();
    });
    chain.appendChild(b);
    nodes.set(s.id, b);
  }

  // 지은 해금을 작은 그림 띠 하나로(누를 칸이 아니다: 지은 것을 다 칸으로 펼치면 지금 차례가 화면 밖으로 밀린다).
  // 띠의 이름표는 설비 이름만(머리글이 '지었어요 N'을 이미 읽는다)
  function doneStrip(list, label) {
    const r = document.createElement('div');
    r.className = 'plan-row done';
    const h = document.createElement('h3');
    h.textContent = label;
    const strip = document.createElement('div');
    strip.className = 'plan-done';
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', list.map((s) => s.name).join(', '));
    for (const s of list) {
      const img = document.createElement('img');
      img.className = 'pi';
      img.alt = '';
      img.src = iconURL(s.icon);
      strip.appendChild(img);
    }
    r.append(h, strip);
    el.rows.appendChild(r);
  }

  // 그 뒤 마디들: 이름 없이 남은 수만(차례가 오면 바닥과 이 화면에 함께 뜬다)
  function laterLine(steps, items) {
    const p = document.createElement('p');
    p.className = 'plan-later';
    p.innerHTML = `<span class="pl-dots" aria-hidden="true">${'<i></i>'.repeat(Math.min(items, 12))}</span><span>그 뒤로 ${steps}차례 · 설비 ${items}개가 1~3개씩 열려요</span>`;
    el.rows.appendChild(p);
  }

  // 단계 머리글은 h2(제목 사이를 건너뛰는 화면 읽기에 '1단계 · 참치 캠프'가 차례 줄보다 먼저 들린다)
  function stageHead(text, cls = '') {
    const h = document.createElement('h2');
    h.className = `plan-stage ${cls}`;
    h.textContent = text;
    el.rows.appendChild(h);
  }

  // 열 때마다 칸을 새로 짓는다(멈춘 동안에는 돈도 해금도 바뀌지 않는다)
  function build() {
    const game = getGame();
    state = game.treeState();
    const by = new Map(state.map((s) => [s.id, s]));
    for (const s of state) s.missingNames = s.missing.map((id) => (by.get(id) ? by.get(id).name : id));
    // 단계 끝의 조건을 지금까지 채운 수는 패드가 뜨기 전부터 칸에 보인다('미식가 2/6 · 주문 1/3').
    for (const s of state) {
      const pad = s.final && !s.owned ? game.padById.get(s.id) : null;
      s.progress = pad ? game.needsCount(pad.def) : null;
    }
    el.rows.textContent = '';
    nodes.clear();
    const now = game.stepNow();
    const of = (ids) => ids.map((id) => by.get(id)).filter(Boolean);
    for (const st of STAGES) {
      const steps = [];
      for (let n = st.first; n <= st.last; n++) steps.push({ n, items: of(STEPS[n - 1]) });
      const all = steps.flatMap((x) => x.items);
      const owned = all.filter((s) => s.owned);
      // 아직 오지 않은 단계(축제 전의 2단계): 머리글 한 줄만. 옛 규칙으로 축제를 먼저 연 판이면 1단계에 남은 설비부터이고,
      // 그 판에서 이미 지은 2단계 설비는 그림 띠로 보인다
      if (now < st.first) {
        const pn = st.n - 1;
        const fin = game.finaleName(STAGE_TABLE[pn - 1].finale);
        const why = game.stageDone(pn) ? `${pn}단계 남은 설비를 지으면 이어져요` : `${fin}${objJosa(fin)} 열면 이어져요`;
        stageHead(`${st.name} · ${why}`, 'later');
        if (owned.length) doneStrip(owned, `지었어요 ${owned.length}`);
        continue;
      }
      // 다 지은 단계: 머리글과 그림 띠 하나
      if (now > st.last) {
        stageHead(`${st.name} · 다 지었어요`);
        doneStrip(all, `지었어요 ${all.length}`);
        continue;
      }
      stageHead(st.name);
      const fin = steps[steps.length - 1];
      const cur = steps.find((x) => x.n === now);
      // 다음 차례: 지금 차례 뒤에서 안 산 칸이 남은 첫 마디(단계 끝 빼고). 옛 저장(자유 테크트리)으로 통째로 지은 마디는 건너뛴다
      const open = (x) => x.items.some((s) => !s.owned);
      const next = steps.find((x) => x.n > now && x !== fin && open(x));
      // 그 뒤(다음 차례와 단계 끝 사이): 안 산 칸이 남은 마디와 그 칸 수만 센다
      const later = steps.filter((x) => x.n > (next ? next.n : now) && x !== fin && open(x));
      const left = later.flatMap((x) => x.items).filter((s) => !s.owned).length;
      // 지은 칸 띠: 이 단계에서 지은 것 가운데 칸(지금·다음·마지막 차례 줄)으로 그리지 않는 것 전부. 처음부터 차례로 산 판이면
      // 지난 마디들이고, 옛 저장이면 뒤 마디에서 먼저 지은 칸도 여기 든다
      const drawn = new Set([...cur.items, ...(next ? next.items : []), ...(fin !== cur ? fin.items : [])].map((s) => s.id));
      const done = owned.filter((s) => !drawn.has(s.id));
      if (done.length) doneStrip(done, `지었어요 ${done.length}`);
      const k = now - st.first + 1;
      const total = st.last - st.first + 1;
      const cc = row(cur === fin ? `마지막 차례 · ${total}/${total}` : `지금 차례 · ${k}/${total}`, 'now');
      for (const s of cur.items) node(cc, s);
      if (next) {
        const nc = row('다음 차례', 'next');
        for (const s of next.items) node(nc, s);
      }
      if (later.length) laterLine(later.length, left);
      if (fin !== cur) {
        const fc = row('마지막 차례', 'final');
        for (const s of fin.items) node(fc, s);
      }
    }
    // HUD의 해금 칩과 같다: 지금 단계와 그다음 단계까지만 센다(축제 전에는 1단계만, 축제 뒤 2단계까지, …)
    let doneStage = 0;
    for (const st of STAGES) if (game.stageDone(st.n)) doneStage = st.n;
    const counted = state.filter((s) => !s.stage || s.stage <= doneStage + 1);
    const owned = counted.filter((s) => s.owned).length;
    // HUD 시계와 같다: 단계 끝을 열면 기록(전체 시간)에서 멈추고, 다음 단계 문을 사면 다시 간다
    const t = game.clockTime();
    el.meta.innerHTML = `<span class="pm-clock">${formatClock(t)}</span><span>해금 <b>${owned}</b>/${counted.length}</span>`;
    // 강화 패드(사라지지 않는 패드): 하나라도 바닥에 뜨면 맨 아래 한 줄. 해금 수에는 세지 않는다(그래서 칸만 state 뒤에 붙인다)
    const ms = game.mastery ? game.mastery.treeState() : [];
    if (ms.some((m) => m.visible)) {
      for (const m of ms) m.missingNames = m.missing.map((id) => (by.get(id) ? by.get(id).name : id));
      const need = game.mastery.expoNeed();
      const total = game.mastery.total();
      const mc = row(need && total < need ? `강화 · ${game.finaleName(game.needGoalId('mastery'))}까지 ${total}/${need}` : `강화 · 모두 ${total}단계`, 'mastery');
      for (const m of ms) node(mc, m);
      state = state.concat(ms);
    }
  }

  // 고른 칸과 설명 칸을 지금 상태로 칠한다(칸을 다시 짓지 않는다)
  function paint() {
    const game = getGame();
    if (!game) return;
    for (const s of state) {
      const b = nodes.get(s.id);
      if (!b) continue;
      b.classList.toggle('sel', selected === s.id);
      b.setAttribute('aria-pressed', selected === s.id ? 'true' : 'false');
      b.setAttribute('aria-label', nodeLabel(s));
      // 바닥의 '추천' 띠와 같은 칸에 '추천'. 강화 칸은 지금 단계(바닥 패드의 'Lv.2 → 3' 띠와 같은 금색 꼬리표)
      b.querySelector('.pt').textContent = s.rec ? '추천' : s.mastery ? `Lv.${s.level}` : '';
    }
    const s = selected ? state.find((x) => x.id === selected) : null;
    hint.hidden = !!s && !wide();
    body.hidden = !s;
    if (!s) return;
    pd.icon.src = iconURL(s.icon);
    pd.icon.className = `pi ${kindOf(s).split(' ').pop()}`;
    pd.name.textContent = s.name;
    pd.desc.textContent = s.along && s.along.length ? `${s.desc} (같이 와요: ${s.along.join(', ')})` : s.desc;
    let st = '';
    let need = '';
    const price = `$${MONEY.format(s.remaining)}`;
    if (s.mastery) {
      // 강화 칸: 다음 단계 값과 지금 단계의 한 개 값(사도 사라지지 않는다)
      if (!s.visible) {
        st = `잠김 · ${price}`;
        need = s.missingNames.length ? `먼저 필요해요: ${s.missingNames.join(', ')}` : '1단계 설비를 다 지으면 바닥에 떠요';
      } else {
        st = s.affordable ? `Lv.${s.level + 1}로 올릴 수 있어요 · ${price}` : `Lv.${s.level + 1}까지 ${price} · $${MONEY.format(Math.max(0, s.remaining - Math.floor(game.money)))} 더 모아요`;
        need = `지금 Lv.${s.level} · ${s.now}`;
      }
    } else if (s.play) {
      // 돈이 아니라 놀아서 여는 칸(값도 바닥 패드도 없다)
      st = s.owned ? '이미 열었어요' : '사지 않고 만나요';
      need = s.owned ? '' : PLAY_HOW;
    } else if (s.owned) st = '이미 지었어요';
    else if (s.visible) {
      if (s.lock) st = price;
      else if (s.affordable) st = `지금 살 수 있어요 · ${price}`;
      else st = `${price} · $${MONEY.format(Math.max(0, s.remaining - Math.floor(game.money)))} 더 모아요`;
      if (s.lock) need = s.hint || `조건: ${s.lock}`;
    } else if (s.missing.length) {
      st = `잠김 · ${price}`;
      need = `먼저 필요해요: ${s.missingNames.join(', ')}`;
    } else if (s.final) {
      st = `잠김 · ${price}`;
      need = '이 단계의 다른 설비를 다 지으면 바닥에 떠요';
    } else {
      st = `다음 차례 · ${price}`;
      need = '지금 차례 설비를 다 지으면 바닥에 떠요';
    }
    pd.state.textContent = st;
    pd.state.className = `pd-state ${s.owned ? 'owned' : s.affordable ? 'can' : !s.visible || s.lock ? 'locked' : ''}`;
    pd.need.textContent = need;
    pd.need.hidden = !need;
  }

  function open(from = null, viaKeyboard = false, opts = {}) {
    const game = getGame();
    if (isOpen() || !game) return false;
    fromMenu = !!opts.fromMenu;
    opener = viaKeyboard && !fromMenu ? from : null;
    build();
    // 넓은 화면에서는 바닥의 '추천' 칸(없으면 지금 살 수 있는 첫 칸)을 골라 둔 채 연다(오른쪽 설명 칸이 비어 있지 않게). 좁은 폰은 설명 칸이 줄 묶음 밑이라 비워 둔다(줄이 더 보이게)
    selected = null;
    if (wide()) {
      const pick = state.find((s) => s.rec && nodes.has(s.id)) || state.find((s) => s.visible && !s.owned && nodes.has(s.id));
      if (pick) selected = pick.id;
    }
    el.root.hidden = false;
    document.body.classList.add('plan-open');
    setInert(BEHIND, true);
    onToggle(true, { fromMenu });
    paint();
    // 지금 차례 줄이 보이게 민다(지은 띠가 길어도)
    const cur = el.rows.querySelector('.plan-row.now');
    if (cur) {
      try {
        cur.scrollIntoView({ block: 'nearest' });
      } catch {
        /* 못 밀어도 줄은 스크롤해서 볼 수 있다 */
      }
    }
    el.close.focus();
    return true;
  }

  function close() {
    if (!isOpen()) return;
    el.root.hidden = true;
    document.body.classList.remove('plan-open');
    setInert(BEHIND, false);
    const back = opener;
    const menu = fromMenu;
    opener = null;
    fromMenu = false;
    onToggle(false, { fromMenu: menu });
    // 메뉴에서 열었으면 main.js가 메뉴를 다시 열고 포커스를 둔다
    if (menu) return;
    if (back && back.isConnected && back.offsetParent !== null) back.focus();
    else if (document.activeElement && el.root.contains(document.activeElement)) document.activeElement.blur();
  }

  el.close.addEventListener('click', close);
  // 카드 바깥(어두운 곳)을 누르면 닫는다
  el.root.addEventListener('click', (e) => {
    if (e.target === el.root) close();
  });
  // Tab은 계획 화면 안에서만 돈다(아래 깔린 HUD 버튼으로 넘어가 화면을 띄운 채 게임이 풀리지 않게)
  document.addEventListener(
    'keydown',
    (e) => {
      if (!isOpen() || e.key !== 'Tab') return;
      const items = [...el.root.querySelectorAll('button')].filter((n) => !n.disabled && n.offsetParent !== null);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      const inside = el.root.contains(at);
      if (e.shiftKey && (at === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    },
    true,
  );

  return { open, close, isOpen };
}
