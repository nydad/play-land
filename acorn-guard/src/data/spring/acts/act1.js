// 3.8.0 봄숲 1막 '눈 녹는 개울', stages 1-4 (docs/SEQUEL.md F4-F6, M2-build §3.a.1). The stand-in generator's rows (standin.js: 1부 strength
// stages in opening slots, no escorts, crowns or visits), then act 1's steps, in order:
//   1. stage 1 (1부 stage 1's w1-w3, w5, w6): wave 3's weasel files turn to otter files of the same health at the same time slots (36 × 22/55 = 14
//      otters by largest remainder, interval 0.84 × 55/22 = 2.1);
//   2. stages 2-4 are mixed by ordinary health (MIX): the 1부 files take `keep` of it, the otter `friend`, the stage's guests `guests` (split
//      equally). A wave with no guest (stage 2's first) leaves that share empty, and the 1부 files keep 0.675 (the brief's 0.685, and its 0.83 in
//      a guestless wave, put stage 2 at 70.8% 1부, over its band: the frog's 220-health bodies round coarse and the first wave has none); --strength
//      sets each stage's health again either way. Otters walk the open slots in turn (N, E, W, S) at the wave's own file
//      delays; stage 4's come as the 5-6 squads of SEQUEL's '수달 무리'. The bands (`composition`) are checked here (one otter body moved at most
//      three times, else the build throws) and again by validate-data;
//   3. the leaders (LEADERS): each finale copies its strength stage's first finale's delay (and, in tuning.js, its pace); stage 3 adds the 수달
//      대장's visit, stage 4's finale is the 수달 대장 alone;
//   4. the tips (TIPS): no cloned tip, none names a road.
// Pure and frozen at load: the same rows every time (tests/spring-waves.test.mjs; act 1 is frozen from 3.8.0, spring-act1-freeze).
import { STANDIN, SPRING_STRENGTH } from '../standin.js';
import { ENEMIES, TIERS, SQUADS, tierOf } from '../../enemies.js';
import { VISITORS } from '../../visitors.js';
import { SLOTS } from '../layout.js';

//   keep / friend / guests  the shares of a wave's ordinary health (SEQUEL §8 '무리 구성': 1부 ≤ 70%, friend 10-18% and ≥ 6% of bodies,
//                           guests 8-15%)
//   file                    the bodies of one otter file in stages 2-3 (at most); `interval` its spacing (s), stage 1's lesson's
//   squad                   stage 4's otter squads alternate these sizes (data/enemies.js SQUADS, the 전투개미 file), `squadGap` apart (s)
export const MIX = Object.freeze({ keep: 0.675, friend: 0.17, guests: 0.145, file: 4, interval: 2.1,
  squad: SQUADS.size, squadGap: 0.6, tries: 3 });
export const BANDS = Object.freeze({ keep: 0.70, friend: Object.freeze([0.10, 0.18]), friendBodies: 0.06, guests: Object.freeze([0.08, 0.15]) });
// The guests of each stage by wave (1-based): stage 2 the tree frog from wave 2, stage 3 the frog in waves 1-6 and the hare from wave 2, stage 4 both.
const GUESTS = { 2: w => w >= 2 ? ['treeFrog'] : [], 3: w => w >= 2 ? ['treeFrog', 'hare'] : ['treeFrog'], 4: () => ['treeFrog', 'hare'] };
const FRIEND = 'otter';
//   finale  the stage's own leader: species, slot, delay (s). visit  a leader that comes and goes (sim/phase.js): wave, species, slot, delay.
const LEADERS = {
  1: { finale: ['boar', 'N', 23] },
  2: { finale: ['crowking', 'E', 23] },
  3: { finale: ['moleking', 'W', 2], visit: [4, 'otterking', 'W', 27.27] },
  4: { finale: ['otterking', 'S', 3.5] },
};
// '{stage}-{wave}': the briefing's tip of that wave.
const TIPS = {
  '1-1': '들쥐가 굴에서 나와요. 곳간에 닿으면 도토리를 물어 가요.',
  '1-2': '개미가 줄을 이어요. 밤송이 한 발로 여럿을 맞혀요.',
  '1-3': '수달은 물에서 빨라요 · 젖은 수달엔 번개 버섯!',
  '1-5': '멧돼지가 포효하면 초소 곁으로 가서 깨워요. 뒤따르는 족제비도 살펴요.',
  '2-2': '청개구리는 맞힌 초소 색으로 물들어요. 다른 종류 초소를 섞어 맞혀요.',
  '2-6': '까마귀 왕이 도토리 더미를 노려요. 줍는 길에 벌집도 응원해요.',
  '3-2': '산토끼는 뛰는 동안 덫도 꿀도 안 통해요. 새총이나 번개 버섯으로 맞혀요.',
  '3-4': '수달 대장이 무리를 둘러보러 왔어요. 젖어 있으면 못 숨어요.',
  '4-1': '수달이 무리 지어 와요. 여울 곁 번개 버섯이 한꺼번에 맞혀요.',
  '4-6': '수달 대장은 몸이 젖으면 물속에 숨지 못해요. 여울 위에 꿀을 던지면 오래 젖어요.',
};
//   name, intro, clear  the stage's words; newEnemies  what the briefing meets; debut  the waves its new species first come in
const ROWS = {
  1: { name: '눈 녹는 아침', intro: '개울가 북쪽 길에 첫 굴이 열렸어요. 빈 터에서 카드를 눌러 첫 초소를 지어요.',
    clear: '개울가가 조용해졌어요. 다음엔 어느 쪽 굴이 열릴까요?', newEnemies: ['otter'], debut: [3] },
  2: { name: '개울 건너', intro: '개울 건너편에도 굴이 열렸어요. 길 잃은 아기 다람쥐가 보이면 달려가 데려와요.',
    clear: '아기 다람쥐가 집으로 갔어요. 개울물이 조금 더 불었어요.', newEnemies: ['treeFrog'], debut: [2] },
  3: { name: '징검다리', intro: '징검다리 너머로 굴이 또 열렸어요. 수달 대장이 무리를 둘러보러 온대요.',
    clear: '수달 대장이 첨벙 물속으로 들어갔어요. 바위 위에서 다시 만나요.', newEnemies: ['hare'], debut: [2], visit: 4 },
  4: { name: '수달 바위', intro: '남쪽 굴까지 모두 열렸어요. 수달 대장은 몸이 젖으면 물속에 숨지 못해요.',
    clear: '수달 대장이 도토리 한 줌을 받고 물장화를 두고 갔어요.', newEnemies: ['otterking'], debut: [], gear: 'boots' },
};

