'use strict'
// 저절로 흐르는 날들. 방향만 정하면 한 주씩 지나가고, 일이 생기면 멈춰 선다.
const flow = {
  playing: true, // 부모가 일부러 멈추지 않았나
  speed: 1,
  held: false,
  jobs: [],
  lines: [],
  hush: 0,
  yearShown: -1,
  seed: null, // 어느 가족의 화면인지
  shownAt: 0,
  warp: 1, // 시험할 때만 줄인다
}
const sfx = (name) => typeof Sound !== 'undefined' && Sound.sfx(name)
const tune = (name) => typeof Sound !== 'undefined' && Sound.bgm(name)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const seasonTune = (z) =>
  year(z) >= 9 && !z.sat && [9, 10, 11].includes(month(z)) ? 'exam' : ['spring', 'summer', 'autumn', 'winter'][seasonOf(z)]

// 기다림을 한곳에 모아, 멈춤 단추 하나로 전부 얼렸다가 이어 간다.
function flowWait(ms, fn) {
  const job = { fn, left: ms * flow.warp, id: 0, due: 0 }
  flow.jobs.push(job)
  if (!flow.held) flowArm(job)
  return job
}
function flowArm(job) {
  job.due = performance.now() + job.left
  job.id = setTimeout(() => {
    flow.jobs = flow.jobs.filter((j) => j !== job)
    job.fn()
  }, job.left)
}
function flowClear() {
  flow.jobs.forEach((j) => clearTimeout(j.id))
  flow.jobs = []
}
// 멈춤 단추, 열린 수첩, 숨은 탭 가운데 하나라도 있으면 시간이 서 있는다.
function flowSync() {
  // 휴대폰에서 가족 판을 펼쳐 읽는 동안에도 멈춘다.
  const reading = !!document.querySelector('.fp-strip[aria-expanded="true"]')?.offsetParent,
    hold = !flow.playing || $('pop').open || document.hidden || reading
  if (hold === flow.held) return
  flow.held = hold
  $('book').classList.toggle('held', hold)
  if (hold)
    flow.jobs.forEach((j) => {
      clearTimeout(j.id)
      j.left = Math.max(0, j.due - performance.now())
    })
  else flow.jobs.forEach(flowArm)
}

const pace = () => [1, 1, 0.45, 0.2][flow.speed]
const speedNames = ['', '보통', '빠르게', '아주 빠르게']
const weekStrip = (board) =>
  '<ol class="fl-week" aria-label="이번 주 저녁">' +
  board
    .map(
      (key, d) =>
        `<li data-day="${d}" data-kind="${key.split(':')[0]}"><b>${weekdays[d]}</b>${icon(slotIcon(key), 24)}<small>${slotName(s, key)}</small><i></i></li>`,
    )
    .join('') +
  '</ol>'
