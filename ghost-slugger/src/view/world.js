import { drawThief, printMark } from './yagwang.js'
import { drawJar } from './fortune.js'
import { coin } from './coin.js'
import { arenaTarget } from './duel.js'
import { fragments } from './contact.js'
import { playerKey } from './slugger-key.js'
export { playerKey }
import { fault, silkRing } from './troupe.js'
import { SPELL_GOLD } from '../data/spirit.js'
import { thread, drawBrass, drawGuardian, drawPot, jewel } from './folk.js'
import { crossed } from '../sim/weave.js'
import { COUNTER_TIME, spearTip } from '../sim/marks.js'
import { onBase } from '../sim/hit-run.js'
import { onBeat } from '../sim/rally.js'
import { inShot } from '../sim/shot.js'
import { LINE } from '../sim/words.js'
// Draws one World. Visual randomness lives here (Math.random), never in the sim.
import { festivalTrail } from './daljip.js'
import { bossSprite, bossKeyline } from './bossbreak.js'
import * as g from '../core/gfx.js'
import { W, H, VW, ZOOM, clamp, bodyW } from '../core/util.js'
import { playPose } from '../sim/showdowns.js'
import { sweetAtRelease, counterStar } from '../sim/player.js'
import { wouldCatch, READ_C } from '../sim/duel.js'
import { BLAST, BLAST_FUSE } from '../sim/enemy.js'
import { guardUp, markDepth, pillarLive, tracking, SHOT_DEPTH } from '../sim/marks.js'
import { AFFIXES } from '../data/enemies.js'
import { paletteOf } from '../data/palettes.js'
import { driveActor, focusRings, chargeStrip } from './drive.js'
import { drawPlay, standard } from './breakthrough.js'
import { drawActivity } from './procession.js'
import { drawPitch, homePlate, signpost } from './ball.js'
import { drawField } from './ballpark.js'
import { drawDevice } from './devices.js'
import { drawDirection } from './corners.js'
import { drawPassSign } from './passage.js'
import { drawLoaded, drawAsh, loadedFlash, sentColor } from './loaded.js'
import { drawStreet } from './streetscape.js'
import { drawPickup, floorGear, roadSigns, treasurePop, paperCrane } from './pickups.js'
import { hudBoxes, showMod } from './hud.js'
import { drawPlate, alarmBoxes } from './warning.js'
import {
  shadeOf,
  drawNight,
  inDark,
  drawShaded,
  shotStar,
  drawRide,
  drawSky,
  drawWord,
  wordBox,
} from './shot.js'

const INK = '#05040e'
const r = Math.random

// o.close: the window a phone's close-up shows it through (view/closeup.js); none is the whole view
export function drawWorld(w, o = {}) {
  g.closeup(o.close)
  const ctx = g.ctx
  drawClock(w)
  // the sim decides the shake offset once per frame (see World.kick); here it is only scaled
  const on = o.shake !== false
  const sx = on ? Math.round((w.sx || 0) * ZOOM * 0.5) : 0,
    sy = on ? Math.round((w.sy || 0) * ZOOM * 0.5) : 0
  ctx.save()
  g.shift(sx, sy)
  g.camera(w.cam)
  drawWorld.cam = w.cam
  // LAST CAR: the cars end to end, each plate at its own offset (the view spans one or two)
  if (w.belt) drawStreet(w)
  else if (w.room.cars)
    w.room.cars.forEach((car, i) => {
      if (i * W < w.cam.x + VW + 8 && (i + 1) * W > w.cam.x - 8) g.plate(car, i * W * ZOOM)
    })
  else if (!g.plate(w.plate || w.room.plate)) g.rect(0, 0, W, H, '#140c26')
  // a soft dark band where the floor meets the back so sprites read
  g.alpha(0.18)
  g.rect(w.belt ? w.cam.x : 0, w.floor[0] - 8, w.strip ? w.strip.len : W, 4, INK)
  g.alpha(1)
  // the boss alarm hangs on the back wall, behind everyone (it is drawn in screen pixels)
  const shade = shadeOf(w)
  const alarm = () => {
    if (o.quiet) return
    g.camera(null)
    drawPlate(w)
    g.camera(w.cam)
  }
  if (!shade) alarm()
  if (w.slow > 0 && !shade) {
    g.alpha(0.22)
    g.rect(w.cam.x, w.cam.y, W, H, '#1a3a6a')
    g.alpha(1)
  }
  if (!w.belt) drawDecor(w)
  if (w.cage) drawCageFloor(w)
  // a HOME RUN: the street goes dark, the alarm and every warning stay over it
  if (shade) {
    drawNight(w, shade)
    // (a boss's last blow lights the park, not the two of them)
    if (whiteOut(w)) {
      g.camera(null)
      flashOut(w)
      g.camera(w.cam)
    }
    alarm()
  }
  // shadows
  for (const k of w.props) g.ellipse(k.x, k.y + 1, 11, 3, 'rgba(5,4,14,0.5)')
  if (w.stall) g.ellipse(w.stall.x, w.stall.y + 1, 38, 6, 'rgba(5,4,14,0.5)')
  for (const e of w.enemies) {
    if (!e.hidden && !e.away && !(e.dead && e.st === 'dead' && e.deathT > 0.6))
      shadow(e.x, e.y, (e.def.w + 6) * (e.scale || 1), e.z)
  }
  const p = w.player
  if (p.st !== 'out') shadow(meX(w, p), p.y, 13, p.z, true)
  for (const k of w.pickups) shadow(k.x, k.y, k.kind === 'coins' ? 5 : k.kind === 'chicken' ? 12 : 9, k.z)
  for (const it of w.items) shadow(it.x, it.y, it.kind === 'manhole' ? 12 : 6, it.z)
  // telegraphs sit on top of the floor and the shadows, under every body
  drawGroundHazards(w, shade)
  for (const f of w.fx) if (f.type === 'crack') drawCrack(f)
  // something coming down from above: where it lands fills in as it falls
  for (const e of w.enemies)
    if (e.drop && e.z > 2 && !e.hidden)
      dangerSpot(w, e.x, e.y + 1, e.def.w + 8, 6, clamp(1 - e.z / 170, 0, 1))
  // y-sorted actors
  const list = []
  if (w.belt?.orb) inDark(shade, () => homePlate(w))
  // (while the picture is held the ball is behind the two of them, in the dark with the street)
  const held = shade && w.shot.free == null,
    pitch = () => (w.belt?.orb || w.belt?.hunt) && drawPitch(w, o.hit)
  if (held) inDark(shade, pitch)
  for (const s of w.shots) if (s.kind === 'yagwang' && !s.gone) printMark(w, s)
  if (w.landmark) inDark(shade, () => drawField(w, list))
  if (w.boss?.mv?.target) arenaTarget(w, w.boss, list)
  if (w.play) drawPlay(w, list)
  if (w.trial) drawActivity(w, list, dangerSpot)
  if (w.device) drawDevice(w, list, dangerLane, dangerSpot)
  for (const f of w.fx)
    if (f.type === 'cache')
      list.push([
        f.y - 1,
        () => g.spr(f.chest ? 'prop:15' : 'prop:3', f.x, f.y, { alpha: Math.min(1, (f.life - f.t) * 4) }),
      ])
  for (const k of w.props) list.push([k.y, () => (k.gim ? drawGimProp(w, k, o.quiet) : drawProp(w, k))])
  if (w.machine) list.push([w.machine.y, () => drawMachine(w, w.machine)])
  // a stall is as tall as a fighter: whoever is level with its back wheels already stands in front
  if (w.stall) list.push([w.stall.y - STALL_DEPTH, () => drawStall(w, w.stall)])
  if (w.cage) {
    list.push([w.cage.m.y, () => drawMachine(w, w.cage.m)])
    for (const t of w.cage.targets) list.push([t.y, () => drawTarget(w, t)])
  }
  for (const k of w.pickups) {
    // Give the drop a short, unoccluded arc. Once it lands it sits
    // behind feet in its row so the player silhouette stays intact.
    const rising = k.kind !== 'coins' && k.t < 0.49 && k.z > 5
    list.push([rising ? w.floor[1] + 2 : k.y - 0.5, () => drawPickup(w, k)])
  }
  for (const it of w.items) list.push([it.y - 0.4, () => drawItem(w, it)])
  // a body in front of her that is flashing white from a hit goes behind her for those frames, so
  // the flat flash never stands in for her
  for (const e of w.enemies)
    if (!e.away) list.push([flashOver(w, e, p) ? p.y : e.y, () => drawEnemy(w, e), e])
  for (const h of w.hazards)
    if (h.kind === 'guardian') list.push([h.y - 0.4, () => drawGuardian(h), null, true])
    else if (h.kind === 'tiger' || h.kind === 'decoy' || h.kind === 'scrap')
      // the SPECIAL tiger runs behind every body on the floor, so the hits it lands stay in view
      list.push([h.kind === 'tiger' ? -1e9 : h.y + 0.2, () => drawHazardActor(w, h), null, true])
    else if (h.kind === 'rush') list.push([h.y, () => drawRush(w, h), null, true])
    else if (h.kind === 'shade')
      list.push([
        h.y - 1,
        () => {
          const frame = 'lords:' + (Math.floor(h.t * 14) % 2 ? 13 : 15)
          const flip = h.dir < 0
          for (let i = 2; i > 0; i--)
            g.spr(frame, h.x - h.dir * 15 * i, h.y, { flip, scale: 0.82, sil: '#ea3164', alpha: 0.32 / i })
          g.sprKeyline(frame, h.x, h.y, '#ffa277', INK, { flip, scale: 0.82 })
          g.spr(frame, h.x, h.y, { flip, scale: 0.82, flashColor: '#54183a', flash: 0.43 })
          g.line(h.x + 12 * h.dir, h.y - 32, h.x + 24 * h.dir, h.y - 31, '#ff473d', 2)
        },
        null,
        true,
      ])
  if (w.drive)
    list.push([w.drive.y + (w.drive.kind === 'comet' ? 0.3 : -0.08), () => driveActor(w.drive), null, true])
  list.push([p.y + 0.1, () => drawPlayer(w, p), null, 'bat'])
  // shots and after-images take their place in depth like everything else on the floor
  for (const s of w.shots) if (s.kind !== 'yagwang') list.push([s.y + 0.05, () => drawShot(w, s), null, true])
  for (const f of w.fx) if (f.type === 'after') list.push([f.y - 0.05, () => drawAfter(f), null, true])
  shotStar(w, list)
  if (w.shot?.sky?.up != null) drawSky(w, list, bodyOf(w, w.shot.sky.e))
  list.sort((a, b) => a[0] - b[0])
  // [depth, draw, the ghost if it is one, whether a HOME RUN's dark leaves it lit ('bat': the batter)]
  if (shade) drawShaded(w, list, shade)
  else for (const [, fn] of list) fn()
  for (const e of w.enemies) if (e.type === 'jeung' && e.friend) thread(w, e)
  // (nobody stands in front of her while the picture is held)
  if (!w.shot || w.shot.free != null) seeThrough(w, p, list)
  drawStrikeMarks(w)
  drawFx(w)
  drawWind(w)
  if (w.mod === 'blackout') {
    drawBlackout(w)
    for (const s of w.shots) if (s.kind === 'yagwang' && !s.gone) printMark(w, s)
    if (w.belt?.orb) homePlate(w)
  }
  // Flying tells sit above bodies and fog, just below the return pitch.
  for (const s of w.shots) if (s.kind === 'yagwang' && !s.gone) drawThief(w, s)
  if (!held) inDark(shade, pitch)
  g.camera(null)
  ctx.restore()
  g.shift(0, 0)
  g.overlay()
  // under CONTINUE and GAME OVER nobody is playing: the street alone, none of the signs over it
  if (o.quiet) return
  if (w.belt && p.st === 'charge' && !o.paused) chargeStrip(w, p, sweetAtRelease(p, w.b, 1 / 60))
  const words = drawPops(w, o.paused)
  drawWord(w)
  if (w.phase !== 'clear' && !(w.phase === 'go' && w.phaseT > 0.16)) drawNums(w, words, o.paused)
  drawOffscreen(w)
  if (w.belt?.fork) signpost(w)
  else if (roadSigns(w)) drawDirection(w, null, true)
  else drawGo(w)
  if (w.trans) {
    const t = w.trans.t
    g.ditherFade(t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 0.3) / 0.32))
  }
  if (w.flash > 0 && w.flashColor === '#ff3040') {
    // getting hit reddens the edges of the screen, not the fight in the middle; over her own box
    // it thins out, so a hit that pins her to a wall never paints her over
    const a = Math.min(0.7, w.flash * 1.2)
    const me = meScreen(w, p)
    for (let i = 0; i < 6; i++) {
      const al = a * (1 - i / 6)
      const d = i * 5
      edgeBand(0, d, W, 5, al, me)
      edgeBand(0, H - d - 5, W, 5, al, me)
      edgeBand(d, 0, 5, H, al, me)
      edgeBand(W - d - 5, 0, 5, H, al, me)
    }
    g.alpha(1)
  } else if (whiteOut(w) && !shade) flashOut(w)
}
const whiteOut = (w) => w.flash > 0 && w.flashColor !== '#ff3040'
function flashOut(w) {
  g.alpha(Math.min(0.55, w.flash * 0.6))
  g.rect(-12, -12, W + 24, H + 24, w.flashColor)
  g.alpha(1)
}

// GO and a fat arrow on the right while the way on is open.
function drawGo(w) {
  if (w.belt?.winding) return drawDirection(w, meScreen(w, w.player))
  if (w.room.pass) return drawPassSign(w)
  // LAST CAR shows it for a moment when the train starts to roll (sim/mods.js)
  const roll = w.strip?.cue > 0
  if (!roll && (w.phase !== 'go' || w.trans || w.phaseT < 0.4)) return
  if ((roll ? w.time : w.phaseT - 0.4) % 0.6 > 0.42) return
  if (w.belt && w.player.inp.x > 0) return
  const x = W - 96
  const me = meScreen(w, w.player)
  const y = me && me.x1 >= x - 6 ? Math.min(104, Math.round(me.y0 - 22)) : 104
  if (y < 54 || (w.combo && y < 91)) return
  g.text('GO', x, y - 14, { f: 'l', s: 2, c: '#ffcf3f', ol: INK })
  const ax = x + 58 + (Math.floor(w.phaseT * 8) % 2)
  for (let i = 0; i < 12; i++) g.rect(ax + i, y - 12 + i, 1, (12 - i) * 2, INK)
  for (let i = 0; i < 10; i++) g.rect(ax + 1 + i, y - 10 + i, 1, (10 - i) * 2, '#ffcf3f')
  g.rect(ax - 12, y - 4, 13, 8, INK)
  g.rect(ax - 11, y - 3, 13, 6, '#ffcf3f')
}

// Arrows on the screen edge for anyone outside the view: red while they wind up.
function drawOffscreen(w) {
  const l = g.leftOf(w, -2),
    r = g.rightOf(w, -2)
  for (const e of w.enemies) {
    if (e.dead || e.hidden || e.ally) continue
    const left = e.x < l,
      right = e.x > r
    if (!left && !right) continue
    const telling = e.st === 'tell' || (e.def.boss && e.st === 'mv')
    if (!telling && e.st === 'enter') continue
    const y = clamp(scrY(w, e.y - e.z - e.def.h * (e.scale || 1) * 0.5), 44, H - 14)
    // (in from under a phone's controls)
    const x = left ? 3 + (y > g.rim.ly - 5 ? g.rim.l : 0) : W - 4 - (y > g.rim.ry - 5 ? g.rim.r : 0)
    const d = left ? 1 : -1
    const col = telling
      ? Math.floor(w.time * 14) % 2
        ? '#ff4a5a'
        : '#ffffff'
      : e.def.boss
        ? '#ffcf3f'
        : '#fff6e0'
    g.alpha(telling ? 1 : 0.75)
    for (let i = 0; i < 5; i++) g.rect(x + d * i, y - (4 - i), 1, (4 - i) * 2 + 1, INK)
    for (let i = 0; i < 4; i++) g.rect(x + d * (i + 1), y - (3 - i), 1, (3 - i) * 2 + 1, col)
    g.alpha(1)
  }
}

