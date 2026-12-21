// HEAT: a small arcade rank. A clean night turns the street up. Every
// district cleared without losing a life adds a step (HEAT_CAP at most);
// a life lost drops it to zero at once. Each step makes every blow of the
// street and its boss HEAT_STEP heavier, the limit on a single blow
// (damage.js) with it. Tells, openings and reads stay as they are, so it
// asks for the same answers with less room for a miss. A player who is
// losing lives never meets it. It is not shown.
// It reads only the run's own counters (saved with the run), so a resumed
// run and a DAILY RUN play it back exactly; a run saved before it existed
// starts cold. The teaching nights and casual play never heat up.
export const HEAT_STEP = 0.12
export const HEAT_CAP = 3

// Lives in hand minus the extends this credit earned: only a lost life
// lowers it (an extend, REBIRTH or a fresh credit never does).
const held = (run) => run.lives - (run.extends || 0)

// Has a life gone since the last look? Read on every blow and when a boss
// falls, so a death is seen before the first blow after the respawn lands.
function settle(run) {
  const h = held(run)
  if (run.heatCt != null && (run.heatCt !== run.continues || h < run.heatHeld)) {
    run.heat = 0
    run.heatMiss = true
  }
  run.heatCt = run.continues
  run.heatHeld = h
}

export function heatOf(run) {
  if (!run || run.casual || run.night) return 0
  settle(run)
  return run.heat || 0
}

// A district's boss is down: one step up if no life went since the last one.
export function heatClear(run) {
  settle(run)
  run.heat = run.heatMiss ? 0 : Math.min(HEAT_CAP, (run.heat || 0) + 1)
  run.heatMiss = false
}

// What a blow on the street is multiplied by.
export const heatMul = (run) => 1 + HEAT_STEP * heatOf(run)
