import { batThief, sweepShot } from './yagwang.js'
import { SP_CAP, spellCost, SP_UNIT, SPELL_GOLD } from '../data/spirit.js'
// Charm effects and the shared special-move effects. Called from world/player.
import { clamp, bodyW } from '../core/util.js'
import { startRally } from './duel.js'
import { battedRun } from './hit-run.js'
import { openUp } from './bounty.js'
import { pitchBack } from './bonus.js'
import { featById } from '../data/feats.js'
import { procMul, PROC_DMG } from '../data/charms.js'
import { SET_TIME } from './marks.js'
import { felt, flock } from './treasures.js'

const has = (w, k) => w.b.has.has(k)
// Proc damage grows with the STAGE (data/charms.js procMul, which the cards print from too). Only
// damage scales: cooldowns, percents and speeds stay as they are.
export const procScale = (w) => procMul(w.stage)
const val = (w, k) => (w.b.v[k] || 0) * (PROC_DMG.has(k) ? procScale(w) : 1)

// Charms answer the batter. On the street a charm set off by a plain swing, a plain roll or a
// stray body lands at PLAIN of its number on a regular; set off by a COUNTER, a SWEET SPOT or an
// on-beat hit, a CHARGE, a HOME RUN, a throw, a JUST return or a JUST DODGE it lands at STREET.
// Bosses, lieutenants and arenas take the full number: builds are for them. The cut is made where
// the hit lands (dmgMul); a charm's shot, flame or blast carries `plain` (true or false) until
// then, and a hit with no `plain` is no charm's (an item, a stove, the ball). A plain wisp or soul
// ball flies smaller than a full one. The card prints the full number.
export const PLAIN = 0.35
export const STREET = 0.8
const onStreet = (w) => !!w.belt && !w.arena
// whether a charm effect made now is a plain one (it only matters on the street)
const cut = (w, plain) => !!plain && onStreet(w)
export const deliberate = (info) =>
  !!(
    info.precise ||
    info.counter ||
    info.returned ||
    info.homer ||
    info.kind === 'charge' ||
    info.kind === 'throw' ||
    info.kind === 'special'
  )
// a roll whose charms, and the attack out of it, land in full: a JUST DODGE, or any at all in STRAW
// SANDALS, which have none
export const cleanRoll = (w) => w.player.perfected || has(w, 'sandals')
// a body sent off by one of those verbs, rather than the end of a mashed string
const cleanFlight = (f) => !!(f.clean || f.returned || f.by === 'throw' || f.by === 'charge')

// ---------- damage rules that read the target ----------
// A boss's school weakness (data/stages.js weak): that school's charms hit it 30% harder. For a
// proc that is the whole hit; for a charm that multiplies (DIAMOND BAT, STEEL SWING, IRONCLAD,
// GALE BAT's speed) it is the charm's share of the hit. SHAMAN BLADE: +40% under half HP.
export const WEAK_MUL = 1.3
const WEAK_C = { fire: '#ff6a3d', thunder: '#ffe14d', soul: '#5ef0ff', iron: '#ffb54a', wind: '#7dff9a' }
const BATS = new Set(['bat', 'charge', 'air'])
function weakShare(w, e, info) {
  const s = e.weak
  const b = w.b
  if (info.school) return info.school === s ? 1 : 0
  if (s === 'fire') return info.burnTick ? 1 : 0
  if (s === 'thunder') return info.zap ? 1 : 0
  let k = 0
  if (s === 'iron') {
    if (BATS.has(info.kind) && has(w, 'iron_bat')) k += b.v.iron_bat / 100 / b.batMul
    if (info.fin && has(w, 'iron_swing')) k += b.v.iron_swing / 100 / b.finMul
    if ((info.kind === 'fly' || info.kind === 'throw') && has(w, 'iron_swing')) k += 0.5
    if (info.kind === 'special' && has(w, 'iron_special')) k += b.v.iron_special / 100 / b.specialMul
  }
  if (s === 'wind' && BATS.has(info.kind) && has(w, 'wind_bat')) k += b.v.wind_bat / 100 / b.atkSpeed
  return k
}
export function dmgMul(w, e, info) {
  let m = 1
  if (e.weak) {
    const k = weakShare(w, e, info)
    if (k > 0) {
      m *= 1 + (WEAK_MUL - 1) * k
      // said now and then, so the player learns why that number was bigger
      if (!(e.weakSaid > w.time)) {
        e.weakSaid = w.time + 3
        w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 16, 'WEAK', WEAK_C[e.weak])
      }
    }
  }
  if (has(w, 'blade') && w.player.hp < w.b.maxHp * 0.5) m *= 1.4
  if (info.plain != null && onStreet(w) && !e.def.boss && !e.bounty) m *= info.plain ? PLAIN : STREET
  return m
}

