import { regions, source } from './regions.js';
import { clamp, rng } from '../math.js';

const samples = ['wind.mp3', 'boost.mp3', 'hit.mp3'];
export const SOUND_FILES = [...new Set(regions.map((region) => region.song)), ...samples];

// The three scores stay at their recorded tempo. Slightly compensate for
// the lower average loudness of Redshift before applying gameplay dynamics.
const trackLevel = { 'wing-slipstream.mp3': 0.68, 'wing-redshift.mp3': 0.76, 'wing-polarlight.mp3': 0.66 };
const silent = () => {};
function gain(ctx, output, value = 0) {
  const node = ctx.createGain();
  node.gain.value = value;
  node.connect(output);
  return node;
}
function filter(ctx, output, type, hz, q) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = hz;
  node.Q.value = q;
  node.connect(output);
  return node;
}
function panner(ctx, output, pan = 0) {
  if (!ctx.createStereoPanner) return gain(ctx, output, 1);
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(output);
  return node;
}
function glide(param, value, t, speed = 0.042) {
  if (param) param.setTargetAtTime(value, t, speed);
}

// One short mono noise texture. Filters and envelopes create non-pitched
// passing sounds, so the same small buffer serves even on a weak connection.
function airBuffer(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = b.getChannelData(0),
    random = rng(14641);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  return b;
}

// Call unlock() and prepare(themeId) on the course-selection gesture,
// start() at launch and on retries, then frame(chase, flight, events).
// stop() silences a run while retaining the context for the next tap.
export class FlightSound {
  constructor() {
    this.enabled = this.musicEnabled = this.effectsEnabled = true;
    this.mode = 'stopped';
    this.clips = {};
    this.voices = new Set();
    this.lastMix = -1;
    this.theme = 0;
    this.closed = false;
    this.serial = 0;
  }

