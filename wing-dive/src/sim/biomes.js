// The position of the key light is shared by the terrain baker and the pilots.
const data = [
  // Sky, haze, upper sky, light direction before normalization, diffuse rock, highlights, treeline, snow line (m ASL).
  ['peak', 0xb7d8f2, 0x164e8c, [-0.86, 0.75, -0.31], 0xb8afa6, 0xfff1da, 2150, 2630],
  ['wing-canyon', 0xecad83, 0x41396b, [-0.83, 0.36, -0.52], 0xce6e4b, 0xffca89, 1300, 4900],
  ['wing-fjord', 0xb5dae6, 0x2263a0, [0.74, 0.63, -0.58], 0x898992, 0xfff2d4, 1000, 1390],
  ['newyork', 0xf6bbae, 0x7757a7, [0.63, 0.34, -0.69], 0xaf9285, 0xffbc85, 1830, 2690],
  ['himalaya', 0xb7dbf3, 0x10579e, [-0.86, 0.79, 0.18], 0xb4a499, 0xfff0db, 2150, 2090],
  ['sydney', 0xc5e4ea, 0x2275b4, [-0.73, 0.86, -0.24], 0xcd976d, 0xffefcd, 1310, 2600],
  ['wing-maple', 0xeab99f, 0x314a79, [0.78, 0.42, -0.31], 0x928573, 0xffc185, 2030, 2590],
  ['night', 0x345b8e, 0x091c42, [0.49, 0.54, -0.84], 0x7c9ac1, 0x7abaff, 1040, 1390],
];
export const BIOMES = data.map(([sky, haze, zenith, key, stone, sunlight, trees, snow], id) => ({
  id,
  sky: sky + '.webp',
  preview: 'wing-site-' + id + '.webp',
  haze,
  zenith,
  sun: key.map((v) => v / Math.hypot(...key)),
  stone,
  sunlight,
  trees,
  snow,
}));
export const MUSIC = ['wing-slipstream.mp3', 'wing-redshift.mp3', 'wing-polarlight.mp3'];
export const MATERIALS = [
  'strata.webp',
  'debris.webp',
  'pasture.webp',
  'wing-terrain-granite.webp',
  'wing-terrain-forest.webp',
  'wing-terrain-town.webp',
];
export const reliefFile = (index) => 'relief-' + index + '.bin';
const revisions = typeof __WING_REVISIONS__ === 'undefined' ? {} : __WING_REVISIONS__;
export const source = (file) => globalThis.packed?.[file] || 'assets/' + (revisions[file] || file);
