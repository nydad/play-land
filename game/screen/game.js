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
  locked = false,
  // 휴대폰에서 긴 이야기를 볼 때 맨 윗줄을 넘겨 두었나, 접힌 가족 줄의 높이는 얼마인가
  headUp = false,
  barSize = 0
// 저장 공간이 잠겨도 창을 열어 둔 동안은 이어서 할 수 있다.
const volatileCopies = new Map(),
  blockedNote = nativeApp.on
    ? '휴대폰에 저장할 자리가 모자라요. 앱을 끄면 지금까지 한 것이 사라질 수 있어요.'
    : '이 브라우저는 저장을 막고 있어요. 창을 닫으면 진행한 내용이 사라질 수 있어요.'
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
    problem = blockedNote
  }
}
// 같은 게임을 창 둘로 열면 나중에 이어 한 창만 저장한다. 옛 창은 가만히 두어도 날짜가 흐르므로,
// 그대로 두면 새 창에서 키운 몇 달을 옛 기록으로 덮어 버린다.
const seatKey = 'kipsi-seat',
  windowId = [...crypto.getRandomValues(new Uint32Array(2))].join('-')
let seated = false,
  leaving = false
const taken = () => seated && ![null, windowId].includes(read(seatKey))
function save() {
  if (preview || !s || view === 'start') return
  if (taken()) return giveUp()
  if (!seated) put(seatKey, windowId)
  seated = true
  s.round ||= roundOf(s)
  put(slot, s)
  keepsafe.saved(s)
  if (typeof shop !== 'undefined') shop.tick(s)
}
function giveUp() {
  if (leaving) return
  leaving = true
  // 부른 쪽이 하던 일을 마친 다음에 화면을 바꾼다.
  setTimeout(() => {
    leaving = false
    if (view === 'start') return
    flowClear()
    miniRun = null
    home(true)
    modal(
      '다른 창에서 이어 하고 있어요',
      '<p>그래서 이 창은 멈췄어요. ‘이어하기’를 누르면 그 창에서 하던 데부터 이어서 할 수 있어요.</p>' +
        btn('알겠어요', () => setClose(), 'gold wide'),
    )
  })
}
addEventListener('storage', (e) => e.key === seatKey && taken() && giveUp())
// 뒤로 가기로 되살아난 창은 위의 알림을 못 받는다.
addEventListener('pageshow', (e) => e.persisted && taken() && giveUp())
function btn(text, fn, cls = '', disabled = false, title = '') {
  const n = H.push(fn) - 1
  return `<button type="button" data-click="${n}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${text}</button>`
}
const noteBox = (v, cls = 'note') => `<div class="${cls}">${v}</div>`
const stack = (text) => '<div class="stack">' + text + '</div>'
const row = (text) => '<div class="row">' + text + '</div>'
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
  $('book').classList.remove('fl-all', 'thin', 'ad-one', 'fin-one', 'fin-later', 'fin-text', 'fin-short', 'dare', ...trims)
  // 한 장씩 넘기는 화면(admissions.js 의 arrange)이 붙인 이름표와 ‘다시 보기’ 단추를 뗀다. 남아 있으면 그 화면의 작은 그림이 다음 화면에도 그대로 간다.
  for (const n of [$('caption'), $('under'), $('left').querySelector('.frame')]) n?.classList.remove('ad-off', 'ad-only')
  document.querySelector('.frame .ad-back')?.remove()
  $('caption').style.maxHeight = ''
  $('book').classList.remove('curtain', 'shut')
  setStep('')
  downButton.hidden = true
  flow.grip = false
  delete $('book').dataset.mood
  delete $('book').dataset.game
  // 계절 화면의 걸음 표시. 남겨 두면 휴대폰에서 그 계절 내내 도장과 큰일 이름(#stamp)이 안 보인다.
  if (type !== 'season') {
    delete $('book').dataset.sn
    delete $('book').dataset.sm
  }
  $('auto-spot').innerHTML = ''
  $('why').innerHTML = ''
  // 이어지는 일의 이름표는 날짜가 흐를 때와 이야기 앞에서만 보인다.
  if (['flow', 'story'].includes(type) && s) drawAffair(false)
  else $('affair').innerHTML = ''
  if (type === 'start') seated = false
  if (top || headUp) window.scrollTo(0, 0)
  headUp = false
  // 새 글의 길이를 재기 전에 화면이 먼저 그려지면 그림이 한 번 출렁인다.
  if (type === 'story') requestAnimationFrame(fitStage)
}
function write(html) {
  $('paper').innerHTML = html
}
// ‘글자 크게’. 휴대폰에서는 화면 폭을 조금 좁게 알려서 글자와 단추가 함께 커지게 한다. 줄 바꿈과 그림 높이가 모두 그 폭으로 다시 재어진다.
const bigKey = 'kipsi-big',
  bigText = () => read(bigKey) === true,
  textName = () => (bigText() ? '글자 크게' : '글자 보통'),
  screenTag = document.querySelector('meta[name="viewport"]'),
  plainScreen = screenTag?.content
