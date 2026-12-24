// 웹 주소를 보냈을 때 함께 뜨는 표지(card.webp)를 게임의 시작 화면에서 찍는다. 시작 화면이나 그림이 바뀌면 다시 돌린다.
//   node tools/card.mjs [저장할 곳=card.webp]
import { statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch, serve } from '../tests/browser.mjs'
import { root } from '../build/web.mjs'

const out = process.argv[2] ? resolve(process.argv[2]) : join(root, 'card.webp')
const server = await serve(),
  browser = await launch()
try {
  // 보통 560×280 쯤으로 줄어서 나온다. 두 배로 찍어 선명하게 둔다.
  const page = await browser.newPage({ viewport: { width: 1120, height: 560 }, reducedMotion: 'reduce' })
  await page.goto(server.url)
  await page.waitForFunction('Object.values(gallery).every((x) => x.naturalWidth > 0)')
  await page.evaluate('document.fonts.ready')
  await page.addStyleTag({ content: '.st-menu, .st-post, #nav, #foot { visibility: hidden !important }' })
  await page.waitForTimeout(1200)
  const png = (await page.screenshot()).toString('base64')
  // 브라우저가 가진 webp 압축을 그대로 쓴다.
  const webp = await page.evaluate(async (data) => {
    const picture = new Image()
    picture.src = 'data:image/png;base64,' + data
    await picture.decode()
    const c = document.createElement('canvas')
    c.width = picture.width
    c.height = picture.height
    c.getContext('2d').drawImage(picture, 0, 0)
    return c.toDataURL('image/webp', 0.9).split(',')[1]
  }, png)
  writeFileSync(out, Buffer.from(webp, 'base64'))
  console.log(`${out} ${(statSync(out).size / 1024).toFixed(0)}KB`)
} finally {
  await browser.close()
  server.close()
}
