// Builds the web release.
//   dist/index.html        the page (script inlined), images in dist/assets/ with content hashes
//   release/GhostSlugger.html   one self-contained file (images as data URIs) for sharing
// Fonts are regenerated first because their glyph set follows the text in src/.
import { build } from 'esbuild'
import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
// play land site mode: hub/build.mjs runs PLAY_LAND_SITE=1 node scripts/build.mjs --outDir <dir>.
// The bundle gets globalThis.PLAY_LAND_SITE (the title menu's '← play land'), the page and its
// files go to <dir> with the hub card's banner (card.webp), and dist/ and release/ stay as they are.
const SITE_MODE = process.env.PLAY_LAND_SITE === '1'
const outAt = process.argv.indexOf('--outDir')
const DIST = outAt > 0 ? path.resolve(process.argv[outAt + 1]) : path.join(ROOT, 'dist')
process.chdir(ROOT)
await import('./fonts.mjs')
const { STAGES, SCREEN_PLATES } = await import('../src/data/stages.js')
const { EVENTS } = await import('../src/data/events.js')
const { ENEMIES } = await import('../src/data/enemies.js')
const { CHARACTERS } = await import('../src/data/characters.js')

// only the images the game actually draws
// stage plates in play order first, so they stream in the order the run needs them; the attract
// loop's story stills ride right behind stage 1, the last stage card's and the ending's at the end
const STORY_ATTRACT = ['story_radio', 'story_ball', 'story_gate']
// the last stage card (story_king in Danbi's run, story_king_solo in Taejin's) and the endings
const STORY_LATE = [
  'story_king',
  'story_king_solo',
  'story_homer',
  'story_jin',
  'story_sori',
  'story_gangsoe',
  'dawn_sori',
  'dawn_gangsoe',
]
const plates = new Set(['poster', 'nightmap'])
for (const s of STAGES) {
  plates.add('road' + (STAGES.indexOf(s) < 3 ? 0 : 1))
  plates.add('vista' + STAGES.indexOf(s))
  plates.add('steps' + STAGES.indexOf(s))
  for (const p of s.plates) plates.add(p)
  plates.add(s.bossPlate)
  if (s === STAGES[0]) for (const p of STORY_ATTRACT) plates.add(p)
}
for (let i = 6; i < 13; i++) plates.add('steps' + i)
for (const p of SCREEN_PLATES) plates.add(p)
for (const e of EVENTS) if (e.plate) plates.add(e.plate)
for (const p of STORY_LATE) plates.add(p)
// the logo comes whole and in six layers (the title slam lands it syllable by syllable)
const LOGO = [
  'logo',
  'logo_k0',
  'logo_k1',
  'logo_k2',
  'logo_k3',
  'logo_k4',
  'logo_k5',
  'logo_bar',
  'logo_seal',
  'logo_s',
]
const WORDS = ['name_danbi', 'name_taejin', 'name_sori', 'name_gangsoe', 'warning', 'theend']
const images = [...LOGO, 'font_s', 'font_m', 'font_l', 'font_xl', 'sprites', 'entries', ...WORDS, ...plates]
// portraits are baked at the size each screen draws them: 96 (select, boss splash),
// _hud 26 (the fight's top bar, sluggers) and _map 24 (the boss node on the route map)
for (const e of Object.values(ENEMIES)) if (e.face) images.push(e.face, e.face + '_map')
for (const c of Object.values(CHARACTERS)) images.push(c.face, c.face + '_hud')
// a run in a 2P colour dyes the slugger's jacket in the ending stills through these layers
// and Danbi's last card (scripts/keyart.mjs cuts them; over.js and map.js draw them with g.imageHue)
const DYE = [
  'story_homer_jk',
  'story_jin_jk',
  'story_king_jk',
  'dawn_jk',
  'dawn_city_jk',
  'story_sori_jk',
  'story_gangsoe_jk',
  'dawn_sori_jk',
  'dawn_gangsoe_jk',
]
images.push(...DYE)
// Key art (scripts/keyart.mjs): the title poster and the story and ending stills redrawn on a
// hard pixel grid with a small palette, so they sit with the sprites. kx_<name> ships in place of
// <name> wherever one exists. false ships the painted originals (they stay in assets/gen).
const KEYART = true
// The 480 px title painting already has a pixel grid. A second colour
// pass closes the spirit's jaw and erases the small teeth at this size.
// Keep the highlights on both hands in Taejin's new finishing swing.
const nativeKey = new Set(['poster', 'story_jin', 'story_jin_jk'])
const kx = (name) => KEYART && !nativeKey.has(name) && fsSync.existsSync(`assets/gen/kx_${name}.png`)
// the story stills are baked by scripts/story.mjs from assets/legacy; bake them if they are missing
try {
  await Promise.all([...STORY_ATTRACT, ...STORY_LATE].map((n) => fs.access(`assets/gen/${n}.png`)))
} catch {
  await import('./story.mjs')
}
if (KEYART && !fsSync.existsSync('assets/gen/kx_poster.png')) await import('./keyart.mjs')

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
    define: { 'globalThis.PLAY_LAND_SITE': String(SITE_MODE) },
  })
).outputFiles[0].text

