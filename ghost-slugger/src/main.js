// Boot: load the pixel art, wire input and sound, run a fixed 60 Hz loop.
import * as g from './core/gfx.js'
import { W, H } from './core/util.js'
import { Input } from './core/input.js'
import { Chip } from './core/audio.js'
import { attachTouch } from './core/touch.js'
import { Game, STEP } from './game.js'
import { Title } from './scenes/title.js'
import { Fight } from './scenes/fight.js'
import { Bot } from './sim/bot.js'
import { Run } from './sim/run.js'
import * as flow from './scenes/flow.js'
import { Select } from './scenes/select.js'
import { StageIntro, MapScene } from './scenes/map.js'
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
    Title,
    Select,
    StageIntro,
    MapScene,
    Fight,
    Reward,
    StageClear,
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
attachTouch(game, canvas, wrap)

// fit the 480x270 canvas to the window; integer scale when it is close enough
function fit() {
  const vw = window.innerWidth,
    vh = window.innerHeight
  let s = Math.min(vw / W, vh / H)
  const si = Math.floor(s)
  if (si >= 2 && s - si < 0.35) s = si
  canvas.style.width = Math.floor(W * s) + 'px'
  canvas.style.height = Math.floor(H * s) + 'px'
}
window.addEventListener('resize', fit)
fit()
game.applyCrt = () => wrap.classList.toggle('crt', !!game.save.settings.crt)
game.applyCrt()
game.toggleFullscreen = () => {
  const d = document
  if (d.fullscreenElement) d.exitFullscreen?.()
  else
    wrap.requestFullscreen?.().then(
      () => screen.orientation?.lock?.('landscape').catch(() => {}),
      () => {}
    )
}
// a fight pauses itself when the tab goes away
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.scene instanceof Fight) game.scene.autoPause = true
  if (document.hidden) chip.ac?.suspend?.()
  else chip.ac?.resume?.()
})
window.addEventListener('blur', () => {
  const s = game.scene
  if (s instanceof Fight && !s.paused && !s.done && !s.demo) s.autoPause = true
})

// ---------- loading ----------
const names = Object.keys(ASSETS)
let loaded = 0
function drawLoading() {
  g.rect(0, 0, W, H, '#05040e')
  const k = names.length ? loaded / names.length : 1
  if (g.img.logo_s) g.image('logo_s', W / 2 - 53, H / 2 - 50)
  g.rect(W / 2 - 60, H / 2, 120, 4, '#2a1c48')
  g.rect(W / 2 - 60, H / 2, Math.round(120 * k), 4, '#ff4a5a')
}
drawLoading()
// fonts, sprites and the title art first; stage backgrounds stream in behind the title
const first = names.filter((n) => /^(font_|sprites|logo|poster|nightmap|face_)/.test(n))
const later = names.filter((n) => !first.includes(n))
const load = (n) =>
  g.loadImage(n, ASSETS[n]).then(() => {
    loaded++
    if (!game.scene) drawLoading()
  })
// the small logo is a few hundred bytes: get it on screen before everything else
;(ASSETS.logo_s ? load('logo_s').catch(() => {}) : Promise.resolve())
  .then(() => Promise.all(first.filter((n) => n !== 'logo_s').map(load)))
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
    for (let k = 0; k < 4; k++) next()
  })
  .catch((err) => {
    g.rect(0, 0, W, H, '#05040e')
    g.ctx.fillStyle = '#ff4a5a'
    g.ctx.fillText('LOAD ERROR: ' + err.message, 10, 20)
  })

function start() {
  game.go(new Title())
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
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
