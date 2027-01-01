import { hz } from './synth.js';
import { actOf } from '../data/late.js';
import { planBar, KIND, NO_BASS, BREAK_BASS } from './phrases.js';
import { ZONE_PALETTES, isBuilt } from '../data/forest-year.js';
import { springAct } from '../data/spring/chapters.js';

const chapters = [
  { transpose: 0, bpm: 106 }, { transpose: 2, bpm: 110 }, { transpose: -3, bpm: 112 },
  { transpose: 5, bpm: 115 }, { transpose: 7, bpm: 118 },
  { transpose: 3, bpm: 120 }, { transpose: -2, bpm: 122 }, { transpose: 7, bpm: 124 },
];
// 3.2.0 the four acts of stages 9-20 (late.js ACTS) each have a key none of stages 1-8 uses and a tempo of their own: 1막 a calm step
// up, 2막 a bright cold key, 3막 the slowest and lowest (the long night), 4막 the highest and quickest (the last winter). 3.2.3: `start`
// now offsets the act's song (the seed of phrases.js), and each act has its own instrument colours (PALETTES).
export const ACT_KEYS = Object.freeze([
  Object.freeze({ transpose: 1, bpm: 110, start: 1 }), Object.freeze({ transpose: 4, bpm: 118, start: 3 }),
  Object.freeze({ transpose: -5, bpm: 100, start: 5 }), Object.freeze({ transpose: 9, bpm: 128, start: 7 }),
]);