// ---------------- floor dressing ----------------
// Every plate is painted with the same empty wet pavement; each stage scatters its own litter
// on it so the floors stop reading as one texture. Seeded by the room, so it never flickers.
const decorCache = new WeakMap()
function decorFor(w) {
  let d = decorCache.get(w)
  if (d) return d
  let s = (w.room.seed ^ 0x5bd1e995) >>> 0
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  const [top, bot] = w.floor
  const len = w.strip ? w.strip.len : W
  const at = () => ({ x: 8 + rnd() * (len - 16), y: top + 6 + rnd() * (bot - top - 8) })
  d = []
  const st = w.room.stage
  const n = (k) => Math.round(k * (0.7 + rnd() * 0.6))
  if (st === 0) {
    d.push({ k: 'manhole', ...at() })
    for (let i = 0; i < n(7); i++) d.push({ k: 'cap', ...at(), c: rnd() < 0.5 ? '#3f8a4a' : '#b8b8c8' })
    for (let i = 0; i < n(5); i++) d.push({ k: 'paper', ...at(), r: rnd() })
  } else if (st === 1) {
    for (let i = 0; i < n(8); i++) d.push({ k: 'ticket', ...at(), r: rnd() })
    for (let i = 0; i < n(5); i++) d.push({ k: 'token', ...at() })
  } else if (st === 2) {
    // the platform's warning strip; a train car has none
    if (!w.strip) d.push({ k: 'tactile', y: top + 3 })
    for (let i = 0; i < n(4); i++) d.push({ k: 'paper', ...at(), r: rnd() })
  } else if (st === 3) {
    for (let i = 0; i < n(26); i++) d.push({ k: 'petal', ...at(), r: rnd() })
  } else if (st === 4) {
    for (let i = 0; i < 3; i++) d.push({ k: 'groove', y: top + 10 + ((bot - top - 14) * (i + 0.5)) / 3 })
    for (let i = 0; i < n(3); i++) d.push({ k: 'puddle', ...at(), c: '#6ab8ff' })
  } else {
    for (let i = 0; i < n(3); i++) d.push({ k: 'puddle', ...at(), c: '#ff3a4a' })
    for (let i = 0; i < n(10); i++) d.push({ k: 'leaf', ...at(), r: rnd() })
  }
  decorCache.set(w, d)
  return d
}
function drawDecor(w, offset = 0) {
  for (const o of decorFor(w)) {
    const x = Math.round(o.x) + offset,
      y = Math.round(o.y)
    switch (o.k) {
      case 'manhole':
        g.alpha(0.55)
        g.ellipse(x, y, 13, 4, '#0c0a18')
        g.ring(x, y, 13, 4, '#5a5470')
        g.line(x - 8, y, x + 8, y, '#3a3450')
        g.alpha(1)
        break
      case 'cap':
        g.alpha(0.8)
        g.rect(x, y, 2, 1, o.c)
        g.alpha(1)
        break
      case 'paper':
        g.alpha(0.35)
        g.rect(x, y, o.r < 0.5 ? 4 : 3, o.r < 0.5 ? 2 : 3, '#d8d0e8')
        g.alpha(1)
        break
      case 'ticket':
        g.alpha(0.6)
        g.rect(x, y, 4, 2, o.r < 0.6 ? '#ff6ab0' : '#ffe14d')
        g.alpha(1)
        break
      case 'token':
        g.alpha(0.8)
        g.ellipse(x, y, 1.5, 1, '#e8b040')
        g.alpha(1)
        break
      case 'tactile':
        g.alpha(0.5)
        g.rect(offset, o.y, W, 4, '#c8a020')
        g.alpha(0.45)
        for (let xx = 2; xx < W; xx += 4) g.rect(offset + xx, o.y + 1, 2, 2, '#ffe060')
        g.alpha(1)
        break
      case 'petal':
        g.alpha(0.75)
        g.rect(x, y, o.r < 0.5 ? 2 : 1, 1, o.r < 0.7 ? '#ffb0d0' : '#ffe0ee')
        g.alpha(1)
        break
      case 'groove':
        g.alpha(0.3)
        g.rect(offset, o.y, W, 1, '#05040e')
        g.alpha(0.12)
        g.rect(offset, o.y + 1, W, 1, '#a0b0ff')
        g.alpha(1)
        break
      case 'puddle':
        g.alpha(0.16)
        g.ellipse(x, y, 16, 3, o.c)
        g.alpha(0.3)
        g.rect(x - 6, y - 1, 7, 1, '#ffffff')
        g.alpha(1)
        break
      case 'leaf':
        g.alpha(0.6)
        g.rect(x, y, 2, 1, o.r < 0.5 ? '#8a2a20' : '#5a1a18')
        g.alpha(1)
        break
    }
  }
}

function shadow(x, y, rx, z = 0, me = false) {
  const k = clamp(1 - z / 220, 0.35, 1)
  g.ellipse(x, y + 1, rx * k, 4 * k, 'rgba(5,4,14,0.55)')
  // the player's own shadow carries a faint light rim, so the lane you stand in reads at a glance
  if (me) g.ring(x, y + 1, rx * k + 1, 4 * k + 1, 'rgba(255,246,224,0.3)')
}

// A band of the hurt vignette, in screen pixels, at a fifth of its strength where it crosses `me`.
function edgeBand(x, y, bw, bh, al, me) {
  const ix0 = me ? Math.max(x, me.x0) : 0,
    ix1 = me ? Math.min(x + bw, me.x1) : 0,
    iy0 = me ? Math.max(y, me.y0) : 0,
    iy1 = me ? Math.min(y + bh, me.y1) : 0
  g.alpha(al)
  if (!me || ix0 >= ix1 || iy0 >= iy1) return g.rect(x, y, bw, bh, '#ff3040')
  // the band round the crossing, then the crossing itself
  g.rect(x, y, bw, iy0 - y, '#ff3040')
  g.rect(x, iy1, bw, y + bh - iy1, '#ff3040')
  g.rect(x, iy0, ix0 - x, iy1 - iy0, '#ff3040')
  g.rect(ix1, iy0, x + bw - ix1, iy1 - iy0, '#ff3040')
  g.alpha(al * 0.2)
  g.rect(ix0, iy0, ix1 - ix0, iy1 - iy0, '#ff3040')
}
// her sprite's box on the screen, a little padded; in the world pass, in the picture's own pixels
function meScreen(w, p, X = scrX, Y = scrY) {
  if (p.st === 'out') return null
  const b = sprBox(playerKey(p), meX(w, p), p.y - p.z, p.dir < 0)
  if (!b) return null
  return { x0: X(w, b.x0) - 3, x1: X(w, b.x1) + 3, y0: Y(w, b.y0) - 3, y1: Y(w, b.y1) + 6 }
}

// ---------------- actors ----------------
// Where she is drawn: her feet, held far enough in from the view's edges that the whole sprite
// shows (the walls let her feet within 22 units of them; her sprite reaches 25-29). The sim's x
// is untouched; this only moves the picture, by 5 units at most. GO and the walk off into the next
// area are meant to leave the frame, so they are left alone.
const ME_EDGE = 27
const meX = (w, p) =>
  w.trans || w.phase === 'go' ? p.x : clamp(p.x, w.cam.x + ME_EDGE, w.cam.x + VW - ME_EDGE)
// The sim takes two steps a draw when the screen runs at 30 Hz, so a one-step flash would be
// missed half the time. 'struckNow' is a hit since the last step drawn, and the shake swaps sides
// once a draw, not once a step.
let seenF = -1,
  prevF = -1,
  draws = 0
function drawClock(w) {
  if (w.frames === seenF) return
  prevF = w.frames < seenF ? w.frames - 1 : seenF
  seenF = w.frames
  draws++
}
const struckNow = (w, e) => e.flash > 0 && e.flashF > prevF && e.flashF <= w.frames
// a body in front of her, close and flashing white from a hit since the last draw
const flashOver = (w, e, p) =>
  e.y > p.y && struckNow(w, e) && Math.abs(e.x - p.x) < bodyW(e) + 24 && e.y - p.y < 30 && p.st !== 'out'
// A sprite's box in world units (feet pivot, flip and scale applied).
function sprBox(key, x, y, flip, sc = 1) {
  const f = g.frameOf(key)
  if (!f) return null
  const [, , fw, fh, px, py, dens = 1] = f
  const k = sc / dens
  const l = (flip ? fw - px : px) * k,
    r = (flip ? px : fw - px) * k
  return { x0: x - l, x1: x + r, y0: y - py * k, y1: y + (fh - py) * k }
}
const STALL_DEPTH = 5 // world units from the stall's front wheels to its back ones
// The player stands behind something big (a boss, a crowd, a cabinet, a stall): her outline is drawn over
// it in her own colour, 1px, so you never lose yourself.
const OUTLINE = { danbi: '#fff6e0', taejin: '#5ef0ff', sori: '#ffb4ef', gangsoe: '#ffcd70' }
function seeThrough(w, p, list) {
  if (p.st === 'out' || p.st === 'dead') return
  const key = playerKey(p)
  const me = sprBox(key, meX(w, p), p.y - p.z, p.dir < 0)
  if (!me) return
  const area = (me.x1 - me.x0) * (me.y1 - me.y0)
  let hid = 0
  for (const [y, , e] of list) {
    if (!e || y <= p.y + 0.1 || e.hidden || (e.dead && !e.def.boss)) continue
    const { sc, z } = bodyProjection(w, e)
    const b = sprBox(enemyKey(e), e.x, e.y - z, e.dir < 0 !== !!e.flip, sc)
    if (!b) continue
    const ix = Math.min(me.x1, b.x1) - Math.max(me.x0, b.x0),
      iy = Math.min(me.y1, b.y1) - Math.max(me.y0, b.y0)
    if (ix > 0 && iy > 0) hid += ix * iy
  }
  for (const k of w.props)
    if (k.gim && k.y > p.y + 0.1 && Math.abs(k.x - p.x) < 14 && k.y - p.y < 40 && k.kind === 'cabinet')
      hid = area
  const s = w.stall
  if (s?.hp > 0 && s.y - STALL_DEPTH > p.y + 0.1 && Math.abs(s.x - p.x) < 40) hid = area
  if (hid < area * 0.27) return
  // Restore enough of the real pose to read which way the bat is facing.
  // Keep the foreground enemy visible through the player.
  if (hid >= area * 0.41)
    g.sprHue(key, meX(w, p), p.y - p.z, paletteOf(w.run.char, w.run.color), {
      flip: p.dir < 0,
      alpha: 0.85,
    })
  g.sprOutline(key, meX(w, p), p.y - p.z, OUTLINE[w.run.char] || OUTLINE.danbi, { flip: p.dir < 0 })
}
function drawPlayer(w, p) {
  if (p.st === 'out') return
  const key = playerKey(p)
  // a heavy connect holds her a pixel into the swing for the first half of the freeze (World.hit)
  const n = w.nudge
  const lean = n && w.hitstop > 0 && w.frames - n.f < n.n / 2 ? n.dir : 0
  const x = meX(w, p) + lean,
    y = p.y - p.z
  // the 2P colour bought in DOJO, if she wears one
  const pal = paletteOf(w.run.char, w.run.color)
  const blink =
    p.inv > 0.3 &&
    p.st !== 'dodge' &&
    p.st !== 'special' &&
    w.phase !== 'clear' &&
    Math.floor(w.time * 20) % 2 === 0
  if (p.webUntil > w.time) {
    g.oval(x, p.y, 18, 6, '#cca7ff')
    g.oval(x, p.y, 10, 3, '#cca7ff')
    for (let i = -1; i <= 1; i++) g.line(x + i * 12, p.y - 5, x - i * 12, p.y + 5, '#cca7ff')
  }
  if (onBase(w, p) && p.z < 15) {
    const dir = p.dir,
      t = (w.time * 5) % 1
    const live = p.running || p.inp.x
    const col = live ? '#72ffeb' : '#ffe474'
    for (let j = 0; j < (live ? 3 : 2); j++) {
      const dx = x - dir * (14 + j * 8 + 4 * t)
      for (let i = -3; i <= 3; i++) {
        g.rect(dx - dir * Math.abs(i) - 1, p.y - 3 + i, 4, 2, '#201629')
        g.rect(dx - dir * Math.abs(i), p.y - 4 + i, 2, 1.3, col)
      }
    }
    if (live) g.oval(x, p.y, 17, 6, '#94ffde')
  }
  if (crossed(p)) {
    g.oval(x, p.y - 1, 19, 6, '#ffe177')
    g.star(x - p.dir * 15, p.y - 35, 8, 2, 4, 0, '#fff5ac')
    g.star(x - p.dir * 15, p.y - 35, 4, 1, 4, 0, '#ffffff')
  }
  if (p.st === 'charge') {
    const lvl = p.chargeLvl
    // white says let go: a boss that has read the CHARGE turns it steel (sim/duel.js)
    const steel = wouldCatch(w, p)
    const sweet = sweetAtRelease(p, w.b, 1 / 60)
    const c = steel
      ? READ_C
      : sweet
        ? '#ffffff'
        : p.focus > 0
          ? '#e49dff'
          : lvl === 2
            ? '#ffcf3f'
            : lvl === 1
              ? '#fff6e0'
              : '#8a86a8'
    g.ring(x, p.y - 2, 16 + Math.sin(w.time * 30) * 2, 5, c)
    if (lvl >= 1) for (let i = 0; i < 3; i++) g.rect(x + (r() - 0.5) * 30, y - r() * 60, 1, 2 + lvl, c)
    if (p.focus > 0) focusRings(w, p, x, y)
    g.sprRim(key, x, y, c, {
      flip: p.dir < 0,
      alpha: blink ? 0.8 : 1,
      flash: sweet && !steel ? 0.6 : 0,
      hue: pal,
    })
    return
  }
  if (p.shield > 0 && (!p.ironUntil || p.ironUntil - w.time > 0.45 || w.frames % 6 < 4))
    g.ring(x, y - 32, 18, 34, 'rgba(255,225,77,0.5)')
  const a = p.st === 'atk' ? p.atk : null
  const af = a ? p.t * 60 * w.b.atkSpeed : 0
  // the manhole overhead: shoulder-wide, behind her head, its rim in her open hands (the T2
  // fingertips reach 140px up the frame, the palms ~134)
  if (a?.heave && af < a.start) itemPix('manhole_up', x, y - 109 / ZOOM + (Math.floor(af / 6) % 2), { r: 24 })
  g.sprHue(key, x, y, pal, {
    flip: p.dir < 0,
    alpha: blink ? 0.76 : 1,
    // the tiger is called in a cyan flare; the WISP DASH leaves him readable among his after-images
    flash: p.st === 'special' ? (p.wisp || p.rite ? 0.15 : 0.5) : 0,
    flashColor: p.rite?.silk ? '#ff90e3' : p.rite ? '#ffb033' : '#5ef0ff',
  })
  if (a?.relay && af < a.start + a.active) {
    g.sprOutline(key, x, y, a.color, { flip: p.dir < 0 })
    for (let i = 0; i < 4; i++) {
      const end = x - p.dir * (12 + ((w.frames * 3 + 11 * i) % 28)),
        yy = y - 9 - i * 7
      g.line(end - p.dir * (10 + 4 * i), yy, end, yy, i % 2 ? a.color : '#fff9d3', 1.25)
    }
  }
  if (a && w.belt) {
    // One glint on the live recovery frames. The larger gold ring also
    // marks the opportunity to bat a bounce straight off the floor.
    const bounce = a.bound && p.bounceAt != null && w.time - p.bounceAt < 0.26
    if (bounce || (p.buf.a < 0 && onBeat(p, af))) {
      const dx = x + p.dir * 24,
        dy = y - (bounce ? 16 : 41)
      const len = bounce || p.sheet === 'sori' ? 8 : 5
      if (p.sheet === 'sori' && !bounce) {
        const u = clamp((af - a.start - a.active) / 7, 0, 1)
        g.ring(dx, dy, 15 - 9 * u, 15 - 9 * u, '#fb8cdc', 2)
        g.ring(dx, dy, 10, 10, '#fff1cb')
      }
      g.rect(dx - 1, dy - len, 2, len * 2 + 1, '#ffb647')
      g.rect(dx - len, dy - 1, len * 2 + 1, 2, '#ffb647')
      g.rect(dx - 1, dy - 1, 3, 3, '#ffffe4')
      if (bounce) g.ring(x, p.y, 21, 6, '#ffda57')
    } else if (p.accent && af <= a.start + a.active) g.sprOutline(key, x, y, '#ffde55', { flip: p.dir < 0 })
  }
  if (a?.kind === 'item') {
    const f = af
    if (a.fungo && f < a.start && p.held) {
      // tossed up in front of her, coming down into the swing
      const k = f / a.start
      itemPix(p.held.kind, x + p.dir * (10 + k * 8), y - 44 - Math.sin(k * Math.PI) * 26)
    } else if (a.toss && f < a.start && p.held) {
      // low in the front hand as she crouches; a firecracker is lit by then
      itemPix(p.held.kind, x + p.dir * 10, y - 20, { t: w.time, lit: p.held.kind === 'cracker' && f > 3 })
    }
  } else if (p.held && p.st !== 'knock' && p.st !== 'down') {
    // carried at the hip
    itemPix(p.held.kind, x - p.dir * 9, y - 30)
  }
}

