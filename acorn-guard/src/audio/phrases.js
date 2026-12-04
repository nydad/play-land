// 3.2.3 the phrase book of the procedural music (music.js plays it). Pure data and one pure function, `planBar(seed, bar, kind)`: what
// the score plays in song bar `bar` of a stage whose seed is `seed`. Nothing here touches Web Audio, `Math.random` or the simulation; the
// choices are hashed with the simulation's `mix(seed, index, salt)`, so a stage always plays the same song and two stages never play the
// same one (the old score had four phrases and one drum loop, and every stage was the same tune in another key).
//
// The song is built from eight-bar sections, four to a cycle: A A' B A''. A section's chords come from a bank of progressions (the A
// ones begin on the tonic, the B ones leave it), its melody from two-bar phrases of the book (a hook, an answer, the hook again, a
// second answer), and the rhythm section changes every four bars with a small fill on the fourth bar and a big one on the eighth.
// Every choice that must not repeat the previous one (the hook of the next section, the groove of the next four bars) takes its
// index from the parity of the thing's own number, so neighbours differ without remembering anything and any bar can be planned alone.
import { mix } from '../sim/world.js';

// Three kinds of play: 0 the build phase (calm), 1 a wave (also the finale), 2 a leader on the field (the boss, in the minor).
export const KIND = Object.freeze({ calm: 0, wave: 1, boss: 2 });
export const SECTION_BARS = 8;

const cells = s => Int8Array.from(s, c => c === '.' ? -1 : +c);
// A phrase is two bars of eight eighth-note slots; a digit is one of the chord's five melody tones (low to high), '.' a rest.
const phrase = (a, b) => Object.freeze([cells(a), cells(b)]);
const HOOKS = [
  phrase('2.012.4.', '3..20..1'), phrase('0.2..132', '1.0.2...'), phrase('4.32.01.', '2..01.2.'), phrase('.02.3.20', '1..20...'),
  phrase('01.23.4.', '43.21.0.'), phrase('0..4.2.3', '1.2...0.'), phrase('22.3.2.1', '1.00.2..'), phrase('.1.3.4.3', '.2.1.0..'),
];
const ANSWERS = [
  phrase('3.21.0..', '1..2.0..'), phrase('2.3.2.1.', '0.1.0...'), phrase('4.2.3.1.', '2..1.0..'), phrase('.21.01.2', '0..0.2..'),
  phrase('1.2.3.2.', '1.0.1.0.'), phrase('3..3.2.1', '2.1.0...'), phrase('0.2.4.3.', '2.0..1.0'), phrase('2.0.2.3.', '4.3.2.0.'),
];
// Even entries are hooks, odd ones answers (a plan's `phrase` number is index * 4 + 2 * lift + flip).
export const PHRASES = Object.freeze(HOOKS.flatMap((hook, i) => [hook, ANSWERS[i]]));

// [bass, pad, pad, [five melody tones]] in D major (the stage's own key is `transpose` semitones from it).
const CHORDS = {
  D: [50, 62, 66, [69, 71, 74, 76, 78]], 'D^': [50, 62, 66, [69, 73, 74, 78, 81]],
  A: [45, 61, 64, [69, 71, 73, 76, 78]], 'A^': [45, 61, 64, [69, 71, 73, 76, 81]],
  Bm: [47, 62, 66, [66, 69, 71, 74, 78]], G: [43, 59, 62, [67, 69, 71, 74, 76]], 'F#m': [54, 61, 66, [66, 69, 73, 76, 78]],
  Em: [40, 59, 64, [67, 71, 74, 76, 79]], 'F#7': [42, 58, 61, [66, 68, 70, 73, 76]],
};
const progression = s => Object.freeze(s.split(' ').map(name => Object.freeze(CHORDS[name])));
// Eight bars each. The A banks open on the tonic; the B banks open elsewhere and end on the dominant. The minor banks are the boss's.
const MAJOR = Object.freeze({
  A: ['D A Bm G D^ F#m G A^', 'D Bm G A D^ Bm G A^', 'D F#m G D^ G A Bm A', 'D G D^ A Bm F#m G A'].map(progression),
  B: ['Bm G D A Bm G A A^', 'G D A Bm G D A A^', 'Bm F#m G D G A Bm A', 'G A F#m Bm G A D^ A'].map(progression),
});
const MINOR = Object.freeze({
  A: ['Bm G D A Bm Em F#7 Bm', 'Bm A G F#7 Bm A G F#7', 'Bm G D A Bm G F#7 F#7', 'Bm Em Bm F#7 G D A F#7'].map(progression),
  B: ['G D A Bm G D Em F#7', 'Em Bm G D Em Bm F#7 F#7', 'D A Bm G D A F#7 F#7', 'G A Bm Bm G A F#7 F#7'].map(progression),
});

