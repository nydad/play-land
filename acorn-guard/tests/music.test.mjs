import test from 'node:test';
import assert from 'node:assert/strict';
import { planBar, PHRASES, BANKS, KIND, NO_BASS, BREAK_BASS } from '../src/audio/phrases.js';
import { createScore } from '../src/audio/music.js';
import { hz } from '../src/audio/synth.js';
import { renderMusic, variety, bpmOf } from '../tools/render-music.mjs';

// 3.2.3 the music is no longer one loop: a phrase book chosen per bar from a seeded song (phrases.js), instrument colours per act,
// a boss layer, a quiet build phase and a breakdown after a wave. 3.2.2 had four phrases, one bass rhythm in every bar of every stage,
// one drum pattern (a four-bar loop) and a 24-bar loop of melody and chords (51 s at stage 3).
const seedOf = stage => stage * 977;
const runs = list => { let best = 1, run = 1; for (let i = 1; i < list.length; i++) { run = list[i] === list[i - 1] ? run + 1 : 1; best = Math.max(best, run); } return best; };
const plans = (seed, kind, bars = 320) => Array.from({ length: bars }, (_, bar) => planBar(seed, bar, kind));

test('the phrase book and its banks are well formed', () => {
  assert.equal(PHRASES.length, 16);
  const cells = PHRASES.flat();
  assert.equal(new Set(cells.map(c => c.join())).size, 32, 'every cell of every phrase is its own');
  for (const cell of cells) { assert.equal(cell.length, 8); assert.ok(cell.every(d => d >= -1 && d <= 4)); assert.ok(cell.some(d => d >= 0)); }
  for (const [name, bank, first] of [['major', BANKS.chords.major, 50], ['minor', BANKS.chords.minor, 47]]) {
    for (const section of [...bank.A, ...bank.B]) {
      assert.equal(section.length, 8, name);
      for (const [bass, pad, pad2, tones] of section) {
        assert.ok(bass < pad && pad < pad2 && tones.length === 5 && tones.every((t, i) => !i || t > tones[i - 1]));
      }
    }
    for (const section of bank.A) assert.equal(section[0][0], first, name + ' sections of A open on the tonic');
  }
  for (const bank of BANKS.bass) {
    assert.equal(bank.length % 2, 0);
    for (const p of bank) {
      assert.ok([...p.semi].some(s => s !== NO_BASS));
      p.semi.forEach((s, i) => assert.ok(s === NO_BASS ? p.len[i] === 0 : p.len[i] > 0.2 && p.len[i] <= 1.65));
    }
  }
  assert.equal(BREAK_BASS.semi[0], 0);
  for (const bank of BANKS.grooves.filter(Boolean)) {
    assert.equal(bank.length % 2, 0);
    for (const g of bank) for (const lane of [g.k, g.s, g.h, g.t]) assert.equal(lane.length, 16);
  }
  for (const fill of BANKS.fills.flat()) for (const lane of [fill.k, fill.s, fill.h, fill.t]) assert.equal(lane.length, 16 - fill.from);
  assert.equal(BANKS.arps.length % 2, 0);
});

test('a bar plan is a pure function of the stage seed and the bar, and every stage plays its own song', () => {
  for (const kind of [0, 1, 2]) {
    assert.deepEqual(plans(seedOf(3), kind, 80), plans(seedOf(3), kind, 80));
    assert.deepEqual(planBar(seedOf(15), 211, kind), planBar(seedOf(15), 211, kind));
  }
  const song = stage => plans(seedOf(stage), 1, 96).map(p => p.melody + '/' + p.grooveId + '/' + p.bassId + '/' + p.chord[0]);
  for (let a = 1; a <= 20; a++) for (let b = a + 1; b <= 20; b++) {
    const x = song(a), y = song(b);
    assert.ok(x.filter((v, i) => v === y[i]).length < 24, 'stages ' + a + ' and ' + b + ' share few bars');
  }
  // The chords and the melody are the same in the build phase and in a wave: the song carries across a change of mode.
  for (let bar = 0; bar < 96; bar++) {
    const calm = planBar(seedOf(7), bar, KIND.calm), wave = planBar(seedOf(7), bar, KIND.wave);
    assert.deepEqual([calm.chord, calm.cell, calm.phrase], [wave.chord, wave.cell, wave.phrase]);
  }
});

