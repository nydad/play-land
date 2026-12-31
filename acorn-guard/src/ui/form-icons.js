// 5.0.0 one heraldic glyph for each family, branch and finale (docs/V5.md §2): brass on a dark field, cut to read at 28 px.
//   formIcon(id, { bare, size }) -> an SVG string. id: a family (sling...), or a form (longbow, lance...). An unknown id gives an empty field, never
//   another tower's mark. bare leaves the field out, for a dark button that is already the field.
// The field tells the stage before the glyph is read: a roundel for the first, a plain tile for a branch, a cut-cornered tile with a double rim for
// a finale. Only a finale carries its family's colour, once.
import { EVOLVED_FAMILIES, EVOLVED_FORMS } from '../art/evolved-table.js';

const BRASS = '#e3bd76', DEEP = '#a47a42', FIELD = '#1c2130', RIM = '#8a6737';
const LIT = { sling: '#7cc4ff', cannon: '#ff7f3f', trap: '#6be39a', fountain: '#86e0f2', hive: '#ffb640', shroom: '#c394ff', mirror: '#ffe07a', dandelion: '#fff1cf', scarecrow: '#ffc97a' };
const f = (d, c = BRASS) => `<path d="${d}" fill="${c}"/>`;
const s = (d, w = 3, c = BRASS) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const c = (x, y, r, k = BRASS) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`;
const n = v => +v.toFixed(1);
const ray = (count, fn, turn = 0) => Array.from({ length: count }, (_, i) => { const a = turn + i * Math.PI * 2 / count; return fn(Math.sin(a), -Math.cos(a), i); }).join('');
const poly = pts => 'M' + pts.map(([x, y]) => n(x) + ' ' + n(y)).join('L') + 'z';
const star = (x, y, count, R, r, turn = 0) => poly(Array.from({ length: count * 2 }, (_, i) => { const a = turn + i * Math.PI / count, k = i % 2 ? r : R; return [x + k * Math.sin(a), y - k * Math.cos(a)]; }));
const hex = (x, y, r) => poly(Array.from({ length: 6 }, (_, i) => [x + r * Math.sin(i * Math.PI / 3), y - r * Math.cos(i * Math.PI / 3)]));
const gear = (x, y, r) => f(star(x, y, 8, r, r * .7)) + c(x, y, r * .3, FIELD);
const axe = 'M14.4 31V7h3.2v24zM16 0l2.4 7h-4.8zM17.6 8.5C22 6 25.5 7 27.5 5c1.5 5 .5 10-2 13-2-2.500-5-3-7.900-3zM14.400 9.500 8.500 11.800l5.900 2.800z';

// Glyphs are drawn on 32 x 32. k: the finale's one light.
const GLYPH = {
  sling: () => s('M16 29V18L8.500 5M16 18 23.500 5', 4.400) + s('M8.500 6Q16 15 23.500 6', 1.700, DEEP) + c(16, 10.700, 3),
  longbow: () => s('M9 3Q28 16 9 29', 3.600) + s('M9 3V29', 1.300, DEEP) + s('M3 16h22', 2.300) + f('M23 11l8.500 5-8.500 5z'),
  lance: k => s('M9 12.500 19.500 23M13.500 8 24 18.500', 2.600, DEEP) + s('M2.500 29.500 23 9', 3.400) + f('M31 1l-3.500 13L18 4.500z', k),
  repeater: () => s('M2.500 16Q16 2 29.500 16', 3.200) + s('M9 29V15M16 29V12M23 29V15', 2.300) + f('M9 8l3.400 7.500H5.600zM16 4l3.600 8.500h-7.200zM23 8l3.400 7.500h-6.800z') + s('M2.500 16h27', 1.200, DEEP),
  gale: k => ray(7, (x, y, i) => { const a = -1.35 + i * .45, X = Math.sin(a), Y = -Math.cos(a), R = i % 2 ? 19 : 23, q = (r, w) => [16 + X * r - Y * w, 27 + Y * r + X * w]; return s(poly([[16 + X * 5, 27 + Y * 5], q(R - 6, 0)]), 1.900) + f(poly([q(R - 7, 3), q(R + 1.500, 0), q(R - 7, -3)])); }) + c(16, 27, 4.200, k),
  cannon: () => f('M3.500 15 22 4.500l1.800-1.500 6.200 10.500-2.300.7L9.500 25z') + c(11.500, 23.500, 6.800, FIELD) + c(11.500, 23.500, 5.400) + c(11.500, 23.500, 2.200, FIELD),
  mortar: () => c(16, 5, 3.600) + f('M6 11h20v4h-1.500L22 24a4 4 0 0 1-4 3h-4a4 4 0 0 1-4-3L7.500 15H6z') + s('M9 19.500h14', 1.800, FIELD) + s('M4 29.500h24', 3, DEEP),
  siege: k => `<g transform="rotate(24 16 20)">` + f('M16-1c1 4 6.500 6 4.500 11h-9C9.500 6 14.500 4 16-1z', k) + f('M7 11.500h18v4.500h-1.500l1.500 13H7l1.500-13H7z') + s('M8 20h16M8 25h16', 1.700, FIELD) + '</g>' + s('M3 30.300h26', 2.800, DEEP) + c(8, 25.500, 3.400, DEEP),
  scatter: () => f('M2 12.500 13 13.500 21 5v22l-8-8.500-11 1z') + s('M7 11v10', 2, FIELD) + c(26, 7.500, 2.300) + c(28, 16, 2.300) + c(26, 24.500, 2.300),
  shrapnel: k => f(star(16, 16, 8, 11.500, 5.500)) + c(16, 16, 3, k) + ray(4, (x, y) => f(poly([[16 + x * 16, 16 + y * 16], [16 + x * 11 - y * 3, 16 + y * 11 + x * 3], [16 + x * 11 + y * 3, 16 + y * 11 - x * 3]])), Math.PI / 4),
  trap: () => f('M3 31C1 15 7 1 20 1.500c5 .2 7.500 3 7 7.500l-3-.2c0-2.600-1.500-3.800-4.500-3.600C11.500 5.700 8.500 16 9 31z') + s('M25.500 8v7', 1.800, DEEP) + s('M22.500 15a6.500 6.500 0 1 0 .1 0', 3) + f('M20 12.500h5.500v4H20z', DEEP),
  flip: () => f('M16 16l7.500 14.500h-15z', DEEP) + s('M4 23 28 9.500', 3.800) + f('M1.500 19 8 15.500l3.500 6.800L5 26z') + c(26.500, 4, 3.600),
  upend: k => f('M3 11h26a13 12 0 0 1-26 0z') + s('M8 11 5.500 3M13 11l-1-8M19 11l1-8M24 11l2.500-8', 2.500) + s('M10 15.500l3 5.500M22 15.500 19 21M16 14v8', 1.600, FIELD) + s('M4 23q10 10 21 3', 2.800, k) + f('M30.500 21 29.500 30.500l-7.500-5.500z', k),
  carpet: () => gear(8, 24.500, 7) + gear(16, 16, 7) + gear(24, 7.500, 7),
  mineline: k => s('M3 13.500a13 11.500 0 0 1 26 0M3 18.500a13 11.500 0 0 0 26 0', 3.200) + f('M5.500 7 9 14.500 11.500 5zM12.500 4l3.500 9 3.500-9zM20.500 5 23 14.500 26.500 7zM5.500 25 9 17.500 11.500 27zM12.500 28l3.500-9 3.500 9zM20.500 27l2.500-9.500 3.500 7.500z') + c(16, 16, 1.900, k),
  fountain: () => f('M16 1.500q8 9 8 14.500a8 8 0 0 1-16 0q0-5.500 8-14.500z') + s('M12 16q0 4 4 4.500', 1.800, FIELD) + s('M3 28q3.300-3.500 6.500 0t6.500 0 6.500 0 6.500 0', 2.500, DEEP),
  frost: () => ray(6, (x, y) => s(`M16 16 ${n(16 + x * 14)} ${n(16 + y * 14)}M${n(16 + x * 8 - y * 4.500 + x * 3)} ${n(16 + y * 8 + x * 4.500 + y * 3)} ${n(16 + x * 7)} ${n(16 + y * 7)} ${n(16 + x * 8 + y * 4.500 + x * 3)} ${n(16 + y * 8 - x * 4.500 + y * 3)}`, 2.300)) + c(16, 16, 2.600),
  glacier: k => f('M7 10l4 6v13H4V17zM25 7l4 9v13h-7V14z', DEEP) + f('M16 0l6 10-2 19h-8L10 10z') + f('M16 7l2.300 5-1.500 13h-1.600l-1.500-13z', k),
  torrent: () => s('M16 4.500a9 9 0 1 0 .1 0', 2.600) + ray(8, (x, y) => s(`M${n(16 + x * 4)} ${n(13.500 + y * 4)} ${n(16 + x * 12.500)} ${n(13.500 + y * 12.500)}`, 2.700)) + c(16, 13.500, 2.500, FIELD) + s('M2 29.500q3.500-4 7 0t7 0 7 0 7 0', 2.600, DEEP),
  surge: k => f('M2 29C1.500 12 11 2.500 20.500 3.500c8 .8 11 8 8 13.500-1-4-4.500-5.800-7.500-4.500-5 2.200-3 11 9 11.500v5z') + s('M7 26c0-9 4-15 10-16.500', 1.900, FIELD) + c(26, 9.500, 0, k) + s('M12 29.300c0-6 1.500-9 4-11', 2, k),
  hive: () => f('M16 2.500c3 0 4.500 1.500 5 3.500h-10c.5-2 2-3.500 5-3.500zM9.500 7.500h13q2 2 2.200 4H7.300q.2-2 2.200-4zM6.500 13h19l.8 4.500H5.700zM5.500 19h21v4.500h-21zM6.500 25h19l-1 4h-17z') + c(16, 22.500, 3.400, FIELD),
  queen: () => f(hex(16, 20, 11)) + f(hex(16, 20, 5.500), FIELD) + f('M8.500 8 7 0l5 3.500L16-1l4 4.500L25 0l-1.500 8L16 5z'),
  legion: k => ray(6, (x, y) => f(hex(16 + x * 9.700, 16 + y * 9.700, 4.900)), Math.PI / 6) + f(hex(16, 16, 4.900), k),
  hornet: () => f('M15 10Q3 0 1 7t12 8zM17 10Q29 0 31 7t-12 8z', DEEP) + f('M16 5c6 0 7.500 5 6.500 11S18 27 16 31.500C14 27 10.500 22 9.500 16S10 5 16 5z') + s('M9 12.500h14M9.500 17.500h13M11.500 22.500h9', 1.900, FIELD),
  venom: k => s('M7 30C1 16 8 4.500 17.500 5 24 5.400 26 10.500 23.500 14.500', 5) + s('M3.800 21l5.500-2M5.500 12.500l5 2.500M13 4l1.500 5.500', 1.600, FIELD) + f('M28.500 12.500 24 25.500l-6-10z') + f('M24 26q2.800 3 0 5-2.800-2 0-5z', k) + c(24, 28.800, 1.700, k),
  shroom: () => f('M2 17Q3 3 16 3t14 14q-4 2-14 2T2 17z') + f('M11.500 20h9l1.500 10H10z', DEEP) + f('M17.500 6 11 13h4l-1.500 4.500 7-7h-4z', FIELD),
  storm: () => f('M8 17a6 6 0 0 1-.5-12Q11-.5 17 1.500q4 0 5.500 4a5.800 5.800 0 0 1 1.500 11.500z') + f('M12 18.500 6.500 26h4L8 32l8-9h-4l3-4.500zM22 18.500 16.500 26h4L18 32l8-9h-4l3-4.500z'),
  skybolt: k => f('M3 4.500C8 .5 24 .5 29 4.500 24 8 8 8 3 4.500z', DEEP) + f('M20 3 7.500 18H14l-4 13.500L26 13h-7.500L23 3z') + f('M18 7l-5.500 8.500H17L15 22l6-7h-5.500L19 7z', k),
  coil: () => c(16, 5.500, 4.700) + s('M8.500 13.500q7.500 4 15 0M8 18.500q8 4 16 0M7.500 23.500q8.500 4 17 0', 3) + s('M16 10v18', 2, DEEP) + s('M5.500 29.800h21', 2.800),
  overload: k => c(16, 16, 5.200, k) + ray(4, (x, y) => s(`M${n(16 + x * 14 - y * 5)} ${n(16 + y * 14 + x * 5)}Q${n(16 + x * 14.500)} ${n(16 + y * 14.500)} ${n(16 + x * 8.500)} ${n(16 + y * 8.500)}M${n(16 + x * 14 + y * 5)} ${n(16 + y * 14 - x * 5)}Q${n(16 + x * 14.500)} ${n(16 + y * 14.500)} ${n(16 + x * 8.500)} ${n(16 + y * 8.500)}`, 2.700), Math.PI / 4),
  mirror: () => c(16, 12.500, 11.500) + c(16, 12.500, 8, FIELD) + s('M11.500 13.500l6-6M14.500 16.500l6-6', 1.900) + f('M14 23h4l1.500 5.500H23V31H9v-2.500h3.500z', DEEP),
  lens: () => s('M12.500 3a9.500 9.500 0 1 0 .1 0', 3.700) + s('M19.500 19.500 29 29', 4.800) + f(star(12.500, 12.500, 4, 6, 1.800)),
  sunlance: k => f(star(16, 11.500, 12, 11, 6.500)) + c(16, 11.500, 4.500, k) + f('M13.500 18h5L16 32.500z') + s('M11.500 22h9', 2, DEEP),
  prism: () => f('M15 4 26.500 26h-23z') + f('M15 11l6 11.500H9z', FIELD) + s('M-1 19 9 15.500', 2, DEEP) + s('M21 14l10-5M22.500 17.500 32 16.500M24.500 21.500l8 3', 2, DEEP),
  spectrum: k => ray(7, (x, y, i) => { const a = -1.45 + i * .483, X = Math.sin(a), Y = -Math.cos(a), q = (r, w) => [16 + X * r - Y * w, 26 + Y * r + X * w]; return f(poly([q(8, 0), q(17, 3), q(24, 0), q(17, -3)]), i % 2 ? DEEP : BRASS); }) + f('M16 19l4.500 6.500L16 32l-4.500-6.500z', k),
  dandelion: () => ray(9, (x, y) => s(`M16 12 ${n(16 + x * 8)} ${n(12 + y * 8)}`, 1.500, DEEP) + c(n(16 + x * 9.500), n(12 + y * 9.500), 2.200)) + c(16, 12, 3) + s('M16 15q-1.500 8 0 16', 2.500) + f('M16 29Q7 29 5 22q9 0 11 7z', DEEP),
  skyburst: () => ray(8, (x, y) => f(poly([[16 + x * 4 - y * 1, 10.500 + y * 4 + x], [16 + x * 10.500 - y * 2, 10.500 + y * 10.500 + x * 2], [16 + x * 10.500 + y * 2, 10.500 + y * 10.500 - x * 2], [16 + x * 4 + y, 10.500 + y * 4 - x]]))) + f('M11.500 22.500h9L19.500 31h-7z', DEEP) + f('M10.500 21.500h11V24h-11z'),
  petalfall: k => f('M5.500 27Q-2 17 1 12q8 1 12 13zM26.500 27Q34 17 31 12q-8 1-12 13z', DEEP) + f('M10 27Q3 13 8 5q8 6 8 20zM22 27q7-14 2-22-8 6-8 20z') + f('M16 28Q9 14 16 1q7 13 0 27z', FIELD) + f('M16 27.500q-5-12.500 0-23.500 5 11 0 23.500z', k) + s('M7 30h18', 2.300, DEEP),
  net: () => s('M12.500 2.500a10 10 0 1 0 .1 0', 3.200) + s('M7 5v15M12.500 3v19M18 5v15M4 8.500h17M3 13h19M4.500 17.500h16', 1.200, DEEP) + s('M19.500 20 29 30', 4),
  dragnet: k => ray(8, (x, y) => s(`M16 16 ${n(16 + x * 15)} ${n(16 + y * 15)}`, 1.900)) + ray(8, (x, y) => { const q = Math.PI / 4, X = x * Math.cos(q) - y * Math.sin(q), Y = x * Math.sin(q) + y * Math.cos(q), g = r => `M${n(16 + x * r)} ${n(16 + y * r)}Q${n(16 + (x + X) * r * .42)} ${n(16 + (y + Y) * r * .42)} ${n(16 + X * r)} ${n(16 + Y * r)}`; return s(g(13.500), 2.200) + s(g(8), 1.600, DEEP); }) + c(16, 16, 3.200, k),
  scarecrow: () => s('M16 14v17', 3) + s('M2.500 17.500h27', 3) + f('M9 19l-1.500 7h3zM23 19l-1.500 7h3zM5 19l-1.500 5h3zM27 19l-1.500 5h3z', DEEP) + f('M2.500 11.500Q9 9.500 10.500 8L14 .5h4L21.500 8q1.500 1.500 8 3.500-13.500 5-27 0z'),
  sentinel: () => `<g transform="translate(8.500 0)">${f(axe)}</g>` + c(12, 18.500, 10.400, FIELD) + c(12, 18.500, 9) + c(12, 18.500, 5.800, DEEP) + c(12, 18.500, 2.600),
  twin: k => [-1, 1].map(q => `<g transform="translate(16 18) scale(${q} 1) rotate(36) scale(.86) translate(-16 -16)">${f(axe)}</g>`).join('') + f('M16 14l4 6-4 6-4-6z', FIELD) + f('M16 16.500l2.300 3.500-2.300 3.500-2.300-3.500z', k),
  chime: () => f('M1.500 2.500Q16 7.500 30.500 2.500V7Q16 12 1.500 7z') + s('M7 9v11M13 10.500v17M19 10.500v13M25 9v8', 3.300) + s('M4.500 13h23', 1.300, DEEP),
  belfry: k => s('M3.500 1Q9 3 16 5.500 23 3 28.500 1', 3, DEEP) + f('M14 4h4v3.500c5.500 1 7.500 5 7.500 10.500 0 3 1.500 4.500 3 6.500h-25c1.500-2 3-3.500 3-6.500C6.500 12.500 8.500 8.500 14 7.500z') + s('M7 19.500h18', 1.700, FIELD) + c(16, 28, 3.300, k),
};
const field = level => level === 1 ? `<circle cx="20" cy="20" r="18.600" fill="${FIELD}" stroke="${RIM}" stroke-width="1.600"/>`
  : level === 2 ? `<rect x="1.500" y="1.500" width="37" height="37" rx="5" fill="${FIELD}" stroke="${RIM}" stroke-width="1.600"/>`
    : `<path d="M8 1.200h24L38.800 8v24L32 38.800H8L1.200 32V8z" fill="${FIELD}" stroke="${BRASS}" stroke-width="1.800"/><path d="M9.300 4.200h21.400l5.100 5.100v21.400l-5.100 5.100H9.300l-5.100-5.100V9.300z" fill="none" stroke="${RIM}" stroke-width=".9"/>`;
const WIDE = new Set(['gale', 'spectrum', 'sentinel']);
const built = new Map();
export const FORM_ICON_IDS = Object.freeze([...EVOLVED_FAMILIES, ...Object.keys(EVOLVED_FORMS)]);
export function formIcon(id, { bare = false, size = 0 } = {}) {
  const key = id + '/' + bare + '/' + size;
  let svg = built.get(key);
  if (svg) return svg;
  const row = EVOLVED_FORMS[id], known = Object.hasOwn(GLYPH, id), level = row?.level ?? 1, glyph = known ? GLYPH[id](LIT[row?.family ?? id]) : '';
  const k = (WIDE.has(id) ? .84 : 1) * (bare ? 1.16 : level === 1 ? .82 : level === 2 ? .97 : .88), body = `<g transform="translate(${n(20 - 16 * k)} ${n(20 - 16 * k)}) scale(${k})">${glyph}</g>`;
  svg = `<svg class="ag-form-icon" viewBox="0 0 40 40"${size ? ` width="${size}" height="${size}"` : ''} aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="butt">${bare ? '' : field(level)}${body}</svg>`.replace(/(\.\d*?[1-9])0+(?=\D)|\.0+(?=\D)/g, '$1');
  built.set(key, svg);
  return svg;
}