const isLeader = g => !!ENEMIES[g.enemy].boss;
// A body's health as the bands weigh it: the species row at the strength stage's tier (no head, no wave scale: they are the same for every body of a wave).
export const bodyHp = (type, stage) => ENEMIES[type].hp * TIERS[tierOf(type, SPRING_STRENGTH[stage - 1])].hp;
const groupHp = (g, stage) => g.count * bodyHp(g.enemy, stage);
// Counts proportional to `quota` (real numbers) that sum to round(sum of quota), by largest remainder (ties to the earlier entry).
function apportion(quota) {
  const total = Math.round(quota.reduce((a, b) => a + b, 0)), out = quota.map(Math.floor);
  const order = quota.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, left = total - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k][1]]++;
  return out;
}
// n bodies in `files` near-equal files (the larger first).
const split = (n, files) => Array.from({ length: files }, (_, i) => Math.floor(n / files) + (i < n % files ? 1 : 0));
// Stage 4's squads: the alternating 5, 6, 5, ... run whose total is nearest n (at least one squad).
function squads(n) {
  const [a, b] = MIX.squad, out = [a];
  while (Math.abs(out.reduce((s, v) => s + v, 0) + (out.length % 2 ? b : a) - n) < Math.abs(out.reduce((s, v) => s + v, 0) - n)) out.push(out.length % 2 ? b : a);
  return out;
}

