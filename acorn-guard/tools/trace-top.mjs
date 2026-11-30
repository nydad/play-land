// Main-thread self time by event name from a Chrome trace written by `bench-player.mjs --trace`.
// node tools/trace-top.mjs <file.trace.json> [rows=25]
import { readFileSync } from 'node:fs';
const [file, rows = '25'] = process.argv.slice(2);
const trace = JSON.parse(readFileSync(file, 'utf8'));
const events = trace.traceEvents ?? trace;
const mains = new Set(events.filter(e => e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map(e => e.pid + ':' + e.tid));
const byThread = new Map();
for (const e of events) if (e.ph === 'X' && mains.has(e.pid + ':' + e.tid)) (byThread.get(e.pid + ':' + e.tid) ?? byThread.set(e.pid + ':' + e.tid, []).get(e.pid + ':' + e.tid)).push(e);
let best = null;
for (const list of byThread.values()) if (!best || list.length > best.length) best = list;
best.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
const self = new Map(), stack = [];
let busy = 0;
for (const e of best) {
  while (stack.length && stack.at(-1).end <= e.ts) stack.pop();
  const parent = stack.at(-1);
  if (parent) parent.self -= e.dur; else busy += e.dur;
  const node = { name: e.name, end: e.ts + e.dur, self: e.dur };
  stack.push(node);
  e.node = node;
}
for (const e of best) self.set(e.name, (self.get(e.name) ?? 0) + e.node.self);
const first = best[0].ts, last = Math.max(...best.map(e => e.ts + e.dur));
console.log('window ms', ((last - first) / 1000).toFixed(0), 'busy ms', (busy / 1000).toFixed(0));
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, Number(rows)))
  console.log((v / 1000).toFixed(0).padStart(7), k);

// Style recalculation: how often, how large, and what invalidated it (needs --trace=inv).
const recalcs = best.filter(e => e.name === 'UpdateLayoutTree');
if (recalcs.length) {
  const elements = recalcs.map(e => e.args?.elementCount ?? 0);
  console.log('\nUpdateLayoutTree', recalcs.length, 'runs, median elements', elements.toSorted((a, b) => a - b)[elements.length >> 1], 'max', Math.max(...elements));
  const bySize = new Map();
  for (const e of recalcs) { const k = e.args?.beginData?.reason ?? '?'; bySize.set(k, (bySize.get(k) ?? 0) + e.dur); }
}
const why = new Map();
for (const e of events) if (e.name === 'StyleRecalcInvalidationTracking' || e.name === 'StyleInvalidatorInvalidationTracking') {
  const d = e.args?.data ?? {};
  const k = [e.name.replace('InvalidationTracking', ''), d.reason, d.invalidationSet ? 'set:' + d.invalidationSet : '', d.extraData ?? '', d.nodeName ?? ''].filter(Boolean).join(' | ');
  why.set(k, (why.get(k) ?? 0) + 1);
}
if (why.size) { console.log('\ninvalidations'); for (const [k, v] of [...why].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(String(v).padStart(7), k); }
