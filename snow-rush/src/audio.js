import { media } from './gfx.js';
import { clamp } from './course.js';

const scores = ['sparkle', 'bonjour', 'seaside', 'wishes'];
// Input level matched to the same perceived loudness on the music bus.
const level = [1, 1, 1, 1];

// Each effect has its own one-shot or continuous source. Steering, air time
// and speed drive the tub and wind independently of the music bus.
export class AudioSystem {
  constructor(settings) {
    this.settings = settings;
    this.clips = {};
    this.state = 'menu';
    this.course = 0;
    this.pending = null;
    this.lastTurn = 0;
    this.turboAt = -99;
    this.armed = false;
  }
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return;
    }
    const API = window.AudioContext || window.webkitAudioContext;
    if (!API) return;
    try {
      const a = (this.ctx = new API());
      this.master = a.createGain();
      this.music = a.createGain();
      this.sfx = a.createGain();
      const limit = a.createDynamicsCompressor();
      limit.threshold.value = -14;
      limit.ratio.value = 4.8;
      limit.attack.value = 0.003;
      limit.release.value = 0.14;
      this.master.connect(limit);
      limit.connect(a.destination);
      this.music.connect(this.master);
      this.sfx.connect(this.master);
      this.wind = a.createGain();
      this.wind.gain.value = 0;
      this.filter = a.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 7300;
      this.filter.Q.value = 0.32;
      this.wind.connect(this.filter);
      this.filter.connect(this.sfx);
      this.setLevels(true);
      if (a.state !== 'running') a.resume().catch(() => {});
      this.ready = Promise.all(
        ['boost', 'hit', 'land', 'wind', 'carve'].map(async (file) => {
          try {
            const res = await fetch(media(file + '.mp3'));
            const data = await res.arrayBuffer();
            this.clips[file] = await a.decodeAudioData(data);
          } catch (e) {
            console.warn('Missing audio clip', file);
          }
        }),
      ).then(() => {
        if (this.armed) this.startMusic();
      });
    } catch {
      this.ctx = null;
    }
  }
  setLevels(immediate = false) {
    if (!this.ctx) return;
    const a = this.ctx,
      t = a.currentTime;
    const muted = this.settings.mute || document.hidden;
    const adjust = (gain, to, duration = 0.04) => {
      if (immediate) gain.value = to;
      else {
        gain.cancelScheduledValues(t);
        gain.setTargetAtTime(to, t, duration);
      }
    };
    adjust(this.master.gain, muted ? 0 : 0.92);
    adjust(this.sfx.gain, this.settings.sfx / 100);
    adjust(
      this.music.gain,
      ((this.state === 'paused' ? 0.09 : this.state === 'results' ? 0.34 : this.state === 'menu' ? 0 : 0.69) *
        this.settings.music) /
        100,
      0.112,
    );
  }
  prepare(id, adventure = false) {
    id = adventure ? [3, 1, 2, 0, 3, 1, 2, 3][id] : id % 3;
    this.course = id;
    const name = scores[id];
    if (!this.ctx || this.clips[name] || this.pending === name || this.settings.mute) return;
    // Decode only the selected score. Release the previous PCM buffer as
    // soon as the course changes, including rapid retries during a load.
    for (const other of scores) if (name !== other) delete this.clips[other];
    this.pending = name;
    const token = (this.token = {});
    this.scoreReady = (async () => {
      try {
        const res = await fetch(media(name + '.mp3'));
        if (!res.ok) throw Error('No music');
        const raw = await res.arrayBuffer();
        if (this.token !== token) return;
        const buffer = await this.ctx.decodeAudioData(raw);
        if (this.token !== token) return;
        this.clips[name] = buffer;
        this.startMusic();
      } catch {
        console.warn('Missing course audio', name);
      } finally {
        if (this.token === token) this.pending = null;
      }
    })();
  }
  startMusic() {
    if (!this.ctx || !this.armed) return;
    const key = scores[this.course];
    if (!this.bgm && this.clips[key]) this.bgm = this.sample(key, level[this.course], 1, this.music, true);
    if (!this.amb && this.clips.wind) this.amb = this.sample('wind', 1, 1, this.wind, true);
  }
  mode(mode) {
    this.state = mode;
    if (mode === 'race') {
      this.armed = true;
      this.startMusic();
    }
    if (mode === 'menu') {
      this.armed = false;
      this.stop();
    }
    this.setLevels();
    if (this.wind && mode !== 'race') this.wind.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
  }
  stop() {
    for (const ref of [this.bgm, this.amb])
      if (ref) {
        try {
          ref.stop();
        } catch {}
      }
    this.bgm = this.amb = null;
    this.lastTurn = 0;
    this.turboAt = -99;
  }
  sample(name, level = 1, rate = 1, bus = this.sfx, loop = false) {
    const a = this.ctx,
      b = this.clips[name];
    if (!a || !b) return;
    const src = a.createBufferSource();
    src.buffer = b;
    src.loop = loop;
    src.playbackRate.value = rate;
    const gain = a.createGain();
    gain.gain.value = level;
    src.connect(gain);
    gain.connect(bus);
    src.start();
    src.onended = () => {
      gain.disconnect();
      src.disconnect();
    };
    return src;
  }
  // Short synthesized UI tones and the start light are raised only on events.
  tone(hz, end, sec, volume, type = 'sine', wait = 0) {
    const a = this.ctx;
    if (!a || this.settings.mute) return;
    const now = a.currentTime + wait,
      g = a.createGain(),
      src = a.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(hz, now);
    src.frequency.exponentialRampToValueAtTime(end, now + sec);
    g.gain.setValueAtTime(0.00001, now);
    g.gain.exponentialRampToValueAtTime(volume, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.00001, now + sec);
    src.connect(g);
    g.connect(this.sfx);
    src.start(now);
    src.stop(now + sec + 0.01);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
  }
  stretch(n) {
    if (!this.ctx || n === 0) return;
    this.tone(162 + n * 38, 232 + n * 39, 0.113, 0.053, 'triangle');
    if (n === 10) this.tone(620, 1580, 0.31, 0.102, 'sine', 0.017);
  }
  click(open = true) {
    this.tone(open ? 650 : 780, open ? 1390 : 440, 0.135, 0.109, 'triangle');
  }
  update(dt, race, events) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime,
      p = race.me;
    if (this.amb) {
      const v = clamp(p.v / (race.descent ? 51 : race.village ? 30 : 55));
      this.amb.playbackRate.setTargetAtTime(0.79 + 0.53 * v, now, 0.13);
      this.wind.gain.setTargetAtTime(0.025 + (p.air ? 0.18 : 0.37) * v ** 1.19, now, 0.08);
      const inside = !race.village && race.course.sector(p.s)[2] === 'ice';
      this.filter.frequency.setTargetAtTime(inside ? 1860 : 2400 + 4900 * v, now, 0.14);
    }
    if (!p.air && Math.abs(p.carve) > 0.32 && p.v > 10 && now > this.lastTurn) {
      this.sample('carve', 0.28 + Math.abs(p.carve) * 0.43, 0.84 + 0.31 * Math.random());
      this.lastTurn = now + 0.56;
    }
    for (let e of events) {
      switch (e.type) {
        case 'light':
          this.tone(730, 725, 0.28, 0.19, 'triangle');
          break;
        case 'go':
          if (race.sling) {
            const force = race.sling.power;
            this.tone(630 + 92 * force, 72, 0.27, 0.28, 'triangle');
            this.tone(118, 368, 0.28, 0.14, 'sine', 0.042);
            this.tone(167, 67, 0.31, 0.18, 'sine', 0.096);
          } else this.tone(1400, 1395, 0.4, 0.12, 'triangle');
          this.sample('boost', e.perfect ? 0.35 : 0.17, 1.36);
          break;
        case 'bump':
          this.tone(392, 114, 0.142, 0.198 * e.strength + 0.095, 'triangle');
          this.tone(162, 83, 0.25, 0.155, 'sine', 0.016);
          this.sample('hit', 0.2 + 0.33 * e.strength, 1.43);
          break;
        case 'crane':
          this.tone(1180, 2310, 0.24, 0.088, 'sine');
          this.sample('carve', 0.17, 1.72);
          break;
        case 'rescue':
          // A tiny chick's answering chirp cuts through the snow and wind.
          this.tone(930 + e.index * 75, 1860, 0.098, 0.153, 'sine');
          this.tone(1670, 960 + e.index * 108, 0.18, 0.12, 'sine', 0.115);
          break;
        case 'roof':
          if (race.descent) {
            if (e.kind === 'awning' || e.kind === 'sail') {
              this.tone(104, 492, 0.16, 0.13, 'triangle');
              this.tone(620, 240, 0.09, 0.063, 'sine', 0.08);
            } else if (e.kind === 'train' || e.kind === 'glass') {
              this.tone(e.kind === 'glass' ? 1360 : 362, e.kind === 'glass' ? 880 : 204, 0.16, 0.088, 'sine');
            }
            if (e.perfect) {
              this.tone(803, 1450, 0.19, 0.087, 'sine');
              this.sample('boost', 0.16, 1.68);
            }
          }
          if (race.village) break;
          this.tone(819, 941, 0.15, 0.103, 'sine');
          if (e.transfer) this.sample('boost', 0.36, 1.5);
          this.tone(1068, 1183, 0.24, 0.11, 'sine', 0.063);
          break;
        case 'return':
          if (race.village) break;
          this.sample('carve', 0.39, 1.17);
          this.tone(360, 880, 0.22, 0.091, 'sine');
          break;
        case 'edge':
          this.sample('carve', 0.47, 0.87);
          break;
        case 'land':
          this.sample('land', race.descent ? (e.big ? 0.94 : 0.64) : e.big ? 1.36 : 1.0, e.big ? 0.84 : 1.03);
          if (e.trick) this.tone(890, 1612, 0.24, 0.09);
          break;
        case 'jump':
          this.sample('carve', 0.65, 1.42);
          break;
        case 'launch':
          this.sample('boost', 0.28, 1.67);
          break;
        case 'trick':
          this.tone(492, 1007, 0.19, 0.11, 'triangle');
          break;
        case 'spark': {
          const h = 1110 + Math.min(6, e.combo || race.combo || 0) * 74;
          if (race.descent) {
            this.tone(h, h * 1.27, 0.102, 0.056, 'sine');
            this.tone(h * 0.5, h * 0.77, 0.122, 0.029, 'sine', 0.038);
            break;
          }
          this.tone(h, h * 1.14, 0.144, 0.107);
          this.tone(h * 1.44, h * 1.65, 0.128, 0.046, 'sine', 0.041);
          break;
        }
        case 'low':
          this.tone(171, 89, 0.19, 0.16, 'triangle');
          break;
        case 'boost':
        case 'pad':
          if (e.rush) {
            this.sample('boost', 0.52, 0.8);
            this.sample('boost', 0.19, 1.31);
            this.turboAt = now;
          } else if (now - this.turboAt > 0.43) {
            this.sample('boost', e.type === 'pad' ? 0.23 : 0.42, e.type === 'pad' ? 1.26 : 1);
            this.turboAt = now;
          }
          break;
        case 'finish':
          this.sample('boost', 0.4, 0.92);
          this.tone(712, 1328, 0.78, 0.16, 'triangle');
          break;
      }
    }
  }
}
