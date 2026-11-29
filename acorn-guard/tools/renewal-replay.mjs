import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/core/index.js';
import { canonical } from '../src/core/checkpoint.js';
import { RULESET } from '../src/content/index.js';

const sha=v=>createHash('sha256').update(canonical(v),'utf8').digest('hex');

function firstDifference(a,b,path='$') {
  if (a===b) return null;
  if (a===null || b===null || typeof a!=='object' || typeof b!=='object') return path;
  for (const key of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()) {
    if (!Object.hasOwn(a,key) || !Object.hasOwn(b,key)) return path+'.'+key;
    const diff=firstDifference(a[key],b[key],path+'.'+key);
    if (diff) return diff;
  }
  return null;
}

function compare(actual,expected,where) {
  if (sha(actual)===sha(expected)) return;
  let at=where;
  if (Array.isArray(expected) && expected[0]?.type) {
    const i=expected.findIndex((e,i)=>firstDifference(e,actual[i]));
    if (i>=0) at+=' event pulse='+expected[i].pulse+' seq='+expected[i].seq;
  }
  throw Error(at+' field='+firstDifference(actual,expected));
}

function send(sim,type,payload={}) {
  const {id:runId,revision:expectedRevision,seq}=sim.state.run;
  const command={runId,actionId:'a'+(seq+1),expectedRevision,type,payload};
  const result=sim.cmd(command);
  assert(result.ok,'command '+type+' at seq '+(seq+1)+' '+result.reason);
  return command;
}

// Rank the seven *visible* boards by dispatch count. Ties keep the natural stop,
// then the first legal nudge in the facade's reel/direction order.
function claimBest(sim,act) {
  const s=sim.state,m=s.machine;
  const score=e=>e.lines.length+e.guaranteed.length;
  let best=score(m.result),pick=null;
  for (const {payload} of sim.legalActions().nudge.options) {
    const rank=score(sim.previewNudge(payload).evaluation);
    if (rank>best) {best=rank; pick=payload;}
  }
  if (pick) act('nudge',pick);
  if (!sim.state.machine.revealLeft) act('claim',{offerId:m.offer.id});
}

function deploy(sim,act) {
  for (;;) {
    const {hand,towers}=sim.state,legal=sim.legalActions();
    const choice=legal.chooseStar.options[0];
    if (choice) {act('chooseStar',choice.payload); continue;}
    const feed=legal.feed.options[0];
    if (feed) {act('feed',{...feed.payload,levels:feed.range.levels[1]}); continue;}
    let used=false;
    for (const card of hand) {
      const existing=towers.find(t=>t.family===card.family);
      const place=legal.place.options.filter(p=>p.payload.cardId===card.id);
      if (!existing && place.length) {act('place',place[0].payload); used=true; break;}
      if (existing) {act('merge',{source:{kind:'card',id:card.id},targetTowerId:existing.id}); used=true; break;}
    }
    if (!used) break;
  }
}

