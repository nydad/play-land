'use strict'
// 사진 찍는 날과 사진첩. 셈과 글은 playdays.js 에 있고 여기서는 아이를 움직이고, 찍고, 그린다.
//   snapDay.seat(c, id)      부모석(yearly.js)에서 쓰는 손. 초5 무대에서 석 장을 찍는다
//   snapDay.open(o)          제 화면을 여는 날(여름, 졸업식). 다 찍고 나면 o.then 을 부른다
//   snapDay.picture(r, z)    앨범과 냉장고에 붙는, 내가 찍은 사진 한 장
//   snapDay.book(학년)       사진첩. 해마다 넘겨 보고 한 장을 냉장고에 붙인다
const snapDay = (() => {
  const { kinds } = playDays
  const FILM = 3
  const sound = (name) => typeof sfx === 'function' && sfx(name)
  const music = (name) => typeof tune === 'function' && tune(name)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = () => innerWidth <= 810
  const near2 = (n) => Math.round(n * 100) / 100
  const chips = (moved) => (typeof chipRow === 'function' && typeof movedChips === 'function' ? chipRow(movedChips(s, moved || [])) : '')

  // ── 아이의 그림 ───────────────────────────────────────
  // 얼굴 시트는 네 칸 두 줄이다. kids 와 cheer 는 맨 앞에 초3이 있어 한 칸씩 밀린다. phone 은 교복 입은 중고생뿐이다.
  const sheetCell = {
    kids: (lv, girl) => lv + 1 + (girl ? 0 : 4),
    cheer: (lv, girl) => lv + 1 + (girl ? 0 : 4),
    phone: (lv, girl) => Math.max(0, lv - 1) + (girl ? 0 : 2),
    cross: (lv, girl) => Math.max(0, lv - 1) + (girl ? 4 : 6),
  }
  const cellFor = (m, lv, girl) => (/^b\d$/.test(m) ? +m[1] : (sheetCell[m] || ((l, g) => l + (g ? 0 : 4)))(lv, girl))
  const sheetFor = (m, lv, girl) => (/^b\d$/.test(m) ? `mini-${girl ? 'girl' : 'boy'}${lv + 1}` : m === 'cross' ? 'phone' : m)
  // 감길 두 눈의 자리 [왼쪽 위, 오른쪽 아래] 둘. 칸을 436x434 로 잘랐을 때의 점이다.
  const eyes = {
    'kids:1': [203, 143, 250, 182, 281, 140, 320, 178],
    'kids:2': [226, 150, 266, 185, 297, 160, 331, 196],
    'kids:3': [200, 136, 245, 166, 287, 136, 316, 165],
    'kids:5': [201, 140, 247, 180, 281, 150, 320, 190],
    'kids:6': [198, 140, 244, 180, 280, 154, 320, 196],
    'kids:7': [203, 134, 246, 157, 288, 145, 319, 165],
    'home:0': [211, 165, 260, 207, 291, 162, 333, 203],
    'home:1': [235, 172, 282, 212, 310, 174, 346, 215],
    'home:4': [203, 168, 252, 208, 283, 168, 320, 208],
    'home:5': [222, 166, 271, 205, 312, 166, 348, 205],
  }
  const cuts = new Map()
  function cell(m, lv, girl, shut) {
    const sheet = sheetFor(m, lv, girl),
      i = cellFor(m, lv, girl),
      key = sheet + ':' + i,
      full = key + (shut ? '/shut' : '')
    if (cuts.has(full)) return cuts.get(full)
    const from = gallery[sheet]
    if (!from?.naturalWidth) return null
    const c = document.createElement('canvas'),
      g = c.getContext('2d'),
      w = from.naturalWidth / 4,
      h = from.naturalHeight / 2
    ;[c.width, c.height] = [436, 434]
    g.drawImage(from, (i % 4) * w + 4, Math.floor(i / 4) * h + 6, w - 8, h - 10, 0, 0, 436, 434)
    const at = shut && eyes[key]
    if (at) [at.slice(0, 4), at.slice(4)].forEach((box) => lid(g, box))
    cuts.set(full, c)
    return c
  }
  function lid(g, [a, b, c, d]) {
    const x = (a + c) / 2 - 2,
      y = (b + d) / 2 - 2,
      rx = (c - a) / 2
    g.fillStyle = '#fbbe98'
    g.beginPath()
    g.ellipse(x, y - 1, rx + 3, (d - b) / 2 + 3, 0, 0, 7)
    g.fill()
    g.strokeStyle = '#23131a'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x - rx + 2, y + 2)
    g.quadraticCurveTo(x, y + 15, x + rx - 2, y + 1)
    g.stroke()
  }
  // 이날 쓰는 그림들. 미리 받아 둔다.
  const sheetsOf = (lv, girl) => ['kids', 'cheer', 'home', 'startled', 'sulky', 'sleepy', 'giggle', 'phone', `mini-${girl ? 'girl' : 'boy'}${lv + 1}`]

  // ── 찍힌 것 ───────────────────────────────────────────
  // 사진 한 장은 숫자 몇 개다. 저장에는 이것만 남고 볼 때마다 다시 그린다.
  // k 종류, m 그림, e 눈 감음, x 가운데서 벗어난 만큼, y 뜬 높이, f 뒤집음, u 번진 만큼, h 앞을 가린 뒤통수 [자리, 모양], p 손에 든 것
  const small = document.createElement('canvas')
  function dots(w, h, k, draw) {
    ;[small.width, small.height] = [Math.ceil(w / k), Math.ceil(h / k)]
    const p = small.getContext('2d')
    draw(p, small.width, small.height)
    return small
  }
  // 앞을 지나가는 어른의 뒷모습. 객석의 뒤통수(yearly.js)와 같은 남색 그림자다. 올림머리, 파마머리, 모자 쓴 사람이 있다.
  function back(g, W, H, at, n) {
    const k = Math.max(1, Math.round(Math.min(W, H) / 240)),
      board = dots(W, H, k, (p, w, h) => {
        const r = Math.min(w, h) * 0.2,
          x = w * (0.5 + at),
          y = h * 0.54,
          round = [
            [x, h * 1.14, r * 2.3, h * 0.36],
            [x, y + r, r * 0.6, r * 0.9],
            [x - r, y + r * 0.12, r * 0.18, r * 0.27],
            [x + r, y + r * 0.12, r * 0.18, r * 0.27],
            [x, y, r, r * 1.12],
          ]
        if (n % 3 === 0) round.push([x, y - r * 1.25, r * 0.42, r * 0.38])
        if (n % 3 === 1) for (let i = 0; i < 11; i++) round.push([x + Math.cos(2.9 + i * 0.35) * r * 1.02, y - r * 0.05 + Math.sin(2.9 + i * 0.35) * r * 1.02, r * 0.3, r * 0.3])
        if (n % 3 === 2) round.push([x, y - r * 0.55, r * 1.04, r * 0.7], [x, y - r * 1.24, r * 0.1, r * 0.08])
        const fill = (col, more) => {
          p.fillStyle = col
          for (const [cx, cy, a, b] of round) {
            p.beginPath()
            p.ellipse(cx, cy, a + more, b + more, 0, 0, 7)
            p.fill()
          }
        }
        fill('#0f0b20', 3)
        fill('#6a58a6', 1.5)
        fill('#231b3f', -0.5)
        p.strokeStyle = '#6a58a6'
        p.lineWidth = 1.5
        if (n % 3 === 2) {
          p.beginPath()
          p.ellipse(x, y - r * 0.2, r * 1.02, r * 0.26, 0, 0.1, Math.PI - 0.1)
          p.stroke()
        }
      })
    g.imageSmoothingEnabled = false
    g.drawImage(board, 0, 0, board.width, board.height, 0, 0, W, H)
  }
  // 손에 든 것. 얼굴 그림과 점의 굵기가 같게 작은 판에 그려 두고 키운다.
  const props = {}
  function prop(name, cloth = '') {
    const key = name + cloth
    if (props[key]) return props[key]
    const c = document.createElement('canvas'),
      g = c.getContext('2d'),
      line = '#2c1a2b'
    const blob = (x, y, a, b, col, turn = 0) => {
      g.fillStyle = col
      g.beginPath()
      g.ellipse(x, y, a, b, turn, 0, 7)
      g.fill()
    }
    const shape = (col, ...at) => {
      g.fillStyle = col
      g.beginPath()
      at.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.fill()
    }
    if (name === 'flower') {
      ;[c.width, c.height] = [84, 104]
      const heads = [[20, 34, 0], [62, 32, 1], [41, 20, 2], [30, 48, 1], [54, 50, 0], [12, 52, 2], [72, 52, 2], [42, 40, 3], [25, 18, 3], [59, 14, 0]]
      const tones = [['#c4304a', '#ee5f6c', '#ffa3a0'], ['#d2699a', '#f59cc0', '#ffd3e2'], ['#d98c24', '#ffc84e', '#ffeaa0'], ['#cfc3d8', '#fff6fb', '#ffffff']]
      shape(line, [6, 52], [78, 52], [54, 104], [30, 104])
      for (const [x, y] of heads) blob(x, y, 14, 13, line)
      for (const [x, y, r] of [[8, 40, -0.6], [77, 40, 0.6], [44, 7, 1.5], [18, 62, 0.3], [66, 62, -0.3]]) blob(x, y, 9, 4.5, '#2f6b48', r), blob(x, y - 1, 7, 2.6, '#58a06a', r)
      shape('#f3e6cf', [10, 56], [74, 56], [52, 102], [32, 102])
      shape('#fffaf0', [10, 56], [36, 60], [42, 102], [32, 102])
      shape('#d8c5a6', [74, 56], [50, 62], [46, 102], [52, 102])
      for (const [x, y, n] of heads) {
        const [dark, mid, lit] = tones[n]
        blob(x, y, 12, 11, dark)
        for (let i = 0; i < 6; i++) blob(x + Math.cos(i * 1.05) * 6, y + Math.sin(i * 1.05) * 5.4, 5, 4.6, mid)
        blob(x - 2, y - 3, 4.5, 3.4, lit)
        blob(x, y + 1, 2.4, 2.2, n === 2 ? '#a8641a' : '#ffd35c')
      }
      // 포장지를 묶은 리본. 고리 둘, 매듭, 늘어진 끈 둘이다.
      const bow = '#d9496a'
      for (const k of [-1, 1]) {
        const at = (x, y) => [42 + x * k, y]
        shape(line, at(0, 84), at(13, 77), at(16, 84), at(13, 92), at(0, 88)), shape(line, at(0, 86), at(8, 88), at(11, 104), at(3, 104))
        shape(bow, at(1, 85), at(12, 79), at(14, 84), at(12, 90), at(1, 87)), shape('#b53354', at(3, 85), at(9, 83), at(9, 87)), shape(bow, at(2, 88), at(6, 88), at(9, 104), at(5, 104))
      }
      blob(42, 86, 5, 5, line), blob(42, 86, 3.4, 3.4, '#ff8fa6')
    } else {
      // 브이 한 손. 손바닥이 앞을 보고, 검지와 중지를 펴고, 접은 두 손가락을 엄지가 누른다.
      ;[c.width, c.height] = [120, 184]
      const skin = '#fcc39c',
        dim = '#e79f7b',
        lit = '#ffd9b8'
      g.lineCap = g.lineJoin = 'round'
      const limb = (col, wide, x, y, ...to) => {
        g.strokeStyle = col
        g.lineWidth = wide
        g.beginPath()
        g.moveTo(x, y)
        to.length > 2 ? g.quadraticCurveTo(...to) : g.lineTo(...to)
        g.stroke()
      }
      // 소매와 손목
      shape(line, [36, 146], [82, 142], [97, 184], [26, 184])
      shape(cloth || '#7c5a9c', [40, 149], [79, 146], [92, 184], [31, 184])
      shape('#00000026', [68, 147], [79, 146], [92, 184], [74, 184])
      limb(line, 34, 60, 120, 60, 141)
      limb(skin, 28, 60, 118, 60, 142)
      limb(dim, 7, 71, 122, 71, 143)
      // 편 손가락은 끝으로 갈수록 가늘다
      const palm = [[34, 86], [42, 80], [76, 79], [90, 88], [89, 108], [78, 128], [46, 128], [35, 110]],
        index = [[46, 92, 38, 52], [38, 52, 33, 25]],
        middle = [[62, 90, 67, 48], [67, 48, 72, 18]]
      for (const [up, down] of [index, middle]) limb(line, 21, ...up), limb(line, 19, ...down)
      g.beginPath()
      palm.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.closePath()
      g.strokeStyle = line
      g.lineWidth = 10
      g.stroke()
      g.lineWidth = 4
      g.strokeStyle = g.fillStyle = skin
      g.fill()
      g.stroke()
      for (const [up, down] of [index, middle]) {
        limb(skin, 15, ...up), limb(skin, 13, ...down)
        limb(dim, 3, up[2] + 5.5, up[3] + 28, up[2] + 4.5, up[3] - 2), limb(dim, 2.5, up[2] + 4.5, up[3] - 2, down[2] + 4, down[3] + 4)
        limb(lit, 3, up[2] - 4, up[3] + 16, down[2] - 3, down[3] + 4)
        limb(dim, 2, up[2] - 4, up[3] + 4, up[2] + 4, up[3] + 5)
      }
      limb(dim, 9, 83, 112, 76, 125)
      // 접은 약지와 새끼손가락
      limb(line, 21, 90, 91, 86, 107), limb(skin, 15, 90, 91, 86, 107), limb(dim, 4, 94, 93, 90, 107)
      limb(line, 22, 76, 86, 74, 106), limb(skin, 16, 76, 86, 74, 106), limb(dim, 4, 81, 88, 79, 106), limb(lit, 3, 72, 85, 71, 95)
      // 그 위를 누른 엄지
      limb(line, 21, 42, 114, 56, 121, 76, 108), limb(skin, 15, 42, 113, 56, 120, 76, 108)
      blob(43, 112, 9, 11, skin)
      limb(dim, 3, 47, 122, 60, 122, 74, 114), limb(lit, 3, 48, 110, 58, 113, 68, 107)
      blob(76, 106, 4, 3, '#ffe9d8', -0.6)
    }
    // 가장자리의 흐린 점을 없애 도트처럼 또렷하게 한다.
    const dots = g.getImageData(0, 0, c.width, c.height)
    for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = dots.data[i] > 110 ? 255 : 0
    g.putImageData(dots, 0, 0)
    return (props[key] = c)
  }
  // 사진 속의 사람들. 배경은 부르는 쪽이 먼저 그려 둔다. 그림이 아직 안 왔으면 false.
  function paint(g, v, { girl, turn }) {
    const { width: W, height: H } = g.canvas,
      lv = Math.min(2, stage({ turn })),
      body = /^b/.test(v.m),
      // 옆으로 넓은 사진에서는 뛰어오른 머리가 잘리지 않게 작게 세운다.
      flat = body && W > H * 1.2,
      size = flat ? H * 0.88 : body ? Math.min(W * 1.12, H * 1.02) : Math.min(W * 0.95, H * 0.88),
      art = cell(v.m, lv, girl, v.e)
    const cx = W * (0.5 + v.x),
      top = body ? H * 0.99 - size - v.y * H * (flat ? 0.36 : 1) : H - size * 0.985
    if (art) {
      const held = v.p && prop(v.p === 'v' ? 'v' : 'flower', v.p === 'v' ? (lv > 1 ? '#7c5a9c' : girl ? '#e3d2bd' : '#7fa6d6') : '')
      const one = (dx, dy) => {
        g.save()
        g.translate(cx + dx, top + dy)
        if (v.f) g.scale(-1, 1)
        g.imageSmoothingEnabled = size < 640
        g.drawImage(art, -size / 2, 0, size, size)
        g.restore()
        if (!held) return
        // 활짝 웃을 때는 꽃다발도 조금 올라간다.
        const [x, y, k] = { v: [0.17, 0.62, 0.4], flower: [-0.38, 0.6, 0.42], flowerUp: [-0.4, 0.5, 0.52] }[v.p],
          tall = size * k
        g.drawImage(held, cx + dx + size * x, top + dy + size * y, (tall * held.width) / held.height, tall)
      }
      if (body && v.m !== 'b6') {
        g.fillStyle = 'rgba(20,12,36,.3)'
        g.beginPath()
        g.ellipse(cx, H * 0.965, size * 0.17 * (1 - Math.min(0.5, v.y * 2)), size * 0.022, 0, 0, 7)
        g.fill()
      }
      if (v.u) {
        // 흔들린 사진은 같은 얼굴이 옆으로 겹쳐 찍힌다.
        const far = Math.max(-1, Math.min(1, v.u)) * W * 0.17
        for (const [i, a] of [[0, 0.85], [0.35, 0.5], [0.7, 0.42], [1, 0.34]]) {
          g.globalAlpha = a
          one(-far * i, Math.abs(far) * i * 0.12)
        }
        g.globalAlpha = 1
      } else one(0, 0)
    }
    if (v.h) back(g, W, H, v.h[0], v.h[1])
    return !!art
  }
  // 얼굴 옆에 뜨는 소리. 하품은 입을 벌린 얼굴이라 웃는 것과 헷갈린다. 사진에는 안 찍힌다.
  const noises = { yawn: '하암', wow: '헉!', pout: '흥', shut: '깜빡', phone: '톡톡', smile: '하하' }
  function noise(g, v, seg) {
    const text = seg.m === 'home' && seg.k === 'smile' ? '피식' : noises[seg.k]
    if (!text || Math.abs(v.x) > 0.34) return
    const { width: W, height: H } = g.canvas,
      k = Math.min(W, H) * 0.085
    g.font = `700 ${Math.round(k)}px Gal, monospace`
    g.textAlign = v.x > 0 ? 'left' : 'right'
    g.lineWidth = k * 0.28
    g.lineJoin = 'round'
    g.strokeStyle = '#1a1230'
    g.fillStyle = seg.k === 'smile' ? '#ffd35c' : '#fffdf3'
    const at = v.x > 0 ? W * 0.05 : W * 0.95
    g.strokeText(text, at, H * 0.28)
    g.fillText(text, at, H * 0.28)
  }

  // ── 아이가 움직이는 차례 ──────────────────────────────
  // 날마다 하는 짓이 다르다. 초등은 뛰어다니고, 중2는 피하고, 무대에서는 앞사람이 일어선다. 차례는 집마다 섞인다.
  // [이름, 몇 초]. 마지막의 star 앞에는 늘 티가 나는 몸짓이 먼저 온다.
  const acts = {
    calm: { m: 'kids', k: 'calm', d: 0.75 },
    laugh: { m: 'cheer', k: 'smile', d: 0.75 },
    blink: { m: 'kids', e: 1, k: 'shut', d: 0.5 },
    wow: { m: 'startled', k: 'wow', d: 0.5 },
    yawn: { m: 'sleepy', k: 'yawn', d: 0.6 },
    pout: { m: 'sulky', k: 'pout', d: 0.65 },
    phone: { m: 'giggle', k: 'phone', d: 0.75 },
    peek: { m: 'kids', k: 'calm', d: 0.6, x: 0.46 },
    run: { m: 'b0', k: 'blur', d: 0.85, dash: true },
    crouch: { m: 'b7', k: 'pout', d: 0.55, cue: true },
    hop: { m: 'b5', k: 'star', d: 1.05, hop: true },
  }
  const plans = {
    stage2: { seq: 'calm laugh yawn wow laugh blink peek', star: 'crouch hop', cue: '“{나}! 여기야!”', heads: 2 },
    stage6: { seq: 'calm laugh blink wow laugh pout peek', star: 'crouch hop', cue: '“{나} 왔다!”', heads: 2 },
    stage7: { seq: 'calm phone laugh pout blink laugh peek', star: 'crouch hop', cue: '“마지막이다!”', heads: 1 },
    // 아이가 힘든 가을에는 웃는 때가 한 번뿐이고 불러도 안 본다.
    hard: { seq: 'calm pout blink calm peek pout', star: 'calm brief', cue: '', heads: 1 },
    summer3: { seq: 'run laugh pout blink laugh run wow', star: 'crouch hop', cue: '“{나}, 나 뛴다!”', heads: 0 },
    summer5: { seq: 'phone soft pout peek phone soft blink', star: 'soft vee', cue: '“딱 한 번만이야.”', heads: 0 },
    grad: { seq: 'calm laugh blink pout wow laugh peek', star: 'calm cheers', cue: '“{나}, 지금 찍어!”', heads: 1 },
  }
  // 옷이 맞는 그림으로 바꾼다. 무대와 졸업식은 교복, 여름은 집에서 입는 옷이다.
  function dress(key, a) {
    const uniform = /^(stage6|stage7|grad)$/.test(key)
    // 초등학생의 kids 는 이를 보이고 웃는 얼굴이라 얌전한 얼굴로는 못 쓴다.
    if (/^(summer5|summer3|stage2)$/.test(key) && a.m === 'kids') return { ...a, m: 'home' }
    if (uniform && a.m === 'giggle') return { ...a, m: 'phone' }
    if (uniform && a.m === 'sulky') return { ...a, m: 'cross' }
    return a
  }
  const extra = {
    brief: { m: 'cheer', k: 'smile', d: 0.7 },
    soft: { m: 'home', k: 'smile', d: 0.6 },
    vee: { m: 'home', k: 'star', d: 0.7, p: 'v' },
    cheers: { m: 'cheer', k: 'star', d: 0.7, p: 'flowerUp' },
  }
  function film(z, id) {
    const key = id === 'grad' ? 'grad' : id + year(z),
      sad = id === 'stage' && playDays.hardDay(z),
      plan = sad ? plans.hard : plans[key] || plans.stage2,
      dice = (n) => roll(z, `snap/${key}/${n}`)
    const mix = plan.seq
      .split(' ')
      .map((name, i) => [name, dice('mix' + i)])
      .sort((a, b) => a[1] - b[1])
      .map(([name]) => name)
    // 제일 좋은 때는 맨 앞에도 맨 뒤에도 오지 않는다. 필름을 아껴 두는 맛이 있어야 한다.
    mix.splice(3 + Math.floor(dice('star') * 3), 0, ...plan.star.split(' '))
    let t = 0.5,
      x = 0
    const list = [{ ...dress(key, acts.calm), from: 0, to: 0.5, x0: 0, x1: 0 }]
    mix.forEach((name, i) => {
      const a = dress(key, acts[name] || extra[name]),
        side = dice('side' + i) < 0.5 ? -1 : 1,
        to = a.hop || a.cue || a.p ? 0 : a.x ? a.x * side : side * (0.04 + dice('x' + i) * 0.13)
      const seg = { ...a, from: t, to: t + a.d, x0: a.dash ? -0.85 * side : x, x1: a.dash ? 0.85 * side : to, side, says: plan.star.startsWith(name + ' ') && mix[i + 1] === plan.star.split(' ')[1] ? plan.cue : '' }
      if (key === 'grad' && !seg.p) seg.p = 'flower'
      list.push(seg)
      t += a.d
      x = a.dash ? 0.85 * side : to
    })
    // 앞사람이 일어서는 때. 좋은 때를 통째로 가리지는 않게 짧게 지나간다.
    const heads = Array.from({ length: plan.heads }, (_, i) => ({ at: t * (0.22 + i * 0.42 + dice('head' + i) * 0.16), side: dice('hs' + i) < 0.5 ? -1 : 1, look: Math.floor(dice('look' + i) * 3) }))
    return { key, list, len: t, heads, shaky: z.체력 < 40 }
  }
  const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3
  // 그 순간의 모습. 여기서 나온 것이 그대로 사진이 된다.
  function moment(reel, t) {
    const seg = reel.list.find((v) => t < v.to) || reel.list.at(-1),
      age = t - seg.from,
      p = age / (seg.to - seg.from)
    let x, vx
    if (seg.dash) {
      x = seg.x0 + (seg.x1 - seg.x0) * p
      vx = (seg.x1 - seg.x0) / seg.d
    } else {
      const k = age / 0.24
      x = seg.x0 + (seg.x1 - seg.x0) * ease(k)
      vx = k < 0.8 ? ((seg.x1 - seg.x0) / 0.24) * (1 - k) * 2 : 0
    }
    const y = seg.hop ? 0.3 * 4 * p * (1 - p) : 0,
      vy = seg.hop ? Math.abs(1 - 2 * p) : 0,
      // 지친 날에는 손이 한 번씩 크게 떨린다.
      shake = reel.shaky && t % 1.7 > 1.35 ? 1 : 0
    const head = reel.heads.find((h) => Math.abs(t - h.at) < 0.55)
    const v = { k: seg.k, m: seg.m === 'b0' && Math.floor(t * 9) % 2 ? 'b1' : seg.m, x: near2(x), y: near2(y) }
    if (seg.e) v.e = 1
    if (seg.p) v.p = seg.p
    // 달리는 그림은 오른쪽을 보고 있다.
    if (seg.dash ? seg.side < 0 : seg.x && seg.side < 0) v.f = 1
    if (head) v.h = [near2(head.side * (1.15 * ((t - head.at) / 0.55)) + x * 0.4), head.look]
    const u = seg.dash ? vx / 2.2 : seg.hop ? (vy > 0.52 ? 0.5 : 0) : Math.abs(vx) > 0.9 ? vx / 2.4 : shake ? (t % 0.2 > 0.1 ? 0.45 : -0.45) : 0
    // 무엇으로 찍혔나. 가장 크게 망한 것부터 본다.
    if (Math.abs(x) > (/^b/.test(v.m) ? 0.5 : 0.34)) v.k = 'out'
    else if (v.h && Math.abs(v.h[0] - x) < 0.24) v.k = 'block'
    else if (u) v.k = 'blur'
    if (u && v.k !== 'block') v.u = near2(u)
    return { v, seg, shake, wob: shake ? Math.sin(t * 70) * 0.012 : 0 }
  }

  // ── 카메라 ────────────────────────────────────────────
  // 찍고 나면 사진이 크게 튀어나와 이름을 보여 주고, 그동안 아이도 멈춰 기다린다.
  function camera(root, id, slots) {
    const reel = film(s, id),
      shots = []
    let hold = 0,
      said = null,
      autoAt = 0
    function press(lens, v) {
      if (hold > 0 || shots.length >= FILM) return false
      const shot = { ...v }
      shot.name = playDays.nameShot(s, id, shot.k, shots.map((r) => r.name))
      shots.push(shot)
      hold = 1.8
      print(root, lens, shot)
      const slot = slots.children[shots.length - 1],
        side = Math.min(lens.width, lens.height)
      slot.firstChild.getContext('2d').drawImage(lens, (lens.width - side) / 2, lens.height - side, side, side, 0, 0, 132, 132)
      slot.dataset.kind = kinds[shot.k].tier > 3 ? 'best' : shot.k
      slot.lastChild.textContent = kinds[shot.k].tag
      // 부탁받은 것 가운데 이걸로 채운 줄에 표시한다.
      playDays.metOf(s, id, shots).forEach((at, i) => at === shots.length - 1 && (root.querySelectorAll('.sp-wants li')[i].dataset.got = '1'))
      sound('tick')
      setTimeout(() => sound(kinds[shot.k].tier > 3 ? 'success' : kinds[shot.k].tier > 2 ? 'good' : 'pop'), 130)
      return true
    }
    return {
      reel,
      shots,
      press,
      get held() {
        return hold > 0
      },
      full: () => shots.length >= FILM && hold <= 0,
      tick(dt, t, lens) {
        if (hold > 0) {
          hold -= dt
          return
        }
        const now = moment(reel, t)
        if (now.seg.says && said !== now.seg) {
          said = now.seg
          bubble(root, now.seg.says)
          sound('chat')
        }
        // 자동으로 볼 때는 부모가 대신 누른다. 늘 잘 찍지는 못한다.
        const asked = playDays.wantsOf(s, id)?.list,
          open = playDays.metOf(s, id, shots)
        if (typeof autoOn === 'function' && autoOn() && t > autoAt && ((asked ? asked.some((w, i) => open[i] < 0 && playDays.asked(w, now.v)) : kinds[now.v.k].tier > 2) || (t > reel.len * (0.35 + shots.length * 0.25) && roll(s, 'snap/slip' + shots.length) < 0.6))) {
          autoAt = t + 0.9
          press(lens, now.v)
        }
      },
    }
  }
  function print(root, lens, shot) {
    const box = root.querySelector('.sp-pop'),
      c = box.querySelector('canvas')
    ;[c.width, c.height] = [360, Math.round((360 * Math.min(lens.height, lens.width * 0.86)) / lens.width)]
    const cut = Math.min(lens.height, lens.width * 0.86)
    c.getContext('2d').drawImage(lens, 0, lens.height - cut, lens.width, cut, 0, 0, c.width, c.height)
    box.querySelector('b').textContent = shot.name
    box.dataset.tier = kinds[shot.k].tier
    // 사진에 반쯤 가린 말풍선은 치운다.
    root.querySelector('.yr-say')?.classList.remove('yr-now')
    for (const [node, name] of [[box, 'sp-now'], [root, 'yr-snapped']]) {
      node.classList.remove(name)
      void node.offsetWidth
      node.classList.add(name)
    }
  }
  function bubble(root, text) {
    const n = root.querySelector('.yr-say')
    n.textContent = tell(s, text)
    n.classList.remove('yr-now')
    void n.offsetWidth
    n.classList.add('yr-now')
  }
  const popHtml = '<div class="sp-pop" aria-hidden="true"><canvas></canvas><b></b></div>'
  // 화면 네 귀퉁이의 금과 남은 장수. 언제 눌러야 하는지는 알려 주지 않는다. 아이 얼굴을 보고 정한다.
  function marks(g, left) {
    const { width: w, height: h } = g.canvas,
      m = Math.min(w, h) * 0.045,
      k = m * 1.7
    g.fillStyle = '#fffdf3'
    for (const [x, y, a, b] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) {
      g.fillRect(Math.min(x, x + a * k), Math.min(y, y + b * 5), k, 5)
      g.fillRect(Math.min(x, x + a * 5), Math.min(y, y + b * k), 5, k)
    }
    g.font = `700 ${Math.round(Math.min(w, h) * 0.05)}px Gal, monospace`
    g.textAlign = 'right'
    g.lineWidth = 7
    g.lineJoin = 'round'
    g.strokeStyle = '#1a1230'
    g.strokeText(`남은 사진 ${left}장`, w - m * 1.7, h - m * 1.9)
    g.fillText(`남은 사진 ${left}장`, w - m * 1.7, h - m * 1.9)
  }

  // ── 부모석에서 ────────────────────────────────────────
  // yearly.js 의 seats 와 같은 모양이다. 거기의 무대는 6.6초라 이 차례의 길이에 맞춰 늘여 쓴다.
  const SHOW = 6.6
  function seat(c) {
    const cam = camera(c.root, 'stage', c.root.querySelector('.yr-shots')),
      k = cam.reel.len / SHOW
    let now = 0
    return {
      shots: cam.shots,
      press(t) {
        if (cam.held) return
        const { v } = moment(cam.reel, t * k)
        // 사진에는 화면의 금이 안 찍힌다.
        c.clean({ v })
        cam.press(c.lens, v)
      },
      step(dt, t) {
        now = t
        cam.tick(dt, t * k, c.lens)
      },
      rate: () => (cam.held ? 0 : cam.full() ? 3 : 1 / k),
      look: (t) => ({ ...moment(cam.reel, t * k), left: FILM - cam.shots.length }),
      end() {
        const best = cam.shots[cam.shots.length ? playDays.bestOf(cam.shots) : -1]
        return best ? { kind: best.k, t: now, v: best } : { kind: 'late', t: 5.2 }
      },
    }
  }

  // ── 제 화면을 여는 날 ─────────────────────────────────
  // o: { id, place, title, text, sit, skip, then(결과) }. 읽고 → 찍고 → 석 장을 본다.
  let turnNo = 0
  function stagePhoto(g, wob = 0, x = 0) {
    const { width: W, height: H } = g.canvas,
      from = $('stage'),
      wide = Math.min(1, ((W / H) * from.height) / from.width) * 0.94,
      high = ((wide * from.width) / W) * H / from.height,
      left = Math.min(1 - wide, Math.max(0, (1 - wide) * (0.5 + x * 0.35) + wob))
    g.imageSmoothingEnabled = false
    g.drawImage(from, left * from.width, (1 - high) * 0.6 * from.height, wide * from.width, high * from.height, 0, 0, W, H)
  }
  function open(o) {
    const mine = ++turnNo,
      wants = playDays.wantsOf(s, o.id),
      lv = Math.min(2, stage(s))
    artLoad(sheetsOf(lv, s.family.girl))
    show({ place: o.place, who: 'none' }, '', '', '', { view: 'yr-show' })
    $('caption').innerHTML = ''
    write(
      `<div class="yr-cam yr-phone sp-cam" data-seat="snap" data-skin="field" data-phase="wait" data-brief aria-live="off"><div class="yr-view">` +
        `<canvas class="yr-lens" width="${narrow() ? 720 : 960}" height="${narrow() ? 760 : 540}" role="img" aria-label="${tell(s, '휴대폰 화면 속의 {아이}')}"></canvas>` +
        '<i class="yr-flash"></i><div class="yr-hud"><span class="yr-clock"><i></i></span></div>' +
        (wants ? `<ul class="sp-wants" aria-label="부탁받은 사진">${wants.list.map((w) => `<li>${w.name}</li>`).join('')}</ul>` : '') +
        '<p class="yr-say"></p>' +
        popHtml +
        `</div><div class="yr-brief"><h1>${tell(s, o.title)}</h1><p>${tell(s, o.text)}</p><p class="sp-how"><b>${wants ? `${wants.list.map((w) => w.name).join('과 ')}, 이 둘을 노려 보세요. 세 장 찍을 수 있어요.` : '웃을 때 누르면 돼요. 세 장 찍을 수 있어요.'}</b>${tell(s, wants ? wants.text + (s.체력 < 40 ? ' 오늘은 내가 지쳐서 손이 떨려요.' : '') : s.체력 < 40 ? '오늘은 내가 지쳐서 손이 떨려요.' : '잘 나오면 {아이}과/와 더 가까워져요.')}</p>` +
        `<div class="sp-two">${btn(tell(s, o.sit), start, 'yr-go')}${btn(tell(s, o.skip), () => leave(null), 'yr-go yr-soft sp-skip')}</div></div>` +
        `<div class="yr-keys"><div class="yr-shots">${'<span><canvas width="132" height="132"></canvas><b></b></span>'.repeat(FILM)}</div>` +
        `<button type="button" class="yr-hit"><b>찰칵</b></button></div></div>`,
    )
    const root = $('paper').firstElementChild,
      lens = root.querySelector('.yr-lens'),
      g = lens.getContext('2d'),
      cam = camera(root, o.id, root.querySelector('.yr-shots'))
    let t = 0,
      last = 0,
      going = false,
      over = false
    const fit = () => {
      if (narrow()) lens.height = Math.round((720 * lens.clientHeight) / lens.clientWidth) || 760
    }
    fit()
    const alive = () => mine === turnNo && root.isConnected
    const draw = (bare) => {
      const now = moment(cam.reel, t),
        { width: W, height: H } = lens
      stagePhoto(g, now.wob, now.v.x)
      if (!going) return paint(g, { k: 'calm', m: o.id === 'summer' ? 'home' : 'kids', x: W > H * 1.2 ? 0.26 : 0, y: 0, ...(o.id === 'grad' && { p: 'flower' }) }, { girl: s.family.girl, turn: s.turn })
      paint(g, now.v, { girl: s.family.girl, turn: s.turn })
      if (!bare) {
        if (!cam.held) noise(g, now.v, now.seg)
        marks(g, FILM - cam.shots.length)
      }
    }
    function start() {
      if (going) return
      going = true
      delete root.dataset.brief
      scrollTo(0, 0)
      root.dataset.phase = 'open'
      fit()
      sound('whoosh')
      root.querySelector('.yr-hit').focus({ preventScroll: true })
    }
    function shoot() {
      if (!going || over || cam.held) return
      draw(true)
      cam.press(lens, moment(cam.reel, t).v)
    }
    function leave(shots) {
      if (over) return
      over = true
      stopKeys.abort()
      if (shots?.length) o.before?.()
      const r = shots?.length ? playDays.keep(s, { id: o.id, place: o.place, shots, title: o.name }) : null
      o.then(r)
    }
    const stopKeys = new AbortController()
    let touched = -9999
    root.querySelector('.yr-view').addEventListener('pointerdown', (e) => {
      if (e.button || !going) return
      e.preventDefault()
      touched = performance.now()
      shoot()
    })
    const hit = root.querySelector('.yr-hit')
    hit.addEventListener('pointerdown', (e) => {
      if (e.button) return
      e.preventDefault()
      touched = performance.now()
      shoot()
    })
    // 화면 읽어 주는 도구는 누름 없이 click 만 보낸다.
    hit.addEventListener('click', () => performance.now() - touched > 900 && shoot())
    root.addEventListener('contextmenu', (e) => e.preventDefault())
    document.addEventListener(
      'keydown',
      (e) => {
        if (!alive() || $('pop').open || e.repeat || (e.key !== ' ' && e.key !== 'Enter') || !going) return
        e.preventDefault()
        touched = performance.now()
        shoot()
      },
      { signal: stopKeys.signal },
    )
    function frame(now) {
      if (!alive() || over) return stopKeys.abort()
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      if (!$('pop').open && !document.hidden) {
        if (going) {
          draw()
          cam.tick(dt, t, lens)
          if (!cam.held) t += dt * (cam.full() ? 4 : 1)
          root.querySelector('.yr-clock i').style.transform = `scaleX(${Math.max(0, 1 - t / cam.reel.len)})`
          if (t >= cam.reel.len || cam.full()) return leave(cam.shots)
        } else draw()
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    music('warm')
  }
  // 찍은 석 장. 제일 잘 나온 것이 크게 놓이고, 나머지도 눌러 크게 볼 수 있다. 버리는 사진은 없다.
  function prints(rec, o) {
    let on = o.on ?? rec.best
    // 찰칵을 누르는 순간 필름이 끝나면, 그 손가락이 같은 자리에 온 단추까지 눌러서 사진을 못 보고 지나간다.
    const born = performance.now()
    show({ place: rec.place, who: 'none' }, '', '', '', { view: 'yr-bow' })
    $('caption').innerHTML = ''
    const draw = () => {
      const v = rec.shots[on]
      write(
        `<div class="sp-prints"><h1>${tell(s, o.head)}</h1>` +
          `<figure class="sp-big" data-tier="${kinds[v.k].tier}">${picture({ shot: v, place: rec.place, turn: rec.turn }, s)}<figcaption>${v.name}</figcaption></figure>` +
          `<div class="sp-rest">${rec.shots.map((r, i) => `<button type="button" class="sp-small" data-shot="${i}" aria-pressed="${i === on}" aria-label="${r.name}">${picture({ shot: r, place: rec.place, turn: rec.turn }, s)}<small>${r.ask || kinds[r.k].tag}</small></button>`).join('')}</div>` +
          `<div class="sp-news"><p>${rec.text}</p>${o.more ? `<p>${o.more}</p>` : ''}${chips(o.moved)}${btn(tell(s, typeof o.go === 'function' ? o.go(on) : o.go), () => performance.now() - born > 700 && o.then(on), 'yr-go')}</div></div>`,
      )
    }
    draw()
    if (kinds[rec.shots[rec.best].k].tier > 2) sound('success')
    $('paper').onclick = (e) => {
      const n = e.target.closest('.sp-small')
      if (!n || !$('paper').querySelector('.sp-prints')) return
      on = +n.dataset.shot
      sound('tick')
      draw()
    }
  }

  // ── 앨범에 붙는 사진 ──────────────────────────────────
  // 배경은 장소 사진 그대로 두고 그 위에 아이만 그린다. 그림이 늦게 오면 올 때까지 다시 그려 본다.
  function picture(r, z = s) {
    const then = { ...z, turn: r.turn }
    artLoad(sheetsOf(Math.min(2, stage(then)), z.family?.girl))
    const data = JSON.stringify({ v: r.shot, girl: z.family?.girl ? 1 : 0, turn: r.turn }).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    return photo(r.place, then).replace('class="photo', 'class="sp-own photo').replace(/<\/span>$/, `<canvas class="sp-ink" width="480" height="270" data-snap="${data}"></canvas></span>`)
  }
  function develop() {
    let late = false
    for (const c of document.querySelectorAll('canvas[data-snap]')) {
      const { v, girl, turn } = JSON.parse(c.dataset.snap),
        box = c.getBoundingClientRect()
      if (box.width > 4) [c.width, c.height] = [480, Math.round((480 * box.height) / box.width) || 270]
      if (paint(c.getContext('2d'), v, { girl, turn })) {
        c.dataset.done = c.dataset.snap
        delete c.dataset.snap
        if (v.u) c.closest('.photo')?.classList.add('sp-blurred')
      } else late = true
    }
    if (late) setTimeout(develop, 250)
  }
  let waiting = false
  new MutationObserver(() => {
    if (waiting) return
    waiting = true
    requestAnimationFrame(() => {
      waiting = false
      if (document.querySelector('canvas[data-snap]')) develop()
    })
  }).observe(document.body, { childList: true, subtree: true })

  // ── 사진첩 ────────────────────────────────────────────
  function book(grade, pick = null) {
    const pages = playDays.pagesOf(s)
    if (!pages.length) return modal('사진첩', '<p>아직 사진이 없어요. 학예회나 여름방학에 찍은 사진이 여기에 꽂혀요.</p>')
    const at = pages.includes(grade) ? grade : pages.at(-1),
      n = pages.indexOf(at),
      list = playDays.pageOf(s, at),
      kept = s.keepsakes.find((r) => r.grade === at),
      on = (r) => !!kept && kept.turn === r.turn && kept.title === r.title,
      turnTo = (i) => btn(i < n ? '‹' : '›', () => book(pages[i]), 'sp-turn', !pages[i], i < n ? '앞 학년' : '다음 학년')
    const tile = (r, i) =>
      `<button type="button" class="sp-tile${r.mine ? ' sp-mine' : ''}" data-tile="${i}"${on(r) ? ' data-on' : ''}>${typeof photoWithUs === 'function' ? photoWithUs(r, s) : ''}<b>${r.title}</b>${on(r) ? '<i>냉장고</i>' : ''}</button>`
    const one = pick != null && list[pick]
    modal(
      '사진첩',
      `<div class="sp-book"><div class="sp-head">${turnTo(n - 1)}<b>${grades[at]}</b>${turnTo(n + 1)}</div>` +
        (one
          ? `<figure class="sp-look">${photoWithUs(one, s)}<figcaption><small>${stamp(one)}</small><b>${one.title}</b><p>${one.mine ? one.body : photoRecord(one).body}</p></figcaption></figure>` +
            (on(one)
              ? '<p class="sp-on">지금 냉장고에 붙어 있어요.</p>'
              : btn(kept ? `${grades[at]} 냉장고 사진을 이걸로 바꾸기` : `${grades[at]} 사진으로 냉장고에 붙이기`, () => pinned(one, at), 'gold wide sp-pin')) +
            btn(`${grades[at]} 사진 모두 보기`, () => book(at), 'wide')
          : (list.length
              ? `<p class="small">사진을 누르면 크게 보고 냉장고에 붙일 수 있어요. 학년마다 한 장씩 붙여요.</p><div class="sp-tiles">${list.map(tile).join('')}</div>`
              : '<p>이 학년에는 앨범에 꽂은 사진이 없어요.</p>')) +
        '</div>',
    )
    $('inside').querySelectorAll('[data-tile]').forEach((b) =>
      b.addEventListener('click', () => {
        sound('page')
        book(at, +b.dataset.tile)
      }),
    )
  }
  function pinned(one, at) {
    const kept = playDays.pin(s, one)
    save()
    sound('stamp')
    modal(
      '사진첩',
      `<div class="sp-book"><figure class="sp-look sp-stuck">${photoWithUs(kept, s)}<figcaption><b>${kept.title}</b><p>${kept.line}</p></figcaption></figure><p class="sp-on">${grades[at]} 사진으로 냉장고에 붙였어요.</p>${btn('사진첩으로', () => book(at), 'gold wide')}</div>`,
    )
  }

  // ── 어느 날에 무엇을 찍나 ─────────────────────────────
  // 여름은 어디를 갔느냐로, 나이로 글이 다르다. 번호는 calendar.js 의 vacationTypes 와 같다.
  const summerTold = {
    0: ['방학이 3일 남은 저녁이다. {아이}이/가 놀이터에서 집에 갈 생각을 안 한다. 올여름에는 사진을 한 장도 안 찍은 게 생각나서 휴대폰을 꺼냈다.', '방학이 며칠 안 남아서 {아이}을/를 데리고 편의점까지 걸었다. 놀이터 앞에서 휴대폰을 꺼냈더니 {아이}이/가 얼굴부터 돌린다.'],
    1: ['영어 캠프 마지막 날에 연극을 했다. {아이}은/는 대사가 “예스” 하나였는데 끝나고 나서도 신이 나서 뛰어다닌다. 지금 찍어 둬야겠다.', '영어 캠프 마지막 날이라 데리러 갔다. 휴대폰을 꺼냈더니 {아이}이/가 동생들 보는데 왜 이러냐고 한다.'],
    3: ['두 주 만에 공항에서 {아이}을/를 만났다. 얼굴이 새까맣게 탔다. {아이}이/가 가방을 던져 놓고 뛰어온다.', '두 주 만에 공항에서 {아이}을/를 만났다. 반가워서 휴대폰부터 꺼냈더니 사람들 본다고 창피해한다.'],
    4: ['바다에 온 지 이틀째다. {아이}이/가 파도를 피해서 이리 뛰고 저리 뛴다. 휴대폰을 꺼내서 따라다녔다.', '바다까지 왔는데 {아이}은/는 모래에 앉아서 휴대폰만 본다. 사진 한 장만 찍자고 했더니 한숨부터 쉰다.'],
    5: ['할머니 댁 마당에서 {아이}이/가 수박을 먹다 말고 강아지처럼 뛰어다닌다. 할머니가 저걸 좀 찍어 두라고 하셨다.', '할머니가 손주 사진을 새로 하나 갖고 싶다고 하셨다. {아이}은/는 할머니 부탁이라 싫다는 말은 못 하고 입만 내밀고 있다.'],
    6: ['도서관에서 나오는 {아이}이/가 책을 한 아름 안고 웃는다. 다 만화책이다. 올여름 사진이 없는 게 생각나서 휴대폰을 꺼냈다.', '도서관 매점 앞에서 {아이}을/를 만났다. 여름이 다 갔는데 사진이 한 장도 없어서 휴대폰을 꺼냈더니 얼굴부터 돌린다.'],
  }
  // 다녀온 여름의 사진. 다 찍고 석 장을 본 뒤에 앨범에 끼운다. 셈은 calendar.js 의 endHoliday 가 한다.
  function summer(item) {
    const h = s.holiday,
      place = playDays.summerPlace(s)
    const after = () => {
      const rec = s.snaps.findLast((r) => r.id === 'summer' && r.turn === s.turn)
      prints(rec, { head: grades[year(s)] + ' 여름에 찍은 사진', more: item.said, moved: item.moved, go: rec.shots.length > 2 ? '세 장 다 앨범에 끼우기' : '앨범에 끼우기', then: () => done() })
    }
    if (item.shot) return after()
    let told = null
    open({
      id: 'summer',
      place,
      title: grades[year(s)] + ' 여름방학 사진',
      name: h.title,
      text: h.kind === 4 && h.tripScene?.id === 'w-trip-rain' ? '창문에 빗방울이 자꾸 흐른다. {아이}이/가 손바닥으로 김을 닦았다. 그때 사진을 한 장 남기고 싶었다.'
        : h.kind === 4 && h.tripScene?.id === 'w-trip-room' ? '짐을 싸기 전에 숙소 창가에서 한 장만 찍자고 했다. {아이}이/가 커튼을 활짝 열었다.'
          : summerTold[h.kind][year(s) > 3 ? 1 : 0],
      sit: '휴대폰 꺼내기',
      skip: '눈으로만 보기',
      // 앨범에는 이 여름에 있던 일이 먼저 꽂히고, 그 사진 자리에 내가 찍은 것이 들어간다.
      before: () => (told = endHoliday(s)),
      then(r) {
        if (!r) {
          item.watched = true
          save()
          return summerView(item)
        }
        Object.assign(item, { shot: true, moved: r.moved, said: /사진|찍/.test(told.text) ? '' : tell(s, `{아이}이/가 말했다. ${told.text}`) })
        save()
        after()
      },
    })
  }
  // 중학교 졸업식. 여기서 찍은 사진이 그해 냉장고 사진이 된다. 따로 고르는 화면은 없앴다.
  function grad(item) {
    const place = 'gate',
      after = () => {
        const rec = s.snaps.findLast((r) => r.id === 'grad' && r.turn === s.turn)
        prints(rec, {
          head: '중학교 졸업식',
          moved: item.moved,
          go: '이 사진 냉장고에 붙이기',
          then(i) {
            playDays.pinGrad(s, rec, i)
            save()
            sound('stamp')
            done()
          },
        })
      }
    if (item.shot) return after()
    open({
      id: 'grad',
      place,
      title: '중학교 졸업식',
      name: '중학교 졸업식',
      text: '졸업식이 끝나고 {아이}이/가 꽃다발을 들고 교문 앞에 섰다. 친구들이 부르는데 사진부터 찍고 가라고 붙잡았다. 이 교복을 입은 사진은 오늘이 마지막이다.',
      sit: '휴대폰 꺼내기',
      skip: '사진은 안 찍기',
      then(r) {
        if (!r) {
          item.watched = true
          save()
          return photoView(item)
        }
        playDays.gradRow(s, r)
        Object.assign(item, { shot: true, moved: r.moved })
        save()
        after()
      },
    })
  }

  return { seat, paint, marks, noise, popHtml, sheetsOf, open, prints, picture, book, summer, grad, moment, film }
})()
