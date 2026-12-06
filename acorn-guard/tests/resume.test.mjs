// 3.2.2 (the owner, PT-49: "이어가기 하거나 할때 도토리가 증가하지 않는 버그"). A durable purchase in the middle of a wave (a star: settleBoard) saves
// the wallet it left and the income level that wallet already holds (prepaidIncome), while the wave's checkpoint keeps the income it started at.
// A resume or a retry replays the wave from its start. 3.2.0 took the debt off the wallet at load (most saves loaded at 0 acorns and stood
// still for a minute); 3.2.2 keeps the saved wallet and repays the debt at half rate, so the wallet rises from the first kill, never drops on
// load, and reaches what the run without a reload would hold. Every test here starts from a real purchase made by the bot, never from edited money.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { retryGiftOf, PAD, ADMIN } from '../src/data/constants.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { practiceSim } from '../src/game/practice.js';

const opts={seed:7,manualUpgrade:true,holdIntro:true,nearTowers:true,autoBuild:false};
const json=value=>JSON.parse(JSON.stringify(value));
const DT=1/60;

// The bot plays until it buys a star in the middle of a wave whose saved debt (prepaidIncome - income of the wave checkpoint) is in [min,max].
// Returns the live run at that moment, its save after a JSON round trip, the debt and the wallet the purchase left.
function purchase({seed=7,min=100,max=250}={}) {
  const sim=createSim({...opts,seed}), bot=createBot(sim,{seed,skill:'normal'});
  sim.cmd({type:'autoBuild',on:false});
  for (let i=0;i<30000;i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      if (e.type!=='starRoll' || sim.state.phase!=='wave') continue;
      const cp=sim.save().checkpoints.wave, debt=cp.prepaidIncome-cp.income;
      if (debt>=min && debt<=max) return {sim,debt,wallet:cp.money,save:json(sim.save())};
    }
  }
  throw Error('the bot made no such purchase');
}
const load=save=>createSim({...opts,save:json(save)});
// What a wallet may and may not do while nobody spends: money - income - owed (the income level the wallet stands for) stays where it was.
const level=sim=>sim.state.money-sim.income-sim.owed;
// Step a run without a player: no purchases, no cards. Stops when the stage is cleared, a card is offered, or the wave is lost.
function play(sim,{seconds=400,until=()=>false}={}) {
  const trace=[], K=level(sim);
  let money=sim.state.money, owed=sim.owed;
  for (let i=0;i<seconds*60;i++) {
    if (!['build','countdown','wave'].includes(sim.state.phase) || until(sim)) break;
    sim.step(DT); sim.drainEvents();
    assert.equal(level(sim),K,'no acorn appears or disappears except as income');
    assert.ok(sim.owed<=owed,'the debt only falls'); assert.ok(sim.state.money>=money,'a wallet nobody spends from never falls');
    money=sim.state.money; owed=sim.owed;
    trace.push({money,income:sim.income,owed});
  }
  return trace;
}

test('이어가기 after a real star purchase keeps the wallet the purchase left, and a second load gives the same wallet and debt', () => {
  const {sim,debt,wallet,save}=purchase();
  assert.ok(debt>=100);
  const a=load(save), b=load(save);
  assert.equal(a.state.money,wallet,'the saved wallet loads untouched');
  assert.equal(a.owed,debt);
  assert.equal(b.state.money,a.state.money); assert.equal(b.owed,a.owed); assert.equal(b.income,a.income);
  assert.ok(sim.state.money>=wallet,'and it is the wallet the player saw after buying');
});

test('the wallet rises from the first acorn collected, by the half the debt does not hold back', () => {
  const {debt,save}=purchase({min:150,max:400});
  const sim=load(save);
  let first=null;
  for (let i=0;i<120*60 && sim.owed>0;i++) {
    const before=sim.state.money;
    sim.step(DT); sim.drainEvents();
    if (sim.state.money>before && first===null) first=i*DT;
  }
  assert.notEqual(first,null,'the wallet grew');
  // 3.2.0 stood at 0 for 20-80 s here; the first kill of the replay now pays (3.2.3: the hero's boomerang kills a moment later than his pinecone did: 45.3 s).
  assert.ok(first<50,'first growth at '+first);
  assert.ok(sim.owed<debt);
});

test('every acorn collected during the debt pays all but min(debt, ceil(acorns/2))', () => {
  const {save}=purchase({min:150,max:400});
  const sim=load(save);
  let checked=0;
  for (let i=0;i<150*60 && checked<6;i++) {
    const money=sim.state.money, owed=sim.owed, income=sim.income;
    sim.step(DT); sim.drainEvents();
    const gain=sim.income-income;
    if (!gain || !owed) continue;
    const held=Math.min(owed,Math.ceil(gain/2));
    assert.equal(sim.state.money-money,gain-held);
    assert.equal(sim.owed,owed-held);
    checked++;
  }
  assert.ok(checked>=3,'several acorns were checked');
});

