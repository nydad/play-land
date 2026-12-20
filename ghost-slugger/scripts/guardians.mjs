// Match the close-up and the 24px map token to the bosses on the field.
import sharp from 'sharp'
const file = 'assets/dohwa_faces.png'
const { width, height } = await sharp(file).metadata()
const names = ['dueok', 'wolha', 'geumgang', 'oksajang']
for (const [i, name] of names.entries()) {
  const w = Math.floor(width / 2)
  const h = Math.floor(height / 2)
  for (const s of [96, 24]) {
    await sharp(file)
      .extract({ left: (i % 2) * w, top: Math.floor(i / 2) * h, width: w, height: h })
      .resize(s, s)
      .sharpen({ sigma: 0.76 })
      .png({ palette: true, colors: s === 96 ? 58 : 32, dither: 0 })
      .toFile('assets/gen/face_' + name + (s === 24 ? '_map' : '') + '.png')
  }
}
