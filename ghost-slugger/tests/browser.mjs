import { activate, launch, skipStory, setupGrab, verifyGrab } from './capture.mjs'
import { bot } from './sim.mjs'
import { chaseBot } from '../src/chase.js'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const { page, browser, key, snap, errors } = await launch()
const state = () => page.evaluate(() => window.__game.a.page)
const evalA = (fn) => page.evaluate(fn)
try {
  await snap('title')
  await key('ArrowDown')
  await key('Enter')
  await snap('daily-menu')
  await key('Enter')
  assert.equal(await state(), 'story')
  const intro = await evalA(() => {
    const { a, advance } = __game
    for (let i = 0; i < 150 && a.page === 'story'; i++) advance()
    return a.story.index
  })
  await snap('story')
  await key('KeyJ')
  assert.equal(await evalA(() => __game.a.story.index), intro + 1)
  await key('ArrowLeft')
  assert.equal(await evalA(() => __game.a.story.index), intro)
  await key('Enter')
  assert.equal(await evalA(() => __game.a.story.index), intro + 1)
  await skipStory(page, 'KeyK')
  assert.equal(await state(), 'game')
  await page.keyboard.down('KeyD')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(410)
  await page.keyboard.up('KeyD')
  await page.keyboard.up('ArrowRight')
  await key('KeyK')
  await snap('daily')
  assert.ok(await evalA(() => __game.a.run.daily && __game.a.run.players.length === 1))
  assert.ok(await evalA(() => __game.a.run.players.every((p) => p.z > 0 && p.x > 250)))
  await setupGrab(page)
  await key('KeyB')
  await verifyGrab(page)
  await key('Escape')
  assert.equal(await state(), 'pause')
  const time = await evalA(() => __game.a.run.time)
  await page.waitForTimeout(150)
  assert.equal(await evalA(() => __game.a.run.time), time)
  await key('ArrowDown')
  await key('ArrowDown')
  await key('Enter')
  await key('ArrowLeft')
  await snap('options')
  assert.equal(await evalA(() => __game.a.data.music), 4)
  await key('Escape')
  await key('ArrowDown')
  await key('Enter')
  await key('ArrowDown')
  await key('Enter')
  assert.equal(await state(), 'title')
  await page.reload()
  await page.waitForFunction(() => window.__game && __game.a.hot.length)
  assert.equal(await evalA(() => __game.a.data.music), 4)
  await activate(page, 0)
  await snap('setup')
  await activate(page, 2)
  await skipStory(page)
  await snap('intro')
  assert.equal(await state(), 'game')
  await setupGrab(page)
  await key('KeyU')
  // Keep the hold and launch inside one task. A Playwright screenshot can
  // otherwise take longer than the entire lift on a busy machine.
  const throws = await page.evaluate((capture) => {
    const { a, advance, draw } = __game
    const p = a.run.players[0]
    const frame = () => {
      if (!capture) return
      draw()
      return document.querySelector('canvas').toDataURL().split(',')[1]
    }
    for (let i = 0; i < 45 && p.grab?.phase !== 'hold'; i++) advance()
    if (p.grab?.phase !== 'hold') throw Error('KeyU did not lift the enemy')
    const enemy = p.grab.target,
      grab = frame()
    for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code: 'KeyJ' }))
    advance()
    if (!enemy.flying?.thrown) throw Error('KeyJ did not launch the enemy from a hold')
    for (let i = 0; i < 13; i++) advance()
    return { grab, throw: frame() }
  }, !process.env.QA_NO_CAPTURE)
  if (!process.env.QA_NO_CAPTURE)
    for (const [name, png] of Object.entries(throws))
      await fs.writeFile('output/' + name + '.png', Buffer.from(png, 'base64'))
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(760)
  await page.keyboard.down('KeyJ')
  await page.waitForTimeout(630)
  await snap('swing')
  await page.keyboard.up('KeyD')
  await page.keyboard.up('KeyJ')
  await key('Escape')
  assert.equal(await state(), 'pause')
  await page.reload()
  await page.waitForFunction(() => window.__game && __game.a.hot.length)
  // Drive a whole campaign by keyboard events. Skip real time between captured frames.
  await page.evaluate(
    ({ brain, chase, capture }) => {
      const chaseBot = Function('return (' + chase + ')')()
      const bot = Function('chaseBot', 'return (' + brain + ')')(chaseBot)
      const { a, advance, draw } = __game
      const fire = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, cancelable: true }))
      const tap = (code) => {
        fire(code, true)
        fire(code, false)
      }
      const rng = Math.random
      Math.random = () => 1 / 2 ** 32
      tap('Enter')
      tap('Enter')
      if (a.page === 'story') tap('Escape')
      Math.random = rng
      const photos = new Set()
      const save = (name) => {
        if (!capture || photos.has(name)) return
        photos.add(name)
        draw()
        const data = document.querySelector('canvas').toDataURL('image/jpeg', 0.9)
        window.photos[name] = data.split(',')[1]
      }
      window.photos = {}
      let previous = [],
        count = 0,
        scenes = 0,
        finish = 0,
        bikes = 0,
        derby = 0
      const streets = new Set(),
        riskRoutes = new Set(),
        doors = new Set(),
        wardens = new Set(),
        directions = new Set(),
        closing = []
      for (; count < 60000; count++) {
        const g = a.run
        if (a.page === 'result') {
          closing.push('result')
          save('end')
          break
        }
        if (a.page === 'story') {
          if (g.phase === 'won') closing.push(a.story.event)
          for (let i = 0; i < 85 && a.page === 'story'; i++) advance()
          save('chapter-' + ++scenes)
          if (a.page === 'story') tap('Escape')
          if (scenes > 30) throw Error('Stuck in a story transition')
          previous = []
          continue
        }
        if (a.page === 'finale') {
          if (!finish) closing.push('finale')
          if (finish === 48) save('finale')
          if (a.ball.hit) save('last-hit')
          if (finish % 15 === 0) tap('KeyJ')
          if (++finish > 900) throw Error('The last pitch did not finish within 15 s')
          if (a.page === 'finale') advance()
          previous = []
          continue
        }
        if (a.page === 'pick') {
          if (g.stage === 0) save('boon')
          tap('Digit1')
          previous = []
          continue
        }
        if (a.page === 'route') {
          save('route-' + g.stage)
          tap('ArrowRight')
          tap('Enter')
          previous = []
          continue
        }
        if (g.road) riskRoutes.add(g.stage)
        if (g.road?.events.length && g.road.events[0].delay < 0.26) save('danger-' + g.stage)
        if (g.go) {
          streets.add(g.stage + '-' + g.wave)
          if (g.west && g.nav?.x < 0) directions.add('left')
          if (g.nav?.y < 0) directions.add('up')
          if (g.nav?.y > 0) directions.add('down')
          if (g.nav?.x > 0) directions.add('right')
          if (g.stage === 0 && g.wave === 1) save('go')
          if (g.stage === 0 && g.wave === 2) save('exit-left')
        }
        if (g.transit) {
          doors.add(g.stage + '-' + g.wave)
          if (g.stage === 0 && g.transit.t > g.transit.duration * 0.2) save('door-' + g.wave)
        }
        if (g.stage === 0 && g.interior && g.wave === 2 && !g.transit && !g.go) save('indoor')
        if (g.warden?.hp > 0) {
          wardens.add(g.stage)
          if (!g.warden.entry) save('warden-' + (g.stage + 1))
        }
        let i = g.transit ? {} : g.go ? g.nav : bot(g, g.players[0], 2)
        if (g.phase === 'bonus') {
          const b = g.derby
          if (b.kind === 'chase') {
            i = chaseBot(g, g.players[0])
            bikes = Math.max(bikes, b.hits)
            if (b.effects.some((q) => q.kind === 'hit' && q.age > 0.1 && q.age < 0.17)) save('bike-hit')
            if (b.t > 9 && b.drone) save('bike-chase')
          } else {
            i = { attack: b.flight && b.ball.x < 309 && !b.swing }
            derby = Math.max(derby, b.hits)
            if (b.ball?.x < 535 && b.ball.x > 400) save('derby')
          }
        }
        const keys = [
          i.x < 0,
          i.x > 0,
          i.y < 0,
          i.y > 0,
          i.attack || i.pressed,
          i.dodge,
          i.special,
          i.jump,
          i.grab,
        ]
        keys.forEach((on, j) => {
          if (!!on !== !!previous[j])
            fire(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyL', 'KeyI', 'KeyK', 'KeyU'][j], !!on)
        })
        previous = keys
        advance()
        if (g.phase === 'fight' && g.elapsed > 2.37 && g.stage !== 8) save('stage-' + (g.stage + 1))
        if (g.players[0].ult > 0.54 && g.players[0].ult < 0.61) save('tiger')
        if (g.stage === 8 && g.enemies.some((e) => e.mode === 'wind')) save('last-boss')
        if (g.stage === 0 && g.fx.some((e) => e.kind === 'spark') && g.combo >= 3) save('combo')
        if (count % 150 === 0) draw()
      }
      window.campaign = {
        phase: a.run.phase,
        score: a.run.score,
        kills: a.run.kills,
        stage: a.run.stage + 1,
        bonus: a.run.derbyHits,
        frames: count,
        scenes,
        closing,
        manualHit: !!a.ball?.hit && !a.ball.assist,
        finaleFrames: finish,
        transitions: streets.size,
        doors: doors.size,
        wardens: [...wardens],
        directions: [...directions],
        bikes,
        derby,
        risk: [...riskRoutes],
      }
    },
    { brain: bot.toString(), chase: chaseBot.toString(), capture: !process.env.QA_NO_CAPTURE }
  )
  const campaign = await evalA(() => window.campaign)
  console.log(campaign)
  if (!process.env.QA_NO_CAPTURE)
    for (const [k, base64] of Object.entries(await evalA(() => window.photos)))
      await fs.writeFile('output/' + k + '.jpg', Buffer.from(base64, 'base64'))
  assert.equal(campaign.phase, 'won')
  assert.equal(campaign.bonus, 10)
  assert.equal(campaign.bikes, 5)
  assert.equal(campaign.derby, 5)
  assert.deepEqual(campaign.wardens, [0, 3, 6])
  assert.equal(campaign.doors, 6)
  assert.deepEqual(campaign.directions.sort(), ['down', 'left', 'right', 'up'])
  assert.deepEqual(campaign.risk, [1, 4, 7])
  assert.equal(campaign.transitions, 12)
  assert.ok(campaign.scenes >= 2 && campaign.finaleFrames > 0)
  assert.deepEqual(campaign.closing, ['last', 'finale', 'ending', 'result'])
  assert.ok(campaign.manualHit)
  await page.reload()
  await page.waitForFunction(() => window.__game && __game.a.hot.length)
  assert.ok(await evalA(() => __game.a.data.progress === 9 && __game.a.data.wins === 1))
  await key('ArrowUp')
  await key('Enter')
  await snap('scores')
  assert.equal(await state(), 'board')
  assert.ok(await evalA(() => __game.a.data.board[0].stage === 9 && (__game.a.data.badges & 28) === 28))
  await key('Escape')
  await key('ArrowDown')
  await key('Enter')
  await key('Enter')
  await skipStory(page)
  await evalA(() => {
    for (let i = 0; i < 7000 && __game.a.page === 'game'; i++) __game.advance()
  })
  assert.equal(await state(), 'result')
  await snap('lost')
  await key('Enter')
  await skipStory(page)
  assert.equal(await state(), 'game')
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
