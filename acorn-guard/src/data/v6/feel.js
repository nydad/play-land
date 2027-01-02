// 6.0.0 손과 눈 (owner: FEEL; docs/V6.md section 12): { aim, call, retry, clear, steps }. null: 4.0.0's own aims, early call, retry clock and clear.
// sim/feel.js reads it as c.v6.feel, the view and the UI through v6Of(s). (view/feel.js FEEL is another thing: the shake, the flash and their times.)
export const FEEL6 = Object.freeze({
  // The aim 'crowd': where a shell meets the most animals, and of two equal crowds the one nearer the barn. `metres`: how much nearer the barn one more
  // body is worth (a pure count, 1000, let those already past the crowd walk in: 60% of careful runs cleared stages 1-5; with 1 all of them did).
  // `start`: the families whose new towers take it by themselves; `weigh`: how many bodies an armoured one counts for to a branch that is made against armour (the mortar).
  aim: { start: ['cannon'], radius: 1.6, metres: 1, weigh: { mortar: 4 } },
  // The early call as a dare: paid only while animals are still out. Every skipped second refills `pot` seconds of the honey pot's clock and `log` of the
  // log's gauge, times 1 to `brave` as the field holds up to `full` animals; and the animals left (the `cap` dearest) pay `coin` of their bounty at once.
  call: { pot: 1, log: 0.025, full: 30, brave: 2, coin: 0.35, cap: 40 },
  // A retried wave runs no clock: it waits for 준비 끝!, and until then a tower sells for every acorn it took.
  retry: { wait: true, refund: true },
  // 손보는 시간: from stage `from` on, when every site stands full, the seconds before a stage's first wave (`time`) are for changing the board to what the stage asks: a
  // tower sells for every acorn it took, and the first sale stops the clock until 준비 끝!. Who changes nothing taps nothing.
  shop: { from: 7, time: 15 },
  // Seconds the field keeps after the stage's last animal, before its clear: a leader felled, a leader that walked in, nobody of note.
  clear: { felled: 2.6, walked: 1.6, plain: 0.5 },
  // Every level and star shows on the tower; the first shot after a purchase comes `show` s later.
  steps: { show: 0.28 },
});
