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
]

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
    const run = new Run({ seed: 113, arcade: true, char: this.char, locked: [] })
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
    for (const dx of index === 0 || index === 2 ? [33, -38] : [31]) {
      const e = spawnEnemy(w, 'talgwi', p.x + dx, p.y)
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
    const seq = EXAMPLES[this.index][1]
    const a = p.st === 'atk' && p.atk
    if (a && p.swingFrame !== this.last && p.hitSet?.size) {
      const k = seq[this.n]
      const matches =
        k === 'A'
          ? this.n
            ? a.chase
            : a.branch
          : k === 'B'
            ? a.vault
            : k === '!'
              ? p.accent && !a.title
              : k === '*'
                ? a.line && !a.airLink
                : k === '<'
                  ? a.hook
                  : k === '>'
                    ? this.index === 0
                      ? a.rush
                      : a.line && a.airLink
                    : k === '^'
                      ? this.n === 1
                        ? a.rise && !a.vault
                        : a.volley
                      : this.n === 1
                        ? a.sweep
                        : a.bound
      this.last = p.swingFrame
      if (!matches)
        return this.finish(
          false,
          k === '!' ? '금빛이 번질 때 공격' : k === 'B' ? '첫 타가 맞으면 점프' : '방향과 공격을 함께 누르자'
        )
      this.flash = this.age
      this.n++
      if (this.n === seq.length) return this.finish(true, '성공')
    }
    const waiting = this.age - this.flash
    if ((this.n && (p.st === 'idle' || p.st === 'walk')) || waiting > (this.n ? 95 : 210))
      this.finish(false, seq[this.n] === '*' ? '바닥에 튈 때 다시 공격' : '맞는 순간 다음 동작을 잇자')
  }
  tick() {
    this.age++
    const w = this.w,
      p = w.player,
      seq = EXAMPLES[this.index][1]
    if (this.age >= 320 || (this.n === seq.length && this.age - this.flash > 101))
      return this.reset((this.index + 1) % EXAMPLES.length)
    if (this.age < 30 || this.age % 2) return
    const f = blankFrame(),
      key = seq[this.n]
    const ready =
      key === '*' ? p.bounceAt != null : key === '!' ? onBeat(p, p.t * 60 * w.b.atkSpeed) : p.hitSet?.size
    if (key && (!this.n || (ready && p.swingFrame !== this.last))) {
      if (key === 'B') f.pb = f.b = true
      else f.pa = f.a = true
      if (key === '>') f.x = p.dir
      if (key === '<') f.x = -p.dir
      if (key === '^') f.y = -1
      if (key === 'v') f.y = 1
      this.last = p.swingFrame
      this.n++
      this.flash = this.age
    }
    w.step(f)
    w.sounds.length = 0
  }
}
