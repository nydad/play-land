// 6.0.0 G3 hordes and sweeps (data/v6/waves.js HORDE; only a run with c.v6). Owner: THREAT. Nothing here is saved: a retry or a reload starts the wave
// over and the records with it. s.hordes (absent until a run meets its first horde) is the live list the HUD and the view read:
//   { id, wave, pathId, enemy, count, in, state, spawned, alive, killed, leaked }   state: 'waiting' | 'warned' | 'out' | 'over'; in: seconds to its first body.
// Events: hordeWarn, hordeStart, hordeSwept, sweep (docs/V6.md has the fields).
import { DT } from '../data/constants.js';
import { dustSpawn } from './dust.js';
import { sweptClean } from './combine.js';

// startWave: one record a horde group. `groups` are the groups the schedule was made from (a slot's g is an index into them).
export function hordesStart(c,wave,groups) {
  if (!c.v6) return;
  groups.forEach((g,i)=>{
    if (g.horde) (c.s.hordes??=[]).push({id:wave+':'+i,wave,pathId:g.path,enemy:g.enemy,count:g.count,in:g.delay,state:'waiting',spawned:0,alive:0,killed:0,leaked:0});
  });
}
export function hordesReset(c) { if (c.s.hordes) c.s.hordes.length=0; c.sweep=null; c.hordeMem=null; }
// What only `hordeSwept` tells, kept off the live list: how far along its road the horde came (`far`, 0-1) and its falls of the last sweepWindow s.
const memoryOf=(c,h)=>{ const all=c.hordeMem??=new Map(); let row=all.get(h.id); if (!row) all.set(h.id,row={far:0,rows:[],n:0,burst:0}); return row; };
// Every spawner tick of a wave that is sending animals: the clock to the first body and the warning.
export function hordesTick(c,wave,elapsed,groups) {
  for (const h of c.s.hordes) {
    if (h.wave!==wave || (h.state!=='waiting' && h.state!=='warned')) continue;
    h.in=Math.max(0,groups[Number(h.id.slice(h.id.indexOf(':')+1))].delay-elapsed);
    if (h.state==='waiting' && h.in<=c.v6.horde.warn) { h.state='warned'; c.emit('hordeWarn',{id:h.id,wave,pathId:h.pathId,enemy:h.enemy,count:h.count,in:h.in}); }
  }
}
export function hordeSpawned(c,wave,group,e) {
  const h=c.s.hordes?.find(row=>row.id===wave+':'+group);
  if (!h) return;
  c.mob.get(e).horde=h;
  const dust=dustSpawn(c,e);
  if (!h.spawned) { h.state='out'; h.in=0; c.emit('hordeStart',{id:h.id,wave,pathId:h.pathId,enemy:h.enemy,count:h.count,x:e.x,z:e.z,...(dust && {dust:true})}); }
  h.spawned++; h.alive++;
}
// A body of a horde left the field: felled (fell) or through the barn's door.
export function hordeLost(c,e,m,fell) {
  const h=m.horde;
  if (!h) return;
  h.alive--;
  const mem=memoryOf(c,h);
  mem.far=Math.max(mem.far,fell ? Math.min(1,e.d/m.route.length) : 1);
  if (fell) {
    h.killed++; h.firstT??=c.s.t;
    const span=Math.round(c.v6.horde.sweepWindow/DT), last=mem.rows.at(-1);
    if (last?.tick===c.tick) last.n++; else mem.rows.push({tick:c.tick,n:1});
    mem.n++;
    while (c.tick-mem.rows[0].tick>span) mem.n-=mem.rows.shift().n;
    mem.burst=Math.max(mem.burst,mem.n);
  } else h.leaked++;
  if (h.alive || h.spawned<h.count) return;
  h.state='over';
  const clean=h.killed>=h.count*c.v6.horde.sweepShare;
  c.emit('hordeSwept',{id:h.id,wave:h.wave,pathId:h.pathId,enemy:h.enemy,count:h.count,killed:h.killed,leaked:h.leaked,
    time:h.firstT===undefined ? 0 : c.s.t-h.firstT,far:mem.far,burst:mem.burst,clean,x:e.x,z:e.z});
  if (clean) sweptClean(c,h);
}
// The kills of the last HORDE.sweepWindow s are one sweep; passing a tier says so once until the sweep runs dry.
export function sweepKills(c,count,x,z) {
  const rule=c.v6.horde, sw=c.sweep??={rows:[],n:0,tier:0,best:0}, span=Math.round(rule.sweepWindow/DT);
  while (sw.rows.length && c.tick-sw.rows[0].tick>span) sw.n-=sw.rows.shift().count;
  if (!sw.n) sw.tier=0;
  sw.rows.push({tick:c.tick,count}); sw.n+=count; sw.best=Math.max(sw.best,sw.n);
  while (sw.tier<rule.tiers.length && sw.n>=rule.tiers[sw.tier]) { sw.tier++; c.emit('sweep',{count:sw.n,tier:sw.tier,x:x/count,z:z/count}); }
}
