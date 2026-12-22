import { Rng } from '../core/util.js'
import { LINEUPS, ALLEYS } from '../data/night.js'
import { ROUTES, CAST, SHAPES, CAPTAINS, EVENTS } from '../data/route.js'
import { encounter, highRoad } from '../data/encounters.js'
import { ENEMIES } from '../data/enemies.js'
import { passage } from '../data/passages.js'
import { road } from '../data/paths.js'

// Seeded separately from attacks, drops and the boss's rule. A continue,
// a different slugger or a different route choice cannot reroute the rest
// of the night. Nothing from this RNG is rolled at a checkpoint.
function lot(run, index) {
  return new Rng(run.seed ^ Math.imul(13 + run.stage, 0xcb9b3c7d) ^ Math.imul(index + 1, 0x6f04fdb7))
}

const volleys = new Set(Array.from('julv7hzo연'))
const weight = (code) => ENEMIES[CAST[code.toLowerCase()]].hp
const rear = (code) => code !== code.toLowerCase()
const packSize = (word) => word.reduce((sum, c) => sum + weight(c), 0)

// Reserve a real appearance for every local, even if it is the only
// appearance of that enemy on the entire route. Keep the first pair
// of lessons and every landmark's opening serve intact.
export function streetScore(run) {
  const s = run.stage
  const scores = ROUTES[s].map((part, i) => encounter(s, i))
  const fork = ALLEYS[s].at
  const locals = new Set()
  const order = ['line', 'rush', 'trap']
  const positions = (i, j) => (scores[i].field && !j) || (!s && !i && j < 2)
  // One spot is replaced by the two alley leads. A rare enemy may have
  // every other appearance in that same alley (the depot's stoker).
  const alleySlot = (i, j, k) => i === fork && !j && k === (scores[i].field === 'stones' ? 1 : 0)
  for (const [i, plan] of scores.entries()) {
    for (const [j, word] of plan.groups.entries())
      if (positions(i, j))
        for (const [k, c] of [...word].entries()) if (!alleySlot(i, j, k)) locals.add(c.toLowerCase())
  }
  // Reserve the first eligible appearance of every local.
  for (let i = 0; i < scores.length; i++) {
    const plan = scores[i]
    const rng = lot(run, i)
    if (i % 3 === 0) rng.shuffle(order)
    const tactic = order[i % 3]
    plan.tactic = tactic
    plan.groups = plan.groups.map((word, j) => {
      if (positions(i, j)) return word
      const chars = Array.from(word)
      const open = []
      for (let k = 0; k < chars.length; k++) {
        const c = chars[k].toLowerCase()
        if (alleySlot(i, j, k)) continue
        if (!locals.has(c)) locals.add(c)
        else if (!rear(chars[k]) && !(k === 0 && (i === fork || plan.field))) open.push(k)
      }
      if (open.length === 0) return word
      const start = packSize(chars)
      const candidates = rng.shuffle([...LINEUPS[s][tactic]])
      const slots = rng
        .shuffle(open)
        .slice(0, 2)
        .sort((a, b) => a - b)
      for (const pair of candidates) {
        const trial = chars.slice()
        for (const [n, k] of slots.entries()) trial[k] = pair[n]
        if (
          trial.join('') === word ||
          Math.abs(packSize(trial) - start) > Math.max(24, start * 0.17) ||
          trial.filter((c) => volleys.has(c.toLowerCase())).length > 2 ||
          slots.some((k) => trial.filter((c) => c.toLowerCase() === trial[k]).length > 2)
        )
          continue
        return trial.join('')
      }
      return word
    })
  }
  return scores
}

// Change where to turn, not the distance budget. An escalator, lift,
// or other continuous landmark still has to connect its own landings.
export function bend(run, i, path, pass, field, at = ALLEYS[run.stage].at, fixed = !run.stage && i < 2) {
  if (!path || fixed || pass?.kind === 'lift') return
  const rng = lot(run, i + 127)
  const choice = run.stitches?.roads?.[run.stage]
  // Keep the same ramp profile before and after the runner commits.
  // Drawing a random direction only on approach shifted the stairs.
  if (i === at) {
    path.dir = choice?.up ? -1 : 1
  } else if (!field && !pass && rng.chance(0.44)) path.dir *= -1
  if (field) return
  const profile = rng.int(0, 2)
  if (profile === 0 || path.height < 74) return
  // A level approach with a late ramp, or a climb followed by a long
  // landing. Keep two-axis input useful even on the short terraces.
  const early = profile === 1
  const x = path.width,
    y = path.height
  path.points = [
    { x: 0, y: 0 },
    { x: Math.round(x * (early ? 0.13 : 0.39)), y: early ? Math.round(y * 0.43) : 0 },
    { x: Math.round(x * (early ? 0.32 : 0.63)), y: Math.round(y * (early ? 0.8 : 0.24)) },
    { x: Math.round(x * (early ? 0.7 : 0.83)), y },
    { x, y },
  ]
}

