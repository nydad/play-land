import { CHAPTERS } from '../data/chapters.js';
import { WAVES } from '../data/waves.js';
import { TUNING } from '../data/tuning.js';
import { MAP } from '../data/map.js';
import { SKILL_CHAPTER } from '../data/constants.js';
import { levelCost, TOWERS } from '../data/towers.js';
import { createSim } from '../sim/index.js';
import { heroAtStage } from '../sim/perks.js';

// v2: previous chapters leave the defence an average player has built by then (the normal bot's plan
// and branches): older chapters at Lv5, the chapter just before at Lv4. A later chapter may rebuild a
// plot (the chapter 4 shroom replaces the outer west sling). Trees stand on the orchard plots. v2.1: the
// high ground (H1-H4) holds snipers and a mortar, as the bots' plans do.
const garrisons = [
  [['N3', 'sling', 'B'], ['N2', 'cannon', 'A'], ['T1', 'tree', 'A'], ['N5', 'sling', 'B'], ['N7', 'cannon', 'A'], ['N11', 'sling', 'B']],
  [['E6', 'trap', 'B'], ['E5', 'cannon', 'A'], ['E2', 'fountain', 'A'], ['E4', 'sling', 'A'], ['N1', 'trap', 'A'],
    ['T2', 'tree', 'A'], ['H1', 'sling', 'A'], ['E3', 'sling', 'A'], ['E10', 'sling', 'B'], ['E11', 'cannon', 'A']],
  [['W1', 'hive', 'B'], ['W4', 'sling', 'A'], ['W3', 'trap', 'B'], ['W5', 'hive', 'A'], ['W6', 'hive', 'A'], ['H2', 'sling', 'A'], ['W2', 'sling', 'A'],
    ['W10', 'hive', 'A'], ['W11', 'sling', 'B']],
  [['S6', 'shroom', 'A'], ['S5', 'fountain', 'A'], ['S2', 'hive', 'B'], ['E1', 'shroom', 'A'], ['S3', 'shroom', 'B'],
    ['S7', 'sling', 'A'], ['S1', 'cannon', 'A'], ['S4', 'hive', 'B'], ['W2', 'shroom', 'A'], ['H3', 'cannon', 'A'], ['S10', 'shroom', 'A'],
    ['S11', 'hive', 'B'], ['H4', 'sling', 'A']],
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
  cp.seen = [...new Set(chapters.slice(0, -1).flatMap(c => [...c.newEnemies, c.boss].filter(Boolean)))];
  cp.money += (stages[chapter - 1].gift ?? 0) + 300 * (chapter - 1);
  Object.assign(cp.hero,heroAtStage({WAVES:waves,TUNING:options?.data?.TUNING??TUNING},chapter));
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
    const invested = Array.from({ length: level }, (_, j) => levelCost(type, j + 1)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId, type, level, branch, branchId: branch ? TOWERS[type].branches[branch].id : null,
      invested, targetMode: 'first', dmgDealt: 0, chapterDamage: 0, kills: 0, cooldown: 0, pulses: 0 });
    checkpoints.get(plotId).towerId = id;
  }
  save.checkpoints.chapter = cp;
  return createSim({ save, practice: true, manualUpgrade: !!options?.manualUpgrade, holdIntro: !!options?.holdIntro, nearTowers: !!options?.nearTowers,
    ...(options?.data && { data: options.data }) });
}
