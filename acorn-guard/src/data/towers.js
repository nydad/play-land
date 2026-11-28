// All levels are independent. rate is attacks/s; pulse and beam.rampTime are seconds.
// sling: dmg, rate, range, shots, crit
// cannon: dmg, rate, range, minRange, splash, knock, burst:{count,dmg,splash}
// fountain: pulse, dmg, range, slow, wet, freezeEvery, freezeDur, knock, pierce
// hive: rate, range, bees, sting, poison (DPS/stack), poisonMax, shred (armor/stack)
// shroom: dmg, rate, range, chains (total targets), jump, stun, splash
// mirror: range, beam:{base,mult,rampTime,beams}
// lantern: detect, fear (slow), rangeBuff, dmgBuff, range, owls:{count,dmg,rate,armorPierce}
// tree: yield, direct, waveBonus, goldShare. All distances are meters, chances are fractions.
export const TOWER_ORDER = ['sling', 'cannon', 'tree', 'lantern', 'fountain', 'hive', 'shroom', 'mirror'];
export const COST_MULT = [1, 0.9, 1.6, 2.8, 5];
const shot = (dmg, rate, range, extra = {}) => ({ dmg, rate, range, ...extra });
const water = (pulse, dmg, slow, range, extra = {}) => ({ pulse, dmg, slow, range, wet: 2, ...extra });
const hive = (bees, sting, poison, poisonMax = 5, shred = 0) => ({ bees, sting, poison, poisonMax, shred, range: 6, rate: 1 });
const arc = (dmg, rate, range, chains, jump = 2.5) => ({ dmg, rate, range, chains, jump });
const light = (base, range, mult = 4, rampTime = 1.5, beams = 1) => ({ range, beam: { base, mult, rampTime, beams } });
const lamp = (detect, fear, rangeBuff, dmgBuff = 0) => ({ detect, fear, rangeBuff, dmgBuff });
const owl = (detect, count, dmg) => ({
  ...lamp(detect, 0.15, 0), range: detect, owls: { count, dmg, rate: 0.9, armorPierce: 0.5 },
});
const tree = (income, goldShare = 0, direct = false, waveBonus = 0) => ({ yield: income, goldShare, direct, waveBonus });
const branch = (id, name, desc, levels, overrides = {}) => ({ id, name, desc, levels, ...overrides });
function family(id, name, role, unlockChapter, baseCost, air, dtype, levels, A, B) {
  return { family: id, name, role, unlockChapter, baseCost, air, dtype, ground: true,
    limit: id === 'tree' ? 5 : null, levels, branches: { A, B } };
}

