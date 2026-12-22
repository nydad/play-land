// Six bosses. Shared rule: JUST DODGE a rush and the boss is left open (stagger).
import { opening, holdOf, gloatOf, hasRead } from './duel.js'
import { callPlay, SIGNATURE } from './showdowns.js'
import { clamp, approach } from '../core/util.js'
import { startFall, fallStep, openingTime } from './knockdown.js'
import { bigBounds } from './enemy.js'
import { tracking, meleeBounds, inMelee } from './marks.js'
import { STAGES } from '../data/stages.js'

// The night's rule for a boss, like a boss blind: one is rolled onto each boss node (sim/run.js
// makeMap) and named on the map and the WARNING card. Each bends a move the boss already has.
export const RULES = {
  hide: { en: 'THICK HIDE', kr: '틈이 드물다. 열리면 오래 간다.' }, // POISE x1.3, OPENING 2.0 s
  fuse: { en: 'SHORT FUSE', kr: 'RAGE가 일찍 온다.' }, // 70% (HEUKBEOM 75% and 40%)
  tempo: { en: 'QUICK TEMPO', kr: '자주 친다. 대신 가볍다.' }, // moves 20% sooner, hits -15%
  muster: { en: 'MUSTER', kr: '졸개를 두 번 부른다.' }, // at 75% as well as at RAGE
  aftershock: { en: 'AFTERSHOCK', kr: '발구르기가 늘 두 번.' },
  hotcorner: { en: 'HOT CORNER', kr: '처음부터 불을 던진다.' },
  highfly: { en: 'HIGH FLY', kr: '내려찍기가 오래 따라온다.' },
  volley: { en: 'FULL VOLLEY', kr: '귀불이 처음부터 다섯 발.' },
  homing: { en: 'HOMING PILLARS', kr: '기둥이 발을 따라온다.' },
  curtain: { en: 'TIGHT CURTAIN', kr: '탄막에 빈 줄이 하나뿐.' },
  fed: { en: 'FED', kr: '한 번 먹고 왔다.' }, // starts one size up
  gut: { en: 'IRON GUT', kr: '고철을 먹으면 확 낫는다.' },
  pack: { en: 'PACK HUNT', kr: '늑대를 처음부터 부른다.' }, // and again at RAGE
  brakes: { en: 'NO BRAKES', kr: 'RAGE부터 두 번 돌진한다.' },
}
export const rulesFor = (type) => BOSSES[type]?.rules || []
// What breaks at each RAGE: the banner's second line, the pieces and the sound.
const BREAKS = {
  jangseung: [['DOUBLE STOMP', 'wood', 'shatter']],
  dueok: [['FIREBALL', 'wood', 'crack']],
  chasa: [['FULL VOLLEY', 'paper', 'mooncrack']],
  wolha: [['PETAL STORM', 'petal', 'glass']],
  bulgasari: [['SCRAP RAIN', 'iron', 'scraprage']],
  heukbeom: [
    ['TRIPLE CLAW', 'stone', 'rockfall'],
    ['TIGER FIRE', 'iron', 'thunder'],
  ],
}
const rule = (e, id) => e.rule === id
// seconds a countered boss stays down past a normal knockdown (view/bossbreak.js shows the stars)
export const READ_HOLD = 2.2

export function bossInit(w, e) {
  // the street fight has its own, longer bar (data/enemies.js streetHp)
  if (w.belt && e.def.streetHp) e.hp = e.max = Math.round((e.max * e.def.streetHp) / e.def.hp)
  e.phase = 1
  e.moveCd = w.belt ? 0.65 : 1.0
  e.poise = 0
  e.poiseMax = Math.max(140, e.max * 0.11)
  e.grow = 0
  e.mv = null
  e.history = []
  e.st = 'enter'
  e.scale = 1
  e.summons = 0
  e.rule = w.room.rule || null
  // its school weakness (data/stages.js weak), read by procs.dmgMul
  e.weak = STAGES.find((s) => s.boss === e.type)?.weak || null
  if (rule(e, 'hide')) e.poiseMax *= 1.3
  if (rule(e, 'tempo')) e.dmgMul *= 0.85
  if (rule(e, 'fed')) {
    e.grow = 1
    e.scale = 1.08
  }
}
// a summon is due at RAGE; MUSTER adds one at 75%, PACK HUNT one from the start
const summonDue = (e) =>
  (e.phase >= 2 ? 1 : 0) + (rule(e, 'muster') && e.hp < e.max * 0.75 ? 1 : 0) + (rule(e, 'pack') ? 1 : 0) >
  e.summons

const P = (w) => w.player
const dmg = (e, n) => Math.round(n * e.dmgMul * (1 + 0.07 * (e.grow || 0)) * (e.phase >= 2 ? 1.08 : 1))
// a boss with its own curve (B.tells, per phase) winds up slower early and sharper late
const tellMul = (e, w) =>
  e.tellMul * (BOSSES[e.def.ai]?.tells?.[e.phase - 1] ?? (e.phase >= 3 ? 0.78 : e.phase === 2 ? 0.88 : 1))