// These are lead-ins, not scripted attacks. The same tells, caps on
// simultaneous attackers and counters still apply once they arrive.
export function arrange(plan, members, i, opener) {
  if (opener || (plan.field && i === 0) || members.length < 2) return
  const a = members.filter((q) => q.side !== 'L')
  if (a.length < 2) return
  const [first, second] = a
  if (plan.tactic === 'line') {
    second.side = 'R'
    second.lane = first.lane
    second.delay = first.delay + 0.42
  } else if (plan.tactic === 'rush') {
    second.lane = 3 - first.lane
    second.delay = first.delay + 0.09
    if (second.side === 'R' && second.type !== 'byeolgam') second.side = 'B'
  } else if (plan.tactic === 'trap') {
    // Let a lone body land before the bait springs behind it.
    const flank = members.find((q) => q.side === 'L')
    if (flank) flank.delay = Math.max(flank.delay, 0.84)
  }
}

export function dressAlley(run, block) {
  const alley = ALLEYS[run.stage]
  if (!block.alley) return
  const choice = run.stitches?.roads?.[run.stage]
  if (!choice) return
  const up = choice.up
  block.name = up ? alley.high : alley.low
  block.upper = up
  const entries = block.waves[0].list
  // A charging vanguard must remain in front of Inwangsan's cairn.
  const q = entries[block.field === 'stones' ? 1 : 0]
  q.type = CAST[up ? alley.gold : alley.guard]
  q.side = 'R'
  q.lane = up ? 0 : 3
  q.delay = 0.03
  q.affix = []
  q.elite = up
  q.gold = up
  if (up) {
    for (const wave of block.waves.slice(1)) {
      const escort = wave.list.find((m) => m.side !== 'L' && !m.elite && m.type !== 'byeolgam')
      if (escort) escort.side = 'B'
    }
  }
}

// ---------------------------------------------------------------------
// The district shape. A night's whole skeleton comes from its seed and
// nothing else: the rows, their order, the set pieces, the lieutenants
// and every squad. A continue, a slugger or a fork never redraws it.
// The daily board uses the day's seed and plays the same street for all.
const shapeRng = (seed, stage, k) =>
  new Rng((seed ^ Math.imul(stage + 61, 0x2f0b3c91) ^ Math.imul(k + 3, 0x51ed270b)) >>> 0)
const rowsOf = (u) => (Array.isArray(u) ? u : [u])
const landing = (stage, u) => Array.isArray(u) && !!passage(stage, u[0])
const hp = (c) => ENEMIES[CAST[c]].hp
const ranged = (c) => volleys.has(c)
const shooters = new Set(Array.from(volleys, (c) => CAST[c]))

// Who goes for a siege stall: a plain fighter. Troupe members keep their
// own acts; bows, casters, fans and ninjas stay off it, as on the map.
export function canRaid(type) {
  const e = ENEMIES[type]
  return !!e && !e.crew && !shooters.has(type) && !['caster', 'fan', 'ninja'].includes(e.ai)
}

// The quiet stretch before the crowd at the door, in pixels.
export const REST_WIDTH = 1800

// Every way to fill an act with whole units, in street order.
function fills(units, size, keep) {
  const out = []
  const walk = (i, picked, n) => {
    if (n > size) return
    if (n === size) {
      if (keep.every((r) => picked.some((u) => rowsOf(u).includes(r)))) out.push(picked)
      return
    }
    if (i >= units.length) return
    walk(i + 1, [...picked, units[i]], n + rowsOf(units[i]).length)
    walk(i + 1, picked, n)
  }
  walk(0, [], 0)
  return out
}

