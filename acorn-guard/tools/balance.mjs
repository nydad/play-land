import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { TUNING } from '../src/data/tuning.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';

const skills=['good','normal','lazy'];
const targetMinutes=[9,11,12,13,15];
const spawnLimits=[[20,52],[30,71.5],[30,71.5],[30,71.5],[40,91]];
const outDir=new URL('./out/',import.meta.url);
const tuningFile=new URL('../src/data/tuning.js',import.meta.url);
const mean=a=>a.length?a.reduce((v,x)=>v+x,0)/a.length:0;
const f=(n,k=1)=>Number(n.toFixed(k));
function parse(argv) {
  const o={skill:'all',seeds:3,difficulty:'normal',start:1,end:5,quiet:false,tune:false};
  for (const arg of argv) {
    if (arg==='--quiet' || arg==='--tune') { o[arg.slice(2)]=true; continue; }
    const m=/^--(skill|seeds|difficulty|chapters)=(.+)$/.exec(arg);
    if (!m) throw Error('Unknown option '+arg);
    const [,key,value]=m;
    if (key==='chapters') {
      const range=/^([1-5])(?:-([1-5]))?$/.exec(value);
      if (!range) throw Error('Use --chapters=1-5 or a single chapter');
      o.start=Number(range[1]); o.end=Number(range[2]??range[1]);
    } else o[key]=key==='seeds'?Number(value):value;
  }
  if (!['all',...skills].includes(o.skill) || !['normal','easy','hard'].includes(o.difficulty) ||
      !Number.isSafeInteger(o.seeds) || o.seeds<1 || o.start>o.end) throw Error('Invalid balance options');
  return o;
}
function snapshot(sim) {
  const s=sim.state, levels=[0,0,0,0,0];
  let dps=0;
  for (const t of s.towers) { levels[t.level-1]++; dps+=sim.towerInfo(t.id).dps; }
  return {hp:s.barn.hp,money:s.money,towers:s.towers.length,levels,dps:f(dps),hero:s.hero.level};
}
function play({seed,skill,difficulty,start,end,tuning,probe=false}) {
  const sim=createSim({seed,difficulty,practice:true,data:{TUNING:tuning}});
  const bot=createBot(sim,{skill,seed}), s=sim.state;
  const waves=[], chapters=[], retriesByWave=new Map(), active=new Map(), origin=new Map();
  const routes=new Map(), recentBites=[], failures=[];
  let seconds=0, chStart=0, losses=0, firstLevel=null, latest=0, chapterRetries=0, firstSelected=0;
  let selectedLosses=0, ticks=0, levelStart=1, lastCollected=0;
  let bossWave=0, bossFailures=0, chapterLeaks=0, bossLeaks=0;
  function close(row,result) {
    if (!row) return;
    row.seconds=f(seconds-row.start,2); row.result=result;
    Object.assign(row,snapshot(sim)); active.delete(row.wave);
  }
  // All entities keep their source wave through overlap, including transformations and summons.
  // Coin income has no source identifier in the API and is booked to the latest live wave.
  function events(batch) {
    const live=new Map();
    let picked=0;
    if (batch.some(e=>e.type==='spawn')) for (const e of s.enemies) live.set(e.id,e);
    let summoned=null;
    for (const e of batch) {
      if (e.type==='chapterStart') {
        routes.clear(); recentBites.length=0;
        chStart=seconds; chapterRetries=chapterLeaks=bossWave=bossFailures=bossLeaks=0;
        if (e.chapter===start) { firstSelected=seconds; levelStart=s.hero.level; }
      }
      if (e.type==='waveStart') {
        latest=e.globalIndex;
        if (e.boss) bossWave=latest;
        const row={wave:latest,ch:s.chapter,attempt:(retriesByWave.get(latest)??0)+1,start:seconds,kills:0,leaks:0,collected:0,auto:0,stolen:0};
        active.set(latest,row); waves.push(row);
      }
      if (e.type==='bossAbility') summoned=e.ability==='summon'?origin.get(e.id):null;
      if (e.type==='spawn') {
        const enemy=live.get(e.id);
        origin.set(e.id,enemy?.wave??summoned??latest);
        if (enemy) routes.set(e.id,enemy.pathId);
      }
      if (e.type==='transform') for (const id of e.toIds) origin.set(id,origin.get(e.fromId)??latest);
      if (['kill','leak','bossLeak'].includes(e.type)) {
        const row=active.get(origin.get(e.id)??latest);
        if (row) row[e.type==='kill'?'kills':'leaks']++;
        if (e.type==='leak' || e.type==='bossLeak') chapterLeaks++;
        if (e.type==='bossLeak') bossLeaks++;
        if (e.type==='leak') recentBites.push({time:seconds,group:(routes.get(e.id)??'?')+'/'+e.enemy,bite:e.bite});
      }
      if (e.type==='lost') {
        const damage={};
        for (const b of recentBites) if (b.time>=seconds-90) damage[b.group]=(damage[b.group]??0)+b.bite;
        failures.push({wave:e.globalIndex,reason:e.reason,last90sBarnDamage:damage});
      }
      const row=active.get(latest) ?? waves.at(-1);
      if (row) {
        if (e.type==='coinPick') { row.collected+=e.value; picked+=e.value; }
        if (e.type==='coinAuto') row.auto+=e.value;
        if (e.type==='coinSteal') row.stolen+=e.value;
      }
      if (e.type==='levelUp' && firstLevel===null) firstLevel=latest;
      if (e.type==='waveClear') close(active.get(e.globalIndex),'clear');
    }
    // A chapter vacuum is an immediate full-value collection outside of combat.
    const cleared=batch.some(e=>e.type==='chapterClear'||e.type==='victory');
    if (cleared) {
      if (waves.length) waves.at(-1).collected+=s.stats.collected-lastCollected-picked;
      endChapter('clear');
    }
    lastCollected=s.stats.collected;
  }
  function endChapter(result) {
    chapters.push({chapter:s.chapter,result,seconds:f(seconds-chStart,2),retries:chapterRetries,
      leaks:chapterLeaks,bossFirst:result==='clear' && !!bossWave && !bossFailures,bossLeaks,...snapshot(sim)});
  }
  events(sim.drainEvents());
  while (true) {
    if (chapters.at(-1)?.chapter===end) break;
    if (s.phase==='lost') {
      losses++; if (s.chapter>=start) selectedLosses++;
      if (bossWave && latest===bossWave) bossFailures++;
      for (const row of active.values()) close(row,row.wave===latest?'lost':'interrupted');
      const n=retriesByWave.get(latest)??0;
      if (n>=5) { endChapter('gave-up'); break; }
      chapterRetries++; retriesByWave.set(latest,n+1);
      const result=sim.cmd({type:'retry',from:'wave'});
      if (!result.ok) throw Error('Wave checkpoint retry failed: '+result.reason);
      origin.clear(); routes.clear(); recentBites.length=0; latest=0; events(sim.drainEvents());
    }
    if (s.phase==='chapterClear') origin.clear();
    bot.tick(0.1);
    events(sim.drainEvents());
    // Six fixed ticks retain the browser movement cadence. Drain at wave boundaries
    // within the batch so timestamps and final wallet snapshots include the exact tick.
    for (let i=0;i<6;i++) {
      const n=sim.step(1/60);
      ticks+=n; seconds=ticks/60;
      const batch=sim.drainEvents();
      if (batch.length) events(batch);
      if (!n || ['lost','perk','victory','chapterClear'].includes(s.phase)) break;
    }
    if (seconds>30000) throw Error('Exceeded 500 simulated minutes');
  }
  const relevant=chapters.filter(c=>c.chapter>=start);
  const finished=relevant.at(-1)?.chapter===end && relevant.at(-1)?.result==='clear';
  const selectedWaves=waves.filter(w=>w.ch>=start);
  return {seed,skill,chapters:relevant,waves:probe?[]:selectedWaves,seconds:relevant.length?f(seconds-firstSelected,2):0,
    simSeconds:seconds,losses:selectedLosses,warmupLosses:losses-selectedLosses,stoppedAt:s.chapter,finished,level:s.hero.level,
    ups:s.hero.level-levelStart,firstLevel,failures,perks:s.stats.picks,leaks:selectedWaves.reduce((n,w)=>n+w.leaks,0),
    xpEarned:Array.from({length:s.hero.level-1},(_,i)=>Math.round(tuning.xpBase*tuning.xpGrowth**i)).reduce((a,b)=>a+b,0)+s.hero.xp};
}

