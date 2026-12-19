export const weapons = {
  20: { id: 20, name: '불꽃 배트', charges: 8, icon: 0 },
  21: { id: 21, name: '칠성 부채', charges: 6, icon: 5 },
  22: { id: 22, name: '금강종', charges: 5, icon: 8 },
}

export function breakCrate(g, box) {
  // Alternate the second pickup within each act without advancing the wave RNG.
  const variant = (g.seed + Math.floor(g.stage / 3) + (g.stage % 3)) % 2
  const id = box.street === 0 ? 20 : box.street === 1 ? 21 + variant : null
  if (id) g.drop(box.x - 24, box.y, id)
  g.drop(box.x + (id ? 24 : 0), box.y, g.drops++ ? 13 : 12)
}

export function equipWeapon(g, p, id) {
  p.weapon = { ...weapons[id] }
  g.text(p.x, p.y - 163, p.weapon.name + ' ×' + p.weapon.charges, '#ffdb69', 17)
}

function strike(g, p, e, damage, force, dir) {
  g.hit(p, e, e.boss ? Math.round(damage * 0.6) : damage, force, dir, 'weapon')
}

// Called at the first active frame. A cancelled windup costs no charge.
export function useWeapon(g, p) {
  const weapon = p.weapon
  if (!weapon) return
  if (weapon.id === 20) {
    g.shoot(p, p.dir, 685, 24, 'emberBall')
    g.sound('orb')
  } else if (weapon.id === 21) {
    const volley = new Set()
    for (const vy of [0, -161, 161]) {
      const shot = g.shoot(p, p.dir, 526, 19, 'spiritFan', vy)
      shot.hit = volley
    }
    g.sound('orb')
  } else {
    const r = 196
    const inRange = (a) => Math.hypot(a.x - p.x, (a.y - p.y) * 1.6) <= r
    g.effect('bellWave', p.x, p.y, 0.32, '#ffd968', { r })
    g.sound('ready')
    g.shots = g.shots.filter((s) => s.owner || !inRange(s))
    for (const e of g.enemies) {
      if (e.hp && !e.entry && inRange(e)) strike(g, p, e, 30, 2, Math.sign(e.x - p.x) || p.dir)
    }
  }
  weapon.charges--
  if (!weapon.charges) p.weapon = null
}

export function weaponShot(g, shot, target) {
  strike(g, shot.owner, target, shot.damage, 1, Math.sign(shot.vx) || shot.owner.dir)
}
