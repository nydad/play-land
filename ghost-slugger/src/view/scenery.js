import { W, ZOOM } from '../core/util.js'
import { district, HIGH, nextTo } from '../data/districts.js'

export const PARALLAX = 0.63
// Past this width a painting is stretched until its wheels turn oval.
const WIDE = 640
// A strip laid end to end from x0 to x1. With turn, every other repeat
// is back to front, so a join always meets its own reflection and never
// cuts a light in half. u is the first source column, k the repeat.
export function repeats(x0, x1, width, origin, turn = true) {
  const out = []
  for (let x = x0; x < x1;) {
    const k = Math.floor((x - origin) / width),
      into = x - origin - k * width,
      n = Math.min(width - into, x1 - x),
      back = turn && !!(k & 1)
    out.push({ x, n, k, back, u: back ? width - into - n : into })
    x += n
  }
  return out
}
// Where to cut between two overlapping pictures, lap columns wide: for each
// row the column where they differ least, never more than one column from
// the row above. In stone that runs along the joints, on a roof along a rib.
export function seam(lap, rows, differ) {
  const from = new Int8Array(lap * rows)
  let cost = Float64Array.from({ length: lap }, (_, x) => differ(x, 0)),
    next = new Float64Array(lap)
  for (let y = 1; y < rows; y++) {
    for (let x = 0; x < lap; x++) {
      let step = 0
      if (x > 0 && cost[x - 1] < cost[x]) step = -1
      if (x < lap - 1 && cost[x + 1] < cost[x + step]) step = 1
      next[x] = cost[x + step] + differ(x, y)
      from[y * lap + x] = step
    }
    ;[cost, next] = [next, cost]
  }
  const path = new Array(rows)
  let x = cost.indexOf(Math.min(...cost))
  for (let y = rows - 1; y >= 0; y--) {
    path[y] = x
    x += from[y * lap + x]
  }
  return path
}
// The flights of one crossing as they are drawn. On a landing the street
// behind shows between two of them: a slit too narrow to read as a street
// is one wide flight instead. The last flight of a district lands before
// the arena, not on its floor.
export function flights(spans, landing, arena = Infinity) {
  const out = []
  for (const [a, b] of spans) {
    const prior = out.at(-1)
    if (landing && prior && a - prior[1] < 130) prior[1] = b
    else {
      const over = landing ? 0 : Math.max(0, b - arena)
      out.push([a - over, b - over])
    }
  }
  return out
}
// A long stretch in panels of at most one painting each. The first is its
// own, the second a neighbour's, and the third is its own again as soon as
// the first has left the screen.
export function split(width, rolling = false) {
  // The train rolls on for as long as the platform does.
  const n = rolling ? 1 : Math.max(1, Math.ceil(width / WIDE))
  if (n === 2) {
    const own = Math.min(WIDE, width - 300)
    return [own, width - own]
  }
  if (n === 3) {
    const between = Math.max(W, width - 2 * WIDE),
      own = (width - between) >> 1
    return [own, between, width - between - own]
  }
  return Array.from({ length: n }, (_, j) => Math.floor((width * (j + 1)) / n) - Math.floor((width * j) / n))
}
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
      // The arena has no row of its own. It lies past the last one.
      ...district(w.stage, b.kind === 'boss' ? Infinity : (b.row ?? b.index), b.kind === 'boss'),
      ...(b.upper ? HIGH[w.stage] : {}),
      row: b.row ?? b.index,
      landing: !!b.pass,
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
    // Off a landing the new floor starts under the last step, or a strip
    // of the old one is left standing between the two.
    if (i === 0 || a.ground !== spans[i - 1].ground)
      floors.push({ n: a.ground, x: i ? seam(i, near, spans[i - 1].landing ? 116 : 146) : -12 })
  }
  let i = 0
  const runs = []
  const join = (j) => (j === 0 ? -12 : j === spans.length - 1 ? end - 5 : seam(j, at, 106))
  while (i < spans.length - 1) {
    const a = spans[i],
      x = join(i)
    // Do not stretch an earlier mural when the far branch happens
    // to share its plate. Its crop must agree on both approaches.
    do i++
    while (i < spans.length - 1 && i !== fork && spans[i].plate === a.plate)
    // What the next stretch is known for. At a fork, on either road.
    const next = i === fork ? [district(w.stage, spans[i].row).plate, HIGH[w.stage].plate] : [spans[i].plate]
    runs.push({ a, x, to: join(i), next })
  }
  // The street before the arena keeps room for its own landmark.
  const [far, door] = runs.slice(-2)
  if (runs.length > 1 && door.to - door.x < 360 && door.x - far.x > 1000) far.to = door.x = door.to - 360
  // No picture comes back while its last showing is still on the screen.
  const seen = new Map()
  const clear = (plate, x) => !(x - seen.get(plate) < W)
  const shown = new Map()
  const count = (plate) => shown.get(plate) ?? 0
  for (const { a, x, to, next } of runs) {
    let widths = split(to - x, w.stage === 2 && a.plate === 0)
    // Its picture is still in view: the neighbour bridges the gap instead.
    if (widths.length === 2 && !clear(a.plate, x)) {
      const gap = Math.max(widths[1], seen.get(a.plate) + W - x)
      widths = [gap, to - x - gap]
    }
    let left = x,
      told = false
    for (const width of widths) {
      const right = left + width
      // A neighbour goes first until the street has shown it twice, its own
      // stretch further on included. Then whatever has been up the least.
      const rank = ({ plate, close, last }) => {
        const n = count(plate) + (last > a.row)
        return close && n < 2 ? n - 2 : n
      }
      const rest = nextTo(w.stage, a.plate)
        .filter((p) => to - right >= W || !next.includes(p.plate))
        .sort((p, q) => rank(p) - rank(q))
        .map((p) => p.plate)
      const order = count(a.plate) > (told ? 1 : 2) ? [...rest, a.plate] : [a.plate, ...rest]
      const plate = order.find((p) => clear(p, left)) ?? a.plate
      panels.push({ ...a, plate, x: left, width, alt: +!clear(plate, left) })
      told ||= plate === a.plate
      seen.set(plate, right)
      shown.set(plate, count(plate) + 1)
      left = right
    }
  }
  panels.push({ ...spans.at(-1), x: end - 5, width: W + 16, boss: true })
  const plan = { panels, floors }
  cache.set(w.blocks, plan)
  return plan
}
