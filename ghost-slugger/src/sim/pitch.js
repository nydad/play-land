// LAST PITCH rules, pure so the tests can read them (scenes/lastpitch.js plays and draws them).
// One at-bat after the last boss, with the fight's own verb: hold ATTACK to CHARGE, let go to
// swing. Frames at 60 Hz. Each pitch: a lead-in, the red moon's wind-up (tell), the ball's flight
// to the plate (beat), then the ball either goes back into the moon or past her into the dirt.
export const PITCH = {
  lead: 90, // BATTER UP before the first pitch
  next: 34, // between pitches
  tell: 36, // the moon swells, then lets go
  flight: 56, // release to the plate: a hold started at the release is a full CHARGE by the plate
  win: 8, // contact: the bat's frame within this many of the ball's
  sweet: 3, // SWEET SPOT: a full CHARGE within this many (times the build's sweetWin)
  lag: 2, // release to the bat's contact frame (the c2 swing's start)
  charge: 48, // frames of hold for a full CHARGE (0.8 s, as in a fight), divided by chargeSpeed
}
export const STRIKES = 3
// The bonus goes through run.addScore, so it counts on the HI-SCORE table. A strong credit ends
// near 700k-1M and a whole STAGE 6 tally is ~100k: the SWEET SPOT is worth that tally, a plain
// HOME RUN a third of it, a STRIKE OUT nothing.
export const PITCH_PTS = { sweet: 100000, homer: 30000, out: 0 }

// the frame the ball crosses the plate, counted from the start of the pitch
export const beatOf = (n) => (n ? PITCH.next : PITCH.lead) + PITCH.tell + PITCH.flight
export const releaseOf = (n) => beatOf(n) - PITCH.flight
// a swing let go at frame s against the ball at the plate at frame beat
export function judge(s, beat, charged, sweetWin = 1) {
  const d = s + PITCH.lag - beat
  if (d < -PITCH.win) return 'early'
  if (d > PITCH.win) return 'late'
  return charged && sweetWin > 0 && Math.abs(d) <= PITCH.sweet * sweetWin ? 'sweet' : 'homer'
}
export const chargeFrames = (b) => Math.ceil(PITCH.charge / (b?.chargeSpeed || 1))
