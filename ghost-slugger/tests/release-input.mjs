// Exercise the public builds at normal speed. Each page starts with empty storage.
// The game is only observed. No scene jumps, state edits, clock control or bot inputs, except
// the HI-SCORE check at the end, which starts from a finished run (see there).
// Optional arguments point at an extracted web archive and the downloaded HTML file.
import { launchBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const web = path.resolve(process.argv[2] || path.join(root, 'dist'))
const standalone = path.resolve(process.argv[3] || path.join(root, 'release/GhostSlugger.html'))
const files = new Map([['/GhostSlugger.html', standalone]])
for (const name of fs.readdirSync(web, { recursive: true })) {
  const file = path.join(web, name)
  if (fs.statSync(file).isFile()) files.set('/cabinet/' + name.split(path.sep).join('/'), file)
}
files.set('/cabinet/', path.join(web, 'index.html'))
const types = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html',
}
const server = http.createServer((req, res) => {
  const f = files.get(req.url.split('?')[0])
  if (!f) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})
const browser = await launchBrowser()
try {
  await new Promise((next) => server.listen(0, '127.0.0.1', next))
  // Each newPage has its own empty profile, including on the fourth
  // batter. Nothing here clears a boss or seeds an unlock flag.
  const roster = ['danbi', 'taejin', 'sori', 'gangsoe']
  for (const [touch, pick] of [false, true].flatMap((touch) => roster.map((_, i) => [touch, i]))) {
    const label = (touch ? 'standalone touch ' : 'web keyboard ') + roster[pick]
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 540 },
      hasTouch: touch,
      isMobile: touch,
    })
    page.setDefaultTimeout(15000)
    const errors = [],
      urls = new Set()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => (r.status() >= 400 ? errors.push(r.url()) : urls.add(r.url())))
    const scene = (n) =>
      page.waitForFunction(
        (name) => window.__game?.scene?.constructor.name === name && !window.__game.trans,
        n
      )
    const wait = (fn) => page.waitForFunction(fn)
    const tap = async (x = 240, y = 135) => {
      const r = await page.locator('#c').boundingBox()
      await page.touchscreen.tap(r.x + (r.width * x) / 480, r.y + (r.height * y) / 270)
    }
    const key = (k = 'z') => page.keyboard.press(k)
    const ok = (...coords) => (touch ? tap(...coords) : key())
    const openMenu = async () => {
      await scene('Boot')
      await ok()
      await scene('Title')
      await wait(() => !window.__game.input.held.ok)
      await ok()
      await wait(
        () =>
          window.__game.scene.mode === 'menu' &&
          window.__game.scene.menu.rects.some(Boolean) &&
          !window.__game.input.held.ok
      )
      const at = await page.evaluate(() => {
        const m = window.__game.scene.menu
        const [x, y, w, h] = m.rects[m.i]
        return [x + w / 2, y + h / 2]
      })
      await ok(...at)
    }
    try {
      await page.goto(
        'http://127.0.0.1:' + server.address().port + (touch ? '/GhostSlugger.html' : '/cabinet/')
      )
      await openMenu()
      await scene('Select')
      assert.deepEqual(
        await page.evaluate(() => {
          const s = window.__game.save
          return [s.runs, s.clears, s.totals.bosses, s.soul, window.__game.scene.i]
        }),
        [0, 0, 0, 0, 0]
      )
      const cardX = 66 + 116 * pick
      if (touch) {
        if (pick) {
          await tap(cardX, 104)
          await page.waitForFunction((index) => window.__game.scene.i === index, pick)
        }
      } else {
        for (let i = 1; i <= pick; i++) {
          await key('ArrowRight')
          await page.waitForFunction(
            (index) => window.__game.scene.i === index && !window.__game.input.held.right,
            i
          )
        }
      }
      await ok(cardX, 104)
      await scene('StageIntro')
      await wait(() => window.__game.scene.pf > 22)
      await ok()
      await wait(() => window.__game.scene.f > 40)
      await ok()
      await scene('Fight')
      assert.equal(
        await page.evaluate(() => window.__game.scene.node.kind),
        'street',
        label + ' did not enter the road directly'
      )
      const seed = await page.evaluate(() => window.__game.scene.run.seed)
      await wait(() => window.__game.scene.w.phase === 'fight')
      assert.deepEqual(
        await page.evaluate(() => {
          const game = window.__game
          return [game.scene.run.char, game.scene.w.player.sheet, game.save.runs, game.save.totals.bosses]
        }),
        [roster[pick], ['hero', 'jin', 'sori', 'gangsoe'][pick], 1, 0]
      )
      if (pick) {
        assert.deepEqual(errors, [])
        console.log('PASS', label, 'entered the first fight on a fresh profile')
        continue
      }
      if (touch) await page.locator('#pad .b-b').tap()
      else await key('x')
      await wait(() => window.__game.scene.w.player.z > 18)
      if (touch) await page.locator('#pad .b-c').tap()
      else await key('c')
      await wait(() => window.__game.scene.w.player.st === 'dodge')
      await wait(() => window.__game.scene.w.player.st === 'idle')
      const landed = await page.evaluate(() => {
        const p = window.__game.scene.w.player
        return [p.z, p.vz]
      })
      assert.deepEqual(landed, [0, 0], label + ' suspended after jump + dodge')
      if (touch) await page.locator('#pad .pause').tap()
      else await key('Escape')
      await wait(() => window.__game.scene.paused)
      const frozen = await page.evaluate(() => window.__game.scene.w.frames)
      await page.waitForTimeout(320)
      assert.equal(await page.evaluate(() => window.__game.scene.w.frames), frozen)
      await page.reload()
      await openMenu()
      await scene('Fight')
      assert.equal(await page.evaluate(() => window.__game.scene.run.seed), seed)
      // the street comes back held on READY; the hold lets go by itself
      await wait(() => window.__game.scene.w.phase === 'fight' && window.__game.scene.ready < 0)
      if (touch) {
        // A slow browser can finish the whole jab while tap() is
        // returning. Check the ground swing it actually started, even
        // when the state machine has already gone back to idle.
        await wait(() => {
          const g = window.__game
          return g.scene.w.player.st === 'idle' && !g.input.held.a
        })
        const before = await page.evaluate(() => window.__game.scene.w.frames)
        await page.locator('#pad .b-a').tap()
        await page.waitForFunction((frame) => {
          const p = window.__game.scene.w.player
          return p.swingFrame > frame && (p.atk?.kind === 'bat' || p.lastAtk?.kind === 'bat')
        }, before)
        assert.equal(urls.size, 1, 'standalone must not fetch separate assets')
      } else {
        await page.keyboard.down('z')
        await wait(() => window.__game.scene.w.player.chargeLvl === 2)
        await page.keyboard.up('z')
        await wait(() => window.__game.scene.w.wave >= 1)
        const first = await page.evaluate(() => {
          const { w } = window.__game.scene
          return [w.stats.kills, w.phase, !!w.trans, w.cam.x, w.belt.index, w.frames]
        })
        assert.ok(first[0] >= 2, 'opening hit should scatter the first pack')
        assert.equal(first[1], 'fight')
        assert.equal(first[2], false)
        await page.keyboard.down('ArrowRight')
        await page.waitForFunction((x) => window.__game.scene.w.cam.x > x + 30, first[3])
        await page.keyboard.up('ArrowRight')
        const next = await page.evaluate(() => {
          const { w } = window.__game.scene
          return [w.belt.index, w.frames, w.trans, w.room.name, w.queue.length + w.enemies.length]
        })
        assert.equal(next[0], first[4])
        assert.ok(
          next[1] > first[5] && next[4] >= 3 && !next[2],
          'second squad must overlap first on the same street'
        )
        assert.ok(urls.size > 20)
      }
      if (!touch) {
        // HI-SCORE initials. Z is NEXT and the arrows and WASD move, so a bound key must act as its
        // button and never also type its letter. A whole run is too long to play here, so this
        // one check starts from the end of a run: flow.ending leaves the row pending, a reload
        // (the tab closed during the ending) must still bring up NameEntry for it.
        await page.evaluate(() => {
          const { Run, flow } = window.__gs
          const g = window.__game
          const run = new Run({ char: 'danbi', seed: 3, meta: {}, settings: g.save.settings })
          run.stage = 5
          run.best = run.score = 456789
          flow.ending(g, run)
        })
        await scene('Ending')
        await page.reload()
        await scene('Boot')
        await key('ArrowDown')
        await scene('NameEntry')
        await wait(() => !window.__game.input.held.down)
        // A slow browser can present two quick taps in the same input poll.
        // Wait for each actual letter / cursor change and the key release.
        for (const [k, pos, letters] of [
          ['ArrowUp', 0, '100'],
          ['z', 1, '100'],
          ['ArrowUp', 1, '110'],
          ['ArrowUp', 1, '120'],
          ['z', 2, '120'],
        ]) {
          await key(k)
          await page.waitForFunction(
            ([pos, letters]) => {
              const { scene, input } = window.__game
              return (
                scene.pos === pos && scene.letters.join('') === letters && !input.held.up && !input.held.ok
              )
            },
            [pos, letters]
          )
        }
        await key('z')
        await wait(() => !window.__game.save.pendingHi)
        const row = await page.evaluate(() => window.__game.save.hi.find((r) => r.score === 456789))
        assert.equal(row?.name, 'BCA', 'initials: Up Z Up Up Z Z')
        assert.equal(row.stage, 7)
      }
      assert.deepEqual(errors, [])
      console.log(
        'PASS',
        label,
        'jump, dodge, landing, pause, reload, resume, attack, initials. URLs',
        urls.size
      )
    } catch (e) {
      console.error(
        label,
        await page.evaluate(() => {
          const s = window.__game?.scene
          return [s?.constructor.name, s?.mode, s?.w?.player.st, s?.paused, s?.w?.phase]
        }),
        errors
      )
      throw e
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  server.close()
}
