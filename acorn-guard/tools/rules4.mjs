// 6.0.0: 4.0.0's rules for the tests and tools that pin or measure them. A NEW story run plays the 6.0.0 rules (src/data/v6, docs/V6.md); every fixture,
// snapshot and threshold recorded before 6.0.0 is about runs without the flag, so those files import createSim and practiceSim from here: the same
// functions with `v6: false` unless the caller says otherwise. A save plays by its own record either way. New tests of the new rules import the real ones.
import { createSim as create } from '../src/sim/index.js';
import { practiceSim as practice } from '../src/game/practice.js';
export * from '../src/sim/index.js';
export * from '../src/game/practice.js';
export const createSim = (options = {}, prepare) => create({ v6: false, ...options }, prepare);
export const practiceSim = (chapter, options = {}) => practice(chapter, { v6: false, ...options });
