import * as g from '../core/gfx.js'

const tones = {
  wood: ['#5a2618', '#b8652f', '#f6bd65'],
  paper: ['#276689', '#a1efde', '#fff4ad'],
  stone: ['#4c3750', '#977788', '#f4c7a1'],
  petal: ['#e33b99', '#ff7bb6', '#fff2fc'],
  mask: ['#743123', '#d55a2b', '#ffb86a'],
  straw: ['#a16021', '#ffcc51', '#ffed96'],
  pot: ['#5f251d', '#dc7147', '#ffeeae'],
  water: ['#3681cd', '#7ce5ff', '#e9f9ff'],
  iron: ['#ff743c', '#ffcc43', '#fffee2'],
}

export function fragments(f, k) {
  const t = f.t
  const mat = f.material
  const colors = tones[mat]
  for (let j = 0; j < (f.last ? 7 : 4); j++) {
    const a = j * 2.41
    const hot = mat === 'iron'
    const vx = f.dir * ((j % 2 ? 78 : 29) + Math.cos(a) * (hot ? 143 : 81))
    const vy = -56 - (j % 3) * 37
    const x = f.x + t * vx
    const y = f.y - f.z + t * (vy + 435 * t) + Math.sin(a) * 7
    if (y > f.y + 5 || k > 0.94 - (j % 3) * 0.08) continue
    const c = colors[(j + (k < 0.3 ? 1 : 0)) % 3]
    if (hot || mat === 'straw' || mat === 'wood') {
      const dx = hot ? vx * 0.052 : Math.cos(a + t * 13) * 5
      const dy = hot ? (vy + t * 870) * 0.052 : Math.sin(a + t * 13) * 5
      g.line(x - dx, y - dy, x, y, c, hot ? 1.3 : 1)
      g.rect(x, y, 1.5, 1.5, colors[2])
    } else if (mat === 'water' || mat === 'petal') {
      g.ellipse(x, y, j % 2 ? 3 : 1.5, 2, c)
      g.rect(x - 1, y - 1, 1, 1, '#edfeff')
    } else {
      const lean = Math.round(2 * Math.cos(a + t * 16))
      g.rect(x - 1, y - 1, 4, 3, '#321322')
      g.rect(x, y, 3, 2, c)
      g.line(x + lean, y - 2, x + 2, y, colors[2])
    }
  }
}
