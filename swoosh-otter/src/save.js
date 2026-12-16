// 저장: 이 기기의 localStorage 한 칸. 깨졌거나 옛 모양이어도 기본값으로 채워 읽는다.
import { SLEDS } from './render/models.js';

const KEY = 'swoosh-otter-save-v1';
export const STAGE_COUNT = 20;

// 강화: 단계마다 값과 값(조개)
export const UPGRADES = {
  magnet: { name: '조개 자석', line: '조개를 더 멀리서 끌어와요', levels: [0, 0.7, 1.4, 2.2], prices: [300, 900, 2000], unit: (v) => (v ? `+${v.toFixed(1)}m` : '기본') },
  fever: { name: '신바람 시간', line: '물고기 무적 시간이 길어져요', levels: [4, 5, 6, 7], prices: [300, 900, 2000], unit: (v) => `${v}초` },
  boost: { name: '출발 부스트', line: '출발하자마자 슝!', levels: [0, 1.2, 1.9, 2.6], prices: [400, 1000, 2200], unit: (v) => (v ? `${v}초` : '없음') },
  heart: { name: '여벌 하트', line: '하트가 하나 더', levels: [3, 4], prices: [2500], unit: (v) => `하트 ${v}` },
};

export function defaults() {
  return {
    v: 1,
    shells: 0,
    cleared: Array(STAGE_COUNT).fill(false),
    pearls: Array(STAGE_COUNT).fill(0), // 진주 셋을 비트로
    bestMult: Array(STAGE_COUNT).fill(0),
    endless: 0, // 끝없는 비탈 최고 거리(m)
    sled: 'belly',
    owned: ['belly'],
    up: { magnet: 0, fever: 0, boost: 0, heart: 0 },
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
    const out = { ...d };
    out.shells = num(raw.shells, 0, 1e9, 0);
    out.endless = num(raw.endless, 0, 1e7, 0);
    out.plays = num(raw.plays, 0, 1e9, 0);
    for (let i = 0; i < STAGE_COUNT; i++) {
      out.cleared[i] = !!raw.cleared?.[i];
      out.pearls[i] = num(raw.pearls?.[i], 0, 7, 0);
      out.bestMult[i] = num(raw.bestMult?.[i], 0, 5, 0);
    }
    const ids = SLEDS.map((s) => s.id);
    out.owned = Array.isArray(raw.owned) ? [...new Set(['belly', ...raw.owned.filter((x) => ids.includes(x))])] : ['belly'];
    out.sled = out.owned.includes(raw.sled) ? raw.sled : 'belly';
    for (const k of Object.keys(UPGRADES)) out.up[k] = num(raw.up?.[k], 0, UPGRADES[k].levels.length - 1, 0);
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

export const pearlCount = (s) => s.pearls.reduce((a, b) => a + ((b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1)), 0);
// 열린 스테이지: 첫 스테이지, 또는 앞 스테이지를 깼으면
export const unlocked = (s, i) => i === 0 || s.cleared[i - 1];
export const endlessOpen = (s) => s.cleared[4];
// 탄 사람 옵션(강화 반영)
export function riderOpts(s) {
  return {
    hearts: UPGRADES.heart.levels[s.up.heart],
    magnet: UPGRADES.magnet.levels[s.up.magnet],
    feverTime: UPGRADES.fever.levels[s.up.fever],
    startBoost: UPGRADES.boost.levels[s.up.boost],
  };
}