// ---------------- floor items (items.js) ----------------
// Drawn in screen pixels so the little sprites stay crisp under the 1.5x camera.
const IPAL = {
  x: INK,
  w: '#fff6e0',
  s: '#cfc2ac',
  r: '#e8343f',
  d: '#2a2630',
  g: '#4a4452',
  o: '#ff8a3d',
  y: '#ffcf3f',
  i: '#3a4050',
  m: '#6a7486',
  l: '#9aa6b8',
  p: '#ff7a7a',
  f: '#cfc2ac', // a fuse's tip: sparks while lit (itemIcon)
  G: '#3fae6a',
  H: '#a8f0c8',
  k: '#1f6a40',
  b: '#3a6ad8',
}
const IART = {
  ball: [
    '..xxxxx..',
    '.xwwwwwx.',
    'xrwwwwwrx',
    'xwrwwwrwx',
    'xwrwwwrwx',
    'xwrwwwrsx',
    'xrwwwwsrx',
    '.xsssssx.',
    '..xxxxx..',
  ],
  coal: [
    '.xxxxxxxxx.',
    'xgggggggggx',
    'xgogogogogx',
    'xggggggyggx',
    'xgogogogogx',
    'xxgggggggxx',
    'xdddddddddx',
    'xdgdddgdddx',
    'xdddddddddx',
    'xdgdddgdddx',
    '.xxxxxxxxx.',
  ],
  // a fat red paper tube, gold bands, a twine fuse
  cracker: [
    '.....f.',
    '....s..',
    '...s...',
    '.xxsxx.',
    'xprrrrx',
    'xyyyyyx',
    'xprrrrx',
    'xpwwrrx',
    'xprrrrx',
    'xyyyyyx',
    'xprrrrx',
    '.xxxxx.',
  ],
  // a green glass bottle, foil cap, white label
  soju: [
    '..xx..',
    '.xllx.',
    '.xGGx.',
    '.xGHx.',
    '.xGGx.',
    'xGGGHx',
    'xGGGHx',
    'xwwwwx',
    'xwbbwx',
    'xwwwwx',
    'xGGGHx',
    'xkGGHx',
    'xkGGGx',
    '.xxxx.',
  ],
}
// the thrown bottle turns end over end: on its side and upside down, from the same rows
IART.soju_side = IART.soju[0].split('').map((_, i) => IART.soju.map((row) => row[i]).join(''))
IART.soju_down = [...IART.soju].reverse()
// Big world pictures, baked once into little canvases (screen pixels, bottom centre pivot).
const baked = {}
function bake(key, w, h, paint) {
  if (baked[key]) return baked[key]
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')
  const px = []
  paint((i, j, col) => {
    if (i >= 0 && j >= 0 && i < w && j < h) px[j * w + i] = col
  })
  // ink outline round every painted pixel
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (px[j * w + i]) continue
      const n = (a, b) => a >= 0 && b >= 0 && a < w && b < h && px[b * w + a] && px[b * w + a] !== 'o'
      if (n(i - 1, j) || n(i + 1, j) || n(i, j - 1) || n(i, j + 1)) px[j * w + i] = 'o'
    }
  for (let k = 0; k < px.length; k++)
    if (px[k]) {
      x.fillStyle = px[k] === 'o' ? INK : px[k]
      x.fillRect(k % w, (k / w) | 0, 1, 1)
    }
  return (baked[key] = c)
}
// A cast-iron lid: rim, a raised ring and a grid of studs. rx/ry squash it onto the floor;
// rot turns the studs (it rolls on its edge when heaved).
function lid(rx, ry, rot = 0) {
  const steps = 8
  // the stud grid repeats every quarter turn, so the steps span 90 degrees
  const q = Math.round(((((rot / (Math.PI / 2)) % 1) + 1) % 1) * steps) % steps
  const key = `lid${rx}|${ry}|${q}`
  return bake(key, rx * 2 + 3, ry * 2 + 3, (set) => {
    const a = (q / steps) * (Math.PI / 2),
      ca = Math.cos(a),
      sa = Math.sin(a)
    for (let j = -ry; j <= ry; j++)
      for (let i = -rx; i <= rx; i++) {
        const u = i / rx,
          v = j / ry,
          d = Math.hypot(u, v)
        if (d > 1.02) continue
        let col = '#4a5262'
        if (d > 0.8) col = u - v < -0.3 ? '#9aa6b8' : u - v > 0.5 ? '#2e3442' : '#6a7486'
        else if (Math.abs(d - 0.56) < 0.08) col = '#8c98aa'
        else {
          // studs on a turned grid
          const gu = (u * ca - v * sa) * 4.2,
            gv = (u * sa + v * ca) * 4.2
          const fu = gu - Math.round(gu),
            fv = gv - Math.round(gv)
          if (Math.abs(fu) < 0.2 && Math.abs(fv) < 0.2) col = d < 0.45 ? '#aab6c6' : '#7c8798'
        }
        set(i + rx + 1, j + ry + 1, col)
      }
  })
}
function drawBaked(c, sx, sy) {
  g.ctx.drawImage(c, Math.round(sx - c.width / 2), Math.round(sy - c.height))
}
// an item picture with its bottom centre at screen pixel sx, sy (no camera); the HUD uses it too
export function itemIcon(kind, sx, sy, o = {}) {
  const art = IART[kind]
  if (!art) return
  const w0 = art[0].length,
    h0 = art.length
  const ox = Math.round(sx - (w0 >> 1)),
    oy = Math.round(sy - h0)
  for (let j = 0; j < h0; j++)
    for (let i = 0; i < w0; i++) {
      const c = art[j][o.flip ? w0 - 1 - i : i]
      if (c === '.') continue
      let col = IPAL[c]
      // the briquette's holes flicker
      if (c === 'o' && o.t != null && Math.floor(o.t * 8 + i) % 3 === 0) col = '#ffcf3f'
      // a lit fuse spits sparks
      if (c === 'f' && o.lit) col = Math.floor((o.t || 0) * 24) % 2 ? '#ffffff' : '#ffcf3f'
      g.rect(ox + i, oy + j, 1, 1, col)
    }
}
function itemPix(kind, wx, wy, o = {}) {
  const sx = g.toScreenX(wx),
    sy = g.toScreenY(wy)
  const cam = drawWorld.cam
  g.camera(null)
  // a lid is about shoulder-wide on her (60cm against a 165cm frame)
  if (kind === 'manhole') drawBaked(lid(20, 6), sx, sy)
  else if (kind === 'manhole_up') drawBaked(lid(o.r || 20, o.ry || o.r || 20, o.rot || 0), sx, sy)
  else itemIcon(kind, sx, sy, o)
  g.camera(cam)
}
function drawItem(w, it) {
  const x = it.x,
    y = it.y - it.z
  if (it.fly) {
    if (it.kind === 'manhole') {
      // rolling on its edge down the lane, face to the camera; squashed for a frame as it leaves her hands
      const ry = it.fly.dist < 8 ? 15 : 20
      itemPix('manhole_up', x, y + 1, { rot: it.fly.spin * 0.3 * Math.sign(it.vx || 1), ry })
      for (let i = 0; i < 3; i++)
        g.rect(x - Math.sign(it.vx) * (12 + r() * 16), y - 2 - r() * 14, 4, 1, '#c8d0e0')
    } else if (it.kind === 'soju') {
      // end over end: upright, on its side, upside down, on its other side
      const q = Math.floor(it.fly.spin / 1.6) % 4
      const k = q === 0 ? 'soju' : q === 2 ? 'soju_down' : 'soju_side'
      itemPix(k, x, y + (q % 2 ? 0 : 6), { flip: q === 3 })
    } else if (it.kind === 'cracker') {
      itemPix('cracker', x, y + 4, { t: w.time, lit: true })
      for (let i = 0; i < 2; i++)
        g.rect(x - Math.sign(it.vx) * (5 + r() * 9), y - 3 - r() * 6, 1, 1, r() < 0.5 ? '#ffffff' : '#ffcf3f')
    } else {
      itemPix('coal', x, y + 2, { t: w.time })
      for (let i = 0; i < 2; i++)
        g.rect(
          x - Math.sign(it.vx) * (6 + r() * 10),
          y - 4 - r() * 6,
          2,
          2,
          r() < 0.5 ? '#ff6a3d' : '#ffcf3f'
        )
    }
    return
  }
  const bob = it.z > 0 ? 0 : Math.round(Math.sin(w.time * 4 + it.x) * 1)
  const lid = it.kind === 'manhole'
  if (lid) itemPix('manhole', x, y + 3)
  const height = lid ? 8 : floorGear(w, it, y)
  if (it.lit != null) {
    // the last of the fuse: a ring pulsing round it says stand clear
    if (it.lit < 0.45 && Math.floor(w.time * 16) % 2) g.ring(x, y - 1, 10, 4, '#ffcf3f')
    return
  }
  // a small arrow over anything you can pick up; gold when ATTACK would take it
  if (it.z <= 0 && it.t > 0.3) {
    const p = w.player
    const near = Math.abs(p.x - it.x) < 22 * w.b.pickReach && Math.abs(p.y - it.y) < 10
    if (near || (it.t < 1.5 && Math.floor(w.time * 4) % 2)) {
      const ay = y - height - 4 + bob
      const c = near ? '#ffcf3f' : '#fff6e0'
      g.rect(x - 3, ay - 3, 7, 2, INK)
      g.rect(x - 2, ay - 1, 5, 2, INK)
      g.rect(x - 2, ay - 3, 5, 1, c)
      g.rect(x - 1, ay - 2, 3, 1, c)
      g.rect(x, ay - 1, 1, 1, c)
    }
  }
}

// ---------------- look details of the variants (view only; the sim keeps the state) ----------------
// Hasted by a howl (sim/enemy.js e.howled): a lit ring on the floor with lights running round it
// and sparks climbing off it. It sits at the feet, so a red wind-up rim still reads over it.
function hasteMark(w, e, sc) {
  // the last second blinks out
  if (e.howled - w.time < 1 && Math.floor(w.time * 12) % 2) return
  const rx = e.def.w * sc + 9,
    ry = 4.5,
    k = (w.time * 2.5) % 1
  g.alpha(0.22)
  g.ellipse(e.x, e.y + 1, rx, ry, '#ffb36b')
  g.alpha(1)
  g.ring(e.x, e.y + 1, rx, ry, '#ffb36b')
  g.ring(e.x, e.y + 1, rx - 2, ry - 1, '#c9741f')
  g.alpha(0.85 * (1 - k))
  g.ring(e.x, e.y + 1, rx + 7 * k, ry + 2.5 * k, '#ffcf3f')
  g.alpha(1)
  for (let i = 0; i < 4; i++) {
    const a = w.time * 9 + (i * Math.PI) / 2
    g.rect(e.x + Math.cos(a) * rx - 1, e.y + Math.sin(a) * ry, 2, 2, '#fff6e0')
  }
  for (let i = 0; i < 5; i++) {
    const t = (w.time * 1.8 + i / 5 + e.x * 0.013) % 1
    g.alpha(1 - t)
    g.rect(e.x + (i - 2) * rx * 0.45, e.y - 2 - t * 22, 2, 4, i % 2 ? '#ffcf3f' : '#ffb36b')
  }
  g.alpha(1)
}
// A mid-boss carries spirit fire along its back, away from the face (def.aura: light, mid, deep).
// The grunts it is grown from have none, so even at a glance it is not one of them enlarged.
function spiritFire(w, e, x, y, sc) {
  const f = g.frameOf(enemyKey(e))
  const top = f ? (f[5] / (f[6] || 1)) * sc : e.def.h * sc
  const [c0, c1, c2] = e.def.aura
  for (let i = 0; i < 8; i++) {
    const t = (w.time * 1.3 + i * 0.37) % 1
    const bx = Math.round(x - e.dir * (4 + i * 2.8) * sc + Math.sin(w.time * 6 + i * 2.1) * 1.5)
    const by = Math.round(y - top * (0.9 - i * 0.04) - t * 14)
    g.alpha(t < 0.7 ? 0.95 : 0.55)
    if (t < 0.55) {
      // a teardrop: wide at the foot, a point on top, a light core
      g.rect(bx - 3, by, 6, 4, c1)
      g.rect(bx - 2, by - 4, 4, 4, c1)
      g.rect(bx - 1, by - 8, 2, 4, c2)
      g.rect(bx - 1, by - 2, 3, 4, c0)
    } else {
      g.rect(bx - 1, by, 3, 4, c2)
      g.rect(bx, by - 3, 1, 3, c2)
    }
  }
  g.alpha(1)
}
// GEUMGANG: a guardian's nimbus behind the head, drawn under the body
function nimbus(w, e, x, y, sc) {
  const f = g.frameOf(enemyKey(e))
  const top = f ? (f[5] / (f[6] || 1)) * sc : e.def.h * sc
  // wide enough to stand clear of the shoulders
  const cx = x - e.dir * 2 * sc,
    cy = y - top * 0.76,
    rr = top * 0.34
  g.alpha(0.16)
  g.ellipse(cx, cy, rr, rr, '#ffd24a')
  g.alpha(0.9)
  g.ring(cx, cy, rr, rr, '#ffd24a')
  g.ring(cx, cy, rr - 2, rr - 2, '#c9741f')
  for (let i = 0; i < 8; i++) {
    const a = w.time * 0.8 + (i * Math.PI) / 4
    g.rect(cx + Math.cos(a) * (rr + 3) - 1, cy + Math.sin(a) * (rr + 3) - 1, 2, 2, '#fff6e0')
  }
  g.alpha(1)
}
// RED MASK's guard, drawn while the sim would block (sim/world.js hit: not broken, on its feet,
// not reeling): a paper ward held out on the side it faces, torn once for each blow that glanced
// off it. A break tears it in two; it blinks back in before the guard returns. Screen pixels, two
// to a cell, so the charm stays crisp under the camera.
const WARD = [
  '.......',
  '.rrrrr.',
  '.r...r.',
  '.rr.rr.',
  '...r...',
  '.rrrrr.',
  '.r.r...',
  '.r.rrr.',
  '.r...r.',
  '...rr..',
  '.......',
]
const TEARS = [
  [0, 2, 1, 2, 1, 3],
  [6, 7, 5, 7, 5, 8, 4, 8],
  [0, 5, 1, 5, 2, 6, 3, 6, 4, 5, 5, 5, 6, 4],
]
function wardSlip(sx, sy, hits, from = 0, to = WARD.length) {
  const X = Math.round(sx) - 7,
    Y = Math.round(sy) - 11
  g.rect(X - 1, Y + from * 2 - 1, 16, (to - from) * 2 + 2, INK)
  g.rect(X, Y + from * 2, 14, (to - from) * 2, '#ffe9a8')
  if (!from) g.rect(X, Y, 14, 2, '#d8a94a')
  for (let j = from; j < to; j++)
    for (let i = 0; i < 7; i++) if (WARD[j][i] === 'r') g.rect(X + i * 2, Y + j * 2, 2, 2, '#d8342c')
  for (let n = 0; n < Math.min(hits, TEARS.length); n++)
    for (let i = 0; i < TEARS[n].length; i += 2) {
      const ty = TEARS[n][i + 1]
      if (ty >= from && ty < to) g.rect(X + TEARS[n][i] * 2, Y + ty * 2, 2, 2, INK)
    }
}
const SNAP = 0.45
function guardWard(w, e, x, y, sc) {
  const d = e.dir
  const broken = e.guardBroken && w.time < e.guardT
  // The torn paper is RED MASK's break animation. Any other shield is its gold arc, and snaps.
  const since = w.time - (e.guardT - 5)
  if (!guardUp(e, w.time) && !(broken && (e.def.ward || since < SNAP))) return
  const sx = g.toScreenX(x + d * (e.def.w + 9) * sc),
    sy = g.toScreenY(y - e.def.h * sc * 0.6)
  const cam = drawWorld.cam
  g.camera(null)
  if (broken && !e.def.ward) {
    // five lengths of the arc, thrown off the way it faced
    const t = since
    if (t < 0.3 || Math.floor(w.time * 30) % 2)
      for (const rim of [2, 0])
        for (let n = -17; n <= 17; n++) {
          const i = Math.round(n / 7),
            j = n - i * 7
          const X = Math.round(sx + d * (13 - (n * n) / 22 + t * (150 - 24 * Math.abs(i)) + j * i * t * 3))
          const Y = Math.round(sy + n + t * i * 90 + t * t * 160)
          g.rect(
            X - rim / 2,
            Y - rim / 2,
            3 + rim,
            2 + rim,
            rim ? INK : t < 0.08 || !j ? '#fff6e0' : '#ffd24a'
          )
        }
  } else if (broken) {
    const t = since
    if (t < 0.7) {
      if (t < 0.5 || Math.floor(w.time * 20) % 2) {
        // torn in two: one half thrown up and back, the other dropped, scraps flying
        wardSlip(sx - d * t * 34, sy - t * 50 + t * t * 100, 3, 0, 5)
        wardSlip(sx + d * t * 18, sy + t * t * 120, 3, 5)
        for (let i = 0; i < 8; i++) {
          const a = i * 0.8 + 0.4
          g.rect(
            sx + Math.cos(a) * t * 70,
            sy + Math.sin(a) * t * 46 + t * t * 60,
            3,
            2,
            i % 2 ? '#ffe9a8' : '#d8342c'
          )
        }
      }
    } else if (e.guardT - w.time < 0.8 && Math.floor(w.time * 10) % 2) wardSlip(sx, sy, 3)
  } else {
    const bob = Math.round(Math.sin(w.time * 5 + e.x * 0.1) * 1.5)
    // the guard itself: a gold arc bowed toward whoever is in front
    g.alpha(0.78 + 0.2 * Math.sin(w.time * 9))
    for (let j = -16; j <= 16; j++)
      g.rect(Math.round(sx + d * (13 - (j * j) / 22)) - 1, sy + bob + j, 2, 1, j % 4 ? '#ffd24a' : '#fff6e0')
    g.alpha(1)
    if (e.def.ward) wardSlip(sx, sy + bob, e.guardHits || 0)
  }
  g.camera(cam)
}

