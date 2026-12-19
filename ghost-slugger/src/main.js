import { mapProgress, replay } from './map.js'
import { chapter, pitchState, pitchTick, swingLast, reunited } from './story.js'
import { feats, cleanBoard, record } from './records.js'
import { routes } from './roads.js'
import { Run } from './game.js'
import { kits, clamp } from './content.js'
import { canvas, loadArt } from './paint.js'
import { draw } from './ui.js'
import { AudioDeck } from './audio.js'

const saveKey = 'ghost-slugger-v1'
const data = {
  board: [],
  badges: 0,
  level: 1,
  high: 0,
  progress: 0,
  wins: 0,
  music: 5,
  fx: 7,
  shake: true,
  help: true,
  scenes: true,
  endings: 0,
  mute: false,
}
// Keep valid fields when an older save contains a stale difficulty or volume.
try {
  const saved = JSON.parse(localStorage.getItem(saveKey) || '{}')
  data.board = cleanBoard(saved?.board)
  const max = { badges: 63, endings: 3, level: 2, progress: 9, music: 10, fx: 10 }
  for (const key of Object.keys(data)) {
    const v = saved?.[key]
    if (key === 'board') continue
    if (typeof data[key] === 'boolean') {
      if (typeof v === 'boolean') data[key] = v
    } else if (Number.isSafeInteger(v) && v >= 0 && v <= (max[key] ?? Number.MAX_SAFE_INTEGER)) data[key] = v
  }
} catch {}
const save = () => {
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
  } catch {}
}
const audio = new AudioDeck(data),
  sound = (id,detail) => audio.cue(id,detail)
const a = {
  data,
  page: 'title',
  t: 0,
  cursor: 0,
  kit: 0,
  duo: false,
  level: data.level,
  run: null,
  hot: [],
  touch: matchMedia('(pointer:coarse)').matches,
  toastTime: 0,
}
const touch = document.querySelector('#touch'),
  touchBat = touch.querySelector('.bat'),
  held = new Set(),
  taps = new Set()