// Step 1: stage 1's otter lesson.
function lesson(waves) {
  const w = waves[2], weasels = w.groups.filter(g => g.enemy === 'weasel');
  const counts = apportion(weasels.map(g => g.count * ENEMIES.weasel.hp / ENEMIES[FRIEND].hp));
  weasels.forEach((g, i) => { g.enemy = FRIEND; g.count = counts[i]; g.interval = MIX.interval; g.minInterval = MIX.interval; });
  w.groups = w.groups.filter(g => g.count > 0);
}
// The 1부 files of a wave at `keep` of their bodies: each species' files by largest remainder (so the rounding does not lean one way), none
// below 1 (the extra body comes off that species' largest file). The bonus glider files stay whole.
function scale(files, keep) {
  const out = files.map(g => ({ ...g }));
  for (const id of new Set(files.filter(g => !g.bonusXp).map(g => g.enemy))) {
    const mine = out.filter(g => g.enemy === id && !g.bonusXp), counts = apportion(mine.map(g => g.count * keep));
    mine.forEach((g, i) => { g.count = counts[i]; });
    for (const g of mine) if (g.count < 1) { const big = mine.reduce((a, b) => b.count > a.count ? b : a); if (big.count > 1) big.count--; g.count = 1; }
  }
  return out;
}
// Step 2: one wave of stages 2-4 mixed by health. `extra` moves otter bodies (the band fix).
function mix(stage, i, wave, extra = 0) {
  const open = SLOTS.slice(0, stage), files = wave.groups.filter(g => !isLeader(g)), leaders = wave.groups.filter(isLeader);
  const H = files.reduce((n, g) => n + groupHp(g, stage), 0), guests = GUESTS[stage](i + 1);
  const delays = files.map(g => g.delay);
  let slot = 0, at = 0;
  const add = (enemy, count, interval) => ({ enemy, path: open[slot++ % open.length], count, interval, delay: delays[at++ % delays.length], elite: false });
  const out = scale(files, MIX.keep);
  const friends = Math.max(1, Math.round(MIX.friend * H / bodyHp(FRIEND, stage)) + extra);
  const sizes = stage === 4 ? squads(friends) : split(friends, Math.ceil(friends / MIX.file));
  for (const n of sizes) out.push(add(FRIEND, n, stage === 4 ? MIX.squadGap : MIX.interval));
  for (const id of guests) {
    const { size: [, most], interval } = VISITORS.species[id], n = Math.round(MIX.guests / guests.length * H / bodyHp(id, stage));
    if (n > 0) for (const c of split(n, Math.ceil(n / most))) out.push(add(id, c, interval));
  }
  return { ...wave, groups: [...leaders, ...out] };
}
// The shares of a stage's ordinary health (and the friend's of its bodies) the bands judge: {keep, friend, friendBodies, guests}.
export function composition(stage, waves) {
  const t = { keep: 0.675, friend: 0.17, guests: 0.145, bodies: 0, friendBodies: 0 };
  for (const w of waves) for (const g of w.groups) {
    if (isLeader(g)) continue;
    const hp = groupHp(g, stage), kind = g.enemy === FRIEND ? 'friend' : VISITORS.species[g.enemy] ? 'guests' : 'keep';
    t[kind] += hp; t.bodies += g.count;
    if (kind === 'friend') t.friendBodies += g.count;
  }
  const all = t.keep + t.friend + t.guests;
  return { keep: t.keep / all, friend: t.friend / all, guests: t.guests / all, friendBodies: t.friendBodies / t.bodies };
}
export function bandErrors(stage, waves) {
  const c = composition(stage, waves), B = BANDS, out = [], pct = v => Math.round(v * 1000) / 10 + '%';
  if (c.keep > B.keep) out.push('1부 species ' + pct(c.keep) + ' > ' + pct(B.keep));
  if (c.friend < B.friend[0] || c.friend > B.friend[1]) out.push('the otter ' + pct(c.friend) + ' outside ' + B.friend.map(pct).join('-'));
  if (c.friendBodies < B.friendBodies) out.push('the otter ' + pct(c.friendBodies) + ' of bodies < ' + pct(B.friendBodies));
  if (c.guests < B.guests[0] || c.guests > B.guests[1]) out.push('the guests ' + pct(c.guests) + ' outside ' + B.guests.map(pct).join('-'));
  return out;
}
// Step 3: the leaders. The stand-in's finale leaders go; the stage's own (and its visit) come.
function lead(stage, waves) {
  const { finale: [enemy, path, delay], visit } = LEADERS[stage], leader = (enemy, path, delay) => ({ enemy, path, count: 1, interval: 1, delay, elite: false });
  const last = waves.at(-1);
  last.groups = [leader(enemy, path, delay), ...last.groups.filter(g => !isLeader(g))];
  if (visit) { const [w, id, slot, at] = visit; waves[w - 1].groups.unshift(leader(id, slot, at)); }
}
// One stage's waves through steps 1-4.
function stageWaves(stage) {
  const base = structuredClone(STANDIN.waves[stage - 1]);
  let waves = base;
  if (stage === 1) lesson(waves);
  else {
    // The band fix: a stage that misses moves one otter body (in its heaviest wave) and is mixed again, at most MIX.tries times.
    const heaviest = base.reduce((best, w, i) => w.groups.reduce((n, g) => n + (isLeader(g) ? 0 : groupHp(g, stage)), 0) >
      base[best].groups.reduce((n, g) => n + (isLeader(g) ? 0 : groupHp(g, stage)), 0) ? i : best, 0);
    let extra = 0;
    for (let k = 0; ; k++) {
      waves = base.map((w, i) => mix(stage, i, w, i === heaviest ? extra : 0));
      const miss = bandErrors(stage, waves);
      if (!miss.length) break;
      if (k === MIX.tries) throw Error('spring act 1 stage ' + stage + ': ' + miss.join('; '));
      const c = composition(stage, waves);
      extra += c.friend > BANDS.friend[1] ? -1 : 1;
    }
  }
  lead(stage, waves);
  return waves.map((w, i) => (TIPS[stage + '-' + (i + 1)] ? { tip: TIPS[stage + '-' + (i + 1)], ...w } : w));
}
// A stage row: the stand-in's (its unlock, barnBites, spotlight, tour, times), act 1's words and fields, its leaders.
function stageRow(stage) {
  const { name, intro, clear, newEnemies, debut, ...more } = ROWS[stage], bosses = [LEADERS[stage].finale[0]];
  return { ...structuredClone(STANDIN.chapters[stage - 1]), name, intro, clear, newEnemies, debut, bosses, boss: bosses[0], zone: 'shallows', ...more };
}
const STAGES = [1, 2, 3, 4];
export const ACT1 = {
  chapters: STAGES.map(stageRow),
  waves: STAGES.map(stageWaves),
};
