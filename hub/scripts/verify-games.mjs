// Compare the Pages candidate with the commit that the deploy script checked out.
// A partial deployment separately verifies the full contents of all kept folders.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
const [target, rev] = process.argv.slice(2);
const read = name => readFileSync(path.join(target, name), 'utf8');
const latest = execFileSync('git', ['-C', target, 'show', rev + ':sw.js'], {encoding:'utf8'});
const games = sw => [...sw.split('\n')[0].matchAll(/ · ([a-z][a-z0-9-]*) [0-9]+\.[^ ]*(?= )/g)].map(m => m[1]);
const worker = read('sw.js');
const names = games(worker);
const hub = read('index.html');
const cached = new Set(JSON.parse(worker.match(/^const PRECACHE = (.*);$/m)[1]));
for (const name of new Set([...games(latest), 'yuga', 'snow-rush'])) {
  const url = './' + name + '/';
  if (!names.includes(name) || !hub.includes('href="' + url + '"') || !cached.has(url) ||
      !existsSync(path.join(target, name, 'index.html'))) {
    throw Error('deploy-pages: ' + name + ' would disappear. Check the hub card, folder and service worker.');
  }
}
for (const file of ['card.webp', 'assets/riders.webp', 'assets/peak.webp', 'assets/rush.mp3']) {
  if (!cached.has('./snow-rush/' + file) || !existsSync(path.join(target, 'snow-rush', file))) {
    throw Error('deploy-pages: missing 스노우 러시 file ' + file);
  }
}
if (!cached.has('./yuga/scenes.html') || !existsSync(path.join(target, 'yuga', 'scenes.html'))) {
  throw Error('deploy-pages: missing 육아 1회차 chapter selector.');
}
console.log('  ok  public game folders, links and offline entries are present');
