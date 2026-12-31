// 5.0.0 우두머리 여섯의 국면 숫자 (docs/V5-DIRECTION.md C). 규칙은 sim/v5-bosses.js, 체력은 stages.js boss와 웨이브 줄의 hpScale.
// walk: 걸음의 몫. 둘째 국면은 길 위의 자리(at, m)나 체력에서, 셋째는 체력(rage)에서 켜진다. every: 기술의 박자, warn: 예고, stop: 멈추려는 초소 수, stun·bury: 멈추는 초.
const freeze = Object.freeze;
export const V5_BOSSES = freeze({
  boar: freeze({ walk: 0.7, every: 9, warn: 1.5, run: 2.5, pace: 2.2, r: 9, stop: 3, stun: 4, slip: 2, rage: 0.3, brace: 1, sprint: 6 }),
  crowking: freeze({ walk: 0.87, every: 8, warn: 1.5, r: 7, stop: 3, stun: 3, at: 44, shade: 2, late: 0.8, sit: 6, fall: 5, spots: freeze(['M', 'N', 'O']), back: 1.2, rage: 0.3, brace: 1, sprint: 6, pace: 2.2, call: freeze(['crow', 4]), net: 1.5 }),
  moleking: freeze({ under: 5, over: 5, warn: 2, r: 7, stop: 3, bury: 7, rage: 0.35, under3: 3, over3: 3, stop3: 2 }),
  hedgeking: freeze({ walk: 0.8, every: 12, warn: 1, roll: 3, pace: 2, prick: 1.5, r: 16, stop: 3, stun: 4, at: 31, field: 0.55, line: 8, lineWarn: 1.5, long: 5, flip: 4, rage: 0.3, rainGap: 4, rain: freeze([3, 2]) }),
  antking: freeze({ every: 7, warn: 1.5, r: 16, stop: 2, stun: 4, call: freeze(['soldierAnt', 4]), rage: 0.5, column: freeze(['ant', 12]), road: 'W', before: 'bear', lull: 8, weary: 0.35, reward: 150 }),
  bear: freeze({ every: 14, warn: 2, r: 5, stop: 2, bury: 8, roar: 0.66, roarWarn: 1.5, roarTime: 6, roarPace: 1.2, rage: 0.3, pace: 1.4, call: freeze(['ant', 12]) }),
});
// 우두머리 기술 둘 사이의 초, 한꺼번에 멈추는 초소의 꼭대기 (우두머리가 둘인 판은 넷).
export const V5_BEAT = 4, V5_STOPS = freeze({ one: 3, two: 4 });