// Two neighbours on the same street may trade places.
function shuffleAct(rng, stage, units) {
  const list = units.slice()
  for (let i = 0; i + 1 < list.length; i++) {
    const [u, v] = [list[i], list[i + 1]]
    if (Array.isArray(u) || Array.isArray(v)) continue
    if (ROUTES[stage][u].plate !== ROUTES[stage][v].plate || !rng.chance(0.5)) continue
    list[i] = v
    list[i + 1] = u
    i++
  }
  return list
}

// Each lieutenant at most once a night. Eight posts, eight names.
export function captains(seed) {
  const rng = new Rng((seed ^ 0x1ea7c0de) >>> 0)
  const need = SHAPES.map((s) => s.duels)
  const out = need.map(() => [])
  const used = new Set()
  const place = (stage, k) => {
    if (stage === need.length) return true
    if (k === need[stage]) return place(stage + 1, 0)
    for (const id of rng.shuffle(CAPTAINS[stage].slice())) {
      if (used.has(id)) continue
      used.add(id)
      out[stage].push(id)
      if (place(stage, k + 1)) return true
      out[stage].pop()
      used.delete(id)
    }
    return false
  }
  place(0, 0)
  return out
}

// The fork sign asks for a row on level ground (or on a lift, which
// carries the runner). Bring a level block of the act to its end.
const level = (stage, u) => {
  const r = rowsOf(u).at(-1)
  return !road(stage, r) || passage(stage, r)?.kind === 'lift'
}
// It never walks back to a backdrop already left behind.
function approach(stage, units) {
  if (level(stage, units.at(-1))) return units
  const i = units.findLastIndex((u) => !Array.isArray(u) && level(stage, u))
  if (i < 0) return null
  const plate = ROUTES[stage][units[i]].plate
  if (units.slice(i + 1).some((u) => rowsOf(u).some((r) => ROUTES[stage][r].plate !== plate))) return null
  return [...units.slice(0, i), ...units.slice(i + 1), units[i]]
}

function skeleton(seed, stage) {
  const sh = SHAPES[stage]
  const rng = shapeRng(seed, stage, 0)
  const keep = sh.mid != null ? [sh.mid] : []
  const pairs = []
  for (const a of fills(sh.a, sh.take[0], []))
    for (const b of fills(sh.b, sh.take[1], keep)) {
      const n = [...a, ...b].filter((u) => landing(stage, u)).length
      if (n < 1 || n > (sh.landings || 1) || !approach(stage, a)) continue
      const liked = (sh.favor || []).some((r) => [...a, ...b].some((u) => rowsOf(u).includes(r)))
      for (let w = liked ? 3 : 1; w > 0; w--) pairs.push([a, b])
    }
  const [a, b] = rng.pick(pairs)
  const slot = (row, role, unit) => ({ row, role, land: landing(stage, unit) })
  const act = (units) => units.flatMap((u) => rowsOf(u).map((r) => slot(r, 'act', u)))
  return [
    slot(0, 'open'),
    ...act(approach(stage, shuffleAct(rng, stage, a)) || approach(stage, a)),
    slot(ALLEYS[stage].at, 'alley'),
    ...act(shuffleAct(rng, stage, b)),
    slot(sh.rest, 'rest'),
    slot(sh.last, 'last'),
  ]
}

// A siege or a barricade needs level ground; a landmark or a landing
// takes only the courier.
function fits(stage, s, event) {
  const row = s.row
  if (s.land || encounter(stage, row).field) return event === 'courier'
  if (s.role === 'alley') return ['banner', 'cub', 'courier', 'wheel'].includes(event)
  if (event === 'siege' || event === 'roadblock') return !road(stage, row)
  return true
}

// A new face walks in alone (or with its twin) before it joins a squad.
const intro = (c) => (hp(c) < 50 ? c + c : c)
const member = (c, rear = false) => ({ c, rear })

// Squad sizes for a block. A few bodies change places, so one squad
// comes in short and the next one heavy.
function sizes(rng, total, count, moves = 0) {
  const base = Math.floor(total / count)
  const extra = total - base * count
  const out = Array.from({ length: count }, (_, i) => base + (i >= count - extra ? 1 : 0))
  for (let t = 0; t < moves; t++) {
    const i = rng.int(0, count - 1),
      j = rng.int(0, count - 1)
    if (i !== j && out[i] > 2) {
      out[i]--
      out[j]++
    }
  }
  return out
}

