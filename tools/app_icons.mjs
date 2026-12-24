// 앱 아이콘과 시작 그림을 게임 그림으로 만든다. 아이콘 그리개는 tools/icons.mjs 이고 앱에는 부모가 가운데 있는 그림을 쓴다. 그림이 바뀌었을 때만 돌린다.
//   node tools/app_icons.mjs
//     android  mipmap-xxxhdpi/ic_launcher_picture.webp  적응형 아이콘 108dp. 휴대폰이 가운데 72dp 를 제 모양으로 오린다
//              store/art/icon-front.webp 가 있으면 사람과 바탕을 두 겹으로 나눠 ic_launcher_sky.webp 도 만들고 ic_launcher.xml 을 고친다
//              drawable-xxxhdpi/splash_icon.webp        시작 그림 288dp. 가운데 동그라미 192dp 만 보인다
//     ios      AppIcon-512@2x.png, splash-2732x2732*.png
//     store    icon-512.png(구글 플레이), icon-1024.png(앱스토어)
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { home } from '../build/web.mjs'
import { launch } from '../tests/browser.mjs'

const temp = mkdtempSync(join(tmpdir(), 'hakbumo-icon-'))
if (spawnSync(process.execPath, [join(home, 'tools/icons.mjs'), '--app', temp], { stdio: 'inherit' }).status) throw Error('아이콘을 그리지 못했다.')
const uri = (name) => 'data:image/png;base64,' + readFileSync(join(temp, name)).toString('base64')

