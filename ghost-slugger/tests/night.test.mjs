import test from 'node:test'
import assert from 'node:assert/strict'
import { scenery, PARALLAX } from '../src/view/scenery.js'
import { crossings } from '../src/view/wayfinding.js'
import { W, ZOOM, VW } from '../src/core/util.js'
import { Run, ONE_UP, TOLL } from '../src/sim/run.js'
import { StreetWorld, makeStreet } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import {
  firstBall,
  offers,
  upperLane,
  unveilFork,
  chooseRoad,
  winGold,
  huntStep,
  goldTarget,
  HUNT_TIME,
  stakes,
  restHeal,
  crownPoints,
} from '../src/sim/fork.js'
import { ROSTER } from '../src/data/characters.js'
import { SP_UNIT, SP_CAP } from '../src/data/spirit.js'
import { ALLEYS } from '../src/data/night.js'
import { ROUTES } from '../src/data/route.js'
import { MAX_SEAM, SEAM_IDS } from '../src/data/seams.js'
import { jarAt } from '../src/sim/fortune.js'
import { MIDDLE } from '../src/sim/passage.js'
import { LEFT } from '../src/sim/world.js'
import { feedBall, FULL } from '../src/sim/ball.js'
import { heldLine } from '../src/view/hudplan.js'
import { reflect } from '../src/sim/procs.js'
import { updateShots } from '../src/sim/shots.js'
import { streetEcho } from '../src/data/echo.js'
import { defaults, rememberBall, closeNight } from '../src/save.js'

const stages = [0, 1, 2, 3, 4, 5]
const allTypes = (blocks) => new Set(blocks.flatMap((b) => b.waves.flatMap((w) => w.list.map((q) => q.type))))
// `fixed` is the 7.0 street, which a district suspended by 7.0 keeps.
const routes = (seed, stage, up, fixed = false) => {
  const stitches = firstBall(seed)
  if (up != null) stitches.roads[stage] = { up }
  const map = fixed ? { nodes: [], cols: ROUTES[stage].length } : undefined
  return makeStreet({ seed, stage, gate: 0, stitches, map })
}
const alleyOf = (blocks) => blocks.findIndex((b) => b.alley)
// Everyone but the alley's lead, whom the chosen row dresses.
const plainTypes = (blocks) =>
  allTypes(
    blocks.map((b) => {
      if (!b.alley) return b
      const lead = b.field === 'stones' ? 1 : 0
      const waves = b.waves.map((w, k) => (k ? w : { ...w, list: w.list.filter((q, j) => j !== lead) }))
      return { ...b, waves }
    })
  )

test('every street preserves the roster, landmarks, combat budget and the unbroken route on either row', () => {
  for (const stage of stages) {
    const { high, low } = ALLEYS[stage]
    const old = makeStreet({ seed: 1, stage, gate: 0 }, false, true, 6)
    for (const fixed of [true, false])
      for (let seed = 1; seed <= 12; seed++) {
        const top = routes(seed, stage, true, fixed)
        const bot = routes(seed, stage, false, fixed)
        const at = alleyOf(top)
        assert.equal(at, fixed ? ALLEYS[stage].at : alleyOf(bot))
        assert.ok(at > 1 && at < top.length - 2)
        // The fixed street matches its 6.x budget; a drawn street matches its
        // other row.
        const prev = fixed ? old : bot
        const types = fixed ? allTypes : plainTypes
        const before = types(prev)
        assert.deepEqual(top.slice(0, at), bot.slice(0, at))
        assert.deepEqual(top, routes(seed, stage, true, fixed))
        assert.equal(top[at].name, high)
        assert.equal(bot[at].name, low)
        assert.equal(top[at].path.dir, -1)
        assert.equal(bot[at].path.dir, 1)
        for (const street of [top, bot]) {
          assert.deepEqual(types(street), before)
          const marks = street.flatMap((b) => b.waves.flatMap((w) => w.list.filter((q) => q.gold)))
          assert.equal(marks.length, street === top ? 1 : 0)
          for (const [i, block] of street.entries()) {
            assert.equal(block.travel, prev[i].travel)
            assert.equal(block.cost, prev[i].cost)
            assert.equal(block.field, prev[i].field)
            assert.equal(block.limit, prev[i].limit)
            assert.equal(block.leader, prev[i].leader)
            assert.deepEqual(
              block.waves.map((w) => w.list.length),
              prev[i].waves.map((w) => w.list.length)
            )
            if (i) {
              assert.equal(block.at, street[i - 1].end)
              assert.equal(block.y0, street[i - 1].y1)
            }
            for (const q of block.path?.points || []) {
              assert.ok(q.x >= 0 && q.x <= block.path.width)
              assert.ok(q.y >= 0 && q.y <= block.path.height)
            }
          }
        }
      }
  }
})

