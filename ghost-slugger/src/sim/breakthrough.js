// Horizontal set pieces. All four use the existing walk, jump, bat and
// throw. Breaking a formation opens space without cancelling a spawn.
import { burn } from './procs.js'
import { clamp, approach, bodyW } from '../core/util.js'
import { setPieceLine } from './teach.js'

const JADE = '#7affe1',
  GOLD = '#ffcd52'
export const PLAYS = {
  banner: { hint: '깃발 든 적부터', note: '깃발 든 적을 띄우거나 던지면 대열이 무너진다' },
  roadblock: { hint: '장벽에 적 던지기', note: '장벽은 배트로 세 번, CHARGE나 던진 적이면 한 번에 깬다' },
  wheel: { hint: '쥐불을 받아쳐라', note: '불깡통을 쳐서 불바퀴를 날리자. 땅에 닿을 때는 위험하다' },
  cub: { hint: '아기 해태를 구하자', note: '울타리를 깨면 아기 해태가 날아가는 적을 받아친다' },
}
const call = (w, text, color = JADE) => {
  w.belt.receipt = { text, color, t: w.time }
}
const meet = (o, a, x, y) => Math.abs(o.x - a.x) < x && Math.abs(o.y - a.y) < y
const target = (w, e) => w.targetable(e) && e.st !== 'grabbed'
function spark(w, a, color = GOLD, n = 33) {
  const { x, y } = a,
    z = (a.z || 0) + 17
  w.addFx({ type: 'ring', x, y, z, r: n, color, life: 0.3 })
  w.addFx({ type: 'spark', x, y, z, dir: 1, color, size: 17, life: 0.22 })
}
function knock(w, e, dmg, dir, launch) {
  w.hit(e, {
    kind: 'fly',
    dir,
    dmg,
    launch,
    hs: 4,
    breaks: true,
    juice: true,
    combo: true,
    proc: true,
    noHooks: true,
  })
}
export function setupPlay(w) {
  const k = w.room.event
  w.play = null
  if (!w.belt.bends || !PLAYS[k]) return
  const v = (w.play = { kind: k, n: 0, next: 0, t: 0, last: -1, until: 0 })
  if (k === 'roadblock') {
    const { at, end } = w.room
    v.posts = [0.28, 0.6, 0.91].map((f, i) => ({
      x: at + Math.max(206 + i * 116, (end - at) * f),
      y: w.floor[0] + [19, 51, 33][i],
      hp: 3,
      art: [8, 9, 9, 10, 9, 10][w.stage],
      index: i,
    }))
  }
  if (k === 'cub') {
    v.posts = [{ x: w.cam.x + 194, y: w.floor[0] + 43, hp: 2, art: 8, index: 0 }]
  }
  if (k === 'wheel') v.next = 0.93
  // the cub's rescue line follows its hint, never stands alone
  v.said = !!setPieceLine(w, k, { text: PLAYS[k].hint, color: GOLD, t: w.time })
}
export function playWave(w) {
  if (w.play?.kind === 'banner' && w.queue.length) w.queue[0].standard = w.wave + 1
}

// A captured flag buys a brief window to press through while the next
// squad is rushing in. Each squad is represented by its own bearer.
export function seize(w, e, info) {
  const v = w.play
  if (!e.standard || v?.kind !== 'banner') return
  if (!e.dead && !info.launch && info.kind !== 'throw' && !info.breaks && e.st !== 'air') return
  const id = e.standard - 1
  e.standard = 0
  v.n++
  v.last = Math.max(v.last, id)
  spark(w, e)
  v.pulse = { x: e.x, y: e.y, source: e }
  surge(w, v, 145)
  w.run.count('standards')
  w.score(525, true)
  w.sfx('haste')
  if (v.n === w.room.waves.length) {
    call(w, '깃발 탈환  +2500', GOLD)
    w.score(2500, true)
  }
}
function surge(w, v, dist) {
  const b = w.belt
  v.until = w.time + 2.45
  b.gate = Math.min(w.room.end, Math.max(b.gate, w.cam.x + dist))
}
export function pressing(w) {
  const v = w.play
  return (
    v &&
    (v.kind === 'banner'
      ? v.last === w.wave
      : v.kind === 'roadblock'
        ? v.n > w.wave || v.n === v.posts.length
        : v.kind === 'wheel' && v.until > w.time)
  )
}
export function postLimit(w) {
  if (w.play?.kind === 'roadblock') {
    const a = w.play.posts.find((o) => o.hp > 0)
    if (a && w.phase === 'fight') return a.x - 121
  }
  return Infinity
}

