// A tiny 4-voice chip: two pulse leads, a triangle bass, a noise drum. Everything is synthesized.
import { ARRANGEMENTS, playRoadBeat } from './road-music.js'
import { TRACKS } from '../data/music.js'

const NOTE = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
}
export const freq = (name) => {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name)
  if (!m) return 0
  return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12)
}

// "A4:2 C5:2 r:4" -> [{f, len}] ; len in 16th steps. "A4" alone = 1 step.
function parseLine(src) {
  const out = []
  for (const tok of src.trim().split(/\s+/)) {
    if (!tok || tok === '|') continue
    const [n, l] = tok.split(':')
    out.push({ f: n === 'r' ? 0 : freq(n), len: l ? +l : 1 })
  }
  return out
}
// drums: one char per 16th. k kick, s snare, h hat, o open hat, c crash, t tom, . rest
function parseDrums(src) {
  return src.replace(/[\s|]/g, '').split('')
}
function compile(track) {
  const ch = {}
  let steps = 0
  for (const [name, parts] of Object.entries(track.ch)) {
    const src = Array.isArray(parts) ? parts.join(' ') : parts
    if (name === 'drum') {
      const d = parseDrums(src)
      ch.drum = d
      steps = Math.max(steps, d.length)
    } else {
      const notes = parseLine(src)
      let t = 0
      const ev = []
      for (const n of notes) {
        if (n.f) ev[t] = { f: n.f, len: n.len }
        t += n.len
      }
      ch[name] = { ev, total: t }
      steps = Math.max(steps, t)
    }
  }
  return { ...track, compiled: ch, steps }
}

export class Chip {
  constructor() {
    this.ac = null
    this.music = 7
    this.sfxVol = 8
    this.track = null
    this.muted = false
  }
  ensure() {
    if (this.ac) {
      // Offline rendering starts explicitly, after all notes are scheduled.
      if (this.ac.state === 'suspended' && !this.ac.startRendering) this.ac.resume()
      return true
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!AC) return false
    this.attach(new AC())
    this.timer = setInterval(() => this.schedule(), 25)
    return true
  }
  // The voices on a context: the live one, or an OfflineAudioContext that renders a sound to a
  // buffer (tests/audio.test.mjs and the level check; no clock is started for those).
  attach(ac) {
    this.ac = ac
    this.live = []
    this.master = ac.createGain()
    this.master.gain.value = 0.9
    const comp = ac.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    this.master.connect(comp)
    // The compressor is slow to a transient, so a crack on top of a full room went over 1.0 for a
    // few samples. A soft ceiling after it: untouched below 0.8, bent into 1.0 above.
    const lim = ac.createWaveShaper()
    const curve = new Float32Array(2049)
    for (let i = 0; i < 2049; i++) {
      const x = (i - 1024) / 512,
        a = Math.abs(x)
      curve[i] = Math.sign(x) * (a <= 0.8 ? a : 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2))
    }
    lim.curve = curve
    // a shaper reads its curve over -1..1: halve the signal so the curve's -2..2 is what it sees
    const half = ac.createGain()
    half.gain.value = 0.5
    comp.connect(half)
    half.connect(lim)
    lim.connect(ac.destination)
    this.mus = ac.createGain()
    this.fxBus = ac.createGain()
    // a HOME RUN leans on the band for a moment (below); its own gain, clear of the volume setting
    this.dip = ac.createGain()
    this.mus.connect(this.dip)
    this.dip.connect(this.master)
    this.fxBus.connect(this.master)
    // the enemies' long cues go through their own gain, which dips under each of her knocks
    this.cueBus = ac.createGain()
    this.cueBus.connect(this.fxBus)
    this.setVolumes(this.music, this.sfxVol)
    // pulse waves
    this.waves = {}
    for (const d of [0.125, 0.25, 0.5]) {
      const n = 40,
        re = new Float32Array(n),
        im = new Float32Array(n)
      for (let i = 1; i < n; i++) {
        re[i] = Math.sin(2 * Math.PI * i * d) / (Math.PI * i)
        im[i] = (1 - Math.cos(2 * Math.PI * i * d)) / (Math.PI * i)
      }
      this.waves[d] = ac.createPeriodicWave(re, im)
    }
    const len = ac.sampleRate
    this.noiseBuf = ac.createBuffer(1, len, ac.sampleRate)
    const data = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    // short periodic "metal" noise
    this.metalBuf = ac.createBuffer(1, 2048, ac.sampleRate)
    const md = this.metalBuf.getChannelData(0)
    let r = 1
    for (let i = 0; i < 2048; i++) {
      r = (r * 1103515245 + 12345) & 0x7fffffff
      md[i] = i % 93 < 46 ? (r % 2 ? 1 : -1) : 0
    }
    return this
  }
  setVolumes(music, sfx) {
    this.music = music
    this.sfxVol = sfx
    if (!this.ac) return
    this.mus.gain.value = (music / 10) ** 1.6 * 0.42
    this.fxBus.gain.value = (sfx / 10) ** 1.6 * 0.75
  }
  // ---------- voices ----------
  tone(dest, t, f, dur, vol, o = {}) {
    const ac = this.ac
    const osc = ac.createOscillator()
    if (o.type === 'tri') osc.type = 'triangle'
    else if (o.type === 'saw') osc.type = 'sawtooth'
    else if (o.type === 'sine') osc.type = 'sine'
    else osc.setPeriodicWave(this.waves[o.duty || 0.5])
    osc.frequency.setValueAtTime(f, t)
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur)
    // a pitch line through several points: [seconds in, Hz]
    if (o.bend) for (const [at, hz] of o.bend) osc.frequency.exponentialRampToValueAtTime(hz, t + at)
    if (dest !== this.mus) this.live.push(t + dur)
    if (o.vib) {
      const lfo = ac.createOscillator(),
        lg = ac.createGain()
      lfo.frequency.value = o.vib
      lg.gain.value = f * 0.012
      lfo.connect(lg)
      lg.connect(osc.frequency)
      lfo.start(t + Math.min(0.12, dur * 0.4))
      lfo.stop(t + dur + 0.05)
    }
    const g = ac.createGain()
    const a = o.attack ?? 0.004,
      rel = o.release ?? 0.04
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + a)
    if (o.decay) g.gain.setTargetAtTime(vol * (o.sustain ?? 0.5), t + a, o.decay)
    g.gain.setValueAtTime(o.decay ? vol * (o.sustain ?? 0.5) : vol, Math.max(t + a, t + dur - rel))
    g.gain.linearRampToValueAtTime(0, t + dur)
    osc.connect(g)
    g.connect(dest)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }
  noise(dest, t, dur, vol, o = {}) {
    const ac = this.ac
    const src = ac.createBufferSource()
    src.buffer = o.metal ? this.metalBuf : this.noiseBuf
    // looped: the buffer is one second and starts anywhere in its first half, so a long gust or
    // roar used to run out early
    src.loop = true
    if (dest !== this.mus) this.live.push(t + dur)
    if (o.rate) src.playbackRate.value = o.rate
    const filt = ac.createBiquadFilter()
    filt.type = o.filter || 'lowpass'
    filt.frequency.setValueAtTime(o.f || 6000, t)
    if (o.fTo) filt.frequency.exponentialRampToValueAtTime(o.fTo, t + dur)
    filt.Q.value = o.q || 1
    const g = ac.createGain()
    if (o.swell) {
      // a whoosh that grows: up to full at this share of its length, then gone
      g.gain.setValueAtTime(0.001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + dur * o.swell)
    } else g.gain.setValueAtTime(vol, t)
    if (o.hold) {
      // a crowd: stays up to this share of its length, then falls in a straight line
      g.gain.setValueAtTime(vol, t + dur * o.hold)
      g.gain.linearRampToValueAtTime(0.001, t + dur)
    } else g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(filt)
    filt.connect(g)
    g.connect(dest)
    src.start(t, o.metal ? 0 : Math.random() * 0.5)
    src.stop(t + dur + 0.02)
  }
  // ---------- music ----------
  play(name, { loop = true, passage = null } = {}) {
    if (!this.ensure()) {
      this.pending = name
      return
    }
    if (this.track && this.track.name === name && this.track.loop) {
      this.track.passage = passage
      return
    }
    const def = TRACKS[name]
    if (!def) return this.stop()
    if (!def._c) def._c = compile(def)
    const c = def._c
    this.track = {
      name,
      c,
      loop: def.loop ?? loop,
      passage,
      step: 0,
      time: this.ac.currentTime + 0.06,
      dt: 60 / c.bpm / 4,
    }
  }
  stop() {
    this.track = null
  }
  schedule() {
    const tr = this.track
    if (!tr || !this.ac) return
    const ahead = this.ac.currentTime + 0.14
    while (tr.time < ahead) {
      this.playStep(tr, tr.step, tr.time)
      tr.step++
      tr.time += tr.dt
      if (tr.step >= tr.c.steps) {
        if (!tr.loop) {
          this.track = null
          return
        }
        tr.step = tr.c.loopFrom || 0
      }
    }
  }
  playStep(tr, s, t) {
    const c = tr.c.compiled,
      dt = tr.dt,
      inst = tr.c.inst || {}
    const dest = this.mus
    // Swap only at the next beat. Never reset or retroactively cut off
    // the last syllable when the player changes direction mid-phrase.
    if (s % 4 === 0) tr.part = ARRANGEMENTS[tr.passage]
    const part = tr.part
    const pluck = part ? part.pluck : inst.pluck
    for (const name of ['lead', 'harm', 'bass', 'arp']) {
      const line = c[name]
      if (!line) continue
      const e = line.ev[s % line.total]
      if (!e) continue
      const dur = e.len * dt
      if (name === 'bass') this.tone(dest, t, e.f, dur * 0.92, 0.5, { type: 'tri', release: 0.02 })
      else if (name === 'lead')
        this.tone(dest, t, e.f, dur * (pluck ? 0.88 : (inst.gate ?? 0.94)), pluck ? 0.27 : 0.2, {
          duty: part?.duty || inst.lead || 0.25,
          decay: pluck ? 0.068 : 0.25,
          sustain: pluck ? 0.19 : 0.7,
          release: inst.gate ? 0.012 : 0.04,
          vib: dur > 0.3 ? 5.5 : 0,
        })
      else if (name === 'harm')
        this.tone(dest, t, e.f, dur * 0.9, part ? 0.076 : 0.11, {
          duty: inst.harm || 0.125,
          decay: 0.2,
          sustain: 0.6,
        })
      else if (name === 'arp') {
        // quick 3-note chord arpeggio from the root
        const iv = inst.arpIv || [0, 3, 7]
        const n = Math.max(1, Math.round(dur / (dt / 2)))
        for (let i = 0; i < n; i++)
          this.tone(dest, t + (i * dt) / 2, e.f * Math.pow(2, iv[i % iv.length] / 12), dt / 2, 0.07, {
            duty: 0.5,
            release: 0.01,
          })
      }
    }
    if (part) {
      if (s % 4 === 0) playRoadBeat(this, part, s, t, dt)
    } else if (c.drum) {
      const d = c.drum[s % c.drum.length]
      if (d === 'k') {
        this.tone(dest, t, 150, 0.12, 0.55, { type: 'sine', slide: 42, release: 0.04 })
        this.noise(dest, t, 0.03, 0.15, { f: 1200 })
      } else if (d === 's') {
        this.noise(dest, t, 0.13, 0.32, { f: 4200, filter: 'bandpass', q: 0.7 })
        this.tone(dest, t, 220, 0.06, 0.18, { type: 'tri', slide: 120 })
      } else if (d === 'h') this.noise(dest, t, 0.03, 0.09, { f: 8000, filter: 'highpass' })
      else if (d === 'o') this.noise(dest, t, 0.12, 0.08, { f: 7000, filter: 'highpass' })
      else if (d === 'c') this.noise(dest, t, 0.6, 0.16, { f: 5000, filter: 'highpass' })
      else if (d === 't') this.tone(dest, t, 180, 0.14, 0.4, { type: 'tri', slide: 70 })
    }
  }
  // ---------- sound effects ----------
  sfx(name, o = {}) {
    if (!this.ac || this.muted) return
    const now = this.ac.currentTime
    const fn = SFX[name]
    if (!fn) return
    // keep the same sound from stacking up within one frame; the long enemy cues wait longer, so
    // two PACK LEADERs or three AXE CHAINs winding up together are one howl, one whirl
    this.last = this.last || {}
    if (this.last[name] != null && now - this.last[name] < (o.gap ?? GAP[name] ?? 0.03)) return
    // a voice limit: past it only the slugger's own sounds still start
    this.live = this.live.filter((end) => end > now)
    if (this.live.length >= VOICES && !OWN.has(name)) return
    this.last[name] = now
    if (KNOCK.has(name)) {
      // her bat on a body: whatever the room is winding up steps back for a moment
      const g = this.cueBus.gain,
        at = now + (o.delay || 0)
      g.cancelScheduledValues(at)
      g.setValueAtTime(0.5, at)
      g.linearRampToValueAtTime(1, at + 0.2)
    }
    if (name === 'homerun') {
      // 6 dB off the band for 0.4 s: the crack and the park have it
      const g = this.dip.gain,
        at = now + (o.delay || 0)
      g.cancelScheduledValues(at)
      g.setValueAtTime(0.5, at)
      g.setValueAtTime(0.5, at + 0.3)
      g.linearRampToValueAtTime(1, at + 0.4)
    }
    fn(this, now + (o.delay || 0), o, CUE.has(name) ? this.cueBus : this.fxBus)
  }
}