async function pool(jobs) {
  const out=new Array(jobs.length);
  let index=0;
  async function lane() {
    const worker=new Worker(new URL(import.meta.url),{workerData:'balance'});
    try {
      while (index<jobs.length) {
        const k=index++;
        out[k]=await new Promise((resolve,reject)=>{
          function done() { worker.off('error',fail); worker.off('exit',exit); worker.off('message',ok); }
          function ok(v) { done(); resolve(v); }
          function fail(e) { done(); reject(e); }
          function exit(n) { fail(Error('Worker exited '+n)); }
          worker.once('message',ok); worker.once('error',fail); worker.once('exit',exit);
          worker.postMessage(jobs[k]);
        });
      }
    } finally { await worker.terminate(); }
  }
  await Promise.all(Array.from({length:Math.min(2,jobs.length)},lane));
  return out;
}
let simulated=0;
async function sample(o,tuning,selected,end=o.end,probe=false) {
  const jobs=selected.flatMap(skill=>Array.from({length:o.seeds},(_,i)=>({ ...o,end,seed:i+1,skill,tuning,probe })));
  const runs=await pool(jobs);
  simulated+=runs.reduce((n,r)=>n+r.simSeconds,0);
  return runs;
}
function chapterMetrics(runs,skill,ch) {
  const group=runs.filter(r=>r.skill===skill);
  const rows=group.flatMap(r=>r.chapters.filter(c=>c.chapter===ch));
  const wins=rows.filter(c=>c.result==='clear');
  return {n:group.length,clears:wins.length,clean:wins.filter(c=>!c.retries).length,
    bosses:wins.filter(c=>c.bossFirst).length,bossLeaks:rows.reduce((n,c)=>n+c.bossLeaks,0),
    hp:wins.length?mean(wins.map(c=>c.hp)):null,leaks:mean(rows.map(c=>c.leaks)),
    wallet:mean(wins.map(c=>c.money)),towers:mean(wins.map(c=>c.towers)),
    minutes:wins.length?mean(wins.map(c=>c.seconds/60)):null,
    retries:mean(rows.map(c=>c.retries)),perfect:wins.filter(c=>!c.leaks).length};
}
function checks(o,runs) {
  const misses=[];
  const full=o.start===1 && o.end===5;
  for (const r of runs) {
    const tag=r.skill+'/'+r.seed;
    if (!r.finished) misses.push(tag+' stopped in chapter '+r.stoppedAt);
    if (o.start===1 && r.firstLevel!==1) misses.push(tag+' first level-up wave '+r.firstLevel);
    if (r.skill==='normal' && full) {
      if (!r.finished || r.seconds/60<55 || r.seconds/60>65) misses.push(tag+' '+f(r.seconds/60)+' min (target 55–65, completed)');
      if (!r.finished || Math.abs(r.ups-24)>2) misses.push(tag+' '+r.ups+' level-ups (target 24±2, completed)');
    }
    if (r.skill==='good' && r.losses>1) misses.push(tag+' '+r.losses+' losses (budget 1)');
    if (r.skill==='good' && full && r.finished) {
      const peer=runs.find(n=>n.skill==='normal' && n.seed===r.seed && n.finished);
      if (peer && r.seconds>=peer.seconds) misses.push(tag+' did not finish faster than normal');
    }
    if (r.skill==='lazy' && full && (r.losses<1 || r.losses>4)) misses.push(tag+' '+r.losses+' losses (target 1–4)');
    if (r.skill==='lazy') for (const c of r.chapters) {
      if (c.bossLeaks>1) misses.push(tag+' ch'+c.chapter+' boss reached the barn '+c.bossLeaks+' times (budget 1)');
    }
  }
  for (let ch=o.start;ch<=o.end;ch++) {
    const m=chapterMetrics(runs,'normal',ch);
    if (!m.n) continue;
    if (m.clean*3<m.n*2) misses.push('normal ch'+ch+' first try '+m.clean+'/'+m.n+' (target ≥2/3)');
    if (m.bosses*3<m.n*2) misses.push('normal ch'+ch+' boss wave first try '+m.bosses+'/'+m.n+' (target ≥2/3)');
    if (m.hp===null || m.hp<40 || m.hp>85) misses.push('normal ch'+ch+' mean clear HP '+(m.hp===null?'n/a':f(m.hp))+' (target 40–85)');
    if (m.perfect) misses.push('normal ch'+ch+' '+m.perfect+'/'+m.n+' seed(s) had no leaks');
  }
  return misses;
}
const waveKeys=['seconds','leaks','hp','money','towers','dps','hero','kills','collected','auto','stolen'];
function rowText(rows) {
  const vals=waveKeys.map(k=>f(mean(rows.map(r=>r[k]))));
  vals.splice(5,0,Array.from({length:5},(_,i)=>f(mean(rows.map(r=>r.levels[i])))).join('/'));
  return vals.join(',');
}
function report(o,runs) {
  console.log('Normal-difficulty targets use completed campaign time including retries, and HP averaged across clears.');
  console.log('Sim edit: startWave multiplies group intervals by TUNING.intervalMul[chapter-1] (default 1). Delays and boss counts retain their authored values.');
  console.log('TUNING '+JSON.stringify(TUNING));
  console.log('Spawn windows by chapter (min..max seconds): '+WAVES.map((_,i)=>{
    const windows=spawnWindows(i,TUNING.countMul[i],TUNING.intervalMul?.[i]??1);
    return f(Math.min(...windows))+'..'+f(Math.max(...windows));
  }).join(' | '));
  console.log('Scheduled animals by chapter (authored → tuned, before summons and event toads): '+WAVES.map((waves,i)=>{
    const groups=waves.flatMap(w=>w.groups);
    const raw=groups.reduce((n,g)=>n+g.count,0);
    const tuned=groups.reduce((n,g)=>n+(ENEMIES[g.enemy].boss?g.count:Math.max(1,Math.round(g.count*TUNING.countMul[i]))),0);
    return raw+' → '+tuned;
  }).join(' | '));
  for (const skill of new Set(runs.map(r=>r.skill))) {
    const group=runs.filter(r=>r.skill===skill);
    const finished=group.filter(r=>r.finished);
    console.log('MEAN '+skill+' n='+group.length+' cleared='+finished.length+' completed minutes='+
      (finished.length?f(mean(finished.map(r=>r.seconds/60)),2):'n/a')+' losses='+f(mean(group.map(r=>r.losses)))+
      ' level-ups='+ (finished.length?f(mean(finished.map(r=>r.ups))):'n/a'));
    for (let n=o.start;n<=o.end;n++) {
      const m=chapterMetrics(runs,skill,n);
      console.log('  ch'+n+' cleared='+m.clears+'/'+m.n+' firstTry='+m.clean+'/'+m.n+' bossFirst='+m.bosses+'/'+m.n+
        ' min='+(m.minutes===null?'n/a':f(m.minutes,2))+' target~'+targetMinutes[n-1]+' retries='+f(m.retries)+
        ' hp='+(m.hp===null?'n/a':f(m.hp))+' leaks='+f(m.leaks)+
        ' wallet='+(m.clears?f(m.wallet,0):'n/a')+' towers='+(m.clears?f(m.towers):'n/a'));
    }
  }
  const misses=checks(o,runs);
  for (const miss of misses) console.log('CHECKS MISSED '+miss);
  if (!misses.length) console.log('CHECKS PASSED');
  for (const r of runs) {
    console.log('RUN '+r.skill+'/'+r.seed+' '+(r.finished?'cleared':'gave-up')+' '+f(r.seconds/60,2)+' min losses='+r.losses+
      ' warmupLosses='+r.warmupLosses+' level-ups='+r.ups+' firstUp='+r.firstLevel+' perks='+r.perks.join(','));
    console.log('Chapters (chapter result minutes retries hp): '+r.chapters.map(c=>[c.chapter,c.result,f(c.seconds/60,2),c.retries,c.hp].join('/')).join(' '));
    if (r.failures.length) console.log('Losses (wave, reason, last 90 seconds of barn damage): '+JSON.stringify(r.failures));
  }
  if (o.quiet) return;
  console.log('Wave rows: wave.attempt outcome seconds,leaks,hp,wallet,towers,L1/L2/L3/L4/L5,DPS,hero,kills,picked,auto,stolen');
  for (const r of runs) {
    console.log('WAVES '+r.skill+'/'+r.seed);
    for (const w of r.waves) console.log(w.wave+'.'+w.attempt+' '+w.result+' '+rowText([w]));
  }
  for (const skill of new Set(runs.map(r=>r.skill))) {
    const waves=runs.filter(r=>r.skill===skill).flatMap(r=>r.waves);
    console.log('WAVE MEANS '+skill+' (all attempts)');
    for (const n of new Set(waves.map(w=>w.wave))) {
      const items=waves.filter(w=>w.wave===n);
      console.log('  w'+n+' n='+items.length+' '+rowText(items));
    }
  }
}

