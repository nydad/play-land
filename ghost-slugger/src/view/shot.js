// Draws the HOME RUN's shot (sim/shot.js): the dark behind the two bodies, the star behind the bat,
// the one word, and the body that leaves the park.
import * as g from '../core/gfx.js'
import { W, H, VW, clamp } from '../core/util.js'
import { bigBanner } from './hud.js'
import { darkOf, shotWord, ride, inFront, starring, WORD, STAR } from '../sim/shot.js'

const NIGHT = '#070614',
  SHADE = 0.66
const GOLD = '#ffcf3f',
  CREAM = '#fff6e0',
  INK = '#05040e'

// how dark the street is this frame, 0 to SHADE
export const shadeOf = (w) => SHADE * darkOf(w)

// over the street and its floor, under every warning and every body
export function drawNight(w, shade) {
  g.camera(null)
  g.alpha(shade)
  g.rect(-12, -12, W + 24, H + 24, NIGHT)
  g.alpha(1)
  g.camera(w.cam)
}
// a set piece that draws straight onto the floor, in the same dark
export const inDark = (shade, fn) => (shade ? g.shaded([fn], NIGHT, shade) : fn())

// The y-sorted list in its own order. Whoever is in the shot, and whatever can hurt her, is drawn
// as it is; the rest goes dark with the street, a run of neighbours at a time.
export function drawShaded(w, list, shade) {
  let run = []
  const flush = () => {
    if (run.length) g.shaded(run, NIGHT, shade)
    run = []
  }
  for (const [, fn, e, lit] of inFront(w, list)) {
    const bright = lit || starring(w, e) || (e && !e.dead && (e.st === 'tell' || e.st === 'act' || e.mv))
    if (!bright) run.push(fn)
    else {
      flush()
      fn()
    }
  }
  flush()
}

// The star goes up behind the two of them, so the bat is seen meeting the body; on the barrel
// itself there is only a glint.
export function shotStar(w, list) {
  const s = w.shot
  if (!s) return
  const n = w.frames - s.at,
    out = s.free == null ? 0 : w.frames - s.free
  if (out > 5) return
  const back = Math.min(w.player.y, ...s.victims.map((e) => e.y))
  const r = (21 + 19 * Math.max(0, 1 - n / 7)) * (1 - out / 6)
  const turn = 0.2 * s.dir + n * 0.012 * s.dir
  list.push([
    back - 0.1,
    () => {
      const y = s.y - s.z
      g.star(s.x, y, r + 1.6, r * 0.34 + 1.6, 8, turn, '#c8541c')
      g.star(s.x, y, r, r * 0.34, 8, turn, GOLD)
      g.star(s.x, y, r * 0.62, r * 0.26, 8, turn + 0.39, CREAM)
    },
    null,
    true,
  ])
  if (n < 5)
    list.push([
      w.player.y + 60,
      () => {
        g.star(s.x, s.y - s.z, 7 - n, 1.6, 4, 0, '#ffffff')
      },
      null,
      'bat',
    ])
}

