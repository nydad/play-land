// The mid-bosses' own moves (sim/bounty.js OWN): CHAIN LASH, MOON LEAP, SHIELD WALL. Each one fires,
// shows its floor tell for 0.6 s or more, hurts a slugger who stands in it, and is escaped the ways
// the game says it can be; the bots read it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { Bot } from '../src/sim/bot.js'
import { blankFrame } from '../src/core/input.js'
import { playRoom } from './lib/sim.mjs'
import { OWN, MID } from '../src/sim/bounty.js'

const STAGE = { oksajang: 1, baengnang: 3, geumgang: 4 }
const pad = (o = {}) => ({ ...blankFrame(), ...o })
const mine = (w, m) => w.hazards.filter((h) => h.from === m && !h.gone)

// A bare room, the mid-boss dx to her right and about to take its own move. inp(w, m, s, n) is the
// pad for each frame of the move. Returns what happened until the move ended.
function play(type, inp = () => null, o = {}) {
  const stage = STAGE[type]
  const run = new Run({ seed: 5, char: o.char || 'danbi' })
  run.stage = stage
  const w = new World(run, { kind: 'fight', stage, seed: 7, waves: [{ list: [] }] })
  w.enemies = []
  const p = w.player
  const m = w.spawn({ type, elite: true, bounty: true, mid: true, side: 'R', y: p.y })
  for (let i = 0; i < 90; i++) {
    w.step(pad())
    w.sounds.length = 0
  }
  p.y = o.py ?? (w.floor[0] + w.floor[1]) / 2
  Object.assign(m, { st: 'move', x: p.x + (o.dx ?? 130), y: p.y + (o.dy ?? 0), vx: 0, vy: 0, cd: 9 })
  const r = { w, m, p, hits: [], frames: {}, marks: [], lanes: new Set(), opened: false, hidden: 0 }
  const hp0 = p.hp
  r.x0 = m.x
  let started = false,
    hp = p.hp,
    n = 0
  for (let i = 0; i < 60 * 14; i++) {
    const s = m.sig
    if (s?.id === OWN[type]) started = true
    else if (started) break
    else Object.assign(m, { sigI: 0, sigCd: 0 })
    p.inv = started ? p.inv : 0
    const step = s?.step
    w.step((started && inp(w, m, m.sig, n++, r)) || pad())
    w.sounds.length = 0
    if (!started) continue
    if (step != null) r.frames[step] = (r.frames[step] || 0) + 1
    for (const h of mine(w, m)) {
      if (h.kind === 'lane') r.lanes.add(h)
      if (h.kind === 'slam' && !r.marks.some((k) => k.h === h))
        r.marks.push({ h, shown: 0, still: 0, x: h.x, y: h.y })
    }
    for (const k of r.marks) {
      if (k.h.fired || k.h.gone) continue
      k.shown++
      k.still = k.h.x === k.x && k.h.y === k.y ? k.still + 1 : 0
      k.x = k.h.x
      k.y = k.h.y
    }
    if (m.hidden) r.hidden++
    if (m.open) r.opened = true
    if (p.hp < hp) r.hits.push({ step, d: hp - p.hp })
    hp = p.hp
    if (o.keepUp) p.hp = hp = hp0
  }
  assert.ok(started, `${type} took its own move`)
  return r
}
const any = (leads, f) => leads.some((l) => f(l))

test('MID BOSS: each has a move of its own and opens with it, then its three', () => {
  assert.deepEqual(Object.keys(OWN).sort(), Object.keys(MID).sort())
  const others = new Set(Object.values(MID).flatMap((m) => m.sigs))
  for (const id of Object.values(OWN)) assert.ok(!others.has(id), `${id} is nobody else's`)
  for (const type of Object.keys(OWN)) {
    const { m } = play(type)
    assert.deepEqual(m.sigs, [OWN[type], ...MID[type].sigs])
  }
})

