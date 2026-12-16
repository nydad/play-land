import { CHAPTERS } from '../data/chapters.js';
import { builtZoneAt } from '../data/forest-year.js';
import { campaignOf } from '../data/campaigns.js';

// Snow weather: the stages from 5 on (data/chapters.js) and the endless forest. The hero wears earmuffs in it.
// 3.7.0 숲의 한 해: except in a built zone other than 겨울숲 (3.7.0: 솔숲, k25-48 and 145-168), by the wave being played (s.endless.current); the
// unbuilt zones keep 3.6.0's snow.
// 3.8.0 봄숲: never in 2부 (its stage rows have no weather; this keeps 1부's rows from being read for them).
export const snowing = s => s.mode==='endless' ? (builtZoneAt(s.endless?.current)?.id ?? 'winter')==='winter' :
  campaignOf(s)!=='spring' && CHAPTERS[s.chapter-1]?.weather==='snow';
// 3.2.0 질풍: `fx.mood` (view/mood.js) says how hard the wind blows the flakes sideways (`drift`, m/s) and how much faster they fall (`fall`); the
// same flakes at the same rate, only their velocity and where they start change (upwind, so the field stays full), so the cost is the same.
export function emitSnow(fx,s,dt,focus) {
  if (fx.feel.motion<1 || !snowing(s)) return;
  const wind=fx.mood?.drift ?? 0, fall=fx.mood?.fall ?? 1;
  fx.snowCarry = (fx.snowCarry || 0) + dt * 15;
  while (fx.snowCarry >= 1) {
    fx.snowCarry--;
    fx.particle(
      'snow',
      focus.x + (Math.random() - 0.5) * 25 - wind * 2,
      3 + Math.random() * 5,
      focus.z + (Math.random() - 0.5) * 23,
      0.16 + wind,
      (-0.8 - Math.random() * 0.7) * fall,
      0.08,
      0xfff4f1,
      0.035 + Math.random() * 0.026,
      (4 + Math.random()) / (wind ? 1.4 : 1),
      0,
    );
  }
}