// One wave: fodder and its lead. How many of the lead come along changes
// from squad to squad (one with a pack, a pair, half and half), and a
// district does not send the same squad twice while it has another mix
// to try (`used`). Never more than two bows or casters in one wave.
// `both`: some come in from each end of the street.
function wave(rng, F, leads, size, rear, share = 0.34, both = false, used = null) {
  const list = []
  const mix = share * rng.pick([0.6, 1, 1, 1.45])
  // The fodder stays in every squad: a lead takes three in four at most.
  const most = Math.max(1, Math.min(size - 1, Math.floor(size * 0.75)))
  let n = leads.length ? Math.max(1, Math.min(most, Math.round(size * mix))) : 0
  if (used && leads.length) {
    const key = (m) => leads.join('') + size + ':' + m
    const tries = [0, 1, -1, 2, -2, 3, -3].map((d) => n + d).filter((m) => m >= 1 && m <= most)
    n = tries.find((m) => !used.has(key(m))) ?? n
    used.add(key(n))
  }
  for (let i = 0; i < n; i++) list.push(member(leads[i % leads.length]))
  while (list.length < size) list.push(member(F))
  let bows = 0
  for (const q of list) if (ranged(q.c) && ++bows > 2) q.c = F
  rng.shuffle(list)
  for (const q of list) if (rng.chance(q.c === F ? rear : rear * 0.4)) q.rear = true
  if (both && size >= 3) {
    if (list.every((q) => q.rear)) list[0].rear = false
    if (!list.some((q) => q.rear)) list.at(-1).rear = true
  }
  return list
}

// Where the fodder is soft (arcade imps, station porters, fortress
// sentries) a squad brings more of its lead, and the fortress more bodies.
// The market keeps its count: the batter is still learning there.
const PUSH = [2, 3, 3, 4, 4, 10]
const SHARE = [0.5, 0.55, 0.7, 0.5, 0.5, 0.6]
// Bodies in the crowd at the door: from under a minute in the market to a
// minute and a half in the last districts, two for a beginner at the
// fortress. Past the market the bat grows with the street (loaded.js), and
// more bodies are what answers it.
const CROWD = [56, 70, 76, 80, 64, 78]

function squads(rng, stage, s, k, F, L, L2, news, used) {
  const groups = []
  for (const c of news) groups.push(Array.from(c === F ? c + c : intro(c), (x) => member(x)))
  const leads = [L, L2].filter(Boolean)
  // Each squad follows one lead; a second lead takes every other squad.
  const lead = (i) => (leads.length ? [leads[i % leads.length]] : [])
  if (s.role === 'open') {
    if (!stage) {
      // The first lesson: a doll, a polearm and a bow.
      groups.unshift(
        Array.from('t짚t', (x) => member(x)),
        Array.from('짚ku', (x) => member(x))
      )
      groups.push(wave(rng, F, [L], 3, 0), wave(rng, F, ['짚'], 4, 0))
      return groups
    }
    // Three to start; at a cairn its lancer is the third.
    const three = s.field === 'stones' ? F + F : F + F + F
    if (!news.includes(F)) groups.unshift(Array.from(three, (x) => member(x)))
    groups.push(wave(rng, F, leads, 5, 0))
    return groups
  }
  if (s.role === 'last') {
    // The crowd at the door: from both ends, one squad after another.
    const total = CROWD[stage]
    const count = (stage ? 11 : 12) + (stage >= 3 ? 1 : 0)
    for (const [i, n] of sizes(rng, total, count, count).entries())
      groups.push(wave(rng, F, i ? lead(i) : [L], n, i ? 0.42 : 0, 0.5, i > 0, used))
    return groups
  }
  const push = PUSH[stage]
  const led = stage ? 9 : 10 // a lieutenant's block: 10 at the market, 9 past it
  const total =
    s.role === 'alley' ? 12 + push : s.role === 'mid' ? 8 : s.leader ? led : Math.round(10 + 5 * k + push)
  const count = s.role === 'mid' || s.role === 'alley' ? 3 : total >= 14 || s.leader ? 4 : 3
  const left = total - groups.reduce((n, g) => n + g.length, 0)
  const rest = Math.max(1, count - groups.length)
  const siege = s.event === 'siege'
  for (const [i, n] of sizes(rng, Math.max(rest, left), rest, rest).entries())
    groups.push(
      wave(
        rng,
        F,
        lead(i),
        n,
        i ? 0.12 + 0.35 * k : 0,
        siege ? Math.max(0.5, SHARE[stage]) : SHARE[stage],
        false,
        used
      )
    )
  return groups
}

