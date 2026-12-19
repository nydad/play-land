// Original 16-step arrangements. One character is a sixteenth note, a dash
// sustains the previous scale degree, and a dot leaves room for the rhythm section.
// Each tune has its own hook, response, bass progression and orchestration.
const songs = [
  // Market – syncopated brass over a slapped bass.
  [
    139,
    38,
    'brass',
    'funk',
    'minor',
    '16671547',
    ['5-.5.7.8--7.5.4.', '3-.4.5--.3.1--..', '3.4.5-.7.8--a.8.', '7--5.4.3..4.5---'],
  ],
  // Arcade – a two-channel pulse lead with a bouncing, staccato bass.
  [
    152,
    37,
    'chip',
    'dance',
    'minor',
    '14371647',
    ['8.5.38.5.7.5.4..', '6.4.26.4.8-7-5-.', '3.5.7.8-.53.1.3.', '2-4.7.9-.8.7.5..'],
  ],
  // Stadium – half-time toms and a low, overdriven power riff.
  [
    148,
    35,
    'guitar',
    'stomp',
    'minor',
    '11761164',
    ['1.1.5--.18.7.5..', '1..1.3.4..3-.1..', '7.7.4-7..9.8.7..', '6--5..3.4.3.2---'],
  ],
  // Last train – metallic plucks in a motor rhythm.
  [
    136,
    42,
    'keys',
    'rail',
    'minor',
    '14651472',
    ['5--..3.2.1.3..5.', '4..6.8.4-.32..1.', '6--.8.9.a-8.6...', '5.2.5..7.9.7-5..'],
  ],
  // River – pentatonic phrases with an answering flute.
  [
    129,
    39,
    'zither',
    'swing',
    'major',
    '16451625',
    ['3-.5.6-..8-.6.5.', '3.2-1---.3.5.6..', '8-.6.5..3-.5.2..', '2..3.5-.6.5.2---'],
  ],
  // Moonlit pavilion – a haunting reed melody against rolling drums.
  [
    128,
    43,
    'reed',
    'ritual',
    'minor',
    '16174761',
    ['8----.7.5..4.5--', '6-.5.3---.4.5.7.', '8-.a.9.8--5..3..', '4.5.7-.5.4.3.1--'],
  ],
  // Rooftop – high electric guitar, octave bass, and busy kick drums.
  [
    150,
    40,
    'guitar',
    'drive',
    'minor',
    '13671467',
    ['5.58.7.5.3.5.8--', 'a-9.8--.5.7.5.3.', '6.8.6..5.3.1.3..', '7-.9.8.7-5..4-5.'],
  ],
  // Mountain pass – janggu-like low and high strokes chase the reed.
  [
    143,
    38,
    'reed',
    'chase',
    'minor',
    '14731467',
    ['1.3.4..5.7-8..a.', '8-.5.4..3-4.5.4.', '7..5.7.8.7-.5..4', '3-.5.3..1---.3.4'],
  ],
  // Blood moon – relentless double kicks with a warning call in octaves.
  [
    164,
    37,
    'brass',
    'final',
    'minor',
    '16751465',
    ['1.1.5..8--7.5.31', '6---.5-3.68.6.5.', '7.7.9--.7.5.4.7.', '5-.5.2.5.7-9.8--'],
  ],
  // Title – the rally call returns in major in the epilogue.
  [
    142,
    38,
    'brass',
    'drive',
    'minor',
    '16731475',
    ['1-3.5..8-.7.5.3.', '6-.8.a..8--.5.3.', '4.5.7--..9.8.7.5', '3--.5.3.1---.5.7'],
  ],
  // Story – sparse bells and long chords.
  [
    87,
    33,
    'bell',
    'night',
    'minor',
    '16471635',
    ['5----...3...1...', '6----.5.3----...', '4---..5.8---..7.', '5--.4...2----...'],
  ],
  [
    114,
    41,
    'keys',
    'sunrise',
    'major',
    '16251451',
    ['1-3.5..8-.6.5.3.', '6-.8.a..8--.5.3.', '2-3.4-6..9.8.6.5', '5--.3.2.1-----..'],
  ],
]

const scales = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11] }
const grooves = {
  // Kick steps, snare steps, bass steps. Hex digits index a sixteenth in the bar.
  funk: ['0368b', '4c', '0368abef'],
  dance: ['048c', '4c', '0268acef'],
  stomp: ['036ae', '8', '01368abf'],
  rail: ['038af', '4c', '024689ce'],
  swing: ['06ab', '4c', '0368ae'],
  ritual: ['03a', '6c', '0369ce'],
  drive: ['0268ae', '4c', '02468ace'],
  chase: ['0359be', '6c', '035689be'],
  final: ['023689ae', '4c', '023568abde'],
  night: ['0', '', '08'],
  sunrise: ['068', '4c', '0368ad'],
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12)
const tau = Math.PI * 2
const sin = (x) => Math.sin(x * tau)
const decay = (t, k) => Math.exp(-t * k)
const clip = (x) => Math.tanh(x)
const sampleRate = 24000

