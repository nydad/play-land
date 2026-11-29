function species(id, debutAct, baseHpM, speedUPerSec, armorM, radiusU, baseCoin, bite, traits, ability = {}, boss = false) {
  return { id, nameKey: 'enemy.' + id, baseHpM, speedUPerSec, armorM, radiusU, baseCoin, bite,
    traits: boss ? [...traits, 'tank'] : traits, debutAct, boss, ability };
}

export const ENEMIES = {
  mouse: species('mouse', 1, 32000, 10200, 0, 3300, 5, 1, []),
  weasel: species('weasel', 1, 22000, 19200, 0, 3240, 4, 1, ['fast']),
  ant: species('ant', 1, 9000, 12000, 0, 1680, 1, 1, ['swarm']),
  snail: species('snail', 1, 110000, 5400, 5000, 3900, 10, 2, ['armored'],
    { shellBreakAtBp: 5000, crackedSpeedUPerSec: 7800 }),
  raccoon: species('raccoon', 1, 70000, 12000, 0, 3900, 7, 2, ['thief']),
  mole: species('mole', 2, 60000, 9600, 0, 3120, 8, 1, ['hidden']),
  crow: species('crow', 2, 40000, 13800, 0, 3300, 6, 2, ['flying']),
  caterpillar: species('caterpillar', 2, 70000, 7200, 0, 3600, 5, 2, ['transform'],
    { childType: 'butterfly', childCount: 2 }),
  butterfly: species('butterfly', 2, 18000, 15600, 0, 2400, 2, 1, ['flying']),
  beetle: species('beetle', 3, 260000, 5400, 12000, 4620, 18, 2, ['armored']),
  hedgehog: species('hedgehog', 3, 90000, 9000, 0, 3600, 9, 2, ['rolling'],
    { rollEveryTicks: 270, rollTicks: 96, rollSpeedBp: 18000 }),
  ladybug: species('ladybug', 3, 55000, 9000, 0, 2820, 8, 2, ['healer'],
    { healEveryTicks: 60, healRadiusU: 18000, healLimit: 8, healBp: 400, bossHealBp: 50 }),
  boar: species('boar', 1, 2400000, 6600, 3000, 7500, 250, 25, [],
    { roarEveryTicks: 540, roarRadiusU: 54000, roarDisableTicks: 240, chargeTicks: 150, chargeSpeedBp: 22000 }, true),
  crowking: species('crowking', 2, 12000000, 6720, 0, 8100, 800, 35, ['flying'],
    { swoopEveryTicks: 480, swoopTicks: 60, swoopSpeedBp: 15000, summonEveryTicks: 720, summonType: 'crow', summonCount: 4 }, true),
  bear: species('bear', 3, 150000000, 4380, 8000, 10200, 2000, 50, ['armored'],
    { roarEveryTicks: 600, roarRadiusU: 36000, roarDisableTicks: 240, slamEveryTicks: 840, slamCount: 2, slamDisableTicks: 480,
      enrageAtBp: 3000, enrageSpeedBp: 14000, summonEveryTicks: 480, summonType: 'ant', summonCount: 20 }, true),
};

function tier(index, trait, tint, hpBp, speedBp, coinBp) {
  return { trait, tint, hpBp, speedBp, coinBp, nameKey: 'tier.' + index, descriptionKey: 'tierDescription.' + index };
}
export const TIERS = [
  tier(0, null, 0xffffff, 10000, 10000, 10000),
  tier(1, 'enrage', 0xff8e78, 12500, 10400, 11500),
  tier(2, 'frost', 0x7fb4ff, 15000, 10800, 13000),
  tier(3, 'regen', 0xc08cff, 18000, 11200, 14500),
  tier(4, 'shield', 0x6a6878, 22000, 11600, 16000),
];
