// The treasures on the road to a boss: which two come up (street-loot.js lays them out), and what
// each does the moment its move comes off. Every one changes a move, so every one shows.
import { Rng, bodyW } from '../core/util.js'
import { RELICS, relicById } from '../data/relics.js'
import { ENEMIES } from '../data/enemies.js'
import { RULES } from './boss.js'

const PRICED_FROM = 2 // STAGE 3: a treasure with a price turns up beside a free one
const FAN = 2.2 // how much likelier a treasure her own kit plays to is

// The pair for this street. Its own RNG, one draw per treasure whatever is held or locked, so
// nothing she took or passed up rerolls the rest of the night. DAILY deals every batter the same.
export function roadGift(w) {
  const { run, stage } = w
  const rng = new Rng(run.seed ^ ((stage + 3) * 74167))
  const has = (id) => run.relics.includes(id) || run.owned(id)
  const order = RELICS.filter((r) => r.road)
    .map((r) => {
      const weight = !run.daily && r.road.fans?.includes(run.char) ? FAN : 1
      // one she left lying comes back only when the rest are gone
      return { r, at: rng.next() ** (1 / weight) - (run.passed?.includes(r.id) ? 1 : 0) }
    })
    .sort((a, b) => b.at - a.at)
    .map((o) => o.r)
    .filter((r) => !has(r.id) && !run.isLocked(r.id) && !r.road.off?.some(has))
  const flip = rng.chance(0.5)
  const clash = (a, b) => a.road.move === b.road.move || a.road.off?.includes(b.id)
  const free = order.filter((r) => !r.boss)
  // never on a first night, and not on every street. Each is put to her once; after that two free
  // ones make the pair, and one she passed fills in only when there is nothing else
  const dear = stage >= PRICED_FROM && run.night?.n !== 1 ? order.filter((r) => r.boss) : []
  const priced = rng.chance(0.75) && dear.find((r) => !run.passed?.includes(r.id))
  const a = priced ? free.find((r) => !clash(r, priced)) : free[0]
  if (!a) return
  const b = priced || [...free, ...dear].find((r) => r !== a && !clash(a, r))
  const [near, far] = flip && b ? [b, a] : [a, b]
  return { type: 'relic', id: near.id, or: far?.id, road: true }
}

// Tonight's rule for the boss at the end of this road, said while there is still a choice to make.
export function bossLine(w) {
  const { rule, waves } = w.blocks.at(-1)
  const name = ENEMIES[waves[0].list[0].type]?.name
  if (!name || !RULES[rule]) return
  // its first sentence says it; the strip has room for no more
  const text = 'BOSS ' + name + '  ' + RULES[rule].kr.split('.')[0]
  w.belt.receipt = { text, color: '#ff8a6a', t: w.time, life: 4.5 }
}

// ---------- the moment it is felt ----------
// The first time a treasure's move comes off, its picture jumps over the batter: that was this.
export function felt(w, id, dx = 0) {
  const { run, player: p } = w
  if (!w.belt || !w.b.has.has(id)) return
  run.count('t_' + id)
  if (run.felt?.includes(id)) return
  run.felt = [...(run.felt || []), id]
  w.addFx({ type: 'treasure', icon: relicById[id].icon, x: p.x, y: p.y, dx, life: 1.15 })
  w.sfx('chime')
}

// SPIKED CLEATS: the POUND shakes the floor, and whoever stands round it goes up as well.
const CLEATS = 46
export function cleats(w, p, x) {
  if (!w.b.has.has('spikes')) return
  w.addFx({ type: 'ring', x, y: p.y, z: 0, life: 0.32, color: '#ffcf3f', r: CLEATS, flat: true })
  w.shake = Math.max(w.shake, 5)
  for (const e of w.enemies) {
    if (e.dead || p.hitSet?.has(e) || !w.targetable(e) || (e.z || 0) > 10) continue
    if (Math.abs(e.x - x) > CLEATS + bodyW(e) || Math.abs(e.y - p.y) > 20) continue
    w.hit(e, {
      dmg: 8,
      kind: 'air',
      dir: Math.sign(e.x - x) || p.dir,
      launch: [36, 250],
      hs: 3,
      noHooks: true,
      drop: true,
    })
    w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
  }
  felt(w, 'spikes')
}

// CATCHER'S MITT: a full CHARGE held past the SWEET SPOT gets another, every MITT_BEAT seconds.
export const MITT_BEAT = 1.2
export function mittBeat(w, p) {
  if (!w.b.has.has('mitt') || !w.b.sweetWin || p.sweetT < MITT_BEAT) return
  p.sweetT = 0
  w.sfx('charge', { lvl: 2 })
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, life: 0.3, color: '#ffcf3f', r: 24 })
}

// CORKED BAT: the bat gives where it was drilled.
export function corkPop(w, p) {
  if (!w.b.has.has('cork')) return
  for (let i = 0; i < 5; i++)
    w.addFx({
      type: 'chip',
      x: p.x + p.dir * 18,
      y: p.y - 38,
      vx: p.dir * w.fxr.range(30, 130),
      vy: w.fxr.range(-120, -30),
      grav: 480,
      life: 0.4,
      color: i % 2 ? '#c9924e' : '#f3d9a4',
    })
  felt(w, 'cork')
}

// PAPER CRANE: the slow moment after a JUST DODGE lasts, with a flock through it.
export function flock(w) {
  if (!w.b.has.has('crane')) return
  const p = w.player
  w.slow = 1.5
  for (let i = 0; i < 5; i++)
    w.addFx({
      type: 'crane',
      x: p.x + (i - 2) * 13,
      y: p.y + ((i * 7) % 11) - 5,
      z: 22 + ((i * 17) % 23),
      vx: p.dir * (26 + i * 9),
      life: 1.25 + i * 0.07,
      dir: p.dir,
      n: i,
    })
  // beside the words JUST DODGE, not under them
  felt(w, 'crane', -p.dir * 52)
}

// OFF THE WALL: the fence rings, and the body is live again on its way back.
export function rebound(w, e) {
  e.fly.bounced = true
  e.vx = -e.vx * 0.85
  e.fly.hits = new Set([e])
  w.addFx({ type: 'spark', x: e.x, y: e.y, z: e.z + 28, life: 0.24, color: '#ffe14d', size: 15 })
  w.addFx({ type: 'ring', x: e.x, y: e.y, z: e.z + 28, life: 0.26, color: '#fff6e0', r: 24 })
  w.kick(Math.sign(e.vx) || 1, 4, 7)
  w.sfx('clank')
  felt(w, 'ball')
}

// SHAMAN BLADE: under half HP the edge is out, and every swing cuts red.
export const BLADE = '#ff3f52'
export const edgeOut = (w) => w.b.has.has('blade') && w.player.hp > 0 && w.player.hp < w.b.maxHp / 2

// what taking one does there and then: DUCT TAPE comes with something to hold
export function taken(w, id) {
  const p = w.player
  if (id === 'tape' && !p.held) p.held = { kind: 'ball', uses: 1 + w.b.itemUses }
}
