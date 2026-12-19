// A local role changes the move, not the base fighter's type, health or reward.
export const variants = [
  { name: '역무 까마귀', attack: 'punch', prep: 0.4 },
  { name: '꽃비 자객', attack: 'fan', prep: 0.86, spread: [-17, 17] },
  { name: '금갑 수문장', attack: 'smash', prep: 0.86, trigger: 84, range: 134, depth: 59 },
  { name: '푸른 늑대', attack: 'rush', prep: 0.58, trigger: 213, travel: 251, depth: 28, dash: 0.25 },
]
export const variantNames = variants.map((v) => v.name)
const districts = { 3: 0, 4: 1, 6: 2, 7: 3 }

export function localCast(stage, pack) {
  const id = districts[stage]
  if (id == null) return
  let choices = pack.filter((e) => e.type === id)
  // The bridge opens with melee fighters only. Keep one backup at the rear.
  if (id === 1 && !choices.length) choices = pack.filter((e) => e.type === 0).slice(-1)
  for (const e of choices.slice(0, pack.length >= 5 ? 2 : 1)) e.variant = id
}

// The crow commits to one short sprint per approach. Sidestepping it
// ends the burst and still leaves the full punch warning to react to.
export function crowStep(g, e, dx, dy, dt) {
  if (Math.abs(dx) <= e.reach || Math.abs(dy) > 41) {
    e.burst = 0
    return 1
  }
  if (Math.abs(dx) < 222 && e.burstTurn !== e.turn) {
    e.burstTurn = e.turn
    e.burst = 0.26
    g.effect('dust', e.x, e.y, 0.21, '#72e5ff')
  }
  if (!e.burst) return 1
  e.burst = Math.max(0, e.burst - dt)
  return 2.25
}