// seconds before the same cue may start again (default 0.03)
const GAP = {
  howl: 0.9,
  whirl: 0.45,
  windup: 0.3,
  smoke: 0.25,
  haste: 0.3,
  midboss: 1,
  middown: 1,
  slam: 0.08,
  chainhit: 0.08,
  cut: 0.06,
  foxcut: 0.06,
  blink: 0.06,
  clank: 0.05,
  pitchwind: 0.3,
  pitch: 0.3,
  // a crowd swinging or falling together is a few swings and thuds, not a rattle
  tell: 0.06,
  foeswing: 0.1,
  thud: 0.07,
  die: 0.05,
  blast: 0.08,
  // one bomb lighting five is one chime
  loaded: 0.12,
  ash: 0.12,
}
// oscillators and noise sources sounding at once on the effects bus
export const VOICES = 40
// never dropped for want of a voice: what the slugger's own bat and body do
const OWN = new Set(
  'swing bigswing knuckle knock lift skyhit hook turnhit cutback janggu heft rushhit volley liner bounce accent pile sweep surge comet doublecut hit crack heavy crit homerun sweetcrack sweetspot reflect just dodge hurt ready threadBell threadBat goldCrown'.split(
    ' '
  )
)
// the enemies' wind-ups and moves (the cue bus), and the knocks they make room for
const CUE = new Set(
  'windup brassTell kkwaeng rollpot slam clank shove whirl chainhit cut smoke blink reaperblink foxcut howl haste ironclaw'.split(
    ' '
  )
)
for (const n of ['beaten', 'counter', 'bossdown', 'blast', 'sent']) OWN.add(n)
CUE.add('foeswing')
const KNOCK = new Set(
  'knuckle knock lift skyhit hook turnhit cutback janggu heft rushhit volley liner bounce accent pile sweep comet doublecut hit crack heavy homerun sweetcrack sweetspot sent'.split(
    ' '
  )
)

