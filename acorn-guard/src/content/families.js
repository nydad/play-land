export const FAMILY_ORDER = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'lantern', 'tree'];

// Distances are U, damage is milli-HP, time is combat ticks, ratios are basis points.
// Authored stats are bounded integers. Runtime level/trait scaling uses BigInt.
function base(pattern, dtype, air, damageM, periodTicks, rangeU, extra = {}) {
  return { pattern, dtype, air, damageM, periodTicks, rangeU, count: 1, minRangeU: 0,
    radiusU: 0, jumpU: 0, slowBp: 0, wetTicks: 0, freezeEvery: 0, freezeTicks: 0,
    stunTicks: 0, knockU: 0, poisonDpsM: 0, poisonMax: 0, heatMaxBp: 10000,
    rampTicks: 0, detectU: 0, allyRangeBp: 0, allyDamageBp: 0, critBp: 600, ...extra };
}
function branch(id, set) { return { id, nameKey: 'branch.' + id, set, add: {} }; }
function family(id, strong, weak, base, A, B) {
  return { id, nameKey: 'family.' + id, strong, weak, base, branches: { A, B },
    starPairs: [[id + '.reach', id + '.craft'], [id + '.focus', id + '.tempo']] };
}

export const FAMILIES = {
  sling: family('sling', ['fast', 'flying', 'tank'], ['armored', 'swarm'],
    base('homing', 'phys', true, 7000, 38, 33000),
    branch('sniper', { dtype: 'pierce', damageM: 14000, periodTicks: 65, rangeU: 48000 }),
    branch('rapid', { damageM: 4000, count: 3 })),
  cannon: family('cannon', ['swarm', 'armored'], ['fast', 'flying', 'hidden'],
    base('blast', 'blast', false, 22000, 100, 36000, { radiusU: 8400 }),
    branch('mortar', { damageM: 30000, rangeU: 57000, minRangeU: 12000, radiusU: 9600, knockU: 3600 }),
    branch('burst', { damageM: 13000, count: 2, radiusU: 12000 })),
  fountain: family('fountain', ['fast'], ['tank', 'flying'],
    base('pulse', 'frost', false, 4000, 72, 30000, { wetTicks: 120, slowBp: 3000 }),
    branch('freeze', { freezeEvery: 4, freezeTicks: 48 }),
    branch('jet', { pattern: 'homing', damageM: 9000, knockU: 9600 })),
  hive: family('hive', ['armored', 'flying'], ['swarm'],
    base('homing', 'poison', true, 4250, 60, 36000, { count: 2, poisonDpsM: 3200, poisonMax: 5 }),
    branch('queen', { count: 4 }), branch('hornet', { count: 1, damageM: 12000, poisonMax: 7 })),
  shroom: family('shroom', ['swarm', 'armored', 'fast'], ['tank', 'flying'],
    base('chain', 'elec', false, 32000, 67, 33000, { count: 3, jumpU: 15000 }),
    branch('storm', { count: 4, jumpU: 19200 }), branch('coil', { count: 1, damageM: 48000, stunTicks: 30 })),
  mirror: family('mirror', ['tank', 'armored'], ['swarm', 'fast'],
    base('beam', 'beam', true, 5025, 15, 39000, { heatMaxBp: 40000, rampTicks: 90 }),
    branch('lens', { rampTicks: 150, heatMaxBp: 80000 }), branch('prism', { count: 3, heatMaxBp: 30000 })),
  lantern: family('lantern', ['hidden'], ['tank'],
    base('homing', 'phys', false, 2000, 60, 32400, { detectU: 32400, allyRangeBp: 1000 }),
    branch('bell', { allyDamageBp: 1500 }), branch('owl', { air: true, damageM: 12000, periodTicks: 50 })),
  tree: family('tree', ['swarm'], ['flying', 'armored'],
    base('blast', 'phys', false, 8000, 90, 30000, { radiusU: 6600 }),
    branch('goldtree', { pattern: 'homing', dtype: 'pierce', damageM: 17000, radiusU: 0 }),
    branch('market', { damageM: 6000, count: 2, radiusU: 10200 })),
};

const craft = {
  sling: ['damageBp', 3000], cannon: ['radiusU', 2400], fountain: ['wetTicks', 60], hive: ['poisonMax', 2],
  shroom: ['damageBp', 3000], mirror: ['heatMaxBp', 10000], lantern: ['detectU', 9000], tree: ['damageBp', 3000],
};
function card(family, kind, slot, op, field, value) {
  const suffix = kind === 'craft' ? 'craft.' + family : kind;
  return { id: family + '.' + kind, family, nameKey: 'traitName.' + suffix,
    descriptionKey: 'traitDescription.' + suffix, slot, repeatable: slot === 4, op, field, value };
}
const cards = FAMILY_ORDER.flatMap(f => [
  card(f, 'reach', 2, 'add', 'rangeU', 4500), card(f, 'craft', 2, 'add', ...craft[f]),
  card(f, 'focus', 3, 'add', 'critBp', 600), card(f, 'tempo', 3, 'mulBp', 'periodTicks', 9000),
  card(f, 'large', 4, 'bonusVsTag', 'tank', 2000), card(f, 'small', 4, 'bonusVsTag', 'other', 2000),
]);
export const STARS = {
  levelsPerStar: 4, seedsPerLevel: 3, levelDamageBp: 1800,
  traits: Object.fromEntries(cards.map(c => [c.id, c])),
  repeatPairs: Object.fromEntries(FAMILY_ORDER.map(f => [f, [f + '.large', f + '.small']])),
};
