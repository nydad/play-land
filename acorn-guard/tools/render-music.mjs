// Renders the music scheduler's note events offline (no audio device): a fake clock drives `createScore` and a recording synth keeps
// every tone/noise it is asked for. `node tools/render-music.mjs --stage=3 --mode=wave --seconds=60 [--log=file]` prints the variety
// numbers and (with --log) a bar-by-bar text log; tests/music.test.mjs imports `renderMusic` and `variety`.
import { createScore, ACT_KEYS } from '../src/audio/music.js';
import { actOf } from '../src/data/late.js';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BPM = [106, 110, 112, 115, 118, 120, 122, 124];
export const bpmOf = stage => stage <= BPM.length ? BPM[stage - 1] : ACT_KEYS[(actOf(stage)?.id ?? 4) - 1].bpm;
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = f => { const m = Math.round(69 + 12 * Math.log2(f / 440)); return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };

// timeline: [[mode, seconds, stage?], ...] (a third entry changes the stage); or a single mode for `seconds`. Math.random is replaced by a seeded generator while rendering.
export function renderMusic({ stage = 3, mode = 'wave', seconds = 60, timeline = null, fever = false } = {}) {
  const plan = timeline ?? [[mode, seconds]];
  const total = plan.reduce((s, [, d]) => s + d, 0);
  let now = 0, tick = null;
  const events = [], gains = [], buses = [];
  const ctx = { get currentTime() { return now; }, state: 'running' };
  const synth = {
    ctx, duck: { gain: {} }, clear() {},
    bus: (parent, gain) => {
      const id = buses.length;
      const bus = { id, gain: { value: gain, setTargetAtTime: (to, at, tc) => gains.push({ layer: id, to, at, tc }) } };
      buses.push(bus);
      return bus;
    },
    instrument: (channel, out, when, priority) => ({
      tone: (freq, dur, gain, opts = {}) => events.push({ kind: 'tone', when: when + (opts.at || 0), layer: out.id, priority: priority + (opts.priority || 0), voicePriority: priority, freq, dur, gain, opts }),
      noise: (freq, dur, gain, opts = {}) => events.push({ kind: 'noise', when: when + (opts.at || 0), layer: out.id, priority: priority + (opts.priority || 0), voicePriority: priority, freq, dur, gain, opts }),
    }),
  };
  const realRandom = Math.random, realSet = globalThis.setInterval, realClear = globalThis.clearInterval;
  let seed = 12345;
  Math.random = process.env.AG_RANDOM === 'high' ? () => 0.99 : () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  globalThis.setInterval = fn => { tick = fn; return 1; };
  globalThis.clearInterval = () => { tick = null; };
  try {
    const score = createScore(synth);
    score.setMode(plan[0][0], fever, stage);
    score.run(true);
    let at = 0;
    for (const [m, d, st] of plan) {
      score.setMode(m, fever, st ?? stage);
      for (const end = at + d; now < end - 1e-9; now += 0.025) tick?.();
      at += d;
    }
    score.run(false);
  } finally {
    Math.random = realRandom; globalThis.setInterval = realSet; globalThis.clearInterval = realClear;
  }
  const bpm = bpmOf(stage);
  // Easing from the opening tempo (106) into the stage's: the same drift the scheduler's first bars carry.
  const drift = (60 / 106 - 60 / bpm) * 0.53125;
  const stepLen = 60 / bpm / 4;
  for (const e of events) {
    const slot = Math.round((e.when - 0.025 - drift) / stepLen);
    e.slot = slot; e.bar = Math.floor(slot / 16); e.step = ((slot % 16) + 16) % 16;
  }
  events.sort((a, b) => a.when - b.when || a.layer - b.layer);
  return { events, gains, stage, bpm, stepLen, barLen: stepLen * 16, seconds: total, bars: Math.ceil(total / (stepLen * 16)) };
}

const role = e => e.layer === 2 ? 'drums' : e.layer === 3 ? 'accent' : e.layer === 4 ? 'festival' : e.layer === 5 ? 'texture'
  : e.voicePriority === 2 ? 'pad' : e.voicePriority === 5 ? 'bass' : e.voicePriority === 6 && !e.opts.priority ? 'melody' : 'other';
const drumClass = e => e.kind === 'tone' ? (e.opts.to && e.opts.to < 100 ? 'K' : e.freq > 120 && e.freq < 260 && e.dur > 0.15 ? 'T' : 's') : e.freq < 3000 ? 'S' : e.freq > 6000 ? 'C' : 'h';

export function barsOf(r) {
  const bars = Array.from({ length: r.bars }, () => ({ pad: [], bass: [], melody: [], drums: [], accent: [], festival: [], texture: [], other: [] }));
  for (const e of r.events) {
    if (e.bar < 0 || e.bar >= bars.length) continue;
    const k = role(e);
    bars[e.bar][k].push(k === 'drums' ? [e.step, drumClass(e)] : [e.step, Math.round(e.freq), e.kind[0]]);
  }
  return bars;
}
const pitch = list => JSON.stringify(list);
// A bar's melody as a shape: where the notes fall and whether each goes up or down from the one before (the chord and the key drop out).
const shape = list => JSON.stringify(list.map(([step, f], i) => [step, i ? Math.sign(f - list[i - 1][1]) : 0]));
const rhythm = list => JSON.stringify(list.map(x => x[0]));
const longestRun = sigs => { let best = 1, run = 1; for (let i = 1; i < sigs.length; i++) { run = sigs[i] === sigs[i - 1] ? run + 1 : 1; best = Math.max(best, run); } return sigs.length ? best : 0; };
// The loop length: the smallest p (at least two cycles fit in the span) so that 90% of the bars equal the bar p later; 0 when there is none.
// The tolerance lets a stray random pickup note not hide a loop.
const period = sigs => {
  for (let p = 1; p <= sigs.length / 2; p++) {
    let same = 0;
    for (let i = 0; i + p < sigs.length; i++) if (sigs[i] === sigs[i + p]) same++;
    if (same >= 0.9 * (sigs.length - p)) return p;
  }
  return 0;
};
const slots = (sigs, size) => { const out = []; for (let i = 0; i + size <= sigs.length; i += size) out.push(sigs.slice(i, i + size).join('|')); return out; };
const distinct = a => new Set(a).size;

