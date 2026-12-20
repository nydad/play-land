// BOUNTY: every ELITE room sends one named lieutenant with its grunts. Bigger, 2.5 times the life
// (a heavy, 1.6x), and it shrugs off hits until its poise breaks (OPENING!, like a boss); a JUST
// DODGE on its rush opens it at once. Each type has one move of its own, always announced.
import { clamp, bodyW } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { dropItem } from './items.js'
import { dropCard } from './arcade.js'
import { visW, bigBounds } from './enemy.js'

// Named like the bosses: the romanised Korean name (shortened as GANGNIM is for 강림차사).
export const BOUNTIES = {
  talgwi: { en: 'MALTTUGI', kr: '말뚝이', sig: 'rush' },
  jeoseung: { en: 'ILJIK', kr: '일직사자', sig: 'fan' },
  saseul: { en: 'MANGNANI', kr: '망나니', sig: 'spin' },
  yeou: { en: 'YEOUBI', kr: '여우비', sig: 'dash' },
  crow: { en: 'YEOKJANG', kr: '역장', sig: 'flurry' },
  blossom: { en: 'KKOTSAEM', kr: '꽃샘', sig: 'fan' },
  guard: { en: 'GEUMGAP', kr: '금갑대장', sig: 'quake' },
  wolf: { en: 'EUNGALGI', kr: '은갈기', sig: 'howl' },
}

// MID-BOSS: the big one a FIGHT room past the middle of the map closes on, once a stage
// (data/enemies.js, sim/run.js makeRoom). The lieutenant's rules with more of everything: three
// moves taken in turn, more life and poise, a three-layer bar and a bigger payout.
export const MID = {
  oksajang: { en: 'OKSAJANG', kr: '옥사장', sigs: ['spin', 'rush', 'quake'], hp: 2.5 },
  baengnang: { en: 'BAENGNANG', kr: '백랑', sigs: ['dash', 'flurry', 'howl'], hp: 3 },
  geumgang: { en: 'GEUMGANG', kr: '금강역사', sigs: ['quake', 'rush', 'spin'], hp: 2.5 },
}

export function makeBounty(w, e) {
  const mid = MID[e.type]
  if (mid) {
    e.bounty = mid
    e.mid = true
    e.scale = e.def.scale
    // on top of the elite x1.6: about a third of the stage boss, never close to it
    // A shield and a heavy stagger bar already cost a first-night build time.
    // Keep the first gate's lieutenant near a third of the stage boss.
    const mult =
      w.run.gate === 0 ? (e.type === 'oksajang' ? 2.2 : e.type === 'geumgang' ? 2.35 : mid.hp) : mid.hp
    e.hp = e.max = Math.round(e.max * mult)
    e.poise = 0
    e.poiseMax = Math.max(120, e.max * 0.14)
    e.sigCd = 2
    e.sigI = 0
    w.foe = e
    return
  }
  e.bounty = BOUNTIES[e.type] || BOUNTIES.talgwi
  e.scale = 1.3
  // on top of the elite x1.6: four times a light grunt, two and a half a heavy one, so which
  // lieutenant a room rolls is not a hidden fivefold difference (GEUMGAP vs YEOUBI)
  e.hp = e.max = Math.round(e.max * (e.def.heavy ? 1.6 : 2.5))
  e.poise = 0
  e.poiseMax = Math.max(60, e.max * 0.18)
  e.sigCd = 3
  w.foe = e
}

