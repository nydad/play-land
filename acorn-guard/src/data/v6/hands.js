// 6.0.0 길막, 꿀범벅, 문 앞 3초 (owner: HANDS; docs/V6.md section 14). sim/hands.js reads it as c.v6.hands, view/hands.js through v6Of(s). A part that is null plays as
// 4.0.0 did: he holds nobody, the pot falls where it did, whoever reaches the door bites at once.
//
// hold: he stands in the road and the small ones pile up against him.
//   still   s he must stand before it begins; slow: m/s and under is standing (a thumb resting on the glass wobbles)
//   slip    m he may drift from where he planted his feet before it counts as a step away
//   road    m to the road's middle; mouth, door: m of road next to the burrow and next to the barn where nobody is held
//   gap     m between him and the first one; perMetre: bodies to a metre of the queue behind it
//   base, each   the share of his strength a second costs: base + each × bodies held. refill: what a second of walking gives back
//   least   the share that must be used up before a step away counts: under it he was only passing by, and everybody just walks on (and may be held again)
//   min     bodies it takes: with fewer nothing is won or lost, they simply walk on
//   topple  s of stun for the whole strength used (the later he steps away, the longer); pay: times the acorns of one felled while held or payFor s after
//   rest    s until he can hold again; overRest: after he was bowled over
//   burst   the pace of those who bowled him over, for burstT s; silent: s his boomerang rests then
// pot: [bodies caught, seconds until the next pot] from the largest up; crowdOverBoss: a circle of so many goes before a healthy leader; ringEvery: ticks
// door: time, boss: s of gnawing before the bite; seats: how many ordinary animals gnaw at once (the next one bites as it arrives); near: m, he stands
//   by and the clock runs ease times as fast; most, bossMost: s at the door in all, whatever holds it there
export const HANDS = Object.freeze({
  hold: Object.freeze({ still: 0.2, slow: 0.8, slip: 0.35, road: 1.3, mouth: 4, door: 2, gap: 0.9, perMetre: 20, base: 0.12, each: 0.0032, refill: 0.2,
    least: 0.2, min: 8, topple: 1.6, pay: 2, payFor: 2, rest: 5, overRest: 8, burst: 1.35, burstT: 3, silent: 2 }),
  pot: Object.freeze({ refund: Object.freeze([[80, 2], [40, 4], [20, 7]]), crowdOverBoss: 25, ringEvery: 6 }),
  door: Object.freeze({ time: 2, boss: 3, seats: 7, near: 3.2, ease: 0.5, most: 6, bossMost: 8 }),
});
