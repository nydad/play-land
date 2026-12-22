// Street batting. A flight has exactly one direction, chosen at contact.
// Targets, wind-ups and reinforcements stay in the same world as the bat.
import { clamp, VW } from '../core/util.js'
import { GRAV } from './world.js'
import { setPieceLine } from './teach.js'

export const PLACES = {
  basket: { title: '첫 타석', cue: '', sound: 'clack' },
  cart: { title: '고갯길 돌파', cue: '위로 모아쳐 말뚝 맞히기', sound: 'runaway' },
  fence: { title: '장외 홈런', cue: '외야 담장 너머로 날리기', sound: 'bleachers' },
  doors: { title: '막차 출발', cue: '열린 문으로 밀어넣기', sound: 'departure' },
  river: { title: '급류', cue: '아래로 쳐서 물살에 넣기', sound: 'splash' },
  chain: { title: '철문 파괴', cue: '낮게 온 철구를 철문 쪽으로', sound: 'shatter' },
  stones: { title: '산길 개방', cue: '돌탑으로 돌진 유도', sound: 'rockfall' },
}

export function setField(w) {
  const kind = w.room.field
  w.landmark = null
  if (!kind) return
  const first = kind === 'basket'
  const top = w.floor[0]
  const x =
    w.cam.x +
    (first
      ? 191
      : kind === 'fence'
        ? VW - 39
        : kind === 'river'
          ? 313
          : kind === 'cart'
            ? VW - 49
            : kind === 'stones' && !(w.room.row ?? w.room.index)
              ? 215
              : 302)
  const y = first
    ? w.player.y
    : top +
      {
        cart: 14,
        fence: 46,
        doors: 11,
        river: 74,
        chain: 38,
        stones: (w.room.row ?? w.room.index) === 7 ? 64 : 19,
      }[kind]
  w.landmark = {
    kind,
    x,
    y,
    z: 0,
    t: 0,
    hits: new Set(),
    width: kind === 'river' ? 67 : first ? 31 : 23,
    depth: kind === 'fence' ? 35 : first ? 18 : kind === 'river' ? 12 : 16,
  }
  if (!first) setPieceLine(w, 'field.' + kind, { text: PLACES[kind].cue, color: '#ffdf82', t: w.time })
}

const canAim = (a, fly) =>
  fly.by === 'throw' || fly.by === 'charge' || fly.returned || fly.clean || a.kind === 'river'

// Gentle assistance only when a real line can be drawn through the
// target. No late homing, bending backwards or jumping between enemies.
export function fieldLine(w, e, dir, tilt) {
  const a = w.landmark
  if (!a || a.spent || a.kind === 'chain' || a.kind === 'stones' || w.phase !== 'fight') return
  const dy = a.y - e.y
  // A broad stream accepts a diagonal dive into the far bank too.
  const extra = a.kind === 'river' ? 51 * dir : 0
  const dx = (a.x + extra - e.x) * dir
  if (dx < 12 || dx > 290 || Math.abs(dy) > 12 + dx * 0.53) return
  if (Math.abs(dy) > a.depth && Math.sign(dy) !== tilt) return
  // Do not pull a deliberately angled swing back to the centre of a
  // target on the other row. A flat swing can still hit a level pin.
  if (tilt && tilt * dy < -5 && a.kind !== 'fence' && a.kind !== 'basket') return
  return { x: a.x + extra, y: a.y, dx, dy }
}

