// The chip's sound table and the cues the sim asks for. No browser here: the chip is attached to
// a stand-in context that records what it was asked to play. Levels need a real one: Chip.attach
// takes an OfflineAudioContext in Chromium, and peak, length and the mix are measured there.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Chip, SFX, VOICES, freq } from '../src/core/audio.js'
import { ARRANGEMENTS } from '../src/core/road-music.js'
import { ACTS } from '../src/data/passages.js'
import { TRACKS } from '../src/data/music.js'
import { STAGES } from '../src/data/stages.js'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { blankFrame } from '../src/core/input.js'

class Param {
  constructor(v = 0) {
    this.value = v
    this.max = 0
    this.bad = null
  }
  at(v, t, positive) {
    ;(this.log ||= []).push([v, t])
    if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0 || (positive && !(v > 0))) this.bad = [v, t]
    this.max = Math.max(this.max, Math.abs(v))
    return this
  }
  setValueAtTime(v, t) {
    return this.at(v, t)
  }
  linearRampToValueAtTime(v, t) {
    return this.at(v, t)
  }
  exponentialRampToValueAtTime(v, t) {
    return this.at(v, t, true)
  }
  setTargetAtTime(v, t) {
    return this.at(v, t)
  }
  cancelScheduledValues() {
    this.cut = (this.cut || 0) + 1
    return this
  }
}
class Node {
  constructor(ac, kind, params = []) {
    this.kind = kind
    for (const p of params) this[p] = new Param(1)
    ac.nodes.push(this)
  }
  connect(n) {
    this.to = n
    return n
  }
  setPeriodicWave() {}
  start(t) {
    this.t0 = t
  }
  stop(t) {
    this.t1 = t
  }
}
class FakeContext {
  constructor() {
    this.currentTime = 0
    this.sampleRate = 8000
    this.nodes = []
    this.destination = new Node(this, 'out')
  }
  createOscillator() {
    return new Node(this, 'osc', ['frequency'])
  }
  createBufferSource() {
    return new Node(this, 'src', ['playbackRate'])
  }
  createGain() {
    return new Node(this, 'gain', ['gain'])
  }
  createBiquadFilter() {
    return new Node(this, 'filter', ['frequency', 'Q'])
  }
  createDynamicsCompressor() {
    return new Node(this, 'comp', ['threshold', 'ratio'])
  }
  createWaveShaper() {
    return new Node(this, 'shaper')
  }
  createPeriodicWave() {
    return {}
  }
  createBuffer(ch, len) {
    const data = new Float32Array(len)
    return { getChannelData: () => data }
  }
}
const chip = () => {
  const ac = new FakeContext()
  const c = new Chip().attach(ac)
  ac.nodes.length = 0
  return { ac, c }
}
// what one cue asked the context for
const play = (name, o = {}) => {
  const { ac, c } = chip()
  c.sfx(name, o)
  const voices = ac.nodes.filter((n) => n.kind === 'osc' || n.kind === 'src')
  const gains = ac.nodes.filter((n) => n.kind === 'gain')
  return {
    voices: voices.length,
    end: Math.max(0, ...voices.map((n) => n.t1)),
    first: Math.min(...voices.map((n) => n.t0)),
    loud: Math.max(0, ...gains.map((n) => n.gain.max)),
    sum: gains.reduce((a, n) => a + n.gain.max, 0),
    bad: ac.nodes.flatMap((n) => Object.values(n).filter((p) => p instanceof Param && p.bad)),
  }
}