// Short, pitched instrument samples generated once per deck. Modulation depth
// falls faster than the amplitude, like the metallic attack of an FM sound chip.
// [root MIDI pitch, duration, synthesis]. x is phase in cycles, t is seconds.
const instruments = {
  brass: [
    65,
    1.1,
    (x, t) =>
      0.72 * sin(x + (0.15 + 0.24 * decay(t, 19)) * sin(x * 2)) + 0.24 * sin(x * 1.006 + 0.09 * sin(x * 3)),
  ],
  guitar: [
    61,
    1.1,
    (x, t) =>
      clip(1.45 * (sin(x + 0.14 * sin(x * 2)) + 0.33 * sin(x * 2.005) + 0.23 * sin(x * 3.01))) *
      (0.72 + 0.25 * decay(t, 9)),
  ],
  chip: [66, 1, (x, t) => 0.73 * sin(x) + 0.29 * sin(x * 2) + 0.17 * sin(x * 3.004) + 0.09 * sin(x * 5)],
  reed: [
    67,
    1.3,
    (x, t, n) =>
      0.7 * sin(x + 0.034 * sin(5.8 * t) + 0.13 * sin(x * 2)) +
      0.18 * sin(2 * x + 0.04 * sin(t * 5.8)) +
      0.1 * n * decay(t, 24),
  ],
  keys: [
    62,
    1.4,
    (x, t) => 0.81 * sin(x + (0.028 + 0.31 * decay(t, 16)) * sin(x * 3)) + 0.17 * sin(2.006 * x),
  ],
  zither: [
    63,
    1.25,
    (x, t) =>
      0.76 * sin(x + 0.04 * sin(5 * t) + 0.35 * decay(t, 13) * sin(x * 2.004)) +
      0.18 * sin(3.018 * x) * decay(t, 6),
  ],
  bell: [70, 1.8, (x, t) => 0.74 * sin(x + 0.33 * decay(t, 7) * sin(x * 2.71)) + 0.2 * sin(x * 2.002)],
  pad: [
    58,
    2.5,
    (x, t) => 0.38 * sin(x * 0.996) + 0.39 * sin(x * 1.004) + 0.17 * sin(x * 2) + 0.05 * sin(x * 3.009),
  ],
  bass: [39, 1, (x, t) => 0.78 * sin(x + (0.029 + 0.22 * decay(t, 19)) * sin(2 * x)) + 0.18 * sin(2 * x)],
  growl: [
    39,
    1,
    (x, t) => 0.73 * clip(1.35 * sin(x + (0.1 + 0.28 * decay(t, 12)) * sin(x))) + 0.23 * sin(x * 1.998),
  ],
}

