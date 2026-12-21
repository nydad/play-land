import { clamp, VW } from '../core/util.js'
import * as g from '../core/gfx.js'

const rim = '#140d22',
  blue = '#254694',
  gold = '#ffe06a'
// Glazed moon jar, tied scarlet cloth and a blue magpie on the belly.
const rows = [
  '...........##...##...........',
  '..........#yr#.#hr#..........',
  '...........#rd#hd#...........',
  '.........###yygyr###.........',
  '......###hhrrrddrrrr###......',
  '.....#hhhhrrrddrrdddddd#.....',
  '....#hhrhhhhrrrdrrrdddbb#....',
  '....#yygggoyyygoggyyyggg#....',
  '.....#bbbbuuuuuuuuuubbb#.....',
  '.....#wiiiiiiiiiiiiiiss#.....',
  '....#wwwiiihrrdiiiiiirrd#....',
  '...#wwwwiiiiygiiiiiiirddd#...',
  '..#wiwwiiiiiioiiiiiiirrdrd#..',
  '..#wiwiisiiiiiiiiiiiisghgg#..',
  '.#wiiiiiisbuuuuiiiiiiiygyvs#.',
  '.#wiwiiibbbwbbbyiiiiissdrrs#.',
  '.#wiwiiiuuwbbbbbgyiiisrdrds#.',
  '.#wiiiiiiibuuubiiiiissdrdrs#.',
  '.#wiisbuuwuwwubiibiiissssvv#.',
  '.#siibuwwiwwibbbuiisssssvvv#.',
  '..#siibuiiiibbuuiisssssvvv#..',
  '..#sibuuiisuuuiiisssssvvvv#..',
  '...#uuuiiiibibsisssssvvvv#...',
  '....#usiiisbuubbbssvvvvv#....',
  '.....#vvsssssssssvvvvvb#.....',
  '......##vivvuvvivvuub##......',
  '........#bbbbbbbbbbb#........',
  '........#iisssssssvv#........',
  '.........###########.........',
]
const swatch = {
  '#': rim,
  b: '#18295a',
  u: blue,
  g: '#ff9a2a',
  y: gold,
  o: '#bb5623',
  r: '#e93732',
  d: '#932245',
  h: '#ff9661',
  w: '#fffef4',
  i: '#f5f2d7',
  s: '#b6cee1',
  v: '#6791bf',
}
const clay = []
for (const [j, row] of rows.entries())
  for (let i = 0; i < row.length;) {
    let n = i + 1
    while (row[n] === row[i]) n++
    if (row[i] !== '.') clay.push([i - 14, j - 28, n - i, swatch[row[i]]])
    i = n
  }
export function drawJar(w, k, x, y) {
  const t = k.age
  const f = k.fly
  if (f) {
    for (let i = 1; i <= 4; i++) {
      const u = x - Math.sign(f.vx) * (9 + 4 * i)
      g.rect(u - 4, y - 14 + Math.sin(t * 32 + i) * 6, 7, 2, i % 2 ? '#7edeff' : gold)
    }
  }
  const lean = f ? Math.sin(f.t * 32) * 0.14 : 0
  for (const [u, v, n, c] of clay) g.rect(x + u + Math.round((v + 11) * lean), y + v, n, 1, c)
  const bx = x + Math.cos(t * 4) * 15
  g.star(bx, y - 16 + Math.sin(t * 4) * 12, 4, 1, 4, 0, '#fff4a4')
  for (let i = 0; i < 3; i++) {
    const u = x - 8 + i * 8
    const fill = i < (f?.hits.size || 0)
    g.rect(u - 3, y - 35, 7, 5, rim)
    g.rect(u - 2, y - 34, 5, 3, fill ? gold : '#64517a')
  }
  if (!f && t < 4.2 && Math.abs(w.player.x - k.x) < 130 && !w.belt.fork && !w.belt.orb) {
    g.text('걸으면 간식  ·  쳐서 셋 맞히기', clamp(x, w.cam.x + 67, w.cam.x + VW - 67), y - 49, {
      f: 's',
      align: 'center',
      ol: rim,
      c: gold,
    })
  }
}
