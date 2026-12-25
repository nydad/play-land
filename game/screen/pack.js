'use strict'
// 가방 싸기와 설날 윷놀이. 물건과 규칙, 글은 playdays.js 에 있고 여기서는 손가락과 그림만 맡는다.
//   packPlay.camp(item)      중1 수련회 전날 밤
//   packPlay.yut(item)       설날 윷놀이
const packPlay = (() => {
  const { bags, WIDE, TALL } = playDays
  const { t, el, sfx, intro, play, shake, flash, quiet } = miniKit
  const watching = () => typeof autoOn === 'function' && autoOn()
  // 결과는 확인을 눌러야 넘어가는 종이 한 장이다. 수치는 벌써 움직였으므로 moved 로 넘긴다.
  function paper(title, body, moved, scene) {
    miniRun = null
    s.queue[0] = { kind: 'receipt', from: s.queue[0]?.kind, week: s.week, title, body, fx: '', moved, scene }
    save()
    render()
  }

  // ── 물건 그림 ─────────────────────────────────────────
  // 한 칸이 20점이다. [x, y, 너비, 높이, 색, 둥글기]. 바깥 선은 뒤에 한 번 크게 깔아서 만든다.
  const L = '#33233f'
  const art = {
    wear: [[6, 8, 28, 26, '#6fa8d8', 3], [3, 10, 7, 12, '#6fa8d8', 3], [30, 10, 7, 12, '#6fa8d8', 3], [15, 7, 10, 5, '#d9ecf8', 3], [9, 24, 22, 3, '#ffffff'], [9, 29, 22, 2, '#4a84b8']],
    coat: [[6, 6, 28, 30, '#d98a4a', 4], [3, 9, 7, 20, '#c4743a', 3], [30, 9, 7, 20, '#c4743a', 3], [13, 4, 14, 7, '#f2c48a', 3], [19, 10, 2, 26, L], [11, 22, 6, 6, '#b5662f', 1], [23, 22, 6, 6, '#b5662f', 1]],
    towel: [[4, 5, 32, 11, '#f3a9bd', 5], [4, 9, 32, 7, '#e88ba5', 3], [9, 5, 3, 11, '#fff'], [28, 5, 3, 11, '#fff'], [31, 8, 4, 5, '#c96a86', 2]],
    wash: [[5, 12, 10, 24, '#8fd6c4', 3], [5, 20, 10, 8, '#fff', 0], [7, 5, 3, 10, '#f07a6a', 1], [11, 6, 2, 9, '#fff', 1], [7, 3, 3, 4, '#fff', 1], [7, 22, 6, 1, '#4b9c8a'], [7, 25, 4, 1, '#4b9c8a']],
    pill: [[3, 5, 14, 11, '#fff', 2], [3, 5, 14, 4, '#58a06a', 1], [9, 9, 2, 6, '#e0604f'], [7, 11, 6, 2, '#e0604f']],
    umbrella: [[7, 6, 6, 34, '#4f63b8', 3], [8, 40, 4, 8, '#3a4a92', 1], [6, 22, 8, 3, '#ffd35c', 1], [9, 2, 2, 5, '#cfd2e8'], [9, 47, 2, 7, '#a9793f'], [9, 53, 6, 3, '#a9793f', 1], [9, 8, 1, 30, '#8c9ce0']],
    snack: [[4, 3, 32, 14, '#ffc53d', 2], [4, 3, 32, 3, '#e8583e', 0], [4, 14, 32, 3, '#e8583e', 0], [15, 6, 10, 8, '#fff', 4], [17, 8, 3, 3, '#e8a03a', 1], [21, 9, 3, 3, '#e8a03a', 1]],
    game: [[4, 5, 32, 31, '#58a06a', 2], [7, 8, 26, 25, '#f6e7c0', 1], [7, 8, 6, 6, '#e8583e'], [27, 8, 6, 6, '#5b8bd6'], [7, 27, 6, 6, '#ffc53d'], [27, 27, 6, 6, '#9a6cc4'], [15, 16, 10, 10, '#fff', 2], [17, 18, 2, 2, L], [21, 22, 2, 2, L], [19, 20, 2, 2, L]],
    torch: [[3, 6, 6, 9, '#ffe27a', 1], [8, 7, 9, 7, '#c9503f', 1], [11, 9, 3, 2, '#fff', 0]],
    doll: [[6, 2, 4, 5, '#c98d5a', 2], [11, 2, 4, 5, '#c98d5a', 2], [5, 4, 11, 8, '#dba56f', 4], [6, 11, 9, 7, '#dba56f', 3], [8, 7, 1, 2, L], [12, 7, 1, 2, L], [9, 9, 3, 2, '#fff1d6', 1], [8, 12, 5, 4, '#fff1d6', 2]],
    shoes: [[4, 6, 14, 10, '#7fc4e8', 4], [22, 6, 14, 10, '#7fc4e8', 4], [9, 5, 7, 12, '#3f86b8', 2], [27, 5, 7, 12, '#3f86b8', 2]],
    book: [[4, 5, 12, 30, '#e8583e', 1], [6, 5, 2, 30, '#b83c28'], [9, 10, 5, 8, '#fff', 0], [10, 12, 3, 1, L], [10, 15, 3, 1, L], [9, 25, 5, 2, '#ffd35c']],
  }
  // 윤곽은 안쪽 무늬까지 두르지 않도록 테두리에 닿는 앞의 몇 조각에만 깐다.
  function draw(v) {
    const [w, h] = [v.w * 20, v.h * 20],
      rect = ([x, y, a, b, c, r = 0], more = 0, color = c) => `<rect x="${x - more}" y="${y - more}" width="${a + more * 2}" height="${b + more * 2}" rx="${r + more}" fill="${color}"/>`,
      list = art[v.id]
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${list.map((r) => rect(r, 1.2, L)).join('')}${list.map((r) => rect(r)).join('')}</svg>`
  }

  // ── 가방 싸기 ─────────────────────────────────────────
  function bagGame(kind, then) {
    const bag = bags[kind],
      packed = {},
      find = (id) => bag.items.find((v) => v.id === id),
      must = bag.items.filter((v) => v.must),
      auto = watching()
    let drag = null,
      over = false
    play({ place: bag.place, who: 'none' }, '', '', 'board')
    $('book').dataset.game = 'pack'
    write(
      `<div class="pk" data-bag="${kind}"><div class="pk-top"><b data-m="need"></b><b data-m="room" style="margin-left:auto"></b></div>` +
        `<p class="pk-say" data-m="say" aria-live="polite"></p>` +
        `<div class="pk-room"><div class="pk-bag" data-m="bag"><div class="pk-cells" data-m="cells">${'<i></i>'.repeat(WIDE * TALL)}</div></div>` +
        `<div class="pk-tray" data-m="tray" aria-label="침대 위에 꺼내 놓은 것"></div></div>` +
        btn(t(bag.close), () => close(), 'gold wide pk-close' + (auto ? ' primary' : '')) +
        '</div>',
    )
    const root = $('paper').querySelector('.pk'),
      cells = el('cells'),
      tray = el('tray')
    // 칸의 크기는 남는 자리에 맞춘다. 가장 작은 휴대폰에서도 손가락으로 집을 수 있는 44점은 지킨다.
    function size() {
      if (!root.isConnected) return wired.abort()
      const phone = innerWidth <= 810,
        room = innerHeight / (+getComputedStyle($('book')).zoom || 1),
        px = phone ? Math.min((root.clientWidth - 30) / WIDE, (room - root.offsetTop - $('paper').offsetTop - $('shell').offsetTop - 300) / TALL) : Math.min(86, (room - 330) / TALL)
      root.style.setProperty('--pk', Math.floor(Math.max(44, Math.min(phone ? 64 : 86, px))) + 'px')
    }
    const mark = (v) => (v.must ? '<em class="pk-star">★</em>' : v.kid ? '<em class="pk-heart">♥</em>' : '')
    const label = (v) => `${v.name}${v.must ? ', 꼭 필요한 것' : v.kid ? t(', {아이}이/가 넣고 싶어 하는 것') : ''}`
    function piece(v, inside) {
      const at = packed[v.id]
      return (
        `<button type="button" class="pk-item" data-id="${v.id}" style="--w:${v.w};--h:${v.h};--k:${v.w * v.h === 1 ? 1.6 : 1}${inside ? `;--x:${at % WIDE};--y:${Math.floor(at / WIDE)}` : ''}"` +
        ` aria-label="${label(v)}. 누르면 ${inside ? '빼요' : '가방에 넣어요'}">${draw(v)}${mark(v)}</button>`
      )
    }
    function paint() {
      cells.querySelectorAll('.pk-item').forEach((n) => n.remove())
      cells.insertAdjacentHTML('beforeend', bag.items.filter((v) => packed[v.id] != null).map((v) => piece(v, true)).join(''))
      // 침대 위의 자리는 바뀌지 않는다. 넣은 것은 자리만 비워 둔다.
      tray.innerHTML = bag.items.map((v) => `<span class="pk-spot">${packed[v.id] == null ? piece(v, false) + `<small>${v.name}</small>` : ''}</span>`).join('')
      const got = must.filter((v) => packed[v.id] != null).length
      el('need').innerHTML = `<span class="pk-star">★</span> 꼭 필요한 것 ${got}/${must.length}`
      el('room').textContent = `남은 칸 ${WIDE * TALL - bag.items.reduce((n, v) => n + (packed[v.id] == null ? 0 : v.w * v.h), 0)}`
      root.querySelector('.pk-close').classList.toggle('pk-ready', got === must.length)
    }
    const say = (text) => (el('say').textContent = t(text))
    function put(id, at) {
      const v = find(id),
        fresh = packed[id] == null
      packed[id] = at
      paint()
      sfx('pop')
      flash(cells.querySelector(`[data-id="${id}"]`), 'pk-in', 260)
      if (fresh) say(v.say)
    }
    function out(id) {
      const v = find(id)
      delete packed[id]
      paint()
      sfx('tick')
      say(v.must ? '“그건 있어야 하는 거 아니야?”' : v.kid ? '“왜 빼? 그거 가져갈 건데.”' : '“그래, 그건 없어도 돼.”')
    }
    const full = (id) => {
      sfx('bad')
      shake('bag')
      say(`${find(id).name}${particle(find(id).name, '이/가')} 들어갈 자리가 없다. 다른 것을 빼거나 옮겨야 한다.`)
    }
    function tap(id) {
      if (packed[id] != null) return out(id)
      const at = playDays.firstRoom(kind, packed, id)
      at < 0 ? full(id) : put(id, at)
    }
    // 끄는 동안의 그림은 손가락보다 위에 뜬다. 손가락에 가려 어디에 놓이는지 안 보이면 안 된다.
    function place(e) {
      const unit = cells.getBoundingClientRect().width / WIDE,
        w = drag.v.w * unit,
        h = drag.v.h * unit,
        x = e.clientX - w * drag.gx,
        y = e.clientY - h * drag.gy - (drag.touch ? Math.min(46, unit * 0.8) : 0),
        box = cells.getBoundingClientRect(),
        cx = Math.round((x - box.left) / unit),
        cy = Math.round((y - box.top) / unit),
        near = cx > -1 && cy > -1 && cx + drag.v.w <= WIDE && cy + drag.v.h <= TALL && Math.abs(x - box.left - cx * unit) < unit * 0.6
      Object.assign(drag.ghost.style, { width: w + 'px', height: h + 'px', transform: `translate(${x}px, ${y}px)` })
      drag.at = near ? cy * WIDE + cx : -1
      drag.ok = near && playDays.roomFor(kind, packed, drag.id, drag.at)
      const want = near ? playDays.cellsOf(drag.v, drag.at) : []
      cells.querySelectorAll('i').forEach((n, i) => (n.className = want?.includes(i) ? (drag.ok ? 'pk-yes' : 'pk-no') : ''))
      drag.home = y + h / 2 > box.top - unit * 0.5 && y + h / 2 < box.bottom + unit * 0.5 && x + w / 2 > box.left && x + w / 2 < box.right
    }
    function drop(go) {
      const d = drag
      drag = null
      if (!d) return
      cells.querySelectorAll('i').forEach((n) => (n.className = ''))
      d.ghost?.remove()
      d.node.classList.remove('pk-gone')
      if (!go || over) return
      if (!d.moved) return tap(d.id)
      if (d.ok) return put(d.id, d.at)
      if (d.home) return full(d.id)
      if (packed[d.id] != null) out(d.id)
    }
    root.addEventListener('pointerdown', (e) => {
      const node = e.target.closest('.pk-item')
      if (!node || e.button || drag || over) return
      e.preventDefault()
      const box = node.getBoundingClientRect()
      root.setPointerCapture?.(e.pointerId)
      drag = { id: node.dataset.id, v: find(node.dataset.id), node, x0: e.clientX, y0: e.clientY, gx: (e.clientX - box.left) / box.width, gy: (e.clientY - box.top) / box.height, touch: e.pointerType !== 'mouse', key: e.pointerId }
    })
    root.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.key) return
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return
        drag.moved = true
        drag.ghost = document.createElement('div')
        drag.ghost.className = 'pk-ghost'
        drag.ghost.innerHTML = draw(drag.v)
        document.body.append(drag.ghost)
        drag.node.classList.add('pk-gone')
        sfx('tick')
      }
      place(e)
    })
    root.addEventListener('pointerup', (e) => drag?.key === e.pointerId && drop(true))
    root.addEventListener('pointercancel', (e) => drag?.key === e.pointerId && drop(false))
    root.addEventListener('contextmenu', (e) => e.preventDefault())
    // 화면 읽어 주는 도구와 자판은 손가락 없이 click 만 보낸다.
    root.addEventListener('click', (e) => e.detail === 0 && !over && e.target.closest('.pk-item') && tap(e.target.closest('.pk-item').dataset.id))
    function close() {
      if (over) return
      over = true
      wired.abort()
      drop(false)
      miniRun = null
      sfx('stamp')
      const r = playDays.keepBag(s, kind, packed)
      then(r)
    }
    // 끝까지 맡긴 집에서는 {아이}가 다 싸 놓은 가방을 보여 주고 지퍼만 닫는다.
    if (auto) Object.assign(packed, playDays.autoBag(s, kind))
    const wired = new AbortController()
    root.querySelector('.pk-close').dataset.auto = '1'
    size()
    addEventListener('resize', size, { signal: wired.signal })
    paint()
    say(auto ? '{아이}이/가 꼭 필요한 것부터 넣고 남는 자리에 이것저것 넣었다.' : '“{나}, 이거 다 들어가?”')
  }
  const brief = (kind, go, skip) => {
    const b = bags[kind]
    intro({
      fit: 'pic',
      scene: { place: 'roomDay', who: 'child', face: 'home', light: 'night' },
      name: b.tag,
      line: typeof b.text === 'function' ? b.text(s) : b.text,
      tag: b.tag,
      title: b.title,
      rule: b.rule,
      stake: b.stake,
      start: b.go,
      go,
      skip: b.skip,
      pass: skip,
    })
  }
  function camp() {
    const after = (r) => {
      paper(
        t('수련회에서 돌아온 {아이}'),
        `${t(r.missed.length > 2 ? '3일 뒤에 돌아온 {아이}이/가 가방에 없던 것부터 줄줄이 말했다. ' : '3일 뒤에 {아이}이/가 까맣게 타서 돌아왔다. ')}${r.lines.map((l) => l.text).join(' ')}`,
        r.moved,
        { place: bags.camp.place, who: 'child', face: r.missed.length > 1 || r.wet ? 'sleepy' : 'giggle' },
      )
    }
    brief('camp', () => bagGame('camp', after), () => after(playDays.keepBag(s, 'camp', playDays.autoBag(s, 'camp'))))
  }
  // ── 설날 윷놀이 ───────────────────────────────────────
  // 살살, 그냥, 세게 가운데 하나로 던진다. 판은 하던 일(item.yut)에 저장되고, 무엇이 나올지는 차례마다 정해져 있어서 다시 켜도 같다.
  const ROUNDS = 6
  const spotAt = (n) => {
    if (n === 20 || n === 0) return [5, 5]
    if (n < 5) return [5, 5 - n]
    if (n <= 10) return [10 - n, 0]
    if (n <= 15) return [0, n - 10]
    if (n < 20) return [n - 15, 5]
    return { 21: [4.17, 0.83], 22: [3.33, 1.67], 23: [2.5, 2.5], 24: [1.67, 3.33], 25: [0.83, 4.17], 26: [0.83, 0.83], 27: [1.67, 1.67], 28: [3.33, 3.33], 29: [4.17, 4.17] }[n]
  }
  const dot = (n) => spotAt(n).map((v) => 16 + v * 33.6)
  function boardArt() {
    const line = (a, b) => `<line x1="${dot(a)[0]}" y1="${dot(a)[1]}" x2="${dot(b)[0]}" y2="${dot(b)[1]}"/>`,
      big = [5, 10, 15, 20, 23]
    return (
      `<svg viewBox="0 0 200 200" aria-hidden="true"><rect x="1" y="1" width="198" height="198" rx="6" fill="#f6e7c0" stroke="${L}" stroke-width="2"/>` +
      `<g stroke="#b08a5a" stroke-width="2">${line(20, 5) + line(5, 10) + line(10, 15) + line(15, 20) + line(5, 15) + line(10, 20)}</g>` +
      Array.from({ length: 29 }, (_, i) => i + 1)
        .map((n) => `<circle cx="${dot(n)[0]}" cy="${dot(n)[1]}" r="${big.includes(n) ? 11 : 6.5}" fill="${n === 20 ? '#ffd35c' : '#fffaf0'}" stroke="${L}" stroke-width="1.6"/>`)
        .join('') +
      `<text x="${dot(20)[0]}" y="${dot(20)[1] + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${L}">집</text></svg>`
    )
  }
  function yutGame(item) {
    const apart = on(s, 'separate'),
      sides = { us: '할머니와 나', them: t(apart ? '{아이}과/와 사촌' : '{짝}과/와 {아이}') },
      steps = ['', '한', '두', '세', '네', '다섯'],
      // step: throw 던지는 법 고르기, pick 옮길 말 고르기, theirs 상대 차례(누르지 않아도 던진다), count 남은 칸 세기, end 끝
      z = (item.yut ||= { board: structuredClone(playDays.yutStart(s)), turn: 1, n: 0, step: 'throw', say: '', cry: '' })
    // 예전에는 상대 차례 뒤에 읽고 넘어가는 장이 따로 있었다.
    if (z.step === 'read') z.step = 'throw'
    let busy = false
    play({ place: 'grandma', who: 'none' }, '', '', 'board')
    $('book').dataset.game = 'yut'
    write(
      `<div class="yt"><div class="yt-top"><span class="yt-us"><i></i>${sides.us}<b data-m="us"></b></span><small data-m="turn"></small><span class="yt-them"><i></i>${sides.them}<b data-m="them"></b></span></div>` +
        `<div class="yt-room"><div class="yt-board" data-m="board" style="${innerWidth <= 810 && innerHeight > 620 ? 'width:min(100%, calc(100svh - 478px))' : ''}">${boardArt()}</div>` +
        `<div class="yt-side"><div class="yt-mat" data-m="mat"><b data-m="name"></b>${[-1.5, -0.5, 0.5, 1.5].map((x) => `<span class="yt-stick${x < 0 ? ' yt-flat' : ''}" style="transform: translate(${x * 24}%, 0)"><i></i></span>`).join('')}</div>` +
        `<p class="yt-say" data-m="say" aria-live="polite" style="min-height:90px"></p>` +
        `<div class="yt-act" data-m="hand" style="min-height:92px;align-items:stretch"></div></div></div></div>`,
    )
    const root = $('paper').querySelector('.yt'),
      sticks = [...root.querySelectorAll('.yt-stick')],
      run = miniRun,
      live = () => root.isConnected && miniRun === run,
      wait = (ms) => new Promise((ok) => miniKit.after(quiet() ? Math.min(ms, 260) : ms, ok))
    // 같은 말이 잇달아 나오지 않게 돌려 쓴다.
    const line = (key) => {
      const list = playDays.yutSays[key]
      return t(list[(Math.floor(roll(s, 'yut/say/' + key) * list.length) + z.n) % list.length])
    }
    // 같은 칸의 둘은 업은 말이다.
    function paint(lift = null, asked = false) {
      el('board').querySelectorAll('.yt-man').forEach((n) => n.remove())
      let html = ''
      for (const side of ['us', 'them'])
        for (const at of new Set(z.board[side])) {
          const n = z.board[side].filter((p) => p === at).length,
            home = at === 99 && lift?.[0] === side && lift[1] === 99,
            [x, y] = at === 99 ? dot(20) : at === 0 ? [side === 'us' ? 176 : 150, 158] : dot(at)
          // 집에 들어간 말은 집을 한 번 밟고 판에서 내려간다.
          if (at === 99 && !home) continue
          const pick = asked && side === 'us'
          html += `<${pick ? 'button type="button"' : 'span'} class="yt-man yt-${side}${pick ? ' yt-pick' : ''}" data-at="${at}" style="left:${x / 2}%;top:${y / 2}%"${pick ? ` aria-label="이 말로 가기"` : ''}>${n > 1 ? n : ''}</${pick ? 'button' : 'span'}>`
        }
      el('board').insertAdjacentHTML('beforeend', html)
      for (const side of ['us', 'them']) el(side).textContent = '남은 말 ' + z.board[side].filter((p) => p !== 99).length
      el('turn').textContent = z.turn > ROUNDS || z.step === 'end' ? '끝' : `${z.turn} / ${ROUNDS}번째`
      if (lift) flash(el('board').querySelector(`.yt-${lift[0]}[data-at="${lift[1]}"]`), 'yt-hop', 200)
    }
    // 윷가락 넷이 떠올랐다가 돌면서 떨어진다.
    async function toss(side, r) {
      el('name').textContent = ''
      el('mat').dataset.side = side
      const up = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, r.up)
      sfx('whoosh')
      sticks.forEach((n, i) => {
        const tilt = (Math.random() - 0.5) * 50,
          x = (i - 1.5) * 23 + (Math.random() - 0.5) * 8,
          away = !r.n && i === 3
        const rest = `translate(${away ? 175 : x}%, ${(Math.random() - 0.5) * 14}%) rotate(${away ? 70 : tilt}deg)`
        n.style.setProperty('--x', x)
        n.classList.toggle('yt-flat', up.includes(i))
        n.style.transform = rest
        if (!quiet()) n.animate([{ transform: `translate(${x * 0.3}%, 60%) rotate(0deg) scale(.9)` }, { transform: `translate(${x * 0.6}%, -70%) rotate(${(i % 2 ? 1 : -1) * 260}deg) scale(1.15)`, offset: 0.5 }, { transform: rest }], { duration: 620 + i * 40, easing: 'cubic-bezier(.3,.6,.5,1)' })
      })
      await wait(690)
      if (!live()) return
      sfx('knock')
      if (r.more) shake('mat')
      el('name').textContent = r.name + (r.n ? '!' : '')
      flash('name', 'yt-big', 400)
      if (r.more) sfx('good')
      await wait(430)
    }
    // 말을 한 칸씩 옮긴다.
    async function go(side, at, n) {
      const m = playDays.moveYut(z.board, side, at, n)
      for (const step of m.path.slice(1)) {
        z.board = { ...z.board, [side]: z.board[side].map((p) => (p === at ? step : p)) }
        at = step
        paint([side, step])
        sfx('tick')
        await wait(150)
        if (!live()) return m
      }
      z.board = m.board
      paint()
      if (m.caught) {
        sfx(side === 'us' ? 'success' : 'miss')
        shake('board')
      } else if (m.to === 99) sfx('stamp')
      return m
    }
    // 그 말을 옮기면 어떻게 되는지 적는다. 바로 뒤에 상대 말이 있으면 무엇에 잡히는지도 알려 준다.
    function hint(m) {
      if (m.caught) return '상대 말을 잡아요. 한 번 더 던져요'
      if (m.to === 99) return '집에 들어가요'
      if (m.joined) return '둘을 업어요. 잡히면 둘 다 처음부터예요'
      const by = [1, 2, 3].find((n) => playDays.spots(z.board, 'them').some((p) => playDays.walk(p, n).at(-1) === m.to))
      return `집까지 ${playDays.leftTo(m.to)}칸 남아요.` + (by ? ` 상대가 ${['', '도를', '개를', '걸을'][by]} 던지면 잡혀요` : '')
    }
    const step = (name, say) => {
      z.step = name
      z.say = say
    }
    // 하던 일의 지금 모습을 그린다. 다시 켜도 여기서부터다.
    function draw() {
      busy = false
      item.yut = z
      save()
      const hand = el('hand'),
        one = (word, fn) => (hand.innerHTML = btn(word, () => act(fn), 'gold wide primary yt-throw')),
        ways = z.step === 'throw',
        pick = z.step === 'pick'
      el('board').onclick = null
      hand.style.gridTemplateColumns = ways ? 'repeat(3, minmax(0, 1fr))' : pick ? '1fr 1fr' : '1fr'
      paint(null, pick)
      el('say').innerHTML = (z.say ? `<span>${z.say}</span>` : '') + (ways ? `<b>할머니: ${playDays.granny(s, z.board, z.cry)}</b>` : '')
      if (ways) {
        const tip = playDays.grannyWay(s, z.board)
        hand.innerHTML = playDays.yutWays.map((w, i) => btn(`${w.name}<small style="display:block;margin-top:4px;font-size:14px;line-height:1.4">${w.note}</small>`, () => act(() => mine(i)), 'option' + (watching() && i === tip ? ' primary' : ''))).join('')
        hand.children[tip].dataset.auto = '1'
        for (const n of hand.children) Object.assign(n.style, { margin: 0, padding: '7px 4px', textAlign: 'center', minHeight: '56px' })
      } else if (pick) {
        const r = playDays.throws[z.r],
          list = playDays.spots(z.board, 'us').sort((a, b) => playDays.leftTo(a) - playDays.leftTo(b)),
          best = playDays.bestYut(z.board, 'us', r.n)
        hand.innerHTML = list.map((at, i) => btn(`${i ? '뒤의 말' : '앞의 말'}<small style="display:block;margin-top:4px;font-size:14px;line-height:1.4">${hint(playDays.moveYut(z.board, 'us', at, r.n))}</small>`, () => act(() => carry(at)), 'option' + (watching() && at === best ? ' primary' : ''))).join('')
        hand.children[Math.max(0, list.indexOf(best))].dataset.auto = '1'
        for (const n of hand.children) Object.assign(n.style, { margin: 0, padding: '7px 8px', textAlign: 'center', minHeight: '56px' })
        // 판 위의 말을 눌러도 된다. 바로 옆 칸이면 두 단추가 겹치니 손가락에서 가까운 말로 친다.
        el('board').onclick = (e) => {
          if (!e.target.closest('.yt-pick')) return
          const far = (n) => {
              const b = n.getBoundingClientRect()
              return Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY)
            },
            man = e.detail ? [...el('board').querySelectorAll('.yt-pick')].reduce((a, b) => (far(b) < far(a) ? b : a)) : e.target.closest('.yt-pick')
          act(() => carry(+man.dataset.at))
        }
      } else if (z.step === 'theirs') act(theirs)
      else if (z.step === 'count') one('남은 칸을 센다', count)
      else one('확인', end)
      if (hand.children.length === 1) hand.firstElementChild.dataset.auto = '1'
    }
    // 움직이는 동안에는 단추를 받지 않고, 다 움직이면 다음 모습을 그린다.
    async function act(fn) {
      if (busy || !live()) return
      busy = true
      // 말이 움직이다가 꺼져도 던지기 전 모습에서 다시 시작하고, 다시 던져도 같은 것이 나온다.
      item.yut = structuredClone(z)
      el('board').onclick = null
      el('hand').querySelectorAll('button').forEach((n) => (n.disabled = true))
      await fn()
      if (live()) draw()
    }
    async function mine(way) {
      const r = playDays.throwAt(s, 'us', way, z.n++)
      el('say').innerHTML = ''
      await toss('us', r)
      if (!live()) return
      z.cry = ''
      if (!r.n) return pass(line('out'))
      z.r = r.n
      const list = playDays.spots(z.board, 'us')
      // 고를 말이 둘이면 몇 칸을 가는지 적어 두고 기다린다. 하나뿐이면 바로 옮긴다.
      if (list.length > 1) return step('pick', `${r.name}${particle(r.name, '이/가')} 나왔다. ${steps[r.n]} 칸을 간다. 어느 말을 옮길까?`)
      await carry(list[0])
    }
    async function carry(at) {
      const r = playDays.throws[z.r]
      paint()
      const m = await go('us', at, r.n)
      if (!live()) return
      if (playDays.wonYut(z.board)) return over('us')
      if (m.to === 99) sfx('good')
      if (r.more || m.caught) {
        z.cry = m.caught ? 'catch' : 'more'
        return step('throw', '')
      }
      pass(m.to === 99 ? line('home') : m.joined ? line('join') : '')
    }
    // 상대 차례는 누르지 않아도 이어진다. 그동안 나온 글은 지우지 않고 밑에 붙여서 내가 다시 던질 때까지 남긴다.
    const pass = (say) => {
      z.again = false
      step('theirs', say)
    }
    const add = (say) => {
      z.say = [z.say, say].filter(Boolean).join(' ')
      el('say').innerHTML = `<span>${z.say}</span>`
    }
    async function theirs() {
      const key = z.n++,
        r = playDays.throwAt(s, 'them', playDays.theirWay(s, key), key)
      if (!z.again) add(z.say ? '이제 상대가 던졌다.' : line('theirs'))
      await wait(450)
      if (!live()) return
      await toss('them', r)
      if (!live()) return
      let say = line('theirOut'),
        again = !!r.more
      if (r.n) {
        const { at, spared } = playDays.theirMove(s, z.board, r.n, z.spared),
          m = await go('them', at, r.n)
        if (!live()) return
        z.spared ||= spared
        again ||= m.caught
        say = m.caught ? line('caught') : spared ? line('spared') : `${r.name}${particle(r.name, '이/가')} 나와서 ${m.to === 99 ? '말 하나가 집에 들어갔다' : steps[r.n] + ' 칸 갔다'}.`
      }
      add((z.again ? '한 번 더 던졌다. ' : '') + say)
      if (playDays.wonYut(z.board)) return over('them', z.say + ' ' + t('{아이}: “우리가 이겼다! {나}, 설거지!”'))
      if (r.n && again) {
        z.again = true
        return step('theirs', z.say)
      }
      z.turn++
      if (z.turn > ROUNDS) return step('count', z.say + ' 떡국이 식는다고 해서 여기까지 두기로 했다. 집까지 남은 칸을 세어서 적은 편이 이긴다.')
      step('throw', z.say)
    }
    async function count() {
      const [us, them] = ['us', 'them'].map((side) => playDays.leftOf(z.board, side))
      over(playDays.aheadYut(z.board), `우리는 ${us}칸, 상대는 ${them}칸 남았다. ${us === them ? '똑같다. 할머니가 어른 편이 이긴 거라고 하셨다.' : us < them ? '우리가 이겼다!' : '상대가 이겼다.'}`)
    }
    function over(won, say) {
      z.won = won
      sfx(won === 'us' ? 'success' : 'fail')
      step('end', say || '할머니: “이겼다! 고무장갑 갖다줘라!”')
    }
    async function end() {
      // 결과 글을 읽다가 껐다 켜도 수치는 한 번만 움직인다.
      const r = (z.paid ||= playDays.settleYut(s, z.won === 'us'))
      item.yut = z
      save()
      paper(r.won ? '설날 윷놀이에서 이겼다' : '설날 윷놀이에서 졌다', r.text, r.moved, { place: 'grandma', who: 'grandmaMe', face: 'cheer' })
    }
    draw()
  }
  function yut(item) {
    if (item.yut) return yutGame(item)
    const apart = on(s, 'separate')
    intro({
      fit: 'pic',
      scene: { place: 'grandma', who: 'grandmaMe', face: 'cheer' },
      name: '설날 낮',
      line: apart ? playDays.yutSays.alone : pickOne(s, 'yut/intro', playDays.yutSays.intro),
      tag: '설날 낮',
      title: '윷놀이 막판',
      rule: '세게 던지면 윷과 모가 잘 나오지만 멍석 밖으로 나가면 한 번 쉬어요. 말 둘을 먼저 집에 넣으면 이겨요.',
      stake: '이겨도 져도 {아이}과/와 가까워져요.',
      start: '윷을 던지러 간다',
      go: () => yutGame(item),
      skip: '옆에서 구경만 한다',
      pass() {
        const r = playDays.autoYut(s)
        paper(r.won ? '설날 윷놀이에서 이겼다' : '설날 윷놀이에서 졌다', r.text, r.moved, { place: 'grandma', who: 'grandmaMe', face: 'cheer' })
      },
    })
  }
  return { camp, yut }
})()
