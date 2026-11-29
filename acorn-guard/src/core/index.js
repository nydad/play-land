import { RULESET, CONTENT_HASH } from '../content/index.js';
import { validateSkill, applySkill, tickBattle } from './battle.js';
import { samplePath } from './board.js';
import { enemySpeed } from './enemies.js';
import { uniform } from './rng.js';
import { boardResult, readBoard, spinPrices, applyMachine, validateMachine, giveCard,
  previewNudge as nudgePreview, enumerateOdds } from './machine.js';
import { TARGET_MODES, validateGrowth, applyGrowth, towerView, towerInfo, legalPlacements, starOffer } from './growth.js';
import { initialRun, prepareWave, finishWave, projectedInterest, outcome, onTrialMark, onKilled, onLeak,
  wavePreview, startWave, changePhase } from './run.js';
import { canonical, hashCanonical, runIdOK, actionIdOK, nat, integer, createEnvelope, validateEnvelope, replayJournal, verifyRestore } from './checkpoint.js';

const play=['prep','wave'];
const phases={spin:play,nudge:play,claim:play,hold:play,place:play,merge:play,feed:play,chooseStar:play,setTarget:play,
  startWave:['prep'],logRoll:['wave'],rally:['wave'],choosePath:['actPath'],editReel:['actReel'],
  setSpeed:[...play,'actPath','actReel'],retryWave:['lost'],enterEndless:['victory']};
const machineTypes=['spin','nudge','claim','hold'];
const growthTypes=['place','merge','feed','chooseStar','setTarget','choosePath','editReel'];
const isPlain=v=>v!==null && typeof v==='object' && [Object.prototype,null].includes(Object.getPrototypeOf(v));
const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const id=v=>integer(v) && v>0;
const str=v=>typeof v==='string';
const oneOf=(...values)=>v=>values.includes(v);
const exact=(obj,shape)=>isPlain(obj) && Object.keys(obj).length===Object.keys(shape).length &&
  Object.entries(shape).every(([key,valid])=>has(obj,key) && valid(obj[key]));
const reel=v=>integer(v) && v<3;
const args={spin:{},nudge:{offerId:id,reel,dir:oneOf(-1,1)},claim:{offerId:id},hold:{offerId:id,reel,on:v=>typeof v==='boolean'},
  place:{cardId:id,plotId:str,pathRevision:integer},merge:{source:v=>exact(v,{kind:oneOf('card','tower'),id}),targetTowerId:id},
  feed:{towerId:id,levels:v=>nat(v) && v!=='0'},chooseStar:{towerId:id,choiceKey:str,cardId:str},
  setTarget:{towerId:id,mode:oneOf(...TARGET_MODES)},startWave:{},logRoll:{pathRevision:integer,u:integer},rally:{},
  choosePath:{shape:oneOf('inner','outer'),pathRevision:integer},editReel:{active:Array.isArray},
  setSpeed:{value:oneOf(1,2)},retryWave:{},enterEndless:{}};
const fail=reason=>({ok:false,reason});

function freeze(obj) {
  if (obj && typeof obj==='object' && !Object.isFrozen(obj)) {
    for (const key of Object.keys(obj)) freeze(obj[key]);
    Object.freeze(obj);
  }
  return obj;
}

function condition(s,type,p,rules,records) {
  if (machineTypes.includes(type)) return validateMachine(s,type,p,rules);
  if (growthTypes.includes(type)) return validateGrowth(s,type,p,rules);
  switch (type) {
    case 'logRoll': case 'rally': return validateSkill(s,type,p);
    case 'startWave': return s.machine.offer?.state==='open'?'offerOpen':s.towers.length?null:'noDefense';
    case 'retryWave': return records.retryAnchor?null:'noCheckpoint';
    case 'enterEndless': return s.endless.unlocked && s.progress.cleared===rules.endless.firstWave-1?null:'locked';
    case 'setSpeed': return p.value===s.run.speed?'noChange':null;
  }
}