export const SFX = {
  janggu(c, t, o, d) {
    // Two drumheads, dry treble followed by a short, low answering note.
    c.noise(d, t, 0.044, 0.36, { filter: 'bandpass', f: 1740, fTo: 970, q: 1.9 })
    c.tone(d, t, 382, 0.08, 0.43, { type: 'sine', slide: 290 })
    c.tone(d, t + 0.066, 177, 0.154, 0.49, { type: 'sine', slide: 115 })
    c.noise(d, t + 0.066, 0.052, 0.22, { filter: 'bandpass', f: 2460, fTo: 920 })
  },
  heft(c, t, o, d) {
    c.noise(d, t, 0.144, 0.55, { filter: 'bandpass', f: 1420, fTo: 105, q: 1 })
    c.tone(d, t, 187, 0.184, 0.6, { type: 'sine', slide: 44 })
    c.tone(d, t + 0.017, 70, 0.23, 0.32, { type: 'tri', slide: 38 })
    c.noise(d, t + 0.055, 0.092, 0.19, { filter: 'highpass', f: 3480, fTo: 1970 })
  },
  twine(c, t, o, d) {
    c.noise(d, t, 0.074, 0.38, { filter: 'bandpass', f: 900, fTo: 3050 })
    c.tone(d, t, 493, 0.076, 0.33, { type: 'tri', slide: 168 })
  },
  rollpot(c, t, o, d) {
    for (let i = 0; i < 3; i++) {
      c.noise(d, t + 0.09 * i, 0.066, 0.21, { f: 660, fTo: 165 })
      c.tone(d, t + 0.09 * i, 175 - i * 12, 0.088, 0.32, { type: 'sine', slide: 110 })
    }
  },
  shatterPot(c, t, o, d) {
    c.noise(d, t, 0.13, 0.47, { f: 2800, fTo: 730 })
    for (let i = 0; i < 5; i++)
      c.tone(d, t + i * 0.027, 1250 / (1 + 0.7 * i), 0.088, 0.23, { type: 'tri', slide: 310 })
  },
  brassTell(c, t, o, d) {
    for (let i = 0; i < 2; i++)
      c.tone(d, t + (o.dur || 0.76) * 0.47 * i, 1175 + i * 297, 0.12, 0.22, { type: 'tri' })
  },
  runaway(c, t, o, d) {
    c.noise(d, t, 0.086, 0.54, { f: 3100, fTo: 410 })
    for (const beat of [0, 0.18, 0.32, 0.43, 0.51, 0.57]) {
      c.tone(d, t + beat, 170 + beat * 92, 0.075, 0.28, { type: 'tri', slide: 54 })
      c.noise(d, t + beat + 0.026, 0.037, 0.14, { f: 1950 })
    }
  },
  bleachers(c, t, o, d) {
    for (const [i, n] of [523, 659, 784, 1047].entries())
      c.tone(d, t + 0.071 * i, n, i === 3 ? 0.29 : 0.09, 0.18, { duty: 0.25, slide: n + 3 })
    c.noise(d, t + 0.08, 0.65, 0.22, { filter: 'bandpass', f: 630, fTo: 1760 })
  },
  departure(c, t, o, d) {
    for (const [i, n] of [987, 739].entries()) c.tone(d, t + i * 0.146, n, 0.24, 0.26, { type: 'sine' })
    c.noise(d, t + 0.18, 0.41, 0.31, { filter: 'bandpass', f: 3150, fTo: 510 })
    c.tone(d, t + 0.49, 170, 0.08, 0.4, { type: 'tri', slide: 47 })
  },
  splash(c, t, o, d) {
    c.noise(d, t, 0.41, 0.46, { filter: 'bandpass', f: 4900, fTo: 605 })
    for (let i = 0; i < 6; i++)
      c.tone(d, t + i * 0.038, 185 + i * 45, 0.086, 0.15, { type: 'sine', slide: 716 + i * 49 })
  },
  shatter(c, t, o, d) {
    c.tone(d, t, 171, 0.21, 0.42, { type: 'sine', slide: 49 })
    c.noise(d, t, 0.15, 0.54, { f: 2300, fTo: 110 })
    for (const [i, n] of [260, 508, 1072, 1643].entries())
      c.tone(d, t + i * 0.023, n, 0.43 - i * 0.035, 0.16, { type: 'sine', slide: n * 0.92 })
  },
  rockfall(c, t, o, d) {
    c.noise(d, t, 0.47, 0.4, { f: 810, fTo: 70 })
    for (const [i, n] of [98, 163, 175, 115, 187, 147].entries())
      c.tone(d, t + [0, 0.06, 0.13, 0.21, 0.33, 0.44][i], n, 0.12, 0.26, { type: 'tri', slide: 42 })
  },
  scatter(c, t, o, d) {
    // A small pitched tail after the bat. It should not mask the next tell.
    const mat = o?.material
    const start = t + 0.038
    if (mat === 'iron' || mat === 'pot') {
      const base = mat === 'iron' ? 1730 : 890
      for (const [i, n] of [1, 1.53, 1.92].entries())
        c.tone(d, start + i * 0.018, base * n, 0.12 - i * 0.023, 0.096, {
          type: 'sine',
          slide: base * n * 0.96,
        })
    } else if (mat === 'water') {
      for (let i = 0; i < 3; i++)
        c.tone(d, start + 0.024 * i, 290 + 80 * i, 0.063, 0.12, { type: 'sine', slide: 820 + 110 * i })
      c.noise(d, start, 0.108, 0.18, { filter: 'bandpass', f: 3400, fTo: 550 })
    } else if (mat === 'straw') {
      c.noise(d, start, 0.088, 0.25, { filter: 'highpass', f: 4250, fTo: 2000 })
    } else {
      c.tone(d, start, 884, 0.047, 0.16, { type: 'tri', slide: 387 })
      c.noise(d, start + 0.044, 0.027, 0.18, { filter: 'highpass', f: 2600 })
    }
  },
  kkwaeng(c, t, o, d) {
    c.noise(d, t, 0.13, 0.41, { filter: 'highpass', f: 3000 })
    for (const [i, n] of [640, 987, 1515, 2274].entries())
      c.tone(d, t + i * 0.002, n, 0.51 - i * 0.06, 0.16, { type: 'sine', slide: n * 0.993 })
  },
  // The bat through the air. It swells into the hit two frames later and stays under it: a miss
  // is heard as a miss, over the band.
  swing(c, t, o, d) {
    c.noise(d, t, 0.11, 0.62, { filter: 'bandpass', f: 800, fTo: 2600, q: 0.8, swell: 0.3 })
  },
  bigswing(c, t, o, d) {
    c.noise(d, t, 0.19, 0.66, { filter: 'bandpass', f: 420, fTo: 3000, q: 0.8, swell: 0.4 })
    c.noise(d, t, 0.16, 0.3, { f: 520, fTo: 180, swell: 0.4 })
  },
  // A ghost's swing falls where hers rises, and is a shade quieter. It starts over the tune (STAGE 3's
  // sits at 700-1000 Hz) and passes down through it. o.big, a boss's or a bounty's, is wider
  foeswing(c, t, o, d) {
    const p = o.pitch || 1
    if (o.big) c.noise(d, t, 0.15 / p, 0.4, { f: 520 * p, fTo: 170, swell: 0.4 })
    c.noise(d, t, 0.13 / p, o.big ? 0.85 : 0.7, {
      filter: 'bandpass',
      f: 1500 * p,
      fTo: 520 * p,
      q: 1.1,
      swell: 0.35,
    })
  },
  hit(c, t, o, d) {
    // a hard knock: wood click on top, a short body thump under it
    const p = o.pitch || 1
    c.noise(d, t, 0.018, 0.55, { filter: 'highpass', f: 3200 })
    c.tone(d, t, 820 * p, 0.045, 0.3, { type: 'tri', slide: 520 * p })
    c.noise(d, t, 0.07, 0.42, { f: 2600 * p, fTo: 420 })
    c.tone(d, t, 210 * p, 0.08, 0.3, { duty: 0.5, slide: 70 })
    c.tone(d, t, 150, 0.07, 0.35, { type: 'sine', slide: 50 })
  },
  // Each part of the string has its own material and pitch envelope.
  // Keep the first two short enough for the next hit to come through.
  knuckle(c, t, o, d) {
    const p = o.pitch ?? 1
    c.noise(d, t, 0.036, 0.48, { f: 3300 * p, fTo: 520 })
    c.tone(d, t, 260 * p, 0.068, 0.48, { type: 'tri', slide: 65 })
    c.tone(d, t + 0.007, 125, 0.061, 0.29, { type: 'sine', slide: 53 })
  },
  knock(c, t, o, d) {
    const p = o.pitch ?? 1
    c.noise(d, t, 0.03, 0.49, { filter: 'highpass', f: 1860 })
    c.tone(d, t, 1040 * p, 0.059, 0.3, { type: 'tri', slide: 590 * p })
    c.tone(d, t + 0.011, 336 * p, 0.057, 0.27, { duty: 0.25, slide: 95 })
    c.tone(d, t, 160, 0.097, 0.52, { type: 'sine', slide: 57 })
  },
  lift(c, t, o, d) {
    c.noise(d, t, 0.092, 0.6, { filter: 'bandpass', f: 920, fTo: 4100, q: 1.1 })
    c.tone(d, t, 198, 0.106, 0.48, { type: 'sine', slide: 58 })
    c.tone(d, t + 0.009, 444, 0.13, 0.25, { type: 'tri', slide: 1590 })
    c.tone(d, t + 0.043, 712, 0.1, 0.14, { duty: 0.125, slide: 2020 })
  },
  skyhit(c, t, o, d) {
    c.noise(d, t, 0.05, 0.58, { filter: 'highpass', f: 2300 })
    c.tone(d, t, 1396, 0.094, 0.23, { type: 'tri', slide: 1100 })
    c.tone(d, t + 0.014, 2093, 0.1, 0.19, { type: 'sine', slide: 1930 })
    c.tone(d, t, 230, 0.083, 0.4, { type: 'tri', slide: 82 })
  },
  pile(c, t, o, d) {
    c.noise(d, t, 0.091, 0.58, { f: 3100, fTo: 250 })
    c.tone(d, t, 579, 0.055, 0.32, { duty: 0.125, slide: 112 })
    c.tone(d, t, 180, 0.17, 0.55, { type: 'sine', slide: 41 })
    c.noise(d, t + 0.071, 0.082, 0.24, { filter: 'highpass', f: 3200 })
  },
  hook(c, t, o, d) {
    c.noise(d, t, 0.14, 0.45, { filter: 'bandpass', f: 3200, fTo: 630, q: 1.75 })
    c.tone(d, t + 0.016, 192, 0.1, 0.43, { type: 'tri', slide: 58 })
  },
  turnhit(c, t, o, d) {
    c.noise(d, t, 0.062, 0.4, { filter: 'bandpass', f: 480, fTo: 2700, q: 1.3 })
    c.tone(d, t, 161, 0.15, 0.49, { type: 'sine', slide: 50 })
    c.tone(d, t + 0.012, 686, 0.093, 0.27, { type: 'tri', slide: 1480 })
  },
  cutback(c, t, o, d) {
    c.noise(d, t, 0.099, 0.51, { filter: 'bandpass', f: 4600, fTo: 600, q: 1.5 })
    c.tone(d, t, 345, 0.07, 0.4, { type: 'tri', slide: 112 })
    c.tone(d, t + 0.03, 868, 0.096, 0.21, { type: 'sine', slide: 645 })
  },
  rushhit(c, t, o, d) {
    c.noise(d, t, 0.078, 0.57, { f: 1940, fTo: 330 })
    c.tone(d, t, 214, 0.14, 0.56, { type: 'sine', slide: 49 })
    c.tone(d, t + 0.017, 890, 0.045, 0.26, { duty: 0.25, slide: 180 })
  },
  volley(c, t, o, d) {
    c.tone(d, t, 1570, 0.085, 0.31, { type: 'tri', slide: 2070 })
    c.tone(d, t + 0.028, 2349, 0.094, 0.14, { type: 'sine', slide: 2600 })
    c.noise(d, t, 0.041, 0.52, { filter: 'highpass', f: 2300 })
    c.tone(d, t, 195, 0.079, 0.41, { type: 'tri', slide: 70 })
  },
  liner(c, t, o, d) {
    c.noise(d, t, 0.058, 0.58, { f: 4550, fTo: 720 })
    c.tone(d, t, 784, 0.14, 0.38, { type: 'tri', slide: 81 })
    c.tone(d, t + 0.012, 160, 0.16, 0.5, { type: 'sine', slide: 36 })
    c.noise(d, t + 0.032, 0.19, 0.22, { filter: 'bandpass', f: 2500, fTo: 340, q: 2 })
  },
  bounce(c, t, o, d) {
    c.tone(d, t, 148, 0.112, 0.43, { type: 'tri', slide: 544 })
    c.tone(d, t + 0.026, 587, 0.119, 0.26, { type: 'sine', slide: 1175 })
  },
  accent(c, t, o, d) {
    c.tone(d, t, 1047, 0.087, 0.23, { type: 'sine' })
    c.tone(d, t + 0.029, 1568, 0.102, 0.17, { type: 'tri' })
  },
  sweep(c, t, o, d) {
    c.noise(d, t, 0.165, 0.56, { filter: 'bandpass', f: 2510, fTo: 230, q: 1.4 })
    c.tone(d, t, 155, 0.091, 0.4, { type: 'tri', slide: 57 })
    c.tone(d, t + 0.034, 360, 0.106, 0.3, { type: 'sine', slide: 70 })
  },
  surge(c, t, o, d) {
    for (const [i, n] of [659, 988, 1318].entries())
      c.tone(d, t + i * 0.044, n, 0.155, 0.19, { duty: 0.125, slide: n * 1.026 })
    c.noise(d, t, 0.2, 0.18, { filter: 'bandpass', f: 390, fTo: 3100 })
  },
  comet(c, t, o, d) {
    c.tone(d, t, 170, 0.22, 0.48, { type: 'sine', slide: 33 })
    c.noise(d, t, 0.31, 0.41, { filter: 'bandpass', f: 840, fTo: 4110, q: 1.35 })
    c.tone(d, t + 0.035, 1690, 0.21, 0.22, { type: 'tri', slide: 280 })
    c.tone(d, t + 0.098, 887, 0.19, 0.16, { duty: 0.125, slide: 220 })
  },
  doublecut(c, t, o, d) {
    for (const [i, n] of [1760, 1320].entries()) {
      c.noise(d, t + i * 0.08, 0.125, 0.34, { filter: 'highpass', f: 2400 })
      c.tone(d, t + i * 0.08, n, 0.18, 0.23, { type: 'tri', slide: n * 0.39 })
    }
  },
  go(c, t, o, d) {
    // two bright beeps: the way is open
    c.tone(d, t, 1318, 0.09, 0.18, { duty: 0.25 })
    c.tone(d, t + 0.13, 1318, 0.09, 0.18, { duty: 0.25 })
    c.tone(d, t + 0.13, 1975, 0.12, 0.1, { duty: 0.125 })
  },
  crit(c, t, o, d) {
    c.tone(d, t + 0.02, 1760, 0.06, 0.16, { duty: 0.125, slide: 2400 })
    c.tone(d, t + 0.05, 2640, 0.08, 0.12, { duty: 0.125 })
  },
  heavy(c, t, o, d) {
    c.noise(d, t, 0.2, 0.7, { f: 2200, fTo: 200 })
    c.tone(d, t, 180, 0.16, 0.5, { duty: 0.25, slide: 45 })
    c.tone(d, t, 90, 0.2, 0.5, { type: 'sine', slide: 35 })
  },
  crack(c, t, o, d) {
    // the bat: a sharp wooden crack
    c.noise(d, t, 0.05, 0.8, { filter: 'highpass', f: 2200 })
    c.tone(d, t, 1250, 0.05, 0.3, { duty: 0.125, slide: 600 })
    c.noise(d, t + 0.01, 0.18, 0.5, { f: 3000, fTo: 300 })
    c.tone(d, t, 110, 0.18, 0.5, { type: 'sine', slide: 40 })
  },
  loaded(c, t, o, d) {
    // a charm lights a ghost (sim/loaded.js): something drawn tight, a rising note that stops short
    c.noise(d, t, 0.05, 0.4, { filter: 'bandpass', f: 1500, fTo: 4200, q: 1.6 })
    c.tone(d, t, 587, 0.08, 0.5, { type: 'tri', slide: 1175 })
    c.tone(d, t + 0.06, 1175, 0.12, 0.3, { type: 'tri', decay: 0.06, sustain: 0.3 })
    c.tone(d, t + 0.06, 1760, 0.08, 0.1, { duty: 0.125, decay: 0.04, sustain: 0.2 })
  },
  sent(c, t, o, d) {
    // the bat (or a body) meets it: the crack, and the note it was holding let go. Down a row of
    // them it climbs (o.pitch)
    const p = o.pitch || 1
    c.noise(d, t, 0.045, 0.95, { filter: 'highpass', f: 2300 })
    c.noise(d, t + 0.008, 0.2, 0.62, { f: 3200, fTo: 320 })
    c.tone(d, t, 122, 0.2, 0.65, { type: 'sine', slide: 40 })
    c.tone(d, t + 0.01, 1175 * p, 0.2, 0.34, { type: 'tri', slide: 1568 * p, decay: 0.1, sustain: 0.35 })
  },
  ash(c, t, o, d) {
    // nobody hit it: it comes apart, dry and quiet
    c.noise(d, t, 0.3, 0.5, { filter: 'bandpass', f: 2600, fTo: 700, q: 0.7 })
    c.tone(d, t, 392, 0.14, 0.22, { type: 'tri', slide: 196 })
  },
  counter(c, t, o, d) {
    // COUNTER: the crack is the hit's own; over it two notes struck like a gate bell, a fifth up
    for (const [at, hz, len] of [
      [0.03, 740, 0.07],
      [0.1, 1109, 0.24],
    ]) {
      c.tone(d, t + at, hz, len, 0.24, { duty: 0.25, decay: 0.09, sustain: 0.3 })
      c.tone(d, t + at, hz * 2, len, 0.1, { type: 'tri', decay: 0.06, sustain: 0.2 })
    }
    c.tone(d, t, 96, 0.18, 0.26, { type: 'sine', slide: 38 })
  },
  homerun(c, t, o, d) {
    // off the SWEET SPOT the crack is the clean one; the park answers under both
    SFX[o.sweet ? 'sweetcrack' : 'crack'](c, t, o, d)
    c.tone(d, t, 82, 0.34, 0.4, { type: 'sine', slide: 32 })
    // on its feet once the crack has rung (loudest from a quarter second to under a half), then
    // down again inside a second: under the next swing's crack, not over it
    const roar = { filter: 'bandpass', swell: 0.25, hold: 0.42 }
    c.noise(d, t + 0.04, 0.96, 0.82, { ...roar, f: 1050, fTo: 850, q: 0.6 })
    c.noise(d, t + 0.08, 0.84, 0.15, { ...roar, f: 420, q: 0.7 })
  },
  reflect(c, t, o, d) {
    c.tone(d, t, 1600, 0.12, 0.22, { duty: 0.125, slide: 2400 })
    c.noise(d, t, 0.05, 0.3, { filter: 'highpass', f: 3000 })
  },
  just(c, t, o, d) {
    ;[0, 7, 12, 19].forEach((s, i) =>
      c.tone(d, t + i * 0.03, 880 * Math.pow(2, s / 12), 0.16, 0.13, { duty: 0.125 })
    )
  },
  dodge(c, t, o, d) {
    c.noise(d, t, 0.16, 0.5, { filter: 'bandpass', f: 2300, fTo: 800, q: 0.9, swell: 0.25 })
  },
  jump(c, t, o, d) {
    c.tone(d, t, 220, 0.1, 0.15, { duty: 0.25, slide: 520 })
  },
  land(c, t, o, d) {
    // two feet on the floor
    c.noise(d, t, 0.05, 0.2, { f: 1100, fTo: 300 })
    c.tone(d, t, 110, 0.08, 0.13, { type: 'sine', slide: 45 })
    c.tone(d, t, 210, 0.035, 0.06, { type: 'tri', slide: 90 })
  },
  thud(c, t, o, d) {
    // a body on it: deeper and longer, slack at the end; a heavy one deeper still
    const p = o.pitch || 1
    c.noise(d, t, 0.1 / p, 0.36, { f: 900 * p, fTo: 140 })
    c.tone(d, t, 128 * p, 0.13 / p, 0.26, { type: 'sine', slide: 40 })
    c.noise(d, t + 0.05, 0.07, 0.12, { filter: 'bandpass', f: 700 * p, q: 0.8 })
  },
  hurt(c, t, o, d) {
    // a poke; o.heavy, the blow that puts her down: lower, with the body under it
    const p = o.heavy ? 0.66 : 1
    c.tone(d, t, 420 * p, o.heavy ? 0.26 : 0.18, 0.35, { duty: 0.5, slide: 110 * p })
    c.noise(d, t, o.heavy ? 0.22 : 0.14, 0.4, { f: 1600, fTo: 300 * p })
    if (!o.heavy) return
    c.noise(d, t, 0.05, 0.5, { filter: 'bandpass', f: 1300, fTo: 500, q: 0.8 })
    c.tone(d, t, 105, 0.24, 0.55, { type: 'sine', slide: 34 })
  },
  beaten(c, t, o, d) {
    // her own K.O.: the blow, then one voice falling the whole way down with her
    c.noise(d, t, 0.2, 0.55, { f: 2000, fTo: 160 })
    c.tone(d, t, 110, 0.3, 0.6, { type: 'sine', slide: 30 })
    c.tone(d, t + 0.05, 523, 0.86, 0.26, { duty: 0.5, slide: 82, vib: 7, release: 0.12 })
    c.tone(d, t + 0.05, 262, 0.86, 0.2, { type: 'tri', slide: 41, release: 0.12 })
  },
  enemyhit(c, t, o, d) {
    c.tone(d, t, 160, 0.06, 0.2, { duty: 0.25, slide: 80 })
  },
  die(c, t, o, d) {
    c.noise(d, t, 0.35, 0.45, { f: 3000, fTo: 150 })
    c.tone(d, t, 330, 0.3, 0.22, { duty: 0.5, slide: 55 })
  },
  burst(c, t, o, d) {
    c.noise(d, t, 0.45, 0.7, { f: 1800, fTo: 80 })
    c.tone(d, t, 70, 0.4, 0.6, { type: 'sine', slide: 30 })
  },
  blast(c, t, o, d) {
    // a boss coming apart (sim/boss.js): short reports, each a step lower than the last
    const p = 0.94 ** (o.n || 0)
    c.noise(d, t, 0.14, 0.42, { f: 2400 * p, fTo: 200 })
    c.tone(d, t, 170 * p, 0.12, 0.34, { type: 'sine', slide: 48 })
  },
  bossdown(c, t, o, d) {
    // The blow that ends a stage, over a band that has just stopped: the drum of it, then the
    // spirit's voice falling away for as long as the body does (sim/world.js bossDown)
    c.noise(d, t, 0.06, 0.6, { filter: 'highpass', f: 1800 })
    c.noise(d, t, 0.7, 0.6, { f: 2400, fTo: 70 })
    c.tone(d, t, 84, 0.7, 0.7, { type: 'sine', slide: 26 })
    c.tone(d, t + 0.3, 392, 1.45, 0.17, { type: 'saw', slide: 46, vib: 6, attack: 0.05, release: 0.3 })
    c.tone(d, t + 0.3, 588, 1.45, 0.07, { duty: 0.25, slide: 69, vib: 6, attack: 0.05, release: 0.3 })
  },
  fire(c, t, o, d) {
    c.noise(d, t, 0.22, 0.25, { filter: 'bandpass', f: 700, fTo: 2000, q: 0.8 })
  },
  zap(c, t, o, d) {
    c.noise(d, t, 0.16, 0.35, { metal: 1, filter: 'highpass', f: 1800, rate: 1.4 })
    c.tone(d, t, 1800, 0.12, 0.12, { type: 'saw', slide: 300 })
  },
  shoot(c, t, o, d) {
    c.tone(d, t, 700, 0.12, 0.16, { duty: 0.25, slide: 280 })
  },
  coin(c, t, o, d) {
    c.tone(d, t, 988, 0.06, 0.16, { duty: 0.5 })
    c.tone(d, t + 0.06, 1319, 0.14, 0.16, { duty: 0.5 })
  },
  bite(c, t, o, d) {
    c.noise(d, t, 0.047, 0.14, { filter: 'bandpass', f: 1850, q: 0.6, rate: 1.2 })
    c.noise(d, t + 0.058, 0.038, 0.1, { filter: 'bandpass', f: 940, q: 0.7 })
    c.tone(d, t + 0.05, 314, 0.087, 0.16, { type: 'tri', slide: 690 })
    c.tone(d, t + 0.12, 1046, 0.09, 0.11, { type: 'tri' })
  },
  fizz(c, t, o, d) {
    c.noise(d, t, 0.22, 0.18, { filter: 'highpass', f: 4400, rate: 1.7 })
    for (const i of [0, 1, 2])
      c.tone(d, t + 0.053 * i, 445 + i * 140, 0.075, 0.13, { type: 'tri', slide: 800 + i * 215 })
  },
  heal(c, t, o, d) {
    ;[0, 4, 7, 12].forEach((s, i) =>
      c.tone(d, t + i * 0.05, 660 * Math.pow(2, s / 12), 0.1, 0.13, { type: 'tri' })
    )
  },
  // Short rising whistle on the outward ball. The two wood-and-metal
  // taps are the timing cue even over the stadium crowd.
  threadFly(c, t, o, d) {
    c.tone(d, t, 328, 0.19, 0.082, { type: 'tri', slide: 986 })
    c.noise(d, t, 0.083, 0.07, { filter: 'bandpass', f: 1680, fTo: 3480 })
  },
  threadBell(c, t, o, d) {
    for (const [n, hz] of [928, 1392].entries()) {
      const at = t + 0.083 * n
      c.tone(d, at, hz, 0.105, 0.14, { duty: 0.125, release: 0.08 })
      c.tone(d, at, hz * 2.03, 0.092, 0.058, { type: 'tri', release: 0.067 })
    }
  },
  threadBat(c, t, o, d) {
    c.noise(d, t, 0.093, 0.29, { filter: 'bandpass', f: 2210, fTo: 510 })
    c.tone(d, t, 184, 0.17, 0.26, { type: 'tri', slide: 54 })
    c.tone(d, t + 0.035, 659, 0.12, 0.13, { duty: 0.25, slide: 1318 })
  },
  shoe(c, t, o, d) {
    // Two quick taps on the threshold, then a sliding whistle.
    const hz = o.again ? 659 : 523
    for (const k of [0, 0.08]) {
      c.tone(d, t + k, 220, 0.055, 0.19, { type: 'tri', slide: 85 })
      c.noise(d, t + k, 0.048, 0.11, { filter: 'bandpass', f: 1390, fTo: 710 })
    }
    c.tone(d, t + 0.14, hz, 0.29, 0.129, { duty: 0.125, slide: hz * 1.47, release: 0.15 })
    c.tone(d, t + 0.22, hz * 2, 0.26, 0.057, { type: 'tri', slide: hz * 1.52 })
  },
  goldCrown(c, t, o, d) {
    for (const [i, n] of [0, 7, 12, 14, 19].entries())
      c.tone(d, t + i * 0.063, 440 * 2 ** (n / 12), 0.136, 0.13, { duty: 0.25, release: 0.065 })
  },
  power(c, t, o, d) {
    ;[0, 4, 7, 11, 12, 16, 19, 24].forEach((s, i) =>
      c.tone(d, t + i * 0.035, 392 * Math.pow(2, s / 12), 0.08, 0.13, { duty: 0.25 })
    )
  },
  extend(c, t, o, d) {
    ;[0, 4, 7, 12, 7, 12, 16, 24].forEach((s, i) =>
      c.tone(d, t + i * 0.07, 523 * Math.pow(2, s / 12), 0.1, 0.17, { duty: 0.5 })
    )
  },
  move(c, t, o, d) {
    c.tone(d, t, 880, 0.03, 0.12, { duty: 0.5, release: 0.01 })
  },
  select(c, t, o, d) {
    c.tone(d, t, 660, 0.05, 0.16, { duty: 0.25 })
    c.tone(d, t + 0.05, 990, 0.09, 0.16, { duty: 0.25 })
  },
  back(c, t, o, d) {
    c.tone(d, t, 440, 0.07, 0.14, { duty: 0.25, slide: 300 })
  },
  deny(c, t, o, d) {
    c.tone(d, t, 140, 0.16, 0.22, { duty: 0.5 })
  },
  charge(c, t, o, d) {
    c.tone(d, t, 200 + (o.lvl || 0) * 220, 0.12, 0.12, { duty: 0.125, slide: 420 + (o.lvl || 0) * 300 })
  },
  ready(c, t, o, d) {
    c.tone(d, t, 1318, 0.05, 0.15, { duty: 0.125 })
    c.tone(d, t + 0.05, 1760, 0.12, 0.15, { duty: 0.125 })
  },
  tiger(c, t, o, d) {
    c.noise(d, t, 0.7, 0.6, { filter: 'bandpass', f: 300, fTo: 1400, q: 0.6 })
    c.tone(d, t, 110, 0.6, 0.4, { type: 'saw', slide: 55 })
    c.tone(d, t + 0.05, 165, 0.5, 0.25, { duty: 0.25, slide: 80, vib: 9 })
  },
  roar(c, t, o, d) {
    c.noise(d, t, 0.9, 0.7, { filter: 'bandpass', f: 220, fTo: 900, q: 0.5 })
    c.tone(d, t, 80, 0.8, 0.5, { type: 'saw', slide: 50, vib: 11 })
  },
  warn(c, t, o, d) {
    for (let i = 0; i < 3; i++) {
      c.tone(d, t + i * 0.32, 660, 0.15, 0.2, { duty: 0.5 })
      c.tone(d, t + i * 0.32 + 0.15, 520, 0.15, 0.2, { duty: 0.5 })
    }
  },
  tell(c, t, o, d) {
    // a hard tick: the ear gets the wind-up even with the eye on another ghost
    c.tone(d, t, 1046, 0.06, 0.14, { duty: 0.25, release: 0.02 })
    c.tone(d, t, 2093, 0.03, 0.06, { duty: 0.125, release: 0.01 })
  },
  quakeTell(c, t, o, d) {
    for (const delay of [0, 0.115]) {
      c.tone(d, t + delay, 82, 0.115, 0.27, { type: 'tri', slide: 165 })
      c.noise(d, t + delay, 0.065, 0.18, { f: 440, filter: 'lowpass' })
    }
  },
  stomp(c, t, o, d) {
    c.tone(d, t, 60, 0.35, 0.7, { type: 'sine', slide: 28 })
    c.noise(d, t, 0.3, 0.5, { f: 700, fTo: 90 })
  },
  break(c, t, o, d) {
    // Clay, leather, wire, paper, sheet steel and bronze.
    const material = [
      [1300, 0.095, 0.12, 1200],
      [194, 0.17, 0.37, 75],
      [826, 0.17, 0.18, 570],
      [588, 0.14, 0.16, 918],
      [282, 0.22, 0.28, 155],
      [539, 0.4, 0.18, 524],
    ][o.district]
    if (material) {
      const [hz, dur, level, slide] = material
      c.tone(d, t, hz, dur, level, { type: 'sine', slide })
      c.tone(d, t + 0.046, hz * 1.53, dur * 0.82, level * 0.67, { type: 'tri', slide: slide * 1.43 })
    }
    c.noise(d, t, 0.25, material ? 0.34 : 0.5, { f: 2600, fTo: 400 })
    c.tone(d, t, 240, 0.08, 0.2, { duty: 0.125, slide: 90 })
  },
  shield(c, t, o, d) {
    c.tone(d, t, 1200, 0.2, 0.15, { duty: 0.125, slide: 700 })
  },
  blip(c, t, o, d) {
    c.tone(d, t, 1400 + Math.random() * 200, 0.02, 0.05, { duty: 0.5, release: 0.005 })
  },
  tally(c, t, o, d) {
    c.tone(d, t, 1760, 0.025, 0.08, { duty: 0.5, release: 0.005 })
  },
  pickup(c, t, o, d) {
    c.tone(d, t, 784, 0.05, 0.15, { duty: 0.25 })
    c.tone(d, t + 0.05, 1175, 0.08, 0.15, { duty: 0.25 })
  },
  cheer(c, t, o, d) {
    c.noise(d, t, 1.2, 0.25, { filter: 'bandpass', f: 1500, q: 0.4 })
  },
}

