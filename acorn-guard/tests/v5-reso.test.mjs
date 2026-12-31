// 5.0.0 공명 열여덟 (docs/V5.md §2): 같은 판을 이음 하나만 끊고 두 번 돌려, 카드에 적힌 능력이 실제로 판을 바꾸는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_FORMS, V5_FINALES } from '../src/data/v5/towers.js';
import { V5_STAGES } from '../src/data/v5/stages.js';

const g = (enemy, count, interval, hpScale = 1, delay = 0) => ({ enemy, count, interval, delay, path: 'N', elite: false, hpScale });
const base = V5_STAGES[0].data;
// 완성형은 D, 짝은 이은 C에 선다. linked가 거짓이면 D-C 줄이 없는 판이다. 그 밖은 모두 같다.
function scene(form, linked, groups, seconds = 60) {
  const def = V5_FORMS[form], partner = Object.values(V5_FORMS).find(f => f.family === def.partner && f.stage === 2);
  const data = { MAP: { ...base.MAP, links: linked ? [['C', 'D']] : [] }, WAVES: [[{ pay: 0, groups }, { pay: 0, groups: [g('mouse', 1, 1)] }]], CHAPTERS: [{ ...base.CHAPTERS[0], startMoney: 9000, buildTime: 60, rests: [0, 500] }] };
  const sim = createSim({ campaign: 'v5', stage: 1, seed: 5, data, nearTowers: true, manualUpgrade: true }), s = sim.state, log = [];
  sim.cmd({ type: 'skipIntro' });
  const stand = plot => { const p = s.plots.find(q => q.id === plot); s.hero.x = p.x + 1.5; s.hero.z = p.z; sim.setMove(0, 0); for (let i = 0; i < 6; i++) sim.step(1 / 30); };
  const must = cmd => assert.deepEqual(sim.cmd(cmd), { ok: true }, JSON.stringify(cmd));
  stand('C'); must({ type: 'build', plotId: 'C', family: partner.family }); must({ type: 'evolve', plotId: 'C', form: partner.id });
  stand('D'); must({ type: 'build', plotId: 'D', family: def.family }); must({ type: 'evolve', plotId: 'D', form: def.from });
  const t = s.towers.find(x => x.plotId === 'D');
  // 이은 판은 명령으로 진화하고, 끊은 판은 (못 여는 것이 규칙이라) 단계만 올린 뒤 하나 짓고 팔아 숫자를 다시 읽게 한다.
  if (linked) must({ type: 'evolve', plotId: 'D', form }); else Object.assign(t, { level: 3, form, branchId: def.look });
  stand('H'); must({ type: 'build', plotId: 'H', family: 'sling' }); must({ type: 'sell', plotId: 'H' });
  assert.equal(t.reso, linked, form);
  const range = s.towers.map(x => sim.towerInfo(x.id).range);
  sim.drainEvents(); sim.cmd({ type: 'callWave' });
  let stun = 0;
  for (let i = 0; i < seconds * 30; i++) { s.hero.x = 24; s.hero.z = 11; s.barn.hp = 100; sim.step(1 / 30); for (const e of sim.drainEvents()) log.push(e); for (const e of s.enemies) if (e.stunned) stun++; }
  return { dmg: s.towers.reduce((n, x) => n + x.dmgDealt, 0), own: t.dmgDealt, range, stun, traps: log.filter(e => e.type === 'trapLay').length, log };
}
const MICE = [g('mouse', 14, 1.6, 60)], HEAVY = [g('snail', 14, 1.6, 30)], ANTS = [g('ant', 60, 0.4, 40)], BIRDS = [g('crow', 16, 1.2, 30)], BOAR = [g('boar', 1, 1, 60)];
// 무엇을 불러 놓고, 무엇이 얼마나 달라야 하나.
const CASES = {
  lance: [HEAVY, 'dmg', 1.05], gale: [ANTS, 'dmg', 1.05], siege: [HEAVY, 'dmg', 1.15], shrapnel: [ANTS, 'dmg', 1.02], upend: [HEAVY, 'dmg', 1.05], mineline: [BIRDS, 'own', 1],
  glacier: [HEAVY, 'dmg', 1.02], surge: [HEAVY, 'traps', 1.05], legion: [MICE, 'dmg', 1.05], venom: [HEAVY, 'dmg', 1.02], skybolt: [BIRDS, 'own', 1], overload: [BOAR, 'stun', 1.2],
  sunlance: [HEAVY, 'own', 1.02], spectrum: [HEAVY, 'own', 1.1], petalfall: [ANTS, 'own', 1.3], dragnet: [BIRDS, 'traps', 1.2], twin: [HEAVY, 'range', 1.15], belfry: [HEAVY, 'stun', 1.2],
};
test('v5: 공명마다 겨루는 장면이 하나씩 있다', () => assert.deepEqual(Object.keys(CASES).sort(), [...V5_FINALES].sort()));
for (const form of V5_FINALES) test('v5 공명: ' + V5_FORMS[form].name + ' - ' + V5_FORMS[form].resoText, () => {
  const [groups, key, least] = CASES[form], on = scene(form, true, groups), off = scene(form, false, groups);
  const a = key === 'range' ? on.range[0] : on[key], b = key === 'range' ? off.range[0] : off[key];
  if (process.env.V5_SHOW) console.log(form, key, a, b, 'dmg', Math.round(on.dmg), Math.round(off.dmg), 'own', Math.round(on.own), Math.round(off.own));
  assert.ok(a > b * least, `${form} ${key}: ${a} > ${b} x ${least}`);
});
