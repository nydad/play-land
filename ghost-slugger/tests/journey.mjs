// Plays the real build in Chromium: a bot fights, the script walks every screen.
// Usage: node tests/journey.mjs [minutes] [skill]   (needs `npm run build` first)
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
  ({ skill, speed }) => {
    const game = window.__game
    game.speed = speed
    window.__seen = {}
    window.__log = []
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
      // hold on each new screen until the runner has had a look at it
      if (s !== window.__cur) {
        window.__cur = s
        window.__wait = name !== 'Fight'
      }
      if (window.__wait) return
      window.__seen[name] = (window.__seen[name] || 0) + 1
      if (name === 'Fight') {
        if (!s.bot) s.bot = new window.__gs.Bot(skill, 7)
        if (s.paused) press('ok')
        return
      }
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
  { skill, speed: Number(process.env.GS_SPEED) || 12 }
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
      stage: r?.stage,
      score: r?.score,
      lives: r?.lives,
      cont: r?.continues,
      node: s?.node?.kind,
      hp: r?.hp,
    }
  })
  const key = st.scene + (st.node ? ':' + st.node : '') + (st.scene === 'Fight' ? ':' + st.stage : '')
  if (!seenShot.has(key)) {
    seenShot.add(key)
    await page.screenshot({
      path: path.join(SHOTS, String(seenShot.size).padStart(2, '0') + '-' + key.replace(/:/g, '_') + '.png'),
    })
  }
  await page.evaluate(() => (window.__wait = false))
  const line = `${st.scene} st${st.stage} ${st.node || ''} score ${st.score} lives ${st.lives} cont ${st.cont}`
  if (line !== last) console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', line)
  last = line
  finished = st.scene === 'Ending'
  if (finished || errors.length) break
}
const seen = await page.evaluate(() => window.__seen)
if (!finished) errors.push('Journey stopped before the ending')
if (!seen.LastPitch) errors.push('Missing playable final pitch')
console.log('screens:', Object.keys(seen).join(', '))
console.log(errors.length ? 'ERRORS:\n' + errors.slice(0, 5).join('\n') : 'no errors')
await browser.close()
server.close()
process.exit(errors.length ? 1 : 0)
