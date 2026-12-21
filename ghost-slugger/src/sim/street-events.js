// Field events never own the camera or the input. Missing a bonus doesn't
// block the route. The batting cage machine is a friendly source of throws.
import { setupPlay, playWave, stepPlay } from './breakthrough.js'
import { setupPassage, passageStep } from './procession.js'
import { setupDevice, stepDevice } from './devices.js'
import { dropCard } from './arcade.js'
import { clamp, approach } from '../core/util.js'
import { modResult, setupMod, MOD_PTS } from './mods.js'
import { setPieceLine } from './teach.js'

export function startEvent(w) {
  w.stall = null
  w.machine = null
  setupMod(w)
  setupDevice(w)
  setupPassage(w)
  setupPlay(w)
  if (w.room.event === 'cage') {
    w.machine = { x: w.right - 2, y: w.player.y, next: 1.6, lamp: null, count: 0 }
    setPieceLine(w, 'cage', { text: '공을 쳐서 적에게', color: '#a3faff', t: w.time })
  }
  if (w.room.event === 'train') {
    w.sfx('chime')
    w.belt.rail = 0
  }
}

export function waveEvent(w) {
  playWave(w)
  if (w.room.event === 'courier' && w.wave === 1) {
    w.spawn({ type: 'goldbag', side: 'L', lane: 2 })
    setPieceLine(w, 'courier', { text: '외눈깨비를 쫓아라', color: '#ffcf3f', t: w.time })
    w.sfx('coin')
  }
}
export function finishEvent(w) {
  // Intact timbers collapse when the last guard falls. A missed
  // rescue or a live fire can must never linger at the turn.
  if (w.play?.kind === 'roadblock') {
    for (const a of w.play.posts)
      if (a.hp > 0) {
        for (const dx of [-11, 0, 11]) w.addFx({ type: 'dust', x: a.x + dx, y: a.y, life: 0.36 })
      }
  }
  w.play = null
  // Leave a dead landing safe, including the walk through its exit.
  // Re-arm at the next landing only after another visible warning.
  const v = w.trial
  if (v?.act && v.act.warn && !v.act.vx) {
    v.act = null
    v.next = v.t + 1.3
  }
  if (w.mod) {
    const bonus = modResult(w)
    if (bonus) {
      w.score(MOD_PTS[w.mod], true)
      if (w.mod === 'siege') {
        w.belt.receipt = { text: '포차를 지켰다', color: '#ffcf3f', t: w.time }
        w.sfx('heal')
      }
    }
  }
  w.mod = null
}

export function looseChange(w, e, info) {
  if (
    e.def.ai !== 'courier' ||
    !(info.kind === 'fly' || !info.proc || info.kind === 'special') ||
    e.gifts >= 3
  )
    return
  const n = (e.gifts = (e.gifts || 0) + 1)
  if (n === 3) dropCard(w, e.x, e.y)
  else w.drop(e.x, e.y, n === 1 ? 'coins' : 'rice')
  w.sfx('coin')
}

export function streetEventStep(w, dt) {
  const p = w.player
  if (w.phase !== 'fight' || p.dying || p.st === 'dead') return
  if (w.room.event === 'train') {
    w.belt.rail += dt
    if (w.belt.rail >= 0.73) {
      w.belt.rail = 0
      w.sfx('clack')
    }
  }
  stepDevice(w, dt)
  passageStep(w, dt)
  stepPlay(w, dt)
  const m = w.machine
  if (!m) return
  m.x = w.right + 1
  m.next -= dt
  if (!m.lamp) m.y = approach(m.y, clamp(p.y, w.floor[0] + 3, w.floor[1] - 3), dt * 92)
  if (m.next <= 0.58 && !m.lamp) {
    m.lamp = '#65f3ff'
    w.sfx('windup', { dur: 0.58 })
  }
  if (m.next <= 0) {
    m.next = 2.8
    m.lamp = null
    w.sfx('shoot')
    m.count++
    // A practice pitch can be ignored, or batted through a whole file.
    w.shots.push({
      owner: 'e',
      kind: 'fastball',
      practice: true,
      x: m.x - 12,
      y: m.y,
      z: 23,
      vx: -180,
      vy: 0,
      vz: 0,
      r: 6,
      dmg: 0,
      life: 2.3,
      reflect: true,
      color: '#65f3ff',
    })
  }
}