// How many may be on the street at once.
function limitFor(stage, s, k) {
  if (s.role === 'last') return 9
  if (s.role === 'open') return stage ? 5 : 4
  if (s.role === 'alley') return stage >= 2 ? 7 : 6
  if (s.role === 'mid') return 5
  if (s.leader) return stage ? 6 : 5
  return Math.min(8, 4 + Math.round(3.5 * k) + (stage ? 2 : 0))
}

// A district built by an earlier build keeps that build's street until
// it ends: its map was cut to the old length and carries no shape mark.
export const shaped = (run) => !run.map || !!run.map.shape

// Where a drawn night has room for the lucky jar and the shoe thief:
// blocks without a named opponent. The thief walks only the road taken
// after the fork and comes twice, a block apart at least. The jar stays
// clear of the fork, the door and whatever the thief still needs.
export function nightStalls(seed, stage) {
  const { slots, alley } = nightPlans(seed)[stage]
  const free = (s) => !s.leader && s.role !== 'rest'
  const thief = slots.flatMap((s, i) => (i > alley && free(s) ? [i] : []))
  const spaced = (list) => list.some((i) => list.some((j) => j - i >= 2))
  const jar = slots.flatMap((s, i) =>
    i &&
    free(s) &&
    i !== alley &&
    i !== alley - 1 &&
    s.role !== 'last' &&
    spaced(thief.filter((j) => j !== i))
      ? [i]
      : []
  )
  return { jar, thief }
}

// The terraces of a night's street. Every district turns both ways at
// least once; the alley is left out, so the runner's row cannot change
// a turn already in view.
export function nightRoads(run, night) {
  const stage = run.stage
  const paths = night.slots.map((s, i) => {
    const path = road(stage, s.row, !stage && s.row === 1 ? highRoad : undefined)
    if (path && s.role === 'rest' && path.width < REST_WIDTH) {
      // A quiet stretch runs on along the top of its last terrace.
      path.points.push({ x: REST_WIDTH, y: path.points.at(-1).y })
      path.width = REST_WIDTH
    }
    bend(run, i, path, passage(stage, s.row), s.field, night.alley, !stage && s.row < 2)
    return path
  })
  const dirs = new Set(paths.filter((p, i) => p && i !== night.alley).map((p) => p.dir))
  if (dirs.size < 2) {
    const i = paths.findLastIndex(
      (p, j) =>
        p &&
        j !== night.alley &&
        !night.slots[j].land &&
        !night.slots[j].field &&
        (stage || night.slots[j].row > 1)
    )
    if (i >= 0) paths[i].dir *= -1
  }
  return paths
}

const plans = new Map()
export function nightPlans(seed) {
  if (plans.has(seed)) return plans.get(seed)
  const out = drawNight(seed)
  plans.set(seed, out)
  if (plans.size > 16) plans.delete(plans.keys().next().value)
  return out
}