test('past the repayment point the wallet is what the run without a reload holds at the same income', () => {
  const {sim:live,debt,save}=purchase({min:60,max:250});
  // The run that never reloaded keeps going; the reloaded one replays the wave from its start.
  const kept=play(live);
  const replay=load(save), back=play(replay);
  assert.ok(debt>0 && kept.length>0 && back.length>0);
  // The no-reload wallet is exact between its steps: every acorn collected adds itself once and nothing else moves it.
  const walletKept=income=>{
    const row=[...kept].reverse().find(r=>r.income<=income);
    return row ? row.money+income-row.income : undefined;
  };
  const repaid=back.filter(r=>r.owed===0 && walletKept(r.income)!==undefined);
  assert.ok(repaid.length>0,'the debt is repaid within the stage');
  for (const r of repaid) assert.equal(r.money,walletKept(r.income),'income '+r.income);
  // And the whole way up the wallet was never below the saved one.
  assert.ok(back.every(r=>r.money>=save.checkpoints.wave.money));
});

test('a debt larger than a wave carries across waves, and a save in the middle of the repayment loads the same wallet and debt', () => {
  const {save,debt}=purchase({min:500,max:2500});
  const first=load(save);
  play(first,{seconds:60});
  assert.ok(first.owed>0 && first.owed<debt,'part of the debt is repaid');
  const mid=json(first.save()), cp=mid.checkpoints.wave;
  const second=load(mid);
  assert.equal(second.owed,cp.prepaidIncome-cp.income);
  assert.equal(second.state.money,cp.money);
  // The minute of repayment may end on a card offer (3.4.0: the lucky stars draw on every bought star, so the run's rolls moved); the
  // reloaded run takes the first card, as a player would, and plays on.
  const offer=second.state.perks.offer;
  if (offer) assert.equal(second.cmd({type:'pickPerk',offerId:offer.id,index:0}).ok,true);
  assert.ok(play(second).length>0);
});

test('a retry after losing the wave starts at the saved wallet plus the retry gift, and the wallet grows from the first kill', () => {
  const {sim,debt,wallet}=purchase();
  const before=level(sim);
  sim.state.phase='lost'; sim.drainEvents();
  assert.ok(sim.cmd({type:'retry',from:'wave'}).ok);
  const gift=retryGiftOf(sim.state.chapter);
  assert.equal(sim.state.money,wallet+gift,'the wallet the purchase left, plus one retry gift: it does not drop');
  assert.equal(sim.owed,debt,'the debt is the same, and the gift does not pay it');
  assert.equal(level(sim),before+gift);
  const reloaded=load(sim.save());
  assert.equal(reloaded.state.money,sim.state.money);
  assert.equal(reloaded.owed,sim.owed);
  const trace=play(sim);
  assert.ok(trace.length>0 && trace.some(r=>r.money>wallet+gift),'the wallet grows after the retry');
});

test('the admin gift (3.2.1) is kept by a reload and hides nothing: the debt and the half rate are the same', () => {
  const {sim,debt,wallet}=purchase();
  assert.equal(sim.cmd({type:'adminMoney'}).ok,true);
  const loaded=load(sim.save());
  assert.equal(loaded.state.money,wallet+ADMIN.money);
  assert.equal(loaded.owed,debt,'3.2.0 paid the whole debt out of such a wallet and showed no note');
  const trace=play(loaded);
  assert.ok(trace.length>0);
  assert.ok(trace.some(r=>r.owed<debt),'the debt is repaid by collecting, not by the gift');
  assert.ok(trace.some(r=>r.money>wallet+ADMIN.money));
});