const nightMarks = { 2: ['◎', '술술'], 1: ['○', '그럭저럭'], 0: ['△', '끙끙'], '-1': ['✕', '빠졌다'] }
function stampNight(n) {
  const li = $('week').querySelector(`[data-day="${n.day}"]`)
  if (!li) return
  li.classList.add('past', 'out' + (n.out ?? 'x'))
  const mark = n.out == null ? '' : nightMarks[n.out]
  li.querySelector('i').textContent = mark ? mark[0] : ''
  if (mark) li.title = slotName(s, n.key) + ': ' + mark[1]
}
// 이야기가 없는 주에는 저녁 하나를 골라 그 자리를 보여 준다.
const nightScenes = {
  academy: ['academy', 'write', 'night'],
  tutor: ['desk', 'write', 'night'],
  live: ['liveClass', 'write', 'dusk'],
  study: ['studyCafe', 'write', 'night'],
  online: ['room', 'write', 'night'],
  self: ['desk', 'write', 'night'],
  family: ['dinner', 'cheer', 'dusk'],
  rest: ['living', 'rest', 'dusk'],
}
const hobbyScenes = {
  1: ['playground', 'cheer', 'dusk'],
  2: ['lab', 'write', 'day'],
  3: ['field', 'walk', 'dusk'],
  4: ['library', 'write', 'day'],
  5: ['room', 'write', 'dusk'],
}
function nightScene(nights) {
  const n = nights[Math.floor(roll(s, 'scene/' + s.week) * nights.length)],
    kind = n.key.split(':')
  const [place, act, light] = kind[0] === 'hobby' ? hobbyScenes[kind[1]] || nightScenes.rest : nightScenes[kind[0]]
  return { place, who: kind[0] === 'family' ? 'family' : 'child', act, light, emote: n.out === 0 ? '땀' : '' }
}
function runScene(line) {
  setRun(s, {
    place: line.place || 'living',
    who: line.who || 'child',
    face: line.face,
    act: line.run || 'walk',
    emote: line.emote || '',
    light: line.light || '',
    text: line.text,
  })
}
function showLine(line) {
  flow.lines.push(line)
  flow.lines = flow.lines.slice(-2)
  runScene(line)
  drawLines()
  if (line.out === -1) sfx('bad')
  else if (line.out === 2) sfx('good')
}
function drawLines(hint = '') {
  $('caption').innerHTML =
    '<ul class="fl-lines">' +
    flow.lines
      .map((l, i) => {
        const now = i === flow.lines.length - 1,
          mark = l.out == null ? '' : `<em class="out${l.out}">${nightMarks[l.out][1]}</em>`
        const chips = now && l.moved?.length && typeof chipRow === 'function' ? chipRow(movedChips(s, l.moved)) : ''
        return `<li class="${now ? 'now' : ''}">${quoted(l.text)} ${mark}${chips}</li>`
      })
      .join('') +
    (hint ? `<li class="now soft">${hint}</li>` : '') +
    '</ul>'
}
// 따옴표 안의 말만 색을 달리한다.
const quoted = (text) => String(text).replace(/“[^”]*”/g, (q) => `<q class="fl-q">${q}</q>`)
function flowButtons() {
  const can = nudgeList(s).length > 0,
    // 단추를 새로 그려도 키보드로 고른 자리는 그대로 둔다.
    at = [...$('under').querySelectorAll('.fl-bar button')].indexOf(document.activeElement)
  $('under').innerHTML =
    '<div class="fl-bar">' +
    btn(
      icon(flow.playing ? 'pause' : 'play', 22) + '<span>' + (flow.playing ? '멈춤' : '흐르기') + '</span>',
      flowToggle,
      'fl-play' + (flow.playing ? '' : ' gold'),
      false,
      '키보드 스페이스바를 눌러도 돼요',
    ) +
    btn(icon('fast', 22) + '<span>' + speedNames[flow.speed] + '</span>', flowFaster, 'speed' + flow.speed) +
    btn(icon('hand', 22) + '<span>끼어들기</span>', nudgeSheet, can ? 'fl-can' : '', !can, can ? '한 달에 한 번 할 수 있어요' : '다음 달에 다시 할 수 있어요') +
    btn(icon('compass', 22) + '<span>저녁 바꾸기</span>', () => seasonSheet(), '', s.repeatMode === 3 || finished(s)) +
    '</div>' +
    fridgeDoor(s)
  if (at >= 0) $('under').querySelectorAll('.fl-bar button')[at]?.focus({ preventScroll: true })
}
function flowToggle() {
  flow.playing = !flow.playing
  sfx('tap')
  if (view === 'flow') flowButtons()
  flowSync()
  if (flow.playing && view === 'flow' && !flow.jobs.length) flowWait(150, runWeek)
}
function flowFaster() {
  const was = pace()
  flow.speed = (flow.speed % 3) + 1
  put('kipsi-speed', flow.speed)
  // 기다리던 일도 새 빠르기를 따라간다.
  const by = pace() / was
  for (const j of flow.jobs) {
    if (flow.held) j.left *= by
    else {
      clearTimeout(j.id)
      j.left = Math.max(0, j.due - performance.now()) * by
      flowArm(j)
    }
  }
  sfx('tick')
  flowButtons()
}
function flowRoad() {
  if (typeof drawRoad === 'function' && s) drawRoad($('roadmap'), s)
}
function flowView() {
  resetView('flow', false)
  navBar()
  flow.speed = [1, 2, 3].includes(read('kipsi-speed', 1)) ? read('kipsi-speed', 1) : 1
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  flowRoad()
  runScene({ ...nightScene(s.board.map((key, day) => ({ day, key, out: null }))) , run: 'walk' })
  if (flow.seed !== s.seed) Object.assign(flow, { seed: s.seed, lines: [], hush: 0, yearShown: -1 })
  const first = !s.history.length && s.week === 0 && flow.hush < 1
  drawLines(first || !flow.lines.length ? '날짜는 저절로 흘러요. 일이 생기면 알아서 멈춰요.' : '')
  flowButtons()
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  tune(seasonTune(s))
  flow.hush++
  flowSync()
  const item = current(s)
  // 보다 만 성적표나 명세서가 있으면 그것부터 마저 보여 준다.
  const at = showSlips(first ? 1500 : 420 * pace() + 60)
  flowWait(at, item ? () => arrive(item) : runWeek)
}
// 받아 둔 종이를 한 장씩 보여 준다. 다 보여 준 종이만 치운다.
function showSlips(at) {
  for (const slip of [...(s.papers || [])]) {
    // 점수 다섯 칸에 한마디까지 있으면 읽을 틈을 더 준다.
    const words = String(slip.line || slip.text || '').length,
      base = { month: 1500, height: 1700 }[slip.kind] || 1500 + (slip.rows?.length || 0) * 160
    const stay = (base + words * 58) * (flow.speed === 1 ? 1 : flow.speed === 2 ? 0.62 : 0.34)
    flowWait(at, () => showSlip(slip, stay))
    at += stay
    flowWait(at - 1, () => {
      s.papers = s.papers.filter((p) => p !== slip)
      save()
    })
  }
  return at
}
function runWeek() {
  if (view !== 'flow') return
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  const beat = weekTick(s)
  save()
  $('time').textContent = beat.label
  const letters = sum(beat.lines.map((l) => l.text.length)),
    span = (beat.lines.length ? Math.max(1900, Math.min(6400, 900 + letters * 66)) : 1250) * pace()
  beat.nights.forEach((n) => flowWait(span * (0.05 + n.day * 0.12), () => stampNight(n)))
  if (beat.lines.length) beat.lines.forEach((l, i) => flowWait(span * (i ? 0.5 : 0.02), () => showLine(l)))
  else {
    const scene = nightScene(beat.nights)
    runScene({ ...scene, run: scene.act })
  }
  // 한 주의 셈은 티 나게 움직인 것만 띄운다.
  flowWait(span * 0.82, () => {
    const big = beat.moved.filter(([k, d]) => k !== '현금' && Math.abs(d) >= 2.5).slice(0, 3)
    if (typeof panelMoved === 'function') panelMoved(big)
    fridgeRefresh()
  })
  const slips = [...beat.slips]
  if (beat.month) slips.push({ kind: 'month', ...beat.month })
  if (beat.month?.cut?.length && !s.due.some((d) => d.id === 'h-limit'))
    slips.push({ kind: 'note', title: '마이너스 통장이 한도까지 찼다', text: '이번 달부터 못 다녀요: ' + (s.flags.cutNames || '학원') })
  s.papers = [...slips, ...(s.papers || [])]
  save()
  flowWait(Math.max(span, showSlips(span * 0.94)), () => endWeek(beat))
}
function showSlip(slip, stay) {
  const make = {
    month: typeof monthSlip === 'function' && monthSlip,
    exam: typeof examSlip === 'function' && examSlip,
    report: typeof examSlip === 'function' && examSlip,
    note: typeof noteSlip === 'function' && noteSlip,
    height: typeof heightSlip === 'function' && heightSlip,
  }[slip.kind]
  if (!make) return
  // 점수를 받아 든 얼굴이 종이 뒤에 보인다.
  if (slip.mood) runScene({ place: 'living', who: 'child', face: slip.mood })
  $('stamp').innerHTML = `<div class="fl-slip" style="--stay:${stay}ms">${make(slip)}</div>`
  if (slip.kind === 'month') {
    sfx(slip.net >= 0 ? 'coin' : 'spend')
    if (typeof panelMoved === 'function') panelMoved([['현금', slip.net]])
  } else sfx(['exam', 'report'].includes(slip.kind) ? 'stamp' : 'page')
}
function endWeek(beat) {
  if (view !== 'flow') return
  const next = () => {
    const item = current(s)
    if (item) return arrive(item)
    if (typeof panelRefresh === 'function') panelRefresh()
    if (beat.month) {
      flowButtons()
      flowRoad()
      tune(seasonTune(s))
    }
    runWeek()
  }
  $('stamp').innerHTML = ''
  if (beat.month && s.turn % 12 === 0 && flow.yearShown !== s.turn && typeof yearCard === 'function') {
    flow.yearShown = s.turn
    $('time').textContent = stamp(s) + ' ' + weekNames[0]
    flowRoad()
    $('stamp').innerHTML = '<div class="fl-year">' + yearCard(s) + '</div>'
    sfx('schoolbell')
    return flowWait(2300 * Math.max(0.45, pace()), next)
  }
  next()
}
// 일이 찾아오는 순간. 화면이 바뀌기 전에 소리와 표시가 먼저 온다.
// 말을 거는 일은 누가 먼저 부르는지에 맞춘다. 부르는 사람이 없는 장면은 '어?' 하고 멈춘다.
const callers = {
  partner: '{짝}이/가 부른다',
  partnerOnly: '{짝}이/가 집에 있다',
  grandma: '할머니가 부르신다',
  grandmaMe: '할머니가 부르신다',
  boss: '박 부장이 부른다',
  moms: '누가 말을 건다',
  doctor: '진료실에서 부른다',
  couple: '어?',
  meOnly: '어?',
}
const alarmWords = {
  talk: ['talk', 'talk', (z, who) => tell(z, callers[who] || '{아이}이/가 부른다')],
  bell: ['bell', 'bell', () => '초인종이 울렸다'],
  phone: ['phone', 'phone', () => '전화가 왔다'],
  chat: ['chat', 'chat', () => '카톡!'],
  letter: ['letter', 'letter', () => '종이 한 장이 왔다'],
  knock: ['knock', 'knock', () => '똑똑똑'],
  calendar: ['calendar', 'calendar', () => '달력에 동그라미가 있다'],
  pay: ['pay', 'pay', () => '돈 이야기다'],
  academy: ['academy', 'academy', () => '학원에서 연락이 왔다'],
  alert: ['alert', 'alert', () => '급한 연락이다'],
}
function arrive(item) {
  const e = item.kind === 'story' ? storyOf(item.id) : null
  const [pic, noise, words] = alarmWords[e?.alarm || (e ? 'talk' : 'calendar')] || alarmWords.talk
  const who = e && castOf(s, e)
  const text =
    item.kind === 'season' ? seasons[seasonOf(s)] + '이 왔다' : e ? words(s, who) : agendaNames[item.kind] || words(s)
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('stamp').innerHTML = `<div class="fl-alarm${e?.crisis || e?.big ? ' hot' : ''}">${icon(pic, 34)}<b>${text}</b></div>`
  sfx(noise)
  if (typeof Sound !== 'undefined') Sound.duck(900)
  flowWait(Math.max(380, 900 * pace()), render)
}

