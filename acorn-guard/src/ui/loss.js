// 6.0.0 the loss screen of a new run (docs/V6.md 8): what emptied the barn, the most points first, and one tip that follows from how the run was lost. Pure:
// screens.js draws it, tests/v6-hud.test.mjs reads it. An old run and the endless forest keep 4.0.0's list (by heads, with the counter line).
import {ENEMIES,tierName} from '../data/enemies.js';
import {DUST_TEXT, LOSS_TEXT,enemyName} from '../data/text.js';
import {strengthOf} from '../data/campaigns.js';
import {counterLine} from './briefing.js';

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
export function lossTip(leaks,s) {
  const spent=s.towers.reduce((n,t)=>n+(t.invested || 0),0),spare=Math.floor(s.money || 0);
  if(spare>=Math.max(SPARE.least,SPARE.share*spent)) return LOSS_TEXT.spare(spare.toLocaleString('ko-KR'));
  if(s.towers.length<WANTED(s.chapter)) return LOSS_TEXT.few(s.towers.length);
  let all=0,boss=0,air=0,small=0;
  for(const [id,r] of leaks) {
    const e=ENEMIES[id];
    if(!e) continue;
    all+=r.bite;
    if(e.boss) boss+=r.bite;else if(e.traits.includes('flying')) air+=r.bite;else if(r.count>=20) small+=r.bite;
  }
  if(boss>=0.5*all) return LOSS_TEXT.boss;
  if(air>=0.4*all) return LOSS_TEXT.air;
  if(small>=0.4*all) return LOSS_TEXT.horde;
  return LOSS_TEXT.door;
}
