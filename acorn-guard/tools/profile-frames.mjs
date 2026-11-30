// What the slowest frames spend their time on, from a CPU profile of `bench-player.mjs --profile`:
// frames are the runs of samples under the animation-frame function; the slowest 10% are compared with the rest.
// node tools/profile-frames.mjs <file.cpuprofile> [rows=25]
import { readFileSync } from 'node:fs';
const [file, rows = '25'] = process.argv.slice(2);
const profile = JSON.parse(readFileSync(file, 'utf8'));
const nodes = new Map(profile.nodes.map(n => [n.id, n]));
const parent = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const label = n => (n.callFrame.functionName || '(anonymous)') + ' ' + n.callFrame.url.replace(/^.*\//, '').replace(/-[\w-]{8}\.js$/, '.js') + ':' + (n.callFrame.lineNumber + 1);
const frameNode = profile.nodes.filter(n => n.callFrame.functionName === 'frame' && /index.*\.js/.test(n.callFrame.url)).map(n => n.id);
const isFrame = new Set(frameNode);
const pathOf = id => { const out = []; for (let x = id; x !== undefined; x = parent.get(x)) out.push(x); return out.reverse(); };
const cache = new Map();
const inFrame = id => { if (!cache.has(id)) cache.set(id, pathOf(id).findIndex(x => isFrame.has(x))); return cache.get(id); };
const frames = []; let cur = null;
profile.samples.forEach((id, i) => {
  const dt = profile.timeDeltas[i] / 1000, depth = inFrame(id);
  if (depth < 0) { cur = null; return; }
  if (!cur) frames.push(cur = { ms: 0, self: new Map() });
  cur.ms += dt;
  const path = pathOf(id), under = path.slice(depth + 1).map(x => label(nodes.get(x)));
  const keyed = new Set(under);
  for (const k of keyed) cur.self.set(k, (cur.self.get(k) ?? 0) + dt);
});
frames.sort((a, b) => a.ms - b.ms);
const n = frames.length, cut = Math.floor(n * 0.9);
console.log('frames', n, 'median ms', frames[n >> 1].ms.toFixed(1), 'p90', frames[cut].ms.toFixed(1), 'max', frames.at(-1).ms.toFixed(1));
const total = list => { const m = new Map(); for (const f of list) for (const [k, v] of f.self) m.set(k, (m.get(k) ?? 0) + v / list.length); return m; };
const fast = total(frames.slice(0, cut)), slow = total(frames.slice(cut));
const keys = [...new Set([...fast.keys(), ...slow.keys()])].sort((a, b) => ((slow.get(b) ?? 0) - (fast.get(b) ?? 0)) - ((slow.get(a) ?? 0) - (fast.get(a) ?? 0)));
console.log('mean ms per frame: slowest 10% | rest | difference (inclusive time of the function inside the frame)');
for (const k of keys.slice(0, Number(rows))) console.log((slow.get(k) ?? 0).toFixed(1).padStart(7), (fast.get(k) ?? 0).toFixed(1).padStart(7), ((slow.get(k) ?? 0) - (fast.get(k) ?? 0)).toFixed(1).padStart(7), k);
