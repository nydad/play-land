// Hit-confirm inputs go through the same 60 Hz buffer as the keyboard.
// Use long enemy wind-ups so startup, hit-stop, juggle and recovery run
// in the real simulation without the target deciding to leave the lane.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { blankFrame } from '../src/core/input.js'
import { followable } from '../src/sim/techniques.js'
import { SFX } from '../src/core/audio.js'
import { dyeArea } from '../src/data/palettes.js'
const sprites = JSON.parse(readFileSync(new URL('../assets/gen/sprites.json', import.meta.url)))
const tap = { pa: true, a: true }
const up = { ...tap, y: -1 }
const down = { ...tap, y: 1 }

function lab(char = 'danbi', dir = 1) {
  let w = new StreetWorld(new Run({ seed: 11, char, arcade: true, locked: [] }))
  Object.assign(w, {
    queue: [{ delay: 300, type: 'talgwi' }],
    phase: 'fight',
    phaseT: 4,
    props: [],
    items: [],
    gim: null,
    enemies: [],
  })
  Object.assign(w.player, { dir, x: 155, inv: 0 })
  const step = (frame = {}) => w.step({ ...blankFrame(), ...frame })
  const until = (ok, hold = {}, limit = 140) => {
    for (let i = 0; i < limit && !ok(w.player); i++) step(hold)
    assert.ok(
      ok(w.player),
      String(ok) + ' at frame ' + w.frames + ' (' + w.player.st + ' ' + w.player.frame + ')'
    )
  }
  const add = (dx = 30, type = 'talgwi', opt = {}) => {
    const e = spawnEnemy(w, type, w.player.x + dir * dx, w.player.y)
    w.enemies.push(
      Object.assign(
        e,
        { st: 'tell', t: 0, tell: 20, hp: 200, max: 200, dir: -dir, inv: 0, frame: e.def.sprite[2] },
        opt
      )
    )
    return e
  }
  function load() {
    const d = JSON.parse(JSON.stringify({ r: w.run, s: captureStreet(w) }))
    w = restoreStreet(Run.fromJSON(d.r), d.s)
    return w
  }
  return { w, p: w.player, step, until, add, load }
}

