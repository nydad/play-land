// Deterministic full campaign. Count real 60 Hz frames (including hit-stop),
// never count a menu, a loading screen, a continue countdown or a reading pause.
import { Run } from '../../src/sim/run.js'
import { distance } from '../../src/sim/passage.js'
import { StreetWorld } from '../../src/sim/street.js'
import { lockedIds } from '../../src/data/feats.js'
import { Bot } from '../../src/sim/bot.js'
import { stageClearTally, bossHeal, bossFeats } from '../../src/sim/arcade.js'

export function playStreet(o = {}) {
  const seed = o.seed ?? 1,
    skill = o.skill || 'average'
  // A fresh profile has to earn the same unlocks as a first-time player.
  const locked = o.locked ?? (o.unlocked || o.daily || o.gate ? [] : lockedIds({}, []))
  const run = new Run({ ...o, locked: [...locked], known: [], seed, arcade: true })
  const bot = o.bot || new Bot(skill, seed + 99)
  const legs = [],
    districts = []
  for (; run.stage < 6;) {
    const w = new StreetWorld(run)
    let prev = -1,
      last = 0,
      progress = 0,
      nKills = run.kills,
      downs = 0,
      road = 0,
      framesBusy = 0,
      liveSum = 0,
      peak = 0,
      err
    let localDeaths = 0,
      walk = 0,
      damage = 0,
      riders = 0,
      openings = 0,
      held = false
    const finish = () => {
      const f = w.frames - last
      legs.push({
        stage: run.stage,
        index: prev,
        s: f / 60,
        ko: run.kills - nKills,
        deaths: downs,
        walk: walk / 60,
        hurt: damage,
      })
      last = w.frames
      nKills = run.kills
      downs = walk = damage = 0
    }
    const before = run.continues,
      start = run.kills
    const p = w.player
    while (!w.result) {
      const index = w.belt.index
      if (prev !== index) {
        if (prev !== -1) finish()
        prev = index
        progress = w.frames || 0
      }
      if (w.frames - progress > 60 * (w.arena ? o.maxBoss || 300 : o.maxBlock || 180)) {
        err = 'TIMEOUT'
        break
      }
      const stats = w.stats.hurt,
        old = w.arena,
        mount = p.ride
      w.step(bot.frame(w))
      w.sounds.length = 0
      if (w.arena === old) damage += w.stats.hurt - stats
      if (p.ride && !mount) riders++
      if (w.boss?.st === 'stagger' && !held) openings++
      held = w.boss?.st === 'stagger'
      if (w.trans) throw Error('Street cut')
      if (distance(w) < road - 0.01) throw Error('Camera reversed')
      road = distance(w)
      if (w.phase === 'go') walk++
      if (w.phase === 'fight' && !w.arena) {
        let live = 0
        for (const e of w.enemies) if (!e.dead && !e.ally) live++
        liveSum += live
        framesBusy++
        peak = Math.max(peak, live)
      }
      for (const e of w.enemies) {
        if (!Number.isFinite(e.hp + e.x + e.y + e.z) || (e.burn > 0 && !Number.isFinite(e.burnDps)))
          throw Error(
            'Invalid ' +
              e.type +
              ' on ' +
              run.stage +
              '/' +
              index +
              ' at frame ' +
              w.frames +
              ' (seed ' +
              seed +
              ')'
          )
      }
      o.inspectFrame?.(w)
      if (p.st === 'dead' && p.t > 1.3) {
        localDeaths++
        downs++
        const credit = run.lives <= 0
        if (credit) run.continueRun()
        else run.lives--
        w.respawn()
        if (credit) p.sp = run.sp
      }
      if (!Number.isFinite(p.x + p.y + p.z + p.hp + p.sp + run.score + w.cam.x + w.cam.y + road))
        throw Error('nonfinite player')
    }
    finish()
    run.hp = p.hp
    run.sp = p.sp
    run.time += w.frames / 60
    run.playFrames += w.frames
    run.homers += w.stats.homer
    run.perfects += w.stats.perfect
    run.roomsCleared++
    const result = {
      stage: run.stage,
      s: w.frames / 60,
      ko: run.kills - start,
      continues: run.continues - before,
      deaths: localDeaths,
      hp: run.hp,
      lives: run.lives,
      road,
      peak,
      mean: liveSum / framesBusy,
      riders,
      openings,
      boss: legs.at(-1).s,
    }
    if (err) {
      result.timeout = {
        index: prev,
        wave: w.wave,
        px: p.x,
        phase: w.phase,
        st: p.st,
        enemies: w.enemies.map((e) => [e.type, e.st, e.hp, e.x, e.y]),
        queue: w.queue.length,
      }
    }
    districts.push(result)
    o.onStage?.(result, w)
    if (err) break
    bossFeats(run, w)
    const tally = stageClearTally(run, w)
    run.bossCleared(w)
    run.addScore(tally.total)
    if (run.stage === 5 || run.stage === o.stopAt) break
    run.heal(bossHeal(run))
    run.stage++
    run.newStage()
  }
  return {
    char: run.char,
    seed,
    skill,
    gate: run.gate,
    ct: run.continues,
    s: run.time,
    ko: run.kills,
    tally: { ...run.tally },
    score: run.best,
    extends: run.extendsTotal || 0,
    homers: run.homers,
    combo: run.bestCombo,
    perfect: run.perfects,
    gear: run.charms.map((c) => c.id + c.r),
    duos: run.duos,
    relics: run.relics,
    districts,
    legs,
  }
}
