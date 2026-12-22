// node build.mjs → dist/index.html, one file with everything in it. PLAY_LAND_SITE=1 adds the way back to the hub, --outDir <folder> writes there.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs'; import { join, dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process'; import { build } from 'esbuild';
const root = dirname(fileURLToPath(import.meta.url)), at = p => join(root, p), walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
// fonts: keep only the letters the game says
const said = [...new Set(walk(at('src')).filter(f => /\.(js|html)$/.test(f)).map(f => readFileSync(f, 'utf8')).join('').replace(/\/\/.*$/gm, ''))].filter(c => c > '\x7f').join(''), mark = at('fonts/said.txt');
if (!existsSync(mark) || readFileSync(mark, 'utf8') !== said) { for (const [src, out] of [['fonts/brush.woff2', 'fonts/brush.min.woff2'], ['fonts/text.woff2', 'fonts/text.min.woff2']]) execFileSync('pyftsubset', [at(src), '--text=' + said + 'adlnpy !"%\'()+,-./0123456789:;<=>?', '--flavor=woff2', '--output-file=' + at(out), '--layout-features=', '--name-IDs=0,1,2,4,13,14']); writeFileSync(mark, said); }
const face = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${readFileSync(at(f)).toString('base64')}) format('woff2');font-display:block}`;
const js = (await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, define: { 'window.PLAY_LAND_SITE': process.env.PLAY_LAND_SITE ? 'true' : 'false' } })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = readFileSync(at('src/style.css'), 'utf8').replace('/*FONTS*/', face('JB', 'fonts/brush.min.woff2') + face('JT', 'fonts/text.min.woff2')); const SITE = !!process.env.PLAY_LAND_SITE, k = process.argv.indexOf('--outDir'), out = k > 0 ? resolve(process.argv[k + 1]) : at('dist'); mkdirSync(out, { recursive: true });
// On the site the page belongs to play land: its manifest and icons (hub/build.mjs points them at the hub), and a link preview.
const URL_ = 'https://nydad.github.io/play-land/boom/', LINE = '떼를 목책으로 모아서 한 방에 터뜨리는 조선 야간 디펜스. 한 판 5분.';
const head = !SITE ? '' : `<meta name="description" content="${LINE}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="play land">
<meta property="og:title" content="우르르 쾅"><meta property="og:description" content="${LINE}">
<meta property="og:url" content="${URL_}"><meta property="og:image" content="${URL_}card.webp"><meta name="twitter:card" content="summary_large_image">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="play land">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">`;
if (SITE) copyFileSync(at('card.webp'), join(out, 'card.webp'));
const html = readFileSync(at('src/frame.html'), 'utf8').replace(SITE ? /<meta name="claude:search"[^>]*>/ : '<!--HEAD-->', '').replace('<!--HEAD-->', () => head).replace('/*CSS*/', () => css).replace('/*JS*/', () => js); writeFileSync(join(out, 'index.html'), html); console.log(join(out, 'index.html'), (html.length / 1024).toFixed(0) + ' KB');
