// The run's own count of what went wrong and right, from the sim's events: the loss card's lines, the win card's and the third medal. Pure.
import { ENEMIES } from '../../data/enemies.js';
import { linkedPlots } from './model.js';
import { formName, nameOfFamily } from './recipes.js';

export function makeTally() {
  let t;
  const seen = new Map();
  const reset = () => { seen.clear(); t = { by: {}, roads: {}, flying: 0, sacksBack: 0, sacksLost: 0, cannon: false, honey: false, most: 0 }; };
  const add = (box, key, n) => { if (key != null) box[key] = (box[key] ?? 0) + n; };
  let lastThief = null;
  function lose(e, n) {
    const who = seen.get(e.id) ?? lastThief ?? {}, enemy = e.enemy ?? who.enemy;
    if (!(n > 0)) return;
    add(t.by, enemy, n); add(t.roads, e.pathId ?? who.pathId, n);
    if (ENEMIES[enemy]?.traits.includes('flying')) t.flying += n;
  }
  reset();
  return {
    reset,
    see(e) {
      switch (e.type) {
        case 'spawn': seen.set(e.id, { enemy: e.enemy, pathId: e.pathId }); break;
        case 'thief': lastThief = seen.get(e.id) ?? null; break;
        case 'sackBack': t.sacksBack++; break;
        case 'sackLost': t.sacksLost++; lose(e, e.value); break;
        // A leader bites the barn itself. (A thief's `leak`, if the sim sends one, is counted when its sack is gone.)
        case 'bossLeak': lose(e, e.bite); break;
        case 'build': if (e.family === 'cannon') t.cannon = true; break;
        case 'honey': t.honey = true; break;
      }
    },
    track(s) { if (s.towers.length > t.most) t.most = s.towers.length; },
    // The state at the end, with the counts.
    end(s, sim) {
      let links = 0;
      const byPlot = new Map(s.towers.map(w => [w.plotId, w]));
      for (const w of s.towers) if (linkedPlots(s, sim, w.plotId).some(id => byPlot.get(id) && byPlot.get(id).type !== w.type)) links++;
      const total = s.towers.reduce((n, w) => n + (w.dmgDealt ?? 0), 0), top = [...s.towers].sort((a, b) => (b.dmgDealt ?? 0) - (a.dmgDealt ?? 0))[0];
      return { ...t, links, towers: s.towers.length, finales: s.towers.filter(w => w.level === 3).length, idleMoney: s.money, wave: (s.wave.latestIndex ?? 0) + 1,
        air: s.towers.some(w => ['sling', 'dandelion', 'mirror', 'hive'].includes(w.type)),
        best: total > 0 && top ? { name: formName(top.form) ?? nameOfFamily(top.type), pct: Math.round(100 * (top.dmgDealt ?? 0) / total) } : null };
    },
    // [cleared, 80% of the barn, the stage's own]
    medals(s, special) {
      const won = s.phase === 'victory', own = { noCannon: !t.cannon, six: t.most <= 6, noSack: t.sacksLost === 0, noHoney: !t.honey, four: s.towers.filter(w => w.level === 3).length >= 4 }[special];
      return [won, won && s.barn.hp >= .8 * s.barn.maxHp - 1e-9, won && !!own];
    },
  };
}
