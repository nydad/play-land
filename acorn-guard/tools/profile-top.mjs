// Top self-time functions of a Chrome CPU profile (from `bench-player.mjs --profile`, built with --minify false).
// node tools/profile-top.mjs <file.cpuprofile> [rows=40] [--by=file] [--inclusive]
import { readFileSync } from 'node:fs';
const [file, rows = '40'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const byFile = process.argv.includes('--by=file'), inclusive = process.argv.includes('--inclusive');
const profile = JSON.parse(readFileSync(file, 'utf8'));
const nodes = new Map(profile.nodes.map(n => [n.id, n]));
const self = new Map(), parent = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
let total = 0;
profile.samples.forEach((id, i) => {
  const dt = profile.timeDeltas[i] / 1000;
  total += dt;
  const f = nodes.get(id).callFrame;
  const name = f.functionName || '(anonymous)';
  const where = f.url.replace(/^.*\/assets\//, '').replace(/-[\w-]{8}\.js$/, '.js') + ':' + (f.lineNumber + 1);
  const label = fr => (fr.functionName || '(anonymous)') + ' ' + fr.url.replace(/^.*\/assets\//, '').replace(/-[\w-]{8}\.js$/, '.js') + ':' + (fr.lineNumber + 1);
  const key = byFile ? f.url.replace(/^.*\/assets\//, '').replace(/-[\w-]{8}\.js$/, '.js') || name : name + ' ' + where;
  if (!inclusive) { self.set(key, (self.get(key) ?? 0) + dt); return; }
  // Each function counts once per sample however often it appears on the stack.
  const seen = new Set();
  for (let id2 = id; id2 !== undefined; id2 = parent.get(id2)) {
    const k = label(nodes.get(id2).callFrame);
    if (!seen.has(k)) { seen.add(k); self.set(k, (self.get(k) ?? 0) + dt); }
  }
});
console.log('total ms', total.toFixed(0));
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, Number(rows)))
  console.log(v.toFixed(0).padStart(7), (100 * v / total).toFixed(1).padStart(5) + '%', k);
