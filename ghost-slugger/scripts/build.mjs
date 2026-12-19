// Builds the web release.
//   dist/index.html        the page (script inlined), images in dist/assets/ with content hashes
//   release/GhostSlugger.html   one self-contained file (images as data URIs) for sharing
// Fonts are regenerated first because their glyph set follows the text in src/.
import { build } from 'esbuild'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
await import('./fonts.mjs')
const { STAGES, SCREEN_PLATES } = await import('../src/data/stages.js')
const { EVENTS } = await import('../src/data/events.js')
const { ENEMIES } = await import('../src/data/enemies.js')
const { CHARACTERS } = await import('../src/data/characters.js')

// only the images the game actually draws
// stage plates in play order first, so they stream in the order the run needs them
const plates = new Set(['poster', 'nightmap'])
for (const s of STAGES) {
  for (const p of s.plates) plates.add(p)
  plates.add(s.bossPlate)
}
for (const p of SCREEN_PLATES) plates.add(p)
for (const e of EVENTS) if (e.plate) plates.add(e.plate)
const images = ['sprites', 'logo', 'logo_s', 'font_s', 'font_m', 'font_l', 'font_xl', ...plates]
// portraits are baked at the size each screen draws them: 96 (select, boss splash),
// _hud 26 (the fight's top bar, sluggers) and _map 24 (the boss node on the route map)
for (const e of Object.values(ENEMIES)) if (e.face) images.push(e.face, e.face + '_map')
for (const c of Object.values(CHARACTERS)) images.push(c.face, c.face + '_hud')

const js = (
  await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    minify: true,
    charset: 'utf8',
    target: 'es2020',
    format: 'iife',
    legalComments: 'none',
    keepNames: true,
  })
).outputFiles[0].text

const frame = await fs.readFile('src/frame.html', 'utf8')
// head links: icons and the share card. og:image wants an absolute URL, so set SITE_URL
// (e.g. https://example.com/ghost-slugger) when building for a real host.
const site = (process.env.SITE_URL || '').replace(/\/$/, '')
const b64 = async (f, type) => `data:${type};base64,` + (await fs.readFile(f)).toString('base64')
const head = (inline) =>
  [
    `<link rel="icon" type="image/png" href="${inline ? inline.icon : 'icon-64.png'}" />`,
    `<link rel="apple-touch-icon" href="${inline ? inline.touch : 'icon-180.png'}" />`,
    inline ? '' : '<link rel="manifest" href="manifest.webmanifest" />',
    '<meta property="og:type" content="website" />',
    '<meta property="og:title" content="귀문타자 GHOST SLUGGER" />',
    '<meta property="og:description" content="${DESC}" />',
    inline ? '' : `<meta property="og:image" content="${site ? site + '/' : ''}og.jpg" />`,
    inline ? '' : '<meta name="twitter:card" content="summary_large_image" />',
  ]
    .filter(Boolean)
    .join('\n    ')
const desc = frame.match(/name="description"\s+content="([^"]*)"/)[1]
const page = (assets, inline) =>
  frame
    .replace('<!--HEAD-->', head(inline).replace('${DESC}', desc))
    .replace('/*ASSETS*/ {}', JSON.stringify(assets))
    .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))

await fs.rm('dist', { recursive: true, force: true })
await fs.mkdir('dist/assets', { recursive: true })
await fs.mkdir('release', { recursive: true })
const hashed = {},
  inline = {}
let bytes = 0
// backgrounds go out as WebP (about half the bytes, no visible loss on painted plates);
// sprites, fonts and the logo stay lossless PNG
const sharp = (await import('sharp')).default
for (const name of images) {
  let buf = await fs.readFile(`assets/gen/${name}.png`)
  let ext = 'png'
  if (plates.has(name)) {
    buf = await sharp(buf).webp({ quality: 85, effort: 6 }).toBuffer()
    ext = 'webp'
  }
  bytes += buf.length
  const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)
  const file = `assets/${name}.${h}.${ext}`
  await fs.writeFile('dist/' + file, buf)
  hashed[name] = file
  inline[name] = `data:image/${ext};base64,` + buf.toString('base64')
}
for (const f of ['icon-64.png', 'icon-180.png', 'icon-192.png', 'og.jpg'])
  await fs.copyFile('assets/gen/' + f, 'dist/' + f)
await fs.writeFile(
  'dist/manifest.webmanifest',
  JSON.stringify(
    {
      name: '귀문타자 GHOST SLUGGER',
      short_name: '귀문타자',
      start_url: '.',
      display: 'fullscreen',
      orientation: 'landscape',
      background_color: '#05040e',
      theme_color: '#05040e',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-64.png', sizes: '64x64', type: 'image/png' },
      ],
    },
    null,
    2
  )
)
await fs.writeFile('dist/index.html', page(hashed))
await fs.writeFile(
  'release/GhostSlugger.html',
  page(inline, {
    icon: await b64('assets/gen/icon-64.png', 'image/png'),
    touch: await b64('assets/gen/icon-180.png', 'image/png'),
  })
)
const kb = (n) => Math.round(n / 1024) + ' KB'
console.log(
  `dist/index.html ${kb(js.length)} js · ${images.length} images ${kb(bytes)} · release/GhostSlugger.html ${kb((await fs.stat('release/GhostSlugger.html')).size)}`
)
