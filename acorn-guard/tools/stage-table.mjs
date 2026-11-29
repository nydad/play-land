// Every stage at a glance (a tuning aid): runs tools/depth-study.mjs for each stage, four at a time, and
// prints one line per stage: barn left, retries, minutes, how deep the horde got and the forest's push.
//   node tools/stage-table.mjs [--seeds=2] [--skill=good] [--stages=1-8]
// Extra arguments (--hp=, --money=, ...) are passed on; AG_TUNE is inherited.
import { spawn } from 'node:child_process';
import { CHAPTERS } from '../src/data/chapters.js';

const args = process.argv.slice(2);
const pick = (name, fallback) => args.find(a => a.startsWith('--' + name + '='))?.split('=')[1] ?? fallback;
const [from, to] = pick('stages', '1-' + CHAPTERS.length).split('-').map(Number);
const pass = args.filter(a => !a.startsWith('--stages='));
const stages = Array.from({ length: (to ?? from) - from + 1 }, (_, i) => from + i);
function run(stage) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, ['tools/depth-study.mjs', '--chapter=' + stage, ...pass], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('close', code => resolve({ stage, code, out }));
  });
}
const results = [];
const queue = [...stages];
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
  while (queue.length) results.push(await run(queue.shift()));
}));
results.sort((a, b) => a.stage - b.stage);
for (const r of results) {
  const lines = r.out.trim().split('\n');
  const head = lines.find(l => l.startsWith('ch')) ?? '';
  const seeds = lines.filter(l => l.includes('seed '));
  const median = lines.find(l => l.includes('median:')) ?? (r.code ? '  FAILED: ' + lines.slice(-3).join(' | ') : '');
  const minutes = seeds.map(l => Number(l.match(/min ([\d.]+)/)?.[1])).filter(Number.isFinite);
  const push = seeds.map(l => l.match(/push ([\d.]+) \(top ([\d.]+)\)/)).filter(Boolean).map(m => m[2]);
  console.log(`${head.replace(/ hp x1 boss x1/, '')}\n ${median.trim()} · min ${minutes.map(m => m.toFixed(1)).join('/')} · push top ${push.join('/')}`);
}
