// The BUILD sheet: every charm, duo and treasure the run is carrying.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { charmById, duoById, SCHOOLS, SLOTS, RARITY, describe } from '../data/charms.js'
import { relicById } from '../data/relics.js'
import { CHARACTERS } from '../data/characters.js'
import { panel, C } from '../view/ui.js'

export function drawBuild(game, run) {
  panel(12, 14, W - 24, H - 28, { title: 'BUILD' })
  const ch = CHARACTERS[run.char]
  g.text(ch.en, 24, 24, { f: 'l', c: C.gold })
  const b = run.build
  const stats = [
    ['LIFE', run.hp + '/' + b.maxHp],
    ['POWER', Math.round(b.dmg * 100) + '%'],
    ['CRIT', Math.round(b.crit * 100) + '%'],
    ['DODGE', String(b.dodges)],
    ['LIVES', String(run.lives)],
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
      g.rect(78, y, 14, 14, sc.color)
      g.text(sc.kr, 85, y + 1, { f: 'm', c: C.ink, align: 'center' })
      g.text(def.en, 98, y, { f: 'm', c: RARITY[c.r].color })
      g.text('LV' + c.lv, 98 + g.measure(def.en, 'm') + 5, y + 1, { f: 's', c: C.green })
      g.text(describe(c), 200, y + 1, { f: 's', c: C.cream })
    } else g.text('—', 98, y, { f: 'm', c: '#4a4470' })
    y += 18
  }
  if (run.duos.length) {
    g.text('DUO', 24, y + 2, { f: 's', c: C.gold })
    for (const id of run.duos) {
      const d = duoById[id]
      g.text(d.en, 98, y, { f: 'm', c: C.gold })
      g.text(d.desc, 200, y + 1, { f: 's', c: C.cream })
      y += 14
    }
  }
  y = Math.max(y + 6, 166)
  g.text('TREASURES', 24, y, { f: 's', c: C.dim })
  y += 10
  let x = 24
  if (!run.relics.length) g.text('—', 24, y, { f: 'm', c: '#4a4470' })
  for (const id of run.relics) {
    const r = relicById[id]
    g.spr('icon14:' + r.icon, x + 8, y + 16)
    x += 20
    if (x > W - 40) {
      x = 24
      y += 20
    }
  }
  // names on a line below the icons
  const names = run.relics.map((id) => relicById[id].en).join(' · ')
  if (names) g.para(names, 24, y + 22, W - 48, { f: 's', c: C.cream })
}
