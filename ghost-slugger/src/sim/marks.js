// Ground projections used by both the floor art and the damage test.
export const markDepth = (h) => h.r * 0.42
export const inMark = (h, p) => ((p.x - h.x) / h.r) ** 2 + ((p.y - h.y) / markDepth(h)) ** 2 < 1
export const tracking = (h) => !h.fired && h.t < h.warn * 0.5
export const pillarLive = (h) => h.fired && !h.hit && h.t < h.warn + 0.22
