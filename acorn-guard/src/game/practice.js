import { CHAPTERS } from '../data/chapters.js';
import { WAVES } from '../data/waves.js';
import { TUNING } from '../data/tuning.js';
import { MAP } from '../data/map.js';
import { SKILL_CHAPTER, STAR } from '../data/constants.js';
import { levelCost, TOWERS } from '../data/towers.js';
import { createSim } from '../sim/index.js';
import { heroAtStage } from '../sim/perks.js';

// Invest earlier stages' levels in the same road positions the bots use. W2 is
// rebuilt in stage four, while T1 retains its investment throughout the campaign.
const garrisons = [
  [['N3','sling','B'], ['N2','cannon','A'], ['T1','tree','A'], ['N5','sling','B'], ['N7','cannon','A'], ['N6','sling','B']],
  [['E3','trap','B'], ['H1','sling','A'], ['E5','cannon','A'], ['E2','fountain','A'], ['N1','trap','A'], ['E4','sling','B'], ['E1','cannon','A']],
  [['W3','trap','B'], ['W1','hive','B'], ['H2','sling','A'], ['W2','sling','A'], ['W4','hive','A']],
  [['S2','shroom','A'], ['H3','cannon','A'], ['S3','fountain','A'], ['H4','sling','A'], ['W2','shroom','A']],
  [['F1','mirror','B'], ['F2','mirror','A'], ['N4','mirror','A']],
];

export function practiceSim(chapter, options) {
  const stages = options?.data?.CHAPTERS ?? CHAPTERS;
  const waves = options?.data?.WAVES ?? WAVES;
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > stages.length) throw new RangeError('Unknown practice stage');
  const opening = createSim({ ...options, practice: true });
  if (chapter === 1) return opening;
  const save = opening.save();
  const cp = save.checkpoints.wave;
  const chapters = stages.slice(0, chapter);
  const previousWaves = waves.slice(0, chapter - 1).reduce((n, waves) => n + waves.length, 0);
  cp.chapter = chapter;
  cp.wave = { latest: previousWaves, latestIndex: -1, next: previousWaves + 1, hpMul: 1, mod: null, nextMod: null };
  cp.openPaths = [...new Set(chapters.flatMap(c => c.newPaths))];
  cp.unlocked = [...new Set(chapters.flatMap(c => c.unlock))];
  cp.seen = [...new Set(chapters.slice(0, -1).flatMap(c => [...c.newEnemies, ...(c.bosses ?? [c.boss])].filter(Boolean)))];
  cp.money += (stages[chapter - 1].gift ?? 0) + 300 * (chapter - 1);
  Object.assign(cp.hero,heroAtStage({WAVES:waves,TUNING:options?.data?.TUNING??TUNING},chapter));
  const carried=['heroDmg','auraRange','slingRate','honeyWide','hiveBee','allRange','wetShock'];
  const catalog=options?.data?.PERKS;
  cp.perks.owned=carried.slice(0,chapter-1).filter(id=>!catalog || catalog.some(p=>p.id===id)).map(id=>({id,stacks:1}));
  // A player who invested earlier level-up choices in the army can carry a stronger
  // board for the same sites and tower budget. These are all common cards, capped at three.
  if (options?.combatPerks) {
    const choices=['allDmg','allRange','slingRate','cannonRadius','allDmg','allRange','slingRate','cannonRadius',
      'allDmg','allRange','hiveBee','shroomChain','slingRate','hiveBee','heroDmg','hiveBee','cannonRadius','shroomChain','heroDmg'];
    const counts=new Map();
    for (const id of choices.slice(0,cp.hero.level-1)) {
      if (!catalog || catalog.some(p=>p.id===id)) counts.set(id,(counts.get(id)??0)+1);
    }
    cp.perks.owned=Array.from(counts,([id,stacks])=>({id,stacks}));
    cp.money-=300*(chapter-1); // This board took combat cards in place of acorn bags.
  }
  cp.hero.ult = chapter >= SKILL_CHAPTER.ult ? 0.6 : 0;
  const placed = new Map(), unlocked = new Set();
  const plots = (options?.data?.MAP ?? MAP).plots;
  const sites = new Map(plots.map(plot => [plot.id, plot]));
  const orchards = plots.some(plot => plot.orchard);
  const legal = (site, stage, type) => site && site.chapter <= stage && (!orchards || Boolean(site.orchard) === (type === 'tree'));
  const checkpoints = new Map(cp.plots.map(plot => [plot.id, plot]));
  for (let i = 0; i < chapter - 1; i++) {
    const level = i === chapter - 2 ? 4 : 5;
    for (const type of stages[i].unlock) unlocked.add(type);
    for (const [plotId, type, key] of garrisons[i] ?? []) {
      if (unlocked.has(type) && legal(sites.get(plotId), i + 1, type)) placed.set(plotId, { type, level, key });
    }
    // A compact site layout can omit a planned seat. Leave one of each unlocked family
    // on the board by putting it on a legal free site, preferring a newly opened one.
    for (const type of unlocked) {
      if ([...placed.values()].some(t => t.type === type)) continue;
      const eligible = plots.filter(p => legal(p, i + 1, type) && !placed.has(p.id));
      const site = eligible.find(p => p.chapter === i + 1) ?? eligible[0];
      if (site) placed.set(site.id, { type, level, key:'A' });
    }
  }
  for (const [plotId, { type, level, key }] of placed) {
    const branch = level >= 4 ? key : null;
    const id = cp.nextId++;
    const starUps = [];
    if (level === 5 && chapter >= 6 && type !== 'tree' && (id + chapter) % 3 === 0) {
      const rewards = STAR.pools[TOWERS[type].kind];
      for (let n = 0; n < Math.min(chapter - 5, STAR.max); n++) starUps.push({result:rewards[n % rewards.length],jackpot:false});
    }
    const starCost = starUps.reduce((sum, _, i) => sum + Math.round(levelCost(type, 5) * STAR.priceMul[i]), 0);
    const invested = starCost + Array.from({ length: level }, (_, j) => levelCost(type, j + 1)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId, type, level, branch, branchId: branch ? TOWERS[type].branches[branch].id : null,
      invested, starUps, ...(chapter>=6 && level===5 && {levelRoll:{result:STAR.traits[type],jackpot:false}}),
      targetMode: 'first', dmgDealt: 0, chapterDamage: 0, kills: 0, cooldown: 0, pulses: 0 });
    checkpoints.get(plotId).towerId = id;
  }
  save.checkpoints.chapter = cp;
  return createSim({ save, practice: true, manualUpgrade: !!options?.manualUpgrade, holdIntro: !!options?.holdIntro, nearTowers: !!options?.nearTowers,
    ...(options?.data && { data: options.data }) });
}
