// Opens every screen of the real build and saves a screenshot of each: a visual checklist.
// Usage: node tests/screens.mjs   (needs `npm run build` first; writes output/screens/*.png)
import { chromium } from 'playwright-core'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const OUT = process.env.SHOTS || path.join(ROOT, 'output', 'screens')
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })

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
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--no-sandbox'],
})
const errors = []

async function open(viewport, o = {}) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    hasTouch: !!o.touch,
    isMobile: !!o.touch,
  })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url)
  await page.waitForFunction(() => window.__game?.scene && window.__game.ready !== false)
  await page.waitForTimeout(600)
  return { ctx, page }
}
// run `fn` in the page to set up a screen, let it play for `ms`, then snap
async function shot(page, name, fn, arg, ms = 700) {
  await page.evaluate(fn, arg)
  await page.waitForTimeout(ms)
  await page.screenshot({ path: path.join(OUT, name + '.png') })
}

const { page } = await open({ width: 960, height: 540 })
// a run that has been somewhere: charms, relics, coins
await page.evaluate(() => {
  const { Run } = window.__gs
  const game = window.__game
  game.go = function (scene) {
    // no transitions while shooting
    this.swap(scene)
  }
  window.__mkRun = (stage = 2) => {
    const run = new Run({ char: 'danbi', seed: 11, meta: {}, settings: game.save.settings })
    run.stage = stage
    run.newStage()
    run.coins = 240
    for (const school of ['fire', 'thunder', 'wind']) run.take(run.offers(school)[0])
    run.addRelic(run.relicOffers(1)[0].id)
    run.score = 123456
    return run
  }
})
const S = (name) => `window.__gs.scenes.${name}`
await shot(page, '01-title', () => window.__game.swap(new window.__gs.scenes.Title({ menu: true })))
await shot(page, '02-attract-scores', () => {
  const t = new window.__gs.scenes.Title()
  window.__game.swap(t)
  t.phase = 1
  t.pt = 0
})
await shot(page, '03-select', () => window.__game.swap(new window.__gs.scenes.Select()))
await shot(page, '04-howto', () => window.__game.swap(new window.__gs.scenes.HowTo()))
await shot(page, '05-options', () => window.__game.swap(new window.__gs.scenes.Options(() => {})))
await shot(page, '06-records', () => window.__game.swap(new window.__gs.scenes.Records()))
await shot(page, '07-dojo', () => {
  window.__game.save.soul = 1200
  window.__game.swap(new window.__gs.scenes.Dojo())
})
await shot(
  page,
  '08-intro',
  () => window.__game.swap(new window.__gs.scenes.StageIntro(window.__mkRun(3))),
  null,
  2600
)
await shot(page, '09-map', () => window.__game.swap(new window.__gs.scenes.MapScene(window.__mkRun(2))))
await shot(page, '10-map-build', () => {
  const m = new window.__gs.scenes.MapScene(window.__mkRun(2))
  window.__game.swap(m)
  m.build = true
})
await shot(page, '11-reward', () =>
  window.__game.swap(new window.__gs.scenes.Reward(window.__mkRun(2), { kind: 'fight', school: 'iron' }))
)
await shot(page, '12-reward-elite', () =>
  window.__game.swap(new window.__gs.scenes.Reward(window.__mkRun(2), { kind: 'elite' }))
)
await shot(page, '13-reward-boss', () =>
  window.__game.swap(new window.__gs.scenes.Reward(window.__mkRun(2), { kind: 'boss' }))
)
await shot(page, '14-shop', () => window.__game.swap(new window.__gs.scenes.Shop(window.__mkRun(2))))
await shot(page, '15-rest', () => window.__game.swap(new window.__gs.scenes.Rest(window.__mkRun(2))))
for (let i = 0; i < 3; i++)
  await shot(
    page,
    '16-event-' + i,
    (i) => {
      const run = window.__mkRun(1)
      run.rng.seed = 100 + i * 37
      window.__game.swap(new window.__gs.scenes.EventScene(run))
    },
    i,
    400
  )
// fights: each boss a few seconds in, the bot playing
for (let st = 0; st < 6; st++)
  await shot(
    page,
    '20-boss-' + st,
    (st) => {
      const run = window.__mkRun(st)
      const node = run.map.nodes.find((n) => n.kind === 'boss')
      const f = new window.__gs.scenes.Fight(run, node)
      f.bot = new window.__gs.Bot('expert', 3)
      f.splash = 2.4
      window.__game.swap(f)
    },
    st,
    5000
  )
