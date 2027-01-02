// 6.0.0 판자 든 들쥐 떼 (package 떼; ANIMALS.md section 2). Sixty mice in ranks of two, each behind a board taller than itself: whatever comes from in front glances off. Run
// round and push the last one, and they all go over, one after another. src/sim/wild/plank.js reads c.v6.wild.plank.
export const PLANK = Object.freeze({
  on: false,
  count: 60, rank: 2, gap: 0.62, open: 0.22,   // ranks of two, gap m from rank to rank; open: the share of the road the dust lasts
  pace: 0.8,
  guard: 0.2, front: 0.1,         // a board's share of a hit from in front (front: the cosine from which it is in front); venom and fire go round it
  push: { r: 0.95, v: 3 },        // he touches one at a run: it falls the way he ran
  next: 1.15, step: 0.05,         // the next one within `next` m goes over `step` s later
  down: 2.6, open2: 2,            // s they lie; pushed from behind they lie bare: what they take then
  brace: 8,                       // pushed from in front they fall under their boards, and stand braced against it for so long after
  // The k-th of one chain is hit by all the boards behind it: base + more × k of its health, `most` at most. From the 43rd on they go up like corks.
  chain: { base: 0.06, more: 0.022, most: 1.2 },
  pay: 2,
  text: Object.freeze({ name: '판자 든 들쥐 떼', tip: '판자가 앞을 다 막아요! 뒤로 돌아가서 맨 뒤 들쥐를 밀어 봐요.', clack: '탁!', hint: '뒤에서 밀어요!', braced: '버텼어요!', all: '와르르!',
    icon: 'mouse',
    says: Object.freeze({ plankBrace: ['앞에서는 안 밀려요!', '뒤로 돌아가서 밀어요'] }),
    buzz: Object.freeze({ plankPush: 20, plankEnd: { n: 20, ms: 45 } }) }),
});
