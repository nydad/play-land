const LAG_HOLD = 0.32
// the trailing value behind a bar: where the last hit left it for LAG_HOLD seconds, then
// draining to the live value. Kept on the thing the bar measures (view state only).
export function lagOf(o, hp, max, now, rate = 0.012) {
  if (o.hpLag == null || hp >= o.hpLag) {
    o.hpLag = o.hpLagHp = hp
    o.hpLagT = undefined
    return hp
  }
  // every new hit restarts the hold
  if (o.hpLagHp !== hp) {
    o.hpLagHp = hp
    o.hpLagBase = o.hpLag
    o.hpLagT = now
  }
  // Draws are not simulation steps. A paused game, hit stop and a 144 Hz
  // screen must all show the same remaining chunk at this instant.
  const drain = Math.max(0, now - o.hpLagT - LAG_HOLD)
  o.hpLag = Math.max(hp, o.hpLagBase - max * rate * 60 * drain)
  return o.hpLag
}
