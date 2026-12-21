// Where a tap lands: printed labels as buttons, and the arrows and squares inside a menu row.
// Numbers in, numbers out, no canvas, so tests/taps.test.mjs covers it without a browser.
export const REACH = 10 // px around a printed label that still count as the label

export const inside = (p, r) =>
  !!(p && r) && p.x >= r[0] && p.x < r[0] + r[2] && p.y >= r[1] && p.y < r[1] + r[3]

// labels: [{ b, box: [x, y, w, h], reach }], as drawn. The name of the nearest one within its reach,
// else null.
export function tapAt(labels, p) {
  let hit = null,
    best = Infinity
  if (!p) return hit
  for (const { b, box, reach = REACH } of labels || []) {
    const [x, y, w, h] = box
    const dx = Math.max(x - p.x, p.x - (x + w), 0),
      dy = Math.max(y - p.y, p.y - (y + h), 0)
    if (dx > reach || dy > reach || dx + dy >= best) continue
    best = dx + dy
    hit = b
  }
  return hit
}

// A press that throws something away (RESET DATA, a tapped GIVE UP) asks first. left counts down from
// ASK: the second press counts from half a second on, so a double tap is one press, and until it runs out.
export const ASK = 2.5
export const asked = (left) => left > 0 && left <= ASK - 0.5

// The value of a menu row, printed from x in a row at y..y+h.
// bar: n squares each w wide. A tap on square k asks for k; on the first one when only that is lit,
// or just left of it, for 0. arrows: the left edges of ◀ and ▶, each aw wide.
// Returns { n }, { d: -1 | 1 } or null (the row itself: its name, or the price after the arrows).
export function valueTap(p, v) {
  if (!p || !v || p.y < v.y || p.y >= v.y + v.h) return null
  if (v.bar) {
    const k = Math.floor((p.x - v.x) / v.bar.w) + 1
    if (p.x < v.x - 8 || k > v.bar.n + 1) return null
    return { n: k < 1 || (k === 1 && v.bar.at === 1) ? 0 : Math.min(k, v.bar.n) }
  }
  if (v.arrows) {
    const [l, r] = v.arrows
    if (p.x >= l - 10 && p.x < l + v.aw + 6) return { d: -1 }
    if (p.x >= r - 6 && p.x < r + v.aw + 5) return { d: 1 }
  }
  return null
}

// The initials: three letters from x0, pitch px apart, boxes at y..y+h, ▲ above and ▼ under each.
// An arrow turns its own letter; the upper or lower half of the letter in hand does the same; any
// other letter is only picked up. Returns { i, d } or null.
export function letterTap(p, { x0, pitch, y, h, pos, reach = 18 }) {
  const i = p ? Math.floor((p.x - x0) / pitch) : -1
  if (i < 0 || i > 2 || p.y < y - reach || p.y >= y + h + reach) return null
  if (p.y < y) return { i, d: 1 }
  if (p.y >= y + h) return { i, d: -1 }
  return { i, d: i !== pos ? 0 : p.y < y + h / 2 ? 1 : -1 }
}
