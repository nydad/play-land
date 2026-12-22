// A grabbed foe, its attack mark, an airborne body's hit set and the HUD
// can all point at the SAME object. Store the references (not four copies).
// Run and its derived build are stored separately by save.js. Construction
// restores player methods, class prototypes, the level and both RNGs.
import { VW } from '../core/util.js'
import { STREET_Y, streetFloor } from './passage.js'
import { ENEMIES, enemyDef } from '../data/enemies.js'
import { StreetWorld, makeStreet } from './street.js'

const OMIT = new Set(['run', 'b', 'blocks', 'room', 'sounds', 'rng', 'fxr', 'tipBox', 'shot'])
export function captureStreet(w) {
  const records = []
  const index = new Map()
  function encode(x) {
    if (x === undefined) return ['u']
    if (typeof x === 'number' && !Number.isFinite(x)) return [String(x)]
    if (!x || typeof x !== 'object') return x
    if (index.has(x)) return [index.get(x)]
    const id = records.length
    index.set(x, id)
    const values = []
    const kind = x instanceof Set ? 's' : Array.isArray(x) ? 'a' : x === w.player ? 'p' : x === w ? 'w' : 'o'
    records.push([kind, values])
    if (kind === 's' || kind === 'a') {
      for (const v of x) values.push(encode(v))
    } else {
      for (const [k, v] of Object.entries(x)) {
        if (
          typeof v === 'function' ||
          (x === w && OMIT.has(k)) ||
          (k === 'def' && v === enemyDef(x.type, x.bounty))
        )
          continue
        values.push([k, encode(v)])
      }
    }
    return [id]
  }
  encode(w)
  return { v: 1, rng: w.rng.s, fxr: w.fxr.s, records }
}

export function restoreStreet(run, snapshot) {
  // Initialisation builds the deterministic road and may roll a field drop.
  const state = run.rng.s,
    pos = run.pos
  const w = new StreetWorld(run)
  run.rng.s = state
  run.pos = pos
  if (!snapshot || snapshot.v !== 1) return w
  const { records } = snapshot
  if (!Array.isArray(records) || records[0]?.[0] !== 'w' || records.length > 20000)
    throw Error('Invalid checkpoint')
  const objs = records.map(([t]) =>
    t === 's' ? new Set() : t === 'a' ? [] : t === 'w' ? w : t === 'p' ? w.player : {}
  )
  const scalars = new Map([
    ['u', undefined],
    ['Infinity', Infinity],
    ['-Infinity', -Infinity],
    ['NaN', NaN],
  ])
  const read = (x) => (Array.isArray(x) ? (typeof x[0] === 'number' ? objs[x[0]] : scalars.get(x[0])) : x)
  for (let i = 0; i < records.length; i++) {
    const [t, values] = records[i]
    const o = objs[i]
    if (t === 's') for (const v of values) o.add(read(v))
    else if (t === 'a') for (const v of values) o.push(read(v))
    else {
      for (const [key, val] of values) {
        if (
          typeof key !== 'string' ||
          key === '__proto__' ||
          key === 'prototype' ||
          key === 'constructor' ||
          typeof o[key] === 'function'
        )
          continue
        o[key] = read(val)
      }
      // A 5.x checkpoint can reference a mounted guard through the wave queue,
      // a target, a flying body or an attack mark. Keep the object, change its role.
      if (o.type === 'rider') {
        o.type = 'byeolgam'
        if (o.frame?.startsWith?.('legion')) o.frame = o.frame.replace('legion', 'vanguard')
      }
      if (o.type && o.affix instanceof Set && Object.hasOwn(ENEMIES, o.type)) {
        o.def = enemyDef(o.type, o.bounty)
        if ((o.type === 'dueok' || o.type === 'wolha') && o.frame?.startsWith('lords'))
          o.frame = o.frame.replace('lords', 'dohwa')
      }
    }
  }
  w.rng.s = snapshot.rng
  w.fxr.s = snapshot.fxr
  // Pre-turn saves use X for the whole district. Keep its objects and
  // gate at their original coordinates until the next district loads.
  if (!w.belt.bends) w.blocks = makeStreet(run, true)
  // 5.1 had single-axis stairs. Preserve its exact object coordinates
  // and checkpoint until the next district starts on the new roads.
  else if (!w.belt.winding) w.blocks = makeStreet(run, false, false)
  // A 5.2 suspend can be midway through a differently grouped wave.
  // Keep its old deck and indices until the next street.
  else if (!w.belt.edition) w.blocks = makeStreet(run, false, true, 5)
  // 6.0 roads were fixed. Rebuild their original waves and slopes for
  // the whole district: a suspended projectile may span two of them.
  else if (w.belt.edition === 6) w.blocks = makeStreet(run, false, true, 6)
  if (!w.belt.wide) {
    // Keep feet, projectiles and the current turn in world space. Only
    // the old bottom two units need clamping to the new floor.
    w.landmark = null
    delete w.player.ride
    delete w.mounts
    w.cam.y += STREET_Y - 90
    w.floor = streetFloor(w.cam.y)
    w.player.y = Math.min(w.player.y, w.floor[1])
    w.right = w.cam.x + VW - (w.left - w.cam.x)
    w.belt.wide = true
  }
  w.room = w.blocks[w.belt.index]
  if (!w.room || !w.player || !w.enemies.every((e) => e.def)) throw Error('Unknown street')
  return w
}