const sizes = {
  title: 5,
  board: 1,
  setup: 3,
  guide: 1,
  settings: 7,
  bag: 1,
  pause: 4,
  quit: 2,
  pick: 3,
  route: 2,
  result: 2,
}
const change = (page, cursor = 0) => {
  a.page = page
  a.cursor = cursor
  a.hot = []
  clearInput()
  const combat = page === 'game'
  const bonus = combat && a.run?.phase === 'bonus'
  const mode = bonus ? (a.run.derby.kind === 'chase' ? 'chase' : 'derby') : 'fight'
  touch.dataset.mode = mode
  touchBat.textContent = mode === 'chase' ? '부스터' : '타격'
  touch.style.display = combat && a.touch ? 'block' : 'none'
  document.body.classList.toggle('play', combat)
  canvas.style.cursor = combat ? 'default' : 'pointer'
}
function toast(s) {
  a.toast = s
  a.toastTime = 1.45
}
function full() {
  const fail = () => toast('이 화면에서는 전체 화면을 사용할 수 없습니다.')
  try {
    ;(document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(fail)
  } catch {
    fail()
  }
}
function start() {
  if (kits[a.kit][3] > data.progress) {
    sound('back')
    toast(kits[a.kit][3] + '구역을 돌파하면 열립니다.')
    return
  }
  a.oldHigh = data.high
  a.oldProgress = data.progress
  a.run = new Run({ kit: a.kit, level: a.level, duo: a.duo, sound })
  data.level = a.level
  save()
  sound('coin')
  beginStage()
}
function showStory(event, after) {
  const pages = chapter(a.run, event)
  if (!pages.length || (!data.scenes && event !== 'ending')) return after()
  a.story = { pages, index: 0, elapsed: 0, after, event }
  change('story')
  sound(event === 'before' && a.run.stage % 3 === 0 ? 'chapter' : 'dialog')
}
function nextLine(skip = false) {
  const story = a.story
  if (skip || ++story.index >= story.pages.length) {
    a.story = null
    story.after()
  } else {
    story.elapsed = 0
    sound('dialog')
  }
}
function beginStage() {
  showStory('before', () => {
    change('game')
    sound(a.run.boss ? 'boss' : 'start')
  })
}
function win() {
  showStory('last', () => {
    a.ball = pitchState()
    change('finale')
    sound('ready')
  })
}
function title() {
  a.run = null
  change('title')
}
function settings(delta) {
  const i = a.cursor
  if (i < 2) {
    const k = i ? 'fx' : 'music'
    data[k] = clamp(data[k] + delta, 0, 10)
    data.mute = false
  } else if (i === 2) data.shake = !data.shake
  else if (i === 3) data.help = !data.help
  else if (i === 4) full()
  else if (i === 5) data.scenes = !data.scenes
  else {
    back()
    return
  }
  audio.apply()
  save()
  sound('move')
}
function back() {
  sound('back')
  if (a.page === 'game') {
    if (['fight', 'bonus'].includes(a.run.phase)) change('pause')
    return
  }
  if (a.page === 'route') {
    change('pick', a.chosen)
    return
  }
  if (a.page === 'map') {
    change(a.mapReturn, a.mapCursor)
    return
  }
  if (a.page === 'bag') {
    change('pause', a.pauseCursor)
    return
  }
  if (a.page === 'pause' || a.page === 'quit') {
    change('game')
    return
  }
  if (a.page === 'settings' || a.page === 'guide') {
    change(a.returnPage, a.returnCursor)
    return
  }
  if (a.page === 'board') {
    change('title', 4)
    return
  }
  if (a.page === 'result' || a.page === 'setup') title()
}
function command(cmd) {
  const i = a.cursor,
    page = a.page
  if (page === 'story') {
    if (['back', 'pause', 'skip'].includes(cmd)) nextLine(true)
    else if (['right', 'ok'].includes(cmd)) nextLine()
    else if (cmd === 'left' && a.story.index > 0) {
      a.story.index--
      a.story.elapsed = 0
      sound('move')
    }
    return
  }
  if (page === 'finale') {
    if (cmd === 'ok') swingLast(a.ball, sound)
    return
  }
  if (cmd === 'back' || cmd === 'pause') {
    back()
    return
  }
  if (cmd === 'map' && ['pause', 'game', 'board', 'pick', 'route'].includes(page)) {
    a.mapReturn = page
    a.mapCursor = i
    a.dangerReplay = false
    change('map', mapProgress(a))
    sound('move')
    return
  }
  if (page === 'map') {
    if (cmd === 'swap' || cmd === 'reroll') {
      if (!a.run && (routes[i] || (i === 8 && a.data.endings === 3))) a.dangerReplay = !a.dangerReplay
    } else if (cmd === 'ok') {
      a.story = { pages: replay(a), index: 0, elapsed: 0, event: 'replay', after: () => change('map', i) }
      change('story')
    } else if (cmd !== 'inspect') {
      const n = mapProgress(a) + 1
      a.cursor = (i + n + (['left', 'up'].includes(cmd) ? -1 : 1)) % n
      a.dangerReplay = false
    }
    sound('move')
    return
  }
  if ((cmd === 'bag' || cmd === 'reroll') && page === 'pause') {
    a.pauseCursor = a.cursor
    change('bag')
    sound('move')
    return
  }
  if (page === 'bag' || page === 'board') {
    back()
    return
  }
  if (cmd === 'reroll') {
    if (page === 'pick') a.run.reroll()
    return
  }
  if (page === 'game') {
    if (cmd === 'skip') a.run.finishDerby()
    return
  }
  const d = cmd === 'left' || cmd === 'up' ? -1 : 1
  if (cmd === 'left' || cmd === 'right') {
    if (page === 'setup' && i < 2) {
      if (i === 0) a.level = (a.level + 3 + d) % 3
      else a.kit = (a.kit + 4 + d) % 4
      sound('move')
      return
    }
    if (page === 'settings') return settings(d)
  }
  if (cmd !== 'ok') {
    a.cursor = (i + sizes[page] + d) % sizes[page]
    sound('move')
    return
  }
  if (page === 'title' && i === 4) {
    change('board')
    sound('yes')
    return
  }
  if (page === 'title' || page === 'pause') {
    if ((page === 'title' && i >= 2) || (page === 'pause' && [1, 2].includes(i))) {
      a.returnPage = page
      a.returnCursor = i
      change(i === (page === 'title' ? 2 : 1) ? 'guide' : 'settings')
    } else if (page === 'title') {
      a.duo = i === 1
      change('setup', 2)
    } else if (i === 3) change('quit')
    else change('game')
  } else if (page === 'setup') {
    if (i === 2) return start()
    return command('right')
  } else if (page === 'guide') return back()
  else if (page === 'settings') return settings(1)
  else if (page === 'quit') {
    if (i === 0) change('game')
    else title()
  } else if (page === 'result') {
    if (i === 0) return start()
    title()
  } else if (page === 'pick') {
    if (routes[a.run.stage + 1]) {
      a.chosen = i
      change('route')
    } else {
      a.run.choose(i)
      beginStage()
      return
    }
  } else if (page === 'route') {
    a.run.choose(a.chosen, i === 1)
    beginStage()
    return
  }
  sound('yes')
}
const uiKey = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  Space: 'ok',
  KeyJ: 'ok',
  KeyZ: 'ok',
  Escape: 'back',
  Backspace: 'back',
  KeyR: 'reroll',
  KeyP: 'pause',
}
function press(code) {
  if (held.has(code)) return
  held.add(code)
  taps.add(code)
  if (a.page === 'game' && a.run.phase === 'bonus' && code === 'Enter') {
    command('skip')
    return
  }
  if (a.page === 'story' && code === 'KeyK') return command('skip')
  if (a.page === 'finale' && ['Numpad1', 'Comma'].includes(code)) return command('ok')
  if (code === 'KeyF') {
    full()
    return
  }
  if (code === 'KeyG' && ['game', 'pause', 'pick', 'route', 'board', 'map'].includes(a.page)) {
    command(a.page === 'map' ? 'back' : 'map')
    return
  }
  if (code === 'KeyB' && ['pause', 'bag'].includes(a.page)) {
    command('bag')
    return
  }
  if (code === 'KeyM') {
    data.mute = !data.mute
    audio.apply()
    save()
    toast(data.mute ? '소리 꺼짐' : '소리 켜짐')
    return
  }
  if (a.page === 'pick' && /^Digit[123]$/.test(code)) {
    a.cursor = Number(code.at(-1)) - 1
    command('ok')
    return
  }
  if (code === 'Escape' || code === 'KeyP') {
    command('back')
    return
  }
  if (a.page !== 'game' && uiKey[code]) command(uiKey[code])
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (uiKey[e.code] || e.code.startsWith('Numpad') || e.code === 'Slash') e.preventDefault()
  if (!e.repeat) {
    audio.unlock()
    press(e.code)
  }
})
window.addEventListener('keyup', (e) => held.delete(e.code))
const keysets = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyL', 'KeyI', '', 'KeyU'],
  [
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Numpad1',
    'Numpad2',
    'Numpad3',
    'Numpad5',
    '',
    'Numpad4',
  ],
]
const solo = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', '', 'KeyB']
const second = ['', '', '', '', 'Comma', 'Period', 'Slash', 'Semicolon', '', 'Quote']
const stick = { x: 0, y: 0, id: null }
function controls(id) {
  const read = (set, k) =>
    set.has(keysets[id][k]) ||
    set.has('pad' + id + k) ||
    set.has((id ? second : !a.duo ? solo : [])[k]) ||
    (!id && (set.has('touch' + keysets[0][k]) || (k === 6 && set.has('Space'))))
  const down = (k) => Number(read(held, k)),
    now = (k) => read(taps, k)
  return {
    x: clamp(down(1) - down(0) + (id ? 0 : stick.x), -1, 1),
    y: clamp(down(3) - down(2) + (id ? 0 : stick.y), -1, 1),
    attack: down(4),
    pressed: now(4),
    jump: now(5),
    dodge: now(6),
    special: now(7),
    grab: now(9),
  }
}
const padWas = [[], []]
let focused = true
function gamepads() {
  if (!navigator.getGamepads) return
  let pads = []
  try {
    pads = Array.from(navigator.getGamepads()).filter((p) => p && p.connected !== false)
  } catch {}
  // One shared keyboard plus a controller gives the controller to player two.
  // Poll by player slot, so an empty slot never clears the other player's hold.
  if (a.duo && pads.length === 1) pads.unshift(null)
  let menuHandled = false
  for (let id = 0; id < 2; id++) {
    const p = pads[id],
      b = (i) => !!p?.buttons[i]?.pressed
    const states = [
      b(14) || p?.axes[0] < -0.34,
      b(15) || p?.axes[0] > 0.34,
      b(12) || p?.axes[1] < -0.34,
      b(13) || p?.axes[1] > 0.34,
      b(2),
      b(0),
      b(1),
      b(3),
      b(9),
      b(5),
    ]
    states.forEach((on, k) => {
      const key = 'pad' + id + k
      if (!on) {
        held.delete(key)
        return
      }
      if (!focused || document.hidden || menuHandled) return
      if (a.page === 'game' && k < 4) {
        held.add(key)
        return
      }
      if (padWas[id][k]) return
      audio.unlock()
      if (a.page === 'game' && k !== 8) {
        press(key)
        return
      }
      menuHandled = true
      if (k === 8) command(['game', 'pause'].includes(a.page) ? 'back' : 'ok')
      else if (k === 9 && ['pause', 'pick', 'route', 'board'].includes(a.page)) command('map')
      else if (k !== 9) command(['left', 'right', 'up', 'down', 'ok', 'ok', 'back', 'reroll'][k])
    })
    padWas[id] = states
  }
}
function hit(e) {
  const r = canvas.getBoundingClientRect()
  const x = ((e.clientX - r.left) * 960) / r.width,
    y = ((e.clientY - r.top) * 540) / r.height
  return a.hot.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
}
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return
  const b = hit(e)
  canvas.style.cursor = b ? 'pointer' : 'default'
  if (b && b.i != null && b.i !== a.cursor) {
    a.cursor = b.i
    sound('move')
  }
})
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  audio.unlock()
  if (e.pointerType === 'touch') {
    a.touch = true
    if (a.page === 'game') touch.style.display = 'block'
  }
  const b = hit(e)
  if (b) {
    if (b.i != null) a.cursor = b.i
    command(b.command)
  }
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
const pad = document.querySelector('#pad'),
  knob = document.querySelector('#knob')