for (const char of ['danbi', 'taejin']) {
  test(
    char + ' has distinct sprite silhouettes for every link and a protected face in both colourways',
    () => {
      for (const sheet of ['tech', 'brawl'])
        for (let i = 0; i < 16; i++) {
          const k = char + '_' + sheet + ':' + i
          const f = sprites[k]
          assert.ok(f && f[2] > 50 && f[3] > 55, k)
          assert.ok(dyeArea(k, f[2]).head, k)
        }
    }
  )
  for (const dir of [1, -1]) {
    test(char + ' can buffer a launcher in hit-stop, chase and spike in direction ' + dir, () => {
      const { w, p, step, add, until } = lab(char, dir)
      const foe = add()
      step(tap)
      until(() => w.hitstop > 0)
      assert.ok(p.atk.branch)
      const dmg = w.stats.damage
      step(up)
      until(() => p.atk?.rise && w.hitstop)
      assert.ok(w.stats.damage > dmg && foe.vz > 300)
      assert.ok(followable(p))
      step(tap)
      until(() => p.atk?.chase && w.hitstop)
      assert.ok(p.z > 25 && foe.z > 25)
      const fx = w.fx.findLast((f) => f.type === 'spark')
      assert.ok(fx.z > 55 && Math.abs(fx.z - p.z) < 38)
      const neighbour = add(-12)
      step({ ...tap, x: -dir })
      until(() => p.atk?.spike && w.hitstop)
      assert.equal(p.dir, dir)
      assert.ok(foe.vz < 0)
      assert.equal(neighbour.hp, 200)
      until(() => p.slammed)
      assert.equal(p.z, 0)
      assert.ok(neighbour.hp < 200 && neighbour.vz > 0)
      until(() => p.st === 'idle')
      assert.equal(p.z, 0)
      assert.equal(w.stats.kills, 0)
      for (const sound of ['knuckle', 'lift', 'skyhit', 'pile']) assert.ok(SFX[sound])
    })
    test(char + ' sweeps outwards on both sides, once per body in direction ' + dir, () => {
      const { w, p, step, add, until } = lab(char, dir)
      const front = add(23),
        rear = add(-27),
        flyer = add(-25, 'crow', { z: 75 })
      step(tap)
      until(() => w.hitstop)
      const hp = front.hp
      step(down)
      until(() => p.atk?.sweep && p.swung)
      assert.equal(front.hp, hp)
      assert.ok(rear.vx * dir < 0 && rear.hp < 200)
      const left = rear.hp
      until(() => front.hp < hp)
      assert.ok(front.vx * dir > 0)
      assert.equal(rear.hp, left)
      assert.equal(flyer.hp, 200)
      assert.ok(SFX.sweep)
    })
  }
}
test('a whiff with up buffered is still a basic string', () => {
  const { p, step, until } = lab()
  step(tap)
  step()
  step(up)
  until(() => p.atk?.next === 'j3')
  assert.equal(p.z, 0)
})
test('blocked launch and armoured wind-up cannot trigger pursuit', () => {
  for (const type of ['redmask', 'saseul']) {
    const { p, step, until, add } = lab()
    add(21, type)
    step(tap)
    until(() => p.hitSet?.size)
    step(up)
    until(() => p.atk?.rise && p.swung)
    assert.equal(followable(p), false)
    step(tap)
    for (let i = 0; i < 30; i++) {
      assert.ok(!p.atk?.chase && p.z === 0)
      step()
    }
  }
})
test('a midair checkpoint remembers the original foe and the buffered follow-up', () => {
  const { w, step, add, until, load } = lab()
  add()
  step(tap)
  until(() => w.hitstop)
  step(up)
  until((p) => p.atk?.rise && w.hitstop)
  step(tap)
  until((p) => p.atk?.chase && w.hitstop)
  step(tap)
  const next = load()
  assert.ok(next.player.hitSet.has(next.enemies[0]) && next.player.links.has(next.enemies[0]))
  until((p) => p.atk?.spike && p.slammed)
  assert.equal(next.player.z, 0)
})
test('an airborne KO finishes the arc without giving duplicate score or loot', () => {
  const { w, p, step, add, until } = lab()
  add(24, 'talgwi', { hp: 19 })
  step(tap)
  until(() => w.hitstop)
  step(up)
  until(() => p.atk?.rise && w.stats.kills)
  const score = w.run.score,
    sp = p.sp
  step(tap)
  until(() => p.atk?.chase && p.hitSet.size)
  step(tap)
  until(() => p.atk?.spike && p.hitSet.size)
  assert.equal(w.stats.kills, 1)
  assert.equal(w.run.score, score)
  assert.equal(p.sp, sp)
})

