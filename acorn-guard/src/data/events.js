// 3.8.0 봄숲 아기 다람쥐 (SEQUEL F8, M2-build §3.b): a baby squirrel lost at a road's edge for `stay` s; the hero who reaches it brings it home.
// Shared by 2부 and the endless forest, so it lives here and not in data/spring/ (E16 keeps endless tables out of spring/*). sim/events.js plays it.
//   squirrel  stay       seconds it waits (the ground ring empties over them)
//             catchR     the hero's reach (the toad's), plus `size`, the squirrel's own
//             from       metres from the burrow mouth along the road it may sit (every whole metre)
//             side       metres off the road's centre line (either side)
//             towerGap   at least this far from every open site's centre (a site, not a tower: the spot is state-free)
//             roadGap    more than this far from every other open road
//             barn       barn health it brings back (up to the barn's maximum)
//             pouch      the acorns of a rescue that is not the stage-2 card: this share of the wave's planned income
//             drops      the handfuls the pouch falls in around the hero
//   story     fixed      stage → its event wave; from: the first stage whose wave is drawn from `waves` (stage 1 has none)
//             card       the stage whose squirrel brings a card (once a run: perks.found)
//   endless   first, every, skipEvery: k = first + every·j, never on a multiple of skipEvery; pushZone, pushAt: a slot at these waves of the
//             zone (local) moves one wave on, built or not, so the schedule never shifts when a zone is built
//   salt      the derived rolls (mix(seed, index, salt)): the spot, the story's wave, the pouch's own stream
import { TOAD } from './constants.js';

export const EVENT = Object.freeze({
  squirrel: Object.freeze({ stay: 20, catchR: TOAD.catchR, size: 0.3, from: Object.freeze([8, 14]), side: Object.freeze([1.5, 2.0, 2.5]),
    towerGap: 4, roadGap: 1.5, barn: 5, pouch: 0.5, drops: 6 }),
  story: Object.freeze({ fixed: Object.freeze({ 2: 3 }), from: 3, waves: Object.freeze([2, 3, 5]), card: 2 }),
  endless: Object.freeze({ first: 28, every: 12, skipEvery: 25, pushZone: 'windmill', pushAt: Object.freeze([3, 15]) }),
  salt: Object.freeze({ spot: 0xc3a1, wave: 0xc1e1, pouch: 0xc4f1 }),
});
