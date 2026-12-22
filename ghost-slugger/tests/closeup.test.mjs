// The close-up a phone gets (view/closeup.js): what it must hold, how fast it may move, the moments
// that get the whole view, and that a fight cannot tell whether it is being watched. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { Closeup, CLOSE, NEAR, needs, whole } from '../src/view/closeup.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'
import { VW, VH, ZOOM } from '../src/core/util.js'

const TIGHT = VW / CLOSE
const DT = 1 / 60
const PAD = { l: 24, r: 34 } // about what the controls lie over on a 667 x 375 phone
const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, a + ' is not ' + b)

const ghost = (x, o = {}) => ({ type: 'kkaebi', x, y: 170, z: 0, st: 'move', def: { w: 14 }, ...o })
const boss = (x, o = {}) => ghost(x, { type: 'cheonha', def: { w: 30, h: 100, boss: true }, ...o })
const street = (o = {}) => ({
  belt: { warning: 0 },
  phase: 'fight',
  cam: { x: 0, y: 0 },
  player: { x: 200, y: 170, z: 0, dir: 1 },
  enemies: [],
  shots: [],
  hazards: [],
  ...o,
})
const freeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) Object.values(Object.freeze(o)).forEach(freeze)
  return o
}
const run = (c, w, s, pad = PAD) => {
  for (let i = 0; i < s * 60; i++) c.step(w, DT, pad)
  return c
}
const holds = (c, n, d = 0.6) => n.l >= c.x - d && n.r <= c.x + c.v + d

test('one size for a fight that fits, from its first picture on, and it does not breathe', () => {
  const w = street({ enemies: [ghost(250), ghost(120)] })
  const c = new Closeup()
  c.step(w, 0, PAD)
  near(c.v, TIGHT)
  assert.ok(holds(c, needs(w)), 'the first picture is cut to, not slid to')
  for (let i = 0; i < 300; i++) {
    w.enemies[0].x = 250 + 30 * Math.sin(i / 9)
    c.step(w, DT, PAD)
    near(c.v, TIGHT)
  }
  const { z, x, y } = c.window()
  near(z, CLOSE)
  assert.ok(x >= 0 && x + (VW * ZOOM) / z <= VW * ZOOM + 0.01)
  assert.ok(y >= 0 && y + (VH * ZOOM) / z <= VH * ZOOM + 0.01)
})

test('whoever matters is inside: near, winding up, in the air, a boss, a shot, a floor mark', () => {
  const far = 200 - NEAR - 40 // too far to matter by itself
  assert.ok(needs(street({ enemies: [ghost(far)] })).l > far)
  const cases = {
    near: { enemies: [ghost(200 - NEAR + 5)] },
    'winding up': { enemies: [ghost(far, { st: 'tell' })] },
    'in the air': { enemies: [ghost(far, { st: 'air', z: 30 })] },
    boss: { enemies: [boss(50)] },
    shot: { shots: [{ x: 60, y: 172, vx: 120, owner: 'e' }] },
    'floor mark': { hazards: [{ x: 110, y: 170, r: 50, owner: 'e' }] },
    pitch: { belt: { warning: 0, orb: { x: 330, y: 170, phase: 'in', land: { x: 130, y: 170 } } } },
  }
  for (const [name, o] of Object.entries(cases)) {
    const w = street(o)
    const n = needs(w)
    const x = (o.enemies || o.shots || o.hazards || [o.belt?.orb])[0].x
    assert.ok(n.l < x && n.r > x, name + ' counts')
    assert.ok(holds(run(new Closeup(), w, 2), n), name + ' is in the window')
  }
  // what flies away from her does not
  assert.ok(needs(street({ shots: [{ x: 60, y: 172, vx: -120, owner: 'e' }] })).l > 60)
})

test('a crowd at both ends opens it, at once; it comes back later and slower', () => {
  const w = street({ enemies: [ghost(250)] })
  const c = run(new Closeup(), w, 1)
  near(c.v, TIGHT)
  w.enemies.push(boss(40), ghost(385, { st: 'tell' }))
  let out = 0
  while (!holds(c, needs(w)) && out < 90) (c.step(w, DT, PAD), out++)
  assert.ok(out <= 24, 'open in ' + out + ' frames')
  run(c, w, 1)
  near(c.v, VW)
  assert.equal(c.window(), null, 'the whole view needs no window')
  w.enemies.length = 1
  run(c, w, 0.7)
  near(c.v, VW) // it waits
  let back = 0
  while (c.v > TIGHT + 0.01 && back < 600) (c.step(w, DT, PAD), back++)
  assert.ok(back > 2 * out && back < 300, 'back in ' + back + ' frames')
})