function breakPost(w, v, a, dmg) {
  a.hp = Math.max(0, a.hp - dmg)
  a.flash = v.t + 0.16
  spark(w, a)
  w.hitstop = Math.max(w.hitstop, a.hp ? 3 : 6)
  if (a.hp) {
    w.sfx('clank')
    return
  }
  v.n++
  w.sfx('heavy')
  w.shake = Math.max(w.shake, 4)
  for (let j = -2; j <= 2; j++) w.addFx({ type: 'dust', x: a.x + j * 11, y: a.y, life: 0.32 })
  w.score(600, true)
  surge(w, v, 240)
  if (v.kind === 'cub') {
    v.cub = { x: a.x, y: a.y, z: 0, dir: -1, rest: v.t + 0.5 }
    w.run.count('cubs')
    if (v.said) call(w, '해태가 적을 받아친다')
    w.sfx('chime')
    return
  }
  w.run.count('gates')
  for (const e of w.enemies)
    if (target(w, e) && e.z < 42 && e.st !== 'air' && meet(e, a, 91, 36))
      knock(w, e, 32, Math.sign(e.x - a.x) || 1, [236, 185])
  if (v.n === v.posts.length) {
    w.belt.gate = w.room.end
    w.spirit(25)
    call(w, '돌파  +2500', GOLD)
    w.score(2500, true)
  }
}

function wheelPosition(a) {
  const u = a.t * 3.76
  a.x = a.base + Math.cos(u) * 42
  a.z = 36 - Math.sin(u) * 32
}
function ignite(w, v, a, dir) {
  a.dir = dir
  a.flight = 0
  a.hits = new Set()
  a.z = 2
  v.n++
  surge(w, v, 240)
  w.sfx('crack')
  w.kick(dir, 4, 6)
  w.hitstop = Math.max(w.hitstop, 5)
  w.run.count('wheels')
  if (v.n <= 3) w.score(500, true)
  spark(w, a)
}
export function batPlay(w, p, x0, x1, atk) {
  const v = w.play
  if (!v || w.phase !== 'fight') return
  function reaches(a) {
    return a.x >= x0 - 11 && a.x <= x1 + 11 && Math.abs(p.y - a.y) <= atk.depth + 10 && !p.hitSet.has(a)
  }
  for (const a of v.posts || []) {
    if (a.hp <= 0 || p.z > 49 || !reaches(a)) continue
    p.hitSet.add(a)
    breakPost(w, v, a, atk.breaks || atk.kind === 'charge' || atk.fin ? 3 : 1)
    return
  }
  const a = v.wheel
  if (a && !a.dir && reaches(a) && p.z < a.z + 34 && p.z + 54 >= a.z) {
    p.hitSet.add(a)
    ignite(w, v, a, p.dir)
  }
}
function stepWheel(w, v, dt) {
  let a = v.wheel
  if (!a) {
    if (v.t < v.next || v.n >= 4) return
    const p = w.player
    a = v.wheel = {
      base: clamp(p.x + (p.x - w.cam.x > 187 ? -66 : 66), w.left + 41, w.right - 41),
      y: clamp(p.y, w.floor[0] + 11, w.floor[1] - 11),
      t: 0,
    }
    w.sfx('whirl')
  }
  a.t += dt
  if (!a.dir) {
    wheelPosition(a)
    const e = w.enemies.find((o) => o.fly && o.st === 'air' && meet(o, a, 20, 16) && Math.abs(o.z - a.z) < 32)
    if (e) ignite(w, v, a, Math.sign(e.vx) || 1)
    else if (a.t > 0.86 && a.z < 20 && w.player.z < 15 && meet(a, w.player, 14, 9) && !a.burn) {
      a.burn = true
      w.hurt(7, null, { indirect: true, dir: Math.sign(w.player.x - a.base) || 1, kb: 82 })
    }
    if (a.t > 5.6 || a.base < w.cam.x - 26) {
      v.wheel = null
      v.next = v.t + 2.7
    }
    return
  }
  a.flight += dt
  a.x += a.dir * 282 * dt
  for (const e of w.enemies) {
    if (!target(w, e) || a.hits.has(e) || e.z > 46 || !meet(e, a, bodyW(e) + 21, 21)) continue
    a.hits.add(e)
    burn(w, e, 6, 1.8)
    knock(w, e, 45, a.dir, [217, 208])
  }
  if (a.flight > 1.7 || a.x > w.right + 52 || a.x < w.left - 52) {
    v.wheel = null
    v.next = v.t + 5
  }
}

