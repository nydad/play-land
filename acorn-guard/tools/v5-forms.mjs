// 5.0.0 갈래 겨루기: 같은 터, 같은 상대에게 저마다 도토리 100개로 얼마를 깎나. 받침 갈래(서리샘, 물줄기, 홀씨 그물, 파수꾼, 풍경)는 도움 판에 더했을 때 는 몫으로 잰다.
import { createSim } from '../src/sim/index.js';
import { V5_FORMS, V5_TOWERS } from '../src/data/v5/towers.js';
import { V5_STAGES } from '../src/data/v5/stages.js';

const g = (enemy, count, interval, hpScale = 1, delay = 0, path = 'N', elite = false) => ({ enemy, count, interval, delay, path, elite, hpScale });
// at: 재는 터. help: 먼저 서 있는 초소들. links는 끊는다 (공명은 따로 잰다). hero는 판 밖에 세운다.
const LATE = [['E', 'lance'], ['F', 'spectrum'], ['C', 'sunlance'], ['P', 'venom'], ['G', 'gale']];
export const COLUMNS = {
  떼: { groups: [g('ant', 90, 0.16, 7)] },
  흩어진떼: { groups: [g('ant', 34, 0.6, 9)] },
  족제비: { groups: [g('weasel', 14, 1.6, 6)] },
  족제비떼: { groups: [g('weasel', 26, 0.45, 5)] },
  고슴도치: { groups: [g('hedgehog', 12, 1.6, 4)] },
  병정줄: { groups: [g('soldierAnt', 26, 0.7, 3)] },
  달팽이: { groups: [g('snail', 12, 1.8, 3)] },
  딱정벌레: { groups: [g('beetle', 4, 4, 4)] },
  두더지: { groups: [g('mole', 20, 0.9, 3)] },
  까마귀: { groups: [g('crow', 14, 1.6, 4)] },
  박쥐떼: { groups: [g('bat', 46, 0.22, 7)] },
  정예: { groups: [g('raccoon', 3, 5, 3, 0, 'N', true)] },
  보스: { groups: [g('boar', 1, 1, 9)] },
  먼길: { groups: [g('snail', 10, 2, 4)], at: 'J', reach: true },
  도움_빠른떼: { groups: [g('weasel', 26, 0.5, 9), g('ant', 60, 0.25, 9)], help: [['E', 'scatter'], ['F', 'carpet'], ['C', 'cannon']] },
  도움_새: { groups: [g('crow', 18, 0.9, 7), g('bat', 24, 0.4, 7)], help: [['E', 'scatter'], ['F', 'storm'], ['C', 'carpet']] },
  도움_갑옷밀기: { groups: [g('soldierAnt', 24, 0.6, 7)], help: [['E', 'mortar'], ['F', 'scatter'], ['C', 'cannon']] },
  도움_보스: { groups: [g('boar', 1, 1, 14)], help: [['E', 'lens'], ['F', 'coil'], ['C', 'longbow']] },
  도움_곰: { groups: [g('bear', 1, 1, 6)], help: LATE },
  도움_두대장: { groups: [g('boar', 1, 1, 9), g('hedgeking', 1, 1, 9, 1), g('antking', 1, 1, 9, 2)], help: LATE },
};
const AT = 'D';
const base = V5_STAGES[0].data;
function run(col, form, tough = 1, reso = false) {
  const { groups: rows, help = [], at = AT } = COLUMNS[col], map = { ...base.MAP, links: reso ? base.MAP.links : [] };
  const groups = rows.map(r => ({ ...r, hpScale: r.hpScale * tough }));
  const data = { MAP: map, WAVES: [[{ pay: 0, groups }, { pay: 0, groups: [g('mouse', 1, 1)] }]], CHAPTERS: [{ ...base.CHAPTERS[0], startMoney: 9000, buildTime: 60, rests: [0, 500] }] };
  const sim = createSim({ campaign: 'v5', stage: 1, seed: 11, data, nearTowers: true, manualUpgrade: true }), s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  const put = (plot, id) => {
    const p = s.plots.find(q => q.id === plot), def = V5_FORMS[id];
    s.hero.x = p.x + 1.5; s.hero.z = p.z; sim.setMove(0, 0);
    for (let i = 0; i < 6; i++) sim.step(1 / 30);
    const steps = !def ? [['build', id]] : def.stage === 2 ? [['build', def.family], ['evolve', id]] : [['build', def.family], ['evolve', def.from]];
    for (const [type, what] of steps) { const out = sim.cmd({ type, plotId: plot, ...(type === 'build' ? { family: what } : { form: what }) }); if (!out.ok) throw Error(col + ' ' + plot + ' ' + what + ' ' + out.reason); }
    if (def?.stage === 3) Object.assign(s.towers.find(t => t.plotId === plot), { level: 3, form: id, branchId: def.look });
  };
  for (const [plot, id] of help) put(plot, id);
  if (form) put(at, form);
  // 완성형은 이음이 있어야 열린다: 이음을 끊은 판이니 단계만 바로 올렸다. 하나 짓고 팔아 숫자를 다시 읽게 한다.
  put('H', 'sling'); sim.cmd({ type: 'sell', plotId: 'H' });
  // 줄도 끊겼으니 완성형마다 산 줄 하나가 있는 것으로 친다 (힘 +15%, 새 능력이 깬다). 울타리는 버틴 것으로 해 우두머리가 곧장 걷는다.
  for (const t of s.towers) if (t.level === 3) { t.lines = 1; t.asleep = false; t.levelRoll = {}; }   // levelRoll: towerMemory가 숫자를 다시 읽는 열쇠
  if (s.set) s.set.state = 'held';
  s.hero.x = 24; s.hero.z = 11;
  sim.cmd({ type: 'callWave' });
  while (s.phase !== 'lost' && s.wave.latestIndex < 1 && s.t < 190 && (s.enemies.length || s.wave.running[0]?.spawning)) { s.hero.x = 24; s.hero.z = 11; s.barn.hp = 100; for (const e of s.enemies) if (e.home) e.d = 1e6; sim.step(1 / 30); sim.drainEvents(); if (s.enemies.every(e => e.home) && !s.wave.running[0]?.spawning) break; }
  return s.towers.reduce((n, t) => n + t.dmgDealt, 0);
}
const spent = id => { const d = V5_FORMS[id], f = V5_TOWERS[d.family]; return f.baseCost + (d.from ? V5_FORMS[d.from].cost : 0) + d.cost; };
export function duel(ids, cols = Object.keys(COLUMNS)) {
  // 완성형은 세 배쯤 세다: 다 죽어 버리지 않게 상대도 튼튼하게.
  const table = {}, tough = V5_FORMS[ids[0]].stage === 3 ? 3.5 : 1;
  for (const col of cols) {
    const zero = COLUMNS[col].help ? run(col, null, tough) : 0;
    table[col] = Object.fromEntries(ids.map(id => [id, Math.max(0, run(col, id, tough) - zero) / spent(id) * 100]));
  }
  return table;
}
export function judge(table) {
  const best = {}, near = {};
  for (const [col, row] of Object.entries(table)) {
    const order = Object.entries(row).sort((a, b) => b[1] - a[1]), top = order[0][1];
    (best[order[0][0]] ??= []).push(col);
    for (const [id, v] of order) if (v >= 0.9 * top) (near[id] ??= []).push(col);
  }
  return { best, near };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const stage = +(process.argv[2] ?? 2), ids = Object.values(V5_FORMS).filter(f => f.stage === stage).map(f => f.id), cols = process.argv[3]?.split(',') ?? Object.keys(COLUMNS);
  const table = duel(ids, cols);
  console.log(''.padEnd(11) + cols.map(c => c.replace('도움_', '+').slice(0, 5).padStart(5, '　')).join(' '));
  for (const id of ids) console.log(id.padEnd(11) + cols.map(c => { const top = Math.max(...Object.values(table[c])); return String(Math.round(100 * table[c][id] / top)).padStart(9) + (table[c][id] >= 0.9 * top ? '*' : ' '); }).join(''));
  console.log('top     ' + cols.map(c => String(Math.round(Math.max(...Object.values(table[c])))).padStart(10)).join(''));
  const { best, near } = judge(table);
  console.log('best', JSON.stringify(best)); console.log('no column', ids.filter(id => !near[id]).join(' ') || '-', '| 3+ firsts', Object.entries(best).filter(([, v]) => v.length >= 3).map(([k]) => k).join(' ') || '-');
}
