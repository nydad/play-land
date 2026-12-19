// Headless whole-run simulator for balance work and smoke tests.
import { Run } from '../../src/sim/run.js'
import { World } from '../../src/sim/world.js'
import { Bot } from '../../src/sim/bot.js'

export function playRoom(run, room, bot, o = {}) {
  const w = new World(run, room)
  const maxFrames = (o.maxSeconds || 240) * 60
  let deaths = 0
  let f = 0
  for (; f < maxFrames; f++) {
    w.step(bot.frame(w))
    w.sounds.length = 0
    const p = w.player
    if (p.st === 'dead' && p.t > 1.2) {
      deaths++
      if (run.lives > 0) run.lives--
      else {
        run.continueRun()
        o.onContinue?.()
      }
      w.respawn()
    }
    if (w.result === 'clear') break
  }
  const p = w.player
  run.hp = p.hp
  run.sp = p.sp
  run.time += f / 60
  return { cleared: w.result === 'clear', deaths, seconds: f / 60, stats: w.stats, world: w }
}

export function playRun(o = {}) {
  const run = new Run({ char: o.char || 'danbi', gate: o.gate || 0, seed: o.seed ?? 1, meta: o.meta || {} })
  const bot = new Bot(o.skill || 'average', (o.seed ?? 1) + 99)
  const log = []
  let totalDeaths = 0
  for (let stage = 0; stage < 6; stage++) {
    run.stage = stage
    run.newStage()
    while (true) {
      const ch = run.choices()
      if (!ch.length) break
      const pref = (n) =>
        ({
          fight: 3,
          elite: o.elites ? 4 : 2,
          shop: 2.5,
          rest: run.hp < run.build.maxHp * 0.6 ? 5 : 1,
          event: 1,
          bonus: 3,
          boss: 9,
        })[n.kind]
      const node = ch.slice().sort((a, b) => pref(b) - pref(a))[0]
      run.enter(node)
      if (node.kind === 'rest') {
        run.heal(0.35)
        continue
      }
      if (node.kind === 'shop') {
        for (const it of run.shopStock()) {
          if (
            it.cost <= run.coins &&
            (it.type === 'relic' || (it.type === 'food' && run.hp < run.build.maxHp * 0.7))
          ) {
            run.coins -= it.cost
            if (it.type === 'food') run.heal(it.heal)
            else run.take(it)
          }
        }
        continue
      }
      if (node.kind === 'event') continue
      const room = run.makeRoom(node)
      const r = playRoom(run, room, bot, o)
      totalDeaths += r.deaths
      log.push({
        stage,
        kind: node.kind,
        deaths: r.deaths,
        s: Math.round(r.seconds),
        hp: run.hp,
        cleared: r.cleared,
      })
      if (!r.cleared) return { run, log, stuck: true, totalDeaths }
      if (node.kind === 'boss') {
        run.bossTimes.push(r.seconds)
        const rl = run.relicOffers(1)[0]
        if (rl) run.take(rl)
        run.heal(0.25)
        break
      }
      const cards = run.offers(node.kind === 'elite' ? null : node.school, node.kind === 'elite' ? 15 : 0)
      if (cards[0]) run.take(cards[0])
      const er = node.kind === 'elite' && run.relicOffers(1)[0]
      if (er) run.take(er)
    }
  }
  return { run, log, totalDeaths }
}
