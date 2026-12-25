// 홈 화면과 앱의 아이콘을 만든다. 책가방을 멘 초등학생 그림(store/art/icon-front.webp, 게임의 cheer.webp 첫 칸) 뒤에 하늘을 도트로 깐다.
//   node tools/icons.mjs [저장할 폴더=game/icons]
//     icon-48.png, icon-192.png, icon-512.png  모서리를 둥글린 판. 48 은 브라우저 탭에 쓴다
//     maskable-192.png, maskable-512.png    안드로이드가 제 모양으로 오려 쓰는 판. 볼 것은 가운데 80% 안에 둔다
//     apple-touch-icon.png                  아이폰용 180. 모서리는 아이폰이 둥글린다
//   --app 을 주면 스토어에 올릴 앱의 것만 만든다(app_icons.mjs 가 부른다)
//     full.png(네모), mask.png(동그라미), front.png(사람), sky.png(바탕). 뒤의 둘은 안드로이드가 따로 움직이는 두 겹이다
//   --look 파일 을 주면 48px 로 줄인 모습까지 나란히 찍어 준다
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch, serve } from '../tests/browser.mjs'
import { home, root } from '../build/web.mjs'

const args = process.argv.slice(2),
  at = args.indexOf('--look'),
  look = at >= 0 ? resolve(args.splice(at, 2)[1]) : '',
  forApp = args.includes('--app') && !!args.splice(args.indexOf('--app'), 1),
  out = args[0] ? resolve(args[0]) : join(root, 'icons')
const front = 'data:image/webp;base64,' + readFileSync(join(home, 'store/art/icon-front.webp')).toString('base64')
const list = forApp ? [['full.png', 512, 'full'], ['mask.png', 512, 'mask'], ['front.png', 512, 'front'], ['sky.png', 512, 'sky']] : [
  ['icon-512.png', 512, 'round'],
  ['icon-192.png', 192, 'round'],
  ['icon-48.png', 48, 'round'],
  ['maskable-512.png', 512, 'mask'],
  ['maskable-192.png', 192, 'mask'],
  ['apple-touch-icon.png', 180, 'full'],
]
// 페이지 안에서 돈다. 512 로 한 번 그리고 줄인다. 도트 하나는 4px 이다.
async function draw([list, look, front]) {
  const S = 512,
    D = 4,
    make = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const people = new Image()
  people.src = front
  await people.decode()
  function sky(g) {
    const n = S / D,
      c = make(n),
      p = c.getContext('2d'),
      bands = ['#4fb4ee', '#68c3f3', '#86d3f7', '#a9e2fa', '#cdf0fc']
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const t = Math.min(3.99, Math.max(0, (1 - Math.hypot(x - n / 2, y - n * 0.56) / (n * 0.66)) * 4.4)),
          i = Math.floor(t)
        p.fillStyle = bands[t - i > ((x + y) % 2) * 0.5 + 0.25 ? i + 1 : i]
        p.fillRect(x, y, 1, 1)
      }
    g.drawImage(c, 0, 0, S, S)
  }
  // 그림은 안드로이드의 108dp 판에 맞춰 두었고 볼 것은 가운데 3분의 2에 있다. 판마다 그림을 놓는 너비를 적는다.
  const looks = { round: 768, full: 768, mask: 614, front: 512 }
  function face(kind) {
    const c = make(S),
      g = c.getContext('2d')
    if (kind !== 'front') sky(g)
    if (kind === 'sky') return c
    const size = looks[kind]
    // 어깨는 판 밖으로 나가야 떠 있는 것처럼 보이지 않는다.
    g.imageSmoothingQuality = 'high'
    g.drawImage(people, (S - size) / 2, (S - size) / 2, size, size)
    if (kind !== 'round') return c
    const o = make(S),
      p = o.getContext('2d')
    p.beginPath()
    p.roundRect(8, 8, S - 16, S - 16, 104)
    p.fill()
    p.globalCompositeOperation = 'source-in'
    p.drawImage(c, 0, 0)
    p.globalCompositeOperation = 'source-over'
    p.lineWidth = 12
    p.strokeStyle = '#2a1b33'
    p.stroke()
    return o
  }
  const shrink = (c, size) => {
    // 한 번에 줄이면 도트가 이지러진다. 반씩 줄인다.
    while (c.width > size * 2) c = shrink1(c, Math.ceil(c.width / 2))
    return shrink1(c, size)
  }
  const shrink1 = (c, size) => {
    const o = make(size),
      g = o.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(c, 0, 0, size, size)
    return o
  }
  // 눈으로는 모를 만큼만 색을 줄여 파일을 작게 한다.
  const fewer = (c) => {
    const g = c.getContext('2d'),
      d = g.getImageData(0, 0, c.width, c.height)
    for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] = Math.min(255, Math.round(d.data[i] / 10) * 10)
    g.putImageData(d, 0, 0)
    return c
  }
  const files = list.map(([name, size, kind]) => [name, fewer(shrink(face(kind), size)).toDataURL('image/png').split(',')[1]])
  let sheet = null
  if (look) {
    const c = make(1500, 540),
      g = c.getContext('2d')
    g.fillStyle = '#c9d3dc'
    g.fillRect(0, 0, 1500, 540)
    g.drawImage(face('round'), 10, 10)
    const m = make(S),
      p = m.getContext('2d')
    p.arc(S / 2, S / 2, S * 0.4, 0, 7)
    p.fill()
    p.globalCompositeOperation = 'source-in'
    p.drawImage(face('mask'), 0, 0)
    g.drawImage(m, 480, 10)
    const f = make(S),
      q = f.getContext('2d')
    q.roundRect(0, 0, S, S, 114)
    q.fill()
    q.globalCompositeOperation = 'source-in'
    q.drawImage(face('full'), 0, 0)
    g.drawImage(f, 960, 10, 300, 300)
    ;[120, 60, 48].forEach((size, i) => {
      g.drawImage(shrink(f, size), 960 + i * 140, 350)
      const crop = make(S * 0.8)
      crop.getContext('2d').drawImage(m, -S * 0.1, -S * 0.1)
      g.drawImage(shrink(crop, size), 1290, 20 + i * 130)
    })
    sheet = c.toDataURL('image/png').split(',')[1]
  }
  return { files, sheet }
}

const server = await serve(),
  browser = await launch()
try {
  const page = await browser.newPage()
  // 게임은 띄우지 않고 글꼴과 그림만 쓴다.
  await page.route('**/*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto(server.url)
  const { files, sheet } = await page.evaluate(draw, [list, !!look, front])
  mkdirSync(out, { recursive: true })
  for (const [name, data] of files) {
    writeFileSync(join(out, name), Buffer.from(data, 'base64'))
    console.log(`${name} ${(statSync(join(out, name)).size / 1024).toFixed(0)}KB`)
  }
  if (sheet) writeFileSync(look, Buffer.from(sheet, 'base64'))
} finally {
  await browser.close()
  server.close()
}
