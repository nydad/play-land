// Numbered cells in the night-market sheet. Rotate within a district and
// a price tier: choosing the artwork must not spend a combat RNG draw.
const snacks = [
  [0, 3, 4, 10], // rice ball, sotteok, fish bun, mandu
  [8, 15, 3, 4], // arcade & ballpark
  [6, 0, 10], // the last train
  [12, 6, 15, 3], // riverside picnic
  [10, 4, 0, 3],
  [4, 6, 10, 0],
]
const suppers = [
  [1, 11, 13],
  [9, 1, 13],
  [7, 5, 11],
  [5, 11, 1],
  [11, 7, 5],
  [13, 1, 7],
]
export const COLD = new Set([2, 6, 12, 14, 15])
export function serve(w, kind) {
  let menu
  const stage = w.stage
  if (kind === 'rice') menu = snacks[stage]
  else if (kind === 'chicken') menu = suppers[stage]
  else if (kind === 'soda') menu = stage % 2 ? [14, 2] : [2, 14]
  if (!menu) return
  w.served ??= {}
  const n = w.served[kind] || 0
  w.served[kind] = n + 1
  return menu[n % menu.length]
}
