// BATTING CAGE, the second BONUS room. A pitching machine on the right slides to your lane,
// lights its lamp (white straight, red fastball, green change-up) and pitches. Bat the ball back
// into the three target signs: a JUST HIT ball flies harder and steers in further. Knock all
// three down for a SWEEP; they stand again in new lanes. A pitch you let by is a STRIKE: no
// damage, but the chain goes. A ball off the machine's face jams it for a moment.
import { clamp } from '../core/util.js'
import { featById } from '../data/feats.js'

// a JUST HIT is worth twice a plain one: the cage pays for the barrel, not for making contact
export const CAGE_PTS = { hit: 2000, just: 4000, sweep: 6000, clang: 500 }
// HOME RUN DERBY keeps no chain (a walk-in never hits back, so HITS and its BANK would be free
// points). A knock-out pays its own points, a HOME RUN 1,000 on the spot and 2,000 more at TIME UP,
// and one off the SWEET SPOT 1,000 on top of that.
export const DERBY_PTS = { homer: 2000, sweet: 1000 }
export function derbyTally(w) {
  const n = w.stats.homer,
    s = w.stats.sweetHomer || 0
  return {
    pts: n * DERBY_PTS.homer + s * DERBY_PTS.sweet,
    sub: n + ' HOME RUNS' + (s ? ' · ' + s + ' SWEET' : ''),
  }
}
const PITCH = {
  straight: { speed: 230, lamp: '#fff6e0' },
  fast: { speed: 340, lamp: '#ff4a5a' },
  change: { speed: 150, lamp: '#7dff9a' },
}
export const BOX_X = 250 // the batter's box ends here: no walking up to the signs

export function setupCage(w) {
  const mid = (w.floor[0] + w.floor[1]) / 2
  w.cage = {
    m: { x: w.right - 14, y: mid, ty: mid, t: 0, next: 1.6, jam: 0, lamp: null, kind: null },
    targets: [],
    hits: 0,
    sweeps: 0,
    pitches: 0,
    resetT: 0,
  }
  standTargets(w)
}
// three signs in three lanes, staggered in depth so they never line up on one swing
function standTargets(w) {
  const [f0, f1] = w.floor
  const lanes = [f0 + 8, (f0 + f1) / 2, f1 - 8]
  const xs = w.rng.shuffle([300, 318, 336])
  w.cage.targets = lanes.map((y, i) => ({ x: xs[i], y: Math.round(y + w.rng.range(-4, 4)), up: true, t: 0 }))
}

