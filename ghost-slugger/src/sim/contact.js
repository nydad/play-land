// The jabs stay short so the next press comes out at once and climb to 4f (3f, 4f, and 4f for
// TAEJIN's third). The swing that ends the string holds 8f, and the hit that knocks a ghost out
// holds 2f more.
export function contactPause(info, crit, lethal) {
  // a loaded ghost goes off like a clean hit, whatever sent it; down a row of them only the first
  // body on body holds the street (loaded.js)
  if (info.sent) {
    const n = contactPause({ ...info, sent: false }, crit, lethal)
    return info.kind !== 'fly' ? Math.max(n, 8) : info.row > 1 ? 0 : n
  }
  const a = info.atk
  const ko = lethal ? 2 : 0
  if (info.caught) return 5 + ko
  if (info.kind === 'fly') return info.wall ? 5 : 2
  if (info.returned || info.counter) return 8 + ko
  if (info.kind === 'charge') return (info.crit ? 11 : info.homer ? 9 : 7) + ko
  if (info.kind === 'throw' || info.spike) return 7 + ko
  if (a?.branch && !a.hook) return (a.next === 'j3' || a.next === 't4' ? 4 : 3) + Number(!!crit) + ko
  if (info.fin) return 8 + Number(!!(crit || info.precise)) + ko
  if (a?.rise) return 5 + Number(!!(crit || info.precise)) + ko
  return Math.min(5, Math.ceil((info.hs ?? 5) * 0.56) + Number(!!crit)) + ko
}

// In a pile-up the freezes stack into a slideshow: every ghost the swing meets stops the whole
// street again. Two rules keep a crowd moving:
//  - the count is the ghosts a real blow met in the last half second (a burn tick is no blow),
//    or those within CROWD_REACH of her less two, whichever is more (World.crowd). At three the
//    freeze is 3/4, at four 3/5, at five or more half, never under 2f;
//  - in a dense fight (that count at three, or five or more ghosts up) the blows share a budget
//    of frozen frames over the last FREEZE_SPAN (World.frozenN counts every freeze in it): a jab
//    gets what is left of 14, a string ender or a heavy blow of 20, a knockout of 24, so the jabs
//    give way first. A boss arena is a little looser (FREEZE_ARENA). Under 2f left is none at
//    all: the ghost still flashes and shakes (view/world.js), and the street keeps running.
// SWEET SPOT, the JUST returns, counters, a boss going down and HOME RUN keep theirs (the caller
// skips them).
export const CROWD_WINDOW = 30
export const CROWD_REACH = 110
export const FREEZE_SPAN = 120
export const FREEZE_BUDGET = 20
export const FREEZE_ARENA = 24
const RANK_ROOM = { jab: -6, heavy: 0, ko: 4 }
export function crowdPause(hs, crowd, frozen = 0, budget = crowd >= 3 ? FREEZE_BUDGET : 0, rank = 'heavy') {
  if (hs <= 0) return hs
  if (crowd >= 3 && hs > 2) hs = Math.max(2, Math.round(hs * (crowd >= 5 ? 0.5 : crowd === 4 ? 0.6 : 0.75)))
  if (!budget) return hs
  const room = budget + RANK_ROOM[rank] - frozen
  return room >= 2 ? Math.min(hs, room) : 0
}
// how a blow ranks for the budget above
export const pauseRank = (info, lethal) =>
  lethal ? 'ko' : info.fin || info.kind === 'charge' || info.kind === 'throw' || info.spike ? 'heavy' : 'jab'

// Armour responds to how the bat connected. A slide behind the guard, a
// projectile returned to its owner and a body used as a ball matter most.
export function pressure(info, m) {
  const active = m?.signature && !m.punish
  let n = 0.69
  if (info.caught)
    n = 0.3 // (duel.js: a boss that has read the CHARGE)
  else if (info.kind === 'fly' || info.kind === 'reflect') n = 2.45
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
