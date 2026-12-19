// A pretend player. Drives the attract-mode demo and the balance sims.
// skill: react (seconds of lag), dodge (chance to see a threat), aim (lane discipline), greed (charge use)
import { Rng } from '../core/util.js'

export const SKILLS = {
  novice: { react: 0.3, dodge: 0.35, perfect: 0.05, aim: 0.6, greed: 0.1, special: 0.4, jump: 0.3 },
  average: { react: 0.2, dodge: 0.6, perfect: 0.18, aim: 0.8, greed: 0.25, special: 0.7, jump: 0.6 },
  expert: { react: 0.11, dodge: 0.86, perfect: 0.42, aim: 0.95, greed: 0.4, special: 0.95, jump: 0.9 },
}

export class Bot {
  constructor(skill = 'average', seed = 1) {
    this.s = typeof skill === 'string' ? SKILLS[skill] : skill
    this.rng = new Rng(seed)
    this.prev = { a: false, b: false, c: false, d: false }
    this.seen = new Map() // threat -> time first noticed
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
      if (sh.owner === 'p') continue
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
    for (const h of w.hazards) {
      if (h.kind === 'shock' && Math.abs(p.y - h.y) < 20) {
        for (const d of h.dirs) {
          const front = h.x + d * h.r
          const gap = (p.x - front) * d
          if (gap > 0 && gap < 26 && notice(h)) jump = this.rng.chance(s.jump) || jump
        }
      }
      if (
        (h.kind === 'slam' || h.kind === 'pillar') &&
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
    const reach = 22 + (tg.def.w || 10)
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
}