// Drums, bat wood, metal ping and short grains of debris. Frequency sweeps are
// integrated in cycles so the tail settles on a stable fundamental.
const drums = {
  kick: [
    0.38,
    (t, n) => 0.93 * sin(47 * t + 3.38 * (1 - decay(t, 55))) * decay(t, 13) + n * 0.26 * decay(t, 265),
  ],
  snare: [
    0.27,
    (t, n, h) =>
      0.5 * sin(177 * t + 0.88 * (1 - decay(t, 36))) * decay(t, 26) + (0.49 * h + 0.14 * n) * decay(t, 17),
  ],
  hat: [0.09, (t, n, h) => h * decay(t, 71)],
  open: [0.27, (t, n, h) => h * (0.67 + 0.19 * sin(3620 * t)) * decay(t, 16)],
  crash: [
    0.85,
    (t, n, h) => (h * 0.68 + n * 0.16 + 0.11 * sin(2165 * t + 0.48 * sin(3231 * t))) * decay(t, 5.4),
  ],
  tom: [
    0.35,
    (t, n, h) => 0.8 * sin(99 * t + 1.7 * (1 - decay(t, 40))) * decay(t, 14) + 0.19 * n * decay(t, 78),
  ],
  rim: [0.11, (t, n, h) => (0.46 * sin(562 * t) + 0.32 * sin(870 * t) + 0.41 * n) * decay(t, 63)],
  // A pitched body, a short click and a two-stage resonant crack keep bat
  // contact legible even when several enemies are struck on one tick.
  wood: [
    0.21,
    (t, n, h) =>
      0.55 * sin(364 * t + 0.72 * (1 - decay(t, 125))) * decay(t, 47) +
      0.32 * sin(917 * t) * decay(t, 71) +
      (0.58 * n + 0.23 * h) * decay(t, 88),
  ],
  slam: [
    0.49,
    (t, n, h) =>
      0.8 * sin(48 * t + 4.1 * (1 - decay(t, 44))) * decay(t, 10) +
      0.26 * sin(122 * t + 0.18 * sin(68 * t)) * decay(t, 18) +
      0.31 * n * decay(t, 44),
  ],
  ping: [
    0.43,
    (t, n, h) =>
      (0.47 * sin(1277 * t) + 0.31 * sin(1937 * t) + 0.18 * sin(3114 * t)) * decay(t, 15) +
      0.16 * h * decay(t, 94),
  ],
  debris: [0.52, (t, n, h) => (0.44 * n + 0.39 * h) * (0.75 + 0.25 * sin(59 * t)) * decay(t, 9)],
  // A short low impact, a bright fracture, a pitched lift and a falling rasp.
  // Each begins with contact, so even a light tap has a precise leading edge.
  body: [
    0.19,
    (t, n) =>
      0.89 * sin(73 * t + 2.34 * (1 - decay(t, 83))) * decay(t, 24) +
      0.24 * sin(179 * t + 0.44 * (1 - decay(t, 110))) * decay(t, 38) +
      0.25 * n * decay(t, 94),
  ],
  snap: [
    0.082,
    (t, n, h) =>
      (0.55 * h + 0.33 * n + 0.42 * sin(1560 * t) + 0.31 * sin(2450 * t)) * decay(t, 106) +
      0.22 * n * decay(Math.abs(t - 0.013), 290),
  ],
  lift: [
    0.2,
    (t, n) =>
      (0.72 * sin(175 * t + 1580 * t * t + 0.085 * sin(385 * t)) + 0.16 * n) *
      Math.min(1, t * 115) *
      decay(t, 15),
  ],
  rasp: [
    0.22,
    (t, n) =>
      clip(1.9 * sin(71 * t + 5.35 * (1 - decay(t, 36)) + 0.18 * sin(121 * t)) + 0.37 * n) * decay(t, 17),
  ],
}

function bank(c) {
  const cache = new Map()
  let seed = 8267
  return (name) => {
    if (cache.has(name)) return cache.get(name)
    const tone = instruments[name],
      drum = drums[name]
    const len = tone ? tone[1] : drum[0],
      freq = tone ? hz(tone[0]) : 0
    const buf = c.createBuffer(1, Math.ceil(len * sampleRate), sampleRate)
    const out = buf.getChannelData(0)
    let prev = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / sampleRate
      // Independent noise source prevents sound settings from changing drops.
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const n = seed / 2147483648 - 1
      const v = tone ? tone[2](freq * t, t, n) : drum[1](t, n, (n - prev) * 0.7)
      out[i] = v * Math.min(1, (out.length - i) / 100, i / 6)
      prev = n
    }
    cache.set(name, buf)
    return buf
  }
}

// Duration in seconds followed by [sample, gain, playback rate, delay in ms].
// The bat's first two contacts use different wood resonances. A finisher
// gets a second crack, an uppercut sweeps up, and the dive hits the floor twice.
const contacts = {
  jab: [0.098, ['wood', 0.8, 1.34], ['body', 0.57, 1.53], ['snap', 0.52, 1.18]],
  cross: [0.125, ['body', 0.77, 1.13], ['wood', 0.86, 0.88], ['rim', 0.44, 1.03, 9]],
  finish: [
    0.188,
    ['body', 1.05, 0.83],
    ['snap', 0.93],
    ['wood', 0.81],
    ['wood', 0.51, 1.48, 21],
    ['debris', 0.26, 1.72, 26],
  ],
  riser: [0.182, ['wood', 0.72, 1.22], ['body', 0.79, 1.08], ['lift', 0.64], ['snap', 0.51]],
  dive: [
    0.213,
    ['body', 1.02, 0.75],
    ['snap', 0.75, 0.68],
    ['tom', 0.68, 0.84, 37],
    ['debris', 0.4, 1.45, 7],
  ],
  guard: [0.121, ['rim', 0.66, 0.89], ['ping', 0.69, 0.65], ['ping', 0.31, 0.51, 8], ['snap', 0.41, 1.56]],
  crit: [0.195, ['snap', 0.96, 1.33], ['body', 0.98], ['ping', 0.56, 1.42], ['ping', 0.37, 1.89, 23]],
  throw: [0.128, ['body', 0.83, 1.23], ['wood', 0.47, 0.73], ['lift', 0.32, 0.76]],
  crash: [0.173, ['body', 0.88, 0.85], ['wood', 0.64, 0.71], ['debris', 0.45, 1.6], ['rim', 0.39, 0.7, 25]],
  shot: [0.105, ['rim', 0.72, 1.42], ['snap', 0.81, 1.17], ['ping', 0.27, 1.24], ['body', 0.38, 1.72]],
  weapon: [0.155, ['body', 0.7, 1.14], ['snap', 0.72, 1.16], ['ping', 0.54, 0.91], ['rim', 0.5, 1.31, 17]],
  tiger: [0.204, ['body', 0.86, 0.9], ['rasp', 0.57, 0.64], ['snap', 0.67], ['lift', 0.45, 0.79, 16]],
  graze: [0.062, ['hat', 0.49, 1.31], ['rim', 0.33, 1.57]],
  other: [0.122, ['body', 0.67, 1.29], ['wood', 0.76], ['snap', 0.39, 0.89]],
  hurt: [0.184, ['rasp', 0.77], ['body', 0.78, 1.12], ['snare', 0.45, 0.74]],
  reflect: [
    0.215,
    ['snap', 0.65, 1.34],
    ['ping', 0.74, 0.82],
    ['ping', 0.54, 1.23, 42],
    ['ping', 0.41, 1.65, 78],
  ],
  bash: [0.165, ['body', 0.88, 0.76], ['wood', 0.69, 0.73], ['snare', 0.54, 1.17, 8]],
  thud: [0.16, ['body', 0.79, 0.8], ['debris', 0.31, 1.5]],
}