function actions(s,rules,records) {
  const result={},offerId=s.machine.offer?.id,pathRevision=s.path.revision;
  for (const type of Object.keys(phases)) {
    const entry=result[type]={type,enabled:false,reason:null,options:[]};
    if (type==='spin') entry.cost=spinPrices(s.machine,rules).price;
    if (!phases[type].includes(s.phase)) {entry.reason='phase'; continue;}
    const add=(payload,range)=>{
      const reason=condition(s,type,payload,rules,records);
      if (reason) {entry.reason??=reason; return;}
      entry.options.push(range?{payload,range}:{payload});
    };
    switch (type) {
      case 'nudge': case 'hold': case 'claim':
        if (!offerId) {entry.reason='staleOffer'; break;}
        if (type==='claim') add({offerId});
        else for (const reel of [0,1,2]) {
          if (type==='nudge') for (const dir of [-1,1]) add({offerId,reel,dir});
          else add({offerId,reel,on:s.machine.heldReel!==reel});
        }
        if (type==='hold') entry.cost=spinPrices(s.machine,rules).holdPrice;
        break;
      case 'place':
        for (const c of s.hand) for (const plot of s.path.plots) add({cardId:c.id,plotId:plot.id,pathRevision});
        entry.reason??='missingCard';
        break;
      case 'merge':
        for (const [kind,items] of [['card',s.hand],['tower',s.towers]]) for (const {id} of items)
          for (const t of s.towers) add({source:{kind,id},targetTowerId:t.id});
        entry.reason??='missingTower';
        break;
      case 'feed':
        for (const t of s.towers) {
          const max=String(BigInt(s.seeds[t.family])/BigInt(rules.stars.seedsPerLevel));
          add({towerId:t.id,levels:'1'},{levels:['1',max],family:t.family,seedsPerLevel:String(rules.stars.seedsPerLevel)});
        }
        entry.reason??='missingTower';
        break;
      case 'chooseStar':
        for (const t of s.towers) {
          const offer=starOffer(t,rules);
          if (offer) for (const cardId of offer.choices) add({towerId:t.id,choiceKey:offer.key,cardId});
        }
        entry.reason=s.towers.length?'noStarChoice':'missingTower';
        break;
      case 'setTarget':
        for (const t of s.towers) for (const mode of TARGET_MODES) add({towerId:t.id,mode});
        entry.reason??='missingTower';
        break;
      case 'logRoll': add({pathRevision,u:0},{u:[0,s.path.lengthU-1]}); break;
      case 'choosePath': for (const shape of ['inner','outer']) add({shape,pathRevision}); break;
      case 'editReel': {
        const active=s.machine.weights.map(row=>rules.familyOrder.filter(f=>row[f]>0));
        add({active},{families:[...rules.familyOrder],minActive:rules.machine.minActive,maxActive:rules.machine.maxActive});
        break;
      }
      case 'setSpeed': add({value:s.run.speed===1?2:1}); break;
      default: add({});
    }
    entry.enabled=entry.options.length>0;
    if (entry.enabled) entry.reason=null;
  }
  return result;
}

