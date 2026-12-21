// Short silent demonstrations in HOW TO PLAY. Run the combat itself,
// reading the same hit confirms as the player, at half the cabinet rate.
// This world has its own RNG and cannot award achievements or save a run.
import { blankFrame } from '../core/input.js'
import { Run } from './run.js'
import { StreetWorld } from './street.js'
import { spawnEnemy } from './enemy.js'
import { onBeat } from './rally.js'

export const EXAMPLES = [
  ['뒤걸이', 'A<>', '앞뒤의 적을 모아 앞쪽으로 밀어낸다.', 'rushes'],
  ['넘어차기', 'ABA>', '한 번 맞히고 점프해 등을 잡는다.', 'liners'],
  ['회전 쓸기', 'Av', '들어오는 적을 양쪽으로 쳐낸다.', 'sweeps'],
  ['공중 연타', 'A^A^>', '띄우고 따라붙어 한 번 더 친 뒤 날린다.', 'liners'],
  ['땅볼과 재타격', 'A^Av*', '땅에 튕긴 순간 공격을 다시 누른다.', 'rebats'],
  ['장단 맞추기', 'A!!', '멈칫한 뒤 손이 빛날 때 공격한다.', 'accents'],
  ['뒤집기', 'ACAA', '적을 넘고 빛날 때 공격. 띄우고 다시 공격.', 'pivot'],
  ['반전 돌진', 'ALA^', '뒤로 피하고 돌진한 뒤 띄운다.', 'reentry'],
  ['빗겨치기', 'AUA', '옆줄로 피한 뒤 비스듬히 날린다.', 'bank'],
  ['찍어치기', 'A^ACA*', '추격 뒤 회피. 찍고 튀면 다시 공격.', 'hammer'],
  ['소리의 장단', 'A!', '금빛에 맞추면 옆줄 적도 맞는다.', 'echoHits', 'sori'],
  ['강쇠의 메치기', 'AGv', '앞으로 잡아 등 뒤의 적 위에 메친다.', 'ssireum', 'gangsoe'],
]

export const PER_PAGE = 6
const rolls = { C: 'pivot', L: 'reentry', U: 'bank' }

function isContact(seq, n, a, p) {
  switch (seq[n]) {
    case 'A':
      return !n ? a.branch && !a.weave : rolls[seq[n - 1]] ? a.weave : a.chase
    case 'B':
      return a.vault
    case '!':
      return p.accent && !a.title
    case '*':
      return a.line && !a.airLink
    case '<':
      return a.hook
    case '>':
      return seq[n - 1] === '<' ? a.rush : a.line && a.airLink
    case '^':
      return seq[n - 2] === '^' ? a.volley : a.rise && !a.vault && !a.weave
    case 'v':
      return n === 1 ? a.sweep : a.bound && !a.weave
    default:
      return false
  }
}