export function placeFlight(w, e, info) {
  const f = e.fly
  if (!f || e.st !== 'air' || e.def.boss || e.bounty || f.catcher || f.pitching) return
  if (!info.fin && info.kind !== 'throw' && !info.counter) return
  if (info.proc && info.kind !== 'charge') return
  const p = w.player,
    dir = Math.sign(e.vx)
  if (!dir || info.spike || info.atk?.bound) return
  f.clean = !!(info.precise || info.counter || info.atk?.drive || info.kind === 'throw')
  f.returned = !!info.returned
  f.relay = !!info.atk?.relay
  f.fromX = e.x
  f.fromY = e.y
  // Contact in the introductory trio is enough for the visual lesson.
  if (w.room.opener && !w.wave && e.type === 'talgwi' && e.dead && !w.landmark?.spent && dir > 0) {
    e.vx = Math.max(305, e.vx)
    e.vz = Math.max(212, e.vz)
  }
  if (f.clean && !info.atk?.airLink) {
    // A deliberate finish becomes a line drive. Heavies still travel less.
    const speed = info.kind === 'throw' ? 496 : p.armor ? 515 : 430
    if (Math.abs(e.vx) > 90) {
      e.vx = dir * Math.max(Math.abs(e.vx), speed * (e.def.heavy ? 0.82 : 1))
      e.vz = Math.max(e.vz, 204)
    }
  }
  if (Math.abs(e.vx) < 115) return
  const tilt = info.aimY ?? p.inp.y
  const line = fieldLine(w, e, dir, tilt)
  if (line && canAim(w.landmark, f)) {
    e.vy = clamp((line.dy * Math.abs(e.vx)) / line.dx, -315, 315)
    f.aimed = true
    if (w.landmark.kind === 'fence' && (f.clean || f.by === 'throw' || f.by === 'charge')) {
      // A lofted shot clears the rail at its *actual* crossing time.
      // Less than one bat length is too close to lift.
      const time = line.dx / Math.abs(e.vx)
      if (time > 0.085 && time < 0.52 && e.juggle < 4) e.vz = Math.max(e.vz, time * GRAV * 0.5 + 19 / time)
    }
    if (w.landmark.kind === 'river' && tilt > 0 && line.dy >= -w.landmark.depth) {
      f.swept = true
      if (line.dy > 0) e.vy = Math.min(330, Math.max(e.vy, line.dy * 5.75))
    }
  } else if (info.kind === 'charge' || info.kind === 'throw' || info.atk?.sweep) {
    e.vy = tilt * Math.min(209, Math.abs(e.vx) * 0.39)
  }
}

export function openRoad(w, a) {
  const b = w.belt,
    r = w.room
  if (b.bypass || b.open || r.leader || r.event === 'siege' || w.arena || w.phase !== 'fight') return
  const remaining = r.waves.slice(w.wave + 1).flatMap((row) => row.list)
  // Nobody already fighting disappears. This applies only to an entrance
  // the player can actually shut, and never to a named enemy.
  if (
    remaining.some((q) => q.bounty) ||
    w.queue.some((q) => q.bounty) ||
    w.enemies.some((e) => e.bounty && !e.dead)
  )
    return
  b.bypass = true
  a.stopped = remaining.length + w.queue.length
  w.queue.length = 0
  b.gate = r.end
  b.rise = r.path?.height ?? r.pass?.length ?? 0
  w.player.baseRun = Math.max(w.player.baseRun || 0, w.time + 2.7)
  w.run.count('shortcuts')
  w.run.count('cutOff', a.stopped)
  w.spirit(30)
  w.score(800 + 160 * a.stopped, true)
  const end = a.stopped ? '  ·  증원 차단 ' + a.stopped : ''
  w.belt.receipt = { text: PLACES[a.kind].title + end, color: '#81ffd8', t: w.time, life: 2.45 }
}

function scatter(w, a) {
  w.addFx({ type: 'spark', x: a.x, y: a.y, z: 20, color: '#fff690', size: 21, dir: 1, life: 0.25 })
  w.addFx({ type: 'ring', x: a.x, y: a.y, z: 3, r: 53, flat: true, life: 0.33, color: '#7bffd8' })
  w.sfx(PLACES[a.kind].sound)
  w.hitstop = Math.max(w.hitstop, a.kind === 'basket' ? 4 : 8)
  w.kick(1, 5, 7)
}
function smash(w, e, dir, n) {
  if (e.dead || !w.targetable(e) || e.bounty || e.def.boss || e.st === 'grabbed') return
  return w.hit(e, {
    kind: 'fly',
    proc: true,
    dir,
    breaks: true,
    combo: true,
    dmg: n,
    launch: [343, 214],
    hs: 3,
  })
}
function release(w, a, e) {
  a.spent = true
  a.age = 0
  a.origin = a.x
  a.line = a.y
  a.batter = e
  scatter(w, a)
  if (a.kind === 'basket') {
    w.run.count('baskets')
    w.drop(a.x - 10, a.y, 'rice', 10)
    // A loose mask lands on the pan lid even after the body has left.
    a.mask = true
    return
  }
  openRoad(w, a)
  w.run.count('field_' + a.kind)
  const p = w.player
  if (a.kind === 'cart') w.drop(a.x - 8, a.y, 'soda')
  if (e && !e.dead) smash(w, e, 1, a.kind === 'stones' ? 129 : 95)
  if (a.kind === 'fence' || a.kind === 'doors') {
    w.spirit(20)
    if (e?.dead) {
      e.fly = null
      e.vx = a.kind === 'fence' ? 70 : 0
      e.vy = a.kind === 'fence' ? -60 : -30
      e.vz = a.kind === 'fence' ? 395 : 45
      if (a.kind === 'doors') e.gone = true
    }
  }
  if (a.kind === 'stones') {
    for (const o of w.enemies)
      if (Math.abs(o.x - a.x) < 106 && o !== e) smash(w, o, Math.sign(o.x - a.x) || p.dir, 78)
  }
}