// The little haetae waits for a real fly ball. It gives a descending
// opponent one more arc back towards the slugger, leaving deliberate
// spikes, bounce setups and the catcher's throw untouched.
function playable(e) {
  return (
    e.st === 'air' &&
    !e.dead &&
    !e.gone &&
    !e.bounty &&
    e.fly &&
    !e.fly.bound &&
    !e.fly.pitching &&
    !e.fly.catcher &&
    !e.returnedByCub
  )
}
function stepCub(w, v, dt) {
  const h = v.cub,
    p = w.player
  if (!h.target && v.t >= h.rest)
    h.target = w.enemies.find((e) => playable(e) && e.z > 7 && Math.abs(e.vx) > 70 && meet(h, e, 130, 45))
  if (h.target && (!playable(h.target) || h.target.z <= 0)) h.target = null
  const o = h.target
  const x = o ? o.x : clamp(p.x - 32 * p.dir, w.left, w.right)
  const y = o ? o.y : clamp(p.y + 14, ...w.floor)
  if (Math.abs(x - h.x) > 2) h.dir = Math.sign(x - h.x)
  h.running = Math.abs(x - h.x) > 5
  h.x = approach(h.x, x, (o ? 475 : 158) * dt)
  h.y = approach(h.y, y, (o ? 208 : 96) * dt)
  h.z = approach(h.z, o ? clamp(o.z - 4, 0, 29) : 0, 174 * dt)
  if (!o || !meet(h, o, 26, 14) || o.vz >= 0 || Math.abs(o.z - h.z) > 26 || !target(w, o)) return
  const dir = Math.sign(p.x - o.x) || -h.dir
  o.returnedByCub = true
  o.fly.hits = new Set([o])
  o.fly.by = 'cub'
  w.hit(o, {
    kind: 'fly',
    proc: true,
    breaks: true,
    juice: true,
    combo: true,
    dir,
    dmg: 16,
    hs: 6,
    launch: [176, 238],
  })
  h.rest = v.t + 1.7
  h.target = null
  w.sfx('ping')
  w.run.count('cubReturns')
  spark(w, h, JADE)
}

export function stepPlay(w, dt) {
  const v = w.play
  if (!v) return
  v.t += dt
  if (v.kind === 'wheel') return stepWheel(w, v, dt)
  if (v.kind === 'banner') {
    if (v.pulse) {
      const a = v.pulse
      v.pulse = null
      for (const e of w.enemies)
        if (e !== a.source && target(w, e) && e.st === 'move' && meet(a, e, 125, 52)) {
          w.hit(e, {
            kind: 'proc',
            proc: true,
            dmg: 11,
            kb: 95,
            dir: Math.sign(e.x - a.x) || 1,
            stun: 0.78,
            noHooks: true,
          })
        }
    }
    return
  }
  for (const a of v.posts) {
    if (!a.hp) continue
    const fly = w.enemies.find((e) => e.st === 'air' && e.fly && e.z < 53 && meet(e, a, 25, 21))
    if (fly || w.props.some((o) => o.fly && !o.gone && meet(o, a, 24, 18))) breakPost(w, v, a, 3)
    // An unclaimed cub waits at the roadside, not outside the view.
    if (v.kind === 'cub' && a.hp) a.x = Math.max(a.x, w.left + 26)
  }
  if (v.cub) stepCub(w, v, dt)
}
