// The fall is shared by a poise break, a throw and a finishing blow.
// The body is still a target on the ground. The first 0.12 s and the
// whole grounded portion are available to walk in and grapple.
import { approach, clamp } from '../core/util.js'

export function openingTime(e) {
  return (e.rule === 'hide' ? 2 : e.def.boss ? 1.68 : 1.4) + (e.opening?.hold || 0)
}
export function startFall(e, direction, slam = false) {
  e.hidden = false
  e.fallHit = slam
  e.mv = null
  e.vx = slam ? 0 : direction * (e.dead ? 128 : 82)
  e.vy = e.vz = e.z = 0
  e.bob = 0
  e.frame = e.def.fall?.[slam ? 2 : 0] || e.def.hit?.[1] || e.def.sprite[0]
}
export function fallStep(w, e, dt) {
  const t = e.t
  const slammed = e.st === 'slammed'
  const k = clamp((t - 0.12) / 0.34, 0, 1)
  const landing = 0.46
  const rise = (slammed ? 0.56 : openingTime(e)) - 0.33
  const pose = !e.dead && t >= rise ? 3 : slammed || t >= landing ? 2 : k > 0 ? 1 : 0
  e.frame = e.def.fall?.[pose] || e.def.hit?.[[1, 2, 3, 1][pose]] || e.def.sprite[0]
  e.z = slammed ? 0 : 4 * k * (1 - k) * (e.dead ? 29 : 18)
  e.vx = approach(e.vx, 0, dt * (t < landing ? 132 : 420))
  e.vy = 0
  if (t >= landing && !e.fallHit) {
    e.fallHit = true
    e.landT = 0.095
    w.shake = Math.max(w.shake, e.dead ? 10 : 6)
    w.sfx('heavy')
    for (const i of [-2, -1, 1, 2]) w.addFx({ type: 'dust', x: e.x + i * 19, y: e.y, life: 0.32 })
    w.addFx({
      type: 'ring',
      x: e.x,
      y: e.y,
      z: 0,
      life: 0.26,
      r: e.dead ? 66 : 48,
      flat: true,
      color: '#ffcf3f',
    })
  }
  if (!slammed && t > landing && t < landing + 0.15) {
    const b = (t - landing) / 0.15
    e.z = 14 * b * (1 - b)
  }
}
