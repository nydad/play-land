// The flight game is a standalone web build. Check every material, course,
// sound and wearable independently from its build-time imports.
export const wingAssets = [
  'wing-wide.webp', 'wing-tall.webp', 'peak.webp', 'night.webp', 'newyork.webp', 'himalaya.webp', 'sydney.webp',
  'wing-canyon.webp', 'wing-fjord.webp', 'wing-maple.webp',
  ...['forest', 'granite', 'lichen', 'town'].map(name => 'wing-terrain-' + name + '.webp'),
  ...['flight', 'kit', 'quarter'].flatMap(group => Array.from({length: 6}, (_, i) => 'wing-pilot-' + group + '-' + i + '.webp')),
  'wing-slipstream.mp3', 'wing-redshift.mp3', 'wing-polarlight.mp3', 'hit.mp3', 'wind.mp3', 'boost.mp3',
  'racing.woff2', 'numbers.woff2', 'anton.woff2', 'kr.otf', 'icon.svg',
].map(name => 'assets/' + name);
