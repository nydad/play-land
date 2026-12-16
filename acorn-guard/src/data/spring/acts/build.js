// 3.9.0 봄숲: the act builder, act 1's steps 2-4 (acts/act1.js) with the act's own tables as arguments, for 솔숲 (act2.js) and 꽃밭 (act3.js).
// act1.js is frozen from 3.8.0 and keeps its own copy; tests/spring-acts.test.mjs holds this builder to it: fed act 1's tables, it gives act 1's
// stages 2-4 byte for byte. Pure: a stand-in stage in (standin.js), the act's stage out; nothing here is saved.
//
//   spec.friend     the act's new friend (an ENEMIES row): swallow, salamander
//   spec.guests     (stage, wave) → the guest species of that wave (VISITORS rows), wave 1-based
//   spec.mix        { keep, friend, guests, file, interval, squad, squadGap, tries } as act1.js MIX. 3.9.0: `guests` may be a map by species
//                   (its share each; act 1's number is split equally among the wave's guests)
//   spec.bands      { keep, friend: [lo, hi], friendBodies, guests: [lo, hi] } as act1.js BANDS
//   spec.squads     the stages whose friends come as squads (act 1: [4])
//   spec.leaders    stage → { finale: [[enemy, slot, delay], ...], visit?: [wave, enemy, slot, delay] }
//   spec.tips       '{stage}-{wave}' → the briefing's tip of that wave
//   spec.escorts    true: the burrows' growth escorts (data/burrows.js growthEscorts, read by opening slot) join every wave
//   spec.friendFrom 3.9.0 stage → the first wave (1-based) the friend comes in; the waves before it have none and their 1부 files keep the friend's
//                   share too (act 1 has none: every wave has its friend)
//   spec.friendBy   4.0.0 stage → [the friend species of each wave (index 0 = wave 1)]: that wave's friend instead of spec.friend (a missing entry
//                   keeps spec.friend; friendFrom still holds). The bands count every one of them as the friend (act 1 has none)
import { STANDIN, SPRING_STRENGTH } from '../standin.js';
import { ENEMIES, TIERS, tierOf } from '../../enemies.js';
import { VISITORS } from '../../visitors.js';
import { growthEscorts } from '../../burrows.js';
import { SLOTS } from '../layout.js';

