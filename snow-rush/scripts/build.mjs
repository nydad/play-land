import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, cpSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const site = process.env.PLAY_LAND_SITE === '1';
const dev = !site && process.argv.includes('--debug');
const flag = process.argv.indexOf('--outDir');
if (flag >= 0 && !process.argv[flag + 1]) throw Error('Missing path after --outDir');
const out = flag < 0 ? 'dist' : path.resolve(process.argv[flag + 1]);
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12);
const workerScript = (entry) =>
  build({
    bundle: true,
    entryPoints: [entry],
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    minify: !dev,
    write: false,
  });
const [worker, villageWorker, descentWorker] = await Promise.all([
  workerScript('src/lite-worker.js'),
  workerScript('src/village-canvas-worker.js'),
  workerScript('src/descent-canvas-worker.js'),
]);
const { outputFiles } = await build({
  bundle: true,
  entryPoints: ['src/game.js'],
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: !dev,
  define: {
    __TEST__: JSON.stringify(dev),
    __SITE__: JSON.stringify(site),
    __LITE_WORKER__: JSON.stringify(worker.outputFiles[0].text),
    __VILLAGE_WORKER__: JSON.stringify(villageWorker.outputFiles[0].text),
    __DESCENT_WORKER__: JSON.stringify(descentWorker.outputFiles[0].text),
  },
  write: false,
  legalComments: 'inline',
});
const bundle = outputFiles[0].text;
const css = ['ui', 'launch', 'choose', 'adventure', 'descent']
    .map((name) => read('src/' + name + '.css', 'utf8'))
    .join('\n'),
  html = read('index.html', 'utf8');
const files = readdirSync('assets').filter((f) => !f.startsWith('.'));
const licenses = readdirSync('licenses')
  .map((f) => read('licenses/' + f, 'utf8'))
  .join('\n\n');
const types = { webp: 'image/webp', woff2: 'font/woff2', otf: 'font/otf', mp3: 'audio/mpeg', svg: 'image/svg+xml' };
mkdirSync(out, { recursive: true });
cpSync('assets', path.join(out, 'assets'), { recursive: true });
write(path.join(out, 'LICENSES.txt'), licenses);
const style = site ? 'ui-' + hash(css) + '.css' : 'ui.css';
const script = site ? 'game-' + hash(bundle) + '.js' : 'bundle.js';
write(path.join(out, style), css);
write(path.join(out, script), bundle);
let page = html.replace('href="ui.css"', 'href="' + style + '"').replace('src="bundle.js"', 'src="' + script + '"');
if (site) {
  // hub/build.mjs rewrites the manifest and iPhone icon to the parent folder.
  page = page
    .replace(
      '</head>',
      `  <meta name="description" content="고무줄을 당겨 출발하고, 지붕과 차양, 달빛 아래 열차 위를 건너 도시를 질주하는 대야 썰매 다운힐.">
  <meta property="og:title" content="스노우 러시 · SNOW RUSH">
  <meta property="og:description" content="눈 쌓인 처마에서 뛰어올라 천막을 딛고 옆집 지붕으로! 여덟 개의 내리막에서 가장 짜릿한 길을 찾아보세요.">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://nydad.github.io/play-land/snow-rush/og.jpg">
  <meta property="og:image:width" content="1120">
  <meta property="og:image:height" content="560">
  <meta property="og:url" content="https://nydad.github.io/play-land/snow-rush/">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="play land">
  <link rel="manifest" href="./manifest.webmanifest">
  <link rel="apple-touch-icon" href="./apple-touch-icon.png">
</head>`,
    )
    .replace('<canvas id="flakes"></canvas>', '$&\n    <a class="hub-back" href="../">← play land</a>');
  for (const banner of ['card.webp', 'og.jpg']) cpSync(banner, path.join(out, banner));
}
write(path.join(out, 'index.html'), page);
if (!site && !process.argv.includes('--web-only')) {
  const blobs = Object.fromEntries(
    files.map((f) => [f, 'data:' + types[path.extname(f).slice(1)] + ';base64,' + read('assets/' + f, 'base64')]),
  );
  let offline = html
    .replace('<link rel="stylesheet" href="ui.css">', () => '<style>' + css + '</style>')
    .replaceAll(/assets\/([a-zA-Z0-9-]+\.[a-z0-9]+)/g, (m, f) => blobs[f] || m);
  const dynamic = Object.fromEntries(
    Object.entries(blobs).filter(
      ([f]) => !offline.includes(blobs[f]) || (f.endsWith('.webp') && !['cover.webp', 'vertical.webp'].includes(f)),
    ),
  );
  offline = offline.replace(
    '<script src="bundle.js"></script>',
    () =>
      '<script>window.packed=' +
      JSON.stringify(dynamic) +
      ';\n' +
      bundle.replace(/<\/script/gi, '<\\/script') +
      '\n</script>\n<!--\n' +
      licenses.replaceAll('-->', '—>') +
      '-->',
  );
  write(path.join(out, 'SnowRush.html'), offline);
  console.log('Offline build', Math.round(Buffer.byteLength(offline) / 1024) + ' KiB');
}
console.log('Bundle', Math.round(bundle.length / 1024) + ' KiB');
