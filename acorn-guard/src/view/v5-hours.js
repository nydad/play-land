// 5.2.0 더 버티기의 하늘 (docs/V5-GROWTH.md §3): 7웨이브 뒤로 저녁이 깊어 밤이 오고, 바람이 일고, 첫눈이 오고, 날이 샌다. 숫자를 안 봐도 얼마나 왔는지 안다.
// mood.js가 색을 섞고 (LOOKS), v5-air.js가 out.hours의 몫만큼 공중에 뿌린다. 판의 제 하늘 위에 얹힌다. 색과 빛뿐이라 그리기는 안 는다.
import { CLIMB } from '../data/v5/climb.js';

export const HOURS = Object.freeze([
  Object.freeze({ id: 'red', from: 8 }), Object.freeze({ id: 'moon', from: 11 }), Object.freeze({ id: 'gale', from: 15 }), Object.freeze({ id: 'snow', from: 20 }), Object.freeze({ id: 'dawn', from: 25 }),
]);
const LAST = 30, ROUND = ['moon', 'gale', 'snow', 'dawn'];
// 판의 때: 버티는 중이 아니면 null. 30웨이브부터는 달밤, 바람, 눈, 새벽이 다섯 웨이브씩 돈다.
export function hourOf(s) {
  if (!s.grow?.climb) return null;
  const n = Math.max(CLIMB.from, (s.wave?.latestIndex ?? 0) + 1);
  return n >= LAST ? ROUND[Math.floor((n - LAST) / 5) % ROUND.length] : HOURS.findLast(h => n >= h.from).id;
}
// lamp 1은 mood.js의 노을(dusk)을 끈다. white: 땅에 앉은 눈.
export const HOUR_LOOKS = Object.freeze({
  'climb:red': Object.freeze({ fog: '#b8493a', fogAmount: 0.62, density: 1.1, hemi: '#e0a0a8', hemiGround: '#5a3340', hemiAmount: 0.6, hemiI: 0.96, sun: '#ff6a3a', sunAmount: 0.75, sunI: 1.22, sat: 0.04, lamp: 0.55 }),
  'climb:moon': Object.freeze({ fog: '#1d2f66', fogAmount: 0.9, density: 1.1, hemi: '#6f93ff', hemiGround: '#2f3c7c', hemiAmount: 0.92, hemiI: 1.2, sun: '#8db2ff', sunAmount: 0.96, sunI: 0.98, sat: 0.02, lamp: 1 }),
  'climb:gale': Object.freeze({ fog: '#6f6d55', fogAmount: 0.85, density: 1.8, hemi: '#b4bfa4', hemiGround: '#4d4c3c', hemiAmount: 0.85, hemiI: 1.05, sun: '#d3d2a0', sunAmount: 0.85, sunI: 0.6, sat: -0.36, lamp: 0.8 }),
  'climb:snow': Object.freeze({ fog: '#8fa3bd', fogAmount: 0.85, density: 1.5, hemi: '#cfdcf4', hemiGround: '#66738f', hemiAmount: 0.85, hemiI: 1.16, sun: '#dfe8ff', sunAmount: 0.85, sunI: 0.86, sat: -0.12, lamp: 1, frost: 1 }),
  'climb:dawn': Object.freeze({ fog: '#f0b184', fogAmount: 0.75, density: 0.9, hemi: '#ffd9cf', hemiGround: '#8a6a5c', hemiAmount: 0.8, hemiI: 1.24, sun: '#ffd48a', sunAmount: 0.85, sunI: 1.3, sat: 0.06, frost: 0.35 }),
});
