// Plays the real build in Chromium: a bot fights, the script walks every screen.
// Usage: node tests/journey.mjs [minutes] [skill] [danbi|taejin|sori|gangsoe] [seed] after npm run build.
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { makeStreet } from '../src/sim/street.js'
import { launchBrowser } from './browser.mjs'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const SHOTS = process.env.SHOTS || path.join(ROOT, 'output', 'journey')
const minutes = +(process.argv[2] || 4)
const skill = process.argv[3] || 'expert'
const char = process.argv[4] || 'danbi'
const seed = process.argv[5] == null ? null : Number(process.argv[5])
if (!ROSTER.includes(char)) throw new Error('Unknown slugger ' + char)
if (seed !== null && seed >>> 0 !== seed) throw new Error('Expected an unsigned 32-bit seed')
fs.rmSync(SHOTS, { recursive: true, force: true })
fs.mkdirSync(SHOTS, { recursive: true })

const server = http.createServer((req, res) => {
  const f = path.join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'))
  if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end()
  res.writeHead(200, {
    'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.webp') ? 'image/webp' : 'image/png',
  })
  fs.createReadStream(f).pipe(res)
})
await new Promise((r) => server.listen(0, r))
const url = `http://localhost:${server.address().port}/`

const browser = await launchBrowser()
const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto(url)
await page.waitForFunction(() => window.__game?.scene)
await page.evaluate(
  ({ skill, speed, index, seed }) => {
    const game = window.__game
    game.speed = speed
    // A clean profile must reach all four batters on its very first credit.
    window.__seen = {}
    const startRuns = game.save.runs
    const startClears = game.save.clears
    const startCredits = game.save.totals.continues
    window.__audit = () => ({
      char: window.__night?.char,
      seed: window.__night?.seed,
      runs: game.save.runs - startRuns,
      clears: game.save.clears - startClears,
      continues: game.save.totals.continues - startCredits,
      sameRun: window.__night === game.scene?.run,
      stages: Array.from(window.__stages),
      legs: [...streets.values()].map((w) => w.belt?.cleared),
      traversed: [...traversed],
      crossed: [...crossed],
      diagonal: [...diagonal],
      turns: [...turns],
      kills: window.__night?.kills,
      cutOff: window.__night?.tally.cutOff || 0,
      roads: window.__night?.stitches?.roads?.map((r) => r?.id),
      // a fresh profile's first night opens the alleys from district 2 (teach.js NIGHT_GATES)
      forkFrom: window.__night?.night?.fork || 0,
      upper: window.__night?.tally.goldRoad || 0,
      lower: window.__night?.tally.restRoad || 0,
      hunts: (window.__night?.tally.goldWon || 0) + (window.__night?.tally.goldMiss || 0),
      shortcuts: window.__night?.tally.shortcuts || 0,
      encounters: [...encounters.values()].map(({ planned, entered, target, field, carried }) => [
        planned,
        entered,
        target?.stopped || 0,
        target?.kind === field && target?.spent && target.stopped != null ? field : null,
        // A pursuer batted through an open door before the first
        // scheduled spawn can legitimately shut out the entire pack.
        !!carried?.has(target?.batter),
      ]),
      techniques: Object.fromEntries(
        [
          'pivot',
          'reentry',
          'bank',
          'hammer',
          'greatSpells',
          'ssireum',
          'echoHits',
          'serves',
          'returns',
          'golden',
          'wallReturns',
        ].map((k) => [k, window.__night?.tally[k] || 0])
      ),
      clock: Math.round((window.__night?.playFrames || 0) / 3600),
    })
    window.__stages = new Set()
    // Sample every simulation tick so a forbidden intermission cannot
    // pass between observations at high speed.
    const streets = new Map()
    // A field play can prevent an entire wave from entering. Account for
    // every planned slot on its own block so a summoned foe, a courier
    // or a leftover pursuer cannot hide a missing pack elsewhere.
    const encounters = new Map()
    // Taking an alley rebuilds the remaining blocks with the chosen
    // route. A room's object identity changes, its address and budget do not.
    const address = (stage, room) => stage + '-' + room.index
    function watchEntrances(w) {
      const stage = w.run.stage
      for (const room of w.blocks)
        if (room.kind === 'fight')
          encounters.set(address(stage, room), {
            planned: room.waves.reduce((n, wave) => n + wave.list.length, 0),
            entered: 0,
            field: room.field,
          })
      const enter = w.enterBlock.bind(w)
      w.enterBlock = (i) => {
        const row = encounters.get(address(stage, w.blocks[i]))
        if (row?.field) row.carried = new Set(w.enemies)
        return enter(i)
      }
      const spawn = w.spawn.bind(w)
      w.spawn = (q) => {
        const row = encounters.get(address(stage, w.room))
        // The first three runners enter directly during the FIGHT card.
        const listed = row && (w.queue.includes(q) || (w.room.opener && w.room.waves[0].list.includes(q)))
        const enemy = spawn(q)
        if (listed) row.entered++
        return enemy
      }
    }
    const crossed = new Set(),
      diagonal = new Set()
    let before
    const traversed = new Set(),
      turns = new Set()
    const fullSpeed = (name) => !['Continue', 'LastPitch', 'Ending'].includes(name)
    const tick = game.step.bind(game)
    game.step = () => {
      const s = game.scene
      const name = s?.constructor.name
      if (['Reward', 'Shop', 'Rest', 'EventScene', 'MapScene'].includes(name))
        window.__failed = 'Interrupted by ' + name
      if (name === 'Fight' && !s.demo) {
        const id = s.run.stage
        if (!streets.has(id)) {
          streets.set(id, s.w)
          watchEntrances(s.w)
        }
        if (streets.get(id) !== s.w || s.w.trans || !s.w.belt)
          window.__failed = 'New world or cut in a street'
        const { room, cam } = s.w
        const row = encounters.get(address(id, room))
        if (row && s.w.landmark) row.target = s.w.landmark
        if (room.path) {
          const key = id + '-' + room.index
          const distance = (cam.y - room.y0) * room.path.dir
          if (
            cam.x < room.at - 0.1 ||
            cam.x > room.end + 0.1 ||
            !(distance >= -0.1 && distance <= room.path.height + 0.1)
          )
            window.__failed = 'Camera left ' + room.name
          if (
            before?.key === key &&
            cam.x > before.x + 0.02 &&
            Math.abs(cam.y - before.y) > 0.02 &&
            s.w.phase === 'fight'
          )
            diagonal.add(key)
          before = { x: cam.x, y: cam.y, key }
          // Both end coordinates must be reached in one uninterrupted fight world.
          if (distance >= room.path.height - 1 && cam.x >= room.end - 1) {
            crossed.add(key)
            if (room.pass) {
              traversed.add(key)
              turns.add(room.pass.kind)
            }
          }
        }
        if (!s.bot) s.bot = new window.__gs.Bot(skill, 7)
      }
      if (name === 'StageClear') window.__stages.add(s.run.stage)
      if (!fullSpeed(name)) game.speed = 1
      tick()
    }
    // the driver: one decision per animation frame
    const press = (b) => {
      game.input.queue.push(
        { ok: 'KeyZ', a: 'KeyZ', back: 'Escape', right: 'ArrowRight', down: 'ArrowDown', c: 'KeyC' }[b]
      )
    }
    window.__drive = () => {
      const s = game.scene
      if (!s || game.trans) return
      const name = s.constructor.name
      // At high QA speeds the ten-second coin window could expire while taking its screenshot.
      game.speed = fullSpeed(name) ? speed : 1
      // Never acknowledge the ending. At high speed a pending screenshot
      // can outlive StageClear and release the wait on a different scene.
      if (name === 'Ending') return
      if (s.run && !window.__night) window.__night = s.run
      if (name === 'StageClear') window.__stages.add(s.run.stage)
      if (name === 'GameOver' || game.save.runs > startRuns + 1) {
        window.__failed = 'Game over or a second run started'
        return
      }
      // hold on each new screen until the runner has had a look at it
      if (s !== window.__cur) {
        window.__cur = s
        // Optional replay of a real first credit. Limit the override to
        // the character confirmation that constructs the run. Rendering,
        // audio, fights and menus keep their normal random sources.
        if (name === 'Select' && seed !== null) {
          const update = s.update.bind(s)
          s.update = (game) => {
            if (s.picked < 0) return update(game)
            const random = Math.random
            try {
              Math.random = () => seed / 2 ** 32
              return update(game)
            } finally {
              Math.random = random
            }
          }
        }
        window.__visits = (window.__visits || 0) + 1
        window.__wait = name !== 'Fight'
      }
      if (window.__wait) return
      window.__seen[name] = (window.__seen[name] || 0) + 1
      if (name === 'Fight') {
        if (!s.bot) s.bot = new window.__gs.Bot(skill, 7)
        if (s.paused) press('ok')
        return
      }
      if (name === 'Select' && s.i !== index) return press('right')
      if (name === 'Title' && s.mode === 'attract') return press('ok')
      if (name === 'Shop') {
        // buy whatever is affordable, then leave
        const it = s.items.findIndex((it) => !it.sold && it.cost <= s.run.coins && it.type !== 'reroll')
        if (it >= 0 && (window.__shopTries = (window.__shopTries || 0) + 1) < 6) {
          s.sel = it
          return press('ok')
        }
        window.__shopTries = 0
        return press('back')
      }
      // a menu sitting on something greyed out: move along
      const m = s.mode === 'train' ? s.tmenu : s.menu
      if (m?.items?.[m.i]?.disabled) return press('down')
      if (name === 'Continue') return press('ok')
      if (name === 'LastPitch' && !s.ready) return
      if (name === 'NameEntry') return press('ok')
      press('ok')
    }
    setInterval(window.__drive, 75)
  },
  { skill, index: ROSTER.indexOf(char), speed: Number(process.env.GS_SPEED) || 36, seed }
)