const frame = await fs.readFile('src/frame.html', 'utf8')
// Head links: icons, the manifest and the share card. Link previews (KakaoTalk, X, Facebook) only
// follow absolute URLs, so the tags point at the play land site, where the hub publishes each
// game in its own folder. SITE_URL overrides it for another host; SITE_URL= (empty) leaves the
// share tags relative and og:url out, for a local copy.
const SITE_DEFAULT = 'https://nydad.github.io/play-land/ghost-slugger'
const site = (process.env.SITE_URL ?? SITE_DEFAULT).replace(/\/$/, '')
const abs = (f) => (site ? site + '/' + f : f)
const NAME = '고스트 슬러거 GHOST SLUGGER'
const OG_ALT = '고스트 슬러거 GHOST SLUGGER 로고와 배트를 멘 단비, 붉은 달 아래 서울'
const b64 = async (f, type) => `data:${type};base64,` + (await fs.readFile(f)).toString('base64')
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const head = (inline, desc) =>
  [
    `<link rel="icon" type="image/png" sizes="32x32" href="${inline ? inline.icon32 : 'icon-32.png'}" />`,
    `<link rel="icon" type="image/png" sizes="16x16" href="${inline ? inline.icon16 : 'icon-16.png'}" />`,
    `<link rel="apple-touch-icon" href="${inline ? inline.touch : 'icon-180.png'}" />`,
    inline ? '' : '<link rel="manifest" href="manifest.webmanifest" />',
    '<meta name="application-name" content="고스트 슬러거" />',
    '<meta name="apple-mobile-web-app-title" content="고스트 슬러거" />',
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="color-scheme" content="dark" />',
    site && !inline ? `<link rel="canonical" href="${site}/" />` : '',
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="PLAY LAND" />',
    '<meta property="og:locale" content="ko_KR" />',
    `<meta property="og:title" content="${NAME}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    // og:url must be absolute or absent: a relative one is worse than none
    site && !inline ? `<meta property="og:url" content="${site}/" />` : '',
    inline ? '' : `<meta property="og:image" content="${abs('og.jpg')}" />`,
    inline ? '' : '<meta property="og:image:type" content="image/jpeg" />',
    inline ? '' : '<meta property="og:image:width" content="1200" />',
    inline ? '' : '<meta property="og:image:height" content="630" />',
    inline ? '' : `<meta property="og:image:alt" content="${esc(OG_ALT)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${NAME}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    inline ? '' : `<meta name="twitter:image" content="${abs('og.jpg')}" />`,
    inline ? '' : `<meta name="twitter:image:alt" content="${esc(OG_ALT)}" />`,
  ]
    .filter(Boolean)
    .join('\n    ')
