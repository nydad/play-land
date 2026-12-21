// Live batting practice. Only the serve and the training dummy are set
// up for the player. The cabinet decides timing, damage and wall contact.
import { Run } from './run.js'
import { StreetWorld } from './street.js'
import { feedBall, GOLD_OPEN } from './ball.js'
import { blankFrame } from '../core/input.js'
import { spawnEnemy } from './enemy.js'

export class BattingPractice {
  constructor(char) {
    this.char = char
    this.practising = true
    this.hits = 0
    this.perfect = 0
    this.pitch()
  }
  start(active) {
    this.practising = active
    if (active) this.pitch()
  }
  pitch() {
    this.age = 0
    this.retry = 0
    this.message = ''
    this.ok = false
    this.lastPress = null
    // A straight toss first, then alternate low and high hooks.
    this.row = this.hits === 0 ? 0 : this.hits % 2 ? 1 : -1
    const run = new Run({ seed: 8, char: this.char, arcade: true, locked: [] })
    run.demo = true
    run.charms.push({ id: 'fire_dodge', lv: 1, r: 1 })
    run.recompute()
    const w = (this.w = new StreetWorld(run))
    Object.assign(w, {
      phase: 'fight',
      phaseT: 1,
      frames: 1,
      wave: 2,
      queue: [{ type: 'talgwi', side: 'R', delay: 90 }],
      items: [],
      props: [],
      enemies: [],
      landmark: null,
    })
    w.belt.gate = 0
    const p = w.player
    Object.assign(p, {
      st: 'idle',
      dir: 1,
      x: 120,
      inv: 0,
      y: w.cam.y + (this.row > 0 ? 153 : this.row < 0 ? 191 : 172),
    })
    const e = spawnEnemy(w, 'talgwi', 287, p.y)
    Object.assign(e, { st: 'tell', hp: 400, max: 400, tell: 40, frame: e.def.sprite[0], dir: -1, inv: 0 })
    w.enemies.push(e)
  }
  tryMove(input) {
    const w = this.w,
      p = w.player
    if (this.retry) {
      w.step(blankFrame())
      if (!--this.retry) this.pitch()
      return
    }
    if (++this.age < 48) return
    if (this.age === 48) {
      w.run.tally.serves = this.row ? 1 : 0
      // First action is automatic, so a pre-held attack cannot win.
      feedBall(w, { kind: 'bat', fin: true, dir: 1 })
    }
    const a = w.belt.orb
    if (input.pa || (input.ra && p.st === 'charge')) {
      this.lastPress = a.phase === 'back' ? a.t : -1
    }
    w.step(input)
    if (w.run.tally.returns) {
      this.ok = true
      this.hits++
      if (w.run.tally.golden) this.perfect++
      this.lastPress = a.press.t
      this.message = w.run.tally.golden
        ? 'JUST HIT!  같은 색 부적이 있어 벽에서 한 번 더'
        : 'RETURN!  흰 고리면 JUST HIT'
      this.retry = 112
    } else if (!w.belt.orb) {
      const drift = a.land.y - p.y
      this.message =
        Math.abs(drift) > 18
          ? (drift > 0 ? '↓  아래' : '↑  위') + '로 움직여 마름모에 발을 맞춰 봐'
          : this.lastPress == null
            ? '계속 누르지 말고 금빛에 한 번 눌러 봐'
            : this.lastPress < GOLD_OPEN
              ? '조금 빨랐어. 금빛이 될 때까지 기다려 봐'
              : '공이 돌아올 때 공격을 한 번만 눌러 봐'
      this.retry = 65
    }
  }
}
