// Draws the play land app's launcher icons and splash screens from icon.svg with headless Chromium (Playwright),
// each PNG at the size `npx cap add android` gave it.
// Usage (from hub/): npm run android-assets      (AG_CHROMIUM=<path> for a preinstalled Chromium)
//   mipmap-*/ic_launcher.png             the rounded tile as drawn (Android 6–7, before adaptive icons)
//   mipmap-*/ic_launcher_round.png       the square tile with the emblem in the safe zone, cut to a circle
//   mipmap-*/ic_launcher_background.png  adaptive icon, back layer (108 dp): sky and sea; the tile fills the
//                                        middle 72 dp the launcher shows, and the sea runs on to the edges
//   mipmap-*/ic_launcher_foreground.png  adaptive icon, front layer: the emblem shrunk like the maskable PNG
//                                        (×0.78), so it stays inside the 66 dp every mask keeps
//   drawable*/splash.png                 the tile and 'play land' (Jua) on the hub's cream (Android 6–11;
//                                        12+ shows the launcher icon on windowSplashScreenBackground)
// It also points both adaptive icons at the two mipmap layers and removes the template's unused icon files.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const hub = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const res = path.join(hub, 'android/app/src/main/res');
if (!existsSync(res)) {
  console.error('No android/: run npx cap add android first.');
  process.exit(1);
}
const svg = readFileSync(path.join(hub, 'icon.svg'), 'utf8');
const jua = readFileSync(path.join(hub, '../acorn-guard/public/jua.woff2')).toString('base64');
const CREAM = '#fff6df', INK = '#3a2414';
const sizeOf = file => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const dirs = prefix => readdirSync(res).filter(name => name.startsWith(prefix)).map(name => path.join(res, name));

// Applies one of the looks above to the inline icon.svg (ids from icon.svg: tile-shape, art, the clipped group).
function shape(mode) {
  const svg = document.querySelector('svg');
  const art = svg.getElementById('art');
  const tile = svg.getElementById('tile-shape');
  const back = svg.querySelector('g[clip-path]');
  const NS = 'http://www.w3.org/2000/svg';
  const shrink = () => art.setAttribute('transform', 'translate(256 256) scale(0.78) translate(-256 -256)');
  const add = (tag, attrs, before = null) => {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.insertBefore(node, before);
  };
  if (mode === 'round') {
    tile.setAttribute('rx', '0');
    shrink();
    svg.style.clipPath = 'circle(50%)';
  }
  if (mode === 'foreground' || mode === 'background') svg.setAttribute('viewBox', '-128 -128 768 768');
  if (mode === 'foreground') {
    back.remove();
    shrink();
  }
  if (mode === 'background') {
    art.remove();
    tile.setAttribute('rx', '0');
    back.id = 'back';
    const stops = id => [...svg.querySelectorAll(`#${id} stop`)].map(stop => stop.getAttribute('stop-color'));
    // Above the tile its top sky colour, below it the deep sea; left and right a copy each (the waves repeat).
    add('rect', { x: -128, y: -128, width: 768, height: 128, fill: stops('sky')[0] }, back);
    add('rect', { x: -128, y: 512, width: 768, height: 128, fill: stops('sea').at(-1) }, back);
    for (const x of [-512, 512]) add('use', { href: '#back', x });
  }
}

const browser = await launch();
try {
  const page = await browser.newPage();
  async function draw(file, mode, [width, height]) {
    await page.setViewportSize({ width, height });
    if (mode === 'splash') {
      const icon = Math.round(Math.min(height * 0.32, width * 0.42));
      await page.setContent(`<style>@font-face{font-family:Jua;src:url(data:font/woff2;base64,${jua}) format('woff2')}
        *{margin:0}html,body{height:100%}body{background:${CREAM};display:flex;flex-direction:column;align-items:center;
        justify-content:center;gap:${Math.round(icon * 0.1)}px}svg{display:block;width:${icon}px;height:${icon}px}
        h1{font:${Math.round(icon * 0.3)}px/1.1 Jua,sans-serif;color:${INK}}</style>${svg}<h1>play land</h1>`);
      await page.evaluate(() => document.fonts.load('20px Jua'));
    } else {
      await page.setContent('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg);
      await page.evaluate(shape, mode);
    }
    await page.screenshot({ path: file, omitBackground: mode !== 'splash' && mode !== 'background' });
    console.log(path.relative(hub, file), `${width}×${height}`);
  }

  for (const dir of dirs('mipmap-').filter(dir => existsSync(path.join(dir, 'ic_launcher.png')))) {
    const legacy = sizeOf(path.join(dir, 'ic_launcher.png'));
    const layer = sizeOf(path.join(dir, 'ic_launcher_foreground.png'));
    await draw(path.join(dir, 'ic_launcher.png'), 'legacy', legacy);
    await draw(path.join(dir, 'ic_launcher_round.png'), 'round', legacy);
    await draw(path.join(dir, 'ic_launcher_foreground.png'), 'foreground', layer);
    await draw(path.join(dir, 'ic_launcher_background.png'), 'background', layer);
  }
  for (const dir of dirs('drawable')) {
    const file = path.join(dir, 'splash.png');
    if (existsSync(file)) await draw(file, 'splash', sizeOf(file));
  }
} finally {
  await browser.close();
}

const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) writeFileSync(path.join(res, 'mipmap-anydpi-v26', name), adaptive);
// The template's own launcher art (a colour, a grid and a robot), which nothing uses any more.
for (const file of ['values/ic_launcher_background.xml', 'drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml'])
  rmSync(path.join(res, file), { force: true });
if (existsSync(path.join(res, 'drawable-v24')) && !readdirSync(path.join(res, 'drawable-v24')).length) rmSync(path.join(res, 'drawable-v24'), { recursive: true });
console.log('adaptive icons: @mipmap/ic_launcher_background + @mipmap/ic_launcher_foreground');
