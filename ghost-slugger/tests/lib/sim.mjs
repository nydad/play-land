// Headless whole-run simulator for balance work and smoke tests. It walks the night the way the
// screens do: the StageClear tally after each boss (sim/arcade.js), three treasures to pick from,
// ELITE and modded-room card bonuses, events played with a fixed policy, HERBAL TONIC.
import { Run } from '../../src/sim/run.js'
import { World } from '../../src/sim/world.js'
import { Bot } from '../../src/sim/bot.js'
import { stageClearTally, bossHeal, bossFeats } from '../../src/sim/arcade.js'
import { EVENTS } from '../../src/data/events.js'
import { UPGRADES } from '../../src/data/upgrades.js'

// every DOJO upgrade bought to the top
export const DOJO_MAX = Object.fromEntries(UPGRADES.map((u) => [u.id, u.max]))

export function playRoom(run, room, bot, o = {}) {
  const w = new World(run, room)
  const maxFrames = (o.maxSeconds || 240) * 60
  let deaths = 0
  let f = 0
  for (; f < maxFrames; f++) {
    w.step(bot.frame(w))
    o.inspectFrame?.(w)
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

// A sensible but plain treasure taste: survival first, then damage, the rest in pool order.
const RELIC_TASTE = [
  'rebirth',
  'pouch',
  'lid',
  'heart',
  'bento',
  'honey',
  'bell',
  'fan',
  'claw',
  'mask',
  'soda',
  'club',
  'crane',
]
function pickRelic(cards) {
  if (!cards.length) return null
  const rank = (c) => {
    const i = RELIC_TASTE.indexOf(c.id)
    return i < 0 ? 99 : i
  }
  return cards.slice().sort((a, b) => rank(a) - rank(b))[0]
}
// ??? node: the event the screen would draw, and its first option the bot can take that is not
// the ambush; the last one (walk on) when none is
function playEvent(run) {
  const seen = (run.seenEvents = run.seenEvents || [])
  const open = EVENTS.filter((e) => !run.isLocked(e.id))
  const pool = open.filter((e) => !seen.includes(e.id))
  const ev = run.rng.pick(pool.length ? pool : open)
  seen.push(ev.id)
  const ok = (o) => !o.fight && (!o.cost || run.coins >= o.cost) && (!o.cond || o.cond(run))
  const opt = ev.options.find(ok) || ev.options[ev.options.length - 1]
  if (opt.cost) run.coins -= opt.cost
  opt.run(run)
  run.recompute()
}

export function playRun(o = {}) {
  const run = new Run({ char: o.char || 'danbi', gate: o.gate || 0, seed: o.seed ?? 1, meta: o.meta || {} })
  const bot = new Bot(o.skill || 'average', (o.seed ?? 1) + 99)
  const log = []
  let totalDeaths = 0
  let stuck = 0
  let golds = 0 // maps that hid the gold '?'
  for (let stage = 0; stage < 6; stage++) {
    run.stage = stage
    run.newStage()
    if (run.map.nodes.some((n) => n.secret)) golds++
    while (true) {
      const ch = run.choices()
      if (!ch.length) break
      // the gold '?' when it shows: a player who finds one goes in
      const pref = (n) =>
        n.secret
          ? 4
          : {
              fight: 3,
              elite: o.elites ? 4 : 2,
              shop: 2.5,
              rest: run.hp < run.build.maxHp * 0.6 ? 5 : 1,
              event: 1,
              bonus: 3,
              boss: 9,
            }[n.kind]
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
      if (node.kind === 'event') {
        if (o.events !== false) playEvent(run)
        continue
      }
      const room = run.makeRoom(node)
      const r = playRoom(run, room, bot, o)
      totalDeaths += r.deaths
      log.push({
        stage,
        kind: node.kind,
        mod: node.secret ? 'gold' : node.mod,
        deaths: r.deaths,
        s: Math.round(r.seconds),
        hp: run.hp,
        cleared: r.cleared,
      })
      // a room the bot could not finish in the time cap: noted, and the night goes on past it
      if (!r.cleared) stuck++
      if (node.kind === 'boss') {
        bossFeats(run, r.world)
        run.addScore(stageClearTally(run, r.world).total)
        run.bossCleared(r.world)
        if (stage === 5) break
        run.heal(bossHeal(run))
        const rl = pickRelic(run.relicOffers(3, { boss: true }))
        if (rl) run.take(rl)
        break
      }
      if (node.kind === 'bonus') continue
      // the gold '?': an EPIC deal and a treasure, outside the ELITE count
      if (node.secret) {
        run.take(run.secretOffers()[0])
        const sr = pickRelic(run.relicOffers(3))
        if (sr) run.take(sr)
        continue
      }
      if (node.kind === 'elite') run.eliteWins++
      const elite = node.kind === 'elite'
      const bonus = elite ? 18 : node.mod && run.modPaid ? 12 : 0
      const cards = run.offers(elite ? null : node.school, bonus)
      if (cards[0]) run.take(cards[0])
      // every other ELITE pays a treasure (scenes/reward.js)
      if (elite && run.eliteWins % 2 === 1) {
        const er = pickRelic(run.relicOffers(3))
        if (er) run.take(er)
      }
    }
  }
  return { run, log, totalDeaths, stuck, golds }
}
