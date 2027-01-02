// 6.0.0 the stagger: what makes a leader the climax of its stage (docs/V6.md 9). Read only under s.run.v6 (sim/stagger.js). null = no leader ever staggers.
// Each time a leader has lost another quarter of its health it stops, dazed, with its guard down, and acorns fall out of its bag. What it was about to do is
// forgotten (a marked roar, a burial, a dive, a charge), one in the air drops to the road, and the moment it comes to it goes for its move at once.
export const STAGGER = {
  lines: [0.75, 0.5, 0.25],  // shares of its full health; each counts once, whatever heals it afterwards
  time: 2.5,                 // s it stands
  gap: 4,                    // s after it came to before the next line can fall. Until then, and while it stands, no hit takes it past that line (the last
                             // quarter is free): the three of them are three moments of a fight and not one melt
  take: 1.6,                 // what every hit is worth meanwhile
  honey: [0.15, 0.13, 0.11, 0.1],   // a honey pot that lands on it meanwhile takes this share of its full health (times `take`), stage 1 first: the hero's own moment
  bag: 0.1, drops: 6,        // each line drops this share of the leader's bounty, in this many handfuls around it
  // The leader's own clock when it comes to (s on m.timer, data/enemies.js ability): its next move follows about a second later. A species without a line goes
  // on where it was.
  wake: { boar: 8, crowking: 7, moleking: 1 },
};
