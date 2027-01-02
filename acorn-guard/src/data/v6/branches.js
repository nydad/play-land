// 6.0.0 tower numbers (G4: fix the branches that win nothing, soften the hard tags). Owner: POWER. Read only under s.run.v6.
import { MATCHUP } from '../constants.js';
import { TOWERS } from '../towers.js';

// Fields laid over data/towers.js rows (after its RANGE_SCALE and HIGH_LEVEL passes: these are final numbers): key = family id (levels 1-3, index level-1)
// or branch id (levels 4-5, index level-4). Any field of the row may be replaced (dmg, rate, range, splash, shots, hunt, pulse, slow, beam, ...), a beam
// or burst as a whole object; air and dtype too. desc (branch) replaces the card's sentence.
// `grow` makes a row from 4.0.0's: its damage fields times `k`, with `extra` laid on top.
const rows = { ...Object.fromEntries(Object.values(TOWERS).map(f => [f.family, f.levels])),
  ...Object.fromEntries(Object.values(TOWERS).flatMap(f => Object.values(f.branches).map(b => [b.id, b.levels]))) };
// One dial for the whole army (1 = the numbers below as written): the openings of this file (softer tags, a share against flyers, early awakenings) make
// every board stronger, and this takes as much back, so the acorn and animal curves stay THREAT's to tune.
export const ARMY = 0.75;
const round = v => Math.round(v * 100) / 100;
function grow(id, ks, extras = []) {
  return rows[id].map((row, i) => {
    const k = (ks[i] ?? 1) * ARMY, out = {};
    for (const key of ['dmg', 'sting', 'poison']) if (row[key]) out[key] = round(row[key] * k);
    if (row.beam) out.beam = { ...row.beam, base: round(row.beam.base * k) };
    if (row.burst) out.burst = { ...row.burst, dmg: round(row.burst.dmg * k) };
    return { ...out, ...(Array.isArray(extras) ? extras[i] : extras) };
  });
}
const hunt = (mul, tags, boss) => ({ hunt: { mul, tags, ...(boss !== undefined && { boss }) } });
// What each branch is the best at (tools/v6-duel.mjs; docs/V6.md section 7 has the table):
//   sniper 혼자 오는 큰 적(사거리)   rapid 달리는 동물·까마귀      mortar 뭉친 달팽이 줄          burst 개미 떼
//   flip 갑옷 한 줄                  carpet 두더지 줄             freeze 떼를 오래 붙잡기        jet 왕관·큰 동물 밀어내기
//   queen 갑옷 깎아 주기             hornet 큰 적 녹여 주기       storm 고슴도치                 coil 무당벌레 줄
//   lens 왕관 정예                   prism 무엇이 와도 고르게     fluff 박쥐 떼                  seednet 새를 땅 초소에게 넘기기
//   decoy 대장의 공격 막아 주기      chime 곁의 초소 모두 빠르게
export const BRANCHES = {
  // The starter's edge on runners and flyers was so wide that it led the sky tower on crows (28 against 10 a hundred acorns).
  sling: grow('sling', [1.05, 1.05, 1.05], hunt(1.6, ['runner', 'flying'], 1)),
  cannon: grow('cannon', []), trap: grow('trap', [1.3, 1.3, 1.3]), hive: grow('hive', [1.25, 1.25, 1.25]), shroom: grow('shroom', [1.25, 1.25, 1.25]), mirror: grow('mirror', [1.1, 1.1, 1.1]),
  sniper: grow('sniper', [0.97, 0.94], hunt(3.9, ['armored', 'tank'], 3)),
  rapid: grow('rapid', [1.17, 1.22], hunt(2.2, ['runner', 'flying'], 1.5)),
  mortar: grow('mortar', [1.07, 1.07]),
  burst: grow('burst', [1.06, 1.06]),
  flip: grow('flip', [1.3, 1.35]),
  carpet: grow('carpet', [1.12, 1.12], hunt(2.2, ['hidden'], 1)),
  fountain: grow('fountain', [1.9, 1.7, 1.5]),
  // (4.0.0's ice spring out-hit the cannon on a swarm: it is the one that holds them, not the one that mows them.)
  // Its slow, its freeze and the awakened ice lay over one another: a single spring at a crossing kept the whole stream standing under the mortars, whatever its
  // health (a 2부 stage 10 board lost 20 with it and 920 without it, with nobody at the keys). So it freezes them less often and the ice melts sooner; the slow is its own job and stays whole.
  freeze: grow('freeze', [1.1, 1.1], [{ freezeEvery: 5, freezeDur: 0.7 }, { freezeEvery: 5, freezeDur: 0.8 }]),
  jet: grow('jet', [2.4, 2.4], [{ knock: 2.2, rate: 1.4 }, { knock: 2.8, rate: 1.6 }]),
  queen: grow('queen', [1.2, 1.1], [{ shred: 2.2 }, { shred: 2.5 }]),
  hornet: grow('hornet', [1.05, 1.05], [{ shred: 1, melt: 0.3 }, { shred: 1, melt: 0.5 }]),
  storm: grow('storm', [0.94, 1.02]),
  coil: grow('coil', [1.25, 1.25]),
  // crowd: what the first, second, third ... lens on ONE animal at the same moment is worth (the last entry repeats). Six lenses melted any leader before it had
  // walked ten metres, so mirrors and one partner played as well as a whole board; spread over several animals or roads they lose nothing.
  lens: grow('lens', [1, 0.95], { crowd: [1, 0.6, 0.35] }),
  prism: grow('prism', [0.95, 1.05]),
  dandelion: grow('dandelion', [1.45, 1.35, 1.25], hunt(1.9, ['flying'], 1)),
  fluff: grow('fluff', [1.08, 1.08]),
  seednet: grow('seednet', [1.25, 1.25], [{ ground: 2.2 }, { ground: 3 }]),
  scarecrow: grow('scarecrow', [2.4, 2, 1.7]),
  decoy: grow('decoy', [1.28, 1.28]),
  chime: grow('chime', [1.04, 1.04]),
};
// The card's sentence where 4.0.0's names a number these rules changed.
for (const [id, desc] of Object.entries({
  sniper: '보스·정예·갑옷 한 마리에 좋아요 · 그들에게 두 배 넘게, 아주 멀리서',
  rapid: '빠른 적과 하늘 무리에 좋아요 · 그들에게 두 배 넘게',
  carpet: '두더지 줄에 좋아요 · 숨은 적에 2.2배, 덫을 줄줄이 깔아 여럿을 한꺼번에 튕겨요',
  lens: '보스·정예에 좋아요 · 한 적을 아주 뜨겁게 · 여럿이 같은 적을 비추면 덜 뜨거워요',
})) BRANCHES[id].desc = desc;
// Role tags shown and advised (strong / weak), by family or branch id, e.g. cannon: { weak: ['flying'] }. Absent = data/towers.js.
export const ROLES = {};
// How far the towers together may push one ordinary animal back in `window` s (a leader has its own, smaller allowance): no jet holds an animal for ever.
export const PUSH = { cap: 5, window: 10 };
// Damage type × animal class. rows: 4.0.0's MATCHUP with its one dead corner opened (a shell on a runner). floor / cap: the product (class rows × the
// branch's hunt) is held between them.
export const MATCH = { rows: { ...MATCHUP, fast: { ...MATCHUP.fast, blast: 0.45 }, armored: { ...MATCHUP.armored, blast: 0.6, pierce: 0.45, elec: 0.8 }, swarm: { ...MATCHUP.swarm, pierce: 0.4, beam: 0.65 } }, floor: 0.35, cap: 2.2,
  // A shell of the cannon does its whole damage to the first `full` bodies it meets and `rest` of it to everybody else. Alone it did two thirds of all the damage of every
  // good board, and a board without one was lost by stage 5: a heap of ants is still its dish, but somebody has to hold them, and it eats them in three bites.
  shell: { full: 9, rest: 0.4 } };
// The share of its damage a ground-only family or branch does to flyers (by family or branch id). Absent = 4.0.0: it cannot touch them. Never under MATCH.floor,
// but for the one trap that throws a single animal off the road it stands on (flip).
export const AIR_SHARE = { cannon: 0.35, shroom: 0.35, fountain: 0.4, trap: 0.35, flip: 0.2 };
