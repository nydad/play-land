// A pretend player. Drives the attract-mode demo and the balance sims.
// skill: react (seconds of lag), dodge (chance to see a threat), aim (lane discipline), greed (charge use)
import { Rng, bodyW } from '../core/util.js'

export const SKILLS = {
  novice: { react: 0.32, dodge: 0.3, perfect: 0.04, aim: 0.55, greed: 0.1, special: 0.35, jump: 0.25 },
  average: { react: 0.19, dodge: 0.62, perfect: 0.2, aim: 0.8, greed: 0.25, special: 0.7, jump: 0.6 },
  expert: { react: 0.11, dodge: 0.86, perfect: 0.42, aim: 0.95, greed: 0.4, special: 0.95, jump: 0.9 },
}

export class Bot {
  constructor(skill = 'average', seed = 1) {
    this.s = typeof skill === 'string' ? SKILLS[skill] : skill
    this.rng = new Rng(seed)
    this.prev = { a: false, b: false, c: false, d: false }
    this.seen = new Map() // threat -> time first noticed
    this.minds = new WeakMap() // prop/item -> does this player bother with it at all
    this.hold = 0
    this.cool = 0
    this.wander = 0
  }
  frame(w) {
    const p = w.player
    const s = this.s
    const out = { x: 0, y: 0, a: false, b: false, c: false, d: false }
    this.cool = Math.max(0, this.cool - 1 / 60)
    const t = w.time
    // ----- threats -----
    let threat = null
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
        dy < 18 &&
        dx < (e.kind === 'lunge' || e.kind === 'dash' || e.kind === 'bash' ? 220 : 70)
      ) {
        const n = notice(e)
        if (n) {
          const left = e.tell - e.t
          if (!n.perfect || left < 0.09)
            threat = { e, dir: Math.sign(p.x - e.x) || 1, rush: e.kind !== 'melee' }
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
        const key = m
        const near = dx < 110 && dy < 26
        const rushing = m.id === 'charge' || m.id === 'tackle' || m.id === 'roll' || m.id === 'rush'
        if ((near && m.step % 2 === 0) || (rushing && m.step === 0 && dy < 22)) {
          const n = notice(key)
          if (n && (!n.perfect || m.t > 0.4)) threat = { e, dir: Math.sign(p.x - e.x) || 1, rush: rushing }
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
    // a lieutenant already running at you down your lane: hop it (the rush passes under z 30)
    for (const e of w.enemies) {
      const sg = e.bounty && e.st === 'sig' && e.sig
      if (!sg || !sg.rush || Math.abs(e.y - p.y) > 14) continue
      const gap = (p.x - e.x) * e.dir
      if (gap > 0 && gap < 70 && notice(sg)) jump = this.rng.chance(s.jump) || jump
    }
    for (const h of w.hazards) {
      if (h.kind === 'shock' && Math.abs(p.y - h.y) < 20) {
        for (const d of h.dirs) {
          const front = h.x + d * h.r
          const gap = (p.x - front) * d
          if (gap > 0 && gap < 26 && notice(h)) jump = this.rng.chance(s.jump) || jump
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
      if (h.kind === 'lane' && Math.abs(p.y - h.y) < 16 && notice(h)) out.y = p.y < h.y ? -1 : 1
    }
    // ----- respond -----
    const free = ['idle', 'walk', 'atk', 'charge'].includes(p.st)
    if (jump && free && p.st !== 'atk') {
      out.b = true
    } else if (threat?.shot && free && (threat.ahead > 26 || p.dodges <= 0)) {
      // room to spare: step out of its lane, or hop it
      if (threat.ahead < 30 && this.rng.chance(s.jump * 0.5)) out.b = true
      else out.y = p.y < threat.e.y ? -1 : 1
      if (p.y - 2 <= w.floor[0]) out.y = 1
      if (p.y + 2 >= w.floor[1]) out.y = -1
    } else if (threat && p.dodges > 0 && (free || p.st === 'jump')) {
      out.c = true
      const away = threat.dir || (this.rng.chance(0.5) ? 1 : -1)
      if (threat.rush) {
        out.y = p.y > (w.floor[0] + w.floor[1]) / 2 ? -1 : 1
        out.x = 0
      } else if (threat.shot) out.y = this.rng.chance(0.5) ? -1 : 1
      else out.x = away
    } else if (w.phase === 'go') {
      out.x = 1
    } else if (w.cage && free && !out.a) {
      this.cageStance(w, p, out)
    } else if (free && !out.a) {
      this.fight(w, p, out)
    }
    // spirit
    if (p.sp >= 100 && free && this.rng.chance(0.03 * s.special)) {
      const near = w.enemies.filter((e) => !e.dead && Math.abs(e.x - p.x) < 140).length
      if (near >= 3 || w.boss) out.d = true
    }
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
  fight(w, p, out) {
    const s = this.s
    // food first when hurt
    if (p.hp < w.b.maxHp * 0.45) {
      const food = w.pickups.find((k) => k.kind !== 'coins' && k.kind !== 'soda')
      if (food) {
        out.x = Math.sign(food.x - p.x)
        out.y = Math.abs(food.y - p.y) > 3 ? Math.sign(food.y - p.y) : 0
        return
      }
    }
    const live = w.enemies.filter((e) => !e.dead && e.st !== 'enter' && !e.hidden)
    if (!live.length) {
      const k = w.pickups[0] || w.props[0]
      if (k) {
        out.x = Math.abs(k.x - p.x) > 20 ? Math.sign(k.x - p.x) : 0
        out.y = Math.abs(k.y - p.y) > 3 ? Math.sign(k.y - p.y) : 0
        if (w.props.includes(k) && Math.abs(k.x - p.x) < 34 && Math.abs(k.y - p.y) < 8)
          out.a = this.rng.chance(0.5)
      }
      return
    }
    if (this.useProps(w, p, out, live) || this.useItems(w, p, out, live)) return
    // a body already pounded can't be hit again until it stands: pick someone else
    const hittable = live.filter((e) => e.st !== 'down' || !e.otgN)
    if (!hittable.length) return
    let tg = w.boss && !w.boss.dead ? w.boss : null
    if (!tg || hittable.length > 1)
      tg = hittable.reduce((a, b) =>
        Math.hypot(a.x - p.x, (a.y - p.y) * 2) < Math.hypot(b.x - p.x, (b.y - p.y) * 2) ? a : b
      )
    const dx = tg.x - p.x,
      dy = tg.y - p.y
    const reach = 22 + (bodyW(tg) || 10)
    const wantX = tg.x - Math.sign(dx || 1) * (reach - 6)
    if (Math.abs(wantX - p.x) > 4) out.x = Math.sign(wantX - p.x)
    if (Math.abs(dy) > 3 && this.rng.chance(s.aim)) out.y = Math.sign(dy)
    const inRange = Math.abs(dx) < reach + 8 && Math.abs(dy) < 9
    if (p.st === 'charge') {
      out.a = this.hold > 0
      this.hold -= 1 / 60
      return
    }
    if (inRange) {
      const open =
        tg.st === 'hurt' ||
        tg.st === 'down' ||
        tg.st === 'stagger' ||
        (tg.def.boss && tg.st === 'mv' && tg.mv?.step > 0 && tg.frame === tg.def.sprite[0])
      if (open && this.rng.chance(s.greed * 0.05) && this.cool <= 0) {
        this.hold = 0.85
        this.cool = 2
        out.a = true
        out.x = Math.sign(dx)
        return
      }
      out.a = !this.prev.a && this.rng.chance(0.55)
      out.x = this.prev.a ? 0 : Math.sign(dx)
    }
  }
  // BATTING CAGE: stand in the lane of a sign still up, facing the machine; the shot code
  // above swings at the pitch
  cageStance(w, p, out) {
    const up = w.cage.targets.filter((t) => t.up)
    const lane = up.length
      ? up.reduce((a, b) => (Math.abs(a.y - p.y) < Math.abs(b.y - p.y) ? a : b)).y
      : (w.floor[0] + w.floor[1]) / 2
    if (Math.abs(lane - p.y) > 2 && this.rng.chance(this.s.aim)) out.y = Math.sign(lane - p.y)
    if (Math.abs(p.x - 170) > 12) out.x = Math.sign(170 - p.x)
    else if (p.dir < 0) out.x = 1
    // swing so the ball meets the bat a few frames in; a weaker eye is early or late
    const s = w.shots.find((s) => s.pitch && s.owner === 'e' && s.x > p.x && Math.abs(s.y - p.y) < 9)
    if (!s || this.prev.a) return
    if (!this.minds.has(s)) this.minds.set(s, this.rng.range(-1, 1) * (1 - this.s.aim) * 0.6 * 30)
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
      if (!k.gim || k.gone || Math.abs(k.x - p.x) > 110 || !this.bothers(k)) return false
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
    if (near < 56) return false
    if (p.held) {
      const tg = live.find((e) => Math.abs(e.y - p.y) < 8 && Math.abs(e.x - p.x) < 240)
      if (!tg || !this.rng.chance(this.s.aim * 0.25)) return false
      out.x = Math.sign(tg.x - p.x)
      out.a = !this.prev.a
      return true
    }
    // the manhole goes the way she faces: only worth lifting with someone to send it at
    const it = w.items.find(
      (i) =>
        !i.gone &&
        !i.fly &&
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
}
