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
const worker = await build({
  bundle: true,
  entryPoints: ['src/lite-worker.js'],
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: !dev,
  write: false,
});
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
  },
  write: false,
  legalComments: 'inline',
});
const bundle = outputFiles[0].text;
const css = ['ui', 'launch', 'choose'].map((name) => read('src/' + name + '.css', 'utf8')).join('\n'),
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
      `  <meta name="description" content="서울 북촌 골목에서 지붕으로 뛰어오르고 파리의 처마를 타고 내려오세요. 히말라야까지 12개 코스를 달리는 대야 썰매 레이스.">
  <meta property="og:title" content="스노우 러시 · SNOW RUSH">
  <meta property="og:description" content="고무줄을 당겨 펭귄을 발사하세요. 골목과 지붕 사이를 뛰어넘어 다섯 라이벌을 추월하세요!">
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
