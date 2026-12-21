// Boot: load the pixel art, wire input and sound, run a fixed 60 Hz loop.
import * as g from './core/gfx.js'
import { W, H } from './core/util.js'
import { Input } from './core/input.js'
import { Chip } from './core/audio.js'
import { attachTouch } from './core/touch.js'
import { Game, STEP } from './game.js'
import { Title, Boot, drawBoot } from './scenes/title.js'
import { Fight } from './scenes/fight.js'
import { Bot } from './sim/bot.js'
import { Run } from './sim/run.js'
import * as flow from './scenes/flow.js'
import { Select } from './scenes/select.js'
import { StageIntro, MapScene } from './scenes/map.js'
import { LastPitch } from './scenes/lastpitch.js'
import { Reward, StageClear } from './scenes/reward.js'
import { Shop, Rest, EventScene } from './scenes/stops.js'
import { Continue, GameOver, NameEntry, Ending } from './scenes/over.js'
import { Dojo, Records, Options, HowTo } from './scenes/meta.js'

const ASSETS = window.GS_ASSETS || {}
const canvas = document.getElementById('c')
const wrap = document.getElementById('wrap')
g.init(canvas)

const input = new Input()
input.attach(window)
const chip = new Chip()
const game = new Game({ input, chip })
window.__game = game // for tests and the curious
// QA hooks: tests/screens.mjs opens any screen directly
window.__gs = {
  Bot,
  Run,
  flow,
  scenes: {
    Boot,
    Title,
    Select,
    StageIntro,
    MapScene,
    Fight,
    Reward,
    StageClear,
    LastPitch,
    Shop,
    Rest,
    EventScene,
    Continue,
    GameOver,
    NameEntry,
    Ending,
    Dojo,
    Records,
    Options,
    HowTo,
  },
}
attachTouch(game, canvas, wrap, fit)

