// The street score keeps its bass line and place in the bar. Each turn
// revoices the melody and gives the drum part to another set of hands.
// On the festival road four beats each split in three, inspired by
// gutgeori. It is an original accompaniment to a straight chiptune tune.
// D both heads, g open palm, t stick, r rolled stick, b brass, p pottery,
// w water, m metal, k boot, s clap. Dots rest. The last beat can answer.
const rhythm = (bar, answer, duty, pluck = false) => ({
  strokes: bar.split(' '),
  answer,
  duty,
  pluck,
})
export const ARRANGEMENTS = {
  jar: rhythm('D.p ..t g.p .tp', 'ppr', 0.25, true),
  light: rhythm('g.. .tr ..t g.b', '.tt', 0.5),
  beat: rhythm('D.t .rg g.t .rt', 'trb', 0.125),
  pin: rhythm('k..k s..s k.k. s.t.', 'ss.s', 0.5),
  train: rhythm('km.m ..m. kg.m .mm.', 'tm.m', 0.125, true),
  signal: rhythm('Db.k s.k. gm.k s.m.', 'smtm', 0.25),
  wave: rhythm('D.. ..w g.t w..', '.rw', 0.5),
  moon: rhythm('g.w ... g.. .wt', 'w.w', 0.125, true),
  lift: rhythm('g..m t... k..m t.m.', '.mmt', 0.5, true),
  steel: rhythm('km.k .t.m kg.m s..t', 'smtr', 0.125),
  cairn: rhythm('g.. .pt g.. t.b', 'ptt', 0.25, true),
  peak: rhythm('D.g trt D.b gtt', 'trb', 0.5),
}

function strike(c, code, t, power) {
  if (code === '.') return
  const tone = (hz, d, v, to, type = 'sine') =>
    c.tone(c.mus, t, hz, d, power * v, { type, slide: to, decay: d * 0.22, sustain: 0.12, release: d * 0.32 })
  const skin = (f, d, v) => c.noise(c.mus, t, d, v * power, { f, filter: 'bandpass', q: 1.45 })
  switch (code) {
    case 'D':
    case 'g':
      tone(138, 0.19, 0.46, 76)
      tone(237, 0.08, 0.14, 153, 'tri')
      skin(855, 0.052, 0.16)
      if (code === 'D') strike(c, 't', t, power * 0.9)
      break
    case 'r':
      strike(c, 't', t, power * 0.62)
      strike(c, 't', t + 0.038, power * 0.39)
      break
    case 't':
      tone(405, 0.078, 0.25, 242, 'tri')
      skin(2450, 0.082, 0.26)
      break
    case 'b':
      tone(491, 0.51, 0.1, 465)
      tone(747, 0.45, 0.081, 704)
      tone(1317, 0.25, 0.047, 1282)
      skin(3000, 0.16, 0.095)
      break
    case 'p':
      tone(337, 0.11, 0.17, 319)
      tone(813, 0.074, 0.11, 802)
      skin(1200, 0.03, 0.11)
      break
    case 'w':
      tone(380, 0.082, 0.12, 710)
      skin(2900, 0.16, 0.078)
      break
    case 'm':
      tone(566, 0.071, 0.13, 479, 'tri')
      tone(1814, 0.052, 0.052, 1604)
      skin(3840, 0.08, 0.16)
      break
    case 'k':
      tone(153, 0.18, 0.58, 47)
      skin(1780, 0.035, 0.16)
      break
    case 's':
      skin(2910, 0.14, 0.24)
      c.noise(c.mus, t + 0.019, 0.074, 0.21 * power, { f: 2060, filter: 'bandpass' })
      tone(227, 0.061, 0.14, 174, 'tri')
  }
}

export function playRoadBeat(chip, arrangement, step, time, dt) {
  const beat = (step >> 2) % 4
  const bar = step >> 4
  const part = beat === 3 && bar % 4 === 3 ? arrangement.answer : arrangement.strokes[beat]
  for (let i = 0; i < part.length; i++) {
    const power = !i ? (beat === 0 ? 1 : 0.86) : i % 2 ? 0.64 : 0.77
    strike(chip, part[i], time + (dt * 4 * i) / part.length, power)
  }
}
