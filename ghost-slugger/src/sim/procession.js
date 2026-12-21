// One optional field objective per ascent/descent, shared by its landings.
// The wave director may open the road sooner, but never drops a queued
// squad, a captain or a boss. Everything here runs on the combat clock.
import { reflect } from './procs.js'
import { ACTS } from '../data/passages.js'
import { VW, clamp, bodyW } from '../core/util.js'
import { summon } from './folk.js'

const JADE = '#73ffdb',
  GOLD = '#ffda64'
const enemy = (w, e) => w.targetable(e) && e.st !== 'grabbed'
const sign = (w, text, color = JADE) => {
  w.belt.receipt = { text, color, t: w.time }
}
const notice = (w, a, color = JADE, r = 28) => {
  w.addFx({ type: 'ring', x: a.x, y: a.y, z: (a.z || 0) + 14, color, life: 0.32, r })
  w.addFx({
    type: 'spark',
    x: a.x,
    y: a.y,
    z: (a.z || 0) + 14,
    color,
    dir: w.player.dir,
    life: 0.22,
    size: 13,
  })
}
const close = (a, b, x, y) => Math.abs(a.x - b.x) < x && Math.abs(a.y - b.y) < y

export function setupPassage(w) {
  const q = w.room.pass
  if (!q) {
    w.trial = null
    return
  }
  if (w.trial?.kind === q.kind) {
    if (w.trial.won) w.belt.rise = q.length
    return
  }
  w.trial = { kind: q.kind, t: 0, n: 0, next: 2.08, tally: 0, act: null, helpers: [], won: false }
}

export function objective(w) {
  const v = w.trial
  if (!v || v.won || w.phase !== 'fight') return
  const def = ACTS[v.kind]
  // Leave the location visible between calls.
  if (v.t % 7 > 5.6 && !v.act?.warn) return
  return def.hint + '  ' + v.tally + '/' + def.goal
}

function smash(w, e, dir, dmg, vx = 165, vz = 175) {
  return w.hit(e, {
    kind: 'fly',
    dir,
    dmg,
    launch: [vx, vz],
    breaks: true,
    proc: true,
    combo: true,
    juice: true,
    guardian: true,
    hs: 4,
  })
}

function burst(w, a, dmg, r = 102) {
  notice(w, a, GOLD, r * 0.82)
  for (const e of w.enemies)
    if (enemy(w, e) && Math.hypot(e.x - a.x, (e.y - a.y) * 1.44) < r)
      smash(w, e, Math.sign(e.x - a.x) || 1, dmg, 180, 215)
}

function score(w, v, a, n = 1) {
  if (v.won) return
  const def = ACTS[v.kind]
  v.tally = Math.min(def.goal, v.tally + n)
  w.score(350 * n, true)
  w.spirit(6)
  if (v.tally < def.goal) return
  v.won = true
  // The landing remains open throughout the rest of this passage.
  w.belt.rise = w.room.pass.length
  w.score(4000, true)
  w.run.count('processions')
  w.sfx('chime')
  w.spirit(22)
  sign(w, def.prize + '  +4000', GOLD)
  const p = w.player
  if (v.kind === 'signal') {
    w.slow = Math.max(w.slow, 2.12)
    p.baseRun = w.time + 5
  }
  if (v.kind === 'jar') w.drop(clamp(a.x, w.left + 21, w.right - 21), a.y, 'chicken')
  if (v.kind === 'light' || v.kind === 'moon') burst(w, p, 56, 245)
  if (v.kind === 'beat' || v.kind === 'peak') {
    const dir = p.x - w.cam.x < VW / 2 ? 1 : -1
    summon(w, v.kind === 'peak' ? 'tiger' : 'lion', dir > 0 ? w.left - 25 : w.right + 25, p.y, dir)
  }
  if (v.kind === 'pin' || v.kind === 'wave') {
    p.baseRun = w.time + 6
    p.inv = Math.max(p.inv, 1.6)
    burst(w, p, 37)
  }
  if (v.kind === 'train' || v.kind === 'cairn') {
    for (let i = 0; i < 3; i++) release(v, p, v.kind === 'train' ? 4 : 15, 0.24 + i * 0.38)
  }
  if (v.kind === 'steel' || v.kind === 'lift') burst(w, a, 53, 176)
}

