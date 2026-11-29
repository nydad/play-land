import { createPath, extendPath } from './board.js';
import { buildStrips } from './machine.js';
import { derive, openStream } from './rng.js';
import { waveDefinition } from '../content/waves.js';
import { waveSchedule } from './run.js';

export const nat=v=>typeof v==='string' && /^(0|[1-9][0-9]*)$/.test(v);
export const integer=v=>Number.isSafeInteger(v) && v>=0 && !Object.is(v,-0);
export const runIdOK=v=>typeof v==='string' && /^[a-z0-9]{8,40}$/.test(v);
const u32=v=>integer(v) && v<=0xffffffff;
export const actionIdOK=v=>typeof v==='string' && v.length>=1 && v.length<=96 && /^[\x00-\x7f]+$/.test(v);
const plain=v=>v!==null && typeof v==='object' && [null,Object.prototype].includes(Object.getPrototypeOf(v));
function check(ok) { if (!ok) throw Error('badSave'); }

export function canonical(value) {
  if (Array.isArray(value)) {
    check(Object.keys(value).length===value.length);
    return '['+Array.from(value,canonical).join(',')+']';
  }
  if (plain(value)) return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  check(value===null || typeof value==='string' || typeof value==='boolean' ||
    typeof value==='number' && Number.isFinite(value) && !Object.is(value,-0));
  return JSON.stringify(value);
}

export function hashCanonical(value) {
  let h=0x811c9dc5;
  for (const byte of new TextEncoder().encode(canonical(value))) h=Math.imul(h^byte,0x01000193);
  return (h>>>0).toString(16).padStart(8,'0');
}

export function createEnvelope(s,records) {
  const {run}=s;
  const fields={schemaVersion:3,rulesetId:run.rulesetId,contentHash:run.contentHash,runId:run.id,revision:run.revision,
    snapshot:records.snapshot,retryAnchor:records.retryAnchor,commandsAfterSnapshot:records.journal,
    lastPulse:run.pulse,lastCombatTick:run.combatTick,actionReceipts:[...records.receipts.values()],receiptIds:s.progress.receiptIds};
  return structuredClone({...fields,checksum:hashCanonical(fields)});
}

function validatePath(s,rules) {
  const path=createPath(rules.path);
  check(s.path.revision===s.path.choices.length);
  for (const shape of s.path.choices) {
    check(shape==='inner' || shape==='outer');
    extendPath(path,shape);
  }
  for (const plot of path.plots) plot.towerId=s.towers.find(t=>t.plotId===plot.id)?.id??null;
  check(canonical(path)===canonical(s.path));
  check(s.towers.every(t=>path.plots.some(p=>p.id===t.plotId && p.towerId===t.id)));
}

function validateMachine(s,rules) {
  const m=s.machine;
  check(m.weights.length===3 && m.stops.length===3 && integer(m.spinCount) && integer(m.stripRevision));
  for (const row of m.weights) {
    const values=rules.familyOrder.map(f=>row[f]);
    const count=values.filter(v=>v>0).length;
    check(Object.keys(row).length===values.length && values.every(v=>v===0 || v===rules.machine.activeWeight) &&
      count>=rules.machine.minActive && count<=rules.machine.maxActive);
  }
  check(canonical(m.strips)===canonical(buildStrips(m.weights,rules)));
  check(m.stops.every((n,r)=>integer(n) && n<m.strips[r].length) && [null,0,1,2].includes(m.heldReel));
  check(typeof m.nudgeUsed==='boolean' && integer(m.revealLeft) && m.revealLeft<=rules.machine.revealPulses);
  if (m.offer) {
    check(m.offer.ordinal===m.spinCount-1 && m.offer.wave===s.wave.number && m.offer.stripRevision===m.stripRevision &&
      ['claimed','open'].includes(m.offer.state));
    check((m.offer.state==='claimed')===s.progress.receiptIds.includes('offer/'+m.offer.id));
  } else check(m.spinCount===0 && m.heldReel===null && !m.nudgeUsed && m.stops.every(v=>v===0));
  if (m.heldReel!==null) check(m.offer?.state==='claimed');
}

