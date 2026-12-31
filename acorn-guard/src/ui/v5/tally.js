// The run's own count of what went wrong and right, from the sim's events: the loss card's lines, the win card's. Pure.
import { ENEMIES } from '../../data/enemies.js';
import { linkedPlots } from './model.js';
import { formName, nameOfFamily } from './recipes.js';
import { V5_FORMS, V5_TOWERS } from '../../data/v5/towers.js';

export function makeTally() {
  let t;
  const seen = new Map();
  const reset = () => { seen.clear(); t = { by: {}, roads: {}, flying: 0, sacksBack: 0, sacksLost: 0, risks: 0, early: 0, rolled: 0, rollBoss: false }; };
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
        case 'riskTaken': if (e.pick) t.risks++; break;
        case 'rollHit': t.rolled += e.count ?? 0; t.rollBoss ||= e.bossId != null; break;
        case 'sackLost': t.sacksLost++; lose(e, e.value); break;
        // A leader bites the barn itself. (A thief's `leak`, if the sim sends one, is counted when its sack is gone.)
        case 'bossLeak': lose(e, e.bite); break;
      }
    },
    // Seconds given up by calling early, told by the button (the event has only the pay).
    early(seconds) { if (seconds > 0) t.early += seconds; },
    // The state at the end, with the counts.
    end(s, sim) {
      let links = 0;
      const byPlot = new Map(s.towers.map(w => [w.plotId, w]));
      for (const w of s.towers) if (linkedPlots(s, sim, w.plotId).some(id => byPlot.get(id) && byPlot.get(id).type !== w.type)) links++;
      const total = s.towers.reduce((n, w) => n + (w.dmgDealt ?? 0), 0), top = [...s.towers].sort((a, b) => (b.dmgDealt ?? 0) - (a.dmgDealt ?? 0))[0];
      const g = s.grow, first = g?.bestTower && s.towers.find(w => w.id === g.bestTower.id);
      return { ...t, links,
        // 5.1.0: how many fell, the most at once, the longest run of kills, the tower that felled the most.
        grow: g ? { kills: g.kills ?? 0, sweep: g.sweep?.best ?? 0, streak: g.streak?.best ?? 0, held: g.held ?? [], top: first ? { name: formName(first.form) ?? nameOfFamily(first.type), family: first.type, form: first.form ?? null, kills: g.bestTower.kills } : null } : null, towers: s.towers.length, finales: s.towers.filter(w => w.level === 3).length, idleMoney: s.money, wave: (s.wave.latestIndex ?? 0) + 1,
        boss: (s.bosses ?? []).filter(e => e.hp > 0).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp)[0]?.type ?? null,
        noFast: !s.towers.some(w => (V5_FORMS[w.form] ?? V5_TOWERS[w.type])?.beats.includes('fast')),
        air: s.towers.some(w => ['sling', 'dandelion', 'mirror', 'hive'].includes(w.type)),
        best: total > 0 && top ? { name: formName(top.form) ?? nameOfFamily(top.type), pct: Math.round(100 * (top.dmgDealt ?? 0) / total) } : null };
    },
    // [cleared, 80% of the barn, the stage's own], as the sim judged them (s.medals).
    // A run picked up at a breather wins the first medal only (D1).
    medals(s, resumed = false) { if (resumed) return [true, false, false]; const m = s.medals ?? {}; return [true, m.barn ?? s.barn.hp >= .8 * s.barn.maxHp - 1e-9, !!m.special]; },
  };
}
