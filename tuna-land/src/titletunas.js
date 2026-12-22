// 이 기기에서 마지막 단계(4단계 '개장의 밤')까지 끝낸 판 수만큼 시작 화면에 금빛 참치가 나타난다.
// 금빛 참치는 TITLE_MAX마리까지 바다를 돌다가 게임을 시작하면 물속으로 들어간다.
// game.js의 celebrate는 마지막 단계에서 stageResult().fair인 판만 addFinal로 센다.
import { TunaBatch } from './art/tuna.js';
import { quiet } from './fx.js';

// FINALS_KEY는 완료 횟수를 기록한다. OLD_FAREWELL_KEY는 다섯 단계 판의 옛 저장(규칙 6 이하)의 완료 횟수를 읽는 데만 쓴다.
const FINALS_KEY = 'tuna-camp-finals-v1';
const OLD_FAREWELL_KEY = 'tuna-camp-farewells-v1';
const TITLE_MAX = 12;
// 시작 화면 참치가 도는 자리(캠프 북쪽 바다: 타이틀 카메라가 비추는 바다)
const TITLE_RING = { x: -3.0, z: -11.0, rx: 4.6, rz: 1.3 };

// 생김새만 흔드는 난수(게임 난수 차례와 따로)
let vs = 0x2c1b3c6d;
const vr = () => {
  vs = (Math.imul(vs, 1664525) + 1013904223) >>> 0;
  return vs / 4294967296;
};

function readCount(key) {
  try {
    const raw = localStorage.getItem(key);
    const d = raw ? JSON.parse(raw) : null;
    const n = d && typeof d.n === 'number' && Number.isFinite(d.n) ? Math.max(0, Math.min(999, Math.floor(d.n))) : 0;
    const ids = d && Array.isArray(d.ids) ? d.ids.filter((x) => typeof x === 'string').slice(-40) : [];
    return { n, ids };
  } catch {
    return { n: 0, ids: [] };
  }
}

// n은 두 저장 키의 완료 횟수를 합친 값이고 ids는 FINALS_KEY의 판 이름표다.
function loadFinals() {
  const now = readCount(FINALS_KEY);
  const old = readCount(OLD_FAREWELL_KEY);
  return { n: Math.min(999, now.n + old.n), ids: now.ids, fresh: now.n, old: old.n };
}

// 판 runId가 마지막 단계 끝을 열었다(한 판에 한 번)
export function addFinal(runId) {
  const d = readCount(FINALS_KEY);
  if (!runId || d.ids.includes(runId)) return d.n;
  d.n = Math.min(999, d.n + 1);
  d.ids.push(runId);
  try {
    localStorage.setItem(FINALS_KEY, JSON.stringify({ n: d.n, ids: d.ids.slice(-40) }));
  } catch {
    /* 저장소가 막혀 있으면 세지 않는다 */
  }
  return d.n;
}

// 금빛 참치 묶음은 인스턴스 하나로 황금 몸을 그린다(그림자 없음). bootTitleTunas가 프레임마다 갱신한다.
let GOLD = null;
function goldBatch(game) {
  if (!GOLD || GOLD.scene !== game.scene) {
    GOLD = quiet(() => new TunaBatch(game.scene, 48, { detail: 0.3, shadow: false, gold: true }));
    GOLD.scene = game.scene;
  }
  return GOLD;
}

// 시작 화면의 작은 금빛 참치 떼: 캠프 북쪽 바다를 줄지어 돈다. 게임을 시작하면 물속으로 들어가 사라진다
class TitleSwimmers {
  constructor(game, n) {
    this.game = game;
    const B = goldBatch(game);
    this.fish = [];
    for (let i = 0; i < n; i++) {
      const o = B.add(1.3 + vr() * 0.3, { speed: 8, amp: 0.9 });
      o.rotation.order = 'YXZ';
      game.scene.add(o);
      this.fish.push({ o, a: (i / n) * Math.PI * 2 * 0.55, r: 0.85 + vr() * 0.3, ph: vr() * 6.28, hopT: 1 + vr() * 6, hop: 0 });
    }
    this.k = 1;
    this.last = null;
  }

  update(t) {
    const dt = this.last === null ? 0 : Math.min(0.1, Math.max(0, t - this.last));
    this.last = t;
    const want = this.game.started ? 0 : 1;
    if (this.k === want && want === 0) return;
    this.k = Math.max(0, Math.min(1, this.k + Math.sign(want - this.k) * dt * 0.8));
    const R = TITLE_RING;
    for (const f of this.fish) {
      f.a += dt * 0.32;
      const ca = Math.cos(f.a);
      const sa = Math.sin(f.a);
      const x = R.x + ca * R.rx * f.r;
      const z = R.z + sa * R.rz * f.r;
      f.hopT -= dt;
      if (f.hopT <= 0 && f.hop <= 0 && this.k > 0.9) {
        f.hop = 1;
        f.hopT = 2 + vr() * 3;
      }
      let y = -0.08 + Math.sin(t * 1.4 + f.ph) * 0.04 - (1 - this.k) * 1.6;
      let pitch = 0;
      if (f.hop > 0) {
        f.hop = Math.max(0, f.hop - dt / 0.9);
        const k = 1 - f.hop;
        y += Math.sin(k * Math.PI) * 0.8;
        pitch = -Math.cos(k * Math.PI) * 0.7;
        if (f.hop === 0 && this.game.splash && this.k > 0.9) this.game.ripples.spawn(x, z, 0.8, 1.0, 0.03, '#ffd04a');
      }
      f.o.visible = this.k > 0.02;
      f.o.position.set(x, y, z);
      // 도는 방향(+a)의 접선을 본다(모델은 머리가 +z)
      f.o.rotation.set(pitch, Math.atan2(-sa * R.rx, ca * R.rz), 0);
    }
  }
}

// 게임을 지을 때 한 번(game.js): 프레임마다 도는 고리 하나(시작 화면 금빛 참치와 금빛 참치 묶음 갱신)
export function bootTitleTunas(game) {
  const n = loadFinals().n;
  let title = null;
  game.tweens.animate(1e12, () => {
    if (n > 0 && !title && game.world) title = quiet(() => new TitleSwimmers(game, Math.min(n, TITLE_MAX)));
    if (title) title.update(game.t);
    if (GOLD && GOLD.scene === game.scene) GOLD.update();
  });
  // 검사용: 시작 화면 금빛 참치 수와 지금 보이는 수
  game.titleTunas = () => ({ n: title ? title.fish.length : 0, shown: title ? title.fish.filter((f) => f.o.visible).length : 0 });
}