const P = (w) => w.player
// MANGNANI's chain: the floor ring and the hit share this radius
const SPIN_R = 54
// a mid-boss's round moves reach as far as it is bigger than a lieutenant
const reach = (e) => (e.mid ? e.scale / 1.3 : 1)
// which moves it can start from here
function sigOk(e, id, dx, dy) {
  if (id === 'rush' || id === 'dash') return dx < 260 && dy < 50
  if (id === 'spin' || id === 'flurry' || id === 'quake') return dx < 90 * reach(e) && dy < 30
  // EUNGALGI howls once below 70%; BAENGNANG again below 35%
  if (id === 'howl') return (e.howls || 0) < (e.mid ? 2 : 1) && e.hp < e.max * (e.howls ? 0.35 : 0.7)
  return dx > 60 && dx < 240
}
const dmg = (e, n) => Math.round(n * e.dmgMul)
function warn(w, e, t) {
  w.addFx({ type: 'warn', x: e.x, y: e.y, z: e.def.h * e.scale + 8, life: t, color: '#ff4a5a' })
  w.sfx('tell')
}
// The hit test matches what is drawn: a round move is the ellipse of its floor ring, a rush is
// the lit lane (±12). A jump clears it from the same height that clears a grunt (z 30).
function melee(w, e, s, range, depth, d, o = {}) {
  if (s.hit) return
  const p = P(w)
  if (p.z >= (o.high ?? 30)) return
  const dx = p.x - e.x,
    dy = p.y - e.y
  let inside
  if (o.round) inside = (dx / range) ** 2 + (dy / (range * 0.42)) ** 2 < 1
  else {
    const x0 = e.dir > 0 ? e.x - 6 : e.x - range,
      x1 = e.dir > 0 ? e.x + range : e.x + 6
    inside = p.x + 9 >= x0 && p.x - 9 <= x1 && Math.abs(dy) <= depth
  }
  if (inside)
    if (
      w.hurt(dmg(e, d), e, {
        dir: o.round ? Math.sign(p.x - e.x) || 1 : e.dir,
        kb: o.kb ?? 110,
        down: o.down,
      })
    )
      s.hit = true
}
function shot(w, e, vx, vy, d, kind) {
  w.shots.push({
    volley: w.volley(e),
    owner: 'e',
    kind,
    x: e.x + e.dir * 26,
    y: e.y,
    z: 40,
    vx,
    vy,
    vz: 0,
    r: kind === 'petal' ? 5 : 6,
    dmg: dmg(e, d),
    life: 4,
    reflect: true,
    from: e,
    color: kind === 'petal' ? '#ffb8d8' : '#7dffb0',
  })
}

// Runs before the type's own brain. True when it took the frame.
export function bountyStep(w, e, dt) {
  const p = P(w)
  e.flinch = Math.max(0, (e.flinch || 0) - dt)
  // back on its feet after an opening: armour up again, and a moment before poise builds
  if (e.open && e.st === 'move') {
    e.open = false
    e.poise = 0
    e.poiseLock = w.time + 2
  }
  if (e.st === 'stagger') {
    // reeling: the hurt pose, a shudder, sliding back on its heels (hit[0] is the run pose)
    e.frame = e.def.hit?.[1] ?? e.def.sprite[0]
    e.flinch = Math.floor(e.t * 16) % 2 ? 0.06 : 0
    e.flinchDir = -e.dir
    e.vx *= 0.9
    e.vy = 0
    if (e.t > 1.4) {
      e.st = 'move'
      e.t = 0
    }
    return true
  }
  if (e.st === 'sig') return sigStep(w, e, p, dt)
  if (e.st !== 'move' || e.open) return false
  e.sigCd -= dt
  const dx = Math.abs(p.x - e.x),
    dy = Math.abs(p.y - e.y)
  if (e.sigCd > 0 || !w.onScreen(e.x, 20) || p.st === 'dead' || p.st === 'out') return false
  // a lieutenant has one move; a mid-boss goes round its three, skipping one it cannot start here
  const sigs = e.bounty.sigs || [e.bounty.sig]
  let id = null
  for (let k = 0; k < sigs.length && !id; k++) {
    const c = sigs[((e.sigI || 0) + k) % sigs.length]
    if (sigOk(e, c, dx, dy)) {
      id = c
      e.sigI = ((e.sigI || 0) + k + 1) % sigs.length
    }
  }
  if (!id) return false
  w.releaseToken(e)
  e.st = 'sig'
  e.t = 0
  e.vx = e.vy = 0
  e.dir = Math.sign(p.x - e.x) || e.dir
  e.sig = { id, step: 0, t: 0, n: 0, hit: false, y: p.y }
  // too close to run at you: it hops back first
  if ((id === 'rush' || id === 'dash') && dx < 80) e.sig.step = -1
  return sigStep(w, e, p, dt)
}

function next(s) {
  s.step++
  s.t = 0
  s.hit = false
}
function done(w, e) {
  e.st = 'move'
  e.t = 0
  e.sig = null
  e.sigCd = e.mid ? w.rng.range(3.5, 5) : w.rng.range(5.5, 8)
  e.cd = Math.max(e.cd, 0.6)
}

