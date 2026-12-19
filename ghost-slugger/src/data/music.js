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
