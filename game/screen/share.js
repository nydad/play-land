'use strict'
// 보내는 그림. 졸업한 집의 이야기나 큰일 하나를 세로 그림 한 장(1080x1350)으로 그려 저장하고 보낸다.
//   share.card(s, 돌아갈 곳)     졸업한 집. 지금 하는 집(s)이나 앨범에 든 기록(s.end)이나 다 받는다
//   share.day(큰일 하나, 돌아갈 곳)  끝난 큰일 하나. lived.js 가 적어 둔 줄을 받는다
// 아이 이름은 실명일 수 있어서 처음에는 늘 빼고 그린다.
const share = (() => {
  const W = 1080,
    H = 1350,
    ink = '#382d44',
    dim = '#6b5a68',
    pine = '#195c57',
    rose = '#a23c33',
    paper = '#fff6df'
  const plain = "'Apple SD Gothic Neo','Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif",
    round = `Gal,${plain}`
  // 글씨가 오기 전에 그리면 다른 글꼴로 굳어 버린다. 굵은 것과 보통 것을 먼저 받아 둔다.
  const fonts = () =>
    Promise.race([
      Promise.all(['700 40px Gal', '400 40px Gal'].map((f) => document.fonts?.load?.(f, '가나다'))).catch(() => {}),
      new Promise((done) => setTimeout(done, 2500)),
    ])
  // 주소는 지금 열린 곳에서 만든다. 뒤에 붙은 물음(쿼리)은 뺀다.
  const address = () =>
    !nativeApp.on && /^https?:$/.test(location.protocol) ? (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '') : ''

  // ── 그리는 연장 ──
  function kit(g) {
    const font = (size, bold = false, face = round) => (g.font = `${bold ? 700 : 400} ${size}px ${face}`)
    // 낱말 사이에서만 줄을 바꾼다. 한 낱말이 자리보다 길 때만 글자 사이에서 끊는다.
    const lines = (text, width, most = 9) => {
      const out = []
      let now = ''
      for (const word of String(text).split(/\s+/)) {
        const next = now ? now + ' ' + word : word
        if (g.measureText(next).width <= width) {
          now = next
          continue
        }
        if (now) out.push(now)
        now = word
        while (g.measureText(now).width > width) {
          let n = now.length - 1
          while (n > 1 && g.measureText(now.slice(0, n)).width > width) n--
          out.push(now.slice(0, n))
          now = now.slice(n)
        }
      }
      if (now) out.push(now)
      if (out.length <= most) return out
      const cut = out.slice(0, most)
      while (cut[most - 1].length > 1 && g.measureText(cut[most - 1] + '…').width > width) cut[most - 1] = cut[most - 1].slice(0, -1)
      cut[most - 1] = cut[most - 1].replace(/[\s,.]+$/, '') + '…'
      return cut
    }
    // 글을 쓰고 그 아래 자리(y)를 돌려준다. y 는 첫 줄의 윗선이다.
    const write = (text, x, y, { size = 32, bold, face, color = ink, width = W, most, gap = 1.36, align = 'left' } = {}) => {
      font(size, bold, face)
      g.fillStyle = color
      g.textAlign = align
      g.textBaseline = 'alphabetic'
      const rows = lines(text, width, most)
      rows.forEach((row, i) => g.fillText(row, x, Math.round(y + size * 0.88 + i * size * gap)))
      return y + size * (gap * (rows.length - 1) + 1.12)
    }
    const box = (x, y, w, h, color) => {
      g.fillStyle = color
      g.fillRect(x, y, w, h)
    }
    // 도트 그림답게 모서리를 한 칸씩 깎은 네모
    const chip = (x, y, w, h, color, n = 6) => {
      g.fillStyle = color
      g.fillRect(x + n, y, w - n * 2, h)
      g.fillRect(x, y + n, w, h - n * 2)
    }
    // 장면을 자리에 꽉 차게 잘라 넣는다. up 은 위쪽을 얼마나 남길까(0 위, 1 아래)
    const picture = (img, x, y, w, h, up = 0.5, zoom = 1) => {
      const scale = Math.max(w / img.width, h / img.height) * zoom,
        sw = w / scale,
        sh = h / scale
      g.imageSmoothingEnabled = scale < 0.9
      g.imageSmoothingQuality = 'high'
      g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * up, sw, sh, x, y, w, h)
    }
    // 인화한 사진 한 장. 흰 테두리와 그늘이 있고 조금 기울어 있다.
    const snapshot = (img, x, y, w, h, tilt, caption, small) => {
      g.save()
      g.translate(x + w / 2, y + h / 2)
      g.rotate((tilt * Math.PI) / 180)
      g.translate(-w / 2, -h / 2)
      g.shadowColor = 'rgba(56, 30, 50, .42)'
      g.shadowBlur = 22
      g.shadowOffsetY = 9
      box(0, 0, w, h, '#fffdf6')
      g.shadowColor = 'transparent'
      const pad = 15,
        foot = small ? 92 : 70
      picture(img, pad, pad, w - pad * 2, h - pad - foot, 0.7, 1.12)
      write(caption, w / 2, h - foot + 13, { size: 27, bold: true, width: w - 26, most: 1, align: 'center' })
      if (small) write(small, w / 2, h - 37, { size: 22, color: dim, width: w - 26, most: 1, align: 'center' })
      // 투명 테이프
      g.fillStyle = 'rgba(255, 214, 140, .78)'
      g.fillRect(w / 2 - 58, -17, 116, 34)
      g.restore()
    }
    const stampMark = (word, x, y, color) => {
      g.save()
      g.translate(x, y)
      g.rotate(-0.17)
      font(50, true)
      const w = g.measureText(word).width + 46
      g.globalAlpha = 0.93
      g.fillStyle = paper
      g.fillRect(-w / 2, -44, w, 88)
      g.strokeStyle = color
      g.lineWidth = 7
      g.strokeRect(-w / 2, -44, w, 88)
      g.lineWidth = 2.5
      g.strokeRect(-w / 2 + 9, -35, w - 18, 70)
      g.fillStyle = color
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(word, 0, 4)
      g.restore()
    }
    // 아이가 준 상장. 금테를 두르고 도장을 찍는다.
    const diploma = (name, x, y, w, h) => {
      g.save()
      g.translate(x + w / 2, y + h / 2)
      g.rotate(-0.035)
      g.translate(-w / 2, -h / 2)
      g.shadowColor = 'rgba(56, 30, 50, .3)'
      g.shadowBlur = 12
      g.shadowOffsetY = 5
      box(0, 0, w, h, '#fffcee')
      g.shadowColor = 'transparent'
      g.strokeStyle = '#b98a3f'
      g.lineWidth = 5
      g.strokeRect(2.5, 2.5, w - 5, h - 5)
      g.lineWidth = 2
      g.strokeRect(11, 11, w - 22, h - 22)
      write('아이가 준 상장', w / 2, 25, { size: 24, color: '#7c6033', align: 'center' })
      font(30, true)
      const rows = lines(name, w - 50, 2)
      write(name, w / 2, rows.length > 1 ? 56 : 72, { size: 30, bold: true, color: '#6d3b2c', width: w - 50, most: 2, gap: 1.22, align: 'center' })
      g.restore()
    }
    return { font, lines, write, box, chip, picture, snapshot, stampMark, diploma }
  }
  const canvasOf = (h = H) => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = h
    return c
  }
  // 종이 바탕과 맨 아래 작은 글씨
  function ground(g, k) {
    const H = g.canvas.height
    k.box(0, 0, W, H, paper)
    g.fillStyle = '#f3e2bf'
    for (let y = 26; y < H; y += 34) for (let x = 26 + ((y / 34) % 2) * 17; x < W; x += 34) g.fillRect(x, y, 4, 4)
    k.box(0, H - 78, W, 78, '#23243f')
    k.box(0, H - 84, W, 6, '#ffce72')
    k.write('학부모 1회차', 48, H - 56, { size: 32, bold: true, color: '#ffe3ad' })
    k.write(address(), W - 48, H - 53, { size: 26, color: '#dfcfee', align: 'right', width: 640, most: 1 })
  }
  const pill = (g, k, text, x, y) => {
    k.font(28, true)
    const w = g.measureText(text).width + 44
    k.chip(x, y, w, 54, '#23243fe8')
    k.write(text, x + 22, y + 13, { size: 28, bold: true, color: '#ffe3ad' })
  }

  // ── 졸업한 집 ──
  const drawn = (z, scene) => sceneShot(z, scene).catch(() => null)
  const stopWord = (r) => ((r.made ?? r.id >= 0) ? '합격' : r.hired ? '취직' : '졸업')
  // 큰일 셋. 오래 끈 일을 먼저 고르고, 여덟 해에 고르게 퍼지게 한 뒤 겪은 차례대로 놓는다.
  function threeOf(list) {
    const big = list.filter((v) => affairs[v.id] && !affairs[v.id].short),
      rows = big.length >= 3 ? big : [...big, ...list.filter((v) => !big.includes(v))].slice(0, 3)
    const pick = rows.length > 3 ? [rows[0], rows[Math.floor((rows.length - 1) / 2)], rows.at(-1)] : rows
    return pick.sort((a, b) => a.turn - b.turn)
  }
  // 이 집에 겪은 큰일이 적혀 있지 않으면(예전 앨범) 냉장고에 붙인 사진 셋으로 채운다.
  function momentsOf(r, z, hide) {
    const lived = threeOf(r.lived || [])
    if (lived.length === 3)
      return {
        title: r.short ? '고3 한 해에 겪은 큰일' : '8년 동안 겪은 큰일',
        rows: lived.map((v) => {
          const e = affairs[v.id],
            st = storyOf(v.how === 'good' ? e.good : v.how === 'bad' ? e.bad : e.away || e.open) || storyOf(e.open)
          return { when: grades[Math.floor(v.turn / 12)], name: hide(v.name), line: hide(v.line), scene: { place: st.place, who: st.who, face: st.face, turn: v.turn } }
        }),
      }
    const kept = (r.keepsakes || []).filter((v) => v.title && v.turn != null).slice(0, -1)
    if (kept.length < 3) return null
    return {
      title: '냉장고에 붙인 사진',
      rows: [kept[0], kept[Math.floor(kept.length / 2)], kept.at(-1)].map((v) => ({
        when: grades[v.grade ?? Math.floor(v.turn / 12)],
        name: hide(v.title),
        line: '',
        scene: { place: v.place, who: v.who, face: v.face, turn: v.turn },
      })),
    }
  }
  async function drawHome(r, bare) {
    const z = { ...recordFamily(r), turn: 119 },
      hide = (t) => (bare ? hideName(t, z.name) : t),
      row = endings[r.tie] || endings.repair,
      far = !!r.metrics && endingBook.far(r),
      moments = momentsOf(r, z, hide),
      last = r.keepsakes?.at(-1)
    await fonts()
    // 채울 일이 없는 옛 기록은 아래를 비워 두지 않고 그림을 짧게 끝낸다.
    const c = canvasOf(moments ? H : 1108),
      g = c.getContext('2d'),
      k = kit(g)
    ground(g, k)
    // 결말 그림. 결말 화면의 ‘우리 집’과 같은 자리와 같은 달이다.
    const home = await drawn(z, { place: r.homePlace || row[3], who: row[4], tone: row[5], turn: row[6] || 109 })
    if (home) k.picture(home, 0, 0, W, 540, 0.62)
    k.box(0, 540, W, 8, '#23243f')
    // 이번 주의 집은 판이 바뀌면 다른 집이 되니 게임 판 번호를 같이 적는다. 둘이 같아야 견줄 수 있다.
    const weekly = r.origin?.weekly
    pill(g, k, weekly ? `${weekly.n}주째 집${weekly.version ? ` (${weekly.version} 버전)` : ''}` : bare ? `우리 집 ${r.short ? '고3 한 해' : '8년'}` : tell(z, `{아이}네 ${r.short ? '고3 한 해' : '8년'}`), 32, 30)

    // 졸업식 그림 가운데의 뒷모습은 여학생이다. 아들이면 강당에 셋을 세운다(결말 첫 장과 같다).
    const grad = last && (await drawn(z, { place: last.place === 'graduation' && !z.family.girl ? 'hall' : last.place, who: last.who || 'family', face: last.face || (far ? 'quiet' : 'cheer'), turn: last.turn }))
    const side = grad ? 590 : W - 260
    if (grad) k.snapshot(grad, 668, 424, 364, 362, 4.5, hide(last.title))
    k.stampMark(stopWord(r), grad ? 652 : W - 150, grad ? 772 : 650, stopWord(r) === '합격' ? rose : pine)

    // 결말 이름과 한 줄
    let y = 582
    k.write('우리 집 결말', 48, y, { size: 27, color: dim })
    // 이름이 한 줄에 들어가는 가장 큰 글씨를 쓴다. 그래도 넘치면 두 줄로 둔다.
    const size = [56, 52, 48, 45].find((n) => (k.font(n, true), k.lines(row[0], side).length < 2)) || 52
    y = k.write(row[0], 48, y + 40, { size, bold: true, width: side, most: 2, gap: 1.24 }) + 12
    k.write(row[2], 48, y, { size: 29, face: plain, color: dim, width: grad ? 540 : side, most: 3, gap: 1.42 })

    // 간 길과 별명, 그 옆에 상장 하나
    const alias = hide(r.style?.alias || ''),
      award = r.awards?.[0]?.name || '',
      room = award ? 590 : W - 136
    y = 834
    k.chip(40, y, W - 80, 158, '#ffe9bd', 8)
    k.write(hide(r.title || ''), 68, y + 20, { size: 38, bold: true, color: pine, width: room, most: 1 })
    if (r.headline) k.write(`몇 년 뒤: ${hide(r.headline)}`, 68, y + 70, { size: 28, face: plain, color: ink, width: room, most: 1 })
    if (alias) k.write(`아이가 부르는 나: “${alias}”`, 68, y + 112, { size: 28, face: plain, color: ink, width: room, most: 1 })
    if (award) k.diploma(award, 690, y - 10, 316, 148)

    // 큰일 셋
    if (moments) {
      const w = 314,
        h = 132
      k.write(moments.title, 40, 1006, { size: 25, color: dim })
      y = 1042
      for (const [i, v] of moments.rows.entries()) {
        const left = 40 + i * (w + 29),
          img = await drawn(z, v.scene)
        k.box(left - 5, y - 5, w + 10, h + 10, '#fffdf6')
        k.box(left, y, w, h, '#8d7a95')
        if (img) k.picture(img, left, y, w, h, 0.62)
        k.chip(left + 8, y + 8, 74, 38, '#23243fe0', 4)
        k.write(v.when, left + 45, y + 15, { size: 24, bold: true, color: '#ffe3ad', align: 'center' })
        const under = k.write(v.name, left, y + h + 13, { size: 28, bold: true, width: w, most: 1 })
        if (v.line) k.write(v.line, left, under + 5, { size: 25, face: plain, color: dim, width: w, most: 1 })
      }
    }
    return c
  }

  // ── 큰일 하나 ──
  async function drawDay(row, bare) {
    const z = { ...recordFamily({ origin: { name: row.child, seed: row.seed, area: row.area, family: row.family } }), turn: row.turn },
      hide = (t) => (bare ? hideName(t, row.child) : t)
    await fonts()
    const c = canvasOf(),
      g = c.getContext('2d'),
      k = kit(g)
    ground(g, k)
    const img = await drawn(z, { place: row.place, who: row.who, face: row.face, turn: row.turn }),
      title = bare ? row.bare : row.line,
      body = bare ? row.bareText : row.text,
      width = W - 112
    // 글이 짧으면 그만큼 그림을 크게 둔다.
    k.font(58, true)
    const heads = k.lines(title, width, 2).length
    k.font(35, false, plain)
    const words = body ? Math.min(9, k.lines(body, width).length) : 0,
      top = Math.max(560, Math.min(850, H - 84 - 62 - 58 - heads * 72 - 26 - words * 55 - 36))
    if (img) k.picture(img, 0, 0, W, top, 0.5)
    k.box(0, top, W, 8, '#23243f')
    pill(g, k, `${bare ? '우리 집' : tell(z, '{아이}네')} ${stamp(z)}`, 32, 30)
    let y = k.write(hide(row.name), 56, top + 54, { size: 34, bold: true, color: rose, width, most: 1 }) + 12
    y = k.write(title, 56, y, { size: 58, bold: true, width, most: 2, gap: 1.24 }) + 24
    if (body) k.write(body, 56, y, { size: 35, face: plain, width, most: 9, gap: 1.57 })
    return c
  }

  // ── 보내는 창 ──
  // 그림을 다 그린 뒤에야 단추가 눌린다. 아이폰은 누른 바로 그때 파일이 손에 있어야 보내기 창을 연다.
  let turnNo = 0
  function sheet(title, name, draw, back) {
    const mine = ++turnNo
    let bare = true,
      file = null,
      link = ''
    const canSend = () => {
      try {
        return !!file && !!navigator.canShare?.({ files: [file] })
      } catch {
        return false
      }
    }
    const here = () => mine === turnNo && $('pop').open && !!$('inside').querySelector('.shareBox')
    const say = (text) => {
      const n = here() && $('inside').querySelector('.shareSay')
      if (n) n.textContent = text
    }
    const keep = async () => {
      if (!file) return
      if (nativeApp.on) return say(await nativeApp.keep(file))
      const a = document.createElement('a')
      a.href = link
      a.download = file.name
      document.body.append(a)
      a.click()
      a.remove()
      say('저장했어요. 사진첩에 없으면 내려받은 파일을 보세요.')
    }
    const send = async () => {
      if (!file) return
      if (!canSend()) return keep()
      try {
        await navigator.share({ files: [file], title: '학부모 1회차', text: name })
      } catch (error) {
        // 보내기 창을 그냥 닫은 것은 잘못이 아니다.
        if (error?.name !== 'AbortError') keep()
      }
    }
    const paint = async () => {
      const at = bare
      file = null
      const box = () => (here() && at === bare ? $('inside').querySelector('.sharePic') : null)
      let c = null
      try {
        c = await draw(at)
        const blob = await new Promise((done) => c.toBlob(done, 'image/png'))
        if (!box()) return
        file = new File([blob], `학부모1회차-${name.replace(/[^가-힣0-9A-Za-z]/g, '')}.png`, { type: 'image/png' })
        if (link) URL.revokeObjectURL(link)
        link = URL.createObjectURL(file)
        const img = new Image()
        img.alt = `보낼 그림: ${name}`
        img.src = link
        box().replaceChildren(img)
        for (const b of $('inside').querySelectorAll('.shareGo button')) b.disabled = false
        say(nativeApp.on ? '저장하거나 바로 보낼 수 있어요.' : '그림을 길게 눌러도 저장할 수 있어요.')
      } catch {
        // 파일로 바로 연 화면에서는 브라우저가 그림을 내주지 않는다. 보이기는 하니 화면을 찍어 둘 수 있다.
        if (!box()) return
        if (c) box().replaceChildren(c)
        say('여기서는 그림을 파일로 못 만들어요. 화면을 캡처해 주세요.')
      }
    }
    const open = () => {
      modal(
        title,
        '<div class="shareBox"><div class="sharePic"><p>그림을 그리고 있어요</p></div>' +
          '<p class="shareSay" role="status">잠깐만 기다려 주세요.</p>' +
          btn(bare ? '아이 이름 넣기' : '아이 이름 빼기', () => ((bare = !bare), open()), 'shareName') +
          '<div class="shareGo">' +
          btn('그림으로 저장', keep, '', true) +
          btn('보내기', send, 'gold primary', true) +
          '</div>' +
          (back ? btn('뒤로', back, 'text wide') : '') +
          '</div>',
      )
      paint()
    }
    open()
  }
  function card(z, back) {
    const r = z?.end || z
    if (!r?.tie) return
    sheet('보낼 그림', (endings[r.tie] || endings.repair)[0], (bare) => drawHome(r, bare), back)
  }
  function day(row, back) {
    sheet('보낼 그림', row.bare, (bare) => drawDay(row, bare), back)
  }
  return { card, day, drawHome, drawDay }
})()
