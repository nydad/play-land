// The one-stage trial '도토리 곳간' (CAMPAIGNS.hoard; built only with TRIAL=hoard, see vite.config.js). Two rules: the acorns in the barn are both
// the purse and the life, and an animal that got in runs back up its road with what it took. Every number of the stage is in this file.
import { MAP } from './map.js';
import { CHAPTERS } from './chapters.js';

// Two sites that reach the last bend twice over are left out: one tower there would hold the stage alone. No crates.
const SHUT = ['F1', 'A2'];
export const HOARD_MAP = Object.freeze({ ...MAP, crateSpots: Object.freeze([]), plots: Object.freeze(MAP.plots.filter(p => !SHUT.includes(p.id))) });

// first: the stage opens with a mouse (hp times as tough) already running from the door with a sack. homePace: how much faster a thief runs (a leader keeps its pace).
// heroHome: what the hero's throw does to a thief. full: the stock that draws the barn full. low: the stock the HUD calls low. near: how far down the road (m) an animal alarms a low barn. road: its length.
export const HOARD = Object.freeze({ full: 400, low: 40, near: 62, road: 92, homePace: 1.25, heroHome: 3, first: Object.freeze({ enemy: 'mouse', path: 'N', sack: 40, hp: 5 }),
  hp: Object.freeze({ mouse: 32, ant: 9, weasel: 85, beetle: 480, crow: 85, raccoon: 200, boar: 4200 }),
  coins: Object.freeze({ mouse: 10, ant: 2, weasel: 10, beetle: 40, crow: 15, raccoon: 15, boar: 0 }) });
// What an animal takes at the door. The boar takes the lot.
const bites = { mouse: 20, ant: 4, weasel: 20, beetle: 60, crow: 30, raccoon: 30, boar: 99999 };

const g = (enemy, count, interval, delay = 0, hpScale = 1) => ({ enemy, count, interval, delay, path: 'N', elite: false, hpScale });
export const HOARD_WAVES = [[
  { groups: [g('mouse', 8, 2, 3, 2)] },
  { groups: [g('ant', 50, 0.2, 0, 1.4)] },
  { groups: [g('weasel', 14, 0.8)] },
  { groups: [g('beetle', 4, 4), g('mouse', 12, 1, 8, 2.5)] },
  { groups: [g('crow', 14, 0.9)] },
  { groups: [g('raccoon', 6, 2), g('ant', 70, 0.18, 5, 2.6)] },
  { groups: [g('boar', 1, 1), g('ant', 50, 0.2, 24, 2.8), g('weasel', 14, 0.9, 40, 1.5), g('crow', 6, 1.2, 46, 1.3)] },
]];
const { starter, spotlight, tour, ...one } = CHAPTERS[0];
export const HOARD_CHAPTERS = [{ ...one, startMoney: 150, countdown: 12, rests: [0, 9, 17, 12, 20, 14, 22], barnBites: bites }];
export const HOARD_TUNING = { countMul: [1], intervalMul: [1], tempo: [1], coinMul: [1], chapterHpMul: [1], bossHpMul: [1], speedMul: [1.29],
  roadFactor: {}, returnBossHp: [1], returnBossSpeed: [1], finaleBossSpeed: { 1: { boar: 1.1 } }, finaleHpByBoss: {}, xpBase: 1e9, xpGrowth: 1, ultCost: [3700] };
