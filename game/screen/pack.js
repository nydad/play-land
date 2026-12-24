'use strict'
// 가방 싸기와 설날 윷놀이. 물건과 규칙, 글은 playdays.js 에 있고 여기서는 손가락과 그림만 맡는다.
//   packPlay.camp(item)      중1 수련회 전날 밤
//   packPlay.exam()          고3 수능 전날 밤. 다 싸면 결과 한 장이 나오고 그다음이 수능 날(mini.js)이다
//   packPlay.yut(item)       설날 윷놀이
const packPlay = (() => {
  const { bags, WIDE, TALL } = playDays
  const { t, el, sfx, intro, play, loop, pop, shake, flash, quiet } = miniKit
  const watching = () => typeof autoOn === 'function' && autoOn()
  // 결과는 확인을 눌러야 넘어가는 종이 한 장이다. 수치는 벌써 움직였으므로 moved 로 넘긴다.
  function paper(title, body, moved, scene) {
    miniRun = null
    s.queue[0] = { kind: 'receipt', from: s.queue[0]?.kind, week: s.week, title, body, fx: '', moved, scene }
    save()
    render()
  }

  // ── 물건 그림 ─────────────────────────────────────────
  // 한 칸이 20점이다. [x, y, 너비, 높이, 색, 둥글기]. 바깥 선은 뒤에 한 번 크게 깔아서 만든다. 임시로 코드로 그린 그림이다.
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
    ticket: [[3, 4, 14, 13, '#fff', 1], [3, 4, 14, 3, '#5b8bd6'], [5, 9, 4, 5, '#f3c9a5', 1], [11, 9, 4, 1, L], [11, 12, 4, 1, L]],
    idcard: [[2, 6, 16, 10, '#cfe6d6', 2], [4, 8, 4, 5, '#f3c9a5', 1], [10, 8, 6, 1, '#4b7c5e'], [10, 11, 6, 1, '#4b7c5e'], [2, 6, 16, 1, '#58a06a']],
    lunch: [[6, 9, 28, 26, '#5b8bd6', 5], [6, 14, 28, 4, '#8db4ee'], [14, 4, 12, 7, '#3f69ad', 3], [16, 6, 8, 5, '#dcebff', 2], [16, 21, 8, 8, '#ffd35c', 4], [6, 32, 28, 3, '#3f69ad', 2]],
    watch: [[7, 1, 6, 18, '#8a5a3a', 1], [4, 5, 12, 11, '#f1d27a', 6], [6, 7, 8, 7, '#fff', 4], [9, 8, 1, 3, L], [10, 10, 3, 1, L]],
    seat: [[3, 5, 34, 11, '#a98bd0', 5], [7, 7, 26, 4, '#c7b0e6', 2], [19, 8, 2, 2, L, 1]],
    choco: [[4, 4, 13, 13, '#7a4a35', 1], [4, 4, 13, 5, '#e8583e', 0], [6, 11, 4, 4, '#9a6448'], [11, 11, 4, 4, '#9a6448']],
    tissue: [[3, 8, 14, 9, '#8fd6c4', 2], [7, 3, 6, 7, '#fff', 2], [6, 8, 8, 1, '#4b9c8a']],
    note: [[4, 4, 12, 32, '#ffd35c', 1], [6, 4, 1, 32, '#d99a2b'], [9, 9, 5, 1, '#c4304a'], [9, 12, 4, 1, '#c4304a'], [9, 17, 5, 1, L], [9, 20, 5, 1, L], [9, 23, 3, 1, L]],
    workbook: [[4, 4, 32, 32, '#5b8bd6', 1], [7, 4, 3, 32, '#3f69ad'], [14, 9, 18, 9, '#fff', 1], [17, 12, 3, 3, '#e8583e'], [22, 13, 7, 1, L], [14, 24, 12, 2, '#cfe0fa'], [14, 28, 8, 2, '#cfe0fa']],
    workbook2: [[4, 4, 32, 32, '#58a06a', 1], [7, 4, 3, 32, '#3c7a4d'], [14, 9, 18, 9, '#fff', 1], [17, 12, 12, 1, L], [17, 15, 8, 1, L], [14, 24, 12, 2, '#cdeed6'], [14, 28, 8, 2, '#cdeed6']],
    phone: [[5, 2, 10, 16, '#3a3350', 2], [6, 4, 8, 11, '#7fd0e8', 0], [7, 5, 3, 3, '#fff'], [9, 16, 2, 1, '#fff']],
    watch0: [[7, 1, 6, 18, '#3a3350', 1], [3, 5, 14, 10, '#55506a', 2], [5, 7, 10, 6, '#b8e0a0', 0], [6, 8, 2, 4, L], [9, 8, 2, 4, L], [12, 8, 2, 4, L]],
    ear: [[4, 7, 12, 10, '#fff', 4], [4, 11, 12, 1, '#b9b2c8'], [6, 2, 3, 6, '#fff', 1], [11, 2, 3, 6, '#fff', 1], [9, 13, 2, 1, '#58a06a']],
  }
  // 윤곽은 안쪽 무늬까지 두르지 않도록 테두리에 닿는 앞의 몇 조각에만 깐다.
  function draw(v) {
    const [w, h] = [v.w * 20, v.h * 20],
      rect = ([x, y, a, b, c, r = 0], more = 0, color = c) => `<rect x="${x - more}" y="${y - more}" width="${a + more * 2}" height="${b + more * 2}" rx="${r + more}" fill="${color}"/>`,
      list = art[v.id]
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${list.map((r) => rect(r, 1.2, L)).join('')}${list.map((r) => rect(r)).join('')}</svg>`
  }

  // ── 가방 싸기 ─────────────────────────────────────────
  const LONG = 40
  function bagGame(kind, then) {
    const bag = bags[kind],
      packed = { ...(bag.start || {}) },
      find = (id) => bag.items.find((v) => v.id === id),
      must = bag.items.filter((v) => v.must),
      auto = watching()
    let left = LONG,
      drag = null,
      over = false,
      told = -9,
      clock = 0
    play({ place: bag.place, who: 'none' }, '', '', 'board')
    $('book').dataset.game = 'pack'
    write(
      `<div class="pk pk-on" data-bag="${kind}"><div class="pk-top"><b data-m="need"></b><span class="pk-clock"><i data-m="bar"></i></span></div>` +
        `<p class="pk-say" data-m="say" aria-live="polite"></p>` +
        `<div class="pk-room"><div class="pk-bag" data-m="bag"><div class="pk-cells" data-m="cells">${'<i></i>'.repeat(WIDE * TALL)}</div></div>` +
        `<div class="pk-tray" data-m="tray" aria-label="침대 위에 꺼내 놓은 것"></div></div>` +
        btn(t(bag.close), () => close(), 'gold wide pk-close') +
        '</div>',
    )
    const root = $('paper').querySelector('.pk'),
      cells = el('cells'),
      tray = el('tray')
    // 칸의 크기는 남는 자리에 맞춘다. 가장 작은 휴대폰에서도 손가락으로 집을 수 있는 44점은 지킨다.
    function size() {
      const phone = innerWidth <= 810,
        room = innerHeight / (+getComputedStyle($('book')).zoom || 1),
        px = phone ? Math.min((root.clientWidth - 30) / WIDE, (room - root.offsetTop - $('paper').offsetTop - $('shell').offsetTop - 300) / TALL) : Math.min(86, (room - 330) / TALL)
      root.style.setProperty('--pk', Math.floor(Math.max(44, Math.min(phone ? 64 : 86, px))) + 'px')
    }
    const mark = (v) => (v.must ? '<em class="pk-star">★</em>' : v.ban ? '<em class="pk-ban">✕</em>' : v.kid ? '<em class="pk-heart">♥</em>' : '')
    const label = (v) => `${v.name}${v.must ? ', 꼭 필요한 것' : v.ban ? ', 시험장에 못 가져가는 것' : v.kid ? t(', {아이}이/가 넣고 싶어 하는 것') : ''}`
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
      const got = must.filter((v) => packed[v.id] != null).length,
        bad = bag.items.filter((v) => v.ban && packed[v.id] != null).length
      el('need').innerHTML = `<span class="pk-star">★</span> 꼭 필요한 것 ${got}/${must.length}` + (kind === 'exam' ? ` <span class="pk-ban">✕</span> ${bad ? '뺄 것 ' + bad + '개' : '다 뺐다'}` : '')
      root.querySelector('.pk-close').classList.toggle('pk-ready', got === must.length && !bad)
    }
    const say = (text) => {
      el('say').textContent = t(text)
      told = clock
    }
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
      say(v.must ? (v.id === 'lunch' ? '“그럼 도시락은 어디에 넣어?”' : '“그건 있어야 하는 거 아니야?”') : v.ban ? '“알았어. 이건 집에 두고 갈게.”' : v.kid ? '“왜 빼? 그거 가져갈 건데.”' : '“그래, 그건 없어도 돼.”')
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
      if (!node || e.button || drag || over || auto) return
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
    // 끝까지 맡긴 집에서는 {아이}가 하나씩 넣는 것을 본다.
    const plan = auto ? playDays.autoBag(s, kind) : null,
      steps = plan ? [...Object.keys(packed).filter((id) => plan[id] == null || plan[id] !== packed[id]).map((id) => () => out(id)), ...Object.keys(plan).map((id) => () => put(id, plan[id]))] : []
    size()
    const wired = new AbortController()
    addEventListener('resize', size, { signal: wired.signal })
    paint()
    say(kind === 'camp' ? '“{나}, 이거 다 들어가?”' : '“내일 이거 메고 가야 되는데 너무 무거워.”')
    loop((ms) => {
      if (!root.isConnected) return wired.abort()
      clock += ms / 1000
      if (auto) {
        if (steps.length && clock > 0.5 + told) return steps.shift()()
        if (!steps.length && clock > told + 1.2) return close()
        return
      }
      left -= ms / 1000
      const k = Math.max(0, left / LONG)
      el('bar').style.transform = `scaleX(${k})`
      el('bar').className = k < 0.25 ? 'pk-low' : ''
      if (left <= 0) close()
    })
  }
  const brief = (kind, go, skip) => {
    const b = bags[kind]
    intro({
      fit: 'pic',
      scene: { place: 'roomDay', who: 'child', face: 'home', light: 'night' },
      name: b.tag,
      line: b.text,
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
  // 수능 전날. 가방에 넣은 것이 어떻게 됐는지는 내일 저녁 교문에서 듣는다(mini.js 의 evening).
  function exam() {
    const names = (ids) => ids.map((id) => bags.exam.items.find((v) => v.id === id).name)
    const after = (r) => {
      const bad = names(r.banned),
        lack = names(r.missed)
      const text = bad.length
        ? `가방 앞주머니에 ${bad.join(', ')}${particle(bad.at(-1), '이/가')} 그대로 있는데 못 보고 지퍼를 닫았다. 괜찮아야 할 텐데 자꾸 마음에 걸렸다.`
        : lack.length
          ? `지퍼를 닫고 누웠는데 ${lack.join(', ')} 생각이 났다. 가방에 넣었는지 안 넣었는지 기억이 안 나서 잠이 안 왔다.`
          : '{아이}이/가 가방을 메 보더니 “어, 가벼워졌다” 했다. 수험표를 넣은 앞주머니를 두 번 열어 보고 일찍 자러 들어갔다.'
      s.queue.unshift({ kind: 'receipt', week: s.week })
      paper('수능 전날 밤', t(text), r.moved, { place: 'roomDay', who: 'child', face: bad.length || lack.length ? 'uneasy' : 'home', light: 'night' })
    }
    // 아이가 싼 대로 두면 무거운 가방을 그대로 메고 간다.
    brief('exam', () => bagGame('exam', after), () => after(playDays.keepBag(s, 'exam', { ...bags.exam.start, ticket: 13, idcard: 18 })))
  }
  // ── 설날 윷놀이 ───────────────────────────────────────
  // 꾹 누르면 힘이 오르내리고 떼면 던진다. 노란 칸에서 떼면 윷과 모가 잘 나오고, 넘기면 윷가락이 멍석 밖으로 나간다.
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
  function yutGame() {
    const apart = on(s, 'separate'),
      sides = { us: '할머니와 나', them: t(apart ? '{아이}과/와 사촌' : '{짝}과/와 {아이}') }
    let board = structuredClone(playDays.yutStart(s)),
      turn = 1,
      power = 0,
      holding = false,
      asked = null,
      clock = 0,
      used = {}
    play({ place: 'grandma', who: 'none' }, '', '', 'board')
    $('book').dataset.game = 'yut'
    write(
      `<div class="yt pk-on"><div class="yt-top"><span class="yt-us"><i></i>${sides.us}<b data-m="us"></b></span><small data-m="turn"></small><span class="yt-them"><i></i>${sides.them}<b data-m="them"></b></span></div>` +
        `<div class="yt-room"><div class="yt-board" data-m="board">${boardArt()}</div>` +
        `<div class="yt-side"><div class="yt-mat" data-m="mat"><b data-m="name"></b>${[-1.5, -0.5, 0.5, 1.5].map((x) => `<span class="yt-stick${x < 0 ? ' yt-flat' : ''}" style="transform: translate(${x * 24}%, 0)"><i></i></span>`).join('')}</div>` +
        `<p class="yt-say" data-m="say" aria-live="polite"></p>` +
        `<div class="yt-act" data-m="hand"><div class="yt-power" aria-hidden="true"><u></u><i data-m="power"></i></div>` +
        `<button type="button" class="gold wide yt-throw" data-m="throw">꾹 눌렀다 떼서 던지기</button></div></div></div></div>`,
    )
    const root = $('paper').querySelector('.yt'),
      sticks = [...root.querySelectorAll('.yt-stick')],
      live = () => root.isConnected && miniRun === run
    root.style.setProperty('--sweet', playDays.YUT_SWEET[0] * 100 + '%')
    root.style.setProperty('--sweet-w', (playDays.YUT_SWEET[1] - playDays.YUT_SWEET[0]) * 100 + '%')
    const wait = (ms) => new Promise((ok) => miniKit.after(quiet() ? Math.min(ms, 260) : ms, ok))
    // 같은 말이 잇달아 나오지 않게 돌려 쓴다.
    const line = (key) => {
      const list = playDays.yutSays[key]
      used[key] = (used[key] ?? Math.floor(roll(s, 'yut/say/' + key) * list.length)) + 1
      return list[used[key] % list.length]
    }
    const say = (text) => (el('say').textContent = t(text))
    // 길이 막혀 있지 않으면 놓인 말을 그대로 그린다. 같은 칸의 둘은 업은 말이다.
    function paint(lift = null) {
      el('board').querySelectorAll('.yt-man').forEach((n) => n.remove())
      let html = ''
      for (const side of ['us', 'them'])
        for (const at of new Set(board[side])) {
          const n = board[side].filter((p) => p === at).length,
            home = at === 99 && lift?.[0] === side && lift[1] === 99,
            [x, y] = at === 99 ? dot(20) : at === 0 ? [side === 'us' ? 176 : 150, 158] : dot(at)
          // 집에 들어간 말은 집을 한 번 밟고 판에서 내려간다.
          if (at === 99 && !home) continue
          const pick = asked && side === 'us'
          html += `<${pick ? 'button type="button"' : 'span'} class="yt-man yt-${side}${pick ? ' yt-pick' : ''}" data-at="${at}" style="left:${x / 2}%;top:${y / 2}%"${pick ? ` aria-label="이 말로 가기"` : ''}>${n > 1 ? n : ''}</${pick ? 'button' : 'span'}>`
        }
      el('board').insertAdjacentHTML('beforeend', html)
      for (const side of ['us', 'them']) el(side).textContent = '남은 말 ' + board[side].filter((p) => p !== 99).length
      el('turn').textContent = turn > ROUNDS ? '끝' : `${turn}/${ROUNDS}번째`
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
      const m = playDays.moveYut(board, side, at, n)
      for (const step of m.path.slice(1)) {
        board = { ...board, [side]: board[side].map((p) => (p === at ? step : p)) }
        at = step
        paint([side, step])
        sfx('tick')
        await wait(150)
        if (!live()) return m
      }
      board = m.board
      paint()
      if (m.caught) {
        sfx(side === 'us' ? 'success' : 'miss')
        shake('board')
      } else if (m.to === 99) sfx('stamp')
      return m
    }
    const hint = (m) => (m.caught ? '상대 말을 잡아요' : m.to === 99 ? '집에 들어가요' : m.joined ? '둘을 업어요' : m.to === 5 || m.to === 10 || m.to === 23 ? '지름길에 서요' : `집까지 ${playDays.leftTo(m.to)}칸`)
    function choose(n) {
      const list = playDays.spots(board, 'us')
      if (list.length < 2) return Promise.resolve(list[0])
      if (watching()) return Promise.resolve(playDays.bestYut(board, 'us', n))
      // 앞에 있는 말을 먼저 적는다. 판 위의 말을 눌러도 된다.
      list.sort((a, b) => playDays.leftTo(a) - playDays.leftTo(b))
      return new Promise((ok) => {
        asked = (at) => {
          asked = null
          el('board').onclick = null
          ok(at)
        }
        paint()
        el('board').onclick = (e) => {
          const man = e.target.closest('.yt-pick')
          if (man) asked?.(+man.dataset.at)
        }
        el('hand').dataset.ask = '1'
        el('hand').insertAdjacentHTML('beforeend', `<div class="yt-pair">${list.map((at, i) => btn(`${i ? '뒤의 말' : '앞의 말'}<small>${hint(playDays.moveYut(board, 'us', at, n))}</small>`, () => asked?.(at), 'option')).join('')}</div>`)
      })
    }
    async function mine(cast) {
      el('throw').disabled = true
      const r = playDays.castYut(cast, Math.random())
      await toss('us', r)
      if (!live()) return
      let again = !!r.more
      if (!r.n) say(line('out'))
      else {
        say(r.more ? line('more') : `${r.name}${particle(r.name, '이/가')} 나왔다. ${['', '한', '두', '세'][r.n]} 칸을 간다.${playDays.spots(board, 'us').length > 1 ? ' 어느 말을 옮길까?' : ''}`)
        const at = await choose(r.n)
        delete el('hand').dataset.ask
        el('hand').querySelector('.yt-pair')?.remove()
        paint()
        if (!live()) return
        const m = await go('us', at, r.n)
        if (!live()) return
        if (m.caught) say(line('catch'))
        else if (m.to === 99 && !playDays.wonYut(board)) say(line('home')), sfx('good')
        else if (m.joined) say(line('join'))
        else if (!r.more) say(line(cast < 0.35 ? 'low' : 'ok'))
        again ||= m.caught
      }
      if (playDays.wonYut(board)) return end('us')
      if (again) return ready('한 번 더 던지기')
      await wait(650)
      if (live()) theirs()
    }
    async function theirs() {
      for (let again = true; again; ) {
        el('throw').textContent = sides.them + ' 차례'
        say(line('theirs'))
        await wait(420)
        if (!live()) return
        const r = playDays.castYut(0.3 + Math.random() * 0.52, Math.random())
        await toss('them', r)
        if (!live()) return
        again = !!r.more
        if (r.n) {
          const m = await go('them', playDays.bestYut(board, 'them', r.n), r.n)
          if (!live()) return
          if (m.caught) say(line('caught')), await wait(700)
          again ||= m.caught
        }
        if (playDays.wonYut(board)) return end('them')
      }
      turn++
      if (turn > ROUNDS) {
        // 다 던졌으면 집까지 남은 칸이 적은 편이 이긴다.
        el('turn').textContent = '끝'
        say('떡국이 식는다고 해서 여기까지 두기로 했다. 집까지 남은 칸을 세어 보자.')
        await wait(1500)
        return live() && end(playDays.aheadYut(board))
      }
      await wait(250)
      if (live()) ready()
    }
    function ready(text = '꾹 눌렀다 떼서 던지기') {
      paint()
      el('throw').disabled = false
      el('throw').textContent = text
      power = 0
      clock = 0
    }
    function hold() {
      if (el('throw').disabled || holding) return
      holding = true
      clock = 0
      sfx('tick')
      root.dataset.hold = '1'
    }
    function release() {
      if (!holding) return
      holding = false
      delete root.dataset.hold
      mine(power)
    }
    async function end(won) {
      paint()
      sfx(won === 'us' ? 'success' : 'fail')
      say(won === 'us' ? '할머니: “이겼다! 고무장갑 갖다줘라!”' : '{아이}: “우리가 이겼다! {나}, 설거지!”')
      await wait(1500)
      if (!live()) return
      const r = playDays.settleYut(s, won === 'us')
      paper(won === 'us' ? '설날 윷놀이에서 이겼다' : '설날 윷놀이에서 졌다', r.text, r.moved, { place: 'grandma', who: 'grandmaMe', face: 'cheer' })
    }
    miniKit.hold('throw', hold, release)
    const run = loop(
      (ms) => {
        if (!root.isConnected) return
        clock += ms / 1000
        if (watching() && !holding && !el('throw').disabled && clock > 0.9) return void mine(0.5 + Math.random() * 0.45)
        // 힘은 1초쯤에 끝까지 올랐다가 다시 내려온다.
        if (holding) power = 1 - Math.abs(((clock / 1.05) % 2) - 1)
        el('power').style.transform = `scaleX(${holding ? power : el('throw').disabled ? power : 0})`
      },
      (key, down) => (key === ' ' || key === 'Enter') && (down ? hold() : release()),
    )
    say('할머니: “노란 칸에서 떼라. 넘기면 윷가락이 멍석 밖으로 나간다.”')
    ready()
  }
  function yut() {
    const apart = on(s, 'separate')
    intro({
      fit: 'pic',
      scene: { place: 'grandma', who: 'grandmaMe', face: 'cheer' },
      name: '설날 낮',
      line: apart ? playDays.yutSays.alone : pickOne(s, 'yut/intro', playDays.yutSays.intro),
      tag: '설날 낮',
      title: '윷놀이 막판',
      rule: '꾹 눌렀다가 노란 칸에서 떼면 잘 나와요. 말 둘을 먼저 집에 넣으면 이겨요.',
      stake: '이기면 부부 사이가 좋아지고 체력이 올라요. 져도 {아이}과/와 가까워져요.',
      start: '윷 던지러 가기',
      go: yutGame,
      skip: '옆에서 구경만 하기',
      pass() {
        const r = playDays.autoYut(s)
        paper(r.won ? '설날 윷놀이에서 이겼다' : '설날 윷놀이에서 졌다', r.text, r.moved, { place: 'grandma', who: 'grandmaMe', face: 'cheer' })
      },
    })
  }
  return { camp, exam, yut }
})()