function warn(w, e, t) {
  w.addFx({
    type: 'warn',
    from: e,
    move: e.mv,
    x: e.x,
    y: e.y,
    z: e.def.h * e.scale + 8,
    life: t,
    color: '#ff4a5a',
  })
  w.sfx('tell')
}
function lane(w, e, t, len = 480) {
  w.hazards.push({
    kind: 'lane',
    from: e,
    move: e.mv,
    x: e.x,
    y: e.y,
    dir: e.dir,
    len,
    life: t + 1 / 60,
    t: 0,
    follow: null,
    color: '#ff4a5a',
  })
}
// one melee hit per move step
function melee(w, e, range, depth, d, o = {}) {
  // A reflected counter can kill the boss during hurt(), clearing e.mv.
  const move = e.mv
  if (!move || move.hit) return
  const p = P(w)
  if (inMelee(o.bounds || meleeBounds(e, range, depth), p) && p.z < (o.high ?? 26 + 12 * (e.scale || 1))) {
    if (w.hurt(dmg(e, d), e, { dir: e.dir, kb: o.kb ?? 110, down: o.down })) move.hit = true
  }
}
// A chain can turn between swings. The direction, reach and floor mark of a
// single swing stay locked until it ends, even if the player rolls through.
// cue: the sound that marks this boss's most dangerous move, apart from the shared tell
const CLUB = {
  cue: 'heft',
  stop: true,
  tells: [0.55, 0.36, 0.44],
  reach: 62,
  depth: 15,
  active: 0.13,
  recovery: 0.7,
  dmg: [9, 14],
  kb: [90, 180],
}
const SWIPE = {
  cue: 'ironclaw',
  tells: [0.5, 0.3],
  reach: 58,
  depth: 15,
  active: 0.14,
  recovery: 0.6,
  dmg: [11, 11],
  kb: [120, 120],
}
// stop: a swing that lands ends the chain; it lets you get up
const CLAW = {
  stop: true,
  tells: [0.42, 0.24, 0.3],
  reach: 56,
  depth: 14,
  active: 0.12,
  recovery: 0.55,
  dmg: [10, 14],
  kb: [90, 170],
}
function comboSwing(w, e, p, m, move, count = move.tells.length) {
  const i = m.step >> 1
  e.vx = e.vy = 0
  if (i >= count) return rec(e, m, move.recovery)
  if (m.step % 2 === 0) {
    e.frame = e.def.sprite[2]
    if (once(m)) {
      const was = e.dir
      face(e, p)
      m.windup = Math.max(was === e.dir ? 0.2 : 0.28, move.tells[i] * tellMul(e, w))
      m.strike = meleeBounds(e, move.reach * (move === SWIPE ? e.scale : 1), move.depth, 0)
      warn(w, e, m.windup)
      if (i === 0 && move.cue) w.sfx(move.cue, { dur: m.windup })
      // the cleanup hitter taps his club twice before the big one
      if (i === 0 && move === CLUB) w.sfx('clack')
      m.hit = false
    }
    if (m.t > m.windup) next(m)
  } else {
    e.frame = e.def.sprite[3]
    if (once(m)) w.sfx('foeswing', { pitch: move === CLUB ? 0.55 : 0.7, big: true })
    const last = Number(i === count - 1)
    melee(w, e, move.reach, move.depth, move.dmg[last], { bounds: m.strike, kb: move.kb[last], down: !!last })
    if (m.t > move.active) {
      const landed = m.hit
      m.strike = null
      next(m)
      if (landed && move.stop) m.step = count * 2
    }
  }
}
function shock(w, e, o = {}) {
  w.hazards.push({
    kind: 'shock',
    x: e.x,
    y: e.y,
    r: o.r0 ?? e.def.w,
    speed: o.speed ?? 175,
    max: o.max ?? 300,
    dirs: [-1, 1],
    dmg: dmg(e, o.dmg ?? 11),
    life: 3,
    t: 0,
    from: e,
    down: o.down,
  })
  w.sfx('stomp')
  w.shake = Math.max(w.shake, 7)
}
function orb(w, e, x, y, vx, vy, d, o = {}) {
  w.shots.push({
    volley: w.volley(e),
    owner: 'e',
    kind: o.kind || 'ghostfire',
    x,
    y,
    z: o.z ?? 34,
    vx: vx * (w.run.gate >= 9 ? 1.2 : 1),
    vy,
    vz: 0,
    r: o.r ?? 6,
    dmg: dmg(e, d),
    life: o.life ?? 5,
    reflect: o.reflect ?? true,
    from: e,
    color: o.color || '#7dffb0',
  })
}
function summon(w, e, type, n) {
  for (let i = 0; i < n; i++) {
    const m = w.spawn({ type, side: i % 2 ? 'L' : 'R' })
    m.cd = 1 + i * 0.5
  }
  w.sfx('roar')
}
function puff(w, x, y, color) {
  w.addFx({ type: 'puff', x, y, z: 40, life: 0.35, color })
}