test('the introductory sequence is stable while later packs and diagonals can change', () => {
  const opening = routes(2, 0)
  assert.equal(opening[1].row, 1)
  const scripts = new Set(),
    paths = new Set()
  for (let seed = 1; seed < 21; seed++) {
    const row = routes(seed, 0)
    // The market entrance and, when the night takes it, the uphill stall
    // street are the same every night.
    for (const n of [0, 1]) {
      const block = row.find((b) => b.row === n)
      if (n) assert.ok(!block || block.index === 1)
      if (block) assert.deepEqual(block.path, opening.find((b) => b.row === n).path)
    }
    assert.deepEqual(row[0].waves.slice(0, 2), opening[0].waves.slice(0, 2))
    scripts.add(JSON.stringify(row.flatMap((b) => b.waves.map((w) => w.list.map((q) => q.type).sort()))))
    paths.add(JSON.stringify(row.map((b) => b.path)))
  }
  assert.equal(scripts.size, 20)
  assert.ok(paths.size >= 15)
})

test('every combination of recovery, win or loss has two different legal offers in every district', () => {
  const starts = new Set()
  function visit(run) {
    if (run.stage === 6) return
    const options = offers(run)
    assert.deepEqual(options, offers(run))
    assert.notEqual(options.up, options.down)
    for (const [type, amount] of [
      ['up', 1],
      ['up', 2],
      ['down', 1],
    ]) {
      const id = options[type]
      assert.ok(SEAM_IDS.includes(id))
      const levels = { ...run.stitches.levels }
      assert.ok(!levels[id] || levels[id] < MAX_SEAM)
      levels[id] = Math.min(MAX_SEAM, (levels[id] || 0) + amount)
      visit({ ...run, stage: run.stage + 1, stitches: { ...run.stitches, levels } })
    }
  }
  for (let seed = 1; seed <= 32; seed++) {
    const stitches = firstBall(seed)
    starts.add(stitches.first)
    assert.equal(stages.filter((stage) => jarAt(seed, stage) >= 0).length, 3)
    visit({ seed, stage: 0, stitches })
  }
  assert.deepEqual(starts, new Set(SEAM_IDS))
})

