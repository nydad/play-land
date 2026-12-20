// Each pass is one orthographic floor. Preserve the lights on the sides,
// give the playable strip the same width across the twelve passages, and leave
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
  [118, 410], // tiled lantern alley
  [89, 425], // left-field gates
  [118, 415], // moonlit current
  [102, 415], // lift shaft
  [109, 396], // mossy trail
  [52, 459], // freight platform
]
for (const [stage, [a, b]] of widths.entries()) {
  const atlas = sharp('assets/steps_' + 'abcd'[Math.floor(stage / 3)] + '.png')
  const base = (stage % 3) * 512
  const src = [2, a, b, 510],
    dst = [0, 66, 438, 504]
  const bands = []
  const deck = stage === 11
  const height = deck ? 116 : 896
  for (let i = 0; i < 3; i++) {
    const input = await atlas
      .clone()
      .extract({
        left: base + src[i],
        top: deck ? 324 : 2,
        width: src[i + 1] - src[i],
        height: deck ? 132 : 1020,
      })
      .resize(dst[i + 1] - dst[i], height, { fit: 'fill' })
      .modulate({ brightness: i === 1 ? 0.82 : 0.9 })
      .sharpen({ sigma: 0.7, m1: 0.5, m2: 0.85 })
      .png()
      .toBuffer()
    bands.push({ input, top: 0, left: dst[i] })
  }
  await sharp({ create: { width: 504, height, channels: 3, background: '#161227' } })
    .composite(bands)
    .png({ palette: true, colours: 220, dither: 0.25, effort: 9 })
    .toFile('assets/gen/steps' + stage + '.png')
}

// The city on the sides moves independently from the train below
// the player's feet. Store both at the same scale in a single plate.
await sharp('assets/steps_roof.png')
  .resize(504, 756)
  .modulate({ brightness: 0.81 })
  .sharpen({ sigma: 0.64 })
  .png({ palette: true, colours: 220, dither: 0.18, effort: 9 })
  .toFile('assets/gen/steps12.png')
