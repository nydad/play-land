// The demo and balance harness steer the same four buttons as a player.
// A route is chosen once per visible signal. Misses, interrupts and an
// abandoned attempt all return the controls to ordinary combat.
import { relicById } from '../data/relics.js'
import { onRoad } from './street-loot.js'

const steer = (distance, dead = 2) => (Math.abs(distance) > dead ? Math.sign(distance) : 0)
const approach = (p, o, dx = 25, dy = 3) => ({ x: steer(o.x - p.x, dx), y: steer(o.y - p.y, dy) })

// A body hit lights the runner's trail. Pick a lane first, and
// commit only in range. A missed dash leaves the runner exposed.
export function readRelay(bot, w) {
  const p = w.player,
    opportunity = p.relay,
    s = bot.s
  if (
    !opportunity ||
    w.time >= opportunity.until ||
    w.time - opportunity.t < s.react ||
    !bot.chance(opportunity, 'relay', s.run) ||
    p.held ||
    p.z ||
    p.webUntil > w.time ||
    (p.st !== 'walk' &&
      p.st !== 'idle' &&
      !(p.st === 'atk' && p.atk?.fin && !p.atk.airLink && !p.atk.drive && p.swingFrame === opportunity.swing))
  )
    return
  let best,
    range = 200
  for (const e of w.enemies) {
    if (!w.targetable(e) || e.ally || e.st === 'down' || e.z > 32 || !w.onScreen(e.x, 3)) continue
    const d = Math.abs(e.x - p.x) + Math.abs(p.y - e.y) * 1.25
    if (d < range) {
      best = e
      range = d
    }
  }
  if (!best) return
  const dx = best.x - p.x,
    dy = best.y - p.y
  const trigger = Math.abs(dx) < 78 && Math.abs(dy) < (p.sheet === 'sori' ? 23 : 11)
  if (!trigger && p.st === 'atk') return
  return { x: trigger ? Math.sign(dx) || p.dir : steer(dx, 48), y: steer(dy, 4), a: trigger && !bot.prev.a }
}

function playReel(bot, w) {
  const p = w.player
  const e = w.enemies.find(
    (o) =>
      o.type === 'yeon' &&
      o.st === 'tell' &&
      o.aim?.reel &&
      !o.aim.reel.cut &&
      !o.dead &&
      w.onScreen(o.x, 0) &&
      o.t >= bot.s.react
  )
  if (!e || !bot.chance(e.aim, 'cut', bot.s.safe)) return
  const k = e.aim.reel,
    dx = k.x - p.x,
    dy = k.y - p.y
  if (Math.abs(dx) > 85) return
  const bat = Math.abs(dy) < 6 && Math.abs(dx) < 37 && !bot.prev.a && p.st !== 'atk'
  return { x: bat ? Math.sign(dx) : steer(dx, 30), y: steer(dy, 4), a: bat }
}

export function readStreet(bot, w) {
  const cut = playReel(bot, w)
  if (cut) return cut
  const p = w.player,
    a = w.landmark,
    s = bot.s
  if (!a || a.spent || a.t > 3.4 || w.wave !== 0 || !bot.chance(a, 'sight', s.safe)) return
  if (bot.play?.target !== a) {
    bot.play = {
      target: a,
      t: w.time,
      used: false,
      late: Math.max(0, 0.04 + (bot.rng.next() - 0.45) * s.sweet * 3),
    }
  }
  const choice = bot.play
  if (choice.used || w.time - choice.t > 3) return
  if (a.kind === 'stones') {
    // Offer a lane. Once the charging lancer is committed, step off.
    const e = w.enemies.find(
      (e) => !e.dead && (e.st === 'tell' || e.st === 'act') && Math.abs(e.y - a.y) < 14
    )
    const exit = a.y - w.floor[0] < 42 ? 1 : -1
    return { y: e && (e.st === 'act' || e.tell - e.t < 0.3) ? exit : steer(a.y - p.y) }
  }
  if (a.kind === 'chain') {
    const d = w.device
    if (!d || d.kind !== 'crane') return
    const aim = { y: steer(d.y - p.y), x: p.x < w.cam.x + 167 ? 1 : 0 }
    if (d.speed < 0 && d.x > p.x && d.x - p.x < 66 && Math.abs(p.y - d.y) < 13 && !bot.prev.a) {
      choice.used = true
      return { x: 1, a: true }
    }
    return aim
  }
  if (a.t < s.react * 0.65) return {}
  const e = w.enemies.find((o) => !o.dead && !o.ally && !o.hidden && o.x > p.x - 4 && o.x < a.x + 30)
  const tilt = a.kind === 'river' ? 1 : a.kind === 'fence' || a.kind === 'basket' ? 0 : -1
  const move = e ? approach(p, e, 55, 4) : { x: 1, y: tilt }
  if (a.kind === 'basket') move.x = move.y = 0
  if (
    p.st === 'charge' &&
    p.chargeLvl === 2 &&
    p.sweetT >= choice.late &&
    e &&
    Math.abs(e.y - p.y) < 12 &&
    e.x - p.x < 66
  ) {
    choice.used = true
    return { x: 1, y: bot.chance(a, 'aim', s.aim) ? tilt : 0, a: false }
  }
  return { ...move, a: true }
}

