// The 1부 freeze gate (docs/SEQUEL.md §8): the story must play exactly as it was last recorded. It plays the samples of
// `stage-check --snap` (its own sampling code, imported: stages 1-20, the normal, good, lazy and carry profiles, seeds 1 and 2) and
// compares every field --record would write with tools/stage-snapshots.json. The first field that differs is printed as
// stage/profile/seed/field with both values, then the number of differing fields; any difference exits 1. It never writes: a changed
// field is a bug to fix, never a snapshot to record again.
//
//   node tools/freeze-check.mjs                    the gate (about 2.5 min on 4 workers; AG_WORKERS=3 leaves a core free)
//   node tools/freeze-check.mjs --chapters=5-7     a quicker look at some stages (prints PARTIAL; not the gate)
//
// The report ends with a sha256 over the 1부 input code: src/sim/** and src/data/** without spring/, forest-*.js, zones.js, bars.js
// and gear.js (constants.js is in). The hash is over each file's path relative to src, a NUL, its byte length, a NUL and its bytes, in
// path order. A new hash with zero differences means the code changed and the story did not.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapRows, snapshotOf } from './stage-check.mjs';
import { parseRange } from './fun-metrics.mjs';
import { STORY_STAGES } from '../src/data/late.js';

const PROFILES=['normal','good','lazy','carry'], SEEDS=[1,2];
const SRC=fileURLToPath(new URL('../src/',import.meta.url));
// What 2부 and the endless forest's year add to src/data; nothing a story stage reads.
const NOT_STORY=name=>/^forest-.*\.js$/.test(name) || ['zones.js','bars.js','gear.js'].includes(name);

function listFiles(dir,keep) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=dir+'/'+entry.name;
    if (entry.isDirectory()) return keep(entry.name,true) ? listFiles(path,keep) : [];
    return keep(entry.name,false) ? [path] : [];
  });
}
export function storyCodeFiles() {
  const sim=listFiles(SRC+'sim',()=>true);
  const data=listFiles(SRC+'data',(name,dir)=>dir ? name!=='spring' : !NOT_STORY(name));
  return [...sim,...data].map(path=>relative(SRC,path).split('\\').join('/')).sort();
}
export function storyCodeHash() {
  const files=storyCodeFiles(), hash=createHash('sha256');
  for (const file of files) {
    const bytes=readFileSync(SRC+file);
    hash.update(file+'\0'+bytes.length+'\0'); hash.update(bytes);
  }
  return {hash:hash.digest('hex'),files};
}

// The first path where two recorded values differ (null when equal): numbers and strings by ===, objects key by key in the recorded
// order, then keys only the fresh sample has. `skip` passes over some top-level fields.
function firstDiff(recorded,fresh,path,skip=()=>false) {
  if (recorded===fresh) return null;
  const object=v=>v!==null && typeof v==='object';
  if (!object(recorded) || !object(fresh) || Array.isArray(recorded)!==Array.isArray(fresh)) return {path,recorded,fresh};
  for (const key of new Set([...Object.keys(recorded),...Object.keys(fresh)])) {
    if (!path && skip(key)) continue;
    const diff=firstDiff(recorded[key],fresh[key],path ? path+'.'+key : key);
    if (diff) return diff;
  }
  return null;
}
// The input digests (stage-digest.mjs): a changed one says what a sample was given changed, the other fields what it then did.
const HASHES=new Set(['inputHash','nextInputHash']);
function countDiffs(recorded,fresh) {
  if (recorded===fresh) return 0;
  const object=v=>v!==null && typeof v==='object';
  if (!object(recorded) || !object(fresh) || Array.isArray(recorded)!==Array.isArray(fresh)) return 1;
  let n=0;
  for (const key of new Set([...Object.keys(recorded),...Object.keys(fresh)])) n+=countDiffs(recorded[key],fresh[key]);
  return n;
}
// One profile's recorded fields of a stage and seed: the normal sample is the row without the other profiles' blocks.
function profileOf(row,profile) {
  if (!row) return undefined;
  if (profile!=='normal') return row[profile];
  const own={...row};
  for (const p of PROFILES) delete own[p];
  return own;
}
const show=v=>v===undefined ? 'missing' : JSON.stringify(v);

const opts=Object.fromEntries(process.argv.slice(2).map(a=>{ const [k,...v]=a.replace(/^--/,'').split('='); return [k,v.join('=')]; }));
const usage='node tools/freeze-check.mjs [--chapters=1-20]';
if ('help' in opts) { console.log(usage); process.exit(0); }
const range=parseRange(opts.chapters || '1-'+STORY_STAGES,STORY_STAGES);
if (!range) throw Error(usage);
const {from,end}=range, partial=from!==1 || end!==STORY_STAGES;
const started=Date.now();
const rows=await snapRows({from,end,profiles:PROFILES,seeds:SEEDS});
const fresh=snapshotOf(rows);
const recordedAll=JSON.parse(readFileSync(new URL('./stage-snapshots.json',import.meta.url),'utf8'));
let first=null, played=null, differences=0, compared=0;
const differing=new Set();
for (let stage=from;stage<=end;stage++) for (const profile of PROFILES) for (const seed of SEEDS) {
  const find=list=>list.find(r=>r.stage===stage && r.seed===seed);
  let recorded=profileOf(find(recordedAll),profile);
  const now=profileOf(find(fresh),profile);
  // A partial look that ends at stage 1 or 2 plays no carry sample of the next stage, so its lazy sample has no hand-off hash to compare.
  if (partial && stage===end && end<3 && recorded?.nextInputHash) { const {nextInputHash,...rest}=recorded; recorded=rest; }
  // Stage 1 has no carry sample (a carry starts from the stage before's lazy clear): neither side records one.
  if (recorded===undefined && now===undefined) continue;
  compared++;
  const n=countDiffs(recorded,now);
  if (!n) continue;
  differences+=n; differing.add(stage+'/'+profile+'/'+seed);
  const whole=recorded===undefined || now===undefined;
  first??={stage,profile,seed,...(whole ? {path:'(sample)',recorded,fresh:now} : firstDiff(recorded,now,''))};
  if (!played) { const diff=whole ? null : firstDiff(recorded,now,'',key=>HASHES.has(key)); if (diff) played={stage,profile,seed,...diff}; }
}
const minutes=((Date.now()-started)/60000).toFixed(1);
console.log(`freeze-check: 1부 stages ${from}-${end}${partial ? ' (PARTIAL, not the gate)' : ''}, profiles ${PROFILES.join('/')}, seeds ${SEEDS.join(' and ')}: `+
  `${compared} samples compared with tools/stage-snapshots.json in ${minutes} min`);
if (first) {
  const line=d=>`stage ${d.stage}/${d.profile}/seed ${d.seed}/${d.path}: recorded ${show(d.recorded)}, now ${show(d.fresh)}`;
  console.log('FIRST DIFFERENCE '+line(first));
  if (played && played!==first && HASHES.has(first.path)) console.log('first measured difference '+line(played));
  const list=[...differing];
  console.log(`${differences} differing field${differences===1 ? '' : 's'} in ${list.length} sample${list.length===1 ? '' : 's'} (stage/profile/seed): `+
    list.slice(0,12).join(', ')+(list.length>12 ? `, … ${list.length-12} more` : ''));
  process.exitCode=1;
} else console.log('0 differences');
const code=storyCodeHash();
console.log(`1부 input code sha256 ${code.hash} (${code.files.length} files: src/sim/**, src/data/** without spring/, forest-*.js, zones.js, bars.js, gear.js)`);
