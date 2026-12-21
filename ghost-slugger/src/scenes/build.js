// The BUILD sheet: every charm, duo and treasure the run is carrying.
import { SEAMS } from '../data/seams.js'
import { spiritBall } from '../view/ball.js'
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { charmById, duoById, SCHOOLS, SLOTS, RARITY, describe, modOn, PROC_DMG } from '../data/charms.js'
import { PLAIN, STREET } from '../sim/procs.js'
import { BOONS } from '../data/boons.js'
import { relicById } from '../data/relics.js'
import { CHARACTERS } from '../data/characters.js'
import { panel, para, hints, talisman, icon, seal, C } from '../view/ui.js'

export function drawBuild(game, run, hp = run.hp, page = 0) {
  // near-solid backdrop: the map and fight HUD rows would otherwise show above the panel and under its tab
  g.alpha(0.9)
  g.rect(0, 0, W, H, C.ink)
  g.alpha(1)
  panel(12, 14, W - 24, H - 28, { title: 'BUILD' })
  const entries = details(run)
  const pages = 1 + Math.ceil(entries.length / ROWS)
  if (pages > 1) {
    g.text('<  ' + (page + 1) + ' / ' + pages + '  >', W - 25, 24, { f: 'm', c: C.cyan, align: 'right' })
    g.text(
      game.touchMode ? 'EDGE TAP  PAGE  ·  CENTER TAP  BACK' : page > 0 ? '◀ ▶  PAGE' : '◀ ▶  EFFECTS',
      W / 2,
      25,
      {
        f: 's',
        c: C.cream,
        align: 'center',
      }
    )
  }
  hints(game, [['back', 'BACK']])
  if (page) {
    g.text('EFFECTS', 24, 24, { f: 'l', c: C.gold })
    entries
      .slice((page - 1) * ROWS, page * ROWS)
      .forEach(({ iconId, label, kr, desc, color, sealId, thread }, i) => {
        const y = 46 + i * 29
        if (i % 2 === 0) g.rect(20, y - 2, W - 40, 27, '#1b1234')
        // the atlas holds 14, 21, 26 and 39 px icons; the coin is drawn, at 22 px from 26 up
        if (thread) spiritBall(36, y + 11, thread)
        else if (iconId != null) icon(iconId, 36, y + 11, iconId === 'coin' ? 26 : 21)
        else seal(36, y + 11, sealId, { r: 9, f: 'm' })
        // English first, as on the cards
        g.text(label, 54, y + 2, { f: 'm', c: color })
        g.text(kr, 54, y + 14, { f: 's', c: C.dim })
        para(desc, 180, y + 5, 272, { f: 's', c: C.cream })
      })
    return
  }
  const ch = CHARACTERS[run.char]
  g.text(ch.en, 24, 24, { f: 'l', c: C.gold })
  const b = run.build
  const stats = [
    ['HP', hp + '/' + b.maxHp],
    ['POWER', Math.round(b.dmg * 100) + '%'],
    ['CRIT', Math.round(b.crit * 100) + '%'],
    ['DODGE', String(b.dodges)],
    ['LIFE', String(run.lives)],
    run.arcade ? ['K.O.', String(run.kills)] : ['REROLL', String(run.rerolls)],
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
  // The numbers above are a boss's. On the street a regular takes a plain proc at PLAIN and one set
  // off on time (JUST, COUNTER, SWEET SPOT, CHARGE...) at STREET (sim/procs.js dmgMul).
  const cut = run.charms.some((c) => PROC_DMG.has(c.id)) || run.duos.some((id) => duoById[id].dmg)
  if (run.arcade && cut && run.duos.length < 5) {
    const x = (k) => String(k).replace(/^0/, '')
    g.text('BOSS ×1  ·  STREET ×' + x(PLAIN) + '  ·  TIMING ×' + x(STREET), 200, y - 4, { f: 's', c: C.dim })
    y += 8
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

  // All six DUO pairs can coexist. Keep the last row for a compact inventory.
  y = Math.max(y + 5, 189)
  if (run.stitches) {
    g.text('도깨비공', 24, y, { f: 'm', c: C.gold })
    Object.entries(run.stitches.levels).forEach(([id, lv], i) => {
      const sx = 101 + 70 * i
      const def = SEAMS[id]
      spiritBall(sx, y + 5, id)
      g.text(def.name, sx + 10, y, { f: 'm', c: def.color })
      g.text(lv === 3 ? '★' : String(lv), sx + 44, y, { f: 'm', c: lv === 3 ? C.gold : C.cream })
      if (b.schools.has(id)) g.rect(sx + 10, y + 12, 42, 1, C.gold)
    })
  } else {
    const boons = BOONS.filter((b) => run.boons[b.id])
    g.text('MINOR', 24, y + 1, { f: 's', c: C.dim })
    if (!boons.length) g.text('—', 98, y + 1, { f: 's', c: C.dim })
    boons.forEach((d, i) => {
      const x = 101 + i * 25
      seal(x, y + 5, d.seal, { r: 6, f: 's' })
      g.text(String(run.boons[d.id]), x + 8, y + 1, { f: 's', c: C.cream })
    })
  }
  y += 20
  g.text('TREASURES', 24, y + 2, { f: 's', c: C.dim })
  if (!run.relics.length) g.text('—', 98, y + 2, { f: 's', c: C.dim })
  run.relics.slice(0, 20).forEach((id, i) => icon(relicById[id].icon, 105 + 17 * i, y + 6, 14))
  if (run.relics.length > 20) g.text('+' + (run.relics.length - 20), 442, y + 1, { f: 's', c: C.gold })
}

const ROWS = 7
function details(run) {
  return [
    ...Object.entries(run.stitches?.levels || {}).map(([id, lv]) => {
      const d = SEAMS[id],
        match = run.build.schools.has(id)
      return {
        thread: id,
        label: d.name + '  ' + (lv === 3 ? '각성' : 'LV' + lv),
        kr: (id === run.stitches.first ? d.move + ' +3' : d.tag) + (match ? '  ★ 벽 반사' : ''),
        desc: d.play + '  ' + (lv === 3 ? '' : '★ ') + d.master,
        color: d.color,
      }
    }),
    ...run.relics.map((id) => {
      const r = relicById[id]
      return {
        iconId: r.icon,
        label: r.en,
        kr: r.name,
        desc:
          id === 'mitt' && run.relics.includes('cork')
            ? 'CHARGE 속도 +25% · SWEET SPOT 없음'
            : (run.arcade && r.street) || r.desc,
        color: C.gold,
      }
    }),
    ...BOONS.filter((b) => run.boons[b.id]).map((d) => ({
      sealId: d.seal,
      label: d.en + ' ×' + run.boons[d.id],
      kr: d.name,
      desc:
        d.id === 'timing' && run.relics.includes('cork')
          ? '코르크 배트로 효과 없음'
          : d.desc(run.boons[d.id]),
      color: C.green,
    })),
  ]
}

// The map and pause menu share inventory paging. The middle of the panel still closes on tap.
export function pageBuild(game, scene) {
  const { pressed, pointer } = game.input
  const pages = 1 + Math.ceil(details(scene.run).length / ROWS)
  const delta = pressed.left || pointer?.x < 100 ? -1 : pressed.right || pointer?.x > 380 ? 1 : 0
  if (pages === 1 || !delta) return false
  scene.buildPage = ((scene.buildPage || 0) + delta + pages) % pages
  game.sfx('move')
  return true
}