function record(seed,through) {
  const sim=createSim({seed}),tape=[],waves=[];
  let batch=sim.drainEvents();
  function drain() {
    for (const e of sim.drainEvents()) {
      batch.push(e);
    }
  }
  function act(type,payload) {
    const {pulse,seq}=sim.state.run;
    const command=send(sim,type,payload);
    tape.push({pulse,seq:seq+1,command});
    drain();
  }
  while (waves.length<through) {
    if (sim.state.phase==='actPath') {
      act('choosePath',sim.legalActions().choosePath.options[0].payload);
      act('editReel',sim.legalActions().editReel.options[0].payload);
    }
    const w=sim.state.wave.number;
    assert.equal(sim.state.phase,'prep','early end W'+w);
    do {
      act('spin');
      claimBest(sim,act);
      deploy(sim,act);
      // W1 reserves its first paid spin for the journal/slow-motion fixture.
      if (w===1) break;
    } while (sim.legalActions().spin.enabled);
    act('startWave');
    const startPulse=sim.state.run.pulse;
    while (sim.state.phase==='wave') {
      const s=sim.state;
      if (w===1 && s.machine.spinCount===1 && s.wave.tick>0 && sim.legalActions().spin.enabled) act('spin');
      if (sim.state.machine.offer?.state==='open' && !sim.state.machine.revealLeft) {
        claimBest(sim,act);
        deploy(sim,act);
      }
      const legal=sim.legalActions();
      if (s.enemies.length && legal.logRoll.enabled) {
        const front=s.enemies.reduce((a,b)=>a.remainingU<=b.remainingU?a:b);
        act('logRoll',{pathRevision:s.path.revision,u:Math.max(0,front.remainingU-1)});
      }
      if (s.enemies.length && legal.rally.enabled) act('rally');
      sim.stepTicks(90);
      drain();
      assert(sim.state.run.pulse-startPulse<60000,'stalled W'+w);
    }
    const s=sim.state;
    assert.equal(s.progress.cleared,w,'early loss in W'+w+' at pulse '+s.run.pulse+' seq '+s.run.seq);
    const state=sim.save().snapshot;
    waves.push({wave:w,pulse:s.run.pulse,seq:s.run.seq,state,events:batch,stateHash:sha(state),eventHash:sha(batch)});
    batch=[];
  }
  return {waves,tape};
}

function reproduce(seed,reference) {
  let sim=createSim({seed}),cursor=0,batch=sim.drainEvents();
  let open=false,combat=false,nextSpinChecked=false,awaitSpin=false;
  const seenTrials=[];
  function restore(kind) {
    const envelope=sim.save();
    const previous=sim.state;
    sim=createSim({save:JSON.parse(JSON.stringify(envelope))});
    assert.deepEqual(sim.drainEvents().map(e=>[e.type,e.payload.reason]),[['reset','restore']]);
    const where='restore '+kind+' W'+previous.wave.number+' pulse='+previous.run.pulse+' seq='+previous.run.seq;
    compare(sim.save(),envelope,where);
    compare(sim.state,previous,where);
  }
  function drain(ref) {
    for (const e of sim.drainEvents()) {
      if (awaitSpin && e.type==='spinOpened') {
        compare(e,ref.events[batch.length],'next board W'+ref.wave+' pulse='+e.pulse+' seq='+e.seq);
        awaitSpin=false; nextSpinChecked=true;
      }
      if (e.type==='judgementResolved') seenTrials.push(e.payload.wave);
      batch.push(e);
    }
  }
  function advance(to,ref) {
    let count=to-sim.state.run.pulse;
    // Restore after a journaled action, between display pulses and combat ticks.
    if (!combat && sim.state.phase==='wave' && sim.state.machine.revealLeft>1 && count>1) {
      assert.equal(sim.stepTicks(1),1);
      count--; drain(ref);
      const envelope=sim.save();
      assert(envelope.commandsAfterSnapshot.length && envelope.lastPulse>envelope.snapshot.run.pulse);
      restore('combat'); combat=true;
    }
    assert.equal(sim.stepTicks(count),count,'W'+ref.wave+' pulse='+to+' seq='+sim.state.run.seq+' field=$.run.pulse');
    drain(ref);
  }
  for (const ref of reference.waves) {
    while (cursor<reference.tape.length && reference.tape[cursor].seq<=ref.seq) {
      const {pulse,seq,command}=reference.tape[cursor++];
      advance(pulse,ref);
      const res=sim.cmd(command);
      assert.deepEqual(res,{ok:true,revision:command.expectedRevision+1,seq},'W'+ref.wave+' pulse='+pulse+' seq='+seq+' field=$.cmd');
      drain(ref);
      if (!open && command.type==='spin') {
        restore('open'); open=true; awaitSpin=true;
      }
    }
    advance(ref.pulse,ref);
    const where='W'+ref.wave+' pulse='+ref.pulse+' seq='+ref.seq;
    compare(sim.save().snapshot,ref.state,where);
    compare(batch,ref.events,where);
    batch=[];
  }
  assert.equal(cursor,reference.tape.length);
  assert(open && combat && nextSpinChecked,'restore coverage');
  return {state:sim.state,seenTrials};
}

