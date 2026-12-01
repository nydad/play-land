import { SYNERGY } from './constants.js';
import { TOWERS } from './towers.js';

// Tower pairings a player can plan around (owner, 3.0.8: "옹달샘이랑 전기랑 시너지내고 벌은 방어력을 낮추고 그런 설명들").
// The tower guide and the briefing read this table; the sim applies the numbers (SYNERGY in constants.js, the hive's
// `shred` and the flip's `bare` in towers.js), and the lines below are written from those same numbers, so they cannot drift.
// towers: the families that make it happen ('*' = any tower profits). text: one short Korean line for players.
// In play the pairing shows on the hit itself: the damage number of a hit it strengthened wears its colour and word
// (감전 / 방어↓ / 약점 / 깨짐) and carries `syn` on the sim's hit event.
const percent = value => Math.round(value * 100);
const flip = TOWERS.trap.branches.A.levels[0];
export const SYNERGIES = Object.freeze([
  Object.freeze({ id: 'shock', towers: Object.freeze(['fountain', 'shroom']), name: '감전',
    text: `옹달샘 물결에 젖은 적은 번개 피해를 ${percent(SYNERGY.shock.elec)}% 더 받고, 번개가 젖은 적을 지나면 ${SYNERGY.shock.extraJumps}번까지 더 튀어요.` }),
  Object.freeze({ id: 'sting', towers: Object.freeze(['hive', '*']), name: '벌 독침',
    text: '꿀벌집 독이 쌓일수록 적의 갑옷이 깎여요. 다 깎이면 새총·덫·대포도 갑옷 없이 그대로 들어가요.' }),
  Object.freeze({ id: 'flip', towers: Object.freeze(['trap', '*']), name: '뒤집기',
    text: `뒤집기 덫에 뒤집힌 적은 ${flip.bare}초 동안 갑옷이 없는 것과 같아서 모든 초소 공격이 그대로 들어가요.` }),
  Object.freeze({ id: 'shatter', towers: Object.freeze(['fountain', 'cannon']), name: '깨짐',
    text: `얼음 샘에 언 적은 밤송이 대포 피해를 ${percent(SYNERGY.shatter.blast)}% 더 받아요.` }),
]);
