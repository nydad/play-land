// 6.0.0 흉내쟁이 여우 (package 짐승; ANIMALS.md section 4). It hops to the roadside among the towers and turns into the best of them, tail and all. Every shot goes at whatever is nearest:
// a tower of his, or the animals he holds beside it. src/sim/wild/fox.js reads c.v6.wild.fox.
const rows = {
  mimicFox: { name: '흉내쟁이 여우', hp: 200, speed: 3, bite: 3, coin: 30, xp: 16, armor: 0, size: 0.8, traits: ['fast'], desc: '초소로 둔갑해서 아무나 쏴요 · 꼬리는 못 숨겨요',
    counter: '꼬리 달린 초소를 찾아서 부딪혀요 · 떼를 그 앞에 세워 두면 대신 쏴 줘요', ability: {}, wild: 'fox' },
};
export const FOX = Object.freeze({
  on: true, rows,
  intro: { mimicFox: '흉내쟁이 여우 · 초소로 둔갑해서 가까운 건 아무나 쏴요. 꼬리 달린 초소를 찾아 부딪혀요.' },
  beats: { mimicFox: ['sling', 'shroom'] },
  // Its place: beside the road, `side` m from the middle, at the metre of it where most of his towers' reach lies, `site` m and more from every site, `road` from every road.
  // front: no site stands so near before it, towards the camera (z), and so little to the side (x).
  side: 1.9, site: 2.3, road: 1.5, from: 0.16, to: 0.5, front: { x: 1.8, z: 5 },   // (from, to: shares of its road)
  guard: 0.3,                     // what it takes of a hit on its way there: it is quick and hard to hit
  hop: 0.5, settle: 1, stay: 18,  // s it hops, s before the first shot, s it stays before it gets bored and runs for the door
  every: 1.3, twitch: 0.45, reach: 6,   // s from shot to shot; its ears twitch so long before one; m
  stands: 3, passes: 2,           // whom it throws at: whatever is nearest, but an animal that stands still (he holds it, it lies, it is stuck in honey) counts as so many m nearer, one that walks by as so many further
  small: 0.5, other: 0.2, boss: 0.015, splash: 1.6, most: 14,   // a tuft of fur at animals: shares of their full health, r m, so many bodies
  // At a tower: it sneezes and stands still for `knock` s (he wakes it as he wakes any), and a sneeze is catching: every tower within `r` m of it sneezes too, `time` s.
  knock: 4, sneeze: { r: 5, time: 3 },
  bump: { r: 1.5, v: 2.5 },       // he runs into it: it pops
  smoke: { r: 3.5, back: 2, down: 0.8 },
  dizzy: 2.5, take: 1.6,
  text: Object.freeze({ tip: '어? 초소가 하나 늘었어요! 꼬리 달린 초소를 찾아서 부딪혀요.', pop: '들켰다!', bored: '에이, 심심해!', sneeze: '에취!', hold: '흡!',
    icon: 'mimicFox',
    says: Object.freeze({ foxFake: ['초소가 하나 늘었어요?', '꼬리 달린 초소를 찾아서 부딪혀 봐요', { priority: 6, ttl: 6000 }] }),
    buzz: Object.freeze({ foxOut: 35 }) }),
});