const desc = frame.match(/name="description"\s+content="([^"]*)"/)[1]
const page = (assets, inline) =>
  frame
    .replace('<!--HEAD-->', head(inline, desc))
    .replaceAll('BOOT_ICON', inline ? inline.boot : 'icon-192.png')
    .replace('/*ASSETS*/ {}', JSON.stringify(assets))
    .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))

await fs.rm(DIST, { recursive: true, force: true })
await fs.mkdir(path.join(DIST, 'assets'), { recursive: true })
await fs.mkdir('release', { recursive: true })
const hashed = {},
  inline = {}
let bytes = 0
// backgrounds go out as WebP (about half the bytes, no visible loss on painted plates);
// sprites, fonts and the logo stay lossless PNG. Pixel key art goes out as lossless WebP: lossy
// would smear its flat clusters, and lossless is smaller on them anyway.
const sharp = (await import('sharp')).default
for (const name of images) {
  const px = kx(name)
  let buf = await fs.readFile(`assets/gen/${px ? 'kx_' + name : name}.png`)
  let ext = 'png'
  if (plates.has(name)) {
    buf = await sharp(buf)
      .webp(px || nativeKey.has(name) ? { lossless: true, effort: 6 } : { quality: 85, effort: 6 })
      .toBuffer()
    ext = 'webp'
  }
  bytes += buf.length
  const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)
  const file = `assets/${name}.${h}.${ext}`
  await fs.writeFile(path.join(DIST, file), buf)
  hashed[name] = file
  inline[name] = `data:image/${ext};base64,` + buf.toString('base64')
}
const WEB = [
  'icon-16.png',
  'icon-32.png',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-mask-512.png',
  'og.jpg',
]
for (const f of WEB) await fs.copyFile('assets/gen/' + f, path.join(DIST, f))
await fs.writeFile(
  path.join(DIST, 'manifest.webmanifest'),
  JSON.stringify(
    {
      id: './',
      name: NAME,
      short_name: '고스트 슬러거',
      description: desc,
      lang: 'ko',
      dir: 'ltr',
      categories: ['games'],
      start_url: './',
      scope: './',
      display: 'fullscreen',
      orientation: 'landscape',
      background_color: '#05040e',
      theme_color: '#05040e',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2
  )
)
await fs.writeFile(path.join(DIST, 'index.html'), page(hashed))
const kb = (n) => Math.round(n / 1024) + ' KB'
if (SITE_MODE) {
  // the hub card's banner: the title poster cut to 2:1 with the logo on it, doubled
  // nearest-neighbour so the pixels stay square (hub/index.html shows it as card.webp)
  const poster = `assets/gen/${kx('poster') ? 'kx_poster' : 'poster'}.png`
  const cut = await sharp(poster).extract({ left: 0, top: 0, width: 480, height: 240 }).png().toBuffer()
  const card = await sharp(cut)
    .composite([{ input: 'assets/gen/logo.png', left: 14, top: 22 }])
    .png()
    .toBuffer()
  await sharp(card)
    .resize(960, 480, { kernel: 'nearest' })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(DIST, 'card.webp'))
  console.log(`site: ${DIST} ${kb(js.length)} js · ${images.length} images ${kb(bytes)} · card.webp`)
  process.exit(0)
}
await fs.writeFile(
  'release/GhostSlugger.html',
  page(inline, {
    icon16: await b64('assets/gen/icon-16.png', 'image/png'),
    icon32: await b64('assets/gen/icon-32.png', 'image/png'),
    touch: await b64('assets/gen/icon-180.png', 'image/png'),
    boot: await b64('assets/gen/icon-180.png', 'image/png'),
  })
)
console.log(
  `dist/index.html ${kb(js.length)} js · ${images.length} images ${kb(bytes)} · release/GhostSlugger.html ${kb((await fs.stat('release/GhostSlugger.html')).size)}`
)
