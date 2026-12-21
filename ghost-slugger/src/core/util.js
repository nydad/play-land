export const W = 480
export const H = 270
// Only the fight is projected. HUD, text, touch targets and menus stay at native size.
// The atlas records a separate source density for each sprite frame.
export const ZOOM = 1.2
export const VW = W / ZOOM
export const VH = H / ZOOM
// A body's hurtbox half-width and height: drawn bigger (a bounty at 1.3x, a fed boss), hit bigger
export const bodyW = (e) => (e.def ? e.def.w : 9) * (e.scale || 1)
export const bodyH = (e) => (e.def ? e.def.h : 60) * (e.scale || 1)
export const clamp = (n, a, b) => (n < a ? a : n > b ? b : n)
export const lerp = (a, b, t) => a + (b - a) * t
export const sign = (n) => (n < 0 ? -1 : 1)
export const approach = (v, target, step) =>
  v < target ? Math.min(target, v + step) : Math.max(target, v - step)
export const pad = (n, len = 7) => String(Math.max(0, Math.floor(n))).padStart(len, '0')
export const fmtTime = (s) => {
  const m = Math.floor(s / 60),
    r = Math.floor(s % 60)
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0')
}
export const commas = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

// Small fast seeded RNG (mulberry32 family). Same seed, same run.
export class Rng {
  constructor(seed = (Math.random() * 2 ** 32) >>> 0) {
    this.s = seed >>> 0
  }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  range(a, b) {
    return a + (b - a) * this.next()
  }
  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1))
  }
  pick(list) {
    return list[Math.floor(this.next() * list.length)]
  }
  chance(p) {
    return this.next() < p
  }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  weighted(entries) {
    // entries: [[item, weight], ...]
    let total = 0
    for (const e of entries) total += e[1]
    let r = this.next() * total
    for (const e of entries) if ((r -= e[1]) < 0) return e[0]
    return entries[entries.length - 1][0]
  }
}
// The daily board changes at midnight in Seoul on every client.
export function daySeed(now = Date.now()) {
  const seoul = new Date(Number(now) + 9 * 3600000)
  return seoul.getUTCFullYear() * 10000 + (seoul.getUTCMonth() + 1) * 100 + seoul.getUTCDate()
}
// a daily seed as a date: 20261222 -> '2026.12.22', or '12.22' without the year
export const dayDate = (seed, year = true) => {
  const s = String(seed)
  return (year ? s.slice(0, 4) + '.' : '') + s.slice(4, 6) + '.' + s.slice(6, 8)
}
