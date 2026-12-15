// 3.7.0 숲의 한 해 (docs/SEQUEL.md F10-F12): the endless forest's year as a wave starts. startWave calls yearStart right after the wave's checkpoint, so
// a reload or a retry of the wave goes back to before it and plays it once more: the band says the zone once a start. The 숲지기 festival's crate
// (crates are never saved: checkpoint.js clears them) falls on the first start of k145, 265, ... only, as a milestone's gift (perks.js grantGift):
// a retry or a reload has the run's best wave (s.endless.wave, raised by startWave after this call and by restore) at k already, and a settled
// sale may have kept the first crate's buffs in the checkpoint. A lost k145 does not get the crate again. Nothing here is saved or drawn from c.rng.
//   zoneEnter {zone, year}  the first wave of a built zone (data/forest-year.js): the HUD's band. The view's look and the music read the zone
//                           from k themselves, so a load in the middle of a zone shows it too.
//   festival  {year}        the years kept (1 at k145), after the crate's own crateDrop: a forced jackpot (luck.js rollSlot resets the pity), dropped
//                           at the spot nearest the barn's front door (its south door, the one its model opens and the camera faces: F11's
//                           '곳간 문') with no draw, off the crate clock (extra), twice as long on the ground.
import { builtZoneAt, isFestival, YEAR } from '../data/forest-year.js';
import { pullCrate } from './economy.js';
import { forestWave } from './forest.js';

export function yearStart(c, index) {
  if (c.s.mode !== 'endless') return;
  const k = forestWave(index), zone = builtZoneAt(k);
  if (zone?.local === 0) c.emit('zoneEnter', { zone: zone.id, year: zone.year });
  if (!isFestival(k) || k <= c.s.endless.wave) return;
  const [x, z] = c.data.MAP.barn?.doors?.S ?? [0, 0];
  // No open spot near the barn (a test's bare map): no crate, and nothing to announce.
  if (pullCrate(c, { x, z, force: 'jackpot', extra: true, ttlMul: 2 })) c.emit('festival', { year: (k - YEAR.from) / YEAR.length });
}
