// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F6): a leader's three-segment bar. The numbers live in data/bars.js; this file runs the bars (phases, once a
// tick before deaths) and tells the movers which segment a leader is in and which cadence its moves use. Runtime only: a checkpoint is taken at a
// wave's start and a load clears the field, so a bar and its timers live inside one wave and nothing is saved.
//
// Who has a bar: a leader of the endless forest from endless wave BREAK.endlessFrom (its own wave) whose species has a BARS row, or whose seat's
// species has one (a winter leader in a king beetle's seat). None in the story, none before wave 25: the recorded waves 1-24 play as they did.
// The body carries bar, phase (0-2: the segment), phaseT (s in it) and, after a paying break, phaseCue (s the next move is shown ahead); its HUD
// record carries bar, the BARS row it draws (ui/boss-hud.js breakLines). A line crossed breaks the bar there, several in one tick each in turn,
// with no invulnerability (the damage past a line simply carries on); a segment that lasted BREAK.minPhase s pays: an acorn rain of BREAK.rain×
// the leader's bounty, every stopped tower awake, the next move shown BREAK.cue s ahead and, on the second break of a bar with a crate, the next
// scheduled supply crate pulled to the leader. Fever is not touched (it stays the reward of a killing streak).
//
// The events of the year, fixed here and in data/forest-year.js so the sim, the view and the HUD agree on their names:
//   phaseBreak {id, enemy, phase: 1|2, x, z, pay}   a leader's bar breaks (here; the view pongs over it). enemy: the body's species (an event's
//                                                   own `type` is its name, so the species cannot ride as `type`)
//   bossCue    {id, kind: 'wind', path, d0, d1, t}  a master's move shows on its road t s before it lands (the eagle's wind over d0-d1)
//   gearGain   {id: 'feather'}                      the hero's gear arrives, once a run (the feather pad from k49)
//   zoneEnter  {zone, year}                         the forest enters a zone (the zone band)
//   festival   {year}                               the 숲지기 festival's crate falls at the start of k145, 265, ...
//   bossRetreat {id, enemy, x, z}                   3.8.0 a 2부 visit's leader dives away at its bar's break (the view's splash, the HUD's line)
//
// 3.8.0 봄숲 (M2-build §3.a.2): in a 2부 stage (c.rules.bars) a leader whose species has a BARS `story` row has a bar too, from its spawn. A
// finale breaks at `lines` and every break pays (no minPhase: a story fight has no quick hunt), the second pulling a crate as in the forest; its
// moves keep the segment's cadence (beatOf). A visit (sim/enemies.js visitingBoss: a leader before the stage's last wave) breaks at
// `story.visitLines` only, pays its rain with no crate, and in the same call retreats: it leaves the field (removeEnemy: its wave's count and its HUD
// record) with no bounty, no kill and no bite, so its wave ends as if it had died. The 1부 story (c.rules.bars false) has no bar at all.
import { DT, ENDLESS } from '../data/constants.js';
import { BARS, BREAK } from '../data/bars.js';
import { zoneAt } from '../data/forest-year.js';
import { dec, mix } from './world.js';
import { stat } from './perks.js';
import { baseBounty, drop, pullCrate } from './economy.js';
import { removeEnemy, visitingBoss } from './enemies.js';

