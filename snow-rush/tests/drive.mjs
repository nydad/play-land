// Reproducible pacing trials and regression runs. The simulated driver uses
// exactly the same buttons as a human, with a variable delay between inputs.
import { Race } from '../src/race.js';
import { clamp } from '../src/course.js';
export function drive(race, level = 3, saveForRush = false) {
  const r = race,
    p = r.me;
  if (!level) return 0;
  let steer = 0;
  if (level >= 2) {
    const lead = level === 2 ? 0.26 : 0.18;
    const mark = r.course.items.find(
      (o) => o.s > p.s + p.v * lead && o.s < p.s + 58 && ['spark', 'pad', 'ramp'].includes(o.type)
    );
    if (mark) steer = clamp((mark.x - p.x) * 0.4, -1, 1);
  }
  if (level === 3 && r.time < 0 && r.time > -0.34) r.inputBoost();
  if (p.boost <= 0 && (saveForRush ? r.charge >= 1 : r.charge > (level > 1 ? 0.57 : 0.8)) && r.time > 1.2)
    r.inputBoost();
  if (
    level >= 2 &&
    !p.air &&
    r.course.items.some(
      (o) => o.type === 'fence' && o.s > p.s && o.s - p.s < p.v * 0.33 && Math.abs(p.x - o.x) < o.width / 2 + 0.5
    )
  )
    r.inputJump();
  if (level >= 2 && p.air > 0.09 && !p.trick) r.inputJump();
  return steer;
}
export function run(id, level, seed = 0) {
  const r = new Race(id, seed);
  let axis = 0;
  let passes = 0,
    bestPlace = 6,
    contacts = 0,
    previous = 6;
  for (let n = 0; n < 60 * 155 && !r.done; n++) {
    if (n % [1, 20, 10, 2][level] === 0) axis = drive(r, level);
    r.update(1 / 60, axis);
    r.popEvents();
    if (r.place !== previous) {
      passes += Math.abs(r.place - previous);
      previous = r.place;
    }
    bestPlace = Math.min(bestPlace, r.place);
    if (r.time > 0 && r.riders.slice(1).some((p) => Math.abs(p.s - r.me.s) < 25)) contacts++;
  }
  return { r, passes, bestPlace, contacts };
}
if (import.meta.url === new URL(process.argv[1], 'file:').href) {
  let table = [];
  for (let i = 0; i < 3; i++)
    for (let level = 0; level < 4; level++) {
      const { r, passes, contacts } = run(i, level);
      const winner = Math.max(...r.riders.slice(1).map((p) => p.s));
      table.push({
        stage: i + 1,
        level,
        rank: r.place,
        time: +r.me.finish.toFixed(1),
        top: Math.round(r.stats.maxSpeed),
        hits: r.stats.hits,
        bolts: r.stats.sparks,
        tricks: r.stats.tricks,
        passes,
        gap: Math.round(r.me.s - winner),
        racing: Math.round((contacts / (r.me.finish * 60)) * 100) + '%',
      });
    }
  console.table(table);
}