// ------------------------------------------------------------------
const BOSSES = {
  jangseung: {
    pace: 1.15,
    approach: 52,
    // the first boss gloats longest: a beginner gets hit most, and this is time to hit back
    gloat: 1.8,
    moves: {
      punch: { cond: (e, p, dx) => dx < 64, w: 3 },
      stomp: { w: 2 },
      charge: { cond: (e, p, dx) => dx > 100, w: 2 },
      summon: { cond: summonDue, w: 6 },
    },
    rules: ['muster', 'aftershock', 'hide'],
    run: {
      punch(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            warn(w, e, 0.62 * tellMul(e, w))
            w.sfx('rumble')
          }
          if (m.t > 0.62 * tellMul(e, w)) next(m)
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          e.vx = e.dir * 120
          if (once(m)) w.sfx('foeswing', { pitch: 0.7, big: true })
          melee(w, e, 60, 15, 13, { down: true, kb: 170 })
          if (m.t > 0.14) next(m)
        } else return rec(e, m, 0.75)
      },
      stomp(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          const wind = 0.85 * tellMul(e, w)
          if (once(m)) {
            warn(w, e, wind)
            w.sfx('quakeTell')
            w.hazards.push({ kind: 'quakeTell', from: e, move: m, x: e.x, y: e.y, t: 0, life: wind + 1 / 60 })
          }
          e.bob = 10 * Math.sin(Math.PI * Math.min(1, m.t / wind))
          if (m.t >= wind) {
            next(m)
            e.frame = e.def.sprite[3]
            e.landT = 0.13
            shock(w, e, { dmg: 11 })
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          const twice = e.phase >= 2 || rule(e, 'aftershock')
          if (twice && !m.echo) {
            m.echo = true
            w.hazards.push({ kind: 'quakeTell', from: e, move: m, x: e.x, y: e.y, t: 0, life: 0.45 + 1 / 60 })
            w.sfx('quakeTell')
          }
          if (twice && m.t > 0.45 && !m.second) {
            m.second = true
            shock(w, e, { dmg: 11, speed: 210 })
          }
          if (m.t > (twice ? 0.7 : 0.3)) next(m)
        } else return rec(e, m, 0.8)
      },
      charge(w, e, p, m, dt) {
        return rush(w, e, p, m, dt, { tell: 0.78, speed: 290, d: 14 })
      },
      summon(w, e, p, m) {
        if (once(m)) {
          e.summons++
          summon(w, e, 'talgwi', 2)
        }
        e.frame = e.def.sprite[2]
        if (m.t > 0.8) return true
      },
    },
  },
  dueok: {
    pace: 0.95,
    approach: 56,
    // after pitching from the far side he runs back in to swing
    close: { moves: ['battery', 'fire'], t: 2.2, reach: 56, speed: 2.4 },
    moves: {
      club: { cond: (e, p, dx) => dx < 72, w: 3 },
      tackle: { cond: (e, p, dx) => dx > 80, w: 2 },
      leap: { w: 1.4 },
      fire: { cond: (e, p, dx) => (rule(e, 'hotcorner') ? dx > 40 : e.phase >= 2 && dx > 90), w: 2 },
    },
    rules: ['hotcorner', 'highfly', 'tempo'],
    run: {
      club(w, e, p, m) {
        return comboSwing(w, e, p, m, CLUB)
      },
      tackle(w, e, p, m, dt) {
        return rush(w, e, p, m, dt, { tell: 0.62, speed: 360, d: 15 })
      },
      leap(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (m.t > 0.35 * tellMul(e, w)) {
            next(m)
            e.vz = 640
            w.sfx('jump')
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[1]
          e.z += e.vz * dt
          if (e.z > 300) {
            next(m)
            m.mark = {
              kind: 'slam',
              move: m,
              x: clamp(p.x, ...bigBounds(w, e)),
              y: p.y,
              r: 38,
              warn: 0.95,
              dmg: dmg(e, 18),
              life: 2,
              t: 0,
              from: e,
            }
            w.hazards.push(m.mark)
          }
        } else if (m.step === 2) {
          // the marker tracks for a while, then locks (HIGH FLY: longer)
          if (m.t < (rule(e, 'highfly') ? 0.72 : 0.55)) {
            m.mark.x += clamp(p.x - m.mark.x, -200 * dt, 200 * dt)
            m.mark.y += clamp(p.y - m.mark.y, -90 * dt, 90 * dt)
          }
          // it comes down where its whole body fits on the screen, so the ring is where it lands
          m.mark.x = clamp(m.mark.x, ...bigBounds(w, e))
          e.x = m.mark.x
          e.y = m.mark.y
          if (m.t > m.mark.warn - 0.12) {
            e.z = Math.max(0, e.z - 2600 * dt)
          }
          if (m.mark.fired) {
            e.z = 0
            next(m)
            shock(w, e, { max: 130, dmg: 9, speed: 220 })
          }
        } else return rec(e, m, 0.9)
      },
      fire(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) warn(w, e, 0.5)
          if (m.t > 0.5) {
            face(e, p)
            for (const dy of [-18, 0, 18])
              orb(w, e, e.x + e.dir * 20, clamp(p.y + dy, w.floor[0], w.floor[1]), e.dir * 92, 0, 12, {
                color: '#ff7a3d',
                r: 7,
              })
            w.sfx('fire')
            next(m)
          }
        } else return rec(e, m, 0.8)
      },
    },
  },
  chasa: {
    pace: 1.0,
    keep: 120,
    moves: {
      rope: { cond: (e, p, dx, al) => dx > 70 && dx < 280, w: 2.2 },
      volley: { w: 2 },
      blink: { w: 1.5 },
      slash: { cond: (e, p, dx) => dx < 56, w: 3 },
      summon: { cond: summonDue, w: 6 },
    },
    rules: ['muster', 'volley', 'fuse'],
    run: {
      rope(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            face(e, p)
            e.y = clamp(p.y, w.floor[0], w.floor[1])
            lane(w, e, 0.7 * tellMul(e, w), 300)
            warn(w, e, 0.7 * tellMul(e, w))
          }
          if (m.t > 0.7 * tellMul(e, w)) {
            next(m)
            e.pullDone = false
            m.rope = {
              kind: 'rope',
              move: m,
              x: e.x,
              y: e.y,
              dir: e.dir,
              len: 10,
              speed: 460,
              max: 320,
              dmg: dmg(e, 10),
              life: 2,
              t: 0,
              from: e,
            }
            w.hazards.push(m.rope)
            w.sfx('shoot')
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          if (e.pullDone) {
            next(m)
            m.hit = false
          } else if (m.rope.gone || m.t > 1.2) return rec(e, m, 0.6)
        } else if (m.step === 2) {
          e.frame = e.def.sprite[2]
          if (m.t > 0.18) next(m)
        } else if (m.step === 3) {
          e.frame = e.def.sprite[3]
          if (once(m)) w.sfx('foeswing', { pitch: 0.7, big: true })
          melee(w, e, 50, 14, 14, { down: true, kb: 160 })
          if (m.t > 0.15) next(m)
        } else return rec(e, m, 0.7)
      },
      volley(w, e, p, m) {
        const n = e.phase >= 2 || rule(e, 'volley') ? 5 : 3
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) warn(w, e, 0.55 * tellMul(e, w))
          if (m.t > 0.55 * tellMul(e, w)) next(m)
        } else if (m.step <= n) {
          e.frame = e.def.sprite[3]
          if (once(m)) {
            face(e, p)
            const dy = (m.step - 1 - (n - 1) / 2) * 13
            orb(w, e, e.x + e.dir * 16, clamp(p.y + dy, w.floor[0], w.floor[1]), e.dir * 120, 0, 10)
            w.sfx('shoot')
          }
          if (m.t > 0.17) next(m)
        } else return rec(e, m, 0.7)
      },
      blink(w, e, p, m) {
        if (m.step === 0) {
          if (once(m)) {
            puff(w, e.x, e.y, '#4fb4ff')
            w.sfx('reaperblink')
          }
          e.hidden = true
          if (m.t > 0.35) {
            e.x = clamp(p.x - p.dir * 40, ...bigBounds(w, e))
            e.y = p.y
            face(e, p)
            e.hidden = false
            puff(w, e.x, e.y, '#4fb4ff')
            warn(w, e, 0.44 * tellMul(e, w))
            next(m)
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[2]
          if (m.t > 0.44 * tellMul(e, w)) next(m)
        } else if (m.step === 2) {
          e.frame = e.def.sprite[3]
          e.vx = e.dir * 160
          if (once(m)) w.sfx('foeswing', { pitch: 0.7, big: true })
          melee(w, e, 50, 14, 13, { kb: 140 })
          if (m.t > 0.15) next(m)
        } else return rec(e, m, 0.65)
      },
      slash(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            face(e, p)
            warn(w, e, 0.45 * tellMul(e, w))
          }
          if (m.t > 0.45 * tellMul(e, w)) next(m)
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          if (once(m)) w.sfx('foeswing', { pitch: 0.7, big: true })
          melee(w, e, 50, 14, 12, { kb: 130 })
          if (m.t > 0.14) next(m)
        } else return rec(e, m, 0.6)
      },
      summon(w, e, p, m) {
        if (once(m)) {
          e.summons++
          summon(w, e, 'jeoseung', 2)
        }
        e.frame = e.def.sprite[2]
        if (m.t > 0.8) return true
      },
    },
  },
  wolha: {
    pace: 1.15,
    keep: 112,
    gloat: 1.4,
    // after a volley she blinks in to arm's length and stays a beat
    close: { moves: ['fan', 'curtain', 'pillars', 'moon'], t: 2.4, reach: 42, speed: 1.3, blink: true },
    moves: {
      fan: { w: 3 },
      curtain: { w: 1.4 },
      pillars: { w: 1.6 },
      blink: {
        cond: (e, p, dx, al, w) => dx < 80 && w.time > (e.blinkCd || 0) && !(e.closeIn > w.time),
        w: 1.6,
      },
      slap: { cond: (e, p, dx) => dx < 50, w: 2.4 },
    },
    rules: ['homing', 'curtain', 'tempo'],
    run: {
      fan(w, e, p, m) {
        const reps = e.phase >= 2 ? 2 : 1
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) warn(w, e, 0.6 * tellMul(e, w))
          if (m.t > 0.6 * tellMul(e, w)) next(m)
        } else if (m.step <= reps) {
          e.frame = e.def.sprite[3]
          if (once(m)) {
            face(e, p)
            const base = (p.y - e.y) * 0.5
            const n = e.phase >= 2 ? 2 : 1
            for (let i = -n; i <= n; i++)
              orb(w, e, e.x + e.dir * 18, e.y, e.dir * 135, base + i * (n > 1 ? 30 : 36), 9, {
                kind: 'petal',
                color: '#ff8ad0',
                r: 5,
              })
            w.sfx('shoot')
          }
          if (m.t > 0.42) next(m)
        } else return rec(e, m, 0.6)
      },
      curtain(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            warn(w, e, 0.7)
            w.sfx('pitchwind', { dur: 0.7 })
            const [lo, hi] = bigBounds(w, e)
            e.x = e.x < w.midX ? lo : hi
            face(e, p)
          }
          if (m.t > 0.7) next(m)
        } else if (m.step <= (e.phase >= 2 ? 3 : 2)) {
          e.frame = e.def.sprite[3]
          if (once(m)) {
            const lanes = 5
            const gap = Math.floor(w.rng.next() * lanes)
            for (let i = 0; i < lanes; i++) {
              if (i === gap || (e.phase < 2 && !rule(e, 'curtain') && i === (gap + 1) % lanes)) continue
              const y = w.floor[0] + 4 + ((w.floor[1] - w.floor[0] - 8) * i) / (lanes - 1)
              orb(w, e, e.x + e.dir * 10, y, e.dir * 105, 0, 11, {
                kind: 'orb',
                reflect: false,
                color: '#c47bff',
                r: 7,
                z: 26,
              })
            }
            w.sfx('fire')
          }
          if (m.t > 1.1) next(m)
        } else return rec(e, m, 0.5)
      },
      pillars(w, e, p, m, dt) {
        const n = e.phase >= 2 ? 5 : 3
        // HOMING PILLARS: each ring creeps after her feet for the first half of its wind-up
        if (rule(e, 'homing'))
          for (const h of (m.pils ||= []))
            if (tracking(h)) {
              h.x += clamp(p.x - h.x, -110 * dt, 110 * dt)
              h.y += clamp(p.y - h.y, -50 * dt, 50 * dt)
            }
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) warn(w, e, 0.4)
          if (m.t > 0.4) next(m)
        } else if (m.step <= n) {
          e.frame = e.def.sprite[3]
          if (once(m)) {
            const h = {
              kind: 'pillar',
              x: p.x + p.vx * 0.3,
              y: p.y,
              r: 18,
              warn: 0.85,
              dmg: dmg(e, 13),
              life: 1.2,
              t: 0,
              from: e,
            }
            w.hazards.push(h)
            ;(m.pils ||= []).push(h)
          }
          if (m.t > 0.32) next(m)
        } else return rec(e, m, 0.5)
      },
      blink(w, e, p, m) {
        if (once(m)) {
          puff(w, e.x, e.y, '#c47bff')
          e.blinkCd = w.time + 5
        }
        e.hidden = m.t < 0.3
        if (m.t > 0.3 && !m.done) {
          m.done = true
          const [lo, hi] = bigBounds(w, e)
          e.x = p.x < w.midX ? Math.max(lo, hi - 20) : Math.min(hi, lo + 20)
          e.y = clamp(p.y + w.rng.range(-20, 20), w.floor[0], w.floor[1])
          puff(w, e.x, e.y, '#c47bff')
        }
        // she lands with her guard down for a beat
        if (m.t > 0.3) e.frame = e.def.sprite[0]
        if (m.t > 0.85) return true
      },
      slap(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            face(e, p)
            warn(w, e, 0.4 * tellMul(e, w))
          }
          if (m.t > 0.4 * tellMul(e, w)) next(m)
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          if (once(m)) w.sfx('foeswing', { pitch: 0.7, big: true })
          melee(w, e, 46, 13, 10, { kb: 200 })
          if (m.t > 0.14) next(m)
        } else return rec(e, m, 0.4)
      },
    },
  },
  bulgasari: {
    pace: 1.05,
    approach: 58,
    gloat: 1.2,
    moves: {
      swipe: { cond: (e, p, dx) => dx < 66, w: 3 },
      roll: { cond: (e, p, dx) => dx > 90, w: 2 },
      pound: { w: 1.6 },
      scrap: { cond: (e, p, dx, al, w) => e.grow < 3 && !w.hazards.some((h) => h.kind === 'scrap'), w: 2.2 },
      eat: {
        cond: (e, p, dx, al, w) => e.grow < 3 && w.hazards.some((h) => h.kind === 'scrap' && h.landed),
        w: 2.6,
      },
    },
    rules: ['fed', 'gut', 'hide'],
    run: {
      swipe(w, e, p, m) {
        return comboSwing(w, e, p, m, SWIPE)
      },
      roll(w, e, p, m, dt) {
        return rush(w, e, p, m, dt, { tell: 0.66, speed: 320, d: 16 })
      },
      pound(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          const t = 0.8 * tellMul(e, w)
          if (once(m)) {
            warn(w, e, t)
            // the floor shows where the fists land for the whole wind-up
            w.hazards.push({
              kind: 'slam',
              move: m,
              x: e.x,
              y: e.y,
              r: 44 * e.scale,
              warn: t,
              dmg: dmg(e, 14),
              life: t + 0.3,
              t: 0,
              from: e,
            })
          }
          if (m.t + dt >= t) {
            e.frame = e.def.sprite[3]
            next(m)
            shock(w, e, { dmg: 12, speed: 200, r0: 44 * e.scale })
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          if (m.t > 0.35) next(m)
        } else return rec(e, m, 0.8)
      },
      scrap(w, e, p, m) {
        e.frame = e.def.sprite[2]
        if (once(m)) {
          w.sfx('roar')
          const [lo, hi] = bigBounds(w, e)
          // SCRAP RAIN from its RAGE: five pieces, more to eat and more to bat back at it
          for (let i = 0; i < (e.phase >= 2 ? 5 : 3); i++)
            w.hazards.push({
              kind: 'scrap',
              r: 16,
              ry: 8,
              x: i === 0 ? clamp(p.x, w.left + 14, w.right - 14) : w.rng.range(lo, hi),
              y: i === 0 ? p.y : w.rng.range(w.floor[0] + 6, w.floor[1] - 6),
              life: 30,
              t: 0,
              drop: 0.6 + i * 0.3,
              from: e,
            })
        }
        if (m.t > 0.9) return true
      },
      eat(w, e, p, m, dt) {
        if (m.spat) return rec(e, m, 1.0)
        if (e.grow >= 3) return true
        // The piece at the mouth is the only one that can heal this bite.
        // A bat that breaks it earns a punish window, even with more iron on the floor.
        const s =
          m.meal ??
          w.hazards
            .filter((h) => h.kind === 'scrap' && h.landed && !h.gone)
            .sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0]
        if (!s) return true
        if (m.meal && (s.gone || !w.hazards.includes(s))) {
          // Break the marked scrap mid-bite to earn the same OPENING as a perfect dodge.
          if (s.batted) e.forceStagger = true
          m.spat = true
          m.t = 0
          e.vx = e.vy = 0
          return
        }
        if (m.step === 0) {
          // a scrap by the wall is reached for from where its body can stand
          const dx = clamp(s.x, ...bigBounds(w, e)) - e.x,
            dy = s.y - e.y
          e.vx = Math.sign(dx) * e.speed * 1.6
          e.vy = Math.sign(dy) * e.speed
          e.dir = Math.sign(dx) || e.dir
          walk(e, dt)
          if (Math.abs(dx) < 10 && Math.abs(dy) < 6) {
            m.meal = s
            next(m)
          }
          if (m.t > 4) return true
        } else {
          e.vx = 0
          e.vy = 0
          e.frame = e.def.sprite[m.t % 0.3 < 0.15 ? 2 : 3]
          // on fire it cannot keep iron down: the scrap comes back up in pieces, and it stands there
          if (e.burn > 0 && m.t > 0.35) {
            s.gone = true
            w.pop(e.x, e.y - e.def.h * e.scale - 10, 'SPAT', '#ff8a3d', { big: true })
            w.sfx('break')
            for (let i = 0; i < 6; i++)
              w.addFx({
                type: 'chip',
                x: e.x + e.dir * 18,
                y: e.y,
                z: e.def.h * e.scale * 0.6,
                vx: e.dir * w.fxr.range(30, 120),
                vy: w.fxr.range(-140, -40),
                grav: 400,
                life: 0.6,
                color: i % 2 ? '#9aa0a8' : '#ff8a3d',
              })
            m.spat = true
            return
          }
          if (m.t > 1.1) {
            s.gone = true
            e.grow = Math.min(3, e.grow + 1)
            e.scale = 1 + e.grow * 0.08
            e.hp = Math.min(e.max, e.hp + Math.round(e.max * (rule(e, 'gut') ? 0.06 : 0.03)))
            w.pop(e.x, e.y - e.def.h * e.scale - 10, 'POWER UP', '#ff4a5a', { big: true })
            w.sfx('power')
            return true
          }
        }
      },
    },
  },
  heukbeom: {
    pace: 0.8,
    approach: 54,
    // the long fight: it lets you up after a hit instead of piling on, and winds up slow,
    // until FINAL RAGE
    gloat: [2, 2, 1.2],
    tells: [1.12, 0.88, 0.7],
    moves: {
      claw: { cond: (e, p, dx) => dx < 70, w: 3 },
      rush: { cond: (e, p, dx) => dx > (rule(e, 'brakes') ? 40 : 70), w: 2.4 },
      pounce: { w: 1.6 },
      roar: { cond: (e, p, dx) => dx < 110, w: 1.2 },
      fire: { cond: (e) => e.phase >= 3, w: 2 },
      summon: { cond: summonDue, w: 6 },
    },
    rules: ['pack', 'brakes', 'fuse'],
    run: {
      claw(w, e, p, m) {
        return comboSwing(w, e, p, m, CLAW, e.phase >= 2 ? 3 : 2)
      },
      rush(w, e, p, m, dt) {
        const r = rush(w, e, p, m, dt, { tell: 0.55, speed: 460, d: 17 })
        if (r && e.phase >= (rule(e, 'brakes') ? 2 : 3) && !m.again && !e.stagger) {
          m.again = true
          m.step = 0
          m.t = 0
          m.seen = -1
          m.hit = false
          m.tellOverride = 0.35
          return false
        }
        return r
      },
      pounce(w, e, p, m, dt) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            face(e, p)
            m.mark = {
              kind: 'slam',
              move: m,
              x: clamp(p.x, ...bigBounds(w, e)),
              y: p.y,
              r: 32,
              warn: 0.45 * tellMul(e, w) + 0.45 + 1 / 60,
              dmg: dmg(e, 12),
              life: 2,
              t: 0,
              from: e,
            }
            w.hazards.push(m.mark)
          }
          if (m.t > 0.45 * tellMul(e, w)) {
            next(m)
            m.sx = e.x
            m.sy = e.y
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[1]
          const k = Math.min(1, m.t / 0.45)
          e.x = m.sx + (m.mark.x - m.sx) * k
          e.y = m.sy + (m.mark.y - m.sy) * k
          e.z = Math.sin(k * Math.PI) * 90
          if (m.mark.fired || k >= 1) {
            e.z = 0
            next(m)
          }
        } else return rec(e, m, 0.7)
      },
      roar(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) warn(w, e, 0.5 * tellMul(e, w))
          if (m.t > 0.5 * tellMul(e, w)) {
            next(m)
            w.sfx('roar')
            shock(w, e, { max: 110, dmg: 8, speed: 260, r0: 10 })
            w.shake = 10
          }
        } else if (m.step === 1) {
          e.frame = e.def.sprite[3]
          if (m.t > 0.4) next(m)
        } else return rec(e, m, 0.6)
      },
      fire(w, e, p, m) {
        if (m.step === 0) {
          e.frame = e.def.sprite[2]
          if (once(m)) {
            // Both volleys commit to the same side and opening. A runner who
            // crosses the tell can punish from behind without a blind turn.
            face(e, p)
            const gap = Math.floor(w.rng.next() * 5)
            m.fire = { dir: e.dir, rows: [] }
            for (let i = 0; i < 5; i++) {
              if (i !== gap) m.fire.rows.push(w.floor[0] + 4 + ((w.floor[1] - w.floor[0] - 8) * i) / 4)
            }
            warn(w, e, 0.55)
          }
          if (m.t > 0.55) next(m)
        } else if (m.step <= 2) {
          e.frame = e.def.sprite[3]
          if (once(m)) {
            const { dir, rows } = m.fire
            for (const y of rows) {
              orb(w, e, e.x + dir * 10, y, dir * 150, 0, 13, {
                kind: 'orb',
                reflect: false,
                color: '#ff3a5a',
                r: 7,
                z: 24,
              })
            }
            w.sfx('fire')
          }
          if (m.t > 0.9) next(m)
        } else return rec(e, m, 0.5)
      },
      summon(w, e, p, m) {
        if (once(m)) {
          e.summons++
          summon(w, e, 'wolf', 2)
        }
        e.frame = e.def.sprite[2]
        if (m.t > 0.8) return true
      },
    },
  },
}

