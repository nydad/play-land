export const DT = 1 / 60;
export const HERO = { speed: 6, dmg: 10, levelDmg: 0.15, rate: 2.2, range: 5.5, magnet: 2.8,
  reveal: 4.5, revealLinger: 1, auraR: 4.5, cheer: 0.25, wakeR: 2.2, wakeTime: 0.3 };
export const FOOTPRINT = { hero: 0.35, tower: 1, padRadius: 0.9, padOffset: 2.1, barn: 3.2 };
export const PAD = { dwell: 0.25, arm: 0.8, still: 0.3, rate: 1.2, minRate: 80, refund: 0.7 };
export const COIN = { pieces: 6, compact: 400, goldChance: 0.02, goldMul: 5, age: 20, blink: 15, expiry: 0.5,
  magnetTime: 1.5, streak: 0.6, theftR: 2.2, pouch: 12, recovery: 1.5, growth: 0.035,
  waveBase: 30, waveStep: 6, callBase: 2, callStep: 0.2, magnetSpeed: 4, magnetAccel: 24,
  gravity: 12, bounces: 2, restitution: 0.46, friction: 0.55 };
export const DAMAGE = {
  phys: { floor: 0.2, armor: 1, rolling: 0.2 }, frost: { floor: 0.2, armor: 1, rolling: 0.2 },
  blast: { floor: 0.4, armor: 0.5, rolling: 0.5 }, pierce: { floor: 1, armor: 0, rolling: 0.5 },
  elec: { floor: 1, armor: 0, rolling: 1 }, poison: { floor: 1, armor: 0, rolling: 1 }, beam: { floor: 1, armor: 0, rolling: 1 },
};
export const STATUS = { maxSlow: 0.7, bossFreeze: 0.6, bossControl: 0.2, knockImmune: 0.5,
  wetShock: 0.4, poisonTime: 4, dotPeriod: 0.25, chainFalloff: 0.8, critMul: 2 };
export const PERK_RULE = { weights: { common: 60, rare: 30, epic: 10 }, ownedWeight: 3, cards: 3, rerolls: 1,
  maxCrit: 0.6, maxGold: 0.5, minPrice: 0.6, maxDouble: 0.5, wetShock: 0.5, shatter: 0.3,
  plagueStacks: 2, plagueR: 2, shards: 3, shardDmg: 0.3, mark: 0.15, markTime: 3, popChance: 0.08, popDmg: 40,
  popR: 1.6, bossHunter: 0.25, doubleShot: 0.15, fallbackMoney: 100 };
export const DIFFICULTY = { easy: { rank: 0, hp: 0.7, speed: 1, coin: 1.15, barn: 150 },
  normal: { rank: 1, hp: 1, speed: 1, coin: 1, barn: 100 }, hard: { rank: 2, hp: 1.35, speed: 1.08, coin: 0.95, barn: 100 } };
export const WAVE = { growth: 1.06, eliteHp: 4, eliteSize: 1.35, eliteCoin: 3, intro: 3, build: 25, retry: 3,
  openingMoney: 300, barnLow: 30, toadChance: 0.25, toadFrom: 3, toadMinDelay: 2, toadMaxDelay: 10,
  comboTime: 1.5, milestones: [10,25,50,100,200] };
export const ULT = { range: 10, duration: 1.6, count: 14, dmg: 60, waveDmg: 12, splash: 1.6, knock: 0.8 };
export const CRATE = { minTime: 75, maxTime: 110, ttl: 18, range: 18, openR: 1.25, moneyChance: 0.5, ultChance: 0.25,
  money: 40, waveMoney: 10, charge: 0.5, overdrive: 10, rate: 0.5, fall: 1 };
export const ENDLESS = { money: 2000, barn: 100, offset: 50, hpOffset: 20, bossEvery: 10, bossGrowth: 1.25,
  bosses: ['boar','moleking','crowking','kingbeetle','bear'], heal: 10, maxMultiplier: 1e9, maxRewardIndex: 1e9 };
export const FLIGHT = { retarget: 3, life: 4, height: 1.8,
  shardMinR: 0.35, shardSpread: 1, shrapnelSplash: 1,
  speed: { pinecone: 17, rapid: 21, sniper: 45, chestnut: 13, mortar: 16, spike: 14, jet: 24, bee: 10, hornet: 14, owl: 16, ultCone: 30 } };
