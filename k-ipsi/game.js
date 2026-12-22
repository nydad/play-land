'use strict'
const $ = (id) => document.getElementById(id)
const slot = 'kipsi-diaries-3',
  oldSlot = 'kipsi-diaries-2',
  archiveKey = 'kipsi-album-2'
let s = null,
  preview = false,
  view = 'start',
  H = [],
  timer = null,
  miniRun = null,
  problem = '',
  locked = false
// 저장 공간이 잠겨도 창을 열어 둔 동안은 이어서 할 수 있다.
const volatileCopies = new Map()
function read(k, def = null) {
  if (volatileCopies.has(k)) return structuredClone(volatileCopies.get(k))
  try {
    return JSON.parse(localStorage.getItem(k)) ?? def
  } catch {
    return def
  }
}
function put(k, obj) {
  try {
    localStorage.setItem(k, JSON.stringify(obj))
    volatileCopies.delete(k)
    if (!volatileCopies.size) problem = ''
  } catch {
    volatileCopies.set(k, structuredClone(obj))
    problem = '이 브라우저는 저장을 막고 있어요. 창을 닫으면 진행한 내용이 사라질 수 있어요.'
  }
}
function save() {
  if (!preview && s && view !== 'start') put(slot, s)
}
function btn(text, fn, cls = '', disabled = false, title = '') {
  const n = H.push(fn) - 1
  return `<button type="button" data-click="${n}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${text}</button>`
}
function select(key, name, values, current) {
  return `<label>${name}<select id="${key}">${values
    .map((v, i) => {
      const [num, title] = Array.isArray(v) ? v : [i, v]
      return '<option value="' + num + '" ' + (num === current ? 'selected' : '') + '>' + title + '</option>'
    })
    .join('')}</select></label>`
}
const noteBox = (v, cls = 'note') => `<div class="${cls}">${v}</div>`
const stack = (text) => '<div class="stack">' + text + '</div>'
const row = (text) => '<div class="row">' + text + '</div>'
const times = (v) => (v > 0 ? '+' : '') + round(v)
const diff = (v) => '<b class="' + (v >= 0 ? 'positive' : 'negative') + '">' + times(v) + '</b>'
const field = (name, content) => `<div class="space"><span>${name}</span><b>${content}</b></div>`
function header(tag, title) {
  return '<div class="tag">' + tag + '</div><h1>' + title + '</h1>'
}
// 단추의 할 일(H)은 비우지 않는다. 화면을 여는 함수의 인자 안에서 만든 단추도 살아 있어야 한다.
function resetView(type = 'game', top = true) {
  flowClear()
  view = type
  clearInterval(timer)
  timer = null
  if ($('pop').open) $('pop').close()
  $('paper').className = ''
  $('book').dataset.view = type
  $('book').classList.remove('fl-all')
  delete $('book').dataset.mood
  if (top) window.scrollTo(0, 0)
}
function write(html) {
  $('paper').innerHTML = html
}
// 큰 모니터에서는 글자와 그림을 같은 비율로 키워 화면을 채운다. 칸 그림이 뭉개지지 않게 1/8씩만 키운다.
let zoom = 1
function fitZoom() {
  const root = document.documentElement,
    by = Math.floor(Math.min(innerWidth / 1280, innerHeight / 780) * 8) / 8
  zoom = innerWidth > 810 ? Math.max(1, Math.min(1.5, by)) : 1
  root.style.setProperty('--zoom', zoom)
  root.classList.toggle('low', innerWidth >= 1100 && innerHeight / zoom <= 900)
}
// 글과 단추가 한 화면에 들어오도록, 모자란 만큼 무대 높이를 줄인다.
function fitStage() {
  const left = $('left'),
    frame = left.querySelector('.frame'),
    big = getComputedStyle($('book')).zoom || 1,
    // 브라우저마다 키운 만큼을 재는 값에 넣기도 하고 빼기도 한다.
    ratio = frame.getBoundingClientRect().width / frame.offsetWidth || 1,
    full = (frame.clientWidth * 9) / 16,
    others = [...left.children].filter((n) => n !== frame && n.offsetHeight).at(-1),
    below = others ? (others.getBoundingClientRect().bottom - frame.getBoundingClientRect().bottom) / ratio : 0,
    top = $('shell').offsetTop,
    phone = matchMedia('(max-width: 810px)').matches,
    height = innerHeight / big,
    // 글 옆의 종이가 길어 보기가 화면 밖으로 밀리면, 종이를 그림 위로 끌어 올린다. 휴대폰에서는 그림을 더 낮춘다.
    two = $('caption').querySelector('.fl-two'),
    lifted = two?.lift || 0,
    room = height - top - below - lifted - (phone ? 14 : 20),
    least = phone ? (two ? 112 : 150) : height < 700 ? 150 : height > 800 ? 210 : 172,
    stage = Math.round(Math.max(least, Math.min(full, room)))
  frame.style.setProperty('--stage', stage + 'px')
  if (!two || phone) return
  const [text, box] = two.children,
    lift = Math.round(Math.max(0, Math.min(least - room, box.offsetHeight - text.offsetHeight, stage - 56)))
  if (Math.abs(lift - lifted) < 2) return
  two.lift = lift
  two.style.setProperty('--lift', lift + 'px')
  two.classList.toggle('up', lift > 0)
}
function modal(title, body) {
  $('inside').innerHTML =
    '<div class="space"><h2>' + title + '</h2>' + btn('닫기', () => setClose(), 'icon') + '</div>' + body
  if (!$('pop').open) $('pop').showModal()
  miniRun?.clock?.sync?.()
  flowSync()
  $('pop').scrollTop = 0
}
function setClose() {
  if ($('pop').open) $('pop').close()
}
// 수첩을 닫으면 멈춰 있던 날짜가 다시 흐른다.
$('pop').addEventListener('close', () => {
  miniRun?.clock?.sync?.()
  flowSync()
})
function ask(title, text, fn, ok = '확인') {
  modal(
    title,
    '<p>' +
      text +
      '</p>' +
      row(
        btn('아니요', setClose) +
          btn(
            ok,
            () => {
              setClose()
              fn()
            },
            'gold',
          ),
      ),
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-click]')
  if (!b || b.disabled || locked || !b.isConnected) return
  const handle = H[+b.dataset.click]
  if (!handle) return
  locked = true
  try {
    if (view !== 'race') sfx('tap')
    handle()
  } finally {
    locked = false
  }
})
function meter(label, n, shade = '') {
  return `<div>${label} <b>${Math.round(n)}</b><div class="meter"><span class="${shade}" style="width:${limit(n)}%"></span></div></div>`
}
function goHome() {
  save()
  home()
}
// 누를 때마다 켬, 작게, 끔으로 돈다.
const soundName = () => {
  const loud = typeof Sound === 'undefined' ? 0 : Sound.level()
  return loud > 0.5 ? '소리 켬' : loud ? '소리 작게' : '소리 끔'
}
function soundToggle() {
  if (typeof Sound === 'undefined') return
  Sound.set(Sound.level() > 0.5 ? 0.4 : Sound.on() ? 0 : 1)
  $('sound-toggle').textContent = soundName()
  if (Sound.on()) sfx('good')
}
function navBar() {
  const sound = btn(
    '<span id="sound-toggle">' + soundName() + '</span>',
    soundToggle,
  )
  $('nav').innerHTML =
    (view === 'start' ? btn('하는 법', help) : btn('수첩', () => notebook()) + btn('처음으로', goHome)) + sound
  // 진행 중에는 저장이 막혔을 때만 아래 줄을 쓴다. 하는 법은 수첩에도 있다.
  $('foot').innerHTML = problem
    ? '<span>' + problem + '</span>' + btn('하는 법', help)
    : view === 'start'
      ? '<span>PLAY LAND</span>'
      : ''
}
function show(scene, who, line, extra = '', opts = {}) {
  resetView(opts.view || 'game', !opts.still)
  navBar()
  setScene(s, scene)
  $('time').textContent = opts.date || stamp(s)
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  const quick = btn(
    '아래로 ↓',
    () => {
      $('paper').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })
      $('paper').focus({ preventScroll: true })
    },
    'jump',
  )
  $('caption').innerHTML = `<div class="capHead">${who} ${quick}</div>${line}`
  $('under').innerHTML = extra || homeLine()
  if (s && view !== 'start') flowRoad()
}
// 시험이나 원서 화면에는 가족 판이 없다. 자리가 넉넉하면 그림 아래에 세 식구의 형편을 한 줄로 보여 준다.
const roomy = matchMedia('(min-width: 1100px) and (min-height: 740px)')
const homeLine = () => (s && !s.end && view === 'game' && roomy.matches && typeof familyStrip === 'function' ? familyStrip(s) : '')
// 지금 일을 마치고 다음으로. front 를 주면 그 일이 바로 이어진다.
function done(front) {
  s.queue.shift()
  if (front) s.queue.unshift({ week: s.week, ...(typeof front === 'string' ? { kind: front } : front) })
  miniRun = null
  render()
}
function complete(title, body, fx = '', scene = { place: 'living', who: 'me' }, next = null, saveNote = true) {
  if (saveNote) note(s, tell(s, title), tell(s, body), scene.place ?? 'living')
  if (next)
    s.queue.splice(1, 0, { week: s.week, ...(typeof next === 'string' ? (storyOf(next) ? { kind: 'story', id: next } : { kind: next }) : next) })
  s.queue[0] = { kind: 'receipt', week: s.week, title: tell(s, title), body, fx, scene }
  render()
}
const viewTable = () => ({
  season: seasonView,
  story: storyView,
  receipt: receiptView,
  holiday: holidayView,
  stageday: stageDayView,
  photo: photoView,
  move: () => {
    s.queue.shift()
    moveView()
  },
  boxes: boxesView,
  notice: verificationView,
  deadline: deadlineView,
  winterStage: winterStageView,
  school: schoolView,
  placement: placementView,
  course: courseView,
  term: termView,
  mock: mockView,
  apply: applyView,
  regular: regularView,
  exam: examView,
  decisions: decisionsView,
  end: endChoice,
  retake: retakeView,
  clash: clashView,
  additional: additionalView,
  recommend: recommendView,
  audition: auditionView,
  shortlist: shortlistView,
  pray: prayView,
  clinic: clinicView,
  talk: talkView,
  route: routeView,
  rubric: rubricView,
  experiment: experimentView,
  rush: rushView,
  interview: interviewView,
  essay: essayView,
  wait: waitView,
})
function render() {
  if (view === 'start') view = 'game'
  save()
  if (s.end) return endingView()
  const item = current(s)
  if (!item) return flowView()
  const open = viewTable()[item.kind]
  if (!open) {
    // 모르는 일이 남아 있어도 게임이 멈추지는 않게 한다.
    s.queue.shift()
    return render()
  }
  if (item.kind === 'pray' && Number.isInteger(item.site)) return calmView(item.site)
  open(item)
}
// 1.0 에서 하던 가족을 새 달력으로 옮긴다. 원서 철에 들어선 가족은 옮기지 못한다.
function adoptOld(old) {
  if (!old || old.version === 3 || !(old.turn < 114) || !old.family) return null
  try {
    const z = makeFamily({ ...old.family, name: old.name, area: old.area }, old.seed)
    const keep = [
      ...skills,
      ...['현금', 'debt', '체력', '배우자', '부부', '예민', '신뢰', '다른신뢰', '열정', '피로', '스트레스', '집중', '자율', '친구', '성실', '행운'],
      ...['temper', 'aptitude', 'affinity', 'interests', 'salary', 'school', 'schoolArea', 'commute', 'subjects', 'joints', 'crossTerms'],
      ...['academic', 'grades', 'marks', 'mock', 'portfolio', 'review', 'credits', 'attendance', 'examPractice', 'aid', 'residences'],
      ...['recommendations', 'album', 'log'],
    ]
    for (const k of keep) if (old[k] !== undefined) z[k] = structuredClone(old[k])
    z.turn = Math.max(START, old.turn)
    z.wish = wants(z)
    z.board = planBoard(z, 'balance')
    issueMonth(z)
    if (!z.queue.some((q) => q.kind === 'season')) {
      z.wishDir = wantedDir(z)
      z.queue.unshift({ kind: 'season', week: 0 })
    }
    return z
  } catch {
    return null
  }
}
{
  const watch = new ResizeObserver(fitStage)
  for (const id of ['left', 'week', 'caption', 'under']) watch.observe($(id))
  addEventListener('resize', () => {
    fitZoom()
    fitStage()
  })
  fitZoom()
}
flowBoot()
artLoad()
home()
