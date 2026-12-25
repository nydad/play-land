'use strict'
// 시작 화면, 우리 집 만들기, 초5 첫날 이야기, 하는 법.
const { home, prologue, help, careerStep, startKit } = (() => {
  const make = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const noise = (name) => typeof Sound !== 'undefined' && Sound.sfx(name)
  const music = (name) => typeof Sound !== 'undefined' && Sound.bgm(name)
  // 곧 쓸 그림을 먼저 부른다. art.js 가 벌써 받고 있으면 그것을 기다린다.
  const extras = {}
  function grab(name) {
    if (gallery[name] || extras[name] || typeof extraArt === 'undefined' || !extraArt.includes(name)) return
    const src = typeof packedArt === 'undefined' ? 'assets/' + name + '.webp' : packedArt[name]
    if (!src) return
    extras[name] = new Image()
    extras[name].src = src
  }
  const fresh = (name) => [gallery[name], extras[name]].find((p) => p?.complete && p.naturalWidth)
  // '3,9 31,5' 처럼 줄여 적은 자리와 색의 묶음
  const rows = (text) => text.split(' ').map((v) => v.split(',').map((n) => (isNaN(n) ? n : +n)))

  // 화면이 바뀌면 번호가 올라가고, 앞 화면이 걸어 둔 시계는 저절로 버려진다.
  let turn = 0
  const later = (ms, fn) => {
    const my = turn
    setTimeout(() => my === turn && document.querySelector('.st') && fn(), ms)
  }
  const every = (fn) => {
    const my = turn
    let last = 0
    const tick = (now) => {
      if (my !== turn || !document.querySelector('.st')) return
      if (now - last > 31) {
        fn(now)
        last = now
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  // 화면이 크게 바뀔 때 네모난 도트가 비스듬히 덮였다가 걷힌다.
  // 덮여 있는 동안에는 눌리지 않으므로, 두 번 누른 손이 다음 화면의 단추까지 누르는 일도 없다.
  let veil = null
  function wipe(fn) {
    if (veil) return
    if (still()) return fn()
    const w = Math.ceil(innerWidth / 36),
      h = Math.ceil(innerHeight / 36)
    veil = make(w, h)
    veil.className = 'st-veil'
    veil.setAttribute('aria-hidden', 'true')
    document.body.append(veil)
    const g = veil.getContext('2d'),
      steps = 7
    g.fillStyle = '#2a1b33'
    const step = (i, open) => {
      g.clearRect(0, 0, w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const late = ((x / w + y / h) / 2) * 0.72 + (((x * 3 + y * 5) % 8) / 8) * 0.28
          if (open ? late > i / steps : late < i / steps) g.fillRect(x, y, 1, 1)
        }
      if (i < steps) return setTimeout(step, 26, i + 1, open)
      if (open) {
        veil.remove()
        veil = null
      } else {
        // 새 화면을 그리다 잘못되더라도 덮개는 꼭 걷는다.
        setTimeout(step, 60, 0, true)
        fn()
      }
    }
    step(1, false)
  }

  // 휴대폰의 뒤로 가기가 게임을 통째로 떠나지 않게, 지나온 길에 문을 하나 세워 둔다.
  // 만드는 중에는 한 걸음 물러나고, 창이 열려 있으면 창을 닫고, 게임 안에서는 제목으로 돌아간다.
  // 새로고침해도 세워 둔 문은 남아 있다.
  let fenced = !!history.state?.kipsi,
    clearing = false
  function fence() {
    if (fenced) return
    try {
      history.pushState({ kipsi: 1 }, '')
      fenced = true
    } catch {
      // 남의 화면 안에 끼워 넣은 판에서는 막힐 수 있다. 그때는 원래대로 떠난다.
    }
  }
  // 제목에서는 그대로 떠날 수 있어야 하므로 문을 치운다.
  function unfence() {
    if (!fenced) return
    fenced = false
    clearing = true
    history.back()
  }
  addEventListener('popstate', () => {
    const el = document.querySelector('.st'),
      title = el?.matches('.st-title'),
      mine = clearing
    fenced = clearing = false
    if (mine) return !title && fence()
    if ($('pop').open) {
      setClose()
      return !title && fence()
    }
    if (title) return
    if (el?.matches('.st-make')) return el.querySelector('.st-back-step').click()
    goHome()
  })
  addEventListener('click', () => (!document.querySelector('.st') || $('pop').open) && fence())
  addEventListener(
    'close',
    (e) => e.target.id === 'pop' && document.querySelector('.st-title') && unfence(),
    true,
  )

  // ── 로고 ──────────────────────────────────────────────
  // 조각마다 한 번만 그려 두고 겹친다. 그래야 글자를 하나씩 떨어뜨려도 휴대폰이 버벅이지 않는다.
  const LW = 260,
    LH = 168
  const plot =
    (g, x, y) =>
    (col, a, b, w = 1, h = 1) => {
      g.fillStyle = col
      g.fillRect(x + a, y + b, w, h)
    }
  // 매끈하게 그린 모양을 도트로 바꾼다. 돌려주는 것은 그 칸이 찼는지 묻는 함수다.
  function stencil(w, h, draw) {
    const g = make(w, h).getContext('2d', { willReadFrequently: true })
    g.fillStyle = g.strokeStyle = '#fff'
    g.lineJoin = 'round'
    draw(g)
    const d = g.getImageData(0, 0, w, h).data
    return (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127
  }
  const shape = (g, points, r) => {
    g.beginPath()
    points.forEach(([x, y]) => g.lineTo(x, y))
    g.closePath()
    g.fill()
    if (!r) return
    g.lineWidth = r
    g.stroke()
  }
  const slab = (g, x, y, w, h, r = 5) => {
    const k = r / 2,
      [a, b, c, d] = [x + k, y + k, x + w - k, y + h - k]
    shape(g, rows(`${a},${b} ${c},${b} ${c},${d} ${a},${d}`), r)
  }
  function blob(c, col, draw) {
    const on = stencil(c.width, c.height, draw),
      p = plot(c.getContext('2d'), 0, 0)
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (on(x, y)) p(col, x, y)
  }
  // 다 그린 조각에 어두운 테두리를 두른다.
  function rim(c) {
    const on = stencil(c.width, c.height, (g) => g.drawImage(c, 0, 0)),
      p = plot(c.getContext('2d'), 0, 0),
      ring = rows('-2,0 2,0 0,-2 0,2 -1,-1 1,1 -1,1 1,-1 -2,1 2,1 -2,-1 2,-1 -1,2 1,2 -1,-2 1,-2')
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (!on(x, y) && ring.some(([u, v]) => on(x + u, y + v))) p('#241634', x, y)
    return c
  }
  const RIM = 6
  // 학의 ㅎ은 학사모를 쓴 머리다. 모의 가로획은 연필이다.
  const strokes = {
    학: [
      78,
      78,
      '4,13,3,4 57,4,3,14 57,21,3,3 14,57,14,3',
      (g) => {
        g.beginPath()
        g.ellipse(24, 37, 19, 14, 0, 0, 7)
        g.closePath()
        g.moveTo(31, 37)
        g.ellipse(24, 37, 7, 4.5, 0, 0, 7)
        g.fill('evenodd')
        slab(g, 16, 2, 16, 12)
        slab(g, 0, 10, 48, 11, 4)
        slab(g, 52, 0, 17, 50)
        slab(g, 60, 17, 18, 14, 4)
        slab(g, 8, 53, 61, 15)
        slab(g, 52, 53, 17, 25)
      },
    ],
    부: [
      74,
      78,
      '12,4,3,14 12,21,3,3 5,51,14,3',
      (g) => {
        slab(g, 8, 0, 17, 43)
        slab(g, 49, 0, 17, 43)
        slab(g, 12, 11, 50, 8, 1)
        slab(g, 12, 28, 50, 15, 4)
        slab(g, 0, 47, 74, 15)
        slab(g, 28, 50, 18, 28)
      },
    ],
    모: [
      74,
      78,
      '13,4,14,3 13,10,3,6',
      (g) => {
        g.beginPath()
        g.roundRect(8, 0, 58, 42, 5)
        g.roundRect(25, 14, 24, 13, 1)
        g.fill('evenodd')
        slab(g, 28, 38, 18, 24)
      },
    ],
  }
  const bands = ['#fffbe9', '#fff0bd', '#ffdc84', '#ffbf5c', '#ffa24a', '#f5823f']
  // 글자 하나와, 빛이 스칠 앞면만 따로 뜬 판
  function letter(name) {
    const [w, h, glints, draw] = strokes[name],
      W = w + RIM * 2,
      H = h + RIM * 2 + 12,
      deep = 7
    const c = make(W, H),
      front = make(W, H),
      p = plot(c.getContext('2d'), 0, 0),
      f = plot(front.getContext('2d'), 0, 0)
    const on = stencil(W, H, (g) => {
      g.translate(RIM, RIM + 2)
      draw(g)
    })
    // 앞면을 아래로 끌어내린 두께
    const thick = new Uint8Array(W * H)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        for (let i = 0; i <= deep && !thick[y * W + x]; i++) if (on(x, y - i)) thick[y * W + x] = 1
    const near = (x, y) => {
      for (let v = -3; v <= 3; v++)
        for (let u = -3; u <= 3; u++)
          if (u * u + v * v <= 10 && x + u >= 0 && x + u < W && thick[(y + v) * W + x + u]) return true
      return false
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (on(x, y)) {
          const t = Math.max(0, Math.min(4.999, ((y - RIM - 2) / 76) * 5)),
            j = Math.floor(t)
          f('#fff', x, y)
          if (!on(x, y - 1) || !on(x, y - 2)) p('#ffffff', x, y)
          else if (!on(x - 1, y)) p('#fff7d8', x, y)
          else if (!on(x, y + 1) || !on(x, y + 2)) p('#e2662f', x, y)
          else if (!on(x + 1, y)) p('#f08a3e', x, y)
          // 두 색을 격자로 섞어 깔아 도트답게 넘어간다.
          else p(bands[t - j > ((x + y) % 2) * 0.5 + 0.25 ? j + 1 : j], x, y)
        } else if (thick[y * W + x]) {
          const [lip, foot] = [on(x, y - 1) || on(x, y - 2), on(x, y - 6) || on(x, y - 7)]
          p(lip ? '#a83f38' : foot ? '#5c1f35' : '#83293a', x, y)
        } else if (near(x, y)) p('#241634', x, y)
      }
    for (const [x, y, a, b] of rows(glints)) p('#ffffff', x + RIM, y + RIM + 2, a, b)
    return [c, front]
  }
  function drawCap() {
    const c = make(54, 42)
    const b = (col, points, r = 0) =>
      blob(c, col, (g) => {
        g.translate(27, 21)
        g.rotate(-0.13)
        g.translate(-25, -16)
        shape(g, rows(points), r)
      })
    b('#2f2553', '13,14 38,14 36,28 15,28', 2)
    b('#4b3d7c', '13,14 27,14 26,27 15,27', 2)
    b('#241b45', '14.5,26 36.5,26 36,29 15,29', 1)
    b('#352a61', '3,13.5 25,22 47,13.5 25,5', 2)
    b('#6a5aa3', '3,11 25,19.5 47,11 25,3', 2)
    b('#8576c2', '5,11 25,4 34,7.4 14,14.4')
    b('#a89adf', '5,10.4 25,3.4 27,4.2 7,11.2')
    b('#d9912c', '24,11 7,14.6 7,16 25,12.4', 1)
    b('#ffd34f', '24,10 7,13.6 7,15 25,11.4', 1)
    b('#ffd34f', '6,14 8.4,14 8.4,25 6,25')
    b('#f59a3a', '4,24 10,24 11,32 3,32')
    b('#ffd34f', '4,23.4 10,23.4 10,26 4,26')
    b('#d9702a', '6.4,28 7.6,28 7.6,32 6.4,32')
    return rim(c)
  }
  // K와 입 사이의 줄표는 연필이다.
  function drawPencil() {
    const c = make(88, 26),
      p = plot(c.getContext('2d'), 4, 4)
    // 지우개, 쇠 띠, 몸통
    for (const [col, ...at] of rows(
      '#e8718b,0,1,9,16 #f79bb0,0,1,9,6 #ffd0da,2,2,4,2 #b9c1d6,9,0,7,18 #eef2fa,9,0,7,5 #8a93ad,11,0,1,18 #8a93ad,14,0,1,18 ' +
        '#ffcf43,16,0,48,18 #fff0a0,16,0,48,5 #f0a52e,16,11,48,7 #d98624,16,15,48,3 #ffe38a,16,5,48,1',
    ))
      p(col, ...at)
    ;[18, 18, 16, 14, 12, 12, 10, 8, 8, 6, 4, 4, 2].forEach((h, i) => {
      const dark = Math.max(1, Math.round(h / 4))
      p('#ffe3bd', 64 + i, 9 - h / 2, 1, h)
      p('#e9bd8c', 64 + i, 9 + h / 2 - dark, 1, dark)
    })
    p('#ffcf43', 64, 4, 1, 3)
    p('#ffcf43', 64, 11, 2, 4)
    ;[8, 6, 4, 4, 2].forEach((h, i) => p('#3a2b48', 72 + i, 9 - h / 2, 1, h))
    return rim(c)
  }
  function drawBlossom() {
    const c = make(29, 29),
      g = c.getContext('2d'),
      p = plot(g, 14, 14)
    const five = (fn) => {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2
        fn(Math.cos(a), Math.sin(a), a)
      }
    }
    const petals = (col, far, size) =>
      five((x, y, a) =>
        blob(c, col, (k) => {
          k.beginPath()
          k.ellipse(14.5 + x * far, 14.5 + y * far, size, size * 0.86, a, 0, 7)
          k.fill()
        }),
      )
    petals('#f58fb2', 5.8, 5.4)
    petals('#ffbdd2', 5.4, 4.2)
    five((x, y) => {
      g.clearRect(14 + Math.round(x * 10), 14 + Math.round(y * 10), 2, 2)
      p('#fff3f8', Math.round(x * 6), Math.round(y * 6), 2, 1)
    })
    for (const [col, ...at] of rows('#e0567f,-2,-1,5,3 #e0567f,-1,-2,3,5 #ffd34f,-1,-1,3,3 #fff3b0,-1,-1'))
      p(col, ...at)
    return rim(c)
  }
  // 도트 글꼴은 12픽셀로 그려야 칸이 맞는다. 큰 글씨는 그 칸을 k배로 찍는다.
  function word(p, text, x, y, col, k = 1) {
    const g = make(150, 16).getContext('2d', { willReadFrequently: true })
    g.font = '700 12px Gal, monospace'
    g.fillText(text, 0, 12)
    const d = g.getImageData(0, 0, 150, 16).data
    for (let v = 0; v < 16; v++)
      for (let u = 0; u < 150; u++) if (d[(v * 150 + u) * 4 + 3] > 120) p(col, x + u * k, y + v * k, k, k)
    return x + Math.ceil(g.measureText(text).width) * k
  }
  // 글자 아래에 매단 도로 표지판. 남은 햇수는 하던 게임을 따라간다.
  function drawSign([big, small], round) {
    const w = 214,
      h = 58,
      c = make(w, h),
      p = plot(c.getContext('2d'), 0, 0)
    for (const x of [22, w - 34]) {
      p('#241634', x - 1, 0, 8, 12)
      p('#cfd6e6', x + 1, 0, 4, 11)
      p('#8d94ad', x + 3, 0, 2, 11)
      p('#5f6680', x + 1, 4, 4)
      p('#5f6680', x + 1, 8, 4)
    }
    const plate = (col, r, x, y, b) =>
      blob(c, col, (g) => {
        g.beginPath()
        g.roundRect(x, y, w - x * 2, b, r)
        g.fill()
      })
    plate('#241634', 7, 0, 9, 48)
    plate('#0f4a44', 5, 2, 11, 44)
    plate('#1f7a6c', 5, 2, 11, 42)
    plate('#f2fff8', 5, 5, 14, 38)
    plate('#1b6b60', 3, 7, 16, 34)
    // 몇 번째 아이인지가 제목의 뒷말이다.
    word(p, round + '회차', 14, 14, '#0f4a44', 3)
    word(p, round + '회차', 13, 12, '#ffffff', 3)
    p('#4f9c8b', 110, 20, 1, 26)
    word(p, '대학 가는 길', 118, 17, '#d8f5ea')
    if (big) word(p, small, word(p, big, 118, 28, '#ffe38a', 2) + 1, 39, '#ffe38a')
    else word(p, small, 118, 33, '#ffe38a')
    for (let i = 0; i < 8; i++) p('#ffffff', w - 20 - i, 27 + i, i * 2 + 2)
    p('#ffffff', w - 22, 35, 6, 10)
    return c
  }
  let pieces = null
  // 떨어지는 때와 자리. 뒤에 적은 것이 앞에 놓인다.
  const landing = { 학: [2, 21, 0], 부: [86, 21, 120], 모: [166, 21, 240] }
  // 글자가 쿵쿵 떨어지고, 연필이 날아와 꽂히고, 표지판이 매달려 흔들리고, 누가 던진 학사모가 ㅎ 에 걸린다.
  function drawLogo(c, t, shine) {
    const g = c.getContext('2d'),
      k = c.width / LW,
      span = (from, ms) => Math.max(0, Math.min(1, (t - from) / ms))
    g.clearRect(0, 0, c.width, c.height)
    g.imageSmoothingEnabled = false
    const put = (part, x, y, { spin = 0, wide = 1, tall = 1, ax = 0.5, ay = 1 } = {}) => {
      const w = part.width * k,
        h = part.height * k
      g.save()
      g.translate(x * k + w * ax, y * k + h * ay)
      g.rotate(spin)
      g.scale(wide, tall)
      g.drawImage(part, -w * ax, -h * ay, w, h)
      g.restore()
    }
    const swing = span(620, 1500)
    if (t > 620)
      put(pieces.sign, 23, 109 - (1 - span(620, 160)) * 30, {
        spin: Math.sin(swing * 15) * 0.07 * (1 - swing) ** 2,
        ay: 0,
      })
    const stab = span(500, 170)

    // 모자가 얹히는 순간 K 가 한 번 눌린다.
    const capAt = 1330,
      bump = Math.sin(span(capAt, 190) * Math.PI) * 0.07
    for (const name in landing) {
      const [x, y, from] = landing[name],
        fall = span(from, 260)
      if (!fall) continue
      const squash = Math.sin(span(from + 260, 200) * Math.PI) * 0.13 + (name === '학' ? bump : 0),
        pose = { wide: 1 + squash * 0.6, tall: 1 - squash }
      const drop = (1 - fall ** 2) * -130
      put(pieces[name][0], x, y + drop, pose)
      if (shine === null || !fall) continue
      const front = pieces[name][1],
        m = make(front.width, front.height),
        s = m.getContext('2d')
      s.drawImage(front, 0, 0)
      s.globalCompositeOperation = 'source-in'
      s.fillStyle = '#fff'
      const at = shine - x
      shape(s, rows(`${at},0 ${at + 13},0 ${at - 39},100 ${at - 52},100`))
      put(m, x, y + drop, pose)
    }
    if (stab) put(pieces.pencil, 168 + (1 - stab) ** 2 * 190, 74)
    const bloom = span(430, 260)
    if (bloom) {
      const size = bloom + Math.sin(bloom * Math.PI) * 0.35
      put(pieces.blossom, 77, 84, { wide: size, tall: size, ay: 0.5, spin: (1 - bloom) * -2 })
    }
    const fly = span(capAt - 480, 480)
    if (fly)
      put(pieces.cap, -3 + (1 - fly) * 190, 1 - Math.sin(fly * Math.PI) * 44 - (1 - fly) * 20 + bump * 34, {
        spin: (1 - fly) * 7,
        ay: 0.5,
      })
  }
  function playLogo(c, intro, far, round) {
    if (!pieces) {
      pieces = { cap: drawCap(), pencil: drawPencil(), blossom: drawBlossom() }
      for (const name in strokes) pieces[name] = letter(name)
    }
    pieces.sign = drawSign(far, round)
    const done = 2300,
      thud = (i) => later([260, 380, 500, 1330][i], () => noise(i < 3 ? 'knock' : 'good'))
    let born = performance.now() - (intro && !still() ? 0 : done),
      stale = true
    const redraw = () => {
      stale = true
      drawLogo(c, Math.min(performance.now() - born, done), null)
    }
    // 표지판 글씨는 글꼴이 온 뒤에 한 번 더 쓴다. 사파리는 아직 안 온 글꼴도 있다고 답할 때가 있어서 물어보지 않고 늘 다시 쓴다.
    document.fonts
      .load('700 12px Gal', '대학 가는 길')
      .then(() => {
        pieces.sign = drawSign(far, round)
        redraw()
      })
      .catch(() => {})
    if (still()) return redraw
    // 로고를 누르면 다시 쿵쿵 떨어진다.
    c.parentNode.addEventListener('click', () => {
      if (performance.now() - born < done) return
      born = performance.now()
      ;[0, 1, 2, 3].forEach(thud)
    })
    every((now) => {
      const t = Math.max(0, now - born),
        lap = (t + 1700) % 7000,
        shine = t > done && lap < 800 ? (lap / 800) * 330 - 10 : null
      // 가만히 서 있을 때는 다시 그리지 않는다.
      if (t < done || shine !== null || stale) drawLogo(c, Math.min(t, done), shine)
      stale = t < done || shine !== null
    })
    return redraw
  }

  // ── 여덟 해를 걷는 길 ─────────────────────────────────
  // 칸 하나는 가로 넷 세로 둘. 위쪽이 딸, 아래쪽이 아들이다.
  const SPRITE = 443
  // 아이 그림은 윗줄이 딸, 아랫줄이 아들이다. 이 두 장은 어린 시절 칸이 맨 앞에 하나 더 있다.
  const kidCell = (sheet, girl, grown) =>
    (girl ? 0 : 4) + (sheet === 'kids' || sheet === 'cheer' ? 1 : 0) + (grown ? 2 : 0)
  const parentCell = (mom, grown) => (mom ? 0 : 2) + (grown ? 1 : 0)
  function sprite(sheet, i, tint) {
    const pic = fresh(sheet)
    if (!pic) return null
    const w = pic.naturalWidth / 4,
      h = pic.naturalHeight / 2,
      skip = 4
    const c = make(SPRITE, SPRITE),
      g = c.getContext('2d')
    g.drawImage(
      pic,
      (i % 4) * w + 3,
      Math.floor(i / 4) * h + skip,
      w - 6,
      h - skip - 1,
      3,
      skip,
      w - 6,
      h - skip - 1,
    )
    if (tint) {
      const m = make(SPRITE, SPRITE),
        t = m.getContext('2d')
      t.fillStyle = tint
      t.fillRect(0, 0, SPRITE, SPRITE)
      t.globalCompositeOperation = 'destination-in'
      t.drawImage(c, 0, 0)
      g.globalCompositeOperation = 'multiply'
      g.drawImage(m, 0, 0)
    }
    return c
  }
  // 장소 한 칸. 칸 사이가 번진 두 줄은 잘라 낸다.
  function scenery(sheet, i) {
    const pic = fresh(sheet)
    if (!pic) return null
    const w = pic.naturalWidth / 3,
      h = pic.naturalHeight / 3
    const c = make(553, 310),
      g = c.getContext('2d')
    g.drawImage(pic, (i % 3) * w + 2, Math.floor(i / 3) * h + 2, w - 4, h - 4, 0, 0, 553, 310)
    return c
  }
  // 부모는 늘 뒷모습을 본다. 우산 속, 닫힌 문, 차 뒷자리, 시험장 문. 스무 살이 되어서야 아이가 돌아본다.
  // 나는 해마다 같은 말을 묻고, 아이의 대답은 짧아지다가 마지막에는 아이가 먼저 묻는다.
  // art 는 그림 칸. mid 와 tall 은 넓은 화면과 휴대폰에서 가운데에 둘 자리(%).
  // me 와 kid 는 말풍선 꼬리가 닿는 자리(%)다. 셋째 값이 있으면 글이 꼬리의 오른쪽으로 펼쳐진다.
  // 휴대폰에서는 표지판 아래에 한 사람씩 말한다. 거기에 얼굴이나 우산이 있으면 low 로 말을 그림 아래쪽에 둔다.
  // poke 는 눌렀을 때 하는 말이다. 앞이 나, 뒤가 아이다.
  const journey = [
    {
      when: '초5 봄',
      art: ['moments2', 2],
      mid: 50,
      tall: 51,
      low: 1,
      air: 'petal',
      me: [35, 67],
      kid: [61, 46, 1],
      say: '급식에 돈가스 나왔어! 그리고 짝 바뀌었는데 걔가 있잖아…',
      poke: ['알림장부터 꺼내 봐.', '실내화 한 짝 못 봤어?'],
    },
    {
      when: '중2 여름',
      art: ['moments', 2],
      mid: 55,
      tall: 54,
      air: 'dust',
      me: [33, 67],
      kid: [66, 60, 1],
      say: '몰라.',
      poke: ['문은 왜 닫아?', '아 왜.'],
    },
    {
      when: '고1 가을',
      art: ['moments2', 0],
      flip: 1,
      mid: 61,
      tall: 59,
      low: 1,
      air: 'none',
      me: [26, 61],
      kid: [66, 20, 1],
      say: '배고파.',
      poke: ['성적표 나왔다며?', '밥부터.'],
    },
    {
      when: '고3 겨울',
      art: ['moments', 0],
      mid: 54,
      tall: 53,
      air: 'snow',
      me: [34, 64, 1],
      kid: [57, 34, 1],
      ask: '저기, 도시락은…',
      say: '말 걸지 마. 외운 거 까먹어.',
      poke: ['수험표 챙겼지?', '아까도 물어봤잖아.'],
    },
    {
      when: '스무 살 봄',
      art: ['season', 8],
      mid: 62,
      tall: 60,
      air: 'petal',
      faces: [
        ['momdad2', 5, 7],
        ['years', 4, 6],
      ],
      say: '{나}는? 밥 먹었어?',
      poke: ['열쇠는 챙겼어?', '나 오늘 늦어. 먼저 자.'],
    },
  ]
  const sheetsOf = (y) => [y.art[0], ...(y.faces || []).map((f) => f[0])]
  function yearLayer(y, pair) {
    const box = document.createElement('div'),
      cut = document.createElement('div'),
      cell = scenery(...y.art),
      // 그림 왼쪽에 뒤집은 그림을 이어 붙인다. 제목을 피해 그림을 오른쪽으로 밀어도 빈 데가 없다.
      back = make(1106, 310),
      g = back.getContext('2d'),
      // 휴대폰에서는 그림을 낮게 까느라 위가 남는다. 그림 맨 윗줄의 색을 펴서 잇는다.
      above = make(2, 1)
    box.className = 'st-year'
    cut.className = 'st-cut' + (y.low ? ' st-low' : '')
    cut.style.setProperty('--mid', y.mid)
    cut.style.setProperty('--tall', y.tall)
    back.className = 'st-back'
    above.className = 'st-above'
    above.getContext('2d').drawImage(cell, 0, 0, 553, 9, 0, 0, 2, 1)
    for (const side of [1, -1]) {
      g.setTransform(side, 0, 0, 1, 553, 0)
      g.drawImage(cell, y.flip ? -553 : 0, 0)
    }
    if (y.flip) above.style.scale = '-1 1'
    cut.append(back, above)
    box.append(cut)
    const actors = document.createElement('div')
    actors.className = y.faces ? 'st-actors' : 'st-talk'
    // 얼굴이 있으면 그 위에, 없으면 그림 속 사람 위에 말풍선을 띄운다.
    const stand = (cls, face, words, poke) => {
      const b = document.createElement('div')
      b.className = 'st-one ' + cls
      if (face) {
        const body = document.createElement('div')
        body.className = 'st-body'
        body.append(face)
        b.append(body)
      } else {
        const [x, at, right] = y[cls === 'st-me' ? 'me' : 'kid']
        b.style.setProperty('--x', x + '%')
        b.style.setProperty('--y', at + '%')
        if (right) b.classList.add('st-right')
      }
      const say = document.createElement('p')
      say.className = 'st-say'
      say.textContent = words
      b.append(say)
      // 사람을 누르면 폴짝 뛰고 다른 말을 한다.
      b.addEventListener('click', () => {
        say.textContent = say.textContent === poke ? words : poke
        for (const [n, c] of [
          [b, 'poke'],
          [say, 'again'],
        ]) {
          n.classList.remove(c)
          void n.offsetWidth
          n.classList.add(c)
        }
        noise('pop')
      })
      actors.append(b)
    }
    const face = (i, first) => y.faces && sprite(y.faces[i][0], y.faces[i][first ? 1 : 2])
    stand('st-me', face(0, pair.mom), y.ask || '오늘 학교 어땠어?', y.poke[0])
    stand('st-kid', face(1, pair.girl), y.say.replace('{나}', pair.mom ? '엄마' : '아빠'), y.poke[1])
    ;(y.faces ? box : cut).append(actors)
    return box
  }
  // 그림이 오기 전에도 온전해 보이도록 하늘과 언덕을 먼저 그려 둔다.
  function dawn(c) {
    const w = (c.width = 160),
      h = (c.height = 100),
      g = c.getContext('2d')
    const sky = ['#f58fa0', '#f79a9c', '#f9a898', '#fbb796', '#fdc897', '#ffd9a0']
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const t = (y / 70) * 5 + ((x + y) % 2) * 0.5
        g.fillStyle = sky[Math.min(5, Math.floor(t))]
        g.fillRect(x, y, 1, 1)
      }
    const hill = (col, base, high, wide, shift) => {
      g.fillStyle = col
      for (let x = 0; x < w; x++) {
        const y = Math.round(
          base - high * (0.6 + 0.4 * Math.sin((x + shift) / wide) + 0.12 * Math.sin((x + shift) / 5)),
        )
        g.fillRect(x, y, 1, h - y)
      }
    }
    hill('#c77f97', 66, 12, 17, 4)
    hill('#9d6487', 74, 10, 23, 40)
    hill('#6d4a72', 84, 9, 31, 12)
    g.fillStyle = '#8b6a80'
    for (let y = 78; y < h; y++) {
      const half = 3 + (y - 78) * 1.7
      g.fillRect(Math.round(100 - half + (y - 78) * 0.4), y, Math.round(half * 2), 1)
    }
    g.fillStyle = '#ffe9b8'
    for (let y = 80; y < h; y += 5) g.fillRect(100 + Math.round((y - 78) * 0.4), y, 1, 2)
  }
  // 꽃잎, 볕, 낙엽, 눈. 배경의 도트와 같은 굵기로 보이게 작은 판에 그려 늘린다.
  const airs = {
    petal: { cols: ['#ffd9e6', '#ffb3cc', '#ff94b8'], vx: 0.34, vy: 0.3, sway: 0.5, big: 2 },
    leaf: { cols: ['#ffc04a', '#f08a33', '#c9502c'], vx: 0.3, vy: 0.36, sway: 0.6, big: 2 },
    snow: { cols: ['#ffffff', '#dfe6ff'], vx: 0.08, vy: 0.42, sway: 0.25, big: 1 },
    dust: { cols: ['#fff6c0', '#ffffff'], vx: 0.12, vy: -0.06, sway: 0.3, big: 0 },
    none: { cols: ['transparent'], vx: 0, vy: 0, sway: 0, big: 0 },
  }
  function playAir(c, kindOf) {
    const g = c.getContext('2d'),
      size = () => {
        c.width = Math.ceil(c.clientWidth / 3)
        c.height = Math.ceil(c.clientHeight / 3)
      }
    size()
    let seed = 7
    const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const born = (p, top) => {
      p.kind = airs[kindOf()]
      p.x = any() * (c.width + 60) - 60
      p.y = top && p.kind.vy > 0 ? -4 : any() * c.height
      p.t = any() * 9
      p.v = 0.6 + any() * 0.9
      p.col = p.kind.cols[Math.floor(any() * p.kind.cols.length)]
      return p
    }
    const count = Math.round(Math.min(54, 18 + (c.width * c.height) / 3200))
    const bits = Array.from({ length: count }, () => born({}))
    const draw = () => {
      g.clearRect(0, 0, c.width, c.height)
      for (const p of bits) {
        g.fillStyle = p.col
        const x = Math.round(p.x),
          y = Math.round(p.y),
          flip = Math.sin(p.t * 2) > 0
        if (p.kind.big === 2) {
          g.fillRect(x, y, flip ? 3 : 2, flip ? 1 : 2)
          g.fillRect(x + 1, y + (flip ? 1 : 0), 2, 1)
        } else if (p.kind.big) g.fillRect(x, y, p.v > 1.1 ? 2 : 1, p.v > 1.1 ? 2 : 1)
        else if (flip) g.fillRect(x, y, 1, 1)
      }
    }
    draw()
    if (still()) return
    let kind = kindOf()
    every(() => {
      if (Math.abs(c.width - c.clientWidth / 3) > 2 || Math.abs(c.height - c.clientHeight / 3) > 2) size()
      // 계절이 바뀌면 떠 있던 것도 함께 바뀐다. 여름에 벚꽃잎이 남아 있으면 이상하다.
      if (kind !== kindOf()) {
        kind = kindOf()
        bits.forEach((p) => born(p))
      }
      for (const p of bits) {
        p.t += 0.05
        p.x += p.kind.vx * p.v + Math.sin(p.t) * p.kind.sway * 0.5
        p.y += p.kind.vy * p.v * 1.4
        if (p.y > c.height + 3 || p.x > c.width + 4 || p.y < -6) born(p, true)
      }
      draw()
    })
  }
  // 제목 그림. 가방끈을 여며 주는 손에서 시작해 학교 가는 길 전체로 물러난다.
  function coverLayer() {
    const box = document.createElement('div'),
      art = fresh('title').cloneNode()
    box.className = 'st-year st-hello'
    art.alt = ''
    box.append(art)
    return box
  }
  // 다섯 정류장을 차례로 지난다. 하던 게임이 있으면 그 아이의 나이에서 떠난다.
  function playYears(world, pair, first = 0) {
    const stops = [...world.querySelectorAll('.st-stops li')]
    let i = first,
      shown = 0,
      now = null,
      covered = false,
      patience = 14,
      round = 0
    const pairs = pair
      ? [pair]
      : [
          { girl: 1, mom: 1 },
          { girl: 0, mom: 0 },
        ]
    // 다음에 볼 때를 잡는다. 새로 잡으면 앞에 잡아 둔 것은 없던 일이 된다.
    const soon = (ms) => {
      const my = ++round
      later(ms, () => my === round && show())
    }
    const show = () => {
      // 제목 그림이 오는 중이면 잠깐만 기다린다. 늦으면 한 바퀴 돌고 나서 보여 준다.
      if (!shown && extras.title && !fresh('title') && patience-- > 0) return soon(180)
      const cover = !covered && shown % journey.length === 0 && fresh('title'),
        y = journey[i % journey.length]
      if (!cover && !sheetsOf(y).every(fresh)) return soon(180)
      const who = pairs[Math.floor(shown / journey.length) % pairs.length],
        next = cover ? coverLayer() : yearLayer(y, who)
      world.querySelector('.st-air').before(next)
      const old = now
      now = next
      world.dataset.air = cover ? 'petal' : y.air
      world.dataset.now = cover ? 'cover' : 'year'
      stops.forEach((n, k) => n.classList.toggle('on', !cover && k === i % journey.length))
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.add('on')))
      // 앞 장면은 새 장면이 다 덮을 때까지 밑에 깔아 둔다. 먼저 지우면 빈 언덕이 비친다.
      if (old) setTimeout(() => old.remove(), 1600)
      covered = !!cover
      if (!cover) {
        i++
        shown++
      }
      if (!still()) soon(cover ? 7600 : 5600)
    }
    // 하던 집의 그림이 다 되면 길 대신 그 집을 놓고 멈춘다.
    const settle = (canvas) => {
      const box = document.createElement('div'),
        old = now
      round++
      box.className = 'st-year st-ours'
      box.append(canvas)
      world.querySelector('.st-air').before(box)
      now = box
      world.dataset.now = 'ours'
      requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('on')))
      if (old) setTimeout(() => old.remove(), 1600)
    }
    // 사람을 눌렀으면 대답을 읽을 동안 더 머문다.
    world.addEventListener('click', (e) => !still() && e.target.closest('.st-one') && soon(5600))
    // 정류장을 누르면 그해로 바로 간다.
    stops.forEach((n, k) =>
      n.addEventListener('click', () => {
        if (n.classList.contains('on')) return
        noise('tick')
        i = k
        covered = true
        show()
      }),
    )
    show()
    return settle
  }
  // 휴대폰에서 하던 집이 있으면 첫 화면에 그 집의 지금을 보여 준다. 벚꽃 길이 먼저 뜨고, 그림이 다 되면 바뀐다.
  function ours(world, z, settle) {
    // 키가 작은 휴대폰은 로고와 단추 사이가 좁아 얼굴이 로고에 가린다. 거기서는 길을 그대로 둔다.
    const room = world.clientHeight - (parseFloat(world.parentNode.style.getPropertyValue('--sky')) || 190)
    if (innerWidth > 810 || room < 110 || !z || z.end || typeof sceneShot !== 'function' || !visit.now) return
    // 옛 저장에 빈 칸이 있어도 첫 화면은 떠야 한다.
    try {
      const at = visit.now(z)
      sceneShot(z, at)
        .then((c) => world.isConnected && settle(c))
        .catch(() => {})
    } catch (error) {
      console.error(error)
    }
  }

  // ── 제목 화면 ─────────────────────────────────────────
  // 얼굴 가운데와 정수리. 작은 초상은 여기를 기준으로 자른다.
  const heads = {
    kids: '266,53 254,29 269,17 250,8 260,36 251,13 250,9 253,4',
    family: '263,33 264,30 259,19 258,16 266,17 254,26 249,16 278,14',
    years: '274,33 272,27 264,16 275,16 263,14 262,16 252,6 257,6',
  }
  const ready = (names, fn) => (names.every(fresh) ? fn() : later(160, () => ready(names, fn)))
  function face(c, sheet, i) {
    ready([sheet], () => {
      const [cx, top] = heads[sheet].split(' ')[i].split(',').map(Number)
      const size = (c.width = c.height = 128)
      c.getContext('2d').drawImage(sprite(sheet, i), cx - 132, top - 14, 264, 264, 0, 0, size, size)
    })
  }
  const kidFace = (z) => {
    const y = year(z)
    if (y > 9) return ['years', z.family.girl ? 4 : 6]
    return ['kids', (y < 4 ? 1 : y < 7 ? 2 : 3) + (z.family.girl ? 0 : 4)]
  }

  // 만들고 있는 우리 집. 걸음마다 여기에 적어 두고 마지막에 한 번에 시작한다.
  let plan = { girl: 1, mom: 1, diff: 1, area: 0, name: '', pick: [0, 0], seed: 1, goal: '', trade: '' }
  if (typeof setup === 'undefined') globalThis.setup = {}
  function remember() {
    const { girl, mom, diff, area } = plan
    setup = { girl, mom, diff, area, name: calling(), random: false }
  }
  // 이어서 할 가족. 1.0 에서 하던 집이 있으면 새 달력으로 옮겨 온다.
  function kept() {
    const z = read(slot)
    if (z) return z.version === 3 ? z : null
    if (typeof adoptOld !== 'function' || typeof oldSlot === 'undefined') return null
    return adoptOld(read(oldSlot)) || null
  }
  // 남겨 둘 값어치. 하던 집은 2, 졸업까지 마친 집은 1, 막 만들고 만 집은 0 이다.
  const worth = (z) => (!z ? 0 : z.end ? 1 : +(z.turn > START || z.week > 0) * 2)
  // 흐르는 화면은 가족 번호가 바뀔 때만 지난 줄을 비운다. 같은 집을 다른 때로 돌아가 열어도 비우게 한다.
  const clearFlow = () => typeof flow !== 'undefined' && (flow.seed = null)
  const paint = (html) => {
    turn++
    write(html)
    return $('paper').querySelector('.st')
  }
  const pic = (name, size = 22) => (typeof icon === 'function' ? icon(name, size) : '')

  // 화살표로도 옮겨 다닌다. 그쪽에서 가장 가까운 단추를 찾으므로 지도에서도 방향대로 간다.
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('pop').open && !e.isComposing)
      return document.querySelector('.st-back-step')?.click()
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key],
      el = document.querySelector('.st:not(.st-tale)')
    if (!way || !el || $('pop').open || (way[0] && e.target.matches('input'))) return
    const middle = (n) => {
      const r = n.getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }
    const here = el.contains(document.activeElement) ? document.activeElement : null
    let best = here ? null : el.querySelector('.st-go'),
      least = Infinity
    if (here) {
      const [x, y] = middle(here),
        // 비스듬히 놓인 옆 카드가 몇 픽셀 낮다고 '아래'가 되지는 않는다. 내 테두리 가까이는 벗어나야 한다.
        edge = way[0] ? here.offsetWidth * 0.35 : here.offsetHeight * 0.35
      for (const n of el.querySelectorAll('button, input')) {
        const [u, v] = middle(n),
          along = (u - x) * way[0] + (v - y) * way[1],
          aside = Math.abs((u - x) * way[1]) + Math.abs((v - y) * way[0]),
          cost = along + aside * 2
        if (n !== here && along > edge && cost < least) [best, least] = [n, cost]
      }
    }
    if (!best) return
    e.preventDefault()
    best.focus({ focusVisible: true })
  })

  // 하던 게임이 몇째 정류장쯤인지, 표지판에 적을 남은 햇수가 얼마인지
  const stopOf = (z) => (z.end ? 4 : year(z) < 4 ? 0 : year(z) < 7 ? 1 : year(z) < 9 ? 2 : 3)
  const farOf = (z) => {
    // 졸업시킨 집이 남아 있으면 표지판은 벌써 다음 아이의 여덟 해를 가리킨다.
    if (z?.end) z = null
    // 수능이 끝난 겨울이면 1년이 아니라 다음 달이다.
    if (z?.sat && year(z) === 9) return ['', '이번 봄']
    const left = z ? 10 - year(z) : 8
    return left > 0 ? [String(left), '년'] : ['1', '년 더']
  }
  // 걸리는 시간. 1초에 8자에서 12자를 읽는 사람으로 어림한 값이다(한 학년 13분에서 30분, 고3 한 해 20분에서 30분).
  const gradeTime = '20~30분',
    shortTime = '30분쯤'
  function home(again) {
    resetView('start', !again)
    $('book').dataset.view = 'start'
    unfence()
    const old = kept(),
      round = roundOf(old?.end ? null : old),
      pins =
        typeof bookmarks === 'function' && typeof bookmarkKey !== 'undefined' ? read(bookmarkKey, []) : [],
      note = typeof homeNote === 'function' ? homeNote() : '',
      warn = note && `<p class="st-note" role="status">${note}</p>`,
      spare = pins.some(Boolean) || (typeof previousKey !== 'undefined' && read(previousKey)),
      wall = typeof wallCount === 'function' ? wallCount() : null
    $('nav').innerHTML =
      btn(autoOn() ? '자동 켬' : '자동 플레이', () => autoSheet(), autoOn() ? 'st-auto' : '') +
      (typeof Sound === 'undefined' ? '' : btn(`<span id="sound-toggle">${soundName()}</span>`, soundToggle))
    const more = [
      typeof albumView === 'function'
        ? btn('졸업 앨범' + (wall?.found ? ` ${wall.found}/${wall.all}` : ''), albumView)
        : '',
      btn('하는 법', help),
      textButton(),
      // 저장해 둔 때가 있으면 그 창 안에서 꺼내고 넣는다. 빈 기기에서도 넣을 길은 있어야 한다.
      spare ? btn('저장해 둔 곳, 저장 꺼내기', () => bookmarks()) : btn(old ? '저장 꺼내기와 넣기' : '다른 데서 하던 저장 넣기', () => keepsafe.sheet()),
      typeof shop === 'undefined' ? '' : shop.button(),
    ]
    const go = () => {
      clearFlow()
      s = mendSave(kept() || old)
      preview = false
      miniRun = null
      view = 'game'
      render()
      fence()
    }
    // 졸업시킨 집이 있으면 맨 위 단추는 그 집을 잇는 단추이고, 졸업 편지는 아랫줄에서 다시 본다.
    const heirCard = !old || old.end ? relay.card() : '',
      letter = heirCard && old ? btn('졸업 편지 다시 보기', () => wipe(go)) : ''
    const resume = heirCard || (old
      ? btn(
          `<canvas class="st-face" aria-hidden="true"></canvas><span><b>${
            old.end ? '졸업 편지 다시 보기' : '이어하기'
          }</b><small>${tell(old, `{아이}, ${old.end ? '졸업' : stamp(old)}, {동네}`)}</small>${visit.line(old)}</span>`,
          () => visit.back(old, () => wipe(go)),
          'st-go st-resume',
        )
      : '')
    const el = paint(
      `<div class="st st-title${again ? ' again' : ''}${resume ? ' kept' : ''}">
        <div class="st-world" aria-hidden="true">
          <canvas class="st-dawn"></canvas><canvas class="st-air"></canvas>
          <ol class="st-stops">${journey.map((y) => `<li><i>${y.when}</i></li>`).join('')}</ol></div>
        <div class="st-front">
          <h1 class="st-logo"><canvas role="img" aria-label="학부모 ${round}회차, 대학 가는 길 8년"></canvas></h1>
          <div class="st-menu">${resume}<div class="st-two">${btn(
            `<span><b>처음부터<span> 시작하기</span></b><small>${
              worth(old) > 1
                ? tell(old, '{아이}네는 ‘바로 전 저장’에 남아요')
                : heirCard
                  ? '아주 다른 집에서 새로 키워요'
                : round > 1
                  ? `이번에는 ${round}회차 학부모예요`
                  : '초5 학부모로 8년을 살아 봐요'
            }</small></span>`,
            () => wipe(() => stepName('')),
            'st-go' + (old ? '' : ' st-first'),
          )}${btn(
            `<span><b>고3 한 해만<span> 하기</span></b><small>${shortTime}<span>, 3월부터 졸업까지</span></small></span>`,
            () => (typeof shop !== 'undefined' && shop.stop()) || wipe(() => stepYear()),
            'st-go st-short',
          )}</div><div class="st-more">${letter}${more.join('')}</div>${warn}
          <p class="st-free">${
            // 이어하기가 있으면 단추가 좁아 고3 한 해의 시간이 안 들어간다. 여기에 적는다.
            resume
              ? `한 학년에 ${gradeTime}, 고3 한 해만 하면 ${shortTime} 걸려요.`
              : `${nativeApp.on ? '' : '설치, 로그인, 광고 없이 바로 해요. '}한 학년에 ${gradeTime} 걸려요.`
          }</p></div>
        </div>
      </div>`,
    )
    const world = el.querySelector('.st-world')
    dawn(el.querySelector('.st-dawn'))
    playAir(el.querySelector('.st-air'), () => world.dataset.air || 'petal')
    fit(el, playLogo(el.querySelector('.st-logo canvas'), !again, farOf(old), round))
    grab('title')
    ours(world, old, playYears(world, old && { girl: old.family.girl, mom: old.family.mom }, old ? stopOf(old) : 0))
    if (el.querySelector('.st-face')) face(el.querySelector('.st-face'), ...kidFace(old))
    music('title')
  }
  // 인물이 설 자리를 로고 아래와 단추 위 사이로 맞춘다.
  function fit(el, redraw) {
    const logo = el.querySelector('.st-logo'),
      menu = el.querySelector('.st-menu'),
      c = logo.querySelector('canvas')
    const measure = () => {
      // 로고는 화면보다 조금 크게 그려 두고 줄여 보인다. 그래야 어떤 폭에서도 도트 크기가 고르다.
      const k = Math.min(6, Math.max(1, Math.ceil((c.clientWidth * devicePixelRatio) / LW - 0.05)))
      if (c.width !== LW * k) {
        c.width = LW * k
        c.height = LH * k
        redraw()
      }
      el.style.setProperty('--sky', logo.offsetTop + logo.offsetHeight + 'px')
      el.style.setProperty('--menu', menu.offsetHeight + 'px')
    }
    measure()
    const eye = new ResizeObserver(measure)
    eye.observe(menu)
    eye.observe(el)
  }
  // ── 우리 집 만들기 ────────────────────────────────────
  // 세 걸음 모두 같은 식탁 위에서 벌어진다. 책, 사진, 지도를 차례로 펴 놓는다.
  let planks = ''
  function wood() {
    if (planks) return planks
    const c = make(96, 64),
      g = c.getContext('2d')
    let seed = 11
    const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let r = 0; r < 4; r++) {
      const tone = ['#8a5a45', '#835340', '#8f5f49', '#7f503e'][r]
      g.fillStyle = tone
      g.fillRect(0, r * 16, 96, 16)
      g.fillStyle = '#5e392f'
      g.fillRect(0, r * 16 + 15, 96, 1)
      g.fillRect([30, 72, 12, 54][r], r * 16, 1, 15)
      g.fillStyle = '#9c6a52'
      g.fillRect(0, r * 16, 96, 1)
      for (let i = 0; i < 13; i++) {
        g.fillStyle = any() > 0.5 ? '#76493a' : '#96654e'
        g.fillRect(Math.floor(any() * 90), r * 16 + 3 + Math.floor(any() * 10), 5 + Math.floor(any() * 16), 1)
      }
    }
    return (planks = `url(${c.toDataURL()})`)
  }
  // 아이를 졸업시켜 본 사람에게는 마지막 걸음이 하나 더 있다.
  const stepsOf = () => ['이름', '우리 집', '동네', ...(offered() ? ['경력'] : [])]
  function table(n, ask, body, next, go, back = [() => home(true), stepName, stepHome, stepTown][n]) {
    const el = paint(
      `<div class="st st-make${fast() ? ' st-fast' : ''}" data-step="${n}">
        <div class="st-top">${btn('◀ 뒤로', () => back(), 'st-small st-back-step')}${
          fast()
            ? '<p class="st-span">초5부터 졸업까지 8년</p></div>'
            : `
          <ol class="st-road" aria-label="${stepsOf().length}단계 가운데 ${n + 1}단계">${stepsOf()
            .map(
              (v, i) =>
                `<li class="${i < n ? 'past' : ''}"${i === n ? ' aria-current="step"' : ''}>${v}</li>`,
            )
            .join('')}</ol>
          ${btn('그냥 시작 ▶▶', () => quick(n), 'st-small', false, '나머지는 추천대로 정해요')}</div>`
        }
        <h1 class="st-ask">${ask}</h1>
        <div class="st-set">${body}</div>
        <div class="st-foot">${btn(`<b>${next}</b>`, go, 'st-go st-next')}</div>
      </div>`,
    )
    el.style.backgroundImage = wood()
    fence()
    noise('page')
    // 자판을 쓰는 사람은 바로 이어 갈 수 있게 한다. 휴대폰에서는 자판이 튀어 올라오므로 두지 않는다.
    if (n && matchMedia('(pointer: fine)').matches)
      el.querySelector('.st-next').focus({ preventScroll: true })
    return el
  }
  function quick(n) {
    if (n < 1) plan.diff = 1
    if (n < 2) plan.area = presets[plan.diff].area
    if (offered() && !plan.trade) plan.trade = tradesFor(lastBook())[0].key
    begin()
  }
  const tidy = (v) => v.replace(/[^가-힣a-zA-Z]/g, '').slice(0, 6)
  const calling = () => plan.name || givenNames[plan.girl][plan.pick[plan.girl]]
  const high = () => plan.goal === 'jump'
  // 휴대폰에서는 이름만 정하면 바로 시작한다. 형편과 동네는 골라 두고 한 줄로 보여 준다. PC 는 세 걸음을 다 걷는다.
  const phone = () => innerWidth <= 810
  const fast = () => !!plan.fast && !high()
  // 처음이면 은평구 맞벌이 집이고, 두 번째 아이부터는 지난번에 안 살아 본 동네 가운데 학원비가 남는 곳이다.
  function luckyTown() {
    const home = presets[plan.diff].area,
      last = lastBook()
    if (!last) return home
    const near = towns.map((_, i) => i).filter((i) => i !== last.area && budget(i).nights > 2)
    return near.length ? near[Math.floor(randomAt(plan.seed, 'start/town') * near.length)] : home
  }
  // 우리말 이름은 '서윤이로', 영어 이름은 읽는 법을 알 수 없어 조사 없이 쓴다.
  const settled = (n) => (/^[a-z]+$/i.test(n) ? `‘${n}’, 이 이름으로 할게요` : calledName(n) + '로 할게요')

  const named = (n) =>
    !fast() || offered() ? settled(n) : /^[a-z]+$/i.test(n) ? `‘${n}’, 이 이름으로 시작하기` : calledName(n) + '로 시작하기'

  // 첫 걸음. 새 교과서에 이름을 쓴다.
  // 지은 이름을 듣고 아이가 하는 말. 앞에 걸리는 것부터 쓴다.
  const jokes = [
    [/^(엄마|아빠)$/, (n) => `그건 ${n} 이름이고!`],
    [/할머니|할아버지|이모|고모|삼촌|외숙|아저씨|아줌마/, () => '그럼 세뱃돈은 내가 줘야 돼?'],
    [/의사|판사|검사|변호사|약사|교수|박사|공무원|장관|건물주/, () => '그건 장래 희망 칸에 써.'],
    [/일등|전교|수석|만점|천재|영재|우등|모범/, () => '이름부터 부담스러워…'],
    [
      /대학|의대|합격|수능|입시|정시|수시/,
      () => (high() ? '집에서까지 그 말 들어야 돼?' : '나 아직 5학년인데?'),
    ],
    [/공부|학원|숙제|시험|문제집|수학|국어|영어|과외/, () => '이름 부를 때마다 하기 싫어지겠다.'],
    [/게임|유튜브|핸드폰|휴대폰|스마트폰|아이돌/, () => '나는 찬성.'],
    [
      /돈가스|치킨|피자|떡볶이|김밥|라면|짜장|탕수육|만두|햄버거|순대|마라탕|탕후루|삼겹살|김치/,
      () => '이름 말고 저녁으로 하자.',
    ],
    [/강아지|고양이|멍멍|야옹|뽀삐|초코|콩이|두부|인절미/, () => '그건 강아지 키우게 되면 붙여 줘.'],
    [/홍길동/, () => '그건 신청서 견본에 있는 이름이잖아.'],
    [/^김수한무/, () => '출석 부르다 1교시 끝나겠다.'],
    [/왕자|공주|황제|임금|대통령|회장|재벌|부자/, () => '이름값 하려면 용돈부터 올려 줘.'],
    [/바보|멍청|똥|방귀|메롱|괴물|못난/, () => (plan.mom ? '그 이름은 엄마가 써.' : '그 이름은 아빠가 써.')],
    [/^(아들|딸|아이|애기|아기|자식|자녀|이름|몰라|모름|없음|미정|테스트|아무개)/, () => '성의 좀 보여 줘.'],
    [/^[김이박최정강조윤장임한오서신권황안송류홍][가-힣]{2}$/, () => '성까지 부르면 혼나는 줄 알잖아.'],
    [/^[a-z]+$/i, () => '그건 영어 학원에서 쓰는 이름이잖아.'],
    [
      /^(민준|서준|도윤|시우|예준|하준|주원|서연|서윤|지우|서현|하윤|지유|민서|이서|이준)$/,
      (n) => `우리 반에 ${calledName(n)}만 셋이야.`,
    ],
    [/^.$/, () => '시험지에 이름은 내가 제일 빨리 쓰겠다.'],
    [/^.{5,}$/, () => '시험지에 이름 쓰다 종 치겠다.'],
  ]
  // 이름에 못 쓰는 글자가 섞였을 때
  const spoiled = [
    [/\d/, '숫자는 빼 줘. 로봇 같아.'],
    [/[<>{}[\]\\/|=&;ㄱ-ㅎㅏ-ㅣ]/, '그건 어떻게 읽는 거야?'],
    [/\p{Extended_Pictographic}/u, '이모티콘은 선생님이 못 읽어.'],
    [/./u, '한글이나 영어로 써 줘.'],
  ]
  // 대답과 그때의 얼굴
  const answers = {
    child: [
      ['왜~', 'kids'],
      ['나 아무것도 안 했어!', 'startled'],
      ['응, 왜?', 'home'],
      ['숙제 다 했어!', 'proud'],
      ['지금 끄려고 했어!', 'uneasy'],
      ['잠깐만, 이것만 하고.', 'homefocus'],
    ],
    teen: [
      ['왜.', 'home'],
      ['어.', 'homefocus'],
      ['노크 좀.', 'startled'],
      ['이따가.', 'sleepy'],
      ['왜 또.', 'sulky'],
      ['밥이야?', 'giggle'],
    ],
  }
  // 이름을 자꾸 다시 뽑으면 아이도 할 말이 있다.
  const tired = {
    4: '또 바꿔?',
    7: '이름표 다 붙여 놨는데…',
    10: '할머니가 지어 준 걸로 하자.',
    14: '작명소에 돈 냈어?',
    19: '나 그냥 12번이라고 불러.',
  }
  function stepName(goal) {
    // 뒤에 나올 집 사진과 동네 사진을 미리 부른다.
    ;['daily', 'momdad4', 'rooms', 'homefocus', 'regions', 'moments3'].forEach(grab)
    if (typeof goal === 'string')
{
      plan = { girl: 1, mom: 1, diff: 1, area: 0, name: '', pick: [0, 0], seed: Date.now(), goal, fast: phone() }
      if (fast()) plan.area = luckyTown()
    }
    const pair = (key, tag, names) =>
      `<div class="st-pair" role="group" aria-label="${tag}"><i>${tag}</i>${names
        .map(([v, name]) => `<button type="button" data-${key}="${v}">${name}</button>`)
        .join('')}</div>`
    const seat = (who, controls) =>
      `<div class="st-seat ${who}"><p class="st-say" aria-live="polite"></p>
        <div class="st-bust"><canvas width="${SPRITE}" height="${SPRITE}"></canvas></div>${controls}</div>`
    const el = table(
      0,
      '새 교과서에 아이 이름을 써 주세요' +
        (fast() ? '' : '<small>성향은 아이마다 달라요. 키우면서 하나씩 알아 가요.</small>'),
      `<div class="st-den" aria-hidden="true"><canvas></canvas></div><i class="st-edge"></i>
      ${seat('me', pair('mom', '나는', rows('1,엄마 0,아빠')))}
      ${seat('kid', pair('girl', '아이는', rows('1,딸 0,아들')))}
      <div class="st-book${high() ? ' high' : ''}"><canvas class="st-cover" aria-hidden="true"></canvas>
        <p class="st-subject" aria-hidden="true"><b>국어</b><i>${high() ? '고1' : '5-1'}</i></p>
        <label class="st-label"><span>${high() ? '고등학교 1학년' : '5학년'} 3반 12번</span>
          <span class="st-line"><i>이름</i>
          <input type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false"
            enterkeyhint="done" aria-label="아이 이름" /></span></label>
        <button type="button" class="st-dice" aria-label="다른 이름 뽑기">
          <canvas width="22" height="22"></canvas></button>
      </div>${fast() ? lot() : ''}`,
      '',
      () => (!fast() ? stepHome() : offered() ? stepCareer(begin, stepName) : begin()),
    )
    const own = el.querySelector('.st-own')
    own?.addEventListener('click', () => {
      plan.fast = false
      stepHome()
    })
    const input = el.querySelector('input'),
      [mine, kids] = el.querySelectorAll('.st-seat'),
      nextText = el.querySelector('.st-next b'),
      replies = answers[high() ? 'teen' : 'child']
    let asked = 0,
      rolls = 0
    const draw = (box, sheet, i) =>
      ready([sheet], () => {
        const g = box.querySelector('.st-bust canvas').getContext('2d')
        g.clearRect(0, 0, SPRITE, SPRITE)
        g.drawImage(sprite(sheet, i), 0, 0)
      })
    const mother = () => draw(mine, 'family', parentCell(plan.mom, high()))
    // 그 얼굴이 아직 안 왔으면 웃는 얼굴로 둔다.
    const child = (mood) => {
      const sheet = fresh(mood) ? mood : 'kids'
      draw(kids, sheet, kidCell(sheet, plan.girl, high()))
    }
    const replay = (n, name) => {
      n.classList.remove(name)
      void n.offsetWidth
      n.classList.add(name)
    }
    const speak = (box, words) => {
      const p = box.querySelector('.st-say')
      if (p.textContent === words) return
      p.textContent = words
      replay(p, 'pop')
    }
    const press = () => {
      for (const key of ['mom', 'girl'])
        el.querySelectorAll(`[data-${key}]`).forEach((b) =>
          b.setAttribute('aria-pressed', +b.dataset[key] === plan[key]),
        )
    }
    // 지금 이름으로 부르고, 아이가 대답한다. word 가 있으면 그 말을 한다.
    const call = (word, mood = 'sulky') => {
      const n = calling()
      input.placeholder = givenNames[plan.girl][plan.pick[plan.girl]]
      nextText.textContent = named(n)
      speak(mine, /[가-힣]$/.test(n) ? n + particle(n, '아/야') + '!' : n + '!')
      const joke = plan.name && jokes.find(([test]) => test.test(n))
      const [said, face] = word
        ? [word, mood]
        : joke
          ? [joke[1](n), 'cheer']
          : replies[asked++ % replies.length]
      speak(kids, said)
      child(face)
    }
    // 비워 두면 뽑아 둔 이름이 다시 들어온다. 쓸 수 없는 글자는 칸을 떠날 때 지운다.
    const suggest = () => {
      input.value = calling()
      if (!plan.name) input.dataset.auto = input.value
    }
    // 휴대폰 자판은 칸에 남은 글자를 지우고 다시 써 가며 한글을 만든다. 쓰는 동안 칸을 고치면 앞 글자가
    // 지워지므로 여기서는 읽기만 하고, 다듬은 이름은 아래 단추와 부르는 말로 보여 준다.
    let wait = 0
    const typed = () => {
      const raw = input.value,
        clean = tidy(raw),
        half = /[ㄱ-ㅎㅏ-ㅣㆍᆞᆢ]$/.test(raw)
      plan.name = clean
      noise('tick')
      nextText.textContent = named(calling())
      const my = ++wait
      // 글자를 아직 만드는 중이면 부르지 않고 기다린다.
      later(half ? 900 : 320, () => {
        if (my !== wait) return
        // 끝에 남은 낱자는 쓰다 만 글자일 수 있어서, 글자가 하나도 없을 때만 묻는다.
        const rest = raw.replace(clean ? /[가-힣a-zA-Z\sㄱ-ㅎㅏ-ㅣㆍᆞᆢ]/g : /[가-힣a-zA-Z\s]/g, ''),
          extra = raw.replace(/[^가-힣a-zA-Z]/g, '').length > 6
        if (rest || extra) replay(el.querySelector('.st-label'), 'full')
        call(rest ? spoiled.find(([test]) => test.test(rest))[1] : extra ? '칸 모자라. 여섯 자까지만!' : '')
      })
    }
    input.addEventListener('input', typed)
    // 추천 이름은 지우지 않고 바로 새로 쓸 수 있어야 한다. 휴대폰은 골라 놓으면 복사 메뉴가 떠서 비워 준다.
    const offer = () => {
      if (plan.name) return
      if (!matchMedia('(pointer: fine)').matches) return (input.value = '')
      // 이미 골라 놓은 글자를 누르면 브라우저가 누름이 끝난 뒤에 풀어 버린다.
      input.setSelectionRange(0, 99)
      later(0, () => plan.name || input.setSelectionRange(0, 99))
    }
    input.addEventListener('focus', offer)
    input.addEventListener('click', offer)
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return
      e.preventDefault()
      // 누르고 있으면 집 고르기까지 그대로 넘어가 버린다.
      if (e.repeat) return
      // 휴대폰에서는 자판부터 내려 이름이 써진 책을 보여 준다.
      if (matchMedia('(pointer: fine)').matches) el.querySelector('.st-next').click()
      else input.blur()
    })
    input.addEventListener('blur', suggest)
    el.querySelectorAll('.st-pair button').forEach((b) =>
      b.addEventListener('click', () => {
        const key = b.dataset.mom ? 'mom' : 'girl'
        if (plan[key] === +b.dataset[key]) return
        plan[key] = +b.dataset[key]
        noise('pick')
        press()
        if (key === 'mom') {
          mother()
          return replay(mine.querySelector('.st-bust'), 'hop')
        }
        if (!plan.name) suggest()
        call()
        replay(kids.querySelector('.st-bust'), 'hop')
      }),
    )
    const dice = el.querySelector('.st-dice'),
      dots = dice.querySelector('canvas').getContext('2d')
    let rolling = false
    drawDice(dots, 5)
    dice.addEventListener('click', () => {
      if (rolling) return
      rolling = true
      plan.name = ''
      wait++
      rolls++
      dice.classList.add('roll')
      noise('knock')
      const pool = givenNames[plan.girl]
      const spin = (i) => {
        plan.pick[plan.girl] = (plan.pick[plan.girl] + 1) % pool.length
        suggest()
        drawDice(dots, 1 + ((i * 2 + plan.pick[plan.girl]) % 6))
        if (i) {
          noise('tick')
          return later(55 + (6 - i) * 14, () => spin(i - 1))
        }
        rolling = false
        dice.classList.remove('roll')
        noise('pop')
        call(tired[rolls])
        replay(kids.querySelector('.st-bust'), 'hop')
      }
      spin(still() ? 0 : 6)
    })
    suggest()
    ready(['town'], () => {
      const den = el.querySelector('.st-den canvas')
      den.width = 553
      den.height = 310
      den.getContext('2d').drawImage(scenery('town', 0), 0, 0)
      den.classList.add('on')
    })
    drawCover(el.querySelector('.st-cover'))
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true })
    mother()
    press()
    call()
  }
  // 골라 둔 집 한 줄. 마음에 안 들면 집과 동네를 직접 고르러 간다.
  function lot() {
    const v = presets[plan.diff]
    return `<div class="st-lot"><p><b>${towns[plan.area][0]}, ${v.name}</b>
      <span>월급 ${manwon(v.salary[0] + v.salary[1])}, 통장 ${manwon(v.bank)}</span></p>
      <button type="button" class="st-own">직접 고르기</button></div>`
  }
  function drawDice(g, n) {
    const p = plot(g, 0, 0)
    g.clearRect(0, 0, 22, 22)
    p('#2a1b33', 2, 0, 18, 22)
    p('#2a1b33', 0, 2, 22, 18)
    p('#fffdf3', 2, 2, 18, 18)
    p('#e7c9a4', 2, 17, 18, 3)
    p('#e7c9a4', 17, 2, 3, 18)
    const at = {
      1: [4],
      2: [2, 6],
      3: [2, 4, 6],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8],
    }[n]
    for (const i of at)
      p(n === 1 ? '#c9432f' : '#53446d', 4 + (i % 3) * 4 + 0, 4 + Math.floor(i / 3) * 4, 3, 3)
  }
  function drawCover(c) {
    c.width = 150
    c.height = 96
    const g = c.getContext('2d'),
      p = plot(g, 0, 0)
    // 바탕, 무늬, 구름, 앞뒤 언덕, 책등 셋
    const [base, dots, cloud, far, near, spine, edge, shine] = (
      high()
        ? '#5b3a66 #6e4a7a #cdb6da #8a6aa0 #6b4d86 #3f2549 #2c1834 #7f5a8c'
        : '#2f7f79 #3b9189 #d9f0e6 #5fb58a #3f9a6f #1f5e5a #174a47 #4aa39a'
    ).split(' ')
    p(base, 0, 0, 150, 96)
    for (let y = 0; y < 34; y++) for (let x = (y % 2) + 9; x < 150; x += 2) p(dots, x, y)
    p('#ffd873', 104, 9, 16, 16)
    p('#ffd873', 107, 7, 10, 20)
    p('#ffd873', 102, 12, 20, 10)
    p('#fff0bd', 107, 11, 5, 4)
    for (const [x, y, w] of rows('60,12,18 64,9,9 126,24,16 131,21,7')) p(cloud, x, y, w, 4)
    for (let x = 0; x < 150; x++)
      p(far, x, Math.round(48 - 9 * Math.sin((x + 20) / 26) - 2 * Math.sin(x / 7)), 1, 60)
    for (let x = 0; x < 150; x++) p(near, x, Math.round(58 - 6 * Math.sin((x - 30) / 19)), 1, 50)
    // 종이비행기
    const wing = rows('0,3 1,6 2,8 3,10 4,12 6,7 6,4 6,2')
    wing.forEach(([x, w], y) => p(y < 5 ? '#ffffff' : '#a9c3d6', 84 + x, 24 + y, w))
    for (let i = 0; i < 6; i++) p(cloud, 76 - i * 7, 29 + [0, 1, 3, 4, 3, 1][i], 3)
    // 책등과 닳은 모서리
    p(spine, 0, 0, 8, 96)
    p(edge, 7, 0, 1, 96)
    p(shine, 1, 0, 1, 96)
    p(edge, 0, 94, 150, 2)
  }
  // 둘째 걸음. 저녁 여섯 시에 찍은 사진 세 장 가운데 하나를 고른다.
  const digits = (n) => Math.abs(Math.round(n)).toLocaleString('ko-KR')
  const manwon = (n) => digits(n) + '만 원'
  const familyOf = () => {
    const { girl, mom, diff, area, seed } = plan
    return hire(startFamily({ girl, mom, diff, area, name: calling() }, seed), plan.trade)
  }
  // 셋이 함께 있는 거실, 혼자 숙제하는 방, 영수증을 들여다보는 부엌
  const evenings = () => [
    ['#e9b894', ['town', 0], rows('family,0.02,0.92 cheer,0.4,1')],
    ['#4a4270', ['rooms', (plan.girl ? 0 : 3) + (high() ? 2 : 0)], rows('homefocus,0.32,1')],
    ['#8a5f4a', ['daily', 1], rows('momdad4,0.26,1')],
  ]
  function snap(c, i) {
    const [color, back, cast] = evenings()[i]
    c.width = 320
    c.height = 224
    const g = c.getContext('2d')
    g.fillStyle = color
    g.fillRect(0, 0, 320, 224)
    ready([back[0], ...cast.map((v) => v[0])], () => {
      g.imageSmoothingEnabled = false
      g.drawImage(scenery(...back), -40, 0, 400, 224)
      g.imageSmoothingEnabled = true
      for (const [sheet, x, k] of cast) {
        const grown = high(),
          i = /^(family|momdad4)$/.test(sheet)
            ? parentCell(plan.mom, grown)
            : kidCell(sheet, plan.girl, grown)
        g.drawImage(sprite(sheet, i), x * 320, 230 - 208 * k, 208 * k, 208 * k)
      }
      c.classList.add('on')
    })
  }
  // 통장에 든 돈은 오만 원권 다발로 쌓아 보여 준다. 한 다발이 오백만 원이다.
  function drawCash(c, bank) {
    const n = Math.round(bank / 500),
      tall = n > 4 ? 3 : 2,
      wide = Math.ceil(n / tall)
    c.width = wide * 25 + 2
    c.height = 3 * 9 + 6
    const p = plot(c.getContext('2d'), 0, 0)
    for (let i = 0; i < n; i++) {
      const x = Math.floor(i / tall) * 25 + ((i % tall) % 2),
        y = c.height - 11 - (i % tall) * 9
      p('#2a1b33', x, y, 25, 11)
      p('#ffd98a', x + 1, y + 1, 23, 4)
      p('#fff0c4', x + 1, y + 1, 23)
      p('#eaa94a', x + 1, y + 5, 23, 5)
      p('#c97f2e', x + 1, y + 7, 23)
      p('#fffdf3', x + 9, y + 1, 6, 9)
      p('#e2503f', x + 11, y + 1, 2, 9)
    }
  }
  // 고른 집의 아이가 사진 위에서 한마디 한다. 숫자보다 이 말이 어떤 집인지 먼저 알려 준다.
  const homeWords = () =>
    high()
      ? [
          '이모는 아직도 나 의대 가는 줄 알아.',
          '저녁은 알아서 먹었어. 컵라면도 저녁이야.',
          '치킨은 25일에만 시켜. 그날이 월급날이야.',
        ]
      : [
          '이모가 나 의대 갈 거래. 나한테는 안 물어봤어.',
          '나 혼자 라면 끓여 먹어. 이제 잘해.',
          '치킨은 25일에만 먹어. 월급날이거든.',
        ]
  function stepHome() {
    remember()
    const sum = (n) => `<b>${digits(n)}<small>만 원</small></b>`
    const homes = presets.map(
      (v, i) =>
        `<button type="button" class="st-home" data-home="${i}"><span class="st-photo"><canvas></canvas>${
          i === 1 ? '<em>처음이면 여기</em>' : ''
        }<q class="st-quip">${homeWords()[i].replace('. ', '. <br>')}</q></span>
          <span class="st-words"><b>${v.name}</b><span class="st-tag">${v.tag}</span>
          <span class="st-purse"><span><i>월급</i>${sum(v.salary[0] + v.salary[1])}</span>
            <span><i>통장</i>${sum(v.bank)}<canvas aria-hidden="true"></canvas></span></span>
          <span class="st-pros"><i class="up">▲</i>${v.good}</span>
          <span class="st-pros"><i class="down">▼</i>${v.hard}</span></span></button>`,
    )
    const el = table(1, '어떤 집에서 키울까요?', `<div class="st-homes">${homes.join('')}</div>`, '', () =>
      stepTown(),
    )
    const cards = [...el.querySelectorAll('.st-home')]
    const refresh = () => {
      cards.forEach((b, i) => b.setAttribute('aria-pressed', i === plan.diff))
      el.querySelector('.st-next b').textContent = presets[plan.diff].name + '으로 할게요'
    }
    cards.forEach((b, i) => {
      snap(b.querySelector('.st-photo canvas'), i)
      drawCash(b.querySelector('.st-purse canvas'), presets[i].bank)
      b.addEventListener('click', () => {
        noise(plan.diff === i ? 'tap' : 'stamp')
        plan.diff = i
        plan.area = presets[i].area
        refresh()
      })
    })
    refresh()
  }

  // 셋째 걸음. 지도에서 살 동네를 고른다.
  const MW = 124,
    MH = 116
  const at = (lon, lat) => [4 + (lon - 125.9) * 16, 6 + (38.7 - lat) * 20]
  const coast =
    '126.1,37.75 126.7,37.95 127.1,38.2 127.8,38.32 128.35,38.62 128.6,38.2 128.95,37.75 129.35,37.2 ' +
    '129.45,36.8 129.4,36.3 129.6,36.02 129.45,35.6 129.35,35.35 129.2,35.13 128.85,35.05 128.65,34.75 ' +
    '128.4,34.82 128,34.68 127.7,34.62 127.35,34.45 126.95,34.4 126.5,34.25 126.15,34.5 126.35,34.9 ' +
    '126.25,35.2 126.45,35.6 126.6,35.95 126.45,36.35 126.1,36.7 126.45,36.95 126.8,37 126.6,37.35 ' +
    '126.35,37.55'
  // 동네 번호: 지도 위 자리, 이름표를 옮길 만큼, 정식 이름
  const pins = [
    [83, 19, 0, 0, '서울 은평구'],
    [109, 36, 0, 0, '강남 대치동'],
    [83, 36, 0, 0, '양천구 목동'],
    [109, 53, 0, 0, '분당 정자동'],
    [...at(128.63, 35.86), 4, -10, '대구 수성구'],
    [...at(127.89, 34.84), 1, 10, '경남 남해'],
    [...at(129.16, 35.16), 4, -7, '부산 해운대'],
    [109, 19, 0, 0, '노원구 중계동'],
    [83, 53, 0, 0, '안양 평촌'],
    [...at(127.38, 36.35), -5, -9, '대전 둔산동'],
    [...at(126.91, 35.13), -3, -8, '광주 봉선동'],
  ]
  function drawMap(c) {
    c.width = MW
    c.height = MH
    const g = c.getContext('2d'),
      p = plot(g, 0, 0)
    const m = make(MW, MH).getContext('2d')
    m.beginPath()
    coast.split(' ').forEach((v) => m.lineTo(...at(...v.split(',').map(Number))))
    m.fill()
    m.beginPath()
    m.ellipse(15, 107, 7, 3.4, -0.15, 0, 7)
    m.fill()
    for (const [x, y] of rows('8,97 12,100 6,91 30,97 46,93')) m.fillRect(x, y, 2, 2)
    const d = m.getImageData(0, 0, MW, MH).data
    const land = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && d[(y * MW + x) * 4 + 3] > 120
    const near = (x, y, r) => {
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (land(x + u, y + v)) return true
      return false
    }
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const odd = (x + y) % 2
        if (land(x, y)) {
          const rim = !land(x - 1, y) || !land(x + 1, y) || !land(x, y - 1) || !land(x, y + 1)
          p(rim ? '#7d9a5c' : !land(x, y + 2) ? '#b4c980' : odd && y % 4 === 0 ? '#d3e0a0' : '#dbe7ab', x, y)
        } else if (near(x, y, 1)) p('#d9f0e2', x, y)
        else if (near(x, y, 3)) p(odd ? '#a9d8d6' : '#94cbce', x, y)
        else p(y % 7 === 3 && (x + y * 3) % 23 < 5 ? '#8fc6cf' : '#7cb9c6', x, y)
      }
    // 산줄기와 큰길
    for (const [x, y] of rows('50,22 53,29 49,34 54,41 46,47 41,54 38,62 33,70 44,27 36,47')) {
      p('#8fae66', x, y, 1, 1)
      p('#8fae66', x - 1, y + 1, 3, 1)
      p('#a9c47c', x + 1, y + 2, 1, 1)
    }
    const road = (a, b) => {
      const n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))
      for (let i = 0; i < n; i += 1)
        if (i % 3 < 2)
          p('#fffaf0', Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n))
    }
    const seoul = at(126.98, 37.5)
    road(seoul, pins[9])
    road(pins[9], pins[4])
    road(pins[4], pins[6])
    road(pins[9], pins[10])
    road(pins[10], pins[5])
    for (const i of [4, 5, 6, 9, 10]) {
      const [x, y, dx, dy] = pins[i].slice(0, 4).map(Math.round)
      for (let k = 0; k <= 10; k++) p('#2a1b33', Math.round(x + (dx * k) / 10), Math.round(y + (dy * k) / 10))
      p('#2a1b33', x - 1, y - 2, 3, 5)
      p('#2a1b33', x - 2, y - 1, 5, 3)
      p('#ffce72', x - 1, y - 1, 3, 3)
    }
    // 수도권은 돋보기로 키운다
    const [sx, sy] = seoul.map(Math.round)
    g.fillStyle = '#ffe9b8'
    for (let i = 0; i < 44; i++) {
      if (i % 2) continue
      g.fillRect(sx + 5 + i, Math.round(sy - 5 - (i * 14) / 44), 1, 1)
      g.fillRect(sx + 5 + i, Math.round(sy + 5 + (i * 24) / 44), 1, 1)
    }
    p('#c9432f', sx - 5, sy - 5, 11)
    p('#c9432f', sx - 5, sy + 5, 11)
    p('#c9432f', sx - 5, sy - 5, 1, 11)
    p('#c9432f', sx + 5, sy - 5, 1, 11)
    // 자루
    for (let i = 0; i < 13; i++) p('#2a1b33', 112 + i, 62 + i, 8, 5)
    for (let i = 0; i < 12; i++) p(i < 2 ? '#c98a3c' : '#8a4a35', 113 + i, 63 + i, 5, 3)
    const glass = (x, y, k) => {
      const u = Math.max(0, Math.abs(x - 96) - (27 - k - 9)),
        v = Math.max(0, Math.abs(y - 36) - (28 - k - 9))
      return Math.abs(x - 96) <= 27 - k && Math.abs(y - 36) <= 28 - k && Math.hypot(u, v) <= 9
    }
    for (let y = 6; y < 67; y++)
      for (let x = 67; x < MW; x++) {
        if (!glass(x, y, 0)) continue
        if (!glass(x, y, 1)) p('#2a1b33', x, y)
        else if (!glass(x, y, 2)) p('#ffe3a0', x, y)
        else if (!glass(x, y, 3)) p('#d99a43', x, y)
        else if (!glass(x, y, 4)) p('#2a1b33', x, y)
        else {
          const river = 28 + Math.sin((x - 70) / 7) * 2.4,
            wet = Math.abs(y - river) < 1.9
          p(
            wet
              ? '#7cb9c6'
              : Math.abs(y - river) < 2.9
                ? '#b4c980'
                : (x + y) % 2 && y % 4 === 0
                  ? '#e2ecb8'
                  : '#eaf2c6',
            x,
            y,
          )
        }
      }
    // 돋보기에 비친 빛
    for (let i = 0; i < 7; i++) p('#ffffff', 74 + i, 19 - i, 2)
    // 돛단배
    p('#ffffff', 74, 73, 1, 7)
    for (let i = 0; i < 5; i++) p('#fff6df', 75, 74 + i, i + 1)
    p('#994235', 69, 81, 13, 2)
    p('#6d2f2a', 71, 83, 9, 1)
    p('#d9f0e2', 65, 84, 20)
  }
  // 한 달 월급이 어디로 가는지. 초5 때 돈이다. 고1부터 시작하는 집도 초5 때 이 동네에 살기 시작한다.
  // 첫 가계부와 같은 숫자가 나오게 셈은 monthMoney 에 맡긴다. 저녁을 다 쉬는 집을 하나 세워 물어본다.
  const lesson = () => acts.academy.fee[0]
  function budget(area) {
    const { girl, mom, diff, seed } = plan,
      z = { ...makeFamily({ girl, mom, diff, area }, seed), board: Array(7).fill('rest') },
      month1 = monthMoney(z, true),
      // 일주일에 학원을 몇 번까지 보내도 안 모자라나. 차비도 같이 나간다.
      nights = [1, 2, 3, 4, 5, 6, 7].filter(
        (n) => monthMoney({ ...z, board: z.board.map((k, i) => (i < n ? 'academy:1' : k)) }, true).net >= 0,
      ).length
    return {
      pay: month1.income,
      base: month1.living,
      rent: month1.housing,
      left: month1.net,
      nights,
      dry: month1.net < 0 ? dryMonth(z) : '',
      lent: Math.max(0, towns[area][1] - towns[presets[diff].area][1]),
    }
  }
  // 이대로면 통장이 비는 달. 설날과 자동차 보험까지 달마다 뺀다.
  function dryMonth(home) {
    const z = { ...home }
    for (; z.turn < 120; z.turn++) {
      z.현금 += monthMoney(z).net
      if (z.현금 < 0) return `${grades[year(z)]} ${month(z)}월`
    }
    return ''
  }
  const times = ['', '한', '두', '세', '네', '다섯', '여섯']
  function verdict({ left, nights, dry }) {
    if (left < 0 && high()) return '고1이면 벌써 마이너스 통장이에요.'
    if (left < 0) return dry ? `이대로면 ${dry}에 통장이 비어요.` : '학원에 안 보내도 다달이 돈이 모자라요.'
    if (!nights) return `학원은 일주일에 한 번만 가도 한 달에 ${lesson()}만 원이에요.`
    return nights > 6 ? '날마다 학원에 보내도 돈이 남아요.' : `학원은 일주일에 ${times[nights]} 번까지 보낼 수 있어요.`
  }
  const tone = ({ nights }) => (!nights ? 'low' : nights < 7 ? 'mid' : 'high')
  // 부동산 앱에서 보던 값 이름표
  const pin = (name, [x, y, dx, dy], cost, i) =>
    `<button type="button" class="st-pin" data-tone="${tone(cost)}" data-town="${i}"
      style="left:${((x + dx) / MW) * 100}%;top:${((y + dy) / MH) * 100}%"
      aria-label="${name}, 월세 ${manwon(cost.rent)}"><span><b>${cost.rent}</b><i>${name}</i></span></button>`
  function stepTown() {
    remember()
    const costs = towns.map((_, i) => budget(i))
    const el = table(
      2,
      high() ? '초5 때부터 어디에 살았나요?' : '어디에 살까요?',
      `<div class="st-map"><canvas aria-hidden="true"></canvas>
        ${towns.map((v, i) => pin(v[0], pins[i], costs[i], i)).join('')}
        <p class="st-key"><b>월세 (만 원)</b>${[
          ['high', '넉넉해요'],
          ['mid', '아껴야 해요'],
          ['low', '학원비가 모자라요'],
        ]
          .map(([k, v]) => `<span><i data-tone="${k}"></i>${v}</span>`)
          .join('')}</p>
        <canvas class="st-token" aria-hidden="true"></canvas></div>
      <section class="st-town" aria-live="polite">
        <div class="st-shot"><canvas></canvas><i aria-hidden="true"></i></div>
        <div class="st-about"><h2></h2><p></p></div>
        <div class="st-ride"><canvas aria-hidden="true"></canvas><p></p></div>
        <div class="st-pay"><p class="st-wage">월급 <b>${manwon(costs[0].pay)}</b></p>
          <div class="st-bar"><span class="live"></span><span class="rent"></span>
            <span class="left"></span></div>
          <p class="st-net"></p><p class="st-verdict"></p></div>
      </section>`,
      '',
      () => (offered() ? stepCareer() : begin()),
    )
    drawMap(el.querySelector('.st-map canvas'))
    const token = el.querySelector('.st-token'),
      spots = el.querySelectorAll('.st-pin'),
      $$ = (q) => el.querySelector(q)
    face(token, 'kids', kidCell('kids', plan.girl, high()))
    const refresh = (first) => {
      const i = plan.area,
        v = towns[i],
        cost = costs[i],
        { pay, base, rent, left, lent } = cost
      spots.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
      // 고른 이름표 옆으로 아이 얼굴이 폴짝 뛰어 온다. 돋보기 오른쪽 줄은 옆 동네 값을 가리지 않게 바깥에 선다.
      const aside = (spots[i].offsetWidth + token.offsetWidth) / 2 + 7
      token.style.left = spots[i].offsetLeft + (pins[i][0] > 100 ? aside : -aside) + 'px'
      token.style.top = spots[i].offsetTop + 'px'
      if (!first) {
        token.classList.remove('jump')
        void token.offsetWidth
        token.classList.add('jump')
      }
      const late = 22 * 60 + v[3]
      $$('.st-about h2').textContent = pins[i][4]
      $$('.st-about p').textContent = v[6]
      $$('.st-ride p').innerHTML =
        `큰 학원가까지 <b>${v[3]}분</b>. 밤 10시에 끝나면 집에 <b>${late < 23 * 60 ? 10 : 11}시 ${late % 60}분</b>에 와요.`
      // 월급 한 줄을 생활비와 월세가 차례로 먹고, 남는 만큼이 학원비다. 모자라면 월세가 줄 밖으로 넘친다.
      const whole = Math.max(pay, base + rent),
        share = (n) => (Math.max(0, n) / whole) * 100 + '%'
      const bar = $$('.st-bar')
      bar.style.setProperty('--live', share(base))
      bar.style.setProperty('--rent', share(Math.min(rent, pay - base)))
      bar.style.setProperty('--over', share(-left))
      bar.classList.toggle('over', left < 0)
      bar.querySelector('.live').innerHTML = `생활비 <b>${digits(base)}</b>`
      bar.querySelector('.rent').innerHTML = `월세 <b>${digits(rent)}</b>`
      $$('.st-net').className = `st-net ${cost.nights ? 'up' : 'down'}${left < 0 ? ' lack' : ''}`
      $$('.st-net').innerHTML =
        left < 0
          ? `<span>학원비는커녕</span> <b>▼ ${manwon(left)} 모자라요</b>`
          : `<span>학원비로 쓸 돈</span> <b>${cost.nights ? '▲' : '▼'} ${manwon(left)}</b>`
      $$('.st-verdict').textContent = verdict(cost) + (lent ? ' 모자란 보증금은 할머니가 빌려주세요. 다달이 갚지 않고 이사 나갈 때 돌려드려요.' : '')
      postcard($$('.st-shot canvas'), i)
      // 버스는 새 길을 다시 달린다.
      const road = $$('.st-ride canvas').cloneNode()
      $$('.st-ride canvas').replaceWith(road)
      drawRide(road, v[3])
      $$('.st-next b').textContent =
        v[0] + (high() ? '에 살았어요' : offered() ? '에서 살게요' : '에서 시작하기')
    }
    spots.forEach((b, i) =>
      b.addEventListener('click', () => {
        if (plan.area === i) return
        plan.area = i
        noise(costs[i].left < 0 ? 'spend' : 'pop')
        refresh()
      }),
    )
    refresh(true)
  }
  // ── 경력직 학부모 ─────────────────────────────────────
  // 한 아이를 다 키워 본 사람은 지난 판에서 겪은 일 하나를 들고 온다. 셋 가운데 하나만 고른다.
  // key, 어느 칸이 얼마나, fit: 지난 판에 얼마나 맞나(0 이면 안 나온다), say: [이름, 까닭]. {지난} 은 지난번 아이.
  // talk: 첫날 저녁 식탁에서 나, 짝, 나 순서로 하는 말. 고른 경력이 여기서 처음 티가 난다.
  const trades = [
    {
      key: 'folder',
      talk: ['여보, {이웃} 엄마가 설명회 같이 가재.', '저번에 받아 온 자료가 집에 두 상자나 있잖아.', '그래도 가 봐야지. 해마다 바뀌더라.'],
      gain: ['정보', 12],
      fit: (r) => 2 + (did(r, '정보') ? 3 : 0) + (r.made ? 1 : 0),
      say: (r) => [
        '설명회 자료를 안 버렸다',
        did(r, '정보')
          ? `지난번에 먼저 알아보고 움직인 일이 ${did(r, '정보')}번이다. 그때 모은 자료를 상자째 갖고 있다.`
          : '{지난}을/를 졸업시키면서 모은 입시 자료를 상자째 갖고 있다. 이번에는 처음부터 찾아볼 수 있다.',
      ],
    },
    {
      key: 'hush',
      talk: ['여보, {아이} 신발 날아간 거 봤지?', '봤지. 근데 왜 아무 말도 안 해?', '말해 봐야 싸우기만 해. 이따 치우겠지.'],
      gain: ['신뢰', 6],
      fit: (r) => (did(r, '밀기') ? 5 : 0),
      say: (r) => [
        '잔소리를 참을 줄 안다',
        `지난번에 {지난}한테 더 하라고 밀어붙인 일이 ${did(r, '밀기')}번이다. 이번에는 한 번 참고 나서 말한다.`,
      ],
    },
    {
      key: 'knock',
      talk: ['여보, 이제 {아이} 방 들어갈 때 노크하자.', '아직 5학년인데?', '지금부터 해야 중학교 때 열어 주더라.'],
      gain: ['신뢰', 6],
      fit: (r) => (did(r, '기다리기') ? 4 : 0),
      say: (r) => [
        '노크하고 기다릴 줄 안다',
        `지난번에 {지난}을/를 말없이 기다려 준 일이 ${did(r, '기다리기')}번이다. 방문도 대답을 듣고 연다.`,
      ],
    },
    {
      key: 'books',
      talk: ['여보, 문제집은 한 권 다 풀면 그다음 거 사자.', '갑자기 왜?', '돈 들어갈 데가 얼마나 많은지 이제 아니까.'],
      gain: ['현금', 60],
      fit: (r) => (r.money?.lessons >= 2500 ? 4 : r.money?.lessons >= 1000 ? 2 : 0),
      say: (r) => [
        '문제집은 다 풀고 산다',
        `지난번에 학원과 과외에 ${Math.round(r.money.lessons).toLocaleString('ko-KR')}만 원을 썼다. 이번에는 문제집 한 권도 다 풀면 산다.`,
      ],
    },
    {
      key: 'ledger',
      talk: ['여보, 월급날 이만큼은 먼저 떼어 놓자.', '치킨값도 떼어 놨어?', '그건 제일 먼저 떼어 놨지.'],
      gain: ['현금', 60],
      fit: (r) => (r.counts?.red >= 6 || r.money?.debt >= 300 ? 5 : 0),
      say: (r) => [
        '가계부부터 산다',
        r.counts?.red >= 6
          ? `지난번에는 ${r.counts.red}달이나 마이너스였다. 이번에는 월급날 먼저 떼어 놓는 돈이 있다.`
          : '지난번에 빚 갚느라 고생해서, 이번에는 월급날마다 모을 돈부터 떼어 놓는다.',
      ],
    },
    {
      key: 'album',
      talk: ['여보, {아이}이/가 졸업 앨범에 자기 사진은 왜 없냐는데.', '아직 안 찍었으니까 없지.', '그럼 오늘부터 찍자.'],
      gain: ['열정', 6],
      // 같은 아이를 다시 키울 때는 제 앨범을 볼 수 없다.
      fit: (r) => (recordFamily(r).name === calling() ? 0 : r.awards?.length ? 3 : 1),
      say: (r) => [
        '졸업 앨범을 보여 준다',
        r.awards?.length
          ? `지난번에 {지난}이/가 준 ‘${r.awards[0].name}’ 상장을 {아이}이/가 봤다. “이런 상도 있어? 나도 만들어 줄게.”`
          : '{지난} 앨범을 {아이}이/가 먼저 넘겨 봤다. “나도 크면 이렇게 돼?”',
      ],
    },
    {
      key: 'nap',
      talk: ['여보, 나 양말만 벗고 좀 누울게.', '저녁은 뭐 먹어?', '누워서 생각해 볼게.'],
      gain: ['체력', 8],
      fit: (r) => (stat(r, 'tired') >= 34 ? 2 : 1),
      say: () => [
        '집에 오면 눕고 본다',
        '아이를 졸업시켜 보니 내가 안 지쳐야 끝까지 간다. 이번에는 양말만 벗고 눕는다.',
      ],
    },
    {
      key: 'walk',
      talk: ['여보, 화요일 저녁 비워 놔.', '왜, 설명회야?', '아니, 둘이 걷는 날이야.'],
      gain: ['부부', 6],
      fit: (r) => (r.tie === 'twohomes' || stat(r, 'bond') < 42 ? 5 : r.tie === 'couple' ? 4 : 0),
      say: (r) => [
        '저녁에 부부끼리 걷는다',
        r.tie === 'couple'
          ? '지난번에는 {지난}이/가 졸업할 때까지 우리 둘 사이가 좋았다. 이번에도 둘이 걷는 시간부터 비워 둔다.'
          : '지난번에는 {지난}이/가 졸업할 때 우리 둘 사이가 많이 멀어져 있었다. 이번에는 둘이 걷는 시간부터 만든다.',
      ],
    },
    {
      key: 'mute',
      talk: ['여보, 나 학원 문자 알림 껐어.', '급한 연락이면 어떡해?', '급하면 전화하겠지.'],
      gain: ['예민', -8],
      fit: (r) => (r.credits?.evenings?.[0]?.[0] === '학원과 과외' && stat(r, 'stress') >= 42 ? 4 : 0),
      say: () => [
        '학원 문자 알림을 껐다',
        '지난번에는 학원 가는 저녁이 제일 많았고 {지난}이/가 힘들어했다. 이번에는 학원 문자를 저녁에 한 번만 본다.',
      ],
    },
    {
      key: 'shoes',
      talk: ['여보, {아이} 체육복이 현관에 그대로 있네.', '내가 갖다줄까?', '아니. 앉아 있어.'],
      gain: ['자율', 5],
      fit: (r) => (stat(r, 'steady') < 50 ? 3 : r.tie === 'separate' ? 3 : 0),
      say: (r) => [
        '놓고 간 준비물은 안 갖다준다',
        r.tie === 'separate'
          ? '지난번에는 {지난}이/가 뭐든 혼자 하는 아이로 졸업했다. 이번에도 준비물은 스스로 챙기게 한다.'
          : '지난번에는 {지난}이/가 꾸준히 하는 걸 끝까지 힘들어했다. 이번에는 놓고 간 준비물을 현관에 그냥 둔다.',
      ],
    },
    {
      key: 'mate',
      talk: ['여보, 담임 선생님 번호 당신 전화기에도 넣었어.', '전화 오면 나 뭐라고 해?', '일단 네, 네 하고 들으면 돼.'],
      gain: ['다른신뢰', 6],
      fit: (r) => (r.tie === 'myside' ? 5 : stat(r, 'partner') < 55 ? 2 : 0),
      say: () => [
        '학부모 일을 반으로 나눈다',
        '지난번에는 {지난}이/가 {짝}보다 나를 더 찾았다. 이번에는 선생님 번호를 {짝} 전화기에도 넣었다.',
      ],
    },
    {
      key: 'lights',
      talk: ['여보, 이제 열 시면 거실 불 끌 거야.', '나 드라마 보는데?', '불 끄고 봐. 극장 같고 좋잖아.'],
      gain: ['피로', -8],
      fit: (r) => (stat(r, 'tired') >= 40 || r.tie === 'breath' ? 4 : 0),
      say: () => [
        '열 시에 거실 불을 끈다',
        '지난번에는 {지난}이/가 많이 피곤한 채로 졸업했다. 이번에는 거실 불부터 일찍 끄기로 했다.',
      ],
    },
  ]
  // 지난 판에 그 방식을 고른 횟수. 기록에는 화면에 보이는 이름(endings.js 의 wayText)으로 남아 있다.
  const wayNames = { 정보: '알아보기', 밀기: '밀어붙이기' },
    did = (r, way) => r.style?.top?.find(([name]) => name === (wayNames[way] || way))?.[1] || 0,
    stat = (r, key) => r.metrics?.[key] ?? 55
  const lastBook = () => (typeof archiveKey === 'undefined' ? null : read(archiveKey, [])[0])
  // 1회차에는 아무것도 안 보인다. 고1부터 시작하는 집은 앞의 다섯 해가 저절로 지나가서 덤을 주지 않는다.
  const offered = () => !high() && roundOf(null) > 1 && !!lastBook()
  // 지난 판에 맞는 것부터 셋. 같은 칸을 올리는 것은 하나만 넣고, 비슷하게 맞으면 그 판의 번호로 섞는다.
  function tradesFor(r) {
    const seed = r.origin?.seed || 1,
      seen = new Set()
    return trades
      .map((v) => ({ ...v, rank: v.fit(r) && v.fit(r) + randomAt(seed, 'trade/' + v.key) }))
      .filter((v) => v.rank)
      .sort((a, b) => b.rank - a.rank)
      .filter((v) => !seen.has(v.gain[0]) && seen.add(v.gain[0]))
      .slice(0, 3)
      .map(({ key, gain, say }) => ({ key, gain, say: say(r) }))
  }
  // 가족을 만든 바로 뒤에 덤을 얹는다. 첫 가계부는 이 돈을 가지고 시작한 것으로 센다.
  function hire(z, key) {
    const v = key && trades.find((row) => row.key === key),
      r = lastBook()
    if (!v || !r) return z
    const [k, n] = v.gain
    z[k] = k === '현금' ? z[k] + n : limit(z[k] + n)
    if (z.monthStart != null) z.monthStart = z.현금
    z.flags.veteran = key
    const [name, why] = v.say(r)
    note(z, name, tell(z, why, { 지난: pastName(r) }), 'fridge')
    return z
  }
  const pastName = (r) => tell(recordFamily(r), '{아이}')
  const gainNames = {
    ...{ 다른신뢰: '사이', 신뢰: '사이', 부부: '사이', 현금: '', 정보: '입시 정보' },
    ...{ 예민: '짜증', 피로: '피곤함', 열정: '의욕', 자율: '스스로 하기' },
  }
  const gainOf = (z, [k, n]) => {
    const who = {
      다른신뢰: `${z.name}<u>♥</u>${tell(z, '{짝}')}`,
      신뢰: `${z.name}<u>♥</u>나`,
      부부: '우리 부부',
      현금: '통장',
    }[k]
    const mine = ['정보', '체력', '예민'].includes(k),
      by = `${n > 0 ? '+' : '−'}${Math.abs(n)}${k === '현금' ? '만' : ''}`
    return `<i>${who || (mine ? '나' : z.name)}</i>${gainNames[k] ?? k} <b>${by}</b>`
  }
  // 넷째 걸음. 식탁에 지난번 증명서를 펴 놓고, 할 줄 아는 일 셋 가운데 하나에 도장을 찍는다.
  function stepCareer(go = begin, back) {
    remember()
    const r = lastBook(),
      z = makeFamily(setup, plan.seed),
      past = recordFamily(r),
      list = tradesFor(r),
      say = (text) => tell(z, text, { 지난: pastName(r) })
    if (!list.some((v) => v.key === plan.trade)) plan.trade = list[0].key
    const row = (k, v) => `<p><span>${k}</span><b>${v}</b></p>`
    const el = table(
      3,
      '지난번에 뭘 배웠나요?',
      `<section class="st-cert"><h2>학부모 경력 증명서</h2>
        ${row('키운 아이', past.name)}
        ${r.origin ? row('살던 곳', `${towns[past.area]?.[0] || ''} ${presets[past.family.diff]?.name || ''}`) : ''}
        ${row('키운 동안', past.rewind ? `${past.rewind}부터 졸업까지` : '초5부터 고3까지 8년')}
        ${r.style?.alias ? row('별명', r.style.alias) : ''}
        ${row('그만둔 까닭', '아이가 졸업함')}
        <p class="st-swear">${r.short ? '위 사람이 고3 한 해를 끝까지 함께했음을 증명합니다.' : '위 사람이 아이 하나를 다 키웠음을 증명합니다.'}</p>
        <i class="st-stamp" aria-hidden="true">학부모<br>졸업</i></section>
      <div class="st-trades" role="group" aria-label="하나만 고르세요">${list
        .map(
          (v) =>
            `<button type="button" class="st-trade" data-trade="${v.key}"><b>${say(v.say[0])}</b>
              <span class="st-why">${say(v.say[1])}</span><em>${gainOf(z, v.gain)}</em></button>`,
        )
        .join('')}</div>`,
      '이 경력으로 시작하기',
      () => go(),
      back,
    )
    const cards = [...el.querySelectorAll('.st-trade')]
    const refresh = () => cards.forEach((b) => b.setAttribute('aria-pressed', b.dataset.trade === plan.trade))
    cards.forEach((b) =>
      b.addEventListener('click', () => {
        plan.trade = b.dataset.trade
        noise('stamp')
        refresh()
      }),
    )
    refresh()
  }
  // 졸업 앨범에서 같은 아이를 다시 키울 때도 경력 하나를 고르고 들어간다(books.js). done 이 새로 시작할 집을 받는다.
  function careerStep(z, done) {
    // 이어받은 집은 물려받은 살림이 있어서 경력을 따로 안 고른다. 처음과 똑같은 살림으로 시작한다.
    if (z.elder) return done(startFamily({ ...z.family, name: z.name, area: z.area, elder: z.elder }, z.seed))
    const old = plan
    plan = { ...plan, ...z.family, area: z.area, name: z.name, seed: z.seed, goal: '', trade: '' }
    if (!offered()) {
      const house = familyOf()
      plan = old
      return done(house)
    }
    home(true)
    stepCareer(
      () => done(familyOf()),
      () => {
        plan = old
        home(true)
      },
    )
  }
  // ── 고3 한 해 ─────────────────────────────────────────
  // 앞의 일곱 해를 엔진이 굴린 집 세 채가 카드로 깔린다. 고르면 지난 일을 두세 줄로 보고 바로 고3 3월이다.
  // 굴리는 데 한 채에 1초 안팎이 걸려서, 화면이 멈추지 않게 조금씩 나눠 굴리고 다 된 집부터 뒤집는다.
  let houses = { seed: 0, used: [], list: [] }
  const yearsPast = ['초5', '초6', '중1', '중2', '중3', '고1', '고2']
  // 조금씩 굴린다. 화면이 바뀌면 멈춘다.
  function growing(work, tick, done) {
    const mine = turn,
      step = () => {
        if (mine !== turn) return
        const r = work.step(14)
        if (r) return done(r)
        tick?.(work.part)
        setTimeout(step, 0)
      }
    step()
  }
  function desk(cls, back, ask, body, foot) {
    const el = paint(
      `<div class="st st-make st-only ${cls}">
        <div class="st-top">${btn('◀ 뒤로', back, 'st-small st-back-step')}<p class="st-span">고3 3월부터 졸업까지</p></div>
        <h1 class="st-ask">${ask}</h1>
        <div class="st-set">${body}</div>
        <div class="st-foot">${foot}</div>
      </div>`,
    )
    el.style.backgroundImage = wood()
    fence()
    noise('page')
    return el
  }
  function stepYear(fresh) {
    if (fresh || !houses.list.length) {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1
      houses = { seed, used: houses.list.map((r) => r.kind), list: lastYear.deal(seed, houses.list.map((r) => r.kind)) }
    }
    const list = houses.list
    const el = desk(
      'st-deal',
      () => home(true),
      '어느 집 고3을 키워 볼까요?',
      `<div class="st-houses">${list
        .map(
          (_, i) =>
            `<button type="button" class="st-house" data-house="${i}" disabled style="--i:${i}">
              <span class="st-wait"><b>초5</b><i></i><small>고3까지 키우는 중이에요</small></span></button>`,
        )
        .join('')}</div>`,
      `<div class="st-under">${typeof vowCard !== 'undefined' ? vowCard.weekButton() : ''}${btn('다른 집 보기', () => stepYear(true), 'st-again')}${btn(
        '고1, 고2부터 하기',
        () => wipe(() => stepName('jump')),
        'st-longer',
      )}</div>`,
    )
    const cards = [...el.querySelectorAll('.st-house')]
    const show = (i) => {
      const { z, kind } = list[i],
        w = lastYear.words(z, kind),
        b = cards[i]
      b.innerHTML = `<span class="st-scene">${photoWithUs({ place: w.place, who: w.who, face: w.face, turn: z.turn }, z)}</span>
        <span class="st-who"><b>${w.name}</b><small>${z.name}, ${w.home}</small><small>${tell(z, '나는 {나}, 아이는 {딸}')}</small>
          <span class="st-facts">${w.facts.map(([k, v]) => `<i>${k} <u>${v}</u></i>`).join('')}</span></span>`
      b.disabled = false
      b.classList.replace('run', 'up')
      b.addEventListener('click', () => {
        noise('pick')
        stepPast(i)
      })
    }
    const next = (i) => {
      if (i >= list.length) return
      if (list[i].z) {
        cards[i].classList.add('run')
        show(i)
        return next(i + 1)
      }
      const label = cards[i].querySelector('b'),
        bar = cards[i].querySelector('i')
      cards[i].classList.add('run')
      growing(
        lastYear.grower(list[i], () => list.map((r) => r.kind)),
        (part) => {
          label.textContent = yearsPast[Math.min(6, Math.floor(part * 7))]
          bar.style.setProperty('--part', Math.round(part * 100) + '%')
        },
        (r) => {
          list[i] = { ...list[i], ...r }
          noise('pop')
          show(i)
          next(i + 1)
        },
      )
    }
    next(0)
  }
  // 고른 집의 지난 일곱 해. 이름은 여기서 바꿀 수 있다. 지난 글에도 이름이 들어 있어서 같은 씨앗으로 다시 굴린다.
  function stepPast(i) {
    const r = houses.list[i],
      { z, kind } = r,
      w = lastYear.words(z, kind),
      photo = z.keepsakes.filter((k) => k.place != null).at(-1)
    const el = desk(
      'st-past',
      () => stepYear(),
      tell(z, '{아이}의 지난 일곱 해'),
      `<div class="st-shown">${
        photo ? `${photoWithUs(photo, z)}<p><b>${grades[photo.grade]}</b> ${photo.title}</p>` : ''
      }</div>
      <ul class="st-lines">${w.lines.map(([when, text]) => `<li><b>${when}</b><span>${text}</span></li>`).join('')}</ul>
      <label class="st-rename"><span>${z.family.girl ? '딸' : '아들'} 이름</span>
        <input type="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="아이 이름" />
        <small>바꿔도 돼요</small></label>`,
      btn(`<b>${calledName(z.name) + particle(calledName(z.name), '과/와')} 고3 시작하기</b>`, () => enter(), 'st-go st-next'),
    )
    const input = el.querySelector('input'),
      go = el.querySelector('.st-next')
    input.value = z.name
    let busy = false,
      wanted = false
    const enter = () => {
      // 이름 칸을 떠나자마자 눌렀으면 다시 굴리는 것이 끝난 뒤에 시작한다.
      if (busy) return (wanted = true)
      const mine = lastYear.settle(structuredClone(houses.list[i].z))
      mine.edition = String(crypto.getRandomValues(new Uint32Array(1))[0])
      moveInto(mine)
    }
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return
      e.preventDefault()
      input.blur()
    })
    input.addEventListener('blur', () => {
      const name = tidy(input.value) || z.name
      input.value = name
      if (name === houses.list[i].z.name || busy) return
      busy = true
      go.querySelector('b').textContent = `이름을 ‘${name}’${particle(name, '으로/로')} 바꾸는 중`
      growing(lastYear.grower(lastYear.again(r, { ...r.options, name })), null, (v) => {
        houses.list[i] = { ...r, z: v.z, options: { ...r.options, name } }
        if (wanted) {
          busy = false
          return enter()
        }
        stepPast(i)
      })
    })
  }
  // ── 동네 엽서 ─────────────────────────────────────────
  // 느린 회선에서 동네 사진(regions)을 받는 동안 붙여 두는, 점으로 찍은 엽서다.
  const PW = 112,
    PH = 63
  function kit(g) {
    const p = plot(g, 0, 0)
    let seed = 5
    const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const sky = (...cols) => {
      for (let y = 0; y < PH; y++)
        for (let x = 0; x < PW; x++) {
          const t = (y / 46) * (cols.length - 1) + ((x + y) % 2) * 0.5
          p(cols[Math.min(cols.length - 1, Math.floor(t))], x, y)
        }
    }
    const sun = (x, y, r, col, core) => {
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          const d = Math.hypot(u, v)
          if (d <= r + 0.3) p(d < r - 1.4 ? core : col, x + u, y + v)
        }
    }
    // 산: 꼭대기들을 이어 그린다. 밝은 쪽은 왼쪽이다.
    const range = (dark, light, base, tops) => {
      for (let x = 0; x < PW; x++) {
        let y = base,
          lit = false
        for (const [cx, cy, slope] of tops) {
          const h = cy + Math.abs(x - cx) * slope
          if (h < y) {
            y = h
            lit = x < cx
          }
        }
        y = Math.round(y + ((x * 7) % 5 === 0 ? 1 : 0))
        if (y < base) {
          p(dark, x, y, 1, base - y)
          if (lit) p(light, x, y, 1, Math.min(base - y, 9 - ((x * 3) % 4)))
        }
      }
    }
    const flats = (x, y, w, h, wall, shade, glass, lit) => {
      p('#2a1b33', x - 1, y - 1, w + 2, h + 1)
      p(wall, x, y, w, h)
      p(shade, x + w - 2, y, 2, h)
      for (let v = y + 2; v < y + h - 2; v += 4)
        for (let u = x + 2; u < x + w - 3; u += 4) p(any() < (lit ?? 0.2) ? '#ffe08a' : glass, u, v, 2, 2)
    }
    const tree = (x, y, r, dark, mid, light) => {
      p('#5a3a33', x - 1, y, 2, 6 + r / 2)
      for (let v = -r; v <= r; v++)
        for (let u = -r - 1; u <= r + 1; u++) {
          const d = Math.hypot(u / 1.12, v) + (((u * 5 + v * 3) % 4) - 1.5) * 0.22
          if (d <= r) p(u + v < -r * 0.5 ? light : u + v > r * 0.55 ? dark : mid, x + u, y - r + v + 1)
        }
    }
    const car = (x, y, col, night) => {
      p('#2a1b33', x - 1, y + 2, 13, 5)
      p('#2a1b33', x + 1, y - 1, 8, 4)
      p(col, x, y + 2, 11, 3)
      p(night ? '#4d5b86' : '#cfeef2', x + 2, y, 6, 2)
      p('#1a1424', x + 1, y + 5, 2, 2)
      p('#1a1424', x + 8, y + 5, 2, 2)
      if (night) {
        p('#fff3b0', x + 10, y + 2, 2, 2)
        p('#e24a3b', x, y + 3, 1, 1)
      }
    }
    const bus = (x, y, col) => {
      p('#2a1b33', x - 1, y - 1, 21, 11)
      p(col, x, y, 19, 8)
      p('#fff6df', x, y + 5, 19, 1)
      for (let i = 0; i < 4; i++) p('#cfeef2', x + 2 + i * 4, y + 1, 3, 3)
      p('#1a1424', x + 3, y + 8, 3, 2)
      p('#1a1424', x + 13, y + 8, 3, 2)
    }
    const road = (y, col = '#5b5570') => {
      p('#2a1b33', 0, y - 1, PW, 1)
      p(col, 0, y, PW, PH - y)
      for (let x = 3; x < PW; x += 12) p('#ffe9b8', x, y + Math.floor((PH - y) / 2), 6)
    }
    const water = (y, col, light, h = PH - y) => {
      p(col, 0, y, PW, h)
      for (let i = 0; i < 34; i++)
        p(light, Math.floor(any() * PW), y + 1 + Math.floor(any() * (h - 1)), 2 + Math.floor(any() * 5))
    }
    // 도트 글꼴은 12픽셀로 그려야 칸이 딱 맞는다.
    const word = (text, x, y, col) => {
      const w = text.length * 12 + 2,
        t = make(w, 14).getContext('2d', { willReadFrequently: true })
      t.font = '12px Gal, monospace'
      t.fillText(text, 0, 11)
      const d = t.getImageData(0, 0, w, 14).data
      for (let v = 0; v < 14; v++)
        for (let u = 0; u < w; u++) if (d[(v * w + u) * 4 + 3] > 120) p(col, x + u, y + v)
    }
    const sign = (text, x, y, w, back) => {
      p('#2a1b33', x - 1, y - 1, w + 2, 15)
      p(back, x, y, w, 13)
      word(text, x + Math.round((w - text.length * 12) / 2), y + 1, '#ffffff')
    }
    return { p, any, sky, sun, range, flats, tree, car, bus, road, water, word, sign }
  }
  const cardsOf = [
    // 은평구: 바위산 아래 붉은 벽돌집과 초록 마을버스
    (k) => {
      k.sky('#8ecbe6', '#a9daea', '#cdeaec', '#eef4df')
      k.range('#8f8fa8', '#d9d6df', 40, rows('30,6,1.1 44,11,1.3 66,4,0.95 86,13,1.2'))
      k.range('#4f8a5b', '#74ad6a', 44, rows('14,25,0.5 50,27,0.35 84,24,0.45 108,27,0.6'))
      for (const [x, y, w, c] of rows(
        '2,32,21,#b8614b 26,35,18,#a85340 47,31,22,#c47052 72,34,18,#ad5945 93,30,19,#bd6850',
      )) {
        k.flats(x, y, w, 21, c, '#8d4438', '#f7dcb8', 0.35)
        k.p('#5f7f9a', x + 3, y - 4, 5, 3)
      }
      k.road(53)
      k.tree(24, 46, 4, '#3d7a4c', '#5f9f58', '#8cc06c')
      k.tree(91, 46, 4, '#3d7a4c', '#5f9f58', '#8cc06c')
      k.bus(50, 48, '#4f9f63')
    },
    // 대치동: 밤 열 시의 학원 건물과 줄 선 차
    (k) => {
      k.sky('#1f1b3d', '#2c2554', '#46336b', '#6d4478')
      k.flats(0, 6, 25, 50, '#6a5a86', '#4b3f66', '#3a3158', 0.72)
      k.flats(27, 0, 28, 56, '#7a6694', '#564770', '#3a3158', 0.78)
      k.flats(57, 9, 24, 47, '#665685', '#473c63', '#3a3158', 0.74)
      k.flats(83, 3, 29, 53, '#725f8e', '#50426b', '#3a3158', 0.8)
      k.sign('수학', 0, 23, 25, '#c9432f')
      k.sign('영어', 28, 15, 26, '#2f6fae')
      k.sign('국어', 28, 32, 26, '#2f8f6a')
      k.sign('논술', 56, 26, 26, '#d9822f')
      k.sign('과학', 85, 16, 26, '#7a4fb0')
      k.sign('수학', 85, 33, 26, '#c9432f')
      k.road(52, '#3b3553')
      for (const [x, c] of rows(
        '1,#d8d3e6 15,#8b3f45 29,#e9e4f2 43,#4a5a86 57,#ffce4f 71,#dcd6ea 85,#6b7390 99,#a94b3f',
      ))
        k.car(x, 49, c, true)
    },
    // 목동: 큰 나무 사이 아파트, 꽉 찬 주차장
    (k) => {
      k.sky('#f6c08e', '#fbd3a0', '#ffe6b8', '#fff1cf')
      for (const [x, y] of rows('3,9 31,5 59,10 87,6'))
        k.flats(x, y, 21, 44, '#e9d6bf', '#c9ad95', '#9fb7c4', 0.3)
      for (const x of [2, 26, 55, 82, 110]) k.tree(x, 33, 9, '#38703f', '#58964d', '#8bbf60')
      k.p('#2a1b33', 0, 44, PW)
      k.p('#6b667e', 0, 45, PW, 18)
      for (let i = 0; i < 8; i++) {
        k.p('#f4ead2', i * 14, 45, 1, 9)
        k.car(
          2 + i * 14,
          46,
          ['#e9e4f2', '#53627f', '#a94b3f', '#d8d3e6', '#3b3553', '#e8c15a', '#8fa9b8', '#e9e4f2'][i],
        )
        k.car(
          2 + i * 14,
          56,
          ['#53627f', '#e9e4f2', '#d8d3e6', '#8b3f45', '#d8d3e6', '#6b7390', '#e9e4f2', '#4f8a6a'][i],
        )
      }
    },
    // 분당: 탄천 징검다리와 광역버스
    (k) => {
      k.sky('#9bd4ea', '#b8e2ec', '#dcf0e8')
      for (const [x, y, w] of rows('4,8,13 20,2,14 38,12,13 70,4,14 88,9,14'))
        k.flats(x, y, w, 30, '#dfe6ee', '#aebccc', '#7fa3bd', 0.1)
      k.p('#2a1b33', 0, 27, PW, 1)
      k.p('#c9c2cc', 0, 28, PW, 5)
      k.p('#8f8798', 0, 33, PW, 1)
      for (const x of [18, 54, 90]) k.p('#a39bab', x, 34, 5, 8)
      k.bus(60, 18, '#d5483a')
      k.p('#79b35f', 0, 40, PW, 23)
      k.water(44, '#6fb3cf', '#a9dcea', 13)
      for (let i = 0; i < 6; i++) {
        k.p('#2a1b33', 36 + i * 7, 48 + (i % 2), 6, 4)
        k.p('#d9d2c6', 37 + i * 7, 48 + (i % 2), 4, 2)
      }
      for (const x of [9, 101]) {
        k.p('#5a3a33', x, 34, 3, 12)
        for (let i = -10; i <= 10; i++)
          k.p(
            ['#4f8a45', '#7ab356', '#a5cf74'][(i + 12) % 3],
            x + 1 + i,
            Math.round(20 + (i * i) / 13),
            1,
            Math.round(20 - (i * i) / 24 + ((i * 5) % 4)),
          )
      }
    },
    // 수성구: 끓는 여름과 오리배
    (k) => {
      k.sky('#5fb8e0', '#8fd0e6', '#ffe9b0')
      k.sun(91, 12, 8, '#ffb347', '#fff0a8')
      for (const [x, y] of rows('91,0 104,12 78,12 82,3 100,3 82,21 100,21')) k.p('#ffb347', x - 1, y, 2, 2)
      k.range('#5c8a6d', '#7fac7a', 36, rows('22,16,0.55 58,21,0.5 98,25,0.6'))
      for (const [x, y, w] of rows('2,22,12 16,18,13 31,24,11 66,23,12 80,27,11'))
        k.flats(x, y, w, 15, '#f1e3d0', '#cdb49c', '#94aebf', 0.1)
      k.water(37, '#58a9c9', '#a5dcea')
      for (const [x, y, d] of rows('24,45,1 66,50,1 92,42,0')) {
        k.p('#2a1b33', x - 1, y + 2, 16, 6)
        k.p('#fff6df', x, y + 3, 14, 4)
        k.p('#2a1b33', x + 9, y - 5, 6, 8)
        k.p('#ffffff', x + 10, y - 4, 4, 8)
        k.p('#f59a3a', x + 14, y - 2, 3, 2)
        k.p('#2a1b33', x + 12, y - 3)
        k.p(d ? '#e24a3b' : '#2f8f6a', x + 1, y, 7, 3)
        k.p('#d9f0f6', x - 3, y + 8, 20)
      }
    },
    // 남해: 바다로 내려가는 다랑논과 막차 끊긴 정류장
    (k) => {
      k.sky('#ffd9a0', '#ffe7bd', '#d9efe6')
      k.sun(26, 19, 5, '#ffb347', '#fff3c4')
      k.water(24, '#4fa3c4', '#a5dcea')
      for (const [x, y, w, h] of rows('2,21,17,5 40,20,24,6 48,17,10,4')) k.p('#5c8a7d', x, y, w, h)
      k.p('#ffffff', 20, 33, 1, 5)
      k.p('#fff6df', 21, 34, 3, 3)
      k.p('#994235', 16, 38, 11, 2)
      for (let i = 0; i < 6; i++) {
        const x = 66 - i * 9,
          y = 27 + i * 6
        k.p(i % 2 ? '#d9c95f' : '#8fbf5a', x, y, PW, 6)
        k.p('#5f7f45', x, y + 5, PW)
        k.p('#b9a88c', x - 1, y, 2, 6)
      }
      k.p('#2a1b33', 81, 34, 26, 2)
      k.p('#c9583f', 82, 31, 24, 3)
      k.p('#2a1b33', 84, 36, 2, 15)
      k.p('#2a1b33', 102, 36, 2, 15)
      k.p('#8a5a45', 87, 45, 14, 2)
      k.p('#5a3a33', 88, 47, 2, 4)
      k.p('#5a3a33', 98, 47, 2, 4)
      k.p('#2a1b33', 75, 33, 1, 18)
      k.sun(75, 31, 3, '#2f6fae', '#ffffff')
    },
    // 해운대: 긴 다리와 바닷가 고층 건물
    (k) => {
      k.sky('#6fb9e6', '#9fd3ee', '#ffe2bf', '#ffcfa8')
      k.water(33, '#3f94bd', '#93d0e4', 18)
      const line = (x) => 15 + Math.abs(((x - 6) % 36) - 18) * -0.72 + 13
      for (let x = 0; x < 76; x++) {
        k.p('#f4ead2', x, Math.round(line(x)), 1, 1)
        if (x % 4 === 0) k.p('#dfe6ee', x, Math.round(line(x)), 1, Math.max(0, 30 - Math.round(line(x))))
      }
      for (const x of [5, 41]) {
        k.p('#2a1b33', x - 1, 11, 5, 26)
        k.p('#eef2f6', x, 12, 3, 24)
      }
      k.p('#2a1b33', 0, 29, 80, 4)
      k.p('#f4f0e6', 0, 30, 80, 2)
      k.flats(74, 4, 11, 44, '#9cc3da', '#6d97b4', '#d9f0f6', 0.12)
      k.flats(87, 0, 12, 48, '#aecfe2', '#7aa3bf', '#e4f5fa', 0.12)
      k.flats(101, 7, 11, 41, '#93bbd3', '#668fac', '#d2ebf3', 0.12)
      k.p('#f3dfb0', 0, 48, PW, 15)
      k.p('#fff7e2', 0, 47, PW, 2)
      for (let i = 0; i < 26; i++) k.p('#dcc28e', Math.floor(k.any() * PW), 51 + Math.floor(k.any() * 11), 2)
      for (const [x, y] of rows('20,8 30,5 58,9')) {
        k.p('#ffffff', x, y, 3)
        k.p('#ffffff', x + 4, y, 3)
        k.p('#ffffff', x + 3, y + 1)
      }
      for (const [x, c] of rows('14,#e24a3b 44,#ffce4f')) {
        k.p('#2a1b33', x + 5, 50, 1, 9)
        k.p(c, x, 49, 11, 3)
        k.p(c, x + 2, 47, 7, 2)
      }
    },
    // 중계동: 은행나무 사거리와 간판
    (k) => {
      k.sky('#8fbfe6', '#b5d8ec', '#f3ecd2')
      k.range('#7d8f9a', '#c9cdd3', 34, rows('56,5,0.75 38,14,0.9 78,13,0.8'))
      k.flats(0, 12, 34, 42, '#d9c7b4', '#b39c89', '#8fa6b6', 0.3)
      k.flats(77, 9, 35, 45, '#cbb9ac', '#a58f82', '#8fa6b6', 0.3)
      k.sign('수학', 3, 16, 26, '#c9432f')
      k.sign('영어', 3, 32, 26, '#2f6fae')
      k.sign('국어', 82, 13, 26, '#2f8f6a')
      k.sign('수학', 82, 29, 26, '#d9822f')
      k.road(54)
      for (const x of [38, 52, 66]) k.tree(x, 44, 7, '#c98a24', '#f0b93a', '#ffe07a')
      for (let i = 0; i < 26; i++) k.p('#f0b93a', Math.floor(k.any() * PW), 55 + Math.floor(k.any() * 7), 2)
    },
    // 평촌: 노을 진 큰길, 육교, 만석인 떡볶이집
    (k) => {
      k.sky('#e8776b', '#f29a75', '#ffc48a', '#ffe0a6')
      k.sun(56, 26, 7, '#ffd873', '#fff6cf')
      k.flats(0, 7, 27, 48, '#a86a72', '#7f4c5e', '#5d3f58', 0.55)
      k.flats(86, 4, 26, 51, '#9d6470', '#76475a', '#5d3f58', 0.55)
      k.sign('영어', 0, 11, 26, '#2f6fae')
      k.p('#2a1b33', 26, 27, 62, 6)
      k.p('#e8d7c4', 26, 28, 62, 3)
      for (let x = 28; x < 88; x += 4) k.p('#e8d7c4', x, 24, 1, 4)
      k.p('#e8d7c4', 26, 23, 62)
      k.road(52, '#5a4a66')
      k.p('#2a1b33', 34, 36, 46, 19)
      k.p('#fff0cf', 35, 45, 44, 9)
      for (let i = 0; i < 11; i++) k.p(i % 2 ? '#fff6df' : '#d5483a', 35 + i * 4, 37, 4, 5)
      k.word('떡볶이', 39, 43, '#c9432f')
      for (const [x, c] of rows('23,#4a5a86 83,#3f7a5c 92,#8b3f45')) {
        k.p('#2a1b33', x - 1, 43, 7, 13)
        k.p('#4a3038', x, 44, 5, 3)
        k.p('#ffd9b8', x, 46, 5, 3)
        k.p(c, x, 49, 5, 6)
      }
    },
    // 둔산동: 넓은 길, 연구소, 과학 학원
    (k) => {
      k.sky('#7cc3ea', '#a6d8ee', '#def0ea')
      k.range('#7fae86', '#a5c990', 40, rows('20,26,0.35 84,24,0.4'))
      k.flats(4, 24, 37, 25, '#e6edf2', '#b5c4d2', '#7fb4cf', 0.1)
      for (let v = 0; v < 9; v++)
        k.p(
          v < 3 ? '#ffffff' : '#cbd8e2',
          14 + Math.max(0, 5 - v * 1.6),
          15 + v,
          17 - Math.max(0, 5 - v * 1.6) * 2,
        )
      k.p('#2a1b33', 22, 9, 1, 6)
      k.p('#e24a3b', 21, 7, 3, 2)
      k.flats(72, 13, 38, 36, '#dcd0c2', '#b6a593', '#8fa6b6', 0.2)
      k.sign('과학', 75, 17, 31, '#7a4fb0')
      k.sign('과학', 75, 33, 31, '#2f8f6a')
      // 플라스크 간판
      k.p('#2a1b33', 51, 21, 9, 2)
      k.p('#2a1b33', 53, 22, 5, 7)
      k.p('#dff4f8', 54, 23, 3, 6)
      for (let v = 0; v < 12; v++) {
        k.p('#2a1b33', 53 - Math.ceil(v * 0.6), 28 + v, 5 + Math.ceil(v * 0.6) * 2)
        if (v < 11)
          k.p(v > 4 ? '#e36aa0' : '#dff4f8', 54 - Math.ceil(v * 0.6), 28 + v, 3 + Math.ceil(v * 0.6) * 2)
      }
      k.p('#ffc3d6', 53, 34, 2, 2)
      k.p('#2a1b33', 55, 40, 1, 9)
      k.road(48)
      k.p('#ffe9b8', 0, 51, PW)
      k.car(18, 53, '#e9e4f2')
      k.car(66, 51, '#53627f')
    },
    // 봉선동: 다 아는 사이인 단지 안 교습소 골목
    (k) => {
      k.sky('#f5a987', '#fbc497', '#ffe0b0')
      k.range('#8f7f9a', '#b3a0b4', 36, rows('60,9,0.42 30,20,0.5 92,19,0.5'))
      for (const [x, y] of rows('3,12 88,10')) k.flats(x, y, 20, 30, '#eedcc6', '#cbb198', '#a3b6bf', 0.45)
      const shops = rows('수학,#c9432f 수학,#2f6fae 수학,#2f8f6a')
      shops.forEach(([text, col], i) => {
        const x = 2 + i * 37
        k.p('#2a1b33', x - 1, 28, 36, 28)
        k.p('#f3e2c4', x, 29, 34, 26)
        k.sign(text, x + 2, 30, 30, col)
        k.p('#2a1b33', x + 3, 45, 13, 10)
        k.p('#ffe08a', x + 4, 46, 11, 8)
        k.p('#8a5a45', x + 21, 45, 9, 11)
        k.p('#ffe08a', x + 23, 47, 5, 4)
      })
      k.p('#2a1b33', 0, 55, PW)
      k.p('#b99a86', 0, 56, PW, 7)
      for (let x = 0; x < PW; x += 9) k.p('#94796a', x + 4, 58 + ((x / 9) % 2) * 2, 4)
    },
  ]
  // 동네마다 쓰는 사진 [시트 칸]. 다 받았으면 엽서 대신 이것을 붙인다.
  const albumOf =
    'regions 0,regions 1,regions 2,regions 4,regions 6,regions 8,' +
    'regions 7,regions 3,regions 5,moments3 7,moments3 8'
  function postcard(c, i) {
    const [sheet, cell] = albumOf.split(',')[i].split(' '),
      shot = scenery(sheet, +cell)
    // 사진은 저마다 찍은 철이 다르다. 삼월에 시작하는 집이라 봄 잎으로 바꾼 그림을 위에 덮는다.
    const tint = c.nextElementSibling
    if (tint && shot && typeof photo === 'function')
      tint.style.cssText = photo.css(sheet + ':' + (+cell + 1), START)
    c.width = shot ? 553 : PW
    c.height = shot ? 310 : PH
    const g = c.getContext('2d')
    if (shot) return g.drawImage(shot, 0, 0)
    cardsOf[i](kit(g))
    // 간판 글씨는 글꼴이 온 뒤에 한 번 더 그린다.
    document.fonts
      .load('12px Gal', '수학')
      .then(() => c.isConnected && cardsOf[i](kit(g)))
      .catch(() => {})
  }
  // 우리 집에서 학원까지. 멀수록 길이 길고 버스가 오래 간다.
  function drawRide(c, minutes) {
    const w = (c.width = Math.max(110, Math.round((c.clientWidth / c.clientHeight) * 21))),
      g = c.getContext('2d')
    c.height = 21
    const p = plot(g, 0, 0),
      k = kit(g),
      goal = 30 + Math.round(((w - 60) * (minutes - 10)) / 55)
    const draw = (x) => {
      g.clearRect(0, 0, w, 21)
      p('#2a1b33', 12, 17, goal - 10, 4)
      p('#5b5570', 12, 18, goal - 10, 2)
      for (let i = 14; i < goal; i += 6) p('#ffe9b8', i, 19, 3, 1)
      p('#2a1b33', x - 1, 10, 15, 9)
      p('#4f9f63', x, 11, 13, 5)
      p('#fff6df', x, 14, 13, 1)
      for (let i = 0; i < 3; i++) p('#cfeef2', x + 1 + i * 4, 12, 3, 2)
      p('#1a1424', x + 2, 16, 2, 2)
      p('#1a1424', x + 9, 16, 2, 2)
      // 집
      for (let i = 0; i < 7; i++) p('#2a1b33', 7 - i, 2 + i, 1 + i * 2)
      for (let i = 0; i < 6; i++) p('#c9583f', 7 - i, 3 + i, 1 + i * 2)
      p('#2a1b33', 1, 8, 13, 13)
      p('#fff0cf', 2, 9, 11, 11)
      p('#ffce4f', 3, 11, 4, 4)
      p('#8a5a45', 9, 13, 3, 7)
      // 학원
      p('#2a1b33', goal - 1, 13, 28, 8)
      p('#7a6694', goal, 14, 26, 6)
      for (let i = 0; i < 5; i++) p('#ffe08a', goal + 2 + i * 5, 16, 3, 2)
      k.sign('학원', goal, 1, 26, '#c9432f')
    }
    const span = 700 + minutes * 45,
      born = performance.now()
    draw(still() ? goal - 16 : 14)
    if (!still())
      every((now) => {
        if (!c.isConnected) return
        const u = Math.min(1, ((now - born) % (span + 700)) / span)
        draw(Math.round(12 + (goal - 14) * u))
      })
  }
  // ── 초5 첫날 ──────────────────────────────────────────
  // 해가 지는 거실, 저녁 식탁, 밤 부엌, 아이 방 순서로 하루가 간다. art 의 셋째 값은 아들일 때의 칸이다.
  const couple = { art: ['daily', 1], cast: rows('years,me,left family,partner,right') }
  const tale = [
    {
      art: ['town', 0],
      cast: rows('cheer,kid,mid'),
      shoe: 1,
      noise: 'bell',
      turns: ['mid'],
      text: '“{나}, 나 이제 5학년이야! 위에 6학년밖에 없어!”\n신발 한 짝은 벌써 거실까지 날아갔다.',
      // 휴대폰에서 바로 시작한 사람이 읽는 글. 1분 안에 첫 사건까지 가게 짧게 쓴다.
      short: '“{나}, 나 이제 5학년이야!”\n신발 한 짝은 벌써 거실까지 날아갔다.',
    },
    {
      art: ['after', 1],
      form: 1,
      noise: 'page',
      text: '가방에서 가정통신문이 한 뭉치 나왔는데 전부 내일까지다.\n‘부모님이 바라는 장래 희망’ 칸이 비었다. 뭐라고 쓸까?',
      short: '가정통신문에 ‘부모님이 바라는 장래 희망’ 칸이 있다.\n뭐라고 쓸까?',
      peek: 'kids',
      // 내가 쓴 것, 주고받은 말, 앨범에 남을 내 말과 그 뒤
      picks: [
        [
          '의사',
          '“{나}, 나 피 보면 우는데?”\n“괜찮아. 의사는 남의 피만 봐.”',
          '의사는 남의 피만 봐.',
          '{아이}은/는 피 보면 운다고 했다. 그래도 의사라고 써서 냈다.',
        ],
        [
          '하고 싶은 거',
          '“진짜? 그럼 돈 많은 백수 해도 돼?”\n“돈은 누가 버는데?” “{나}가.”',
          '돈은 누가 버는데?',
          '{아이}은/는 돈은 {나}가 벌면 된다고 했다. 어이가 없었지만 그렇게 적어 냈다.',
        ],
        [
          '건강하게만',
          '“그럼 수학 못 봐도 돼?”\n“…몸이 건강하면 수학도 잘 보게 돼 있어.”',
          '몸이 건강하면 수학도 잘 보게 돼 있어.',
          '{아이}이/가 그럼 수학은 못 봐도 되냐고 물었다. ‘건강하게만’이라고 써 놓고 좀 찔렸다.',
        ],
      ],
    },
    {
      ...couple,
      turns: ['left', 'right', 'left'],
      text: '“여보, {이웃} 엄마가 그러는데 지금 시작해도 늦었대.”\n“뭘?” “…그건 못 물어봤어.”',
    },
    {
      ...couple,
      years: 1,
      both: { left: '8년밖에 안 남았네.', right: '8년이나 남았네.' },
      text: '고3까지 몇 년인지 손가락으로 세어 봤다.\n둘이 동시에 말했다.',
    },
    {
      art: ['rooms', 0, 3],
      night: 1,
      cast: rows('uneasy,kid,mid'),
      noise: 'knock',
      turns: ['mid'],
      text: '밤 열 시에 방문이 열렸다.\n“{나}, 나 내일 리코더 가져가야 돼.”',
    },
  ]
  // 경력직 학부모는 같은 하루를 조금 다르게 산다.
  // brief 는 휴대폰에서 이름만 정하고 온 사람이다. 신발과 조사서 두 장만 보고 바로 첫 사건으로 간다.
  // 경력을 고른 사람에게는 그 경력이 나오는 부부 대화까지 보여 준다.
  const taleOf = (z, brief) => {
    if (z.elder) return relay.tale(z, brief)
    const talk = trades.find((v) => v.key === z.flags.veteran)?.talk,
      day = brief
        ? tale.filter((v, i) => i < 2 || (talk && v.art === couple.art && v.turns)).map((v) => (v.short ? { ...v, text: v.short } : v))
        : tale
    return !talk
      ? day
      : day.map((v) =>
          v.years
            ? {
                ...v,
                both: { left: '8년 금방이더라.', right: '8년 길더라.' },
                text: '고3까지 몇 년인지 또 손가락으로 세어 봤다. 저번에도 이랬다.\n둘이 동시에 말했다.',
              }
            : v.art === couple.art && v.turns
              ? {
                  ...v,
                  turns: ['left', 'right', 'left'],
                  text: `“${talk[0]}”\n“${talk[1]}” “${talk[2]}”`,
                }
              : v.noise === 'knock'
                ? {
                    ...v,
                    text:
                      '밤 열 시에 방문이 열렸다. “{나}, 나 내일 리코더 가져가야 돼.”\n' +
                      '저번에 하도 고생해서 이번에는 리코더를 미리 가방에 넣어 놨다.',
                  }
                : v,
        )
  }
  const eight = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3']
  // 벗어 던진 신발 한 짝
  const shoeRows = [
    '.kkkk.......kkkk..........',
    '.krrrk.....kwwwwk.........',
    '.krrrrkkkkkkwwwwwk........',
    '.krrrrrpppppkwwrrrk.......',
    '.krrrrrrppprrrrwbrrk......',
    '.krrrrrrrrrrrrrrwbrrkk....',
    '.krrrwrrwrrrrrrrrwbrrrkkk.',
    '.krrrrwrrwrrrrrrrrrrrwwwwk',
    '.krrrrrwrrwrrrrrrrrrwwwwwk',
    '.krrrrrrwrrwrrrrrrrrwwwwwk',
    '.kddddddddddddddddddwwwwwk',
    'kssssssssssssssssssssssssk',
    'kssssssssssssssssssssssssk',
    'kSSSSSSSSSSSSSSSSSSSSSSSSk',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
  ]
  const shoeInk = {
    k: '#2a1b33',
    w: '#fffdf3',
    r: '#e2503f',
    d: '#b2352f',
    b: '#ffd0c4',
    p: '#6d2b38',
    s: '#fff6e2',
    S: '#d9b98f',
  }
  function drawShoe() {
    const c = make(26, 15),
      p = plot(c.getContext('2d'), 0, 0)
    shoeRows.forEach((r, y) => [...r].forEach((v, x) => shoeInk[v] && p(shoeInk[v], x, y)))
    c.className = 'st-shoe'
    return c
  }
  // 방 그림의 창밖은 저녁놀이다. 밤 열 시에는 책상 등 둘레만 밝게 남긴다.
  function dim(c, night) {
    if (!night) return c
    const g = c.getContext('2d'),
      lamp = g.createRadialGradient(470, 120, 20, 470, 120, 330)
    lamp.addColorStop(0, '#ffe9c4')
    lamp.addColorStop(0.5, '#7d72b4')
    lamp.addColorStop(1, '#5a5296')
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = lamp
    g.fillRect(0, 0, 553, 310)
    return c
  }
  // 첫날이 끝나고 맨 먼저 올 일. 읽자마자 무슨 일인지 아는 집안일이라 설명이 없어도 고를 수 있다.
  // 3월에 올 이야기에 이 가운데 하나가 있으면 그것을 앞으로 당기고, 없으면 아직 안 본 것을 하나 더 넣는다.
  const openers = 'a-materials a-worksheet a-motto a-chin'.split(' ')
  function openDay(z) {
    const q = z.queue,
      met = z.flags.met || [],
      mine = q.find((v) => v.kind === 'story' && openers.includes(v.id)),
      open = openers.filter((id) => storyOf(id) && fits(z, storyOf(id))),
      fresh = open.filter((id) => !met.includes(id)),
      pool = fresh.length ? fresh : open
    if (!mine && !pool.length) return z
    const first = mine || { kind: 'story', id: pool[Math.floor(randomAt(z.seed, 'start/first') * pool.length)] }
    first.week = 0
    z.queue = [first, ...q.filter((v) => v !== first)]
    // 배치표 이야기는 다음 달에 온다. 첫 달부터 대학 이름을 늘어놓지 않는다.
    if (z.queue.some((v) => v.id === 'a-chart')) {
      z.queue = z.queue.filter((v) => v.id !== 'a-chart')
      z.due.push({ id: 'a-chart', turn: z.turn + 1 })
    }
    return z
  }
  function prologue(brief) {
    // 다시 하는 사람은 첫날 이야기를 벌써 봤다. 지난번 집과 달라진 것 한 장(vowcard.js)으로 바로 간다.
    if (roundOf(s) > 1 && !s.elder && !autoOn()) {
      fence()
      turn++
      return render()
    }
    resetView('prologue')
    save()
    fence()
    music('spring')
    let at = -1,
      typing = null,
      asking = null
    const tale = taleOf(s, brief)
    const el = paint(
      `<div class="st st-tale${s.elder ? ' heirs' : ''}" role="group" aria-label="초5 첫날">
        <div class="st-shots" aria-hidden="true"></div>
        <button type="button" class="st-small st-leave">건너뛰기 ▶▶</button>
        <div class="st-stage"></div>
        <div class="st-tell"><p aria-hidden="true"></p><span class="st-read" aria-live="polite"></span>
          <button type="button" class="st-more-tell" aria-label="다음"></button></div>
        <div class="st-card"><small>초등학교 5학년</small><b>3월 2일</b>${
          brief ? '<em>졸업까지 8년</em>' : ''
        }</div>
      </div>`,
    )
    const shots = el.querySelector('.st-shots'),
      stage = el.querySelector('.st-stage'),
      line = el.querySelector('.st-tell p')
    const leave = () => {
      removeEventListener('keydown', keys, true)
      wipe(() => {
        turn++
        render()
      })
    }
    const role = (side) =>
      side && el.querySelector(`.st-shot-now:last-child .st-role.${side}, .st-stage .st-role.${side}`)
    // 말하는 사람이 들썩인다.
    const speak = (side) => {
      const who = role(side)
      if (!who) return
      who.classList.remove('talk')
      void who.offsetWidth
      who.classList.add('talk')
      noise('pop')
    }
    const { girl, mom } = s.family
    const actor = ([sheet, who, side], tint) => {
      const box = document.createElement('div')
      box.className = 'st-role ' + side
      box.append(
        sprite(sheet, who === 'kid' ? kidCell(sheet, girl) : parentCell((who === 'me') === !!mom), tint),
      )
      return box
    }
    // 글이 다 나왔다. 고를 것이 있으면 물어보고, 동시에 할 말이 있으면 말한다.
    const settle = () => {
      line.querySelectorAll('i').forEach((m) => m.classList.add('on'))
      typing = null
      const { both, picks } = tale[at]
      if (picks && !stage.querySelector('.ink')) return choose(tale[at])
      el.classList.add('wait')
      for (const side in both) {
        const who = role(side)
        if (!who || who.querySelector('.st-say')) continue
        const say = document.createElement('p')
        say.className = 'st-say'
        say.textContent = both[side]
        who.append(say)
        speak(side)
      }
    }
    // 글자가 두 자씩 또박또박 나온다. 문장이 끝나면 한 박자 쉰다.
    const type = (text, turns) => {
      const words = tell(s, text)
      el.classList.remove('wait')
      el.querySelector('.st-read').textContent = words
      line.innerHTML = words
        .replace(/“[^”]*”/g, (q) => `<q>${q}</q>`)
        .replace(/[^<>\s](?![^<]*>)/g, (c) => `<i>${c}</i>`)
        .replace(/\n/g, ' <br />')
      const marks = [...line.querySelectorAll('i')],
        quotes = [...line.querySelectorAll('q')]
      let n = 0
      typing = () => {
        for (let k = 0; k < 2 && n < marks.length; k++) {
          const m = marks[n++],
            q = m.previousSibling ? -1 : quotes.indexOf(m.parentNode)
          m.classList.add('on')
          if (q >= 0) speak(turns?.[q])
        }
        if (n >= marks.length) return settle()
        const my = typing
        later(/[.!?”…]/.test(marks[n - 1].textContent) ? 190 : 34, () => my === typing && my())
      }
      if (still()) settle()
      else typing()
    }
    // 조사서의 빈칸을 내가 채운다. 아이는 그 자리에서 한마디 한다.
    const choose = ({ picks, peek }) => {
      const box = stage.querySelector('.st-picks')
      const answer = ([label, reply, said, then, word = label]) => {
        if (!asking) return
        asking = null
        el.classList.remove('asking')
        box.innerHTML = ''
        const long = word.length > 2 ? ' long' : ''
        stage.querySelector('.blank').outerHTML = `<b class="ink${long}">${word}</b>`
        noise('page')
        // 이 집을 이어서 할 때 ‘그때는 이렇게 썼다’고 다시 꺼낸다(relay.js).
        s.flags.hope = word
        // 졸업할 때 그해에 한 말로 다시 나올 수 있게 앨범에 남긴다.
        note(s, '부모님이 바라는 장래 희망', said + ' → ' + tell(s, then), 'paper', true)
        save()
        ready([peek], () => {
          if (tale[at]?.peek !== peek || !stage.firstChild) return
          stage.prepend(actor([peek, 'kid', 'peek']))
          stage.classList.add('talked')
        })
        later(still() ? 0 : 620, () => type(reply, ['peek', '', 'peek']))
      }
      asking = box
      // 고르는 동안에는 ‘다음’이 듣지 않으니 치워 둔다.
      el.classList.add('asking')
      picks.forEach((pick) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = pick[0]
        b.addEventListener('click', () => answer(pick))
        box.append(b)
      })
      box.querySelector('button').focus({ preventScroll: true })
    }
    const open = (i) => {
      const scene = tale[i],
        same = i && tale[i - 1].art === scene.art,
        [sheet, cell, boy] = scene.art
      if (!same)
        ready([sheet, ...(scene.cast || []).map((c) => c[0])], () => {
          if (at !== i) return
          const shot = document.createElement('div')
          shot.className = 'st-shot-now'
          shot.append(dim(scenery(sheet, girl ? cell : (boy ?? cell)), scene.night))
          for (const c of scene.cast || []) shot.append(actor(c, scene.night ? '#d9c6e6' : ''))
          if (scene.shoe) shot.append(drawShoe())
          shots.append(shot)
          while (shots.children.length > 2) shots.firstChild.remove()
        })
      stage.className = 'st-stage'
      stage.innerHTML = scene.form
        ? `<div class="st-form"><h2>학생 기초 조사서</h2><p><span>5학년 3반</span><b>${s.name}</b></p>
            <p><span>내가 바라는 장래 희망</span><b class="pencil">돈 많은 백수</b></p>
            <p><span>부모님이 바라는 장래 희망</span><b class="blank"></b></p></div>
          <div class="st-picks" role="group" aria-label="부모님이 바라는 장래 희망"></div>`
        : scene.years
          ? `<ol class="st-eight" aria-hidden="true">${eight
              .map((v, k) => `<li style="--i:${k}">${v}</li>`)
              .join('')}</ol>`
          : ''
      if (scene.noise) noise(scene.noise)
      if (scene.shoe && !still()) later(620, () => noise('whoosh'))
      if (scene.years && !still()) eight.forEach((_, k) => later(300 + k * 110, () => noise('tick')))
      type(scene.text, scene.turns)
    }
    // 마지막 장. 강변을 걷는 두 사람 옆에서 남은 날을 센다.
    const close = () => {
      el.classList.add('last')
      stage.innerHTML = line.innerHTML = ''
      shots.innerHTML = '<canvas class="st-air"></canvas>'
      ready(sheetsOf(journey[0]), () => {
        const walk = yearLayer(journey[0], s.family)
        shots.prepend(walk)
        requestAnimationFrame(() => requestAnimationFrame(() => walk.classList.add('on')))
      })
      playAir(shots.querySelector('.st-air'), () => 'petal')
      const end = document.createElement('div')
      end.className = 'st-last'
      end.innerHTML =
        `<div><small>초5 3월 2일${s.flags.veteran ? ', 경력직 학부모' : s.elder ? `, 학부모 ${roundOf(s)}회차` : ''}</small>` +
        '<h1>이제 5학년.<br />졸업까지 8년 남았다.</h1></div>' +
        '<button type="button" class="st-go st-next"><b>초5 봄 시작하기</b></button>'
      el.append(end)
      noise('jingle')
      end.querySelector('button').addEventListener('click', leave)
      // 넘기던 손이 마지막 단추까지 눌러 버리지 않게 잠깐 뒤에 초점을 준다.
      later(600, () => end.querySelector('button').focus({ preventScroll: true }))
    }
    const next = () => {
      el.querySelector('.st-card')?.remove()
      if (typing) return settle()
      // 고를 차례에 다른 데를 누르면 고를 것이 들썩인다.
      if (asking) {
        asking.classList.remove('hop')
        void asking.offsetWidth
        return asking.classList.add('hop')
      }
      if (at >= tale.length || (at >= 0 && !el.classList.contains('wait'))) return
      at++
      el.classList.remove('wait')
      if (at < tale.length) open(at)
      else if (brief) leave()
      else close()
    }
    const keys = (e) => {
      if (!el.isConnected) return removeEventListener('keydown', keys, true)
      if (e.key === 'Escape') return leave()
      if (asking && !typing) {
        const list = [...asking.children],
          way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
        if (!way) return
        e.preventDefault()
        list.at((list.indexOf(document.activeElement) + way) % list.length).focus({ focusVisible: true })
        return
      }
      if (at < tale.length && ['Enter', ' ', 'ArrowRight'].includes(e.key) && !e.repeat) {
        e.preventDefault()
        if (e.target.classList?.contains('st-leave')) return leave()
        next()
      }
    }
    addEventListener('keydown', keys, true)
    el.addEventListener('click', (e) => {
      if (e.target.closest('.st-leave')) leave()
      else if (!e.target.closest('.st-last, .st-picks button')) next()
    })
    noise('schoolbell')
    later(2500, () => at < 0 && next())
  }
  function begin() {
    remember()
    if (high()) return jumpIntro()
    firstDay(() => (fast() ? openDay(familyOf()) : familyOf()), fast())
  }
  // 새 집을 저장하고 초5 첫날을 연다. make 는 그 집을 만든다.
  function firstDay(make, brief = phone()) {
    const old = kept(),
      before = typeof previousKey === 'undefined' ? null : read(previousKey),
      start = () => {
        // 막 만들고 만 집이 오래 키운 집을 밀어내면 안 된다.
        if (worth(old) && worth(old) >= worth(before)) put(previousKey, old)
        wipe(() => {
          clearFlow()
          autoFresh(old)
          s = make()
          preview = false
          miniRun = null
          prologue(brief)
        })
      }
    if (worth(old) < 2 || worth(before) < 2) return start()
    ask(
      tell(before, '{아이}네 저장이 지워져요'),
      `‘바로 전 저장’에는 한 집만 남길 수 있어요. ${tell(old, '{아이}네')}(${stamp(old)})를 남기면 ` +
        `${tell(before, '{아이}네')}(${stamp(before)})로는 다시 돌아갈 수 없어요.`,
      start,
      '그래도 시작하기',
    )
  }

  // ── 하는 법 ───────────────────────────────────────────
  const lessons3 = [
    [
      '방향을 정해요',
      '세 달에 한 번, 아이와 내가 힘쓸 곳을 골라요.',
      (p) => {
        p('#ffe3ad', 0, 0, 96, 60)
        const card = (x, y, col, up) => {
          p('#2a1b33', x - 1, y - up - 1, 18, 26)
          p('#fffdf3', x, y - up, 16, 24)
          p(col, x + 2, y + 2 - up, 12, 12)
          p('#d4ae85', x + 3, y + 17 - up, 10, 2)
          p('#d4ae85', x + 3, y + 20 - up, 7, 2)
        }
        card(8, 12, '#90d4b5', 0)
        card(29, 12, '#ffce72', 5)
        card(50, 12, '#e98f86', 0)
        card(71, 12, '#a9b8ec', 0)
        p('#c35a36', 29, 33, 16, 2)
        for (let i = 0; i < 7; i++) {
          p('#2a1b33', 6 + i * 12, 43, 11, 12)
          p(
            ['#7a6694', '#ffce72', '#7a6694', '#90d4b5', '#ffce72', '#d9c6b0', '#d9c6b0'][i],
            7 + i * 12,
            44,
            9,
            10,
          )
        }
      },
    ],
    [
      '날짜가 흘러요',
      '다 읽고 글이나 그림을 누르면 다음으로 넘어가요. 저절로 넘어가게 바꿀 수도 있어요.',
      (p) => {
        p('#a9daea', 0, 0, 96, 60)
        p('#8cc06c', 0, 42, 96, 18)
        p('#5b5570', 0, 46, 96, 9)
        for (let i = 0; i < 8; i++) p('#ffe9b8', 2 + i * 12, 50, 7, 1)
        const leaf = (x, y, n, col) => {
          p('#2a1b33', x - 1, y - 1, 24, 24)
          p('#fffdf3', x, y, 22, 22)
          p(col, x, y, 22, 6)
          for (let i = 0; i < n; i++) p('#765443', x + 3 + (i % 4) * 5, y + 9 + Math.floor(i / 4) * 4, 2, 2)
        }
        leaf(6, 10, 4, '#e98f86')
        leaf(35, 6, 8, '#c9432f')
        leaf(64, 10, 12, '#994235')
        for (const x of [29, 58, 87]) {
          p('#2a1b33', x, 19, 5, 2)
          p('#2a1b33', x + 2, 17, 2, 6)
        }
        // 가방을 메고 걷는 아이
        p('#2a1b33', 43, 34, 10, 9)
        p('#ffd9b8', 45, 37, 7, 5)
        p('#3a2a2c', 44, 34, 8, 4)
        p('#e24a3b', 40, 42, 5, 8)
        p('#4f9f63', 45, 42, 7, 8)
        p('#3f4a7a', 45, 50, 3, 4)
        p('#3f4a7a', 50, 50, 3, 3)
      },
    ],
    [
      '일이 생기면 골라요',
      '내가 고른 것 때문에 몇 달 뒤에 또 일이 생기기도 해요. 작은 일은 남편이나 아내에게 맡겨도 돼요.',
      (p) => {
        p('#6f5a86', 0, 0, 96, 60)
        p('#2a1b33', 9, 6, 24, 24)
        p('#fffdf3', 11, 8, 20, 18)
        p('#2a1b33', 13, 28, 6, 4)
        p('#fffdf3', 14, 26, 4, 4)
        p('#c9432f', 19, 10, 4, 9)
        p('#c9432f', 19, 21, 4, 3)
        const choice = (y, on) => {
          p('#2a1b33', 38, y - 1, 52, 17)
          p(on ? '#ffce72' : '#fffdf3', 39, y, 50, 15)
          p('#53446d', 42, y + 4, 7, 7)
          p('#765443', 53, y + 4, 28, 2)
          p(on ? '#195c57' : '#994235', 53, y + 9, 12, 2)
        }
        choice(11, 0)
        choice(33, 1)
        // 둘째 보기를 짚는 검지
        const hand = '..kk....../.kffk...../.kffk...../.kffkkk.../.kffkffkk./.kffkffkfk/kkfffffffk/kfffffffk./.kffffffk./..kfffffk./..kkkkkkk.'
        hand.split('/').forEach((row, y) => [...row].forEach((c, x) => c !== '.' && p(c === 'k' ? '#2a1b33' : '#ffd9b8', 77 + x, 42 + y, 1, 1)))
      },
    ],
  ]
  // 다른 사람이 만든 글꼴과 도구의 이용 조건. 앱에는 들어간 것이 모두 적힌 파일이 있고(build/app.mjs), 웹에는 글꼴 것만 있다.
  async function openSource() {
    modal('오픈소스', '<p>불러오는 중이에요.</p>')
    const take = async (file) => {
      const got = await fetch(file)
      return got.ok && !/html/.test(got.headers.get('content-type') || '') ? got.text() : ''
    }
    let text = ''
    for (const file of nativeApp.on ? ['notices.txt', 'assets/LICENSE.txt'] : ['assets/LICENSE.txt']) text ||= await take(file).catch(() => '')
    const page = Object.assign(document.createElement('pre'), { className: 'st-legal', textContent: text || '지금은 불러오지 못했어요. 갈무리 글꼴의 이용 조건은 openfontlicense.org 에서 읽을 수 있어요.' })
    modal('오픈소스', `<p>글꼴 갈무리(Galmuri)${nativeApp.on ? ', 앱을 만드는 도구 Capacitor 와 AndroidX' : ''}의 이용 조건이에요. 영어 원문 그대로예요.</p>` + page.outerHTML + btn('하는 법으로 돌아가기', help, 'wide'))
  }
  function help() {
    modal(
      '하는 법',
      `<p class="st-aim">초5부터 고3까지 8년이에요. 대학 원서를 내고 졸업하는 날까지 아이를 키워요.
        어느 대학에 갔는지, 그때 아이랑 어떤 사이인지에 따라 끝이 달라져요.</p>
      <ol class="st-way" aria-hidden="true">${eight.map((v) => `<li>${v}</li>`).join('')}<li>원서</li></ol>
      <ol class="st-help">${lessons3
        .map(
          ([a, b]) =>
            `<li><canvas width="96" height="60" aria-hidden="true"></canvas>
              <div><b>${a}</b><p>${b}</p></div></li>`,
        )
        .join('')}</ol>
      <details class="st-fold"><summary>저장은 어떻게 되나요?</summary><p>이 기기에 저절로 저장돼요. 다음에 들어오면
        ‘이어하기’가 맨 위에 보여요. ${nativeApp.on ? '앱을' : '브라우저 기록을'} 지우면 저장도 함께 지워져요.</p></details>
      <details class="st-fold"><summary>등급과 백분위가 뭐예요?</summary><p>고등학교 성적표에는 등급이 나와요. 1등급이 가장 좋고
        5등급까지 있어요. 학교 성적으로 가는 수시는 이 등급을 봐요. 모의고사와 수능에는 백분위가 나와요. 백분위 88은 100명
        가운데 88명보다 잘했다는 뜻이에요. 수능으로 가는 정시는 이 숫자를 봐요.</p></details>
      <details class="st-fold"><summary>입시 규칙은 진짜인가요?</summary><p>2028학년도 대입 규칙을 간단하게 줄였어요. 학교와 대학
        이름은 지어낸 거예요. 합격선은 2026학년도 실제 입시 결과를 보고 비슷하게 맞췄어요. 진짜 원서를 쓸 때는 그해 모집 요강을 꼭 보세요.</p></details>
      <details class="st-fold"><summary>어떻게 만들었나요?</summary><p>배경과 인물 그림은 이미지 생성 도구로 만들었고 소리는 게임이 직접
        만들어 내요. 글꼴은 이민서 님이 만든 갈무리예요.</p>${btn('오픈소스 이용 조건 읽기', openSource, 'text wide')}</details>
      <div class="st-ok">${btn('알겠어요', () => setClose(), 'gold wide')}</div>`,
    )
    document
      .querySelectorAll('.st-help canvas')
      .forEach((c, i) => lessons3[i][2](plot(c.getContext('2d'), 0, 0)))
  }
  // 이어 가는 장면(relay.js)도 첫 화면과 같은 종이와 시계를 쓴다.
  const startKit = { paint, fence, ready, sprite, firstDay, fresh: () => wipe(() => stepName('')), desk, growing, stepYear }
  return { home, prologue, help, careerStep, startKit }
})()