// Bass: sixteen steps a bar. R/F/O are the root, the fifth and the octave held to the next hit; r/f/o are short.
const GLYPH = { R: [0, 1.65], r: [0, 0.45], F: [7, 1.65], f: [7, 0.45], O: [12, 1.65], o: [12, 0.45] };
export const NO_BASS = -99;
function bassPattern(text) {
  const semi = new Int8Array(16).fill(NO_BASS), len = new Float32Array(16);
  const hits = [...text].flatMap((c, i) => GLYPH[c] ? [i] : []);
  hits.forEach((at, h) => {
    const g = GLYPH[text[at]], gap = ((hits[(h + 1) % hits.length] - at + 15) % 16) + 1;
    semi[at] = g[0];
    len[at] = Math.min(g[1], gap * 0.25 * (g[1] > 1 ? 0.82 : 0.9));
  });
  return Object.freeze({ id: text, semi, len });
}
const CALM_BASS = ['R.......F.......', 'R.......O.......', 'R.....F.R.....F.', 'R...........F...'].map(bassPattern);
const WAVE_BASS = ['R.......F.......', 'R.....f.F.....f.', 'R..r..F.R..r..F.', 'r.r.o.r.r.r.o.r.', 'R...F...O...F...', 'R.r.F...R.r.F.f.'].map(bassPattern);
const BOSS_BASS = ['r.r.r.r.r.r.r.r.', 'R..r..R.r.r.R...', 'r..r..r.r..r..r.', 'R.......r.r.f.r.', 'r.r..r.r.r..r.r.', 'R.r.....F.r.....'].map(bassPattern);
// The bar after a wave ends is a held root only.
export const BREAK_BASS = bassPattern('R...............');

// Drums: four lanes of sixteen steps. K kick, k soft kick | S snare, s ghost | h hat, o open hat | T low tom, t high tom.
const groove = (k, s, h, t = '................') => Object.freeze({ k, s, h, t });
const GROOVES = [
  groove('K.......K.......', '....S.......S...', '..h...h...h...h.'), groove('K...K...K...K...', '....S.......S...', 'h.h.h.h.h.h.h.h.'),
  groove('K.....K...K.....', '....S.......S..s', '..h...h...h...h.'), groove('K...........K...', '........S.......', 'h...h...h...h...'),
  groove('K..K....K..K....', '....S.......S...', '.h.h.h.h.h.h.h.h'), groove('K...K...K...K...', '..s.S.s.S.s.S.s.', '................'),
];
const BOSS_GROOVES = [
  groove('K.....K.K.......', '....S.......S...', 'h.h.h.h.h.h.h.h.', '..............T.'), groove('K..K..K.K..K....', '....S.......S...', '..h...h...h...h.'),
  groove('K.K.....K.K.....', '....S.......S.s.', 'h...h...h...h...', '......t.......t.'), groove('K.......K...K...', '....S...s...S...', '................', '..T...T...t...T.'),
  groove('K...K...K...K...', '....S.......S...', 'o...o...o...o...'), groove('K..K....K.K.....', '....S..s....S...', '..h.h.h...h.h.h.'),
];
// A fill replaces the groove from step `from`.
const fill = (from, k, s, t = '', h = '') => Object.freeze({ from, k, s, h: h || '.'.repeat(16 - from), t: t || '.'.repeat(16 - from) });
const SMALL_FILLS = [fill(12, '....', 'sSsS'), fill(12, '....', '..S.', 't.t.'), fill(12, 'K.K.', '.S.S'), fill(12, '....', 'S.sS', '.t.T')];
const BIG_FILLS = [
  fill(8, 'K.......', 'ssssSSSS'), fill(8, 'K.......', '..s.s.sS', 'T.t.....'),
  fill(8, 'K.......', '........', 'TtTtTtTt'), fill(8, 'K...K...', 'S.S.SsSs'),
];
// The boss's own layer: noise ticks (x) and sawtooth stabs on the root an octave up (X).
const ACCENTS = [
  { tick: 'x.x.x.x.x.x.x.x.', stab: '..X.......X.....' }, { tick: '..x.x.x...x.x.x.', stab: 'X.....X.X.......' },
  { tick: 'x...x...x...x...', stab: '..X...X...X...X.' }, { tick: 'x.x.x.x.........', stab: 'X..X..X.........' },
].map(a => Object.freeze(a));
// The finale's festival: bell hits (a digit is a melody tone an octave up) and claps (c).
const FESTIVALS = [
  { bell: '......0.......2.', clap: '....c.......c...' }, { bell: '......0.........', clap: '....c.......c...' },
  { bell: '..4...0...4...2.', clap: '....c...c...c...' }, { bell: '......1.....3...', clap: '....c.......c.c.' },
].map(f => Object.freeze(f));
// The build phase's harp: a digit is a melody tone, '.' a rest. The last two are the sparse ones of the breakdown.
const ARPS = ['0.2.4.2.0.2.4.2.', '0..2..4.3..2..0.', '0.1.2.3.4.3.2.1.', '0.2...4.2.0...2.', '2.0.2.4.3.2.0...', '1.3.0.2.4.2.3.1.'].map(cells);
const SPARSE_ARPS = ['4...2...0...2...', '0...2...4...2...'].map(cells);