// A released passenger or a magpie waits for a target and then dives.
// The follower has its own position, not an instant off-screen damage roll.
function release(v, a, sprite, delay = 0.45) {
  v.helpers.push({ x: a.x, y: a.y, z: 28, t: 0, delay, sprite, dir: 1 })
}
function help(w, v, dt) {
  for (let i = v.helpers.length - 1; i >= 0; i--) {
    const h = v.helpers[i]
    h.t += dt
    if (h.t > 3.4) {
      v.helpers.splice(i, 1)
      continue
    }
    if (h.t < h.delay) {
      h.z += dt * 43
      continue
    }
    if (!h.target || !enemy(w, h.target))
      h.target = w.enemies
        .filter((e) => enemy(w, e) && e.x >= w.left - 4 && e.x <= w.right + 4)
        .sort((a, b) => b.hp - a.hp)[0]
    const e = h.target
    if (!e) {
      h.y = clamp(h.y, ...w.floor)
      continue
    }
    const x = e.x - h.x,
      y = e.y - h.y,
      z = e.z + 24 - h.z
    h.dir = Math.sign(x) || h.dir
    const d = Math.hypot(x, y, z),
      k = Math.min(1, (246 * dt) / d)
    h.x += x * k
    h.y += y * k
    h.z += z * k
    if (d < 11) {
      notice(w, h, JADE, 19)
      smash(w, e, h.dir, h.sprite === 4 ? 34 : 44, 107, 184)
      v.helpers.splice(i, 1)
    }
  }
}

// The warning strip, the hit box and all deflections use the same object.
// Mark a side of the deck ahead of the slugger, then leave time to react.
function spawn(w, v) {
  const k = v.kind,
    p = w.player,
    [back, front] = w.floor
  const far = p.x - w.cam.x < VW / 2 ? 1 : -1
  const pattern = [82, 181, 104, 231, 158, 68, 246]
  const dx = pattern[v.n % pattern.length]
  const side = v.n % 2 ? 1 : -1
  v.n++
  const x = clamp(p.x + far * (28 + dx * 0.24), w.left + 26, w.right - 26)
  const y = w.room.pass.dir < 0 ? back + 15 : front - 15
  const a = (v.act = { x, y, z: 0, t: 0, hits: new Set(), duration: 7.8 })
  switch (k) {
    case 'jar':
      a.x = clamp(p.x + side * 31, w.left + 9, w.right - 9)
      a.y = back - 28
      a.warn = 0.78
      a.duration = 3.4
      w.sfx('clack')
      break
    case 'wave':
      a.x = w.cam.x + VW / 2
      a.gap = w.cam.x + (side < 0 ? 88 : VW - 88)
      a.y = back - 15
      a.warn = 1.08
      a.duration = 3.6
      w.sfx('windup', { dur: 1.08 })
      break
    case 'steel':
    case 'lift':
      a.x = clamp(p.x + (k === 'lift' ? far * 29 : side * 5), w.left + 11, w.right - 11)
      a.y = k === 'steel' ? (back + front) / 2 : clamp(p.y, back + 10, front - 10)
      a.z = 135
      a.warn = k === 'steel' ? 1.25 : 1.37
      a.duration = 2
      w.sfx('windup', { dur: 0.83 })
      break
    case 'light':
      a.x = w.cam.x + dx
      a.z = 13
      a.duration = 4.8
      break
    case 'moon':
      a.z = 54
      break
    case 'beat':
      a.duration = 8.6
      break
    case 'pin':
      a.x = w.cam.x + VW * [0.73, 0.5, 0.25, 0.5][v.tally]
      a.y = back + [48, 14, 48, 70][v.tally]
      break
    case 'cairn':
      a.x = w.cam.x + VW * [0.55, 0.3, 0.72][v.tally]
      a.held = v.held || 0
      a.duration = 12
      break
    case 'peak':
      a.z = 9
      break
  }
}

function retire(v, delay) {
  v.act = null
  v.next = v.t + (delay ?? ACTS[v.kind].delay)
}
export const BEAT = 1.42
export function beatWindow(a) {
  return a.t % BEAT >= 0.72
}

