// Rehearse a single boss tell on the real floor. No calls to the scene
// manager, checkpoint store, bestiary or the player's active campaign.
import { Run } from './run.js'
import { StreetWorld } from './street.js'
import { LEFT } from './world.js'
import { VW } from '../core/util.js'
import { blankFrame } from '../core/input.js'
import { gateSignal, lastShadow } from './duel.js'
import { PLAYS } from './showdowns.js'
import { inMark } from './marks.js'

const READY = 55
const opening = [
  '문에 맞춰 줄을 잡고 붉은 줄이 뜨면 피하자',
  '한 걸음 앞에서 치고 다음 공도 준비하자',
  '앞으로 두 번 눌러 달려가서 명부를 차사 발밑으로',
  '빈 줄로 이동한 뒤 금빛 꽃을 쳐서 돌려보내자',
  '빛나는 고철이 떨어지는 줄로 달려가자',
  '첫 그림자를 피하고 마지막 그림자 뒤에 돌탑으로',
]
const miss = [
  '문과 같은 줄을 유지하다가 붉은 줄이 뜨면 피하자',
  '공과 같은 줄에서 배트 길이만큼 미리 공격',
  '명부를 차사에게 남기고 옆줄로 피하자',
  '붉은 줄 사이로 들어가 옆줄의 금빛 꽃을 치자',
  '고철에 다가가 땅에 닿자마자 공격',
  '마지막 그림자가 달릴 때 돌탑 위에 원을 만들자',
]

