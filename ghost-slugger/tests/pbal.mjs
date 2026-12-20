// Parallel difficulty report: the bots of tests/balance.mjs, one whole night per worker thread.
// Usage: node tests/pbal.mjs [seeds=10] [chars=danbi,taejin] [skills=novice,average,expert] [gate=0] [from=1] [workers=3]
// Env, for trying a value without editing files (each worker applies it before its night):
//   OVR='{"expert":{"charge":0.4}}'                 bot SKILLS overrides
//   PATCH='{"characters.js:CHARACTERS.danbi.hp":108}' src/data/<file> object fields
//   DROP=mitt,fan                                   treasures taken out of the pool
//   META=max                                        every DOJO level bought (META=full: every level
//                                                   the night's GATE lets a profile buy)
// Exits non-zero when any room hit the time cap (a soft-lock). 'gold' counts the maps (STAGE 2-6) that
// hid the gold '?'; the bot goes in, and the room table lists it as elite:gold.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'

if (isMainThread) {
  const arg = (i, d) => process.argv[i] || d
  const seeds = +arg(2, 10)
  const chars = arg(3, 'danbi,taejin').split(',')
  const skills = arg(4, 'novice,average,expert').split(',')
  const gate = +arg(5, 0)
  const from = +arg(6, 1)
  const workers = +arg(7, 3)
  const jobs = []
  for (const char of chars)
    for (const skill of skills)
      for (let s = from; s < from + seeds; s++) jobs.push({ char, skill, seed: s, gate })
  const res = []
  let next = 0
  await new Promise((done) => {
    let live = 0
    const spawn = () => {
      if (next >= jobs.length) return live || done()
      const job = jobs[next++]
      live++
      const wk = new Worker(fileURLToPath(import.meta.url), { workerData: job })
      wk.on('message', (m) => res.push(m))
      wk.on('error', (e) => console.error(job, e))
      wk.on('exit', () => {
        live--
        spawn()
      })
    }
    for (let i = 0; i < Math.min(workers, jobs.length); i++) spawn()
  })
  if (!res.length || res.length !== jobs.length)
    throw new Error('Incomplete balance sample: ' + res.length + '/' + jobs.length)
  for (const r of res)
    if (r.stuck)
      console.error(
        'ROOM TIMEOUT',
        r.char,
        r.skill,
        r.seed,
        r.log.filter((l) => !l.cleared)
      )
  const f = (n, d = 1) => n.toFixed(d)
  for (const char of chars)
    for (const skill of skills) {
      const rs = res.filter((r) => r.char === char && r.skill === skill)
      const n = rs.length
      const avg = (g) => rs.reduce((a, r) => a + g(r), 0) / n
      const per = [0, 1, 2, 3, 4, 5].map((i) => f(avg((r) => r.deaths[i]))).join(' ')
      const boss = [0, 1, 2, 3, 4, 5].map((i) => Math.round(avg((r) => r.boss[i] || 0))).join(' ')
      const one = rs.filter((r) => !r.cont).length
      console.log(
        `${char.padEnd(6)} ${skill.padEnd(7)} cont ${f(
          avg((r) => r.cont),
          2
        )}±${f(Math.sqrt(avg((r) => (r.cont - avg((q) => q.cont)) ** 2) / n), 2)} 1CC ${one}/${n} d/st ${per} (boss ${[0, 1, 2, 3, 4, 5].map((i) => f(avg((r) => r.bossDeaths[i]))).join(' ')}) boss sec ${boss} ext ${f(avg((r) => r.ext))} stuck ${rs.reduce((a, r) => a + r.stuck, 0)} gold ${rs.reduce((a, r) => a + r.golds, 0)}/${n * 5} min ${f(avg((r) => r.time / 60))}`
      )
    }
  // deaths per room kind: no kind should be a trap
  const kinds = {}
  for (const r of res)
    for (const l of r.log) {
      const k = l.kind + (l.mod ? ':' + l.mod : '') + (l.stage >= 3 ? ' late' : ' early')
      const o = (kinds[k] = kinds[k] || { n: 0, d: 0, max: 0, s: 0 })
      o.n++
      o.d += l.deaths
      o.max = Math.max(o.max, l.deaths)
      o.s += l.s
    }
  for (const [k, o] of Object.entries(kinds).sort())
    console.log(
      `  ${k.padEnd(18)} n${String(o.n).padEnd(5)} d/room ${f(o.d / o.n, 2)} max ${o.max} sec ${Math.round(o.s / o.n)}`
    )
  if (res.some((r) => r.stuck)) process.exit(1)
} else {
  const { playRun, DOJO_MAX } = await import('./lib/sim.mjs')
  const { SKILLS } = await import('../src/sim/bot.js')
  for (const [k, v] of Object.entries(JSON.parse(process.env.OVR || '{}'))) Object.assign(SKILLS[k], v)
  for (const [key, v] of Object.entries(JSON.parse(process.env.PATCH || '{}'))) {
    const [file, path] = key.split(':')
    const keys = path.split('.')
    let o = await import(`../src/data/${file}`)
    for (const p of keys.slice(0, -1)) o = o[p]
    o[keys.at(-1)] = v
  }
  if (process.env.DROP) {
    const { RELICS } = await import('../src/data/relics.js')
    const drop = process.env.DROP.split(',')
    for (let i = RELICS.length - 1; i >= 0; i--) if (drop.includes(RELICS[i].id)) RELICS.splice(i, 1)
  }
  const { char, skill, seed, gate } = workerData
  // FRESH=1 reproduces a first credit with feat locks still in effect.
  if (process.env.FRESH === '1') {
    const { setProfile } = await import('../src/data/feats.js')
    setProfile({})
  }
  // A boss may fire a fan of bullets. A single tick may never take HP twice.
  const { World } = await import('../src/sim/world.js')
  const hurt = World.prototype.hurt
  const last = new WeakMap()
  World.prototype.hurt = function (dmg, src, o) {
    const result = hurt.call(this, dmg, src, o)
    if (result === true && o?.shot && src?.def?.boss) {
      if (last.get(src) === this.frames)
        throw new Error('Duplicate boss projectile damage at frame ' + this.frames)
      last.set(src, this.frames)
    }
    return result
  }
  const { UPGRADES, gateFor } = await import('../src/data/upgrades.js')
  const M = process.env.META
  const buyable = (u) => {
    let lv = 0
    while (lv < u.max && gateFor(u, lv) <= gate) lv++
    return lv
  }
  const meta =
    M === 'max' ? DOJO_MAX : M === 'full' ? Object.fromEntries(UPGRADES.map((u) => [u.id, buyable(u)])) : {}
  const r = playRun({ char, skill, seed, gate, meta })
  const deaths = [0, 0, 0, 0, 0, 0]
  const bossDeaths = [0, 0, 0, 0, 0, 0]
  for (const l of r.log) {
    deaths[l.stage] += l.deaths
    if (l.kind === 'boss') bossDeaths[l.stage] += l.deaths
  }
  const { run } = r
  parentPort.postMessage({
    char,
    skill,
    seed,
    cont: run.continues,
    deaths,
    bossDeaths,
    boss: run.bossTimes,
    ext: run.extendsTotal || 0,
    stuck: r.stuck,
    golds: r.golds,
    time: run.time,
    log: r.log.map(({ stage, kind, mod, deaths, s, cleared }) => ({ stage, kind, mod, deaths, s, cleared })),
  })
}