// All named opponents have the upper row to themselves. Work from
// the height of the drawing, including the headdress, not the collision
// box. Use one stance height across poses to avoid a pulse on each hit.
const stature = new WeakMap()
function statureOf(def) {
  if (!stature.has(def)) {
    let height = def.h
    for (const key of def.sprite) {
      const frame = g.frameOf(key)
      if (frame) height = Math.max(height, frame[5] / (frame[6] || 1))
    }
    stature.set(def, height)
  }
  return stature.get(def)
}
// ...and as it is drawn where it stands: what a close-up leaves room for (view/closeup.js)
export const stands = (w, e) => statureOf(e.def) * bodyProjection(w, e).sc
function bodyProjection(w, e) {
  const scale = e.scale || 1
  if (!w.belt || (!e.def.boss && !e.bounty)) return { sc: scale, z: e.z }
  // The bar and its margin are screen pixels, independent of the field of view.
  const space = e.y - w.cam.y - 36 / ZOOM
  const tall = statureOf(e.def) * scale
  // The king jumps towards the viewer. The wolf leaves the stage
  // vertically before the falling silhouette takes over the reticle.
  const jump = e.z > 0 && e.st === 'mv'
  const arc = jump ? e.z * 0.84 : 0
  const k = clamp(space / (tall + arc), jump ? 0.5 : 0.6, 1)
  return { sc: scale * k, z: jump ? arc * k : e.z }
}
function enemyKey(e) {
  if (e.kind === 'pike' && spearTip(e)?.active) return e.def.sprite[3]
  return (e.def.boss && playPose(e)) || e.frame || e.def.sprite[0]
}
// what the HOME RUN's body is drawn from (view/shot.js)
const bodyOf = (w, e) => ({
  key: enemyKey(e),
  sc: bodyProjection(w, e).sc,
  hue: e.def.hue || 0,
  h: e.def.h,
  flip: e.dir < 0 !== !!e.flip,
})
function drawEnemy(w, e) {
  if (e.hidden) return
  if (w.shot?.sky?.e === e && w.shot.k) return drawRide(w, e, bodyOf(w, e))
  if (e.st === 'act' && e.kind === 'potroll') return drawPot(w, e)
  if (e.dead && !e.def.boss && !e.ash) {
    if (e.st === 'dead' && e.deathT > 0.4 && Math.floor(e.deathT * 20) % 2 === 0) return
  }
  // No bat reaches it while it gets up, nor for a beat after (sim World.targetable): it flickers
  // until it can be hit again
  if (!e.dead && !e.def.boss && (e.st === 'getup' || e.inv > 0) && w.frames % 6 < 2) return
  const key = enemyKey(e)
  const { sc, z } = bodyProjection(w, e)
  const x = e.x,
    y = e.y - z - (e.bob || 0) / ZOOM
  if (e.ash) return drawAsh(w, e, key, x, y, sc)
  if (e.loaded && !e.dead) return drawLoaded(w, e, key, x, y, sc, draws)
  if (e.def.daljip) festivalTrail(w, e)
  if (w.play?.kind === 'banner' && e.standard) standard(w, e, sc)
  // Short speed lines converge on the actual batted body. Keep the contact frame clear.
  if (e.fly && e.st === 'air' && e.z > 4 && Math.abs(e.vx) > 145) {
    const d = Math.sign(e.vx)
    const length = Math.min(54, Math.abs(e.vx) * 0.075)
    const col = e.fly.pitching
      ? '#ff4424'
      : e.fly.sweet
        ? '#ffcf3f'
        : sentColor(e.fly) || (e.fly.by === 'charge' ? '#5ef0ff' : '#fff6e0')
    const h = y - 26
    for (const j of [-1, 0, 1]) {
      const span = length * (j === 0 ? 1 : 0.67)
      g.alpha(j === 0 ? 0.9 : 0.55)
      g.line(
        x - d * (18 + span),
        h + j * 7 + (span * e.vz) / Math.abs(e.vx),
        x - d * 12,
        h + j * 6,
        col,
        j === 0 ? 2 : 1
      )
    }
    g.alpha(1)
  }
  // one drawn frame of white on contact; the rest of the freeze shows the hit pose
  const flash = struckNow(w, e) ? 0.9 : 0
  const o = { flip: e.dir < 0 !== !!e.flip, scale: sc, flash, flashColor: e.flashC || '#ffffff' }
  if (e.st === 'act' && e.kind === 'spin') {
    o.flip = !!(Math.floor(e.t * 18) % 2)
    o.squash = 1 + 0.055 * Math.sin(e.t * 33)
    g.oval(x, y - 15, 29, 6, '#dea551')
    g.oval(x, y - 12, 24, 5, '#ffe2a1')
  } else if (e.st === 'rec' && e.kind === 'spin') {
    for (let i = 0; i < 3; i++) {
      const a = w.time * 7 + (Math.PI * 2 * i) / 3
      g.star(x + Math.sin(a) * 13, y - 50 + Math.cos(a) * 3, 3, 1, 4, a, '#ffde54')
    }
  }
  if (e.landT > 0) o.squash = 0.86
  // stepping out of the dark at the back of the floor
  if (e.door > 0) {
    o.flash = clamp(e.door / 0.5, 0, 1) * 0.85
    o.flashColor = INK
    o.alpha = clamp(1.2 - e.door / 0.5, 0.3, 1)
  }
  if (e.def.boss && e.dead) {
    if (e.t > 0.8) {
      // it flickers as a ghost's body does, and the last blast (sim/boss.js) takes it away
      if (e.t > 2.05 || (e.t > 1.4 && Math.floor(e.t * 20) % 2 === 0)) return
      o.flash = Math.floor(e.t * 12) % 2 ? 0.45 : 0
      o.flashColor = '#ff4a5a'
    }
  }
  // The victim shakes in place for as long as the blow was worth (sim World.hit hsF/hsN), frozen
  // or not (a crowd cuts the street's freeze, not this): side to side on its feet, up and down
  // in the air, widest on contact and gone by the end. Only the picture moves; the body the bat
  // and the shots meet stays put.
  const since = w.frames - (e.hsF ?? -99)
  if (since <= e.hsN && !e.gone) {
    const a = Math.round((e.hsN >= 7 ? 3 : 2) * (1 - since / (e.hsN + 1)))
    const d = (draws % 2 ? -1 : 1) * a
    if (e.hsAir) o.oy = (o.oy || 0) + d
    else o.ox = (o.ox || 0) + d
  }
  if (e.flinch > 0 && !e.dead) {
    o.squash = (o.squash || 1) * (e.flinch > 0.08 ? 0.94 : 0.97)
    o.ox = (o.ox || 0) + Math.round((e.flinchDir || 1) * (e.flinch > 0.08 ? 2 : 1))
  }
  // telegraph: pulsing red rim on every wind-up
  const telling = e.st === 'tell' || (e.def.boss && e.st === 'mv' && e.frame === e.def.sprite[2])
  // colour variants are the same frames with the hue turned
  const hue = e.def.hue || 0
  const rim =
    telling && !e.dead
      ? Math.floor(w.time * 16) % 2
        ? '#ff4a5a'
        : '#ffd0d0'
      : e.elite || e.affix?.size
        ? e.affix?.size
          ? AFFIXES[[...e.affix][0]].color
          : '#ff4a5a'
        : null
  // PACK LEADER's howl: an amber ring turning under every hasted ghost, drawn under the body
  if (e.howled > w.time && !e.dead && !(e.door > 0)) hasteMark(w, e, sc)
  if (e.blessed > w.time && !e.dead) {
    g.oval(x, y - 26, 23, 34, '#64e5ab')
    g.oval(x, y - 27, 24, 33, '#196975')
  }
  if (e.def.halo && !e.dead && !(e.door > 0)) nimbus(w, e, x, y, sc)
  // a dark keyline outside the colour rim keeps it off a red or busy backdrop and apart from
  // the body behind it (one cached picture: gfx.js sprKeyline)
  if (rim && !(e.def.boss && bossKeyline(e, key, x, y, rim, INK, o))) g.sprKeyline(key, x, y, rim, INK, o)
  // a wind-up also reddens the body in beats, so it never reads as a steady elite rim
  if (telling && !e.dead && !o.flash && Math.floor(w.time * 8) % 2) {
    o.flash = 0.28
    o.flashColor = '#ff4a5a'
  }
  if (!(e.def.boss && bossSprite(w, e, key, x, y, o, hue))) g.sprHue(key, x, y, hue, o)
  if (!e.dead && !(e.door > 0)) {
    if (e.def.aura) spiritFire(w, e, x, y, sc)
    if (e.def.shield) guardWard(w, e, x, y, sc)
    if (e.st === 'tell') {
      const tip = spearTip(e),
        left = e.tell - e.t
      if (e.kind === 'parry' && left > COUNTER_TIME) {
        for (let i = -3; i < 3; i++)
          g.line(
            x + e.dir * (21 - i * i * 0.9),
            y - 35 + i * 6,
            x + e.dir * (21 - (i + 1) ** 2 * 0.9),
            y - 29 + i * 6,
            e.parried ? '#ffb639' : '#a9edff',
            1.6
          )
      }
      // the COUNTER star: a set tap begun now counters this wind-up (sim/marks.js counterOpen). Full
      // (★) once she has stood still long enough to throw it, and on until a COUNTER she swung
      // lands; hollow (☆) while she is moving (sim/player.js counterStar)
      const star = counterStar(w, e)
      if (star) {
        const tx = tip?.x ?? x + e.dir * 20 * sc,
          ty = y - (tip?.z ?? e.def.h * sc * 0.62),
          set = star !== 'hollow',
          late = star === 'late',
          up = -Math.PI / 2
        g.star(tx, ty, 12, 5, 5, up, INK)
        g.star(tx, ty, late ? 10 : 9, 4, 5, up, late ? '#fff9ec' : '#ffcd52')
        if (set) g.ellipse(tx, ty, 1.5, 1.5, '#fffdee')
        else g.star(tx, ty, 5.5, 2.4, 5, up, INK)
      }
    }
  }
  if (e.affix?.has('ghost')) {
    g.alpha(0.35)
    g.spr(key, x + Math.sin(w.time * 6) * 3, y, { ...o, sil: '#8fe8ff' })
    g.alpha(1)
  }
  // no bar on the floor: the foe you hit shows its face, name and life in the HUD's enemy slot
  // (view/hud.js), the way the old cabinets did
  if (e.burn > 0 && !e.dead && r() < 0.5)
    g.rect(x + (r() - 0.5) * 16, y - r() * e.def.h, 2, 2, r() < 0.5 ? '#ff6a3d' : '#ffcf3f')
  if (e.def.boss && !e.dead && e.mv && w.time - e.guardAt < 0.2) {
    // A blocked hit shivers at the front, leaving the back exposed.
    for (let i = -4; i < 4; i++) {
      const ax = x + e.dir * (24 - i * i * 0.41)
      g.line(ax, y - 41 + i * 6, x + e.dir * (24 - (i + 1) ** 2 * 0.41), y - 35 + i * 6, '#90c6ff', 1.7)
    }
  }
  const dizzy =
    ((e.def.boss || e.bounty) && e.st === 'stagger' && !e.dead) ||
    e.st === 'grabbed' ||
    (e.stun > 0.5 && e.st === 'hurt' && e.guardBroken)
  if (dizzy) {
    // three baseballs circling the head
    const top = (sprBox(key, x, y, o.flip, sc)?.y0 ?? y - e.def.h * sc) - 6
    if (e.st === 'stagger' && e.opening && !e.opening.spent) {
      const k = 5 + Math.sin(13 * w.time) * 1.6
      g.star(x, top, k + 2, 2.6, 4, 0, '#301022')
      g.star(x, top, k, 2, 4, 0, e.opening.cue ? '#ffd441' : '#7ffff9')
    }
    const rad = 10 * sc
    for (let i = 0; i < 3; i++) {
      const a = w.time * 7 + (i * Math.PI * 2) / 3
      const bx = x + Math.cos(a) * rad,
        by = top + Math.sin(a) * rad * 0.35
      g.rect(bx - 1.5, by - 1.5, 3, 3, '#05040e')
      g.rect(bx - 1, by - 1, 2, 2, '#fff6e0')
      g.rect(bx, by - 1, 1, 1, '#ff4a5a')
    }
  }
}

// The same star on every object a swing can send rolling. Anchor
// the glint to the mark on its art, separate from the pickup outline.
const SEAL = [
  [0, 10],
  [8, 10],
  [0, 10],
  [0, 10],
  [6, 13],
  [7, 12],
]
function parcelSeal(w, frame, x, y) {
  const [dx, dy] = SEAL[frame >> 1],
    cx = x + dx,
    cy = y - dy
  const light = Math.sin(w.time * 4.7 + x)
  const c = light > 0.72 ? '#ffffdf' : '#ffde4c'
  for (let i = -3; i <= 3; i++) {
    const r = 3 - Math.abs(i)
    g.rect(cx - r, cy + i, r * 2 + 1, 1, '#b50d11')
  }
  g.rect(cx - 1, cy - 1, 3, 3, c)
  g.rect(cx - 2, cy, 5, 1, c)
  g.rect(cx, cy - 2, 1, 5, c)
  if (light > 0.86) {
    g.rect(cx - 3, cy, 7, 1, c)
    g.rect(cx, cy - 3, 1, 7, c)
  }
}
function drawProp(w, k) {
  const x = Math.round(k.x),
    y = Math.round(k.y - (k.z || 0))
  if (w.belt) {
    if (k.kind === 'jar') return drawJar(w, k, x, y)
    if (k.kind === 'box') {
      const frame =
        k.drop === 'card' || k.drop === 'toad'
          ? 15
          : k.drop === 'item'
            ? 13
            : ['rice', 'chicken', 'soda'].includes(k.drop)
              ? 14
              : 12
      g.spr('cargo:' + frame, x, y)
      return
    }
    const rolling = k.rollIn || (k.fly && (k.fly.roll || Math.floor(Math.abs(k.spin || 0)) % 2))
    const frame = w.stage * 2 + (rolling ? 1 : 0)
    g.spr('cargo:' + frame, x, y, { flip: !!rolling && (k.fly || k.rollIn).vx < 0 })
    if (!k.fly && !k.rollIn) parcelSeal(w, frame, x, y)
    return
  }
  if (k.kind === 'box') {
    const frame =
      k.drop === 'card' || k.drop === 'toad'
        ? 14
        : k.drop === 'item'
          ? 12
          : k.drop === 'rice' || k.drop === 'chicken'
            ? 13
            : 0
    g.spr('prop:' + frame, x, y)
    return
  }
  // The upright and rolling drums have different pivots and highlights.
  const rolling = k.rollIn || (k.fly && (k.fly.roll || Math.floor(Math.abs(k.spin || 0)) % 2))
  if (rolling) {
    const direction = (k.fly || k.rollIn).vx
    g.spr('prop:2', x, y, { flip: direction < 0 })
    const glint = Math.sin(k.spin || 0)
    g.line(x - 10, y - 10 + glint * 6, x + 5, y - 10 + glint * 6, 'rgba(255,199,100,0.4)')
  } else g.spr('prop:1', x, y)
}
// ---------------- hazards ----------------
// ---------------- telegraphs ----------------
// One look for every patch of floor about to be hit, whoever or whatever does it: a red ellipse
// whose edge is there in full from its first frame and whose fill grows out to that edge at the
// moment of impact; the last quarter blinks. A lane is the same thing stretched along the floor:
// its borders show the whole run at once and the fill runs out from where the threat comes.
const DANGER = '#ff2a3a',
  EDGE = '#ff4a5a',
  HOT = '#ffd0d0'
