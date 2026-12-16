// 3.8.0 봄숲: 2부's waves, sixteen stages (act 1, then the stand-ins), in opening slots (layout.js). Each row is its own deep-frozen copy (E24).
import { ACT1 } from './acts/act1.js';
import { STANDIN, deepFreeze } from './standin.js';

export const SPRING_WAVES = deepFreeze(structuredClone([...ACT1.waves, ...STANDIN.waves.slice(4)]));
