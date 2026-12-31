import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BIOMES, MATERIALS, MUSIC, reliefFile } from '../src/sim/biomes.js';
import { KIT_FILES, SUITS } from '../src/flight/pilot-canvas.js';
import { canvasFiles } from '../src/sim/aviator-canvas.js';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const site = process.env.PLAY_LAND_SITE === '1';
const dev = !site && process.argv.includes('--debug');
const flag = process.argv.indexOf('--outDir');
if (flag >= 0 && !process.argv[flag + 1]) throw Error('Missing path after --outDir');
const out = flag < 0 ? 'dist' : path.resolve(process.argv[flag + 1]);
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12);
// Keep a previous worker's cached geography out of a new build. A guide
// and its collision mesh are an inseparable set, even on the very first
// navigation before the new service worker has finished installing.
const lineCards = ['line-knife.webp', 'line-towers.webp', 'line-mesa.webp'];
const named = {};
if (site) {
  for (const file of ['kr.otf', ...lineCards, ...BIOMES.flatMap((b) => [reliefFile(b.id), b.preview])]) {
    named[file] = file.replace(/\.[^.]+$/, '-' + hash(read('assets/' + file)) + '$&');
  }
}
const bundle = async (file, more = {}) => {
  const { outputFiles } = await build({
    entryPoints: ['src/sim/' + file],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: ['es2020'],
    minify: !dev,
    write: false,
    legalComments: 'inline',
    define: {
      __TEST__: JSON.stringify(dev),
      __WING_REVISIONS__: JSON.stringify(named),
      __SITE__: JSON.stringify(site),
      __WASM__: JSON.stringify(read('src/flight/raster.wasm', 'base64')),
      ...more,
    },
  });
  return outputFiles[0].text;
};
const worker = await bundle('worker.js');
const js = await bundle('main.js', { __WING_WORKER__: JSON.stringify(worker) });
const css = ['title', 'panels', 'instruments', 'lines']
  .map((name) => read('src/sim/' + name + '.css', 'utf8'))
  .join('\n')
  .replaceAll('assets/kr.otf', 'assets/' + (named['kr.otf'] ?? 'kr.otf'));
const html = read('index.html', 'utf8');
const files = [
  'icon.svg',
  'anton.woff2',
  'numbers.woff2',
  'kr.otf',
  'exit-wide.webp',
  'exit-tall.webp',
  ...lineCards,
  ...BIOMES.map((b) => b.sky),
  ...BIOMES.map((b) => b.preview),
  ...BIOMES.map((b) => reliefFile(b.id)),
  ...KIT_FILES,
  ...SUITS.flatMap((s, i) => canvasFiles(i)),
  ...MATERIALS,
  ...MUSIC,
];
const licenses = readdirSync('licenses')
  .sort()
  .map((f) => read('licenses/' + f, 'utf8'))
  .join('\n\n');
const types = {
  bin: 'application/octet-stream',
  webp: 'image/webp',
  woff2: 'font/woff2',
  otf: 'font/otf',
  mp3: 'audio/mpeg',
  svg: 'image/svg+xml',
};
const style = site ? 'ui-' + hash(css) + '.css' : 'ui.css';
const script = site ? 'game-' + hash(js) + '.js' : 'bundle.js';
if (flag < 0) rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const file of files) cpSync('assets/' + file, path.join(out, 'assets', named[file] ?? file));
write(path.join(out, 'LICENSES.txt'), licenses);
write(path.join(out, style), css);
write(path.join(out, script), js);
let page = html.replace('href="ui.css"', 'href="' + style + '"').replace('src="bundle.js"', 'src="' + script + '"');
if (site) {
  const share = [
    '<meta name="description" content="협곡과 빌딩을 스치고 사암 동굴로 급강하하세요. 1인칭과 쿼터뷰로 즐기는 윙슈트 시뮬레이션. 구간 도전 3곳과 자유 비행 8곳.">',
    '<meta property="og:title" content="윙다이브 · WING DIVE">',
    '<meta property="og:description" content="이륙부터 낙하산 착륙까지, 직접 조종하는 윙슈트 자유 비행">',
    '<meta property="og:image" content="https://nydad.github.io/play-land/wing-dive/og.jpg">',
    '<meta property="og:image:width" content="1120">',
    '<meta property="og:image:height" content="560">',
    '<meta property="og:url" content="https://nydad.github.io/play-land/wing-dive/">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="play land">',
    '<link rel="manifest" href="./manifest.webmanifest">',
    '<link rel="apple-touch-icon" href="./apple-touch-icon.png">',
  ];
  page = page
    .replace('</head>', share.join('\n    ') + '\n  </head>')
    .replace('<!--RETURN-->', '<a class="hub-back" href="../"><i data-icon="back"></i> play land</a>');
  for (const banner of ['card.webp', 'og.jpg']) cpSync(banner, path.join(out, banner));
}
write(path.join(out, 'index.html'), page);
if (!site && !process.argv.includes('--web-only')) {
  const blobs = Object.fromEntries(
    files.map((f) => [f, 'data:' + types[path.extname(f).slice(1)] + ';base64,' + read('assets/' + f, 'base64')]),
  );
  const dynamic = { ...blobs };
  const offline = html
    .replace('<link rel="stylesheet" href="ui.css">', () => '<style>' + css + '</style>')
    .replaceAll(/assets\/([a-zA-Z0-9-]+\.[a-z0-9]+)/g, (m, f) => {
      if (!blobs[f]) throw Error('Missing inline resource ' + f);
      delete dynamic[f];
      return blobs[f];
    })
    .replace(
      '<script src="bundle.js"></script>',
      () =>
        '<script>window.packed=' +
        JSON.stringify(dynamic) +
        ';\n' +
        js.replace(/<\/script/gi, '<\\/script') +
        '\n</script>\n<!--\n' +
        licenses.replaceAll('-->', '—>') +
        '-->',
    );
  write(path.join(out, 'WingDive.html'), offline);
  console.log('Offline build', Math.round(Buffer.byteLength(offline) / 1024) + ' KiB');
}
console.log('Bundle', Math.round(js.length / 1024) + ' KiB');