// ---------- primitives ----------
export function burn(w, e, dps, dur = 3, plain) {
  if (e.dead || e.def.boss) dps *= e.def.boss ? 0.7 : 1
  // a deliberate light makes the whole fire count in full; an item's fire is no charm's
  if (plain === false) e.burnPlain = false
  else if (!(e.burn > 0)) e.burnPlain = plain
  e.burn = Math.max(e.burn || 0, dur)
  e.burnDps = Math.max(e.burnDps || 0, dps)
}
export function explode(w, x, y, r, dmg, color = '#ff6a3d', o = {}) {
  w.addFx({ type: 'burst', x, y, z: 12, r, life: 0.35, color })
  w.sfx('burst')
  w.shake = Math.max(w.shake, 4)
  for (const e of w.enemies) {
    if (!w.targetable(e) || o.skip === e || o.shared?.has(e)) continue
    if (Math.abs(e.x - x) < r + bodyW(e) && Math.abs(e.y - y) < r * 0.45 + 6 && (e.z || 0) < r + 20) {
      const d = Math.sign(e.x - x) || 1
      o.shared?.add(e)
      w.hit(e, {
        dmg,
        kind: 'proc',
        proc: true,
        dir: d,
        launch: o.launch ?? [120, 160],
        color,
        school: o.school,
        plain: o.plain,
      })
      if (o.burn) burn(w, e, o.burn, 3, o.plain)
    }
  }
}
export function bolt(w, x, y, dmg, plain = false) {
  // a lightning strike from the sky at a spot
  w.addFx({ type: 'bolt', x, y, life: 0.25, color: '#ffe14d', sky: true })
  w.sfx('zap')
  for (const e of w.enemies) {
    if (e.dead) continue
    if (Math.abs(e.x - x) < 16 + bodyW(e) && Math.abs(e.y - y) < 12) {
      w.hit(e, {
        dmg,
        kind: 'proc',
        proc: true,
        dir: Math.sign(e.x - x) || 1,
        stun: 0.4,
        color: '#ffe14d',
        zap: true,
        plain,
      })
    }
  }
}
export function chain(w, from, dmg, jumps, plain = false) {
  if (has(w, 'stormsoul')) jumps += 3
  const hit = new Set([from])
  let cur = from
  for (let i = 0; i < jumps; i++) {
    const next = w.nearest(cur.x, cur.y, hit, 130)
    if (!next) break
    hit.add(next)
    w.addFx({
      type: 'bolt',
      x: cur.x,
      y: cur.y,
      z: 40,
      x2: next.x,
      y2: next.y,
      z2: 40,
      life: 0.18,
      color: '#ffe14d',
    })
    w.hit(next, {
      dmg,
      kind: 'proc',
      proc: true,
      dir: Math.sign(next.x - cur.x) || 1,
      stun: 0.3,
      color: '#ffe14d',
      zap: true,
      plain,
    })
    cur = next
  }
  if (hit.size > 1) w.sfx('zap')
}
// FLASHFIRE: any thunder hit (bolt, chain, VOLT BAT, FLASH STEP, LIGHTNING ROD) sets off a burning target
export function zapped(w, e) {
  if (has(w, 'plasma') && e.burn > 0 && !e.plasmaCd) {
    e.plasmaCd = 0.8
    explode(w, e.x, e.y, 34, 40 * procScale(w), '#ff9a3d', { skip: null, school: 'fire', plain: true })
  }
}
export function wisp(w, x, y, z, dmg, plain = false) {
  const n = has(w, 'legion') ? 2 : 1
  plain = cut(w, plain)
  for (let i = 0; i < n; i++)
    w.shots.push({
      owner: 'p',
      kind: 'wisp',
      school: 'soul',
      x,
      y,
      z,
      vx: (w.fxr.next() - 0.5) * 120,
      vy: (w.fxr.next() - 0.5) * 60,
      vz: 60,
      r: plain ? 4 : 6,
      dmg: dmg * (has(w, 'stormsoul') ? 1.5 : 1),
      plain,
      life: 2.4,
      homing: 420,
      pierce: 0,
      hits: new Set(),
      color: '#5ef0ff',
    })
}
export function soulBall(w, x, y, dir, dmg, plain = false) {
  plain = cut(w, plain)
  w.shots.push({
    owner: 'p',
    kind: 'soulball',
    school: 'soul',
    x: x + dir * 20,
    y,
    z: 30,
    vx: dir * 380,
    vy: 0,
    vz: 0,
    r: plain ? 7 : 10,
    dmg,
    plain,
    life: 1.6,
    pierce: 99,
    hits: new Set(),
    color: '#5ef0ff',
  })
  w.sfx('shoot')
}
function trail(w, x, y, dps, dur, color = '#ff6a3d', plain = false) {
  w.hazards.push({
    owner: 'p',
    kind: 'flame',
    school: 'fire',
    x,
    y,
    r: 12,
    dps,
    plain: cut(w, plain),
    life: dur,
    t: 0,
    tick: 0,
    color,
  })
}
export function tornado(w, x, y, dir, dps) {
  w.hazards.push({
    owner: 'p',
    kind: 'twister',
    school: 'wind',
    x,
    y,
    vx: dir * 70,
    r: 26,
    dps,
    plain: false,
    life: 2.5,
    t: 0,
    tick: 0,
    color: '#7dff9a',
  })
  w.sfx('dodge')
}
function decoy(w, x, y, dmg) {
  const n = has(w, 'legion') ? 2 : 1
  // a plain roll leaves a plain afterimage; a JUST DODGE (perfectDodge) makes it a full one
  // Two shadows cover both sides of a step, one explosion per victim.
  const shared = n > 1 ? new Set() : null
  for (let i = 0; i < n; i++)
    w.hazards.push({
      owner: 'p',
      kind: 'decoy',
      school: 'soul',
      shared,
      x: x + (n === 1 ? 0 : i ? 27 : -27),
      y,
      dmg,
      plain: onStreet(w) && !has(w, 'sandals'),
      life: 1.0,
      t: 0,
      frame: w.player.sheet + ':0',
      dir: w.player.dir,
    })
}

