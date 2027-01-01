// 3.4.0: one seed of the endless forest's golden (endless-driver.mjs goldenRun) in a worker thread, so tests/endless-forest.test.mjs plays the
// five recorded seeds side by side.
import { parentPort, workerData } from 'node:worker_threads';
import { createSim } from '../../tools/rules4.mjs';
import { goldenRun } from './endless-driver.mjs';

parentPort.postMessage(goldenRun(createSim, workerData.seed));
