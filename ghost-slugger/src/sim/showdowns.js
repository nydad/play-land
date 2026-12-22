// The opening at-bat belongs to the boss. Each new phase reprises it with
// another beat. Between them the boss reads distance, without rolling the
// same safe option (e.g. another summon) indefinitely.
import { clamp, approach, bodyW } from '../core/util.js'
import { bigBounds } from './enemy.js'
import { placeTarget, nearTarget, crackTarget, RAM_DEPTH } from './duel.js'
import { SHOT_DEPTH } from './marks.js'

export const PLAYS = {
  jangseung: ['ram', '성문 돌파', '위아래로 피하기'],
  dueok: ['battery', '불꽃 강속구', '배트로 받아치기'],
  chasa: ['warrant', '붉은 명부', '달려서 차사에 유도'],
  wolha: ['moon', '달빛 병풍', '빈 줄로 이동'],
  bulgasari: ['magnet', '자력 폭주', '빛나는 고철 치기'],
  heukbeom: ['hunt', '그림자 사냥', '착지 직전 회피'],
}

const ANSWERS = {
  jangseung: [
    ['punch', 'stomp'],
    ['charge', 'punch', 'stomp'],
    ['stomp', 'charge'],
  ],
  dueok: [
    ['club', 'tackle', 'leap'],
    ['leap', 'fire'],
    ['fire', 'club', 'tackle'],
  ],
  chasa: [
    ['rope', 'slash', 'volley'],
    ['blink', 'volley'],
    ['volley', 'slash'],
  ],
  wolha: [
    ['fan', 'slap'],
    ['blink', 'pillars'],
    ['pillars', 'curtain'],
    ['curtain', 'fan'],
  ],
  bulgasari: [
    ['roll', 'swipe', 'pound'],
    ['scrap', 'pound'],
    ['eat', 'swipe', 'roll'],
  ],
  heukbeom: [['claw', 'rush', 'roar'], ['fire', 'pounce'], ['rush', 'roar', 'claw'], ['pounce']],
}

export function callPlay(e, choices) {
  const plan = ANSWERS[e.type]
  if (e.lastForm !== e.phase || e.turn >= plan.length) {
    e.lastForm = e.phase
    e.turn = 0
    return PLAYS[e.type][0]
  }
  if (choices.has('summon') && e.turn === 1) return 'summon'
  let order = plan[e.turn++]
  // NO BRAKES is about its rush: with ground to run on, it runs
  if (e.rule === 'brakes' && e.phase >= 2) order = ['rush', ...order]
  // HOT CORNER: fire from the first answer on, every other turn, not only once he is in RAGE
  if (e.rule === 'hotcorner' && e.phase < 2 && e.turn % 2) order = ['fire', ...order]
  const last = e.history[e.history.length - 1]
  return order.find((k) => choices.has(k) && k !== last) || order.find((k) => choices.has(k))
}

// The collision/telegraph frame remains shared with the regular moves.
// The painting follows the same move clock, including on hit-stop and reload.
export function playPose(e) {
  const m = e.mv,
    a = e.def.play
  if (!m || !a || e.st !== 'mv' || e.dead) return
  const { step: i, t } = m
  if (m.punish) {
    if (['magnet', 'hunt', 'pounce'].includes(m.id) && t < 0.25) return a[3]
    return
  }
  switch (m.id) {
    case 'ram':
      if (i === 1) return a[t < 0.21 ? 0 : 1]
      if (i === 2) return a[2 + (Math.floor(t * 10) % 2)]
      return
    case 'battery':
      if (m.rally) return a[m.rally.step === 'in' ? 0 : m.rally.step === 'wind' ? 1 : t < 0.17 ? 2 : 3]
      if (!i) return
      return a[i % 2 ? (t < 0.25 ? 0 : 1) : t < 0.14 ? 2 : 3]
    case 'warrant':
      if (i >= (e.phase >= 2 ? 4 : 3)) return a[3]
      return a[t < 0.11 ? 0 : t < 0.35 ? 1 : t < 0.47 ? 2 : 3]
    case 'moon':
      if (!(i % 2)) return a[t < 0.22 ? 0 : 1]
      return a[t < 0.12 ? 2 : 3]
    case 'magnet':
      return a[!i ? (t < 0.33 ? 0 : 1) : i === 1 ? 2 : 3]
    case 'pound':
      if (i < 2) return a[i === 0 ? 1 : 3]
      return
    case 'pounce':
      return a[!i ? 0 : i === 1 ? (t < 0.2 ? 1 : 2) : 3]
    case 'hunt': {
      const leap = (e.phase + 1) * 2
      if (i < leap) return
      return a[i > leap ? 3 : t < 0.38 ? 0 : t < 0.59 ? 1 : 2]
    }
  }
}