// 페이지 안에서 돈다.
async function draw([full, mask, front, sky]) {
  const load = async (src) => {
    const i = new Image()
    i.src = src
    await i.decode()
    return i
  }
  const make = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const [f, m] = [await load(full), await load(mask)]
  // 가운데에 그림을 놓고, 남는 가장자리는 그림의 맨 끝 줄을 늘여 채운다. 흔들릴 때나 보이는 자리다.
  const spread = (size, inner, m) => {
    const c = make(size),
      g = c.getContext('2d'),
      at = Math.round((size - inner) / 2),
      far = size - at - inner
    g.imageSmoothingQuality = 'high'
    g.drawImage(m, at, at, inner, inner)
    g.imageSmoothingEnabled = false
    g.drawImage(c, at, at, inner, 1, at, 0, inner, at)
    g.drawImage(c, at, at + inner - 1, inner, 1, at, at + inner, inner, far)
    g.drawImage(c, at, 0, 1, size, 0, 0, at, size)
    g.drawImage(c, at + inner - 1, 0, 1, size, at + inner, 0, far, size)
    return c
  }
  // 휴대폰은 가운데 72dp 를 보여 준다. 표지판이 동그라미에 잘리지 않게 그림을 74dp 로 놓는다.
  // 사람이 따로 온 그림이면 바탕과 사람을 두 겹으로 낸다. 휴대폰을 기울이면 두 겹이 조금 다르게 움직인다.
  const two = front && { sky: spread(432, 296, await load(sky)), front: make(432) }
  if (two) {
    const g = two.front.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(await load(front), 0, 0, 432, 432)
  }
  const icon = two ? make(432) : spread(432, 296, m),
    splash = spread(1152, 789, m)
  if (two) for (const c of [two.sky, two.front]) icon.getContext('2d').drawImage(c, 0, 0)
  const twice = (n) => {
    const c = make(n),
      g = c.getContext('2d')
    g.imageSmoothingEnabled = n > 1024
    g.imageSmoothingQuality = 'high'
    g.drawImage(f, 0, 0, n, n)
    return c
  }
  const night = make(2732),
    n = night.getContext('2d')
  n.fillStyle = '#262340'
  n.fillRect(0, 0, 2732, 2732)
  n.beginPath()
  n.roundRect(1066, 1066, 600, 600, 130)
  n.save()
  n.clip()
  n.imageSmoothingQuality = 'high'
  n.drawImage(f, 1066, 1066, 600, 600)
  n.restore()
  const look = make(980, 300),
    l = look.getContext('2d')
  l.fillStyle = '#c9d3dc'
  l.fillRect(0, 0, 980, 300)
  // 동그라미, 둥근 네모, 네모, 시작 그림
  for (const [i, r] of [140, 80, 40].entries()) {
    l.save()
    l.beginPath()
    l.roundRect(10 + i * 240, 10, 230, 230, r)
    l.clip()
    l.drawImage(icon, 72, 72, 288, 288, 10 + i * 240, 10, 230, 230)
    l.restore()
  }
  l.fillStyle = '#262340'
  l.fillRect(730, 10, 240, 280)
  l.save()
  l.beginPath()
  l.arc(850, 150, 90, 0, 7)
  l.clip()
  l.drawImage(splash, 192, 192, 768, 768, 760, 60, 180, 180)
  l.restore()
  const out = (c, type = 'image/png', q) => c.toDataURL(type, q).split(',')[1]
  // 투명한 칸을 뺀 점들. 애플은 투명한 칸이 있는 아이콘을 받지 않는다.
  const dots = (c) => {
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
    let text = ''
    for (let i = 0; i < data.length; i += 4) text += String.fromCharCode(data[i], data[i + 1], data[i + 2])
    return btoa(text)
  }
  return {
    icon: out(two ? two.front : icon, 'image/webp', 0.94),
    sky: two ? out(two.sky, 'image/webp', 0.94) : '',
    splash: out(splash, 'image/webp', 0.9),
    store: dots(twice(512)),
    apple: dots(twice(1024)),
    night: out(night),
    look: out(look),
  }
}
// 점들을 색 세 칸짜리 PNG 로 적는다.
function solid(rgb) {
  const n = Math.sqrt(rgb.length / 3),
    rows = Buffer.alloc((n * 3 + 1) * n),
    part = (type, body) => {
      const b = Buffer.concat([Buffer.from(type), body]),
        head = Buffer.alloc(4),
        tail = Buffer.alloc(4)
      head.writeUInt32BE(body.length)
      tail.writeUInt32BE(crc32(b))
      return Buffer.concat([head, b, tail])
    },
    size = Buffer.alloc(13)
  for (let y = 0; y < n; y++) rgb.copy(rows, y * (n * 3 + 1) + 1, y * n * 3, (y + 1) * n * 3)
  size.writeUInt32BE(n, 0)
  size.writeUInt32BE(n, 4)
  size.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', size), part('IDAT', deflateSync(rows, { level: 9 })), part('IEND', Buffer.alloc(0))])
}
const browser = await launch()
try {
  const page = await browser.newPage(),
    got = await page.evaluate(draw, [uri('full.png'), uri('mask.png'), ...(existsSync(join(temp, 'front.png')) ? [uri('front.png'), uri('sky.png')] : [])]),
    res = join(home, 'android/app/src/main/res'),
    assets = join(home, 'ios/App/App/Assets.xcassets')
  const put = (key, ...at) => {
    const file = join(...at),
      raw = Buffer.from(got[key], 'base64'),
      body = ['store', 'apple'].includes(key) ? solid(raw) : raw
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, body)
    console.log(`${file.replace(home + '/', '')} ${(body.length / 1024).toFixed(0)}KB`)
  }
  put('icon', res, 'mipmap-xxxhdpi/ic_launcher_picture.webp')
  if (got.sky) {
    put('sky', res, 'mipmap-xxxhdpi/ic_launcher_sky.webp')
    const xml = join(res, 'mipmap-anydpi/ic_launcher.xml')
    writeFileSync(xml, readFileSync(xml, 'utf8').replace('@color/icon_sky', '@mipmap/ic_launcher_sky'))
  }
  put('splash', res, 'drawable-xxxhdpi/splash_icon.webp')
  put('apple', assets, 'AppIcon.appiconset/AppIcon-512@2x.png')
  for (const n of ['', '-1', '-2']) put('night', assets, `Splash.imageset/splash-2732x2732${n}.png`)
  put('store', home, 'store/icon-512.png')
  put('apple', home, 'store/icon-1024.png')
  if (process.argv[2]) put('look', process.argv[2])
} finally {
  await browser.close()
  rmSync(temp, { recursive: true, force: true })
}
