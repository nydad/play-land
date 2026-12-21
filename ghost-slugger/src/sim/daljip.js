// Four festival spirits. The hit test uses the same locked line / landing
// drawn on the floor. Each has a different opening with the existing inputs.
import { clamp } from '../core/util.js'
import { inMark, inMelee, meleeBounds } from './marks.js'

const amber = '#ffd15e'
export function festivalBrain(w, e, ready, dx, dy, line, seek, attack) {
  const p = w.player,
    a = e.def.atk
  switch (e.type) {
    case 'paengi':
      if (line(83, 1.15, 8) && dx < a.range) attack('top', a.tell)
      break
    case 'yeon':
      // Hover over the adjacent row. This leaves the spool in reach
      // without putting the kite on top of the front line.
      e.z = 28 + 5 * Math.sin(w.time * 6 + e.seed * 7)
      seek(
        w,
        e,
        p.x + (e.x < p.x ? -121 : 121),
        clamp(p.y + (p.y - w.floor[0] < 41 ? 21 : -21), ...w.floor),
        1.12
      )
      if (ready && dx < a.range && w.onScreen(e.x, 12)) attack('kite', a.tell, 'ranged')
      break
    case 'tokki':
      if (line(53, 1.21, 15) && dx < a.range) attack('pestle', a.tell)
      break
    case 'baekjeong':
      if (line(68, 1.08, 11) && dx < a.range) attack('cleave', a.tell)
      break
  }
}

export function festivalTell(w, e) {
  const p = w.player,
    a = e.def.atk
  const h = { t: 0, source: e, life: e.tell, attack: e.kind, kind: 'lane' }
  switch (e.type) {
    case 'paengi':
      Object.assign(h, meleeBounds(e, a.range, a.depth, 3))
      w.sfx('whirl', { dur: e.tell })
      break
    case 'yeon': {
      const x = clamp(p.x + p.vx * 0.055, w.left + 12, w.right - 12)
      const y = p.y
      // One step out of the dive takes the runner to the reel. A jab
      // planted on the cross misses it. A wide sweep can reach across.
      const step = y - w.floor[0] < (w.floor[1] - w.floor[0]) / 2 ? 27 : -27
      const reel = { x: clamp(x - e.dir * 32, w.left + 10, w.right - 10), y: y + step }
      Object.assign(h, {
        kind: 'mark',
        landing: true,
        x,
        y,
        r: 32,
        ox: e.x,
        oy: e.y,
        reel,
        life: e.tell + 0.33,
      })
      e.z = 44
      w.sfx('windup', { dur: e.tell })
      break
    }
    case 'tokki':
      Object.assign(h, {
        kind: 'mark',
        landing: true,
        r: 49,
        x: clamp(e.x + e.dir * 39, w.left, w.right),
        y: e.y,
      })
      w.sfx('heft')
      break
    case 'baekjeong':
      Object.assign(h, meleeBounds(e, a.range, a.depth, 0))
      w.sfx('clank')
      break
  }
  w.hazards.push(h)
  e.aim = h
}
function contact(w, e, down) {
  if (e.hitDone) return
  const a = e.def.atk
  const hit = w.hurt(Math.round(a.dmg * e.dmgMul), e, { dir: e.dir, kb: a.kb, down })
  if (hit) e.hitDone = true
}
function ground(w, x, y, r) {
  w.kick(1, 4, 6)
  w.addFx({ type: 'ring', x, y, z: 2, flat: true, life: 0.3, r, color: amber })
  w.addFx({ type: 'crack', x, y, r: r * 0.8, life: 0.38, seed: w.fxr.next() })
  w.sfx('stomp')
}

export function festivalStart(w, e) {
  const p = w.player,
    h = e.aim
  switch (e.type) {
    case 'paengi':
      e.act = e.def.atk.range / 325
      e.vx = 325 * e.dir
      w.sfx('rollpot')
      break
    case 'yeon':
      e.act = 0.33
      w.sfx('foeswing')
      break
    case 'tokki':
      e.act = 0.27
      ground(w, h.x, h.y, h.r)
      if (p.z < 24 && inMark(h, p)) contact(w, e, true)
      // A low, jumpable wave only propagates out of the impact zone.
      // The same hammer cannot hit a runner twice.
      w.hazards.push({
        kind: 'shock',
        from: e,
        x: h.x,
        y: h.y,
        r: h.r,
        speed: 159,
        max: 144,
        dirs: [-1, 1],
        t: 0,
        life: 0.8,
        dmg: Math.round(8 * e.dmgMul),
        hit: !!e.hitDone || inMark(h, p),
      })
      break
    case 'baekjeong': {
      e.act = 0.21
      w.sfx('cut', { n: 1 })
      const inside = (o) => o.z < 58 && inMelee(h, o)
      if (inside(p)) contact(w, e, true)
      // Once the cleaver comes down the mask cannot turn, or spare
      // another ghost. Duck out to let it take down the front rank.
      let n = 0
      for (const o of w.enemies) {
        if (o === e || o.bounty || o.def.boss || !w.targetable(o) || o.st === 'grabbed' || !inside(o))
          continue
        if (
          w.hit(o, {
            kind: 'fly',
            proc: true,
            combo: !e.hitDone,
            dmg: 58,
            dir: e.dir,
            breaks: true,
            launch: [259, 178],
            hs: 3,
          })
        )
          n++
      }
      if (n && !e.hitDone) {
        w.run.count('crossCuts', n)
        w.spirit(10)
        p.call = { title: '동귀상잔', t: w.time, gold: true }
      }
      ground(w, clamp(e.x + e.dir * 65, w.left, w.right), e.y, 28)
      break
    }
  }
  return true
}

