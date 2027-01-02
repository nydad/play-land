// 6.0.0 판자 든 들쥐 떼 (package 떼; ANIMALS.md section 2). Sixty mice in ranks of two, each behind a board taller than itself: whatever comes from in front glances off. Run
// round and push the last one, and they all go over, one after another. src/sim/wild/plank.js reads c.v6.wild.plank.
export const PLANK = Object.freeze({
  on: true,
  count: 60, gap: 0.62, side: 0.5, open: 0.22,   // two abreast, each side m from the road's middle, gap m from pair to pair; open: the share of the road the dust lasts
  pace: 0.55,                     // (Careful steps: a board is heavy, and nobody sees much. He has time to go round them.)
  oneBall: true,                  // (They run in one cloud: two would come out with a gap between them, and a push would end at it.)
  guard: 0.15, front: -0.35,      // a board's share of a hit from in front and from beside (front: the cosine from which it is not behind); venom and fire go round it
  // He touches one at a run: nearer than r m, v m/s and more. behind: the cosine of his way with the road's from which it is a push in the back; against them (as steep) it counts
  // within `head` m of the first one only.
  push: { r: 0.95, v: 3, behind: 0.3, head: 1.5 },
  ready: 0.7,                     // the hint stands behind them once a push would run through this share of the file
  wait: 1.2,                      // m the last one may fall behind his place: then the whole file waits for him
  next: 1.9,                     // the next one within `next` m goes over too, after
  step: { first: 0.08, less: 0.0011, least: 0.028 },   // s: faster and faster as the chain runs
  down: 2.6, open2: 2,            // s they lie; pushed from behind they lie bare: what they take then
  brace: 8,                       // pushed from in front they fall under their boards, and stand braced against it for so long after
  // The k-th of one chain is hit by all the boards behind it: base + more × k of its health, `most` at most. From the 23rd on they go up like corks.
  chain: { base: 0.1, more: 0.04, most: 1.3 },
  text: Object.freeze({ name: '판자 든 들쥐 떼', tip: '판자가 앞을 다 막아요! 뒤로 돌아가서 맨 뒤 들쥐를 밀어 봐요.', push: '툭!', clack: '탁!', hint: '여기서 밀어요!', braced: '꿈쩍도 안 해요!', all: '도미노', flat: '납작!',
    icon: 'mouse',
    // (At the second push from in front: they stand braced. By then he has seen that the first one only made them lie down.)
    says: Object.freeze({ plankBrace: ['앞에서는 안 밀려요!', '뒤로 돌아가서 밀어요'] }),
    buzz: Object.freeze({ plankPush: 20, plankEnd: { n: 20, ms: 45 } }) }),
});
