import { FAMILY_ORDER } from './families.js';

const initialWeights = Array.from({ length: 3 }, () => Object.fromEntries(
  FAMILY_ORDER.map((family, i) => [family, i < 3 ? 4 : 0])));

export function buildStrips(weights, order = FAMILY_ORDER) {
  return weights.map((reel, index) => {
    const active = order.filter(f => reel[f] > 0);
    const first = index % active.length;
    const rotated = active.slice(first).concat(active.slice(0, first));
    return rotated.flatMap(f => [f, f, f]).concat(rotated);
  });
}

export const MACHINE = {
  initialWeights, initialStrips: buildStrips(initialWeights), activeWeight: 4, minActive: 2, maxActive: 8,
  starterFamily: 'sling', starterLevel: '1', startingWallet: '10', barnAcorns: 100,
  interestUnit: 10, interestCap: 5, waveBonusBase: 5, killCoinDivisor: 5,
  nudgesPerWave: 1, revealPulses: 18, revealTickInterval: 3,
  spinStep: 5, holdCost: 3, pityThreshold: 4, lines: [
    [[0, 0], [1, 0], [2, 0]], [[0, 1], [1, 1], [2, 1]], [[0, 2], [1, 2], [2, 2]],
    [[0, 0], [0, 1], [0, 2]], [[1, 0], [1, 1], [1, 2]], [[2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 1], [2, 2]], [[0, 2], [1, 1], [2, 0]],
  ],
};