// The cart sweeps down the slope. The river moves upriver across the
// foreground. Both still collide once per body while the player runs on.
function followThrough(w, a, dt) {
  a.age += dt
  const water = a.kind === 'river'
  if (!['cart', 'basket', 'river'].includes(a.kind)) return
  if (a.kind === 'basket') {
    a.x = a.origin + 53 * (1 - Math.exp(-a.age * 4))
    return
  }
  a.x += (water ? -310 : Math.min(393, 157 + a.age * 413)) * dt
  a.y = clamp(a.line + (water ? -29 : 57) * Math.min(1, a.age * 1.35), ...w.floor)
  if (a.age > 1.75) return
  for (const o of w.enemies) {
    if (
      o === a.batter ||
      a.hits.has(o) ||
      o.z > 51 ||
      Math.abs(o.x - a.x) > 38 ||
      Math.abs(o.y - a.y) > (water ? 34 : 23)
    )
      continue
    if (smash(w, o, water ? -1 : 1, water ? 74 : 84)) a.hits.add(o)
  }
}

// Doors flash yellow before they shut. A second train is always
// possible. The view reads these same timings, including during hit stop.
export function doorsAt(a) {
  const t = a.t % 4.3
  return {
    gap: clamp(Math.max((4.3 - t) * -4 + 1, 1 - (t - 3.06) * 4), 0, 1),
    warning: t > 2.38 && t < 3.2,
    open: t < 3.2 || t > 4.16,
  }
}

export function stepField(w, dt) {
  const a = w.landmark
  if (!a || w.player.dying || w.phase === 'intro' || w.wave < 0) return
  a.t += dt
  if (a.spent) return followThrough(w, a, dt)
  if (w.phase !== 'fight') return
  if (a.x < w.cam.x - a.width || a.y < w.floor[0] - a.depth || a.y > w.floor[1] + a.depth) {
    w.landmark = null
    return
  }
  if (a.kind === 'chain') {
    const d = w.device
    if (!d || d.kind !== 'crane') return
    if (
      d.safe > d.t &&
      d.breaker &&
      d.speed > 0 &&
      d.z < 48 &&
      Math.abs(d.x - a.x) < 36 &&
      Math.abs(d.y - a.y) < 31
    )
      release(w, a)
    return
  }
  for (const e of w.enemies) {
    if (
      e.gone ||
      e.ally ||
      e.def.boss ||
      e.bounty ||
      e.z > (a.kind === 'fence' ? 109 : 66) ||
      Math.abs(a.x - e.x) > a.width ||
      Math.abs(e.y - a.y) > a.depth
    )
      continue
    if (a.kind === 'stones') {
      if (e.st === 'act' && Math.abs(e.vx) > 131 && !e.dead) return release(w, a, e)
      continue
    }
    const f = e.fly
    if (!f || e.st !== 'air' || f.pitching || f.catcher || f.owner !== 'p' || Math.abs(e.vx) < 104) continue
    if (a.kind === 'basket') {
      if (e.vx <= 0 || w.wave > 1) continue
    } else if (
      a.kind === 'cart' &&
      !(f.clean || f.banked || f.returned || f.by === 'charge' || f.by === 'throw')
    )
      continue
    else if (
      a.kind === 'fence' &&
      (e.vx < 200 ||
        e.z < 16 ||
        !(f.clean || f.by === 'charge' || f.by === 'throw' || Math.abs(e.x - f.fromX) > 97))
    )
      continue
    else if (
      a.kind === 'doors' &&
      (e.z > 45 || !doorsAt(a).open || !(f.aimed || f.clean || f.by === 'throw' || e.vy < -68))
    )
      continue
    else if (a.kind === 'river' && !(e.vy > 43 || f.banked || f.swept || f.fromY < a.y - a.depth)) continue
    return release(w, a, e)
  }
}
