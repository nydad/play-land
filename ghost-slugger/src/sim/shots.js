// Projectiles (both sides) and ground hazards.
import { swoop, sweepShot } from './yagwang.js'
import { crackTarget, meetReturn } from './duel.js'
import { beadStep, brassStep, guardStep } from './folk.js'
import { inMark, pillarLive, SHOT_DEPTH } from './marks.js'
import { bodyW } from '../core/util.js'
import * as procs from './procs.js'
import { shotHit, burst } from './items.js'

export function updateShots(w, edt, dt) {
  const p = w.player
  for (const s of w.shots) {
    if (s.gone) continue
    const step = s.owner === 'p' ? dt : edt
    s.life -= step
    if (s.life <= 0) {
      s.gone = true
      // a batted briquette that met nobody bursts where it comes down
      if (s.kind === 'coal' && s.owner === 'p') burst(w, s.x, s.y, Math.sign(s.vx) || 1)
      continue
    }
    if (
      s.reflected &&
      (s.kind === 'bead' || s.kind === 'yeop') &&
      s.from &&
      w.targetable(s.from) &&
      !s.hits.has(s.from)
    ) {
      // The fox and the crown carrier can change rows on the return.
      const dx = s.from.x - s.x,
        dy = s.from.y - s.y
      const speed = 346 / (Math.hypot(dx, dy) || 1)
      s.vx = dx * speed
      s.vy = dy * speed
      s.vz = 0
    } else if (s.homing && s.owner === 'p') {
      const t = w.nearest(s.x, s.y, s.hits, 260, !s.reflected)
      if (t) {
        const dx = t.x - s.x,
          dy = t.y - s.y,
          dz = (t.z || 0) + t.def.h * 0.5 - s.z
        const len = Math.hypot(dx, dy * 2, dz) || 1
        s.vx += (dx / len) * s.homing * step
        s.vy += (dy / len) * s.homing * 0.5 * step
        s.vz += (dz / len) * s.homing * step
        const sp = Math.hypot(s.vx, s.vy, s.vz)
        if (sp > 220) {
          s.vx *= 220 / sp
          s.vy *= 220 / sp
          s.vz *= 220 / sp
        }
      }
    }
    if (s.kind === 'yagwang' && s.owner === 'e') {
      swoop(w, s, step)
      continue
    }
    if (s.kind === 'bead') {
      beadStep(w, s, step)
      if (s.gone) continue
    }
    if (s.kind === 'knife' && s.owner === 'e') {
      if (!s.curved && (s.x - s.turn) * s.vx >= 0) {
        s.curved = true
        s.vx *= -1.17
        w.sfx('cut', { n: 1 })
      }
      if (s.curved && (s.x - s.from.x) * s.vx >= 0) {
        s.gone = true
        continue
      }
    }
    if (s.grav) s.vz -= s.grav * step
    s.x += s.vx * step
    s.y += s.vy * step
    s.z += (s.vz || 0) * step
    if (s.y < w.floor[0] - 4 || s.y > w.floor[1] + 4) {
      s.vy = -s.vy * 0.5
      s.y = Math.max(w.floor[0] - 4, Math.min(w.floor[1] + 4, s.y))
    }
    if (s.kind === 'lob' && s.owner === 'e' && s.z < 4) lobLand(w, s)
    if (s.z < 4 && s.grav) s.gone = true
    if (s.x < w.roomL - 40 || s.x > w.roomR + 40) {
      s.gone = true
      continue
    }
    if (s.owner === 'p') {
      for (const e of w.enemies) {
        if (!w.targetable(e) || s.hits.has(e)) continue
        // a charm's shot passes a loaded ghost by: it has done all it can there
        if (e.loaded && (s.charm || s.loads)) continue
        if (
          Math.abs(e.x - s.x) < bodyW(e) + s.r &&
          Math.abs(e.y - s.y) < 12 &&
          s.z >= (e.z || 0) - 4 &&
          s.z <= (e.z || 0) + e.def.h + 4
        ) {
          s.hits.add(e)
          if (s.backfire && meetReturn(w, e, s)) break
          if (s.item) {
            shotHit(w, s, e)
            if (s.gone) break
            continue
          }
          w.hit(e, {
            dmg: s.dmg,
            kind: s.reflected ? 'reflect' : 'proc',
            proc: true,
            combo: !!s.reflected,
            coinBack: s.reflected && s.kind === 'yeop' && e === s.from,
            dir: Math.sign(s.vx) || 1,
            launch: s.reflected ? [140, 150] : null,
            kb: 40,
            stun: 0.4,
            color: s.color,
            breaks: s.reflected,
            school: s.reflected ? null : s.school,
            charm: s.reflected ? false : s.charm,
            loads: s.loads,
          })
          if (s.reflected) {
            if (s.kind === 'yagwang') w.run.count('thiefHits')
            if (s.kind === 'yeop' && e === s.from) s.gone = true
            if (s.kind === 'bead' && e === s.from) {
              w.run.count('foxBeads')
              w.spirit(12)
              w.sfx('chime')
              if (!e.dead) e.cd = 1.8
            }
            if (s.practice && ++s.struck === 2) {
              w.pop(e.x, e.y - 45, 'SWEEP', '#ffcf3f')
              w.score(6000, true)
              w.run.tick('sweeps', 'sweep')
            }
            if (
              s.petal &&
              s.from === e &&
              !e.dead &&
              e.mv?.id === 'moon' &&
              e.mv.wall === s.volley &&
              s.volley?.returning === s
            ) {
              s.gone = true
              e.forceStagger = true
              w.run.count('petals')
            }
            if (
              s.backfire &&
              s.from === e &&
              !e.dead &&
              e.st === 'mv' &&
              e.mv?.id === 'battery' &&
              (!s.atBat || s.atBat === e.mv)
            ) {
              if (e.mv.rally?.ball === s && s.rematch) {
                e.mv.rally.won = true
                w.run.count('pitchWins')
                w.score(2000, true)
                w.sfx('bleachers')
                w.hitstop = Math.max(w.hitstop, 9)
              }
              e.forceStagger = true
            }
            w.addFx({ type: 'burst', x: s.x, y: s.y, z: s.z, r: 14, life: 0.25, color: s.color })
            w.hitstop = Math.max(w.hitstop, 3)
          }
          if (s.gone || --s.pierce < 0) {
            s.gone = true
            break
          }
        }
      }
    } else if (s.kind !== 'lob' && !s.pitch && !s.practice) {
      if (
        Math.abs(p.x - s.x) < 8 + s.r &&
        Math.abs(p.y - s.y) < SHOT_DEPTH &&
        s.z >= p.z + 2 &&
        s.z <= p.z + 62
      ) {
        if (s.volley?.hit) {
          s.gone = true
          continue
        }
        const landed = w.hurt(s.dmg, s.from, { shot: true, dir: Math.sign(s.vx) || 1, kb: 90 })
        if (landed === true && s.kind === 'web') p.webUntil = w.time + 1.6
        if (landed && s.volley) s.volley.hit = true
        if (landed) s.gone = true
        if (landed) w.addFx({ type: 'burst', x: s.x, y: s.y, z: s.z, r: 10, life: 0.2, color: s.color })
      }
    }
    if (w.fxr.chance(0.5))
      w.addFx({ type: 'mote', x: s.x - s.vx * 0.02, y: s.y, z: s.z, life: 0.25, color: s.color })
  }
}