// generic lane rush, used by several bosses
function rush(w, e, p, m, dt, o) {
  const tell = (m.tellOverride ?? o.tell) * tellMul(e, w)
  if (m.step === 0) {
    e.frame = e.def.sprite[2]
    if (once(m)) {
      face(e, p)
      e.y += clamp(p.y - e.y, -16, 16)
      lane(w, e, tell)
      warn(w, e, tell)
    }
    if (m.t > tell) {
      next(m)
      e.mv.rush = true
      w.sfx('foeswing', { pitch: 0.6, big: true })
    }
  } else if (m.step === 1) {
    e.frame = e.def.sprite[3]
    e.vx = e.dir * o.speed
    e.vy = 0
    if (Math.floor(m.t * 60) % 2 === 0)
      w.addFx({
        type: 'after',
        x: e.x,
        y: e.y,
        z: e.z,
        frame: e.frame,
        dir: e.dir,
        life: 0.16,
        color: '#ff4a5a',
        scale: e.scale,
      })
    melee(w, e, e.def.w + 16, 12, o.d, { down: true, kb: 200 })
    const past = (e.x - p.x) * e.dir > 70
    // the wall is where its sprite meets the edge of the arena, not where its feet do
    const [lo, hi] = bigBounds(w, e)
    const wall = (e.dir < 0 && e.x <= lo + 1) || (e.dir > 0 && e.x >= hi - 1)
    if (wall || (past && m.t > 0.25) || m.t > 1.6) {
      next(m)
      m.rush = false
      if (wall) {
        w.shake = Math.max(w.shake, 6)
        w.sfx('heavy')
      }
    }
  } else {
    e.vx = approach(e.vx, 0, 900 * dt)
    return rec(e, m, 0.75)
  }
}
function next(m) {
  m.step++
  m.t = 0
  m.hit = false
}
// true on the first frame of each step
function once(m) {
  if (m.seen === m.step) return false
  m.seen = m.step
  return true
}
function rec(e, m, t) {
  e.frame = e.def.sprite[0]
  e.vx = 0
  m.punish = true
  if (m.t > t) return true
}
function face(e, p) {
  e.dir = Math.sign(p.x - e.x) || e.dir
}
// GLOAT, seen for the whole of it: head thrown back and shoulders shaking where it stands, and
// between the steps when it struts back in. No wind-up looks like it.
function laugh(e) {
  if (e.vx || e.vy) {
    if (e.frame === e.def.sprite[0]) e.frame = e.def.fall[0]
  } else {
    e.frame = e.def.fall[0]
    e.bob = (Math.floor(e.t * 9) % 2) * 2
  }
}
// stride, pass, stride, pass, with the passing beats a pixel higher
function walk(e, dt) {
  e.walk = (e.walk || 0) + dt * 7
  const beat = Math.floor(e.walk) % 4
  e.frame = e.def.sprite[beat % 2 ? 0 : 1]
  e.bob = beat % 2 ? 1 : 0
}