function begin(m) {
  if (m.seen === m.step) return false
  m.seen = m.step
  return true
}
function next(m) {
  m.t = 0
  m.step++
  m.hit = false
}
function warn(w, e, t) {
  w.sfx('tell')
  w.addFx({
    type: 'warn',
    from: e,
    move: e.mv,
    x: e.x,
    y: e.y,
    z: e.def.h * e.scale + 6,
    life: t,
    color: '#ff4a5a',
  })
}
function lane(w, e, x, y, dir, depth, t, fire = false) {
  const end = dir > 0 ? w.roomR : w.roomL
  const line = {
    kind: 'lane',
    from: e,
    move: e.mv,
    x,
    y,
    dir,
    len: Math.abs(end - x),
    depth,
    t: 0,
    life: t + 1 / 60,
    fire,
  }
  w.hazards.push(line)
  return line
}
function dmg(e, n) {
  return Math.round(n * e.dmgMul * (1 + 0.07 * e.grow) * (e.phase >= 2 ? 1.08 : 1))
}
function recoil(e, m, t) {
  e.frame = e.def.fall[0]
  e.vx = e.vy = 0
  m.punish = true
  return m.t >= t
}
function dashTrail(w, e, frame, dir, color) {
  if (w.frames % 3 === 0)
    w.addFx({ type: 'after', x: e.x, y: e.y, z: e.z, dir, life: 0.14, scale: e.scale, frame, color })
}
function face(e, p) {
  e.dir = Math.sign(p.x - e.x) || e.dir
}
function rangeTarget(w, e, p) {
  return bigBounds(w, e)[p.x < w.midX ? 1 : 0]
}
// The mound: a long throw toward the far side, never the whole arena, so a
// returned pitch drops him where you can reach him while he is down.
const MOUND = 140
function mound(w, e, p) {
  const far = rangeTarget(w, e, p)
  return clamp(p.x + Math.sign(far - p.x) * MOUND, ...bigBounds(w, e))
}

// Get to the far edge before committing. A large body walking straight
// into a slugger is stopped by bigStep. Starting on the same side used to
// pin the general there until the timeout, facing away from the marked door.
// Step around the slugger on the floor, then return to the aiming row.
function takePosition(w, e, p, m, dt, speed, tracking) {
  let y = p.y
  if (w.belt?.edition >= 7) {
    const d = m.side ? -m.side : m.back > w.midX ? 1 : -1
    const gap = (p.x - e.x) * d
    const width = bodyW(e) + 10
    if (gap < -width || gap > width + 48) m.flank = 0
    else if (!m.flank && gap >= 0 && e.x !== m.back) {
      const dy = e.y - p.y
      m.flank = Math.abs(dy) > 9 ? Math.sign(dy) : p.y < (w.floor[0] + w.floor[1]) / 2 ? 1 : -1
    }
    if (m.flank) {
      if (p.y + m.flank * 15 < w.floor[0] || p.y + m.flank * 15 > w.floor[1]) m.flank *= -1
      y = clamp(p.y + m.flank * 25, ...w.floor)
    }
  }
  e.x = approach(e.x, m.back, dt * speed)
  e.y = approach(e.y, y, dt * tracking)
}

