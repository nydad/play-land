import { PAL } from '../../art/palette.js';
import { icon } from '../icons.js';

// Keep the 40-unit sticker die used by the tower cards. The reel editions add
// larger colour cues to the shared drawings so they also read on a moving strip.
const ink = '#3a291f';
const path = (d, fill, stroke = ink, width = 2) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const die = body => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const detail = (id, extra) => icon(id).replace('</svg>', extra + '</svg>');
const gleam = d => path(d, 'none', PAL.white, 1.8);

const sling = detail('sling',
  path('m16 26 8-2v4l-8 2z', PAL.scarf, ink, 1.3) +
  path('M16 14q1-5 5-4l2 3q0 5-4 5z', PAL.wood, ink, 1.4) + gleam('m18 13 2-1'));
const cannon = detail('cannon',
  path('m12 19-1-5 5 2 2-7 3 3 2-5 3 4-1 5-9 9z', PAL.ruby, ink, 1.5) +
  '<ellipse cx="29.3" cy="13" rx="6" ry="7.3" transform="rotate(-32 29.3 13)" fill="#e6ae73" stroke="#3a291f" stroke-width="2"/>' +
  '<ellipse cx="30" cy="12.7" rx="3.4" ry="4.7" transform="rotate(-32 30 12.7)" fill="#382e34"/>' + gleam('m25 11 2-3'));
const fountain = detail('fountain', path('M12 7q-4 3-3 5 4 1 3-5z', PAL.sky, ink, 1.1) + gleam('m17 27 6 0'));
const hive = detail('hive', gleam('m19 15 4-2'));
const shroom = detail('shroom', gleam('m9 16 3-4') + path('m28 16 2 1', 'none', PAL.white, 2.5));
const mirror = die(
  path('m5 14-3-3 5 0m8-7 1-3 2 3m15 3 4-1-2 4', PAL.gold) +
  path('m14 35 4-14 7 1-4 14z', PAL.wood) +
  '<ellipse cx="22" cy="16" rx="12" ry="13" transform="rotate(27 22 16)" fill="#f4bd49" stroke="#3a291f" stroke-width="2.4"/>' +
  '<ellipse cx="22" cy="16" rx="8" ry="9" transform="rotate(27 22 16)" fill="#85d5ea" stroke="#7a5236" stroke-width="1.4"/>' +
  gleam('m18 17 7-7') + path('M9 34q9-3 18 0l-1 3H10z', PAL.heartwood));
const lantern = die(
  path('M17 9V6q1-8 7-3l2 6', 'none', PAL.barkDark, 2.8) +
  path('m11 14 1 16 7 4h6l5-5 1-16z', '#f8e1a0') +
  path('m12 15 1 14m15-14-1 14', 'none', PAL.teal, 3) +
  path('M6 15q6-3 8-9l11-1q3 7 10 9-8 6-29 1z', PAL.teal) +
  path('m10 30 20-1 2 5q-11 6-22 1z', PAL.teal) +
  path('M20 29q-6-3-2-8l3-4 1 4 2-2q4 6-4 10z', PAL.honey, PAL.brass, 1.1) + gleam('m15 10 6-2'));
const tree = detail('tree',
  path('m16 32 1-6-6-5 2-2 8 5 5-3 2 2-6 5 1 4', PAL.wood, ink, 1.4) +
  path('m29 22-1 3', 'none', ink, 1.6) +
  path('M24 26h9q0 5-5 6-4-2-4-6z', PAL.woodLight, ink, 1.3) +
  path('M23 26q1-7 8-4l3 3q-4 3-11 1z', PAL.bark, ink, 1.3));
const wild = die(
  path('M20 36Q2 39 1 24-1 12 11 10q9 0 6 8-2 5-6 2 2 7 10 4z', PAL.fur) +
  path('M3 26Q0 15 9 13q5-1 6 3-9-2-7 7z', PAL.cream, 'none') +
  path('M16 26q5-8 13-2l4 11-5 2-4-2-5 2-4-2z', PAL.fur) +
  `<g transform="translate(8 -1) scale(.79)">${icon('hero')}</g>`);
const seed = die(
  path('M19 26q1-13 8-19', 'none', PAL.pine, 2.8) +
  path('M21 17Q18 5 35 4q1 12-14 13z', PAL.leafLight) +
  path('M19 19Q5 21 4 9q13-2 15 10z', PAL.leaf) +
  path('M6 23q7-2 12 2l3-4 3 4 9-5q2 13-12 17Q9 37 6 23z', PAL.heartwood) +
  path('m18 25 4 4-2 5', 'none', PAL.bark, 1.6) + gleam('m10 26 3 4'));
const feather = die(
  path('M7 30Q6 10 22 4q9-4 13 0l-1 10-8 5 6-1q-2 8-11 11l-8 1z', '#abb4bd') +
  path('M10 28q3-13 13-20', 'none', '#e6e8da', 3) +
  path('M5 36 27 11m-14 14-1-6m6 0 6-1', 'none', PAL.midnight, 2.3) +
  path('m24 31 7-6 6 6-7 6z', PAL.barkDark, ink, 1.3) + path('m28 32 5-4', 'none', PAL.cream, 1.6));

const symbol = (name, color, svg) => Object.freeze({ name, color, svg });
export const SYMBOLS = Object.freeze({
  sling: symbol('솔방울 새총', PAL.scarf, sling),
  cannon: symbol('밤송이 대포', PAL.ruby, cannon),
  fountain: symbol('옹달샘 분수', PAL.sky, fountain),
  hive: symbol('꿀벌집', PAL.honey, hive),
  shroom: symbol('번개 버섯', PAL.lilac, shroom),
  mirror: symbol('햇살 거울', PAL.gold, mirror),
  lantern: symbol('반딧불 등', PAL.teal, lantern),
  tree: symbol('도토리 나무', PAL.leaf, tree),
  wild: symbol('다람쥐', PAL.fur, wild),
  seed: symbol('씨앗', PAL.leafLight, seed),
  feather: symbol('깃털', PAL.iron, feather),
});