function contact(w, v, a, dir) {
  const k = v.kind
  notice(w, a, GOLD)
  w.hitstop = Math.max(w.hitstop, 4)
  if (k === 'jar' || k === 'lift') {
    // Turn a downhill hazard into a horizontal projectile.
    a.dir = dir
    a.vx = dir * (k === 'jar' ? 310 : 360)
    a.z = 8
    a.flight = 0
    a.y = clamp(a.y, ...w.floor)
    w.sfx('crack')
    score(w, v, a)
    return
  }
  if (k === 'beat') {
    if (!beatWindow(a)) {
      w.sfx('clank')
      a.miss = a.t
      return
    }
    w.sfx('gong')
    summon(w, 'lion', a.x - dir * 31, a.y, dir)
  }
  if (k === 'signal') {
    w.sfx('surge')
    w.slow = Math.max(w.slow, 1.18)
    v.brake = 1.18
    a.pulled = true
    for (const s of w.shots) {
      if (s.owner !== 'e' || s.gone || !s.reflect || s.pitch) continue
      reflect(w, s, { ...w.player, dir: -Math.sign(s.vx) || dir }, false)
    }
  }
  if (k === 'train') {
    w.sfx('chime')
    release(v, a, 4)
  }
  if (k === 'peak') {
    w.sfx('kkwaeng')
    burst(w, a, 40)
  }
  if (k === 'moon') {
    w.sfx('ping')
    burst(w, a, 48, 128)
  }
  score(w, v, a)
  if (!a.pulled) retire(v)
}

// A flying body also rings the gong or bursts open the luggage.
function canBat(k, a) {
  if (a.vx || a.landed || a.pulled) return false
  if (k === 'jar') return a.t >= a.warn
  if (k === 'lift') return a.z <= 52
  return ['beat', 'train', 'peak', 'moon', 'signal'].includes(k)
}
export function batPassage(w, p, x0, x1, atk) {
  const v = w.trial,
    a = v?.act
  if (!a || w.phase !== 'fight' || !canBat(v.kind, a) || p.hitSet.has(a)) return
  if (a.x < x0 - 13 || a.x > x1 + 13 || Math.abs(a.y - p.y) > atk.depth + 8) return
  if (v.kind === 'moon' && !atk.rise && atk.kind !== 'air' && p.z < 16) return
  if (v.kind !== 'moon' && p.z > a.z + 34) return
  p.hitSet.add(a)
  contact(w, v, a, p.dir)
}

function rolling(w, v, a, dt) {
  a.flight += dt
  a.x += a.vx * dt
  a.z = 6 + Math.abs(Math.sin(a.flight * 13)) * 9
  a.y = clamp(a.y, ...w.floor)
  for (const e of w.enemies)
    if (!a.hits.has(e) && enemy(w, e) && e.z < 43 && close(a, e, bodyW(e) + 18, 20)) {
      a.hits.add(e)
      smash(w, e, a.dir, v.kind === 'jar' ? 48 : 62, 250, 207)
    }
  if (a.x < w.left - 22 || a.x > w.right + 22 || a.flight > 1.3) {
    notice(w, a, GOLD)
    retire(v)
  }
}

function surge(w, v, a, dt) {
  const p = w.player,
    jar = v.kind === 'jar'
  if (a.t < a.warn) {
    a.y = w.floor[0] - (jar ? 28 : 15)
    return
  }
  a.y += (jar ? 65 : 58) * dt
  if (a.y > w.floor[1] + 19) {
    retire(v)
    return
  }
  if (jar) {
    if (!a.touched && p.z < 17 && close(a, p, 15, 7)) {
      a.touched = true
      w.hurt(6, null, { dir: Math.sign(p.x - a.x) || 1, kb: 80, indirect: true })
      notice(w, a, GOLD, 17)
      retire(v)
    }
    return
  }
  const wet = (o) => Math.abs(o.x - a.gap) > 37 && Math.abs(o.y - a.y) < 7
  if (!a.touched && wet(p)) {
    a.touched = true
    if (p.z >= 12 || (p.st === 'dodge' && p.inv > 0)) {
      notice(w, p)
      score(w, v, a)
    } else w.hurt(9, null, { dir: Math.sign(a.gap - p.x) || 1, kb: 122, indirect: true })
  }
  for (const e of w.enemies)
    if (!a.hits.has(e) && wet(e) && enemy(w, e) && e.z < 12) {
      a.hits.add(e)
      smash(w, e, Math.sign(a.gap - e.x) || 1, 15, 112, 149)
    }
}

