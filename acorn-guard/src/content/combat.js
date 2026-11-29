function mitigation(floorBp, armorBp, rollingBp) { return { floorBp, armorBp, rollingBp }; }

export const COMBAT = {
  ticksPerSecond: 60, unitsPerMeter: 6000, milliHpPerHp: 1000, bp: 10000,
  matchupBp: {
    armored: { phys: 5000, pierce: 8000, poison: 12000 }, fast: { blast: 800 },
    swarm: { phys: 5000 }, tank: { beam: 15000, pierce: 12500 },
  },
  damage: {
    phys: mitigation(2000, 10000, 2000), frost: mitigation(2000, 10000, 2000),
    blast: mitigation(4000, 5000, 5000), pierce: mitigation(10000, 0, 5000),
    elec: mitigation(10000, 0, 10000), poison: mitigation(10000, 0, 10000),
    beam: mitigation(10000, 0, 10000), crush: mitigation(10000, 0, 10000),
  },
  homingSpeedUPerSec: 132000, hiveSpeedUPerSec: 78000, blastSpeedUPerSec: 102000,
  critMulBp: 20000, wetShockBp: 14000, chainFalloffBp: 8000, hiddenAreaDamageBp: 5000,
  status: {
    maxSlowBp: 7000, bossSlowBp: 5000, bossFreezeSlowBp: 6000, bossStunBp: 2000,
    controlImmuneTicks: 45, knockImmuneTicks: 30, bossKnockBp: 2000, bossKnockCapU: 18000, bossKnockWindowTicks: 600,
    poisonTicks: 240, poisonPeriodTicks: 15,
  },
  tier: { enrageAtBp: 5000, enrageSpeedBp: 13000, frostResistBp: 6000, regenAfterTicks: 120, regenPerSecondBp: 250 },
  elite: { firstWave: 4, excludedTypes: ['ant'], hpBp: 40000, radiusBp: 13500, coinBp: 30000, bite: 5 },
  logRoll: { lengthU: 108000, speedUPerSec: 60000, widthU: 7800, damageM: 18000, waveDamageM: 1200,
    bossDamageBp: 3500, knockU: 18000, cooldownTicks: 1800, dtype: 'crush' },
  rally: { durationTicks: 480, rateBp: 13500, cooldownTicks: 2400 },
};