// 펼친 폴더블과 작은 태블릿은 폭이 811px 를 겨우 넘거나 키가 낮다. 두 칸 화면은 960x630 부터 제대로 앉으므로, 모자란 만큼 화면 폭을 넓게 알려 전체를 조금 작게 그린다.
const seat = { width: 960, height: 630, least: 0.8 }
// 지금 창의 진짜 크기. 우리가 줄이거나 손가락으로 키운 만큼을 되돌려 센 값이라, 화면 폭을 어떻게 알려도 같은 값이 나온다. 그래서 고친 값이 다시 저를 바꾸며 맴돌지 않는다.
// 기기 크기(screen)를 쓰면 창을 반으로 나눴을 때 틀리고, 키를 innerHeight 로 재면 주소창이 접힐 때마다 글자 크기가 바뀐다.
function realSize() {
  const eye = window.visualViewport,
    page = document.documentElement,
    wide = Math.round(eye ? eye.width * eye.scale : innerWidth)
  return [wide, Math.round((page.clientHeight * wide) / page.clientWidth)]
}
let fitWide = 0
function fitText() {
  if (!screenTag) return
  const [wide, tall] = realSize(),
    tell = (width) => `width=${width},initial-scale=${(wide / width).toFixed(3)},viewport-fit=cover`
  // 이름을 적는 동안 올라온 자판 때문에 창이 낮아진 것은 세지 않는다.
  if (wide === fitWide && document.activeElement?.matches('input, textarea')) return
  fitWide = wide
  // ‘글자 크게’를 켜면 폭을 좁게 알린다. 작은 태블릿은 두 칸을 접고 휴대폰 화면으로 바꿔야 글자가 정말 커진다. 휴대폰보다 큰 화면은 키가 530 은 남게 한다.
  const large = Math.min(810, Math.max(326, Math.round(wide / 1.15), wide > 500 ? Math.round((wide * 530) / tall) : 0)),
    k = wide > 810 && tall > 480 ? Math.max(seat.least, Math.min(1, wide / seat.width, tall / seat.height)) : 1
  let want = plainScreen
  if (bigText() && (wide <= 500 || (wide <= 810 ? tall > 540 : k < 0.99))) want = tell(large)
  else if (k < 0.99) want = tell(Math.round(wide / k))
  if (screenTag.content !== want) screenTag.content = want
}
document.addEventListener('focusout', () => setTimeout(fitText, 500))
function textToggle() {
  put(bigKey, !bigText())
  fitText()
  fitZoom()
  fitStage()
  for (const n of document.querySelectorAll('.big-text')) n.textContent = textName()
}
const textButton = () => btn(textName(), textToggle, 'big-text', false, '누를 때마다 보통과 크게로 바뀌어요')
// 큰 모니터에서는 글자와 그림을 같은 비율로 키워 화면을 채운다. 칸 그림이 뭉개지지 않게 1/8씩만 키운다.
let zoom = 1
function fitZoom() {
  const root = document.documentElement,
    by = Math.floor(Math.min(innerWidth / 1280, innerHeight / 780) * 8) / 8
  zoom = innerWidth > 810 ? Math.max(1, Math.min(1.5, by)) + (bigText() ? 0.125 : 0) : 1
  root.style.setProperty('--zoom', zoom)
  root.classList.toggle('big-pc', innerWidth > 810 && bigText())
  // 펼친 폴드(960x631 로 그린다)도 낮은 노트북처럼 줄 사이를 좁힌다.
  root.classList.toggle('low', innerWidth > 810 && innerHeight / zoom <= (innerWidth < 1100 ? 720 : 900))
}
// 휴대폰에서 자리가 모자랄 때 하나씩 접는 차례: 가족 줄, 글 사이, 그림. 그래도 모자라면 이미 읽은 글을 밀어 보는 칸으로 만든다.
const trims = ['bare', 'tight', 'gone']
// 글과 단추가 한 화면에 들어오도록, 모자란 만큼 무대 높이를 줄인다.
function fitStage() {
  // 큰일이 터진 날은 그림이 화면을 꽉 채우고 있다(flow.js 의 curtain).
  if ($('book').classList.contains('curtain')) return void (downButton.hidden = true)
  const left = $('left'),
    frame = left.querySelector('.frame'),
    big = getComputedStyle($('book')).zoom || 1,
    // 브라우저마다 키운 만큼을 재는 값에 넣기도 하고 빼기도 한다.
    ratio = frame.getBoundingClientRect().width / frame.offsetWidth || 1,
    phone = matchMedia('(max-width: 810px)').matches,
    // 휴대폰의 흐르는 화면과 이야기에서는 양옆을 조금 자르고 키를 더 높인다. 얼굴이 그만큼 커진다.
    tall = phone && ['story', 'flow'].includes($('book').dataset.view),
    full = frame.clientWidth * (tall ? 0.8 : 9 / 16),
    // 흐르는 화면에서는 글과 버튼이 나란히 놓인다. 그림 아래에서 가장 낮은 끝을 찾는다.
    // 이야기의 보기는 떠오르는 동안 제자리보다 낮게 재지므로 하나씩 재지 않는다.
    floors = [...left.children, ...($('book').dataset.view === 'flow' ? $('under').children : [])]
      // 자동으로 볼 때는 보기를 감추지 않는다. 읽는 동안만 화면 밖에 두고 그림을 크게 둔다.
      .filter((n) => n !== frame && n.offsetHeight && !(n.id === 'under' && flow.step === 'read' && autoOn()))
      .map((n) => n.getBoundingClientRect().bottom),
    below = floors.length ? (Math.max(...floors) - frame.getBoundingClientRect().bottom) / ratio : 0,
    top = $('shell').offsetTop,
    reading = phone && $('book').dataset.view === 'story',
    picking = reading && flow.step === 'pick',
    fold = tall && $('paper').querySelector('.fp'),
    // 자동 플레이를 켜면 화면 맨 아래 한 줄은 없는 자리다.
    height = (innerHeight - autoRoom()) / big,
    // 글 옆의 종이가 길어 보기가 화면 밖으로 밀리면, 종이를 그림 위로 끌어 올린다. 휴대폰에서는 그림을 더 낮춘다.
    two = $('caption').querySelector('.fl-two'),
    pulled = two?.lift || 0
  // 휴대폰에서는 접힌 가족 줄이 화면 맨 아래를 덮는다. 그만큼은 없는 자리로 친다.
  const folded = fold?.offsetParent && getComputedStyle(fold.parentElement).position === 'sticky'
  if (folded && fold.dataset.open !== 'true') {
    barSize = fold.parentElement.offsetHeight
    $('book').style.setProperty('--strip', barSize + 'px')
  }
  // 아이폰 홈 막대가 있는 만큼 화면 바닥이 올라온다. 접힌 가족 줄은 그 자리까지 제 바탕으로 덮는다.
  const foot = parseFloat(getComputedStyle($('book')).paddingBottom) || 0,
    tail = reading ? (folded ? 14 : foot) : phone ? 24 + (folded ? 0 : Math.max(0, foot - 12)) : 20
  const room = height - top - below - pulled - (folded ? barSize : 0) - tail,
    // 이야기가 길면 맨 윗줄을 화면 위로 넘겨 자리를 번다. 손으로 끌어 내리면 다시 보인다.
    over = reading && room < full - top + 6 ? top - 6 : 0
  const book = $('book').classList,
    gone = book.contains('gone'),
    spare = room + over,
    // 그림이 이만큼은 남아야 한다. 화면 높이의 열에 셋이고, 작은 휴대폰에서도 얼굴이 보이는 150 이다.
    // 초등과 중학교는 그림이 조금 작아도 글과 보기를 한 번에 다 보인다. 누르는 수가 준다.
    good = Math.min(full * 0.8, s && early(s) ? 126 : Math.max(150, height * 0.3))
  // 그림이 웬만큼 큰 채로 글과 보기가 다 들어오면 한 걸음에 다 보인다. 가족 줄을 접어서 들어오면 접는다.
  // 그래도 안 되면 읽는 걸음과 고르는 걸음으로 나눈다. 앞의 아이 때 읽은 이야기는 고르는 걸음부터 연다.
  if (flow.step === null) {
    if (reading && spare < good && !book.contains('bare')) {
      book.add('bare')
      return fitStage()
    }
    if (!reading || spare >= good) setStep('')
    else {
      book.remove('bare')
      setStep(flow.again && !lying() ? 'pick' : 'read')
      return fitStage()
    }
  }
  // 가족 줄부터 접고, 그래도 모자라면 글 사이를 좁히고, 고르는 걸음에서는 마지막에 그림까지 접는다.
  const told = reading && !!$('under').querySelector('.fl-next'),
    trim = trims.slice(0, picking ? 3 : 2).find((name) => !book.contains(name)),
    need = { bare: picking ? full : good, tight: 150, gone: 76 }[trim]
  if (reading && trim && spare < need) {
    book.add(trim)
    return fitStage()
  }
  // 작은 휴대폰에서 다 줄이고도 ‘알게 된 것’이 ‘확인’ 밑에 깔리면 덜 움직인 막대부터 뺀다. 뺀 값은 가족 판에 있다.
  if (told && phone && !trim && spare < 75) {
    const box = $('under').querySelector('.fl-result'),
      rows = [...(box?.querySelectorAll('.fl-gauges > li:not(.fl-gnote)') || [])],
      note = box?.querySelector('.fl-gnote'),
      last = rows.length > (box?.querySelector('.fl-pips') ? 1 : 2) && rows.at(-1),
      // 큰 막대가 있는 날은 덜 움직인 막대가 따로 없다. 알게 된 것에 붙은 덧말부터 뺀다.
      wide = box?.querySelector('.fl-big') && (box.querySelector('.learn small:not(.fl-sense)') || box.querySelector('.fl-heat > span')),
      out = box?.querySelector('.fl-cause') || (note && note.dataset.lv !== 'bad' && note) || last || note || box?.querySelector('.fl-gauges ~ .chipRow') || wide
    if (out) {
      if (out === last && last.nextElementSibling) last.nextElementSibling.remove()
      if (out.previousElementSibling?.tagName === 'BR') out.previousElementSibling.remove()
      out.remove()
      return fitStage()
    }
  }
  if (gone && spare < -1) $('caption').style.maxHeight = Math.max(110, $('caption').offsetHeight + spare) + 'px'
  // 흐르는 화면은 네 버튼이 먼저다. 아주 작은 휴대폰에서는 그림이 더 줄어든다.
  // 보기가 어차피 화면 아래로 넘치는 긴 이야기에서는 그림을 줄여도 얻는 것이 없다. 얼굴이 보일 만큼 남긴다.
  // 읽는 걸음에서 그림을 조금만 더 줄이면 ‘고르기’까지 다 들어오는 때에는 줄인다. 걸치면 그 단추가 떠 있는 줄에 덮인다.
  const small = gone ? 0 : reading && flow.step === 'read' && spare >= 84 && spare < 112 ? 84 : picking || (told && book.contains('tight')) ? 76 : fold && !reading ? 84 : reading && !two && room + over < 82 ? 168 : two || over || fold ? 112 : 150,
    least = phone ? small : book.contains('tight') ? 102 : height < 700 ? 150 : height > 800 ? 210 : 172,
    // 얼굴도 안 보일 만큼 얇으면 아예 뺀다.
    high = Math.round(Math.max(least, Math.min(full, spare))),
    // 놀이 설명처럼 종이가 그림 밑에 오는 휴대폰 화면. 그림을 조금 줄여서 종이 끝까지 다 들어올 때에만 줄인다.
    sheet = phone && $('book').dataset.view === 'game' && $('paper').offsetHeight
      ? Math.floor(height - top - ($('shell').getBoundingClientRect().bottom - frame.getBoundingClientRect().bottom) - 2)
      : 0,
    stage = gone && high < 44 ? 0 : sheet >= 104 ? Math.min(high, sheet) : high
  // 낮은 노트북에서 그림을 다 줄이고도 모자라면 보기의 말과 효과를 한 줄에 놓는다. 결과 화면에서는 그림을 조금 더 줄여 막대 끝줄이 ‘확인’ 밑에 가리지 않게 한다.
  if (!phone && room < least && !book.contains('tight') && $('under').querySelector('.fl-read, .fl-next')) {
    book.add('tight')
    return fitStage()
  }
  // 줄어들 때는 바로 줄인다. 서서히 줄면 그동안 화면이 넘쳐 스크롤 막대가 번쩍인다.
  // 맨 윗줄을 넘겨야 할 때도 바로 바꾼다. 서서히 커지는 동안에는 넘길 길이가 모자라 ‘계속’이 가려진 채로 남는다.
  // 다 읽고 누른 때만은 그림이 줄어드는 것이 보여야 무엇이 올라왔는지 안다. 긴 문자를 읽고 와서 그림이 도로 커질 때는 바로 바꾼다.
  const slide = picking && performance.now() < flow.slideTill && stage < frame.offsetHeight
  frame.style.transition = !slide && (over || stage < frame.offsetHeight) ? 'none' : ''
  book.toggle('thin', picking && stage < 140)
  book.toggle('lowpic', phone && $('book').dataset.view === 'flow' && stage < 130)
  frame.style.setProperty('--stage', stage + 'px')
  // 폴드를 눕힌 낮은 화면에서는 남은 자리만큼만 그림을 키운다(flow.css).
  frame.style.setProperty('--room', Math.floor(room - 4) + 'px')
  frame.style.setProperty('--sheet', sheet >= 104 ? sheet + 'px' : 'none')
  // 그림을 다 키우고도 자리가 남으면 접힌 가족 줄을 화면 맨 아래로 내린다.
  if (fold)
    $('paper').style.setProperty('--rest', Math.max(0, Math.floor(room - stage) - (reading ? 10 : 3)) + 'px')
  if (over && !headUp) window.scrollTo(0, over)
  headUp = over > 0
  showDown()
  if (!two || phone) return
  const [text, box] = two.children,
    lift = Math.round(Math.max(0, Math.min(least - room, box.offsetHeight - text.offsetHeight, stage - (book.contains('tight') ? 14 : 56))))
  if (Math.abs(lift - pulled) < 2) return
  two.lift = lift
  two.style.setProperty('--lift', lift + 'px')
  two.classList.toggle('up', lift > 0)
}
// 휴대폰에서 고를 것이 화면 아래에 있으면 눌러서 내려가는 단추를 띄운다. 옆으로 돌렸을 때도 띄운다. 저절로 내려가면 읽던 글을 놓친다.
const downButton = document.createElement('button')
downButton.id = 'down'
downButton.type = 'button'
downButton.hidden = true
$('book').append(downButton)
const noDown = ['start', 'prologue', 'flow', 'race']
function rowsBelow() {
  if ((innerWidth > 810 && innerHeight > 430) || noDown.includes(view) || autoOn() || !s || s.end || miniRun) return []
  const rows = [...document.querySelectorAll('#under button, #paper button')].filter((n) => n.offsetHeight && !n.closest('.fp') && !n.matches('.text, .fl-detail'))
  // 단추가 화면에 붙어 다니는 화면에서는 늘 보이므로 알릴 것이 없다. 글이 길어 아직 안 보일 때만 알린다.
  // 아래에서 올라온 판(이사 계약서)은 화면에 붙어 있다. 그 위에 겹쳐 뜨면 계약 단추를 가린다.
  for (const n of rows)
    for (let p = n; p && p.id !== 'shell'; p = p.parentElement) {
      const at = getComputedStyle(p).position
      if (at === 'fixed' || (at === 'sticky' && p.getBoundingClientRect().top < innerHeight - 20)) return []
    }
  return rows
}
function showDown() {
  const rows = rowsBelow(),
    last = rows.at(-1),
    // 휴대폰에서는 이 단추가 화면 맨 아래 한 줄을 차지한다. 거기 걸친 보기는 아직 안 보이는 것으로 친다.
    low = (n) => n.getBoundingClientRect().bottom > innerHeight + (n === last ? 4 : innerWidth > 810 ? 4 : -48)
  downButton.hidden = !last || !low(last)
  if (downButton.hidden) return
  const text = rows.length < 2 ? '아래로 ▼' : rows.every(low) ? '고르러 내려가기 ▼' : '아래에 더 있어요 ▼'
  if (downButton.textContent !== text) downButton.textContent = text
}
downButton.addEventListener('click', () => {
  const rows = rowsBelow(),
    last = rows.at(-1)
  if (!last) return
  const first = rows.find((n) => n.parentElement === last.parentElement).getBoundingClientRect(),
    by = Math.min(last.getBoundingClientRect().bottom - innerHeight + 16, Math.max(120, first.top - 56))
  sfx('tick')
  scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' })
})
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
// 창을 띄워 둔 채 폴드를 접었다 폈으면 뒤에 있는 화면은 아직 앞의 모양이다. 창을 닫을 때 새 폭에 맞춘다. foldedAt 은 창이 떠 있는 동안 바뀌기 전의 폭이다.
let foldedAt = 0
$('pop').addEventListener('close', () => {
  miniRun?.clock?.sync?.()
  flowSync()
  const turned = foldedAt && foldedAt > 810 !== innerWidth > 810
  foldedAt = 0
  if (!turned || !s) return
  // 원서와 발표는 두 모양을 다르게 짜서 다시 그려야 한다.
  if (view === 'game' && $('paper').querySelector('.ad-head')) render()
  dispatchEvent(new Event('resize'))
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
// 손이 두 번 닿으면 둘째 누름이 바뀐 화면의 같은 자리 버튼에 들어가 한 걸음을 통째로 건너뛴다.
// 방금 누른 자리에 새로 놓인 버튼은 잠깐 못 누르게 한다. 놀이는 빨리 누르는 게 일이라 그대로 두고,
// 흐르는 화면의 네 버튼은 누를 때마다 다시 그려지니 저희끼리는 이어 눌러도 된다.
let lastTap = { t: -1e4, x: 0, y: 0 }
function bounced(e, b) {
  if (!e.detail || view === 'race') return false
  const { clientX: x, clientY: y, timeStamp: t } = e,
    bar = !!b.closest('.fl-bar'),
    twice =
      t - lastTap.t < 300 &&
      Math.hypot(x - lastTap.x, y - lastTap.y) < 24 &&
      b !== lastTap.b &&
      !(bar && lastTap.bar)
  if (!twice) lastTap = { t, x, y, b, bar }
  return twice
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-click]')
  if (!b || b.disabled || locked || !b.isConnected || bounced(e, b)) return
  const handle = H[+b.dataset.click]
  if (!handle) return
  locked = true
  try {
    if (view !== 'race') sfx('tap')
    handle()
  } catch (error) {
    // 버튼이 다시 그린 화면이 잘못됐을 때도 게임이 멎지 않게 한다. 창 안의 일은 뒤에 있는 화면과 상관없다.
    const item = s && !$('pop').open && !['start', 'prologue'].includes(view) && current(s)
    if (!item) throw error
    rescue(error, item)
  } finally {
    locked = false
  }
})
// 엔터를 누르고 있으면 새로 뜬 화면의 버튼까지 줄줄이 눌린다.
document.addEventListener(
  'keydown',
  (e) =>
    e.repeat && e.key === 'Enter' && view !== 'race' && e.target.matches?.('button') && e.preventDefault(),
  true,
)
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
  for (const n of document.querySelectorAll('#sound-toggle, .mn-sound')) n.textContent = soundName()
  if (Sound.on()) sfx('good')
}
function navBar() {
  // 휴대폰에서는 소리 단추가 메뉴 안에 있다. 그만큼 길 표지와 두 단추가 커진다.
  const sound = view !== 'start' && handset() ? '' : btn('<span id="sound-toggle">' + soundName() + '</span>', soundToggle)
  $('nav').innerHTML =
    (view === 'start'
      ? btn('하는 법', help)
      : btn('수첩', () => notebook()) + btn('메뉴', () => menuView())) + sound
  // 진행 중에는 저장이 막혔을 때만 아래 줄을 쓴다. 하는 법은 수첩에도 있다.
  $('foot').innerHTML = problem
    ? '<span>' + problem + '</span>' + btn('하는 법', help)
    : ''
}
// 글 넘기기와 맡기기는 이 기기에서 하는 모든 판에 함께 쓰인다. 저장 이름은 flow.js 와 같다.
function setPace(n) {
  setTurn(n)
  menuView('.mn-pace .on')
}
// 창을 새로 그려도 키보드로 고른 자리(at)는 그대로 둔다.
function menuView(at) {
  const lent = !!handed(),
    flows = passes(),
    now = turnNow()
  // 자동 플레이가 대신 눌러 주는 동안에는 ‘눌러서’를 고를 일이 없다.
  const speeds = turnNames.map((name, n) =>
    n || !autoOn()
      ? btn(n ? name : '눌러서 넘기기', () => setPace(n), n === now ? 'on' : '').replace(
          '>',
          ` data-turn="${n}" role="radio" aria-checked="${n === now}">`,
        )
      : '',
  )
  const pass = btn(
    `<span><b>작은 일은 저절로 지나가기</b><small>${
      flows
        ? '준비물이나 반찬 같은 일은 멈추지 않고 지나가요. 직접 고르고 싶은 날에는 ‘내가 정하기’를 누르면 돼요.'
        : '지금은 작은 일도 전부 멈춰서 내가 골라요.'
    }</small></span><i aria-hidden="true"></i>`,
    () => {
      put(passKey, !flows)
      menuView('.mn-switch')
    },
    'mn-switch' + (flows ? ' on' : ''),
  ).replace('>', ` role="switch" aria-checked="${flows}">`)
  const hand =
    pass +
    (flows
      ? btn(
          `<span><b>${tell(s, '작은 일은 {짝}에게 맡기기')}</b><small>${tell(
            s,
            on(s, 'separate')
              ? '지금은 따로 지내서 맡길 수 없어요. 켜 두면 다시 같이 살 때부터 맡겨요.'
              : '되도록 {짝}이/가 알아서 하게 해요. 맡길 때마다 {짝}의 체력이 조금 줄어요.',
          )}</small></span><i aria-hidden="true"></i>`,
          () => {
            put(handKey, !lent)
            menuView('.mn-hand')
          },
          'mn-switch mn-hand' + (lent ? ' on' : ''),
        ).replace('>', ` role="switch" aria-checked="${lent}">`)
      : '')
  const self = btn(
    `<span><b>자동 플레이</b><small>${
      autoOn()
        ? `지금 켜져 있어요. ${autoLabel()} 누르면 바꾸거나 꺼요.`
        : '대신 고르고 눌러 줘요. 방향만 내가 정할 수도 있어요.'
    }</small></span><i aria-hidden="true"></i>`,
    () => autoSheet(),
    'mn-switch' + (autoOn() ? ' on' : ''),
  )
  const buzz =
    typeof thump === 'function' && thump.able()
      ? btn(
          '<span><b>떨림</b><small>크게 달라진 순간에 휴대폰이 짧게 울려요.</small></span><i aria-hidden="true"></i>',
          () => {
            thump.set(!thump.on())
            menuView('.mn-thump')
          },
          'mn-switch mn-thump' + (thump.on() ? ' on' : ''),
        ).replace('>', ` role="switch" aria-checked="${thump.on()}">`)
      : ''
  modal(
    '메뉴',
    `<div class="mn"><p id="mn-pace">글 넘기기</p><div class="mn-pace" role="radiogroup" aria-labelledby="mn-pace">${speeds.join(
      '',
    )}</div><p class="mn-tip">${
      now ? '이 빠르기로 저절로 넘어가요.' : '다 읽고 글이나 그림을 누르면 다음으로 넘어가요.'
    }${now && !autoOn() ? ' 고른 뒤의 결과는 ‘확인’을 눌러야 넘어가요.' : ''}</p>${hand}${self}${buzz}<div class="mn-go">${btn('저장해 두기', () => bookmarks())}${btn('하는 법', help)}${btn('첫 화면으로', goHome)}${handset() ? btn(soundName(), soundToggle, 'mn-sound', false, '누를 때마다 켬, 작게, 끔으로 바뀌어요') : ''}${textButton()}${btn('저장 꺼내기', () => keepsafe.sheet())}${buzzbox.door()}${typeof shop === 'undefined' ? '' : shop.button()}</div><p class="small">${problem ? `${nativeApp.on ? '휴대폰에 저장할 자리가 모자라요. 앱을 끄기' : '이 브라우저는 저장을 막고 있어요. 창을 닫기'} 전에 ‘저장 꺼내기’를 눌러 꺼내 두세요.` : '지금까지 한 것은 저절로 저장돼요. 첫 화면에서 ‘이어하기’를 누르면 여기로 돌아와요.'}${
      gameVersion ? ' 지금 하는 게임은 ' + gameVersion + ' 버전이에요.' : ''
    }</p></div>`,
  )
  if (at) $('inside').querySelector(at)?.focus({ preventScroll: true })
}
// 이름표는 그 말을 한 사람이다. 따옴표 밖에 내 얘기가 섞인 글에 식구 이름표를 달면 누가 한 말인지 뒤섞여서 ‘나’로 바꾼다.
function sayer(who, line) {
  if (!s?.family || ![s.name, tell(s, '{짝}')].includes(who)) return who
  const told = String(line).replace(/<[^>]*>/g, '').replace(/“[^”]*”/g, '').trim()
  // 아이나 짝의 말로 시작하는 글에 ‘나’라고 붙이면 내가 한 말로 읽힌다. 그런 글에는 이름표를 달지 않는다.
  return told ? (/^\s*(<[^>]*>\s*)*“/.test(line) ? '' : '나') : who
}
function show(scene, who, line, extra = '', opts = {}) {
  who = sayer(who, line)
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
const homeLine = () =>
  s && !s.end && view === 'game' && roomy.matches && !(bigText() && innerWidth < 1400) && typeof familyStrip === 'function' ? familyStrip(s) : ''
// 지금 일을 마치고 다음으로. front 를 주면 그 일이 바로 이어진다.
function done(front) {
  s.queue.shift()
  if (front) s.queue.unshift({ week: s.week, ...(typeof front === 'string' ? { kind: front } : front) })
  miniRun = null
  render()
}
function complete(
  title,
  body,
  fx = '',
  scene = { place: 'living', who: 'me' },
  next = null,
  saveNote = true,
) {
  if (saveNote) note(s, tell(s, title), tell(s, body), scene.place ?? 'living')
  if (next)
    s.queue.splice(1, 0, {
      week: s.week,
      ...(typeof next === 'string' ? (storyOf(next) ? { kind: 'story', id: next } : { kind: next }) : next),
    })
  s.queue[0] = { kind: 'receipt', from: s.queue[0]?.kind, week: s.week, title: tell(s, title), body, fx, scene }
  render()
}
const viewTable = () => ({
  season: seasonView,
  // 이야기 앞에 서는 놀이가 있으면 그것부터 한다. 다 하고 나면 같은 이야기가 열린다.
  story: (item) => {
    const kind = eventPlays.front(s, item)
    return kind ? eventPlays.open(kind, item) : storyView(item)
  },
  receipt: receiptView,
  holiday: holidayView,
  summer: summerView,
  stageform: stageFormView,
  stageday: stageDayView,
  photo: photoView,
  grad: gradView,
  uniform: uniformView,
  yearend: yearEndView,
  asks: typeof yearTurn !== 'undefined' ? yearTurn.asks : undefined,
  gift: typeof giftDay !== 'undefined' ? giftDay : undefined,
  camp: typeof packPlay !== 'undefined' ? packPlay.camp : undefined,
  yut: typeof packPlay !== 'undefined' ? packPlay.yut : undefined,
  move: () => {
    s.queue.shift()
    moveView()
  },
  notice: verificationView,
  // 없앤 놀이. 옛 저장에 남아 있으면 말없이 끝낸다.
  deadline(item) {
    endDeadline(s, item)
    done()
  },
  winterStage: winterStageView,
  school: schoolView,
  placement: placementView,
  highday: highdayView,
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
  talk: talkView,
  route: routeView,
  rush: rushView,
  interview: interviewView,
  wait: waitView,
  eve: typeof eveView === 'function' ? eveView : undefined,
  marks: typeof marksView === 'function' ? marksView : undefined,
})
function render() {
  if (view === 'start') view = 'game'
  save()
  document.querySelector('.word i').textContent = roundOf(s) + '회차'
  if (s.unread) return tellResult(s.unread)
  // 결말 앞에서 대학 통장을 정리하고 첫 등록금을 낸다.
  if (s.end) return fundWaits(s) ? fundView() : endingView()
  if (typeof shop !== 'undefined' && shop.gate(s)) return
  renewDays(s)
  if (typeof vowCard !== 'undefined' && vowCard.gate(s)) return
  if (autoRush()) return
  const item = current(s)
  // 저절로 지나갈 작은 일은 어느 길로 왔든 흐르는 화면으로 간다. 내가 보겠다고 한 일만 바로 연다.
  // 덜 읽은 줄이 남아 있으면 그 줄부터 읽고 나서 다음 일을 만난다.
  // 깨진 다짐은 그 자리에서 알려 준다.
  if (!item || s.unsaid || passNow(item) || s.papers?.some((p) => p.kind === 'vow')) return flowView()
  const open = viewTable()[item.kind]
  if (!open) {
    // 모르는 일이 남아 있어도 게임이 멈추지는 않게 한다.
    s.queue.shift()
    return render()
  }
  try {
    open(item)
  } catch (error) {
    rescue(error, item)
  }
}
// 화면 하나가 잘못돼도 게임은 이어진다. 그 일을 처음 생겼을 때 모습으로 되돌려 한 번 더 열어 보고,
// 그래도 안 되면 건너뛴다. 이미 받은 결과(moved)는 남겨야 두 번 받지 않는다.
const bornWith = [
  'kind',
  'week',
  'id',
  'from',
  'key',
  'crisis',
  'regular',
  'ids',
  'title',
  'body',
  'fx',
  'scene',
  'moved',
  'play',
]
let retried = null
function rescue(error, item) {
  console.error(error)
  miniRun = null
  if (retried !== item) {
    retried = item
    for (const k of Object.keys(item)) if (!bornWith.includes(k)) delete item[k]
    // 큰일을 여는 막(curtain)이 탈이었으면 막 없이 이야기만 연다.
    item.shown = true
    return render()
  }
  s.queue = s.queue.filter((q) => q !== item)
  render()
  // 자동으로 보는 중에는 창을 띄워 멈춰 세우지 않는다.
  if (autoOn()) return
  modal(
    '장면 하나를 건너뛰었어요',
    `<p>문제가 생겨서 ‘${dayName(item) || item.title || '이번 일'}’ 화면을 열지 못했어요. 그동안 한 것은 그대로 있어요.</p>` +
      btn('알겠어요', () => setClose(), 'gold wide'),
  )
}
// 1.0 에서 하던 가족을 새 달력으로 옮긴다. 원서 철에 들어선 가족은 옮기지 못한다.
function adoptOld(old) {
  if (!old || old.version === 3 || !(old.turn < 114) || !old.family) return null
  try {
    const z = makeFamily({ ...old.family, name: old.name, area: old.area }, old.seed)
    const keep = [
      ...skills,
      ...[
        '현금',
        'debt',
        '체력',
        '배우자',
        '부부',
        '예민',
        '신뢰',
        '다른신뢰',
        '열정',
        '피로',
        '스트레스',
        '집중',
        '자율',
        '친구',
        '성실',
        '행운',
      ],
      ...[
        'temper',
        'aptitude',
        'affinity',
        'interests',
        'salary',
        'school',
        'schoolArea',
        'commute',
        'subjects',
        'joints',
        'crossTerms',
      ],
      ...[
        'academic',
        'grades',
        'marks',
        'mock',
        'portfolio',
        'review',
        'credits',
        'attendance',
        'examPractice',
        'aid',
        'residences',
      ],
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
// 첫 화면에서 알려 줄 말. 저장이 막혔거나, 1.0 에서 키우던 집을 이어서 할 수 없을 때만 나온다.
function homeNote() {
  if (problem) return problem
  const old = !read(slot) && read(oldSlot)
  if (!old?.family || !old.name || adoptOld(old)) return ''
  return `예전 판에서 키우던 ${calledName(old.name)}네(${stamp(old)})는 원서를 낸 뒤라 이어서 할 수 없어요. 졸업 앨범은 그대로 남아 있어요.`
}
// 1.0 에서 저장해 둔 세 칸과 바로 전 저장을 새 달력으로 한 번 옮긴다.
if (!read(bookmarkKey) && read('kipsi-bookmarks-1')) {
  const pins = read('kipsi-bookmarks-1').map((v) => adoptOld(v))
  if (pins.some(Boolean)) put(bookmarkKey, pins)
}
if (!read(previousKey) && read('kipsi-previous-1')) {
  const before = adoptOld(read('kipsi-previous-1'))
  if (before) put(previousKey, before)
}
// 저장이 막혔는지는 몇 시간 뒤가 아니라 첫 화면에서 알아야 한다.
try {
  localStorage.setItem('kipsi-try', '1')
  localStorage.removeItem('kipsi-try')
} catch {
  problem = blockedNote
}
{
  const watch = new ResizeObserver(fitStage)
  for (const id of ['left', 'week', 'caption', 'under', 'paper']) watch.observe($(id))
  let wide = innerWidth > 810,
    span = innerWidth
  addEventListener('scroll', showDown, { passive: true })
  addEventListener('resize', () => {
    // 휴대폰을 눕히거나 창 폭이 바뀌면 이야기를 두 걸음으로 나눌지 다시 잰다.
    // 좁은 화면에서 넘겨 둔 맨 윗줄을 도로 내린다. 새 폭에서도 자리가 모자라면 fitStage 가 다시 넘긴다.
    if (span !== innerWidth && headUp) {
      window.scrollTo(0, 0)
      headUp = false
    }
    // 다 읽고 고르던 사람은 접었다 펴도 고르는 걸음에 있어야 한다.
    if (span !== innerWidth && $('under').querySelector('.fl-read')) {
      flow.again ||= flow.step === 'pick'
      // 좁은 화면에서 줄여 둔 것을 풀고 새 폭에서 처음부터 다시 잰다.
      $('book').classList.remove('thin', ...trims)
      $('caption').style.maxHeight = ''
      setStep(null)
    }
    if ($('pop').open) foldedAt ||= span
    if (s && wide !== innerWidth > 810) navBar()
    wide = innerWidth > 810
    span = innerWidth
    fitText()
    fitZoom()
    fitStage()
  })
  fitText()
  fitZoom()
}
// 아이폰은 손을 대는 것을 듣는 데가 있어야 :active 를 켠다. 없으면 단추를 눌러도 눌린 티가 안 난다.
document.addEventListener('touchstart', () => {}, { passive: true })
flowBoot()
autoBoot()
artLoad()
home()
