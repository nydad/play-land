// Guard the candidate after staging, before either dry-run approval or publication.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { wingAssets } from './wing-assets.mjs';

const [target, rev, selected] = process.argv.slice(2);
const expected = ['tuna-land', 'wing-dive', 'acorn-guard'];
const read = name => readFileSync(path.join(target, name), 'utf8');
const worker = read('sw.js');
const names = [...worker.split('\n')[0].matchAll(/ · ([a-z][a-z0-9-]*) [0-9]+\.[^ ]*(?= )/g)].map(m => m[1]);
const hub = read('index.html');
const cards = [...hub.matchAll(/<li class="game ([\w-]+)">/g)].map(m => m[1]);
const cached = new Set(JSON.parse(worker.match(/^const PRECACHE = (.*);$/m)[1]));
if (names.join() !== expected.join() || cards.join() !== expected.join()) {
  throw Error('deploy-pages: expected only ' + expected.join(', ') + ' in the hub and service worker, in that order');
}
for (const url of cached) {
  const file = url.slice(2);
  if (!url.startsWith('./') || (file.includes('/') && !expected.includes(file.split('/')[0]))) {
    throw Error('deploy-pages: unexpected offline file ' + url);
  }
}
for (const name of expected) {
  const url = './' + name + '/';
  if (!hub.includes('href="' + url + '"') || !cached.has(url) || !existsSync(path.join(target, name, 'index.html'))) {
    throw Error('deploy-pages: check the hub card, folder and offline files for ' + name);
  }
}
for (const file of ['card.webp', ...wingAssets(target)]) {
  if (!cached.has('./wing-dive/' + file) || !existsSync(path.join(target, 'wing-dive', file))) {
    throw Error('deploy-pages: missing 윙다이브 file ' + file);
  }
}

// No deletion, re-upload or accidental new game directory outside the release.
const changed = execFileSync('git', ['-C', target, 'diff', '--cached', '--name-only', '--no-renames', '-z', rev],
  {encoding: 'utf8'}).split('\0').filter(Boolean);
const allowed = selected ? [selected] : [...expected, 'apk'];
const common = ['index.html', 'hub.css', 'hub.js', 'manifest.webmanifest', 'sw.js', '.nojekyll'];
const retire = selected === 'wing-dive';
if (retire && existsSync(path.join(target, 'snow-rush'))) throw Error('deploy-pages: retired game is still present');
for (const file of changed) {
  if (retire && file.startsWith('snow-rush/')) continue;
  const permitted = file.includes('/') ? allowed.includes(file.split('/')[0]) : !selected || common.includes(file);
  if (!permitted) throw Error('deploy-pages: unexpected change outside this release: ' + file);
}
console.log('  ok  only three games in the hub and offline cache, changes within release scope');
