import {clamp,hz} from './synth.js';
import {createSlotSfx} from './slot-sfx.js';

// audio is the instrument passed to the existing gated synth.effect callback.
export function createRouletteSfx(audio) {
  const stickers=createSlotSfx(audio);
  return {
    tick(step=0) {
      const note=51+(audio.transpose ?? 0)+clamp(step,0,16)*0.8;
      audio.tone(hz(note),0.043,0.052,{wave:'triangle',to:hz(note-4),lp:1450});
      audio.noise(760,0.015,0.021,{to:440,priority:-1});
    },
    stop(grade) {
      stickers.reelStop(grade==='jackpot' ? 2 : grade==='trait' ? 1 : 0);
      if(grade==='trait') stickers.line(2);
    },
    jackpot() { stickers.big(3); },
    pick() { stickers.line(3); },
  };
}
