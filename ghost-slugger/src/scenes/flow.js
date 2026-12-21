// Where each screen goes next. Kept in one place so the run's path reads top to bottom.
import { Run, rookie } from '../sim/run.js'
import { daySeed } from '../core/util.js'
import { closeNight, rememberBall, rankOf, loadRun, clearRun } from '../save.js'
import { Fight } from './fight.js'
import { Title } from './title.js'
import { StageIntro, MapScene } from './map.js'
import { Reward, StageClear } from './reward.js'
import { Shop, Rest, EventScene } from './stops.js'
import { Continue, GameOver, NameEntry, Ending, hiRow } from './over.js'
import { LastPitch } from './lastpitch.js'
import { Options } from './meta.js'

export function title(game, o) {
  game.go(new Title(o))
}
export function newRun(game, o = {}) {
  const s = game.save
  const run = new Run({
    arcade: true,
    char: o.char,
    color: o.color,
    gate: o.daily ? 0 : o.gate || 0,
    daily: o.daily,
    seed: o.daily ? daySeed() * 7 + 1 : undefined,
    meta: o.daily ? {} : s.dojo,
    settings: s.settings,
  })
  run.prologue = !o.daily && !run.gate && !s.runs
  // a new save gets the gentle first group and the fight tips (sim/run.js rookie)
  run.rookie = !o.daily && rookie(s)
  // New mechanics can teach themselves without resetting a returning profile.
  run.batTips = !o.daily && !s.seenBatTips
  if (run.batTips) s.seenBatTips = true
  run.rallyTips = !o.daily && !s.seenRallies
  if (run.rallyTips) s.seenRallies = true
  run.weaveTips = !o.daily && !s.seenWeaves
  if (run.weaveTips) s.seenWeaves = true
  // A change of character costs no time in the middle of a fight. The
  // next *start* with that batter can still teach the signature move.
  if (!o.daily && ['sori', 'gangsoe'].includes(run.char) && !s.signatures[run.char]) {
    run.signatureTip = run.char
    s.signatures[run.char] = true
  }
  s.runs++
  game.persist()
  stageIntro(game, run)
}
// pick up the run a closed tab left behind
export function resumeRun(game) {
  const d = loadRun()
  if (!d) return title(game, { menu: true })
  let run
  try {
    run = Run.fromJSON(d.run, game.save.settings)
  } catch {
    clearRun()
    return title(game, { menu: true })
  }
  // Legacy saves could land on a reward with zero HP after a trade.
  if (run.hp <= 0) {
    if (run.lives > 0) {
      run.lives--
      run.hp = run.build.maxHp
    } else run.continueRun()
  }
  const at = d.at
  if (at.s === 'tally' && at.tally) return game.go(new StageClear(run, null, at.tally))
  if (run.arcade && at.s === 'street') {
    try {
      return game.go(new Fight(run, run.map.nodes[0], { snapshot: at.snapshot }))
    } catch {
      // The stage can still be played if a local checkpoint was damaged.
      return game.go(new Fight(run, run.map.nodes[0]))
    }
  }
  if (run.arcade && at.s === 'next') return nextStage(game, run)
  if (at.s === 'intro') return stageIntro(game, run)
  if (at.s === 'node' && run.map.nodes[at.node]) return enterNode(game, run, run.map.nodes[at.node])
  // at the plate, or past it: once the swing is in, only the tally (above) and the ending are left
  if (at.s === 'pitch' || (at.s === 'reward' && at.kind === 'boss' && run.stage === 5))
    return run.lastPitch ? ending(game, run) : game.go(new LastPitch(run, at.tally))
  if (at.s === 'reward')
    return game.go(new Reward(run, { kind: at.kind, school: at.school, step: at.step, skip: at.skip }))
  return toMap(game, run)
}
export function stageIntro(game, run) {
  game.go(new StageIntro(run))
}
export function toMap(game, run) {
  if (run.arcade) return game.go(new Fight(run, run.map.nodes[0]))
  game.go(new MapScene(run))
}
export function enterNode(game, run, node) {
  run.enter(node)
  game.suspend(run, { s: 'node', node: node.id })
  if (node.kind === 'shop') return game.go(new Shop(run))
  if (node.kind === 'rest') return game.go(new Rest(run))
  if (node.kind === 'event') return game.go(new EventScene(run))
  game.go(new Fight(run, node))
}
export function roomCleared(game, fight) {
  const { run, node } = fight
  if (node.kind === 'boss' || node.kind === 'street') {
    const s = game.save
    rememberBall(s, run)
    s.totals.bosses++
    // Only the alternate colour is a reward. A player who already
    // bought it in DOJO must not get a second unlock announcement.
    const newColor = run.stage === 0 && !s.colors['taejin.red']
    if (newColor) s.colors['taejin.red'] = 1
    game.persist()
    const clear = new StageClear(run, fight.w, null, newColor)
    run.bossCleared(fight.w)
    // the last boss's K.O. goes straight to the plate; its tally waits behind the swing
    if (run.stage === 5) {
      game.suspend(run, { s: 'pitch', tally: clear.tally })
      return game.go(new LastPitch(run, clear.tally))
    }
    game.suspend(run, { s: 'tally', tally: clear.tally })
    return game.go(clear)
  }
  if (node.kind === 'bonus') return toMap(game, run)
  if (node.secret) {
    game.save.totals.secrets = (game.save.totals.secrets || 0) + 1
    game.persist()
    return game.go(new Reward(run, { kind: 'secret' }))
  }
  if (node.kind === 'elite') run.eliteWins = (run.eliteWins || 0) + 1
  game.go(new Reward(run, { kind: node.kind, school: node.school }))
}
export function bossReward(game, run) {
  if (run.stage === 5) return run.lastPitch ? ending(game, run) : game.go(new LastPitch(run))
  if (run.arcade) return nextStage(game, run)
  game.go(new Reward(run, { kind: 'boss' }))
}
// after the at-bat: the STAGE 6 tally, or straight to the ending for a run whose tally was paid
// before the swing (suspended at the plate by an older build)
export function afterPitch(game, run, tally) {
  if (!tally) return ending(game, run)
  game.suspend(run, { s: 'tally', tally })
  game.go(new StageClear(run, null, tally))
}
export function nextStage(game, run) {
  if (run.stage >= 5) return ending(game, run)
  run.stage++
  run.newStage()
  stageIntro(game, run)
}
export function continueScreen(game, fight) {
  game.go(new Continue(fight), { cut: true })
}
export function resume(game, fight) {
  if (fight.w.belt) fight.checkpoint(game)
  else game.suspend(fight.run, { s: 'node', node: fight.node.id })
  game.go(fight, { cut: true })
}
// tally the run into the profile
export function finalize(game, run, won) {
  if (run.final) return
  run.final = true
  clearRun()
  const s = game.save
  rememberBall(s, run)
  closeNight(s, run, won)
  run.soul = run.soulEarned(won)
  s.soul += run.soul
  s.totals.kills += run.kills
  s.totals.homers += run.homers
  s.totals.perfects += run.perfects
  s.totals.continues += run.continues
  s.best.combo = Math.max(s.best.combo, run.bestCombo)
  s.best.stage = Math.max(s.best.stage, run.stage + (won ? 1 : 0))
  if (won) {
    s.clears++
    if (run.continues === 0) s.oneCredit++
    // the next GATE opens on a clear worth the name: two CONTINUEs at most, and from GATE 8 none
    if (!run.daily && run.continues <= (run.gate >= 8 ? 0 : 2))
      s.gateMax = Math.max(s.gateMax, Math.min(10, run.gate + 1))
  }
  // the HI-SCORE row waits here until the initials go in: a tab closed during the ending or
  // GAME OVER gets NameEntry again from Boot instead of losing the score
  if (!run.daily && run.best > 0 && rankOf(s, run.best) >= 0) s.pendingHi = hiRow(run, won)
  if (run.daily) {
    const key = String((run.seed - 1) / 7)
    const prev = s.daily[key]
    if (!prev || run.best > prev.score) s.daily[key] = { score: run.best, stage: run.stage + 1 }
  }
  game.persist()
}
export function gameOver(game, run) {
  finalize(game, run, false)
  game.go(new GameOver(run))
}
export function ending(game, run) {
  finalize(game, run, true)
  const end = new Ending(run)
  // struck out: the night is won but the moon was never hit, so the ending opens on the morning
  if (run.lastPitch === 'out') Object.assign(end, { f: end.E.dawn + 40, typed: Infinity })
  game.go(end)
}
export function afterGameOver(game, run) {
  if (game.save.pendingHi) return game.go(new NameEntry(game.save.pendingHi))
  title(game, { menu: true })
}
// after the boot gate: a HI-SCORE row a closed tab left unnamed comes first
export function boot(game) {
  if (game.save.pendingHi) return game.go(new NameEntry(game.save.pendingHi), { cut: true })
  game.go(new Title({ boot: true }), { cut: true })
}
export function options(game, back) {
  game.go(new Options(back))
}
