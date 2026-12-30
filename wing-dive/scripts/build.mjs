import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { regions } from '../src/flight/regions.js';
import { PILOT_FILES, QUARTER_FILES, KIT_FILES } from '../src/flight/pilot-canvas.js';
import { TERRAIN_FILES } from '../src/flight/landscape.js';
import { SOUND_FILES } from '../src/flight/sound.js';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const site = process.env.PLAY_LAND_SITE === '1';
const dev = !site && process.argv.includes('--debug');
const flag = process.argv.indexOf('--outDir');
if (flag >= 0 && !process.argv[flag + 1]) throw Error('Missing path after --outDir');
const out = flag < 0 ? 'dist' : path.resolve(process.argv[flag + 1]);
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12);
const bundle = async (file, more = {}) => {
  const { outputFiles } = await build({
    entryPoints: ['src/flight/' + file],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: ['es2020'],
    minify: !dev,
    write: false,
    legalComments: 'inline',
    define: {
      __TEST__: JSON.stringify(dev),
      __SITE__: JSON.stringify(site),
      __WASM__: JSON.stringify(read('src/flight/raster.wasm', 'base64')),
      ...more,
    },
  });
  return outputFiles[0].text;
};
const worker = await bundle('soft-worker.js');
const js = await bundle('main.js', { __WING_WORKER__: JSON.stringify(worker) });
const css = ['title', 'panels', 'cockpit', 'visor']
  .map((name) => read('src/flight/' + name + '.css', 'utf8'))
  .join('\n');
const html = read('index.html', 'utf8');
const files = [
  'icon.svg',
  'anton.woff2',
  'numbers.woff2',
  'racing.woff2',
  'kr.otf',
  'wing-wide.webp',
  'wing-tall.webp',
  ...regions.map((r) => r.file),
  ...PILOT_FILES,
  ...QUARTER_FILES,
  ...KIT_FILES,
  ...TERRAIN_FILES,
  ...SOUND_FILES,
];
const licenses = readdirSync('licenses')
  .sort()
  .map((f) => read('licenses/' + f, 'utf8'))
  .join('\n\n');
const types = { webp: 'image/webp', woff2: 'font/woff2', otf: 'font/otf', mp3: 'audio/mpeg', svg: 'image/svg+xml' };
const style = site ? 'ui-' + hash(css) + '.css' : 'ui.css';
const script = site ? 'game-' + hash(js) + '.js' : 'bundle.js';
if (flag < 0) rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const file of files) cpSync('assets/' + file, path.join(out, 'assets', file));
write(path.join(out, 'LICENSES.txt'), licenses);
write(path.join(out, style), css);
write(path.join(out, script), js);
let page = html.replace('href="ui.css"', 'href="' + style + '"').replace('src="bundle.js"', 'src="' + script + '"');
if (site) {
  const share = [
    '<meta name="description" content="윙슈트를 펼치고 절벽에서 다이빙! 다리 밑을 스치고 빌딩 사이로 날아 여덟 코스의 비행 기록에 도전하세요.">',
    '<meta property="og:title" content="윙다이브 · WING DIVE">',
    '<meta property="og:description" content="빙하 협곡에서 마천루까지, 손끝으로 조종하는 3D 윙슈트 비행">',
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