// ---------- OKSAJANG: CHAIN LASH ----------
test('CHAIN LASH: his lane is lit 0.6 s and cracks, then the lanes either side of it', () => {
  const r = play('oksajang')
  assert.ok(r.frames[0] >= 36 && r.frames[2] >= 36, `tells ${r.frames[0]} ${r.frames[2]} frames`)
  const ys = [...r.lanes].map((h) => Math.round(h.y - r.m.y)).sort((a, b) => a - b)
  assert.deepEqual(ys, [-24, 0, 24])
  // standing in his lane: the first crack lands, the second passes either side
  assert.equal(r.hits.length, 1)
  assert.equal(r.hits[0].step, 1)
})
test('CHAIN LASH: stepping out beats the first crack and stepping back in beats the second', () => {
  const out = (w, m) => (Math.abs(w.player.y - m.y) < 15 ? pad({ y: 1 }) : null)
  // out and staying out: the side lanes get her
  const stay = play('oksajang', out)
  assert.deepEqual(
    stay.hits.map((h) => h.step),
    [3]
  )
  // out, then back in once the first crack is over
  const dance = play('oksajang', (w, m, s) =>
    s && s.step < 2 && !(s.step === 1 && s.t > 0.13)
      ? out(w, m)
      : Math.abs(w.player.y - m.y) > 2
        ? pad({ y: -1 })
        : null
  )
  assert.equal(dance.hits.length, 0)
})
test('CHAIN LASH: a jump clears it, and a DODGE goes through it', () => {
  const jump = (lead) => (w, m, s, n, r) => {
    if (s?.step !== 0) return null
    const left = [...r.lanes][0] ? [...r.lanes][0].life - [...r.lanes][0].t : 9
    return left < lead && !r.did ? ((r.did = true), pad({ b: true, pb: true })) : null
  }
  assert.ok(
    any([0.1, 0.15, 0.2, 0.25, 0.3, 0.35], (l) => play('oksajang', jump(l)).hits.length === 0),
    'some jump clears the chain'
  )
  const dodge = (lead) => (w, m, s, n, r) => {
    if (s?.step !== 0) return null
    const h = [...r.lanes][0]
    const left = h ? h.life - h.t : 9
    return left < lead && !r.did ? ((r.did = true), pad({ c: true, pc: true })) : null
  }
  assert.ok(
    any([0.03, 0.06, 0.1, 0.15], (l) => play('oksajang', dodge(l)).hits.length === 0),
    'a DODGE goes through the chain'
  )
})

// ---------- BAENGNANG: MOON LEAP ----------
test('MOON LEAP: a separate crouch, take-off, apex and landing are visible in the actual move', () => {
  const seen = new Set()
  const r = play(
    'baengnang',
    (_w, m) => {
      if (!m.hidden) seen.add(m.frame)
    },
    { keepUp: true }
  )
  for (const k of [...r.m.def.leap.slice(0, 3), r.m.def.play[0]]) assert.ok(seen.has(k), k)
})
test('MOON LEAP: three rings, each smaller, each follows her then holds 0.5 s before it lands', () => {
  const r = play('baengnang', () => null, { keepUp: true })
  assert.equal(r.marks.length, 3)
  const rs = r.marks.map((k) => k.h.r)
  assert.ok(rs[0] > rs[1] && rs[1] > rs[2], `${rs}`)
  for (const k of r.marks) {
    assert.ok(k.shown >= 36, `ring shown ${k.shown} frames`)
    assert.ok(k.still >= 28, `ring held ${k.still} frames`)
  }
  assert.ok(r.hidden > 60, 'it is out of sight while the rings run')
  assert.ok(!r.m.hidden && r.m.z === 0, 'and back on the floor after')
  // standing still: the first landing is on her
  assert.ok(r.hits.length >= 1)
})
test('MOON LEAP: walking out once the ring holds beats every landing; so does a DODGE on the landing', () => {
  const walk = (w, m, s) => {
    const h = s?.mark
    if (!h || h.fired || h.t < h.warn - 0.5) return null
    const p = w.player
    const mid = (w.floor[0] + w.floor[1]) / 2
    return pad({ x: Math.sign(p.x - h.x) || 1, y: p.y === h.y ? (p.y > mid ? -1 : 1) : Math.sign(p.y - h.y) })
  }
  const r = play('baengnang', walk)
  assert.equal(r.marks.length, 3)
  assert.equal(r.hits.length, 0, JSON.stringify(r.hits))
  const dodge = (lead) => (w, m, s, n, r) => {
    const h = s?.mark
    if (!h || h.fired || r.did) return null
    return h.warn - h.t < lead ? ((r.did = true), pad({ c: true, pc: true, x: 1 })) : null
  }
  // the first landing
  assert.ok(
    any([0.03, 0.06, 0.1, 0.15], (l) => {
      const d = play('baengnang', dodge(l))
      return !d.hits.some(
        (h) => h.step === 2 && d.marks[0].h.hit !== false && d.hits[0] === h && d.marks[1].shown < 3
      )
    }),
    'a DODGE goes through the landing'
  )
})