// 3.2.3 instrument colours: the meadow (stages 1-4, the old marimba), the first winter (5-8, a music box), then one for each act: a harp,
// glass bells, the night's flute over a dark drone, and the last winter's bright, driving saws. A voice is a plain description whose
// note options are built once below, so the scheduler allocates none per note.
// lead: wave, low-pass (the fever lets more through), length in seconds, gain, an upper partial (ratio, gain, length); pad and bass:
// wave, low-pass, gain; arp: the build phase's harp (length in beats); drum: the pitch of the kick, snare and hat.
const PALETTES = [
  { lead: { wave: 'triangle', lp: 1550, lpFever: 2600, len: 0.37, gain: 0.115, partial: 3.98, pGain: 0.028, pLen: 0.06 },
    pad: { gain: 0.053, attack: 0.18 }, bass: { wave: 'triangle', lp: 570, gain: 0.14 },
    arp: { wave: 'sine', lp: 0, gain: 0.05, len: 0.6 }, drum: { kick: 151, snare: 1700, hat: 4800 } },
  { lead: { wave: 'sine', lp: 3400, lpFever: 4200, len: 0.42, gain: 0.105, partial: 2, pGain: 0.03, pLen: 0.16 },
    pad: { wave: 'triangle', gain: 0.045, attack: 0.25 }, bass: { wave: 'sine', lp: 400, gain: 0.17 },
    arp: { wave: 'sine', lp: 0, gain: 0.05, len: 0.55 }, drum: { kick: 140, snare: 2000, hat: 6000 } },
  { lead: { wave: 'triangle', lp: 2300, lpFever: 3000, len: 0.3, gain: 0.11, attack: 0.002, partial: 2, pGain: 0.035, pLen: 0.1 },
    pad: { gain: 0.05, attack: 0.2 }, bass: { wave: 'triangle', lp: 700, gain: 0.14 },
    arp: { wave: 'triangle', lp: 1800, gain: 0.045, len: 0.5 }, drum: { kick: 156, snare: 1800, hat: 5200 } },
  { lead: { wave: 'sine', lp: 4000, lpFever: 4800, len: 0.55, gain: 0.095, partial: 2.76, pGain: 0.04, pLen: 0.2 },
    pad: { gain: 0.05, attack: 0.3 }, bass: { wave: 'sine', lp: 450, gain: 0.15 },
    arp: { wave: 'sine', lp: 0, gain: 0.045, len: 0.7 }, drum: { kick: 130, snare: 2400, hat: 6500 } },
  { lead: { wave: 'sine', lp: 1200, lpFever: 1800, len: 0.6, gain: 0.105, attack: 0.03, partial: 2, pGain: 0.02, pLen: 0.25 },
    pad: { wave: 'sawtooth', lp: 480, gain: 0.048, attack: 0.45 }, bass: { wave: 'sine', lp: 380, gain: 0.19 },
    arp: { wave: 'sine', lp: 0, gain: 0.04, len: 0.8 }, drum: { kick: 120, snare: 1400, hat: 3600 } },
  { lead: { wave: 'sawtooth', lp: 2000, lpFever: 3000, len: 0.3, gain: 0.13, partial: 2, pGain: 0.02, pLen: 0.1 },
    pad: { wave: 'sawtooth', lp: 900, gain: 0.05, attack: 0.2 }, bass: { wave: 'sawtooth', lp: 520, gain: 0.2 },
    arp: { wave: 'triangle', lp: 2400, gain: 0.05, len: 0.45 }, drum: { kick: 165, snare: 1900, hat: 5600 } },
  // 3.8.0 봄숲 spring1: 2부 act 1 (눈 녹는 개울), the meadow's palette made lighter and quicker: a water-drop lead (a short bright sine with a
  // glassy third partial that dies at once, like a drop into the brook), a thinner pad and bass, crisper drums, 6% faster (`tempo`).
  { lead: { wave: 'sine', lp: 4200, lpFever: 5200, len: 0.24, gain: 0.112, attack: 0.002, partial: 3.01, pGain: 0.036, pLen: 0.045 },
    pad: { gain: 0.042, attack: 0.22 }, bass: { wave: 'triangle', lp: 640, gain: 0.118 },
    arp: { wave: 'sine', lp: 0, gain: 0.05, len: 0.42 }, drum: { kick: 158, snare: 2100, hat: 6200 }, tempo: 1.06 },
].map(p => {
  const lead = p.lead, pad = { wave: undefined, lp: undefined, ...p.pad }, d = p.drum;
  const opts = (wave, lp) => ({ wave, lp, attack: lead.attack });
  return {
    tempo: p.tempo ?? 1,
    lead: { ...lead, opts: opts(lead.wave, lead.lp), feverOpts: opts(lead.wave, lead.lpFever) },
    pad: { gain: pad.gain, opts: { attack: pad.attack, hold: 0.6, wave: pad.wave, lp: pad.lp },
      swell: { attack: 0.55, hold: 0.7, wave: pad.wave, lp: pad.lp } },
    bass: { gain: p.bass.gain, opts: { wave: p.bass.wave, lp: p.bass.lp, attack: 0.016 } },
    arp: { ...p.arp, opts: { wave: p.arp.wave, lp: p.arp.lp || undefined, attack: 0.006 } },
    drum: { kick: d.kick, snare: d.snare, hat: d.hat, kickTo: { to: 54 }, snareTo: { to: d.snare * 0.476 }, ghostTo: { to: d.snare * 0.9 },
      hatTo: { to: d.hat * 0.65 }, openTo: { to: d.hat * 0.6 }, crashTo: { to: d.hat * 1.1 }, stingTo: { to: 38 } },
  };
});
// The leader's own voices under the same melody, in every stage: a hard sawtooth bass and drone.
const BOSS = {
  lead: { len: 0.3, gain: 0.12, partial: 2.01, pGain: 0,  pLen: 0.12, opts: { wave: 'triangle', lp: 1300 }, feverOpts: { wave: 'triangle', lp: 2000 } },
  pad: { gain: 0.064, opts: { attack: 0.25, hold: 0.6, wave: 'sawtooth', lp: 640 } },
  bass: { gain: 0.18, opts: { wave: 'sawtooth', lp: 430, attack: 0.016 } },
};
const PARTIAL = { priority: -5 }, ECHO = { at: 0.012, priority: -1 };
const SAW_STAB = { wave: 'sawtooth', lp: 620, attack: 0.019, hold: 0.32 };
const GROWL = { wave: 'sawtooth', lp: 420, attack: 0.02 };
const SNARE_BODY = { to: 145 }, TOM_LOW = { to: 85 }, TOM_HIGH = { to: 140 };
const FESTIVAL_CLAPS = [0.009, 0.034].map(at => ({ at, q: 0.82 }));
// 3.7.0 숲의 한 해: a built zone of the endless forest (its id, or null) plays its own colours (data/forest-year.js ZONE_PALETTES) in the stage's key.
// 3.8.0 봄숲: a 2부 run (`spring`) plays its act's palette (SPRING_PALETTES: act 1 is spring1; later acts take act 1's until they have their own).
// 4.0.0: a zone's row is written before its zone is built (풍차 언덕), so only a built zone's palette plays.
const SPRING_PALETTES = Object.freeze({ 1: 6 });
export const paletteOf = (stage, zone = null, spring = false) => spring ? SPRING_PALETTES[springAct(stage).id] ?? SPRING_PALETTES[1] :
  (isBuilt(zone) ? ZONE_PALETTES[zone].music : null) ?? (stage <= 4 ? 0 : stage <= 8 ? 1 : 1 + (actOf(stage)?.id ?? 4));