// 1. The general is too heavy to turn. Lure him into the wall. At RAGE
// there is a low wave along the crushed lane on impact.
function ram(w, e, p, m, dt) {
  const [lo, hi] = bigBounds(w, e)
  if (m.step === 0) {
    if (begin(m)) {
      m.back = rangeTarget(w, e, p)
      placeTarget(w, e, m, lo, hi)
    }
    const dir = Math.sign(m.back - e.x)
    e.frame = e.def.sprite[1]
    takePosition(w, e, p, m, dt, 315, 120)
    face(e, p)
    dashTrail(w, e, e.frame, -dir, '#ffcf3f')
    // Give the player time to line up with the post even when
    // the general starts with his back against the wall.
    if (m.t > (e.phase === 1 ? 0.75 : 0.62) && (m.back === e.x || m.t > 0.95)) next(m)
  } else if (m.step === 1) {
    const delay = e.phase >= 2 ? 0.57 : 0.81
    e.frame = e.def.sprite[2]
    if (begin(m)) {
      e.dir = (w.belt?.edition >= 7 ? m.back : e.x) < w.midX ? 1 : -1
      e.y = p.y
      warn(w, e, delay)
      lane(w, e, e.x - e.dir * 24, e.y, e.dir, RAM_DEPTH, delay)
    }
    if (m.t >= delay) {
      next(m)
      m.rush = true
      w.sfx('foeswing', { pitch: 0.6, big: true })
    }
  } else if (m.step === 2) {
    e.frame = e.def.sprite[3]
    e.x = clamp(e.x + e.dir * dt * (e.phase >= 2 ? 380 : 310), lo, hi)
    dashTrail(w, e, playPose(e) || e.frame, e.dir, '#ff6254')
    if (
      !m.hit &&
      Math.abs(p.y - e.y) <= RAM_DEPTH &&
      (p.x - e.x) * e.dir >= -24 &&
      (p.x - e.x) * e.dir <= 38 &&
      p.z < 34
    )
      m.hit = !!w.hurt(dmg(e, 16), e, { down: true, kb: 220, dir: e.dir })
    if (e.x === (e.dir > 0 ? hi : lo)) {
      w.shake = 9
      w.sfx('stomp')
      m.rush = false
      // A frame that breaks around him absorbs the shockwave. A
      // clean sidestep along an unmarked lane still earns the down.
      const gate = !m.hit && nearTarget(m.target, e.x, e.y)
      if (e.phase >= 2 && !gate)
        w.hazards.push({
          kind: 'shock',
          from: e,
          x: e.x,
          y: e.y,
          r: 8,
          speed: 176,
          max: 280,
          dirs: [-e.dir],
          dmg: dmg(e, 9),
          t: 0,
          life: 2,
        })
      if (!m.hit) {
        e.forceStagger = true
        if (gate) {
          crackTarget(w, e, m)
          w.hit(e, {
            kind: 'gate',
            dmg: e.max * 0.14,
            proc: true,
            juice: true,
            breaks: true,
            dir: e.dir,
            color: '#ffd760',
          })
        }
      }
      next(m)
    }
  } else return recoil(e, m, 0.74)
}

function throwPitch(w, e, m, speed, damage, flags = {}) {
  const ball = {
    kind: 'fastball',
    from: e,
    atBat: m,
    backfire: true,
    owner: 'e',
    x: e.x + e.dir * 16,
    y: m.aim,
    z: 34,
    r: 6,
    vx: e.dir * speed,
    vy: 0,
    vz: 0,
    life: 2,
    reflect: true,
    color: '#ffa23a',
    dmg: dmg(e, damage),
    ...flags,
  }
  w.shots.push(ball)
  w.sfx('crack')
  return ball
}

