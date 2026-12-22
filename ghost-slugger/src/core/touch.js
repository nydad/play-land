// Mouse/touch: clicks become menu taps; in a fight, a floating stick and four buttons appear.
import { spellCost } from '../data/spirit.js'
import { W, H } from './util.js'
import { tapAt } from './taps.js'

export function attachTouch(game, canvas, root, fit) {
  const input = game.input
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }
  let padOn = false
  canvas.addEventListener('pointerdown', (e) => {
    const was = game.touchMode
    if (e.pointerType === 'touch') game.touchMode = true
    else if (e.pointerType === 'mouse') game.touchMode = false
    if (game.touchMode !== was) fit() // a phone after a key press, or no longer one
    game.chip.ensure()
    // with the pad up the picture is not a button, but a label printed on it still is
    const p = toGame(e)
    if (padOn && !tapAt(game.taps, p)) return
    input.clicked = p
  })
  window.addEventListener('keydown', () => (game.touchMode = false))

  // ---- virtual pad ----
  const pad = document.createElement('div')
  pad.id = 'pad'
  pad.innerHTML = `
    <div class="zone" id="stickzone"><div class="base"><div class="knob"></div></div></div>
    <div class="btns">
      <button data-b="a" class="b-a">ATK</button>
      <button data-b="b" class="b-b">JUMP</button>
      <button data-b="c" class="b-c">DODGE</button>
      <button data-b="d" class="b-d">SP</button>
    </div>
    <button class="pause" data-b="pause">II</button>`
  root.appendChild(pad)
  const special = pad.querySelector('.b-d')
  let twin = false
  const zone = pad.querySelector('#stickzone')
  const base = pad.querySelector('.base')
  const knob = pad.querySelector('.knob')
  let stickId = null,
    ox = 0,
    oy = 0
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    if (stickId !== null) return // a second finger in the zone must not take the stick over
    stickId = e.pointerId
    zone.setPointerCapture(e.pointerId)
    const r = zone.getBoundingClientRect()
    ox = e.clientX
    oy = e.clientY
    base.style.left = e.clientX - r.left + 'px'
    base.style.top = e.clientY - r.top + 'px'
    base.classList.add('on')
    game.chip.ensure()
  })
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickId) return
    const R = 38
    let dx = e.clientX - ox,
      dy = e.clientY - oy
    const len = Math.hypot(dx, dy)
    if (len > R) {
      dx = (dx / len) * R
      dy = (dy / len) * R
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`
    input.stick.x = dx / R
    input.stick.y = dy / R
  })
  const endStick = (e) => {
    if (e.pointerId !== stickId) return
    stickId = null
    input.stick.x = input.stick.y = 0
    knob.style.transform = ''
    base.classList.remove('on')
    base.style.left = base.style.top = ''
  }
  zone.addEventListener('pointerup', endStick)
  zone.addEventListener('pointercancel', endStick)
  zone.addEventListener('lostpointercapture', endStick)
  const SLOP = 20 // CSS px a held finger may drift past the button's edge before it lets go
  const drops = []
  for (const b of pad.querySelectorAll('button')) {
    const k = b.dataset.b
    // the fingers on this button: each button counts its own, so letting go of one button never
    // drops another, and two thumbs overlapping on one keep it held until the last lifts
    const ids = new Set()
    const sync = () => {
      input.touch[k] = ids.size > 0
      b.classList.toggle('on', ids.size > 0)
    }
    const down = (e) => {
      e.preventDefault()
      b.setPointerCapture?.(e.pointerId)
      ids.add(e.pointerId)
      // a tap shorter than a frame still counts
      input.queue.push('Touch_' + k)
      sync()
      game.chip.ensure()
    }
    const up = (e) => {
      e.preventDefault()
      if (ids.delete(e.pointerId)) sync()
    }
    // the capture keeps the moves coming here: a finger that slides off the button releases it
    const move = (e) => {
      if (!ids.has(e.pointerId)) return
      const r = b.getBoundingClientRect()
      if (
        e.clientX < r.left - SLOP ||
        e.clientX > r.right + SLOP ||
        e.clientY < r.top - SLOP ||
        e.clientY > r.bottom + SLOP
      )
        up(e)
    }
    b.addEventListener('pointerdown', down)
    b.addEventListener('pointermove', move)
    b.addEventListener('pointerup', up)
    b.addEventListener('pointercancel', up)
    b.addEventListener('lostpointercapture', up)
    b.addEventListener('contextmenu', (e) => e.preventDefault())
    drops.push(() => {
      ids.clear()
      sync()
    })
  }
  // everything let go: the pad went away, or the page lost the screen with fingers still down
  const dropAll = () => {
    for (const d of drops) d()
    input.touch = {}
    stickId = null
    input.stick.x = input.stick.y = 0
    knob.style.transform = ''
    base.classList.remove('on')
    base.style.left = base.style.top = ''
  }
  window.addEventListener('blur', dropAll)
  document.addEventListener('visibilitychange', () => document.hidden && dropAll())
  game.updatePad = () => {
    const want = game.touchMode && !!game.scene?.wantsPad?.()
    const powered = want && spellCost(game.scene.w?.player?.sp) === 2
    if (powered !== twin) {
      twin = powered
      special.classList.toggle('charged', twin)
      special.textContent = twin ? 'SP×2' : 'SP'
      special.setAttribute('aria-label', twin ? '강화 스펠 2칸' : '스펠')
    }
    pad.classList.toggle('bat-only', want && !!game.scene.batOnly)
    if (want !== padOn) {
      padOn = want
      pad.classList.toggle('show', want)
      if (!want) dropAll()
      root.classList.toggle('playing-pad', want)
      fit()
    }
  }
}