// Layer buses: [body, boss body, drums, boss accent, festival, build-phase harp]. The body (pad, bass and melody) plays on the first
// bus in the build phase and in a wave alike, so the chord carries over a change of mode; only the harp and the drums cross-fade.
const LAYERS = {
  calm:   [1, 0, 0, 0, 0, 1],
  wave:   [1, 0, 1, 0, 0, 0],
  boss:   [0, 1, 1, 1, 0, 0],
  finale: [1, 0, 0.82, 0, 1, 0],
};
const RANK = { calm: 0, wave: 1, finale: 1.5, boss: 2 };
// Time constants of a cross-fade: a harder mode comes in fast, a gentler one lets the old layers ring out.
const FADE_IN = 0.12, FADE_OUT = 0.4;
// A lifted phrase goes an octave up unless that passes this note (then an octave down).
const OCTAVE_TOP = 93;
// The extras of a step play only while fewer than this many notes sound.
const SOFT_LIMIT = 8;

export function createScore(synth) {
  const { ctx } = synth;
  const outputs = LAYERS.calm.map(gain => synth.bus(synth.duck, gain));
  let mode = 'calm', want = 'calm', kind = 0;
  let chapter = chapters[0], fever = false, beatLength = 60 / chapter.bpm;
  let stage = 1, seed = 977, pal = PALETTES[0], palZone = null;
  let next = 0;
  let step = 0;
  let timer = null;
  // The song's bar 0 is the step `origin`; a new stage restarts it at the next bar line. `plan` is the current bar's score.
  let origin = 0, restart = false, plan = null;
  // `due`: strike the chord now (the start, or a change to or from the boss part way through a bar). `calmEnd`: the step the quiet bars after a
  // wave end at. `sting`: a hit as a harder mode comes in (1 a wave, 2 a leader).
  let due = true, calmEnd = -1, sting = 0;

  // Stages 1-8 keep their own keys; a late stage takes its act's key and tempo. Endless plays the stage 8 key.
  const keyOf = n => n <= chapters.length ? chapters[n-1] : ACT_KEYS[(actOf(n)?.id ?? 4) - 1];
  function setMode(value, active = false, chapterNumber = 1, zone = null, spring = false) {
    const number = chapterNumber >= 1 ? chapterNumber : 1;
    chapter = keyOf(number);
    fever = active;
    // 3.7.0: a zone that comes or goes changes the colours only; the song plays on. 3.8.0: so does a change of campaign.
    const look = spring ? 'spring' : zone;
    if (look !== palZone) { palZone = look; pal = PALETTES[paletteOf(stage, zone, spring)]; }
    if (number !== stage) {
      stage = number;
      pal = PALETTES[paletteOf(number, zone, spring)];
      seed = number * 977 + (chapter.start ?? 0) * 31;
      // A running score finishes its bar; a stopped one starts the new stage's song from its first bar.
      if (timer === null) { origin = step; plan = null; } else restart = true;
    }
    want = value;
    // A stopped score has no next beat to wait for.
    if (timer === null && want !== mode) retarget(step, ctx.currentTime);
  }
  // Move to the wanted mode on a beat: the layers cross-fade from the beat's own time, the chord is struck again and, coming back to
  // the build phase from a wave, the next two to three bars are the quiet breakdown.
  function retarget(n, t) {
    const from = mode;
    mode = want;
    kind = KIND[mode === 'finale' ? 'wave' : mode];
    const levels = LAYERS[mode], tc = RANK[mode] > RANK[from] ? FADE_IN : FADE_OUT;
    for (let i = 0; i < outputs.length; i++) outputs[i].gain.setTargetAtTime(levels[i], t, tc);
    // The pad and bass sit on one bus for the build phase and a wave, so only a change to or from the boss's bus strikes them again.
    due = (from === 'boss') !== (mode === 'boss');
    plan = null;
    sting = RANK[mode] > RANK[from] ? (mode === 'boss' ? 2 : 1) : 0;
    calmEnd = kind === 0 && RANK[from] >= 1 ? n + ((16 - ((n - origin) & 15)) & 15) + 32 : -1;
  }
  function voice(layer, when, priority) {
    return synth.instrument('music', outputs[layer], when, priority);
  }
  // The synth keeps ten voices for the score and cuts the quietest when an eleventh comes. The scheduler therefore books every note's
  // end, plays what a step needs first and then only as many of its extras (partials, hats, ticks, the second clap) as fit under eight.
  const ends = new Float64Array(96);
  let booked = 0;
  function tone(v, t, freq, dur, gain, opts) {
    v.tone(freq, dur, gain, opts);
    ends[booked] = t + dur;
    booked = booked + 1 === ends.length ? 0 : booked + 1;
  }
  function noise(v, t, freq, dur, gain, opts) {
    v.noise(freq, dur, gain, opts);
    ends[booked] = t + dur;
    booked = booked + 1 === ends.length ? 0 : booked + 1;
  }
  function room(t) {
    let live = 0;
    for (let i = 0; i < ends.length; i++) if (ends[i] > t) live++;
    return SOFT_LIMIT - live;
  }
  // The drum glyphs: the first four are the groove's body, the last three its extras.
  function strike(d, glyph, t, d0, soft) {
    if (soft) {
      switch (glyph) {
        case 's': noise(d, t, d0.snare * 1.3, 0.05, 0.06, d0.ghostTo); break;
        case 'h': noise(d, t, d0.hat, 0.066, 0.075, d0.hatTo); break;
        case 'o': noise(d, t, d0.hat * 0.9, 0.16, 0.07, d0.openTo); break;
      }
      return;
    }
    switch (glyph) {
      case 'K': tone(d, t, d0.kick, 0.15, 0.19, d0.kickTo); break;
      case 'k': tone(d, t, d0.kick, 0.1, 0.11, d0.kickTo); break;
      case 'S':
        noise(d, t, d0.snare, 0.105, 0.16, d0.snareTo);
        tone(d, t, 201, 0.064, 0.062, SNARE_BODY);
        break;
      case 'T': tone(d, t, 150, 0.18, 0.15, TOM_LOW); break;
      case 't': tone(d, t, 230, 0.12, 0.12, TOM_HIGH); break;
    }
  }
  function schedule(n, t) {
    if (restart && ((n - origin) & 15) === 0) { origin = n; restart = false; plan = null; }
    if (((n - origin) & 3) === 0 && want !== mode) retarget(n, t);
    const rel = n - origin, beat = rel & 15, bar = rel >> 4;
    if (plan === null || plan.bar !== bar) plan = planBar(seed, bar, kind);
    const calm = kind === 0, boss = kind === 2, body = boss ? 1 : 0;
    const quiet = calm && n < calmEnd;
    const tr = chapter.transpose, chord = plan.chord, tones = chord[3];
    const lead = boss ? BOSS.lead : pal.lead;
    // The step's extras, played last: the lead's partial and echo, the hats, the boss's tick, the festival's second clap.
    let mallet = null, melody = 0, hiss = false;

    if (beat === 0 || due) {
      const pad = voice(body, t, 2);
      const length = beatLength * (16 - beat) * 0.2375;
      const set = boss ? BOSS.pad : pal.pad;
      const opts = quiet ? set.swell : set.opts;
      for (let i = 1; i < 3; i++) tone(pad, t, hz(chord[i] + tr), length, set.gain, opts);
    }
    const bass = quiet ? BREAK_BASS : plan.bass;
    let semi = bass.semi[beat], hold = bass.len[beat];
    if (semi === NO_BASS && due) { semi = 0; hold = Math.min(1.65, (16 - beat) * 0.2); }
    if (semi !== NO_BASS) {
      const set = boss ? BOSS.bass : pal.bass;
      tone(voice(body, t, 5), t, hz(chord[0] + semi + tr), beatLength * hold, set.gain, set.opts);
    }
    due = false;
    if ((beat & 1) === 0 && !quiet) {
      let degree = plan.cell[beat >> 1];
      if (degree >= 0) { if (plan.flip) degree = 4 - degree; } else if (beat === 14 && plan.pickup) degree = 1;
      // The build phase keeps the quarter-note positions only, softer and longer.
      if (degree >= 0 && !(calm && (beat & 2))) {
        const shift = plan.lift ? (tones[4] + tr + 12 <= OCTAVE_TOP ? 12 : -12) : 0;
        melody = hz(tones[degree] + tr + shift);
        // Odd eighths lay back slightly.
        mallet = voice(body, t + ((beat & 3) ? 0.012 : 0), 6);
        tone(mallet, t, melody, calm ? lead.len * 1.2 : lead.len, (calm ? lead.gain * 0.8 : lead.gain) * (1 + Math.random() * 0.14),
          fever ? lead.feverOpts : lead.opts);
      }
    }
    if (calm) {
      let d = (quiet ? plan.sparse : plan.arp)[beat];
      // Every fourth bar the harp runs up into the next phrase.
      const run = !quiet && (bar & 3) === 3 && beat >= 12;
      if (run) d = beat - 12 + ((bar & 7) === 7 ? 1 : 0);
      if (d >= 0) tone(voice(5, t, 3), t, hz(tones[d] + tr), beatLength * (run ? 0.3 : pal.arp.len), pal.arp.gain, pal.arp.opts);
    } else {
      const g = plan.groove, f = plan.fill, x = f !== null && beat >= f.from ? beat - f.from : -1;
      const k = x >= 0 ? f.k[x] : g.k[beat], s = x >= 0 ? f.s[x] : g.s[beat];
      const h = x >= 0 ? f.h[x] : g.h[beat], tom = x >= 0 ? f.t[x] : g.t[beat];
      const crash = beat === 0 && plan.crash;
      if (k !== '.' || s !== '.' || h !== '.' || tom !== '.' || crash || sting) {
        const drums = voice(2, t, 4), d0 = pal.drum;
        if (sting) tone(drums, t, 110, 0.45, 0.21, d0.stingTo);
        strike(drums, k, t, d0, false);
        strike(drums, s, t, d0, false);
        strike(drums, tom, t, d0, false);
        if (h !== '.' && room(t) > 0) strike(drums, h, t, d0, true);
        if (s === 's' && room(t) > 0) strike(drums, s, t, d0, true);
        if ((crash || sting) && room(t) > 0) noise(voice(2, t, 1), t, d0.hat * 1.4, 0.5, 0.06, d0.crashTo);
      }
      if (sting === 2) tone(voice(3, t, 4), t, hz(chord[0] + tr), 0.6, 0.12, GROWL);
      sting = 0;
    }
    if (boss) {
      const a = plan.accent;
      hiss = a.tick[beat] === 'x';
      if (a.stab[beat] === 'X') tone(voice(3, t, 3), t, hz(chord[0] + 12 + tr), 0.19, 0.10, SAW_STAB);
    } else if (mode === 'finale') {
      const fest = plan.festival, bell = fest.bell[beat], clap = fest.clap[beat] === 'c';
      if (bell !== '.' || clap) {
        const festival = voice(4, t, 4);
        if (bell !== '.') {
          const f = hz(tones[+bell] + 12 + tr);
          tone(festival, t, f, 0.36, 0.068);
          if (room(t) > 0) tone(festival, t, f * 2.74, 0.09, 0.014);
        }
        if (clap) {
          noise(festival, t, 1220, 0.07, 0.14, FESTIVAL_CLAPS[0]);
          if (room(t) > 0) noise(festival, t, 1220, 0.07, 0.14, FESTIVAL_CLAPS[1]);
        }
      }
    }
    // The extras.
    if (mallet !== null) {
      if (lead.pGain && room(t) > 0) tone(mallet, t, melody * lead.partial, lead.pLen, lead.pGain, PARTIAL);
      if (fever && room(t) > 0) tone(mallet, t, melody * 2, 0.24, 0.047, ECHO);
    }
    if (hiss && room(t) > 0) noise(voice(3, t, 3), t, 4200, 0.040, 0.058);
  }
  function tick() {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (next < now) {
      const missed = Math.ceil((now - next) / (beatLength / 4));
      next += missed * beatLength / 4;
      const bar = (step - 1 - origin) >> 4;
      step += missed;
      // A skipped bar line takes its chord with it: strike it at the next step.
      if (((step - 1 - origin) >> 4) !== bar) due = true;
    }
    while (next < now + 0.12) {
      beatLength += (60 / (chapter.bpm * pal.tempo) - beatLength) * 0.32;
      schedule(step++, next);
      next += beatLength / 4;
    }
  }
  function run(on) {
    if (on === (timer !== null)) return;
    if (on) {
      next = ctx.currentTime + 0.025;
      due = true;
      sting = 0;
      tick();
      timer = setInterval(tick, 25);
    } else {
      clearInterval(timer);
      timer = null;
      synth.clear('music');
    }
  }
  // level, hold: how far down and for how long (6.0.0 the valley before a horde: 55% until it bursts out).
  function duck(level = 0.5, hold = 0.6) {
    const t = ctx.currentTime;
    const g = synth.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level, t, hold > 1 ? 0.25 : 0.018);
    g.setTargetAtTime(1, t + hold, 0.13);
  }
  return { setMode, run, duck };
}
