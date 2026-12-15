// The 1부 hold baseline (docs/SEQUEL.md §8, the 2부 line '멈춤'): per wave, the share of bodies held for more than 10 s, on story stages 9-14.
// A 2부 wave may hold at most this baseline + 10 points. It plays the --snap samples of tools/stage-check.mjs (the same stage opening, options
// and bot, and fun-metrics' decision loop) and watches every body on the field each tick.
//
//   node tools/hold-check.mjs [--chapters=9-14] [--profiles=normal] [--seeds=1-2] [--over=10] [--json=<file>]
//
// Held: a body is held in a tick when it is stopped (frozen or stunned) or a slow leaves it half its pace or less (the slow it feels, as
// sim/enemies.js moveEnemies applies it: STATUS.maxSlow at most, times its colour's frost resistance; a hare in the air feels none; a winter
// omen's 얼음 길 is not counted). Its own stops (a fox crouching, a hare between hops) are not holds. `total`: the held ticks of a body add up
// to more than --over seconds while it is on the field. `stretch`, the stricter reading: one unbroken hold lasts more than that. Decoys are
// not bodies. A wave's share is its held bodies over the bodies of that wave that came on the field (bodies a stage end leaves on the field
// count with what they had). The report gives each stage's pooled share and the median, 90th percentile and largest share of its waves
// (every seed's waves together), then the same over all the stages.
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { STATUS } from '../src/data/constants.js';
import { TIERS, frostResistOf } from '../src/data/enemies.js';
import { STORY_STAGES } from '../src/data/late.js';
import { boardOptions } from './stage-check.mjs';
import { STAGE_END, decide, median, parseRange, runJobs, serveJobs } from './fun-metrics.mjs';

const DT=1/60;
const heldNow=e=>e.frozen>0 || e.stunned>0 ||
  (!e.airborne && Math.min(STATUS.maxSlow,e.slow)*frostResistOf(TIERS[e.tier]?.trait)>=0.5);

function sample({stage,seed,profile,over}) {
  const options=boardOptions(seed,profile), sim=practiceSim(stage,options), s=sim.state, bot=createBot(sim,{seed,skill:options.skill});
  sim.cmd({type:'skipIntro'});
  const bodies=new Map();
  for (let decision=0;decision<6000;decision++) {
    decide(sim,bot,()=>{
      for (const e of s.enemies) {
        if (e.decoy) continue;
        let b=bodies.get(e.id);
        if (!b) bodies.set(e.id,b={wave:e.wave,total:0,run:0,stretch:0});
        if (heldNow(e)) { b.total+=DT; b.run+=DT; b.stretch=Math.max(b.stretch,b.run); } else b.run=0;
      }
    });
    if (STAGE_END.has(s.phase)) break;
  }
  if (!STAGE_END.has(s.phase)) throw Error('Stage '+stage+' exceeded the decision limit');
  const waves=new Map();
  for (const b of bodies.values()) {
    const w=waves.get(b.wave) ?? {wave:b.wave,bodies:0,total:0,stretch:0};
    w.bodies++; if (b.total>over) w.total++; if (b.stretch>over) w.stretch++;
    waves.set(b.wave,w);
  }
  return {stage,seed,profile,cleared:['chapterClear','victory'].includes(s.phase),waves:[...waves.values()].sort((a,b)=>a.wave-b.wave)};
}

const pct=(n,d)=>d ? 100*n/d : null;
const quantile=(values,q)=>{ const v=values.toSorted((a,b)=>a-b); return v.length ? v[Math.min(v.length-1,Math.floor(q*v.length))] : null; };
// The pooled share and the per-wave spread of a set of sample waves, for both readings.
function spread(waves) {
  const bodies=waves.reduce((n,w)=>n+w.bodies,0), row={waves:waves.length,bodies};
  for (const key of ['total','stretch']) {
    const shares=waves.map(w=>pct(w[key],w.bodies));
    row[key]={held:waves.reduce((n,w)=>n+w[key],0),share:pct(waves.reduce((n,w)=>n+w[key],0),bodies),
      median:median(shares),p90:quantile(shares,0.9),max:Math.max(...shares)};
  }
  return row;
}

if (!isMainThread && workerData?.hold) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>{ const [k,...v]=a.replace(/^--/,'').split('='); return [k,v.length ? v.join('=') : '1']; }));
  const range=parseRange(opts.chapters ?? '9-14',STORY_STAGES), seeds=parseRange(opts.seeds ?? '1-2',1e6), over=Number(opts.over ?? 10);
  const profiles=(opts.profiles ?? 'normal').split(',');
  if (!range || !seeds || !(over>0) || profiles.some(p=>!['normal','good','lazy'].includes(p)))
    throw Error('node tools/hold-check.mjs [--chapters=9-14] [--profiles=normal] [--seeds=1-2] [--over=10] [--json=<file>]');
  const jobs=[];
  for (let stage=range.from;stage<=range.end;stage++) for (const profile of profiles)
    for (let seed=seeds.from;seed<=seeds.end;seed++) jobs.push({stage,seed,profile,over});
  const t0=Date.now();
  const rows=await runJobs(new URL(import.meta.url),jobs,{hold:true},4);
  const f=v=>v===null ? '-' : v.toFixed(1);
  const line=(label,r)=>console.log(`  ${label.padEnd(16)} ${String(r.waves).padStart(5)} ${String(r.bodies).padStart(6)}  `+
    ['total','stretch'].map(k=>`${String(r[k].held).padStart(5)} ${f(r[k].share).padStart(5)}% ${f(r[k].median).padStart(5)} ${f(r[k].p90).padStart(5)} ${f(r[k].max).padStart(5)}`).join('   '));
  console.log(`hold-check: bodies held more than ${over} s, 1부 stages ${range.from}-${range.end}, ${profiles.join('/')}, seeds ${seeds.from}-${seeds.end}`);
  console.log(`  ${''.padEnd(16)} waves bodies  total: held share  med   p90   max  stretch: held share  med   p90   max`);
  const report={over,stages:[],profiles,seeds:[seeds.from,seeds.end]};
  for (const profile of profiles) {
    for (let stage=range.from;stage<=range.end;stage++) {
      const mine=rows.filter(r=>r.stage===stage && r.profile===profile), r=spread(mine.flatMap(x=>x.waves));
      line(`${profile} stage ${stage}`,r);
      report.stages.push({stage,profile,cleared:mine.map(x=>x.cleared),...r});
    }
    const all=spread(rows.filter(r=>r.profile===profile).flatMap(x=>x.waves));
    line(`${profile} ${range.from}-${range.end}`,all);
    report[profile]=all;
  }
  console.log(`(${rows.length} samples in ${((Date.now()-t0)/60000).toFixed(1)} min; shares in %, med/p90/max over the waves)`);
  if (opts.json) writeFileSync(opts.json,JSON.stringify({...report,rows},null,1)+'\n');
}
