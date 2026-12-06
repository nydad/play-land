import { SYNERGY, GROUNDED, PERK_RULE } from './constants.js';
import { percent } from './units.js';
import { TOWERS } from './towers.js';

// Tower pairings a player can plan around (owner, 3.0.8: "옹달샘이랑 전기랑 시너지내고 벌은 방어력을 낮추고 그런 설명들").
// The tower guide and the briefing read this table; the sim applies the numbers (SYNERGY in constants.js, the hive's
// `shred` and the flip's `bare` in towers.js), and the lines below are written from those same numbers, so they cannot drift.
// towers: the families that make it happen ('*' = any tower profits). text: one short Korean line for players.
// In play the pairing shows on the hit itself: the damage number of a hit it strengthened wears its colour and word
// (감전 / 방어↓ / 약점 / 깨짐) and carries `syn` on the sim's hit event.
const flip = TOWERS.trap.branches.A.levels[0];
// 3.4.0 (owner: "초소 2종류 발굴해봐"): 추락 and 허수아비 지킴. The seconds a seed net holds a bird down are its branch's Lv4-Lv5 `ground`, and
// GROUNDED.immune how long a bird that took off again stays up; the rattle's mark is the scarecrow's `scare` over every level and branch,
// for PERK_RULE.markTime s (the mark path every mark takes). Neither has a hit colour of its own: a grounded bird is simply a ground body,
// and a rattled one wears the mark tint.
const grounds = TOWERS.dandelion.branches.B.levels.map(b => b.ground);
const scarecrow = TOWERS.scarecrow;
const scares = [...scarecrow.levels, ...Object.values(scarecrow.branches).flatMap(b => b.levels)].map(b => b.scare);
const span = (values, unit = '') => {
  const low = Math.min(...values), high = Math.max(...values);
  return (low === high ? '' : low + '~') + high + unit;
};
export const SYNERGIES = Object.freeze([
  Object.freeze({ id: 'shock', towers: Object.freeze(['fountain', 'shroom']), name: '감전',
    text: `옹달샘 물결에 젖은 적은 번개 피해를 ${percent(SYNERGY.shock.elec)}% 더 받고, 번개가 젖은 적을 지나면 ${SYNERGY.shock.extraJumps}번까지 더 튀어요.` }),
  Object.freeze({ id: 'sting', towers: Object.freeze(['hive', '*']), name: '벌 독침',
    text: '꿀벌집 독이 쌓일수록 적의 갑옷이 깎여요. 다 깎이면 새총·덫·대포도 갑옷 없이 그대로 들어가요.' }),
  Object.freeze({ id: 'flip', towers: Object.freeze(['trap', '*']), name: '뒤집기',
    text: `뒤집기 덫에 뒤집힌 적은 ${flip.bare}초 동안 갑옷이 없는 것과 같아서 모든 초소 공격이 그대로 들어가요.` }),
  Object.freeze({ id: 'shatter', towers: Object.freeze(['fountain', 'cannon']), name: '깨짐',
    text: `얼음 샘에 언 적은 밤송이 대포 피해를 ${percent(SYNERGY.shatter.blast)}% 더 받아요.` }),
  Object.freeze({ id: 'drop', towers: Object.freeze(['dandelion', '*']), name: '추락',
    text: `홀씨 그물에 떨어진 새는 ${span(grounds, '초')} 동안 땅 위 적이 되어 대포·번개 버섯·분수·덫도 맞혀요. 다시 날아오른 새는 ${GROUNDED.immune}초 동안 떨어지지 않아요.` }),
  Object.freeze({ id: 'ward', towers: Object.freeze(['scarecrow', '*']), name: '허수아비 지킴',
    text: `대장이 짚 허수아비 곁의 초소를 멈추려 하면(기절·흙 덮기·얼음·어둠) 허수아비가 대신 맞고 쓰러져요. 딸랑이에 놀란 적은 ${PERK_RULE.markTime}초 동안 ${span(scares.map(percent), '%')} 더 아파요.` }),
]);