// Sounds for floor items, stage gimmicks and the newer enemies.
Object.assign(SFX, {
  ping(c, t, o, d) {
    // struck iron: a bright ring over the crack
    c.tone(d, t, 2350, 0.22, 0.16, { type: 'tri', slide: 2100 })
    c.tone(d, t, 3520, 0.12, 0.07, { duty: 0.125 })
    c.noise(d, t, 0.1, 0.25, { metal: 1, filter: 'highpass', f: 3000, rate: 1.8 })
  },
  clang(c, t, o, d) {
    c.noise(d, t, 0.3, 0.45, { metal: 1, filter: 'bandpass', f: 900, q: 2, rate: 0.7 })
    c.tone(d, t, 330, 0.25, 0.2, { duty: 0.125, slide: 300 })
  },
  scraprage(c, t, o, d) {
    // BULGASARI's plates tearing off at RAGE: a low iron groan, then scrap rattling down
    c.tone(d, t, 104, 0.5, 0.3, { duty: 0.25, slide: 52, vib: 9 })
    c.noise(d, t, 0.16, 0.42, { metal: 1, filter: 'bandpass', f: 620, q: 1.5, rate: 0.6 })
    for (const [i, f] of [760, 540, 900, 620, 480].entries())
      c.noise(d, t + 0.14 + i * 0.07, 0.05, 0.24 - i * 0.03, {
        metal: 1,
        filter: 'bandpass',
        f,
        q: 3,
        rate: 0.9,
      })
  },
  ironclaw(c, t, o, d) {
    // BULGASARI drawing its iron claw back: the plates groan, then the claw scrapes round
    const L = Math.min(o.dur || 0.4, 0.5)
    c.tone(d, t, 98, L, 0.22, { duty: 0.25, slide: 140, vib: 9, attack: L * 0.4, release: 0.03 })
    c.noise(d, t + L * 0.45, L * 0.55, 0.3, {
      metal: 1,
      filter: 'bandpass',
      f: 700,
      fTo: 1700,
      q: 2.5,
      rate: 0.8,
      swell: 0.8,
    })
  },
  horn(c, t, o, d) {
    // two-tone train horn, a little out of tune
    c.tone(d, t, 311, 0.75, 0.16, { type: 'saw', vib: 5 })
    c.tone(d, t, 392, 0.75, 0.12, { type: 'saw', vib: 5 })
  },
  steam(c, t, o, d) {
    c.noise(d, t, 0.46, 0.28, { filter: 'bandpass', f: 2200, fTo: 8200, q: 0.71 })
    c.tone(d, t, 156, 0.16, 0.075, { type: 'tri', slide: 62 })
  },
  clack(c, t, o, d) {
    for (const gap of [0, 0.125]) {
      c.noise(d, t + gap, 0.09, 0.09, { metal: 1, filter: 'bandpass', f: 780, q: 1.4, rate: 0.72 })
      c.tone(d, t + gap, 86, 0.1, 0.095, { type: 'tri', slide: 40 })
    }
  },
  chime(c, t, o, d) {
    ;[0, -4, -7].forEach((s, i) =>
      c.tone(d, t + i * 0.16, 1046 * Math.pow(2, s / 12), 0.22, 0.13, { type: 'tri' })
    )
  },
  rumble(c, t, o, d) {
    c.noise(d, t, 0.6, 0.5, { f: 500, fTo: 120 })
    c.tone(d, t, 48, 0.6, 0.4, { type: 'sine', slide: 40 })
  },
  boom(c, t, o, d) {
    // a shaman drum
    c.tone(d, t, 92, 0.5, 0.8, { type: 'sine', slide: 46 })
    c.noise(d, t, 0.12, 0.5, { f: 1200, fTo: 200 })
    c.tone(d, t + 0.02, 140, 0.18, 0.3, { type: 'tri', slide: 70 })
  },
  gust(c, t, o, d) {
    c.noise(d, t, 1.1, 0.3, { filter: 'bandpass', f: 380, fTo: 1500, q: 0.7 })
  },
  count(c, t, o, d) {
    c.tone(d, t, 988, 0.07, 0.12, { duty: 0.5 })
  },
  grab(c, t, o, d) {
    c.tone(d, t, 260, 0.12, 0.25, { duty: 0.25, slide: 140 })
    c.noise(d, t, 0.08, 0.3, { f: 1400, fTo: 300 })
  },
  crackle(c, t, o, d) {
    // static gathering on a rooftop before the strike
    for (let i = 0; i < 6; i++)
      c.noise(d, t + i * 0.13, 0.05, 0.12 + i * 0.03, { filter: 'highpass', f: 2500 + i * 300 })
  },
  thunder(c, t, o, d) {
    c.noise(d, t, 0.08, 0.7, { filter: 'highpass', f: 2000 })
    c.noise(d, t + 0.03, 1.2, 0.55, { f: 900, fTo: 90 })
    c.tone(d, t, 55, 0.9, 0.35, { type: 'sine', slide: 38 })
  },
})

