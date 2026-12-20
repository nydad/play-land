// Original chiptune score. Tokens are NOTE:length in 16th steps, r = rest.
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const idx = (n) => {
  const m = /^([A-G]#?)(-?\d)$/.exec(n)
  return NAMES.indexOf(m[1]) + (+m[2] + 1) * 12
}
const nm = (i) => NAMES[((i % 12) + 12) % 12] + (Math.floor(i / 12) - 1)
const up = (n, s) => nm(idx(n) + s)
const rep = (s, k) => Array(k).fill(s).join(' ')

// bass figures from a root note at octave 2
const drive = (r) => rep(`${r}:2 ${up(r, 12)}:2`, 4)
const gallop = (r) => rep(`${r}:1 ${r}:1 ${up(r, 12)}:1 ${r}:1`, 4)
const heavy = (r, third = 3) =>
  `${r}:2 ${up(r, 12)}:1 ${r}:1 r:2 ${r}:2 ${up(r, 12)}:2 ${up(r, 10)}:2 ${up(r, 7)}:2 ${up(r, third)}:2`
const walk = (r) => `${r}:4 r:2 ${r}:2 ${up(r, 7)}:4 ${up(r, 4)}:4`
const stab = (a, b) => `r:2 ${a}:1 r:1 r:2 ${b}:1 r:1 r:2 ${a}:1 r:1 r:2 ${b}:1 r:1`

export const TRACKS = {
  title: {
    bpm: 132,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'A4:4 E5:4 D5:2 C5:2 B4:2 C5:2',
        'A4:6 C5:2 F5:4 E5:4',
        'D5:4 G5:4 F5:2 E5:2 D5:2 B4:2',
        'E5:8 G#4:4 B4:4',
        'A4:4 E5:4 A5:4 G5:2 E5:2',
        'F5:6 E5:2 C5:4 A4:4',
        'B4:4 D5:4 G5:4 F5:2 D5:2',
        'E5:12 r:4',
      ],
      harm: ['C5:16 A4:16 B4:16 G#4:16', 'C5:16 A4:16 D5:16 B4:16'],
      bass: [
        drive('A1'),
        drive('F1'),
        drive('G1'),
        drive('E1'),
        drive('A1'),
        drive('F1'),
        drive('G1'),
        drive('E1'),
      ],
      drum: 'k.h.s.h.k.k.s.h.'.repeat(7) + 'k.h.s.h.s.s.ssss',
    },
  },
  act1: {
    bpm: 150,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'r:2 D5:2 F5:2 G5:2 A5:4 G5:2 F5:2',
        'G5:2 A5:2 C6:2 A5:2 G5:4 F5:2 D5:2',
        'F5:4 D5:2 F5:2 G5:4 A5:2 G5:2',
        'E5:6 C5:2 E5:2 G5:2 E5:4',
        'r:2 D5:2 F5:2 G5:2 A5:2 C6:2 D6:4',
        'C6:2 A5:2 G5:2 A5:2 F5:4 D5:4',
        'D5:2 F5:2 A#5:4 A5:2 G5:2 F5:4',
        'E5:4 C#5:4 E5:2 G5:2 A5:4',
      ],
      harm: [
        stab('F4', 'A4'),
        stab('F4', 'A4'),
        stab('D4', 'F4'),
        stab('E4', 'G4'),
        stab('F4', 'A4'),
        stab('F4', 'A4'),
        stab('D4', 'F4'),
        stab('C#4', 'E4'),
      ],
      bass: [
        heavy('D2'),
        heavy('D2'),
        heavy('A#1', 4),
        heavy('C2', 4),
        heavy('D2'),
        heavy('D2'),
        heavy('A#1', 4),
        heavy('A1', 4),
      ],
      drum: 'k..hs..hk.k.s.h.'.repeat(7) + 'k..hs..hk.s.ssss',
    },
  },
  act2: {
    bpm: 160,
    inst: { lead: 0.5, harm: 0.125 },
    ch: {
      lead: [
        'B4:2 E5:2 G5:2 B5:4 A5:2 G5:2 F#5:2',
        'G5:4 E5:4 C5:2 E5:2 G5:4',
        'F#5:2 A5:2 D6:4 C6:2 A5:2 F#5:4',
        'D#5:4 F#5:4 B5:6 r:2',
        'E5:2 G5:2 B5:2 E6:4 D6:2 B5:2 G5:2',
        'C6:4 B5:2 G5:2 E5:4 G5:4',
        'A5:2 C6:2 E6:4 D6:2 C6:2 A5:4',
        'B5:4 A5:2 F#5:2 D#5:8',
      ],
      harm: 'G4:16 E4:16 F#4:16 D#4:16 G4:16 E4:16 C5:16 D#4:16',
      bass: [
        gallop('E2'),
        gallop('C2'),
        gallop('D2'),
        gallop('B1'),
        gallop('E2'),
        gallop('C2'),
        gallop('A1'),
        gallop('B1'),
      ],
      drum: 'k.hhs.hhk.hhs.hk'.repeat(7) + 'k.hhs.hhs.s.sscc',
    },
  },
  act3: {
    bpm: 156,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'C5:2 D#5:2 G5:4 F5:2 D#5:2 C5:4',
        'D#5:4 C5:2 D#5:2 G#5:6 G5:2',
        'F5:4 D5:2 F5:2 A#5:4 G#5:2 G5:2',
        'G5:4 D5:4 B4:4 D5:4',
        'C6:4 A#5:2 G5:2 A#5:2 C6:2 D#6:4',
        'D#6:2 C6:2 G#5:4 C6:2 A#5:2 G#5:4',
        'F5:2 G#5:2 C6:4 A#5:2 G#5:2 F5:4',
        'G5:4 B5:4 D6:6 r:2',
      ],
      harm: [
        stab('D#4', 'G4'),
        stab('C4', 'D#4'),
        stab('D4', 'F4'),
        stab('B3', 'D4'),
        stab('D#4', 'G4'),
        stab('C4', 'D#4'),
        stab('C4', 'G#4'),
        stab('B3', 'D4'),
      ],
      bass: [
        heavy('C2'),
        heavy('G#1', 4),
        heavy('A#1', 4),
        heavy('G1', 4),
        heavy('C2'),
        heavy('G#1', 4),
        heavy('F1'),
        heavy('G1', 4),
      ],
      drum:
        'k.h.s.hkk.h.s.h.'.repeat(3) + 'k.h.s.hkk.hss.ss' + 'k.h.s.hkk.h.s.h.'.repeat(3) + 'k.s.s.sstttt.cc.',
    },
  },
  boss: {
    bpm: 168,
    inst: { lead: 0.125, harm: 0.25 },
    ch: {
      lead: [
        'A5:2 r:2 A5:2 G#5:2 A5:4 E5:4',
        'F5:4 E5:2 D#5:2 E5:8',
        'A5:2 r:2 A5:2 G#5:2 A5:2 C6:2 B5:2 G#5:2',
        'A5:4 E6:4 D#6:4 E6:4',
        'C6:2 B5:2 A5:2 G#5:2 F5:4 D#5:4',
        'E5:4 F5:2 G#5:2 B5:4 D6:4',
        'C6:2 B5:2 A5:2 G#5:2 A5:2 B5:2 C6:2 D6:2',
        'E6:8 E5:8',
      ],
      harm: 'C5:16 B4:16 C5:16 C5:16 A4:16 G#4:16 E5:16 G#4:16',
      bass: [
        'A1:2 A2:2 A1:2 G#2:2 A1:2 A2:2 A1:2 C3:2',
        'A1:2 A2:2 A1:2 G#2:2 A1:2 F2:2 E2:2 D#2:2',
        'A1:2 A2:2 A1:2 G#2:2 A1:2 A2:2 A1:2 C3:2',
        'A1:2 A2:2 A1:2 G#2:2 A1:2 F2:2 E2:2 D#2:2',
        'F1:2 F2:2 F1:2 E2:2 F1:2 F2:2 F1:2 A2:2',
        'E1:2 E2:2 E1:2 D#2:2 E1:2 E2:2 G#2:2 B2:2',
        'F1:2 F2:2 F1:2 E2:2 F1:2 F2:2 F1:2 A2:2',
        'E1:2 E2:2 E1:2 E2:2 E1:2 E2:2 E1:2 E2:2',
      ],
      drum: 'k.hsk.hskkhsk.hs'.repeat(7) + 'kkhskkhsssssttcc',
    },
  },
  final: {
    bpm: 174,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'C5:2 C5:2 D#5:2 C5:2 G5:4 F#5:2 F5:2',
        'D#5:4 D5:2 C5:2 D5:8',
        'C5:2 C5:2 D#5:2 C5:2 A#5:4 G#5:2 G5:2',
        'G#5:4 G5:2 F5:2 G5:8',
        'C6:2 A#5:2 G#5:2 G5:2 F5:2 D#5:2 F5:2 G5:2',
        'G#5:4 C6:4 D#6:8',
        'D6:2 C6:2 B5:2 G5:2 F5:2 D5:2 B4:2 D5:2',
        'C5:4 G5:4 C6:8',
      ],
      harm: 'D#4:16 D4:16 D#4:16 D#4:16 C4:16 C4:16 D4:16 D#4:16',
      bass: [
        heavy('C2'),
        heavy('G1', 4),
        heavy('C2'),
        heavy('G#1', 4),
        heavy('F1'),
        heavy('G#1', 4),
        heavy('G1', 4),
        heavy('C2'),
      ],
      drum: 'kkhsk.hskkhsk.hs'.repeat(7) + 'kkhskkhsssssttcc',
    },
  },
  calm: {
    bpm: 96,
    inst: { lead: 0.5, harm: 0.25 },
    ch: {
      lead: [
        'A5:4 C6:4 E5:8',
        'G5:4 B5:2 D6:2 E5:8',
        'F5:4 A5:4 C6:4 A5:4',
        'G5:6 E5:2 C5:8',
        'r:16',
        'G5:4 B5:2 D6:2 E6:8',
        'D6:4 C6:4 A5:4 F5:4',
        'E5:6 D5:2 C5:8',
      ],
      harm: 'E4:16 D4:16 C4:16 E4:16 E4:16 D4:16 C4:16 E4:16',
      bass: [walk('F2'), walk('E2'), walk('D2'), walk('C2'), walk('F2'), walk('E2'), walk('D2'), walk('C2')],
      drum: 'k...s..kk...s...'.repeat(4) + 'k...s..kk...s.h.'.repeat(3) + 'k...s..kk.s.s.ss',
    },
  },
  map: {
    bpm: 110,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'E5:2 r:2 E5:2 G5:2 A5:4 r:4',
        'G5:2 r:2 G5:2 E5:2 D5:4 r:4',
        'E5:2 r:2 E5:2 G5:2 A5:2 C6:2 D6:4',
        'C6:4 A5:4 G5:8',
      ],
      harm: 'C5:16 B4:16 C5:16 B4:16',
      bass: [walk('A1'), walk('G1'), walk('F1'), walk('E1')],
      drum: 'k..hs..hk.h.s..h'.repeat(4),
    },
  },
  clear: {
    bpm: 150,
    loop: false,
    inst: { lead: 0.25 },
    ch: {
      lead: 'C5:2 E5:2 G5:2 C6:6 A#5:2 C6:2 D6:2 E6:12 r:6',
      harm: 'G4:2 C5:2 E5:2 G5:6 F5:2 G5:2 A#5:2 C6:12 r:6',
      bass: 'C3:6 G2:6 A#2:6 C3:12 r:6',
      drum: 'k.s.k.s.k.sssk.k...c.........',
    },
  },
  bossclear: {
    bpm: 140,
    loop: false,
    inst: { lead: 0.25 },
    ch: {
      lead: 'G4:2 C5:2 E5:2 G5:4 E5:2 G5:2 A5:2 B5:2 C6:16 r:4',
      harm: 'E4:2 G4:2 C5:2 E5:4 C5:2 E5:2 F5:2 G5:2 E5:16 r:4',
      bass: 'C3:4 C3:4 C3:4 F2:4 G2:4 C3:16 r:4',
      drum: 'k.h.k.h.k.s.s.sscc..........',
    },
  },
  gameover: {
    bpm: 88,
    loop: false,
    inst: { lead: 0.5 },
    ch: {
      lead: 'E5:4 D#5:4 D5:4 C#5:4 C5:16 r:8',
      harm: 'C5:4 B4:4 A#4:4 A4:4 G#4:16 r:8',
      bass: 'A2:8 G#2:8 A1:16 r:8',
    },
  },
  ending: {
    bpm: 112,
    inst: { lead: 0.25, harm: 0.125 },
    ch: {
      lead: [
        'E5:4 G5:4 C6:4 B5:2 G5:2',
        'A5:6 G5:2 E5:4 G5:4',
        'F5:4 A5:4 D6:4 C6:2 A5:2',
        'G5:12 r:4',
        'E5:4 G5:4 C6:4 D6:2 E6:2',
        'F6:6 E6:2 D6:4 C6:4',
        'A5:4 C6:4 B5:4 G5:4',
        'C6:12 r:4',
      ],
      harm: 'C5:16 C5:16 A4:16 B4:16 C5:16 A5:16 F5:16 E5:16',
      bass: [
        drive('C2'),
        drive('A1'),
        drive('D2'),
        drive('G1'),
        drive('C2'),
        drive('F1'),
        drive('G1'),
        drive('C2'),
      ],
      drum: 'k.h.s.h.k.h.s.hh'.repeat(8),
    },
  },
}

