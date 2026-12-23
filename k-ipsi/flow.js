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
  skipped: -1e4, // 글을 눌러 넘긴 마지막 때
  tapped: -1e4, // 그 손이 마지막으로 닿은 때
  since: 0, // 흐르는 화면이 뜬 때
  shownAt: 0,
  warp: 1, // 시험할 때만 줄인다
}
const sfx = (name) => typeof Sound !== 'undefined' && Sound.sfx(name)
const tune = (name) => typeof Sound !== 'undefined' && Sound.bgm(name)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const seasonTune = (z) =>
  year(z) >= 9 && !z.sat && [9, 10, 11].includes(month(z)) ? 'exam' : ['spring', 'summer', 'autumn', 'winter'][seasonOf(z)]

// 기다림을 한곳에 모아, 멈춤 단추 하나로 전부 얼렸다가 이어 간다.
// quiet 는 글 뒤에서 조용히 벌어지는 일이다. 글을 눌러 넘길 때 거기서는 서지 않는다.
function flowWait(ms, fn, quiet = false) {
  const job = { fn, quiet, left: ms * flow.warp, id: 0, due: 0 }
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
// 흐르는 글을 누르면 다음 줄이나 다음 주로 바로 넘어간다. 그 사이의 일은 건너뛰지 않고 한꺼번에 벌어진다.
function flowSkip() {
  if (view !== 'flow') return
  if (!flow.playing) return flowToggle()
  if (flow.held) return
  const now = (flow.skipped = flow.tapped = performance.now()),
    left = (j) => Math.max(0, j.due - now),
    ahead = Math.min(...flow.jobs.filter((j) => !j.quiet).map(left))
  if (!Number.isFinite(ahead)) return
  for (const j of flow.jobs.toSorted((a, b) => a.due - b.due)) {
    clearTimeout(j.id)
    j.left = Math.max(0, left(j) - ahead)
    flowArm(j)
  }
  sfx('tick')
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

const pace = () => [1.6, 1, 0.45, 0.2][flow.speed] * autoHurry(0.36)
// 멈춰 서서 읽는 자리는 흐르는 자리만큼 줄이지 않는다.
const reading = () => [1.4, 1, 0.64, 0.4][flow.speed] * autoHurry(0.32)
const speedNames = ['천천히', '보통', '빠르게', '아주 빠르게']
const weekStrip = (board, camp = s && atCamp(s)) =>
  '<ol class="fl-week" aria-label="이번 주 저녁">' +
  board
    .map(
      (key, d) =>
        `<li data-day="${d}" data-kind="${camp ? 'study' : key.split(':')[0]}"><b>${weekdays[d]}</b>${icon(camp ? 'bookmark' : slotIcon(key), 24)}<small>${camp ? '캠프' : slotName(s, key)}</small><i></i></li>`,
    )
    .join('') +
  '</ol>'
const nightMarks = { 2: ['◎', '술술'], 1: ['○', '그럭저럭'], 0: ['△', '끙끙'], '-1': ['✕', '수업 빠졌다'] }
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
  // 열에 넷은 가는 길이나 오는 길을 보여 준다. 늘 앉아만 있으면 날이 안 흐른다.
  const road = !['family', 'rest'].includes(kind[0]) && roll(s, 'road/' + s.week) < 0.4
  return {
    place,
    who: kind[0] === 'family' ? 'family' : 'child',
    act: road ? 'walk' : act,
    light,
    emote: n.out === 0 && !road ? '땀' : '',
  }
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
    span: line.span,
  })
}
function showLine(line) {
  flow.lines.push(line)
  flow.lines = flow.lines.slice(-2)
  runScene(line)
  drawLines()
  showWhy(line)
  if (line.grew) {
    // 과목이 한 칸 올라선 날. 여덟 해에 열 번쯤 찍히는 도장이다.
    const { sub, name, word } = line.grew
    $('stamp').innerHTML = `<div class="fl-grew">${icon(slotIcon('self:' + sub), 40)}<span>${name}<b>${word}</b></span></div>`
    return sfx('success')
  }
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
        const back = now && l.back ? `<small class="fl-back">${l.back}</small>` : ''
        return `<li class="${now ? 'now' : 'past'}">${back}${quoted(l.text)} ${mark}${chips}</li>`
      })
      .join('') +
    (hint ? `<li class="now soft">${hint}</li>` : '') +
    '</ul>'
  fitLines()
}
// 이어지는 큰일의 이름표. 그림 왼쪽 위에 붙어 몇 주째인지, 얼마나 심한지 보인다.
function affairBadge(s, flowing) {
  const a = affairNote(s, flowing)
  if (!a) return ''
  const full = Math.max(1, Math.ceil(a.heat / 20))
  return `<div class="fl-affair" data-phase="${a.phase}" title="${a.word}"><b>${a.name}</b><span>${a.weeks}주째</span><i aria-label="${a.word}">${'<u></u>'.repeat(full)}${'<s></s>'.repeat(5 - full)}</i></div>`
}
// 내레이션. 수치가 선을 넘었을 때 무슨 뜻이고 어떻게 하면 되는지 그림 아래쪽에 적는다.
function showWhy(line) {
  if (line?.slide) panelMarks()
  $('why').innerHTML = line?.why ? `<p class="fl-narr ${line.whyTone || ''}">${quoted(line.why)}</p>` : ''
}
// 지난 줄은 통째로 흐리게 남긴다. 칸 높이는 그대로 두고, 자리가 모자라면 뒤 문장부터 뺀다.
// 남은 글이 늘 첫 문장에서 시작해 문장 끝에서 끝나야 무슨 일이었는지 읽힌다.
function fitLines() {
  const box = $('caption'),
    list = box.querySelector('.fl-lines'),
    past = list.querySelector('.past')
  if (!list.offsetHeight) return
  const room = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom) - 5
  if (past) {
    const row = parseFloat(getComputedStyle(past).lineHeight),
      most = innerWidth > 810 ? 3 : 2,
      over = () => list.offsetHeight > room || Math.round((past.offsetHeight - 4) / row) > most
    for (const parts = sentences(flow.lines[0].text); over() && parts.length > 1; ) {
      parts.pop()
      past.innerHTML = quoted(parts.join('').trim())
    }
    if (over()) past.remove()
  }
  // 그래도 넘치는 긴 줄은 글자를 조금 줄인다.
  list.classList.toggle('snug', list.offsetHeight > room)
}
// 따옴표 안의 말만 색을 달리한다.
// 닫는 따옴표 뒤에 바로 붙은 말(“싫어”라고)은 다음 줄로 떨어지지 않게 묶는다.
const quoted = (text) =>
  String(text)
    .replace(/”(?=[가-힣])/g, '”\u2060')
    .replace(/“[^”]*”/g, (q) => `<q class="fl-q">${q}</q>`)
