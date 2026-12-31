// 5.0.0 진동 (docs/V5-DIRECTION.md F9). 두 화면이 이 함수 하나를 쓴다. 진동에만 담는 정보는 없다: 저마다 소리와 글이 따로 있다.
// 무늬는 [울림, 쉼, 울림, ...] ms (E3-E7).
export const V5_HAPTICS = Object.freeze({ form: [25], finale: [20, 60, 55], pair: [18], grab: [15, 40, 35], boss: [30, 90, 30, 90, 60], bell: [50, 70, 50], fall: [70], heavy: [40, 50, 25], lost: [35], phase: [30, 60, 30], end: [60, 80, 90] });
const RANK = ['pair', 'lost', 'form', 'heavy', 'phase', 'grab', 'finale', 'bell', 'boss', 'fall', 'end'];
const SETS = new Set(['fence/hit1', 'fence/hit2', 'fence/broken', 'rock/rolling', 'mound/open', 'pines/felled', 'pile/rolling']);
export function hapticOf(e) {
  switch (e.type) {
    case 'evolve': return e.level >= 3 ? 'finale' : 'form';
    case 'resonance': return e.on ? 'pair' : null;
    case 'sackBack': return e.by === 'hero' && e.left <= 3 ? 'grab' : null;
    case 'sackLost': return e.value > 1 ? 'lost' : null;
    case 'spawn': return e.boss && !e.decoy ? 'boss' : null;
    case 'bossPhase': return e.phase > 1 ? 'phase' : null;
    case 'bossDown': return 'fall';
    case 'rollHit': return 'heavy';
    case 'lastBell': return 'bell';
    case 'set': return SETS.has(e.kind + '/' + e.state) ? 'heavy' : null;
    case 'lost': return 'end';
    default: return null;
  }
}
// enabled(): 설정의 '진동'. reduced(): 움직임 줄이기면 울림이 반이다. 100ms에 한 번, 한 묶음에서는 가장 센 것 하나만 난다.
export function createHaptics({ enabled = () => true, reduced = () => false, now = () => performance.now(), vibrate = p => globalThis.navigator?.vibrate?.(p) } = {}) {
  let last = -Infinity;
  function buzz(pattern) {
    if (!enabled() || now() - last < 100 || globalThis.document?.hidden || globalThis.navigator?.userActivation?.hasBeenActive === false) return false;
    last = now();
    const list = [].concat(pattern);
    try { vibrate(reduced() ? list.map((ms, i) => i & 1 ? ms : Math.ceil(ms / 2)) : list); } catch { return false; }
    return true;
  }
  const events = list => { let best = -1; for (const e of list) best = Math.max(best, RANK.indexOf(hapticOf(e))); return best >= 0 && buzz(V5_HAPTICS[RANK[best]]); };
  return { buzz, events };
}
