import { W, ZOOM } from '../core/util.js'
import { district, HIGH, nextTo } from '../data/districts.js'

export const PARALLAX = 0.63
// Past this width a painting is stretched until its wheels turn oval.
const WIDE = 640
// A strip laid end to end from x0 to x1, every other repeat back to
// front, so a join always meets its own reflection and never cuts a
// light in half. u is the first source column, k the repeat.
export function repeats(x0, x1, width, origin) {
  const out = []
  for (let x = x0; x < x1;) {
    const k = Math.floor((x - origin) / width),
      into = x - origin - k * width,
      n = Math.min(width - into, x1 - x),
      back = !!(k & 1)
    out.push({ x, n, k, back, u: back ? width - into - n : into })
    x += n
  }
  return out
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
  for (const { a, x, to, next } of runs) {
    const width = to - x
    // The train rolls on for as long as the platform does.
    const n = w.stage === 2 && a.plate === 0 ? 1 : Math.max(1, Math.ceil(width / WIDE))
    for (let j = 0; j < n; j++) {
      const left = x + Math.floor((width * j) / n),
        right = x + Math.floor((width * (j + 1)) / n)
      const plate =
        [a.plate, ...nextTo(w.stage, a.plate).filter((p) => to - right >= W || !next.includes(p))].find((p) =>
          clear(p, left)
        ) ?? a.plate
      panels.push({ ...a, plate, x: left, width: right - left, alt: +!clear(plate, left) })
      seen.set(plate, right)
    }
  }
  panels.push({ ...spans.at(-1), x: end - 5, width: W + 16, boss: true })
  const plan = { panels, floors }
  cache.set(w.blocks, plan)
  return plan
}