export class CounterPractice {
  constructor(char, stage) {
    this.char = char
    this.stage = stage
    this.practising = true
    this.hits = 0
    this.reset()
  }
  start(active) {
    this.practising = active
    if (active) this.reset()
  }
  reset() {
    const run = new Run({ char: this.char, stage: this.stage, seed: 37, arcade: true, locked: [] })
    run.demo = true
    // Only the boss room is used. Keep the fixed street, so the rolls
    // that reach the boss do not move with the night's shape.
    delete run.map.shape
    const w = (this.w = new StreetWorld(run))
    const room = w.blocks.at(-1)
    w.cam.x = room.at
    w.left = w.cam.x + LEFT
    w.right = w.cam.x + VW - LEFT
    w.player.x = w.left + 57
    w.props = []
    w.items = []
    w.enterBlock(room.index)
    // Enter normally but skip the walk-in and camera lock between attempts.
    for (let i = 0; !w.boss?.mv && i < 450; i++) w.step(blankFrame())
    this.play = w.boss.mv
    this.move = PLAYS[w.boss.type][0]
    w.sounds.length = 0
    // Don't layer a practice pitch over the attack being taught.
    w.belt.lastPitchAt = w.time + 20
    this.wait = READY
    this.retry = 0
    this.age = 0
    this.ok = false
    this.clue = opening[this.stage]
  }
  get ready() {
    return this.age >= READY
  }
  get progress() {
    return this.retry ? 1 - this.retry / this.wait : Math.min(1, this.age / READY)
  }
  hint() {
    const w = this.w,
      m = this.play,
      p = w.player
    switch (this.move) {
      case 'ram': {
        const sign = gateSignal(w, w.boss)
        if (!sign) return this.clue
        if (!sign.locked) return sign.dir ? sign.text : '줄 유지  ·  붉은 줄이 뜰 때까지'
        return sign.dir
          ? sign.text
          : sign.lined
            ? '성문으로 돌진 중'
            : '줄이 빗나갔다  ·  돌진선 밖에서 기다리자'
      }
      case 'battery': {
        // A second pitch can reach the runner before their first
        // return finds the mound. Always cue the next incoming ball.
        const live = w.shots.filter((s) => s.backfire && !s.gone)
        const back = live.some((s) => s.owner === 'p')
        const ball = live.find((s) => s.owner === 'e' && (p.x - s.x) * s.vx > 0)
        if (!ball) return back ? '되친 공이 돌아가는 중' : opening[1]
        if (Math.abs(ball.y - p.y) > 10) return ball.y < p.y ? '↑ 공과 같은 줄로' : '↓ 공과 같은 줄로'
        // Show the instruction five ticks before the 100-unit line.
        // It leaves 12–18 ticks to react across all four swing speeds.
        if (Math.abs(ball.x - p.x) < 100 + Math.abs(ball.vx) * (5 / 60))
          return back ? '한 번 더  ·  공격' : '공격  ·  받아치기'
        return back ? '다음 공도 온다  ·  다시 준비' : '공이 날아오는 쪽을 보자'
      }
      case 'warrant':
        if (m.latest && inMark(m.latest, w.boss))
          return inMark(m.latest, p) ? '지금 명부 밖으로' : '명부 밖에서 기다리자'
        if (Math.abs(w.boss.x - p.x) <= 50) return '차사 곁에 멈춰서 다음 원을 기다리자'
        return opening[2]
      case 'moon': {
        if (m.wall?.returning) return '금빛 꽃이 돌아가는 중'
        if (m.safe && Math.abs(m.safe - p.y) > 6) return m.safe < p.y ? '↑ 빈 줄로' : '↓ 빈 줄로'
        const flower = w.shots.find((s) => s.petal && !s.gone && s.owner === 'e')
        if (!flower || (flower.x - p.x) * flower.vx >= 0 || Math.abs(flower.x - p.x) > 133)
          return '빈 줄 유지  ·  금빛 꽃을 기다리자'
        return (flower.x < p.x ? '←' : '→') + ' 금빛 꽃을 공격'
      }
      case 'magnet':
        return m.core?.landed ? '빛나는 고철을 공격' : opening[4]
      case 'hunt':
        if (m.mark) {
          if (p.st === 'dodge') return '회피 중'
          return m.mark.t < m.mark.warn - 0.31 ? '흑범이 내려올 때까지 기다리자' : '지금 회피'
        }
        return lastShadow(w.boss) ? '돌탑으로 이동' : '그림자가 달려올 줄을 피하자'
    }
  }
  tryMove(input) {
    const w = this.w,
      m = this.play,
      e = w.boss
    if (this.retry) {
      // A successful read is a real opening. Let the runner follow up
      // against the fallen body before rolling back to the same tell.
      if (this.ok && e && !e.dead && (e.st === 'stagger' || e.st === 'grabbed')) w.step(input)
      if (this.ok && w.run.tally.punishes) this.clue = '추가타 성공!'
      if (!--this.retry) this.reset()
      return
    }
    this.age++
    if (!this.ready) return
    w.step(input)
    const t = w.run.tally
    const broken = this.move === 'ram' ? t.gateCrash : this.move === 'hunt' ? t.tigerCrash : true
    if (!w.stats.hurt && broken && t['read_' + this.move]) {
      this.ok = true
      this.hits++
      this.clue = '다운!  ·  잡기나 강타로 이어 보자'
      this.wait = this.retry = 114
    } else if (w.stats.hurt || e.mv !== m || e.dead || this.age >= 660) {
      this.wait = this.retry = 100
      this.clue = miss[this.stage]
      if (this.move === 'battery' && w.stats.hurt && w.shots.some((s) => s.backfire && s.owner === 'p'))
        this.clue = '첫 공은 성공  ·  두 번째도 한 번 더 공격'
      if (this.move === 'ram' && w.stats.hurt) this.clue = '붉은 줄이 켜지자마자 위아래로 피하자'
      if (this.move === 'hunt' && m.mark?.cairn) this.clue = '돌탑 유도 성공  ·  착지 직전에 회피하자'
      else if (this.move === 'hunt' && w.stats.hurt && !m.mark)
        this.clue = '첫 그림자는 아래로, 다음은 돌탑 쪽으로'
    } else this.clue = this.hint()
  }
}
