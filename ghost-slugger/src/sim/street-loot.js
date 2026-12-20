// Earn permanent changes to the bat in the lane. Pickups never replace an
// existing move and never ask the player to stop or compare a card hand.
import { CHARMS, charmById, duoById, SCHOOLS } from '../data/charms.js'
import { RELICS, relicById } from '../data/relics.js'
import { availableDuos } from './build.js'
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
  // Finishing Dueok with a home run opens his bat, on the first
  // lieutenant past the stadium. The new bat has no forced HP trade.
  if (run.stage === 2 && index === 3 && !run.isLocked('cursedbat') && !run.relics.includes('club'))
    return { type: 'relic', id: 'club' }
  // Four moves in the first district, two possible fusions across the
  // journey, one trophy per district and one improvement at a time.
  if (index === w.blocks.length - 3) {
    const pool = RELICS.filter(
      (c) => GIFTS.includes(c.id) && !run.relics.includes(c.id) && !run.isLocked(c.id)
    )
    if (pool.length) return { type: 'relic', id: run.rng.pick(pool).id }
  }
  if (![1, 5, 9, 12].includes(index)) return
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
  if (index === 9 && run.stage % 2 === 1 && run.duos.length < 2) {
    const pool = availableDuos(run).filter((d) => !run.isLocked(d.id))
    if (pool.length) return { type: 'duo', id: run.rng.pick(pool).id }
  }
  if (run.stage > 0 && (index === 5 || index === 12)) {
    const slots = run.rng.shuffle([...run.charms]).sort((a, b) => a.lv - b.lv)
    if (slots.length && slots[0].lv < 3) return { type: 'up', id: slots[0].id }
  }
}

export function fieldItem(w, k) {
  if (k.kind !== 'seal') return false
  const { run, player: p } = w
  const gift = k.loot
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
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 24, color, life: 0.46, r: 38 })
  const level = run.owned(gift.id)?.lv
  w.belt.receipt = { text: c.name + (level ? '  LV' + level : ''), color, t: w.time }
  w.sfx('power')
  return true
}
