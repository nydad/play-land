// 3.8.0 봄숲: 2부's waves, sixteen stages (act 1, then the stand-ins), in opening slots (layout.js). Each row is its own deep-frozen copy (E24).
// 3.9.0: acts 2 and 3 take stages 5-12. 4.0.0: act 4 and the last stage take 13-16.
import { ACT1 } from './acts/act1.js';
import { ACT2 } from './acts/act2.js';
import { ACT3 } from './acts/act3.js';
import { ACT4 } from './acts/act4.js';
import { deepFreeze } from './standin.js';

export const SPRING_WAVES = deepFreeze(structuredClone([...ACT1.waves, ...ACT2.waves, ...ACT3.waves, ...ACT4.waves]));