export class Drill {
  constructor(char = 'danbi') {
    this.char = char
    this.practising = false
    this.cleared = new Set()
    this.reset(0)
  }
  reset(index) {
    this.index = index
    this.age = 0
    this.n = 0
    this.last = -1
    this.flash = 0
    this.message = null
    this.started = false
    this.retry = 0
    this.ok = false
    this.hits = 0
    const [, , , goal, hero] = EXAMPLES[index]
    const run = new Run({ seed: 113, arcade: true, char: hero || this.char, locked: [] })
    run.demo = true
    const w = (this.w = new StreetWorld(run))
    Object.assign(w, {
      phase: 'fight',
      phaseT: 1,
      items: [],
      props: [],
      queue: [{ type: 'talgwi', delay: 60 }],
    })
    w.belt.gate = 0
    const p = w.player
    p.x = 150
    p.inv = 0
    const targets = [[31, 0]]
    if (['rushes', 'sweeps', 'ssireum'].includes(goal)) targets.push([-40, 0])
    if (goal === 'echoHits') targets.push([66, -26])
    if (goal === 'bank') targets.push([129, -15])
    for (const [dx, dy] of targets) {
      const e = spawnEnemy(w, 'talgwi', p.x + dx, p.y + dy)
      Object.assign(e, {
        st: 'tell',
        hp: 360,
        max: 360,
        tell: 50,
        frame: e.def.sprite[0],
        dir: -Math.sign(dx),
        inv: 0,
      })
      w.enemies.push(e)
    }
  }
  start(practising) {
    this.practising = practising
    this.reset(this.index)
  }
  cue() {
    const k = EXAMPLES[this.index][1][this.n]
    const p = this.w.player
    if (k === '!') return onBeat(p, p.t * 60 * this.w.b.atkSpeed)
    if (k === '*') return p.bounceAt != null && this.w.time - p.bounceAt < 0.26
    return true
  }
  finish(ok, message) {
    this.message = message
    this.ok = ok
    this.hits = this.w.combo
    if (ok) this.cleared.add(this.index)
    this.retry = ok ? 76 : 51
  }
  // Score contacts, not key presses. A correct input that whiffs or a
  // buffered swing during the gold cue can't grant a false clear.
  tryMove(input) {
    const w = this.w,
      p = w.player
    if (this.retry > 0) {
      if (--this.retry === 0) return this.reset(this.index)
      // Leave time to watch the physical result of a hit.
      if (w.frames - this.last < 48 || this.ok) w.step(blankFrame())
      return
    }
    if (!this.started && !input.x && !input.y && !input.pa && !input.pb && !input.pc && !input.pd) return
    this.started = true
    this.age++
    w.step(input)
    const [, seq, , goal] = EXAMPLES[this.index]
    const k = seq[this.n]
    const a = p.st === 'atk' && p.atk
    if (rolls[k] && p.st === 'dodge') {
      if (p.weave?.type !== (goal === 'hammer' ? 'hammer' : rolls[k]))
        return this.finish(false, '방향을 맞춰 회피하자')
    } else if (k === 'G' && p.st === 'grab' && w.run.tally.clutches) {
      // Only the forward clinch out of a strike counts here.
    } else if (k === 'v' && seq[this.n - 1] === 'G' && w.run.tally.ssireum) {
      // A hit on landing finishes this command, not a grab or knee.
    } else if (a && p.swingFrame !== this.last && p.hitSet?.size) {
      this.last = p.swingFrame
      if (!isContact(seq, this.n, a, p))
        return this.finish(
          false,
          k === '!'
            ? '금빛이 번질 때 공격'
            : k === 'B'
              ? '첫 타가 맞으면 점프'
              : rolls[k]
                ? '맞힌 뒤 회피하고 다시 공격'
                : '방향과 공격을 함께 누르자'
        )
    } else return this.wait(seq, p)
    this.flash = this.age
    this.n++
    if (this.n === seq.length)
      return this.finish(!!w.run.tally[goal], w.run.tally[goal] ? '성공' : '다시 한 번!')
  }
  wait(seq, p) {
    const waiting = this.age - this.flash
    if ((this.n && !p.weave && (p.st === 'idle' || p.st === 'walk')) || waiting > (this.n ? 95 : 210))
      this.finish(false, seq[this.n] === '*' ? '바닥에 튈 때 다시 공격' : '맞는 순간 다음 동작을 잇자')
  }
  tick() {
    this.age++
    const w = this.w,
      p = w.player,
      seq = EXAMPLES[this.index][1]
    const complete = this.n === seq.length
    if (this.age >= 410 || (complete && this.age - this.flash > 101)) {
      const base = this.index - (this.index % PER_PAGE)
      return this.reset(base + ((this.index + 1) % PER_PAGE))
    }
    if (this.age < 30 || this.age % 2) return
    const f = blankFrame(),
      key = seq[this.n]
    const afterRoll = rolls[seq[this.n - 1]]
    const ready =
      !this.n ||
      (afterRoll
        ? p.st === 'dodge' && p.t >= (afterRoll === 'pivot' ? 0.18 : 0.09)
        : seq[this.n - 1] === 'G'
          ? p.st === 'grab'
          : p.swingFrame !== this.last && p.hitSet?.size && this.cue())
    if (key && ready) {
      if (key === 'B') f.pb = f.b = true
      else if (rolls[key]) f.pc = f.c = true
      else f.pa = f.a = true
      if (key === '>' || key === 'G') f.x = p.dir
      if (key === '<' || key === 'L') f.x = -p.dir
      if (key === '^') f.y = -1
      if (key === 'v' || key === 'U') f.y = 1
      this.last = p.swingFrame
      this.n++
      this.flash = this.age
    }
    w.step(f)
    w.sounds.length = 0
  }
}