// Sounds for the cabinet's front: the stage card stinger and the ending.
Object.assign(SFX, {
  stinger(c, t, o, d) {
    // the stage card: two short hits and a held chord over a kick and a crash; the last stage
    // goes minor and a fourth lower
    const r = o.final ? 196 : 262
    const iv = o.final ? [0, 3, 7, 12] : [0, 4, 7, 12]
    const at = [0, 0.14, 0.32]
    at.forEach((dt, i) => {
      const len = i < 2 ? 0.1 : 1.1
      for (const s of iv.slice(0, i < 2 ? 2 : 4))
        c.tone(d, t + dt, r * Math.pow(2, s / 12), len, i < 2 ? 0.1 : 0.09, {
          duty: s ? 0.25 : 0.5,
          decay: i < 2 ? 0 : 0.5,
          sustain: 0.55,
          vib: i < 2 ? 0 : 5,
        })
      c.tone(d, t + dt, r / 2, len * 0.9, 0.35, { type: 'tri', release: 0.05 })
    })
    c.tone(d, t + 0.32, 140, 0.14, 0.55, { type: 'sine', slide: 42 })
    c.noise(d, t + 0.32, 0.9, 0.18, { f: 5200, filter: 'highpass' })
    if (o.final) c.tone(d, t + 0.32, r / 4, 1.1, 0.25, { type: 'saw', slide: r / 4.4, release: 0.2 })
  },
  seg(c, t, o, d) {
    // an alarm clock digit lighting up
    c.tone(d, t, 1975, 0.035, 0.09, { duty: 0.5, release: 0.01 })
  },
  gong(c, t, o, d) {
    // the final card and THE END: a low struck bell
    c.tone(d, t, 98, 2.2, 0.35, { type: 'sine', decay: 0.6, sustain: 0.3, release: 0.6 })
    c.tone(d, t, 196 * 1.01, 1.6, 0.12, { type: 'tri', decay: 0.4, sustain: 0.25, release: 0.5 })
    c.tone(d, t, 294 * 1.02, 1.1, 0.06, { duty: 0.125, decay: 0.3, sustain: 0.2, release: 0.4 })
    c.noise(d, t, 0.25, 0.25, { f: 900, fTo: 200 })
  },
})

