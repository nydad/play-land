// Full new runs, including the time spent in hit-stop. Use balance-v4.mjs
// for an old save's route. Usage: node tests/balance.mjs 60 0 base all
// Optional --jsonl writes a full record per run, with summaries on stderr.
// --repeat adds an independent, fixed-button baseline for the same seeds.
import { ROSTER } from '../src/data/characters.js'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import assert from 'node:assert/strict'
import { DOJO_MAX } from './lib/sim.mjs'
import { playStreet } from './lib/street.mjs'

import { Repeat } from './lib/repeat.mjs'
const skills = ['novice', 'average', 'expert']
if (process.argv.includes('--repeat')) skills.push('repeat')
const figures = (a) => a.map((n) => n.toFixed(1)).join(' ')
function report(rows) {
  const complete = rows.filter((r) => r.districts.length === 6 && !r.districts.some((s) => s.timeout))
  if (!complete.length) throw Error('No campaign finished')
  const average = (fn) => complete.reduce((n, r) => n + fn(r), 0) / complete.length
  const byStage = (fn) => figures(Array.from({ length: 6 }, (_, i) => average((r) => fn(r.districts[i]))))
  const time = complete.map((r) => r.s / 60).sort((a, b) => a - b)
  const p = (q) => {
    const i = (time.length - 1) * q
    const lower = time[Math.floor(i)]
    return (lower + (i % 1) * (time[Math.ceil(i)] - lower)).toFixed(1)
  }
  const label = rows[0].char + ' ' + rows[0].skill
  const print = process.argv.includes('--jsonl') ? console.error : console.log
  print(
    label +
      ' ' +
      complete.length +
      '/' +
      rows.length +
      '  minutes ' +
      average((r) => r.s / 60).toFixed(2) +
      ' (p10/50/90 ' +
      p(0.1) +
      ' ' +
      p(0.5) +
      ' ' +
      p(0.9) +
      ')  KO ' +
      Math.round(average((r) => r.ko)) +
      '  continues ' +
      average((r) => r.ct).toFixed(2) +
      '  1CC ' +
      complete.filter((r) => !r.ct).length +
      '/' +
      complete.length +
      '\n  stage min ' +
      byStage((s) => s.s / 60) +
      '  boss sec ' +
      byStage((s) => s.boss) +
      '  deaths ' +
      byStage((s) => s.deaths) +
      '\n  launch / pursuit / spike / sweep / comet / twins ' +
      figures(
        ['launches', 'chases', 'spikes', 'sweeps', 'comet', 'doublecut'].map((k) =>
          average((r) => r.tally[k] || 0)
        )
      ) +
      '\n  pivot / reentry / bank / hammer / great SP / echo hit / clinch / slam ' +
      figures(
        ['pivot', 'reentry', 'bank', 'hammer', 'greatSpells', 'echoHits', 'clutches', 'ssireum'].map((k) =>
          average((r) => r.tally[k] || 0)
        )
      )
  )
}

if (isMainThread) {
  const [n = '8', g = '0', dojo = 'base', who = 'both'] = process.argv
    .slice(2)
    .filter((v) => !['--jsonl', '--repeat'].includes(v))
  const seeds = Number(n),
    gate = Number(g)
  const chars = who === 'all' ? ROSTER : who === 'both' ? ['danbi', 'taejin'] : [who]
  assert.ok(Number.isSafeInteger(seeds) && seeds > 0)
  assert.ok(Number.isSafeInteger(gate) && gate >= 0 && gate <= 10)
  assert.ok(['max', 'base', 'none', '0'].includes(dojo))
  assert.ok(chars.every((c) => ROSTER.includes(c)))
  const tasks = skills.map(
    (skill) =>
      new Promise((resolve, reject) => {
        const results = []
        const task = new Worker(new URL(import.meta.url), { workerData: { seeds, gate, chars, skill, dojo } })
        task.on('message', (row) => {
          if (process.argv.includes('--jsonl')) console.log(JSON.stringify(row))
          if (row.districts.some((s) => s.timeout) || row.districts.length !== 6) {
            process.exitCode = 1
            console.error('Unfinished campaign', row.skill, row.char, row.seed, row.districts.at(-1))
          }
          results.push(row)
        })
        task.once('error', reject)
        task.once('exit', (code) =>
          code || results.length !== seeds * chars.length
            ? reject(Error('Incomplete ' + skill))
            : resolve(results)
        )
      })
  )
  const all = await Promise.all(tasks)
  for (const char of chars) for (const results of all) report(results.filter((r) => r.char === char))
} else {
  const { seeds, gate, chars, skill, dojo } = workerData
  for (let seed = 1; seed <= seeds; seed++)
    for (const char of chars)
      parentPort.postMessage(
        playStreet({
          seed,
          char,
          skill,
          gate,
          bot: skill === 'repeat' ? new Repeat() : undefined,
          meta: dojo === 'max' ? DOJO_MAX : {},
        })
      )
}
