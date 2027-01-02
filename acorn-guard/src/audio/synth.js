// Each oscillator or noise source occupies a voice for its scheduled interval.
// Reserve ten voices for the score, seventeen for effects and one for the mirror.
const LIMIT = { music: 10, sfx: 17 };
const FLOOR = 0.00008;
export const hz = midi => 440 * 2 ** ((midi - 69) / 12);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createSynth(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.82;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 9;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;
  master.connect(comp);
  comp.connect(ctx.destination);

  function bus(parent, volume = 1) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(parent);
    return node;
  }
  const sfx = bus(master);
  // The everyday sounds (priority 0 to 3) share a bed that steps back for a moment when something big speaks (bed()).
  const low = bus(sfx);
  const music = bus(master, 0.62);
  const duck = bus(music);
  const sources = { sfx: new Set(), music: new Set() };
  const wobbleCurves = new Map();
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // A few fixed stereo positions avoid allocating a panner on every pellet.
  const lane = to => Array.from({ length: 7 }, (_, i) => {
    if (!ctx.createStereoPanner || i === 3) return to;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (i - 3) * 0.22;
    pan.connect(to);
    return pan;
  });
  const positions = lane(sfx), everyday = lane(low);
  function bed(level, hold, back = 0.12) {
    const t = ctx.currentTime, g = low.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level, t, 0.02);
    g.setTargetAtTime(1, t + hold, back);
  }

  function release(v) {
    if (!v.pool.delete(v)) return;
    v.src.onended = null;
    v.src.disconnect();
    v.filter?.disconnect();
    v.env.disconnect();
    v.group?.ended();
  }

  function cut(v) {
    v.src.stop();
    release(v);
  }

  // Count overlapping reservations, including notes scheduled ahead. An
  // upcoming arpeggio can share slots with shots that end before its next note.
  function reserve(pool, cap, start, end, priority) {
    if (pool.size < cap) return true;
    const overlaps = [];
    for (const v of pool) {
      if (v.end > start && end > v.start) overlaps.push(v);
    }
    if (overlaps.length < cap) return true;

    // A long note can intersect several disjoint clusters of shorts. Only
    // simultaneous notes count. Check the attack edges before changing voices.
    const edges = new Set([start]);
    for (const v of overlaps) if (v.start > start) edges.add(v.start);
    const victims = new Map();
    for (const at of [...edges].sort((a, b) => a - b)) {
      let count = 0;
      let victim;
      for (const v of overlaps) {
        if (v.start > at || v.end <= at || victims.has(v)) continue;
        count++;
        if (v.priority >= priority) continue;
        if (!victim || v.priority < victim.priority ||
            (v.priority === victim.priority && v.end < victim.end)) victim = v;
      }
      if (count < cap) continue;
      if (!victim) return false;
      victims.set(victim, at);
    }
    for (const [v, at] of victims) {
      if (at <= v.start || at <= ctx.currentTime) {
        cut(v);
      } else {
        // Preserve the audible part of the victim until its slot is needed.
        const fade = Math.max(ctx.currentTime, v.start, at - 0.005);
        const g = v.env.gain;
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(fade);
        else {
          g.cancelScheduledValues(fade);
          g.setValueAtTime(v.levelAt(fade), fade);
        }
        g.linearRampToValueAtTime(0, at);
        v.end = at;
        v.src.stop(at);
      }
    }
    return true;
  }

  function instrument(channel, output, when, priority, pitch = 1, group = null) {
    function note(noisy, freq, dur, gain, opts) {
      const start = when + (opts.at || 0);
      const end = start + dur;
      const pool = sources[channel];
      if (!reserve(pool, LIMIT[channel], start, end, priority + (opts.priority || 0))) return;
      const src = noisy ? ctx.createBufferSource() : ctx.createOscillator();
      let filter;
      if (noisy || opts.lp) {
        filter = ctx.createBiquadFilter();
        filter.type = noisy ? (opts.filter || 'bandpass') : 'lowpass';
        filter.Q.value = opts.q ?? 0.7;
        filter.frequency.setValueAtTime(noisy ? freq * pitch : opts.lp, start);
        if (noisy && opts.to) filter.frequency.exponentialRampToValueAtTime(opts.to * pitch, end);
        src.connect(filter);
      }
      if (noisy) {
        src.buffer = noiseBuffer;
        src.loop = true;
      } else {
        src.type = opts.wave || 'sine';
        const f = freq * pitch;
        src.frequency.setValueAtTime(f, start);
        if (opts.to) src.frequency.exponentialRampToValueAtTime(opts.to * pitch, end);
        if (opts.wobble) {
          const [rate, cents] = opts.wobble;
          const key = rate + '/' + cents + '/' + dur;
          let curve = wobbleCurves.get(key);
          if (!curve) {
            curve = new Float32Array(Math.max(8, Math.ceil(dur * rate * 12)));
            for (let i = 0; i < curve.length; i++) {
              curve[i] = cents * Math.sin(2 * Math.PI * rate * dur * i / (curve.length - 1));
            }
            // Leave variable-duration recipes bounded too.
            if (wobbleCurves.size < 128) wobbleCurves.set(key, curve);
          }
          src.detune.setValueCurveAtTime(curve, start, dur);
        }
      }
      const env = ctx.createGain();
      const attack = Math.min(dur * 0.6, opts.attack ?? 0.004);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(gain, start + attack);
      if (opts.hold) env.gain.setValueAtTime(gain, start + Math.max(attack, dur * opts.hold));
      env.gain.exponentialRampToValueAtTime(FLOOR, end);
      (filter || src).connect(env);
      env.connect(group ? group.output() : output);
      const v = { pool, src, filter, env, start, end, priority: priority + (opts.priority || 0), group };
      v.levelAt = t => {
        if (t <= start + attack) return gain * (t - start) / attack;
        const decay = start + Math.max(attack, dur * (opts.hold || 0));
        return t <= decay ? gain : gain * (FLOOR / gain) ** ((t - decay) / (end - decay));
      };
      pool.add(v);
      group?.started();
      src.onended = () => release(v);
      if (noisy) src.start(start, Math.random());
      else src.start(start);
      src.stop(end);
    }
    return {
      tone: (freq, dur, gain, opts = {}) => note(false, freq, dur, gain, opts),
      noise: (freq, dur, gain, opts = {}) => note(true, freq, dur, gain, opts),
    };
  }

  function effect(dx, volume, priority, pitched, recipe) {
    const dest = (priority < 4 ? everyday : positions)[3 + Math.round(clamp(dx / 16, -1, 1) * 3)];
    let gain;
    // Include the recipe itself as a reference while it schedules its layers.
    let refs = 1;
    const group = {
      output() { return gain ??= bus(dest, volume); },
      started() { refs++; },
      ended() { if (--refs === 0) gain?.disconnect(); },
    };
    const t = ctx.currentTime + 0.002 + Math.random() * 0.006;
    const pitch = 1 + (Math.random() - 0.5) * (pitched ? 0.008 : 0.085);
    recipe(instrument('sfx', dest, t, priority, pitch, group));
    group.ended();
    let extras = 0;
    const boost=(count = 1) => {
      if (gain && refs && extras < 4) {
        extras = Math.min(4, extras + count);
        gain.gain.setTargetAtTime(volume * (1 + 0.065 * extras), ctx.currentTime, 0.008);
      }
    };
    boost.stop=()=>{for (const voice of sources.sfx) if (voice.group===group) cut(voice);};
    return boost;
  }
  function clear(channel) {
    for (const v of sources[channel]) cut(v);
  }
  return { ctx, sfx, music, duck, bus, instrument, effect, bed, clear };
}