// Bake each contact into a single reusable voice. This bank has a separate
// noise generator so playing an effect cannot change a song's drum samples.
function contactBank(c) {
  const sample = bank(c)
  const sounds = new Map()
  for (const [kind, [length, ...layers]] of Object.entries(contacts)) {
    const audio = c.createBuffer(1, Math.ceil(length * sampleRate), sampleRate)
    const out = audio.getChannelData(0)
    for (const [name, volume, rate = 1, delay = 0] of layers) {
      const wave = sample(name).getChannelData(0)
      for (
        let i = Math.round((delay * sampleRate) / 1000), j = 0;
        i < out.length && j < wave.length - 1;
        i++, j += rate
      ) {
        const k = j | 0
        out[i] += (wave[k] + (wave[k + 1] - wave[k]) * (j - k)) * volume
      }
    }
    for (let i = 0; i < out.length; i++) {
      const release = Math.min(1, (out.length - i) / (sampleRate * 0.033))
      out[i] = clip(out[i] * 1.24) * release
    }
    sounds.set(kind, audio)
  }
  // Air alone has no wood click or low thump. Sweep a narrow band of noise
  // in the direction of the arc, with a small whistle near its fastest point.
  const wind = sample('debris').getChannelData(0)
  for (const [key, from, to] of [
    ['swing', 2200, 430],
    ['rise', 390, 2700],
    ['fall', 1450, 185],
  ]) {
    const audio = c.createBuffer(1, Math.round(0.13 * sampleRate), sampleRate)
    const out = audio.getChannelData(0)
    let low = 0,
      band = 0,
      phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length,
        f = from * (to / from) ** t
      const step = 2 * Math.sin((Math.PI * f) / sampleRate)
      low += step * band
      band += step * (wind[i] - low - 0.72 * band)
      phase += (100 + f * 0.088) / sampleRate
      out[i] = clip(4.3 * band + 0.21 * sin(phase)) * Math.sin(Math.PI * t ** 0.6)
    }
    sounds.set(key, audio)
  }
  return sounds
}