// Eight-bar phrases. A trailing + in a bass chart marks a major third.
// The three new district tunes and the answering sections have their own
// rhythm sections. Keep the two melodic voices out of the low drum range.
const grooves = {
  market: 'k..hs..hk.k.s.h.',
  neon: 'k.hks.hok..hs.hh',
  train: 'k.hhs.hhk.hhs.hk',
  lotus: 'k..h..t.s..h..t.',
  steel: 'k.hs..k.k.h.s.tk',
  keep: 'k.t.k.s.tk..s.tt',
}
function phrase(style, chart, lead) {
  const harm = [],
    bass = []
  for (const chord of chart.split(' ')) {
    const r = chord.replace('+', ''),
      major = chord.endsWith('+')
    const third = major ? 4 : 3,
      low = up(r, 7),
      oct = up(r, 12)
    const a = up(r, 24 + third),
      b = up(r, 31),
      c = up(r, 24)
    switch (style) {
      case 'neon':
        bass.push(`${r}:2 r:1 ${oct}:1 r:1 ${low}:1 ${r}:2 r:2 ${oct}:2 ${low}:1 r:1 ${oct}:2`)
        harm.push(`r:3 ${a} r:2 ${b}:2 r:2 ${a} r:2 ${c}:2 r`)
        break
      case 'lotus':
        bass.push(`${r}:5 r ${low}:5 r ${oct}:3 r`)
        harm.push(`r:2 ${c} ${b}:3 r:2 ${a} ${b}:3 ${c}:2 r:2`)
        break
      case 'keep':
        bass.push(`${r}:3 r ${r}:2 ${oct}:2 ${r}:3 r ${low}:2 ${oct}:2`)
        harm.push(`${c}:6 ${a}:2 ${b}:6 r:2`)
        break
      case 'train':
        bass.push(gallop(r))
        harm.push(`${a}:6 ${b}:2 ${c}:8`)
        break
      case 'steel':
        bass.push(`${r}:2 ${r} r ${oct}:4 ${r}:2 ${low}:2 ${r}:2 r:2`)
        harm.push(`${c}:2 r:2 ${a}:3 r ${b}:2 r:2 ${a}:3 r`)
        break
      default:
        bass.push(heavy(r, third))
        harm.push(stab(a, b))
    }
  }
  return { lead, harm, bass, drum: grooves[style].repeat(7) + grooves[style].slice(0, 8) + 's.hst.tc' }
}
const neon = phrase('neon', 'F#2 D2+ E2+ C#2+ F#2 A1+ B1 C#2+', [
  'F#4:2 r C#5 E5:3 r F#5:2 E5 C#5 r:2 A4:2',
  'D5:3 A4 F#4:2 A4:2 r D5 E5:2 F#5:2 r:2',
  'E5:3 B4 r:2 G#4:2 B4:2 C#5:2 E5:3 r',
  'F5:2 G#5 F5 r C#5:3 r:4 C#4:2 F4:2',
  'F#4:2 r C#5 E5:3 r A5:2 G#5 F#5 r:2 E5:2',
  'C#5:3 B4 A4:2 E5:2 r A4 C#5:2 E5:2 r:2',
  'D5:3 C#5 r:2 B4:2 F#4:2 A4:2 B4:3 r',
  'C#5:2 D5 C#5 r G#4:3 F4:4 r:4',
])
const lotus = phrase('lotus', 'A1 A1 G1+ E2 A1 C2+ D2 E2+', [
  'A4:5 C5 D5:4 E5:2 A5:3 G5',
  'E5:6 D5:2 C5:2 D5:2 A4:4',
  'G4:3 A4:2 C5 D5:6 G5:4',
  'E5:10 r:4 D5 E5',
  'A5:5 G5 E5:4 D5:2 E5:3 G5',
  'C6:6 G5:2 E5:2 D5:2 C5:4',
  'D5:3 E5:2 G5 A5:6 E5:4',
  'G#4:4 B4:2 E5:6 r:4',
])
const keep = phrase('keep', 'G1 G1 D#2+ D2+ G1 F2+ D#2+ D2+', [
  'G4:3 G4 D5:2 A#4:2 G4:4 r:2 D4:2',
  'G4:3 A#4 D5:2 G5:2 F5:4 D5:4',
  'D#5:6 A#4:2 G4:2 A#4:2 C5:4',
  'D5:4 A4:4 F#4:6 r:2',
  'G4:3 G4 D5:2 A#4:2 G4:2 A#4:2 D5:4',
  'C5:3 D5 F5:2 A5:2 G5:4 F5:4',
  'D#5:6 G5:2 F5:2 D#5:2 A#4:4',
  'A4:4 D5:2 C5:2 A4:2 F#4:2 D4:4',
])
// Second themes, in order from Euljiro to Inwangsan.
const answers = [
  phrase('market', 'G1 A1+ D2 F2+ G1 A#1+ A1+ A1+', [
    'A#4:3 A4 G4:2 D5:4 A#4:4 G4:2',
    'E5:3 C#5 A4:2 E5:4 G5:4 E5:2',
    'F5:6 D5:2 A4:2 D5:2 E5:2 F5:2',
    'C5:4 A4:2 G4:2 F4:4 r:4',
    'G4:3 A#4 D5:2 G5:4 F5:4 D5:2',
    'F5:3 A#5 A5:2 F5:4 D5:4 F5:2',
    'E5:4 A4:2 C#5:2 E5:2 A5:2 G5:4',
    'E5:8 C#5:4 r:4',
  ]),
  phrase('neon', 'D2+ E2+ A1+ F#2 D2+ E2+ B1 C#2+', [
    'r:3 F#5:3 E5:2 D5:3 A4:3 F#4:2',
    'r:3 G#5:3 F#5:2 E5:3 B4:3 G#4:2',
    'A4:4 E5:2 r C#5:3 B4:4 A4:2',
    'F#4:4 r:2 C#4:2 F#4:2 A4:2 C#5:4',
    'D5:2 r F#5:3 A5:2 D6:3 A5:3 F#5:2',
    'E5:2 r G#5:3 B5:2 E6:3 B5:3 G#5:2',
    'F#5:4 B4:2 r D5:3 C#5:4 B4:2',
    'G#4:2 r F4:2 r C#4:6 r:4',
  ]),
  phrase('train', 'A1 G1+ C2+ B1+ A1 G1+ F#2 B1+', [
    'E4:2 A4:2 E5:8 C5:4',
    'D4:2 G4:2 D5:8 B4:4',
    'C5:4 E5:2 D5:2 C5:2 B4:2 G4:4',
    'B4:2 D#5:2 F#5:4 B5:4 r:4',
    'C5:2 B4:2 A4:2 E5:2 A5:4 E5:4',
    'B4:2 A4:2 G4:2 D5:2 G5:4 D5:4',
    'A4:2 C#5:2 E5:4 C#5:2 A4:2 F#4:4',
    'B4:6 D#5:2 F#5:6 r:2',
  ]),
  phrase('lotus', 'D2 G1+ C2+ A1 D2 G1+ E2 E2+', [
    'r:3 D4:2 A4 D5:6 F5:4',
    'G5:5 F5 D5:4 C5:2 B4:4',
    'r:3 C4:2 G4 C5:6 E5:4',
    'D5:5 E5 C5:6 A4:4',
    'r:3 D5:2 F5 A5:6 C6:4',
    'B5:5 D5 G5:4 E5:2 D5:4',
    'E5:6 B4:6 G4:4',
    'E4:4 B4:2 G#4:6 r:4',
  ]),
  phrase('steel', 'F1 C2 G#1+ A#1+ F1 G#1+ D2 G1+', [
    'C5:2 G#4:2 F4:4 F4:2 G#4:4 C5:2',
    'G4:2 D#4:2 C4:4 C5:2 D#5:4 G5:2',
    'G#5:4 D#5:4 C5:6 A#4:2',
    'D5:2 C5:2 A#4:2 F4:2 D4:6 r:2',
    'C5:2 G#4:2 F4:4 F5:2 G#5:4 F5:2',
    'D#5:2 C5:2 G#4:4 C5:2 D#5:4 G#5:2',
    'A5:4 F5:4 D5:4 A4:4',
    'B4:2 C5:2 D5:2 B4:2 G4:4 r:4',
  ]),
  phrase('keep', 'C2 D2+ D#2+ G1 C2 F2+ D2+ D2+', [
    'D#5:4 G5:6 F5:2 D#5:4',
    'D5:4 A4:6 F#4:2 D4:4',
    'D#4:2 G4:2 A#4:4 D#5:4 D5:4',
    'A#4:4 A4:4 G4:6 r:2',
    'G4:4 C5:2 D#5:4 G5:2 A#5:4',
    'A5:4 F5:2 C5:4 A4:2 C5:4',
    'D5:2 D5:2 F#5:2 D5:2 A5:6 C6:2',
    'A5:4 F#5:4 D5:4 r:4',
  ]),
]

