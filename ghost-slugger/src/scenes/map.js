// The stage card, and the route map between rooms.
import * as g from '../core/gfx.js'
import { W, H, pad } from '../core/util.js'
import { panel, hints, C } from '../view/ui.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { SCHOOLS } from '../data/charms.js'
import { NODE } from '../sim/run.js'
import { drawBuild } from './build.js'
import * as flow from './flow.js'

export class StageIntro {
  constructor(run) {
    this.run = run
    this.t = 0
  }
  enter(game) {
    game.music(null)
    game.sfx('ready')
    game.suspend(this.run, { s: 'intro' })
  }
  update(game) {
    this.t += 1 / 60
    if (this.t > 3.6 || (this.t > 0.6 && (game.input.pressed.ok || game.input.pointer)))
      flow.toMap(game, this.run)
  }
  draw(game) {
    const st = STAGES[this.run.stage]
    g.rect(0, 0, W, H, C.ink)
    g.plate(st.plates[0], 0, 0, Math.min(0.35, this.t * 0.5))
    const t = this.t
    g.text('STAGE ' + (this.run.stage + 1), W / 2, 62, { f: 'l', c: C.red, align: 'center' })
    // the clock types itself
    const clock = st.time
    const n = Math.min(clock.length, Math.floor(t * 10))
    g.text(clock.slice(0, n), W / 2, 82, { f: 'xl', s: 3, c: C.cream, align: 'center' })
    if (t > 0.6) {
      const k = Math.min(1, (t - 0.6) * 4)
      g.rect(W / 2 - 120 * k, 134, 240 * k, 1, C.red)
      g.text(st.en, W / 2, 142, { f: 'xl', c: C.gold, align: 'center' })
      g.text(st.name, W / 2, 162, { f: 'm', c: C.dim, align: 'center' })
    }
    if (t > 1.3) g.text(st.intro, W / 2, 190, { f: 'm', c: C.cream, align: 'center' })
    if (this.run.stage === 0 && t > 1.8)
      g.text('해 뜰 때까지 버텨라.', W / 2, 206, { f: 's', c: C.dim, align: 'center' })
  }
}

const DESC = {
  fight: (n) => `${SCHOOLS[n.school].en} 부적이 걸린 싸움.`,
  elite: () => '강적. 보물 하나와 좋은 부적.',
  shop: () => '24시 편의점. 엽전만 있으면 된다.',
  rest: () => '쉬거나, 부적을 단련하거나.',
  event: () => '무슨 일이 생길지 모른다.',
  bonus: () => '홈런 더비. 25초, 엽전 잔치.',
  boss: (n, run) => `${ENEMIES[STAGES[run.stage].boss].en} — ${ENEMIES[STAGES[run.stage].boss].title}`,
}