// ---------- the body that leaves the park ----------
const TURN = Math.PI / 4
// the body on its way: spinning round its middle in eighths, as a sprite of the time would, with a
// light rim so that the eye can stay on it through a crowd and across a lit street
function tumble(body, x, y, scale, step) {
  const rot = step * TURN
  const half = (body.h * body.sc * scale) / 2
  g.sprRim(body.key, x - Math.sin(rot) * half, y + Math.cos(rot) * half, CREAM, {
    hue: body.hue,
    scale: body.sc * scale,
    rot,
    flip: body.flip,
  })
}
// still over the lane: off the bat it rides at chest height through whoever is in the way
export function drawRide(w, e, body) {
  const s = w.shot
  tumble(body, e.x, e.y - ride(w, e) - (body.h * body.sc) / 2, 1, Math.floor(s.k / 3) * s.sky.dir)
}
// Where it is n frames after it left the lane: [x, y, scale] on the screen. With room on this side
// it goes over the back wall from where it is. From the edge it goes on out past it at its own
// speed and is seen again a moment later, far off, coming up over the wall.
const TOP = 74 // where the star is: under the word and both HUD corners
function wayOut(w, sky, body) {
  const { dir, len, out, v } = sky
  const x0 = sky.x - w.cam.x,
    y0 = sky.y - sky.z - (body.h * body.sc) / 2 - w.cam.y
  const x1 = out ? (dir > 0 ? VW - 84 : 84) : clamp(x0 + dir * 150, 30, VW - 34)
  const rise = (from, p) => from + (TOP - from) * (1 - (1 - p) * (1 - p))
  if (!out)
    return (n) => {
      const p = clamp(n / len, 0, 1)
      return [x0 + (x1 - x0) * p, rise(y0, p), 1 - 0.7 * p]
    }
  const side = dir > 0 ? VW + 12 : -12
  return (n) => {
    if (n < out) return [x0 + dir * v * n, y0 - 1.4 * n, 1 - (0.15 * n) / out]
    const p = clamp((n - out) / (len - out), 0, 1)
    return [side + (x1 - side) * p, rise(Math.min(y0, 140), p), 0.55 - 0.27 * p]
  }
}
// It passes over everyone's head, dotting the air behind it, and ends in one star.
const FLARE = [9, 18, 23, 19, 14, 9, 5, 2]
export function drawSky(w, list, body) {
  const { len, dir, up } = w.shot.sky
  const t = w.shot.k - up
  const cam = w.cam
  const at = wayOut(w, w.shot.sky, body)
  // a dot every other frame, left where the body was, the oldest gone first
  const dots = () => {
    for (let n = 3; n < Math.min(t - 1, len); n += 2) {
      const old = t - n
      if (old > 18) continue
      const [dx, dy] = at(n)
      const d = old > 12 ? 1.4 : 2.6
      const X = cam.x + dx - d / 2,
        Y = cam.y + dy - d / 2
      g.rect(X - 0.8, Y - 0.8, d + 1.6, d + 1.6, INK)
      g.rect(X, Y, d, d, CREAM)
    }
  }
  list.push([
    1e6,
    () => {
      dots()
      const [x, y, scale] = at(Math.min(t, len))
      const bx = cam.x + x,
        by = cam.y + y
      if (t < len) return tumble(body, bx, by, scale, Math.floor(t / 2) * dir)
      const r = t - len < STAR ? FLARE[t - len] : 0
      if (!r) return
      g.star(bx, by, r + 1.8, 5.2, 4, 0, INK)
      g.star(bx, by, r, 4.2, 4, 0, GOLD)
      g.star(bx, by, r * 0.74, 2.6, 4, 0, '#ffffff')
    },
    null,
    true,
  ])
}

// ---------- the word ----------
// One place for all of them, under the top bar; a room with a clock there has it a step lower.
const wordTop = (w) => (w.room.timer && w.phase === 'fight' ? 88 : 30)
const SLOT = 141, // where the target's bar ends on the left
  WIDE = 266 // ...and as far as it can go before a three-figure HITS count
export function wordBox(w) {
  const word = shotWord(w)
  // K.O. and CLEAR come up in the same place: from there on they are the word
  if (!word || bigBanner(w)) return null
  // (a named foe's call has its pay on it: a size down, the whole of the place)
  const size = g.measure(word, 'l') * 3 + 8 > WIDE ? 2 : 3
  const half = (g.measure(word, 'l') * size) / 2 + 4
  const x0 = Math.max(SLOT, W / 2 - half),
    y0 = wordTop(w)
  return { x0, x1: x0 + half * 2, y0, y1: y0 + 2 + size * 12, size }
}
export function drawWord(w) {
  const box = wordBox(w)
  if (!box) return
  const n = w.frames - w.shot.wordAt
  // it lands white from a little over its place, turns gold, and goes in two blinks
  if (n > WORD - 6 && n % 4 < 2) return
  g.text(shotWord(w), (box.x0 + box.x1) / 2, box.y0 - (n < 2 ? 5 : n < 3 ? -2 : 0), {
    f: 'l',
    s: box.size,
    c: n < 5 ? '#ffffff' : GOLD,
    align: 'center',
    ol: INK,
    sh: n < 5 ? null : '#c8401c',
  })
}