const seenShot = new Set()
const t0 = Date.now()
let last = '',
  finished = false
while (Date.now() - t0 < minutes * 60000) {
  await page.waitForTimeout(500)
  const st = await page.evaluate(() => {
    const g = window.__game
    const s = g.scene
    const r = s?.run
    return {
      scene: s?.constructor.name,
      visit: window.__cur === s ? window.__visits : null,
      stage: r?.stage,
      score: r?.score,
      lives: r?.lives,
      cont: r?.continues,
      node: s?.node?.kind,
      hp: r?.hp,
      failed: window.__failed,
    }
  })
  const key = st.scene + (st.node ? ':' + st.node : '') + (st.scene === 'Fight' ? ':' + st.stage : '')
  if (!seenShot.has(key)) {
    seenShot.add(key)
    await page.screenshot({
      path: path.join(SHOTS, String(seenShot.size).padStart(2, '0') + '-' + key.replace(/:/g, '_') + '.png'),
    })
  }
  if (st.visit != null)
    await page.evaluate((n) => {
      if (window.__visits === n) window.__wait = false
    }, st.visit)
  const line = `${st.scene} st${st.stage} ${st.node || ''} score ${st.score} lives ${st.lives} cont ${st.cont}`
  if (line !== last) console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', line)
  last = line
  if (st.failed) errors.push(st.failed)
  finished = st.scene === 'Ending'
  if (finished || errors.length) break
}
const seen = await page.evaluate(() => window.__seen)
const audit = await page.evaluate(() => window.__audit())
console.log('run audit', JSON.stringify(audit))
if (!finished) errors.push('Journey stopped before the ending')
if (audit.char !== char) errors.push('Expected to play as ' + char)
if (seed !== null && audit.seed !== seed) errors.push('Expected seed ' + seed)
if (!audit.sameRun || audit.runs !== 1 || audit.clears !== 1 || audit.stages.join() !== '0,1,2,3,4,5')
  errors.push('Expected exactly one full night through six bosses')
