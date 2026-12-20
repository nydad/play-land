// Difficulty report: bots of three skill levels play whole nights.
// Legacy route only. Usage: node tests/balance-v4.mjs [seeds] [gate] [dojo] [char]   (dojo: 'max' buys every DOJO level)
// Exits non-zero when any room hit the time cap (a soft-lock).
import { playRun, DOJO_MAX } from './lib/sim.mjs'
const seeds = +(process.argv[2] || 8)
const gate = +(process.argv[3] || 0)
const meta = process.argv[4] === 'max' ? DOJO_MAX : {}
const char = process.argv[5] || 'danbi'
let stuckRuns = 0
for (const skill of ['novice', 'average', 'expert']) {
  const cont = [],
    deaths = [0, 0, 0, 0, 0, 0],
    boss = [0, 0, 0, 0, 0, 0]
  let oneCredit = 0,
    stuck = 0,
    ext = 0
  for (let seed = 1; seed <= seeds; seed++) {
    const r = playRun({ skill, seed, gate, meta, char })
    cont.push(r.run.continues)
    if (!r.run.continues) oneCredit++
    if (r.stuck) stuck++
    ext += r.run.extendsTotal || 0
    for (const l of r.log) deaths[l.stage] += l.deaths
    r.run.bossTimes.forEach((t, i) => (boss[i] += t))
  }
  stuckRuns += stuck
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)
  console.log(
    `${skill.padEnd(8)} continues avg ${avg(cont)} [${cont.join(' ')}]  1CC ${oneCredit}/${seeds}  deaths/stage ${deaths.map((d) => (d / seeds).toFixed(1)).join(' ')}  boss sec ${boss.map((b) => Math.round(b / seeds)).join(' ')}  extends ${(ext / seeds).toFixed(1)}${stuck ? '  STUCK ' + stuck : ''}`
  )
}
if (stuckRuns) {
  console.log(`${stuckRuns} run(s) had a room that hit the 240 s cap`)
  process.exit(1)
}
