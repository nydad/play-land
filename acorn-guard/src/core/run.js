import { createPath, samplePath, roundDiv } from './board.js';
import { waveDefinition, nextHpScaleQ, judgementAnnouncement } from '../content/waves.js';
import { waveStreams, uniform } from './rng.js';
import { activeFamilies, byFamily, claimOffer, createMachine, giveCard, resetMachine } from './machine.js';

const plusOne=v=>String(BigInt(v)+1n);

export function initialRun(rules,contentHash,seed,id) {
  return {run:{id,seed,rulesetId:rules.id,contentHash,mode:'story',epoch:0,revision:0,seq:0,pulse:0,
    combatTick:0,nextId:1,retries:0,speed:1},phase:null,rng:null,path:createPath(rules.path),
    machine:createMachine(rules),hand:[],seeds:byFamily(rules,'0'),towers:[],wave:null,enemies:[],projectiles:[],effects:[],
    hero:{logReadyAt:0,rallyReadyAt:0,rallyUntil:0},barn:{acorns:rules.machine.barnAcorns,maxAcorns:rules.machine.barnAcorns},
    wallet:{acorns:rules.machine.startingWallet},interest:{lastWave:0,lastBasis:'0',lastPaid:0},
    progress:{cleared:0,kills:'0',leaks:'0',judgements:[],bosses:[],receiptIds:[]},endless:{unlocked:false,cleared:0}};
}

export function changePhase(s,to,ctx) {
  const from=s.phase;
  s.phase=to;
  ctx.emit('phaseChanged',{from,to,wave:s.wave.number});
}

export function wavePreview(number,rules) {
  const def=waveDefinition(number,rules);
  if (!def) return null;
  const act=1+Math.floor((number-1)/rules.endless.wavesPerAct);
  const groups=def.groups.map(({type,count})=>{
    const enemy=rules.enemies[type],tier=enemy.boss?0:Math.min(rules.tiers.length-1,Math.max(0,act-enemy.debutAct));
    return {type,count,tier,tierTrait:rules.tiers[tier].trait,traits:enemy.traits,ability:enemy.ability,boss:enemy.boss};
  });
  return {number,groups,bossType:def.bossType,judgement:def.judgement};
}

export function waveSchedule(def,rules,spawn) {
  const number=def.number;
  const schedule=def.groups.flatMap((g,group)=>Array.from({length:g.count},(_,index)=>({
    at:g.firstTick+index*g.gapTicks,group,index,type:g.type,elite:false,marked:false,origin:'scheduled',u:null
  }))).sort((a,b)=>a.at-b.at || a.group-b.group || a.index-b.index);
  const elite=rules.combat.elite;
  if (number>=elite.firstWave) {
    const eligible=schedule.filter(row=>!rules.enemies[row.type].boss && !elite.excludedTypes.includes(row.type));
    if (eligible.length) eligible[uniform(spawn,eligible.length)].elite=true;
  }
  if (def.judgement) {
    const {markedTotal}=def.judgement;
    for (const row of schedule.filter(row=>!rules.enemies[row.type].boss).slice(0,markedTotal)) row.marked=true;
  }
  return schedule;
}

export function prepareWave(s,number,ctx) {
  const {rules}=ctx,def=waveDefinition(number,rules),cfg=rules.endless;
  const hpScaleQ=s.wave?nextHpScaleQ(s.wave.hpScaleQ,cfg):String(cfg.hpBaseQ);
  s.rng=waveStreams(s.run.seed,number);
  const schedule=waveSchedule(def,rules,s.rng.spawn);
  const judgement=structuredClone(def.judgement);
  s.wave={number,act:1+Math.floor((number-1)/cfg.wavesPerAct),inAct:1+(number-1)%cfg.wavesPerAct,tick:0,hpScaleQ,
    schedule,cursor:0,pendingChildren:[],judgement,bossType:def.bossType,kills:'0',leaks:0};
  resetMachine(s.machine);
  changePhase(s,'prep',ctx);
  const {act,inAct,bossType}=s.wave;
  ctx.emit('wavePrepared',{wave:number,act,inAct,preview:wavePreview(number,rules),bossType,judgement});
  const forecast=judgementAnnouncement(number,cfg.judgement);
  if (forecast) ctx.emit('judgementAnnounced',forecast);
}

export function projectedInterest(acorns,rules) {
  const n=BigInt(acorns)/BigInt(rules.machine.interestUnit),cap=BigInt(rules.machine.interestCap);
  return Number(n>cap?cap:n);
}

export function onTrialMark(s,e,result,ctx) {
  const trial=s.wave.judgement;
  if (!trial || e.trialState!=='open') return;
  e.trialState=result;
  trial[result]++;
  ctx.emit('judgementProgress',{wave:trial.wave,id:e.id,stopped:trial.stopped,missed:trial.missed,goal:trial.goal});
}