test('no phrase, groove or bass pattern repeats for long, in any stage or mode', () => {
  for (let stage = 1; stage <= 20; stage++) for (const kind of [0, 1, 2]) {
    const list = plans(seedOf(stage), kind);
    // A phrase is two bars, so two bars in a row is one hearing of it; its bars are never the same bar.
    assert.ok(runs(list.map(p => p.phrase)) <= 2, 'phrase, stage ' + stage + ' kind ' + kind);
    assert.equal(runs(list.map(p => p.melody)), 1);
    assert.ok(runs(list.map(p => p.bassId)) <= 4, 'bass');
    if (kind) assert.ok(runs(list.map(p => p.grooveId)) <= 4, 'groove');
    assert.ok(runs(list.map(p => p.chord)) <= 2, 'chords');
    // Every bank takes part: a stage that lasts long enough plays them all.
    assert.ok(new Set(list.map(p => p.phrase >> 2)).size >= 12, 'phrases used');
    assert.ok(new Set(list.map(p => p.bassId)).size >= (kind === 0 ? 3 : 5), 'bass patterns used');
    if (kind) assert.ok(new Set(list.map(p => p.grooveId)).size >= 5, 'grooves used');
  }
});

test('the fourth bar has a small fill, the eighth a big one and a crash opens the next section', () => {
  for (const kind of [1, 2]) for (let bar = 0; bar < 64; bar++) {
    const plan = planBar(seedOf(4), bar, kind);
    assert.equal(plan.fill === null, (bar & 3) !== 3);
    if (plan.fill) assert.equal(plan.fill.from, (bar & 7) === 7 ? 8 : 12);
    assert.equal(plan.crash, (bar & 7) === 0);
    assert.equal(!!plan.accent, kind === 2);
  }
  for (let bar = 0; bar < 32; bar++) {
    const plan = planBar(seedOf(4), bar, 0);
    assert.deepEqual([plan.fill, plan.groove, plan.crash], [null, null, false]);
  }
});

test('a minute of battle music varies in every voice and never loops', () => {
  for (const stage of [3, 15]) for (const mode of ['wave', 'boss']) {
    const r = renderMusic({ stage, mode, seconds: 60 });
    const v = variety(r);
    // 3.2.2 at the same minute: 5-6 melody shapes, 1 bass rhythm in 24-27 bars, 2 drum bars, peak 8-9 voices.
    assert.ok(v.melodyShapes >= 8, `shapes ${v.melodyShapes} (${stage} ${mode})`);
    assert.ok(v['bass rhythm'].longestRun <= 4 && v['bass rhythm'].distinct >= 3, 'bass rhythm ' + JSON.stringify(v['bass rhythm']));
    assert.ok(v.drums.longestRun <= 3 && v.drums.distinct >= 8, 'drums ' + JSON.stringify(v.drums));
    assert.equal(v.all.longestRun, 1, 'no bar is played twice in a row');
    assert.ok(v.peakVoices <= 10, 'the synth keeps ten voices for the score: ' + v.peakVoices);
    const long = variety(renderMusic({ stage, mode, seconds: 360 }), 2);
    for (const name of ['all', 'melody', 'bass', 'drums']) assert.equal(long[name].period, 0, `${name} loops every ${long[name].period} bars`);
  }
  const calm = variety(renderMusic({ stage: 3, mode: 'calm', seconds: 60 }));
  assert.ok(calm.melodyShapes >= 7 && calm['bass rhythm'].distinct >= 2 && calm.peakVoices <= 9);
  for (const stage of [1, 8, 9, 12, 15, 18, 20]) for (const mode of ['calm', 'wave', 'boss', 'finale']) {
    // 3.2.2 peaked at 8 (calm), 9 (wave), 10 (boss, finale) of the synth's ten.
    assert.ok(variety(renderMusic({ stage, mode, seconds: 90 })).peakVoices <= (mode === 'finale' ? 10 : 9), `peak at stage ${stage} ${mode}`);
  }
});

test('the first winter and each act have their own instrument colours, and the boss its own voices', () => {
  // Every stage has a tempo the renderer knows.
  for (let stage = 1; stage <= 20; stage++) assert.ok(bpmOf(stage) >= 100 && bpmOf(stage) <= 128, 'stage ' + stage + ' bpm ' + bpmOf(stage));
  const colours = new Map();
  for (const stage of [1, 4, 5, 8, 9, 12, 15, 18, 20]) {
    const r = renderMusic({ stage, mode: 'wave', seconds: 12 });
    const lead = r.events.find(e => e.voicePriority === 6 && !e.opts.priority), bass = r.events.find(e => e.voicePriority === 5), pad = r.events.find(e => e.voicePriority === 2);
    colours.set(stage, JSON.stringify([lead.opts.wave, lead.opts.lp, lead.dur, bass.opts.wave, bass.opts.lp, pad.opts.wave ?? '', pad.opts.attack]));
  }
  assert.equal(colours.get(1), colours.get(4), 'stages 1-4 share the meadow');
  assert.equal(colours.get(5), colours.get(8), 'stages 5-8 share the first winter');
  assert.equal(new Set([1, 5, 9, 12, 15, 18].map(s => colours.get(s))).size, 6, 'six colours');
  assert.equal(colours.get(20), colours.get(18));
  const boss = renderMusic({ stage: 3, mode: 'boss', seconds: 20 }), wave = renderMusic({ stage: 3, mode: 'wave', seconds: 20 });
  const bassOf = r => r.events.find(e => e.voicePriority === 5).opts.wave;
  assert.deepEqual([bassOf(wave), bassOf(boss)], ['triangle', 'sawtooth']);
  assert.ok(boss.events.some(e => e.layer === 3) && boss.events.every(e => e.layer !== 0 && e.layer !== 4 && e.layer !== 5));
  assert.ok(wave.events.every(e => e.layer === 0 || e.layer === 2), 'a wave plays the body and the drums');
  const calm = renderMusic({ stage: 3, mode: 'calm', seconds: 20 });
  assert.ok(calm.events.some(e => e.layer === 5) && calm.events.every(e => e.layer === 0 || e.layer === 5), 'the build phase plays the body and the harp');
});

