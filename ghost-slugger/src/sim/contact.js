// A tap should let the next input come out promptly. Reserve the long
// holds and the full screen kick for a clean finish or a boss knockout.
export function contactPause(info, crit, lethal) {
  const a = info.atk
  if (info.kind === 'fly') return info.wall ? 5 : 2
  if (info.returned || info.counter) return 8
  if (info.kind === 'charge') return info.crit ? 10 : info.homer ? 8 : 6
  if (info.kind === 'throw' || info.spike) return 6 + (lethal ? 1 : 0)
  if (a?.branch && !a.hook) return (a.next === 'j3' ? 3 : 2) + Number(!!(crit || lethal))
  if (info.fin || a?.rise) return 4 + Number(!!info.fin) + Number(!!(crit || lethal || info.precise))
  return Math.min(5, Math.ceil((info.hs ?? 5) * 0.56) + Number(!!(crit || lethal)))
}

// Armour responds to how the bat connected. A slide behind the guard, a
// projectile returned to its owner and a body used as a ball matter most.
export function pressure(info, m) {
  const active = m?.signature && !m.punish
  let n = 0.69
  if (info.kind === 'fly' || info.kind === 'reflect') n = 2.45
  else if (info.returned || info.counter) n = 2.65
  else if (info.kind === 'charge') n = info.crit ? 2.25 : 1.56
  else if (info.kind === 'throw' || info.atk?.line || info.spike) n = 1.85
  else if (info.precise) n = 1.55
  else if (info.kind === 'special') n = info.twin ? 1.6 : 0.5
  else if (info.fin) n = 1.05
  else if (info.atk?.rise) n = info.atk.rollUp ? 0.58 : 1.1
  return n * (m?.punish ? 1.72 : active && n < 1.45 ? 0.5 : 1)
}

// One set of fragments per contact, with a shared origin. The renderer
// integrates the trajectories from elapsed time, never the gameplay RNG.
export function shed(w, e, info, dir) {
  if (!(info.fin || info.counter || info.precise || info.kind === 'throw' || info.kind === 'fly')) return
  if (w.frames === e.shedFrame && w.frames !== undefined) return
  const material =
    e.type === 'jeung'
      ? 'straw'
      : e.type === 'onggi' || e.type === 'chef'
        ? 'pot'
        : e.type === 'talgwi' || e.type === 'bigmask' || e.type === 'redmask'
          ? 'mask'
          : e.type === 'mulgwi' || e.type === 'gaeguri' || e.type === 'mackerel'
            ? 'water'
            : e.type === 'chang' || e.type === 'byeolgam' || e.def.shield || e.type === 'bulgasari'
              ? 'iron'
              : null
  if (!material) return
  e.shedFrame = w.frames
  const last = e.hp <= 0
  w.addFx({
    type: 'shed',
    material,
    x: e.x,
    y: e.y,
    z: e.z + e.def.h * (material === 'mask' ? 0.82 : 0.57),
    dir,
    last,
    life: last ? 0.47 : 0.29,
  })
  if (w.frames && w.frames - (w.clatterFrame ?? -30) > 12) {
    w.clatterFrame = w.frames
    w.sfx('scatter', { material, gap: 0.13 })
  }
}