function sigStep(w, e, p, dt) {
  const s = e.sig
  s.t += dt
  const tell = e.tellMul
  const F = e.def.sprite
  switch (s.id) {
    // MALTTUGI: head down, the lane lights, then the length of the street
    // YEOUBI: three shorter dashes, each re-aimed
    case 'rush':
    case 'dash': {
      const three = s.id === 'dash'
      const wind = (three ? 0.42 : 0.7) * tell
      if (s.step < 0) {
        e.frame = F[1]
        e.vx = -e.dir * 230
        if (s.t > 0.3) {
          e.vx = 0
          s.step = 0
          s.t = 0
        }
      } else if (s.step % 2 === 0) {
        e.frame = F[2]
        e.vx = 0
        if (!s.warned) {
          s.warned = true
          e.dir = Math.sign(p.x - e.x) || e.dir
          warn(w, e, wind)
          w.hazards.push({
            kind: 'lane',
            x: e.x,
            y: e.y,
            dir: e.dir,
            len: three ? 170 : 300,
            life: wind,
            t: 0,
            follow: null,
          })
        }
        if (s.t > wind) {
          next(s)
          s.warned = false
          s.rush = true
          w.sfx('dodge')
        }
      } else {
        e.frame = F[3]
        e.vx = e.dir * (three ? 420 : 360)
        melee(w, e, s, 26 * e.scale, 12, three ? 11 : 15, { down: true, kb: 160 })
        const len = three ? 0.38 : 0.75
        // it pulls up where its sprite would leave the view or meet the room's wall
        const [lo, hi] = bigBounds(w, e)
        const wall = (e.dir < 0 && e.x <= lo + 1) || (e.dir > 0 && e.x >= hi - 1)
        if (s.t > len || wall || !w.onScreen(e.x + e.dir * visW(e), 0)) {
          e.vx = 0
          s.rush = false
          s.n++
          if (three && s.n < 3) {
            s.step++
            s.t = 0
            s.hit = false
          } else done(w, e)
        }
      }
      break
    }
    // ILJIK: five ghostfires in a fan. KKOTSAEM: two fans of petals.
    case 'fan': {
      const petals = e.type === 'blossom'
      const wind = 0.7 * tell
      e.frame = s.t < wind ? F[2] : F[3]
      if (s.t <= dt + 1e-9) warn(w, e, wind)
      const volleys = petals ? 2 : 1
      if (s.t > wind + s.n * 0.45 && s.n < volleys) {
        s.n++
        e.dir = Math.sign(p.x - e.x) || e.dir
        const sp = petals ? 130 : 110
        for (let i = -2; i <= 2; i++) {
          const a = i * (petals ? 0.16 : 0.2) + (s.n === 2 ? 0.08 : 0)
          shot(
            w,
            e,
            e.dir * sp * Math.cos(a),
            sp * Math.sin(a) * 0.6,
            petals ? 7 : 9,
            petals ? 'petal' : 'ghostfire'
          )
        }
        w.sfx('shoot')
      }
      if (s.t > wind + volleys * 0.45 + 0.3) done(w, e)
      break
    }
    // MANGNANI: the chain goes all the way round; the ring on the floor is its reach
    // GEUMGAP: the shield comes down and the ground runs both ways (jump it)
    case 'spin':
    case 'quake': {
      const quake = s.id === 'quake'
      const wind = (quake ? 0.8 : 0.85) * tell
      if (s.step === 0) {
        e.frame = F[2]
        if (s.t <= dt + 1e-9) {
          warn(w, e, wind)
          if (!quake)
            w.hazards.push({
              kind: 'reach',
              x: e.x,
              y: e.y,
              r: SPIN_R * reach(e),
              warn: wind,
              t: 0,
              life: wind + 0.5,
              from: e,
            })
        }
        if (s.t > wind) next(s)
      } else if (s.step === 1) {
        e.frame = F[3]
        if (quake) {
          if (s.t <= dt + 1e-9) {
            w.hazards.push({
              kind: 'shock',
              x: e.x,
              y: e.y,
              r: e.mid ? bodyW(e) : e.def.w,
              speed: 180,
              max: 260,
              dirs: [-1, 1],
              dmg: dmg(e, 12),
              life: 3,
              t: 0,
              from: e,
              down: true,
            })
            w.sfx('stomp')
            w.shake = Math.max(w.shake, 7)
          }
        } else {
          e.flip = Math.floor(s.t * 16) % 2
          melee(w, e, s, SPIN_R * reach(e), 0, 14, { round: true, down: true, kb: 150 })
          if (s.t <= dt + 1e-9) w.sfx('bigswing')
        }
        if (s.t > (quake ? 0.5 : 0.45)) {
          e.flip = 0
          done(w, e)
        }
      }
      break
    }
    // YEOKJANG: five quick pecks walking forward
    case 'flurry': {
      const wind = 0.6 * tell
      if (s.step === 0) {
        e.frame = F[2]
        if (s.t <= dt + 1e-9) warn(w, e, wind)
        if (s.t > wind) next(s)
      } else {
        const beat = 0.15
        e.frame = Math.floor(s.t / (beat / 2)) % 2 ? F[3] : F[2]
        e.vx = e.dir * 70
        const k = Math.floor(s.t / beat)
        if (k !== s.n) {
          s.n = k
          s.hit = false
          if (k < 5) w.sfx('swing')
        }
        if (k < 5) melee(w, e, s, (e.def.atk?.range || 30) * 1.1, 14, 5, { kb: 40 })
        if (k >= 5) {
          e.vx = 0
          done(w, e)
        }
      }
      break
    }
    // EUNGALGI: once, when hurt, it howls and two more come. BAENGNANG calls its own pack, twice.
    case 'howl': {
      e.frame = F[2]
      if (s.t <= dt + 1e-9) {
        warn(w, e, 0.8)
        w.sfx('roar')
      }
      if (s.t > 0.8) {
        e.howls = (e.howls || 0) + 1
        const fod = STAGES[w.room.stage]?.pool
        const type = e.mid || (fod && fod.wolf) ? 'wolf' : 'talgwi'
        for (let i = 0; i < 2; i++) {
          const m = w.spawn({ type, side: i ? 'L' : 'R' })
          m.cd = 1 + i * 0.5
        }
        done(w, e)
      }
      break
    }
    default:
      done(w, e)
  }
  return true
}