// 멈춰 선 순간: 이야기 하나
function revealed(html, speed = 30) {
  // 낱말마다 조금씩 늦게 나타난다. 글은 처음부터 다 들어 있어 화면 읽기에도 온전하다.
  let at = 0
  const out = html.replace(/<[^>]+>|[^<\s]+/g, (w) => {
    if (w[0] === '<') return w
    const span = `<span class="w" style="--d:${Math.round(at)}ms">${w}</span>`
    at += w.length * speed + (/[.!?…”]$/.test(w) ? 90 : 0)
    return span
  })
  return { html: out, ms: at }
}
const formNames = { bill: '명세서', letter: '종이 한 장', call: '통화' }
// 휴대폰으로 온 글은 종이가 아니다.
const letterNames = { academy: '학원 알림', chat: '메시지', phone: '메시지', pay: '문자', alert: '문자' }
// 나 말고 둘 이상이 떠들면 단톡방이고, 하나면 그냥 메시지다.
const formName = (v) =>
  v.form !== 'chat'
    ? (v.form === 'letter' && !v.crisis && letterNames[v.alarm]) || formNames[v.form]
    : new Set(v.lines.map(([from]) => from).filter((from) => !['나', parents(s)[0]].includes(from))).size > 1
      ? '단톡방'
      : '메시지'