// The entrance on the street, about a second and a half with the fight live: the boss walks in under
// the WARNING tape (view/warning.js) for TAPE seconds, plants as the tape goes, is named, and
// stands a beat. It cannot be hit and does nothing until that is over (World.targetable).
export const TAPE = 1.15
const POSE = 0.4

export function updateBoss(w, e, dt) {
  const p = P(w)
  const B = BOSSES[e.def.ai]
  if (e.dead) {
    fallStep(w, e, dt)
    e.x = clamp(e.x + e.vx * dt, ...bigBounds(w, e))
    if (e.t > 0.78 && e.t < 2 && Math.floor(e.t * 8) !== Math.floor((e.t - dt) * 8)) {
      w.addFx({
        type: 'burst',
        x: e.x + w.fxr.range(-24, 24),
        y: e.y + w.fxr.range(-4, 4),
        z: w.fxr.range(4, e.def.h * 0.4),
        r: 18,
        life: 0.3,
        color: w.fxr.pick(['#ffffff', '#ffcf3f', '#ff6a3d']),
      })
      w.sfx('blast', { n: Math.floor(e.t * 8) - 6 })
    }
    // and the last one takes the body with it
    if (e.t >= 2 && e.t - dt < 2) {
      w.addFx({ type: 'burst', x: e.x, y: e.y, z: 12, r: 44, life: 0.4, color: '#ff6a3d' })
      w.sfx('burst')
      w.shake = Math.max(w.shake, 7)
    }
    if (e.t > 2.2) e.gone = true
    return
  }
  e.poise = Math.max(0, e.poise - e.poiseMax * (w.belt ? 0.064 : 0.1) * dt)
  e.flinch = Math.max(0, (e.flinch || 0) - dt)
  // phases
  const frac = e.hp / e.max
  const fuse = rule(e, 'fuse')
  const target =
    e.def.ai === 'heukbeom'
      ? frac < (fuse ? 0.4 : 0.3)
        ? 3
        : frac < (fuse ? 0.75 : 0.62)
          ? 2
          : 1
      : frac < (fuse ? 0.7 : 0.5)
        ? 2
        : 1
  // A scripted sequence owns its count, speed and escape lane until
  // it ends. Crossing a health threshold must never shorten a live tell
  // or reinterpret a pounce as the beginning of another shadow rush.
  // One phase at a time, a beat apart: a knockdown that crosses two lines
  // still shows both breaks and both banners.
  if (
    target > e.phase &&
    !(w.time - e.rageAt < 1.5) &&
    (e.st === 'move' || (e.st === 'mv' && !e.mv?.signature))
  ) {
    e.phase++
    e.rageAt = w.time
    // A piece of it comes off (view/bossbreak.js) and the banner names the one new thing it does.
    const [sub, material, sound] = BREAKS[e.type]?.[e.phase - 2] || []
    w.say(e.phase === 3 ? 'FINAL RAGE' : 'RAGE', '#ff4a5a', sub || null, 1.4)
    if (material)
      w.addFx({
        type: 'shed',
        material,
        x: e.x,
        y: e.y,
        z: e.def.h * e.scale * 0.85,
        dir: -e.dir,
        life: 0.6,
        last: true,
      })
    if (sound) w.sfx(sound)
    w.hitstop = Math.max(w.hitstop, 8)
    w.sfx('roar')
    w.shake = 10
    w.flash = 0.5
    w.flashColor = '#ff2040'
    e.moveCd = Math.min(e.moveCd, 0.4)
  }
  if (e.forceStagger || (e.poise >= e.poiseMax && e.st !== 'stagger' && e.st !== 'enter')) {
    // a broken moon drops her out of her curtain in front of you, not across the arena
    if (w.belt && e.forceStagger && e.mv?.id === 'moon') {
      puff(w, e.x, e.y, '#ff8ad0')
      e.x = clamp(p.x + (Math.sign(e.x - p.x) || 1) * 64, ...bigBounds(w, e))
      puff(w, e.x, e.y, '#ff8ad0')
    }
    if (w.belt) opening(w, e)
    // countered, it stays down longer (knockdown.js openingTime): the read is where the fight is won
    if (e.opening?.cue) e.opening.hold = holdOf(e, READ_HOLD)
    e.forceStagger = e.gloat = false
    e.poise = 0
    e.st = 'stagger'
    e.t = 0
    startFall(e, Math.sign(e.x - p.x) || -e.dir)
    if (!w.belt) w.pop(e.x, e.y - e.def.h * e.scale - 8, 'OPENING!', '#ffe14d', { big: true })
    w.sfx('break')
  }
  switch (e.st) {
    case 'enter': {
      const [lo, hi] = bigBounds(w, e)
      const tx = e.x > w.midX ? hi : lo
      const far = Math.abs(tx - e.x)
      const tape = w.belt?.warning > 0 ? w.belt.warning : 0
      if (e.planted) {
        e.vx = 0
        e.frame = e.def.sprite[0]
        if (e.t < POSE) break
      } else {
        // every boss gets there as the tape goes, a heavy one no later than a quick one
        e.vx = Math.sign(tx - e.x) * (tape > dt ? Math.min(110, far / tape) : e.speed)
        e.dir = -Math.sign(e.x - w.midX) || -1
        walk(e, dt)
        if (far >= 4 || tape > 0) break
        if (w.belt) {
          e.planted = true
          e.t = 0
          e.vx = 0
          w.say(w.stage === 5 ? 'FINAL BOSS' : 'BOSS', '#ff4a5a', e.def.en + '  ' + e.def.name, 1.8)
          w.sfx('stomp')
          w.shake = Math.max(w.shake, 5)
          for (const i of [-1, 1]) w.addFx({ type: 'dust', x: e.x + i * 16, y: e.y, life: 0.32 })
          break
        }
      }
      e.st = 'move'
      e.t = 0
      e.vx = 0
      e.dir = Math.sign(p.x - e.x) || -1
      break
    }
    case 'slammed':
      fallStep(w, e, dt)
      if (e.t > 0.56) {
        e.st = 'move'
        e.t = 0
        e.moveCd = 0.22
      }
      break
    case 'stagger':
      fallStep(w, e, dt)
      if (e.t > openingTime(e)) {
        e.st = 'move'
        e.t = 0
        e.moveCd = 0.4
        e.poise = 0
        e.poiseLock = w.time + 3
        // shaking it off pushes you away (no damage), so an opening has an end
        const r = 58 * e.scale
        // A recovery push is optional. Never turn a lethal knockdown into 'hurt',
        // pull an airborne slugger to the ground, or cancel an invulnerable dodge.
        if (
          !p.dying &&
          p.hp > 0 &&
          p.inv <= 0 &&
          p.z === 0 &&
          p.st !== 'dead' &&
          p.st !== 'out' &&
          Math.abs(p.x - e.x) < r &&
          Math.abs(p.y - e.y) < 18
        ) {
          p.stagger(Math.sign(p.x - e.x) || 1, 200)
          p.inv = Math.max(p.inv, 0.3)
        }
        w.addFx({ type: 'ring', x: e.x, y: e.y, z: 10, life: 0.3, color: '#fff6e0', r: r, flat: true })
        w.sfx('stomp')
      }
      break
    case 'move': {
      e.moveCd -= dt
      face(e, p)
      const dx = Math.abs(p.x - e.x)
      // positioning; after a volley a keep-away boss comes in close for a beat (B.close)
      const close = e.closeIn > w.time
      // it walks in without a move until it is at arm's length
      if (close && dx > B.close.reach + 8) e.moveCd = Math.max(e.moveCd, 0.05)
      // a gloating one holds its ground instead of backing off
      if (B.keep && !close && !e.gloat) {
        const s = e.x < p.x ? -1 : 1
        const [lo, hi] = bigBounds(w, e)
        let tx = p.x + s * B.keep
        if (tx < lo || tx > hi) tx = p.x - s * B.keep
        tx = clamp(tx, lo, hi)
        e.vx = Math.abs(tx - e.x) > 8 ? Math.sign(tx - e.x) * e.speed : 0
      } else
        e.vx =
          dx > (close ? B.close.reach : B.approach)
            ? Math.sign(p.x - e.x) * e.speed * (close ? B.close.speed : 1)
            : 0
      e.vy = Math.abs(p.y - e.y) > 3 ? Math.sign(p.y - e.y) * e.speed * 0.6 : 0
      // the first beat of a gloat it laughs where it stands (unless it is running back in)
      if (e.gloat && !close && e.t < 0.5) e.vx = e.vy = 0
      if (e.vx || e.vy) walk(e, dt)
      else e.frame = e.def.sprite[0]
      if (e.gloat) laugh(e)
      const playerDown = p.st === 'down' || p.st === 'knock' || p.st === 'out' || p.st === 'dead'
      if (e.moveCd <= 0 && !playerDown) {
        const al = Math.abs(p.y - e.y)
        const opts = Object.entries(B.moves).filter(([k, mv]) => !mv.cond || mv.cond(e, p, dx, al, w))
        const recent = e.history.slice(-2)
        const script = w.belt && callPlay(e, new Set(opts.map(([k]) => k)))
        const pick =
          script ||
          w.rng.weighted(
            opts.map(([k, mv]) => [
              k,
              mv.w * (recent.filter((r) => r === k).length >= 2 ? 0.1 : recent.includes(k) ? 0.5 : 1),
            ])
          )
        e.history.push(pick)
        e.mv = { id: pick, step: 0, t: 0, hit: false, signature: !!SIGNATURE[pick], hurt0: w.stats.hurt }
        e.gloat = false
        e.st = 'mv'
        e.t = 0
        e.vx = 0
        e.vy = 0
      }
      break
    }
    case 'mv': {
      const m = e.mv
      const done = (SIGNATURE[m.id] || B.run[m.id])(w, e, p, m, dt)
      if (e.dead || e.mv !== m) return
      m.t += dt
      if (done) {
        if (B.close?.moves.includes(m.id)) {
          e.closeIn = w.time + B.close.t
          if (B.close.blink && w.belt && Math.abs(p.x - e.x) > B.close.reach + 8) {
            puff(w, e.x, e.y, '#ff8ad0')
            e.x = clamp(p.x + (Math.sign(e.x - p.x) || 1) * B.close.reach, ...bigBounds(w, e))
            puff(w, e.x, e.y, '#ff8ad0')
            w.sfx('blink')
          }
        }
        e.st = 'move'
        e.t = 0
        e.mv = null
        e.hidden = false
        e.moveCd =
          B.pace *
          (e.phase >= 3 ? 0.45 : e.phase === 2 ? 0.65 : 1) *
          (w.belt ? 0.68 + w.rng.next() * 0.25 : 0.7 + w.rng.next() * 0.6) *
          (rule(e, 'tempo') ? 0.8 : 1) *
          (w.run.casual ? 1.4 : 1)
        // a move that landed: it takes a breath before the next one, and gloats through it with
        // its guard down (duel.js gloatOf)
        // (one that has read the swing keeps its guard up instead)
        const landed = w.stats.hurt > m.hurt0 && !hasRead(e)
        e.gloat = landed && gloatOf(e) > 0
        e.gloatHit = false
        // (a bigger word up at the time: the next one says it)
        if (e.gloat && !e.gloatTold)
          e.gloatTold = !!w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 8, 'OPEN', '#ffed7d', { few: 1 })
        if (landed) e.moveCd += B.gloat?.[e.phase - 1] ?? B.gloat ?? 0.8
      }
      break
    }
  }
  // the whole sprite stays on the screen (enemy.js bigStep also keeps it off the player)
  if (e.st !== 'enter') e.x = clamp(e.x, ...bigBounds(w, e))
}