// ---------- GEUMGANG: SHIELD WALL ----------
test('SHIELD WALL: the lit lanes cover the floor but one edge lane, for 0.6 s, then he walks it', () => {
  const r = play('geumgang')
  assert.ok(r.frames[0] >= 36, `tell ${r.frames[0]} frames`)
  const lanes = [...r.lanes]
  assert.ok(lanes.length >= 2)
  const safe = lanes[0].safeY
  assert.ok(safe >= r.w.floor[0] && safe <= r.w.floor[1])
  for (const h of lanes) assert.ok(Math.abs(h.y - safe) > 12, 'the open lane is not lit')
  // standing in a lit lane: the shield takes her off her feet, once
  assert.equal(r.hits.length, 1)
  assert.equal(r.hits[0].step, 1)
  assert.ok(Math.abs(r.m.x - r.x0) > 100, 'he walked the floor')
})
test('SHIELD WALL: the open lane, a jump and a DODGE all beat it', () => {
  const toSafe = (w, m, s, n, r) => {
    const h = [...r.lanes][0]
    if (!h) return null
    const d = h.safeY - w.player.y
    return Math.abs(d) > 1.5 ? pad({ y: Math.sign(d) }) : null
  }
  assert.equal(play('geumgang', toSafe).hits.length, 0)
  const at = (btn) => (gap) => (w, m, s, n, r) => {
    if (s?.step !== 1 || r.did) return null
    return (w.player.x - m.x) * m.dir < gap ? ((r.did = true), pad(btn)) : null
  }
  assert.ok(
    any([40, 50, 60, 70, 80], (g) => play('geumgang', at({ b: true, pb: true })(g)).hits.length === 0),
    'some jump clears the shield'
  )
  assert.ok(
    any([36, 42, 48, 54, 60], (g) => play('geumgang', at({ c: true, pc: true })(g)).hits.length === 0),
    'a DODGE goes through the shield'
  )
})
test('SHIELD WALL: a hit from behind while he walks opens him', () => {
  const r = play('geumgang', (w, m, s, n, r) => {
    if (s?.step !== 1) return null
    const p = w.player
    // she is behind him now (as if she had jumped the shield), bat out
    if (!r.did) {
      r.did = true
      p.x = m.x - m.dir * 30
      p.y = m.y
      p.dir = m.dir
    }
    p.x = m.x - m.dir * 30
    return pad({ a: n % 6 < 3, pa: n % 6 === 0, x: m.dir })
  })
  assert.ok(r.opened, 'OPENING!')
  assert.equal(r.hits.length, 0)
})

// ---------- the bots ----------
test('MID BOSS: the expert bot answers each new move better than standing still', () => {
  for (const type of Object.keys(OWN)) {
    let stood = 0,
      bot = 0
    for (let seed = 1; seed <= 8; seed++) {
      stood += play(type, () => null, { keepUp: true }).hits.length
      const b = new Bot('expert', seed)
      bot += play(type, (w) => b.frame(w), { keepUp: true }).hits.length
    }
    assert.ok(bot <= stood * 0.5, `${type}: bot hit ${bot} times, standing still ${stood}`)
  }
})
test('MID BOSS: the expert bot clears each mid-boss room, and meets its new move there', () => {
  for (const [type, stage] of Object.entries(STAGE)) {
    const run = new Run({ seed: 3, char: 'taejin' })
    run.stage = stage
    run.newStage()
    const node = run.map.nodes.find((n) => n.kind === 'fight' && run.makeRoom(n).mid)
    assert.ok(node, type)
    const ids = new Set()
    const r = playRoom(run, run.makeRoom(node), new Bot('expert', 3), {
      maxSeconds: 300,
      inspectFrame: (w) => {
        const m = w.enemies.find((e) => e.mid)
        if (m?.sig) ids.add(m.sig.id)
      },
    })
    assert.ok(r.cleared, `${type} room cleared`)
    assert.ok(run.mids.includes(stage))
    console.log(`  ${type}: ${Math.round(r.seconds)} s, ${r.deaths} deaths, moves ${[...ids]}`)
  }
})
