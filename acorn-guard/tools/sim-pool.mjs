// The gates' runs (tools/v6-gates.mjs) without waiting twice or for each other:
//   a run once played is remembered: the sim is deterministic, so the same job on the same rules always ends the same. The key is the job and the text of everything
//   that decides it (src/sim, src/data, src/game, the scripted players, the play loop, the saved boards, a --tables file). A change of the view, the sound or the
//   words costs nothing; a change of a rule or a number plays everything again. AG_SIM_CACHE=off plays everything.
//   a turn on the machine: all gate tools on this computer together hold at most `cores - 1` turns (AG_SIM_SLOTS), however many of them run at once.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = process.env.AG_SIM_CACHE && process.env.AG_SIM_CACHE !== 'off' ? process.env.AG_SIM_CACHE : join(tmpdir(), 'acorn-sim-runs');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sha = (...parts) => { const h = createHash('sha1'); for (const p of parts) h.update(p).update('\0'); return h.digest('hex'); };
const files = dir => readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(f => f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]);

// `loop`: the text of the play loop itself. `extra`: more files that decide a run (a --tables file).
export function memory(loop, extra = []) {
  if (process.env.AG_SIM_CACHE === 'off') return { get: () => null, set() {} };
  const all = [...['src/sim', 'src/data', 'src/game'].flatMap(d => files(join(ROOT, d))), join(ROOT, 'tools/v6-players.mjs'), join(ROOT, 'tools/v6-spring-boards.json.gz'), ...extra];
  const dir = join(HOME, 'runs', sha(process.version, loop, ...all.flatMap(f => [f.replace(ROOT, ''), readFileSync(f)])));
  mkdirSync(dir, { recursive: true });
  const path = job => join(dir, sha(JSON.stringify(Object.entries(job).filter(([k, v]) => k !== 'i' && v !== undefined).sort(([a], [b]) => a < b ? -1 : 1))) + '.json');
  return {
    get(job) { try { return JSON.parse(readFileSync(path(job), 'utf8')); } catch { return null; } },
    set(job, row) { const to = path(job), tmp = to + '.' + process.pid; writeFileSync(tmp, JSON.stringify(row)); renameSync(tmp, to); },
  };
}

const SLOTS = Math.max(1, Number(process.env.AG_SIM_SLOTS) || availableParallelism() - 1), DIR = join(HOME, 'turns');
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const mine = new Set();
process.on('exit', () => { for (const f of mine) rmSync(f, { force: true }); });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1));
// A file per turn with its holder's pid in it. A turn whose holder is gone is free again.
function take(n) {
  const f = join(DIR, String(n));
  try { const fd = openSync(f, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd); mine.add(f); return f; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  try { const pid = Number(readFileSync(f, 'utf8')); if (pid ? !alive(pid) : Date.now() - statSync(f).mtimeMs > 5000) rmSync(f, { force: true }); } catch { /* given back meanwhile */ }
  return null;
}
export const slots = SLOTS;
export async function turn() {
  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  for (;;) {
    for (let n = 0; n < SLOTS; n++) { const f = take(n); if (f) return () => { mine.delete(f); rmSync(f, { force: true }); }; }
    await new Promise(r => setTimeout(r, 60 + Math.random() * 120));
  }
}
// The whole machine, for a measurement of speed.
export async function everyTurn() { const held = []; while (held.length < SLOTS) held.push(await turn()); return () => held.forEach(give => give()); }