// The cabinet waking up, and the bed under the stage card so its four seconds are never silent.
Object.assign(SFX, {
  poweron(c, t, o, d) {
    // the tube's thump and the rising whine of the flyback
    c.tone(d, t, 58, 0.22, 0.5, { type: 'sine', slide: 34 })
    c.noise(d, t, 0.14, 0.3, { f: 3200, fTo: 260 })
    c.tone(d, t + 0.03, 2600, 0.28, 0.025, { type: 'sine', slide: 5600, release: 0.08 })
  },
  cardbed(c, t, o, d) {
    // one beat of the bed under the stage card, played every half second until the card ends
    // (so a skipped card goes quiet at once): a throb of low drone, the alarm clock's tick or
    // tock with a thump on the tock, and on the last beat a short rise into the map
    const r = o.final ? 98 : 131
    c.tone(d, t, r, 0.52, 0.2, { type: 'tri', attack: 0.03, decay: 0.2, sustain: 0.6, release: 0.06 })
    c.tone(d, t, r * 1.5, 0.5, 0.03, { duty: 0.125, attack: 0.05, release: 0.08, vib: 4 })
    c.tone(d, t, o.i % 2 ? 1568 : 2093, 0.025, 0.06, { duty: 0.5, release: 0.01 })
    if (o.i % 2) c.tone(d, t, 72, 0.12, 0.3, { type: 'sine', slide: 45 })
    if (o.out) c.tone(d, t + 0.05, r * 2, 0.4, 0.06, { duty: 0.25, slide: r * 8, release: 0.05 })
  },
})

