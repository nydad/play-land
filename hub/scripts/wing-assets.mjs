// Check the published site independently of the simulator's build imports.
// The fallback renderer needs both the BASE and free-flight poses of each suit.
const files = [
  'exit-wide.webp', 'exit-tall.webp', 'peak.webp', 'wing-canyon.webp', 'wing-fjord.webp', 'newyork.webp',
  'himalaya.webp', 'sydney.webp', 'wing-maple.webp', 'night.webp',
  ...Array.from({ length: 8 }, (_, i) => 'relief-' + i + '.bin'),
  ...Array.from({ length: 8 }, (_, i) => 'wing-site-' + i + '.webp'),
  'strata.webp', 'debris.webp', 'pasture.webp',
  ...['forest', 'granite', 'town'].map(name => 'wing-terrain-' + name + '.webp'),
  ...['base', 'flight', 'kit'].flatMap(group => Array.from({ length: 6 }, (_, i) => 'wing-pilot-' + group + '-' + i + '.webp')),
  'wing-slipstream.mp3', 'wing-redshift.mp3', 'wing-polarlight.mp3',
  'numbers.woff2', 'anton.woff2', 'kr.otf', 'icon.svg',
];
export const wingAssets = ['LICENSES.txt', ...files.map(name => 'assets/' + name)];
