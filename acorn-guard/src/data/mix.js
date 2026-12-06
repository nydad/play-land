// Derived randomness (3.1.5 awakening, the way surgeLane hashes its seed): a pure function of (seed, index, salt) in [0, 1) that
// never touches c.rng, so adding it to a path leaves every other draw of the run where it was.
// 3.4.0: moved here from sim/world.js (which re-exports it) so the endless forest's layout (data/endless-forest.js) can hash with it
// while staying a leaf of the data layer: road-cues.js reads that file, and data/waves.js reads road-cues.js while constants.js is still
// being built, so a data file that reached constants.js through sim/world.js would close an import cycle.
export function mix(seed, index, salt = 0) {
  let n = ((seed >>> 0) ^ Math.imul((index >>> 0) + 1, 0x9e3779b1) ^ Math.imul((salt >>> 0) + 1, 0x85ebca6b)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
