// Exercise the shipped file itself with a real origin, storage, keyboard and touchscreen.
// Step the normal 60 Hz clock explicitly so even the midpoint of a wipe is reproducible.
import { ZOOM } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { makeStreet } from '../src/sim/street.js'
import { playCounterDrill } from './lib/counter-browser.mjs'
import { playPad } from './lib/pad-browser.mjs'
import { playRelay } from './lib/relay.mjs'
import { playRunEnd } from './lib/runend.mjs'
import { playBatControls, playReturnDrill } from './lib/bat-controls.mjs'
import { launchBrowser } from './browser.mjs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const html = fileURLToPath(new URL('../release/GhostSlugger.html', import.meta.url))
const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const url = 'http://localhost:9837/'
  await page.route(url, (r) => r.fulfill({ path: html, contentType: 'text/html' }))
  const start = async (resume = false) => {
    if (resume) await page.reload()
    else await page.goto(url)
    await page.waitForFunction(() => window.__game?.scene && window.__game.ready !== false)
    await page.evaluate((resume) => {
      const g = window.__game
      const tick = g.step.bind(g)
      g.step = () => {}
      window.tick = (n) => {
        for (let i = 0; i < n; i++) tick()
      }
      window.show = (s) => {
        g.trans = null
        g.swap(s)
      }
      if (resume) {
        window.__gs.flow.resumeRun(g)
        window.tick(30)
      }
    }, resume)
  }
  const tick = async (n = 1) => page.evaluate((n) => window.tick(n), n)
  const press = async (key = 'z') => {
    await page.keyboard.press(key)
    await tick()
  }
  const snapshot = async () =>
    page.evaluate(() => {
      const g = window.__game,
        s = g.scene,
        r = s.run
      g.draw()
      return [s.constructor.name, r.stage, r.hp, r.relics.length, g.save.clears, r.lastPitch || null]
    })
  await start()
  const attract = await page.evaluate(() => {
    const g = window.__game
    const { Title } = window.__gs.scenes
    const title = new Title()
    window.show(title)
    title.f = 598
    const before = JSON.stringify(g.save)
    window.tick(5)
    const fight = title.demo
    for (let i = 0; i < 108; i++) {
      window.tick(6)
      g.draw()
    }
    return [
      title.beat,
      !!fight.run.arcade,
      !!fight.w.belt,
      fight.run.charms.filter((c) => c.id.endsWith('_bat')).length,
      fight.w.stats.damage > 0,
      JSON.stringify(g.save) === before,
    ]
  })
  assert.deepEqual(attract, ['demo', true, true, 1, true, true])
  await press()
  assert.equal(await page.evaluate(() => window.__game.scene.mode), 'menu')
  assert.deepEqual(errors, [])
  console.log('PASS  The idle title plays a street battle without affecting player progress')
  const moveNames = await page.evaluate(() => {
    const game = { input: {}, touchMode: true }
    const sample = new window.__gs.scenes.Title()
    const cue = (char, player) => {
      sample.demoNote = null
      sample.demo = { run: { char }, w: { player } }
      sample.demoCue(game)
      return sample.demoNote.text
    }
    return ['danbi', 'taejin', 'sori', 'gangsoe'].map((char) => [
      cue(char, { st: 'atk', atk: { drive: true } }),
      cue(char, { st: 'special', twin: false }),
      cue(char, { st: 'special', twin: true }),
      cue(char, { st: 'atk', atk: { rise: true, weave: 'pivot', label: '뒤집기' } }),
    ])
  })
  assert.deepEqual(
    moveNames,
    [
      ['혜성구', '백호', '쌍호출격'],
      ['분신타', '도깨비불', '귀화십자'],
      ['댕기치기', '강강술래', '대강강술래'],
      ['황소몰이', '발구름', '산울림'],
    ].map(([drive, basic, great]) => [
      'HOLD ATK   ' + drive,
      'SP   ' + basic,
      'SP   ' + great,
      'ATK ▶ DODGE ▶ ATK   뒤집기',
    ])
  )
  console.log('PASS  Attract prompts distinguish all four power swings, spell tiers and dodge follow-ups')
  await start()
  // An old suspend slot must continue along its own route. A returning player meets the combo
  // lessons one at a time: a lesson shown is banked when the run ends, the next run starts on the
  // one after it, and DAILY teaches none (sim/teach.js).
  const returning = await page.evaluate(() => {
    const { Run, scenes, flow } = window.__gs
    const g = window.__game
    const old = new Run({ seed: 37, stage: 3 }).toJSON()
    delete old.arcade
    g.suspend(old, { s: 'map' })
    window.show(new scenes.Title({ menu: true }))
    g.draw()
    const hint = g.scene.menu.items[0].sub
    flow.resumeRun(g)
    window.tick(32)
    const scene = g.scene.constructor.name
    g.save.runs = 12
    g.save.totals.homers = 71
    const lessons = []
    // a street known to go quiet: about one in ten sends the coin runner here, and the line about
    // chasing it takes the strip before the lesson has been up long enough to count
    const random = Math.random
    for (const daily of [true, false, false]) {
      Math.random = () => 0.5
      flow.newRun(g, { daily, char: 'danbi' })
      Math.random = random
      const r = g.trans.to.run
      // the street's READY hold is its own test (tests/hud.test.mjs)
      const fight = new scenes.Fight(r, r.map.nodes[0], { ready: false })
      window.show(fight)
      const w = fight.w
      w.enterBlock(1)
      // the wave is down and the sign has gone: the quiet a lesson waits for
      w.enemies.length = 0
      w.queue.length = 0
      w.belt.receipt = null
      // a drawn street may open block 1 on a set piece; its objective would hold the strip
      w.trial = null
      // the tip plate is chosen as the frame is drawn, and a lesson counts once it has been up
      // TEACH.read seconds; the strip may hide it for a moment on the way
      let plate = false
      for (let i = 0; i < 240; i++) {
        // keep the street empty: a drawn block can send a squad whose wind-ups hold the strip
        w.enemies.length = 0
        window.tick(1)
        g.draw()
        plate ||= !!w.tipBox
      }
      lessons.push([!!r.arcade, !!r.rookie, !!r.prologue, r.lessons[0] ?? null, plate])
      if (!daily) flow.finalize(g, r, false)
    }
    localStorage.clear()
    return [hint, scene, lessons]
  })
  assert.match(returning[0], /STAGE 4.*GAME START/)
  assert.equal(returning[1], 'MapScene')
  assert.deepEqual(returning[2], [
    [true, false, false, null, false],
    [true, false, false, 'launch', true],
    [true, false, false, 'chase', true],
  ])
  console.log('PASS  A previous map run resumes, and a returning player gets one combo lesson after another')
  await start()
  const rear = await page.evaluate((zoom) => {
    const { Run, scenes } = window.__gs
    const g = window.__game
    const ctx = document.getElementById('c').getContext('2d')
    const draw = ctx.drawImage
    const readings = []
    try {
      for (const [stage, type] of [
        [1, 'oksajang'],
        [3, 'baengnang'],
        [4, 'geumgang'],
      ]) {
        const r = new Run({ seed: 47, stage, arcade: true, settings: g.settings })
        const fight = new scenes.Fight(r, r.map.nodes[0])
        window.show(fight)
        window.tick(105)
        const w = fight.w
        w.enemies = []
        const e = w.spawn({ type, elite: true, bounty: true, side: 'R' })
        e.st = 'move'
        e.x = w.cam.x + 78
        e.y = w.floor[0]
        e.z = 0
        e.bob = 0
        w.sx = w.sy = 0
        w.banner = null
        // Read the actual transformed feet and head of the drawn frame.
        const feetX = Math.round((e.x - w.cam.x) * zoom)
        const feetY = Math.round((e.y - w.cam.y) * zoom)
        for (const frame of e.def.sprite) {
          e.frame = frame
          let top = Infinity
          ctx.drawImage = function (...a) {
            if (a.length === 9 && a[6] < -72) {
              const m = this.getTransform()
              if (m.e === feetX && m.f === feetY) top = Math.min(top, m.f + m.d * a[6])
            }
            return draw.apply(this, a)
          }
          g.draw()
          readings.push([type, frame, top])
        }
      }
    } finally {
      ctx.drawImage = draw
    }
    return readings
  }, ZOOM)
  assert.equal(rear.length, 12)
  for (const [type, frame, top] of rear) assert.ok(top >= 32 && top < 80, type + ' ' + frame + ' top ' + top)
  console.log('PASS  All three mid-bosses stay below the top bar in every back-row stance')
  // Run through every street entrance without leaking the test world onto window.
  // A global named w would conceal a missing argument in a renderer.
  const streets = await page.evaluate(() => {
    const { Run, scenes, Bot } = window.__gs
    const g = window.__game
    let blocks = 0,
      pitches = 0,
      openers = 0
    for (let stage = 0; stage < 6; stage++)
      for (let index = 0; ; index++) {
        const r = new Run({ seed: 37, stage, arcade: true, settings: g.settings })
        const scene = new scenes.Fight(r, r.map.nodes[0])
        window.show(scene)
        const arena = scene.w
        const block = arena.blocks[index]
        if (index) {
          arena.cam.x = block.at
          arena.left = block.at + 22
          arena.right = arena.roomR - 22
          arena.player.x = block.at + 78
          arena.props.length = arena.items.length = 0
          arena.enterBlock(index)
        }
        const boss = arena.arena
        if (!boss) scene.bot = new Bot('average', 136)
        arena.player.inv = boss ? 20 : 2
        // In the market, the first knife thrower now arrives in pack
        // four. The old ten-second sample ended before he even spawned.
        const fish = block.waves[0].list.some((q) => q.type === 'mackerel')
        const frames = boss ? 540 : block.opener ? 1200 : fish ? 300 : index ? 160 : 600
        let seen = false
        for (let i = 0; i < frames; i += 9) {
          window.tick(9)
          if (arena.boss?.mv?.signature) seen = true
          if (arena.shots.some((shot) => shot.kind === 'knife')) pitches++
          g.draw()
        }
        if (seen) openers++
        else blocks++
        if (boss) break
      }
    return { blocks, openers, pitches }
  })
  // Seed 37 draws its own street: count the blocks it draws.
  const drawn = [0, 1, 2, 3, 4, 5].reduce(
    (n, stage) =>
      n + makeStreet(new Run({ seed: 37, stage, arcade: true })).filter((b) => b.kind !== 'boss').length,
    0
  )
  assert.equal(streets.blocks, drawn)
  assert.equal(streets.openers, 6)
  assert.ok(streets.pitches > 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS  All street entrances, thrown knives and six full boss openers render from the shipped file'
  )
  await start()
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 7 })
    window.show(new scenes.MapScene(r))
    window.__game.go(new scenes.Reward(r, { kind: 'boss' }))
  })
  await tick(18)
  await press()
  await tick(9)
  await press()
  await tick(30)
  assert.deepEqual((await snapshot()).slice(0, 4), ['Reward', 0, 100, 0])
  await press()
  for (let i = 0; i < 8; i++) await press()
  await tick(24)
  const stage = await snapshot()
  assert.equal(stage[1], 1)
  assert.equal(stage[3], 1)
  console.log('PASS  One boss reward and one stage change through repeated ATTACK')

  // A combat combo runs over CLEAR and into the first choice. Neither the
  // reward, a reroll, the route nor a purchase should be decided by mashing.
  const openChoices = async (kind) =>
    page.evaluate((kind) => {
      const { Run, scenes } = window.__gs
      const r = new Run({ seed: 11 })
      r.coins = 999
      window.show(new scenes.MapScene(r))
      const next = kind === 'Reward' ? new scenes.Reward(r, { kind: 'fight' }) : new scenes[kind](r)
      window.__game.go(next)
    }, kind)
  const mash = async (key) => {
    for (let i = 0; i < 9; i++) {
      await page.keyboard.down(key)
      await tick(4)
      await page.keyboard.up(key)
      await tick(8)
    }
  }
  const choiceState = () =>
    page.evaluate(() => {
      const { scene, trans } = window.__game
      return [scene.constructor.name, !!trans, scene.run?.coins, scene.run?.rerolls, scene.run?.charms.length]
    })
  for (const [scene, key] of [
    ['Reward', 'z'],
    ['Reward', 'v'],
    ['MapScene', 'z'],
    ['Shop', 'z'],
  ]) {
    await openChoices(scene)
    await mash(key)
    assert.deepEqual(await choiceState(), [scene, false, 999, 1, 0], scene + ' consumed repeated ' + key)
    await tick(8)
    await press(key)
    const [, moving, money, rerolls] = await choiceState()
    if (scene === 'Shop') assert.ok(money < 999)
    else if (key === 'v') assert.equal(rerolls, 0)
    else assert.equal(moving, true)
    await tick(30)
  }
  console.log('PASS  Combat taps across a wipe cannot pick, reroll, travel or buy until the buttons settle')

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 9 })
    r.eliteWins = 1
    window.show(new scenes.Reward(r, { kind: 'elite' }))
    window.tick(32)
  })
  const hand = () =>
    page.evaluate(() => {
      const s = window.__game.scene
      return [s.step, s.run.rerolls, s.cards, s.run.charms]
    })
  const originalHand = await hand()
  await press('v')
  const reroll = await hand()
  assert.ok(reroll[2].some((c) => !originalHand[2].some((old) => old.id === c.id)))
  assert.equal(reroll[1], 0)
  await start(true)
  assert.deepEqual(await hand(), reroll)
  await tick(30)
  await press()
  const second = await hand()
  assert.equal(second[0], 'relic')
  assert.equal(second[3].length, 1)
  await start(true)
  assert.deepEqual(await hand(), second)
  await tick(30)
  await press()
  await tick(30)
  assert.equal((await snapshot())[3], 1)
  console.log('PASS  Reload preserves rerolls, the hand, a claimed charm and the treasure phase')

  // Rewritten (round 4): LAST PITCH comes before the STAGE 6 tally, a press always swings, there
  // is no assisted ball, and three strikes is a STRIKE OUT that still ends in the ending.
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 4, stage: 5, char: 'taejin', color: 'red' })
    r.hp = 1
    const tally = new scenes.StageClear(r, { stats: { noHit: false }, time: 30 }).tally
    window.show(new scenes.LastPitch(r, tally))
    window.tick(130)
  })
  await press('Escape')
  await tick(100)
  assert.deepEqual(await page.evaluate(() => [window.__game.scene.paused, window.__game.scene.t]), [
    true,
    130,
  ])
  await press('Escape')
  await press() // the ball has only just left the moon
  await tick()
  assert.equal(await page.evaluate(() => window.__game.scene.why), 'EARLY')
  assert.equal(await page.evaluate(() => window.__game.scene.run.strikes), 1)
  await start(true) // even before the umpire's call
  assert.deepEqual(await snapshot(), ['LastPitch', 5, 1, 0, 0, null])
  assert.equal(await page.evaluate(() => window.__game.scene.strikes), 1, 'a reload keeps the count')
  await tick(400) // two more go by
  assert.equal(await page.evaluate(() => window.__game.scene.res), 'out')
  await tick(200)
  assert.deepEqual(await snapshot(), ['StageClear', 5, 1, 0, 0, 'out'])
  assert.equal(await page.evaluate(() => window.__game.scene.tally.pitch.res), 'out')
  await start(true) // a reload in the tally neither replays the at-bat nor pays twice
  assert.deepEqual(await snapshot(), ['StageClear', 5, 1, 0, 0, 'out'])
  await tick(220)
  await press()
  await tick(32)
  assert.deepEqual(await snapshot(), ['Ending', 5, 1, 0, 1, 'out'])
  assert.equal(await page.evaluate(() => localStorage.getItem('ghost-slugger.v3.run')), null)
  console.log('PASS  1 HP at the last bell, reload at the plate, STRIKE OUT, tally, one clear')

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    window.show(new scenes.LastPitch(new Run({ seed: 1, stage: 5 })))
    window.tick(126)
  })
  await page.keyboard.down('z') // CHARGE as the ball leaves the moon
  await tick(53)
  await page.keyboard.up('z') // let go on the ball
  await tick(240)
  assert.deepEqual(await snapshot(), ['Ending', 5, 100, 0, 2, 'sweet'])
  assert.equal(await page.evaluate(() => window.__game.scene.run.score), 100000)
  assert.equal(await page.evaluate(() => window.__game.scene.run.homers), 1)
  console.log('PASS  SWEET SPOT with a real held key: 100,000 through the score, one clear')

  // The on-screen pad is DOM input over the actual fight, including taps shorter than one tick.
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 7 })
    window.show(new scenes.Fight(r, r.choices()[0]))
    window.tick(78)
    window.__game.touchMode = true
    window.__game.updatePad()
  })
  // On a phone the picture runs under the two sides by at most 40 and 56 px, below the HUD and never
  // under II, and the street comes close up; on anything bigger nothing touches it.
  for (const [width, height, phone] of [
    [844, 390, true],
    [915, 412, true],
    [667, 375, true],
    [568, 320, true],
    [640, 265, true],
    [740, 304, true],
    [1024, 768, false],
    [1366, 1024, false],
    [1170, 532, false],
    [1024, 600, true],
    [1080, 500, true],
    [960, 540, true], // (the size the rest of this file taps at)
  ]) {
    await page.setViewportSize({ width, height })
    const failures = await page.evaluate(async (phone) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const rect = (q) => document.querySelector(q).getBoundingClientRect()
      const c = rect('#c')
      const bad = []
      const lumps = []
      const overlap = (u, v) => u.left < v.right && u.top < v.bottom && v.left < u.right && v.top < u.bottom
      const g = window.__game
      if (g.phone !== phone || g.scene.up(g) !== phone) bad.push('phone')
      const under = (id, d) =>
        phone &&
        id !== '.pause' &&
        d.top > c.top + (64 * c.height) / 270 &&
        (id === '.base' ? d.right <= c.left + 41 : d.left >= c.right - 57)
      for (const id of ['.b-a', '.b-b', '.b-c', '.b-d', '.pause', '.base']) {
        const d = rect('#pad ' + id)
        if (
          (overlap(c, d) && !under(id, d)) ||
          lumps.some((a) => overlap(d, a)) ||
          d.left < 0 ||
          d.top < 0 ||
          d.bottom > innerHeight ||
          d.right > innerWidth ||
          Math.min(d.width, d.height) < 44
        )
          bad.push(id)
        lumps.push(d)
      }
      return bad
    }, phone)
    assert.deepEqual(failures, [], 'virtual controls ' + width + 'x' + height)
  }
  console.log(
    'PASS  Twelve phone and tablet sizes, every button at least 44 px and clear of the HUD and the fight'
  )
  await page.locator('#pad .b-a').tap({ timeout: 4000 })
  await tick(2)
  assert.equal(await page.evaluate(() => window.__game.scene.w.player.st), 'atk')
  await page.locator('#pad .pause').tap({ timeout: 4000 })
  await tick(1)
  assert.equal(await page.evaluate(() => window.__game.scene.paused), true)
  console.log('PASS  Touch ATTACK and PAUSE in the live fight')

  // Reload while the boss award is being counted, then once more after the payout.
  const settle = async (stage) =>
    page.evaluate((stage) => {
      const g = window.__game
      const { Run, flow } = window.__gs
      const run = stage === 0 ? new Run({ seed: 7 }) : g.scene.run
      run.stage = stage
      run.hp = 1
      flow.roomCleared(g, { run, node: { kind: 'boss' }, w: { stats: { noHit: false }, time: 45 } })
      window.tick(38)
      g.draw()
      return g.scene.tally
    }, stage)
  const first = await settle(0)
  assert.equal(first.unlock, true)
  assert.equal(await page.evaluate(() => window.__game.save.colors['taejin.red']), 1)
  await start(true)
  assert.deepEqual(await page.evaluate(() => window.__game.scene.tally), first)
  assert.deepEqual((await snapshot()).slice(0, 3), ['StageClear', 0, 1])
  await tick(210)
  const payout = () =>
    page.evaluate(() => {
      const g = window.__game,
        r = g.scene.run
      return [g.save.totals.bosses, r.bossTimes.length, r.score, r.hp]
    })
  assert.deepEqual(await payout(), [1, 1, first.total, 26])
  await start(true)
  assert.equal((await snapshot())[0], 'Reward')
  assert.deepEqual(await payout(), [1, 1, first.total, 26])
  assert.equal((await settle(1)).unlock, false)
  assert.equal((await settle(0)).unlock, false)
  console.log('PASS  Mid-tally resume, one boss bonus, one heal and a single first-boss colour unlock notice')

  // A credit belongs to the run until the final profile tally. Cover both a
  // continuous session and one that is reloaded immediately after inserting it.
  for (const resume of [false, true]) {
    const previous = await page.evaluate(() => {
      const g = window.__game
      const { Run, scenes } = window.__gs
      const r = new Run({ seed: 3 })
      const f = new scenes.Fight(r, r.choices()[0])
      r.lives = r.hp = 0
      window.show(new scenes.Continue(f))
      window.tick(40)
      return g.save.totals.continues
    })
    await press()
    await tick(3)
    if (resume) await start(true)
    const record = await page.evaluate(() => {
      const g = window.__game,
        r = g.scene.run
      const result = [g.scene.constructor.name, r.continues, r.hp, g.scene.w.player.hp]
      window.__gs.flow.finalize(g, r, false)
      window.__gs.flow.finalize(g, r, false)
      return [...result, g.save.totals.continues]
    })
    assert.deepEqual(record, ['Fight', 1, 100, 100, previous + 1])
  }
  console.log('PASS  CONTINUE restores full HP and records one credit, with and without reload')

  // Rewritten (round 4): the tips are for a new save only, and the tip and the hazard plate take
  // turns: the plate names the area first, the CHARGE tip follows once it is gone.
  const hints = await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const g = window.__game
    const out = []
    for (const rookie of [true, false]) {
      const r = new Run({ seed: 7 })
      r.rookie = rookie
      window.show(new scenes.Fight(r, r.choices()[0]))
      window.tick(84)
      g.draw()
      const w = g.scene.w
      const during = w.tipBox?.y0 ?? null
      window.tick(150)
      g.draw()
      out.push(w.gim?.kind, during, w.tipBox?.y0 ?? null)
    }
    return out
  })
  assert.deepEqual(hints.slice(0, 2), ['stove', null])
  assert.equal(typeof hints[2], 'number')
  assert.deepEqual(hints.slice(3), ['stove', null, null])
  console.log('PASS  The CHARGE tip waits for the stove plate, and only a new save gets it')

  await press('Escape')
  const status = async () =>
    page.evaluate(() => {
      const g = window.__game
      g.draw()
      const s = g.scene
      return [s.paused, s.help?.page ?? -1, s.w.frames, s.w.player.hp]
    })
  const [, , frame, hp] = await status()
  for (let i = 0; i < 2; i++) {
    await press('ArrowDown')
    await tick(2)
  }
  await press()
  await tick(35)
  assert.deepEqual(await status(), [true, 0, frame, hp])
  // past the three basics pages to the first combo drill: RIGHT twice, then a tap on the ▶ margin
  // (touch has no RIGHT on these pages)
  for (let i = 0; i < 2; i++) {
    await press('ArrowRight')
    await tick(10)
  }
  assert.deepEqual(await status(), [true, 2, frame, hp])
  const helpBox = await page.locator('#c').boundingBox()
  await page.touchscreen.tap(
    helpBox.x + (helpBox.width * 470) / 480,
    helpBox.y + (helpBox.height * 128) / 270
  )
  await tick(10)
  assert.deepEqual(await status(), [true, 3, frame, hp])
  await press('ArrowDown')
  await tick(147)
  assert.equal(await page.evaluate(() => window.__game.scene.help.drill.index), 1)
  // PRACTICE on the replay runs the same combat clock in a separate
  // world. JUMP is a vault here and must not turn into menu Back.
  await press('v')
  const progress = async (n) =>
    page.evaluate((n) => {
      const g = window.__game,
        d = g.scene.help.drill
      for (let j = 0; j < 100 && d.n < n && !d.retry; j++) window.tick(1)
      g.draw()
      return [d.practising, d.n, d.ok]
    }, n)
  for (const [n, key] of ['z', 'x', 'z', 'z'].entries()) {
    if (n === 3) await page.keyboard.down('ArrowLeft')
    await press(key)
    if (n === 3) await page.keyboard.up('ArrowLeft')
    assert.deepEqual(await progress(n + 1), [true, n + 1, n === 3])
  }
  assert.deepEqual(await status(), [true, 3, frame, hp])
  await press('Escape')
  await tick(11)
  assert.deepEqual(await progress(0), [false, 0, false])
  const openDemo = await page.locator('#c').boundingBox()
  // Touch the leftmost syllable and the far right of the practice
  // button. The page arrows have independent hit boxes on either side.
  const lessonTap = async (x, y) => {
    await page.touchscreen.tap(
      openDemo.x + (openDemo.width * x) / 480,
      openDemo.y + (openDemo.height * y) / 270
    )
    await tick(2)
  }
  for (const n of [3, 1]) {
    await lessonTap(36, 56 + n * 30)
    assert.deepEqual(await status(), [true, 3, frame, hp])
    assert.equal(await page.evaluate(() => window.__game.scene.help.drill.index), n)
  }
  await lessonTap(437, 52)
  assert.deepEqual(await progress(0), [true, 0, false])
  await page.locator('#pad .b-a').tap({ timeout: 4000 })
  await tick(2)
  assert.deepEqual(await progress(1), [true, 1, false])
  await page.locator('#pad .b-b').tap({ timeout: 4000 })
  await tick(2)
  assert.deepEqual(await progress(2), [true, 2, false])
  await page.locator('#pad .pause').tap({ timeout: 4000 })
  await tick(16)
  assert.deepEqual(await progress(0), [false, 0, false])
  console.log(
    'PASS  Keyboard and touch practice run in isolation, jump across a target and return to the paused fight'
  )
  assert.deepEqual(await status(), [true, 3, frame, hp])
  await press()
  await tick(10)
  assert.deepEqual(await status(), [true, 4, frame, hp])
  for (const [x, pageIndex] of [
    [38, 3],
    [890, 4],
    [923, 5],
    [923, 6],
  ]) {
    // a tap on the page itself names nothing, so it does nothing: only the margins turn it
    const [, at] = await status()
    await page.touchscreen.tap(480, 270)
    await tick(10)
    assert.deepEqual(await status(), [true, at, frame, hp])
    await page.touchscreen.tap(x, 270)
    await tick(10)
    assert.deepEqual(await status(), [true, pageIndex, frame, hp])
    if (pageIndex === 5) {
      await playCounterDrill(page, { lessonTap, press, tick })
      assert.deepEqual(await status(), [true, pageIndex, frame, hp])
      console.log(
        'PASS  Six real boss openings, touch retry, keyboard counters and return to an untouched fight'
      )
    }
  }
  const book = await page.evaluate(() => JSON.stringify(window.__game.save.book))
  for (const touch of [true, false]) {
    if (touch) await lessonTap(426, 46)
    else await press('v')
    await tick(2)
    assert.deepEqual(await status(), [true, 6, frame, hp])
    await playReturnDrill(page, touch, book)
    if (touch) await page.locator('#pad .pause').tap({ timeout: 4000 })
    else await press('Escape')
    await tick(18)
    assert.deepEqual(await status(), [true, 6, frame, hp])
    assert.equal(await page.evaluate(() => window.__game.scene.help.wantsPad()), false)
  }
  await lessonTap(240, 135)
  await tick(8)
  assert.deepEqual(await status(), [true, 6, frame, hp])
  // a printed label is a button: GOT IT leaves
  const tapKey = async (b) => {
    const [x, y, w, h] = await page.evaluate((b) => {
      const g = window.__game
      g.draw()
      return g.taps.find((k) => k.b === b).box
    }, b)
    await lessonTap(x + w / 2, y + h / 2)
  }
  await tapKey('ok')
  await tick(8)
  assert.deepEqual(await status(), [true, -1, frame, hp])
  console.log(
    'PASS  Keyboard and two-finger touch miss a low pitch, correct the row and bank both hooks in practice'
  )
  await press('Escape')
  await tick(3)
  const resumed = await status()
  assert.equal(resumed[0], false)
  assert.ok(resumed[2] > frame)
  assert.deepEqual(errors, [])
  console.log('PASS  Pause help opens all seven pages with keys and touch, then resumes the same fight')

  // Every BACK on a menu screen, by touch, and the two labels that must not end a thing at once.
  for (const [name, o] of [
    ['Select', {}],
    ['Select', { daily: true }],
    ['Dojo'],
    ['Records', 1],
    ['HowTo', {}],
    ['Options', null],
  ]) {
    await page.evaluate(
      ([name, o]) => {
        window.show(new window.__gs.scenes[name](o))
        window.tick(40)
      },
      [name, o]
    )
    await tapKey('back')
    await tick(30)
    assert.equal(await page.evaluate(() => window.__game.scene.constructor.name), 'Title', name + ' BACK')
  }
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const run = new Run({ seed: 7 })
    const fight = new scenes.Fight(run, run.choices()[0])
    run.hp = run.lives = 0
    window.show(new scenes.Continue(fight))
    window.tick(40)
  })
  const on = () => page.evaluate(() => window.__game.scene.constructor.name)
  await tapKey('back')
  await tapKey('back')
  await tick(40)
  assert.equal(await on(), 'Continue', 'GIVE UP asks first, and a double tap is one tap')
  await tapKey('back')
  await tick(30)
  assert.equal(await on(), 'GameOver')
  await page.evaluate(() => {
    const row = { score: 1234567, stage: 2, char: 'danbi', cc: false, gate: 0 }
    window.show(new window.__gs.scenes.NameEntry(row))
    window.tick(20)
  })
  const initials = () => page.evaluate(() => [window.__game.scene.pos, window.__game.scene.done])
  for (const expected of [
    [1, false],
    [2, false],
    [3, true],
  ]) {
    await tapKey('ok')
    assert.deepEqual(await initials(), expected, 'NEXT, NEXT, END')
  }
  // LAST PITCH stopped by II: RESUME is a key, and the picture round it is not
  await page.evaluate(() => {
    window.show(new window.__gs.scenes.LastPitch(new window.__gs.Run({ seed: 7, stage: 5 })))
    window.tick(30)
    window.__game.scene.pauseNow(window.__game)
    window.tick(2)
    window.__game.updatePad()
  })
  const paused = () => page.evaluate(() => window.__game.scene.paused)
  await lessonTap(100, 100)
  await tick(2)
  assert.equal(await paused(), true)
  await tapKey('ok')
  await tick(2)
  assert.equal(await paused(), false, 'RESUME')
  await page.evaluate(() => window.__game.updatePad())
  assert.ok(await page.locator('#pad .b-a').isVisible(), 'and ATK is back')
  assert.deepEqual(errors, [])
  console.log(
    'PASS  Touch: BACK on six menu screens, GIVE UP asks twice, one initial at a time, LAST PITCH resumes'
  )

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 7 })
    r.coins = 999
    window.show(new scenes.Shop(r))
    window.tick(20)
  })
  const shop = () =>
    page.evaluate(() => {
      const g = window.__game,
        s = g.scene
      g.draw()
      return [s.sel, s.run.coins, s.rects, s.items.map((i) => !!i.sold), s.items.map((i) => i.cost)]
    })
  const click = async (x, y) => {
    const c = await page.locator('#c').boundingBox()
    await page.touchscreen.tap(c.x + (x * c.width) / 480, c.y + (y * c.height) / 270)
    await tick(2)
  }
  const shopStart = await shop()
  assert.equal(shopStart[0], 0)
  assert.deepEqual(shopStart[2][0].slice(1), [32, 112, 166])
  const x = shopStart[2][1][0] + 50
  await click(x, 200)
  const selected = await shop()
  assert.equal(selected[0], 1)
  assert.equal(selected[1], 999)
  await click(x, 33)
  const bought = await shop()
  assert.equal(bought[1], 999 - shopStart[4][1])
  assert.deepEqual(bought[3].slice(0, 3), [false, true, false])
  assert.deepEqual(errors, [])
  console.log('PASS  A price tap selects, and the lifted header buys only the selected card')
  await playBatControls(page)
  assert.deepEqual(errors, [])
  console.log(
    'PASS  Keyboard and touch cover five returns, five stocks, a body slam, and a continuous climb and descent'
  )
  await playRelay(page, { tick, press, click, start })
  assert.deepEqual(errors, [])
  console.log(
    'PASS  Change to Sori at a boss, reload, tag in Gangsoe by touch, then let the next coin expire'
  )
  await playRunEnd(page, { tick, press, start })
  assert.deepEqual(errors, [])
  console.log(
    'PASS  A run and a DAILY RUN are kept side by side, CONTINUE survives a reload, GAME OVER leads to SELECT'
  )
  // The relay left a pending initials entry. Start the pad path at an empty cabinet.
  await page.evaluate(() => localStorage.clear())
  await start()
  await playPad(page)
  assert.deepEqual(errors, [])
  console.log(
    'PASS  Standard gamepad mapping navigates help, dodges, exits and returns three pitches with the stick'
  )
} finally {
  await browser.close()
}