// The bars a run plays (a test may hand its own table in through createSim's data).
const barsOf = c => c.data.BARS ?? BARS;
// The BARS row a leader draws, or null: its own species' row, else its seat's (sim/waves.js endlessSpec: a winter leader in a replayed seat).
function barKey(c, e) {
  const bars = barsOf(c), seat = c.mob.get(e).seat;
  return bars[e.type] ? e.type : seat && bars[seat] ? seat : null;
}
export function phases(c) {
  const s = c.s, list = s.bosses;
  if (!list.length) return;
  if (s.mode !== 'endless') { if (s.mode === 'story' && c.rules?.bars) storyPhases(c, list); return; }
  for (let i = 0; i < list.length; i++) {
    const hud = list[i], e = c.enemyById.get(hud.id);
    if (!e || e.hp <= 0) continue;
    if (!e.bar) {
      if (e.wave - ENDLESS.offset < BREAK.endlessFrom) continue;
      const key = barKey(c, e);
      if (!key) continue;
      e.bar = true; e.phase = 0; e.phaseT = 0; hud.bar = key;
    }
    e.phaseT += DT;
    if (e.phaseCue) e.phaseCue = dec(e.phaseCue, DT);
    const row = barsOf(c)[hud.bar], lines = row.lines, frac = e.hp / e.maxHp;
    // One look at the clock for every line this tick crosses: a hit through two lines after a long segment pays both breaks.
    const pay = e.phaseT >= BREAK.minPhase - 1e-9;
    while (e.phase < lines.length && frac <= lines[e.phase]) breakBar(c, e, row, pay);
  }
}
// 3.8.0 the 2부 bars (above). A visit's HUD record draws its own lines (`bar` '<species>/visit', ui/boss-hud.js breakLines).
function storyPhases(c, list) {
  for (let i = 0; i < list.length; i++) {
    const hud = list[i], e = c.enemyById.get(hud.id);
    if (!e || e.hp <= 0) continue;
    const row = barsOf(c)[e.type];
    if (!row?.story) continue;
    if (!e.bar) {
      e.bar = true; e.phase = 0; e.phaseT = 0; e.visit = visitingBoss(c, e.wave);
      hud.bar = e.visit ? e.type + '/visit' : e.type;
    }
    e.phaseT += DT;
    if (e.phaseCue) e.phaseCue = dec(e.phaseCue, DT);
    const lines = e.visit ? row.story.visitLines : row.lines, frac = e.hp / e.maxHp;
    while (e.phase < lines.length && frac <= lines[e.phase]) breakBar(c, e, e.visit ? { ...row, crate: false } : row, true);
    if (e.visit && e.phase >= lines.length) { retreat(c, e); i--; }
  }
}
// A visit leaves at its break: off the field and out of its wave (removeEnemy), its HUD record gone; the view splashes where it dove.
function retreat(c, e) {
  removeEnemy(c, e);
  const at = c.s.enemies.indexOf(e);
  if (at >= 0) c.s.enemies.splice(at, 1);
  c.emit('bossRetreat', { id: e.id, enemy: e.type, x: e.x, z: e.z });
}
// The bar breaks at its next line (phase becomes 1 or 2), and a paying break pays.
function breakBar(c, e, row, pay) {
  const phase = e.phase + 1;
  c.emit('phaseBreak', { id: e.id, enemy: e.type, phase, x: e.x, z: e.z, pay, ...(e.visit && { visit: true }) });
  if (pay) {
    rain(c, e, phase);
    // The rally's wake (sim/combat.js startRally) without its horn: every stopped tower runs again.
    for (const t of c.s.towers) if (t.stunned || t.disabled) { t.stunned = t.disabled = 0; t.wakeDwell = 0; c.emit('wake', { towerId: t.id, what: 'break' }); }
    e.phaseCue = BREAK.cue;
    if (phase === 2 && row.crate) pullCrate(c, { x: e.x, z: e.z, floor: BREAK.floor });
  }
  e.phase = phase; e.phaseT = 0;
}
// BREAK.rain of the leader's bounty, as its kill would count it before luck and fever (a winter leader in a seat: the seat's, economy.deaths),
// in BREAK.drops handfuls on a ring around it, falling from above its head. The handfuls' pieces and scatter are drawn from a stream of the
// break's own, seeded by mix(seed, leader and break, BREAK.salt): the run's stream (c.rng) is put back as it was, so no draw of the run moves.
function rain(c, e, phase) {
  const species = c.mob.get(e).seat ?? e.type, n = BREAK.drops, run = c.rng;
  const total = Math.round(BREAK.rain * baseBounty(c, species, e.wave, e.elite, stat(c, 'eco', 'coinValue', 1), e.tier ?? 0));
  c.rng = Math.floor(mix(c.s.run.seed, e.id * 2 + phase - 1, BREAK.salt) * 4294967296) >>> 0;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    drop(c, e.x + Math.cos(a) * 0.9, e.z + Math.sin(a) * 0.9, Math.floor(total / n) + Number(i < total % n), 0, false, false, e.y + 2.4);
  }
  c.rng = run;
}
// 0, 1, 2: the segment the leader is in (0 without a bar).
export const phaseOf = (c, e) => e.phase ?? 0;
// 0, 1, 2: which cadence its moves use (slow, normal, fast): its segment's, and from the forest's second year (F10) the fast one from the
// second segment on. 3.8.0: a 2부 visit always the normal one (the 수달 대장's 9 s dive: it is there to be seen diving, D4).
export const beatOf = (c, e) => {
  const phase = e.phase ?? 0;
  if (c.s.mode === 'story') return e.visit ? 1 : phase;
  return phase >= 1 && c.s.mode === 'endless' && (zoneAt(e.wave - ENDLESS.offset)?.year ?? 0) >= 2 ? 2 : phase;
};
