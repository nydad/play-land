// One chapter on its practice board (the average defence of the chapters before), bot-played with wave
// retries: a quick read of a chapter's difficulty while tuning. The full run is tools/fun-metrics.mjs.
//   node tools/chapter-check.mjs --chapter=3 [--seeds=3] [--from=1] [--skill=normal|good|lazy]
//   node tools/chapter-check.mjs --chapter=2 --seeds=2 --policy=entrance-camp
//   AG_TUNE='{"chapterHpMul":[2.8,5.7,2.5,1.9,1.75]}' overrides TUNING keys for the run.
import { createBot } from '../src/sim/bot.js';
import { practiceSim } from '../src/game/practice.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { DT } from '../src/data/constants.js';
import { createSim } from '../src/sim/index.js';
import { navigator } from '../src/sim/bot-nav.js';
import { levelCost } from '../src/data/towers.js';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const chapter = Number(args.chapter ?? 1), seeds = Number(args.seeds ?? 3), from = Number(args.from ?? 1), skill = args.skill ?? 'normal';
const tune = process.env.AG_TUNE ? JSON.parse(process.env.AG_TUNE) : null;
const data = tune ? { MAP, CHAPTERS, WAVES, TUNING: { ...TUNING, ...tune } } : undefined;
const camping=args.policy==='entrance-camp';
// Isolate the owner's two-tower strategy from the practice board's inherited garrison.
// Enable the fountain in chapter one for this control. Buy both towers from the normal chapter purse.
function campBoard(opening) {
  const save=opening.save(), cp=save.checkpoints.wave;
  cp.towers=[];
  for (const p of cp.plots) Object.assign(p,{towerId:null,paid:0,payCarry:0});
  if (!cp.unlocked.includes('fountain')) cp.unlocked.push('fountain');
  save.checkpoints.chapter=cp;
  return createSim({save,data,practice:true,manualUpgrade:true});
}
function campBot(sim) {
  const s=sim.state, nav=navigator(s), mouth=MAP.burrows[chapter-1];
  const distance=p=>Math.hypot(p.x-mouth.x,p.z-mouth.z);
  const camps=s.plots.filter(p=>p.open && !MAP.plots.find(q=>q.id===p.id).orchard)
    .sort((a,b)=>distance(a)-distance(b)||a.id.localeCompare(b.id)).slice(0,2);
  const orders=camps.map((p,i)=>({p,family:i?'cannon':'fountain',branch:i?'B':'A'}));
  let path=[], decision=0;
  return {tick(dt) {
    if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
    if (s.phase==='perk') { sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}); return; }
    if ((decision-=dt)<=0) {
      decision=.25;
      const jobs=orders.map(o=>({...o,t:s.towers.find(t=>t.plotId===o.p.id)}));
      jobs.sort((a,b)=>(a.t?.level??0)-(b.t?.level??0));
      const job=jobs.find(({t,family})=>t?.traitOffer || s.money>=(t?sim.towerInfo(t.id).due:levelCost(family,1)));
      let goal;
      if (job) {
        const {p,t,family,branch}=job;
        goal={x:p.padX,z:p.padZ};
        if (s.hero.padPlotId===p.id) {
          const offer=t?.traitOffer;
          const cmd=offer?{type:'pickTrait',offerId:offer.offerId,traitId:offer.options[0]}:!t?{type:'build',family}:
            t.level===3 && !t.branch?{type:'branch',branch}:{type:'upgrade'};
          sim.cmd({...cmd,plotId:p.id});
        }
      } else {
        // Pick up drops around the camp. Automatic hero throws and cheer operate normally.
        const coins=s.coins.filter(q=>distance(q)<15 && q.state==='rest');
        goal=coins.sort((a,b)=>b.value-a.value)[0]??{x:camps[0].padX,z:camps[0].padZ};
      }
      path=nav.route(s.hero,goal);
    }
    while (path.length && Math.hypot(path[0].x-s.hero.x,path[0].z-s.hero.z)<.25) path.shift();
    sim.setMove(path.length?path[0].x-s.hero.x:0,path.length?path[0].z-s.hero.z:0);
  }};
}
const rows = [];
for (let seed = from; seed < from + seeds; seed++) {
  const opening=practiceSim(chapter,{seed,manualUpgrade:true,...(data && {data})});
  const sim=camping?campBoard(opening):opening, s=sim.state;
  const bot=camping?campBot(sim):createBot(sim,{skill,seed});
  let losses = 0, peak = 0, damaged = new Set(), ticks = 0, income = 0;
  const times = [], initialLevel = s.hero.level;
  const lostAt = [];
  while (s.phase !== 'chapterClear' && s.phase !== 'victory' && losses < 6 && ticks < 3600 * 60) {
    if (s.phase === 'lost') { losses++; lostAt.push(s.wave.latestIndex + 1); if (losses < 6) sim.cmd({ type: 'retry', from: 'wave' }); continue; }
    const wallet = s.money;
    bot.tick(2 * DT);
    income += Math.max(0, s.money - wallet);
    for (let i = 0; i < 2; i++) {
      const before = s.money, n = s.enemies.length, start = performance.now();
      if (!sim.step(DT)) break;
      const ms = performance.now() - start;
      const population=Math.max(n,s.enemies.length);
      (times[population] ??= []).push(ms);
      peak=Math.max(peak,population);
      income += Math.max(0, s.money - before);
      ticks++;
    }
    for (const e of sim.drainEvents()) if (e.type === 'leak') damaged.add(s.wave.latest);
  }
  const cleared = s.phase === 'chapterClear' || s.phase === 'victory';
  const high = times.slice(Math.ceil(peak * 0.95)).flat().sort((a,b) => a-b);
  rows.push({ seed, cleared, barn: cleared ? Math.round(s.barn.hp / s.barn.maxHp * 100) : 0, losses, minutes: +(ticks*DT/60).toFixed(1), peak,
    tickMs: high[Math.floor(high.length * 0.95)]?.toFixed(3), peakMs: times[peak]?.[0].toFixed(3),
    income: Math.round(income * 60 / (ticks * DT)), levels: s.hero.level - initialLevel,
    damagedWaves: damaged.size, wallet: s.money, lostAt, wave: s.wave.latestIndex + 1,
    camp:camping?s.towers.map(t=>t.plotId+'/'+(t.branchId??t.type)+' Lv'+t.level).join(', '):'' });
}
const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`ch${chapter} ${camping?'entrance-camp':skill}` + (tune ? ' ' + JSON.stringify(tune) : ''));
if (camping) for (const r of rows) console.log('  seed '+r.seed+' camp '+r.camp);
for (const r of rows) console.log(`  seed ${r.seed}: ${r.cleared ? 'clear' : 'FAIL '} barn ${String(r.barn).padStart(3)} losses ${r.losses} min ${r.minutes} peak ${r.peak} tick ms ${r.peakMs} near-peak p95 ${r.tickMs} income/min ${r.income} levels ${r.levels} damaged waves ${r.damagedWaves} wallet ${r.wallet}${r.lostAt.length ? ' lost at wave ' + r.lostAt.join(',') : ''}`);
console.log(`  median barn ${mid(rows.map(r => r.barn))} · losses ${rows.map(r => r.losses).join('/')} · peak ${Math.max(...rows.map(r => r.peak))}`);
if (camping && rows.some(r=>r.cleared && (chapter===1?r.barn>=60:chapter===2 || chapter===4))) {
  console.error('Entrance camp exceeded the chapter clear target.');
  process.exitCode=1;
}
