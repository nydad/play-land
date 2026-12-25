'use strict'
// 저절로 흐르는 날들. 방향만 정하면 한 주씩 지나가고, 일이 생기면 멈춰 선다.
const flow = {
  playing: true, // 부모가 일부러 멈추지 않았나
  speed: 1,
  held: false,
  tap: true, // 눌러서 넘기나. 자동 플레이를 켠 동안에는 tapOn() 이 거짓이다
  scene: null, // 이어 나오는 중인 장면. 누르면 남은 줄이 한꺼번에 나온다
  gate: null, // 누를 때까지 기다리는 자리 { fn, base, ready, hold }
  grip: false, // 자동으로 볼 때 결과를 읽느라 화면을 짚고 있나
  counted: false, // 화면에 보이는 주를 벌써 셈했나. 큰일이 몇 주째인지 셀 때 본다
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
  // 휴대폰에서 긴 이야기를 보는 걸음. null 은 아직 안 잰 것, read 는 읽는 중, pick 은 고르는 중, 빈 글은 한 화면에 다 들어오는 것
  step: '',
  readAt: 0, // 글이 다 나오는 때
  slideTill: 0, // 그림이 줄어드는 움직임이 끝나는 때
  small: null, // 자동 플레이가 글이나 일을 마지막으로 보여 준 주
}
const sfx = (name) => typeof Sound !== 'undefined' && Sound.sfx(name)
const tune = (name) => typeof Sound !== 'undefined' && Sound.bgm(name)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// 옆으로 눕힌 휴대폰인가. 이때는 flow.css 가 화면을 두 칸으로 나눈다. 조건은 거기와 같아야 한다.
const lying = () => matchMedia('(orientation: landscape) and (min-width: 600px) and (max-height: 430px)').matches
// 손에 쥐고 하는 화면인가. PC 는 지금 모습을 그대로 둔다.
const handset = () => innerWidth <= 810 || lying()
// 밝은 계절 곡이 집안 사정을 모르는 척하지 않게, 시험과 큰일과 별거를 먼저 본다. 별거는 몇 해씩 가기도 해서 한 달씩 걸러 튼다.
const seasonTune = (z) => {
  const m = month(z),
    old = stage(z) > 1
  if (old && (examOf(z) || (!z.sat && year(z) >= 9 && [9, 10, 11].includes(m)))) return 'exam'
  if (affairHeavy(z)) return 'night'
  if (on(z, 'separate') && m % 2) return 'apart'
  return ['spring', 'summer', 'autumn', 'winter'][seasonOf(z)] + (old ? '2' : '')
}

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
const tapOn = () => flow.tap && !autoOn()
// 읽고 넘어가는 자리. 눌러서 넘길 때는 누를 때까지 서 있고, 저절로 넘길 때는 ms 만큼 기다린다.
// ready 는 글이나 종이가 다 나오는 데 걸리는 시간, hold 는 그 전에 눌러 재촉한 뒤에도 꼭 보여 주는 시간이다.
function flowPause(ms, fn, { ready = 600, hold = 0 } = {}) {
  const base = ms / pace()
  if (!tapOn()) return void Object.assign(flowWait(ms, fn), { page: true, base })
  const wait = (calm() && !hold ? 0 : ready) * flow.warp
  flow.gate = { fn, base, ready: performance.now() + wait, hold: hold * flow.warp }
  $('book').style.setProperty('--ready', wait + 'ms')
  $('book').classList.add('at-gate')
}
function flowShut() {
  flow.gate = null
  $('book').classList.remove('at-gate')
}
// 글이 아직 나오는 중에 누르면 글부터 다 보이고, 한 번 더 눌러야 넘어간다.
function flowOpen() {
  const { fn, ready, hold } = flow.gate,
    now = (flow.tapped = performance.now())
  if (now < ready) {
    flow.gate.ready = Math.min(ready, now + hold)
    return document.querySelectorAll('.fl-lines, .fl-slip').forEach((n) => n.classList.add('full'))
  }
  flow.skipped = now
  // 뒤에서 조용히 벌어지던 일은 건너뛰지 않고 여기서 한꺼번에 마친다.
  const rest = flow.jobs.toSorted((a, b) => a.due - b.due)
  flowClear()
  rest.forEach((j) => j.fn())
  sfx('turn')
  fn()
}
// 넘기는 손. 글 칸, 그림, 키보드, ‘다음’ 단추가 모두 여기로 온다.
// 기다리는 글이 없으면 그다음 일을 앞당긴다. 그 사이의 일은 건너뛰지 않고 한꺼번에 벌어진다.
function flowSkip() {
  if (view !== 'flow') return
  if (!flow.playing && !tapOn()) return flowToggle()
  if (flow.held) {
    // 휴대폰에서 가족 판을 펼쳐 둔 채 누르면 판부터 접는다. 가만히 있으면 고장 난 줄 안다.
    const strip = document.querySelector('.fp-strip[aria-expanded="true"]')
    if (tapOn() && strip?.offsetParent && !$('pop').open) strip.click()
    return
  }
  if (flow.gate) return flowOpen()
  if (flow.scene) {
    flow.skipped = flow.tapped = performance.now()
    return flow.scene()
  }
  // 두 번 닿은 손이 방금 뜬 알림까지 치우지 않게 한다.
  if (tapOn() && performance.now() - flow.skipped < 300 * flow.warp) return
  const now = (flow.skipped = flow.tapped = performance.now()),
    left = (j) => Math.max(0, j.due - now),
    ahead = Math.min(...flow.jobs.filter((j) => !j.quiet).map(left))
  if (!Number.isFinite(ahead)) return
  for (const j of flow.jobs.toSorted((a, b) => a.due - b.due)) {
    clearTimeout(j.id)
    j.left = Math.max(0, left(j) - ahead)
    flowArm(j)
  }
  sfx('turn')
}
function flowClear() {
  flow.jobs.forEach((j) => clearTimeout(j.id))
  flow.jobs = []
  flow.scene = null
  flow.land = null
  flowShut()
}
// 멈춤 단추, 열린 수첩, 숨은 탭, 결과를 짚은 손 가운데 하나라도 있으면 시간이 서 있는다.
function flowSync() {
  // 휴대폰에서 가족 판을 펼쳐 읽는 동안에도 멈춘다.
  const reading = !!document.querySelector('.fp-strip[aria-expanded="true"]')?.offsetParent,
    hold = !flow.playing || $('pop').open || document.hidden || reading || flow.grip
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

// 눌러서 넘길 때는 읽는 시간을 재지 않으므로 도장과 알림만 ‘보통’으로 움직인다.
const pace = () => (tapOn() ? 1 : [2.3, 1, 0.45, 0.2][flow.speed]) * autoHurry(0.36)
// 저절로 넘길 때 글을 읽을 시간. ‘보통’은 소리 내지 않고 편히 읽는 빠르기(한 글자에 0.13초쯤)에 맞춘다. 글이 없는 주의 빠르기는 pace 를 따른다.
const dwell = () => (tapOn() ? 1 : [2.6, 1.65, 0.9, 0.32][flow.speed]) * autoHurry(0.36)
// 멈춰 서서 읽는 자리는 흐르는 자리만큼 줄이지 않는다.
const reading = () => (tapOn() ? 1 : [1.9, 1, 0.64, 0.4][flow.speed]) * autoHurry(0.32)
// 자동 플레이는 큰일과 이야기를 따라간다. 늘 있는 저녁 얘기는 그 사이가 빌 때만 나온다.
// 초등학교와 중학교는 더 빨리 지나가서, 고른 일의 뒷이야기와 식구들이 알아서 한 작은 일도 조용한 때에만 보여 준다(작은 일은 수첩에 다 적힌다).
// 이어지는 큰일의 한 줄도 매주 나오지는 않는다. 큰일의 이야기는 다 보여 준다.
// 시험, 수업을 빠진 날, 수치가 위험해진 주는 어느 때나 보여 준다. ‘천천히’로 보면 하나도 안 거른다.
const skimming = () => autoOn() && flow.speed > 0 && stage(s) < 2
// 마지막으로 무언가를 보여 준 지 gap 주가 지났나. 보여 주기로 하면 그 주를 적어 둔다.
function smallRoom(gap = 0) {
  const now = weekNo(s)
  if (flow.small != null && now >= flow.small && now - flow.small < gap) return false
  flow.small = now
  return true
}
const heavyActs = ['affair', 'sign', 'cling'],
  tailActs = ['after', 'wake', 'hush', 'rule', 'fund', 'lamp', 'away']
function autoLine(l) {
  const young = stage(s) < 2
  // 저절로 지나간 큰일은 두 줄이 한 벌이다. 한 줄만 남으면 무슨 일이었는지 모른다.
  // 배치표 자리가 바뀐 까닭도 건너뛰지 않는다.
  if (l.tale != null || l.rung != null) return true
  if (l.why || l.slide || l.grew || l.out === -1 || ['grew', 'exam'].includes(l.act)) return smallRoom()
  if (heavyActs.includes(l.act) || tailActs.includes(l.act)) return smallRoom(young ? 4 : 2)
  return smallRoom(young ? 5 : 4)
}
// 넘기는 방법 다섯. 0은 눌러서 넘기는 것이고, 1부터는 저절로 넘어가는 빠르기다.
const turnNames = ['눌러서', '천천히', '보통', '빠르게', '아주 빠르게']
const turnNow = () => (tapOn() ? 0 : flow.speed + 1)
function setTurn(n) {
  const was = pace()
  // ‘눌러서’로 돌아오면 빠르기도 처음 값으로 둔다. 한 바퀴 돌려 본 사람의 자동 플레이가 아주 빠르게로 켜지지 않게 한다.
  flow.speed = n ? n - 1 : 1
  put('kipsi-speed', flow.speed)
  if (!autoOn()) {
    flow.tap = !n
    put('kipsi-tap', flow.tap)
    if (flow.tap) flow.playing = true
  }
  flowTurn(was)
}
// 넘기는 방법이 바뀌면(자동 플레이를 켜고 끌 때도) 지금 읽던 자리도 새 방법을 따른다.
function flowTurn(was = pace()) {
  const by = pace() / was,
    page = flow.jobs.find((j) => j.page)
  if (by !== 1)
    for (const j of flow.jobs) {
      if (flow.held) j.left *= by
      else {
        clearTimeout(j.id)
        j.left = Math.max(0, j.due - performance.now()) * by
        flowArm(j)
      }
    }
  const still = page && (view === 'flow' ? tapOn() : !autoOn())
  if (still) {
    clearTimeout(page.id)
    flow.jobs = flow.jobs.filter((j) => j !== page)
  }
  // 자동을 끄면 읽던 결과는 그 자리에 선다.
  if (view !== 'flow') return still && $('under').querySelector('.fl-next')?.classList.add('still')
  const { gate } = flow
  if (still) flowPause(page.base * pace(), page.fn, { ready: 0 })
  else if (gate && !tapOn()) {
    flowShut()
    flowPause(gate.base * pace(), gate.fn)
  }
  flowButtons()
  flowSync()
}
const weekStrip = (board, camp = s && atCamp(s)) =>
  '<ol class="fl-week" aria-label="이번 주 저녁">' +
  board
    .map(
      (key, d) =>
        `<li data-day="${d}" data-kind="${camp ? 'study' : key.split(':')[0]}"><b>${weekdays[d]}</b>${icon(camp ? 'bookmark' : slotIcon(key), 24)}<small>${camp ? '캠프' : slotName(s, key)}</small><i></i></li>`,
    )
    .join('') +
  '</ol>'
const nightMarks = { 2: ['◎', '공부가 잘됨'], 1: ['○', '공부는 보통'], 0: ['△', '공부가 안됨'], '-1': ['✕', '수업 빠짐'] }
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
  // 기숙사에 사는 아이는 학기 중 평일을 우리 집이나 학원가에서 보내지 않는다.
  if (dormWeek(s)) return { place: 'dorm', who: 'child', act: 'write', light: 'night', emote: '' }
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
// 앞줄과 한 장면이면(with) 그 장면의 줄을 모두 남기고, 새 장면이면 지난 줄 하나만 남긴다. 눌러서 넘길 때는 지난 장면을 치운다.
function putLine(line) {
  const cut = tapOn() ? 0 : 1
  flow.lines = line.with ? [...flow.lines, line] : cut ? [...flow.lines.slice(-1).map((l) => ({ ...l, with: false })), line] : [line]
}
const clueKey = 'kipsi-clue-told'
function showLine(line) {
  // 처음 한 번은 이 줄을 어디에 쓰는지 알려 준다.
  if (line.clue && !line.why && !read(clueKey, false)) {
    put(clueKey, true)
    line = { ...line, why: tell(s, '{아이}이/가 어떤 아이인지 알 수 있는 일이에요. 나중에 고를 때 떠올려 보세요.') }
  }
  putLine(line)
  runScene(line)
  showWhy(line)
  drawLines('', true)
  flowFits()
  // 자동으로 볼 때는 사람마다 묻기도 하고 그냥 지나치기도 한다.
  if (line.sign && autoOn() && autoAsks(s)) flowWait(700 + line.text.length * 60 * dwell(), askNow, true)
  if (line.grew) {
    // 과목이 한 칸 올라선 날. 여덟 해에 열 번쯤 찍히는 도장이다.
    const { sub, name, word } = line.grew
    $('stamp').innerHTML = `<div class="fl-grew">${icon(slotIcon('self:' + sub), 40)}<span>${name}<b>${word}</b></span></div>`
    return sfx('success')
  }
  // 몇 해 시킨 취미가 힘이 된 주, 별명이 생긴 주(giftday.js)
  if (line.gift) {
    $('stamp').innerHTML = giftDay.stamp(line.gift)
    return sfx('success')
  }
  if (line.nature) {
    $('stamp').innerHTML = natureStamp(s, line.nature)
    return sfx('success')
  }
  // 집에 물건이나 동물이 새로 생긴 날
  if (line.thing) {
    $('stamp').innerHTML = homeShelf.stamp(line.thing)
    return sfx('good')
  }
  if (line.out === -1) sfx('bad')
  else if (line.out === 2) sfx('good')
}
// 성향 하나가 드러난 날. 결과 화면과 흐르는 화면에 같은 이름표가 붙는다.
const natureStamp = (s, n) =>
  `<div class="fl-nature">${icon(natureIcons[n.key], 36)}<span><small>${tell(s, '{아이}의 성향을 알아냈다')} <i>${natureCount(s)}/${natures.length}</i></small><b>${n.name}</b></span></div>`
const natureIcons = { people: '친구', heart: 'heart', drive: 'fast', order: '성실', reason: 'ask', detail: '정보', love: '의욕' }
// 눌러서 넘길 때는 글이 0.6초 동안 낱말마다 나온다. 무엇이 새 글인지 눈이 따라간다.
const unrolled = (text) => (tapOn() ? revealed(quoted(text), Math.min(30, 480 / text.length), 0).html : quoted(text))
// 처음 하는 사람에게 한 번씩만 알려 주는 것 둘. 요일 위의 표시와 ‘끼어들기’다.
const lessonKey = 'kipsi-week-told'
function weekLesson(beat) {
  const told = read(lessonKey, 0),
    marked = beat.nights.some((n) => n.out != null)
  if (told === 0 && marked) {
    put(lessonKey, 1)
    return tell(s, '요일 위의 표시는 {아이}이/가 그날 저녁에 공부가 얼마나 됐는지예요. ◎는 잘된 날, ○는 보통인 날, △는 잘 안된 날이에요.')
  }
  if (told === 1 && nudgeList(s).length) {
    put(lessonKey, 2)
    return tell(s, '{아이}한테 직접 나서고 싶으면 ‘내가 나서기’를 눌러요. 한 달에 한 번 할 수 있고, 안 해도 괜찮아요.')
  }
  return ''
}
function drawLines(hint = '', fresh = false) {
  $('caption').classList.remove('idle')
  const more = '<small class="fl-more" aria-hidden="true"><span>눌러서 계속 </span><i>▼</i></small>'
  $('book').classList.remove('crowd')
  $('book').classList.toggle('by-tap', tapOn())
  // 좁은 화면에서 내레이션이 뜨면 이어진 줄 하나만 남기도 한다. 그 줄이 새 첫 줄이다.
  const head = Math.max(0, flow.lines.findLastIndex((l) => !l.with)),
    scene = flow.lines.length - head > 1
  $('caption').classList.toggle('scene', scene)
  // 여러 주의 일을 한 장에 모은 때. 요일 칸은 한 주만 보여 주므로 접고 그 자리까지 글과 그림이 쓴다.
  const sheet = !!flow.heading && !hint
  $('book').classList.toggle('sheet', sheet)
  $('caption').innerHTML =
    (sheet ? `<b class="fl-month">${flow.heading}</b>` : '') +
    '<ul class="fl-lines">' +
    flow.lines
      .map((l, i) => {
        const now = i === flow.lines.length - 1,
          here = i >= head,
          mark = l.out == null ? '' : `<em class="out${l.out}">${nightMarks[l.out][1]}</em>`,
          // 아이가 어떤 아이인지 알려 주는 줄. 나중에 고를 때 다시 떠오른다.
          clue = here && l.clue ? `<small class="fl-clue">${icon('bookmark', 16)} ${tell(s, '{아이}은/는 어떤 아이일까')}</small>` : now && l.heard ? `<small class="fl-clue">${icon('bookmark', 16)} 하나 알게 됐다</small>` : ''
        // 흐르는 줄에서 오른 것은 예체능이라고 적는다. 저절로 지나간 발표 이야기만 말하기라고 적는다.
        const chips =
          here && l.moved?.length && typeof chipRow === 'function'
            ? chipRow(movedChips(s, l.moved).map((c) => ({ ...c, label: l.speak && c.key === '표현' ? '말하기' : statName(s, c.key) })))
            : ''
        const back = here && l.back ? `<small class="fl-back">${backWords(l)}</small>` : ''
        // 저절로 지나간 작은 일. 무슨 일이 생겼는지와 어떻게 했는지를 위아래로 이어서 적는다.
        if (now && fresh && l.what) {
          const echo = l.echo ? `<small class="fl-back">${backWords(l.echo)}</small>` : ''
          return `<li class="now fl-tale">${echo}<p>${unrolled(l.what)}</p><div>${back}${unrolled(l.text)}${l.note ? ` <small class="fl-note">${quoted(l.note)}</small>` : ''}${chips}${more}</div></li>`
        }
        // 큰일이 터지기 전의 조짐. 이때 한 번 물어볼 수 있다.
        const ask = now && l.sign && signNow(s) && !autoOn() ? btn(`${icon('chat', 20)} ${askWords(s)}`, askNow, 'fl-ask') : ''
        // 자동 진행에서 흐리게 남긴 지난 장면에는 이번 장면의 주차를 붙이지 않는다.
        const when = here && scene && l.week && (i === head || l.week !== flow.lines[i - 1].week) && l.week !== flow.lines.at(i === head ? -1 : head).week ? `<small class="fl-when">${l.week}</small>` : ''
        return `<li class="${now ? 'now' : i >= head ? 'same' : 'past'}${l.sign ? ' sign' : ''}${sheet && here && ourLine(l) ? ' ours' : ''}">${when}${back}${clue}${now && fresh ? unrolled(l.text) : quoted(l.text)} ${here && l.note ? `<small class="fl-note">${l.note}</small>` : ''}${mark}${chips}${ask}${now && !hint ? more : ''}</li>`
      })
      .join('') +
    (hint ? `<li class="now soft">${hint} ${more}</li>` : '') +
    '</ul>'
  // 물어보는 단추가 붙은 글은 칸이 글만큼 커진다. 그대로 두면 첫 줄이 칸 위로 잘린다.
  $('caption').classList.toggle('asks', !!$('caption').querySelector('.fl-ask'))
  fitLines()
}
// 읽을 글이 없는 동안. 이미 읽은 글을 남겨 두면 새 일로 읽힌다. 글 대신 달력을 둔다. 누를 것이 아니라서 ‘눌러서 계속’도 붙지 않는다.
function quietLine(label = stamp(s) + ' ' + weekNames[s.week]) {
  flow.lines = []
  flow.heading = ''
  const [mon, ...rest] = label.split(' ').slice(1),
    at = weekNames.indexOf(rest.join(' '))
  $('book').classList.remove('crowd', 'sheet')
  $('book').classList.toggle('by-tap', tapOn())
  $('caption').classList.remove('scene', 'asks')
  $('caption').classList.add('idle')
  $('caption').innerHTML = `<div class="fl-flip"><b>${mon}</b><i aria-hidden="true">${weekNames.map((_, n) => `<u${n <= at ? ' class="on"' : ''}></u>`).join('')}</i><span class="fp-sr">${rest.join(' ')}</span></div>`
}
// 글이 없는 주는 달력만 넘어간다. 몇 주가 이어져도 모두 0.6초쯤이다. 누를 것이 없다.
function glide(trail, then) {
  // 일곱 번 넘게 넘기면 눈이 못 따라간다. 처음과 끝은 꼭 보인다.
  const list = trail.length < 8 ? trail : [0, 1, 2, 3, 4, 5, 6].map((n) => trail[Math.round((n * (trail.length - 1)) / 6)]),
    gap = calm() ? 60 : Math.min(200, 600 / list.length)
  let at = 0
  const turn = () => {
    quietLine(list[at])
    $('time').textContent = list[at++]
    flowWait(gap, at < list.length ? turn : then)
  }
  turn()
}
// 누구한테 묻는지는 그 일을 겪는 사람을 따른다.
const askWords = (s) => (signNow(s)?.who === 'child' ? tell(s, '{아이}한테 무슨 일 있냐고 묻기') : tell(s, '{짝}한테 얘기 꺼내기'))
function askNow() {
  const r = askSign(s)
  if (!r) return
  save()
  // 저절로 넘어갈 때는 대답을 읽을 동안 다음 줄을 미룬다.
  if (!tapOn())
    for (const j of flow.jobs) {
      const more = (1600 + r.text.length * 70) * dwell() * flow.warp
      clearTimeout(j.id)
      j.left = (flow.held ? j.left : Math.max(0, j.due - performance.now())) + more
      if (!flow.held) flowArm(j)
    }
  // 물어본 줄 밑에 돌아온 대답이 바로 붙는다. 자리가 모자라면 대답만 남긴다.
  const said = { text: r.text, moved: r.moved, sign: true, heard: r.open, with: true }
  flow.lines = [...flow.lines, said]
  drawLines('', true)
  if (!sceneFits()) {
    flow.lines = [{ ...said, with: false }]
    drawLines('', true)
  }
  flowFits()
  if (typeof panelMoved === 'function') panelMoved(r.moved)
  sfx(r.open ? 'good' : 'page')
}
// 지금 보이는 일이 내가 언제 무엇을 골라서 벌어진 일인지 적는다. 이야기 제목만 적으면 내가 고른 일인 줄 모른다.
const backWords = (l) => (l.did ? quoted(l.did) : l.pick ? `${l.ago}에 ${l.by ? '한 일' : '고른 것'}: ${/[‘“]/.test(l.pick) ? quoted(l.pick) : `‘${quoted(l.pick)}’`}` : l.back)
// 이어지는 큰일의 이름표. 그림 왼쪽 위에 붙어 몇 주째인지, 얼마나 심한지 보인다. 누르면 자세한 창이 뜬다.
const affairKey = 'kipsi-affair-open'
function affairBadge(s, flowing = false) {
  const a = affairNote(s, flowing)
  flow.counted = flowing
  if (!a) return cruxBadge(flowing)
  const full = Math.max(1, Math.ceil(a.heat / 20)),
    // 한 번도 안 눌러 본 사람에게는 누를 수 있다고 알려 준다.
    fresh = view === 'flow' && a.weeks < 6 && !autoOn() && !read(affairKey)
  return btn(
    `<b>${a.name}</b><span>${a.look.form === 'clock' ? `${a.look.days}일 남음` : `${a.weeks}주째`}</span><i style="font-style:normal" aria-hidden="true">${a.look.form === 'clock' ? '할 일 ' + a.look.todo.map((t) => (t.done ? '<u></u>' : '<s></s>')).join('') : '힘든 정도 ' + '<u></u>'.repeat(full) + '<s></s>'.repeat(5 - full)}</i>` +
      (fresh ? `<small class="fl-tap">${icon('hand', 18)}눌러 보세요</small>` : ''),
    affairSheet,
    'fl-affair',
  ).replace('>', ` data-phase="${a.phase}" data-form="${a.look.form}" aria-label="${a.name}, ${a.look.form === 'clock' ? `${a.look.days}일 남음` : `${a.weeks}주째`}. ${a.word}. 누르면 자세히 볼 수 있어요">`)
}
// 고등학교의 위기(senior.js 의 crux)에도 같은 이름표를 붙인다. 누르면 지금까지 있었던 일과 내가 고른 말이 나온다.
function cruxBadge(flowing) {
  const c = crux.note(s, flowing)
  return c
    ? btn(`<b>${c.name}</b><span>${c.weeks}주째</span>`, () => cruxSheet(c), 'fl-affair').replace('>', ` data-phase="${c.step > 2 ? 'hot' : 'mid'}" aria-label="${c.name}, ${c.weeks}주째. 누르면 지금까지 있었던 일을 볼 수 있어요">`)
    : ''
}
const cruxSheet = (c) => modal(c.name, `<div class="af">${c.did.map((d) => `<p><b>${d.title}</b><br>${quoted(d.say)}</p>`).join('')}<p>${c.tip}</p><p>${tell(s, '{아이}이/가 한 말을 기억해 두세요. 나중에 어떻게 할지 고를 때 필요해요.')}</p></div>`)
function drawAffair(flowing) {
  const box = $('affair'),
    at = box.contains(document.activeElement)
  box.innerHTML = affairBadge(s, flowing)
  if (at) box.firstElementChild?.focus({ preventScroll: true })
}
// 이 일로 지금까지 고른 것. 이야기를 겪은 달과 제목으로 수첩에서 찾는다.
function affairTold(s) {
  const a = s.affair,
    e = affairOf(s),
    list = [e.open, ...(e.beats || []).map((b) => b.id), ...(e.extra || [])]
      .filter((id) => s.seen[id] != null && storyOf(id))
      .map((id) => ({ turn: s.seen[id], title: tell(s, storyOf(id).title) }))
      .map((row) => ({ ...row, r: s.log.find((r) => r.turn === row.turn && r.title === row.title) }))
      .filter((row) => row.r?.body.includes(' → '))
      .map(({ turn, title, r }) => ({ turn, title, say: r.body.split(' → ')[0] }))
  if (a.told?.say && !list.some((x) => x.title === a.told.title)) list.push({ ...a.told, say: bareSay(a.told.say) })
  return list.toSorted((x, y) => x.turn - y.turn)
}
// 큰일의 꼴(forms.js)마다 다른 칸. 이야기에서 보기 위에, 자세한 창에서는 맨 위에 놓인다.
const sorePips = (n) => `<i class="fl-sore" aria-hidden="true">${[0, 1, 2].map((k) => `<u${k < n ? ' class="on"' : ''}></u>`).join('')}</i>`
const soreWord = (n) => ['서운하지 않아요', '조금 서운해해요', '많이 서운해해요', '마음이 상했어요'][n]
function formBoard(l) {
  if (l.form === 'clock')
    return (
      `<p class="ff-top"><b class="ff-day${l.days <= 7 ? ' near' : ''}">${l.days ? `${l.days}일 남음` : '마지막 날'}</b> <span>${l.end}까지</span></p>` +
      `<ul class="ff-todo">${l.todo.map((t) => `<li${t.done ? ' class="on"' : ''}><u aria-hidden="true"></u><span>${t.text}${t.done ? '<span class="fp-sr"> 했음</span>' : ''}</span></li>`).join('')}</ul>`
    )
  if (l.form === 'side') return `<ul class="ff-side">${l.names.map((name, k) => `<li data-sore="${l.sore[k]}"><b>${name}</b>${sorePips(l.sore[k])}<span>${soreWord(l.sore[k])}</span></li>`).join('')}</ul>`
  return (
    `<p class="ff-top"><b>${tell(s, '{아이}이/가 스스로 푸는 힘')}</b> <i class="ff-grow" role="img" aria-label="네 칸 가운데 ${l.grow}칸">${[0, 1, 2, 3].map((k) => `<u${k < l.grow ? ' class="on"' : ''}></u>`).join('')}</i></p>` +
    `<p class="ff-say">${l.heavy ? tell(s, '지금은 {아이} 혼자서는 힘들어요. 맡기면 더 커져요.') : l.grow > 1 ? tell(s, '{아이}이/가 스스로 풀기 시작했어요.') : tell(s, '맡기면 스스로 푸는 힘이 자라고, 내가 나서면 일이 빨리 풀려요.')}</p>`
  )
}
const formRow = (l) => `<div class="fl-dig ff" data-form="${l.form}">${formBoard(l)}</div>`
// 맡겨 두던 일에 지금 나선다. 무엇을 얻고 잃는지 단추에 적는다.
function stepNow() {
  setClose()
  const r = bigForms.stepIn(s)
  if (!r) return
  save()
  sfx('page')
  render()
  modal('내가 바로 나섰다', `<div class="af"><p>${r.text}</p>${chipRow(movedChips(s, r.moved))}<p class="af-word"><b>${tell(s, '많이 잦아들었어요.' + (r.less ? ' {아이}이/가 스스로 푸는 힘은 한 칸 줄었어요.' : ''))}</b></p></div>`)
}
// 이야기가 다 끝나는 날 세기가 이 아래면 고비를 넘긴 것이다(affairs.js 의 affairWeek 와 같은 값)
const affairPass = 46
function affairSheet() {
  const a = affairNote(s, flow.counted)
  if (!a) return
  put(affairKey, true)
  document.querySelectorAll('.fl-tap').forEach((n) => n.remove())
  const e = affairOf(s),
    drift = (e.creep ?? 1) - affairCool[affairHelp(s)] + bigForms.drift(s),
    cards = [
      ['role', s.role, meRoles[s.role].name],
      // ‘이번 계절에만’ 카드를 고른 집은 그 카드 이름으로 보여 준다.
      ['dir', s.dir, (typeof onceNow === 'function' && onceNow(s)?.name) || childDirs[s.dir].name],
    ].map(([kind, key, name]) => ({ name, on: !!a.help[kind]?.includes(key) })),
    // 이 일이 가장 세게 깎는 것 셋. 친구 사이처럼 판에 안 보이는 수치도 여기서는 보인다.
    hurt = Object.entries(e.push || {})
      .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
      .slice(0, 3)
      .map(([key, n]) => `<li>${statName(s, key)} <b>${Math.round(s[key])}</b> <i>${n > 0 ? '▲' : '▼'}</i></li>`),
    told = affairTold(s),
    role = !a.helped && a.help.role?.[0],
    whose = { child: '{아이}이/가', me: '내가', couple: '우리 부부가' }[a.who]
  sfx('page')
  modal(
    a.name,
    `<div class="af" data-phase="${a.phase}"><p class="af-top">${tell(s, whose)} <b>${a.weeks}주째</b> 겪고 있는 일이에요.</p>` +
      (a.look.form === 'why' ? '' : `<h3>${bigForms.kinds[a.look.form][0]}</h3><p class="af-sub">${bigForms.kinds[a.look.form][1]}</p>${formRow(a.look)}`) +
      (a.look.can ? btn(`지금 내가 나선다 <small>${tell(s, '많이 잦아들어요. 내 체력과 {아이} 스스로 하기가 내려가요. 한 번만 할 수 있어요.')}</small>`, stepNow, 'wide af-step') : '') +
      (a.look.form === 'clock' ? `<p class="af-word"><b>${a.look.after}</b></p>` : `<h3>얼마나 심한가</h3><div class="af-bar" style="--now:${a.heat};--ok:${affairPass}" role="img" aria-label="${bigForms.wordOf(a.heat)}"><u></u><s></s></div>`) +
      (a.clues.length || a.deep
        ? `<h3>지금까지 알게 된 것</h3>` +
          (a.clues.length ? `<ul class="af-clues">${a.clues.map((t) => `<li>${t}</li>`).join('')}</ul>` : '') +
          (a.known || a.look.form !== 'why' ? '' : `<p class="af-sub">${a.clues.length ? '하나만 더 알면 왜 이렇게 됐는지 짐작할 수 있어요.' : '아직 왜 이렇게 됐는지 몰라요. ‘까닭을 알 수 있어요’라고 적힌 것을 고르면 알게 돼요.'}</p>`)
        : '') +
      (a.look.form === 'clock' ? '' : `<p class="af-word"><b>${{ hot: '지금이 제일 힘들 때예요', mid: '아직 안 끝났어요', ease: '많이 가라앉았어요' }[a.phase]}</b><span>이 일이 끝나는 날 막대가 흰 줄보다 왼쪽에 있으면 잘 넘긴 거예요.</span></p>`) +
      (hurt.length ? `<p class="af-sub">이 일 때문에 매주 나빠지는 것</p><ul class="af-hurt">${hurt.join('')}</ul>` : '') +
      (a.look.form === 'clock' ? '' : `<h3>지금 하고 있는 것</h3><ul class="af-cards">${cards.map((c) => `<li${c.on ? ' class="on"' : ''}><b>${c.name}</b><span>${c.on ? '이 일에 도움이 돼요' : '도움이 안 돼요'}</span></li>`).join('')}</ul>`) +
      (a.look.form === 'clock' ? '' : `<p class="af-drift ${drift < 0 ? 'good' : 'bad'}">${drift < 0 ? '▼ 이대로면 매주 조금씩 잦아들어요' : '▲ 이대로면 매주 조금씩 심해져요'}</p>`) +
      `<h3>할 수 있는 것</h3><p>${a.look.form === 'clock' ? '이야기에서 할 일이 끝나는 보기를 고르세요. 날이 다 가기 전에 셋을 다 해야 해요.' : a.aid} ${a.look.form === 'clock' ? '' : a.known || !a.deep ? '이야기에서 ▼ 표시가 붙은 쪽을 고르면 훨씬 빨리 나아져요.' : '왜 이렇게 됐는지 알게 되면, 이 일이 커질지 잦아들지 고르기 전에 ▲와 ▼로 보여요.'}</p>` +
      (role && view === 'flow' && s.repeatMode !== 3 && !finished(s) ? btn(`시간표에서 ‘${meRoles[role].name}’로 바꾸기`, () => seasonSheet(), 'wide') : '') +
      (told.length ? `<h3>지금까지 고른 것</h3><ol class="af-told">${told.map((x) => `<li><small>${stamp({ ...s, turn: x.turn })}</small><b>${quoted(x.say)}</b><span>${x.title}</span></li>`).join('')}</ol>` : '') +
      '</div>',
  )
}
// 내레이션. 수치가 선을 넘었을 때 무슨 뜻이고 어떻게 하면 되는지 적는다.
// 넓은 화면에서는 그림 아래쪽에 얹고, 휴대폰에서는 그림 속 얼굴을 덮으므로 일곱 칸이 있던 자리에 놓는다.
function showWhy(line) {
  if (line?.slide) panelMarks()
  const low = innerWidth <= 810,
    week = $('week')
  week.querySelector('.fl-narr')?.remove()
  $('why').innerHTML = ''
  if (!line?.why) return
  const html = `<p class="fl-narr ${line.whyTone || ''}" role="status">${quoted(line.why)}</p>`
  if (!low) return void ($('why').innerHTML = html)
  // 띠가 높아진 만큼 글 칸을 줄여 그림이 출렁이지 않게 한다. 지난 줄은 이 주에만 뺀다.
  const tall = week.offsetHeight
  week.insertAdjacentHTML('beforeend', html)
  $('book').style.setProperty('--more', week.offsetHeight - tall + 'px')
  flow.lines = flow.lines.slice(-1)
}
// 지난 줄은 통째로 흐리게 남긴다. 칸 높이는 그대로 두고, 자리가 모자라면 뒤 문장부터 뺀다.
// 남은 글이 늘 첫 문장에서 시작해 문장 끝에서 끝나야 무슨 일이었는지 읽힌다.
function fitLines() {
  const box = $('caption'),
    list = box.querySelector('.fl-lines'),
    past = list.querySelector('.past')
  // 저절로 지나간 일은 칸이 글만큼 커진다.
  if (!list.offsetHeight || list.querySelector('.fl-tale')) return
  // 이어 나온 줄은 칸이 글만큼 커진다. 들어가는지는 sceneFits 가 미리 잰다.
  if (box.classList.contains('scene') && !lying()) return
  if (box.classList.contains('asks') && !lying()) return past?.remove()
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
  // 그래도 넘치면 ‘눌러서 계속’을 ▼만 남기고, 글자를 두 번에 나눠 조금씩 줄이고, 마지막에 ‘무엇을 골랐나’ 꼬리표를 한 줄로 자른다.
  list.className = 'fl-lines'
  for (const step of ['brief', 'snug', 'tight', 'one']) if (list.offsetHeight > room) list.classList.add(step)
  // 저절로 지나간 일의 결과 글이 도로 낮아진 칸에 놓일 때가 있다. 그때는 수치와 꼬리표를 빼고 글만 둔다.
  for (const extra of ['.now .chipRow', '.now .fl-back', '.now .fl-clue']) if (list.offsetHeight > room + 6) list.querySelector(extra)?.remove()
}
// 따옴표 안의 말만 색을 달리한다.
// 닫는 따옴표 뒤에 바로 붙은 말(“싫어”라고)은 다음 줄로 떨어지지 않게 묶는다.
const quoted = (text) =>
  String(text)
    .replace(/”(?=[가-힣])/g, '”\u2060')
    .replace(/“[^”]*”/g, (q) => `<q class="fl-q">${q}</q>`)
function flowButtons() {
  const can = nudgeList(s).length > 0,
    tap = tapOn(),
    turn = turnNow(),
    names = turnNames.map((name) => `‘${name}’`),
    next = autoOn() ? (turn % 4) + 1 : (turn + 1) % 5,
    // 단추를 새로 그려도 키보드로 고른 자리는 그대로 둔다.
    at = [...$('under').querySelectorAll('.fl-bar button')].indexOf(document.activeElement)
  $('book').classList.toggle('by-tap', tap)
  $('under').innerHTML =
    '<div class="fl-bar">' +
    // 눌러서 넘길 때는 늘 서 있으므로 ‘멈춤’이 할 일이 없다. 그 자리에 ‘다음’을 둔다.
    (tap
      ? btn(icon('play', 22) + '<span>다음</span>', flowSkip, 'fl-go gold', false, '글이나 그림을 눌러도 되고, 키보드 엔터나 스페이스바를 눌러도 돼요')
      : btn(
          icon(flow.playing ? 'pause' : 'play', 22) + '<span>' + (flow.playing ? '멈춤' : '계속 가기') + '</span>',
          flowToggle,
          'fl-play' + (flow.playing ? '' : ' gold'),
          false,
          '키보드 스페이스바를 눌러도 돼요',
        )) +
    // 지금 얼마나 빠른지를 불 켜진 화살표 수로 보여 준다. 이름만 적으면 누르면 그렇게 되는 단추로 읽힌다.
    btn(
      `<i class="fl-gear" aria-hidden="true">${turnNames.slice(1).map((_, n) => `<u${n < turn ? ' class="lit"' : ''}></u>`).join('')}</i>` +
        `<span class="fl-pace"><small>넘기기</small> <b>${turnNames[turn]}</b></span>`,
      () => {
        sfx('tick')
        setTurn(next)
      },
      'speed' + turn,
      false,
      `${tap ? '지금은 눌러야 다음으로 넘어가요' : `지금은 ${names[turn]} 빠르기로 저절로 넘어가요`}. 누르면 ${names[next]}${particle(turnNames[next], '으로/로')} 바뀌어요`,
    ) +
    btn(icon('hand', 22) + '<span>내가<br>나서기</span>', nudgeSheet, can ? 'fl-can' : '', !can, can ? '한 달에 한 번 할 수 있어요' : '다음 달에 다시 할 수 있어요') +
    btn(icon('compass', 22) + '<span>시간표 바꾸기</span>', () => seasonSheet(), '', s.repeatMode === 3 || finished(s) || weekLocked(), weekLocked() ? '초5 여름부터 바꿀 수 있어요' : '') +
    '</div>' +
    fridgeDoor(s)
  $('auto-spot').innerHTML = autoChip()
  if (at >= 0) $('under').querySelectorAll('.fl-bar button')[at]?.focus({ preventScroll: true })
}
function flowToggle() {
  if (tapOn()) return flowSkip()
  flow.playing = !flow.playing
  sfx('tap')
  if (view === 'flow') flowButtons()
  flowSync()
  if (flow.playing && view === 'flow' && !flow.jobs.length) flowWait(150, runWeek)
}
function flowRoad() {
  if (typeof drawRoad === 'function' && s) drawRoad($('roadmap'), s)
}
function flowView() {
  resetView('flow', false)
  flow.since = performance.now()
  navBar()
  // 저절로 넘길 때의 빠르기를 고른 적이 없는 사람은 ‘보통’으로 시작한다. 첫 세 달을 ‘천천히’로 두었더니 처음부터 지루했다.
  const kept = read('kipsi-speed', null)
  flow.speed = [0, 1, 2, 3].includes(kept) ? kept : 1
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  flowRoad()
  runScene({ ...nightScene(s.board.map((key, day) => ({ day, key, out: null }))) , run: 'walk' })
  const opened = flow.seed !== s.seed
  if (opened) Object.assign(flow, { seed: s.seed, hush: 0, yearShown: -1 })
  // 이야기를 닫고 돌아오면 아까 읽은 글은 치운다. 아직 안 읽은 글은 showUnsaid 가 다시 보여 준다.
  flow.lines = []
  const first = !s.history.length && s.week === 0 && flow.hush < 1,
    tap = tapOn()
  if (!first && !(opened && s.history.length)) quietLine()
  else drawLines(
    // 이어 키우거나 다시 키우는 사람은 넘기는 법을 이미 안다. 그 집의 첫 줄을 적는다(relay.js).
    first && roundOf(s) > 1
      ? relay.opening(s)
      : first
      ? tap
        ? '이제 날짜가 지나가요. 별일 없는 주는 알아서 넘어가고, 글이 나오면 멈춰요. 다 읽고 글이나 그림을 누르세요.'
        : '날짜는 저절로 흘러요. 일이 생기면 알아서 멈춰요. 글을 누르면 바로 다음으로 넘어가요.'
      : `${stamp(s)} ${weekNames[s.week]}부터 이어서 가요.`,
  )
  flowButtons()
  buzzbox.spot()
  if (typeof vowCard !== 'undefined') vowCard.spot()
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  tune(seasonTune(s))
  flow.hush++
  flowSync()
  const item = current(s)
  // 보다 만 성적표나 명세서가 있으면 그것부터 마저 보여 준다.
  const go = () => showUnsaid(() => showSlips(item ? () => arrive(item) : runWeek))
  if (first && tap && !item) flowPause(1500, go)
  else flowWait(first ? 1500 : s.unsaid ? 60 : 240 * pace() + 60, go)
}
// 종이나 글 하나가 잘못돼도 날짜는 이어서 흐른다.
function safely(work) {
  try {
    work()
  } catch (error) {
    console.error(error)
  }
}
// 받아 둔 종이를 한 장씩 보여 준다. 다 본 종이만 치운다. 읽다가 창을 닫으면 그 종이부터 다시 나온다.
function showSlips(then) {
  const slip = s.papers?.[0]
  if (!slip) return then()
  // 점수 다섯 칸에 한마디까지 있으면 읽을 틈을 더 준다.
  const words = String(slip.line || slip.text || '').length,
    base = { month: slip.small ? 1200 : 3000, height: 1300 }[slip.kind] || 1200 + (slip.kind === 'month' ? 0 : slip.rows?.length || 0) * 190,
    // 휴대폰에서는 점수를 받아 든 얼굴이 먼저 보이고 종이가 올라온다.
    late = slip.mood && innerWidth <= 810 ? (tapOn() ? 700 : 1100) : 0,
    stay = (base + words * 110) * reading() + late,
    next = () => {
      dropSlip(slip)
      showSlips(then)
    }
  safely(() => showSlip(slip, stay))
  // 글 없이 종이만 온 때에는 달력 자리에 무엇인지 적고 ‘눌러서 계속’을 붙인다.
  if (tapOn() && !slip.small && $('caption').classList.contains('idle')) {
    flow.lines = []
    drawLines({ month: '한 달 동안 들어온 돈과 나간 돈이에요.', exam: '시험 점수가 나왔어요.', report: '성적표를 받아 왔어요.', height: tell(s, '벽에 {아이} 키를 표시했어요.'), vow: '냉장고에 붙인 다짐이에요.' }[slip.kind] || '쪽지를 읽어 보세요.')
  }
  // 한 줄짜리 가계부는 눌러서 넘길 때도 따로 누르게 하지 않는다.
  if (slip.small && tapOn()) flowWait(1500, next)
  else flowPause(stay, next, { ready: 450 + late, hold: 350 })
}
// 다 읽은 줄을 치운다.
function dropLine() {
  if (!s.unsaid) return
  s.unsaid.lines.shift()
  if (!s.unsaid.lines.length) s.unsaid = null
  save()
}
// ── 한 장면 ──
// 눌러서 넘길 때는 줄마다 누르지 않는다. 같은 장면의 줄이 차례로 나오고, 다 나오면 서서 기다린다. 한 번 누르면 다음 장면이다.
// 내레이션이나 도장이 붙은 줄과 물어볼 수 있는 줄은 혼자 놓는다.
const loneLine = (l) => !!(l.why || l.what || l.grew || l.gift || l.nature || l.thing || l.sign)
// 큰일이 어떻게 되어 가는지는 여느 줄과 한 장에 섞지 않는다. 저절로 지나간 큰일의 두 줄(tale)만 저희끼리 붙는다.
const bigLine = (l) => !!l.affair || l.act === 'affair' || l.tale != null
// lead 는 도장이나 덧말이 붙은 줄이 앞에 서고 그 밑에 모아 둔 줄이 붙는 장이다(runWeeks).
const apartLines = (a, b) => (loneLine(a) && !a.lead) || loneLine(b) || bigLine(a) !== bigLine(b)
// 한 장에 모은 줄의 제목. ‘4월에 있었던 일’, 달을 넘겼으면 ‘4월과 5월에 있었던 일’
function headingOf(lines) {
  if (lines.length < 2 || bigLine(lines[0]) || lines.some((l) => !l.label)) return ''
  const row = lines.toSorted((a, b) => (a.at ?? 0) - (b.at ?? 0)),
    [from, to] = [row[0], row.at(-1)].map((l) => l.label.split(' ').at(-3))
  if (from === to) return `${from}에 있었던 일`
  return (parseInt(to) - parseInt(from) + 12) % 12 === 1 ? `${from}과 ${to}에 있었던 일` : `${from}부터 ${to}까지 있었던 일`
}
// 이어 붙인 줄까지 글 칸에 다 들어오나. 휴대폰에서는 그림도 얼굴이 크게 보일 만큼 남아야 한다.
function sceneFits() {
  const box = $('caption'),
    list = box.querySelector('.fl-lines')
  if (lying()) return list.offsetHeight <= box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom) - 5 && !/snug|tight|one/.test(list.className)
  return passFits() && document.querySelector('.frame').offsetHeight >= (handset() && flow.heading ? 100 : handset() ? Math.min(124, innerHeight * 0.2) : innerHeight * 0.27)
}
function joins(was, line) {
  if (apartLines(was, line)) return false
  const kept = flow.lines
  flow.lines = [...kept, { ...line, with: true }]
  drawLines()
  const ok = sceneFits()
  flow.lines = kept
  drawLines('', true)
  flowFits()
  return ok
}
// out 은 마지막 줄까지 다 나왔을 때 한 번 부른다. slip 을 주면 마지막 줄을 읽는 동안 그 종이가 그림 위에 같이 뜬다.
function playScene(lines, done, { out, slip } = {}) {
  let at = 0
  const show = (joined) => {
      const line = lines[at++]
      if (line.label) $('time').textContent = line.label
      safely(() => showLine({ ...line, with: joined }))
    },
    next = () => at < lines.length && joins(lines[at - 1], lines[at])
  const page = () => {
    const from = at,
      end = lines.findIndex((l, i) => i > at && apartLines(lines[i - 1], l))
    flow.heading = headingOf(lines.slice(at, end < 0 ? lines.length : end))
    show(false)
    const later = (ms, work) => {
      const job = flowWait(ms, () => {
        flow.scene = null
        work()
      })
      // 기다리는 동안 누르면 남은 것이 한꺼번에 나온다.
      flow.scene = () => {
        clearTimeout(job.id)
        flow.jobs = flow.jobs.filter((j) => j !== job)
        flow.scene = null
        while (next()) show(true)
        stand()
      }
    }
    const stand = () => {
      if (at === lines.length && slip) {
        const paper = slip
        slip = null
        // 줄부터 읽고 나서 종이가 뜬다. 누르면 바로 뜬다.
        const lay = () => {
          safely(() => showSlip(paper, 0))
          stand()
        }
        later(900 + Math.min(1500, lines[at - 1].text.length * 22), lay)
        flow.scene = () => {
          flow.jobs.forEach((j) => !j.quiet && clearTimeout(j.id))
          flow.jobs = flow.jobs.filter((j) => j.quiet)
          flow.scene = null
          lay()
        }
        return
      }
      flow.scene = null
      if (at === lines.length) out?.()
      flowPause(1700, () => {
        for (let i = from; i < at; i++) dropLine()
        // 지나간 주의 조짐에는 더 물어볼 수 없다.
        flow.lines.forEach((l) => delete l.sign)
        // 한 장에 다 못 들어온 작은 줄 때문에 한 번 더 누르게 하지 않는다. 다음 장에 싣는다.
        const rest = lines.slice(at)
        if (at < lines.length && early(s) && !slip && rest.every((l) => l.at != null && canWait(l))) {
          s.pile = [...(s.pile || []), ...rest]
          rest.forEach(dropLine)
          at = lines.length
          save()
        }
        at < lines.length ? page() : done()
      }, { hold: 250 })
    }
    const more = () => {
      if (!next()) return stand()
      later((flow.heading && early(s) ? 420 : 650) + Math.min(900, lines[at - 1].text.length * (early(s) ? 9 : 14)), () => {
        show(true)
        more()
      })
    }
    more()
  }
  page()
}
// 읽다가 창을 닫았거나 다른 화면에 다녀왔으면 남은 줄부터 마저 보여 준다.
function showUnsaid(then) {
  const line = s.unsaid?.lines[0]
  if (!line) return then()
  const letters = line.text.length + (line.what?.length || 0) + (line.back ? 12 : 0) + (line.why?.length || 0),
    span = weekSpan([line], letters)
  if (flow.lines.at(-1)?.text === line.text) flow.lines.pop()
  $('time').textContent = line.label || s.unsaid.label
  if (tapOn()) return playScene([...s.unsaid.lines], then)
  safely(() => showLine({ ...line, span: span / 1000 }))
  flowPause(span, () => {
    dropLine()
    showUnsaid(then)
  })
}
function dropSlip(slip) {
  s.papers = s.papers.filter((p) => p !== slip)
  save()
}
// 한 줄짜리 가계부는 마지막 글 옆에 같이 띄운다. 글이 넘어가면 함께 치운다. 저절로 넘기기만 켠 사람에게는 글 다음에 따로 보여 준다.
function pinSmall(ms) {
  const slip = (tapOn() || autoOn()) && !$('stamp').firstElementChild && s.papers?.find((p) => p.small)
  if (slip) flowWait(ms, () => safely(() => showSlip(slip, 0)), true)
  return slip
}
// 규칙을 처음 알려 주는 내레이션. 내리막에 처음 들어서거나 바닥까지 간 주, 큰일의 첫 주, 위험한 선을 넘은 주다.
const teaches = (l) => !!l.why && l.act !== 'cling' && (!l.slide || (['start', 'held', 'deep'].includes(l.slide.kind) && l.slide.n === 1))
// 한 주가 흐르는 시간. 내레이션이 붙은 주에는 본문과 내레이션을 이어서 읽는 시간만 준다.
function weekSpan(lines, letters) {
  // 글이 없는 주는 스치듯 지나간다. 초등학교와 중학교는 더 짧다.
  if (!lines.length) return (stage(s) < 2 ? 280 : 620) * pace()
  const whys = sum(lines.map((l) => l.why?.length || 0))
  // 글자 수만큼 읽을 시간을 주고, 글이 바뀐 것을 알아채는 틈만 조금 붙인다.
  if (!whys) return Math.max(1700, Math.min(9000, 350 + letters * 80)) * dwell()
  // 빠르게 볼 때도 처음 듣는 규칙은 읽을 수 있게 덜 줄인다.
  const first = lines.some(teaches),
    by = (dwell() * 1.5 * (letters - whys) + reading() * 2.6 * whys) / letters
  return (600 + letters * (first ? 52 : 46)) * (first ? Math.max(by, 0.75 * autoHurry(0.6)) : by)
}
// 한 달을 닫은 주의 종이. 처음 한 달, 처음 모자란 달, 지난달과 많이 달라진 달에만 큰 가계부를 편다. 나머지는 한 줄이면 된다.
function papersOf(beat) {
  const slips = [...beat.slips]
  if (beat.month) {
    const net = beat.month.net,
      last = s.flags.lastNet,
      sinks = s.현금 < 0 && !s.flags.sunkOnce,
      wide = sinks || last == null || (Math.abs(net - last) >= 100 && !(tapOn() && early(s)))
    slips.push({ kind: 'month', ...beat.month, small: !wide || slips.length > 0 })
    s.flags.lastNet = net
    if (sinks) {
      s.flags.sunkOnce = true
      slips.push({ kind: 'note', title: '통장이 마이너스가 됐다', text: tell(s, redSteps(s)[0][1]) + ' 더 내려가면 어떻게 되는지는 수첩의 ‘우리 집’에 적혀 있어요.' })
    }
  }
  // 두 번째 아이를 키우는 집에서는 한 해에 한두 번 첫째의 일기를 찾는다.
  const diary = typeof recall === 'undefined' ? null : recall.find(s, beat)
  if (diary) slips.push(diary)
  if (beat.month?.cut?.length && !s.due.some((d) => d.id === 'h-limit'))
    slips.push({ kind: 'note', title: '마이너스 통장이 한도까지 찼다', text: '이번 달부터 못 다녀요: ' + (s.flags.cutNames || '학원') })
  return slips
}
// 초등과 중학교에서는 작은 줄 한둘 때문에 멈추지 않는다. 적어 두었다가(s.pile) 세 줄이 되거나 두 달쯤 지나면 한 장에 보인다.
// 곧 올 이야기에 쓸 단서는 미루지 않는다. 그사이 큰일이나 무거운 일이 생겼으면 버린다. 큰일이 난 집에서 지난달 우스운 얘기를 하지 않는다.
const canWait = (l) => !l.lead && !loneLine(l) && !bigLine(l) && !l.clue
const airOf = () => (s.affair?.id || s.omen?.id || '') + (s.hush > 0 ? '!' : '')
function takePile() {
  const air = airOf(),
    list = (s.pile || []).filter((l) => weekNo(s) - l.at < 10 && (!air || l.air === air))
  s.pile = null
  // ‘이번 달은 아직’ 같은 덧말은 달이 바뀌면 맞지 않는다.
  for (const l of list) if (Math.floor(l.at / 4) !== s.turn) delete l.note
  return list
}
// 별일 없는 주는 한꺼번에 지난다. 작은 줄은 초등과 중학교에서 세 줄, 고등학교에서 두 줄까지 한 장에 모은다.
// 고를 일, 종이, 시험, 내레이션이나 조짐이나 큰일의 줄, 해가 바뀌는 달에서는 멈춘다.
function runWeeks() {
  const tick = () => {
    const at = weekNo(s),
      air = airOf(),
      beat = weekTick(s)
    beat.lines.forEach((l) => Object.assign(l, { label: beat.label, week: beat.label.split(' ').slice(-2).join(' '), at, air }))
    // 초등과 중학교에서는 잘되고 있다는 덧말이나 부탁이 얼마나 찼는지 때문에 따로 한 장을 쓰지 않는다. 나쁜 소식은 그대로 혼자 놓인다.
    if (tapOn() && early(s))
      for (const l of beat.lines)
        if (l.why && !l.slide && !bigLine(l) && (l.act === 'ask' || l.whyTone === 'good')) {
          if (l.act === 'ask') l.note = l.why
          delete l.why
          delete l.whyTone
        }
    beat.slips = Object.assign(papersOf(beat), { marks: beat.slips.marks })
    beat.trail = [beat.label]
    return beat
  }
  if (!tapOn()) return tick()
  const young = early(s),
    most = young ? 3 : 2,
    room = young ? 215 : 190,
    held = takePile(),
    beat = tick(),
    size = () => sum(beat.lines.map((l) => l.text.length))
  beat.lines.unshift(...held)
  // 모은 지 두 달이 다 됐으면 두 줄이어도 보인다.
  const old = () => beat.lines.length > 1 && weekNo(s) - beat.lines[0].at > 7
  const stops = () =>
    current(s) || s.end || beat.slips.some((p) => !p.small) || beat.slips.marks || beat.story ||
    (beat.month && s.turn % 12 === 0) ||
    beat.lines.length >= most || size() > room * 0.75 ||
    beat.lines.some((l) => loneLine(l) || bigLine(l)) ||
    // 고등학교의 줄은 달을 넘겨 묶지 않는다.
    (beat.lines.length && (young ? old() : beat.month))
  for (let left = 30; left > 0 && !stops(); left--) {
    const more = tick(),
      moved = [...beat.moved, ...more.moved].reduce((all, [k, n]) => ({ ...all, [k]: (all[k] || 0) + n }), {})
    // 달을 여러 번 넘겼으면 작은 가계부는 마지막 것만 남긴다.
    const slips = [...(more.month ? beat.slips.filter((p) => !p.small) : beat.slips), ...more.slips]
    Object.assign(beat, more, {
      lines: [...beat.lines, ...more.lines],
      moved: Object.entries(moved),
      slips: Object.assign(slips, { marks: more.slips.marks }),
      closed: beat.closed || beat.month,
      buzz: more.buzz || beat.buzz,
      trail: [...beat.trail, more.label],
    })
  }
  // 도장이나 덧말이 붙은 줄은 어차피 한 번 눌러야 한다. 그 줄을 앞에 세우고 모아 둔 줄을 밑에 붙여 한 번에 넘긴다.
  if (young) {
    const lead = beat.lines.find((l) => loneLine(l) && !bigLine(l) && !l.sign && !l.what)
    if (lead && beat.lines.length > 1 && !beat.lines.some((l) => l !== lead && !canWait(l))) {
      lead.lead = true
      if (lead.why) {
        lead.note = lead.why
        delete lead.why
      }
      beat.lines = [lead, ...beat.lines.filter((l) => l !== lead)]
    }
  }
  // 종이가 뜨는 때는 어차피 한 번 누르므로 모은 줄도 그 장에 같이 보인다.
  if (young && !beat.slips.some((p) => !p.small) && !beat.lines[0]?.lead) {
    const small = beat.lines.filter(canWait),
      rest = beat.lines.filter((l) => !canWait(l))
    if (small.length < 3 && !old() && !rest.some((l) => l.clue)) {
      s.pile = small
      beat.lines = rest
    }
  }
  // 글이 없는 주에는 한 줄짜리 가계부도 띄우지 않는다. 통장은 가족 판에 늘 보인다.
  if (!beat.lines.length) beat.slips = Object.assign(beat.slips.filter((p) => !p.small), { marks: beat.slips.marks })
  return beat
}
function runWeek() {
  if (view !== 'flow') return
  // ‘큰일만 보기’는 다음 큰일이 있는 날로 바로 간다.
  if (autoRush(true)) return
  const low = !!$('week').querySelector('.fl-pass, .fl-narr')
  $('week').innerHTML = weekStrip(s.board)
  $('stamp').innerHTML = ''
  showWhy(null)
  // 저절로 지나간 일이나 내레이션 다음에는 글 칸이 도로 낮아진다. 새 칸에 다시 맞춘다.
  if (low) {
    if (tapOn()) quietLine()
    else drawLines()
    if (handset()) fitStage()
  }
  const had = skills.map((k) => Math.round(s[k])),
    beat = runWeeks(),
    // 과목 실력은 한 주에 1점도 안 오른다. 숫자가 바뀐 주를 놓치지 않고 알려야 아이가 자라는 게 보인다.
    rose = skills.map((k, i) => [k, Math.round(s[k]) - had[i]]).filter(([, n]) => n > 0)
  if (autoOn() && flow.speed) beat.lines = beat.lines.filter(autoLine)
  save()
  $('time').textContent = beat.lines[0]?.label || beat.label
  drawAffair(true)
  buzzbox.arrive(beat.buzz)
  const size = (l) => l.text.length + (l.back ? 12 : 0) + (l.why?.length || 0),
    letters = sum(beat.lines.map(size)),
    span = weekSpan(beat.lines, letters),
    // 두 줄이면 첫 줄의 길이만큼 기다렸다가 둘째 줄을 띄운다.
    turnAt = beat.lines.length > 1 ? limit((size(beat.lines[0]) + 8) / (letters + 16), 0.34, 0.68) : 0.5
  const { slips } = beat
  // 날짜는 아직 지난달 넷째 주다. 가계부를 다 볼 때까지 위의 길도 지난달에 서 있는다.
  flow.closing = beat.month ? s.turn : null
  s.papers = [...slips, ...(s.papers || [])]
  // 날짜는 벌써 넘어갔다. 아직 안 읽은 줄을 적어 두어야 창을 닫았다 열어도 그 줄부터 나온다.
  s.unsaid = beat.lines.length ? { label: beat.label, lines: [...beat.lines] } : null
  save()
  // 눌러서 넘길 때 요일 도장은 글을 읽는 동안 1초 남짓에 다 찍힌다. 글도 종이도 없는 주는 서지 않고 달력만 넘어간다(glide).
  const tap = tapOn(),
    { lines } = beat,
    // 자동으로 볼 때는 글 없는 주에 가계부가 뜨면 그 숫자를 볼 틈을 준다.
    wait = span + (!tap && autoOn() && !lines.length && slips.length === 1 && slips[0].small ? 700 * pace() : 0),
    run = !tap ? wait : lines.length ? 1350 : 600,
    // 종이는 글이 끝나기 조금 앞서 뜬다.
    ends = slips.length ? 0.94 : 1
  beat.nights.forEach((n) => flowWait(run * (0.05 + n.day * 0.12), () => stampNight(n), true))
  // 오른 과목은 그림 위에 뜨고, 그 숫자는 가족 판에서 넘어간다.
  flowWait(run * 0.56, () => showRise(rose), true)
  // 한 주의 셈은 티 나게 움직인 것만 띄운다.
  flowWait(run * 0.82, () => {
    const big = beat.moved.filter(([k, d]) => k !== '현금' && !skills.includes(k) && Math.abs(d) >= 2.5).slice(0, 3)
    if (typeof panelMoved === 'function') panelMoved(big)
    fridgeRefresh()
  }, true)
  // 다 읽은 줄 다음에는 다음 줄, 그다음에는 종이, 다 보면 다음 주로 간다.
  const leave = (small) => () => {
    if (small) dropSlip(small)
    showSlips(() => endWeek(beat))
  }
  const tale = (i) => {
    const last = i === lines.length - 1,
      from = i ? turnAt : 0.02,
      to = last ? ends : turnAt
    safely(() => showLine({ ...lines[i], span: (span / 1000) * (lines.length < 2 ? 1 : i ? 1 - turnAt : turnAt) }))
    const next = last ? leave(pinSmall(500)) : () => tale(i + 1)
    flowPause(span * (to - from), () => {
      dropLine()
      flow.lines.forEach((l) => delete l.sign)
      next()
    })
  }
  // 글이 있는 주까지 오는 동안의 빈 주는 달력으로 넘긴다.
  const reach = (fn) => (beat.trail.length > 1 ? glide(beat.trail, fn) : flowWait(30, fn))
  if (lines.length && tap)
    return void reach(() => {
      let pinned = null
      // 성적표처럼 확인할 종이는 마지막 줄과 같이 띄워 한 번에 넘긴다.
      const big = slips.length && !slips[0].small && (['exam', 'report', 'height', 'month'].includes(slips[0].kind) || (early(s) && slips[0].kind === 'note' && !slips[0].diary)) ? slips[0] : null
      const done = () => {
        // 요일 위의 표시가 처음 찍힌 주에는 그 주의 글을 다 읽자마자 표시 읽는 법을 적는다.
        const mark = !slips.length && !read(lessonKey, 0) ? weekLesson(beat) : ''
        if (!mark) return leave(pinned)()
        flow.lines = []
        drawLines(mark)
        flowPause(400, leave(pinned))
      }
      playScene(lines, done, { slip: big, out: () => (pinned = big || pinSmall(500)) })
    })
  if (lines.length) return void flowWait(span * 0.02, () => tale(0))
  const scene = nightScene(beat.nights)
  runScene({ ...scene, run: scene.act, span: run / 1000 })
  // 새 글이 없는 주. 처음 두 번은 그 자리에 화면 보는 법을 적는다.
  const lesson = tap && !slips.length && !autoOn() ? weekLesson(beat) : ''
  if (lesson) {
    flow.lines = []
    drawLines(lesson)
    return flowPause(run, leave(pinSmall(120)))
  }
  if (tap) return glide(beat.trail, leave(null))
  quietLine(beat.label)
  flowWait(wait * ends, leave(pinSmall(120)))
}
function showSlip(slip, stay) {
  const make = {
    month: typeof monthSlip === 'function' && monthSlip,
    exam: typeof examSlip === 'function' && examSlip,
    report: typeof examSlip === 'function' && examSlip,
    note: slip.diary && typeof recall !== 'undefined' ? recall.slip : typeof noteSlip === 'function' && noteSlip,
    height: typeof heightSlip === 'function' && heightSlip,
    vow: typeof vowCard !== 'undefined' && vowCard.slip,
  }[slip.kind]
  if (!make) return
  riseOff()
  // 넓은 화면에서는 종이와 내레이션이 같은 자리에 놓인다. 글과 같이 뜨는 작은 가계부는 위쪽으로 비켜 간다.
  if (innerWidth > 810 && !(slip.small && !stay)) showWhy(null)
  // 점수를 받아 든 얼굴이 종이 뒤에 보인다.
  if (slip.mood) runScene({ place: 'living', who: 'child', face: slip.mood, run: 'rest' })
  $('stamp').innerHTML = `<div class="fl-slip${slip.mood ? ' face' : ''}${slip.small ? ' small' : ''}${tapOn() || !stay ? ' stay' : ''}" style="--stay:${stay - (slip.mood && innerWidth <= 810 ? 1100 : 0)}ms">${make(slip)}</div>`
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
  const there = $('stamp').firstElementChild
  if (!there || (there.matches('.small.stay') && !document.querySelector('.frame .fl-narr'))) {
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
  flow.closing = null
  const next = () => {
    const item = current(s)
    if (item) return arrive(item)
    if (typeof panelRefresh === 'function') panelRefresh()
    if (beat.month || beat.closed) {
      flowButtons()
      flowRoad()
      tune(seasonTune(s))
    }
    runWeek()
  }
  $('stamp').innerHTML = ''
  if (beat.month && typeof yearTurn !== 'undefined' && yearTurn.door(s, next)) return
  if (beat.month && s.turn % 12 === 0 && flow.yearShown !== s.turn && typeof yearCard === 'function') {
    flow.yearShown = s.turn
    $('time').textContent = stamp(s) + ' ' + weekNames[0]
    flowRoad()
    $('stamp').innerHTML = '<div class="fl-year">' + yearCard(s) + '</div>'
    sfx('schoolbell')
    return flowPause(1600 * Math.max(0.5, pace()), next, { ready: 450, hold: 350 })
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
  grandpa: '할아버지가 부르신다',
  grandpaMe: '할아버지가 부르신다',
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
  if ($('caption').classList.contains('idle')) quietLine()
  // 작은 일은 부르지 않는다. 흐르던 자리에서 그대로 한 장면이 된다.
  if (passNow(item)) return passing(item)
  flow.small = weekNo(s)
  // 알림이 내레이션 밑에 깔리지 않게 먼저 비운다.
  showWhy(null)
  $('stamp').innerHTML = `<div class="fl-alarm${e?.crisis || e?.big ? ' hot' : ''}">${icon(pic, 34)}<b>${text}</b></div>`
  sfx(noise)
  if (typeof Sound !== 'undefined') Sound.duck(900)
  flowWait(Math.max(380 * autoHurry(0.6), (autoOn() ? 320 : 700) * pace()), () => {
    // 넘기던 손이 막 뜬 화면의 ‘확인’이나 보기까지 누르지 않게 여기서부터 다시 센다.
    flow.skipped = performance.now()
    render()
  })
}

// 멈춰 선 순간: 이야기 하나
function revealed(html, speed = 30, rest = 90) {
  // 낱말마다 조금씩 늦게 나타난다. 글은 처음부터 다 들어 있어 화면 읽기에도 온전하다.
  let at = 0
  const out = html.replace(/<[^>]+>|[^<\s]+/g, (w) => {
    if (w[0] === '<') return w
    const span = `<span class="w" style="--d:${Math.round(at)}ms">${w}</span>`
    at += w.length * speed + (/[.!?…”]$/.test(w) ? rest : 0)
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
const likeMood = (p) => (!p.like ? null : p.stale ? ['heart', '요즘은 시들해한다', 'dim'] : p.like < 0 && p.bond > 0 ? likeFace[0] : p.like > 0 && p.bond < 0 ? null : likeFace[p.like])
const monthWords = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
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
// 수치가 움직이는 것을 화살표와 숫자 대신 말로 적는다. [오를 때, 내릴 때, 올랐을 때, 내렸을 때] # 자리에 ‘조금’이나 ‘많이’가 들어간다.
const moveTalk = {
  신뢰: ['{아이}과/와 # 가까워져요', '{아이}과/와 # 서먹해져요', '{아이}과/와 # 가까워졌어요', '{아이}과/와 # 서먹해졌어요'],
  다른신뢰: ['{아이}이/가 {짝}과/와 # 가까워져요', '{아이}이/가 {짝}과/와 # 서먹해져요', '{아이}이/가 {짝}과/와 # 가까워졌어요', '{아이}이/가 {짝}과/와 # 서먹해졌어요'],
  부부: ['우리 부부가 # 가까워져요', '우리 부부가 # 서먹해져요', '우리 부부가 # 가까워졌어요', '우리 부부가 # 서먹해졌어요'],
  스트레스: ['{아이} 스트레스가 # 쌓여요', '{아이} 스트레스가 # 풀려요', '{아이} 스트레스가 # 쌓였어요', '{아이} 스트레스가 # 풀렸어요'],
  피로: ['{아이}이/가 # 피곤해져요', '{아이} 피로가 # 풀려요', '{아이}이/가 # 피곤해졌어요', '{아이} 피로가 # 풀렸어요'],
  예민: ['내 짜증이 # 늘어요', '내 짜증이 # 가라앉아요', '내 짜증이 # 늘었어요', '내 짜증이 # 가라앉았어요'],
  열정: ['{아이} 의욕이 # 올라요', '{아이} 의욕이 # 떨어져요', '{아이} 의욕이 # 올랐어요', '{아이} 의욕이 # 떨어졌어요'],
  성실: ['{아이}이/가 # 꾸준해져요', '{아이} 꾸준함이 # 줄어요', '{아이}이/가 # 꾸준해졌어요', '{아이} 꾸준함이 # 줄었어요'],
  집중: ['{아이} 집중력이 # 좋아져요', '{아이} 집중력이 # 떨어져요', '{아이} 집중력이 # 좋아졌어요', '{아이} 집중력이 # 떨어졌어요'],
  자율: ['{아이}이/가 스스로 하는 일이 # 늘어요', '{아이}이/가 스스로 하는 일이 # 줄어요', '{아이}이/가 스스로 하는 일이 # 늘었어요', '{아이}이/가 스스로 하는 일이 # 줄었어요'],
  친구: ['{아이}이/가 친구들과 # 가까워져요', '{아이}이/가 친구들과 # 멀어져요', '{아이}이/가 친구들과 # 가까워졌어요', '{아이}이/가 친구들과 # 멀어졌어요'],
  체력: ['내 체력이 # 돌아와요', '내가 # 지쳐요', '내 체력이 # 돌아왔어요', '내가 # 지쳤어요'],
  배우자: ['{짝} 체력이 # 돌아와요', '{짝}이/가 # 지쳐요', '{짝} 체력이 # 돌아왔어요', '{짝}이/가 # 지쳤어요'],
  정보: ['입시 정보가 # 늘어요', '입시 정보가 # 줄어요', '입시 정보가 # 늘었어요', '입시 정보가 # 줄었어요'],
  행운: ['수능 날 운이 # 좋아져요', '수능 날 운이 # 나빠져요', '수능 날 운이 # 좋아졌어요', '수능 날 운이 # 나빠졌어요'],
}
function moveWords(c, past = false) {
  const at = (past ? 2 : 0) + (c.n > 0 ? 0 : 1),
    won = Math.abs(Math.round(c.n)).toLocaleString('ko-KR') + '만 원'
  if (c.key === '현금') return won + [' 생겨요', ' 들어요', ' 생겼어요', ' 썼어요'][at]
  if (c.key === '대학통장') return [`대학 통장에 ${won} 넣어요`, `대학 통장에서 ${won} 빠져요`, `대학 통장에 ${won} 넣었어요`, `대학 통장에서 ${won} 빠졌어요`][at]
  const row =
    moveTalk[c.key] ||
    (interestNames.includes(c.key)
      ? ['늘어요', '줄어요', '늘었어요', '줄었어요'].map((end) => `{아이}이/가 ${c.key} 쪽에 관심이 # ${end}`)
      : ['늘어요', '떨어져요', '늘었어요', '떨어졌어요'].map((end) => `${c.label} 실력이 # ${end}`))
  return tell(s, row[at].replace('# ', ['', '조금 ', '', '많이 '][c.level]))
}
// 부모가 고르기 전에 아는 것. 우리 집 돈, 내 몸, 부부 사이다. 아이 마음은 아이를 알아낸 만큼만 적는다.
const plainToMe = ['현금', '대학통장', '체력', '예민', '부부', '배우자', '정보']
// 큰일과 고비에서는 아이가 어떻게 받아들일지를 보기에 적지 않는다. 수첩에 적힌 아이의 버릇을 보고 플레이어가 짐작한다(noteLine).
// 드는 돈, 내 체력, 되돌릴 수 없는 것은 그대로 적는다.
const openChips = (p) => (p.heavy ? (p.chips || []).filter((c) => plainToMe.includes(c.key)) : p.chips)
// 보기에는 글이 먼저다. 부모가 아는 것 하나와, 아이가 좋아할지 싫어할지 하나만 말로 붙는다.
// 큰일이나 큰돈, 원서처럼 되돌리기 어려운 이야기(p.heavy)에서는 가장 크게 얻는 것과 잃는 것을 말로 적는다.
// 나머지와 수치는 보기 밑의 ‘자세히’를 누르면 다 보인다.
const penOf = document.createElement('canvas').getContext('2d')
function markWide(html) {
  const icons = (html.match(/<(svg|canvas|img|u aria|i class="icon|span class="icon)/g) || []).length
  penOf.font = '400 12.5px Gal, sans-serif'
  return penOf.measureText(html.replace(/<span class="fp-sr">[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '')).width * 1.04 + icons * 20
}
const promiseWords = (p) => `${monthWords[p.rule]} 달 동안 지킬 약속${p.ruleWon ? `, 달마다 ${p.ruleWon}만 원` : ''}`
// 별 붙인 통장 부탁이 이 돈으로 어그러질 때.
const slipTag = ({ row }) => `<span class="fl-tag warn">이번 달 ${row.key === 'even' ? '적자' : '마이너스'}</span>`
function topMarks(p) {
  if (p.why) return { html: '', hid: false }
  const marks = marksOf(p).filter((m) => !p.same?.includes(m.k)),
    top = (list) => list.toSorted((a, b) => b.w - a.w)[0],
    get = top(marks.filter((m) => m.get)),
    cost = top(marks.filter((m) => !m.get)),
    mine = marks.filter((m) => m.mine),
    kid = marks.find((m) => m.kid),
    shown = (p.heavy ? (cost?.w >= 90 ? [cost, get] : [get, cost]) : [kid, top(mine.filter((m) => !m.get)) || top(mine)]).filter(Boolean),
    draw = (brief) => shown.map((m) => (brief ? m.brief : m.full)).join(''),
    room = (lying() ? innerWidth * 0.5 : Math.min(innerWidth, 600)) - 74 - (innerWidth > 390 ? 6 : 0),
    fits = (v) => markWide(v) + 10 <= room,
    html = fits(draw()) ? draw() : draw(true)
  return { html, two: !fits(html), hid: !!openChips(p)?.length || marks.length > shown.length || !!p.unsure || !!p.rule || (!!p.like && !p.heavy) }
}
// 한 이야기의 보기들을 견줘서, 어느 보기에나 똑같이 붙는 말은 뺀다. 고르는 데 도움이 안 된다.
function weighPicks(picks, heavy) {
  const open = picks.filter((p) => !p.why && !p.dare)
  for (const p of picks) p.heavy = heavy
  if (open.length < 2) return
  // 마음은 보기마다 말이 붙었을 때만 견준다. 하나라도 말이 없으면 그것도 고르는 데 도움이 된다.
  const all = open.map((p) => marksOf(p).map((m) => m.k)),
    same = all[0].filter((k) => all.every((list) => list.includes(k)))
  for (const p of open) p.same = same
}
// 되돌리기 어려운 이야기. 큰일, 고비, 큰돈, 학교나 원서가 바뀌는 보기가 있을 때다.
const hardPick = (v) => v.big || (v.crisis && !v.warm) || !!v.dig || !!v.look || v.picks.some((p) => p.high || p.safe || (p.heat && p.heatShown) || p.chips.some((c) => moneyKeys.includes(c.key) && Math.abs(c.n) >= 100))
// 한 보기에 붙일 수 있는 말을 모두 모은다. mine 은 부모가 고르기 전에 아는 것, kid 는 아이가 어떻게 받아들일지다.
function marksOf(p) {
  let mood = likeMood(p)
  const tag = (cls, body) => `<span class="fl-tag ${cls}">${body}</span>`,
    list = [],
    gets = true,
    costs = false,
    // 아이 얘기만 빼고는 다 부모가 고르기 전에 아는 것이다.
    add = (get, w, full, brief = full, more = { mine: true }) => full && list.push({ get, w, full, brief, k: bareText(full), ...more }),
    alarm = icon('alert', 16),
    // 달마다 나갈 돈은 짧은 줄에서도 빼지 않는다. 모르고 등록하면 다음 달에야 통장을 보고 안다.
    first = (text) =>
      text
        .split(',')[0]
        .replace(/[이가] (?:일주일에|(.요일)에) 하루 늘어요 \(달마다 (\d+만 원)\)/, (_, day, won) => ` ${day ? day + ' ' : ''}하루 더, 달마다 ${won}`)
        .replace(/ \((?!달마다)[^)]*\)/, ''),
    // 이걸 고르면 내가 앓아누울 만큼 지친다. 화살표만으로는 지금 몇인지를 모르고 고른다.
    spent = (p.chips || []).find((c) => c.key === '체력' && c.n < 0 && s.체력 + c.n < 25)
  if (spent) add(costs, 100, tag('warn', `${alarm} 내 체력이 ${Math.max(0, Math.round(s.체력 + spent.n))}까지 떨어져요`), tag('warn', `${alarm} 내 체력이 바닥나요`))
  if (p.slip) add(costs, 97, slipTag(p.slip))
  // 다른 길이 닫히거나 달마다 돈이 나가는 약속이 그다음이다.
  if (p.board) add(costs, typeof p.high === 'string' && p.high ? 95 : /달마다 \d+만 원/.test(p.board) ? 84 : 57, tag('', `${icon('calendar', 16)} ${p.board}`), tag('', `${icon('calendar', 16)} ${first(p.board)}`))
  if (p.ruleWon) add(costs, 83, tag('', `${icon('pin', 16)} ${promiseWords(p)}`))
  if (p.vow) add(p.vow.bad ? costs : gets, p.vow.bad ? 90 : 80, tag(p.vow.bad ? 'warn' : 'clue', `${icon('bookmark', 16)} ${p.vow.text}`))
  if (p.heat && p.heatShown) add(p.heat < 0 ? gets : costs, 88, heatTag(p.heat, affairNote(s), false, true), heatTag(p.heat, affairNote(s), true))
  const kind = formTag(p.form)
  if (kind && /form (good|bad)/.test(kind[0])) add(kind[0].includes('form good') ? gets : costs, 89, ...kind)
  if (p.safe) add(gets, 95, safeTag, tag('clue safe', `${shield} 도움을 청해요`))
  if (p.clue) add(gets, 82, tag('clue', `${icon('bookmark', 16)} 까닭을 알 수 있어요`))
  if (p.risk) add(costs, 75, tag('warn', `${alarm} 탈이 날 수 있어요`))
  const kid = { kid: true }
  if (p.heavy) mood = null
  else if (mood && mood !== likeFace[0]) {
    const good = mood[2] !== 'bad'
    add(good ? gets : costs, 58, tag(good ? 'good' : 'bad', `${icon(mood[0], 16)} ${tell(s, `{아이}이/가 ${good ? '좋아할' : '싫어할'} 거예요`)}`), undefined, kid)
  } else if (p.sure) add(p.sure > 0 ? gets : costs, 56, tag(p.sure > 0 ? 'good' : 'bad', `${icon(p.sure > 0 ? 'heart' : 'alert', 16)} ${tell(s, `{아이}이/가 ${p.sure > 0 ? '좋아할' : '싫어할'} 거예요`)}`), undefined, kid)
  else if (p.ask || p.hidden) add(gets, 20, askTag('어떨지 모르겠어요'), undefined, kid)
  const weigh = (c) => {
    const n = Math.abs(c.n)
    if (!moneyKeys.includes(c.key)) return 40 + c.level * 10 + Math.min(9, n / 10)
    // 크게 나가는 돈과, 통장이 바닥인 집에서 나가는 돈은 다른 무엇보다 먼저 적는다.
    if (!c.good && (n >= 50 || (c.key === '현금' && s.현금 + c.n < -150))) return 96
    return n >= 50 ? 76 : n >= 10 ? 59 : 35
  }
  for (const c of openChips(p) || []) if (c !== spent) add(c.good, weigh(c), tag(c.good ? 'good' : 'bad', moveWords(c)), undefined, { mine: plainToMe.includes(c.key) })
  return list
}
// 큰일의 꼴마다 보기에 붙는 말. 며칠이 걸리고 무슨 일이 되는지, 누가 서운해하는지, 누가 푸는지 적는다. [다 적은 것, 줄인 것]
function formTag(f) {
  const tag = (cls, body) => `<span class="fl-tag form ${cls}">${body}</span>`
  if (!f) return null
  if (f.form === 'clock') {
    const days = f.d ? `${f.d}일 걸려요` : '',
      cal = icon('calendar', 16)
    if (f.does.length) return [tag('good', `${cal} ${days ? days + '. ' : ''}‘${f.does.join('’, ‘')}’ 끝나요`), tag('good', `${cal} ${f.d}일 걸리고 할 일 ${f.does.length}개가 끝나요`)]
    if (!days) return [tag('bad', `${cal} 할 일은 그대로 남아요`), tag('bad', `${cal} 할 일은 그대로`)]
    return [tag('bad', `${cal} ${days}. ${f.again ? '벌써 한 일이에요' : '할 일은 그대로예요'}`), tag('bad', `${cal} ${f.d}일 걸리고 할 일은 그대로예요`)]
  }
  if (f.form === 'side') {
    if (f.to == null) return null
    if (f.to === 2) return [tag('good', '양쪽 다 덜 서운해해요'), tag('good', '양쪽 다 덜 서운해해요')]
    return [tag('bad', `${f.other + particle(f.other, '이/가')} 서운해해요`), tag('bad', `${f.other + particle(f.other, '이/가')} 서운해요`)]
  }
  if (f.way === 1) return [tag('good', tell(s, '{아이}이/가 직접 해요. 스스로 푸는 힘 +1칸')), tag('good', '스스로 푸는 힘 +1칸')]
  if (f.way === -1 && !f.grow) return [tag('', tell(s, '내가 나서요. 스스로 푸는 힘은 그대로예요')), tag('', '내가 나서요')]
  if (f.way === -1) return [tag('bad', tell(s, '내가 나서요. {아이}이/가 스스로 푸는 힘 −1칸')), tag('bad', '스스로 푸는 힘 −1칸')]
  return null
}
// 물음표 하나. 골라 보면 알게 되고, 그다음부터는 좋아할지 싫어할지가 보인다.
const askTag = (text) => `<span class="fl-tag ask"><u aria-hidden="true">?</u><span>${text}</span></span>`
// 방패는 아이콘 시트에 없어서 점을 찍어 그린다.
const shield =
    '<svg class="fl-shield" viewBox="0 0 12 12" width="16" height="16" aria-hidden="true"><path fill="#1a1830" d="M1 1h10v6h-1v2H8v2H4V9H2V7H1z"/><path fill="#4f9a8c" d="M2 2h8v5H9v1H7v2H5V8H3V7H2z"/><path fill="#d9f0e1" d="M5 3h2v1h1v2H7v1H5V6H4V4h1z"/></svg>',
  safeTag = `<span class="fl-tag clue safe">${shield} 도와주는 곳에 알려요</span>`
// 이 보기로 큰일이 커지는지 잦아드는지. 큰일을 여는 이야기에서는 아직 이름이 없으므로 커질 수 있다고만 한다.
// say 가 참이면 화살표 대신 말로 적는다.
function heatTag(heat, now, brief = false, say = false) {
  const size = Math.abs(heat),
    much = size >= 16 ? '많이 ' : size >= 8 ? '' : '조금 ',
    mark = brief || say ? '' : (heat < 0 ? '▼' : '▲').repeat(size >= 16 ? 3 : size >= 8 ? 2 : 1),
    text = now ? `이 일이 ${mark ? '' : much}${heat < 0 ? '잦아들어요' : mark ? '더 커져요' : '커져요'}` : heat < 0 ? '이 일이 덜 커져요' : '이 일이 커질 수 있어요'
  return `<span class="fl-tag heat ${heat < 0 ? 'good' : 'bad'}">${brief ? `일이 ${much}${heat < 0 ? '잦아들어요' : '커져요'}` : text} ${mark}</span>`
}
// 큰일의 이야기에서 보기 위에 놓는 줄. 지금까지 본 것 하나와, 까닭을 알아 가는 책갈피 칸 둘이다.
// 까닭을 알기 전에는 이 일이 커질지 잦아들지를 보기에 적지 않는다. 무엇을 봤는지 읽고 고르게 한다.
const cluePips = (have) => `<i class="fl-pips" role="img" aria-label="까닭 둘 가운데 ${have}개를 알았다">${[0, 1].map((n) => `<u${n < have ? ' class="on"' : ''}>${n < have ? icon('bookmark', 16) : ''}</u>`).join('')}</i>`
function digRow(v) {
  if (v.look) return formRow(v.look)
  const d = v.dig
  if (!d) return ''
  const more = v.picks.some((p) => p.clue),
    say = d.known
      ? '이제 까닭을 알아요. 이 일이 커질지 잦아들지 보여요.'
      : d.have
        ? more ? '하나만 더 알면 이 일이 어떻게 될지 보여요.' : '하나는 알았지만 까닭은 아직 다 몰라요.'
        : more ? '까닭을 둘 알면 이 일이 어떻게 될지 보여요.' : '왜 그러는지 아직 몰라요.',
    // 길면 끝의 한 문장만 적는다. 보기가 화면 밖으로 밀리지 않아야 한다.
    parts = sentences(d.seen || '').map((t) => t.trim()),
    seen = parts.slice(0, 2).join(' ').length <= 48 ? parts.slice(0, 2).join(' ') : parts[0]
  return (
    `<div class="fl-dig${d.known ? ' known' : ''}">` +
    (d.seen && !d.known ? `<p><b>${{ ask: '물어봤을 때', clue: '알게 된 것', sign: '전에 본 것' }[d.from]}</b> ${quoted(seen)}</p>` : '') +
    `<p class="say"><span>${say}</span>${cluePips(d.known ? 2 : d.have)}</p></div>`
  )
}
// 승부수. 통할 확률과, 통했을 때와 안 통했을 때 가장 크게 움직이는 것 하나씩만 적는다. 까닭과 나머지는 ‘자세히’에 있다.
function darePick(p, fn, n) {
  const size = (c) => (moneyKeys.includes(c.key) && !c.good && Math.abs(c.n) >= 50 ? 9 : c.level) + Math.min(0.9, Math.abs(c.n) / 100),
    rank = (chips) => chips.toSorted((a, b) => size(b) - size(a)),
    main = (chips, good) => rank(chips.filter((c) => c.good === good))[0] || rank(chips)[0],
    fork = (draw) => `<span class="win"><i>통하면</i> ${draw(p.dare.win, true)}</span><span class="lose"><i>안 통하면</i> ${draw(p.dare.lose, false)}</span>`
  return btn(
    `<span class="fl-n">${icon('dice', 22)}</span><span class="fl-body"><b>${quoted(p.say)}</b><span class="fl-odds"><strong>${p.dare.say}</strong> <small>${p.dare.why}</small></span>` +
      `<span class="fl-fork one">${fork((chips, good) => [main(chips, good)].filter(Boolean).map((c) => `<span class="${c.good ? 'good' : 'bad'}">${moveWords(c)}</span>`).join(''))}</span><span class="fl-fork all">${fork((chips) => chipRow(rank(chips)))}</span>${p.why ? `<small class="fl-why">${p.why}</small>` : ''}</span>`,
    fn,
    'fl-pick dare more',
    !!p.why,
  )
}
function pickButton(p, fn, n, past = '') {
  if (p.dare) return darePick(p, fn, n)
  const mood = p.heavy ? null : likeMood(p),
    brief = topMarks(p),
    tags =
    (formTag(p.form)?.[0] || '') +
    (p.vow ? `<span class="fl-tag ${p.vow.bad ? 'warn' : 'clue'}">${icon('bookmark', 16)} ${p.vow.text}</span>` : '') +
    (p.slip ? slipTag(p.slip) : '') +
    (p.heat && p.heatShown ? heatTag(p.heat, affairNote(s)) : '') +
    (p.safe ? safeTag : '') +
    (p.hidden && !p.heavy ? askTag(p.hidden.say) : '') +
    (p.unsure && !p.hidden ? `<span class="fl-tag dim">${icon('chat', 16)} ${p.unsure === 'kid' ? tell(s, '결과는 {아이} 성격에 따라 달라요') : (/^hx-/.test(current(s)?.id) ? '골라 봐야 알아요' : '결과는 속사정에 따라 달라요')}</span>` : '') +
    (p.clue ? `<span class="fl-tag clue">${icon('bookmark', 16)} 까닭을 알 수 있어요</span>` : '') +
    (p.board ? `<span class="fl-tag">${icon('calendar', 16)} ${p.board}</span>` : '') +
    (p.risk ? `<span class="fl-tag warn">${icon('alert', 16)} ${p.slips ? p.slips + '. ' : ''}${p.risk}</span>` : '') +
    (p.rule ? `<span class="fl-tag">${icon('pin', 16)} ${promiseWords(p)}</span>` : '') +
    (mood ? `<span class="fl-tag ${mood[2]}">${icon(mood[0], 16)} <span><i>${tell(s, '{아이}이/가 ')}</i>${mood[1]}</span></span>` : '')
  return btn(
    `<span class="fl-n">${n}</span><span class="fl-body"><b>${quoted(p.say)}</b>${
      // 아이가 제 힘으로 나서는 보기. 얼마나 쌓아서 열렸는지 적는다.
      p.gift ? `<span class="fl-gift">${icon(slotIcon('hobby:' + p.gift.hobby), 20)} <strong>${p.gift.text}</strong> <small>${p.gift.small}</small></span>` : ''
    }${tags && `<span class="fl-tags">${tags}</span>`}${
      p.why ? `<small class="fl-why">${p.why}</small>` : p.hint ? `<small>${p.hint}</small>` : ''
    }${past}${typeof chipRow === 'function' ? chipRow(openChips(p)) : ''}${brief.html && `<span class="fl-marks${brief.two ? ' two' : ''}">${brief.html}</span>`}</span>`,
    fn,
    'fl-pick' + (brief.hid ? ' more' : '') + (p.gift ? ' gift' : ''),
    !!p.why,
  )
}
// 선택지에 손을 올리면 가족 판에서 움직일 자리가 깜빡인다.
function hintPicks(picks) {
  if (typeof panelHint !== 'function') return
  const nodes = [...$('under').querySelectorAll('.fl-pick')]
  nodes.forEach((n, i) => {
    // 화살표는 ‘자세히’를 켠 사람에게만 보인다.
    const show = () => panelHint($('book').classList.contains('all-marks') ? openChips(picks[i]) : null),
      hide = () => panelHint(null)
    n.addEventListener('pointerenter', show)
    n.addEventListener('focus', show)
    n.addEventListener('pointerleave', hide)
    n.addEventListener('blur', hide)
  })
}
// 작은 일은 저절로 지나간다. 메뉴에서 끄면(passKey) 작은 일도 전부 내가 고른다.
// 짝에게 맡기기로 했으면(handKey) 되도록 짝이 하고, 내가 하기로 했으면 되도록 내가 한다. 정한 적이 없으면 그날 형편을 따른다.
const handKey = 'kipsi-hand',
  passKey = 'kipsi-pass'
const handed = () => read(handKey, null)
const passes = () => read(passKey, true) !== false
const passNow = (item) => (passes() ? passOf(s, item, handed()) : null)
function handRow(item, v) {
  if (v.big || (v.crisis && !v.warm)) return handed() && !on(s, 'separate') ? `<p class="fl-both">${tell(s, '큰일이라 {짝}도 내가 정하기를 기다린다.')}</p>` : ''
  // 끄고 지내던 사람이 다시 켜는 자리. 내가 보겠다고 연 일에서는 다시 묻지 않는다.
  if (passes() || item.mine || !passOf(s, item, handed())) return ''
  return btn(
    '<span>앞으로 작은 일은 저절로 지나가기</span>',
    () => {
      put(passKey, true)
      flowView()
    },
    'fl-hand',
    false,
    '큰일이 아니면 멈추지 않고 지나가요. 메뉴에서 언제든 다시 끌 수 있어요',
  )
}
// 문장으로 나눈다. “아!” 했다. 처럼 따옴표 뒤에 붙는 짧은 말은 앞 문장에 붙여 둔다. 1.8등급의 점은 문장 끝이 아니라서 잠깐 가려 둔다.
const sentences = (text) =>
  (String(text).replace(/(\d)\.(?=\d)/g, '$1\u0001').match(/[^.!?…]*[.!?…]+[”’)]*\s*|[^.!?…]+$/g) || [String(text)]).map((one) => one.replace(/\u0001/g, '.')).reduce((all, one) => {
    const before = all.at(-1) || '',
      open = (before.match(/[“‘]/g) || []).length > (before.match(/[”’]/g) || []).length
    // 따옴표가 아직 안 닫혔거나, 물었다 하고 말이 이어지면 한 문장이다.
    const goes = /(물었|말했|대답했|덧붙였|소리쳤|외쳤)다\.\s*$/.test(before) && /^[“‘]/.test(one)
    if (all.length && (open || goes || (one.trim().length < 10 && !/^[“‘]/.test(one)))) all[all.length - 1] += one
    else all.push(one)
    return all
  }, [])
// 저절로 지나가는 작은 일. 무슨 일이 생겼고 누가 어떻게 했고 무엇이 움직였는지를 한 화면에 보여 주고, 한 번 누르면 넘어간다.
// ‘내가 정하기’를 누르면 한 일을 없던 것으로 돌리고 고르는 화면을 연다.
const passWho = {
  partner: ['{짝}이/가 하는 중', '{짝}이/가 했다'],
  child: ['{아이}이/가 혼자 하는 중', '{아이}이/가 알아서 했다'],
  me: ['하던 대로 하는 중', '하던 대로 했다'],
}
const passToldKey = 'kipsi-pass-told'
function passScene(scene, text) {
  setScene(s, { place: scene.place, tag: scene.tag || '', who: scene.who, face: scene.face || '', tone: scene.tone === 'call' ? '' : scene.tone || '', light: scene.light || '', text })
}
// 띠와 글과 단추가 화면 밖으로 넘치지 않고, 그림도 얼굴이 보일 만큼은 남았나
function passFits() {
  // 눕힌 휴대폰의 글 칸은 크기가 정해져 있어서 글이 칸을 넘치는지만 본다.
  if (lying()) return $('caption').scrollHeight <= $('caption').clientHeight + 2
  fitStage()
  const frame = document.querySelector('.frame')
  // 그림이 서서히 커지는 도중에 재면 아직 작아서 자리가 없는 줄 안다.
  frame.style.transition = 'none'
  const big = getComputedStyle($('book')).zoom || 1,
    ratio = frame.getBoundingClientRect().width / frame.offsetWidth || 1,
    paper = $('paper'),
    // 휴대폰에서는 접힌 가족 줄이 화면 맨 아래를 덮는다.
    fold = innerWidth <= 810 && getComputedStyle(paper).position === 'sticky' ? paper.offsetHeight : 0,
    low = Math.max(...[...$('left').children, ...$('under').children].map((n) => n.getBoundingClientRect().bottom))
  // 넓은 화면은 바닥에 여백이 있어서 그만큼 덜 쓴다.
  return (low + scrollY) / ratio <= (innerHeight - autoRoom()) / big - fold - (innerWidth <= 810 ? -3 : 12) && frame.offsetHeight >= (innerWidth <= 810 ? 96 : 120)
}
// 휴대폰에서 글이 길어 네 단추가 가족 줄 밑으로 밀리면 글자와 여백부터 줄인다. 그래도 모자라면 수치 칸을 뺀다. 그 수치는 가족 줄에도 뜬다.
// 다 들어왔으면 참을 돌려준다.
function flowFits() {
  if (lying()) return true
  // 넓은 화면은 칸이 글만큼 커진 때에만 그림을 다시 맞춘다.
  if (!handset()) {
    fitStage()
    // 낮은 창에서는 칸이 더 못 커진다. 모아 둔 글이 넘치면 글자를 줄이고, 그래도 넘치면 제목을 뺀다.
    const box = $('caption'),
      over = () => box.scrollHeight > box.clientHeight + 2
    if (flow.heading && over()) {
      box.querySelector('.fl-lines')?.classList.add('snug')
      if (over()) box.querySelector('.fl-month')?.remove()
    }
    return true
  }
  const list = $('caption').querySelector('.fl-lines')
  if (passFits()) return true
  for (const name of ['snug', 'flat']) {
    list.classList.add(name)
    if (passFits()) return true
  }
  list.querySelector('.now .chipRow')?.remove()
  if (passFits()) return true
  // 그래도 넘치면 이 글을 읽는 동안만 가족 줄을 화면 바닥에서 뗀다. 붙어 있으면 ‘다음’을 덮어서, 누를 때마다 가족 판만 펼쳐진다.
  $('book').classList.add('crowd')
  fitStage()
  return false
}
function passing(item) {
  const way = passNow(item)
  if (!way) return render()
  const e = item.kind === 'story' ? openStory(s, item) : null,
    what = tell(s, way.what),
    [pic, noise] = e ? alarmWords[e.alarm] || alarmWords.talk : [{ term: 'letter', notice: 'chat', photo: 'album', summer: 'album' }[item.kind] || 'calendar', 'page'],
    open = way.open ?? (e ? '내가 정하기' : ''),
    scene = way.scene || { ...e, who: way.who === 'partner' ? 'partner' : e.who },
    // 내가 정하겠다고 하면 이 자리로 되돌린다.
    before = structuredClone(s),
    r = takePass(s, item, way)
  if (!r) {
    item.mine = true
    return render()
  }
  if (e) meetStory(e.id)
  if (way.who === 'partner') s.flags.handed = (s.flags.handed || 0) + 1
  const mine = () => {
    flowClear()
    s = before
    current(s).mine = true
    render()
  }
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('stamp').innerHTML = ''
  showWhy(null)
  flow.heading = ''
  // 그림을 가리지 않게, 이번 주 저녁 칸이 있던 자리에 놓는다. 높이를 맞춰 아래가 출렁이지 않는다.
  $('book').style.setProperty('--tall', $('week').offsetHeight + 'px')
  const strip = (name, wait, cls = '') =>
      `<div class="fl-pass${cls}" style="--wait:${Math.round(wait)}ms">${icon(pic, 28)}<b>${name}</b>${open && !cls ? btn(open, mine, 'gold') : ''}</div>`,
    title = (n) => (e ? tell(s, passWho[way.who][n]) : agendaNames[item.kind]),
    // 읽는 시간은 글자 수에 맞춘다.
    span = (letters) => Math.max(2300, 600 + letters * 75) * dwell(),
    // 전에 고른 일의 뒷이야기면 언제 무엇을 골라서 온 일인지 글 위에 적는다.
    echo = e?.echo?.say && pickOnce(s, tell(s, e.echo.say)) ? { back: e.echo.say, ago: e.echo.when, pick: e.echo.say } : null,
    told = read(passToldKey, 0),
    leave = () => {
      dropLine()
      const next = current(s)
      if (next) arrive(next)
      else runWeek()
    }
  // 자동 플레이에서는 식구들이 알아서 한 일이 다른 일과 바로 붙어 오면 넘어간다. 아이를 새로 알게 된 일은 꼭 보여 준다.
  // 눌러서 넘기는 초등과 중학교에서도 두 달에 한 번쯤만 멈춰서 보여 준다. 나머지는 수첩에 적힌다. 전에 고른 일의 뒷이야기와 집에 물건이 생긴 날, 돈이 나간 날은 꼭 보여 준다.
  const often = tapOn() && stage(s) < 2 && s.passAt != null && weekNo(s) - s.passAt < 8,
    must = r.learned || item.from || r.thing || r.moved?.some(([k, n]) => moneyKeys.includes(k) && n <= -5)
  if (e && ((autoOn() && flow.speed && !r.learned && !smallRoom(stage(s) < 2 ? 5 : 3)) || (often && !must))) {
    save()
    if (typeof panelMoved === 'function') panelMoved(r.moved)
    return leave()
  }
  if (e) s.passAt = weekNo(s)
  // 방학 사진이나 성적표처럼 한 줄이면 되는 일
  if (!r.then) {
    save()
    sfx(noise)
    const wait = span(what.length)
    passScene(scene, what)
    $('week').innerHTML = strip(title(0), wait)
    flow.lines = [{ text: what }]
    drawLines('', true)
    return flowPause(wait, leave)
  }
  const now = {
    text: r.then,
    what,
    echo,
    back: r.say || '',
    did: r.say || '',
    // 이 일로 아이를 새로 알게 됐으면 그 말을 내레이션으로 붙인다.
    why: r.why || (r.learned?.text || ''),
    moved: r.moved.toSorted((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, innerWidth <= 810 ? 2 : 3),
    speak: !!r.speak,
  }
  const { place, who, face, light } = r.scene || r,
    // 읽다가 창을 닫아도, 다시 열면 무슨 일이 어떻게 됐는지부터 보여 준다.
    keep = (...lines) => {
      s.unsaid = { label: $('time').textContent, lines: lines.map((l) => ({ place, who, face, light, ...l })) }
      save()
    },
    letters = (l) => (l.what?.length || 0) + l.text.length + (l.why?.length || 0) + (l.back ? 12 : 0),
    // 일이 벌어진 자리를 먼저 보여 주고, 조금 뒤에 어떻게 됐는지로 넘어가며 가족 판의 수치를 움직인다.
    after = () => {
      passScene(r.scene || r, r.then)
      if (r.thing) $('stamp').innerHTML = homeShelf.stamp(r.thing)
      sfx('pick')
      if (typeof panelMoved === 'function') panelMoved(r.moved)
    },
    page = (line, name, cls, wait) => {
      $('week').innerHTML = strip(name, wait, cls)
      flow.lines = [line]
      showWhy(teach || line)
      drawLines('', true)
    }
  // 처음 한 번은 이것이 무엇이고 어떻게 끼어드는지 알려 준다.
  let teach =
      open && !now.why && !told
        ? { why: `작은 일은 이렇게 식구들이 알아서 하고 지나가요. 내가 고르고 싶으면 ‘${open}’${particle(open, '을/를')} 누르세요. 그러면 방금 한 일은 없던 일이 되고 새로 고를 수 있어요.` }
        : null
  sfx(noise)
  const wait = span(letters(now) + (teach?.why.length || 0))
  passScene(scene, what)
  page(now, title(1), '', wait)
  // 글이 길어 한 화면에 안 들어오면 글자와 띠를 조금 줄이고(snug), 그다음에는 옆의 것을 접는다(flat). 그래도 안 되면 두 장으로 나눈다.
  const roomier = (name) => ($('caption').querySelector('.fl-lines').classList.add(name), passFits())
  let shown = now
  const fits = (...more) => passFits() || ['snug', 'flat', ...more].some(roomier)
  // 그래도 넘치면 아이가 어땠는지를 글 밑에 작게 붙이고 수치를 뺀다. 수치는 가족 줄에서 움직인다. 두 번 누르게 하지 않는다.
  const slim = () => {
    if (teach) return false
    shown = { ...now, why: '', note: now.why, moved: [] }
    page(shown, title(1), '', wait)
    return fits('lean')
  }
  if (fits() || slim()) {
    if (teach) put(passToldKey, told + 1)
    keep(shown)
    flowWait(tapOn() ? 900 : 700 + what.length * 45 * pace(), after, true)
    return flowPause(wait, leave)
  }
  const first = { text: what, ...echo },
    rest = { ...now, what: '' },
    early = span(letters(first) + (teach?.why.length || 0))
  keep(first, rest)
  page(first, title(0), '', early)
  // 알려 주는 말 때문에 휴대폰에서 단추가 밀려나면 그 말은 다음 작은 일로 미룬다.
  if (!flowFits() && teach) {
    teach = null
    page(first, title(0), '', early)
    flowFits()
  }
  if (teach) put(passToldKey, told + 1)
  flowPause(early, () => {
    dropLine()
    // 휴대폰에서는 띠를 낮추고 그만큼 글 자리를 키운다. 어떻게 됐는지가 다 보여야 한다.
    $('week').innerHTML = strip(title(1), 0, ' over')
    flow.lines = [rest]
    showWhy(rest)
    drawLines('', true)
    flowFits()
    after()
    flowPause(span(letters(rest)), leave)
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
// 이야기를 처음 읽은 것이 몇 번째 아이 때인지. 앞의 아이 때 읽은 이야기는 휴대폰에서 읽는 걸음을 건너뛴다.
// 이 표가 없던 때에 읽은 것은 저절로 지나가지 않는 이야기만 읽은 것으로 친다. 한번 정하면 껐다 켜도 그대로다.
const readKey = 'kipsi-read-1'
function readBefore(item, id) {
  if (preview) return false
  const book = read(readKey, {}),
    now = roundOf(s)
  const old = now > 1 && s.seen[id] == null && read(metKey, []).includes(id) && !(typeof handedBook !== 'undefined' && handedBook[id])
  item.again ??= (book[id] ?? (old ? 0 : now)) < now
  // 자동 플레이가 넘긴 이야기는 읽은 것으로 치지 않는다.
  if (book[id] == null && !item.again && !autoOn()) put(readKey, { ...book, [id]: now })
  return item.again
}
// 휴대폰에서 글과 보기가 한 화면에 안 들어오면 두 걸음으로 나눈다. 읽는 동안은 그림을 크게 두고,
// 다 읽고 누르면 그림이 줄면서 보기가 모두 올라온다. 나눌지는 game.js 의 fitStage 가 재서 정한다.
const readyButton = '<button type="button" class="fl-ready gold">어떻게 할지 고르기<i aria-hidden="true">▼</i></button>'
function setStep(step) {
  flow.step = step
  $('book').classList.toggle('to-read', step === 'read')
  $('book').classList.toggle('to-pick', step === 'pick')
}
// 고르는 걸음에 남기는 말. 마지막 문장이 짧으면 그 앞 문장까지 붙인다. 문자와 통화는 마지막에 온 말, 명세서는 모두 얼마인지다.
function lastSaying(v) {
  const line = v.lines.at(-1)
  if ((v.form === 'chat' || v.form === 'call') && Array.isArray(line)) {
    const rows = v.lines.slice(line[1].length < 14 ? -2 : -1)
    return rows.map(([from, text]) => `<span><small>${from}</small> ${text}</span>`).join('')
  }
  if (v.form === 'bill') {
    const nums = v.lines.filter((l) => typeof l[1] === 'number')
    if (nums.length) return `<span><small>${nums.length > 1 ? '모두' : nums[0][0]}</small> ${price(sum(nums.map((l) => l[1])))}</span>`
  }
  const parts = sentences(v.text).map((t) => t.trim())
  let out = parts.pop() || ''
  while (parts.length && out.length + parts.at(-1).length < 48) out = parts.pop() + ' ' + out
  return quoted(out)
}
// 보기마다 표시를 둘까지만 붙이고 나머지는 접어 둔다. 다 보고 고르고 싶은 사람은 보기 밑에서 편다. 한번 고르면 다음 이야기에서도 그대로다.
const marksKey = 'kipsi-marks'
function drawMarks() {
  const all = !!read(marksKey, false),
    row = $('under').querySelector('.fl-picks')
  $('book').classList.toggle('all-marks', all)
  row?.querySelector('.fl-detail')?.remove()
  if (!row?.querySelector('.fl-pick.more')) return
  ;[...row.querySelectorAll('.fl-pick')].at(-1).insertAdjacentHTML(
    'afterend',
    btn(`${all ? '간단히' : '자세히'} <i aria-hidden="true">${all ? '▲' : '▼'}</i>`, () => {
      put(marksKey, !all)
      sfx('tick')
      $('book').classList.remove('tight', 'gone', 'thin')
      $('caption').style.maxHeight = ''
      headUp = false
      drawMarks()
      fitStage()
    }, 'fl-detail', false, all ? '보기마다 가장 크게 바뀌는 것만 봐요' : '보기마다 무엇이 바뀌는지 다 봐요'),
  )
}
// 글이 아직 나오는 중에 누르면 글부터 다 보인다. 고르는 걸음에서 접힌 글을 누르면 읽는 걸음으로 돌아가 글이 다 펴진다.
function storyTap(now = false) {
  const book = $('book')
  // 결과 글이 나오는 중에 글을 누르면 글부터 다 나오고 막대가 움직인다.
  if (flow.land) return flow.land()
  if (!now && flow.step === 'pick' && !autoOn() && $('caption').querySelector('.fl-last')) {
    book.classList.add('fl-all')
    book.classList.remove('thin', ...trims)
    $('caption').style.maxHeight = ''
    headUp = false
    setStep('read')
    sfx('page')
    return fitStage()
  }
  if (flow.step !== 'read' || (!now && !autoOn() && performance.now() < flow.readAt && !book.classList.contains('fl-all')))
    return book.classList.add('fl-all')
  book.classList.add('fl-all')
  // 누른 손이 막 올라온 보기까지 고르지 않게 한다.
  flow.skipped = flow.tapped = performance.now()
  flow.slideTill = calm() ? 0 : performance.now() + 320
  // 글이 접히면 화면이 짧아져 넘겨 둔 맨 윗줄이 도로 내려온다. 다시 넘기게 한다.
  headUp = false
  setStep('pick')
  if (!autoOn()) sfx('page')
  $('under').querySelector('.fl-picks')?.style.setProperty('--wait', '0ms')
  fitStage()
}
// Codex 그림 moments9 은 여기서 잇는다(stories-z2.js 에는 따로 적지 않는다). 단서를 발견하는 첫 장만 가까이 본다. 결정을 내린 뒤에는 원래 장소와 가족의 표정으로 돌아간다.
const yarnPhotos = {
  'z2-shoes-3': 1,
  'z2-shoes-4': 2,
  'z2-desk-1': 3,
  'z2-work-2': 4,
  'z2-work-3': 5,
  'z2-meal-1': 6,
  'z2-meal-4': 7,
  'z2-red-mart': 8,
  'z2-red-mate': 9,
}
function yarnPhoto(v) {
  const cell = yarnPhotos[v.id]
  if (!cell || !extraArt.includes('moments9')) return v
  const close = cell !== 4 && cell !== 5
  return { ...v, place: 'moments9:' + cell, tag: '', ...(close ? { who: 'none', face: '', emote: '' } : {}) }
}
// 아이가 말을 꺼내는 순간에만 물건을 가까이 본다. 응답과 앨범에는 원래 장면을 남긴다.
const schoolDetails = {
  'a-chart': 1,
  'c-socks': 2,
  'a-bus': 3,
  'c-tasks': 4,
  'b-nightfood': 5,
  'b-pimple': 6,
  'c-interview': 7,
}
function schoolDetail(v, cell) {
  if (!cell || !extraArt.includes('moments10')) return v
  artLoad(['moments10'])
  return { ...v, place: 'moments10:' + cell, tag: '', who: 'none', face: '', emote: '' }
}
function storyView(item) {
  // 공연이 끝나면 무대에서 객석으로 옮긴다. 처음 읽는 동안 사진을 준비한다.
  if (item.id === 'o-band' && !on(s, 'separate')) artLoad(['moments8'])
  if (item.id?.startsWith('z2-')) artLoad(['moments9'])
  const v = openStory(s, item)
  if (!v) return done()
  // 몇 달 가는 큰일이 터진 날은 그림부터 크게 본다.
  const heavy = !item.shown && !s.affair && tallPhone() && affairByOpen(v.id)
  if (heavy && s.affairs?.[heavy] == null)
    return curtain(
      {
        small: tell(s, { child: '{아이}에게 생긴 일', me: '나에게 생긴 일', couple: '우리 부부에게 생긴 일' }[affairs[heavy].who]),
        name: bigName(heavy),
        kind: affairs[heavy].form ? bigForms.kinds[affairs[heavy].form][0] : '',
        word: '눌러서 이야기 보기',
        scene: portrait(affairs[heavy].who, v, /uneasy|quiet|startled|sulky|tears/.test(v.face) ? v.face : 'quiet'),
        // 이 일의 세로 그림이 있으면 사람 대신 그것이 화면을 채운다.
        trouble: typeof troubleCss === 'undefined' ? '' : troubleCss(heavy),
        tune: 'tense',
        noise: 'fail',
      },
      () => {
        item.shown = true
        render()
      },
    )
  // 표시를 지우기 전에 수첩부터 들춰 본다. 무엇을 골라도 똑같이 좋아하면 그 표시는 고르는 데 도움이 안 된다.
  const hardOne = hardPick(v),
    alike = v.picks.every((p) => p.like === v.picks[0].like)
  if (alike) for (const p of v.picks) p.like = 0
  const from = storyOf(v.id),
    raws = picksOf(s, from)
  // 아직 겪어 보지 않아서 아이가 좋아할지 모르는 보기
  for (const p of v.picks) {
    p.ask = notYet(from, raws[p.i])
    p.sure = p.ask || p.like || p.dare || !childThere(s, from, raws[p.i]) ? 0 : surely(p.chips)
  }
  const notebook = hardOne && !v.only ? noteLine(v) : ''
  weighPicks(v.picks, hardOne)
  const again = readBefore(item, v.id)
  meetStory(v.id)
  resetView('story')
  navBar()
  // 웃고 끝나는 고비에는 붉은 테를 두르지 않는다.
  const hard = v.crisis && !v.warm
  $('book').dataset.mood = hard ? 'crisis' : v.big ? 'big' : ''
  // 전화나 문자면 보낸 사람의 얼굴이 함께 뜬다.
  const caller = v.form === 'call' ? v.lines?.map((l) => l[0]).find((name) => name !== '나') : ''
  const photo = schoolDetail(yarnPhoto(item.shown ? sober(v) : v), schoolDetails[v.id])
  setScene(s, { ...photo, big: v.big || hard, caller, text: [v.text, ...v.lines].join(' ') })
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
      ? `<div class="fl-echo">${icon('album', 18)} <span>${v.echo.when}에 ${v.echo.sign ? `보인 조짐: ${v.echo.title}. 그때 나는 ${v.echo.say}.` : v.echo.say ? (v.echo.auto ? '한 일: ' : '고른 것: ') + quoted(v.echo.say) : (v.echo.his ? tell(s, '{짝}이/가 대신 해 준 일: ') : '있었던 일: ') + v.echo.title}</span></div>`
      : '') +
    `<div class="capHead">${v.form !== 'scene' ? `<i class="fl-form">${formName(v)}</i>` : ''}<span>${v.title}</span>${aside && !box ? handRow(item, v) : ''}${
      // 휴대폰의 이야기 그림은 낮아서 이름표가 얼굴을 덮는다. 그 일의 이야기일 때 제목 옆에 붙인다.
      item.affair || (s.crux && item.id?.startsWith('hx-')) ? affairBadge(s) : ''
    }</div>` +
    (again ? `<small class="fl-again">${quoted((typeof recall !== 'undefined' && recall.onTop(v)) || '지난번에 키운 아이도 겪은 일')}</small>` : '') +
    `<p class="fl-last">${lastSaying(v)} </p>` +
    (box ? '<div class="fl-two"><div>' : '') +
    `<p class="fl-text" style="--wait:${Math.round(text.ms)}ms">${text.html}</p>` +
    (box ? (aside ? handRow(item, v) : '') + '</div>' + box + '</div>' : '')
  $('under').innerHTML =
    `<div class="fl-picks${v.only ? ' only' : ''}" style="--wait:${Math.min(2600, Math.round(text.ms * 0.75))}ms">` +
    digRow(v) +
    // 전에 본 아이의 모습 가운데 지금 쓸 만한 것. 답은 말하지 않는다.
    (notebook || (v.hint && !v.dig && !v.picks.some((p) => p.heavy)) ? notebook || `<p class="fl-recall">${icon('bookmark', 18)} <span><b>떠오르는 일</b> ${quoted(v.hint.text)}</span></p>` : '') +
    // 휴대폰에서는 보기마다 적던 말을 한 줄로 모은다.
    // 어느 쪽이나 좋은 날은 보기가 하나뿐이다. 고르기가 고장 난 것처럼 보이지 않게 까닭을 적는다.
    (v.only
      ? '<p class="fl-unsure">잘 넘긴 날이라 고를 것은 없어요. 눌러서 이날을 봐요.</p>'
      : v.dig
      ? ''
      : v.picks.some((p) => p.unsure === true)
      ? `<p class="fl-unsure">${/^hx-/.test(v.id) ? tell(s, '{아이}이/가 앞에서 한 말에 맞게 골라야 통해요.') : '왜 그러는지 아직 몰라서, 적힌 것과 다르게 될 수도 있어요.'}</p>`
        : askLine(v)) +
    slipLine(v) +
    v.picks.map((p, n) => pickButton(p, () => pickStory(item, v, p.i), n + 1, typeof recall === 'undefined' ? '' : recall.onPick(v, p))).join('') +
    hand +
    '</div>' +
    `<div class="fl-read">${readyButton}${hand}</div>`
  // 앞의 아이 때 읽은 이야기는 글이 다 나온 채로 고르는 걸음부터 연다.
  flow.step = null
  flow.again = again
  if (again && handset()) $('book').classList.add('fl-all')
  drawMarks()
  flow.readAt = performance.now() + (calm() ? 0 : text.ms * flow.warp)
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  hintPicks(v.picks)
  flow.shown = v.picks
  tune(hard ? 'tense' : v.tone === 'tears' ? 'sad' : seasonTune(s))
  flowSync()
}
// 큰 선택 앞에 떠오르는 수첩의 한 줄. 이 보기들에서 갈리는 버릇 가운데 벌써 아는 것이다. 어느 보기 얘기인지는 말하지 않는다.
function noteLine(v) {
  const row = (text) => `<p class="fl-recall">${icon('bookmark', 18)} <span><b>수첩</b> ${text}</span></p>`,
    raws = picksOf(s, storyOf(v.id)),
    // 이야기의 결과와 어긋나는 버릇은 떠올리지 않는다. 믿고 골랐다가 거꾸로 되면 속은 것이 된다.
    known = v.picks
      .map(({ i, mark }) => ({ mark, like: s.known[mark] || 0, raw: raws[i] }))
      .filter((p) => p.like && learnedLines[p.mark] && p.raw && agrees(p.raw, p.like) && childMood(p.raw.fx))
      .sort((a, b) => a.like - b.like)[0]
  if (known) return row(tell(s, '{아이}은/는 ' + learnedLines[known.mark][known.like > 0 ? 1 : 0]))
  if (v.hint) return row(quoted(v.hint.text))
  return v.dig || !v.picks.some((p) => p.ask) ? '' : row(tell(s, '이럴 때 {아이}이/가 어떤지 아직 적어 둔 것이 없다.'))
}
const slipLine = (v) => {
  const at = v.picks.find((p) => p.slip && !p.why)?.slip
  return at ? `<p class="fl-unsure slip">${askTalk.slip(s, at)}</p>` : ''
}
const notYet = (e, p) => !!p && !!tastes[p.mark] && !s.known[p.mark] && !p.plain && !p.only && !p.gift && !p.dare && childThere(s, e, p)
// 성향과 상관없이 누구나 좋아하거나 싫어할 일. 아이를 네 가지쯤 알게 된 집에서만 짐작해서 적는다.
function surely(chips) {
  if (Object.values(s.known || {}).filter(Boolean).length < 4) return 0
  const n = sum(chips.map((c) => (moodKeys.includes(c.key) ? c.n : c.key === '스트레스' ? -c.n : 0)))
  return n >= 5 ? 1 : n <= -5 ? -1 : 0
}
// 보기에 붙는 말이 무슨 뜻인지, 처음 만나는 이야기에서 한 번만 알려 준다. 껐다 켜도 그 이야기에서는 그대로 보인다.
function askLine(v) {
  const told = s.flags.askTold
  if (told ? told !== v.id : !v.picks.some((p) => p.ask) || Object.values(s.known || {}).filter(Boolean).length > 2) return ''
  s.flags.askTold = v.id
  return `<p class="fl-unsure ask">${tell(s, '골라 보면 {아이}이/가 뭘 좋아하는지 알게 돼요. 알게 된 것은 다음부터 보기에 적혀요.')}</p>`
}
function pickStory(item, v, i) {
  // 큰일이 끝나는 이야기면 얼마나 오래 겪었는지 여기서 세어 둔다. 고르고 나면 그 일은 치워진다.
  const a = affairNote(s),
    says = s.affair?.says,
    r = choose(s, item, i)
  if (!r) return
  // 자동 플레이가 고른 것은 내가 고른 것으로 치지 않는다.
  // 승부수와 아이가 나서는 보기는 다음 집에 없을 수 있어서 적지 않는다.
  if (typeof recall !== 'undefined' && !autoOn() && !v.only && !r.dare && !r.gift) recall.keep(s, item.id, i, !!v.picks.find((p) => p.i === i)?.again, r)
  // 조금만 더 했으면 아이가 직접 나섰을 일
  if (typeof gifts !== 'undefined' && !autoOn() && !v.only) r.near = gifts.near(s, storyOf(item.id)) || ''
  if (r.dare) r.dare.from = { place: v.place, tag: v.tag, who: v.who, light: v.light }
  if (a && r.affair?.over) Object.assign(r.affair, { id: a.id, weeks: a.weeks, who: a.who, deed: bestDeed(says) })
  // 큰일의 마지막 장이나 눈물이 난 이야기. 결과에서 글과 그림만 남긴다.
  tellResult({ title: v.title, ...r, still: v.tone === 'tears' || r.tone === 'tears' || r.face === 'tears' || (v.big && !r.later && !s.affair) })
}
// 결과를 읽다가 창을 닫아도, 다시 열면 그 결과부터 마저 읽는다.
function tellResult(r) {
  s.unread = r
  save()
  // 승부수는 통했는지 보기 전에 얼굴부터 본다. 껐다 켜도 같은 데서 이어진다.
  if (r.dare && !r.dare.seen)
    return dareView(r, () => {
      r.dare.seen = true
      tellResult(r)
    })
  resultView(r, () => {
    s.unread = null
    render()
  })
}
// 그동안 내가 직접 고른 것 가운데 그 일을 가장 많이 가라앉힌 것. 큰일이 끝난 날 한 줄로 짚어 준다.
const bestDeed = (says) => {
  const best = (says || []).reduce((x, y) => (y.n < (x?.n ?? 0) ? y : x), null)
  return best && { say: best.say, turn: best.turn }
}
// 큰일이 끝난 날. 그 일을 겪은 사람의 마지막 한마디가 먼저고, 내가 해 준 일 하나가 그다음이다. 바뀐 수치는 맨 밑에 작게 놓인다.
function endRows(r) {
  const { id, over, weeks, deed } = r.affair,
    word = typeof endWords === 'undefined' ? null : endWords.of(s, id, over),
    month = deed && `${stamp({ ...s, turn: deed.turn })}에 내가 해 준 일`,
    left = over === 'bad' ? affairLeft(s) : ''
  return (
    `<p class="fl-endtext">${quoted(r.then)}</p>` +
    (word ? `<p class="fl-endword"><small>${word.who === 'child' ? s.name : tell(s, '{짝}')}</small><b>${word.text}</b></p>` : '') +
    (deed ? `<p class="fl-enddeed"><small>${month}</small><b>${quoted(/^“[^“”]*”$/.test(deed.say) ? deed.say : `‘${deed.say}’`)}</b></p>` : '') +
    `<p class="fl-endname"><b>${bigName(id)}</b> ${endedIn(over, weeks)}${left && `. ${left}`}</p>`
  )
}
const endedIn = (over, weeks) => (over === 'moved' ? '이사 오면서 끝났어요' : over === 'good' ? (weeks > 1 ? `${weeks}주 만에 끝났어요` : '이제 끝났어요') : '막지 못했어요')
// 휴대폰에서는 처음 터진 날처럼 그림이 화면을 채운다. 이야기의 끝도 같은 장에 적혀 있어서 한 번만 누르면 된다.
function shutScene(r) {
  const { id, over, weeks, who } = r.affair
  $('book').classList.add('curtain', 'shut')
  $('book').classList.remove('drawn')
  $('book').dataset.curtain = over
  setScene(s, { ...portrait(who, r, over === 'bad' ? 'quiet' : ''), big: true })
  $('stamp').innerHTML =
    `<div class="fl-curtain"><small>${tell(s, { child: '{아이}이/가 겪은 일', me: '내가 겪은 일', couple: '우리 부부가 겪은 일' }[who])}</small><b>${bigName(id)}</b>` +
    `<i>${endedIn(over, weeks)}</i></div>`
  // 사람이 종이 위에 서게 그만큼 그림을 올린다.
  $('book').style.setProperty('--foot', $('under').offsetHeight + 'px')
}
// ── 막 ──
// 몇 달 가는 큰일이 터진 날. 휴대폰에서는 그림이 화면을 꽉 채우고 그 일의 이름이 크게 찍힌다.
// 누르면 하던 데로 간다.
// ‘나만 빼고 놀러 갔다’처럼 아이가 하는 말로 된 이름은 따옴표로 싼다. 그대로 크게 찍으면 내 얘기로 읽힌다.
const bigName = (id) => {
  const name = tell(s, affairs[id].name)
  return affairs[id].who === 'child' && /^나만/.test(name) ? `“${name}”` : name
}
// 막에는 그 일을 겪는 사람이 꼭 서 있다. 이야기 장면에 그 사람이 없거나 종이와 밥상만 나오면 제 방이나 거실에 세운다.
// 글은 넘기지 않는다. 글에서 뽑는 소리 글자(‘쾅!’)가 이름표와 겹친다.
function portrait(who, v, face) {
  const here = {
      child: /^(me|partner|family|child|friend|crush|rival|mate|tutor|teacher|grandma|grandpa|doctor|nurse|discipline)$/,
      me: /^(me|meOnly|couple|family|teacherMe|teacherM|grandmaMe|grandpaMe|choi|moms|boss|neighborDad)$/,
      couple: /^(couple|family)$/,
    }[who].test(v.who),
    things = /^(paper|chat|dinner|fridge|screen|shutDoor|peek|phone)$/.test(v.place)
  // 어른의 일이 나쁘게 흘러갈 때 어른이 웃고 있으면 안 된다.
  const tone = who !== 'child' && face && !/tears|tired/.test(v.tone) ? 'upset' : v.tone === 'call' ? '' : v.tone
  if (here && !things) return { place: v.place, tag: v.tag, who: v.who, face, tone, light: v.light }
  return { place: who === 'child' ? 'room' : 'living', who: here ? v.who : { child: 'child', me: 'meOnly', couple: 'couple' }[who], face, tone }
}
const tallPhone = () => innerWidth <= 810 && innerHeight > innerWidth
function curtain({ small, name, word, kind = '', seal = '', scene, tone = 'open', trouble = '', tune: song = '', noise }, next) {
  resetView('story')
  navBar()
  $('book').classList.add('curtain')
  $('book').dataset.curtain = tone
  for (const [key, value] of trouble.split(';').map((v) => v.split(':'))) if (key) $('book').style.setProperty(key, value)
  $('book').classList.toggle('drawn', !!trouble)
  setScene(s, { ...scene, big: true })
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = ''
  $('caption').innerHTML = ''
  $('stamp').innerHTML = `<div class="fl-curtain"><small>${small}</small><b>${name}</b>${kind ? `<em>${kind}</em>` : ''}${seal ? `<i>${seal}</i>` : ''}</div>`
  const born = performance.now(),
    goes = flow.playing && autoOn()
  let gone = false
  const go = () => {
    if (gone || performance.now() - born < 500 * flow.warp) return
    gone = true
    flowClear()
    // 누른 손이 막 뜬 이야기의 보기까지 고르지 않게 한다.
    flow.skipped = flow.tapped = performance.now()
    sfx('page')
    next()
  }
  $('under').innerHTML = btn(`${word} <i aria-hidden="true">▼</i>`, go, 'gold wide fl-next' + (goes ? '' : ' still'))
  $('under').firstElementChild.style.setProperty('--wait', 2400 * reading() + 'ms')
  if (song) tune(song)
  sfx(noise)
  flowSync()
  if (goes) flowWait(2400 * reading(), go).page = true
}
// 고른 일로 이어지는 큰일이 시작되거나, 심해지거나, 끝났을 때 결과 맨 위에 붙는 줄
function affairRow(a) {
  if (!a) return ''
  const row = (tone, text, more = '', bar = '') => `<p class="fl-heat ${tone}"><b>${a.name}</b><span>${text}${more && ` <em>${more}</em>`}</span>${bar}</p>`,
    // 이제 막 시작한 날에 ‘많이 나아졌다’고 적으면 벌써 끝난 일로 읽힌다.
    word = a.was == null && a.now < 36 ? '아직 심하지 않다' : bigForms.wordOf(a.now),
    old = a.was == null ? word : bigForms.wordOf(a.was),
    clock = a.step?.form === 'clock',
    // 시간과 다투는 일은 얼마나 심한지가 아니라 며칠이 남았는지가 중요하다.
    meter = clock
      ? ''
      : `<i class="fl-heatbar" style="--was:${a.was ?? 0};--now:${a.now}"><small>얼마나 힘든가</small><u></u><span class="fl-heatn">${old === word ? '' : `<s>${old}</s> → `}${word}</span></i>`,
    more = stepWords(a.step)
  if (a.over === 'good') return row('good', '한고비를 넘겼다. 다 없던 일이 된 것은 아니다.')
  if (a.over === 'moved') return row('moved', '이사 와서 학교를 옮기면서 이 일은 끝났다.')
  if (a.over) return row('bad', '일이 커지는 걸 막지 못했다.', affairLeft(s))
  if (a.was == null && clock) return row('bad', '오늘 하루로 안 끝난다. ' + more)
  if (a.was == null) return row('bad', `오늘 하루로 안 끝난다. ${s.affair && (affairs[s.affair.id]?.short || s.affair.shape === 'brief') ? '몇 주' : '몇 달'} 동안 이어진다.${more && ' ' + more}`, more ? '' : a.aid, meter)
  if (clock) return row(a.step.fresh.length ? 'good' : 'bad', more)
  // 세기는 그대로이고 꼴의 칸만 움직인 날
  if (a.now === a.was && !a.turn) return more ? row('moved', more) : ''
  // 벌써 다 가라앉았거나 더 심해질 데가 없으면 막대는 그대로다. 그때는 고른 쪽을 보고 말한다.
  const by = a.now - a.was || a.turn || 0,
    far = Math.abs(a.now - a.was) >= 16,
    then = more ? `. ${more}` : ''
  return by < 0
    ? row('good', (a.now === a.was ? '이제 거의 가라앉았다' : far ? '많이 잦아들었다' : '조금 잦아들었다') + then, '', meter)
    : row('bad', (a.now === a.was ? '여전히 제일 심한 상태다' : far ? '훨씬 심해졌다' : '더 심해졌다') + then, '', meter)
}
// 고른 뒤에 꼴의 칸이 어떻게 움직였는지 적는다.
function stepWords(t) {
  if (!t) return ''
  if (t.form === 'clock') {
    const left = t.days ? `이제 ${t.days}일 남았다.` : '이제 남은 날이 없다.'
    if (t.have >= t.need) return `‘${t.fresh.join('’, ‘')}’까지 끝냈다. 할 일을 다 했다.`
    return (t.fresh.length ? `‘${t.fresh.join('’, ‘')}’ 끝냈다. 할 일 ${t.need}개 중에 ${t.have}개를 했다. ` : `할 일은 아직 ${t.need - t.have}개 남았다. `) + left
  }
  const look = bigForms.look(s)
  if (t.form === 'side') {
    if (t.to == null || look.form !== 'side') return ''
    if (t.to === 2) return Math.max(...t.sore) ? '양쪽 다 조금 풀렸다.' : '이제 서운해하는 사람이 없다.'
    const name = look.names[1 - t.to]
    return `${name + particle(name, '이/가')} ${t.sore[1 - t.to] > 1 ? '많이 ' : ''}서운해한다.`
  }
  if (t.grow === t.was) return ''
  return tell(s, t.grow > t.was ? '{아이}이/가 스스로 푸는 힘이 한 칸 자랐다.' : '{아이}이/가 스스로 푸는 힘은 한 칸 줄었다.')
}
// 승부수는 얼굴을 보는 일이라 그 사람이 꼭 서 있어야 한다. 물건만 나오는 자리면 방이나 거실로 옮긴다.
const faced = (f, mate, face) => (mate ? { ...portrait('couple', f, face), who: 'partnerOnly' } : portrait('child', /^(me|meOnly|partner|couple)$/.test(f.who) ? { ...f, who: 'child' } : f, face))
// 승부수를 던진 다음. 보기가 내려가고 음악이 끊기고 그림이 얼굴 쪽으로 당겨진다. 통했는지는 눌러야 보인다.
function dareView(r, next) {
  resetView('story')
  navBar()
  const f = r.dare.from || r,
    mate = r.dare.to === 'partner',
    goes = flow.playing && autoOn()
  $('book').classList.add('dare')
  $('book').dataset.mood = 'big'
  setScene(s, { ...faced(f, mate, 'quiet'), tone: '', big: true })
  $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  $('caption').innerHTML = (r.say ? `<div class="fl-said">${quoted(r.say)}</div>` : '') + `<p class="fl-text">${quoted(r.dare.ask)}</p>`
  tune('none')
  sfx('heart')
  shake('beat')
  flow.shownAt = performance.now()
  let gone = false
  const go = () => {
    if (gone || performance.now() - flow.shownAt < 400 * flow.warp) return
    gone = true
    flowClear()
    next()
  }
  $('under').innerHTML = `<div class="fl-result">${btn(tell(s, mate ? '{짝} 얼굴을 본다' : '{아이} 얼굴을 본다'), go, 'gold wide fl-next' + (goes ? '' : ' still'))}</div>`
  const wait = readSpan(r.dare.ask)
  $('under').querySelector('.fl-next').style.setProperty('--wait', wait + 'ms')
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  fitStage()
  flowSync()
  if (goes) flowWait(wait, go).page = true
}
// 떨림은 thump.js 가 한다. 없어도 게임은 똑같이 된다.
const shake = (kind) => typeof thump === 'function' && thump(kind)
// 결과 화면의 숫자를 앞의 값에서 지금 값까지 센다. 화면을 떠났거나 움직임을 줄이는 기기에서는 바로 지금 값이다.
function countUp(nodes, ms) {
  const from = performance.now(),
    list = nodes.map((node) => ({ node, was: +node.dataset.was, now: +node.dataset.now })),
    draw = (k) => list.forEach(({ node, was, now }) => (node.textContent = Math.round(was + (now - was) * k).toLocaleString('ko-KR').replace('-', '−')))
  let done = calm() || ms < 60
  const step = () => {
    const k = done ? 1 : Math.min(1, (performance.now() - from) / ms)
    draw(1 - (1 - k) ** 3)
    if (k < 1 && list[0]?.node.isConnected) requestAnimationFrame(step)
  }
  if (list.length) step()
  return () => (done = true)
}
// 크게 보여 줄 하나. 가장 크게 움직인 수치다.
function bigOne(s, r) {
  const list = (r.moved || []).filter(([key, n]) => Math.abs(n) >= 0.5 && s[key] != null).toSorted((x, y) => stirOf(y) - stirOf(x)),
    key = outOfRed(s, list) || list[0]?.[0],
    n = list.find(([k]) => k === key)?.[1]
  if (!key) return null
  const cash = moneyKeys.includes(key),
    end = cash ? s[key] : limit(s[key]),
    was = cash ? end - n : limit(end - n),
    good = badWhenHigh.includes(key) ? n < 0 : n > 0
  return { key, label: statName(s, key), good, cash, was: Math.round(was), now: Math.round(end), say: bigSay(s, key, Math.round(was), Math.round(end)), red: { 피로: 70, 스트레스: 70 }[key] }
}
function bigSay(s, key, was, now) {
  const name = statName(s, key),
    it = name + particle(name, '이/가'),
    by = Math.abs(now - was)
  if (moneyKeys.includes(key)) return now > was ? `${name}에 ${by.toLocaleString('ko-KR')}만 원이 들어왔어요` : `${name}에서 ${by.toLocaleString('ko-KR')}만 원이 나갔어요`
  if (key === '피로' || key === '스트레스') {
    if (was >= 70 && now < 70) return `${it} 70 아래로 내려왔어요. 이제 한숨 돌려요`
    if (was < 70 && now >= 70) return `${it} 70을 넘었어요. 여기부터는 위험해요`
  }
  if (key === '체력' && was >= 30 && now < 30) return '내 체력이 30 아래예요. 다음 달에는 나부터 쉬어야 해요'
  if (key === '배우자' && was >= 30 && now < 30) return `${it} 30 아래예요. 좀 쉬게 해 줘야 해요`
  if (was < 50 && now >= 50 && (key === '신뢰' || key === '부부')) {
    // 달마다 적어 둔 값에서 마지막으로 50을 넘었던 달을 찾는다.
    const past = (s.record || []).filter((r) => r.turn < s.turn),
      last = past.findLast((r) => r[key === '신뢰' ? 'trust' : 'bond'] >= 50),
      gap = last ? s.turn - last.turn : 0,
      since = !last || gap < 4 ? '' : gap >= 12 ? ` ${Math.floor(gap / 12)}년 만이에요` : ` ${monthWords[gap]} 달 만이에요`
    return `${it} 50을 넘었어요.${since}`.replace(/\.$/, '')
  }
  return `${it} ${by} ${now > was ? '올랐어요' : '내려갔어요'}`
}
const bigBar = (b) =>
  `<div class="fl-big ${b.good ? 'good' : 'bad'}${b.cash ? ' cash' : ''}" style="--was:${b.cash ? 0 : b.was};--now:${b.cash ? 0 : b.now}">` +
  (b.say ? `<b class="fl-bigsay">${b.say}</b>` : '') +
  `<span class="fl-bigrow"><small>${b.label}</small><span class="fl-bign"><s>${b.was.toLocaleString('ko-KR')}</s> <i>→</i> <strong data-was="${b.was}" data-now="${b.now}">${b.was.toLocaleString('ko-KR')}</strong>${b.cash ? '<small>만 원</small>' : ''}</span></span>` +
  (b.cash ? '' : `<em class="fl-bigbar"><u></u>${b.red ? `<s style="--ok:${b.red}"></s>` : ''}</em>`) +
  '</div>'
// 왜 더 잘 통했는지, 왜 덜 통했는지 한 줄로 적는다. 좋아하는지 처음 알아낸 날에는 그 줄(learnedRow)이 대신한다.
function causeRow(s, r) {
  const words = {
      like: ['heart', '{아이}이/가 좋아하는 방식이라 더 잘 통했어요', '더 잘 통했어요'],
      dislike: ['alert', '{아이}이/가 싫어하는 방식이라 덜 통했어요', '덜 통했어요'],
      less: ['heart', '{아이}이/가 원래 좋아하는 방식이라 덜 서운해했어요', '덜 서운해했어요'],
      half: ['chat', '{아이}이/가 썩 좋아하는 방식은 아니라서 조금 덜 통했어요', '조금 덜 통했어요'],
      stale: ['chat', '좋아하는 일도 자주 하니까 {아이}이/가 시큰둥해졌어요', ''],
    },
    c = (r.causes || []).findLast((c) => words[c.by]),
    // 큰일이 막 터진 날은 그 이름이 위에 크게 있다.
    shock = r.affair?.was != null && (r.causes || []).findLast((c) => c.by === 'shock'),
    hit = shock && movedChips(s, shock.moved)[0]
  let why = ''
  if (c && !r.learned && (c.by !== 'stale' || staleTold(r))) {
    const [pic, text, end] = words[c.by]
    // 성향을 아는 집에는 그 성향의 이름으로 까닭을 적는다.
    why = `<p class="fl-why-so ${c.by}">${icon(pic, 20)} <b>${c.nature && end ? `‘${c.nature}’라서 ${end}` : tell(s, text)}</b></p>`
  }
  return (
    (r.slips ? `<p class="fl-cause">${icon('dice', 16)} <span>열 번에 ${r.slips} 이렇게 탈이 나요.</span></p>` : '') +
    why +
    (hit ? `<p class="fl-cause"><span>${shock.why || `${shock.name} 때문에`} ${moveWords(hit, true)}</span></p>` : '')
  )
}
// 자주 해서 시큰둥하다는 말은 한 해에 두 번까지만 한다. 껐다 켜서 같은 결과를 다시 읽을 때는 그대로 보인다.
function staleTold(r) {
  if (r.staleSaid != null) return r.staleSaid
  const at = s.staleSaid?.year === year(s) ? s.staleSaid : (s.staleSaid = { year: year(s), n: 0 })
  r.staleSaid = at.n < 2
  if (r.staleSaid) at.n++
  return r.staleSaid
}
// 바뀐 것은 가장 큰 것 하나만 막대나 말로 보이고, 나머지는 단추 하나로 접는다.
function changeRows(s, r, big, ended) {
  const size = (c) => stirOf([c.key, c.n]),
    of = new Map((r.moved || []).map(([key, n]) => [effectAlias[key] || key, n])),
    list = movedChips(s, r.moved || [])
      .map((c) => ({ ...c, n: of.get(c.key) ?? c.n }))
      .filter((c) => c.key !== big?.key)
      .sort((a, b) => size(b) - size(a))
  // 졸업하는 날에는 점수표를 펴지 않는다.
  if (!list.length || s.turn === lastTurn(s)) return [chipRow(list), '']
  const small = !big && !ended && list.every((c) => size(c) < 3),
    cash = list.find((c) => moneyKeys.includes(c.key)),
    top = ended || big ? [] : [(small && cash) || list[0]],
    bars = small ? [] : top.filter((c) => moveTalk[c.key] && c.key !== '행운' && s[c.key] != null && Math.abs(c.n) >= 3),
    told = top.filter((c) => !bars.includes(c)),
    rest = list.filter((c) => !top.includes(c)),
    all = chipRow(rest)
  return [
    (bars.length ? gaugeRows(s, bars.map((c) => [c.key, c.n])) : '') +
      (told.length ? `<p class="fl-told">${told.map((c) => `<span class="${c.good ? 'good' : 'bad'}">${moveWords(c, true)}</span>`).join(' ')}</p>` : ''),
    !all || read(marksKey, false)
      ? all
      : btn(`${big || top.length ? '그 밖에' : '오늘 바뀐 것'} ${rest.length}가지 <i aria-hidden="true">▼</i>`, () => {
          const button = $('under').querySelector('.fl-rest')
          if (!button) return
          button.outerHTML = all
          sfx('tick')
          fitStage()
        }, 'fl-rest'),
  ]
}
// 처음 겪어 보고 알게 된 것. 무엇을 좋아하는지, 어떤 아이인지 알기까지 얼마나 남았는지 적는다.
function learnedRow(s, r) {
  const l = r.learned,
    good = l.like > 0,
    a = l.about,
    head = tell(s, '{아이}을/를 하나 더 알았어요!'),
    // 알게 된 것이 보기에 어떻게 보이는지는 처음 몇 번만 적는다.
    next = l.half || Object.values(s.known || {}).filter(Boolean).length > 3 ? '' : `<br><small>${tell(s, `이런 보기에는 이제 ‘{아이}이/가 ${good ? '좋아할' : '싫어할'} 거예요’라고 적혀요.`)}</small>`,
    left = a ? a.need - a.have : 0,
    // 성향의 이름이 드러난 날에는 바로 뒤에 이름표가 크게 나온다.
    pips =
      a && !l.nature && !a.known
        ? `<small class="fl-sense"><i role="img" aria-label="다섯 칸 가운데 ${a.have}칸">${Array.from({ length: a.need }, (_, n) => `<u${n < a.have ? ' class="on"' : ''}></u>`).join('')}</i>${left <= 2 ? tell(s, '조금만 더 보면 {아이}이/가 어떤 아이인지 알 것 같아요') : `‘${a.ask}’ ${['', '한', '두', '세', '네', '다섯'][left] || left} 번쯤 더 겪어 보면 알아요`}</small>`
        : ''
  return (
    `<p class="fl-extra learn new ${good ? 'yes' : 'no'}">${icon(good ? 'heart' : 'bookmark', 26)} <span><b>${head}</b><br>${l.text}` +
    next +
    (r.unlike ? `<br><small>${r.unlike}</small>` : '') +
    `${pips}</span></p>`
  )
}
// 별 붙인 부탁은 반쯤 왔을 때와 다 됐을 때만 결과에 한 줄로 알린다. 해마다 한 번씩이다.
function starRow(s) {
  const at = typeof asks === 'undefined' ? null : asks.now(s),
    need = at && (at.up || at.cut || at.row.need),
    step = !at || at.state === 'lost' ? 0 : at.more <= 0 || at.up ? 2 : at.got * 2 >= need ? 1 : 0
  if (step <= (s.asks?.half || 0)) return ''
  s.asks.half = step
  return `<p class="fl-extra star"><span><b>★ ${askTalk.name(s, at.row)}</b> ${step > 1 ? '다 됐어요!' : '반쯤 왔어요.'}</span></p>`
}
// 결과 글에서 아이가 한 말 하나를 크게 적는다. 앞뒤 글에 아이 이름이 있거나, 아이와 둘이 있는 자리에서 다른 어른 얘기가 없을 때만 고른다.
const otherVoice = /남편|아내|엄마가|아빠가|할머니|할아버지|선생님|부장|실장|아저씨|아주머니|이모|삼촌|의사|기사님|사장님|코치|관장/
function loudly({ then: text, who = '' }) {
  const parts = sentences(text),
    cut = (one) => /^(.*[.!?…]\s*)?(“[^”]{2,46}”)\s*$/.exec(one),
    his = (one, i) => {
      const near = [cut(one)[1], parts[i - 1]].filter(Boolean).at(0) || parts[i + 1] || ''
      return (near.includes(s.name) && !otherVoice.test(near.slice(near.lastIndexOf(s.name)))) || (/^(me|child)$/.test(who) && !otherVoice.test(near) && !/(내가|나는) [^.]*(말했|물었|대답)/.test(near))
    },
    at = parts.findLastIndex((one, i) => cut(one) && his(one, i))
  if (at < 0) return quoted(text)
  return parts.map((one, i) => (i === at ? quoted(cut(one)[1] || '') + quoted(cut(one)[2]).replace('class="fl-q"', 'class="fl-q fl-loud"') : quoted(one))).join('')
}
// 고른 뒤에 벌어진 일. 빠르기와 상관없이 ‘확인’을 눌러야 넘어간다. 자동으로 볼 때만 읽을 만큼 머물렀다가 넘어간다.
// 크기가 셋이다(calendar.js 의 resultSize). 작은 일은 칩만 톡 붙고, 보통은 막대가 움직이고, 큰 것은 글이 다 나온 다음 막대 하나가 차오른다. 모두 한 장이고 ‘확인’은 한 번이다.
// 잘됐는지 못됐는지는 글을 읽기 전에 색이나 소리로 알려 주지 않는다.
function resultView(r, next = render) {
  // 옆으로 돌린 휴대폰에서는 보기까지 밀어 내려와서 고른다. 그대로 두면 결과의 글이 화면 위로 넘어가 있다.
  resetView('story', innerWidth > 810 && innerHeight <= 430)
  navBar()
  $('book').dataset.mood = ''
  if (r.dare) tune(seasonTune(s))
  // 전화가 끝난 뒤에 여럿이 나오는 장면이면 수화기를 내려놓는다.
  const hung = r.tone === 'call' && !/Only/.test(r.who) && !/전화|통화|수화기|스피커폰|여보세요|끊/.test(r.then)
  setScene(s, { place: r.place, tag: r.tag, who: r.who, face: r.face, tone: hung ? '' : r.tone, light: r.light, ...(r.dare && /^(paper|chat|dinner|fridge|screen|shutDoor|peek|phone)$/.test(r.place) ? faced(r, r.dare.to === 'partner', r.face) : {}), text: r.then })
  const ready = typeof movedChips === 'function',
    chips = ready ? movedChips(s, r.moved || []) : [],
    weight = sum(chips.map((c) => (c.good ? 1 : -1) * c.level)),
    text = revealed(loudly(r), flow.speed > 1 ? 10 : 18),
    goes = flow.playing && autoOn(),
    // 큰일이 끝난 날. 휴대폰에서는 처음부터 막(shutScene)을 세우고 그 위에 다 적는다.
    ended = !!r.affair?.over && !!affairs[r.affair.id],
    // 뭉클한 이야기의 끝. 막대도 까닭도 없이 글과 그림만 남긴다. 바뀐 수치는 단추 하나에 접혀 있다.
    still = ended || !!r.still,
    shut = ended && tallPhone(),
    big = ready && !still && (r.size ?? resultSize(s, r)) === 'big' ? bigOne(s, r) : null,
    size = ended ? 'end' : big ? 'big' : (r.size ?? resultSize(s, r)) === 'small' ? 'small' : 'mid'
  // 승부수는 얼굴을 보는 순간 통했는지가 먼저 보인다.
  $('stamp').innerHTML = r.dare ? `<div class="fl-seal ${r.dare.won ? 'good' : 'bad'}"><b>${r.dare.won ? '통했다!' : '안 통했다'}</b></div>` : ''
  $('caption').innerHTML =
    (r.say ? `<div class="fl-said">${quoted(r.say)}</div>` : `<div class="capHead">${r.title}</div>`) +
    `<p class="fl-text">${text.html}</p>`
  // 성향이 드러나는 것은 여덟 해에 일곱 번뿐이다. 휴대폰에서는 막대 밑에 깔리지 않게 ‘확인’ 다음 한 화면을 따로 준다.
  const found = r.learned?.nature,
    nature = found
      ? `<div class="fl-extra nature">${natureStamp(s, found)}<p>${found.line}</p><p><b>앞으로는</b> ${found.tip}</p><small>아이를 아는 만큼 공부도 조금 더 잘되고 사이도 덜 멀어진다.</small></div>`
      : '',
    // 낮은 PC 창에서도 막대와 성향을 한 장에 놓으면 ‘확인’ 밑에 깔린다.
    apart = !!nature && !ended && (handset() || document.documentElement.classList.contains('low'))
  if (apart) next = foundView(nature, next)
  const extra =
    (r.board || []).map((b) => `<p class="fl-extra">${icon('calendar', 18)} ${b}</p>`).join('') +
    (r.rule ? `<p class="fl-extra">${icon('pin', 18)} <span><b>냉장고에 붙였다</b> ‘${r.rule.say}’ (${monthWords[r.rule.months]} 달)${r.rule.off ? `<br>자리가 없어서 ‘${r.rule.off}’ 쪽지는 뗐다.` : ''}</span></p>` : '') +
    (r.clue
      ? `<p class="fl-extra learn">${r.clue.n === 0 ? icon('bookmark', 22) : cluePips(r.clue.n ?? (r.clue.known ? 2 : 1))} <span><b>알게 된 것</b> ${r.clue.text}${r.clue.known ? '<br><small>이제 까닭을 알아요. 다음부터는 이 일이 커질지 잦아들지 보여요.</small>' : ''}</span></p>`
      : '') +
    // 큰일이 끝난 장에서는 알게 된 일과 성향의 이름을 한 칸에 적는다.
    (found && ended
      ? `<p class="fl-extra learn ${r.learned.like > 0 ? 'yes' : 'no'}">${icon(natureIcons[found.key], 24)} <span><b>${found.name}</b> <small class="fl-count">알아낸 성향 ${natureCount(s)}/${natures.length}</small><br>${r.learned.text} <b>앞으로는</b> ${found.tip}</span></p>`
      : apart ? '' : nature) +
    (r.thing ? homeShelf.chip(r.thing) : '') +
    (r.near && !ended ? `<p class="fl-extra">${icon('hand', 18)} <span>${r.near}</span></p>` : '') +
    (r.tip && !ended ? `<p class="fl-extra learn">${icon('hand', 18)} ${r.tip}</p>` : '') +
    (r.road ? `<p class="fl-extra later">${icon('home', 18)} ${r.road}</p>` : '') +
    (r.later ? `<p class="fl-extra later">${icon('chat', 18)} ${(typeof tease !== 'undefined' && tease.after(s, r)) || '이 일은 여기서 끝나지 않는다.'}</p>` : '') +
    (still ? '' : starRow(s))
  // 자동으로 아주 빠르게 볼 때도 큰일이 시작된 날과 끝난 날은 덜 줄인다.
  const stay = !!r.affair && (r.affair.was == null || !!r.affair.over),
    heat = ended ? '' : affairRow(r.affair),
    known = r.learned && !ended ? learnedRow(s, r) : '',
    // 크게 보여 준 것은 여기서 뺀다. 큰일이 끝난 날은 끝이 셈으로 보이지 않게 모두 접어 둔다.
    [gauges, fold] = ready ? changeRows(s, r, big, still) : ['', '']
  // 짧은 결과는 글만 읽고 넘어가고, 글이 길거나 큰일이 움직였으면 막대까지 볼 틈을 준다.
  // 막대와 숫자는 읽는 것이 아니라 훑는 것이라 한글만 센다.
  const slow = stay ? Math.max(0.36, reading()) : reading(),
    much = heat || big ? 0.5 : limit((r.then.length - 90) / 40, 0, 1),
    look = (gauges.split('<li').length - 1) * 150 * much + bareText(heat).replace(/[^가-힣]/g, '').length * 55 + bareText(known + extra).length * 42,
    wait = Math.max(2500, r.then.length * 130, Math.min(14000, text.ms + 200 + r.then.length * 36 + look)) * slow,
    fill = calm() ? 0 : 900 * (goes ? Math.max(0.35, slow) : 1),
    hush = calm() ? 0 : fill / 3
  $('under').innerHTML =
    `<div class="fl-result hold ${size}">` +
    (ended ? endRows(r) : '') +
    known +
    (ready && !still ? causeRow(s, r) : '') +
    (big ? bigBar(big) : '') +
    heat +
    gauges +
    extra +
    fold +
    btn('확인', () => tap(), 'gold wide fl-next') +
    '</div>'
  const box = $('under').querySelector('.fl-result'),
    button = box.querySelector('.fl-next')
  // 막대 끝의 숫자는 글이 다 나온 뒤에 막대와 같이 센다.
  for (const li of box.querySelectorAll('.fl-gauges > li:not(.fl-gnote)')) {
    const node = li.querySelector('b')?.lastChild
    if (!node || node.nodeType !== 3) continue
    const span = document.createElement('span')
    Object.assign(span.dataset, { was: Math.round(parseFloat(li.style.getPropertyValue('--was'))), now: node.textContent.trim() })
    span.textContent = node.textContent
    node.replaceWith(span)
  }
  // 글 → 막대 → 다 봄. 누를 때마다 다음으로 가고, 움직이는 중에 누르면 그것부터 끝낸다.
  let step = 'text',
    hurry = null
  const good = big?.good
  const show = () => {
    $('book').classList.add('fl-all')
    box.classList.remove('hold')
    $('book').dataset.mood = r.slipped && !r.dare ? 'crisis' : ''
    if (r.slipped && !r.dare) $('stamp').innerHTML = `<div class="fl-alarm hot done">${icon('alert', 30)}<b>탈이 났다</b></div>`
    if (typeof panelMoved === 'function' && !still) panelMoved(r.moved || [])
  }
  const seen = () => {
    if (step === 'done') return
    step = 'done'
    // 아이를 하나 더 알아낸 날에는 소리가 한 번 더 난다.
    if (known) flowWait(big ? 700 : 320, () => sfx('heart'), true)
    if (goes) flowWait(Math.max(900 * slow, wait - text.ms * slow), next).page = true
    else requestAnimationFrame(() => button.isConnected && bringUp(button))
  }
  // 글이 다 나온 때
  const land = () => {
    if (step !== 'text') return
    flow.land = null
    if (big) {
      $('book').classList.add('fl-all')
      step = 'read'
      // 숫자는 글이 다 나오면 이어서 저절로 찬다. 그것을 보려고 한 번 더 누르게 하지 않는다.
      return goes ? flowWait(Math.min(3200, 500 + r.then.length * 22) * slow, fillUp) : fillUp()
    }
    show()
    // 큰일이 끝난 날에는 마지막 한마디와 함께 음악이 바뀐다.
    if (still && !ended) {
      if (r.tone === 'tears') tune('sad')
      return seen()
    }
    if (ended) {
      tune(r.affair.over === 'bad' ? 'sad' : 'warm')
      if (r.affair.over !== 'bad') {
        sfx('success')
        shake('heavy')
      }
      return seen()
    }
    if (size === 'small') sfx('pop')
    else {
      countUp([...box.querySelectorAll('[data-now]')], 600)
      sfx(r.slipped ? 'fail' : weight > 0 ? 'good' : weight < 0 ? 'bad' : 'page')
      if (weight > 0 && !r.slipped) shake('light')
    }
    seen()
  }
  // 음악이 잠깐 멎고 막대 하나가 차오른다.
  const fillUp = () => {
    if (step !== 'read') return
    step = 'fill'
    show()
    if (typeof Sound !== 'undefined') (Sound.hush || Sound.duck)(hush + fill)
    fitStage()
    flowWait(hush, () => {
      if (step !== 'fill') return
      box.classList.add('go')
      box.style.setProperty('--fill', fill + 'ms')
      hurry = countUp([...box.querySelectorAll('.fl-big [data-now]')], fill)
      flowWait(fill, stop)
    })
  }
  const stop = () => {
    if (step !== 'fill') return
    hurry ||= countUp([...box.querySelectorAll('.fl-big [data-now]')], 0)
    hurry()
    box.classList.add('go', 'stop')
    sfx(good ? 'stamp' : 'bad')
    if (good) {
      sfx('good')
      shake('heavy')
    }
    seen()
  }
  const tap = () => {
    const now = performance.now()
    if (step === 'done') return now - flow.shownAt > 400 * flow.warp && next()
    flow.shownAt = now
    if (step === 'text') return land()
    if (step === 'read') return fillUp()
    stop()
  }
  flow.shownAt = performance.now()
  button.style.setProperty('--wait', wait + (big ? hush + fill + 1500 * slow : 0) + 'ms')
  button.classList.toggle('still', !goes)
  if (typeof familyPanel === 'function' && !$('paper').querySelector('.fp')) write(familyPanel(s))
  if (r.dare) {
    sfx(r.dare.won ? 'cheer' : 'down')
    if (r.dare.won) shake('heavy')
  }
  if (ended) tune('none')
  flowSync()
  flow.land = land
  if (shut) shutScene(r)
  if (calm()) land()
  else flowWait(text.ms * (goes ? slow : 1), land)
}
// 맨 윗줄을 넘겨 자리를 번 화면(fitStage)이 덜 넘어간 채로 멈추면 ‘확인’이 접힌 가족 줄 밑에 남는다. 다 보인 뒤에 한 번 더 재서 모자란 만큼만 올린다.
function bringUp(button) {
  if (!tallPhone()) return
  fitStage()
  const paper = $('paper'),
    fold = getComputedStyle(paper).position === 'sticky' ? paper.offsetHeight : 0,
    low = button.getBoundingClientRect().bottom - (innerHeight - fold)
  if (low > 0) window.scrollBy(0, low + 6)
}
const bareText = (html) => html.replace(/<[^>]*>/g, '')
// 저절로 넘길 때 글을 띄워 두는 시간. ‘보통’에서 한 글자에 0.13초, 아무리 짧아도 2.5초다.
const readSpan = (html, least = 2500) => Math.max(least, bareText(html).length * 130) * reading()
// 결과를 읽고 ‘확인’을 누르면 같은 그림 앞에서 성향만 크게 보여 준다. 여기서 껐다 켜면 결과부터 다시 읽는다.
const foundView = (nature, next) => () => {
  flowClear()
  const goes = flow.playing && autoOn(),
    wait = readSpan(nature)
  flow.shownAt = performance.now()
  $('stamp').innerHTML = ''
  $('caption').innerHTML = ''
  $('book').classList.remove(...trims)
  headUp = false
  $('under').innerHTML = `<div class="fl-result">${nature}${btn('확인', () => performance.now() - flow.shownAt > 400 * flow.warp && next(), 'gold wide fl-next' + (goes ? '' : ' still'))}</div>`
  $('under').querySelector('.fl-next').style.setProperty('--wait', wait + 'ms')
  sfx('success')
  fitStage()
  flowSync()
  if (goes) flowWait(wait, next).page = true
}
// 전화받는 부모 그림은 웃는 얼굴뿐이다. 큰일을 알리는 전화에서는 수화기 없이 근심하는 얼굴로 선다.
const sober = (v) => (v.tone === 'call' && v.place !== 'office' && /uneasy|quiet|startled|sulky|tears/.test(v.face) ? { ...v, tone: '' } : v)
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
      tag: scene.tag || '',
      who: scene.who || 'me',
      face: scene.face || { cheer: 'cheer', quiet: 'quiet', shy: 'shy', focus: 'focus' }[scene.mood] || '',
      tone: scene.tone || '',
      light: scene.light || '',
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
  for (const n of list) {
    const raw = nudges.find((x) => x.id === n.id)
    n.ask = notYet(raw, raw)
  }
  weighPicks(list, false)
  $('caption').innerHTML = `<div class="capHead">이번 달, 한 번은 내가 나설 수 있다</div><p class="fl-text">${tell(s, '보고만 있기 답답하면 하나를 골라서 한다. {아이}이/가 좋아할지 싫어할지는 해 봐야 안다.')}</p>`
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
  flow.shown = list
  drawMarks()
  // 읽을 글이 짧으니 바로 고르는 걸음으로 연다.
  if (innerWidth <= 810) setStep('pick')
}
// 눌러서 넘길 때는 엔터, 스페이스, 오른쪽 화살표가 모두 다음으로 넘긴다. 저절로 넘길 때 스페이스는 멈춤과 계속 가기,
// 오른쪽 화살표는 다음 줄이다. 숫자는 선택, 결과에서 엔터는 확인. game.js 가 화면을 다 갖춘 뒤에 부른다.
function flowBoot() {
  flow.tap = read('kipsi-tap', true) !== false
  document.addEventListener('visibilitychange', flowSync)
  document.addEventListener('keydown', flowKeys)
  // 그림과 요일 칸, 글 칸 어디를 눌러도 된다. 그 위에 놓인 이름표나 ‘내가 할게’는 제 일을 한다.
  $('left').addEventListener('click', (e) => {
    if (e.target.closest('.fl-ready')) return storyTap(true)
    if (e.target.closest('button')) return
    const box = e.target.closest('.frame, #week, #caption')
    // 막이 내려온 동안에는 그림 어디를 눌러도 넘어간다.
    if ($('book').classList.contains('curtain')) return $('under').querySelector('.fl-next')?.click()
    if (view !== 'flow') return box && (box === $('caption') || flow.step === 'read') && storyTap()
    if (box && (tapOn() || box === $('caption'))) flowSkip()
    else if (e.target === $('stage')) flowToggle()
  })
  // 자동으로 볼 때 결과 글을 짚고 있으면 그동안은 넘어가지 않는다.
  $('left').addEventListener('pointerdown', (e) => {
    if (view !== 'story' || !autoOn() || e.target.closest('button') || !$('under').querySelector('.fl-next:not(.still)')) return
    flow.grip = true
    flowSync()
  })
  for (const kind of ['pointerup', 'pointercancel'])
    addEventListener(kind, () => {
      if (!flow.grip) return
      flow.grip = false
      flowSync()
    })
  // 글을 빨리 눌러 넘기던 손이 새로 뜬 화면의 카드까지 고르지 않게 한다. 넘긴 뒤 0.7초, 그리고 쉬지 않고
  // 두드리는 동안(길어도 2.5초, 손으로 넘길 때는 3.5초)만 막는다. 새 화면의 단추를 여러 번 누르는 사람까지 막으면 안 된다.
  document.addEventListener(
    'click',
    (e) => {
      const now = performance.now()
      const since = (now - flow.skipped) / flow.warp,
        // 눌러서 넘기는 사람은 1초에 두세 번씩 누르며 지나가기도 한다.
        [gap, most] = tapOn() ? [450, 3500] : [300, 2500],
        drum = (now - flow.tapped) / flow.warp < gap && since < most,
        // ‘확인’을 두 번 누른 손이 같은 자리에 온 가족 줄을 펼쳐 날짜를 세우지 않게 한다.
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
  let wide = innerWidth
  addEventListener('resize', () => {
    if (s && view !== 'start') flowRoad()
    if (wide !== innerWidth && view === 'story') remark()
    wide = innerWidth
  })
}
// 보기의 표시는 폭에 맞춰 골라 둔 것이라, 폴드를 접거나 돌리면 그 폭에 맞게 다시 고른다. 그대로 두면 좁은 화면 밖으로 잘린다.
function remark() {
  const nodes = [...$('under').querySelectorAll('.fl-pick')]
  if (!flow.shown || nodes.length !== flow.shown.length) return
  nodes.forEach((n, i) => {
    const mark = n.querySelector('.fl-marks')
    if (!mark) return
    const { html, two, hid } = topMarks(flow.shown[i])
    mark.innerHTML = html
    mark.classList.toggle('two', !!two)
    n.classList.toggle('more', !!hid)
  })
  drawMarks()
}
function flowKeys(e) {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('pop').open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
  // 단추에 가 있을 때 스페이스는 그 단추를 누른다.
  const onButton = e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')
  if (e.code === 'Space' && view === 'flow' && !onButton) {
    e.preventDefault()
    return flowToggle()
  }
  if (view === 'flow' && (e.key === 'ArrowRight' || (e.key === 'Enter' && tapOn() && !onButton))) {
    e.preventDefault()
    return flowSkip()
  }
  const mine = view === 'flow' && $('week').querySelector('.fl-pass:not(.over) button')
  if (mine && e.key === 'Enter' && !onButton) return mine.click()
  if (view !== 'story') return
  if (flow.step === 'read' && /^[1-9 ]$|^Enter$|^ArrowRight$/.test(e.key) && !onButton) {
    e.preventDefault()
    return storyTap()
  }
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