function falling(w, v, a) {
  if (a.landed) return
  const steel = v.kind === 'steel',
    p = w.player
  // The hoist marks a column. On the moving lift the shadow instead
  // names one patch of deck, with a generous bat window before impact.
  if (steel) a.y = (w.floor[0] + w.floor[1]) / 2
  a.z = 135 * (1 - clamp(a.t / a.warn, 0, 1)) ** (steel ? 0.6 : 1.16)
  if (a.t < a.warn) return
  a.landed = true
  w.shake = Math.max(w.shake, 4)
  w.sfx('heavy')
  notice(w, a, GOLD)
  const under = (o, pad = 0) =>
    Math.abs(o.x - a.x) < (steel ? 23 : 24) + pad && (steel || Math.abs(o.y - a.y) < 15 + pad)
  if (under(p)) w.hurt(12, null, { dir: Math.sign(p.x - a.x) || 1, kb: 145, down: true, indirect: true })
  let hits = 0
  for (const e of w.enemies)
    if (under(e, 5) && enemy(w, e) && smash(w, e, Math.sign(e.x - a.x) || 1, steel ? 58 : 35)) hits++
  if (steel && hits) score(w, v, a, hits)
}

function walkOver(w, v, a, dt) {
  const p = w.player,
    k = v.kind
  if (k === 'light') {
    a.x += Math.sin(a.t * 3) * dt * 21
    a.z = 16 + Math.sin(a.t * 5) * 6
  }
  if (k === 'moon') a.z = 52 + Math.cos(a.t * 4) * 5
  if (k === 'beat') {
    const on = beatWindow(a)
    if (on && !a.on) w.sfx('clack')
    a.on = on
  }
  if (k === 'cairn') {
    if (close(a, p, 40, 22) && p.z < 6 && p.st !== 'down') a.held += dt
    if (a.held < 1.7) return
    v.held = 0
    release(v, a, 15)
  } else if (k === 'light') {
    if (!close(a, p, 26, 17) || p.z > 52) return
    w.spirit(12)
    p.critNext = true
  } else if (k === 'pin') {
    if (!close(a, p, 24, 15) || p.z > 9) return
    p.baseRun = w.time + 3.5
    p.inv = Math.max(p.inv, 0.7)
  } else return
  w.sfx('ping')
  notice(w, a)
  score(w, v, a)
  retire(v)
}

export function passageStep(w, dt) {
  const v = w.trial
  if (!v) return
  v.t += dt
  if (v.kind === 'signal') {
    v.brake = Math.max(0, (v.brake || 0) - dt)
    v.rail = ((v.rail || 0) + dt * (v.brake > 0 ? 20 : 229)) % 756
    if (v.act?.pulled && !v.brake) retire(v)
  }
  if (v.helpers.length) help(w, v, dt)
  if (!v.act) {
    if (v.t >= v.next && (!v.won || ['jar', 'wave', 'lift', 'steel'].includes(v.kind))) spawn(w, v)
    return
  }
  const a = v.act,
    k = v.kind
  a.t += dt
  if (a.vx) {
    rolling(w, v, a, dt)
    return
  }
  if (a.t > a.duration) {
    if (k === 'cairn') v.held = a.held
    retire(v, 1.35)
    return
  }
  if (canBat(k, a)) {
    const e = w.enemies.find(
      (o) => o.fly && o.st === 'air' && Math.abs(o.z - a.z) < 39 && close(o, a, 18, 15)
    )
    if (e) {
      contact(w, v, a, Math.sign(e.vx) || w.player.dir)
      if (v.act !== a || a.vx) return
    }
  }
  if (k === 'jar' || k === 'wave') surge(w, v, a, dt)
  else if (k === 'lift' || k === 'steel') falling(w, v, a)
  else if (a.y < w.floor[0] - 6 || a.y > w.floor[1] + 6) {
    if (k === 'cairn') v.held = a.held
    retire(v, 0.68)
  } else walkOver(w, v, a, dt)
}