test('heads: a jump off the back lane and a boss are not cut', () => {
  const w = street({ player: { x: 200, y: 132, z: 0, dir: 1 } })
  const c = run(new Closeup(), w, 1)
  const top = () => c.b - ((VH - 26) * c.v) / VW // the row under the top bar
  assert.ok(132 - 62 > top())
  for (let i = 0; i < 45; i++) {
    w.player.z = 42 * Math.sin((Math.PI * i) / 45)
    c.step(w, DT, PAD)
    assert.ok(132 - w.player.z - 62 >= top() - 3, 'frame ' + i)
  }
  const b = street({ enemies: [boss(270, { y: 145 })] })
  run(c, b, 1)
  assert.ok(needs(b).t >= top() - 0.5 && b.player.y < c.b)
})

test('she stands clear of the thumbs where the street has room', () => {
  const c = run(new Closeup(), street({ player: { x: 325, y: 200, z: 0, dir: 1 } }), 2)
  assert.ok(325 + 20 < c.x + c.v - PAD.r / CLOSE)
  run(c, street({ player: { x: 75, y: 200, z: 0, dir: -1 } }), 2)
  assert.ok(75 - 20 > c.x + PAD.l / CLOSE)
})

test('the whole view: WARNING, a boss walking in, HOME RUN, his last blow, a fork, a lift, the end', () => {
  const plain = street({ enemies: [ghost(230)] })
  assert.equal(whole(plain), false)
  const cases = {
    WARNING: { belt: { warning: 1.2 } },
    entrance: { boss: boss(380, { st: 'enter' }) },
    'HOME RUN': { shot: { word: 'HOME RUN!', victims: [ghost(230)] } },
    'last blow': { shot: { victims: [boss(230)] } },
    fork: { belt: { warning: 0, fork: { right: true } } },
    'way up': { trans: { t: 0 } },
    clear: { phase: 'clear' },
    cage: { cage: {} },
  }
  for (const [name, o] of Object.entries(cases)) {
    assert.equal(whole(street(o)), true, name)
    const c = run(new Closeup(), plain, 1)
    // the same fight, not a new scene: it eases
    Object.assign(plain, o)
    c.step(plain, DT, PAD)
    assert.ok(c.v < TIGHT + 8, name + ' does not jump')
    run(c, plain, 0.4)
    assert.equal(c.window(), null, name)
    for (const k of Object.keys(o)) delete plain[k]
    Object.assign(plain, street({ enemies: plain.enemies }))
  }
  // an old room has no road under it: its own picture is the whole of it
  assert.equal(whole(street({ belt: null })), true)
})

test('any crowd, any moment: inside the view, no jump, and what fits is held', () => {
  let s = 7
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647
  const c = new Closeup()
  const w = street()
  c.step(w, DT, PAD)
  for (let k = 0; k < 250; k++) {
    w.player.x = 24 + rnd() * 352
    w.player.y = 130 + rnd() * 85
    w.player.z = rnd() < 0.3 ? rnd() * 42 : 0
    w.enemies = Array.from({ length: Math.floor(rnd() * 8) }, () =>
      rnd() < 0.1
        ? boss(rnd() * VW, { y: 130 + rnd() * 85 })
        : ghost(rnd() * VW, { st: rnd() < 0.3 ? 'tell' : 'move' })
    )
    for (let i = 0; i < 75; i++) {
      const old = { ...c }
      c.step(w, DT, PAD)
      // the wider it gets the less room it has to stand in, so its left side may go with its size too
      assert.ok(Math.abs(c.v - old.v) <= 330 * DT + 1e-9)
      assert.ok(Math.abs(c.x - old.x) <= (560 + 330) * DT + 1e-9)
      assert.ok(Math.abs(c.b - old.b) <= (560 + 330) * DT + 1e-9)
      assert.ok(c.v >= TIGHT - 0.01 && c.v <= VW && c.x >= 0 && c.x + c.v <= VW + 1e-9)
      assert.ok(c.b <= VH && c.b - (VH * c.v) / VW >= -1e-9)
    }
    assert.ok(holds(c, needs(w)), 'crowd ' + k)
  }
})

test('it reads a fight and never writes to it; the same fight gives the same windows', () => {
  const w = freeze(
    street({ enemies: [ghost(120), boss(330)], shots: [{ x: 60, y: 170, vx: 90, owner: 'e' }] })
  )
  run(new Closeup(), w, 0.5)
  // three real streets, played by a bot, with and without anybody looking
  const play = (stage, look) => {
    const r = new Run({ seed: 11 + stage, stage, arcade: true, locked: [], known: [] })
    const sim = new StreetWorld(r)
    const bot = new Bot('average', 5)
    const c = look && new Closeup()
    const seen = []
    let told = 0,
      lost = 0,
      close = 0
    for (let i = 0; i < 60 * 50 && !sim.result; i++) {
      sim.step(bot.frame(sim))
      sim.sounds.length = 0
      if (!look) continue
      c.step(sim, DT, PAD)
      seen.push(c.v, c.x, c.b)
      close += c.v < TIGHT + 1
      for (const e of sim.enemies) {
        const x = e.x - sim.cam.x
        if (e.dead || e.hidden || e.ally || !['tell', 'act', 'sig', 'mv'].includes(e.st) || x < 0 || x > VW)
          continue
        told++
        lost += x < c.x || x > c.x + c.v
      }
    }
    const p = sim.player
    return {
      end: [sim.frames, p.x, p.y, p.hp, r.score, r.kills, sim.enemies.length],
      seen,
      told,
      lost,
      close,
    }
  }
  for (const stage of [0, 2, 5]) {
    const a = play(stage, true)
    assert.deepEqual(a.end, play(stage, false).end, 'the same fight, watched or not')
    assert.deepEqual(a.seen, play(stage, true).seen, 'the same windows')
    assert.ok(a.told > 100 && a.lost / a.told < 0.01, `out of the picture: ${a.lost} of ${a.told}`)
    assert.ok(a.close / (a.seen.length / 3) > 0.5, 'close most of the time')
  }
})

