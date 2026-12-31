// 5.0.0 다섯 판의 웨이브 일곱씩 (docs/V5-DIRECTION.md B의 대본). 체력은 V5_RULES.hp × 판의 hp × 웨이브마다 오르는 몫(V5_RULES.rise) × hpScale.
// 셋째 웨이브부터는 한 위협이 체력의 60%를 넘지 않는다 (tests/v5-data.test.mjs). pay: 그 웨이브를 다 막으면 받는 도토리.
// g(길, 동물, 마릿수, 간격, 첫 놈이 나오는 초). crown은 왕관 쓴 한 마리: 체력 3배, 자루 2배.
export const g = (path, enemy, count, interval, delay = 0, hpScale = 1, elite = false) => Object.freeze({ enemy, count, interval, delay, path, elite, hpScale });
export const crown = (path, enemy, delay = 0) => g(path, enemy, 1, 1, delay, 1, true);
// soon: 그 웨이브의 마지막 놈이 나올 때 pay에서 먼저 주는 몫. 첫 판 처음 두 웨이브에서 셋째 초소를 일찍 세우게 한다.
const early = (soon, wave) => Object.freeze({ ...wave, soon });
const w = (pay, ...groups) => Object.freeze({ pay, groups: Object.freeze(groups) });

const S1 = [
  early(110, w(220, g('N', 'mouse', 9, 1.7))),
  early(100, w(240, g('N', 'ant', 22, 0.45), g('N', 'mouse', 5, 1.6, 9))),
  w(310, g('N', 'ant', 28, 0.4), g('N', 'weasel', 8, 1.1, 9)),
  w(340, g('N', 'raccoon', 3, 1.8), g('N', 'ant', 24, 0.4, 3), g('N', 'weasel', 9, 0.9, 12), crown('N', 'raccoon', 12)),
  w(260, g('N', 'ant', 44, 0.3), g('N', 'mouse', 10, 1.3, 3), g('N', 'weasel', 8, 0.9, 13)),
  w(270, g('N', 'hedgehog', 6, 1.8), g('N', 'ant', 34, 0.35, 3), g('N', 'raccoon', 1, 1, 9), crown('N', 'raccoon', 11), g('N', 'weasel', 9, 0.8, 17)),
  w(0, g('N', 'ant', 30, 0.4), g('N', 'boar', 1, 1, 4), g('N', 'weasel', 9, 1, 24), crown('N', 'raccoon', 30)),
];
const S2 = [
  w(240, g('W', 'mouse', 7, 1.6), g('E', 'mouse', 5, 1.7, 6)),
  w(280, g('E', 'snail', 3, 2.5), g('W', 'mouse', 7, 1.4, 3), g('W', 'crow', 3, 1.8, 11)),
  w(350, g('W', 'soldierAnt', 8, 0.9), g('E', 'mouse', 7, 1.4, 2), g('E', 'crow', 7, 1.1, 7)),
  w(390, g('W', 'raccoon', 1, 1), crown('W', 'raccoon', 2), g('E', 'soldierAnt', 7, 0.9, 3), g('W', 'crow', 7, 1.2, 8), g('E', 'bat', 14, 0.45, 13)),
  w(270, g('W', 'beetle', 2, 4), g('E', 'ant', 45, 0.3, 4), g('E', 'crow', 5, 1, 9), crown('E', 'crow', 12), g('W', 'bat', 16, 0.4, 12)),
  w(290, g('E', 'beetle', 2, 3.5), g('W', 'snail', 2, 2, 1), crown('W', 'snail', 4), g('E', 'raccoon', 3, 1.8, 6), g('W', 'ant', 50, 0.28, 8), g('W', 'crow', 7, 1, 11), crown('W', 'crow', 15), g('E', 'bat', 16, 0.4, 17)),
  w(0, g('W', 'crowking', 1, 1, 4), g('E', 'soldierAnt', 9, 0.8, 2), crown('E', 'soldierAnt', 8), g('E', 'beetle', 1, 4, 10), g('W', 'ant', 60, 0.28, 14), g('E', 'crow', 9, 1.1, 28)),
];
const S3 = [
  w(250, g('E', 'mouse', 7, 1.5), g('E', 'mole', 3, 1.6, 8)),
  w(340, g('E', 'ant', 26, 0.4), g('E', 'mole', 5, 1.3, 8)),
  w(420, g('E', 'mole', 8, 1.1), g('E', 'ant', 40, 0.32, 5), g('E', 'mouse', 6, 1.4, 10)),
  w(440, g('E', 'ant', 44, 0.3), g('E', 'raccoon', 5, 1.8, 3), g('E', 'ladybug', 2, 4, 5), g('E', 'mole', 6, 1, 9), crown('E', 'mole', 13)),
  w(350, g('E', 'snail', 1, 1), crown('E', 'snail', 3), g('E', 'ant', 44, 0.3, 4), g('E2', 'mole', 6, 1, 14), g('E', 'crow', 8, 1.1, 9), g('E', 'weasel', 7, 1, 16)),
  w(380, g('E', 'ant', 60, 0.25), g('E', 'raccoon', 3, 1.6, 4), crown('E', 'raccoon', 8), g('E', 'ladybug', 3, 3, 6), crown('E', 'mole', 10), g('E2', 'mole', 6, 1, 12), g('E', 'crow', 10, 1, 12), g('E2', 'ant', 20, 0.35, 22)),
  w(0, g('E', 'ant', 56, 0.28), g('E', 'moleking', 1, 1, 4), g('E', 'mole', 5, 0.9, 12), crown('E', 'mole', 17), g('E2', 'mole', 5, 1, 26), g('E', 'crow', 10, 1, 20), g('E', 'weasel', 7, 1, 30)),
];
const S4 = [
  w(270, g('N', 'mouse', 7, 1.5), g('E', 'soldierAnt', 4, 1.2, 6), g('W', 'weasel', 4, 1.2, 12)),
  w(340, g('W', 'weasel', 9, 1), g('E', 'snail', 4, 2, 2), g('N', 'mouse', 6, 1.4, 8)),
  w(430, g('E', 'soldierAnt', 11, 0.8), g('N', 'crow', 7, 1.2, 4), g('W', 'weasel', 10, 0.9, 9)),
  w(450, g('W', 'hedgehog', 3, 1.5), crown('W', 'hedgehog', 5), g('E', 'beetle', 3, 3, 2), g('N', 'crow', 6, 1.1, 8), g('N', 'ant', 40, 0.3, 5), g('W', 'raccoon', 3, 1.8, 12)),
  w(320, g('E', 'soldierAnt', 4, 0.8), crown('E', 'soldierAnt', 4), crown('E', 'soldierAnt', 8), g('N', 'beetle', 1, 3, 4), g('N', 'mouse', 8, 1.2, 6), g('W', 'ant', 34, 0.36, 5), g('W', 'weasel', 5, 1.1, 12), g('N', 'bat', 12, 0.4, 9)),
  w(330, crown('W', 'hedgehog', 2), crown('W', 'hedgehog', 7), g('E', 'beetle', 2, 3, 2), g('E', 'crow', 6, 1.3, 9), g('W', 'ant', 34, 0.36, 13), g('N', 'raccoon', 1, 1.8, 14), crown('N', 'raccoon', 19)),
  w(0, g('N', 'hedgeking', 1, 1, 4), crown('E', 'beetle', 3), g('W', 'ant', 60, 0.28, 10), g('W', 'weasel', 6, 1, 14), g('E', 'crow', 7, 1.2, 16), g('W', 'soldierAnt', 2, 0.8, 24), crown('W', 'soldierAnt', 26), crown('W', 'soldierAnt', 29)),
];
const S5 = [
  w(270, g('N', 'mouse', 7, 1.4), g('W', 'ant', 20, 0.4, 5), g('S', 'mole', 3, 1.5, 9)),
  w(340, g('W', 'soldierAnt', 8, 0.9), g('S', 'weasel', 8, 1, 4), g('N', 'crow', 5, 1.3, 9)),
  w(400, g('N', 'snail', 5, 2, 1), g('S', 'mole', 9, 1.1), g('W', 'ant', 46, 0.28, 6), g('N', 'crow', 6, 1.2, 10)),
  w(430, g('N', 'hedgehog', 7, 1.5), g('W', 'beetle', 3, 3.5, 2), g('S', 'raccoon', 3, 1.6, 6), crown('S', 'raccoon', 10), g('S', 'bat', 20, 0.4, 12)),
  w(330, g('W', 'ant', 70, 0.22), g('W', 'ladybug', 3, 3, 4), g('N', 'soldierAnt', 9, 0.8, 4), crown('N', 'soldierAnt', 10), g('S', 'mole', 10, 0.9, 8), g('N', 'crow', 11, 1, 10)),
  w(370, g('S', 'beetle', 3, 3), g('N', 'hedgehog', 5, 1.4, 4), crown('N', 'hedgehog', 9), g('W', 'raccoon', 5, 1.6, 7), g('N', 'weasel', 18, 0.7, 12), g('S', 'crow', 13, 0.9, 13), crown('W', 'raccoon', 16)),
  w(0, g('W', 'ant', 40, 0.25), g('W', 'antking', 1, 1, 3), g('S', 'mole', 6, 1, 8), crown('S', 'mole', 13), g('N', 'bear', 1, 1, 12), g('N', 'crow', 18, 0.75, 22), g('S', 'beetle', 1, 3, 24), g('N', 'weasel', 16, 0.7, 38)),
];
export const V5_WAVES = Object.freeze([S1, S2, S3, S4, S5].map(stage => Object.freeze(stage)));
