// Keyboard, gamepad and touch merged into one set of arcade buttons.
// a = ATTACK, b = JUMP, c = DODGE, d = SPECIAL. Menus use ok/back.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'c', 'd', 'ok', 'back', 'pause']
const KEYS = {
  ArrowUp: ['up'],
  KeyW: ['up'],
  ArrowDown: ['down'],
  KeyS: ['down'],
  ArrowLeft: ['left'],
  KeyA: ['left'],
  ArrowRight: ['right'],
  KeyD: ['right'],
  KeyJ: ['a', 'ok'],
  KeyZ: ['a', 'ok'],
  KeyK: ['b'],
  KeyX: ['b', 'back'],
  Space: ['b', 'ok'],
  KeyL: ['c'],
  KeyC: ['c'],
  ShiftLeft: ['c'],
  ShiftRight: ['c'],
  KeyI: ['d'],
  KeyV: ['d'],
  Enter: ['ok', 'pause'],
  NumpadEnter: ['ok', 'pause'],
  Escape: ['back', 'pause'],
  Backspace: ['back'],
  KeyP: ['pause'],
}
// codes that already mean a button: initials entry must not also type them as letters
export const BOUND = new Set(Object.keys(KEYS))
// Standard mapping: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 9 Start, 12-15 dpad
const PAD = {
  0: ['b', 'ok'],
  1: ['c', 'back'],
  2: ['a'],
  3: ['d'],
  5: ['d'],
  4: ['c'],
  7: ['a'],
  6: ['c'],
  9: ['pause', 'ok'],
  8: ['back'],
  12: ['up'],
  13: ['down'],
  14: ['left'],
  15: ['right'],
}

// A held attack already produces a single edge. A drumroll across CLEAR
// produces many. Keep counting through scene wipes, without gating combat.
const CHOICE_REST = 12

export class Input {
  constructor() {
    this.held = {}
    this.pressed = {}
    this.released = {}
    this.queue = []
    this.keys = new Set() // physical keys down
    this.touch = {} // button -> bool from touch overlay
    this.stick = { x: 0, y: 0 } // touch stick
    this.padHeld = {}
    this.choiceRest = CHOICE_REST
    this.choiceReady = true
    this.any = false
    this.lastDevice = 'key'
    this.typed = [] // raw key codes this frame (for initials entry)
    this.pointer = null // {x,y} canvas coords of a click this frame
    this.tapped = null // the printed label that click landed on (game.js)
    for (const b of BUTTONS) this.held[b] = this.pressed[b] = this.released[b] = false
  }
  attach(target = window) {
    target.addEventListener('keydown', (e) => {
      if (e.code === 'F5' || e.code === 'F12' || (e.ctrlKey && e.code !== 'KeyC')) return
      if (KEYS[e.code] || e.code.startsWith('Key') || e.code.startsWith('Digit')) e.preventDefault()
      if (e.repeat) return
      this.keys.add(e.code)
      this.queue.push(e.code)
      this.lastDevice = 'key'
    })
    target.addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
    })
    window.addEventListener('blur', () => {
      this.keys.clear()
      this.touch = {}
      this.blurred = true
    })
  }
  // Called once per simulation step.
  poll() {
    const now = {}
    for (const b of BUTTONS) now[b] = false
    for (const code of this.keys) for (const b of KEYS[code] || []) now[b] = true
    for (const b in this.touch) if (this.touch[b]) now[b] = true
    if (this.stick.x < -0.35) now.left = true
    if (this.stick.x > 0.35) now.right = true
    if (this.stick.y < -0.35) now.up = true
    if (this.stick.y > 0.35) now.down = true
    // gamepads
    const pads = (typeof navigator !== 'undefined' && navigator.getGamepads && navigator.getGamepads()) || []
    for (const gp of pads) {
      if (!gp) continue
      gp.buttons.forEach((btn, i) => {
        if (btn.pressed && PAD[i]) {
          for (const b of PAD[i]) now[b] = true
          if (!this.padHeld[gp.index + ':' + i]) this.lastDevice = 'pad'
        }
        this.padHeld[gp.index + ':' + i] = btn.pressed
      })
      const [ax, ay] = gp.axes
      if (ax < -0.45) now.left = true
      if (ax > 0.45) now.right = true
      if (ay < -0.45) now.up = true
      if (ay > 0.45) now.down = true
    }
    // key presses that happened between polls still count as presses
    const tapped = {}
    for (const code of this.queue) {
      if (code.startsWith('Touch_')) tapped[code.slice(6)] = true
      else for (const b of KEYS[code] || []) tapped[b] = true
    }
    this.typed = this.queue.filter((c) => !c.startsWith('Touch_'))
    this.queue.length = 0
    this.any = false
    for (const b of BUTTONS) {
      const was = this.held[b]
      this.pressed[b] = !was && (now[b] || !!tapped[b])
      this.released[b] = was && !now[b]
      this.held[b] = now[b] || !!tapped[b]
      if (this.pressed[b] && b !== 'pause') this.any = true
    }
    this.choiceReady = this.choiceRest >= CHOICE_REST
    if (this.held.a || this.held.ok || this.held.c || this.held.d) this.choiceRest = 0
    else if (!this.choiceReady) this.choiceRest++
    if (this.typed.length) this.any = true
    if (this.clicked) {
      this.pointer = this.clicked
      this.clicked = null
      this.any = true
    } else this.pointer = null
    this.tapped = null
  }
  // a tap on a printed label is the button it names, and no longer a tap on what lies under it
  tapLabel(b) {
    this.pressed[b] = true
    this.tapped = b
    this.pointer = null
  }
  // Movement as a vector, digital.
  axis() {
    return {
      x: (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0),
      y: (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0),
    }
  }
  // The struct the simulation reads. Bots produce the same shape.
  frame() {
    const a = this.axis()
    return {
      x: a.x,
      y: a.y,
      a: this.held.a,
      b: this.held.b,
      c: this.held.c,
      d: this.held.d,
      pa: this.pressed.a,
      pb: this.pressed.b,
      pc: this.pressed.c,
      pd: this.pressed.d,
      ra: this.released.a,
    }
  }
  clear() {
    for (const b of BUTTONS) this.pressed[b] = false
    this.queue.length = 0
  }
}
export const blankFrame = () => ({
  x: 0,
  y: 0,
  a: false,
  b: false,
  c: false,
  d: false,
  pa: false,
  pb: false,
  pc: false,
  pd: false,
  ra: false,
})