  // The caller invokes this from a pointer or key gesture. iOS requires
  // resume() and a first source start in that synchronous call stack.
  unlock() {
    if (this.closed || !this.enabled) return;
    if (!this.ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        const a = (this.ctx = new Context({ latencyHint: 'interactive' }));
        const limiter = a.createDynamicsCompressor();
        limiter.threshold.value = -7;
        limiter.knee.value = 6;
        limiter.ratio.value = 9;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.16;
        limiter.connect(a.destination);
        this.master = gain(a, limiter, 0.85);
        this.music = gain(a, this.master);
        this.lowPass = filter(a, this.music, 'lowpass', 17500, 0.32);
        this.effects = gain(a, this.master);
        this.noise = airBuffer(a);
        const prime = a.createBufferSource();
        prime.buffer = a.createBuffer(1, 1, a.sampleRate);
        prime.connect(this.master);
        prime.onended = () => prime.disconnect();
        prime.start();
      } catch {
        this.ctx?.close?.()?.catch(silent);
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume()?.catch(silent);
    this.sync();
  }

  // Decode only the three short effects. Never retain a long stereo music
  // buffer: one streaming HTMLMediaElement is reused between courses.
  async prepare(themeId) {
    if (this.closed) return;
    this.theme = regions[themeId] ? themeId : 0;
    this.mode = 'ready';
    this.silence();
    this.unlock();
    await this.loading;
  }
  load() {
    if (this.loading) return;
    const a = this.ctx;
    const controller = (this.controller = new AbortController());
    let timer;
    const cutoff = new Promise((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve();
      }, 2400);
    });
    const clips = samples.map(async (file) => {
      try {
        const response = await fetch(source(file), { signal: controller.signal });
        if (!response.ok) return;
        const raw = await response.arrayBuffer();
        if (a !== this.ctx) return;
        const buffer = await a.decodeAudioData(raw);
        if (a === this.ctx) this.clips[file] = buffer;
      } catch {
        /* No sample is required to fly. */
      }
    });
    this.loading = Promise.race([Promise.all(clips), cutoff])
      .then(() => {
        clearTimeout(timer);
        if (this.ctx !== a) return;
        // An instant retry can start before MP3 decode finishes.
        if (this.wind?.stream.buffer === this.noise && this.clips['wind.mp3']) this.stopWind();
        this.windOn();
      })
      .catch(silent);
  }
  stream() {
    const song = regions[this.theme].song;
    const a = this.ctx;
    try {
      if (!this.player) {
        const el = new Audio();
        el.preload = 'auto';
        el.loop = true;
        el.setAttribute('playsinline', '');
        this.streamNode = a.createMediaElementSource(el);
        this.streamNode.connect(this.lowPass);
        this.player = el;
      }
      const el = this.player;
      if (song !== this.track || el.error) {
        this.track = song;
        el.src = source(song);
      }
      if (el.paused) el.play()?.catch(silent);
    } catch {
      // A browser with Web Audio but no media element source can still play FX.
    }
  }
  start() {
    if (this.closed) return;
    this.mode = 'flying';
    this.silence();
    this.lastMix = this.lastDive = this.lastNear = -10;
    this.wasDiving = false;
    this.unlock();
  }
  pause() {
    if (this.mode === 'stopped' || this.mode === 'paused') return;
    this.prior = this.mode;
    this.mode = 'paused';
    this.sync();
  }
  resume() {
    if (this.closed || this.mode !== 'paused') return;
    this.mode = this.prior;
    this.lastMix = -1;
    this.unlock();
  }
  stop() {
    this.mode = 'stopped';
    this.sync();
  }
  toggle(enabled, musicEnabled, effectsEnabled) {
    this.enabled = !!enabled;
    this.musicEnabled = !!musicEnabled;
    this.effectsEnabled = !!effectsEnabled;
    if (this.enabled && this.mode !== 'stopped') this.unlock();
    else this.sync();
  }
  sync() {
    if (!this.ctx) return;
    const a = this.ctx,
      t = a.currentTime;
    const active = this.mode !== 'stopped' && this.mode !== 'paused' && this.enabled;
    const useFX = active && this.effectsEnabled;
    const useMusic = active && this.musicEnabled;
    if (useMusic) this.stream();
    else this.player?.pause();
    if (useFX) {
      this.load();
      this.windOn();
    } else this.silence();
    glide(this.master.gain, this.enabled ? 0.85 : 0, t, 0.012);
    glide(
      this.music.gain,
      useMusic ? (this.mode === 'flying' ? trackLevel[this.track] || 0.66 : 0.26) : 0,
      t,
      useMusic ? 0.077 : 0.012,
    );
    glide(this.lowPass.frequency, this.mode === 'ready' ? 8300 : 17500, t, 0.12);
    glide(this.effects.gain, useFX ? 1 : 0, t, 0.025);
  }
  windOn() {
    if (!this.ctx || this.wind || this.mode !== 'flying' || !this.enabled || !this.effectsEnabled) return;
    const a = this.ctx;
    const pan = panner(a, this.effects);
    const level = gain(a, pan);
    const low = filter(a, level, 'lowpass', 4100, 0.3);
    const stream = a.createBufferSource();
    stream.buffer = this.clips['wind.mp3'] || this.noise;
    stream.loop = true;
    stream.connect(low);
    stream.start();
    const rush = gain(a, this.effects);
    const high = filter(a, rush, 'bandpass', 430, 1.9);
    const noise = a.createBufferSource();
    noise.buffer = this.noise;
    noise.loop = true;
    noise.connect(high);
    noise.start();
    this.wind = { stream, level, low, pan, noise, rush, high };
  }
  stopWind() {
    if (this.wind) {
      const { stream, noise, pan, rush } = this.wind;
      stream.stop();
      noise.stop();
      pan.disconnect();
      rush.disconnect();
      this.wind = null;
    }
  }
  silence() {
    this.stopWind();
    for (const node of this.voices) {
      node.stop();
      node.disconnect();
    }
    this.voices.clear();
  }

  // Envelope and panning are scheduled on the audio clock, independent of
  // dropped frames. Cap concurrent transients during chained gate events.
  play(node, out, seconds, volume, attack, pan = 0, to = pan) {
    const a = this.ctx,
      t = a.currentTime;
    if (this.voices.size >= 12) return;
    const p = panner(a, this.effects, pan);
    if (p.pan && to !== pan) {
      p.pan.setValueAtTime(pan, t);
      p.pan.linearRampToValueAtTime(to, t + seconds * 0.54);
    }
    const level = gain(a, p);
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(volume, t + attack);
    level.gain.linearRampToValueAtTime(volume * 0.64, t + attack + (seconds - attack) * 0.24);
    level.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    out.connect(level);
    this.voices.add(node);
    node.onended = () => {
      this.voices.delete(node);
      node.disconnect();
      out.disconnect();
      level.disconnect();
      p.disconnect();
    };
    node.start(t);
    node.stop(t + seconds + 0.01);
  }
  pass(from, to, seconds, volume, pan = 0, end = pan, q = 1.15) {
    const a = this.ctx,
      t = a.currentTime;
    const node = a.createBufferSource();
    node.buffer = this.noise;
    node.playbackRate.value = 0.96 + 0.019 * (this.serial++ % 4);
    const tone = a.createBiquadFilter();
    tone.type = 'bandpass';
    tone.Q.value = q;
    tone.frequency.setValueAtTime(from, t);
    tone.frequency.exponentialRampToValueAtTime(to, t + seconds * 0.73);
    node.connect(tone);
    this.play(node, tone, seconds, volume, seconds * 0.25, pan, end);
  }
  cue(from, to, seconds, volume) {
    const a = this.ctx,
      t = a.currentTime,
      osc = a.createOscillator();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + seconds * 0.6);
    this.play(osc, osc, seconds, volume, 0.008);
  }
  sample(file, rate, level, length) {
    const b = this.clips[file];
    if (!b) return;
    const voice = this.ctx.createBufferSource();
    voice.buffer = b;
    voice.playbackRate.value = rate;
    this.play(voice, voice, Math.min(length, b.duration / rate), level, file === 'hit.mp3' ? 0.004 : 0.141);
  }
  event(e, me) {
    // Only brief UI confirmation sweeps are pitched. Air passing the suit
    // and the transients of impacts carry the rest of the feedback.
    switch (e.type) {
      case 'go':
        this.pass(150, 2400, 0.73, 0.67);
        this.cue(150, 59, 0.29, 0.18);
        break;
      case 'roll':
        this.pass(2730, 240, 0.62, 0.43, -e.sign * 0.93, e.sign * 0.93);
        break;
      case 'boost':
        this.sample('boost.mp3', 1.1, 0.51, 0.89);
        this.pass(580, 3950, 0.51, 0.4);
        break;
      case 'gate': {
        const hz = (e.low ? 612 : 744) + Math.min(e.combo || 0, 9) * 22;
        this.cue(hz, hz * (e.bonus ? 2.4 : e.perfect ? 1.68 : 1.26), e.perfect ? 0.19 : 0.126, e.bonus ? 0.15 : 0.103);
        if (e.bonus || e.perfect) this.pass(1800, 4800, 0.21, 0.163);
        break;
      }
      case 'miss':
        this.pass(1150, 225, 0.18, 0.19, clamp(-me.bank, -0.65, 0.65));
        break;
      case 'graze':
        this.pass(4100, 910, 0.182, 0.44, clamp(me.bank, -0.83, 0.83));
        break;
      case 'thread':
        // The exit whoosh compresses as crossing speed increases.
        this.pass(me.v > 72 ? 1630 : 1370, 102, clamp(37 / me.v, 0.36, 0.74), 0.74);
        break;
      case 'swoop':
        this.pass(220, 3570, 0.39, 0.56);
        this.cue(372, 1560, 0.21, 0.115);
        break;
      case 'trick':
        this.cue(865, 1910, 0.24, 0.12);
        break;
      case 'knife':
        this.pass(1140, 5600, 0.345, 0.48, -0.71, 0.83, 3.9);
        this.cue(968, 2470, 0.26, 0.134);
        break;
      case 'near':
        if (this.ctx.currentTime - this.lastNear > 1.25) {
          this.lastNear = this.ctx.currentTime;
          this.pass(2700, 470, 0.26, 0.29, clamp(me.bank, -0.83, 0.83));
        }
        break;
      case 'crash':
        if (e.wet) {
          this.pass(870, 4900, 0.14, 0.55);
          this.pass(6400, 400, 0.48, 0.52);
        } else this.sample('hit.mp3', e.kind === 'ground' ? 0.78 : e.kind === 'steel' ? 1.26 : 0.94, 0.77, 0.47);
        this.cue(139, 43, 0.33, 0.34);
        this.pass(3900, 120, 0.31, 0.42);
        break;
      case 'recover':
        this.cue(164, 557, 0.272, 0.14);
        this.pass(172, 3120, 0.36, 0.33);
        break;
      case 'finish':
        this.pass(200, 3640, 0.74, 0.58);
        this.cue(476, 1726, 0.42, 0.15);
        break;
    }
  }

  frame(f, j, events) {
    if (this.mode !== 'flying') return;
    if (!this.ctx || !this.enabled) {
      if (j.done) this.mode = 'finished';
      return;
    }
    const t = this.ctx.currentTime,
      p = f.me;
    const fx = this.effectsEnabled;
    // Parameter ramps keep fast stick motions smooth even at 30 FPS.
    if (t - this.lastMix >= 0.032 || events.length) {
      this.lastMix = t;
      const span = j.world.spans[j.nextSpan];
      const bridge = span && p.y < span.y ? clamp(1 - Math.abs(p.s - span.s) / (span.d * 0.5 + 24)) : 0;
      const risk = clamp(f.near + bridge * 0.7);
      const speed = clamp((p.v - 37) / 58);
      const dive = clamp((-p.pitch - 0.34) * 2.1);
      if (this.wind) {
        const { stream, level, low, pan, rush, high } = this.wind;
        const flow = j.recovering ? 0.025 : 1;
        const windGain = stream.buffer === this.noise ? 0.21 : 1;
        glide(level.gain, flow * windGain * (0.22 + 0.44 * speed + 0.16 * dive + 0.19 * risk), t, 0.085);
        glide(stream.playbackRate, 0.72 + 0.55 * speed + 0.16 * risk + 0.16 * f.dash, t, 0.115);
        // Air heard by the helmet microphone is closer and slightly muffled.
        const cutoff = 2300 + speed * 3890 + dive * 2250 + f.dash * 1830;
        glide(low.frequency, f.cam.first ? cutoff * 0.72 : cutoff, t, 0.091);
        // The nearer cliff reflects more air on that side. Helmets roll
        // with the pilot, so stereo movement is gentler in first person.
        const side = (p.x - j.world.center(p.s)) / j.world.bound(p.s);
        const turn = 0.39 * p.bank + 0.35 * Math.sin(p.spin);
        glide(pan.pan, clamp(0.36 * side * risk + turn * (f.cam.first ? 0.61 : 1), -0.83, 0.83), t, 0.057);
        glide(
          rush.gain,
          flow * ((f.cam.first ? 0.112 : 0.027) + 0.153 * speed + 0.17 * risk + 0.085 * dive + 0.174 * f.dash),
          t,
          0.057,
        );
        const openAir = 240 + speed * 540 + 304 * dive + 390 * risk + 420 * f.dash;
        glide(high.frequency, openAir * (1 - 0.68 * bridge), t, 0.065);
        glide(high.Q, 1.9 + 1.8 * bridge, t, 0.061);
      }
      if (this.musicEnabled) {
        const duck = j.recovering ? 0.21 : 1 - 0.145 * risk - 0.14 * f.dash;
        glide(this.music.gain, (trackLevel[this.track] || 0.66) * duck, t, 0.067);
        glide(this.lowPass.frequency, j.recovering ? 835 : 17500 - bridge * 11900, t, 0.069);
      }
      if (fx && dive > 0.8 && !this.wasDiving && t - this.lastDive > 1.3) {
        this.lastDive = t;
        this.pass(450, 2950, 0.54, 0.31);
      }
      this.wasDiving = dive > (this.wasDiving ? 0.35 : 0.8);
    }
    for (const e of events) {
      if (fx) {
        // Keep an impact or finish audible even when several rewards coincide.
        if ((e.type === 'crash' || e.type === 'finish') && this.voices.size > 9) {
          for (const node of this.voices) {
            node.stop();
            this.voices.delete(node);
            if (this.voices.size <= 9) break;
          }
        }
        this.event(e, p);
      }
      if (e.type === 'finish') {
        this.mode = 'finished';
        glide(this.music.gain, this.musicEnabled ? 0.25 : 0, t, 0.42);
        if (this.wind) {
          glide(this.wind.level.gain, 0, t, 0.22);
          glide(this.wind.rush.gain, 0, t, 0.21);
          this.wind.stream.stop(t + 1.4);
          this.wind.noise.stop(t + 1.4);
        }
      }
    }
  }

  dispose() {
    if (this.closed) return;
    this.stop();
    this.closed = true;
    this.controller?.abort();
    this.streamNode?.disconnect();
    if (this.player) {
      this.player.removeAttribute('src');
      this.player.load();
      this.player = null;
    }
    this.ctx?.close()?.catch(silent);
    this.clips = {};
    this.ctx = this.noise = this.master = this.effects = this.music = this.lowPass = this.streamNode = null;
  }
}
