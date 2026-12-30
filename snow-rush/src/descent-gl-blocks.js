// Stable survey for both renderers. Every house keeps straight city axes,
// even where the playable lane bends across the contours of the hill.
export function blocks(v) {
  let seed = 84115 + v.theme * 1191;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const t = v.theme,
    shore = t === 2 || t === 6,
    urban = t === 1 || t === 4 || t === 5,
    alpine = t === 7;
  const houses = [];
  for (const side of [-1, 1]) {
    const amount = shore && side > 0 ? 1 : urban || t === 3 ? 3 : 2;
    for (let a = -66 + roll() * 13; a <= v.length + 198;) {
      const b = a + 9.2 + roll() * 9.2;
      // Check the entire uphill face and both returns. Guard against a
      // bend at the midpoint leaving an impassable hidden corner.
      let edge = -Infinity;
      for (let k = 0; k <= 6; k++) {
        const s = a + ((b - a) * k) / 6;
        edge = Math.max(edge, v.center(s) * side + v.width(s));
      }
      let inner = edge + 2.15 + roll() * 1.8;
      for (let row = 0; row < amount; row++) {
        const w = (row ? 8.8 : 6.9) + roll() * (urban ? 8 : 5.4);
        const x = (inner + w / 2) * side,
          z = -(a + b) / 2;
        const gap = Math.abs(a - v.length) < 23 || Math.abs(a) < 14 ? 0 : alpine ? 0.22 : 0.08;
        const quay = shore && side > 0;
        const open = quay ? roll() < 0.68 || inner + w > edge + 19 : roll() < gap;
        inner += w + 3.7 + roll() * 4.1;
        if (open) continue;
        const x0 = x - w / 2,
          x1 = x + w / 2;
        const c0 = v.ground(x0, -a),
          c1 = v.ground(x1, -a),
          c2 = v.ground(x0, -b),
          c3 = v.ground(x1, -b);
        const base = Math.min(c0, c1, c2, c3) - 1.05;
        const rise =
          t === 5
            ? 5 + roll() * (row ? 24 : 14)
            : urban
              ? 4.5 + roll() * (row ? 10 : 6.5)
              : alpine
                ? 2.7 + roll() * 4.4
                : 2.65 + roll() * (quay ? 3.1 : 6.5);
        const eave = Math.max(c0, c1, c2, c3) + rise;
        const h = roll() < (t === 5 ? 0.88 : alpine ? 0.51 : 0.145) ? 0 : 0.92 + roll() * (t === 0 ? 1.91 : 1.38);
        const axis = roll() < 0.62 ? 'z' : 'x';
        houses.push({
          id: houses.length,
          side,
          row,
          a,
          b,
          x,
          z,
          w,
          d: b - a,
          base,
          eave,
          h,
          axis,
          style: Math.floor(roll() * 65535),
        });
      }
      a = b + 1.6 + roll() * (urban ? 3.4 : 6.8) + (roll() < 0.1 ? 5 : 0);
    }
  }
  return houses;
}