function formBox(v) {
  if (v.form === 'chat')
    return (
      '<div class="fl-chat">' +
      v.lines
        .map(([from, text], i) => {
          const mine = ['나', parents(s)[0]].includes(from),
            // 같은 사람이 이어 말하면 이름은 한 번만 나온다.
            again = v.lines[i - 1]?.[0] === from
          return `<p class="${mine ? 'mine' : ''}${again ? ' again' : ''}" style="--i:${i}">${mine || again ? '' : `<small>${from}</small>`}<span>${text}</span></p>`
        })
        .join('') +
      '</div>'
    )
  if (v.form === 'bill') {
    const nums = v.lines.filter((l) => typeof l[1] === 'number'),
      total = sum(nums.map((l) => l[1]))
    return (
      '<div class="fl-bill">' +
      v.lines
        .map(([name, n], i) => `<p style="--i:${i}"><span>${name}</span><b>${typeof n === 'number' ? price(n) : n}</b></p>`)
        .join('') +
      (nums.length > 1 ? `<p class="total" style="--i:${v.lines.length}"><span>모두</span><b>${price(total)}</b></p>` : '') +
      '</div>'
    )
  }
  if (v.lines.length)
    return (
      `<div class="fl-${v.form === 'call' ? 'call' : 'letter'}">` +
      v.lines.map((l, i) => `<p style="--i:${i}">${quoted(Array.isArray(l) ? `<small>${l[0]}</small> ${l[1]}` : l)}</p>`).join('') +
      '</div>'
    )
  return ''
}
// 명세서에 적힌 값에는 더하기 표시를 붙이지 않는다.
const price = (n) => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '만'
const won = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '만'
const likeFace = { 1: ['heart', '좋아한다'], '-1': ['alert', '싫어한다'] }
function pickButton(p, fn, n) {
  const tags =
    (p.board ? `<span class="fl-tag">${icon('calendar', 16)} ${p.board}</span>` : '') +
    (p.risk ? `<span class="fl-tag warn">${icon('alert', 16)} ${p.risk}</span>` : '') +
    (p.like
      ? `<span class="fl-tag ${p.like > 0 ? 'good' : 'bad'}">${icon(likeFace[p.like][0], 16)} <span><i>${tell(s, '{아이}이/가 ')}</i>${likeFace[p.like][1]}</span></span>`
      : '')
  return btn(
    `<span class="fl-n">${n}</span><span class="fl-body"><b>${quoted(p.say)}</b>${tags && `<span class="fl-tags">${tags}</span>`}${
      p.why ? `<small class="fl-why">${p.why}</small>` : p.hint ? `<small>${p.hint}</small>` : ''
    }${typeof chipRow === 'function' ? chipRow(p.chips) : ''}</span>`,
    fn,
    'fl-pick',
    !!p.why,
  )
}
// 선택지에 손을 올리면 가족 판에서 움직일 자리가 깜빡인다.
function hintPicks(picks) {
  if (typeof panelHint !== 'function') return
  const nodes = [...$('under').querySelectorAll('.fl-pick')]
  nodes.forEach((n, i) => {
    const show = () => panelHint(picks[i].chips),
      hide = () => panelHint(null)
    // 마우스로 살펴보기 시작하면 짝이 고르려던 손을 거둔다.
    n.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && handBack())
    n.addEventListener('pointerdown', () => handBack())
    n.addEventListener('pointerenter', show)
    n.addEventListener('focus', () => {
      show()
      if (n.matches(':focus-visible')) handBack()
    })
    n.addEventListener('pointerleave', hide)
    n.addEventListener('blur', hide)
  })
}
// 작은 일은 짝에게 맡길 수 있다. 켜 두면 큰일에서만 멈춰 선다.
const handKey = 'kipsi-hand'
const handed = () => !!read(handKey, false)
function handRow(v) {
  // 첫 달은 직접 고르며 익힌다. 따로 지내는 동안에는 맡길 사람이 집에 없다.
  if (s.turn <= START || on(s, 'separate')) return ''
  if (v.big || v.crisis) return handed() ? `<p class="fl-both">${tell(s, '큰일이라 {짝}도 나만 본다.')}</p>` : ''
  const flip = () => {
    // 살펴보느라 멈춘 동안에는 끄지 않고 다시 맡긴다.
    if (!$('under').querySelector('.fl-hand.still')) put(handKey, !handed())
    sfx('tap')
    render()
    $('book').classList.add('fl-all')
  }
  return btn(
    `<span>${tell(s, handed() ? '{짝}이/가 고르는 중' : '작은 일은 {짝}에게 맡기기')}</span>${handed() ? '<b>내가 고를래</b>' : ''}`,
    flip,
    'fl-hand' + (handed() ? ' on' : ''),
    false,
    handed() ? '' : '큰일이 아니면 알아서 고르고 넘어가요. 언제든 다시 끌 수 있어요',
  )
}
function handBack() {
  const bar = $('under').querySelector('.fl-hand.on')
  if (!bar || bar.classList.contains('still')) return
  flowClear()
  bar.classList.add('still')
  bar.querySelector('span').textContent = tell(s, '{짝}이/가 기다린다')
  bar.querySelector('b').textContent = '다시 맡길게'
}
function handWork(item, v, ms) {
  const bar = $('under').querySelector('.fl-hand.on'),
    i = bar ? partnerPick(s, item) : -1
  if (i < 0) return
  const letters = sum(v.picks.map((p) => p.say.length)),
    wait = Math.max(4200, Math.min(12000, ms + 1500 + letters * 45)) * (flow.speed === 1 ? 1 : flow.speed === 2 ? 0.66 : 0.45)
  bar.style.setProperty('--wait', wait + 'ms')
  flowWait(wait, () => {
    $('under').querySelectorAll('.fl-pick')[v.picks.findIndex((p) => p.i === i)]?.classList.add('his')
    sfx('pick')
    flowWait(1000 * pace(), () => pickStory(item, v, i, true))
  })
}
// 전에 키운 아이와 겪은 이야기를 적어 둔다. 다음 아이에게는 되도록 다른 이야기가 온다.
const metKey = 'kipsi-met-2'
function metStories() {
  const met = read(metKey, []),
    pool = storyBook().pool.map(({ e }) => e.id)
  if (pool.filter((id) => !met.includes(id)).length >= pool.length * 0.15) return met
  // 거의 다 겪었으면 처음부터 다시 센다.
  if (met.length) put(metKey, [])
  return []
}
function meetStory(id) {
  const met = read(metKey, [])
  if (!preview && !met.includes(id)) put(metKey, [...met, id])
}
function storyView(item) {
  const v = openStory(s, item)
  if (!v) return done()
  // 무엇을 골라도 똑같이 좋아하면 그 표시는 고르는 데 도움이 안 된다.
  if (v.picks.every((p) => p.like === v.picks[0].like)) for (const p of v.picks) p.like = 0
  meetStory(v.id)
  resetView('story')
  navBar()
  $('book').dataset.mood = v.crisis ? 'crisis' : v.big ? 'big' : ''
  // 전화나 문자면 보낸 사람의 얼굴이 함께 뜬다.
  const caller = v.form === 'call' ? v.lines?.map((l) => l[0]).find((name) => name !== '나') : ''
  setScene(s, { ...v, big: v.big || v.crisis, caller, text: [v.text, ...v.lines].join(' ') })
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  const text = revealed(quoted(v.text), flow.speed > 1 ? 14 : 28)
  const box = formBox(v),
    hand = handRow(v),
    // 넓은 화면에서는 꺼져 있는 단추를 제목 줄 끝에 둔다. 보기 셋이 한 화면에 들어온다.
    aside = hand && !v.big && !v.crisis && !handed()
  $('caption').innerHTML =
    (v.echo
      ? `<div class="fl-echo">${icon('album', 18)} <span>${v.echo.when}에 고른 것: ${quoted(v.echo.say)}</span></div>`
      : '') +
    `<div class="capHead">${v.form !== 'scene' ? `<i class="fl-form">${formName(v)}</i>` : ''}<span>${v.title}</span>${aside && !box ? handRow(v) : ''}</div>` +
    (box ? '<div class="fl-two"><div>' : '') +
    `<p class="fl-text" style="--wait:${Math.round(text.ms)}ms">${text.html}</p>` +
    (box ? (aside ? handRow(v) : '') + '</div>' + box + '</div>' : '')
  $('under').innerHTML =
    `<div class="fl-picks" style="--wait:${Math.min(2600, Math.round(text.ms * 0.75))}ms">` +
    v.picks.map((p, n) => pickButton(p, () => pickStory(item, v, p.i), n + 1)).join('') +
    hand +
    '</div>'
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  hintPicks(v.picks)
  tune(v.crisis ? 'tense' : v.tone === 'tears' ? 'sad' : seasonTune(s))
  flowSync()
  handWork(item, v, text.ms)
}
function pickStory(item, v, i, his = false) {
  const r = choose(s, item, i)
  if (!r) return
  if (his) s.flags.handed = (s.flags.handed || 0) + 1
  save()
  resultView({ title: v.title, his, ...r })
}
// 고른 뒤에 벌어진 일. 다 읽을 만큼 기다렸다가 저절로 넘어간다.
function resultView(r, next = render) {
  resetView('story', false)
  navBar()
  $('book').dataset.mood = r.slipped ? 'crisis' : ''
  // 전화가 끝난 뒤에 여럿이 나오는 장면이면 수화기를 내려놓는다.
  const hung = r.tone === 'call' && !/Only/.test(r.who) && !/전화|통화|수화기|스피커폰|여보세요|끊/.test(r.then)
  setScene(s, { place: r.place, tag: r.tag, who: r.who, face: r.face, tone: hung ? '' : r.tone, light: r.light, text: r.then })
  const chips = typeof movedChips === 'function' ? movedChips(s, r.moved || []) : [],
    weight = sum(chips.map((c) => (c.good ? 1 : -1) * c.level))
  const text = revealed(quoted(r.then), flow.speed > 1 ? 12 : 24)
  $('stamp').innerHTML = r.slipped ? `<div class="fl-alarm hot">${icon('alert', 30)}<b>탈이 났다</b></div>` : ''
  $('caption').innerHTML =
    (r.say ? `<div class="fl-said">${quoted(r.say)}${r.his ? `<small>${tell(s, '{짝}이/가 골랐다')}</small>` : ''}</div>` : `<div class="capHead">${r.title}</div>`) +
    `<p class="fl-text">${text.html}</p>`
  const extra =
    (r.board || []).map((b) => `<p class="fl-extra">${icon('calendar', 18)} ${b}</p>`).join('') +
    (r.learned ? `<p class="fl-extra learn">${icon('bookmark', 18)} <b>새로 알았다</b> ${r.learned.text}</p>` : '') +
    (r.tip ? `<p class="fl-extra learn">${icon('hand', 18)} ${r.tip}</p>` : '') +
    (r.later ? `<p class="fl-extra later">${icon('chat', 18)} 이 일은 여기서 끝나지 않는다.</p>` : '')
  const wait = Math.max(2400, Math.min(8200, text.ms + 900 + r.then.length * 26 + extra.length * 0.6)) * (flow.speed === 1 ? 1 : flow.speed === 2 ? 0.66 : 0.45)
  $('under').innerHTML =
    '<div class="fl-result">' +
    (typeof chipRow === 'function' ? chipRow(chips) : '') +
    extra +
    btn('계속', () => performance.now() - flow.shownAt > 400 * flow.warp && next(), 'gold wide fl-next') +
    '</div>'
  const button = $('under').querySelector('.fl-next')
  flow.shownAt = performance.now()
  button.style.setProperty('--wait', wait + 'ms')
  button.classList.toggle('still', !flow.playing)
  if (typeof familyPanel === 'function') {
    if (!$('paper').querySelector('.fp')) write(familyPanel(s))
    if (typeof panelMoved === 'function') panelMoved(r.moved || [])
  }
  sfx(r.slipped ? 'fail' : weight > 0 ? 'good' : weight < 0 ? 'bad' : 'page')
  flowSync()
  if (flow.playing) flowWait(wait, () => next())
}
// 미니게임과 원서 화면이 남긴 결과도 같은 모양으로 보여 준다.
function receiptView(item) {
  if (!item.moved) {
    item.moved = applyEffects(s, item.fx)
    save()
  }
  const scene = item.scene || {}
  resultView(
    {
      title: item.title,
      then: tell(s, item.body),
      moved: item.moved,
      place: scene.place ?? 'living',
      who: scene.who || 'me',
      face: scene.face || { cheer: 'cheer', quiet: 'quiet', shy: 'shy', focus: 'focus' }[scene.mood] || '',
      tone: scene.tone || '',
    },
    () => done(),
  )
}
function nudgeSheet() {
  const list = nudgeList(s)
  if (!list.length) return
  resetView('story', false)
  navBar()
  sfx('page')
  $('caption').innerHTML = `<div class="capHead">이번 달, 한 번은 끼어들 수 있다</div><p class="fl-text">${tell(s, '보고만 있기 답답하면 하나를 골라서 한다. {아이}이/가 좋아할지 싫어할지는 해 봐야 안다.')}</p>`
  $('under').innerHTML =
    '<div class="fl-picks" style="--wait:0ms">' +
    list
      .map((n, i) =>
        pickButton({ ...n, say: n.name, board: '' }, () => {
          const r = nudge(s, n.id)
          if (!r) return
          save()
          resultView({ ...r, title: r.name })
        }, i + 1),
      )
      .join('') +
    '</div>' +
    btn('그냥 두고 본다', render, 'text wide')
  hintPicks(list)
}
// 스페이스는 멈춤과 흐르기, 숫자는 선택, 엔터는 계속. game.js 가 화면을 다 갖춘 뒤에 부른다.
function flowBoot() {
  document.addEventListener('visibilitychange', flowSync)
  document.addEventListener('keydown', flowKeys)
  $('stage').addEventListener('click', () => {
    if (view === 'flow') flowToggle()
  })
  $('caption').addEventListener('click', () => $('book').classList.add('fl-all'))
  addEventListener('resize', () => {
    if (s && view !== 'start') flowRoad()
  })
}
function flowKeys(e) {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('pop').open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
  // 단추에 가 있을 때 스페이스는 그 단추를 누른다.
  const onButton = e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')
  if (e.code === 'Space' && view === 'flow' && !onButton) {
    e.preventDefault()
    return flowToggle()
  }
  if (view !== 'story') return
  const picks = [...$('under').querySelectorAll('.fl-pick')],
    pick = /^[1-9]$/.test(e.key) && picks[+e.key - 1]
  // 글이 다 나오기 전에 누르면 고르지 않고 글부터 다 보여 준다.
  if (picks.length && /^[1-9 ]$|^Enter$/.test(e.key) && getComputedStyle(picks[0].parentNode).visibility === 'hidden') {
    e.preventDefault()
    return $('book').classList.add('fl-all')
  }
  if (pick && !pick.disabled) return pick.click()
  const next = $('under').querySelector('.fl-next')
  if (next && (e.key === 'Enter' || e.code === 'Space') && !onButton) {
    e.preventDefault()
    next.click()
  }
}
