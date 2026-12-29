// Builds the play land site (GitHub Pages) into ../site-dist, or with --app the Android app's web files into
// app-dist/ (capacitor.config.json's webDir; npm run apk runs it).
// Usage (from hub/): npm run site   |   npm run app
//   Needs npm ci in ../tuna-land, ../snow-rush and ../acorn-guard.
//   PLAY_LAND_APK_DIR=<folder>  takes the APK files from there instead of hub/apk/ (neither is committed).
//   PLAY_LAND_KEEP=<folder>     a copy of the live site. Only the selected game is rebuilt.
//                               Other listed games keep their live folder, version and card.
//                               The local hub decides which games to show and store offline.
//   PLAY_LAND_GAME=<folder>     one game to rebuild in that mode (defaults to snow-rush).
//                               A direct-link-only game must be explicitly selected.
//
// site-dist/
//   index.html, hub.css, hub.js, manifest.webmanifest, icons   the hub (play land), installs as one app
//   sw.js                                                       the one service worker (scope ./)
//   tuna-land/, snow-rush/, acorn-guard/                       games built with PLAY_LAND_SITE=1
//   acorn-guard/sw.js                                           retires Acorn Guard v2.0's own worker
//   apk/                                                        APK files, when present
//   .nojekyll
//
// app-dist/ (--app) is the same hub and games without apk/, the service workers, .nojekyll and the
// link-preview pictures (og.jpg). Its hub links each game's index.html, because the app's local server
// answers a folder address ('./acorn-guard/') with the hub's own index.html, and its install section
// starts hidden. The Android app contains only Tuna Land and Acorn Guard.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hub = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(hub);
const APP = process.argv.includes('--app');
const out = APP ? path.join(hub, 'app-dist') : path.join(root, 'site-dist');
// 고스트 슬러거 and 스노우 러시 use their own esbuild scripts. All games take the same
// PLAY_LAND_SITE=1 and --outDir (and leaves its own dist/ and release/ alone).
const OWN_BUILD = { 'ghost-slugger': 'scripts/build.mjs', 'k-ipsi': 'web.mjs', 'yuga': 'web.mjs', 'snow-rush': 'scripts/build.mjs' };
// Its page links its own manifest and iPhone icon by bare name ('manifest.webmanifest', 'icon-180.png').
const OWN_LINKS = { 'ghost-slugger': { manifest: 'href="manifest.webmanifest"', touch: 'href="icon-180.png"' } };
// Installs as an app of its own: its page keeps its own manifest, icon, name and service worker (k-ipsi/web.mjs).
const OWN_APP = { 'k-ipsi': ['manifest.webmanifest', 'sw.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png'] };
const SITE_ONLY = ['snow-rush'];
const DIRECT_ONLY = ['ghost-slugger', 'k-ipsi', 'yuga'];
const GAMES = ['tuna-land', 'snow-rush', 'acorn-guard'].filter(game => !APP || !SITE_ONLY.includes(game));
const HUB_FILES = ['hub.css', 'hub.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'icon-maskable-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const HUB_APK = 'play-land.apk';
// Never stored by the service worker: APK downloads, worker scripts, and the link-preview pictures (og.jpg),
// which no page asks for. 3.7.0: nor acorn-guard's admin board (its admin-board chunk, fetched only when the admin opens it).
const NOT_PRECACHED = [/^apk\//, /(^|\/)sw\.js$/, /^\.nojekyll$/, /(^|\/)og\.jpg$/, /(^|\/)assets\/admin-board-[^/]*$/];
// The hub page's own script and style, linked with a hash of their content (site only): a new hub page never runs
// with an old copy from the worker's cache or the browser's (GitHub Pages lets browsers keep files 10 minutes).
const VERSIONED = ['hub.css', 'hub.js'];

const read = file => readFileSync(file, 'utf8');
const hashOf = (...parts) => parts.reduce((hash, part) => hash.update(part), createHash('sha256')).digest('hex').slice(0, 12);
const versionOf = dir => JSON.parse(read(path.join(dir, 'package.json'))).version;
const mb = bytes => (bytes / 1e6).toFixed(1) + 'MB'; // as phones count it
function fail(message) {
  console.error('site build: ' + message);
  process.exit(1);
}
function filesUnder(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? filesUnder(path.join(dir, entry.name), prefix + entry.name + '/')
    : [prefix + entry.name]);
}
// Replaces `from` in the hub page, which must hold it exactly `count` times.
function swap(html, from, to, count) {
  const parts = html.split(from);
  if (parts.length - 1 !== count) fail(`index.html: expected ${count} × ${from}, found ${parts.length - 1}`);
  return parts.join(to);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const KEEP = !APP && process.env.PLAY_LAND_KEEP ? path.resolve(process.env.PLAY_LAND_KEEP) : null;
const selected = KEEP ? process.env.PLAY_LAND_GAME || 'snow-rush' : null;
if (KEEP && ![...SITE_ONLY, ...DIRECT_ONLY].includes(selected)) fail('PLAY_LAND_GAME must be a site-only game');
const kept = KEEP ? GAMES.filter(game => game !== selected) : [];
const direct = DIRECT_ONLY.includes(selected) ? selected : null;
const keptHeader = KEEP ? read(path.join(KEEP, 'sw.js')).split('\n')[0] : '';
const keptIndex = KEEP ? read(path.join(KEEP, 'index.html')) : '';
const cardOf = (html, game) => html.match(new RegExp(`\\n *<li class="game ${game}">[\\s\\S]*?</li>`, 'g')) || [];

// 1. The games, each with its own Vite (npx vite build) or its own build script, and the site flag.
const versions = {};
for (const game of direct ? [...GAMES, direct] : GAMES) {
  const dir = path.join(root, game);
  if (kept.includes(game)) {
    // Live as it is: its page already links the hub's manifest.
    if (!existsSync(path.join(KEEP, game, 'index.html'))) fail(`PLAY_LAND_KEEP: no ${game}/index.html in ${KEEP}`);
    versions[game] = keptHeader.match(new RegExp(` · ${game} ([0-9][^ ]*) `))?.[1];
    if (!versions[game]) fail(`PLAY_LAND_KEEP: ${KEEP}/sw.js names no ${game} version: '${keptHeader}'`);
    cpSync(path.join(KEEP, game), path.join(out, game), { recursive: true });
    console.log(`\n▶ ${game}: kept from ${KEEP} (${versions[game]}), not rebuilt`);
    continue;
  }
  const own = OWN_BUILD[game];
  const tool = own ? path.join(dir, own) : path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
  const needs = ['ghost-slugger', 'snow-rush'].includes(game) ? path.join(dir, 'node_modules', 'esbuild') : tool;
  if (!existsSync(needs)) fail(`${game} has no packages: run npm ci in ${game}/ first`);
  console.log(`\n▶ ${game}: ${own ? 'node ' + own : 'vite build'} (PLAY_LAND_SITE=1)`);
  const run = spawnSync(process.execPath, own ? [tool, '--outDir', path.join(out, game)]
    : [tool, 'build', '--outDir', path.join(out, game), '--emptyOutDir'],
    { cwd: dir, stdio: 'inherit', env: { ...process.env, PLAY_LAND_SITE: '1' } });
  if (run.status !== 0) fail(`${game} build failed`);
  versions[game] = versionOf(dir);
  if (OWN_APP[game]) {
    const missing = OWN_APP[game].filter(name => !existsSync(path.join(out, game, name)));
    if (missing.length) fail(`${game}: its own app has no ${missing.join(', ')}`);
    continue;
  }
  // Installing from another game page installs play land: the page links the hub's manifest, and the iPhone
  // home-screen name and icon are play land's too.
  const page = path.join(out, game, 'index.html');
  let html = read(page);
  const links = OWN_LINKS[game] ?? { manifest: 'href="./manifest.webmanifest"', touch: 'href="./apple-touch-icon.png"' };
  for (const [tag, from, to] of [
    [/<link\b[^>]*\brel="manifest"[^>]*>/g, links.manifest, 'href="../manifest.webmanifest"'],
    [/<link\b[^>]*\brel="apple-touch-icon"[^>]*>/g, links.touch, 'href="../apple-touch-icon.png"'],
    [/<meta\b[^>]*\bname="apple-mobile-web-app-title"[^>]*>/g, /content="[^"]*"/, 'content="play land"'],
  ]) {
    const found = html.match(tag) || [];
    const has = typeof from === 'string' ? found[0]?.includes(from) : from.test(found[0] ?? '');
    if (found.length !== 1 || !has) fail(`${game}/index.html: expected one ${tag.source} with ${from}`);
    html = html.replace(found[0], found[0].replace(from, to));
  }
  writeFileSync(page, html);
  // The app has no service worker and no link previews: Acorn Guard's own sw.js and the og.jpg pictures stay out.
  if (APP) for (const name of ['sw.js', 'og.jpg']) rmSync(path.join(out, game, name), { force: true });
}
// Acorn Guard v2.0 registered acorn-guard/sw.js. The site build no longer does; this copy retires it.
if (!APP) copyFileSync(path.join(hub, 'acorn-guard-sw.js'), path.join(out, 'acorn-guard', 'sw.js'));

// 2. APK files (never committed, never inside the app): PLAY_LAND_APK_DIR or hub/apk/.
const apkDir = process.env.PLAY_LAND_APK_DIR ? path.resolve(process.env.PLAY_LAND_APK_DIR) : path.join(hub, 'apk');
const apks = !APP && existsSync(apkDir) ? readdirSync(apkDir).filter(name => name.endsWith('.apk')) : [];
if (apks.length) {
  mkdirSync(path.join(out, 'apk'));
  for (const name of apks) copyFileSync(path.join(apkDir, name), path.join(out, 'apk', name));
}
const hubApk = path.join(out, 'apk', HUB_APK);
const apkSize = existsSync(hubApk) ? mb(statSync(hubApk).size) : '';
if (!APP && !apkSize) console.warn(`\n! No ${HUB_APK} in ${apkDir}: the hub links ./apk/${HUB_APK} without a size. Put the APK there before publishing (npm run apk).`);

// 3. The hub: versions and the APK size go into the page.
const tokens = {
  ACORN_GUARD_VERSION: versions['acorn-guard'],
  TUNA_LAND_VERSION: versions['tuna-land'],
  SNOW_RUSH_VERSION: versions['snow-rush'] ?? '',
  APK_SIZE: apkSize,
};
let index = read(path.join(hub, 'index.html')).replace(/\{\{(\w+)\}\}/g, (match, name) => {
  if (!(name in tokens)) fail(`index.html: unknown {{${name}}}`);
  return tokens[name];
});
// Kept games keep the card the live hub shows for them.
for (const game of kept) {
  const [mine, live] = [cardOf(index, game), cardOf(keptIndex, game)];
  if (mine.length !== 1 || live.length !== 1) fail(`PLAY_LAND_KEEP: expected one ${game} card here and live, found ${mine.length} and ${live.length}`);
  index = index.replace(mine[0], () => live[0]);
}
if (APP) {
  // Site-only games: their card goes (the app has no folder for them).
  for (const game of SITE_ONLY) {
    const card = cardOf(index, game);
    if (card.length !== 1) fail(`index.html: expected one <li class="game ${game}"> card, found ${card.length}`);
    index = index.replace(card[0], '');
  }
  for (const game of GAMES) index = swap(index, `href="./${game}/"`, `href="./${game}/index.html"`, 2);
  index = swap(index, '<section id="install" class="install"', '<section id="install" class="install" hidden', 1);
}
// './hub.css' → './hub.css?v=<hash>' on the page and in the worker's list (the app has neither cache).
const versioned = {};
if (!APP) for (const name of VERSIONED) {
  versioned[name] = `${name}?v=${hashOf(readFileSync(path.join(hub, name)))}`;
  index = swap(index, `"./${name}"`, `"./${versioned[name]}"`, 1);
}
writeFileSync(path.join(out, 'index.html'), index);
for (const name of HUB_FILES) copyFileSync(path.join(hub, name), path.join(out, name));
const hubVersion = versionOf(hub);
const built = `play land ${hubVersion}, ${GAMES.map(game => `${game} ${versions[game]}`).join(', ')}`;

if (APP) {
  const files = filesUnder(out);
  const bytes = files.reduce((sum, file) => sum + statSync(path.join(out, file)).size, 0);
  console.log(`\n✓ app-dist/: ${built}\n  ${files.length} files, ${mb(bytes)}; no apk/, no service worker`);
} else {
  writeFileSync(path.join(out, '.nojekyll'), '');

  // 4. Store only hub files and the games shown in this hub, even on a direct-link-only release.
  const urlOf = file => './' + (versioned[file] ?? file.replace(/(^|\/)index\.html$/, '$1'));
  const files = filesUnder(out)
    .filter(file => !file.includes('/') || GAMES.includes(file.split('/')[0]))
    .filter(file => !NOT_PRECACHED.some(rule => rule.test(file)))
    .map(file => [urlOf(file), file])
    .sort(([a], [b]) => a.split('/').length - b.split('/').length || a.localeCompare(b))
    .map(([, file]) => file);
  const precache = files.map(urlOf);
  // The build line holds a hash of every stored file: any change, even a game fix without a new version number,
  // changes sw.js, so browsers install it again and refresh the offline copy.
  const build = hashOf(...files.flatMap(file => [file, readFileSync(path.join(out, file))]));
  const sw = read(path.join(hub, 'sw.js'));
  if (!/^const PRECACHE = .*;$/m.test(sw)) fail('sw.js: no PRECACHE line');
  const release = direct ? ` · direct ${direct} ${versions[direct]}` : '';
  writeFileSync(path.join(out, 'sw.js'),
    `// play land ${hubVersion} · ${GAMES.map(game => `${game} ${versions[game]}`).join(' · ')}${release} · build ${build} (hub/build.mjs)\n`
    + sw.replace(/^const PRECACHE = .*;$/m, () => `const PRECACHE = ${JSON.stringify(precache)};`));

  const bytes = files.reduce((sum, file) => sum + statSync(path.join(out, file)).size, 0);
  console.log(`\n✓ site-dist/: ${built}${kept.length ? ` (kept live: ${kept.join(', ')})` : ''}\n  precache ${precache.length} files, ${mb(bytes)}, build ${build}; APK ${apks.length ? apks.join(', ') : 'none'}`);
}
