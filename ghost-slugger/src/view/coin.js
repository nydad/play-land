// 엽전: the one currency picture, everywhere coins show (HUD, map, store, cards, pickups).
// A bronze-gold disc with a square hole and an ink rim, drawn as pixels at its own size so it
// stays crisp: d is the diameter in screen pixels, or in world units with o.world (the fight's
// camera, where it is drawn at ZOOM density like every other sprite).
import * as g from '../core/gfx.js'
import { ZOOM } from '../core/util.js'

const INK = '#05040e'
const RIM = '#9a5a16'
const FACE = '#e6ae38'
const LIGHT = '#ffe08a'
const SHADE = '#c08024'
const cache = {}

function bitmap(d) {
  if (cache[d]) return cache[d]
  const c = document.createElement('canvas')
  c.width = c.height = d
  const x = c.getContext('2d')
  const R = d / 2
  const hole = d >= 10 ? 2 * Math.round(d / 6) : 2
  const h0 = (d - hole) / 2
  const px = (i, j, col) => {
    x.fillStyle = col
    x.fillRect(i, j, 1, 1)
  }
  for (let j = 0; j < d; j++)
    for (let i = 0; i < d; i++) {
      const dx = i + 0.5 - R,
        dy = j + 0.5 - R
      const r = Math.hypot(dx, dy)
      if (r > R) continue
      const inHole = i >= h0 && i < h0 + hole && j >= h0 && j < h0 + hole
      const nearHole = i >= h0 - 1 && i < h0 + hole + 1 && j >= h0 - 1 && j < h0 + hole + 1
      if (r > R - 1 || inHole) px(i, j, INK)
      else if (d >= 12 && (r > R - 2 || nearHole)) px(i, j, RIM)
      else if (dx + dy < -R * 0.55) px(i, j, LIGHT)
      else if (dx + dy > R * 0.6) px(i, j, SHADE)
      else px(i, j, FACE)
    }
  return (cache[d] = c)
}

export function coin(x, y, d = 10, o = {}) {
  const D = Math.max(6, Math.round(o.world ? d * ZOOM : d))
  const im = bitmap(D)
  const ctx = g.ctx
  if (o.alpha != null) ctx.globalAlpha = o.alpha
  ctx.drawImage(im, Math.round(g.toScreenX(x) - D / 2), Math.round(g.toScreenY(y) - D / 2))
  ctx.globalAlpha = 1
}
