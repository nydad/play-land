// 게임을 띄우고 저장을 불러온다. 시작 화면·메뉴·완성 카드와 프레임 루프를 잇고, 점검용 봇 손잡이를 연다.
import { Game } from './game.js';
import { UNLOCKS, ECON } from './config.js';
import { GAME_NAME, VERSION } from './brand.js';
import { formatTime } from './ui.js';
import { initNickMenu } from './nick.js';
import { initShareButtons, showSharedRecord } from './share.js';
import { initPlanUI } from './treeui.js';
import { CARD_IDS, buildStageCards, anyCardOpen } from './cards.js';
import { adminStage, initAdmin, restartForAdmin, buyAdminDoor } from './admin.js';
import { initPlayLand } from './playland.js';
import { startVoyage } from './sail.js';
import { Park } from './rides.js';
import { GrandNight } from './grandnight.js';
import { PRESET } from './track.js';
// 메뉴 설정과 낮은 세로 화면의 완성 카드 간격
import './css/menu.css';
// 4단계 딱지·완성 카드 테·할 일 줄
import './css/stage4.css';
// 화면 위의 것들에 씌우는 스티커 껍질(크기·자리는 그대로)
import './css/skin.css';
// 놀이기구를 타는 동안의 화면과 「개장의 밤」
import './css/park.css';

// 4단계 완성 카드(#finale4)는 단계 조각 자료로 짓는다(1~3단계 카드는 index.html)
buildStageCards(document.body);

const params = new URLSearchParams(location.search);
function clampDpr(d) {
  return Number.isFinite(d) && d >= 0.25 ? Math.min(d, 4) : undefined;
}
const opts = {
  noFx: params.has('nofx'),
  // ?bot은 이 기기의 캠프 저장을 읽거나 쓰지 않는다. 봇이 플레이어의 돈을 쓰거나 저장에 연습 판 표시를 남기지 않게 한다.
  noSave: !!adminStage || params.has('nosave') || params.has('bot'),
  // 0 이하·아주 작은 값은 그림판이 0px이 되거나 뷰포트가 음수가 된다
  dpr: params.has('dpr') ? clampDpr(parseFloat(params.get('dpr'))) : undefined,
  fixedQuality: params.has('fixed'),
  // ?nofun: 1~3단계의 작은 재미(썰매 타기·물범·꼬마 왕자·황금 대왕 참치)를 끈 판. 검사가 판이 그대로인지 견줄 때 쓴다
  fun: !params.has('nofun'),
};

const $ = (id) => document.getElementById(id);
$('menu-version').textContent = `${GAME_NAME} v${VERSION}`;
let reduceMotion = false;
try {
  reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
} catch {
  /* 없는 브라우저는 그대로 */
}
// 그림 로고가 받아지면 글자 로고와 바꾼다(아티팩트처럼 파일이 없는 곳에서는 글자 로고가 남는다)
{
  const art = $('logo-art');
  const swap = () => {
    if (art.naturalWidth > 0) document.body.classList.add('has-logo');
  };
  if (art.complete) swap();
  else art.addEventListener('load', swap);
}
const canvas = $('game');
let game = null;
let adminRunning = false;
// 준비 중 눌러도 게임이 시작되지 않게 저장을 다 불러올 때까지 시작 단추를 잠근다.
let booted = false;
document.body.classList.add('prestart');
$('btn-start').disabled = true;
$('btn-start').textContent = '캠프 준비 중…';

function setSoundButton() {
  // 이름은 '소리 끄기' 하나로 두고 눌림 상태만 바꾼다(true = 꺼짐)
  $('btn-sound').setAttribute('aria-pressed', game.audio.muted ? 'true' : 'false');
}

// 이 기기의 최고 기록(박람회까지의 전체 시간, 초) 또는 null
function bestTime() {
  try {
    const b = typeof Game.loadBest === 'function' ? Game.loadBest() : null;
    return b && Number.isFinite(b.time) && b.time > 0 ? b.time : null;
  } catch {
    return null;
  }
}

