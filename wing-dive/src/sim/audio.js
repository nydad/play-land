// Procedural flight sound. The optional score is a single, streamed
// recording. All air, cloth, harness and impact sounds are local synthesis.
import { clamp, smooth, rng } from '../math.js';
import { MUSIC, source } from './biomes.js';

const ignore = () => {};
const scores = [0, 1, 2, 1, 2, 0, 0, 2];

function volume(c, to, level = 0) {
  const g = c.createGain();
  g.gain.value = level;
  g.connect(to);
  return g;
}
function filter(c, to, type, frequency, q = 0.7) {
  const b = c.createBiquadFilter();
  b.type = type;
  b.frequency.value = frequency;
  b.Q.value = q;
  b.connect(to);
  return b;
}
function stereo(c, to, pan = 0) {
  if (!c.createStereoPanner) return volume(c, to, 1);
  const p = c.createStereoPanner();
  p.pan.value = pan;
  p.connect(to);
  return p;
}
function move(param, value, time, slew = 0.055) {
  if (param && Number.isFinite(value)) param.setTargetAtTime(value, time, slew);
}

// One noise table, airborne turbulence, and a separate flapping textile
// texture. The two overlapping ends are crossfaded for sample-continuous
// loops. Sample rates below the device rate save memory on high-rate DACs.
function texture(c, kind) {
  const random = rng(84215 + kind * 14871);
  const rate = 24000;
  const count = kind === 0 ? 43411 : kind === 1 ? 83116 : 57916;
  const fade = 1920;
  const buf = c.createBuffer(kind === 1 ? 2 : 1, count, rate);
  for (let channel = 0; channel < buf.numberOfChannels; channel++) {
    const data = buf.getChannelData(channel);
    let deep = 0,
      mid = 0,
      high = 0,
      wind = 0,
      body = 0,
      impulse = 0,
      flap = 0,
      amplitude = 0;
    for (let i = 0; i < count + fade; i++) {
      const white = random() * 2 - 1;
      let value = white;
      if (kind === 1) {
        // Broadband pressure variations. Slow eddies pass behind a finer
        // turbulent layer, with DC and subsonic components removed.
        deep += (white - deep) * 0.033;
        mid += (white - mid) * 0.128;
        high += (white - high) * 0.49;
        body += (deep - body) * 0.007;
        wind += (white - wind) * 0.0008;
        value =
          ((deep - body) * 2.04 + mid * 0.38 + high * 0.087 + white * 0.024) * clamp(0.91 + wind * 13, 0.38, 1.55);
      } else if (kind === 2) {
        // Loose wing fabric emits clusters of short cracks. Avoid a regular
        // oscillator so that opening and banking do not sound motorised.
        if (random() < 0.00072) impulse = 0.4 + random() * 0.59;
        impulse *= 0.9981;
        flap += (impulse - flap) * 0.021;
        amplitude += (white - amplitude) * 0.007;
        deep += (white - deep) * 0.054;
        high += (white - high) * 0.52;
        value = (deep * 1.32 + (high - deep) * 0.54) * (flap + 0.064) * clamp(0.82 + amplitude * 10, 0.1, 1.65);
      }
      if (i < count) data[i] = value;
      else {
        const k = i - count;
        const q = smooth(k / fade);
        data[k] = data[k] * Math.sqrt(q) + value * Math.sqrt(1 - q);
      }
    }
  }
  return buf;
}

function loop(c, buffer, to, rate, offset) {
  const node = c.createBufferSource();
  node.loop = true;
  node.buffer = buffer;
  node.playbackRate.value = rate;
  node.connect(to);
  node.start(0, offset);
  return node;
}

export class Soundscape {
  constructor() {
    this.sound = true;
    this.music = false;
    this.site = 0;
    this.active = false;
    this.closed = false;
    this.shots = new Set();
    this.soundRay = {};
    this.random = rng(15084);
    this.reset();
    this.hidden = () => {
      if (!this.ctx || this.closed) return;
      if (globalThis.document.hidden) {
        this.player?.pause();
        this.ctx.suspend?.()?.catch(ignore);
      } else if (this.active) this.sync();
    };
    globalThis.document?.addEventListener('visibilitychange', this.hidden);
  }

