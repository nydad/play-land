// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1, 1, 1, 0.64, 0.95, 1], hp: [2.53, 1.78, 3.7, 4.7, 3.95], speed: [1], bossHp: [0.6, 0.33, 0.41, 2.4, 0.15], visitHp: [0.5, 0.3, 0.22, 0.16, 0.3] },
  spring: { count: [1, 1, 0.81, 0.75, 0.85, 1], hp: [2.85, 1.6, 2.06, 3.1, 2.55], speed: [1], bossHp: [0.65, 0.27, 0.56, 0.64, 1.1] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.2, 1.45, 1.5, 1.6, 1.15], pace: [1, 1, 1, 1, 1, 1] }, spring: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.2, 1.35, 1.4, 1.5, 1.15], pace: [1, 1, 1, 1, 1, 1] } },
  // visitHp: a leader that visits mid-stage (absent: bossHp). A leader at the door bites base × (min + (max − min) × (health left / full health) ^ power),
  // max 1 when absent. null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  // The last `left` ordinary animals of a wave that has sent everybody, or whoever is still about `late` s after that, walk `pace` times as fast and no
  // shove takes them back (sim/horde.js tailPace). null: they stroll as 4.0.0's do.
  // hold: the same for a wave that a burrow's move waits for (2부 13-16). lull: with so few left the wave 4.0.0 waits out (data/waves.js collectAfter, the
  // third of stages 3-6) starts the next one's five seconds, and can be called.
  tail: { left: 6, pace: 2, late: 45, hold: 15 }, lull: 12,
  // 불러오기: a leader that still walks when its wave has sent everybody, with fewer than `under` animals left around it, calls for more every `every` s, `most` times
  // at most: `calls` by the stage they start at, a small mass and a few that do not die with it. They come out of the other burrows, one after another.
  escort: { every: 13, under: 22, most: 12, calls: [
    [1, [['mouse', 14]]],
    [3, [['ant', 16], ['weasel', 3]]],
    [5, [['mouse', 18], ['hedgehog', 3]]],
    [9, [['ant', 22], ['soldierAnt', 5]]],
    [13, [['mouse', 24], ['weasel', 5], ['soldierAnt', 4]]],
  ] },
  // The last leader of a wave falls: the ordinary animals of its wave lie toppled this many seconds (sim/horde.js rout). null: they walk on.
  rout: 2.2,
  // 와르르 마무리 (sim/finale.js): the last leader of a stage takes the field down with him. speed: m/s of the ring that runs out from him, faster on a big
  // field so that it is through in `most` s. bags: handfuls the acorns of those who stayed in their burrows come in. call: the last leader left calls his own
  // crowd once, at his stagger number `line`, `wait` s after it: base + step x (stage - 1) small ones, max at most, one every `every` ticks,
  // as heavy together as `weight` of everything ordinary in that wave (stage 1 first). lead: the last
  // leader of an act's finale (stages 8, 12, 16, 20) walks in so many seconds into the wave, with its third push (data/v6/waves.js late). hp: what the last
  // wave's leaders carry on top of `bossHp` (stage 1 first), because the crowd around them falls with them now.
  finale: { speed: 30, most: 1.7, bags: 10, lead: 60, call: { line: 2, wait: 1, base: 60, step: 4, max: 120, every: 2, weight: [0.08, 0.1, 0.1, 0.1, 0.1, 0.12] },
    hp: { winter: [1, 1.2, 1.25, 1.1, 1.2, 1.4], spring: [1, 1.1] } },
  // What one ordinary animal's bite is worth here (stage 1 first, the last entry repeats): a leak should be felt often and cost little, so a wave half won is a
  // scratch and not the end, and the health above can be high enough that a careful board is never quite safe.
  bite: { winter: [0.9, 0.55, 0.65, 0.4, 0.43, 1], spring: [0.9, 0.6, 0.62, 0.42, 0.4, 1] },
  // ... and of one kind, from stage `from` on: the crows, whom few towers reach, took more of a late barn than everybody else together.
  biteKind: { from: 6, of: { crow: 0.6 } },
  bossBite: { min: 0.15, max: 1.7, power: 1.5, bear: 65 },
};
// Stages 6 and later (1부 6-20, 2부 6-16), laid over the lists above from stage 6 on. They climb inside an act and drop a little where the next one opens, as
// the waves do (data/v6/waves.js late); the numbers fall along the story because 4.0.0's own health already rises. Measured with nobody at the keys as well as
// with a careful hand (tools/v6-gates.mjs --only=late): hands off must fall, and it is the animals of the stage that fell it, not its leader.
const LATE = {
  winter: { hp: [3.85, 3.55, 4, 2.15, 2.45, 2.7, 2.45, 1.7, 1.93, 1.05, 1.35, 1.85, 2.2, 1.38, 1.7], bossHp: [0.15, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.18] },
  spring: { hp: [13.2, 6.4, 14.2, 5.1, 4.9, 3.9, 2.9, 4, 3.15, 6.2, 4.1], bossHp: [1.2, 1.2, 1.2, 0.65, 1.3, 1.3, 0.75, 1.3, 1.2, 0.75, 1] },
};
for (const [campaign, rows] of Object.entries(LATE)) for (const [key, list] of Object.entries(rows)) {
  const early = THREAT[campaign][key];
  THREAT[campaign][key] = [...Array.from({ length: 5 }, (_, i) => early[Math.min(i, early.length - 1)]), ...list];
}
// (A leader that only visits keeps its own weight.)
for (const campaign of ['winter', 'spring']) {
  const row = THREAT[campaign];
  row.visitHp ??= row.bossHp;
  row.bossHp = row.bossHp.map((k, i) => +(k * (THREAT.finale.hp[campaign][i] ?? THREAT.finale.hp[campaign].at(-1))).toFixed(3));
}
