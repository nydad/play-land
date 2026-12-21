// Facades use screen pixels and include their own stairs. Keep their
// feet on the same street curb when the camera rounds a corner.
import sharp from 'sharp'
import { graft } from './bank.mjs'
import { GATE, clearZigzag, paperStrip } from './paper.mjs'
const plain = await sharp('assets/thresholds.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const box = 362,
  w = 144,
  h = 118
const topRow = [29, 49, 37, 42, 55, 42, 30, 23, 40, 15, 22, 18]
const bottomRow = [350, 351, 351, 351, 332, 332, 334, 334, 335, 337, 337, 337]
async function facades(sheet) {
  const gates = []
  for (let n = 0; n < 12; n++) {
    const i = n % 4,
      j = Math.floor(n / 4)
    const input = await sharp(sheet, { raw: plain.info })
      .extract({ left: i * box, top: j * box + topRow[n], width: box, height: bottomRow[n] - topRow[n] })
      .resize(w, h, { fit: 'contain', position: 'bottom', background: '#00000000' })
      .sharpen({ sigma: 0.69 })
      .png()
      .toBuffer()
    gates.push({ input, left: w * i, top: h * j })
  }
  const { data, info } = await sharp({
    create: { width: w * 4, height: h * 3, channels: 4, background: '#00000000' },
  })
    .composite(gates)
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] >= 130 ? 255 : 0
  return sharp(data, { raw: info })
}
// the stone gate's rope carries plain strips of paper
const image = { w: plain.info.width, h: plain.info.height, d: Buffer.from(plain.data) }
for (const { box, strip } of GATE) {
  clearZigzag(image, box, { ch: 4, dark: [2, 2, 3] })
  paperStrip(image, { ...strip, ch: 4 })
}
const png = { palette: true, colours: 224, dither: 0 }
await (await graft(await facades(plain.data), await facades(image.d), png)).toFile('assets/gen/entries.png')
