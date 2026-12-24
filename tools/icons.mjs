// 홈 화면과 앱의 아이콘을 만든다. 엄마와 아빠가 학사모를 받쳐 든 그림(store/art/icon-front.webp) 뒤에 하늘과 벚꽃을, 앞에 표지판을 도트로 얹는다.
//   node tools/icons.mjs [저장할 폴더=game/icons]
//     icon-48.png, icon-192.png, icon-512.png  모서리를 둥글린 판. 48 은 브라우저 탭에 쓴다
//     maskable-192.png, maskable-512.png    안드로이드가 제 모양으로 오려 쓰는 판. 볼 것은 가운데 80% 안에 둔다
//     apple-touch-icon.png                  아이폰용 180. 모서리는 아이폰이 둥글린다
//   --app 을 주면 스토어에 올릴 앱의 것만 만든다(app_icons.mjs 가 부른다)
//     full.png(네모), mask.png(동그라미), front.png(사람과 표지판), sky.png(바탕). 뒤의 둘은 안드로이드가 따로 움직이는 두 겹이다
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
  await document.fonts.load('700 12px Gal', '1회차')
  // 도트 판. 매끈하게 그린 모양을 칸으로 바꾼다.
  const dots = (g, w, h, color, path) => {
    const c = make(w, h),
      p = c.getContext('2d')
    p.fillStyle = p.strokeStyle = '#fff'
    p.lineJoin = 'round'
    path(p)
    const d = p.getImageData(0, 0, w, h).data
    g.fillStyle = color
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) g.fillRect(x, y, 1, 1)
  }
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
    const petal = (x, y, r, turn = 0) => {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2 + turn
        for (const [color, far, size] of [['#f58fb2', r * 0.62, r * 0.52], ['#ffc4d8', r * 0.6, r * 0.38]])
          dots(p, n, n, color, (k) => {
            k.beginPath()
            k.arc(x + Math.cos(a) * far, y + Math.sin(a) * far, size, 0, 7)
            k.fill()
          })
      }
      p.fillStyle = '#ffd34f'
      p.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3)
    }
    petal(15, 24, 11)
    petal(114, 50, 9, 0.4)
    petal(11, 66, 7, 0.9)
    petal(100, 12, 6, 0.2)
    g.drawImage(c, 0, 0, S, S)
  }
  function sign() {
    const w = 92,
      h = 34,
      c = make(w, h),
      g = c.getContext('2d'),
      plate = (color, m, r, low = 0) =>
        dots(g, w, h, color, (p) => {
          p.beginPath()
          p.roundRect(m, m, w - m * 2, h - m * 2 - low, r)
          p.fill()
        })
    plate('#241634', 0, 7)
    plate('#0f4a44', 2, 5)
    plate('#1f7a6c', 2, 5, 2)
    plate('#f2fff8', 4, 4, 1)
    plate('#1b6b60', 6, 3, 1)
    const t = make(60, 16),
      p = t.getContext('2d')
    p.font = '700 12px Gal'
    p.fillText('1회차', 0, 12)
    const d = p.getImageData(0, 0, 60, 16).data,
      on = (x, y) => x >= 0 && y >= 0 && x < 60 && y < 16 && d[(y * 60 + x) * 4 + 3] > 120
    let [x0, x1, y0, y1] = [60, 0, 16, 0]
    for (let y = 0; y < 16; y++) for (let x = 0; x < 60; x++) if (on(x, y)) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)]
    const k = 2,
      left = Math.round((w - (x1 - x0 + 1) * k) / 2),
      top = Math.round((h - 1 - (y1 - y0 + 1) * k) / 2)
    for (const [color, off] of [['#0f4a44', 1], ['#ffffff', 0]]) {
      g.fillStyle = color
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (on(x, y)) g.fillRect(left + (x - x0) * k + off, top + (y - y0) * k + off, k, k)
    }
    return c
  }
  // 판마다 [사람 그림의 너비, 표지판의 위 끝, 표지판의 도트 크기].
  // 오려 쓰는 판은 학사모 꼭대기와 표지판의 모서리까지 동그라미 안에 들어가야 한다.
  const looks = { round: [719, 376, 3.5], full: [719, 376, 3.5], mask: [650, 332, 2.5], front: [512, 316, 2] }
  function face(kind) {
    const c = make(S),
      g = c.getContext('2d')
    if (kind !== 'front') sky(g)
    if (kind === 'sky') return c
    const [size, top, dot] = looks[kind],
      board = sign()
    // 어깨는 판 밖으로 나가야 떠 있는 것처럼 보이지 않는다.
    g.imageSmoothingQuality = 'high'
    g.drawImage(people, (S - size) / 2, (S - size) / 2, size, size)
    g.imageSmoothingEnabled = false
    g.drawImage(board, Math.round((S - board.width * dot) / 2), top, board.width * dot, board.height * dot)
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