function dangerSpot(w, x, y, rx, ry, k) {
  const blink = k > 0.75 && Math.floor(w.time * 20) % 2
  g.alpha(0.2)
  g.ellipse(x, y, rx, ry, DANGER)
  if (k > 0.04) {
    g.alpha(0.5)
    g.ellipse(x, y, rx * k, ry * k, DANGER)
  }
  g.alpha(1)
  g.oval(x, y + 0.7, rx, ry, INK)
  g.oval(x, y, rx, ry, blink ? HOT : EDGE)
}
// HOMING PILLARS (sim/boss.js): corner marks round the ring that pulse while it follows her feet,
// then close in tight and go white when it stops, so the dodge waits for the lock
function homingMarks(w, h) {
  const lock = !tracking(h) || !h.from?.mv?.pils?.includes(h)
  const d = lock ? 1 : 3 + Math.round(Math.sin(w.time * 18) * 1.5)
  const ax = h.r + d,
    ay = markDepth(h) + d * 0.6
  for (const [c, o] of [
    [INK, 1],
    [lock ? '#ffffff' : '#c47bff', 0],
  ])
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const cx = h.x + sx * ax + o,
          cy = h.y + sy * ay + o
        g.rect(sx < 0 ? cx : cx - 4, cy, 5, 1, c)
        g.rect(cx, sy < 0 ? cy : cy - 3, 1, 4, c)
      }
}
function dangerLane(w, h, k) {
  const half = h.depth ?? 12
  const x0 = h.dir > 0 ? h.x : h.x - h.len,
    x1 = h.dir > 0 ? h.x + h.len : h.x
  const blink = k > 0.75 && Math.floor(w.time * 20) % 2
  g.alpha(h.fire ? 0.12 : 0.2)
  g.rect(x0, h.y - half, x1 - x0, half * 2, DANGER)
  const fl = (x1 - x0) * k
  g.alpha(h.fire ? 0.2 : 0.5)
  g.rect(h.dir > 0 ? x0 : x1 - fl, h.y - half, fl, half * 2, DANGER)
  g.alpha(1)
  const c = blink ? HOT : EDGE
  g.rect(x0, h.y - half - 1, x1 - x0, 1, INK)
  g.rect(x0, h.y - half, x1 - x0, 1, c)
  g.rect(x0, h.y + half - 1, x1 - x0, 1, c)
  g.rect(x0, h.y + half, x1 - x0, 1, INK)
  // the way it runs, ticking along the middle
  const step = h.fire ? 34 : 14
  const off = Math.floor(w.time * 80) % step
  for (let d = off + 4; d < h.len - 1; d += step) {
    const x = h.x + d * h.dir
    for (let i = 0; i < 4; i++) {
      g.rect(x - i * h.dir, h.y - i, 2, 1, HOT)
      g.rect(x - i * h.dir, h.y + i, 2, 1, HOT)
    }
  }
}
// A patch of fire on the floor: tongues that taper in steps (dark edge, the colour, a pale core),
// each on its own slow flicker and sway, over a glow, with a spark now and then rising off a tip.
// h.color is the flame, h.tip its core.
const EDGE_OF = {}
const darker = (hex) => {
  if (EDGE_OF[hex]) return EDGE_OF[hex]
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * 0.55 + 4))
  return (EDGE_OF[hex] = '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''))
}
function drawFlame(w, h) {
  const life = clamp(h.t / 0.15, 0, 1) * clamp((h.life - h.t) / (h.life * 0.3), 0, 1)
  const tip = h.tip || '#ffcf3f'
  const edge = darker(h.color)
  const n = h.licks || Math.max(3, Math.round(h.r / 5))
  const seed = (h.x * 0.37 + h.y * 0.71) % 6.28
  g.alpha(0.32 * life)
  g.ellipse(h.x, h.y, h.r, 3.5, h.color)
  g.alpha(0.3 * life)
  g.ellipse(h.x, h.y, h.r * 0.55, 2, tip)
  g.alpha(1)
  if (life <= 0) return
  const T = w.time
  const wb = h.r >= 18 ? 5 : h.r >= 12 ? 4 : 3
  // every tongue as four steps up, each narrower and leaning further into its sway
  const steps = []
  for (let i = 0; i < n; i++) {
    const rel = (i + 0.5) / n - 0.5
    const fx = h.x + rel * h.r * 1.5 + Math.sin(T * 4 + i * 2.3 + seed) * 1.2
    const fy = h.y + ((i % 3) - 1) * 1.5
    const hgt =
      (7 + 13 * life) * (1 - Math.abs(rel) * 0.8) * (0.72 + 0.28 * Math.sin(T * 15 + i * 1.9 + seed))
    const sway = Math.sin(T * 8 + i * 1.3 + seed) * 2
    for (let j = 0; j < 4; j++) {
      const u0 = j / 4,
        u1 = (j + 1) / 4
      const wd = Math.max(1, Math.round(wb * (1 - u0 * 0.75)))
      steps.push([fx + sway * u0 * u0, fy - hgt * u1, wd, Math.max(1, hgt * (u1 - u0) + 0.5), j])
    }
    // a spark off the tip, rising and drifting, every so often
    const ph = (T * 0.9 + i * 0.37 + seed) % 1
    if (ph < 0.45) steps.push([fx + sway + Math.sin(ph * 9 + i) * 2, fy - hgt - ph * 26, 1, 1, -1])
  }
  // three passes, so the tongues run together into one fire: the dark edge, the colour, a core low down
  for (const [cx, y0, wd, hh, j] of steps)
    if (j >= 0) g.rect(cx - wd / 2 - 0.75, y0 - 0.5, wd + 1.5, hh + 0.5, edge)
  for (const [cx, y0, wd, hh, j] of steps) if (j >= 0) g.rect(cx - wd / 2, y0, wd, hh, h.color)
  for (const [cx, y0, wd, hh, j] of steps)
    if (j === 0 || j === 1) g.rect(cx - wd / 4, y0 + (j ? 1 : 0), Math.max(1, wd / 2), hh, tip)
    else if (j < 0) g.rect(cx, y0, 1, 1, tip)
}
// SLAM's mark: dark cracks out from where the bat met the floor, flat on the ground, a white
// flash at their middle for the first frames; they blink out
function drawCrack(f) {
  const k = f.t / f.life
  if (k > 0.7 && Math.floor(f.t * 30) % 2) return
  if (f.t < 0.07) g.ellipse(f.x, f.y, 12, 4, '#fff6e0')
  for (let i = 0; i < 6; i++) {
    const a = f.seed + i * 1.05
    const len = 13 + ((i * 5 + Math.round(f.seed * 7)) % 3) * 5
    let px = f.x,
      py = f.y
    for (let j = 1; j <= 3; j++) {
      const aa = a + (j % 2 ? 0.22 : -0.18)
      const nx = f.x + Math.cos(aa) * ((len * j) / 3),
        ny = f.y + Math.sin(aa) * ((len * j) / 3) * 0.36
      g.line(px, py + 1, nx, ny + 1, '#a898c8')
      g.line(px, py, nx, ny, '#0c0818', j === 1 ? 2 : 1)
      px = nx
      py = ny
    }
  }
}
function drawGroundHazards(w, shade = 0) {
  // BURNING: a body about to go up fills its blast patch over the fuse (sim/enemy.js deadStep)
  for (const e of w.enemies)
    if (e.dead && !e.blew && e.st !== 'air' && !e.def.boss && e.affix?.has('burning'))
      dangerSpot(w, e.x, e.y, BLAST.r, BLAST.ry, clamp((e.deathT || 0) / BLAST_FUSE, 0, 1))
  const mv = w.boss?.mv
  if (mv?.id === 'moon' && mv.safe && !mv.punish) {
    // A moving glint on the one safe line, drawn underneath the projectiles.
    const y = mv.safe
    for (let dx = 0; dx < VW; dx += 18) {
      const x = w.cam.x + dx
      g.rect(x, y - 1, 9, 3, '#003746')
      g.rect(x + 1, y, 7, 1, '#79ffec')
    }
  }
  if (mv?.strike && !mv.hit && !w.boss.dead)
    dangerLane(w, mv.strike, mv.step % 2 ? 1 : clamp(mv.t / mv.windup, 0, 1))
  // The same four rows and direction used by both shots. The second
  // warning starts only once the first wave is clear of the muzzle.
  if (mv?.fire && !w.boss.dead && (mv.step === 0 || (mv.step === 1 && mv.t >= 0.35))) {
    const { dir, rows } = mv.fire
    const k = clamp((mv.t - (mv.step ? 0.35 : 0)) / 0.55, 0, 1)
    for (const y of rows)
      dangerLane(w, { x: w.boss.x - dir * 3, y, dir, depth: SHOT_DEPTH, len: VW, fire: true }, k)
  }
  for (const h of w.hazards) {
    switch (h.kind) {
      case 'brass':
        drawBrass(h)
        break
      case 'lane': {
        if (h.rush) laneArrow(w, h)
        // a lane that outlives its impact (the S3 crowd's) says when with h.at
        dangerLane(w, h, clamp(h.t / (h.at || h.life), 0, 1))
        break
      }
      case 'mark':
        if (h.landing) {
          const color = h.attack === 'dive' ? '#68f5ff' : '#ffe34b'
          dangerSpot(w, h.x, h.y, h.r, markDepth(h), h.t / h.life)
          g.oval(h.x, h.y, h.r + 1, markDepth(h) + 1, color)
          g.line(h.x - 5, h.y, h.x + 5, h.y, color)
          g.line(h.x, h.y - 3, h.x, h.y + 3, color)
        } else if (h.attack === 'brass') {
          const r = (h.t / h.life) * 53
          g.oval(h.x, h.y, 110, 46, '#ff9b44')
          g.oval(h.x, h.y, r, r * 0.42, '#ffde8b')
        } else if (h.attack === 'drum' || h.attack === 'broth' || h.attack === 'case')
          dangerSpot(w, h.x, h.y, h.r, markDepth(h), h.t / h.life)
        else if (h.attack === 'prayer')
          g.oval(h.x, h.y, (h.r * h.t) / h.life, (markDepth(h) * h.t) / h.life, '#61ebba')
        break
      case 'soup': {
        const f = clamp((h.life - h.t) / 0.26, 0, 1)
        const c = h.friendly ? '#63ffce' : '#ff6740'
        g.alpha(0.86 * f)
        g.ellipse(h.x, h.y, h.r, markDepth(h), '#6e1630')
        g.ellipse(h.x, h.y - 1, h.r - 4, markDepth(h) - 2, h.friendly ? '#09766f' : '#d4321c')
        g.oval(h.x, h.y, h.r, markDepth(h), c)
        for (let i = 0; i < 12; i++) {
          const x = h.x + Math.cos(i * 1.67) * (h.r - 7) * (0.95 - (i % 3) * 0.27)
          const y = h.y + Math.sin(i * 1.67) * (markDepth(h) - 6) * (0.95 - (i % 3) * 0.27)
          const n = (h.t * 2 + i * 0.28) % 1
          g.ellipse(x, y, 3 + n, 1.5, c)
          g.ellipse(x, y - 17 * n, 2 - n, 2 - n, h.friendly ? '#b5fffc' : '#ffda80')
        }
        g.alpha(1)
        break
      }
      case 'reach':
      case 'slam': {
        if (h.fired) {
          // the moment it lands: the whole patch flashes white-hot and is gone (a stove's
          // blast draws its own fireball, view drawFx 'blast')
          if (h.gim) break
          const a = clamp(1 - (h.t - h.warn) / 0.2, 0, 1)
          g.alpha(0.6 * a)
          g.ellipse(h.x, h.y, h.r, markDepth(h), '#fff6e0')
          g.alpha(1)
          g.ring(h.x, h.y, h.r * (1 + 0.15 * (1 - a)), markDepth(h) * (1 + 0.15 * (1 - a)), '#ffffff')
          break
        }
        dangerSpot(w, h.x, h.y, h.r, markDepth(h), clamp(h.t / h.warn, 0, 1))
        // a lobbed briquette (sim/enemy.js lob) marks where it comes down from the throw on: a
        // flickering fire rim and a cross, so it reads as something falling, not a swing
        if (h.soft) {
          const c = Math.floor(w.time * 12) % 2 ? '#ffcf3f' : '#ff8a3d'
          g.oval(h.x, h.y, h.r + 1, markDepth(h) + 1, c)
          g.line(h.x - 6, h.y, h.x + 6, h.y, c)
          g.line(h.x, h.y - 3, h.x, h.y + 3, c)
        }
        break
      }
      case 'scrap':
        if (!h.landed) dangerSpot(w, h.x, h.y, h.r, h.ry, clamp(h.t / h.drop, 0, 1))
        break
      case 'pillar': {
        if (h.bolt) {
          drawBolt(w, h)
          break
        }
        if (!h.fired) {
          dangerSpot(w, h.x, h.y, h.r, markDepth(h), clamp(h.t / h.warn, 0, 1))
        } else if (h.t < h.warn + 0.3) {
          const a = 1 - (h.t - h.warn) / 0.3
          g.alpha(a)
          g.rect(h.x - h.r * 0.6, 0, h.r * 1.2, h.y, '#c47bff')
          g.rect(h.x - h.r * 0.3, 0, h.r * 0.6, h.y, '#ffffff')
          g.alpha(1)
        }
        break
      }
      case 'quakeTell': {
        const k = clamp(h.t / h.life, 0, 1)
        const c = k > 0.72 && Math.floor(w.time * 16) % 2 ? HOT : EDGE
        const left = w.left,
          width = w.right - left
        g.alpha(0.13 + k * 0.12)
        g.rect(left, h.y - 18, width, 36, DANGER)
        g.alpha(1)
        for (const dy of [-18, 18]) {
          g.rect(left, h.y + dy, width, 1, c)
          for (let x = left + 9; x < w.right - 8; x += 24) {
            const y = h.y + dy
            g.line(x - 4, y - 1, x, y - 5, c, 1)
            g.line(x, y - 5, x + 4, y - 1, c, 1)
          }
        }
        g.oval(h.from.x, h.from.y, 24 + 12 * (1 - k), 9 + 5 * (1 - k), HOT)
        break
      }
      case 'shock':
        // a boss's ground wave sits in the red ring every floor warning has, so it never reads as
        // the player's own fire on the floor (which has none)
        for (const d of h.dirs) {
          const fx = h.x + d * h.r
          if (fx < -10 || fx > W + 10) continue
          g.alpha(0.45)
          g.ellipse(fx, h.y, 11, 4, DANGER)
          g.alpha(1)
          g.oval(fx, h.y + 0.7, 11, 4, INK)
          g.oval(fx, h.y, 11, 4, EDGE)
          g.rect(fx - 3, h.y - 10, 6, 10, '#ffd0a0')
          g.rect(fx - 1, h.y - 16, 2, 16, '#ffffff')
          g.ellipse(fx, h.y, 9, 4, DANGER)
          g.oval(fx, h.y, 10, 18, EDGE)
          for (let i = 0; i < 2; i++) g.rect(fx - d * r() * 12, h.y - r() * 8, 2, 2, '#ffcf3f')
        }
        break
      case 'drumring':
        // a gold ripple running out along the ground both ways
        for (const d of h.dirs) {
          const fx = h.x + d * h.r
          const a = clamp(1 - h.r / h.max, 0, 1)
          g.alpha(0.35 + a * 0.6)
          g.ellipse(fx, h.y, 7, 3, '#ffcf3f')
          g.rect(fx - 2, h.y - 8, 4, 8, '#fff6e0')
          g.rect(fx - d * 9, h.y - 4, 3, 4, '#ffcf3f')
          g.alpha(1)
        }
        g.alpha(0.25 * clamp(1 - h.r / h.max, 0, 1))
        g.ring(h.x, h.y, h.r, h.r * 0.36, '#ffcf3f')
        g.alpha(1)
        break
      case 'rope': {
        const tip = h.x + h.dir * h.len
        g.line(h.from.x + h.dir * 12, h.from.y - 50, tip, h.y - 30, '#d03040', 2)
        g.rect(tip - 3, h.y - 33, 6, 6, '#ffcf3f')
        break
      }
      case 'flame':
        inDark(h.owner === 'p' ? shade : 0, () => drawFlame(w, h))
        break
      case 'twister': {
        for (let i = 0; i < 6; i++) {
          const yy = h.y - i * 9
          const wdt = 6 + i * 4
          const a = w.time * 14 + i
          g.rect(h.x + Math.cos(a) * wdt - 2, yy, 4, 2, i % 2 ? '#7dff9a' : '#d8ffe8')
        }
        break
      }
    }
  }
}
// ---------------- stage gimmicks (sim/gimmicks.js) ----------------
function drawGimProp(w, k, quiet) {
  const sh = k.shake > 0 ? (Math.floor(w.time * 40) % 2 ? 1 : -1) : 0
  const x = Math.round(k.x) + sh,
    y = Math.round(k.y)
  if (k.kind === 'stove') return drawStove(w, k, x, y)
  if (k.kind === 'cabinet') return drawCabinet(w, k, x, y, quiet)
  if (k.kind === 'buk') return drawBuk(w, k, x, y)
}
// A street briquette stove: a squat iron can, the briquette's glowing holes looking up out of it.
function drawStove(w, k, x, y) {
  const lit = k.lit
  const hot = lit && Math.floor(w.time * 12) % 2
  const t = lit ? (k.tip || 1) * 2 : 0
  g.spr('prop:8', x, y, { rot: lit ? t * 0.16 : 0, flash: hot ? 0.55 : 0, flashColor: '#ff9922' })
  g.alpha(lit ? 0.3 : 0.13)
  g.ellipse(x + t, y - 19, 13, 5, '#ff7427')
  g.alpha(1)
  // heat over it; flames once it is going to go
  if (lit)
    for (let i = 0; i < 4; i++) {
      const fx = x + t + (r() - 0.5) * 12
      const hgt = 4 + r() * 12
      g.rect(fx, y - 20 - hgt, 2, hgt, r() < 0.5 ? '#ff6a3d' : '#ffcf3f')
    }
  else if (r() < 0.5) g.rect(x + (r() - 0.5) * 10, y - 24 - r() * 10, 1, 2, r() < 0.5 ? '#ff8a3d' : '#ffcf3f')
}
// An upright cabinet with its own CONTINUE countdown. At zero, something climbs out.
// Black and yellow so it never sinks into the cabinets painted on the wall behind.
function drawCabinet(w, k, x, y, quiet) {
  const blink = k.count < 3.5 && Math.floor(w.time * 8) % 2
  const dead = k.over
  if (!dead) {
    // the screen's light on the floor in front
    g.alpha(0.2)
    g.ellipse(x, y + 2, 18, 5, blink ? '#ff4a5a' : '#5ef0ff')
    g.alpha(1)
  }
  g.spr(dead ? 'prop:11' : 'prop:9', x, y, { flash: k.shake > 0 ? 0.45 : 0 })
  if (quiet || dead) return
  // what the screen says, in screen pixels so the digits stay sharp
  const cam = drawWorld.cam
  const sx = g.toScreenX(x),
    sy = g.toScreenY(y - 33)
  g.camera(null)
  g.text(String(Math.max(0, Math.ceil(k.count) - 1)), sx, sy - 6, {
    f: 'm',
    c: blink ? '#ff312e' : INK,
    align: 'center',
  })
  g.camera(cam)
}
// A shaman's drum stood up on its frame, face to us like the great drums on the altar,
// the three-colour swirl on its head. It glows when it is ready to be struck again.
function drawBuk(w, k, x, y) {
  const ready = k.cd <= 0
  const cy = y - 22
  if (ready) {
    g.alpha(0.16 + 0.1 * Math.sin(w.time * 5))
    g.ellipse(x, cy, 19, 18, '#ffcf3f')
    g.alpha(1)
  }
  g.spr('prop:10', x, y, { flash: ready ? 0 : 0.35, flashColor: INK })
  // samtaegeuk: three commas round the middle, spinning a moment after a strike
  const cols = ['#e8343f', '#3a6ad8', '#ffcf3f']
  const spin = k.cd > 5.4 ? w.time * 24 : 0
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + spin
    g.ellipse(x + Math.cos(a) * 3.6, cy + Math.sin(a) * 3.6, 3.4, 3.4, cols[i])
  }
  g.rect(x, cy, 1, 1, ready ? '#f4e8cc' : '#a89c86')
}
// S3: spirits of the last-train crowd pour down one lane.
function drawRush(w, h) {
  const n = 7
  const step = Math.floor(w.time * 10)
  for (let i = n - 1; i >= 0; i--) {
    const x = h.x - h.dir * (10 + i * 26)
    const y = h.y + ((i * 7) % 5) - 2
    // running figures, pale and lit through: the same ghosts you fight, late for the train
    const key = ['byeolsin:1', 'byeolsin:0', 'foes:5', 'foes:4'][(i + step) % 4]
    g.spr(key, x, y, { flip: h.dir < 0, alpha: 0.75 - i * 0.07, flash: 0.7, flashColor: '#bfefff' })
  }
  for (let i = 0; i < 4; i++) g.rect(h.x - h.dir * r() * 160, h.y - 10 - r() * 50, 6, 1, '#dff8ff')
}
// S5: the strike. The red spot fills; then a jagged bolt from the top of the view.
function drawBolt(w, h) {
  if (!h.fired) {
    // the spot reads like every other one; the white sparks crawling on it say what is coming
    dangerSpot(w, h.x, h.y, h.r, markDepth(h), clamp(h.t / h.warn, 0, 1))
    if (Math.floor(h.t * 16) % 3 === 0) g.rect(h.x + (r() - 0.5) * h.r, h.y - 4 - r() * 10, 1, 3, '#ffffff')
    return
  }
  const a = 1 - (h.t - h.warn) / 0.35
  if (a <= 0) return
  g.alpha(a)
  let x = h.x
  const top = w.cam.y
  const steps = 9
  for (let i = 0; i < steps; i++) {
    const y0 = top + ((h.y - top) * i) / steps,
      y1 = top + ((h.y - top) * (i + 1)) / steps
    const nx = i === steps - 1 ? h.x : h.x + (r() - 0.5) * 22
    g.line(x, y0, nx, y1, '#5aa8ff', 5)
    g.line(x, y0, nx, y1, '#dff4ff', 2)
    x = nx
  }
  g.ellipse(h.x, h.y, h.r * 1.1, h.r * 0.45, '#dff4ff')
  g.alpha(1)
}
// A mark for something coming down from above (the S5 strike, a pillar) shows over the bodies
// too: its edge at half strength and a thin column of falling dashes from the top of the view, so
// a crowd standing on the mark never hides it. The red floor spot stays under them.
function drawStrikeMarks(w) {
  // The piece being chewed is usually behind the boss. Mark it above the bodies.
  const meal = w.boss?.mv?.meal
  if (meal && !meal.gone && !w.boss.dead && !w.boss.mv.spat) {
    const y = meal.y - 23 + Math.round(2 * Math.sin(w.time * 14))
    for (let i = 0; i < 5; i++) {
      g.rect(meal.x - i - 1, y - i - 1, 2 * i + 3, 3, INK)
      g.rect(meal.x - i, y - i, 2 * i + 1, 1, '#ffe14d')
    }
    g.oval(meal.x, meal.y, 13, 5, '#ffe14d')
  }
  // Retain the facing edge over feet, including when a corner hides most of the strip.
  const mv = w.boss?.mv
  if (mv?.strike && !mv.hit && !w.boss.dead) {
    const b = mv.strike,
      color = mv.step % 2 ? HOT : EDGE
    const x = clamp(b.x + b.dir * b.len, g.leftOf(w, 3), g.rightOf(w, 3))
    for (const side of [-1, 1]) {
      const y = b.y + side * b.depth
      g.rect(x - (b.dir > 0 ? 8 : 0), y, 9, 1, color)
      g.rect(x, y - (side > 0 ? 4 : 0), 1, 5, color)
    }
  }
  for (const h of w.hazards) {
    if (h.leap && h.from?.hidden && !h.fired && !h.gone) {
      // A descending silhouette follows the exact sim mark. Losing height
      // and a solid white rim tell when the last half-second locks.
      const k = clamp(1 - (h.warn - h.t) / 0.5, 0, 1)
      const e = h.from,
        x = h.x,
        y = h.y
      g.ellipse(x, y, 10 + 18 * k, 3 + 5 * k, 'rgba(12,5,25,.82)')
      g.oval(x, y, h.r, markDepth(h), k > 0 ? '#ffed8a' : '#fd5b83')
      const key = e.def.leap[k > 0.4 ? 3 : 2]
      const dy = Math.min(y - w.cam.y - 74, 82) * (1 - k * k)
      const size = e.scale * (0.42 + 0.58 * k)
      const flip = w.player.x < x
      for (let j = -1; j <= 1; j += 2) {
        g.line(x + j * 14, y - dy - 10, x + j * 21, y - dy - 30, '#94aeec', 1)
        g.line(x + j * 18, y - dy - 4, x + j * 24, y - dy - 18, '#ffffff', 1)
      }
      g.sprRim(key, x, y - dy, k ? '#fff2a6' : '#adcfff', {
        flip,
        scale: size,
        alpha: 0.7 + 0.3 * k,
        hue: e.def.hue,
      })
    }
    if (h.kind !== 'pillar') continue
    // The column is narrower than its footprint. Keep the actual perimeter
    // visible over bodies until it hits or the damaging window closes.
    if (h.fired) {
      if (pillarLive(h)) {
        g.oval(h.x, h.y + 0.7, h.r, markDepth(h), INK)
        g.oval(h.x, h.y, h.r, markDepth(h), EDGE)
      }
      continue
    }
    if (h.from?.rule === 'homing') homingMarks(w, h)
    const k = clamp(h.t / h.warn, 0, 1)
    const c = k > 0.75 && Math.floor(w.time * 20) % 2 ? HOT : EDGE
    g.alpha(0.5)
    g.oval(h.x, h.y, h.r, markDepth(h), c)
    g.alpha(0.3 + 0.35 * k)
    const step = 10
    const off = Math.floor(w.time * 90) % step
    for (let y = w.cam.y - step + off; y < h.y - markDepth(h) - 4; y += step) g.rect(h.x - 1, y, 2, 6, c)
    g.alpha(1)
  }
}
// S4: the gust. Petals stream across before and during it; arrows on the upwind side warn.
const PETALS = Array.from({ length: 48 }, (_, i) => ({
  a: (i * 0.618) % 1,
  b: (i * 0.371 + 0.13) % 1,
  v: 0.7 + ((i * 0.53) % 0.6),
}))
function drawWind(w) {
  const G = w.gim
  if (!G || G.kind !== 'gust' || (!G.warn && !G.wind)) return
  const d = G.windDir
  const strong = G.wind > 0
  const cam = drawWorld.cam
  g.camera(null)
  const n = strong ? 48 : 16
  const speed = strong ? 420 : 160
  for (let i = 0; i < n; i++) {
    const q = PETALS[i]
    const x = ((((q.a * (W + 40) + d * w.time * speed * q.v) % (W + 40)) + W + 40) % (W + 40)) - 20
    const y = 40 + q.b * 200 + Math.sin(w.time * 4 + i) * 5
    g.rect(x, y, 3, 2, i % 3 ? '#ffb8d8' : '#ffe0ee')
    g.rect(x + (d > 0 ? 0 : 2), y + 1, 1, 1, '#c86a9a')
    if (strong && i % 3 === 0) {
      g.alpha(0.35)
      g.rect(x - d * 14, y + 1, 12, 1, '#ffffff')
      g.alpha(1)
    }
  }
  if (!strong && Math.floor(w.time * 6) % 2) {
    // three fat chevrons on the side it blows from, pointing downwind
    const ay = 132,
      side = Math.round(g.colUnder(d > 0 ? 0 : W))
    for (let i = 0; i < 3; i++) chevron(side + d * (14 + i * 14), ay, d, '#ffb8d8')
  }
  g.camera(cam)
}
// a screen-space chevron pointing along d
function chevron(x, y, d, c) {
  for (let j = 0; j < 9; j++) {
    g.rect(x + d * j - (d > 0 ? 1 : 2), y - 9 + j, 4, 1, INK)
    g.rect(x + d * j - (d > 0 ? 1 : 2), y + 9 - j, 4, 1, INK)
    g.rect(x + d * j - (d > 0 ? 0 : 1), y - 8 + j, 2, 1, c)
    g.rect(x + d * j - (d > 0 ? 0 : 1), y + 8 - j, 2, 1, c)
  }
}
// the side the stampede will come from, at the height of its lane
function laneArrow(w, h) {
  if (Math.floor(w.time * 8) % 2) return
  const cam = drawWorld.cam
  const y = g.toScreenY(h.y - 20)
  g.camera(null)
  const side = Math.round(g.colUnder(h.dir > 0 ? 0 : W))
  for (let i = 0; i < 2; i++) chevron(side + h.dir * (8 + i * 12), y, h.dir, '#ff4a5a')
  g.camera(cam)
}
function drawHazardActor(w, h) {
  if (h.kind === 'tiger') {
    // SPECIAL: a solid cyan beast behind everyone on the floor, shown for its dash across the
    // view only (the hits it lands stay in front), two hard speed lines at its back
    if (h.t < h.delay) return
    if (!h.twin && (h.t > 0.55 || (h.t > 0.4 && Math.floor(h.t * 30) % 2))) return
    const plumes = h.white ? '#c2fffa' : h.twin ? SPELL_GOLD : '#5ef0ff'
    const f = 'lords:' + (12 + (Math.floor(h.t * 14) % 2 ? 1 : 3))
    for (let i = 0; i < 2; i++)
      g.rect(Math.min(h.x - h.dir * 20, h.x - h.dir * 56), h.y - 30 - i * 16, 36, 1, i ? '#ffffff' : plumes)
    if (h.twin) {
      const step = Math.floor(h.t * 180)
      for (let i = 0; i < 8; i++) {
        const n = (step + i * 17) % 68
        const a = h.x - h.dir * (n + 10),
          b = h.y - 3 - ((i * 7 + n * 0.32) % 32)
        g.line(a, b, a - h.dir * (3 + (i % 4)), b - 1, i % 2 ? plumes : '#fff3d4')
      }
      g.ellipse(h.x, h.y, 34, 4, '#110e29')
      g.line(h.x - 32, h.y, h.x + 32, h.y, plumes, 2)
    }
    g.sprHue(f, h.x, h.y, h.white ? 'snowTiger' : h.twin ? 'goldTiger' : null, {
      flip: h.dir < 0,
      scale: h.twin ? 1.02 : 1,
      alpha: h.twin ? 0.93 : 1,
      flash: h.twin ? 0.08 : 0.5,
      flashColor: plumes,
    })
  } else if (h.kind === 'decoy') {
    const a = 0.5 + 0.3 * Math.sin(w.time * 30)
    g.spr(h.frame, h.x, h.y, { flip: h.dir < 0, sil: '#5ef0ff', alpha: a })
  } else if (h.kind === 'scrap') {
    if (!h.landed) drawScrap(h.x, h.y - (1 - clamp(h.t / h.drop, 0, 1)) * 220, h)
    else {
      if (h.core) {
        const tx = h.from.x,
          ty = h.from.y - 37
        g.line(h.x, h.y - 9, tx, ty, '#402a13', 3)
        g.line(h.x, h.y - 9, tx, ty, '#ffcf3f')
        for (let j = 0; j < 3; j++) {
          const k = (w.time * 1.25 + j / 3) % 1
          g.rect(h.x + (tx - h.x) * k - 1, h.y - 10 + (ty - h.y + 9) * k, 3, 3, '#fff4ae')
        }
        g.oval(h.x, h.y, 17, 7, '#ffcf3f')
        g.oval(h.x, h.y - 9, 15, 12, Math.floor(8 * w.time) % 2 ? '#ffcf3f' : '#ff8a3d')
      }
      drawScrap(h.x, h.y, h, Math.floor(w.time * 4) % 2)
    }
  }
}
function drawScrap(x, y, h, glint) {
  x = Math.round(x)
  y = Math.round(y)
  g.rect(x - 11, y - 8, 22, 8, '#4a5058')
  g.rect(x - 8, y - 13, 12, 6, '#7a828c')
  g.rect(x + 2, y - 16, 8, 9, '#5a6068')
  g.rect(x - 6, y - 12, 3, 2, '#c0c8d0')
  if (glint) g.rect(x + 4, y - 15, 2, 2, '#ffffff')
  g.box(x - 12, y - 9, 24, 10, INK)
}