// A second swing can win the rally. Stepping off the locked lane
// instead still buys a short approach while the pitcher recovers.
function pitchRally(w, e, p, m) {
  const r = m.rally
  if (m.punish) return recoil(e, m, 0.8)
  if (r.step === 'wind') {
    const delay = 0.64
    if (!r.lined) {
      r.lined = true
      face(e, p)
      m.aim = e.y
      m.lane = lane(w, e, e.x, m.aim, e.dir, SHOT_DEPTH, delay, true)
      warn(w, e, delay)
      w.sfx('windup', { dur: delay })
    }
    e.frame = e.def.sprite[2]
    if (m.t >= delay) {
      r.ball = throwPitch(w, e, m, 332, 16, { rematch: true })
      r.step = 'back'
      m.t = 0
    }
    return
  }
  e.frame = e.def.sprite[r.step === 'in' ? 2 : 3]
  if (r.ball.gone || m.t > 2.25) {
    m.t = 0
    return recoil(e, m, 0.8)
  }
}

// 2. Back to the mound. Each pitch fixes its line before release. A
// returned strike can only knock him over if it actually reaches him.
function battery(w, e, p, m, dt) {
  if (m.rally) return pitchRally(w, e, p, m)
  const n = e.phase >= 2 ? 3 : 2
  if (m.step === 0) {
    if (begin(m)) {
      m.back = w.belt?.edition >= 7 ? mound(w, e, p) : rangeTarget(w, e, p)
      // he pitches back the way he came, toward where you stood
      m.side = Math.sign(p.x - m.back) || 1
    }
    face(e, p)
    e.frame = e.def.sprite[1]
    takePosition(w, e, p, m, dt, 345, 135)
    if (m.t > 0.26 && (m.back === e.x || m.t > 0.95)) next(m)
  } else if (m.step <= n * 2) {
    const wind = m.step % 2
    const i = Math.floor((m.step - 1) / 2)
    if (wind) {
      const delay = (e.phase === 1 ? [0.74, 0.54, 0.67] : [0.61, 0.84, 0.48])[i]
      e.frame = e.def.sprite[2]
      if (begin(m)) {
        e.dir = w.belt?.edition >= 7 ? m.side || (m.back < w.midX ? 1 : -1) : e.x < w.midX ? 1 : -1
        m.aim = p.y
        m.lane = lane(w, e, e.x, m.aim, e.dir, SHOT_DEPTH, delay, true)
        warn(w, e, delay)
        w.sfx('windup', { dur: delay })
      }
      e.y = approach(e.y, m.aim, dt * 160)
      if (m.t >= delay) next(m)
    } else {
      e.frame = e.def.sprite[3]
      if (begin(m)) {
        const speed = (e.phase === 1 ? [184, 239, 286] : [268, 167, 292])[i]
        throwPitch(w, e, m, speed, 14 + i * 2, { first: i === 0, change: e.phase > 1 && i === 1 })
      }
      if (m.t > 0.34) next(m)
    }
  } else {
    // A late return from the opposite foul line still counts. Do not
    // end the at-bat while a live pitch is on its way to either side.
    const pending = w.shots.some(
      (s) => s.atBat === m && !s.gone && (s.owner === 'p' || (p.x - s.x) * s.vx > 0)
    )
    return recoil(e, m, 0.76) && !pending
  }
}

