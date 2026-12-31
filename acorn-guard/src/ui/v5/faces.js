// 5.0.0 the raiders' portraits (faces.webp): drawn from the field's own models by tools/v5-face-sheet.js, six across, in this order. An animal that is not
// on the sheet keeps its old drawing (ui/icons.js).
export const FACE_ORDER = Object.freeze(['mouse', 'ant', 'weasel', 'raccoon', 'hedgehog', 'crow', 'snail', 'soldierAnt', 'bat', 'beetle', 'mole', 'ladybug', 'boar', 'crowking', 'moleking', 'hedgeking', 'antking', 'bear']);
const ACROSS = 6, ROWS = Math.ceil(FACE_ORDER.length / ACROSS);
export function faceArt(id) {
  const i = FACE_ORDER.indexOf(id); if (i < 0) return null;
  return `<i class="v-mug" style="background-position:${20 * (i % ACROSS)}% ${100 * Math.floor(i / ACROSS) / (ROWS - 1)}%"></i>`;
}
// 5.1.0 the leader's own face, one for each look of a run (hero.webp, tools/v5-hero-sheet.js): five across, by s.hero.stage.
export const HERO_LOOKS = 5;
export const heroArt = (stage = 0) => `<i class="v-hero-mug" style="background-position:${100 * Math.max(0, Math.min(HERO_LOOKS - 1, stage)) / (HERO_LOOKS - 1)}% 0"></i>`;