// each time a module of its own: the part after # is another address for the same text
let copies = 0
const gfx = async () => {
  const r = await esbuild.build({
    entryPoints: [path.join(path.dirname(new URL(import.meta.url).pathname), '../src/core/gfx.js')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    logLevel: 'silent',
  })
  const text = Buffer.from(r.outputFiles[0].text).toString('base64')
  return import('data:text/javascript;base64,' + text + '#' + ++copies)
}

test('off, the screen is where it always was; on, a place and its way back agree', async () => {
  const g = await gfx()
  const w = { cam: { x: 812.37, y: 41.8 } }
  g.closeup(null)
  for (const x of [812.37, 900.1, 1212.02]) {
    assert.equal(g.atX(w, x), (x - w.cam.x) * ZOOM)
    assert.equal(g.atY(w, x), (x - w.cam.y) * ZOOM)
    assert.equal(g.colUnder(x), x)
    assert.equal(g.rowUnder(x), x)
  }
  assert.equal(g.leftOf(w, 20), w.cam.x + 20)
  assert.equal(g.rightOf(w, 20), w.cam.x + VW - 20)
  assert.equal(g.topOf(w, 42), w.cam.y + 42)
  g.closeup({ z: 1.22, x: 31, y: 44 })
  for (const x of [850, 1000]) {
    near(g.colUnder(g.atX(w, x)), (x - w.cam.x) * ZOOM, 1e-9)
    near(g.rowUnder(g.atY(w, 200)), (200 - w.cam.y) * ZOOM, 1e-9)
  }
  near(g.atX(w, g.leftOf(w)), 0, 1e-9)
  near(g.atX(w, g.rightOf(w)), VW * ZOOM, 1e-9)
  near(g.atY(w, g.topOf(w, 42)), 42 * ZOOM, 1e-9)
})

test('the HUD sheet knows its lowest row, and a call it does not know is the whole sheet', async () => {
  const names =
    'setTransform translate save restore fillRect drawImage scale rotate transform resetTransform clearRect ' +
    'fill stroke strokeRect fillText strokeText putImageData'
  const rows = async (draw) => {
    const g = await gfx()
    const calls = []
    const x = Object.fromEntries(names.split(' ').map((k) => [k, (...a) => calls.push([k, a.length])]))
    g.watched([{}, x])
    draw(x)
    return [g.sheetRows(), calls]
  }
  const is = async (n, draw) => assert.equal((await rows(draw))[0], n, String(draw))
  const im = { width: 20, height: 12 }
  await is(0, () => {})
  await is(33, (x) => (x.fillRect(0, 30, 9, 3), x.fillRect(0, 4, 9, 3)))
  await is(52, (x) => x.drawImage(im, 5, 40))
  await is(45, (x) => x.drawImage(im, 5, 40, 9, 5))
  await is(47, (x) => x.drawImage(im, 0, 200, 9, 9, 5, 40, 14, 7))
  await is(64, (x) => (x.setTransform(1, 0, 0, 1, 7, 50), x.translate(0, 4), x.fillRect(0, 0, 5, 10)))
  await is(80, (x) => (x.setTransform(1, 0, 0, -1, 7, 80), x.fillRect(0, 0, 5, 10))) // upside down
  await is(10, (x) => (x.save(), x.translate(0, 90), x.restore(), x.fillRect(0, 0, 5, 10)))
  await is(270, (x) => (x.setTransform(0.7, 0.7, -0.7, 0.7, 9, 9), x.fillRect(0, 0, 5, 5)))
  await is(270, (x) => (x.scale(2, 2), x.fillRect(0, 0, 5, 5)))
  await is(270, (x) => x.fill())
  await is(270, (x) => x.fillRect(0, 0, 5, 900))
  const [, calls] = await rows((x) => (x.drawImage(im, 1, 2, 3, 4, 5, 6, 7, 8), x.fillRect(1, 2, 3, 4)))
  assert.deepEqual(calls, [
    ['drawImage', 9],
    ['fillRect', 4],
  ])
})