// name, options, shortest and longest it may sound (seconds)
const NEW = [
  ['windup', { dur: 0.72 }, 0.7, 0.8],
  ['slam', {}, 0.2, 0.4],
  ['clank', {}, 0.05, 0.2],
  ['guardbreak', {}, 0.25, 0.45],
  ['shove', {}, 0.05, 0.15],
  ['whirl', { dur: 1 }, 0.98, 1.06],
  ['chainhit', {}, 0.2, 0.35],
  ['cut', { n: 0 }, 0.05, 0.15],
  ['cut', { n: 1 }, 0.05, 0.15],
  ['smoke', { dur: 0.6 }, 0.58, 0.7],
  ['blink', {}, 0.1, 0.25],
  ['reaperblink', {}, 0.35, 0.5],
  ['scraprage', {}, 0.5, 0.65],
  ['ironclaw', { dur: 0.5 }, 0.48, 0.55],
  ['ironclaw', { dur: 0.3 }, 0.28, 0.35],
  ['foxcut', {}, 0.04, 0.12],
  ['howl', { dur: 0.7 }, 1.1, 1.5],
  ['haste', {}, 0.15, 0.3],
  ['midboss', {}, 1, 1.5],
  ['middown', {}, 0.6, 1],
  ['midpick', {}, 0.2, 0.4],
  ['sweetcrack', {}, 0.35, 0.6],
  ['sweetspot', {}, 0.7, 1],
  ['pitchwind', { dur: 0.6 }, 0.58, 0.66],
  ['pitch', { dur: 56 / 60 }, 0.9, 1],
  ['now', {}, 0.02, 0.08],
  ['strike', { n: 0 }, 0.25, 0.4],
  ['strike', { n: 2 }, 0.4, 0.6],
  ['strikeout', {}, 0.9, 1.3],
  ['mooncrack', {}, 0.5, 0.8],
  ['mooncrack', { sweet: 1 }, 1.2, 1.6],
  ['dawn', {}, 1.5, 2.2],
  ['entry', {}, 0.6, 1],
  ['pause', {}, 0.1, 0.25],
  ['swing', {}, 0.08, 0.15],
  ['foeswing', { pitch: 0.7 }, 0.1, 0.22],
  ['foeswing', { pitch: 0.6, big: true }, 0.15, 0.3],
  ['thud', {}, 0.1, 0.2],
  ['thud', { pitch: 0.7 }, 0.12, 0.25],
  ['hurt', { heavy: true }, 0.2, 0.35],
  ['beaten', {}, 0.8, 1],
  ['counter', {}, 0.25, 0.4],
  ['homerun', { sweet: true }, 0.9, 1.1],
  ['blast', { n: 9 }, 0.1, 0.2],
  ['bossdown', {}, 1.5, 1.9],
]

test('every new cue plays: voices start now, last as long as they should, and no level is out of range', () => {
  for (const [name, o, lo, hi] of NEW) {
    const r = play(name, o)
    const id = name + JSON.stringify(o)
    assert.ok(r.voices > 0, id + ' is silent')
    assert.ok(r.first >= 0 && r.first < 0.01, id + ' starts at once')
    assert.ok(r.end >= lo && r.end <= hi, `${id} lasts ${r.end.toFixed(2)} s, want ${lo}-${hi}`)
    assert.ok(r.loud > 0.03 && r.loud <= 0.9, `${id} loudest voice ${r.loud}`)
    // every voice at full at the same instant is still inside what the bus and the ceiling take
    assert.ok(r.sum <= 5, `${id} voices sum to ${r.sum.toFixed(2)}`)
    assert.deepEqual(r.bad, [], id + ' schedules a value the context would refuse')
  }
})

test('the old table still plays through the same checks (the looped noise, the bent pitch line)', () => {
  for (const name of Object.keys(SFX)) {
    const r = play(name, { dur: 0.6 })
    assert.ok(r.voices > 0, name)
    assert.deepEqual(r.bad, [], name)
  }
})

test('a wind-up cue lasts as long as the tell it is given', () => {
  for (const name of ['windup', 'whirl', 'smoke', 'pitchwind', 'pitch'])
    for (const dur of [0.45, 0.7, 1]) {
      const r = play(name, { dur })
      assert.ok(Math.abs(r.end - dur) < 0.08, `${name} ${dur}: ${r.end}`)
    }
  // the howl runs past its tell: it is held over the pack as the haste lands
  assert.ok(play('howl', { dur: 0.49 }).end > 0.49 + 0.5)
})

test('SWEET SPOT is more sound than the plain crack: more voices, a longer tail, and the run after it', () => {
  const crack = play('crack'),
    sweet = play('sweetcrack'),
    full = play('sweetspot')
  assert.ok(sweet.voices > crack.voices && sweet.end > crack.end * 2)
  assert.ok(full.voices > sweet.voices && full.end > sweet.end * 1.5)
})

test('HOME RUN: the park answers with a roar of about a second, and the band steps back 6 dB for 0.4 s', () => {
  const { ac, c } = chip()
  c.sfx('crack')
  assert.ok(!c.dip.gain.cut, 'a plain crack leaves the band alone')
  const n = ac.nodes.length
  c.sfx('homerun')
  const made = ac.nodes.slice(n)
  const roar = made.filter((x) => x.kind === 'src' && x.t1 - x.t0 > 0.6)
  assert.ok(roar.length >= 2 && Math.max(...roar.map((x) => x.t1)) > 0.9)
  assert.ok(!made.some((x) => x.kind === 'osc' && x.t0 > 0.05), 'no run of notes after the bat')
  const at = c.dip.gain.log
  assert.deepEqual([at[0][0], at.at(-1)], [0.5, [1, 0.4]])
})

