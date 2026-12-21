// Use the Web Audio nodes from the shipped game. A log of scheduled
// events alone cannot catch a silent connection or clipped output.
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { STAGES } from '../src/data/stages.js'
import { passage } from '../src/data/passages.js'
import { launchBrowser } from './browser.mjs'
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  const url = 'http://localhost:9837/'
  const path = fileURLToPath(new URL('../release/GhostSlugger.html', import.meta.url))
  await page.route(url, (r) => r.fulfill({ path, contentType: 'text/html' }))
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url)
  await page.waitForFunction(() => window.__game?.scene)
  await page.evaluate(() => {
    window.__game.step = window.__game.draw = () => {}
  })
  const tracks = [
    'act1',
    'neon',
    'act2',
    'lotus',
    'act3',
    'keep',
    ...Array.from({ length: 6 }, (_, i) => 'showdown' + i),
  ]
  const blows = [
    'knuckle',
    'knock',
    'lift',
    'skyhit',
    'pile',
    'sweep',
    'surge',
    'comet',
    'doublecut',
    'hook',
    'rushhit',
    'liner',
    'volley',
    'bounce',
    'accent',
    'gong',
    'threadFly',
    'threadBell',
    'threadBat',
    'goldCrown',
    'shoe',
    'thud',
    'counter',
    'beaten',
    'blast',
    'bossdown',
  ]
  const variations = new Map()
  for (const [i, stage] of STAGES.entries()) {
    for (let j = 0; j < 18; j++) {
      const path = passage(i, j)
      if (path) variations.set(path.kind, stage.music)
    }
  }
  assert.equal(variations.size, 12)
  for (const key of [...tracks, ...variations.keys(), ...blows, 'crowd']) {
    const pass = variations.has(key) ? key : null
    const name = variations.get(key) ?? key
    const music = tracks.includes(name)
    const { peak, rms, quiet, duration } = await page.evaluate(
      async ({ name, music, pass }) => {
        const Chip = window.__game.chip.constructor
        const rate = 44100
        let duration = 1
        if (music) {
          const preview = new Chip().attach(new OfflineAudioContext(1, 2048, rate))
          preview.play(name)
          duration = (pass ? 128 : preview.track.c.steps) * preview.track.dt
        }
        const ac = new OfflineAudioContext(1, Math.ceil(rate * duration), rate)
        const c = new Chip().attach(ac)
        const jobs = []
        if (music || name === 'crowd') {
          c.play(music ? name : 'showdown5', { passage: pass })
          const t = c.track
          // A full song can contain several thousand nodes. Schedule a
          // rolling horizon as in the cabinet, preserving all note tails.
          let next = 0
          const schedule = (until) => {
            while (next < t.c.steps && next * t.dt < until) {
              c.playStep(t, next, next * t.dt)
              next++
            }
          }
          schedule(2)
          for (let second = 1; second + 1 < duration; second++) {
            jobs.push(
              ac.suspend(second).then(() => {
                schedule(second + 2)
                return ac.resume()
              })
            )
          }
        }
        if (!music) {
          if (name === 'crowd') {
            for (const key of [
              'howl',
              'whirl',
              'chainhit',
              'heavy',
              'slam',
              'pile',
              'crit',
              'homerun',
              'comet',
            ])
              c.sfx(key)
          } else c.sfx(name)
        }
        const [buffer] = await Promise.all([ac.startRendering(), ...jobs])
        const data = buffer.getChannelData(0)
        let peak = 0,
          energy = 0,
          quiet = 0,
          gap = 0
        for (const x of data) {
          peak = Math.max(peak, Math.abs(x))
          energy += x * x
          gap = Math.abs(x) < 0.0001 ? gap + 1 : 0
          quiet = Math.max(quiet, gap)
        }
        return { peak, rms: Math.sqrt(energy / data.length), quiet: quiet / rate, duration }
      },
      { name, music, pass }
    )
    console.log(
      key,
      'peak',
      peak.toFixed(3),
      'rms',
      rms.toFixed(3),
      'duration',
      duration.toFixed(2),
      'quiet',
      quiet.toFixed(2)
    )
    assert.ok(peak > 0.01 && peak < 1, name)
    assert.ok(rms > (music ? 0.015 : 0.002) && rms < 0.35, name)
    if (music) assert.ok(quiet < 0.4, name)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
