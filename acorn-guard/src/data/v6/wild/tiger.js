// 6.0.0 호랑이 대장 (package 호랑이와 감나무; docs/V6.md section 20.4, ANIMALS.md section 5). A leader that leaves its road for HIM: it walks in his footprints, crouches, and leaps
// where he stood. Whoever stood there with him is flat. src/sim/wild/tiger.js reads c.v6.wild.tiger.
const rows = {
  tiger: { name: '호랑이 대장', hp: 2600, speed: 1.1, bite: 40, coin: 260, xp: 42, armor: 2, size: 1.3, traits: ['boss'], desc: '대장 발자국을 따라와서 덮쳐요 · 덮친 자리는 납작해져요',
    counter: '개미 떼 속에서 기다리다 비켜요 · 엎어져 있을 때 몰아쳐요', ability: {}, boss: true, wild: 'tiger' },
};
export const TIGER = Object.freeze({
  on: true, rows,
  intro: { tiger: '호랑이 대장 · 대장만 쫓아와서 덮쳐요. 개미 떼 속에서 기다리다 비키면 떼가 납작해져요.' },
  beats: { tiger: ['sling', 'cannon', 'mirror'] },
  // Its line in the briefing is data/text.js BOSS_GIMMICK, the look of a tower it landed by view/disable-looks.js.
  hide: 0.16, open: 2.6,          // what a hit does to it on its feet, and while it lies on its chin
  smell: 10, give: 6, far: 15,    // m at which it notices him; after so many s or beyond so many m it gives up
  sniff: [4.8, 5.3, 5.8, 6.2],    // m/s in his footprints, a little faster with every quarter of its health it has lost
  hold: { n: 8, smell: 18, v: 7 },   // he stands in the road before a crowd of n (길막): prey that stands still, so it smells him from so far, at once, and runs
  near: 4.5, follow: 0.55, lock: 0.4, leap: 0.42,   // it crouches, the ring follows him, the ring stays, it leaps
  ring: 3.2, hero: 1.3,           // m: whom the landing reaches, and how near it must come down to sit on his bag
  big: 0.45, down: 1.5,           // the small ones in the ring are flat; the others lose this share and lie so many s
  flat: { wait: 0.42, out: 0.11, most: 0.95 },      // s a flat one lies there before it pops: the middle first, `out` s later with every metre
  slide: 2, lie: 2.6, stuck: 4,   // m it slides on, s it lies on its chin; in honey it does not slide and lies longer
  heap: { each: 0.02, most: 1.4 },                  // s longer with every small one it has under its belly
  tower: { r: 1.6, stun: 2 },     // a tower so near the landing is stopped
  eat: 3, toll: 0.06,             // it caught him: it sits on his bag so long and eats this share of his acorns
  back: [12, 9, 6, 3, 0], ahead: 6, home: 5,        // it bounds back to its road (m/s), so far behind where it left it (less every time), `ahead` m before it at most
  door: 8,                        // so near the barn it smells nothing but acorns
  rest: 3.2,                      // s on its road before it smells him again
  // A guest of the middle of a stage: m/s on its road (it trots with the crowd it came with), its health as a share of what such a guest has, by the stage ({ stage: times }),
  // and how many quarters of it 휘청 still guards.
  visit: { v: 2.3, rest: 2.2, hp: { winter: { 7: 28, 15: 10 }, spring: { 6: 1, 16: 1.5 } }, lines: 2 },
  seat: { hp: 0.65 },             // as the last wave's leader: its health, times that of the boar whose seat it has
  // 곶감이다! It landed within `near` m of a persimmon tree with fruit on it: it runs `back` m home along its road, v m/s, over whoever is in its way (r m), and has lost hp of its health.
  scared: { near: 2.8, v: 7, back: 16, r: 1.6, hp: 0.12 },
  text: Object.freeze({ name: '호랑이 대장', hello: '떡 하나 주면 안 잡아먹지!', sniff: '킁킁!', tip: '호랑이는 대장만 쫓아와요. 개미 떼 속에 서 있다가 동그라미가 멈추면 비켜요!', caught: '도토리 내놔!', miss: '어디 갔지?', flat: '납작!', heap: '떼로 납작!', scared: '곶감이다!',
    icon: 'tiger',
    says: Object.freeze({ tigerSmell: ['호랑이가 냄새를 맡았어요!', '떼 속에 서 있다가 동그라미가 멈추면 비켜요', { priority: 7, kind: 'boss', duration: 3800 }],
      tigerScared: ['곶감이다!', '호랑이가 달아나요', { kind: 'boss' }] }),
    buzz: Object.freeze({ tigerLock: 20, tigerLand: 55, tigerCaught: 60 }) }),
});