test('repeats are limited: one howl for two PACK LEADERs, and past the voice limit only her own sounds start', () => {
  const { ac, c } = chip()
  c.sfx('howl', { dur: 0.5 })
  const one = ac.nodes.length
  ac.currentTime = 0.2
  c.sfx('howl', { dur: 0.5 })
  assert.equal(ac.nodes.length, one, 'the second howl 0.2 s later is dropped')
  ac.currentTime = 1.5
  c.sfx('howl', { dur: 0.5 })
  assert.ok(ac.nodes.length > one, 'a later one plays')
  // the same instant, the same cue: once
  const b = chip()
  b.c.sfx('cut')
  const n = b.ac.nodes.length
  b.c.sfx('cut')
  assert.equal(b.ac.nodes.length, n)
  // flood the bus
  const f = chip()
  for (let i = 0; i < 30; i++) f.c.sfx('guardbreak', { gap: 0 })
  assert.ok(f.c.live.length >= VOICES && f.c.live.length < VOICES + 8, String(f.c.live.length))
  const full = f.ac.nodes.length
  f.c.sfx('whirl')
  f.c.sfx('midboss')
  assert.equal(f.ac.nodes.length, full, 'enemy cues wait for a free voice')
  f.c.sfx('hit')
  f.c.sfx('sweetcrack')
  assert.ok(f.ac.nodes.length > full, 'the bat is never dropped')
  // and the voices come back
  f.ac.currentTime = 2
  f.c.sfx('whirl')
  assert.ok(f.c.live.length < 20)
})

test('one bomb lighting five ghosts is one chime, and the crack that sends one is never dropped', () => {
  for (const name of ['loaded', 'ash']) {
    const { ac, c } = chip()
    c.sfx(name)
    const one = ac.nodes.length
    assert.ok(one > 0, name)
    for (let f = 0; f < 5; f++) {
      ac.currentTime = f / 60
      c.sfx(name)
    }
    assert.equal(ac.nodes.length, one, name)
  }
  const { ac, c } = chip()
  for (let i = 0; i < 30; i++) c.sfx('guardbreak', { gap: 0 })
  const full = ac.nodes.length
  c.sfx('loaded')
  assert.equal(ac.nodes.length, full)
  c.sfx('sent', { pitch: 1.12 })
  assert.ok(ac.nodes.length > full)
})

test('a crowd swinging and falling is a few whooshes and thuds: one a frame, then a gap', () => {
  const count = (name, o) => {
    const { ac, c } = chip()
    let n = 0
    // nine ghosts at once on every frame for half a second
    for (let f = 0; f < 30; f++) {
      ac.currentTime = f / 60
      for (let i = 0; i < 9; i++) {
        const was = ac.nodes.length
        c.sfx(name, o)
        n += Number(ac.nodes.length > was)
      }
    }
    return n
  }
  assert.ok(count('foeswing') <= 5, String(count('foeswing')))
  assert.ok(count('thud', { pitch: 0.7 }) <= 7, String(count('thud')))
  assert.ok(count('tell') <= 9 && count('die') <= 11)
  // a ghost's swing gives way to her knock, and is dropped before any of her own sounds
  const { c } = chip()
  c.sfx('foeswing')
  assert.ok(!c.cueBus.gain.cut)
  c.sfx('knuckle')
  assert.equal(c.cueBus.gain.cut, 1)
})

test('her knock dips the enemy cues for a moment and nothing else', () => {
  const { c } = chip()
  c.sfx('howl', { dur: 0.5 })
  assert.ok(!c.cueBus.gain.cut)
  c.sfx('hit')
  assert.equal(c.cueBus.gain.cut, 1)
  assert.ok(!c.fxBus.gain.cut && !c.mus.gain.cut)
  c.sfx('coin')
  assert.equal(c.cueBus.gain.cut, 1)
})

