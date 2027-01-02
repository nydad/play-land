// 6.0.0 호박 멘 개미 떼 (package 떼; ANIMALS.md section 1). Sixteen ants carry a ball bigger than the hero; the crowd walks packed behind it. Make them drop it, run into
// it, and it rolls back up the road through their own file. src/sim/wild/ball.js reads c.v6.wild.ball. Metres, seconds and shares of a body's full health.
// What is said of each skin, by its own name.
const says = (it, of) => Object.freeze({ ballDrop: [it + ' 떨어졌어요!', '달려가서 부딪히면 뻥!', { priority: 6 }], ballRam: ['문이 활짝 열렸어요!', of + ' 문까지 오게 두면 안 돼요', { kind: 'bite' }] });
export const BALL = Object.freeze({
  on: true,
  // The horde: count bodies, the first `crew` of them carry, the rest walk `each` m apart, `behind` m after the ball. open: the share of the road the dust lasts.
  count: 90, crew: 16, each: 0.07, behind: 1.1, open: 0.3, r: 1.05,
  pace: 0.85, tired: 0.45,        // the ball's pace as a share of an ant's, with a full crew and with an empty one
  train: 1.6,                     // behind a file of boards (plank.js) on the same road it waits so many m behind the last one
  relay: 0.4, reach: 3,           // every `relay` s one free place at the ball is taken by an ant from behind, `reach` m away at most
  drop: 8, more: 2, most: 14,     // places empty (or lying toppled) at one moment: it falls; `more` a time they have lifted it again, `most` at most
  // From stage `from` on (2부: of that strength) towers mow: a place whose ant is dead (not toppled) counts `dead` of one, is taken `relay` of the time sooner by the next, and the ball falls by itself
  // only when no more than `left` of them still carry; it takes `lift` of them to get it up again, and a carrier takes
  // `under` of a hit.
  sturdy: { from: 5, dead: 0.5, relay: 0.5, left: 2, lift: 10, under: 0.12 },
  // What a carrier takes of any hit, and what the crowd behind a carried ball takes of a shot from in front of it.
  under: 0.3, shield: 0.35,
  // (hit: m it reaches, most: bodies in one roll, tick: bodies a tick, share: of their full health, down: s they lie)
  // Lying: `lift` ants on their feet within `hands` m get their hands under it for `wait` s, then it wobbles on their shoulders for `wobble` s (a kick in that
  // moment is the great one), then they carry it again. Nobody near for `rot` s: it rolls into the grass and is gone.
  lift: 5, hands: 2.4, wait: 2, wobble: 0.8, rot: 14,
  early: 0.9,                     // (and so is one a hair before it: from this share of the lift on)
  kick: { r: 1.45, v: 3, aim: 0.6 },   // he runs into it: nearer than r m, v m/s and more, aim: the cosine between his way and the ball's middle
  roll: { v: 9, run: 18, hit: 1.25, most: 45, tick: 3, share: 0.85, elite: 0.3, boss: 0.03, down: 0.9 },
  great: { v: 13, run: 30, hit: 1.5, most: 90, tick: 6, share: 1, elite: 0.45, boss: 0.06, down: 1.4 },
  prize: { base: 12, stage: 4 },  // acorns (base + stage × the stage) a great one shakes out of it once it has gone through more bodies than a plain one can
  stuck: 0.8,                     // m it still rolls once it has hit as many as it can
  kicks: 3,                       // after so many it bursts where it stops
  back: { near: 4, run: 8 },      // kicked at his own door it bounces off it and comes back this far
  // What is in it: acorns (base + stage × the stage), a blow of snow, a puddle that slows like honey.
  burst: { pumpkin: { base: 12, stage: 4 }, snow: { r: 3, share: 0.4, boss: 0.03, down: 1.2 }, melon: { r: 2.2, time: 4 } },
  ram: 4,                         // s the door stands open when they get it there: nobody gnaws, whoever arrives bites
  skin: { winter: 'pumpkin', snow: 'snow', spring: 'melon' },
  text: Object.freeze({
    pumpkin: Object.freeze({ name: '호박 멘 개미 떼', tip: '개미들이 커다란 호박을 메고 와요! 떨어지면 달려가서 뻥 차요.' }),
    snow: Object.freeze({ name: '눈덩이 멘 개미 떼', tip: '개미들이 눈덩이를 메고 와요! 떨어지면 뻥, 구를수록 커져요.', says: says('눈덩이가', '눈덩이를') }),
    melon: Object.freeze({ name: '수박 멘 개미 떼', tip: '개미들이 커다란 수박을 메고 와요! 떨어지면 달려가서 뻥 차요.', says: says('수박이', '수박을') }),
    // (heave: what they say while they get under it. fell: over a plain kick's count, '콰당! ×45'.)
    drop: '쿵!', kick: '뻥!', great: '뻐엉!', burst: '퍽!', fell: '콰당!', heave: '영차, 영차', now: '지금!', ram: '문이 활짝 열렸어요!', hint: '달려가서 차요!',
    icon: 'ant',
    says: says('호박이', '호박을'),
    buzz: Object.freeze({ ballDrop: 25, ballKick: 35, ballBounce: 20, ballBurst: 35, ballRam: 60 }),
  }),
});