export function onKilled(s,e,sourceId,ctx) {
  const {rules}=ctx,def=rules.enemies[e.type],bp=BigInt(rules.combat.bp);
  const scaled=BigInt(def.baseCoin)*BigInt(rules.tiers[e.tier].coinBp)*BigInt(e.elite?rules.combat.elite.coinBp:bp);
  const pay=roundDiv(scaled,bp*bp*BigInt(rules.machine.killCoinDivisor));
  const payout=String(pay>0n?pay:1n);
  s.wallet.acorns=String(BigInt(s.wallet.acorns)+BigInt(payout));
  s.progress.kills=plusOne(s.progress.kills);
  s.wave.kills=plusOne(s.wave.kills);
  const killer=s.towers.find(t=>t.id===sourceId);
  if (killer) killer.kills=plusOne(killer.kills);
  if (e.boss) s.progress.bosses.push({wave:s.wave.number,type:e.type,outcome:'defeated'});
  ctx.emit('enemyKilled',{id:e.id,type:e.type,sourceId,point:samplePath(s.path,e.remainingU).point,u:e.remainingU,
    tier:e.tier,elite:e.elite,boss:e.boss,payout,walletAfter:s.wallet.acorns,children:def.ability.childCount??0});
}

export function onLeak(s,e,ctx) {
  const def=ctx.rules.enemies[e.type],bite=Math.min(s.barn.acorns,e.elite?ctx.rules.combat.elite.bite:def.bite);
  s.barn.acorns-=bite;
  s.progress.leaks=plusOne(s.progress.leaks);
  s.wave.leaks++;
  if (e.boss) s.progress.bosses.push({wave:s.wave.number,type:e.type,outcome:'escaped'});
  ctx.emit('barnLeaked',{id:e.id,type:e.type,point:samplePath(s.path,0).point,elite:e.elite,boss:e.boss,
    bite,acornsAfter:s.barn.acorns});
}

export function outcome(s) {
  return {wave:s.wave.number,cleared:s.progress.cleared,barnAcorns:s.barn.acorns,kills:s.progress.kills,leaks:s.progress.leaks,
    highestLevel:String(s.towers.reduce((highest,t)=>BigInt(t.level)>highest?BigInt(t.level):highest,0n)),pathRevision:s.path.revision};
}

export function startWave(s,ctx) {
  changePhase(s,'wave',ctx);
  const {number:wave,act,bossType,judgement}=s.wave;
  ctx.emit('waveStarted',{wave,act,bossType,judgement});
}

export function finishWave(s,ctx) {
  const {rules,emit}=ctx,w=s.wave,wave=w.number;
  const receiptId='clear/'+wave;
  if (s.progress.receiptIds.includes(receiptId) || s.progress.receiptIds.includes('judgement/'+wave)) throw Error('duplicateSettlement');
  if (s.machine.offer?.state==='open') claimOffer(s,true,ctx);
  if (w.judgement) {
    const trial=w.judgement,passed=trial.stopped>=trial.goal,receiptId='judgement/'+wave;
    const active=activeFamilies(s.machine,rules);
    const card=passed?giveCard(s,active[uniform(s.rng.reward,active.length)],'judgement',receiptId,ctx):null;
    trial.result=passed?'passed':'failed';
    s.progress.judgements.push({wave,passed});
    s.progress.receiptIds.push(receiptId);
    emit('judgementResolved',{wave,passed,stopped:trial.stopped,missed:trial.missed,goal:trial.goal,card,receiptId});
  }
  const interestBasis=s.wallet.acorns,interest=projectedInterest(interestBasis,rules);
  const bonus=String(BigInt(wave)+BigInt(rules.machine.waveBonusBase));
  s.wallet.acorns=String(BigInt(interestBasis)+BigInt(interest)+BigInt(bonus));
  s.interest={lastWave:wave,lastBasis:interestBasis,lastPaid:interest};
  s.progress.cleared=wave;
  s.progress.receiptIds.push(receiptId);
  if (s.run.mode==='endless') s.endless.cleared++;
  emit('waveCleared',{wave,kills:w.kills,leaks:w.leaks,barnAcorns:s.barn.acorns,interestBasis,interest,bonus,
    walletAfter:s.wallet.acorns,bossOutcome:s.progress.bosses.find(b=>b.wave===wave)?.outcome??null,receiptId});
  if (s.run.mode==='story' && wave===rules.endless.firstWave-1) {
    s.endless.unlocked=true;
    changePhase(s,'victory',ctx);
    emit('victory',outcome(s));
  } else if (w.inAct===rules.endless.wavesPerAct) changePhase(s,'actPath',ctx);
  else prepareWave(s,wave+1,ctx);
}