test('every sound the sim and the scenes ask for is in the table', () => {
  const asked = new Set()
  for (const dir of ['src/sim', 'src/scenes', 'src']) {
    const base = new URL('../' + dir + '/', import.meta.url)
    for (const f of fs.readdirSync(base)) {
      if (!f.endsWith('.js')) continue
      const src = fs.readFileSync(new URL(f, base), 'utf8')
      for (const m of src.matchAll(/\bsfx\(([^()\n]*)/g))
        for (const q of m[1].split(',')[0].matchAll(/(===\s*)?'(\w+)'/g)) if (!q[1]) asked.add(q[2])
    }
  }
  assert.ok(asked.size > 60, String(asked.size))
  const missing = [...asked].filter((n) => !SFX[n])
  assert.deepEqual(missing, [])
})

// ---- the sim fires them ----
const idle = blankFrame()
const arena = (type, dx, stage = 3, extra = []) => {
  const run = new Run({ seed: 5 })
  run.stage = stage
  const w = new World(run, { kind: 'fight', stage, seed: 7, waves: [{ list: [] }] })
  w.enemies = []
  const p = w.player
  p.inv = 0
  const add = (t, ox, oy = 0) => {
    const o = spawnEnemy(w, t, p.x + ox, p.y + oy)
    o.st = 'move'
    o.cd = 0
    w.enemies.push(o)
    return o
  }
  const e = add(type, dx)
  for (const [t, ox, oy] of extra) add(t, ox, oy).cd = 9
  return { w, e, p }
}
// the cues of n frames, in order, with the enemy's state when each was asked for
const cues = (w, e, n) => {
  const out = []
  for (let i = 0; i < n; i++) {
    w.sounds.length = 0
    w.step(idle)
    for (const [name, o] of w.sounds) out.push({ name, o, st: e.st, kind: e.kind, f: i })
  }
  return out
}
const names = (list) => list.map((c) => c.name)

test('BIG MASK: the wind-up sounds for the length of its tell, the slam on the frame it comes down', () => {
  const { w, e } = arena('bigmask', 36, 0)
  const got = cues(w, e, 110)
  const up = got.find((c) => c.name === 'windup'),
    down = got.find((c) => c.name === 'slam')
  assert.ok(up && down, names(got).join(' '))
  assert.ok(Math.abs(up.o.dur - e.tell) < 1e-9 && up.o.dur > 0.5)
  assert.ok(Math.abs((down.f - up.f) / 60 - up.o.dur) < 0.05, 'the slam lands as the wind-up ends')
  assert.equal(names(got).filter((n) => n === 'slam').length, 1)
  // the plain mask it is a variant of has neither
  const plain = arena('talgwi', 30, 0)
  const pg = names(cues(plain.w, plain.e, 110))
  assert.ok(!pg.includes('windup') && !pg.includes('slam'))
})

test('RED MASK: the guard clanks as it answers, the shove has its own sound, the fourth block is the break', () => {
  const { w, e } = arena('redmask', 30, 2)
  e.cd = 9
  e.dir = -1
  w.hit(e, { dmg: 20, kind: 'bat' })
  const got = names(cues(w, e, 40))
  assert.ok(got.includes('clank') && got.includes('shove'), got.join(' '))
  assert.ok(got.indexOf('clank') < got.indexOf('shove'))
  // sim side of the guard break: its last 'clank', then 'guardbreak', one after the other
  const b = arena('redmask', 30, 2)
  b.e.cd = 9
  b.e.dir = -1
  b.w.sounds.length = 0
  for (let i = 0; i < 4; i++) b.w.hit(b.e, { dmg: 5, kind: 'bat' })
  const s = b.w.sounds.map((x) => x[0])
  assert.ok(b.e.guardBroken)
  assert.equal(s[s.lastIndexOf('guardbreak') - 1], 'clank', s.join(' '))
})

test('AXE CHAIN: the whirl rises for the whole wind-up and the hit sounds when the ring fires', () => {
  const { w, e } = arena('axechain', 40)
  const got = cues(w, e, 80)
  const whirl = got.find((c) => c.name === 'whirl'),
    hit = got.find((c) => c.name === 'chainhit')
  assert.ok(whirl && hit, names(got).join(' '))
  assert.ok(Math.abs(whirl.o.dur - e.tell) < 1e-9)
  // the ring's own thud fires as the wind-up ends; the chain's hit follows within a hit stop
  const thud = got.find((c) => c.name === 'stomp')
  assert.ok(thud && Math.abs((thud.f - whirl.f) / 60 - whirl.o.dur) < 0.05)
  // (the ring knocks her down here, which holds the street 7 frames)
  assert.ok(hit.f >= thud.f && hit.f - thud.f <= 8)
})

test('RAZOR FAN: one cut for each of her two dashes, the second marked as the second', () => {
  const { w, e } = arena('razorfan', 100)
  const got = cues(w, e, 90).filter((c) => c.name === 'cut')
  assert.deepEqual(
    got.map((c) => c.o.n),
    [0, 1]
  )
  assert.ok(got[1].f - got[0].f > 20, 'a beat apart, so the chip plays both')
})

test('SHADE FOX: smoke for the wind-up, the blink as she moves, the cut after it; not the dodge sound', () => {
  const { w, e } = arena('shadefox', 80)
  e.nextBlink = 0
  const got = names(cues(w, e, 120))
  const i = ['smoke', 'blink', 'foxcut'].map((n) => got.indexOf(n))
  assert.ok(i[0] >= 0 && i[0] < i[1] && i[1] < i[2], got.join(' '))
  assert.ok(!got.includes('dodge'))
})

test('PACK LEADER: the howl starts with the wind-up and the haste lands with the HOWL; no boss roar', () => {
  const { w, e } = arena('packleader', 40, 5, [['wolf', 100, 6]])
  e.nextHowl = 0
  const got = cues(w, e, 90)
  const howl = got.find((c) => c.name === 'howl'),
    haste = got.find((c) => c.name === 'haste')
  assert.ok(howl && haste && haste.f > howl.f, names(got).join(' '))
  assert.ok(Math.abs((haste.f - howl.f) / 60 - howl.o.dur) < 0.05)
  assert.ok(w.enemies[1].howled > 0)
  assert.ok(!names(got).includes('roar'))
})

test('MID BOSS has its own entrance; a BOUNTY keeps the alarm', () => {
  const { w, p } = arena('talgwi', 200, 3)
  w.sounds.length = 0
  const m = w.spawn({ type: 'baengnang', elite: true, bounty: true, mid: true, side: 'R', y: p.y })
  assert.ok(m.mid)
  assert.deepEqual(
    w.sounds.map((s) => s[0]).filter((n) => n === 'midboss' || n === 'warn'),
    ['midboss']
  )
  w.sounds.length = 0
  w.spawn({ type: 'talgwi', elite: true, bounty: true, side: 'R', y: p.y })
  assert.deepEqual(
    w.sounds.map((s) => s[0]).filter((n) => n === 'midboss' || n === 'warn'),
    ['warn']
  )
})

test('all six streets have a 64 bar loop and an individual 32 bar boss score', () => {
  const { c, ac } = chip()
  const voices = new Set()
  for (const [i, st] of STAGES.entries()) {
    for (const [name, bars] of [
      [st.music, 64],
      ['showdown' + i, 32],
    ]) {
      const track = TRACKS[name]
      voices.add(track.ch.lead)
      assert.match(track.ch.drum, /^[khsoct. ]+$/)
      for (const voice of ['lead', 'harm', 'bass']) {
        for (const tok of track.ch[voice].split(/\s+/)) {
          const [note] = tok.split(':')
          if (note !== 'r') assert.ok(freq(note) > 20 && freq(note) < 2000, name + ' ' + tok)
        }
      }
      c.play(name)
      const lines = c.track.c.compiled
      for (const [voice, line] of Object.entries(lines)) {
        assert.equal(line.total ?? line.length, 16 * bars, name + ' ' + voice)
      }
      const step = c.track.dt
      for (let j = 0; j < bars * 16; j++) c.playStep(c.track, j, j * step)
      assert.ok(
        ac.nodes.every((n) => Object.values(n).every((p) => !(p instanceof Param && p.bad))),
        name
      )
      ac.nodes.length = 0
    }
  }
  assert.equal(voices.size, 12)
})

test('all twelve turns change drums on a beat and keep the same live score', () => {
  const { c, ac } = chip()
  assert.deepEqual(Object.keys(ARRANGEMENTS).sort(), Object.keys(ACTS).sort())
  const fingerprints = new Set()
  c.play('neon')
  const t = c.track
  for (const [passage, part] of Object.entries(ARRANGEMENTS)) {
    assert.equal(part.strokes.length, 4)
    for (const line of [...part.strokes, part.answer]) assert.match(line, /^[Dgtrbpwmks.]{3,4}$/)
    fingerprints.add(part.strokes.join('/'))
    t.step = 37
    c.play('neon', { passage })
    assert.equal(c.track, t)
    assert.equal(t.step, 37)
    c.playStep(t, 37, 37 * t.dt)
    assert.equal(t.part, undefined)
    for (let i = 40; i < 104; i++) c.playStep(t, i, t.dt * i)
    assert.equal(t.part, part)
    assert.ok(
      ac.nodes.every((n) => Object.values(n).every((p) => !(p instanceof Param && p.bad))),
      passage
    )
    ac.nodes.length = 0
    c.play('neon')
    c.playStep(t, 104, 104 * t.dt)
    assert.equal(t.part, undefined)
  }
  assert.equal(fingerprints.size, 12)
})
