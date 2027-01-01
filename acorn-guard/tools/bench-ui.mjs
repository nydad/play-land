// Node-only query costs for one stage-five HUD cycle, excluding DOM and canvas.
// Pass an old acorn-guard directory to run the same fixture against that revision.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/').href : new URL('../', import.meta.url).href;
const { practiceSim } = await import(root + 'src/game/practice.js');
const { createSim } = await import(root + 'src/sim/index.js');
const save = practiceSim(5, {seed: 17, v6: false}).save();
const cp = save.checkpoints.wave;
for (const tower of cp.towers.slice(0, 4)) Object.assign(tower, {level: 3, branch: null, branchId: null});
const sim = createSim({save}), state = sim.state, towers = state.towers.slice(0, 9);
const plot = towers[0].plotId, family = towers[0].type;
const tag = sim.towerTag ?? sim.towerInfo;
const comparison = sim.buildPerHundred ?? ((id,f) => sim.buildOptions(id).find(o => o.family === f).perHundred);
const now = () => performance.now();
function measure(name, call) {
  const samples = [];
  for (let i = 0; i < 1200; i++) {
    state.t += 0.12; // cold recommendation at each refresh, stable build/branch scenario
    const start = now();
    call();
    if (i >= 200) samples.push((now() - start) * 1000);
  }
  samples.sort((a,b) => a-b);
  console.log(name, 'median', samples[500].toFixed(1), 'p95', samples[950].toFixed(1), 'µs');
}
measure('nine world tags (four pending branches)', () => { for (const t of towers) tag(t.id); });
measure('one fresh-build comparison', () => comparison(plot, family));
measure('all build options', () => sim.buildOptions(plot));
measure('HUD cycle with open upgrade sheet', () => {
  sim.recommendPlotId();
  sim.todo();
  sim.towerInfo(towers[0].id);
  comparison(plot, family);
  for (const t of towers) tag(t.id);
});