function crossing(stage, seed = 1, char = 'danbi') {
  const w = new StreetWorld(new Run({ arcade: true, stage, seed, char }))
  const i = alleyOf(w.blocks)
  w.enterBlock(i - 1)
  w.cam.x = w.room.end
  w.cam.y = w.room.y1
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 70
  w.player.y = w.cam.y + MIDDLE
  w.phase = 'go'
  w.queue = []
  w.enemies = []
  w.props = []
  w.pickups = []
  w.updateCamera(1 / 60)
  assert.ok(w.belt.fork)
  // set down on the seam with the signs already read (a run's first fork holds it for that)
  w.belt.fork.since -= 3
  return w
}
function resume(w) {
  const s = JSON.parse(JSON.stringify({ run: w.run, snapshot: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(s.run), s.snapshot)
}

test('change lanes at the last step, including after a suspend. A runner staying in the middle takes the rest stop', () => {
  for (const stage of stages) {
    const original = crossing(stage)
    const { up, down } = original.belt.fork
    for (const high of [true, false]) {
      const w = resume(original),
        p = w.player
      p.hp = 38
      if (high) p.y -= 19
      assert.equal(upperLane(w), high)
      const id = high ? up : down,
        lv = w.run.stitches.levels[id] || 0,
        rng = w.run.rng.s
      unveilFork(w)
      assert.equal(w.run.rng.s, rng)
      w.director(1 / 60)
      assert.equal(w.room.index, alleyOf(w.blocks))
      assert.equal(w.room.name, high ? ALLEYS[stage].high : ALLEYS[stage].low)
      assert.equal(w.run.stitches.levels[id], lv + 1)
      // The rest stop gives back 40% of what is missing, at least 18.
      const rest = Math.min(
        w.b.maxHp - 38,
        Math.round(Math.max(18, Math.round((w.b.maxHp - 38) * 0.4)) * w.b.healMul)
      )
      assert.equal(p.hp, high ? 38 : 38 + rest)
      assert.equal(chooseRoad(w), false)
      assert.equal(w.run.tally[high ? 'goldRoad' : 'restRoad'], 1)
      const next = resume(w)
      assert.deepEqual(next.blocks, w.blocks)
      assert.equal(!!next.belt.hunt, high)
    }
  }
})

test("a run's first fork can be read: signs from further out, no less than 2.2 s of them, no ball meanwhile", () => {
  for (const stage of stages)
    for (const first of [true, false]) {
      const run = new Run({ arcade: true, stage, seed: 1 })
      if (!first) run.stitches.roads[(stage + 5) % 6] = { up: true, id: 'fire', bonus: false, gain: 1 }
      const w = new StreetWorld(run)
      const i = alleyOf(w.blocks)
      w.enterBlock(i - 1)
      Object.assign(w, {
        phase: 'go',
        queue: [],
        enemies: [],
        props: [],
        pickups: [],
        device: null,
        trial: null,
      })
      w.belt.gate = w.room.end
      if (w.room.path) w.belt.rise = w.room.path.height
      w.cam.x = Math.max(w.room.at, w.room.end - 540)
      w.cam.y = w.room.y1
      w.left = w.cam.x + LEFT
      w.right = w.cam.x + VW - LEFT
      w.player.x = w.left + 120
      w.player.y = w.cam.y + MIDDLE
      let up = null,
        far = 0
      for (let f = 0; f < 600 && w.room.index === i - 1; f++) {
        w.step({ x: 1 })
        if (!w.belt.fork || up != null) continue
        up = w.time
        far = w.room.end - w.cam.x
        // a full gauge keeps its ball until a road is taken
        w.belt.pulse = FULL
        w.phase = 'fight'
        feedBall(w, { kind: 'bat', fin: true, dir: 1 })
        assert.ok(!w.belt.orb && w.belt.pulse === FULL)
        w.phase = 'go'
      }
      assert.equal(w.room.index, i)
      const shown = w.time - up
      if (first) assert.ok(shown >= 2.2 && shown < 4, stage + ' ' + shown)
      else assert.ok(far <= 290 && shown < 2.2, stage + ' ' + shown + ' ' + far)
    }
})

// The street before a stage's alley with nobody on it and the slugger `at` px into the view, run to
// the seam. Returns the side the signs stood on, frame by frame ({ right, at }).
function runToFork(stage, char, at) {
  const w = new StreetWorld(new Run({ arcade: true, stage, seed: 1, char }))
  const i = alleyOf(w.blocks)
  w.enterBlock(i - 1)
  Object.assign(w, { phase: 'go', queue: [], enemies: [], props: [], pickups: [], device: null, trial: null })
  w.belt.gate = w.room.end
  if (w.room.path) w.belt.rise = w.room.path.height
  Object.assign(w.cam, { x: Math.max(w.room.at, w.room.end - 519), y: w.room.y1 })
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  const p = w.player
  Object.assign(p, { x: w.cam.x + at, y: w.cam.y + MIDDLE })
  const side = []
  for (let f = 0; f < 600 && w.room.index === i - 1; f++) {
    p.running = true
    w.step({ x: 1 })
    if (w.belt.fork) side.push({ right: w.belt.fork.right, at: p.x - w.cam.x })
  }
  assert.equal(w.room.index, i)
  return side
}
test("a run's first signs stay where they came up: at most one change, and only out of her way", () => {
  for (const char of ROSTER)
    for (const at of [100, 150, 185, 199, 215, 260, 330]) {
      const side = runToFork(0, char, at)
      if (Math.abs(at - VW / 2) > 10) assert.equal(side[0].right, at < VW / 2)
      const moves = side.filter((s, i) => i && s.right !== side[i - 1].right)
      const label = char + ' from ' + at + ': ' + JSON.stringify(moves)
      assert.ok(moves.length <= 1, label)
      // left once she runs into the right pair, right once she falls back onto the left pair
      for (const m of moves) assert.ok(m.right ? m.at < 150 : m.at > 250, label)
      // she crosses the middle of the view with nothing moving
      if (at > 180 && at < 220) assert.equal(moves.length, 0, label)
    }
})

test('the fork takes the strip from the ball at once, and its line goes with its signs', () => {
  const w = { time: 5, belt: { fork: null } }
  const ball = { text: 'STAND ON', kind: 'ball' },
    fork = { text: 'CROWN / REST', kind: 'prompt' },
    danger = { text: 'COUNTER', kind: 'danger' }
  assert.equal(heldLine(w, ball), ball)
  w.time += 0.1
  w.belt.fork = {}
  assert.equal(heldLine(w, fork), fork)
  w.time += 0.1
  // held against a flicker while the signs stand, never against danger
  assert.equal(heldLine(w, null), fork)
  assert.equal(heldLine(w, danger), danger)
  w.time += 2
  assert.equal(heldLine(w, fork), fork)
  w.time += 0.1
  w.belt.fork = null
  assert.equal(heldLine(w, null), null)
})

test('a throw cannot spend an alley while the runner is down. A held turn can finish after standing up', () => {
  for (const hero of ROSTER)
    for (const y of [-1, 1]) {
      const w = crossing(5, 5, hero)
      const p = w.player
      const stage = w.run.stage
      p.y = w.floor[y < 0 ? 1 : 0]
      for (const state of ['clinch', 'hurt', 'knock', 'down', 'getup']) {
        p.st = state
        w.director(1 / 60)
        assert.ok(w.belt.fork)
        assert.equal(w.run.stitches.roads[stage], null)
      }
      p.st = 'idle'
      w.step({ x: 1, y })
      assert.ok(w.belt.fork)
      const saved = resume(w)
      for (const road of [w, saved]) {
        for (let i = 0; i < 75 && road.belt.fork; i++) road.step({ x: 1, y })
        assert.equal(road.run.stitches.roads[stage].up, y < 0)
      }
      assert.equal(w.frames, saved.frames)
    }
})

test('a feint at the very last step can be cancelled and a stalled turn cannot lock the exit', () => {
  for (const release of [true, false]) {
    const w = crossing(0)
    w.player.inp.y = -1
    w.director(1 / 60)
    assert.ok(w.belt.fork)
    if (release) w.player.inp.y = 0
    else w.time += 1.2
    w.director(1 / 60)
    assert.equal(w.run.stitches.roads[0].up, false)
  }
})

function hunt() {
  const w = crossing(0)
  w.player.y = w.cam.y + MIDDLE - 16
  w.director(1 / 60)
  const q = w.queue.find((q) => q.gold)
  const e = w.spawn(q)
  assert.equal(w.belt.hunt.target, e)
  huntStep(w)
  assert.equal(w.belt.hunt.until, null)
  Object.assign(e, { st: 'move', x: w.right - 12, y: w.player.y, z: 0, inv: 0, hp: 500, max: 500 })
  huntStep(w)
  assert.equal(w.belt.hunt.until, w.time + HUNT_TIME)
  return w
}
test('a live crown retains one target by identity. Neither the bonus nor the book can be collected twice', () => {
  const w = resume(hunt()),
    r = w.run,
    road = r.stitches.roads[0]
  assert.ok(w.enemies.includes(w.belt.hunt.target))
  const first = w.belt.hunt.target
  goldTarget(w, w.player)
  assert.equal(first, w.belt.hunt.target)
  const n = r.stitches.levels[road.id]
  w.hit(first, { kind: 'proc', proc: true, goldBall: true, dmg: 4 })
  assert.ok(first.hp > 0)
  assert.equal(r.stitches.levels[road.id], n + 1)
  assert.equal(road.bonus, true)
  winGold(w)
  assert.equal(r.tally.goldWon, 1)
  const save = defaults()
  r.tally.serves = 1
  assert.ok(rememberBall(save, r))
  assert.equal(save.book.crown0, 1)
  assert.equal(rememberBall(save, r), false)
  const b = { ...save.book }
  r.tally.goldWon = 0
  r.stitches = firstBall(8)
  rememberBall(save, r)
  assert.equal(save.book.hunt, b.hunt)
})

test('a retreat does not move the coin warning. A reflected coin can win the hunt against a healthy carrier', () => {
  let w = hunt()
  w.time += 1
  huntStep(w)
  const line = w.belt.hunt.aim.y
  w.player.y += 28
  w.time += 0.81
  huntStep(w)
  w = resume(w)
  const s = w.shots.find((s) => s.kind === 'yeop')
  const carrier = w.belt.hunt.target
  assert.equal(s.y, line)
  assert.equal(s.from, carrier)
  assert.equal(s.reflect, true)
  for (let k = 0; k < 150 && s.x > w.player.x + 27; k++) updateShots(w, 1 / 60, 1 / 60)
  assert.equal(s.gone, undefined)
  w.player.y = line
  reflect(w, s, w.player, true, {})
  for (let k = 0; k < 170 && !s.gone; k++) updateShots(w, 1 / 60, 1 / 60)
  assert.ok(carrier.hp > 0)
  assert.equal(w.run.tally.coinBacks, 1)
  assert.equal(w.run.tally.goldWon, 1)
})
test('expiring a hunt keeps its first thread. Only a shortcut on that very alley wins immediately', () => {
  for (const action of ['expired', 'shortcut', 'later']) {
    const w = hunt()
    const initial = { ...w.run.stitches.levels }
    if (action === 'later') w.belt.index++
    w.belt.bypass = action !== 'expired'
    if (action !== 'shortcut') w.time += HUNT_TIME
    huntStep(w)
    assert.equal(w.belt.hunt, null)
    assert.equal(w.run.stitches.roads[0].bonus, action === 'shortcut')
    if (action !== 'shortcut') assert.deepEqual(w.run.stitches.levels, initial)
  }
})

test('a crown at level three grants a full stock on every character. The five-stock limit still applies', () => {
  for (const char of ROSTER)
    for (const start of [0, SP_CAP - 25]) {
      const w = crossing(5, 1, char)
      const id = w.belt.fork.up
      w.run.stitches.levels[id] = 2
      w.player.y = w.floor[0]
      w.player.sp = start
      w.director(1 / 60)
      assert.equal(w.run.stitches.levels[id], 3)
      winGold(w)
      assert.equal(w.player.sp, Math.min(SP_CAP, start + SP_UNIT))
      assert.equal(w.run.stitches.levels[id], 3)
    }
})

test('the signs promise what each door pays: 40% of the missing bar or one SP stock below, two levels and the crown points above', () => {
  for (const stage of stages)
    for (const [hp, sp] of [
      [20, 0],
      [70, 0],
      [null, 40],
    ]) {
      for (const high of [true, false]) {
        const w = crossing(stage, 3)
        const p = w.player
        p.hp = hp ?? w.b.maxHp
        p.sp = sp
        const deal = stakes(w)
        const { up, down } = w.belt.fork
        assert.equal(deal.up.id, up)
        assert.equal(deal.down.id, down)
        assert.equal(deal.up.score, crownPoints(stage))
        const missing = w.b.maxHp - p.hp
        assert.equal(deal.down.heal, restHeal(w))
        assert.equal(deal.down.heal, missing ? Math.min(missing, Math.max(18, Math.round(missing * 0.4))) : 0)
        assert.equal(deal.down.sp, +!missing)
        const before = { hp: p.hp, sp: p.sp, lv: { ...w.run.stitches.levels } }
        if (high) p.y -= 19
        assert.equal(upperLane(w), high)
        w.director(1 / 60)
        const id = high ? up : down
        assert.equal(w.run.stitches.levels[id], (before.lv[id] || 0) + 1)
        assert.equal(w.run.stitches.levels[id], high ? deal.up.lv : deal.down.lv)
        assert.equal(p.hp, high ? before.hp : before.hp + deal.down.heal)
        assert.equal(p.sp, high || missing ? before.sp : before.sp + SP_UNIT)
        if (!high) continue
        const score = w.run.score
        winGold(w)
        assert.equal(w.run.stitches.levels[id], deal.up.crown)
        assert.equal(w.run.stitches.roads[stage].gain, deal.up.sp ? 1 : 2)
        assert.equal(w.run.score - score, crownPoints(stage))
      }
    }
})

test('a crown goes on the score table at the price on the sign, never toward an EXTEND', () => {
  for (const [mul, gate] of [
    [1, 0],
    [1.5, 2],
  ]) {
    const w = crossing(4, 3)
    w.b.scoreMul = mul
    w.run.gate = gate
    const deal = stakes(w)
    assert.equal(deal.up.score, crownPoints(4) * mul)
    w.player.y -= 19
    w.director(1 / 60)
    const { score, extScore = 0 } = w.run
    winGold(w)
    assert.equal(w.run.score - score, Math.round(deal.up.score * (1 + gate * 0.1)))
    assert.equal(w.run.extScore || 0, extScore)
    assert.ok(w.fx.some((f) => f.type === 'text' && f.text === '+' + deal.up.score.toLocaleString('en-US')))
  }
})

test('a failed night sends one useful clue to the next visit, without changing the next deal', () => {
  const r = new Run({ seed: 2, char: 'danbi', arcade: true })
  const s = defaults()
  const line = () => streetEcho(r, s.book.last, 'story')
  assert.equal(line(), 'story')
  r.tally.serves = 1
  closeNight(s, r, false)
  assert.match(line(), /마름모/)
  r.tally.returns = 1
  r.stitches.roads[0] = { up: true, id: 'wind', bonus: false }
  r.stage = 2
  r.newStage()
  r.pos = r.map.cols
  const before = JSON.stringify(r)
  closeNight(s, r, false)
  assert.match(line(), /명부/)
  assert.equal(JSON.stringify(r), before)
  r.stage = 1
  assert.equal(line(), 'story')
  r.stage = 0
  assert.match(line(), /엽전/)
  const snapshot = JSON.stringify(s.book.last)
  r.stitches.roads[0].bonus = true
  rememberBall(s, r)
  for (const k of ['daily', 'demo']) {
    r[k] = true
    closeNight(s, r, true)
    assert.equal(line(), 'story')
    r[k] = false
  }
  assert.equal(JSON.stringify(s.book.last), snapshot)
  r.tally.feasts = 1
  r.stage = 5
  closeNight(s, r, true)
  assert.match(line(), /흑범/)
  r.stage = 0
  assert.match(line(), /단지/)
})

test('locking either alley cannot change a single mural, stair or floor already visible at the fork', () => {
  for (const stage of stages)
    for (let seed = 1; seed <= 12; seed++) {
      const view = (up) => {
        const blocks = routes(seed, stage, up),
          w = { stage, blocks, belt: { edition: 7, winding: true } }
        const at = blocks[alleyOf(blocks)].at
        const { panels, floors } = scenery(w)
        const clip = Math.round(at * ZOOM) + W + 14
        const sky = Math.round(at * ZOOM * PARALLAX) + W + 14
        for (let i = 1; i < panels.length; i++)
          assert.equal(panels[i - 1].x + panels[i - 1].width, panels[i].x)
        assert.ok(floors.every((q, i) => !i || q.x > floors[i - 1].x))
        return {
          panels: panels.filter((q) => q.x < sky),
          floors: floors.filter((q) => q.x < clip),
          steps: crossings(w).filter((q) => q.start < clip),
        }
      }
      assert.deepEqual(view(true), view(null))
      assert.deepEqual(view(false), view(null))
    }
})

test('the street pays one early one-up a night, then every 3,000,000 on a credit, and honours an old posted threshold', () => {
  const r = new Run({ seed: 18, char: 'sori', arcade: true, gate: 2 })
  const lives = r.lives
  assert.equal(r.extendAt, ONE_UP)
  r.addScore(ONE_UP - 1)
  assert.equal(r.lives, lives)
  r.addScore(1)
  assert.equal(r.lives, lives + 1)
  assert.equal(r.extendAt, 3000000)
  r.addScore(3000000 - ONE_UP - 1)
  assert.equal(r.lives, lives + 1)
  r.addScore(1)
  assert.equal(r.lives, lives + 2)
  assert.equal(r.extendAt, 6000000)
  // spent for the night: a CONTINUE does not hand the early one back
  r.continueRun()
  assert.equal(r.extendAt, 3000000)
  const again = r.lives
  r.addScore(ONE_UP)
  assert.equal(r.lives, again)
  // a first credit that ended before it leaves it for the next one
  const late = new Run({ seed: 18, arcade: true })
  late.addScore(ONE_UP - 1)
  late.continueRun()
  assert.equal(late.extendAt, ONE_UP)
  // the MVP STAR brings each of them closer
  const star = new Run({ seed: 18, arcade: true })
  star.addRelic('star')
  assert.equal(star.extendAt, ONE_UP * 0.75)
  star.addScore(ONE_UP * 0.75)
  assert.equal(star.extendAt, 2250000)
  // taken late in a credit it never pushes the next one back: a step already passed pays at once
  for (const [points, at, paid] of [
    [1200000, 2250000, 1],
    [2400000, 2250000, 2],
    [3500000, 4500000, 2],
    [5000000, 4500000, 3],
  ]) {
    const hot = new Run({ seed: 18, arcade: true })
    hot.addScore(points)
    const posted = hot.extendAt
    hot.addRelic('star')
    assert.equal(hot.extendAt, at)
    assert.ok(hot.extendAt <= posted)
    hot.addScore(1)
    assert.equal(hot.extends, paid)
    assert.ok(hot.extendAt > hot.extScore)
  }
  // a 7.0 save posted its first one-up at 100,000: it still pays there, as the night's early one
  const v7 = Run.fromJSON({
    ...JSON.parse(JSON.stringify(new Run({ seed: 18, arcade: true }))),
    extendAt: 100000,
  })
  const had = v7.lives
  v7.addScore(100000)
  assert.equal(v7.lives, had + 1)
  assert.equal(v7.extendAt, 3000000)
  // the route map keeps its early one
  assert.equal(new Run({ seed: 18 }).extendAt, 100000)
  // a suspend from before the ball (no stitches) keeps the old 1,800,000 step
  const v6 = JSON.parse(JSON.stringify(r))
  delete v6.stitches
  v6.extScore = 0
  v6.extendAt = 2200000
  const old = Run.fromJSON(v6)
  old.addScore(2200000)
  assert.equal(old.extends, 1)
  assert.equal(old.extendAt, 3600000)
  old.newStage()
  old.addScore(1400000)
  assert.equal(old.extends, 2)
  assert.equal(old.extendAt, 6000000)
})

test('a top-up on the street costs more each time on one credit, and a CONTINUE starts the toll over', () => {
  const run = new Run({ seed: 18, arcade: true })
  const w = new StreetWorld(run)
  const buy = () => {
    w.player.hp = 30
    const fee = run.toll
    run.coins = fee
    w.spendCoins()
    assert.equal(run.coins, 0)
    assert.equal(w.player.hp, 42)
    return fee
  }
  assert.deepEqual([buy(), buy(), buy()], [TOLL.first, TOLL.first + TOLL.step, TOLL.first + 2 * TOLL.step])
  // and says what it took
  assert.ok(w.fx.some((f) => f.text === 'COIN -' + (TOLL.first + 2 * TOLL.step)))
  // one coin short buys nothing
  w.player.hp = 30
  run.coins = run.toll - 1
  w.spendCoins()
  assert.equal(w.player.hp, 30)
  // a suspended night keeps its price
  assert.equal(Run.fromJSON(JSON.parse(JSON.stringify(run))).toll, run.toll)
  // the climb stops: coins are always worth picking up
  for (let i = 0; i < 20; i++) buy()
  assert.equal(run.toll, TOLL.top)
  run.continueRun()
  assert.equal(run.toll, TOLL.first)
  // INFLATION, from GATE 2
  assert.equal(new Run({ seed: 18, arcade: true, gate: 2 }).toll, TOLL.first * 1.25)
})
