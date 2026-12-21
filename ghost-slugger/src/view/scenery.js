import { W, ZOOM } from '../core/util.js'
import { district } from '../data/districts.js'

export const PARALLAX = 0.63
const cache = new WeakMap()
export function scenery(w) {
  if (cache.has(w.blocks)) return cache.get(w.blocks)
  const panels = [],
    floors = []
  const at = (x) => Math.round(x * ZOOM * PARALLAX)
  const end = at(w.blocks.at(-1).at)
  const spans = w.blocks
    .filter((b) => w.belt.winding || !b.pass)
    .map((b) => ({
      ...district(w.stage, b.row ?? b.index, b.kind === 'boss'),
      ...(b.upper
        ? { plate: [0, 1, 1, 1, 'roof', 'altar'][w.stage], ground: [1, 3, 3, 5, 6, 7][w.stage] }
        : {}),
      at: b.at,
      base: b.plate,
    }))
  // When a fork locks in, the entire viewport is already visible.
  // Roll its new scenery in from beyond the right edge, even with
  // shake. The foreground runs faster. Give each facade enough width
  // before it catches up with the district's original seams.
  const turn = w.blocks.findIndex((b) => b.alley)
  const fork = w.belt.edition >= 7 && turn >= 0 ? turn : Infinity
  function seam(i, project, inset) {
    const x = project(spans[i].at) + inset
    if (i < fork) return x
    return Math.max(x, project(spans[fork].at) + W + 24 + (i - fork) * 268)
  }
  const near = (x) => Math.round(x * ZOOM)
  for (let i = 0; i < spans.length; i++) {
    const a = spans[i]
    if (i === 0 || a.ground !== spans[i - 1].ground)
      floors.push({ n: a.ground, x: i ? seam(i, near, 146) : -12 })
  }
  let i = 0
  const join = (j) => (j === 0 ? -12 : j === spans.length - 1 ? end - 5 : seam(j, at, 106))
  while (i < spans.length - 1) {
    const a = spans[i],
      x = join(i)
    // Do not stretch an earlier mural when the far branch happens
    // to share its plate. Its crop must agree on both approaches.
    do i++
    while (i < spans.length - 1 && i !== fork && spans[i].plate === a.plate)
    const width = join(i) - x
    const n = Math.max(1, Math.round(width / 620))
    for (let j = 0; j < n; j++) {
      const start = Math.floor((width * j) / n)
      panels.push({ ...a, x: x + start, width: Math.floor((width * (j + 1)) / n) - start, alt: j % 2 })
    }
  }
  panels.push({ ...spans.at(-1), x: end - 5, width: W + 16, boss: true })
  const plan = { panels, floors }
  cache.set(w.blocks, plan)
  return plan
}