// 이 기기의 대관식 최고 기록(처음부터 대관식까지의 전체 시간, 초) 또는 null
function best3Time() {
  try {
    const b = typeof Game.loadBest3 === 'function' ? Game.loadBest3() : null;
    return b && Number.isFinite(b.time) && b.time > 0 ? b.time : null;
  } catch {
    return null;
  }
}

// 대관식 기록은 줄을 바꿔 짧게 덧붙인다(320px 폰에서 한 줄에 다 넣으면 낱말 가운데서 접힌다)
function addBest3Line(el, text) {
  if (el.textContent) el.append(document.createElement('br'));
  el.append(text);
}

function showFatal(kind) {
  const crash = kind === 'crash';
  if (sharedOpen()) $('shared').hidden = true;
  // 캠프 계획을 닫아 아래 화면에 걸어 둔 잠금(inert)을 푼다
  if (planUI.isOpen()) planUI.close();
  // tab: 다른 탭이 이 캠프를 이어 저장했다(이 탭은 더 저장하지 않는다)
  const tab = kind === 'tab';
  $('fatal-title').textContent = tab ? '다른 탭에서 이어 하고 있어요' : crash ? '문제가 생겼어요' : '화면을 그릴 수 없어요';
  $('fatal-text').textContent = tab
    ? '다른 탭(창)이 이 캠프를 저장했어요. 이 탭의 진행은 더 저장하지 않아요. 새로 고치면 가장 최근 저장부터 이어서 할 수 있어요.'
    : crash
      ? '화면을 새로 고치면 저장된 곳부터 이어서 할 수 있어요.'
      : '이 브라우저에서 WebGL 2를 켤 수 없어요. 최신 크롬, 사파리, 엣지에서 열어 주세요.';
  $('btn-reload').hidden = !(crash || tab);
  for (const id of ['start', 'menu', ...CARD_IDS, 'shared', 'plan', 'hud']) $(id).hidden = true;
  $('fatal').hidden = false;
  if ($('admin-dialog').open) $('admin-dialog').close();
  if (game) game.paused = true;
  if (crash || tab) $('btn-reload').focus();
}

// 메뉴·완성 카드·받은 기록 카드·캠프 계획 가운데 하나라도 떠 있으면 게임은 멈춰 있다
function syncPause() {
  if (game) game.paused = !$('menu').hidden || anyCardOpen() || sharedOpen() || planUI.isOpen();
}

// 받은 기록 카드가 시작 화면 위에 떠 있는 동안 화면을 눌러도 게임은 시작하지 않는다
const sharedOpen = () => !!$('shared') && !$('shared').hidden;
// 완성 카드마다 '기록 자랑하기'(기록 링크)
initShareButtons({ getGame: () => (booted ? game : null) });
const nickMenu = initNickMenu();

// 메뉴에서 캠프 계획을 열면 메뉴를 접어 두었다가 닫을 때 메뉴로 돌아간다
const planUI = initPlanUI({
  getGame: () => (booted ? game : null),
  onToggle: (open, info) => {
    if (!open && info && info.fromMenu && $('fatal').hidden) {
      toggleMenu(true);
      $('btn-plan-menu').focus();
      return;
    }
    syncPause();
  },
});

// 해금 칩(HUD)과 메뉴의 '캠프 계획'. 게임을 시작한 뒤 완성 카드가 닫혀 있을 때 연다
function openPlan(from, viaKeyboard) {
  if (!booted || !game || !game.started || sharedOpen() || planUI.isOpen() || anyCardOpen() || !$('fatal').hidden) return;
  const fromMenu = !$('menu').hidden;
  if (fromMenu) $('menu').hidden = true;
  planUI.open(from, viaKeyboard, { fromMenu });
}

function start() {
  if (!booted || !game || game.started || sharedOpen() || planUI.isOpen() || $('admin-dialog').open) return;
  document.body.classList.remove('prestart');
  // 간판이 위로 빠지는 동안 카메라가 플레이 구도로 내려온다(동작 줄이기면 바로 치운다)
  const st = $('start');
  if (reduceMotion) st.hidden = true;
  else {
    st.classList.add('leaving');
    setTimeout(() => {
      st.hidden = true;
    }, 480);
  }
  game.begin();
}

function taint() {
  game.run.taint = true;
}