// 3. The reaper signs the exact spot under the player. Lead the last
// stamp back underneath him and leave before the seal closes.
function warrant(w, e, p, m) {
  // The last seal must reach Chasa even from opposite ends of the deck.
  // Set the rhythm once, from the initial distance. Do not move a live mark.
  m.interval ??= clamp((Math.abs(e.x - p.x) - 16) / 306, 0.54, 0.93)
  const n = e.phase >= 2 ? 4 : 3
  e.frame = e.def.sprite[2]
  if (m.step < n) {
    if (begin(m)) {
      face(e, p)
      const warn = m.step === n - 1 ? 0.94 : 0.78
      const mark = {
        kind: 'pillar',
        seal: true,
        from: e,
        move: m,
        x: p.x,
        y: p.y,
        r: 32,
        warn,
        life: warn + 0.3,
        t: 0,
        dmg: dmg(e, 14),
      }
      w.hazards.push(mark)
      m.latest = mark
      w.sfx('tell')
    }
    if (m.t > m.interval) next(m)
  } else if (m.step === n) {
    e.frame = e.def.sprite[3]
    if (m.latest?.fired || m.t > 0.85) next(m)
  } else return recoil(e, m, 0.72)
}

// 4. Alternate banks of petals leave exactly one lit escape lane. The
// opening walks ONE row per volley, so there is always time to get there.
const CURTAIN_SPEED = 294
function moon(w, e, p, m, dt) {
  const n = e.phase >= 2 ? 3 : 2
  if (m.step >= n * 2) return recoil(e, m, 0.78)
  if (m.step % 2 === 0) {
    const t = e.phase >= 2 ? 0.66 : 0.77
    e.frame = e.def.sprite[2]
    if (begin(m)) {
      const [lo, hi] = bigBounds(w, e)
      const y0 = w.floor[0] + 4,
        delta = (w.floor[1] - w.floor[0] - 8) / 4
      m.edge = m.step === 0 ? rangeTarget(w, e, p) : m.edge === lo ? hi : lo
      if (m.step === 0) {
        m.gap = clamp(Math.round((p.y - y0) / delta), 1, 3)
        m.walk = m.gap > 2 ? -1 : 1
      } else {
        if (m.gap === 4 || m.gap === 0) m.walk *= -1
        m.gap += m.walk
      }
      m.safe = y0 + m.gap * delta
      // she throws from a lit row, two away from the gap: the lanes show the
      // way out, following her does not
      m.stand = y0 + ((m.gap + 2) % 5) * delta
      m.lines = []
      e.dir = m.edge === lo ? 1 : -1
      w.addFx({ type: 'puff', x: e.x, y: e.y, z: 40, color: '#ff8ad0', life: 0.26 })
      e.x = m.edge
      e.hidden = false
      for (let i = 0; i < 5; i++)
        if (i !== m.gap)
          m.lines.push(
            lane(w, e, e.dir > 0 ? w.roomL + 5 : w.roomR - 5, y0 + delta * i, e.dir, SHOT_DEPTH, t, true)
          )
      w.sfx('tell')
    }
    e.y = approach(e.y, w.belt?.edition >= 7 ? (m.stand ?? m.safe) : m.safe, dt * 105)
    if (m.t >= t) next(m)
  } else {
    e.frame = e.def.sprite[3]
    if (begin(m)) {
      m.wall = w.volley(e)
      // Exactly one petal borders the gap on its inner side. The
      // neighbouring row still hurts. A swing from the safe row can
      // return the gold petal instead of waiting out the entire fan.
      const inner = m.gap >= 2 ? -1 : 1
      for (const h of m.lines) {
        const petal = (h.y - m.safe) * inner > 0 && Math.abs(h.y - m.safe) < 24
        w.shots.push({
          kind: 'orb',
          from: e,
          volley: m.wall,
          owner: 'e',
          x: h.x,
          y: h.y,
          z: 22,
          r: 6,
          vx: h.dir * CURTAIN_SPEED,
          vy: 0,
          vz: 0,
          life: 1.64,
          dmg: dmg(e, 10),
          reflect: petal,
          petal,
          gap: m.safe,
          color: petal ? '#ffcd53' : '#ff77c0',
        })
      }
      w.sfx('fire')
    }
    // A front and its horizontal gap travel on the same clock as the
    // orbs. Never ask someone near the far wall to change lanes early.
    const h = m.lines[0]
    const front = h.x + h.dir * m.t * CURTAIN_SPEED
    if (!m.wall.passed && (front - p.x) * h.dir >= 0) {
      m.wall.passed = true
      m.wall.threaded = Math.abs(m.safe - p.y) <= 6 && p.z === 0 && !p.dying && p.inv <= 0
    }
    if (m.wall.returning && !m.wall.returning.gone && m.t < 2.35) return
    // the next bank winds up once this one is well past you, not when it reaches the wall
    const past = m.wall.passed && (front - p.x) * h.dir > 70
    if (past || m.t * CURTAIN_SPEED > w.roomR - w.roomL + 6) {
      if (!m.wall.hit && m.wall.threaded) {
        m.clean = (m.clean || 0) + 1
        w.spirit(12)
        w.sfx('ping', { pitch: 1 + m.clean * 0.12 })
        w.addFx({ type: 'ring', x: p.x, y: p.y, r: 18, flat: true, life: 0.23, color: '#7dfcf0' })
        if (m.clean === n) e.forceStagger = true
      }
      next(m)
      // a volley that cut her down ends the dance: she steps in (boss.js close)
      if (w.stats.hurt > m.hurt0 && m.wall.hit) m.step = n * 2
    }
  }
}

