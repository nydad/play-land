import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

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
// Use the actual candidate, including releases preserved from live Pages.
// Check each versioned filename against its contents independently of the
// game's build code, so a stale cache key cannot ship by mistake.
export function wingAssets(site) {
  const dir = path.join(site, 'wing-dive', 'assets');
  const entries = readdirSync(dir);
  // A narrow release of a different game may retain an older live build.
  // Check every line preview once the three challenge routes are available.
  const index = readFileSync(path.join(site, 'wing-dive', 'index.html'), 'utf8');
  const previews = index.includes('id="line-start"')
    ? ['line-knife.webp', 'line-towers.webp', 'line-mesa.webp']
    : [];
  const versioned = entries.some(f => /^relief-0-[a-f0-9]{12}\.bin$/.test(f));
  const asset = name => {
    if (!versioned || !/^(?:relief-\d\.bin|kr\.otf|wing-site-\d\.webp|line-(?:knife|towers|mesa)\.webp)$/.test(name)) return 'assets/' + name;
    const ext = path.extname(name);
    const stem = name.slice(0, -ext.length);
    const matching = entries.filter(f => f.startsWith(stem + '-') && f.endsWith(ext));
    if (matching.length !== 1) throw Error('Expected one versioned ' + name);
    const hash = createHash('sha256').update(readFileSync(path.join(dir, matching[0]))).digest('hex').slice(0, 12);
    if (matching[0] !== stem + '-' + hash + ext) throw Error('Incorrect asset hash for ' + name);
    return 'assets/' + matching[0];
  };
  return ['LICENSES.txt', ...files.map(asset), ...previews.map(asset)];
}