// ---------- hooks ----------
export function roomStart(w) {
  const p = w.player
  if (!p) return
  if (has(w, 'mask')) p.sp = Math.min(SP_CAP, p.sp + 50)
  const sp = (w.run.meta?.spirit || 0) * 30 + w.b.roomSp
  if (sp) p.sp = Math.min(SP_CAP, p.sp + sp)
}
export function tick(w, dt) {
  const burnTick = (e) => {
    e.burnTickT = (e.burnTickT || 0) + dt
    if (e.burnTickT >= 0.5) {
      e.burnTickT = 0
      w.hit(e, {
        dmg: e.burnDps * 0.5,
        kind: 'proc',
        proc: true,
        dir: 0,
        kb: 0,
        stun: 0,
        color: '#ff8a3d',
        burnTick: true,
        plain: e.burnPlain,
      })
      if (has(w, 'wildfire') && w.fxr.chance(0.35)) {
        const o = w.nearest(e.x, e.y, new Set([e]), 40)
        if (o && !(o.burn > 0)) burn(w, o, e.burnDps, 2.5, e.burnPlain)
      }
    }
  }
  for (const e of w.enemies) {
    if (e.plasmaCd) e.plasmaCd = Math.max(0, e.plasmaCd - dt)
    if (e.burn > 0 && !e.dead) {
      e.burn -= dt
      burnTick(e)
      if (e.burn <= 0) e.burnDps = 0
    }
  }
}
export function onHit(w, e, info) {
  const p = w.player
  const plain = !deliberate(info)
  // SOUL SCATTER can be made with no WISP or CHAIN source. Feed the duo from the
  // fourth bat contact in that case. Count actual contacts, never its own damage.
  if (BATS.has(info.kind) && has(w, 'stormsoul') && !has(w, 'soul_bat')) {
    p.soulN = ((p.soulN || 0) + 1) % 4
    if (!p.soulN) wisp(w, p.x, p.y, 40, 10 * procScale(w), plain)
  }
  if (has(w, 'soul_bat') && BATS.has(info.kind) && (!w.belt || p.wispFrame !== w.frames)) {
    const strong = info.precise || info.counter || info.returned
    p.wispChain = (p.wispChain || 0) + 1
    if (strong || p.wispChain >= 4) {
      // Spawn at the contact, including a target in the air. A spike
      // cannot clip someone on the ground behind the batter on the way.
      wisp(w, e.x, e.y, (e.z || 0) + Math.min(36, e.def.h * 0.54), val(w, 'soul_bat'), plain && !strong)
      p.wispChain = 0
      p.wispFrame = w.frames
    }
  }
  if (info.kind === 'bat' || info.kind === 'air') {
    if (has(w, 'fire_bat')) burn(w, e, val(w, 'fire_bat'), 3, plain)
    if (has(w, 'thunder_bat')) {
      p.voltN = (p.voltN || 0) + 1
      if (p.voltN >= 4) {
        p.voltN = 0
        chain(w, e, val(w, 'thunder_bat'), 3, plain)
        w.hit(e, {
          dmg: val(w, 'thunder_bat') * 0.5,
          kind: 'proc',
          proc: true,
          color: '#ffe14d',
          zap: true,
          plain,
        })
      }
    }
    if (has(w, 'wind_bat') && !info.fin) {
      for (const o of w.enemies)
        if (o !== e && !o.dead && !o.def.boss && Math.abs(o.x - p.x) < 90 && Math.abs(o.y - p.y) < 22)
          o.x += clamp(p.x + p.dir * 30 - o.x, -3, 3)
    }
  }
  // One piercing ball per swing. An eight-body hit cannot launch
  // eight overlapping projectiles through the very same firing line.
  if (info.fin && (info.swingFrame == null || p.finishProc !== info.swingFrame)) {
    p.finishProc = info.swingFrame
    if (has(w, 'thunder_swing')) bolt(w, e.x, e.y, val(w, 'thunder_swing'), plain)
    if (has(w, 'soul_swing')) soulBall(w, p.x, p.y, p.dir, val(w, 'soul_swing'), plain)
  }
}
export function onKill(w, e, info) {
  // A kill is as plain as what made it. A charm shot or flame is plain unless it says otherwise;
  // a body sent off by a deliberate verb (a clean line drive) is not.
  const plain = !(deliberate(info) || info.plain === false || (info.kind === 'fly' && info.breaks))
  if (has(w, 'willo') && e.burn > 0)
    for (let i = 0; i < 3; i++) wisp(w, e.x, e.y, 40, 12 * procScale(w), plain)
}
export function onHurt(w, dmg, src) {
  if (has(w, 'rod')) {
    const p = w.player
    const set = new Set()
    for (let i = 0; i < 4; i++) {
      const e = w.nearest(p.x, p.y, set, 160)
      if (!e) break
      set.add(e)
      w.addFx({ type: 'bolt', x: p.x, y: p.y, z: 40, x2: e.x, y2: e.y, z2: 40, life: 0.2, color: '#ffe14d' })
      w.hit(e, {
        dmg: 30 * procScale(w),
        kind: 'proc',
        proc: true,
        dir: Math.sign(e.x - p.x) || 1,
        stun: 0.5,
        color: '#ffe14d',
        zap: true,
        plain: true,
      })
    }
    if (set.size) w.sfx('zap')
  }
}
export function onCharge(w, lvl) {
  const p = w.player
  if (has(w, 'wind_swing'))
    tornado(w, p.x + p.dir * 30, p.y, p.dir, val(w, 'wind_swing') * (lvl === 2 ? 1.4 : 1))
}
export function onDodge(w) {
  const p = w.player
  if (has(w, 'soul_dodge')) decoy(w, p.x, p.y, val(w, 'soul_dodge'))
  else if (has(w, 'legion')) decoy(w, p.x, p.y, 7 * procScale(w))
  if (has(w, 'thunderrun')) bolt(w, p.x, p.y, 26 * procScale(w), !has(w, 'sandals'))
  p.flashSet = new Set()
}
export function onDodgeEnd(w) {
  const p = w.player
  if (has(w, 'thunderrun')) bolt(w, p.x, p.y, 26 * procScale(w), !cleanRoll(w))
  if (has(w, 'iron_dodge') && p.ironCd <= 0) {
    // A well-timed steel step covers the counterattack. A permanent
    // bell charge must never be shortened by stepping.
    if (!p.shield || p.ironUntil) {
      p.shield = 1
      // A roll only guards the immediate follow-up. Holding off a blow
      // or tapping attack across the target earns the full protection.
      const clean = p.perfected || p.crossed
      p.ironUntil = w.time + (clean ? 2 : 0.5)
      if (w.belt && clean) w.run.count('steelSteps')
    }
    p.ironCd = val(w, 'iron_dodge')
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.3, color: '#ffb54a', r: 16 })
  }
}
// called every frame while dodging (from shots.js hazards update) for trail/flash effects
export function dodgeTick(w, p) {
  if (has(w, 'fire_dodge') && Math.floor(p.t * 60) % 4 === 0)
    trail(w, p.x, p.y, val(w, 'fire_dodge'), 2, undefined, !cleanRoll(w))
  if (has(w, 'thunder_dodge')) {
    for (const e of w.enemies) {
      if (e.dead || p.flashSet?.has(e)) continue
      if (Math.abs(e.x - p.x) < bodyW(e) + 10 && Math.abs(e.y - p.y) < 12) {
        p.flashSet.add(e)
        w.addFx({ type: 'bolt', x: e.x, y: e.y, life: 0.2, color: '#ffe14d', sky: true })
        w.hit(e, {
          dmg: val(w, 'thunder_dodge'),
          kind: 'proc',
          proc: true,
          stun: 0.5,
          color: '#ffe14d',
          zap: true,
          plain: !cleanRoll(w),
        })
        w.sfx('zap')
      }
    }
  }
}
export function perfectDodge(w, src, direct = true) {
  const p = w.player
  p.perfected = true
  // the amber comes back for a roll made from a set stance, not one thrown out of a string
  if ((p.rollSet ?? 0) >= SET_TIME) w.recover?.()
  w.stats.perfect++
  w.run.tick('dodge', 'matador')
  w.slow = 0.75
  p.critNext = true
  w.spirit(25)
  w.score(500, true)
  w.pop(p.x, p.y - 84, 'JUST DODGE', '#ffe14d', { big: true })
  w.sfx('just')
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, life: 0.4, color: '#ffe14d', r: 30 })
  flock(w)
  p.dodges = Math.min(w.b.dodges, p.dodges + 1)
  for (const h of w.hazards) if (h.kind === 'decoy' && h.t < 0.3) h.plain = false
  // bosses: a just dodge chips their poise; on a rush it leaves them wide open
  if (direct && src?.bounty && (src.sig?.rush || src.sig?.id === 'lash') && !src.dead) openUp(w, src)
  if (src?.def?.boss && !src.dead) {
    if (direct && src.mv?.rush) src.forceStagger = true
    else src.poise = (src.poise || 0) + src.poiseMax * 0.3
  }
}
export function dropWave(w, p) {
  const r = 30 * w.b.wave
  felt(w, 'beads')
  // PRAYER BEADS: wider both ways, as the ring is drawn
  const wide = has(w, 'beads')
  w.addFx({
    type: 'ring',
    x: p.x,
    y: p.y,
    z: 0,
    life: 0.3,
    color: wide ? '#ffcf3f' : '#fff6e0',
    r,
    flat: true,
  })
  w.shake = Math.max(w.shake, 3)
  for (const e of w.enemies) {
    if (e.dead || p.hitSet?.has(e)) continue
    if (Math.abs(e.x - p.x) < r + bodyW(e) && Math.abs(e.y - p.y) < (wide ? 22 : 13) && (e.z || 0) < 10)
      w.hit(e, {
        dmg: 8,
        kind: 'air',
        dir: Math.sign(e.x - p.x) || 1,
        launch: [50, 170],
        hs: 3,
        noHooks: true,
        drop: true,
      })
  }
}
// KUNAI: a pair of blades on every attack out of a roll. Off a roll made from a set stance or a
// JUST DODGE they hit in full; off a roll thrown out of a string they are plain.
export function kunai(w, p) {
  const plain = cut(w, !(cleanRoll(w) || (p.rollSet ?? 0) >= SET_TIME))
  felt(w, 'kunai')
  for (const dy of [-6, 6])
    w.shots.push({
      owner: 'p',
      kind: 'kunai',
      x: p.x,
      y: p.y + dy,
      z: 30,
      vx: p.dir * 360,
      vy: 0,
      vz: 0,
      r: 6,
      dmg: 10,
      plain,
      life: 1,
      pierce: 1,
      hits: new Set(),
      color: '#c47bff',
    })
}
// Read the tier once, at the accepted button press. Grabs and delayed
// attacks carry this decision through hit stop, a pick-up and a resume.
export function cast(w, p) {
  const cost = spellCost(p.sp)
  if (!cost) return 0
  p.sp -= cost * SP_UNIT
  w.run.count(cost === 2 ? 'greatSpells' : 'spells')
  if (cost === 2) {
    w.sfx('surge')
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 2, life: 0.34, color: SPELL_GOLD, r: 62, flat: true })
  }
  return cost
}

