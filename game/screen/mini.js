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
    // 화면 크기는 game.js 가 다 실리기 전에도 바뀔 수 있다.
    if (typeof $ === 'undefined') return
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
    } else if (view === 'race' && !book.dataset.fit) {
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
    // 휴대폰에서 그림과 글과 단추를 한 화면에 담는 놀이. pic 은 놀이하는 동안에도 그림을 세워 두고, board 는 놀이판이 화면을 채운다.
    if (opts?.fit) $('book').dataset.fit = opts.fit
    else delete $('book').dataset.fit
  }
  const talk = (scene, name, line, opts) => scenery(scene, name, line, opts)
  // 놀이 앞의 한 장: 누가 뭐라고 했는지, 규칙 한 문장, 시작하는 방법.
  function intro(o) {
    miniRun = null
    talk(o.scene, o.name, o.line, o.fit ? { fit: o.fit } : undefined)
    const slow = o.slow
      ? btn('천천히 하기<small>' + (o.slowNote || '시간 제한이 없어요') + '</small>', o.slow, 'mint')
      : ''
    write(
      header(t(o.tag), t(o.title)) +
        '<p class="mini-rule">' +
        t(o.rule) +
        '</p>' +
        (o.art || '') +
        // 이 놀이에 무엇이 걸렸는지 시작하기 전에 알려 준다.
        (o.stake ? '<p class="mini-stake">' + t(o.stake) + '</p>' : '') +
        (o.picks || btn(t(o.start), o.go, 'gold primary wide')) +
        '<div class="mini-pair mini-other">' +
        slow +
        btn(t(o.skip), o.pass, slow ? 'pale' : 'pale wide') +
        '</div>'
    )
  }
  // 놀이판. 좁은 화면에서는 그림을 접어 한눈에 들어오게 한다.
  function play(scene, name, line, fit) {
    scenery(scene, name, line, { view: 'race', fit })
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
  // 글을 읽는 데 드는 시간. 글자당 0.13초이고 적어도 2.5초다.
  const spell = (text) => Math.max(2500, String(text).replace(/<[^>]*>/g, '').length * 130) * (typeof reading === 'function' ? reading() : 1)
  // 읽고 나서 눌러야 넘어가는 단추. 저절로 넘기게 해 둔 때에만 읽을 만큼 기다렸다가 스스로 넘어간다.
  // 방금 다른 단추를 누르던 손가락이 이것까지 누르지 않게 잠깐은 받지 않는다.
  function onRead(key, text, word, fn) {
    const born = performance.now()
    let gone = false
    const go = () => {
      if (gone || performance.now() - born < 250) return
      gone = true
      fn()
    }
    el(key).innerHTML = btn(word, go, 'gold wide mini-tall')
    if (typeof tapOn === 'function' && !tapOn()) after(spell(text), go)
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
    if (!quiet() && typeof thump === 'function') thump('heavy')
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
  // 아이 얼굴
  const bust = (face) =>
    '<span class="mini-mug">' + (typeof avatar === 'function' ? avatar(s, 'child', face, 214) : '') + '</span>'
  // 손에 드는 도시락 가방. 손잡이와 테두리는 같고 무늬만 다르다.
  const tote = (...rows) => ['...oooooo...', '..o......o..', '..o......o..', 'oooooooooooo', ...rows.map((r) => 'o' + r + 'o'), 'oooooooooooo']
  const weaves = {
    check: tote('1122112211', '1122112211', '2211221122', '2211221122', '1122112211', '1122112211', '2211221122'),
    line: tote('1111111111', '2222222222', '2222222222', '1111111111', '1111111111', '2222222222', '2222222222'),
    heart: tote('1111111111', '1122112211', '1222222221', '1222222221', '1122222211', '1112222111', '1111221111'),
    plain: tote(...Array(7).fill('1111111111')),
  }
  const mix = (list, key) =>
    list
      .map((v, i) => [roll(s, key + '/' + i), v])
      .sort((a, b) => a[0] - b[0])
      .map((v) => v[1])
  const keyHint = (text) => '<p class="mini-hint">' + text + '</p>'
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
    spell,
    onRead,
    pop,
    flash,
    shake,
    hold,
    sprite,
    bust,
    weaves,
    mix,
    keyHint,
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
// 현강 접수. 세 반의 자리가 줄어드는 것을 보면서, 기다릴지 다른 반으로 옮길지 정한다. 한 번 고를 때마다 1분이 간다.
function rushView(item = {}) {
  const { t, sfx, song, tips, intro, shake, flash, sir } = miniKit,
    talk = (scene, name, line) => miniKit.talk(scene, name, line, { fit: 'full' })
  const dorm = s.repeatMode === 3 && s.turn % 12 < 10,
    again10 = year(s) > 9
  // 아이 말도, 옆 사람 말도, 결과도 해마다 다르다. 고1, 고3, 재수, 기숙 차례다. 예전 저장에 남은 고2 접수는 고1과 같다.
  const nth = dorm ? 3 : limit(year(s) - 8, 0, 2),
    by = (...list) => list[Math.min(nth, list.length - 1)]
  // 국어, 수학, 영어 가운데 가장 뒤처진 과목의 반을 찾는다.
  const weak = [1, 0, 2].sort((a, b) => s[skills[a]] - s[skills[b]])[0],
    seat = 'live:' + weak
  // 재수하는 해에는 옆집 아이도 단짝도 벌써 대학에 갔을 수 있다.
  // {이웃}이 학교를 쉬는 가을에는 그 집에서 현강을 신청하지 않는다.
  const rival = again10 ? '재수생 학부모방' : s.seen['f-rumor'] != null ? '같은 반 엄마' : '{이웃} 엄마',
    gone = s.seen['f-culinary'] != null,
    pal = by('{친구}', gone ? '같은 반 친구' : '{친구}', '같이 재수하는 친구', '같은 방 친구')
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
    kind = by('심화반', '실전반', '실전반', '오답반'),
    // 대기 2번이 밀려나는 자리
    slid = by(14, 17, 23, 14),
    goal = mine + ' 오전 ' + kind
  const fee = !dorm && typeof slotCost === 'function' ? slotCost(s, seat) : 0
  // 반 셋. seats 는 처음 남은 자리, out 은 1분에 나가는 자리, pass 는 몇 분째에 누르면 될 가능성, line 은 못 들어갔을 때의 대기 번호, drop 은 1분에 빠지는 사람 수다.
  // 오전 반만 붙들면 셋에 하나쯤, 형편을 보고 옮기면 넷에 셋쯤 자리를 잡는다.
  const classes = [
    {
      name: goal,
      note: '{아이}이/가 듣고 싶다는 반이라 의욕이 제일 많이 올라요.',
      seats: 40,
      out: 20,
      pass: [0.3, 0.1],
      line: [7, 10],
      drop: [0, 0, 1, 2, 3],
    },
    {
      name: mine + ' 오후 ' + kind,
      note:
        '선생님은 같은데 ' +
        by(
          '{친구}이랑/랑 놀 시간이 없어져서 더 피곤해요.',
          '모의고사를 밤에 풀어야 해서 더 피곤해요.',
          '하루가 다 가서 더 피곤해요.',
          '빨래를 밤에 해야 해서 더 피곤해요.'
        ),
      seats: 40,
      out: 10,
      pass: [0.4, 0.3, 0.2, 0.1],
      line: [4, 7],
      drop: [0, 0, 1, 2, 2],
    },
    {
      name: other + ' 오전 개념반',
      note: '다른 선생님의 4주 ' + (dorm ? '특강' : '무료 특강') + '이에요. 성적은 조금만 올라요.',
      seats: 60,
      out: 5,
      pass: [0.5, 0.5, 0.4, 0.3, 0.2, 0.1],
      line: [3, 5],
      drop: [0, 0, 1, 1, 2],
    },
  ]
  const why =
    (s.area === 5 ? '첫차 타면 돼. ' : '') +
    by(
      '오후는 안 돼, {친구}이랑/랑 약속 있어.',
      '오후에는 모의고사 풀어야 돼.',
      '오후 반은 작년 우리 반 애가 조교래.'
    )
  const hard = nth > 0,
    // 입시 정보를 모아 둔 집은 될 가능성이 숫자로 보인다.
    knows = s.정보 > 50,
    chances = s.role === 'info' ? 6 : 5
  const luck = (key) => roll(s, 'rush/' + key),
    seatsAt = (k, n) => (n ? Math.max(0, seatsAt(k, n - 1) - Math.round(classes[k].out * (0.8 + luck('seats/' + k + n) * 0.4))) : classes[k].seats),
    chanceOf = (k, n) => (seatsAt(k, n) ? classes[k].pass[n] || 0 : 0)
  // 지금 번호로 끝까지 기다렸을 때 들어갈 가능성
  const waitOdds = (k, line, left) =>
    line <= 0 ? 1 : left < 1 ? 0 : sum(classes[k].drop.map((d) => waitOdds(k, line - d, left - 1))) / classes[k].drop.length
  const odds = (p) => eventPlays.odds(p) + '은 돼요'
  // 지금 판. n 은 지난 분, at 은 대기를 걸어 둔 반, line 은 그 번호, tried 는 한 번 누른 반이다. 누를 때마다 저장해서 껐다 켜도 같은 자리에서 이어진다.
  const now = () => item.rush
  function store(bits) {
    Object.assign(item.rush, bits)
    save()
  }
  function got(k) {
    item.out = 'seat'
    item.seat = k
    save()
    sfx('success')
    board(
      '<b>신청됐습니다. ' + (classes[k].seats - Math.max(0, seatsAt(k, now().n) - 1)) + '번째입니다.</b>' +
        (on(s, 'separate') || dorm ? '' : '<br>{짝}: “' + by('됐어? 나는 아직 앞에 1,100명 있어.', '됐어? 진짜? 나는 이제 막 들어갔어.', '됐어? 진짜지? 창 닫지 말고 사진부터 찍어.') + '”'),
      'good',
      btn('확인', seated, 'gold primary wide')
    )
  }
  function lost() {
    item.out = 'closed'
    save()
    sfx('fail')
    board(
      '<b>접수가 끝났습니다. 대기 ' + now().line + '번입니다.</b><br>창을 닫고도 한참 앉아 있었다.',
      'bad',
      btn('확인', betrayed, 'gold primary wide')
    )
  }
  // 고른 뒤 1분이 지난 자리. 기회가 다했으면 끝난다.
  function after(text, tone) {
    if (now().n >= chances) return lost()
    // 고3과 재수에서는 기회가 둘 남았을 때 최 실장이 전화한다.
    if (hard && !dorm && !now().called && chances - now().n === 2) return call(text)
    board(text, tone)
  }
  function apply(k) {
    const { n, tried } = now(),
      left = now().at != null,
      ok = luck('try/' + n + k) < chanceOf(k, n),
      [low, high] = classes[k].line
    store({ n: n + 1, tried: [...tried, k], at: k, line: low + Math.floor(luck('line/' + k) * (high - low + 1)) })
    if (ok) return got(k)
    sfx('bad')
    shake('web')
    after((left ? '걸어 둔 대기를 빼고 옮겼다. ' : '') + classes[k].name + '은 대기 ' + now().line + '번입니다.', 'bad')
  }
  function wait() {
    const { n, at, line } = now(),
      { drop } = classes[at],
      out = drop[Math.floor(luck('drop/' + n) * drop.length)],
      rest = line - out
    store({ n: n + 1, line: Math.max(0, rest) })
    if (rest <= 0) return got(at)
    sfx(out ? 'good' : 'bad')
    after(
      out
        ? pickOne(s, 'rush/said' + n, ['결제를 안 한 사람이 빠졌다.', '다른 반으로 옮긴 사람이 있었다.', '시간이 안 맞는다고 취소한 사람이 있었다.']) + ' 대기 ' + line + '번에서 ' + rest + '번이 됐다.'
        : (n % 2 ? '1분 동안 아무도 안 빠졌다.' : first + '이 먼저 들어갔다.') + ' 대기 ' + line + '번 그대로다.',
      out ? 'good' : 'bad'
    )
  }
  function call(text) {
    sfx('phone')
    board(
      text + '<br><b>' + clerk + ' 전화:</b> “' + mine + ' 오후 반에 자리가 하나 있긴 하세요. 교재비가 따로세요. 9만 원이세요.”',
      '',
      btn('9만 원을 내고 오후 반에 등록한다' + tips('열정+1 피로+4 현금-9'), () => join(1, 9), 'gold wide', s.현금 < 9) +
        btn(
          '끊고 마저 기다린다',
          () => {
            store({ called: true })
            board('전화를 끊고 다시 화면을 봤다. 남은 기회는 두 번이다.')
          },
          'pale wide'
        )
    )
  }
  // 옆에서 한마디씩 거드는 사람. 같은 말은 한 번만 나온다.
  const chatter = () => {
    const { n } = now()
    if (n === 1) return [rival, by('벌써 다 나갔네요. 저희는 잡았어요 ㅎㅎ', '저희는 결제까지 했어요 ㅎㅎ', '다들 들어가셨어요? 저는 아직이에요.')]
    if (n === 3 && !dorm && !on(s, 'separate')) return ['{짝}', by('됐어? 나는 이제 로그인했어.', '됐어? 나는 아직 비밀번호 찾는 중이야.', '시계는 내가 볼게. 너무 빨리 누르지 마.')]
    return null
  }
  function card(c, k, still) {
    const { n, at, line, tried } = now(),
      left = chances - n,
      seats = seatsAt(k, n),
      here = at === k,
      p = here ? waitOdds(k, line, left) : chanceOf(k, n),
      gone = !here && (tried.includes(k) || !p)
    const state = here ? (item.out === 'seat' ? '신청 완료' : '대기 ' + line + '번') : seats ? '남은 자리 ' + seats : '마감'
    const head = '<span style="display:flex;justify-content:space-between;gap:8px"><span>' + c.name + '</span><b style="color:#994235;white-space:nowrap">' + state + '</b></span>'
    // 전화를 받는 동안과 다 끝난 뒤에는 세 반이 어떻게 됐는지만 보여 준다.
    if (still) return btn(head, null, here && item.out === 'seat' ? 'gold' : 'pale', true)
    const tip = here
      ? knows
        ? '1분 더 기다린다. ' + (p < 0.05 ? '끝까지 기다려도 거의 안 돼요.' : '끝까지 기다리면 ' + odds(p) + '.')
        : '1분 더 기다린다'
      : tried.includes(k)
        ? '대기를 뺀 반이에요.'
        : !p
          ? '이제는 눌러도 안 돼요.'
          : knows
            ? '1분에 ' + c.out + '자리쯤 나가요. 지금 누르면 ' + odds(p) + '.'
            : (c.out > 15 ? '자리가 아주 빨리 나가요.' : c.out > 7 ? '자리가 빨리 나가요.' : '자리가 천천히 나가요.')
    return btn(
      head +
        '<small style="display:block">' + t(n || here ? '' : c.note + ' ') + tip + '</small>',
      () => (here ? wait() : apply(k)),
      here ? 'gold' : gone ? 'pale' : '',
      gone
    )
  }
  function board(text, tone = '', end = '') {
    const { n, at } = now(),
      left = chances - n,
      said = end ? null : chatter()
    miniKit.play(
      scene,
      dorm ? '전화 메모' : '{이름}',
      dorm ? '{아이}이/가 전화로 불러 준 반 이름을 적어 두었다. ' + goal + '.' : '“' + goal + '이 제일 좋아. ' + by('나 손 떨려. {나}이/가 눌러.', '안 되면 {나}이/가 알아서 해 줘.', '안 돼도 괜찮으니까 천천히 해.') + '”',
      'full'
    )
    song('tense')
    write(
      '<div class="pl" data-m="web"><div class="mini-top"><span>오전 10시' + (n ? ' ' + n + '분' : ' 정각') + '</span><b>' + (left ? '남은 기회 ' + left + '번' : '접수 마감') + '</b></div>' +
        '<div class="pl-say"' + (tone ? ' data-tone="' + tone + '"' : '') + ' data-m="say" aria-live="polite"><span>' + t(text) + '</span></div>' +
        '<div class="pl-picks">' + classes.map((c, k) => card(c, k, !!end)).join('') + '</div>' +
        (end
          ? '<div class="pl-foot">' + end + '</div>'
          : '<div class="pl-foot">' +
            (said ? '<p class="mini-toast on' + (said[0] === '{짝}' ? ' mate' : '') + '" style="margin:0"><b>' + t(said[0]) + '</b><span>' + t(said[1]) + '</span></p>' : '') +
            (at == null ? btn('그만두고 나가기', skip, 'text wide mini-quit') : '') +
            '</div>') +
        '</div>'
    )
    flash('say', 'mini-hit', 260)
  }
  function start() {
    if (!item.rush) item.rush = { n: 0, at: null, line: 0, tried: [] }
    save()
    after(now().n ? '접수 창을 다시 열었다. 대기 번호는 그대로다.' : '접수 창이 열렸다. 앞에 716명이 있다. 어느 반을 누를까?')
  }
  // 자리를 잡았다. 어느 반인지에 따라 얻는 것이 다르다.
  function seated() {
    const k = item.seat || 0
    song(seasonTune(s))
    talk(
      { place: dorm ? 'bootcamp' : 'academy', who: 'child', face: k ? 'home' : 'cheer' },
      '{이름}',
      [
        by('“됐어? 진짜? 나 지금 팔에 소름 돋았어.”', '“진짜 오전 맞지? 화면 찍어서 보내 줘.”', '“됐어? 고마워. 작년에 못 쓴 운이 이제 왔나 봐.”'),
        by(
          '“오후 반? 그럼 {친구}이랑/랑 저녁에 봐야겠다.”',
          '“오후네. 모의고사는 밤에 풀면 되지, 뭐.”',
          '“오후 반이면 조교가 작년 우리 반 애인데. 선생님이라고 불러야 되나?”',
          '“오후네. 빨래는 밤에 할게.”'
        ),
        '“개념반이라도 된 게 어디야. 선생님이 누군지 찾아볼게.”',
      ][k]
    )
    write(
      header('접수 끝', classes[k].name + ', 한 자리 잡았어요') +
        '<p class="mini-rule">' +
        (dorm
          ? '등록하면 이번 달 주말마다 특강을 들어요.'
          : k > 1
            ? '4주 동안 듣는 무료 특강이에요. 다음 모의고사 전에 끝나요.'
            : '등록하면 ' + (hard ? '수능 때까지 ' : '여섯 달 동안 ') + mine + '마다 ' + skills[weak] + ' 현강이 있어요.' + (fee ? ' 한 달에 ' + fee + '만 원이에요.' : '')) +
        '</p>' +
        stack(
          btn((k > 1 ? '듣는다' : '등록하고 다닌다' + (dorm ? '' : vows.adds(s, '+' + seat))) + tips(gains[k]), () => join(k), 'gold primary') +
            btn(t('이 자리를 ' + pal + '에게 양보한다') + tips('친구+4 피로-3'), give, 'mint')
        )
    )
  }
  const gains = ['열정+3 피로+2', '열정+1 피로+4', skills[weak] + '+2 피로+1']
  function join(k, book = 0) {
    if (k < 2) {
      if (dorm) s.examPractice += 0.7
      else {
        s.flags.classUntil = s.turn + 5
        s.flags.classSubject = weak
        if (day >= 0) changeBoard(s, '+' + seat)
      }
    }
    // 고른 것이 앞으로 무엇을 바꾸는지부터 적는다.
    const till = month({ turn: s.turn + (hard ? 3 : 5) }),
      at = k ? '낮 1시 반' : '아침 7시 40분'
    award(
      classes[k].name,
      (k > 1
        ? '4주 동안 ' + (dorm ? '주말' : other) + '마다 ' + skills[weak] + ' 개념 수업을 듣는다. '
        : dorm
          ? '이번 달 주말마다 ' + at + '에 오답 특강을 듣는다. '
          : mine + '마다 ' + at + '에 ' + skills[weak] + ' 현강을 듣는다. ' + till + '월까지 다니고 한 달에 ' + fee + '만 원이 나간다. ') +
        (book ? '교재는 세 권이었는데 그중 한 권은 우리 집에도 있었다. ' : '') +
        [
          by(
            '첫날 {아이}이/가 이 시간이면 새벽반이라고 투덜거리면서 나갔다. 돈값을 하는지는 다음 모의고사 점수를 보면 알 거다.',
            '첫 시간부터 시험지를 풀게 했다고 한다. {아이}은/는 반도 못 풀었다면서 풀이 죽어서 왔는데, 다음 날 틀린 걸 다시 풀고 있었다.',
            '{아이}은/는 맨 뒤에 앉았다고 한다. 작년 같은 반 애도 와 있어서 쉬는 시간에 둘이 자판기 앞에서 얘기도 했단다.',
            '첫날 저녁 {아이}이/가 전화해서 주말에도 새벽에 일어난다고 투덜거렸다. 힘들면 빼 달라고 할 줄 알았는데 그 말은 안 했다.'
          ),
          by(
            '첫날 {아이}이/가 {친구}이랑/랑 놀다 말고 학원에 갔다. 돈값을 하는지는 다음 모의고사 점수를 보면 알 거다.',
            '첫 시간부터 시험지를 풀게 했다고 한다. 집에 와서는 그날 풀기로 한 모의고사를 밤 열한 시까지 풀었다. 배운 걸 바로 써먹었다고 한다.',
            '조교가 정말 작년 같은 반 애였다. {아이}은/는 쉬는 시간에 그 애가 사 준 음료수를 마시고 왔다고 한다. 선생님이라고는 끝내 못 불렀단다.',
            '첫날 저녁 {아이}이/가 전화해서 밀린 빨래를 밤 열 시에 했다고 했다. 그래도 수업은 들을 만하단다.'
          ),
          by(
            '설명이 여태 들은 것 가운데 제일 쉬웠다고 한다. {아이}은/는 중3 때 대충 넘어간 데를 이제 알겠다고 했다.',
            '“나 이거 여태 외워서 풀었네.” {아이}이/가 첫 수업을 듣고 와서 교과서 앞쪽을 다시 폈다. 늦었다고 생각했는데 지금이라도 들어서 다행이다.',
            '작년에 두 번 들은 단원인데도 한 군데를 잘못 알고 있었다고 한다. {아이}은/는 그날 밤에 그 문제만 열 개를 풀었다.'
          ),
        ][k],
      gains[k] + (book ? ' 현금-' + book : ''),
      { place: dorm ? 'bootcamp' : 'liveClass', who: 'child', face: k > 1 ? 'focus' : 'sleepy' },
      null,
      true
    )
  }
  function give() {
    award(
      '학원 자리를 친구에게 양보한 날',
      by(
        '전화를 받은 {친구}이/가 소리를 질렀다. 대기 31번이었다고 한다. {아이}은/는 ' + mine + '에 열한 시까지 잤다.',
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
  // 통장이 많이 비면 학원에서 새 등록을 안 받는다(slotReason 과 같은 선). 헛손질을 시키지 않고 까닭만 알린다.
  if (!dorm && !item.out && s.현금 < -200 && !s.board.includes(seat)) {
    miniRun = null
    talk(scene, '{이름}', '“현장 강의 접수가 내일이래. 근데 우리 지금 돈 없지?”')
    return write(
      header('수강 신청', '이번 접수는 넘어가요') +
        '<p class="mini-rule">통장이 마이너스 200만 원보다 아래로 내려가서 새 학원비를 낼 수 없어요. 주말은 집에서 쉬어요.</p>' +
        btn('이번에는 신청하지 않는다' + tips('자율+2 피로-2'), skip, 'gold primary wide')
    )
  }
  // 결과를 보고 나갔다 와도 다시 누를 수는 없다.
  if (item.out) return item.out === 'seat' ? seated() : betrayed()
  if (item.rush) return start()
  intro({
    fit: 'full',
    // 휴대폰은 접수 창을 여는 순간 그림을 접는다. 기숙 학원은 전화로 부탁한다.
    scene: dorm ? scene : schoolDetail(scene, 8),
    name: '{이름}',
    line: dorm
      ? '“여기서는 휴대폰도 못 써. {나}이/가 대신 신청해 줘. ' + goal + '이야.”'
      : '“' + skills[weak] + ' 현장 강의 신청해 줘. 꼭 ' + mine + ' 오전이어야 돼. ' + why + '”',
    tag: '수강 신청',
    title: by('아침 10시, 선착순 마감', '8월에도 선착순 마감', '또 선착순 마감', '전화로 부탁받은 수강 신청'),
    rule: '한 번 고를 때마다 1분이 가고 자리가 줄어요. ' + (chances > 5 ? '여섯' : '다섯') + ' 번 안에 한 자리를 잡아 봐요.',
    stake: dorm
      ? '주말 아침 7시 40분 수업이에요. 돈은 더 안 들고, 모의고사 연습이 돼요.'
      : skills[weak] + particle(skills[weak], '이/가') + ' 학원보다 빨리 올라요. 아침 7시 40분 수업이고 ' + (hard ? '수능 때까지' : '여섯 달 동안') + ' 한 달에 ' + fee + '만 원이 들어요.',
    start: '접수 창을 연다',
    go: start,
    skip: '신청하지 않는다',
    pass: skip,
  })
}
// 수능 날은 부모의 하루다. 새벽 부엌, 아침 교문, 기다리는 낮, 저녁 교문.
// 하루의 선택은 점수에 아주 조금(examBonus -1~2), 아이와의 사이에는 크게 남는다.
function examView(item) {
  const { t, el, sfx, song, quiet, talk, intro, play, after, shake, flash, sprite, weaves, mix } = miniKit
  const again = year(s) === 10,
    // 작년 수능 날에 어디서 기다렸고 저녁에 뭐라고 했는지. 놀이가 끝나면 올해 것으로 바뀐다.
    before = again ? s.flags.examDay : null,
    apart = on(s, 'separate'),
    // 배 한 상자를 들고 왔던 반장 엄마와 손가락을 건 집
    pears = again && [...s.log, ...s.album].some((r) => r.body?.includes('수능 날 같이 기다려요'))
  // 막이 끝날 때마다 저장한다. 껐다 켜면 하던 막부터 이어진다.
  const day = (item.day ||= { at: 'lunch' })
  // 3.1 까지는 막을 번호로 적었고 응원도 세 번이었다.
  if (!day.at) {
    day.at = ['lunch', 'gate', 'place', 'wait', 'meet', 'evening'][day.step] || 'lunch'
    if (day.hearts) day.cheer = Math.max(...day.hearts) ? day.hearts.indexOf(Math.max(...day.hearts)) : null
  }
  const keep = (at) => {
    day.at = at
    save()
  }
  const go = (at) => {
    keep(at)
    acts[at]()
  }
  // 도시락에 들어가는 것들. 칸마다 색 글자 하나가 도트 한 점이다.
  const foods = [
    {
      name: '밥',
      unit: '주걱',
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
      unit: '국자',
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
      unit: '개',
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
      unit: '젓가락',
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
      unit: '젓가락',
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
      unit: '개',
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
      unit: '개',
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
      unit: '개',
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
  // 모의고사 날에도 도시락을 싸 보내서 무엇이 남아 왔는지 안다. 두 날을 견주면 오늘 담을 양이 하나로 정해진다.
  //   notes  모의고사 두 날의 쪽지. more 는 사이가 가까운 집의 쪽지에만 한 줄 더 있다. [무엇, 쪽지의 줄, 담아 주면 저녁에 하는 말]
  //   list   [무엇, 맞는 개수, 저녁에 하는 말, {짝}이 본 것]. 저녁 말이 둘이면 모자랐을 때와 많았을 때다
  const wishes = again
    ? [
        {
          notes: [
            '국을 두 국자 담았더니 반을 남겼다. 찹쌀떡은 손도 안 댔다. “올해는 떡 말고 내가 붙을 거야.”',
            '국은 지난번의 반만 담았더니 싹 비웠다. 귤은 하나 넣었는데 점심에 먹고 나니 탐구 전에 먹을 게 없었다고 한다. “하나만 더 있으면 딱인데.”',
          ],
          more: [choco, '초콜릿은 껍질만 남았다.', '초콜릿은 영어 끝나고 먹었어.'],
          list: [
            [cake, 0, '찹쌀떡은 가방에 그대로 있어. 떡 말고 내가 붙는다니까.', '찹쌀떡은 냉장고에 도로 들어가 있던데.'],
            [orange, 2, ['귤 하나 더 있었으면 좋았을 텐데. 탐구 전에 배고팠어.', '귤은 하나 남겼어. 그건 {나} 먹어.'], '귤은 두 개는 있어야 한다던데.'],
            [soup, 1, '국이 많아서 남겼어. 영어 시간에 화장실 가고 싶을까 봐.', '국은 한 국자 담은 날만 안 남겼어.'],
          ],
          fine: '도시락 딱 맞았어. 귤 두 개인 거 어떻게 알았어?',
        },
      ]
    : [
        {
          notes: [
            '국을 두 국자 담았더니 반이 남아 왔다. 영어 시간에 화장실에 가고 싶을까 봐 남겼단다. 김치는 뚜껑도 안 열었다.',
            '국은 지난번의 반만 담았더니 싹 비웠다. 계란말이는 두 개 넣었는데 모자랐다고 한다. “하나만 더 있었으면 딱인데.”',
          ],
          more: [choco, '초콜릿은 빈 껍질만 돌아왔다.', '초콜릿은 수학 끝나고 먹었어.'],
          list: [
            [soup, 1, '국이 많아서 남겼어. 영어 시간에 화장실 가고 싶을까 봐.', '국은 한 국자 담은 날만 안 남겼어.'],
            [kimchi, 0, '김치는 냄새 날까 봐 뚜껑도 안 열었어.', '김치는 두 번 다 그대로 왔던데.'],
            [egg, 3, ['계란말이 하나만 더 있었으면 딱인데.', '계란말이가 많아서 남겼어. 배부르면 졸리잖아.'], '계란말이는 세 개면 딱이라던데.'],
          ],
          fine: '국 딱 좋았어. 계란말이 세 개인 거 어떻게 알았어?',
        },
        {
          notes: [
            '찹쌀떡이 그대로 돌아왔다. 시험 보는 날에 먹으면 체할 것 같단다. 국은 두 국자 담았더니 반이 남았다.',
            '국은 지난번의 반만 담았더니 싹 비웠다. 귤은 하나 넣었는데 ' + withMate + ' 반씩 나눠 먹었단다. “하나씩 먹었으면 좋았을 텐데.”',
          ],
          more: [choco, '초콜릿은 빈 껍질만 돌아왔다.', '초콜릿은 수학 끝나고 먹었어.'],
          list: [
            [cake, 0, '찹쌀떡은 ' + seatmate + ' 줬어. 나는 체할 것 같아서.', '찹쌀떡은 냉장고에 도로 들어가 있던데.'],
            [orange, 2, ['귤이 하나라서 ' + withMate + ' 가위바위보 했어.', '귤은 ' + withMate + ' 하나씩 먹고도 남았어.'], '귤은 하나로 둘이 나눠 먹었다던데.'],
            [soup, 1, '국이 많아서 남겼어. 영어 시간에 화장실 가고 싶을까 봐.', '국은 한 국자 담은 날만 안 남겼어.'],
          ],
          fine: '귤 하나는 ' + seatmate + ' 줬어. 두 개 넣어 줄 줄 알았어.',
        },
        {
          notes: [
            '밥을 두 주걱 담았더니 배가 불러서 영어 시간에 졸았단다. “반만 먹을걸.” 김치는 냄새가 날까 봐 뚜껑도 안 열었다.',
            '밥은 지난번의 반만 담았더니 딱 좋았다고 한다. 초콜릿은 두 개 넣었는데 국어와 수학이 끝나고 하나씩 먹었다. “영어 끝나고 먹을 게 없었어.”',
          ],
          more: [orange, '귤은 껍질만 돌아왔다.', '귤은 점심에 먹었어. 달더라.'],
          list: [
            [rice, 1, '밥이 너무 많았어. 영어 시간에 진짜 졸렸어.', '밥은 한 주걱 먹은 날이 안 졸렸대.'],
            [choco, 3, '초콜릿이 하나 모자랐어. 영어 끝나고 먹을 게 없더라.', '초콜릿은 시험 하나 끝날 때마다 하나씩 먹는대.'],
            [kimchi, 0, '김치는 냄새 날까 봐 뚜껑도 안 열었어.', '김치는 두 번 다 그대로 왔던데.'],
          ],
          fine: '밥 딱 좋았어. 초콜릿 세 개인 거 어떻게 알았어?',
        },
      ]
  const wish = wishes[Math.floor(roll(s, 'wish') * wishes.length)],
    // 기숙 학원에 있던 해에는 휴가 나온 날 집에서 풀어 본 모의고사다.
    noteDays = s.repeatMode === 3 ? ['8월 휴가 때', '10월 휴가 때'] : ['6월 모의고사 날', '8월 모의고사 날'],
    close60 = s.신뢰 > 60,
    noteText = (i) => wish.notes[i] + (i && close60 ? ' ' + wish.more[1] : '')

  // 도시락 가방. 저녁에 까만 패딩 사이에서 이 가방으로 아이를 찾는다. 무늬는 miniKit.weaves.
  const bags = [
    ['초록 체크', 'check', '#23806c', '#d8f3df'],
    ['파란 줄무늬', 'line', '#3767b5', '#eaf2ff'],
    ['노란 하트', 'heart', '#f0b52e', '#d1402c'],
  ]
  const strangers = [
    ['빨간 체크', 'check', '#b8402a', '#ffe0d4'],
    ['분홍 줄무늬', 'line', '#c2578b', '#ffe6f1'],
    ['보라 하트', 'heart', '#7a5fa5', '#efe6ff'],
    ['회색', 'plain', '#7d7684', '#7d7684'],
    ['빨간색', 'plain', '#b8402a', '#b8402a'],
    ['초록색', 'plain', '#2e4f46', '#2e4f46'],
  ]
  // 우리 아이 가방과 헷갈리는 가방 둘. 빛깔만 같거나 무늬만 같다.
  const lookalikes = [
    [['초록 줄무늬', 'line', '#23806c', '#d8f3df'], ['파란 체크', 'check', '#3767b5', '#eaf2ff']],
    [['파란 체크', 'check', '#3767b5', '#eaf2ff'], ['초록 줄무늬', 'line', '#23806c', '#d8f3df']],
    [['노란 줄무늬', 'line', '#f0b52e', '#fff3d0'], ['보라 하트', 'heart', '#7a5fa5', '#efe6ff']],
  ]
  const bagArt = ([name, weave, a, b], cls = '') => sprite(weaves[weave], { 1: a, 2: b, o: '#2a1b33' }, cls, name)
  // 교문의 사람들(examcrowd). 윗줄은 뒷모습이고 아랫줄은 앞모습이다. 0번이 딸, 1번이 아들, 3번이 부모다.
  // 다른 수험생이 모두 얼굴을 가렸으면 우리 아이가 바로 보인다. 셋 가운데 하나는 얼굴이 보이는 남의 집 아이로 세운다.
  const boy = s.family.girl ? 0 : 1,
    others = [6, 7, 5 - boy]
  const person = (cell, bag) =>
    `<span class="mini-dot mini-body"><i style="${sheetCss('examcrowd', 4, 2, cell)}"></i>${bag ? bagArt(bag, 'mini-held') : ''}</span>`
  // 교문 앞. 아침에는 푸르고 저녁에는 붉다.
  const yard = (late) => `<span class="mini-yard${late ? ' late' : ''}"><i style="${sheetCss('season', 3, 3, 1)}"></i></span>`

  // 1막. 새벽 부엌
  function morning() {
    artLoad(['examcrowd', 'season'])
    intro({
      fit: 'pic',
      scene: { place: 'lunchbox', who: 'meOnly', tone: 'tired', alarm: 'calendar' },
      name: '새벽 부엌',
      line: '어젯밤에 뭐 싸 줄까 물었더니 {아이}은/는 “알아서 해 줘. {나}이/가 알잖아” 하고 들어갔다.',
      tag: again ? '두 번째 수능 날' : '수능 날',
      title: again ? '다시 새벽 5시 40분, 부엌' : '새벽 5시 40분, 부엌',
      rule: '수능 날처럼 먹어 보려고 ' + (s.repeatMode === 3 ? '집에서 모의고사를 푼 날' : '모의고사 날') + '에도 도시락을 쌌어요. 그날 남은 걸 보고 양을 정해요.',
      stake: '도시락과 교문 앞에서 하는 말은 {아이} 마음에 남고, 점수에도 조금 영향을 줘요.',
      start: '도시락을 싼다',
      go: pack,
      skip: '저녁까지 건너뛴다',
      pass: brief,
    })
  }
  const tally = ['', '한', '두', '세', '네', '다섯']
  function pack() {
    const box = foods.map(() => 0),
      rooms = ['국통', '밥통', '반찬 칸', '주머니'],
      // 키가 작은 화면에서는 머리글을 접고 도시락 네 칸을 한 줄로 놓아야 마지막 단추까지 한 화면에 든다.
      wide = innerWidth > 810,
      low = innerHeight < (wide ? 700 : 620)
    const note = (text) => (el('say').innerHTML = t(text))
    const draw = () => {
      el('box').innerHTML = rooms
        .map(
          (name, r) =>
            '<div class="mini-room-' +
            r +
            '"><small>' +
            name +
            '</small><div' +
            (low ? ' style="flex-wrap:nowrap;gap:0"' : '') +
            '>' +
            foods
              .map((f, i) =>
                f.room === r && box[i]
                  ? btn(
                      sprite(f.dots, f.hue).repeat(box[i]) + '<b>' + box[i] + '</b>',
                      () => take(i),
                      'mini-put',
                      false,
                      f.name + ' ' + box[i] + ', 누르면 하나 빼기'
                    ).replace('<button', low ? '<button style="min-width:0;padding-inline:0"' : '<button')
                  : ''
              )
              .join('') +
            '</div></div>'
        )
        .join('')
    }
    // 몇 개 담았는지는 도시락 아래 줄에 적는다. 도시락 위에 띄우면 담은 것이 가려진다.
    const count = (i) =>
      note(foods[i].name + (box[i] ? ' ' + tally[box[i]] + ' ' + foods[i].unit + ' 담았어요.' : ' 뺐어요.'))
    const put = (i) => {
      if (box[i] >= foods[i].max) {
        sfx('bad')
        shake('box')
        return note(foods[i].name + ' 더는 안 들어가요.')
      }
      box[i]++
      sfx('pop')
      draw()
      count(i)
    }
    const take = (i) => {
      box[i]--
      sfx('tap')
      draw()
      count(i)
    }
    // 쪽지는 언제든 다시 본다. {짝}은 셋 가운데 하나만 알려 준다.
    const look = (i) => {
      sfx('page')
      note('<b>' + noteDays[i] + ':</b> ' + noteText(i))
    }
    const ask = () => {
      const told = wish.list[Math.floor(roll(s, 'wishHint') * wish.list.length)][3]
      sfx(apart ? 'tap' : 'chat')
      note(apart ? '휴대폰 메모장에 하나만 적어 놨다. ‘' + told.replace(/(던데|던대)?\.$/, '') + '’' : '자던 {짝}이/가 눈을 감은 채 말했다. “' + told + ' 나머지는 몰라.”')
    }
    const done = () => {
      if (!box[rice] && !box[soup] && !box[egg]) {
        sfx('bad')
        shake('box')
        return note('아직 밥도 국도 없어요.')
      }
      day.box = box
      sfx('good')
      go('bag')
    }
    const html =
      (low ? '' : '<div class="mini-top"><span>도시락 싸기</span><b>누르면 담고, 담은 걸 누르면 빼요</b></div>') +
        '<div class="pl-cards" data-cols="3" style="margin-bottom:8px">' +
        [btn(noteDays[0].replace(/ .+/, '') + ' 쪽지', () => look(0)), btn(noteDays[1].replace(/ .+/, '') + ' 쪽지', () => look(1)), btn(t(apart ? '내 메모' : '{짝}한테 묻기'), ask)]
          .map((b) => b.replace('<button', '<button style="min-height:44px;margin:0;padding:4px;font-size:15px"'))
          .join('') +
        '</div>' +
        '<div class="pl-note" data-m="say" aria-live="polite" style="min-height:' + (wide && low ? 84 : 104) + 'px;margin-bottom:8px;padding:6px 11px;font-size:15px;line-height:1.5"></div>' +
        '<div class="mini-lunch" data-m="box"' + (low ? ' style="grid-template:' + (wide ? 113 : 82) + 'px / 1fr 1fr minmax(0,2.3fr) minmax(0,2.3fr);gap:4px;padding:5px"' : '') + '></div>' +
        '<div class="mini-shelf">' +
        foods
          .map((f, i) =>
            btn(sprite(f.dots, f.hue) + '<span>' + f.name + '</span>', () => put(i), 'mini-food')
          )
          .join('') +
        '</div>' +
        btn('이만하면 됐다', done, 'gold wide')
    playKit.board({ scene: { place: 'lunchbox', who: 'meOnly', tone: 'tired' }, html })
    note('<b>' + noteDays[0] + ':</b> ' + noteText(0))
    draw()
  }
  function bagTime() {
    day.box ||= foods.map((_, i) => wish.list.find(([k]) => k === i)?.[1] ?? 1)
    play(
      { place: 'lunchbox', who: 'meOnly', tone: 'tired' },
      '아침 7시',
      '뚜껑을 닫는데 {아이}이/가 뒤에서 보고 있었다. 아무 말도 안 했다.',
      'pic'
    )
    write(
      '<div class="mini-top"><span>어느 가방에 넣을까요?</span></div>' +
        '<p class="mini-rule">' +
        t('저녁에 교문에서 이 가방을 보고 {아이}을/를 찾아요.') +
        '</p>' +
        '<div class="mini-bags">' +
        bags
          .map((b, i) =>
            btn(bagArt(b) + '<span>' + b[0] + '</span>', () => {
              day.bag = i
              sfx('pop')
              go('gate')
            })
          )
          .join('') +
        '</div>'
    )
  }

  // 2막. 교문 앞. 떠오르는 말 가운데 하나만 할 수 있다.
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
    day.bag ??= 0
    play(
      { place: 'dawn', who: 'me', face: 'quiet' },
      '아침 7시 40분',
      '시험장 교문 앞이다. 까만 패딩을 입은 애들이 줄지어 들어간다.',
      'low'
    )
    const stageHtml =
      '<div class="mini-stage" data-m="stage">' +
      yard(false) +
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<div class="mini-ahead" style="--lane:${[17, 80, 27, 90][i]}%;--door:${i % 2 ? 57 : 43}%;--wait:${-i * 2.6}s">` +
            person(2, strangers[(i * 2 + 1) % 6]) +
            '</div>'
        )
        .join('') +
      '<div class="mini-walk mine" data-m="walk">' +
      person(boy, bags[day.bag]) +
      '</div><div class="mini-walk me" data-m="me">' +
      person(3) +
      '</div><div class="mini-word" data-m="word"></div></div>'
    const answer = (w) => {
      if (day.word) return
      day.word = w.id
      miniRun = { clock: miniClock() }
      sfx(w.trust < 0 ? 'bad' : 'heart')
      const bubble = el('word')
      bubble.hidden = false
      bubble.className = 'mini-word said'
      bubble.innerHTML = t(w.id === 'wave' ? '(손을 흔든다)' : wordText(w))
      el('walk').className = 'mini-walk mine gone'
      el('me').classList.add('stop')
      // 이미 한 말은 껐다 켜도 되돌릴 수 없다.
      keep('place')
      el('foot').innerHTML =
        '<p class="mini-rule">' + t(w.back) + '</p>' + btn('교문에서 돌아선다', choosePlace, 'gold wide mini-tall')
    }
    if (day.word) return go('place')
    write(
      '<div class="mini-top"><span>아침 7시 40분, 교문 앞</span><b>한마디만 할 수 있어요</b></div>' +
        stageHtml +
        '<div data-m="foot">' +
        stack(
          [...mix(words, 'gateWord'), wave]
            .map((w) =>
              btn(t(w.id === 'wave' ? '말없이 손을 흔든다' : wordText(w)), () => answer(w), 'option')
            )
            .join('')
        ) +
        '</div>'
    )
    el('word').hidden = true
  }

  // 3막. 어디에서 기다릴까. 줄은 국어, 수학, 점심, 영어, 탐구 차례다. 2초에 하나씩 지나가니 짧게 적는다.
  const places = [
    {
      name: '회사에 간다',
      place: 'office',
      lines: [
        '보고서를 한 줄도 못 읽었다.',
        '옆자리 계산기 소리도 거슬렸다.',
        '구내식당 밥을 반도 못 먹었다.',
        '듣기 시간에는 나도 숨을 죽였다.',
        '박 부장이 먼저 들어가라고 했다.',
      ],
      fx: '체력-2',
    },
    {
      name: '절에 간다',
      place: 'temple',
      lines: [
        '방석이 모자라서 서 있는 사람도 많다.',
        '절을 서른 번 하니까 무릎이 아팠다.',
        '옆 사람이 “우리 애도 밥 먹겠죠?” 했다.',
        '듣기 시간이라 목탁 소리도 그쳤다.',
        '다리에 쥐가 나서 코에 침을 발랐다.',
      ],
      fx: '체력-4 예민-4',
    },
    {
      name: '성당에 간다',
      place: 'cathedral',
      lines: [
        '초를 켜는 줄이 길어서 한참 섰다.',
        '묵주를 어디까지 돌렸는지 잊었다.',
        '마당에서 김밥을 먹으며 시계만 봤다.',
        '듣기 시간에는 다들 기침도 참았다.',
        '옆 사람이 우는 나한테 휴지를 줬다.',
      ],
      fx: '체력-3 예민-4',
    },
    {
      name: '교회에 간다',
      place: 'church',
      lines: [
        '앞 화면에 ‘1교시 국어’라고 떴다.',
        '수학만 잘 보게 해 달라고 했다.',
        '점심에 찰밥이 나와서 두 그릇 먹었다.',
        '듣기 시간에는 피아노도 안 쳤다.',
        again ? '작년에 본 사람과 눈인사를 했다.' : '맨 뒤에서 {이웃} 엄마가 울고 있었다.',
      ],
      fx: '체력-3 예민-4',
    },
    {
      name: '집에서 기다린다',
      place: 'living',
      lines: [
        '어제 돌린 청소기를 또 돌렸다.',
        '냉장고를 왜 열었는지 까먹고 서 있었다.',
        '아침에 남은 반찬을 서서 먹었다.',
        '위층이 쿵쿵거려서 화가 났다.',
        '{아이} 침대에 앉아서 기다렸다.',
      ],
      fx: '체력-1 예민+2',
    },
  ]
  // 두 번째 해에 바뀌는 줄. same 은 작년과 같은 데서, other 는 다른 데서 기다릴 때다. 숫자는 시간표의 줄이다.
  const secondTime = [
    {
      same: { 0: '작년처럼 일이 손에 안 잡혔다.' },
      other: { 0: '일하면 나을까 했는데 아니었다.' },
      both: { 1: '다들 내 눈치를 보며 전화를 작게 받는다.', 4: '박 부장이 가방을 주며 퇴근하라고 했다.' },
    },
    {
      same: { 0: '작년 자리는 싫어서 다른 데 앉았다.' },
      other: { 0: '절할 줄 몰라서 앞사람만 따라 했다.' },
      both: { 4: '옆 사람은 애가 세 번째 수능이란다.' },
    },
    {
      same: { 0: '작년 그 자리에 초를 또 켰다.', 4: '올해는 내가 옆 사람한테 휴지를 줬다.' },
      other: { 0: '앞사람은 애가 둘 다 오늘 시험이란다.', 4: '우는 옆 사람한테 휴지를 줬다.' },
      both: {},
    },
    {
      same: { 0: '작년의 나처럼 벌써 우는 사람이 있다.' },
      other: { 0: '처음 온 교회라 맨 뒤에 앉았다.' },
      both: {},
    },
    {
      same: { 0: '청소는 안 하려고 했는데 또 했다.' },
      other: { 0: '가만히 못 있고 신발장을 정리했다.' },
      both: {
        2: '{아이} 점심시간에 맞춰 밥을 먹었다.',
        4: '{아이} 책상에 ‘끝나면 놀기’라고 써 있다.',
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
    if (pears) lines[2] = i ? '반장 엄마와 김밥을 나눠 먹었다.' : '반장 엄마가 밥 먹었냐고 문자를 했다.'
    return lines
  }
  // 지난달에 빌러 간 곳이 있으면 거기로 다시 간다. 집에서 빌었거나 옛 저장이면 집마다 다르다.
  const shrine = { temple: 1, church: 2 }[s.flags.prayed] ?? 1 + Math.floor(roll(s, 'shrine') * 3)
  function choosePlace() {
    const back = s.flags.prayed === 'temple' ? '지난달에 간 절에 또 간다' : s.flags.prayed === 'church' ? '지난달에 간 성당에 또 간다' : null
    miniRun = null
    talk(
      { place: 'dawn', who: 'meOnly', tone: 'tired' },
      '아침 8시 10분',
      pears
        ? '{아이}이/가 들어갔다. 길 건너에서 반장 엄마가 손을 들었다. 같이 기다리기로 한 걸 안 잊고 보온병까지 들고 왔다.'
        : again
          ? '{아이}이/가 들어가고 교문 앞에 부모들만 남았다. 작년에 본 얼굴도 있었는데 서로 모르는 척했다.'
          : '{아이}이/가 들어가고 교문 앞에 부모들만 남았다. 다들 발이 안 떨어지는지 교문만 보고 있었다.',
      { fit: 'ask' }
    )
    write(
      header('기다리는 하루', '저녁까지 어디에 있을까요?') +
        (day.word === 'promise' ? '<p class="mini-hint always">저녁에 붕어빵을 사 가기로 했어요.</p>' : '') +
        stack(
          [0, shrine, 4]
            .map((i) =>
              btn(
                (i === shrine && back) || places[i].name,
                () => {
                  day.place = i
                  go('wait')
                },
                'option'
              )
            )
            .join('')
        )
    )
  }
  // 하루를 한 시간씩 눌러서 넘긴다. 응원은 하루에 한 번이고, 아침에 어느 과목인지를 고른다.
  const periods = [
    ['국어', '오전 8시 40분', '지문이 길면 숨부터 쉬어.'],
    ['수학', '오전 10시 30분', '막히면 다음 문제로 가.'],
    ['점심', '낮 12시 10분', '꼭꼭 씹어 먹어.'],
    ['영어', '오후 1시 10분', '졸리면 허벅지를 꼬집어.'],
    ['탐구', '오후 2시 50분', '거의 다 왔다. 밀려 쓰지만 마.'],
  ]
  // 마지막 모의고사에서 제일 못 본 과목. 아이가 제일 걱정한 과목이고, 그때 응원하면 저녁에 사이가 더 가까워진다.
  const worry = (() => {
    const last = s.mock?.at(-1)?.scores
    if (!last) return 1
    const poor = last.slice(0, 5).map((r) => r.grade)
    const each = [poor[0], poor[1], -1, poor[2], (poor[3] + poor[4]) / 2]
    return each[1] >= Math.max(...each) ? 1 : each.indexOf(Math.max(...each))
  })()
  // 지난 모의고사를 보고 온 날 아이가 한 말. 걱정하는 과목은 말을 돌리고, 괜찮은 과목은 웃으면서 투덜댄다.
  const mutters = {
    0: { worry: ['“국어는 몰라. 밥 줘.”', '“국어 얘기는 내일 하자.”'], fine: ['“국어 지문은 재밌더라.”', '“국어 보다가 졸 뻔했어.”'] },
    1: { worry: ['“수학 얘기는 하지 마.”', '“수학? 그냥 봤어.”'], fine: ['“수학 답이 4만 네 번 나왔어.”', '“수학 보다가 샤프심 다 썼어.”'] },
    3: { worry: ['“영어는… 아무것도 아니야.”', '“영어는 묻지 마.”'], fine: ['“영어 듣기에 강아지가 짖었어.”', '“영어 지문에 떡볶이가 나왔어.”'] },
    4: { worry: ['“탐구는 다음에 말할게.”', '“탐구? 아직 안 매겨 봤어.”'], fine: ['“탐구 때 배에서 소리 났어.”', '“탐구 전에 화장실 뛰어갔어.”'] },
  }
  // 점심시간에 응원하던 때의 저장도 있어 다섯 가지를 다 적어 둔다.
  const thought = ['국어 시간에', '수학 시간에', '점심 먹는데', '영어 시간에', '탐구 시간에']
  function waitThrough() {
    day.place ??= 0
    if (day.cheer == null) return cheerUp()
    if (day.hour === 3 && !day.heard) return listening()
    const spot = places[day.place],
      lines = linesAt(day.place)
    miniRun = null
    let now = (day.hour ??= 0),
      over = false
    if (day.heard) hush(200)
    play(
      { place: spot.place, who: 'meOnly', tone: 'listen' },
      '기다리는 하루',
      '{아이} 휴대폰은 꺼져 있다. 저녁까지는 연락이 안 된다.',
      'list'
    )
    write(
      '<div class="mini-top"><span>기다리는 하루</span><b data-m="hour"></b></div>' +
        '<ol class="mini-day">' +
        periods
          .map(
            ([name], i) =>
              `<li data-m="row${i}"><b>${name}</b><span data-m="line${i}"></span><i data-m="love${i}"></i></li>`
          )
          .join('') +
        '</ol><p class="mini-say" data-m="say">' + (day.heard ? t(day.heard) : '') + '</p><div class="mini-act" data-m="act"></div>'
    )
    const button = () => {
      el('act').innerHTML = over
        ? btn('교문으로 간다', () => go('meet'), 'gold wide mini-tall')
        : btn(now < periods.length - 1 ? `${periods[now + 1][0]} 시간까지 기다린다` : '시험이 끝날 때까지 기다린다', next, 'gold wide mini-tall')
    }
    function paint(fresh) {
      periods.forEach((_, k) => {
        el('row' + k).className = k === now ? 'on' : k < now ? 'past' : ''
        if (k <= now) el('line' + k).innerHTML = t(lines[k])
        if (k <= now && day.cheer === k) el('love' + k).textContent = '♥'
      })
      el('hour').textContent = periods[now][1]
      if (day.cheer === now) {
        el('say').textContent = '속으로 말했다. “' + periods[now][2] + '”'
        if (fresh) {
          sfx('heart')
          flash('row' + now, 'mini-hit', 320)
        }
      } else if (now !== 3) el('say').textContent = ''
    }
    function next() {
      day.hour = ++now
      save()
      if (now === 3 && !day.heard) return listening()
      if (now < periods.length) {
        sfx('schoolbell')
        paint(true)
        return button()
      }
      over = true
      periods.forEach((_, k) => (el('row' + k).className = 'past'))
      el('hour').textContent = '오후 4시 37분'
      el('say').innerHTML = t(apart ? '시험이 끝났다. 이제 나온다.' : '{짝}이/가 문자를 보냈다. “끝났다. 이제 나온다.”')
      el('act').innerHTML = ''
      // 영어 듣기부터 꺼 둔 음악이 마지막 종 뒤에 처음 듣는 곡으로 돌아온다.
      sfx('schoolbell')
      typeof thump === 'function' && thump('heavy')
      after(quiet() ? 0 : 2600, () => {
        song('gate')
        button()
      })
    }
    if (now >= periods.length) {
      now = periods.length - 1
      paint()
      return next()
    }
    paint(true)
    if (now) sfx(now === 3 ? 'page' : 'schoolbell')
    button()
  }
  // 아침 8시 40분. 네 과목 가운데 하나에만 마음을 쓴다.
  function cheerUp() {
    miniRun = null
    talk(
      { place: places[day.place].place, who: 'meOnly', tone: 'listen' },
      '오전 8시 40분',
      '국어 시험이 시작됐다. 지난 모의고사를 보고 와서 {아이}이/가 한 말이 하나씩 생각났다.',
      { fit: 'ask' }
    )
    write(
      header('응원은 하루에 한 번', t('{아이}이/가 제일 걱정하는 과목은?')) +
        '<p class="mini-hint always">' + t('{아이}은/는 걱정하는 과목 얘기가 나오면 말을 돌려요. 맞히면 저녁에 나와 사이 +2.') + '</p>' +
        stack(
          [0, 1, 3, 4]
            .map((i) =>
              btn(
                `<b>${periods[i][0]}</b><span>${t(pickOne(s, 'mutter/' + i, mutters[i][i === worry ? 'worry' : 'fine']))}</span>`,
                () => {
                  day.cheer = i
                  day.hour = 0
                  save()
                  sfx('pick')
                  waitThrough()
                },
                'option mini-mutter'
              )
            )
            .join('')
        )
    )
  }
  const hush = (ms) => typeof Sound !== 'undefined' && Sound.still?.(ms)
  // 오후 1시 10분, 영어 듣기. 음악이 꺼진다. 무엇을 고르든 점수와는 아무 상관이 없다.
  function listening() {
    day.hour = 3
    miniRun = null
    play({ place: places[day.place].place, who: 'meOnly', tone: 'listen' }, '오후 1시 10분', '영어 듣기 시간이다.', 'list')
    const answer = (text) => {
      day.heard = text
      save()
      sfx('chat')
      el('buzz').classList.add('held')
      el('quiet').querySelector('p').innerHTML = t(text)
      el('act').className = ''
      el('act').innerHTML = btn('계속 기다린다', waitThrough, 'gold wide mini-tall')
    }
    write(
      '<div class="mini-quiet" data-m="quiet"><b>오후 1시 10분</b><span class="mini-buzz" data-m="buzz" aria-hidden="true"><i></i></span><p>' +
        t(again ? '영어 듣기 시간이다. 비행기도 안 뜬다. 그때 내 휴대폰이 떨렸다. 올해도 할머니다.' : '영어 듣기 시간이다. 비행기도 안 뜬다. 그때 내 휴대폰이 떨렸다. 할머니다.') +
        '</p><div class="pl-picks" data-m="act" style="width:100%">' +
        btn('끊고 문자를 보낸다', () => answer('할머니한테서 답장이 왔다. “끊었냐. 잘했다.”'), 'option') +
        btn('밖으로 나가서 받는다', () => answer('“어머니, 지금 듣기 시간이에요.” 작게 말했더니 할머니가 먼저 끊으셨다. 조금 있다가 문자가 왔다. “미안하다. 나도 떨려서.”'), 'option') +
        btn('전원을 끈다', () => answer('휴대폰을 끄니 몇 시인지도 모르겠다. 벽시계만 보면서 듣기 시간이 끝나기를 기다렸다.'), 'option') +
        '</div></div>'
    )
    hush(1000)
    sfx('phone')
    typeof thump === 'function' && thump('beat')
  }

  // 4막. 다 똑같이 까만 패딩이다. 아침에 들려 보낸 가방을 찾는다.
  function meet() {
    day.bag ??= 0
    song('gate')
    const mine = bags[day.bag],
      home = Math.floor(roll(s, 'mineAt') * 3),
      seat = Math.floor(roll(s, 'mineSeat') * 4),
      look = (day.look ||= { g: 0, wrong: 0, out: [] })
    // 네 명씩 세 무리. 비슷한 가방은 우리 아이가 없는 무리와 같이 있는 무리에 하나씩 섞는다.
    const bagsAt = (g) => {
      const list = mix(strangers.filter(([name]) => !lookalikes[day.bag].some((b) => b[0] === name)), 'crowd' + g).slice(0, 4)
      const trick = Math.floor(roll(s, 'trick' + g) * 3)
      list[g === home ? (seat + 1 + trick) % 4 : trick] = lookalikes[day.bag][g % 2]
      if (g === home) list[seat] = mine
      return list
    }
    play(
      { place: 'gate', tag: '시험장 교문', who: 'meOnly', tone: 'listen' },
      '저녁 교문',
      again
        ? '문이 열렸다. 올해도 다 까만 패딩이다.'
        : '문이 열렸다. 다 까만 패딩이다.',
      'board'
    )
    write(
      '<div class="mini-top"><span>아침에 들려 보낸 가방: ' + mine[0] + '</span><b data-m="group"></b></div>' +
        '<div class="mini-stage tall" data-m="stage"></div>' +
        '<div data-m="foot"><p class="mini-rule" data-m="say"></p><div data-m="act"></div></div>'
    )
    const say = (text) => (el('say').innerHTML = t(text))
    const end = (how) => {
      day.found = how
      day.wrong = look.wrong
      s.flags.examBonus = bonus()
      s.sat = csat(s)
      keep('evening')
      sfx(how ? 'success' : 'chat')
      say(
        how
          ? look.wrong
            ? '남의 집 아이를 ' + (tally[look.wrong] || '여러') + ' 번 부르고 나서야 찾았다. “{나}, 방금 누구한테 인사한 거야?”'
            : '한 번에 찾았다. “어떻게 바로 알았어?” 걸음걸이만 보고 알았다고 우겼는데 실은 가방을 봤다.'
          : '등 뒤에서 누가 패딩을 잡아당겼다. “{나}, 어딜 봐. 나 여기 있어.”'
      )
      el('act').innerHTML = btn('나란히 걷는다', evening, 'gold wide mini-tall')
    }
    const pick = (i, button) => {
      if (day.at !== 'meet' || button.disabled) return
      if (look.g === home && i === seat) {
        button.classList.add('found')
        return end(true)
      }
      look.wrong++
      look.out.push(i)
      save()
      sfx('bad')
      shake(button)
      button.disabled = true
      button.style.opacity = 0.45
      say('“미안해요, 우리 아이인 줄 알았어요.” 그 애가 든 건 ' + bagsAt(look.g)[i][0] + ' 가방이었다.')
    }
    const pass = () => {
      if (look.g === home) return end(false)
      look.g++
      look.out = []
      save()
      sfx('page')
      group()
    }
    function group() {
      el('group').textContent = look.g + 1 + ' / 3'
      el('stage').innerHTML = yard(true)
      bagsAt(look.g).forEach((bag, i) => {
        const b = document.createElement('button'),
          own = look.g === home && i === seat
        b.type = 'button'
        b.className = 'mini-kid'
        b.setAttribute('aria-label', bag[0] + ' 가방을 든 아이')
        b.innerHTML = person(own ? 4 + boy : others[(i + look.g) % 3], bag)
        b.firstElementChild.style.animation = 'none'
        b.style.cssText = 'left:' + (14 + i * 24) + '%;top:' + (i % 2 ? 70 : 60) + '%;transform:translate(-50%,-50%) scale(' + (i % 2 ? 1.5 : 1.3) + ');z-index:' + (i % 2 ? 2 : 1)
        if (look.out.includes(i)) {
          b.disabled = true
          b.style.opacity = 0.45
        }
        b.addEventListener('click', () => pick(i, b))
        el('stage').append(b)
      })
      say(look.g ? '다음 아이들이 나왔다. {아이}이/가 있으면 눌러요.' : '{아이}이/가 있으면 눌러요. 비슷한 가방을 든 아이도 있어요.')
      el('act').innerHTML = btn('여기에는 없다', pass, 'wide mini-tall')
    }
    group()
  }

  // 하루가 시험에 남긴 아주 작은 차이. 셈은 옛 규칙의 폭(-1~2)을 그대로 쓴다.
  const kept = () => wish.list.filter(([i, n]) => (day.box?.[i] || 0) === n).length
  function bonus() {
    const word = [...words, wave].find((w) => w.id === day.word)
    return limit(
      // 0.5 는 3.1 까지 보온통 뚜껑과 수학 시간 응원이 주던 몫의 평균이다. 부모가 속으로 응원했다고 점수가 오르지는 않는다.
      [-0.5, 0, 0.25, 0.5][kept()] + 0.5 + (word?.bonus || 0),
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
  // 하나도 안 담았을 때. 모자랐을 때와는 할 말이 다르다.
  const missing = {
    [rice]: '밥이 없던데? 반찬만 먹었어. 짰어.',
    [soup]: '국통이 비어 있던데? 밥이 잘 안 넘어갔어.',
    [egg]: '계란말이 어디 갔어? 칸칸이 다 열어 봤어.',
    [orange]: '귤 없더라. 점심에 그거 생각했는데.',
    [choco]: '초콜릿 없더라. 쉬는 시간마다 빈 주머니만 뒤졌어.',
  }
  function lunchTalk() {
    const has = (i) => day.box[i] > 0
    // 쪽지에 한 줄 더 적혀 있던 것을 넣어 준 집에서는 그 얘기도 한다.
    const more = close60 && has(wish.more[0]) ? ' ' + wish.more[2] : ''
    const broken = wish.list.find(([i, n]) => (day.box[i] || 0) !== n)
    if (broken) {
      const [i, n, lines] = broken
      if (!has(i) && missing[i]) return missing[i] + more
      const line = Array.isArray(lines) ? lines[+(day.box[i] > n)] : lines
      return line + (more || (i !== orange && !wish.list.some((w) => w[0] === orange) && has(orange) ? ' 그래도 귤은 다 먹었어.' : ''))
    }
    // 국을 끝까지 채운 날에는 뚜껑이 꽉 끼어 있다. 전날 밤 뚜껑을 같이 여닫아 봤거나 손에 익은 옛 통을 꺼내 준 집은 그럴 일이 없다.
    const eased = s.log.some((r) => /토끼 그림이 반쯤 지워진|냉장고 밑/.test(r.body || ''))
    if (day.box[soup] > 2 && !eased) return '보온통이 안 열려서 한참 낑낑댔어. 옆자리 애가 열어 줬어.'
    return wish.fine + more
  }
  // 10월에 빌었던 일이 수능 날 저녁에 한 번 돌아온다. 운이 좋은 해는 school.js 의 luckyDay 와 같은 셈이다.
  function prayTalk() {
    const [where, secret] =
      (again
        ? { temple: ['절에 가서 초를 켠', '날짜를 잘못 써서 두 번이나 갔다는 말은'], church: ['성당에 가서 기도한', '똑같은 말만 열 번 했다는 말은'], home: ['식탁 앞에서 빈', '실은 딴생각도 많이 했다는 말은'] }
        : { temple: ['절에 가서 기도한', '실은 가스 불 걱정만 했다는 말은'], church: ['성당에 가서 기도한', '실은 주차 걱정만 했다는 말은'], home: ['식탁에 물 떠 놓고 빈', '실은 저녁 반찬 생각만 했다는 말은'] })[s.flags.prayed] || []
    if (!where) return ''
    return s.sat?.fortuity
      ? ' 찍은 게 하나 맞은 것 같다길래 지난달에 ' + where + ' 얘기를 했다. ' + secret + ' 안 했다.'
      : ' 지난달에 ' + where + ' 얘기를 했더니 {아이}이/가 “그래서 덜 떨렸나?” 하고 웃었다.'
  }
  function evening() {
    day.box ||= []
    song('gate')
    const ear =
      day.cheer == null
        ? ''
        : day.cheer === worry
          ? thought[worry] + ' 제일 떨렸는데 갑자기 귀가 간지럽더라. {나}이/가 내 생각 했지? '
          : thought[day.cheer] + ' 귀가 간지럽더라. {나}이/가 내 생각 했지? '
    const promised = day.word === 'promise'
    talk(
      { place: 'gate', tag: '시험장 교문', who: 'me', face: s.sat.type === 2 ? 'sleepy' : 'home', tone: 'listen' },
      '{이름}',
      '“' + lunchTalk() + '” 몇 걸음 더 가서 {아이}이/가 말했다. “' + ear + examTalk() + '”',
      { fit: 'ask' }
    )
    write(
      header('저녁 5시 반', '뭐라고 할까요?') +
        '<p class="mini-hint always">' +
        ['도시락 양은 셋 다 못 맞혔어요.', '도시락 양은 셋 가운데 하나를 맞혔어요.', '도시락 양은 셋 가운데 둘을 맞혔어요.', '도시락 양을 셋 다 맞혔어요.'][
          kept()
        ] +
        '</p>' +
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
      trust + (word?.trust || 0) + kept() + (day.cheer === worry ? 2 : 0) + (!day.found ? 0 : day.wrong ? 1 : 2)
    )
    s.flags.examDay = { word: day.word, place: day.place, lunch: kept(), end: how }
    award(
      {
        ask: '수능 날 저녁, 앞서 걷는 아이',
        bag: again ? '수능 날 저녁, 도로 들고 온 문제집' : '수능 날 저녁, 가벼워진 가방',
        listen: '수능 날 저녁, 붕어빵 봉투',
      }[how],
      text + (how === 'ask' ? '' : prayTalk()) + ' 성적표는 12월에 나온다.',
      (total < 0 ? '신뢰' + total : '신뢰+' + total) +
        ' 스트레스-' +
        (how === 'ask' ? 1 : 5) +
        ' ' +
        places[day.place].fx +
        (apart ? '' : ' 부부+2'),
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
      { place: 'gate', tag: '시험장 교문', who: 'me', face: 'sleepy' },
      null,
      true
    )
  }
  const acts = { lunch: morning, bag: bagTime, gate, place: choosePlace, wait: waitThrough, meet, evening }
  if (!acts[day.at]) day.at = 'lunch'
  acts[day.at]()
}
// 밤에 데리러 가는 길. 차는 알아서 가고, 길에서 무슨 일을 만날 때마다 멈춰 서서 고른다. 빠르기를 맞추는 놀이가 아니다.
// 신호와 학교 앞을 지켜도 늘 제시간에 온다. 어기면 조금 일찍 오지만 아이가 싫어하고 과태료가 나온다.
function routeView() {
  const { t, el, sfx, play, loop, after, onRead, pop, quiet } = miniKit
  const rain = roll(s, 'rain') < 0.4,
    // 짝과 따로 사는 달에는 집에 기다리는 사람이 없다.
    apart = on(s, 'separate')
  const scene = { place: 'wayHome', who: 'me', face: 'home', tone: 'smile', alarm: 'chat' }
  const words = {
    hello: '“아, 타니까 살 것 같다. 가자.”',
    chatter: [
      '“내일 1교시가 체육이야. 말이 돼?”',
      '“이 삼각김밥은 참치가 다 밑에 있어.”',
      '“나 휴대폰 두고 왔… 아, 손에 있네.”',
      apart ? '“거실 불 켜 놓고 나왔어? 아깝게.”' : '“거실 불 켜져 있다. {다른부모}도 안 자네.”',
    ],
    red: ['“{나}, 방금 빨간불이었어!”', '“또 빨간불이야. 나 무서워.”', '“그냥 늦게 가도 된다니까.”'],
    zone: '“여기 학교 앞이야. 왜 이렇게 빨리 달려?”',
  }
  // 길 위의 것들. 자리는 달마다 조금씩 다르다.
  const jit = (key, n) => Math.round((roll(s, key) - 0.5) * n)
  const zone = [90, 215 + jit('zone', 20)],
    lamps = [315 + jit('lamp1', 30), 480 + jit('lamp2', 40), 640 + jit('lamp3', 40)],
    goal = 760
  // 파란불, 노란불, 빨간불이 켜져 있는 시간
  const cycle = [2600, 1100, 1900],
    round = cycle[0] + cycle[1] + cycle[2],
    turnOf = (i, time) => {
      const at = (time + roll(s, 'phase' + i) * round) % round
      return at < cycle[0] ? 0 : at < cycle[0] + cycle[1] ? 1 : 2
    }
  const state = { flash: 0, reds: 0, fast: 0, talk: '' },
    plan = (minutes) => pickupPlan({ minutes, reds: state.reds, fast: state.fast })
  const pxPerMeter = 1.6,
    carX = 62,
    WIDE = 300
  // 도트 풍경. 세로는 196 점이고, 가로는 앞에서 WIDE 점까지만 보인다.
  function paint(g, at, time, v, state) {
    const box = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(Math.round(x), Math.round(y), w, h)
    }
    const sky = ['#191b38', '#23264c', '#33345f']
    sky.forEach((c, i) => box(0, i * 36, 340, 37, c))
    if (!rain) {
      for (let i = 0; i < 16; i++) box((i * 67 + 21) % 340, (i * 29 + 5) % 52, 2, 2, '#8d8fbf')
      box(268, 12, 16, 16, '#ffe9b0')
      box(262, 10, 14, 14, sky[0])
    }
    const far = (at * pxPerMeter * 0.18) % 60
    for (let i = -1; i < 7; i++) {
      const h = 34 + ((i + 7) % 3) * 13
      box(i * 60 - far, 104 - h, 40, h, '#2b2c55')
      for (let y = 0; y < 3; y++)
        box(i * 60 - far + 8 + ((i + y + 7) % 3) * 9, 111 - h + y * 12, 5, 5, '#c9a65e')
    }
    // 상가 줄. 같은 자리에서는 늘 같은 가게가 보인다.
    const names = ['치킨', '편의점', '독서실', '국밥', 'PC방', '세탁소', '노래방', '약국'],
      open = [1, 1, 1, 1, 1, 0, 1, 0],
      walls = ['#4a4468', '#51425f', '#3f4568', '#4b4a62', '#48405f'],
      signs = ['#d8523f', '#1fa384', '#3f7fd8', '#9a6fd0', '#e0619c']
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
          const dark = (k * 5 + y * 3 + n * 7) % 4
          box(x + 7 + n * 14, 124 - h + y * 13, 8, 8, dark ? '#33304e' : '#ffe39a')
        }
      // 밤에는 문 닫은 가게의 간판이 꺼져 있다.
      const shut = !open[k % 8]
      box(x + 3, 84, 60, 15, shut ? '#3a3654' : signs[(k * 3) % 5])
      g.fillStyle = shut ? '#77729a' : '#fff6df'
      g.fillText(names[k % 8], x + 33, 95.5)
      box(x + 8, 101, 20, 17, '#2d2a45')
      box(x + 34, 101, 24, 13, shut ? '#2d2a45' : '#ffe6b0')
    }
    // 길과 차선
    box(0, 118, 340, 9, '#6a6484')
    box(0, 127, 340, 69, '#2f2d47')
    const px = (m) => carX + (m - at) * pxPerMeter
    box(px(zone[0]), 127, (zone[1] - zone[0]) * pxPerMeter, 69, '#6e3640')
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
    lamps.forEach((m, i) => {
      const x = px(m),
        on = state.lamp?.[0] === i ? state.lamp[1] : turnOf(i, time)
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
    box(door, 22, 120, 96, '#5a5684')
    // 밤의 우리 집은 거실 한 칸만 불이 켜져 있다.
    for (let y = 0; y < 3; y++)
      for (let n = 0; n < 5; n++)
        box(door + 9 + n * 22, 54 + y * 16, 14, 9, y !== 1 || n !== 3 ? '#37345a' : '#ffe08a')
    box(door + 14, 28, 92, 20, '#ff9e79')
    g.fillStyle = '#2f2538'
    g.font = '700 14px Gal, monospace'
    g.fillText('우리 집', door + 60, 43)
    // 전조등 불빛과 우리 차
    for (let n = 0; n < 6; n++)
      box(carX + 30 + n * 15, 148 - n * 2, 15, 26 + n * 5, 'rgba(255,221,130,' + (0.36 - n * 0.054) + ')')
    const y = 130 - (v > 4 ? Math.round(Math.sin(time * 0.02)) * 0.6 : 0)
    box(carX - 48, 174, 78, 4, '#3f3b52')
    box(carX - 50, y + 17, 80, 22, '#d9694a')
    box(carX - 36, y, 48, 18, '#d9694a')
    box(carX - 32, y + 4, 19, 13, '#d8f0f3')
    box(carX - 10, y + 4, 18, 13, '#d8f0f3')
    box(carX - 27, y + 7, 9, 10, '#f3c9a5')
    box(carX - 28, y + 4, 11, 5, '#4a3140')
    box(carX - 4, y + 7, 9, 10, '#f3c9a5')
    box(carX - 5, y + 4, 11, 5, '#6b6470')
    box(carX + 24, y + 22, 6, 6, '#fff1a8')
    box(carX - 50, y + 22, 5, 7, v < 1 ? '#ff3b30' : '#8c2f2a')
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
    box(0, 191, WIDE * Math.min(1, at / goal), 5, '#ffce72')
    if (state.flash > 0) {
      g.globalAlpha = Math.min(1, state.flash / 160)
      box(0, 0, 340, 196, '#ffffff')
      g.globalAlpha = 1
    }
  }
  function board() {
    play(scene, '밤 12시 18분, {이름}', '“집에 가면 바로 잘게.”', 'full')
    write(
      '<div class="mini-top"><span>12시 45분까지 집</span><b data-m="time">' +
        plan(0).arrive +
        '</b></div><div class="mini-road" data-m="road">' +
        '<canvas width="680" height="444" role="img" aria-label="집까지 가는 길"></canvas>' +
        '</div>' +
        '<div class="mini-ride"><i>' +
        (typeof avatar === 'function' ? avatar(s, 'child', 'home', 56) : '') +
        '</i><p class="mini-back" data-m="back"></p></div><div class="mini-foot" data-m="foot"></div>'
    )
    const g = el('road').querySelector('canvas').getContext('2d')
    g.scale(680 / WIDE, 680 / WIDE)
    g.imageSmoothingEnabled = false
    return g
  }
  // 옆자리에서 들리는 말
  function voice(text, bad) {
    const box = el('back')
    if (!box) return
    box.innerHTML = t(text)
    box.className = 'mini-back' + (bad ? ' bad' : '')
    miniKit.flash(box, 'mini-hit', 300)
  }
  function broke(kind) {
    const line = kind === 'fast' ? words.zone : words.red[Math.min(state.reds, 2)]
    state[kind]++
    state.flash = 260
    sfx('stamp')
    pop('road', kind === 'fast' ? '찰칵! 속도 위반' : '찰칵! 신호 위반', 'bad')
    voice(line, true)
  }
  function arrive(p) {
    el('foot').innerHTML =
      '<p class="mini-rule">' +
      p.arrive +
      ', 집 앞이에요. ' +
      (p.margin > 0 ? p.margin + '분 일찍 왔어요.' : p.margin ? -p.margin + '분 늦었어요.' : '딱 맞춰 왔어요.') +
      '</p>' +
      btn('시동을 끈다', () => finish(p), 'gold wide')
  }
  function finish(p) {
    const broken = state.reds + state.fast,
      why = [state.reds ? '빨간불을 ' + (state.reds > 1 ? ['', '', '두', '세'][state.reds] + ' 번 ' : '') + '지나쳤다' : '', state.fast ? '학교 앞에서 시속 30을 넘겼다' : ''].filter(Boolean)
    award(
      p.arrive + ', 집 앞',
      broken
        ? '집에 오는 내내 {아이}이/가 손잡이를 꽉 잡고 있었다. 빨리 재우고 싶어서 서두르다가 ' +
            why.join('. ') +
            '. 2주 뒤에 과태료 고지서가 왔다. ' +
            (broken > 1 ? '모두 ' : '') +
            p.fine +
            '만 원이었다.'
        : p.margin < 0
          ? '{아이}이/가 가방을 멘 채로 누웠다. 양치는 하고 자라고 하려고 들어갔더니 벌써 자고 있었다. 가방만 벗겨 주고 나왔다.'
          : '{아이}은/는 삼각김밥 두 개를 다 먹고 딸기우유를 마시다가 잠들었다. 신호마다 살살 섰더니 집에 올 때까지 안 깼다. 깨워서 양치만 시키고 한 시 전에 재웠다.',
      [p.fx, state.talk].filter(Boolean).join(' '),
      { ...scene, face: broken ? 'startled' : 'sleepy' }
    )
  }
  function drive() {
    const g = board()
    // 어디서, 무슨 일, 고를 말 둘, 신호등이면 [몇 번째 등, 불], 가는 동안 아이가 하는 말
    const rule = (bad, safe, rush) => [
      { say: safe, note: '2분 더 걸려요', safe: true },
      { say: rush, note: bad === 'fast' ? '과속이에요' : '신호 위반이에요', bad },
    ]
    const stops = [
      { at: zone[0] - 20, says: words.hello, text: '학교 앞은 시속 30까지예요. 밤이라 아무도 없어요.', picks: rule('fast', '천천히 지나간다', '그냥 달린다') },
      { at: lamps[0] - 14, says: words.chatter[0], text: '노란불이에요. 곧 빨간불로 바뀌어요.', lamp: [0, 1], picks: rule('reds', '멈춘다', '얼른 지나간다') },
      {
        at: lamps[1] - 14,
        says: '“{나}, 나 아까 엎드려 있었어. 문제가 하나도 안 풀려서.”',
        text: '빨간불에 서 있는데 {아이}이/가 창밖을 보면서 말했다.',
        lamp: [1, 2],
        picks: [
          { say: '“오늘은 그만하고 푹 자자.”', back: '“…응. 내일 할래.” {아이}이/가 의자를 뒤로 눕혔다.', fx: '스트레스-3' },
          { say: '“뭐가 제일 안 풀렸어?”', back: '“수학. 말하니까 좀 낫다.” {아이}이/가 한숨을 쉬더니 웃었다.', fx: '의욕+2' },
        ],
      },
      { at: lamps[2] - 14, says: words.chatter[3], text: '또 빨간불이에요. 다른 차가 한 대도 없어요.', lamp: [2, 2], picks: rule('reds', '파란불까지 기다린다', '그냥 간다') },
    ]
    let minutes = 6,
      at = 0,
      time = 0
    const show = (v = 0) => {
      el('time').textContent = plan(minutes).arrive
      paint(g, at, time, v, state)
    }
    // 다음 자리까지 차가 저절로 간다. 그동안 아이가 옆에서 말한다.
    function ride(to, then) {
      const from = at,
        span = quiet() ? 1 : 1500 + (to - from) * 4
      let went = 0
      el('foot').innerHTML = '<p class="mini-rule">집으로 가고 있어요.</p>'
      loop((dt) => {
        went = Math.min(span, went + dt)
        time += dt
        state.flash = Math.max(0, state.flash - dt)
        const x = went / span
        at = from + (to - from) * (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)
        show(x < 1 ? 40 : 0)
        if (x < 1) return
        miniRun = { clock: miniClock() }
        then()
      })
    }
    const step = (i) => {
      const stop = stops[i]
      state.lamp = stop?.lamp
      if (!stop) return ride(goal, () => arrive(plan(minutes)))
      minutes += 3
      if (i !== 2) voice(stop.says)
      ride(stop.at, () => ask(stop, i))
    }
    function ask(stop, i) {
      if (i === 2) voice(stop.says)
      const next = (text) => {
        el('foot').innerHTML = '<p class="mini-rule">' + t(text) + '</p><div data-m="next"></div>'
        onRead('next', t(text) + el('back').textContent, '계속 간다', () => step(i + 1))
      }
      el('foot').innerHTML =
        '<p class="mini-rule">' +
        t(stop.text) +
        '</p><div class="mini-pair">' +
        stop.picks
          .map((p, n) =>
            btn(
              t(p.say) + (p.note ? '<small>' + p.note + '</small>' : ''),
              () => {
                if (p.bad) {
                  broke(p.bad)
                  show()
                  // 카메라가 한 번 번쩍이고 바로 길이 다시 보인다.
                  after(160, () => {
                    state.flash = 0
                    show()
                  })
                  return next(p.bad === 'fast' ? '과속 카메라에 찍혔어요. 과태료가 나와요.' : '신호 카메라에 찍혔어요. 과태료가 나와요.')
                }
                sfx('good')
                if (p.back) {
                  state.talk = p.fx
                  voice(p.back)
                  return next('파란불로 바뀌었다.')
                }
                minutes += 2
                step(i + 1)
              },
              n ? 'pale' : 'mint',
            ),
          )
          .join('') +
        '</div>'
    }
    step(0)
  }
  miniKit.intro({
    fit: 'full',
    scene,
    name: '밤 12시 15분, {이름}',
    line: '스터디카페 앞에서 {아이}을/를 태웠다. “먹으면서 가도 돼? 집에 가면 바로 잘게.”',
    tag: '집에 가는 길',
    title: '12시 45분까지 우리 집으로',
    rule: '차는 알아서 가요. 길에서 무슨 일을 만나면 어떻게 할지 골라요.',
    stake: '제시간에 가면 {아이}이/가 덜 피곤해요. 서두르다 신호를 어기면 과태료를 내요.',
    start: '출발한다',
    go: drive,
    skip: '건너뛰기<small>평소처럼 잘 데려온 걸로 해요</small>',
    pass: () => {
      const p = pickupPlan({ minutes: 24, plain: true })
      award(p.arrive + ', 집 앞', '{아이}은/는 삼각김밥을 하나 먹고 잠들었다. 집 앞에서 깨우니 아직도 스터디카페인 줄 알았다.', p.fx, {
        ...scene,
        face: 'sleepy',
      })
    },
  })
}
// 아이가 밤에 어렵게 꺼낸 말을 듣는다. 내가 본 것과 안 맞는 말을 골라 다시 물어보면 말 못 한 것까지 해 준다.
// 아이가 하는 말은 hear.js 에 일마다 따로 있다.
function talkView(item = {}) {
  const { t, el, sfx, shake, flash, after, quiet, tips } = miniKit
  const scene = { place: 'room', who: 'me', face: 'uneasy', tone: 'listen' },
    row = hearing.of(item),
    all = row.beats.length,
    counts = ['하나도 못 들었다', '하나를 들었다', '둘을 들었다']
  const end = (r, first = '') =>
    award(r.title, first + r.body, r.fx, { ...scene, face: r.grade ? 'home' : 'quiet' }, null, r.grade === 2)
  function finish() {
    const { heard, cuts } = item.hear
    end(
      hearing.ending(item, { heard, cuts }),
      heard === all ? '{아이}이/가 말 못 한 것 셋을 다 들었다. ' : '{아이}이/가 말 못 한 것 셋 가운데 ' + counts[heard] + '. '
    )
  }
  // 어깨까지 보이는 큰 그림. 고개를 숙이면 bowed, 들면 uneasy 를 쓴다.
  function face(up) {
    const near = el('near'),
      box = el('kid'),
      size = Math.round(Math.min(box.clientHeight / 0.84, box.clientWidth * 1.15))
    near.classList.toggle('up', up)
    box.innerHTML = typeof avatar === 'function' ? avatar(s, 'child', up ? 'uneasy' : 'bowed', size, true) : ''
  }
  const say = (text, tone = '') => {
    el('say').dataset.tone = tone
    el('say').innerHTML = '<span>' + t(text) + '</span>'
  }
  const act = (html) => (el('act').innerHTML = html)
  // 들은 만큼 불이 켜진다.
  const dots = (n) =>
    (el('step').innerHTML =
      '<span class="pl-dots" aria-hidden="true">' +
      row.beats.map((_, i) => '<i' + (i < item.hear.heard ? ' class="on"' : '') + '></i>').join('') +
      '</span>&nbsp; ' + (n + 1) + ' / ' + all)
  // 한 가지 얘기가 끝날 때마다 저장한다. 껐다 켜면 다음 얘기부터 이어진다.
  function next(got) {
    item.hear.n++
    item.hear.heard += got
    item.hear.missed = []
    save()
  }
  function ask() {
    const { n, left, missed } = item.hear
    if (n >= all) return finish()
    const [, hidden, blurt, , { see, bits, at, ask: again }] = row.beats[n],
      reply = hearing.replyOf(row.beats[n])
    dots(n)
    face(false)
    el('ask').textContent = t('{아이}이/가 한 말 가운데, 내가 본 것과 이어지는 말은?')
    say('<b>내가 본 것</b><br>' + see)
    function right() {
      act('')
      el('ask').textContent = ''
      say('“' + again + '”')
      sfx('tap')
      const answered = () => {
        if (!el('say')) return
        next(1)
        dots(n)
        face(true)
        flash('kid', 'mini-hit', 300)
        sfx('good')
        say('“' + again + '” 하고 물으니 {아이}이/가 고개를 들었다.<br><b>“' + hidden + '”</b>', 'good')
        act(btn(reply === '응.' ? '고개를 끄덕인다' : '“' + t(reply) + '”', ask, 'gold wide mini-tall'))
      }
      quiet() ? answered() : after(900, answered)
    }
    function wrong(i) {
      item.hear.cuts.push(blurt)
      el('ask').textContent = ''
      item.hear.missed.push(i)
      const more = left > 0
      if (more) item.hear.left--
      else next(0)
      save()
      sfx('bad')
      shake('near')
      say(
        hearing.missed(row.beats[n], i, n) + '<br><b>“…아니야. 됐어.”</b>',
        'bad'
      )
      act(
        more
          ? btn('“미안. 계속 말해 줘.”<small>내가 본 것을 다시 읽고 골라요</small>', ask, 'gold wide mini-tall')
          : btn('가만히 옆에 있는다', ask, 'gold wide mini-tall')
      )
    }
    act(
      '<div class="pl-picks">' +
        bits.map((text, i) => btn('“' + t(text) + '”', () => (i === at ? right() : wrong(i)), missed.includes(i) ? 'pale' : '', missed.includes(i))).join('') +
        '</div><p class="mini-hint always" style="margin:8px 0 0">' +
        (left ? '엉뚱한 걸 물어도 ' + ['', '한', '두'][left] + ' 번은 다시 물어볼 수 있어요.' : '이제 엉뚱한 걸 물으면 그 얘기는 못 들어요.') +
        '</p>'
    )
  }
  function board() {
    miniKit.play(scene, '{아이}의 방', row.open, 'full')
    write(
      '<div class="pl"><div class="mini-top"><span>' +
        t('{아이}의 말 듣기') +
        '</span><b data-m="step"></b></div>' +
        '<div class="mini-near" data-m="near" style="min-height:clamp(100px,21vh,300px);' +
        (typeof albumImage === 'function' ? albumImage.css('room', s) : '') +
        '"><div data-m="kid"></div></div>' +
        '<div class="pl-say" data-m="say" aria-live="polite"></div>' +
        '<p class="pl-ask" data-m="ask"></p>' +
        '<div data-m="act"></div></div>'
    )
    ask()
  }
  if (item.hear) return board()
  miniKit.intro({
    fit: 'full',
    scene,
    name: '{이름}',
    line: row.door + row.open,
    tag: '{아이}의 방',
    title: '말 못 한 것까지 듣기',
    rule: '내가 본 것이 하나 나와요. {아이}이/가 한 말 셋 가운데 그것과 이어지는 말을 눌러 물어봐요.',
    stake: '맞게 물으면 {아이}이/가 못 하던 말을 해 줘요. 엉뚱한 걸 물으면 입을 다물어요.',
    art: '<div class="mini-worth">' + tips('신뢰+7 스트레스-4') + '</div>',
    start: '옆에 앉아서 듣는다',
    go: () => {
      item.hear = { n: 0, heard: 0, left: hearing.tries(s), cuts: [], missed: [] }
      save()
      board()
    },
    skip: '건너뛰기',
    pass: () => end(hearing.passed(item)),
  })
}
// 식탁에서 하는 모의 면접. 누구나 하는 말을 눌러 빼면 아이가 정말 겪은 일만 남는다.
function interviewView() {
  const { t, el, sfx, play, loop, shake, bust } = miniKit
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
    '우리 반 애들이 학교에 어떻게 오는지 조사했습니다.',
    '여덟 명이 부모님 차로 왔고 저도 그랬습니다.',
    '왜 그런지 물어봤더니 거의 다 늦잠이었습니다.',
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
          (s.flags.labMine ? '{나}이/가' : '{다른부모}이/가 마실 물인 줄 알고') + ' 찬물을 부었습니다.',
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
          '물이 끓는 시간을 집에서 세 번 쟀습니다.',
          '같은 냄비인데 세 번 다 달랐습니다.',
          '왜 다른지 설명할 수 있을 때까지 배우고 싶습니다.',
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
        // 첫째 질문에서 조사 얘기를 벌써 했으면 다른 일을 말한다.
        why === survey || why[0] === survey[0]
          ? [
              true,
              '창문 얘기',
              '1학년 때 교실 창문을 여는 당번이었습니다.',
              '당번이 끝난 뒤에도 제가 제일 먼저 와서 계속 열었습니다.',
              '추운 날에는 친구들이 닫으라고 소리를 질렀습니다.',
            ]
          : [true, '등교 얘기', ...survey],
      ])
  // 외운 말 둘을 진짜 있었던 일 셋 사이에 끼운다. 섞이는 차례는 집마다, 질문마다 다르다.
  const orders = ['rfrrf', 'frrfr', 'rrfrf', 'rfrfr', 'frrrf'],
    shift = Math.floor(roll(s, 'interview/order') * orders.length)
  const weave = (n, real, fake) => {
    const from = { r: [...real], f: fake.map((v) => '*' + v) }
    return [...orders[(shift + n * 2) % orders.length]].map((k) => from[k].shift())
  }
  const rounds = again
    ? [
        [
          '“한 해를 더 준비했네요. 뭐가 달라졌어요?”',
          weave(
            0,
            [
              '작년에는 떨어진 게 다 운 탓이라고 했습니다.',
              '올해는 틀린 문제를 친구한테 보여 주고 물어봤습니다.',
              '모르면 모른다고 말하게 된 게 제일 달라졌습니다.',
            ],
            ['실패는 성공의 어머니라고 생각합니다.', '한층 더 성장한 모습을 보여 드리겠습니다.']
          ),
        ],
        ['“올해 기억에 남는 일은요?”', weave(1, school, ['끈기의 소중함을 깨달았습니다.', '포기하지 않는 자세를 배웠습니다.'])],
        [
          '“마지막으로 하고 싶은 말이 있나요?”',
          weave(
            2,
            [
              '또 떨어지면 어떻게 할지 물어보실 줄 알았습니다.',
              '안 물어보셔서 다행입니다.',
              '작년 이맘때보다 덜 떨리는 것 같습니다.',
            ],
            ['뽑아 주시면 뼈를 묻겠습니다.', '무엇이든 할 준비가 되어 있습니다.']
          ),
        ],
      ]
    : [
        [
          '“우리 학과에 왜 지원했어요?”',
          weave(
            0,
            why,
            [
              ['어릴 때부터 이 학과만 바라봤습니다.', '소통하는 인재가 되고 싶습니다.'],
              ['어릴 때부터 과학에 관심이 많았습니다.', '세계적인 연구자가 되겠습니다.'],
              ['어릴 때부터 남을 돕는 게 꿈이었습니다.', '따뜻한 의료인이 되겠습니다.'],
              ['예술은 제 삶의 전부입니다.', '세상에 없던 것을 만들겠습니다.'],
            ][field]
          ),
        ],
        ['“학교에서 기억에 남는 일은요?”', weave(1, school, ['리더십을 발휘해 반을 이끌었습니다.', '협동의 소중함을 깨달았습니다.'])],
        [
          '“마지막으로 하고 싶은 말이 있나요?”',
          weave(
            2,
            [
              '아까 문 앞에서 인사를 두 번 했습니다.',
              '너무 떨려서 한 걸 잊어버렸습니다.',
              '그래도 제가 겪은 일은 다 말씀드렸습니다.',
            ],
            ['뽑아 주시면 뼈를 묻겠습니다.', '학교의 명예를 높이겠습니다.']
          ),
        ],
      ]
  // kept 는 끝내 못 빼 준 외운 말. 결과에는 정말 남은 말만 적는다.
  const kept = []
  let good = 0,
    slips = 0
  function round(n) {
    if (n === rounds.length) return finish()
    const [ask, raw] = rounds[n],
      left = new Set(raw.flatMap((v, i) => (v[0] === '*' ? [i] : [])))
    play(scene, '면접관이 된 {나}', ask, 'full')
    write(
      '<div class="mini-chair"><i data-m="kid">' +
        bust('uneasy') +
        '</i><div><small>' +
        t('면접관이 된 {나}') +
        '<b data-m="step">' +
        (n + 1) +
        ' / ' +
        rounds.length +
        '</b></small><p>' +
        t(ask) +
        '</p></div></div>' +
        '<div class="mini-speech" data-m="speech"></div><div class="mini-foot" data-m="act">' +
        '<p class="mini-say" data-m="say">누구나 하는 말을 눌러서 빼요.</p>' +
        // 아이가 다 말할 때까지는 눌리지 않는다. 그 뒤로는 시간을 재지 않는다.
        btn('이대로 말하게 한다', () => close(), 'gold wide', true).replace('<button', '<button data-m="done"') +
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
      const say = el('say')
      say.classList.add('no', 'bad')
      say.textContent = '“그건 진짜 있었던 일이야.”'
    }
    function close() {
      if (over) return
      over = true
      miniRun = { clock: miniClock() }
      sfx(left.size ? 'tap' : 'good')
      for (const i of left) {
        kept.push(raw[i].slice(1))
        el('bit' + i)?.classList.add('kept')
      }
      el('kid').innerHTML = bust(left.size ? 'uneasy' : 'giggle')
      el('act').innerHTML =
        '<p class="mini-rule">' +
        t(
          left.size
            ? '누구나 하는 말이 ' + left.size + '개 남았어요.'
            : ['“이제 내가 하는 말 같아.”', '“이런 얘기 해도 돼? 웃으시면 어떡해?”', '“이 정도면 안 떨고 할 수 있겠다.”'][n]
        ) +
        '</p>' +
        btn(n < rounds.length - 1 ? '다음 질문' : '의자에서 일어난다', () => round(n + 1), 'gold wide')
    }
    // 말은 한 조각씩 나온다. 다 나오면 천천히 읽고 뺄 것을 고른다.
    loop((dt) => {
      if (over || shown === raw.length) return
      time += dt
      if (time > shown * 950) add()
      if (shown < raw.length) return
      el('done').disabled = false
      if (!left.size) close()
    })
  }
  // 면접을 얼마나 잘 봤는지는 합격 점수에 들어간다(school.js). 연습하면서 는 말솜씨는 조용히 더하고, 무엇이 나아졌는지는 글로 적는다.
  function result(n, title, body) {
    s.flags.interview = n
    s.표현 = limit(s.표현 + n + 1, 0, 100)
    award(
      title,
      body +
        ' ' +
        [
          '면접 점수는 많이 깎인 것 같다고 한다.',
          '면접 점수는 조금 깎였을 것 같다고 한다.',
          '면접을 같이 본 애들보다 잘 본 것 같다고 한다.',
        ][n],
      '신뢰+' + (n + 1) + ' 체력-2' + (n ? '' : ' 스트레스+2'),
      { place: 'interviewRoom', who: 'child', face: ['quiet', 'school', 'proud'][n] },
      null,
      n === 2
    )
  }
  function finish() {
    const line = kept[0]?.replace(/\.$/, '')
    // 하나도 안 빼 줬으면 외운 말을 그대로 들고 간다.
    if (!good && !slips)
      return result(
        0,
        '외운 말을 다 하고 온 면접',
        '연습할 때 내가 한마디도 안 빼 줬더니 {아이}이/가 “' + line + '”까지 다 말하고 왔다고 한다. “교수님이 그건 누가 써 줬냐고 물으셨어.” 내 얼굴이 다 화끈거렸다.'
      )
    // 진짜 겪은 일만 빼라고 했으면 아이가 제 얘기를 못 한다.
    if (!good)
      return result(
        0,
        '자기 얘기를 못 하고 온 면접',
        '연습할 때 내가 정말 있었던 일을 자꾸 빼라고 했다. {아이}은/는 무슨 말을 해도 되는지 헷갈려서 외운 말만 하고 왔다고 한다. “겪은 일을 말해 보라고 하시는데 생각이 안 났어.” 나 때문인 것 같아 미안했다.'
      )
    if (kept.length)
      return result(
        kept.length + slips <= 3 ? 1 : 0,
        kept.length + slips <= 3 ? '외운 말이 조금 남은 면접' : '외운 말이 많이 남은 면접',
        '“‘' +
          line +
          '’ 했더니 교수님이 그런 말은 많이 들었다고 하셨어.” 연습할 때 내가 못 빼 준 말이다. ' +
          (kept.length + slips <= 3 ? '나머지는 {아이}이/가 자기 얘기로 대답하고 왔다고 한다.' : '그런 말이 자꾸 나와서 자기 얘기는 반도 못 했다고 한다.')
      )
    if (slips > 1)
      return result(
        slips > 3 ? 0 : 1,
        '한 번 말이 막힌 면접',
        '외운 말은 하나도 안 하고 왔다. 그런데 연습할 때 내가 정말 있었던 일까지 빼라고 한 게 생각나서 한 번 말이 막혔단다. “교수님이 괜찮다고 기다려 주셨어.”'
      )
    result(
      2,
      '자기 얘기로 다 한 면접',
      again
        ? '“작년에 왜 떨어졌냐고는 안 물어보셨어. 그냥 ‘잘 왔어요’ 하셨어.” {아이}은/는 집에 오는 내내 그 말을 몇 번이나 했다.'
        : '“' + laugh + '에서 교수님이 진짜로 웃으셨어. 그다음부터는 하나도 안 떨렸어.” {아이}이/가 집에 오는 버스에서 그 얘기만 했다.'
    )
  }
  miniKit.intro({
    fit: 'full',
    scene,
    name: '식탁 앞 {이름}',
    line: again
      ? '“올해 면접관은 좀 무서워도 돼. 나 이제 스무 살이야.”'
      : '“면접관 해 줘. 무서운 걸로. 근데 너무 무서우면 안 돼.”',
    tag: '면접 전날',
    title: again ? '올해도 식탁에서 하는 면접' : '식탁에서 하는 면접',
    rule: '“인재가 되겠습니다”처럼 누구나 하는 말은 눌러서 빼고, {아이}이/가 정말 겪은 일은 남겨요.',
    stake: '잘 빼 주면 면접 보는 대학에 붙을 가능성이 조금 올라가요.',
    start: '“들어오세요.”',
    go: () => round(0),
    skip: '건너뛰기<small>연습은 하고 잔 걸로 쳐요</small>',
    // 건너뛰어도 보통은 한 것으로 친다.
    pass: () => {
      s.flags.interview = 1
      s.표현 = limit(s.표현 + 2, 0, 100)
      award(
        '짧게 연습하고 간 면접',
        again
          ? '질문 두 개만 해 보고 일찍 재웠다. “옆자리 애가 안 떨리냐고 물어봐서 떨린다고 했어.” 그래도 할 말은 거의 다 하고 왔다고 한다.'
          : '질문 두 개만 해 보고 일찍 재웠다. “첫 질문이 어젯밤에 {나}이/가 물어본 거였어.” 두 번째 질문부터는 조금 떨었다고 한다.',
        '피로-3 신뢰+2',
        { place: 'interviewRoom', who: 'child', face: 'home' }
      )
    },
  })
}