export function createSim({seed,runId,ruleset=RULESET,save=null}={}) {
  const rules=ruleset,contentHash=rules===RULESET?CONTENT_HASH:hashCanonical(rules);
  if (save!==null) {
    validateEnvelope(save,rules,contentHash);
    if (runId!==undefined && runId!==save.runId || seed!==undefined && seed!==save.snapshot.run.seed) throw Error('saveIdentity');
  }
  if (seed===undefined) seed=save?.snapshot.run.seed??1;
  if (!integer(seed) || seed>0xffffffff) throw Error('badIdentity');
  if (runId===undefined) runId=save?.runId??'ag'+seed.toString(16).padStart(8,'0');
  if (!runIdOK(runId)) throw Error('badIdentity');
  const s=save?structuredClone(save.snapshot):initialRun(rules,contentHash,seed,runId);
  const records={snapshot:null,retryAnchor:null,receipts:new Map(),journal:[]};
  let events=[],index=0,acc=0,view=null,restoring=!!save,lastOddsKey='',lastOdds=null;
  function emit(type,payload) {
    if (restoring) return;
    const {id:runId,epoch,revision,seq,pulse,combatTick}=s.run;
    events.push({type,runId,epoch,revision,seq,pulse,combatTick,index:index++,payload:structuredClone(payload)});
  }
  const ctx={rules,nextId:()=>s.run.nextId++,uniformCombat:n=>uniform(s.rng.combat,n),emit,
    onKilled:(enemy,sourceId)=>onKilled(s,enemy,sourceId,ctx),onLeak:enemy=>onLeak(s,enemy,ctx),
    onTrialMark:(enemy,result)=>onTrialMark(s,enemy,result,ctx)};
  function markCheckpoint(reason) { emit('checkpoint',{reason,revision:s.run.revision}); }
  function capture(anchor=false) {
    records.snapshot=structuredClone(s);
    records.journal=[];
    if (anchor) records.retryAnchor=structuredClone(s);
  }
  function retry() {
    const from=s.phase,{revision,seq,epoch,retries,speed}=s.run;
    Object.assign(s,structuredClone(records.retryAnchor));
    Object.assign(s.run,{revision,seq,epoch:epoch+1,retries:retries+1,speed});
    s.phase=from;
    emit('reset',{reason:'retry',boardRevision:s.path.revision});
    changePhase(s,'prep',ctx);
    const {number:wave,act,inAct,bossType,judgement}=s.wave;
    emit('wavePrepared',{wave,act,inAct,preview:wavePreview(wave,rules),bossType,judgement});
  }
  function apply(type,p) {
    if (machineTypes.includes(type)) return applyMachine(s,type,p,ctx);
    if (growthTypes.includes(type)) {
      applyGrowth(s,type,p,ctx);
      if (type==='choosePath') changePhase(s,'actReel',ctx);
      if (type==='editReel') prepareWave(s,s.wave.number+1,ctx);
      return;
    }
    switch (type) {
      case 'logRoll': case 'rally': return applySkill(s,type,p,ctx);
      case 'startWave': return startWave(s,ctx);
      case 'setSpeed': s.run.speed=p.value; emit('speedChanged',{value:p.value}); return;
      case 'retryWave': return retry();
      case 'enterEndless':
        s.run.mode='endless';
        emit('endlessEntered',{fromWave:s.wave.number,nextWave:s.wave.number+1});
        changePhase(s,'actPath',ctx);
        return;
    }
  }
  function cmd(command) {
    if (!exact(command,{type:str,runId:runIdOK,actionId:actionIdOK,expectedRevision:integer,payload:()=>true})) return fail('badArg');
    const {type,payload,actionId,expectedRevision}=command;
    if (!has(phases,type)) return fail('unknownCommand');
    if (command.runId!==s.run.id) return fail('wrongRun');
    const receipt=records.receipts.get(actionId);
    if (receipt) {
      try { if (receipt.canonicalCommand===canonical(command)) return {ok:true,revision:receipt.revision,seq:receipt.seq}; }
      catch { /* A different non-JSON body cannot match an approved command. */ }
      return fail('actionConflict');
    }
    if (expectedRevision!==s.run.revision) return fail('staleRevision');
    if (!phases[type].includes(s.phase)) return fail('phase');
    if (!exact(payload,args[type])) return fail('badArg');
    const reason=condition(s,type,payload,rules,records);
    if (reason) return fail(reason);
    let canonicalCommand;
    try { canonicalCommand=canonical(command); } catch { return fail('badArg'); }
    const from=s.phase,pulse=s.run.pulse;
    index=0; view=null;
    const revision=++s.run.revision,seq=++s.run.seq;
    apply(type,payload);
    records.receipts.set(actionId,{actionId,canonicalCommand,revision,seq});
    if (from==='wave' && s.phase==='wave') records.journal.push({pulse,seq,command:structuredClone(command)});
    else capture(type==='editReel');
    markCheckpoint(type==='retryWave'?'retry':s.phase!==from?'boundary':'command');
    return {ok:true,revision,seq};
  }
  function stepTicks(count) {
    if (!integer(count)) return 0;
    let done=0;
    while (done<count && s.phase==='wave') {
      done++; s.run.pulse++; s.run.revision++; index=0; view=null;
      if (!s.machine.revealLeft || --s.machine.revealLeft%rules.machine.revealTickInterval===0) {
        s.run.combatTick++; s.wave.tick++;
        const {lost,clearable}=tickBattle(s,ctx);
        if (lost) { changePhase(s,'lost',ctx); emit('lost',outcome(s)); }
        else if (clearable) finishWave(s,ctx);
      }
      if (s.phase!=='wave') {
        acc=0;
        capture(s.phase==='prep');
        markCheckpoint('boundary');
      } else if (s.run.pulse%120===0) markCheckpoint('periodic');
    }
    return done;
  }
  function step(dt) {
    if (!(Number.isFinite(dt) && dt>0) || s.phase!=='wave') return 0;
    acc+=Math.min(dt,0.25)*rules.combat.ticksPerSecond*s.run.speed;
    const n=Math.floor(acc+1e-10);
    acc=Math.max(0,acc-n);
    return stepTicks(n);
  }
  function oddsFor(m) {
    const signature=[m.stripRevision,m.weights,m.heldReel,m.heldReel===null?null:m.stops[m.heldReel],m.pity,m.spinCount];
    const key=JSON.stringify(signature);
    if (key!==lastOddsKey) {lastOdds=freeze(enumerateOdds(m,rules)); lastOddsKey=key;}
    return lastOdds;
  }
  function observe() {
    if (view) return view;
    const {rng,progress,wave,machine,projectiles,enemies,effects,towers,...other}=s;
    const {receiptIds,...publicProgress}=progress;
    const {schedule,cursor,pendingChildren,...publicWave}=wave;
    const forecast=[];
    for (let i=1;i<=rules.endless.judgement.lead;i++) {
      const number=wave.number+i;
      if (s.run.mode==='story' && number>=rules.endless.firstWave) break;
      forecast.push(wavePreview(number,rules));
    }
    const {grid,top,bottom}=readBoard(machine.strips,machine.stops);
    const m={...machine,grid,peek:{top,bottom},holds:[0,1,2].map(r=>r===machine.heldReel),
      ...spinPrices(machine,rules),result:machine.offer?boardResult(machine,rules,grid):null};
    const projection={...other,progress:publicProgress,board:s.path,machine:m,wave:{...publicWave,
      preview:wavePreview(wave.number,rules),forecast},forecast,
      towers:towers.map(t=>towerView(t,s,rules)),projectiles:projectiles.map(q=>({...q,to:q.aim})),
      effects:effects.map(({moveCarry,...log})=>({...log,point:samplePath(s.path,log.u).point})),
      enemies:enemies.map(({moveCarry,...enemy})=>({...enemy,...samplePath(s.path,enemy.remainingU),
        flying:enemy.traits.includes('flying'),hidden:enemy.traits.includes('hidden') && !enemy.status.revealed,
        speedUPerSec:enemySpeed(enemy,s.run.combatTick,rules)})),
      interest:{...s.interest,projected:projectedInterest(s.wallet.acorns,rules)}};
    view=structuredClone(projection);
    const machineView=view.machine;
    // Compute a notebook distribution only when a reader opens it. Capture this revision's board.
    for (const value of Object.values(machineView)) freeze(value);
    Object.defineProperty(machineView,'odds',{enumerable:true,get:()=>oddsFor(machineView)});
    Object.freeze(machineView);
    return freeze(view);
  }
  if (save) {
    records.snapshot=structuredClone(save.snapshot);
    records.retryAnchor=structuredClone(save.retryAnchor);
    for (const rec of save.actionReceipts.slice(0,s.run.seq)) records.receipts.set(rec.actionId,structuredClone(rec));
    replayJournal(save,stepTicks,cmd);
    verifyRestore(s,records,save);
    restoring=false; index=0;
    emit('reset',{reason:'restore',boardRevision:s.path.revision});
  } else {
    giveCard(s,rules.machine.starterFamily,'starter','starter',ctx).level=rules.machine.starterLevel;
    emit('reset',{reason:'new',boardRevision:s.path.revision});
    prepareWave(s,1,ctx);
    capture(true);
    markCheckpoint('new');
  }
  return {get state(){return observe();},observe,cmd,step,stepTicks,legalActions:()=>actions(s,rules,records),
    legalPlacements:cardId=>legalPlacements(s,cardId),
    towerInfo:id=>structuredClone(towerInfo(s,id,rules)),odds:()=>oddsFor(s.machine),
    previewNudge:p=>!phases.nudge.includes(s.phase)?fail('phase'):!exact(p,args.nudge)?fail('badArg'):nudgePreview(s,p,rules),
    drainEvents(){const batch=events; events=[]; return batch;},save:()=>createEnvelope(s,records)};
}