function startAdmin(stage) {
  if (!booted || game.started || sharedOpen() || !$('fatal').hidden) return;
  if (document.body.classList.contains('has-save')) {
    restartForAdmin(stage);
    return;
  }
  game.opts.noSave = true;
  adminRunning = true;
  if (stage.door) window.tunaDock.jump(stage.n);
  else taint();
  const badge = document.createElement('span');
  badge.className = 'admin-badge';
  badge.textContent = 'ADMIN';
  $('money').append(badge);
  $('btn-reset').textContent = '관리자 모드 나가기';
  $('reset-confirm').querySelector('p').textContent = '관리자 모드를 끝내고 시작 화면으로 돌아갈까요?';
  $('btn-reset-yes').textContent = '나가기';
  $('btn-admin').blur();
  start();
  buyAdminDoor(window.tunaDock, stage);
}

function toggleMenu(force) {
  if (!game || !$('fatal').hidden) return;
  const m = $('menu');
  const open = force ?? m.hidden;
  m.hidden = !open;
  syncPause();
  $('reset-confirm').hidden = true;
  $('btn-reset').hidden = false;
  $('btn-ashore').hidden = !(game.pilot && game.pilot.canHome);
  if (open) {
    const best = bestTime();
    const best3 = best3Time();
    $('menu-progress').textContent = `해금 ${game.boughtCount()} / ${game.unlockTotal()} · ${Math.floor(game.stats.time / 60)}분째 장사 중${best !== null ? ` · 최고 기록 ${formatTime(best)}` : ''}`;
    if (best3 !== null) addBest3Line($('menu-progress'), `대관식 최고 ${formatTime(best3)}`);
    game.save();
    $('menu-save').textContent = adminRunning ? '관리자 모드에서는 진행이 저장되지 않아요' : game.opts.noSave || game.saveOk === false ? '이 브라우저에서는 저장되지 않아요' : '진행은 이 브라우저에 자동 저장돼요';
    nickMenu.open();
    // 완성 카드가 위를 덮고 있으면 포커스는 카드에 둔다
    if (!anyCardOpen()) $('btn-resume').focus();
  } else if (document.activeElement && m.contains(document.activeElement)) document.activeElement.blur();
}

function boot(data) {
  const fromHot = !adminStage && !!(data && data.save);
  // 두 탭 덮어쓰기 막기: 이 탭이 읽은 저장 칸 글자를 기준점으로 쥐여 준다(뷰어의 hot 저장·저장 안 함은 보지 않는다)
  if (!fromHot && !opts.noSave) {
    const raw = Game.readSaveRaw();
    if (raw !== undefined) game.saveSeen = raw;
  }
  game.onSaveConflict = () => showFatal('tab');
  const saved = fromHot ? data.save : opts.noSave ? null : Game.loadSave();
  let restored = false;
  if (saved) {
    try {
      restored = game.restore(saved);
    } catch (e) {
      console.error('저장을 불러오지 못했어요', e);
      if (fromHot) {
        showFatal('crash');
        return;
      }
      // 반쯤 복원된 게임은 굴리지도 저장하지도 않는다: 깨진 저장은 따로 빼 두고 새로 시작
      try {
        localStorage.setItem('tuna-camp-save-broken', JSON.stringify(saved));
      } catch {
        /* 무시 */
      }
      Game.clearSave();
      game.opts.noSave = true;
      // 지우지 못했으면 새로 고쳐도 같은 자리라 무한 새로 고침 대신 알린다
      if (Game.loadSave()) showFatal('crash');
      else location.reload();
      return;
    }
  }
  booted = true;
  if (adminStage) {
    setSoundButton();
    startAdmin(adminStage);
    return;
  }
  $('btn-start').disabled = false;
  $('btn-admin').disabled = false;
  $('btn-start').textContent = restored ? '이어서 장사하기' : '캠프 열기';
  if (restored) {
    // 지난 캠프가 어디까지 왔는지와, 버리고 새로 시작하는 길
    const chips = [`해금 <b>${game.boughtCount()}</b>/${game.unlockTotal()}`,`<b>$${Math.floor(game.money).toLocaleString('en-US')}</b>`, `<b>${Math.floor(game.stats.time / 60)}</b>분째`];
    // 옛 규칙에서 이어 온 캠프는 끝내도 기록이 남지 않는다고 시작 화면에서 알린다
    if (game.run.legacy) chips.push('예전 버전 캠프 · 기록은 새 캠프로');
    $('resume').innerHTML = chips.map((c) => `<span>${c}</span>`).join('');
    $('resume').hidden = false;
    document.body.classList.add('has-save');
    $('btn-fresh').hidden = false;
  }
  const best = bestTime();
  const best3 = best3Time();
  if (best !== null || best3 !== null) {
    $('best-line').textContent = best !== null ? `최고 기록 ${formatTime(best)}` : '';
    // 둘째 줄: '대관식 51분 40초'(박람회 기록이 없으면 그 줄만 '대관식 최고 기록 …')
    if (best3 !== null) addBest3Line($('best-line'), `${best !== null ? '대관식' : '대관식 최고 기록'} ${formatTime(best3)}`);
    $('best-line').hidden = false;
  }
  setSoundButton();
  // 기록 링크(#r=…)로 들어왔으면 그 기록 카드를 시작 화면 위에 띄운다
  showSharedRecord({ onClose: () => $('btn-start').focus() });
  // ?bot은 다 하는 봇(full), ?bot=lazy는 스테이크를 나르는 봇, ?bot=idle은 패드만 사는 봇이다. 모르는 이름은 autopilot이 full로 받는다.
  // &route=armA,expand1,… 를 붙이면 그 순서로만 산다
  if (params.has('bot')) {
    game.autopilot.set(true, params.get('bot') || 'full', params.has('route') ? params.get('route') : null);
    start();
  }
}