export const BANKS = Object.freeze({
  phrases: PHRASES.length, chords: Object.freeze({ major: MAJOR, minor: MINOR }), bass: [CALM_BASS, WAVE_BASS, BOSS_BASS],
  grooves: [null, GROOVES, BOSS_GROOVES], fills: [SMALL_FILLS, BIG_FILLS], accents: ACCENTS, festivals: FESTIVALS, arps: ARPS,
});

const pick = (seed, i, salt, n) => Math.floor(mix(seed, i, salt) * n);
// An index of an even-sized bank whose parity is the parity of `i`: two neighbours never share one.
const alt = (seed, i, salt, n) => 2 * pick(seed, i, salt, n >> 1) + (i & 1);

// The score of one song bar. `kind` is KIND.calm, wave or boss. The plan of bar b is the same whatever happened before it, and the
// chords and the melody are the same for the build phase and the wave (only the way they are played differs), so the song carries
// across a change of mode. Allocates one small object a bar; the scheduler reads it a step at a time.
export function planBar(seed, bar, kind) {
  const section = bar >> 3, k = section & 3, cycle = section >> 2;
  const bank = kind === 2 ? MINOR : MAJOR;
  let chords;
  if (k === 2) chords = bank.B[pick(seed, cycle, 64, bank.B.length)];
  else {
    // Sections 0, 1 and 3 of a cycle take three different A progressions.
    const first = pick(seed, cycle, 61, 4), s1 = 1 + pick(seed, cycle, 62, 3);
    chords = bank.A[(k === 0 ? first : k === 1 ? first + s1 : first + (s1 % 3) + 1) % 4];
  }
  // Two-bar slots alternate hook and answer; a section is hook, answer, hook, another answer.
  const slot = bar >> 1, half = bar & 1, hook = (slot & 1) === 0;
  let index;
  if (hook) {
    // The second hook of the middle sections is another hook of the same kind; the outer sections bring the first one back.
    const first = pick(seed, section, 21, 4), other = (slot & 3) === 2 && (k === 1 || k === 2);
    index = 2 * (2 * (other ? (first + 1 + pick(seed, section, 24, 3)) % 4 : first) + (section & 1));
  }
  else {
    const parity = (section >> 1) & 1, second = (slot & 3) === 3;
    index = 2 * (2 * pick(seed, section, second ? 23 : 22, 4) + (second ? 1 - parity : parity)) + 1;
  }
  const lift = k === 2 || (k === 1 && !hook) || mix(seed, section, 41) < 0.2;
  const flip = hook && mix(seed, section, k === 2 ? 42 : 43) < (k === 2 ? 0.6 : 0.2);
  const cell = PHRASES[index][half];
  const block = bar >> 2, shifted = (bar + 2) >> 2;
  const plan = {
    bar, kind, minor: kind === 2, section: k, chord: chords[bar & 7], cell, lift, flip,
    phrase: index * 4 + (lift ? 2 : 0) + (flip ? 1 : 0), melody: 0,
    pickup: kind !== 0 && (bar & 3) === 3 && cell[7] < 0 && mix(seed, bar, 51) < 0.5,
    bass: null, bassId: 0, groove: null, grooveId: -1, fill: null, crash: false,
    arp: null, sparse: SPARSE_ARPS[bar & 1], accent: null, festival: FESTIVALS[alt(seed, bar, 75, 4)],
  };
  plan.melody = plan.phrase * 2 + half;
  if (kind === 0) {
    plan.bassId = alt(seed, shifted, 74, 4);
    plan.bass = CALM_BASS[plan.bassId];
    plan.arp = ARPS[alt(seed, slot, 77, 6)];
    return plan;
  }
  plan.grooveId = alt(seed, block, 71 + kind, 6);
  plan.groove = (kind === 2 ? BOSS_GROOVES : GROOVES)[plan.grooveId];
  plan.bassId = alt(seed, shifted, 72 + kind, 6);
  plan.bass = (kind === 2 ? BOSS_BASS : WAVE_BASS)[plan.bassId];
  plan.fill = (bar & 7) === 7 ? BIG_FILLS[pick(seed, bar, 81, 4)] : (bar & 3) === 3 ? SMALL_FILLS[pick(seed, bar, 82, 4)] : null;
  plan.crash = (bar & 7) === 0;
  if (kind === 2) plan.accent = ACCENTS[alt(seed, block, 73, 4)];
  return plan;
}
