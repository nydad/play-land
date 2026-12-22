// Earn permanent changes to the bat in the lane. Pickups never replace an
// existing move and never ask the player to stop or compare a card hand.
import { clamp, Rng } from '../core/util.js'
import { CHARMS, charmById, duoById, SCHOOLS } from '../data/charms.js'
import { RELICS, relicById } from '../data/relics.js'
import { availableDuos } from './build.js'
import { HER_RUN, vanish } from './crew.js'
import { roadGift, bossLine, taken } from './treasures.js'
// a street begun before the pair (belt.pairs) keeps its one drop out of these
const GIFTS = [
  'claw',
  'gloves',
  'spikes',
  'mitt',
  'beads',
  'ball',
  'tape',
  'pouch',
  'kunai',
  'soda',
  'crane',
  'horn',
  'bell',
  'coin',
  'mask',
  'bento',
  'star',
  'fang',
]
const SLOTS = ['bat', 'swing', 'dodge', 'special']
export function selectLoot(w) {
  const { run, room } = w
  if (room.kind === 'boss') return
  const index = room.index
  // A shaped night is shorter: the same four stops, closer together.
  const shaped = w.blocks.some((b) => b.crowd)
  const [a, b, c, d] = shaped ? [1, 3, 5, 7] : [1, 5, 9, 12]
  const captain = shaped ? room.leader && !w.blocks.some((q) => q.leader && q.index < index) : index === 3
  // Finishing Dueok with a home run opens his bat, on the first
  // lieutenant past the stadium. The new bat has no forced HP trade.
  if (run.stage === 2 && captain && !run.isLocked('cursedbat') && !run.relics.includes('club'))
    return { type: 'relic', id: 'club' }
  // Four moves in the first district, two possible fusions across the
  // journey, one trophy per district and one improvement at a time.
  if (index === w.blocks.length - 3) {
    if (w.belt.pairs) return roadGift(w) || levelUp(run)
    const pool = RELICS.filter(
      (c) => GIFTS.includes(c.id) && !run.relics.includes(c.id) && !run.isLocked(c.id)
    )
    if (pool.length) return { type: 'relic', id: run.rng.pick(pool).id }
  }
  if (![a, b, c, d].includes(index)) return
  const empty = SLOTS.find((slot) => !run.inSlot(slot))
  if (empty) {
    const pool = CHARMS.filter((c) => c.slot === empty && !run.isLocked(c.id))
    if (pool.length) {
      const c = run.rng.pick(pool)
      const roll = run.rng.next()
      const epic = 0.08 * (run.meta.rare || 0)
      return {
        type: 'charm',
        id: c.id,
        r: roll < epic ? 2 : roll < epic + 0.2 + 0.13 * (run.meta.luck || 0) ? 1 : 0,
      }
    }
  }
  if (index === c && run.stage % 2 === 1 && run.duos.length < 2) {
    const pool = availableDuos(run).filter((d) => !run.isLocked(d.id))
    if (pool.length) return { type: 'duo', id: run.rng.pick(pool).id }
  }
  if (run.stage > 0 && (index === b || index === d)) return levelUp(run)
}
function levelUp(run) {
  const slots = run.rng.shuffle([...run.charms]).sort((a, b) => a.lv - b.lv)
  if (slots.length && slots[0].lv < 3) return { type: 'up', id: slots[0].id }
}

// There are at most four splits in an ordinary run, one per empty
// slot. The two charms have the same rarity. The offer uses its own RNG
// so walking the other row cannot reroll the next formation or trophy.
export function dropSeal(w, x, y) {
  const gift = w.belt.loot
  if (!gift) return
  w.belt.loot = null
  const slot = charmById[gift.id]?.slot
  const options =
    gift.type === 'charm' && w.belt.edition >= 6
      ? CHARMS.filter((c) => c.slot === slot && c.id !== gift.id && !w.run.isLocked(c.id))
      : []
  if (!options.length) {
    w.drop(clamp(x, w.left, w.right), y, 'seal')
    w.pickups.at(-1).loot = gift
    return
  }
  const rng = new Rng(w.run.seed ^ ((w.room.index + 1) * 125713 + (w.stage + 1) * 127))
  const second = { ...gift, id: rng.pick(options).id }
  const p = w.player
  const at = clamp(p.x + 129, w.left + 35, w.right - 19)
  const top = w.floor[0] + 17,
    bottom = w.floor[1] - 13
  const close = p.y <= (top + bottom) * 0.5 ? top : bottom
  function spawn(loot, row) {
    w.drop(at, row, 'seal')
    const k = w.pickups.at(-1)
    Object.assign(k, { loot, y: row, z: 13, vz: 145, vx: 0, catchAt: 0.26 })
    return k
  }
  const a = spawn(gift, close)
  const b = spawn(second, close === top ? bottom : top)
  a.pair = b
  b.pair = a
  b.other = true
  w.sfx('chime')
}