export class AudioDeck {
  constructor(options) {
    this.options = options
    this.last = {}
    this.variation = 0
    this.voices = {}
  }
  unlock() {
    try {
      if (!this.c) {
        const c = (this.c = new AudioContext({ latencyHint: 'interactive' }))
        this.buffer = bank(c)
        const limiter = c.createDynamicsCompressor()
        limiter.threshold.value = -11
        limiter.knee.value = 6
        limiter.ratio.value = 7
        limiter.attack.value = 0.002
        limiter.release.value = 0.115
        // Catch transient peaks from simultaneous co-op finishers.
        const ceiling = c.createWaveShaper()
        ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
          const x = i / 1024 - 1
          return Math.abs(x) < 0.65 ? x : Math.sign(x) * (0.65 + 0.23 * clip((Math.abs(x) - 0.65) / 0.23))
        })
        limiter.connect(ceiling)
        ceiling.connect(c.destination)
        this.music = c.createGain()
        this.sfx = c.createGain()
        this.contact = c.createGain()
        this.sounds = contactBank(c)
        this.duck = c.createGain()
        this.music.gain.value = this.sfx.gain.value = 0
        this.music.connect(this.duck)
        this.duck.connect(limiter)
        this.sfx.connect(limiter)
        // Contact samples are already peak-shaped. Bypass the compressor's
        // look-ahead on this path but retain the combined output ceiling.
        this.contact.connect(ceiling)
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
        const out = this.noise.getChannelData(0)
        let seed = 6371
        for (let i = 0; i < out.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          out[i] = seed / 2147483648 - 1
        }
        this.apply(true)
      }
      if (this.c.state === 'suspended' || this.c.state === 'interrupted') this.c.resume().catch(() => {})
    } catch {}
  }
  apply(initial = false) {
    if (!this.c) return
    const o = this.options,
      t = this.c.currentTime
    for (const [bus, amount] of [
      [this.music, o.music * 0.066],
      [this.sfx, o.fx * 0.099],
      [this.contact, Math.min(7, o.fx) * 0.096 + Math.max(0, o.fx - 7) * 0.046],
    ]) {
      const v = o.mute ? 0 : amount
      if (initial) bus.gain.setValueAtTime(v, t)
      else bus.gain.setTargetAtTime(v, t, 0.016)
    }
  }
  // Keep the original oscillator API for short pitch bends and filtered swooshes.
  play(f, end, d, v, w = 'sine', delay = 0, music = false) {
    const c = this.c,
      at = c.currentTime + delay
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(v, at + 0.004)
    gain.gain.exponentialRampToValueAtTime(v * 0.38, at + d * 0.4)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + d)
    gain.connect(music ? this.music : this.sfx)
    let src
    if (w === 'noise') {
      src = c.createBufferSource()
      src.buffer = this.noise
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.84
      filter.frequency.setValueAtTime(f, at)
      filter.frequency.exponentialRampToValueAtTime(end, at + d)
      src.connect(filter)
      filter.connect(gain)
    } else {
      src = c.createOscillator()
      src.type = w
      src.frequency.setValueAtTime(f, at)
      src.frequency.exponentialRampToValueAtTime(end, at + d)
      src.connect(gain)
    }
    src.start(at)
    src.stop(at + d + 0.008)
  }
  drum(name, at, volume, pitch = 1, out = this.sfx) {
    const c = this.c,
      source = c.createBufferSource(),
      gain = c.createGain()
    source.buffer = this.buffer(name)
    source.playbackRate.value = pitch
    gain.gain.value = volume
    source.connect(gain)
    gain.connect(out)
    source.start(at)
  }
  note(name, midi, at, duration, volume, out = this.sfx) {
    const c = this.c,
      source = c.createBufferSource(),
      g = c.createGain()
    const sample = this.buffer(name),
      rate = 2 ** ((midi - instruments[name][0]) / 12)
    source.buffer = sample
    source.playbackRate.value = rate
    const length = Math.min(duration, sample.duration / rate)
    const attack = Math.min(length * 0.17, name === 'pad' ? 0.075 : name === 'reed' ? 0.017 : 0.003)
    const sustain = ['zither', 'keys', 'bell'].includes(name) ? 0.17 : name === 'pad' ? 0.86 : 0.62
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(volume, at + attack)
    g.gain.exponentialRampToValueAtTime(volume * sustain, at + length * 0.77)
    g.gain.linearRampToValueAtTime(0, at + length)
    source.connect(g)
    g.connect(out)
    source.start(at)
    source.stop(at + length + 0.002)
  }
  duckMusic(t, level, hold, release) {
    // A secondary contact must not undo a critical hit or a boss cue.
    if (this.duckUntil > t && this.duckLevel < level) return
    this.duckUntil = t + hold
    this.duckLevel = level
    const g = this.duck.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(level, t, 0.0018)
    g.setTargetAtTime(1, t + hold, release)
  }
  impact(id, detail, t) {
    const c = this.c
    const swing = id === 'swing' || id === 'miss'
    const hit = id === 'hit' || id === 'heavy'
    let kind = id
    if (swing) kind = detail.kind === 'riser' ? 'rise' : detail.kind === 'dive' ? 'fall' : 'swing'
    else if (hit)
      kind = Object.hasOwn(contacts, detail.kind) ? detail.kind : id === 'heavy' ? 'finish' : 'jab'
    else if (id === 'reflect' && detail.kind === 'guard') kind = 'guard'
    const power = Number.isFinite(detail.power)
      ? Math.min(1, Math.max(0, detail.power))
      : id === 'heavy' || kind === 'crit'
        ? 1
        : id === 'hit' || swing
          ? 0.45
          : 0.7
    const slot = swing ? 'air' : id === 'hurt' || id === 'reflect' ? 'reply' : 'hit'
    const prior = this.voices[slot]
    const age = t - (prior?.at ?? -1)
    const rank =
      (kind === 'crit' || kind === 'guard' ? 3 : kind === 'thud' || kind === 'graze' ? 0 : 1) + power
    // A single bat may touch an entire crowd in one simulation step. Keep
    // the strongest outcome while reserving a voice for the player's feedback.
    if (age < 0.026 && prior.rank >= rank) return
    if (age < 0.09) {
      if (age === 0) prior.source.stop(t)
      else prior.gain.gain.setTargetAtTime(0, t, 0.004)
    }
    const air = this.voices.air
    if (!swing && air && t - air.at < 0.12) air.gain.gain.setTargetAtTime(0, t, 0.008)
    const source = c.createBufferSource(),
      gain = c.createGain()
    source.buffer = this.sounds.get(kind)
    const rate = swing
      ? { jab: 1.45, cross: 1.08, finish: 0.82, riser: 1.05, dive: 0.93 }[detail.kind] || 1
      : 1
    source.playbackRate.value = rate * [1, 1.026, 0.981, 1.012][this.variation++ % 4]
    const scale = swing ? 0.33 : kind === 'graze' ? 0.53 : kind === 'thud' ? 0.77 : 1
    // Preserve the gain reduction if a heavier hit replaces a lighter one in
    // the same cluster. Keep a little headroom for an incoming counter-hit.
    const cadence = age < 0.026 ? prior.cadence : age < 0.09 ? 0.66 : 1
    const other = this.voices[slot === 'reply' ? 'hit' : 'reply']
    const simultaneous = !swing && other && t - other.at < 0.045
    if (simultaneous && !other.shared) {
      other.gain.gain.setTargetAtTime(other.level * 0.75, t, 0.001)
      other.shared = true
    }
    const level = scale * (0.51 + 0.39 * power) * cadence
    gain.gain.value = level * (simultaneous ? 0.75 : 1)
    source.connect(gain)
    if ((detail.dir === 1 || detail.dir === -1) && c.createStereoPanner) {
      const pan = c.createStereoPanner()
      pan.pan.value = detail.dir * (swing ? 0.25 : 0.16)
      gain.connect(pan)
      pan.connect(this.contact)
    } else gain.connect(this.contact)
    this.voices[slot] = { at: t, rank, gain, source, cadence, level, shared: !!simultaneous }
    source.start(t)
    if (swing || kind === 'graze') return
    const weight = kind === 'crit' ? 1 : kind === 'guard' ? 0.34 : power
    this.duckMusic(t, 0.89 - weight * 0.34, 0.018 + weight * 0.052, 0.022 + weight * 0.026)
  }
  cue(id, detail = {}) {
    if (!this.c || this.options.mute || !this.options.fx) return
    const t = this.c.currentTime
    if (['hit', 'heavy', 'swing', 'miss', 'hurt', 'reflect', 'bash', 'thud'].includes(id))
      return this.impact(id, detail || {}, t)
    const cooldown = id === 'dialog' ? 0.062 : id === 'warn' ? 0.15 : id === 'move' ? 0.028 : 0.039
    if (t - (this.last[id] ?? -1) < cooldown) return
    this.last[id] = t
    // Briefly make room for the warning and the instant of contact. This
    // changes the music bus only, leaving the user's volume controls intact.
    const feature = ['ult', 'grand', 'ko', 'chapter', 'boss', 'clear'].includes(id)
    const call = ['ready', 'go', 'coin', 'warn'].includes(id)
    if (feature || call)
      this.duckMusic(t, feature ? 0.52 : 0.67, feature ? 0.24 : 0.11, feature ? 0.072 : 0.043)
    const p = this.play.bind(this)
    const drum = (name, v, r = 1, delay = 0) => this.drum(name, t + delay, v, r)
    const noise = (f, to, d, v, delay = 0) => p(f, to, d, v, 'noise', delay)
    const arp = (notes, spacing = 0.065, instrument = 'chip', v = 0.18, len = 0.14) =>
      notes.forEach((n, i) => this.note(instrument, n, t + spacing * i, len, v))
    switch (id) {
      case 'move':
        p(451, 704, 0.054, 0.12, 'triangle')
        break
      case 'coin':
        drum('ping', 0.34, 1.19)
        arp([83, 90, 95], 0.067, 'bell', 0.27, 0.31)
        arp([71, 78, 83], 0.067, 'chip', 0.12, 0.115)
        break
      case 'yes':
        arp([69, 76, 81], 0.052, 'keys', 0.22, 0.14)
        break
      case 'start':
        arp([62, 69, 74, 77], 0.064, 'brass', 0.2, 0.12)
        drum('tom', 0.28)
        break
      case 'wave':
        arp([50, 57, 62], 0.075, 'guitar', 0.25, 0.11)
        break
      case 'go':
        arp([74, 81], 0.084, 'brass', 0.22, 0.15)
        drum('rim', 0.33, 1.16)
        drum('rim', 0.29, 1.4, 0.08)
        break
      case 'boss':
        drum('crash', 0.4, 0.76)
        drum('slam', 0.72, 0.82)
        arp([44, 45, 44, 32], 0.165, 'growl', 0.36, 0.23)
        arp([56, 57, 56, 44], 0.165, 'brass', 0.17, 0.2)
        break
      case 'back':
        arp([72, 64], 0.05, 'keys', 0.2)
        break
      case 'dialog':
        p(320, 217, 0.049, 0.105, 'triangle')
        drum('rim', 0.075, 1.6)
        break
      case 'chapter':
        drum('tom', 0.44, 0.85)
        drum('rim', 0.28, 1.1, 0.15)
        drum('tom', 0.39, 1.1, 0.26)
        arp([62, 69, 72, 74], 0.105, 'zither', 0.24, 0.36)
        break
      case 'ready':
        arp([74, 77, 81, 86], 0.061, 'bell', 0.26, 0.35)
        break
      case 'loot':
        arp([79, 86], 0.055, 'bell', 0.24, 0.23)
        break
      case 'clear':
        drum('crash', 0.28, 1.2)
        arp([62, 66, 69, 74, 78, 81, 86], 0.085, 'brass', 0.185, 0.16)
        arp([50, 54, 57, 62, 66, 69, 74], 0.085, 'keys', 0.25, 0.26)
        break
      case 'lost':
        arp([66, 65, 61, 59, 54, 47], 0.175, 'keys', 0.25, 0.38)
        arp([54, 53, 49, 47, 42, 35], 0.175, 'bass', 0.2, 0.37)
        break
      case 'grab':
        noise(2100, 340, 0.11, 0.4)
        drum('rim', 0.43, 0.72)
        drum('wood', 0.38, 0.83, 0.04)
        break
      case 'throw':
        noise(450, 3100, 0.18, 0.57)
        noise(2800, 170, 0.25, 0.41, 0.09)
        p(122, 382, 0.19, 0.2, 'triangle')
        break
      case 'break':
        drum('wood', 0.66, 1.13)
        drum('debris', 0.67)
        drum('wood', 0.43, 0.78, 0.053)
        drum('rim', 0.26, 1.24, 0.086)
        drum('slam', 0.47, 0.93)
        break
      case 'grand':
        drum('slam', 0.68, 0.81)
        drum('ping', 0.44, 1.16, 0.035)
        arp([57, 62, 66, 69, 74, 81], 0.052, 'brass', 0.21, 0.22)
        arp([74, 78, 81, 86], 0.086, 'bell', 0.18, 0.28)
        break
      case 'ko':
        drum('slam', 0.87, 0.77)
        drum('crash', 0.46, 0.73, 0.014)
        drum('ping', 0.35, 0.75, 0.04)
        p(124, 27, 0.48, 0.29)
        arp([62, 57, 50], 0.09, 'brass', 0.23, 0.17)
        break
      case 'jump':
        p(178, 512, 0.15, 0.2, 'triangle')
        break
      case 'dash':
        noise(260, 4700, 0.15, 0.49)
        noise(2440, 360, 0.14, 0.3, 0.034)
        break
      case 'warn':
        arp([70, 76], 0.082, 'chip', 0.16, 0.085)
        drum('rim', 0.3, 1.37)
        break
      case 'orb':
        p(750, 144, 0.29, 0.21, 'triangle')
        noise(3310, 450, 0.22, 0.23)
        break
      case 'ult':
        drum('crash', 0.53, 0.76)
        noise(184, 3450, 0.63, 0.77)
        p(51, 307, 0.5, 0.27, 'sawtooth')
        arp([50, 57, 62, 65, 69, 74], 0.084, 'brass', 0.27, 0.24)
        drum('slam', 0.89, 0.79, 0.48)
        drum('debris', 0.39, 0.77, 0.5)
        break
    }
  }

  switchTrack(song, now) {
    const c = this.c
    // Per-song output isolates notes already scheduled just before a pause.
    if (this.track) this.track.gain.setTargetAtTime(0, now, 0.014)
    if (song === -1 && this.song >= 0) this.hold = { song: this.song, step: this.step }
    this.song = song
    this.next = now
    this.step = this.hold?.song === song ? this.hold.step : 0
    this.track = null
    if (song < 0) return
    this.hold = null
    const track = (this.track = c.createGain())
    track.connect(this.music)
    track.gain.setValueAtTime(0.6, now)
    track.gain.linearRampToValueAtTime(1, now + 0.054)
    const lead = (this.lead = c.createGain()),
      echo = c.createDelay(0.75),
      wet = c.createGain()
    echo.delayTime.value = 45 / songs[song][0]
    wet.gain.value = song === 10 ? 0.27 : 0.16
    lead.connect(track)
    lead.connect(echo)
    echo.connect(wet)
    wet.connect(track)
  }
  tick(song) {
    if (!this.c || this.c.state !== 'running') return
    const now = this.c.currentTime
    if (!songs[song]) song = -1
    if (song !== this.song) this.switchTrack(song, now)
    if (song < 0 || !this.options.music || this.options.mute) return
    const tune = songs[song],
      d = 15 / tune[0]
    if (this.next < now - 0.14) this.next = now
    while (this.next < now + 0.11) {
      this.sequence(tune, this.step++, Math.max(now, this.next), d)
      this.next += d
    }
  }
  sequence(tune, i, at, d) {
    const [, root, lead, groove, mode, changes, phrases] = tune
    const beat = i % 16,
      bar = Math.floor(i / 16) % 16,
      digit = beat.toString(16)
    const [kick, snare, bass] = grooves[groove]
    const power = ['stomp', 'final', 'drive'].includes(groove)
    const ritual = ['ritual', 'chase'].includes(groove)
    const quiet = groove === 'night',
      soft = quiet || groove === 'sunrise'
    const chord = Number(changes[bar % 8])
    const noteAt = (degree, oct = 0) => {
      const idx = degree - 1
      return root + scales[mode][idx % 7] + (oct + Math.floor(idx / 7)) * 12
    }
    if (beat % 2 && ['swing', 'funk', 'ritual'].includes(groove)) at += d * 0.12
    const drum = (name, v, pitch = 1) => this.drum(name, at, v, pitch, this.track)
    const note = (name, midi, len, v, out = this.track) => this.note(name, midi, at, len * d, v, out)
    const fill = bar % 4 === 3 && beat >= 12
    if (kick.includes(digit))
      drum(quiet ? 'tom' : 'kick', quiet ? 0.19 : power ? 0.74 : 0.65, quiet ? 0.67 : ritual ? 0.91 : 1)
    if (snare.includes(digit)) {
      drum(ritual ? 'rim' : 'snare', ritual ? 0.56 : soft ? 0.31 : 0.53, groove === 'stomp' ? 0.78 : 1)
      if (power) drum('rim', 0.33, 0.83)
    }
    if (ritual && '03a'.includes(digit)) drum('tom', 0.38, beat === 3 ? 1.45 : 0.89)
    if (!quiet && (beat % 2 === 0 || groove === 'final' || groove === 'rail')) {
      const open = beat === 14 || (groove === 'dance' && beat % 4 === 2)
      drum(open ? 'open' : 'hat', open ? 0.19 : beat % 4 === 2 ? 0.18 : 0.095, 1 + (bar % 3) * 0.038)
    }
    if (!quiet && bar % 4 === 0 && !beat) drum('crash', power ? 0.27 : 0.18)
    if (fill && (power || beat % 2 === 1) && !quiet) drum('tom', 0.36, 1.68 - (beat - 12) * 0.31)
    if (bass.includes(digit)) {
      const walking = beat === 14 || beat === 11
      const jump = beat === 6 || beat === 15
      note(
        power ? 'growl' : 'bass',
        noteAt(chord) + (walking ? 7 : jump ? 12 : 0),
        quiet ? 6 : 1.95,
        power ? 0.46 : quiet ? 0.19 : 0.42
      )
    }
    // Stabs on the offbeats trade places with long pads for the second phrase.
    const sustained = soft || ritual || bar % 4 === 2
    if (sustained ? beat % 8 === 0 : beat === 2 || beat === 7 || beat === 10) {
      for (const interval of [0, 2, 4]) {
        const midi = noteAt(chord + interval, 1)
        note(
          sustained ? 'pad' : power ? 'guitar' : 'keys',
          midi,
          sustained ? 8.6 : 1.65,
          sustained ? 0.14 : 0.12
        )
      }
    }
    if ((bar >= 8 || groove === 'dance') && beat % 4 === 2 && !quiet) {
      const degree = chord + [0, 4, 2, 4][beat >> 2]
      note(ritual ? 'zither' : 'bell', noteAt(degree, 2), 1.68, 0.087)
    }
    const phrase = phrases[[0, 1, 2, 3, 0, 2, 1, 3][bar % 8]]
    const ch = phrase[beat]
    if (!ch || ch === '.' || ch === '-') return
    let len = 1
    while (phrase[beat + len] === '-') len++
    if (phrase[beat + len] === '.') len += 0.72
    const degree = parseInt(ch, 16)
    const voice = bar >= 8 && bar % 4 === 2 ? (power ? 'guitar' : ritual ? 'zither' : 'keys') : lead
    const v =
      voice === 'reed' ? 0.237 : voice === 'guitar' ? 0.21 : voice === 'zither' ? 0.32 : quiet ? 0.21 : 0.255
    note(voice, noteAt(degree, 2), len * (quiet ? 1.37 : 1.04), v, this.lead)
    if ((bar >= 8 || groove === 'final') && beat % 4 === 0 && !quiet)
      note(power ? 'brass' : 'chip', noteAt(degree, 1), len, 0.098)
  }
}
