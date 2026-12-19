// Mouse/touch: clicks become menu taps; in a fight, a floating stick and four buttons appear.
import { W, H } from './util.js'

export function attachTouch(game, canvas, root) {
  const input = game.input
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }
  let padOn = false
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') game.touchMode = true
    else if (e.pointerType === 'mouse') game.touchMode = false
    game.chip.ensure()
    if (padOn) return
    input.clicked = toGame(e)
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
  const zone = pad.querySelector('#stickzone')
  const base = pad.querySelector('.base')
  const knob = pad.querySelector('.knob')
  let stickId = null,
    ox = 0,
    oy = 0
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault()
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
  }
  zone.addEventListener('pointerup', endStick)
  zone.addEventListener('pointercancel', endStick)
  for (const b of pad.querySelectorAll('button')) {
    const k = b.dataset.b
    const down = (e) => {
      e.preventDefault()
      b.setPointerCapture?.(e.pointerId)
      input.touch[k] = true
      // a tap shorter than a frame still counts
      input.queue.push('Touch_' + k)
      b.classList.add('on')
      game.chip.ensure()
    }
    const up = (e) => {
      e.preventDefault()
      input.touch[k] = false
      b.classList.remove('on')
    }
    b.addEventListener('pointerdown', down)
    b.addEventListener('pointerup', up)
    b.addEventListener('pointercancel', up)
    b.addEventListener('contextmenu', (e) => e.preventDefault())
  }
  game.updatePad = () => {
    const want = game.touchMode && !!game.scene?.wantsPad?.()
    if (want !== padOn) {
      padOn = want
      pad.classList.toggle('show', want)
      if (!want) {
        input.touch = {}
        input.stick.x = input.stick.y = 0
      }
    }
  }
}