export function createBeam(synth) {
  const { ctx } = synth;
  let current = null;
  function stop(hard = false) {
    if (!current) return;
    const { src, gain } = current;
    if (hard) {
      src.onended = null;
      src.stop();
      src.disconnect();
      gain.disconnect();
      current = null;
    } else if (!current.releasing) {
      current.releasing = true;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      src.stop(ctx.currentTime + 0.064);
    }
  }
  function update(towers) {
    let count = 0;
    let heat = 0;
    for (const tower of towers) {
      if (tower.type !== 'mirror' || tower.stunned > 0 || tower.disabled > 0) continue;
      for (const beam of tower.beams || []) {
        count++;
        heat += clamp(beam.heat || 0, 0, 1);
      }
    }
    if (!count) return stop();
    if (current?.releasing) stop(true);
    const amount = 1 - Math.exp(-0.65 * heat);
    if (!current) {
      const src = ctx.createOscillator();
      src.type = 'triangle';
      src.frequency.value = 159 + 133 * amount;
      const gain = synth.bus(synth.sfx, 0);
      src.connect(gain);
      current = { src, gain, amount: -1, releasing: false };
      src.onended = () => { src.disconnect(); gain.disconnect(); current = null; };
      src.start();
    }
    if (Math.abs(current.amount - amount) < 0.012) return;
    current.amount = amount;
    current.src.frequency.setTargetAtTime(159 + 133 * amount, ctx.currentTime, 0.09);
    // Playtest 3.0.0 ("거울 이팩트 소리가 너무 크게 들린다"): the hum sits about a third of its old level.
    current.gain.gain.setTargetAtTime(0.008 + 0.017 * amount, ctx.currentTime, 0.07);
  }
  return { stop, update };
}
