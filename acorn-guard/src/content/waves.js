// Endless reuses the ordinary groups of act three; bosses retain their own debut HP.
export const ENDLESS = {
  firstWave: 31, wavesPerAct: 10, sourceFirstWave: 21, countDivisor: 8, maxCountSteps: 8,
  maxGapSteps: 12, minGapTicks: 10, bosses: ['boar', 'crowking', 'bear'],
  bossDebut: { boar: 10, crowking: 20, bear: 30 },
  hpBaseQ: 1000000, hpGrowthNumerator: 106, hpGrowthDenominator: 100,
  judgement: { every: 5, lead: 2, goal: 2, markedTotal: 3, lineU: 24000 },
};
const pairs = [
  ['mouse', 'ant'], ['ant', 'mouse'], ['mouse', 'weasel'], ['weasel', 'ant'], ['mouse', 'weasel'],
  ['snail', 'ant'], ['ant', 'raccoon'], ['weasel', 'snail'], ['raccoon', 'mouse'], ['ant', 'mouse'],
  ['crow', 'mouse'], ['caterpillar', 'weasel'], ['snail', 'crow'], ['raccoon', 'mole'], ['crow', 'snail'],
  ['mole', 'ant'], ['caterpillar', 'crow'], ['snail', 'raccoon'], ['mole', 'weasel'], ['crow', 'caterpillar'],
  ['beetle', 'ant'], ['hedgehog', 'crow'], ['ladybug', 'beetle'], ['caterpillar', 'hedgehog'], ['beetle', 'ladybug'],
  ['mole', 'hedgehog'], ['crow', 'beetle'], ['ladybug', 'caterpillar'], ['hedgehog', 'mole'], ['beetle', 'ladybug'],
];

function definition(number, groups, bossType, trial) {
  if (bossType) groups.push({ type: bossType, count: 1, firstTick: 901, gapTicks: 1 });
  const judgement = number % trial.every === 0 ? {
    id: 'judgement/' + number, wave: number, goal: trial.goal, markedTotal: trial.markedTotal,
    lineU: trial.lineU, stopped: 0, missed: 0, result: 'pending',
  } : null;
  return { number, groups, bossType, judgement };
}
export const STORY_WAVES = pairs.map((types, i) => {
  const act = 1 + Math.floor(i / ENDLESS.wavesPerAct), inAct = 1 + i % ENDLESS.wavesPerAct;
  const groups = types.map((type, group) => {
    const base = group === 0 ? 6 + 2 * act + inAct : 4 + act + inAct;
    return { type, count: type === 'ant' ? 2 * base : base, firstTick: group === 0 ? 1 : 721,
      gapTicks: type === 'ant' ? 16 : type === 'weasel' ? 42 : 54 };
  });
  return definition(i + 1, groups, inAct === ENDLESS.wavesPerAct ? ENDLESS.bosses[act - 1] : null, ENDLESS.judgement);
});

export function waveDefinition(number, rules = { storyWaves: STORY_WAVES, endless: ENDLESS }) {
  if (!Number.isSafeInteger(number) || number < 1) throw new RangeError('wave number');
  const { storyWaves, endless } = rules;
  if (number < endless.firstWave) return storyWaves[number - 1];
  const offset = number - endless.firstWave;
  const inLap = offset % endless.wavesPerAct, lap = Math.floor(offset / endless.wavesPerAct);
  const source = storyWaves[endless.sourceFirstWave - 1 + inLap];
  const steps = Math.min(lap + 1, endless.maxCountSteps);
  const groups = source.groups.filter(g => g.type !== source.bossType).map(g => ({
    ...g, count: Math.round(g.count * (endless.countDivisor + steps) / endless.countDivisor),
    gapTicks: Math.max(endless.minGapTicks, g.gapTicks - Math.min(lap + 1, endless.maxGapSteps)),
  }));
  const boss = inLap + 1 === endless.wavesPerAct ? endless.bosses[lap % endless.bosses.length] : null;
  return definition(number, groups, boss, endless.judgement);
}

export function judgementAnnouncement(number, trial = ENDLESS.judgement) {
  const wave = number + trial.lead;
  if (!Number.isSafeInteger(wave) || wave % trial.every !== 0) return null;
  return { wave, announcedAt: number, goal: trial.goal, markedTotal: trial.markedTotal, lineU: trial.lineU };
}

export function nextHpScaleQ(previous, endless = ENDLESS) {
  const n = BigInt(previous) * BigInt(endless.hpGrowthNumerator), d = BigInt(endless.hpGrowthDenominator);
  return String((2n * n + d) / (2n * d));
}
