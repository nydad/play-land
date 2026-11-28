import { CHAPTERS } from '../data/chapters.js';
import { WAVES } from '../data/waves.js';
import { levelCost, TOWERS } from '../data/towers.js';
import { createSim } from '../sim/index.js';

// Previous chapters leave a few defenders along each road and at the barn doors.
const garrisons = [
  [['N1', 'cannon'], ['N3', 'sling'], ['N5', 'sling'], ['N6', 'tree']],
  [['E1', 'cannon'], ['E6', 'lantern'], ['E5', 'sling'], ['E2', 'fountain']],
  [['W1', 'cannon'], ['W4', 'hive'], ['W3', 'hive'], ['W6', 'lantern']],
  [['S1', 'cannon'], ['S3', 'shroom'], ['S5', 'shroom'], ['S6', 'hive']],
];

export function practiceSim(chapter, options) {
  const opening = createSim({ ...options, practice: true });
  if (chapter === 1) return opening;
  const save = opening.save();
  const cp = save.checkpoints.wave;
  const chapters = CHAPTERS.slice(0, chapter);
  const previousWaves = WAVES.slice(0, chapter - 1).reduce((n, waves) => n + waves.length, 0);
  cp.chapter = chapter;
  cp.wave = { latest: previousWaves, latestIndex: -1, next: previousWaves + 1, hpMul: 1, mod: null, nextMod: null };
  cp.openPaths = chapters.flatMap(c => c.newPaths);
  cp.unlocked = chapters.flatMap(c => c.unlock);
  cp.seen = chapters.slice(0, -1).flatMap(c => [...c.newEnemies, c.boss]);
  cp.money += CHAPTERS[chapter - 1].gift + 200 * (chapter - 1);
  cp.hero.level = 1 + (chapter - 1) * 4;
  cp.hero.ult = 0.6;
  for (let i = 0; i < chapter - 1; i++) {
    for (const [plotId, type] of garrisons[i]) {
      const level = Math.min(5, chapter + 1 - Math.floor(i / 2));
      const branch = level >= 4 ? 'A' : null;
      const id = cp.nextId++;
      const invested = Array.from({ length: level }, (_, j) => levelCost(type, j + 1)).reduce((a,b) => a+b);
      cp.towers.push({ id, plotId, type, level, branch, branchId: branch ? TOWERS[type].branches[branch].id : null,
        invested, targetMode: 'first', dmgDealt: 0, chapterDamage: 0, kills: 0, cooldown: 0, pulses: 0 });
      cp.plots.find(p => p.id === plotId).towerId = id;
    }
  }
  save.checkpoints.chapter = cp;
  return createSim({ save, practice: true });
}
