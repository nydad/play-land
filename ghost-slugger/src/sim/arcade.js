// Arcade scoring that is worth chasing: the combo bank, score treasures and the room RANK.
//   bank      a combo of 5+ is worth hits² × 4 (cap 20,000), paid when the chain runs out and
//             lost if you are hit first; the HUD shows it under HITS. Past the cap each hit adds
//             400 more that goes to SCORE only, so a god run keeps climbing without more EXTENDs
//   treasure  GOLD TOAD 5,000; BASEBALL CARD #1-#5 2,000 each, all five in one credit FULL SET
//   rank      every FIGHT/ELITE clear is graded on time against the room's par, damage taken
//             and style (DOUBLE+, JUST DODGE, JUST HIT, HOME RUN)
import { clamp } from '../core/util.js'
import { STAGES } from '../data/stages.js'

export const BANK_MIN = 5
export const BANK_CAP = 20000
const BANK_CAP_HITS = Math.floor(Math.sqrt(BANK_CAP / 4)) // 70: the last chain under the cap
export const BANK_OVER = 400
export function comboBank(combo) {
  return combo >= BANK_MIN ? Math.min(BANK_CAP, combo * combo * 4) + bankOver(combo) : 0
}
// the part of a bank past the cap: paid with addScore(n, { ext: false })
export function bankOver(combo) {
  return Math.max(0, combo - BANK_CAP_HITS) * BANK_OVER
}

export const TOAD_PTS = 5000
export const CARD_PTS = 2000
export const SET_PTS = 30000

// a card number: a third of the time one the credit is still missing, so a set is a fair chance
export function dropCard(w, x, y) {
  const have = w.run.cards
  const missing = [0, 1, 2, 3, 4].filter((i) => !have[i])
  const n = missing.length && w.rng.chance(0.35) ? w.rng.pick(missing) : w.rng.int(0, 4)
  w.drop(x, y, 'card')
  w.pickups[w.pickups.length - 1].value = n
}

// a toad or a card picked up; true if it was one
export function takeTreasure(w, k) {
  const run = w.run
  if (k.kind === 'toad') {
    w.score(TOAD_PTS, true)
    w.pop(k.x, k.y - 24, 'GOLD TOAD  +' + TOAD_PTS.toLocaleString('en-US'), '#ffcf3f', { big: true })
    w.sfx('coin')
    w.sfx('power')
    run.tick('toads', 'toad')
    return true
  }
  if (k.kind !== 'card') return false
  const n = clamp(k.value | 0, 0, 4)
  w.score(CARD_PTS, true)
  w.pop(k.x, k.y - 24, 'CARD #' + (n + 1) + '  +' + CARD_PTS.toLocaleString('en-US'), '#fff6e0')
  w.sfx('pickup')
  if (cardFor(run, n)) {
    w.score(SET_PTS, true)
    w.say('FULL SET', '#ffcf3f', 'BASEBALL CARDS  +' + SET_PTS.toLocaleString('en-US'), 1.8)
    w.sfx('extend')
  }
  return true
}
// the card goes in the credit's set; true when it completes the five (the set then starts over)
export function cardFor(run, n) {
  run.cards[n] = 1
  run.count('cards')
  if (!run.cards.every(Boolean)) return false
  run.cards = [0, 0, 0, 0, 0]
  run.count('sets')
  run.feat('fullset')
  return true
}

export const RANK_BONUS = { S: 8000, A: 4000, B: 1500, C: 0 }
export const RANK_PTS = { S: 3, A: 2, B: 1, C: 0 }
// Two points each for time, damage and style: S takes 5, A 4, B 2.
export function rankRoom(w) {
  const room = w.room
  const par = room.par || 30
  const t = w.time
  let pts = t <= par * 0.8 ? 2 : t <= par ? 1 : 0
  pts += w.stats.noHit ? 2 : w.stats.hurt <= w.b.maxHp * 0.15 ? 1 : 0
  const style = w.stats.strike + w.stats.perfect + w.stats.reflect + w.stats.homer
  const need = Math.max(2, (room.cost || 8) * 0.1)
  pts += style >= need * 2 ? 2 : style >= need ? 1 : 0
  const rank = pts >= 5 ? 'S' : pts >= 4 ? 'A' : pts >= 2 ? 'B' : 'C'
  return { rank, pts, bonus: RANK_BONUS[rank] }
}
// A stage's rank: its rooms' average, nudged by how the boss went (no damage, inside par)
export function rankStage(ranks, boss) {
  const n = ranks.length
  let avg = n ? ranks.reduce((a, r) => a + RANK_PTS[r], 0) / n : 1
  if (boss?.noHit) avg += 0.5
  if (boss?.fast && !boss.deaths) avg += 0.25
  // Keep the points earned in the rooms. An S also requires surviving the boss.
  if (boss?.deaths && avg >= 2.5) return 'A'
  return avg >= 2.5 ? 'S' : avg >= 1.75 ? 'A' : avg >= 1 ? 'B' : 'C'
}

// The tally after a boss. The StageClear screen shows these lines and the balance sims add the
// same points, so the EXTENDs a bot earns are the ones a player would.
export const STAGE_RANK = { S: 5000, A: 3000, B: 1000, C: 0 }
export function stageClearTally(run, w) {
  const boss = w.lastBoss || w.boss
  const time = w.time - (w.bossStart || 0)
  const par = 60 + run.stage * 12
  // the stage grade: the rooms' ranks, nudged up by a clean or quick boss
  const ranks = run.ranks.slice()
  const rank = rankStage(ranks, { noHit: w.stats.noHit, fast: time <= par * 0.75, deaths: w.stats.deaths })
  const k = run.stage + 1
  const lines = [
    ['BOSS', boss ? boss.def.pts : 0],
    ['TIME BONUS', Math.max(0, Math.round((par - time) * 10)) * 10 * k],
    ['NO DAMAGE', w.stats.noHit ? 10000 * k : 0],
    ['HP BONUS', Math.round((run.hp / run.build.maxHp) * 500) * 10 * k],
    ['RANK ' + rank + ' BONUS', STAGE_RANK[rank] * k],
  ]
  const street = w.belt
    ? { ko: run.kills - w.belt.startKills, seconds: w.frames / 60, combo: w.comboPeak }
    : null
  return { ranks, rank, lines, time, street, total: lines.reduce((a, b) => a + b[1], 0) }
}
// HP back after a boss: a quarter, more with HERBAL TONIC
export const bossHeal = (run) => 0.25 + (run.meta.medic || 0) * 0.2

// The feats only a boss can settle (data/feats.js), shared by StageClear and the balance sims.
export function bossFeats(run, w) {
  if (STAGES[run.stage].boss === 'dueok' && w.bossHomer) run.feat('dueok')
  if (run.stage === 3 && run.continues === 0) run.feat('moonlit')
  if (w.stats.noHit) run.feat('untouched')
  if (run.stage >= 5) {
    if (run.gate >= 1) run.feat('dawn')
    if (run.continues === 0) run.feat('onecc')
    if (run.gate >= 5) run.feat('gate5')
  }
}