test('a wave ends in a quiet breakdown and begins with a hit, and the layers cross-fade on the beat', () => {
  const r = renderMusic({ stage: 3, timeline: [['calm', 10], ['wave', 20], ['calm', 24]] });
  const beat = 60 / r.bpm, bar = beat * 4;
  const melody = (from, to) => r.events.filter(e => e.layer === 0 && e.voicePriority === 6 && !e.opts.priority && e.when >= from && e.when < to).length;
  const harp = (from, to) => r.events.filter(e => e.layer === 5 && e.when >= from && e.when < to).length;
  // The wave opens with a low kick on the next beat (and a crash when the score has a voice to spare).
  const sting = r.events.filter(e => e.layer === 2 && e.when >= 10 && e.when < 10 + beat + 0.2);
  assert.ok(sting.some(e => e.kind === 'tone' && e.freq === 110 && e.dur === 0.45), 'a hit as the wave comes in');
  const up = r.gains.filter(g => g.at > 9.9 && g.at < 11.2), down = r.gains.filter(g => g.at > 29.9 && g.at < 31.2);
  assert.equal(up.length, 6); assert.equal(down.length, 6);
  assert.ok(up.every(g => g.tc === 0.12) && down.every(g => g.tc === 0.4), 'a harder mode comes in fast, a gentler one lets the old layers ring out');
  assert.ok(up.every(g => g.at - 10 < beat + 0.14) && down.every(g => g.at - 30 < beat + 0.14), 'on the next beat');
  assert.ok(new Set(up.map(g => g.at)).size === 1);
  // No melody for the rest of that bar and the next two, the harp keeps going; then the tune is back.
  const t0 = down[0].at;
  assert.equal(melody(t0, t0 + 2 * bar), 0);
  assert.ok(harp(t0, t0 + 2 * bar) >= 3);
  assert.ok(melody(t0 + 3.2 * bar, t0 + 8 * bar) >= 6);
  assert.ok(melody(0, 10) >= 6 && melody(12, 30) >= 20);
});

test('a new stage starts its own song at the next bar line, in its own key', () => {
  const r = renderMusic({ stage: 3, timeline: [['calm', 14], ['calm', 14, 4]] });
  const pads = r.events.filter(e => e.voicePriority === 2 && e.layer === 0).map(e => e.when).filter((w, i, all) => !i || w !== all[i - 1]);
  const first = r.events.find(e => e.voicePriority === 2 && Math.abs(e.freq - hz(62 + 5)) < 0.01);
  assert.ok(first && first.when > 14 && first.when < 14 + 2.4, 'the key of stage 4 (+5) opens on the tonic chord');
  const before = pads.filter(w => w < first.when).at(-1);
  assert.ok(Math.abs(first.when - before - 16 * r.stepLen) < 0.25, 'one bar after the last chord of stage 3');
});

test('stopping the score silences it and a stopped score follows the mode without a clock', () => {
  const cleared = [], gains = [];
  const buses = [];
  const synth = {
    ctx: { state: 'running', currentTime: 5 }, duck: { gain: {} }, clear: channel => cleared.push(channel),
    bus: () => { const bus = { gain: { setTargetAtTime: (...a) => gains.push(a) } }; buses.push(bus); return bus; },
    instrument: () => ({ tone() {}, noise() {} }),
  };
  const score = createScore(synth);
  score.setMode('boss', false, 6);
  assert.equal(gains.length, 6, 'a stopped score changes the layers at once');
  assert.deepEqual(gains.map(a => a[0]), [0, 1, 1, 1, 0, 0]);
  score.setMode('boss', false, 6);
  assert.equal(gains.length, 6, 'the same mode touches nothing');
  const realSet = globalThis.setInterval, realClear = globalThis.clearInterval;
  let timers = 0;
  globalThis.setInterval = () => ++timers;
  globalThis.clearInterval = () => { timers--; };
  try {
    score.run(true);
    assert.equal(timers, 1);
    score.run(true);
    assert.equal(timers, 1);
    score.run(false);
    assert.equal(timers, 0);
    assert.deepEqual(cleared, ['music']);
  } finally { globalThis.setInterval = realSet; globalThis.clearInterval = realClear; }
});