// The pair before a boss: on the two rows at the end of the quiet road, up once the coin runner is
// out of the way, with this many seconds of her own running to read both. About 500 px.
export const READ = 2.95
export const readAhead = (w) => READ * HER_RUN * w.b.speed
const ROWS = [17, 72]
// on the ground, waiting for her: not the one already on its way into her hand
export const onRoad = (k) => k.road != null && !k.magnet && !k.gone
export function roadStep(w) {
  const { belt: b, player: p } = w
  const x = Math.max(w.room.end - 20, p.x + 180)
  if (b.loot?.road && x - p.x <= readAhead(w) && !w.queue.length) {
    // the runner, if she is still batting it about: its time is up, and hers to read is not cut short
    const late = w.enemies.find((e) => e.type === 'goldbag' && !e.dead && !e.gone)
    if (late?.st !== 'grabbed') {
      if (late) vanish(w, late)
      layRoad(w, x)
    }
  }
  // each keeps its row of the floor as the street climbs, so both can always be walked
  for (const k of w.pickups) if (onRoad(k)) k.y = w.floor[0] + k.road
}
function layRoad(w, x) {
  const p = w.player,
    gift = w.belt.loot
  w.belt.loot = null
  const near = p.y - w.floor[0] <= (ROWS[0] + ROWS[1]) / 2 ? 0 : 1
  const lay = (id, road) => {
    const k = { kind: 'seal', x, y: w.floor[0] + road, z: 0, vx: 0, vz: 0, t: 0, catchAt: 0.26, value: 0 }
    Object.assign(k, { loot: { type: relicById[id] ? 'relic' : 'duo', id }, road })
    w.pickups.push(k)
    return k
  }
  const a = lay(gift.id, ROWS[near])
  if (gift.or) {
    a.pair = lay(gift.or, ROWS[1 - near])
    Object.assign(a.pair, { pair: a, other: true })
  }
  w.sfx('chime')
  bossLine(w)
}

// At an exact tie, highlight only the original drop. The sign and
// the collection test use the same tie break even after a reload.
export function closerSeal(k, y) {
  const a = Math.abs(k.y - y),
    b = Math.abs(k.pair.y - y)
  return a === b ? !k.other : a < b
}

// At the point of passing, take the nearer lane, even on a diagonal.
// No waiting for a selection. A stationary player receives the nearer
// one too. The pair is retained by identity across a mid-air checkpoint.
export function passSeal(w, k) {
  const b = k.pair,
    p = w.player
  // on the road nothing is taken for her: she runs through one, or stands and reads
  if (k.road != null) {
    if (k.other || !onRoad(k) || p.dying || p.x < k.x - 8) return
    const one = !b || closerSeal(k, p.y) ? k : b
    const left = one === k ? b : k
    if (left) leave(w, left)
    one.magnet = true
    one.pair = null
    return
  }
  if (!b || k.other || b.gone || k.gone || p.dying) return
  if (k.t < 0.26 || (!k.magnet && !b.magnet && p.x < k.x - 8 && k.t < 2.6)) return
  const first = closerSeal(k, p.y)
  const chosen = first ? k : b
  const left = first ? b : k
  left.gone = true
  chosen.magnet = true
  chosen.pair = left.pair = null
}

// the one of a pair she ran past; a treasure left on the road goes to the back of the queue
function leave(w, k) {
  k.gone = true
  if (k.road != null) w.run.passed = [...(w.run.passed || []), k.loot.id]
}

export function fieldItem(w, k) {
  if (k.kind !== 'seal') return false
  const { run, player: p } = w
  const gift = k.loot
  if (k.pair) leave(w, k.pair)
  if (k.other) run.count('otherRow')
  const c = charmById[gift.id] || relicById[gift.id] || duoById[gift.id]
  const spares = w.b.dodges
  run.hp = p.hp
  run.take(gift)
  w.b = run.build
  p.hp = run.hp
  p.dodges += w.b.dodges - spares
  if (gift.id === 'bell') {
    p.shield = 1
    p.ironUntil = 0
  }
  const color = SCHOOLS[c.school]?.color || '#ffcf3f'
  if (k.road != null) taken(w, gift)
  else w.addFx({ type: 'ring', x: p.x, y: p.y, z: 24, color, life: 0.46, r: 38 })
  const level = run.owned(gift.id)?.lv
  const receipt = { text: c.name + (level ? '  LV' + level : ''), color, t: w.time, life: 1.95 }
  const b = w.belt
  if (b.bypass && b.receipt && w.time - b.receipt.t < 1.45) b.nextReceipt = receipt
  else b.receipt = receipt
  w.sfx('power')
  return true
}