// A single real shot flies nine ticks. On tick ten its target reaches distance
// zero before impact. Only the surviving variant can bite the last barn acorn.
function collisionFixture(survive) {
  const rules=structuredClone(RULESET);
  rules.path.initial={vertices:[[0,0],[1,0]],plots:[[0,1]]};
  rules.storyWaves[0].groups=[{type:'mouse',firstTick:1,count:1,gapTicks:1}];
  Object.assign(rules.enemies.mouse,{baseHpM:survive?1000000:1,speedUPerSec:72000,bite:1});
  rules.combat.homingSpeedUPerSec=110000;
  rules.machine.barnAcorns=1;
  const sim=createSim({seed:1,ruleset:rules});
  const start=sim.save().retryAnchor;
  const p={cardId:sim.state.hand[0].id,plotId:sim.state.path.plots[0].id,pathRevision:0};
  const place=send(sim,'place',p);
  sim.drainEvents();
  const before=sim.save();
  assert.deepEqual(sim.cmd(place),{ok:true,revision:1,seq:1});
  assert.deepEqual(sim.drainEvents(),[]);
  assert.deepEqual(sim.save(),before);
  const firstSpin=send(sim,'spin'),board=sim.state.machine.grid;
  send(sim,'claim',{offerId:sim.state.machine.offer.id});
  send(sim,'startWave');
  assert.equal(sim.stepTicks(9),9);
  assert.equal(sim.state.projectiles[0].dueAt,10);
  assert.equal(sim.stepTicks(1),1);
  const events=sim.drainEvents().filter(e=>e.combatTick===10).map(e=>e.type);
  const resolved=events.indexOf('attackResolved'),hit=events.indexOf('hit');
  assert(resolved>=0 && hit>resolved && hit<events.indexOf(survive?'barnLeaked':'enemyKilled'));
  if (!survive) {
    assert(!events.includes('barnLeaked'));
    assert.equal(sim.state.progress.cleared,1);
    assert.equal(sim.state.barn.acorns,1);
    return;
  }
  assert.equal(sim.state.phase,'lost');
  assert(!events.includes('waveCleared'));
  const {revision:lostRevision,seq:lostSeq}=sim.state.run;
  send(sim,'retryWave');
  const recovered=sim.save();
  const expected=structuredClone(start);
  Object.assign(expected.run,{revision:lostRevision+1,seq:lostSeq+1,epoch:1,retries:1});
  assert.deepEqual(recovered.snapshot,expected);
  assert.deepEqual(createSim({ruleset:rules,save:recovered}).save(),recovered);
  send(sim,'place',p);
  send(sim,'spin');
  assert.deepEqual(sim.state.machine.grid,board);
  assert.deepEqual(sim.cmd(firstSpin),{ok:true,revision:2,seq:2});
}

export function replay(seed=1,through=10) {
  const ref=record(seed,through),second=reproduce(seed,ref),last=ref.waves.at(-1).state;
  const trials=Array.from({length:through},(_,i)=>i+1).filter(w=>w%RULESET.endless.judgement.every===0);
  for (const s of [last,second.state]) {
    assert.equal(s.progress.cleared,through);
    if (through===10) assert.equal(s.phase,'actPath');
    assert.deepEqual(s.progress.judgements.map(j=>j.wave),trials);
  }
  assert.deepEqual(second.seenTrials,trials);
  for (const w of ref.waves) console.log('W'+w.wave+' state='+w.stateHash+' events='+w.eventHash);
  collisionFixture(false);
  collisionFixture(true);
  console.log('PASS 2 runs seed='+seed+' cleared='+through+' phase='+last.phase+' commands='+ref.tape.length+
    ' judgements='+trials.join(','));
  console.log('PASS open-offer and mid-combat restores, next board, final hashes, last hit/leak, retry, duplicate action');
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  const option=(key,fallback)=>args.includes(key)?Number(args[args.indexOf(key)+1]):fallback;
  const seed=option('--seed',1),through=option('--through',10);
  assert(Number.isSafeInteger(through) && through>=1 && through<=30);
  replay(seed,through);
}
