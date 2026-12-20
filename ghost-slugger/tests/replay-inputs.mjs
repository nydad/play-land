// Verify a keyboard trace on its recorded build. Changes to physics or RNG
// should diverge on a later build. The only input is the saved keyboard trace.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { launchBrowser } from './browser.mjs'
import { createHash } from 'node:crypto'

const html = readFileSync(resolve(process.argv[2] || 'release/GhostSlugger.html'))
const profile = process.argv[3] || 'first'
const paused = { 'paused-danbi': [60448, 5], 'paused-taejin': [62956, 4] }
assert.ok(['first', 'danbi', 'taejin', ...Object.keys(paused)].includes(profile))
const baseline = profile === 'first'
const partial = paused[profile]
const file = baseline ? 'play-inputs' : partial ? profile : 'play-' + profile
const hashes = {
  '406ef60': '3f5407d7ad8ac4865468166eb12b92cac7b9ef5f3ff2d826b7cbff486f76605c',
  d344d1f: '90d214dd5d7749f0ff9cea790e1ea70c68c7c9ea185d18a4953c9eb30eea3d1d',
  '1480a93': '16d3dff8287037879ae0c150cc575860d92830d99c5f92bf35b079a67fbc4eac',
}
const recorded = baseline ? '406ef60' : partial ? '1480a93' : 'd344d1f'
assert.equal(
  createHash('sha256').update(html).digest('hex'),
  hashes[recorded],
  'Use the recorded build at ' + recorded + '. See docs/dev/PLAYTEST.md'
)
const records = readFileSync(new URL('../docs/dev/' + file + '.ndjson', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x))
const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = 'http://localhost:9848/'
  await page.route('**/*', (r) =>
    r.request().url() === url ? r.fulfill({ body: html, contentType: 'text/html' }) : r.abort()
  )
  await page.goto(url)
  await page.waitForFunction(() => window.__game?.scene && window.__game.ready !== false)
  await page.waitForTimeout(1250)
  const result = await page.evaluate((records) => {
    const g = window.__game,
      tick = g.step.bind(g)
    g.step = () => {}
    const keys = {
      u: 'ArrowUp',
      l: 'ArrowLeft',
      d: 'ArrowDown',
      r: 'ArrowRight',
      z: 'KeyZ',
      x: 'KeyX',
      c: 'KeyC',
      v: 'KeyV',
      p: 'Escape',
      k: 'Enter',
      s: 'Space',
    }
    const send = (v, ev) => window.dispatchEvent(new KeyboardEvent(ev, { code: keys[v] }))
    let held = '',
      f = 0,
      checked = 0
    const set = (next) => {
      for (const v of held) if (!next.includes(v)) send(v, 'keyup')
      for (const v of next) if (!held.includes(v)) send(v, 'keydown')
      held = next
    }
    const snapshots = {},
      clears = [],
      random = Math.random
    for (const row of records) {
      if (!row.f) continue
      if (row.start !== f) throw Error('Frame gap at ' + f)
      for (const [next, n] of row.log) {
        set(next)
        for (let i = 0; i < n; i++) {
          const s = g.scene
          if (s.bot && !s.demo) throw Error('Player AI active')
          // Replay the random seed drawn on the character confirmation only.
          if (s.constructor.name === 'Select' && row.run) Math.random = () => row.run[1] / 4294967296
          tick()
          Math.random = random
          f++
          const r = g.scene.run
          if (r && g.scene.node?.kind === 'boss' && g.scene.constructor.name === 'Fight') {
            const key = r.char + (r.stage + 1)
            if (!snapshots[key]) snapshots[key] = JSON.parse(JSON.stringify(r))
          }
        }
      }
      set('')
      const s = g.scene,
        r = s.run,
        w = s.w,
        p = w?.player
      const actual = r && [
        r.char,
        r.seed,
        r.stage + 1,
        r.hp,
        r.score,
        r.continues,
        r.bossTimes,
        r.lastPitch,
        r.won,
        r.relics,
        r.charms.map((v) => [v.id, v.lv]),
      ]
      const state = [g.save.runs, g.save.clears, g.save.totals.continues]
      const q = Math.round
      const fight = w
        ? [
            s.node?.kind,
            w.area,
            w.phase,
            p.hp + '/' + w.b.maxHp + ' sp' + q(p.sp),
            'l' + r.lives + 'c' + r.continues,
            p.st + ' ' + q(p.x) + ',' + q(p.y),
            w.hitstop ? 'h' + w.hitstop : '',
            ...w.enemies
              .filter((e) => !e.dead && !e.ally)
              .map((e) => e.type[0] + e.hp + '@' + q(e.x) + ',' + q(e.y) + (e.mv?.id || e.st[0])),
          ].join(' ')
        : ''
      const label = [
        s.constructor.name,
        r?.char,
        r?.stage != null ? r.stage + 1 : '',
        g.trans ? '>' + g.trans.to.constructor.name : '',
        fight,
      ]
        .filter(Boolean)
        .join(' ')
      if (
        f !== row.f ||
        label !== row.label ||
        JSON.stringify(actual) !== JSON.stringify(row.run) ||
        JSON.stringify(state) !== JSON.stringify(row.state)
      )
        throw Error('Trace diverged at ' + f + ' ' + label + ' expected ' + row.label)
      checked++
      if (s.constructor.name === 'Ending' && r.won && !clears.some((c) => c.char === r.char))
        clears.push({
          char: r.char,
          seed: r.seed,
          continues: r.continues,
          best: r.best,
          seconds: r.time,
          bossTimes: r.bossTimes,
          homers: r.homers,
          kills: r.kills,
        })
    }
    return { f, checked, snapshots, clears }
  }, records)
  assert.deepEqual(errors, [])
  assert.deepEqual(
    result.clears.map((r) => r.char),
    baseline ? ['danbi', 'taejin'] : partial ? [] : [profile]
  )
  const { snapshots, ...proof } = result
  if (partial) {
    assert.equal(result.f, partial[0])
    assert.equal(records.at(-1).run[0], profile.slice(7))
    assert.equal(records.at(-1).run[2], partial[1])
    proof.paused = records.at(-1).label
  }
  for (const char of result.clears.map((c) => c.char))
    for (let i = 1; i <= 6; i++) assert.ok(snapshots[char + i])
  console.log(JSON.stringify(proof))
  if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(snapshots))
} finally {
  await browser.close()
}