export function updateCage(w, dt) {
  const C = w.cage,
    m = C.m,
    p = w.player
  // the box: the signs are for the ball, not for walking up to
  if (p.x > BOX_X) p.x = BOX_X
  for (const t of C.targets) t.t += dt
  if (C.resetT > 0 && (C.resetT -= dt) <= 0) standTargets(w)
  if (w.phase !== 'fight') return
  m.t += dt
  m.jam = Math.max(0, m.jam - dt)
  // on rails: the machine follows your lane while it reloads, then holds still for the pitch
  if (!m.kind) m.ty = clamp(p.y, w.floor[0] + 4, w.floor[1] - 4)
  m.y += clamp(m.ty - m.y, -90 * dt, 90 * dt)
  if (m.jam > 0) return
  m.next -= dt
  if (!m.kind && m.next <= 0.6) {
    // the lamp: what kind of pitch is coming, 0.6 s ahead
    const r = w.rng.next()
    m.kind = r < 0.25 + w.stage * 0.03 ? 'fast' : r < 0.45 ? 'change' : 'straight'
    m.lamp = PITCH[m.kind].lamp
    w.sfx('tell')
  }
  if (m.kind && m.next <= 0) {
    const P = PITCH[m.kind]
    w.shots.push({
      owner: 'e',
      kind: 'pitch',
      pitch: m.kind,
      x: m.x - 14,
      y: m.y,
      z: 30,
      vx: -P.speed * (1 + w.stage * 0.04),
      vy: 0,
      vz: 0,
      r: 4,
      dmg: 0,
      life: 3,
      reflect: true,
      t: 0,
      color: m.kind === 'fast' ? '#ff8a8a' : '#fff6e0',
    })
    w.sfx('shoot')
    C.pitches++
    m.kind = null
    m.lamp = null
    m.next = w.rng.range(1.05, 1.45)
  }
  for (const s of w.shots) {
    if (!s.pitch || s.gone) continue
    if (s.owner === 'e') {
      // the change-up floats a little
      if (s.pitch === 'change') s.z = 30 + Math.sin((s.t = (s.t || 0) + dt) * 9) * 3
      if (!s.passed && s.x < p.x - 14) {
        s.passed = true
        w.pop(p.x, p.y - 80, 'STRIKE', '#8a80b0')
        w.sfx('deny')
        w.endCombo(true)
      }
      if (s.x < w.left - 20) s.gone = true
      continue
    }
    // a batted ball: the signs, then the machine
    for (const t of C.targets) {
      if (!t.up || Math.abs(s.x - t.x) > 9 || Math.abs(s.y - t.y) > 10) continue
      t.up = false
      t.t = 0
      s.gone = true
      C.hits++
      const pts = s.just ? CAGE_PTS.just : CAGE_PTS.hit
      w.score(pts, true)
      w.pop(t.x, t.y - 46, 'HIT  +' + pts.toLocaleString('en-US'), s.just ? '#ffe14d' : '#fff6e0')
      w.sfx('ping')
      w.hitstop = Math.max(w.hitstop, 5)
      w.kick(1, 3, 6)
      w.addFx({ type: 'spark', x: t.x, y: t.y, z: 40, life: 0.2, color: '#ffe14d', size: 12, dir: 1 })
      if (C.targets.every((o) => !o.up)) {
        C.sweeps++
        C.resetT = 1.2
        w.score(CAGE_PTS.sweep, true)
        w.say('SWEEP', '#ffcf3f', '+' + CAGE_PTS.sweep.toLocaleString('en-US'), 1.2)
        w.sfx('power')
        if (C.sweeps >= featById.sweep.n) w.run.feat('sweep')
      }
      break
    }
    if (!s.gone && Math.abs(s.x - m.x) < 12 && Math.abs(s.y - m.y) < 12) {
      s.gone = true
      m.jam = 1.2
      m.kind = m.lamp = null
      m.next = 1.6
      w.score(CAGE_PTS.clang, true)
      w.pop(m.x, m.y - 40, 'CLANG', '#5ef0ff')
      w.sfx('clang')
    }
  }
}

// the bat meets a pitch: back toward the signs, steered at the nearest one in its lane
export function pitchBack(w, s, p) {
  // JUST HIT here is about where the ball meets the bat: on the barrel, not the handle or the tip
  const perfect = Math.abs(s.x - (p.x + p.dir * 26)) < 9
  s.owner = 'p'
  s.hits = new Set()
  s.reflected = true
  s.just = perfect
  const speed = perfect ? 520 : 380
  s.vx = p.dir * speed
  // only a JUST HIT can be steered into a sign a lane over; a plain one goes back the way it came
  const reach = perfect ? 30 : 10
  const t = w.cage?.targets
    .filter((t) => t.up && (t.x - s.x) * p.dir > 0 && Math.abs(t.y - s.y) < reach)
    .sort((a, b) => Math.abs(a.y - s.y) - Math.abs(b.y - s.y))[0]
  s.vy = t ? clamp(((t.y - s.y) * speed) / Math.max(40, Math.abs(t.x - s.x)), -90, 90) : 0
  s.vz = 0
  s.z = 30
  s.life = 1.6
  s.pierce = 0
  s.color = perfect ? '#ffe14d' : '#fff6e0'
  w.addCombo()
  w.score(perfect ? 300 : 100, true)
  w.hitstop = Math.max(w.hitstop, perfect ? 6 : 3)
  w.sfx(perfect ? 'crack' : 'reflect')
  if (perfect) w.pop(s.x, s.y - 50, 'JUST HIT', '#ffe14d')
  w.addFx({ type: 'spark', x: s.x, y: s.y, z: s.z, life: 0.2, color: s.color, size: 10, dir: p.dir })
}