function validateTower(t,rules) {
  check(rules.familyOrder.includes(t.family) && nat(t.level) && t.level!=='0' && nat(t.stars) && nat(t.chosenStars));
  check(t.stars===String(BigInt(t.level)/BigInt(rules.stars.levelsPerStar)) && BigInt(t.chosenStars)<=BigInt(t.stars));
  check(t.chosenStars==='0'?t.branch===null:['A','B'].includes(t.branch));
  let sum=t.branch?1n:0n;
  const slots=new Set(),ids=new Set();
  for (const item of t.traits) {
    const def=rules.stars.traits[item.id];
    check(def?.family===t.family && nat(item.count) && item.count!=='0' && !ids.has(item.id));
    check(def.repeatable || item.count==='1' && !slots.has(def.slot));
    slots.add(def.slot); ids.add(item.id); sum+=BigInt(item.count);
  }
  for (const slot of [2,3]) if (BigInt(t.chosenStars)>=BigInt(slot)) check(slots.has(slot));
  check(String(sum)===t.chosenStars && ['first','last','strong','close'].includes(t.targetMode));
  check([t.readyAt,t.disabledUntil,t.attackOrdinal].every(integer) && nat(t.kills) && nat(t.damageM));
}

function validateState(s,env,rules) {
  const r=s.run,w=s.wave;
  check(r.id===env.runId && r.rulesetId===env.rulesetId && r.contentHash===env.contentHash && u32(r.seed));
  check([r.epoch,r.seq,r.revision,r.retries,r.pulse,r.combatTick,r.nextId].every(integer) && r.nextId>0 &&
    r.combatTick<=r.pulse && r.seq<=r.revision && r.pulse<=r.revision && [1,2].includes(r.speed) && r.epoch===r.retries);
  check(['prep','wave','actPath','actReel','lost','victory'].includes(s.phase) && ['story','endless'].includes(r.mode));
  check(integer(w.number) && w.number>0 && w.act===1+Math.floor((w.number-1)/rules.endless.wavesPerAct) &&
    w.inAct===1+(w.number-1)%rules.endless.wavesPerAct && integer(w.cursor) && w.cursor<=w.schedule.length &&
    integer(w.tick) && w.tick<=r.combatTick && nat(w.hpScaleQ) && w.hpScaleQ!=='0' && nat(w.kills) && integer(w.leaks));
  check(s.rng.algorithm==='fnv1a-mulberry32-v1');
  for (const name of ['slot','reward','combat','spawn']) {
    const stream=s.rng[name],ordinal=name==='slot'?Math.max(0,s.machine.spinCount-1):0;
    check(stream.wave===w.number && stream.ordinal===ordinal && integer(stream.cursor) &&
      derive(r.seed,name,w.number,ordinal)===stream.initial &&
      stream.word===((stream.initial+Math.imul(stream.cursor,0x6d2b79f5))>>>0));
  }
  const def=waveDefinition(w.number,rules),spawn=openStream(r.seed,'spawn',w.number);
  check(canonical(w.schedule)===canonical(waveSchedule(def,rules,spawn)) && canonical(spawn)===canonical(s.rng.spawn));
  check(w.cursor===w.schedule.filter(row=>row.at<=w.tick).length && w.bossType===def.bossType);
  for (const row of w.pendingChildren) {
    check(rules.enemies[row.type] && [row.at,row.group,row.index].every(integer) &&
      (row.u===null || integer(row.u) && row.u<=s.path.lengthU) &&
      ['summon','transform'].includes(row.origin) && row.at>w.tick && !row.elite && !row.marked);
  }
  if (def.judgement) {
    const j=w.judgement;
    for (const key of ['id','wave','goal','markedTotal','lineU']) check(j[key]===def.judgement[key]);
    check(integer(j.stopped) && integer(j.missed) && j.stopped+j.missed<=j.markedTotal);
    const ended=s.progress.cleared===w.number;
    check(j.result===(ended?(j.stopped>=j.goal?'passed':'failed'):'pending'));
  } else check(w.judgement===null);
  if (s.phase==='prep') {
    check(w.tick===0 && w.kills==='0' && w.leaks===0 && s.machine.revealLeft===0);
  }
  if (!['wave','lost'].includes(s.phase)) {
    check(!s.enemies.length && !s.projectiles.length && !s.effects.length && !w.pendingChildren.length);
  }
  check(nat(s.wallet.acorns) && s.barn.maxAcorns===rules.machine.barnAcorns && integer(s.barn.acorns) && s.barn.acorns<=s.barn.maxAcorns);
  check((s.barn.acorns===0)===(s.phase==='lost') && nat(s.interest.lastBasis) &&
    integer(s.interest.lastWave) && integer(s.interest.lastPaid) && s.interest.lastPaid<=rules.machine.interestCap);
  check(nat(s.progress.kills) && nat(s.progress.leaks) && integer(s.progress.cleared) &&
    s.progress.cleared===(['actPath','actReel','victory'].includes(s.phase)?w.number:w.number-1));
  check([s.hero.logReadyAt,s.hero.rallyReadyAt,s.hero.rallyUntil].every(integer));
  const ids=new Set();
  for (const list of [s.hand,s.towers,s.enemies,s.projectiles,s.effects,s.machine.offer?[s.machine.offer]:[]]) {
    let last=0;
    for (const {id} of list) {
      check(integer(id) && id>last && id<r.nextId && !ids.has(id));
      last=id; ids.add(id);
    }
  }
  for (const c of s.hand) check(rules.familyOrder.includes(c.family) && nat(c.level) && c.level!=='0' &&
    ['starter','line','pity','judgement'].includes(c.source) && typeof c.sourceId==='string');
  for (const f of rules.familyOrder) check(nat(s.seeds[f]) && integer(s.machine.pity[f]) && s.machine.pity[f]<rules.machine.pityThreshold);
  for (const t of s.towers) validateTower(t,rules);
  for (const e of s.enemies) {
    check(rules.enemies[e.type] && integer(e.remainingU) && e.remainingU<=s.path.lengthU &&
      nat(e.hpM) && nat(e.maxHpM) && BigInt(e.hpM)<=BigInt(e.maxHpM) && nat(e.armorM) && e.wave===w.number);
    check([e.moveCarry,e.radiusU,e.spawnTick,e.lastHitTick,e.tier].every(integer) && e.moveCarry<rules.combat.ticksPerSecond &&
      e.tier<rules.tiers.length && e.spawnTick<=r.combatTick && e.lastHitTick<=r.combatTick);
    const st=e.status,poison=st.poison;
    check([st.wetUntil,st.slowBp,st.slowUntil,st.frozenUntil,st.stunUntil,st.immuneUntil,st.knockUntil,st.chargeUntil,
      poison.stacks,poison.until,poison.nextAt].every(integer) && nat(poison.dpsM) &&
      [st.revealed,st.shield,st.shellBroken,st.enraged].every(v=>typeof v==='boolean'));
  }
  for (const q of s.projectiles) check(rules.familyOrder.includes(q.family) && integer(q.ownerId) && q.ownerId>0 &&
    q.ownerId<r.nextId && integer(q.dueAt) && q.dueAt>r.combatTick && integer(q.firedAt) && q.firedAt<=r.combatTick &&
    nat(q.level) && q.level!=='0' && nat(q.stats.damageM) && [q.from,q.aim].every(p=>Number.isSafeInteger(p.xU) && Number.isSafeInteger(p.zU)));
  for (const log of s.effects) check(log.kind==='log' && integer(log.u) && integer(log.endU) && log.u<=log.endU &&
    log.endU<=s.path.lengthU && integer(log.moveCarry) && nat(log.damageM) && Array.isArray(log.hitIds));
  const receipts=s.progress.receiptIds;
  check(new Set(receipts).size===receipts.length && receipts.every(id=>/^(offer|clear|judgement)\/[1-9][0-9]*$/.test(id)));
  const clears=receipts.filter(id=>id.startsWith('clear/'));
  check(clears.length===s.progress.cleared && clears.every((id,i)=>id==='clear/'+(i+1)));
  check(receipts.filter(id=>id.startsWith('offer/')).every(id=>BigInt(id.slice(6))<BigInt(r.nextId)));
  check(canonical(receipts.filter(id=>id.startsWith('judgement/')))===canonical(s.progress.judgements.map(j=>'judgement/'+j.wave)));
  check(s.progress.judgements.every(j=>integer(j.wave) && j.wave>0 && j.wave<=s.progress.cleared && typeof j.passed==='boolean'));
  check(s.progress.bosses.every(b=>integer(b.wave) && b.wave>0 && b.wave<=w.number && rules.enemies[b.type]?.boss &&
    ['defeated','escaped'].includes(b.outcome)));
  check(typeof s.endless.unlocked==='boolean' && s.endless.unlocked===(s.progress.cleared>=rules.endless.firstWave-1) &&
    s.endless.cleared===Math.max(0,s.progress.cleared-rules.endless.firstWave+1));
  validatePath(s,rules);
  validateMachine(s,rules);
}

