// 3.7.0 숲의 우두머리 (tests/phase.test.mjs): one 24-wave run of the endless forest in a worker thread, so the test plays the run with the bars and
// without them side by side. The golden's scripted player (endless-driver.mjs) plays a save from k24's countdown through k48 (the pine zone), the
// barn held full as tools/endless-econ.mjs holds it, so the run reaches the bear; `bars` is the table handed to createSim (null: the game's own).
// It reports the crates dropped and the bars' breaks.
import { parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { createSim } from '../../src/sim/index.js';
import { DT, ENDLESS } from '../../src/data/constants.js';
import { driver } from './endless-driver.mjs';

const { save, bars, last } = workerData;
const sim = createSim({ save: JSON.parse(readFileSync(new URL(save, import.meta.url), 'utf8')), manualUpgrade: true, ...(bars && { data: { BARS: bars } }) });
const s = sim.state, drive = driver(sim), out = { crates: 0, breaks: [], k: 0 };
sim.drainEvents();
for (let i = 0; i < 600000; i++) {
  drive(); sim.step(DT); s.barn.hp = s.barn.maxHp;
  const events = sim.drainEvents();
  for (const e of events) {
    if (e.type === 'crateDrop') out.crates++;
    if (e.type === 'phaseBreak') out.breaks.push([e.enemy, e.phase, e.pay]);
  }
  if (events.some(e => e.type === 'waveSpawned' && e.globalIndex === ENDLESS.offset + last + 1) || s.phase === 'lost') break;
}
out.k = s.wave.latest - ENDLESS.offset;
parentPort.postMessage(out);
