// The palette is a cosmetic. Never read or compare it in the simulation.
export const TRAILS = [
  { name: '빙하', need: 0, left: '#00efff', right: '#00d0ff', rush: '#ffb106' },
  { name: '벚꽃', need: 20, left: '#fe369c', right: '#ff92c2', rush: '#ff225d' },
  { name: '오로라', need: 32, left: '#08ffc3', right: '#7d47ff', rush: '#00ffa2' },
  { name: '일몰', need: 45, left: '#ff391c', right: '#ffba06', rush: '#ff471a' },
  { name: '별빛', need: 60, left: '#ffe927', right: '#ed4dff', rush: '#fff071' },
];
// Complete a town's crane set to earn an alternative route to a trail.
// The final palette belongs exclusively to the village at the summit.
export const PALETTES = [...TRAILS, { name: '설화', left: '#fff6b4', right: '#a893ff', rush: '#fffded' }];
export const validTrail = (id, stars, album, runs) =>
  Number.isInteger(id) &&
  PALETTES[id] &&
  (PALETTES[id].need <= stars || album?.keeps?.[id + 2]?.cranes === 7 || runs?.routes?.[id + 2]?.cranes === 7)
    ? id
    : 0;