// A hit on the lieutenant. True when its armour took it (no knockback, poise instead).
export function bountyReact(w, e, info, dir, d) {
  if (e.open || e.st === 'stagger') return false
  if (!(e.poiseLock > w.time)) e.poise += d * (info.kind === 'fly' ? 2 : 1)
  if (e.poise >= e.poiseMax) {
    openUp(w, e)
    return true
  }
  e.flinch = 0.1
  e.flinchDir = dir
  if (e.st === 'move') e.vx += dir * 30
  return true
}
export function openUp(w, e) {
  if (e.dead) return
  e.poise = 0
  e.open = true
  e.st = 'stagger'
  e.t = 0
  e.sig = null
  e.flip = 0
  e.vx = -e.dir * 60
  e.z = 0
  w.releaseToken(e)
  for (const h of w.hazards) if (h.from === e && (h.kind === 'reach' || h.kind === 'lane')) h.gone = true
  w.pop(e.x, e.y - e.def.h * e.scale - 8, 'OPENING!', '#ffe14d', { big: true })
  w.sfx('break')
}

// paid out where it falls
export function bountyDeath(w, e) {
  if (e.mid) return midDeath(w, e)
  w.pop(e.x, e.y - e.def.h * e.scale - 12, 'BOUNTY', '#ffcf3f', { big: true })
  w.score(5000, true)
  dropItem(w, e.x, e.y, w.stageItem())
  for (let i = 0; i < 5; i++) w.drop(clamp(e.x + (i - 2) * 9, w.left + 8, w.right - 8), e.y, 'coins')
  if (w.rng.chance(0.5)) w.drop(e.x, e.y, 'rice')
  // a wanted poster's worth: a baseball card, now and then the gold toad
  dropCard(w, e.x, e.y)
  if (w.rng.chance(0.2)) w.drop(e.x, e.y, 'toad')
  w.run.tick('bounty', 'bounty')
  // the gold '?' has two: the bar goes over to the one still standing
  if (w.foe === e) w.foe = w.enemies.find((o) => o.bounty && !o.dead && o !== e) || null
}

// a mid-boss pays twice a lieutenant: the score, a stage item, a handful of coins, rice and a card
function midDeath(w, e) {
  w.pop(e.x, e.y - e.def.h * e.scale - 12, 'MID BOSS', '#ff8a3d', { big: true })
  w.score(10000, true)
  w.shake = Math.max(w.shake, 6)
  dropItem(w, e.x, e.y, w.stageItem())
  for (let i = 0; i < 8; i++) w.drop(clamp(e.x + (i - 3.5) * 8, w.left + 8, w.right - 8), e.y, 'coins')
  w.drop(e.x, e.y, 'rice')
  dropCard(w, e.x, e.y)
  if (w.rng.chance(0.35)) w.drop(e.x, e.y, 'toad')
  // once a stage: the next FIGHT room past the middle is a plain one (sim/run.js makeRoom)
  const mids = (w.run.mids = w.run.mids || [])
  if (!mids.includes(w.room.stage)) mids.push(w.room.stage)
  if (w.foe === e) w.foe = null
}