function charge(d, sp = 100) {
  d.p.sp = sp
  d.step(tap)
  d.until((p) => p.chargeLvl === 2, { a: true })
}
function holdDrive(d) {
  charge(d)
  d.until((p) => p.focus === 1, { a: true })
  assert.equal(d.p.sp, 100)
}
test('normal white-window release, holding without stock and cancelling the violet charge cost nothing', () => {
  for (const key of ['b', 'c']) {
    const d = lab()
    holdDrive(d)
    d.step({ [key]: true, ['p' + key]: true, ra: true })
    assert.equal(d.p.sp, 100)
    assert.equal(d.p.st, key === 'c' ? 'dodge' : 'jump')
    assert.ok(!d.w.drive)
  }
  for (const stock of [99, 100, 265]) {
    const d = lab()
    charge(d, stock)
    if (stock === 99) for (let i = 0; i < 80; i++) d.step({ a: true })
    d.step({ ra: true })
    assert.equal(d.p.sp, stock)
    assert.equal(d.p.sweet, stock >= 100)
    assert.ok(!d.p.atk.drive && d.p.atk.homer)
  }
})
for (const dir of [1, -1]) {
  test('comet pierces the lane once and turns an incoming projectile, direction ' + dir, () => {
    const d = lab('danbi', dir)
    const { w, p, add, step, until } = d
    holdDrive(d)
    const one = add(25),
      two = add(102),
      out = add(119, 'talgwi', { y: p.y + 29 })
    const arrow = {
      owner: 'e',
      kind: 'arrow',
      reflect: true,
      x: p.x + dir * 118,
      y: p.y,
      z: 34,
      vx: -dir * 45,
      vy: 0,
      life: 3,
      dmg: 8,
      from: two,
    }
    w.shots.push(arrow)
    step({ ra: true })
    assert.equal(p.sp, 0)
    assert.equal(p.atk.drive, 'comet')
    until(() => one.hp < 200)
    const first = one.hp
    assert.ok(w.drive.hits.has(one))
    until(() => two.hp < 200)
    assert.equal(one.hp, first)
    until(() => arrow.owner === 'p')
    assert.equal(out.hp, 200)
    assert.equal(Math.sign(arrow.vx), dir)
    assert.equal(w.run.tally.comet, 1)
    until(() => !w.drive)
    assert.ok(SFX.comet && SFX.surge)
  })
  test('mirror pair stays on the cast point after rolling away, direction ' + dir, () => {
    const d = lab('taejin', dir)
    const { w, p, add, step, until } = d
    holdDrive(d)
    const front = add(29),
      back = add(-45),
      out = add(114)
    step({ ra: true })
    assert.equal(p.sp, 0)
    assert.equal(p.atk.drive, 'doublecut')
    until(() => front.hp < 200)
    const origin = w.drive.x
    const first = front.hp
    assert.equal(back.hp, 200)
    step({ c: true, pc: true, x: dir })
    until(() => w.drive.step === 1)
    assert.ok(front.hp < first && back.hp < 200)
    const second = back.hp
    until(() => w.drive.step === 2)
    assert.equal(w.drive.x, origin)
    assert.ok((p.x - origin) * dir > 15)
    assert.ok(back.hp < second && back.vx * dir > 0)
    assert.equal(out.hp, 200)
    assert.equal(w.run.tally.doublecut, 1)
    until(() => !w.drive)
    assert.ok(SFX.doublecut)
  })
}
test('a checkpoint in the middle of a comet keeps the shared contact list', () => {
  const d = lab()
  holdDrive(d)
  d.add(31)
  d.add(124)
  d.step({ ra: true })
  d.until(() => d.w.drive)
  const w = d.load(),
    first = w.enemies[0].hp
  assert.equal(w.drive.hits, w.player.hitSet)
  d.until(() => w.enemies[1].hp < 200)
  assert.equal(w.enemies[0].hp, first)
})

test('comet keeps its lane when a closer pursuer sneaks up behind', () => {
  const d = lab()
  holdDrive(d)
  const front = d.add(90)
  const rear = d.add(-24)
  d.step({ ra: true })
  d.until(() => front.hp < 200)
  assert.equal(rear.hp, 200)
  assert.equal(d.p.dir, 1)
})
test('bodies sent in the same direction by one swing cannot double-hit each other', () => {
  const d = lab()
  const a = d.add(24),
    b = d.add(36, 'talgwi', { y: d.p.y + 3 })
  for (let i = 0; i < 3; i++) {
    d.step(tap)
    d.until(() => d.w.hitstop > 0)
    d.until(() => d.w.hitstop === 0)
  }
  assert.ok(a.fly && b.fly)
  assert.equal(a.fly.swingFrame, b.fly.swingFrame)
  assert.equal(d.w.stats.drives, 0)
  d.add(83)
  d.until(() => d.w.stats.drives > 0)
})

