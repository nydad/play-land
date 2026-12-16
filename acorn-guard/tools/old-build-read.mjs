// Old build reads new saves (docs/SEQUEL.md §7 and §8; a gate before every deploy, not part of npm test): the saves this build writes must
// still open in 3.6.0, the build every player's phone and the Firebase site run until they update. 3.6.0's own code (git worktree of 3befe60)
// reads each save with its sim/checkpoint.js readSave and loads it as its game does (createSim({save}), game/save.js parseEntry); neither
// may throw, and both must keep the stage and the wave this build resumes the save at (k for the endless forest).
//
//   node tools/old-build-read.mjs [--tmp=<dir>] [--dir=<tmp>/ag360] [--rev=3befe60] [--k130=<save.json>] [--k38=<save.json>]
//
// The worktree is <tmp>/ag360 (tmp: --tmp, else $AG_TMP, else the system's), made with `git worktree add --detach` from this checkout's
// repository and reused when it is already there at that revision. The saves are written here, by this build:
// - every save in tests/_fixtures, loaded and played on until this build captures its next wave checkpoint;
// - a fresh k130 endless save, one this build reached by playing (the k130 fixture is 3.6.0's own save, read in the list above):
//   tools/endless-econ.mjs plays tools/endless-deep/s1-k121.json on to wave 130 with this build and the real barn (--spend=focus
//   --openCards=1 --keepBarn=0, about a minute) and saves it as k130 starts, then that save is played on like the others. A forest that
//   takes the barn before 130 plays the same nine waves again with the barn held full; with no deep fixture, seed 1 plays from wave 1 to 130.
//   --k130=<save.json> takes that save instead (played on, not written fresh);
// - a fresh 솔숲 save at k38, past the swallow (k31) and the eagle (k36), the endless forest's spring rows that 3.6.0 does not know:
//   tools/endless-econ.mjs plays seed 1 from wave 1 to 38 (--spend=focus --openCards=1, under a minute) and saves it as k38 starts; it is played
//   on like the others. --k38=<save.json> takes that save instead;
// - 1부: the opening of stages 1, 5, 9, 14 and 20 as the admin jump saves it, each stage played on by the good bot to its third wave's
//   checkpoint, and stage 1 played to its clear.
// 3.6.0 knows no 2부 key, so 2부 saves are not read: a fixture of 2부 (run.campaign 'spring') is skipped.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { practiceSim } from '../src/game/practice.js';
import { ENDLESS } from '../src/data/constants.js';
import { runOver } from '../src/data/campaigns.js';

const GAME=fileURLToPath(new URL('../',import.meta.url));
const arg=Object.fromEntries(process.argv.slice(2).map(a=>{ const [k,...v]=a.replace(/^--/,'').split('='); return [k,v.length ? v.join('=') : '1']; }));
const REV=arg.rev ?? '3befe60';
const TMP=resolve(arg.tmp ?? process.env.AG_TMP ?? tmpdir());
const DIR=resolve(arg.dir ?? join(TMP,'ag360'));
// The options game/save.js parseEntry loads a save with.
const GAME_LOAD={manualUpgrade:true,holdIntro:true,nearTowers:true,autoBuild:false};
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();

function worktree() {
  const want=git('-C',GAME,'rev-parse',REV+'^{commit}');
  if (existsSync(join(DIR,'acorn-guard/src/sim/checkpoint.js'))) {
    const head=git('-C',DIR,'rev-parse','HEAD');
    if (head!==want) throw Error(`${DIR} is at ${head.slice(0,7)}, not ${REV}: pass another --dir`);
    console.log(`3.6.0 worktree: ${DIR} (reused, ${REV})`);
  } else {
    git('-C',GAME,'worktree','add','--detach',DIR,want);
    console.log(`3.6.0 worktree: ${DIR} (added at ${REV})`);
  }
  return join(DIR,'acorn-guard/src');
}

