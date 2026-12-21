// Walk a string up to one of its swings, on a foe that takes it or on thin air, and return the
// swing the moment it starts.
const STRING = { j3: ['j2', 'j3'], t4: ['j2', 't3', 't4'] }
const tap = { a: true, pa: true }
export function hit(t, last, lands) {
  const { p, step, add } = t
  if (lands) add(30, 'talgwi', { st: 'move', cd: 99, speed: 0, hp: 4000, max: 4000 })
  step(tap)
  for (let n = 0; n < STRING[last].length; n++) {
    const now = p.atk
    for (let i = 0; i < 90 && p.atk === now; i++) step(i % 6 === 3 ? tap : {})
  }
  return p.atk
}