// 5. The flashing scrap is connected to the iron eater. Break the link
// during the draw or jump the slam. Old scrap can still be eaten later.
function magnet(w, e, p, m, dt) {
  if (m.step === 0) {
    e.frame = e.def.sprite[2]
    if (begin(m)) {
      face(e, p)
      w.sfx('roar')
      // In rage the second magnetic pole lights up on the far side
      // of the runner. The scrap signals its landing for the full drop.
      const rear = e.phase > 1
      const x = clamp(p.x + (rear ? e.dir * 35 : -e.dir * 24), w.left + 9, w.right - 9)
      const step = p.y - w.floor[0] < 42 ? 1 : -1
      m.core = {
        kind: 'scrap',
        from: e,
        move: m,
        core: true,
        x,
        y: rear ? p.y + step * 33 : p.y,
        r: 17,
        ry: 8,
        life: 5,
        t: 0,
        drop: 0.7,
      }
      w.hazards.push(m.core)
    }
    if (m.core.landed) next(m)
  } else if (m.step === 1) {
    const t = e.phase >= 2 ? 1.42 : 1.75
    if (begin(m)) {
      warn(w, e, t)
      // The exposed lane is not safe just because the boss started
      // on the opposite edge. Give a stationary target the same margin
      // inside the ring. Running, jumping and breaking the link all work.
      m.tug = Math.max(52, (Math.abs(e.x - p.x) - 37) / t - 24)
      m.crush = {
        kind: 'slam',
        move: m,
        from: e,
        x: e.x,
        y: e.y,
        r: 61 * e.scale,
        t: 0,
        warn: t,
        life: t + 0.4,
        dmg: dmg(e, 18),
      }
      w.hazards.push(m.crush)
    }
    if (m.core.batted || (e.burn > 0 && m.t > 0.55)) {
      m.core.gone = true
      m.crush.gone = true
      e.forceStagger = true
      return
    }
    const pull = m.t / t
    m.core.x = approach(m.core.x, e.x, dt * 56)
    // In rage the chain drags the scrap along the lit side row.
    // Staying on the boss's centre line no longer breaks it by accident.
    if (e.phase === 1) m.core.y = approach(m.core.y, e.y, dt * 35)
    if (p.inv <= 0 && !p.dying && p.z === 0) {
      p.x = approach(p.x, e.x, dt * (m.tug + pull * 48))
      p.y = approach(p.y, e.y, dt * 19)
    }
    if (m.crush.fired || m.t > t + 0.15) {
      e.frame = e.def.sprite[3]
      m.core.gone = true
      w.sfx('stomp')
      next(m)
    }
  } else return recoil(e, m, 0.8)
}