const isLeader = g => !!ENEMIES[g.enemy].boss;
// The friend of wave i (0-based) of a stage (spec.friendBy, else the act's own), and whether a species is one of the stage's friends.
const friendOf = (spec, stage, i) => spec.friendBy?.[stage]?.[i] ?? spec.friend;
const isFriend = (spec, stage, id) => id === spec.friend || !!spec.friendBy?.[stage]?.includes(id);
export const bodyHp = (type, stage) => ENEMIES[type].hp * TIERS[tierOf(type, SPRING_STRENGTH[stage - 1])].hp;
const groupHp = (g, stage) => g.count * bodyHp(g.enemy, stage);
const waveHp = (w, stage) => w.groups.reduce((n, g) => n + (isLeader(g) || g.escort ? 0 : groupHp(g, stage)), 0);
// Counts proportional to `quota` that sum to round(sum of quota), by largest remainder (ties to the earlier entry).
export function apportion(quota) {
  const total = Math.round(quota.reduce((a, b) => a + b, 0)), out = quota.map(Math.floor);
  const order = quota.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, left = total - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k][1]]++;
  return out;
}
export const split = (n, files) => Array.from({ length: files }, (_, i) => Math.floor(n / files) + (i < n % files ? 1 : 0));
function squads(n, [a, b]) {
  const out = [a];
  while (Math.abs(out.reduce((s, v) => s + v, 0) + (out.length % 2 ? b : a) - n) < Math.abs(out.reduce((s, v) => s + v, 0) - n)) out.push(out.length % 2 ? b : a);
  return out;
}
// The 1부 files of a wave at `keep` of their bodies (act1.js scale).
function scale(files, keep) {
  const out = files.map(g => ({ ...g }));
  for (const id of new Set(files.filter(g => !g.bonusXp).map(g => g.enemy))) {
    const mine = out.filter(g => g.enemy === id && !g.bonusXp), counts = apportion(mine.map(g => g.count * keep));
    mine.forEach((g, i) => { g.count = counts[i]; });
    for (const g of mine) if (g.count < 1) { const big = mine.reduce((a, b) => b.count > a.count ? b : a); if (big.count > 1) big.count--; g.count = 1; }
  }
  return out;
}
// One wave mixed by health (act1.js mix). `extra` moves friend bodies (the band fix).
export function mixWave(spec, stage, i, wave, extra = 0) {
  const M = spec.mix, open = SLOTS.slice(0, stage), files = wave.groups.filter(g => !isLeader(g)), leaders = wave.groups.filter(isLeader);
  const H = files.reduce((n, g) => n + groupHp(g, stage), 0), guests = spec.guests(stage, i + 1), squad = spec.squads?.includes(stage);
  const delays = files.map(g => g.delay), friendly = i >= friendFirst(spec, stage), friend = friendOf(spec, stage, i);
  let slot = 0, at = 0;
  const add = (enemy, count, interval) => ({ enemy, path: open[slot++ % open.length], count, interval, delay: delays[at++ % delays.length], elite: false });
  const out = scale(files, friendly ? M.keep : M.keep + M.friend);
  const friends = friendly ? Math.max(1, Math.round(M.friend * H / bodyHp(friend, stage)) + extra) : 0;
  const sizes = !friends ? [] : squad ? squads(friends, M.squad) : split(friends, Math.ceil(friends / M.file));
  for (const n of sizes) out.push(add(friend, n, squad ? M.squadGap : M.interval));
  for (const id of guests) {
    const share = typeof M.guests === 'number' ? M.guests / guests.length : M.guests[id] ?? 0;
    const { size: [, most], interval } = VISITORS.species[id], n = Math.round(share * H / bodyHp(id, stage));
    if (n > 0) for (const c of split(n, Math.ceil(n / most))) out.push(add(id, c, interval));
  }
  return { ...wave, groups: [...leaders, ...out] };
}
// The shares of a stage's ordinary health the bands judge (escorts apart): {keep, friend, guests, friendBodies}.
export function composition(spec, stage, waves) {
  const t = { keep: 0, friend: 0, guests: 0, bodies: 0, friendBodies: 0 };
  for (const w of waves) for (const g of w.groups) {
    if (isLeader(g) || g.escort) continue;
    const hp = groupHp(g, stage), kind = isFriend(spec, stage, g.enemy) ? 'friend' : VISITORS.species[g.enemy] ? 'guests' : 'keep';
    t[kind] += hp; t.bodies += g.count;
    if (kind === 'friend') t.friendBodies += g.count;
  }
  const all = t.keep + t.friend + t.guests;
  return { keep: t.keep / all, friend: t.friend / all, guests: t.guests / all, friendBodies: t.friendBodies / t.bodies };
}
export function bandErrors(spec, stage, waves) {
  const c = composition(spec, stage, waves), B = spec.bands, out = [], pct = v => Math.round(v * 1000) / 10 + '%';
  if (c.keep > B.keep) out.push('1부 species ' + pct(c.keep) + ' > ' + pct(B.keep));
  if (c.friend < B.friend[0] || c.friend > B.friend[1]) out.push('the ' + spec.friend + ' ' + pct(c.friend) + ' outside ' + B.friend.map(pct).join('-'));
  if (c.friendBodies < B.friendBodies) out.push('the ' + spec.friend + ' ' + pct(c.friendBodies) + ' of bodies < ' + pct(B.friendBodies));
  if (c.guests < B.guests[0] || c.guests > B.guests[1]) out.push('the guests ' + pct(c.guests) + ' outside ' + B.guests.map(pct).join('-'));
  return out;
}
// The index of the first wave with the friend (spec.friendFrom; 0 for act 1).
const friendFirst = (spec, stage) => (spec.friendFrom?.[stage] ?? 1) - 1;
// A stage's waves mixed, with act1.js's band fix: a miss moves one friend body in the heaviest wave (of those with the friend), at most mix.tries
// times, then throws.
export function mixStage(spec, stage, base) {
  const first = friendFirst(spec, stage), heaviest = base.reduce((best, w, i) => i >= first && waveHp(w, stage) > waveHp(base[best], stage) ? i : best, first);
  let extra = 0, waves;
  for (let k = 0; ; k++) {
    waves = base.map((w, i) => mixWave(spec, stage, i, w, i === heaviest ? extra : 0));
    const miss = bandErrors(spec, stage, waves);
    if (!miss.length) return waves;
    if (k === spec.mix.tries) throw Error('spring stage ' + stage + ': ' + miss.join('; '));
    extra += composition(spec, stage, waves).friend > spec.bands.friend[1] ? -1 : 1;
  }
}
const leader = (enemy, path, delay) => ({ enemy, path, count: 1, interval: 1, delay, elite: false });
// The leaders: the stand-in's finale leaders go, the stage's own come (first listed first); a visit joins its wave at the front.
export function lead(spec, stage, waves) {
  const { finale, visit } = spec.leaders[stage], last = waves.at(-1);
  last.groups = [...finale.map(([enemy, path, delay]) => leader(enemy, path, delay)), ...last.groups.filter(g => !isLeader(g))];
  if (visit) { const [w, id, slot, at] = visit; waves[w - 1].groups.unshift(leader(id, slot, at)); }
  return waves;
}
// The growth escorts of every wave, after the wave's own groups (their slots are dealt as every group's). 2부 reads BURROW_GROWTH by opening slot.
export const escorted = (stage, waves) => waves.map((w, i) => ({ ...w, groups: [...w.groups, ...growthEscorts(stage, i, i === waves.length - 1)] }));
export const tipped = (spec, stage, waves) => waves.map((w, i) => (spec.tips?.[stage + '-' + (i + 1)] ? { tip: spec.tips[stage + '-' + (i + 1)], ...w } : w));
// A whole stage's waves: mix (when the spec has a friend), leaders (when it lists the stage), escorts, tips.
export function stageWaves(spec, stage) {
  let waves = structuredClone(STANDIN.waves[stage - 1]);
  if (spec.friend) waves = mixStage(spec, stage, waves);
  if (spec.leaders?.[stage]) waves = lead(spec, stage, waves);
  if (spec.escorts) waves = escorted(stage, waves);
  return tipped(spec, stage, waves);
}
// A stage row: the stand-in's, the act's words and fields over it; `bosses` from the leaders when the spec lists the stage.
export function stageRow(spec, stage, fields) {
  const bosses = spec.leaders?.[stage] ? [...new Set(spec.leaders[stage].finale.map(([enemy]) => enemy))] : null;
  return { ...structuredClone(STANDIN.chapters[stage - 1]), ...(bosses && { bosses, boss: bosses[0] }), ...structuredClone(fields) };
}