export function readShowdown(bot, w) {
  const e = w.boss,
    m = e?.mv,
    p = w.player,
    s = bot.s
  if (!m?.signature || e.st !== 'mv' || m.punish || !bot.chance(m, 'read', s.safe)) return
  if (bot.play?.target !== m) bot.play = { target: m, t: w.time, bat: -10 }
  const choice = bot.play
  if (w.time - choice.t < s.react) return {}
  const top = w.floor[0],
    side = p.y - top < 42 ? 1 : -1
  const dir = Math.sign(e.x - p.x) || p.dir
  switch (m.id) {
    case 'ram':
      if (!m.target) return
      return {
        x: steer(m.target.x - p.x, 46),
        y: !m.step ? steer(m.target.y - p.y) : Math.abs(e.y - p.y) < 26 ? (e.y - top < 42 ? 1 : -1) : 0,
      }
    case 'battery': {
      const b = w.shots.find((o) => o.backfire && !o.gone && o.owner === 'e' && (p.x - o.x) * o.vx > 0)
      if (!b) return { x: Math.abs(e.x - p.x) < 108 ? -dir : 0 }
      const swing =
        Math.abs(b.x - p.x) < 32 + Math.abs(b.vx) * 0.135 && w.time - choice.bat > 0.44 && !bot.prev.a
      if (swing) choice.bat = w.time
      return { x: swing ? dir : 0, y: steer(b.y - p.y), a: swing }
    }
    case 'warrant': {
      const k = m.latest
      if (!k) return {}
      if (Math.abs(k.x - e.x) < 26 && Math.abs(k.y - e.y) < 13) {
        choice.leave ??= { x: e.x > w.midX ? -1 : 1, y: side }
        return choice.leave
      }
      if (m.step >= (e.phase === 1 ? 3 : 4)) return
      const tap = Math.floor((w.time - choice.t - s.react) * 60)
      return { x: tap === 2 || tap === 3 ? 0 : dir, y: steer(e.y - p.y) }
    }
    case 'moon': {
      if (!m.safe) return {}
      const flower = w.shots.find((o) => o.petal && !o.gone && o.owner === 'e' && (p.x - o.x) * o.vx > 0)
      if (
        flower &&
        Math.abs(p.y - m.safe) <= 5 &&
        Math.abs(flower.x - p.x) < 64 &&
        w.time - choice.bat > 0.42 &&
        !bot.prev.a &&
        bot.chance(flower, 'return', s.safe)
      ) {
        choice.bat = w.time
        return { x: Math.sign(flower.x - p.x), a: true }
      }
      // Follow the opening, then run in behind the final row.
      return {
        y: steer(m.safe - p.y, 1.5),
        x: m.wall?.passed && m.step >= (e.phase === 1 ? 5 : 7) ? steer(e.x - p.x, 40) : 0,
      }
    }
    case 'magnet': {
      const c = m.core
      if (!c || c.batted) return
      const swing = c.landed && Math.abs(c.x - p.x) < 47 && Math.abs(c.y - p.y) < 12 && !bot.prev.a
      return { ...approach(p, c, 27), x: swing ? Math.sign(c.x - p.x) : steer(c.x - p.x, 27), a: !!swing }
    }
    case 'hunt': {
      const mark = m.mark
      if (mark) {
        if (!choice.used && mark.t > mark.warn - 0.07 && !bot.prev.c) {
          choice.used = true
          return { x: dir, c: true }
        }
        return {}
      }
      if (!m.target || !m.line) return {}
      const move = approach(p, m.target, 8)
      const line = m.line.y
      const offset = m.target.y - line
      const clear = Math.abs(offset) > 13 ? Math.sign(offset) : line - top < 42 ? 1 : -1
      if ((p.y - line) * clear < 18) move.y = clear
      else if (Math.abs(offset) <= 18) move.y = 0
      return move
    }
  }
}

