// 6.0.0 손과 눈, the HUD's side (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12). Skeleton: ui/index.js (HANDS's file) asks here, and every answer
// is the neutral one. All of it is asked in a new run only.
// hud: { enqueue, toast, haptic, pulse, told(key) (true once a run), state, sim, call (the button), cardWait, tray, screens, reduced, settings }.
export function makeBeats(hud) {
  return {
    reset() {},
    // Every batch of events, after the HUD has taken it. ending: it holds the stage's clear or the victory.
    handle(events,live,ending) {},
    // Every frame the HUD steps.
    update(live,sim,dt) {},
    // The call button's two lines, from the HUD's own words; may return others (sim.callPrize, sim.retryWaits).
    callWords(live,sim,words) {return words;},
    // Hold the waiting card's button back for now? (a sweep under way)
    holdsCard(live) {return false;},
    // Seconds the stage's clear banner waits for the beat before it.
    clearHold(e,live) {return 0;},
  };
}