export function festivalAct(w, e) {
  const p = w.player,
    h = e.aim
  if (e.type === 'paengi') {
    if (p.z < 24 && inMelee(h, p) && Math.abs(e.x - p.x) < 20) contact(w, e, false)
    if ((e.dir > 0 && e.x >= w.right - 3) || (e.dir < 0 && e.x <= w.left + 3)) e.act = 0
  } else if (e.type === 'yeon') {
    const t = clamp(e.t / e.act, 0, 1)
    e.x = h.ox + (h.x - h.ox) * t
    e.y = h.oy + (h.y - h.oy) * t
    e.z = 44 * (1 - t * t)
    if (t === 1) {
      if (inMark(h, p) && p.z < 25) contact(w, e, false)
      w.addFx({ type: 'shed', material: 'paper', x: e.x, y: e.y, z: 10, life: 0.31, dir: e.dir, last: false })
      w.sfx('clack')
    }
  }
  if (e.st === 'act' && !e.dead && e.t >= e.act) {
    e.st = 'rec'
    e.rec = e.def.atk.rec
    e.t = e.z = e.vx = e.vy = 0
    e.recFrame = e.type === 'paengi' || e.type === 'yeon' ? e.def.hit[1] : e.def.sprite[3]
  }
  return true
}

export function festivalHit(w, e, info) {
  if (e.type === 'paengi' && e.st === 'act' && !info.proc && ['bat', 'air', 'charge'].includes(info.kind)) {
    w.run.count('batTops')
    w.sfx('reflect')
    return {
      ...info,
      fin: true,
      precise: true,
      breaks: true,
      dmg: Math.max(31, info.dmg),
      launch: [502, 195],
    }
  }
  if (
    e.type === 'tokki' &&
    e.st === 'tell' &&
    !e.snack &&
    (info.kind === 'air' ||
      info.kind === 'charge' ||
      info.kind === 'reflect' ||
      info.atk?.rise ||
      info.counter ||
      info.kind === 'fly')
  ) {
    e.snack = true
    w.drop(e.x, e.y, 'rice', 3)
    w.run.count('riceCakes')
    w.sfx('chime')
    return { ...info, breaks: true, launch: info.launch || [119, 175] }
  }
  return info
}

export function cutKite(w, p, x0, x1, a) {
  if (a.airLink || p.z > 26) return
  for (const e of w.enemies) {
    if (e.type !== 'yeon' || e.st !== 'tell' || e.kind !== 'kite' || !w.targetable(e) || p.hitSet.has(e))
      continue
    const k = e.aim?.reel
    if (!k || k.cut || k.x < x0 - 7 || k.x > x1 + 7 || Math.abs(k.y - p.y) > a.depth + 6) continue
    // A severed line snaps back towards the reel, not the direction
    // of the swing. The falling frame remains a live projectile.
    const dir = Math.sign(k.x - e.x) || e.dir
    const hit = w.hit(e, {
      kind: 'bat',
      proc: true,
      combo: true,
      breaks: true,
      fin: true,
      dmg: e.max * 2,
      dir,
      launch: [325, 41],
      hs: 5,
    })
    if (!hit) continue
    k.cut = true
    p.hitSet.add(e)
    if (e.fly) {
      e.vy = clamp(((k.y - e.y) * 325) / Math.max(20, Math.abs(k.x - e.x)), -163, 163)
      e.fly.clean = true
    }
    w.addFx({ type: 'shed', x: k.x, y: k.y, z: 11, dir, last: false, life: 0.35, material: 'paper' })
    w.addFx({ type: 'spark', x: k.x, y: k.y, z: 13, dir, size: 14, color: amber, life: 0.24 })
    w.spirit(20)
    w.sfx('doublecut')
    w.run.count('cutKites')
    p.call = { title: '연줄 끊기', t: w.time, gold: true }
  }
}
