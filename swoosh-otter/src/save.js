// 저장: 이 기기의 localStorage 한 칸. 깨졌거나 옛 모양(1.x)이어도 기본값으로 채워 읽는다.
import { SLEDS } from './render/models.js';

const KEY = 'swoosh-otter-save-v1';
export const STAGE_COUNT = 20;

// 강화: 단계마다 값과 값(조개)
export const UPGRADES = {
  boost: { name: '출발 부스트', line: '출발 신호에 늦어도 슝! 앞으로', levels: [0, 0.6, 1.1, 1.6], prices: [300, 900, 2000], unit: (v) => (v ? `+${v.toFixed(1)}초` : '없음') },
  magnet: { name: '조개 자석', line: '조개를 더 멀리서 끌어와요', levels: [0, 0.8, 1.5, 2.3], prices: [250, 800, 1800], unit: (v) => (v ? `+${v.toFixed(1)}m` : '기본') },
  pad: { name: '패드 힘', line: '노란 화살표를 밟으면 더 빨라져요', levels: [1, 1.12, 1.24, 1.36], prices: [400, 1100, 2400], unit: (v) => `x${v.toFixed(2)}` },
  flip: { name: '공중제비 힘', line: '공중제비 착지 가속이 세져요', levels: [1, 1.2, 1.4, 1.6], prices: [350, 1000, 2200], unit: (v) => `x${v.toFixed(1)}` },
};
// 별 셋: 3등 안에 골인, 1등, x5 착지
export const STAR_NAMES = ['3등 안에 골인', '1등으로 골인', '결승 점프 x5'];

export function defaults() {
  return {
    v: 2,
    shells: 0,
    cleared: Array(STAGE_COUNT).fill(false),
    stars: Array(STAGE_COUNT).fill(0), // 별 셋을 비트로
    best: Array(STAGE_COUNT).fill(0), // 가장 좋은 등수(0: 아직)
    bestMult: Array(STAGE_COUNT).fill(0),
    endless: 0, // 끝없는 비탈 최고 거리(m)
    sled: 'belly',
    owned: ['belly'],
    up: { boost: 0, magnet: 0, pad: 0, flip: 0 },
    sfx: true,
    music: true,
    plays: 0,
    seen: {}, // 한 번 본 안내
  };
}

export function load() {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return d;
    const num = (v, lo, hi, def) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def);
    const out = { ...d, up: { ...d.up } };
    out.shells = num(raw.shells, 0, 1e9, 0);
    out.endless = num(raw.endless, 0, 1e7, 0);
    out.plays = num(raw.plays, 0, 1e9, 0);
    for (let i = 0; i < STAGE_COUNT; i++) {
      out.cleared[i] = !!raw.cleared?.[i];
      out.stars[i] = raw.v >= 2 ? num(raw.stars?.[i], 0, 7, 0) : (out.cleared[i] ? 1 : 0);
      out.best[i] = raw.v >= 2 ? num(raw.best?.[i], 0, 5, 0) : 0;
      out.bestMult[i] = num(raw.bestMult?.[i], 0, 5, 0);
    }
    const ids = SLEDS.map((s) => s.id);
    out.owned = Array.isArray(raw.owned) ? [...new Set(['belly', ...raw.owned.filter((x) => ids.includes(x))])] : ['belly'];
    out.sled = out.owned.includes(raw.sled) ? raw.sled : 'belly';
    if (raw.v >= 2) {
      for (const k of Object.keys(UPGRADES)) out.up[k] = num(raw.up?.[k], 0, UPGRADES[k].levels.length - 1, 0);
    } else if (raw.up && typeof raw.up === 'object') {
      // 1.x 강화: 자석·출발 부스트는 단계를 잇고, 없어진 강화(신바람 시간·여벌 하트)는 조개로 돌려준다
      out.up.magnet = num(raw.up.magnet, 0, 3, 0);
      out.up.boost = num(raw.up.boost, 0, 3, 0);
      const fever = num(raw.up.fever, 0, 3, 0), heart = num(raw.up.heart, 0, 1, 0);
      out.shells += [0, 300, 1200, 3200][fever] + (heart ? 2500 : 0);
    }
    out.sfx = raw.sfx !== false;
    out.music = raw.music !== false;
    out.seen = raw.seen && typeof raw.seen === 'object' ? { ...raw.seen } : {};
    return out;
  } catch {
    return d;
  }
}

export function store(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 사생활 모드 등에서 저장이 막혀도 게임은 계속된다
  }
}

export const starCount = (s) => s.stars.reduce((a, b) => a + ((b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1)), 0);
// 열린 스테이지: 첫 스테이지, 또는 앞 스테이지를 깼으면(3등 안)
export const unlocked = (s, i) => i === 0 || s.cleared[i - 1];
export const endlessOpen = (s) => s.cleared[4];
// 탄 사람 옵션(강화 반영)
export function riderOpts(s) {
  return {
    startBoost: UPGRADES.boost.levels[s.up.boost],
    magnet: UPGRADES.magnet.levels[s.up.magnet],
    padPower: UPGRADES.pad.levels[s.up.pad],
    flipPower: UPGRADES.flip.levels[s.up.flip],
  };
}
// 등수 보너스(조개)
export const PLACE_BONUS = [0, 80, 50, 30, 10, 5];
