'use strict'
// 이야기 중간에 잠깐 손을 쓰는 놀이들. 한 판 20~40초.
// 효과는 여기서 바로 주지 않는다. 결과 화면(receiptView)이 뜰 때 한 번만 들어간다.
function award(title, body, fx, scene, next = null, keep = false) {
  const head = tell(s, title),
    text = tell(s, body)
  miniRun = null
  if (typeof seasonTune === 'function') miniKit.song(seasonTune(s))
  // 끝난 놀이판의 단추가 남아 두 번 눌리지 않게 먼저 지운다.
  write('')
  // 앨범 사진에 그날 그 얼굴이 서도록 누가 있었는지도 남긴다.
  Object.assign(note(s, head, text, scene.place, keep), { who: scene.who, face: scene.face })
  complete(head, text, fx, scene, next, false)
}
// 다른 탭으로 가거나 수첩을 읽는 동안은 놀이 시계도 멈춘다.
function miniClock() {
  let pausedAt = null,
    skipped = 0
  function sync() {
    const hide = document.hidden || $('pop').open
    if (hide && pausedAt === null) pausedAt = performance.now()
    else if (!hide && pausedAt !== null) {
      skipped += performance.now() - pausedAt
      pausedAt = null
    }
  }
  return {
    sync,
    now: () => {
      sync()
      return (pausedAt ?? performance.now()) - skipped
    },
  }
}
document.addEventListener('visibilitychange', () => miniRun?.clock?.sync())
document.getElementById('pop').addEventListener('close', () => miniRun?.clock?.sync())
// 놀이마다 쓰는 도구. 다른 파일과 이름이 겹치지 않게 한 묶음으로 둔다.
const miniKit = (() => {
  const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const t = (text) => tell(s, text)
  const el = (key) => document.querySelector('#paper [data-m="' + key + '"]')
  const sfx = (name) => typeof Sound !== 'undefined' && Sound.sfx(name)
  // 놀이 동안만 트는 음악. 끝나면 award 가 계절 음악으로 돌려놓는다.
  const song = (name) => typeof tune === 'function' && tune(name)
  // 고르기 전에 무엇이 움직일지 보여 준다. 이야기의 선택지와 같은 표를 쓴다.
  const tips = (fx) =>
    typeof effectChips === 'function' && typeof chipRow === 'function' ? chipRow(effectChips(s, fx)) : ''
  // 놀이 화면은 그림도 종이도 창 높이에 맞춰 키운다. 표시는 다음 화면이 열릴 때 resetView 가 지운다.
  const wide = matchMedia('(min-width: 811px)')
  function grow() {
    const book = $('book'),
      paper = $('paper')
    if (book.dataset.mood !== 'mini') return
    book.style.setProperty('--mini-top', $('shell').offsetTop + 'px')
    paper.style.setProperty('--mini-size', 1)
    if (wide.matches) {
      const room = innerHeight / (+getComputedStyle(book).zoom || 1) - $('shell').offsetTop - 24,
        full = paper.offsetHeight,
        size = Math.floor(limit((room - 58) / (full - 58), 0.86, 1.22) * 50) / 50
      paper.style.setProperty('--mini-size', size)
    } else if (view === 'race') {
      // 휴대폰에서 놀이판이 화면 밖으로 밀리면 판 머리까지 올려 준다.
      const box = paper.getBoundingClientRect()
      if (box.bottom > innerHeight) scrollTo(0, scrollY + Math.min(box.top - 8, box.bottom - innerHeight + 8))
    }
  }
  new MutationObserver(grow).observe(document.getElementById('paper'), { childList: true })
  // 놀이 끝에 나온 ‘다음’ 단추가 휴대폰 화면 아래로 밀리면 거기까지 올려 준다. 안 보이면 멈춘 줄 안다.
  new MutationObserver((list) => {
    if (wide.matches || view !== 'race') return
    const box = list.find((m) => ['act', 'answer'].includes(m.target.dataset?.m))?.target.getBoundingClientRect(),
      over = box ? Math.min(box.top - 8, box.bottom - innerHeight + 12) : 0
    if (over > 1) scrollBy({ top: over, behavior: quiet() ? 'auto' : 'smooth' })
  }).observe(document.getElementById('paper'), { childList: true, subtree: true })
  addEventListener('resize', grow)
  function scenery(scene, name, line, opts) {
    show(scene, t(name), t(line), '', opts)
    $('book').dataset.mood = 'mini'
  }
  const talk = (scene, name, line) => scenery(scene, name, line)
  // 놀이 앞의 한 장: 누가 뭐라고 했는지, 규칙 한 문장, 시작하는 방법.
  function intro(o) {
    miniRun = null
    talk(o.scene, o.name, o.line)
    const slow = o.slow
      ? btn('천천히 하기<small>' + (o.slowNote || '시간 제한이 없어요') + '</small>', o.slow, 'mint')
      : ''
    write(
      header(t(o.tag), t(o.title)) +
        '<p class="mini-rule">' +
        t(o.rule) +
        '</p>' +
        (o.art || '') +
        (o.picks || btn(t(o.start), o.go, 'gold primary wide')) +
        '<div class="mini-pair mini-other">' +
        slow +
        btn(t(o.skip), o.pass, slow ? 'pale' : 'pale wide') +
        '</div>'
    )
  }
  // 놀이판. 좁은 화면에서는 그림을 접어 한눈에 들어오게 한다.
  function play(scene, name, line) {
    scenery(scene, name, line, { view: 'race' })
    miniRun = { clock: miniClock() }
  }
  function loop(step, key) {
    const clock = miniClock(),
      run = { clock, key }
    let last = clock.now()
    miniRun = run
    const tick = () => {
      if (miniRun !== run || view !== 'race') return
      const now = clock.now(),
        dt = Math.min(70, now - last)
      last = now
      if (dt > 0) step(dt)
      if (miniRun === run) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    return run
  }
  // 놀이를 그만두거나 다른 화면으로 가면 뒤늦게 터지지 않는다. 수첩을 읽는 동안은 같이 기다린다.
  function after(ms, fn) {
    const run = miniRun,
      clock = run?.clock || miniClock(),
      end = clock.now() + ms
    const check = () => {
      if (miniRun !== run || view !== 'race') return
      const rest = end - clock.now()
      if (rest > 0) setTimeout(check, Math.max(30, rest))
      else fn()
    }
    setTimeout(check, ms)
  }
  function pop(key, text, kind = '') {
    const box = typeof key === 'string' ? el(key) : key
    if (!box) return
    const bit = document.createElement('span')
    bit.className = 'mini-pop ' + kind
    bit.textContent = text
    bit.setAttribute('aria-hidden', 'true')
    box.append(bit)
    setTimeout(() => bit.remove(), 950)
  }
  function flash(key, cls, ms = 380) {
    const box = typeof key === 'string' ? el(key) : key
    if (!box) return
    box.classList.remove(cls)
    void box.offsetWidth
    box.classList.add(cls)
    setTimeout(() => box.classList.remove(cls), ms)
  }
  function shake(key) {
    flash(key, 'mini-shake')
    if (!quiet()) navigator.vibrate?.(35)
  }
  // 누르고 있는 동안만 켜지는 단추. 손가락이 밖으로 미끄러져도 놓친 것으로 치지 않는다.
  function hold(key, on, off) {
    const box = el(key)
    box.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      box.setPointerCapture?.(e.pointerId)
      on()
    })
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, off)
    box.addEventListener('contextmenu', (e) => e.preventDefault())
  }
  // 글자로 그린 작은 도트 그림. 한 글자가 한 칸이다.
  function sprite(rows, colors, cls = '', label = '') {
    const w = Math.max(...rows.map((r) => r.length))
    let dots = ''
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; ) {
        const c = r[x]
        let n = 1
        while (r[x + n] === c) n++
        if (colors[c]) dots += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${colors[c]}"/>`
        x += n
      }
    })
    return (
      `<svg class="mini-dot ${cls}" viewBox="0 0 ${w} ${rows.length}"` +
      ` shape-rendering="crispEdges" ` +
      (label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"') +
      `>${dots}</svg>`
    )
  }
  // 아이 얼굴. [표정, 자세]. bow 는 고개를 숙여 앞머리만 보이고, speak 는 말하는 동안 까딱인다.
  // 속 얘기를 하는 중이라, 고개를 들어도(up) 웃지 않는다.
  const poses = {
    up: ['quiet'],
    down: ['quiet', 'bow'],
    read: ['focus', 'bow'],
    talk: ['home', 'speak'],
    think: ['focus'],
    uneasy: ['uneasy'],
    sulky: ['sulky'],
    giggle: ['giggle'],
    cheer: ['cheer'],
  }
  function bust(pose = 'up') {
    const [face, how = ''] = poses[pose]
    return (
      '<span class="mini-mug ' +
      how +
      '">' +
      (typeof avatar === 'function' ? avatar(s, 'child', face, 214) : '') +
      '</span>'
    )
  }
  // 손에 드는 작은 가방의 무늬
  const weaves = {
    check: ['.1..1.', '121212', '212121', '121212', '212121', '121212'],
    line: ['.1..1.', '111111', '222222', '111111', '222222', '111111'],
    heart: ['.1..1.', '121121', '222222', '122221', '112211', '111111'],
    plain: ['.1..1.', '111111', '111111', '111111', '111111', '111111'],
  }
  // 까만 롱패딩을 입은 수험생. back 이면 뒷모습이고, 가방이 없으면 어른이다.
  function kid(bag, look, back = false, cls = '') {
    const face = back
      ? ['..hhhhhhhh..', '..hhhhhhhh..', '...hhhhhh...']
      : ['..hhffffhh..', '..hfeffefh..', '...ffffff...']
    const body = [
      '...hhhhhh...',
      '..hhhhhhhh..',
      ...face,
      '..cccccccc..',
      '.pppppppppp.',
      'pPPPPPPPPPPp',
      'pppppppppppp',
      'pPPPPPPPPPPp',
      'ffpppppppppp',
      '.PPPPPPPPP..',
      '.ppppppppp..',
      '.PPPPPPPPP..',
      '..ppppppp...',
      '...tt..tt...',
      '...tt..tt...',
      '..www..www..',
    ]
    const hands = bag && weaves[bag[1]]
    const rows = body.map((r, y) =>
      hands && y >= 10 && y < 16 ? r.slice(0, 10) + hands[y - 10] : r + '....'
    )
    return sprite(
      rows,
      {
        h: look.hair,
        f: '#f3c9a5',
        e: '#33283c',
        c: look.scarf,
        p: look.coat || '#2a2733',
        P: look.fold || '#403b4d',
        t: '#55506a',
        w: '#efe9dd',
        1: bag?.[2],
        2: bag?.[3],
      },
      cls
    )
  }
  const mix = (list, key) =>
    list
      .map((v, i) => [roll(s, key + '/' + i), v])
      .sort((a, b) => a[0] - b[0])
      .map((v) => v[1])
  const keyHint = (text) => '<p class="mini-hint">' + text + '</p>'
  const bar = '<div class="mini-bar"><i data-m="bar"></i></div>'
  const drain = (ratio) => {
    const b = el('bar')
    if (!b) return
    b.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ratio)) + ')'
    b.className = ratio < 0.3 ? 'low' : ''
  }
  const sir = () => (s.family.mom ? '어머님' : '아버님')
  return {
    quiet,
    t,
    el,
    sfx,
    song,
    tips,
    talk,
    intro,
    play,
    loop,
    after,
    pop,
    flash,
    shake,
    hold,
    sprite,
    bust,
    kid,
    weaves,
    mix,
    keyHint,
    bar,
    drain,
    sir,
  }
})()
// 놀이 중에만 받는 글쇠. 다른 단추에 초점이 있으면 그 단추가 먼저다.
for (const type of ['keydown', 'keyup'])
  document.addEventListener(type, (e) => {
    if (!miniRun?.key || view !== 'race' || $('pop').open || e.altKey || e.metaKey || e.ctrlKey) return
    if (!['1', '2', '3', '4', 'Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    const focus = document.activeElement?.closest?.('button, a, input, select, summary')
    if ((e.key === 'Enter' || e.key === ' ') && focus && !focus.dataset.m) return
    e.preventDefault()
    if (!e.repeat) miniRun.key(e.key, type === 'keydown')
  })
// 현강 접수. 10시 정각에 한 번, 기다리는 동안은 참기, 들어가면 빨리.
// 마흔 자리가 눈앞에서 하나씩 찬다. 신청서 앞을 막는 것은 해마다 다르다.
function rushView(item = {}) {
  const { t, el, sfx, song, tips, talk, intro, play, loop, after, pop, flash, shake, mix, keyHint, sir } = miniKit
  const dorm = s.repeatMode === 3 && s.turn % 12 < 10,
    again10 = year(s) > 9
  // 같은 접수를 해마다 하므로 아이 말도, 옆 사람 말도, 결과도 해마다 다르다. 고1, 고2, 고3, 재수, 기숙 차례다.
  const nth = dorm ? 4 : limit(year(s) - 7, 0, 3),
    by = (...list) => list[Math.min(nth, list.length - 1)]
  // 국어, 수학, 영어 가운데 가장 뒤처진 과목의 반을 찾는다.
  const weak = [1, 0, 2].sort((a, b) => s[skills[a]] - s[skills[b]])[0],
    seat = 'live:' + weak,
    what = dorm ? '주말 특강' : '주말 ' + skills[weak] + ' 현강'
  // 재수하는 해에는 옆집 아이도 단짝도 벌써 대학에 갔을 수 있다.
  const rival = again10 ? '재수생 학부모방' : '{이웃} 엄마',
    gone = s.seen['f-culinary'] != null,
    pal = by('{친구}', '{친구}', gone ? '같은 반 친구' : '{친구}', '같이 재수하는 친구', '같은 방 친구')
  // 기숙 학원 일은 최 실장이 아니라 그 학원 상담실이 받는다.
  const clerk = dorm ? '기숙 학원 상담실' : '최 실장',
    desk = dorm ? 'meOnly' : 'choi',
    first = dorm ? '지난달에 듣던 학생' : '재원생'
  const scene = dorm
    ? { place: 'bootcamp', who: 'child', face: 'uneasy', alarm: 'phone' }
    : // 신청은 아침 열 시다. 노트북 그림은 밤이라 쓰지 않는다.
      { place: 'desk', who: 'me', face: 'uneasy', light: 'day', alarm: 'academy' }
  // 자리를 잡으면 시간표의 어느 날이 바뀔지 먼저 보고, 그 요일 반을 찾게 한다.
  const seatDay = () => {
    if (dorm || typeof changeBoard !== 'function' || s.board.includes(seat)) return -1
    const copy = structuredClone(s)
    copy.flags.classUntil = s.turn + 5
    changeBoard(copy, '+' + seat)
    return copy.board.findIndex((k, i) => k === seat && s.board[i] !== k)
  }
  const day = seatDay(),
    [mine, other] = day === 6 ? ['일요일', '토요일'] : ['토요일', '일요일'],
    kind = by('오답반', '기출반', '실전반', '오답반'),
    // 대기 2번이 밀려나는 자리
    slid = by(14, 11, 17, 23, 14),
    goal = mine + ' 오전 ' + kind
  const fee = !dorm && typeof slotCost === 'function' ? slotCost(s, seat) : 0
  const wrong = {
    [mine + ' 오후 ' + kind]: by(
      '오후 반이에요. {친구}이랑/랑 약속 있는 시간이에요.',
      '오후 반이에요. 절반이 잔다는 그 반이에요.',
      '오후 반이에요. 그 시간에는 모의고사를 풀어야 해요.',
      '오후 반이에요. 작년 같은 반 애가 조교예요.',
      '오후 반이에요. 그때는 빨래하는 시간이에요.'
    ),
    [other + ' 오전 ' + kind]:
      other +
      ' 반이에요. ' +
      by(
        '그날은 늦잠 자는 날이에요.',
        '그날은 {친구}이/가 자고 가는 날이에요.',
        '그날은 밀린 과목을 하는 날이에요.',
        '그날 하루는 푹 쉬기로 했어요.',
        '그날은 집에 전화하는 날이에요.'
      ),
    [mine + ' 오전 개념반']:
      '개념반이에요. ' +
      by(
        '중3 겨울방학에 들은 수업이에요.',
        '작년에 들은 수업이에요.',
        '고3 8월에 듣기에는 늦었어요.',
        '작년에 두 번 들은 수업이에요.'
      ),
  }
  // 왜 오전이어야 하는지. 접수 화면에서는 같은 말을 또 하지 않는다.
  const why =
    (s.area === 5 ? '첫차 타면 돼. ' : '') +
    by(
      '오후는 안 돼, {친구}이랑/랑 약속 있어.',
      '오후 반은 절반이 잔대.',
      '오후에는 모의고사 풀어야 돼.',
      '오후 반은 작년 우리 반 애가 조교래.'
    )
  const classes = mix([goal, ...Object.keys(wrong)], 'rushRow')
  // 신청서 앞을 막는 것: 고1 환불 규정, 고2 보안 글자, 고3 광고 창, 재수 때는 둘 다.
  const traps = [['rules'], ['letters'], ['ads'], ['ads', 'letters']][limit(year(s) - 7, 0, 3)]
  const pictures = mix(
    [
      ['오답', '오담', '요답', '모답'],
      ['특강', '툭강', '특깅', '특광'],
      ['기출', '기줄', '기춤', '개출'],
      ['주말', '주밀', '추말', '주발'],
    ],
    'letters'
  )
  const ads = [
    ['수시 설명회 안내', '선착순 300명, 자리에 물도 드려요', '일정 자세히 보기'],
    ['친구를 데려오세요', '친구 한 명에 문제집 한 권!', '친구 데려오기'],
    ['오늘만 이 가격', '작년에도 오늘만이었어요', '지금 바로 결제하기'],
  ]
  const openFor = 12500,
    // 자리는 앞줄부터 차례로 차지 않는다.
    order = mix(
      Array.from({ length: 40 }, (_, i) => i),
      'seat'
    )
  let time = -6400,
    stage = 'wait',
    slow = false,
    busy = 0,
    queue = 0,
    waited = 0,
    lead = -1,
    agreed = false,
    chances = 3,
    lastSecond = null,
    full = 0,
    trap = 0,
    ad = 0,
    round = 0,
    turnedAt = 0,
    chatAt = 0,
    over = false
  const told = new Set()
  const left = () =>
    slow ? chances : time < 0 ? 40 : Math.ceil(40 * Math.max(0, 1 - time / openFor) ** 1.25)
  const crowd = () => (1204 + Math.max(0, Math.floor((time + 6400) / 160)) * 13).toLocaleString('ko-KR')
  const clockText = () => {
    const at = 36000 + Math.floor(time / 1000)
    return [Math.floor(at / 3600), Math.floor(at / 60) % 60, at % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':')
  }
  // 옆에서 거드는 사람과 약 올리는 사람. 같은 말은 한 번만 한다.
  const chat = (who, text) => {
    const box = el('chat')
    if (!box || told.has(text)) return
    told.add(text)
    chatAt = time
    sfx('chat')
    box.innerHTML = '<b>' + t(who) + '</b><span>' + t(text) + '</span>'
    box.className = 'mini-toast on' + (who === '{짝}' ? ' mate' : '')
    flash(box, 'mini-hit', 260)
  }
  // 떨어져 사는 짝은 옆에서 같이 누르지 않는다.
  const mate = (text) => on(s, 'separate') || chat('{짝}', text)
  const say = (text, bad) => {
    const box = el('say')
    if (!box) return
    box.innerHTML = t(text)
    box.className = 'mini-say' + (bad ? ' bad' : '')
  }
  // 화면이 막 바뀐 순간의 헛손질은 치지 않는다.
  const tap = (fn) => () => {
    if (!over && miniRun?.clock.now() - turnedAt > 180) fn()
  }
  const forms = {
    rules: () =>
      '<p data-m="say" class="mini-say">신청서를 확인해 주세요.</p>' +
      btn(
        (agreed ? '☑' : '☐') + ' 환불 규정을 읽었어요',
        tap(agree),
        'mini-check wide' + (agreed ? ' on' : '')
      ) +
      btn('신청하기', tap(apply), 'gold primary wide'),
    letters: () => {
      const set = pictures[round % pictures.length]
      return (
        '<p data-m="say" class="mini-say">사람이 맞는지 볼게요. 그림과 같은 글자를 눌러요.</p>' +
        '<div class="mini-letters" aria-label="' +
        set[0] +
        '"><i>' +
        [...set[0]].join('</i><i>') +
        '</i></div><div class="mini-pair mini-words">' +
        mix(set, 'word' + round)
          .map((word) =>
            btn(
              word,
              tap(() => read(word === set[0])),
              'gold'
            )
          )
          .join('') +
        '</div>'
      )
    },
    ads: () => {
      const [head, text, bait] = ads[ad] || []
      const form =
        '<p data-m="say" class="mini-say">신청서를 확인해 주세요.</p>' +
        btn('신청하기', tap(next), 'gold primary wide', !!head)
      if (!head) return form
      const cross = btn(
        '✕ 닫기',
        tap(() => shut(true)),
        'mini-cross'
      )
      return (
        form +
        '<div class="mini-ad" data-n="' +
        ad +
        '">' +
        cross +
        '<b>' +
        head +
        '</b><span>' +
        text +
        '</span>' +
        btn(
          bait,
          tap(() => shut(false)),
          'gold wide'
        ) +
        '</div>'
      )
    },
  }
  function page(to) {
    stage = to
    turnedAt = miniRun?.clock.now() ?? 0
    const pages = {
      wait: () =>
        '<h2>' +
        what +
        ' 접수</h2><p data-m="say" class="mini-say">10시 정각에 새로고침을 눌러요. 그 전에는 안 열려요.</p>' +
        '<div class="mini-seat"><small>지금 이 화면을 보는 사람</small><b data-m="crowd">' +
        crowd() +
        '</b></div>' +
        btn('새로고침', tap(refresh), 'gold primary wide mini-tall'),
      busy: () =>
        '<h2>' +
        what +
        ' 접수</h2><div class="mini-spin"><i></i></div>' +
        '<p data-m="say" class="mini-say">불러오는 중이에요.</p>' +
        btn('새로고침', () => {}, 'wide', true),
      queue: () =>
        '<h2>접속한 사람이 많아요</h2><p class="mini-say">' +
        (lead < 3000 ? (lead / 1000).toFixed(2) + '초 만에 눌렀어요. ' : '') +
        '내 앞에</p><div class="mini-count" data-m="count">' +
        queue +
        '명</div><div class="mini-bar"><i data-m="bar"></i></div>' +
        btn('새로고침<small>누르면 맨 뒤로 가요</small>', tap(again), 'pale wide'),
      list: () =>
        '<h2>반을 골라 주세요</h2><p data-m="say" class="mini-say">신청할 반: <b>' +
        goal +
        '</b></p><div class="mini-list">' +
        classes
          .map((name, i) =>
            btn(
              '<span>' + name + '</span><i data-m="seat' + i + '">' + seatText(name, i) + '</i>',
              tap(() => choose(name)),
              'mini-class'
            )
          )
          .join('') +
        '</div>',
      form: () => '<h2>' + goal + '</h2>' + forms[traps[trap]](),
      sure: () =>
        '<h2>신청을 마칠까요?</h2>' +
        '<p data-m="say" class="mini-say">창을 닫으면 처음부터 다시 해야 해요.</p>' +
        btn(
          '신청 마치기',
          tap(() => finish(true)),
          'pale wide'
        ) +
        btn('처음으로', tap(back), 'gold primary wide'),
      seated: () =>
        '<h2>' +
        goal +
        '</h2><div class="mini-paid"><b>신청 완료</b><span>' +
        (41 - Math.max(1, left())) +
        '번째 자리</span></div>',
      closed: () =>
        '<h2>접수가 끝났어요</h2><div class="mini-count">마감</div>' +
        '<p class="mini-say bad">방금 마지막 자리가 나갔어요.</p>',
    }
    el('page').innerHTML = pages[to]()
  }
  const seatText = (name, i) =>
    '남은 자리 ' + (name === goal ? left() : 18 + Math.floor(roll(s, 'seat' + i) * 40))
  // 나간 만큼 자리판을 채운다. 열 자리가 남으면 하나 나갈 때마다 소리가 난다.
  function fill() {
    const rest = left(),
      seats = el('seats')
    if (40 - rest === full) return
    for (; full < 40 - rest; full++) seats.children[order[full]].className = 'off'
    el('left').textContent = rest
    if (slow || rest > 10) return
    el('left').className = 'low'
    seats.classList.add('low')
    if (!over && stage !== 'queue') sfx('tick')
    if (rest) flash('left', 'mini-beat', 260)
    if (rest && !over)
      chat(
        rival,
        by(
          '어머, 벌써 ' + rest + '자리밖에 안 남았네요. 저희는 잡았어요 ㅎㅎ',
          rest + '자리요!! 저희는 결제까지 끝났어요 ㅎㅎ',
          rest + '자리 남았어요!! 저희는 교재도 샀어요 ㅎㅎ',
          rest + '자리래요. 저는 못 들어갔어요. 누구라도 꼭 되세요.'
        )
      )
    told.add('low')
  }
  function lose(text) {
    sfx('bad')
    shake('web')
    if (slow) chances--
    else time += 900
    pop('page', text || (slow ? '자리 하나가 나갔어요' : '-0.9초'), 'bad')
    fill()
    if (slow && !chances) finish(false)
  }
  function refresh() {
    lead = time
    busy = 850
    sfx('tap')
    page('busy')
    if (lead >= 0) pop('page', (lead / 1000).toFixed(2) + '초!', lead < 450 ? 'good' : '')
  }
  function again() {
    queue += 240
    waited = 0
    sfx('bad')
    shake('web')
    pop('page', '+240명', 'bad')
    chat(
      rival,
      by(
        '새로고침 계속 누르면 들어가져요!! 저는 그랬어요 ㅎㅎ',
        '창을 두 개 띄우면 빠르대요!! 저는 하나로 됐지만 ㅎㅎ',
        '휴대폰이 더 빠르대요!! 저희 애가 그러더라고요 ㅎㅎ',
        '그거 누르면 맨 뒤로 가요. 저도 작년에 그랬어요.'
      )
    )
  }
  function choose(name) {
    if (name === goal) {
      sfx('good')
      trap = 0
      ad = 0
      return page('form')
    }
    lose()
    say(wrong[name], true)
    mate(
      name.includes('오후')
        ? '거기 오후잖아!!'
        : name.includes('개념')
          ? '개념 말고 ' + kind.replace('반', '') + '!!'
          : '요일!! 요일!!'
    )
  }
  function next() {
    sfx('tap')
    trap++
    page(trap < traps.length ? 'form' : 'sure')
  }
  function agree() {
    agreed = !agreed
    sfx('tap')
    page('form')
    turnedAt = 0
  }
  function apply() {
    if (agreed) return next()
    sfx('bad')
    shake('web')
    say('환불 규정에 체크해 주세요.', true)
  }
  function read(right) {
    if (right) return next()
    round++
    page('form')
    lose()
    say('그림과 달라요. 다시 볼게요.', true)
    mate('안경 써, 안경')
  }
  function shut(closed) {
    if (closed) {
      ad++
      sfx('pop')
      return page('form')
    }
    lose()
    mate('그걸 왜 눌러!!')
  }
  function back() {
    sfx('bad')
    shake('web')
    agreed = false
    page('list')
    say('처음 화면으로 돌아왔어요. 신청할 반: <b>' + goal + '</b>', true)
    mate('왜 처음으로 가!!')
  }
  function finish(ok) {
    if (over) return
    over = true
    item.out = ok ? 'seat' : 'closed'
    save()
    if (!ok) {
      page('closed')
      sfx('fail')
      shake('web')
      mate(
        by('나는 이제 900명 남았는데…', '내 화면은 아직도 돌고 있어…', '나 이제 로그인했는데…', '괜찮아. 대기 걸면 돼.')
      )
      return after(1500, waiting)
    }
    const rest = left()
    page('seated')
    el('seats').children[order[Math.min(39, full)]].className = 'mine'
    sfx('success')
    mate(
      by(
        '됐어???? 나 아직 앞에 1,100명 있어',
        '됐어? 난 아직 빙글빙글 도는데??',
        '됐어?? 나 아직 비밀번호 찾는 중이야',
        '됐어? 진짜지? 창 닫지 마. 사진부터 찍어.'
      )
    )
    after(1500, () => seated(slow ? 0 : rest))
  }
  function start(calm) {
    slow = calm
    play(
      scene,
      dorm ? '전화 메모' : '{이름}',
      dorm
        ? '{아이}이/가 전화로 불러 준 반 이름을 손등에 적어 두었다. ' + goal + '.'
        : '“' +
            goal +
            '이야. ' +
            by(
              '나 손 떨려. {나}이/가 눌러.',
              '나는 못 보겠어. {나}이/가 눌러 줘.',
              '오전! 오전이야!',
              '오후 반 조교가 작년 우리 반 애래. 나 걔한테 선생님이라고 해야 돼.'
            ) +
            '”'
    )
    song('tense')
    write(
      '<div class="mini-web" data-m="web"><div class="mini-url"><i></i><i></i><i></i><span>' +
        (dorm ? '기숙 학원 특강 신청' : '학원 수강 신청') +
        '</span></div><div class="mini-server">' +
        (slow
          ? ''
          : '<small>서버 시각</small><b data-m="clock">' +
            clockText() +
            '</b><span><i data-m="sec"></i></span>') +
        '<div class="mini-seats" data-m="seats" aria-hidden="true">' +
        '<i></i>'.repeat(40) +
        '</div><small>남은 자리</small><b data-m="left">' +
        left() +
        '</b></div><div class="mini-page" data-m="page"></div></div>' +
        '<div class="mini-toast" data-m="chat"></div>' +
        btn('그만두고 나가기', () => over || skip(), 'text wide mini-quit')
    )
    if (slow) {
      page('list')
      return fill()
    }
    page('wait')
    loop(step, (key, down) => {
      if (!down) return
      const press = (sel, n = 0) => el('page').querySelectorAll(sel)[n]?.click()
      if ('1234'.includes(key)) press(stage === 'list' ? '.mini-class' : '.mini-words button', +key - 1)
      else if (['Enter', ' '].includes(key)) {
        if (stage === 'wait') press('button')
        else if (stage === 'form' && traps[trap] === 'rules') press(agreed ? '.gold' : '.mini-check')
        else if (stage === 'form' && traps[trap] === 'ads') press(ads[ad] ? '.mini-cross' : '.gold')
        else if (stage === 'sure') press('.pale')
      }
    })
  }
  function step(dt) {
    if (over) return
    time += dt
    const second = Math.floor(time / 1000)
    el('clock').textContent = clockText()
    el('sec').style.transform = 'scaleX(' + ((((time % 1000) + 1000) % 1000) / 1000).toFixed(3) + ')'
    if (second !== lastSecond) {
      lastSecond = second
      if (second < 0) sfx('tick')
      if (second >= -3 && second < 0) flash('clock', 'mini-beat', 300)
      if (second === 0) {
        sfx('schoolbell')
        el('clock').classList.add('open')
        if (stage === 'wait') say('접수가 시작됐어요. 새로고침을 눌러요!')
      }
      if (second === -4)
        chat(
          rival,
          by(
            '저는 벌써 들어왔는데요? ㅎㅎ',
            '오늘은 노트북 두 대 켜 놨어요 ㅎㅎ',
            '저희는 아홉 시부터 앉아 있었어요 ㅎㅎ',
            '작년에도 눌러 보신 분들, 올해도 힘내요.'
          )
        )
      if (second === -2)
        mate(
          by(
            '나도 옆에서 누를게. 하나, 둘 하면 눌러?',
            '나 오늘은 공유기 옆에 앉았어.',
            '나 아이디가 뭐였지? 빨리.',
            '시계는 내가 볼게. 손만 준비해.'
          )
        )
    }
    fill()
    if (time > 0 && !left()) return finish(false)
    if (time - chatAt > 3600) el('chat').classList.remove('on')
    if (stage === 'busy' && (busy -= dt) <= 0) {
      if (lead < 0) {
        page('wait')
        say(time < 0 ? '조금 빨랐어요. 10시 정각에 다시 눌러요.' : '너무 빨리 눌렀어요. 다시 눌러요!', true)
      } else {
        queue = 40 + Math.floor(lead * 0.24)
        waited = 0
        page('queue')
        mate(
          by(
            '내 앞에 1,204명이래. 이거 많은 거야?',
            '나도 들어왔어. 근데 여기 영어 학원이야.',
            '비밀번호 틀렸대. 우리 집 생일 다 넣어 봤어.',
            '몇 명이야? 말하지 마. 아니, 말해.'
          )
        )
      }
    }
    if (stage === 'queue') {
      waited += dt
      const total = 1100 + Math.min(queue, 900) * 6.5,
        part = Math.min(1, waited / total)
      // 줄은 고르게 줄지 않는다. 뭉텅이로 줄었다가 멈춘다.
      const steps = Math.floor(part * 9) / 9
      const now = Math.max(0, Math.round(queue * (1 - steps) ** 1.4))
      const text = now + '명'
      if (el('count').textContent !== text) {
        el('count').textContent = text
        sfx('tick')
      }
      el('bar').style.transform = 'scaleX(' + part + ')'
      if (part >= 1) {
        sfx('good')
        page('list')
      }
    }
    if (stage === 'wait') el('crowd').textContent = crowd()
    if (stage === 'list') el('seat' + classes.indexOf(goal)).textContent = seatText(goal)
  }
  function seated(rest) {
    song(seasonTune(s))
    const quick = (lead / 1000).toFixed(2) + '초'
    talk(
      { place: dorm ? 'bootcamp' : 'academy', who: 'child', face: 'cheer' },
      '{이름}',
      rest && rest < 6
        ? '“' +
            rest +
            by(
              '자리 남았을 때 들어갔다고? 나 지금 팔에 소름 돋았어.”',
              '자리? 옆에서 봤으면 나 기절했다.”',
              '자리 남았을 때였어? 그 얘기는 수능 끝나고 해 주지.”',
              '자리 남았을 때 들어갔어? 작년에 못 쓴 운이 이제 왔네.”'
            )
        : lead >= 0 && lead < 350
          ? '“' +
            by(
              '됐어? ' + quick + ' 만에 눌렀다고? {나}, 게임하면 나보다 잘하겠다.”',
              quick + '? {나}, 어디서 연습했어?”',
              quick + '? 나 대신 마킹도 좀 해 주면 안 돼?”',
              quick + '? 이제 {나}이/가 나보다 선수네.”'
            )
          : '“' +
            by('됐어? 진짜? ', '나 이제 눈 떠도 돼? ', '진짜 오전 맞지? 화면 찍어서 보내 줘. ', '됐어? 고마워. ') +
            (rest ? rest + '자리 남았을 때 들어간 거야?' : '자리가 있었어?') +
            '”'
    )
    const price = fee ? ' 한 달에 ' + fee + '만 원이에요.' : ''
    write(
      header('접수 끝', mine + ' 오전, 한 자리 잡았어요') +
        '<p class="mini-rule">' +
        (dorm
          ? '등록하면 이번 달 주말마다 오답 특강을 들어요.'
          : '등록하면 ' +
            (nth > 1 ? '수능 때까지 ' : '여섯 달 동안 ') +
            mine +
            '마다 ' +
            skills[weak] +
            ' 현강이 있어요.' +
            price) +
        '</p>' +
        stack(
          btn('등록하고 다닌다' + tips('열정+3 피로+2'), () => join(0), 'gold primary') +
            btn(t('이 자리를 ' + pal + '에게 양보한다') + tips('친구+4 피로-3'), give, 'mint')
        )
    )
  }
  function join(book) {
    if (dorm) s.examPractice += 0.7
    else {
      s.flags.classUntil = s.turn + 5
      s.flags.classSubject = weak
      if (day >= 0) changeBoard(s, '+' + seat)
    }
    award(
      goal,
      (book ? '교재는 세 권이었다. 그중 한 권은 우리 집에도 있는 책이었다. ' : '') +
        by(
          '주말 강의는 아침 7시 40분에 시작이다. 첫날 {아이}이/가 이게 무슨 오전반이냐고 투덜거리면서 나갔다. 데려다주고 온 나도 하루 종일 졸렸다.',
          '앞줄은 먼저 온 사람 차지라고 해서 첫날 아침 7시에 갔더니 줄에 선 사람이 거의 부모였다. 덕분에 {아이}은/는 앞줄에 앉았다. 고생한 보람은 있는데 ' +
            '매주는 못 할 것 같다.',
          '첫 시간부터 시험지를 풀게 했다고 한다. {아이}은/는 반도 못 풀었다면서 풀이 죽어서 왔다. 그래도 다음 날 틀린 걸 다시 풀고 있길래 신청하길 잘했다 싶었다.',
          '{아이}은/는 맨 뒤에 앉았다고 한다. 앞에서 셋째 줄에 작년 같은 반 애가 있었단다. 불편할까 봐 걱정했는데, 쉬는 시간에 둘이 자판기 앞에서 얘기도 했다고 한다.',
          '첫 수업은 아침 7시 40분이었다. 그날 저녁 {아이}이/가 전화해서 주말에도 새벽에 일어난다고 투덜거렸다. 힘들면 빼 달라고 할 줄 알았는데 그 말은 안 했다.'
        ),
      '열정+3 피로+2' + (book ? ' 현금-' + book : ''),
      { place: dorm ? 'bootcamp' : 'liveClass', who: 'child', face: 'sleepy' },
      null,
      true
    )
  }
  function give() {
    award(
      '학원 자리를 친구에게 양보한 날',
      by(
        '전화를 받은 {친구}이/가 소리를 질렀다. 대기 31번이었다고 한다. {아이}은/는 ' + mine + '에 열한 시까지 잤다.',
        '저녁에 {친구} 엄마가 고맙다고 롤케이크를 들고 왔다. {아이}은/는 별일 아니라는 듯이 반을 먹었다. 자리를 준 게 잘한 건지 나는 아직도 좀 아깝다.',
        gone
          ? '{아이}이/가 같은 반 친구한테 전화해서 자리를 넘겨줬다. 저쪽에서 소리를 지르는 게 나한테까지 들렸다. 그렇게 좋아하는 걸 들으니 잘했다 싶었다. 그 ' +
            '주말에 우리는 같이 장을 봤다.'
          : '전화를 받은 {친구}이/가 소리를 지르는 게 나한테까지 들렸다. 그렇게 좋아하는 걸 들으니 잘했다 싶었다. 그 주말에 우리는 같이 장을 봤다.',
        '그 친구는 작년에도 대기였다고 한다. {아이}은/는 걔가 자기보다 더 급하다면서 전화를 끊었다. ' +
          mine +
          '마다 둘이 전화로 답을 맞춘다. 그 애가 학원에서 배운 것까지 {아이}한테 다 알려 준다.',
        '같은 방 친구가 소리를 지르다 사감 선생님께 혼났다. 대기 31번이었다고 한다. {아이}은/는 그 시간에 밀린 빨래를 했다.'
      ),
      '친구+4 피로-3',
      { place: dorm ? 'dorm' : 'living', who: 'child', face: 'giggle' }
    )
  }
  function skip() {
    award(
      '주말 강의는 안 듣기로 했다',
      by(
        '하지 말자고 했더니 {아이}이/가 바로 “그럼 주말에 늦잠 자도 돼?” 했다. 말은 안 해도 많이 피곤했나 보다.',
        '그 대신 주말마다 시험지를 한 벌씩 풀기로 했다. 첫 주말에는 {아이}이/가 푸는 동안 옆에 앉아 있다가 내가 먼저 잤다. 그래도 시간 맞춰 끝까지 풀어 ' +
          '놨길래 안심했다.',
        '첫 주말, {아이}은/는 열한 시까지 잤다. 일어나서는 이게 집에서 하는 ' +
          kind +
          '이라면서 식탁에 문제집을 폈다. 학원비도 굳었으니 떡볶이를 해 줬다.',
        '“주말까지 학원에 있으면 나 일주일 내내 재수생이야.” {아이}이/가 ' +
          mine +
          '은 쉬게 해 달라고 했다. 그날 셋이 냉면을 먹었다. {아이}은/는 집에 오는 길에 문제집을 한 권 샀다.',
        '전화로 이번에는 하지 말자고 했더니 {아이}이/가 그럼 밀린 빨래나 하겠다고 했다. 섭섭한 건지 좋은 건지 목소리만 들어서는 모르겠다.'
      ),
      '자율+2 피로-2',
      { place: dorm ? 'dorm' : 'room', who: 'child', face: 'home' }
    )
  }
  // 대기 번호의 배신. 줄어들던 숫자가 재원생 앞에서 다시 늘어난다.
  function waiting() {
    song(seasonTune(s))
    talk(
      { place: 'academyDesk', who: desk, tone: 'awkward', alarm: 'academy' },
      clerk,
      '“' +
        sir() +
        ', ' +
        by(
          '대기 2번이시면 거의 되신 거예요. 저희가 바로 연락드릴게요.”',
          '이번에도 아슬아슬하셨네요. 대기 2번이세요. 2번까지는 자리가 잘 나세요.”',
          '대기 2번이세요. 8월에는 마음 바꾸시는 분들이 많으세요.”',
          '원래 더 뒤신데 제가 2번에 올려 드렸어요. 어디 가서 말씀하지 마세요.”',
          '대기 2번이시면 거의 되신 거예요. 자리가 나면 {아이}한테 바로 알려 줄게요.”'
        )
    )
    write(
      header('접수 마감', '대기 2번') +
        '<p class="mini-rule">거의 다 왔어요. 어떻게 할까요?</p>' +
        stack(
          btn('순서가 올 때까지 기다린다', line, 'gold primary') +
            btn(clerk + (dorm ? '에' : '에게') + ' 전화해 본다', call, 'option') +
            btn('이번에는 신청을 포기한다' + tips('자율+2 피로-2'), skip, 'pale')
        )
    )
  }
  function line() {
    const lucky = roll(s, 'waiting') < 0.3
    play({ place: 'academyDesk', who: desk, tone: 'call' }, '대기 순서', '화면을 켜 둔 채 저녁을 차렸다.')
    write(
      header('접수 마감', '대기 순서') +
        '<div class="mini-count big" data-m="count">2번</div>' +
        '<p class="mini-say" data-m="say">앞에 한 명 있어요.</p>'
    )
    const turn = (text, line, sound, bad) => {
      el('count').textContent = text
      say(line, bad)
      sfx(sound)
      bad ? shake('count') : flash('count', 'mini-hit', 300)
    }
    after(1500, () => {
      turn('1번', '다음 차례예요!', 'good')
      after(1900, () => {
        if (lucky) turn('0번', '전화가 울려요.', 'phone')
        else turn(slid + '번', first + '이 먼저예요.', 'fail', true)
        after(1700, () => (lucky ? seated(0) : betrayed()))
      })
    })
  }
  function call() {
    talk(
      { place: 'academyDesk', who: desk, tone: 'smile' },
      clerk,
      '“아, 자리가 하나 있긴 하세요. 그런데 교재비가 따로세요. 9만 원이세요.”'
    )
    write(
      header('전화 상담', '자리가 하나 남았대요') +
        '<p class="mini-hint always">' +
        (s.현금 >= 9
          ? '통장에 ' + Math.floor(s.현금).toLocaleString('ko-KR') + '만 원이 있어요.'
          : '통장에 9만 원이 없어요.') +
        '</p>' +
        stack(
          btn(
            '9만 원을 내고 등록한다' + tips('열정+3 피로+2 현금-9'),
            () => join(9),
            'gold primary',
            s.현금 < 9
          ) + btn('“교재는 나중에 사면 안 되나요?”', betrayed, 'option')
        )
    )
  }
  function betrayed() {
    const teacher = skills[weak] + ' 선생님'
    award(
      '대기 ' + slid + '번',
      '“' +
        sir() +
        ', ' +
        first +
        '부터 받다 보니 ' +
        slid +
        '번으로 밀리셨어요. ' +
        by(
          '그래도 희망은 있으세요.” 안 된다는 말을 돌려서 한 거다. {아이}은/는 점심시간에 ' +
            teacher +
            '을 찾아가 모르는 걸 여쭤봤다고 한다.',
          '겨울에 한 반 더 열 수도 있으세요.” 열겠다는 말은 아니었다. {아이}은/는 학교에 남아 ' +
            teacher +
            '한테 물었다. 선생님이 싫은 내색 없이 다 알려 주셨다니 고마웠다.',
          '고3 반은 자리가 잘 안 나세요.” 옆에서 듣던 {아이}이/가 말했다. “됐어. 학교에서 물어볼게.” 이튿날 교무실에 가서 진짜로 물어보고 왔다. 나보다 낫다.',
          '작년에는 연락이 갔던 번호세요.” 올해는 어디를 가나 “작년에는”이라는 말을 듣는다. {아이}은/는 졸업한 학교로 ' +
            teacher +
            '을 찾아갔다. 선생님이 의자부터 빼 주셨다고 한다.',
          '그래도 희망은 있으세요.” 안 된다는 말을 돌려서 한 거다. {아이}은/는 점심시간에 ' +
            teacher +
            '을 찾아가 모르는 걸 여쭤봤다고 한다.'
        ),
      skills[weak] + '+1 스트레스+1',
      { place: 'academyDesk', who: desk, tone: 'awkward' }
    )
  }
  // 결과를 보고 나갔다 와도 다시 누를 수는 없다.
  if (item.out) return item.out === 'seat' ? seated(0) : waiting()
  intro({
    scene,
    name: '{이름}',
    line: dorm
      ? '“여기서는 휴대폰도 못 써. {나}이/가 대신 신청해 줘. ' + goal + '이야.”'
      : '“' + skills[weak] + ' 현장 강의 신청해 줘. 꼭 ' + mine + ' 오전이어야 돼. ' + why + '”',
    tag: '수강 신청',
    title: by('아침 10시, 선착순 마흔 명', '올해도 선착순 마흔 명', '8월에도 선착순 마흔 명', '또 선착순 마흔 명', '전화로 부탁받은 수강 신청'),
    rule:
      '10시가 되는 순간 새로고침을 누르고, 자리가 다 차기 전에 ' +
      (dorm ? '특강' : '현장 강의(현강)') +
      ' ‘' +
      goal +
      '’을 신청해요.',
    start: '시계 보며 신청하기',
    go: () => start(false),
    slowNote: '시간을 재지 않고 들을 반을 골라요',
    slow: () => start(true),
    skip: '이번에는 신청하지 않는다',
    pass: skip,
    art: keyHint('키보드로 할 때는 스페이스로 큰 버튼을 누르고, 숫자 1~4로 골라요.'),
  })
}
// 수능 날은 부모의 하루다. 새벽 부엌, 아침 교문, 기다리는 낮, 저녁 교문.
// 하루의 선택은 점수에 아주 조금(examBonus -1~2), 아이와의 사이에는 크게 남는다.
function examView(item) {
  const { t, el, sfx, talk, intro, play, loop, pop, shake, flash, sprite, kid, weaves, mix } = miniKit
  const again = year(s) === 10,
    // 작년 수능 날에 어디서 기다렸고 저녁에 뭐라고 했는지. 놀이가 끝나면 올해 것으로 바뀐다.
    before = again ? s.flags.examDay : null,
    apart = on(s, 'separate'),
    // 배 한 상자를 들고 왔던 반장 엄마와 손가락을 건 집
    pears = again && [...s.log, ...s.album].some((r) => r.body?.includes('수능 날 같이 기다려요'))
  const day = (item.day ||= { step: 0, slow: false })
  const acts = [morning, gate, choosePlace, waitThrough, meet, evening]
  const go = (n) => {
    day.step = n
    save()
    acts[n]()
  }
  // 도시락에 들어가는 것들. 칸마다 색 글자 하나가 도트 한 점이다.
  const foods = [
    {
      name: '밥',
      room: 1,
      max: 3,
      dots: [
        '...oooooo...',
        '..owwwwwwo..',
        '.owwwWwwwwo.',
        'owwwwwwwWwwo',
        'owWwwwwwwwwo',
        'oWWWWWWWWWWo',
        '.oooooooooo.',
      ],
      hue: { o: '#8d7c6c', w: '#fffdf4', W: '#dccfb4' },
    },
    {
      name: '소고기뭇국',
      room: 0,
      max: 3,
      dots: [
        '............',
        '.bbbbbbbbbb.',
        'brrwwrrmmrrb',
        'brmmrrwwrrrb',
        '.brrrrrrrrb.',
        '..bbbbbbbb..',
        '...bbbbbb...',
      ],
      hue: { b: '#7d8aa8', r: '#d9b27a', w: '#fffdf4', m: '#7a4a35' },
    },
    {
      name: '계란말이',
      room: 2,
      max: 5,
      dots: [
        '...yyyyyy...',
        '..yYYYYYYy..',
        '.yYYyyyyYYy.',
        '.yYyYgYYyYy.',
        '.yYyYyyYyYy.',
        '.yYYyYYrYYy.',
        '..yyyyyyyy..',
      ],
      hue: { y: '#dd9a26', Y: '#ffdf80', g: '#6fa35b', r: '#d9694a' },
    },
    {
      name: '김치',
      room: 2,
      max: 1,
      dots: [
        '.rrr...rrr..',
        'rRRRrrrRRRr.',
        'rRkRRRRRkRRr',
        '.rRRwRRwRRr.',
        '..rRwwwwRr..',
        '...rwwwwr...',
        '....wwww....',
      ],
      hue: { r: '#a62c1b', R: '#e2502f', k: '#ffb08a', w: '#ffe6c4' },
    },
    {
      name: '불고기',
      room: 2,
      max: 2,
      dots: [
        '............',
        '..mmm..mmm..',
        '.mMMmmmMMMm.',
        '.mMgMMmMMsm.',
        '..mMMsMMMm..',
        '...mmmmmm...',
        '............',
      ],
      hue: { m: '#6b3f2b', M: '#96603f', g: '#6fa35b', s: '#fff1cf' },
    },
    {
      name: '귤',
      room: 3,
      max: 3,
      dots: [
        '.....gg.....',
        '...ooGGoo...',
        '..oOOooOOo..',
        '..oOOOOOOo..',
        '..oOOOOOOo..',
        '..ooOOOOoo..',
        '....oooo....',
      ],
      hue: { o: '#e07b1f', O: '#ffa53d', g: '#3f7d4a', G: '#5fa862' },
    },
    {
      name: '찹쌀떡',
      room: 3,
      max: 3,
      dots: [
        '............',
        '...pppppp...',
        '..pPPPPPPp..',
        '.pPPPwPPPPp.',
        '.pPPPPPPPPp.',
        '..pppppppp..',
        '............',
      ],
      hue: { p: '#d8b9ae', P: '#fbeee6', w: '#ffffff' },
    },
    {
      name: '초콜릿',
      room: 3,
      max: 3,
      dots: [
        '............',
        '.cccccccccc.',
        '.cCCcCCcCCc.',
        '.cCCcCCcCCc.',
        '.cccccccccc.',
        '.ssssssssss.',
        '............',
      ],
      hue: { c: '#4a2a1c', C: '#7b4a30', s: '#d9b2e0' },
    },
  ]
  const [rice, soup, egg, kimchi, , orange, cake, choco] = foods.map((_, i) => i)
  // 단짝이 요리 학교로 간 뒤에는 시험장에 같이 갈 사람이 같은 반 친구다.
  const [seatmate, withMate] =
    s.seen['f-culinary'] == null ? ['{친구}', '{친구}이랑/랑'] : ['우리 반 애', '우리 반 애랑']
  // 어젯밤 아이가 한 부탁. [무엇, 몇 개, 어겼을 때 저녁에 하는 말]
  const wishes = again
    ? [
        {
          say: '“찹쌀떡은 빼자. 올해는 떡 말고 내가 붙을게. 귤은 두 개, 국은 한 국자만.”',
          hint: '“찹쌀떡 빼고, 귤 둘, 국 한 국자.”',
          list: [
            [cake, 0, '찹쌀떡 넣었더라. 떡 말고 내가 붙는다니까.'],
            [orange, 2, '귤 두 개라니까. 옆자리 애랑 하나씩 먹으려고 했거든.'],
            [soup, 1, '국은 한 국자라니까. 작년에도 많아서 남겼잖아.'],
          ],
          fine: '도시락 다 먹었어. 작년엔 반도 못 먹었는데.',
        },
      ]
    : [
        {
          say: '“국은 한 국자만. 김치는 냄새 나니까 빼고. 계란말이는 꼭 세 개.”',
          hint: '“국 한 국자, 김치 빼고, 계란말이 셋.”',
          list: [
            [soup, 1, '국 많이 줬더라. 영어 시간 내내 화장실 생각만 했어.'],
            [kimchi, 0, '김치 넣었더라. 냄새 날까 봐 뚜껑을 반만 열고 먹었어.'],
            [egg, 3, '계란말이 세 개라니까. 세어 봤어.'],
          ],
          fine: '계란말이 진짜 세 개더라. 먹기 전에 세어 봤어.',
        },
        {
          say: '“찹쌀떡은 됐어, 체할 것 같아. 귤은 두 개. 하나는 ' + seatmate + ' 거야. 국은 한 국자만.”',
          hint: '“찹쌀떡 빼고, 귤 둘, 국 한 국자.”',
          list: [
            [cake, 0, '찹쌀떡은 ' + seatmate + ' 줬어. 받자마자 다 먹었어. 체하지도 않아, 걔는.'],
            [orange, 2, '귤은 하나씩 먹어야 되는데. ' + withMate + ' 가위바위보 했어.'],
            [soup, 1, '국 많이 줬더라. 영어 시간 내내 화장실 생각만 했어.'],
          ],
          fine: '귤 하나는 ' + seatmate + ' 줬어. {나}한테 고맙대.',
        },
        {
          say: '“밥은 한 주걱만. 배부르면 영어 시간에 졸려. 초콜릿 세 개. 김치는 빼고.”',
          hint: '“밥 한 주걱, 초콜릿 셋, 김치 빼고.”',
          list: [
            [rice, 1, '밥이 너무 많았어. 영어 시간에 진짜 졸렸어.'],
            [choco, 3, '초콜릿은 쉬는 시간마다 하나씩 먹으려고 했는데. 모자랐어.'],
            [kimchi, 0, '김치 넣었더라. 빼 달라고 했잖아. 냄새 나서 눈치 보였어.'],
          ],
          fine: '초콜릿 쉬는 시간마다 하나씩 먹었어. 딱 맞았어.',
        },
      ]
  const wish = wishes[Math.floor(roll(s, 'wish') * wishes.length)]
  // 도시락 가방. 저녁에 까만 패딩 사이에서 이 가방으로 아이를 찾는다. 무늬는 miniKit.weaves.
  const bags = [
    ['초록 체크', 'check', '#23806c', '#d8f3df'],
    ['파란 줄무늬', 'line', '#3767b5', '#eaf2ff'],
    ['노란 하트', 'heart', '#f0b52e', '#d1402c'],
  ]
  const strangers = [
    ['', 'check', '#b8402a', '#ffe0d4'],
    ['', 'line', '#c2578b', '#ffe6f1'],
    ['', 'heart', '#7a5fa5', '#efe6ff'],
    ['', 'plain', '#7d7684', '#7d7684'],
    ['', 'plain', '#b8402a', '#b8402a'],
    ['', 'plain', '#2e4f46', '#2e4f46'],
  ]
  const bagArt = ([name, weave, a, b], cls = '') => sprite(weaves[weave], { 1: a, 2: b }, cls, name)
  const grown = { hair: '#6b6470', scarf: '#c9b8a8', coat: '#7a5542', fold: '#93705a' }
  const looks = [
    { hair: '#33283c', scarf: '#d9d2e0' },
    { hair: '#4a3140', scarf: '#c9d6df' },
    { hair: '#5a4030', scarf: '#e3c9b0' },
  ]
  const mineLook = { hair: s.family.girl ? '#4a3140' : '#33283c', scarf: '#f1d8c0' }
  // 교문 앞. 아침에는 푸르고 저녁에는 붉다.
  function yard(late) {
    const sky = late
      ? ['#4b3a66', '#8a4f74', '#d9775f', '#f5ab6b']
      : ['#232a52', '#3a4676', '#7d7ba3', '#e2ad93']
    const lamp = late ? '#ffd98a' : '#ffe9a8'
    let glass = ''
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 11; x++)
        glass += `<rect x="${54 + x * 21}" y="${44 + y * 17}" width="11" height="9" fill="${
          (x * 3 + y * 5) % 4 ? lamp : '#4f4a6b'
        }"/>`
    return (
      '<svg class="mini-yard" viewBox="0 0 340 250" preserveAspectRatio="none"' +
      ' shape-rendering="crispEdges" aria-hidden="true">' +
      sky.map((c, i) => `<rect y="${i * 24}" width="340" height="25" fill="${c}"/>`).join('') +
      `<rect y="96" width="340" height="154" fill="${late ? '#6e5a63' : '#565a78'}"/>` +
      `<rect x="42" y="32" width="256" height="72"` +
      ` fill="${late ? '#7b5a62' : '#454a70'}"/>${glass}` +
      `<rect y="92" width="122" height="26" fill="#7a5b55"/>` +
      `<rect x="218" y="92" width="122" height="26" fill="#7a5b55"/>` +
      `<path d="M122 118H218L322 250H18Z" fill="${late ? '#a98a80' : '#8d8fab'}"/>` +
      `<rect x="106" y="74" width="18" height="50" fill="#d8b08a"/>` +
      `<rect x="216" y="74" width="18" height="50" fill="#d8b08a"/>` +
      `<rect x="102" y="68" width="26" height="8" fill="#5d3f4a"/>` +
      `<rect x="212" y="68" width="26" height="8" fill="#5d3f4a"/>` +
      '<rect x="128" y="70" width="84" height="18" fill="#fff6df"/>' +
      '<text x="170" y="83" text-anchor="middle" font-size="11" font-weight="700"' +
      ' fill="#994235">수능 시험장</text>' +
      '</svg>'
    )
  }

  // 1막. 새벽 부엌
  function morning() {
    const start = (slow) => {
      day.slow = slow
      pack()
    }
    intro({
      scene: { place: 'lunchbox', who: 'meOnly', tone: 'tired', alarm: 'calendar' },
      name: '어젯밤 {이름}',
      line: wish.say,
      tag: again ? '두 번째 수능 날' : '수능 날',
      title: again ? '다시 새벽 5시 40분, 부엌' : '새벽 5시 40분, 부엌',
      rule: '어젯밤에 들은 말대로 도시락을 싸고, 저녁에 교문에서 다시 만날 때까지 하루를 보내요.',
      start: '도시락을 싼다',
      go: () => start(false),
      slow: () => start(true),
      skip: '저녁까지 건너뛴다',
      pass: brief,
    })
  }
  function pack() {
    const box = foods.map(() => 0),
      rooms = ['국통', '밥통', '반찬 칸', '주머니']
    let asked = false
    play(
      { place: 'lunchbox', who: 'meOnly', tone: 'tired' },
      '새벽 부엌',
      '밥솥이 울렸다. 집에서 나갈 시간은 7시.'
    )
    const draw = () => {
      el('box').innerHTML = rooms
        .map(
          (name, r) =>
            '<div class="mini-room-' +
            r +
            '"><small>' +
            name +
            '</small><div>' +
            foods
              .map((f, i) =>
                f.room === r && box[i]
                  ? Array.from({ length: box[i] }, () =>
                      btn(sprite(f.dots, f.hue), () => take(i), 'mini-put', false, f.name + ' 빼기')
                    ).join('')
                  : ''
              )
              .join('') +
            '</div></div>'
        )
        .join('')
    }
    const put = (i) => {
      // 한 칸에는 손가락으로 누를 만한 크기로 여섯 개까지 들어간다.
      const inside = foods.reduce((n, f, k) => n + (f.room === foods[i].room ? box[k] : 0), 0)
      if (box[i] >= foods[i].max || inside >= 6) {
        sfx('bad')
        shake('box')
        return pop('box', '더는 안 들어가요', 'bad')
      }
      box[i]++
      el('say').textContent = ''
      sfx('pop')
      draw()
      pop('box', foods[i].name + ' ' + box[i], 'good')
    }
    const take = (i) => {
      box[i]--
      sfx('tap')
      draw()
    }
    write(
      '<div class="mini-top"><span>도시락 싸기</span><b>누르면 담고, 담은 것을 누르면 빼요</b></div>' +
        '<div class="mini-lunch" data-m="box"></div><div class="mini-shelf">' +
        foods
          .map((f, i) =>
            btn(sprite(f.dots, f.hue) + '<span>' + f.name + '</span>', () => put(i), 'mini-food')
          )
          .join('') +
        '</div><p class="mini-say" data-m="say"></p>' +
        '<div class="mini-pair">' +
        btn(
          t(apart ? '어젯밤 메모를 다시 본다' : '{짝}에게 뭘 넣을지 묻는다'),
          () => {
            if (!asked) sfx(apart ? 'tap' : 'chat')
            asked = true
            el('say').innerHTML = t(
              (apart ? '휴대폰 메모장에 적혀 있다. ' : '자던 {짝}이/가 눈을 감은 채 말했다. ') + wish.hint
            )
          },
          'pale'
        ) +
        btn(
          '다 담았다',
          () => {
            if (!box[rice] && !box[soup] && !box[egg]) {
              sfx('bad')
              shake('box')
              el('say').textContent = '아직 밥도 국도 없어요.'
              return
            }
            day.box = box
            lid()
          },
          'gold'
        ) +
        '</div>'
    )
    draw()
  }
  // 보온통 뚜껑. 헐거우면 새고, 너무 꽉 닫으면 아이가 못 연다.
  function lid() {
    let turns = 0,
      grip = 0
    const [low, high] = [58, 78]
    const feel = () =>
      grip < 34
        ? '아직 헛돌아요.'
        : grip < low
          ? '조금 뻑뻑해졌어요.'
          : grip <= high
            ? '딱 맞는 느낌이에요.'
            : '손목이 아파요.'
    write(
      '<div class="mini-top"><span>보온통 뚜껑 닫기</span><b>바늘이 초록 칸에 오면 그만 돌려요</b></div>' +
        '<div class="mini-lid" data-m="lid"><svg viewBox="0 0 80 80" aria-hidden="true">' +
        '<g data-m="cap">' +
        '<circle cx="40" cy="40" r="34" fill="#5f7fa8" stroke="#2c3550" stroke-width="4"/>' +
        '<circle cx="40" cy="40" r="22" fill="#86a5c9"/>' +
        '<path d="M40 8V22M40 58V72M8 40H22M58 40H72" stroke="#2c3550" stroke-width="5"/>' +
        '</g></svg></div>' +
        '<div class="mini-grip"><span style="left:' +
        low +
        '%;width:' +
        (high - low) +
        '%"></span><i data-m="needle"></i></div>' +
        '<p class="mini-say" data-m="say">뚜껑을 올려놓았어요.</p><div class="mini-pair">' +
        btn(
          '한 번 더 돌린다',
          () => {
            turns++
            grip = Math.min(100, grip + 13 + Math.floor(roll(s, 'lid' + turns) * 13))
            sfx('knock')
            el('cap').style.transform = 'rotate(' + turns * 47 + 'deg)'
            el('needle').style.left = grip + '%'
            el('say').textContent = feel()
            pop('lid', '끼릭')
            if (grip > high) shake('lid')
          },
          'gold'
        ) +
        btn(
          '이만하면 됐다',
          () => {
            day.lid = grip < low ? 0 : grip <= high ? 1 : 2
            sfx(day.lid === 1 ? 'good' : 'tap')
            bagTime()
          },
          'pale'
        ) +
        '</div>'
    )
  }
  function bagTime() {
    write(
      '<div class="mini-top"><span>어느 가방에 넣을까요?</span><b>7시</b></div>' +
        '<p class="mini-rule">저녁에 교문에서 이 가방을 보고 아이를 찾을 거예요.</p><div class="mini-bags">' +
        bags
          .map((b, i) =>
            btn(bagArt(b) + '<span>' + b[0] + '</span>', () => {
              day.bag = i
              sfx('pop')
              go(1)
            })
          )
          .join('') +
        '</div>'
    )
  }

  // 2막. 교문까지 열 걸음. 머릿속에 떠도는 말 가운데 하나만 할 수 있다.
  const words = [
    again
      ? {
          id: 'slip',
          say: '이번이 진짜 마지막이다.',
          back: '“…알아.” {아이}이/가 걸음을 빨리했다.',
          trust: -4,
          bonus: -0.5,
        }
      : {
          id: 'slip',
          say: '실수만 하지 마.',
          back: '“…어.” {아이}이/가 걸음을 빨리했다.',
          trust: -4,
          bonus: -0.5,
        },
    {
      id: 'check',
      say: '수험표 챙겼지? 신분증은?',
      back: '“아까도 물어봤잖아.” {아이}이/가 주머니를 두드렸다.',
      trust: -1,
      bonus: 0,
    },
    again
      ? {
          id: 'usual',
          say: '작년 생각은 하지 마.',
          back: '“방금 했잖아, {나} 때문에.” {아이}이/가 웃으면서 들어갔다.',
          trust: 1,
          bonus: 0,
        }
      : {
          id: 'usual',
          say: '평소처럼만 해.',
          back: '“평소가 어땠더라?” {아이}이/가 웃다가 들어갔다.',
          trust: 1,
          bonus: 0.25,
        },
    {
      id: 'promise',
      say: '시험 끝나면 네 얘기부터 들을게.',
      back: '{아이}이/가 잠깐 멈췄다. “그럼 올 때 붕어빵 좀.”',
      trust: 4,
      bonus: 0.5,
    },
    {
      id: 'hand',
      say: '',
      act: '손을 꽉 잡는다',
      back: '“손 왜 이렇게 차? 시험은 {나}이/가 봐?”',
      trust: 3,
      bonus: 0.5,
    },
  ]
  const wave = {
    id: 'wave',
    back: '말은 못 하고 손만 흔들었다. {아이}이/가 교문 안에서 한 번 돌아봤다.',
    trust: 2,
    bonus: 0.25,
  }
  const wordText = (w) => (w.act ? '(' + w.act + ')' : '“' + w.say + '”')
  function gate() {
    play(
      { place: 'dawn', who: 'me', face: 'quiet' },
      '아침 7시 40분',
      '시험장 교문 앞. 까만 패딩들이 줄지어 들어간다.'
    )
    const stageHtml =
      '<div class="mini-stage" data-m="stage">' +
      yard(false) +
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<div class="mini-ahead" style="--lane:${[36, 58, 44, 63][i]}%;--wait:${-i * 2.6}s">` +
            kid(strangers[(i * 2 + 1) % 6], looks[i % 3], true) +
            '</div>'
        )
        .join('') +
      '<div class="mini-walk" data-m="walk">' +
      kid(bags[day.bag], mineLook, true) +
      '</div><div class="mini-walk me" data-m="me">' +
      kid(null, grown, true) +
      '</div><div class="mini-word" data-m="word"></div></div>'
    const answer = (w) => {
      if (!w || day.word) return
      day.word = w.id
      miniRun = { clock: miniClock() }
      sfx(w.trust < 0 ? 'bad' : 'heart')
      const bubble = el('word')
      bubble.className = 'mini-word said'
      bubble.innerHTML = t(w.id === 'wave' ? '(손을 흔든다)' : wordText(w))
      el('walk').className = 'mini-walk gone'
      el('me').classList.add('stop')
      el('foot').innerHTML =
        '<p class="mini-rule">' + t(w.back) + '</p>' + btn('교문에서 돌아선다', () => go(2), 'gold wide')
    }
    if (day.word) {
      // 여기서 저장하고 나갔다 온 경우: 이미 한 말은 되돌릴 수 없다.
      return go(2)
    }
    if (day.slow) {
      write(
        '<div class="mini-top"><span>교문 앞 한마디</span><b>하나만 할 수 있어요</b></div>' +
          stageHtml +
          '<div data-m="foot">' +
          stack(
            [...words, wave]
              .map((w) =>
                btn(t(w.id === 'wave' ? '말없이 손을 흔든다' : wordText(w)), () => answer(w), 'option')
              )
              .join('')
          ) +
          '</div>'
      )
      el('word').hidden = true
      return
    }
    write(
      '<div class="mini-top"><span>교문 앞 한마디</span><b data-m="steps">열 걸음</b></div>' +
        stageHtml +
        '<div data-m="foot"><p class="mini-rule">교문까지 열 걸음이에요. 걷는 동안 할 말이 하나씩 떠올라요. 마음에 드는 말이 나왔을 때 한 번만 눌러요.</p>' +
        btn('나란히 걷는다', walk, 'gold wide') +
        '</div>'
    )
    el('word').hidden = true
    function walk() {
      const counts = ['교문', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
      const span = 1850,
        order = mix(words, 'gateWord')
      let time = 0,
        now = -1,
        steps = 10
      el('foot').innerHTML = btn('지금 이 말을 한다', () => answer(order[now]), 'gold wide mini-tall')
      el('word').hidden = false
      loop(
        (dt) => {
          time += dt
          const i = Math.floor(time / span) % order.length
          if (i !== now) {
            now = i
            el('word').innerHTML = t(wordText(order[i]))
            flash('word', 'mini-hit', 300)
            sfx('tick')
          }
          const left = 10 - Math.floor(time / 1500)
          if (left !== steps) {
            steps = left
            sfx('step')
            el('steps').textContent = left > 0 ? counts[left] + ' 걸음' : '교문'
          }
          for (const who of ['walk', 'me'])
            el(who).style.setProperty('--far', Math.min(1, time / 15000).toFixed(3))
          if (time >= 15000) answer(wave)
        },
        (key, down) => down && ['Enter', ' '].includes(key) && answer(order[now])
      )
    }
  }

  // 3막. 어디에서 기다릴까
  const places = [
    {
      name: '회사에 간다',
      place: 'office',
      who: 'meOnly',
      lines: [
        '보고서를 펴 놨는데 한 줄도 안 들어온다. 지금쯤 국어를 풀고 있겠다.',
        '옆자리에서 계산기 두드리는 소리에도 신경이 곤두선다. 지금은 수학 시간이다.',
        '구내식당에도 소고기뭇국이 나왔다. {아이}은/는 점심을 잘 먹고 있는지 모르겠다.',
        '영어 듣기를 하는 동안에는 비행기도 안 뜬다고 한다. 나까지 숨을 죽이고 앉아 있었다.',
        '박 부장이 커피를 놓고 갔다. “오늘은 먼저 들어가.” 이런 날도 있다.',
      ],
      block: [
        ['박 부장', '“잠깐 시간 돼?”', '“네, 부장님.”'],
        ['모르는 번호', '“고객님, 보험 하나만 보시고요.”', '전화를 끊는다'],
      ],
      fx: '체력-2',
    },
    {
      name: '절에 간다',
      place: 'temple',
      who: 'meOnly',
      lines: [
        '방석이 모자라서 서 있는 사람도 있다. 다들 수능 시험 시간표를 뽑아 들고 왔다.',
        '백팔 배를 시작했는데 반도 못 하고 무릎이 아파 왔다. 그래도 오늘은 다 채우고 싶었다.',
        '점심 줄에서 앞사람이 말했다. “우리 애도 지금 먹겠죠.”',
        '영어 듣기 시간이 되니까 스님도 목탁을 멈추셨다. 다들 조용히 앉아 있었다.',
        '하루 종일 앉아 있었더니 다리가 저리다. 그래도 시험이 끝날 때까지는 있기로 했다.',
      ],
      block: [
        ['내 다리', '쥐가 났다.', '코에 침을 바른다'],
        ['법당 한가운데', '벨이 울린다. 내 휴대폰이다.', '얼른 끈다'],
      ],
      fx: '체력-4 예민-4',
    },
    {
      name: '성당에 간다',
      place: 'cathedral',
      who: 'meOnly',
      lines: [
        '초를 켜는 줄이 길었다. 한참 기다려서 나도 하나 켰다.',
        '묵주를 어디까지 돌렸는지 잊었다. 처음부터 다시 했다.',
        '마당에서 도시락을 먹었다. 옆 사람은 자기 애도 지금쯤 먹고 있겠다면서 시계를 봤다.',
        '1시 10분, 영어 듣기 시간이 되자 다들 기침도 참았다.',
        '옆 사람이 휴지를 건넸다. 내가 울고 있었나 보다.',
      ],
      block: [
        ['내 배', '꼬르륵 소리가 났다. 성당이라 더 크게 울린다.', '배를 꾹 누른다'],
        ['옆자리', '“몇 번째 수능이에요?”', '손가락으로 알려 준다'],
      ],
      fx: '체력-3 예민-4',
    },
    {
      name: '교회에 간다',
      place: 'church',
      who: 'meOnly',
      lines: [
        '앞쪽 화면에 ‘1교시 국어’라고 떴다. 시험 시간표에 맞춰 과목마다 같이 기도를 한다.',
        '옆 사람은 소리 내어 기도를 한다. 나는 뭐라고 해야 할지 몰라서 수학만 잘 보게 해 달라고 했다.',
        '지하 식당 점심이 찰밥이었다. 옆 사람이 애도 지금 밥 먹겠다고 해서 나도 그 생각을 했다.',
        '영어 듣기 시간이 되자 누가 피아노 뚜껑을 닫았다. 다들 아무 소리도 안 내고 앉아 있었다.',
        again
          ? '맨 뒤에 작년 시험장 앞에서 본 얼굴이 있었다. 둘 다 눈인사만 하고 앞을 봤다.'
          : '맨 뒤에 아는 얼굴이 있었다. {이웃} 엄마가 혼자 울고 있었다.',
      ],
      block: [
        ['옆자리', '“우리 손잡고 기도할까요?”', '손을 잡는다'],
        ['내 휴대폰', '‘2교시 수학, 까다로워’ 속보가 떴다.', '안 보고 엎어 둔다'],
      ],
      fx: '체력-3 예민-4',
    },
    {
      name: '집에서 기다린다',
      place: 'living',
      who: 'meOnly',
      lines: [
        '뭐라도 해야 할 것 같아서 청소기를 돌렸다. 어제도 돌렸는데 또 했다.',
        '냉장고를 열고 뭘 꺼내려 했는지 잊었다. 아침부터 계속 이런다.',
        '남은 계란말이를 서서 먹었다. 많이도 부쳤다.',
        '영어 듣기 시간인데 위층에서 쿵쿵거린다. 여기가 시험장도 아닌데 괜히 화가 났다.',
        '{아이} 방에 들어가 침대에 앉았다. 이제 조금만 있으면 끝난다고 생각하니 울컥했다.',
      ],
      block: [
        ['초인종', '“택배 왔습니다.”', '문을 연다'],
        ['내 휴대폰', '‘2교시 수학, 까다로워’ 속보가 떴다.', '안 보고 엎어 둔다'],
      ],
      fx: '체력-1 예민+2',
    },
  ]
  // 두 번째 해에 바뀌는 줄. same 은 작년과 같은 데서, other 는 다른 데서 기다릴 때다. 숫자는 시간표의 줄이다.
  const secondTime = [
    {
      same: { 0: '작년 이 시간에도 보고서를 펴 놓고 한 줄도 못 읽었는데 올해도 똑같다.' },
      other: { 0: '작년에는 휴가를 냈다. 올해는 일이라도 하면 나을까 해서 출근했는데 일이 안 된다.' },
      both: {
        1: '옆자리에서 전화도 작은 소리로 받는다. 우리 애가 올해 또 본다는 걸 다들 아는 모양이다.',
        4: '박 부장이 내 가방을 책상에 올려놨다. “데리러 가. 여기 있어 봐야 시계만 보잖아.”',
      },
    },
    {
      same: { 0: '작년에 앉았던 기둥 옆자리에 또 앉으려니 마음이 이상해서 다른 데로 갔다.' },
      other: { 0: '작년 수능 날에는 다른 데 있었다. 절하는 순서를 몰라서 앞사람 등만 보고 따라 엎드렸다.' },
      both: {
        4: '옆에서 절하던 사람이 귤을 하나 줬다. 그 집 애는 올해가 세 번째라고 했다. 우리는 두 번째라고 했더니 고생이 많다고 해 줬다.',
      },
    },
    {
      same: {
        0: '작년에 켠 자리에 초를 또 켰다. 올해가 마지막이면 좋겠다.',
        4: '옆 사람한테 휴지를 건넸다. 작년에는 내가 받는 쪽이었다.',
      },
      other: {
        0: '초를 켜는 줄이 길었다. 앞사람은 두 개를 켰다. 애가 둘 다 오늘 시험을 본다고 했다.',
        4: '옆 사람이 울길래 휴지를 건넸다. 나도 같이 눈물이 났다.',
      },
      both: {},
    },
    {
      same: { 0: '맨 뒷자리로 갔다. 벌써 울고 있는 사람이 있었다. 작년의 내 모습 같아서 자꾸 눈이 갔다.' },
      other: { 0: '앞쪽 화면에 ‘1교시 국어’라고 떴다. 작년에도 이 화면을 봤는데 또 여기 앉아 있다.' },
      both: {},
    },
    {
      same: { 0: '작년처럼 하루 종일 청소만 하지는 않기로 했는데 10분 만에 걸레를 들었다.' },
      other: { 0: '작년에는 밖에서 기다렸다. 올해는 집에 있기로 했는데 손이 놀고 있으니 더 불안해서 신발장을 정리했다.' },
      both: {
        2: '남은 반찬으로 {아이} 점심시간에 맞춰 밥을 먹었다. 잘 안 넘어가서 반은 남겼다.',
        4: '{아이} 방에 들어갔다. 책상 앞에 붙은 종이에 ‘11월 넷째 주부터 놀기’라고 적혀 있다.',
      },
    },
  ]
  function linesAt(i) {
    const lines = [...places[i].lines]
    if (again) {
      const more = secondTime[i]
      Object.assign(lines, more.both, before?.place === i ? more.same : more.other)
    }
    // 같이 기다리기로 한 반장 엄마. 회사에 있으면 문자로 온다.
    if (pears)
      lines[2] = i
        ? '반장 엄마랑 김밥 한 줄을 나눠 먹었다. 배가 고픈 줄도 몰랐는데 먹고 나니 좀 살 것 같았다.'
        : '반장 엄마가 밥 먹었냐고 문자를 보냈다. 먹었다고는 했는데 사실은 한 숟가락도 안 넘어갔다. 그 집도 비슷할 것 같다.'
    return lines
  }
  function choosePlace() {
    const word = [...words, wave].find((w) => w.id === day.word)
    talk(
      { place: 'dawn', who: 'meOnly', tone: 'tired' },
      '아침 8시 10분',
      pears
        ? '{아이}이/가 안으로 들어갔다. 길 건너에서 반장 엄마가 손을 들었다. 같이 기다리기로 한 걸 안 잊고 보온병까지 들고 왔다. 혼자가 아니라서 다행이었다.'
        : again
          ? '{아이}이/가 안으로 들어갔다. 교문 앞에 부모들만 남았다. 작년에 본 얼굴이 둘 있었다. 서로 모르는 척해 줬다.'
          : '{아이}이/가 안으로 들어갔다. 교문 앞에 부모들만 남았다. 다들 발이 안 떨어지는지 교문만 쳐다보고 있었다.'
    )
    write(
      header('기다리는 하루', '저녁까지 어디에 있을까요?') +
        (word?.id === 'promise' ? '<p class="mini-hint always">저녁에 붕어빵을 사 가기로 했어요.</p>' : '') +
        stack(
          places
            .map((p, i) =>
              btn(
                p.name,
                () => {
                  day.place = i
                  go(3)
                },
                'option'
              )
            )
            .join('')
        )
    )
  }
  // 시계는 시험 시간표대로 흐른다. 응원은 세 번만 할 수 있다.
  const periods = [
    ['1교시 국어', 520, 600],
    ['2교시 수학', 630, 730],
    ['점심', 730, 780],
    ['3교시 영어', 790, 860],
    ['4교시 한국사와 탐구', 890, 1010],
  ]
  const hourText = (m) => {
    const h = Math.floor(m / 60)
    return (h < 12 ? '오전 ' : '오후 ') + (h > 12 ? h - 12 : h) + '시 ' + (m % 60 ? (m % 60) + '분' : '')
  }
  const cheers = [
    ['지문이 길면 숨부터 쉬어.', '아는 글이 나왔으면.'],
    ['막히면 다음 문제로 가.', '샤프심 부러지지 마라.'],
    ['꼭꼭 씹어.', '국물은 다 안 마셔도 돼.'],
    ['기침하는 사람 없기를.', '졸리면 허벅지를 꼬집어.'],
    ['거의 다 왔다.', '한 칸씩, 밀려 쓰지 말고.'],
  ]
  function waitThrough() {
    const spot = places[day.place],
      lines = linesAt(day.place),
      hearts = [0, 0, 0, 0, 0],
      goodbye = () => {
        day.hearts = hearts
        go(4)
      }
    let left = 3,
      minute = 515,
      now = -2,
      blocked = null,
      taps = 0,
      met = 0,
      mate = false,
      pinged = false,
      glance = 0
    play(
      { place: spot.place, who: spot.who, tone: 'listen' },
      '기다리는 하루',
      '{아이} 휴대폰은 꺼져 있다. 오늘 하루는 무슨 일이 있어도 연락이 안 된다.'
    )
    const inside = () => periods.findIndex(([, a, b]) => minute >= a && minute < b)
    const rowsHtml = periods
      .map(
        ([name], i) =>
          '<li data-m="row' +
          i +
          '"><span>' +
          name +
          '</span><b data-m="love' +
          i +
          '"></b><i data-m="fill' +
          i +
          '"></i></li>'
      )
      .join('')
    write(
      '<div class="mini-top"><span>기다리는 하루</span><b data-m="hour"></b></div>' +
        '<div class="mini-wait" data-m="wait">' +
        '<svg class="mini-clock" viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle cx="50" cy="50" r="46" fill="#fffdf4" stroke="#382d44" stroke-width="5"/>' +
        Array.from(
          { length: 12 },
          (_, i) =>
            `<path d="M50 9V16" stroke="#382d44" stroke-width="4" transform="rotate(${i * 30} 50 50)"/>`
        ).join('') +
        '<path data-m="hourHand" d="M50 54V28" stroke="#382d44" stroke-width="7"/>' +
        '<path data-m="minuteHand" d="M50 56V15" stroke="#994235" stroke-width="4"/>' +
        '<circle cx="50" cy="50" r="5" fill="#382d44"/></svg><ol class="mini-periods">' +
        rowsHtml +
        '</ol></div><p class="mini-line" data-m="line"></p>' +
        '<div class="mini-act" data-m="act"></div>'
    )
    const heartText = () =>
      '속으로 응원하기<small>' +
      (left ? '♥'.repeat(left) + ' ' + left + '번 남았어요' : '다 보냈어요') +
      '</small>'
    // 쉬는 시간에 짝에게서 문자가 온다. 오늘 종일 시계만 보는 사람이 하나 더 있다.
    function reply() {
      mate = false
      day.mate = true
      sfx('heart')
      button()
      pop('act', t('{짝}: “다섯 시가 오긴 와?”'), 'good')
    }
    // 응원을 다 쓴 뒤에는 시계를 볼 때마다 시간이 조금 더 간다.
    function look() {
      minute += 6
      sfx('tick')
      flash('wait', 'mini-hit', 300)
      pop('wait', ['1분 지났다', '아까 그 1분이다', '고장 난 줄 알았다', '초침은 간다'][glance++ % 4])
    }
    const button = () => {
      el('act').innerHTML = mate
        ? '<div class="mini-block mate"><b>' +
          t('{짝}') +
          '</b><span>“끝나려면 아직 멀었어? 내 시계 고장 났나?”</span></div><div class="mini-pair">' +
          btn('“내 것도 그래.”', reply, 'gold') +
          btn('“밥은 먹었어?”', reply, 'gold') +
          '</div>'
        : blocked
        ? '<div class="mini-block"><b>' +
          blocked[0] +
          '</b><span>' +
          blocked[1] +
          '</span></div>' +
          btn(blocked[2] + '<small>' + (3 - taps) + '번 눌러요</small>', clear, 'deep wide mini-tall')
        : (left || day.slow
            ? btn(heartText(), send, 'gold wide mini-tall', !left)
            : btn('시계를 또 본다<small>볼 때마다 시간이 조금 더 가요</small>', look, 'gold wide mini-tall')) +
          (day.slow ? btn('다음 시간으로', next, 'pale wide') : '')
    }
    function clear() {
      taps++
      sfx('tap')
      shake('act')
      if (taps >= 3) {
        blocked = null
        sfx('good')
      }
      button()
    }
    function send() {
      const i = inside()
      if (!left) return
      if (i < 0) {
        sfx('bad')
        return pop('act', '쉬는 시간이에요', 'bad')
      }
      left--
      hearts[i]++
      sfx('heart')
      el('love' + i).textContent = '♥'.repeat(hearts[i])
      flash('row' + i, 'mini-hit', 320)
      pop('wait', '♥ ' + cheers[i][hearts[i] > 1 ? 1 : 0], 'good')
      button()
    }
    function show(i) {
      if (i === now) return
      now = i
      periods.forEach(
        (_, k) =>
          (el('row' + k).className =
            k === i ? 'on' : k < i || (i < 0 && minute > periods[k][2] - 1) ? 'past' : '')
      )
      if (i >= 0) {
        sfx('schoolbell')
        el('line').innerHTML = t(lines[i])
      }
      if (day.slow) {
        mate = i === 4 && !day.mate
        button()
      }
    }
    function hands() {
      el('hour').textContent = hourText(Math.floor(minute / 5) * 5)
      el('hourHand').setAttribute('transform', `rotate(${(minute / 720) * 360} 50 50)`)
      el('minuteHand').setAttribute('transform', `rotate(${(minute / 60) * 360} 50 50)`)
      periods.forEach(([, a, b], k) => {
        el('fill' + k).style.transform = 'scaleX(' + Math.max(0, Math.min(1, (minute - a) / (b - a))) + ')'
      })
    }
    function next() {
      const i = inside()
      if (i === periods.length - 1) return goodbye()
      minute = periods[i + 1][1]
      hands()
      show(i + 1)
    }
    if (day.slow) {
      minute = periods[0][1]
      hands()
      return show(0)
    }
    button()
    hands()
    el('line').textContent = '8시 40분에 1교시가 시작돼요. 응원은 하루에 세 번, 쉬는 시간에는 못 해요.'
    loop(
      (dt) => {
        minute += dt * 0.0168
        hands()
        show(inside())
        // 방해는 1교시와 4교시 중간에 온다. 비켜 주지 않으면 응원할 수 없다.
        if (met < 2 && minute > [560, 925][met]) {
          blocked = spot.block[met]
          met++
          taps = 0
          sfx('alert')
          button()
        }
        if (!pinged && minute > 862) {
          pinged = true
          mate = true
          sfx('chat')
          button()
        }
        if (minute >= 1015) {
          miniRun = { clock: miniClock() }
          el('line').textContent = '끝났다. 다섯 시가 다 됐다.'
          sfx('schoolbell')
          el('act').innerHTML = btn('교문으로 간다', goodbye, 'gold wide mini-tall')
        }
      },
      (key, down) => down && ['Enter', ' '].includes(key) && (mate ? reply() : blocked ? clear() : left ? send() : look())
    )
  }

  // 4막. 다 똑같이 까만 패딩이다. 아침에 들려 보낸 가방을 찾는다.
  function meet() {
    const mine = bags[day.bag]
    play(
      { place: 'gate', who: 'meOnly', tone: 'listen' },
      '저녁 교문',
      again
        ? '문이 열렸다. 올해도 다 까만 패딩이다. 작년에도 그랬는데 올해도 다 우리 애 같아 보인다.'
        : '문이 열리자 까만 패딩이 쏟아져 나왔다. 다 똑같아 보여서 우리 애를 못 찾겠다.'
    )
    const crowd = Array.from({ length: 13 }, (_, i) => ({
      bag: strangers[i % strangers.length],
      look: looks[i % 3],
      lane: roll(s, 'lane' + i),
      born: 200 + i * 640 + roll(s, 'born' + i) * 300,
      pace: 4300 + roll(s, 'pace' + i) * 1500,
    }))
    const spot = 5 + Math.floor(roll(s, 'mineAt') * 5)
    crowd[spot] = { ...crowd[spot], bag: mine, look: mineLook, mine: true, pace: 4600 }
    let missed = 0,
      closed = false
    const end = (how) => {
      if (closed) return
      closed = true
      day.found = how
      day.wrong = missed
      s.flags.examBonus = bonus()
      s.sat = csat(s)
      if (how) {
        sfx('success')
        pop('stage', '찾았다!', 'good')
      } else sfx('chat')
      const line = how
        ? missed
          ? '남의 집 아이를 ' + missed + '번 부르고 나서야 찾았다.'
          : '걸음걸이만 보고 알았다고 우겼다. 실은 가방을 봤다.'
        : '등 뒤에서 누가 패딩을 잡아당겼다. “{나}, 어딜 봐. 나 여기 있어.”'
      miniRun = { clock: miniClock() }
      el('foot').innerHTML =
        '<p class="mini-rule">' + t(line) + '</p>' + btn('나란히 걷는다', () => go(5), 'gold wide')
    }
    const pick = (c, box) => {
      if (closed) return
      if (c.mine) {
        box.classList.add('found')
        return end(true)
      }
      missed++
      sfx('bad')
      shake(box)
      pop(
        'stage',
        ['“죄송합니다.”', '“아, 우리 애인 줄 알고.”', '“미안해요, 패딩이 똑같아서.”'][
          Math.min(2, missed - 1)
        ],
        'bad'
      )
    }
    write(
      '<div class="mini-top"><span>' +
        mine[0] +
        ' 가방 찾기</span><b class="mini-want">' +
        bagArt(mine) +
        '</b></div><div class="mini-stage tall" data-m="stage">' +
        yard(true) +
        '</div><div data-m="foot"><p class="mini-rule">아침에 들려 보낸 ' +
        mine[0] +
        ' 가방을 든 아이를 눌러요.</p></div>'
    )
    const people = crowd.map((c, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'mini-kid'
      b.dataset.kid = c.mine ? 'mine' : 'other'
      b.setAttribute(
        'aria-label',
        (c.mine ? mine[0] : ['빨간 체크', '분홍 줄무늬', '보라 하트', '회색', '빨간', '초록'][i % 6]) +
          ' 가방을 든 아이'
      )
      b.innerHTML = kid(c.bag, c.look)
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        pick(c, b)
      })
      b.addEventListener('click', (e) => e.detail === 0 && pick(c, b))
      el('stage').append(b)
      return b
    })
    const place = (b, x, far) => {
      const size = 0.62 + far * 0.75
      b.style.left = 50 + (x - 0.5) * (22 + far * 70) + '%'
      b.style.top = 36 + far * 52 + '%'
      b.style.transform = 'translate(-50%,-50%) scale(' + size.toFixed(3) + ')'
      b.style.zIndex = Math.round(far * 90)
    }
    if (day.slow || miniKit.quiet()) {
      // 움직이지 않는 단체 사진처럼 세워 둔다.
      const spots = mix(
        people.map((_, i) => i),
        'photo'
      )
      people.forEach((b, i) => {
        const at = spots[i]
        b.style.left = 12 + (at % 5) * 19 + '%'
        b.style.top = 46 + Math.floor(at / 5) * 21 + '%'
        b.style.transform = 'translate(-50%,-50%) scale(.95)'
      })
      return
    }
    let time = 0
    people.forEach((b) => (b.hidden = true))
    loop((dt) => {
      if (closed) return
      time += dt
      crowd.forEach((c, i) => {
        const far = (time - c.born) / c.pace
        people[i].hidden = far < 0 || far > 1
        if (far >= 0 && far <= 1) place(people[i], c.lane + Math.sin(time / 170 + i) * 0.006, far)
      })
      if (time > crowd[spot].born + crowd[spot].pace) end(false)
    })
  }

  // 하루가 시험에 남긴 아주 작은 차이. 셈은 옛 규칙의 폭(-1~2)을 그대로 쓴다.
  const kept = () => wish.list.filter(([i, n]) => day.box?.[i] === n).length
  function bonus() {
    const word = [...words, wave].find((w) => w.id === day.word)
    return limit(
      [-0.5, 0, 0.25, 0.5][kept()] +
        (day.lid === 1 ? 0.25 : -0.25) +
        (word?.bonus || 0) +
        (day.hearts?.[1] ? 0.5 : 0),
      -1,
      2
    )
  }
  // 5막. 아이가 먼저 꺼내는 시험 이야기. 과목마다 잘 본 날과 못 본 날의 말이 다르다.
  function examTalk() {
    const last = s.mock?.at(-1),
      core = s.sat.scores.slice(0, 5)
    const gap = core.map((r, i) => (last ? last.scores[i].grade - r.grade : 0))
    const lines = [
      [
        [
          '국어는 다 풀고도 시간이 좀 남았어. 이런 적 처음이야.',
          '국어 지문 하나가 전에 풀어 본 거랑 비슷했어. 그래서 좀 안 떨렸어.',
        ],
        [
          '국어 세 번째 지문은 무슨 말인지 하나도 모르겠더라. 그냥 넘어갔어.',
          '국어 끝나고 화장실에 갔는데 다들 어려웠다고 난리더라. 그거 듣고 좀 안심했어.',
        ],
      ],
      [
        [
          '수학 21번 풀었어. 답이 맞는지는 모르겠는데 풀긴 풀었어.',
          '수학은 생각보다 괜찮았어. 어렵다고 하도 겁을 줘서 그런가.',
        ],
        ['수학은 시간이 모자라서 뒤에 몇 개는 그냥 찍었어.', '수학 22번은 손도 못 댔어. 읽어도 무슨 말인지 모르겠더라.'],
      ],
      [
        [
          '영어는 시간이 남아서 처음부터 한 번 더 봤어.',
          '듣기할 때 진짜 조용하더라. 그래서 더 떨렸어.',
        ],
        [
          '듣기 3번 때 누가 기침을 해서 하나 못 들었어. 진짜 짜증 났어.',
          '영어 빈칸은 보기가 다 맞는 것 같더라. 거기서 시간 다 썼어.',
        ],
      ],
      [
        [
          '사회에 집값 얘기가 나왔어. {나}이/가 저녁마다 욕하던 거.',
          '사회는 아는 게 많이 나왔어. 그건 잘 본 것 같아.',
        ],
        [
          '사회 그래프 문제가 너무 복잡했어. 그거 보다가 시간 다 갔어.',
          '사회는 두 개가 헷갈렸는데 둘 다 틀린 쪽을 고른 것 같아.',
        ],
      ],
      [
        [
          s.flags.labReport
            ? '과학에 온도 문제가 나왔어. 부엌에서 {나} 양말 빌려서 실험했던 거.'
            : '과학 마지막 문제, 어제 본 거였어. 어제 안 봤으면 틀렸을 거야.',
          '과학은 다 풀고 한 번 더 봤어. 한 번 더 본 건 처음이야.',
        ],
        [
          '과학 마지막 장에서 답을 한 칸 밀려 쓸 뻔했어. 진짜 놀랐어.',
          '과학은 그림이 처음 보는 거였어. 끝까지 뭔지 모르겠더라.',
        ],
      ],
    ]
    const steady = {
      0: '다들 나오면서 쉬웠대. 그게 더 무서워.',
      1: '잘 모르겠어. 모의고사 때랑 비슷한 것 같아.',
      2: '나올 때 다들 말이 없더라. 나도 힘들어서 그냥 걸었어.',
    }
    const best = gap.indexOf(Math.max(...gap)),
      worst = gap.indexOf(Math.min(...gap))
    const up = gap[best] >= 1 && gap[best] >= -gap[worst]
    const which = up ? best : worst
    if (!up && gap[worst] > -1) return steady[s.sat.type]
    return pickOne(s, 'examTalk', lines[which][up ? 0 : 1])
  }
  // 부탁한 것을 하나도 안 담았을 때. 많이 담았을 때와는 할 말이 다르다.
  const missing = {
    [rice]: '밥이 없던데? 반찬만 먹었어. 짰어.',
    [soup]: '국통이 비어 있던데? 밥이 잘 안 넘어갔어.',
    [egg]: '계란말이 어디 갔어? 칸칸이 다 열어 봤어.',
    [orange]: again
      ? '귤 없더라. 옆자리 애한테 하나 준다고 말까지 해 놨는데.'
      : '귤 없더라. 하나는 ' + seatmate + ' 거라니까. 좀 미안했어.',
    [choco]: '초콜릿 없더라. 쉬는 시간마다 빈 주머니만 뒤졌어.',
  }
  function lunchTalk() {
    if (day.lid === 2)
      return '보온통이 안 열려서 한참 낑낑댔어. 옆자리 애가 열어 줬어.' + (day.box[soup] ? '' : ' 근데 비어 있더라.')
    const broken = wish.list.find(([i, n]) => day.box[i] !== n)
    if (broken) return (!day.box[broken[0]] && missing[broken[0]]) || broken[2]
    if (day.lid === 0 && day.box[soup]) return '국이 가방에 샜어. 수험표 젖을까 봐 진짜 놀랐어.'
    return wish.fine
  }
  function evening() {
    const two = day.hearts.indexOf(Math.max(...day.hearts)),
      ear =
        day.hearts[two] > 1
          ? ['국어 시간에', '수학 시간에', '점심 먹는데', '영어 시간에', '탐구 시간에'][two] +
            ' 귀가 간지럽더라. {나}이/가 내 생각 했지? '
          : ''
    const promised = day.word === 'promise'
    talk(
      { place: 'gate', who: 'me', face: s.sat.type === 2 ? 'sleepy' : 'home', tone: 'listen' },
      '{이름}',
      '“' + lunchTalk() + '” 몇 걸음 더 가서 {아이}이/가 말했다. “' + ear + examTalk() + '”'
    )
    write(
      header('저녁 5시 반', '뭐라고 할까요?') +
        stack(
          btn(
            promised ? '붕어빵을 건네고 끝까지 듣는다' : '“배고프지?” 붕어빵 봉투를 내민다',
            () => close('listen'),
            'option'
          ) +
            btn('말없이 가방을 받아 든다', () => close('bag'), 'option') +
            btn('“수학은 몇 번까지 풀었어?”', () => close('ask'), 'option')
        )
    )
  }
  function close(how) {
    const promised = day.word === 'promise',
      word = [...words, wave].find((w) => w.id === day.word)
    const ends = {
      listen: promised
        ? [
            6,
            again
              ? '붕어빵 봉투를 사이에 두고 걸었다. {아이}이/가 1교시부터 차례로 다 말했다. 듣다 보니 버스도 안 타고 집까지 걸어왔다.'
              : '붕어빵 세 개를 먹는 동안 {아이}이/가 1교시부터 4교시까지 다 말했다. 나는 옆에서 “그래서?” 하면서 듣기만 했다.',
          ]
        : [
            3,
            again
              ? '{아이}이/가 붕어빵 하나를 반으로 갈라 머리 쪽을 나한테 줬다. “{나}도 저녁 안 먹었지?” 하루 종일 시험 본 애가 나를 챙기니 목이 메었다.'
              : '붕어빵은 이미 식어 있었다. 그래도 {아이}이/가 맛있다면서 팥이 많은 머리 쪽을 나한테 줬다. 하루 종일 떨던 게 그때 좀 풀렸다.',
          ],
      bag: again
        ? [
            promised ? 1 : 3,
            '가방 안에 문제집이 그대로 있었다. “올해는 안 버렸어. 집에 가서 내 손으로 버릴 거야.” ' +
              (promised
                ? '얘기하다가 붕어빵 사 주기로 한 걸 깜빡해서 둘이 다시 사러 갔다.'
                : '문제집 묶을 끈은 내가 사다 주기로 했다.'),
          ]
        : [
            promised ? 1 : 3,
            promised
              ? '가방이 아침보다 가벼웠다. 문제집을 다 버리고 왔다고 했다. “얘기 듣는다며. 붕어빵은?” 가방에 정신이 팔려서 사 오기로 한 붕어빵을 잊고 있었다.'
              : '가방이 아침보다 가벼웠다. 문제집을 교문 앞에 다 버리고 왔다고 했다. 아깝기는 했지만 그동안 얼마나 버리고 싶었겠나.',
          ],
      ask: [
        promised ? -7 : -4,
        (promised
          ? '“내 얘기부터 듣는다며.” '
          : before?.end === 'ask'
            ? '“작년이랑 똑같이 물어보네.” '
            : '“수학부터 물어보네.” ') +
          '{아이}이/가 앞서 걸었다. 차에서는 라디오에 예상 등급 컷 얘기가 나와서 얼른 껐다. 첫마디부터 점수를 물은 게 후회됐다.',
      ],
    }
    const [trust, text] = ends[how]
    const total = Math.round(
      trust +
        (word?.trust || 0) +
        kept() -
        (day.lid === 1 ? 0 : 1) +
        (day.hearts[2] ? 1 : 0) +
        (day.found ? 2 : 0)
    )
    s.flags.examDay = { word: day.word, place: day.place, lunch: kept(), end: how }
    award(
      {
        ask: '수능 날 저녁, 앞서 걷는 아이',
        bag: again ? '수능 날 저녁, 도로 들고 온 문제집' : '수능 날 저녁, 가벼워진 가방',
        listen: '수능 날 저녁, 붕어빵 봉투',
      }[how],
      text + ' 성적표는 12월에 나온다.',
      (total < 0 ? '신뢰' + total : '신뢰+' + total) +
        ' 스트레스-' +
        (how === 'ask' ? 1 : 5) +
        ' ' +
        places[day.place].fx +
        (day.mate ? ' 부부+2' : ''),
      { place: 'wayHome', who: 'me', face: how === 'ask' ? 'sulky' : 'giggle' },
      null,
      true
    )
  }
  // 하루를 짧게: 결과는 가운데로 맞춘다.
  function brief() {
    s.flags.examBonus = 0
    s.sat = csat(s)
    s.flags.examDay = { word: 'wave', place: 0, lunch: 2, end: 'bag' }
    award(
      '수능 날',
      '교문 앞에서 손만 흔들었다. 저녁에 나온 {아이}이/가 말했다. “' +
        examTalk() +
        '” 성적표는 12월에 나온다.',
      '신뢰+2 스트레스-4 체력-3',
      { place: 'gate', who: 'me', face: 'sleepy' },
      null,
      true
    )
  }
  acts[day.step]()
}
// 데리러 가는 길. 누르면 달리고 떼면 선다. 학교 앞과 빨간불, 뒷자리 떡볶이가 함께 움직인다.
function routeView() {
  const { t, el, sfx, talk, play, loop, after, pop, shake, hold, keyHint, sprite } = miniKit
  // 고등학생은 밤에 태워서 집으로 온다. 같은 길을 밤 모습으로 바꿔 쓴다.
  const night = year(s) >= 7,
    small = year(s) < 4,
    rain = pickupPlan(s, 0).raining,
    // 짝과 따로 사는 달에는 집에 기다리는 사람이 없다.
    apart = on(s, 'separate')
  // 밤에는 둘이 탄 차 안, 낮에는 학교 앞에서 기다리는 아이다.
  const scene = night
    ? { place: 'wayHome', who: 'me', face: 'home', tone: 'smile', alarm: 'chat' }
    : { place: 'gate', who: 'child', face: 'school', light: 'day', alarm: 'chat' }
  const w = night
    ? {
        name: '밤 12시 15분, {이름}',
        line: '“먹으면서 가도 돼? 집에 가면 바로 잘게. 진짜로.”',
        tag: '집에 가는 길',
        title: '12시 45분까지 우리 집으로',
        ask: '뭐부터 먹이면서 갈까요?',
        top: '12시 45분까지 집',
        road: '집까지 가는 길',
        goal: '우리 집',
        here: '집 앞이에요.',
        door: '시동을 끈다',
        hello: '“아, 타니까 살 것 같다. 가자.”',
        chatter: [
          '“내일 1교시가 체육이야. 말이 돼?”',
          '“나 휴대폰 두고 왔… 아, 손에 있네.”',
          apart ? '“거실 불 켜 놓고 나왔어? 아깝게.”' : '“거실 불 켜져 있다. {다른부모}도 안 자네.”',
        ],
        bites: ['“참치가 맨 밑에 다 몰려 있어.”', '“초코로 할걸.”', '“국물 찰랑찰랑해. 살살 가 줘.”'],
        bumps: ['“삼각김밥이 천장에 닿았어.”', '“빨대가 코에 들어갔어.”', '“이제 흘릴 국물도 없어.”'],
        zone: '“밤에도 시속 30이야? 아무도 없는데.”',
        caught: '“방금 번쩍한 거 번개 아니지?”',
        school: '학교 앞이에요. 아무도 없어도 시속 30까지예요.',
        good: [
          '{아이}이/가 배고팠는지 내 것까지 삼각김밥 두 개를 금방 다 먹었다. 앞으로는 넉넉히 사 와야겠다.',
          '딸기우유는 한 방울도 안 흘렸다. {아이}은/는 타자마자 몇 모금 마시더니 집에 올 때까지 잤다. 깨우기가 미안해서 주차장에서 조금 더 있다가 올라갔다.',
          apart
            ? '{아이}이/가 국물까지 다 마셨다. 창문을 다 열고 왔는데 아침에 차 문을 여니 라면 냄새가 먼저 나왔다.'
            : '{아이}이/가 국물까지 다 마셨다. 창문을 다 열고 왔는데 {짝}은/는 문을 열자마자 “라면 먹었지?” 했다.',
        ],
        late: '{아이}이/가 가방을 멘 채로 누웠다. 양치는 하고 자라고 하려고 들어갔더니 벌써 자고 있었다. 가방만 벗겨 주고 나왔다.',
        mop: ' 뒷자리에 쏟은 라면 국물은 이튿날 3만 원을 내고 닦았다.',
        spill: '뒷자리에 라면 국물이 쏟아졌다. 둘이 휴지로 닦아도 냄새가 안 빠졌다. 다음 날 박 부장까지 태우게 돼서 결국 3만 원을 내고 세차했다.',
        fine: ' 2주 뒤 과태료 고지서가 왔다. 밤이라 차가 없다고 마음을 놓은 게 잘못이다. ',
        end: { place: 'wayHome', who: 'me', face: 'sleepy' },
      }
    : {
        name: '{이름}의 문자',
        line: small ? '“나 끝남!! 5시 반까지 별관!! 배고파!!”' : '“끝남. 5시 반까지 별관. 배고픔”',
        tag: '데리러 가는 길',
        title: '5시 반까지 학원 별관으로',
        ask: '뭘 먹이면서 갈까요?',
        top: '5시 30분까지 별관',
        road: '학원까지 가는 길',
        goal: '학원 별관',
        here: '별관 앞이에요.',
        door: '문을 열어 준다',
        hello: small ? '“출발! 나 여기까지 뛰어왔어!”' : '“어, 가. 다 탔어.”',
        chatter: small
          ? [
              '“나 오늘 발표했다? 근데 한마디였어.”',
              '“{친구}은/는 벌써 도착했대. 걔는 날아다녀.”',
              '“저기다! 3층에 불 켜진 데!”',
            ]
          : [
              '“오늘 급식 별로였어. 그래서 배고픈 거야.”',
              '“{친구}은/는 벌써 도착했대.”',
              '“여기서 내려 줘. 앞에 애들 있어.”',
            ],
        bites: [
          '“이거 멸치 들었지. 방금 눈 마주쳤어.”',
          '“꽁다리는 {나} 줄게. 제일 맛있는 거야.”',
          '“국물 찰랑찰랑해. 살살 가 줘.”',
        ],
        bumps: ['“주먹밥이 천장에 닿았어.”', '“나 단무지 떨어뜨렸어.”', '“이제 흘릴 국물도 없어.”'],
        zone: '“여기 시속 30이야. 우리 학교 앞이잖아.”',
        caught: '“{나}, 방금 우리 교장 선생님 지나갔어.”',
        school: '학교 앞이에요. 아이들이 나오고 있어요.',
        good: [
          '{아이}이/가 주먹밥을 두 입에 먹고 내렸다. 급하게 싸느라 모양이 엉망이었는데 맛있다고 해 줘서 고마웠다.',
          '{아이}이/가 김밥 한 줄을 금방 다 먹었다. 점심을 제대로 안 먹은 모양이다. 내일은 두 줄 사야겠다.',
          '컵떡볶이 국물을 한 방울도 안 흘리고 도착했다. {아이}이/가 운전 잘한다고 박수를 쳐 줬다.',
        ],
        late: '늦었다고 혼나면 어떡하냐면서 {아이}이/가 뛰어 들어갔다. 학원에는 내가 늦는다고 문자를 보내 놨다.',
        spill: '뒷자리에 떡볶이 국물이 쏟아져서 빨간 자국이 남았다. {아이}이/가 휴지로 닦아도 안 지워졌다. 차를 산 지 얼마나 됐다고, 속이 쓰렸다.',
        mop: ' 뒷자리에 쏟은 떡볶이 국물은 이튿날 3만 원을 내고 지웠다.',
        fine: ' 2주 뒤 과태료 고지서가 왔다. 몇 분 빨리 가려다가 돈만 날렸다. ',
        end: { place: 'academy', who: 'child' },
      }
  // 간식 그림. 순서는 pickupSnacks 와 같다.
  const plates = [
    [
      [
        '......oo......',
        '.....owwo.....',
        '....owwwwo....',
        '...owwwwwwo...',
        '..owwwWwwwwo..',
        '.owwwkkkkwwwo.',
        'owwwwkkkkwwwwo',
        'oWWWWkkkkWWWWo',
        '.oooooooooooo.',
      ],
      { o: '#8d7c6c', w: '#fffdf4', W: '#dccfb4', k: '#2f4a3c' },
    ],
    [
      [
        '..kkk....kkk..',
        '.kwwwk..kwwwk.',
        'kwwyrwkkwwyrwk',
        'kwgpywkkwgpywk',
        'kwwrgwkkwwrgwk',
        '.kwwwk..kwwwk.',
        '..kkk....kkk..',
      ],
      { k: '#2f4a3c', w: '#fffdf4', y: '#f4c842', r: '#e4573a', g: '#6fa35b', p: '#f2a0a0' },
    ],
    [
      [
        '....rr..rr....',
        '..rrRwrrRwrr..',
        '.rRwwRRwwRRwr.',
        '.cccccccccccc.',
        '..cCCCCCCCCc..',
        '..cCrrrrrrCc..',
        '...cCCCCCCc...',
        '...cccccccc...',
      ],
      { r: '#c93a1f', R: '#f0633d', w: '#fff1dc', c: '#7d8aa8', C: '#eef1f6' },
    ],
  ]
  // 밤에는 딸기우유와 컵라면
  if (night) {
    plates[1] = [
      [
        '........s.....',
        '.......ss.....',
        '...kkkkskkk...',
        '..kwwwwwwwwk..',
        '..kppppppppk..',
        '..kpprgpprgk..',
        '..kpprrpprrk..',
        '..kppppppppk..',
        '..kwwwwwwwwk..',
        '..kkkkkkkkkk..',
      ],
      { k: '#a8546c', w: '#fffdf4', p: '#ffb9c9', r: '#e2466a', g: '#5fa06a', s: '#7d8aa8' },
    ]
    plates[2] = [
      [
        '...v...v...v..',
        '....v...v.....',
        '..yYyyYyyYyy..',
        '.kkkkkkkkkkkk.',
        '.kRRRRRRRRRRk.',
        '..kRwwRRwwRk..',
        '..kRRwwwwRRk..',
        '...kRRRRRRk...',
        '...kkkkkkkk...',
      ],
      { v: '#c9c1d6', y: '#ffd98a', Y: '#e8ab4a', k: '#7a2a2a', R: '#d8432f', w: '#fff3df' },
    ]
  }
  let slow = false
  function choose() {
    miniRun = null
    talk(scene, w.name, w.line)
    write(
      header(w.tag, w.title) +
        '<p class="mini-rule">누르고 있으면 달리고 떼면 서니까, 빨간불과 학교 앞에서는 손을 떼요.</p>' +
        keyHint('키보드로 할 때는 스페이스를 누르고 있으면 달려요.') +
        '<p class="mini-ask">' +
        (rain ? '비가 와서 브레이크가 조금 밀려요. ' : '') +
        w.ask +
        '</p><div class="mini-snacks">' +
        pickupSnacks
          .map((one) => (night ? one.night : one))
          .map((food, i) =>
            btn(
              sprite(...plates[i]) + '<b>' + food.name + '</b><small>' + food.note + '</small>',
              () => (slow ? walkThrough(i) : drive(i)),
              '',
              s.현금 < food.cost
            )
          )
          .join('') +
        '</div><div class="mini-pair">' +
        btn(
          (slow ? '✓ ' : '') + '천천히 하기',
          () => {
            slow = !slow
            choose()
          },
          slow ? 'mint' : 'pale'
        ) +
        btn(night ? '집에 가서 먹인다' : '버스로 가라고 한다', night ? fridge : bus, 'pale') +
        '</div>'
    )
  }
  function bus() {
    award(
      '혼자 탄 버스',
      '{아이}은/는 버스에 서서 빵으로 저녁을 때웠다고 한다. 하루쯤은 그냥 데리러 갈걸 그랬다.',
      '자율+3 피로+2 신뢰-1',
      { place: 'busStop', who: 'child', face: 'school' }
    )
  }
  function fridge() {
    award(
      '냉장고로 간 삼각김밥',
      '{아이}은/는 타자마자 잠들었다. 삼각김밥은 냉장고에 들어갔고, ' +
        (apart ? '아침에 내가 서서 두 개 다 먹었다.' : '아침에 {짝}이/가 두 개 다 먹었다.'),
      '피로-3 열정-1',
      { place: 'wayHome', who: 'me', face: 'sleepy' }
    )
  }
  // 길 위의 것들. 자리는 달마다 조금씩 다르다.
  const jit = (key, n) => Math.round((roll(s, key) - 0.5) * n)
  const zone = [90, 265 + jit('zone', 30)],
    bumps = [180 + jit('bump1', 30), 500 + jit('bump2', 50)],
    lamps = [375 + jit('lamp1', 30), 645 + jit('lamp2', 40), 850 + jit('lamp3', 30), 1030 + jit('lamp4', 30)],
    goal = 1160
  const cycle = [2700, 800, 2100],
    turnOf = (i, time) => {
      const at = (time + roll(s, 'phase' + i) * 5600) % 5600
      return at < cycle[0] ? 0 : at < cycle[0] + cycle[1] ? 1 : 2
    }
  const clock = (min) => pickupPlan(s, 0, { minutes: Math.floor(min), night }).arrive
  const pxPerMeter = 1.6,
    carX = 62
  // 도트 풍경. 한 화면은 가로 340, 세로 196 점이다.
  function paint(g, at, time, v, state) {
    const box = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(Math.round(x), Math.round(y), w, h)
    }
    const sky = night
      ? ['#191b38', '#23264c', '#33345f']
      : rain
        ? ['#76889a', '#8d9eac', '#a5b3bd']
        : ['#ffbf87', '#ffd2a0', '#ffe4bd']
    sky.forEach((c, i) => box(0, i * 36, 340, 37, c))
    if (night && !rain) {
      for (let i = 0; i < 16; i++) box((i * 67 + 21) % 340, (i * 29 + 5) % 52, 2, 2, '#8d8fbf')
      box(268, 12, 16, 16, '#ffe9b0')
      box(262, 10, 14, 14, sky[0])
    }
    const far = (at * pxPerMeter * 0.18) % 60
    for (let i = -1; i < 7; i++) {
      const h = 34 + ((i + 7) % 3) * 13
      box(i * 60 - far, 104 - h, 40, h, night ? '#2b2c55' : rain ? '#7f8f9e' : '#eeb08d')
      if (night)
        for (let y = 0; y < 3; y++)
          box(i * 60 - far + 8 + ((i + y + 7) % 3) * 9, 111 - h + y * 12, 5, 5, '#c9a65e')
    }
    // 상가 줄. 같은 자리에서는 늘 같은 가게가 보인다.
    const names = night
        ? ['치킨', '편의점', '독서실', '국밥', 'PC방', '세탁소', '노래방', '약국']
        : ['수학', '김밥', '영어', '태권도', '문구', '피아노', '논술', '약국'],
      open = [1, 1, 1, 1, 1, 0, 1, 0],
      walls = night
        ? ['#4a4468', '#51425f', '#3f4568', '#4b4a62', '#48405f']
        : ['#f2cf98', '#d9a08a', '#b9c4d6', '#e8dcc0', '#c9a7b8'],
      signs = night
        ? ['#d8523f', '#1fa384', '#3f7fd8', '#9a6fd0', '#e0619c']
        : ['#994235', '#23806c', '#3767b5', '#7a5fa5', '#c2578b']
    const near = at * pxPerMeter * 0.62,
      first = Math.floor(near / 72)
    g.textAlign = 'center'
    g.font = '700 11px Gal, monospace'
    for (let i = first - 1; i < first + 7; i++) {
      const k = ((i % 40) + 40) % 40,
        x = i * 72 - near,
        h = 50 + (k % 4) * 9
      box(x, 118 - h, 66, h, walls[k % 5])
      for (let y = 0; y < Math.floor((h - 34) / 13); y++)
        for (let n = 0; n < 4; n++) {
          const dark = night && (k * 5 + y * 3 + n * 7) % 4
          box(
            x + 7 + n * 14,
            124 - h + y * 13,
            8,
            8,
            dark ? '#33304e' : night || rain ? '#ffe39a' : '#8b6b7a'
          )
        }
      // 밤에는 문 닫은 가게의 간판이 꺼져 있다.
      const shut = night && !open[k % 8]
      box(x + 3, 84, 60, 15, shut ? '#3a3654' : signs[(k * 3) % 5])
      g.fillStyle = shut ? '#77729a' : '#fff6df'
      g.fillText(names[k % 8], x + 33, 95.5)
      box(x + 8, 101, 20, 17, night ? '#2d2a45' : '#5a4757')
      box(x + 34, 101, 24, 13, shut ? '#2d2a45' : '#ffe6b0')
    }
    // 길과 차선
    box(0, 118, 340, 9, night ? '#6a6484' : '#d9cbb6')
    box(0, 127, 340, 69, night ? '#2f2d47' : '#57536a')
    const px = (m) => carX + (m - at) * pxPerMeter
    box(px(zone[0]), 127, (zone[1] - zone[0]) * pxPerMeter, 69, night ? '#6e3640' : '#9c4a40')
    const dash = (at * pxPerMeter) % 44
    for (let i = -1; i < 9; i++) box(i * 44 - dash, 160, 24, 4, '#f0dba8')
    g.font = '700 26px Gal, monospace'
    g.fillStyle = '#fff3df'
    for (const m of [zone[0] + 34, zone[1] - 40]) g.fillText('30', px(m), 183)
    for (const [m, text] of [
      [zone[0], '어린이 보호구역'],
      [zone[1], '해제'],
    ]) {
      const x = px(m)
      box(x - 2, 74, 4, 50, '#6a6478')
      box(x - 42, 58, 84, 18, m === zone[0] ? '#e0a526' : '#8a8496')
      g.fillStyle = '#2f2538'
      g.font = '700 11px Gal, monospace'
      g.fillText(text, x, 71)
    }
    for (const m of bumps) {
      const x = px(m)
      for (let i = 0; i < 6; i++) box(x + i * 5, 128, 5, 66, i % 2 ? '#fff3df' : '#e0a526')
    }
    lamps.forEach((m, i) => {
      const x = px(m),
        on = turnOf(i, time)
      for (let n = 0; n < 5; n++) box(x + 10 + n * 9, 129, 5, 64, '#efe7d8')
      box(x, 128, 4, 66, '#fff')
      box(x + 58, 62, 5, 64, '#4b4559')
      box(x + 14, 58, 49, 5, '#4b4559')
      box(x + 2, 50, 44, 18, '#29243a')
      ;['#37d08a', '#ffd057', '#ff5b4d'].forEach((c, n) =>
        box(x + 32 - n * 13, 54, 10, 10, on === n ? c : '#4a445c')
      )
    })
    const door = px(goal + 26)
    box(door, 22, 120, 96, night ? '#5a5684' : '#4b4a72')
    // 밤의 우리 집은 거실 한 칸만 불이 켜져 있다.
    for (let y = 0; y < 3; y++)
      for (let n = 0; n < 5; n++)
        box(door + 9 + n * 22, 54 + y * 16, 14, 9, night && (y !== 1 || n !== 3) ? '#37345a' : '#ffe08a')
    box(door + 14, 28, 92, 20, '#ff9e79')
    g.fillStyle = '#2f2538'
    g.font = '700 14px Gal, monospace'
    g.fillText(w.goal, door + 60, 43)
    // 전조등 불빛과 우리 차
    if (night)
      for (let n = 0; n < 6; n++)
        box(carX + 30 + n * 15, 148 - n * 2, 15, 26 + n * 5, 'rgba(255,221,130,' + (0.36 - n * 0.054) + ')')
    const hop =
        state.hop > 0 ? Math.sin(state.hop * 0.03) * 6 : v > 4 ? Math.round(Math.sin(time * 0.02)) * 0.6 : 0,
      y = 130 - hop
    box(carX - 48, 174, 78, 4, '#3f3b52')
    box(carX - 50, y + 17, 80, 22, '#d9694a')
    box(carX - 36, y, 48, 18, '#d9694a')
    box(carX - 32, y + 4, 19, 13, '#d8f0f3')
    box(carX - 10, y + 4, 18, 13, '#d8f0f3')
    box(carX - 27, y + 7, 9, 10, '#f3c9a5')
    box(carX - 28, y + 4, 11, 5, '#4a3140')
    box(carX - 4, y + 7, 9, 10, '#f3c9a5')
    box(carX - 5, y + 4, 11, 5, '#6b6470')
    if (state.spill) box(carX - 30, y + 14, 14, 4, '#e2331f')
    box(carX + 24, y + 22, 6, 6, '#fff1a8')
    box(carX - 50, y + 22, 5, 7, v < state.lastV - 0.2 || v < 1 ? '#ff3b30' : '#8c2f2a')
    for (const w of [-34, 14]) {
      box(carX + w - 8, y + 33, 17, 13, '#2a2733')
      const spin = Math.floor(at / 6) % 2
      box(carX + w - 2 - spin, y + 37 - spin, 5 + spin * 2, 5 + spin * 2, '#c9c4d4')
    }
    if (rain)
      for (let i = 0; i < 46; i++)
        box(
          ((i * 97 - time * 0.12 - at * 0.8) % 340) + (i % 2 ? 340 : 0),
          (i * 41 + time * 0.36) % 196,
          1,
          7,
          '#dfeaf3aa'
        )
    // 남은 길
    box(0, 191, 340, 5, '#2f2b42')
    box(0, 191, 340 * Math.min(1, at / goal), 5, '#ffce72')
    if (state.flash > 0) {
      g.globalAlpha = Math.min(1, state.flash / 160)
      box(0, 0, 340, 196, '#ffffff')
      g.globalAlpha = 1
    }
  }
  function board(snack) {
    play(scene, w.name, w.line)
    write(
      '<div class="mini-top"><span>' +
        w.top +
        '</span><b data-m="time">' +
        clock(0) +
        '</b></div><div class="mini-road" data-m="road">' +
        '<canvas width="680" height="392" role="img" aria-label="' +
        w.road +
        '"></canvas>' +
        '<div class="mini-speed" data-m="speed"></div></div>' +
        '<p class="mini-back" data-m="back"></p><div data-m="foot"></div>'
    )
    const g = el('road').querySelector('canvas').getContext('2d')
    g.scale(2, 2)
    g.imageSmoothingEnabled = false
    return g
  }
  // 뒷자리에서 들리는 말. 표지판을 가리지 않게 길 아래에 띄운다.
  function voice(text, bad) {
    const box = el('back')
    if (!box) return
    box.innerHTML = t(text)
    box.className = 'mini-back' + (bad ? ' bad' : '')
    miniKit.flash(box, 'mini-hit', 300)
  }
  const state = { hop: 0, flash: 0, spill: false, shots: 0, lastV: 0 }
  function bumpHit(snack) {
    state.hop = 105
    shake('road')
    sfx('bad')
    if (snack === 2 && !state.spill) {
      state.spill = true
      voice('“{나}, 국물! 국물!”', true)
    } else voice(w.bumps[snack], true)
  }
  function shot(text) {
    state.shots++
    state.flash = 260
    sfx('stamp')
    pop('road', '찰칵! 단속 카메라', 'bad')
    voice(text, true)
  }
  function drive(snack) {
    const g = board(snack),
      top = rain ? 46 : 52
    let at = 0,
      v = 0,
      time = 0,
      on = false,
      fast = 0,
      caught = false,
      told = 0,
      said = 0
    const talkAt = [
      [300, w.chatter[0]],
      [540, w.bites[snack]],
      [760, w.chatter[1]],
      [960, w.chatter[2]],
    ]
    el('foot').innerHTML =
      '<button type="button" class="gold wide mini-pedal" data-m="pedal" data-hold>누르고 있으면 달려요</button>'
    const press = (down) => {
      on = down
      el('pedal')?.classList.toggle('down', down)
    }
    hold(
      'pedal',
      () => press(true),
      () => press(false)
    )
    hold(
      'road',
      () => press(true),
      () => press(false)
    )
    voice(w.hello)
    loop(
      (dt) => {
        const sec = dt / 1000,
          before = at
        time += dt
        state.lastV = v
        v = on ? Math.min(top, v + 46 * sec) : Math.max(0, v - (rain ? 62 : 82) * sec)
        at = Math.min(goal, at + v * 1.36 * sec)
        state.hop = Math.max(0, state.hop - dt)
        state.flash = Math.max(0, state.flash - dt)
        const crossed = (m) => before < m && at >= m
        const inZone = at > zone[0] && at < zone[1]
        if (crossed(zone[0] - 62)) voice(w.zone)
        fast = inZone && v > 35 ? fast + dt : 0
        if (fast > 480 && !caught) {
          caught = true
          shot(w.caught)
        }
        for (const m of bumps) if (crossed(m) && v > 31) bumpHit(snack)
        lamps.forEach((m, i) => {
          if (crossed(m) && turnOf(i, time) === 2) shot('“방금 빨간불이었어.”')
          if (!told && m - at < 90 && m > at && turnOf(i, time) === 1) {
            told = 1
            voice('“노란불은 서라는 거랬어.”')
          }
        })
        while (said < talkAt.length && at > talkAt[said][0]) voice(talkAt[said++][1])
        el('time').textContent = clock(time / 1000)
        el('time').classList.toggle('mini-late', time > 27000)
        const speed = el('speed')
        speed.textContent = Math.round(v)
        speed.className = 'mini-speed' + (inZone && v > 32 ? ' over' : '')
        paint(g, at, time, v, state)
        if (time > 45000 || at >= goal) arrive(snack, Math.min(40, Math.floor(time / 1000)))
      },
      (key, down) => key === ' ' && press(down)
    )
  }
  function arrive(snack, minutes) {
    miniRun = { clock: miniClock() }
    const plan = pickupPlan(s, snack, { minutes, night, spill: state.spill, shots: state.shots })
    sfx(plan.margin >= 0 ? 'success' : 'fail')
    pop('road', plan.arrive + ' 도착', plan.margin >= 0 ? 'good' : 'bad')
    el('foot').innerHTML =
      '<p class="mini-rule">' +
      (plan.margin > 0
        ? w.here + ' ' + plan.margin + '분 남았어요.'
        : plan.margin
          ? w.here + ' ' + -plan.margin + '분 늦었어요.'
          : w.here + ' 딱 맞춰 왔어요.') +
      '</p>' +
      btn(w.door, () => finish(snack, plan), 'gold wide')
  }
  function finish(snack, plan) {
    // 늦은 데다 국물까지 쏟았으면 돈이 왜 나갔는지도 같이 적는다.
    const body =
        plan.margin < 0 ? w.late + (state.spill ? w.mop : '') : state.spill ? w.spill : w.good[snack],
      face = plan.margin < 0 ? 'startled' : state.spill ? 'uneasy' : 'giggle'
    award(
      plan.arrive + (night ? ', 집 앞' : ', 별관 앞'),
      body + (state.shots ? w.fine + '과태료는 ' + plan.fine + '만 원이었다.' : ''),
      plan.fx,
      { face, ...w.end }
    )
  }
  // 천천히 하기: 길에서 만나는 일마다 멈춰서 고른다.
  function walkThrough(snack) {
    const g = board(snack)
    const stops = [
      [zone[0] - 20, w.school, '시속 30 아래로 간다', 5, '그냥 달린다', () => shot(w.caught)],
      [
        bumps[0] - 14,
        '방지턱이 있어요. {아이}이/가 뒤에서 먹고 있어서 쏟을 수 있어요.',
        '살살 넘는다',
        1,
        '그냥 넘는다',
        () => bumpHit(snack),
      ],
      [lamps[0] - 14, '노란불로 바뀌었어요.', '선다', 2, '빨리 지나간다', () => shot('“방금 빨간불이었어.”')],
      [bumps[1] - 14, '방지턱이 또 있어요.', '살살 넘는다', 1, '그냥 넘는다', () => bumpHit(snack)],
      [
        lamps[2] - 14,
        '빨간불이에요. 앞차가 없어요.',
        '기다린다',
        2,
        '그냥 간다',
        () => shot('“방금 빨간불이었어.”'),
      ],
    ]
    let minutes = 6,
      at = 0
    const show = () => {
      el('time').textContent = clock(minutes)
      paint(g, at, 0, 0, state)
    }
    const step = (i) => {
      state.hop = state.flash = 0
      if (i === stops.length) {
        at = goal
        show()
        return arrive(snack, minutes)
      }
      const [where, text, safe, cost, rush, bad] = stops[i]
      at = where
      minutes += 2
      show()
      voice([w.hello, w.chatter[0], w.bites[snack], w.chatter[1], w.chatter[2]][i])
      el('foot').innerHTML =
        '<p class="mini-rule">' +
        t(text) +
        '</p><div class="mini-pair">' +
        btn(
          safe + '<small>' + cost + '분 더 걸려요</small>',
          () => {
            minutes += cost
            sfx('good')
            step(i + 1)
          },
          'mint'
        ) +
        btn(
          rush,
          () => {
            bad()
            el('foot').innerHTML = ''
            after(900, () => step(i + 1))
          },
          'pale'
        ) +
        '</div>'
    }
    step(0)
  }
  choose()
}
// 어렵게 꺼낸 이야기를 끝까지 듣는다. 고개를 숙이고 있으면 아직 할 말이 남은 것이다.
// 흡연 이야기(id 에 smok 이 든 이야기)에서 왔으면 그 말을, 아니면 어느 고민에나 맞는 말을 한다.
function talkView(item = {}) {
  const { t, el, sfx, play, loop, pop, shake, flash, bust, keyHint } = miniKit
  const scene = { place: 'room', who: 'me', face: 'uneasy', tone: 'listen' }
  // 어느 이야기에서 왔는지에 따라 아이가 할 말이 다르다.
  // beats 는 [먼저 하는 말, 뜸을 들인 뒤에 하는 말, 내 입에서 튀어나오려는 말], steps 는 다 듣고 나서 고르는 말.
  const scripts = {
    smok: {
      open: '“화내지 말고 들어 줄 수 있어?”',
      door: '방문이 손바닥만큼 열렸다. ',
      ask: '“그럼 이제 어떻게 해?”',
      beats: [
        ['그 담배, 맡아 준 거 아니야.', '나도 세 번 피워 봤어.', '내가 그럴 줄 알았다.'],
        ['처음에는 싫다고 했어.', '자꾸 주니까 그냥 받았어.', '누가 줬는데? 이름 대 봐.'],
        ['목이 아프기만 했어.', '근데 자꾸 생각나.', '그게 뭐가 좋다고.'],
        ['안 따라가면 될 줄 알았어.', '혼자 남는 게 더 무서웠어.', '걔네랑 다시는 놀지 마.'],
        ['{나} 화났어?', '걔네가 또 부르면 뭐라고 해야 돼?', '내가 지금 화 안 나게 생겼어?'],
      ],
      steps: [
        [
          '“싫다고 하는 말, 같이 연습할래?”',
          '자율+3',
          '“‘나 목 아파’ 하고 먼저 갈래.” 걔네가 또 담배를 주면 그렇게 말하기로 하고 둘이서 소리 내어 연습했다. 보건소 금연 상담은 목요일로 잡았다.',
        ],
        [
          '“담임 선생님께 사실대로 말씀드리자. 같이 갈게.”',
          '신뢰+2 체력-2',
          '“교무실 문 앞까지만 같이 가.” 그러기로 했다. 목요일부터는 보건소 금연 상담도 둘이 다닌다.',
        ],
        [
          '“보건소 금연 상담부터 받아 보자.”',
          '스트레스-3 체력-2',
          '다음 날 보건소에 전화해 보니 중학생도 무료라고 했다. “목요일은 돼.” {아이}이/가 먼저 날을 골랐다.',
        ],
      ],
      pass: '내일 얘기하자고 했더니 {아이}이/가 “응” 하고 문을 닫았다. 다음 날 아침에 내가 먼저 그 방문을 두드렸다. 보건소 금연 상담은 목요일로 잡았다.',
    },
    left: {
      open: '“오늘 있었던 일 말해도 돼?”',
      door: '밤마다 학교 얘기를 들어 주기로 하고 사흘째다. 불을 끄려는데 {아이}이/가 불렀다. ',
      ask: '“이제 불 꺼도 돼.”',
      beats: [
        ['오늘은 별일 없었어.', '급식을 혼자 먹었어.', '왜 혼자 먹었어?'],
        ['{친구}은/는 눈 마주치면 딴 데 봐.', '미안해서 그러는 것 같아.', '내가 {친구}한테 전화할까?'],
        ['나만 없는 단톡방에 오늘은 내 얘기가 다섯 줄 올라왔대.', '어제는 더 많았어.', '그걸 왜 세고 있어?'],
        ['선생님이 어디 아프냐고 물어봤어.', '안 아프다고 했어.', '그때 말을 했어야지.'],
        ['{나} 내일도 물어볼 거야?', '물어봐 줘. 안 물어보면 그냥 잘 것 같아.', '그래, 얼른 자.'],
      ],
      steps: [
        [
          '“내일도 이 시간에 올게.”',
          '신뢰+2',
          '{아이}이/가 “열 시 반에 와” 했다. 싫다고 할 줄 알았는데 다음 날에도 안 자고 기다리고 있었다.',
        ],
        [
          '“선생님한테 말할 날은 네가 정해.”',
          '자율+3',
          '“조금만 더 있다가.” 당장 전화하고 싶었지만 재촉하지 않기로 했다. 그 대신 학교폭력 상담 전화 117은 둘 다 외웠다.',
        ],
        [
          '“잠들 때까지 옆에 있을까?”',
          '스트레스-4 체력-2',
          '“애도 아니고.” 그러면서 {아이}이/가 의자를 침대 옆으로 끌어다 놨다. 잠들 때까지 손을 잡고 있었다. 이렇게 재워 본 게 몇 년 만인지 모르겠다.',
        ],
      ],
      pass: '내일 얘기하자고 했더니 {아이}이/가 “응” 하고 불을 껐다. 다음 날 밤에는 내가 먼저 그 방문을 두드렸다. 어제 얘기랑 오늘 얘기를 한꺼번에 들었다.',
    },
    plain: {
      open: '“화내지 말고 들어 줄 수 있어?”',
      door: '방문이 손바닥만큼 열렸다. ',
      ask: '“그럼 이제 어떻게 해?”',
      beats: [
        ['별일은 아니야.', '좀 됐어. 말하려다가 계속 못 했어.', '무슨 일인데? 누가 그랬어?'],
        ['학교에서는 그냥 웃었어.', '집에 오니까 눈물이 나.', '울 일은 아니지 않아?'],
        ['이제 괜찮아.', '아니다. 안 괜찮아.', '그래, 괜찮으면 됐네.'],
        ['선생님한테는 말 안 했어.', '일이 커질까 봐.', '왜 말을 안 해?'],
        ['{나} 바빠?', '나 이거 어떻게 하면 돼?', '잠깐만, 이거 하나만 보내고.'],
      ],
      steps: [
        [
          '“내일 선생님께 같이 말씀드리자.”',
          '신뢰+2 체력-2',
          '내일 4시에 학교로 가기로 했다. {아이}이/가 “들어가는 건 내가 먼저” 했다.',
        ],
        [
          '“네가 먼저 해 볼래? 옆에 있을게.”',
          '자율+3',
          '{아이}이/가 할 말을 세 줄로 줄였다. 내일 점심시간에 선생님께 말씀드리고, 안 되면 바로 나한테 전화하기로 했다.',
        ],
        [
          '“오늘은 여기까지. 밥부터 먹자.”',
          '스트레스-4',
          '된장찌개를 데웠다. {아이}이/가 두 그릇을 먹었다. 어떻게 할지는 내일 아침에 정하기로 했다.',
        ],
      ],
      pass: '내일 얘기하자고 했더니 {아이}이/가 “응” 하고 문을 닫았다. 다음 날 아침에 내가 먼저 그 방문을 두드렸다. 학교 상담은 목요일 4시로 잡았다.',
    },
  }
  const { open, door, ask, beats, steps, pass } = scripts[/smok|left/.exec(item.from || '')?.[0] || 'plain']
  const counts = ['', '한', '두', '세', '네', '다섯']
  let heard = 0
  function board() {
    play(scene, '{아이}의 방', open)
    write(
      '<div class="mini-top"><span>끝까지 듣기</span><b data-m="step"></b></div>' +
        '<div class="mini-listen near night"><div data-m="kid"></div>' +
        '<p class="mini-line" data-m="said"></p></div>' +
        '<div class="mini-pair mini-reply" data-m="act"></div>'
    )
  }
  const face = (pose) => (el('kid').innerHTML = bust(pose))
  function live(n = 0) {
    if (n === beats.length) return next()
    const [first, second, urge] = beats[n].map(t),
      wait = 1500 + roll(s, 'hush' + n) * 1300
    let time = 0,
      shown = '',
      over = false,
      lifted = 0
    el('step').textContent = n + 1 + ' / ' + beats.length
    el('act').innerHTML =
      btn('“' + urge + '”', () => cut(true), 'pale') + btn('“응.”', () => answer(), 'gold')
    const itch = el('act').firstChild
    face('down')
    const say = (text) => {
      if (text === shown) return
      shown = text
      el('said').textContent = text ? '“' + text + '”' : ''
    }
    const go = (line, ms) => {
      over = true
      miniRun = { clock: miniClock() }
      el('act').innerHTML = ''
      if (line) say(line)
      miniKit.after(ms, () => live(n + 1))
    }
    function cut(mine) {
      if (over) return
      sfx('bad')
      shake('said')
      face('down')
      go(mine ? '…아니야. 됐어.' : '…아직 말하는 중인데. 아니야, 됐어.', 1500)
    }
    function answer() {
      if (over) return
      if (!lifted) return cut(false)
      heard++
      sfx('good')
      pop('act', '끄덕', 'good')
      go('', 750)
    }
    const a = first.length * 75,
      b = a + wait,
      c = b + second.length * 75
    loop(
      (dt) => {
        if (over) return
        time += dt
        if (time < a) say(first.slice(0, Math.ceil(time / 75)))
        else if (time < b) {
          // 말이 끊기면 내 입이 근질거린다. 끼어들 말이 점점 커진다.
          say(first + ' …')
          itch.classList.add('itch')
          itch.style.setProperty('--itch', (1 + ((time - a) / wait) * 0.13).toFixed(3))
        } else if (time < c) say(first + ' … ' + second.slice(0, Math.ceil((time - b) / 75)))
        else if (time > c + 420) {
          if (!lifted) {
            lifted = time
            itch.classList.remove('itch')
            say(first + ' … ' + second)
            face('up')
            flash('kid', 'mini-hit', 300)
            sfx('tick')
          }
          if (time - lifted > 3400) {
            sfx('sad')
            go('…듣고 있어?', 1400)
          }
        }
      },
      (key, down) => down && ['Enter', ' '].includes(key) && answer()
    )
  }
  // 천천히 하기: 시계 없이 기다릴지 대답할지만 고른다.
  function calmly(n = 0, more = false) {
    if (n === beats.length) return next()
    const [first, second, urge] = beats[n].map(t)
    el('step').textContent = n + 1 + ' / ' + beats.length
    face(more ? 'up' : 'down')
    el('said').textContent = more ? '“' + first + ' … ' + second + '”' : '“' + first + ' …”'
    const cut = () => {
      sfx('bad')
      el('said').textContent = '“…아니야. 됐어.”'
      face('down')
      el('act').innerHTML = btn('물을 한 잔 건넨다', () => calmly(n + 1), 'gold wide')
    }
    el('act').innerHTML = more
      ? btn(
          '“응.”',
          () => {
            heard++
            sfx('good')
            calmly(n + 1)
          },
          'gold wide'
        )
      : btn('더 기다린다', () => calmly(n, true), 'mint') + btn('“' + urge + '”', cut, 'pale')
  }
  function next() {
    miniRun = { clock: miniClock() }
    el('step').textContent = ''
    face('up')
    el('said').textContent = ask
    el('act').innerHTML = steps.map((v, i) => btn(t(v[0]), () => finish(i), 'option wide')).join('')
  }
  function finish(i) {
    const [, fx, then] = steps[i],
      grade = heard >= 4 ? 2 : heard >= 2 ? 1 : 0
    const listened = [
      '내가 자꾸 말을 끊어서 {아이}은/는 반만 말하고 이불을 덮었다. 나머지는 문밖에서 사과한 다음에 들었다. ',
      '내가 중간에 {아이} 말을 ' + counts[beats.length - heard] + ' 번 끊었다. 끊긴 대목은 나중에 다시 들었다. ',
      '{아이}이/가 다 말할 때까지 20분이 걸렸다. 나는 “응”만 ' + counts[heard] + ' 번 했다. ',
    ][grade]
    award(
      ['다시 물어본 밤', '반쯤 들은 밤', '끝까지 들어 준 밤'][grade],
      listened + then,
      ['스트레스+3 신뢰-1', '신뢰+3 스트레스-2', '신뢰+7 스트레스-4'][grade] + ' ' + fx,
      { ...scene, face: grade ? 'home' : 'quiet' },
      null,
      grade === 2
    )
  }
  miniKit.intro({
    scene,
    name: '{이름}',
    line: door + open,
    tag: '{아이}의 방',
    title: '끝까지 듣기',
    rule: '{아이}이/가 고개를 들 때까지 기다렸다가 “응.”을 눌러요.',
    art:
      '<div class="mini-poses night"><span>' +
      bust('down') +
      '아직 할 말이 있어요</span><span>' +
      bust('up') +
      '지금이에요</span></div>' +
      keyHint('스페이스를 눌러도 “응.” 하고 대답해요.'),
    start: '침대 끝에 앉는다',
    go: () => {
      board()
      live()
    },
    slow: () => {
      board()
      calmly()
    },
    skip: '“내일 얘기하자”고 한다',
    pass: () =>
      award('내일로 미룬 이야기', pass, '신뢰-2 스트레스+2', { ...scene, place: 'shutDoor', who: 'meOnly' }),
  })
}
// 피부과. 여드름 얘기는 우리끼리만 하기로 했다. 문제는 내 목소리 크기다.
function clinicView() {
  const { t, el, sfx, play, loop, pop, shake, hold, bust, sprite, keyHint } = miniKit
  const scene = { place: 'clinic', who: 'me', face: 'shy', tone: 'awkward' }
  // [누구, 그 사람의 말, 내가 할 말, 알맞은 크기, 작을 때, 클 때]
  const beats = [
    [
      '접수대',
      '“어디가 불편해서 오셨어요?”',
      '“여드름 때문에 왔어요.”',
      [30, 50],
      '“네? 어디요?”',
      '대기실 사람들이 다 들었다. {아이}이/가 창피해서 앞머리로 얼굴을 가렸다.',
      '접수대 선생님이 고개만 끄덕였다. 아무도 안 돌아봤다.',
    ],
    [
      '{이웃} 엄마',
      '“어머, 여기서 만나네! 누가 아파요?”',
      '“제가 점을 좀 빼려고요.”',
      [46, 66],
      '“뭐라고요? 잘 안 들려요.”',
      '너무 크게 말해서 더 수상해졌다. {아이}이/가 의자 뒤로 숨었다.',
      '{이웃} 엄마가 내 얼굴을 보더니 “아, 네” 했다. {아이}이/가 웃음을 참았다.',
    ],
    [
      '할머니 전화',
      '“애 얼굴은 좀 어떠냐?”',
      '“밖이에요. 이따 걸게요.”',
      [62, 80],
      '“뭐? 안 들린다. 크게 말해!”',
      '할머니보다 내가 더 크게 말했다. 간호사 선생님이 손가락을 입에 댔다.',
      '할머니가 알아들으시고 “그래, 밥은 먹었고?” 하셨다. 얼굴 얘기는 안 하고 잘 넘어갔다.',
    ],
  ]
  let at = 0,
    inside = 1,
    kept = 0,
    slow = false
  const people = ['#6b6470', '#4a3140', '#8a5a3a', '#33283c', '#a08a7a']
  const crowd = (look, coat = '#8a7fa5', heads = people) =>
    heads
      .map((hair) =>
        sprite(
          [
            '..hhhh..',
            '.hhhhhh.',
            '.hffffh.',
            look ? '.wefwef.' : '.flffll.',
            '.ffffff.',
            '..ffff..',
            '.cccccc.',
            'cccccccc',
          ],
          { h: hair, f: '#f0c8a6', w: '#ffffff', e: '#2c2133', l: '#a87f6c', c: coat }
        )
      )
      .join('')
  const face = (pose, look) => {
    el('kid').innerHTML = bust(pose)
    el('crowd').innerHTML = at < beats.length + inside ? crowd(look) : crowd(true, '#ffffff', ['#5a5464'])
  }
  function board() {
    play(scene, '피부과 대기실', '“여드름 얘기 큰 소리로 하지 마. 진짜로.”')
    write(
      '<div class="mini-top"><span data-m="who"></span><b data-m="step"></b></div>' +
        '<div class="mini-crowd" data-m="crowd"></div>' +
        '<div class="mini-listen"><div data-m="kid"></div><p class="mini-line" data-m="said">' +
        '</p></div>' +
        '<div class="mini-voice"><small>작게</small><div><span data-m="zone"></span>' +
        '<i data-m="needle"></i></div>' +
        '<small>크게</small></div><div data-m="act"></div>'
    )
    ask()
  }
  function ask(again = '') {
    if (at === beats.length) return doctor()
    const [who, line, mine, [low, high]] = beats[at]
    el('who').innerHTML = t(who)
    el('step').textContent = at + 1 + ' / 4'
    if (!again) face('uneasy', false)
    el('said').innerHTML = t(again || line)
    el('zone').style.left = low + '%'
    el('zone').style.width = high - low + '%'
    el('needle').style.left = '0%'
    if (slow) {
      el('act').innerHTML =
        '<p class="mini-rule">' +
        t(mine) +
        '</p><div class="mini-pair three">' +
        [
          ['아주 작게', low - 12],
          ['알맞게', (low + high) / 2],
          ['크게', high + 14],
        ]
          .map(([name, v]) => btn(name, () => said(v), 'pale'))
          .join('') +
        '</div>'
      return
    }
    el('act').innerHTML =
      '<button type="button" class="gold wide mini-pedal" data-m="mic">' +
      t(mine) +
      '<small>누르고 있으면 목소리가 커져요. 초록 칸에서 손을 떼요</small></button>'
    talkLoud((v) => said(v))
  }
  // 누르고 있는 동안 목소리가 커진다. 커질수록 빨라져서 마음만큼 안 된다.
  function talkLoud(end, limitMs = 0, out = null) {
    let voice = 0,
      on = false,
      done = false,
      time = 0
    const press = (down) => {
      if (done) return
      if (down) on = true
      else if (on) {
        done = true
        miniRun = { clock: miniClock() }
        end(voice)
      }
      el('mic')?.classList.toggle('down', down)
    }
    hold(
      'mic',
      () => press(true),
      () => press(false)
    )
    loop(
      (dt) => {
        if (done) return
        time += dt
        if (on) {
          const before = Math.floor(voice / 12)
          voice = Math.min(100, voice + dt * (0.034 + voice * 0.0007))
          el('needle').style.left = voice + '%'
          if (Math.floor(voice / 12) !== before) sfx('tick')
          if (voice >= 100) press(false)
        } else if (limitMs && time > limitMs) {
          done = true
          miniRun = { clock: miniClock() }
          out()
        }
      },
      (key, down) => key === ' ' && press(down)
    )
  }
  function said(v) {
    const [, , , [low, high], small, loud, fine] = beats[at]
    el('needle').style.left = v + '%'
    if (v < low) {
      sfx('tap')
      return ask(small)
    }
    const ok = v <= high
    if (ok) kept++
    sfx(ok ? 'good' : 'bad')
    face(ok ? 'giggle' : 'down', !ok)
    ok ? pop('said', '딱 좋아요', 'good') : shake('crowd')
    el('said').innerHTML = t(ok ? fine : loud)
    at++
    el('act').innerHTML = btn(at < beats.length ? '다음 사람' : '진료실로 들어간다', () => ask(), 'gold wide')
  }
  // 마지막 사람은 의사 선생님이다. 이번에는 내가 말할 차례가 아니다.
  function doctor() {
    const quiet = () => {
      kept++
      sfx('heart')
      face('talk', false)
      el('said').innerHTML = t(
        '{아이}이/가 대답했다. “작년 겨울부터요. 마스크 쓰면서 심해졌어요.” 나는 처음 듣는 얘기였다.'
      )
      el('act').innerHTML = btn('끝까지 듣는다', finish, 'gold wide')
    }
    const butt = () => {
      sfx('bad')
      face('down', false)
      shake('said')
      el('said').innerHTML = t(
        '내가 먼저 대답했다. “한 1년 됐어요. 맨날 앞머리로 가려요.” {아이}이/가 바닥을 봤다.'
      )
      el('act').innerHTML = btn('진료실을 나온다', finish, 'gold wide')
    }
    inside = 0
    el('who').textContent = '의사 선생님'
    el('step').textContent = '4 / 4'
    el('zone').style.width = '0'
    el('needle').style.left = '0%'
    face('uneasy', false)
    el('said').innerHTML = t('선생님이 {아이}을/를 보고 물었다. “언제부터 그랬어요?”')
    if (slow) {
      el('act').innerHTML =
        '<div class="mini-pair">' +
        btn(t('{아이}이/가 대답하게 둔다'), quiet, 'pale') +
        btn('내가 대답한다', butt, 'pale') +
        '</div>'
      return
    }
    el('act').innerHTML =
      '<button type="button" class="gold wide mini-pedal" data-m="mic">“한 1년 됐어요.”' +
      '<small>말하려면 눌러요</small></button>'
    talkLoud(butt, 3600, quiet)
  }
  function finish() {
    const lines = [
      '대기실에서 우리 얘기를 모르는 사람이 없었다. {아이}은/는 창피했는지 집에 올 때까지 앞에서 혼자 걸었다.',
      '{아이}이/가 약봉지를 나한테 안 맡기고 자기 가방에 넣었다. 아직 좀 삐친 것 같다. 다음 진료는 2주 뒤다.',
      '“{나} 목소리 진짜 커. 그래도 두 번은 괜찮았어.” 다음 진료는 2주 뒤다.',
      '“오늘은 괜찮았어.” {아이}이/가 말했다. 약은 하루 두 번, 다음 진료는 2주 뒤다.',
      '“다음에도 같이 와.” {아이}이/가 그렇게 말해 줘서 기분이 좋았다. 약은 하루 두 번, 다음 진료는 2주 뒤다.',
    ]
    award(
      kept >= 3 ? '조용히 다녀온 병원' : '내 목소리가 너무 컸던 병원',
      lines[kept],
      '현금-4 스트레스-' +
        (kept >= 3 ? 5 : 3) +
        ' ' +
        ['신뢰-2', '', '신뢰+2', '신뢰+4', '신뢰+6'][kept] +
        ' 피로-2',
      { place: 'pharmacy', who: 'me', face: kept >= 3 ? 'home' : 'sulky' },
      null,
      kept === 4
    )
  }
  const start = (easy) => {
    slow = easy
    board()
  }
  miniKit.intro({
    scene,
    name: '피부과 앞 {이름}',
    line: '“여드름 얘기 큰 소리로 하지 마. {나} 목소리 진짜 커.”',
    tag: '피부과',
    title: '조용히 다녀온 병원',
    rule: '대답을 누르고 있으면 목소리가 커지니, 바늘이 초록 칸에 왔을 때 손을 떼요.',
    art: keyHint('스페이스를 누르고 있어도 돼요.'),
    start: '접수대로 간다',
    go: () => start(false),
    slow: () => start(true),
    skip: '접수까지만 해 주고 밖에서 기다린다',
    pass: () =>
      award(
        '혼자 들어간 진료실',
        '{아이}이/가 혼자 들어갔다 나왔다. “약 하루 두 번. 2주 뒤에 또 오래.” 나는 결제만 했다.',
        '현금-4 스트레스-3 자율+3 피로-2',
        { place: 'pharmacy', who: 'me', face: 'home' }
      ),
  })
}
// 거실에서 하는 발표 연습. 글자가 곧 목소리다: 작아지고, 빨라지고, 종이만 본다.
function rubricView(item = {}) {
  const { t, el, sfx, play, loop, pop, shake, flash, bust, mix, keyHint } = miniKit
  const age = year(s) < 4 ? 0 : year(s) < 7 ? 1 : 2,
    scene = { place: 'living', who: 'me', face: 'focus', tone: 'listen' }
  const [name, lines] = [
    [
      '우리 동네 치킨집 조사',
      [
        '안녕하세요. 저는 우리 동네 치킨집을 조사했습니다.',
        '걸어서 10분 안에 치킨집이 열한 개 있습니다.',
        '맛은 {친구}이/가 봤습니다. 아홉 집까지 먹었습니다.',
        '나머지 두 집은 용돈이 모자랐습니다.',
        '제일 오래된 집은 19년 됐습니다. 저보다 어른입니다.',
        '사장님은 하루에 닭을 마흔 마리 튀기십니다.',
        '다음에는 떡볶이집을 조사하겠습니다.',
      ],
    ],
    [
      '소설 「소나기」 발표',
      [
        '안녕하세요. 저는 「소나기」를 세 번 읽었습니다.',
        '소녀가 소년에게 “이 바보” 하고 조약돌을 던집니다.',
        '그건 욕이 아닙니다. 저도 처음엔 욕인 줄 알았습니다.',
        '소년은 그 조약돌을 주머니에 넣고 다닙니다.',
        '마지막에 소년은 자려고 누웠다가 부모님이 하는 말을 듣습니다.',
        '저는 그 부분이 제일 슬펐습니다.',
        '이상입니다. 질문은 짝한테 해 주세요.',
      ],
    ],
    [
      '우리 반 통학 실태 조사',
      [
        '저는 우리 반 스물여섯 명의 아침을 조사했습니다.',
        '열한 명은 걸어서, 일곱 명은 버스로 옵니다.',
        '여덟 명은 부모님 차로 옵니다. 이유는 거의 다 늦잠이었습니다.',
        '저도 늦잠을 자서 차로 오는 날이 많습니다.',
        '차에서는 말을 거의 안 한다고 했습니다.',
        '가장 많이 들은 말은 “빨리 내려”입니다.',
        '다음 달에는 저도 걸어와 보려고 합니다. 이상입니다.',
      ],
    ],
  ][age]
  // 첫 줄은 누구나 떨려서 작다. ok 는 그냥 들으면 되는 줄이다.
  const kinds = ['small', ...mix(['fast', 'down', 'ok', 'fast', 'small', 'down'], 'cue')],
    signs = [
      ['크게', 'small'],
      ['천천히', 'fast'],
      ['앞 보고', 'down'],
    ]
  let hits = 0,
    signed = 0, // 손짓을 한 번이라도 했나
    helped = 0, // 그 가운데 맞은 손짓
    timed = false
  function board(slow) {
    timed = !slow
    play(scene, name, '내일이 발표다. {아이}이/가 텔레비전 앞에 섰다.')
    write(
      '<div class="mini-top"><span>' +
        name +
        '</span><b data-m="step"></b></div>' +
        '<div class="mini-listen near"><div data-m="kid"></div>' +
        '<p class="mini-line" data-m="said"></p></div>' +
        '<div data-m="act"></div>'
    )
    slow ? calmly(0) : live(0)
  }
  const step = (n) => (el('step').textContent = n + 1 + ' / ' + lines.length)
  const dress = (kind) => {
    el('said').className = 'mini-line mini-' + kind
    el('kid').innerHTML = bust(kind === 'down' ? 'read' : 'talk')
  }
  function live(n) {
    if (n === lines.length) return finish()
    const line = t(lines[n]),
      kind = kinds[n],
      pace = kind === 'fast' ? 15 : 62,
      open = Math.max(line.length * pace, 1700) + 900
    let time = 0,
      shown = -1,
      fixed = 0,
      over = false
    step(n)
    dress(kind)
    el('act').innerHTML =
      '<div class="mini-pair three">' +
      signs.map(([word], i) => btn(word, () => sign(i), 'gold')).join('') +
      '</div>'
    const leave = (ms) => {
      over = true
      miniRun = { clock: miniClock() }
      miniKit.after(ms, () => live(n + 1))
    }
    function sign(i) {
      if (over || fixed) return
      signed++
      if (signs[i][1] === kind) {
        hits++
        helped++
        fixed = time
        sfx('good')
        pop('said', '좋아', 'good')
        dress('ok')
        return
      }
      sfx('bad')
      shake('kid')
      pop('said', kind === 'ok' ? '잘하고 있었는데' : '그거 아니고', 'bad')
      el('said').textContent = line
      leave(1000)
    }
    loop(
      (dt) => {
        if (over) return
        time += dt
        const n2 = fixed
          ? Math.floor(fixed / pace) + Math.floor((time - fixed) / 34)
          : Math.floor(time / pace)
        if (n2 !== shown && shown < line.length) {
          shown = Math.min(line.length, n2)
          el('said').textContent = line.slice(0, shown)
        }
        if (fixed && time - fixed > 950 && shown >= line.length) return leave(150)
        if (time > open && !fixed) {
          if (kind === 'ok') {
            hits++
            pop('said', '끄덕', 'good')
            sfx('tap')
          } else {
            sfx('bad')
            flash('said', 'mini-shake')
          }
          leave(500)
        }
      },
      (key, down) => down && '123'.includes(key) && sign(+key - 1)
    )
  }
  function calmly(n) {
    if (n === lines.length) return finish()
    step(n)
    dress(kinds[n])
    el('said').textContent = t(lines[n])
    el('act').innerHTML =
      '<div class="mini-pair">' +
      [...signs, ['그냥 듣는다', 'ok']]
        .map(([word, kind]) =>
          btn(
            word,
            () => {
              const ok = kind === kinds[n]
              if (ok) hits++
              sfx(ok ? 'good' : 'bad')
              dress('ok')
              el('act').innerHTML =
                '<p class="mini-rule">' +
                (ok
                  ? '맞아요. 잘 들려요.'
                  : '이번에는 ‘' +
                    [...signs, ['그냥 듣는다', 'ok']].find((v) => v[1] === kinds[n])[0] +
                    '’였어요.') +
                '</p>' +
                btn('다음 줄', () => calmly(n + 1), 'gold wide')
            },
            'pale'
          )
        )
        .join('') +
      '</div>'
  }
  function finish() {
    const n = hits >= 6 ? 3 : hits >= 4 ? 2 : hits >= 2 ? 1 : 0
    if (year(s) > 6) s.portfolio += n * 0.33
    s.flags.presentation = n
    // 구경만 했거나 손짓이 다 틀렸으면 아이는 고칠 데를 모르는 채로 끝난다.
    if (timed && !helped)
      return award(
        signed ? '손짓이 다 틀린 발표 연습' : '구경만 한 발표 연습',
        signed
          ? '내가 손짓을 할 때마다 {아이}이/가 발표를 멈췄다. “그거 아니라니까.” 맞게 한 손짓이 하나도 없었다. {아이}은/는 방에 들어가서 처음부터 혼자 다시 했다.'
          : '발표가 끝날 때까지 나는 손짓을 한 번도 안 했다. {아이}이/가 물었다. “{나}, 듣긴 들은 거야?” 어디를 고쳐야 할지 모르겠다면서 방에 들어가 밤늦게까지 혼자 연습했다.',
        '성실+2 스트레스+3',
        { place: 'living', who: 'child', face: 'sulky' }
      )
    const after = [
      '다음 날 {아이}이/가 말했다. “목소리가 작다고 선생님이 옆에 서 주셨어. 둘이 발표하는 것 같았어.”',
      '“3분짜리를 1분 50초에 끝냈어. 우리 반 신기록이래.” {아이}은/는 웃는데 나는 점수가 걱정됐다.',
      '“중간에 말이 빨라졌는데 {나} 손짓이 생각나서 천천히 했어.” 옆에서 봐 준 게 도움이 됐다니 뿌듯했다.',
      '“끝까지 앞 봤어. 맨 뒤에 시계만 봤지만.” 박수는 {친구}이/가 제일 먼저 쳤다고 했다.',
    ][n]
    award(
      ['목소리가 작았던 발표', '너무 빨리 끝난 발표', '중간에 빨라졌던 발표', '끝까지 앞을 본 발표'][n],
      after,
      '표현+' + Math.max(n, 1) + ' 성실+2' + (n > 1 ? ' 열정+3' : ''),
      { place: 'classroom', who: 'child', face: n > 1 ? 'proud' : 'school' },
      null,
      n === 3
    )
  }
  miniKit.intro({
    scene,
    name: '거실에 선 {이름}',
    line: '“들어 봐. 웃지 말고. 고칠 데 있으면 손짓만 해. 잘하면 그냥 있어.”',
    tag: age ? '수행평가 전날' : '모둠 발표 전날',
    title: '거실에서 하는 발표',
    rule: '발표하는 말이 작은 글자로 나오면 ‘크게’, 빨라지면 ‘천천히’, {아이}이/가 종이만 보면 ‘앞 보고’를 눌러요.',
    art: keyHint('숫자 1, 2, 3으로도 돼요.'),
    start: '소파에 앉는다',
    go: () => board(false),
    slow: () => board(true),
    // 이야기에서 들어 주기로 하고 왔으면, 못 들어 준다는 말은 어울리지 않는다.
    skip: item.from ? '“한 번만 듣고 밥 먹자”고 한다' : '“{나}은/는 못 들어 줘. 거울 보고 해”',
    pass: () => {
      s.flags.presentation = 1
      if (item.from)
        return award(
          '한 번만 들은 발표',
          '끝나자마자 박수를 치고 다 같이 식탁으로 돌아왔다. “{나} 중간에 찌개 봤지?” 안 본 척하려다가 그냥 미안하다고 했다.',
          '표현+1 성실+1',
          { place: 'kitchenNight', who: 'family', face: 'sulky' }
        )
      if (year(s) > 6) s.portfolio += 0.33
      award(
        '거울 앞에서 한 발표 연습',
        '{아이}이/가 화장실 거울 앞에서 네 번 했다. 소리 들릴까 봐 물까지 틀어 놨다. 언제 나오냐고 문을 두드렸다가 괜히 방해만 했다.',
        '표현+1 성실+2 신뢰-1',
        { place: 'living', who: 'child', face: 'focus' }
      )
    },
  })
}
// 부엌에서 하는 실험 연습. 3분마다 온도를 읽는데, 6분 직전에 누가 찬물을 붓는다.
function experimentView() {
  const { t, el, sfx, play, loop, pop, shake, keyHint } = miniKit
  const scene = { place: 'kitchenNight', who: 'me', face: 'focus', tone: 'listen' }
  // 짝과 따로 사는 달에는 찬물을 부을 사람이 나밖에 없다.
  const apart = on(s, 'separate')
  const marks = [3, 6, 9],
    span = 13000 / 10,
    read = [null, null, null]
  const cool = (k, min) => 22 + 58 * Math.exp(-k * min)
  // 라면 물인 줄 알고 부은 찬물 때문에 양말 컵이 14도쯤 뚝 떨어진다.
  const sock = (min) => (min >= 5.4 ? cool(0.045, min) - 13.6 : cool(0.045, min)),
    bare = (min) => cool(0.085, min)
  let points = 0,
    asleep = false // 시계가 도는 판에서 한 번도 안 눌렀나
  function board() {
    play(scene, '밤 9시, 부엌', '컵 두 개에 뜨거운 물을 붓고 하나에는 내 양말을 신겼다. 양말 신긴 컵이 덜 식는지 보는 실험이다.')
    write(
      '<div class="mini-top"><span>3분마다 온도 읽기</span><b data-m="clock">0분</b></div>' +
        '<div class="mini-lab" data-m="lab"><div class="mini-dial" data-m="dial">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<circle cx="60" cy="62" r="50" fill="#fffdf4" stroke="#382d44" stroke-width="5"/>' +
        '<rect x="53" y="2" width="14" height="10" fill="#382d44"/>' +
        Array.from({ length: 10 }, (_, i) => {
          const hot = marks.includes(i)
          return (
            `<path d="M60 ${hot ? 17 : 18}V${hot ? 33 : 25}"` +
            ` stroke="${hot ? '#d0532f' : '#b7a48e'}" stroke-width="${hot ? 7 : 3}"` +
            ` transform="rotate(${i * 36} 60 62)"/>`
          )
        }).join('') +
        marks
          .map((m) => {
            const a = (m * 36 * Math.PI) / 180
            return (
              `<text x="${60 + Math.sin(a) * 21}" y="${67 - Math.cos(a) * 21}"` +
              ` text-anchor="middle" font-size="12" font-weight="700"` +
              ` fill="#994235">${m}</text>`
            )
          })
          .join('') +
        '<path data-m="hand" d="M60 66V18" stroke="#382d44" stroke-width="3.4"/>' +
        '<circle cx="60" cy="62" r="5" fill="#382d44"/></svg></div>' +
        '<div class="mini-cups"><div><b data-m="sock">80.0</b><i class="cup sock"></i>' +
        '<small>양말 신긴 컵</small></div>' +
        '<div><b data-m="bare">80.0</b><i class="cup"></i><small>그냥 컵</small></div></div></div>' +
        '<ol class="mini-notes">' +
        marks.map((m, i) => `<li data-m="note${i}"><span>${m}분</span><b></b></li>`).join('') +
        '</ol><div data-m="act"></div>'
    )
  }
  const paint = (min) => {
    el('clock').textContent = Math.floor(min) + '분'
    el('hand').setAttribute('transform', 'rotate(' + min * 36 + ' 60 62)')
    el('sock').textContent = sock(min).toFixed(1)
    el('bare').textContent = bare(min).toFixed(1)
  }
  function take(i, gap) {
    const n = gap < 0.2 ? 2 : gap < 0.5 ? 1 : 0
    points += n
    const at = marks[i] + (n === 2 ? 0 : gap)
    read[i] = '양말 ' + sock(at).toFixed(1) + '<br>그냥 ' + bare(at).toFixed(1)
    const row = el('note' + i)
    row.className = n ? 'on' : 'off'
    row.querySelector('b').innerHTML = read[i]
    sfx(n === 2 ? 'good' : n ? 'tap' : 'bad')
    pop('note' + i, n === 2 ? '딱!' : n ? '아까워요' : '늦었어요', n === 2 ? 'good' : n ? '' : 'bad')
    if (!n) shake('dial')
  }
  function live() {
    let min = 0,
      next = 0,
      opened = false
    asleep = true
    const hit = () => {
      asleep = false
      if (next >= marks.length) return
      const gap = Math.abs(min - marks[next])
      if (min < marks[next] - 0.6) {
        sfx('bad')
        return pop('act', '아직이에요', 'bad')
      }
      take(next++, gap)
    }
    el('act').innerHTML = btn('지금 읽는다!', hit, 'gold wide mini-tall')
    loop(
      (dt) => {
        const before = Math.floor(min)
        min = Math.min(10, min + dt / span)
        if (Math.floor(min) !== before) sfx('tick')
        if (!opened && min >= 5.4) {
          opened = true
          sfx('whoosh')
          pop('sock', '쪼르르')
        }
        paint(min)
        if (next < marks.length && min > marks[next] + 0.6) take(next++, 0.6)
        if (min >= 10) wonder()
      },
      (key, down) => down && ['Enter', ' '].includes(key) && hit()
    )
  }
  function calmly() {
    let min = 0,
      next = 0
    const draw = () => {
      paint(min)
      el('act').innerHTML =
        '<div class="mini-pair">' +
        btn(
          '1분 더 기다린다',
          () => {
            sfx('tick')
            min++
            if (next < marks.length && min > marks[next]) take(next++, 1)
            min > 9 ? wonder() : draw()
          },
          'pale'
        ) +
        btn(
          '지금 읽는다',
          () => {
            if (next >= marks.length || min !== marks[next]) {
              sfx('bad')
              return pop('act', '아직이에요', 'bad')
            }
            take(next++, 0)
            if (next === marks.length) wonder()
          },
          'gold'
        ) +
        '</div>'
    }
    draw()
  }
  // 뜻밖의 값이 나왔을 때 무엇을 적느냐가 이 실험의 진짜 시험이다.
  function wonder() {
    miniRun = null
    show(
      { ...scene, who: apart ? 'me' : 'family', face: apart ? 'startled' : scene.face },
      t('6분에 나온 이상한 숫자'),
      t(
        apart
          ? '“어? 왜 갑자기 확 식었어?” {아이}이/가 내 손을 봤다. 나는 물컵을 들고 있었다. 물이 줄어 보여서 찬물을 조금 부었다.'
          : '“어? 왜 갑자기 확 식었어?” 돌아보니 {짝}이/가 라면 봉지를 들고 서 있었다. “라면 물인 줄 알고. 모자라 보여서 찬물 좀 부었지.”'
      )
    )
    write(
      header('과학 실험 수행평가', '6분에 잰 온도를 어떻게 적을까요?') +
        '<ol class="mini-notes">' +
        marks
          .map((m, i) => `<li class="${m === 6 ? 'odd' : 'on'}"><span>${m}분</span><b>${read[i]}</b></li>`)
          .join('') +
        '</ol>' +
        stack(
          btn('본 대로 적고 이유도 쓴다', () => finish(4), 'option') +
            btn('66도쯤으로 고쳐 적는다', () => finish(0), 'option') +
            btn('물을 끓여 처음부터 다시 한다', () => finish(2), 'option')
        )
    )
  }
  function finish(add) {
    const score = Math.min(10, points + add)
    s.flags.labReport = labComponents(s, score)
    s.flags.labHonest = add === 4
    // 나중에 면접에서 이 실험을 말할 때 누가 부었는지가 맞아야 한다.
    s.flags.labMine = apart
    s.portfolio += score * 0.17
    const text = {
      4: apart
        ? '기록에 ‘6분에 {나}이/가 찬물을 부음’이라고 적어 냈더니 선생님이 솔직하게 잘 적었다고 칭찬하셨단다. 내 실수가 그대로 적혀 있는 건 좀 민망했다.'
        : '기록에 ‘6분에 {다른부모}이/가 찬물을 부음’이라고 적어 냈더니 선생님이 솔직하게 잘 적었다고 칭찬하셨단다. {짝}은/는 자기 얘기가 나왔다고 좋아했다.',
      0: '선생님이 물었다. “여기 숫자가 너무 딱 맞네. 몇 번 쟀어?” {아이}은/는 대답을 못 했다고 한다. 66도로 고치라고 한 게 나라서 너무 미안했다.',
      2: apart
        ? '물을 다시 끓이고 9분을 또 셌다. 이번에는 나도 손대지 않고 구경만 했다. 숫자는 고르게 나왔고 잠은 12시에 잤다.'
        : '물을 다시 끓이고 9분을 또 셌다. 이번에는 {짝}이/가 물을 안 건드리려고 라면을 그냥 부숴 먹었다. 숫자는 고르게 나왔고 잠은 12시에 잤다.',
    }[add]
    award(
      { 4: '찬물 부은 일까지 적은 실험', 0: '온도를 지어내 적은 실험', 2: '물을 두 번 끓인 실험' }[add],
      text +
        (points >= 5 || add !== 4
          ? ''
          : points >= 3
            ? ' 다만 온도를 제때 못 읽어서 나머지 숫자는 들쭉날쭉했다.'
            : asleep
              ? ' 다만 온도는 한 번도 제때 못 읽어서 그 줄 말고는 볼 게 없었다.'
              : ' 다만 온도 잴 때를 거의 다 놓쳐서 그 줄 말고는 볼 게 없었다.'),
      '성실+2' + (score >= 7 ? ' 열정+3' : asleep ? '' : ' 자율+2') + (add === 2 ? ' 체력-2 피로+2' : ''),
      { place: 'lab', who: 'child', face: score >= 7 ? 'proud' : 'school' },
      null,
      score >= 9
    )
  }
  miniKit.intro({
    scene,
    name: '부엌의 {이름}',
    line: '“내일 실험 시험인데, 연습한 기록도 가져오래. {나} 양말 하나만 빌려줘. 깨끗한 걸로.”',
    tag: '과학 실험 수행평가',
    title: '양말을 신기면 물이 덜 식을까?',
    rule: '초시계 바늘이 3분, 6분, 9분에 닿는 순간 눌러서 온도를 읽어요.',
    art: keyHint('스페이스나 엔터를 눌러도 돼요.'),
    start: '물을 붓는다',
    go: () => {
      board()
      live()
    },
    slow: () => {
      board()
      calmly()
    },
    skip: '양말만 빌려주고 들어가서 잔다',
    pass: () => {
      s.flags.labReport = labComponents(s, 5)
      s.portfolio += 0.8
      award(
        '양말만 빌려준 밤',
        '아침에 부엌에 가 보니 컵 두 개와 내 양말이 그대로 놓여 있었다. {아이}이/가 늦게까지 혼자 했을 텐데 먼저 잔 게 미안했다.',
        '성실+1 자율+3 신뢰-1',
        { place: 'kitchen', who: 'meOnly' }
      )
    },
  })
}
// 식탁에서 하는 모의 면접. 어디선가 외워 온 말을 눌러 빼면 진짜 겪은 일만 남는다.
function interviewView() {
  const { t, el, sfx, play, loop, pop, shake, bust, bar, drain } = miniKit
  const scene = { place: 'kitchenNight', who: 'me', face: 'school', tone: 'listen' }
  const again = year(s) === 10
  // 면접을 보는 학과. 서류에 붙은 곳 가운데 하나다.
  const target = [...(s.flags.finalists || []), ...(s.picks || [])].map((i) => colleges[i]).find((c) => c && hasInterview(c)),
    field = target?.field ?? mainTrack(s)
  // 이 집에서 정말 있었던 일인지 앨범과 일지에서 찾는다.
  const lived = (words) => [...s.album, ...s.log].some((r) => r.body?.includes(words))
  const first = (list) => list.find(([test]) => (typeof test === 'string' ? lived(test) : test)).slice(1)
  // 고2 4월에 조사해서 발표한 것. 어느 집 아이나 했다.
  const survey = [
    '우리 반 스물여섯 명이 학교에 어떻게 오는지 조사했습니다.',
    '여덟 명은 부모님 차로 왔고 저도 그중 한 명이었습니다.',
    '몇 명인지보다 왜 그렇게 오는지 물었을 때 이야기가 길어졌습니다.',
  ]
  const why = first(
    [
      // 말과 사람을 배우는 학과
      [
        [
          '놀부를 변호했다',
          '모의재판에서 놀부를 변호했습니다.',
          '배심원 열두 명 가운데 아홉 명이 놀부 편을 들었습니다.',
          '말 몇 마디에 왜 마음이 바뀌는지 배우고 싶습니다.',
        ],
        [
          '이의 있습니다',
          '모의재판에서 “이의 있습니다”를 세 번 외쳤습니다.',
          '그중 두 번은 저희 편이 말할 때였습니다.',
          '남의 말을 끝까지 듣는 것부터 배우고 싶습니다.',
        ],
        [
          '변호사가 먼저 인정',
          '모의재판에서 변호를 맡아 3분 만에 졌습니다.',
          '제가 들어도 피고가 잘못했습니다.',
          '그래도 그 사람 말을 들어 주는 일이 좋았습니다.',
        ],
        [true, ...survey],
      ],
      // 만들고 재는 학과
      [
        [
          s.flags.labHonest,
          '컵에 양말을 신기고 식는 시간을 쟀습니다.',
          (s.flags.labMine ? '{나}이/가' : '{다른부모}이/가 라면 물인 줄 알고') + ' 찬물을 부었습니다.',
          '이상하게 떨어진 온도도 그대로 적었습니다.',
        ],
        [
          '열네 번 다 됐는데',
          '동아리 발표 날 거품이 하나도 안 나왔습니다.',
          '전날까지 열네 번은 다 됐습니다.',
          '왜 그날만 안 됐는지 아직도 공책에 적고 있습니다.',
        ],
        [
          '실패한 이유를 설명',
          '거품 실험이 실패한 까닭을 설명하려고 돌아섰습니다.',
          '그때 등 뒤에서 거품이 터졌습니다.',
          '조금 더 기다려야 하는 실험도 있다는 걸 알았습니다.',
        ],
        [
          '거품이 천장 가까이',
          '동아리 발표 날 거품을 천장 가까이 올렸습니다.',
          '보러 오신 분들이 다 같이 소리를 지르셨습니다.',
          '이번에는 왜 올라가는지를 제대로 배우고 싶습니다.',
        ],
        [
          true,
          '컵라면이 왜 3분인지 궁금했습니다.',
          '2분, 3분, 4분짜리를 다 먹어 봤습니다.',
          '아직 답을 몰라서 더 배우고 싶습니다.',
        ],
      ],
      // 아픈 사람을 돌보는 학과
      [
        [
          s.seen['h-flu'] != null,
          '{나}이/가 39도까지 열이 난 적이 있습니다.',
          '저는 체온계 숫자를 읽어 드리는 것밖에 못 했습니다.',
          '그다음에 할 일을 배우고 싶습니다.',
        ],
        [
          true,
          '할머니 약 봉투는 글씨가 너무 작습니다.',
          '제가 달력에 크게 다시 써 드렸습니다.',
          '그때부터 약 이름이 궁금했습니다.',
        ],
      ],
      // 그리고 만드는 학과
      [
        [
          true,
          '숙제로 낸 것보다 공책 뒷장에 그린 게 더 많습니다.',
          '선생님이 공책을 돌려주실 때 그 뒷장도 보셨습니다.',
          '여기서는 앞장에 그려 보고 싶습니다.',
        ],
      ],
    ][field]
  )
  // 고2 가을 축제에서 있었던 일. 맨 앞은 면접관이 웃은 대목의 이름이다.
  const [laugh, ...school] = again
    ? [
        '문 열어 주시는 분 얘기',
        '올해는 아침마다 공부하는 곳 문을 열어 주시는 분과 인사를 했습니다.',
        '서로 이름은 모릅니다.',
        '비 오는 날에는 제 우산 놓을 자리를 비워 두셨습니다.',
      ]
    : first([
        [
          '다시는 안 팝니다',
          '떡볶이 얘기',
          '축제 때 떡볶이를 팔았습니다.',
          '마지막 세 컵이라고 했더니 어른들이 줄을 섰습니다.',
          '저희 {나}도 그 줄에 있었습니다.',
        ],
        [
          '국자를 마이크처럼',
          '떡볶이 얘기',
          '축제 때 떡볶이를 팔았는데 떡이 안 익었습니다.',
          '손님들이 10분씩 기다리셨습니다.',
          '그동안 제가 국자를 들고 노래를 했습니다.',
        ],
        [
          '고추장을 두 번',
          '떡볶이 얘기',
          '축제 때 떡볶이에 고추장을 두 번 넣었습니다.',
          '손님들이 다 옆 반 식혜 가게로 갔습니다.',
          '그날 간을 보는 일이 얼마나 중요한지 알았습니다.',
        ],
        [
          '익명인데요',
          '라디오 얘기',
          '축제 때 복도에서 라디오 진행을 했습니다.',
          '부모님께 미안하다는 사연을 읽다가 목이 메었습니다.',
          '복도에 계시던 부모님들이 다 자기 얘기인 줄 아셨습니다.',
        ],
        [
          '바삭한 게',
          '라디오 얘기',
          '축제 라디오에서 신청곡 대신 치킨 광고를 틀었습니다.',
          '당황해서 그 광고를 끝까지 따라 읽었습니다.',
          '노래보다 박수를 많이 받았습니다.',
        ],
        [
          '사연이 한 장도',
          '라디오 얘기',
          '축제 라디오에 사연이 한 장도 안 왔습니다.',
          '점심시간 내내 제 얘기를 했습니다.',
          '들어 주신 세 분 가운데 두 분이 저희 부모님입니다.',
        ],
        [
          '아이스 아메리카노',
          '카페 얘기',
          '축제 때 영어로만 주문받는 카페를 열었습니다.',
          '저희 {다른부모}은/는 아는 영어가 “아이스 아메리카노”뿐이라 세 잔을 드셨습니다.',
          '그날 메뉴판을 쉬운 말로 다시 썼습니다.',
        ],
        [
          '워터, 플리즈',
          '카페 얘기',
          '축제 때 영어로만 주문받는 카페를 열었습니다.',
          '손님들이 다 “워터, 플리즈”만 하셨습니다.',
          '물만 팔아서 4만 원을 벌었습니다.',
        ],
        [
          '사실 한국말도 돼요',
          '카페 얘기',
          '영어로만 주문받는 카페에 손님이 안 왔습니다.',
          '간판에 ‘사실 한국말도 돼요’라고 한 줄을 더 썼습니다.',
          '그때부터 줄이 섰는데 얼음이 다 녹아 있었습니다.',
        ],
        [true, '등교 얘기', ...survey],
      ])
  // 외운 말 셋을 진짜 있었던 일 사이에 끼운다. 자리는 질문마다 다르다.
  const weave = (real, fake, order) => {
    const from = { r: [...real], f: fake.map((v) => '*' + v) }
    return [...order].map((k) => from[k].shift())
  }
  const rounds = [
    [
      again ? '“한 해를 더 준비했네요. 뭐가 달라졌어요?”' : '“우리 학과에 왜 지원했어요?”',
      again
        ? weave(
            [
              '작년에는 떨어진 게 다 운 탓이라고 했습니다.',
              '올해는 틀린 문제부터 남한테 보여 줬습니다.',
              '모르는 걸 모른다고 하는 게 가장 많이 늘었습니다.',
            ],
            ['불굴의 의지로 시련을 이겨 내어', '더욱 성숙한 인재로 거듭났으며', '한 단계 도약하는 발판을 마련하여'],
            'frfrfr'
          )
        : weave(
            why,
            [
              ['어릴 적부터 남다른 열정을 품고', '인재상에 부합하고자 노력하여', '융합형 인재로 성장하고자'],
              ['평소 과학에 깊은 흥미를 느껴', '미래 사회의 주역으로서', '세계적인 인재가 되고자 합니다.'],
              ['숭고한 사명감을 가슴에 품고', '아픈 이들의 희망이 되고자', '글로벌 의료 인재로 거듭나'],
              ['예술은 제 삶의 전부이며', '끊임없는 도전 정신으로', '창의적 인재로서 세계를 무대로'],
            ][field],
            'frfrfr'
          ),
    ],
    [
      again ? '“올해 기억에 남는 일은요?”' : '“학교에서 기억에 남는 일은요?”',
      weave(
        school,
        ['투철한 리더십을 발휘하여', '협동의 소중함을 깨달았으며', '한층 더 성장하는 계기가 되어'],
        'frrffr'
      ),
    ],
    [
      '“마지막으로 하고 싶은 말이 있나요?”',
      weave(
        again
          ? [
              '답을 하나 더 준비해 왔는데 안 물어보셨습니다.',
              '‘떨어지면 어떻게 할 거예요?’입니다.',
              '학생 식당에서 점심을 먹고 간다고 하려고 했습니다.',
            ]
          : [
              '아까 떨려서 인사를 두 번 했습니다.',
              '학생 식당에서 돈가스 냄새가 났습니다.',
              '내년에 먹어 보고 싶습니다.',
            ],
        ['뽑아 주신다면 뼈를 묻겠습니다.', '학교의 명예를 드높이겠습니다.', '무엇이든 할 준비가 되어 있습니다.'],
        'frfrfr'
      ),
    ],
  ]
  let good = 0,
    slips = 0,
    slow = false
  function round(n) {
    if (n === rounds.length) return finish()
    const [ask, raw] = rounds[n],
      left = new Set(raw.flatMap((v, i) => (v[0] === '*' ? [i] : [])))
    play(scene, '면접관이 된 {나}', ask)
    write(
      '<div class="mini-top mini-chair"><i data-m="kid">' +
        bust('uneasy') +
        '</i><span>외운 말 빼기</span><b data-m="step">' +
        (n + 1) +
        ' / ' +
        rounds.length +
        '</b></div>' +
        (slow ? '' : bar) +
        '<div class="mini-speech" data-m="speech"></div><div data-m="act">' +
        (slow ? btn('이대로 말하게 한다', () => close(), 'gold wide') : '') +
        '</div>'
    )
    let shown = 0,
      time = 0,
      over = false
    const add = () => {
      const i = shown++
      el('speech').insertAdjacentHTML(
        'beforeend',
        btn(t(raw[i].replace('*', '')), () => pick(i), 'mini-bit').replace(
          '<button',
          '<button data-m="bit' + i + '"'
        )
      )
      sfx('tick')
    }
    const pick = (i) => {
      const bit = el('bit' + i)
      if (over || bit.dataset.gone) return
      if (left.delete(i)) {
        good++
        bit.dataset.gone = 1
        bit.classList.add('gone')
        bit.disabled = true
        sfx('pop')
        if (!left.size && shown === raw.length) close()
        return
      }
      slips++
      sfx('bad')
      el('kid').innerHTML = bust('sulky')
      shake(bit)
      pop(bit, '그건 진짜 있었던 일이야', 'bad')
    }
    function close() {
      if (over) return
      over = true
      miniRun = { clock: miniClock() }
      sfx(left.size ? 'tap' : 'good')
      for (const i of left) el('bit' + i)?.classList.add('kept')
      el('kid').innerHTML = bust(left.size ? 'uneasy' : 'giggle')
      el('act').innerHTML =
        '<p class="mini-rule">' +
        t(
          left.size
            ? '외운 말이 ' + left.size + '개 남았어요. “이거 {나}이/가 넣으라고 한 말인데?”'
            : [
                '“이제 내가 하는 말 같아.”',
                '“근데 이런 얘기 해도 돼?” 된다고 했다. 나도 확신은 없었다.',
                again ? '“점심 얘기는 진심이야.”' : '“돈가스는 진심이야.”',
              ][n]
        ) +
        '</p>' +
        btn(n < rounds.length - 1 ? '다음 질문' : '의자에서 일어난다', () => round(n + 1), 'gold wide')
    }
    if (slow) {
      while (shown < raw.length) add()
      return
    }
    // 말은 한 조각씩 흘러나온다. 다 나온 뒤 숨 돌릴 틈이 조금 있다.
    const beat = 1050,
      end = beat * raw.length + 2600
    loop((dt) => {
      if (over) return
      time += dt
      if (shown < raw.length && time > shown * beat) add()
      drain(1 - time / end)
      if (time > end || (!left.size && time > beat * raw.length)) close()
    })
  }
  function finish() {
    const net = good - slips,
      n = net >= 8 ? 2 : net >= 5 ? 1 : 0
    s.flags.interview = n
    // 말이 흘러나오는 동안 하나도 안 빼 줬으면 외운 말을 그대로 들고 간다.
    if (!slow && !good)
      return award(
        '외운 말을 다 하고 온 면접',
        '연습할 때 내가 외운 티 나는 말을 하나도 안 빼 줬더니, {아이}이/가 면접에 가서 그 말을 다 했다고 한다. “교수님이 그건 누가 써 줬냐고 물으셨어.” 내가 다 얼굴이 화끈거렸다.',
        '체력-2 스트레스+3',
        { place: 'interviewRoom', who: 'child', face: 'quiet' }
      )
    award(
      ['외운 말이 남은 면접', '반은 내 말이었던 면접', '내 말로 한 면접'][n],
      (again
        ? [
            '“거듭났다는 말이 또 나와 버렸어. 교수님이 언제 거듭났냐고 물으셨어.” {아이}은/는 8월이라고 대답했다고 한다.',
            '“외운 말은 안 적으시고, 그냥 나온 말만 적으시더라.” 외운 말을 더 빼 줬으면 좋았을 텐데 아쉬웠다.',
            '“왜 또 왔냐고는 안 물어보셨어. 그냥 ‘잘 왔어요’ 하셨어.” 그 말 한마디에 {아이}은/는 집에 오는 내내 기분이 좋았다.',
          ]
        : [
            '“뼈를 묻겠다고 했더니 교수님이 웃으셨어. 묻을 필요는 없대.” 내가 넣자고 한 말이라 뜨끔했다.',
            '“외운 데서는 말이 빨라지고 내 얘기 할 때는 느려지더라. 교수님도 아는 눈치였어.” 그래도 교수님 눈은 끝까지 보고 말했다고 한다.',
            '“' +
              laugh +
              '에서 교수님이 진짜로 웃으셨어. 그다음부터는 하나도 안 떨렸어.” {아이}이/가 집에 오는 버스에서 그 얘기만 했다.',
          ])[n],
      '표현+' + (n + 1) + ' 신뢰+' + (n + 1) + ' 체력-2',
      { place: 'interviewRoom', who: 'child', face: ['quiet', 'school', 'proud'][n] },
      null,
      n === 2
    )
  }
  miniKit.intro({
    scene,
    name: '식탁 앞 {이름}',
    line: again
      ? '“올해 면접관은 좀 무서워도 돼. 나 이제 스무 살이야.”'
      : '“면접관 해 줘. 무서운 걸로. 근데 너무 무서우면 안 돼.”',
    tag: '면접 전날',
    title: again ? '올해도 식탁에서 하는 면접' : '식탁에서 하는 면접',
    rule: '외운 티가 나는 말만 눌러서 빼고, 진짜 겪은 일은 남겨요.',
    start: '“들어오세요.”',
    go: () => round(0),
    slow: () => {
      slow = true
      round(0)
    },
    skip: '“푹 자는 게 낫다”고 한다',
    pass: () => {
      s.flags.interview = 0
      award(
        '연습 없이 간 면접',
        again
          ? '{아이}은/는 일찍 자고 일찍 갔다. “옆자리 애가 안 떨리냐고 물어봐서 떨린다고 했어.” 그래도 할 말은 다 하고 왔단다.'
          : '{아이}은/는 아홉 시간을 자고 갔다. “첫 질문이 어젯밤에 {나}한테 물어보려던 거였어.” 그래도 얼굴은 좋아 보였다.',
        '피로-6 신뢰+1',
        { place: 'interviewRoom', who: 'child', face: 'home' }
      )
    },
  })
}
// 논술 보는 날. 이름이 비슷한 건물 사이에서 수험표에 적힌 곳을 찾는다.
function essayView() {
  const { t, el, sfx, play, loop, pop, shake, flash, kid, mix, bar, drain } = miniKit
  const scene = { place: 'univ', who: 'me', face: 'startled', tone: 'tired' }
  const [goal, near] = [
    [
      '제2인문관',
      ['제1인문관', '인문사회관', '제2사회관', '국제인문관', '인문대 도서관', '제2공학관', '인문학생회관'],
    ],
    [
      '인문사회관',
      ['인문관', '사회과학관', '인문사회 별관', '제2인문관', '국제사회관', '인문대 식당', '사회교육관'],
    ],
    ['국제인문관', ['국제관', '인문관', '국제교육관', '인문사회관', '국제학사', '제2인문관', '국제 기숙사']],
  ][Math.floor(roll(s, 'hall') * 3)]
  const room = 304 + Math.floor(roll(s, 'room') * 3) * 10,
    ways = { 3: ['←', '↑', '→'], 4: ['←', '↖', '↗', '→'] }
  // 갈림길마다 하나만 우리 건물이다. 뒤로 갈수록 표지판이 늘고, 사람들은 꼭 다른 쪽으로 뛴다.
  const pool = mix(near, 'near')
  const forks = [3, 3, 4, 4].map((count, n) => {
    const right = Math.floor(roll(s, 'fork' + n) * count),
      signs = Array.from({ length: count }, (_, i) => (i === right ? goal : pool[(n * 2 + i) % pool.length]))
    const crowd = (right + 1 + Math.floor(roll(s, 'crowd' + n) * (count - 1))) % count
    return { right, signs, crowd, marks: ways[count] }
  })
  const flip = Number(String(room)[0] + String(room)[2] + String(room)[1]),
    doors = mix(
      [room, room - 100, room + (room === 304 ? 10 : -10), flip === room ? room + 1 : flip],
      'doors'
    )
  forks.push({
    right: doors.indexOf(room),
    signs: doors.map((v) => v + '호'),
    crowd: -1,
    marks: doors.map(() => '문'),
  })
  const again = year(s) === 10
  const words = again
    ? [
        '정문을 들어서자 표지판이 셋이다. 급하면 뛰려고 올해는 둘 다 운동화를 신고 왔다.',
        '다들 한쪽으로 뛴다. {아이}이/가 내 소매를 잡았다. “읽고 가자.”',
        '교복 입은 아이들 사이에서 {아이} 혼자 청바지다. 아무렇지 않은 척한다.',
        '언덕이다. 이번에는 {아이}이/가 내 등을 밀었다.',
        '건물은 맞다. 이제 교실만 찾으면 된다.',
      ]
    : [
        '정문을 들어서자 표지판이 셋이다.',
        '다들 한쪽으로 뛴다. 우리도 뛰고 싶어진다.',
        '안내하는 학생이 손을 흔든다. 우리한테 흔드는 건 아니다.',
        '언덕이다. 내가 숨차하니까 {아이}이/가 걸음을 늦춰 줬다.',
        '건물은 맞다. 이제 교실만 찾으면 된다.',
      ]
  const look = [
    { hair: '#33283c', scarf: '#d9d2e0' },
    { hair: '#5a4030', scarf: '#e3c9b0' },
    { hair: '#4a3140', scarf: '#c9d6df' },
  ]
  let slow = false,
    at = 0,
    left = 18000,
    wrong = 0
  const total = 18000
  function board() {
    play(
      scene,
      '논술 보는 날',
      '입실은 8시 30분까지. 수험표에는 ‘' + goal + ' ' + room + '호’라고 되어 있다.'
    )
    write(
      '<div class="mini-top"><span>' +
        goal +
        ' ' +
        room +
        '호 찾기</span><b data-m="step"></b></div>' +
        (slow ? '' : bar) +
        '<p class="mini-line" data-m="said"></p><div class="mini-signs" data-m="signs"></div>' +
        '<div data-m="act"></div>'
    )
    fork()
  }
  function fork() {
    const { signs, crowd, marks } = forks[at]
    el('step').textContent = at + 1 + ' / ' + forks.length
    el('said').innerHTML = t(words[at])
    el('signs').innerHTML = signs
      .map((name, i) =>
        btn(
          '<i>' +
            marks[i] +
            '</i><b>' +
            name +
            '</b><span class="runners">' +
            (i === crowd ? look.map((v) => kid(null, v, true)).join('') : '') +
            '</span>',
          () => go(i)
        )
      )
      .join('')
  }
  function go(i) {
    const { right } = forks[at],
      node = el('signs').children[i]
    if (i !== right) {
      wrong++
      left -= 3000
      node.disabled = true
      sfx('bad')
      shake('signs')
      pop(node, '여기가 아니다', 'bad')
      el('said').innerHTML = t(
        [
          '이 건물이 아니라고 한다. 되돌아 나왔다. {아이}이/가 시계를 봤다.',
          '문 앞까지 갔다가 돌아섰다. 다른 부모들도 헷갈렸는지 같이 돌아 나왔다.',
        ][wrong % 2]
      )
      return
    }
    sfx('step')
    at++
    if (at === forks.length) return arrive()
    fork()
    flash('signs', 'mini-hit', 260)
  }
  function start(easy) {
    slow = easy
    board()
    if (slow) return
    loop(
      (dt) => {
        left -= dt
        drain(left / total)
        if (left <= 0) arrive()
      },
      (key, down) =>
        down && '1234'.includes(key) && el('signs').children[+key - 1]?.disabled === false && go(+key - 1)
    )
  }
  function arrive() {
    const n = slow ? (wrong > 2 ? 1 : 2) : left <= 0 ? 0 : left > total * 0.3 ? 2 : 1
    miniRun = null
    sfx(n ? 'success' : 'schoolbell')
    s.flags.essay = n
    award(
      ['시작종이 울릴 때 겨우 들어간 논술', '뛰어서 들어간 논술', '여유 있게 들어간 논술'][n],
      (again
        ? [
            '입실 종이 울릴 때 {아이}이/가 먼저 뛰어 들어갔다. 나는 계단에 앉았다. 옆에 앉은 아버지가 물었다. “논술 몇 번째세요?” 그 집도 재수라고 해서 금방 말이 통했다.',
            '둘이서 계단을 두 칸씩 올랐다. 문 앞에서 {아이}이/가 앉아서 기다리라고 하고 들어갔다. 작년보다 훨씬 씩씩해 보였다.',
            '12분이 남아서 자판기 코코아를 하나 뽑았다. {아이}이/가 속이 울렁거린다고 해서 내가 마셨다. 떨리는 건 작년이나 올해나 똑같나 보다.',
          ]
        : [
            '입실 종이 울릴 때 문이 닫히고 있었다. 안내하던 대학생이 끝까지 같이 뛰어 줬다. 정신이 없어서 인사도 제대로 못 했다.',
            '둘이서 계단을 두 칸씩 올랐다. {아이}이/가 숨이 차서 글씨도 못 쓰겠다고 했다. 그래도 웃으면서 들어갔다.',
            '12분이 남아서 자판기 코코아를 하나 뽑아 나눠 마셨다. {아이}은/는 끝나고 여기서 만나자고 하고 들어갔다. 뒷모습을 보니 언제 저렇게 컸나 싶었다.',
          ])[n],
      '신뢰+' + (n + 1) + ' 체력-3' + (n ? '' : ' 스트레스+4'),
      { place: 'univ', who: 'me', face: ['startled', 'giggle', 'home'][n] },
      null,
      n === 2
    )
  }
  miniKit.intro({
    scene,
    name: '정문 앞 {이름}',
    line: again ? '“올해는 안 뛸 거야. 표지판부터 다 읽고 갈래.”' : '“여기 인문관이 도대체 몇 개야?”',
    tag: '논술 보는 날',
    title: '비슷한 이름, 다른 건물',
    rule: '수험표에 적힌 건물 이름과 똑같은 표지판을 골라요.',
    art:
      '<div class="mini-ticket"><small>수험표</small><b>' +
      goal +
      ' ' +
      room +
      '호</b><span>8시 30분까지</span></div>',
    start: '정문으로 들어간다',
    go: () => start(false),
    slow: () => start(true),
    skip: '{아이}을/를 혼자 들여보낸다',
    pass: () => {
      s.flags.essay = 0
      award(
        '정문에서 헤어진 날',
        again
          ? '{아이}이/가 혼자 들어갔다. 10분 뒤 문자가 왔다. “찾음. 이번엔 안 물어봄.” 정문 앞 카페에는 혼자 기다리는 부모들이 많았다. 나도 거기서 끝날 때까지 기다렸다.'
          : '{아이}이/가 혼자 들어갔다. 10분 뒤 문자가 왔다. “찾음. 세 번 물어봄.” 나는 정문 앞 카페에서 기다리면서 커피를 두 잔이나 마셨더니 속이 쓰렸다.',
        '자율+3 신뢰-1',
        { place: 'univ', who: 'child', face: 'focus' }
      )
    },
  })
}
// 상자마다 연필을 똑같이 나누는 시합. 이길지, 져 줄지는 부모가 정한다.
function boxesView() {
  const { t, el, sfx, play, loop, pop, shake, bust, mix, bar } = miniKit
  const scene = { place: 'desk', who: 'me', face: 'giggle' }
  const sets = [
    [
      [3, -1, -2],
      [4, -3, -1],
      [-2, 4, -2],
    ],
    [
      [4, -1, -2, -1],
      [3, 2, -4, -1],
      [-3, 5, -1, -1],
    ],
  ]
  const muse = ['“음…”', '“여기서 두 개 빼고…”', '“아니다. 다시.”', '“하나만 더 옮기면…”']
  const results = []
  let slow = false,
    moved = 0 // 내가 옮긴 연필
  function round(n) {
    if (n === sets.length) return finish()
    const goal = 5 + Math.floor(roll(s, 'goal' + n) * 2),
      box = mix(pickOne(s, 'set' + n, sets[n]), 'box' + n).map((d) => goal + d),
      span = limit(15500 - (s.수학 - 45) * 70 - (s.집중 - 50) * 40, 9000, 16000) + n * 3000
    let held = -1,
      time = 0,
      over = false,
      ready = false,
      said = -1
    play(
      scene,
      '{아이}의 문제',
      n ? '“이번엔 네 상자야. 아까 건 연습이었어.”' : '“세 상자에 연필을 똑같이! 진 사람이 설거지.”'
    )
    write(
      '<div class="mini-top"><span>연필 똑같이 나누기</span><b>' +
        (n + 1) +
        ' / 2</b></div><div class="mini-boxes" style="--n:' +
        box.length +
        '" data-m="boxes"></div><div class="mini-listen"><div data-m="kid"></div>' +
        '<p class="mini-line" data-m="said"></p></div>' +
        (slow ? '' : '<p class="mini-hint always">' + t('{아이}이/가 푼 만큼') + '</p>' + bar) +
        '<div data-m="act"></div>'
    )
    el('kid').innerHTML = bust('think')
    const colors = ['#d9694a', '#2f8f7c', '#3767b5', '#a5579b']
    const draw = () => {
      ready = box.every((v) => v === goal)
      el('boxes').innerHTML = box
        .map((v, i) =>
          btn(
            '<span class="pencils" style="--pencil:' +
              colors[i] +
              '">' +
              '<i></i>'.repeat(v) +
              '</span><b>' +
              v +
              '</b>',
            () => touch(i),
            (i === held ? 'held ' : '') + (ready ? 'even' : ''),
            over
          )
        )
        .join('')
      el('act').innerHTML =
        ready && !over
          ? '<div class="mini-pair">' +
            btn('“다 했다!”', () => close('me'), 'gold') +
            btn('하나 더 옮겨서 일부러 져 준다', () => close('mercy'), 'pale') +
            '</div>'
          : over
            ? ''
            : '<p class="mini-ask">' +
              (held < 0 ? '많은 상자를 먼저 눌러요.' : '이제 적은 상자를 눌러요. 하나씩 옮겨져요.') +
              '</p>' +
              // 시간 제한이 없는 판에서도 막히면 넘어갈 수 있어야 한다.
              (slow ? btn('“나는 못 하겠다. 네가 해 봐”', () => close('child'), 'pale wide') : '')
    }
    function touch(i) {
      if (over) return
      if (held < 0 || held === i) {
        held = held === i ? -1 : i
        sfx('tap')
      } else if (!box[held] || box[i] > 11) {
        sfx('bad')
        shake('boxes')
      } else {
        moved++
        box[held]--
        box[i]++
        sfx('pop')
      }
      draw()
    }
    // me 내가 먼저, child 아이가 먼저, mercy 져 준 것, caught 져 준 것을 들킴
    function close(how) {
      if (over) return
      over = true
      if (how === 'mercy' && (s.temper.detail || roll(s, 'caught' + n) < 0.3)) how = 'caught'
      results.push(how)
      held = -1
      miniRun = { clock: miniClock() }
      draw()
      sfx(how === 'me' ? 'good' : 'cheer')
      el('kid').innerHTML = bust(how === 'me' ? 'sulky' : 'cheer')
      el('said').innerHTML = t(
        {
          me: '“아, {나}! 어른이 왜 이렇게 열심히 해!”',
          child: '“다 했다! 봐, 다 ' + goal + '개!”',
          mercy: '“다 했다! {나} 손이 왜 이렇게 느려?”',
          caught: '“다 했… 잠깐, {나} 아까 다 맞췄잖아. 왜 하나 더 옮겨?”',
        }[how]
      )
      if (how !== 'me') pop('kid', '승!', 'good')
      el('act').innerHTML = btn(n ? '설거지하러 간다' : '“한 판 더!”', () => round(n + 1), 'gold wide')
    }
    draw()
    el('said').textContent = slow ? '“천천히 해. 나도 아직 세는 중이야.”' : muse[0]
    if (slow) return
    loop((dt) => {
      if (over) return
      time += dt
      const part = time / span
      el('bar').style.transform = 'scaleX(' + Math.min(1, part) + ')'
      const now = Math.min(3, Math.floor(part * 4))
      if (now !== said) {
        said = now
        el('said').textContent = muse[now]
      }
      if (part >= 1) close('child')
    })
  }
  function finish() {
    if (!slow && !moved)
      return award(
        '{아이} 혼자 두 판을 푼 저녁',
        '나는 연필을 한 자루도 안 옮겼다. 두 판 다 {아이}이/가 이겼는데 좋아하지는 않았다. “{나}은/는 안 했잖아. 그건 이긴 게 아니지.” 설거지는 내가 했다.',
        '수학+1 체력-1',
        { place: 'kitchen', who: 'me', face: 'quiet' }
      )
    const has = (k) => results.includes(k),
      last = results.at(-1)
    const dishes =
      last === 'me'
        ? '설거지는 {아이}이/가 했다. 어찌나 오래 걸리는지 보고 있기가 답답했다.'
        : '설거지는 내가 했다. {아이}이/가 옆에서 “거기 거품 남았어” 했다.'
    const trick = '“근데 다 더해서 넷으로 나누면 되잖아. 옮길 필요도 없네.” 나는 그 생각을 못 했다. '
    award(
      last === 'me' ? '봐주지 않은 저녁' : has('caught') ? '져 준 걸 들킨 저녁' : '설거지 내기에서 진 저녁',
      trick + dishes,
      '수학+' +
        (has('me') && last === 'me' ? 2 : 1) +
        (has('caught') ? ' 신뢰+2' : '') +
        (last === 'me' ? (s.temper.competitive ? ' 열정+2' : ' 열정-1') : ' 열정+3 체력-1'),
      { place: 'kitchen', who: 'me', face: last === 'me' ? 'sulky' : 'giggle' }
    )
  }
  miniKit.intro({
    scene,
    name: '{이름}',
    line: '“{나}, 이거 누가 빨리 하나 하자. 진 사람이 설거지.”',
    tag: '거실 책상',
    title: '연필 똑같이 나누기',
    rule: '많은 상자를 누르고 적은 상자를 눌러, 모든 상자의 연필 수를 똑같이 만들어요.',
    start: '“좋아, 봐주는 거 없다”',
    go: () => round(0),
    slow: () => {
      slow = true
      round(0)
    },
    skip: '“오늘은 네가 혼자 해 봐”',
    pass: () =>
      award(
        '혼자 푼 연필 문제',
        '{아이}이/가 혼자 풀고 답을 식탁에 두고 갔다. 같이 안 해 줘서 좀 서운한 눈치다. 설거지는 그냥 내가 했다.',
        '수학+1 자율+2 신뢰-1',
        { place: 'desk', who: 'child', face: 'focus' }
      ),
  })
}
// 기도. 딴생각은 털어 내고 아이 생각은 놔둔다. site 는 0 절, 1 성당, 2 교회, 3 집이다.
const praySites = [
  ['절에 간다', 'temple', '법당', '방석을 깔고 앉았다. 눈을 감자마자 딴생각이 났다.', 'candle'],
  ['성당에 간다', 'cathedral', '성당', '초를 켜고 앉았다. 눈을 감자마자 딴생각이 났다.', 'candle'],
  ['교회에 간다', 'church', '교회', '맨 뒷자리에 앉았다. 눈을 감자마자 딴생각이 났다.', 'book'],
  ['집에서 한다', 'kitchen', '식탁', '식탁에 물 한 그릇을 떠 놓았다. 눈을 감자마자 딴생각이 났다.', 'bowl'],
]
// 기숙 학원에서 재수하는 해에는 10월에 아이가 집에 없다.
const prayAway = (s) => s.repeatMode === 3 && !s.sat
function prayView() {
  const again = year(s) === 10,
    away = prayAway(s)
  miniKit.intro({
    scene: { place: 'kitchen', who: 'meOnly', tone: 'tired', alarm: 'calendar' },
    name: '토요일, 부엌',
    line: away
      ? '{아이}은/는 기숙 학원에 있고 전화는 일요일에나 온다. 내가 해 줄 수 있는 게 없으니 기도라도 해야겠다.'
      : again
        ? '{아이}은/는 올해도 토요일까지 공부한다. 내가 대신 풀어 줄 수는 없으니 기도라도 해야겠다.'
        : '{아이}은/는 오늘도 아침부터 문제를 푼다. 내가 대신 풀어 줄 수는 없으니 기도라도 해야겠다.',
    tag: again ? '두 번째 10월' : '수능 기도하는 날',
    title: again ? '올해는 어디서 빌까요?' : '어디서 빌까요?',
    rule: '딴생각은 눌러서 털어 내고, {아이} 생각은 놔둬요.',
    picks:
      '<div class="mini-pair">' +
      praySites.map(([name], i) => btn(name, () => calmView(i), 'gold')).join('') +
      '</div>',
    skip: '그 시간에 낮잠을 잔다',
    pass: () =>
      award(
        away ? '아무 데도 안 간 토요일' : '코를 골며 잔 토요일',
        away
          ? '눕자마자 잠들었다. 이튿날 {아이}이/가 전화해서 어제 뭐 했냐고 물었다. 잤다고 했더니 부럽다고 했다. 거기서는 졸면 벌점이라고.'
          : again
            ? '눈을 떠 보니 담요가 덮여 있었다. {아이}이/가 덮어 주고 독서실에 간 모양이다. 기도하러 간다던 사람이 코까지 골며 잤으니 민망했다.'
            : '눕자마자 잠들었다. 일찍 들어온 {아이}이/가 그렇게 피곤했냐면서 밥을 차려 놨다. 기도는 못 갔는데 기분은 나아졌다.',
        '체력+3 예민-3',
        away ? { place: 'living', who: 'meOnly', tone: 'call' } : { place: 'living', who: 'me', face: 'giggle' }
      ),
  })
}
function calmView(site) {
  const { t, el, sfx, play, loop, pop, shake, sprite, mix, quiet } = miniKit
  const [, place, spot, line, lit] = praySites[site] || praySites[3],
    scene = { place, who: 'meOnly', tone: 'listen' }
  const again = year(s) === 10,
    away = prayAway(s),
    home = place === 'kitchen'
  const kept = s.keepsakes?.at(-1),
    name = kept?.title?.replace(/[“”‘’]/g, ''),
    photo = name?.length < 15 ? '‘' + name + '’ 사진' : '배냇저고리 냄새'
  const junk = [
      '가스 불 껐나?',
      '점심 뭐 먹지',
      home ? '세탁기 다 돌아갔나' : '주차를 어디 했더라',
      '박 부장 전화 안 받았다',
      again ? '작년에는 뭐라고 빌었더라' : '{이웃} 엄마는 잠도 잘 잔다던데',
      '재활용 내놓는 날인데',
      '이번 달 카드값 얼마지',
      '무릎 아프다',
    ],
    dear = [
      '저녁은 먹었나',
      '덜 떨렸으면',
      photo,
      '웃는 얼굴',
      away ? '내일 전화 오면 뭐부터 묻지' : home ? '들어오면 뭐 해 줄까' : '데리러 갈 때 뭐 사 갈까',
    ]
  const thoughts = mix(
    [
      ...mix(junk, 'junk')
        .slice(0, 7)
        .map((v) => [t(v), 0]),
      ...dear.map((v) => [t(v), 1]),
    ],
    'mind'
  )
  // [밖에서 빌고 왔을 때, 집에서 빌었을 때]
  const after = !away
    ? again
      ? [
          '집에 갔더니 {아이}이/가 물었다. “또 기도하고 왔어?” 장 보러 갔다고 둘러대려다가 그냥 그렇다고 했다.',
          '{아이}이/가 들어오다가 물그릇을 봤다. 마셔도 되냐고 묻길래 그냥 마시라고 했다. 뭐 하던 물인지는 아는 눈치였다.',
        ]
      : [
          '집에 갔더니 {아이}이/가 어디 다녀왔냐고 물었다. 부담스러워할까 봐 장 보고 왔다고 둘러댔다.',
          '{아이}이/가 들어오면서 그 물을 벌컥벌컥 마셨다. 목이 말랐나 보다. 기도하던 물이라고는 말 안 했다.',
        ]
    : on(s, 'separate')
      ? [
          '나오는 길에 {아이}한테 택배를 부쳤다. 양말이랑 핫팩이다. 편지도 한 장 넣을걸, 부치고 나니 할 말이 생각났다.',
          '기도할 때 떠 놓은 물이 그대로 있었다. 버리기가 그래서 {아이} 방 화분에 부어 줬다.',
        ]
      : [
          '집에 갔더니 {짝}이/가 어디 다녀왔냐고 물었다. 기도하고 왔다고 했더니 {짝}도 “나도 아까 갔다 왔어” 했다. 말은 안 해도 마음은 똑같은가 보다.',
          '{짝}이/가 들어오면서 그 물을 벌컥벌컥 마셨다. 기도하던 물이라고 했더니 미리 말을 하지 그랬냐고 한다.',
        ]
  let right = 0,
    noise = 0,
    idle = true // 떠오르는 생각을 한 번도 안 건드렸나
  const finish = () => {
    // 아무거나 다 눌러 터는 손에는 운이 덜 붙는다.
    const hits = Math.max(0, 4 - noise)
    s.flags.prayerOffered = true
    if (idle)
      return award(
        '딴생각만 한 기도',
        '눈을 뜨니 10분이 지나 있었다. 카드값이랑 점심 메뉴 같은 것만 생각했다. {아이} 시험 잘 보게 해 달라는 말은 {빈자리}에야 겨우 했다.'.replace(
          '{빈자리}',
          home ? '일어나기 직전' : '나오는 길'
        ),
        '행운+1 예민-2',
        scene
      )
    award(
      noise > 3 ? '반은 딴생각이었던 기도' : '딴생각이 적었던 기도',
      '눈을 뜨니 10분이 지나 있었다. ' +
        (noise > 3
          ? (home ? '그중 6분은 빨래 생각을 했다.' : '그중 6분은 차를 어디 세웠는지 떠올리는 데 썼다.') +
            (again ? ' 그래도 작년보다는 {아이} 얘기를 길게 했다.' : ' 그래도 {아이} 얘기는 했다.')
          : after[home ? 1 : 0]),
      '행운+' + (4 + hits * 2) + ' 예민-' + (3 + hits) + ' 신뢰+1',
      scene
    )
  }
  const lights = {
    candle: [
      '...y....',
      '..yoy...',
      '..yoy...',
      '...k....',
      '..wwww..',
      '..wwWw..',
      '..wwWw..',
      '.bbbbbb.',
      'bBBBBBBb',
    ],
    book: [
      '.............',
      '.wwwww.wwwww.',
      'wkkkwwwwkkkww',
      'wwwwwwwwwwwww',
      'wkkkkwwwkkkkw',
      'wwwwwwwwwwwww',
      'wkkwwwwwkkkww',
      'bbbbbbbbbbbbb',
      '.BBBBBBBBBBB.',
    ],
    bowl: [
      '............',
      '.cccccccccc.',
      'wCCCCcCCCCCw',
      'wwCCCCCcCCww',
      '.wwwwwwwwWw.',
      '.wwwwwwwwWw.',
      '..wwwwwwWw..',
      '...bbbbbb...',
      '............',
    ],
  }
  const candle = sprite(lights[lit], {
    y: '#ffd057',
    o: '#ff8a3d',
    k: '#382d44',
    w: '#fff6df',
    W: '#e3d2b4',
    b: '#a5703c',
    B: '#c98f52',
    c: '#cdeaf5',
    C: '#8fc4dc',
  })
  play(scene, spot, line)
  if (quiet()) return oneByOne(0)
  write(
    '<div class="mini-top"><span>딴생각 털기</span><b data-m="step"></b></div>' +
      '<p class="mini-hint always">' +
      t('딴생각만 눌러요. {아이} 생각은 놔둬요.') +
      '</p><div class="mini-sky" data-m="sky"><div class="candle">' +
      candle +
      '</div></div><div data-m="act">' +
      btn('천천히 하기', () => oneByOne(0), 'pale wide') +
      '</div>'
  )
  // 생각은 아래에서 떠올라 위로 사라진다. 딴생각이 끝까지 올라가면 소음이 된다.
  const live = []
  let time = 0,
    next = 0,
    due = 0
  // 가스 불은 한 번 털어도 돌아온다.
  const comeback = { '가스 불 껐나?': '진짜 껐나?', '진짜 껐나?': '밸브는 잠갔나?' }
  loop((dt) => {
    time += dt
    if (next < thoughts.length && time > due) {
      // 뒤로 갈수록 생각이 빨리 떠오른다.
      due = time + Math.max(700, 1250 - next * 45)
      const [text, good] = thoughts[next],
        lane = next % 2,
        node = document.createElement('button')
      node.type = 'button'
      node.className = 'mini-thought'
      node.textContent = text
      node.style.left = lane ? '51%' : '2%'
      const bit = { node, text, good, y: 0, done: false }
      node.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        touch(bit)
      })
      node.addEventListener('click', (e) => e.detail === 0 && touch(bit))
      el('sky').append(node)
      live.push(bit)
      next++
      el('step').textContent = next + ' / ' + thoughts.length
    }
    for (const bit of live) {
      if (bit.done) continue
      bit.y += dt / 4600
      bit.node.style.transform = 'translateY(' + -bit.y * 340 + 'px)'
      if (bit.y >= 1) {
        bit.done = true
        bit.node.remove()
        if (bit.good) right++
        else {
          noise++
          sfx('bad')
          shake('sky')
        }
      }
    }
    if (next === thoughts.length && live.every((b) => b.done)) finish()
  })
  function touch(bit) {
    if (bit.done) return
    bit.done = true
    idle = false
    if (bit.good) {
      noise++
      sfx('bad')
      pop('sky', '그 생각은 놔둘걸', 'bad')
    } else {
      right++
      sfx('pop')
      pop('sky', comeback[bit.text] ? '털었는데…' : '털었다', 'good')
      if (comeback[bit.text]) thoughts.splice(Math.min(next + 2, thoughts.length), 0, [comeback[bit.text], 0])
    }
    bit.node.remove()
  }
  function oneByOne(n) {
    if (n === thoughts.length) return finish()
    if (!n) {
      right = 0
      noise = 0
      idle = false
      play(scene, spot, line)
    }
    const [text, good] = thoughts[n]
    const say = (keep) => {
      keep === !!good ? right++ : noise++
      sfx(keep === !!good ? 'good' : 'bad')
      oneByOne(n + 1)
    }
    write(
      '<div class="mini-top"><span>딴생각 털기</span><b>' +
        (n + 1) +
        ' / ' +
        thoughts.length +
        '</b></div><p class="mini-line">' +
        text +
        '</p><div class="mini-pair">' +
        btn('털어 낸다', () => say(false), 'pale') +
        btn('놔둔다', () => say(true), 'gold') +
        '</div>'
    )
  }
}
