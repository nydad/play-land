'use strict'
// 사진 찍는 날과 사진첩. 표정이 바뀌는 셈과 글은 playdays.js 에 있고 여기서는 화면을 열고, 그린다.
//   snapDay.open(o)          말을 걸고 석 장을 찍는 화면(여름, 졸업식). 다 찍고 나면 o.then 을 부른다
//   snapDay.picture(r, z)    앨범과 냉장고에 붙는, 내가 찍은 사진 한 장
//   snapDay.book(학년)       사진첩. 해마다 넘겨 보고 한 장을 냉장고에 붙인다
const snapDay = (() => {
  const { kinds } = playDays
  const sound = (name) => typeof sfx === 'function' && sfx(name)
  const music = (name) => typeof tune === 'function' && tune(name)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = () => innerWidth <= 810
  const chips = (moved) => (typeof chipRow === 'function' && typeof movedChips === 'function' ? chipRow(movedChips(s, moved || [])) : '')

  // ── 아이의 그림 ───────────────────────────────────────
  // 얼굴 시트는 네 칸 두 줄이다. kids, cheer, quiet 는 맨 앞에 초3이 있어 한 칸씩 밀린다. phone 은 교복 입은 중고생뿐이다.
  const sheetCell = {
    kids: (lv, girl) => lv + 1 + (girl ? 0 : 4),
    cheer: (lv, girl) => lv + 1 + (girl ? 0 : 4),
    quiet: (lv, girl) => lv + 1 + (girl ? 0 : 4),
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
  const sheetsOf = (lv, girl) => ['kids', 'cheer', 'home', 'uneasy', 'quiet', 'startled', 'sulky', 'sleepy', 'giggle', 'phone', `mini-${girl ? 'girl' : 'boy'}${lv + 1}`]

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
  // 졸업식 꽃다발. 얼굴 그림과 점의 굵기가 같게 작은 판에 그려 두고 키운다.
  let bunch = null
  function flower() {
    if (bunch) return bunch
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
    // 가장자리의 흐린 점을 없애 도트처럼 또렷하게 한다.
    const dots = g.getImageData(0, 0, c.width, c.height)
    for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = dots.data[i] > 110 ? 255 : 0
    g.putImageData(dots, 0, 0)
    return (bunch = c)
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
      // 예전 저장의 브이(v)는 손을 안 그리고 얼굴만 그린다.
      const hold = { flower: [-0.38, 0.6, 0.42], flowerUp: [-0.4, 0.5, 0.52] }[v.p],
        held = hold && flower()
      const one = (dx, dy) => {
        g.save()
        g.translate(cx + dx, top + dy)
        if (v.f) g.scale(-1, 1)
        g.imageSmoothingEnabled = size < 640
        g.drawImage(art, -size / 2, 0, size, size)
        g.restore()
        if (!held) return
        // 활짝 웃을 때는 꽃다발도 조금 올라간다.
        const [x, y, k] = hold,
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
  // ── 말을 걸고 찍는 화면 ───────────────────────────────
  // o: { id, item, place, title, text, name, sit, skip, before, then(결과) }. 읽고 → 말을 걸고 찍고 → 석 장을 본다.
  // 하다 만 판은 하던 일(item.snap)에 남아서 다시 켜도 이어서 찍는다. 표정이 바뀌는 셈은 playdays.js 에 있다.
  function stagePhoto(g) {
    const { width: W, height: H } = g.canvas,
      from = $('stage'),
      wide = Math.min(1, ((W / H) * from.height) / from.width) * 0.94,
      high = ((wide * from.width) / W) * H / from.height
    g.imageSmoothingEnabled = false
    g.drawImage(from, ((1 - wide) / 2) * from.width, (1 - high) * 0.6 * from.height, wide * from.width, high * from.height, 0, 0, W, H)
  }
  const me = () => ({ girl: s.family.girl, turn: s.turn })
  // 그림 위에 적는 이름표. 지금 얼굴과 남은 장수를 적는다.
  function plate(g, text, x, y, size, right = false) {
    g.font = `700 ${size}px Gal, monospace`
    g.textAlign = 'left'
    const w = g.measureText(text).width + size,
      left = right ? x - w : x
    g.fillStyle = '#1a1230d9'
    g.fillRect(left, y, w, size * 1.7)
    g.fillStyle = '#fffdf3'
    g.fillText(text, left + size / 2, y + size * 1.2)
  }
  const wentWords = {
    laugh: '아까 웃었어요',
    up: '아까 이쪽을 봤어요',
    calm: '아까 얌전해졌어요',
    mend: '아까 풀렸어요',
    down: '아까 딴 데를 봤어요',
    same: '아까 그대로였어요',
    still: '아까 안 통했어요',
    pout: '아까 삐졌어요',
    again: '아까 삐졌어요',
    hop: '아까 뛰었어요',
    shut: '아까 눈을 감았어요',
  }
  function open(o) {
    const { item, id } = o,
      wants = playDays.wantsOf(s, id),
      calls = playDays.patience(s),
      note = playDays.wordNote(s, id),
      words = playDays.wordsOf(s, id)
    artLoad(sheetsOf(Math.min(2, stage(s)), s.family.girl))
    function leave(shots) {
      if (shots?.length) o.before?.()
      o.then(shots?.length ? playDays.keep(s, { id, place: o.place, shots, title: o.name }) : null)
    }
    if (!item.snap)
      return yearTools.scene({
        place: o.place,
        title: tell(s, o.title),
        text: tell(s, o.text),
        html:
          (wants ? `<p><b>${wants.list.map((w) => w.name).join('과 ')}, 이 둘을 찍어 봐요.</b> ${tell(s, typeof wants.text === 'function' ? wants.text(s) : wants.text)}</p>` : '') +
          `<p>말을 걸면 표정이 바뀌어요. 마음에 드는 얼굴일 때 찍어요. 사진은 세 장, 말은 ${calls > 4 ? '여섯' : '네'} 번까지예요.</p>` +
          (note ? `<p>${note}</p>` : ''),
        picks: [
          {
            say: tell(s, o.sit),
            auto: true,
            go() {
              item.snap = playDays.moodStart(s, id)
              save()
              open(o)
            },
          },
          { say: tell(s, o.skip), soft: true, go: () => leave(null) },
        ],
        draw(g) {
          stagePhoto(g)
          paint(g, playDays.lookOf(s, id, { heat: 0, face: '' }), me())
        },
      })
    // 찍은 사진은 그림 귀퉁이에 작게 붙는다.
    const thumbs = []
    function thumb(v, i) {
      if (thumbs[i]) return thumbs[i]
      const c = document.createElement('canvas')
      ;[c.width, c.height] = [150, 120]
      const g = c.getContext('2d')
      stagePhoto(g)
      if (paint(g, v, me())) thumbs[i] = c
      return c
    }
    let lit = -9
    const root = yearTools.scene({
      place: o.place,
      html: '<div class="pl"></div>',
      least: 120,
      draw(g, t) {
        const { width: W, height: H } = g.canvas,
          z = item.snap,
          v = playDays.lookOf(s, id, z),
          k = Math.round(W * 0.042)
        // 뛰는 중에는 위아래로 뛴다. 나머지는 숨 쉬듯 조금만 움직인다.
        if (!still()) v.y = v.m === 'b5' ? 0.06 + Math.abs(Math.sin(t * 5)) * 0.2 : v.y
        stagePhoto(g)
        paint(g, v, me())
        plate(g, playDays.faceName(s, id, z), W * 0.03, H * 0.04, k)
        plate(g, `남은 사진 ${playDays.FILM - z.shots.length}장`, W * 0.97, H * 0.04, k, true)
        z.shots.forEach((r, i) => {
          const w = W * 0.17,
            h = w * 0.8,
            x = W * 0.03 + i * (w + W * 0.02)
          g.fillStyle = '#fffdf3'
          g.fillRect(x - 5, H * 0.96 - h - 5, w + 10, h + 10)
          g.drawImage(thumb(r, i), x, H * 0.96 - h, w, h)
        })
        const flash = 1 - (performance.now() - lit) / 260
        if (flash > 0) {
          g.fillStyle = `rgba(255,255,255,${flash})`
          g.fillRect(0, 0, W, H)
        }
      },
    })
    const act = (n) => {
      if (!root.isConnected || (n < 0 ? playDays.filmOver(item.snap) : !item.snap.left)) return
      if (n < 0) {
        item.snap = playDays.press(s, id, item.snap)
        const r = item.snap.shots.at(-1),
          met = playDays.metOf(s, id, item.snap.shots).includes(item.snap.shots.length - 1)
        item.snap.say = `찰칵. ‘${r.name}’` + (met ? ' 찍고 싶던 사진이다!' : '')
        item.snap.tone = met || (!wants && kinds[r.k].tier > 2) ? 'good' : ''
        lit = performance.now()
        sound('tick')
        setTimeout(() => sound(met ? 'success' : 'pop'), 130)
      } else {
        const r = playDays.speak(s, id, item.snap, n)
        item.snap = { ...r.mood, say: r.line, tone: /laugh|hop/.test(r.went) || r.mood.face === 'up' ? 'good' : /pout|again|still|shut/.test(r.went) ? 'bad' : '' }
        sound(/laugh|hop/.test(r.went) ? 'good' : /pout|again/.test(r.went) ? 'bad' : 'pop')
      }
      save()
      board()
    }
    function board() {
      const z = item.snap,
        over = playDays.filmOver(z),
        met = playDays.metOf(s, id, z.shots),
        auto = playDays.autoPress(s, id, z),
        mark = (on) => (on ? (typeof autoOn === 'function' && autoOn() ? ' gold primary' : '') : ''),
        card = (w, n) =>
          `<button type="button" class="pl-card${mark(!over && auto === n)}" data-say="${n}"${!over && auto === n ? ' data-auto' : ''}${z.left && !over ? '' : ' disabled data-state="off"'} style="min-height:52px;padding:5px 6px;font-size:15px;line-height:1.35">${tell(s, typeof w.say === 'function' ? w.say(s) : w.say)}` +
          (z.last === n && !z.tired ? '<small>방금 했어요</small>' : z.seen[n] ? `<small>${wentWords[z.seen[n]]}</small>` : '') +
          '</button>'
      const box = root.querySelector('.pl')
      box.innerHTML =
        `<p class="pl-top" style="margin:0"><span>${wants ? wants.list.map((w, i) => (met[i] < 0 ? `<span style="white-space:nowrap">${w.name}</span>` : `<span style="white-space:nowrap;color:#1f6d5f">✓ ${w.name}</span>`)).join(', ') : '사진 세 장'}</span><span>${z.left ? `말 걸기 ${z.left}번 남음` : '이제 말은 못 걸어요'}</span></p>` +
        `<p class="pl-say"${z.tone ? ` data-tone="${z.tone}"` : ''} aria-live="polite">${z.say || tell(s, playDays.faceName(s, id, z) + '인 {아이}한테 무슨 말을 할까?')}</p>` +
        (over
          ? `<p class="pl-text">${tell(s, z.shots.length < playDays.FILM ? '“이제 그만 찍어.” {아이}이/가 먼저 걸어갔다. 남은 사진은 못 찍었다.' : '세 장을 다 찍었다. {아이}이/가 옆에 와서 휴대폰을 같이 들여다본다.')}</p>${btn('사진을 본다', () => leave(z.shots), 'yr-go')}`
          : `<div class="pl-cards">${words.map(card).join('')}</div>` + btn('찰칵', () => act(-1), 'yr-go' + mark(auto < 0)).replace('<button', auto < 0 ? '<button data-auto' : '<button'))
      box.querySelectorAll('[data-say]').forEach((n) => n.addEventListener('click', () => act(+n.dataset.say)))
      yearTools.fit(root, 120)
    }
    board()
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
          `<div class="sp-news"><p>${rec.text}</p>${o.more && innerHeight >= 620 ? `<p>${o.more}</p>` : ''}${chips(o.moved)}${btn(tell(s, typeof o.go === 'function' ? o.go(on) : o.go), () => performance.now() - born > 700 && o.then(on), 'yr-go')}</div></div>`,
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
    if (!pages.length) return modal('사진첩', '<p>아직 사진이 없어요. 여름방학이나 졸업식에 찍은 사진이 여기에 꽂혀요.</p>')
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
  // 비만 온 여행을 겪은 집은 그 이야기에 이어서 찍는다.
  function rainTold() {
    if (!playDays.rainyTrip(s)) return ''
    return playDays.homeEarly(s)
      ? '여행에서 하루 일찍 돌아왔더니 우리 동네는 해가 쨍쨍하다. {아이}이/가 억울하다면서 놀이터로 나갔다. 바다 사진은 한 장도 없어서 여기서라도 찍기로 했다.'
      : year(s) > 3
        ? '비만 오다가 마지막 날에야 해가 났다. {아이}은/는 모래에 앉아서 휴대폰만 본다. 집에 갈 시간이 다 돼서 얼른 휴대폰을 꺼냈다.'
        : '비만 오다가 마지막 날에야 해가 났다. {아이}이/가 바다로 뛰어나갔다. 두 시간 뒤면 집에 가야 해서 얼른 휴대폰을 꺼냈다.'
  }
  // 다녀온 여름의 사진. 다 찍고 석 장을 본 뒤에 앨범에 끼운다. 셈은 calendar.js 의 endHoliday 가 한다.
  function summer(item) {
    const h = s.holiday,
      place = playDays.summerPlace(s)
    const after = () => {
      const rec = s.snaps.findLast((r) => r.id === 'summer' && r.turn === s.turn)
      prints(rec, { head: grades[year(s)] + ' 여름에 찍은 사진', more: item.said, moved: item.moved, go: rec.shots.length > 2 ? '세 장 다 앨범에 끼운다' : '앨범에 끼운다', then: () => done() })
    }
    if (item.shot) return after()
    let told = null
    open({
      id: 'summer',
      place,
      title: grades[year(s)] + ' 여름방학 사진',
      name: h.title,
      text: rainTold() ||
        (h.kind === 4 && h.tripScene?.id === 'w-trip-room' && '짐을 싸기 전에 숙소 창가에서 한 장만 찍자고 했다. {아이}이/가 커튼을 활짝 열었다.') ||
        summerTold[h.kind][year(s) > 3 ? 1 : 0],
      item,
      sit: '휴대폰을 꺼낸다',
      skip: '눈으로만 본다',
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
          go: '이 사진을 냉장고에 붙인다',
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
      item,
      sit: '휴대폰을 꺼낸다',
      skip: '사진은 안 찍는다',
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

  return { paint, open, prints, picture, book, summer, grad }
})()