// What the ear can tell apart in `r`: per voice group the distinct bars, the longest run of one bar repeated, and the loop length.
export function variety(r, drop = 0) {
  const bars = barsOf(r).slice(drop, r.bars - 1);
  const full = bars.map(b => JSON.stringify(Object.values(b)));
  const groups = {
    all: full,
    melody: bars.map(b => pitch(b.melody)), bass: bars.map(b => pitch(b.bass)), drums: bars.map(b => pitch(b.drums)),
    'bass rhythm': bars.map(b => rhythm(b.bass)), 'drum rhythm': bars.map(b => pitch(b.drums)), 'melody rhythm': bars.map(b => rhythm(b.melody)),
  };
  const out = { bars: bars.length, seconds: r.seconds };
  for (const [name, sigs] of Object.entries(groups)) out[name] = { distinct: distinct(sigs), longestRun: longestRun(sigs), period: period(sigs) };
  out.melodyShapes = distinct(slots(bars.map(b => shape(b.melody)), 2));
  out.melodyShapesPerMinute = +(out.melodyShapes * 60 / r.seconds).toFixed(1);
  out.melodyPhrasesPerMinute = +(distinct(slots(groups.melody, 2)) * 60 / r.seconds).toFixed(1);
  out.melodyPhrases = distinct(slots(groups.melody, 2));
  out.melodyPhrasePairs = slots(groups.melody, 2).length;
  // The most notes sounding at once in the music pool (the synth keeps ten).
  let peak = 0;
  const edges = [];
  for (const e of r.events) { edges.push([e.when, 1], [e.when + e.dur, -1]); }
  edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let live = 0, i = 0; i < edges.length; i++) { live += edges[i][1]; peak = Math.max(peak, live); }
  out.peakVoices = peak;
  out.notes = r.events.length;
  return out;
}

export function textLog(r) {
  const bars = barsOf(r);
  const lines = [`stage ${r.stage}  ${r.bpm} bpm  bar ${r.barLen.toFixed(2)} s  ${r.seconds} s  ${r.events.length} notes  ${bars.length} bars`];
  for (const g of r.gains) lines.push(`  gain layer ${g.layer} -> ${g.to} at ${g.at.toFixed(3)} s (tc ${g.tc})`);
  bars.forEach((b, i) => {
    const order = 'KSTCsh.';
    const lane = list => { const row = Array(16).fill('.'); for (const [s, c] of list) if (order.indexOf(c) < order.indexOf(row[s])) row[s] = c; return row.join(''); };
    const mel = b.melody.map(([s, f]) => s + ':' + noteName(f)).join(' ');
    const bass = b.bass.map(([s, f]) => s + ':' + noteName(f)).join(' ');
    const pad = [...new Set(b.pad.map(([, f]) => noteName(f)))].join('+');
    lines.push(`bar ${String(i).padStart(3)} t=${(i * r.barLen).toFixed(1).padStart(5)}s | pad ${pad || '-'} | bass ${bass || '-'} | mel ${mel || '-'} | drums ${lane(b.drums)}`
      + (b.accent.length ? ` | accent ${b.accent.length}` : '') + (b.festival.length ? ` | festival ${b.festival.length}` : '') + (b.texture.length ? ` | texture ${b.texture.map(([s, f]) => s + ':' + noteName(f)).join(' ')}` : ''));
  });
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, def) => { const hit = process.argv.find(a => a.startsWith('--' + name + '=')); return hit ? hit.slice(name.length + 3) : def; };
  const stage = +arg('stage', 3), mode = arg('mode', 'wave'), seconds = +arg('seconds', 60);
  const timeline = arg('timeline', '') ? arg('timeline', '').split(',').map(p => { const [m, d] = p.split(':'); return [m, +d]; }) : null;
  const r = renderMusic({ stage, mode, seconds, timeline, fever: process.argv.includes('--fever') });
  const log = arg('log', '');
  if (log) writeFileSync(log, textLog(r) + '\n');
  const v = variety(r);
  const long = renderMusic({ stage, mode, seconds: +arg('long', 360) });
  const lv = variety(long, 2);
  const loop = Object.fromEntries(Object.entries(lv).filter(([, x]) => x && typeof x === 'object').map(([k, x]) => [k, x.period ? x.period + ' bars (' + (x.period * long.barLen).toFixed(0) + ' s)' : 'none in ' + lv.bars + ' bars']));
  console.log(JSON.stringify({ stage, mode, bpm: r.bpm, [seconds + ' s']: v, ['loop length over ' + long.seconds + ' s']: loop }, null, 1));
}
