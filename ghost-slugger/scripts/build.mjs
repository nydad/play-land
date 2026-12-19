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
const { STAGES } = await import('../src/data/stages.js')
const { ENEMIES } = await import('../src/data/enemies.js')
const { CHARACTERS } = await import('../src/data/characters.js')

// only the images the game actually draws
// stage plates in play order first, so they stream in the order the run needs them
const plates = new Set(['poster', 'nightmap'])
for (const s of STAGES) {
  for (const p of s.plates) plates.add(p)
  plates.add(s.bossPlate)
}
for (const p of ['dawn', 'ballpark', 'arcade', 'temple']) plates.add(p)
const images = ['sprites', 'logo', 'font_s', 'font_m', 'font_l', 'font_xl', ...plates]
for (const e of Object.values(ENEMIES)) if (e.face) images.push(e.face)
for (const c of Object.values(CHARACTERS)) images.push(c.face)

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
const page = (assets) =>
  frame
    .replace('/*ASSETS*/ {}', JSON.stringify(assets))
    .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))

await fs.rm('dist', { recursive: true, force: true })
await fs.mkdir('dist/assets', { recursive: true })
await fs.mkdir('release', { recursive: true })
const hashed = {},
  inline = {}
let bytes = 0
for (const name of images) {
  const buf = await fs.readFile(`assets/gen/${name}.png`)
  bytes += buf.length
  const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)
  const file = `assets/${name}.${h}.png`
  await fs.writeFile('dist/' + file, buf)
  hashed[name] = file
  inline[name] = 'data:image/png;base64,' + buf.toString('base64')
}
await fs.writeFile('dist/index.html', page(hashed))
await fs.writeFile('release/GhostSlugger.html', page(inline))
const kb = (n) => Math.round(n / 1024) + ' KB'
console.log(
  `dist/index.html ${kb(js.length)} js · ${images.length} images ${kb(bytes)} · release/GhostSlugger.html ${kb((await fs.stat('release/GhostSlugger.html')).size)}`
)