// ---------------- shots ----------------
function drawShot(w, s) {
  shotBody(w, s)
  closing(w, s)
}
// A shot a quarter second from her gets a bright ring that tightens as it comes, and its spot
// on the floor lights up, so the one about to land stands out from the ones passing by.
const CLOSE = 0.25
function closing(w, s) {
  const p = w.player
  if (s.owner !== 'e' || s.gone || s.kind === 'lob' || s.practice || s.pitch || !s.vx) return
  const dx = p.x - s.x
  if (Math.sign(dx) !== Math.sign(s.vx) || Math.abs(p.y - s.y) > SHOT_DEPTH + 3) return
  if (s.z < p.z - 8 || s.z > p.z + 70) return
  const eta = Math.abs(dx) / Math.abs(s.vx)
  if (eta > CLOSE) return
  const x = Math.round(s.x),
    y = Math.round(s.y - s.z)
  const rr = Math.max(6, s.r + 2) + Math.round(6 * (eta / CLOSE))
  // white is the JUST colour: one that cannot be returned closes in red
  const blink = Math.floor(w.time * 30) % 2
  const hot = s.reflect ? (blink ? '#ffffff' : '#ffe14d') : blink ? '#ff3048' : '#ff7a5a'
  g.ring(x, y, rr + 1, rr + 1, INK)
  g.ring(x, y, rr, rr, hot)
  g.oval(s.x, s.y, s.r + 3, 2, hot)
}
function shotBody(w, s) {
  const x = Math.round(s.x),
    y = Math.round(s.y - s.z)
  g.ellipse(s.x, s.y, s.r * 0.8, 2, 'rgba(5,4,14,0.4)')
  // A high orb can pass in front of the player on a different row.
  // Follow its actual ground position after the warning fades.
  if (s.kind === 'orb' && s.from?.type === 'heukbeom' && s.owner === 'e') {
    g.ellipse(x, s.y, s.r + 2, 2, '#a01036')
    g.ellipse(x, s.y, s.r - 1, 1, '#ff675a')
  }
  if (s.kind === 'yeop') {
    const c = s.owner === 'e' ? '#ff4d34' : '#6cfff5'
    const d = Math.sign(s.vx)
    for (const dy of [-3, 0, 3]) g.rect(x - d * 13 - 5, y + dy - 1, 11, 2, c)
    g.oval(x, y, 9, 9, INK)
    g.oval(x, y, 8, 8, c)
    coin(x, y, 15, { world: true })
    g.oval(x, s.y, 8, 3, c)
    return
  }
  if (s.petal) {
    const returning = s.owner === 'p'
    const angle = w.time * 4
    g.oval(x, s.y, 9, 3, returning ? '#7affff' : '#ffc745')
    const c = returning ? '#70faff' : '#ffbb32'
    for (let j = 0; j < 5; j++) {
      const a = angle + (j * Math.PI * 2) / 5
      const x1 = x + Math.cos(a) * 5,
        y1 = y + Math.sin(a) * 5
      g.ellipse(x1, y1, 4.5, 4.5, INK)
      g.ellipse(x1, y1, 3.5, 3.5, c)
      g.ellipse(x1, y1, 2, 2, '#fff3ba')
    }
    g.ellipse(x, y, 4, 4, '#e26240')
    g.star(x, y, 5, 2, 5, angle, '#fffed3')
    return
  }
  switch (s.kind) {
    case 'fastball': {
      const d = Math.sign(s.vx)
      const color =
        s.owner === 'p' || s.practice ? '#72fbff' : s.rematch ? '#ffcf39' : s.change ? '#ce7bff' : '#ff6738'
      for (let j = -2; j <= 2; j++)
        g.line(x - d * 4, y + j * 2, x - d * (24 - Math.abs(j) * 5), y + j * 1.5, color, 2)
      if (s.rematch)
        for (let k = 0; k < 2; k++) {
          const ax = x - d * (9 + k * 13)
          g.oval(ax, y, 4, 13 - k * 3, color)
        }
      g.ellipse(x, y, 9, 9, INK)
      g.ellipse(x, y, 8, 8, color)
      g.ellipse(x, y, 6, 6, '#fff6d8')
      for (const r of [-1, 1])
        for (let j = -1; j <= 1; j++)
          g.line(x + r * (2 + Math.abs(j)), y + j * 3, x + r * (4 + Math.abs(j)), y + j * 3 - 1, '#ed3050')
      return
    }
    case 'knife': {
      const a = w.time * 19
      const col = s.owner === 'p' ? '#6ffcff' : '#ff813a'
      for (let j = -4; j <= 4; j++) {
        const t = a + j * 0.37
        const X = x + Math.cos(t) * 9,
          Y = y + Math.sin(t) * 9
        g.line(x + Math.cos(t - 0.4) * 9, y + Math.sin(t - 0.4) * 9, X, Y, INK, 6)
        g.line(x + Math.cos(t - 0.4) * 9, y + Math.sin(t - 0.4) * 9, X, Y, col, 4)
        g.line(x + Math.cos(t - 0.4) * 7, y + Math.sin(t - 0.4) * 7, X, Y, '#fffdea', 2)
      }
      g.line(x - Math.cos(a) * 6, y - Math.sin(a) * 6, x + Math.cos(a) * 7, y + Math.sin(a) * 7, INK, 3)
      g.ellipse(x, y, 2, 2, col)
      return
    }
    case 'arrow': {
      const d = Math.sign(s.vx) || 1
      const c = s.owner === 'p' ? '#7fffff' : '#fff1ae'
      g.line(x - 25 * d, y, x + 4 * d, y, INK, 3)
      g.line(x - 26 * d, y, x + 4 * d, y, c, 1)
      for (const side of [-1, 1]) {
        g.line(x + 4 * d, y, x - 3 * d, y + 3 * side, c, 2)
        g.line(x - 19 * d, y, x - 24 * d, y + 3 * side, '#ff493f', 2)
      }
      return
    }
    case 'web':
      g.ellipse(x, y, 8, 7, '#412660')
      g.oval(x, y, 8, 7, '#daabff')
      g.oval(x, y, 4, 4, '#ddaaff')
      for (let i = -1; i <= 1; i++) g.line(x + i * 6, y - 5, x - i * 6, y + 5, '#fff6e0')
      return
    case 'pitch':
      // a cage ball: a fastball drags a red streak, a batted one a white one
      for (let i = 1; i <= 3; i++) {
        g.alpha(0.5 - i * 0.12)
        g.rect(
          x - Math.sign(s.vx) * (3 + i * 4),
          y - 3,
          4,
          2,
          s.pitch === 'fast' && s.owner === 'e' ? '#ff4a5a' : '#ffffff'
        )
      }
      g.alpha(1)
      itemPix('ball', s.x, s.y - s.z + 4)
      if (s.just && s.owner === 'p') g.ring(x, y - 1, 5, 5, '#ffe14d')
      return
    case 'ball':
      for (let i = 1; i <= 3; i++) {
        g.alpha(0.5 - i * 0.12)
        g.rect(x - Math.sign(s.vx) * (4 + i * 5), y - 3, 5, 2, '#ffffff')
      }
      g.alpha(1)
      itemPix('ball', s.x, s.y - s.z + 4)
      return
    case 'lob':
      // a STOKER's briquette, lit, turning over as it comes
      for (let i = 0; i < 2; i++)
        g.rect(x + (r() - 0.5) * 8, y - 2 + r() * 8, 2, 2, r() < 0.5 ? '#ff6a3d' : '#ffcf3f')
      itemPix('coal', s.x, s.y - s.z + 5, { t: s.life })
      return
    case 'coal':
      for (let i = 0; i < 3; i++)
        g.rect(x - Math.sign(s.vx) * (4 + r() * 12), y - 4 + r() * 6, 2, 2, r() < 0.5 ? '#ff6a3d' : '#ffcf3f')
      itemPix('coal', s.x, s.y - s.z + 5, { t: s.life })
      return
    case 'bead':
      return jewel(s, x, y)
    case 'kunai':
      g.rect(x - 5, y - 1, 10, 2, s.owner === 'p' ? '#e8d0ff' : '#d8d8ff')
      g.rect(x + (s.vx > 0 ? 4 : -6), y - 2, 2, 4, '#ffffff')
      break
    case 'petal':
      g.ellipse(x, y, 4, 3, s.color)
      g.rect(x - 1, y - 1, 2, 2, '#ffffff')
      break
    case 'soulball':
      g.ellipse(x, y, s.r, s.r * 0.8, '#5ef0ff')
      g.ellipse(x, y, s.r * 0.5, s.r * 0.4, '#ffffff')
      break
    default: {
      // ghostfire / orb / wisp
      const rr = s.r + (Math.random() < 0.5 ? 1 : 0)
      g.ellipse(x, y, rr, rr, s.color)
      g.ellipse(x, y - 1, rr * 0.5, rr * 0.5, '#ffffff')
      // can't be returned: a red rim on an ink one (white is the JUST flash, never a no)
      if (!s.reflect && s.owner !== 'p') {
        g.ring(x, y, rr + 2, rr + 2, '#14040c')
        g.ring(x, y, rr + 3, rr + 3, '#ff3048')
      }
    }
  }
  if (s.reflected) g.ring(x, y, s.r + 3, s.r + 3, s.color)
}