// TAEJIN's WISP DASH, the floor pickups that came later and the boss arena's rolling drum.
Object.assign(SFX, {
  wisp(c, t, o, d) {
    // a cut of cold air: a thin whistle bent up over a hiss
    c.noise(d, t, 0.14, 0.32, { filter: 'bandpass', f: 1400, fTo: 5200, q: 1.6 })
    c.tone(d, t, 880, 0.12, 0.1, { type: 'tri', slide: 2600, vib: 14 })
  },
  fuse(c, t, o, d) {
    for (let i = 0; i < 3; i++) c.noise(d, t + i * 0.05, 0.03, 0.1, { filter: 'highpass', f: 4200 })
  },
  bang(c, t, o, d) {
    // a firecracker: one dry report, the paper snapping after it
    c.noise(d, t, 0.06, 0.9, { filter: 'highpass', f: 1500 })
    c.tone(d, t, 140, 0.18, 0.6, { type: 'sine', slide: 45 })
    for (let i = 1; i < 4; i++)
      c.noise(d, t + 0.05 + i * 0.04, 0.025, 0.3 / i, { filter: 'highpass', f: 3000 })
  },
  glass(c, t, o, d) {
    c.noise(d, t, 0.2, 0.45, { filter: 'highpass', f: 3800, rate: 1.5 })
    c.tone(d, t, 3100, 0.09, 0.08, { type: 'tri', slide: 2600 })
    c.tone(d, t + 0.03, 4200, 0.07, 0.06, { type: 'tri', slide: 3800 })
  },
  roll(c, t, o, d) {
    // an empty drum rolling in: hollow knocks
    for (let i = 0; i < 4; i++)
      c.tone(d, t + i * 0.09, 120 - i * 6, 0.07, 0.22 - i * 0.04, { type: 'tri', slide: 80 })
  },
})

// The six variants and the MID BOSS. Enemy cues live in the low and middle of the band and peak
// under the slugger's own knock, so a full room still reads the bat first.
Object.assign(SFX, {
  windup(c, t, o, d) {
    // BIG MASK lifting the club over its head: a groan climbing for the whole wind-up
    const L = o.dur || 0.7
    c.tone(d, t, 70, L, 0.26, { type: 'saw', slide: 150, attack: L * 0.5, release: 0.03 })
    c.tone(d, t, 105, L, 0.1, { duty: 0.25, slide: 228, attack: L * 0.6, release: 0.03, vib: 7 })
    c.noise(d, t, L, 0.14, { filter: 'bandpass', f: 240, fTo: 1100, q: 1.2, swell: 0.9 })
  },
  slam(c, t, o, d) {
    // and bringing it down: wood on stone, the floor under it
    c.noise(d, t, 0.03, 0.4, { filter: 'highpass', f: 1800 })
    c.noise(d, t, 0.28, 0.42, { f: 1400, fTo: 110 })
    c.tone(d, t, 120, 0.3, 0.5, { type: 'sine', slide: 36 })
    c.tone(d, t, 300, 0.09, 0.18, { duty: 0.5, slide: 90 })
  },
  clank(c, t, o, d) {
    // RED MASK's guard: lacquered wood with an iron rim, a dull knock and a short ring
    c.noise(d, t, 0.012, 0.45, { filter: 'highpass', f: 2600 })
    c.noise(d, t, 0.11, 0.6, { metal: 1, filter: 'bandpass', f: 1500, q: 3, rate: 1.1 })
    c.tone(d, t, 620, 0.1, 0.24, { duty: 0.5, slide: 540, release: 0.06 })
    c.tone(d, t, 175, 0.07, 0.3, { type: 'tri', slide: 110 })
  },
  guardbreak(c, t, o, d) {
    // a guard coming apart: the rim rings off, the wood splits after it
    c.noise(d, t, 0.03, 0.45, { filter: 'highpass', f: 2000 })
    c.noise(d, t, 0.34, 0.3, { metal: 1, filter: 'bandpass', f: 2200, fTo: 600, q: 2, rate: 1.5 })
    c.noise(d, t + 0.02, 0.26, 0.36, { f: 2800, fTo: 300 })
    c.tone(d, t, 880, 0.3, 0.14, { duty: 0.125, slide: 196 })
    c.tone(d, t + 0.06, 660, 0.24, 0.09, { duty: 0.25, slide: 147 })
    c.tone(d, t, 130, 0.2, 0.36, { type: 'sine', slide: 48 })
  },
  shove(c, t, o, d) {
    c.noise(d, t, 0.08, 0.36, { filter: 'bandpass', f: 500, fTo: 1600, q: 1 })
    c.tone(d, t, 190, 0.09, 0.3, { duty: 0.5, slide: 95 })
  },
  whirl(c, t, o, d) {
    // AXE CHAIN: the chain coming round faster and higher for the whole wind-up
    const L = o.dur || 1
    c.noise(d, t, L, 0.55, { filter: 'bandpass', f: 220, fTo: 2400, q: 2.2, swell: 0.93 })
    c.tone(d, t, 62, L, 0.2, { type: 'saw', slide: 250, attack: L * 0.7, release: 0.02 })
    // each pass of the axe head; the passes close up as it speeds
    let at = 0
    for (let i = 0; at < L - 0.05 && i < 10; i++) {
      c.noise(d, t + at, 0.06, 0.16 + i * 0.035, {
        metal: 1,
        filter: 'bandpass',
        f: 700 + i * 160,
        q: 3,
        rate: 0.8 + i * 0.07,
      })
      at += Math.max(0.055, L * 0.2 * Math.pow(0.8, i))
    }
  },
  chainhit(c, t, o, d) {
    // and let go: iron dragged through a full circle
    c.noise(d, t, 0.26, 0.36, { filter: 'bandpass', f: 2600, fTo: 380, q: 1.2 })
    c.noise(d, t, 0.2, 0.26, { metal: 1, filter: 'bandpass', f: 1100, q: 2.5, rate: 0.6 })
    c.tone(d, t, 240, 0.22, 0.2, { type: 'saw', slide: 60 })
    c.tone(d, t, 95, 0.24, 0.36, { type: 'sine', slide: 40 })
  },
  cut(c, t, o, d) {
    // RAZOR FAN: steel opening the air; the second cut comes back a fourth higher
    const p = o.n ? 1.34 : 1
    c.noise(d, t, 0.1, 0.9, { filter: 'bandpass', f: 5200 * p, fTo: 1500 * p, q: 2 })
    c.tone(d, t, 2400 * p, 0.09, 0.16, { type: 'tri', slide: 900 * p })
    c.noise(d, t + 0.015, 0.05, 0.26, { metal: 1, filter: 'highpass', f: 3600, rate: 2 * p })
  },
  smoke(c, t, o, d) {
    // SHADE FOX gathering smoke: a breath drawn in, a thin tone sinking under it
    const L = o.dur || 0.6
    c.noise(d, t, L, 0.42, { filter: 'bandpass', f: 3200, fTo: 520, q: 1.6, swell: 0.8 })
    c.tone(d, t, 1320, L, 0.1, { type: 'tri', slide: 440, vib: 11, attack: L * 0.3 })
    c.tone(d, t, 990, L, 0.07, { type: 'sine', slide: 330, attack: L * 0.3 })
  },
  reaperblink(c, t, o, d) {
    // CHASA steps through: a talisman snapped shut, and a low bell where he lands
    c.noise(d, t, 0.05, 0.4, { filter: 'highpass', f: 2600, rate: 1.4 })
    c.noise(d, t + 0.05, 0.04, 0.3, { filter: 'highpass', f: 3400, rate: 1.6 })
    c.tone(d, t + 0.07, 196, 0.36, 0.17, { type: 'tri', slide: 186, decay: 0.12, sustain: 0.4 })
    c.tone(d, t + 0.07, 523, 0.24, 0.06, { type: 'sine', slide: 494 })
  },
  blink(c, t, o, d) {
    // gone, and there: air pulled out, a hollow pop in behind you
    c.noise(d, t, 0.05, 0.45, { filter: 'bandpass', f: 900, fTo: 3000, q: 2 })
    c.tone(d, t, 520, 0.05, 0.18, { type: 'sine', slide: 1500 })
    c.tone(d, t + 0.07, 1400, 0.09, 0.26, { type: 'sine', slide: 300 })
    c.noise(d, t + 0.07, 0.08, 0.42, { filter: 'bandpass', f: 2400, fTo: 600, q: 1.5 })
  },
  foxcut(c, t, o, d) {
    // her cut from behind: shorter and drier than RAZOR FAN's, with a low snap
    c.noise(d, t, 0.07, 0.8, { filter: 'bandpass', f: 3400, fTo: 1100, q: 2.2 })
    c.tone(d, t, 1500, 0.06, 0.14, { duty: 0.125, slide: 500 })
    c.tone(d, t, 230, 0.06, 0.28, { type: 'tri', slide: 110 })
  },
  howl(c, t, o, d) {
    // PACK LEADER: a low voice climbing through the wind-up and held over the pack. Two voices a
    // hair apart so it beats, an octave under them, breath round it
    const up = Math.max(0.3, o.dur || 0.6)
    const L = up + 0.6
    const line = (k) => [
      [up * 0.85, 247 * k],
      [up + 0.25, 262 * k],
      [L, 185 * k],
    ]
    const env = { attack: up * 0.5, release: 0.3 }
    c.tone(d, t, 98, L, 0.24, { type: 'saw', bend: line(1), vib: 5, ...env })
    c.tone(d, t, 99.6, L, 0.16, { type: 'saw', bend: line(1.012), ...env })
    c.tone(d, t, 49, L, 0.3, { type: 'tri', bend: line(0.5), ...env })
    c.tone(d, t + up * 0.5, 392, L - up * 0.5, 0.045, {
      duty: 0.125,
      bend: [
        [up * 0.5 + 0.25, 524],
        [L - up * 0.5, 370],
      ],
      vib: 6,
      ...env,
    })
    c.noise(d, t, L, 0.14, { filter: 'bandpass', f: 260, fTo: 900, q: 1.4, swell: 0.6 })
  },
  haste(c, t, o, d) {
    // the pack answers: three barks, each quicker and higher
    ;[0, 0.09, 0.16].forEach((at, i) => {
      const k = Math.pow(1.19, i)
      c.tone(d, t + at, 196 * k, 0.07, 0.28, { type: 'saw', slide: 330 * k })
      c.noise(d, t + at, 0.05, 0.3, { filter: 'bandpass', f: 900 + i * 300, q: 1.5 })
    })
  },
  midboss(c, t, o, d) {
    // MID BOSS: two strokes of a war drum, then low horns a tritone apart. Smaller than the boss
    // alarm, nothing like the BOUNTY's beeps
    for (const at of [0, 0.18]) {
      c.tone(d, t + at, 88, 0.2, 0.42, { type: 'sine', slide: 40 })
      c.noise(d, t + at, 0.07, 0.26, { f: 900, fTo: 200 })
    }
    const horn = { type: 'saw', decay: 0.3, sustain: 0.6, release: 0.25, vib: 5 }
    c.tone(d, t + 0.36, 110, 0.95, 0.2, { ...horn, attack: 0.03 })
    c.tone(d, t + 0.36, 155.6, 0.95, 0.13, { ...horn, attack: 0.05 })
    c.tone(d, t + 0.36, 55, 0.95, 0.26, { type: 'tri', release: 0.2 })
    c.tone(d, t + 0.36, 70, 0.4, 0.36, { type: 'sine', slide: 34 })
    c.noise(d, t + 0.36, 0.7, 0.12, { filter: 'highpass', f: 5200 })
  },
  middown(c, t, o, d) {
    // and going down: the horn falls away, the floor takes the weight. A BOUNTY's is higher
    const p = o.pitch || 1
    c.tone(d, t, 165 * p, 0.8, 0.2, { type: 'saw', slide: 49 * p, release: 0.2, vib: 4 })
    c.tone(d, t, 233 * p, 0.8, 0.12, { type: 'saw', slide: 69 * p, release: 0.2 })
    c.tone(d, t + 0.25, 66, 0.5, 0.5, { type: 'sine', slide: 30 })
    c.noise(d, t + 0.25, 0.45, 0.4, { f: 1200, fTo: 90 })
  },
  midpick(c, t, o, d) {
    // the map: stepping onto the room that holds it
    c.tone(d, t, 147, 0.09, 0.2, { duty: 0.5 })
    c.tone(d, t + 0.1, 104, 0.22, 0.22, { duty: 0.5, vib: 6 })
    c.tone(d, t + 0.1, 52, 0.22, 0.26, { type: 'tri' })
  },
})

