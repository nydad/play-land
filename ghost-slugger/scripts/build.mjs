import { build } from 'esbuild'
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { stages } from '../src/content.js'
const base = async (f) => (await fs.readFile(f)).toString('base64')
await Promise.all(['.cache', 'release'].map((d) => fs.mkdir(d, { recursive: true })))
const files = {}
for (const name of [
  'highway',
  'bikes',
  'switchback',
  'sideways',
  'wardens',
  'wards',
  'poster',
  'reactions',
  'visitors',
  'nightmap',
  'story1',
  'story2',
  'story3',
  'portraits',
  'throws',
  'east',
  'south',
  'north',
  'detour',
  'storm',
  'hitposes',
  'dawn',
  'cages',
  'harbor',
  'altar',
  ...stages.map((s) => s[0]),
  'hero',
  'jin',
  'foes',
  'lords',
  'items',
]) {
  const file = 'assets/' + name + '.png',
    dest = '.cache/' + name + '.webp'
  if ((await fs.stat(dest).catch(() => ({ mtimeMs: 0 }))).mtimeMs < (await fs.stat(file)).mtimeMs) {
    await sharp(file)
      .webp({ quality: name === 'poster' ? 94 : 91, alphaQuality: 98, effort: 5 })
      .toFile(dest)
  }
  files[name] = 'data:image/webp;base64,' + (await base(dest))
}
const js = (
  await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    minify: true,
    charset: 'utf8',
    target: 'es2021',
  })
).outputFiles[0].text
const html = (await fs.readFile('src/frame.html', 'utf8'))
  .replace('@@TITLE@@', await base('assets/BlackHanSans-Regular.ttf'))
  .replace('@@PIXEL@@', await base('node_modules/galmuri/dist/Galmuri11-Bold.woff2'))
  .replace(
    '@@LICENSES@@',
    (
      await Promise.all(['BlackHanSans.txt', 'Galmuri.md'].map((k) => fs.readFile('licenses/' + k, 'utf8')))
    ).join('\n')
  )
  .replace('@@SCRIPT@@', () => 'const ART=' + JSON.stringify(files) + ';' + js)
await fs.writeFile('release/GhostSlugger.html', html)
console.log('GhostSlugger.html  ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