// ---------------- effects ----------------
// Explosions are drawn in solid steps, darkest outside: a lumpy disc of seven lobes per layer,
// each layer the same shape a size smaller, and a hot core that shrinks frame by frame.
const FIRE = ['#5a1410', '#c8281e', '#ff6a3d', '#ffcf3f', '#fff6e0']
const PALS = {
  '#5ef0ff': ['#0e3a52', '#1a8aa8', '#5ef0ff', '#c8fbff', '#ffffff'],
  '#c47bff': ['#2a1050', '#6a3aa8', '#c47bff', '#ead0ff', '#ffffff'],
}
const palOf = (c) => PALS[c] || FIRE
// One step is ~300 rows of pixels, so it goes through g.blobs: drawn once, copied while it holds.
function fireball(x, cy, R, core, pal, seed) {
  const list = []
  for (const [sc, c] of [
    [1, pal[0]],
    [0.86, pal[1]],
    [0.68, pal[2]],
    [0.46, pal[3]],
  ]) {
    const rr = R * sc
    list.push(x, cy, rr, rr * 0.82, c)
    for (let i = 0; i < 7; i++) {
      const a = seed + i * 0.9
      list.push(x + Math.cos(a) * rr * 0.72, cy + Math.sin(a) * rr * 0.6, rr * 0.38, rr * 0.34, c)
    }
  }
  if (core > 0) list.push(x, cy, R * core, R * core * 0.8, pal[4])
  g.blobs('fb|' + R + '|' + core + '|' + pal[0] + '|' + seed, list)
}
function drawAfter(f) {
  // step: two hard levels instead of a slow fade, so copies spaced apart read as separate ghosts
  const k = f.t / f.life
  g.alpha(f.step ? (k < 0.5 ? 0.6 : 0.28) : 0.45 * (1 - k))
  g.spr(f.frame, f.x, f.y - (f.z || 0), { flip: f.dir < 0, sil: f.color, scale: f.scale })
  g.alpha(1)
}
function drawFx(w) {
  for (const f of w.fx) {
    const k = f.t / f.life
    const x = f.x,
      y = f.y - (f.z || 0)
    switch (f.type) {
      case 'shed':
        fragments(f, k)
        break
      case 'silk':
        silkRing(f, k)
        break
      case 'treasure':
        treasurePop(w, f)
        break
      case 'crane':
        paperCrane(w, f)
        break
      case 'fault':
        fault(f, k)
        break
      case 'loaded':
        loadedFlash(f, k)
        break
      case 'spark': {
        // (a HOME RUN has its one star behind the bodies while the picture is held: view/shot.js)
        if (w.shot && w.shot.free == null) break
        // impact star first (big, sharp, gone fast), then streaks flying off along the hit
        const sz = f.size || 8
        if (k < 0.45) {
          const r = sz * (1.15 - k * 0.9)
          const rot = (f.dir || 1) > 0 ? 0.2 : -0.2
          g.star(x, y, r, r * 0.36, 8, rot, f.color)
          g.star(x, y, r * 0.55, r * 0.22, 4, rot + 0.4, '#ffffff')
        }
        if (k > 0.2) {
          const len = sz * (0.5 + k * 1.1),
            d = f.dir || 1
          for (let i = 0; i < 4; i++) {
            const a = (i - 1.5) * 0.55 + (d > 0 ? 0 : Math.PI)
            g.line(
              x + Math.cos(a) * len * 0.55,
              y + Math.sin(a) * len * 0.4,
              x + Math.cos(a) * len,
              y + Math.sin(a) * len * 0.7,
              f.color
            )
          }
        }
        break
      }
      case 'ring': {
        const rr = (f.r || 20) * (0.4 + k * 0.9)
        g.alpha(1 - k)
        g.ring(x, f.flat ? f.y : y, rr, rr * 0.4, f.color, 2)
        g.alpha(1)
        break
      }
      case 'burst': {
        // the same stepped fireball as a stove's blast, small and quick: a white pop, three
        // growing frames, a blinking last one (solid colour, never a see-through dome)
        const R = (f.r || 16) * 0.6
        if (f.t < 0.04) {
          g.ellipse(x, y, R * 0.6, R * 0.5, '#ffffff')
          break
        }
        const step = Math.min(3, Math.floor((f.t - 0.04) / ((f.life - 0.04) / 4)))
        if (step === 3 && Math.floor(f.t * 30) % 2) break
        fireball(x, y, R * [0.6, 0.85, 1, 0.9][step], [0.4, 0.25, 0.1, 0][step], palOf(f.color), f.x % 6)
        break
      }
      case 'blast': {
        // a stove going up: one white frame, the fireball over four, then smoke rising
        const R = f.r * 0.62,
          cy = f.y - R * 0.55
        if (f.t < 0.05) {
          g.ellipse(x, cy, R * 0.75, R * 0.62, '#ffffff')
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + f.seed
            g.line(
              x + Math.cos(a) * R * 0.5,
              cy + Math.sin(a) * R * 0.4,
              x + Math.cos(a) * R * 1.4,
              cy + Math.sin(a) * R * 1.05,
              '#ffffff',
              2
            )
          }
          break
        }
        const step = Math.floor((f.t - 0.05) / 0.06)
        if (step < 4) {
          fireball(x, cy - step * 2, R * [0.6, 0.85, 1, 1.08][step], [0.45, 0.3, 0.15, 0][step], FIRE, f.seed)
          break
        }
        const k2 = (f.t - 0.29) / (f.life - 0.29)
        if (k2 > 0.7 && Math.floor(f.t * 30) % 2) break
        for (let i = 0; i < 5; i++) {
          const a = f.seed + i * 1.3
          const px = x + Math.cos(a) * R * 0.6,
            py = cy - R * 0.2 - k2 * 26 - i * 3 + Math.sin(a) * R * 0.3
          const pr = R * (0.45 - k2 * 0.2)
          g.ellipse(px, py, pr, pr * 0.85, '#2e2838')
          g.ellipse(px - pr * 0.25, py - pr * 0.25, pr * 0.6, pr * 0.5, '#4e4660')
        }
        if (k2 < 0.25)
          for (let i = 0; i < 3; i++)
            g.ellipse(x + (i - 1) * R * 0.4, cy + R * 0.3, R * 0.22, R * 0.18, i % 2 ? '#ff6a3d' : '#ffcf3f')
        break
      }
      case 'debris': {
        // iron bits thrown up, one bounce of height, then lying still till they blink out
        const tl = (f.vz + Math.sqrt(f.vz * f.vz + 4 * 300 * f.z)) / 600
        const tt = Math.min(f.t, tl)
        const z = Math.max(0, f.z + f.vz * tt - 300 * tt * tt)
        if (k > 0.8 && Math.floor(f.t * 30) % 2) break
        const dx = f.ox + f.dvx * tt
        g.rect(dx - 1, f.y - z - 1, 3, 2, INK)
        g.rect(dx - 1, f.y - z - 2, 2, 2, f.color)
        break
      }
      case 'ember': {
        if (Math.floor(f.t * 20 + f.seed) % 3 === 0) break
        g.rect(
          f.x + Math.sin(f.t * 6 + f.seed) * 3,
          f.y - f.z - f.rise * f.t,
          1,
          1,
          k < 0.5 ? '#ffcf3f' : '#ff6a3d'
        )
        break
      }
      case 'dust':
        g.alpha(1 - k)
        g.ellipse(x - 6 - k * 8, f.y - 2, 4, 2, '#b8a8c8')
        g.ellipse(x + 6 + k * 8, f.y - 2, 4, 2, '#b8a8c8')
        g.alpha(1)
        break
      case 'puff':
        g.alpha(1 - k)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26
          g.ellipse(
            x + Math.cos(a) * 10 * k,
            y + Math.sin(a) * 8 * k,
            5 * (1 - k) + 1,
            4 * (1 - k) + 1,
            f.color
          )
        }
        g.alpha(1)
        break
      case 'sweep': {
        // A curved strip spans the same two sides as the shin-height bat.
        const angle = k * 6.5 + 2.8
        g.alpha(1 - k * k)
        for (let i = 0; i < 24; i++) {
          const u = i / 24,
            t = angle + u * 4.98
          const rad = 36 + k * 15
          g.line(
            x + f.dir * Math.cos(t) * rad,
            y - 12 + Math.sin(t) * 10,
            x + f.dir * Math.cos(t + 0.21) * rad,
            y - 12 + Math.sin(t + 0.21) * 10,
            i > 18 ? '#fff8d9' : f.color,
            1 + Math.floor(u * 4)
          )
        }
        g.alpha(1)
        break
      }
      case 'smear': {
        // each swing has its own arc: j1 high-to-mid, j2 back up, j3 low-to-high, charges flat and wide
        if (f.delay && f.t < f.delay) break
        const kk = f.delay ? (f.t - f.delay) / (f.life - f.delay) : k
        const rr = f.r || 24
        g.alpha((1 - kk * 0.6) * (f.fade ?? 1))
        g.arc(x + f.dir * 6, y, rr, f.a0 ?? -1.6, f.a1 ?? 1.0, f.color, f.th ?? 3, f.dir)
        g.arc(x + f.dir * 6, y, rr - 4, (f.a0 ?? -1.6) * 0.85, (f.a1 ?? 1.0) * 0.85, '#ffffff', 2, f.dir)
        g.alpha(1)
        break
      }
      case 'bolt': {
        g.alpha(1 - k * 0.5)
        if (f.sky) {
          let bx = x,
            by = w.cam.y - 8
          while (by < f.y - 10) {
            const nx = bx + (Math.random() - 0.5) * 16,
              ny = by + 16
            g.line(bx, by, nx, ny, f.color, 2)
            bx = nx
            by = ny
          }
          g.line(bx, by, x, f.y - 6, '#ffffff', 2)
          g.ellipse(x, f.y, 10, 3, f.color)
        } else {
          const x2 = f.x2,
            y2 = f.y2 - (f.z2 || 0)
          let px = x,
            py = y
          for (let i = 1; i <= 5; i++) {
            const nx = x + ((x2 - x) * i) / 5 + (i < 5 ? (Math.random() - 0.5) * 10 : 0)
            const ny = y + ((y2 - y) * i) / 5 + (i < 5 ? (Math.random() - 0.5) * 10 : 0)
            g.line(px, py, nx, ny, i % 2 ? '#ffffff' : f.color, 1)
            px = nx
            py = ny
          }
        }
        g.alpha(1)
        break
      }
      case 'chip':
        g.rect(x, f.y, 2, 2, f.color)
        break
      case 'chain': {
        const reach = clamp(Math.min(f.t / f.grow, (f.life - f.t) / (f.life - f.grow)), 0, 1)
        const dir = Math.sign(f.x1 - f.x)
        const len = Math.abs(f.x1 - f.x) * reach
        const at = (dx) => y + Math.round(Math.sin(dx * 0.052 - f.t * 24) * 3 * (1 - reach))
        for (let j = 0; j < len; j += 6) {
          const x0 = f.x + j * dir,
            y0 = at(j)
          const side = (j / 6) % 2
          g.ellipse(x0, y0, 5, side ? 2 : 4, INK)
          g.ellipse(x0, y0, 4, side ? 1 : 3, side ? '#989bb9' : '#d1d8ea')
          if (!side) g.ellipse(x0, y0, 2, 1, INK)
          g.rect(x0 - 2, y0 - (side ? 1 : 3), 4, 1, '#ffffff')
        }
        const tip = f.x + dir * len
        g.star(tip, at(len), 9, 5, 6, f.t * 14, INK)
        g.star(tip, at(len), 7, 4, 6, f.t * 14, '#bccce6')
        g.ellipse(tip, at(len), 3, 3, '#ff5c41')
        break
      }
      case 'crossCut': {
        const v = f.dir > 0 ? f.x : f.x1
        const dx = (f.x1 - f.x) * f.dir
        const r = Math.min(37, Math.abs(dx) * 0.29)
        for (let i = 0; i < 2; i++) {
          const u = k - i * 0.11
          if (u <= 0 || u >= 0.89) continue
          const a = clamp((u - 0.38) / 0.51, 0, 1)
          const b = clamp(u / 0.22, 0, 1)
          const x0 = v + a * dx,
            x1 = v + b * dx
          const dy = i ? -r : r
          const y0 = y + (2 * a - 1) * dy,
            y1 = y + (2 * b - 1) * dy
          const color = i ? '#7affff' : SPELL_GOLD
          g.line(x0, y0, x1, y1, i ? '#145994' : '#994221', u < 0.5 ? 6 : 4)
          g.line(x0, y0, x1, y1, color, u < 0.5 ? 4 : 2)
          g.line(x0, y0, x1, y1, '#ffffed')
        }
        if (k > 0.16 && k < 0.68) {
          const sz = (16 * (0.68 - k)) / 0.52
          g.star(v + dx / 2, y, sz, 2, 4, 0, SPELL_GOLD)
          g.star(v + dx / 2, y, sz * 0.73, 2, 4, 0, '#ffffff')
        }
        break
      }
      case 'cut': {
        // WISP DASH's cut: a hard line at bat height whose head runs with him; then it is wiped
        // away from the tail
        const head = f.x + (f.x1 - f.x) * Math.min(1, f.t / f.grow)
        const tail = f.x + (f.x1 - f.x) * clamp((f.t - f.grow * 0.6) / (f.life - f.grow * 0.6), 0, 1)
        const x0 = Math.min(head, tail),
          len = Math.abs(head - tail)
        if (len < 1) break
        const th = f.t < f.grow ? 3 : 2
        g.rect(x0, y - th + 1, len, th, f.color)
        g.rect(x0, y, len, 1, '#ffffff')
        break
      }
      case 'ball': {
        const z = Math.max(0, (f.z || 0) + f.vz * f.t - 450 * f.t * f.t)
        itemPix('ball', f.x, f.y - z + 4)
        break
      }
      case 'mote':
        g.alpha(1 - k)
        g.rect(x, y, 2, 2, f.color)
        g.alpha(1)
        break
      case 'warn': {
        if (Math.floor(f.t * 14) % 2) break
        const yy = markRow(w, y - 6)
        g.rect(x - 4, yy - 12, 8, 16, INK)
        g.rect(x - 3, yy - 11, 6, 9, f.color)
        g.rect(x - 3, yy, 6, 3, f.color)
        break
      }
    }
  }
}

// The row a red ! hangs at (it reaches 12 units up from there). A tall one's would sit under the HUD (the
// top band is 30 px of screen, 54 with the boss's or the bounty's slot under it): it is kept just below.
export const markRow = (w, y) => Math.max(y, g.topOf(w, (w.foe ? 54 : 30) / ZOOM) + 13)

// Words and numbers are drawn after the camera is switched off (no shake, crisp), so they place
// themselves with these: world units to screen pixels through the fight camera.
const scrX = (w, x) => Math.round(g.atX(w, x))
const scrY = (w, y) => Math.round(g.atY(w, y))

