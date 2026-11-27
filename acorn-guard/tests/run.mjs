import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['--test', 'tests/sim.test.mjs', 'tests/data.test.mjs'], { stdio: 'inherit' });
if (result.error) throw result.error;
const status = result.status ?? 1;
console.log(status === 0 ? 'Simulation and data checks passed.' : 'Simulation or data checks failed.');
process.exitCode = status;