initAdmin({
  canOpen: () => booted && !game.started && !sharedOpen() && $('fatal').hidden,
  onSelect: startAdmin,
});
$('btn-start').addEventListener('click', (e) => {
  e.stopPropagation();
  start();
});
$('start').addEventListener('click', start);
// 시작 화면의 "새 캠프로 시작": 한 번 더 묻고 지운다(이 버튼들은 화면 탭으로 번져 게임을 시작시키면 안 된다)
$('btn-fresh').addEventListener('click', (e) => {
  e.stopPropagation();
  // 최고 기록은 저장과 따로라 새로 시작해도 남는다. 다만 규칙이 바뀌면 기록 열쇠도 바뀌니 지금 기록이 있을 때만 남는다고 말한다
  const best = bestTime();
  $('fresh-text').textContent = best !== null ? `지금까지 키운 캠프가 사라져요. 최고 기록 ${formatTime(best)}는 남아요.` : '지금까지 키운 캠프가 사라져요.';
  $('fresh-confirm').hidden = false;
  $('btn-fresh').hidden = true;
});
$('fresh-confirm').addEventListener('click', (e) => e.stopPropagation());
$('btn-fresh-no').addEventListener('click', () => {
  $('fresh-confirm').hidden = true;
  $('btn-fresh').hidden = false;
});
$('btn-fresh-yes').addEventListener('click', () => {
  game.opts.noSave = true;
  Game.clearSave();
  location.reload();
});
$('btn-plan').addEventListener('click', (e) => openPlan(e.currentTarget, e.detail === 0));
$('btn-plan-menu').addEventListener('click', (e) => openPlan(e.currentTarget, e.detail === 0));
window.addEventListener('keydown', (e) => {
  if ($('admin-dialog').open) return;
  // 받은 기록 카드가 떠 있는 동안 키 입력으로 뒤의 게임을 시작하지 않게 한다
  if (sharedOpen()) {
    if (e.code === 'Escape') $('btn-shared-play').click();
    return;
  }
  // 캠프 계획도 같다: Esc는 그 화면만 닫는다(메뉴에서 열었으면 메뉴로 돌아간다)
  if (planUI.isOpen()) {
    if (e.code === 'Escape') planUI.close();
    return;
  }
  // 버튼에 포커스가 있으면 스페이스/엔터는 그 버튼 몫(소리 버튼을 눌렀는데 게임이 시작되지 않게)
  const onButton = e.target && e.target.tagName === 'BUTTON';
  if (game && !game.started && !onButton && (e.code === 'Enter' || e.code === 'Space')) start();
  // 완성 카드가 떠 있는 동안에는 그 카드가 먼저다
  if (game && e.code === 'Escape' && game.started && !anyCardOpen()) toggleMenu();
});
// 마우스·터치로 누른 버튼은 포커스를 놓는다(나중에 스페이스가 그 버튼을 또 누르지 않게). 키보드 클릭은 detail이 0
document.addEventListener(
  'click',
  (e) => {
    const b = e.detail > 0 && e.target && e.target.closest ? e.target.closest('button') : null;
    if (b) b.blur();
  },
  true,
);
$('btn-sound').addEventListener('click', () => {
  if (!game) return;
  // 켤 때는 setMuted가 오디오를 깨운다. 시작 화면에서 눌러도 게임은 시작되지 않는다
  game.audio.setMuted(!game.audio.muted);
  setSoundButton();
});
// 화면 거리: 멀리(기본, 세로 화면은 넓게 본다) / 가까이(카메라 거리 ×0.8). 이 브라우저에 기억하고, 모르는 값이면 멀리
const VIEW_KEY = 'tuna-camp-view';
function loadNear() {
  try {
    return localStorage.getItem(VIEW_KEY) === 'near';
  } catch {
    return false;
  }
}
function setViewButtons() {
  $('btn-view-far').setAttribute('aria-pressed', game.camNear ? 'false' : 'true');
  $('btn-view-near').setAttribute('aria-pressed', game.camNear ? 'true' : 'false');
}
for (const [id, near] of [['btn-view-far', false], ['btn-view-near', true]]) {
  $(id).addEventListener('click', () => {
    if (!game) return;
    game.setCamNear(near);
    try {
      localStorage.setItem(VIEW_KEY, near ? 'near' : 'far');
    } catch {
      /* 저장소가 막혀 있으면 이번 접속에서만 */
    }
    setViewButtons();
  });
}
$('btn-menu').addEventListener('click', () => toggleMenu(true));
$('btn-resume').addEventListener('click', () => toggleMenu(false));
// 바다에 나가 있을 때만 보인다: 잡은 것을 다 싣고 바로 돌아온다
$('btn-ashore').addEventListener('click', () => {
  const p = game && game.pilot;
  if (p && p.canHome) p.goHome('menu');
  toggleMenu(false);
});
$('btn-reset').addEventListener('click', () => {
  $('reset-confirm').hidden = false;
  $('btn-reset').hidden = true;
});
$('btn-reset-no').addEventListener('click', () => {
  $('reset-confirm').hidden = true;
  $('btn-reset').hidden = false;
});
$('btn-reset-yes').addEventListener('click', () => {
  game.opts.noSave = true;
  if (!adminRunning) Game.clearSave();
  location.reload();
});
$('btn-continue').addEventListener('click', (e) => {
  $('finale').hidden = true;
  // 메뉴가 열려 있으면 카드만 닫고 게임은 멈춰 둔다.
  syncPause();
  if (game.paused) $('btn-resume').focus();
  // 엔터·스페이스로 닫으면 숨은 단추에 포커스가 남는 브라우저가 있다: 그러면 이동 키가 카드(대화 상자) 몫으로 막힌다(input.js)
  else e.currentTarget.blur();
});
// 2단계(박람회) 완성 카드
$('btn-continue2').addEventListener('click', (e) => {
  $('finale2').hidden = true;
  syncPause();
  if (game.paused) $('btn-resume').focus();
  else e.currentTarget.blur();
});
$('btn-retry2').addEventListener('click', () => {
  $('finale2').hidden = true;
  toggleMenu(true);
  $('reset-confirm').hidden = false;
  $('btn-reset').hidden = true;
});
// 3단계(대관식) 완성 카드
$('btn-continue3').addEventListener('click', (e) => {
  $('finale3').hidden = true;
  syncPause();
  if (game.paused) $('btn-resume').focus();
  else e.currentTarget.blur();
});
$('btn-retry3').addEventListener('click', () => {
  $('finale3').hidden = true;
  toggleMenu(true);
  $('reset-confirm').hidden = false;
  $('btn-reset').hidden = true;
});
// 4단계 완성 카드(#finale4)에도 계속 장사하기와 새 캠프로 기록 도전 단추를 잇는다.
for (const id of CARD_IDS) {
  const n = Number(id.slice(6));
  if (!(n >= 4)) continue;
  $(`btn-continue${n}`).addEventListener('click', (e) => {
    $(id).hidden = true;
    syncPause();
    if (game.paused) $('btn-resume').focus();
    else e.currentTarget.blur();
  });
  $(`btn-retry${n}`).addEventListener('click', () => {
    $(id).hidden = true;
    toggleMenu(true);
    $('reset-confirm').hidden = false;
    $('btn-reset').hidden = true;
  });
}
$('btn-retry').addEventListener('click', () => {
  // 바로 지우지 않고 메뉴의 '처음부터' 확인을 펼쳐 둔다(지우는 건 여전히 '처음부터'를 눌러야)
  $('finale').hidden = true;
  toggleMenu(true);
  $('reset-confirm').hidden = false;
  $('btn-reset').hidden = true;
});
$('btn-reload').addEventListener('click', () => location.reload());
// play land 사이트 빌드에서만: 허브로 돌아가는 단추와 사이트의 서비스 워커(playland.js)
initPlayLand({ save: () => game && game.save() });
document.addEventListener('visibilitychange', () => {
  if (!game) return;
  if (document.hidden) {
    game.save();
    game.audio.suspend();
    game.input.reset();
  } else if (game.started) game.audio.resume();
});
window.addEventListener('pagehide', () => game && game.save());
// 컨텍스트를 잃으면 저장해 두고, 돌아오면 새로 고친다(부팅 때 한 번 구운 환경맵은 three.js가 다시 만들지 않는다)
canvas.addEventListener('webglcontextlost', () => game && game.save());
canvas.addEventListener('webglcontextrestored', () => location.reload());
// iOS는 user-scalable=no를 무시한다: 핀치로 페이지가 확대되지 않게
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
// 안드로이드 길게 누르기 메뉴
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// iOS는 회전 직후 resize에서 예전 크기를 알려 준다
window.addEventListener('orientationchange', () => setTimeout(() => game && game.resize(), 250));

