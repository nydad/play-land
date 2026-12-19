// Difficulty report: bots of three skill levels play whole nights.
// Usage: node tests/balance.mjs [seeds] [gate]
import { playRun } from './lib/sim.mjs'
const seeds = +(process.argv[2] || 8)
const gate = +(process.argv[3] || 0)
for (const skill of ['novice', 'average', 'expert']) {
  const cont = [],
    deaths = [0, 0, 0, 0, 0, 0],
    boss = [0, 0, 0, 0, 0, 0]
  let oneCredit = 0
  for (let seed = 1; seed <= seeds; seed++) {
    const r = playRun({ skill, seed, gate })
    cont.push(r.run.continues)
    if (!r.run.continues) oneCredit++
    for (const l of r.log) deaths[l.stage] += l.deaths
    r.run.bossTimes.forEach((t, i) => (boss[i] += t))
  }
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)
  console.log(
    `${skill.padEnd(8)} continues avg ${avg(cont)} [${cont.join(' ')}]  1CC ${oneCredit}/${seeds}  deaths/stage ${deaths.map((d) => (d / seeds).toFixed(1)).join(' ')}  boss sec ${boss.map((b) => Math.round(b / seeds)).join(' ')}`
  )
}
