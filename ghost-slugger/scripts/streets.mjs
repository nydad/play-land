// Bake original district vistas and fighting surfaces to small indexed
// PNGs. The three banks and the floor can move at independent speeds.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { graft } from './bank.mjs'
import { POSTS, clearZigzag, paperStrip } from './paper.mjs'
await mkdir('assets/gen', { recursive: true })
async function strips(file, name, edges, width, height, colors = 256, repair = null) {
  const png = { palette: true, colours: colors, dither: 0.35, effort: 9 }
  const plain = sharp('assets/' + file + '.png')
  const plate = await banks(plain, edges, width, height)
  const out = repair
    ? await graft(plate, await banks(await repair(plain), edges, width, height), png)
    : plate.png(png)
  await out.toFile('assets/gen/' + name + '.png')
}
async function banks(source, edges, width, height) {
  const meta = await source.metadata()
  const slices = []
  for (const [i, [top, bottom]] of edges.entries()) {
    const input = await source
      .clone()
      .extract({ left: 0, top, width: meta.width, height: bottom - top })
      .resize(width, height, { fit: 'fill', kernel: 'lanczos3' })
      .modulate({ brightness: 1, saturation: 1.08 })
      .sharpen({ sigma: 0.65, m1: 0.45, m2: 0.85 })
      .png()
      .toBuffer()
    slices.push({ input, top: i * height, left: 0 })
  }
  return sharp({
    create: { width, height: edges.length * height, channels: 3, background: '#10091c' },
  }).composite(slices)
}
// STAGE 1's village posts wear a geumjul: the paper on their ropes hangs straight
async function geumjul(source) {
  const { data, info } = await source.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const image = { w: info.width, h: info.height, d: data }
  for (const { box, dy } of POSTS) clearZigzag(image, box, { dy })
  for (const { strip } of POSTS) paperStrip(image, strip)
  return sharp(data, { raw: info })
}
await strips(
  'avenue_1',
  'vista0',
  [
    [66, 448],
    [465, 915],
    [1036, 1446],
  ],
  600,
  150,
  256,
  geumjul
)
for (let n = 2; n <= 6; n++)
  await strips(
    'avenue_' + n,
    'vista' + (n - 1),
    [
      [0, 357],
      [365, 719],
      [727, 1085],
    ],
    600,
    150
  )
await strips(
  'floors_a',
  'road0',
  [
    [2, 309],
    [313, 624],
    [630, 928],
    [937, 1252],
  ],
  512,
  128,
  168
)
await strips(
  'floors_b',
  'road1',
  [
    [0, 311],
    [315, 625],
    [629, 939],
    [943, 1252],
  ],
  512,
  128,
  168
)
