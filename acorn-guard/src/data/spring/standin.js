// 3.8.0 봄숲: the stand-in stages. Every 2부 stage plays the waves of a 1부 "strength" stage (SEQUEL §5 F5), rewritten for 2부's boards: wave data
// in opening slots (layout.js SLOTS), no burrow escorts (2부 grows burrows from stage 5), no 1부 tips (they name 1부's roads), no returning visits,
// no crowns (2부 crowns start at stage 6). Act 1 starts from these rows (acts/act1.js); stages 5-16 are only these rows in 3.8.0 (never dealt or
// played: CAMPAIGNS.spring.built is 4) so the hero's XP prices see sixteen stages.
//
// A leaf of the data layer: it reads 1부's frozen tables and copies them (structuredClone), never changes them.
import { WAVES } from '../waves.js';
import { CHAPTERS } from '../chapters.js';
import { ENEMIES } from '../enemies.js';
import { WAVE } from '../constants.js';
import { SLOTS } from './layout.js';

// The 1부 stage each 2부 stage plays the strength of (its tiers, story health and windows): SEQUEL §5.
export const SPRING_STRENGTH = Object.freeze([1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18, 20]);
export const SPRING_STAGES = SPRING_STRENGTH.length;
// Stage 1 keeps five of 1부 stage 1's rows: w4, the crowned weasel pack, has nothing to crown in 2부.
const STAGE1_ROWS = [0, 1, 2, 4, 5];

export function deepFreeze(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); }
  return v;
}
const isLeader = g => !!ENEMIES[g.enemy].boss;
// The waves of stand-in stage `st`: 1부 stage strength[st-1]'s arranged rows, rewritten (above). A group on a slot this stage has not opened moves to
// the open slot with the least ordinary health so far in its wave (ties in N, E, W, S order); leaders walk the newest open slot and keep their delay.
export function standinWaves(st) {
  const k = SPRING_STRENGTH[st - 1], rows = structuredClone(WAVES[k - 1]);
  const open = SLOTS.slice(0, Math.min(st, 4)), newest = open.at(-1);
  return (st === 1 ? STAGE1_ROWS.map(i => rows[i]) : rows).map((row, i, kept) => {
    const finale = i === kept.length - 1, { tip, groups, ...wave } = row, hp = Object.fromEntries(open.map(slot => [slot, 0]));
    const out = [];
    for (const g of groups) {
      if (g.escort || (isLeader(g) && !finale)) continue;
      if (g.elite) { g.count *= WAVE.eliteHp; g.elite = false; delete g.pack; }
      if (isLeader(g)) g.path = newest;
      else {
        if (!open.includes(g.path)) g.path = open.reduce((best, slot) => hp[slot] < hp[best] ? slot : best, open[0]);
        hp[g.path] += g.count * ENEMIES[g.enemy].hp;
      }
      out.push(g);
    }
    return { ...wave, groups: out };
  });
}
// The species a run first meets on stage `st` (leaders apart), and the waves (1-based) where each first comes.
function debutsOf(waves, seen) {
  const fresh = [], at = new Set();
  waves.forEach((w, i) => w.groups.forEach(g => {
    if (isLeader(g) || seen.has(g.enemy)) return;
    seen.add(g.enemy); fresh.push(g.enemy); at.add(i + 1);
  }));
  return { fresh, at: [...at].sort((a, b) => a - b) };
}
const tour = (paths, seconds = 5) => ({ paths, seconds });
const TEXT = {
  1: ['눈 녹는 아침', '개울가 북쪽 길에 첫 굴이 열렸어요. 빈 터에서 카드를 눌러 첫 초소를 지어요.', '개울가가 조용해졌어요. 다음엔 어느 쪽 굴이 열릴까요?'],
  2: ['개울 건너', '개울 건너편에도 굴이 열렸어요. 새 길도 함께 지켜요.', '개울물이 조금 더 불었어요. 또 다른 굴이 들썩여요.'],
  3: ['징검다리', '징검다리 너머로 굴이 또 열렸어요. 세 길을 함께 살펴요.', '징검다리 위가 조용해졌어요. 남쪽 굴도 곧 열려요.'],
  4: ['수달 바위', '남쪽 굴까지 모두 열렸어요. 네 길을 모두 지켜요.', '개울가 네 길을 모두 지켰어요. 숲 친구들이 도토리를 나눠 줘요.'],
};
// A stand-in stage row: every field chapter(), restore, leaks, the briefing and the result read (spring-waves test). `gift` comes from the gift
// tool's table (spring/chapters.js); `zone`, `visit`, `debut` and `gear` are act 1's (acts/act1.js sets them on its rows).
export function standinChapter(st, waves, seen) {
  const k = SPRING_STRENGTH[st - 1], row = CHAPTERS[k - 1], { fresh, at } = debutsOf(waves, seen);
  const bosses = [...new Set(waves.at(-1).groups.filter(isLeader).map(g => g.enemy))];
  const [name, intro, clear] = TEXT[st] ?? ['봄숲 ' + st, '봄숲 이야기는 다음 업데이트에서 이어져요.', '봄숲 이야기는 다음 업데이트에서 이어져요.'];
  return {
    id: st, name, intro, clear,
    newPaths: st <= 4 ? [SLOTS[st - 1]] : [], newEnemies: fresh, bosses, boss: bosses[0],
    spotlight: [...(row.spotlight ?? [])], unlock: st === 1 ? [...CHAPTERS[0].unlock] : [],
    ...(row.barnBites && { barnBites: { ...row.barnBites } }),
    ...(st === 1 && { starter: ['sling', 'shroom'] }),
    tour: tour(st <= 4 ? [SLOTS[st - 1]] : []),
    buildTime: st === 1 ? 0 : [5, 9, 13].includes(st) ? 18 : 12, countdown: st === 1 ? 6 : 5,
    ...(st === 1 && { startMoney: 720 }),
    debut: at,
  };
}
// All sixteen stand-in stages, rows and waves.
export function standins() {
  const seen = new Set(), waves = [], chapters = [];
  for (let st = 1; st <= SPRING_STAGES; st++) {
    const w = standinWaves(st);
    waves.push(w);
    chapters.push(standinChapter(st, w, seen));
  }
  return { waves, chapters };
}
export const STANDIN = deepFreeze(standins());
