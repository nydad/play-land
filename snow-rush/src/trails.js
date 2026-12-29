// The palette is a cosmetic. Never read or compare it in the simulation.
export const TRAILS = [
  { name: '빙하', need: 0, left: '#00efff', right: '#00d0ff', rush: '#ffb106' },
  { name: '벚꽃', need: 20, left: '#fe369c', right: '#ff92c2', rush: '#ff225d' },
  { name: '오로라', need: 32, left: '#08ffc3', right: '#7d47ff', rush: '#00ffa2' },
  { name: '일몰', need: 45, left: '#ff391c', right: '#ffba06', rush: '#ff471a' },
  { name: '별빛', need: 60, left: '#ffe927', right: '#ed4dff', rush: '#fff071' },
];
export const validTrail = (id, stars) => (Number.isInteger(id) && TRAILS[id]?.need <= stars ? id : 0);