export class MapScene {
  constructor(run) {
    this.run = run
    this.t = 0
    this.sel = 0
    this.build = false
  }
  enter(game) {
    game.music('map')
    game.suspend(this.run, { s: 'map' })
    this.choices = this.run.choices()
    this.sel = 0
  }
  layout(node) {
    const cols = this.run.map.cols
    const x = 46 + (node.col / cols) * 386
    const y = node.kind === 'boss' ? 134 : 74 + ((node.row + 0.5) / node.rows) * 128
    return [Math.round(x), Math.round(y)]
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.build) {
      if (inp.pressed.back || inp.pressed.ok || inp.pressed.d || inp.pointer) {
        this.build = false
        game.sfx('back')
      }
      return
    }
    if (inp.pressed.d || (inp.pressed.pause && !inp.pressed.ok)) {
      this.build = true
      game.sfx('select')
      return
    }
    const n = this.choices.length
    if (inp.pressed.up || inp.pressed.left) {
      this.sel = (this.sel - 1 + n) % n
      game.sfx('move')
    }
    if (inp.pressed.down || inp.pressed.right) {
      this.sel = (this.sel + 1) % n
      game.sfx('move')
    }
    if (inp.pointer) {
      const p = inp.pointer
      const hit = this.choices.findIndex((nd) => {
        const [x, y] = this.layout(nd)
        return Math.abs(p.x - x) < 18 && Math.abs(p.y - y) < 18
      })
      if (hit >= 0) {
        if (hit === this.sel) return this.go(game)
        this.sel = hit
        game.sfx('move')
      }
      if (p.y < 26 && p.x > W - 70) {
        this.build = true
        return
      }
    }
    if (inp.pressed.ok || inp.pressed.a) this.go(game)
  }
  go(game) {
    const node = this.choices[this.sel]
    game.sfx('select')
    flow.enterNode(game, this.run, node)
  }
  draw(game) {
    const run = this.run
    g.plate('nightmap')
    g.alpha(0.74)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    const nodes = run.map.nodes
    const cur = run.pos == null ? null : nodes[run.pos]
    const choiceIds = new Set(this.choices.map((n) => n.id))
    // links
    for (const n of nodes) {
      const [x0, y0] = this.layout(n)
      for (const id of n.next) {
        const m = nodes[id]
        const [x1, y1] = this.layout(m)
        const live = cur && n.id === cur.id && choiceIds.has(m.id)
        const past = cur && n.col < cur.col
        const c = live ? C.gold : past ? '#3a3060' : '#8a7ac8'
        const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)
        for (let i = 2; i < steps - 1; i++) {
          if (!live && i % 2) continue
          const px = x0 + ((x1 - x0) * i) / steps,
            py = y0 + ((y1 - y0) * i) / steps
          g.rect(px - 1, py - 1, 4, 4, C.ink)
          g.rect(px, py, 2, 2, c)
        }
      }
    }
    // nodes
    for (const n of nodes) {
      const [x, y] = this.layout(n)
      const isChoice = choiceIds.has(n.id)
      const sel = isChoice && this.choices[this.sel].id === n.id
      const past = cur && n.col <= cur.col
      const here = cur && n.id === cur.id
      const info = NODE[n.kind]
      let col = n.kind === 'fight' ? SCHOOLS[n.school].color : info.color
      if (past && !here) col = '#3a3060'
      const r = n.kind === 'boss' ? 15 : 10
      if (sel) {
        const pulse = 3 + (Math.floor(this.t * 6) % 3)
        g.ring(x, y, r + pulse, r + pulse, C.cream)
      }
      g.ellipse(x, y, r + 1, r + 1, C.ink)
      g.ellipse(x, y, r, r, isChoice || here ? col : past ? '#1a1430' : '#241a44')
      g.ring(x, y, r, r, col)
      const fg = isChoice || here ? C.ink : col
      if (n.kind === 'fight') g.text(SCHOOLS[n.school].kr, x, y - 5, { f: 'm', c: fg, align: 'center' })
      else if (n.kind === 'boss')
        g.image(ENEMIES[STAGES[run.stage].boss].face, x - 12, y - 12, 24, 24, past ? 0.3 : 1)
      else {
        const icon = { elite: 10, shop: 14, rest: 12, event: 9, bonus: 15 }[n.kind]
        g.spr('icon14:' + icon, x, y + 7, { alpha: isChoice || here ? 1 : past ? 0.3 : 0.6 })
      }
      if (here) g.text('▼', x, y - r - 11, { f: 's', c: C.cream, align: 'center' })
      if (isChoice || n.kind === 'boss')
        g.text(info.en, x, y + r + 3, { f: 's', c: sel ? C.cream : col, align: 'center', sh: C.ink })
    }
    // header
    g.alpha(0.8)
    g.rect(0, 0, W, 26, C.ink)
    g.alpha(1)
    const st = STAGES[run.stage]
    g.text('STAGE ' + (run.stage + 1) + '  ' + st.en, 8, 3, { f: 'm', c: C.gold })
    g.text(run.clock(), 8, 14, { f: 's', c: C.cream })
    g.text('LIFE ' + run.hp + '/' + run.build.maxHp, 150, 4, {
      f: 's',
      c: run.hp < run.build.maxHp * 0.35 ? C.red : C.cream,
    })
    g.text('×' + run.lives, 150, 14, { f: 's', c: C.cream })
    g.spr('icon14:14', 228, 13)
    g.text(String(run.coins), 238, 4, { f: 's', c: C.gold })
    g.text(pad(run.score, 8), 290, 4, { f: 'm', c: C.cream })
    g.text('BUILD', W - 8, 8, { f: 's', c: C.dim, align: 'right' })
    // footer
    const node = this.choices[this.sel]
    if (node) {
      panel(10, H - 46, W - 20, 26, {})
      const info = NODE[node.kind]
      g.text(info.en, 20, H - 40, {
        f: 'l',
        c: node.kind === 'fight' ? SCHOOLS[node.school].color : info.color,
      })
      g.text(DESC[node.kind](node, run), 84, H - 38, { f: 'm', c: C.cream })
    }
    hints(game, [
      ['ok', 'GO'],
      ['d', 'BUILD'],
    ])
    if (this.build) {
      g.alpha(0.6)
      g.rect(0, 0, W, H, C.ink)
      g.alpha(1)
      drawBuild(game, run)
    }
  }
}