// base damage of one shadow and of the landing, before the boss's own multiplier
const HUNT = { shade: 10, slam: 17 }
// 6. The shadows run from opposite sides. The king himself leaps last,
// committing to the ring at take-off. A last-beat dodge topples him.
function hunt(w, e, p, m, dt) {
  if (!m.target) placeTarget(w, e, m, ...bigBounds(w, e))
  const n = e.phase + 1
  // One hit per pass. Once a shadow lands, the rest run through and the
  // landing cannot follow up on the same slugger. A shadow that met a
  // BLOCK or a GUARD did no harm: the hunt goes on (hazards run after
  // the boss, so a shadow that touched her last frame is read here).
  if (m.hurtSeen == null) m.hurtSeen = w.stats.hurt
  let touched = false
  for (const h of w.hazards)
    if (h.move === m && h.kind === 'shade' && h.hit && !h.counted) touched = h.counted = true
  const landed = touched && w.stats.hurt > m.hurtSeen
  m.hurtSeen = w.stats.hurt
  if (!m.struck && landed) {
    m.struck = true
    for (const h of w.hazards) if (h.move === m && h.kind === 'shade') h.hit = true
    if (m.line) m.line.gone = true
    if (m.mark && !m.mark.fired) p.inv = Math.max(p.inv, m.mark.warn - m.mark.t + 0.15)
    else if (m.step < n * 2) {
      m.step = n * 2 + 1
      m.t = 0
      m.seen = -1
    }
  }
  if (m.step < n * 2) {
    const wait = [0, 0.66, 0.56, 0.48][e.phase]
    e.frame = e.def.sprite[2]
    if (m.step % 2 === 0) {
      if (begin(m)) {
        const dir = m.step % 4 === 0 ? -1 : 1
        const x = dir > 0 ? w.roomL : w.roomR
        m.line = lane(w, e, x, p.y, dir, 10, wait)
        w.sfx('tell')
        // the hunt is the king's deadliest move: a struck bell under the howl,
        // so a pack leader's howl in the same arena never sounds like it
        if (m.step === 0) {
          w.sfx('howl', { dur: wait })
          w.sfx('gong')
        }
      }
      if (m.t >= wait) next(m)
    } else {
      if (begin(m)) {
        const { x, y, dir } = m.line
        w.hazards.push({
          kind: 'shade',
          from: e,
          move: m,
          x,
          y,
          dir,
          speed: 425,
          life: 0.87,
          t: 0,
          dmg: dmg(e, HUNT.shade),
          depth: 10,
        })
        w.sfx('foxcut')
      }
      if (m.t >= 0.26) next(m)
    }
  } else if (m.step === n * 2) {
    if (begin(m)) {
      face(e, p)
      w.sfx('roar')
      const x = clamp(p.x, ...bigBounds(w, e))
      m.sx = e.x
      m.sy = e.y
      m.mark = {
        kind: 'slam',
        move: m,
        from: e,
        cairn: nearTarget(m.target, x, p.y),
        x,
        y: p.y,
        r: 46,
        t: 0,
        warn: 0.89,
        dmg: dmg(e, HUNT.slam),
        life: 1.4,
      }
      w.hazards.push(m.mark)
    }
    const k = clamp((m.t - 0.38) / 0.51, 0, 1)
    // Resolve the slam before disarming the rush. Hazards run after the boss.
    m.rush = k > 0.6
    e.frame = e.def.sprite[k > 0 ? 1 : 2]
    e.x = m.sx + (m.mark.x - m.sx) * k
    e.y = m.sy + (m.mark.y - m.sy) * k
    e.z = 4 * k * (1 - k) * 84
    if (m.mark.fired || m.t > m.mark.warn + 0.1) {
      e.z = 0
      e.frame = e.def.sprite[3]
      m.rush = false
      next(m)
    }
  } else return recoil(e, m, 0.78)
}

export const SIGNATURE = { ram, battery, warrant, moon, magnet, hunt }