function flowButtons() {
  const can = nudgeList(s).length > 0,
    // 단추를 새로 그려도 키보드로 고른 자리는 그대로 둔다.
    at = [...$('under').querySelectorAll('.fl-bar button')].indexOf(document.activeElement)
  $('under').innerHTML =
    '<div class="fl-bar">' +
    btn(
      icon(flow.playing ? 'pause' : 'play', 22) + '<span>' + (flow.playing ? '멈춤' : '계속 가기') + '</span>',
      flowToggle,
      'fl-play' + (flow.playing ? '' : ' gold'),
      false,
      '키보드 스페이스바를 눌러도 돼요',
    ) +
    // 지금 얼마나 빠른지를 불 켜진 화살표 수로 보여 준다. 이름만 적으면 누르면 그렇게 되는 단추로 읽힌다.
    btn(
      `<i class="fl-gear" aria-hidden="true">${speedNames.map((_, n) => `<u${n <= flow.speed ? ' class="lit"' : ''}></u>`).join('')}</i>` +
        `<span class="fl-pace"><small>빠르기</small> <b>${speedNames[flow.speed]}</b></span>`,
      flowFaster,
      'speed' + flow.speed,
      false,
      `지금 빠르기는 ‘${speedNames[flow.speed]}’예요. 누르면 ‘${speedNames[(flow.speed + 1) % 4]}’로 바뀌어요`,
    ) +
    btn(icon('hand', 22) + '<span>끼어들기</span>', nudgeSheet, can ? 'fl-can' : '', !can, can ? '한 달에 한 번 할 수 있어요' : '다음 달에 다시 할 수 있어요') +
    btn(icon('compass', 22) + '<span>시간표 바꾸기</span>', () => seasonSheet(), '', s.repeatMode === 3 || finished(s)) +
    '</div>' +
    fridgeDoor(s)
  $('auto-spot').innerHTML = autoChip()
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
  flow.speed = (flow.speed + 1) % 4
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
  flow.since = performance.now()
  navBar()
  // 빠르기를 고른 적이 없는 사람은 ‘보통’으로 시작한다. 첫 석 달을 ‘천천히’로 두었더니 처음부터 지루했다.
  const kept = read('kipsi-speed', null)
  flow.speed = [0, 1, 2, 3].includes(kept) ? kept : 1
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  flowRoad()
  runScene({ ...nightScene(s.board.map((key, day) => ({ day, key, out: null }))) , run: 'walk' })
  if (flow.seed !== s.seed) Object.assign(flow, { seed: s.seed, lines: [], hush: 0, yearShown: -1 })
  const first = !s.history.length && s.week === 0 && flow.hush < 1
  drawLines(first || !flow.lines.length ? '날짜는 저절로 흘러요. 일이 생기면 알아서 멈춰요. 글을 누르면 바로 다음으로 넘어가요.' : '')
  flowButtons()
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  tune(seasonTune(s))
  flow.hush++
  flowSync()
  const item = current(s)
  // 보다 만 성적표나 명세서가 있으면 그것부터 마저 보여 준다.
  const at = showSlips(first ? 1500 : (s.papers?.length ? 300 : 650) * pace() + 60)
  flowWait(at, item ? () => arrive(item) : runWeek)
}
// 받아 둔 종이를 한 장씩 보여 준다. 다 보여 준 종이만 치운다.
function showSlips(at) {
  for (const slip of [...(s.papers || [])]) {
    // 점수 다섯 칸에 한마디까지 있으면 읽을 틈을 더 준다.
    const words = String(slip.line || slip.text || '').length,
      base = { month: slip.small ? 1200 : 3400, height: 1500 }[slip.kind] || 1500 + (slip.kind === 'month' ? 0 : slip.rows?.length || 0) * 190
    const stay = (base + words * 52) * reading() + (slip.mood && innerWidth <= 810 ? 1100 : 0)
    flowWait(at, () => showSlip(slip, stay))
    at += stay
    flowWait(
      at - 1,
      () => {
        s.papers = s.papers.filter((p) => p !== slip)
        save()
      },
      true,
    )
  }
  return at
}
function runWeek() {
  if (view !== 'flow') return
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  showWhy(null)
  const had = skills.map((k) => Math.round(s[k])),
    beat = weekTick(s),
    // 과목 실력은 한 주에 1점도 안 오른다. 숫자가 바뀐 주를 놓치지 않고 알려야 아이가 자라는 게 보인다.
    rose = skills.map((k, i) => [k, Math.round(s[k]) - had[i]]).filter(([, n]) => n > 0)
  save()
  $('time').textContent = beat.label
  $('affair').innerHTML = affairBadge(s, true)
  // 내레이션이 붙은 주는 그것까지 읽을 틈을 준다.
  const letters = sum(beat.lines.map((l) => l.text.length + (l.back?.length || 0) * 0.4)),
    extra = sum(beat.lines.map((l) => (l.why?.length || 0) * 62)),
    span = (beat.lines.length ? Math.max(2100, Math.min(9000, 900 + letters * 80)) + extra : 1400) * pace(),
    // 두 줄이면 첫 줄의 길이만큼 기다렸다가 둘째 줄을 띄운다.
    turnAt = beat.lines.length > 1 ? limit((beat.lines[0].text.length + 8) / (letters + 16), 0.34, 0.68) : 0.5
  beat.nights.forEach((n) => flowWait(span * (0.05 + n.day * 0.12), () => stampNight(n), true))
  if (beat.lines.length) beat.lines.forEach((l, i) => flowWait(span * (i ? turnAt : 0.02), () => showLine({ ...l, span: (span / 1000) * (beat.lines.length < 2 ? 1 : i ? 1 - turnAt : turnAt) })))
  else {
    const scene = nightScene(beat.nights)
    runScene({ ...scene, run: scene.act, span: span / 1000 })
  }
  // 오른 과목은 그림 위에 뜨고, 그 숫자는 가족 판에서 넘어간다.
  flowWait(span * 0.56, () => showRise(rose), true)
  // 한 주의 셈은 티 나게 움직인 것만 띄운다.
  flowWait(span * 0.82, () => {
    const big = beat.moved.filter(([k, d]) => k !== '현금' && !skills.includes(k) && Math.abs(d) >= 2.5).slice(0, 3)
    if (typeof panelMoved === 'function') panelMoved(big)
    fridgeRefresh()
  }, true)
  const slips = [...beat.slips]
  if (beat.month) {
    // 처음 석 달, 처음 모자란 달, 지난달과 많이 달라진 달에만 큰 가계부를 편다. 나머지는 한 줄이면 된다.
    const net = beat.month.net,
      last = s.flags.lastNet,
      sinks = s.현금 < 0 && !s.flags.sunkOnce,
      wide = sinks || last == null || s.turn <= START + 3 || Math.abs(net - last) >= 60
    slips.push({ kind: 'month', ...beat.month, small: !wide || slips.length > 0 })
    s.flags.lastNet = net
    if (sinks) s.flags.sunkOnce = true
  }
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
  riseOff()
  // 점수를 받아 든 얼굴이 종이 뒤에 보인다.
  if (slip.mood) runScene({ place: 'living', who: 'child', face: slip.mood, run: 'rest' })
  $('stamp').innerHTML = `<div class="fl-slip${slip.mood ? ' face' : ''}" style="--stay:${stay - (slip.mood && innerWidth <= 810 ? 1100 : 0)}ms">${make(slip)}</div>`
  if (slip.kind === 'month') {
    sfx(slip.net >= 0 ? 'coin' : 'spend')
    if (typeof panelMoved === 'function') panelMoved([['현금', slip.net]])
  } else sfx(['exam', 'report'].includes(slip.kind) ? 'stamp' : 'page')
}
// ‘수학 실력 57 → 58’. 다른 종이나 도장이 떠 있으면 숫자만 넘긴다.
// 주가 바뀔 때마다 비우는 칸(#stamp) 밖에 띄운다. 글을 빨리 넘겨도 무엇이 올랐는지는 보인다.
const riseOff = () => document.querySelector('.fl-rise')?.remove()
function showRise(rose) {
  if (!rose.length) return
  if (!$('stamp').firstElementChild) {
    const rows = rose
      .slice(0, 2)
      .map(([k, n]) => `<p>${icon(slotIcon('self:' + skills.indexOf(k)), 26)}<span>${subjectName(skills.indexOf(k))} 실력</span><s>${Math.round(s[k]) - n}</s><b>${Math.round(s[k])}</b></p>`)
    const box = document.createElement('div')
    box.className = 'fl-rise'
    box.innerHTML = rows.join('')
    riseOff()
    $('stamp').after(box)
    setTimeout(() => box.remove(), 2400)
  }
  sfx('up')
  if (typeof panelMoved === 'function') panelMoved(rose)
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
    return flowWait(2000 * Math.max(0.5, pace()), next)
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
  calendar: ['calendar', 'calendar', () => '달력에 적어 둔 날이다'],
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
  flowWait(Math.max(380 * autoHurry(0.6), 700 * pace()), handed() && canHand(s, item) ? () => passing(item) : render)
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
const price = (n) => (n < 0 ? '−' : '') + (Math.round(n) ? Math.abs(Math.round(n)).toLocaleString('ko-KR') + '만' : '0원')
const likeFace = { 1: ['heart', '좋아한다', 'good'], '-1': ['alert', '싫어한다', 'bad'], 0: ['heart', '쑥스러워한다', 'good'] }
// 싫다는 방식인데 사이는 좋아지면 싫은 게 아니라 쑥스러운 것이고, 좋다는 방식인데 사이가 나빠지면 할 말이 없다.
const likeMood = (p) => (!p.like ? null : p.like < 0 && p.bond > 0 ? likeFace[0] : p.like > 0 && p.bond < 0 ? null : likeFace[p.like])
const monthWords = ['', '한', '두', '석', '넉', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
// 고르기 전에는 크게 움직이는 것 셋과 돈만 보인다. 칸이 많으면 이야기가 아니라 표를 견주게 된다.
// 좋은 것만 남지 않게, 나쁜 것이 있으면 하나는 꼭 남긴다. 나머지는 고른 뒤에 다 보인다.
function mainChips(chips = []) {
  const money = chips.filter((c) => moneyKeys.includes(c.key)),
    rest = chips.filter((c) => !moneyKeys.includes(c.key))
  if (rest.length <= 3) return chips
  const top = rest.toSorted((a, b) => b.level - a.level || Math.abs(b.n) - Math.abs(a.n))
  const keep = top.slice(0, 3),
    other = (good) => keep.every((c) => c.good === good) && top.find((c) => c.good !== good),
    missing = other(true) || other(false)
  if (missing) keep[2] = missing
  return chips.filter((c) => keep.includes(c) || money.includes(c))
}
function pickButton(p, fn, n) {
  const mood = likeMood(p),
    affair = p.heat && affairNote(s),
    tags =
    (affair ? `<span class="fl-tag heat ${p.heat < 0 ? 'good' : 'bad'}">${affair.name} ${(p.heat < 0 ? '▼' : '▲').repeat(Math.abs(p.heat) >= 16 ? 3 : Math.abs(p.heat) >= 8 ? 2 : 1)}</span>` : '') +
    (p.board ? `<span class="fl-tag">${icon('calendar', 16)} ${p.board}</span>` : '') +
    (p.risk ? `<span class="fl-tag warn">${icon('alert', 16)} ${p.risk}</span>` : '') +
    (p.rule ? `<span class="fl-tag">${icon('pin', 16)} ${monthWords[p.rule]} 달 약속</span>` : '') +
    (mood ? `<span class="fl-tag ${mood[2]}">${icon(mood[0], 16)} <span><i>${tell(s, '{아이}이/가 ')}</i>${mood[1]}</span></span>` : '')
  return btn(
    `<span class="fl-n">${n}</span><span class="fl-body"><b>${quoted(p.say)}</b>${tags && `<span class="fl-tags">${tags}</span>`}${
      p.why ? `<small class="fl-why">${p.why}</small>` : p.hint ? `<small>${p.hint}</small>` : ''
    }${typeof chipRow === 'function' ? chipRow(mainChips(p.chips)) : ''}</span>`,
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
    n.addEventListener('pointerenter', show)
    n.addEventListener('focus', show)
    n.addEventListener('pointerleave', hide)
    n.addEventListener('blur', hide)
  })
}
// 작은 일은 짝에게 맡길 수 있다. 켜 두면 멈추지 않고 지나가고, 큰일에서만 멈춰 선다.
const handKey = 'kipsi-hand'
const handed = () => !!read(handKey, false)
function handRow(item, v) {
  if (v.big || (v.crisis && !v.warm)) return handed() && !on(s, 'separate') ? `<p class="fl-both">${tell(s, '큰일이라 {짝}도 나만 본다.')}</p>` : ''
  if (!canHand(s, item)) return ''
  return btn(
    `<span>${tell(s, handed() ? '이번 일은 {짝}에게 넘기기' : '앞으로 작은 일은 {짝}에게 맡기기')}</span>`,
    () => {
      put(handKey, true)
      flow.lent = true
      flowView()
    },
    'fl-hand',
    false,
    handed() ? '이번 일은 알아서 고르게 둬요' : '큰일이 아니면 알아서 고르고 지나가요. 메뉴에서 언제든 다시 끌 수 있어요',
  )
}
// 문장으로 나눈다. “아!” 했다. 처럼 따옴표 뒤에 붙는 짧은 말은 앞 문장에 붙여 둔다.
const sentences = (text) =>
  (String(text).match(/[^.!?…]*[.!?…]+[”’)]*\s*|[^.!?…]+$/g) || [String(text)]).reduce((all, one) => {
    const before = all.at(-1) || '',
      open = (before.match(/[“‘]/g) || []).length > (before.match(/[”’]/g) || []).length
    // 따옴표가 아직 안 닫혔거나, 물었다 하고 말이 이어지면 한 문장이다.
    const goes = /(물었|말했|대답했|덧붙였|소리쳤|외쳤)다\.\s*$/.test(before) && /^[“‘]/.test(one)
    if (all.length && (open || goes || (one.trim().length < 10 && !/^[“‘]/.test(one)))) all[all.length - 1] += one
    else all.push(one)
    return all
  }, [])
