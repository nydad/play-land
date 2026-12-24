// 홈 화면에 붙일 아이콘을 만든다. 게임에 있는 초5 아이 그림(assets/kids.webp)에 로고의 학사모와 표지판을 도트로 얹는다.
//   node tools/icons.mjs [저장할 폴더=icons]
//     icon-48.png, icon-192.png, icon-512.png  모서리를 둥글린 판. 48 은 브라우저 탭에 쓴다
//     maskable-192.png, maskable-512.png    안드로이드가 제 모양으로 오려 쓰는 판. 볼 것은 가운데 80% 안에 둔다
//     apple-touch-icon.png                  아이폰용 180. 모서리는 아이폰이 둥글린다
//   --app 을 주면 스토어에 올릴 앱의 아이콘으로 엄마와 아빠를 그린 full.png, mask.png 만 만든다(app_icons.mjs 가 부른다)
//   store/art/icon-front.webp(엄마, 아빠, 학사모)가 있으면 그것을 쓰고, 안드로이드가 따로 움직이는 두 겹 front.png(사람과 표지판), sky.png(바탕)도 만든다
//   --look 파일 을 주면 60px 로 줄인 모습까지 나란히 찍어 준다
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch, serve } from '../tests/browser.mjs'
import { home, root } from '../build/web.mjs'

const args = process.argv.slice(2),
  at = args.indexOf('--look'),
  look = at >= 0 ? resolve(args.splice(at, 2)[1]) : '',
  // 아이 얼굴만 있는 그림은 스토어가 어린이용 앱으로 볼 수 있다.
  forApp = args.includes('--app') && !!args.splice(args.indexOf('--app'), 1),
  out = args[0] ? resolve(args[0]) : join(root, 'icons')
const drawn = join(home, 'store/art/icon-front.webp'),
  front = forApp && existsSync(drawn) ? 'data:image/webp;base64,' + readFileSync(drawn).toString('base64') : ''
