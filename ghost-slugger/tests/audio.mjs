import assert from 'node:assert/strict'
import { build } from 'esbuild'
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright-core'

// Test the standalone source without requiring or altering a release build.
const dir = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright')
const shell =
  dir &&
  fs.existsSync(dir) &&
  fs
    .readdirSync(dir)
    .filter((s) => s.startsWith('chromium_headless_shell-'))
    .sort()
    .at(-1)
const executablePath =
  process.env.CHROME_PATH ||
  (shell ? path.join(dir, shell, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe') : undefined)
const js = (
  await build({
    entryPoints: ['src/audio.js'],
    write: false,
    bundle: true,
    format: 'iife',
    globalName: 'musicTest',
  })
).outputFiles[0].text
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: js })
  const results = await page.evaluate(async () => {
    const cues =
      'coin grand go grab throw bash dialog chapter ko move start yes wave boss back ready loot clear lost swing hit heavy thud break hurt jump dash warn orb reflect ult'.split(
        ' '
      )
    async function render(seconds, run, settings = {}, channels = 1) {
      let time = 0
      const ctx = new OfflineAudioContext(channels, Math.ceil(48000 * seconds), 48000)
      window.AudioContext = class {
        constructor() {
          return new Proxy(ctx, {
            get(c, key) {
              if (key === 'currentTime') return time
              if (key === 'state') return 'running'
              return typeof c[key] === 'function' ? c[key].bind(c) : c[key]
            },
          })
        }
      }
      const deck = new musicTest.AudioDeck({ music: 5, fx: 7, mute: false, ...settings })
      deck.unlock()
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        time = i / 60
        run(deck, i)
      }
      const output = await ctx.startRendering()
      return (start = 0, end = seconds, channel = 0, detailed = false) => {
        const signal = output.getChannelData(channel)
        const from = Math.round(start * 48000),
          to = Math.round(end * 48000)
        let sum = 0,
          peak = 0,
          zeroCross = 0,
          first = -1,
          hot = 0
        for (let n = from; n < to; n++) {
          const s = signal[n]
          if (!Number.isFinite(s)) throw new Error('Non-finite audio sample')
          peak = Math.max(peak, Math.abs(s))
          if (first < 0 && Math.abs(s) > 0.012) first = n - from
          if (Math.abs(s) > 0.84) hot++
          sum += s * s
          if (n > from && s * signal[n - 1] < 0) zeroCross++
        }
        return {
          peak: +peak.toFixed(4),
          rms: +Math.sqrt(sum / (to - from)).toFixed(6),
          zeroCross,
          ...(detailed
            ? { onsetMs: first < 0 ? -1 : +(first / 48).toFixed(3), hotFraction: hot / (to - from) }
            : {}),
        }
      }
    }
    const songs = []
    for (let song = 0; song < 12; song++) {
      const read = await render(6, (d) => d.tick(song))
      songs.push(read())
    }
    const readFX = await render(cues.length * 1.5, (d, i) => {
      if (i % 90 === 0) d.cue(cues[i / 90])
    })
    const fx = cues.map((id, i) => ({ id, ...readFX(i * 1.5, i * 1.5 + 1.35) }))
    const kinds = 'jab cross finish riser dive guard crit throw crash shot weapon tiger other graze'.split(
      ' '
    )
    const arcs = 'jab cross finish riser dive'.split(' ')
    const actions = [
      ...kinds.map((kind) => ['hit', kind]),
      ...arcs.map((kind) => ['swing', kind]),
      ['hurt', 'hurt'],
      ['reflect', 'reflect'],
    ]
    const readActions = await render(actions.length * 0.4, (d, i) => {
      if (i % 24) return
      const [id, kind] = actions[i / 24]
      d.cue(id, { kind, power: 0.68, dir: 1 })
    })
    const actionsStats = actions.map(([id, kind], i) => {
      const t = i * 0.4
      const { onsetMs, peak, rms, zeroCross } = readActions(t, t + 0.23, 0, true)
      return { id, kind, onsetMs, peak, rms, zeroCross, tail: readActions(t + 0.236, t + 0.39).peak }
    })
    // Compare equal-strength contacts, 32 targets on one frame, a late
    // critical hit replacing a tap, and both sides of the stereo image.
    const readCrowd = await render(
      3.5,
      (d, i) => {
        if (i % 30) return
        const n = i / 30,
          dir = n === 5 ? -1 : 1
        const detail = { kind: n === 2 ? 'crit' : 'finish', power: n === 4 ? 0 : 1, dir }
        if (n === 3) d.cue('hit', { kind: 'jab', power: 0.3, dir })
        for (let j = 0; j < (n === 1 ? 32 : 1); j++)
          d.cue('heavy', n === 3 ? { ...detail, kind: 'crit' } : detail)
      },
      {},
      2
    )
    const crowd = Array.from({ length: 7 }, (_, i) =>
      [0, 1].map((ch) => readCrowd(i * 0.5, i * 0.5 + 0.25, ch).rms)
    )
    // Probe the actual music bus at constant level, removing only the audible
    // effects. This measures the envelope independently of the arrangement.
    const readDuck = await render(2, (d, i) => {
      if (!i) {
        const dc = d.c.createConstantSource()
        dc.offset.value = 0.35
        dc.connect(d.music)
        d.contact.disconnect()
        d.sfx.disconnect()
        dc.start()
      }
      if (i === 12 || i === 37 || i === 73) d.cue('hit', { kind: 'jab', power: 0.22 })
      if (i === 36 || i === 72) d.cue('heavy', { kind: 'finish', power: 1 })
      if (i === 72) d.cue('ult')
    })
    const baseline = readDuck(0.08, 0.19).rms
    const ratio = (t) => +(readDuck(t, t + 0.01).rms / baseline).toFixed(3)
    const duck = {
      light: ratio(0.219),
      lightRecovered: ratio(0.35),
      heavy: ratio(0.643),
      heavyRecovered: ratio(0.86),
      ultimate: ratio(1.369),
      restored: ratio(1.94),
    }
    const barrage = await render(
      4,
      (d, i) => {
        d.tick(8)
        if (i % 4) return
        d.cue('swing', { kind: 'finish', dir: -1 })
        for (const kind of ['jab', 'shot', 'finish', 'weapon', 'crit'])
          d.cue('heavy', { kind, power: 1, dir: 1 })
        if (i % 12 === 0) d.cue('hurt', { dir: -1 })
      },
      { music: 10, fx: 10 },
      2
    )
    const readPause = await render(4, (d, i) => d.tick(i >= 60 && i < 180 ? -1 : 8))
    const stress = await render(
      4,
      (d, i) => {
        d.tick(i < 120 ? 8 : 2)
        if (i % 10 === 0) for (const id of ['heavy', 'bash', 'hit', 'hurt', 'ko', 'ult', 'break']) d.cue(id)
      },
      { music: 10, fx: 10 },
      2
    )
    const silent = await render(
      2,
      (d, i) => {
        d.tick(9)
        if (i % 7 === 0) d.cue('coin')
      },
      { mute: true }
    )
    const sliders = await render(
      2,
      (d, i) => {
        d.tick(8)
        if (i % 7 === 0) d.cue('heavy')
      },
      { music: 0, fx: 0 }
    )
    return {
      songs,
      fx,
      actionsStats,
      crowd,
      duck,
      barrage: [barrage(0, 4, 0, true), barrage(0, 4, 1, true)],
      paused: readPause(1.5, 2.9),
      resumed: readPause(3.1, 4),
      stress: stress(),
      mute: silent(),
      zero: sliders(),
    }
  })
  console.table(results.songs)
  console.table(results.fx)
  console.table(results.actionsStats)
  console.log('Stereo RMS by hit', results.crowd)
  console.log('Music gain ratios', results.duck, 'Repeated crowd contacts', results.barrage)
  console.log('Peak under deliberate co-op overload', results.stress.peak)
  for (const song of results.songs) assert.ok(song.rms > 0.01 && song.peak < 0.98, JSON.stringify(song))
  for (const fx of results.fx) assert.ok(fx.peak > 0.005 && fx.peak < 0.98, JSON.stringify(fx))
  assert.equal(new Set(results.songs.map((s) => s.zeroCross + ':' + s.rms)).size, 12)
  for (const action of results.actionsStats) {
    assert.ok(action.onsetMs >= 0 && action.onsetMs < (action.id === 'swing' ? 8 : 1), JSON.stringify(action))
    assert.ok(action.peak > 0.03 && action.peak < 0.88, JSON.stringify(action))
    assert.equal(action.tail, 0, JSON.stringify(action))
  }
  const contact = results.actionsStats.filter((s) => s.id === 'hit')
  assert.equal(new Set(contact.map((s) => s.zeroCross + ':' + s.rms)).size, 14)
  assert.ok(contact[2].rms > contact[0].rms * 1.4)
  assert.ok(contact[5].zeroCross > contact[0].zeroCross * 2)
  assert.ok(contact[13].rms < contact[0].rms * 0.6)
  const [one, many, crit, upgrade, weak, left, right] = results.crowd
  assert.ok(Math.abs(many[1] / one[1] - 1) < 0.07)
  assert.ok(Math.abs(upgrade[1] / crit[1] - 1) < 0.07)
  assert.ok(weak[1] < 0.65 * one[1])
  assert.ok(left[0] > left[1] * 1.15 && right[1] > right[0] * 1.15)
  const { light, lightRecovered, heavy, heavyRecovered, ultimate, restored } = results.duck
  assert.ok(light > 0.75 && light < 0.87 && heavy > 0.5 && heavy < 0.62 && ultimate <= heavy)
  assert.ok(lightRecovered > 0.97 && heavyRecovered > 0.97 && restored > 0.99)
  for (const ch of results.barrage) assert.ok(ch.peak < 0.89 && ch.hotFraction < 0.005)
  assert.ok(results.stress.peak < 0.98)
  assert.equal(results.mute.peak, 0)
  assert.equal(results.zero.peak, 0)
  assert.equal(results.paused.peak, 0)
  assert.ok(results.resumed.rms > 0.01)
  console.log(
    'Passed: 12 scores, 31 cues, 14 contacts, 5 arcs, stereo, ducking, crowd limits, pause and silence.'
  )
} finally {
  await browser.close()
}
