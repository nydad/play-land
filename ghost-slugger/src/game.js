// The cabinet: owns input, sound, save and the current screen, with dithered wipes between.
import * as g from './core/gfx.js'
import { load, store, saveRun } from './save.js'
import { tapAt } from './core/taps.js'

export const STEP = 1 / 60

export class Game {
  constructor({ input, chip }) {
    this.input = input
    this.chip = chip
    this.save = load()
    this.scene = null
    this.trans = null
    this.t = 0
    this.touchMode = false
    this.frames = 0
    this.taps = [] // the labels printed this frame, as tap boxes (view/ui.js hints)
    chip.setVolumes(this.save.settings.music, this.save.settings.sfx)
  }
  go(scene, o = {}) {
    if (o.cut || !this.scene) {
      this.trans = null
      return this.swap(scene)
    }
    if (this.trans && !this.trans.swapped) {
      this.trans.to = scene
      return
    }
    this.trans = { to: scene, t: 0, dur: o.dur || 0.2, swapped: false }
  }
  swap(scene) {
    this.scene?.leave?.(this)
    this.scene = scene
    this.taps = []
    this.input.clear()
    scene.enter?.(this)
  }
  step() {
    this.input.poll()
    if (this.input.any) this.chip.ensure()
    this.t += STEP
    this.frames++
    // A real cabinet minute includes hit stop, intros and decisions. Leave
    // pauses, the build sheet, hidden tabs and the ending off the clock.
    const scene = this.scene
    const run = scene?.run
    if (run && !run.final && !scene.demo && !scene.paused && !scene.build && !globalThis.document?.hidden)
      run.playFrames = (run.playFrames || 0) + 1
    const tr = this.trans
    if (tr) {
      tr.t += STEP
      if (!tr.swapped && tr.t >= tr.dur) {
        tr.swapped = true
        this.swap(tr.to)
      }
      if (tr.t >= tr.dur * 2) this.trans = null
      // Poll through the whole wipe, but do not feed a tap to either scene mid-swap.
      if (this.trans) return
    }
    const label = tapAt(this.taps, this.input.pointer)
    if (label) this.input.tapLabel(label)
    this.scene?.update(this)
  }
  draw() {
    this.taps = []
    g.closeup() // a fight asks for its own as it draws
    this.scene?.draw(this)
    const tr = this.trans
    if (tr) {
      const k = tr.swapped ? 1 - (tr.t - tr.dur) / tr.dur : tr.t / tr.dur
      g.ditherFade(Math.max(0, Math.min(1, k)))
    }
  }
  // remember where the run is, so it can be picked up again
  suspend(run, at) {
    if (run && !run.final && !run.demo) saveRun(run, at)
  }
  music(name, passage) {
    if (name) this.chip.play(name, { passage })
    else this.chip.stop()
  }
  sfx(name, o) {
    this.chip.sfx(name, o)
  }
  persist() {
    store(this.save)
  }
  get settings() {
    return this.save.settings
  }
}