export function tiger(w, p, twin = false) {
  const n = has(w, 'soul_special') ? 2 : 1
  // The first catches a line of targets. A white tiger from the far
  // side cuts off their escape and sweeps the back of the player.
  if (twin) {
    w.hazards.push({
      owner: 'p',
      kind: 'tiger',
      twin: true,
      white: true,
      delay: 0.23,
      x: p.dir > 0 ? w.roomR + 54 : w.roomL - 54,
      y: clamp(p.y + (p.y <= (w.floor[0] + w.floor[1]) / 2 ? 18 : -18), w.floor[0], w.floor[1]),
      dir: -p.dir,
      vx: -p.dir * 472,
      life: 1.4,
      t: 0,
      hits: new Set(),
      dmg: 54,
      passes: 1,
      pass: 1,
    })
  }
  w.hazards.push({
    owner: 'p',
    kind: 'tiger',
    twin,
    x: p.x - p.dir * 50,
    y: p.y,
    dir: p.dir,
    vx: p.dir * 560,
    life: 1.4,
    t: 0,
    hits: new Set(),
    dmg: twin ? 62 : 48,
    passes: n,
    pass: 1,
  })
  w.shake = Math.max(w.shake, 6)
}
// The two area spells have no travelling tiger. Trigger each charm
// at the contact, once per target at the beginning of the sequence.
export function spellCharm(w, e, info, first) {
  if (has(w, 'soul_special') && !e.dead)
    w.hit(e, {
      kind: 'special',
      dir: info.dir,
      dmg: (info.dmg * val(w, 'soul_special')) / 100,
      proc: true,
      combo: true,
      breaks: true,
      hs: 2,
      color: '#db9aff',
    })
  if (!first) return
  if (has(w, 'thunder_special')) bolt(w, e.x, e.y, val(w, 'thunder_special'))
  if (has(w, 'fire_special')) trail(w, e.x, e.y, val(w, 'fire_special'), 2.5)
}
export function tigerHit(w, h, e) {
  const mult = h.pass === 2 ? val(w, 'soul_special') / 100 : 1
  w.hit(e, {
    dmg: h.dmg * mult,
    twin: h.twin,
    kind: 'special',
    dir: h.dir,
    launch: h.white ? [305, 265] : h.twin ? [95, 240] : [220, 270],
    hs: h.white ? 8 : 6,
    breaks: true,
    combo: true,
    proc: true,
    color: h.twin ? SPELL_GOLD : '#5ef0ff',
  })
  if (has(w, 'thunder_special')) bolt(w, e.x, e.y, val(w, 'thunder_special'))
}
export function tigerStep(w, h) {
  if (has(w, 'fire_special') && Math.floor(h.t * 60) % 3 === 0)
    trail(w, h.x, h.y, val(w, 'fire_special'), 2.5)
}
// TAEJIN's WISP DASH (player.js): cut `i` of `n` meets a foe. The first cuts hop them where they
// stand for the next one; the last throws them clear. The SPECIAL charms work on it as on the
// tiger: ECHO adds two cuts at its percent, THUNDER strikes everyone cut, IRON is specialMul.
export function wispHit(w, p, e, i, n) {
  const last = i === n - 1
  const echo = i >= 3 ? val(w, 'soul_special') / 100 : 1
  w.hit(e, {
    dmg: (last ? 22 : 17) * echo * (p.wisp?.twin ? 1.16 : 1),
    twin: p.wisp?.twin,
    kind: 'special',
    dir: p.dir,
    launch: last && !p.wisp?.twin ? [250, 270] : [30, 150],
    hs: last ? 6 : 3,
    breaks: true,
    combo: true,
    proc: true,
    color: '#5ef0ff',
  })
  if (has(w, 'thunder_special')) bolt(w, e.x, e.y, val(w, 'thunder_special'))
}
export const wispCuts = (w) => (has(w, 'soul_special') ? 5 : 3)
// Two strokes close over the ground the player actually crossed. Never
// choose an off-screen target or jump the slugger to the centre of the cut.
export function crossCut(w, p, x0, x1, dir, thrown = null) {
  const left = Math.max(w.roomL, Math.min(x0, x1) - 33)
  const right = Math.min(w.roomR, Math.max(x0, x1) + 33)
  const y = p.y
  w.addFx({ type: 'crossCut', x: left, x1: right, y, z: 28, dir, life: 0.32 })
  w.sfx('doublecut')
  w.kick(dir, 5, 9)
  for (const s of w.shots) {
    if (s.owner !== 'p' && s.x >= left && s.x <= right && Math.abs(s.y - y) <= 42) sweepShot(w, s)
  }
  for (const e of w.enemies) {
    if (e === thrown || e.x < left - bodyW(e) || e.x > right + bodyW(e) || Math.abs(e.y - y) > 42) continue
    w.hit(e, {
      dmg: 54,
      twin: true,
      kind: 'special',
      dir,
      launch: [300, 245],
      hs: 8,
      breaks: true,
      combo: true,
      proc: true,
      color: SPELL_GOLD,
    })
  }
}
export function fireRing(w, p) {
  for (let i = 0; i < 6; i++)
    trail(w, p.x + Math.cos(i) * 30, p.y + Math.sin(i) * 10, val(w, 'fire_special'), 2)
}
// bat meets projectile
export function reflect(w, s, p, perfect, a) {
  if (s.pitch) return pitchBack(w, s, p)
  // only a JUST HIT from a set swing wins the amber back: a bat that happens to be out does not
  if (perfect && (p.setFor ?? 0) >= SET_TIME) w.recover?.()
  if (perfect) w.run.tick('justhit', 'backatyou')
  s.owner = 'p'
  s.hits = new Set()
  const dir = p.dir
  if (s.kind === 'lob') {
    // a STOKER's briquette batted out of the air is a line drive like your own
    if (s.slam) s.slam.gone = true
    Object.assign(s, {
      kind: 'coal',
      item: true,
      grav: 0,
      vz: 0,
      z: 30,
      vy: 0,
      vx: dir * 430,
      pierce: 0,
      dmg: 18,
      life: 0.6,
    })
    w.stats.reflect++
    w.addCombo()
    w.hitstop = Math.max(w.hitstop, 5)
    w.sfx('crack')
    w.addFx({ type: 'spark', x: s.x, y: s.y, z: s.z, life: 0.2, color: '#ffffff', size: 12, dir })
    if (perfect) justHit(w, s, p)
    return
  }
  const boost = (perfect ? 2.2 : 1.6) * w.b.reflectMul
  s.vx = dir * Math.max(240, Math.abs(s.vx) * (perfect ? 2.4 : 1.7))
  // aim at the shooter if it is roughly in line, else straight
  const target = s.from && !s.from.dead ? s.from : w.nearest(p.x + dir * 60, p.y, null, 300)
  if ((s.backfire || s.kind === 'bead' || s.kind === 'yeop') && target) {
    const d = Math.max(16, Math.abs(target.x - s.x))
    s.vx = (Math.sign(target.x - s.x) || dir) * 360
    s.vy = clamp(((target.y - s.y) * 360) / d, -210, 210)
    s.homing = 700
  } else s.vy = target ? clamp((target.y - s.y) * 1.2, -60, 60) : 0
  s.vz = 0
  s.z = Math.max(s.z, 26)
  s.dmg = Math.round(s.dmg * 2.2 * boost)
  s.pierce = s.kind === 'yeop' ? 6 : perfect ? 3 : 1
  s.life = 2
  s.reflected = true
  if (s.kind === 'yagwang') batThief(w, s, perfect)
  if (s.backfire) startRally(w, s)
  if (s.petal && s.volley && s.from?.mv?.wall === s.volley) {
    const gap = Math.abs(p.y - s.gap) <= 6 && p.z === 0 && p.inv <= 0
    if (gap && !s.volley.hit && (perfect || a?.kind === 'charge')) {
      // The seed follows a single line back to Wolha. Her recovery
      // waits for the return flight, not for an arbitrary delay.
      const boss = s.from
      const dx = boss.x - s.x,
        dy = boss.y - s.y
      const gain = 469 / Math.max(10, Math.hypot(dx, dy))
      s.vx = dx * gain
      s.vy = dy * gain
      s.pierce = 4
      s.volley.returning = s
      w.sfx('chime')
    }
  }
  if (s.practice) {
    s.dmg = perfect ? 120 : 78
    s.vx = dir * 425
    s.pierce = 6
    s.volley = null
    s.struck = 0
  }
  s.color = perfect ? '#ffe14d' : '#fff6e0'
  w.stats.reflect++
  w.addCombo()
  w.score(perfect ? 300 : 100, true)
  w.spirit(perfect ? 15 : 6)
  w.hitstop = Math.max(w.hitstop, perfect ? 6 : 3)
  w.sfx('reflect')
  w.addFx({
    type: 'spark',
    x: s.x,
    y: s.y,
    z: s.z,
    life: 0.2,
    color: perfect ? '#ffe14d' : '#ffffff',
    size: 10,
  })
  if (perfect) justHit(w, s, p)
}
// Above the bat, and far enough out to pass the box over her head that words keep out of
// (view/world.js noGo), which would push it down onto the contact.
function justHit(w, s, p) {
  w.pop(p.x + p.dir * Math.max(50, (s.x - p.x) * p.dir), s.y - 76, 'JUST HIT', '#ffe14d')
}
// a batted/thrown enemy slams into another
export function flyHit(w, flyer, victim) {
  const speed = Math.abs(flyer.vx)
  const base = 10 + speed * 0.04 + (flyer.fly.power || 0) * 0.35
  const clean = !!(flyer.fly.clean || flyer.fly.returned || flyer.fly.by === 'throw')
  // a thrown body lands with the whole weight of the throw behind it
  const dmg = base * w.b.flyMul * (clean ? 1.24 : 1) * (w.belt && flyer.fly.by === 'throw' ? 1.5 : 1)
  const landed = w.hit(victim, {
    dmg,
    kind: 'fly',
    proc: true,
    combo: true,
    dir: Math.sign(flyer.vx) || 1,
    launch: [Math.min(320, speed * 0.6), 150],
    breaks: clean,
    hs: 0,
  })
  if (!landed) return
  w.stats.drives++
  if (flyer.fly.banked) {
    flyer.fly.banked = false
    w.run.count('bankHits')
    w.spirit(12)
    w.score(350, true)
    w.player.call = { title: '벽치기', gold: true, t: w.time }
    w.sfx('accent')
  }
  flyer.fly.hits.add(victim)
  // Recoil is damage, not a second launch with zero horizontal velocity.
  if (!flyer.dead)
    w.hit(flyer, { dmg: dmg * 0.5, kind: 'proc', proc: true, recoil: true, dir: Math.sign(flyer.vx) })
  w.hitstop = Math.max(w.hitstop, w.belt ? (flyer.fly.sweet ? 3 : 2) : 4)
  w.sfx('heavy')
  w.shake = Math.max(w.shake, w.belt ? 2 : 4)
  const n = flyer.fly.hits.size - 1
  flyer.fly.count = n
  battedRun(w, flyer, n)
  if (n >= featById.grandslam.n) w.run.feat('grandslam')
  // a thrown body counts itself: one body bowled over is a DOUBLE
  const k = n + (w.belt && flyer.fly.by === 'throw' ? 1 : 0)
  if (k >= 2) {
    w.stats.strike++
    const call = k >= featById.grandslam.n ? 'GRAND SLAM!!' : k >= 3 ? 'TRIPLE!' : 'DOUBLE!'
    w.pop(victim.x, victim.y - 70, call, '#ffcf3f', { big: k >= 3 })
    w.score(250 * k, true)
  }
  // a HOME RUN that carries into the crowd wins the amber back
  if (n === 1 && flyer.fly.homer) w.recover?.()
  // LINE DRIVE: the body keeps going, a little faster with every one it goes through. A thrown
  // body and a HOME RUN bowl the whole lane at full speed (Cadillacs); the rest slow down.
  if (has(w, 'gale')) flyer.vx = Math.sign(flyer.vx) * Math.min(640, Math.abs(flyer.vx) * 1.15)
  else if (!(flyer.fly.by === 'throw' || flyer.fly.homer) && (!clean || n > 1)) {
    // A solid connection carries through the first rank. Later bodies
    // absorb momentum on both axes, without turning the shot sideways.
    flyer.vx *= 0.55
    if (flyer.vy) flyer.vy *= 0.55
  }
  if (has(w, 'fire_swing') && flyer.fly.by !== 'blast') {
    explode(w, victim.x, victim.y, 36, val(w, 'fire_swing'), '#ff6a3d', {
      burn: has(w, 'wildfire') ? 6 : 0,
      school: 'fire',
      plain: !cleanFlight(flyer.fly),
    })
  }
}
// batted body lands or hits a wall
export function flyLand(w, flyer, wall) {
  if (wall) w.stats.drives++
  if (
    has(w, 'fire_swing') &&
    flyer.fly &&
    !flyer.fly.blasted &&
    (flyer.fly.by === 'bat' || flyer.fly.by === 'charge' || flyer.fly.by === 'throw')
  ) {
    flyer.fly.blasted = true
    explode(w, flyer.x, flyer.y, 36, val(w, 'fire_swing'), '#ff6a3d', {
      school: 'fire',
      plain: !cleanFlight(flyer.fly),
    })
  }
}