// a STOKER's briquette comes down: fire for whoever stands there (the slam judged the player)
function lobLand(w, s) {
  s.gone = true
  procs.explode(w, s.x, s.y, 30, Math.round(s.dmg * 1.5), '#ff6a3d', { burn: 8, launch: [100, 150] })
  for (let i = 0; i < 6; i++)
    w.addFx({
      type: 'chip',
      x: s.x,
      y: s.y,
      z: 6,
      vx: w.fxr.range(-90, 90),
      vy: w.fxr.range(-130, -40),
      grav: 400,
      life: 0.5,
      color: i % 2 ? '#2a2630' : '#ff8a3d',
    })
}

export function updateHazards(w, dt) {
  const p = w.player
  if (p.st === 'dodge') procs.dodgeTick(w, p)
  for (const h of w.hazards) {
    if (h.gone) continue
    if (
      h.source &&
      (h.source.dead ||
        (h.source.st !== 'tell' && !(h.landing && h.source.st === 'act')) ||
        h.source.aim !== h)
    ) {
      h.gone = true
      continue
    }
    // A wind-up belongs to its move. A broken stance cancels it, a dodge slows it.
    if (h.move && h.from.mv !== h.move && !h.fired) {
      h.gone = true
      if (p.pulled === h) p.pulled = null
      continue
    }
    // a move's own clock runs slow with the slow motion: so do its lit lanes (bounty.js laneTell)
    const clock = ((h.source || h.move) && !h.fired) || h.sig ? (w.edt ?? dt) : dt
    h.t += clock
    if (h.t >= h.life) {
      if (h.kind === 'decoy')
        procs.explode(w, h.x, h.y, 34, h.dmg, '#5ef0ff', {
          school: h.school,
          shared: h.shared,
          charm: h.charm,
        })
      h.gone = true
      continue
    }
    switch (h.kind) {
      case 'guardian':
        guardStep(w, h, dt)
        break
      case 'brass':
        brassStep(w, h)
        break
      case 'soup': {
        if (h.friendly) {
          for (const e of w.enemies) {
            if (h.hits.has(e) || e === h.from || !w.targetable(e) || e.z >= 17 || !inMark(h, e)) continue
            h.hits.add(e)
            w.hit(e, {
              kind: 'fly',
              dmg: 33,
              proc: true,
              juice: true,
              breaks: true,
              combo: true,
              dir: Math.sign(e.x - h.x) || 1,
              launch: [116, 215],
            })
          }
        } else if (!h.hit && p.z < 17 && inMark(h, p)) {
          h.hit = !!w.hurt(h.dmg, h.from, { dir: Math.sign(p.x - h.x) || h.from.dir, kb: 108 })
          if (h.hit) h.life = Math.min(h.life, h.t + 0.18)
        }
        break
      }
      case 'flame':
      case 'twister': {
        if (h.vx) h.x += h.vx * dt
        h.tick -= dt
        if (h.kind === 'twister') {
          for (const e of w.enemies) {
            // a lieutenant in its own move is not dragged off the lanes it lit
            if (e.dead || e.def.boss || e.st === 'sig') continue
            if (Math.abs(e.x - h.x) < 60 && Math.abs(e.y - h.y) < 24) {
              e.x += Math.sign(h.x - e.x) * 50 * dt
              e.y += Math.sign(h.y - e.y) * 20 * dt
            }
          }
        }
        if (h.tick <= 0) {
          h.tick = 0.25
          for (const e of w.enemies) {
            if (e.dead || e.loaded) continue
            if (Math.abs(e.x - h.x) < h.r + bodyW(e) && Math.abs(e.y - h.y) < 12 && (e.z || 0) < 40) {
              // A ribbon of fire is a continuous damage zone, even at
              // an edge where several dots share the same coordinate.
              if (h.kind === 'flame') {
                if (e.flameTick > w.time) continue
                e.flameTick = w.time + 0.23
              }
              w.hit(e, {
                dmg: h.dps * 0.25,
                kind: 'proc',
                proc: true,
                kb: 0,
                stun: 0.1,
                color: h.color,
                school: h.school,
                charm: h.charm,
                tick: true,
              })
              if (h.kind === 'flame') procs.burn(w, e, h.dps * 0.6, 2, h.charm)
            }
          }
        }
        break
      }
      case 'tiger': {
        if (h.t < h.delay) break
        h.x += h.vx * dt
        procs.tigerStep(w, h)
        for (const e of w.enemies) {
          if (!w.targetable(e) || h.hits.has(e)) continue
          if (Math.abs(e.x - h.x) < bodyW(e) + 24 && Math.abs(e.y - h.y) < (h.twin ? 40 : 28)) {
            h.hits.add(e)
            procs.tigerHit(w, h, e)
          }
        }
        for (const s of w.shots)
          if (s.owner !== 'p' && Math.abs(s.x - h.x) < 30 && Math.abs(s.y - h.y) < (h.twin ? 40 : 30))
            sweepShot(w, s)
        const out = h.dir > 0 ? h.x > w.roomR + 60 : h.x < w.roomL - 60
        if (out) {
          if (h.pass < h.passes) {
            h.pass++
            h.dir = -h.dir
            h.vx = -h.vx
            h.hits = new Set()
            h.t = 0
          } else h.gone = true
        }
        break
      }
      case 'decoy':
        break
      // ---- enemy hazards ----
      case 'shade': {
        h.x += h.dir * h.speed * clock
        if (!h.hit && p.z < 26 && Math.abs(p.x - h.x) < 25 && Math.abs(p.y - h.y) <= h.depth) {
          h.hit = !!w.hurt(h.dmg, h.from, { dir: h.dir, kb: 120, indirect: true })
        }
        break
      }
      case 'shock': {
        // a ring running along the ground both ways: jump it
        h.r += h.speed * dt
        if (h.r > h.max) {
          h.gone = true
          break
        }
        if (!h.hit && p.z < 10 && Math.abs(p.y - h.y) < 18) {
          for (const d of h.dirs) {
            const front = h.x + d * h.r
            if (Math.abs(p.x - front) < 10) {
              if (w.hurt(h.dmg, h.from, { dir: d, kb: 120, down: h.down, indirect: true })) h.hit = true
            }
          }
        }
        break
      }
      case 'pillar': {
        if (h.t >= h.warn && !h.fired) {
          h.fired = true
          // The two names cannot both own the seal. Leave it on
          // Chasa, or time the roll so it closes on him alone.
          if (
            h.seal &&
            h.from.mv === h.move &&
            inMark(h, h.from) &&
            (!inMark(h, p) || (p.st === 'dodge' && p.inv > 0))
          )
            h.from.forceStagger = true
          w.sfx('zap')
          w.shake = Math.max(w.shake, 3)
        }
        if (pillarLive(h)) {
          if (inMark(h, p)) {
            if (w.hurt(h.dmg, h.from, { dir: Math.sign(p.x - h.x) || 1, kb: 90 })) h.hit = true
          }
        }
        break
      }
      case 'slam': {
        // a marked circle that hurts when the timer runs out
        if (h.t >= h.warn && !h.fired) {
          h.fired = true
          w.shake = Math.max(w.shake, h.soft ? 3 : 8)
          w.sfx(h.soft ? 'fire' : 'stomp')
          if (inMark(h, p) && p.z < 20)
            w.hurt(h.dmg, h.from, { dir: Math.sign(p.x - h.x) || 1, kb: 160, down: true })
          // The tiger lands on the locked mark even if the slugger
          // rolled clear. Preserve the real slam against anyone still in it.
          if (h.cairn && h.from?.mv === h.move && !h.from.dead) crackTarget(w, h.from, h.move)
          h.life = h.t + 0.2
        }
        break
      }
      case 'lane':
      case 'mark':
        if (h.follow && !h.follow.dead) {
          h.y = h.follow.y
          h.x = h.follow.x
        }
        break
      case 'scrap':
        // falls from the sky, then lies there until eaten or smashed
        if (!h.landed && h.t >= h.drop) {
          h.landed = true
          w.sfx('heavy')
          w.shake = Math.max(w.shake, 3)
          if (((p.x - h.x) / h.r) ** 2 + ((p.y - h.y) / h.ry) ** 2 <= 1 && p.z < 20)
            w.hurt(Math.round(10 * (h.from?.dmgMul || 1)), h.from, {
              dir: Math.sign(p.x - h.x) || 1,
              kb: 100,
            })
        }
        break
      case 'rope': {
        h.len += h.speed * clock
        const tip = h.x + h.dir * h.len
        if (
          !h.caught &&
          p.st !== 'dodge' &&
          p.inv <= 0 &&
          Math.abs(p.y - h.y) < 9 &&
          p.z < 30 &&
          (tip - p.x) * h.dir >= 0 &&
          (p.x - h.x) * h.dir > 0
        ) {
          h.caught = true
          // only a clean catch reels you in: a block, a knockdown or a death keeps its own state
          const r = w.hurt(Math.round(h.dmg * 0.5), h.from, { dir: -h.dir, kb: 0 })
          if (r === true && !p.dying && p.st === 'hurt') {
            p.t = -0.4
            p.z = 0
            p.pulled = h
          }
        } else if (
          !h.caught &&
          p.st === 'dodge' &&
          Math.abs(tip - p.x) < 12 &&
          Math.abs(p.y - h.y) < 9 &&
          !p.perfected &&
          p.t < p.perfectWin
        )
          procs.perfectDodge(w, h.from)
        if (h.caught) {
          p.x += (h.from.x + h.dir * 26 - p.x) * Math.min(1, dt * 9)
          p.y += (h.from.y - p.y) * Math.min(1, dt * 9)
          if (Math.abs(p.x - (h.from.x + h.dir * 26)) < 6) {
            h.gone = true
            h.from.pullDone = true
            p.pulled = null
          }
        }
        if (h.len > h.max && !h.caught) h.gone = true
        break
      }
    }
  }
}
