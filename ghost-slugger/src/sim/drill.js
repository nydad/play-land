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
    this.reset(0)
  }
  reset(index) {
    this.index = index
    this.age = 0
    this.n = 0
    this.last = -1
    this.flash = 0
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