  reset() {
    // A rollback or a seek can leave the impact tail before the audio
    // graph was suspended. Bring the wind bus back up without a new jump.
    if (this.finished && this.active && this.sound && this.air) move(this.air.gain, 1, this.ctx.currentTime, 0.034);
    this.sinceMix = 1;
    this.sinceScan = 1;
    this.left = this.right = this.enclosed = 0;
    this.close = false;
    this.flank = 0;
    this.gap = 32;
    this.closing = 0;
    this.lastCue = -Infinity;
    this.recorded = false;
    this.filled = false;
    this.opening = 0;
    this.sinceFlap = 1;
    this.sincePass = 1;
    this.finished = false;
    this.lastTime = -1;
  }

  configure({ sound = this.sound, music = this.music, site = this.site } = {}) {
    if (this.closed) return;
    this.sound = !!sound;
    this.music = !!music;
    this.site = Number.isInteger(site) && scores[site] !== undefined ? site : 0;
    this.sync();
  }

  // Enter synchronously from a user gesture. WebKit needs a source start
  // as well as resume() before this call stack returns.
  unlock() {
    if (this.closed || (!this.sound && !this.music)) return;
    if (!this.ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        const c = (this.ctx = new Context({ latencyHint: 'interactive' }));
        c.resume()?.catch(ignore);
        const prime = c.createBufferSource();
        prime.buffer = c.createBuffer(1, 1, c.sampleRate);
        prime.connect(c.destination);
        prime.onended = () => prime.disconnect();
        prime.start();
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -7.5;
        limiter.knee.value = 5;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.17;
        limiter.connect(c.destination);
        const master = volume(c, limiter, 0.83);
        this.score = volume(c, master);
        this.effects = volume(c, master);
        this.air = volume(c, this.effects);
      } catch {
        this.ctx?.close?.()?.catch(ignore);
        this.ctx = null;
        return;
      }
    }
    this.sync(true);
  }

  // Build the pressure graph once. All moving layers are rate- and
  // gain-controlled without restarting their buffers on each manoeuvre.
  build() {
    const c = this.ctx;
    this.noise = texture(c, 0);
    const buffeting = texture(c, 1);
    const textile = texture(c, 2);
    const wind = this.air;
    const pressure = (this.pressure = volume(c, wind));
    const cabin = (this.cabin = filter(c, pressure, 'lowpass', 2300, 0.26));
    const slip = (this.slip = stereo(c, wind));
    const wash = (this.wash = volume(c, slip));
    const shell = (this.shell = filter(c, wash, 'bandpass', 700, 0.71));
    const flutter = (this.flutter = stereo(c, wind));
    const cloth = (this.cloth = volume(c, flutter));
    const skirt = filter(c, cloth, 'lowpass', 4200, 0.45);
    this.bed = loop(c, buffeting, cabin, 0.8, 0.26);
    this.rush = loop(c, this.noise, shell, 0.8, 0.54);
    this.ripples = loop(c, textile, skirt, 0.8, 0.81);
    this.echo = [];
    // One reflection from each side. Both taps take the wing noise
    // before the helmet filter. Delay and absorption follow rock distance.
    for (const side of [-1, 1]) {
      const pan = stereo(c, wind, side * 0.72);
      const amount = volume(c, pan);
      const wall = filter(c, amount, 'lowpass', 1800, 0.22);
      const delay = c.createDelay(0.38);
      delay.delayTime.value = 0.19;
      delay.connect(wall);
      this.rush.connect(delay);
      this.echo.push({ delay, amount, wall });
    }
  }

  setActive(value) {
    if (this.closed) return;
    const next = !!value;
    if (next === this.active) return;
    this.active = next;
    if (next) {
      this.sinceMix = this.sinceScan = 1;
      if (this.finished) this.reset();
    } else this.release();
    this.sync();
  }

  // Suspend idle graphs following the short de-click/landing tail. A
  // paused chart therefore has no background DSP or decoding overhead.
  sync(gesture = false) {
    const c = this.ctx;
    if (!c || this.closed || c.state === 'closed') return;
    const audible = this.active && !globalThis.document?.hidden;
    if (this.sound && !this.noise && !this.disabled) {
      try {
        this.build();
      } catch {
        // A missing audio device must never disrupt the simulation.
        this.disabled = true;
        this.noise = null;
      }
    }
    clearTimeout(this.sleep);
    if ((audible && (this.music || this.sound)) || gesture) {
      if (c.state !== 'running') c.resume()?.catch(ignore);
    }
    const t = c.currentTime;
    move(this.effects.gain, this.sound ? 1 : 0, t, 0.014);
    move(this.air.gain, this.sound && audible ? 1 : 0, t, 0.034);
    if (this.music && (audible || gesture)) this.stream(gesture);
    this.mixMusic(audible && this.music);
    if (!audible || (!this.music && !this.sound)) {
      this.sleep = setTimeout(() => {
        if (this.ctx === c && (!this.active || (!this.music && !this.sound))) c.suspend?.()?.catch(ignore);
      }, 1100);
    }
  }

  // One HTMLMediaElement avoids retaining a decoded 90 s stereo track.
  // Prime playback through a zero-gain Web Audio path on the enabling tap.
  stream(gesture) {
    const c = this.ctx;
    try {
      if (!this.player) {
        const p = new Audio();
        p.preload = 'metadata';
        p.loop = true;
        p.setAttribute('playsinline', '');
        const stream = c.createMediaElementSource(p);
        stream.connect(this.score);
        this.player = p;
        this.media = stream;
      }
      const player = this.player;
      const song = MUSIC[scores[this.site]];
      if (this.song !== song) {
        this.song = song;
        player.src = source(song);
      }
      if (gesture || player.paused) player.play()?.catch(ignore);
    } catch {
      // Local file previews or a missing audio codec must never block flight.
    }
  }

  mixMusic(on) {
    clearTimeout(this.pauseMusic);
    const t = this.ctx.currentTime;
    const gain = scores[this.site] === 1 ? 0.164 : 0.143;
    move(this.score.gain, on ? gain : 0, t, on ? 0.35 : 0.025);
    if (!on && this.player) this.pauseMusic = setTimeout(() => this.player?.pause(), 160);
  }

  // A single continuously filtered burst, with a fresh slice of noise
  // and slight rate variation at each step or movement of the harness.
  burst(type, start, end, q, level, attack, length, pan = 0, delay = 0, contour = 'snap') {
    const c = this.ctx;
    if (!this.noise || this.shots.size >= (contour === 'impact' ? 22 : 18)) return;
    const t = c.currentTime + delay;
    const out = pan ? stereo(c, this.effects, pan) : this.effects;
    const f = filter(c, out, type, start, q);
    const g = volume(c, f);
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.95 + 0.1 * this.random();
    src.connect(g);
    const sweep = contour === 'sweep';
    f.frequency.setValueAtTime(start, t);
    f.frequency.exponentialRampToValueAtTime(end, t + length * (sweep ? 0.64 : 1));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    // A reflection first fills the near ear, then broadens as it passes.
    // Keep the main body of a gust longer than a button or fabric snap.
    if (sweep) {
      const body = t + attack + (length - attack) * 0.36;
      g.gain.linearRampToValueAtTime(level * 0.38, body);
      if (pan && out.pan) {
        out.pan.setValueAtTime(pan, t + attack);
        out.pan.linearRampToValueAtTime(pan * 0.44, body);
      }
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    const shot = { src, g, tail: contour === 'impact' };
    this.shots.add(shot);
    src.onended = () => {
      this.shots.delete(shot);
      src.disconnect();
      f.disconnect();
      if (pan) out.disconnect();
      g.disconnect();
    };
    src.start(t, this.random() * 0.44);
    src.stop(t + length + 0.01);
  }

  release() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const shot of this.shots) {
      if (shot.tail || shot.released) continue;
      shot.released = true;
      const g = shot.g.gain;
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else {
        const v = g.value;
        g.cancelScheduledValues(t);
        g.setValueAtTime(v, t);
      }
      g.setTargetAtTime(0, t, 0.009);
      shot.src.stop(t + 0.045);
    }
  }

  event(e) {
    if (!e || this.closed) return;
    const type = e.type;
    if (type === 'exit') {
      this.reset();
      if (this.active && this.sound && this.air) move(this.air.gain, 1, this.ctx.currentTime, 0.03);
    }
    if (!this.sound || !this.noise) return;
    if (type === 'exit') {
      // Heel, loose gravel, then the trailing foot. The jump interrupts
      // the little breaths of air on the ridge.
      this.burst('lowpass', 440, 105, 0.63, 1.08, 0.008, 0.38, -0.17);
      this.burst('bandpass', 1750, 630, 0.68, 0.51, 0.015, 0.43, -0.22, 0.024);
      this.burst('bandpass', 3710, 1460, 0.86, 0.16, 0.012, 0.41, 0.22, 0.113);
      this.burst('bandpass', 260, 1250, 0.57, 0.3, 0.16, 0.96, 0.08, 0.17);
    } else if (type === 'flight') {
      this.burst('bandpass', 2140, 580, 0.79, 0.17, 0.12, 0.64, -0.31);
    } else if (type === 'pass') {
      if (!this.active || this.finished) return;
      // The deck briefly cups the wind. The direct noise reaches the ear
      // first, then two darker returns from the opposite abutments.
      const side = clamp(e.side || 0, -1, 1);
      const flank = side < 0 ? -1 : 1;
      this.sincePass = 0;
      this.burst('lowpass', 540, 112, 0.85, 1.1, 0.02, 0.39, side * 0.26, 0, 'sweep');
      this.burst('bandpass', 3160, 490, 0.82, 0.35, 0.026, 0.37, side * 0.77, 0.007, 'sweep');
      this.burst('bandpass', 1810, 377, 0.79, 0.28, 0.038, 0.49, -flank * 0.69, 0.049, 'sweep');
      this.burst('bandpass', 1170, 280, 0.87, 0.23, 0.052, 0.61, flank * 0.54, 0.13, 'sweep');
    } else if (type === 'line' || type === 'record') {
      if (!this.active || this.finished) return;
      // Short, unpitched latch and zip. Simultaneous achievements share
      // the first click, with a second bright catch for a personal best.
      const best = type === 'record';
      if (best && this.recorded) return;
      const t = this.ctx.currentTime;
      const pan = clamp(e.side || 0, -1, 1) * 0.35;
      if (t - this.lastCue > 0.32) {
        this.burst('bandpass', 1210, 650, 1.26, 0.63, 0.004, 0.13, pan);
        this.burst('bandpass', 1970, 5600, 2.2, 0.51, 0.045, 0.19, pan, 0.01, 'sweep');
        this.lastCue = t;
      }
      if (best) {
        this.recorded = true;
        this.burst('bandpass', 4340, 2600, 1.62, 0.51, 0.004, 0.18, -pan, 0.118);
        this.burst('bandpass', 1970, 3900, 1.11, 0.33, 0.019, 0.31, -pan, 0.132, 'sweep');
      }
    } else if (type === 'deploy') {
      // Ripcord, pilot chute and line extraction. The actual inflation
      // hits below are driven by the solver's opening fraction.
      this.burst('bandpass', 3890, 1470, 1.8, 0.42, 0.004, 0.165, 0.43);
      this.burst('bandpass', 750, 3520, 0.9, 0.52, 0.07, 0.5, 0.31, 0.035);
      this.burst('bandpass', 1900, 420, 0.68, 0.38, 0.18, 0.69, -0.26, 0.096);
    } else if (type === 'canopy') {
      this.burst('lowpass', 354, 127, 0.87, 0.79, 0.012, 0.47);
      this.burst('bandpass', 1340, 290, 1.1, 0.39, 0.02, 0.69, 0.1, 0.012);
    } else if (type === 'stall') {
      for (let i = 0; i < 3; i++) {
        this.burst('lowpass', 380 + 140 * i, 134, 0.44, 0.72, 0.005, 0.27, i % 2 ? 0.54 : -0.43, i * 0.072);
      }
    } else if (type === 'recover') {
      this.burst('bandpass', 610, 1570, 0.71, 0.33, 0.05, 0.42, -0.16);
    } else if (type === 'landed' || type === 'crash') {
      if (this.finished) return;
      this.finished = true;
      const crash = type === 'crash';
      const splash = e.kind === 'water';
      const a = crash ? 1.26 + 0.39 * smooth(((e.speed ?? 54) - 9) / 42) : e.hard ? 1.23 : 1;
      move(this.air.gain, 0, this.ctx.currentTime, 0.024);
      this.release();
      this.burst('lowpass', crash ? 539 : 379, 86, 0.38, a * 1.1, 0.005, 0.48, 0, 0, 'impact');
      if (crash) this.burst('bandpass', 192, 70, 0.72, 0.59 * a, 0.017, 0.39, 0, 0.032, 'impact');
      this.burst(
        'bandpass',
        splash ? 480 : 1980,
        splash ? 3150 : 520,
        0.68,
        0.4 * a,
        0.019,
        0.62,
        -0.16,
        0.012,
        'impact',
      );
      this.burst('bandpass', splash ? 3610 : 1180, 262, 0.46, 0.31 * a, 0.057, 0.73, 0.25, 0.112, 'impact');
      if (!crash) this.burst('lowpass', 435, 105, 0.52, 0.72, 0.013, 0.26, 0.17, 0.13, 'impact');
    }
  }

  // Four samples at 8 Hz approximate lateral rock distance without firing
  // rays in the collision engine. Tall banks eclipse the distant reflection.
  scan(f) {
    const w = f.world;
    if (!w?.height) return;
    this.enclosed = 0;
    const cs = Math.cos(f.yaw || 0),
      sn = Math.sin(f.yaw || 0);
    for (const side of [-1, 1]) {
      const x = f.x + sn * 4,
        z = f.z - cs * 4;
      const near = w.height(x + cs * side * 19, z + sn * side * 19);
      const far = w.height(x + cs * side * 52, z + sn * side * 52);
      let value = Math.max(smooth((near - f.y + 21) / 26), smooth((far - f.y + 36) / 46) * 0.51);
      // A valley heightfield cannot describe the sound of a rock ceiling.
      // Sample both echoes against the same surface as the wingtips at 8 Hz.
      if (w.sandstone && f.z < -1280 && f.z > -1500) {
        const ray = this.soundRay;
        ray.t = 2;
        w.sandstone.sweep(f.x, f.y, f.z, f.x + cs * side * 36, f.y + 8, f.z + sn * side * 36, 0, ray);
        if (ray.t <= 1) {
          const strength = smooth(1 - ray.t);
          value = Math.max(value, 0.52 + 0.48 * strength);
          this.enclosed += 0.5;
        }
      }
      if (side === -1) this.left = value;
      else this.right = value;
    }
  }

  update(f, dt, first = false) {
    if (!this.active || !this.ctx || this.closed || !this.sound || !this.noise || !(dt > 0) || !f) return;
    // A replay can seek backwards or omit the event stream. Suppress
    // stale wind after its final sample and avoid duplicate impact hits.
    const elapsed = Number.isFinite(f.time) ? f.time : 0;
    if (this.lastTime > elapsed + 0.2) this.reset();
    this.lastTime = elapsed;
    if (f.landing || f.impact || f.phase === 'landed' || f.phase === 'crashed') {
      if (!this.finished)
        this.event({ ...f.landing, ...f.impact, type: f.landing || f.phase === 'landed' ? 'landed' : 'crash' });
      return;
    }
    this.sinceMix += dt;
    this.sinceScan += dt;
    this.sinceFlap += dt;
    this.sincePass += dt;
    // Control-rate smoothing continues on the audio thread between updates.
    if (this.sinceMix < 1 / 32) return;
    const step = this.sinceMix;
    this.sinceMix = 0;
    const t = this.ctx.currentTime;
    const v = Math.max(0, f.v || 0);
    const open = clamp(f.opening || 0),
      bank = clamp(f.bank || 0, -1, 1);
    const pressure = clamp(f.pressure ?? smooth(((f.maxSpeed || v) - 28) / 10));
    const load = clamp(((f.g ?? 1) - 0.98) * 0.46);
    const turn = clamp(Math.abs(f.rollRate || 0) * 0.49);
    const loose = clamp(f.separation || 0),
      dive = clamp(f.tuck || 0);
    const fill = 4 * open * (1 - open);
    const pace = clamp((v - 3) / 73);
    const flight = pace * (1 - open * 0.54);
    const speed = smooth((v - 8) / 34);
    // Retain the long reflection off the opposite face. A faster, panned
    // rush follows the measured gap to the closest rock as the pilot skims it.
    const gap = clamp(Math.min(f.terrainDistance ?? 32, f.clearance ?? 32), 0, 32);
    const wallSide = clamp(f.terrainSide || 0, -1, 1);
    const flow = speed * (1 - open);
    const near = smooth((21 - gap) / 19) * flow;
    const edge = smooth((11 - gap) / 10) * flow;
    const skim = Math.max(near, smooth((38 - (f.clearance ?? 38)) / 35) * flow);
    // A quick pass darkens after closest approach, even if the pilot is
    // still beside the wall. Smooth out the 24 Hz proximity sampling.
    const change = step > 0.2 ? 0 : clamp((this.gap - gap) / (step * 27), -1, 1);
    this.gap = gap;
    this.closing += (change - this.closing) * (1 - Math.exp(-step * 14));
    const approach = near * this.closing;
    if (this.sinceScan >= 0.125) {
      this.sinceScan = 0;
      this.scan(f);
    }
    const helmet = first ? 1 : 0;
    const wave = 1 + 0.045 * Math.sin(elapsed * 3.27) + 0.028 * Math.sin(elapsed * 7.11);
    const brake = open * clamp(f.brake || 0);
    // Quiet freestream, weight in the harness under load, bright rush at
    // the wall. Leave the bass broad and steer the sharper air at ear level.
    const intensity =
      (0.026 +
        0.219 * flight +
        0.06 * open +
        0.04 * turn +
        0.05 * load +
        0.027 * dive +
        0.076 * skim +
        0.085 * edge) *
      wave;
    move(this.pressure.gain, intensity * (1 + 0.12 * helmet), t);
    move(this.cabin.frequency, (710 + 2300 * pace + 710 * turn + 1570 * skim + 560 * dive) * (1 - 0.41 * helmet), t);
    move(this.bed.playbackRate, 0.74 + 0.49 * pace + 0.08 * turn + 0.17 * dive, t, 0.14);
    move(this.slip.pan, near * wallSide * 0.78 + bank * 0.16, t, 0.042);
    move(
      this.wash.gain,
      (0.012 + 0.082 * flight + 0.054 * skim + 0.065 * edge + 0.055 * fill + 0.044 * dive + 0.038 * approach) *
        (1 - 0.29 * helmet),
      t,
      0.036,
    );
    move(
      this.shell.frequency,
      348 + 830 * pace + 710 * skim + 950 * edge + 480 * dive + 310 * turn + 820 * approach,
      t,
      0.041,
    );
    move(this.rush.playbackRate, 0.72 + pace * 0.36, t, 0.16);
    move(
      this.cloth.gain,
      0.035 +
        0.085 * pressure * (1 - open) +
        0.079 * dive +
        0.09 * skim +
        0.36 * fill +
        0.145 * open +
        0.085 * brake +
        0.21 * turn +
        0.235 * load +
        0.32 * loose,
      t,
      0.038,
    );
    move(this.ripples.playbackRate, 0.65 + 0.57 * pace + 0.39 * loose + 0.25 * turn - 0.15 * open, t, 0.07);
    move(this.flutter.pan, bank * 0.67 + clamp(f.rollRate || 0, -1, 1) * 0.23, t, 0.032);
    for (let i = 0; i < 2; i++) {
      const node = this.echo[i];
      const facing = near * Math.max(0, (i ? 1 : -1) * wallSide);
      const wall = Math.max(facing, i ? this.right : this.left);
      const reflection =
        0.062 * wall + 0.07 * skim + 0.137 * facing + 0.084 * edge * (0.42 + facing) + 0.096 * this.enclosed;
      move(node.amount.gain, reflection * speed * (1 - open * 0.6) * (1 - helmet * 0.19), t, 0.049);
      move(
        node.wall.frequency,
        (790 + 1650 * wall + 800 * skim + 1080 * facing) * (1 - 0.34 * this.enclosed),
        t,
        0.13,
      );
      move(node.delay.delayTime, 0.276 - 0.21 * wall - 0.035 * skim, t, 0.22);
    }

    if (!this.filled && pressure > 0.66) {
      this.filled = true;
      this.burst('lowpass', 625, 157, 0.55, 0.7, 0.024, 0.58);
      this.burst('bandpass', 610, 2100, 0.86, 0.27, 0.072, 0.42, -0.23);
    }
    if (this.opening < 0.075 && open >= 0.075) {
      this.burst('bandpass', 2440, 580, 0.88, 0.49, 0.019, 0.43, 0.28);
      this.burst('lowpass', 738, 168, 0.83, 1.24, 0.012, 0.71);
    }
    if (this.opening < 0.46 && open >= 0.46) {
      this.burst('lowpass', 614, 142, 0.57, 1.29, 0.023, 0.89);
      this.burst('bandpass', 1965, 520, 0.62, 0.41, 0.056, 0.79, -0.42);
    }
    this.opening = open;
    const stress = Math.max(turn, load, loose, fill, brake * 0.45);
    if (stress > 0.25 && this.sinceFlap > 0.54 - 0.34 * stress) {
      this.sinceFlap = -0.12 * this.random();
      this.burst('bandpass', 1100 + 690 * this.random(), 380, 0.76, 0.13 + 0.12 * stress, 0.007, 0.27, bank * 0.57);
    }
    // One broadband catch per approach. The wall can change ears in a
    // narrow cleft without a prolonged buzz or repeated threshold alarms.
    const cross = this.close && this.flank * wallSide < -0.45;
    if ((!this.close || cross) && near > 0.77 && this.sincePass > 0.78) {
      this.close = true;
      this.sincePass = 0;
      this.flank = wallSide;
      const side = clamp(wallSide + (this.right - this.left) * 0.29, -0.91, 0.91);
      const hit = 0.69 + 0.28 * pace + 0.38 * Math.max(0, approach);
      this.burst('lowpass', 490, 130, 0.76, 0.69 * hit, 0.069, 0.44, side * 0.53, 0, 'sweep');
      this.burst('bandpass', 2700 + 940 * pace, 411, 1.05, 0.31 * hit, 0.079, 0.46, side, 0.036, 'sweep');
    }
    if (near < 0.3) this.close = false;
  }

  dispose() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.sleep);
    clearTimeout(this.pauseMusic);
    globalThis.document?.removeEventListener('visibilitychange', this.hidden);
    if (this.player) {
      this.player.pause();
      this.player.removeAttribute('src');
      this.player.load();
      this.media.disconnect();
      this.media = this.player = null;
    }
    const c = this.ctx;
    this.ctx = null;
    if (!c) return;
    for (const shot of this.shots) {
      shot.src.onended = null;
      shot.src.disconnect();
    }
    this.shots.clear();
    for (const node of [this.bed, this.rush, this.ripples]) {
      if (!node) continue;
      node.stop();
      node.disconnect();
    }
    this.noise = this.bed = this.rush = this.ripples = this.echo = null;
    this.score =
      this.effects =
      this.air =
      this.pressure =
      this.cabin =
      this.wash =
      this.slip =
      this.shell =
      this.cloth =
      this.flutter =
        null;
    c.close?.()?.catch(ignore);
  }
}