function growthFor(total,base) {
  // Aim halfway between reaching levels 25 and 26, allowing for integer XP costs.
  let lo=1,hi=2;
  for (let i=0;i<32;i++) {
    const g=(lo+hi)/2;
    let cost=0;
    for (let j=0;j<24;j++) cost+=Math.round(base*g**j);
    cost+=0.5*Math.round(base*g**24);
    if (cost>total) hi=g; else lo=g;
  }
  return f((lo+hi)/2,5);
}
function spawnWindows(i,count,interval) {
  return WAVES[i].map(w=>Math.max(...w.groups.map(g=>{
    const n=ENEMIES[g.enemy].boss?g.count:Math.max(1,Math.round(g.count*count));
    return g.delay+(n-1)*g.interval*interval;
  })));
}
function pace(i,count,offset=0) {
  // Solve for chapter spawn time after budgeting for countdowns, setup and boss travel.
  const [min,max]=spawnLimits[i], waves=WAVES[i];
  const budget=60*targetMinutes[i]-waves.length*8.5-[20,36,33,43,38][i]+offset;
  let best=null,delta=Infinity;
  for (let n=60;n<=120;n++) {
    const interval=n/100, windows=spawnWindows(i,count,interval);
    if (windows.some(v=>v<min-1e-8 || v>max+1e-8)) continue;
    const error=Math.abs(windows.reduce((a,b)=>a+b,0)-budget);
    if (error<delta) { best=interval; delta=error; }
  }
  return best;
}
const knobs=['countMul','intervalMul','coinMul','chapterHpMul','bossHpMul'];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const outside=(x,low,high)=>Math.max(0,low-x,x-high);
function candidate(i,count,hp,boss,offset=0,coin=clamp((i===4?0.7:1)/count,0.6,1)) {
  const interval=pace(i,count,offset);
  return interval===null?null:[count,interval,f(coin,2),f(clamp(hp,0.6,2.5),2),f(clamp(boss,0.5,3),2)];
}
function scoreProbe(runs,ch,params) {
  const i=ch-1, m=chapterMetrics(runs,'normal',ch), g=chapterMetrics(runs,'good',ch);
  const lazy=runs.filter(r=>r.skill==='lazy'), good=runs.filter(r=>r.skill==='good');
  const hp=m.hp??0;
  let score=1000*runs.filter(r=>!r.finished).length + 350*Math.max(0,2-m.clean) +
    300*Math.max(0,2-m.bosses) + 180*good.reduce((n,r)=>n+Math.max(0,r.losses-1),0);
  for (const r of lazy) score+=100*Math.max(0,r.losses-4)+(ch===5 && !r.losses?32:0)+
    35*Math.max(0,(r.chapters.at(-1)?.bossLeaks??0)-1);
  score+=3*outside(hp,40,85)+0.18*Math.abs(hp-65)+7*m.perfect;
  score+=4*Math.abs((m.minutes??0)-targetMinutes[i])+1.5*(3-m.clean)+0.8*(3-g.clean);
  for (const r of runs.filter(r=>r.skill==='normal')) {
    if (r.firstLevel!==1) score+=50;
    if (ch===5) score+=25*outside(r.seconds/60,55,65)+15*outside(r.ups,22,26);
  }
  // Prefer denser crowds and lighter individual targets at otherwise equal outcomes.
  return score-params[0]+0.7*params[3];
}
async function atomicWrite(file,content) {
  const temp=new URL(file.href+'.tmp');
  await writeFile(temp,content,'utf8'); await rename(temp,file);
}
async function tuneKey() {
  const hash=createHash('sha256').update('normal story / seeds 1-3 / probe v2');
  for (const path of ['../src/sim/','../src/data/']) {
    const dir=new URL(path,import.meta.url);
    for (const name of (await readdir(dir)).sort()) {
      if (name.endsWith('.js') && name!=='tuning.js') hash.update(await readFile(new URL(name,dir)));
    }
  }
  const program=await readFile(new URL(import.meta.url),'utf8');
  return hash.update(program.slice(program.indexOf('function snapshot('),program.indexOf('async function pool('))).digest('hex');
}
function prefixKey(tuning,ch) {
  // Future chapters have no effect on earlier combat, purchases or bot inputs.
  return JSON.stringify([tuning.xpBase,tuning.xpGrowth,tuning.ultCost,...knobs.map(k=>tuning[k].slice(0,ch))]);
}
function acceptable(entry,ch) {
  const m=chapterMetrics(entry.runs,'normal',ch);
  return m.hp>=40 && m.hp<=85 && !m.perfect && m.clean>=2 && m.bosses>=2 &&
    entry.runs.every(r=>r.finished && r.firstLevel===1 &&
      (r.skill!=='good' || r.losses<=1) &&
      (r.skill!=='lazy' || r.losses<=4 && (ch<5 || r.losses>=1) && r.chapters.at(-1).bossLeaks<=1) &&
      (r.skill!=='normal' || ch<5 || r.seconds>=3300 && r.seconds<=3900 && Math.abs(r.ups-24)<=2));
}
async function tune(o) {
  if (o.difficulty!=='normal') throw Error('--tune calibrates normal difficulty');
  const tuning=structuredClone(TUNING), key=await tuneKey();
  const path=new URL('balance-progress.json',outDir);
  await mkdir(outDir,{recursive:true});
  let log={key,seeds:[1,2,3],probes:[],chosen:[]};
  try {
    const saved=JSON.parse(await readFile(path,'utf8'));
    if (saved.key===key) log=saved;
  } catch (err) { if (err.code!=='ENOENT') throw err; }
  const cache=new Map(log.probes.map(p=>[prefixKey(JSON.parse(p.prefix),p.ch),p]));
  const save=()=>atomicWrite(path,JSON.stringify(log,null,2)+'\n');
  // Set the global curve before the first probe. A late XP change invalidates all earlier economies.
  const coarse=[[2.2,2.6],[1.6,2.2],[1.55,2.25],[1.45,2.2],[1,1.12]];
  if (o.start===1 && o.end===5) {
    tuning.xpBase=12;
    const xp=WAVES.reduce((total,waves,i)=>total+waves.flatMap(w=>w.groups).reduce((n,g)=>{
      const expectedCount=[2.4,1.9,1.9,1.825,1.125][i];
      const count=ENEMIES[g.enemy].boss?g.count:Math.max(1,Math.round(g.count*expectedCount));
      return n+count*(ENEMIES[g.enemy].xp+(g.enemy==='caterpillar'?2*ENEMIES.butterfly.xp:0));
    },0),0);
    tuning.xpGrowth=growthFor(xp,tuning.xpBase);
  }
  const firstBoss=[1.4,0.85,0.8,0.85,0.7], highHp=[2.5,2.5,2.5,1.85,0.76], lowHp=[1,1,1.15,0.85,0.62];
  console.log('Three seeds per skill; campaign prefix played from wave 1. ch # count interval coin hp boss | good/normal/lazy first-try | normal HP min | losses by skill and seed');
  for (let i=o.start-1;i<o.end;i++) {
    const ch=i+1, candidates=new Map();
    function assign(params) { knobs.forEach((k,j)=>{tuning[k][i]=params[j];}); }
    async function probe(params) {
      if (!params || candidates.has(params.join('/')) || candidates.size>=24) return;
      const windows=spawnWindows(i,params[0],params[1]);
      if (windows.some(v=>v<spawnLimits[i][0]-1e-8 || v>spawnLimits[i][1]+1e-8)) return;
      assign(params);
      const key=prefixKey(tuning,ch);
      let entry=cache.get(key);
      if (!entry) {
        const runs=await sample({...o,start:1,seeds:3},tuning,skills,ch,true);
        entry={ch,params,prefix:JSON.stringify(tuning),score:scoreProbe(runs,ch,params),
          runs:runs.map(({waves,perks,...summary})=>summary)};
        log.probes.push(entry); cache.set(key,entry); await save();
      }
      entry.score=scoreProbe(entry.runs,ch,params);
      candidates.set(params.join('/'),entry);
      const stats=skills.map(skill=>chapterMetrics(entry.runs,skill,ch)), m=stats[1];
      const losses=skills.map(skill=>entry.runs.filter(r=>r.skill===skill).map(r=>r.losses).join(','));
      console.log(ch+' '+candidates.size+' '+params.join(' ')+' | '+stats.map(s=>s.clean+'/3').join(' ')+' | '+
        (m.hp===null?'—':f(m.hp))+' '+(m.minutes===null?'—':f(m.minutes,2))+' | '+losses.join(' / ')+' | score '+f(entry.score));
    }
    const best=()=>[...candidates.values()].sort((a,b)=>
      Number(acceptable(b,ch))-Number(acceptable(a,ch)) || a.score-b.score)[0];
    // Count and the compatible spawn interval first; then bracket ordinary HP.
    for (const count of coarse[i]) await probe(candidate(i,count,lowHp[i],firstBoss[i]));
    for (const count of coarse[i]) await probe(candidate(i,count,highHp[i],firstBoss[i]));
    if (i<2) {
      await probe(candidate(i,coarse[i][1],highHp[i],firstBoss[i],-240));
      const mid=f(mean(coarse[i]),2);
      await probe(candidate(i,mid,highHp[i],firstBoss[i],-55));
      await probe(candidate(i,mid,highHp[i],firstBoss[i],-100,0.65));
    }
    for (let round=0; round<2; round++) {
      const lead=best(), [count,,coin,hp,boss]=lead.params;
      const m=chapterMetrics(lead.runs,'normal',ch);
      const hpDirection=(m.hp??0)>85?1:(m.hp??0)<40?-1:0;
      const step=(highHp[i]-lowHp[i])/(2+round*2);
      // One midpoint on each side of a discontinuous win/loss boundary is more
      // informative than a binary search for a particular ending HP.
      await probe(candidate(i,count,hp+(hpDirection||-1)*step,boss,0,coin));
      const middle=f(mean(coarse[i]),2);
      await probe(candidate(i,middle,hp+(hpDirection||1)*step/2,boss));
      const failedBoss=lead.runs.some(r=>r.chapters.find(c=>c.chapter===ch)?.bossLeaks);
      const bossTarget=failedBoss?boss*(round?0.67:0.8):boss*(round?1.55:1.25);
      await probe(candidate(i,count,hp,bossTarget,0,coin));
      if (m.clean>=2 && !m.perfect && m.hp>=40 && m.hp<=85 && lead.runs.every(r=>r.finished) &&
          (ch<5 || lead.runs.every(r=>r.skill!=='lazy' || (r.losses>=1 && r.losses<=4)))) break;
      // Trade spawn density against travel time while staying inside every wave's envelope.
      await probe(candidate(i,count,hp,boss,Math.round(60*(targetMinutes[i]-(m.minutes??targetMinutes[i]))),coin));
    }
    // Search each count band separately when the highest-scoring joint probe
    // remains too easy. Reducing the HP of an unwinnable dense wave can restore
    // a lazy clear while still allowing a few normal leaks.
    const pivot=best(), [count,interval,coin,hp,boss]=pivot.params;
    const neighbors=[
      [count,interval,f(clamp(coin+0.06,0.6,1.2),2),hp,boss],
      [count,f(clamp(interval-0.02,0.6,1.2),2),coin,hp,boss],
      candidate(i,f(clamp(count-0.1,1,2.6),2),hp,boss,0,coin),
      candidate(i,coarse[i][0],lowHp[i]+0.66*(highHp[i]-lowHp[i]),firstBoss[i]),
      candidate(i,coarse[i][1],lowHp[i]+0.34*(highHp[i]-lowHp[i]),firstBoss[i]),
      [count,interval,f(clamp(coin+0.12,0.6,1.2),2),hp,boss],
      candidate(i,coarse[i][0],lowHp[i]+0.8*(highHp[i]-lowHp[i]),firstBoss[i],-25,0.72),
      candidate(i,coarse[i][1],highHp[i],firstBoss[i],-20,0.7),
    ];
    for (const params of neighbors) {
      if (acceptable(best(),ch)) break;
      await probe(params);
    }
    const edge=best();
    if (!acceptable(edge,ch)) {
      const [crowd,gap,payout,health,bossHealth]=edge.params;
      const normal=chapterMetrics(edge.runs,'normal',ch);
      const direction=normal.hp>85?1:-1;
      const vary=(key,value)=>edge.params.map((v,k)=>k===key?value:v);
      const fine=[
        vary(1,f(clamp(gap-direction*0.01,0.6,1.2),2)),
        vary(3,f(clamp(health+direction*0.1,0.6,2.5),2)),
        vary(1,f(clamp(gap+direction*0.01,0.6,1.2),2)),
        vary(2,f(clamp(payout+0.03,0.6,1.2),2)),
        candidate(i,f(clamp(crowd-0.05,1,2.6),2),health,bossHealth,0,payout),
        vary(4,f(clamp(bossHealth*0.8,0.5,3),2)),
      ];
      for (const params of fine) {
        if (acceptable(best(),ch)) break;
        await probe(params);
      }
    }
    const winner=best();
    if (!winner) throw Error('No legal spawn window for chapter '+ch);
    assign(winner.params); log.chosen[i]={ch,params:winner.params,score:winner.score};
    await save();
    console.log('SELECT ch'+ch+' '+knobs.map((k,j)=>k+'='+winner.params[j]).join(' '));
    if (ch===o.end) {
      const normal=winner.runs.filter(r=>r.skill==='normal' && r.finished);
      const headline=normal.length+' of 3 normal bots cleared through chapter '+ch+
        (normal.length?', mean '+f(mean(normal.map(r=>r.seconds/60)),2)+' min and '+f(mean(normal.map(r=>r.ups)))+' level-ups':'');
      const stamp=new Date().toISOString().slice(0,10);
      const lines=['// '+stamp+' | Three seeds per skill, sequential coarse/refined chapter probes.',
        '// '+headline+'. Full acceptance and missed targets: tools/out/balance-report-2.txt.',
        'export const TUNING = {',...knobs.map(k=>'  '+k+': ['+tuning[k].join(', ')+'],'),
        '  xpBase: '+tuning.xpBase+', xpGrowth: '+tuning.xpGrowth+', ultCost: '+tuning.ultCost+',','};',''];
      await atomicWrite(tuningFile,lines.join('\n'));
    }
  }
}
export async function runBalance(argv) {
  const o=parse(argv), now=performance.now();
  simulated=0;
  if (o.tune) await tune(o);
  else report(o,await sample(o,TUNING,o.skill==='all'?skills:[o.skill]));
  const real=(performance.now()-now)/1000;
  console.log('Speed '+f(simulated/real)+' simulated seconds/real second ('+f(simulated)+' sim s / '+f(real,2)+' real s, ≤2 workers)');
}
if (isMainThread && process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await runBalance(process.argv.slice(2));
} else if (!isMainThread && workerData==='balance') {
  parentPort.on('message',job=>parentPort.postMessage(play(job)));
}
