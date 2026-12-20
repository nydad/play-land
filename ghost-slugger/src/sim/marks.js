// Ground projections used by both the floor art and the damage test.
// Test a player's feet against the same length and depth as the warning.
// The existing 9 px half-body is included here, once, rather than in the renderer.
export function meleeBounds(e, reach, depth, back = 6) {
  return { x: e.x - e.dir * (back + 9), y: e.y, dir: e.dir, len: reach + back + 18, depth }
}
export function inMelee(b, p) {
  const dx = (p.x - b.x) * b.dir
  return dx >= 0 && dx <= b.len && Math.abs(p.y - b.y) <= b.depth
}
export const SHOT_DEPTH = 9
export const markDepth = (h) => h.r * 0.42
export const inMark = (h, p) => ((p.x - h.x) / h.r) ** 2 + ((p.y - h.y) / markDepth(h)) ** 2 < 1
export const tracking = (h) => !h.fired && h.t < h.warn * 0.5
export const pillarLive = (h) => h.fired && !h.hit && h.t < h.warn + 0.22

// The gold arc and the frontal damage reduction must return on the same frame.
export const guardUp = (e, time) =>
  !!e.def.shield &&
  !(e.guardBroken && time < e.guardT) &&
  e.st !== 'air' &&
  e.st !== 'down' &&
  e.st !== 'hurt' &&
  e.st !== 'grabbed' &&
  e.st !== 'stagger'