export function validateEnvelope(env,rules,contentHash=hashCanonical(rules)) {
  const {checksum,...fields}=env;
  check(checksum===hashCanonical(fields));
  if (env.schemaVersion!==3 || env.rulesetId!==rules.id || env.contentHash!==contentHash) throw Error('unsupportedSave');
  check(runIdOK(env.runId) && integer(env.revision) && integer(env.lastPulse) && integer(env.lastCombatTick));
  validateState(env.snapshot,env,rules);
  validateState(env.retryAnchor,env,rules);
  const snap=env.snapshot,r=snap.run,anchor=env.retryAnchor,journal=env.commandsAfterSnapshot;
  check(anchor.phase==='prep' && anchor.wave.number===snap.wave.number && anchor.run.seed===r.seed &&
    anchor.run.revision<=r.revision && anchor.run.seq<=r.seq && anchor.run.pulse<=r.pulse &&
    !anchor.machine.spinCount && !anchor.machine.nudgeUsed && anchor.wave.hpScaleQ===snap.wave.hpScaleQ);
  check(env.lastPulse>=r.pulse && env.lastCombatTick>=r.combatTick &&
    env.lastCombatTick-r.combatTick<=env.lastPulse-r.pulse &&
    env.revision-r.revision===env.lastPulse-r.pulse+journal.length);
  if (snap.phase!=='wave') check(!journal.length && r.pulse===env.lastPulse);
  check(env.actionReceipts.length===r.seq+journal.length);
  let previous=0,seq=0,pulse=r.pulse;
  const ids=new Set();
  for (const rec of env.actionReceipts) {
    check(rec.seq===++seq && integer(rec.revision) && rec.revision>previous && rec.revision<=env.revision &&
      actionIdOK(rec.actionId) && !ids.has(rec.actionId));
    ids.add(rec.actionId); previous=rec.revision;
    const command=JSON.parse(rec.canonicalCommand);
    check(command.runId===env.runId && command.actionId===rec.actionId && command.expectedRevision===rec.revision-1 &&
      canonical(command)===rec.canonicalCommand);
  }
  for (let i=0;i<journal.length;i++) {
    const row=journal[i],rec=env.actionReceipts[r.seq+i];
    check(integer(row.pulse) && row.pulse>=pulse && row.pulse<=env.lastPulse && row.seq===r.seq+i+1 &&
      rec.canonicalCommand===canonical(row.command) && rec.revision===r.revision+row.pulse-r.pulse+i+1);
    pulse=row.pulse;
  }
}

export function replayJournal(env,stepTicks,cmd) {
  let pulse=env.snapshot.run.pulse;
  function advance(to) {
    if (stepTicks(to-pulse)!==to-pulse) throw Error('badReplay');
    pulse=to;
  }
  for (const row of env.commandsAfterSnapshot) {
    advance(row.pulse);
    const receipt=cmd(row.command);
    if (!receipt.ok || receipt.seq!==row.seq) throw Error('badReplay');
  }
  advance(env.lastPulse);
}

export function verifyRestore(s,records,env) {
  check(s.run.revision===env.revision && s.run.pulse===env.lastPulse && s.run.combatTick===env.lastCombatTick &&
    canonical([...records.receipts.values()])===canonical(env.actionReceipts) &&
    canonical(s.progress.receiptIds)===canonical(env.receiptIds));
}