const list = forApp ? [['full.png', 512, 'full'], ['mask.png', 512, 'mask'], ...(front ? [['front.png', 512, 'front'], ['sky.png', 512, 'sky']] : [])] : [
  ['icon-512.png', 512, 'round'],
  ['icon-192.png', 192, 'round'],
  ['icon-48.png', 48, 'round'],
  ['maskable-512.png', 512, 'mask'],
  ['maskable-192.png', 192, 'mask'],
  ['apple-touch-icon.png', 180, 'full'],
]
// 페이지 안에서 돈다. 512 로 한 번 그리고 줄인다. 도트 하나는 4px 이다.
async function draw([list, look, forApp, front]) {
  const S = 512,
    D = 4,
    make = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const kids = new Image()
  kids.src = 'assets/kids.webp'
  await kids.decode()
  const family = new Image()
  family.src = 'assets/family.webp'
  await family.decode()
  const people = new Image()
  if (front) {
    people.src = front
    await people.decode()
  }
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
  const poly = (points, wide = 0) => (p) => {
    p.beginPath()
    points.split(' ').forEach((v) => p.lineTo(...v.split(',').map(Number)))
    p.closePath()
    p.fill()
    if (wide) {
      p.lineWidth = wide
      p.stroke()
    }
  }
  // 어두운 테두리를 두른다.
  const rim = (c, far = 1, color = '#241634') => {
    const o = make(c.width, c.height),
      g = o.getContext('2d')
    for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) if (x * x + y * y <= far * far + 0.5) g.drawImage(c, x, y)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = color
    g.fillRect(0, 0, c.width, c.height)
    g.globalCompositeOperation = 'source-over'
    g.drawImage(c, 0, 0)
    return o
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
  function kid(g, scale, x, y) {
    const w = kids.naturalWidth / 4,
      h = kids.naturalHeight / 2,
      c = make(w - 6, h - 5)
    c.getContext('2d').drawImage(kids, 3, 4, w - 6, h - 5, 0, 0, w - 6, h - 5)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    g.drawImage(c, x, y, c.width * scale, c.height * scale)
  }
  // 마주 보는 엄마와 아빠. 어깨 아래로는 옷 색을 판 밖까지 채운다.
  function parents(g, k, z) {
    const w = family.naturalWidth / 4,
      h = family.naturalHeight / 2
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    for (const [cell, x, y, size, flip] of [[2, 206, -6, 0.98, true], [0, -122, 10, 1, false]]) {
      const c = make(w - 8, h - 8),
        p = c.getContext('2d')
      if (flip) {
        p.translate(c.width, 0)
        p.scale(-1, 1)
      }
      p.drawImage(family, cell * w + 4, 4, w - 8, h - 8, 0, 0, c.width, c.height)
      const low = c.height - 24,
        [left, top, wide] = [z + x * k, z + y * k, c.width * size * k]
      g.drawImage(c, 0, 0, c.width, low, left, top, wide, low * size * k)
      g.fillStyle = flip ? '#507876' : '#a0574b'
      g.fillRect(flip ? S / 2 : 0, top + low * size * k, S / 2, S)
    }
  }
  function cap() {
    const c = make(84, 60),
      g = c.getContext('2d'),
      put = (color, points, wide) => dots(g, 84, 60, color, (p) => {
        p.translate(42, 28)
        p.rotate(-0.1)
        p.translate(-42, -28)
        poly(points, wide)(p)
      })
    put('#2f2553', '22,27 62,27 60,45 24,45', 3)
    put('#4b3d7c', '22,27 42,27 41,44 24,44', 2)
    put('#241b45', '4,22 42,37 80,22 42,8', 3)
    put('#5b4a94', '4,19 42,34 80,19 42,5', 2)
    put('#7a69b8', '8,19 42,7 58,12 24,25')
    put('#a89adf', '5,18.4 42,5 45,6 8,19.6')
    put('#d9912c', '42,20 12,26 12,28.6 43,22.6', 1)
    put('#ffd34f', '42,18.6 12,24.6 12,27 43,21', 1)
    put('#ffd34f', '10.4,26 14.4,26 14.4,42 10.4,42')
    put('#ffd34f', '8,41 17,41 17,45 8,45')
    put('#f59a3a', '8,45 17,45 18.4,55 6.6,55')
    put('#d9702a', '11.6,46 13.4,46 13.4,55 11.6,55')
    return rim(c)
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
  function face(kind) {
    const c = make(S),
      g = c.getContext('2d')
    if (kind !== 'front') sky(g)
    if (kind === 'sky') return c
    // 오려 쓰는 판은 가운데로 모은다.
    const k = { mask: 0.8, front: 0.548 }[kind] || 1,
      z = (S * (1 - k)) / 2,
      scale = 1.3 * k,
      put = (part, x, y, dot) => {
        g.imageSmoothingEnabled = false
        g.drawImage(part, Math.round(z + x * k), Math.round(z + y * k), part.width * dot * k, part.height * dot * k)
      }
    // 어깨 아래는 판 밖으로 나가야 떠 있는 것처럼 보이지 않는다.
    if (front) {
      // 두 얼굴과 학사모가 든 지름 620 동그라미를 판의 85%로 맞춘다. 따로 움직이는 겹은 판이 108dp 라 그대로 채운다.
      const size = kind === 'front' ? S : 719
      g.imageSmoothingQuality = 'high'
      g.drawImage(people, (S - size) / 2, (S - size) / 2, size, size)
    } else if (forApp) {
      parents(g, k, z)
      kid(g, 0.72 * k, z + 104 * k, z + 152 * k)
      put(cap(), 178, 120, 1.9)
    }
    else {
      kid(g, scale, z - 36 * k, z + 34 * k)
      put(cap(), 100, -12, 3.4)
    }
    put(sign(), 90, forApp ? 384 : 402, 3.6)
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
  const { files, sheet } = await page.evaluate(draw, [list, !!look, forApp, front])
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
