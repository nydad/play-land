// The groups the bare pre-sets of the hands are made of (tools/wild/run.mjs).
import { horde } from '../../src/data/v6/waves.js';
export const num = (v, d) => v === undefined ? d : +v;
export const crowdOf = (enemy, A, n = 90, more = {}) => horde(enemy, A.path ?? 'N', num(A.n, n), { span: 3.2, delay: num(A.hat, 14), hpScale: 1.2, ...more });
export const alone = (enemy, A, at) => ({ enemy, path: A.path ?? 'N', count: 1, interval: 0, delay: num(A.at, at), elite: false, hpScale: num(A.hp, 1), solo: true });