// LAST PITCH, the SWEET SPOT, and the screens round them.
Object.assign(SFX, {
  sweetcrack(c, t, o, d) {
    // SWEET SPOT: the cleanest wood in the game. A click with nothing in front of it, the
    // barrel's own note, a low end a beat wide, the ring a good bat leaves in the hands, and the
    // park giving the crack back twice
    c.noise(d, t, 0.008, 0.85, { filter: 'highpass', f: 5000 })
    c.noise(d, t, 0.045, 0.7, { filter: 'bandpass', f: 2100, q: 0.9 })
    c.tone(d, t, 1480, 0.06, 0.32, { type: 'tri', slide: 620 })
    c.tone(d, t, 196, 0.1, 0.22, { duty: 0.5, slide: 82 })
    c.tone(d, t, 150, 0.32, 0.55, { type: 'sine', slide: 38 })
    c.noise(d, t + 0.012, 0.22, 0.32, { f: 3400, fTo: 260 })
    c.tone(d, t + 0.01, 2637, 0.5, 0.09, { type: 'tri', decay: 0.12, sustain: 0.15, release: 0.3 })
    c.tone(d, t + 0.01, 3951, 0.3, 0.045, { type: 'sine', decay: 0.08, sustain: 0.1, release: 0.2 })
    for (const [at, v] of [
      [0.13, 0.2],
      [0.27, 0.09],
    ]) {
      c.noise(d, t + at, 0.05, v, { filter: 'bandpass', f: 1500, q: 0.8 })
      c.tone(d, t + at, 140, 0.1, v * 0.8, { type: 'sine', slide: 50 })
    }
  },
  sweetspot(c, t, o, d) {
    // LAST PITCH's: the crack, then a run up with the top note held
    SFX.sweetcrack(c, t, o, d)
    ;[0, 4, 7, 12, 16, 19, 24].forEach((s, i) =>
      c.tone(d, t + 0.1 + i * 0.04, 659 * Math.pow(2, s / 12), i < 6 ? 0.08 : 0.5, 0.12, {
        duty: 0.25,
        decay: i < 6 ? 0 : 0.2,
        sustain: 0.5,
        vib: i < 6 ? 0 : 6,
        release: i < 6 ? 0.04 : 0.15,
      })
    )
  },
  pitchwind(c, t, o, d) {
    // the moon swelling before it lets go: a tone drawn up tight over a held breath
    const L = o.dur || 0.6
    c.tone(d, t, 110, L, 0.2, { type: 'saw', slide: 330, attack: L * 0.8, release: 0.02 })
    c.tone(d, t, 880, L, 0.06, { duty: 0.125, slide: 1760, attack: L * 0.6, vib: 9 })
    c.noise(d, t, L, 0.3, { filter: 'bandpass', f: 300, fTo: 1800, q: 2, swell: 0.95 })
  },
  pitch(c, t, o, d) {
    // the ball let go: a snap off the moon, then its whistle growing all the way to the plate
    const L = o.dur || 0.93
    c.noise(d, t, 0.04, 0.34, { filter: 'highpass', f: 2600 })
    c.tone(d, t, 300, 0.08, 0.2, { type: 'tri', slide: 90 })
    c.tone(d, t + 0.03, 2600, L - 0.03, 0.11, { type: 'sine', slide: 900, attack: L * 0.6, release: 0.01 })
    c.noise(d, t + 0.03, L - 0.03, 0.4, { filter: 'bandpass', f: 4200, fTo: 1200, q: 4, swell: 0.97 })
  },
  now(c, t, o, d) {
    c.tone(d, t, 2093, 0.03, 0.13, { duty: 0.5, release: 0.01 })
  },
  strike(c, t, o, d) {
    // the call: a flat bark, a step lower for each strike already on her, and the count knocked
    // out after it
    const n = o.n || 0
    const f = 233 * Math.pow(2, (-n * 2) / 12)
    c.tone(d, t, f, 0.16, 0.2, { type: 'saw', slide: f * 0.8, release: 0.03 })
    c.tone(d, t, f / 2, 0.2, 0.24, { duty: 0.5, slide: f * 0.4 })
    c.noise(d, t, 0.1, 0.2, { filter: 'bandpass', f: 1200, q: 1 })
    for (let i = 0; i <= n; i++)
      c.tone(d, t + 0.24 + i * 0.09, 392, 0.05, 0.13, { duty: 0.25, release: 0.02 })
  },
  strikeout(c, t, o, d) {
    // three falling notes, and the moon still up there
    ;[0, -3, -8].forEach((s, i) =>
      c.tone(d, t + i * 0.2, 311 * Math.pow(2, s / 12), i < 2 ? 0.18 : 0.7, 0.18, {
        duty: 0.5,
        decay: 0.25,
        sustain: 0.5,
        vib: i < 2 ? 0 : 4,
        release: i < 2 ? 0.04 : 0.2,
      })
    )
    c.tone(d, t + 0.4, 62, 0.7, 0.4, { type: 'sine', slide: 36 })
    c.noise(d, t + 0.4, 0.4, 0.26, { f: 700, fTo: 90 })
  },
  mooncrack(c, t, o, d) {
    // the ball going into the moon: glass first, then the sky behind it; a SWEET SPOT splits it,
    // so more shards and a long toll under them
    c.noise(d, t, 0.04, 0.5, { filter: 'highpass', f: 2400 })
    c.noise(d, t + 0.02, 0.5, 0.3, { filter: 'highpass', f: 3400, rate: 1.3 })
    c.tone(d, t, 80, 0.6, 0.5, { type: 'sine', slide: 30 })
    c.noise(d, t, 0.7, 0.36, { f: 1500, fTo: 70 })
    const n = o.sweet ? 9 : 4
    for (let i = 0; i < n; i++) {
      const f = 2093 * Math.pow(2, ((i * 7) % 12) / 12)
      c.tone(d, t + 0.05 + i * 0.045, f, 0.1, 0.06, { type: 'tri', slide: f * 0.8 })
    }
    if (o.sweet) c.tone(d, t + 0.05, 65, 1.4, 0.3, { type: 'sine', decay: 0.5, sustain: 0.3, release: 0.5 })
  },
  dawn(c, t, o, d) {
    // first light: a fifth opening out, quiet under the ending's tune
    ;[0, 7, 12, 16].forEach((s, i) =>
      c.tone(d, t + i * 0.22, 196 * Math.pow(2, s / 12), 2 - i * 0.22, 0.05, {
        type: 'tri',
        attack: 0.5,
        release: 0.8,
      })
    )
    c.noise(d, t, 1.8, 0.05, { filter: 'bandpass', f: 600, fTo: 3000, q: 0.6, swell: 0.7 })
  },
  entry(c, t, o, d) {
    // initials on the table
    ;[0, 7, 12, 7, 12, 19].forEach((s, i) =>
      c.tone(d, t + i * 0.08, 523 * Math.pow(2, s / 12), i < 5 ? 0.07 : 0.4, 0.14, {
        duty: 0.5,
        decay: i < 5 ? 0 : 0.15,
        sustain: 0.5,
        vib: i < 5 ? 0 : 6,
        release: i < 5 ? 0.03 : 0.15,
      })
    )
  },
  pause(c, t, o, d) {
    // the game stopping: two notes down, not the menu's two up
    c.tone(d, t, 784, 0.06, 0.14, { duty: 0.5 })
    c.tone(d, t + 0.07, 523, 0.1, 0.14, { duty: 0.5 })
  },
})