const fingers = new Map()
function clearInput() {
  held.clear()
  taps.clear()
  resetStick()
  for (const b of fingers.keys()) b.classList.remove('on')
  fingers.clear()
}
function resetStick() {
  stick.x = stick.y = 0
  stick.id = null
  knob.style.transform = 'none'
}
function joystick(e) {
  if (stick.id !== e.pointerId) return
  const r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2
  const l = Math.hypot(x, y),
    m = Math.max(r.width * 0.28, l)
  stick.x = l < 6 ? 0 : x / m
  stick.y = l < 6 ? 0 : y / m
  knob.style.transform = 'translate(' + stick.x * r.width * 0.28 + 'px,' + stick.y * r.width * 0.28 + 'px)'
}
pad.onpointerdown = (e) => {
  if (stick.id !== null) return
  pad.setPointerCapture(e.pointerId)
  stick.id = e.pointerId
  joystick(e)
}
pad.onpointermove = joystick
pad.onlostpointercapture =
  pad.onpointercancel =
  pad.onpointerup =
    (e) => {
      if (e.pointerId === stick.id) resetStick()
    }
for (const b of touch.querySelectorAll('button')) {
  const code = 'touch' + b.dataset.key
  b.onpointerdown = (e) => {
    if (fingers.has(b)) return
    audio.unlock()
    fingers.set(b, e.pointerId)
    b.setPointerCapture(e.pointerId)
    press(code)
    b.classList.add('on')
  }
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      (e) => {
        if (fingers.get(b) !== e.pointerId) return
        fingers.delete(b)
        held.delete(code)
        b.classList.remove('on')
      }
}
function blur() {
  focused = false
  clearInput()
  if (a.page === 'game' && ['fight', 'bonus'].includes(a.run.phase)) change('pause')
  audio.c?.suspend().catch(() => {})
}
function focus() {
  if (document.hidden) return
  focused = true
  last = 0
  acc = 0
  if (audio.c) audio.unlock()
}
window.addEventListener('blur', blur)
window.addEventListener('focus', focus)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
  else if (document.hasFocus()) focus()
})
const step = 1 / 60
function advance() {
  a.t += step
  a.toastTime -= step
  if (a.page === 'story') {
    if (focused && !document.hidden) a.story.elapsed += step
    const p = a.story.pages[a.story.index]
    if (a.story.elapsed >= Math.max(3.1, 1.35 + (p.line.length + p.line2.length) * 0.075)) nextLine()
    taps.clear()
    return
  }
  if (a.page === 'finale') {
    if (focused && !document.hidden && pitchTick(a.ball, step, sound)) {
      showStory('ending', () => change('result'))
    }
    taps.clear()
    return
  }
  if (a.page === 'game') {
    const g = a.run
    g.tick(
      step,
      g.players.map((p) => controls(p.id))
    )
    let unlock = false
    for (let i = 0; i < feats.length; i++)
      if (!(data.badges & (1 << i)) && feats[i].test(g)) {
        data.badges |= 1 << i
        unlock = true
        toast('업적 달성   ·   ' + feats[i].name)
      }
    if (g.cleared > data.progress || unlock) {
      data.progress = Math.max(g.cleared, data.progress)
      save()
    }
    if (g.phase === 'bonus' && !g.derby.storyShown) {
      g.derby.storyShown = true
      showStory('after', () => change('game'))
    }
    if (g.phase === 'pick') change('pick')
    if (['won', 'lost'].includes(g.phase)) {
      record(g, data)
      if (g.phase === 'won') data.endings |= reunited(g) ? 2 : 1
      save()
      if (g.phase === 'won') win()
      else change('result')
    }
  }
  taps.clear()
}
let last = 0,
  acc = 0
function frame(now) {
  if (!last) last = now
  acc += Math.min(0.1, (now - last) / 1000)
  last = now
  gamepads()
  while (acc >= step) {
    advance()
    acc -= step
  }
  const g = a.run
  audio.tick(
    document.hidden || !focused
      ? -1
      : a.page === 'game'
        ? g.stage
        : ['finale', 'result'].includes(a.page) && g?.phase === 'won'
          ? 11
          : a.page === 'story'
            ? a.story.event === 'ending'
              ? 11
              : 10
            : ['title', 'setup', 'pick', 'route', 'board', 'map'].includes(a.page)
              ? 9
              : -1
  )
  draw(a)
  requestAnimationFrame(frame)
}
loadArt()
  .then(() => {
    document.querySelector('#boot').remove()
    if (navigator.webdriver) window.__game = { a, advance, draw: () => draw(a), command }
    requestAnimationFrame(frame)
  })
  .catch((e) => {
    console.error(e)
    document.querySelector('#boot').textContent =
      '게임을 불러오지 못했습니다. 최신 브라우저에서 다시 열어 주세요.'
  })
