// 6.0.0 the loss screen of a new run (docs/V6.md 8): what emptied the barn, the most points first, and one tip that follows from how the run was lost. Pure:
// screens.js draws it, tests/v6-hud.test.mjs reads it. An old run and the endless forest keep 4.0.0's list (by heads, with the counter line).
import {ENEMIES,tierName} from '../data/enemies.js';
import {DUST_TEXT, LOSS_TEXT,enemyName} from '../data/text.js';
import {strengthOf} from '../data/campaigns.js';
import {counterLine} from './briefing.js';
import {TOWERS} from '../data/towers.js';
import {roles} from './counters.js';

// A bite in the words a player reads: whole points, at least 1 (the rules keep the exact value).
export const wholeBite=bite=>Math.max(1,Math.round(bite || 0));
// The towers a board needs to hold a stage (docs/V6.md G1): 4 in stage 1, one more a stage, 8 from stage 5 on.
const WANTED=stage=>Math.min(8,3+stage);
// Acorns left over that would have mattered: at least this many, and at least this share of what the board cost.
export const SPARE={least:300,share:0.2};

// leaks: Map of species -> { count, bite (points it took), left (the most health a leader of it still had at the door, 0..1, null unknown) }.
export function lossRows(leaks,s,most=3) {
  return [...leaks].filter(([id,r])=>ENEMIES[id] && r.bite>0).sort((a,b)=>b[1].bite-a[1].bite || b[1].count-a[1].count).slice(0,most).map(([id,r])=>{
    // dust: when most of them came in a horde, the row says so (개미 떼, 까마귀 떼).
    const boss=!!ENEMIES[id].boss,own=enemyName(id,s,tierName(id,strengthOf(s))),name=!boss && r.horde>0.5*r.count ? DUST_TEXT.horde(own) : own;
    return {id,boss,title:name+(boss && r.count<2 ? '' : ' '+r.count+'마리')+' · 곳간 −'+wholeBite(r.bite),
      line:boss ? LOSS_TEXT.leader(r.left==null ? null : Math.max(1,Math.round(100*r.left))) : counterLine(id,s)};
  });
}
// Every open site is taken and the lost wave came mostly one way: the tower nearest the barn that is no answer to it, and the family that is the plainest one.
// { plotId, from, to } (family ids) or null.
const ANSWER={flying:'sling',swarm:'cannon',armored:'shroom',fast:'sling',hidden:'trap',tank:'mirror'};
const meets=(t,tag)=>tag==='flying' ? !!(TOWERS[t.type].branches[t.branch]?.air ?? TOWERS[t.type].air) : roles(t.type,t,t.branchId).strong.includes(tag);
export function lossSwap(leaks,s) {
  const open=s.plots?.filter(p=>p.open) ?? [];
  if(s.mode==='endless' || !open.length || open.some(p=>!p.towerId)) return null;
  const by=new Map();
  for(const [id,r] of leaks) for(const tag of Object.keys(ANSWER)) if(ENEMIES[id]?.traits.includes(tag)) by.set(tag,(by.get(tag) ?? 0)+r.bite);
  const [tag]=[...by].sort((a,b)=>b[1]-a[1])[0] ?? [];
  if(!tag) return null;
  const near=s.towers.filter(t=>!meets(t,tag) && t.type!==ANSWER[tag]).sort((a,b)=>Math.hypot(a.x-s.barn.x,a.z-s.barn.z)-Math.hypot(b.x-s.barn.x,b.z-s.barn.z));
  // (Of the three nearest, the family the board has most of: it is missed least.)
  const n=type=>s.towers.filter(t=>t.type===type).length,pick=near.slice(0,3).sort((a,b)=>n(b.type)-n(a.type))[0];
  return pick ? {plotId:pick.plotId,from:pick.type,to:ANSWER[tag]} : null;
}
export function lossTip(leaks,s) {
  const spent=s.towers.reduce((n,t)=>n+(t.invested || 0),0),spare=Math.floor(s.money || 0);
  if(spare>=Math.max(SPARE.least,SPARE.share*spent)) return LOSS_TEXT.spare(spare.toLocaleString('ko-KR'));
  const swap=lossSwap(leaks,s);
  if(swap) return LOSS_TEXT.swap(TOWERS[swap.from].name,TOWERS[swap.to].name);
  if(s.plots?.length && !s.plots.some(p=>p.open && !p.towerId)) return LOSS_TEXT.grow;
  if(s.towers.length<WANTED(s.chapter)) return LOSS_TEXT.few(s.towers.length);
  let all=0,boss=0,air=0,small=0;
  for(const [id,r] of leaks) {
    const e=ENEMIES[id];
    if(!e) continue;
    all+=r.bite;
    if(e.boss) boss+=r.bite;else if(e.traits.includes('flying')) air+=r.bite;else if(r.horde>0.5*r.count || ['ant','mouse'].includes(id)) small+=r.bite;
  }
  if(boss>=0.5*all) return LOSS_TEXT.boss;
  if(air>=0.4*all) return LOSS_TEXT.air;
  if(small>=0.4*all) return LOSS_TEXT.horde;
  return LOSS_TEXT.door;
}