// This build plays a loaded save on until it captures its next wave checkpoint, then saves: the envelope as this build writes it.
function resaved(save) {
  const sim=createSim({save,...GAME_LOAD,practice:true});
  const bot=createBot(sim,{skill:'good'});
  sim.drainEvents();
  for (let i=0;i<60*120;i++) {
    if (sim.state.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
    bot.tick(1/60); sim.step(1/60);
    // 3.8.0: a run that is over (data/campaigns.js runOver: won, or waiting for the next update) has no next checkpoint to play to.
    if (sim.drainEvents().some(e=>e.type==='checkpoint' && e.kind==='wave') || sim.state.phase==='lost' || runOver(sim.state)) break;
  }
  return asGame(sim.save());
}
// The game saves no practice run: what it writes says practice false.
const asGame=save=>({...save,run:{...save.run,practice:false}});

// 1부: the admin jump's save of a stage opening (main.js jumpTo), and the same board played by the good bot to its third wave's checkpoint.
function storySaves() {
  const saves=[];
  for (const stage of [1,5,9,14,20]) {
    const options={seed:1,difficulty:'normal',mode:'story',manualUpgrade:true,nearTowers:true,autoBuild:false,holdIntro:true};
    const opening=stage===1 ? createSim(options).save() : practiceSim(stage,options).save();
    opening.run={...opening.run,practice:false,assisted:true};
    saves.push([`story s${stage} opening`,opening]);
    const sim=createSim({...options,save:opening}), bot=createBot(sim,{seed:1,skill:'good'});
    let third=null, clear=null;
    for (let i=0;i<60*60*8 && !(third && (clear || stage!==1));i++) {
      if (sim.state.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
      bot.tick(1/60); sim.step(1/60);
      for (const e of sim.drainEvents()) if (e.type==='checkpoint') {
        const cp=sim.checkpoints.wave;
        if (!third && cp?.wave.latestIndex>=2) third=asGame(sim.save());
        if (stage===1 && cp?.cleared) clear=asGame(sim.save());
      }
      if (['lost','victory'].includes(sim.state.phase)) break;
    }
    if (!third) throw Error(`Stage ${stage} reached no third wave`);
    saves.push([`story s${stage} wave 3`,third]);
    if (stage===1) { if (!clear) throw Error('Stage 1 did not clear'); saves.push(['story s1 cleared',clear]); }
  }
  return saves;
}

function k130Source() {
  if (arg.k130) return [arg.k130,JSON.parse(readFileSync(resolve(arg.k130),'utf8'))];
  const dir=mkdtempSync(join(TMP,'old-build-read-')), deep=join(GAME,'tools/endless-deep/s1-k121.json'), saved=join(dir,'s1-k130.json');
  const econ=(name,...a)=>{
    console.log(`k130: this build's endless-econ, ${name} (${dir})`);
    execFileSync(process.execPath,[join(GAME,'tools/endless-econ.mjs'),'--seed=1','--waves=129','--saveAt=130',`--saveDir=${dir}`,
      '--spend=focus','--openCards=1','--quiet',`--out=${join(dir,'k130.jsonl')}`,...a],{stdio:['ignore','ignore','inherit']});
    return existsSync(saved) ? [`endless-econ s1 ${name} k130`,JSON.parse(readFileSync(saved,'utf8'))] : null;
  };
  if (existsSync(deep)) return econ('k121→130, real barn',`--from=${deep}`,'--keepBarn=0') ?? econ('k121→130, barn held',`--from=${deep}`);
  return econ('k1→130, barn held');
}

// 3.7.0: a pine save that has met the swallow and the eagle (sim/checkpoint.js capture keeps them out of its seen and coinCarry).
function k38Source() {
  if (arg.k38) return [arg.k38,JSON.parse(readFileSync(resolve(arg.k38),'utf8'))];
  const dir=mkdtempSync(join(TMP,'old-build-read-')), saved=join(dir,'s1-k38.json');
  console.log(`k38: this build's endless-econ, k1→38 (${dir})`);
  execFileSync(process.execPath,[join(GAME,'tools/endless-econ.mjs'),'--seed=1','--waves=38','--saveAt=38',`--saveDir=${dir}`,
    '--spend=focus','--openCards=1','--quiet',`--out=${join(dir,'k38.jsonl')}`],{stdio:['ignore','ignore','inherit']});
  if (!existsSync(saved)) throw Error('endless-econ wrote no k38 save');
  return ['endless-econ s1 k1→38 k38',JSON.parse(readFileSync(saved,'utf8'))];
}

const where=sim=>{ const s=sim.state; return {mode:s.mode,chapter:s.chapter,next:s.wave.next,latest:s.wave.latest}; };
const show=w=>w.mode==='endless' ? `k${w.next-ENDLESS.offset}` : `stage ${w.chapter} wave ${w.next ?? 'clear'}`;

const oldSrc=worktree();
const old={...await import(pathToFileURL(join(oldSrc,'sim/checkpoint.js')).href),...await import(pathToFileURL(join(oldSrc,'sim/index.js')).href)};
const saves=[];
for (const name of readdirSync(join(GAME,'tests/_fixtures')).filter(f=>f.endsWith('.json')).sort()) {
  const save=JSON.parse(readFileSync(join(GAME,'tests/_fixtures',name),'utf8'));
  if (save.v===1 && save.checkpoints && save.run?.campaign!=='spring') saves.push([name+' (played on)',resaved(save)]);
}
const [k130Name,k130]=k130Source();
saves.push([k130Name+' (played on)',resaved(k130)]);
const [k38Name,k38]=k38Source();
saves.push([k38Name+' (played on)',resaved(k38)]);
saves.push(...storySaves());

let failed=0;
console.log(`\n3.6.0 (${REV}) reads ${saves.length} saves this build wrote:`);
for (const [name,save] of saves) {
  const cp=save.checkpoints.wave ?? save.checkpoints.chapter, mode=cp.mode;
  const problems=[];
  // 3.6.0's readSave on a context of its own (a new run of the save's mode: the board readSave checks it against).
  let c=null;
  try {
    old.createSim({seed:save.run.seed,mode,manualUpgrade:true,nearTowers:true,practice:true},ctx=>{ c=ctx; });
    old.readSave(c,structuredClone(save));
    const read=c.cp.wave ?? c.cp.chapter;
    if (read.mode!==mode || read.chapter!==cp.chapter || read.wave.next!==cp.wave.next || read.cleared!==cp.cleared)
      problems.push(`readSave kept ${read.mode} stage ${read.chapter} wave ${read.wave.next}, the save has ${mode} stage ${cp.chapter} wave ${cp.wave.next}`);
  } catch (error) { problems.push('readSave threw '+error.message); }
  // 3.6.0's load as its game does it, against this build's load of the same save.
  const now=where(createSim({save:structuredClone(save),...GAME_LOAD}));
  try {
    const then=where(old.createSim({save:structuredClone(save),...GAME_LOAD}));
    for (const key of ['mode','chapter','next','latest']) if (then[key]!==now[key]) problems.push(`3.6.0 resumes ${key} ${then[key]}, this build ${now[key]}`);
  } catch (error) { problems.push('createSim({save}) threw '+error.message); }
  if (problems.length) failed++;
  console.log(`  ${problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(44)} ${show(now).padEnd(18)} ${problems.join('; ')}`);
}
console.log(failed ? `${failed} of ${saves.length} saves fail in 3.6.0` : `all ${saves.length} saves open in 3.6.0 at the stage and wave this build resumes them at`);
if (failed) process.exitCode=1;
