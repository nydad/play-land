// Tower pairings a player can plan around (owner, 3.0.6: "옹달샘이랑 전기랑 시너지내고 벌은 방어력을 낮추고 그런 설명들").
// The tower guide and the briefing read this table; the numbers live in constants/towers and the sim applies them.
// towers: the families that make it happen ('*' = any tower profits). text: one short Korean line for players.
export const SYNERGIES = Object.freeze([
  Object.freeze({ id: 'shock', towers: Object.freeze(['fountain', 'shroom']), name: '감전',
    text: '옹달샘 물결에 젖은 적은 번개 버섯 피해를 40% 더 받아요.' }),
  Object.freeze({ id: 'sting', towers: Object.freeze(['hive', '*']), name: '벌 독침',
    text: '꿀벌집 독이 쌓일수록 적의 갑옷이 깎여서, 다른 초소 공격도 더 잘 들어가요.' }),
  Object.freeze({ id: 'flip', towers: Object.freeze(['trap', '*']), name: '뒤집기',
    text: '뒤집기 덫에 뒤집힌 적은 3초 동안 갑옷이 0이라 모든 초소 공격이 그대로 들어가요.' }),
]);