// Read the same landing ring and fork that a person sees. Do not
// abandon a held throw, a dodge or an ongoing pitch duel for a bonus.
export function readLanding(bot, w) {
  const b = w.belt,
    p = w.player,
    ball = b?.orb
  if (
    !ball ||
    ball.phase !== 'back' ||
    (ball.press && ball.t - ball.press.t < 0.31) ||
    !bot.chance(ball, 'ring', bot.s.safe) ||
    p.held ||
    p.z ||
    p.st === 'charge' ||
    b.rushing ||
    w.boss?.mv?.rally
  )
    return
  const live = w.enemies.filter((e) => !e.dead && !e.ally && e.st !== 'enter' && w.onScreen(e.x))
  if (!live.length) return
  const dx = ball.land.x - p.x,
    dy = ball.land.y - p.y
  const near = live.sort((a, b) => Math.abs(a.y - ball.land.y) - Math.abs(b.y - ball.land.y))[0]
  // Keep walking while winding up. The high curve can be met by
  // cutting the diagonal instead of waiting directly underneath it.
  if (ball.t < 0.1 || ball.t > 0.71) return
  if (ball.t < 0.39 + bot.s.react || Math.abs(dy) > 14) {
    if (Math.abs(dy) < 5 && ball.t < 0.18) return
    return { x: steer(dx, 41), y: steer(dy, 4), a: false }
  }
  return { x: Math.sign(near.x - p.x) || p.dir, y: steer(near.y - p.y, 16), a: !bot.prev.a }
}

// A pair on the road: a steady hand reads both and runs to the one it would use, by how often it
// makes that move and whose kit plays to it. A weaker one never looks: it runs on through the nearer.
const HABIT = {
  charge: (s) => s.charge * 1.4,
  launch: (s) => 0.3 + s.charge * 0.5,
  throw: (s) => s.grab * 0.7,
  pound: (s) => s.pound * 0.7,
  air: (s) => s.air * 1.5,
  dodge: (s) => 0.15 + s.dodgeAtk * 0.65,
  item: (s) => s.special * 0.6,
  blood: () => 0.5,
}
const FUSION = 0.5 // two charms made one: no habit of its own
export function roadPick(bot, w) {
  const k = w.pickups.find((k) => onRoad(k) && !k.other)
  if (!k?.pair || !bot.s.safe || k.t < bot.s.react + 0.5) return
  const taste = ({ loot }) => {
    if (loot.type === 'duo') return FUSION ** 2
    const { move, fans } = relicById[loot.id].road
    return (HABIT[move](bot.base) * (fans?.includes(w.run.char) ? 1.4 : 1)) ** 2
  }
  const a = taste(k)
  return bot.chance(k, 'road', a / (a + taste(k.pair))) ? k : k.pair
}

// What it carries changes what it reaches for: the move a treasure works on comes out more often.
const LEAN = {
  cork: { charge: 1.9, early: 0 },
  mitt: { charge: 1.7 },
  ball: { charge: 1.7 },
  beads: { air: 1.8 },
  spikes: { pound: 1.5 },
  kunai: { dodgeAtk: 1.6 },
  crane: { perfect: 1.9 },
  sandals: { perfect: 0, dodgeAtk: 1.5 }, // no JUST DODGE to wait for
}
export function lean(base, has) {
  const s = { ...base }
  for (const id in LEAN) if (has.has(id)) for (const k in LEAN[id]) s[k] = Math.min(0.97, s[k] * LEAN[id][k])
  return s
}

export function takeLane(bot, w, out) {
  const b = w.belt
  const to = w.phase === 'go' && roadPick(bot, w)
  if (to) {
    out.x = 1
    out.y = steer(to.y - w.player.y, 6)
    return
  }
  if (!b?.fork || !(w.phase === 'go' || b.rushing) || w.time - b.fork.since < bot.s.react) return
  const a = b.fork
  const p = w.player
  const hp = p.hp / w.b.maxHp
  const greedy = hp > 0.38 && bot.chance(a, 'gold', bot.s.safe)
  const y = w.floor[0] + (greedy ? 14 : 71)
  out.x = 1
  out.y = steer(y - p.y, 6)
}
