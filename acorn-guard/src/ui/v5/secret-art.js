// 5.1.0 the pictures of the eighteen 비법 (docs/V5-GROWTH.md §1.3): two or three of the signs the player already knows (glyphs.js) laid over one another on a
// 48-unit field, with the one stroke that says what happens between them. Each belongs to a kind, and the kind is its light (v5.css .v-emblem).
import { glyphBody } from './glyphs.js';

const put = (id, x, y, size, color, turn = 0) => `<g transform="translate(${x} ${y}) scale(${size / 24})${turn ? ` rotate(${turn} 12 12)` : ''}" fill="${color}" color="${color}">${glyphBody(id)}</g>`;
const fill = (d, color, o = 1) => `<path d="${d}" fill="${color}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const line = (d, color, w = 2.4, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${more}/>`;
const dot = (x, y, r, color, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const n = v => +v.toFixed(1);
const burst = (x, y, out, inn, count, color, o = 1, turn = 0) => fill('M' + Array.from({ length: count * 2 }, (_, i) => { const a = turn + i * Math.PI / count, r = i % 2 ? inn : out; return n(x + r * Math.sin(a)) + ' ' + n(y - r * Math.cos(a)); }).join('L') + 'z', color, o);
const paw = (x, y, k, color, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" fill="${color}"><path d="M0-1c3.300 0 5.400 2.700 5.400 5.200C5.400 7 2.700 7.600 0 7.600S-5.400 7-5.400 4.200C-5.400 1.700-3.300-1 0-1z"/><ellipse cx="-5" cy="-3.500" rx="1.700" ry="2.400"/><ellipse cx="-1.800" cy="-5.800" rx="1.700" ry="2.500"/><ellipse cx="1.800" cy="-5.800" rx="1.700" ry="2.500"/><ellipse cx="5" cy="-3.500" rx="1.700" ry="2.400"/></g>`;

const CREAM = '#fff1cf', GOLD = '#ffcf6e', AMBER = '#ffb43c', DEEP = '#b86a1c', FIRE = '#ff7a3c', RED = '#ffb394', ICE = '#c9f0ff', BLUE = '#6fc3ea', VIOLET = '#d3b3ff', GREEN = '#b7df7c', SOOT = '#1c120c';
// kind: brass honey fire frost storm leaf sky
const ART = {
  relay: ['brass', () => put('sling', 1, 17, 27, GOLD) + put('sling', 24, 3, 22, CREAM) + line('M17 15C20 7 24 6 27 8M24 38c8 0 12-4 13-10', CREAM, 2.600, 'stroke-dasharray="4 3.200"') + fill('M33 29.500 37.200 22l4 7.800z', CREAM)],
  lone: ['brass', () => line('M24 5a19 19 0 1 0 .1 0', GOLD, 1.800, 'stroke-dasharray="5 4" opacity=".75"') + put('sling', 12, 11, 25, CREAM) + dot(24, 5, 2.600, GOLD) + dot(6, 31, 2.600, GOLD, .5) + dot(42, 31, 2.600, GOLD, .5)],
  throw: ['brass', () => put('sling', 3, 21, 25, DEEP) + put('boomerang', 14, 3, 31, CREAM) + line('M10 14C11 8 14 5 18 4M30 40c6 0 10-2 13-5', GOLD, 2.400)],
  sticky: ['honey', () => fill('M5 34c0-5 8-8 19-8s20 3 20 8-9 8.500-20 8.500S5 39 5 34z', DEEP, .75) + paw(15, 33, 1.050, GOLD, -14) + paw(32, 16, 1.300, CREAM, 14) + dot(39, 36, 2.200, AMBER) + dot(22, 40, 1.600, AMBER)],
  twopots: ['honey', () => put('honey', 2, 5, 24, AMBER, -12) + put('honey', 19, 14, 28, CREAM, 8)],
  boil: ['honey', () => put('honey', 11, 3, 27, CREAM) + put('flame', 6, 28, 15, FIRE) + put('flame', 17, 26, 18, AMBER) + put('flame', 30, 28, 15, FIRE) + dot(9, 13, 2.400, GOLD) + dot(40, 10, 3, GOLD) + dot(42, 19, 1.700, GOLD)],
  backroll: ['fire', () => put('log', 6, 14, 29, CREAM) + line('M41 34c4-10-1-22-13-25', GOLD, 3) + fill('M31.500 3 22 8.500l9 6z', GOLD) + line('M7 43h32', DEEP, 2.200)],
  fuel: ['fire', () => put('pile', 4, 18, 28, GOLD) + put('flame', 19, 3, 25, FIRE) + put('up', 34, 29, 12, CREAM)],
  popsack: ['brass', () => burst(24, 24, 22, 12.500, 11, FIRE, .95) + burst(24, 24, 17, 11, 11, GOLD, 1, .28) + put('sack', 12, 11, 24, '#5a2d14')],
  momentum: ['brass', () => fill('M24 3 43 20H33.500L24 11.500 14.500 20H5z', CREAM) + fill('M24 16 43 33H33.500L24 24.500 14.500 33H5z', GOLD) + fill('M24 29 43 46H33.500L24 37.500 14.500 46H5z', AMBER, .7)],
  steam: ['fire', () => dot(15, 14, 7, CREAM, .92) + dot(25, 10, 8.500, CREAM) + dot(35, 15, 6.500, CREAM, .92) + dot(25, 17, 7, CREAM) + put('water', 3, 24, 21, BLUE) + put('flame', 24, 23, 22, FIRE)],
  shatter: ['frost', () => fill('M24 2 31 17 25 25 18 18z', CREAM) + fill('M45 17 34 29 27 26 33 18z', BLUE) + fill('M40 43 26 37 27 28.500 35 30z', ICE) + fill('M13 45 12 31 21 27 23 36z', BLUE) + fill('M3 19 16 18.500 21.500 25 11 28z', ICE) + dot(9, 8, 2.300, ICE) + dot(41, 7, 1.800, ICE) + dot(4, 37, 1.700, ICE)],
  spores: ['leaf', () => dot(14, 30, 9.500, '#6f9a3c') + dot(33, 31, 10.500, '#6f9a3c') + dot(24, 35, 9, '#6f9a3c') + put('skull', 11, 7, 26, CREAM) + dot(7, 17, 2.500, GREEN) + dot(41, 14, 3, GREEN) + dot(38, 22, 1.700, GREEN)],
  static: ['storm', () => line('M10 11C4 19 4 29 10 37M38 11c6 8 6 18 0 26M15.500 16c-3 5-3 11 0 16M32.500 16c3 5 3 11 0 16', VIOLET, 2.600) + fill('M27 3 13 26h8.500L19 45 35 20h-9z', CREAM)],
  markshare: ['brass', () => put('aim', 1, 1, 21, GOLD) + put('aim', 26, 5, 18, GOLD) + put('aim', 13, 20, 27, CREAM)],
  afterglow: ['fire', () => fill('M3 37c0-5 9-7.500 21-7.500S45 32 45 37s-9 7.500-21 7.500S3 42 3 37z', SOOT, .7) + put('flame', 5, 19, 18, FIRE) + put('flame', 25, 19, 18, FIRE) + put('flame', 13, 14, 23, AMBER) + line('M44 2 29 13', CREAM, 3.200)],
  birdfall: ['sky', () => burst(24, 40, 15, 6.500, 9, FIRE, .9) + put('flying', 8, 6, 31, CREAM, 158) + line('M8 4v10M40 3v11M3 13v6', BLUE, 2.400)],
  trapjam: ['honey', () => put('trap', 8, 2, 31, CREAM) + fill('M5 32c6-3 32-3 38 0 1 3-1 4-3 4l-1 6c-.500 3-4 3-4.500 0L34 38h-6l-1 5.500c-.500 2.500-3.500 2.500-4 0L22 38h-6l-.600 3c-.500 2.500-3.500 2.500-4 0L10.500 36C7 36 4 35 5 32z', AMBER)],
  acorns: ['brass', () => put('acorn', 15, 2, 21, DEEP) + put('acorn', 3, 16, 25, GOLD) + put('acorn', 22, 18, 25, CREAM)],
  barn: ['leaf', () => put('barn', 6, 8, 34, CREAM) + dot(38, 11, 8, '#6f9a3c') + line('M38 6.500v9M33.500 11h9', CREAM, 2.600)],
  log: ['fire', () => put('log', 7, 6, 35, CREAM)],
};
const drawn = new Map();
export const kindOf = id => ART[id]?.[0] ?? 'brass';
export const hasSecretArt = id => id in ART;
export function secretArt(id) {
  if (!drawn.has(id)) drawn.set(id, `<svg class="v-g" viewBox="0 0 48 48" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${(ART[id] ?? ART.acorns)[1]()}</svg>`);
  return drawn.get(id);
}
