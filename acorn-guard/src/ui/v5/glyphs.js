// 5.0.0 the v5 screens' own signs: one 24-unit grid, cut like brass fittings (solid shapes, one lighter plane), no outlines and no faces. Everything takes
// the text colour, so a sign goes dark, brass or red with its place. Animals keep their old drawings (ui/icons.js), in a dark medal (v5.css .v-face).
import { icon } from '../icons.js';
import { faceArt } from './faces.js';
import { FORMS } from './recipes.js';

const p = (d, o = 1) => `<path d="${d}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const line = (d, w = 1.8, o = 1) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const dot = (x, y, r, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const ring = (x, y, r, w = 1.8, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const G = {
  acorn: p('M5 10.2h14c-.2 5.6-3.4 9.3-7 11.3-3.6-2-6.8-5.7-7-11.3z', .72) + p('M3.8 9.3C4 5.9 7 4 10.9 3.9l.5-2.2 1.9.3-.2 2c3.9.3 6.9 2.2 7.1 5.3z'),
  barn: p('M2.5 10 12 3l9.5 7-1.3 1.7L12 5.9l-8.2 5.8z') + p('M5 12.2 12 7.3l7 4.9V21h-4.5v-5.5h-5V21H5z', .72),
  pause: p('M6.5 5h3.8v14H6.5zM13.7 5h3.8v14h-3.8z'),
  play: p('M7 4.5 19 12 7 19.5z'),
  swap: line('M4 9h14l-4-4M20 15H6l4 4', 2.2),
  map: p('M2.5 5.5 9 3v15.5L2.5 21z', .7) + p('M9 3l6 2.5V21l-6-2.5z') + p('M15 5.5 21.5 3v15.5L15 21z', .7),
  close: line('M6 6l12 12M18 6 6 18', 2.2),
  back: line('M14.5 5 8 12l6.5 7', 2.3),
  lock: p('M5 11h14v9.5H5z', .8) + line('M8 11V7.8a4 4 0 0 1 8 0V11', 2.1),
  link: line('M9.5 14.5l5-5', 2.2) + line('M11.2 7.2 13.5 5a3.9 3.9 0 0 1 5.5 5.5l-2.3 2.3M12.8 16.8 10.5 19A3.9 3.9 0 0 1 5 13.5l2.3-2.3', 2.2),
  linkOff: line('M11.2 7.2 13.5 5a3.9 3.9 0 0 1 5.5 5.5l-2.3 2.3M12.8 16.8 10.5 19A3.9 3.9 0 0 1 5 13.5l2.3-2.3', 2.2, .6) + line('M4 4l16 16', 1.8),
  up: p('M12 4 20 13h-4.7v7H8.7v-7H4z'),
  down: p('M12 20 4 11h4.7V4h6.6v7H20z'),
  reso: p('M12 1.8 14 10l8.2 2-8.2 2-2 8.2L10 14l-8.2-2L10 10z') + dot(19, 5, 1.5, .7) + dot(5, 19, 1.5, .7),
  medal: p('M7 2h4l2 5H9z', .55) + p('M17 2h-4l-2 5h4z', .8) + dot(12, 15, 6.8) + `<path d="M12 10.8l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#1b1512"/>`,
  sack: p('M8.5 6.5h7C20 10 21 14.5 19.8 19c-.4 1.5-1.5 2.5-3 2.5H7.2c-1.5 0-2.6-1-3-2.5C3 14.5 4 10 8.5 6.5z', .85) + p('M8 5.2 6.8 2.5 12 3.7l5.2-1.2L16 5.2z'),
  honey: p('M5.5 10h13l-1 9.5c-.2 1.2-1 2-2.3 2H8.8c-1.3 0-2.1-.8-2.3-2z', .72) + p('M4 7h16v2.4H4z') + line('M12 7V2.5', 2) + p('M9 12h2.3v4a1.15 1.15 0 0 1-2.3 0zM12.5 12H15v5.7a1.25 1.25 0 0 1-2.5 0z'),
  log: p('M3.5 14h13.8v6H3.5a3 3 0 0 1 0-6z', .72) + ring(18.3, 17, 3, 1.9) + p('M12.5 1.5c.4 3 3.9 4.2 3.9 7.6a4.4 4.4 0 0 1-8.8.2c0-2.2 1.4-3 1.7-4.8 1 .5 1.6 1.2 1.9 2.2.9-1.5 1.2-3.2 1.3-5.2z'),
  sound: p('M3.5 9H8l5-4.5v15L8 15H3.5z') + line('M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12', 1.9, .8),
  mute: p('M3.5 9H8l5-4.5v15L8 15H3.5z', .6) + line('M16 9.5l5 5M21 9.5l-5 5', 2),
  gear: `<path fill-rule="evenodd" d="M10.3 2h3.4l.5 2.7 1.7.7 2.3-1.5 2.4 2.4-1.5 2.3.7 1.7 2.7.5v3.4l-2.7.5-.7 1.7 1.5 2.3-2.4 2.4-2.3-1.5-1.7.7-.5 2.7h-3.4l-.5-2.7-1.7-.7-2.3 1.5-2.4-2.4 1.5-2.3-.7-1.7-2.7-.5v-3.4l2.7-.5.7-1.7-1.5-2.3 2.4-2.4 2.3 1.5 1.7-.7zM12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4z"/>`,
  skull: p('M12 2.5c5 0 8.5 3.4 8.5 8 0 2.7-1.2 4.7-3 6V20h-3v-2h-1.5v2h-2v-2H9.5v2h-3v-3.5c-1.8-1.3-3-3.3-3-6 0-4.6 3.5-8 8.5-8z', .9) + `<path d="M6.8 11.5l4 .8-1 2.7H7.3zM17.2 11.5l-4 .8 1 2.7h2.5z" fill="#1b1512"/>`,
  scale: line('M12 3v17M7 20.5h10M4 7h16', 1.9) + p('M1.5 14 5 7l3.5 7a3.5 3 0 0 1-7 0zM15.5 14 19 7l3.5 7a3.5 3 0 0 1-7 0z', .8),
  boost: p('M12 3l3 5.5 6 1-4.3 4.3.9 6.2L12 17.2 6.4 20l.9-6.2L3 9.5l6-1z'),
  swarm: dot(6, 8, 2.4) + dot(13, 6, 2.4, .8) + dot(18.5, 10.5, 2.4) + dot(9, 14, 2.4, .8) + dot(15.5, 16, 2.4) + dot(6.5, 19, 2.2, .7),
  fast: p('M10 5h11l-3.5 4.5H12zM6 10.5h11L13.5 15H8zM2.5 16h10L9 20.5H4z', .9),
  armored: p('M12 2.5 20 5.5c.3 7-2.3 12.5-8 16-5.7-3.5-8.3-9-8-16z', .7) + p('M12 2.5 20 5.5c.3 7-2.3 12.5-8 16z'),
  flying: p('M12 9.5C9 5 5.5 3.8 1.5 5c2 1.3 3 3 3.3 5.2 1.7-.2 2.9.3 3.7 1.8.7 1.4 1.9 2.5 3.5 7.5 1.6-5 2.8-6.1 3.5-7.5.8-1.5 2-2 3.7-1.8.3-2.2 1.3-3.9 3.3-5.2-4-1.2-7.5 0-10.5 4.5z'),
  hidden: p('M2.5 19c2-5.5 5.5-8 9.5-8s7.5 2.5 9.5 8z', .8) + line('M8.5 8 7 4.5M12 7V3M15.5 8 17 4.5', 1.9),
  crown: p('M4 17 2.5 7.5l5 3.4L12 4.5l4.5 6.4 5-3.4L20 17z') + p('M4.5 18.5h15v2.5h-15z', .75),
  aim: ring(12, 12, 6.2, 2.4) + dot(12, 12, 2.2) + line('M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5', 2.4),
  moon: p('M15.5 2.8a9.6 9.6 0 1 0 5.7 13.2A7.8 7.8 0 0 1 15.5 2.8z'),
  book: p('M2.5 5c3.5-1.3 6.5-.8 9 1v14.5c-2.5-1.7-5.5-2-9-1z', .8) + p('M21.5 5c-3.5-1.3-6.5-.8-9 1v14.5c2.5-1.7 5.5-2 9-1z'),
  rock: p('M2 19.5 5 10l6-4.5 7 1.5 4 7.5-1.5 5z', .7) + p('M5 10l6-4.5 1.5 6L8 16z') + p('M12.5 11.5 18 7l4 7.5-5 1.5z', .85),
  pile: ring(7.5, 17, 3.6, 2.2) + ring(16.5, 17, 3.6, 2.2) + ring(12, 9, 3.6, 2.2) + dot(7.5, 17, 1.1) + dot(16.5, 17, 1.1) + dot(12, 9, 1.1),
  pines: p('M12 1.5 17.5 9H15l4 5.5h-3L20 20h-6.8v2.5h-2.4V20H4l4-5.5H5L9 9H6.5z'),
  mound: p('M1.5 19.5C4 12 8 8.5 12 8.5s8 3.5 10.5 11z', .75) + p('M8 19.5c.5-3.5 2-5.5 4-5.5s3.5 2 4 5.5z', .35) + line('M9 6.5 8 3M12 5.5V2M15 6.5 16 3', 1.8),
  fence: p('M3 8l2-3 2 3v13H3zM10 8l2-3 2 3v13h-4zM17 8l2-3 2 3v13h-4z', .85) + p('M1.5 10.5h21V13h-21zM1.5 16h21v2.5h-21z'),
  water: p('M12 2c3.6 4.8 6 8 6 11.5a6 6 0 0 1-12 0C6 10 8.4 6.8 12 2z'),
  sun: dot(12, 12, 4.6) + line('M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1', 2.1),
  stone: p('M3 18 6.5 9l7-2.5L20.5 11l1 7z', .75) + p('M6.5 9l7-2.5-1.5 6-5 2z'),
  // 덧대기: the footing, the flag, the lantern. The boomerang is the leader's own hand.
  footing: p('M5 9h14l1.5 5h-17z') + p('M2 15.5h20l1 5.5H1z', .72) + p('M8 3.500h8V7.500H8z', .85),
  banner: p('M4 1.500h2.600V22.500H4z', .72) + p('M8 3h13.500l-4 5 4 5H8z'),
  lantern: line('M12 1v3', 2) + p('M8 4h8l1.500 3h-11z') + p('M7 8.500h10v9H7z', .55) + p('M12 9.500c2 2.300 2.800 3.600 2.800 5a2.800 2.800 0 0 1-5.600 0c0-1.400.800-2.700 2.800-5z') + p('M6 19h12v3H6z'),
  boomerang: line('M3.800 7.500 15.500 5.200Q18.900 5 18.800 8.500L16.500 20.200', 5.400) + line('M7 9 14.600 7.500Q16.500 7.300 16.400 9.200L15 16.800', 1.200, .35),
  flame: p('M12.500 1c.6 4.500 6.500 6.500 6.500 13a7 7 0 0 1-14 .3C5 10.500 7.600 9 8 5.500c1.700.8 2.700 2 3.100 3.800C12.300 7 12.700 4 12.500 1z') + `<path d="M12.300 12c.3 2 2.700 2.800 2.700 5.200a3 3 0 0 1-6 0c0-1.900 1.300-2.400 1.600-3.900.700.3 1.100.8 1.300 1.500.4-.8.5-1.800.4-2.800z" fill="#2a120a" opacity=".55"/>`,
  // 5.2.0 더 버티기: a banner that still stands on its wall.
  hold: p('M2.5 14.5h4v2.300h3v-2.300h5v2.300h3v-2.300h4V22h-19z', .75) + p('M10.800 1.500h2.400v12h-2.400z') + p('M13.800 2.500H21l-2.700 3 2.700 3h-7.200z'),
  check: line('M5 12.500l4.500 4.500L19 7', 3),
  boss: p('M3 18.5 2 7l5.5 4L12 4l4.5 7L22 7l-1 11.5z') + p('M3.5 19.5h17V22h-17z', .7),
  sling: p('M10.4 21.5h3.2v-7l4.7-5.3 1.2-6.2-2.9-.6-1 5.2L12 11 8.4 7.6l-1-5.2-2.9.6 1.2 6.2 4.7 5.3z') + line('M6 4.2q6 6 12 0', 1.3, .7) + dot(12, 7, 1.9),
  cannon: p('M4.2 6.5 7 3.5l12.5 7.3-3.3 6.7L4.7 11.8z') + ring(9.5, 17.5, 3.7, 2.2) + p('M2 20.8h20V22H2z', .6) + dot(9.5, 17.5, 1.2),
  trap: p('M2.5 14.5C3 8 7 4.5 12 4.5s9 3.5 9.5 10l-2.7 0-1.6-3-2 3-1.7-3.5-1.5 3.5-1.5-3.5L8.8 14.5l-2-3-1.6 3z') + p('M2.5 16.5h19c-.8 3-4.3 5-9.5 5s-8.7-2-9.5-5z', .65),
  fountain: p('M3 14h18c-.4 4.5-4 7.5-9 7.5S3.4 18.5 3 14z', .75) + p('M12 1.5c2.3 3 3.5 4.9 3.5 6.9a3.5 3.5 0 0 1-7 0c0-2 1.2-3.9 3.5-6.9z') + line('M6 11.5c0-2 .5-3.5 1.5-4.5M18 11.5c0-2-.5-3.5-1.5-4.5', 1.7, .8),
  hive: p('M8.5 3h7l1.5 3H7zM5.5 7h13l1.2 4H4.3zM4.3 12h15.4l-1.2 4h-13z') + p('M7 17h10l-1.8 4H8.8z', .7) + `<circle cx="12" cy="14" r="1.9" fill="#1b1512"/>`,
  shroom: p('M12 2.5c5.8 0 9.7 4 9.7 8.3 0 1.2-.8 1.7-2 1.7H4.3c-1.2 0-2-.5-2-1.7C2.3 6.5 6.2 2.5 12 2.5z') + p('M13.5 12.5h-4L8 18h3l-1.5 5 7-7.5h-3.5z', .8),
  mirror: ring(12, 9.5, 6.2, 2.2) + dot(12, 9.5, 3, .75) + p('M10.7 16.5h2.6V20h3v2H7.7v-2h3z') + line('M2 9.5h1.5M20.5 9.5H22M4.8 2.8l1 1M19.2 2.8l-1 1', 1.7, .8),
  dandelion: line('M12 12v10M12 18c-2 0-3.5-.8-4.5-2.5', 1.9, .75) + Array.from({ length: 9 }, (_, i) => { const a = i * Math.PI * 2 / 9 - Math.PI / 2, x = 12 + Math.cos(a) * 7, y = 9 + Math.sin(a) * 7; return line(`M12 9 ${x.toFixed(1)} ${y.toFixed(1)}`, 1.1, .75) + dot(x.toFixed(1), y.toFixed(1), 1.5); }).join('') + dot(12, 9, 2),
  scarecrow: p('M7 8.5 8.5 3h7L17 8.5h2V10H5V8.5z') + dot(12, 11.8, 2.7, .8) + p('M2.5 14h19v2.3h-6.3l1.3 4.2H13V23h-2v-2.5H7.5l1.3-4.2H2.5z', .85),
};
const svg = body => `<svg class="v-g" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const drawn = Object.create(null);
for (const id in G) drawn[id] = svg(G[id]);
export const glyph = id => drawn[id] ?? drawn.acorn;
export const hasGlyph = id => id in drawn;
// The bare shapes of a sign, for a drawing made of several (secret-art.js).
export const glyphBody = id => G[id] ?? '';

// The picture of a form. src/ui/form-icons.js (the art builder's) hands its drawer in through setFormArt; until then a form wears its family's sign.
let formArt = null;
export function setFormArt(draw) { formArt = typeof draw === 'function' ? draw : null; }
export function towerArt(family, form = null) {
  return formArt?.(form ?? family) || formArt?.(family) || glyph(FORMS[form]?.family ?? family);
}
// (faces.js: the models' own portraits.)
export const animalArt = id => faceArt(id) ?? icon(id);