await shot(
  page,
  '21-splash',
  () => {
    const run = window.__mkRun(5)
    const node = run.map.nodes.find((n) => n.kind === 'boss')
    window.__game.swap(new window.__gs.scenes.Fight(run, node))
  },
  null,
  900
)
await shot(
  page,
  '22-fight',
  () => {
    const run = window.__mkRun(1)
    const node = run.map.nodes.find((n) => n.kind === 'fight')
    const f = new window.__gs.scenes.Fight(run, node)
    f.bot = new window.__gs.Bot('expert', 5)
    window.__game.swap(f)
  },
  null,
  6000
)
await shot(page, '23-pause', () => window.__game.scene.pauseNow(window.__game), null, 300)
await shot(
  page,
  '24-bonus',
  () => {
    const run = window.__mkRun(1)
    const node = { kind: 'bonus', col: 2, id: 99 }
    const f = new window.__gs.scenes.Fight(run, node)
    f.bot = new window.__gs.Bot('expert', 5)
    window.__game.swap(f)
  },
  null,
  5000
)
await shot(
  page,
  '25-clear',
  () => {
    const run = window.__mkRun(2)
    const node = run.map.nodes.find((n) => n.kind === 'boss')
    const f = new window.__gs.scenes.Fight(run, node)
    f.w.stats.noHit = true
    window.__game.swap(new window.__gs.scenes.StageClear(run, f.w))
  },
  null,
  2500
)
await shot(
  page,
  '26-continue',
  () => {
    const run = window.__mkRun(4)
    const node = run.map.nodes.find((n) => n.kind === 'boss')
    window.__game.swap(new window.__gs.scenes.Continue(new window.__gs.scenes.Fight(run, node)))
  },
  null,
  1200
)
await shot(
  page,
  '27-gameover',
  () => window.__game.swap(new window.__gs.scenes.GameOver(window.__mkRun(4))),
  null,
  1500
)
await shot(page, '28-name', () => window.__game.swap(new window.__gs.scenes.NameEntry(window.__mkRun(4))))
await shot(
  page,
  '29-ending',
  () => {
    const run = window.__mkRun(5)
    run.kills = 812
    run.bestCombo = 64
    window.__game.swap(new window.__gs.scenes.Ending(run))
  },
  null,
  5000
)

// a closed tab: start a run, reach the map, reload, RESUME RUN
{
  const { page: p2 } = await open({ width: 960, height: 540 })
  await p2.evaluate(() => {
    const game = window.__game
    window.__gs.flow.newRun(game, { char: 'taejin' })
  })
  await p2.waitForFunction(() => window.__game.scene?.constructor.name === 'StageIntro', null, {
    timeout: 5000,
  })
  await p2.evaluate(() => window.__gs.flow.toMap(window.__game, window.__game.scene.run))
  await p2.waitForFunction(() => window.__game.scene?.constructor.name === 'MapScene', null, {
    timeout: 5000,
  })
  const before = await p2.evaluate(() => JSON.stringify(window.__game.scene.run.map))
  await p2.reload()
  await p2.waitForFunction(() => window.__game?.scene)
  await p2.waitForTimeout(400)
  await shot(p2, '33-title-resume', () => window.__game.swap(new window.__gs.scenes.Title({ menu: true })))
  const label = await p2.evaluate(() => window.__game.scene.menu.items[window.__game.scene.menu.i].label)
  await p2.evaluate(() => window.__game.scene.menu.items[window.__game.scene.menu.i].action())
  await p2.waitForFunction(() => window.__game.scene?.constructor.name === 'MapScene', null, {
    timeout: 5000,
  })
  const after = await p2.evaluate(() => JSON.stringify(window.__game.scene.run.map))
  if (label !== 'RESUME RUN' || before !== after)
    errors.push(`resume failed: cursor on ${label}, same map ${before === after}`)
  else console.log('resume ok: RESUME RUN brings back the same map')
}

// a phone, held sideways: the touch pad should show in a fight
const phone = await open({ width: 844, height: 390 }, { touch: true })
await phone.page.touchscreen.tap(400, 200)
await shot(phone.page, '30-phone-title', () =>
  window.__game.swap(new window.__gs.scenes.Title({ menu: true }))
)
await shot(
  phone.page,
  '31-phone-fight',
  () => {
    const run = new window.__gs.Run({
      char: 'danbi',
      seed: 3,
      meta: {},
      settings: window.__game.save.settings,
    })
    run.newStage()
    const node = run.map.nodes.find((n) => n.kind === 'fight')
    window.__game.input.touchMode = true
    window.__game.swap(new window.__gs.scenes.Fight(run, node))
  },
  null,
  2500
)
await phone.page.setViewportSize({ width: 390, height: 844 })
await shot(phone.page, '32-phone-portrait', () => {}, null, 300)

console.log('screens in', OUT)
console.log(errors.length ? 'ERRORS:\n' + errors.slice(0, 8).join('\n') : 'no errors')
await browser.close()
server.close()
process.exit(errors.length ? 1 : 0)