export const TOWERS = {
  sling: family('sling', '솔방울 새총', '한 마리씩 빠르게 쏴요', 1, 100, true, 'phys',
    [shot(7, 1.6, 5.5), shot(10, 1.8, 5.5), shot(14, 2, 6)],
    branch('sniper', '저격 망루', '멀리서 한 마리를 겨눠 갑옷을 뚫어요',
      [shot(100, 0.55, 10), shot(160, 0.6, 12, { crit: 0.25 })], { air: true, dtype: 'pierce', limit: 8 }),
    branch('rapid', '연발 새총', '솔방울을 여러 발씩 쏴요',
      [shot(12, 1.5, 6, { shots: 3 }), shot(16, 1.8, 6.5, { shots: 4 })])),
  cannon: family('cannon', '밤송이 대포', '밤송이가 터져 땅 위의 무리를 맞혀요', 1, 150, false, 'blast',
    [shot(22, 0.6, 6, { splash: 1.4 }), shot(32, 0.65, 6, { splash: 1.5 }), shot(46, 0.7, 6.5, { splash: 1.7 })],
    branch('mortar', '박격포', '멀리 있는 적을 밀어내요',
      [shot(120, 0.4, 11, { minRange: 2, splash: 2.6, knock: 0.6 }), shot(260, 0.45, 13, { minRange: 2, splash: 3.2, knock: 0.8 })]),
    branch('burst', '가시 폭탄', '밤송이가 터지면 가시가 흩어져요',
      [shot(50, 0.7, 7, { splash: 1.4, burst: { count: 5, dmg: 22, splash: 1 } }),
       shot(80, 0.8, 7, { splash: 1.5, burst: { count: 8, dmg: 34, splash: 1 } })])),
  fountain: family('fountain', '옹달샘 분수', '물결이 적을 적시고 느리게 해요', 2, 120, false, 'frost',
    [water(1.2, 4, 0.30, 5.0), water(1.1, 6, 0.35, 5.3), water(1, 9, 0.40, 5.6)],
    branch('freeze', '얼음 샘', '차가운 물결로 적을 얼려요',
      [water(1, 16, 0.4, 5.6, { freezeEvery: 3, freezeDur: 0.9 }), water(1, 28, 0.45, 6.0, { freezeEvery: 2, freezeDur: 1.3 })]),
    branch('jet', '물대포', '센 물줄기가 적을 뒤로 밀어요',
      [water(1, 30, 0, 6, { knock: 1.6, pierce: 1 }), water(1.2, 60, 0.3, 6.5, { knock: 2.4, pierce: 3 })])),
  hive: family('hive', '꿀벌집', '벌떼가 갑옷을 뚫는 독침을 쏴요', 3, 175, true, 'poison',
    [hive(2, 4, 3), hive(3, 4, 3), hive(4, 5, 4)],
    branch('queen', '여왕벌', '벌들이 흩어져 여러 적에게 독침을 쏴요', [hive(7, 5, 4), hive(10, 6, 5, 8)]),
    branch('hornet', '말벌', '굵은 독침이 갑옷을 약하게 해요', [hive(4, 18, 5, 5, 2), hive(6, 30, 7, 5, 2)])),
  shroom: family('shroom', '번개 버섯', '번개가 가까운 적에게 튀어요', 4, 200, true, 'elec',
    [arc(18, 0.9, 5.5, 3), arc(26, 1, 5.5, 3), arc(36, 1, 6.0, 4)],
    branch('storm', '천둥 버섯', '번개가 더 멀리 여러 번 튀어요', [arc(50, 1, 6.0, 7, 3.2), arc(85, 1.2, 6.5, 10, 3.2)]),
    branch('coil', '감전 버섯', '강한 번개가 적을 잠시 멈춰요',
      [{ ...arc(130, 0.8, 6.0, 1), stun: 0.5, splash: 0.6 }, { ...arc(260, 0.9, 6.5, 1), stun: 0.5, splash: 1 }])),
  mirror: family('mirror', '햇살 거울', '한 적을 오래 비출수록 세져요', 5, 250, true, 'beam',
    [light(14, 6.5), light(20, 6.5), light(28, 7)],
    branch('lens', '돋보기', '빛을 모아 한 적을 세게 비춰요', [light(40, 7, 8, 4), light(70, 8, 8, 4)]),
    branch('prism', '프리즘', '빛을 나누어 여러 적을 비춰요', [light(26, 7, 3, 1.5, 3), light(38, 7.5, 3, 1.5, 5)])),
  lantern: family('lantern', '반딧불 등', '숨은 적을 찾고 곁의 초소를 도와요', 2, 125, false, 'phys',
    [lamp(5.4, 0.1, 0.1), lamp(5.8, 0.12, 0.12), lamp(6.2, 0.15, 0.15)],
    branch('bell', '경보 종', '곁의 초소가 더 세게 쏴요', [lamp(6.2, 0.15, 0.15, 0.2), lamp(7.0, 0.15, 0.2, 0.3)]),
    branch('owl', '부엉이 둥지', '나는 적과 숨은 적부터 쪼아요', [owl(6.2, 1, 45), owl(6.6, 2, 70)], { air: true, dtype: 'phys' })),
  tree: family('tree', '도토리 나무', '웨이브마다 도토리가 열려요', 1, 150, false, 'phys',
    [tree(25), tree(40), tree(60)],
    branch('goldtree', '황금 도토리나무', '귀한 황금 도토리가 열려요', [tree(110, 0.2), tree(190, 0.2)]),
    branch('market', '도토리 장터', '지갑을 채우고 웨이브 보너스를 늘려요',
      [tree(80, 0, true, 0.1), tree(140, 0, true, 0.2)])),
};
export function levelCost(family, level) {
  return Math.round(TOWERS[family].baseCost * COST_MULT[level - 1]);
}