// Each passage lasts eight bars. Leave space for the bat and the room
// during the bass solo and move the melody down for the drum break.
function tune(line, steps) {
  const src = Array.isArray(line) ? line.join(' ') : line
  return src.replace(/[A-G]#?-?\d/g, (note) => up(note, steps))
}
const silence = 'r:128'
function parts(...sections) {
  const score = {}
  for (const ch of ['lead', 'harm', 'bass', 'drum'])
    score[ch] = sections
      .map((section) => (Array.isArray(section[ch]) ? section[ch].join(' ') : section[ch]))
      .join(' ')
  return score
}
const districts = [
  ['act1', TRACKS.act1, 5],
  ['neon', { ch: neon, bpm: 142, inst: { lead: 0.125, harm: 0.25, gate: 0.72 } }, -3],
  ['act2', TRACKS.act2, -5],
  ['lotus', { ch: lotus, bpm: 124, inst: { lead: 0.5, harm: 0.25, pluck: true } }, 0],
  ['act3', TRACKS.act3, 3],
  ['keep', { ch: keep, bpm: 136, inst: { lead: 0.25, harm: 0.5 } }, -5],
]
for (const [i, [id, theme, key]] of districts.entries()) {
  const a = theme.ch,
    b = answers[i]
  const pulse = { ...a, lead: silence, harm: tune(a.lead, -12), drum: a.drum.replace(/[oh]/g, '.') }
  const breakbeat = { ...b, lead: tune(b.lead, -12), harm: silence, drum: b.drum.replace(/s/g, 't') }
  const solo = { ...b, lead: silence, harm: b.harm, drum: a.drum }
  const returnA = { ...a, lead: tune(a.lead, -12), harm: tune(a.harm, 12), drum: b.drum }
  const lastB = { ...b, drum: a.drum, harm: tune(b.lead, -12) }
  const coda = {
    ...pulse,
    harm: a.harm,
    lead: tune(a.lead, -12),
    drum: b.drum.replace(/h/g, '.').slice(0, 120) + 't.ts.ss.',
  }
  TRACKS[id] = { ...theme, ch: parts(a, b, pulse, breakbeat, returnA, solo, lastB, coda) }
  // Call and response: the boss interrupts a phrase from its own district
  // with the common challenge motif transposed into that district's key.
  const boss = i === 5 ? TRACKS.final : TRACKS.boss
  const trouble = {
    lead: tune(boss.ch.lead, key > 0 ? key - 12 : key),
    harm: tune(boss.ch.harm, key),
    bass: tune(boss.ch.bass, key),
    drum: boss.ch.drum,
  }
  const answer = { ...b, drum: boss.ch.drum }
  const counter = { ...a, drum: boss.ch.drum, lead: tune(a.lead, -12) }
  const finish = { ...trouble, lead: tune(trouble.lead, key > 0 ? 12 : -12), drum: a.drum }
  TRACKS['showdown' + i] = {
    bpm: [162, 174, 178, 150, 169, 176][i],
    inst: { ...theme.inst, lead: boss.inst.lead },
    ch: parts(answer, trouble, counter, finish),
  }
}
