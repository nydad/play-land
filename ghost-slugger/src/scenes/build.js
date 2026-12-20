// The BUILD sheet: every charm, duo and treasure the run is carrying.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { charmById, duoById, SCHOOLS, SLOTS, RARITY, describe, modOn } from '../data/charms.js'
import { BOONS } from '../data/boons.js'
import { relicById } from '../data/relics.js'
import { CHARACTERS } from '../data/characters.js'
import { panel, para, hints, talisman, icon, seal, C } from '../view/ui.js'

export function drawBuild(game, run) {
  // near-solid backdrop: the map and fight HUD rows would otherwise show above the panel and under its tab
  g.alpha(0.9)
  g.rect(0, 0, W, H, C.ink)
  g.alpha(1)
  panel(12, 14, W - 24, H - 28, { title: 'BUILD' })
  const ch = CHARACTERS[run.char]
  g.text(ch.en, 24, 24, { f: 'l', c: C.gold })
  const b = run.build
  const stats = [
    ['HP', run.hp + '/' + b.maxHp],
    ['POWER', Math.round(b.dmg * 100) + '%'],
    ['CRIT', Math.round(b.crit * 100) + '%'],
    ['DODGE', String(b.dodges)],
    ['LIFE', String(run.lives)],
    ['REROLL', String(run.rerolls)],
  ]
  stats.forEach(([k, v], i) => {
    g.text(k, 24 + i * 72, 42, { f: 's', c: C.dim })
    g.text(v, 24 + i * 72, 50, { f: 'm', c: C.cream })
  })
  let y = 70
  for (const slot of Object.keys(SLOTS)) {
    const c = run.charms.find((c) => charmById[c.id].slot === slot)
    g.text(SLOTS[slot], 24, y + 2, { f: 's', c: C.dim })
    if (c) {
      const def = charmById[c.id]
      const sc = SCHOOLS[def.school]
      talisman(79, y - 1, sc, { w: 13, h: 16, f: 'm', band: 2, fold: 2, frame: false })
      g.text(def.en, 98, y, { f: 'm', c: RARITY[c.r].color })
      const lx = 98 + g.measure(def.en, 'm') + 5
      g.text('LV' + c.lv, lx, y + 1, { f: 's', c: C.green })
      // a charm whose move change is on gets a star and its line under the numbers
      if (modOn(c)) {
        g.text('★', lx + g.measure('LV' + c.lv, 's') + 3, y + 1, { f: 's', c: C.gold })
        g.text(describe(c, run.stage), 200, y - 3, { f: 's', c: C.cream })
        g.text(def.mod, 200, y + 7, { f: 's', c: C.gold })
      } else g.text(describe(c, run.stage), 200, y + 1, { f: 's', c: C.cream })
    } else g.text('—', 98, y, { f: 'm', c: '#4a4470' })
    y += 18
  }
  if (run.duos.length) {
    g.text('DUO', 24, y + 2, { f: 's', c: C.gold })
    for (const id of run.duos) {
      const d = duoById[id]
      g.text(d.en, 98, y, { f: 'm', c: C.gold })
      g.text(describe({ id }, run.stage), 200, y + 1, { f: 's', c: C.cream })
      y += 14
    }
  }
  // MINOR boons: seal, name and stack count, flowing onto a second line if needed
  const boons = BOONS.filter((d) => run.boons?.[d.id])
  if (boons.length) {
    g.text('MINOR', 24, y + 2, { f: 's', c: C.cream })
    let bx = 98
    for (const d of boons) {
      const label = d.en + ' ×' + run.boons[d.id]
      const bw = 14 + g.measure(label, 's') + 10
      if (bx + bw > W - 20) {
        bx = 98
        y += 14
      }
      seal(bx + 5, y + 6, d.seal, { r: 6, f: 's' })
      g.text(label, bx + 14, y + 2, { f: 's', c: C.cream })
      bx += bw
    }
    y += 16
  }
  y = Math.max(y + 6, 166)
  g.text('TREASURES', 24, y, { f: 's', c: C.dim })
  y += 10
  let x = 24
  if (!run.relics.length) g.text('—', 24, y, { f: 'm', c: '#4a4470' })
  for (const id of run.relics) {
    const r = relicById[id]
    icon(r.icon, x + 8, y + 9, 14)
    x += 20
    if (x > W - 40) {
      x = 24
      y += 20
    }
  }
  // names on a line below the icons
  const names = run.relics.map((id) => relicById[id].en).join(' · ')
  if (names) para(names, 24, y + 22, W - 48, { f: 's', c: C.cream })
  // its own footer over the dimmed one of the screen beneath
  hints(game, [['back', 'BACK']])
}
