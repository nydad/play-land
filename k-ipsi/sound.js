'use strict'
// 게임의 모든 소리. 녹음 파일 없이 그 자리에서 만든다. 밖에서는 Sound 와 chime 만 쓴다.
//   Sound.on() · Sound.set(true/false) · Sound.sfx(이름) · Sound.bgm(이름) · Sound.duck(밀리초)
//
// 가락 적는 법: '음이름+옥타브:길이'. 길이는 16분음표 몇 개인지이고, 안 적으면 앞 음과 같다.
// '-' 는 쉼표, '@box' 는 여기부터 그 악기, '|' 는 읽기 쉬우라고 그은 마디줄이다. 화음도 같은 식으로 적는다.
//
// 제목, 봄, 겨울, 시험, 기다림, 결말은 학교 종 네 음 '미 시 도 솔'을 나눠 쓴다. 봄은 거꾸로, 시험은 단조로 부르고,
// 기다림은 마지막 한 음을 끝내 치지 않는다. 합격 소리가 그 빈 음을 채운다. 가락을 고칠 때 이 네 음은 남겨 둔다.
const Sound = (() => {
  const songs = {
    title: {
      bpm: 88,
      key: 2,
      vol: 0.086,
      echo: [6, 0.26, 0.2],
      chords: `Dmaj7:16 Bm7 Em7:8 A7 F#m7:16 Gmaj7 F#m7:8 B7 Em7 A7 D:16
        Gmaj7 A/G F#m7 Bm7 Em7 Gm6 D/A:8 A7sus4 D:16`,
      lead: `@box f#5:4 c#5 d5 a4 | b4:6 c#5:2 d5:8 | e5:4 b4 c#5 g4 | a4:6 b4:2 c#5:8 |
        g5:4 d5 e5 b4 | c#5:6 d5:2 e5:4 f#5 | g5:4 f#5:2 e5 d5:4 c#5 | d5:12 -:4 |
        @flute -:2 b4 d5 g5 f#5:6 d5:2 | e5:6 c#5:2 a4:6 -:2 |
        - a4 c#5 f#5 e5:6 c#5:2 | d5:6 c#5:2 b4:6 -:2 |
        - g4 b4 e5 d5:4 e5:2 f#5 | g5:6 e5:2 a#4:4 d5 | f#5:6 e5:2 d5:4 e5 | d5:6 -:2 @box f#5 c#5 d5 a4`,
      dyn: '6656677656566764',
      bass: '1.......5.......*8 1.....1.5.......*8',
      parts: [['harp', '0.1.2.3.2.1.2.1.*8 0.2.1.2.3.2.1.2.*8', 57, 0.3]],
      turns: [
        {},
        { sing: 'flute', duet: 1 },
        { rest: [0, 8], parts: [['harp', '0.1.2.3.4.3.2.1.', 57, 0.4]] },
      ],
    },
    spring: {
      bpm: 112,
      key: 7,
      swing: 0.54,
      vol: 0.075,
      echo: [3, 0.2, 0.14],
      chords: `G:16 D/F# Am7 G/B C Bm7 Am7:8 D7 G:16
        Em7 Bm7 C D C B7 Em7:8 A7 D7:16`,
      lead: `@soft d5:2 g5 f#5 b5:4 a5:2 g5:4 | a5:6 f#5:2 d5:4 -:4 |
        e5:2 a5 g5 c6:4 b5:2 a5:4 | b5:6 g5:2 d5:4 -:4 |
        c6:3 b5:1 a5:2 g5 e5:4 g5 | b5:3 a5:1 g5:2 f#5 d5:4 f#5 |
        e5:2 f#5 g5 a5 b5:4 a5 | g5:6 -:2 @box d5 g5 b5 d6 |
        @soft b4 e5 g5:4 f#5:2 e5 d5:4 | f#5:6 e5:2 d5:4 b4 |
        c5:2 e5 a5:4 g5:2 f#5 e5:4 | d5:6 e5:2 f#5:4 a5 |
        g5:3 a5:1 b5:4 g5 e5 | f#5:3 g5:1 a5:4 f#5 d#5 | e5:2 g5 b5:4 c#6:2 b5 a5 g5 | a5:8 f#5:4 -`,
      dyn: '6666777656566776',
      bass: '1.-.5.-.1.-.5.-.*8 1.....-.5...-...*8',
      parts: [['pluck', '..x...x...x...x.*3 ..x...x...x.x.x.', 59, 0.24]],
      drum: '..h...h...h...h.*3 ..h...h...h.hhh.',
      turns: [{}, { duet: 1 }, { sing: 'flute', rest: [8, 12] }, { sing: 'box', drum: '' }],
    },
    summer: {
      bpm: 84,
      key: 5,
      swing: 0.62,
      vol: 0.091,
      echo: [6, 0.24, 0.18],
      chords: `Fmaj7:16 Dm7 Gm7 C7 Am7 D7 Gm7:8 C7 F6:16
        Bbmaj7 Am7 Gm7 Fmaj7 Bbmaj7 Bbm6 F/C C7`,
      lead: `@reed -:4 c5:2 d5 f5:4 a5 | g5:2 f5:6 d5:4 - | - d5:2 f5 g5:4 bb5 | a5:2 g5:6 e5:4 - |
        - e5:2 g5 a5:4 c6 | bb5:2 a5:6 f#5:4 - | g5 a5:2 bb5 a5:4 g5 | f5:10 -:6 |
        a5:2 a5 a5 a5 a5:6 -:2 | g5 e5:6 c5:4 - | f5:2 f5 f5 f5 f5:6 -:2 | e5 c5:6 a4:4 - |
        d5 f5:2 a5 c6:4 a5 | g5 f5:2 db5:6 -:4 | c5 f5:2 a5 c6:4 a5 | g5:10 -:6`,
      dyn: '5656676655556656',
      bass: '1....-5.1....-5.',
      parts: [['pluck', '....x.......x...*3 ....x.......x.x.', 57, 0.26]],
      drum: '..h...h...h...h.*7 z.h...h...h...h.',
      turns: [{}, { sing: 'flute' }, { rest: [0, 8] }, { duet: 1 }],
    },
    autumn: {
      bpm: 92,
      bar: 12,
      key: 0,
      vol: 0.087,
      echo: [4, 0.26, 0.18],
      chords: `Am:12 Am/G Fmaj7 C/E Dm7 G7 C E7
        Am Am/G F C/E Dm7 Bm7b5:8 E7:4 Am:12 Am`,
      lead: `@reed e5:6 d5:2 c5 b4 | c5:4 a4:8 | a4:4 c5 e5 | g5:8 e5:4 |
        f5:6 e5:2 d5 c5 | d5:4 b4:8 | c5:4 d5 e5 | b4 g#4:8 |
        e5:6 d5:2 c5 b4 | c5:4 a4 e5 | a5:8 g5:2 f5 | e5:4 g5:2 e5 c5:4 |
        f5:6 e5:2 d5 c5 | b4:4 d5 g#4 | a4:12 | @box -:2 e5 d5 c5 b4 a4`,
      dyn: '6656656566776654',
      bass: '1.......-...',
      parts: [['pluck', '....x...x...*3 ....x...x.x.', 57, 0.24]],
      turns: [{}, { sing: 'flute', duet: 1 }, { rest: [0, 8], parts: [['harp', '0.1.2.3.2.1.', 57, 0.34]] }],
    },
    winter: {
      bpm: 58,
      key: 4,
      vol: 0.11,
      echo: [6, 0.38, 0.3],
      chords: `E:16 B/D# C#m7 G#m7 Amaj7 E/G# F#m7 Bsus4:8 B
        E:16 Amaj7 E/G# F#m7 C#m7 Amaj7:8 Am6 E/B B7 E:16`,
      lead: `@box b5:6 a5:2 g#5:4 e5 | f#5:8 b4:4 - | g#5:6 f#5:2 e5:4 c#5 | d#5:8 b4:4 - |
        c#5:4 e5 g#5 b5 | c#6:8 g#5:4 - | a5 g#5:2 f#5 e5:4 c#5 | f#5 e5 d#5:6 -:2 |
        g#5:4 d#5 e5 b4 | c#5:6 b4:2 c#5:4 e5 | g#5 d#5 e5 b4 | a4:6 b4:2 c#5:4 e5 |
        g#5:6 f#5:2 e5:4 c#5 | b4 c#5 c5 e5 | g#5:6 f#5:2 f#5:4 d#5 | e5:8 -`,
      dyn: '6656665566456665',
      bass: '1...............',
      parts: [
        ['pad', 'o...............', 52, 0.2],
        ['box', '....1...2...1...*3 ....1...2.1.3...', 57, 0.18],
      ],
      turns: [{}, { rest: [0, 4] }, { sing: 'flute', dyn: '5545554455345554' }],
    },
    tense: {
      bpm: 112,
      key: 0,
      vol: 0.094,
      echo: [3, 0.2, 0.16],
      chords: `Am:16 Am F/A F/A Dm/A B7/A Fmaj7 E7
        Am Am/G F#m7b5 Fmaj7 Dm7 Bm7b5 E7 E7`,
      lead: `@soft -:8 a4:2 - c5 - | b4:6 -:10 | -:8 a4:2 - d5 - | c5:6 -:10 |
        -:8 a4:2 - f5 - | e5:4 - d#5 - | d5:2 - c5 - b4 - a4 - | g#4:8 - |
        e5:2 - c5 - a4 - c5 - | b4:6 -:2 a4 - g4 - | a4 - c5 - e5 - c5 - | a5:6 -:2 g5 - e5 - |
        f5 - d5 - a4 - d5 - | f5:6 -:2 d5 - b4 - | e5 - d5 - b4 - d5 - | g#4:4 -:12`,
      dyn: '5566676555566765',
      bass: '1-....1-..1-....',
      parts: [],
      drum: 't...o...t...o...',
      turns: [{}, { drum: 't...o...t.o.t.o.' }, { rest: [0, 4] }],
    },
    night: {
      bpm: 64,
      key: 3,
      vol: 0.083,
      echo: [6, 0.3, 0.22],
      chords: `Ebmaj7:16 Cm7 Fm7 Bb7sus4 Gm7 C7 Fm7:8 Bb7 Ebmaj7:16
        Abmaj7 Gm7 Fm7 Ebmaj7 Abmaj7 Abm6 Ebmaj7 Bb7sus4`,
      lead: `@reed g4:4 f4:2 g4:6 bb4:4 | eb4:10 -:6 | @flute c5:4 bb4:2 c5:6 eb5:4 | bb4:10 -:6 |
        @reed bb4:4 ab4:2 bb4:6 d5:4 | c5 bb4:2 g4:6 -:4 | @flute ab4 c5 d5 f5 | eb5 d5:2 bb4:6 -:4 |
        c5:2 eb5 g5:6 f5:2 eb5:4 | d5 bb4:8 -:4 | ab4:2 c5 eb5:6 d5:2 c5:4 | bb4 g4:8 -:4 |
        c5 d5:2 eb5:6 g5:4 | f5:6 eb5:2 b4:8 | bb4:6 g4:2 bb4:4 d5 | c5 bb4:8 -:4`,
      dyn: '6655665566556765',
      bass: '1.........5.....',
      parts: [['keys', 'x.....x......... x.........x.....', 55, 0.2]],
      turns: [{}, { rest: [0, 8] }, { sing: 'flute' }],
    },
    exam: {
      bpm: 104,
      key: 7,
      vol: 0.086,
      echo: [3, 0.18, 0.12],
      chords: `Em:16 C D7 G C F#m7b5 B7 Em
        Am7 D7 G C F#m7b5 B7 Em Em`,
      lead: `@soft g5:4 d#5 e5 b4 | -:2 b4 c5 e5 g5:4 f#5:2 e5 |
        f#5:4 c5 d5 a4 | -:2 a4 b4 d5 f#5:4 e5:2 d5 |
        e5 g5 c6:4 b5:2 g5 e5:4 | a5:3 g5:1 f#5:2 e5 c5:4 a4 | b4:2 d#5 f#5 a5 g5:4 f#5 | e5:8 - |
        b5:3 a5:1 g5:2 e5 a5:4 c6 | a5:3 g5:1 f#5:2 d5 f#5:4 a5 |
        g5:3 f#5:1 d5:2 b4 d5:4 g5 | e5:6 f#5:2 g5:8 |
        c5:2 e5 a5:4 g5:2 f#5 e5:4 | d#5:6 e5:2 f#5:4 b4 | e5:12 -:4 | -:16`,
      dyn: '6656566677666554',
      bass: '1.-.1.-.5.-.1.-.',
      parts: [['pluck', '0.1.2.1.0.1.2.1.', 59, 0.2]],
      drum: '..p.....p.p..... ....p.p.....p...',
      turns: [{}, { sing: 'box' }, { rest: [0, 8] }],
    },
    wait: {
      bpm: 54,
      key: 2,
      vol: 0.097,
      echo: [6, 0.42, 0.34],
      chords: 'Em9:32 F#m7 Gmaj7 A7sus4',
      lead: `@box f#5:4 c#5 d5 - | -:16 | f#5:4 c#5 d5 - | -:16 |
        g5:4 d5 e5 - | -:16 | a5:4 e5 f#5 - | -:16`,
      dyn: '55555566',
      bass: '1...............',
      parts: [['pad', 'x...............', 55, 0.22]],
      drum: 'bd..bd..bd..bd..',
      turns: [{}],
    },
    ending: {
      bpm: 60,
      key: 3,
      vol: 0.079,
      echo: [6, 0.34, 0.26],
      chords: `Eb:16 Bb/D Fm7 Eb/G Abmaj7 Gm7 Fm7:8 Bb7sus4 Cm7:16
        Abmaj7 Abm6 Eb/Bb Cm7 Fm7 Bb7 Eb Eb`,
      lead: `@flute bb4:2 eb5 d5 g5:4 f5:2 eb5:4 | f5:6 d5:2 bb4:6 -:2 |
        c5 f5 eb5 ab5:4 g5:2 f5:4 | g5:6 eb5:2 bb4:6 -:2 |
        ab5:3 g5:1 f5:2 eb5 c5:4 eb5 | g5:3 f5:1 eb5:2 d5 bb4:4 d5 | c5:2 d5 eb5 f5 g5:4 f5 | eb5:8 - |
        c5:4 eb5 ab5:6 g5:2 | f5:6 eb5:2 b4:4 eb5 | @box g5 d5 eb5 bb4 | c5:6 d5:2 eb5:8 |
        f5:4 c5 d5 ab4 | bb4:6 c5:2 d5:8 | eb5:12 -:4 | g5:2 d5 eb5 bb4 eb5:8`,
      dyn: '6666776567665664',
      bass: '1.......5.......',
      parts: [['harp', '0.1.2.3.4.3.2.1.', 52, 0.28]],
      turns: [{ duet: 1 }, { sing: 'box' }],
    },
    warm: {
      bpm: 52,
      bar: 12,
      beat: 6,
      key: 5,
      vol: 0.083,
      echo: [6, 0.24, 0.18],
      chords: `F:12 Dm7 Bbmaj7 C7 F/A Dm7 Gm7:6 C7 F:12
        Bbmaj7 C/Bb Am7 Dm7 Gm7 C7 F F`,
      lead: `@flute f5:4 e5:2 c5:4 a4:2 | d5:6 c5 | bb4:4 c5:2 d5:4 f5:2 | e5:10 -:2 |
        f5:4 e5:2 c5:4 a4:2 | d5:4 e5:2 f5:6 | g5:4 f5:2 e5:4 d5:2 | c5:6 a4:4 -:2 |
        d5:4 f5:2 a5:4 g5:2 | g5:4 f5:2 e5:6 | c5:4 e5:2 g5:4 f5:2 | f5:4 e5:2 d5:6 |
        bb4:4 d5:2 f5:4 e5:2 | e5:4 d5:2 c5:4 bb4:2 | a4:4 c5:2 f5:6 | c5:2 a4 g4 f4:6`,
      dyn: '6566666566776654',
      bass: '1.....5.....',
      parts: [['pluck', '..1.2...1.2.', 57, 0.3]],
      turns: [{}, { duet: 1 }, { sing: 'reed' }],
    },
    sad: {
      bpm: 54,
      key: 3,
      vol: 0.084,
      echo: [6, 0.36, 0.28],
      chords: `Cm:16 Gm/Bb Abmaj7 Eb/G Fm7 Cm/Eb Dm7b5 G7
        Cm Gm/Bb Abmaj7 Eb/G Fm7 G7 Cm Cm`,
      lead: `@flute -:4 g4 c5 eb5 | d5:12 -:4 | - ab4 c5 eb5 | bb4:12 -:4 |
        - ab4 c5 f5 | eb5:6 d5:2 c5:4 g4 | f5:6 d5:2 c5:4 ab4 | b4:12 -:4 |
        - g4 c5 eb5 | g5:6 f5:2 d5:4 bb4 | c5 eb5 g5:8 | g5:4 f5:2 eb5 bb4:8 |
        ab4:4 c5 eb5:6 d5:2 | d5:4 f5 b4:8 | c5:12 -:4 | -:16`,
      dyn: '5555566556776654',
      bass: '1...............',
      parts: [['keys', 'x............... ....0...1...2...', 55, 0.24]],
      turns: [{}, { rest: [0, 4] }],
    },
  }

  // a 켜지는 시간, d 줄어드는 빠르기, s 남는 크기, r 꺼지는 빠르기(모두 초), hold 적힌 길이 중 실제로 누르는 비율
  const kit = {
    soft: { wave: 'pulse', vol: 1.5, a: 0.008, d: 0.16, s: 0.55, r: 0.05, hold: 0.84, vib: 1 },
    flute: { wave: 'flute', vol: 0.8, a: 0.03, d: 0.3, s: 0.8, r: 0.09, hold: 0.95, vib: 1 },
    reed: { wave: 'reed', vol: 0.68, a: 0.025, d: 0.25, s: 0.75, r: 0.08, hold: 0.93, vib: 1 },
    box: { wave: 'box', vol: 1.2, a: 0.003, d: 0.42, s: 0, r: 0.2, hold: 1.4, tine: 0.2 },
    keys: { wave: 'keys', vol: 1.05, a: 0.006, d: 0.7, s: 0, r: 0.2, hold: 1 },
    pluck: { wave: 'string', vol: 1.5, a: 0.004, d: 0.13, s: 0, r: 0.06, hold: 1 },
    harp: { wave: 'string', vol: 1.3, a: 0.004, d: 0.4, s: 0, r: 0.2, hold: 1.4 },
    pad: { wave: 'pad', vol: 0.85, a: 0.5, d: 1, s: 0.8, r: 0.35, hold: 1 },
    bass: { wave: 'bass', vol: 1.35, a: 0.008, d: 0.35, s: 0.45, r: 0.05, hold: 0.9 },
  }
  // 배음의 세기. 칩 소리의 뼈대는 남기고, 오래 들으면 귀가 아픈 높은 배음만 덜어 냈다
  const colors = {
    pulse: Array.from(
      { length: 16 },
      (_, i) => (Math.sin(((i + 1) * Math.PI) / 4) / (i + 1)) * Math.exp(-i / 6),
    ),
    reed: Array.from({ length: 13 }, (_, i) => (i % 2 ? 0.04 : Math.exp(-i / 7) / (i + 1))),
    flute: [1, 0.1, 0.11, 0.02, 0.04, 0, 0.02],
    box: [1, 0, 0, 0.14, 0, 0, 0, 0, 0, 0.02],
    keys: [1, 0.3, 0.06, 0.05, 0.02],
    string: [1, 0.42, 0.18, 0.12, 0.06, 0.03],
    pad: [1, 0.3, 0.12, 0.04],
    bass: [1, 0.5, 0.22, 0.1, 0.04],
  }
  const chordShapes = {
    '': [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    m7b5: [0, 3, 6, 10],
    6: [0, 4, 9],
    m6: [0, 3, 9],
    sus4: [0, 5, 7],
    '7sus4': [0, 5, 7, 10],
    m9: [0, 3, 10, 14],
  }
  const scale = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
  const degree = (n) => scale[n[0].toLowerCase()] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0)
  const midi = (n) => degree(n.slice(0, -1)) + 12 * (+n.at(-1) + 1)
  const pitch = (m) => 440 * 2 ** ((m - 69) / 12)
  const words = (text) => text.split(/[\s|]+/).filter(Boolean)

  // 음을 [낮은 쪽 끝, 한 옥타브 위) 안으로 옮긴다. 화음이 바뀌어도 손이 멀리 뛰지 않는다.
  const inside = (pc, low) => low + ((((pc - low) % 12) + 12) % 12)
  function chordOf(name) {
    const [, root, shape, slash] = /^([A-G][#b]?)([^/]*)(?:\/(.+))?$/.exec(name)
    const base = degree(root),
      tones = chordShapes[shape]
    return {
      bass: degree(slash || root),
      fifth: base + (shape === 'm7b5' ? 6 : 7),
      // 네 음 화음은 밑음을 베이스에 맡기고 빼야 덜 뭉친다
      tones: (tones.length > 3 ? tones.slice(1) : tones).map((n) => base + n),
    }
  }
  // 한 바퀴 분량을 '몇 번째 16분음표에 무엇을' 목록으로 푼다. 바퀴마다 편곡을 바꿔 오래 들어도 덜 물린다.
  function arrange(song, turn) {
    const s = { bar: 16, low: 40, ...song, ...song.turns[turn % song.turns.length] }
    const list = [],
      chords = []
    let total = 0,
      len = s.bar
    for (const w of words(s.chords)) {
      const [name, n] = w.split(':')
      if (n) len = +n
      chords.push({ at: total, ...chordOf(name) })
      total += len
    }
    const chordAt = (p) => chords.findLast((c) => c.at <= p)
    let p = 0,
      kind = 'soft',
      near = 0
    for (const w of words(s.lead)) {
      if (w[0] === '@') {
        kind = w.slice(1)
        continue
      }
      const [name, n] = w.split(':')
      if (n) len = +n
      const bar = Math.floor(p / s.bar)
      if (name !== '-' && !(s.rest && bar >= s.rest[0] && bar < s.rest[1])) {
        const note = midi(name),
          vel = (+s.dyn[bar] / 7) * (p % (s.beat || 4) ? 0.88 : 1)
        list.push({ at: p, ch: 'lead', kind: s.sing || kind, note, len, vel })
        if (s.duet && len > 1) {
          // 가락 아래 3도에서 6도 사이의 화음 음 가운데 앞 음과 가장 가까운 것을 고른다
          const under = chordAt(p)
            .tones.flatMap((pc) => [inside(pc, note - 12), inside(pc, note - 12) - 12])
            .filter((m) => note - m > 2 && note - m < 10)
            .sort((a, b) => Math.abs(a - (near || note - 4)) - Math.abs(b - (near || note - 4)))[0]
          if (under)
            list.push({ at: p, ch: 'duet', kind: s.sing || kind, note: (near = under), len, vel: vel * 0.5 })
        }
      }
      p += len
    }
    const rows = (text, each) => {
      // '*3' 은 그 마디를 세 번 되풀이하라는 뜻
      const bars = words(text).flatMap((w) => Array(+(w.split('*')[1] || 1)).fill(w.split('*')[0]))
      for (let at = 0; bars.length && at < total; at++) {
        const row = bars[Math.floor(at / s.bar) % bars.length],
          i = at % s.bar
        if (row[i] === '.' || row[i] === '-') continue
        let hold = 1
        while (row[i + hold] === '.') hold++
        each(row[i], at, hold)
      }
    }
    rows(s.bass, (c, at, hold) => {
      const chord = chordAt(at),
        root = inside(chord.bass, s.low)
      // 화음이 막 바뀐 자리에서는 무엇이 적혀 있든 밑음을 친다
      const fifth = c === '5' && chord.at !== at
      const note = fifth ? inside(chord.fifth, root < 47 ? root : root - 12) : root
      list.push({ at, ch: 'bass', kind: 'bass', note, len: hold, vel: 0.36 })
    })
    for (const [instrument, text, low, vel] of s.parts)
      rows(text, (c, at, hold) => {
        const tones = chordAt(at)
          .tones.map((pc) => inside(pc, low))
          .sort((a, b) => a - b)
        const n = tones.length,
          picks = c === 'x' ? tones : c === 'o' ? tones.slice(1) : [tones[c % n] + 12 * Math.floor(c / n)]
        picks.forEach((note, i) =>
          list.push({ at, late: i * 0.011, ch: 'harm', kind: instrument, note, len: hold, vel }),
        )
      })
    rows(s.drum || '', (c, at) => list.push({ at, ch: 'drum', drum: c }))
    return { list: list.sort((a, b) => a.at - b.at), total, bar: s.bar }
  }
  // 16분음표 번호를 초로. 스윙은 엇박을 조금 늦춘다.
  function clock(song, step) {
    const beat = song.beat || 4,
      sec = 60 / song.bpm / beat
    if (!song.swing) return step * sec
    const p = step % 4,
      late = p < 2 ? p * song.swing * 2 : 4 * song.swing + (p - 2) * (1 - song.swing) * 2
    return (step - p + late) * sec
  }

  const ahead = 1.2, // 이만큼(초) 앞까지 미리 예약한다. 화면이 1초쯤 얼어도 박자가 끊기지 않는다
    fade = 0.8
  let on = recall(),
    ctx = null,
    broken = false,
    timer = null,
    nap = null,
    asleep = false,
    wokeAt = 0
  let master, music, effectsBus, noise, waves, vibrato
  let wanted = 'none',
    tonic = 0,
    clearAt = 0,
    layers = []
  const memo = {},
    last = {}

  function recall() {
    try {
      return JSON.parse(localStorage.getItem('k-sound')) !== false
    } catch {
      return true
    }
  }
  const hidden = () => typeof document !== 'undefined' && document.hidden
  const jitter = (n) => 1 + (Math.random() * 2 - 1) * n

  function gain(to, v = 1) {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  function filter(to, type, f, q = 0.7) {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    b.connect(to)
    return b
  }
  function osc(wave, hz, t) {
    const o = ctx.createOscillator()
    if (waves[wave]) o.setPeriodicWave(waves[wave])
    else o.type = wave
    o.frequency.setValueAtTime(hz, t)
    return o
  }
  // 다 울린 음은 떼어 낸다. 이어 두면 한 시간 뒤에 수만 개가 쌓인다.
  function tidy(source, ...nodes) {
    source.onended = () => {
      for (const n of [source, ...nodes]) n.disconnect()
    }
  }

  // 첫 손짓에서만 부른다. 그 전에 만들면 브라우저가 막고 경고를 남긴다.
  function boot() {
    if (ctx || broken) return !!ctx
    const Context = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    try {
      // 아이폰에서 듣던 음악을 끊지 않고 그 위에 얹는다
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'
      ctx = new Context()
      const curve = new Float32Array(1025)
      // 0.7까지는 그대로 두고 그 위만 둥글게 눌러, 소리가 겹쳐도 찢어지지 않게 한다
      for (let i = 0; i < 1025; i++) {
        const x = (i - 512) / 256,
          a = Math.abs(x)
        curve[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25))
      }
      const roof = ctx.createWaveShaper()
      roof.curve = curve
      roof.connect(ctx.destination)
      master = gain(gain(roof, 0.5), 1)
      music = gain(master, 1)
      effectsBus = gain(master, 1)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      waves = {}
      for (const [name, parts] of Object.entries(colors))
        waves[name] = ctx.createPeriodicWave(
          new Float32Array(parts.length + 1),
          Float32Array.from([0, ...parts]),
        )
      const wobble = osc('sine', 5.1, 0)
      vibrato = ctx.createGain()
      vibrato.gain.value = 6
      wobble.connect(vibrato)
      wobble.start()
    } catch {
      ctx = null
      broken = true
    }
    return !!ctx
  }
  function wake() {
    if (!on || hidden() || !boot()) return
    clearTimeout(nap)
    if (ctx.state !== 'running') {
      wokeAt = performance.now()
      Promise.resolve(ctx.resume()).catch(() => {})
    }
    if (asleep) {
      asleep = false
      master.gain.cancelScheduledValues(0)
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.05)
    }
    follow()
  }
  // 단추로 끌 때는 뚝 끊기지 않게 짧게 줄인 뒤 재운다. 탭이 숨을 때는 기다리지 않는다. 휴대폰이 곧바로 얼린다.
  function sleep(gently) {
    if (!ctx || asleep) return
    asleep = true
    clearInterval(timer)
    timer = null
    master.gain.cancelScheduledValues(0)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    const rest = () => Promise.resolve(ctx.suspend()).catch(() => {})
    if (gently) nap = setTimeout(rest, 180)
    else rest()
  }

  // ---------- 곡 ----------
  function voice(layer, e, t) {
    const k = kit[e.kind],
      to = layer.ch[e.ch],
      hz = pitch(e.note)
    const len = e.len * layer.step,
      peak = e.vel * k.vol * jitter(0.05)
    const o = osc(k.wave, hz, t),
      g = gain(to, 0)
    const end = t + Math.max(k.a + 0.03, len * k.hold),
      stop = end + k.r * 6
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + k.a)
    // 빠른 가락에서는 앞 음이 다음 음에 번지지 않게 더 짧게 울린다
    g.gain.setTargetAtTime(peak * k.s, t + k.a, k.s ? k.d : Math.min(k.d, 0.14 + len * 0.5))
    g.gain.setTargetAtTime(0, end, k.r)
    o.connect(g)
    o.start(t)
    o.stop(stop)
    tidy(o, g)
    if (k.vib && len > 0.3) {
      vibrato.connect(o.detune)
      o.addEventListener('ended', () => vibrato.disconnect(o.detune))
    }
    if (k.tine) blip(to, t, hz * 4, 0.12, peak * k.tine)
  }
  // 짧은 음 하나. f 가 글자면 지금 흐르는 곡의 조에 맞춘 음, 숫자면 그대로 Hz.
  function blip(to, t, f, len, vol, { wave = 'sine', slide, bend = len, a = 0.003, hold = 0, trem } = {}) {
    const hz = (n) => (typeof n === 'string' ? pitch(midi(n) + shift()) : n)
    const o = osc(wave, hz(f), t),
      g = gain(to, 0)
    if (slide) o.frequency.exponentialRampToValueAtTime(hz(slide), t + bend)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + a)
    if (hold) g.gain.setValueAtTime(vol, t + a + hold)
    g.gain.setTargetAtTime(0, t + a + hold, len / 4)
    shake(o, [g], t, t + a + hold + len * 1.7, trem)
  }
  // 소리 하나를 이어 울리고, 끝나면 떼어 낸다. trem 은 [1초에 떠는 횟수, 깊이].
  function shake(source, chain, t, end, trem) {
    if (!trem) source.connect(chain[0])
    else {
      const am = gain(chain[0], 1 - trem[1] / 2),
        depth = gain(am.gain, trem[1] / 2),
        slow = osc('sine', trem[0], t)
      source.connect(am)
      slow.connect(depth)
      slow.start(t)
      slow.stop(end)
      tidy(slow, depth, am)
    }
    source.start(t, source.buffer ? Math.random() : undefined)
    source.stop(end)
    tidy(source, ...chain)
  }
  function hiss(
    to,
    t,
    len,
    vol,
    { f = 2000, slide, q = 1, type = 'bandpass', a = 0.003, hold = 0, trem } = {},
  ) {
    const n = ctx.createBufferSource(),
      g = gain(to, 0),
      b = filter(g, type, f, q)
    n.buffer = noise
    n.loop = true
    b.frequency.setValueAtTime(f, t)
    if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + a + hold + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + a)
    if (hold) g.gain.setValueAtTime(vol, t + a + hold)
    g.gain.setTargetAtTime(0, t + a + hold, len / 4)
    shake(n, [b, g], t, t + a + hold + len * 1.7, trem)
  }
  // 심장. 낮은 '쿵'만 내면 휴대폰에서는 안 들려 그 위에 짧은 '툭'을 얹는다
  function beat(to, t, f, vol) {
    blip(to, t, f, 0.16, vol, { wave: 'bass', slide: f * 0.55, bend: 0.08, a: 0.008 })
    blip(to, t, f * 3.4, 0.07, vol * 0.5, { slide: f * 2, a: 0.008 })
  }
  const drums = {
    h: (to, t) => hiss(to, t, 0.06, 0.42, { type: 'highpass', f: 5600, a: 0.008 }),
    t: (to, t) => {
      blip(to, t, 1850, 0.035, 0.5)
      hiss(to, t, 0.015, 0.3, { f: 4200 })
    },
    o: (to, t) => {
      blip(to, t, 1320, 0.04, 0.42)
      hiss(to, t, 0.015, 0.22, { f: 3000 })
    },
    p: (to, t) => hiss(to, t, 0.1, 0.42, { f: 3400, slide: 2500, q: 1.4, a: 0.02 }),
    b: (to, t) => beat(to, t, 150, 0.4),
    d: (to, t) => beat(to, t, 128, 0.28),
    // 매미. 네 번 짧게, 한 번 길게
    z: (to, t) => {
      for (let i = 0; i < 4; i++) hiss(to, t + i * 0.2, 0.12, 0.3, { f: 4700, q: 7, a: 0.06 })
      hiss(to, t + 0.82, 0.9, 0.34, { f: 4900, slide: 4300, q: 7, a: 0.1, hold: 0.5 })
    },
  }
  function open(name, now) {
    const song = songs[name],
      past = memo[name],
      out = gain(music, 0)
    const tone = filter(gain(out, song.vol), 'lowpass', 4200, 0.5)
    // 음이 울리다 말다 하면 들어오는 채널 수가 바뀌어 필터가 튄다. 처음부터 둘로 못 박는다.
    tone.channelCount = 2
    tone.channelCountMode = 'explicit'
    const side = (to, x) => {
      if (!ctx.createStereoPanner) return to
      const n = ctx.createStereoPanner()
      n.pan.value = x
      n.connect(to)
      return n
    }
    const [steps, back, wet] = song.echo,
      step = 60 / song.bpm / (song.beat || 4)
    const delay = ctx.createDelay(2)
    delay.delayTime.value = steps * step
    const damp = filter(gain(side(tone, -0.35), wet), 'lowpass', 2200, 0.5),
      loop = gain(delay, back)
    delay.connect(damp)
    delay.connect(loop)
    const ch = {
      lead: gain(side(tone, 0.1)),
      duet: gain(side(tone, -0.12)),
      harm: gain(side(tone, -0.24)),
      bass: gain(tone),
      drum: gain(side(tone, 0.22)),
    }
    ch.lead.connect(delay)
    ch.duet.connect(delay)
    const layer = { name, song, step, out, ch, loop, delay, end: 0, from: 0, to: 0, since: now, span: fade }
    // 사건이 끝나 돌아오면 끊긴 구절부터 이어 튼다. 매번 첫 마디로 돌아가면 같은 네 마디만 듣게 된다.
    // 오래 떠나 있던 계절은 첫 마디부터 다시 연다. '또 봄이구나' 하고 알아듣게.
    const brief = ['tense', 'warm', 'sad', 'night'].includes(name)
    layer.turn = past ? past.turn : 0
    layer.score = arrange(song, layer.turn)
    let from = past ? Math.max(0, Math.ceil((past.bar - 1.5) / 4) * 4) * layer.score.bar : 0
    if (from >= layer.score.total || (past && !brief && now - past.at > 150)) {
      from = 0
      layer.score = arrange(song, ++layer.turn)
    }
    layer.at = from
    layer.i = layer.score.list.filter((e) => e.at < from).length
    // 합격 소리나 학교 종이 아직 울리면 끝날 때까지 첫 음을 미룬다. 조가 다른 두 가락이 부딪히지 않게.
    layer.zero = Math.max(now + 0.1, clearAt) - clock(song, from)
    swell(layer, 1)
    return layer
  }
  // 곡 하나의 크기를 지금 값에서 to 까지 옮긴다. 넘기는 도중에 곡이 또 바뀌어도 그 자리에서 이어진다.
  // 새 곡은 절반 시간에 올라와, 나가는 곡과 겹치는 동안에도 소리가 꺼진 듯한 틈이 없다.
  function swell(l, to) {
    const now = ctx.currentTime,
      at = l.from + (l.to - l.from) * Math.min(1, (now - l.since) / l.span),
      span = to ? fade / 2 : fade
    l.out.gain.cancelScheduledValues(0)
    l.out.gain.setValueAtTime(at, now)
    l.out.gain.linearRampToValueAtTime(to, now + span)
    Object.assign(l, { from: at, to, since: now, span })
  }
  function close(layer) {
    layers = layers.filter((l) => l !== layer)
    for (const n of [layer.out, layer.loop, layer.delay, ...Object.values(layer.ch)]) n.disconnect()
  }
  function pump() {
    const now = ctx.currentTime
    for (const l of layers) {
      if (l.end && now > l.end + 0.2) {
        close(l)
        continue
      }
      const till = l.end ? Math.min(l.end, now + ahead) : now + ahead
      for (;;) {
        const e = l.score.list[l.i]
        let t = l.zero + clock(l.song, e ? e.at : l.score.total)
        if (t > till) break
        if (!e) {
          l.zero = t
          l.score = arrange(l.song, ++l.turn)
          l.i = 0
          continue
        }
        if (t < now) {
          // 화면이 오래 멈췄다면 밀린 음을 몰아 치지 않고 그 자리에서 다시 잇는다
          l.zero += now + 0.05 - t
          t = now + 0.05
        }
        l.at = e.at
        if (e.drum) drums[e.drum](l.ch.drum, t)
        else voice(l, e, t + (e.late || 0))
        l.i++
      }
    }
    if (!layers.length) {
      clearInterval(timer)
      timer = null
    }
  }
  // 틀고 있는 곡을 틀어야 할 곡에 맞춘다
  function follow() {
    const now = ctx.currentTime
    let same = null
    for (const l of layers)
      if (l.name === wanted) same = l
      else if (!l.end) {
        l.end = now + fade
        swell(l, 0)
        memo[l.name] = { turn: l.turn, bar: l.at / l.score.bar, at: now }
      }
    if (same?.end) {
      same.end = 0
      swell(same, 1)
    }
    if (!same && wanted !== 'none') layers.push(open(wanted, now))
    if (layers.length) {
      timer ??= setInterval(pump, 200)
      pump()
    }
  }
  function bgm(name = 'none') {
    if (name === wanted || (name !== 'none' && !Object.hasOwn(songs, name))) return
    wanted = name
    // 곡을 끈 뒤에도 조는 남겨 둔다. 기다리던 곡의 빈 음을 합격 소리가 같은 조에서 채운다.
    tonic = songs[name]?.key ?? tonic
    if (on && ctx && !hidden()) follow()
  }
  function duck(ms = 800, depth = 0.35) {
    if (!on || !ctx) return
    const now = ctx.currentTime,
      until = Math.max(last.duck || 0, now + ms / 1000)
    last.duck = until
    music.gain.cancelScheduledValues(now)
    music.gain.setTargetAtTime(depth, now, 0.04)
    music.gain.setTargetAtTime(1, until, 0.3)
  }

  // ---------- 효과음 ----------
  // 흐르는 곡과 부딪히지 않게 효과음을 그 곡의 으뜸화음이나 버금딸림화음 자리로 옮긴다. 가까운 쪽을 고른다.
  function shift() {
    const near = [tonic, tonic + 5].map((n) => ((n + 5) % 12) - 5)
    return Math.abs(near[0]) <= Math.abs(near[1]) ? near[0] : near[1]
  }
  let size = 1
  const tone = (t, f, len, vol, o) => blip(effectsBus, t, f, len, vol * size, o),
    air = (t, len, vol, o) => hiss(effectsBus, t, len, vol * size, o)
  // 종소리. 살짝 어긋난 배음이 맥놀이를 만들어 쇠가 울리는 느낌이 난다.
  function ring(t, f, len, vol) {
    const hz = pitch(midi(f) + shift())
    tone(t, f, len, vol, { wave: 'box' })
    tone(t, hz * 2.01, len * 0.6, vol * 0.3)
    tone(t, hz * 5.4, 0.09, vol * 0.16)
  }
  // 음이름을 띄어 적은 것을 gap 초마다 하나씩
  const run = (list, gap, each) => list.split(' ').forEach((n, i) => each(n, i * gap, i))
  const climb = ['c5', 'd5', 'e5', 'g5', 'a5', 'c6', 'd6', 'e6'],
    fall = ['a4', 'g4', 'e4', 'd4', 'c4', 'a3', 'g3', 'e3']
  const effects = {
    // 가장 자주 듣는 소리라 나무토막을 살짝 건드린 정도로만 낸다
    tap(t) {
      const f = 640 * jitter(0.05)
      tone(t, f, 0.05, 0.12, { slide: f * 0.7 })
      air(t, 0.012, 0.03, { f: 2600 })
    },
    pick(t) {
      run('g5 c6', 0.06, (n, at, i) => tone(t + at, n, 0.14 + i * 0.1, 0.1, { wave: 'box' }))
    },
    // 좋고 나쁜 저녁은 몇 초마다 온다. 같은 소리만 나면 금세 물려서 모양을 돌려 쓴다
    good(t, _, k) {
      const [low, top] = [
        ['c5 e5 g5', 'c6'],
        ['g4 c5 e5', 'g5'],
        ['e5 g5 c6', 'e6'],
      ][k % 3]
      run(low, 0.065, (n, at) => tone(t + at, n, 0.16, 0.1, { wave: 'pulse' }))
      ring(t + 0.195, top, 0.5, 0.12)
    },
    bad(t, _, k) {
      const [first, then, end, high] = [
        ['eb4', 'c4', 'b3', 'c5'],
        ['f4', 'd4', 'c#4', 'd5'],
      ][k % 2]
      tone(t, first, 0.16, 0.16, { wave: 'pulse' })
      tone(t + 0.15, then, 0.4, 0.2, { wave: 'pulse', slide: end, bend: 0.35 })
      tone(t + 0.15, high, 0.3, 0.05, { wave: 'reed', a: 0.01 })
    },
    coin(t) {
      run('e6 a6 c7', 0.055, (n, at, i) => {
        tone(t + at, n, i === 2 ? 0.3 : 0.1, 0.07, { wave: 'box' })
        tone(t + at, (4700 + i * 900) * jitter(0.05), 0.07, 0.03)
      })
    },
    spend(t) {
      air(t, 0.12, 0.09, { f: 1800, slide: 5200, a: 0.05 })
      run('g5 e5 c5', 0.075, (n, at, i) => tone(t + 0.13 + at, n, 0.13, 0.11 - i * 0.02, { wave: 'box' }))
    },
    up(t, i) {
      tone(t, pitch(midi(climb[i]) + shift() - 5), 0.12, 0.08, {
        wave: 'pulse',
        slide: climb[i],
        bend: 0.04,
        a: 0.005,
      })
    },
    down(t, i) {
      const n = midi(fall[i]) + shift()
      tone(t, pitch(n + 2), 0.15, 0.1, { wave: 'reed', slide: pitch(n - 2), bend: 0.1, a: 0.005 })
    },
    page(t) {
      const f = jitter(0.12)
      air(t, 0.07, 0.1, { f: 2400 * f, slide: 1500 * f, a: 0.02 })
      air(t + 0.075, 0.16, 0.14, { f: 1500 * f, slide: 4200 * f, a: 0.05 })
    },
    bell(t) {
      ring(t, 'e5', 0.9, 0.2)
      ring(t + 0.46, 'c5', 1.3, 0.2)
    },
    // 탁자 위에서 떠는 전화. 낮은 떨림은 작은 스피커로 안 들려 배음과 달그락거림을 같이 낸다
    phone(t) {
      for (const at of [0, 0.62]) {
        tone(t + at, 164, 0.09, 0.2, {
          wave: 'pulse',
          slide: 178,
          bend: 0.12,
          a: 0.03,
          hold: 0.34,
          trem: [27, 0.5],
        })
        tone(t + at, 528, 0.09, 0.1, { wave: 'reed', a: 0.03, hold: 0.34, trem: [27, 0.6] })
        air(t + at, 0.08, 0.26, { f: 1250, q: 0.8, a: 0.03, hold: 0.34, trem: [27, 0.9] })
      }
    },
    chat(t) {
      tone(t, 620, 0.07, 0.16, { slide: 980, bend: 0.04 })
      tone(t + 0.11, 830, 0.1, 0.18, { slide: 1320, bend: 0.045 })
    },
    knock(t) {
      ;[1, 0.8, 0.95].forEach((v, i) => {
        const at = t + i * 0.19,
          f = jitter(0.04)
        tone(at, 350 * f, 0.07, 0.15 * v, { slide: 260 })
        tone(at, 680 * f, 0.055, 0.17 * v, { slide: 610 })
        tone(at, 1120 * f, 0.03, 0.08 * v)
        air(at, 0.022, 0.2 * v, { f: 1600 })
      })
    },
    letter(t) {
      air(t, 0.2, 0.1, { f: 3200, slide: 1600, a: 0.06 })
      ring(t + 0.2, 'g5', 0.5, 0.09)
      ring(t + 0.29, 'e6', 0.6, 0.07)
    },
    alert(t) {
      for (const at of [0, 0.34])
        run('a5 e5', 0.13, (n, d) => tone(t + at + d, n, 0.09, 0.13, { wave: 'pulse', hold: 0.06 }))
      tone(t, 'a3', 0.5, 0.1, { wave: 'reed', hold: 0.2 })
    },
    cheer(t) {
      // '와' 하는 입 모양의 울림 셋
      run('700 1150 2600', 0, (f, _, i) =>
        air(t, 0.9, [0.2, 0.16, 0.07][i], { f: +f, slide: f * 1.12, q: 2.4, a: 0.25, hold: 0.45 }),
      )
      for (let i = 0; i < 34; i++)
        air(t + 0.1 + Math.random() * 1.4, 0.03, 0.12 + Math.random() * 0.14, {
          f: 1000 + Math.random() * 1100,
        })
      tone(t + 0.35, 1450, 0.12, 0.035, { slide: 2350, bend: 0.16, a: 0.04, hold: 0.14 })
    },
    stamp(t) {
      tone(t, 210, 0.13, 0.34, { slide: 82, bend: 0.07 })
      tone(t, 520, 0.06, 0.24, { slide: 380 })
      air(t, 0.05, 0.5, { f: 1300, q: 0.6 })
      air(t + 0.08, 0.08, 0.06, { f: 3200 })
    },
    tick(t, _, k) {
      // 한 달의 네 주가 똑, 딱, 똑, 딱으로 넘어간다
      const f = k % 2 ? 1240 : 1650
      tone(t, f, 0.035, 0.1)
      air(t, 0.014, 0.06, { f: f * 2 })
    },
    whoosh(t) {
      air(t, 0.22, 0.12, { f: 480, slide: 2600, a: 0.16, q: 0.9 })
      air(t + 0.16, 0.26, 0.08, { f: 2300, slide: 700, a: 0.05, q: 0.9 })
    },
    // 기다리는 곡이 끝내 치지 않던 네 번째 음이 여기서 위로 솟는다
    success(t) {
      run('e5 b4 c5', 0.14, (n, at) => ring(t + at, n, 0.4, 0.12))
      ring(t + 0.42, 'g5', 0.9, 0.17)
      run('c5 e5 g5 c6', 0.05, (n, at) => {
        ring(t + 0.84 + at, n, 1.5, 0.11)
        tone(t + 0.84 + at, n, 0.7, 0.05, { wave: 'pulse', hold: 0.35 })
      })
      tone(t + 0.42, 'g2', 0.4, 0.09, { wave: 'bass' })
      tone(t + 0.84, 'c3', 1.1, 0.12, { wave: 'bass' })
      run('e6 g6 c7 g6 e7 c7', 0.1, (n, at) => tone(t + 1.1 + at, n, 0.35, 0.025, { wave: 'box' }))
    },
    fail(t) {
      run('c5 g#4 a4 e4', 0.32, (n, at) => tone(t + at, n, 0.7, 0.14, { wave: 'flute', a: 0.03 }))
      tone(t + 0.96, 'a2', 1.3, 0.11, { wave: 'bass', a: 0.05 })
    },
    heart(t) {
      for (const at of [0, 0.6]) {
        beat(effectsBus, t + at, 175, 0.3 * size)
        beat(effectsBus, t + at + 0.17, 150, 0.22 * size)
      }
      run('e5 g5', 0.09, (n, at) => tone(t + 0.8 + at, n, 0.65, 0.06, { wave: 'flute', a: 0.05 }))
    },
    schoolbell(t) {
      run('e5 b4 c5 g4', 0.56, (n, at, i) => ring(t + at, n, i === 3 ? 2.2 : 1.3, 0.17))
    },
    snore(t) {
      air(t, 0.12, 0.3, { f: 360, slide: 620, q: 1.5, a: 0.4, hold: 0.25, trem: [29, 0.95] })
      tone(t, 92, 0.12, 0.09, { wave: 'pulse', slide: 118, bend: 0.6, a: 0.4, hold: 0.25, trem: [29, 0.95] })
      air(t + 0.95, 0.55, 0.1, { f: 850, slide: 430, a: 0.16, q: 1.1 })
    },
    step(t) {
      run('160 142', 0.27, (f, at) => {
        tone(t + at, +f, 0.07, 0.12, { slide: 90 })
        tone(t + at, f * 2.6, 0.04, 0.1, { slide: f * 1.7 })
        air(t + at, 0.05, 0.3, { f: 1000, q: 0.8 })
      })
    },
    pop(t) {
      tone(t, 380 * jitter(0.06), 0.07, 0.17, { slide: 1050, bend: 0.055 })
    },
    sad(t) {
      run('e4 a4 c5', 0.26, (n, at) => tone(t + at, n, 0.5, 0.13, { wave: 'flute', a: 0.03 }))
      tone(t + 0.78, 'b4', 1.2, 0.13, { wave: 'flute', a: 0.04, hold: 0.2 })
      tone(t + 0.78, 'e3', 1.3, 0.07, { wave: 'bass', a: 0.05 })
    },
    // 봄 곡의 첫 여섯 음
    jingle(t) {
      const when = [0, 1, 2, 3, 5, 6]
      run('g4 c5 b4 e5 d5 c5', 0, (n, _, i) => ring(t + when[i] * 0.11, n, i === 5 ? 0.9 : 0.35, 0.13))
      run('e4 g4 c5 e5', 0.03, (n, at) => tone(t + 0.66 + at, n, 1, 0.05, { wave: 'keys' }))
      tone(t + 0.66, 'c3', 1, 0.09, { wave: 'bass' })
    },
    // 아래 넷은 사건 자료의 alarm 열쇠말. Sound.sfx(alarm) 이 그대로 통하게 한다.
    talk(t) {
      // '엄마?' 하고 끝이 올라가는 말투
      tone(t, 'c5', 0.1, 0.13, { wave: 'reed', a: 0.012, hold: 0.03 })
      tone(t + 0.15, 'b4', 0.16, 0.14, { wave: 'reed', slide: 'e5', bend: 0.13, a: 0.012, hold: 0.07 })
    },
    calendar(t) {
      effects.page(t)
      ring(t + 0.22, 'c6', 0.5, 0.08)
    },
    pay(t) {
      ring(t, 'g5', 0.3, 0.12)
      ring(t + 0.09, 'd6', 0.6, 0.12)
    },
    academy(t) {
      run('g5 g5 c6', 0.095, (n, at, i) =>
        tone(t + at, n, 0.1 + i * 0.12, 0.1, { wave: 'pulse', hold: 0.03 }),
      )
    },
  }
  // 소리마다 [크기, 배경 음악을 줄이는 시간(밀리초)]. 자주 듣는 소리는 작게, 큰 사건은 크게.
  const manner = {
    tap: [0.93],
    pick: [0.97],
    good: [0.77],
    bad: [0.92],
    coin: [0.98],
    spend: [1.2],
    up: [2],
    down: [0.8],
    page: [1.25],
    bell: [0.64, 1100],
    phone: [0.59, 1200],
    chat: [1.08, 400],
    knock: [1.22, 700],
    letter: [1.09, 700],
    alert: [0.85, 1000],
    cheer: [1.39, 1700],
    stamp: [0.68, 400],
    tick: [1],
    whoosh: [1.42],
    success: [0.61, 2400],
    fail: [0.72, 2200],
    heart: [0.72, 900],
    schoolbell: [0.71, 2700],
    snore: [1.35, 1400],
    step: [0.93],
    pop: [1.02],
    sad: [0.6, 1800],
    jingle: [0.91, 1600],
    talk: [0.46, 400],
    calendar: [0.99, 500],
    pay: [0.74, 500],
    academy: [1.2, 500],
  }
  // 손짓한 뒤에도 브라우저가 끝내 막고 있으면 쌓아 두지 않는다. 나중에 한꺼번에 터진다.
  const ready = () => on && ctx && !hidden() && (ctx.state === 'running' || performance.now() - wokeAt < 600)
  function sfx(name) {
    if (!ready() || !Object.hasOwn(effects, name)) return
    const now = ctx.currentTime + 0.005,
      past = (last[name] ??= { at: -1, n: 0, times: 0 })
    let t = now
    if (name === 'up' || name === 'down') {
      // 수치 여러 개가 한꺼번에 바뀌면 겹쳐 터지지 않고 계단처럼 이어 오르내린다
      past.n = now - past.at < 0.25 ? past.n + 1 : 0
      if (past.n >= climb.length) return
      t = past.n ? Math.max(now, past.at + 0.075) : now
    } else if (now - past.at < 0.05) return
    past.at = t
    const [volume, hush] = manner[name]
    if (hush) duck(hush)
    if (hush > 1500) clearAt = now + hush / 1000
    size = volume
    effects[name](t, past.n, past.times++)
    size = 1
  }
  function notes(list = [523, 659], long = false) {
    if (!ready()) return
    const t = ctx.currentTime + 0.005
    list.forEach((hz, i) => tone(t + i * (long ? 0.16 : 0.07), hz, long ? 0.5 : 0.18, 0.1, { wave: 'box' }))
  }
  function set(value) {
    on = !!value
    try {
      localStorage.setItem('k-sound', JSON.stringify(on))
    } catch {
      // 저장이 막힌 브라우저에서도 이번 판에는 그대로 듣고 끌 수 있다
    }
    if (on) wake()
    else sleep(true)
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    // 휴대폰마다 손짓으로 쳐 주는 순간이 달라 여러 번 두드린다
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
      window.addEventListener(type, wake, { capture: true, passive: true })
    document.addEventListener('visibilitychange', () => {
      if (hidden()) sleep()
      else if (ctx) wake()
    })
  }
  return {
    on: () => on,
    set,
    sfx,
    bgm,
    duck: (ms) => duck(ms),
    notes,
    names: { sfx: Object.keys(effects), bgm: [...Object.keys(songs), 'none'] },
  }
})()
// 예전 코드가 부르는 이름. 음높이(Hz)를 차례로 울린다.
function chime(list, long) {
  Sound.notes(list, long)
}