for (const char of ['danbi', 'taejin'])
  for (const dir of [-1, 1]) {
    const face = { ...tap, x: dir },
      back = { ...tap, x: -dir }
    const who = char + ' facing ' + dir
    const jump = { pb: true, b: true }
    function sky(volley = false) {
      const t = lab(char, dir)
      const { w, p, add, step, until } = t
      const foe = add(28)
      step(tap)
      until(() => w.hitstop)
      step(up)
      until(() => p.atk?.rise && w.hitstop)
      step(tap)
      until(() => p.atk?.chase && w.hitstop)
      if (volley) {
        step(up)
        until(() => p.atk?.volley && w.hitstop)
        assert.equal(w.run.tally.volleys, 1)
        assert.ok(p.z > 24 && foe.z > 22)
      }
      return { ...t, foe }
    }
    test(who + ' reels in two sides then chooses a character-specific rush', () => {
      const { w, p, add, step, until } = lab(char, dir)
      const rear = add(-31),
        front = add(31)
      rear.y -= 17
      step(tap)
      until(() => w.hitstop)
      step(back)
      until(() => w.run.tally.hooks)
      assert.equal(p.dir, dir)
      assert.equal(p.hitSet.size, 2)
      step(face)
      until(() => w.run.tally.rushes)
      assert.ok((front.x - p.x) * dir >= -10 && (rear.x - p.x) * dir >= -10)
      assert.ok(front.vx * dir > 225 && rear.vx * dir > 225)
      assert.equal(p.atk.title, char === 'danbi' ? '어깨치기' : '날아차기')
      assert.equal(p.hitSet.size, 2)
      until(() => p.st === 'idle')
      assert.equal(p.z, 0)
    })
    test(who + ' crosses a shoulder during a jump cancel and launches back', () => {
      const { w, p, add, step, until, load } = lab(char, dir)
      const e = add()
      step(tap)
      until(() => w.hitstop)
      step(jump)
      until(() => p.atk?.vault && p.z >= 45)
      const q = load()
      until(() => q.run.tally.vaults)
      assert.equal(q.player.dir, -dir)
      assert.ok((q.player.x - q.enemies[0].x) * dir > 8)
      assert.ok(q.enemies[0].vz > 280)
      assert.ok(e.hp < 200)
      step(tap)
      until(() => q.run.tally.chases)
      assert.equal(q.player.dir, -dir)
      until(() => q.player.st === 'idle')
      assert.equal(q.player.z, 0)
    })
    test(who + ' can aim a single extension through a second line', () => {
      const { p, w, step, add, until, foe } = sky(true)
      const extra = add(86)
      extra.y += 15
      step(face)
      until(() => w.run.tally.liners)
      assert.ok(foe.vx * dir >= 390 && foe.vy > 0)
      assert.equal(extra.hp, 200)
      until(() => extra.hp < 200)
      until(() => p.st === 'idle')
      assert.equal(p.z, 0)
      assert.equal(w.run.tally.volleys, 1)
    })
    test(who + ' can bat the first bounce with a fresh attack, even across a suspend', () => {
      const { w, p, step, until, load } = sky()
      step(down)
      until(() => w.run.tally.bounds)
      step(tap)
      until(() => p.bounceAt != null)
      const q = load()
      assert.equal(q.run.tally.rebats, undefined)
      step()
      step(tap)
      until(() => q.run.tally.rebats)
      assert.equal(q.player.atk.title, char === 'danbi' ? '끝내기' : '가위차기')
      assert.ok(q.enemies[0].vx * dir > 280)
      until(() => q.player.st === 'idle')
      assert.equal(q.player.z, 0)
    })
    test(who + ' cannot mash an early rebat from the airborne hit stop', () => {
      const { w, p, step, until } = sky(true)
      step(down)
      until(() => w.run.tally.bounds)
      step(tap)
      until(() => p.st === 'idle')
      assert.equal(w.run.tally.rebats, undefined)
      assert.equal(p.z, 0)
    })
  }

test('gold timing rewards the fresh tap on recovery and not the buffered version', () => {
  const run = (delay) => {
    const { w, p, add, step, until } = lab()
    add()
    step(tap)
    until(() => w.hitstop)
    if (delay) until(() => p.t * 60 * w.b.atkSpeed >= p.atk.start + p.atk.active)
    step(tap)
    until(() => p.atk?.next === 'j3' && w.hitstop)
    return [w.run.tally.accents || 0, w.stats.damage, p.sp]
  }
  const early = run(false),
    timed = run(true)
  assert.equal(early[0], 0)
  assert.equal(timed[0], 1)
  assert.ok(timed[1] > early[1] && timed[2] > early[2])
  for (const id of ['hook', 'rushhit', 'liner', 'volley', 'bounce', 'accent']) assert.ok(SFX[id], id)
})

test('the six in-game demonstrations actually land for both sluggers', async () => {
  const { Drill, EXAMPLES } = await import('../src/sim/drill.js')
  for (const char of ['danbi', 'taejin']) {
    const d = new Drill(char)
    for (const [i, [name, seq, , tally]] of EXAMPLES.entries()) {
      d.reset(i)
      const w = d.w
      for (let k = 0; k < 350 && d.index === i; k++) d.tick()
      assert.ok(w.run.tally[tally], char + ' ' + name + ' ' + seq + ' ' + JSON.stringify(w.run.tally))
      assert.ok(w.run.demo)
      assert.equal(w.run.gotFeats.length, 0)
    }
  }
})