// Fit the 480x270 canvas to the window, at a whole scale when it is close enough. When a game
// pixel is a whole number of device pixels the canvas shows as it is, nearest-neighbour. At any
// other scale (1280x720 is 2.67x) the picture goes through 'sharp bilinear' onto #out: blown up
// nearest to the largest whole multiple that fits, then smoothed up the last fraction, so every
// game pixel is the same width (no 2/3/2/3 px beat) and an edge is soft by one device pixel at
// most. The CRT lines get one dark half-row per game pixel (--px) and only at whole device
// scales; otherwise they would beat against the picture, so they stay off.
const out = document.getElementById('out')
const outCtx = out?.getContext('2d', { alpha: false })
const mid = document.createElement('canvas')
const midCtx = mid.getContext('2d', { alpha: false })
let sharpOn = false
function fit() {
  // the room inside the notch and the home bar (#wrap's padding is the safe-area insets)
  const cs = getComputedStyle(wrap)
  const pad = (k) => parseFloat(cs[k]) || 0
  const vw = Math.max(1, window.innerWidth - pad('paddingLeft') - pad('paddingRight')),
    vh = Math.max(1, window.innerHeight - pad('paddingTop') - pad('paddingBottom'))
  // Side controls on a phone, a lower deck on a squarer screen.
  // Compare both fits AFTER safe area insets. Menus keep the full viewport.
  const padOn = wrap.classList.contains('playing-pad') && vw >= vh
  const l = padOn ? Math.min(105, Math.max(64, Math.round(vw * 0.103))) : 0
  const r = padOn ? Math.min(162, Math.max(114, Math.round(vw * 0.163))) : 0
  const side = Math.min(Math.max(1, vw - l - r) / W, vh / H)
  const deck = padOn ? Math.min(vw / W, (vh - 186) / H) : 0
  const below = deck > side
  let s = Math.max(side, deck)
  const si = Math.floor(s)
  if (si >= 2 && s - si < 0.35) s = si
  const cw = Math.floor(W * s),
    ch = Math.floor(H * s)
  canvas.style.width = cw + 'px'
  canvas.style.height = ch + 'px'
  // where the picture sits, for the touch pad: its II button stays off the HUD (frame.html)
  const gx = (vw - cw) / 2
  const dx = below ? 0 : Math.min(0, Math.floor(gx - r))
  const dy = below ? -93 : 0
  const rail = below ? 162 : Math.min(162, gx - dx)
  const right = below ? 10 : Math.max(0, Math.floor((rail - 146 * Math.min(1, rail / 154)) / 2))
  wrap.style.setProperty('--screen-x', dx + 'px')
  wrap.style.setProperty('--screen-y', dy + 'px')
  wrap.style.setProperty('--button-edge', right + 'px')
  wrap.style.setProperty('--button-scale', Math.min(1, rail / 154, Math.max(0.74, (vh - 72) / 182)) + '')
  wrap.style.setProperty('--stick-x', (below ? 88 : Math.min(84, (gx + dx) / 2)) + 'px')
  wrap.style.setProperty('--stick-scale', (below ? 1 : Math.min(1, (gx + dx) / 104)) + '')
  wrap.classList.toggle('deck', below)
  const px = ch / H
  const dpr = window.devicePixelRatio || 1
  const dev = px * dpr
  const whole = Math.abs(dev - Math.round(dev)) < 0.01
  wrap.style.setProperty('--px', px + 'px')
  wrap.classList.toggle('nolines', !whole || dev < 2)
  sharpOn = !!outCtx && !whole
  if (out) out.style.display = sharpOn ? 'block' : 'none'
  if (!sharpOn) return
  out.width = Math.round(cw * dpr)
  out.height = Math.round(ch * dpr)
  out.style.width = cw + 'px'
  out.style.height = ch + 'px'
  const k = Math.max(1, Math.floor(dev))
  mid.width = W * k
  mid.height = H * k
  midCtx.imageSmoothingEnabled = false
  outCtx.imageSmoothingEnabled = true
  outCtx.imageSmoothingQuality = 'low' // plain bilinear: the blur stays within one device pixel
  present()
}
function present() {
  if (!sharpOn) return
  midCtx.drawImage(canvas, 0, 0, mid.width, mid.height)
  outCtx.drawImage(mid, 0, 0, out.width, out.height)
}
// a phone held upright shows ROTATE (frame.html) over the game: stop the fight under it
const rotateEl = document.getElementById('rotate')
const pauseScene = () => {
  const s = game.scene
  if (s instanceof Fight && !s.paused && !s.done && !s.demo) s.autoPause = true
  if (s instanceof LastPitch && !s.paused && !s.res) s.autoPause = true
}
let upright = false
function turned() {
  fit()
  const now = !!rotateEl && getComputedStyle(rotateEl).display !== 'none'
  if (now && !upright) pauseScene()
  upright = now
}
const markTouch = () => {
  game.touchMode = true
  document.documentElement.classList.add('touch')
  turned()
}
if (window.matchMedia?.('(pointer: coarse)').matches) markTouch()
window.addEventListener('touchstart', markTouch, { once: true, passive: true })
window.addEventListener('resize', turned)
window.addEventListener('orientationchange', turned)
window.visualViewport?.addEventListener('resize', fit)
// iOS: no pinch zoom, no long-press menu over the game
for (const ev of ['gesturestart', 'gesturechange', 'contextmenu'])
  document.addEventListener(ev, (e) => (ev !== 'contextmenu' || game.touchMode) && e.preventDefault())
game.applyCrt = () => {
  wrap.classList.toggle('crt', !!game.save.settings.crt)
  fit()
}
game.applyCrt()
game.toggleFullscreen = () => {
  const d = document
  if (d.fullscreenElement) return d.exitFullscreen?.()
  const go = () =>
    wrap.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
  // a finger is a gesture only once it lifts: refused on its way down, ask again as it does. A
  // gamepad press is never one.
  go()?.catch(() => {
    if (!game.touchMode || game.input.lastDevice === 'pad') return game.sfx('deny')
    const lift = () => go()?.catch(() => {})
    window.addEventListener('pointerup', lift, { once: true })
    setTimeout(() => window.removeEventListener('pointerup', lift), 1000)
  })
}
// a fight and the LAST PITCH pause themselves when the tab goes away
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (game.scene instanceof Fight || game.scene instanceof LastPitch))
    game.scene.autoPause = true
  if (document.hidden) chip.ac?.suspend?.()
  else chip.ac?.resume?.()
})
// the window lost the keyboard (another app or window in front): pause and go quiet; the sound
// comes back with the focus, or with the next key or tap (chip.ensure)
window.addEventListener('blur', () => {
  pauseScene()
  chip.ac?.suspend?.()
})
window.addEventListener('focus', () => !document.hidden && chip.ac?.resume?.())
window.addEventListener('pagehide', () => {
  if (game.scene instanceof Fight) game.scene.checkpoint(game)
  chip.ac?.suspend?.()
})

