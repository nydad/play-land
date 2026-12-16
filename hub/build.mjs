// Builds the play land site (GitHub Pages) into ../site-dist, or with --app the Android app's web files into
// app-dist/ (capacitor.config.json's webDir; npm run apk runs it).
// Usage (from hub/): npm run site   |   npm run app
//   Needs each game's packages first (npm ci in ../acorn-guard, ../tuna-land and ../swoosh-otter).
//   PLAY_LAND_APK_DIR=<folder>  takes the APK files from there instead of hub/apk/ (neither is committed).
//
// site-dist/
//   index.html, hub.css, hub.js, manifest.webmanifest, icons   the hub (play land), installs as one app
//   sw.js                                                       the one service worker (scope ./)
//   acorn-guard/, tuna-land/, swoosh-otter/                     the games, built with PLAY_LAND_SITE=1
//   acorn-guard/sw.js                                           retires Acorn Guard v2.0's own worker
//   apk/                                                        APK files, when present
//   .nojekyll
//
// app-dist/ (--app) is the same hub and games without apk/, the service workers, .nojekyll and the
// link-preview pictures (og.jpg). Its hub links each game's index.html, because the app's local server
// answers a folder address ('./acorn-guard/') with the hub's own index.html, and its install section
// starts hidden.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hub = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(hub);
const APP = process.argv.includes('--app');
const out = APP ? path.join(hub, 'app-dist') : path.join(root, 'site-dist');
const GAMES = ['acorn-guard', 'tuna-land', 'swoosh-otter'];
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

// 1. The games, each with its own Vite (npx vite build) and the site flag.
const versions = {};
for (const game of GAMES) {
  const dir = path.join(root, game);
  const vite = path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!existsSync(vite)) fail(`${game} has no packages: run npm ci in ${game}/ first`);
  console.log(`\n▶ ${game}: vite build (PLAY_LAND_SITE=1)`);
  const run = spawnSync(process.execPath, [vite, 'build', '--outDir', path.join(out, game), '--emptyOutDir'],
    { cwd: dir, stdio: 'inherit', env: { ...process.env, PLAY_LAND_SITE: '1' } });
  if (run.status !== 0) fail(`${game} build failed`);
  versions[game] = versionOf(dir);
  // Installing from a game page installs play land: the page links the hub's manifest, and the iPhone
  // home-screen name and icon are play land's too.
  const page = path.join(out, game, 'index.html');
  let html = read(page);
  for (const [tag, from, to] of [
    [/<link\b[^>]*\brel="manifest"[^>]*>/g, 'href="./manifest.webmanifest"', 'href="../manifest.webmanifest"'],
    [/<link\b[^>]*\brel="apple-touch-icon"[^>]*>/g, 'href="./apple-touch-icon.png"', 'href="../apple-touch-icon.png"'],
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
  SWOOSH_OTTER_VERSION: versions['swoosh-otter'],
  APK_SIZE: apkSize,
};
let index = read(path.join(hub, 'index.html')).replace(/\{\{(\w+)\}\}/g, (match, name) => {
  if (!(name in tokens)) fail(`index.html: unknown {{${name}}}`);
  return tokens[name];
});
if (APP) {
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

  // 4. The service worker stores the whole site on install (pages as their folder).
  const urlOf = file => './' + (versioned[file] ?? file.replace(/(^|\/)index\.html$/, '$1'));
  const files = filesUnder(out)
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
  writeFileSync(path.join(out, 'sw.js'),
    `// play land ${hubVersion} · ${GAMES.map(game => `${game} ${versions[game]}`).join(' · ')} · build ${build} (hub/build.mjs)\n`
    + sw.replace(/^const PRECACHE = .*;$/m, () => `const PRECACHE = ${JSON.stringify(precache)};`));

  const bytes = files.reduce((sum, file) => sum + statSync(path.join(out, file)).size, 0);
  console.log(`\n✓ site-dist/: ${built}\n  precache ${precache.length} files, ${mb(bytes)}, build ${build}; APK ${apks.length ? apks.join(', ') : 'none'}`);
}
