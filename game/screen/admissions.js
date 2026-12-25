'use strict'
// 고3 뒤쪽 화면. 합격과 자격은 school.js 가 정하고, 여기서는 무엇을 언제 어떻게 보여 줄지만 정한다.
const admitKit = (() => {
  const T = (text, extra) => tell(s, text, extra)
  const hear = (name) => typeof Sound !== 'undefined' && Sound.sfx(name),
    shudder = (kind) => typeof thump === 'function' && thump(kind)
  // 원서를 쓰는 때는 늘 고등학교라 가을과 겨울도 고등학교 곡으로 튼다
  const music = (name) => typeof Sound !== 'undefined' && Sound.bgm({ autumn: 'autumn2', winter: 'winter2' }[name] || name)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  // '12.22~24' → '12월 22일부터 24일까지'
  const day = (text) => {
    const [m, d] = text.split('~')[0].split('.')
    return +m + '월 ' + +d + '일'
  }
  const span = (text) => day(text) + (text.includes('~') ? '부터 ' + text.split('~')[1] + '일까지' : '')
  const count = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
  const foot = (html) => '<div class="ad-foot" id="ad-foot">' + html + '</div>'
  // 휴대폰에서는 제목 옆 빈자리에 작은 제목을 놓아 한 줄을 아낀다(admissions.css).
  // more 는 휴대폰의 한 장(arrange)에 붙이는 이름표다. solo 는 나누지 않는 화면, mute 는 아이 말을 다시 안 적는 화면이다.
  // base 는 이 화면의 그림이다. 장마다 말하는 사람이 바뀌는 화면(sceneMark)에서만 적는다. help 는 제목 옆에서 여는 풀이다.
  const head = (tag, title, more = '', { base = null, help = '' } = {}) => {
    scenes = { base }
    if (phone()) arrangeSoon()
    return '<div class="ad-head ' + more + '">' + header(tag, title) + (help ? btn('무슨 뜻?', () => modal('무슨 뜻이에요?', '<div class="ad-means">' + help + '</div>'), 'text small ad-q') : '') + '</div>'
  }
  const small = (text) => '<p class="ad-small">' + text + '</p>'
  // 고르기 전에는 크기만, 고른 뒤에는 정말 움직인 만큼 보여 준다.
  const chips = (fx, before = false) => {
    const list = effectChips(s, fx),
      raw = readEffects(fx)
    if (!list.length) return ''
    // 고른 뒤의 값은 이미 움직인 만큼이라 effectChips 가 다시 깎은 수를 쓰지 않는다.
    const one = (c, i) => {
      const arrow = (c.up ? '▲' : '▼').repeat(c.level)
      const size = before ? c.text || arrow : (c.up ? '+' : '−') + Math.abs(raw[i][1]) + (c.text ? '만' : '')
      return '<span class="' + (c.good ? 'up' : 'down') + '">' + c.label + ' ' + size + '</span>'
    }
    return '<span class="ad-chips' + (before ? ' pre' : '') + '">' + list.map(one).join('') + '</span>'
  }
  const movedText = (moved) =>
    moved
      .map(([k, n]) => [k, Math.round(n)])
      .filter(([, n]) => n)
      .map(([k, n]) => k + (n > 0 ? '+' : '') + n)
      .join(' ')
  // 다른 파일의 함수가 안에서 준 효과도 보여 주려고 앞뒤 값을 견준다.
  const watched = ['신뢰', '다른신뢰', '열정', '스트레스', '피로', '부부', '체력', '예민', '배우자', '정보', '현금']
  const taking = (run) => {
    const before = watched.map((k) => s[k])
    const out = run()
    return [out, movedText(watched.map((k, i) => [k, s[k] - before[i]]))]
  }
  const face = (who, mood, size = 38) =>
    typeof avatar === 'function' &&
    ['child', 'partner', 'me', 'teacher', 'choi', 'moms', 'grandma'].includes(who)
      ? avatar(s, who, mood, size)
      : ''
  const speaker = {
    ...{ child: '{이름}', partner: '{짝}', me: '나', teacher: '선생님' },
    ...{ choi: '최 실장', moms: '{이웃} 엄마', grandma: '할머니' },
  }
  // 종이 쪽에 놓는 말풍선. 내 말만 오른쪽에 선다.
  const bubble = (who, line, mood = 'home') =>
    '<div class="ad-say' +
    (who === 'me' ? ' mine' : '') +
    '">' +
    face(who, mood) +
    '<div><b>' +
    T(speaker[who] || who) +
    '</b><p>' +
    T(line) +
    '</p></div></div>'
  // 고를 것은 넓은 화면에서는 종이 맨 아래, 휴대폰에서는 종이 다음에 놓는다. 넓은 화면에서 장면 글 밑에 쌓으면
  // 그림이 눌리고 종이 아래는 빈 벽으로 남는다. 종이를 다 쓴 다음에 붙이려고 한 박자 늦춘다.
  const beside = matchMedia('(min-width: 811px)')
  const phone = () => !beside.matches
  let lastTurnBox = null
  const turn = (html, ask = '') => {
    const inner = (ask ? '<div class="ad-ask">' + T(ask) + '</div>' : '') + html
    if (!beside.matches) {
      $('under').innerHTML = '<div class="ad-turn">' + inner + '</div>'
      return ''
    }
    const box = (lastTurnBox = document.createElement('div')),
      item = s.queue[0],
      step = item?.step
    box.className = 'ad-turn'
    box.innerHTML = inner
    queueMicrotask(() => {
      if (box !== lastTurnBox || s?.queue[0] !== item || item?.step !== step) return
      // 펼쳐 보는 표는 고를 말보다 뒤에 둔다.
      const more = $('paper').lastElementChild
      more?.matches('details') ? more.before(box) : $('paper').append(box)
    })
    return ''
  }
  // 부모가 한마디 고르는 자리. 고르면 대답과 달라진 수치가 같은 자리에 뜬다.
  const words = (item, key, options, next, ask = '뭐라고 할까?') => {
    const got = item.said?.key === key ? item.said : null
    if (got) {
      requestAnimationFrame(() => lookAt('.ad-turn'))
      return turn(
        '<div class="ad-after">' +
          (got.say[0] === '“' ? bubble('me', got.say) : '<p class="ad-did">' + T(got.say) + '</p>') +
          '<p class="ad-then">' +
          T(got.then) +
          '</p>' +
          chips(got.fx) +
          '</div>' +
          foot(next()),
      )
    }
    // 휴대폰에서는 고를 말이 결과 아래로 밀린다. 결과를 볼 틈을 준 뒤, 아직 안 움직였으면 끌어 올린다.
    // 눌러서 넘기는 사람에게는 저절로 끌어 올리지 않고 내려가는 단추(game.js 의 #down)를 띄운다.
    const top = scrollY
    setTimeout(() => {
      if (tapOn()) return
      const asked = s?.queue[0] === item && !item.said && document.querySelector('.ad-turn > .stack')
      if (!asked || $('pop').open || scrollY !== top || innerWidth > 810) return
      if ($('under').getBoundingClientRect().bottom > innerHeight) lookAt('#under')
    }, 1900)
    return turn(
      stack(
        options
          .map(({ say, fx, then, cost, run }) =>
            btn(
              T(say) + (cost ? '<small>' + cost + '</small>' : '') + chips(fx, true),
              () => {
                if (item.said?.key === key) return
                const moved = applyEffects(s, fx)
                run?.()
                item.said = { key, say, then, fx: movedText(moved) }
                item.still = true
                hear('pick')
                render()
              },
              'option',
            ),
          )
          .join(''),
      ),
      ask,
    )
  }
  // 이야기 화면처럼 숫자 글쇠로도 고른다.
  document.addEventListener('keydown', (e) => {
    if (!/^[1-9]$/.test(e.key) || e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('pop').open) return
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
    document.querySelectorAll('.ad-turn .stack > button, .ad-offers > button')[+e.key - 1]?.click()
  })
  // 고른 말에 아이가 상했는지 풀렸는지가 얼굴에도 보여야 한다. 글과 숫자가 바뀌었는데 그림만 웃고 있으면 거꾸로 읽힌다.
  const mood = (item, scene) => {
    if (!item.said) return scene
    const got = Object.fromEntries(readEffects(item.said.fx || '')),
      by = (got.신뢰 || 0) + ((got.열정 || 0) - (got.스트레스 || 0)) * 0.7
    if (by <= -1.4) return { ...scene, face: 'sulky', tone: scene.tone === 'call' ? 'call' : 'listen' }
    if (by >= 1.4 && /quiet|uneasy|sulky/.test(scene.face)) return { ...scene, face: 'home' }
    return scene
  }
  // 한 화면 안에서 조금만 바뀔 때는 읽던 자리를 지킨다.
  const stay = (item) => {
    const keep = !!item.still
    item.still = false
    return { still: keep }
  }
  const go = (item, step, more = {}) => {
    Object.assign(item, { step, said: null, still: false }, more)
    render()
  }
  // 효과는 결과 화면이 준다. 여기서 먼저 주면 두 번 들어간다.
  const finish = (title, body, fx = '', scene = {}, next = null, keep = false) => {
    Object.assign(note(s, T(title), T(body), scene.place || 'living', keep), {
      who: scene.who,
      face: scene.face,
    })
    complete(T(title), T(body), fx, scene, next, false)
  }
  // 규칙 함수가 이미 준 효과를 결과 화면에 보여 주기만 할 때
  const already = (title, body, fx = '', scene = {}, next = null) => {
    if (next) s.queue.splice(1, 0, { kind: next, week: s.week })
    const receipt = { kind: 'receipt', week: s.week, title: T(title), body: T(body), fx: '', scene }
    s.queue[0] = { ...receipt, moved: readEffects(fx) }
    render()
  }
  // 새로 나온 글과 버튼이 화면 밑에 숨지 않게 한다.
  const lookAt = (selector) => {
    const box = document.querySelector(selector)
    box?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  }
  // 결과가 나오기 전의 뜸. 다른 화면으로 넘어갔으면 아무 일도 하지 않는다.
  const suspense = (item, lines, pace, then) => {
    const box = $('ad-wait')
    let n = 0
    const tick = () => {
      if (!box?.isConnected || s.queue[0] !== item) return
      if ($('pop').open) return void setTimeout(tick, 400)
      if (n === lines.length) return then()
      box.textContent = lines[n]
      box.nextElementSibling?.style.setProperty('--fill', (100 * ++n) / lines.length + '%')
      hear('tick')
      setTimeout(tick, still() ? 160 : pace)
    }
    tick()
  }
  // ── 휴대폰의 한 장 ──
  // 휴대폰에서는 그림, 글, 고를 말이 한 화면에 다 안 들어간다. 다 들어가면 그대로 두고, 넘치면 읽는 장과 고르는 장으로 나눈다.
  // 덩어리마다 data-on 으로 어느 장에 놓을지 적는다. 안 적으면 단추가 든 것은 고르는 장, 나머지는 읽는 장이다.
  // read 읽는 장, pick 고르는 장, gist 나눴을 때만 고르는 장 위에 놓는 요점, spare 자리가 남을 때만 놓는 말, after 대답을 들은 뒤.
  // data-cut 이 있으면 거기서 늘 장을 새로 시작하고, data-open 은 그 장으로 넘어가는 단추에 적을 말이다.
  const pickish = '.ad-turn, .ad-foot, .ad-deck, .ad-tail, .ad-paths, .ad-leaves, .ad-cram, button'
  let scenes = {}
  const sceneMark = (name, scene) => {
    scenes[name] = scene
    return ' data-scene="' + name + '"'
  }
  // 글꼴이 늦게 오거나 맨 윗줄이 커져서 화면을 넘치면 다시 나눈다. sized 는 마지막으로 놓았을 때의 높이다.
  let sizer = null,
    sized = 0
  let soon = false
  const arrangeSoon = () => {
    if (soon) return
    soon = true
    queueMicrotask(() => {
      soon = false
      arrange()
    })
  }
  const arrange = (moved = false) => {
    const book = $('book'),
      [paper, caption, under] = ['paper', 'caption', 'under'].map($),
      item = s?.queue?.[0],
      title = [...paper.children].find((n) => n.matches('.ad-head'))
    if (!phone() || view !== 'game' || !item || !title) return
    document.querySelectorAll('.ad-next, .ad-back').forEach((n) => n.remove())
    const full = innerHeight - autoRoom(),
      turnBox = under.querySelector('.ad-turn'),
      heard = turnBox?.querySelector('.ad-after'),
      blocks = [...paper.children].filter((n) => n !== title),
      on = (n) =>
        n.dataset.on ||
        (n.matches(pickish) || (n.matches('.stack, .ad-offers, .ad-rates') && n.querySelector('button')) ? 'pick' : 'read'),
      by = (...names) => blocks.filter((n) => names.includes(on(n))),
      every = [caption, title, ...blocks, turnBox].filter(Boolean),
      nextBox = document.createElement('div')
    nextBox.className = 'ad-next'
    nextBox.innerHTML = btn('다음', () => turnPage(1), 'gold primary wide')
    under.append(nextBox)
    book.classList.add('ad-one')
    book.classList.remove('ad-tight')
    const plain = (list) => !list.some((n) => n === title || blocks.includes(n))
    book.style.setProperty('--ad-h', full + 'px')
    const frame = document.querySelector('#left .frame'),
      bare = title.matches('.bare')
    const lay = (list, next, art) => {
      for (const n of every) n.classList.toggle('ad-off', !list.includes(n))
      paper.classList.toggle('ad-off', plain(list))
      // 말만 있는 장에서는 말칸이 남는 자리를 채운다.
      caption.classList.toggle('ad-only', plain(list))
      under.classList.toggle('ad-off', !next && !list.includes(turnBox))
      nextBox.classList.toggle('ad-off', !next)
      book.style.setProperty('--ad-art', art + 'px')
      frame.classList.toggle('ad-off', bare || !art)
      // 그림이 없으면 맨 위에 오는 것의 윗자리를 비우지 않는다.
      paper.classList.toggle('ad-first', (bare || !art) && !list.includes(caption))
      caption.classList.toggle('ad-first', bare || !art)
      return book.offsetHeight <= full + 1
    }
    const art = full > 610 ? 150 : 108,
      // 종이에 놓이는 것이 있으면 제목도 같이 간다.
      titled = (list) => (list.some((n) => blocks.includes(n)) && !list.includes(title) ? [title, ...list] : list),
      first = title.matches('.mute') ? [] : [caption],
      reads = by('read'),
      picks = [...by('pick'), ...(turnBox ? [turnBox] : [])],
      key = [item.kind, item.step, item.phase, item.result, item.open, title.textContent].join('|'),
      // 결과가 막 나온 화면. 아이 말이 먼저 나오면 도장을 보기 전에 다 안다. 결과부터 한 장 보고 아이 말은 그다음에 읽는다.
      news = reads.find((n) => n.matches('.ad-opened') || n.querySelector('.ad-result')),
      // 고를 것 없이 넘어가는 단추 하나뿐이면 그림을 조금 줄여서라도 읽는 장에 같이 놓는다.
      lone =
        !picks.some((n) => n.matches('.ad-deck') || n.querySelector('.option')) &&
        picks.reduce((sum, n) => sum + (n.matches('button') ? 1 : n.querySelectorAll('button').length), 0) < 3,
      // 장을 넘긴 뒤에는 처음 나눈 대로 둔다. 고를 때마다 배치가 바뀌면 헷갈린다. j 는 읽는 장 끝에 고를 말까지 들어갔다는 표시다.
      kept = item.pg?.k === key && item.pg.n > 0,
      low = title.matches('.low') ? 96 : art
    let pages
    if (heard) pages = [titled([...by('after'), turnBox])]
    // 되풀이해 고르는 화면. 방금 고른 일에 돌아온 말까지 요점에 들어 있어서 한 장이면 된다.
    else if (title.matches('.solo.mute')) pages = [[...by('gist'), ...picks]]
    else if (title.matches('.solo') || (!kept && !news && !reads.some((n) => n.dataset.cut) && lay(titled([...first, ...reads, ...picks]), false, art)))
      pages = [titled([...first, ...reads, ...picks])]
    else {
      pages = []
      const upTo = news ? reads.indexOf(news) + 1 : 0,
        flow = [...reads.slice(0, upTo), ...first, ...reads.slice(upTo)]
      let now = []
      for (const n of flow) {
        const more = titled([...now, n])
        if (!now.length || (!n.dataset.cut && !(news && n === caption) && lay(more, true, low))) now = more
        else {
          pages.push(now)
          now = titled([n])
        }
      }
      const end = titled([...now, ...picks])
      if (kept ? item.pg.j : !picks.some((n) => n.dataset.cut) && lay(end, false, lone ? 108 : art)) pages.push(end)
      // 요점이 있으면 제목을 다시 안 적는다. 그만큼 그림이 커진다.
      else pages.push(now, by('gist').length && turnBox ? [...by('gist'), ...picks] : [title, ...by('gist'), ...picks])
      pages = pages.filter((v) => v.length)
    }
    // 자리가 남는 장에는 한마디를 더 놓는다.
    for (const n of by('spare')) {
      const k = pages.findIndex((v, i) => v.includes(n.previousElementSibling) && lay([...v, n], i < pages.length - 1, Math.min(low, art) + 10))
      if (k >= 0) pages[k].push(n)
    }
    if (!heard && !kept) item.pg = { k: key, n: 0, j: !by('gist').some((v) => pages.at(-1).includes(v)) && pages.length > 1 && pages.at(-1).some((v) => reads.includes(v)) }
    // 다른 화면에 잠깐 다녀오면 읽던 장이 아니라 고르던 장으로 돌아온다.
    if (!heard && item.resume) item.pg.n = item.seen?.[key] ?? 0
    item.resume = false
    const n = heard ? 0 : Math.min(item.pg.n, pages.length - 1),
      page = pages[n],
      left = pages[n + 1]
    if (left) nextBox.firstElementChild.innerHTML = left.map((v) => v.dataset.open).find(Boolean) || '다음'
    // 그래도 안 들어가면 그림을 줄이고, 표처럼 긴 것은 마지막에 그림을 접는다.
    let size = [art, 120, 96, 84, 0].find((size) => lay(page, !!left, size))
    // 작은 휴대폰에서 보기 넷이 밀리면 맨 윗줄을 접고 보기 사이를 좁힌다.
    if (size == null) {
      book.classList.add('ad-tight')
      size = [84, 0].find((size) => lay(page, !!left, size))
    }
    if (n) {
      const back = document.createElement('div')
      back.className = 'ad-back'
      back.innerHTML = btn('◀<span> 다시 보기</span>', () => turnPage(-1), 'text small')
      const top = bare || !size
      back.classList.toggle('mini', top)
      top ? (page.includes(title) ? title : turnBox?.querySelector('.ad-ask') || turnBox || under).prepend(back) : frame.append(back)
    }
    wireDecks()
    sized = book.offsetHeight
    if (!sizer && typeof ResizeObserver !== 'undefined') {
      sizer = new ResizeObserver(() => {
        const book = $('book')
        if (!s || !phone() || !book.classList.contains('ad-one') || book.offsetHeight === sized || book.offsetHeight <= innerHeight - autoRoom() + 1) return
        arrange()
      })
      sizer.observe(book)
    }
    if (scenes.base) setScene(s, scenes[page.map((v) => v.dataset.scene).find(Boolean)] || scenes.base)
    if (!moved || still()) return
    for (const v of page) v.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'ease-out' })
  }
  const turnPage = (by) => {
    const item = s.queue[0]
    item.pg.n = Math.max(0, item.pg.n + by)
    ;(item.seen ??= {})[item.pg.k] = item.pg.n
    save()
    hear('page')
    scrollTo(0, 0)
    arrange(true)
  }
  // 읽는 장은 이야기처럼 글이나 그림을 눌러도 넘어간다.
  document.addEventListener('click', (e) => {
    if (!phone() || typeof $ === 'undefined' || !$('book').classList.contains('ad-one') || $('pop').open) return
    if (!e.target.closest?.('#shell') || e.target.closest('button, summary, a, .ad-deck')) return
    const go = document.querySelector('.ad-next:not(.ad-off) button')
    if (!go) return
    // 두 번 눌린 손이 새로 놓인 보기까지 누르지 않게 한다(game.js 의 bounced).
    lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY, b: go }
    go.click()
  })
  let seenSize = 0
  addEventListener('resize', () => {
    // game.js 가 다 실리기 전에 화면 크기가 바뀔 수도 있다.
    if (typeof s === 'undefined' || !s || !phone() || !$('book').classList.contains('ad-one')) return
    // 주소창이 접히고 펴질 때는 높이만 따라간다. 읽던 장이 바뀌면 안 된다.
    if (Math.abs(innerHeight - seenSize) < 90 && seenSize) return $('book').style.setProperty('--ad-h', innerHeight - autoRoom() + 'px')
    seenSize = innerHeight
    arrange()
  })
  // 휴대폰을 눕히면 넓은 화면의 배치가 된다. 이 파일의 화면이 떠 있으면 다시 그린다.
  beside.addEventListener?.('change', () => {
    if (typeof s !== 'undefined' && s && view === 'game' && !$('pop').open && $('paper').querySelector('.ad-head') && !$('ad-tabs')) render()
  })

  // 옆으로 넘기는 큰 카드. 한 번에 한 곳만 크게 보고, 아래 단추로 고르거나 다음 곳을 본다.
  // cards 는 [{ html, cls, run, go, off }] 이다. go 는 그 카드에서만 다르게 적을 단추 말, off 는 고를 수 없는 까닭이다.
  const decks = {}
  const deckAt = (key) => limit(decks[key].item.deck?.[key] ?? 0, 0, decks[key].cards.length - 1)
  const railOf = (key) => document.querySelector('[data-deck="' + key + '"] .ad-rail')
  const slide = (key, i) => {
    const rail = railOf(key),
      to = rail.children[i].offsetLeft - rail.children[0].offsetLeft
    still() ? (rail.scrollLeft = to) : rail.scrollTo({ left: to, behavior: 'smooth' })
  }
  const act = (key) => {
    const c = decks[key].cards[deckAt(key)]
    c.off || c.run()
  }
  const deck = (item, key, cards, { go = '여기로 한다', other = '다른 곳 보기' } = {}) => {
    decks[key] = { item, cards, go }
    const many = cards.length > 1
    return (
      '<div class="ad-deck" data-deck="' +
      key +
      '"><div class="ad-rail stack' +
      (many ? '' : ' one') +
      '">' +
      cards.map((c, i) => btn(c.html, () => (i === deckAt(key) ? act(key) : slide(key, i)), 'ad-card ad-big ' + (c.cls || ''))).join('') +
      '</div>' +
      (many ? '<p class="ad-nth" aria-hidden="true"></p>' : '') +
      '<div class="ad-choose">' +
      (many ? btn(other, () => slide(key, (deckAt(key) + 1) % cards.length), 'pale ad-other') : '') +
      btn(go, () => act(key), 'primary ad-yes') +
      '</div></div>'
    )
  }
  const wireDecks = () => {
    for (const box of document.querySelectorAll('.ad-deck')) {
      const key = box.dataset.deck,
        d = decks[key],
        rail = box.querySelector('.ad-rail')
      if (!d || !rail.offsetWidth) continue
      const size = d.cards.length,
        gap = size > 1 ? rail.children[1].offsetLeft - rail.children[0].offsetLeft : 1
      const paint = () => {
        const i = deckAt(key),
          c = d.cards[i],
          yes = box.querySelector('.ad-yes'),
          nth = box.querySelector('.ad-nth')
        yes.disabled = !!c.off
        yes.innerHTML = c.off || c.go || d.go
        if (nth) nth.innerHTML = size < 9 ? d.cards.map((_, k) => '<i' + (k === i ? ' class="on"' : '') + '></i>').join('') : size + '곳 가운데 ' + (i + 1) + '번째'
      }
      rail.scrollLeft = deckAt(key) * gap
      rail.onscroll = () => {
        const i = limit(Math.round(rail.scrollLeft / gap), 0, size - 1)
        if (i === deckAt(key)) return
        ;(d.item.deck ??= {})[key] = i
        hear('tick')
        paint()
      }
      paint()
    }
  }
  // 긴 풀이는 눌러야 나온다.
  // 읽을거리를 여는 단추에는 small 을 같이 붙인다. 자동 플레이는 text small 단추를 누르지 않는다.
  const meansButton = (body, name = '무슨 뜻이에요?', title = name) => btn(name, () => modal(title, '<div class="ad-means">' + body + '</div>'), 'text small')
  const links = (list, on = 'read') => '<div class="ad-tiny ad-links" data-on="' + on + '">' + list.filter(Boolean).join('') + '</div>'
  const gist = (html) => (phone() ? '<div class="ad-gist" data-on="gist">' + html + '</div>' : '')

  const won = (n) => Math.round(n).toLocaleString('ko-KR') + '만 원'
  // ‘세 명’은 띄고 ‘14명’은 붙인다.
  const people = (n) => (count[n] ? count[n] + ' 명' : n + '명')
  // 한 집에서 같은 말을 두 번 하지 않는다. 벌써 쓴 말의 번호는 가족에게 적어 두고, 다 쓰면 처음부터 다시 쓴다(more 가
  // 거짓이면 그만 말한다). 화면을 다시 그려도 말이 안 바뀌게, 한 번 고른 번호는 그 일(item)의 자리(slot)에 남긴다.
  const fresh = (item, slot, key, list, more = true) => {
    const kept = (item.kept ??= {})
    if (kept[slot] === undefined) {
      const used = ((s.saidLines ??= {})[key] ??= [])
      let n = list.findIndex((_, i) => !used.includes(i))
      if (n < 0 && more) {
        used.length = 0
        n = 0
      }
      if (n >= 0) used.push(n)
      kept[slot] = n
    }
    return kept[slot] < 0 ? null : (list[kept[slot]] ?? list[0])
  }
  // 첫 등록금은 대학 통장, 살림 통장, 학자금 대출 차례로 낸다(fund.js 의 settleTuition). 마이너스인 살림 통장에는 쓸 돈이 없다.
  const purse = () => {
    const fund = Math.max(0, Math.round(s.대학통장 || 0)),
      cash = Math.round(s.현금)
    return { fund, cash, have: fund + Math.max(0, cash) }
  }
  const purseParts = ({ fund, cash }) =>
    '<span>대학 통장 <b>' +
    won(fund) +
    '</b></span><span>살림 통장 <b' +
    (cash < 0 ? ' class="minus">−' : '>') +
    won(Math.abs(cash)) +
    '</b></span>'
  // 붙은 곳을 고르는 화면 위에 한 번만 놓는다. 통장이 둘인데 하나만 보이면 셈이 안 맞아 보인다.
  const purseBox = (note = '') => {
    const p = purse()
    return (
      '<div class="ad-purse"><p><i>지금 모은 돈</i><strong>' +
      won(p.have) +
      '</strong></p><p>' +
      purseParts(p) +
      '</p>' +
      (note ? '<small>' + note + '</small>' : '') +
      '</div>'
    )
  }
  // 이 학교에 가면 모은 돈이 얼마나 남거나 모자라는지. 먼 학교는 기숙사에 붙느냐에 따라 갈린다.
  const leftLine = (c) => {
    const { have } = purse(),
      a = offerCosts(s, c),
      tag = (ok, text) => '<span class="ad-left ' + (ok ? 'ok' : 'no') + '">' + text + '</span>'
    if (!a.either)
      return have >= a.total
        ? tag(true, '내고 나면 ' + won(have - a.total) + ' 남아요')
        : tag(false, won(a.total - have) + ' 모자라요')
    const room = a.either.room + roomDeposit
    return have >= room
      ? tag(true, '방을 얻어도 낼 수 있어요')
      : have >= a.either.dorm
        ? tag(false, '기숙사에 들어가야 낼 수 있어요')
        : tag(false, '기숙사에 들어가도 ' + won(a.either.dorm - have) + ' 모자라요')
  }
  const roomDeposit = 1000
  // 영재학교와 과학고를 나와 바로 의대나 약대로 가면 학교에서 받은 교육비를 돌려준다(highs.js 의 highOwes).
  const owesLine = (c) => {
    const n = highOwes(s, c)
    return n ? (/약학/.test(c.major) ? '약대' : '의대') + '에 가면 ' + s.school + '에서 받은 교육비 ' + won(n) + '을 돌려줘야 해요.' : ''
  }
  // 2월 가족회의. 모은 돈에서 드는 돈을 빼면 얼마가 남는지 왼쪽에서 오른쪽으로 읽는다.
  const moneyFlow = (c) => {
    const p = purse(),
      a = offerCosts(s, c),
      { have, fund, cash } = p,
      gap = have - a.need,
      cell = (cls, name, n, more) =>
        '<div class="' + cls + '"><i>' + name + '</i><b>' + won(n) + '</b>' + more + '</div>'
    const how =
      gap < 0
        ? (!have
            ? '모은 돈이 없어서 다 빌려야 해요.'
            : cash <= 0
              ? '살림 통장에는 쓸 돈이 없어서 대학 통장을 다 털어야 해요.'
              : fund
                ? '대학 통장과 살림 통장을 다 털어야 해요.'
                : '살림 통장을 다 털어야 해요.') +
          ' 모자라는 ' +
          won(-gap) +
          '은 학자금 대출로 빌려요.'
        : !fund
          ? '살림 통장에서 낼 수 있어요.'
          : fund >= a.need
            ? '대학 통장에 모은 돈으로 다 낼 수 있어요.'
            : cash < a.need
              ? '살림 통장과 대학 통장을 합치면 낼 수 있어요.'
              : '대학 통장을 먼저 쓰고, 나머지 ' + won(a.need - fund) + '은 살림 통장에서 내요.'
    return (
      '<div class="ad-flow" data-open="첫 학기에 드는 돈을 본다">' +
      cell('have', '지금 모은 돈', have, '<p>' + purseParts(p) + '</p>') +
      cell(
        'need',
        '첫 학기에 드는 돈',
        a.need,
        '<p>' +
          (a.deposit
            ? '<span>등록금과 방값 <b>' + won(a.total - a.owes) + '</b></span><span>방 보증금 <b>' + won(a.deposit) + '</b></span>'
            : '<span>' +
              (a.local ? '집에서 다녀요' : '기숙사에 붙었어요') +
              '</span><span>' +
              (a.local ? '등록금과 차비' : '등록금과 기숙사비') +
              (a.owes ? ' <b>' + won(a.total - a.owes) + '</b>' : '') +
              '</span>') +
          (a.owes ? '<span>돌려줄 교육비 <b>' + won(a.owes) + '</b></span>' : '') +
          '</p>',
      ) +
      (gap < 0
        ? cell('left no', '모자라는 돈', -gap, '')
        : cell('left ok', '내고 나서 남는 돈', gap, '')) +
      '</div><p class="ad-how">' +
      how +
      (a.deposit ? ' 방 보증금은 방에서 나올 때 돌려받아요.' : '') +
      (owesLine(c) ? ' ' + owesLine(c) + (a.owes ? '' : ' 이 돈은 따로 내요.') : '') +
      (s.debt > 0 ? ' 다달이 갚는 대출 ' + won(s.debt) + '은 따로 남아 있어요.' : '') +
      '</p>'
    )
  }
  const clock = (t) => ((Math.floor(t / 60) + 11) % 12) + 1 + ':' + String(t % 60).padStart(2, '0')
  // 시계가 빨리 돈다. 여섯 시가 가까울수록 한 칸이 작아진다.
  const runClock = (item, from, to, then) => {
    const box = $('ad-clock')
    let t = from
    const tick = () => {
      if (!box?.isConnected || s.queue[0] !== item) return
      if ($('pop').open) return void setTimeout(tick, 400)
      if (t >= to) return void setTimeout(() => box.isConnected && s.queue[0] === item && then(), 450)
      t += Math.max(1, Math.min(11, Math.ceil((to - t) / 6)))
      box.textContent = clock(Math.min(t, to))
      hear('tick')
      setTimeout(tick, still() ? 50 : 120)
    }
    tick()
  }
  // 숫자가 눈앞에서 올라간다.
  const countUp = (item, then) => {
    const list = [...document.querySelectorAll('[data-to]')]
    let n = 0
    const tick = () => {
      if (!list[0]?.isConnected || s.queue[0] !== item) return
      if ($('pop').open) return void setTimeout(tick, 400)
      if (++n > 14) return void setTimeout(() => list[0].isConnected && then(), 500)
      for (const e of list) {
        const { from, to } = e.dataset
        e.textContent = (+from + (to - from) * (n / 14) ** 2).toFixed(1)
      }
      hear('tick')
      setTimeout(tick, still() ? 20 : 110)
    }
    tick()
  }
  const screenBox = (title, inner, cls = '') =>
    '<div class="ad-win ' +
    cls +
    '"><div class="ad-bar"><i></i><i></i><i></i><span>' +
    title +
    '</span></div><div class="ad-page" id="ad-page">' +
    inner +
    '</div></div>'

  // 조회 창. 누르기 전에는 학교 이름과 번호뿐이고, 뜸을 들인 뒤에 결과가 나온다.
  // 가장 가고 싶은 대학 앞에서 한 판에 한 번. 수능 날 영어 듣기 때처럼 음악이 꺼지고 어두워지고 초침 소리만 3초 난다.
  const breath = (item, c, reveal) => {
    s.flags.hushed = s.turn
    save()
    typeof Sound !== 'undefined' && Sound.still?.(500)
    const dark = document.createElement('div')
    dark.className = 'ad-hush'
    dark.innerHTML = '<b>' + c.school + '</b><i aria-hidden="true"></i>'
    $('ad-page').append(dark)
    let n = 0
    const tick = () => {
      if (!dark.isConnected || s.queue[0] !== item) return
      if ($('pop').open) return void setTimeout(tick, 400)
      if (n === 3) return reveal()
      dark.lastChild.style.transform = 'rotate(' + ++n * 6 + 'deg)'
      hear('tick')
      if (n === 1) shudder('beat')
      setTimeout(tick, 1000)
    }
    setTimeout(tick, 400)
  }
  const askWindow = (item, c, code, reveal, quick = false, dear = false) => {
    const line = (name, value) => '<div><span>' + name + '</span><b>' + value + '</b></div>'
    const press = () => {
      const start = 380 + Math.floor(roll(s, '접속' + c.id) * 1400)
      const lines = [1, 0.72, 0.41, 0.18, 0.05, 0.004].map(
        (x) => '접속자가 많아요. 앞에 ' + Math.max(1, Math.round(start * x)).toLocaleString('ko-KR') + '명',
      )
      $('ad-page').innerHTML =
        '<h2>' +
        c.title +
        '</h2><div class="ad-load"><p id="ad-wait" aria-live="off"></p><div class="ad-gauge"></div></div>' +
        btn('바로 보기', reveal, 'text')
      suspense(item, dear ? [...lines, '확인하고 있어요'] : [...lines, '확인하고 있어요', '곧 나와요'], quick ? 190 : 290, dear ? () => breath(item, c, reveal) : reveal)
    }
    return screenBox(
      c.school + ' 합격자 조회',
      '<h2>' +
        c.title +
        '</h2><div class="ad-form">' +
        line('이름', s.name) +
        line('수험 번호', code) +
        line('생년월일', '● ● ● ● ● ●') +
        '</div>' +
        btn('조회하기', press, 'ad-press'),
    )
  }
  const answerWindow = (c, state, number = 1, stamp = '') => {
    const bits = Array.from(
      { length: 16 },
      (_, i) =>
        '<i style="--x:' + ((i * 37) % 100) + '%;--d:' + ((i * 13) % 9) / 10 + 's;--h:' + (i % 4) + '"></i>',
    ).join('')
    const say = {
      win: '축하해요. {이름} 학생, 봄에 만나요.',
      wait:
        number > 1
          ? '앞에 있는 ' +
            people(number - 1) +
            '이 먼저예요. 붙은 사람이 다른 학교로 가면 앞에서부터 차례로 합격이에요.'
          : '앞에 아무도 없어요. 붙은 사람 중에 한 명만 다른 학교로 가면 합격이에요.',
      fail: '합격자 명단에 이름이 없어요. 지원해 줘서 고마워요.',
    }[state]
    return screenBox(
      c.school + ' 합격자 조회',
      (state === 'win' ? '<div class="ad-bits" aria-hidden="true">' + bits + '</div>' : '') +
        '<h2>' +
        c.title +
        '</h2><div class="ad-result ' +
        state +
        '"><b>' +
        (stamp || { win: '합격', wait: '예비 ' + number + '번', fail: '불합격' }[state]) +
        '</b><p>' +
        T(say) +
        '</p></div>',
      state,
    )
  }

  // 대학 카드에 쓰는 말
  const rankTag = (c) => (typeof collegeTag === 'function' ? collegeTag(c) : '')
  const kinds = {
    교과: '내신 등급으로 뽑아요',
    종합: '학교생활 기록을 보고 뽑아요',
    논술: '논술 시험으로 뽑아요',
    실기: '실기 시험으로 뽑아요',
  }
  const kindLine = (c, regular) => {
    if (!regular) return hasInterview(c) ? '학교생활 기록과 면접으로 뽑아요' : kinds[c.kind]
    return {
      수능: '수능 성적으로만 뽑아요',
      서류: '수능 90%, 학교생활 기록 10%로 뽑아요',
      충실도: '수능 80%, 학교생활 기록 20%로 뽑아요',
      실기: '수능 60%, 실기 40%로 뽑아요',
      단계형: '수능으로 먼저 추리고 면접을 봐요',
    }[regularType(c)]
  }
  const floorRule = {
    의약: ['국어, 수학, 영어, 탐구 가운데 잘 본 셋의 등급을 더해 4 이하', 4],
    교과: ['국어, 수학, 영어, 탐구 가운데 잘 본 둘의 등급을 더해 5 이하', 5],
    둘칠: ['국어, 수학, 영어, 탐구 가운데 잘 본 둘의 등급을 더해 7 이하', 7],
    약술: ['국어, 수학, 탐구 등급을 더해 5 이하', 5],
    국수: ['국어, 수학, 탐구 등급을 더해 6 이하', 6],
    평균의: ['수학 등급에 국어, 영어, 탐구 가운데 잘 본 둘의 등급을 더해 4 이하, 탐구는 두 과목 평균', 4],
    평균치: ['수학 등급에 국어, 영어, 탐구 가운데 잘 본 둘의 등급을 더해 5 이하, 탐구는 두 과목 평균', 5],
    수학약: ['수학 등급에 국어, 영어, 탐구 가운데 잘 본 둘의 등급을 더해 4 이하', 4],
  }
  // 카드에는 짧게 쓴다. 지난 모의고사로 셈한 값을 붙여 얼마나 모자란지 보이게 한다.
  const floorShort = (c) => {
    const t = lastMock(),
      r = floorOf(c, t),
      when = ((t.turn + 2) % 12) + 1 + '월 모의고사는 '
    const need = '수능 ' + (['교과', '둘칠'].includes(c.min) ? '두' : '세') + ' 과목 등급을 더해 ' + r.max + ' 이하. ' + when
    return (
      need +
      (r.total <= r.max && r.side ? r.side.split(' ')[0].slice(0, -1) + '가 모자랐어요.' : last(r.total))
    )
  }
  const last = (n) => n + (/[136780]$/.test(String(n)) ? '이었어요.' : '였어요.')
  // 판정은 gate 가 하고, 여기서는 어느 등급을 더했는지만 풀어 보여 준다.
  const floorOf = (c, exam) => {
    const [rule, max] = floorRule[c.min] || ['', 0]
    if (!rule) return null
    const [kor, math, eng, soc, sci, his] = exam.scores.map((v) => v.grade)
    const best = Math.min(soc, sci)
    const inquiry = ['탐구', ['평균의', '평균치'].includes(c.min) ? (soc + sci) / 2 : best]
    const low = (list, n) => list.sort((a, b) => a[1] - b[1]).slice(0, n)
    const parts = ['약술', '국수'].includes(c.min)
      ? [['국어', kor], ['수학', math], inquiry]
      : ['의약', '교과', '둘칠'].includes(c.min)
        ? low([['국어', kor], ['수학', math], ['영어', eng], inquiry], c.min === '의약' ? 3 : 2)
        : [['수학', math], ...low([['국어', kor], ['영어', eng], inquiry], 2)]
    const total = sum(parts.map(([, g]) => g))
    const strict = ['약술', '국수'].includes(c.min)
    const side = strict
      ? eng > 3
        ? '영어가 3등급 안에 들어야 하는데 ' + eng + '등급이었다.'
        : his > 4
          ? '한국사가 4등급 안에 들어야 하는데 ' + his + '등급이었다.'
          : ''
      : ['의약', '교과', '둘칠'].includes(c.min) && his > 5
        ? '한국사가 5등급 안에 들어야 하는데 ' + his + '등급이었다.'
        : ''
    return { rule, max, parts, total, side, ok: gate(c, exam) }
  }
  // 한 등급만 높았으면 넘었을 과목. 부모가 밤에 혼자 해 보는 계산이다.
  const nearMiss = (c, exam) => {
    const k = exam.scores.findIndex((v, i) => {
      if (v.grade < 2) return false
      const scores = exam.scores.map((r, n) => (n === i ? { ...r, grade: r.grade - 1 } : r))
      return gate(c, { ...exam, scores })
    })
    return k < 0 ? null : exam.scores[k]
  }
  // 자리는 school.js 의 fitLevel 이 정하고, 여기서는 이름과 색만 붙인다.
  const fits = fitNames.map((name, i) => [name, ['far', 'bold', 'even', 'safe'][i]])
  const fitOf = (c, delta, regular) => fits[fitLevel(c, delta, regular)]
  const lastMock = () => s.mock.at(-1)
  // 입시 정보가 많으면 작년 합격선 숫자까지, 보통이면 말로만, 모자라면 소문만 안다. 이달에 상담을 받았으면 다 보인다.
  const known = () => (s.flags.consulted === s.turn || s.정보 >= 45 ? 2 : s.정보 >= 25 ? 1 : 0)
  // 담임 선생님이 짚어 준 곳은 소문이 아니라서 늘 맞다.
  const told = (c) => !!s.queue[0]?.sure?.includes(c.id)
  const rumor = (c, real) => {
    const r = roll(s, '소문 점수' + c.id)
    return fits[limit(fits.indexOf(real) + (r < 0.3 ? 1 : r > 0.7 ? -1 : 0), 0, 3)]
  }
  // fit 은 화면에 보이는 자리, real 은 진짜 자리다.
  const plan = (c, regular) => {
    const score = regular ? regularScore(s, c) : earlyScore(s, c)
    const mark = regular ? c.cut : c.bar
    const delta = round(score - mark)
    const floor = regular || c.min === '없음' ? null : lastMock() ? gate(c, lastMock()) : null
    const real = fitOf(c, delta, regular),
      know = Math.max(known(), told(c) ? 1 : 0),
      gap = know ? real : rumor(c, real)
    // 점수가 넉넉해도 수능 최저가 빠듯하면 안정이 아니다. 딱 맞으면 적정, 한 등급 모자라면 소신, 더 모자라면 무리로 친다(school.js 의 floorCap).
    const room = regular ? null : floorRoom(c, lastMock()),
      last = fits[Math.min(fits.indexOf(gap), floorCap(room))],
      // 지원자가 몰리는 해에 ‘안정’이라고 적어 두고 다섯 명쯤 붙는다고 하면 안 된다. 이름표도 올해 셈으로 붙이고, 작년 선으로는 무엇이었는지 was 에 남긴다.
      now = regular || !last ? null : fitThisYear(s, c, know ? delta : deltaIn(c, fits.indexOf(gap)), room),
      fit = now ? fits[now.level] : last,
      was = fit === last ? '' : last[0]
    // 작년에 지원자가 적었던 곳은 올해 몰리기 쉽다. 카드에 적어 두어야 나중에 억울하지 않다.
    return { c, regular, score, mark, delta, floor, room, quiet: !regular && quietAt(s, c), real, know, gap, fit, now, was, near: offerCosts(s, c).local }
  }
  const floorShy = (c) => {
    const f = floorOf(c, lastMock())
    return f.total - f.max
  }
  // 숫자를 모르는 집에 말로만 알려 주는 자리
  const fitSay = {
    안정: '작년 합격선 안에 들어요',
    적정: '작년 합격선과 비슷해요',
    소신: '작년 합격선에 조금 모자라요',
    무리: '작년 합격선에 많이 모자라요',
  }
  // 그 자리에 내면 정말 얼마나 붙나(school.js 의 fitOdds)
  const fitChance = {
    안정: '열 명이 내면 여덟 명쯤 붙어요',
    적정: '열 명이 내면 네 명쯤 붙어요',
    소신: '열 명이 내면 한두 명쯤 붙어요',
    무리: '성적이나 실기가 많이 모자라거나 수능 최저를 못 맞춰요',
  }
  // 지원자가 몰리거나 줄 거라는 소식이 난 해에는 이름표만큼 안 붙는다. 그해에는 올해 셈으로 적어야 걱정 한 줄과 어긋나지 않는다.
  function chanceLine(p) {
    if (!p.now) return fitChance[p.fit[0]]
    const news = tideNews(s),
      n = Math.min(9, Math.round(10 * p.now.odds))
    return (news > 0 ? '올해는 지원자가 많아서 ' : news < 0 ? '올해는 지원자가 줄어서 ' : '올해는 몰릴 수 있어서 ') + (n ? '열 명이 내면 ' + count[n] + ' 명쯤 붙어요' : '거의 못 붙어요')
  }
  // 등급은 작년 합격선 안에 드는데 이름표가 낮은 학생부 전형. 왜 그런지부터 말해야 바로 위의 등급과 어긋나 보이지 않는다.
  const gradeButRisky = ({ c, regular, know, fit, now }) =>
    know > 1 && !(now?.odds >= 0.45) && !regular && !handsOn(c) && s.school !== highNames.gift && /소신|적정|무리/.test(fit[0]) && Math.round(gradeSent(s) * 10) <= Math.round(c.grade * 10)
      ? '학생부 전형은 등급이 합격선을 넘어도 많이 떨어져요. '
      : ''
  // 올해는 다들 덜 쓴다고 해 놓고 몰린다고 하면 앞뒤가 안 맞아 보인다. 여기만 다르다고 적는다.
  const quietLine = () => (tideNews(s) < 0 ? '다른 대학은 지원자가 줄었어도 여기는 몰릴 수 있어요. 작년에 지원자가 적었던 곳이에요.' : '작년에 지원자가 적었던 곳이라 올해는 몰릴 수 있어요.')
  // 이름표가 작년 선으로 본 것과 다르면 왜 다른지 한마디
  const wasCount = { 안정: '여덟', 적정: '네', 소신: '한두', 무리: '한' }
  const wasLine = (p) =>
    p.was ? '작년이라면 열 명에 ' + wasCount[p.was] + ' 명쯤 붙었을 곳인데 올해는 지원자가 ' + (tideNews(s) < 0 && fits.indexOf(p.fit) > fits.findIndex((v) => v[0] === p.was) ? '줄었어요' : '많아요') : ''
  // 작년 합격선과 우리 성적을 나란히 적는다. 수시는 내신 등급, 정시는 백분위다(school.js 의 lineWords, ourWords).
  // 실기와 논술은 내신으로 뽑지 않으니 합격선이라고 하지 않고, 작년에 붙은 아이들의 내신만 알려 준다.
  const sideBySide = ({ c, regular, score }) => {
    const line = lineWords(c, regular),
      ours = ourWords(s, c, regular, regular ? score : null)
    // 영재학교 성적표에는 등급이 없다.
    if (!regular && s.school === highNames.gift)
      return (handsOn(c) ? '작년 합격자 ' : '작년 합격선 ') + line + ', 우리는 등급이 없어요'
    return (
      (!regular && handsOn(c) ? '작년 합격자 ' : '작년 합격선 ') +
      line +
      ', 우리' +
      (regular && c.regular === '실기' ? '는 실기까지 더해 ' : line === ours ? '도 ' : ' ') +
      ours.replace('백분위 ', '')
    )
  }
  const gapLine = (p) =>
    p.know < 2
      ? fitSay[p.gap[0]]
      : [sideBySide(p), fitWhy(p)].filter(Boolean).join('. ')
  // 적힌 숫자만으로는 모르는 까닭 한마디. 종합은 활동 기록, 실기와 논술은 시험이 가른다.
  // 합격선보다 조금 모자란데도 안정으로 나오는 곳은 앞사람이 많이 빠져서 예비 번호로 붙는 곳이다.
  const fitWhy = ({ c, regular, score, real, know }) => {
    const short = regular
      ? Math.round(scoreAsPct(c, score)) < Math.round(c.pct)
      : c.kind === '교과' && Math.round(gradeNow(s) * 10) > Math.round(c.grade * 10)
    // 추가 모집에는 예비 번호가 없다.
    if (know > 1 && short && real[0] === '안정' && s.queue[0]?.kind !== 'additional') return '예비 번호로도 많이 붙어요'
    // 내신은 넉넉한데 소신이나 무리로 나오는 실기와 논술
    if (know > 1 && !regular && handsOn(c) && /소신|무리/.test(real[0]))
      return c.kind === '논술' ? '논술 준비가 아직 모자라요' : handsWhy(c, score)
    const beside = regular ? '' : besideGrade(s, c, score)
    // 등급은 작년 합격선 안에 드는데 안정이 아닌 종합. 붙은 아이들은 등급이 더 좋거나 활동 기록이 더 좋았다.
    if (!/보통/.test(beside) || real[0] === '안정' || Math.round(gradeSent(s) * 10) > Math.round(c.grade * 10)) return beside
    return real[0] === '적정' ? '활동 기록이 보통이라 장담은 못 해요' : '활동 기록이 더 좋아야 붙어요'
  }
  // 실기 전형도 셋에 하나쯤은 내신을 본다(school.js 의 earlyScore). 모자란 것이 실기인지 내신인지 둘 다인지 가려서 말한다.
  const handsWhy = (c, score) => {
    const behind = gradeSent(s) - c.grade
    if (behind < 0.25) return '실기가 아직 모자라요'
    return (recordOf(c.grade) - recordOf(gradeSent(s))) * 0.54 >= c.bar - score ? '내신이 모자라요' : '내신도 실기도 아직 모자라요'
  }
  // 왜 못 쓰는지 한 줄로. 규칙은 canApply 와 validRegular 가 정한다.
  const blockLine = (c, regular, entries) => {
    if (c.special && eligibility(s, c))
      return c.special === '지역인재'
        ? '그 지역에서 중학교와 고등학교를 다녀야 쓸 수 있어요. 우리 집은 해당이 없어요.'
        : '시골에서 중학교와 고등학교를 다 다녀야 쓸 수 있어요. 우리 집은 해당이 없어요.'
    if (regular)
      return !validRegular(s, [c.id])
        ? '지금은 원서를 낼 수 없는 곳이에요.'
        : validRegular(s, [...entries, c.id])
          ? ''
          : '가군, 나군, 다군에 한 장씩만 낼 수 있어요.'
    const why = canApply(s, c.id, entries)
    if (!why) return ''
    // 나온 고등학교 때문에 못 쓰는 원서는 추천이나 남은 장수보다 그 까닭이 먼저다.
    if (highBars(s, c)) return highBars(s, c) + '.'
    if (entries.length >= 6) return '원서 여섯 장을 다 썼어요.'
    // 고3 봄과 여름의 큰일에서 정한 것(senior.js)
    if (entries.length >= seniorYear.letters(s)) return tell(s, '{아이}과/와 네 장만 쓰기로 했어요.')
    if (seniorYear.bars(s, c)) return seniorYear.bars(s, c) + '.'
    if (c.recommended && year(s) >= 10) return '올해 졸업하는 학생만 쓸 수 있어요.'
    if (c.recommended && !s.recommendations.includes(c.school))
      return '5월에 학교 추천을 받은 학생만 쓸 수 있어요.'
    if (entries.some((i) => colleges[i].school === c.school && colleges[i].kind === c.kind))
      return '같은 학교에 같은 방식으로는 한 장만 낼 수 있어요.'
    return why
  }
  const gapMark = (p) => (p.floor === false ? '수능 최저 모자람' : p.fit[0])
  // 등급과 백분위, 작년 합격선이 무엇인지 처음 보는 자리에서 한 번 풀어 준다.
  const meaning = (list, regular) => {
    const all = list.map((c) => plan(c, regular)),
      p = all.find((v) => v.know > 1)
    if (!all.length) return ''
    const line = '작년 합격선은 작년에 붙은 아이가 100명이라면 그중 70번째 아이의 성적이에요.'
    if (!p) return '‘안정’은 우리 성적이 작년 합격선 안에 든다는 뜻이에요. ‘소신’은 합격선에 조금, ‘무리’는 많이 모자란다는 뜻이에요. ' + line
    if (!regular)
      return (
        '내신 등급은 1이 가장 좋고 5까지 있어요. ' +
        (list.every(handsOn) ? '실기와 논술은 시험 날이 더 중요해서, 작년에 붙은 아이들 내신은 참고만 해요.' : line)
      )
    return pctMeans() + (list.length > 1 ? ' ' + eachPct : '') + ' ' + line
  }
  const eachPct = '대학마다 중요하게 보는 과목이 달라서 우리 숫자도 대학마다 조금씩 달라요.'
  // 성적표에 적힌 평균으로 풀어 준다. 대학마다 다시 셈한 값으로 풀면 볼 때마다 숫자가 달라진다.
  const pctMeans = () => {
    const n = Math.min(99, Math.round(pctNow(s.sat)))
    return '백분위 ' + n + particle(String(n), '은/는') + ' 전국 수험생 100명 가운데 ' + n + '명보다 잘했다는 뜻이에요.'
  }
  // 전형마다 얼마나 흔들리는지. 숫자가 같아도 논술의 적정과 내신의 적정은 다르다.
  // 종합은 등급만 보고는 모르니, 숫자를 아는 집에는 활동 기록이 어떤지 적는다.
  const swayLine = (c, regular, p) => {
    const why = p?.know > 1 ? fitWhy(p) : ''
    if (regular) return kindLine(c, true) + (why && '. ' + why)
    if (c.kind === '종합')
      return why
        ? why + (hasInterview(c) ? '. 면접도 봐요' : '. 면접은 없어요')
        : hasInterview(c)
          ? '대학에서 학생부를 읽고 면접도 본 뒤에야 알 수 있어요'
          : '대학에서 학생부를 읽어 본 뒤에야 알 수 있어요'
    if (c.kind === '교과') return why || '내신만 보니까 합격선이 해마다 비슷해요'
    return /모자라/.test(why) ? why : { 논술: '논술은 시험 날 하루에 다 정해져요', 실기: '실기는 시험 날 하루에 크게 갈려요' }[c.kind]
  }
  // 봉투 앞에서 내미는 작은 카드. 까닭은 한 줄만 적는다. tone 이 no 면 조심하라는 말이다.
  // short 는 같은 전형만 늘어놓는 자리다. 전형 설명을 카드마다 되풀이하지 않고 숫자 옆에 이름표만 붙인다.
  const offerCard = (c, regular, { why = ['', ''], feel = ['home', ''], on = false, short = false } = {}, run) => {
    const p = plan(c, regular),
      brief = short && p.know > 1
    return btn(
      '<span class="ad-feel">' +
        face('child', feel[0], 42) +
        '<i>' +
        feel[1] +
        '</i></span><span class="ad-top"><b>' +
        c.title +
        '</b><em class="' +
        p.fit[1] +
        '">' +
        gapMark(p) +
        '</em></span>' +
        (p.know > 1 && !brief ? '<span class="ad-line">' + sideBySide(p) + '.</span>' : '') +
        '<span class="ad-way' + (brief ? ' ad-line' : '') + '">' +
        (brief ? [sideBySide(p), fitWhy(p)].filter(Boolean).join('. ') : swayLine(c, regular, p)) +
        (brief ? '. ' : '.') +
        (!regular && c.min !== '없음' && p.floor !== false
          ? p.room != null && p.room < 1 ? '<u class="no">수능 최저 빠듯해요</u>' : '<u>수능 최저</u>'
          : '') +
        (p.was ? '<u class="no">' + wasLine(p) + '</u>' : p.quiet ? '<u class="no">작년에 지원자가 적었어요</u>' : '') +
        (highOwes(s, c) ? '<u class="no">가면 ' + (s.school === highNames.gift ? '영재학교' : '과학고') + '에 돌려줄 돈 ' + won(highOwes(s, c)) + '</u>' : '') +
        '</span><span class="ad-by ' +
        why[1] +
        '">' +
        (why[1] === 'no' ? '' : rankTag(c).split(',')[0] + '. ') +
        T(why[0]) +
        '</span>',
      run,
      'ad-offer ' + p.fit[1] + (on ? ' on' : ''),
    )
  }
  // 휴대폰에서 한 곳씩 크게 보는 카드. 작년 합격선과 우리 성적을 가장 크게 놓고, 붙을 만한지와 까닭을 그 아래에 적는다.
  // who 는 이 카드를 내민 사람이다. 없으면 아이 얼굴과 아이 마음을 놓는다. more 는 맨 아래에 덧붙일 글이다.
  const big = (words) =>
    /^백분위/.test(words) ? '<u>백분위</u> ' + words.replace('백분위 ', '').replace(' 이상', '<u> 이상</u>') : words.replace('등급', '<u>등급</u>')
  const bigCard = (c, regular, { why = ['', ''], feel = null, who = '', more = '', chance = true, most = 4 } = {}) => {
    const p = plan(c, regular),
      blank = !regular && s.school === highNames.gift,
      line = lineWords(c, regular),
      ours = ourWords(s, c, regular, regular ? p.score : null),
      cause = fitWhy(p),
      low = p.floor === false,
      tight = p.floor && p.room != null && p.room < 1
    // 앞의 숫자는 꼭 알아야 하는 차례다. 카드가 길어지면 뒤의 것부터 뺀다.
    const notes = [
      [2, 'ad-why', kindLine(c, regular) + '.' + (cause ? ' ' + cause + '.' : '')],
      [0, 'ad-why no', low || tight ? floorShort(c) + (tight ? ' 한 등급만 떨어져도 못 맞춰요.' : '') : ''],
      [5, 'ad-why ok', p.floor && !tight ? '지난 모의고사만큼 보면 수능 최저를 맞춰요.' : ''],
      [3, 'ad-why no', !chance && p.was && !low ? wasLine(p) + '.' : p.quiet ? quietLine() : ''],
      [1, 'ad-why no', owesLine(c)],
      // 까닭이 수능 최저 얘기거나 집에서 다닌다는 말이면 바로 위에서 했다.
      [why[1] === 'own' ? 1 : 4, 'ad-why ' + why[1], why[0] && !(low && why[1] === 'no') && !(p.near && !c.free && why[0] === placeLine(c)) ? T(why[0]) : ''],
    ].filter((v) => v[2])
    const keep = notes.map((v) => v[0]).sort((a, b) => a - b).slice(0, most)
    return (
      '<span class="ad-bt">' +
      (feel ? face('child', feel[0], 40) + '<i>' + T('{이름}: ') + feel[1] + '</i>' : who) +
      '<em class="' +
      p.fit[1] +
      '">' +
      gapMark(p) +
      '</em></span><b class="ad-bn">' +
      c.school +
      ' <span>' +
      c.major +
      '</span></b><span class="ad-meta">' +
      [rankTag(c), p.near ? '집에서 다녀요' : '집에서 못 다녀요'].filter(Boolean).join(', ') +
      '.</span>' +
      (p.know > 1
        ? '<span class="ad-vs"><span><i>' +
          (!regular && handsOn(c) ? '작년 합격자 내신' : '작년 합격선') +
          '</i><strong>' +
          big(line) +
          '</strong></span><span class="' +
          // 수능 최저가 모자란 곳은 성적까지 모자란 것처럼 보이면 안 된다.
          (low ? (p.delta < 0 ? 'bold' : 'safe') : p.fit[1]) +
          '"><i>' +
          T(regular ? (c.regular === '실기' ? '{이름} 수능과 실기' : '{이름} 수능') : '{이름} 내신') +
          '</i><strong>' +
          (blank ? '등급 없음' : big(ours)) +
          '</strong></span></span>'
        : '<span class="ad-vs none">' + fitSay[p.gap[0]] + (p.know ? '.' : '. 소문으로 들은 거예요.') + '</span>') +
      (chance ? '<span class="ad-odds">' + (low ? '수능 최저를 못 맞추면 떨어져요' : p.fit[0] === '무리' && !p.was ? '작년에 붙은 아이들보다 많이 모자라요' : gradeButRisky(p) + chanceLine(p)) + '.' + (p.was && !low && !gradeButRisky(p) ? ' <small>작년이라면 열 명에 ' + wasCount[p.was] + ' 명쯤 붙었을 곳이에요.</small>' : '') + '</span>' : '') +
      notes.filter((v) => keep.includes(v[0])).map((v) => '<span class="' + v[1] + '">' + v[2] + '</span>').join('') +
      more
    )
  }
  // 집에서 다닐 수 있는지와 등록금. 카드에서 대학 급 바로 뒤에 붙는다.
  const placeLine = (c) => {
    const at = offerCosts(s, c)
    return at.local
      ? c.free
        ? '집에서 다니고 등록금이 0원이에요.'
        : '집에서 다닐 수 있어요.'
      : c.free
        ? '등록금은 0원이고 방은 따로 얻어야 해요.'
        : '방값까지 첫 학기 ' + won(at.either.room) + '.'
  }
  // 아이 얼굴에 다 적혀 있다.
  const feel = (c, regular) => {
    const far = plan(c, regular).fit[0] === '무리'
    if (currentApplicationTalk(s, regular)?.id === c.id || s.goal?.id === c.id)
      return far ? ['startled', '될까?'] : ['cheer', '꼭 여기']
    if (c.field === mainTrack(s) || s.goal?.near === c.id) return far ? ['uneasy', '될까?'] : ['home', '좋아']
    if (far) return ['uneasy', '굳이?']
    return roll(s, '봉투 표정' + c.id, 0) < 0.5 ? ['quiet', '글쎄'] : ['sulky', '별로']
  }
  // 모의고사로 셈한 수능 최저. 모자라면 얼마나 모자란지 짧게 알려 준다.
  const floorGap = (c) => {
    const t = lastMock(),
      r = floorOf(c, t)
    return r.total > r.max
      ? ((t.turn + 2) % 12) + 1 + '월 모의고사로는 수능 최저에 ' + (r.total - r.max) + '등급 모자라요.'
      : r.side.replace(/하는데.*/, '해요.') + ' 그래야 붙어요.'
  }
  // brief 는 시간이 없을 때 쓰는 카드. 모자란 것만 알려 준다.
  const cardBody = (c, regular, extra = '', brief = false) => {
    const p = plan(c, regular),
      why = fitWhy(p)
    const lead = mainTrack(s) === c.field ? '<i class="ad-like" title="아이가 관심 있는 쪽">♥</i>' : ''
    return (
      '<span class="ad-top"><b>' +
      lead +
      c.title +
      '</b><em class="' +
      p.fit[1] +
      '">' +
      gapMark(p) +
      '</em></span><span class="ad-meta">' +
      [rankTag(c), p.near ? '집에서 다녀요' : '집에서 못 다녀요'].filter(Boolean).join(', ') +
      '.</span> ' +
      (p.know > 1
        ? '<span class="ad-why ad-line">' + sideBySide(p) + '.' + (why && (brief ? /모자라|예비/.test(why) : regular || !handsOn(c) || /모자라/.test(why)) ? ' ' + why + '.' : '') + '</span> '
        : '') +
      (brief ? '' : '<span class="ad-why">' + kindLine(c, regular) + '.</span> ') +
      (p.floor == null || (brief && p.floor)
        ? ''
        : '<span class="ad-why ' + (p.floor && p.room >= 1 ? 'ok' : 'no') + '">' + floorShort(c) + (p.floor && p.room < 1 ? ' 한 등급만 떨어져도 못 맞춰요.' : '') + '</span>') +
      (p.was ? '<span class="ad-why no">' + wasLine(p) + '.</span>' : '') +
      (p.quiet ? '<span class="ad-why no">' + quietLine() + '</span>' : '') +
      (owesLine(c) ? '<span class="ad-why no">' + owesLine(c) + '</span>' : '') +
      extra
    )
  }
  // 먼 학교는 기숙사에 붙느냐에 따라 돈이 갈린다. 그 추첨은 2월에 하니 그 전에는 두 값을 다 보여 준다.
  // 여러 곳을 늘어놓는 자리에서는 보증금을 맨 위에서 한 번만 말한다(short).
  const costLine = (c, short) => {
    const a = offerCosts(s, c)
    return a.either
      ? '첫 학기에 기숙사면 ' +
          won(a.either.dorm) +
          ', 방을 얻으면 ' +
          won(a.either.room) +
          ' 들어요.' +
          (short ? '' : ' 방 보증금 ' + won(roomDeposit) + '은 따로예요.') +
          (owesLine(c) ? ' ' + owesLine(c) : '')
      : '첫 학기에 ' + won(a.total) + ' 들어요.' + (owesLine(c) ? ' ' + owesLine(c) : '')
  }
  const costMost = (c) => offerCosts(s, c).either?.room ?? offerCosts(s, c).total
  // 면접과 글 시험이 같은 날에 잡힌 두 곳
  const sameDay = () => {
    const find = (k) => s.picks.find((id) => colleges[id].kind === k && eligibleForTest(s, id))
    const pair = ['종합', '논술'].map(find)
    return s.flags.forgone == null && pair.every((id) => id != null) ? pair : null
  }
  // 잠깐 따로 지내는 달에도 큰일이 있는 날에는 셋이 앉는다.
  const visit = () => (on(s, 'separate') ? small(T('{시댁}에 가 있는 {짝}도 오늘은 집에 왔어요.')) : '')
  const seal = { win: '합격', wait: '예비', fail: '불합격', out: '끝' }
  // 한 학교에 두 장을 냈으면 이름만으로는 어느 원서인지 몰라 과를 적는다.
  const tab = (list, id) => {
    const c = colleges[id],
      name = c.school.replace(/대학교?$/, ''),
      twice = list.filter(([v]) => colleges[v].school === c.school).length > 1
    return !twice ? name : list.length > 3 ? c.major : name + ' ' + c.major
  }
  // 원서를 쓸 때 채운 봉투가 발표 때 그대로 다시 나온다.
  const strip = (list) =>
    '<div class="ad-strip" style="--n:' +
    Math.max(list.length, 3) +
    '">' +
    list
      .map(
        ([id, state]) =>
          '<span class="ad-mini ' +
          state +
          '" title="' +
          colleges[id].title +
          '"><b>' +
          tab(list, id) +
          '</b><i>' +
          (seal[state] || (state === 'now' ? '지금' : '')) +
          '</i></span>',
      )
      .join('') +
    '</div>'
  return {
    phone,
    arrange,
    deck,
    sceneMark,
    meansButton,
    links,
    gist,
    bigCard,
    T,
    hear,
    music,
    still,
    day,
    span,
    count,
    foot,
    head,
    small,
    chips,
    movedText,
    taking,
    face,
    bubble,
    turn,
    words,
    stay,
    go,
    mood,
    finish,
    already,
    lookAt,
    suspense,
    thump: shudder,
    screenBox,
    askWindow,
    answerWindow,
    rankTag,
    kinds,
    kindLine,
    floorRule,
    floorOf,
    nearMiss,
    fits,
    fitChance,
    pctMeans,
    eachPct,
    lastMock,
    plan,
    costLine,
    roomDeposit,
    costMost,
    sameDay,
    visit,
    known,
    gapLine,
    gapMark,
    meaning,
    swayLine,
    offerCard,
    placeLine,
    feel,
    floorGap,
    floorShy,
    blockLine,
    cardBody,
    strip,
    seal,
    won,
    people,
    fresh,
    purse,
    purseBox,
    leftLine,
    moneyFlow,
    clock,
    runClock,
    countUp,
  }
})()
// 고등학교 지망. 첫 줄에 적을 학교 하나만 고른다. 나머지 칸은 가까운 학교부터 채워서 보여 주고(school.js 의 schoolPlans) 한 번에 낸다.
function schoolView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    lists = schoolOptions(s),
    city = lists.length > 1,
    local = lists.at(-1)
  // 원서를 내서 갈 학교가 정해진 집은 적을 것이 없다.
  if (highTaken(s)) return done()
  // 외고나 자사고에 원서를 낸 집은 앞쪽 칸을 못 쓴다. 서울은 서울 전체 두 칸, 다른 도시는 1지망, 남해는 읍내 학교가 막힌다.
  const shut = !shutFirst(s) ? '' : cityZone(s.area) ? 'seoul' : s.area === 5 ? 'far' : 'first',
    sent = shut ? highName(s, lateOnes.find((k) => s.high.sent[k])) : '',
    plans = schoolPlans(s)
  // 고르다 말고 이사하면 학교가 통째로 바뀐다. 앞 동네에서 고른 것은 버리고 처음부터 다시 고른다.
  if (item.area !== s.area || (item.shut || '') !== shut || !Number.isInteger(item.pick ?? 0))
    Object.assign(item, { area: s.area, shut, pick: null, still: false })
  // 남해에서 낼 수 있는 곳은 먼 학교 하나뿐이라 고를 것이 없다.
  if (shut === 'far') item.pick = 1
  const mine = plans[item.pick] || null,
    line = shut === 'first' || shut === 'far' ? '2지망' : '1지망',
    buddy = plans.find((p) => p.buddy)?.name || local[0]
  show(
    { place: 'kitchenNight', who: 'family', face: 'home', tone: 'smile' },
    T('{이름}'),
    T(
      shut || on(s, 'jasa')
        ? '“{원서} 떨어지면 갈 데도 적어 내래.” {아이}은/는 {원서}만 생각하고 있어서 여기는 뭘 적을지 모르겠단다. 떨어질 때 얘기를 벌써 하는 것도 싫은 눈치다.'
        : s.temper.social
          ? '“{친구}은/는 {고교} 쓴대. 나도 거기 쓰면 안 돼?” 친구만 보고 고르는 건 좀 걱정이지만 일단 알겠다고 했다.'
          : '{아이}은/는 버스 안 타는 데가 좋다고 한다. 나는 3년 뒤를 생각하고 고르는데 애는 아침에 더 자는 게 먼저다.',
      { 고교: buddy, 원서: sent || highs.jasa.name },
    ),
    '',
    K.stay(item),
  )
  const send = () => {
    if (!mine) return
    s.flags.preferences = mine.prefs
    s.flags.requestArea = s.area
    const heard = mine.wish
    if (shut === 'far')
      return K.finish(
        '학교를 적어 냈다',
        T('적을 수 있는 데가 {고교} 한 곳뿐이었다. {아이}이/가 버스 시간을 묻길래 같이 찾아봤더니 첫차가 여섯 시 반이었다. {원서}에 붙으면 이 종이는 안 쓴다.', { 고교: mine.name, 원서: sent }),
        '신뢰+1 스트레스+2',
        { place: 'counsel', who: 'me', face: 'uneasy', tone: 'listen' },
        null,
        true,
      )
    K.finish(
      '학교를 적어 냈다',
      T(
        heard
          ? '{줄}에 {고교}을/를 적었다. “오, 내 말 들었네?” {아이}이/가 좋아했다. 결과는 1월 말에 나온다.'
          : '{줄}에는 {고교}을/를 적었다. “그럴 거면 왜 물어봤어.” {아이}이/가 삐쳐서 말을 안 한다. 결과는 1월 말에 나온다.',
        { 고교: mine.name, 줄: shut === 'first' ? '2지망' : '첫 줄' },
      ),
      heard ? '신뢰+3 열정+2' : '신뢰-2 스트레스+2',
      { place: 'counsel', who: 'me', face: heard ? 'cheer' : 'sulky', tone: heard ? 'smile' : 'awkward' },
      null,
      true,
    )
  }
  const ride = { 12: '걸어서 12분', 28: '버스로 28분', 48: shut === 'far' ? '버스로 48분' : '지하철로 48분' },
    tired = { 12: '아침에 더 잘 수 있어요.', 28: '저녁에 조금 더 피곤해요.', 48: '저녁마다 많이 피곤해요. 아는 애도 거의 없어요.' },
    tenth = ['', '하나는', '둘은', '셋은', '넷은', '다섯은', '여섯은', '일곱은', '여덟은', '아홉은'],
    chanceOf = (p) => (p.odds >= 1 ? '적으면 여기로 배정돼요' : '적으면 열에 ' + tenth[Math.max(1, Math.round(p.odds * 10))] + ' 여기로 배정돼요')
  const card = (p, i) => {
    const min = shut === 'far' ? 48 : p.min,
      why = p.wish ? '{아이}이/가 가고 싶대요.' : p.buddy ? '{친구}이/가 여기 쓴대요.' : ''
    return btn(
      '<span class="ad-top"><b>' +
        p.name +
        '</b><em class="' +
        (min === 12 ? 'safe' : min === 28 ? 'even' : 'bold') +
        '">' +
        ride[min] +
        '</em></span><span class="hs-line">' +
        (why ? '<u>' + T(why) + '</u> ' : '') +
        (p.lab ? '과학 실험 동아리가 있어요. ' : '책 읽는 동아리가 있어요. ') +
        tired[min] +
        '</span><span class="hs-odds">' +
        chanceOf(p) +
        '</span>',
      () => {
        item.pick = item.pick === i ? null : i
        item.still = true
        K.hear('pick')
        render()
      },
      'ad-card ' + (min === 12 ? 'safe' : min === 28 ? 'even' : 'bold') + (item.pick === i ? ' on' : ''),
    )
  }
  const away = shut
      ? {
          seoul: '외고나 자사고에 원서를 낸 집은 집 근처 학교만 적을 수 있어요.',
          first: '외고나 자사고에 원서를 낸 집은 1지망을 못 써요. 2지망 한 곳만 골라요.',
          far: '외고나 자사고에 원서를 낸 집은 읍내 학교에 원서를 같이 못 내요. ' + plans[1].name + ' 한 곳만 적어요.',
        }[shut] +
        ' ' +
        sent +
        '에 떨어지면 여기 적은 학교로 가요.'
      : '',
    // 안 고른 칸에 무엇이 적히는지도 보여 준다.
    rest = !mine || shut === 'first' || shut === 'far' ? [] : mine.prefs.flat().filter((n, i, all) => n !== mine.name && all.indexOf(n) === i),
    paper =
      mine && shut !== 'far'
        ? '<p class="hs-slip"><b>' + mine.name + '</b>' + (rest.length ? '<span>다음 칸에는 ' + rest.join(', ') + particle(rest.at(-1), '을/를') + (rest.length > 1 ? ' 차례로' : '') + ' 적었어요. 다 안 되면 교육청이 가까운 학교로 정해 줘요.</span>' : '') + '<span>결과는 1월 말에 문자로 와요.</span></p>'
        : '',
    // 휴대폰에서는 고르면 종이를 한 장 넘겨 낼 것만 보인다.
    sheet = K.phone() && mine && shut !== 'far'
  write(
    K.head('고등학교 지망', shut === 'far' ? '한 곳만 적을 수 있다' : sheet ? line + '에 적은 학교' : line + '에 적을 학교 고르기', sheet ? 'mute' : '') +
      (sheet
        ? paper
        : (away ? noteBox(away, 'alert') : '') +
          '<div class="ad-schools hs-plans" data-on="pick">' +
          plans.map((p, i) => (shut !== 'far' || i === 1 ? card(p, i) : '')).join('') +
          '</div>') +
      (K.phone() && !mine
        ? ''
        : K.foot(
            (sheet ? '' : paper) +
              btn(mine ? '이대로 적어 낸다' : line + '을 골라 주세요', send, 'gold primary wide', !mine) +
              (sheet
                ? btn(
                    '다른 학교를 고른다',
                    () => {
                      item.pick = null
                      item.still = true
                      render()
                    },
                    'text wide',
                  )
                : ''),
          )),
  )
}
function placementView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T
  // 원서를 내서 붙은 집은 이사해도 갈 학교가 정해져 있다.
  if (!highTaken(s) && (s.flags.requestArea !== s.area || !s.flags.preferences)) {
    s.queue.unshift({ kind: 'school' })
    return render()
  }
  // 붙은 집에는 입학 안내문이, 나머지 집에는 추첨 결과가 온다. 이미 정해진 뒤에 다시 불러도 바뀌지 않는다.
  if (!s.school || !item.done) {
    if (!assignSchool(s, s.flags.preferences || [])) {
      s.flags.preferences = null
      return placementView(item)
    }
    item.done = true
    save()
  }
  const kind = wentTo(s)
  if (kind !== 'local') return welcomePage(item, kind)
  // 문자를 두근거리며 여는 장면은 추첨을 기다린 집에만 나온다.
  if (!item.open) {
    show(
      { place: 'living', who: 'me', face: 'uneasy', tone: 'listen', alarm: 'chat' },
      T('{이름}'),
      T('“왔다. 문자 왔어.” {아이}이/가 떨려서 못 보겠다며 휴대폰을 나한테 내밀었다.'),
    )
    return write(
      K.head(month(s) + '월, 고등학교가 정해지는 날', '문자 한 통') +
        K.screenBox(
          s.area === 5 ? '고등학교에서 온 문자' : '교육청에서 온 문자',
          '<h2>' +
            T(
              s.area === 5
                ? '{이름} 학생, 합격을 축하해요'
                : '{이름} 학생의 고등학교가 정해졌어요',
            ) +
            '</h2><p>아래를 누르면 학교 이름이 나와요.</p>',
        ) +
        K.foot(
          btn(
            '학교 이름을 본다',
            () => {
              item.open = true
              item.still = true
              K.hear('letter')
              save()
              // 학교가 정해진 뒤에 render 를 부르면 저절로 지나갈 일로 보고 흐르는 화면으로 넘어간다. 이 화면을 바로 다시 그린다.
              placementView(item)
            },
            'gold primary wide',
          ),
        ),
    )
  }
  const at = s.flags.preferences.flat().indexOf(s.school),
    city = s.flags.preferences.length > 1,
    far = s.commute > 28,
    // 외고나 자사고에 냈다가 떨어진 집
    shut = shutFirst(s)
  const how =
    shut && !cityZone(s.area)
      ? s.area === 5
        ? '읍내 학교에는 원서를 같이 못 내서, 자리가 남은 학교로 정해졌어요.'
        : '1지망을 못 쓰는 원서라서 2지망에 적은 학교로 정해졌어요.'
      : shut && at >= 0
        ? '집 근처에서 고른 학교예요.'
        : at === 0
      ? s.area === 5
        ? '첫째로 원서를 낸 학교에 붙었어요.'
        : '맨 처음 적은 학교예요.'
      : at < 0
        ? '우리가 안 적은 학교예요. 교육청이 가까운 곳으로 정했어요.'
        : city && at > 1
          ? '집 근처에서 고른 학교예요.'
          : s.area === 5
            ? '첫째 학교는 안 됐고, 두 번째로 원서를 낸 학교에 붙었어요.'
            : '두 번째로 적은 학교예요.'
  show(
    { place: 'busStop', who: 'me', face: far ? 'uneasy' : 'cheer', tone: far ? 'listen' : 'smile' },
    T('{이름}'),
    T(
      far
        ? '{아이}은/는 48분이면 금방이라고 태평한데, 나는 아침마다 깨워서 보낼 일이 벌써 걱정이다.'
        : at === 0 && !shut
          ? '“됐다! 나 여기 맨 위에 썼잖아.” {아이}이/가 정류장에서 발을 구르면서 좋아했다. 다른 학교가 됐으면 어쩔 뻔했나 싶었다.'
          : '“학교 앞에 빵집이 있대.” {아이}이/가 벌써 학교 근처를 찾아봤다. 싫다고 할까 봐 걱정했는데 한시름 놨다.',
    ),
    '',
    K.stay(item),
  )
  write(
    K.head('3월부터 다닐 학교', s.school) +
      noteBox(
        how +
          '<br>학교까지 ' +
          s.commute +
          '분 걸려요. ' +
          (s.flags.lab ? '과학 실험 동아리가 있어요.' : '책 읽는 동아리가 있어요.'),
        'tip',
      ) +
      K.small('학교마다 여는 수업이 달라요. 우리 학교에 없는 수업은 다른 학교에 가서 들을 수 있어요.') +
      K.foot(btn('교복 맞추러 간다', () => done(), 'gold primary wide')),
  )
}
// 원서를 내서 붙은 집의 1월. 입학 안내문은 school.js 의 welcomeHigh 가 앨범에 넣은 글을 그대로 보여 준다.
function welcomePage(item, kind) {
  const K = admitKit,
    letter = s.log.find((r) => r.title === s.school + ' 입학 안내')
  show(
    { place: highs[kind].dorm ? 'living' : 'desk', who: 'me', face: 'cheer', tone: highs[kind].dorm ? 'listen' : 'smile' },
    K.T('{이름}'),
    letter?.body || K.T('{학교}에서 입학 안내문이 왔다. {아이}이/가 3월에 가져갈 것부터 읽었다.'),
    '',
    K.stay(item),
  )
  write(
    K.head(month(s) + '월, 입학 안내문', s.school) +
      '<div class="ad-gate">' +
      (typeof schoolArt === 'function' ? schoolArt(kind, 96) : '') +
      '<p>' +
      {
        jasa: '다들 잘하는 학교라 중학교 때보다 등급이 낮게 나올 수 있어요. 수업에서 배우는 것은 더 많아요.',
        lang: '영어 수업이 많고 다들 잘해서 영어 등급이 낮게 나올 수 있어요. 과학은 일반고보다 적게 배워요.',
        sci: '평일에는 기숙사에 있어서 저녁 학원에 못 다녀요. 다들 잘해서 수학과 과학 등급이 낮게 나올 수 있어요.',
        gift: '평일에는 기숙사에 있어서 저녁 학원에 못 다녀요. 등급을 안 매기고 과목마다 A, B 같은 학점을 줘요.',
        art: '전공 수업이 많아서 국어, 영어, 수학은 일반고보다 적게 배워요. 대학 실기 시험에는 도움이 돼요.',
        work: '기술 수업이 많아서 국어, 영어, 수학은 일반고보다 적게 배워요. 고3이 되면 회사에 원서를 내요.',
        job: '기술 수업이 많아서 국어, 영어, 수학은 일반고보다 적게 배워요. 취업을 해도 되고 대학에 가도 돼요.',
      }[s.school === highNames.gift ? 'gift' : s.school === highNames.job ? 'job' : kind] +
      '</p></div>' +
      highFacts(kind) +
      K.foot(btn(highs[kind].dorm ? '이불과 가방을 사러 간다' : '교복 맞추러 간다', () => done(), 'gold primary wide')),
  )
}
// ── 고등학교 발표 ──
// 담임 선생님이 준 봉투를 아이가 집에 들고 온다. 뜯기 전에는 붙었는지 어디에도 안 적고, 뜯으면 같은 자리에서 종이가 올라온다.
// 결과는 highs.js 의 resultHigh 가 정한다. won 과 lost 는 [아이가 어떻게 했나, 그래서 무엇이 정해졌나] 두 토막이다.
// 부모가 정한 학교면 앞 토막을 highMail.mine 으로 바꾼다. 가고 싶어서 간 아이처럼 좋아하면 거짓말이 된다.
const highMail = {
  mine: {
    won: '합격이다. {아이}은/는 종이를 나한테 주면서 잘됐다고만 했다. 내가 가자고 한 학교라 {아이}도 정말 좋은지 얼굴을 한참 봤다.',
    lost: '불합격이다. {아이}이/가 종이를 읽고 나한테 미안하다고 했다. 가자고 한 건 나인데 네가 왜 미안하냐고 했더니 그제야 울었다.',
  },
  gift: {
    wait: '은하수영재학교 결과가 나왔다. {아이}이/가 담임 선생님이 주신 봉투를 그대로 들고 와서 식탁에 올려놓았다. 시험을 본 뒤로 계속 모르겠다고만 하더니 오늘은 아무 말도 안 한다.',
    won: ['합격이다. 전국에서 온 애들 사이에서 붙은 거라 나도 종이를 두 번 읽었다.', '{아이}은/는 3월부터 기숙사에 산다는 줄을 짚으면서 방을 몇 명이 같이 쓰는지부터 물었다.'],
    lost: ['불합격이다. {아이}은/는 어려운 문제가 많았다면서 종이를 접었다.', '과학고 원서는 이달 말까지 받는다고 담임 선생님이 알려 주셨는데, 오늘은 그 얘기를 꺼내지 않고 저녁부터 먹였다.'],
  },
  sci: {
    wait: '새벽별과학고에서 온 봉투다. {아이}이/가 교무실에서 받았는데 친구들 앞에서 뜯기 싫어서 가방에 넣고 왔다고 한다. 오는 길에 몇 번이나 만졌는지 모서리가 다 구겨졌다.',
    won: ['합격이다. {아이}이/가 종이를 든 채로 거실을 몇 바퀴나 돌았다.', '나도 좋아서 같이 웃었는데, 전교생이 기숙사에 산다는 줄을 읽고 나니 3월부터 평일에는 {아이}이/가 집에 없다는 게 그제야 실감 났다.'],
    lost: ['불합격이다. {아이}은/는 종이를 나한테 주고 방에 들어가서 불을 껐다.', '내일부터 다른 고등학교 원서를 받는데, 그 얘기는 아침에 하기로 했다.'],
  },
  lang: {
    wait: '물빛외고 결과가 나왔다. 담임 선생님이 봉투를 주시면서 집에 가서 열어 보라고 하셨단다. {아이}은/는 신발도 안 벗고 현관에 서서 나를 불렀다.',
    won: ['합격이다. {아이}이/가 현관에 주저앉아서 진짜냐고 여러 번 물었다.', '봉투에는 등록금 안내문도 같이 들어 있었다. 한 달에 {달돈}만 원이다. 알고 낸 원서인데도 종이에 찍힌 걸 보니 적은 돈이 아니었다.'],
    lost: ['불합격이다. {아이}이/가 신발을 벗으면서 괜찮다고 했는데 목소리가 잠겨 있었다.', '다닐 일반고는 1월 말에 문자로 온다. 외고에 원서를 낸 집은 일반고를 고를 칸이 줄어서, 어디가 될지 나도 걱정이다.'],
  },
  jasa: {
    wait: '별마루고 결과가 나왔다. {아이}이/가 봉투를 식탁에 놓고 손부터 씻더니 옷까지 갈아입고 와서 앉았다. 뜯으라고 하니까 조금만 있다가 뜯자고 한다.',
    won: ['합격이다. {아이}이/가 봉투째 들고 방에 들어갔다가 한참 뒤에 눈이 빨개져서 나왔다. 좋아서 울었단다.', '등록금은 한 달에 {달돈}만 원이다. 전국에서 잘하는 애들이 오는 학교라 첫 시험이 걱정되는데 오늘은 말하지 않았다.'],
    lost: ['불합격이다. {아이}은/는 한 번 읽고 종이를 반으로 접었다. 뭐가 모자랐냐고 묻는데 나도 몰라서 모르겠다고 했다.', '다닐 일반고는 1월 말에 문자로 온다. 자사고에 원서를 낸 집은 일반고를 고를 칸이 줄어서, 어디가 될지 나도 걱정이다.'],
  },
  art: {
    wait: '실기 시험을 본 {학교}에서 결과가 왔다. {아이}이/가 담임 선생님께 봉투를 받아 왔는데, 집에 오는 동안 뜯을까 말까 하다가 그대로 들고 왔단다. 그러더니 나보고 뜯으라고 한다.',
    won: ['합격이다. {아이}이/가 종이를 두 번 읽고 소리를 질렀다. 시험을 보고 온 날부터 떨어질 것 같다는 말만 했는데 사실은 많이 기다렸나 보다.', '등록금이 한 달에 {달돈}만 원이라 밤에는 가계부를 폈다.'],
    lost: ['불합격이다. {아이}은/는 종이를 다시 봉투에 넣고 방으로 들어갔다. 저녁을 먹으라고 세 번을 불러도 대답이 없어서 밥을 방문 앞에 뒀는데, 나중에 보니 그릇이 비어 있었다.', '일반고 원서는 12월에 쓰면 된다.'],
  },
  work: {
    wait: '{아이}이/가 가방에서 봉투를 꺼내 식탁에 올려놓았다. 한결공고 면접 결과인데 아직 안 뜯었단다. 같이 면접을 본 애는 점심시간에 벌써 봤다는데, {아이}은/는 그 애 결과도 안 물어보고 왔다.',
    won: ['합격이다. {아이}이/가 같이 면접을 본 애한테 전화를 걸더니 둘 다 붙었다고 소리를 질렀다.', '수업료를 안 내는 학교라 교복값만 챙기면 된다. 3월부터 큰 기계를 만진다는데 다칠까 봐 나는 그게 걱정이다.'],
    lost: ['불합격이다. 면접에서 대답을 못 한 게 하나 있었다고 {아이}이/가 그제야 말했다.', '저녁은 안 먹겠다고 해서 국을 도로 냄비에 부었다. 다른 공고도 있는지 담임 선생님께 여쭤보기로 했다.'],
  },
  job: {
    wait: '너른들공고 결과가 나왔다. {아이}이/가 담임 선생님이 주신 봉투를 들고 와서 자기가 뜯겠다고 한다. 말은 그렇게 하고 10분째 들고만 있다.',
    won: ['합격이다. {아이}이/가 방에 들어가더니 공구 상자를 꺼내 와서 하나씩 닦기 시작했다.', '취업도 하고 대학도 갈 수 있는 학교라 어느 쪽으로 갈지는 다니면서 정하면 된다. 수업료는 안 낸다.'],
    lost: ['불합격이다. {아이}은/는 일반고에 가면 된다고 하고는 손을 씻으러 갔다. 물소리가 오래 나서 화장실 앞에 서 있다가 그냥 돌아왔다.', '일반고 지망은 다음 달에 적어 내면 된다.'],
  },
}
// 붙은 학교에 다니면 달라지는 것. 봉투와 배정 화면이 같은 표를 쓴다.
function highFacts(kind) {
  const h = highs[kind],
    fee = s.high?.fee ?? h.fee,
    fact = (name, value) => '<div class="ad-fact"><span>' + name + '</span><b>' + value + '</b></div>'
  return (
    '<div class="ad-facts">' +
    fact('다니기', h.dorm ? '기숙사에 살아요' : '집에서 ' + h.commute + '분') +
    fact('다달이 내는 돈', fee ? fee + '만 원' + (h.dorm ? '<small>기숙사비와 밥값</small>' : '') : '없어요') +
    '</div>'
  )
}
function highdayView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    rows = s.high?.sent || {},
    key = item.key ?? Object.keys(rows).find((k) => !rows[k].gone && rows[k].open == null)
  if (!highMail[key] || !rows[key] || (!item.open && (rows[key].gone || rows[key].open != null))) return done()
  item.key = key
  const kind = highKindOf(key),
    school = highName(s, key),
    mail = highMail[key],
    names = { 학교: school, 달돈: s.high.fee ?? highs[kind].fee },
    art = (size) => (typeof schoolArt === 'function' ? schoolArt(kind, size) : '')
  // 외고 봉투만 현관에서 뜯는다(highMail 의 글).
  const place = key === 'lang' ? 'door' : 'living'
  // 뜯을 때 한 번만. 결과를 적고 마음을 움직이고 앨범에 남기는 일은 저절로 지나갈 때와 같은 셈(calendar.js 의 openHigh)이 한다.
  // 뜯은 것은 item 에 적어 둔다. 다시 켜도 뜯은 종이가 그대로 있다.
  const open = () => {
    if (item.open) return
    const got = openHigh(s, key)
    if (!got) return done()
    Object.assign(item, { open: true, still: true, won: got.in, text: got.text, fx: K.movedText(got.moved) })
    save()
    K.hear(got.in ? 'jingle' : 'letter')
    render()
  }
  show(
    item.open
      ? { place, who: 'me', face: item.won ? 'cheer' : 'quiet', tone: item.won ? 'smile' : 'listen' }
      : { place, who: 'me', face: 'uneasy', tone: 'listen', alarm: 'letter' },
    T('{이름}'),
    item.open ? item.text : T(mail.wait, names),
    '',
    K.stay(item),
  )
  const head = K.head('중3 ' + month(s) + '월, 고등학교 발표', school)
  if (!item.open) {
    write(
      head +
        btn(
          '<span class="ad-flap"></span><i class="ad-wax">' +
            art(40) +
            '</i><b>' +
            T('{이름} 학생 앞') +
            '</b><small>' +
            school +
            ' 입학 결과</small>',
          open,
          'ad-post',
        ) +
        K.foot(btn('봉투를 연다', open, 'gold primary wide')),
    )
    return
  }
  const bits = Array.from({ length: 22 }, (_, i) => '<i style="--x:' + ((i * 37) % 100) + '%;--d:' + ((i * 13) % 9) / 10 + 's;--h:' + (i % 4) + '"></i>').join('')
  write(
    head +
      '<div class="ad-opened ' +
      (item.won ? 'won' : 'lost') +
      '"><div class="ad-slip"><i>' +
      art(56) +
      '</i><small>입학 결과</small><b>' +
      school +
      '</b><span>' +
      T(item.won ? '{이름} 학생의 합격을 축하합니다.' : '{이름} 학생은 선발하지 못했습니다.') +
      '</span><em>' +
      (item.won ? '합격' : '불합격') +
      '</em></div><div class="ad-pocket"></div>' +
      (item.won ? '<div class="ad-bits" aria-hidden="true">' + bits + '</div>' : '') +
      '</div>' +
      '<div class="ad-felt">' +
      K.chips(item.fx) +
      '</div>' +
      (item.won ? highFacts(kind) : '') +
      K.foot(btn(item.won ? '합격 통지서를 냉장고에 붙인다' : '종이를 서랍에 넣는다', () => done(), 'gold primary wide')),
  )
}
function courseView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    track = mainTrack(s),
    left = menus
      .map((v, id) => ({ v, id, joint: jointCourse(s, id) }))
      .filter(({ id }) => !s.subjects.includes(id))
  const liked = left.filter(({ v }) => v.field === track),
    fav = liked[0] || left[0],
    // 지난주 저녁에 아이와 정한 얘기(stories-c.js 의 c-subject). 그때 고른 말은 기록 첫머리에 남아 있다.
    talked = s.seen?.['c-subject'] === s.turn,
    free =
      talked && s.log.some((r) => r.turn === s.turn && r.body?.startsWith('“네가 듣는 거니까 네가 골라”'))
  show(
    { place: 'classroom', who: 'child', face: 'school' },
    T('{이름}'),
    T(
      talked
        ? free
          ? '“지난주에 {나}이/가 나보고 고르라며.” {아이}이/가 신청서를 내밀었다. {과목}에는 벌써 동그라미를 쳐 놨다.'
          : '“지난주에 말한 {과목}. 아직 그거야.” {아이}이/가 신청서를 내밀었다. 며칠 지나면 바뀔 줄 알았는데 그대로다.'
        : (fav.joint
            ? '“나 {과목} 들을래. 우리 학교에 없는 거 알아. 그래도 들을래.” '
            : fav.v.rank
              ? '“나 {과목} 들을래. 등수 나오는 거 알아. 그래도 들을래.” '
              : '“나 {과목} 들을래.” ') +
            (year(s) > 7
              ? '올해는 신청서에 벌써 동그라미까지 쳐 놨다.'
              : fav.joint || fav.v.rank
                ? '뭘 듣고 싶은지 물어보려던 참이었다.'
                : '안내문을 반도 안 읽었는데 벌써 정해 놨다.'),
      { 과목: fav.v.name },
    ),
    '',
    K.stay(item),
  )
  const take = (id, online) => {
    const { v, joint } = left.find((r) => r.id === id)
    const [ok, fx] = K.taking(() => courseChoice(s, id, online))
    if (!ok) return
    const loved = v.field === track,
      broke = free && !loved
    // 맡기겠다고 해 놓고 다른 과목을 적으면 아이가 그 녹음을 꺼낸다.
    if (broke) applyEffects(s, '신뢰-4')
    K.already(
      T('{과목} 수업을 골랐다', { 과목: v.name }),
      T(
        broke
          ? '고르라고 해 놓고 왜 {나} 마음대로 하냐고 따지다가 방으로 들어갔다. 신청서에는 내가 고른 과목을 적었는데 마음이 편치 않다.'
          : joint
            ? online
              ? '다른 학교 선생님이 화면으로 가르치는데 카메라를 켜야 한단다. 저녁마다 거실 텔레비전 소리부터 줄여야 하게 생겼다.'
              : '수업이 다른 학교에 있어서 버스를 타고 가야 한다. 처음 가는 길이라 첫날은 정류장까지 같이 나가 줬다.'
            : loved
              ? year(s) > 7
                ? '마감이 며칠 남았는데 {아이}은/는 그날 바로 교무실에 신청서를 냈다고 한다. 어지간히 듣고 싶었던 모양이다.'
                : '왜 골랐냐는 선생님 말에 {아이}이/가 10분이나 대답했다고 한다. 나한테는 그냥이라고만 하더니 조금 섭섭하다.'
              : year(s) > 7
                ? '“이거 {나}이/가 고른 거다?” {아이}이/가 신청서를 내면서 다짐을 받았다. 성적이 안 나오면 원망을 듣게 생겼다.'
                : '왜 골랐냐는 선생님 말에 {아이}이/가 대학 가는 데 좋다고 해서 골랐다고 했단다. 내가 한 말 그대로라 뜨끔했다.',
      ),
      broke ? [fx, '신뢰-4'].filter(Boolean).join(' ') : fx,
      {
        place: joint ? (online ? 'room' : 'busStop') : 'classroom',
        who: 'child',
        face: loved ? 'cheer' : 'school',
      },
    )
  }
  // 우리 학교에 없는 과목은 어떻게 들을지 한 번 더 묻는다.
  const choose = ({ v, id, joint }) =>
    joint
      ? modal(
          T('{과목} 수업은 우리 학교에 없어요', { 과목: v.name }),
          '<p>다른 학교에 가서 듣거나 화면으로 들어요(공동교육과정).</p>' +
            stack(
              btn(
                '그 학교에 가서 듣는다<small>새 친구가 생겨요. 한 학기 동안 오가는 시간이 들어요.</small>',
                () => (setClose(), take(id, false)),
                'option',
              ) +
                btn(
                  '집에서 화면으로 듣는다<small>오가지 않아도 돼요. 수업 시간은 혼자 챙겨야 해요.</small>',
                  () => (setClose(), take(id, true)),
                  'option',
                ),
            ),
        )
      : take(id, false)
  const card = ({ v, id, joint }) =>
    btn(
      '<span class="ad-top"><b>' +
        (v.field === track ? '<i class="ad-like">♥</i>' : '') +
        v.name +
        '</b><em class="' +
        (joint ? 'bold' : 'safe') +
        '">' +
        (joint ? '다른 학교' : '우리 학교') +
        '</em></span><span class="ad-why">' +
        v.topic +
        '</span> <span class="ad-meta">' +
        (v.rank && !joint
          ? '등수가 나와요. 잘하는 애들이 많이 들으면 좋은 등급 받기가 어려워요.'
          : '등수는 안 나와요. 얼마나 잘했는지만 적혀요.') +
        '</span>',
      () => choose({ v, id, joint }),
      'ad-card ' + (v.field === track ? 'safe' : 'even'),
    )
  const rest = left.filter((r) => !liked.includes(r)),
    first = [...liked, ...rest.slice(0, Math.max(0, 3 - liked.length))]
  // 휴대폰에서는 과목 하나를 크게 놓고 옆으로 넘긴다. 아이가 관심 있는 과목이 앞에 온다.
  if (K.phone())
    return write(
      K.head('고' + (year(s) - 5) + ' 때 들을 수업', '한 과목을 골라요') +
        '<p class="ad-small">' +
        T('대학은 원서를 볼 때 무슨 과목을 들었는지도 봐요. {아이}이/가 관심 있는 과목에는 ♥를 붙여 놨어요.') +
        '</p>' +
        K.deck(
          item,
          'course',
          [...liked, ...rest].map((r) => {
            const { v, joint } = r,
              love = v.field === track
            return {
              html:
                '<span class="ad-bt"><i>' +
                (love ? '<i class="ad-like">♥</i>' + T('{아이}이/가 관심 있는 쪽') : T('{아이} 관심과는 다른 쪽')) +
                '</i><em class="' +
                (joint ? 'bold' : 'safe') +
                '">' +
                (joint ? '다른 학교' : '우리 학교') +
                '</em></span><b class="ad-bn">' +
                v.name +
                '</b><span class="ad-topic">' +
                v.topic +
                '</span><span class="ad-why">' +
                (v.rank && !joint
                  ? '등수가 나와요. 잘하는 애들이 많이 들으면 좋은 등급 받기가 어려워요.'
                  : '등수는 안 나와요. 얼마나 잘했는지만 적혀요.') +
                '</span>' +
                (joint ? '<span class="ad-why no">우리 학교에 없어서 다른 학교에 가거나 화면으로 들어요.</span>' : love ? '<span class="ad-why ok">같은 쪽 학과에 원서를 낼 때 도움이 돼요.</span>' : ''),
              cls: love ? 'safe' : 'even',
              run: () => choose(r),
            }
          }),
          { go: '이 수업을 듣는다', other: '다른 과목 보기' },
        ),
    )
  write(
    K.head('고' + (year(s) - 5) + ' 때 들을 수업', '한 과목을 골라요') +
      K.small(T('♥는 {아이}이/가 관심 있는 쪽이에요. 같은 쪽 학과에 원서를 낼 때 도움이 돼요.')) +
      stack((item.more ? [...liked, ...rest] : first).map(card).join('')) +
      (item.more || first.length === left.length
        ? ''
        : btn(
            left.length - first.length + '과목 더 보기',
            () => {
              item.more = item.still = true
              render()
            },
            'text wide',
          )),
  )
}
// 영재학교는 등수와 등급을 안 매기고 과목마다 학점을 준다. 일반고로 옮긴 뒤에도 거기서 받은 성적표는 학점으로 남는다.
const giftedCard = (s, r) =>
  s.high?.left ? s.high.left[1] === 'sci' && !!s.high.sent.gift?.in && !s.high.sent.gift.gone && !!r && r.turn < s.high.left[0] : s.school === highNames.gift
// 시험이 훨씬 어려운 학교라 70점대 초반이면 B+를 준다. 예체능은 점수를 안 적고 성취도만 적는다.
const creditGrade = (q) =>
  q.art ? q.level : [[88, 'A+'], [82, 'A0'], [76, 'A-'], [70, 'B+'], [64, 'B0'], [58, 'B-'], [50, 'C+'], [40, 'C0']].find(([from]) => q.score >= from)?.[1] || 'D'
function termTable(r) {
  if (giftedCard(s, r))
    return (
      '<table><thead><tr><th>수업</th><th>점수</th><th>학점</th></tr></thead><tbody>' +
      r.rows.map((v) => '<tr><td>' + v.name + (!v.pass ? ' *' : '') + '</td><td>' + (v.art ? '-' : v.score) + '</td><td>' + creditGrade(v) + '</td></tr>').join('') +
      '</tbody></table><small>학점은 A+가 가장 높아요. 영재학교는 등수와 등급을 매기지 않아요. 대학에 원서를 낼 때도 등급 대신 이 표를 내요.' +
      (r.support ? ' *가 붙은 과목은 보충 수업을 들어야 해요.' : '') +
      '</small>'
    )
  return (
    '<table><thead><tr><th>수업</th><th>점수</th><th>성취</th><th>등수</th><th>등급</th></tr></thead><tbody>' +
    r.rows
      .map(
        (v) =>
          '<tr><td>' +
          v.name +
          (!v.pass ? ' *' : '') +
          '</td><td>' +
          (v.art ? '-' : v.score) +
          '</td><td>' +
          v.level +
          '</td><td>' +
          (v.band ? v.rank + '등' : '-') +
          '</td><td>' +
          (v.band || '-') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table><small>등수는 200명 가운데예요. 등급은 1이 가장 높고 5가 가장 낮아요. ' +
    '예체능과 몇몇 선택과목은 등수를 매기지 않아요.' +
    (r.support ? ' *가 붙은 과목은 보충 수업을 들어야 해요.' : '') +
    '</small>'
  )
}
function termView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    r = recordTerm(s)
  save()
  const now = s.academic.length - 1,
    before = s.academic[now - 1],
    support = r.support && r.credits < 32,
    // 등급을 안 매기는 영재학교 성적표에서는 null 이다.
    grade = termGrade(s, r),
    was = before && termGrade(s, before)
  const core = r.rows.filter((v) => !v.art),
    best = core.reduce((a, b) => (b.score > a.score ? b : a)),
    worst = core.reduce((a, b) => (b.score < a.score ? b : a)),
    // 바로 옆 보기도 이 성적표에 찍힌 과목으로 묻는다.
    named = { 강한과목: skills[r.rows.indexOf(best)], 약한과목: skills[r.rows.indexOf(worst)] }
  // 같은 말을 다음 성적표에서 또 하지 않게, 같은 꼴이었던 지난 성적표 수로 고른다.
  const moodOf = (i) => (i ? termWay(s, i) : 'first')
  const mood = moodOf(now),
    // 영재학교 첫 성적표에는 등수가 없어서 등수를 묻는 말을 빼고 따로 적는다.
    sets = admitLines.term[mood === 'first' && giftedCard(s, r) ? 'gifted' : mood]
  const times = (item.times ??= s.academic.slice(0, now).filter((_, i) => moodOf(i) === mood).length)
  item.set ??= times % sets.length
  show(
    K.mood(item, {
      place: 'kitchenNight',
      who: 'family',
      face: { first: 'uneasy', up: 'cheer', same: 'home', down: 'quiet' }[mood],
      tone: mood === 'down' ? 'listen' : 'smile',
    }),
    T('{이름}'),
    T(
      mood === 'first'
        ? '“먼저 말할게. 놀라지 마.” {아이}이/가 고등학교 첫 성적표를 꼬깃꼬깃 접어서 내밀었다. 펴기도 전에 나까지 긴장됐다.'
        : mood === 'up'
          ? [
              '“오늘은 펴서 줄게.” {아이}이/가 성적표를 펴서 식탁에 놓았다. 첫 성적표를 접어서 내밀던 때보다는 편해 보인다.',
              '“자, 오른 데부터 봐.” {아이}이/가 성적표를 내밀면서 한 줄을 짚었다. 떨어진 것도 있나 보다 하고 들여다봤다.',
            ][times % 2]
          : mood === 'down'
            ? [
                '성적표가 나왔는데 밥 다 먹고 보라고 한다. 궁금해서 밥이 잘 안 넘어갔다.',
                '“보고 화내기 없기.” {아이}이/가 성적표를 엎어 놓았다. 화낼 생각은 없었는데 그 말을 들으니 오히려 겁이 났다.',
              ][times % 2]
            : [
                '“저번이랑 비슷해. 안 봐도 돼.” {아이}이/가 그냥 넘어가려고 해서 그래도 달라고 했다.',
                '“보나 마나야.” {아이}이/가 성적표를 식탁에 던져 놓고 손을 씻으러 갔다. 지난번 것과 나란히 놓고 보니 정말 비슷했다.',
              ][times % 2],
    ),
    '',
    K.stay(item),
  )
  const gifted = grade == null,
    words = () =>
      K.words(
        item,
        'term',
        sets[item.set].map((o) => ({ ...o, say: T(o.say, named), then: T(o.then, named) })),
        () => {
          // 계획표를 같이 짜자고 했으면 말로 끝내지 않는다. 아쉬운 과목 저녁이 바로 열린다.
          const again = /계획표 같이/.test(item.said?.say || '') && !finished(s)
          return btn(
            support ? '보충 수업을 듣게 한다' : again ? '저녁 시간표를 같이 짠다' : '밥을 마저 먹는다',
            () => {
              if (support) extraClass(s)
              note(
                s,
                '고' + (year(s) - 6) + ' ' + (month(s) === 7 ? 1 : 2) + '학기 성적표',
                T('평균 {평균}. {과목}을/를 제일 잘했다.', { 평균: gifted ? r.score + '점' : gradeText(grade), 과목: best.name }),
                'dinner',
              )
              done()
              if (again) seasonSheet(core.indexOf(worst))
            },
            'gold primary wide',
          )
        },
      )
  if (K.phone()) return termPage()
  const line = (name, v) => '<div class="ad-fact"><span>' + name + '</span><b>' + v + '</b></div>',
    aside = (text, way = '') => '<small' + (way ? ' class="' + way + '"' : '') + '>' + text + '</small>'
  // 등급은 숫자가 작아져야 오른 것이라 몇 등급 차이라고 적지 않고 지난 학기 등급을 나란히 적는다.
  const moved =
    gifted || was == null
      ? ''
      : gradeText(was) === gradeText(grade)
        ? aside('지난 학기와 같다')
        : aside(gradeText(was) + (grade < was ? '에서 올랐다' : '에서 떨어졌다'), grade < was ? 'up' : 'down')
  write(
    K.head('고' + (year(s) - 6) + ' ' + (month(s) === 7 ? 1 : 2) + '학기', '성적표가 나왔다') +
      '<div class="ad-facts">' +
      (gifted
        ? line('다섯 과목 평균', r.score + '점') + line('지금까지 모은 학점', s.credits + ' / 192')
        : line('이번 학기 평균 등급', gradeText(grade) + moved) +
          (now
            ? line('고1부터 지금까지 평균', gradeText(gradeNow(s)) + aside('수시 원서에 쓰는 내신'))
            : line('다섯 과목 평균 점수', r.score + '점'))) +
      line('제일 잘한 과목', best.name + ' ' + (gifted ? creditGrade(best) : best.score + '점')) +
      line('제일 아쉬운 과목', worst.name + ' ' + (gifted ? creditGrade(worst) : worst.score + '점')) +
      '</div>' +
      (gifted
        ? ''
        : K.small(
            (now ? '' : '등급은 1이 가장 좋고 5까지 있어요. 같은 과목을 듣는 아이들 가운데 몇 등인지로 정해요. ') +
              (now ? '다섯 과목 평균 점수는 ' + r.score + '점이에요. ' : '') +
              '졸업까지 192학점 가운데 ' +
              s.credits +
              '학점을 모았어요.',
          )) +
      (r.assessment
        ? K.small(
            '통합과학은 시험 두 번에 발표와 실험을 더한 점수예요. 발표 ' +
              r.assessment.oral +
              '점, 실험 ' +
              r.assessment.practical +
              '점(10점 만점)이었어요.',
          )
        : '') +
      (support
        ? noteBox(
            T(
              '점수나 출석이 모자란 수업이 있어요. 학교에 남아 보충 수업을 들으면 졸업에는 문제가 없어요. {아이}이/가 조금 피곤해져요.',
            ),
            'alert',
          )
        : '') +
      '<details><summary>과목별로 보기</summary>' +
      termTable(r) +
      '</details>' +
      words(),
  )
  // 휴대폰의 성적표. 평균 등급 하나를 크게 보고, 나머지는 눌러서 본다.
  function termPage() {
    const same = !gifted && was != null && gradeText(was) === gradeText(grade),
      way = gifted || was == null || same ? '' : grade < was ? 'up' : 'down',
      mark = (v) => (gifted ? creditGrade(v) : v.score + '점'),
      pair = (name, v) => '<div><i>' + name + '</i><b>' + v.name + '</b><span>' + mark(v) + '</span></div>'
    const means = gifted
      ? '<p>영재학교는 등수와 등급을 매기지 않아요. 과목마다 A+부터 학점을 줘요. 대학에 원서를 낼 때도 등급 대신 이 성적표를 내요.</p>'
      : '<p>등급은 같은 과목을 듣는 아이들 가운데 몇 등인지로 정해요. 1등급이 가장 좋고 5등급까지 있어요.</p>' +
        '<p>1학년 1학기부터 3학년 1학기까지의 평균 등급을 내신이라고 해요. 고3 9월에 내는 수시 원서에 이 내신을 써요.</p>'
    const all = () =>
      modal(
        '과목별 성적',
        '<div class="ad-means">' +
          termTable(r) +
          '<p>' +
          (gifted ? '' : '다섯 과목 평균 점수는 ' + r.score + '점이에요. ') +
          (now && !gifted ? '고1부터 지금까지 평균은 ' + gradeText(gradeNow(s)) + '이에요. ' : '') +
          '졸업까지 192학점 가운데 ' +
          s.credits +
          '학점을 모았어요.</p>' +
          (r.assessment
            ? '<p>통합과학은 시험 두 번에 발표와 실험을 더한 점수예요. 발표 ' + r.assessment.oral + '점, 실험 ' + r.assessment.practical + '점(10점 만점)이었어요.</p>'
            : '') +
          '<h3>무슨 뜻이에요?</h3>' +
          means +
          '</div>',
      )
    write(
      K.head('고' + (year(s) - 6) + ' ' + (month(s) === 7 ? 1 : 2) + '학기', '성적표가 나왔다') +
        '<div class="ad-mark">' +
        btn('과목별<br>성적', all, 'text small ad-ask-more') +
        '<i>' +
        (gifted ? '다섯 과목 평균' : '이번 학기 평균 등급') +
        '</i><strong>' +
        (gifted ? r.score + '<u>점</u>' : gradeText(grade).replace('등급', '<u>등급</u>')) +
        '</strong>' +
        (gifted || was == null
          ? gifted ? '' : '<em>1등급이 가장 좋고 5등급까지 있어요</em>'
          : '<em class="' + way + '">' + (same ? '지난 학기와 같아요' : '지난 학기 ' + gradeText(was) + (way === 'up' ? '에서 올랐어요' : '에서 떨어졌어요')) + '</em>') +
        '</div><div class="ad-pair">' +
        pair('제일 잘한 과목', best) +
        pair('제일 아쉬운 과목', worst) +
        '</div>' +
        (now && !gifted ? '<p class="ad-small" data-on="spare">고1부터 지금까지 평균은 ' + gradeText(gradeNow(s)) + '이에요. 수시 원서에 쓰는 내신이에요.</p>' : '') +
        (support
          ? noteBox(T('점수나 출석이 모자란 수업이 있어서 보충 수업을 들어야 해요. 들으면 졸업에는 문제가 없어요. {아이}이/가 조금 피곤해져요.'), 'alert')
          : '') +
        K.gist(
          (gifted ? '다섯 과목 평균 <b>' + r.score + '점</b>' : '이번 학기 평균 <b>' + gradeText(grade) + '</b>') +
            (way ? '<em class="' + way + '">' + (way === 'up' ? '지난 학기보다 올랐어요' : '지난 학기보다 떨어졌어요') + '</em>' : ''),
        ) +
        words(),
    )
  }
}
// 과목 칸의 작은 글. 국어, 수학, 탐구는 백분위를 적고, 절대평가인 영어와 한국사에는 백분위가 없다.
// 반올림한 백분위가 윗 등급의 숫자로 넘어가면 바로 아래 숫자로 적는다. 2등급 옆에 96이 적히면 잘못 찍힌 것처럼 보인다.
const pctTops = [99, 95, 88, 76, 59, 39, 22, 10, 3]
const pctCell = (exam, k) => (k === 2 || k === 5 ? '절대<wbr>평가' : '백분위 ' + Math.min(pctTops[exam.scores[k].grade - 1], Math.round(pctPart(exam, k))))
// 줄이 바뀔 때 ‘백분위’와 숫자가 떨어지지 않게 붙인다.
const tight = (words) => words.replace(' ', '\u00a0')
// 평균 백분위 한 줄과, 그 성적으로 정시에 어디쯤인지. 칸을 가르는 숫자는 냉장고 배치표(outlook.js 의 rungs)와 같다.
// short 는 휴대폰의 고르는 장 위에 놓는 한 토막이다.
const tierWords = (s, pct, short = false) => {
  const at = rungOf(levelOfPct(pct)),
    words = [
      ['전문대나 해마다 자리가 남는 지방 대학에 낼 수 있어요', '전문대나 지방 대학'],
      ['지방 대학에 낼 만해요', '지방 대학'],
      ['서울 밖 수도권 대학에 낼 만해요', '서울 밖 수도권 대학'],
      ['수도권 대학이나 지방 국립대에 낼 만해요', '수도권이나 지방 국립대'],
      pct < 82 ? ['서울에 있는 대학도 몇 곳은 낼 만해요', '서울에 있는 대학 몇 곳'] : ['서울에 있는 대학에 낼 만해요', '서울에 있는 대학'],
      ['서울 상위 대학에 낼 만해요', '서울 상위 대학'],
      pct < 97 ? ['서울 최상위 대학에도 낼 만해요', '서울 최상위 대학'] : ['의대도 노려 볼 만해요', '의대까지'],
    ][at]
  return short ? words[1] : '정시로는 ' + words[0] + '.'
}
const averageLine = (s, pct) => {
  const mine = pctText(pct)
  return (
    '국어, 수학, 탐구 평균은 <b>' +
    tight(mine) +
    '</b>' +
    particle(mine, '이에요/예요') +
    '. ' +
    tierWords(s, pct) +
    (mainTrack(s) === 3 ? ' 실기로 뽑는 학과는 실기 점수도 들어가요.' : '')
  )
}
// ── 휴대폰의 모의고사와 수능 성적표 ──
// 여섯 과목은 등급만 한 줄로 세우고, 국어, 수학, 탐구의 평균 백분위 하나를 크게 놓는다. 과목마다의 백분위는 눌러서 본다.
const gradeRow = (exam, last) =>
  '<div class="ad-grades">' +
  exam.scores
    .map((v, k) => {
      const old = last?.scores[k].grade,
        way = !old || old === v.grade ? '' : v.grade < old ? 'up' : 'down'
      return '<div class="g' + Math.min(v.grade, 5) + '"><span>' + v.name.replace('통합', '') + '</span><b>' + v.grade + '</b>' + (way ? '<em class="' + way + '">' + (way === 'up' ? '▲' : '▼') + '</em>' : '') + '</div>'
    })
    .join('') +
  '</div>'
const averageMark = (s, pct, last, when, more) => {
  const gap = last ? pct - pctNow(last) : 0,
    same = last && pctText(pct) === pctText(pctNow(last)),
    way = !last || same ? '' : gap > 0 ? 'up' : 'down'
  return (
    '<div class="ad-mark">' +
    btn('과목별<br>성적', more, 'text small ad-ask-more') +
    '<i>국어, 수학, 탐구 평균</i><strong><u>백분위</u> ' +
    pctText(pct).replace('백분위 ', '').replace(' 이상', '<u> 이상</u>') +
    '</strong>' +
    (last ? '<em class="' + way + '">' + (same ? when + '과 같아요' : when + ' ' + pctText(pctNow(last)) + (way === 'up' ? '에서 올랐어요' : '에서 떨어졌어요')) + '</em>' : '<em>' + pctMeaning(pct).replace(/^.*?100명 가운데 /, '100명 가운데 ').replace('는 뜻이에요', '는 뜻') + '</em>') +
    '<p>정시로 낼 만한 곳은 <b>' +
    tierWords(s, pct, true) +
    '</b></p></div>'
  )
}
const pctTable = (exam, last) =>
  '<table><thead><tr><th>과목</th><th>등급</th><th>백분위</th>' +
  (last ? '<th>지난번</th>' : '') +
  '</tr></thead><tbody>' +
  exam.scores
    .map((v, k) => '<tr><td>' + v.name + '</td><td>' + v.grade + '</td><td>' + (k === 2 || k === 5 ? '없음' : pctCell(exam, k).replace('백분위 ', '')) + '</td>' + (last ? '<td>' + last.scores[k].grade + '등급</td>' : '') + '</tr>')
    .join('') +
  '</tbody></table><small>영어와 한국사는 점수로만 등급을 정해서(절대평가) 백분위가 없어요.</small>'
const pctHelp = (pct) =>
  '<p>모의고사와 수능 등급은 1등급이 가장 좋고 9등급까지 있어요.</p><p>' +
  pctMeaning(pct) +
  '</p><p>1월에 내는 정시 원서는 수능 백분위로 대학을 골라요. 대학마다 작년에 붙은 백분위가 있어서, 우리 평균과 견주면 낼 만한 곳을 어림할 수 있어요.</p>'
const thenLine = (exam, pct) => {
  const then = pctText(pctNow(exam))
  return '그때 평균' + (then === pctText(pct) ? '도 ' : '은 ') + tight(then) + particle(then, '이었어요/였어요') + '.'
}
const pctMeaning = (pct) => {
  const n = String(Math.min(99, Math.round(pct)))
  return tight('백분위 ' + n) + particle(n, '은/는') + ' 전국 수험생 100명 가운데 ' + n + '명보다 잘했다는 뜻이에요.'
}
function mockView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T
  // 고3의 6월과 8월 모의고사도 전날 밤에 목표를 걸고, 목표가 걸린 과목을 마지막에 뒤집는다(examday.js).
  if (year(s) === 9 && examAims.ask(item)) return
  const t = mockTest(s),
    last = s.mock.at(-2) || (year(s) >= 10 ? s.lastExam : null)
  save()
  if (year(s) < 9) return done()
  if (year(s) === 9 && examAims.flip(item, t)) return
  const r = roadmap(s),
    target = t.scores.slice(0, 5).reduce((w, v, i) => (v.grade > t.scores[w].grade ? i : w), 0),
    name = t.scores[target].name
  // 올랐는지 떨어졌는지는 화면에 적히는 국어, 수학, 탐구 평균 백분위로 말한다. 셋 안쪽으로 움직인 것은 그대로라고 본다.
  const pct = pctNow(t),
    gap = last ? pct - pctNow(last) : 0,
    first = month(s) === 6,
    again = year(s) >= 10
  show(
    K.mood(item, {
      place: 'paper',
      who: 'family',
      face: gap <= -3 ? 'quiet' : gap >= 3 ? 'proud' : 'home',
      tone: 'listen',
    }),
    T('{이름}'),
    T(
      again && first && s.repeatMode >= 2
        ? '“감독 선생님이 우리 담임이라 좀 웃겼어.” 이번 모의고사는 학원 강의실에서 봤다. 그래도 아는 얼굴이 많아서 작년보다는 덜 떨었다니 다행이다.'
        : again && first
          ? '“작년 얘기 하기 없기.” {아이}이/가 성적표를 엎어 놓고 말했다. 그러겠다고는 했는데 작년 이맘때 점수가 자꾸 생각났다.'
          : first
            ? '“이번엔 재수생들도 같이 본 거래.” {아이}이/가 종이를 내밀었다. {짝}이/가 “그럼 원래는 이것보다 잘한 거네” 하고 편을 들어 줬다.'
            : gap >= 3
              ? '“나 6월보다 올랐어.” {아이}이/가 먼저 말했다. 묻기 전에 말하는 건 오랜만이다.'
              : gap <= -3
                ? '“이거 진짜 수능 아니잖아.” {아이}이/가 말했다. 맞는 말이긴 한데, 진짜 수능이 세 달도 안 남아서 걱정이다.'
                : '“거의 그대로네.” “그대로면 잘한 거지.” 그렇게 말은 했지만 여름 내내 고생한 걸 생각하면 아쉬웠다.',
    ),
    '',
    K.stay(item),
  )
  const tiles = t.scores
    .map((v, k) => {
      const old = last?.scores[k].grade
      return (
        '<div class="ad-tile open g' +
        Math.min(v.grade, 5) +
        '"><span>' +
        v.name.replace('통합', '통합<wbr>') +
        '</span><b>' +
        v.grade +
        '</b><i>등급</i><small>' +
        pctCell(t, k) +
        '</small>' +
        (old && old !== v.grade
          ? '<em class="' + (v.grade < old ? 'up' : 'down') + '">' + (v.grade < old ? '▲' : '▼') + '</em>'
          : '') +
        '</div>'
      )
    })
    .join('')
  const options = admitLines.mock[!first ? 'august' : again ? 'again' : 'june'].map((v) => ({
    ...v,
    say: T(v.say, { 과목: name }),
    then: T(v.then, { 과목: name }),
    fx: v.fx.replace('{과목}', skills[target]),
  }))
  const words = () =>
    K.words(item, 'mock', options, () =>
      btn(
        first ? '여름방학 공부를 준비한다' : '성적표를 서랍에 넣는다',
        () => {
          if (s.plan) s.plan.subject = target
          done()
        },
        'gold primary wide',
      ),
    )
  if (K.phone())
    return write(
      K.head(month(s) + '월 모의고사 등급', again && s.repeatMode === 3 ? '학원에서 문자로 온 성적' : '집에 와서 채점했다') +
        gradeRow(t, last, true) +
        averageMark(s, pct, last, last && (again && first ? '작년 수능' : (((last.turn + 2) % 12) + 1) + '월'), () =>
          modal(
            month(s) + '월 모의고사',
            '<div class="ad-means">' + pctTable(t, last) + '<p>' + ['시험이 쉬웠대요.', '시험 난이도는 평소와 비슷했대요.', '시험이 어려웠대요.'][t.type] + ' 우리는 지금 ' + r.hint + '</p><h3>무슨 뜻이에요?</h3>' + pctHelp(pct) + '</div>',
          ),
        ) +
        K.gist('평균 <b>' + tight(pctText(pct)) + '</b><em>' + tierWords(s, pct, true) + '</em>') +
        words(),
    )
  write(
    K.head(
      month(s) + '월 모의고사',
      again && s.repeatMode === 3 ? '학원에서 성적이 문자로 왔다' : '집에 와서 채점해 봤다',
    ) +
      '<div class="ad-tiles line">' +
      tiles +
      '</div>' +
      K.small(
        ['시험이 쉬웠대요.', '시험 난이도는 평소와 비슷했대요.', '시험이 어려웠대요.'][t.type] +
          ' 입시 사이트에 답을 넣어 봤어요. ' +
          averageLine(s, pct) +
          (last
            ? (/[▲▼]/.test(tiles) ? ' 화살표는 ' : ' 등급은 ') +
              (again && first ? '작년 수능' : '지난번') +
              (/[▲▼]/.test(tiles) ? '과 비교한 거예요. ' : '과 같아요. ') +
              thenLine(last, pct)
            : '') +
          (first && !again && item.said?.say !== options[2].say
            ? ''
            : ' 지금은 ' + r.hint),
      ) +
      (last ? '' : K.small(pctMeaning(pct) + ' 모의고사와 수능 등급은 1이 가장 좋고 9까지 있어요.')) +
      words(),
  )
}
// 5월. 추천은 내신 평균이 2.0등급 안에 들 때 한 대학만 받을 수 있다.
function recommendView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    mine = gradeNow(s),
    line = gradeText(recommendGrade),
    open = colleges.filter((c) => c.recommended),
    // 특목고와 자사고에서는 못 쓰는 추천이 있다(highs.js 의 highBars). 막힌 까닭은 아래에 한 번만 적는다.
    cards = open.filter((c) => !highBars(s, c)),
    barred = [...new Set(open.map((c) => highBars(s, c)).filter(Boolean))],
    able = canBeRecommended(s) && cards.length > 0,
    // 추천은 받아도 세 곳 다 합격선이 한참 높은 집
    steep = able && cards.every((c) => K.plan(c, false).real[0] === '무리'),
    // 2.04등급도 한 자리로 적으면 2.0등급이라, 문턱을 아깝게 못 넘은 집에는 두 자리로 적는다.
    ours = !canBeRecommended(s) && gradeText(mine) === line ? (Math.ceil(mine * 100) / 100).toFixed(2) + '등급' : gradeText(mine)
  show(
    { place: 'counsel', who: 'teacherMe', tone: able && !steep ? 'smile' : 'listen' },
    '담임 선생님',
    T(
      able
        ? steep
          ? '“{아이}이/가 추천을 받을 수는 있어요. 그런데 추천으로 뽑는 대학은 합격선이 아주 높아서, 지금 성적으로는 다 어려워요. 그래도 한 곳 써 보실래요?” 이번 주까지 정하면 된다고 하셨다.'
          : '“{아이}이/가 추천을 받을 수 있어요. 대학은 한 곳만요. 이번 주까지 정해 주세요.” 며칠 안 남아서 그 자리에서 후보부터 봤다.'
        : !cards.length
          ? '“우리 학교는 추천 전형으로 쓸 수 있는 대학이 없어요. 학생부랑 면접으로 뽑는 종합 전형을 준비하시면 돼요.” 대신 {아이}이/가 1학년 때부터 한 연구를 어떻게 적을지 선생님이 하나씩 짚어 주셨다.'
          : '“추천을 받기에는 성적이 ' + (mine - recommendGrade > 0.3 ? '' : '조금 ') + '모자라네요. 다른 길도 많아요.” 아쉬웠지만 선생님이 다른 전형 안내지를 챙겨 주셔서 받아 왔다.',
    ),
    '',
    K.stay(item),
  )
  const accept = (c) => {
    if (!s.recommendations.includes(c.school)) s.recommendations.push(c.school)
    K.finish(
      T('{대학} 추천을 받았다', { 대학: c.school }),
      T('선생님이 이름 옆에 도장을 찍어 주셨다. {아이}은/는 좋아서 사진부터 찍었다. 원서는 9월에 낼지 말지 정하면 된다.'),
      '열정+3 신뢰+1',
      { place: 'counsel', who: 'teacher', face: 'proud' },
    )
  }
  const whyOf = (c) => (s.goal?.id === c.id || s.goal?.near === c.id ? ['{아이}이/가 고1 때부터 가고 싶어 한 곳이에요.', 'own'] : [K.placeLine(c), ''])
  if (K.phone() && able)
    return write(
      K.head('고3 5월, 학교 추천 신청', '한 대학만 고를 수 있어요') +
        noteBox('내신 평균이 ' + line + ' 안에 들면 학교가 추천해 줘요(학교장 추천). 우리 평균은 <b>' + ours + '</b>이에요. 추천을 안 받은 곳은 9월에 수시 원서를 못 내요.', 'tip') +
        K.deck(
          item,
          'recommend',
          cards.map((c) => ({
            html: K.bigCard(c, false, { why: whyOf(c), feel: K.feel(c, false) }),
            cls: K.plan(c, false).fit[1],
            run: () => accept(c),
          })),
          { go: '여기 추천을 받는다' },
        ) +
        '<div data-on="pick">' +
        btn('이번엔 신청하지 않는다', () => done(), 'pale wide') +
        '</div>' +
        barred
          .map((why) => '<p class="ad-small">' + open.filter((c) => highBars(s, c) === why).map((c) => c.title).join(', ') + ' 추천은 받을 수 없어요. ' + why + '.</p>')
          .join(''),
    )
  write(
    K.head('고3 5월, 학교 추천 신청', able ? '한 대학만 고를 수 있어요' : '이번에는 받지 못해요') +
      noteBox(
        !cards.length
          ? barred.join('. ') + '.'
          : '내신(학교 성적) 평균이 ' + line + ' 안에 들면 학교가 추천해 줘요(학교장 추천). 우리 평균은 <b>' + ours + '</b>이에요.' + (able ? ' 추천을 안 받은 곳은 9월에 수시 원서를 못 내요.' : ' 등급은 1에 가까울수록 좋아요.'),
        able ? 'tip' : 'alert',
      ) +
      (able
        ? (K.known()
            ? K.small(K.meaning(cards, false))
            : K.small('소문으로 들은 합격선이에요. 지금 ‘적정’이라고 나와도 9월에는 ‘소신’일 수 있어요.')) +
          '<div class="ad-offers">' +
          cards
            .map((c) =>
              K.offerCard(
                c,
                false,
                {
                  why: whyOf(c),
                  feel: K.feel(c, false),
                  short: true,
                },
                () => accept(c),
              ),
            )
            .join('') +
          '</div>' +
          barred
            .map((why) => K.small(open.filter((c) => highBars(s, c) === why).map((c) => c.title).join(', ') + ' 추천은 받을 수 없어요. ' + why + '.'))
            .join('')
        : K.small((cards.length ? '내신으로 뽑는 다른 대학과 학교생활 기록을 보는 대학, 정시는' : '학교생활 기록을 보는 대학과 정시는') + ' 그대로 쓸 수 있어요.')) +
      (able
        ? btn('이번엔 신청하지 않는다', () => done(), 'pale wide')
        : K.foot(btn('알겠습니다, 하고 나온다', () => done(), 'gold primary wide'))),
  )
}
function applyView() {
  applicationDesk(false)
}
function regularView() {
  // 전문대 수시도 하나라도 붙으면 그해 정시는 쓸 수 없다.
  if (s.offers.length || !s.sat || juniorWon(s)) return done()
  applicationDesk(true)
}
// 수시는 봉투 여섯 장, 정시는 군마다 한 장. 고른 것은 s.picks 와 s.regular 에 바로 남는다.
function applicationDesk(regular) {
  const K = admitKit,
    T = K.T,
    item = s.queue[0],
    d = datesFor(s),
    again = year(s) >= 10
  const entries = s[regular ? 'regular' : 'picks'],
    groups = ['가', '나', '다'],
    order = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'],
    rumorLine = '소문으로 들은 합격선이라 ‘적정’이라고 나와도 ‘소신’일 수 있어요.',
    fromWhom = [
      '{아이}이/가 고름',
      '{짝}이/가 권함',
      '담임이 권함',
      '최 실장이 권함',
      '{이웃}네가 권함',
      '할머니가 권함',
      '내가 고름',
    ]
  // 한 군에 두 장이 들어가 있으면 앞의 것만 남긴다. 그대로 두면 낼 수가 없다.
  if (regular)
    entries.splice(
      0,
      9,
      ...groups.flatMap((g) => entries.filter((id) => colleges[id].group === g).slice(0, 1)),
    )
  // 봉투 여섯 장의 자리. null 은 아직 안 고른 봉투, -1 은 비워 두기로 한 봉투다. 낸 것은 늘 s.picks 가 정한다.
  const filled = (v) => v != null && v >= 0
  const seats = regular ? [] : (item.slots ??= Array.from({ length: 6 }, () => null))
  if (!regular) {
    seats.forEach((v, i) => filled(v) && !entries.includes(v) && (seats[i] = null))
    for (const id of entries)
      if (!seats.includes(id)) seats[seats.indexOf(seats.includes(null) ? null : -1)] = id
  }
  const fee = regular ? 4 : 5,
    cost = fee * entries.length
  const talk = currentApplicationTalk(s, regular),
    kid = childCard(s, regular)
  const has = (id) => entries.includes(id)
  const still = (step, more = {}) => {
    Object.assign(item, { step, still: true }, more)
    render()
  }
  // 재수하는 해에는 작년에 들은 말이 다시 나오지 않게 한 칸씩 민다.
  const tone = (key, list) =>
    list[(Math.floor(roll(s, '봉투 앞 말' + key, 0) * list.length) + (again ? 1 : 0)) % list.length]
  // 봉투를 놓은 사람의 말을 듣는 동안 멈춰 둔 다음 걸음
  let heard = null
  item.step ??= kid && !talk ? 'table' : 'spread'
  return { table, spread, desk, find, sixth, seventh, send, pick, watch, swap, rates }[item.step]()

  // 봉투 한 장에 넣는다. -1 이면 비워 둔다.
  function put(i, id, by = i) {
    seats[i] = id
    entries.splice(0, 9, ...seats.filter(filled))
    item.fresh = filled(id) ? id : null
    if (filled(id)) (item.by ??= {})[id] = by
    K.hear(filled(id) ? 'letter' : 'page')
  }
  // 봉투 한 장을 바꾸면 여섯 장을 펴 놓은 자리로 돌아간다. 내 손으로 고른 곳은 따로 적어 둔다.
  function seal(i, id, by) {
    item.held = [...(item.held || []).filter((v) => v !== seats[i] && v !== id), ...(filled(id) ? [id] : [])]
    put(i, id, by)
    settle()
  }
  function settle() {
    K.go(item, 'spread', { at: null, redo: false, more: false })
  }
  function levelOf(id) {
    const c = colleges[id],
      { delta, level } = fitAt(s, c, regular),
      now = regular || !level ? null : fitThisYear(s, c, delta, floorRoom(c, s.mock.at(-1)))
    // 봉투에 적힌 이름표와 같은 셈이라야 담임이 ‘안정’이라고 권한 곳에 ‘적정’이 붙지 않는다.
    return now ? Math.max(1, now.level) : level
  }

  // 식탁 위의 봉투. 식구와 전화 너머의 사람들이 한 장씩 얹고, 다 찬 다음에 마음에 안 드는 것만 바꾼다.
  function spread() {
    const all = regular ? 3 : 6
    item.laid ??= 0
    if (!regular && !seats.includes(null)) item.laid = all
    const laying = item.laid < all,
      full = laying ? null : verdict()
    show(
      item.trust
        ? { place: 'kitchenNight', who: 'me', face: 'uneasy', caller: advisor(), tone: 'listen' }
        : {
            place: 'kitchenNight',
            who: 'family',
            speaker: full?.who || 'child',
            face: full?.face || 'home',
            tone: 'listen',
          },
      T(item.trust ? advisor().name : full?.who === 'partner' ? '{짝}' : '{이름}'),
      T(
        full
          ? full.line
          : item.trust
            ? '“네, 제가 한번 짜 볼게요. 끊지 말고 계세요.” 자판 두드리는 소리가 들렸다.'
            : regular
              ? '원서 세 장을 식탁에 폈다. {아이}이/가 수능 성적표를 그 옆에 놓았다.'
              : '원서 봉투 여섯 장을 식탁에 폈다. 다들 한마디씩 하고 싶은지 전화까지 온다.',
      ),
      '',
      K.stay(item),
    )
    K.music(regular ? 'winter' : 'autumn')
    // 휴대폰에서는 봉투를 놓는 사람의 말이 그림 아래 말칸에 나오고, 다 놓이면 봉투 → 이렇게 내면 어떨지 두 장으로 본다.
    if (K.phone()) {
      write(
        K.head(regular ? '1월, 정시 원서' : '9월, 수시 원서', regular ? '원서 세 장' : '원서 여섯 장', laying ? 'solo' : 'low', { help: laying ? '' : helpBody() }) +
          '<div class="ad-envs ad-lay" id="ad-lay">' +
          envelopes(regular ? slots(-1) : seatRow(-1), laying ? null : change, true) +
          '</div>' +
          (laying
            ? layFoot()
            : '<p class="ad-small" data-on="spare">바꾸고 싶은 봉투를 누르면 다른 곳을 볼 수 있어요.</p>' +
              '<div data-cut="1" data-open="이렇게 내면 어떨까?">' +
              '<p class="ad-mix">' +
              mixLine() +
              '</p>' +
              carried() +
              worry() +
              '<p class="ad-small">' +
              (regular
                ? '정시는 가군, 나군, 다군에 한 장씩, 세 장까지 내요.'
                : '<b>수시에 한 곳이라도 붙으면, 거기에 안 가더라도 정시는 쓸 수 없어요.</b>') +
              (K.known() ? '' : ' ' + rumorLine) +
              '</p></div>' +
              K.foot(btn(!entries.length ? '한 장도 안 쓰고 넘어간다' : '이대로 정한다', gather, 'gold primary wide')) +
              (item.trust && !askButton()
                ? ''
                : K.links([item.trust ? '' : btn(entries.length ? '담임께 다시 짜 달라고 한다' : '담임께 맡긴다', entrust, 'text'), askButton()], 'pick'))),
      )
      item.fresh = null
      if (laying) lay(all)
      return
    }
    write(
      K.head(regular ? '1월, 정시 원서' : K.span(d.apply), regular ? '원서 세 장' : '원서 여섯 장') +
        '<div class="ad-envs ad-lay" id="ad-lay">' +
        envelopes(regular ? slots(-1) : seatRow(-1), laying ? null : change, true) +
        '</div>' +
        (laying
          ? '<div class="ad-heard" id="ad-heard"></div>' +
            layFoot()
          : '<p class="ad-mix">' +
            mixLine() +
            '</p>' +
            carried() +
            worry() +
            K.small(
              (regular
                ? '정시는 가군, 나군, 다군에 한 장씩, 세 장까지 내요. '
                : '<b>수시에 한 곳이라도 붙으면, 거기에 안 가더라도 정시는 쓸 수 없어요.</b> ') +
                (K.known() ? '' : rumorLine + ' ') +
                '마음에 안 드는 봉투만 눌러서 바꿔요.',
            ) +
            K.foot(
              btn(
                !entries.length ? '한 장도 안 쓰고 넘어간다' : '이대로 정한다',
                gather,
                'gold primary wide',
              ),
            ) +
            '<div class="ad-tail"><div class="ad-tiny">' +
            (item.trust ? '' : btn('담임 선생님께 맡긴다', entrust, 'text')) +
            askButton() +
            '</div>' +
            help() +
            '</div>'),
    )
    item.fresh = null
    if (laying) lay(all)
  }
  function change(i) {
    item.trust = false
    regular
      ? K.go(item, 'pick', { g: i, more: false, redo: true })
      : K.go(item, 'desk', { at: i, redo: true, look: 'all', open: '' })
  }
  // 누가 한마디 하면서 놓은 봉투는 그 말을 읽고 눌러야 다음 봉투가 놓인다.
  function layFoot() {
    const next = (rush) => () => {
      const go = heard
      heard = null
      if (rush) item.rush = true
      if (rush) $('ad-foot').remove()
      else if (go) $('ad-foot').querySelector('button').disabled = true
      go?.()
    }
    return K.foot(btn('확인', next(false), 'gold primary wide', true) + btn('한꺼번에 편다', next(true), 'text wide'))
  }
  // 봉투가 한 장씩 날아와 놓인다. 화면을 통째로 다시 그리지 않고 봉투와 말풍선만 바꾼다.
  function lay(all) {
    const step = () => {
      const box = $('ad-lay')
      if (!box?.isConnected || s.queue[0] !== item) return
      if ($('pop').open) return void setTimeout(step, 400)
      if (item.laid >= all) {
        Object.assign(item, { deal: null, rush: false, still: true })
        save()
        return render()
      }
      const said = handOver(item.laid++)
      box.innerHTML = envelopes(regular ? slots(-1) : seatRow(-1), null, true)
      item.fresh = null
      if (said && $('ad-heard')) $('ad-heard').innerHTML = K.bubble(said.who, said.line)
      else if (said) voice(said)
      if (K.phone()) K.arrange()
      const button = $('ad-foot')?.querySelector('button')
      if (!said || item.rush || !button) return void setTimeout(step, K.still() || item.rush ? 90 : 120)
      heard = step
      button.disabled = false
    }
    setTimeout(step, K.still() || item.rush ? 90 : 650)
  }
  // 휴대폰에서는 봉투를 놓는 사람이 그림에도 나온다. 식구는 식탁에, 나머지는 전화 너머에 있다.
  function voice({ who, line }) {
    const names = { child: '{이름}', partner: '{짝}', teacher: advisor().name, choi: '최 실장', moms: '{이웃} 엄마', grandma: '할머니' }
    $('caption').innerHTML = '<div class="capHead">' + T(names[who] || who) + '</div><div class="ad-line2">' + T(line) + '</div>'
    setScene(
      s,
      /child|partner/.test(who)
        ? { place: 'kitchenNight', who: 'family', speaker: who, face: 'home', tone: 'smile' }
        : { place: 'kitchenNight', who: 'me', face: 'uneasy', caller: who === 'teacher' ? advisor() : T(names[who]), tone: 'listen' },
    )
  }
  // 이 자리에 봉투를 얹는 사람과 그때 하는 짧은 말. 넣을 만한 곳이 없으면 빈 봉투로 둔다.
  function handOver(i) {
    if (regular) {
      const g = groups[i]
      if (entries.some((id) => colleges[id].group === g)) return null
      const { teacher, list } = three(g),
        wish = list.find((c) => c.id === talk?.id && !talk.turnedDown),
        dream = i === 2 && list.find((c) => c.field === mainTrack(s) && c !== teacher && levelOf(c.id) > 0),
        c = item.trust ? wish || teacher : wish || dream || teacher
      if (!c || !levelOf(c.id)) return null
      entries.push(c.id)
      item.fresh = c.id
      const own = c === wish || c === dream
      ;(item.by ??= {})[c.id] = own ? 0 : 2
      K.hear('letter')
      return own
        ? { who: 'child', line: c === wish ? '“여기는 내가 말한 데.”' : '“한 장은 여기 써 보고 싶어.”' }
        : { who: 'teacher', line: teacherSays(c.id) }
    }
    if (seats[i] != null) return null
    if (item.deal) {
      const id = item.deal.shift()
      put(i, id ?? -1, 2)
      return id == null ? null : { who: 'teacher', line: teacherSays(id) }
    }
    // 다 모자란 집에 여섯 장을 다 권하는 사람은 최 실장뿐이다.
    const c = i > 3 ? offers(i).find((v) => levelOf(v.id)) : offers(i)[0]
    if (!c) {
      put(i, -1)
      return null
    }
    put(i, c.id)
    const level = levelOf(c.id),
      // 원서를 두 해 쓰는 집에서 같은 사람이 같은 말만 하지 않게 한다.
      any = (lines) => lines[(Math.floor(roll(s, '봉투 말' + i, 0) * lines.length) + year(s)) % lines.length]
    return [
      {
        who: 'child',
        line: talk?.turnedDown
          ? '“그럼 이거라도 넣어 줘.”'
          : talk
            ? '“다 들었지? 그럼 넣는다?”'
            : '“나는 여기.”',
      },
      {
        who: 'partner',
        line: any(
          offerCosts(s, c).local
            ? ['“한 장은 집에서 다닐 데로 하자.”', '“여기면 가까워서 아침은 먹고 다니겠다.”']
            : c.free
              ? ['“여기는 등록금이 0원이래. 두 번 확인했어.”']
              : c.national
                ? ['“여기는 국립이라 등록금이 반이래.”', '“방은 내가 알아볼게. 여기도 한 장.”']
                : ['“방은 내가 알아볼게. 여기도 한 장.”', '“기숙사가 있대. 붙으면 넣어 볼 수 있대.”'],
        ),
      },
      { who: 'teacher', line: teacherSays(c.id) },
      {
        who: 'choi',
        line: any(
          level < 2
            ? [
                '“한 장은 질러 보셔야죠.”',
                again
                  ? '“재수했는데 한 장은 높여 쓰셔야죠.”'
                  : '“{이웃}도 여기 쓴대요. 어머, 이건 못 들은 걸로 하세요.”',
              ]
            : ['“이 성적이면 여기는 충분히 쓰셔도 돼요.”'],
        ),
      },
      {
        who: 'moms',
        line: any(
          c.kind === '논술'
            ? [
                '“거기 논술은 사람이 별로 없대.”',
                '“거기 논술은 절반이 시험 보러 안 온대. 앉아만 있어도 된대.”',
              ]
            : ['“올해는 거기 쓰는 사람이 없대.”', '“이거 나만 아는 건데, 올해 거기 쓰는 사람이 없대.”'],
        ),
      },
      {
        who: 'grandma',
        line: any([
          '“거기 학교 밥이 맛있다더라.”',
          '“이름이 좋네. 나는 거기가 좋다.”',
          '“거기는 텔레비전에 나온 데 아니냐.”',
        ]),
      },
    ][i]
  }
  // ‘될 것 같다’는 말은 안정일 때만 한다.
  function teacherSays(id) {
    const level = levelOf(id),
      // 고3 봄과 여름에 겪은 큰일을 담임이 한 번 짚는다(senior.js).
      told = regular || again || item.told ? '' : seniorYear.teacher(s, colleges[id])
    if (told) {
      item.told = true
      return T(told)
    }
    const n = ((item.teach ??= {})[level] = (item.teach[level] ?? -1) + 1)
    if (colleges[id].recommended && !regular)
      return level > 1
        ? '“5월에 추천받아 둔 데예요. 이건 꼭 넣으세요.”'
        : '“5월에 추천받은 데인데, 지금 보니 좀 높네요.”'
    return [
      ['“솔직히 지금 성적으로는 다 어려워요. 그나마 여기요.”', '“여기도 어렵긴 한데 그나마 나아요.”'],
      ['“조금 모자라는데 한 장쯤은 써 볼 만해요.”', '“여기도 조금 높아요. 그래도 한번 써 보죠.”'],
      ['“여기는 해 볼 만해요.”', '“여기도 작년 합격선이랑 비슷해요.”'],
      ['“여기는 될 것 같아요. 하나는 안정으로 깔아 두세요.”', '“여기도 넉넉해요. 이런 데가 한 장은 있어야 해요.”'],
    ][level][n % 2]
  }
  function advisor() {
    return again && s.repeatMode >= 2
      ? { name: '학원 담임 선생님', role: 'teacherM' }
      : { name: again ? '작년 담임 선생님' : '담임 선생님', role: 'teacher' }
  }
  // 다 펴 놓고 나면 식구 가운데 한 사람이 눈에 띄는 것을 말한다.
  function verdict() {
    const cold = entries.filter((id) => /별로|굳이/.test(K.feel(colleges[id], regular)[1])).length,
      safe = entries.some((id) => levelOf(id) === 3)
    const left = 6 - entries.length
    if (item.trust)
      return {
        line: (
          (kid && has(kid.id) && !talk?.turnedDown
            ? '“{아이}이/가 말한 데는 제가 안 뺐어요.” '
            : '“이 정도면 저도 오늘 잠은 잘 것 같아요.” ') +
          (left && !regular
            ? // 담임은 정시로 갈 데보다 낮은 곳을 안 쓴다(school.js 의 wasteful). 빈 봉투가 왜 남았는지 말해 준다.
              '“' +
              K.count[left] +
              ' 장은 비웠어요. ' +
              (seniorYear.letters(s) < 6 ? '{아이}이/가 네 장만 쓰겠다고 했다면서요.”' : winterFloor(s) ? '더 낮은 데를 써서 붙으면 정시를 못 쓰는데, 수능으로는 그보다 높은 데를 갈 만해요.”' : '지금 성적으로 써 볼 만한 데가 더 없어요.”')
            : '담임 선생님이 학교 이름을 하나씩 불러 줬다. {아이}이/가 옆에서 받아 적었다.')
        ).replace('” “', ' '),
      }
    if (!entries.length)
      return { face: 'quiet', line: '“그냥 한 장도 내지 말자.” {아이}이/가 봉투를 한쪽으로 밀었다.' }
    if (!safe)
      return {
        who: 'partner',
        face: 'uneasy',
        line:
          entries.length > 1
            ? '“안정이 한 장도 없네.” {짝}이/가 봉투를 하나씩 보더니 이래도 되냐고 물었다. 나도 조마조마하다.'
            : '“이거 한 장이 다야?” {짝}이/가 여기 떨어지면 어떡하냐고 걱정했다.',
      }
    // 지원자가 많은 해에 위태롭게 섞었으면 {짝}이 먼저 안다.
    if (!regular && tideNews(s) > 0 && risk().none > 0.18)
      return {
        who: 'partner',
        face: 'uneasy',
        line: '“올해는 합격선이 오른다는데 이걸로 돼?” {짝}이/가 봉투를 다시 넘겨 봤다. 안정을 한 장 더 넣자고 하는데 {아이} 눈치가 보인다.',
      }
    if (cold > 1)
      return {
        face: 'sulky',
        line:
          '“여기 붙으면 {나}이/가 다녀.” {아이}이/가 봉투 ' +
          K.count[cold] +
          ' 장을 내 쪽으로 밀었다. 정말 가기 싫은 모양이다.',
      }
    return {
      face: 'home',
      line:
        (regular ? '“세 장은 금방이네.”' : '“이게 다 합쳐서 ' + cost + '만 원이야?”') +
        ' {아이}이/가 봉투를 모아서 한쪽에 챙겨 놓았다.',
    }
  }
  // 이렇게 섞으면 몇 곳쯤 붙고, 다 떨어지는 집이 얼마나 되나(school.js 의 riskIn). 소문만 들은 집은 봉투에 적힌 이름만 믿고 어림한다.
  function risk() {
    return riskIn(
      s,
      entries.map((id) => {
        const c = colleges[id],
          p = K.plan(c, regular)
        return [c, p.know ? p.delta : deltaIn(c, K.fits.indexOf(p.gap), regular), p.room]
      }),
      regular,
    )
  }
  function worry() {
    if (!entries.length) return ''
    const { none, many } = risk(),
      fall = limit(Math.round(none * 10), 0, 9),
      news = regular ? 0 : tideNews(s),
      name = (id) => colleges[id].school,
      quiet = entries.filter((id) => !regular && levelOf(id) > 1 && quietAt(s, colleges[id])),
      tight = entries.filter((id) => { const p = K.plan(colleges[id], regular); return p.floor != null && p.room < 1 }).length
    const some = fall > 5 ? '한 곳도 붙기 어렵고' : many < 1.5 ? '붙어도 한 곳쯤이고' : '보통 ' + K.count[limit(Math.round(many), 1, 6)] + ' 곳쯤 붙고'
    return (
      '<div class="ad-worry"><p>' +
      (news ? '<b>' + (news > 0 ? '올해는 지원자가 많아서 합격선이 오를 거래요.' : '올해는 지원자가 줄어서 합격선이 내려갈 거래요.') + '</b> ' : '') +
      '이렇게 내면 ' +
      (fall ? some + ', 열 집 가운데 ' + K.count[fall] + ' 집은 다 떨어져요.' : '보통 ' + K.count[limit(Math.round(many), 1, 6)] + ' 곳쯤 붙어요. 다 떨어지는 집은 거의 없어요.') +
      '</p><span class="ad-homes" role="img" aria-label="열 집 가운데 다 떨어지는 집 ' + fall + '">' +
      Array.from({ length: 10 }, (_, i) => '<i' + (i >= 10 - fall ? ' class="out"' : '') + '></i>').join('') +
      '</span>' +
      (quiet.length
        ? '<small>' + name(quiet[0]) + particle(name(quiet[0]), '은/는') + (news < 0 ? ' 다른 대학과 달리 올해 몰릴 수 있어요.</small>' : ' 작년에 지원자가 적어서 올해 몰릴 수 있어요.</small>')
        : tight
          ? '<small>수능 최저가 빠듯한 원서가 ' + K.count[tight] + ' 장이에요. 수능 날 미끄러지면 떨어져요.</small>'
          : !regular && K.sameDay()
            ? '<small>면접까지 가면 논술과 날짜가 겹쳐요. 한 곳은 시험을 못 봐요.</small>'
            : '') +
      '</div>'
    )
  }
  // 고3 봄과 여름의 큰일과, 꿈꾸던 대학 이야기에서 정한 것이 이 원서에 어떻게 남았나(senior.js)
  function carried() {
    return regular || again ? '' : seniorYear.desk(s).map((t) => '<p class="ad-small ad-carried">' + t + '</p>').join('')
  }
  function mixLine() {
    const list = [...K.fits]
      .reverse()
      .map(([name, cls]) => [
        name,
        cls,
        entries.filter((id) => K.plan(colleges[id], regular).fit[0] === name).length,
      ])
    return list.map(([name, cls, n]) => '<em class="' + cls + '">' + name + ' <b>' + n + '</b></em>').join('')
  }
  // 봉투를 모으기 전에 두 가지를 더 본다. 깔아 둔 곳이 있는지, 전문대 봉투를 따로 낼지.
  function gather() {
    if (!regular && entries.length) {
      if (!item.asked && !entries.some((id) => levelOf(id) === 3) && sure())
        return K.go(item, 'sixth', { at: null })
    }
    if (!regular && !item.near && !item.passed && juniorTime(s) && juniorPlaces(s).length)
      return K.go(item, 'seventh', { at: null })
    K.go(item, regular && entries.length ? 'watch' : 'send', { at: null, redo: false })
  }

  // 아이가 내민 곳 옆에 {짝}이 내미는 한 곳. 둘이 똑같이 안정이면 견줄 것이 없다.
  // 아이가 높이 쓰면 {짝}은 붙을 데를, 아이가 붙을 데를 말하면 {짝}은 조금 높은 데를 내민다.
  function ours() {
    const his = kid && K.plan(kid, regular).real[0],
      likes = his === '안정' ? { 안정: -6, 적정: 7, 소신: 5, 무리: -12 } : { 안정: 9, 적정: his === '적정' ? -4 : 4, 소신: -4, 무리: -12 }
    const rate = (c) => {
      const p = K.plan(c, regular)
      return (
        (likes[p.real[0]] ?? 0) +
        (p.near ? 4 : 0) -
        (p.floor === false ? 9 : 0) +
        (p.real[0] === '무리' ? p.delta * 0.3 : c.cut * 0.08) -
        K.costMost(c) * 0.004 -
        (c.school === kid?.school ? 4 : 0)
      )
    }
    // 정시에서 같은 군을 내밀면 “둘 다 넣자”가 거짓말이 된다.
    return colleges
      .filter(
        (c) => c.id !== kid?.id && suits(s, c) && !K.blockLine(c, regular, regular && kid ? [kid.id] : []),
      )
      .map((c) => [c, rate(c)])
      .sort((a, b) => b[1] - a[1])[0]?.[0]
  }
  // 첫째 봉투. 아이가 먼저 말하고, 그 말을 어떻게 받을지 정한다.
  function table() {
    const mine = ours(),
      p = K.plan(kid, regular),
      q = mine && K.plan(mine, regular)
    const next = () =>
      regular
        ? btn('원서 세 장을 펼친다', () => K.go(item, 'spread'), 'gold primary wide')
        : btn(
            has(kid.id) ? '남은 원서를 펼친다' : '원서 여섯 장을 펼친다',
            () => K.go(item, 'spread', { at: null }),
            'gold primary wide',
          )
    const got = item.said?.key === 'table'
    // 정시는 점수가 벌써 나와 있다. 작년 합격선보다 백분위가 얼마나 남거나 모자라는지를 놓고 말한다.
    const spare = (c, v) => (regular ? Math.round(scoreAsPct(c, v.score)) - Math.round(c.pct) : 0),
      left = regular ? spare(kid, p) : 0,
      seat = regular ? kid.group + '군' : '',
      seat2 = regular && mine ? mine.group + '군' : ''
    // 효과는 aspiration.js 가 약속과 함께 준다. 여기서는 미리 보여 주기만 한다.
    const say = (line, small, fx, run) =>
      btn(
        line + (small ? '<small>' + small + '</small>' : '') + K.chips(fx, true),
        () => {
          if (item.said?.key === 'table') return
          const [then, moved] = K.taking(run)
          item.said = { key: 'table', say: line, then, fx: moved }
          item.still = true
          K.hear('pick')
          render()
        },
        'option',
      )
    const slip = (c, i) => {
      if (has(c.id) || K.blockLine(c, regular, entries)) return
      if (!regular) return put(i, c.id)
      entries.push(c.id)
      ;(item.by ??= {})[c.id] = i
    }
    // 이 대학을 전에도 말했거나 낸 적이 있으면 아이도 그걸 기억한다.
    // 정시에서는 올해 9월 일만 꺼낸다.
    const tried = s.submissions?.some(
        (r) => (!regular || s.turn - r.turn < 8) && r.applications.some((a) => a.id === kid.id),
      ),
      turned = again && s.lastOutcomes?.some((r) => r.id === kid.id && (r.win || r.call)),
      asked = s.conversations?.some((v) => v.id === kid.id && v !== talk && (!regular || v.year === year(s)))
    const why = asked
      ? again && !regular
        ? '“작년에 말했잖아. 그때 들었잖아.” 그래 놓고 {아이}은/는 처음부터 다시 말해 줬다. 이번에는 끝까지 들었다.'
        : '“9월에 말했잖아. 그때 들었잖아.” 그래 놓고 {아이}은/는 처음부터 다시 말해 줬다. 이번에는 끝까지 들었다.'
      : ((v) => (v ? (v[0] === '“' ? v : '“' + v + '”') + ' ' : ''))(
          wishLines[kid.major]?.[s.temper.reason ? 1 : 0] || '',
        ) + '{아이}은/는 합격선 얘기는 한마디도 안 했다. 합격선부터 찾아본 건 나였다.'
    // 두 주 전 세탁기에서 나온 종이에 적힌 곳이 바로 여기다(aspiration.js 가 9월 한 달은 마음을 붙들어 둔다).
    const laundry = !regular && s.seen?.['d-laundry'] === s.turn
    const hand = regular
      ? ' {아이}이/가 수능 성적표 옆에 작년 합격선을 뽑아 온 종이를 놓았다.'
      : s.repeatMode === 3 && again
        ? ' 기숙 학원에서 하루 나온 {아이}이/가 접은 종이를 식탁 가운데로 밀었다.'
        : ' {아이}이/가 휴대폰을 식탁 가운데로 밀었다.'
    const facing = K.mood(item, {
      place: 'kitchenNight',
      who: 'family',
      speaker: 'child',
      face: got ? 'home' : 'uneasy',
      tone: got ? 'smile' : 'listen',
    })
    show(
      facing,
      T('{이름}'),
      T(
        (turned
          ? '“{대학} {학과}. 작년에 붙고도 안 간 데 맞아. 이번에는 진짜 가려고.”'
          : regular && tried
            ? '“{대학} {학과}. 9월에 떨어진 데 맞아. 수능 성적으로 한 번 더 써 보고 싶어.”'
            : regular && asked
              ? '“{대학} {학과}. 9월에는 원서 안 넣어 줬잖아. 이번에는 넣어 줘.”'
              : regular
                ? '“' + seat + '에는 {대학} {학과} 쓸래. ' + (left < 0 ? '백분위가 ' + -left + ' 모자라는 건 나도 봤어.”' : left ? '작년 합격선보다 백분위가 ' + left + ' 높아.”' : '내 점수가 작년 합격선이랑 똑같아.”')
                : again && tried
                  ? '“{대학} {학과}. 작년에 떨어진 데 맞아. 한 번 더 넣을래.”'
                  : again
                    ? '“{대학} {학과}. 1년 더 했으니까 여기는 써 보고 싶어.”'
                    : s.seen?.['d-laundry'] != null && s.seen?.['d-fortune'] != null
                      ? '“원래 쓰려던 데는 올해 안 뽑는대. 그래서 {대학} {학과}. 나 여기 쓰고 싶어.”'
                      : laundry
                        ? '“지난번 세탁기에서 나온 종이에 적혀 있던 데야. {대학} {학과}. 나 여기 쓰고 싶어.”'
                        : '“{대학} {학과}. 나 여기 쓰고 싶어.”') + hand,
        { 대학: kid.school, 학과: kid.major },
      ),
      '',
      K.stay(item),
    )
    const whose = (who) =>
      regular
        ? (who === 'child' ? '{아이}이/가 쓰고 싶은 ' + seat : '{짝}이/가 찾아 온 ' + seat2)
        : who === 'child' ? '{아이}이/가 내민 곳' : '{짝}이/가 내민 곳'
    const compare = (who, c, v, line) =>
      '<div class="ad-side ' +
      v.fit[1] +
      '"><i class="ad-who" aria-hidden="true">' +
      K.face(who, 'home', 34) +
      '</i><small>' +
      T(whose(who)) +
      '</small><b>' +
      c.title +
      '</b><em>' +
      v.fit[0] +
      '</em><span>' +
      line +
      '</span></div>'
    const gist = (v) =>
      v.floor === false
        ? '수능 최저를 아직 못 맞춰요. '
        : K.gapLine(v) + '. '
    const where = (v) => (v.near ? '집에서 다녀요.' : '집에서 못 다녀요.')
    const mateLine = !mine
      ? ''
      : regular
        ? scoreLine()
      : /소신|무리/.test(p.fit[0])
        ? q.delta > p.delta
          ? q.near && !p.near
            ? '“거기는 좀 높지 않아? 여기는 집에서 다닐 수 있는데.”'
            : '“거기는 좀 높지 않아? 여기가 마음은 편하겠는데.”'
          : q.near && !p.near
            ? '“어차피 높이 쓸 거면 집에서 다닐 수 있는 데가 낫지 않아?”'
            : '“어차피 높이 쓸 거면 여기는 어때? 나는 여기가 더 끌리는데.”'
        : q.fit[0] !== p.fit[0] && q.delta < p.delta
          ? '“거기는 붙겠지. 여섯 장이니까 한 장은 더 높이 써 보자.”'
        : q.near && !p.near
          ? '“거기도 좋은데 방을 얻어야 하잖아. 여기는 집에서 다닐 수 있어.”'
        : K.costMost(mine) < K.costMost(kid) - 100
          ? '“거기도 좋은데 등록금 봤어? 여기가 훨씬 덜 들어.”'
        : kid.kind === '실기' && mine.kind === '종합'
          ? '“거기도 좋지. 근데 실기는 하루에 다 정해지잖아. 여기는 그동안 한 걸 봐 준대.”'
          : '“거기도 좋지. 근데 나는 여기가 더 낫겠는데.”'
    // 정시에서 {짝}이 하는 말. 점수와 남은 군을 놓고 따진다.
    function scoreLine() {
      const over = spare(mine, q),
        room = over > 0 ? '작년 합격선보다 백분위가 ' + over + ' 높아.' : over ? '백분위가 ' + -over + ' 모자라긴 해도 거기보다는 나아.' : '작년 합격선이랑 점수가 같아.'
      if (q.delta > p.delta && (q.fit[0] !== p.fit[0] || /소신|무리/.test(p.fit[0]))) return '“' + seat + '이 떨어질 수도 있으니까 ' + seat2 + '에는 여기를 넣자. ' + room + '”'
      if (/소신|무리/.test(p.fit[0]))
        return '“' + seat2 + '도 높이 쓸 거면 여기는 어때? ' + (q.near && !p.near ? '여기는 집에서 다닐 수 있잖아.”' : '나는 여기가 더 끌리는데.”')
      if (q.fit[0] !== p.fit[0] && q.delta < p.delta) return '“' + seat + '은 붙겠지. 그러면 ' + seat2 + '은 한번 높이 써 보자. 떨어져도 ' + seat + '이 있잖아.”'
      if (q.near && !p.near) return '“그 점수면 여기도 돼. ' + seat2 + '이고, 집에서 다닐 수 있어.”'
      if (K.costMost(mine) < K.costMost(kid) - 100) return '“그 점수면 여기도 돼. ' + seat2 + '인데 등록금이 훨씬 덜 들어.”'
      return '“그 점수면 여기도 돼. ' + seat2 + '이라서 둘 다 낼 수 있어.”'
    }
    if (!got && p.know > 1) item.taught = true
    // 휴대폰에서는 아이가 내민 곳, 짝이 내민 곳을 한 장씩 크게 보고 나서 대답한다.
    if (K.phone()) {
      const near = (who, c, v) =>
        '<p><span>' + T(whose(who)) + '</span><b>' + c.title + '</b><em class="' + v.fit[1] + '">' + (v.floor === false ? '수능 최저 모자람' : v.fit[0]) + '</em></p>'
      return write(
        K.head(regular ? '1월, 정시 원서' : '9월, 수시 원서', regular ? '나온 점수로 어디에 쓸까' : '첫째 원서', '', { base: facing, help: helpBody() }) +
          '<div class="ad-one-card ' +
          p.fit[1] +
          '">' +
          K.bigCard(kid, regular, { feel: K.feel(kid, regular) }) +
          '</div>' +
          (mine
            ? '<div data-cut="1" data-open="' +
              T(regular ? '{짝}이/가 찾아 온 곳도 본다' : '{짝} 말도 들어 본다') +
              '"' +
              K.sceneMark('mate', { place: 'kitchenNight', who: 'family', speaker: 'partner', face: 'home', tone: 'listen' }) +
              '><p class="ad-voice"><b>' +
              T('{짝}') +
              '</b> ' +
              T(mateLine) +
              '</p><div class="ad-one-card ' +
              q.fit[1] +
              '">' +
              K.bigCard(mine, regular, { who: K.face('partner', 'home', 40) + '<i>' + T(whose('partner')) + '</i>' }) +
              '</div></div>'
            : '') +
          K.gist(near('child', kid, p) + (mine ? near('partner', mine, q) : '')) +
          answers(),
      )
    }
    write(
      K.head(regular ? '1월, 정시 원서' : K.span(d.apply), regular ? '나온 점수로 어디에 쓸까' : '첫째 원서') +
        (regular ? '' : lineup(0)) +
        K.visit() +
        '<div class="ad-sides">' +
        compare('child', kid, p, gist(p) + where(p)) +
        (mine ? compare('partner', mine, q, mateLine) : '') +
        '</div>' +
        // 등급이나 백분위를 처음 보는 자리다. 숫자가 무슨 뜻인지 여기서 한 번 풀어 준다.
        (got || p.know < 2 ? '' : K.small(K.meaning([kid], regular))) +
        answers(),
    )
    function answers() {
      return got
        ? K.words(item, 'table', [], next)
        : regular
        ? K.turn(stack(scoreAnswers()), '세 장 가운데 ' + seat + ' 한 장, 어떻게 할까?')
        : K.turn(
              stack(
                say(
                  '“좋아, 한 장은 네 마음대로 써.”',
                  '꼭 내기로 약속해요.',
                  mine ? '열정+2 부부-2' : '열정+2',
                  () => {
                    slip(kid, 0)
                    discussApplication(s, regular, true)
                    if (mine) applyEffects(s, '부부-2')
                    return (
                      '“진짜? 나중에 딴말하기 없기.” {아이}은/는 봉투에 학교 이름부터 썼다.' +
                      (mine ? ' {짝}은/는 애써 찾아 놓은 학교가 아까운지 조금 서운해했다.' : ' 저렇게 좋아하는 걸 보니 잘했다 싶다.')
                    )
                  },
                ) +
                  say('“왜 거기 가고 싶은데?”', '낼지 말지는 듣고 나서 정해요.', '스트레스-2', () => {
                    discussApplication(s, regular, false)
                    return why
                  }) +
                  (mine
                    ? say('“둘 다 넣자.”', '여섯 장 중 두 장을 써요.', '열정+2 부부+2 스트레스+2', () => {
                        slip(kid, 0)
                        slip(mine, 1)
                        discussApplication(s, regular, true)
                        applyEffects(s, '부부+2 스트레스+2')
                        return '“그럼 되겠네.” {짝}과/와 내가 동시에 말했다. {아이}만 준비할 게 두 배가 됐다고 투덜댔다.'
                      }) +
                      say(
                        T('“{다른부모} 말대로 하자.”'),
                        T('{짝}이/가 내민 곳만 넣어요.'),
                        '부부+4 신뢰-5 열정-2',
                        () => {
                          slip(mine, 1)
                          // 안 들어준 말도 남겨 둔다. 몇 년 뒤에 아이가 꺼내는 얘기가 된다.
                          ;(s.conversations ??= []).push({
                            year: year(s),
                            regular,
                            id: kid.id,
                            promise: false,
                            turnedDown: true,
                            when: stamp(s),
                          })
                          applyEffects(s, '부부+4 신뢰-5 열정-2')
                          return again
                            ? '“나 민증도 나왔는데 내 말은 아직도 참고만 해?” {아이}이/가 젓가락을 내려놓았다. 다 큰 애를 아직 어린애 취급한 것 같아 미안했다.'
                            : '“내 얘기 듣긴 들었어?” {아이}이/가 젓가락을 내려놓았다. ' + (q.delta < p.delta ? '더 높은 데도 써 볼 만해서' : '떨어질까 봐') + ' 그랬다고 했지만 {아이}은/는 아직도 화가 나 있다.'
                        },
                      )
                    : ''),
              ),
              '뭐라고 할까?',
            )
    }
    // 정시에서 하는 대답 넷. 점수는 벌써 정해졌고, 군마다 한 장이라 하나를 넣으면 다른 하나를 못 쓴다.
    function scoreAnswers() {
      const safer = mine && q.delta >= p.delta
      return (
        say('“네가 받은 점수니까 ' + seat + '은 네가 정해.”', seat + '에 꼭 내기로 약속해요.', mine ? '열정+2 부부-2' : '열정+2', () => {
          slip(kid, 0)
          discussApplication(s, regular, true)
          if (mine) applyEffects(s, '부부-2')
          return (
            '“진짜지? 이제 못 바꿔.” {아이}이/가 원서 접수 화면을 열고 {대학}부터 찾아서 눌러 놓았다.'.replace('{대학}', kid.school) +
            (mine ? ' {짝}은/는 밤새 찾아서 적어 온 대학 이름을 도로 접었다. 조금 서운한 얼굴이다.' : '')
          )
        }) +
        say('“작년에 예비 몇 번까지 붙었는지 같이 찾아보자.”', '낼지 말지는 찾아보고 나서 정해요.', '정보+2 스트레스-2', () => {
          discussApplication(s, regular, false)
          applyEffects(s, '정보+2')
          return left < 0
            ? '둘이 작년 자료를 뒤져서 추가 합격이 몇 번까지 갔는지 적었다. “그래도 예비 받으면 기다려 볼 만하네.” 점수가 모자란 건 그대로인데 {아이} 얼굴은 좀 풀렸다.'
            : '둘이 작년 자료를 뒤져서 추가 합격이 몇 번까지 갔는지 적었다. “이 정도면 처음부터 붙을 수도 있겠다.” {아이}이/가 며칠 만에 밥을 한 공기 더 먹었다.'
        }) +
        (mine
          ? say('“' + seat + '이랑 ' + seat2 + '이니까 둘 다 쓰자.”', '남는 건 ' + groups.find((g) => g !== kid.group && g !== mine.group) + '군 한 장이에요.', '열정+2 부부+2 스트레스+2', () => {
              slip(kid, 0)
              slip(mine, 1)
              discussApplication(s, regular, true)
              applyEffects(s, '부부+2 스트레스+2')
              return '{짝}이/가 성적표 뒷면에 두 곳을 나란히 적었다. {아이}은/는 좋다고 하더니, 발표를 하나 더 기다려야 하니까 벌써 배가 아프다고 했다.'
            }) +
            say(
              T(safer ? (again ? '“1년 더는 안 돼. 이번에는 붙을 데로 쓰자.”' : '“재수는 안 돼. 이번에는 붙을 데로 쓰자.”') : '“그 점수로 거기는 아까워. 더 높은 데로 쓰자.”'),
              T('{짝}이/가 찾아 온 ' + seat2 + '만 넣고 ' + seat + '은 다시 골라요.'),
              '부부+4 신뢰-5 열정-2',
              () => {
                slip(mine, 1)
                ;(s.conversations ??= []).push({ year: year(s), regular, id: kid.id, promise: false, turnedDown: true, when: stamp(s) })
                applyEffects(s, '부부+4 신뢰-5 열정-2')
                return safer
                  ? '“내가 본 시험이잖아.” {아이}이/가 성적표를 챙겨서 방으로 들어갔다. ' + (again ? '또 1년을 시키기 싫어서' : '재수를 시키기 싫어서') + ' 그런다고 문 앞에서 말했는데 대답이 없었다.'
                  : '“점수 남는다고 가기 싫은 데를 가?” {아이}이/가 성적표를 챙겨서 방으로 들어갔다. 아까워서 그런다고 문 앞에서 말했는데 대답이 없었다.'
              },
            )
          : '')
      )
    }
  }

  // 책상 위에 놓인 봉투. 넓은 화면에서는 왼쪽에, 휴대폰에서는 화면 위에 붙어 늘 보인다.
  function envelopes(slots, onPick, mood = false) {
    return slots
      .map(({ id, label, now, blank }, i) => {
        const run = onPick && (() => onPick(i, id))
        if (id == null) {
          const cls = 'ad-env ' + (blank ? 'blank' : 'empty') + (now ? ' now' : '')
          return run
            ? btn('<i>' + label + '</i>', run, cls)
            : '<span class="' + cls + '"><i>' + label + '</i></span>'
        }
        const c = colleges[id],
          v = K.plan(c, regular),
          cls = 'ad-env full ' + v.fit[1] + (item.fresh === id ? ' fresh' : '') + (now ? ' now' : '')
        const body =
          '<b>' +
          (c.school.length > 4 ? c.school.slice(0, -1) : c.school) +
          '</b><i>' +
          c.major +
          '</i><em class="' +
          v.fit[1] +
          '">' +
          v.fit[0] +
          '</em>' +
          (talk?.promise && talk.id === id ? '<u title="약속한 원서">♥</u>' : '') +
          (mood ? moodTag(c) : '') +
          // 누가 내민 봉투인지 귀퉁이에 얼굴로 남기고, 식탁에 다 펴 놓은 화면에서는 이름까지 적는다.
          (item.by?.[id] == null
            ? ''
            : (mood ? '<small class="ad-from">' + T(fromWhom[item.by[id]]) + '</small>' : '') +
              '<s>' +
              K.face(
                ['child', 'partner', 'teacher', 'choi', 'moms', 'grandma', 'me'][item.by[id]],
                'home',
                24,
              ) +
              '</s>')
        return run ? btn(body, run, cls, false, c.title) : '<span class="' + cls + '">' + body + '</span>'
      })
      .join('')
  }
  function moodTag(c) {
    const word = K.feel(c, regular)[1]
    return (
      '<q class="' +
      (/여기|좋아/.test(word) ? 'yes' : /별로|굳이/.test(word) ? 'no' : '') +
      '">' +
      T('{이름}: ') +
      word +
      '</q>'
    )
  }
  // 마감 시간을 넘겨 못 낸 원서가 이번에 있었나.
  function lostMail() {
    return s.flags.missedMail?.year === year(s) && s.flags.missedMail.regular === !!regular
  }
  function seatRow(at) {
    return seats.map((id, i) => ({
      id: filled(id) ? id : null,
      label: id === -1 ? '안 씀' : id == null && lostMail() ? '못 냄' : order[i],
      blank: id === -1,
      now: i === at,
    }))
  }
  function lineup(at) {
    return '<div class="ad-envs ad-slim">' + envelopes(seatRow(at)) + '</div>'
  }

  // 봉투 하나를 앞에 두고 한 사람이 두세 곳만 내민다. 못 쓰는 곳은 처음부터 꺼내지 않는다.
  function offers(i) {
    const rest = seats.filter((v, n) => n !== i && filled(v)),
      open = (id) => !rest.includes(id) && suits(s, colleges[id]) && !K.blockLine(colleges[id], false, rest),
      size = [3, 2, 3, 2, 2, 2][i],
      now = filled(seats[i]) ? [seats[i]] : []
    const kept = (item.offers?.[i] || []).filter((id) => open(id) && !now.includes(id))
    if (now.length + kept.length >= size) return [...now, ...kept].slice(0, size).map((id) => colleges[id])
    const shown = Object.values(item.offers || {}).flat(),
      mine = i === 1 && ours()
    const rank = (c) => {
      const p = K.plan(c, false),
        at = offerCosts(s, c),
        like = c.field === mainTrack(s),
        [safe, even, bold, far] = [
          [2, 0, 1, 10],
          [0, 3, 12, 24],
          [0, 2, 14, 40],
          [18, 8, 0, 14],
          // ‘거기가 비었대’는 소문은 늘 조금 높은 데서 돈다.
          [9, 2, 0, 12],
          [0, 2, 6, 14],
        ][i],
        fit = { 안정: safe, 적정: even, 소신: bold, 무리: far }[p.real[0]] + Math.max(0, -p.delta) * 0.35,
        chance = roll(s, '내민 봉투' + i + c.id, 0),
        // 앞사람이 벌써 보여 준 곳은 뒤로 미룬다.
        again = shown.includes(c.id) ? 7 : 0,
        floor = p.floor === false ? 9 : 0
      if (i === 0) {
        if (talk?.id === c.id) return talk.turnedDown ? 99 : -60
        return (
          fit +
          (c.id === s.goal?.id ? -30 : c.id === s.goal?.near ? -14 : 0) +
          (like ? 0 : 14) +
          floor * 0.4 +
          chance * 4
        )
      }
      if (i === 1)
        return (
          fit +
          floor +
          (mine?.id === c.id ? -20 : 0) +
          (at.local ? 0 : 14) -
          (at.free ? 3 : 0) +
          (like ? 0 : 4)
        )
      if (i === 2)
        return (
          fit * 1.4 +
          floor * 1.6 +
          (c.recommended ? -40 : 0) +
          (c.kind === '논술' ? 9 : 0) +
          (like ? 0 : 5) +
          (at.local ? 0 : 2) -
          c.cut * 0.12
        )
      // 최 실장은 한 칸 위를 지르라고 하지, 붙을 리 없는 맨 꼭대기를 권하지는 않는다.
      if (i === 3)
        return fit + floor + again + (like ? 0 : 7) - c.cut * (p.real[0] === '무리' ? 0.1 : 0.4)
      if (i === 4)
        return (
          fit +
          floor * 0.5 +
          again +
          (c.kind === '논술' && p.delta > -20 && (p.floor !== false || K.floorShy(c) < 4) ? -30 : 0) +
          // {이웃} 엄마가 들은 ‘비었다’는 소문은 작년 얘기다.
          (p.quiet ? -8 : 0) +
          (like ? 0 : 4) +
          chance * 8
        )
      return fit + floor * 0.5 + again + (at.free ? -10 : c.national ? -3 : 0) + (like ? 0 : 3) + chance * 5
    }
    const list = colleges
      .filter((c) => open(c.id) && !now.includes(c.id))
      .map((c) => [c.id, rank(c)])
      .sort((a, b) => a[1] - b[1])
      .map(([id]) => id)
    // “하나는 깔아 두세요”라고 했으면 될 만한 곳이 꼭 하나는 있어야 한다.
    if (i === 2) {
      const firm = list.find((id) => levelOf(id) === 3)
      if (firm != null && list.indexOf(firm) >= size) list.splice(1, 0, ...list.splice(list.indexOf(firm), 1))
    }
    list.length = Math.min(list.length, size)
    ;(item.offers ??= {})[i] = list
    // 담임 선생님이 짚어 준 곳은 소문이 아니다. 어디쯤인지 늘 맞게 보인다.
    if (i === 2) item.sure = [...new Set([...(item.sure || []), ...list])]
    return [...now, ...list].slice(0, size).map((id) => colleges[id])
  }
  // 왜 이 대학인지 한 줄. 나중에 후회할 일부터, 그다음에 우리 집 얘기, 그다음에 내민 사람의 말이다.
  function reason(i, c) {
    const p = K.plan(c, regular)
    if (p.floor === false) return [K.floorGap(c), 'no']
    // 과학고에서 의대를 쓰면 왜 멀리 뜨는지 까닭이 보여야 한다(school.js 의 cold, highs.js 의 doc).
    if (!regular && year(s) < 10 && wentTo(s) === 'sci' && doctorish(c)) return ['우리 학교는 의대와 약대 원서를 안 도와줘요. 그만큼 붙기 어려워요.', 'no']
    if (talk?.id === c.id)
      return [
        talk.promise ? '{아이}과/와 꼭 내기로 약속한 곳이에요.' : '{아이}이/가 먼저 말한 곳이에요.',
        'own',
      ]
    if (s.goal?.id === c.id) return ['{아이}이/가 고1 때부터 가고 싶어 한 곳이에요.', 'own']
    if (s.goal?.near === c.id) return ['{아이}이/가 책상 앞 종이에 둘째로 적은 곳이에요.', 'own']
    if (
      regular &&
      s.submissions?.some((r) => s.turn - r.turn < 8 && r.applications.some((a) => a.id === c.id))
    )
      return ['수시에서 떨어진 곳이에요. 수능 성적으로 다시 내요.', 'own']
    if (!regular && c.recommended) return ['5월에 학교 추천을 받아 둔 곳이에요.', 'ok']
    if (c.special === '지역인재') return ['이 지역에서 학교를 다닌 학생만 쓸 수 있어요.', 'ok']
    if (c.special) return ['시골에서 학교를 다닌 학생만 쓸 수 있어요.', 'ok']
    // 같은 까닭이 두 카드에 나란히 붙지 않게 내민 차례로 가른다.
    const nth = item.offers?.[i]?.indexOf(c.id) ?? 0
    if (i === 3 && p.real[0] === '소신' && nth === Math.floor(roll(s, '현수막', 0) * 3))
      return ['붙으면 학원 건물에 현수막이 걸린대요.', '']
    if (i === 4 && c.kind === '논술') return ['원서만 내고 시험 보러 안 오는 사람이 많대요.', '']
    if (i === 4 && p.quiet) return ['{이웃} 엄마 말로는 올해도 지원자가 적을 거래요.', '']
    if (i === 5) {
      const said = ['학교 밥이 맛있대요.', '학교 앞에 시장이 있대요.', '절에서 만난 분 손자가 다닌대요.']
      return [
        // 등록금과 집에서 다니는지는 학교 이름 밑에 벌써 적혀 있다.
        said[(Math.max(0, nth) + Math.floor(roll(s, '할머니 말', 0) * 3) + (again ? 1 : 0)) % 3],
        '',
      ]
    }
    return [K.placeLine(c), '']
  }
  // 봉투마다 말하는 사람이 다르다. 식구는 식탁에, 나머지는 전화 너머에 있다.
  function giver(i, list) {
    const table = { place: 'kitchenNight', who: 'family', speaker: i ? 'partner' : 'child' },
      call = (caller, tone) => ({ place: 'kitchenNight', who: 'me', face: 'uneasy', caller, tone }),
      fits = list.map((c) => K.plan(c, false).real[0]),
      hard = fits.every((v) => v === '무리'),
      sound = list.some((c) => levelOf(c.id) === 3),
      you = s.family.mom ? '어머님' : '아버님'
    if (i === 0)
      return [
        { ...table, face: talk?.turnedDown ? 'sulky' : 'uneasy', tone: 'listen' },
        '{이름}',
        talk?.promise
          ? '“내가 쓰자고 한 데는? 설마 빼는 거 아니지?” {아이}이/가 봉투 한 귀퉁이를 꾹 눌렀다.'
          : talk?.turnedDown
            ? '“그럼 이거라도.” {아이}이/가 종이에 둘째로 적어 온 곳을 짚었다. 첫째는 벌써 포기했다고 한다.'
            : talk
              ? '“다 들었으니까 이제 골라 줘. 나는 맨 위가 좋아.” {아이}이/가 종이를 내 쪽으로 돌려놓았다.'
              : tone(0, [
                  '“나 여기 쓰고 싶어.” 며칠째 말할까 말까 하는 눈치더니 {아이}이/가 먼저 말을 꺼냈다.',
                  '“웃지 마. 나 여기 쓰고 싶어.” 그래 놓고 자기가 먼저 웃었다. 말하기가 쑥스러웠나 보다.',
                ]),
      ]
    if (i === 1)
      return [
        { ...table, face: 'home', tone: 'smile' },
        '{짝}',
        list.some((c) => offerCosts(s, c).local)
          ? tone(1, [
              '“집에서 다닐 수 있는 데도 하나 넣자.” {짝}이/가 말했다. 돈 때문이라고는 하는데, 벌써 애를 내보내기가 서운한 거다.',
              '“아침은 집에서 먹고 다녀야지. 여기도 하나 넣자.” {짝}은/는 학교까지 몇 분 걸리는지 벌써 다 재 놨다.',
              '“멀면 방값이 등록금보다 더 나와.” {짝}이/가 계산기까지 두드려서 보여 줬다. 생각보다 큰돈이라 나도 놀랐다.',
            ])
          : '“집에서 다닐 데가 하나도 없네. 그럼 돈이라도 덜 드는 데로 하자.” {짝}이/가 지도를 들여다보다가 포기했다. 멀리 보내기 싫다는 말을 요즘 자주 한다.',
      ]
    if (i === 2) {
      // 재수하는 곳에 따라 원서를 봐 주는 선생님이 다르다.
      const cram = again && s.repeatMode >= 2
      return [
        call(cram ? { name: '학원 담임 선생님', role: 'teacherM' } : '담임 선생님', 'listen'),
        cram ? '학원 담임 선생님' : again ? '작년 담임 선생님' : '담임 선생님',
        list[0]?.recommended && !filled(seats[2])
          ? '“5월에 추천 받아 둔 데, 잊으신 거 아니죠?” 담임 선생님이 전화로 물었다. 안 그래도 어떻게 할지 여쭤보려던 참이었다.'
          : hard
            ? '“솔직하게 말씀드릴게요. 지금 성적으로는 다 어려워요. 그나마 여기가 나아요.” 담임 선생님이 이렇게까지 말한 적은 없어서 듣고 나니 막막했다.'
            : cram
              ? '“작년에 어디 쓰셨는지 봤어요. 올해는 안정으로 하나 깔고 갑시다.” 학원 담임 선생님이 작년 원서까지 찾아봤다고 한다. 이럴 때는 학원비가 안 아깝다.'
              : again
                ? '“올해도 제가 봐 드려도 되죠? ' +
                  (sound ? '여기는 될 것 같아요.' : '여기는 해 볼 만해요.') +
                  '” 작년 담임 선생님이 먼저 그렇게 말해 주셔서 고마웠다.'
                : tone(2, [
                    sound
                      ? '“여기는 될 것 같아요. 하나는 안정으로 깔아 두세요. 그래야 덜 떨어요.” 담임 선생님이 전화로 말했다. 될 것 같다는 말을 들으니 한결 마음이 놓였다.'
                      : '“꼭 된다고는 말씀 못 드려요. 그래도 여기는 해 볼 만해요.” 담임 선생님이 전화로 조심스럽게 말했다.',
                    '“늦게 죄송해요. 여기 하나만 넣어 두시면 저도 잠이 올 것 같아요.” 담임 선생님 목소리가 다 쉬었다. 하루 종일 집집마다 전화를 돌리셨을 테니 그럴 만하다.',
                    '“여기는 넣어 두시면 좋겠어요.” 담임 선생님이 말했다. 말은 부드러운데 꼭 넣으라는 얘기로 들렸다.',
                  ]),
      ]
    }
    if (i === 3)
      return [
        call('최 실장', 'smile'),
        '학원 최 실장',
        hard
          ? '“기적은 원서를 쓴 사람한테 와요, ' +
            you +
            '.” 최 실장이 다정하게 말했다. 그러더니 원서 낸 아이들이 듣는 특강이 있다며 돈 얘기를 꺼냈다.'
          : fits.some((v) => v === '소신')
            ? tone(3, [
                '“한 장은 질러 보셔야죠, ' +
                  you +
                  '. 안 쓰면 붙을 일도 없잖아요.” 듣고 보면 맞는 말인데 한 장에 5만 원이라 망설여진다.',
                '“제가 붙는 아이 눈빛을 좀 알아요. {아이} 눈빛이 딱 그래요.” 최 실장이 말했다. 다른 집에도 똑같이 말하겠지만 듣기 싫지는 않았다.',
                '“다들 여기서 겁을 내세요. 그래서 자리가 나는 거예요.” 최 실장 말은 들을 때는 다 맞는 것 같다.',
              ])
            : '“이 성적에 여기까지만 쓰시게요? 한 단계 높여 쓰셔도 돼요, ' +
              you +
              '.” 최 실장이 말했다. 그 한 단계를 올려 주는 수업이 따로 있다고 했다.',
      ]
    if (i === 4)
      return [
        call(T('{이웃} 엄마'), 'listen'),
        '{이웃} 엄마',
        list.some((c) => c.kind === '논술')
          ? tone(4, [
              '“거기 논술은 사람이 별로 없대. 우리 애는 안 써서 말해 주는 거야.” {이웃} 엄마한테서 전화가 왔다. 안 물어본 {이웃} 등급까지 들었다.',
              '“이거 진짜 나만 아는 건데, 거기 논술에 사람이 없대.” {이웃} 엄마가 목소리를 낮췄다. 단톡방에서 본 얘기지만 처음 듣는 척했다.',
            ])
          : tone(4, [
              '“우리는 벌써 여섯 장 다 썼잖아. 남은 정보 줄게.” {이웃} 엄마가 학교 이름을 불러 줬다. 고맙기는 한데 우리만 늦은 것 같아서 초조했다.',
              '“이거 진짜 나만 아는 건데, 올해는 거기 쓰는 사람이 없대.” {이웃} 엄마가 목소리를 낮췄다. 혼자만 안다더니 단톡방에 벌써 다 올라온 얘기였다.',
            ]),
      ]
    return [
      call('할머니', 'smile'),
      '할머니',
      tone(5, [
        '“거기 학교 밥이 맛있다더라.” 할머니가 전화로 말씀하셨다. 아는 분 손녀가 거기 다니면서 살이 올랐다고 한다.',
        '“이름이 좋다. 거기로 해라.” 할머니는 대학 이름만 듣고 정하셨다. 한 달 동안 책자를 들여다본 게 허무했다.',
        '“밥은 주는 데냐?” 할머니는 등록금보다 그걸 먼저 물으셨다. 준다고 했더니 그럼 됐다고 하셨다.',
      ]),
    ]
  }
  // 맡겨도 아이가 말한 곳과 내 손으로 고른 곳은 그대로 두고, 나머지만 다시 짠다(school.js 의 teacherPicks).
  function entrust() {
    const own = kid && !talk?.turnedDown ? kid.id : null,
      keep = entries.filter((id) => id === own || item.held?.includes(id))
    if (regular) entries.splice(0, 9, ...keep)
    else {
      const list = teacherPicks(s, keep, own)
      item.sure = list
      item.deal = list.filter((id) => !keep.includes(id))
      seats.splice(0, 6, ...Array.from({ length: 6 }, (_, i) => keep[i] ?? null))
      entries.splice(0, 9, ...keep)
    }
    item.offers = {}
    K.hear('page')
    K.go(item, 'spread', { trust: true, laid: 0, teach: {}, at: null, redo: false })
  }
  // 입시 정보가 모자라면 소문만 보고 고르게 된다. 돈을 내면 그 자리에서 다 보인다.
  function consult() {
    if (s.flags.consulted === s.turn) return
    applyEffects(s, '현금-30')
    adjust(s, '정보', 20)
    s.flags.consulted = s.turn
    K.hear('coin')
    still(item.step, { paid: true, hinted: null })
  }
  function askButton() {
    if (K.known() < 2) return btn(K.phone() ? '상담받고 합격선 보기 (통장 −30만)' : '입시 상담받고 작년 합격선 보기 (통장 −30만)', consult, 'text')
    return item.paid ? '<p class="ad-paid">상담비 30만 원을 냈어요. 이제 작년 합격선과 우리 성적이 숫자로 보여요.</p>' : ''
  }
  // 카드 위의 한 줄. 소문이면 소문이라고 먼저 말해 둔다.
  function hint(list) {
    const told = item.hinted != null && item.hinted !== item.at
    if (!K.known() && !list.every((c) => item.sure?.includes(c.id)))
      return K.small(rumorLine)
    if (told) return ''
    item.hinted = item.at
    // 식탁에서 백분위와 합격선을 이미 풀어 줬으면, 여기서는 우리 숫자가 대학마다 다른 까닭만 말한다.
    return K.small(regular && item.taught ? K.eachPct : K.meaning(list, regular))
  }

  function desk() {
    const i = item.at ?? seats.indexOf(null)
    if (i < 0) return settle()
    item.at = i
    const list = offers(i),
      [scene, who, line] = giver(i, list)
    if (K.phone()) {
      show(scene, T(who), T(line), '', K.stay(item))
      K.music('autumn')
      write(
        K.head('9월, 수시 원서', order[i] + ' 원서', '', { help: helpBody() }) +
          (K.known() || list.every((c) => item.sure?.includes(c.id)) ? '' : '<p class="ad-small">' + rumorLine + '</p>') +
          K.deck(item, 'desk' + i, list.map((c) => offerCell(c, reason(i, c), seats[i] === c.id, () => seal(i, c.id))), { go: '여기에 쓴다' }) +
          K.links(
            [
              btn('직접 찾아본다', () => K.go(item, 'find', { look: 'all', open: '' }), 'text'),
              seats[i] >= 0 ? btn('이 봉투는 비운다', () => seal(i, -1), 'text') : '',
              list.some((c) => c.id === seats[i]) ? '' : btn('안 바꾼다', settle, 'text'),
              askButton(),
            ],
            'pick',
          ),
      )
      item.fresh = null
      return
    }
    show(
      scene,
      T(who),
      T(line),
      '<div class="ad-table ad-seats"><p>' +
        (again ? '원서 여섯 장, 올해도 한 장에 5만 원' : '원서 여섯 장, 한 장에 5만 원') +
        '</p><div class="ad-envs ad-six">' +
        envelopes(seatRow(i), (n) => K.go(item, 'desk', { at: n, redo: item.redo || seats[n] != null })) +
        '</div></div>',
      K.stay(item),
    )
    K.music('autumn')
    write(
      K.head(K.span(d.apply), order[i] + ' 원서') +
        hint(list) +
        '<div class="ad-offers">' +
        list
          .map((c) =>
            K.offerCard(
              c,
              false,
              { why: reason(i, c), feel: K.feel(c, regular), on: seats[i] === c.id },
              () => seal(i, c.id),
            ),
          )
          .join('') +
        '</div><div class="ad-tail"><div class="ad-acts">' +
        btn('이 한 장은 안 쓴다', () => seal(i, -1), 'pale') +
        btn('안 바꾸고 돌아간다', settle, 'pale') +
        '</div><div class="ad-tiny">' +
        btn('내가 찾아본다', () => K.go(item, 'find', { look: 'all', open: '' }), 'text') +
        askButton() +
        '</div></div>',
    )
    item.fresh = null
  }
  // 휴대폰에서 옆으로 넘기는 카드 한 장
  function offerCell(c, why, on, run, more = {}) {
    return {
      html: K.bigCard(c, regular, { why, feel: K.feel(c, regular), ...more }),
      cls: K.plan(c, regular).fit[1] + (on ? ' on' : ''),
      run,
      go: on ? '이대로 둔다' : more.go,
      off: more.off,
    }
  }
  // 휴대폰에서 직접 찾아보는 자리. 갈래와 붙을 만한 정도를 누르면 그 안에서만 옆으로 넘긴다.
  function finder({ title, tag, list, tracks, now, choose, back }) {
    const names = ['적정', '안정', '소신', '무리'],
      shown = tracks && item.look !== 'all' && item.look != null ? list.filter((v) => v.c.field === item.look) : list,
      of = (name) => shown.filter((v) => v.p.fit[0] === name),
      open = of(item.open).length ? item.open : names.find((name) => of(name).length)
    show({ place: 'desk', who: 'me', face: 'focus', tone: 'listen' }, T('{이름}'), '', '', K.stay(item))
    write(
      K.head(tag, title, 'mute bare', { help: helpBody() }) +
        (tracks
          ? '<div class="ad-kinds ad-strip-row" data-on="pick">' +
            [['all', '전부'], ...trackNames().map((name, n) => [n, name])]
              .map(([k, name]) => btn(name, () => still(item.step, { look: k, open: '' }), (item.look ?? 'all') === k ? 'on' : ''))
              .join('') +
            '</div>'
          : '') +
        '<div class="ad-seg" data-on="pick">' +
        ['안정', '적정', '소신', '무리']
          .map((name) =>
            btn(name + ' <i>' + of(name).length + '</i>', () => still(item.step, { open: name }), (name === open ? 'on ' : '') + K.fits.find((v) => v[0] === name)[1], !of(name).length),
          )
          .join('') +
        '</div>' +
        K.deck(
          item,
          'find' + (item.look ?? 'all') + open,
          of(open).map(({ c, why }) => offerCell(c, reason(-1, c), c.id === now, () => choose(c.id), { off: why, chance: false, most: innerHeight < 620 ? 1 : 3 })),
          { go: '여기에 쓴다' },
        ) +
        K.links([btn('안 바꾸고 돌아간다', back, 'text'), blocked().length ? btn('못 쓰는 곳 보기', shutList, 'text') : ''], 'pick'),
    )
    item.fresh = null
  }
  function blockedBy(c) {
    return regular ? (c.special && eligibility(s, c) ? c.special + ' 학생만 쓸 수 있어요.' : '') : K.blockLine(c, false, [])
  }
  function blocked() {
    return colleges.filter((c) => (!regular || c.group === groups[item.g ?? 0]) && blockedBy(c))
  }
  function shutList() {
    modal('원서를 못 쓰는 곳', '<div class="ad-means">' + blocked().map((c) => '<p><b>' + c.title + '</b><br>' + blockedBy(c) + '</p>').join('') + '</div>')
  }
  // 스스로 찾아보는 긴 목록. ‘내가 찾아본다’를 눌렀을 때만 연다.
  function find() {
    const i = item.at ?? seats.indexOf(null)
    if (i < 0) return settle()
    item.at = i
    const open = item.open || '',
      look = item.look ?? 'all',
      rest = seats.filter((v, n) => n !== i && filled(v))
    const list = colleges.map((c) => ({ c, p: K.plan(c, false), why: K.blockLine(c, false, []) }))
    const rank = ({ c, p }) =>
      (c.field === mainTrack(s) ? 0 : 6) +
      Math.abs(p.delta) * 0.25 +
      (p.near ? 0 : 1.5) +
      (p.floor === false ? 5 : 0) +
      (c.recommended ? -15 : 0)
    if (K.phone()) {
      K.music('autumn')
      return finder({
        title: order[i] + ' 원서',
        tag: '직접 찾기',
        list: list
          .filter((v) => !v.why)
          .sort((a, b) => rank(a) - rank(b))
          .map((v) => ({ ...v, why: rest.includes(v.c.id) ? '벌써 고른 곳이에요' : K.blockLine(v.c, false, rest) })),
        tracks: true,
        now: seats[i],
        choose: (id) => seal(i, id, 6),
        back: () => K.go(item, 'desk', { resume: true }),
      })
    }
    const card = ({ c }) => {
      const why = rest.includes(c.id) ? '벌써 고른 곳이에요.' : K.blockLine(c, false, rest),
        own = reason(-1, c)
      return btn(
        K.cardBody(
          c,
          false,
          (why ? '<span class="ad-why lack">' + why + '</span>' : '') +
            (/own|ok/.test(own[1]) && !why ? '<span class="ad-why ok">' + T(own[0]) + '</span>' : ''),
        ),
        () => seal(i, c.id, 6),
        'ad-card ' + K.plan(c, false).fit[1] + (seats[i] === c.id ? ' on' : ''),
        !!why,
      )
    }
    const seen = list.filter(({ c, why }) => !why && (look === 'all' || look === c.field)),
      shut = list.filter((v) => v.why)
    const board =
      look === 'lock'
        ? shut.length
          ? stack(shut.map(card).join(''))
          : noteBox('원서를 못 내는 곳은 없어요.')
        : [...K.fits]
            .reverse()
            .map(([name]) => {
              const all = seen.filter((v) => v.p.fit[0] === name).sort((a, b) => rank(a) - rank(b))
              if (!all.length) return ''
              const some = open === name ? all : all.slice(0, 2)
              return (
                '<h3 class="ad-group">' +
                name +
                '<small>' +
                K.fitChance[name] +
                '</small></h3>' +
                stack(some.map(card).join('')) +
                (all.length > 2
                  ? btn(
                      open === name ? '접기' : all.length - 2 + '곳 더 보기',
                      () => still('find', { open: open === name ? '' : name }),
                      'text wide',
                    )
                  : '')
              )
            })
            .join('')
    show(
      { place: 'desk', who: 'me', face: 'focus', tone: 'listen' },
      T('{이름}'),
      T(
        tone('찾기', [
          '“{나}, 거기는 아까 봤잖아.” {아이}이/가 옆에서 화면을 같이 내렸다. 나는 볼 때마다 새 학교 같다.',
          '“이걸 언제 다 봐?” {아이}이/가 벌써 지쳤다. 글씨가 작아서 나도 눈이 침침하다.',
        ]),
      ),
      '<div class="ad-table ad-seats"><p>' +
        order[i] +
        ' 원서를 낼 곳을 찾는다</p><div class="ad-envs ad-six">' +
        envelopes(seatRow(i), (n) => K.go(item, 'desk', { at: n, redo: item.redo || seats[n] != null })) +
        '</div></div>',
      K.stay(item),
    )
    K.music('autumn')
    write(
      K.head(K.span(d.apply), order[i] + ' 원서') +
        help() +
        K.small(
          K.known()
            ? K.meaning(
                seen
                  .filter((v) => v.p.fit[0] !== '무리')
                  .sort((a, b) => rank(a) - rank(b))
                  .map((v) => v.c),
                false,
              )
            : rumorLine,
        ) +
        '<div class="ad-tiny left">' +
        askButton() +
        '</div><div class="ad-kinds">' +
        [['all', '전부'], ...trackNames().map((name, n) => [n, name]), ['lock', '원서 못 내는 곳']]
          .map(([k, name]) => btn(name, () => still('find', { look: k, open: '' }), look === k ? 'on' : ''))
          .join('') +
        '</div>' +
        board +
        K.foot(btn('권해 준 곳에서 고른다', () => K.go(item, 'desk'), 'pale wide')),
    )
    item.fresh = null
  }
  function trackNames() {
    return ['글과 사회', '수학과 과학', '생명과 건강', '그림과 운동']
  }
  function help() {
    return '<details><summary>이게 다 무슨 말이에요?</summary>' + helpBody() + '</details>'
  }
  function helpBody() {
    return (
      (regular
        ? '<p>정시는 수능 성적으로 내는 원서예요. 대학이 가군, 나군, 다군으로 나뉘어 있고, ' +
          '군마다 한 장씩, 세 장까지 내요.</p>' +
          '<p>성적은 국어, 수학, 탐구의 백분위를 평균 내서 견줘요. ' +
          K.pctMeans() +
          ' 영어 등급이 낮으면 거기서 조금 깎여요. 학교마다 중요하게 보는 과목이 달라서 우리 백분위도 학교마다 조금씩 달라요.</p>'
        : '<p>수시는 수능을 보기 전에 내는 원서예요. 여섯 장까지 쓸 수 있어요. ' +
          '<b>한 곳이라도 붙으면, 거기에 안 가더라도 정시는 쓸 수 없어요.</b></p>' +
          '<p>내신으로 뽑는 곳(교과), 학교생활 기록을 보는 곳(종합), 글 시험을 보는 곳(논술), 실기 시험을 보는 곳이 있어요. ' +
          '내신 등급은 1이 가장 좋고 5까지 있어요.</p>' +
          '<p>교과는 내신만 보니까 합격선이 작년과 비슷해요. 평균 등급이 같으면 과목별 성적까지 따져요. 종합은 등급이 작년 합격선과 같아도 활동 기록이 더 좋아야 붙어요. ' +
          '논술과 실기는 시험 보는 날 하루에 많이 달려 있어서, 내신이 좋아도 떨어질 수 있어요.</p>' +
          '<p>수능에서 어느 등급까지는 받아야 붙는 곳도 있어요(수능 최저). 작년에 지원자가 적었던 곳은 그 숫자를 보고 올해 몰리기 쉬워요. ' +
          '예비 번호를 받으면 앞사람이 다른 대학으로 가야 차례가 와요. 교과는 빠지는 사람이 많고, 논술은 거의 없어요.</p>') +
      '<p>작년 합격선은 작년에 붙은 아이가 100명이라면 그중 70번째 아이의 성적이에요. 올해 합격선은 발표가 나야 알아요.</p>' +
      '<p>‘안정’은 열 명이 내면 여덟 명쯤 붙는 곳이에요. ‘적정’은 네 명쯤, ‘소신’은 한두 명쯤 붙고, ‘무리’는 거의 못 붙어요. 올해 지원자가 몰리면 작년 선으로 안정이던 곳도 적정이 될 수 있어요.</p>' +
      (regular ? '' : '<p>안정이어도 수능 최저를 못 맞추거나 시험에 빠지면 떨어져요. 올해는 면접과 논술이 같은 토요일이라 둘 다 보러 갈 수는 없어요.</p>') +
      T(
        '<p>봉투에 적힌 ‘좋아’나 ‘글쎄’는 {아이} 마음이에요. ‘담임이 권함’처럼 적힌 것은 그 원서를 쓰자고 한 사람이에요. ' +
          '직접 찾아볼 때는 {아이}이/가 관심 있는 곳에 ♥가 붙어요.</p>',
      ) +
      '<p class="sub">대학 이름은 지어낸 거예요. 합격선은 2026학년도 실제 입시 결과를 보고 비슷하게 맞췄어요. 진짜 원서를 쓸 때는 대학에서 낸 모집 안내를 보세요.</p>'
    )
  }

  // 여섯 장이 다 찼는데 안정이 없으면 한 장을 빼야 한다. 아이가 말한 곳과 추천받은 곳은 안 건드린다.
  function spare() {
    if (entries.length < 6) return null
    const like = (id) => (/별로|굳이/.test(K.feel(colleges[id], false)[1]) ? 0 : 1)
    return (
      entries
        .filter((id) => id !== talk?.id && id !== kid?.id && !colleges[id].recommended)
        .sort((a, b) => levelOf(a) * 2 + like(a) - levelOf(b) * 2 - like(b))[0] ?? null
    )
  }
  // 붙을 만한 곳이 하나도 없으면 봉투를 모으기 전에 한 장 넣을지를 두고 다툰다.
  function sure() {
    const out = spare(),
      rest = entries.filter((id) => id !== out)
    return colleges
      .filter(
        (c) => suits(s, c) && !rest.includes(c.id) && !K.blockLine(c, false, rest) && levelOf(c.id) === 3,
      )
      .map((c) => [c, (offerCosts(s, c).local ? 3 : 0) + (c.field === mainTrack(s) ? 3 : 0) + c.cut * 0.1 - (quietAt(s, c) ? 6 : 0)])
      .sort((a, b) => b[1] - a[1])[0]?.[0]
  }
  function sixth() {
    const got = item.said?.key === 'sixth',
      c = got ? null : sure(),
      out = got ? null : spare()
    if (!c && !got) return gather()
    // 이 한 장은 담임 선생님도 고개를 끄덕일 곳이라 소문으로 흐리지 않는다.
    if (c) item.sure = [...new Set([...(item.sure || []), c.id])]
    show(
      K.mood(item, {
        place: 'kitchenNight',
        who: 'family',
        speaker: 'partner',
        face: got ? 'home' : 'sulky',
        tone: got ? 'smile' : 'nag',
      }),
      T('{짝}'),
      T(
        '{짝}은/는 무조건 붙는 데를 하나는 쓰자고 하고, {아이}은/는 거긴 붙어도 안 간다고 한다. 둘 다 나보고 정하란다.',
      ),
      '',
      K.stay(item),
    )
    write(
      K.head('원서를 내기 전날', '붙을 만한 곳도 한 장 넣을까') +
        (K.phone() ? '' : lineup(-1)) +
        K.words(
          item,
          'sixth',
          c
            ? [
                {
                  say: T('“{대학} 한 장만 넣어 두자.”', { 대학: c.school }),
                  cost:
                    c.title +
                    '. ' +
                    K.gapLine(K.plan(c, false)) +
                    '.' +
                    (out == null ? '' : ' ' + colleges[out].title + ' 원서를 빼고 넣어요.'),
                  fx: '부부+3 신뢰-3 예민-3',
                  then: '{아이}은/는 넣기만 하는 거지 붙어도 안 간다고 투덜댔다. 그래도 붙을 만한 데가 한 장 들어가니 오늘은 잠이 올 것 같다.',
                  run: () => put(seats.indexOf(out ?? -1), c.id, 1),
                },
                {
                  say: '“안 갈 데는 쓰지 말자.”',
                  fx: '신뢰+4 부부-3 예민+4',
                  then: '“나중에 나한테 뭐라고 하지 마.” {짝}이/가 말했다. {아이} 편을 들기는 했는데 다 떨어지면 어쩌나 나도 겁이 난다.',
                },
              ]
            : [],
          () => btn('이대로 정한다', () => ((item.asked = true), gather()), 'gold primary wide'),
          '누구 말을 들을까?',
        ),
    )
  }
  // 마음 놓고 넣을 4년제가 없는 집에 담임 선생님이 꺼내는 봉투. 여섯 장에 들어가지 않는다.
  function seventh() {
    const list = juniorPlaces(s),
      got = item.said?.key === 'seventh',
      picked = got && item.near
    show(
      K.mood(item, { place: 'counsel', who: 'teacherMe', tone: got ? 'smile' : 'listen' }),
      advisor().name,
      T(
        got
          ? '선생님이 달력에 발표 날을 적어 줬다. 4년제 수시 발표와 같은 12월이다.'
          : '“전문대는 여섯 장에 안 들어가요. 이건 따로 하나 더 넣어요.” 선생님이 노란 봉투와 학과 안내지 세 장을 꺼내서 보여 줬다.',
      ),
      '',
      K.stay(item),
    )
    const choose = (v) => {
      item.near = v
      K.hear('stamp')
      item.said = {
        key: 'seventh',
        say: T('{학과}을/를 넣는다', { 학과: v.title }),
        then: '“여기는 내가 먼저 찾아본 데야.” {아이}이/가 뭘 배우는 데인지 신나서 설명했다. 관심이 있는 줄은 오늘 알았다.',
        fx: movedOf('열정+3 신뢰+2'),
      }
      item.still = true
      render()
    }
    const fitOf = (v) => (v.spare >= -1 ? ['안정', 'safe'] : v.spare >= -7 ? ['적정', 'even'] : ['소신', 'bold'])
    const sheet = (v) =>
      btn(
        '<span class="ad-top"><b>' +
          (v.field === mainTrack(s) ? '<i class="ad-like" title="아이가 관심 있는 쪽">♥</i>' : '') +
          v.major +
          '</b><em class="' +
          fitOf(v)[1] +
          '">' +
          fitOf(v)[0] +
          '</em></span><span class="ad-meta">' +
          v.school +
          ', ' +
          v.years +
          '년 과정. ' +
          (offerCosts(s, v).local ? '집에서 다녀요.' : '집에서 못 다녀요.') +
          '</span> <span class="ad-why">' +
          T(v.line) +
          '</span>',
        () => choose(v),
        'ad-card ad-leaf',
      )
    const movedOf = (fx) => K.movedText(applyEffects(s, fx))
    write(
      K.head('따로 내는 원서', picked ? item.near.title : '전문대 수시') +
        '<div class="ad-yellow' +
        (picked ? ' shut' : '') +
        '"><i></i><b>' +
        (picked ? item.near.school : '전문대 수시') +
        '</b><span>' +
        (picked ? item.near.major : '여섯 장과 따로 한 장') +
        '</span></div>' +
        K.small(
          '원서값은 3만 원이에요. 여기에 붙으면 4년제 정시는 쓸 수 없어요. 떨어지면 2월에 한 번 더 낼 수 있어요.',
        ) +
        (got
          ? ''
          : K.phone()
            ? K.deck(
                item,
                'seventh',
                list.map((v) => ({
                  html:
                    '<span class="ad-bt"><i>' +
                    (v.field === mainTrack(s) ? '<i class="ad-like">♥</i>' + T('{아이}이/가 관심 있는 쪽') : '전문대 ' + v.years + '년 과정') +
                    '</i><em class="' +
                    fitOf(v)[1] +
                    '">' +
                    fitOf(v)[0] +
                    '</em></span><b class="ad-bn">' +
                    v.school +
                    ' <span>' +
                    v.major +
                    '</span></b><span class="ad-meta">' +
                    v.years +
                    '년 과정, ' +
                    (offerCosts(s, v).local ? '집에서 다녀요.' : '집에서 못 다녀요.') +
                    '</span><span class="ad-why">' +
                    T(v.line) +
                    '</span>',
                  cls: fitOf(v)[1],
                  run: () => choose(v),
                })),
                { go: '이 학과를 넣는다', other: '다른 학과 보기' },
              )
            : '<div class="ad-leaves">' + list.map(sheet).join('') + '</div>') +
        (got
          ? K.words(item, 'seventh', [], () =>
              btn('원서를 다 모은다', () => ((item.passed = true), gather()), 'gold primary wide'),
            )
          : btn(
              '“4년제만 써 볼게요.”',
              () => {
                item.said = {
                  key: 'seventh',
                  say: '“4년제만 써 볼게요.”',
                  then: '“네. 전문대는 2월에도 받아요. 그때 봐도 안 늦어요.” 선생님은 별로 안 놀란 얼굴이었다. 이렇게 대답하는 집이 많은가 보다.',
                  fx: '',
                }
                item.still = true
                K.hear('page')
                render()
              },
              'pale wide',
            )),
    )
  }

  // 봉투를 다 펴 놓고 보는 자리. 옛 저장에서 마감 놀이를 하다 온 집은 벌써 낸 것이라 바꿀 수 없다.
  function send() {
    const broken = talk?.promise && !has(talk.id),
      last = s.flags.practiceTurn === s.turn,
      sent = last,
      few = !regular && !last && !broken && entries.length > 0 && entries.length < 4,
      // 5월에 받아 둔 추천을 한 장도 안 쓰면 아이가 먼저 묻는다.
      unused =
        !regular &&
        !last &&
        !broken &&
        entries.length > 0 &&
        colleges.some(
          (c) => c.recommended && s.recommendations.includes(c.school) && fitAt(s, c).level > 1,
        ) &&
        !entries.some((id) => colleges[id].recommended)
    show(
      {
        place: last ? 'screen' : 'kitchenNight',
        who: last ? 'me' : 'family',
        speaker: few && !unused ? 'partner' : 'child',
        face: 'uneasy',
        tone: 'listen',
      },
      T(few && !unused ? '{짝}' : '{이름}'),
      T(
        !entries.length
          ? regular
            ? '“정시도 안 쓸래.” {아이}이/가 원서 접수 창을 닫았다. 목소리가 크지 않아서 더 물어보지 못했다.'
            : '“수시는 안 쓰고 수능 볼래.” {아이}이/가 말했다. {짝}도 나도 말리고 싶었는데 벌써 마음을 정한 것 같다.'
          : broken
            ? '“내가 쓰자고 한 데는 없네.” {아이}이/가 봉투를 다 넘겨 보고 말했다. 화를 안 내니까 더 미안했다.'
            : sent
              ? '“낸 건 다 들어갔어.” {아이}이/가 접수증을 넘기면서 학교 이름을 소리 내어 읽었다. 이제 정말 못 바꾼다.'
              : unused
                ? '“추천받은 데는 안 써?” {아이}이/가 5월에 찍어 둔 도장 사진을 보여 줬다. 어렵게 받은 추천이라 아까운 모양이다.'
                : few
                  ? '“여섯 장까지 쓸 수 있는데 이게 다야?” {짝}이/가 물었다. {아이}은/는 됐다는데 나는 빈 봉투가 자꾸 아깝다.'
                  : tone('내기', [
                      '“누르면 진짜 못 바꾸는 거지?” {아이}이/가 물었다. 그 말을 들으니 겁이 나서 셋이 처음부터 다시 봤다.',
                      '“손에서 땀 나. 마우스 미끄러워.” {아이}이/가 바지에 손을 닦았다. 옆에서 보고만 있는데 나까지 손에 땀이 난다.',
                    ]),
      ),
      '',
      K.stay(item),
    )
    const pick = last ? null : change
    write(
      K.head(
        regular ? '1월, 정시 원서' : K.span(d.apply),
        entries.length
          ? '원서 ' + entries.length + '장, ' + (cost + (item.near ? 3 : 0)) + '만 원'
          : (regular ? '정시' : '수시') + '는 쓰지 않는다',
      ) +
        (regular ? '<div class="ad-envs">' : '<div class="ad-envs ad-slim">') +
        envelopes(regular ? slots(-1) : seatRow(-1), pick) +
        '</div>' +
        (item.near
          ? '<div class="ad-yellow shut slim"><i></i><b>' +
            item.near.title +
            '</b><span>따로 내는 전문대 원서</span></div>'
          : '') +
        (broken
          ? noteBox(
              T('{대학}은/는 꼭 내기로 {아이}과/와 약속한 곳이에요. 이대로 내면 약속을 어기게 돼요.', {
                대학: colleges[talk.id].title,
              }),
              'alert',
            )
          : '') +
        (entries.length
          ? '<p class="ad-small" data-on="' +
            (sent ? 'read' : 'pick') +
            '">' +
            (sent
              ? '접수가 모두 끝났어요. 발표는 수능이 끝나고 12월에 나와요.'
              : !regular && K.sameDay()
                ? '면접과 논술이 겹치면 한 곳은 포기해요. 접수 뒤엔 변경·환불이 안 돼요.'
                : '한번 내면 바꿀 수 없고, 떨어져도 돈은 돌려주지 않아요.') +
            '</p>'
          : noteBox(
              regular
                ? '정시도 쓰지 않으면 4년제 대학은 2월 말에 빈자리를 채울 때 한 번만 더 쓸 수 있어요(추가 모집). 전문대는 2월 말까지 원서를 받아요.'
                : '수능을 보고 나서 1월에 정시 원서 세 장을 쓸 수 있어요. 위에 있는 봉투를 누르면 지금이라도 대학을 고를 수 있어요.',
              'tip',
            )),
    )
    const back = last || !regular ? '' : btn('원서를 다시 본다', settle, 'text wide')
    if (entries.length && !regular && !last)
      return K.turn(
        stack(
          btn('오늘 낸다<small>경쟁률은 모르고 내요. 저녁은 편하게 먹어요.</small>', submit, 'option') +
            btn(
              '마지막 날까지 보고 낸다<small>그날 낮에 경쟁률이 떠요. 한 장은 바꿀 수 있어요. 대신 많이 떨려요.</small>',
              () => K.go(item, 'watch', { watched: true }),
              'option',
            ),
        ),
        '언제 낼까?',
      )
    K.turn(
      K.foot(
        btn(
          !entries.length
            ? (regular ? '정시' : '수시') + '는 안 쓴다'
            : sent
              ? '접수증을 챙긴다'
              : '원서를 낸다',
          submit,
          'gold primary wide',
        ) + back,
      ),
    )
  }
  function submit() {
    // 낼 수 없는 봉투가 섞여 있으면 빼고 다시 보여 준다. 말없이 멈추면 고장 난 줄 안다.
    const wrong = entries.filter((v, i) => K.blockLine(colleges[v], regular, entries.slice(0, i)))
    if (wrong.length) {
      for (const v of wrong) entries.splice(entries.lastIndexOf(v), 1)
      return K.go(item, 'spread', { laid: 6, at: null, redo: false, swapped: false, out: null })
    }
    const receipt = issueReceipts(s, regular, entries, fee)
    if (!receipt) return done()
    let extra = 0
    if (item.near && !juniorBid(s)) {
      sendJunior(s, item.near)
      extra = 3
      note(s, '전문대 원서도 따로 냈다', item.near.title, 'desk')
    }
    const kept = talk?.promise && !talk.resolved ? has(talk.id) : null
    const [answer, fx] = K.taking(() => {
      s.현금 -= cost + extra
      s.costs.학비 += cost + extra
      return resolveApplicationTalk(s, regular, entries)
    })
    if (regular) {
      s.admission = '정시'
      s.winterFreeze = freezeRegular(s)
    } else {
      s.scoreFreeze = freezeApplication(s)
      // 안 낸 곳의 셈도 이날 것으로 남긴다. 2월 마지막 밤에 다시 돌려 볼 때 쓴다(endChoice).
      s.flags.autumn = colleges.map((c) => earlyScore(s, c))
    }
    if (item.out != null) (s.flags.swaps ??= []).push({ year: year(s), regular, from: item.out, to: item.in })
    note(
      s,
      entries.length
        ? (regular ? '정시' : '수시') + ' 원서 ' + entries.length + '장을 냈다'
        : (regular ? '정시는' : '수시는') + ' 쓰지 않았다',
      receipt.applications.map((a) => a.label + ' ' + a.code).join(', ') ||
        (regular ? '1월에는 한 장도 안 썼다.' : '수능을 보고 1월에 다시 이야기하기로 했다.'),
      'desk',
      true,
    )
    K.hear(entries.length ? 'stamp' : 'page')
    // 한 장도 안 쓴 집에도 다음에 언제 다시 쓸 수 있는지 알려 준다.
    if (!entries.length)
      return K.already(
        (regular ? '정시' : '수시') + ' 원서를 안 냈다',
        regular
          ? '{아이}이/가 접수 창을 닫고 노트북을 덮었다. 4년제 대학은 2월 말에 남은 자리를 채울 때 한 곳에만 더 낼 수 있다. 전문대는 2월 말까지 원서를 받는다.'
          : '{아이}이/가 수시 달력을 떼고 수능 달력을 붙였다. 11월에 수능을 보고, 1월에 정시 원서를 세 장까지 쓸 수 있다.',
        fx,
        { place: 'desk', who: 'family', face: 'quiet', tone: 'smile' },
      )
    if (regular || item.watched) return K.go(item, 'rates', { fx, answer })
    K.already(
      '원서 ' + entries.length + '장을 냈다',
      answer
        ? answer + ' 이제 두 달 뒤가 수능이다.'
        : '접수 번호가 ' +
            K.count[entries.length] +
            ' 개 나왔다. {아이}이/가 하나하나 불러 주고 나는 달력에 적었다. 이제 두 달 뒤가 수능이다.',
      fx,
      { place: 'desk', who: 'family', face: kept === false ? 'quiet' : 'proud', tone: 'smile' },
    )
  }

  // 정시. 군마다 하나씩 카드로 고른다.
  function slots(now) {
    return groups.map((g, i) => ({
      id: entries.find((id) => colleges[id].group === g),
      label: g + '군',
      now: i === now,
    }))
  }
  function shortlist(g, skip) {
    const rank = (c) => {
      const p = K.plan(c, true)
      return (
        (c.field === mainTrack(s) ? 0 : 5) +
        Math.abs(p.delta - 1) * 0.35 +
        (p.near ? 0 : 1.5) +
        (c.id === talk?.id ? -9 : 0)
      )
    }
    return colleges
      .filter((c) => c.group === g && c.id !== skip && suits(s, c) && !(c.special && eligibility(s, c)))
      .sort((a, b) => rank(a) - rank(b))
  }
  // 한 군에서 세 곳만 꺼낸다. 아이 마음, 담임 선생님 말, 한 단계 위.
  function three(g) {
    const all = shortlist(g),
      plan = (c) => K.plan(c, true),
      like = (c) => (c.field === mainTrack(s) ? 0 : 5),
      best = (names) =>
        all
          .filter((c) => names.includes(plan(c).real[0]))
          .sort((a, b) => like(a) - like(b) + (b.cut - a.cut) * 0.15)[0],
      near = [...all].sort((a, b) => plan(b).delta - plan(a).delta)[0]
    const teacher = best(['안정', '적정']) || near
    const wish =
      all.find((c) => c.id === talk?.id && !talk.turnedDown) ||
      all.find((c) => !like(c) && c !== teacher && plan(c).real[0] !== '무리') ||
      all.find((c) => c !== teacher && plan(c).real[0] !== '무리')
    const now = entries.map((id) => colleges[id]).find((c) => c.group === g)
    if (teacher && !item.sure?.includes(teacher.id)) item.sure = [...(item.sure || []), teacher.id]
    return {
      teacher,
      list: [...new Set([now, wish, teacher, best(['소신']), ...all].filter(Boolean))].slice(0, 3),
    }
  }
  function pick() {
    const n = item.g ?? 0,
      g = groups[n],
      now = entries.find((id) => colleges[id].group === g)
    item.at = n
    const all = shortlist(g),
      { teacher, list } = three(g),
      locked = colleges.filter((c) => c.group === g && c.special && eligibility(s, c))
    if (K.phone() && item.more) {
      K.music('winter')
      return finder({
        title: g + '군 원서',
        tag: '직접 찾기',
        list: all.map((c) => ({ c, p: K.plan(c, true), why: '' })),
        now,
        choose: (id) => choose(id),
        back: () => still('pick', { more: false, resume: true }),
      })
    }
    show(
      { place: 'desk', who: 'me', face: 'focus', tone: 'listen' },
      T('{이름}'),
      T(
        [
          '“수능 성적으로 가는 게 이렇게 간단한 거였어?” {아이}이/가 성적표를 들고 학교 이름을 훑었다. 시험 한 번으로 정해진다니 나는 그게 더 무서웠다.',
          '“여기서 삐끗하면 어떡해?” {아이}이/가 물었다. 그래서 세 장을 쓰는 거라고 했지만 떨리는 건 나도 마찬가지다.',
          '“마지막 한 장은 마음 가는 데 쓸래.” 다군에는 학교가 적어서 한 곳에 사람이 몰린다. 하필 {아이} 마음도 거기에 가 있다.',
        ][n],
      ),
      K.phone() ? '' : '<div class="ad-table ad-seats"><p>' +
        '가군, 나군, 다군에 한 장씩, 한 장에 4만 원</p><div class="ad-envs three">' +
        envelopes(slots(n), change) +
        '</div></div>',
      K.stay(item),
    )
    K.music('winter')
    function choose(id) {
      const old = entries.find((v) => colleges[v].group === g)
      if (old != null) entries.splice(entries.indexOf(old), 1)
      if (id != null) entries.push(id)
      item.fresh = id
      K.hear(id == null ? 'page' : 'letter')
      item.held = [...(item.held || []).filter((v) => v !== now), ...(id == null ? [] : [id])]
      if (id != null && id !== now) (item.by ??= {})[id] = id === teacher?.id ? 2 : 6
      settle()
    }
    const whyOf = (c) => (c === teacher && !/own/.test(reason(-1, c)[1]) ? ['담임 선생님이 짚어 준 곳이에요.', 'ok'] : reason(-1, c))
    if (K.phone()) {
      write(
        K.head('1월, 정시 원서', g + '군 원서', '', { help: helpBody() }) +
          (K.known() || list.every((c) => item.sure?.includes(c.id)) ? '' : '<p class="ad-small">' + rumorLine + '</p>') +
          K.deck(item, 'pick' + g, list.map((c) => offerCell(c, whyOf(c), c.id === now, () => choose(c.id))), { go: '여기에 쓴다' }) +
          K.links(
            [
              btn('직접 찾아본다', () => still('pick', { more: true, open: '' }), 'text'),
              now == null ? '' : btn('이 봉투는 비운다', () => choose(null), 'text'),
              list.some((c) => c.id === now) ? '' : btn('안 바꾼다', settle, 'text'),
              askButton(),
            ],
            'pick',
          ),
      )
      item.fresh = null
      return
    }
    write(
      K.head('1월, 정시 원서', order[n] + ' 원서, ' + g + '군') +
        (item.more
          ? help() +
            K.small(K.known() ? K.meaning(all, true) : rumorLine) +
            stack(
              all
                .map((c) =>
                  btn(
                    K.cardBody(
                      c,
                      true,
                      c.id === now ? '<span class="ad-why ok">지금 고른 곳이에요.</span>' : '',
                    ),
                    () => choose(c.id),
                    'ad-card ' + K.plan(c, true).fit[1] + (c.id === now ? ' on' : ''),
                  ),
                )
                .join(''),
            ) +
            (locked.length
              ? K.small('원서를 못 내는 곳: ' + locked.map((c) => c.title + '(' + c.special + ')').join(', '))
              : '')
          : hint(list) +
            '<div class="ad-offers">' +
            list
              .map((c) =>
                K.offerCard(
                  c,
                  true,
                  {
                    why: whyOf(c),
                    feel: K.feel(c, regular),
                    on: c.id === now,
                  },
                  () => choose(c.id),
                ),
              )
              .join('') +
            '</div>') +
        '<div class="ad-tail"><div class="ad-acts">' +
        btn('이 한 장은 안 쓴다', () => choose(null), 'pale') +
        btn('안 바꾸고 돌아간다', settle, 'pale') +
        '</div><div class="ad-tiny">' +
        btn(item.more ? '세 곳만 본다' : '내가 찾아본다', () => still('pick', { more: !item.more }), 'text') +
        askButton() +
        '</div></div>',
    )
    item.fresh = null
  }

  // 마감 날 낮의 경쟁률은 거짓말을 잘한다. 진짜는 단톡방에 이름이 얼마나 나오는지에 있다.
  // 발표하는 달의 셈을 미리 돌려, 합격선이 오를 곳일수록 끝에 사람이 몰리게 한다.
  function heat(id) {
    const c = colleges[id],
      flags = { ...s.flags, finalists: null, forgone: undefined }
    const then = regular
      ? { turn: s.turn + 1, regular: [id], winterFreeze: null }
      : { turn: s.turn + 3, picks: [id], scoreFreeze: null, flags }
    const [r] = evaluateOffers({ ...s, ...then }, regular)
    const base = regular ? c.cut : c.bar,
      push = limit(regular ? (r.cut - base) / 8 + 0.5 : (r.cut - base) / 14 + 0.45, 0, 1),
      size = regular ? 1 : { 교과: 1.5, 종합: 2.3, 논술: 9, 실기: 4 }[c.kind],
      wide = 1.7 + Math.max(0, base - 58) / 14
    const noon =
      push > 0.62
        ? 0.5 + roll(s, '낮 경쟁률' + id) * 0.45
        : push > 0.36
          ? 1 + roll(s, '낮 경쟁률' + id) * 0.8
          : 1.4 + roll(s, '낮 경쟁률' + id) * 1.1
    const end = Math.max(noon + 0.3, 0.7 + wide * (0.4 + push * push * 2.1))
    const talk =
      push > 0.62
        ? [
            '단톡방에 “거기 쓰는 사람 없대”라는 말이 자꾸 올라온다.',
            '학교에서 알게 된 엄마가 전화해서 “거기 쓰는 사람 없더라. 우리는 안 써” 했다.',
            '입시 카페에서 이 학교 글을 이천 명이 봤다.',
            '회사 옆자리에서도 “거기 괜찮다며?” 하고 물었다.',
            '최 실장이 다른 집에도 이 학교를 권했다고 한다.',
          ]
        : push > 0.36
          ? [
              '단톡방에 이 학교 이름이 한 번 나왔다.',
              '아는 집이 여기를 쓰려다가 다른 데로 바꿨다.',
              '최 실장은 “무난하죠”라고 했다. 좋다는 건지 아닌지 모르겠다.',
              '입시 카페에 여기 냈다는 글이 두어 개 있다.',
              '{이웃} 엄마한테 물었더니 “거기? 글쎄, 잘 모르겠네” 했다.',
            ]
          : [
              '아무도 이 학교 얘기를 안 한다.',
              '단톡방에서 다들 “거기는 무서워서 못 써” 했다.',
              '입시 카페에 이 학교를 묻는 글이 하나 있는데 답이 안 달렸다.',
              '검색을 해 봤더니 작년 글만 나온다.',
              '{이웃} 엄마가 “거길 왜?” 하고 되물었다.',
            ]
    // 같은 소문이 두 줄에 나오면 지어낸 티가 난다. 한 번 들은 말은 다른 봉투에 다시 쓰지 않는다.
    const told = (item.rumor ??= {}),
      used = Object.values(told),
      fresh = talk.filter((v) => !used.includes(v))
    told[id] ??= pickOne(s, '소문' + id, fresh.length ? fresh : talk)
    return {
      push,
      // 작년 마지막 숫자를 같이 보여 준다. 지금이 그보다 한참 낮으면 비었거나, 곧 몰리거나 둘 중 하나다.
      past: round(size * (0.7 + wide * (0.8 + roll(s, '작년 경쟁률' + id) * 0.25)) * (!regular && quietAt(s, c) ? 0.45 : 1)),
      noon: round(noon * size),
      end: round(end * size),
      talk: told[id],
    }
  }
  function rateRow(id, h, end = false, run = null) {
    const cls = 'ad-rate' + (h.noon < 1 ? ' empty' : ''),
      body =
        '<b>' +
        colleges[id].title +
        '</b><span>작년 <small>최종 </small>' +
        h.past.toFixed(1) +
        '<small> 대 1</small></span><strong' +
        (end ? ' data-from="' + h.noon + '" data-to="' + h.end + '"' : '') +
        '>' +
        h.noon.toFixed(1) +
        '</strong><i>대 1</i>' +
        (end
          ? ''
          : '<p>' +
            T(h.talk) +
            (run && talk?.promise && talk.id === id ? T(' {아이}과/와 꼭 내기로 약속한 곳이다.') : '') +
            '</p>')
    return run
      ? btn(body.replace(/<(\/?)p>/g, '<$1em>'), run, cls + ' pick')
      : '<div class="' + cls + '">' + body + '</div>'
  }
  // 네 장이 넘으면 휴대폰에서 한 줄에 다 넣어 덜 밀게 한다.
  function rateList(rows) {
    return '<div class="ad-rates' + (rows.length > 3 ? ' many' : '') + '">' + rows.join('') + '</div>'
  }
  function watch() {
    const list = entries.map((id) => [id, heat(id)]),
      empty = list.some(([, h]) => h.noon < 1),
      [thin, low] = list.slice().sort((a, b) => a[1].noon / a[1].past - b[1].noon / b[1].past)[0]
    show(
      {
        // 단톡방 그림은 한밤이다. 오후 두 시라 낮 거실에 셋을 앉힌다.
        place: 'living',
        light: 'day',
        who: 'family',
        face: 'uneasy',
        tone: 'listen',
        alarm: item.swapped ? '' : 'chat',
      },
      T(item.swapped ? '{이름}' : '{짝}'),
      T(
        item.swapped
          ? '“바꿨다. 이제 그만 봐.” {아이}이/가 창을 닫았다. 내가 또 바꾸자고 할까 봐서다.'
          : empty
            ? '“여기 봐. 1 대 1도 안 돼. 이거 그냥 붙는 거 아니야?” {짝}이/가 좋아했다. 마감까지 네 시간이나 남아서 모르는 일이다.'
            : low.noon < low.past * 0.4
              ? '“{대학}이/가 작년에 {작년} 대 1이었는데 지금 {지금} 대 1이야. 올해는 쓰는 사람이 적은 거야, 아니면 이따 몰린다는 거야?” {짝}이/가 물었다. 그걸 알면 이렇게 고민할 일도 없다.'
              : (low.noon < low.past * 0.95
                  ? '“작년보다 낮네. 아직은.” {짝}이/가 좋아하다 말았다. '
                  : '“벌써 작년만큼 왔네.” {짝}이/가 걱정스럽게 말했다. ') +
                '여섯 시까지 네 시간이 남았고, 이제부터 경쟁률은 안 보여 준다.',
        { 대학: colleges[thin].school, 작년: low.past.toFixed(1), 지금: low.noon.toFixed(1) },
      ),
      '',
      K.stay(item),
    )
    K.music('tense')
    write(
      K.head((regular ? '정시' : '수시') + ' 마지막 날', '오후 2시의 경쟁률') +
        (K.phone() ? '' : rateList(list.map(([id, h]) => rateRow(id, h)))) +
        (item.swapped
          ? noteBox('한 장을 바꿨어요. 이제 더는 못 바꿔요.', 'tip')
          : K.small(
              '작년보다 한참 낮으면 정말 쓰는 사람이 적은 곳이거나, 이따 한꺼번에 몰릴 곳이에요. ' +
                '사람들이 자꾸 말하는 곳일수록 마지막에 경쟁률이 많이 올라요.',
            )) +
        // 휴대폰에서는 표를 보면서 바로 고른다. 풀이는 그 앞 장에서 읽는다.
        (K.phone() && !item.swapped ? rateList(list.map(([id, h]) => rateRow(id, h))).replace('<div ', '<div data-on="pick" data-open="경쟁률을 본다" ') : ''),
    )
    if (item.swapped)
      return K.turn(K.foot(btn('이대로 낸다 (' + cost + '만 원)', submit, 'gold primary wide')))
    if (K.phone())
      return K.turn(
        '<div class="stack ad-half">' +
          btn('한 장만 바꾼다', () => K.go(item, 'swap', { from: null }), 'option') +
          btn('이대로 낸다', submit, 'option') +
          '</div>' +
          (regular ? btn('원서를 다시 본다', settle, 'text wide') : ''),
        '네 시간 뒤면 접수가 끝난다. 지금 한 장은 바꿀 수 있다.',
      )
    K.turn(
      stack(
        btn(
          '이대로 낸다<small>' + entries.length + '장에 ' + cost + '만 원이에요.</small>',
          submit,
          'option',
        ) +
          btn(
            '한 장만 바꾼다<small>숫자를 보고 딱 한 번 바꿀 수 있어요.</small>',
            () => K.go(item, 'swap', { from: null }),
            'option',
          ),
      ) + (regular ? btn('원서를 다시 본다', settle, 'text wide') : ''),
      '네 시간 뒤면 접수가 끝난다. 어떻게 할까?',
    )
  }
  function swap() {
    const from = entries.length === 1 ? entries[0] : item.from
    show(
      {
        place: 'living',
        light: 'day',
        who: 'family',
        speaker: from == null ? 'child' : 'partner',
        face: 'startled',
        tone: 'awkward',
      },
      T(from == null ? '{이름}' : '{짝}'),
      T(
        from == null
          ? '“지금 바꾼다고?” {아이}이/가 깜짝 놀라서 바로 앉았다. 벌써 두 시 십칠 분이다.'
          : '“빨리, 빨리.” {짝}이/가 옆에서 재촉하니까 더 정신이 없다.',
      ),
      '',
      K.stay(item),
    )
    const back = btn('안 바꾸고 돌아간다', () => K.go(item, 'watch', { resume: true }), 'text wide')
    // 방금 본 표를 그대로 두고 그 줄을 눌러 뺀다. 소문을 외워서 고르게 하지 않는다.
    if (from == null) {
      write(
        K.head((K.phone() ? '' : (regular ? '정시' : '수시') + ' 마지막 날, ') + '오후 2시 17분', '어느 원서를 뺄까?', 'mute') +
          '<p class="ad-small" data-on="pick">뺄 대학을 누르면 그 대신 낼 수 있는 곳이 나와요.</p>' +
          rateList(entries.map((id) => rateRow(id, heat(id), false, () => K.go(item, 'swap', { from: id })))),
      )
      return K.turn(back)
    }
    const swapTo = (c) => {
      entries.splice(entries.indexOf(from), 1, c.id)
      if (!regular) seats[seats.indexOf(from)] = c.id
      K.hear('letter')
      K.go(item, 'watch', { swapped: true, from: null, out: from, in: c.id })
    }
    if (K.phone())
      return write(
        K.head(colleges[from].title + ' 대신', regular ? colleges[from].group + '군에서 한 곳 고르기' : '어디에 낼까', 'mute') +
          K.deck(
            item,
            'swap' + from,
            instead(from)
              .slice(0, 4)
              .map((c) => {
                const h = heat(c.id)
                return offerCell(c, [T(h.talk), 'own'], false, () => swapTo(c), {
                  chance: false,
                  most: 3,
                  more: '<span class="ad-now">지금 <b>' + h.noon.toFixed(1) + ' 대 1</b>, 작년 최종 ' + h.past.toFixed(1) + ' 대 1</span>',
                })
              }),
            { go: '이곳으로 바꾼다' },
          ) +
          K.links([btn('안 바꾸고 돌아간다', () => K.go(item, 'watch', { resume: true }), 'text')], 'pick'),
      )
    write(
      K.head(
        colleges[from].title + ' 대신',
        regular ? colleges[from].group + '군에서 한 곳 고르기' : '어디에 낼까',
      ) +
        stack(
          instead(from)
            .slice(0, 4)
            .map((c) => {
              const h = heat(c.id)
              return btn(
                K.cardBody(
                  c,
                  regular,
                  '<span class="ad-why"><b>지금 ' +
                    h.noon.toFixed(1) +
                    ' 대 1</b> (작년 최종 ' +
                    h.past.toFixed(1) +
                    '). ' +
                    T(h.talk) +
                    '</span>',
                  true,
                ),
                () => swapTo(c),
                'ad-card ' + K.plan(c, regular).fit[1],
              )
            })
            .join(''),
        ) +
        back,
    )
  }
  function instead(from) {
    if (regular) return shortlist(colleges[from].group, from).filter((c) => !entries.includes(c.id))
    const rest = entries.filter((id) => id !== from),
      was = K.plan(colleges[from], false)
    const rank = (c) => {
      const p = K.plan(c, false)
      return (
        (c.field === colleges[from].field ? 0 : 4) +
        Math.abs(p.delta - was.delta) * 0.3 +
        (p.floor === false ? 5 : 0)
      )
    }
    return colleges
      .filter((c) => c.id !== from && suits(s, c) && !entries.includes(c.id) && !K.blockLine(c, false, rest))
      .sort((a, b) => rank(a) - rank(b))
  }
  function rates() {
    const list = entries.map((id) => [id, heat(id)]),
      top = list.slice().sort((a, b) => b[1].end / b[1].noon - a[1].end / a[1].noon)[0]
    const burst = top[1].end >= top[1].noon * 2.4,
      next = regular && entries.some((id) => s.winterFreeze?.[id]?.type === '단계형') ? 'winterStage' : null
    const shown = item.shown
    show(
      { place: 'living', who: 'family', face: shown && burst ? 'startled' : 'uneasy', tone: 'listen' },
      T(shown && burst ? '{짝}' : '{이름}'),
      T(
        !shown
          ? (item.answer ? item.answer + ' ' : lostMail() ? '' : '다 냈다. ') +
              // 수시와 정시를 다 쓰는 집이 넉 달 만에 같은 말을 또 듣지 않게 한다.
              (regular ? '마지막 경쟁률이 뜨려면 10분을 더 기다려야 한다. {짝}이/가 저녁을 하다 말고 와서 불 껐냐고 묻고는 그대로 앉았다.' : '여섯 시 십 분에 마지막 경쟁률이 뜬다고 한다. 이제 봐도 못 바꾸는데 셋 다 화면 앞에 있다.')
          : burst
            ? regular
              ? '“낮에는 {낮} 대 1이라고 그렇게 좋아했는데.” {짝}이/가 의자에 도로 앉았다. 우리만 그 숫자를 본 게 아니었다.'
              : '“{낮}이었는데? 네 시간 만에?” {짝}이/가 화면을 다시 불러왔다. 몰릴 거라고는 했지만 이 정도일 줄은 몰랐다.'
            : regular
              ? '낮보다 조금 올랐다. {아이}이/가 “이 정도면 괜찮은 거지?” 하고 물어서 괜찮다고 했다. 사실 나도 잘 모른다.'
              : '“이 정도면 많이 늘어난 거야?” {아이}이/가 낮에 적어 둔 숫자와 번갈아 봤다. 나는 조금이라고 하고 {짝}은/는 많이라고 해서 {아이}만 더 헷갈리게 했다.',
        { 낮: top[1].noon.toFixed(1) },
      ),
      '',
      K.stay(item),
    )
    K.music(!shown ? 'tense' : regular ? 'winter' : 'autumn')
    write(
      K.head(
        (regular ? '정시' : '수시') + ' 마지막 날, 오후 6시',
        shown ? '마지막 경쟁률' : '원서 ' + entries.length + '장을 냈다',
      ) +
        // 접수비는 처음 한 번만 적는다. 다음 화면에도 적으면 두 번 낸 것처럼 보인다.
        K.chips(shown ? '' : item.fx || '') +
        '<div id="ad-rates">' +
        rateList(list.map(([id, h]) => rateRow(id, shown ? { ...h, noon: h.end } : h, !shown))) +
        '</div>' +
        (shown
          ? K.small(
              (burst && top[1].push > 0.62 ? '오후 내내 사람들 입에 오르내리던 곳에 마지막에 원서가 몰렸어요. ' : '') +
                '경쟁률이 높으면 합격선도 올라가요. 발표는 ' +
                (regular ? '2월에' : '수능이 끝나고 12월에') +
                ' 나와요.',
            )
          : '') +
        K.foot(
          shown
            ? btn(
                next ? '면접 명단을 기다린다' : regular ? '2월 발표를 기다린다' : '이제 수능을 준비한다',
                // 면접 명단은 원서를 내고 두 주쯤 지나서 나온다.
                () => (next ? openLater({ kind: next, week: 3 }) : done()),
                'gold primary wide',
              )
            : btn(
                '마지막 경쟁률을 본다',
                () => {
                  $('ad-foot').innerHTML = '<p class="ad-hold">…</p>'
                  K.countUp(item, () => still('rates', { shown: true }))
                },
                'gold primary wide',
              ),
        ),
    )
  }
}
// 10월. 면접을 보러 오라는 학교가 어디인지 하나씩 열어 본다. 이날은 부모가 먼저 보고 말해 준다.
function shortlistView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    list = s.picks.filter((id) => hasInterview(colleges[id]))
  if (!list.length) return done()
  const n = (item.opened ??= 0),
    over = n >= list.length,
    invited = (id) => eligibleForTest(s, id)
  const seen = list.slice(0, n).map(invited),
    now = seen.at(-1),
    yes = seen.filter(Boolean).length
  // 재수하는 해에는 학교가 아니라 학원이나 독서실에서 전화한다. 기숙 학원은 휴대폰을 맡겨서 사무실 전화를 쓴다.
  const again = year(s) >= 10,
    dorm = again && s.repeatMode === 3,
    away = {
      어디: s.repeatMode === 2 ? '학원' : '독서실',
      해: again ? '3' : '2',
    }
  // 명단은 하루 동안 학교마다 다른 때에 뜬다. 순간마다 자리도 듣는 사람도 달라서 같은 말이 두 번 나올 일이 없다.
  // [때, 자리, 앞에 있는 사람, 이름이 있을 때, 이름이 없을 때, 그림에 더할 것]
  const start = dorm
    ? '“서류 결과 오늘 나온대. 학원 전화라 오래 못 써. {나}가 보고 말해 줘.” 점심시간에 모르는 번호로 전화가 왔다. 받을까 말까 하다가 받았더니 {아이}였다.'
    : again
      ? '“서류 결과 오늘 나온대. 재수해도 이건 못 보겠어. {나}가 먼저 봐 줘.” 점심시간에 {아이}이/가 {어디} 계단에서 전화했다. 나도 회사 계단으로 나갔다.'
      : '“서류 결과 오늘 나온대. 나는 못 보겠어. {나}가 먼저 보고 말해 줘.” 점심시간에 {아이}이/가 학교 계단에서 전화했다. 나도 회사 계단으로 나갔다.'
  const call = { tone: 'call' },
    apart = on(s, 'separate')
  const day = !again
    ? [
        [
          '낮 12시 40분',
          'hallway',
          'child',
          '“면접 보러 오래.” 말하자마자 {아이}이/가 소리를 질러서 전화기를 귀에서 뗐다.',
          '“여기는 이름이 없네.” 맨 위부터 다시 훑어보고 말해 줬다. {아이}은/는 “알았어. 나 수업 들어가.” 했다. 괜찮은 척하는 목소리라 더 마음이 쓰였다.',
          call,
        ],
        [
          '오후 2시',
          'office',
          'meOnly',
          '회의 들어가기 직전에 {대학} 명단이 떴는데 {아이} 이름이 있었다. ‘너 있다’라고 보냈더니 수업 시간인데도 바로 답이 왔다. 회의 내내 웃음이 나서 혼났다.',
          '회의 중에 몰래 {대학} 명단을 봤는데 {아이} 이름이 없었다. 뭐라고 보낼지 몰라 썼다 지웠다 하는데 {아이}한테서 먼저 없냐고 문자가 왔다.',
        ],
        [
          '저녁 6시 반',
          'busStop',
          'meOnly',
          '퇴근길 버스에서 {대학} 명단을 열었다가 이름을 보고 나도 모르게 소리를 냈다. 사람들이 쳐다봐서 창피했는데 그래도 좋았다.',
          '퇴근길 버스에서 {대학} 명단을 아무리 봐도 {아이} 이름이 없었다. 집에 전화했더니 {아이}이/가 내 목소리만 듣고 벌써 알아챈 것 같았다.',
          { light: 'dusk', tag: '퇴근길 버스' },
        ],
        [
          '저녁 8시',
          'kitchenNight',
          'child',
          '“나 여기 면접 보러 가!” {아이}이/가 밥 푸던 주걱을 내려놓고 휴대폰부터 보여 줬다. 저녁 먹는 내내 그 얘기만 했다.',
          '저녁을 먹는데 {대학} 명단이 떴다. {아이}이/가 한 번 보고 휴대폰을 엎었다. “밥 먹고 얘기하면 안 돼?” 그러자고 하고 저녁 내내 다른 얘기만 했다.',
        ],
        [
          '밤 9시',
          'living',
          'meOnly',
          '{짝}한테 전화해서 {대학}에서 면접 보러 오란다고 했다. 휴가 내고 같이 가겠다고 한다. 좋아하는 게 목소리에서 다 티가 났다.',
          '{짝}한테 전화해서 {대학} 명단에 이름이 없다고 했다. {짝}은/는 잠깐 말이 없다가 {아이}은/는 어떠냐고부터 물었다.',
          call,
        ],
        [
          '밤 11시',
          'room',
          'child',
          '밤 열한 시에 {아이} 방에 가 봤더니 이불 속에서 벌써 명단을 보고 있었다. “나 여기 붙을 것 같아.” 아직 면접도 안 봤는데 벌써 신이 났다.',
          '밤 열한 시에 {아이}이/가 방에서 나왔다. “{대학}은/는 이름이 없더라.” 물만 마시고 도로 들어갔다. 따라 들어가 볼까 하다가 그냥 뒀다.',
        ],
      ]
    : [
        [
          '낮 12시 40분',
          'academy',
          'child',
          '“면접 보러 오래.” “…진짜지? 작년 거 보고 있는 거 아니지?” 올해 것이 맞다고 몇 번을 말해 줬다.',
          '“여기는 이름이 없네.” 그랬더니 {아이}이/가 “…응. 나 들어가 볼게.” 했다. 목소리에 힘이 하나도 없어서 전화를 끊고도 계속 마음에 걸렸다.',
          call,
        ],
        [
          '오후 2시',
          'elevator',
          'meOnly',
          '회사 엘리베이터에서 {대학} 명단을 열었더니 {아이} 이름이 있었다. 회사에는 재수 얘기를 안 해서 자랑도 못 하고 혼자 좋아했다.',
          '회사 엘리베이터에서 {대학} 명단을 봤는데 {아이} 이름이 없었다. 자리에 돌아와서도 한참 일이 손에 안 잡혔다.',
          { tag: '회사 엘리베이터' },
        ],
        [
          '저녁 6시 반',
          'busStop',
          'meOnly',
          '퇴근길 버스에서 {대학} 명단에 있는 {아이} 이름을 찾았다. 보고 또 보다가 내릴 데를 지나쳐서 걸어서 돌아왔는데 하나도 힘들지 않았다.',
          '정류장에 앉아서 {대학} 명단을 봤는데 {아이} 이름이 없었다. 그대로 들어가면 얼굴에 다 티가 날 것 같아서 동네를 한 바퀴 돌고 들어갔다.',
          { light: 'dusk' },
        ],
        [
          '저녁 7시',
          'kitchenNight',
          'meOnly',
          '할머니가 전화로 {대학}에서 오라고 하더냐고 물으셨다. 그렇다고 했더니 벌써 붙은 줄 아신다. 면접이 남았다고 다시 말씀드렸다.',
          '할머니가 전화로 물으셨다. “{대학}에서 오라더냐?” 이름이 없다고 했더니 토요일에 고기 구워 줄 테니 {아이} 데리고 오라고 하셨다.',
          call,
        ],
        [
          '밤 9시',
          'living',
          apart ? 'meOnly' : 'couple',
          apart
            ? '{짝}한테 전화해서 {대학} 명단에 {아이} 이름이 있다고 했다. 못 믿겠는지 캡처해서 보내 달라고 한다. 보내 줬더니 바로 다시 전화가 왔다.'
            : '{짝}한테 {대학} 명단을 보여 줬더니 진짜 있다면서 몇 번을 다시 봤다. {짝}이/가 이렇게 좋아하는 건 오랜만에 봤다.',
          '{짝}한테 {대학}은/는 이름이 없다고 했다. 둘 다 할 말이 없어서 내일 아침에 끓일 국 얘기만 하다가 잤다.',
          apart ? call : {},
        ],
        [
          '밤 10시',
          dorm ? 'kitchenNight' : 'room',
          dorm ? 'meOnly' : 'child',
          '밤 열 시에 {아이}한테 {대학}에서 오란다고 말해 줬다. {아이}은/는 “언제?” 하고 물어 놓고 대답도 안 듣고 웃었다. 그 얼굴을 보니 살 것 같았다.',
          '밤 열 시에 {아이}한테 {대학}은/는 이름이 없다고 말해 줬다. “알아. {나} 얼굴 보고 알았어.” 그러고 방으로 들어갔다.',
          dorm ? call : {},
        ],
      ]
  const [, place, who, some, none, more = {}] = day[Math.max(0, n - 1)] || day[5],
    line = !n ? start : now ? some : none
  show(
    K.mood(item, {
      place: n ? place : 'office',
      who: n ? who : 'meOnly',
      face: !n ? 'uneasy' : now ? 'cheer' : 'quiet',
      tone: n ? (now ? 'smile' : 'listen') : 'call',
      alarm: n ? '' : 'phone',
      ...(n ? more : {}),
    }),
    // 혼자 명단을 보는 자리에서는 아이가 말하는 것이 아니다.
    n && who === 'meOnly' ? '나' : T('{이름}'),
    T(line, { ...away, 대학: n ? colleges[list[n - 1]].school : '' }),
    '',
    K.stay(item),
  )
  K.music('wait')
  const rows = list
    .map((id, i) => {
      // 휴대폰에서는 방금 나온 곳과 이제 나올 곳만 적는다. 다섯 곳을 늘 다 적으면 읽을 것이 많다. 다 나온 뒤에는 한데 모아 보인다.
      if (K.phone() && n < list.length && (i < n - 1 || i > n)) return ''
      const state = i >= n ? (i === n ? 'now' : 'shut') : invited(id) ? 'win' : 'out'
      const word = {
        now: i ? day[i][0] + '에 나와요' : '지금 나왔어요',
        shut: day[i]?.[0] + '에 나와요',
        win: '면접 보러 오래요',
        out: '이름이 없어요',
      }[state]
      return (
        '<div class="ad-row ' +
        state +
        (i === n - 1 ? ' fresh' : '') +
        '"><b>' +
        colleges[id].title +
        '</b><em>' +
        word +
        '</em></div>'
      )
    })
    .join('')
  const options = yes
    ? [
        {
          say: '“면접관은 {나}가 해 줄게.”',
          fx: '집중+3 신뢰+3 체력-4',
          then: '“지원 동기가 뭐죠?” 목소리를 깔고 물었더니 {아이}이/가 웃어서 처음부터 다시 했다. 몇 번 하니까 대답이 제법 나온다.',
        },
        {
          say: '“면접 학원을 알아보자.”',
          fx: '집중+5 정보+2 현금-40',
          then: '이틀에 40만 원이었다. {아이}은/는 거기서 문 여는 법과 앉는 법까지 배워 왔다. 그게 40만 원어치인지는 잘 모르겠다.',
        },
        {
          say: '“떨지만 않으면 돼.”',
          fx: '열정+2 스트레스+3',
          then: '“떨지 말라고 하면 더 떨려.” 듣고 보니 그렇다. 도와준다고 한 말인데 더 긴장만 시켰다.',
        },
      ]
    : [
        {
          say: '“이제 수능만 보면 되네.”',
          fx: '열정+3 스트레스+3',
          then: dorm
            ? '“방금 떨어졌는데 벌써 수능 얘기야?” {아이}이/가 서운해했다. 저녁에 다시 전화해서는 “근데 {나} 말이 맞긴 해” 하고 끊었다.'
            : '“방금 떨어졌는데 벌써 수능 얘기야?” {아이}이/가 서운해했다. 자려고 누웠는데 문자가 왔다. ‘근데 {나} 말이 맞긴 해.’',
        },
        {
          say: dorm ? '“나오는 날 뭐 먹고 싶어?”' : n > 3 ? '“내일 저녁에 뭐 먹고 싶어?”' : '“저녁에 뭐 먹고 싶어?”',
          fx: '현금-4 신뢰+3 스트레스-3',
          then: '“김치찌개. 집에서 한 거.” 고기를 평소보다 듬뿍 넣고 끓였다. {아이}이/가 밥을 두 그릇 먹었다.',
        },
        {
          say: '“동아리를 더 할 걸 그랬나.”',
          fx: '예민-3 신뢰-5',
          then: T(
            '{아이}이/가 왜 이제 와서 그러냐고 쏘아붙였다. {해}년 전에 동아리는 시간 낭비라고 한 게 나라서 할 말이 없었다.',
            away,
          ),
        },
      ]
  write(
    K.head(
      '10월 서류 결과' + (n && !over ? ', ' + day[n - 1][0] : ''),
      over ? (yes ? '면접을 보러 간다' : '면접은 없다') : '면접 보러 오라는 곳은 어디일까',
    ) +
      '<p class="ad-small" data-on="' +
      (n ? 'spare' : 'read') +
      '">대학에서 학교생활 기록을 먼저 보고 몇 명만 불러 면접을 봐요. 면접을 봐도 떨어질 수 있어요. 마지막 결과는 12월에 나와요.</p>' +
      '<div class="ad-called' +
      (over && list.length > 3 ? ' two' : '') +
      '">' +
      rows +
      '</div>' +
      (K.phone() && !over && n < list.length - 1 ? '<p class="ad-small">그다음에 ' + K.count[list.length - n - 1] + ' 곳 결과가 더 나와요.</p>' : '') +
      (over
        ? K.words(item, 'shortlist', options, () =>
            btn(
              K.sameDay() ? '수험표 날짜를 맞춰 본다' : '남은 시험을 준비한다',
              () => done(K.sameDay() ? 'clash' : null),
              'gold primary wide',
            ),
          )
        : K.foot(
            btn(
              T((n ? day[n][0] + ', ' : '') + '{학교} 명단을 본다', { 학교: colleges[list[n]].school }),
              () => {
                item.opened = n + 1
                item.still = true
                K.hear(invited(list[n]) ? 'up' : 'down')
                render()
              },
              'gold primary wide',
            ),
          )),
  )
}
// 면접과 글 시험이 같은 토요일에 잡혔다. 한 곳에 가면 다른 곳은 떨어진다.
function clashView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    pair = K.sameDay()
  if (!pair) return done()
  const [talkId, writeId] = pair,
    wished = currentApplicationTalk(s, false)?.id
  const like = pair.includes(wished) ? wished : s.temper.social ? talkId : writeId
  const word = pair.includes(wished)
    ? '“{대학}은/는 내가 고른 데잖아. 나 거기 갈래.”'
    : s.temper.social
      ? '“나는 면접 갈래. 말은 하다가 고칠 수 있잖아.”'
      : '“나는 논술 갈래. 글은 지우고 다시 쓸 수 있잖아.”'
  show(
    { place: 'kitchen', who: 'family', face: 'uneasy', tone: 'listen' },
    T('{짝}'),
    '“택시 타면 되지 않아?” “토요일 오후에?” 앞 시험이 끝나고 뒤 시험까지 75분인데 가는 데만 70분이다. 차라도 막히면 둘 다 놓친다.',
    '',
    K.stay(item),
  )
  const card = (id, i) => {
    const c = colleges[id],
      other = colleges[pair[1 - i]]
    return btn(
      K.cardBody(
        c,
        false,
        '<span class="ad-why own"><b>토요일 ' + (i ? '오후 3시, 논술' : '낮 1시, 면접') + '</b></span>',
        K.phone(),
      ),
      () =>
        ask(
          T('{대학}에 갈까요?', { 대학: c.school }),
          T('같은 날이라 {대학}에는 못 가요. 시험을 안 보면 떨어져요.', { 대학: other.school }),
          () => {
            const heard = id === like
            s.flags.forgone = other.id
            K.finish(
              T('{대학} 시험으로 정했다', { 대학: c.title }),
              T(
                heard
                  ? '“그럼 이건 안 쓰는 거지?” {아이}이/가 {대학} 수험표를 들고 물었다. 안 쓴다고 했더니 뒷면에다 새 시간표를 짰다.'
                  : '“알았어. {나} 말이 맞겠지.” 순순히 알겠다고 하니까 오히려 겁이 났다. 잘못되면 다 내 탓 같을 것이다.',
                { 대학: other.school },
              ),
              heard ? '신뢰+3 열정+1' : '신뢰-3 스트레스+3',
              {
                place: 'kitchen',
                who: 'family',
                face: heard ? 'home' : 'quiet',
                tone: heard ? 'smile' : 'listen',
              },
              null,
              true,
            )
          },
          '여기로 간다',
        ),
      'ad-card ' + K.plan(c, false).fit[1],
    )
  }
  write(
    K.head('11월 넷째 토요일', '두 시험이 겹쳤다') +
      K.bubble('child', T(word, { 대학: colleges[like].school })) +
      stack(pair.map(card).join('')),
  )
}
// 실기 시험 대기실. 손을 풀수록 익숙해지지만 힘이 준다. 네 번 안에 멈출 때를 정한다.
function auditionView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T,
    list = s.picks.filter((i) => colleges[i].kind === '실기' && eligibleForTest(s, i))
  if (!list.length) return done()
  const kind = ['art', 'music', 'sport'][artKind[colleges[list[0]].major]],
    months = drillMonths(s)
  item.energy ??= s.피로 > 64 ? 2 : 4
  item.practice ??= 0
  item.breaks ??= 0
  const left = 4 - item.practice - item.breaks,
    known = months >= 6 ? 1 : 0,
    skill = Math.min(3, item.practice) + known
  const lines = {
    start: {
      sport:
        '“손이 너무 차. 이러면 안 되는데.” {아이}은/는 41번이고 앞에 네 명이 남았다. 부모는 유리문 앞까지만 갈 수 있다.',
      music:
        '“앞부분은 됐는데 끝 음이 자꾸 올라가.” 대기실에서 다들 서로 다른 노래를 부르고 있다. 부모는 유리문 앞까지만 갈 수 있다.',
      art: '“지우개 하나가 없어.” {아이}이/가 필통을 뒤졌다. 문이 열리려면 조금 남았다. 부모는 유리문 앞까지만 갈 수 있다.',
    }[kind],
    practice: [
      '“방금 거 괜찮았지?” 유리 너머로 입 모양만 보여서 엄지를 들어 줬다. 소리는 하나도 안 들리는데 잘하고 있겠지.',
      '한 번 더 하더니 이번에는 아까 막혔던 데를 넘어갔다. 하마터면 밖에서 박수를 칠 뻔했다.',
      '“됐다.” {아이}이/가 혼자 고개를 끄덕였다. 그걸 보니 나도 조금 안심이 됐다.',
      '또 했다. 이제는 거의 안 틀린다. 안내하는 학생이 와서 명단에서 {아이} 이름을 확인하고 갔다.',
    ],
    tired: '손이 떨리는 게 여기서도 보인다. 그만하고 쉬라고 유리에 대고 손짓을 했는데 못 본 것 같다.',
    rest: [
      '물을 마시고 벽에 기대앉았다. 나도 다리가 아파서 같이 앉았다.',
      '눈을 감고 천천히 숨을 쉬었다. 아까보다 얼굴이 좀 편해졌다.',
      '초콜릿을 까서 반만 먹고 남은 반은 끝나고 먹겠다며 주머니에 넣었다.',
      '앉아는 있는데 다리를 계속 떨었다. 옆에 앉은 아이들도 다 비슷했다.',
    ],
  }
  const line = !item.last
    ? lines.start
    : item.last === 'rest'
      ? lines.rest[item.breaks - 1]
      : item.energy <= 0
        ? lines.tired
        : lines.practice[item.practice - 1]
  show(
    {
      place: { sport: 'gym', music: 'hall', art: 'examRoom' }[kind],
      who: 'child',
      face: item.energy <= 0 ? 'sleepy' : item.last === 'rest' ? 'quiet' : 'focus',
    },
    T('{이름}'),
    T(line),
    '',
    K.stay(item),
  )
  const step = (last, more) => () => {
    Object.assign(item, more, { last, still: true })
    K.hear(last === 'rest' ? 'pop' : 'tick')
    render()
  }
  const pips = (name, now, max, need) =>
    '<div class="ad-pips"><span>' +
    name +
    '</span><div role="img" aria-label="' +
    now +
    '칸">' +
    Array.from(
      { length: max },
      (_, i) => '<i class="' + (i < now ? 'on' : '') + (i === need - 1 ? ' need' : '') + '"></i>',
    ).join('') +
    '</div></div>'
  const enter = () => {
    const good = skill >= 3 && item.energy >= 2 ? 3 : skill >= 2 && item.energy >= 1 ? 1 : 0
    // 실기 날 하루가 크게 남는다. 여섯 점이면 한 칸 위 학교가 열리고, 일곱 점이면 붙을 곳도 떨어진다.
    s.flags.audition = { 3: 6, 1: 0, 0: -7 }[good]
    K.finish(
      '실기 시험을 봤다',
      {
        3: '“끝났어. 나 안 틀렸어.” 나오자마자 물부터 찾았다. 그렇게 오래 준비했는데 5분 만에 끝난 것 같다고 했다.',
        1: '“중간에 한 번 삐끗했는데 티는 안 났을걸?” 괜찮을 거라고는 했는데 결과가 나올 때까지는 나도 모르겠다.',
        0: '“힘이 먼저 다 빠졌어.” 그래도 끝까지는 했다. 집에 오는 차에 타자마자 잠들어서 안 깨우고 천천히 왔다.',
      }[good],
      { 3: '열정+3 피로+3', 1: '피로+3 열정+1', 0: '피로+4 스트레스+3' }[good],
      { place: 'wayHome', who: 'me', face: good === 3 ? 'cheer' : good ? 'home' : 'sleepy' },
      null,
      true,
    )
  }
  const board = '<div class="ad-board">' + pips('연습한 만큼', skill, 4, 3) + pips('남은 체력', Math.max(0, item.energy), 6, 2) + '</div>',
    again = K.phone() && !!item.last && left > 0
  write(
    K.head('실기 시험 날, 대기실', left ? '연습하거나 쉴 기회가 ' + K.count[left] + ' 번' : '이름이 불렸다', again ? 'solo mute' : '') +
      (left ? K.gist((again ? '<p class="ad-voice">' + T(line) + '</p>' : '') + board) : '') +
      board +
      K.small(
        '두 줄 다 깃발까지 차 있을 때 들어가면 제일 잘해요.' +
          (known ? ' 오래 해 온 거라 한 칸은 처음부터 차 있어요.' : ''),
      ),
  )
  K.turn(
    left
      ? stack(
          btn(
            '“한 번 더 해 봐.”<small>익숙해져요. 힘은 한 칸 줄어요.</small>',
            step('practice', { energy: item.energy - 1, practice: item.practice + 1 }),
            'option',
            item.energy <= 0,
          ) +
            btn(
              '“앉아서 좀 쉬어.”<small>힘이 두 칸 돌아와요.</small>',
              step('rest', { energy: Math.min(6, item.energy + 2), breaks: item.breaks + 1 }),
              'option',
            ) +
            btn('“이제 들어가.”<small>지금 상태로 시험을 봐요.</small>', enter, 'option'),
        )
      : K.foot(btn('시험장으로 들어간다', enter, 'gold primary wide')),
    left ? '{아이}한테 손짓으로 뭐라고 할까?' + (again ? ' ' + K.count[left] + ' 번 남았다.' : '') : '',
  )
}
// 발표와 추가 합격 날의 말. 같은 해에 같은 말이 두 번 나오지 않게 차례대로 꺼내 쓴다.
const admitLines = (() => {
  // 누르기 전 장면. 여기 글은 결과를 몰라야 하므로 이미 본 결과만 알고 쓴다.
  // when 은 그 장면에 어울리는 시각이다. 0 은 오전 10시, 3 은 해가 지는 오후 5시.
  const before = {
    early: [
      {
        line: '“{나}, 옆에 있어. 근데 말은 하지 마.”',
        text: '{때}에 뜬다는데 {아이}은/는 10분 전부터 새로고침을 누르고 있다. 옆에 앉아만 있는 나도 떨린다.',
        place: 'screen',
      },
      {
        line: '“잠깐만. 지금 떴대. 차 좀 세워 봐.”',
        text: '마트 주차장으로 들어가다 말고 비상등을 켰다. 뒤차가 빵빵거려서 미안하다고 손을 들고 옆으로 뺐다.',
        place: 'wayHome',
        when: [3],
      },
      {
        line: '“밥 먹고 볼까? …아니다. 지금 볼래.”',
        text: '일찍 들어온 {짝}까지 저녁을 먹으려고 앉았는데, 밥이 넘어갈 것 같지 않아서 그냥 먼저 보기로 했다.',
        place: 'dinner',
        who: 'family',
        when: [3],
      },
      {
        line: '“혼자 볼래. 들어오지 마.”',
        text: '그러고 들어가더니 금방 다시 문을 열고 들어오라고 했다. 막상 혼자 보려니 무서웠나 보다.',
        place: 'shutDoor',
      },
      {
        by: '{짝}',
        line: '“아직 안 봤지?”',
        text: '{짝}이/가 발표 시간이 다 돼서 숨을 헐떡이며 들어왔다. 말도 없이 반차를 내고 온 거였다.',
        place: 'living',
        who: 'family',
        when: [1, 2, 3],
      },
      {
        line: '“여기서 볼래. 떨어져도 떡볶이는 먹잖아.”',
        text: '떡볶이가 나왔는데 둘 다 먹을 생각도 못 하고 휴대폰만 보고 있다.',
        place: 'snack',
        when: [3],
      },
    ],
    again: [
      {
        line: '“비밀번호도 작년 그대로야.”',
        text: '조회 화면도 작년과 똑같아서 {아이}은/는 어디를 눌러야 하는지 다 안다. 그걸 보니 마음이 짠했다.',
        place: 'screen',
      },
      {
        line: '“지금 떴대. 집까지 못 참겠어. 여기서 보자.”',
        text: '마중 나갔다가 길가에 서서 같이 보게 됐다. 날이 추운데 추운 줄도 모르겠다.',
        place: 'street',
        when: [1, 2, 3],
      },
      {
        line: '“이번엔 {나}가 눌러 봐. 작년엔 내가 눌러서 그랬나 봐.”',
        text: '그러자고 해 놓고 선뜻 못 눌렀다. 내가 눌러서 안 되면 두고두고 미안할 것 같다.',
        place: 'kitchenNight',
        who: 'family',
        when: [2, 3],
      },
      {
        line: '“라디오 꺼 줘. …아니다, 켜 둬.”',
        text: '집 앞에 다 왔는데 올라갈 때까지도 못 참겠다고 해서 차 안에서 보기로 했다.',
        place: 'wayHome',
        when: [3],
      },
      {
        by: '{짝}',
        line: '“나 신경 쓰지 말고 봐.”',
        text: '{짝}은/는 안 보는 척하고 옆에서 휴대폰만 만지고 있다. 떨리는 건 다 똑같다.',
        place: 'living',
        who: 'family',
        when: [2, 3],
      },
      {
        line: '“좀 이따 눌러도 되지? 나 물 좀 마시고.”',
        text: '말은 태평하게 하는데 {아이}도 나도 아까부터 시계만 보고 있다.',
        place: 'screen',
        who: 'family',
        when: [2, 3],
      },
    ],
    regular: [
      {
        line: '“하도 기다려서 이제 덜 떨릴 줄 알았어.”',
        text: '할머니가 아침부터 자꾸 전화해서 밥 먹었냐고 물으신다. 결과가 궁금한데 차마 못 물어보시는 거다.',
        place: 'screen',
      },
      {
        line: '“손 좀 씻고 올게. 그냥 그러고 싶어.”',
        text: '{아이}이/가 손을 한참 씻고 왔다. 손이 깨끗하다고 붙는 건 아닌데 나도 괜히 가서 씻고 왔다.',
        place: 'kitchenNight',
      },
    ],
    // 정시를 두 해째 보는 집
    regularAgain: [
      {
        line: '“나 작년 이맘때도 이 의자에 앉아 있었어.”',
        text: '나도 작년 생각이 났다. 뭐라고 해 줄까 하다가 등만 한 번 두드려 줬다.',
        place: 'screen',
      },
      {
        line: '“{나}, 숫자 셀래? 셋까지 세면 누를게.”',
        text: '셋까지 셌는데 못 누르겠다고 해서 처음부터 다시 셌다.',
        place: 'kitchenNight',
      },
    ],
    // 여기부터는 한 집에 여러 번 올 수 있는 자리라 두 벌씩 둔다.
    only: [
      {
        line: '“한 군데뿐이잖아. 그래서 더 못 누르겠어.”',
        text: '{아이}이/가 마우스를 잡았다 놓았다 했다. 천천히 하라고 했지만 사실 내가 더 급하다.',
        place: 'screen',
      },
      {
        line: '“한 번 누르면 끝이네.”',
        text: '한 군데만 썼으니 이번에 안 되면 끝이다. 옆에 앉아 있는데 입이 바짝 말랐다.',
        place: 'screen',
      },
      {
        line: '“한 군데니까 금방 끝나겠다.”',
        text: '{아이}은/는 아침도 먹는 둥 마는 둥 했다. 다른 데도 같이 써 보자고 할 걸 그랬나 싶다.',
        place: 'screen',
      },
    ],
    lastGood: [
      {
        line: '“이제 이거 하나 남았어.”',
        text: '붙은 데가 있는데도 손이 떨린다고 했다. 옆에 앉은 나도 그랬다.',
        place: 'screen',
        who: 'family',
      },
      {
        line: '“이것까지만 보고 자자.”',
        text: '{짝}도 {아이} 뒤에 서서 같이 봤다. 붙어 놓은 데가 있으니 처음보다는 마음이 편하다.',
        place: 'screen',
        who: 'family',
      },
    ],
    lastBad: [
      {
        line: '“이제 이거 하나 남았어.”',
        text: '{아이}이/가 의자를 바짝 당겨 앉았다. {짝}은/는 떨려서 못 앉아 있겠다며 뒤에 섰다.',
        place: 'screen',
        who: 'family',
      },
      {
        line: '“남은 건 한 장이야.”',
        text: '할머니한테서 전화가 왔는데 {짝}이/가 받지 말라고 했다. 이것까지 보고 말씀드리자고 한다.',
        place: 'screen',
        who: 'family',
      },
    ],
    lastRegular: [
      {
        line: '“이거 누르면 {끝}이/가 다 끝나.”',
        text: '{짝}이/가 휴대폰으로 찍으려다가 말았다. 찍는 건 붙고 나서 하자고 했다.',
        place: 'screen',
        who: 'family',
      },
      {
        line: '“마지막 장이야. 진짜 마지막.”',
        text: '{아이}이/가 같이 누르자고 해서 {짝}과/와 나까지 마우스에 손을 얹었다. 셋 다 손이 차가웠다.',
        place: 'screen',
        who: 'family',
      },
    ],
    // 사이가 멀면 결과를 보는 자리에 부르지 않는다.
    cold: [
      {
        line: '“{나}는 거실에 있어. 보고 말해 줄게.”',
        text: '{아이}이/가 방문을 닫았다. 거실에 있으라는데 앉아 있을 수가 없어서 문 앞까지 갔다.',
        place: 'shutDoor',
      },
      {
        line: '“따라오지 마.”',
        text: '{아이}이/가 휴대폰을 들고 방으로 들어갔다. 같이 보고 싶었는데 싫다니까 어쩔 수 없었다.',
        place: 'shutDoor',
      },
      {
        line: '“거기 서 있는 거 다 알아.”',
        text: '살금살금 갔는데 들켰다. 가라고는 안 해서 그 자리에서 기다렸다.',
        place: 'shutDoor',
      },
      {
        line: '“지금 볼 거야. 물 마시러도 오지 마.”',
        text: '{아이}이/가 문을 닫았다. 요즘 나랑 말도 잘 안 하더니 이런 날까지 혼자 보겠다고 해서 서운했다.',
        place: 'shutDoor',
      },
      {
        line: '“노크하지 마. 내가 나갈게.”',
        text: '{아이} 방 앞에 앉아서 기다렸다. 몇 분 안 됐을 텐데 엄청 길게 느껴졌다.',
        place: 'shutDoor',
      },
      {
        line: '“…지금 눌러.”',
        text: '{아이}이/가 문 안에서 말했다. 말도 안 하고 볼 줄 알았는데 그것만 해도 고마웠다.',
        place: 'shutDoor',
      },
      {
        line: '“텔레비전 소리 좀 줄여 줘.”',
        text: '텔레비전은 켜지도 않았다. 신경 쓰이니까 저리 가라는 말 같아서 부엌에 가 있었다.',
        place: 'shutDoor',
      },
      {
        line: '“끝나면 말할게. 그때까지 묻지 마.”',
        text: '알았다고 하고 문 앞에 귤만 두고 왔다. 조금 있다 보니 귤은 가져갔는데 아직 말이 없다.',
        place: 'shutDoor',
      },
      {
        line: '“{나}, 거기 있지?”',
        text: '있다고 했더니 가라고는 안 했다. 그래서 문 앞에서 같이 기다렸다.',
        place: 'shutDoor',
      },
    ],
  }
  // 아이의 반응. 앞에 어떤 결과를 봤는지에 따라 고른다.
  const win = {
    wish: [
      '“여기야, {나}. 내가 넣자고 한 데.” {아이}이/가 화면을 두 손으로 가렸다가 다시 봤다.',
      '“됐어. 내가 고른 데 됐어.” {아이}이/가 방바닥에 드러누워서 같은 말을 몇 번이나 했다.',
    ],
    back: [
      '“…합격이래. 합격이래, {나}.” 말하는 {아이}도 듣는 나도 울먹였다.',
      '“{나}, 나 붙었어. 하나 붙었어.” {아이}이/가 의자에 앉은 채로 내 허리를 안았다.',
    ],
    again: '“{나}, 나 이제 재수생 아니야.” 얼마나 하고 싶었던 말일까 싶어서 눈물이 났다.',
    loud: '“됐어! {나}, 됐다고!” 내 팔을 잡고 하도 흔들어서 화면에 뭐라고 쓰여 있는지 못 읽었다.',
    car: '“됐어! {나}, 됐다고!” {아이}이/가 차 안에서 소리를 질렀다. 나도 같이 소리를 질렀다. 운전할 정신이 없어서 한참 서 있었다.',
    shy: '“이거 내 이름 맞지?” {아이}이/가 믿기지 않는지 몇 번이나 물었다.',
    more: [
      '“어, 여기도 됐네.” 두 번째라고 벌써 여유를 부린다.',
      '“나 인기 많네.” 어제까지 잠도 못 자던 애가 이제 농담을 한다.',
      '“또 됐어.” 한 번 붙고 나니까 {아이} 목소리가 커졌다. 좋아서 어쩔 줄을 모른다.',
      '“이건 미안해서 어떡해.” 갈 수 있는 데는 하나뿐인데 붙은 데가 자꾸 늘어난다.',
      '“{친구}한테 전화해도 돼?” 대답하기도 전에 신호가 가고 있었다. 전화기에서 {친구}이/가 더 크게 소리를 질렀다.',
      '“진짜지? 이거 진짜지?” {아이}이/가 조회 창을 닫고 처음부터 다시 들어갔다. 이번에도 합격이었다.',
      '“할머니한테는 다 모아서 한 번에 말할래.” {아이}이/가 뭐라고 말할지 벌써 생각해 놨다고 한다.',
      '“합격이래.” {아이}이/가 이번에는 소리도 안 지른다. 몇 번 보니까 붙는 것도 익숙해지나 보다.',
    ],
    cold: [
      '문이 벌컥 열렸다. “붙었어.” 그 말만 하고 들어갔다가, 다시 나와서 화면을 보여 줬다.',
      '방에서 “어” 소리가 났다. 조금 있다가 문자가 왔다. ‘붙음.’ 당장 들어가서 안아 주고 싶은 걸 참았다.',
      '{아이}이/가 부엌에 나와서 냉장고를 열더니 별일 아닌 것처럼 붙었다고 했다. 그래도 좋아하는 게 다 보였다.',
      '“붙었다고.” 문 너머에서 말했다. 축하한다고 했더니 “응” 하고 말았지만 목소리는 밝았다.',
      '문이 조금 열리더니 {아이}이/가 휴대폰을 내밀었다. 화면에 ‘합격’이 떠 있었다. 고생했다고 하기도 전에 문을 닫았다.',
      '{아이}이/가 화장실에 가면서 붙었다고 한마디 했다. 더 물어보고 싶었는데 바로 방으로 들어가 버렸다.',
    ],
  }
  const wait = {
    first: [
      '“합격이야, 아니야?” 내가 물었다. “예비래. 내 앞에 {앞} 있대.” {아이}이/가 말했다.',
      '“예비 {번}번. {앞}만 다른 데 가면 나야.” 모르는 사람들이 어디에 붙었는지 이렇게 궁금한 적이 없다.',
      '“예비래.” {아이}이/가 번호를 달력에 적어 놨다. 이제 날마다 그것만 들여다보게 생겼다.',
    ],
    next: [
      '“예비 1번이래. 내가 맨 앞이래.” 될 것 같으면서도 아직 모르는 거라 더 애가 탄다.',
      '“예비 1번. 딱 한 명만 딴 데 가면 되는데.” {아이}이/가 천장을 보고 말했다. 그 한 명이 누군지 나도 궁금했다.',
    ],
    more: [
      '“또 예비야. 왜 자꾸 예비만 나와.”',
      '“차라리 떨어졌다고 해 주지.” 그러면서 번호는 캡처해 뒀다.',
      '또 예비다. {아이}이/가 한숨을 쉬었다. 하나라도 빨리 연락이 오면 좋겠다.',
      '“예비 {번}번이면 되는 거야, 안 되는 거야?” {아이}이/가 물었다. 나도 몰라서 휴대폰으로 찾아봤다.',
      '“언제까지 기다려야 돼?” {아이}이/가 지친 얼굴로 말했다. 이제 나도 예비라는 말이 지긋지긋하다.',
      '{친구}한테서 전화가 왔는데 {아이}이/가 아직 모른다고만 하고 끊었다. 예비라고 하면 설명할 게 너무 많다.',
      '“여기는 {번}번.” {아이}이/가 받은 예비 번호를 종이에 적었다. 그 종이를 나도 자꾸 들여다본다.',
      '“{번}번이래.” {아이}이/가 그 말만 하고 소파에 누웠다. 붙은 것도 떨어진 것도 아니라서 해 줄 말이 없다.',
    ],
    cold: [
      '문 밑으로 말소리가 나왔다. “예비래. 됐다는 거 아니야. 묻지 마.”',
      '벽 하나 사이에 두고 문자가 왔다. ‘또 예비.’ 뭐라고 답할까 하다가 알겠다고만 보냈다.',
      '문이 빼꼼 열리더니 {아이}이/가 “예비래” 하고 도로 닫았다. 그래도 알려는 준다.',
      '방에서 문자가 왔다. ‘예비 {번}번.’ 뭐라고 해 줘야 할지 몰라서 썼다가 지웠다.',
      '{아이}이/가 밥을 먹다가 예비 {번}번이라고 말해 줬다. 더 묻지는 말라고 한다. 그래도 밥은 다 먹고 들어가서 다행이다.',
      '{아이}이/가 물을 뜨러 나왔길래 어떻게 됐냐고 물었다. “예비. {번}번.” 더 물어보기도 전에 들어가 버렸다.',
      '문 안에서 한숨 소리가 났다. 물어보니 예비라고 한다.',
    ],
  }
  const fail = {
    safe: [
      '“여기는 되는 데라며.” 나도 그렇게 믿고 있던 데라 멍하니 화면만 봤다.',
      '“안정이라면서.” {아이}이/가 나한테 따졌다. 여기만은 붙을 줄 알고 마음을 놓고 있어서 나도 머릿속이 하얘졌다.',
      '담임 선생님한테서도 놀랐다고 문자가 왔다. 다들 될 줄 알았던 데라 {아이}도 나도 말이 안 나왔다.',
      '“여기 떨어진 사람은 나밖에 없을걸.” 번호를 잘못 넣었나 싶어서 다시 넣어 봤는데 똑같았다.',
    ],
    wish: [
      '“…여기는 진짜 가고 싶었는데.” {아이} 눈이 빨개졌다. 얼마나 가고 싶어 했는지 알아서 나도 속이 상했다.',
      '“내가 고른 데잖아.” {아이}이/가 노트북을 덮고 책상에 엎드렸다. 저녁때까지 방에서 안 나왔다.',
      '“안 됐어.” {아이}이/가 그 말만 하고 바람 쐬러 나갔다. 추운데 한 시간이 지나도 안 들어와서 걱정했다.',
    ],
    list: [
      '“없대.” {아이}이/가 새로고침을 한 번 더 눌렀다. 똑같았다.',
      '“나 괜찮은데?” 말은 그렇게 하는데 하나도 안 괜찮아 보인다.',
      '번호를 제대로 넣었냐고 물었다가 {아이}한테 짜증만 들었다. 몇 번을 넣어 봤다고 한다.',
      '“이제 그 학교 이름도 보기 싫어.”',
      '또 떨어졌다. {아이}은/는 이제 별로 놀라지도 않는다. 그게 더 마음 아프다.',
      '문자가 먼저 왔다. ‘지원해 주셔서 감사합니다’로 시작해서 끝까지 안 읽어도 알았다. {아이}은/는 말없이 휴대폰을 내려놨다.',
      '{아이}이/가 조회 창을 닫고 씻으러 갔다. 물소리만 나고 나오지를 않아서 문 앞에서 기다렸다.',
      '“괜찮아. 거기 언덕이 엄청 심하대.” {아이}이/가 말했다. 가고 싶어 했던 걸 아는데 저렇게 말하니 더 짠했다.',
      '“떨어졌어. 밥 줘.” {아이}이/가 말했다. 밥을 푸는데 뒤에서 코 푸는 소리가 났다.',
      '“{나}, 지금은 아무 말도 하지 마.” 그래서 옆에 앉아서 귤만 까 줬다.',
      '“없네.” {아이}이/가 접수증을 구겨서 버렸다. 뭐라고 해 줄 말이 없어서 저녁 뭐 먹고 싶냐고만 물었다.',
    ],
    again: [
      '“나 작년보다는 덜 놀라네.” {아이}이/가 웃으면서 말하는데 나는 그게 더 속상했다.',
      '“재수하면 다 붙는 줄 알았는데.” {아이}이/가 그러는데 할 말이 없었다. 나도 그럴 줄 알았다.',
      '“괜찮아. 작년에도 해 봤잖아.” {아이}이/가 얼른 창을 닫았다. 그 말을 듣는데 마음이 아팠다.',
      '안 됐다고 한다. 내 표정이 안 좋았는지 {아이}이/가 {나} 때문에 더 속상하다고 했다.',
      '“없대.” {아이}이/가 그 말만 하고 나갔다. 따라가야 하나 그냥 둬야 하나 모르겠다.',
      '“합격자 명단에 이름이 없어요.” 작년에도 똑같은 글을 봤다. {아이}도 끝까지 안 읽고 창을 닫았다.',
      '“{나}, 여기 떨어진 건 할머니한테 말하지 말자.” 할머니는 우리가 어디 어디 냈는지 벌써 다 적어 두셨다.',
      '“안 됐어.” 그 말을 하고 {아이}이/가 오히려 내 어깨를 두드려 줬다. 위로는 내가 해 줘야 하는데.',
      '“작년 번호 넣은 거 아니야?” 내가 물었다. {아이}이/가 맞게 넣었다고 짜증을 냈다. 혹시나 해서 물어봤는데 안 하느니만 못했다.',
    ],
    all: [
      '“다 봤네.” {아이}이/가 창을 하나씩 닫았다. 발표를 {장} 번 봤는데 붙은 데가 하나도 없어서 나도 허탈했다.',
      '“올해도 다 봤네.” {아이}이/가 의자에 축 늘어졌다. 1년을 더 했는데 이러니 나도 기운이 빠졌다.',
    ],
    allRegular: [
      '“정시도 다 봤어.” {아이}이/가 접수증 {장} 장을 포개서 서랍에 넣었다. 이제 어떻게 해야 하나 앞이 캄캄했다.',
      '“이제 볼 게 없네.” {아이}이/가 새로고침을 한 번 더 눌러 보고 창을 닫았다.',
    ],
    one: [
      '“끝났네.” {아이}이/가 화면만 보고 있어서 내가 창을 닫아 줬다.',
      '“한 장이라 금방 끝났다.” {아이}이/가 말했다. 그렇게 오래 기다렸는데 너무 금방이라 허탈했다.',
      '“안 됐어.” 다른 데도 써 보자고 할 걸 그랬다. {아이} 앞에서는 그 말을 못 했다.',
    ],
    cold: [
      '문 안이 조용했다. 5분 뒤에 휴대폰이 울렸다. ‘떨어졌어. 들어오지 마.’',
      '문 앞에 서 있는데 문자가 왔다. ‘아니래.’ 뭐라고 답해야 할지 몰라서 이따 밥 먹자고만 보냈다.',
      '물 마시러 나온 {아이}이/가 고개만 저었다. 안아 주고 싶은데 요즘 사이가 이래서 그러지도 못했다.',
      '방문을 두드리고 어떻게 됐냐고 물었는데 대답이 없다. 안 된 모양이다.',
      '문 너머에서 “아니야” 한마디가 들렸다. 그다음에는 음악 소리만 났다.',
      '{아이}이/가 쓰레기를 버리고 온다더니 봉투는 두고 나갔다. 조금 있다 들어와서 떨어졌다고 했다. 울고 온 것 같았다.',
      '문자가 왔다. ‘안 됨. 밥은 이따.’ 밥을 차려 놓고 먼저 누웠는데 자정쯤 나와서 먹는 소리가 들렸다.',
      '“떨어졌으니까 문 앞에서 그만 좀 서성거려.” {아이}이/가 방 안에서 말했다. 슬리퍼 소리가 다 들렸나 보다.',
      '{아이}이/가 내놓은 휴지통에 구겨진 접수증이 있었다. 떨어졌다는 말도 나한테 안 했다.',
    ],
  }
  // 작년 합격선만 봐서는 모르는 까닭. 면접을 망쳤거나, 올해 갑자기 몰렸거나 비었거나.
  // rushed 는 두 합격선을 숫자로 적을 수 없는 곳(논술과 실기, 벌써 맨 위라 숫자가 그대로인 곳)에 쓴다.
  const cause = {
    slip: [
      '{아이}이/가 면접 마지막 질문에 대답을 못 했다고 털어놨다. 그날 집에 올 때 얼굴이 안 좋았던 게 그래서였다.',
      '“면접 때 머리가 하얘졌었어.” {아이}이/가 그 말을 이제 했다. 하루만 더 연습시킬걸 싶어서 속이 쓰렸다.',
      '면접에서 말이 막혔던 곳이다. {아이}은/는 알고 있었다는 얼굴로 창을 닫았는데 나는 며칠 동안 그 면접 생각이 났다.',
    ],
    rush: [
      '단톡방을 보니 올해 {대학}에 지원자가 확 몰렸다고 난리다. 합격선이 작년 {작년선}에서 올해 {올해선}으로/로 올랐다.',
      '합격선이 작년 {작년선}에서 올해 {올해선}으로/로 올랐다. {짝}은/는 작년 합격선만 보고 낸 게 잘못이었냐고 묻는데, {때}에는 그것밖에 볼 게 없었다.',
      '입시 카페에 {대학} 떨어졌다는 글이 줄줄이 올라온다. 우리만 그런 게 아니라고 말해 줘도 {아이} 얼굴은 그대로였다.',
    ],
    rushed: [
      '단톡방을 보니 올해 {대학}에 지원자가 확 몰렸다고 난리다. 잘하는 애들이 많이 와서 작년보다 붙기가 훨씬 어려웠다고 한다.',
      '올해는 {대학}에 지원자가 갑자기 늘었다. {짝}은/는 작년 것만 보고 낸 게 잘못이었냐고 묻는데, {때}에는 그것밖에 볼 게 없었다.',
      '단톡방에도 {대학}에 떨어졌다는 말이 여러 번 나왔다. 올해 사람이 몰려서 그렇다는데 {아이}은/는 그 말이 하나도 위로가 안 된다고 한다.',
    ],
    empty: [
      '올해는 {대학}에 지원자가 적어서 합격선이 내려갔다. 운이 좋았다고 했더니 {아이}이/가 실력이라고 우겼다.',
      '합격선이 작년 그대로였으면 떨어졌을 거라고 {짝}이/가 표를 보여 줬다. 그걸 보니 붙었는데도 새삼 가슴이 철렁했다.',
    ],
  }
  const mate = {
    winAway: [
      '{짝}한테 전화했더니 한참 말이 없었다. 우는 것 같아서 나도 같이 울었다.',
      '{짝}한테 문자를 보냈더니 느낌표만 잔뜩 보내왔다.',
      '{짝}이/가 못 믿겠다고 캡처해서 보내 달라고 했다. 보냈더니 바로 전화가 왔다.',
      '{짝}한테서 전화가 왔다. 지하철이라 크게는 말을 못 하는데 목소리가 떨렸다. 오늘은 일찍 들어온다고 한다.',
      '{짝}은/는 전화를 받자마자 “됐지?” 했다. 아침부터 일이 손에 안 잡혔다고 한다.',
    ],
    winHere: [
      '{짝}이/가 할머니한테 먼저 전화했다. 할머니는 될 줄 알았다고 하시다가 우셨다.',
      '{짝}이/가 {아이}을/를 안고 놓지를 않았다. 저렇게 좋아하는 건 오랜만에 본다.',
      '{짝}은/는 등록금부터 검색해 봤다. 걱정은 내일 하자고 하고 휴대폰을 뺏었다.',
      '{짝}이/가 합격 화면을 휴대폰으로 찍더니 나한테도 보내고 할머니한테도 보냈다.',
      '{짝}이/가 좋아서 {아이} 등을 하도 두드려서 {아이}이/가 아프다고 했다.',
    ],
    waitAway: [
      '{짝}은/는 퇴근길 내내 작년에 거기 예비 몇 번까지 붙었는지 찾아봤다면서 나한테 자꾸 문자를 보냈다.',
      '{짝}의 답장은 ‘그럼 되는 거야?’였다. 나도 그게 궁금하다.',
      '{짝}한테 전화해서 예비라고 했더니 “그거 좋은 거야?” 했다. 나도 몰라서 알아보고 다시 걸기로 했다.',
      '{짝}이/가 전화로 {번}번이면 될 것 같냐고 물었다. 나도 그걸 모르겠다.',
    ],
    waitHere: [
      '“이 정도면 금방이지. 금방이야.” {짝}이/가 {아이}을/를 달랬다. 말은 그래도 얼굴은 걱정이 가득하다.',
      '{짝}이/가 작년에 몇 명이 다른 대학으로 빠졌는지 찾아보더니 될 것 같다고 했다. 나도 그 말을 믿고 싶다.',
      '{짝}이/가 앞번호 사람들이 다 딴 데 붙었으면 좋겠다고 한다. 나도 속으로 그 생각만 하고 있다.',
      '{짝}은/는 마음 편히 기다리자고 해 놓고 자기가 휴대폰을 더 자주 들여다본다.',
    ],
    failAway: [
      '{짝}한테는 나중에 얘기하자고만 보냈다. 그 말만 보고도 안 된 걸 안 것 같다.',
      '{짝}은/는 “밥은 먹었어?”라고 보냈다. 할 말이 없을 때 쓰는 말인 걸 {아이}도 안다.',
      '{짝}이/가 일찍 들어와서 시키지도 않은 설거지를 했다. 속상한데 말을 못 하는 거다.',
      '“할머니한테는 내일 말하자.” {짝}이/가 말했다. 오늘은 아무한테도 전화하고 싶지 않다.',
      '{짝}한테 전화했더니 한숨부터 쉬었다. {아이}은/는 괜찮냐고 묻는데 나도 잘 모르겠다고 했다.',
      '{짝}한테서 ‘오늘 저녁은 내가 사 갈게’라고 문자가 왔다. 통닭을 두 마리나 사 왔는데 {아이}은/는 조금 먹고 들어갔다.',
    ],
    failHere: [
      '{짝}이/가 “그 학교가 사람 볼 줄 모르네” 했다. {아이}은/는 대답이 없었다.',
      '{짝}은/는 어색한지 볼 것도 없는 텔레비전을 켰다.',
      '{짝}이/가 {아이} 밥그릇에 고기를 자꾸 올려 줬는데 {아이}은/는 입맛이 없다고 했다.',
      '{짝}은/는 아무 말도 안 하고 베란다에 오래 나가 있었다. 속상하기는 똑같을 것이다.',
      '{짝}은/는 할 말을 못 찾고 “날이 춥네” 하면서 보일러만 올렸다.',
    ],
  }
  // 할 말도 바닥난 날에 붙는 한 줄
  const idle = [
    '기다리는 동안 셋이서 귤 한 봉지를 다 먹었다.',
    '이쯤 되니 할 말도 없는데 먼저 일어나기도 그래서 다 같이 앉아 있다.',
    '휴대폰 배터리가 얼마 안 남아서 다들 충전기 옆으로 자리를 옮겼다.',
    '{짝}이/가 커피를 데워 왔는데 아무도 안 마셔서 다 식었다.',
    '{아이}이/가 창을 닫고 다음 학교 창을 열었다. 이제는 접수증도 안 본다.',
    '세탁기가 다 됐다고 울리는데 지금은 빨래 널 정신이 없다.',
    '저녁은 배달을 시켰다. 다들 뭘 먹는지도 모르고 먹었다.',
    '할머니한테서 전화가 왔는데 아직 모른다고 하고 끊었다. 할머니도 하루 종일 기다리신 것 같다.',
  ]
  // 예비 번호를 기다리는 3일. 수시와 정시에 다 올 수 있어서 날마다 세 벌씩 둔다. [자리, 글]
  const waiting = [
    [
      [
        'roomDay',
        '{아이}은/는 아침에 눈 뜨면 세수도 안 하고 조회부터 해 본다. 번호는 그대로다. 나도 출근하면서 몰래 눌러 봤다.',
      ],
      [
        'kitchen',
        '{아이}이/가 밥을 먹다가도 조회를 해 본다. 밥부터 먹으라고 했지만 나도 궁금해서 옆에서 같이 봤다.',
      ],
      [
        'living',
        '{아이}이/가 소파에 엎드려서 입학처 공지까지 다 읽었다. 언제 몇 명을 더 부르는지는 아무 데도 안 나와 있다.',
      ],
    ],
    [
      [
        'living',
        '새로고침을 하도 해서 “잠시 후 다시 시도하세요”가 떴다. 좀 쉬라고 해도 말을 안 듣는다.',
      ],
      [
        'living',
        '할머니가 전화로 번호는 줄었냐고 물으셨다. 아직 그대로라고 했더니 기다리면 될 거라고 하셨다. 그 말이 조금 힘이 됐다.',
      ],
      [
        'living',
        '{아이}이/가 조회를 누르고, {짝}이/가 누르고, 나도 눌러 봤다. 다들 할 일을 하다가도 휴대폰을 본다.',
      ],
    ],
    [
      [
        'chat',
        '학교에서 온 문자인 줄 알고 다 같이 놀랐는데 사기 문자였다. 이런 때 이런 걸 보내다니 너무 화가 났다.',
      ],
      [
        'chat',
        '문자 소리만 나면 셋이 다 휴대폰을 본다. 이번에는 {짝} 회사에서 온 문자였다. 괜히 {짝}한테 짜증을 냈다.',
      ],
      [
        'chat',
        '문자가 와서 봤더니 입학 선물 광고였다. 이런 광고가 요즘 왜 이렇게 많이 오는지 볼 때마다 속이 상한다.',
      ],
    ],
  ]
  // 마지막 날 전화기 앞. 한 집에서 몇 번을 울려도 같은 글이 안 나오게 여러 벌 둔다.
  const phone = {
    clock: [
      '전화를 놓칠까 봐 벨 소리를 제일 크게 해 놓고 화장실도 번갈아 간다.',
      '휴대폰은 다 충전해 뒀고 소리도 켜 놨다. 그래도 불안해서 자꾸 확인하게 된다.',
      '윗집에서 의자 끄는 소리만 나도 셋 다 전화기를 본다.',
      '{짝}이/가 전화가 되는지 본다고 {아이} 휴대폰에 전화를 걸었다. 벨이 울리는 바람에 다 놀라서 {짝}만 한 소리 들었다.',
      '꽤 지난 것 같아서 시계를 보면 1분밖에 안 지났다. 점심도 전화기 옆에서 대충 때웠다.',
      '{아이}이/가 전화기에 대고 “빨리 와라” 했다. {짝}도 옆에서 제발 좀 오라고 했다.',
    ],
    ring: [
      '전화가 울렸다. 모르는 번호다. {아이}이/가 의자에서 튀어 올랐다.',
      '또 모르는 번호다. {짝}이/가 빨리 받으라고 재촉했다.',
      '벨이 울렸다. {아이}이/가 심호흡을 한 번 하고 손을 뻗었다.',
      '전화가 울렸다. 모르는 번호다. {아이}이/가 얼른 집었다. 손을 떠는 게 보였다.',
      '모르는 번호가 떴다. {아이}이/가 나를 보고 {짝}을/를 보고 나서 전화기를 집었다.',
    ],
    late: [
      '“왔다.” 모르는 번호다. {아이}이/가 “{나}가 받아” 하면서 휴대폰은 안 놓았다.',
      '모르는 번호다. 이 시각에 올 전화는 학교밖에 없는데, 막상 울리니까 다들 놀라서 얼른 못 받았다.',
      '벨이 울렸다. {아이}이/가 전화기를 두 손으로 들었다. “받는다. 진짜 받는다.”',
    ],
    yes: [
      '{아이}이/가 입을 열었는데 소리가 안 나왔다. 침을 삼키고 휴대폰을 고쳐 쥐었다.',
      '{아이}이/가 벌떡 일어나서 전화를 받았다. 우리는 옆에서 숨도 못 쉬었다.',
      '{아이}이/가 우리를 보고 입 모양만 냈다. ‘입학처.’ 우리도 소리를 안 내고 일어났다.',
    ],
    took: [
      '“네. 네. 감사합니다.” {아이}이/가 전화를 끊고 됐다고 했다. 나는 다리에 힘이 풀려서 그 자리에 앉았다.',
      '“네, 등록할게요.” {아이}이/가 전화를 끊자마자 소리를 질렀다. 우리도 같이 소리를 질렀다.',
      '전화를 끊고 {아이}이/가 웃는데 눈물이 났다. “좋아서 나는 거야. 휴지 줘.”',
    ],
    left: [
      '“아니요, 등록은 안 할게요.” {아이}이/가 전화를 끊었다. 막상 안 간다고 하니 조금 아깝기는 하다.',
      '“감사한데 다른 데 가기로 했어요.” 전화를 끊고 {아이}이/가 말했다. “이제 내 뒤 번호 사람한테 전화 가겠네.”',
      '“죄송합니다.” {아이}이/가 전화기에 대고 고개를 숙였다. 저쪽에서도 축하한다고 하더란다.',
    ],
    // 잘못 온 전화. [목소리, 그다음에 벌어진 일]
    wrong: [
      [
        '“고객님, 인터넷 바꾸신 지 3년 되셨죠?”',
        '다 같이 벌떡 일어났다가 도로 앉았다. 하필 오늘 이런 전화가 온다. 얼른 끊으라고 했다.',
      ],
      ['“나야, 박 부장. 내 자리 전화번호 바꿨어. 저장해.”', '하필 오늘 같은 날 전화를 한다. 알았다고 하고 얼른 끊었다.'],
      [
        '“잠시 여론 조사에 참여해 주시겠습니까?”',
        '{짝}이/가 얼른 끊었다. 그사이에 학교에서 전화했을까 봐 다들 불안해했다.',
      ],
      [
        '“주문하신 상품이 품절이라서요. 다른 색도 괜찮으세요?”',
        '내가 지난주에 시킨 물건이었다. 아무 색이나 보내 달라고 하고 끊었다. {아이}은/는 그때까지 옆에 서 있었다.',
      ],
      // 정시 때 오는 전화
      [
        '“택배인데요, 지금 댁에 계세요?”',
        '셋이 다 집에 있다고 하고 얼른 끊었다. 뭘 시켰는지도 기억이 안 난다.',
      ],
      [
        '“나다. 경로당 전화다. 학교에서 연락 왔냐?”',
        '할머니였다. 아직 안 왔다고 했더니 그럼 전화 막지 말고 얼른 끊자고 하셨다.',
      ],
      [
        '“안녕하세요, 치과예요. 검진 받으실 때가 되셨어요.”',
        '{짝}이/가 나중에 다시 걸겠다고 하고 끊었다. 전화가 올 때마다 심장이 내려앉는다.',
      ],
      [
        '“저기, 중고 책상 아직 있나요?”',
        '내가 어제 올린 {아이} 책상이었다. {아이}이/가 나를 봤다. 아직 있다고 하고 얼른 끊었다.',
      ],
    ],
    none: [
      '여섯 시가 지났다. 학교에서는 끝내 전화가 안 왔다. {아이}이/가 휴대폰을 뒤집어 놓고 한참을 그대로 앉아 있었다.',
      '여섯 시가 지났다. 전화는 안 왔다. {아이}이/가 끝났다고 하고 방으로 들어갔다. 따라 들어가지는 못했다.',
      '여섯 시가 지나고도 혹시 몰라서 더 기다렸는데 전화는 안 왔다. {아이}이/가 먼저 일어나서 저녁 먹자고 불을 켰다.',
    ],
  }
  // 부모의 한마디. 셋 다 이해가 가는 말이고, 셋 다 잃는 것이 있다.
  const said = {
    near: [
      {
        say: '“가고 싶은 데 붙은 거네.”',
        fx: '신뢰+4 열정+3',
        then: '“어. 실습실 사진도 저장해 놨어.” {아이}이/가 사진을 한 장씩 넘기면서 설명해 줬다. 좋아하는 걸 보니 잘됐다 싶다.',
      },
      {
        say: '“할머니한테 전화하자.”',
        fx: '부부+3 열정+2',
        then: '할머니는 학교가 어디냐, 얼마나 걸리냐부터 물으셨다. 집에서 다닐 만하다고 했더니 잘됐다고 몇 번을 말씀하셨다.',
      },
      {
        say: '“4년제는 안 아쉬워?”',
        fx: '신뢰-4 스트레스+3',
        then: '“{나}이/가 아쉬운 거지.” {아이}이/가 휴대폰을 도로 가져갔다. 맞는 말이라 대꾸를 못 했다.',
      },
    ],
    paperUp: [
      {
        say: '“이거 액자에 넣자.”',
        fx: '열정+4 신뢰+1 피로+2',
        then: '“액자에 넣을 점수는 아니거든.” 말은 그렇게 해도 싫지는 않은지 사진은 찍게 해 줬다.',
      },
      {
        say: '“뭐 먹고 싶어? 말만 해.”',
        fx: '현금-6 스트레스-5 신뢰+2',
        then: '고기가 먹고 싶다고 해서 셋이 나가서 먹었다. {아이}이/가 이렇게 잘 먹는 건 오랜만에 봤다.',
      },
      {
        say: '“한 문제만 더 맞지 그랬어.”',
        fx: '성실+3 신뢰-4 스트레스+3',
        then: '{아이} 얼굴에서 웃음이 싹 가셨다. “올랐다는 말부터 해 주면 안 돼?” 그 말도 하려고 했는데 아쉬운 말이 먼저 나와 버렸다.',
      },
    ],
    paperSame: [
      {
        say: '“고생했다. 진짜로.”',
        fx: '신뢰+4 스트레스-3 체력-2',
        then: '“응. 나 진짜 힘들었어.” {아이}이/가 웃으면서 말했다. 힘들었다는 말을 이제야 한다.',
      },
      {
        say: '“오늘은 아무것도 하지 마.”',
        fx: '피로-6 열정-2',
        then: '{아이}은/는 정말 하루 종일 아무것도 안 했다. 씻지도 않았지만 오늘은 잔소리를 참았다.',
      },
      {
        say: '“어느 대학까지 되나 계산해 보자.”',
        fx: '성실+3 스트레스+3 예민-2',
        then: '둘이 식탁에서 학교마다 점수를 계산해 봤다. 될 것 같기도 하고 안 될 것 같기도 해서 한참 했는데도 모르겠다.',
      },
    ],
    paperDown: [
      {
        say: '“밥부터 먹자.”',
        fx: '신뢰+3 피로-3 체력-3',
        then: '밥 먹자는 말밖에 안 나왔다. 한 소리 들을 줄 알았는지 {아이} 얼굴이 좀 풀렸다. 밥도 두 그릇 먹었다.',
      },
      {
        say: '“이 점수로 갈 데를 찾으면 되지.”',
        fx: '열정+4 스트레스+2 예민+2',
        then: '“벌써?” 하면서도 {아이}이/가 의자를 끌고 왔다. 대학 홈페이지를 하나씩 찾아보니 갈 만한 데가 아주 없지는 않았다.',
      },
      {
        say: '“모의고사 때는 안 이랬잖아.”',
        fx: '예민-4 신뢰-6 스트레스+5',
        then: '“나도 알아.” {아이}이/가 종이를 도로 접었다. 제일 속상한 건 본인일 텐데 그 말은 하지 말걸 그랬다.',
      },
    ],
    win: [
      [
        {
          say: '“네가 해냈다.”',
          fx: '신뢰+4 열정+3 피로+1',
          then: '“응.” {아이}이/가 웃었다. 정말 자기가 한 거다. 옆에서 본 내가 제일 잘 안다.',
        },
        {
          say: '“{나}도 고생한 거 알지?”',
          fx: '체력+4 신뢰+2 부부-3',
          then: '“알지. 맨날 데리러 왔잖아.” {아이}이/가 그렇게 말해 줘서 울컥했다. {짝}은/는 자기 얘기는 왜 없냐고 서운해했다.',
        },
        {
          say: '“{이웃} 엄마한테 말해도 돼?”',
          fx: '예민-6 신뢰-3',
          then: '벌써 문자를 쓰고 있었는데 {아이}이/가 봤다. 좀 이따 하라고 한다. 그래도 결국 못 참고 보냈다.',
        },
      ],
      [
        {
          say: '“오늘은 제일 비싼 거 시키자.”',
          fx: '현금-6 스트레스-5 신뢰+2',
          then: '비싼 걸 시키자고 했는데 다들 족발이 좋다고 했다. 그래서 제일 큰 걸로 시켰다.',
        },
        {
          say: '“그래서 어디가 제일 좋아?”',
          fx: '신뢰+3 스트레스+3',
          then: '“하루만 그냥 좋아하면 안 돼?” 고르는 건 내일 하기로 했다. 나만 밤에 몰래 비교해 봤다.',
        },
        {
          say: '“장학금 더 주는 데로 가자.”',
          fx: '부부+4 신뢰-4',
          then: '“나 붙은 지 10분 됐어.” {아이}이/가 웃다가 말았다. {짝}은/는 맞는 말이라는데, 하필 지금 할 말은 아니었다.',
        },
      ],
      [
        {
          say: '“이제 자도 돼.”',
          fx: '피로-6 스트레스-3 열정-2',
          then: '{아이}은/는 그날 14시간을 잤다. 그동안 얼마나 긴장하고 지냈을까 싶다.',
        },
        {
          say: '“여기는 왜 썼더라?”',
          fx: '신뢰-2 예민-3',
          then: '“{나}가 쓰자고 했잖아.” 기억이 안 난다. 붙었으니 내가 쓰자고 한 걸로 했다.',
        },
        {
          say: '“{나}은/는 지금도 안 믿긴다.”',
          fx: '신뢰+3 열정+1 예민+1',
          then: '“나도.” {아이}이/가 화면을 다시 보여 줬다. 아까부터 몇 번을 봤는지 모르겠다. 봐도 봐도 좋다.',
        },
      ],
    ],
    // 아이가 넣고 싶다고 했던 바로 그곳에 붙었을 때
    wish: [
      {
        say: '“네가 넣자고 한 데 맞지?”',
        fx: '신뢰+5 열정+2 예민+2',
        then: '“내가 {때}부터 말했잖아.” {아이}이/가 으스댔다. 그때 넣어 주길 정말 잘했다.',
      },
      {
        say: '“솔직히 {나}는 안 될 줄 알았어.”',
        fx: '자율+4 스트레스-3 신뢰-3',
        then: '“알아. 원서 쓰던 날 얼굴에 다 쓰여 있었어.” {아이}은/는 화도 안 내고 웃기만 했다. 믿어 주는 척이라도 할걸 그랬다.',
      },
      {
        say: '아무 말도 못 하고 안는다',
        fx: '신뢰+4 피로+3',
        then: '“숨 막혀.” 그러면서도 {아이}은/는 그대로 안겨 있었다. 안아 본 게 얼마 만인지 모르겠다.',
      },
    ],
    back: [
      {
        say: '“고생했어.”',
        fx: '신뢰+5 스트레스-5 체력-3',
        then: '“{나}도 고생했어.” {아이}이/가 그렇게 말해 주는데 눈물이 나서 혼났다.',
      },
      {
        say: '“거봐, 된다고 했지?”',
        fx: '열정+4 예민-4 신뢰-2',
        then: '“어제까지 한숨 쉬던 사람이 누군데.” {아이}한테 다 들렸나 보다. 티를 안 낸다고 했는데 미안했다.',
      },
      {
        say: '“소리 한번 지를까?”',
        fx: '스트레스-7 부부+1 예민+3',
        then: '밤이라 베개에 대고 같이 소리를 질렀다. 속이 다 시원했다. {아이}이/가 이렇게 웃는 건 몇 달 만에 본다.',
      },
    ],
    wait: [
      [
        {
          say: '“이 정도면 돼. 될 거야.”',
          fx: '열정+4 예민+3',
          then: '“{나}가 어떻게 알아?” 그러면서도 얼굴은 풀렸다. 이제 안 되면 내 탓이다.',
        },
        {
          say: '“없는 셈 치자.”',
          fx: '스트레스-4 열정-3',
          then: '“그게 마음대로 돼?” 그날 밤 합격 조회는 {아이}보다 내가 더 많이 눌러 봤다.',
        },
        {
          say: '“언제까지 기다리면 되는데?”',
          fx: '신뢰+3 스트레스+2',
          then: '{아이}이/가 날짜를 읽어 줬다. 마지막 날은 합격 연락이 전화로만 온다고 했다. 하필 그날 나는 회의가 두 개다.',
        },
      ],
      [
        {
          say: '“앞사람이 더 좋은 데 붙기를 빌자.”',
          fx: '신뢰+3 스트레스-2 예민+2',
          then: '모르는 사람이 붙기를 이렇게 바라는 건 처음이다. {아이}도 제발 다른 데로 가라고 했다.',
        },
        {
          say: '“예비도 실력이야.”',
          fx: '열정+3 신뢰-1',
          then: '“실력이면 붙여 줬겠지.” 틀린 말은 아니라 더 할 말이 없었다. 그래도 {아이} 기분은 좀 풀린 것 같다.',
        },
        {
          say: '“그만 보고 자자.”',
          fx: '피로-4 신뢰-2',
          then: '불은 껐는데 {아이} 이불 속에서 휴대폰 불빛이 새어 나왔다. 오늘은 그냥 못 본 척했다.',
        },
      ],
    ],
    fail: [
      [
        {
          say: '“괜찮아. 여기만 대학이야?”',
          fx: '열정+3 스트레스-1 신뢰-2',
          then: '“괜찮은지는 내가 정할게.” 달래 주려던 건데 더 속상하게 한 것 같다.',
        },
        {
          say: '“속상하지.”',
          fx: '신뢰+5 스트레스-3 체력-3',
          then: '{아이}이/가 고개를 끄덕이다가 울었다. 실컷 울고 나더니 배고프다고 해서 라면을 끓여 줬다.',
        },
        {
          say: '“{물음}”',
          fx: '예민-4 신뢰-5 스트레스+4',
          then: '“지금 그걸 왜 물어.” {아이}이/가 고개를 돌렸다. 나도 내가 왜 물었는지 모르겠다.',
        },
      ],
      [
        {
          say: '“치킨 시킬까?”',
          fx: '현금-3 스트레스-4 피로+1',
          then: '별로 생각 없다더니 다리 두 개는 {아이}이/가 다 먹었다. 먹는 걸 보니 그래도 마음이 좀 놓인다.',
        },
        {
          say: '“네 탓 아니야.”',
          fx: '신뢰+3 열정-2',
          then: '“그럼 누구 탓인데?” 누구 탓도 아니라고 했다. 말은 안 해도 {아이}이/가 고개는 끄덕였다.',
        },
        {
          say: '“그러게 낮춰 쓰자고 했잖아.”',
          fx: '예민-6 신뢰-7',
          then: '그 말에 {아이}이/가 그대로 나가 버렸다. 바로 후회했다. 30분쯤 뒤에 들어왔는데 미안하다는 말을 먼저 못 꺼냈다.',
        },
      ],
      [
        {
          say: '“동네 한 바퀴만 걷자.”',
          fx: '신뢰+4 피로-3 체력-4',
          then: '걷다 보니 두 바퀴를 돌았다. 대학 얘기는 서로 안 하고 편의점에서 어묵만 사 먹고 들어왔다.',
        },
        {
          say: '“{나}도 떨어져 봤어.”',
          fx: '신뢰+3 스트레스-4 예민+2',
          then: '{아이}은/는 대학 얘기인 줄 알고 듣다가 운전면허를 세 번 떨어진 얘기인 걸 알고 오늘 처음 웃었다. 그때는 창피했는데 이럴 때 쓸 데가 있다.',
        },
        {
          say: '“이제 다음 얘기 좀 하자.”',
          fx: '성실+3 스트레스+4 예민-2',
          then: '“하루만 있다가.” {아이}이/가 그러길래 알았다고 했다. 내 마음이 급해서 꺼낸 말이었다.',
        },
      ],
      [
        {
          say: '“그만 들여다보고 귤이나 까자.”',
          fx: '신뢰+2 스트레스-4 체력-2',
          then: '셋이 귤을 까먹으면서 텔레비전을 봤다. 조금 있으니까 {아이}도 웃기는 했다.',
        },
        {
          say: '“학교가 보는 눈이 없네.”',
          fx: '열정+3 신뢰+1 예민+3',
          then: '“{떨} 군데가 다?” {아이}이/가 되물었다. 위로하려고 한 말인데 별로 도움이 안 된 것 같다.',
        },
        {
          say: '어깨를 주물러 준다',
          fx: '피로-4 신뢰+3 체력-4',
          then: '어깨가 돌덩이처럼 뭉쳐 있었다. 아프다면서도 그만하라고는 안 했다.',
        },
      ],
    ],
    failRegular: [
      [
        {
          say: '“아직 끝난 거 아니야.”',
          fx: '열정+3 스트레스+2',
          then: '“나도 알아.” 말은 그렇게 해 놓고 {아이}이/가 조회 화면을 한 번 더 열어 봤다.',
        },
        {
          say: '일단 안아 준다',
          fx: '신뢰+5 스트레스-3 체력-3',
          then: '뿌리칠 줄 알았는데 가만히 안겨 있었다. 어깨가 들썩이는 걸 보니 우는 것 같았다. 나도 참느라 혼났다.',
        },
        {
          say: '“너무 높게 썼나 보다.”',
          fx: '예민-4 신뢰-4',
          then: '“같이 정했잖아.” 생각해 보니 높은 데를 쓰자고 더 우긴 건 나였다. 안 해도 될 소리를 했다.',
        },
      ],
      [
        {
          say: '“올해 다 안 되면 어떻게 할지 얘기할까?”',
          fx: '성실+3 신뢰+1 스트레스+4',
          then: '“오늘은 말고.” {아이}이/가 내 말을 막았다. 언젠가는 해야 할 얘기인데 서로 피하고만 있다.',
        },
        {
          say: '“오늘은 그냥 놀자.”',
          fx: '현금-5 스트레스-5 신뢰+2',
          then: '볼링장에 갔는데 셋 다 형편없이 쳤다. 오랜만에 웃기는 했는데 집에 오는 차 안에서는 다들 말이 없었다.',
        },
        {
          say: '“돈 걱정은 하지 마.”',
          fx: '열정+3 신뢰+2 부부-4',
          then: '{아이}이/가 고개를 끄덕였다. 방을 나오는데 {짝}이/가 따라 나와서 무슨 돈으로 그러냐고 한숨을 쉬었다.',
        },
      ],
      [
        {
          say: '“끝까지 보느라 고생했다.”',
          fx: '신뢰+4 스트레스-4 체력-3',
          then: '“고생은 {나}가 했지.” 그 말을 듣는데 눈물이 나서 부엌에 가 있었다.',
        },
        {
          say: '“이제 어떻게 하고 싶어?”',
          fx: '자율+4 신뢰+1 스트레스+3',
          then: '“그거 오늘 정해야 돼?” 급할 것 없다고 하고 저녁에 뭐 먹을지만 정했다.',
        },
        {
          say: '“다들 그래.”',
          fx: '예민-3 신뢰-4',
          then: '“다들 누구?” 할 말이 없었다. 안 하느니만 못한 말이었다.',
        },
      ],
    ],
    // 재수한 해의 발표. 작년에 한 말을 똑같이 하지 않는다.
    winAgain: [
      [
        {
          say: '“1년 더 한 보람이 있네.”',
          fx: '신뢰+4 열정+3 피로+1',
          then: '“보람은 내가 있지. {나}는 밥만 했잖아.” {아이}이/가 웃으면서 말했다. 새벽밥 한 것도 쉬운 일은 아니었는데.',
        },
        {
          say: '“{나}도 재수한 기분이야.”',
          fx: '체력+4 신뢰+2 부부-3',
          then: '“{나}는 수능 안 봤잖아.” {아이}이/가 웃었다. {짝}이/가 자기도 1년 동안 고생했다며 끼어들었다.',
        },
        {
          say: '“작년에 붙었으면 얼마나 좋아.”',
          fx: '예민-6 신뢰-3',
          then: '“방금 붙었는데 작년 얘기를 해?” 좋아하던 {아이} 얼굴이 굳었다. 좋은 날 안 해도 될 말을 했다.',
        },
      ],
    ],
    waitRegular: [
      [
        {
          say: '“이번에도 끝까지 기다려 보자.”',
          fx: '열정+4 예민+3',
          then: '“기다리는 건 이제 자신 있어.” {아이}이/가 달력에 마지막 날을 표시했다. 나는 그날 휴가를 냈다.',
        },
        {
          say: '“번호는 하루에 한 번만 보자.”',
          fx: '스트레스-4 열정-3',
          then: '“좋아. 한 번만.” 그래 놓고 저녁도 되기 전에 {아이}도 나도 몰래 또 봤다.',
        },
        {
          say: '“앞사람들은 어디로 갈까?”',
          fx: '신뢰+3 스트레스+2',
          then: '“다 더 좋은 데로 갔으면 좋겠다.” 얼마나 붙고 싶으면 그런 말을 할까 싶어서 마음이 짠했다.',
        },
      ],
      [
        {
          say: '“예비끼리 모아 놓으니까 든든하네.”',
          fx: '신뢰+3 스트레스-2 예민+2',
          then: '“뭐가 든든해.” {아이}이/가 그러면서도 번호가 작은 데부터 하나씩 적어 놨다.',
        },
        {
          say: '“마지막 날에는 전화기 옆에 있자.”',
          fx: '열정+3 신뢰-1',
          then: '“그날은 말 걸지 마.” 아직 며칠이나 남았는데 벌써부터 말을 걸지 말라고 한다.',
        },
        {
          say: '“오늘은 접고 자자.”',
          fx: '피로-4 신뢰-2',
          then: '{아이}은/는 누웠다가 다시 일어나서 번호를 확인했다. 밤에는 안 바뀌는 줄 알면서도 나도 자꾸 보게 된다.',
        },
      ],
    ],
    waitAgain: [
      [
        {
          say: '“작년 이맘때보다는 낫다.”',
          fx: '열정+4 예민+3',
          then: '“작년 얘기 하지 않기로 했잖아.” 말은 그렇게 해도 {아이}이/가 조금 웃었다. 작년보다 나은 건 사실이니까.',
        },
        {
          say: '“기다리는 동안 딴생각을 하자.”',
          fx: '스트레스-4 열정-3',
          then: '“무슨 딴생각?” 막상 하려니 떠오르는 게 없어서 결국 또 예비 번호 얘기를 했다.',
        },
        {
          say: '“전화 받을 준비부터 하자.”',
          fx: '신뢰+3 스트레스+2',
          then: '{아이}이/가 전화 오면 뭐라고 해야 하냐고 물었다. 등록하겠다는 말만 잘하면 된다고 했다. 진짜 전화가 오면 좋겠다.',
        },
      ],
    ],
    failAgain: [
      [
        {
          say: '“한 장 봤을 뿐이야.”',
          fx: '열정+3 스트레스-1 신뢰-2',
          then: '“그 한 장에 1년이 들어갔는데?” {아이}은/는 그 말이 서운했다고 한다. 그렇게 쉽게 할 말이 아니었다.',
        },
        {
          say: '옆에 가서 앉는다',
          fx: '신뢰+5 스트레스-3 체력-3',
          then: '{아이}이/가 의자를 반쯤 내줘서 둘이 걸터앉았다. 그러고 좀 있으니까 {아이}이/가 내 어깨에 머리를 기댔다.',
        },
        {
          say: '“어디가 모자랐을까?”',
          fx: '성실+3 신뢰-3 스트레스+3',
          then: '“그걸 알면 내가 여기 붙었지.” {아이}이/가 짜증을 냈다. 지금 물어볼 말은 아니었다.',
        },
      ],
      [
        {
          say: '“저녁은 네가 정해.”',
          fx: '스트레스-4 신뢰+3 현금-3',
          then: '매운 게 먹고 싶다고 해서 셋이 떡볶이를 먹었다. 눈물이 나는 게 매워서인지 속상해서인지 모르겠다.',
        },
        {
          say: '“다음 발표는 언제야?”',
          fx: '성실+3 스트레스+3 신뢰-1',
          then: '“{나} 휴대폰 배경 화면에 있잖아.” 발표 날짜를 배경 화면으로 해 놓은 걸 {아이}한테 들켰다.',
        },
        {
          say: '“{나}는 네가 자랑스러운데.”',
          fx: '신뢰+4 예민+2',
          then: '“떨어졌는데?” {아이}이/가 이상하다는 얼굴로 봤다. 떨어졌어도 그렇다고 했더니 알았다면서 조금 웃었다.',
        },
      ],
    ],
    backAgain: [
      {
        say: '“됐다. 이제 됐다.”',
        fx: '신뢰+5 스트레스-5 체력-3',
        then: '그 말만 몇 번을 했는지 모르겠다. {아이}이/가 웃으면서 이제 그만하라고 했다. 1년 동안 듣고 싶던 말이었다.',
      },
      {
        say: '“하나면 되는 거야.”',
        fx: '열정+4 예민-4 신뢰-2',
        then: '“아까는 하나 갖고 되겠냐며.” 그런 말을 하기는 했는데, 막상 하나 붙고 나니 더 바랄 게 없다.',
      },
      {
        say: '“누구한테 제일 먼저 말할래?”',
        fx: '스트레스-7 부부+1 예민+3',
        then: '“{나}한테 말했잖아. 방금.” 그 말에 눈물이 나려고 해서 화장실에 가서 세수를 하고 왔다.',
      },
    ],
    wishAgain: [
      {
        say: '“작년부터 가고 싶던 데지?”',
        fx: '신뢰+5 열정+2 예민+2',
        then: '“응. 작년에는 말만 했지.” {아이}이/가 책상 서랍에서 학교 안내 책자를 꺼냈다. 하도 들여다봐서 책자가 너덜너덜하다.',
      },
      {
        say: '“이걸 해내네.”',
        fx: '자율+4 스트레스-3 신뢰-3',
        then: '“못 할 줄 알았어?” 그런 건 아니고 걱정은 많이 했다고 털어놨다. {아이}은/는 그럴 줄 알았다면서도 싫지 않은 얼굴이었다.',
      },
      {
        say: '손을 꼭 잡아 준다',
        fx: '신뢰+4 피로+3',
        then: '{아이} 손이 땀으로 다 젖어 있었다. 1년 동안 애쓴 게 생각나서 놓지를 못했다.',
      },
    ],
    // 사이가 멀어서 문 앞에서 듣는 날. 얼굴을 못 보니 할 수 있는 일이 다르다.
    shut: [
      [
        {
          say: '문 밑으로 초콜릿을 밀어 넣는다',
          fx: '신뢰+4 체력-2',
          then: '조금 있으니까 초콜릿이 안으로 쑥 들어갔다. 말은 없어도 먹기는 하는 모양이다.',
        },
        {
          say: '‘밥 먹을 때 불러’라고 문자를 보낸다',
          fx: '스트레스-3 신뢰+1 예민+2',
          then: '‘응’ 한 글자가 왔다. {아이}은/는 밤 열한 시에 혼자 나와서 먹었다. 설거지까지 해 놨다.',
        },
        {
          say: '문을 열고 들어간다',
          fx: '예민-4 신뢰-6 스트레스+3',
          then: '“들어오지 말랬잖아.” {아이}이/가 등을 돌렸다. 걱정돼서 들어갔는데 뭐라고 해야 할지 몰라서 그냥 나왔다.',
        },
      ],
      [
        {
          say: '문에 등을 대고 앉는다',
          fx: '신뢰+4 스트레스-1 체력-4',
          then: '바닥이 찬데도 그러고 앉아 있었다. 꽤 지나서 안에서 “이제 가서 자” 하는 소리가 들렸다.',
        },
        {
          say: '“{나} 여기 있을게.”',
          fx: '신뢰+2 예민+3',
          then: '“있지 마.” 발소리를 크게 내며 거실로 갔다가 살금살금 돌아왔다. 마루가 삐걱거려서 들켰을 거다.',
        },
        {
          say: '“그러게 낮춰 쓰자고 했잖아.”',
          fx: '예민-6 신뢰-7',
          then: '속상해서 문에 대고 그렇게 말해 버렸다. {아이}은/는 저녁 먹으라고 해도 안 나왔다.',
        },
      ],
      [
        {
          say: '라면을 끓여서 문 앞에 둔다',
          fx: '신뢰+3 스트레스-2 체력-3',
          then: '조금 뒤에 보니 국물까지 다 먹고 냄비를 내놨다. 굶지는 않아서 다행이다.',
        },
        {
          say: '{짝}한테 들어가 보라고 한다',
          fx: '스트레스-3 부부-3',
          then: '{짝}이/가 한참 있다가 나왔다. 그냥 옆에 앉아 있다가 왔다고 한다. 나 말고 {짝}은/는 들어오게 하니 조금 서운했다.',
        },
        {
          say: '“얼굴만 보자.”',
          fx: '신뢰+2 예민+2 스트레스+2',
          then: '문이 조금 열렸는데 눈이 빨갰다. “봤지?” 하고는 도로 닫아 버렸다.',
        },
      ],
      [
        {
          say: '방문 손잡이에 간식 봉지를 걸어 둔다',
          fx: '신뢰+3 스트레스-2 체력-3',
          then: '나중에 보니 과자는 가져가고 젤리는 남겨 뒀다. 젤리를 안 좋아하는 줄 이제야 알았다.',
        },
        {
          say: '종이에 써서 문 밑으로 넣는다',
          fx: '스트레스-3 신뢰+1 예민+2',
          then: '‘수고했어’라고 써서 넣었다. 한참 있다가 ‘응’이라고 문자가 왔다. 그래도 답은 해 준다.',
        },
        {
          say: '“남들 다 붙는데 왜 너만.”',
          fx: '예민-6 신뢰-7',
          then: '말하자마자 후회했다. 문 안에서는 아무 소리도 안 났고 {아이}은/는 저녁도 안 먹었다.',
        },
      ],
      [
        {
          say: '거실 불을 켜 두고 기다린다',
          fx: '신뢰+4 스트레스-1 체력-4',
          then: '새벽 한 시에 {아이}이/가 물 마시러 나왔다가 왜 안 자냐고 물었다. 그 말이라도 걸어 줘서 고마웠다.',
        },
        {
          say: '{친구}한테 {아이}이랑/랑 통화 좀 해 달라고 부탁한다',
          fx: '스트레스-3 부부-3',
          then: '10분 뒤에 방에서 {친구}이랑/랑 통화하는 소리가 났다. {짝}은/는 그걸 듣더니 우리한테는 왜 저렇게 말을 안 할까 하고 서운해했다.',
        },
        {
          say: '“저녁 같이 먹자.”',
          fx: '신뢰+2 예민+2 스트레스+2',
          then: '{아이}이/가 나와서 앉기는 했다. 말은 한마디도 안 했지만 밥은 다 먹고 들어갔다.',
        },
      ],
    ],
    // 예비 번호를 기다리는 하루
    idle: [
      {
        say: '“영화나 보러 가자.”',
        fx: '현금-4 신뢰+3 스트레스-4',
        then: '둘 다 영화는 안 보고 휴대폰만 봤다. 무슨 내용이었는지 하나도 기억이 안 난다.',
      },
      {
        say: '“전화는 {나}가 받을게. 너는 자.”',
        fx: '피로-5 체력-5 신뢰+2',
        then: '화장실에 갈 때도 전화기를 들고 갔는데 하루 종일 광고 전화만 왔다.',
      },
      {
        say: '“작년엔 예비 몇 번까지 붙었대?”',
        fx: '정보+2 스트레스+4',
        then: '{이웃} 엄마는 12번까지 됐다고 하고 인터넷에는 4번까지라고 나온다. 입학처에 물어보니 알려 줄 수 없다고 했다.',
      },
    ],
    idleLater: [
      {
        say: '“만두나 빚을까?”',
        fx: '현금-4 신뢰+3 스트레스-4',
        then: '손에 밀가루가 묻으니까 발표 창을 열고 싶어도 못 열었다. 덕분에 두 시간은 잊고 지냈다.',
      },
      {
        say: '“조회는 {나}가 할게. 너는 나갔다 와.”',
        fx: '피로-5 체력-5 신뢰+2',
        then: '{아이}은/는 {친구}이랑/랑 두 시간을 걷고 들어왔다. 얼굴이 좀 나아졌다. 나는 그동안 집에서 조회만 눌렀다.',
      },
      {
        say: '“정시 예비는 얼마나 빠지는지 찾아보자.”',
        fx: '정보+2 스트레스+4',
        then: '‘작년에는 거의 안 빠졌어요’라는 글과 ‘작년에는 확 빠졌어요’라는 글이 나란히 있었다. 찾아볼수록 더 모르겠다.',
      },
    ],
    // 전화를 받은 뒤
    called: [
      {
        say: '“소리 질러도 돼.”',
        fx: '스트레스-7 신뢰+3 예민+2',
        then: '다 같이 소리를 질렀는데 {짝}이/가 제일 크게 질렀다. 말은 안 했어도 제일 마음을 졸였나 보다.',
      },
      {
        say: '“할머니한테는 네가 전화해.”',
        fx: '신뢰+2 열정+3 피로+2',
        then: '할머니는 “어디라고?” 하고 자꾸 되물으셨다. 안 들리시는 게 아니라 또 듣고 싶으신 거였다. {아이}은/는 그때마다 또박또박 대답했다.',
      },
      {
        say: '“등록금 계좌부터 보자.”',
        fx: '부부+3 예민-2 신뢰-2',
        then: '두 시간 안에 등록금을 넣어야 해서 좋아할 틈도 없이 셋 다 은행 앱부터 열었다. 돈을 다 보내고 나서야 {아이}을/를 안아 줬다.',
      },
    ],
    silentLater: [
      {
        say: '“나가서 좀 걷자.”',
        fx: '신뢰+3 피로-2 체력-3',
        then: '붕어빵을 세 개 샀는데 하나를 더 주셨다. 추워도 나오길 잘했다. {아이}이/가 두 개나 먹었다.',
      },
      {
        say: '“하루 종일 고생했다.”',
        fx: '예민+3 신뢰+2 스트레스+1',
        then: '“{나}도.” {아이}이/가 그 말만 하고 방으로 들어갔다. 더 해 줄 수 있는 게 없어서 속상했다.',
      },
      {
        say: '“불 끄고 일찍 자자.”',
        fx: '피로-5 스트레스-3 열정-3',
        then: '아홉 시에 불을 다 끄고 누웠는데 잠이 안 왔다. 옆방에서 {아이} 코 고는 소리가 나서 나도 마음을 놓았다.',
      },
    ],
    // 여섯 시가 지났는데 전화가 오지 않은 날
    silent: [
      {
        say: '“밥 먹자.”',
        fx: '신뢰+3 피로-2 체력-3',
        then: '밥할 기운도 없어서 찬밥을 물에 말아 먹었다. {아이}이/가 이것도 맛있다고 해 줘서 고마웠다.',
      },
      {
        say: '“우리가 학교에 전화해 볼까?”',
        fx: '예민+3 신뢰+2 스트레스+1',
        then: '‘업무 시간이 끝났습니다’라는 녹음만 나왔다. 그래도 전화까지 해 봤으니 미련은 없다.',
      },
      {
        say: '“휴대폰 끄고 자자.”',
        fx: '피로-5 스트레스-3 열정-3',
        then: '며칠 만에 벨 소리를 끄고 누웠다. 다들 지쳤는지 눕자마자 곯아떨어졌다.',
      },
    ],
  }
  // 성적표를 한 칸 뒤집을 때마다 붙는 한 줄
  const paper = {
    weather: [
      '올해는 시험이 쉬웠다고 한다(물수능). 다들 잘 봤을 테니 마냥 좋아할 일은 아니다.',
      '올해 시험은 작년과 비슷했다고 한다. 딱히 어려웠던 과목도 없었단다.',
      '올해는 시험이 어려웠다고 한다(불수능). 우리 집만 어려운 게 아니라니 그건 다행이다.',
    ],
    up2: [
      '“이렇게 많이 올랐다고? 이거 내 거 맞아?” {아이}이/가 맨 위에 적힌 이름을 다시 읽었다.',
      '두 등급이 넘게 올랐다. {아이}이/가 잘못 본 줄 알고 몇 번을 다시 봤다.',
      '“{나}, 나 지금 소리 질러도 돼?” 질러도 된다고 했는데 막상 소리가 안 나왔다.',
    ],
    up: [
      '모의고사보다 한 등급 올랐다. {아이} 얼굴이 환해졌다.',
      '“이건 찍은 게 맞았나 봐.” 찍은 것도 실력이라고 해 줬다.',
      '여기도 올랐다. {짝}이/가 의자를 바짝 당겨 앉았다.',
      '“나 뭐 잘못 본 거 아니지?” 셋이 번갈아 확인했다.',
      '한 등급 올랐다. {아이}이/가 점심 먹고 졸렸던 과목이라 걱정했단다.',
      '이것도 올랐다. {짝}이/가 잘했다고 {아이} 등을 두드려 줬다.',
    ],
    same: [
      '모의고사 때 그대로다. 올랐으면 했는데 조금 아쉽다.',
      '지난번과 똑같다. 안 떨어진 것만 해도 다행이다.',
      '“예상대로네.” {아이}이/가 덤덤하게 말했다.',
      '이것도 그대로다. {짝}이/가 이 정도면 잘 본 거라고 했다.',
      '또 그대로다. 놀랄 일이 없는 것도 오늘은 고맙다.',
      '여기도 지난번 등급 그대로다. {아이}이/가 “다음” 하고 바로 옆 칸으로 손을 옮겼다.',
      '“그래도 안 떨어졌다.” {아이}이/가 말했다. 이번에도 지난번 등급 그대로다.',
    ],
    down: [
      '모의고사보다 한 등급 내려갔다. {짝}이/가 “어?” 하려다 입을 다물었다.',
      '“아, 여기.” {아이}은/는 어디서 틀렸는지 벌써 아는 얼굴이었다.',
      '여기도 내려갔다. {짝}이/가 얼른 다음 칸을 보자고 했다.',
      '“이거 밀려 쓴 거 아니야?” 내가 물었더니 아니라고 했다. 차라리 밀려 쓴 거였으면 싶었다.',
      '한 등급 내려갔다. {아이}이/가 시간이 모자라서 마지막 두 문제를 못 풀었다고 했다.',
      '내려갔다. {짝}이/가 괜찮다고 하는데 목소리에 힘이 없었다.',
    ],
    down2: [
      '“…왜 이래.” {아이}이/가 그 말만 하고 숫자를 다시 들여다봤다.',
      '두 등급 넘게 내려갔다. {아이}이/가 보기 싫은지 손으로 가려 버렸다.',
      '“이거 하나 때문에.” {아이}이/가 말을 하다가 말았다. 나도 가슴이 철렁했다.',
    ],
    edge: '{점}점. {선}점부터 {급}등급이다. “한 문제잖아. 딱 한 문제.” {아이}은/는 그게 몇 번 문제인지도 알고 있었다.',
    one: '1등급이다. 다들 믿기지 않아서 숫자만 보다가 뒤늦게 소리를 질렀다.',
    history: '한국사 {급}등급. {아이}이/가 이건 별로 안 중요하다고 했다.',
  }
  // 학기 성적표를 받은 날. 첫 성적표, 올랐을 때, 그대로일 때, 내려갔을 때
  const term = {
    first: [
      [
        {
          say: '“고생했다. 등수는 나중에 볼게.”',
          fx: '신뢰+3 예민-2 스트레스+1',
          then: '나중에 본다고 해 놓고 {아이}이/가 방에 들어가자마자 봤다. 하고 싶은 말이 있었는데 나중에 본다고 한 게 있어서 꾹 참았다.',
        },
        {
          say: '“이거 몇 명 중에 몇 등이야?”',
          fx: '성실+3 신뢰-3 스트레스+3',
          then: '“200명 중에….” {아이}은/는 등수는 말하지 않고 표만 가리켰다. 등수부터 묻는 게 싫었던 것 같다.',
        },
        {
          say: '“제일 잘한 거부터 말해 봐.”',
          fx: '열정+4 성실-1',
          then: '급식이라고 장난을 치더니 {강한과목} 얘기를 신나서 했다. 선생님 흉내까지 내는데 오랜만에 실컷 웃었다.',
        },
      ],
    ],
    gifted: [
      [
        {
          say: '“고생했다. 학점은 나중에 볼게.”',
          fx: '신뢰+3 예민-2 스트레스+1',
          then: '나중에 본다고 해 놓고 {아이}이/가 방에 들어가자마자 봤다. 하고 싶은 말이 있었는데 나중에 본다고 한 게 있어서 꾹 참았다.',
        },
        {
          say: '“B면 잘한 거야, 못한 거야?”',
          fx: '정보+3 신뢰-3 스트레스+3',
          then: '여기서는 B가 제일 많다고 한다. 중학교 때 A만 받던 애라 그 말을 하면서도 표정이 안 좋았다. 등수가 없으니 나는 잘한 건지 더 모르겠다.',
        },
        {
          say: '“제일 재미있던 수업부터 말해 봐.”',
          fx: '열정+4 성실-1',
          then: '{강한과목} 시간에 한 실험 얘기를 30분이나 했다. 반은 못 알아들었는데 신이 나서 손까지 써 가며 설명하는 게 좋아서 끝까지 들었다.',
        },
      ],
    ],
    up: [
      [
        {
          say: '“이 정도면 용돈 올려 줄게.”',
          fx: '현금-5 열정+5',
          then: '얼마나 올려 줄 거냐고 바로 묻는다. 한참 얘기해서 다음 달부터 올려 주기로 했다. 신이 나서 방에 들어갔다.',
        },
        {
          say: '“어떻게 한 거야?”',
          fx: '신뢰+3 자율+3 피로+1',
          then: '“틀린 거 다시 풀었지.” 내가 그렇게 하라고 할 때는 안 듣더니. 그래도 혼자 해낸 거라 많이 칭찬해 줬다.',
        },
        {
          say: '“여기서 만족하면 안 돼.”',
          fx: '성실+4 신뢰-4 스트레스+4',
          then: '“방금 올랐잖아.” {아이}이/가 숟가락을 놓았다. {짝}이/가 식탁 밑으로 내 발을 찼지만 벌써 말한 뒤였다.',
        },
      ],
      [
        {
          say: '“냉장고에 붙이자.”',
          fx: '열정+3 신뢰-2 부부+2',
          then: '고등학생한테 그런 걸 왜 하냐고 떼라고 한다. 그래도 {짝}은/는 냉장고 문을 열 때마다 보고 좋아한다.',
        },
        {
          say: '“할머니한테 네가 말해.”',
          fx: '열정+4 신뢰+2 집중-2',
          then: '할머니는 밥은 먹고 하는 거냐고부터 물으셨다. 다음 날 {아이} 통장에 용돈을 보내 주셨다. {아이}이/가 바로 고맙다고 전화했다.',
        },
        {
          say: '“이제 조금 쉬어도 돼.”',
          fx: '피로-6 성실-2',
          then: '“진짜? 나중에 딴말하기 없기.” {아이}이/가 그날부터 며칠을 푹 잤다. 쉬는 건 좋은데 너무 쉬는 것 같아 조금 불안하다.',
        },
      ],
    ],
    same: [
      [
        {
          say: '“{약한과목}은/는 누구한테 배우면 나아질까?”',
          fx: '성실+2 신뢰+1 체력-2',
          then: '인터넷에 좋은 강의가 많다고 한다. 밤에 옆에 앉아서 같이 봤는데 나는 하나도 모르겠다. 그래도 {아이}은/는 끝까지 들었다.',
        },
        {
          say: '“고기 먹을래?”',
          fx: '현금-5 스트레스-4 신뢰+2',
          then: '“왜? 나 잘한 것도 아닌데.” 잘 봐야만 고기 먹냐고 했더니 웃으면서 따라나섰다. 고기는 {아이}이/가 제일 많이 먹었다.',
        },
        {
          say: '“{이웃}은/는 몇 점이래?”',
          fx: '예민-4 신뢰-6',
          then: '“그 집 가서 살래?” {아이}이/가 바로 화를 냈다. 나도 어릴 때 제일 듣기 싫던 말인데 왜 그랬는지 모르겠다.',
        },
      ],
      [
        {
          say: '“그대로면 잘한 거야.”',
          fx: '신뢰+3 열정-1',
          then: '진심이냐고 묻는다. 진심인데 {아이}은/는 잘 안 믿는 눈치다. 평소에 칭찬을 너무 안 했나 보다.',
        },
        {
          say: '“계획표 같이 다시 짜자.”',
          fx: '성실+4 자율-2 스트레스+2',
          then: '“지금 하자. 토요일에는 늦잠 잘 거야.” {아이}이/가 냉장고에 붙은 저녁 시간표를 떼 왔다.',
        },
        {
          say: '“성적표는 덮고 다 같이 영화 보자.”',
          fx: '스트레스-5 부부+2 성실-2',
          then: '성적 얘기는 안 하기로 하고 셋이 영화를 봤다. 재미는 별로 없었는데 오랜만에 다 같이 있으니 좋았다.',
        },
      ],
      [
        {
          say: '“이번 학기엔 뭐가 제일 재밌었어?”',
          fx: '신뢰+3 열정+3 성실-2',
          then: '체육대회가 제일 재미있었다고 한다. 그날 찍은 사진을 다 보여 줬다. 학교에서 이렇게 잘 웃는 줄 몰랐다.',
        },
        {
          say: '“저녁 시간표에서 뭐 하나 뺄까?”',
          fx: '신뢰+2 스트레스-2 예민+2',
          then: '“어느 거?” 셋이 시간표를 펴 놓고 봤는데 막상 빼려니 다 아까워서 하나도 못 뺐다.',
        },
        {
          say: '“꾸준한 게 제일 어려운 거래.”',
          fx: '성실+3 신뢰-1',
          then: '“누가 그래?” 회사에서 들은 말이라고 했더니 시큰둥했다. 위로라고 한 말인데 별로 와닿지 않았나 보다.',
        },
      ],
    ],
    down: [
      [
        {
          say: '“제일 속상한 건 뭐야?”',
          fx: '신뢰+5 스트레스-3 체력-3',
          then: '공부한 데서 틀린 게 제일 속상하다고 한다. 10분 동안 그 문제 얘기를 들어 줬다. 그동안 결과만 보고 뭐라고 했구나 싶었다.',
        },
        {
          say: '“이번 방학에 {약한과목}만 다시 하자.”',
          fx: '성실+4 스트레스+4 현금-4',
          then: '“진짜 {약한과목}만 하면 돼?” 다른 건 안 시키겠다고 약속하고 교재도 {약한과목}만 세 권 주문했다.',
        },
        {
          say: '“휴대폰 좀 그만 봐라.”',
          fx: '집중+3 신뢰-6 예민-3',
          then: '“{나}도 맨날 보잖아.” 맞는 말이라 더 화가 났다. 결국 둘 다 기분만 상했다.',
        },
      ],
      [
        {
          say: '“나가서 바람 좀 쐬자.”',
          fx: '스트레스-5 신뢰+3 체력-3',
          then: '편의점까지 걸어갔다 왔다. {아이}이/가 컵라면을 고르면서 “다음엔 안 떨어질게” 했다. 그 말을 들으니 내가 그동안 부담을 많이 줬구나 싶었다.',
        },
        {
          say: '“학원을 새로 알아볼까?”',
          fx: '정보+4 스트레스+3 신뢰-2',
          then: '최 실장은 전화를 받자마자 안 그래도 연락하려고 했다고 한다. 성적이 떨어진 걸 어떻게 벌써 아는지 모르겠다.',
        },
        {
          say: '“괜찮아. 다음에 잘하면 되지.”',
          fx: '열정+2 스트레스-2 신뢰-1',
          then: '“그 말 지난번에도 했어.” 그러고 보니 매번 그 말만 했다. 이번에는 뭐가 어려웠는지부터 물어봤다.',
        },
      ],
      [
        {
          say: '“나도 수학 47점 받은 적 있어.”',
          fx: '신뢰+4 스트레스-4 예민+2',
          then: '“진짜? 언제?” 고2 때라고 했더니 {아이}이/가 못 믿겠다고 했다. 할머니한테 전화해서 확인까지 하고는 좀 웃었다.',
        },
        {
          say: '“이유가 뭐라고 생각해?”',
          fx: '자율+4 스트레스+3',
          then: '“내가 안 했지 뭐.” 너무 빨리 인정하니까 더 혼낼 말이 없었다. 다음 시험은 같이 챙겨 보기로 했다.',
        },
        {
          say: '“이 점수로 어디 가려고.”',
          fx: '예민-5 신뢰-7 성실+1',
          then: '{아이}이/가 밥을 먹다 말고 방으로 들어갔다. 금방 후회하고 문 앞에 반찬을 갖다 놨더니 먹기는 했다.',
        },
      ],
    ],
  }
  // 고3 6월과 8월 모의고사, 그리고 재수 6월
  const mock = {
    june: [
      {
        say: '“여름에 {과목}만 파 보자.”',
        fx: '{과목}+2 피로+4 스트레스+2',
        then: '“말이 쉽지.” {아이}이/가 그러면서도 {과목} 책을 꺼냈다. 사 놓고 안 푼 것까지 다섯 권이나 된다.',
      },
      {
        say: '“수능까지 며칠 남았는지 세지 말자.”',
        fx: '스트레스-4 신뢰+3 성실-1',
        then: '“다섯 달.” {아이}이/가 바로 말했다. 세지 말자고 해 놓고 사실 나도 며칠 남았는지 다 알고 있었다.',
      },
      {
        say: '“수시랑 정시, 어느 쪽이 나아?”',
        fx: '정보+4 스트레스+2',
        then: '담임 선생님은 수시라고 했고 최 실장은 정시라고 했다. {아이}도 아직 모르겠다고 한다. 둘 다 준비하려니 벌써 지친다.',
      },
    ],
    august: [
      {
        say: '“이 점수면 어디까지 쓸 수 있어?”',
        fx: '정보+3 열정+1 스트레스+3',
        then: '{아이}이/가 대학 이름을 셋 말했고 {짝}이/가 하나를 보탰다. {짝}이/가 말한 데가 제일 높았다.',
      },
      {
        say: '“남은 세 달은 {과목}부터 하자.”',
        fx: '{과목}+1.5 피로+3 신뢰-1',
        then: '“세 달도 안 남았어. 열두 주야.” {아이}이/가 고쳐 줬다. 날짜를 다 세고 있었나 보다. 그 말을 들으니 나도 마음이 급해졌다.',
      },
      {
        say: '“오늘은 일찍 자.”',
        fx: '피로-6 신뢰+2 성실-1',
        then: '밤 10시에 불을 껐다. {아이}은/는 금방 잠들었는데 {짝}과/와 나는 늦게까지 원서 얘기를 했다.',
      },
    ],
    again: [
      {
        say: '“작년 이맘때보다 낫지 않아?”',
        fx: '열정+4 예민+2',
        then: '“작년 이맘때 성적표를 아직 갖고 있어?” 버린 줄 알았다며 {아이}이/가 질색을 했다.',
      },
      {
        say: '“{과목}은/는 작년에도 이랬잖아.”',
        fx: '{과목}+2 신뢰-4 스트레스+3 현금-3',
        then: '“그래서 또 하고 있잖아.” 듣고 보니 내가 심했다. 미안해서 {과목} 책값을 챙겨 줬다.',
      },
      {
        say: '“시험은 연습이고 밥은 진짜야. 뭐 먹을래?”',
        fx: '스트레스-4 신뢰+2 성실-1',
        then: '닭볶음탕이 먹고 싶다고 해서 저녁에 바로 했다. 잘 먹는 걸 보니 시험 얘기를 안 꺼내길 잘했다.',
      },
    ],
  }
  // 2월 마지막 밤, 안 가 본 길. 뜨끔한 건 늘 어른 쪽이다.
  const roads = {
    open: '“그때 우리가 다르게 했으면 붙었을지 궁금하지 않아?” {아이}이/가 잠든 뒤에 {짝}이/가 원서 봉투를 꺼내 왔다. 궁금하기는 한데 알고 나면 더 속상할 것 같다.',
    far: '“그때 우리가 다르게 했으면 붙었을지 궁금하지 않아?” {아이}이/가 잠든 뒤에 {짝}한테서 전화가 왔다. 원서 봉투는 내가 갖고 있다. 궁금하기는 한데 알고 나면 더 속상할 것 같다.',
    why: {
      missed: '{때} 원서 마지막 날, 마감 시간을 넘겨서 못 냈다.',
      swap: '{때} 마감 날 이걸 빼고 {새곳}을/를 냈다.',
      wish: '{때}에 {아이}이/가 쓰고 싶다고 했다. 안 냈다.',
      forgone: '11월에 시험이 겹쳐서 보러 가지 않았다.',
      free: '{때}에 대학 목록에서 보고 그냥 지나쳤다.',
      late: '{때}에 대학 목록을 끝까지 안 봐서 있는 줄도 몰랐다.',
      taken: '12월에 수시에 붙어서 1월에 못 냈다.',
    },
    // 치킨을 먹다가 여섯 시를 넘긴 한 장
    missed: {
      win: '“냈으면 붙었네.” 그날 다 낸 줄 알고 치킨을 시켜 먹다가 마감을 놓친 곳이다. 원서 한 장 내는 데 몇 분이면 되는데, 두고두고 생각날 것 같다.',
      call: '“냈으면 예비 {번}번이고, 전화도 왔겠다.” {짝}이/가 말했다. 그날 마감만 안 놓쳤어도 됐을 텐데 자꾸 생각이 난다.',
      wait: '“냈으면 예비 {번}번이래.” 합격 전화는 그 앞 번호까지만 갔다. {짝}이/가 그럼 어차피 안 되는 거였다며 봉투를 접었다.',
      fail: '“냈어도 안 됐네.” 다섯 달 동안 그날 치킨 먹은 걸 후회했는데 어차피 안 되는 거였다. 차라리 마음이 편하다.',
    },
    swap: {
      win: '“안 바꿨으면 붙었잖아!” {짝}이/가 말했다. 그날 자기도 빨리 바꾸라고 했으면서. 둘 다 며칠은 속이 쓰릴 것 같다.',
      call: '“안 바꿨으면 예비 {번}번. 전화 왔겠네.” {짝}이/가 말했다. 그냥 둘걸 그랬다. 며칠은 자다가도 생각날 것 같다.',
      wait: '“안 바꿨어도 예비 {번}번이었대.” 바꾸나 안 바꾸나 마찬가지였다. 그날 그렇게 마음 졸인 게 허무하다.',
      fail: '“안 바꿨으면 떨어졌네. 거봐, 바꾸길 잘했지.” {짝}이/가 말했다. 그날 많이 망설였는데 바꾸길 정말 잘했다.',
    },
    wish: {
      win: '“냈으면 붙었네.” 그렇게 쓰고 싶다고 했는데 우리 둘 다 안 들어 줬다. {아이} 볼 면목이 없다.',
      call: '“냈으면 예비 {번}번이고, 전화도 왔겠다.” {아이}이/가 여기 가고 싶다고 몇 번이나 말했는데 그때마다 나중에 보자고만 했다. 그게 제일 후회된다.',
      wait: '“냈으면 예비 {번}번이래.” 합격 전화가 거기까지는 안 갔다지만, 그래도 한 장은 써 줄걸 그랬다.',
      fail: '“냈어도 안 됐네.” 어차피 떨어질 거였다. 그래도 {아이}이/가 아직 서운해하는 걸 보면 원서값 {값}만 원 그냥 낼걸 그랬다.',
    },
    forgone: {
      win: '“갔으면 붙었네.” 택시를 타면 5분이 남는다고 했을 때 그냥 태워 볼걸 그랬다. 둘 다 속이 쓰렸다.',
      call: '“갔으면 예비 {번}번. 전화도 왔겠네.” {짝}이/가 말했다. 그날 택시를 탔으면 5분은 남았다. 내가 말리지 말걸 그랬다.',
      wait: '“갔으면 예비 {번}번이래.” 그날 {아이}은/는 한 군데만 보고 와서 짜장면을 먹었다. 며칠씩 전화를 기다리느니 그게 나았다.',
      fail: '“갔어도 안 됐네.” 그날 {아이}은/는 한 군데만 보고 와서 짜장면 곱빼기를 먹었다. 무리해서 안 가길 잘했다.',
    },
    free: {
      win: '“여기는 왜 안 냈지?” {짝}이/가 물었다. 대학 목록에 있었는데 내가 그냥 넘겨 버렸다. 한 번만 더 볼걸 그랬다.',
    },
    // 정시까지 다 떨어진 집의 두 번째 봉투
    late: {
      win: '“여기도 있었네.” {짝}이/가 목록을 폈다. 1월에는 대학 이름만 봐도 속이 쓰려서 끝까지 안 봤는데, 하필 거의 맨 끝에 있었다.',
    },
    taken: {
      win: '“정시로 냈으면 여기도 됐네.” 수시에 먼저 붙는 바람에 정시는 쓰지도 못했다. {아이}한테는 둘 다 말하지 않기로 했다.',
    },
  }
  return { before, win, wait, fail, cause, mate, idle, waiting, phone, said, paper, term, mock, roads }
})()
// ── 발표에 적는 합격선 ──
// 작년 합격선(last), 올해 합격선(now), 우리(ours)를 화면에 적히는 글 그대로 돌려주고, 그 글에 찍힌 숫자로만 견준다.
// 숫자만 보면 반대로 보이는 결과에는 까닭 한마디(why)를 붙인다. 넘었거나 같아 보이는데 떨어진 곳, 모자라 보이는데 붙은 곳이다.
// 작년 합격선만 알고 낸 집이 고개를 갸웃할 결과에는 올해 합격선이 어떻게 움직였는지(shift)를 붙인다.
const numberIn = (words) => +words.match(/[\d.]+/)[0]
function lineCard(s, r, regular) {
  const c = colleges[r.id],
    hands = !regular && handsOn(c),
    win = r.win || r.state === 'win',
    // 영재학교 성적표에는 등급이 없다.
    blank = !regular && !hands && s.school === highNames.gift,
    last = lineWords(c, regular),
    now = lineWords(c, regular, r.cut),
    ours = ourWords(s, c, regular, regular ? r.score : null),
    // 앞의 것이 더 좋으면 1, 같으면 0, 모자라면 -1. 등급은 작을수록, 백분위는 클수록 좋다.
    over = (a, b) => Math.sign(numberIn(a) - numberIn(b)) * (regular ? 1 : -1),
    ahead = over(ours, now),
    before = over(ours, last),
    slipped = !win && r.slip > 0,
    essay = c.kind === '논술',
    // 종합에서 등급만큼의 자리보다 활동 기록이 얼마나 더 쳐졌나. 원서를 쓸 때 본 말(besideGrade)과 어긋나지 않게 까닭을 고른다.
    file = c.kind === '종합' ? r.score + (r.slip || 0) - placed(recordOf(gradeSent(s)), 74.7) : 0
  let why = ''
  if (hands)
    why = win
      ? (essay ? '논술 시험을' : '실기를') + ' 잘 봐서 붙었어요'
      : r.rush > 0 && r.score >= r.cut - r.rush
        ? '올해 지원자가 몰려서 ' + (essay ? '논술 시험을' : '실기를') + ' 더 잘 봐야 붙었어요'
        : (essay ? '논술 시험' : '실기') + ' 점수가 ' + (r.wait || r.state === 'wait' ? '조금 ' : '') + '모자랐어요'
  else if (slipped && r.score + r.slip >= r.cut) why = '면접에서 말이 막혀서 순위가 밀렸어요'
  else if (blank) why = '등급이 없어서 활동 기록으로 견줬는데 거기서 ' + (win ? '앞섰어요' : '밀렸어요')
  else if (win && ahead < 0)
    why =
      c.kind === '교과' ? '평균 등급은 조금 모자랐는데 과목별로 따져 보니 앞서서 붙었어요' : '등급은 모자랐는데 ' + (file > 0 ? '활동 기록에서 앞서서' : '올해는 지원자가 줄어서') + ' 붙었어요'
  else if (!win && ahead >= 0)
    why = regular
      ? '백분위는 같아 보여도 소수점 아래에서 밀렸어요'
      : (c.kind === '교과' ? '평균 등급은 ' : '등급은 ') +
        (ahead ? '넘었는데 ' : '같았는데 ') +
        (c.kind === '교과'
          ? '과목별로 따져 보니 조금 밀렸어요'
          : slipped
            ? '활동 기록에서 밀렸고, 면접에서도 말이 막혔어요'
            : file > 0
              ? '올해는 활동 기록이 좋은 아이들이 많이 몰려서 밀렸어요'
              : '활동 기록에서 밀렸어요')
  const to = now.replace('백분위 ', ''),
    moved = hands || blank || last === now || (win ? before >= 0 : before < 0) ? 0 : over(now, last),
    shift = moved
      ? '올해는 ' +
        (r.rush * moved > 0 ? (moved > 0 ? '지원자가 몰려서 ' : '지원자가 줄어서 ') : '') +
        '합격선이 ' +
        last +
        '에서 ' +
        to +
        particle(to, '으로/로') +
        (moved > 0 ? ' 올랐어요' : ' 내려갔어요')
      : ''
  return { c, hands, last, now, to, ours: blank ? '등급 없음' : ours, ahead, before, why, shift }
}
// 정시에서 대학이 보는 백분위는 성적표의 평균과 조금 다르다. 왜 다른지 한 줄로 알려 준다.
function mixNote(s, { c, ours }) {
  const plain = pctText(pctNow(s.sat))
  if (c.regular !== '수능')
    return (
      '우리 백분위는 ' +
      (c.regular === '실기' ? '실기 점수까지' : c.regular === '단계형' ? '학교생활 기록과 면접까지' : '학교생활 기록까지') +
      ' 더해서 셈했어요. 수능만 보면 ' +
      plain +
      particle(plain, '이에요/예요') +
      '.'
    )
  return plain === ours ? '' : '대학마다 중요하게 보는 과목이 다르고 영어 등급도 들어가서, 성적표 평균(' + plain + ')과는 숫자가 달라요.'
}
// 12월과 2월의 발표. 성적표를 뒤집고, 최저를 더해 보고, 한 곳씩 조회한다.
function decisionsView(item) {
  const K = admitKit,
    L = admitLines,
    T = K.T,
    regular = !!item.regular,
    d = datesFor(s),
    again = year(s) >= 10
  const talk = currentApplicationTalk(s, regular),
    // 9월에 따로 낸 전문대 봉투는 여섯 장을 다 본 다음에 연다.
    bid = regular ? null : juniorBid(s)
  const hours = ['오전 10시', '오후 2시', '오후 4시', '오후 5시'],
    pool = L.before[regular ? (again ? 'regularAgain' : 'regular') : again ? 'again' : 'early']
  const scene = (n) => pool[(n + Math.floor(roll(s, '발표 자리') * pool.length)) % pool.length]
  const lineOf = (r) => lineCard(s, r, regular)
  // 원서를 쓸 때 ‘안정’이라고 적혀 있던 곳인가. 그 뒤에 면접과 글 연습으로 더한 몫은 뺀다.
  const trusted = (r) => {
    const c = colleges[r.id],
      gap = regular ? r.score - c.cut : (s.scoreFreeze?.[r.id] ?? r.score) - c.bar
    return Math.min(fitLevel(c, gap, regular), regular ? 3 : floorCap(floorRoom(c, K.lastMock()))) === 3
  }
  const closed = (r) => {
    const c = colleges[r.id]
    if (eligibility(s, c)) return '우리 집은 원서를 낼 수 없는 곳이었어요'
    if (s.credits < 160) return '졸업에 필요한 학점이 모자랐어요'
    if (regular) {
      const first = s.winterFreeze?.[r.id]
      return first?.type === '단계형' && !first.invited ? '1월에 면접 명단에 없었어요' : ''
    }
    if (hasInterview(c) && s.flags.finalists && !s.flags.finalists.includes(r.id)) {
      const { before } = lineOf(r)
      // 내신만 보면 붙을 것 같던 곳이면 무엇에서 밀렸는지까지 적는다.
      return '10월에 서류에서 떨어졌어요' + (before < 0 || s.school === highNames.gift ? '' : '. 등급은 ' + (before ? '넘었는데' : '같았는데') + ' 활동 기록에서 밀렸어요')
    }
    if (s.flags.forgone === r.id) return '시험이 겹쳐 가지 않았어요'
    return gate(c, s.sat) ? '' : '수능 최저를 못 맞췄어요'
  }
  const find = (id) => s.outcomes.find((r) => r.id === id)
  // 작년 합격선만 봐서는 모르는 까닭. 면접에서 막혔거나, 갑자기 몰려서 합격선이 많이 올랐거나, 반대로 비었거나.
  const causeOf = (r) =>
    r.win
      ? // 작년 합격선 그대로였으면 떨어졌을 곳
        r.rush < 0 && r.score < (regular ? colleges[r.id].cut : colleges[r.id].bar) && (lineOf(r).hands || lineOf(r).before < 0)
        ? 'empty'
        : ''
      : closed(r)
        ? ''
        : r.slip > 0
          ? 'slip'
          : r.rush > 0 && r.score >= r.cut - r.rush && r.cut - (regular ? colleges[r.id].cut : colleges[r.id].bar) >= 4
            ? 'rush'
            : ''
  const causeSay = {
    slip: '면접에서 말이 막혔어요',
    rush: '올해 지원자가 갑자기 몰렸어요',
    empty: '올해 지원자가 줄어서 합격선이 내려갔어요',
  }
  const stateOf = (id) => {
    const r = find(id)
    return r.win ? 'win' : closed(r) ? 'out' : r.wait ? 'wait' : 'fail'
  }
  if (!item.calculated) {
    captureOffers(s, regular)
    if (!regular) openJunior(s)
    item.calculated = true
    // 등록 첫날 바로 앞부터 거꾸로 평일만 센다. 하루에 한 곳씩, 아이가 고른 곳은 맨 뒤에 둔다.
    const [month, first] = (regular ? d.register : d.early).split('~')[0].split('.').map(Number),
      days = []
    for (let n = first - 1; days.length < (regular ? 4 : 7); n--) {
      const at = new Date(d.year - (regular ? 0 : 1), month - 1, n).getDay()
      if (at % 6) days.push([n, '일월화수목금토'[at]])
    }
    const live = s.outcomes.filter((r) => !closed(r)),
      // 맨 나중에 볼 곳. 이야기해서 정한 곳이 먼저고, 없으면 고1 때 적어 붙인 대학, 그다음은 가장 높은 데다.
      wish =
        live.find((r) => r.id === talk?.id) ||
        live.find((r) => r.id === s.goal?.id) ||
        live.find((r) => colleges[r.id].school === colleges[s.goal?.id]?.school) ||
        [...live].sort((a, b) => levelOf(colleges[b.id]) - levelOf(colleges[a.id]))[0],
      free = days.slice(wish ? 1 : 0).sort((a, b) => roll(s, '발표일' + a[0]) - roll(s, '발표일' + b[0]))
    item.order = live
      .map((r) => {
        const [day, name] = r === wish ? days[0] : free.pop()
        return { id: r.id, day, name }
      })
      .sort((a, b) => a.day - b.day)
    item.order.forEach((v, i) => {
      // 마지막 한 장은 세 식구가 모여서 본다. 회사에 간 사람이 돌아올 시각이어야 한다.
      const fit = i && i === live.length - 1 ? [2, 3] : scene(i).when || [0, 1, 2, 3]
      v.time = hours[fit[Math.floor(roll(s, '발표시' + v.id) * fit.length)]]
    })
    item.at = 0
    item.step = !regular && s.sat ? 'paper' : item.order.length ? 'look' : bid ? 'near' : 'sum'
    if (item.step === 'near') item.near = true
    save()
  }
  const toLook = () =>
    item.order.length ? K.go(item, 'look', { at: 0, phase: 'before', now: null }) : toSum()
  function toSum() {
    K.go(item, bid && !item.near ? 'near' : 'sum', { now: null, near: !!bid })
  }
  const steps = { paper, floor, look, rest, near, sum: total }
  return steps[item.step]()

  function paper() {
    const open = (item.open ??= []),
      last = K.lastMock(),
      all = open.length === 6
    const lineFor = (k) => {
      const v = s.sat.scores[k],
        gap = last ? last.scores[k].grade - v.grade : 0
      if (k === 2 && v.raw < 90 && v.raw % 10 === 9)
        return T(L.paper.edge, { 점: v.raw, 선: v.raw + 1, 급: v.grade - 1 })
      if (k === 5) return T(L.paper.history, { 급: v.grade })
      if (v.grade === 1 && gap >= 0 && !item.first) {
        item.first = true
        return T(L.paper.one)
      }
      const key = gap >= 2 ? 'up2' : gap === 1 ? 'up' : gap === 0 ? 'same' : gap === -1 ? 'down' : 'down2'
      return T(K.fresh(item, 'paper' + k, 'paper.' + key, L.paper[key]))
    }
    // 9등급부터 내려오다가 받은 등급에서 멈춘다. 멈춘 다음에야 아이가 한마디 한다.
    const flip = (k) => {
      const tile = document.querySelectorAll('.ad-tile')[k]
      if (open.includes(k) || document.querySelector('.ad-tile.roll')) return
      const grade = s.sat.scores[k].grade,
        gap = last ? last.scores[k].grade - grade : 0,
        steps = K.still() || !tile ? 0 : 9 - grade
      const stop = () => {
        if (open.includes(k)) return
        open.push(k)
        item.line = lineFor(k)
        item.still = true
        K.hear(gap < 0 ? 'down' : gap > 0 || grade === 1 ? 'up' : 'page')
        if (gap >= 0) K.thump(grade === 1 || gap > 1 ? 'heavy' : 'light')
        render()
      }
      if (!steps) return stop()
      tile.classList.add('roll')
      const face = tile.querySelector('b')
      face.className = ''
      let n = 0
      const tick = () => {
        if (!face.isConnected || s.queue[0] !== item) return
        face.textContent = 9 - n
        if (n === steps) return void setTimeout(() => face.isConnected && s.queue[0] === item && stop(), 180)
        n++
        K.hear('tick')
        // 멈출 데가 가까울수록 느려진다.
        setTimeout(tick, 60 + 190 * (n / steps) ** 3)
      }
      tick()
    }
    // 지난번보다 잘 봤는지는 아래에 적히는 평균 백분위로 말한다.
    const pct = pctNow(s.sat),
      change = last ? pct - pctNow(last) : 0
    const mood = change >= 3 ? 'Up' : change <= -3 ? 'Down' : 'Same'
    const ending = {
      Up: '다 뒤집었다. 지난 모의고사보다 잘 봤다. {아이}이/가 처음으로 활짝 웃었다. 그 얼굴을 보니 나도 눈물이 났다.',
      Same: '다 뒤집었다. 지난 모의고사와 비슷하다. 잘한 건지 못한 건지 셋이 서로 눈치만 봤다.',
      Down: '다 뒤집었다. 지난 모의고사보다 못 봤다. {아이}이/가 종이를 도로 엎어 놓았다.',
    }[mood]
    show(
      K.mood(item, {
        place: all ? 'desk' : 'paper',
        who: 'family',
        face: !all ? 'uneasy' : { Up: 'proud', Same: 'home', Down: 'quiet' }[mood],
        tone: all && mood === 'Up' ? 'tears' : 'listen',
      }),
      T('{이름}'),
      !open.length
        ? T('“잠깐, 내가 뒤집을게. 어느 과목부터 볼까?” {아이}이/가 성적표를 엎어 놓고 손을 얹었다. ') +
            L.paper.weather[s.sat.type]
        : all
          ? (item.line ? item.line + '<br>' : '') +
            T(ending) +
            (s.sat.fortuity ? ' 종 치기 직전에 고친 답 하나가 맞았다고 한다.' : '')
          : item.line,
      '',
      K.stay(item),
    )
    K.music('wait')
    const tiles = s.sat.scores
      .map((v, k) => {
        const up = open.includes(k),
          before = last?.scores[k].grade
        const face = up
          ? '<b>' + v.grade + '</b><i>등급</i>' + (K.phone() ? '' : '<small>' + pctCell(s.sat, k) + '</small>')
          : '<b class="hid">?</b>'
        const move =
          up && before && before !== v.grade
            ? '<em class="' +
              (v.grade < before ? 'up' : 'down') +
              '">' +
              (v.grade < before ? '▲' : '▼') +
              '</em>'
            : ''
        return btn(
          '<span>' + v.name + '</span>' + face + move,
          () => flip(k),
          'ad-tile' + (up ? ' open g' + Math.min(v.grade, 5) : '') + (open.at(-1) === k ? ' fresh' : ''),
          up,
        )
      })
      .join('')
    // 10월 서류와 11월 시험에서 끝난 봉투는 세지 않는다.
    const alive = s.picks.filter(living).length,
      gone = s.picks.length - alive
    const picks = alive
      ? '수시 원서 ' +
        K.count[alive] +
        ' 장이 아직 발표를 기다려요.' +
        (gone ? ' 나머지 ' + K.count[gone] + ' 장은 이제 붙을 수 없어요.' : '')
      : (gone ? '수시로 붙을 수 있는 곳은 이제 없어요. ' : '') + '이 성적으로 1월에 정시 원서를 써요.'
    const words = () =>
      K.words(item, 'paper', L.said['paper' + mood], () =>
        btn(
          floorList().length
            ? '등급을 더해서 수능 최저를 맞췄는지 본다'
            : item.order.length
              ? '발표 날을 기다린다'
              : '다음',
          () => (floorList().length ? K.go(item, 'floor', { checked: 0 }) : toLook()),
          'gold primary wide',
        ),
      )
    // 휴대폰에서는 다 뒤집고 나면 평균 백분위 하나를 크게 본다.
    if (K.phone() && all)
      return write(
        K.head(K.day(d.score), '수능 성적표') +
          gradeRow(s.sat, last) +
          averageMark(s, pct, last, last && ((last.turn + 2) % 12) + 1 + '월', () =>
            modal('수능 성적표', '<div class="ad-means">' + pctTable(s.sat, last) + '<h3>무슨 뜻이에요?</h3>' + pctHelp(pct) + '</div>'),
          ) +
          '<p class="ad-small">' +
          picks +
          '</p>' +
          K.gist('평균 <b>' + tight(pctText(pct)) + '</b><em>' + tierWords(s, pct, true) + '</em>') +
          words(),
      )
    write(
      K.head(K.day(d.score), '수능 성적표', all ? '' : 'solo') +
        K.visit() +
        '<div class="ad-tiles">' +
        tiles +
        '</div>' +
        (all
          ? K.small(
              averageLine(s, pct) +
                (last ? ' 화살표는 ' + (((last.turn + 2) % 12) + 1) + '월 모의고사와 비교한 거예요. ' + thenLine(last, pct) : '') +
                ' ' +
                picks,
            ) +
            K.small(pctMeaning(pct) + ' 영어와 한국사는 절대평가라서 등급만 나와요.') +
            words()
          : (K.phone() && open.length ? '' : K.small('한 칸씩 눌러서 뒤집어요. 등급은 1이 가장 좋고 9까지 있어요.')) +
            (open.length
              ? K.foot(
                  btn(
                    '남은 것도 한꺼번에 뒤집는다',
                    () => {
                      for (let k = 0; k < 6; k++) if (!open.includes(k)) open.push(k)
                      item.line = ''
                      item.still = true
                      K.hear('page')
                      render()
                    },
                    'text wide',
                  ),
                )
              : '')),
    )
  }

  // 서류에서 떨어지거나 시험을 포기한 곳을 뺀, 아직 살아 있는 봉투
  function living(id) {
    const c = colleges[id]
    return (
      s.flags.forgone !== id &&
      !eligibility(s, c) &&
      !(hasInterview(c) && s.flags.finalists && !s.flags.finalists.includes(id))
    )
  }
  function floorList() {
    return s.picks.filter((id) => colleges[id].min !== '없음' && living(id))
  }
  // 조건이 같은 곳은 한 번만 더한다. 같은 덧셈을 세 번 시키면 아무도 안 본다.
  function floor() {
    const list = floorList(),
      groups = [...new Set(list.map((id) => colleges[id].min))].map((min) =>
        list.filter((id) => colleges[id].min === min),
      )
    const n = item.checked || 0,
      done = n >= groups.length
    const results = groups.map(([id]) => K.floorOf(colleges[id], s.sat))
    const lost = sum(groups.map((g, i) => (results[i].ok ? 0 : g.length))),
      alive = list.length - lost,
      // 최저가 없는 봉투는 수능과 상관없이 그대로 있다.
      rest = s.picks.filter(living).length - list.length
    const now = n ? results[n - 1] : null
    const line = done
      ? !lost
        ? '“됐다. 다 됐어.” {아이}이/가 못 믿겠는지 계산기를 다시 두드려 봤다. 몇 번을 해도 됐다.'
        : alive
          ? '원서 {장} 장은 수능 최저를 못 맞춰서 떨어졌다. {아이}은/는 아직 남은 데가 있다고 했지만 목소리에 힘이 없었다.'
          : list.length === 1
            ? '“최저 못 맞췄어.” {아이}이/가 계산기를 껐다. 1년을 준비한 게 이렇게 끝나니 허무했다.' +
              (rest ? ' 최저가 없는 {남} 장은 그대로 있었다.' : '')
            : rest
              ? '“최저 있는 데는 하나쯤 될 줄 알았는데.” {아이}이/가 접수증 {장} 장을 뒤집었다. 최저가 없는 {남} 장은 그대로 있었다.'
              : '“다 안 되네.” {아이}이/가 계산기를 껐다. 이 정도일 줄은 몰라서 나도 할 말이 없었다.'
      : !n
        ? '“이거부터 해야 돼.” {아이}이/가 계산기를 가져왔다. 한 자리 숫자 덧셈인데도 혹시 틀릴까 봐 겁이 난다.'
        : now.ok
          ? K.fresh(item, 'floor' + n, 'floor.ok', [
              '“됐다.” {아이}이/가 다음 접수증을 집었다. 목소리가 한결 밝아졌다.',
              '“여기도 맞췄어.” {아이}이/가 접수증에 동그라미를 크게 그렸다.',
              '“여기도 돼.” {아이}이/가 계산기를 나한테 넘겼다. 혹시나 해서 나도 한 번 두드려 봤다.',
              '“여기도 됐네.” 옆에서 보던 {짝}이/가 먼저 좋아했다. {아이}이/가 다시 더해 봐도 맞았다.',
            ])
          : K.fresh(item, 'floor' + n, 'floor.no', [
              '{아이}이/가 몇 번을 다시 더해 봤다. {짝}이/가 “한 번만 더 해 보자” 했지만 그대로였다.',
              '“안 되네.” {아이}이/가 계산기를 내려놓았다. 한 과목만 조금 더 잘 봤으면 싶어서 아까웠다.',
              '{짝}이/가 다시 더해 봐도 마찬가지였다. {아이}이/가 그만하자고 했다.',
              '“여기는 떨어진 거네.” {아이}이/가 접수증을 뒤집어 놓고 다음 것을 집었다.',
            ])
    show(
      {
        place: 'desk',
        who: 'family',
        face: !n ? 'focus' : done ? (alive ? 'home' : 'quiet') : now.ok ? 'cheer' : 'quiet',
        tone: 'listen',
      },
      T('{이름}'),
      T(line, { 장: K.count[lost], 남: K.count[rest] }),
      '',
      K.stay(item),
    )
    const blamed = []
    const rows = groups
      .map((ids, i) => {
        const r = results[i],
          open = i < n,
          here = i === n
        const near = open && !r.ok ? K.nearMiss(colleges[ids[0]], s.sat) : null,
          same = near && blamed.includes(near.name)
        if (near) blamed.push(near.name)
        // 휴대폰에서는 방금 더한 곳과 지금 더할 곳만 펴 두고, 지난 것은 한 줄로 접는다.
        if (K.phone() && (i < n - 1 || i > n || (done && groups.length > 2)))
          return (
            '<div class="ad-row ' +
            (open ? (r.ok ? 'win' : 'out') : 'shut') +
            '"><b>' +
            colleges[ids[0]].title +
            (ids.length > 1 ? ' 외 ' + (ids.length - 1) + '곳' : '') +
            '</b><em>' +
            (open ? (r.ok ? '맞췄어요' : '못 맞췄어요') : '아직') +
            '</em></div>'
          )
        return (
          '<div class="ad-floor ' +
          (!open ? (here ? 'now' : '') : r.ok ? 'ok' : 'no') +
          (i === n - 1 ? ' fresh' : '') +
          '"><div class="ad-top"><b>' +
          ids.map((id) => colleges[id].title).join('<br>') +
          '</b>' +
          (open ? '<em>' + (r.ok ? '됐다' : '못 맞췄다') + '</em>' : '') +
          '</div>' +
          (open || here ? '<small>' + r.rule + '</small>' : '') +
          (open || here
            ? '<p class="ad-sum">' +
              r.parts
                .map(
                  ([k, g]) =>
                    '<span>' + k + ' <b' + (here ? ' data-grade="' + g + '">?' : '>' + g) + '</b></span>',
                )
                .join(' + ') +
              ' = <b class="big"' +
              (here ? ' data-grade="' + r.total + '">?' : '>' + r.total) +
              '</b></p>'
            : '') +
          (open && r.total <= r.max && r.side ? '<small>' + r.side + '</small>' : '') +
          (near
            ? '<small>' +
              T(same ? '여기도 {과목} 한 등급이 모자랐다.' : '{과목}만 한 등급 높았으면 됐다.', {
                과목: near.name,
              }) +
              (!same && near.name === '영어' && near.raw % 10 === 9
                ? ' 영어는 ' + near.raw + '점, 한 문제 차이였다.'
                : '') +
              '</small>'
            : '') +
          '</div>'
        )
      })
      .join('')
    write(
      K.head('수시에 붙으려면', K.phone() ? '수능 최저를 맞췄을까' : '수능에서 이만큼은 받아야 해요') +
        (K.phone() && n ? '' : K.small((K.phone() ? '수시 원서 가운데는 수능에서 정해진 등급 안에 들어야 붙는 곳이 있어요. ' : '') + '이걸 수능 최저라고 해요. 못 맞추면 학교 성적이 아무리 좋아도 떨어져요.')) +
        rows +
        K.foot(
          done
            ? btn(
                item.order.length ? '이제 발표를 기다린다' : '결과를 한데 모아 본다',
                toLook,
                'gold primary wide',
              )
            : btn(n ? '다음 것도 더해 본다' : '하나씩 더해 본다', add, 'gold primary wide'),
        ),
    )
    // 과목이 하나씩 채워지고, 합이 나온 다음에야 됐는지 안 됐는지 말한다.
    function add() {
      const blanks = [...document.querySelectorAll('.ad-floor [data-grade]')]
      $('ad-foot').innerHTML = '<p class="ad-hold">…</p>'
      const step = () => {
        const b = blanks.shift()
        if (s.queue[0] !== item || (b && !b.isConnected)) return
        if ($('pop').open) return void setTimeout(step, 400)
        if (!b) {
          item.checked = n + 1
          item.still = true
          K.hear(results[n].ok ? 'good' : 'bad')
          return render()
        }
        b.textContent = b.dataset.grade
        b.className += ' got'
        K.hear(blanks.length ? 'tick' : 'stamp')
        setTimeout(step, K.still() ? 60 : blanks.length ? 480 : 800)
      }
      step()
    }
  }

  // 누르기 전 장면은 이미 본 결과만 가지고 고른다. 이번 결과를 알고 쓰면 단서가 된다.
  function opening() {
    const n = item.at,
      list = item.order,
      seen = list.slice(0, n).map((v) => stateOf(v.id))
    const one = (key) => K.fresh(item, 'before' + n, 'before.' + key, L.before[key])
    if (s.신뢰 < 38 || item.kept?.['shut' + n]) {
      // 문 앞에서 기다리기 시작했으면 결과를 보고 사이가 풀려도 그 자리가 안 바뀐다.
      ;(item.kept ??= {})['shut' + n] = 1
      return one('cold')
    }
    if (list.length === 1) return one('only')
    if (n === list.length - 1)
      return one(regular ? 'lastRegular' : seen.includes('win') ? 'lastGood' : 'lastBad')
    return scene(n)
  }
  // 낮에 뜬 발표는 낮 그림에서 본다. 결과를 본 뒤에는 세 사람 얼굴이 서는 자리로 옮긴다.
  function placeOf(open, dusk, state) {
    if (open.place === 'screen')
      return dusk ? (state ? 'living' : 'screen') : open.who === 'family' ? 'living' : 'roomDay'
    if (open.place === 'dinner') return state ? 'kitchenNight' : 'dinner'
    if (open.place === 'kitchenNight') return dusk ? 'kitchenNight' : 'kitchen'
    if (open.place !== 'shutDoor' || !state) return open.place
    // 사이가 멀면 붙었을 때만 문이 열린다.
    if (s.신뢰 < 38) return state === 'win' ? 'living' : 'shutDoor'
    return dusk ? 'room' : 'roomDay'
  }
  function compose() {
    const { id } = item.order[item.at],
      r = find(id),
      state = stateOf(id),
      c = colleges[id]
    const seen = item.order.slice(0, item.at).map((v) => stateOf(v.id)),
      n = seen.filter((v) => v === state).length,
      last = item.at === item.order.length - 1
    const cold = s.신뢰 < 38,
      wish = talk?.id === id
    const number = Math.max(1, Math.ceil((r.cut - r.score) * 5))
    // 두 번째로 겪는 결과부터는 앞에서 안 한 말을 한다. 수시, 정시, 재수를 지나도 같은 말이 다시 안 나온다.
    const line = (key, list) => K.fresh(item, 'child' + item.at, key, list)
    const back = !n && !wish && seen.filter((v) => v === 'fail').length > 1
    const child = {
      win: () =>
        cold
          ? line('win.cold', L.win.cold)
          : wish
            ? line('win.wish', L.win.wish)
            : n
              ? line('win.more', L.win.more)
              : back
                ? line('win.back', L.win.back)
                : again
                  ? L.win.again
                  : opening().place === 'wayHome'
                    ? L.win.car
                    : s.temper.social
                      ? L.win.loud
                      : L.win.shy,
      wait: () =>
        cold
          ? line('wait.cold', L.wait.cold)
          : n
            ? line('wait.more', L.wait.more)
            : number === 1
              ? line('wait.next', L.wait.next)
              : line('wait.first', L.wait.first),
      fail: () =>
        cold
          ? line('fail.cold', L.fail.cold)
          : last && !seen.includes('win') && !seen.includes('wait')
            ? seen.length
              ? regular
                ? line('fail.allRegular', L.fail.allRegular)
                : line('fail.all', L.fail.all)
              : line('fail.one', L.fail.one)
            : (trusted(r) && K.fresh(item, 'safe' + item.at, 'fail.safe', L.fail.safe, false)) ||
              (wish
                ? line('fail.wish', L.fail.wish)
                : again
                  ? line('fail.again', L.fail.again)
                  : line('fail.list', L.fail.list)),
    }[state]()
    const here = ['family', 'partner'].includes(opening().who) ? 'Here' : 'Away'
    // 까닭이 있는 결과면 {짝}이 거드는 말보다 그 얘기가 먼저다.
    const card = lineOf(r),
      why = causeOf(r),
      // 논술과 실기, 벌써 맨 위인 곳은 작년과 올해 합격선이 같은 숫자로 나와서 숫자 없이 말한다.
      // 숫자로는 올해 합격선도 넘은 것처럼 보이는 곳도 그렇다. 그런 곳의 까닭은 ‘합격선 보기’에 적힌다.
      cause = why === 'rush' && (card.last === card.now || card.ahead >= 0) ? 'rushed' : why
    const mate =
      (cause && K.fresh(item, 'mate' + item.at, 'cause.' + cause, L.cause[cause], false)) ||
      K.fresh(item, 'mate' + item.at, 'mate.' + state + here, L.mate[state + here], false)
    // 한마디 거드는 건 처음 겪는 결과와 꼭 가고 싶던 곳, 마지막 한 장에서만이다. 나머지는 보고 넘어간다.
    const speak = !n || wish || last || back
    // 정시와 재수에는 그때 하는 말이 따로 있다. 전에 물어본 것은 다시 묻지 않는다.
    const sets = [again && state + 'Again', regular && state + 'Regular', state].filter((k) => k && L.said[k]?.[n])
    const once = (key, set) => K.fresh(item, 'set' + key, 'set.' + key, [set], false)
    const words = !speak
      ? null
      : state !== 'win' && cold
        ? K.fresh(item, 'shutSet' + item.at, 'set.shut', L.said.shut, false)
        : state === 'win' && wish && !cold
          ? once('wish', L.said.wish) || once('wishAgain', L.said.wishAgain)
          : state === 'win' && back
            ? once('back', L.said.back) || once('backAgain', L.said.backAgain)
            : sets.reduce((got, k) => got || once(k + n, L.said[k][n]), null)
    const extra = {
      때: regular ? '1월' : '9월',
      번: number,
      앞: K.people(number - 1),
      장: K.count[item.order.length],
      대학: c.school,
      작년선: card.last,
      올해선: card.to,
      떨: K.count[n + 1],
      물음: hasInterview(c)
        ? '면접 때 뭐라고 했는데?'
        : { 논술: '글은 끝까지 썼어?', 실기: '실기 때 실수한 거 있어?' }[c.kind] ||
          '점수 맞춰서 쓴 거 아니었어?',
    }
    return {
      state,
      number,
      tears: state === 'win' && back,
      child: T(child, extra),
      mate: mate ? T(mate, extra) : '',
      words: words?.map((v) => ({ ...v, say: T(v.say, extra), then: T(v.then, extra) })) || null,
      idle: words || mate ? '' : T(K.fresh(item, 'idle' + item.at, 'idle', L.idle)),
    }
  }
  function look() {
    const entry = item.order[item.at],
      c = colleges[entry.id],
      after = item.phase === 'after' && item.now,
      open = opening(),
      dusk = entry.time === hours[3],
      light = dusk ? '' : 'day'
    const code = s.submissions?.flatMap((r) => r.applications).findLast((a) => a.id === c.id)?.code || ''
    const slots = item.order.map((v, i) => [
      v.id,
      i < item.at || (i === item.at && after) ? stateOf(v.id) : i === item.at ? 'now' : '',
    ])
    if (!after)
      show(
        { place: placeOf(open, dusk), light, who: open.who || 'me', face: 'uneasy', tone: 'listen' },
        T(open.by || '{이름}'),
        T(open.line + ' ' + open.text, { 때: entry.time, 끝: again ? '재수' : '고3' }),
        '',
        K.stay(item),
      )
    else {
      const { state } = item.now
      show(
        K.mood(item, {
          place: placeOf(open, dusk, state),
          light,
          who: open.who || 'me',
          face: { win: 'cheer', wait: 'uneasy', fail: 'quiet' }[state],
          // 두 번 넘게 떨어지고 나서 붙은 날만 운다. 나머지는 다 같이 웃는다.
          tone: { win: item.now.tears ? 'tears' : 'smile', wait: 'awkward', fail: 'listen' }[state],
        }),
        T('{이름}'),
        item.now.child,
        '',
        K.stay(item),
      )
    }
    K.music(after ? { win: 'warm', wait: 'wait', fail: 'sad' }[item.now.state] : 'wait')
    write(
      K.head(
        (regular ? '2월 ' : '12월 ') +
          entry.day +
          '일' +
          (entry.name ? '(' + entry.name + ') ' : ' ') +
          entry.time,
        (regular ? '정시' : '수시') + ' 발표 ' + (item.at + 1) + ' / ' + item.order.length,
      ) +
        (regular && !item.at && !after ? K.visit() : '') +
        (item.order.length > 1 ? (K.phone() ? K.strip(slots).replace('<div ', '<div data-on="spare" ') : K.strip(slots)) : '') +
        (after
          ? K.answerWindow(c, item.now.state, item.now.number)
          : K.askWindow(item, c, code || '접수증에 있는 번호', reveal, item.at > 2, dearest())) +
        (after ? tail() : ''),
    )
    // 아이가 고른 곳은 맨 뒤에 있다. 고른 곳이 없으면 마지막 한 장이다. 수능 최저를 못 맞춰 벌써 끝난 곳에서는 뜸 들이지 않는다.
    function dearest() {
      return !s.flags.hushed && item.at === item.order.length - 1 && /합격|예비/.test(find(c.id)?.result)
    }
    function reveal() {
      if (item.phase === 'after') return
      item.now = compose()
      item.phase = 'after'
      item.still = true
      K.hear({ win: 'success', wait: 'pop', fail: 'fail' }[item.now.state])
      if (item.now.state === 'win') K.thump('long')
      render()
      // 작은 휴대폰에서는 다음 버튼이 도장 아래로 밀린다. 도장을 볼 틈을 준 뒤 끌어 올린다.
      const top = scrollY,
        now = item.now
      // 눌러서 넘기는 사람에게는 끌어 올리지 않고 내려가는 단추를 띄운다(words 와 같다).
      setTimeout(() => {
        if (tapOn()) return
        const foot = $('ad-foot')
        if (item.now === now && foot && scrollY === top && innerWidth <= 810 && !$('pop').open)
          if (foot.getBoundingClientRect().bottom > innerHeight) K.lookAt('#ad-foot')
      }, 1900)
    }
    function tail() {
      const r = find(c.id),
        next = item.order[item.at + 1],
        left = item.order.length - item.at - 1
      // 첫 곳과 마지막 곳만 하나씩 떨면서 본다. 같은 차례를 다섯 번 되풀이하면 가운데가 늘어지므로, 가운데는 한 장에서 차례로 연다.
      const bulk = left > 2 ? left - 1 : 0
      const forward = () =>
        bulk
          ? btn(
              '가운데 ' + K.count[bulk] + ' 곳을 이어서 본다',
              () => {
                K.hear('letter')
                K.go(item, 'rest', { at: item.at + 1, upto: item.at + 1 + bulk, now: null, shut: true })
              },
              'gold primary wide',
            )
          : btn(
              next ? '다음 발표를 기다린다' : '결과를 한데 모아 본다',
              () => (next ? K.go(item, 'look', { at: item.at + 1, phase: 'before', now: null }) : toSum()),
              'gold primary wide',
            )
      return (
        (item.now.mate ? '<p class="ad-did">' + item.now.mate + '</p>' : '') +
        (K.phone() ? lineBox(r) : '') +
        (item.now.words
          ? K.words(item, 'look' + item.at, item.now.words, forward)
          : (item.now.mate
              ? ''
              : '<p class="ad-then">' +
                // 예전에 저장한 판에는 몇 번째 줄인지 숫자로 남아 있다.
                (typeof item.now.idle === 'string' ? item.now.idle : T(L.idle[(item.now.idle || 0) % 5])) +
                '</p>') +
            K.foot(forward())) +
        (K.phone() ? '' : lineBox(r)) +
        K.gist(c.title + '<em class="' + { win: 'up', wait: '', fail: 'down' }[item.now.state] + '">' + { win: '합격', wait: '예비 ' + item.now.number + '번', fail: '불합격' }[item.now.state] + '</em>')
      )
    }
  }

  // 접어 둔 ‘합격선 보기’. 수시는 내신 등급, 정시는 백분위로 작년과 올해와 우리를 나란히 놓는다.
  function lineBox(r) {
    const line = lineOf(r),
      mark = regular ? '' : '내신 '
    const inPhone = K.phone()
    const notes = [
      line.hands ? (line.c.kind === '논술' ? '논술은 내신보다 그날 본 시험이 훨씬 크게 들어가요.' : '실기 전형은 내신보다 그날 본 실기가 훨씬 크게 들어가요.') : '',
      line.why || line.shift ? (line.why || line.shift) + '.' : '',
      regular ? mixNote(s, line) : '',
    ].filter(Boolean)
    const body =
      (line.hands
        ? field('작년 합격자 내신', line.last) + field('우리 내신', line.ours)
        : field('작년 합격선', mark + line.last) + field('올해 합격선', mark + line.now) + field('우리', mark + line.ours)) +
      (notes.length ? K.small(notes.join(' ')) : '')
    return inPhone ? K.links([K.meansButton(body, '합격선 보기', line.c.title)]) : '<details class="ad-more"><summary>합격선 보기</summary>' + body + '</details>'
  }

  // 남은 봉투를 한꺼번에 여는 자리. 도장이 하나씩 차례로 찍힌다.
  function rest() {
    const list = item.order.slice(item.at, item.upto),
      final = item.order[item.upto],
      states = list.map((v) => stateOf(v.id)),
      won = states.includes('win'),
      held = states.includes('wait'),
      before = item.order.slice(0, item.at).some((v) => stateOf(v.id) === 'win'),
      sad = !won && !held && !before
    show(
      { place: 'living', who: 'family', face: item.shut ? 'uneasy' : won ? 'cheer' : sad ? 'quiet' : 'home', tone: item.shut || sad ? 'listen' : 'smile' },
      T('{이름}'),
      T(
        item.shut
          ? '발표는 하루에 한 곳씩 났다. {아이}이/가 “이건 내가 먼저 보고 모아서 보여 줄게” 하더니 며칠 뒤에 종이 한 장을 들고 왔다.'
          : (won
              ? before
                ? '“또 있어. 또 붙었어.” {아이}이/가 소파에서 일어났다 앉았다 했다. {짝}은/는 어느 학교 말이냐고 자꾸 되물었다.'
                : '“붙은 데 있어. 여기 봐, 여기.” {아이}이/가 종이에서 한 줄을 손가락으로 짚었다. {짝}이/가 안경을 가지러 뛰어갔다.'
              : held
                ? '“예비가 있네. 이건 기다려 보래.” {아이}이/가 번호를 손등에 적었다. {짝}은/는 앞에 몇 명인지부터 물었다.'
                : before
                  ? '“여기는 다 안 됐어. 그래도 붙은 데 있잖아.” {아이}이/가 종이를 접어서 탁자에 내려놓았다.'
                  : '“다 안 됐어.” {아이}이/가 종이를 뒤집어 놓았다. 셋 다 한참 말이 없었다.') +
              (final ? (final.id === talk?.id ? ' 이제 {아이}이/가 고른 한 곳만 남았다.' : ' 이제 제일 가고 싶은 한 곳만 남았다.') : ''),
      ),
      '',
      K.stay(item),
    )
    K.music(item.shut ? 'wait' : sad ? 'sad' : 'warm')
    write(
      K.head(
        (regular ? '2월 ' : '12월 ') + list[0].day + '일부터 ' + list.at(-1).day + '일까지',
        (regular ? '정시' : '수시') + ' 발표 ' + (item.at + 1) + '~' + item.upto + ' / ' + item.order.length,
        item.shut ? 'solo' : '',
      ) +
        '<div class="ad-all ad-rest">' +
        list
          .map((v, i) => {
            const state = stateOf(v.id),
              r = find(v.id)
            return (
              '<div class="ad-row ' +
              state +
              (item.shut ? ' shut' : '') +
              '" style="--n:' +
              i +
              '"><b>' +
              colleges[v.id].title +
              '</b><em>' +
              (state === 'wait'
                ? '예비 ' + Math.max(1, Math.ceil((r.cut - r.score) * 5)) + '번'
                : K.seal[state]) +
              '</em></div>'
            )
          })
          .join('') +
        '</div>' +
        (item.shut
          ? ''
          : K.foot(
              final
                ? btn(
                    '마지막 한 곳을 기다린다',
                    () => K.go(item, 'look', { at: item.upto, phase: 'before', now: null }),
                    'gold primary wide',
                  )
                : btn('결과를 한데 모아 본다', toSum, 'gold primary wide'),
            )),
    )
    if (!item.shut) return
    const rows = [...document.querySelectorAll('.ad-rest .ad-row')]
    const open = () => {
      if (s.queue[0] !== item || (!rows[0]?.isConnected && rows.length)) return
      const row = rows.shift()
      // 다 열려도 그대로 서 있는다. 아이 말과 결과를 다 읽고 눌러야 넘어간다.
      if (!row) {
        const over = () => {
          item.shut = false
          item.still = true
          render()
        }
        return void $('paper').insertAdjacentHTML('beforeend', K.foot(btn('확인', over, 'gold primary wide')))
      }
      K.hear(row.classList.contains('win') ? 'good' : 'page')
      row.classList.remove('shut')
      setTimeout(open, K.still() ? 80 : 520)
    }
    setTimeout(open, K.still() ? 80 : 800)
  }
  // 따로 낸 노란 봉투. 4년제가 하나도 안 된 집에는 이 한 장이 전부다.
  function near() {
    const v = bid.place,
      won = bid.state === 'win',
      open = item.phase === 'opened',
      alone = !s.offers.length
    show(
      K.mood(item, {
        place: open ? 'living' : 'kitchenNight',
        who: 'family',
        face: !open ? 'uneasy' : won ? 'cheer' : 'quiet',
        tone: open && won ? (alone ? 'tears' : 'smile') : 'listen',
      }),
      T('{이름}'),
      T(
        !open
          ? '“전문대도 오늘 발표야. 이건 {나}이/가 눌러 줘.” {아이}이/가 휴대폰을 내밀고 등을 돌렸다.'
          : won
            ? alone
              ? '“나 붙은 데 있다.” {아이}이/가 작게 말하고, 한 번 더 크게 말했다. {짝}이/가 욕실에서 칫솔을 문 채로 나왔다.'
              : '“여기도 붙었어. 그럼 나 고를 수 있는 거야?” {아이}이/가 종이에 학교 이름을 나란히 적었다.'
            : '“전문대도 안 됐네.” {아이}이/가 휴대폰을 엎었다. 담임 선생님한테서 문자가 먼저 와 있었다. ‘2월에 또 받아요. 같이 봐요.’',
      ),
      '',
      K.stay(item),
    )
    K.music(!open ? 'wait' : won ? 'warm' : 'sad')
    const code = 'J' + d.year + '-' + (1000 + Math.floor(roll(s, '전문대 번호' + v.key) * 9000))
    write(
      K.head('12월, 전문대 수시', '따로 낸 전문대 원서 결과') +
        (open
          ? K.answerWindow(v, won ? 'win' : 'fail')
          : K.askWindow(item, { ...v, id: v.key }, code, () => {
              if (item.phase === 'opened') return
              item.phase = 'opened'
              item.still = true
              K.hear(won ? 'success' : 'fail')
              if (won) K.thump('long')
              render()
            })) +
        (!open
          ? ''
          : won && alone
            ? K.words(item, 'near', L.said.near, () => btn('결과를 한데 모아 본다', toSum, 'gold primary wide'))
            : K.foot(btn('결과를 한데 모아 본다', toSum, 'gold primary wide'))),
    )
  }

  function total() {
    const offers = s.offers.length + (bid?.state === 'win' ? 1 : 0),
      waits = s.outcomes.filter((r) => r.wait).length,
      applied = s.outcomes.length
    // 넉넉하게 넣은 데만 붙고 가고 싶던 데는 떨어진 집. 붙었는데도 마음이 반만 좋다.
    const half =
        !regular &&
        s.offers.length > 0 &&
        // 제가 넣자고 한 데에 붙은 아이는 아쉬워하지 않는다.
        !s.offers.includes(currentApplicationTalk(s, regular)?.id) &&
        s.outcomes.every((r) => !r.win || trusted(r)) &&
        s.outcomes.some((r) => !r.win && !r.wait && colleges[r.id].bar > Math.max(...s.offers.map((id) => colleges[id].bar)) + 4)
    const line = half
      ? K.fresh(item, 'total', 'total.half', [
          '“붙은 건 좋은데.” {아이}이/가 떨어진 학교 이름을 한 번 더 보고 창을 닫았다. 안정으로 넣은 데만 붙었다. 떨어지는 것보다야 훨씬 낫지만 나도 좀 아쉽다.',
          '안정으로 넣은 데가 붙었다. {짝}은/는 할머니한테 전화부터 했고, {아이}은/는 “거기 갈 줄은 몰랐는데” 하면서 학교 홈페이지를 들여다봤다.',
        ])
      : offers
      ? offers > 1
        ? '“그래서 나 이제 대학생이야?” {아이}이/가 물었다. 한 군데만 고르면 된다고 했다. 어제까지 밥도 못 먹던 애가 신이 나서 떠든다.'
        : '“그래서 나 이제 대학생이야?” {아이}이/가 그 말을 몇 번이나 했다. {짝}은/는 벌써 여기저기 전화를 돌리고 있다.'
      : waits
        ? K.fresh(item, 'total', 'total.wait', [
            '할머니한테 예비가 뭔지 설명해 드렸다. 그럼 붙은 거냐고 자꾸 물으셔서 아직 모른다고만 했다.',
            '{짝}이/가 반은 붙은 거나 마찬가지라고 했다. {아이}은/는 대답이 없다. 나도 괜히 기대했다가 실망할까 봐 말을 아꼈다.',
            '또 전화를 기다려야 한다. {아이}이/가 휴대폰 충전기를 식탁으로 옮겨 놓았다.',
          ])
        : !applied
          ? regular
            ? '정시 원서를 한 장도 안 내서 볼 결과가 없다. 홀가분할 줄 알았는데 마음이 허전했다.'
            : '수시 원서를 한 장도 안 내서 볼 결과가 없다. {아이}은/는 벌써 정시로 갈 데를 찾아보고 있었다.'
          : regular
            ? K.fresh(item, 'total', 'total.regular', [
                '“나 오늘은 아무 얘기도 안 할래.” 그러라고 하고 좋아하는 걸로 저녁만 차려 줬다.',
                '“오늘까지만 속상해할래.” 그렇게 말해 주니 고맙기도 하고 더 안쓰럽기도 했다.',
              ])
            : K.fresh(item, 'total', 'total.early', [
                '“정시 있잖아.” {아이}이/가 먼저 말했다. 위로는 내가 해 줘야 하는데 애가 나를 달랜다.',
                '“이제 정시네.” {아이}이/가 달력을 1월로 넘겼다. {아이}보다 내가 더 기운이 빠진 것 같다.',
              ])
    show(
      {
        place: 'kitchenNight',
        who: 'family',
        face: offers ? 'cheer' : waits ? 'uneasy' : 'quiet',
        tone: offers ? 'smile' : 'tired',
      },
      T('{이름}'),
      T(line),
    )
    K.music(offers ? 'warm' : 'winter')
    const whyOf = (r) => {
      const line = lineOf(r),
        // 논술과 실기는 붙고 떨어진 것이 내신과 반대로 보일 때만 적는다.
        odd = !line.hands || (r.win ? line.before < 0 : line.before >= 0)
      return closed(r) || (odd && line.why) || line.shift || causeSay[causeOf(r)]
    }
    const causes = K.phone() ? s.outcomes.map((r) => [colleges[r.id].title, whyOf(r)]).filter(([, why]) => why) : []
    const rows =
      s.outcomes
        .map((r) => {
          const state = stateOf(r.id),
            why = whyOf(r)
          const number = Math.max(1, Math.ceil((r.cut - r.score) * 5))
          return (
            '<div class="ad-row ' +
            state +
            '"><b>' +
            colleges[r.id].title +
            '</b><em>' +
            (state === 'wait' ? '예비 ' + number + '번' : state === 'out' ? '탈락' : K.seal[state]) +
            '</em>' +
            (why && !K.phone() ? '<small>' + why + '</small>' : '') +
            '</div>'
          )
        })
        .join('') +
      (bid
        ? '<div class="ad-row ' +
          (bid.state === 'win' ? 'win' : 'fail') +
          '"><b>' +
          bid.place.title +
          '</b><em>' +
          (bid.state === 'win' ? '합격' : '불합격') +
          '</em><small>따로 낸 전문대 원서</small></div>'
        : '')
    const from = K.span(regular ? d.wait : d.call)
    const tip =
      !s.offers.length && juniorWon(s) && !regular
        ? '전문대도 수시에 붙으면 올해 정시는 쓸 수 없어요. 입학할지는 2월 말 가족회의에서 정해요.'
        : offers
          ? '여러 곳에 붙어도 한 곳만 갈 수 있어요.' +
            (regular
              ? ''
              : ' 수시에 붙으면 정시는 쓸 수 없어요. 더 좋은 곳에 갈 점수가 나와도 그래요. 그래서 사람들은 ‘수시 납치’라고 불러요.')
          : waits
            ? '붙은 사람이 다른 학교로 가면 예비 번호가 줄어요(추가 합격). ' + from + ' 연락이 와요.'
            : regular
              ? ''
              : (applied && tideNews(s) > 0 ? '올해는 지원자가 많아서 합격선이 작년보다 많이 올랐어요. ' : '') +
                '1월에 수능 점수로 내는 원서가 세 장 더 있어요(정시).'
    write(
      K.head(
        regular ? '2월, 정시' : '12월, 수시',
        applied + (bid ? 1 : 0) > 1
          ? '결과를 한데 모았다'
          : applied || bid
            ? '원서는 한 장이었다'
            : '낸 원서가 없다',
      ) +
        '<div class="ad-all">' +
        rows +
        '</div>' +
        (causes.length
          ? K.links([K.meansButton(causes.map(([name, why]) => '<p><b>' + name + '</b><br>' + why + '.</p>').join(''), '왜 이렇게 됐는지 보기', '왜 이렇게 됐을까')])
          : '') +
        (tip ? noteBox(tip, 'tip') : '') +
        K.foot(
          btn(
            s.offers.length
              ? '어디로 갈지 이야기한다'
              : waits
                ? '예비 번호가 줄기를 기다린다'
                : regular
                  ? '2월 달력으로 돌아간다'
                  : '12월 달력으로 돌아간다',
            // 추가 합격 전화는 그 주가 와야 온다. 붙은 곳이 있으면 어디로 갈지부터 정한다.
            () =>
              s.offers.length || !waits
                ? done({ kind: 'wait', regular, step: 'notice' })
                : openLater({ kind: 'wait', regular, step: 'count', week: regular ? 2 : 3 }),
            'gold primary wide',
          ),
        ),
    )
  }
}
// 지금 일을 끝내고, 정한 주가 오면 열릴 일을 그 주 차례에 끼운다.
function openLater(front) {
  const at = s.queue.findIndex((q, i) => i && (q.week ?? 0) >= front.week)
  s.queue.splice(at < 0 ? s.queue.length : at, 0, front)
  done()
}
// 합격한 곳을 고르고, 예비 번호가 줄기를 기다리고, 마지막 날 전화를 받는다.
function waitView(item) {
  const K = admitKit,
    L = admitLines,
    T = K.T,
    regular = !!item.regular,
    d = datesFor(s)
  const title = (id) => colleges[id].title,
    school = (id) => colleges[id].school,
    waits = s.outcomes.filter((r) => r.wait)
  const leave = () => {
    K.music('winter')
    // 추가 모집은 2월 마지막 주에 열린다. 가족회의보다는 먼저다.
    regular ? openLater({ kind: 'additional', week: 3 }) : done()
  }
  const toCount = () => openLater({ kind: 'wait', regular, step: 'count', week: regular ? 2 : 3 })
  // 전화가 올지 안 올지와 상관없이 같은 모양으로 줄어든다. 여기서 갈리면 전화를 받기 전에 다 안다.
  const start = (r) => Math.max(1, Math.ceil((r.cut - r.score) * 5))
  const left = (r, day) => Math.max(1, Math.ceil(start(r) * [1, 0.7, 0.4, 0.2][day]))
  const [m, range] = (regular ? d.wait : d.call).split('.'),
    [from, to] = range.split('~').map(Number)
  const days = [0, 1, 2, 3].map((i) => m + '월 ' + Math.round(from + ((to - from) * i) / 3) + '일')
  const numbers = (day) =>
    '<div class="ad-numbers">' +
    waits
      .map((r) => {
        const now = left(r, day),
          before = day ? left(r, day - 1) : now
        return (
          '<div><span>' +
          title(r.id) +
          '</span><b' +
          (now < before ? ' class="fresh"' : '') +
          '>예비 ' +
          now +
          '번</b><small>' +
          (day ? (now < before ? before - now + '명이 다른 대학으로 갔어요' : '오늘은 그대로예요') : '처음 받은 번호예요') +
          '</small></div>'
        )
      })
      .join('') +
    '</div>'
  const steps = { notice, count, last, over }
  if (!s.offers.length && !waits.length) return leave()
  if (item.step === 'notice' && !s.offers.length) item.step = 'count'
  return (steps[item.step] || notice)()

  function notice() {
    const wish = currentApplicationTalk(s, regular)?.id
    const cost = (id) => K.costMost(colleges[id])
    const pull = (id) =>
      (id === wish ? 6 : 0) + (colleges[id].field === mainTrack(s) ? 5 : 0) + colleges[id].cut * 0.1
    const kid = s.offers.slice().sort((a, b) => pull(b) - pull(a))[0],
      mate = s.offers.slice().sort((a, b) => cost(a) - cost(b))[0]
    if (item.night && !item.picked) return night(kid, item.night.mine)
    const one = s.offers.length === 1,
      got = item.picked,
      local = (id) => offerCosts(s, colleges[id]).local,
      home = local(mate),
      // 제일 싼 곳이 둘이면 ‘제일’이라고 하지 않는다.
      least = s.offers.filter((id) => cost(id) - cost(mate) < 1).length === 1,
      due = regular
        ? '등록금은 이달 말에 내요.'
        : '등록금은 2월에 내요. 그때까지 월급이 더 들어와요.'
    show(
      // 아이 말을 접은 자리에서 셋이 웃고 있으면 안 된다.
      got?.shut
        ? { place: 'shutDoor', who: 'child', face: 'sulky', tone: 'awkward' }
        : K.mood({ said: got }, { place: 'kitchenNight', who: 'family', face: got ? 'home' : 'cheer', tone: 'smile' }),
      T('{이름}'),
      got
        ? T(got.then)
        : one
          ? T('“붙은 데가 하나라서 좋은 점도 있네. 안 골라도 되잖아.”')
          : kid === mate
            ? T('“나 {대학} 갈래. {다른부모}도 거기가 좋대.” 셋이 같은 말을 하는 게 오랜만이다.', {
                대학: school(kid),
              })
            : T('“나 {대학} 갈래. 붙은 날부터 정했어.”', { 대학: school(kid) }),
      '',
      K.stay(item),
    )
    K.music(got && /신뢰-/.test(got.fx) ? 'wait' : 'warm')
    if (got)
      return write(
        K.head('등록했다', title(got.id)) +
          K.chips(got.fx) +
          noteBox(
            '정말 입학할지는 2월 말 가족회의에서 정해요.' +
              (waits.length ? ' 예비 번호를 받은 곳에서 연락이 오면 그때 바꿀 수도 있어요.' : ''),
            'tip',
          ) +
          K.foot(
            waits.length
              ? btn('예비 번호도 기다려 본다', toCount, 'gold primary wide')
              : btn(regular ? '2월 달력으로' : '12월 달력으로', leave, 'gold primary wide'),
          ),
      )
    const take = (id) => {
      s.registered = id
      const [fx, then] = one
        ? ['신뢰+2 스트레스-3', '등록 버튼은 {아이}이/가 눌렀다. 몇 년을 고생했는데 누르니까 금방 끝나서 조금 허무했다.']
        : id === kid && id === mate
          ? ['신뢰+3 부부+3', '세 사람 말이 같았다. 다들 같은 데를 생각하고 있었다니 마음이 편했다.']
          : id === kid
            ? [
                '신뢰+5 부부-3',
                '“진짜? 진짜지?” {아이}이/가 몇 번이나 물었다. {짝}은/는 돈 걱정이 되는지 표정이 별로 안 좋았다.',
              ]
            : id === mate
              ? [
                  '부부+4 신뢰-5',
                  '“…알았어.” {아이}은/는 등록 버튼을 {짝}한테 누르라고 하고 방으로 들어갔다. 서운한 게 다 보였다.',
                ]
              : ['신뢰-2 부부-2', '“왜 거기야?” 둘이 동시에 물었다. 왜 골랐는지 다 말해 줬는데도 둘 다 서운한 얼굴이었다.']
      applyEffects(s, fx)
      Object.assign(
        note(s, T('{대학}으로/로 정했다', { 대학: title(id) }), T(then), 'kitchenNight', true),
        {
          who: on(s, 'separate') ? 'me' : 'family',
          face: /신뢰-/.test(fx) ? 'sulky' : 'home',
        },
      )
      item.picked = { id, fx, then }
      item.still = true
      K.hear('stamp')
      render()
    }
    const wantedBy = (id) =>
      id === kid ? (id === mate ? '{아이}과/와 {짝}이/가 원해요' : '{아이}이/가 원해요') : id === mate ? '{짝}이/가 원해요' : ''
    const settle = (id) =>
      ask(
        T('{대학}으로/로 할까요?', { 대학: school(id) }),
        id === kid
          ? '한 곳에만 등록할 수 있어요. 다른 곳은 포기하게 돼요. 정말 입학할지는 2월 말 가족회의에서 정해요.'
          : T('{아이}은/는 {대학}에 가고 싶어 해요. 등록하기 전에 {아이}과/와 먼저 이야기해요.', { 대학: school(kid) }),
        () => (id === kid ? take(id) : K.go(item, 'notice', { night: { mine: id, step: 'ask' } })),
        id === kid ? '여기로 한다' : '이야기한다',
      )
    const offerDeck = (id) => {
      const c = colleges[id],
        who = wantedBy(id)
      return {
        html:
          '<span class="ad-bt">' +
          (who ? (id === kid ? K.face('child', 'home', 40) : '') + (id === mate ? K.face('partner', 'home', 40) : '') + '<i>' + T(who) + '</i>' : '<i>붙은 곳</i>') +
          '<em class="safe">합격</em></span><b class="ad-bn">' +
          c.school +
          ' <span>' +
          c.major +
          '</span></b><span class="ad-meta">' +
          [K.rankTag(c), local(id) ? '집에서 다녀요' : '집에서 못 다녀요'].filter(Boolean).join(', ') +
          '.</span><span class="ad-why">' +
          K.costLine(c) +
          '</span>' +
          K.leftLine(c),
        cls: 'even',
        run: () => settle(id),
      }
    }
    // 한 군데만 붙었으면 고를 것이 없다. 버릴 것도 없으니 되묻지 않는다.
    const lone = (id) =>
      '<div class="ad-card ad-lone"><span class="ad-top"><b>' +
      title(id) +
      '</b></span><span class="ad-meta">' +
      [K.rankTag(colleges[id]), offerCosts(s, colleges[id]).local ? '집에서 다녀요' : '집에서 못 다녀요']
        .filter(Boolean)
        .join(', ') +
      '.</span> <span class="ad-why">' +
      K.costLine(colleges[id]) +
      '</span>' +
      K.leftLine(colleges[id]) +
      '</div>' +
      K.purseBox(due) +
      K.foot(btn('여기에 등록한다', () => take(id), 'gold primary wide'))
    write(
      K.head(
        regular ? '2월, 어디로 갈까' : '12월, 어디로 갈까',
        one ? '여기에 등록할까?' : '한 곳만 고를 수 있어요',
      ) +
        (one || kid === mate || cost(kid) - cost(mate) < 1
          ? ''
          : K.bubble(
              'partner',
              T(
                home && !local(kid)
                  ? least
                    ? '“{대학}이/가 돈은 제일 덜 들어. 집에서 다니니까 방값도 없고.”'
                    : '“{대학}은/는 집에서 다닐 수 있잖아. 방값은 안 들어.”'
                  : '“{대학}이/가 {비교}보다 한 학기에 {돈} 덜 들어. 그걸 여덟 번 내는 거야.”',
                { 대학: school(mate), 비교: school(kid), 돈: K.won(cost(kid) - cost(mate)) },
              ),
            )) +
        // 통장 얘기를 곳마다 되풀이하지 않고 위에서 한 번만 한다.
        (one
          ? lone(s.offers[0])
          : K.phone()
            ? K.gist('지금 모은 돈 <b>' + K.won(K.purse().have) + '</b><em>' + due + '</em>') + K.deck(item, 'notice', s.offers.map(offerDeck), { go: '여기로 한다' })
          : K.purseBox(
              s.offers.some((id) => !local(id))
                ? due + ' 방을 얻으면 보증금 ' + K.won(K.roomDeposit) + '이 따로 들어요.'
                : due,
            )) +
        stack(
          (one || K.phone() ? [] : s.offers)
            .map((id) => {
              const c = colleges[id],
                tag = K.rankTag(c),
                who = wantedBy(id)
              return btn(
                '<span class="ad-top"><b>' +
                  c.title +
                  '</b>' +
                  (who ? '<em class="even">' + T(who) + '</em>' : '') +
                  '</span><span class="ad-meta">' +
                  [tag, offerCosts(s, c).local ? '집에서 다녀요' : '집에서 못 다녀요']
                    .filter(Boolean)
                    .join(', ') +
                  '.</span> <span class="ad-why">' +
                  K.costLine(c, true) +
                  '</span>' +
                  K.leftLine(c),
                () => settle(id),
                'ad-card even',
              )
            })
            .join(''),
        ) +
        btn(
          one ? '여기는 가지 않는다' : '모두 포기한다',
          () =>
            ask(
              one ? '붙은 곳을 포기할까요?' : '붙은 곳을 모두 포기할까요?',
              '되돌릴 수 없어요.' + (regular ? '' : ' 수시에 붙은 적이 있어서 정시도 쓸 수 없어요.'),
              () => {
                s.registered = null
                note(s, '합격을 포기했다', '붙은 곳에 가지 않기로 했다.', 'kitchenNight', true)
                waits.length ? toCount() : leave()
              },
              one ? '포기한다' : '모두 포기한다',
            ),
          'text wide',
        ),
    )
  }

  // 아이가 바란 곳과 내가 바란 곳이 다른 밤. 아이가 까닭을 말하고, 내가 한마디 하고, 아이가 받아들이거나 한 번 더 버틴다.
  function night(kid, mine) {
    const held = item.night.step === 'held',
      a = school(mine) === school(kid) ? title(mine) : school(mine),
      b = school(mine) === school(kid) ? title(kid) : school(kid),
      names = { 내대학: a, 아이대학: b },
      alone = on(s, 'separate')
    show(
      K.mood(item, { place: 'kitchenNight', who: 'child', face: held ? 'sulky' : 'uneasy', tone: 'listen' }),
      T('{이름}'),
      held
        ? T('“{나} 말은 알겠어. 그래도 나는 {아이대학} 갈래. 내가 4년 다닐 학교잖아. 힘들어도 내가 고른 데서 힘들래.”', names)
        : T(kidReason(s, kid, mine)),
      '',
      K.stay(item),
    )
    K.music('wait')
    const end = (how, fx, then) => {
      const id = how === 'gave' || how === 'yielded' ? kid : mine
      s.registered = id
      applyEffects(s, fx)
      keepNight(s, { mine, kid, final: id, how })
      Object.assign(note(s, T('{대학}으로/로 정한 밤', { 대학: title(id) }), T(then, names), how === 'forced' ? 'shutDoor' : 'kitchenNight', true), {
        who: 'child',
        face: how === 'forced' ? 'sulky' : 'home',
      })
      item.night = null
      item.picked = { id, fx, then: T(then, names), shut: how === 'forced' }
      item.still = true
      K.hear('stamp')
      render()
    }
    // 고르기 전에는 화살표 대신 누가 어떻게 받아들일지만 말로 적는다. 움직인 수는 등록한 뒤에 보여 준다.
    const line = (say, hint, run) => btn(T(say, names) + '<small>' + T(hint) + '</small>', run, 'option'),
      gaveFx = '신뢰+9 열정+6 부부-6',
      yieldFx = '신뢰+7 열정+8 부부-8 체력-4',
      forceFx = '부부+6 신뢰-12 열정-7',
      hardFx = '부부+6 신뢰-15 열정-8 스트레스+6'
    write(
      K.head(regular ? '2월, 등록하기 전' : '12월, 등록하기 전', held ? T('{아이}이/가 한 번 더 말했다') : '서로 다른 대학을 바란 밤') +
        '<p class="ad-then">' +
        T('나는 {내대학}, {아이}은/는 {아이대학}을/를 바란다. 한 곳만 갈 수 있다.', names) +
        '</p>',
    )
    K.turn(
      stack(
        held
          ? line('“그래. {아이대학} 가자. 대신 힘들면 바로 말해.”', '{아이}과/와 가까워지지만 {짝}이/가 많이 서운해해요.', () =>
              end(
                'yielded',
                yieldFx,
                '{아이}이/가 내 팔을 잡고 흔들었다. “나 진짜 잘할게.” 밤 열두 시에 둘이 같이 {아이대학} 등록 버튼을 눌렀다. ' +
                  (alone ? '{짝}한테는 문자로 알렸다. 왜 안 말렸냐는 답이 왔다.' : '{짝}은/는 왜 끝까지 안 말렸냐며 먼저 들어가 잤다.'),
              ),
            ) +
              line('“이번에는 {나} 말 들어. {내대학}으로/로 해.”', '{짝}은/는 좋아하지만 {아이}이/가 오래 서운해할 거예요.', () =>
                end(
                  'forced',
                  hardFx,
                  '“두 번이나 말했잖아.” {아이}이/가 울면서 방문을 닫았다. {내대학} 등록 버튼은 내가 눌렀다. 새벽에 나와 보니 {아이} 방에 아직 불이 켜져 있었다.',
                ),
              )
          : line('“네가 다닐 학교잖아. {아이대학}으로/로 가자.”', '{아이}은/는 좋아하지만 {짝}이/가 서운해해요.', () =>
              end(
                'gave',
                gaveFx,
                '“진짜? 진짜지?” {아이}이/가 몇 번이나 물었다. {아이대학} 등록 버튼은 {아이}이/가 눌렀다. ' +
                  (alone ? '{짝}은/는 전화로 {내대학}이/가 아깝다고 했다.' : '{짝}은/는 {내대학}이/가 아깝다고 밤새 말했다.'),
              ),
            ) +
              btn(
                T('“' + myReason(s, kid, mine) + '. 그래서 {나}는 {내대학}이/가 좋아.”', names) + '<small>' + T('{아이}이/가 듣고 마음을 바꿀 수도, 버틸 수도 있어요.') + '</small>',
                () => {
                  if (!kidYields(s, kid)) return K.go(item, 'notice', { night: { mine, step: 'held' } })
                  end(
                    'agreed',
                    '부부+6 신뢰-3 열정-5',
                    '{아이}이/가 식탁을 보고 한참 말이 없었다. “…알았어. {내대학} 갈게.” 등록 버튼은 {아이}이/가 눌렀다. {아이대학} 합격 화면은 한 번 더 보고 껐다.',
                  )
                },
                'option',
              ) +
              line('“돈은 {나}가 내잖아. {내대학}으로/로 해.”', '{짝}은/는 좋아하지만 {아이}과/와 많이 멀어져요.', () =>
                end(
                  'forced',
                  forceFx,
                  '“그럼 왜 물어봤어.” {아이}이/가 방문을 닫았다. {내대학} 등록 버튼은 내가 눌렀다. 다음 날 아침까지 {아이}은/는 나한테 한마디도 안 했다.',
                ),
              ),
      ),
      '뭐라고 할까?',
    )
    // 자동 플레이가 이름만 보고 늘 내가 바란 곳을 누르지 않게, 버틴 뒤에 누를 단추를 집마다 정해 둔다.
    if (held) setTimeout(() => document.querySelectorAll('.ad-turn .option')[roll(s, 'college/night') < 0.6 ? 0 : 1]?.setAttribute('data-auto', ''))
  }

  function count() {
    const day = item.day || 0,
      best = Math.min(...waits.map((r) => left(r, day)))
    const [place, line] = K.fresh(item, 'wait' + day, 'waiting' + day, L.waiting[day])
    show(
      K.mood(item, {
        place,
        who: day === 1 ? 'family' : 'me',
        face: day === 2 ? 'startled' : 'uneasy',
        tone: 'tired',
        tag: day === 2 ? '모르는 번호로 온 문자' : '',
      }),
      T('{이름}'),
      T(line),
      '',
      K.stay(item),
    )
    K.music('wait')
    const next = () =>
      btn(
        day < 2 ? days[day + 1] + '까지 기다린다' : '마지막 날로 간다',
        () => (day < 2 ? K.go(item, 'count', { day: day + 1 }) : K.go(item, 'last', { calls: null })),
        'gold primary wide',
      )
    write(
      K.head(days[day], day ? '번호가 줄었을까?' : '예비 번호를 기다린다') +
        numbers(day) +
        (day
          ? ''
          : K.small('붙은 사람이 다른 학교로 가면 그만큼 번호가 줄어요. 0번이 되면 합격이에요(추가 합격).')) +
        (day === 1
          ? K.words(item, 'idle', K.fresh(item, 'idle', 'said.idle', [L.said.idle, L.said.idleLater]), next, '오늘은 뭘 하면서 기다릴까?')
          : (day === 2 && best === 1
              ? K.small('이제 앞에 아무도 없어요. 붙은 사람 중에 한 명만 다른 학교로 가면 합격이에요.')
              : '') + K.foot(next())),
    )
  }

  // 마지막 날. 붙은 집도 안 붙은 집도 모르는 번호가 울리고, 받아 봐야 안다.
  function last() {
    if (!item.calls) {
      const due = s.pending.slice(),
        end = 1061 + Math.floor(roll(s, '마지막 벨 시각') * 15)
      item.calls = due.slice(0, -1).map((id, i) => ({ at: [800, 860, 920, 965, 1000][i], id }))
      item.calls.push({ at: 1032, call: Math.floor(roll(s, '엉뚱한 전화') * 3) })
      if (due.length) item.calls.push({ at: end, id: due.at(-1) })
      else if (roll(s, '마지막 벨') < 0.7) item.calls.push({ at: end, call: 3 })
      Object.assign(item, { n: 0, mode: 'clock', now: item.calls.length > 2 ? 780 : 900 })
      save()
    }
    // 뒤에 전화가 더 오는지는 글로도 단추로도 말하지 않는다. 다섯 시 반이 넘어 온 전화만 다르게 받는다.
    const now = item.calls[item.n],
      late = now && now.at > 1050,
      // 한 번 놓치고 다시 받으면 3분이 지나 있다.
      time = now && now.at + (item.again ? 3 : 0)
    // 겨울 해는 다섯 시가 넘으면 진다. 낮에 걸려 온 전화는 낮 부엌에서 받는다.
    const at = (t) => (t > 1020 ? 'kitchenNight' : 'kitchen')
    const clock = (t, cls = '') =>
      '<div class="ad-clock ' +
      cls +
      (t >= 1050 ? ' late' : '') +
      '"><small>오후</small><b id="ad-clock">' +
      K.clock(t) +
      '</b></div>'
    const move = (mode, more = {}) => {
      Object.assign(item, { mode, said: null, still: true }, more)
      render()
    }
    const after = () => move('clock', { n: item.n + 1, now: time, again: false })
    // 수시 때와 정시 때 잘못 걸려 오는 전화가 다르다.
    const wrong = (i) => L.phone.wrong[i + (regular ? 4 : 0)],
      say = (key) => K.fresh(item, key + item.n, 'phone.' + key, L.phone[key])
    const modes = {
      clock() {
        const first = !item.n,
          line = first
            ? K.fresh(item, 'lastDay', 'phone.first', [
                '마지막 날은 합격 소식이 홈페이지에 안 뜨고 여섯 시까지 전화로만 온다. 휴대폰을 식탁 한가운데 놓고 셋이 앉았다. 아침부터 다들 아무것도 손에 안 잡혔다.',
                '오늘도 합격 소식은 여섯 시까지 전화로만 온다. 한 번 해 봐서 좀 나을 줄 알았는데 똑같이 떨린다.',
              ])
            : say('clock')
        show(
          { place: at(item.now), who: 'family', face: 'uneasy', tone: 'listen' },
          T('{짝}'),
          T(line),
          '',
          K.stay(item),
        )
        K.music('tense')
        const to = now ? now.at : 1080
        write(
          K.head(K.phone() ? '마지막 날' : days[3] + ', 마지막 날', '전화는 여섯 시까지만 와요', 'solo') +
            clock(item.now) +
            (first ? numbers(3) : '') +
            K.foot(
              btn(
                first ? '전화기 앞에서 기다린다' : '여섯 시까지 기다린다',
                () => {
                  $('ad-foot').innerHTML = '<p class="ad-hold">…</p>'
                  K.runClock(item, item.now, to, () => (now ? move('ring') : K.go(item, 'over')))
                },
                'gold primary wide',
              ),
            ),
        )
      },
      ring() {
        // 해가 진 뒤 걸려 온 첫 벨이다. 어느 전화든 같은 그림이라 합격 여부가 먼저 보이지 않는다.
        const ringing = { place: at(now.at), who: 'family', face: 'startled', tone: 'listen', alarm: 'phone' }
        show(
          !item.again && now.at > 1020 ? schoolDetail(ringing, 9) : ringing,
          T('{이름}'),
          T(
            item.again
              ? '다시 울렸다. 같은 번호다. 이번에는 셋이 한꺼번에 손을 뻗었다.'
              : say(late ? 'late' : 'ring'),
          ),
          '',
          K.stay(item),
        )
        const number = '0●●-' + (300 + Math.floor(roll(s, '번호' + item.n) * 600)) + '-●●●●'
        write(
          K.head(days[3], '모르는 번호', 'solo') +
            clock(time, 'small') +
            '<div class="ad-phone" id="ad-phone"><span>모르는 번호</span><b>' +
            number +
            '</b><i></i>' +
            btn('받는다', () => move('talk'), 'ad-answer') +
            '</div>',
        )
        const box = $('ad-phone')
        let rings = 0
        const bell = () => {
          if (!box.isConnected || s.queue[0] !== item) return
          if ($('pop').open) return void setTimeout(bell, 600)
          // 너무 오래 두면 한 번 끊긴다. 다시 걸려 오므로 결과는 달라지지 않는다. 읽던 글은 그대로 두고 전화기만 바뀐다.
          if (late && !item.again && rings > 5) {
            box.style.animation = 'none'
            box.innerHTML = '<span>전화가 끊겼다</span><b>' + number + '</b>' + btn('확인', () => move('missed'), 'ad-answer')
            return
          }
          if (rings > 7) return
          rings++
          K.hear('phone')
          setTimeout(bell, 2300)
        }
        bell()
      },
      missed() {
        show(
          { place: at(now.at), who: 'family', face: 'startled', tone: 'upset' },
          T('{짝}'),
          T('“왜 안 받았어!” 서로 받는 줄 알고 보고만 있다가 전화가 끊겼다. 가슴이 철렁했다.'),
          '',
          K.stay(item),
        )
        write(
          K.head(days[3], '부재중 전화 1통') +
            clock(now.at + 1, 'small') +
            K.foot(btn('다시 건다', () => move('busy'), 'gold primary wide')),
        )
      },
      busy() {
        show(
          { place: at(now.at), who: 'family', face: 'uneasy', tone: 'listen' },
          '전화기',
          '‘통화 중이어서 연결할 수 없습니다.’ 손이 떨려서 다시 누르기도 힘들었다.',
          '',
          K.stay(item),
        )
        write(
          K.head(days[3], '통화 중이에요', 'solo') +
            clock(now.at + 2, 'small') +
            '<p class="ad-hold">뚜. 뚜. 뚜.</p>' +
            K.foot(btn('다시 걸려 오기를 기다린다', () => move('ring', { again: true }), 'gold primary wide')),
        )
      },
      talk() {
        if (now.id != null) return greeting()
        const [voice, then] = wrong(now.call)
        show(
          { place: at(now.at), who: 'family', face: 'sulky', tone: 'awkward' },
          '전화기 너머',
          voice,
          '',
          K.stay(item),
        )
        K.hear('down')
        write(
          K.head(days[3], '학교가 아니었다') +
            clock(time, 'small') +
            '<p class="ad-did">' +
            T(then) +
            '</p>' +
            K.foot(btn('끊는다', after, 'gold primary wide')),
        )
      },
      offer,
    }
    return modes[item.mode]()

    function greeting() {
      show(
        // 전화는 아이가 들고 있다. 어른은 옆에서 듣는다.
        { place: at(now.at), who: 'family', face: 'startled', tone: 'listen' },
        '전화기 너머',
        T('“{대학} 입학처입니다. {이름} 학생 맞으세요?”', { 대학: school(now.id) }),
        '',
        K.stay(item),
      )
      write(
        K.head(days[3], '입학처였다') +
          clock(time, 'small') +
          '<p class="ad-did">' +
          T(say('yes')) +
          '</p>' +
          K.foot(
            btn(
              '“네, 맞아요.”',
              () => {
                const r = s.outcomes.find((t) => t.id === now.id)
                if (!s.offers.includes(now.id)) s.offers.push(now.id)
                r.result = '추가 합격'
                note(
                  s,
                  T('{대학}에서 전화가 왔다', { 대학: title(now.id) }),
                  T('오후 {시각}. 추가 합격이었다.', { 시각: K.clock(time) }),
                  at(now.at),
                  true,
                )
                K.hear('success')
                move('offer')
              },
              'gold primary wide',
            ),
          ),
      )
    }
    function offer() {
      const id = now.id,
        prev = s.registered,
        moving = Number.isInteger(prev) && prev !== id,
        // 한 대학에 두 장을 낸 집은 과끼리 옮긴다.
        same = moving && colleges[prev].school === colleges[id].school
      if (item.said || item.took) {
        show(
          K.mood(item, {
            place: at(now.at),
            who: 'family',
            face: item.took ? 'cheer' : 'home',
            tone: item.took ? 'tears' : 'smile',
          }),
          T('{이름}'),
          T(
            say(item.took ? 'took' : 'left'),
          ),
          '',
          K.stay(item),
        )
        K.music('warm')
        // 마지막 전화까지 받았으면 다시 시계 앞에 앉히지 않고 여섯 시로 간다.
        const rest = () => (item.calls[item.n + 1] ? after() : K.go(item, 'over'))
        const next = () => btn('숨을 고른다', () => ((item.took = false), rest()), 'gold primary wide')
        return write(
          K.head(
            '오후 ' + K.clock(time),
            item.took ? '조회 화면도 합격으로 바뀌었다' : moving ? '먼저 등록한 대학에 남기로 했다' : '전화로 거절했다',
          ) +
            (item.took
              ? K.answerWindow(colleges[id], 'win', 1, '추가 합격') +
                // 전화를 두 번 받고 두 번 다 옮기면, 할 말은 처음에만 고른다.
                (item.said || K.fresh(item, 'called' + item.n, 'said.called', [L.said.called], false)
                  ? K.words(item, 'call' + item.n, L.said.called, next)
                  : K.foot(next()))
              : '<p class="ad-then">' +
                (moving
                  ? T('{대학} 등록은 그대로예요.', { 대학: title(prev) })
                  : '이 학교에서는 다시 전화가 오지 않아요.') +
                '</p>' +
                K.foot(next())),
        )
      }
      show(
        { place: at(now.at), who: 'family', face: 'startled', tone: 'smile' },
        '전화기 너머',
        T('“추가 합격하셨어요. 등록하시겠어요? 지금 말씀해 주셔야 해요.”'),
        '',
        K.stay(item),
      )
      const no = () => {
        s.pending = s.pending.filter((v) => v !== id)
        note(s, '전화로 거절했다', T('{대학}에는 가지 않기로 했다.', { 대학: title(id) }), at(now.at), true)
        move('offer', { said: { key: 'no' }, took: false })
      }
      write(
        K.head(title(id), '추가 합격') +
          clock(time, 'small') +
          (moving
            ? K.small(
                T('지금은 {대학}에 등록해 두었어요. 둘 중 한 곳만 갈 수 있어요.', {
                  대학: title(prev),
                }),
              )
            : // 여기서 받으면 다른 곳은 끝나는 줄 알고 거절하면 안 된다.
              waits.some((r) => r.id !== id && !s.offers.includes(r.id))
              ? K.small('여기 등록해도, 여섯 시 전에 다른 데서 전화가 오면 옮길 수 있어요.')
              : ''),
      )
      K.turn(
        stack(
          btn(
            '“네, 등록할게요.”<small>' +
              (moving ? (same ? title(prev) : school(prev)) + ' 등록은 먼저 취소하고 옮겨요. ' : '') +
              K.costLine(colleges[id]) +
              '</small>' +
              K.leftLine(colleges[id]),
            () => {
              s.registered = id
              s.pending = s.pending.filter((v) => v !== id)
              note(
                s,
                T('{대학}으로/로 정했다', { 대학: title(id) }),
                moving ? title(prev) + ' 등록은 취소했다.' : '마지막 날 추가 합격 전화를 받았다.',
                at(now.at),
                true,
              )
              K.hear('stamp')
              move('offer', { took: true })
            },
            'option',
          ) +
            btn(
              moving ? (same ? '“먼저 등록한 과에 갈게요.”' : '“다른 학교에 가기로 했어요.”') : '“죄송해요. 안 가기로 했어요.”',
              () =>
                moving
                  ? no()
                  : ask(
                      '이 합격을 거절할까요?',
                      '다시 전화가 오지 않아요.' + (regular ? '' : ' 수시에 붙은 거라 정시도 쓸 수 없어요.'),
                      no,
                      '거절한다',
                    ),
              'option',
            ),
        ),
      )
    }
  }

  function over() {
    const got = Number.isInteger(s.registered),
      missed = waits.filter((r) => !s.offers.includes(r.id))
    const quiet = !got && !s.offers.length
    show(
      K.mood(item, { place: 'kitchenNight', who: 'family', face: got ? 'home' : 'quiet', tone: got ? 'smile' : 'listen' }),
      T('{이름}'),
      T(
        got
          ? '여섯 시가 지났다. 이제 전화가 올까 봐 화장실도 못 가는 일은 없다. {아이}이/가 배고프다고 했다.'
          : quiet
            ? K.fresh(item, 'none', 'phone.none', L.phone.none)
            : '여섯 시가 지났다. {아이}이/가 “잘한 거 맞지?” 하고 물었다. 그렇다고 했다.',
      ),
      '',
      K.stay(item),
    )
    K.music(got ? 'warm' : 'sad')
    const rows = waits
      .map(
        (r) =>
          '<div class="ad-row ' +
          (s.offers.includes(r.id) ? 'win' : 'out') +
          '"><b>' +
          title(r.id) +
          '</b><em>' +
          (s.offers.includes(r.id) ? '전화가 왔다' : '예비 ' + left(r, 3) + '번에서 멈췄다') +
          '</em></div>',
      )
      .join('')
    const next = () => btn(regular ? '2월 달력으로' : '12월 달력으로', leave, 'gold primary wide')
    write(
      K.head(days[3] + ' 오후 6시', got ? title(s.registered) : '이제 전화는 오지 않아요') +
        rows +
        (got
          ? noteBox('여기에 등록해 두었어요. 정말 입학할지는 2월 말 가족회의에서 정해요.', 'tip') +
            K.foot(next())
          : quiet
            ? K.words(
                item,
                'silent',
                K.fresh(item, 'silent', 'said.silent', [L.said.silent, L.said.silentLater]),
                next,
                missed.length ? '뭐라고 할까?' : undefined,
              )
            : K.foot(next())) +
        (got || regular
          ? ''
          : K.small(
              s.offers.length
                ? '수시에 붙은 적이 있어서 올해 정시는 쓸 수 없어요.'
                : '1월에 수능 점수로 내는 원서가 세 장 더 있어요(정시).',
            )),
    )
  }
}
// 정시에서 수능으로 먼저 추리는 곳. 명단에 들었으면 면접에서 두 번 대답한다.
function winterStageView(item) {
  const K = admitKit,
    T = K.T,
    id = s.regular.find((i) => regularType(colleges[i]) === '단계형'),
    first = s.winterFreeze?.[id]
  if (!first) return done()
  const c = colleges[id],
    // 이 대학이 과목을 섞는 대로 셈한 백분위다. 발표 때 보는 숫자와 같은 자다.
    mine = pctText(scoreAsPct(c, first.test)),
    called = pctText(scoreAsPct(c, first.threshold)),
    stageLine = field('우리 수능', mine) + field('면접에 불린 아이들', called.replace(' 이상', '') + '부터')
  if (!item.open) {
    show(
      { place: 'chat', who: 'me', face: 'uneasy', tone: 'listen', alarm: 'chat' },
      T('{이름}'),
      T(
        '“{대학}에서 문자 왔다. 면접 보러 올 사람 명단이래.” {아이}이/가 문자를 열기 전에 화장실부터 다녀왔다.',
        {
          대학: c.school,
        },
      ),
    )
    return write(
      K.head('1월, 1단계 발표', c.title) +
        K.small('여기는 수능 성적으로 먼저 추리고, 남은 사람만 면접을 봐요.') +
        K.foot(
          btn(
            '문자를 연다',
            () => {
              item.open = item.still = true
              K.hear(first.invited ? 'up' : 'down')
              render()
            },
            'gold primary wide',
          ),
        ),
    )
  }
  if (!first.invited) {
    show(
      { place: 'chat', who: 'me', face: 'quiet', tone: 'listen' },
      T('{이름}'),
      T(
        '‘아쉽지만 이번 면접 대상에 들지 못했습니다.’ {아이}이/가 문자를 두 번 읽고 휴대폰을 내려놨다.',
      ),
      '',
      K.stay(item),
    )
    return write(
      K.head('1월, 1단계 발표', '명단에 이름이 없었다') +
        stageLine +
        (called === mine ? K.small('백분위는 같아 보여도 소수점 아래에서 조금 모자랐어요.') : '') +
        noteBox('다른 대학에 낸 원서는 그대로예요. 발표는 2월에 나와요.', 'tip') +
        K.foot(btn('2월 발표를 기다린다', () => done(), 'gold primary wide')),
    )
  }
  const first3 = [
    '“선생님께 지금 상황을 먼저 말씀드리겠습니다.”',
    '“그 친구한테 무슨 일이 있는지 먼저 묻겠습니다.”',
    '“내일까지니까 남은 걸 제가 먼저 하겠습니다.”',
  ]
  const second = item.position != null
  const q = item.position,
    lead = ['선생님께 먼저 말한다고 했지요.', '먼저 물어본다고 했지요.', '본인이 먼저 한다고 했지요.'][q]
  show(
    { place: 'interviewRoom', who: 'interviewer', face: 'focus' },
    '면접관',
    second
      ? '“' +
          lead +
          ' 알고 보니 그 친구는 가족이 아파서 병원에 있었습니다. 다른 친구들한테는 말하지 말아 달라고 하고요. 이제 어떻게 하겠습니까?”'
      : '“모둠 숙제가 내일까지입니다. 그런데 한 친구가 맡은 걸 세 번이나 안 해 왔어요. 다른 친구들은 그 친구 이름을 빼자고 합니다. 어떻게 하겠습니까?”',
    '',
    K.stay(item),
  )
  K.music('tense')
  const answers = [
    [
      '“이유는 말하지 않고, 남은 일만 다시 나누자고 하겠습니다.”',
      '면접관이 다시 물었다. “다른 친구들이 이유를 물으면요?” {아이}은/는 잠깐 생각하고 대답했다. “말할 수 없다고 말하겠습니다.”',
      96,
    ],
    [
      '“친구들한테 사정을 말하고 이해해 달라고 하겠습니다.”',
      '“말하지 말아 달라고 했는데도요?” 그 말을 듣고서야 {아이}은/는 자기가 뭘 놓쳤는지 알았다.',
      57,
    ],
    [
      '“제가 다 하고 아무한테도 말하지 않겠습니다.”',
      '“다음에도 그렇게 할 건가요?” 대답은 했는데, 집에 오는 버스에서야 더 좋은 대답이 자꾸 떠올랐다.',
      71,
    ],
  ]
  const order = [0, 1, 2].sort(
    (a, b) => roll(s, '면접 순서' + (second ? 2 : 1) + a) - roll(s, '면접 순서' + (second ? 2 : 1) + b),
  )
  write(
    K.head(c.title + ' 면접', second ? '두 번째 질문' : '첫 번째 질문') +
      (second
        ? K.bubble('child', first3[q], 'focus')
        : stageLine + K.small('면접은 전체 점수의 5%예요. 적어 보여도 성적이 비슷하면 여기서 갈려요.')) +
      K.small('이 질문은 게임에서 지어낸 거예요.'),
  )
  K.turn(
    stack(
      order
        .map((i) =>
          second
            ? btn(
                answers[i][0],
                () => {
                  const [, line, n] = answers[i]
                  s.flags.winterInterview = limit(n + [1, 4, 0][q])
                  K.finish(
                    '면접을 보고 나왔다',
                    line,
                    '피로+3 자율+1',
                    { place: 'busStop', who: 'child', face: n > 90 ? 'proud' : 'uneasy' },
                    null,
                    true,
                  )
                },
                'option',
              )
            : btn(first3[i], () => K.go(item, null, { position: i }), 'option'),
        )
        .join(''),
    ),
    '{아이}은/는 뭐라고 했을까?',
  )
}
// 2월 끝. 자리가 남은 학교에 마지막 한 장을 낸다. 정시에 붙어 둔 자리가 있으면 먼저 버려야 낼 수 있다.
function additionalView(item) {
  const K = admitKit,
    T = K.T,
    d = datesFor(s)
  const leave = () => {
    K.music('winter')
    done(s.queue.some((q) => q !== item && q.kind === 'end') ? null : 'end')
  }
  if (item.result) return after()
  if (s.admission !== '정시') return leave()
  if (!item.deadline) return door()
  if (!canJoinExtra(s)) return leave()
  return item.pick == null ? seats() : look()

  function door() {
    const held = s.registered != null,
      name = held ? colleges[s.registered].school : ''
    show(
      { place: 'kitchenNight', who: 'family', face: 'uneasy', tone: 'listen' },
      T('{짝}'),
      T(
        held
          ? '“한 군데 더 내 볼 수는 있대. 대신 {대학} 등록을 먼저 취소해야 된대.” {짝}이/가 말했다. “그걸 왜 취소해.” {아이}이/가 말했다.'
          : '“자리가 남은 학교는 원서를 며칠 더 받는대.” {짝}이/가 휴대폰을 내밀었다. 며칠째 밤마다 안 자고 뭘 보나 했더니 이거였다.',
        { 대학: name },
      ),
    )
    const go = () => {
      if (held) {
        note(
          s,
          T('{대학}을/를 포기했다', { 대학: name }),
          '마감 전에 등록을 취소하고 추가 모집을 기다렸다.',
          'kitchenNight',
          true,
        )
        s.registered = null
      }
      K.go(item, null, { deadline: true, gave: name })
    }
    write(
      K.head(
        held ? K.day(d.last) + ' 오후 4시까지' : K.span(d.extra),
        held ? '여기서 멈출까, 한 군데 더 낼까' : '기회가 한 번 더 남았다',
      ) +
        noteBox(
          held
            ? '정시로 등록해 둔 대학이 있으면 추가 모집에 원서를 낼 수 없어요. 등록을 취소하면 되돌릴 수 없고, 추가 모집에 붙는다는 보장도 없어요.'
            : '정시까지 끝나고도 자리가 남은 학교가 있어요(추가 모집). 등록한 대학이 없는 사람만 원서를 낼 수 있어요.',
          held ? 'alert' : 'tip',
        ),
    )
    K.turn(
      stack(
        held
          ? btn(
              T('{대학}에 간다', { 대학: name }) + '<small>등록한 그대로 둬요.</small>',
              leave,
              'option',
            ) +
              btn(
                '등록을 취소하고 한 군데 더 낸다<small>자리가 남은 세 곳 가운데 한 곳에 내요.</small>',
                () =>
                  ask(
                    T('{대학} 등록을 취소할까요?', { 대학: name }),
                    '되돌릴 수 없어요. 추가 모집에서 떨어지면 올해 갈 수 있는 4년제 대학이 없어요.',
                    go,
                    '등록을 취소한다',
                  ),
                'option',
              )
          : btn(
              '남은 자리를 찾아본다<small>세 곳 가운데 한 곳에 낼 수 있어요. 원서값은 4만 원이에요.</small>',
              go,
              'option',
            ) +
              btn(
                '여기서 멈춘다<small>4년제 대학 원서는 여기까지예요. 다음 일은 가족회의에서 정해요.</small>',
                leave,
                'option',
              ),
      ),
      '어떻게 할까?',
    )
  }
  function seats() {
    const left = lastVacancies(s),
      free = (id) => K.count[1 + Math.floor(roll(s, '남은 자리' + id) * 3)]
    show(
      { place: 'living', who: 'family', face: 'focus', tone: 'listen' },
      T('{이름}'),
      T(
        '“{몇} 명 뽑는데 벌써 사백 명이 봤대.” {아이}이/가 조회 수를 가리켰다. 이렇게 많이 볼 줄은 몰랐다.',
        {
          몇: free(left[0]),
        },
      ),
      '',
      K.stay(item),
    )
    K.music('tense')
    write(
      K.head(K.span(d.extra), '자리가 남은 세 곳') +
        K.small('한 곳에만 내기로 했어요. 원서값은 4만 원이에요. 합격선은 정시 때와 달라요.') +
        (K.phone()
          ? K.deck(
              item,
              'seats',
              left.map((id) => ({
                html: K.bigCard(colleges[id], true, { feel: K.feel(colleges[id], true), why: ['남은 자리는 ' + free(id) + ' 개예요.', ''] }),
                cls: K.plan(colleges[id], true).fit[1],
                run: () => ask(T('{대학}에 낼까요?', { 대학: colleges[id].school }), '추가 모집은 한 곳에만 내요. 원서값은 4만 원이고, 내고 나면 바꿀 수 없어요.', () => apply(id), '여기에 낸다'),
              })),
              { go: '여기에 낸다' },
            )
          : stack(
              left
                .map((id) => {
                  const c = colleges[id]
                  return btn(
                    K.cardBody(c, true, '<span class="ad-why">남은 자리는 ' + free(id) + ' 개예요.</span>'),
                    () => apply(id),
                    'ad-card ' + K.plan(c, true).fit[1],
                  )
                })
                .join(''),
            )) +
        btn('안 내고 가족회의로 간다', leave, 'pale wide'),
    )
    function apply(id) {
      if (item.pick != null) return
      s.현금 -= 4
      s.costs.학비 += 4
      K.hear('stamp')
      K.go(item, null, { pick: id })
    }
  }
  function look() {
    const c = colleges[item.pick]
    show(
      { place: 'screen', who: 'family', face: 'uneasy', tone: 'listen' },
      T('{이름}'),
      T(
        '이틀 뒤 저녁에 결과가 떴다. “이번엔 다 같이 보자.” {아이}이/가 {짝}과/와 나를 불러 앉혔다. 이제 정말 마지막이라 다들 긴장했다.',
      ),
      '',
      K.stay(item),
    )
    K.music('wait')
    write(
      K.head('2월 마지막 주', '마지막 한 장') +
        K.askWindow(item, c, 'K' + d.year + 'C01', () => {
          if (item.result) return
          const a = extraResults(s, item.pick)
          if (!a) return leave()
          s.admission = '추가모집'
          s.offers = a.win ? [a.id] : []
          s.registered = a.win ? a.id : null
          s.outcomes = [a]
          item.result = a.win ? 'win' : 'fail'
          item.still = true
          note(
            s,
            T(a.win ? '{대학}에 붙었다' : '{대학}에 떨어졌다', { 대학: c.title }),
            '추가 모집까지 다 해 봤다.',
            'screen',
            true,
          )
          K.hear(a.win ? 'success' : 'fail')
          if (a.win) K.thump('long')
          render()
        }),
    )
  }
  function after() {
    const win = item.result === 'win',
      a = s.outcomes[0],
      // 떨어졌으면 얼마나 모자랐는지와, 등록을 취소한 대학은 이제 못 간다는 것까지 적는다.
      line = win ? null : lineCard(s, a, true),
      gap = line
        ? '올해 합격선은 ' +
          line.now +
          (line.now === line.ours ? '이고 우리도 ' : '인데 우리는 ') +
          line.ours.replace('백분위 ', '') +
          particle(line.ours, '이었어요/였어요') +
          '.' +
          (line.now === line.ours && line.why ? ' ' + line.why + '.' : '') +
          (item.gave ? ' 등록을 취소한 ' + item.gave + '에도 다시 등록할 수 없어요.' : '')
        : ''
    show(
      K.mood(item, { place: 'living', who: 'family', face: win ? 'cheer' : 'quiet', tone: win ? 'tears' : 'listen' }),
      T('{이름}'),
      T(
        win
          ? '“됐다. {나}, 됐어.” 이번에는 소리 지를 힘도 없었다. 다리가 풀려서 셋 다 그 자리에 주저앉았다.'
          : '{대학}에 떨어졌다. 추가 모집이 마지막이었으니 올해 갈 수 있는 4년제 대학은 이제 없다. “그래도 할 수 있는 건 다 해 봤다, 그치?” {아이}이/가 창을 닫았다.',
        { 대학: colleges[a.id].school },
      ),
      '',
      K.stay(item),
    )
    K.music(win ? 'warm' : 'sad')
    const options = win
      ? [
          {
            say: '“벽에 붙은 계획표부터 떼자.”',
            fx: '신뢰+3 스트레스-4 체력-3',
            then: '셋이 달라붙어 계획표를 다 떼고 나니 방이 훤해졌다. 벽지가 누렇게 떴길래 봄에 도배를 새로 해 주기로 했다.',
          },
          {
            say: '“이제 대학생이네.”',
            fx: '열정+4 피로+2',
            then: '3월에 입학해야 대학생이라면서도 {아이}은/는 벌써 프로필 사진부터 바꿨다. 저렇게 들뜬 걸 보니 나도 좋다.',
          },
          {
            say: '“등록금부터 넣자.”',
            fx: '부부+3 신뢰-2',
            then: '마감까지 하루밖에 안 남아서 바로 보냈다. 이렇게 큰돈을 보내면서 기분이 좋기는 처음이다.',
          },
        ]
      : [
          {
            say: '“끝까지 해 봤잖아.”',
            fx: '신뢰+4 체력-3',
            then: '배고프다고 해서 새벽 1시에 떡국을 끓였다. 다들 며칠 만에 밥다운 밥을 먹었다.',
          },
          {
            say: '“내일 얘기하자.”',
            fx: '스트레스-3 열정-2',
            then: '그러자고 하고도 다들 방에 안 들어가고 늦게까지 거실에 같이 있었다.',
          },
          {
            say: '“이제 뭐 하고 싶어?”',
            fx: '자율+3 스트레스+3',
            then: '실컷 자고 싶다고 한다. 나는 그다음을 물어본 건데, 더 묻지 않고 오늘은 재웠다.',
          },
        ]
    write(
      K.head('2월 마지막 주', '마지막 한 장') +
        K.answerWindow(colleges[a.id], item.result) +
        (gap ? K.small(gap) : '') +
        K.words(item, 'extra', options, () => btn('마지막 가족회의를 연다', leave, 'gold primary wide')),
    )
  }
}
// 졸업을 앞둔 마지막 가족회의. 입학, 한 번 더, 대학에 가지 않는 길 가운데 하나를 고른다.
function endChoice() {
  const K = admitKit,
    T = K.T,
    id = s.registered,
    c = colleges[id],
    cost = c ? offerCosts(s, c) : null,
    ready = c && s.credits >= 192 && !eligibility(s, c),
    item = s.queue[0]
  if (item?.roads) return look()
  if (on(s, 'hired')) return firstDay()
  // 전문대는 2월 말까지 원서를 받는다. 여기도 고등학교는 졸업해야 간다.
  // 수시에 하나라도 붙은 아이는 등록하지 않아도 그해 정시와 추가 원서를 낼 수 없다. 전문대도 같다.
  // 9월에 노란 봉투로 붙은 집은 그 학교 하나만 남고, 떨어진 집은 거기만 빼고 다시 고른다.
  const won = s.credits >= 192 && juniorWon(s) ? juniorBid(s).place : null,
    early = juniorWon(s) || (s.admission === '수시' && s.offers.length > 0)
  const juniors =
    early || s.credits < 192 ? [] : juniorPlaces(s).filter((v) => v.key !== juniorBid(s)?.place.key)
  if (item?.junior && juniors.length) return near()
  const like = c && c.field === mainTrack(s)
  show(
    {
      place: 'kitchenNight',
      who: 'family',
      face: like ? 'cheer' : 'home',
      tone: c ? 'smile' : 'listen',
    },
    T('{이름}'),
    T(
      like
        ? '“나 이거 배우고 싶다고 했던 거 기억나?” {아이}이/가 학과 안내 책자를 펴 놓고 물었다. 그때 설거지를 하면서 건성으로 “응” 했던 게 생각나서 미안했다.'
        : won && !c
          ? '“실습복은 학교에서 준대. 신발만 사면 돼.” {아이}이/가 입학 안내문을 냉장고에 붙였다. 지나갈 때마다 들여다보는 걸 보니 마음에 드나 보다.'
          : c
            ? '“가 보긴 할게. 가서 다른 게 하고 싶어지면 그때 말해도 돼?” 된다고 했다. 나도 가 보고 아니면 그때 다시 얘기하는 게 낫다고 생각한다.'
            : s.스트레스 > 55
              ? '“수능 공부를 한 해 더 할 수 있을지 모르겠어.” {아이}이/가 밥을 먹다 말고 말했다. 며칠째 그 말을 꺼내려고 눈치를 봤던 모양이다.'
              : '“다른 길도 좀 보고 싶어.” {아이}이/가 휴대폰에 저장해 둔 글을 보여 줬다. 대학에 안 간 사람들 얘기를 꽤 많이 모아 놨다. 그런 생각을 하는 줄은 전혀 몰랐다.',
    ),
  )
  K.music('winter')
  // 얼마를 빌리는지는 엔진에 똑같이 시켜 보고 그대로 적는다. 셈이 바뀌어도 글이 틀리지 않는다.
  const trial = ready ? JSON.parse(JSON.stringify(s)) : null
  const loan = (trial && enroll(trial, id) && Math.round(trial.end.loan)) || 0
  const path = (cls, title, lines, fn, off = false) =>
    btn(
      '<b>' +
        title +
        '</b>' +
        lines
          .filter(Boolean)
          .map((v) => '<span>' + v + '</span>')
          .join(''),
      fn,
      'ad-path ' + cls,
      off,
    )
  const paths = () =>
    (c ? path('go', T('{대학}에 간다', { 대학: c.school }), bill, enter, !ready) : '') +
    (won
      ? path(
          'near',
          T('{대학}에 간다', { 대학: won.school }),
          [
            won.major + ', ' + won.years + '년 과정이에요.',
            c ? c.school + ' 등록은 취소돼요.' : K.costLine(won),
          ],
          enterNear,
        )
      : !c && juniors.length
        ? path(
            'near',
            '전문대에 간다',
            ['2월 말까지 원서를 받는 학과가 있어요.', '일할 때 바로 쓰는 것부터 배워요.'],
            toNear,
          )
        : '') +
    (year(s) === 9
      ? path(
          'again',
          '한 해 더 준비한다',
          ['3월부터 다시 수능을 준비해요.', c ? '지금 등록해 둔 대학은 포기하게 돼요.' : ''],
          () => done('retake'),
        )
      : '') +
    path(
      'other',
      '대학에 가지 않는다',
      [T('{아이}이/가 하고 싶은 일을 먼저 시작해요.'), c ? '지금 등록해 둔 대학은 포기하게 돼요.' : ''],
      () =>
        ask(
          '대학에 안 가기로 할까요?',
          T('{아이}은/는 다른 일로 봄을 시작해요.') +
            (c ? ' 붙은 대학은 포기해요.' : '') +
            ' 이렇게 정하면 게임이 끝나요.',
          () => end(-1),
          '다른 길로 간다',
        ),
    )
  // 갈 곳이 있는 집은 그 얘기부터 한다. 다른 길은 먼저 말을 꺼낸 집에서만 펼친다.
  const settled = (ready || (won && !c)) && item?.kind === 'end' && !item.more
  function enterNear() {
    ask(
      T('{학과}으로/로 정할까요?', { 학과: won.title }),
      T('{아이}은/는 3월에 입학해요. 이렇게 정하면 게임이 끝나요.'),
      () => end(-1, won),
      '입학한다',
    )
  }
  // 길이 여럿 놓인 카드에 적는 짧은 돈 얘기. 갈 곳이 정해진 화면에서는 moneyFlow 가 크게 보여 준다.
  const bill = ready
    ? [
        (cost.local
          ? '집에서 다녀요. '
          : cost.stay === 'dorm'
            ? '기숙사에 붙었어요. '
            : '학교 앞에 방을 얻어요. ') +
          '첫 학기에 ' +
          K.won(cost.total) +
          (cost.deposit ? ', 방 보증금 ' + K.won(cost.deposit) : '') +
          ' 들어요.',
        '모은 돈은 대학 통장과 살림 통장을 합쳐 ' +
          K.won(K.purse().have) +
          (loan ? '이라 ' + K.won(loan) + '을 빌려야 해요.' : '이라 낼 수 있어요.'),
      ]
    : ['졸업까지 모아야 하는 학점이 모자라서 입학할 수 없어요.']
  const enter = () =>
    ask(
      T('{대학}으로/로 정할까요?', { 대학: c.title }),
      T('{아이}은/는 3월에 입학해요. 이렇게 정하면 게임이 끝나요.'),
      () => end(id),
      '입학한다',
    )
  write(
    K.head(
      '2월, 마지막 가족회의',
      settled ? '냉장고에 붙은 합격 통지서' : c ? c.title : won ? won.title : '봄에 무엇을 할까',
    ) +
      K.visit() +
      (settled
        ? // 8년을 닫는 자리라 돈 얘기만 두지 않고, 받아 든 종이를 먼저 크게 보여 준다.
          '<div class="ad-letter"><small>합격 통지서</small><b>' +
          (c || won).title +
          '</b><span>' +
          T('{이름} 학생의 입학을 축하해요.') +
          '<br>입학식은 3월 2일 오전 10시, 대강당이에요.</span><em>합격</em></div>' +
          K.moneyFlow(c || won) +
          btn(T('{대학}에 간다', { 대학: (c || won).school }), c ? enter : enterNear, 'gold primary wide') +
          btn(
            '다른 길도 이야기해 본다',
            () => {
              item.more = true
              K.hear('page')
              render()
            },
            'text wide',
          )
        : '<div class="ad-paths">' + paths() + '</div>') +
      (c && juniors.length && !settled ? btn('전문대 학과도 본다', toNear, 'text wide') : '') +
      (s.pledges || s.broken
        ? K.small(
            T(
              !s.broken
                ? '그동안 {아이}이/가 하자는 대로 보낸 계절이 {들음}번이에요.'
                : s.pledges
                  ? '그동안 {아이}이/가 하자는 대로 보낸 계절이 {들음}번이에요. 넣어 준다던 원서를 뺀 적도 {어김}번 있어요.'
                  : '그동안 {아이}한테 넣어 준다던 원서를 {어김}번 뺐어요.',
              { 들음: s.pledges, 어김: s.broken },
            ),
          )
        : ''),
  )

  function end(target, junior = null) {
    s.junior = junior
    if (junior) s.registered = null
    const list = roads()
    if (!list.length || item?.kind !== 'end') return leave(target)
    Object.assign(item, { roads: list, opened: [], target })
    render()
  }
  // 고3 때 회사에 뽑힌 아이의 마지막 밤. 수능도 원서도 없었으니 대학 얘기 대신 첫 출근 준비를 한다.
  function firstDay() {
    show(
      K.mood(item, { place: 'kitchenNight', who: 'me', face: 'home', tone: 'smile' }),
      T('{이름}'),
      T('고3 9월부터 실습으로 다니던 회사와 졸업하고 나서 정직원 계약서를 새로 썼다. 내일이 정직원으로 처음 나가는 날이다. {아이}은/는 늘 가던 데라 똑같다고 하면서도 알람을 세 개나 맞춰 놨다.'),
      '',
      K.stay(item),
    )
    K.music('winter')
    write(
      K.head('2월의 마지막 밤', '정직원으로 처음 출근하기 전날') +
        K.visit() +
        '<div class="ad-letter"><small>근로 계약서</small><b>' +
        T('{이름} 사원') +
        '</b><span>3월 2일부터 정직원으로 일해요.<br>월급은 230만 원쯤이에요.</span><em>정직원</em></div>' +
        K.small('3년 넘게 일하면 수능을 안 보고 들어가는 대학 전형이 있어요. 대학은 그때 가도 돼요. 게임은 이 장면에서 끝나요.') +
        K.words(
          item,
          'firstday',
          [
            {
              say: '“힘들면 언제든지 말해”',
              fx: '신뢰+4 스트레스-3',
              then: '{아이}은/는 알았다고 하더니 “진짜 말한다?” 하고 한 번 더 물었다. 실습 첫 주에 날마다 늦게 끝나고도 “그냥 했어”라고만 하던 애라서, 그 말을 들으니 마음이 좀 놓였다.',
            },
            {
              say: '“월급은 네가 알아서 써”',
              fx: '스스로+4 의욕+3',
              then: '{아이}이/가 벌써 적어 둔 게 있다면서 수첩을 보여 줬다. 적금, 점심값, 버스비가 있고 맨 밑에 대학 등록금이라고 적혀 있다. 나중에 대학에 가 볼 생각이 있는 줄은 몰랐다.',
            },
            {
              say: '“첫날인데 도시락 싸 줄까?”',
              fx: '신뢰+3 체력-2',
              then: '회사 식당 밥이 맛있어서 괜찮다고 한다. 그래도 과일을 깎아서 통에 담아 놨더니, {아이}이/가 그걸 가방 맨 위에 넣었다. 학교 다닐 때는 싸 줘도 놓고 가던 애다.',
            },
          ],
          () => btn('아침에 깨워 주기로 하고 불을 끈다', () => leave(-1), 'gold primary wide'),
        ),
    )
  }
  function toNear() {
    item.junior = true
    K.hear('page')
    render()
  }
  function enterJunior(v) {
    ask(
      T('{학과}으로/로 정할까요?', { 학과: v.title }),
      T('{아이}은/는 3월에 입학해요.') + (c ? ' ' + c.school + ' 등록은 취소돼요.' : '') + ' 이렇게 정하면 게임이 끝나요.',
      () => {
        K.hear('stamp')
        end(-1, v)
      },
      '입학한다',
    )
  }
  // 전문대 학과 셋. 넷째 길이 아니라 그냥 봄에 갈 수 있는 학교로 다룬다.
  function near() {
    show(
      { place: 'living', who: 'family', face: 'home', tone: 'smile' },
      T('{이름}'),
      T(
        '“여기는 첫 주부터 실습이래.” {아이}이/가 실습실 사진을 보여 줬다. {짝}도 옆에 와서 같이 들여다봤다.',
      ),
    )
    K.music('winter')
    write(
      K.head('2월 말까지 원서를 받아요', '어느 학과가 좋을까') +
        K.purseBox() +
        (juniors.every((v) => offerCosts(s, v).local)
          ? K.small(K.count[juniors.length] + ' 곳 모두 집에서 다녀요.')
          : '') +
        (K.phone()
          ? K.deck(
              item,
              'junior',
              juniors.map((v) => ({
                html:
                  '<span class="ad-bt"><i>' +
                  (v.field === mainTrack(s) ? '<i class="ad-like">♥</i>' + T('{아이}이/가 관심 있는 쪽') : '전문대') +
                  '</i><em class="even">' +
                  v.years +
                  '년 과정</em></span><b class="ad-bn">' +
                  v.school +
                  ' <span>' +
                  v.major +
                  '</span></b><span class="ad-why">' +
                  T(v.line) +
                  '</span><span class="ad-meta">' +
                  K.costLine(v) +
                  '</span>' +
                  K.leftLine(v),
                cls: 'even',
                run: () => enterJunior(v),
              })),
              { go: '이 학과로 정한다', other: '다른 학과 보기' },
            )
          : stack(
          juniors
            .map((v) =>
              btn(
                '<span class="ad-top"><b>' +
                  (v.field === mainTrack(s) ? '<i class="ad-like" title="아이가 관심 있는 쪽">♥</i>' : '') +
                  v.title +
                  '</b><em class="even">' +
                  v.years +
                  '년 과정</em></span><span class="ad-why">' +
                  T(v.line) +
                  '</span> <span class="ad-meta">' +
                  K.costLine(v) +
                  '</span>' +
                  K.leftLine(v),
                () => enterJunior(v),
                'ad-card even',
              ),
            )
            .join(''),
        )) +
        btn(
          '다른 길도 다시 본다',
          () => {
            item.junior = false
            render()
          },
          'pale wide',
        ),
    )
  }
  function leave(target) {
    if (!enroll(s, target)) return
    K.hear('jingle')
    render()
  }
  // 안 가 본 길을 셋까지 고른다. 그때 낸 셈 치고 같은 규칙으로 돌려 보고, 면접과 글은 보통만큼 봤다고 친다.
  function roads() {
    const flags = {
      ...s.flags,
      finalists: null,
      forgone: undefined,
      interview: 0,
      essay: 0,
      audition: 0,
      winterInterview: undefined,
    }
    const run = (v, regular) => {
      const score = s.scoreFreeze?.[v] ?? s.flags.autumn?.[v]
      const then = { flags, picks: [v], regular: [v], winterFreeze: null }
      // 수시 발표는 12월이라 두 달 앞으로 돌린다.
      return evaluateOffers(
        {
          ...s,
          ...then,
          turn: s.turn - (regular ? 0 : 2),
          scoreFreeze: score == null ? null : { [v]: score },
        },
        regular,
      )[0]
    }
    const list = []
    const add = (why, v, regular, to) => {
      if (!colleges[v] || (regular && !s.sat) || s.offers.includes(v) || list.some((r) => r.id === v)) return
      const r = run(v, regular)
      const state = r.win ? 'win' : r.call ? 'call' : r.wait ? 'wait' : 'fail'
      list.push({
        why,
        id: v,
        regular,
        to,
        state,
        cut: r.cut,
        score: r.score,
        why1: /1단계/.test(r.result),
        rush: r.rush,
        short: /학점/.test(r.result),
      })
    }
    const sent = (regular) => (regular ? s.regular : s.picks)
    const best = (regular) =>
      colleges
        .filter(
          (v) => !sent(regular).includes(v.id) && !eligibility(s, v) && (regular || !canApply(s, v.id, [])),
        )
        .filter((v) => run(v.id, regular).win)
        .sort((a, b) => b.cut - a.cut)[0]
    const late = s.flags.missedMail
    if (late?.year === year(s)) add('missed', late.id, late.regular)
    for (const v of s.flags.swaps || [])
      if (v.year === year(s) && !sent(v.regular).includes(v.from)) add('swap', v.from, v.regular, v.to)
    for (const v of s.conversations || [])
      if (v.year === year(s) && v.resolved && !v.sent) add('wish', v.id, v.regular)
    add('forgone', s.flags.forgone, false)
    if (!s.offers.length) add('free', best(false)?.id, false)
    if (!s.offers.length && s.sat && s.regular.length) add('late', best(true)?.id, true)
    if (c && s.admission === '수시' && s.sat) {
      const v = best(true)
      if (v && v.cut > c.cut + 1) add('taken', v.id, true)
    }
    return list.slice(0, 3)
  }
  // 올해 합격선과 우리를 나란히 적고, 숫자만 봐서는 반대로 보이는 곳에는 까닭을 붙인다.
  function roadLine(r) {
    const { c, hands, last, now, ours, why } = lineCard(s, r, r.regular),
      was = (word) => word + particle(word, '이었어요/였어요'),
      // 정시 백분위는 대학마다 중요하게 보는 과목이 달라 수능 성적표의 숫자와 어긋난다.
      other = r.regular && !!s.sat && !ours.endsWith(' ' + Math.round(pctNow(s.sat)))
    if (hands) return `작년 합격자 내신은 ${last}, 우리는 ${was(ours)}. ${c.kind === '논술' ? '논술 시험을' : '실기를'} 보통만큼 봤다고 치고 셈했어요.`
    return `올해 합격선은 ${r.regular ? '' : '내신 '}${now}, 우리${now === ours ? '도' : '는'} ${other ? '이 대학 계산으로 ' : ''}${was(ours.replace('백분위 ', ''))}.` + (why ? ' ' + why + '.' : '')
  }
  // 열어 볼지 말지는 부모 마음이다. 안 열어도 이야기는 그대로 간다.
  function look() {
    const L = admitLines.roads,
      now = item.roads[item.opened.at(-1)],
      far = on(s, 'separate')
    const names = (r) => ({
      번: Math.max(1, Math.ceil((r.cut - r.score) * 5)),
      값: r.regular ? 4 : 5,
      때: r.regular ? '1월' : '9월',
      새곳: colleges[r.to]?.title || '',
    })
    show(
      {
        place: 'kitchenNight',
        who: far ? 'meOnly' : 'couple',
        tone: !now
          ? 'listen'
          : /win|call/.test(now.state)
            ? 'awkward'
            : now.why === 'swap'
              ? 'smile'
              : 'listen',
      },
      T('{짝}'),
      now ? T(L[now.why][now.state], names(now)) : T(far ? L.far : L.open),
      '',
      K.stay(item),
    )
    K.music('night')
    write(
      K.head('2월 마지막 밤', '그때 다르게 했으면') +
        stack(
          item.roads
            .map((r, i) => {
              const open = item.opened.includes(i)
              const seal =
                r.state === 'call'
                  ? '추가 합격'
                  : r.state === 'wait'
                    ? '예비 ' + names(r).번 + '번'
                    : K.seal[r.state]
              const how =
                r.state === 'call'
                  ? '예비 ' + names(r).번 + '번까지 전화가 왔을 거예요.'
                  : r.state === 'wait'
                    ? '전화는 그 앞 번호에서 끝났을 거예요.'
                    : r.why1
                      ? '면접 명단에 못 들었을 거예요.'
                      : r.state === 'fail' && !r.regular && s.sat && !gate(colleges[r.id], s.sat)
                        ? '수능 최저를 못 맞췄어요.'
                        : r.short
                          ? '졸업에 필요한 학점이 모자랐어요.'
                          : roadLine(r)
              const top = '<span class="ad-top"><b>' + colleges[r.id].title + '</b>'
              const why = '<span class="ad-why">' + T(L.why[r.why], names(r)) + '</span>'
              if (open)
                return (
                  '<div class="ad-card ad-road ' +
                  r.state +
                  (item.opened.at(-1) === i ? ' fresh' : '') +
                  '">' +
                  top +
                  '<em>' +
                  seal +
                  '</em></span>' +
                  why +
                  ' <span class="ad-meta">' +
                  how +
                  '</span></div>'
                )
              return btn(
                top + '<em class="ad-open">열어 본다</em></span>' + why,
                () => {
                  if (item.opened.includes(i)) return
                  item.opened.push(i)
                  item.still = true
                  K.hear('page')
                  render()
                },
                'ad-card ad-road',
              )
            })
            .join(''),
        ) +
        K.foot(
          btn(
            item.opened.length ? '봉투를 넣어 둔다' : '안 열고 넣어 둔다',
            () => leave(item.target),
            'gold primary wide',
          ),
        ),
    )
  }
}
// 재수. 고등학교 성적은 그대로 두고 수능과 원서를 다시 한다.
function retakeView(item = s.queue[0]) {
  const K = admitKit,
    T = K.T
  show(
    { place: 'kitchenNight', who: 'family', face: 'focus', tone: 'listen' },
    T('{이름}'),
    T(
      '“친구들은 다음 주에 입학식이래. 나는 뭐부터 하면 돼?” {짝}이/가 계산기를 꺼내서 3월부터 11월까지 학원비를 더해 봤다. 생각보다 훨씬 큰돈이라 둘 다 놀랐다.',
    ),
    '',
    K.stay(item),
  )
  K.music('winter')
  // 수능까지 아홉 달을 미리 살아 본다. 월급을 받아도 달마다 얼마가 비는지, 은행이 그만큼 빌려주는지 본다.
  const outlook = (mode) => {
    const trial = JSON.parse(JSON.stringify(s))
    startRetake(trial, mode)
    const net = Math.round(monthMoney(trial, true).net),
      short = Math.max(0, -net)
    return {
      short,
      // 통장에 남은 돈으로 버티는 달 수
      months: short ? Math.min(9, Math.floor(Math.max(0, s.현금) / short)) : 9,
      blocked: short > 0 && s.현금 - short * 9 < -overdraft(s),
    }
  }
  const card = ({ title, fee, info }, mode, deck) => {
    const total = fee * 9,
      { short, months, blocked } = fee ? outlook(mode) : { short: 0, months: 9 }
    const need =
      s.현금 < 0
        ? '살림 통장이 마이너스 ' +
          K.won(-s.현금) +
          '이에요. ' +
          (short
            ? '달마다 ' + K.won(short) + '씩 더 빌려야 해요.'
            : '달마다 내는 돈은 월급으로 맞출 수 있어요.')
        : months >= 9
          ? '월급이랑 살림 통장에 있는 돈으로 낼 수 있어요.'
          : months
            ? K.count[months] +
              ' 달은 살림 통장에 있는 돈으로 버텨요. 그다음부터는 달마다 ' +
              K.won(short) +
              '씩 빌려야 해요.'
            : '첫 달부터 ' + K.won(short) + '씩 빌려야 해요.'
    const sum = fee ? '아홉 달에 ' + K.won(total) + '이에요. ' + (blocked ? '은행에서 그만큼은 안 빌려준대요.' : need) : '',
      cls = !fee ? 'safe' : months >= 9 ? 'even' : 'bold'
    const pick = () =>
      ask(
        `‘${title}’${particle(title, '으로/로')} 정할까요?`,
        (s.registered != null ? '지금 등록해 둔 대학은 포기해요. ' : '') +
          '3월부터 재수를 시작해요. ' +
          (!fee
            ? '학원비는 안 들어요. 대신 하루 종일 집에 같이 있어요.'
            : '학원비가 달마다 ' + K.won(fee) + '씩 나가요. ' + (months < 9 || s.현금 < 0 ? need + ' 그래도 할까요?' : '')),
        () => {
          startRetake(s, mode)
          issueMonth(s)
          render()
        },
        '재수를 시작한다',
      )
    // 휴대폰에서는 한 곳씩 넘겨 본다.
    if (deck)
      return {
        html:
          '<span class="ad-bt"><i>' + (fee ? '한 달에' : '학원비') + '</i><em class="' + cls + '">' + (fee ? K.won(fee) : '없음') + '</em></span><b class="ad-bn">' + title + '</b><span class="ad-topic">' + info + '</span>' + (sum ? '<span class="ad-why' + (blocked ? ' no' : '') + '">' + sum + '</span>' : ''),
        cls,
        run: pick,
        off: blocked ? '돈을 못 빌려요' : '',
      }
    return btn(
      '<span class="ad-top"><b>' +
        title +
        '</b><em class="' +
        cls +
        '">' +
        (fee ? '한 달 ' + K.won(fee) : '학원비 없음') +
        '</em></span><span class="ad-why">' +
        info +
        '</span> ' +
        (sum ? '<span class="ad-meta">' + sum + '</span>' : ''),
      pick,
      'ad-card ' + cls,
      blocked,
    )
  }
  write(
    K.head('고등학교 성적은 그대로, 수능과 원서만 다시', '어디에서 공부할까') +
      K.small(
        (s.현금 < 0 ? '' : '살림 통장에 ' + K.won(s.현금) + ' 있어요. 학원비는 여기서 나가요. ') +
          (s.대학통장 >= 10 ? '대학 통장 ' + K.won(s.대학통장) + '은 내년 등록금으로 남겨 둬요.' : ''),
      ) +
      (K.phone()
        ? K.deck(item, 'retake', repeatOptions.map((v, i) => card(v, i, true)), { go: '여기에서 한다' })
        : '<div class="ad-cram">' + stack(repeatOptions.map((v, i) => card(v, i)).join('')) + '</div>') +
      btn('다시 생각해 본다', () => done('end'), 'pale wide'),
  )
}
// 결말의 글과 그림은 endings.js 가 만든다. 이 이름은 game.js 가 부른다.
function endingView(part) {
  return finaleView(part)
}
function examples() {
  modal(
    '다른 집은 어떻게 됐을까',
    '<p class="small">같은 아이로 시작해도 이렇게 달라져요. 예시로 지어낸 집이라 앨범에는 남지 않아요.</p>' +
      stack(
        exampleLetters
          .map(([name, text], i) =>
            btn(
              '<b>' + name + '</b><small>' + text + '</small>',
              () => {
                preview = true
                view = 'game'
                s = exampleFamily(setup, i)
                setClose()
                render()
              },
              'option',
            ),
          )
          .join(''),
      ),
  )
}