// ---------- loading ----------
// The logo and the small font come first, so the boot screen can show the whole logo charging up
// with the progress. The rest of the title's needs follow; stage art streams in behind the title.
const names = Object.keys(ASSETS)
const first = names.filter((n) => /^(font_|sprites|logo|poster|nightmap|face_|name_|warning)/.test(n))
const later = names.filter((n) => !first.includes(n))
let loaded = 0
const progress = () => (first.length ? Math.min(1, loaded / first.length) : 1)
function drawLoading() {
  if (game.scene) return
  drawBoot(game, progress())
  present()
}
const load = (n) =>
  g.loadImage(n, ASSETS[n]).then(() => {
    if (first.includes(n)) loaded++
    drawLoading()
  })
// the first real key press or tap: start the sound inside the gesture itself (iOS wants that),
// and on a phone take the whole screen
const gesture = (e) => {
  chip.ensure()
  game.gesture = true
  if (e.pointerType === 'touch' && !document.fullscreenElement && wrap.requestFullscreen)
    wrap.requestFullscreen().then(
      () => screen.orientation?.lock?.('landscape').catch(() => {}),
      () => {}
    )
  window.removeEventListener('keydown', gesture, true)
  window.removeEventListener('pointerdown', gesture, true)
}
window.addEventListener('keydown', gesture, true)
window.addEventListener('pointerdown', gesture, true)
const boot = ['logo', 'font_s'].filter((n) => ASSETS[n])
Promise.all(boot.map((n) => load(n).catch(() => {})))
  .then(() => {
    document.getElementById('boot')?.remove()
    drawLoading()
    return Promise.all(first.filter((n) => !boot.includes(n)).map(load))
  })
  .then(() => {
    start()
    // a few at a time, so the first stage arrives first
    let i = 0
    const next = () =>
      i < later.length
        ? load(later[i++])
            .catch(() => {})
            .then(next)
        : null
    const streams = Array.from({ length: 4 }, next)
    // A shared link can open this page before the hub has even loaded.
    // Let the game's own art finish first, then install the hub's single
    // offline cache. Failure to install must leave the running game alone.
    if (
      globalThis.PLAY_LAND_SITE &&
      globalThis.isSecureContext &&
      'serviceWorker' in navigator &&
      !globalThis.Capacitor?.isNativePlatform?.()
    ) {
      Promise.all(streams)
        .then(() => navigator.serviceWorker.register('../sw.js'))
        .catch(() => {})
    }
  })
  .catch((err) => {
    document.getElementById('boot')?.remove()
    g.rect(0, 0, W, H, '#05040e')
    g.ctx.fillStyle = '#ff4a5a'
    g.ctx.fillText('LOAD ERROR: ' + err.message, 10, 20)
  })

function start() {
  // the PRESS START gate: a page that has not been touched yet cannot make sound
  game.go(new Boot())
  let last = performance.now()
  let acc = 0
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000)
    last = now
    let n = 0
    const steps = game.speed || 1 // QA hook: run the cabinet faster
    if (steps > 1) acc = STEP * steps
    while (acc >= STEP && n < 5 * steps) {
      if (game.scene?.autoPause) {
        game.scene.autoPause = false
        game.scene.pauseNow?.(game)
      }
      game.step()
      acc -= STEP
      n++
    }
    if (n >= 5 * steps) acc = 0
    game.updatePad?.()
    game.draw()
    present()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