// 점검용 공원. 땅을 맡은 쪽이 game.park를 아직 안 지었으면 여기서 지어 단계 모듈 줄에 세운다(update·cameraBounds·alertHold를 게임이 부른다)
function debugPark(game) {
  if (!game.park) {
    // 단계 모듈이라면 답해야 하는 물음 둘(봇 할 일·완성 조건)에는 할 말이 없다
    game.park = Object.assign(new Park(game), { botIntents: () => null, finaleNeeds: () => null });
    game.modArr.push(game.park);
  }
  return game.park;
}

async function init() {
  // 시작 화면 문구가 먼저 그려지게 한 프레임 쉬고 세계를 짓는다
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  try {
    game = new Game(canvas, opts);
  } catch (e) {
    showFatal('webgl');
    throw e;
  }
  game.setCamNear(loadNear(), true);
  setViewButtons();
  // 완성 카드(1~4단계)가 뜨기 직전에 부른다.
  game.onFinale = () => {
    // 단계 끝을 사고 카드가 뜨기를 기다리는 동안 연 캠프 계획은 두 화면이 겹치지 않게 닫는다.
    if (planUI.isOpen()) planUI.close();
  };
  // 글꼴을 늦게 불러오므로 글꼴이 도착할 때마다 패드 가격과 캔버스 글씨 간판을 다시 그리고 말풍선 폭을 다시 잰다
  const refreshText = () => {
    for (const p of game.allPads) {
      if (!p.skin) continue;
      p.skin.last = '';
      // 시작 화면·메뉴에서는 패드가 스스로 다시 그리지 않는다
      p.redraw();
    }
    game.ui.remeasure();
    if (game.refreshSigns) game.refreshSigns();
  };
  try {
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(refreshText).catch(() => {});
      if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refreshText);
    }
  } catch {
    /* 글꼴 API가 없으면 대체 글꼴 그대로 */
  }
  const hot = window.claude && window.claude.hot;
  try {
    if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ save: game.serialize() }));
  } catch {
    /* 뷰어 밖에서는 없다 */
  }
  let last = performance.now();
  let fails = 0;
  const loop = (now) => {
    // 연달아 1초 넘게 터졌으면 알림을 띄웠으니 멈춘다
    if (fails >= 60) return;
    // 한 프레임이 예외를 던져도 다음 프레임은 돈다
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    try {
      game.frame(dt);
      fails = 0;
    } catch (e) {
      if (fails === 0) console.error(e);
      fails++;
      if (fails === 60) showFatal('crash');
    }
  };
  requestAnimationFrame(loop);

  // 판을 바꾸는 손잡이(give·teleport·simulate·bot)를 쓴 판은 연습 판이다(기록·완주 수에 안 남는다)
  window.tunaDock = {
    get game() {
      return game;
    },
    start,
    bot: (on = true, mode = 'full', route = null) => game.autopilot.set(on, mode, route),
    give: (n) => {
      taint();
      game.addMoney(n);
    },
    teleport: (x, z) => {
      taint();
      game.player.x = x;
      game.player.z = z;
      // 순간 이동은 멈춘 채 내려선다(남은 걸음이 서서 싣기 문턱을 막지 않게)
      game.player.vx = game.player.vz = game.player.speed = 0;
      game.player.root.position.set(x, game.player.root.position.y, z);
      game.player.updateSled(true);
      game.updateCamera(0, true);
    },
    simulate: (sec) => {
      taint();
      game.simulate(sec);
    },
    // 점검할 단계로 바로 간다. 앞 단계 해금과 끝 조건을 채우고 n단계 문을 살 돈을 준다.
    jump: (n) => {
      taint();
      game.debugJump(n);
    },
    // 점검용: 빌드를 다시 하지 않고 값과 가격을 바꿔 본다. 시작하기 전에 부른다
    tune: (fn) => {
      taint();
      fn({ ECON, UNLOCKS });
      for (const p of game.pads) p.redraw();
    },
    // 점검용: 4단계 없이 바로 바다로 나간다. sail({ sea, voyage, hearts, friends, ups, bait, deep })
    sail: (o = {}) => {
      taint();
      return startVoyage(game, { sea: 1, voyage: 2, hearts: [0, 0, 0], friends: 0, ups: {}, bait: [0, 0, 0], onHome: (r) => game.addMoney(r.money), ...o });
    },
    // 점검용: cam({x,z,y,dist,yaw,pitch}) 각도는 도 단위, cam(null)로 해제
    cam: (c) => {
      game.debugCam = c ? { x: c.x, z: c.z, y: c.y, dist: c.dist ?? 8, yaw: ((c.yaw ?? -20) * Math.PI) / 180, pitch: ((c.pitch ?? 15) * Math.PI) / 180 } : null;
    },
    freeze: (on = true) => {
      game.frozen = on;
    },
    // 점검용: 친구 n마리의 공원을 바로 연다 / n번 놀이기구를 탄다 / n번째 친구가 태워 오는 것부터 본다
    park: (n = 3) => {
      taint();
      const P = debugPark(game);
      P.open(n);
      P.setLetters(n);
      if (n >= 3 && !P.track) P.track = PRESET;
      return P;
    },
    ride: (n = 1) => {
      taint();
      return window.tunaDock.park(n).ride(n);
    },
    ferry: (n = 1) => {
      taint();
      const P = n > 1 ? window.tunaDock.park(n - 1) : debugPark(game);
      return P.ferry(n, () => P.setLetters(n, true));
    },
    // 점검용: 친구 셋의 공원에서 「개장의 밤」을 바로 연다. host는 grandnight.js 머리말
    grand: (host = {}) => {
      const P = window.tunaDock.park(3);
      game.mood.setNight(3, 0);
      const night = (game.night = game.night || new GrandNight(P, host));
      night.host = host;
      return night.start() && night;
    },
    state: () => ({ money: game.money, unlocked: [...game.unlocked], log: game.unlockLog, stats: { ...game.stats }, tut: game.tut }),
  };
  if (hot && typeof hot.ready === 'function') hot.ready(boot);
  else boot(hot && hot.data);
}

init();
