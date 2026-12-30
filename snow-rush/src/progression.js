// Each bit is a permanent star. Keep the same slots when updating goals
// so every earned outfit and trail stays available across course revisions.
import { TRAILS } from './trails.js';
import { centiseconds, COURSE } from './course.js';
const timeGoals = [37, 48, 56, 40, 44, 50, 42, 46, 54, 40, 48, 61];
export const MAX_STARS = COURSE.length * 5;
export const KITS = [
  { name: '레드 볼트', scarf: 0xf11122, board: 0xffdc08, trim: 0x00d7f5, need: 0 },
  { name: '민트 웨이브', scarf: 0x00fac6, board: 0x74ff86, trim: 0xfa46f4, need: 1 },
  { name: '네온 플레어', scarf: 0xff16af, board: 0xe45eff, trim: 0x27ffff, need: 6 },
  { name: '골드 윙', scarf: 0xffbe0a, board: 0xff8930, trim: 0xffeb71, need: 12 },
];
export function goals(id) {
  const city = COURSE[id].city,
    level = id % 3,
    target = 3 + level * 2,
    links = 1 + level,
    sparks = 50 + level * 15;
  return [
    { label: '완주', pass: (r) => r.done },
    { label: '1위', pass: (r) => r.finishPlace === 1 },
    city
      ? { label: '지붕 착지 ' + target + '회', pass: (r) => r.stats.roofs >= target }
      : { label: '트릭 ' + target + '회', pass: (r) => r.stats.tricks >= target },
    { label: timeGoals[id] + '초 이내', pass: (r) => centiseconds(r.me.finish) <= timeGoals[id] * 100 },
    city
      ? { label: '지붕 환승 ' + links + '회', pass: (r) => r.stats.transfers >= links }
      : { label: '번개 ' + sparks + '개', pass: (r) => r.stats.sparks >= sparks },
  ];
}
export const totalStars = (badges) =>
  badges.reduce((sum, mask) => sum + (mask & 31).toString(2).split('1').length - 1, 0);
export function award(race, previous) {
  const badges = previous.slice(),
    id = race.id;
  const thisRun = goals(id).reduce((mask, g, i) => (g.pass(race) ? mask | (1 << i) : mask), 0);
  const gained = thisRun & ~badges[id];
  badges[id] |= thisRun;
  const was = totalStars(previous),
    count = totalStars(badges);
  const outfits = KITS.filter((o) => o.need > was && o.need <= count);
  const trail = TRAILS.find((o) => o.need > was && o.need <= count);
  return { badges, thisRun, gained, count, outfits, trail };
}
export function canEquip(index, stars, album, runs) {
  return (
    Number.isInteger(index) &&
    !!KITS[index] &&
    (KITS[index].need <= stars || album?.keeps?.[index - 1]?.cranes === 7 || runs?.routes?.[index - 1]?.cranes === 7)
  );
}
export function wardrobe(saved) {
  // Save slots use stable course IDs. Three-slot saves gain empty city slots.
  const stars = COURSE.map(({ id: k }) =>
    Number.isInteger(saved?.stars?.[k]) && saved.stars[k] >= 0 && saved.stars[k] < 32 ? saved.stars[k] : 0,
  );
  const kit = canEquip(saved?.kit, totalStars(stars), saved?.album, saved?.runs) ? saved.kit : 0;
  return { kit, stars };
}
export const hex = (value) => '#' + value.toString(16).padStart(6, '0');