// ---------------- damage numbers ----------------
// One running number per enemy (sim World.hit). In a crowd they pile up, so they get lanes too:
// damage taken first, then the crits (SWEET SPOT, JUST, COUNTER), then the newest; one that would
// touch a placed one steps a line up or down or is skipped, and only three show, so a jab string
// on DAMAGE NUMBERS ALL never pushes a crit off.
const NUM_MAX = 3
export const numFirst = (a, b) =>
  (b.incoming ? 1 : 0) - (a.incoming ? 1 : 0) || (b.crit ? 1 : 0) - (a.crit ? 1 : 0) || a.t - b.t
function drawNums(w, words, paused) {
  const blocked = [...noGo(w, paused), ...words]
  const list = w.fx.filter((f) => f.type === 'num' && f.t < f.life && (f.incoming || !inShot(w)))
  list.sort(numFirst)
  const placed = []
  for (const f of list) {
    if (placed.length >= NUM_MAX) break
    const k = f.t / f.life
    const font = f.crit || (f.incoming && f.heavy) ? 'l' : f.incoming || f.heavy ? 'm' : 's'
    const tw = g.measure(f.text, font) + 2,
      th = g.lineH(font)
    const x0 = clamp(Math.round(scrX(w, f.x) - tw / 2), 2, W - tw - 2)
    const y = Math.max(34, scrY(w, f.y - (f.z || 0)) - Math.round(k * 27))
    let b
    for (const offset of [0, -1, -2, 1, 2, 3]) {
      const y0 = y + offset * (th + 2)
      const q = { x0, x1: x0 + tw, y0, y1: y0 + th }
      if (q.y1 > H - 2 || blocked.some((n) => hits(q, n))) continue
      b = q
      break
    }
    if (!b) continue
    placed.push(b)
    blocked.push(b)
    if (k > 0.8 && Math.floor(f.t * 30) % 2) continue
    if (f.incoming) {
      // The minus sign, colour and dark red backplate distinguish
      // damage taken even during a multi-target home run.
      g.rect(b.x0 - 1, b.y0 + 1, tw + 2, th - 1, '#540d25')
      g.rect(b.x0, b.y0 + th - 1, tw, 1, '#ff4455')
    }
    g.text(f.text, b.x0 + 1, b.y0, { f: font, c: f.incoming && f.t < 0.095 ? '#ffe6d2' : f.color, ol: INK })
  }
}

// ---------------- floating words ----------------
// One system for every word the fight says (sim World.pop): they rise on one curve, never into
// the HUD band, the feat plate, the room or BONUS lines or the HITS counter, and they keep lanes:
// the newest word takes its own spot and the older ones make way above it (or below, when the
// ceiling is in the way), sliding there rather than jumping. A word with no room left is dropped,
// the least important first. Words said at the player stay by her; with no headroom over her
// (the back of the floor) they sit beside her head instead.
const POP_RISE = 10 // screen px over a word's life, eased out
function noGo(w, paused) {
  const no = [{ x0: -99, x1: W + 99, y0: -99, y1: 32 }]
  // the banner, hazard and FEAT plates' boxes for this frame, from the numbers the HUD draws them with
  no.push(...hudBoxes(w, w.run, paused))
  const p = w.player
  if (!p.dying && p.st !== 'out' && p.st !== 'down') {
    const x = scrX(w, p.x)
    const feet = scrY(w, p.y - p.z)
    const z = g.lens.z // she is that much taller up close
    no.push({ x0: x - 30 * z, x1: x + 30 * z, y0: feet - 123 * z, y1: feet - 64 * z })
  }
  if (w.phase === 'go' && w.phaseT >= 0.4) no.push({ x0: W - 100, x1: W, y0: 86, y1: 123 })
  if (w.tipBox) no.push(w.tipBox)
  const word = wordBox(w)
  if (word) no.push(word)
  no.push(...alarmBoxes(w))
  if (showMod(w)) no.push({ x0: W / 2 - 56, x1: W / 2 + 56, y0: 0, y1: 58 })
  if (w.room.timer && w.phase === 'fight')
    no.push({ x0: W / 2 - 56, x1: W / 2 + 56, y0: 0, y1: w.cage ? 84 : 76 })
  if (w.combo >= 3 || (w.banked && w.time - w.banked.t < 1.2)) no.push({ x0: W - 96, x1: W, y0: 0, y1: 72 })
  return no
}
// 3px between neighbours side by side, 1px between lines
const hits = (a, b) => a.x0 < b.x1 + 3 && a.x1 > b.x0 - 3 && a.y0 < b.y1 + 1 && a.y1 > b.y0 - 1
function drawPops(w, paused) {
  // nothing small over a HOME RUN's freeze; and a teaching line is worth more than a small word
  if (inShot(w)) return []
  let list = w.fx.filter((f) => f.type === 'text' && f.t < f.life && !f.mute)
  if (w.tipBox) list = list.filter((f) => f.num || !(f.mute = f.prio < LINE))
  if (w.phase === 'clear' || w.phase === 'go') {
    const hero =
      list.find((f) => f.text.startsWith('MID BOSS') || f.text.startsWith('BOUNTY')) ||
      list.find((f) => f.big)
    if (w.phase === 'clear' && w.phaseT >= 0.52) return []
    if (hero) list = [hero]
  }
  if (!list.length) return []
  const p = w.player
  const no = noGo(w, paused)
  const placed = []
  const clear = (b) => !no.some((n) => hits(b, n)) && !placed.some((q) => hits(b, q)) && b.y1 < H - 2
  // newest first: it keeps its spot; the important ones before the rest when two are born together
  list.sort((a, b) => a.t - b.t || b.prio - a.prio)
  for (const f of list) {
    const font = f.big ? 'l' : 'm'
    const icon = f.meal != null ? 18 : f.coin ? 12 : 0
    const tw = g.measure(f.text, font) + 2 + icon,
      th = Math.max(icon, g.lineH(font) + 1)
    const k = f.t / f.life
    const rise = Math.round(POP_RISE * (1 - (1 - k) * (1 - k)))
    const wx = f.at ? p.x : f.x,
      wy = f.at ? p.y - p.z - f.dy : f.y
    let cx = scrX(w, wx)
    const y = scrY(w, wy) - rise - (f.at ? Math.round(36 * g.lens.z) : 0)
    const box = (x, y0) => {
      const x0 = clamp(Math.round(x - tw / 2), 2, W - 2 - tw)
      return { x0, x1: x0 + tw, y0, y1: y0 + th }
    }
    let b = box(cx, Math.max(34, y))
    if (f.at && no.some((n) => hits(b, n))) {
      // no headroom over her: beside her head, toward the middle of the screen
      const side = scrX(w, p.x) < W / 2 ? 1 : -1
      cx = scrX(w, p.x) + side * (tw / 2 + 38 * g.lens.z)
      b = box(cx, scrY(w, p.y - p.z) - Math.round(96 * g.lens.z) - rise)
    }
    // make way: up a line at a time past whatever is there, then down if the ceiling stops it
    let ok = clear(b)
    for (let i = 0; i < 8 && !ok; i++) {
      const top = Math.min(
        ...placed.filter((q) => hits({ ...b, y0: -999, y1: 999 }, q) && q.y0 <= b.y1 + 1).map((q) => q.y0),
        b.y0
      )
      b = box(cx, top - th - 1)
      ok = clear(b)
      if (no.some((n) => hits(b, n))) break
    }
    for (let i = 0; i < 8 && !ok; i++) {
      const low = Math.max(
        ...[...placed, ...no].filter((q) => hits({ ...b, y0: -999, y1: 999 }, q)).map((q) => q.y1),
        Math.max(34, scrY(w, wy) - rise)
      )
      b = box(cx, low + 1)
      ok = clear(b)
    }
    if (!ok) continue
    // slide to the lane, a few pixels a frame, so a push reads as a push; jump when the slide
    // would pass over a word already standing there
    if (f.sy == null) f.sy = b.y0
    else f.sy += clamp(b.y0 - f.sy, -4, 4)
    let shown = { ...b, y0: f.sy, y1: f.sy + th }
    if (!clear(shown)) ((f.sy = b.y0), (shown = b))
    placed.push(shown)
    if (k > 0.8 && Math.floor(f.t * 30) % 2) continue
    if (hits(shown, no[0])) continue
    if (f.coin) coin(b.x0 + 5, Math.round(f.sy) + 7, 11)
    else if (icon) {
      const key = 'meal:' + f.meal
      const [, , sw, sh] = g.frameOf(key)
      g.spr(key, b.x0 + 8, Math.round(f.sy) + 16, { scale: 16 / Math.max(sw, sh) })
    }
    g.text(f.text, b.x0 + 1 + icon, Math.round(f.sy) + (f.meal != null ? 3 : 0), {
      f: font,
      c: f.color,
      ol: INK,
    })
  }
  return placed
}

// ---------------- SIEGE: the street stall ----------------
// An orange tarp stall: striped roof, plastic curtains with the lamp-lit inside showing, a wooden
// counter. It shakes when struck, tears as it weakens and lies in a heap once lost.
function drawStall(w, k) {
  const sh = k.shake > 0 ? (Math.floor(w.time * 40) % 2 ? 1 : -1) : 0
  const x = Math.round(k.x) + sh,
    y = Math.round(k.y)
  if (k.hp <= 0) return g.spr('prop:5', x, y)
  g.spr('prop:4', x, y, { flash: w.time - k.hitT < 0.08 ? 0.75 : 0 })
  for (let i = 0; i < 3; i++) {
    const cycle = (w.time * 1.3 + i / 3) % 1
    const sy = y - 35 - cycle * 14
    g.ellipse(x - 11 + Math.sin(cycle * 7 + i), sy, 1.7, 2.4, 'rgba(255,220,170,0.5)')
  }
  // HP: one pip per hit it can take
  const pw = 3,
    total = k.max * pw
  for (let i = 0; i < k.max; i++)
    g.rect(
      x - total / 2 + i * pw,
      y - 74,
      pw - 1,
      2,
      i < k.hp ? (k.hp <= 4 ? '#ff4a5a' : '#ffcf3f') : '#2a2048'
    )
}

// ---------------- BATTING CAGE ----------------
function drawCageFloor(w) {
  const [f0, f1] = w.floor
  // the batter's box and the line you can't cross, in chalk
  g.alpha(0.45)
  g.box(130, f0 + 4, 80, f1 - f0 - 8, '#fff6e0')
  for (let y = f0 + 2; y < f1; y += 4) g.rect(250, y, 1, 2, '#fff6e0')
  g.alpha(1)
  // the machine's rail
  const m = w.cage.m
  g.rect(m.x - 1, f0 + 2, 2, f1 - f0 - 4, '#2a2048')
  g.rect(m.x - 2, f0 + 2, 4, 1, '#4a4078')
  g.rect(m.x - 2, f1 - 3, 4, 1, '#4a4078')
}
function drawMachine(w, m) {
  const x = Math.round(m.x),
    y = Math.round(m.y)
  const jam = m.jam > 0 && Math.floor(w.time * 12) % 2
  g.ellipse(x, y + 1, 12, 3, 'rgba(5,4,14,0.5)')
  g.spr('prop:6', x, y, { flash: jam ? 0.7 : 0, flashColor: '#ff4a53' })
  // the lamp: what is coming
  const on = m.lamp && Math.floor(w.time * 16) % 2
  g.rect(x + 2, y - 39, 5, 4, INK)
  g.rect(x + 3, y - 38, 3, 2, on ? m.lamp : '#2a2048')
  if (on) {
    g.alpha(0.3)
    g.ellipse(x + 4, y - 37, 7, 5, m.lamp)
    g.alpha(1)
  }
}
// a round target sign on a post; knocked flat, it lies on the floor until the set stands again
function drawTarget(w, t) {
  const x = Math.round(t.x),
    y = Math.round(t.y)
  if (!t.up) {
    // knocked over backward: the post swings down in a few frames and the sign lands flat on the
    // floor behind its foot, a squashed bullseye; a few splinters jump off the foot as it goes
    const k = Math.min(1, t.t / 0.16)
    const a = (k * Math.PI) / 2
    const tx = x + Math.sin(a) * 22,
      ty = y - Math.cos(a) * 44 - Math.sin(a) * 9
    const ry = Math.round(7 - 4 * k)
    g.ellipse(tx, y - Math.sin(a) * 9 + 1, 9, 3, 'rgba(5,4,14,0.45)')
    g.ellipse(x, y + 1, 4, 2, 'rgba(5,4,14,0.5)')
    g.line(x, y, tx, ty + ry, '#6a4220', 2)
    g.rect(x - 2, y - 3, 4, 3, '#4a2c14')
    g.ellipse(tx, ty, 8, ry + 1, INK)
    g.ellipse(tx, ty, 7, ry, '#fff6e0')
    g.ellipse(tx, ty, 5, Math.max(1, ry - 1), '#ff4a5a')
    g.ellipse(tx, ty, 3, Math.max(1, ry - 2), '#fff6e0')
    if (t.t < 0.3)
      for (let i = 0; i < 3; i++) {
        const q = t.t / 0.3
        g.rect(x - 4 + i * 4 + q * (i - 1) * 6, y - 4 - Math.sin(q * Math.PI) * (6 + i * 3), 2, 1, '#c8955a')
      }
    return
  }
  // rising back up after a SWEEP
  const k = Math.min(1, t.t / 0.25)
  const top = y - Math.round(44 * k)
  g.ellipse(x, y + 1, 6, 2, 'rgba(5,4,14,0.5)')
  g.rect(x - 1, top + 8, 2, y - top - 8, '#6a4220')
  g.ellipse(x, top, 8, 8, INK)
  g.ellipse(x, top, 7, 7, '#fff6e0')
  g.ellipse(x, top, 5, 5, '#ff4a5a')
  g.ellipse(x, top, 3, 3, '#fff6e0')
  g.ellipse(x, top, 1, 1, '#ff4a5a')
}

// ---------------- BLACKOUT ----------------
// The lights are out: the floor is dark but for a pool round the player, edged in a dither.
// What stays readable over the dark: every ghost's eyes, anyone winding up or just hit, a ghost a
// charm has lit, shots, warnings on the floor and the stall.
let darkC = null
const maskCache = {}
function lightMask(r) {
  if (maskCache[r]) return maskCache[r]
  const d = r * 2 + 2
  const c = document.createElement('canvas')
  c.width = c.height = d
  const x = c.getContext('2d')
  x.fillStyle = '#000'
  for (let j = 0; j < d; j++)
    for (let i = 0; i < d; i++) {
      const q = Math.hypot((i + 0.5 - d / 2) / 1, (j + 0.5 - d / 2) / 0.62) / r
      // solid inside, then a 2x2 checker, then a sparse one
      if (q < 0.78 || (q < 0.9 && (i + j) % 2 === 0) || (q < 1 && i % 2 === 0 && j % 2 === 0))
        x.fillRect(i, j, 1, 1)
    }
  return (maskCache[r] = c)
}
function drawBlackout(w) {
  if (!darkC) {
    darkC = document.createElement('canvas')
    darkC.width = W
    darkC.height = H
  }
  const d = darkC.getContext('2d')
  d.globalCompositeOperation = 'source-over'
  d.clearRect(0, 0, W, H)
  d.fillStyle = w.belt ? 'rgba(5,4,14,0.77)' : 'rgba(5,4,14,0.93)'
  d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const p = w.player
  const m = lightMask(w.belt ? 103 : 84)
  d.drawImage(m, Math.round(g.toScreenX(p.x) - m.width / 2), Math.round(g.toScreenY(p.y - 18) - m.height / 2))
  // Keep the circle at her feet for lane reads. A second, smaller pool follows
  // the actual pose and the height of a jump, including the tip of a raised bat.
  const box = meScreen(
    w,
    p,
    (_, x) => g.toScreenX(x),
    (_, y) => g.toScreenY(y)
  )
  if (box) {
    const x = (box.x0 + box.x1) / 2,
      y = (box.y0 + box.y1) / 2
    const upper = lightMask(78)
    for (const cy of [y, box.y0 + 28])
      d.drawImage(upper, Math.round(x - upper.width / 2), Math.round(cy - upper.height / 2))
  }
  // lightning and a hit flash light the whole floor for a moment
  if (w.flash > 0.3) d.fillRect(0, 0, W, H)
  const cam = drawWorld.cam
  g.camera(null)
  g.ctx.drawImage(darkC, 0, 0)
  g.camera(cam)
  drawGroundHazards(w)
  for (const h of w.hazards) if (h.kind === 'rush') drawRush(w, h)
  if (w.stall) drawStall(w, w.stall)
  for (const e of w.enemies) {
    if (e.dead || e.hidden) continue
    const near = Math.hypot(e.x - p.x, (e.y - p.y) * 1.6) < 50
    // a loaded one is a light of its own
    if (e.mid || (!near && (e.st === 'tell' || e.st === 'act' || e.flash > 0 || e.def.boss || e.loaded))) {
      drawEnemy(w, e)
      // a MID BOSS up close is taller than her pool, so it is drawn over the dark, and so over her:
      // she goes back in front of it, or her outline does when she stands behind it
      if (e.mid && near) {
        if (e.y > p.y + 0.1) seeThrough(w, p, [[e.y, null, e]])
        else drawPlayer(w, p)
      }
    } else if (!near) {
      // two eyes in the dark at head height
      const ex = e.x + e.dir * 3 * (e.scale || 1),
        ey = e.y - (e.z || 0) - e.def.h * (e.scale || 1) * 0.86
      const col = e.elite ? '#ff4a5a' : '#ffe14d'
      g.rect(ex - 2, ey, 1, 1, col)
      g.rect(ex + 1, ey, 1, 1, col)
    }
  }
  for (const s of w.shots) if (s.kind !== 'yagwang') drawShot(w, s)
  for (const k of w.pickups) if (k.kind !== 'coins') drawPickup(w, k)
}