// The whole night, built fresh. Callers read it; nobody writes to it.
export function drawNight(seed) {
  const named = captains(seed)
  const seen = new Set()
  const out = []
  for (let stage = 0; stage < SHAPES.length; stage++) {
    const sh = SHAPES[stage]
    const rng = shapeRng(seed, stage, 1)
    const slots = skeleton(seed, stage)
    const n = slots.length
    const guest = sh.guests ? rng.pick(Array.from(sh.guests)) : null
    const leads = rng.shuffle(Array.from(sh.leads + (guest || '')))
    const F = sh.fodder
    // Lieutenants take the duel rows first, then the latest plain rows.
    const names = named[stage].slice()
    for (const s of slots) {
      const leader = ROUTES[stage][s.row].leader
      if (s.role === 'act' && sh.mid === s.row) {
        s.role = 'mid'
        s.leader = leader
      } else if (s.role === 'act' && ROUTES[stage][s.row].beat === 'duel' && names.length)
        s.leader = names.shift()
    }
    for (let i = n - 3; i > 0 && names.length; i--)
      if (slots[i].role === 'act' && !slots[i].leader && !slots[i].land) slots[i].leader = names.shift()
    // Set pieces from the district's own pool, each at most once.
    const open = slots.filter((s) => (s.role === 'act' && !s.leader) || s.role === 'alley')
    for (const s of slots) if (ROUTES[stage][s.row].event === 'train' && s.role === 'act') s.event = 'train'
    let count = Math.min(open.length, 3 + (stage >= 3 ? 1 : 0))
    for (const event of rng.shuffle(EVENTS[stage].slice())) {
      if (!count) break
      const spot = rng.shuffle(open.filter((s) => !s.event && fits(stage, s, event)))[0]
      if (!spot) continue
      spot.event = event
      count--
    }
    const order = ['line', 'rush', 'trap']
    for (const [i, s] of slots.entries()) {
      if (i % 3 === 0) rng.shuffle(order)
      s.tactic = order[i % 3]
    }
    // Squads. Intros come in street order, one new lead at a time.
    const known = (c) => seen.has(c)
    const used = new Set()
    let prev = null
    for (const [i, s] of slots.entries()) {
      const k = i / (n - 1)
      s.k = k
      // The crowd at the door has no landmark to cut it short.
      s.field = s.role === 'rest' || s.role === 'last' ? null : encounter(stage, s.row).field || null
      s.front = !!s.leader && s.role !== 'mid' && encounter(stage, s.row).front
      s.run = s.role === 'act' && !s.leader && encounter(stage, s.row).run
      if (s.role === 'rest') {
        s.groups = [[{ c: 'goldbag' }]]
        s.limit = 1
        continue
      }
      if (stage === 0 && s.role === 'open') for (const c of 't짚ku') seen.add(c)
      const news = []
      if (!known(F)) news.push(F)
      const fresh = leads.filter((c) => !known(c))
      const old = leads.filter((c) => known(c) && c !== prev)
      let L = null,
        L2 = null
      const teach = s.role === 'open' ? !!stage : s.role === 'act' && !s.leader
      // A siege needs a lead that goes for the stall when the fodder won't.
      const able = s.event === 'siege' && !canRaid(CAST[F]) ? leads.filter((c) => canRaid(CAST[c])) : []
      if (able.length) {
        const pool = able.filter(known)
        L = pool.length ? rng.pick(pool) : able[0]
        if (!known(L)) news.push(L)
      } else if (teach && fresh.length) {
        L = fresh[0]
        news.push(L)
      } else L = rng.pick(old.length ? old : leads.filter(known)) || null
      if (s.role === 'last') {
        // Everyone left comes to the door, the two heaviest leads in front.
        const big = leads.filter(known).sort((a, b) => hp(b) - hp(a))
        ;[L, L2 = null] = big.length ? big : [L]
      }
      // Later in a district a second lead takes every other squad.
      else if (
        s.role === 'act' &&
        !s.leader &&
        !s.field &&
        !able.length &&
        stage &&
        k >= 0.45 &&
        !news.includes(L)
      )
        L2 = rng.pick(old.filter((c) => c !== L)) || null
      if (stage === 0 && L === 'u' && s.role !== 'open') L2 = '짚'
      s.groups = squads(rng, stage, s, k, F, L, L2, news, used)
      if (able.length) {
        // Three at the stall at least: the last squads bring more of the lead.
        const all = s.groups.flat().reverse()
        let need = 3 - all.filter((q) => canRaid(CAST[q.c])).length
        for (const q of all)
          if (need > 0 && q.c === F) {
            q.c = L
            need--
          }
      }
      // From a third of the way in, someone always comes from behind.
      if (k >= 0.3 && s.role !== 'last' && !s.groups.flat().some((q) => q.rear)) {
        const back = s.groups.findLast((g, j) => j && g.some((q) => q.c === F))
        if (back) back.findLast((q) => q.c === F).rear = true
      }
      // A charge into the cairn needs a lancer at the front. The first
      // time, or ahead of a new face, he stands there on his own.
      if (s.field === 'stones') {
        if (news.length || !known('m')) s.groups.unshift([member('m')])
        else s.groups[0].unshift(member('m'))
        seen.add('m')
      }
      for (const c of news) seen.add(c)
      if (L) seen.add(L)
      if (L2) seen.add(L2)
      prev = L
      s.limit = limitFor(stage, s, k)
    }
    out.push({ slots, alley: slots.findIndex((s) => s.role === 'alley'), guest })
  }
  return out
}
