// A pretend player. Drives the attract-mode demo and the balance sims.
// It plays the whole moveset: the string, CHARGE to a HOME RUN on the SWEET SPOT, RUN and the slide
// (Taejin's FLYING KNEE), jump attacks (Taejin's AIR x2), POUND/SLAM, GRAB and the throws, DODGE
// ATTACK, items, props and SPECIAL. A tier is how often it reaches for each of these and how well it
// does them, not only how fast it reacts. Every choice comes off its own seeded rng.
import { readStreet, readShowdown, readRelay, readLanding, takeLane, lean } from './tactics.js'
import { crossed } from './weave.js'
import { ahead } from './path.js'
import { onBeat } from './rally.js'
import { followable } from './techniques.js'
import { Rng, bodyW } from '../core/util.js'
import { COUNTER_SET } from './marks.js'
import { hasRead } from './duel.js'

// react    seconds of lag before a threat registers
// dodge    chance to see a threat at all; perfect: it waits for the JUST DODGE
// aim      lane discipline; special: bothers with items, props and SPECIAL; jump: hops a shock wave
// charge   takes a CHARGE chance; sweet: spread (s) of its release round the SWEET SPOT flash;
//          early: lets go before the HOME RUN; safe: looks round before it winds up
// run, slide, air, pound, grab, dodgeAtk: how often it takes that chance
// throwEye throws the held foe into the crowd, not wherever it happens to face
// counter  holds the bat through a wind-up in reach and starts the swing on the flash (COUNTER);
//          counterEye: spread (s) of that start round the flash
export const SKILLS = {
  novice: {
    react: 0.32,
    dodge: 0.3,
    perfect: 0.04,
    aim: 0.55,
    special: 0.35,
    jump: 0.25,
    charge: 0.15,
    sweet: 0.25,
    early: 0.45,
    safe: 0,
    run: 0.2,
    slide: 0.3,
    air: 0.12,
    pound: 0.3,
    grab: 0.2,
    throwEye: 0.2,
    dodgeAtk: 0.12,
    counter: 0.05,
    counterEye: 0.1,
    lit: 0.15,
  },
  average: {
    react: 0.19,
    dodge: 0.62,
    perfect: 0.2,
    aim: 0.8,
    special: 0.7,
    jump: 0.6,
    charge: 0.4,
    sweet: 0.12,
    early: 0.15,
    safe: 0.5,
    run: 0.5,
    slide: 0.55,
    air: 0.3,
    pound: 0.65,
    grab: 0.75,
    throwEye: 0.6,
    dodgeAtk: 0.45,
    counter: 0.55,
    counterEye: 0.07,
    lit: 0.5,
  },
  expert: {
    react: 0.11,
    dodge: 0.86,
    perfect: 0.42,
    aim: 0.95,
    special: 0.95,
    jump: 0.9,
    // charges a little more than average, but far better timed: a CHARGE is a stand-still, and at
    // 0.7 the expert lost more LIFE to it than it won (BALANCE.md)
    charge: 0.5,
    sweet: 0.06,
    early: 0.03,
    safe: 0.9,
    run: 0.85,
    slide: 0.8,
    air: 0.45,
    pound: 0.95,
    grab: 0.9,
    throwEye: 0.9,
    dodgeAtk: 0.8,
    counter: 0.85,
    counterEye: 0.05,
    lit: 0.8,
  },
}
const AIR = ['jump', 'airswing', 'airatk']

