// Surveyed once, in the same X east / Y ASL / Z south metres as the DEM.
// y is the crown of the open vault. Pier spacing and extrados are shared
// by the artwork, physical hulls and the optional approach instrument.
function span(id, style, x, north, y, depth, top, half, radius, pier, rise, count = 3) {
  return { id, style, x, z: -north, y, depth, top, half, radius, pier, rise, count, angle: 0 };
}
const SITES = [
  [span(0, 'stone', 9, 984, 2172, 7, 3.9, 142, 36, 9, 30)],
  [span(0, 'rock', -15, 960, 1715, 20, 11, 154, 34, 19, 40)],
  [span(0, 'steel', 18, 560, 1036, 12, 7, 148, 39, 7, 30)],
  [span(0, 'steel', -12, 1200, 1564, 14.5, 6, 155, 23, 6, 24, 5)],
  [span(0, 'rock', 19, 1080, 2619, 20, 10.2, 162, 35, 21, 32)],
  [span(0, 'rock', -10, 760, 844, 18, 10, 171, 39, 19, 45)],
  [
    span(0, 'stone', 0, 600, 2053, 8.8, 5.4, 138, 31, 11, 24),
    span(1, 'steel', 19, 1080, 1876, 11, 6, 142, 22, 7, 21, 5),
  ],
  [span(0, 'rock', -24, 1240, 1755, 16, 9, 165, 36, 17, 37)],
];
export function spansFor(world) {
  return SITES[world.theme] || [];
}
export function crest(b, u) {
  return (
    b.y +
    b.top +
    (b.style === 'rock'
      ? 1.75 * Math.sin(u * 0.093 + 0.8) + 1.31 * Math.sin(u * 0.157 - 1.1) + 2.95 * Math.sin(u * 0.042 - 0.35)
      : 0)
  );
}
export const RAIL_WIDTH = 0.38;
export const RAIL_HEIGHT = 0.85;
export const ARCH_STEPS = 32;

// The jutting lips in a natural opening are part of the swept hull. Keep
// the exact spring points and the centre crown of the main opening fixed.
// u is relative to the centre of the entire span. y is above sea level.
export function barrel(b, j, k) {
  const a = Math.PI * (k / ARCH_STEPS - 0.5);
  const s = Math.sin(a),
    c = Math.cos(a);
  let u = j * (b.radius * 2 + b.pier) + b.radius * s;
  let y = b.y - b.rise * (1 - c);
  if (b.style === 'rock' && k > 0 && k < ARCH_STEPS) {
    const phase = b.z * 0.039 + j * 2.41;
    const bank = j ? 1 : 0.56;
    const bend = Math.sin(phase + a * 3) + 0.47 * Math.sin(phase * 3 - a * 8);
    u += c * c * bank * (j ? 4.25 : 4.6 * s) * bend;
    const fold = Math.sin(phase * 2 + k * 0.76) + 0.47 * Math.cos(k * 1.9 - phase);
    const drop = j ? 3.4 + Math.sin(phase) * 3.75 : 0;
    y += c * (bank * (j ? 1 : s) * 2.7 * fold - drop);
  }
  return { u, y };
}
