import { Grid, roundDiv, samplePath } from './board.js';
import { fireTowers, resolveAttacks, revealEnemies, rollLogs } from './combat.js';
import { finishEnemies, moveEnemies, spawnDue, updateEnemies } from './enemies.js';

const grids=new WeakMap();
const nat=n=>Number.isSafeInteger(n) && n>=0 && !Object.is(n,-0);

export function validateSkill(s,type,payload) {
  if (type!=='logRoll' && type!=='rally') return 'unknownCommand';
  if (s.phase!=='wave') return 'phase';
  if (!payload || typeof payload!=='object' || Array.isArray(payload)) return 'badArg';
  const keys=Object.keys(payload);
  if (type==='rally') {
    if (keys.length) return 'badArg';
    return s.hero.rallyReadyAt>s.run.combatTick ? 'cooldown' : null;
  }
  if (keys.length!==2 || !keys.includes('pathRevision') || !keys.includes('u') ||
    !nat(payload.pathRevision) || !nat(payload.u)) return 'badArg';
  if (payload.pathRevision!==s.path.revision) return 'stalePath';
  if (payload.u>=s.path.lengthU) return 'invalidRoad';
  return s.hero.logReadyAt>s.run.combatTick ? 'cooldown' : null;
}

export function applySkill(s,type,payload,ctx) {
  const tick=s.run.combatTick, {combat,endless}=ctx.rules;
  if (type==='logRoll') {
    const r=combat.logRoll, u=payload.u, endU=Math.min(s.path.lengthU,u+r.lengthU), id=ctx.nextId();
    const damageM=String(roundDiv((BigInt(r.damageM)+BigInt(r.waveDamageM)*BigInt(s.wave.number))*
      BigInt(s.wave.hpScaleQ),endless.hpBaseQ));
    s.effects.push({id,kind:'log',u,endU,moveCarry:0,damageM,hitIds:[]});
    s.hero.logReadyAt=tick+r.cooldownTicks;
    ctx.emit('logStarted',{id,u,endU,point:samplePath(s.path,u).point});
  } else if (type==='rally') {
    const r=combat.rally, until=tick+r.durationTicks, readyAt=tick+r.cooldownTicks, wokenIds=[];
    for (const t of s.towers) if (t.disabledUntil>tick) { t.disabledUntil=0; wokenIds.push(t.id); }
    s.hero.rallyUntil=until; s.hero.rallyReadyAt=readyAt;
    ctx.emit('rallyStarted',{until,readyAt,wokenIds});
  }
}

function skillTimers(s,ctx) {
  const tick=s.run.combatTick, h=s.hero;
  if (h.rallyUntil===tick) { h.rallyUntil=0; ctx.emit('rallyEnded',{at:tick}); }
  if (h.logReadyAt===tick) { h.logReadyAt=0; ctx.emit('skillReady',{skill:'logRoll'}); }
  if (h.rallyReadyAt===tick) { h.rallyReadyAt=0; ctx.emit('skillReady',{skill:'rally'}); }
}

// The pulse scheduler advances combatTick and wave.tick together before
// entering this function. Every phase below observes that same boundary.
export function tickBattle(s,ctx) {
  if (s.phase!=='wave' || !s.barn.acorns) return {lost:!s.barn.acorns,clearable:false};
  let grid=grids.get(s);
  if (!grid) { grid=new Grid(s.path.segments[0].endU); grids.set(s,grid); }
  spawnDue(s,ctx);
  skillTimers(s,ctx);
  updateEnemies(s,ctx,grid);
  moveEnemies(s,ctx,grid);
  revealEnemies(s,ctx,grid);
  rollLogs(s,ctx,grid);
  fireTowers(s,ctx,grid);
  resolveAttacks(s,ctx,grid);
  finishEnemies(s,ctx);
  const live=new Set(s.enemies.map(e=>e.id));
  for (const t of s.towers) {
    if (t.targetId!==null && !live.has(t.targetId)) t.targetId=null;
    if (t.beams.length) t.beams=t.beams.filter(v=>live.has(v.targetId));
  }
  const lost=!s.barn.acorns;
  return {lost,clearable:!lost && s.wave.cursor===s.wave.schedule.length && !s.wave.pendingChildren.length &&
    !s.enemies.length && !s.projectiles.length && !s.effects.length};
}