export class Bot {
  constructor(skill = 'average', seed = 1) {
    this.base = this.s = typeof skill === 'string' ? SKILLS[skill] : skill
    this.rng = new Rng(seed)
    this.prev = { a: false, b: false, c: false, d: false }
    this.seen = new Map() // threat -> time first noticed
    this.minds = new WeakMap() // prop/item -> does this player bother with it at all
    this.picks = new WeakMap() // foe -> the chances rolled on it in its current state
    this.plan = null // a move over several frames: the RUN taps, a jump attack, walking into a grab
    this.chg = null // the CHARGE being held: when to let go
    this.parked = false // standing at its spot: no shuffle taps (two taps would start a RUN)
    this.dodgeAt = -1
  }
  frame(w) {
    const p = w.player
    if (this.kit !== w.b) this.s = lean(this.base, (this.kit = w.b).has)
    const s = this.s
    const out = { x: 0, y: 0, a: false, b: false, c: false, d: false }
    const t = w.time
    // ----- threats -----
    let threat = null
    let wait = false // PAPER CRANE: bat down, letting the blow come for the JUST DODGE
    const notice = (key) => {
      if (!this.seen.has(key))
        this.seen.set(key, { t, ok: this.rng.chance(s.dodge), perfect: this.rng.chance(s.perfect) })
      const n = this.seen.get(key)
      return t - n.t >= s.react && n.ok ? n : null
    }
    for (const e of w.enemies) {
      if (e.dead || e.st === 'enter') continue
      const dx = Math.abs(e.x - p.x),
        dy = Math.abs(e.y - p.y)
      if (
        e.st === 'tell' &&
        e.kind !== 'howl' &&
        dy < 18 &&
        dx < (e.kind === 'lunge' || e.kind === 'dash' || e.kind === 'bash' ? 220 : 70)
      ) {
        const n = notice(e)
        // DANBI's CHARGE takes a grunt's blow without flinching: a hand that knows it holds on
        const armored = p.armor && p.st === 'charge' && p.poise < 2 && !e.bounty && !e.def.heavy
        if (n && !(armored && this.chance(e, 'armor', s.safe))) {
          const left = e.tell - e.t
          if (!n.perfect || left < 0.09)
            threat = { e, dir: Math.sign(p.x - e.x) || 1, rush: e.kind !== 'melee' }
          else if (w.b.has.has('crane') && left < 0.4) wait = true
        }
      }
      // a lieutenant's own move (sim/bounty.js) is read like a wind-up: dodge out of the way
      if (e.bounty && e.st === 'sig' && e.sig) {
        const sg = e.sig
        const run = sg.id === 'rush' || sg.id === 'dash'
        const winding = run ? sg.step >= 0 && sg.step % 2 === 0 : sg.step === 0
        const near = run ? dx < 220 && dy < 18 : dx < 80 && dy < 26
        if (winding && near && (run || sg.id === 'flurry' || sg.id === 'spin')) {
          const n = notice(sg)
          if (n && (!n.perfect || sg.t > 0.3)) threat = { e, dir: Math.sign(p.x - e.x) || 1, rush: run }
        }
      }
      if (e.def.boss && e.st === 'mv' && e.mv) {
        const m = e.mv
        // Read the stomp off its own floor tell. Dodging the start of the wind-up
        // would leave the bot exposed precisely when the wave arrives.
        if (m.id === 'stomp') continue
        const key = m
        const near = dx < 110 && dy < 26
        const rushing = m.id === 'charge' || m.id === 'tackle' || m.id === 'roll' || m.id === 'rush'
        if ((near && m.step % 2 === 0) || (rushing && m.step === 0 && dy < 22)) {
          const n = notice(key)
          // waiting for the JUST DODGE means reading how long the wind-up has left: its warning
          // mark runs for exactly the tell (boss.js warn). A move with none falls back on 0.4 s,
          // which a short tell never reaches; the old rule waited out every claw that way
          const wf = n?.perfect && w.fx.findLast((f) => f.type === 'warn' && Math.abs(f.x - e.x) < 60)
          const left = wf && wf.t < wf.life ? wf.life - wf.t : null
          const late = left != null ? left < 0.09 : m.t > 0.4
          if (n && (!n.perfect || late)) threat = { e, dir: Math.sign(p.x - e.x) || 1, rush: rushing }
        }
      }
    }
    for (const sh of w.shots) {
      // cage pitches do no harm: cageStance swings at them
      if (sh.owner === 'p' || sh.pitch) continue
      const ahead = (p.x - sh.x) * Math.sign(sh.vx || 1)
      if (ahead > 0 && ahead < 60 && Math.abs(sh.y - p.y) < 12) {
        const n = notice(sh)
        if (n) {
          // a skilled bot bats it back instead
          if (sh.reflect && this.rng.chance(s.aim * 0.5) && p.st !== 'atk') {
            out.x = Math.sign(sh.x - p.x)
            out.a = true
          } else threat = { e: sh, dir: 0, shot: true, ahead }
        }
      }
    }
    let jump = false
    let evade = null // the way out of a mid-boss's lit lanes (-1 up, 1 down, 0 hold)
    // a lieutenant already running at you down your lane: hop it (the rush passes under z 30)
    for (const e of w.enemies) {
      const sg = e.bounty && e.st === 'sig' && e.sig
      if (!sg || !sg.rush) continue
      const gap = (p.x - e.x) * e.dir
      if (sg.id === 'wall') {
        // GEUMGANG's SHIELD WALL walks slower and covers every lit lane: hop it late, or DODGE
        // through the shield when the hop is not there
        if (p.y <= sg.lo || p.y >= sg.hi || gap <= 0 || !notice(sg)) continue
        const lead = gap - bodyW(e) - 6
        if (lead < 26 && this.rng.chance(s.jump)) jump = true
        else if (lead < 14) threat = { e, dir: -e.dir, rush: true }
        continue
      }
      if (Math.abs(e.y - p.y) > 14) continue
      if (gap > 0 && gap < 70 && notice(sg)) jump = this.rng.chance(s.jump) || jump
    }
    for (const h of w.hazards) {
      if (
        h.kind === 'quakeTell' &&
        Math.abs(p.y - h.y) < 18 &&
        notice(h) &&
        h.life - h.t < 0.14 &&
        Math.abs(p.x - h.x) < 62
      )
        jump = this.rng.chance(s.jump) || jump
      if (h.kind === 'shock' && Math.abs(p.y - h.y) < 20) {
        for (const d of h.dirs) {
          const front = h.x + d * h.r
          const gap = (p.x - front) * d
          if (gap > 0 && gap < 95 && notice(h) && gap < 40) jump = this.rng.chance(s.jump) || jump
        }
      }
      if (
        (h.kind === 'slam' || h.kind === 'pillar' || h.kind === 'reach') &&
        !h.fired &&
        Math.abs(p.x - h.x) < h.r + 10 &&
        Math.abs(p.y - h.y) < h.r * 0.5 + 10
      ) {
        if (notice(h)) {
          out.x = Math.sign(p.x - h.x) || 1
          out.y = Math.sign(p.y - h.y) || 1
          if (h.warn - h.t < 0.25) threat = { e: h, dir: out.x, area: true }
        }
      }
      if (h.kind === 'lane' && h.sig) {
        // a mid-boss's lit lanes (CHAIN LASH, SHIELD WALL): walk to the lane left open before
        // anything else, and DODGE the crack of the chain when still standing in a lit one
        const ahead = (p.x - h.x) * h.dir
        if (ahead < -8 || ahead > h.len + 10) continue
        if (h.sig.id === 'wall') {
          if (notice(h.sig)) evade = Math.abs(p.y - h.safeY) > 2 ? Math.sign(h.safeY - p.y) : 0
          continue
        }
        const dy = Math.abs(p.y - h.y)
        if (dy > (h.safeY == null ? 17 : 13) || !notice(h)) continue
        if (h.safeY != null) evade = Math.sign(h.safeY - p.y)
        else {
          evade = p.y < h.y ? -1 : 1
          if (p.y + evade * 18 < w.floor[0] || p.y + evade * 18 > w.floor[1]) evade = -evade
        }
        if (dy <= 12.5 && h.life - h.t < 0.12) threat = { e: h, dir: 0, rush: true }
        continue
      }
      if (h.kind === 'lane' && Math.abs(p.y - h.y) < 16 && notice(h)) out.y = p.y < h.y ? -1 : 1
    }
    // Read the public floor signals. A novice ducks away from a
    // handcart. A better player tries to send it back with the bat.
    const d = w.phase === 'fight' && w.device
    let swing = 0
    if (d) {
      const dx = d.x - p.x,
        dy = Math.abs(d.y - p.y)
      if (
        d.kind === 'steam' &&
        d.active &&
        !d.fired &&
        Math.abs(dx) < 34 &&
        dy < 16 &&
        notice(d) &&
        d.go - d.t < 0.2
      )
        jump = this.chance(d, 'steam' + d.n, s.jump) || jump
      if (d.kind === 'cart' && d.active && !d.returned && dy < 14 && dx > 0 && dx < 95 && notice(d)) {
        if (dx < 68 && this.chance(d, 'cart' + d.n, s.special)) swing = 1
        else if (dx < 48 && this.chance(d, 'skip' + d.n, s.jump)) jump = true
      }
      if (
        d.kind === 'crane' &&
        dy < 12 &&
        !(d.safe > d.t) &&
        d.z < 38 &&
        Math.abs(dx) < 75 &&
        dx * d.speed < 0 &&
        notice(d)
      ) {
        if (Math.abs(dx) < 65 && s.special > 0.5) swing = Math.sign(dx)
        else if (Math.abs(dx) < 44) threat = { e: d, rush: true }
      }
    }
    const ctr = !jump && !wait && this.counterRead(w, p)
    // nothing hit in a quarter of a minute: rolling a lane away from every hop of the last frog would
    // go on for ever, so it stands its ground
    if (threat?.rush && t - this.dmgAt > 15) threat = null
    // ----- respond -----
    const free = ['idle', 'walk', 'atk', 'charge'].includes(p.st)
    const reading =
      free && w.belt && w.phase === 'fight' && (w.arena ? readShowdown(this, w) : readStreet(this, w))
    const follow =
      !reading &&
      !threat &&
      !jump &&
      free &&
      w.belt &&
      w.phase === 'fight' &&
      (readLanding(this, w) || readRelay(this, w))
    const running = w.belt && (w.phase === 'go' || (w.belt.rushing && this.chance(w.room, 'carry', s.safe)))
    if (reading || follow) {
      this.chg = this.plan = null
      Object.assign(out, { x: 0, y: 0, a: false }, reading || follow)
    } else if (ctr && (!threat || threat.e === ctr.e)) {
      this.chg = this.plan = null
      Object.assign(out, ctr.out)
    } else if (jump && free && p.st !== 'atk') {
      out.b = true
      this.plan = this.chg = null
    } else if (threat?.shot && free && (threat.ahead > 26 || p.dodges <= 0)) {
      // room to spare: step out of its lane, or hop it
      if (threat.ahead < 30 && this.rng.chance(s.jump * 0.5)) out.b = true
      else out.y = p.y < threat.e.y ? -1 : 1
      if (p.y - 2 <= w.floor[0]) out.y = 1
      if (p.y + 2 >= w.floor[1]) out.y = -1
    } else if (threat && p.dodges > 0 && (free || p.st === 'jump')) {
      // tapped, not held: inside a swing the DODGE only cancels the recovery, and a press made
      // during the swing has gone stale by then (player.js buffers 0.12 s). Held, it never fired
      out.c = !this.prev.c
      this.plan = this.chg = null
      const away = threat.dir || (this.rng.chance(0.5) ? 1 : -1)
      if (!threat.rush && !threat.area && !threat.shot && this.chance(threat.e, 'through', s.safe)) {
        out.x = -away
        out.y = 0
      } else if (threat.rush) {
        out.y = p.y > (w.floor[0] + w.floor[1]) / 2 ? -1 : 1
        out.x = 0
      } else if (threat.shot) out.y = this.rng.chance(0.5) ? -1 : 1
      else out.x = away
    } else if (wait && !threat && free) {
      this.plan = this.chg = null
    } else if (swing && free && p.st !== 'atk') {
      out.x = swing
      this.press(out)
      this.plan = this.chg = null
    } else if (evade != null && free) {
      out.x = 0
      out.y = evade
      out.a = false
      this.plan = this.chg = null
    } else if (p.st === 'grab') {
      this.grabStep(w, p, out, threat)
    } else if (p.st === 'dodge') {
      this.dodgeStep(w, p, out)
    } else if (this.plan?.kind === 'air' && AIR.includes(p.st)) {
      this.airStep(w, p, out)
    } else if (running || w.phase === 'go') {
      Object.assign(out, ahead(w))
      this.plan = this.chg = null
    } else if (w.cage && free && !out.a) {
      this.cageStance(w, p, out)
    } else if (free && !out.a) {
      this.fight(w, p, out)
    }
    // Bank the next twin spell through a few exchanges. Still spend
    // singles under pressure, at low health or against a boss.
    const bank =
      w.belt &&
      p.sp < 300 &&
      !w.boss &&
      !threat &&
      p.hp > w.b.maxHp * 0.3 &&
      w.belt.index % 4 < (s.special < 0.5 ? 1 : s.special < 0.8 ? 2 : 3)
    if (
      !reading &&
      !follow &&
      !running &&
      !bank &&
      p.sp >= 100 &&
      free &&
      p.st !== 'charge' &&
      this.rng.chance(0.03 * s.special)
    ) {
      const near = w.enemies.filter((e) => !e.dead && !e.ally && Math.abs(e.x - p.x) < 140)
      if (near.length >= 3 || w.boss) {
        out.d = true
        // the WISP DASH cuts the way the stick points: toward the boss, or where most of them are
        if (p.moves.special === 'wisp') {
          const side = near.reduce((n, e) => n + Math.sign(e.x - p.x), 0)
          out.x = w.boss && !w.boss.dead ? Math.sign(w.boss.x - p.x) || p.dir : Math.sign(side) || p.dir
        }
      }
    }
    if (w.belt && !threat && !jump) takeLane(this, w, out)
    // edges
    const f = {
      x: out.x,
      y: out.y,
      a: out.a,
      b: out.b,
      c: out.c,
      d: out.d,
      pa: out.a && !this.prev.a,
      pb: out.b && !this.prev.b,
      pc: out.c && !this.prev.c,
      pd: out.d && !this.prev.d,
      ra: !out.a && this.prev.a,
    }
    this.prev = { a: out.a, b: out.b, c: out.c, d: out.d }
    if (this.seen.size > 200) this.seen.clear()
    return f
  }
  // COUNTER: a regular winding up in reach and facing her. Stand in its lane with the bat down,
  // then start the swing on the flash (marks.js setCounter). One roll per wind-up; it only tries
  // when it can stand still long enough before the flash for the swing to count.
  counterRead(w, p) {
    const s = this.s
    let c = this.ctr
    if (c && (c.e.dead || c.e.st !== 'tell' || c.e.tell !== c.tell || w.time > c.until)) c = this.ctr = null
    if (!c) {
      if (!s.counter || !w.belt || w.phase !== 'fight' || p.z > 0 || p.held) return null
      if (p.st !== 'idle' && p.st !== 'walk' && p.st !== 'atk') return null
      for (const e of w.enemies) {
        if (e.st !== 'tell' || e.dead || e.ally || e.def.boss || e.bounty || e.tell < 0.19) continue
        if (e.kind === 'howl' || e.kind === 'sweep') continue
        const dx = e.x - p.x
        if (Math.abs(dx) > 40 + bodyW(e) || Math.abs(e.y - p.y) > 9 || e.dir !== (Math.sign(-dx) || 1))
          continue
        const left = e.tell - e.t
        if (left < 0.12 || e.t < s.react) continue
        if (!this.chance(e, 'counter', s.counter)) continue
        const g = (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 2
        const at = Math.max(0.02, 0.14 + g * s.counterEye)
        // it has to stand set a moment before the flash: the swing in hand runs out first
        const a = p.atk
        const busy =
          p.st === 'atk' && a
            ? Math.max(0, a.start + a.active + a.rec - p.t * 60 * w.b.atkSpeed) / (60 * w.b.atkSpeed)
            : 0
        const still = p.st === 'atk' ? -busy : p.stillSince != null ? w.time - p.stillSince : 0
        if (still + left - at < COUNTER_SET + 0.02) continue
        c = this.ctr = { e, at, tell: e.tell, until: w.time + left + 0.1 }
        break
      }
      if (!c) return null
    }
    const e = c.e
    const out = { x: 0, y: Math.abs(e.y - p.y) > 2 ? Math.sign(e.y - p.y) : 0, a: false }
    if (p.st === 'atk' || this.prev.a || e.tell - e.t > c.at) return { e, out }
    out.x = Math.sign(e.x - p.x) || p.dir
    out.y = 0
    out.a = true
    this.ctr = null
    return { e, out }
  }
  // one roll per chance: the same foe in the same state gives the same answer until it changes
  // state, so a long walk-in is one decision, not sixty
  chance(o, what, p) {
    let m = this.picks.get(o)
    if (!m || m.st !== o.st) this.picks.set(o, (m = { st: o.st }))
    if (!(what in m)) m[what] = this.rng.chance(p)
    return m[what]
  }
  // a fresh press: a held button is not a second press
  press(out) {
    out.a = !this.prev.a
  }
  fight(w, p, out) {
    const s = this.s
    // a bat made for the big swing comes back more often, and a CORKED one is back in half the time
    const leaned = w.b.has.has('cork') || w.b.has.has('mitt') || w.b.has.has('ball')
    // CHARGE in hand: see it through
    if (this.chg && this.chargeStep(w, p, out)) return
    if (p.st === 'charge') {
      // a CHARGE it never meant (a held ball, the end of a string): let it go
      out.a = false
      return
    }
    if (w.belt && p.st === 'atk' && p.hitSet?.size) {
      const a = p.atk
      // WORK GLOVES: the string only opens it up; let go of ATTACK and walk into it
      const soft = w.b.has.has('gloves') && !this.plan && !a.fin && !p.z
      const body =
        soft && [...p.hitSet].find((e) => e.def && !e.def.boss && e.st === 'hurt' && w.targetable(e))
      if (body && this.chance(p.hitSet, 'hands', s.grab * 0.6)) this.plan = { kind: 'grab', f: 0, tg: body }
      // Commit to a branch once per swing. A novice will often notice
      // the launch too late, and a good player can still dodge out.
      // Prefer a spare dodge. A single-roll slugger can risk one on a hit. Attack from a sidestep in a
      // crowd, retreat against a tough target or slip behind a loner.
      if (
        p.setup &&
        !p.setup.foe.dead &&
        (p.dodges > 1 ||
          (p.dodges === 1 && w.b.dodges === 1 && this.chance(p.hitSet, 'commit', s.safe * 0.41))) &&
        !this.prev.c &&
        this.chance(p.hitSet, 'weave', s.dodgeAtk * (p.setup.sky ? 0.18 : 0.23))
      ) {
        const more = w.enemies.some((o) => o !== p.setup.foe && w.targetable(o) && (o.x - p.x) * p.dir > 53)
        if (!p.setup.sky && more && this.chance(p.hitSet, 'bank', w.room.path ? 0.8 : 0.33))
          out.y = p.y - w.floor[0] > 34 ? -1 : 1
        else if (
          !p.setup.sky &&
          (p.setup.foe.def.heavy || p.setup.foe.bounty || this.chance(p.hitSet, 'reentry', 0.32))
        )
          out.x = -p.dir
        else out.x = p.dir
        out.c = true
        this.plan = this.chg = null
        return
      }
      if (a.bound) {
        if (p.bounceAt != null && this.chance(p.hitSet, 'rebat', s.aim)) this.press(out)
        return
      }
      if (this.plan?.kind === 'grab') return
      if ((a.rise || a.chase || a.volley) && followable(p) && this.chance(p.hitSet, 'follow', s.aim)) {
        // on the beat when it can (rally.js onBeat), the way it plays the string's branch below
        const f = p.t * 60 * w.b.atkSpeed
        if (this.chance(p.hitSet, 'beat', 0.73 * s.safe) && f < a.start + a.active + 6 && !onBeat(p, f))
          return
        if (!a.rise) {
          const bodies = w.enemies.some((e) => w.targetable(e) && e.st !== 'air' && (e.x - p.x) * p.dir > 40)
          if (a.chase && this.chance(p.hitSet, 'volley', s.air)) out.y = -1
          else if (bodies && this.chance(p.hitSet, 'line', s.aim)) out.x = p.dir
          else if (this.chance(p.hitSet, 'bound', s.safe * 0.5)) out.y = 1
        }
        this.press(out)
        return
      }
      if (a.branch) {
        const rear = w.enemies.some(
          (e) =>
            w.targetable(e) && (p.x - e.x) * p.dir > 4 && Math.abs(p.x - e.x) < 53 && Math.abs(e.y - p.y) < 20
        )
        const lift = [...p.hitSet].some(
          (e) => e.def && !e.def.boss && !e.bounty && !e.dead && e.hp > 23 && e.st === 'hurt'
        )
        if (
          p.setup &&
          this.prev.a &&
          !a.weave &&
          !p.z &&
          !rear &&
          (p.setup.foe.hp > 47 || p.hitSet.size > 1) &&
          this.chance(p.hitSet, 'hold', s.safe * (leaned ? 0.7 : 0.38))
        ) {
          this.startCharge(w, p, out, p.setup.foe)
          this.chg.drive = false
          return
        }
        if (
          this.chance(p.hitSet, 'tune', (p.sheet === 'sori' ? 0.12 : 0) + 0.73 * s.safe) &&
          [...p.hitSet].some((e) => e.def && w.targetable(e))
        ) {
          const f = p.t * 60 * w.b.atkSpeed
          if (f < a.start + a.active) return
          if (onBeat(p, f)) {
            this.press(out)
            return
          }
        }
        if (
          p.sheet === 'gangsoe' &&
          lift &&
          this.chance(p.hitSet, 'clutch', 0.13 + s.safe * (rear ? 0.42 : 0.11))
        )
          out.x = p.dir
        else if (!a.hook && rear && this.chance(p.hitSet, 'gather', s.safe * 0.55)) out.x = -p.dir
        else if (rear && this.chance(p.hitSet, 'sweep', s.safe + 0.1)) out.y = 1
        else if (lift && !a.hook && this.chance(p.hitSet, 'cross', s.air * 0.39)) {
          out.b = !this.prev.b
          return
        } else if (a.hook && this.chance(p.hitSet, 'rush', s.aim)) out.x = p.dir
        else if (lift && this.chance(p.hitSet, 'rise', s.air * 0.75)) out.y = -1
        if (out.y || out.x) {
          this.press(out)
          return
        }
      }
    }
    // food first when hurt
    if (p.hp < w.b.maxHp * 0.45) {
      const food = w.pickups.find(
        (k) =>
          !k.gone &&
          !k.magnet &&
          k.x >= w.left - 8 &&
          k.x <= w.right + 8 &&
          k.y >= w.floor[0] - 1 &&
          k.y <= w.floor[1] + 1 &&
          (k.kind === 'rice' || k.kind === 'chicken')
      )
      if (food) {
        out.x = Math.sign(food.x - p.x)
        out.y = Math.abs(food.y - p.y) > 3 ? Math.sign(food.y - p.y) : 0
        return
      }
    }
    const d = w.device
    if (d && w.phase === 'fight' && this.chance(d, 'use', s.special)) {
      const dx = d.x - p.x,
        dy = d.y - p.y
      if (
        d.kind === 'idol' &&
        d.hp > 0 &&
        d.x >= w.left &&
        d.y >= w.floor[0] - 3 &&
        d.y <= w.floor[1] + 3 &&
        Math.abs(dx) < 82
      ) {
        out.x = Math.abs(dx) > 34 || dx * p.dir < 0 ? Math.sign(dx) : 0
        out.y = Math.abs(dy) < 8 ? 0 : Math.sign(dy)
        if (Math.abs(dx) < 46 && Math.abs(dy) < 13) this.press(out)
        return
      }
      if (
        d.kind === 'lotus' &&
        d.active &&
        d.open &&
        d.x >= w.left &&
        p.hp < w.b.maxHp - 15 &&
        Math.abs(dx) < 59 &&
        Math.abs(dy) < 30 &&
        Math.abs(dx) + Math.abs(dy) * 2 > 32
      ) {
        out.x = Math.sign(dx)
        out.y = Math.abs(dy) > 7 ? Math.sign(dy) : 0
        return
      }
    }
    const live = w.enemies.filter((e) => !e.dead && e.st !== 'enter' && !e.hidden)
    // A fight going nowhere: two GUMIHO dashing in and hopping off, every CHARGE cut short by a
    // DODGE, ran one room to the 240 s cap. Five seconds without landing a thing, a player stops
    // winding up and runs in instead.
    if (!live.length || w !== this.dmgW || w.stats.damage !== this.dmgSeen) {
      this.dmgW = w
      this.dmgSeen = w.stats.damage
      this.dmgAt = w.time
    }
    this.stale = w.time - this.dmgAt > 5
    if (!live.length) {
      this.plan = null
      const k = w.pickups[0] || w.props[0]
      if (k) {
        out.x = Math.abs(k.x - p.x) > 20 ? Math.sign(k.x - p.x) : 0
        out.y = Math.abs(k.y - p.y) > 3 ? Math.sign(k.y - p.y) : 0
        if (w.props.includes(k) && Math.abs(k.x - p.x) < 34 && Math.abs(k.y - p.y) < 8)
          out.a = this.rng.chance(0.5)
      }
      return
    }
    if (!this.stale && !this.plan && (this.useProps(w, p, out, live) || this.useItems(w, p, out, live)))
      return
    // a body on the floor: POUND it (once per knockdown), or a weaker hand leaves it and waits
    const hittable = live.filter((e) => e.st !== 'down' || (!e.otgN && this.chance(e, 'pound', s.pound)))
    if (!hittable.length) return
    let tg = w.boss && !w.boss.dead ? w.boss : null
    if (!tg || hittable.length > 1)
      tg = hittable.reduce((a, b) =>
        Math.hypot(a.x - p.x, (a.y - p.y) * 2) < Math.hypot(b.x - p.x, (b.y - p.y) * 2) ? a : b
      )
    // SPIKED CLEATS: the body on the floor is worth more than whoever stands over it
    if (w.b.has.has('spikes') && !tg.def.boss)
      tg = hittable.find((e) => e.st === 'down' && Math.hypot(e.x - p.x, (e.y - p.y) * 2) < 130) || tg
    // a ghost a charm has lit, a few steps off: go and hit that one
    const lit = hittable.find(
      (e) => e.loaded > 0.3 && e.st === 'hurt' && Math.abs(e.x - p.x) < 100 && Math.abs(e.y - p.y) < 36
    )
    if (lit && !this.plan && this.chance(lit, 'lit', s.lit)) tg = lit
    const dx = tg.x - p.x,
      dy = tg.y - p.y
    const adx = Math.abs(dx)
    const reach = 22 + (bodyW(tg) || 10)
    const ground = p.st === 'idle' || p.st === 'walk'
    if (this.plan?.kind === 'run' && this.runStep(w, p, out, tg, dx, dy, reach)) return
    if (this.plan?.kind === 'grab' && this.grabWalk(w, p, out, tg, dx, dy)) return
    if (this.plan?.kind === 'air' && ground && this.plan.f > 0) this.plan = null
    if (this.plan?.kind === 'air') {
      // the take-off frame
      this.plan.f++
      out.b = true
      out.x = this.plan.dir
      return
    }
    if (
      w.belt &&
      ground &&
      !this.plan &&
      (tg.st === 'stagger' || tg.mv?.punish) &&
      this.chance(tg, 'down', s.safe)
    ) {
      if (Math.abs(dy) > 10 || adx > 65) {
        out.y = Math.abs(dy) > 3 ? Math.sign(dy) : 0
        out.x = adx > 50 ? Math.sign(dx) : 0
        return
      }
      if (p.sp >= 300 && this.chance(tg, 'twin', s.special)) {
        out.d = !this.prev.d
        out.x = Math.sign(dx)
        return
      }
      // a CORKED BAT gets a second one into the same OPENING
      const again = w.b.has.has('cork') && tg.t < 1.4
      if (
        tg.st === 'stagger' &&
        (again || (!tg.opening?.spent && tg.t < 0.8)) &&
        this.chance(tg, 'chargeDown', s.aim)
      ) {
        this.startCharge(w, p, out, tg)
        this.chg.drive = false
        return
      }
    }
    if (ground && !this.plan && this.choose(w, p, out, tg, dx, dy, reach, live)) return
    const wantX = tg.x - Math.sign(dx || 1) * (reach - 6)
    // step to the spot and stand there: a shuffle of on-off taps would read as a RUN
    const off = Math.abs(wantX - p.x)
    if (off > (this.parked ? 10 : 4)) {
      out.x = Math.sign(wantX - p.x)
      this.parked = false
    } else this.parked = true
    if (Math.abs(dy) > 3 && this.rng.chance(s.aim)) out.y = Math.sign(dy)
    // a sure hand knows the bat reaches past the spot it walks to
    const inRange = adx < reach + 8 + (10 * Math.max(0, s.aim - 0.6)) / 0.4 && Math.abs(dy) < 9
    if (inRange) {
      this.press(out)
      if (this.rng.chance(0.45 - 0.32 * s.safe)) out.a = false
      // face it, but only when turned away: standing still while swinging
      out.x = Math.sign(dx) !== p.dir && adx > 6 && out.a ? Math.sign(dx) : 0
    }
  }
  // The chances a fight offers, rolled once per foe per state. True when one was taken.
  choose(w, p, out, tg, dx, dy, reach, live) {
    const s = this.s
    const adx = Math.abs(dx)
    const derby = w.room.bonus === 'derby'
    const boss = !!tg.def.boss
    const open = tg.st === 'stagger' || (tg.bounty && tg.open)
    // somebody else on its feet close by, or about to swing (the derby's walk-ins never swing)
    const crowded =
      !derby &&
      live.some(
        (e) =>
          e !== tg &&
          e.st !== 'down' &&
          Math.abs(e.y - p.y) < 24 &&
          (Math.abs(e.x - p.x) < 70 || (e.st === 'tell' && Math.abs(e.x - p.x) < 110))
      )
    const careful = this.chance(tg, 'look', s.safe)
    const has = w.b.has
    // WORK GLOVES: hands first, and nobody is too big
    if (has.has('gloves') && !boss && !derby && adx < 90 && this.grabs(w, p, out, tg, dx, dy, reach + 40))
      return true
    // a roll to spare (STRAW SANDALS) or knives to throw out of one (THROWING KNIFE): roll in
    if (
      p.dodges > 1 &&
      (has.has('sandals') || has.has('kunai')) &&
      tg.st === 'move' &&
      adx > 60 &&
      adx < 150 &&
      Math.abs(dy) < 12 &&
      this.chance(tg, 'rollIn', s.dodgeAtk)
    ) {
      out.c = !this.prev.c
      out.x = Math.sign(dx)
      return true
    }
    // CHARGE: on an OPENING, on a foe walking in, or while a batted one gets up off the floor; a
    // boss is only wound up for on its OPENING, it hits back too often otherwise
    // (nor for one that has read the last two)
    const read = boss && !open && hasRead(tg)
    if (Math.abs(dy) < 24 && !(careful && crowded && !has.has('cork')) && !this.stale && !read) {
      let want = 0
      // a boss on its last legs is worth a HOME RUN to finish it (CLUB SEIZED on DUEOKSINI)
      const last = boss && tg.hp < tg.max * 0.08
      // half a CHARGE is quick enough for a CORKED BAT to fit into the end of a boss's move
      const gap = boss && has.has('cork') && tg.mv?.punish
      if ((open || last || gap) && adx < (boss ? 90 : 100)) want = s.charge * 1.2
      else if (!boss && tg.st === 'move' && adx > reach + 6 && adx < reach + 110 && Math.abs(dy) < 16)
        want = derby ? Math.min(1, s.charge * 1.6 + 0.1) : s.charge * 0.6
      else if (tg.st === 'air' && tg.fly && adx > 50 && !boss) want = s.charge * 0.5
      if (want && this.chance(tg, 'charge', Math.min(1, want))) {
        this.startCharge(w, p, out, tg)
        return true
      }
    }
    // RUN at a foe a long way off; the slide or the knee comes off the run (runStep)
    if (
      adx > (this.stale ? 60 : 110) &&
      Math.abs(dy) < 60 &&
      !w.cage &&
      (this.stale || this.chance(tg, 'run', s.run))
    ) {
      this.plan = { kind: 'run', f: 0, dir: Math.sign(dx) }
      this.runStep(w, p, out, tg, dx, dy, reach)
      return true
    }
    // a jump attack: up into a juggled body, or down on one walking in
    const juggled = tg.st === 'air' && tg.z > 8 && adx < 56 && Math.abs(dy) < 10
    const walkIn = tg.st === 'move' && !boss && adx > 40 && adx < 80 && Math.abs(dy) < 8
    if (
      (juggled && this.chance(tg, 'air', s.air)) ||
      (walkIn && this.chance(tg, 'air', s.air * (has.has('beads') ? 0.9 : 0.35)))
    ) {
      this.plan = { kind: 'air', f: 1, dir: Math.sign(dx), swingAt: this.rng.range(0.03, 0.2) }
      out.b = true
      out.x = Math.sign(dx)
      return true
    }
    return !derby && this.grabs(w, p, out, tg, dx, dy, reach + 14)
  }
  // GRAB: a light foe close in the lane (a boss only on its OPENING: two knees and the SLAM)
  grabs(w, p, out, tg, dx, dy, reach) {
    const grabbable =
      (tg.def.boss
        ? tg.st === 'stagger'
        : (!tg.def.heavy || w.b.has.has('gloves')) && !tg.loaded && (tg.st === 'move' || tg.st === 'hurt')) &&
      (!tg.bounty || tg.open) &&
      !(tg.z > 2) &&
      Math.abs(dx) < reach &&
      Math.abs(dy) < 10
    if (!grabbable || !this.chance(tg, 'grab', this.s.grab)) return false
    this.plan = { kind: 'grab', f: 0, tg }
    return this.grabWalk(w, p, out, tg, dx, dy)
  }
  // ----- CHARGE -----
  startCharge(w, p, out, tg) {
    const s = this.s
    // a human lets go a beat after the flash; how far off the beat is the skill
    const g = (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 2
    this.chg = {
      tg,
      f: 0,
      // (with no SWEET SPOT to wait for, a CORKED BAT goes as soon as it can)
      rel: w.b.sweetWin ? Math.max(0, 0.04 + s.react * 0.3 + g * s.sweet) : 0,
      early: this.rng.chance(s.early) ? this.rng.range(0.34, 0.72) : null,
      max: this.rng.range(1.6, 2.4),
      drive:
        w.belt &&
        p.sp >= 100 &&
        !w.cage &&
        (p.armor ? Math.abs(tg.x - p.x) > 57 : tg.st === 'stagger' || tg.def.heavy) &&
        this.rng.chance(s.special * 0.64),
    }
    this.plan = null
    out.a = true
    out.x = Math.sign(tg.x - p.x) || p.dir
  }
  // Hold it, walk it in at a third of the speed, square up the lane, let go on the flash.
  chargeStep(w, p, out) {
    const c = this.chg
    c.f++
    // the jab that opens a CHARGE from a standstill: keep the button down through it
    if (p.st === 'atk' || p.st === 'pick') {
      out.a = true
      if (c.f > 50) this.chg = null
      return true
    }
    if (p.st !== 'charge') {
      if (c.f > 6) this.chg = null
      out.a = !!this.chg
      return !!this.chg
    }
    let t = c.tg
    if (!t || t.dead || t.st === 'enter') {
      t = w.nearest(p.x, p.y, null, 200)
      c.tg = t
    }
    out.a = true
    const dx = t ? t.x - p.x : 0,
      dy = t ? t.y - p.y : 0
    // the swing lunges in: c2 reaches 54 and slides her forward
    const reach = (p.chargeLvl === 2 ? 54 : 48) + (t ? bodyW(t) : 0) + 16
    const inReach = t && Math.abs(dx) < reach && Math.abs(dy) < 10
    if (t && !inReach && Math.abs(dx) > 28) out.x = Math.sign(dx)
    if (t && Math.abs(dy) > 3 && this.rng.chance(this.s.aim)) out.y = Math.sign(dy)
    let go = p.charge > c.max
    if (c.early != null && p.charge >= c.early && inReach) go = true
    if (p.chargeLvl === 2 && p.sweetT >= c.rel && inReach) go = true
    if (c.drive && p.sp >= 100) go = p.focus === 1 || c.f > 180
    if (go) {
      out.a = false
      out.x = t ? Math.sign(dx) || p.dir : 0
      out.y = 0
      this.chg = null
    }
    return true
  }
  // ----- RUN, then the slide (Taejin: the FLYING KNEE) -----
  runStep(w, p, out, tg, dx, dy, reach) {
    const pl = this.plan
    const s = this.s
    pl.f++
    const d = Math.sign(dx) || pl.dir
    // two taps: off, on, off, off, on; then hold
    if (pl.f <= 5) {
      out.x = [0, 0, d, 0, 0, d][pl.f]
      return true
    }
    if (!p.running || d !== pl.dir || pl.f > 150 || (p.st !== 'idle' && p.st !== 'walk')) {
      this.plan = null
      return false
    }
    out.x = d
    if (Math.abs(dy) > 2 && this.rng.chance(s.aim)) out.y = Math.sign(dy)
    const adx = Math.abs(dx)
    // a steady hand squares the lane first; a novice slides from wherever it is
    const lane = Math.abs(dy) < (this.chance(tg, 'square', s.aim) ? 6 : 14)
    if (adx > 16 && adx < 74 && lane && tg.st !== 'down' && this.chance(tg, 'slide', s.slide)) {
      this.press(out)
      this.plan = null
      return true
    }
    if (adx < reach + 10) {
      // close enough: let go of the stick, the string takes over
      out.x = 0
      this.plan = null
    }
    return true
  }
  // ----- jump attacks -----
  airStep(w, p, out) {
    const pl = this.plan
    const tg = w.nearest(p.x, p.y, null, 160)
    const dx = tg ? tg.x - p.x : 0
    if (tg && Math.abs(dx) > 8) out.x = Math.sign(dx)
    if (tg && Math.abs(tg.y - p.y) > 3) out.y = Math.sign(tg.y - p.y)
    // a weaker eye presses whenever; a good one when it is over the target
    const good = this.chance(pl, 'good', this.s.aim * 0.9)
    if (p.st === 'jump' && !p.airUsed) {
      if (p.moves.air && !p.airSwung && p.t > pl.swingAt) this.press(out)
      else if (!p.moves.air || p.airSwung) {
        const over = tg && Math.abs(dx) < 30
        if ((good ? over && p.z > 12 : p.t > pl.swingAt + 0.15) || p.vz < -60) this.press(out)
      }
    } else if (p.st === 'airswing' && !p.airUsed) {
      // TAEJIN: the dive once the rising swing is through
      const f = p.t * 60 * w.b.atkSpeed
      const over = tg && Math.abs(dx) < 34
      if (f >= 8 && (good ? over || p.vz < 0 : f >= 12)) this.press(out)
    }
  }
  // ----- GRAB and the throws -----
  // walk into it without swinging; the grab takes a tenth of a second of pushing
  grabWalk(w, p, out, tg, dx, dy) {
    const pl = this.plan
    pl.f++
    const ok = tg.def.boss ? tg.st === 'stagger' : tg.st === 'move' || tg.st === 'hurt'
    if (pl.tg !== tg || pl.f > 40 || tg.dead || !ok) {
      this.plan = null
      return false
    }
    out.x = Math.sign(dx) || p.dir
    // a step up or down is a pass, not a grab (player.js tryGrab): in GLOVES it squares up once, then
    // pushes straight
    if (Math.abs(dy) < 2) pl.square = w.b.has.has('gloves')
    else if (Math.abs(dy) > 6) pl.square = false
    if (Math.abs(dy) > 1 && !pl.square) out.y = Math.sign(dy)
    return true
  }
  grabStep(w, p, out, threat) {
    const g = p.grab
    this.plan = null
    if (!g || g.tech) return
    if (threat && !threat.shot) {
      // let go and get clear
      out.c = !this.prev.c
      return
    }
    if (g.act > 0) return
    const s = this.s
    if (!this.chance(g, 'set', 1)) return
    const m = this.picks.get(g)
    if (m.knees == null) {
      m.knees = this.rng.int(this.rng.chance(s.throwEye) ? 2 : 0, 2)
      // where the others are: in front or behind
      let front = 0,
        back = 0
      for (const e of w.enemies) {
        if (e.dead || e === g.e || e.st === 'enter' || Math.abs(e.x - p.x) > 150) continue
        if ((e.x - p.x) * p.dir > 0) front++
        else back++
      }
      const eye = this.rng.chance(s.throwEye)
      const r = this.rng.next()
      // the giant swing clears all round; a skilled hand throws the body into the crowd
      m.how = eye
        ? p.moves.throw === 'swing' && front + back >= 2
          ? 'fwd'
          : back > front
            ? 'back'
            : 'fwd'
        : r < 0.4
          ? 'fwd'
          : r < 0.7
            ? 'back'
            : r < 0.85
              ? 'slam'
              : 'wait'
      // a bar of SPIRIT: the super throw (the TIGER SWING clears all round, a FUNGO sends one out)
      m.super = !g.boss && p.sp >= 100 && this.rng.chance(s.special * (front + back >= 1 ? 0.7 : 0.3))
      if (p.sheet === 'gangsoe' && !g.boss && back && this.rng.chance(s.throwEye)) {
        m.how = 'drive'
        m.knees = 0
      }
      // a boss on its OPENING: two knees, then the SLAM
      if (g.boss) {
        m.knees = 2
        m.how = 'fwd'
      }
    }
    if (m.super) {
      out.d = !this.prev.d
      return
    }
    if (m.how === 'wait') return
    if (g.knees < m.knees) {
      this.press(out)
      return
    }
    if (m.how === 'drive') {
      out.y = 1
      this.press(out)
    } else if (m.how === 'slam') out.b = !this.prev.b
    else {
      out.x = m.how === 'back' ? -p.dir : p.dir
      this.press(out)
    }
  }
  // ----- DODGE ATTACK: the rising swing straight out of a DODGE, mostly after a JUST DODGE -----
  dodgeStep(w, p, out) {
    const start = Math.round((w.time - p.t) * 60)
    if (this.dodgeAt !== start) {
      this.dodgeAt = start
      this.dodgeGo = null
    }
    if (p.t < 0.06 || p.t > 0.2) return
    if (p.weave && this.chance(p.weave, 'return', 0.64 + this.s.safe * 0.32)) {
      if (p.weave.type === 'pivot' && p.t < 0.18 && !crossed(p) && this.chance(p.weave, 'cross', this.s.safe))
        return
      if (p.weave.type === 'bank') out.x = p.weave.dir
      if (p.buf.a < 0) this.press(out)
      return
    }
    // the knives reach down the lane
    const tg = w.nearest(p.x, p.y, null, w.b.has.has('kunai') ? 170 : 64)
    if (this.dodgeGo == null) {
      if (!tg && !p.perfected) return
      this.dodgeGo = this.rng.chance(this.s.dodgeAtk * (p.perfected || w.b.has.has('kunai') ? 1 : 0.5))
    }
    if (!this.dodgeGo) return
    if (tg) out.x = Math.sign(tg.x - p.x) || p.dir
    this.press(out)
  }
  // BATTING CAGE: pick the lane of a sign still up while the machine reloads, then stand still
  // for the pitch (it locks onto your lane when its lamp lights) and swing on the ball. The swing's
  // timing is the skill: a weak eye is early or late by more, and misses the barrel (JUST HIT).
  cageStance(w, p, out) {
    const m = w.cage.m
    const flying = w.shots.some((s) => s.pitch && !s.gone && s.owner === 'e')
    // a weak eye does not always think to change lanes between pitches
    if (this.cageN !== w.cage.pitches) {
      this.cageN = w.cage.pitches
      this.cageMove = this.rng.chance(this.s.aim * this.s.aim)
    }
    if (!m.kind && !flying && this.cageMove) {
      const up = w.cage.targets.filter((t) => t.up)
      const lane = up.length
        ? up.reduce((a, b) => (Math.abs(a.y - p.y) < Math.abs(b.y - p.y) ? a : b)).y
        : (w.floor[0] + w.floor[1]) / 2
      if (Math.abs(lane - p.y) > 2 && this.rng.chance(this.s.aim)) out.y = Math.sign(lane - p.y)
    }
    if (Math.abs(p.x - 170) > 12) out.x = Math.sign(170 - p.x)
    else if (p.dir < 0) out.x = 1
    const s = w.shots.find((s) => s.pitch && s.owner === 'e' && s.x > p.x && Math.abs(s.y - p.y) < 9)
    if (!s || this.prev.a) return
    if (!this.minds.has(s)) {
      const g = (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 2
      this.minds.set(s, g * this.s.sweet * 0.3 * Math.abs(s.vx))
    }
    // the bat meets the ball a few frames into the swing: lead by its startup
    const lead = 26 + (5 * Math.abs(s.vx)) / 60 + this.minds.get(s)
    if (s.x - p.x <= lead) out.a = true
  }
  // The stage fixtures: smash a cabinet before it pays out, strike the drum or tip the stove
  // when there are ghosts round it.
  // a weaker player walks past half the toys on the floor: one roll per thing
  bothers(o) {
    if (!this.minds.has(o)) this.minds.set(o, this.rng.chance(this.s.special))
    return this.minds.get(o)
  }
  useProps(w, p, out, live) {
    const k = w.props.find((k) => {
      if (
        !k.gim ||
        k.gone ||
        k.y < w.floor[0] - 3 ||
        k.y > w.floor[1] + 3 ||
        Math.abs(k.x - p.x) > 110 ||
        !this.bothers(k)
      )
        return false
      const crowd = live.filter(
        (e) => Math.abs(e.x - k.x) < (k.kind === 'buk' ? 130 : 46) && Math.abs(e.y - k.y) < 20
      ).length
      if (k.kind === 'cabinet') return !k.over && k.count < 6
      if (k.kind === 'buk') return k.cd <= 0 && crowd >= 2
      return k.kind === 'stove' && !k.lit && crowd >= 2
    })
    if (!k || !this.rng.chance(this.s.aim * 0.5)) return false
    const side = p.x < k.x ? -1 : 1
    const tx = k.x + side * 24
    if (Math.abs(tx - p.x) > 5 || Math.abs(k.y - p.y) > 4) {
      out.x = Math.abs(tx - p.x) > 5 ? Math.sign(tx - p.x) : 0
      out.y = Math.abs(k.y - p.y) > 3 ? Math.sign(k.y - p.y) : 0
      return true
    }
    out.x = -side
    out.a = !this.prev.a
    return true
  }
  // Line drives at anyone down the lane; walk over to whatever lies near while nobody is close.
  useItems(w, p, out, live) {
    const near = live.reduce((m, e) => Math.min(m, Math.hypot(e.x - p.x, (e.y - p.y) * 2)), 1e9)
    if (p.held) return this.useHeld(w, p, out, live, near)
    // DUCT TAPE: worth a stoop with somebody near, and worth using crowded in
    if (near < (w.b.has.has('tape') ? 34 : 56)) return false
    // the manhole goes the way she faces: only worth lifting with someone to send it at
    const it = w.items.find(
      (i) =>
        !i.gone &&
        !i.fly &&
        i.x >= w.left - 5 &&
        i.x <= w.right + 5 &&
        i.y >= w.floor[0] - 5 &&
        i.y <= w.floor[1] + 5 &&
        i.lit == null &&
        i.z <= 2 &&
        i.t > 0.3 &&
        Math.abs(i.x - p.x) < 130 &&
        (i.kind !== 'manhole' || live.some((e) => Math.abs(e.x - i.x) < 260)) &&
        this.bothers(i)
    )
    if (!it) return false
    const dx = it.x - p.x,
      dy = it.y - p.y
    if (Math.abs(dx) > 10 || Math.abs(dy) > 5) {
      out.x = Math.abs(dx) > 6 ? Math.sign(dx) : 0
      out.y = Math.abs(dy) > 3 ? Math.sign(dy) : 0
      return true
    }
    if (it.kind === 'manhole') {
      const tg = live.reduce((a, b) => (Math.abs(a.y - p.y) < Math.abs(b.y - p.y) ? a : b))
      out.x = Math.sign(tg.x - p.x) || 1
    }
    out.a = !this.prev.a
    return true
  }
  // One in hand: a line drive or a bottle at someone down the lane, a firecracker lobbed at a
  // group a step off. Crowded in, a steadier hand holds UP or DOWN with ATTACK to use it anyway.
  useHeld(w, p, out, live, near) {
    const kind = p.held.kind
    if (near < 56) {
      if (!this.rng.chance(this.s.special * (w.b.has.has('tape') ? 0.12 : 0.03))) return false
      const tg = live.reduce((a, b) => (Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b))
      out.x = Math.sign(tg.x - p.x) || p.dir
      out.y = p.y - 6 <= w.floor[0] ? 1 : -1
      out.a = !this.prev.a
      return true
    }
    const [lo, hi] = kind === 'cracker' ? [40, 130] : kind === 'soju' ? [0, 150] : [0, 240]
    const lane = kind === 'cracker' || kind === 'soju' ? 14 : 8
    const tg = live.find((e) => {
      const d = Math.abs(e.x - p.x)
      return Math.abs(e.y - p.y) < lane && d > lo && d < hi
    })
    if (!tg || !this.rng.chance(this.s.aim * 0.25)) return false
    out.x = Math.sign(tg.x - p.x)
    out.a = !this.prev.a
    return true
  }
}