test('a second real purchase in the middle of a debt saves the wallet and the remaining debt, and the next load agrees', () => {
  const {save}=purchase({min:150,max:600});
  const sim=load(save), start=sim.owed;
  play(sim,{seconds:200,until:s=>s.owed<start && s.state.phase==='wave'});
  assert.ok(sim.owed>0 && sim.owed<start,'part of the debt is repaid, part is not');
  // The hero stands at a Lv5 tower's pad and buys its next star; the admin gift pays for it so only the debt arithmetic is under test.
  assert.equal(sim.cmd({type:'adminMoney'}).ok,true);
  const t=sim.state.towers.find(t=>t.level>=5);
  assert.ok(t,'a star tower stands');
  const p=sim.state.plots.find(p=>p.id===t.plotId);
  Object.assign(sim.state.hero,{x:p.x+1.5,z:p.z});
  for (let i=0;i<Math.ceil(PAD.dwell/DT)+2;i++) { sim.step(DT); sim.drainEvents(); }
  const debt=sim.owed;
  const bought=sim.cmd({type:'upgrade',plotId:p.id});
  assert.equal(bought.ok,true,JSON.stringify(bought)+' hero pad '+sim.state.hero.padPlotId+' at '+p.id);
  assert.ok(sim.drainEvents().some(e=>e.type==='starRoll'),'a star was bought');
  const K=level(sim);
  assert.equal(sim.save().checkpoints.wave.money,sim.state.money,'the durable purchase saves the wallet it left');
  const next=load(sim.save());
  assert.equal(next.state.money,sim.state.money,'no drop on load');
  assert.equal(level(next),K,'the wallet stands for the same income level as before the reload');
  assert.ok(next.owed>=debt,'the debt now also covers what the replay has to earn again');
  assert.ok(play(next).length>0);
});

test('a malformed income pair is still refused, and a save with nothing owed loads as before', () => {
  const {save}=purchase({min:0,max:1e9});
  const clean=json(save), cp=clean.checkpoints.wave;
  cp.prepaidIncome=cp.income;
  const sim=load(clean);
  assert.equal(sim.owed,0);
  assert.equal(sim.state.money,cp.money);
  for (const bad of [-1,1.5,'7',null]) {
    const broken=json(save);
    for (const key of ['wave','chapter']) if (broken.checkpoints[key]) broken.checkpoints[key].prepaidIncome=bad;
    assert.throws(()=>load(broken),/badSave/,'prepaidIncome '+JSON.stringify(bad));
  }
});

test('a resume or a retry in the middle of a wave says it starts the wave over; an opening and a quiet countdown say nothing', () => {
  const reset=sim=>sim.drainEvents().find(e=>e.type==='reset');
  const {sim,save}=purchase();
  const loaded=load(save), a=reset(loaded);
  assert.equal(a.reason,'load'); assert.equal(a.replay,true,'이어가기 mid-wave replays the wave');
  sim.state.phase='lost'; sim.drainEvents();
  assert.ok(sim.cmd({type:'retry',from:'wave'}).ok);
  const b=reset(sim);
  assert.equal(b.reason,'retry'); assert.equal(b.replay,true);
  // A fresh run, the opening of a stage and a save taken while counting down to the next wave have nothing to replay.
  const fresh=createSim({...opts});
  assert.equal(reset(fresh).replay,undefined);
  assert.equal(reset(load(fresh.save())).replay,undefined,'the opening of the first stage');
  const run=createSim({...opts}), bot=createBot(run,{seed:7,skill:'normal'});
  run.cmd({type:'autoBuild',on:false});
  let quiet=null;
  for (let i=0;i<20000 && !quiet;i++) {
    bot.tick(0.1); run.step(0.1); run.drainEvents();
    const cp=run.save().checkpoints.wave;
    if (run.state.phase==='countdown' && cp.countdownLeft!==undefined && cp.wave.latestIndex>=0) quiet=json(run.save());
  }
  assert.ok(quiet,'a save during a countdown exists');
  assert.equal(reset(load(quiet)).replay,undefined,'a countdown resumes where it was');
});

// 3.4.0 모든 초소를 처음부터 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): a save from before 3.4.0 lists only the families its stages had
// opened (stage 3: five). It loads (no RULES_VERSION bump) and resumes with every family, the way a new run has them from stage 1.
test('a stage 3 save from before 3.4.0 (five families unlocked) resumes with every family and offers every card', () => {
  const save=json(practiceSim(3,{seed:1}).save());
  const old=['sling','cannon','trap','fountain','hive'];
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.unlocked=[...old];
  for (const settings of [{},{practice:true}]) {
    const sim=createSim({...settings,save:json(save)}), s=sim.state;
    assert.equal(s.chapter,3);
    assert.deepEqual(s.unlocked,[...old,...TOWER_ORDER.filter(f=>!old.includes(f))],'the saved order first, then the rest');
    assert.deepEqual([...s.unlocked].sort(),[...TOWER_ORDER].sort());
    const empty=s.plots.find(p=>p.open && !p.towerId);
    assert.ok(sim.buildOptions(empty.id).every(o=>!o.locked),'no card is locked');
  }
  // A save that lists every family already loads as it is.
  const sim=createSim({save:json(practiceSim(3,{seed:1}).save())});
  assert.deepEqual(sim.state.unlocked,[...TOWER_ORDER]);
});
