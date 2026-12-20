// Each pass is one orthographic floor. Preserve the lights on the sides,
// give the playable strip the same width in all six locations, and leave
// enough bleed on both sides for the full camera recoil.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('assets/gen', { recursive: true })
const widths = [
  [117, 395],
  [92, 424],
  [99, 422],
  [116, 401],
  [144, 379],
  [116, 389],
]
for (const [stage, [a, b]] of widths.entries()) {
  const atlas = sharp('assets/steps_' + (stage < 3 ? 'a' : 'b') + '.png')
  const base = (stage % 3) * 512
  const src = [2, a, b, 510],
    dst = [0, 66, 438, 504]
  const bands = []
  for (let i = 0; i < 3; i++) {
    const input = await atlas
      .clone()
      .extract({ left: base + src[i], top: 2, width: src[i + 1] - src[i], height: 1020 })
      .resize(dst[i + 1] - dst[i], 896, { fit: 'fill' })
      .modulate({ brightness: i === 1 ? 0.82 : 0.9 })
      .sharpen({ sigma: 0.7, m1: 0.5, m2: 0.85 })
      .png()
      .toBuffer()
    bands.push({ input, top: 0, left: dst[i] })
  }
  await sharp({ create: { width: 504, height: 896, channels: 3, background: '#161227' } })
    .composite(bands)
    .png({ palette: true, colours: 220, dither: 0.25, effort: 9 })
    .toFile('assets/gen/steps' + stage + '.png')
}