if (audit.continues !== (await page.evaluate(() => window.__night?.continues)))
  errors.push('CONTINUE count on the record sheet differs from the run')
// The street this seed drew: its blocks, roster, corners and stairs.
const night = [0, 1, 2, 3, 4, 5].map((stage) =>
  makeStreet(new Run({ arcade: true, seed: audit.seed, stage, char })).filter((b) => b.kind !== 'boss')
)
const blocks = night.flatMap((list, stage) => list.map((b) => ({ ...b, key: stage + '-' + b.index })))
const corners = blocks.filter((b) => b.path)
const stairs = corners.filter((b) => b.pass)
if (
  audit.legs.join() !== night.map((list) => list.length).join() ||
  audit.encounters.length !== blocks.length
)
  errors.push('Incomplete road')
if (
  audit.roads?.filter(Boolean).length !== 6 - audit.forkFrom ||
  audit.roads?.slice(0, audit.forkFrom).some(Boolean) ||
  audit.upper + audit.lower !== 6 - audit.forkFrom ||
  audit.hunts !== audit.upper
)
  errors.push('Expected one completed alley per district and one resolved hunt per upper alley')
const planned = audit.encounters.reduce((n, [slots]) => n + slots, 0)
const stopped = audit.encounters.reduce((n, [, , skipped]) => n + skipped, 0)
const roster = blocks.reduce((n, b) => n + b.waves.reduce((m, w) => m + w.list.length, 0), 0)
if (planned !== roster || stopped !== audit.cutOff || audit.kills + stopped < planned)
  errors.push('Incorrect roster, KO or reinforcement count')
if (audit.encounters.filter((row) => row[3]).length !== audit.shortcuts)
  errors.push('Every shortcut needs a spent landmark at its own address')
for (const [index, [slots, entered, skipped, field, carried]] of audit.encounters.entries())
  if (entered + skipped !== slots || (skipped && !field) || (!entered && !carried))
    errors.push('Missing encounters on block ' + index + ': ' + [slots, entered, skipped].join('/'))
const kinds = new Set(stairs.map((b) => b.pass.kind))
if (audit.traversed.length !== stairs.length || audit.turns.length !== kinds.size)
  errors.push(`Expected ${stairs.length} vertical encounters on ${kinds.size} distinct passages`)
if (audit.crossed.length !== corners.length || audit.diagonal.length < (corners.length * 2) / 3)
  errors.push('Missing two-axis combat on the street')
if (['average', 'expert'].includes(skill)) {
  const moves = ['pivot', 'reentry', 'bank', 'hammer', 'greatSpells', 'serves', 'returns']
  if (char === 'gangsoe') moves.push('ssireum')
  if (char === 'sori') moves.push('echoHits')
  for (const key of moves) if (!audit.techniques[key]) errors.push('Missing technique ' + key)
}
if (!seen.LastPitch) errors.push('Missing playable final pitch')
console.log('screens:', Object.keys(seen).join(', '))
console.log(errors.length ? 'ERRORS:\n' + errors.slice(0, 5).join('\n') : 'no errors')
await browser.close()
server.close()
process.exit(errors.length ? 1 : 0)
