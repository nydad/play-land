// 5.0.0 다섯 판의 웨이브 일곱씩. 체력은 V5_RULES.hp × 판의 hp × 웨이브마다 오르는 몫(V5_RULES.rise) × 여기 넷째 숫자 hpScale.
// 셋째 웨이브부터는 한 위협이 체력의 60%를 넘지 않는다 (tests/v5-data.test.mjs). pay: 그 웨이브를 다 막으면 받는 도토리.
const g = (path, enemy, count, interval, delay = 0, hpScale = 1, elite = false) => Object.freeze({ enemy, count, interval, delay, path, elite, hpScale });
const w = (pay, ...groups) => Object.freeze({ pay, groups: Object.freeze(groups) });

const S1 = [
  w(220, g('N', 'mouse', 9, 1.7)),
  w(240, g('N', 'ant', 22, 0.45), g('N', 'mouse', 5, 1.6, 9)),
  w(310, g('N', 'ant', 26, 0.4), g('N', 'weasel', 8, 1.1, 7), g('N', 'mouse', 5, 1.5, 3)),
  w(340, g('N', 'raccoon', 5, 2.2), g('N', 'weasel', 10, 1, 5), g('N', 'ant', 24, 0.4, 10)),
  w(260, g('N', 'ant', 46, 0.3), g('N', 'mouse', 10, 1.3, 4), g('N', 'weasel', 9, 0.9, 13)),
  w(270, g('N', 'hedgehog', 6, 2), g('N', 'raccoon', 5, 2, 6), g('N', 'ant', 34, 0.35, 8), g('N', 'weasel', 8, 0.9, 15)),
  w(0, g('N', 'boar', 1, 1, 6), g('N', 'ant', 44, 0.35), g('N', 'weasel', 12, 1, 14), g('N', 'raccoon', 5, 2, 22)),
];
const S2 = [
  w(240, g('W', 'mouse', 7, 1.7), g('E', 'mouse', 5, 1.7, 7)),
  w(280, g('E', 'snail', 3, 3), g('W', 'mouse', 7, 1.4, 3), g('W', 'crow', 3, 1.8, 11)),
  w(350, g('W', 'soldierAnt', 8, 0.9), g('E', 'crow', 7, 1.2, 6), g('E', 'mouse', 7, 1.4, 2)),
  w(390, g('E', 'snail', 6, 2), g('W', 'crow', 7, 1.2, 5), g('W', 'raccoon', 4, 2, 9), g('E', 'bat', 12, 0.5, 13)),
  w(270, g('W', 'beetle', 2, 5), g('E', 'soldierAnt', 10, 0.8, 5), g('E', 'crow', 8, 1, 11), g('W', 'bat', 18, 0.4, 12), g('W', 'weasel', 7, 1, 3)),
  w(290, g('E', 'beetle', 3, 4), g('W', 'snail', 6, 2, 2), g('W', 'crow', 11, 1, 8), g('E', 'weasel', 12, 0.9, 10), g('E', 'bat', 16, 0.4, 17)),
  w(0, g('W', 'crowking', 1, 1, 8), g('E', 'beetle', 3, 4), g('E', 'soldierAnt', 14, 0.8, 9), g('W', 'crow', 10, 1.1, 12), g('E', 'weasel', 16, 0.8, 18), g('W', 'ant', 50, 0.3, 14)),
];
const S3 = [
  w(250, g('E', 'mouse', 7, 1.5), g('E', 'mole', 3, 1.6, 8)),
  w(340, g('E', 'ant', 26, 0.4), g('E', 'mole', 5, 1.3, 8)),
  w(420, g('E', 'mole', 8, 1.1), g('E', 'ant', 40, 0.32, 5), g('E', 'mouse', 6, 1.4, 10)),
  w(440, g('E', 'ant', 46, 0.3), g('E', 'mole', 9, 1, 4), g('E', 'raccoon', 5, 1.8, 10), g('E', 'ladybug', 2, 4, 7)),
  w(280, g('E', 'mole', 13, 0.9), g('E', 'ant', 60, 0.25, 6), g('E', 'snail', 4, 2.2, 2), g('E', 'weasel', 9, 1, 16)),
  w(310, g('E', 'ant', 80, 0.22), g('E', 'mole', 14, 0.9, 5), g('E', 'raccoon', 7, 1.6, 9), g('E', 'ladybug', 3, 3, 8), g('E', 'mole', 1, 1, 12, 1, true)),
  w(0, g('E', 'moleking', 1, 1, 8), g('E', 'ant', 80, 0.22), g('E', 'mole', 14, 0.9, 10), g('E', 'snail', 5, 2, 12), g('E', 'weasel', 12, 0.9, 22)),
];
const S4 = [
  w(270, g('N', 'mouse', 7, 1.5), g('E', 'soldierAnt', 4, 1.2, 6), g('W', 'weasel', 4, 1.2, 12)),
  w(340, g('W', 'weasel', 9, 1), g('E', 'snail', 4, 2.2, 3), g('N', 'mouse', 6, 1.4, 8)),
  w(430, g('N', 'crow', 7, 1.2), g('E', 'soldierAnt', 11, 0.8, 4), g('W', 'weasel', 10, 0.9, 9)),
  w(450, g('E', 'beetle', 3, 3.5), g('W', 'hedgehog', 6, 1.6, 4), g('N', 'crow', 8, 1.1, 8), g('W', 'raccoon', 4, 1.8, 13)),
  w(320, g('N', 'bat', 22, 0.4), g('W', 'weasel', 14, 0.8, 4), g('E', 'snail', 7, 1.8, 3), g('N', 'ant', 44, 0.3, 9), g('E', 'crow', 8, 1.1, 13)),
  w(330, g('W', 'soldierAnt', 11, 0.9), g('N', 'hedgehog', 7, 1.6, 5), g('E', 'crow', 10, 1.1, 8), g('N', 'ant', 56, 0.25, 12), g('W', 'raccoon', 1, 1, 6, 1, true)),
  w(0, g('N', 'hedgeking', 1, 1, 8), g('E', 'beetle', 4, 3), g('W', 'weasel', 16, 0.8, 9), g('E', 'crow', 12, 1, 14), g('W', 'soldierAnt', 12, 0.8, 18), g('N', 'hedgehog', 7, 1.5, 24)),
];
const S5 = [
  w(270, g('N', 'mouse', 7, 1.4), g('W', 'ant', 20, 0.4, 5), g('S', 'mole', 3, 1.5, 9)),
  w(340, g('W', 'soldierAnt', 8, 0.9), g('S', 'weasel', 8, 1, 4), g('N', 'crow', 5, 1.3, 9)),
  w(400, g('S', 'mole', 9, 1.1), g('N', 'snail', 6, 2, 2), g('W', 'ant', 46, 0.28, 6), g('N', 'crow', 6, 1.2, 12)),
  w(430, g('N', 'hedgehog', 7, 1.5), g('W', 'beetle', 3, 3.5, 3), g('S', 'raccoon', 6, 1.6, 7), g('S', 'bat', 20, 0.4, 12)),
  w(330, g('W', 'ant', 80, 0.2), g('S', 'mole', 12, 0.9, 4), g('N', 'crow', 12, 1, 6), g('N', 'soldierAnt', 12, 0.8, 10), g('W', 'ladybug', 3, 3, 8)),
  w(370, g('S', 'beetle', 4, 3), g('N', 'weasel', 16, 0.8, 4), g('W', 'raccoon', 7, 1.5, 8), g('S', 'crow', 10, 1, 12), g('N', 'hedgehog', 8, 1.4, 14), g('W', 'raccoon', 1, 1, 10, 1, true)),
  w(0, g('W', 'antking', 1, 1, 5), g('N', 'bear', 1, 1, 26), g('S', 'mole', 12, 1), g('W', 'ant', 60, 0.25, 6), g('N', 'crow', 12, 1, 12), g('S', 'beetle', 4, 3, 16), g('N', 'weasel', 14, 0.9, 34)),
];
export const V5_WAVES = Object.freeze([S1, S2, S3, S4, S5].map(stage => Object.freeze(stage)));
