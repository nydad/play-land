import { readFile } from 'node:fs/promises';

// The shared Windows desktop publishes its load in a resmon status file. Heavy
// measurement waits for 'OK' there. A machine without that file (a laptop, a
// cloud container) has nobody to share with, so it counts as OK.
// AG_MONITOR points at another status file.
const monitor = process.env.AG_MONITOR || 'E:/workspace/resmon/logs/status.json';

export async function machineState() {
  try {
    return JSON.parse((await readFile(monitor, 'utf8')).replace(/^\uFEFF/, '')).state;
  } catch (error) {
    if (error.code === 'ENOENT' && !process.env.AG_MONITOR) return 'OK';
    throw error;
  }
}
