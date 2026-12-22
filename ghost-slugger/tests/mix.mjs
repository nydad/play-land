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
  // A swing that is about to land has to be heard over every street's band: in at least one
  // half-octave it stands clear of the music's median there. Hers is the louder of the two.
  const heard = await page.evaluate(
    async ({ streets, cues }) => {
      const Chip = window.__game.chip.constructor
      const rate = 44100
      const cut = async (buffer, lo, hi) => {
        const ac = new OfflineAudioContext(1, buffer.length, rate)
        let n = ac.createBufferSource()
        n.buffer = buffer
        n.start(0)
        for (const [type, f] of [
          ['highpass', lo],
          ['highpass', lo],
          ['lowpass', hi],
          ['lowpass', hi],
        ]) {
          const b = ac.createBiquadFilter()
          b.type = type
          b.frequency.value = f
          n = n.connect(b)
        }
        n.connect(ac.destination)
        return (await ac.startRendering()).getChannelData(0)
      }
      // the level of every 40 ms window, in dB, quietest first
      const levels = (data) => {
        const out = [],
          n = rate * 0.04
        for (let i = rate * 0.2; i + n <= data.length; i += n / 4) {
          let e = 0
          for (let j = 0; j < n; j++) e += data[Math.floor(i) + j] ** 2
          out.push(10 * Math.log10(e / n + 1e-12))
        }
        return out.sort((a, b) => a - b)
      }
      const bands = [500, 707, 1000, 1414, 2000, 2828].map((f) => [f / 2 ** 0.25, f * 2 ** 0.25])
      const music = {}
      for (const name of streets) {
        const ac = new OfflineAudioContext(1, rate * 6, rate)
        const c = new Chip().attach(ac)
        c.play(name)
        for (let i = 0; i * c.track.dt < 6; i++)
          c.playStep(c.track, (16 + i) % c.track.c.steps, i * c.track.dt)
        const b = await ac.startRendering()
        music[name] = []
        for (const [lo, hi] of bands) {
          const l = levels(await cut(b, lo, hi))
          music[name].push(l[l.length >> 1])
        }
      }
      const out = []
      for (const [name, o] of cues) {
        // the noise starts anywhere in its loop, so one take is not the sound
        const peak = bands.map(() => 0),
          takes = 6
        let full = 0
        for (let k = 0; k < takes; k++) {
          const ac = new OfflineAudioContext(1, rate * 0.7, rate)
          const c = new Chip().attach(ac)
          ac.suspend(0.25).then(() => {
            c.sfx(name, o)
            return ac.resume()
          })
          const b = await ac.startRendering()
          full += levels(b.getChannelData(0)).at(-1) / takes
          for (const [i, [lo, hi]] of bands.entries()) peak[i] += levels(await cut(b, lo, hi)).at(-1) / takes
        }
        const over = streets.map((s) => Math.max(...peak.map((v, i) => v - music[s][i])))
        out.push({ name, o, full, over })
      }
      return out
    },
    {
      streets: tracks.slice(0, 6),
      cues: [
        ['swing', {}],
        ['dodge', {}],
        ['tell', {}],
        ['foeswing', {}],
        ['foeswing', { pitch: 0.7 }],
        ['foeswing', { big: true, pitch: 0.7 }],
      ],
    }
  )
  for (const { name, o, full, over } of heard) {
    console.log(
      name,
      JSON.stringify(o),
      full.toFixed(1),
      'dB, over the streets by',
      over.map((v) => v.toFixed(1)).join(' ')
    )
    assert.ok(Math.min(...over) > 2.5, name + ' is buried')
  }
  const level = (n) => heard.find((h) => h.name === n).full
  assert.ok(level('foeswing') < level('swing') + 0.5, "a ghost's swing is not louder than hers")
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