// 맡긴 작은 일. 무슨 일인지 한 줄, 짝이 어떻게 했는지 한 줄로 지나간다.
function passing(item) {
  const e = storyOf(item.id),
    row = handedRow(e),
    what = tell(s, row.what),
    [pic, noise] = alarmWords[e.alarm] || alarmWords.talk,
    wait = Math.max(2500, 1200 + what.length * 64) * pace()
  meetStory(e.id)
  setScene(s, { place: e.place, tag: tell(s, e.tag || ''), who: 'partner', face: e.face || '', light: e.light || '', text: what })
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('stamp').innerHTML = ''
  // 그림을 가리지 않게, 이번 주 저녁 칸이 있던 자리에 놓는다. 높이를 맞춰 아래가 출렁이지 않는다.
  $('book').style.setProperty('--tall', $('week').offsetHeight + 'px')
  $('week').innerHTML =
    `<div class="fl-pass" style="--wait:${Math.round(wait)}ms">${icon(pic, 28)}<b>${tell(s, flow.lent ? '이제 작은 일은 {짝}이/가 맡아요. 메뉴에서 끌 수 있어요.' : '{짝}이/가 맡아서 하는 중')}</b>` +
    btn('내가 할게', () => {
      item.mine = true
      flowClear()
      render()
    }, 'gold') +
    '</div>'
  flow.lent = false
  flow.lines = [{ text: what }]
  drawLines()
  sfx(noise)
  flowWait(wait, () => handOver(item, row.pick))
}
function handOver(item, i) {
  const r = choose(s, item, i, true)
  if (!r) {
    item.mine = true
    return render()
  }
  s.flags.handed = (s.flags.handed || 0) + 1
  save()
  // 휴대폰에서는 띠를 낮추고 그만큼 글 자리를 키운다. 어떻게 됐는지가 다 보여야 한다.
  $('week').innerHTML =
    `<div class="fl-pass over">${icon('hand', 28)}<b>${tell(s, '{짝}이/가 대신 해 줬다')}</b></div>`
  setScene(s, { place: r.place, tag: r.tag, who: r.who, face: r.face, tone: r.tone === 'call' ? '' : r.tone, light: r.light, text: r.then })
  flow.lines = [{ text: r.then, moved: r.moved.toSorted((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, innerWidth <= 810 ? 2 : 3) }]
  drawLines()
  sfx('pick')
  if (typeof panelMoved === 'function') panelMoved(r.moved)
  flowWait(Math.max(2900, 1500 + r.then.length * 66) * pace(), () => {
    const item = current(s)
    if (item) arrive(item)
    else runWeek()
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
  // 웃고 끝나는 고비에는 붉은 테를 두르지 않는다.
  const hard = v.crisis && !v.warm
  $('book').dataset.mood = hard ? 'crisis' : v.big ? 'big' : ''
  // 전화나 문자면 보낸 사람의 얼굴이 함께 뜬다.
  const caller = v.form === 'call' ? v.lines?.map((l) => l[0]).find((name) => name !== '나') : ''
  setScene(s, { ...v, big: v.big || hard, caller, text: [v.text, ...v.lines].join(' ') })
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  const text = revealed(quoted(v.text), flow.speed > 1 ? 12 : 20)
  const box = formBox(v),
    hand = handRow(item, v),
    // 넓은 화면에서는 맡기는 단추를 제목 줄 끝에 둔다. 보기 셋이 한 화면에 들어온다.
    aside = hand.startsWith('<button')
  $('caption').innerHTML =
    (v.echo
      ? `<div class="fl-echo">${icon('album', 18)} <span>${v.echo.when}에 ${v.echo.his && !v.echo.say ? tell(s, '{짝}이/가 대신 해 준 일: ') + v.echo.title : '고른 것: ' + quoted(v.echo.say)}</span></div>`
      : '') +
    `<div class="capHead">${v.form !== 'scene' ? `<i class="fl-form">${formName(v)}</i>` : ''}<span>${v.title}</span>${aside && !box ? handRow(item, v) : ''}</div>` +
    (box ? '<div class="fl-two"><div>' : '') +
    `<p class="fl-text" style="--wait:${Math.round(text.ms)}ms">${text.html}</p>` +
    (box ? (aside ? handRow(item, v) : '') + '</div>' + box + '</div>' : '')
  $('under').innerHTML =
    `<div class="fl-picks" style="--wait:${Math.min(2600, Math.round(text.ms * 0.75))}ms">` +
    v.picks.map((p, n) => pickButton(p, () => pickStory(item, v, p.i), n + 1)).join('') +
    hand +
    '</div>'
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  hintPicks(v.picks)
  tune(hard ? 'tense' : v.tone === 'tears' ? 'sad' : seasonTune(s))
  flowSync()
}
function pickStory(item, v, i) {
  const r = choose(s, item, i)
  if (!r) return
  if (r.hand != null) put(handKey, r.hand)
  tellResult({ title: v.title, ...r })
}
// 결과를 읽다가 창을 닫아도, 다시 열면 그 결과부터 마저 읽는다.
function tellResult(r) {
  s.unread = r
  save()
  resultView(r, () => {
    s.unread = null
    render()
  })
}
// 고른 일로 이어지는 큰일이 시작되거나, 세지거나, 끝났을 때 결과 맨 위에 붙는 줄
function affairRow(a) {
  if (!a) return ''
  if (a.over) return `<p class="fl-heat ${a.over}"><b>${a.name}</b><span>${a.over === 'good' ? '한고비를 넘겼다. 다 없던 일이 된 것은 아니다.' : '막지 못했다. 이 일은 오래 남는다.'}</span></p>`
  if (a.was == null) return `<p class="fl-heat bad"><b>${a.name}</b><span>이 일은 오늘 하루로 안 끝난다. 몇 달 동안 이어진다.${a.aid ? ` <em>${a.aid}</em>` : ''}</span></p>`
  const down = a.now < a.was
  return `<p class="fl-heat ${down ? 'good' : 'bad'}"><b>${a.name}</b><span>${down ? '조금 잦아들었다' : '더 세졌다'}</span><i class="fl-heatbar" style="--was:${a.was};--now:${a.now}"><u></u></i></p>`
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
  const text = revealed(quoted(r.then), flow.speed > 1 ? 10 : 18)
  $('stamp').innerHTML = r.slipped ? `<div class="fl-alarm hot done">${icon('alert', 30)}<b>탈이 났다</b></div>` : ''
  $('caption').innerHTML =
    (r.say ? `<div class="fl-said">${quoted(r.say)}</div>` : `<div class="capHead">${r.title}</div>`) +
    `<p class="fl-text">${text.html}</p>`
  const extra =
    (r.board || []).map((b) => `<p class="fl-extra">${icon('calendar', 18)} ${b}</p>`).join('') +
    (r.rule ? `<p class="fl-extra">${icon('pin', 18)} <span><b>냉장고에 붙였다</b> ‘${r.rule.say}’ (${monthWords[r.rule.months]} 달)${r.rule.off ? `<br>자리가 없어서 ‘${r.rule.off}’ 쪽지는 뗐다.` : ''}</span></p>` : '') +
    (r.learned ? `<p class="fl-extra learn">${icon('bookmark', 18)} <b>새로 알았다</b> ${r.learned.text}</p>` : '') +
    (r.tip ? `<p class="fl-extra learn">${icon('hand', 18)} ${r.tip}</p>` : '') +
    (r.later ? `<p class="fl-extra later">${icon('chat', 18)} 이 일은 여기서 끝나지 않는다.</p>` : '')
  const wait = Math.max(2300, Math.min(9500, text.ms + 900 + r.then.length * 36 + extra.length * 0.55)) * reading()
  $('under').innerHTML =
    '<div class="fl-result">' +
    affairRow(r.affair) +
    gaugeRows(s, r.moved || []) +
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
  $('stamp').innerHTML = ''
  $('week').innerHTML = ''
  sfx('page')
  $('caption').innerHTML = `<div class="capHead">이번 달, 한 번은 끼어들 수 있다</div><p class="fl-text">${tell(s, '보고만 있기 답답하면 하나를 골라서 한다. {아이}이/가 좋아할지 싫어할지는 해 봐야 안다.')}</p>`
  $('under').innerHTML =
    '<div class="fl-picks" style="--wait:0ms">' +
    list
      .map((n, i) =>
        // 무엇이 좋아지고 나빠지는지는 아래 표가 말해 준다.
        pickButton({ ...n, say: n.name, board: '', hint: '' }, () => {
          const r = nudge(s, n.id)
          if (!r) return
          tellResult({ ...r, title: r.name })
        }, i + 1),
      )
      .join('') +
    '</div>' +
    btn('그냥 두고 본다', render, 'text wide')
  hintPicks(list)
}
// 스페이스는 멈춤과 계속 가기, 오른쪽 화살표는 다음 줄로 넘기기, 숫자는 선택, 엔터는 계속. game.js 가 화면을 다 갖춘 뒤에 부른다.
function flowBoot() {
  document.addEventListener('visibilitychange', flowSync)
  document.addEventListener('keydown', flowKeys)
  $('stage').addEventListener('click', (e) => {
    if (view === 'flow' && !e.target.closest('button')) flowToggle()
  })
  $('caption').addEventListener('click', () => (view === 'flow' ? flowSkip() : $('book').classList.add('fl-all')))
  // 글을 빨리 눌러 넘기던 손이 새로 뜬 화면의 카드까지 고르지 않게 한다. 넘긴 뒤 0.7초, 그리고 쉬지 않고
  // 두드리는 동안(길어도 2.5초)만 막는다. 새 화면의 단추를 여러 번 누르는 사람까지 막으면 안 된다.
  document.addEventListener(
    'click',
    (e) => {
      const now = performance.now()
      const since = (now - flow.skipped) / flow.warp,
        drum = (now - flow.tapped) / flow.warp < 300 && since < 2500,
        // ‘계속’을 누르려는 참에 화면이 저절로 넘어가면, 그 손이 같은 자리에 온 가족 줄을 펼쳐 날짜를 세운다.
        late = view === 'flow' && now - flow.since < 500 * flow.warp && e.target.closest('.fp-strip')
      if (late && e.detail) {
        e.stopPropagation()
        return e.preventDefault()
      }
      if (view === 'flow' || !e.detail || $('pop').open || (since > 700 && !drum)) return
      flow.tapped = now
      e.stopPropagation()
      e.preventDefault()
    },
    true,
  )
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
  if (e.key === 'ArrowRight' && view === 'flow') {
    e.preventDefault()
    return flowSkip()
  }
  const mine = view === 'flow' && $('week').querySelector('.fl-pass:not(.over) button')
  if (mine && e.key === 'Enter' && !onButton) return mine.click()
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
