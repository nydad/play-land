import { CHAPTERS } from '../data/chapters.js';

export function emitSnow(fx,s,dt,focus) {
  if (fx.feel.motion<1 || (s.mode!=='endless' && CHAPTERS[s.chapter-1]?.weather!=='snow')) return;
  fx.snowCarry = (fx.snowCarry || 0) + dt * 15;
  while (fx.snowCarry >= 1) {
    fx.snowCarry--;
    fx.particle(
      'snow',
      focus.x + (Math.random() - 0.5) * 25,
      3 + Math.random() * 5,
      focus.z + (Math.random() - 0.5) * 23,
      0.16,
      -0.8 - Math.random() * 0.7,
      0.08,
      0xfff4f1,
      0.035 + Math.random() * 0.026,
      4 + Math.random(),
      0,
    );
  }
}
