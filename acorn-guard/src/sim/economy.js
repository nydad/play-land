import { ruleKill } from './rulecards.js';
import { COIN, CRATE, DT, ENDLESS, WAVE, PERK_RULE as R, DIFFICULTY, FEVER, LUCK, SLOT, STATUS, TOAD } from '../data/constants.js';
import { ENEMIES, TIERS, TRANSFORMS, tierOf } from '../data/enemies.js';
import { AFFIXES, WANTED } from '../data/omens.js';
import { LATE, isLate } from '../data/late.js';
import { ENDLESS_PAY } from '../data/endless-pay.js';
import { omenFx } from './omen.js';
import { newId, earnMoney, bump, random, dist2, walkable, dec } from './world.js';
import { removeEnemy, spawn, queueReinforcements, waveHp, waveAdapt, endlessPay } from './enemies.js';
import { payload, areaHit, poison, charge } from './combat.js';
import { stat } from './perks.js';
import { reconcilePrices, towerMemory } from './towers.js';
import { onKill, lethalVenom } from './awaken.js';
import { BUFF_KEYS, addBuff, buffRoom, killFever, rollSlot, slotRule, startFever } from './luck.js';
import { markBonus, marking } from './hunt.js';
import { atStage } from '../data/v6/index.js';
import { strengthOf } from '../data/campaigns.js';
import { hordeLost, rout, sweepKills } from './horde.js';
import { firstGlobal } from './waves.js';
import { doorHolds, doorSaved, holdPay } from './hands.js';
import { wildLost } from './wild/index.js';

export function drop(c,x,z,amount,goldChance,loot=false,lucky=false,height=0.25) {
  if (amount<=0) return 0;
  const count=c.s.coins.length>COIN.compact?1:Math.min(amount,1+Math.floor(random(c)*COIN.pieces));
  const base=Math.floor(amount/count), extra=amount%count, ids=[];
  let value=0;
  for (let i=0;i<count;i++) {
    const goldPiece=goldChance>0 && random(c)<goldChance;
    const q={ id:newId(c),x,y:height,z,value:(base+Number(i<extra))*(goldPiece?COIN.goldMul:1),golden:lucky||goldPiece,loot,age:0,state:'air' };
    const a=random(c)*Math.PI*2,speed=0.8+random(c)*1.4;
    c.coinMem.set(q,{ vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:3+random(c)*1.5,bounces:0,flight:0,claimed:false,restSince:0 });
    c.s.coins.push(q); ids.push(q.id); value+=q.value;
  }
  c.emit('coinSpawn',{ids,x,z,value}); return value;
}
export function clearBonus(c,index) {
  return Math.floor((COIN.waveBase+COIN.waveStep*Math.min(index,ENDLESS.maxRewardIndex))*(c.v6?.curve.clearBonus ?? 1)*stat(c,'eco','waveBonus',1)+1e-9)+(c.v6 ? giftPart(c,index) : 0);
}
// 6.0.0 the part of the stage's gift that the wave `index` brings when it is cleared (data/v6/curve.js giftSpread).
function giftPart(c,index) {
  const spread=c.v6.curve.giftSpread, first=firstGlobal(c);
  return spread && c.s.mode==='story' ? Math.round((c.data.CHAPTERS[c.s.chapter-1].gift ?? 0)*(spread[index-first+1] ?? 0)) : 0;
}
// The gift's parts that the waves still walking have yet to bring (checkpoint.js capture: a retry of the next wave would never see them).
export const giftOwed=c=>c.s.wave.running.reduce((n,row)=>n+giftPart(c,row.globalIndex),0);
const multiKillTicks=Math.round(WAVE.multiKillTime/DT);
function recordKills(c,count,x,z) {
  const recent=c.killWindow;
  // One position sum per occupied tick. A cone or chain can kill a whole group this tick.
  while (recent.length && c.tick-recent[0].tick>multiKillTicks) recent.shift();
  recent.push({tick:c.tick,count,x,z});
  if (c.lastMultiKillTick!==null && c.tick-c.lastMultiKillTick<multiKillTicks) return;
  for (let i=0;i<recent.length-1;i++) {
    count+=recent[i].count; x+=recent[i].x; z+=recent[i].z;
  }
  if (count>=WAVE.multiKillMin) {
    c.emit('multiKill',{count,x:x/count,z:z/count});
    c.lastMultiKillTick=c.tick; recent.length=0;
  }
}
// Ordinary kill proceeds, before luck and fever. Also used to budget practice purchases.
export function baseBounty(c,type,wave,elite,coinValue,tier=tierOf(type,strengthOf(c.s))) {
  const a=ENEMIES[type], stage=c.s.chapter;
  // 3.1.8 굶주림 and 풍년: the stage's omen pays its animals' kills more (a leader's bounty stays what it was). 3.2.0: the rule of the animal's wave.
  // 3.2.5 the endless forest holds the linear rise where it starts and pays for the forest's growth instead (the last term).
  const rise=c.s.mode==='endless' ? Math.min(wave-1,ENDLESS.offset) : Math.min(wave-1,ENDLESS.maxRewardIndex);
  return a.coin*TIERS[tier].coin*(1+COIN.growth*rise)*
    DIFFICULTY[c.s.difficulty].coin*c.data.TUNING.coinMul[stage-1]*coinValue*(elite?WAVE.eliteCoin:1)*(a.boss ? 1 : omenFx(c,wave)?.coin ?? 1)*
    // 3.2.3 the endless forest pays more as it grows; 3.4.0 the whole growth only to endless wave 31, then half of each later wave's
    // (enemies.endlessPay, data/endless-pay.js; owner: "몇억씩나와 120탄넘어가니까"). The story never reads it.
    (c.s.mode==='endless' ? endlessPay(wave) : 1);
}
export function deaths(c) {
  const s=c.s;
  let count=0,x=0,z=0;
  for (let i=0;i<c.deaths.length;i++) {
    const e=c.deaths[i], m=c.mob.get(e), a=ENEMIES[e.type];
    if (m.dead) continue;
    removeEnemy(c,e);
    if (m.horde) hordeLost(c,e,m,true);
    if (m.wild!==undefined) wildLost(c,e,m,true);   // wild
    // v3.1.7 a frost fox's look-alike pays nothing and is no kill: it only vanishes (no random draw, no stats, no fever).
    if (e.decoy) { c.emit('kill',{id:e.id,enemy:e.type,x:e.x,y:e.y,z:e.z,elite:false,boss:false,decoy:true,value:0,by:m.lastBy,towerId:null}); continue; }
    const mod=c.waveById.get(e.wave).mod;
    // 3.6.0 겨울 황금 두꺼비: a slick toad the hero caught (catchToads) pays TOAD.catchMul times its bounty (a king TOAD.king times that again) at
    // the hero's feet, with no tier roll (no random draw for it) and no 'jackpot': the catch is its own event (toadCatch). The rest is a kill's.
    if (m.caught) {
      const amount=catchToad(c,e,mod);
      bump(s.stats,'kills'); bump(s.stats.chapterStats,'kills'); s.hero.xp+=a.xp;
      c.emit('kill',{id:e.id,enemy:e.type,x:e.x,y:e.y,z:e.z,elite:false,boss:false,value:amount,by:'hero',towerId:null,caught:true});
      c.emit('toadCatch',{id:e.id,x:e.x,z:e.z,amount,king:!!e.king});
      killFever(c,1);
      count++; x+=e.x; z+=e.z;
      combo(c);
      continue;
    }
    // Kill values stay fractional (§20.D D14): each species carries its remainder, so a cheap swarm
    // is not floored at one acorn per body.
    // 3.5.0 지렁이: a piece pays and teaches its share of the worm (a half 1/2, a quarter 1/4: four quarters are one worm), and fills the fever gauge
    // and rolls the 연쇄 폭발 card by it; of an awakened tower's kill follow-ups only the first body's (not a twin, splitWorm) counts.
    const piece=e.gen ? 0.5**e.gen : 1;
    // 3.6.0 겨울 대장 넷이 숲으로: a winter leader in an endless seat pays the seat's bounty (data/endless-leaders.js), so the wave pays what it did.
    // 3.8.0 봄숲: a 2부 animal pays by its head's length too (m.coinScale, spawn: forest.js headScale).
    const exact=baseBounty(c,m.seat ?? e.type,e.wave,e.elite,stat(c,'eco','coinValue',1),e.tier??0)*piece*(m.coinScale ?? 1);
    // v2: a boss pays its fixed bounty (a jackpot tier on a boss could fund a whole chapter). The roll
    // is still drawn so every other outcome keeps its place in the stream.
    const roll=random(c);
    const tier=e.boss || c.data.jackpots===false ? null :roll<LUCK.megaChance?'mega':roll<LUCK.megaChance+c.goldChance?'gold':null;
    const held=c.v6 && m.held ? holdPay(c,m) : 1;   // 6.0.0 길막 (sim/hands.js)
    const waveMul=(mod==='rush'?1.3:mod==='gold'?2:mod==='surge'?WAVE.surgeCoin:1)*held;
    const carry=c.coinCarry??=Object.create(null);
    const total=exact*waveMul*(s.fever.t?FEVER.coins:1)*(tier==='mega'?LUCK.megaCoins:tier==='gold'?LUCK.goldCoins:1)+(carry[e.type]??0);
    const amount=Math.floor(total+1e-9);
    carry[e.type]=Math.min(1-1e-9,Math.max(0,total-amount));
    const value=drop(c,e.x,e.z,amount,0,false,!!tier)+drop(c,e.x,e.z,Math.floor(e.pouch*COIN.recovery),0,true);
    bump(s.stats,'kills'); bump(s.stats.chapterStats,'kills'); s.hero.xp+=a.xp*piece;
    const t=c.towerById.get(m.lastTower);
    if (t) {
      bump(t,'kills');
      const memory=towerMemory(c,t);
      if (memory.chapterKills!==null) bump(memory,'chapterKills');
      // 3.1.5: an awakened burst or prism tower's kill has its own follow-up (sim/awaken.js).
      if (memory.base.ability!==null && memory.base.ability.kill && !m.twin) onKill(c,t,memory,memory.base.ability,e,m);
    }
    c.emit('kill',{id:e.id,enemy:e.type,x:e.x,y:e.y,z:e.z,elite:e.elite,boss:e.boss,value,by:m.lastBy,towerId:t?.id??null,...(held>1 && {paid:held})});
    if (c.v6 && e.gnaw!==undefined) doorSaved(c,e,m);
    if (tier) c.emit('jackpot',{x:e.x,z:e.z,amount,tier});
    if (e.type==='toad') c.emit('jackpot',{x:e.x,z:e.z,amount,tier:'toad'});
    if (!m.routed) killFever(c,piece);   // (6.0.0 routed: the last leader took it with him, sim/finale.js)
    if (c.ruled && !m.routed) ruleKill(c,e,m);   // 6.0.0 the rule cards (sim/rulecards.js)
    count++; x+=e.x; z+=e.z;
    if (TRANSFORMS[e.type]) {
      spawn(c,TRANSFORMS[e.type],e.pathId,e.wave,false,e.d,m.lateral,'transform',e.id);
      queueReinforcements(c,e.wave,TRANSFORMS[e.type],e.pathId,a.ability.children-1,'transform');
    }
    // v3.1.8 정예 특성 분열: the elite's litter runs on from where it fell. 현상수배: a wanted elite felled before its escape distance pays out.
    if (m.affix==='split') splitUp(c,e,m);
    if (e.wanted===true) wantedPayout(c,e);
    if (e.boss && s.mode==='endless' && s.barn.hp>0) s.barn.hp=Math.min(s.barn.maxHp,s.barn.hp+ENDLESS.heal);
    // 3.6.0 대장 사냥 표식: from endless wave 25 a felled leader (a look-alike went above) also leaves its mark (sim/hunt.js).
    if (e.boss && c.v6) rout(c,e);
    if (e.boss && marking(s,e.wave)) markLeader(c,e,m);
    if (e.poison && m.pool.lethal!==null) lethalVenom(c,e,m);
    if (c.special.plague && e.poison) {
      const pool=m.pool;
      for (const other of c.grid.near(e.x,e.z,R.plagueR,c.effects)) if (other.hp>0) {
        // v34 balance: the 독 퍼짐 card's venom carries no hornet either, so 치명 독 spreads one generation with the card too.
        poison(c,other,R.plagueStacks*c.special.plague,pool.dps,pool.max,pool.shred,pool.owner,pool.melt,STATUS.poisonTime);
      }
    }
    if (c.special.chainPop && !m.routed && random(c)<Math.min(1,R.popChance*c.special.chainPop)*piece) {
      const p=payload(c,m.lastTower??(m.lastBy==='hero'?'hero':null),null,null,R.popDmg*waveHp(c,e.wave)*waveAdapt(c,e.wave),'blast',true,'pop');
      p.splash=R.popR; areaHit(c,e.x,e.z,p,'pop',true);
    }
    combo(c);
  }
  c.deaths.length=0;
  if (count) { recordKills(c,count,x,z); if (c.v6) sweepKills(c,count,x,z); }
  return count;
}
function combo(c) {
  const s=c.s;
  bump(s.stats,'combo'); c.comboT=WAVE.comboTime; s.stats.bestCombo=Math.max(s.stats.combo,s.stats.bestCombo);
  if (WAVE.milestones.includes(s.stats.combo)) c.emit('combo',{count:s.stats.combo});
}
// The acorns a caught toad pours at the hero's feet (a CRATE.shower of handfuls, pourAcorns): its bounty at the wave's acorn rule (a gold, rush or
// surge wave's factor), times TOAD.catchMul, times TOAD.king for a king. Fever does not double it.
function catchToad(c,e,mod) {
  const waveMul=mod==='rush'?1.3:mod==='gold'?2:mod==='surge'?WAVE.surgeCoin:1;
  const amount=Math.max(1,Math.floor(baseBounty(c,'toad',e.wave,false,stat(c,'eco','coinValue',1),0)*waveMul*TOAD.catchMul*(e.king ? TOAD.king : 1)+1e-9));
  pourAcorns(c,amount,false);
  return amount;
}
// 3.6.0 겨울 황금 두꺼비: the hero catches a slick toad (sim/enemies.js spawn) by coming within TOAD.catchR m plus its size, mid-leap too. Run right
// after moveEnemies; deaths() pays it. Reads only the short list of slick toads (c.toads), not the whole field.
export function catchToads(c) {
  const toads=c.toads;
  if (!toads.length) return;
  const h=c.s.hero;
  for (let i=0;i<toads.length;i++) {
    const e=toads[i], r=TOAD.catchR+e.size, m=c.mob.get(e);
    // One that reached where it turns home this tick is gone (leaks), whoever stands there.
    if (e.hp<=0 || e.d>=m.home || dist2(e,h)>r*r) continue;
    m.caught=true; m.lastBy='hero'; m.lastTower=null; e.hp=0; c.deaths.push(e);
  }
}
// 분열: AFFIXES.split.children small animals leave the body, side by side on the road it was on (no random draw).
function splitUp(c,e,m) {
  const row=AFFIXES.split;
  // 3.1.9: the children need room on the field like every other body (stage-check read 302 animals when a crowned split fell in a crowd).
  for (let k=0;k<row.children && c.s.enemies.length<WAVE.fieldLimit;k++) spawn(c,row.child,e.pathId,e.wave,false,e.d,m.lateral+(k-(row.children-1)/2)*0.45,'split');
  c.emit('split',{id:e.id,x:e.x,z:e.z,count:row.children});
}
// 3.6.0 대장 사냥 표식 (a measurement: past endless wave 120 a ladybug's heal on a leader cancels most of the board's damage, and a leaking bear
// ends the run): one more mark on the run (s.endless.marks, made at the first: every leader takes ENDLESS_PAY.mark.boss more a mark, sim/combat.js
// hit), the slot machine's fever prize (ENDLESS_PAY.mark.fever s; a longer fever running keeps its time) and its 'ult' prize (the hero's whole
// gauge, fillUlt). No random draw: the run's stream is untouched. The barn's ENDLESS.heal above stays. bonus: the share every leader now takes more.
// 3.6.0 빠른 사냥: a leader that falls with more than ENDLESS_PAY.mark.quickRoad of its road ahead of it (its HUD record's road, written every tick by
// moveEnemies) leaves ENDLESS_PAY.mark.quick marks instead of one; the fever and the gauge still come once. The event says so (quick, add) and names
// the leader (id: the HUD's beat for that row, ui/boss-hud.js quick).
function markLeader(c,e,m) {
  const s=c.s, quick=(m.hud?.road ?? 0)>ENDLESS_PAY.mark.quickRoad, add=quick ? ENDLESS_PAY.mark.quick : 1;
  const marks=s.endless.marks=(s.endless.marks??0)+add;
  startFever(c,Math.max(ENDLESS_PAY.mark.fever,s.fever.t));
  fillUlt(c);
  c.emit('leaderMark',{marks,bonus:markBonus(s),enemy:e.type,id:e.id,x:e.x,z:e.z,...(quick && { quick:true,add })});
}
// The slot machine's 'ult' prize (and 3.6.0 a leader's mark): the hero's whole gauge. While the hero casts, the gauge does not fill (combat.charge),
// so the cast keeps it for its end (combat.finishCast; a checkpoint taken meanwhile counts it).
function fillUlt(c) {
  if (c.s.hero.casting) c.cast.crateCharge=1;
  else charge(c,1);
}
// 현상수배: WANTED.purse times a crate's normal purse as an acorn rain around the hero, and every hero skill ready (a big crate's ult prize).
// Deterministic: no slot roll, and the amount is a function of the wave and the stage alone.
function wantedPayout(c,e) {
  const amount=Math.max(1,Math.round(cratePurse(c,e.wave)*WANTED.purse));
  pourAcorns(c,amount,true);
  readySkills(c);
  c.emit('wantedKill',{id:e.id,x:e.x,z:e.z,amount});
}
// 3.6.0 (the measurement: a leaking bear ended an endless run outright, however full the barn): in the endless forest the bear that reaches the
// barn bites ENDLESS_PAY.bearBite and the run goes on unless that empties the barn. The story keeps its rule: the bear reaches the barn, the stage is lost.
const endlessBear=(s,e)=>e.type==='bear' && s.mode==='endless';
// 6.0.0 (data/v6/threat.js bossBite): a leader at the door bites by the health it has left; 1 on 4.0.0's rules.
function bossBiteShare(c,e) {
  const row=c.v6?.threat.bossBite;
  return row && e.boss ? row.min+((row.max ?? 1)-row.min)*Math.min(1,Math.max(0,e.hp/e.maxHp))**row.power : 1;
}
const bearBites=(c,e)=>e.type==='bear' ? c.v6?.threat.bossBite?.bear : undefined;
// The points body e takes off the barn if it bites now.
// Crowned elites bite harder. 3.5.0 오소리: one that dug through (guests.guestMove) breaks out under the barn and bites `breach`, with the
// stage's bite rules below on top; its leak says so (`breach`: the view sends no runner across the yard, the UI tells the first one).
// 3.6.0 끝없는 숲의 곰: in the endless forest the bear bites ENDLESS_PAY.bearBite (its species bites nothing: in the story it ends the run).
// v3.1.8 굶주림: a leaking animal (not a leader) bites the stage's omen times as hard.
// v3.1.9 the late stages' bites (late.js LATE.bite): what a leaked animal and a leaked leader cost there.
// 3.5.0 지렁이: a piece bites its share of the worm (deaths: it pays its share too).
export function biteOf(c,e) {
  const s=c.s;
  const baseBite=e.breach ? ENEMIES.badger.ability.breach : endlessBear(s,e) ? ENDLESS_PAY.bearBite : bearBites(c,e) ??
    c.data.CHAPTERS?.[s.chapter-1]?.barnBites?.[e.type] ?? ENEMIES[e.type].bite;
  const winter=s.mode==='story' && (c.rules?.late ?? true) && isLate(s.chapter) ? (e.boss ? LATE.bite.leader[e.type] ?? 1 : LATE.bite.animal) : 1;
  const six=!e.boss && c.v6?.threat.bite, small=six ? atStage(six[s.run.campaign ?? 'winter'],s.chapter) : 1;   // 6.0.0: more of them get through, each costs less
  const kind=six ? c.v6.threat.biteKind : null, own=kind && s.chapter>=kind.from ? kind.of[e.type] ?? 1 : 1;
  return small*own*baseBite*bossBiteShare(c,e)*(e.elite?WAVE.eliteBite:1)*(e.boss ? 1 : omenFx(c,e.wave)?.bite ?? 1)*winter*(c.barnDamage??1)*(e.gen ? 0.5**e.gen : 1);
}
export function leaks(c) {
  const s=c.s;
  let fatalBoss=null,keep=0;
  for (const e of s.enemies) {
    if (e.hp<=0) continue;
    // 3.6.0 a slick golden toad's walk ends where it turns home (sim/enemies.js spawn, m.home), before the trunk to the barn.
    if (!c.finale && !fatalBoss && (s.barn.hp>0 || e.type==='bear') && e.d>=(e.slick ? c.mob.get(e).home : c.paths.get(e.pathId).length)) {
      const mob=c.mob.get(e);
      if (c.v6 && doorHolds(c,e,mob)) { s.enemies[keep++]=e; continue; }   // 6.0.0 문 앞 3초: it gnaws first (sim/hands.js)
      removeEnemy(c,e);
      if (mob.horde) hordeLost(c,e,mob,false);
      if (mob.wild!==undefined) wildLost(c,e,mob,false);   // wild
      // v3.1.7 a look-alike has no bite: it reaches the door and is gone.
      if (e.decoy) { c.emit('decoyGone',{id:e.id,x:e.x,z:e.z}); continue; }
      // 3.6.0 a slick golden toad the hero did not catch hops home from where it turned: no bite, no leak counted (as the old toad's bite 0).
      if (e.slick) { c.emit('toadEscape',{id:e.id,x:e.x,z:e.z}); continue; }
      // 3.5.0 review: the breakout is said here, where it bites (guests.guestMove): a badger felled in its breakout tick is a kill, not a breach.
      if (e.breach) c.emit('breach',{id:e.id,x:e.x,z:e.z,pathId:e.pathId});
      const bite=biteOf(c,e);
      if (c.v6 && e.type==='toad' && !bite) c.emit('toadEscape',{id:e.id,x:e.x,z:e.z,plain:true});   // 6.0.0: the purse that got away is said
      if (bite || e.boss) { bump(s.stats,'leaks'); bump(s.stats.chapterStats,'leaks'); }
      if (bite) {
        const before=s.barn.hp;
        s.barn.hp=Math.max(0,before-bite); s.barn.hitT=0;
        // A flying leak points the next hints at the sky lane it came down (v2, not persisted).
        if (e.flying && !e.boss) c.airLeak={t:s.t,path:e.pathId};
        c.emit('leak',{id:e.id,enemy:e.type,bite,hp:s.barn.hp,...(e.breach && { breach:true }),...(mob.horde && { horde:true }),...(c.v6?.feel && { pathId:e.pathId })});   // feel: the road it came by
        if (before>=WAVE.barnLow && s.barn.hp<WAVE.barnLow) c.emit('barnLow',{hp:s.barn.hp});
      }
      if (e.boss) {
        if ((e.type==='bear' && !endlessBear(s,e) && bearBites(c,e)===undefined) || s.barn.hp===0) fatalBoss={id:e.id,type:e.type,bite};
        else c.emit('bossLeak',{id:e.id,enemy:e.type,bite,lost:false});
      }
    } else s.enemies[keep++]=e;
  }
  s.enemies.length=keep;
  if (fatalBoss || s.barn.hp<=0) {
    c.phase('lost');
    if (fatalBoss) c.emit('bossLeak',{id:fatalBoss.id,enemy:fatalBoss.type,bite:fatalBoss.bite,lost:true});
    c.emit('lost',{chapter:s.chapter,globalIndex:s.wave.latest,reason:fatalBoss?.type==='bear'?'boss':'barn'});
    return true;
  }
  return false;
}
function pickup(c,q) {
  c.streak=c.pickT?c.streak+1:1; c.pickT=COIN.streak;
  earnMoney(c, q.value); bump(c.s.stats,'collected',q.value); bump(c.s.stats.chapterStats,'collected',q.value);
  c.emit('coinPick',{value:q.value,x:q.x,z:q.z,golden:q.golden,streak:c.streak});
}
function stealable(c,q) {
  return q.state==='rest' && !q.loot && !c.coinMem.get(q).claimed;
}
function steal(c,e,m) {
  const crow=e.type==='crowking', r=crow?ENEMIES.crowking.ability.radius:COIN.theftR;
  if (crow && !m.swoop || !crow && m.pouchCount>=COIN.pouch) return 0;
  m.swoop=false;
  let coins=c.coinGrid.near(e.x,e.z,r,c.coinsNear);
  if (crow) {
    let best=null,score=0;
    for (const q of coins) if (stealable(c,q)) {
      let sum=0;
      for (const other of c.coinGrid.near(q.x,q.z,COIN.theftR,c.neighbors)) {
        if (stealable(c,other) && dist2(e,other)<=r*r) sum+=other.value;
      }
      if (sum>score || (sum===score && best && q.id<best.id)) { best=q; score=sum; }
    }
    if (!best) return 0;
    coins=c.coinGrid.near(best.x,best.z,COIN.theftR,c.coinsNear);
  }
  let value=0,count=0;
  for (const q of coins) {
    if (!stealable(c,q)||dist2(e,q)>r*r) continue;
    value+=q.value; count++; c.coinMem.get(q).claimed=true; m.pouchCount++;
    if (!crow && m.pouchCount>=COIN.pouch) break;
  }
  if (count) { e.pouch+=value; bump(c.s.stats,'stolen',value); c.emit('coinSteal',{thiefId:e.id,value,count}); }
  return count;
}
export function coins(c) {
  const s=c.s, h=s.hero, grid=c.coinGrid;
  grid.clear(); c.pickT=dec(c.pickT,DT);
  const landed=c.coinsLanded??=[];
  let landedCount=0, claimed=0;
  for (let i=0;i<s.coins.length;i++) {
    const q=s.coins[i];
    const m=c.coinMem.get(q); q.age+=DT;
    if (q.state==='air') {
      m.vy-=DT*COIN.gravity; q.y+=m.vy*DT; q.x+=m.vx*DT; q.z+=m.vz*DT;
      if (q.y<=0.1 && m.vy<0) {
        q.y=0.1;
        if (++m.bounces>COIN.bounces) { q.state='rest'; m.restSince=q.age; landed[landedCount++]=q; continue; }
        m.vy*=-COIN.restitution; m.vx*=COIN.friction; m.vz*=COIN.friction;
      }
    }
    if (q.state!=='magnet') grid.add(q);
  }
  // Pieces that came to rest this tick look for a pile among everything already on the ground.
  landed.length=landedCount;
  for (let i=0;i<landedCount;i++) {
    if (pile(c,landed[i],grid)) claimed++;
    else grid.add(landed[i]);
  }
  const inReach=grid.near(h.x,h.z,h.magnetR,c.coinsNear);
  for (let i=0;i<inReach.length;i++) inReach[i].state='magnet';
  for (let i=0;i<s.coins.length;i++) {
    const q=s.coins[i];
    if (q.state!=='magnet') continue;
    const m=c.coinMem.get(q); m.flight+=DT;
    const dx=h.x-q.x,dy=0.55-q.y,dz=h.z-q.z,d=Math.hypot(dx,dy,dz);
    const step=DT*(COIN.magnetSpeed+COIN.magnetAccel*m.flight);
    if (d<=step+0.12 || m.flight>=COIN.magnetTime) { m.claimed=true; claimed++; pickup(c,q); }
    else { q.x+=dx*step/d; q.z+=dz*step/d; q.y+=dy*step/d; }
  }
  for (let i=0;i<s.enemies.length;i++) {
    const e=s.enemies[i];
    if (e.type!=='raccoon' && e.type!=='crowking') continue;
    const m=c.mob.get(e);
    if (s.coins.length) claimed+=steal(c,e,m); else m.swoop=false;
  }
  // v2.1: nothing expires. Claimed pieces (picked up, stolen or joined to a pile) leave the list.
  if (!claimed) return;
  let keep=0;
  for (let i=0;i<s.coins.length;i++) {
    const q=s.coins[i];
    if (!c.coinMem.get(q).claimed) s.coins[keep++]=q;
  }
  s.coins.length=keep;
}
// A piece that lands beside a resting pile of the same kind joins it: one body per COIN.pileR, so a long
// wave leaves heaps on the road instead of thousands of bodies. Older pieces sit earlier in the list.
function pile(c,q,grid) {
  for (const other of grid.near(q.x,q.z,COIN.pileR,c.coinsNear)) {
    if (other.state!=='rest' || other.loot!==q.loot || c.coinMem.get(other).claimed) continue;
    other.value+=q.value; other.golden||=q.golden; c.coinMem.get(q).claimed=true; return true;
  }
  return false;
}
export function vacuum(c) {
  let total=0;
  for (const q of c.s.coins) total+=q.value;
  c.s.coins.length=0; earnMoney(c, total); bump(c.s.stats,'collected',total); bump(c.s.stats.chapterStats,'collected',total);
  return total;
}
// The wait to the next supply crate, counted only while a wave is out. The first crate of a run comes sooner.
export function crateInterval(c,first=false) {
  const [min,max]=first ? [CRATE.firstMin,CRATE.firstMax] : [CRATE.minTime,CRATE.maxTime];
  return min+random(c)*(max-min);
}
function scatter(c,amount,rain) {
  const angle=random(c)*Math.PI*2, radius=Math.sqrt(random(c))*(rain?3.5:2);
  const {x,z}=c.s.hero;
  drop(c,x+radius*Math.cos(angle),z+radius*Math.sin(angle),amount,0,false,false,rain?5:0.6);
}
const rainTicks=Math.round(CRATE.rainTime/DT), rainPeriod=Math.round(CRATE.rainInterval/DT);
// 3.0.9: a normal acorn prize is CRATE.purse acorns per wave number at the stage's coin scale (TUNING.coinMul), so a purse
// keeps pace with what a wave pays (see CRATE). The most a crate can ever pay at once is the big purse.
export function cratePurse(c,wave,chapter=c.s.chapter) {
  const mul=c.data.TUNING.coinMul, scale=mul?.[Math.min(mul.length,chapter)-1]??1;
  return Math.max(1,Math.round(CRATE.purse*Math.max(1,Math.min(wave,ENDLESS.maxRewardIndex))*scale*(c.v6?.curve.crate ?? 1)));
}
// 3.6.0: a 777 with every buff at its cap pours SLOT.jackpotPurse plus SLOT.cappedPurse for each of the four (openCrate), the most a crate pays.
export const crateMaxPurse=(c,wave,chapter)=>cratePurse(c,wave,chapter)*Math.max(CRATE.bigMul,SLOT.jackpotPurse+BUFF_KEYS.length*SLOT.cappedPurse);
export function validRain(rain,purse) {
  if (rain===null) return true;
  return Number.isInteger(rain.ticks) && rain.ticks>=1 && rain.ticks<=rainTicks &&
    Number.isSafeInteger(rain.remaining) && rain.remaining>=0 && rain.remaining<=purse &&
    (rain.remaining===0 || rain.ticks>=rainPeriod);
}
function tickRain(c) {
  const rain=c.rain;
  if (rain.ticks%rainPeriod===0) {
    const remainingDrops=rain.ticks/rainPeriod;
    const amount=Math.ceil(rain.remaining/remainingDrops);
    scatter(c,amount,true);
    rain.remaining-=amount;
  }
  if (--rain.ticks===0) c.rain=null;
}
// A shower pops out at the hero's feet in CRATE.shower handfuls; a rain falls around him for CRATE.rainTime s (a second rain
// cannot start while one falls, it pops out as a shower instead).
function pourAcorns(c,total,rain) {
  if (rain && !c.rain) { c.rain={ticks:rainTicks,remaining:total}; tickRain(c); return; }
  const n=CRATE.shower;
  for (let i=0;i<n;i++) scatter(c,Math.floor(total/n)+Number(i<total%n),false);
}
const SKILL_COOLDOWNS=[['honeyCd','honeyReady'],['rallyCd','rallyReady']];
// Every hero skill that is cooling down is ready now (a big crate's ult prize, and 현상수배's payout).
function readySkills(c) {
  for (const [field,ready] of SKILL_COOLDOWNS) if (c.s.hero[field]>0) { c.s.hero[field]=0; c.emit(ready,{}); }
}
// Opens the slot: draws tier and symbol (luck.js rollSlot), pays it at once and tells the UI what the reels land on.
// prizes: what really arrived, [{kind,amount}] (a capped buff pays only its remaining room).
// 3.6.0 under luck.js slotRule a 777 never dries up: each buff already at its cap before the jackpot turns into SLOT.cappedPurse more purses of
// acorns (2 to 4 purses in all); `capped` (event only) says how many, for the slot's line.
// 3.7.0: a pulled crate (pullCrate) carries its slot floor or forced tier to the roll.
function openCrate(c,q) {
  const s=c.s, {tier,mul,symbol,reel}=rollSlot(c,{floor:q.floor,force:q.force}), purse=cratePurse(c,s.wave.latest), prizes=[];
  let capped=0;
  const buff=(key,size)=>{ const amount=addBuff(c,key,size); if (amount>0) prizes.push({kind:key,amount}); };
  const acorns=(count,rain)=>{ pourAcorns(c,count,rain); prizes.push({kind:'acorns',amount:count}); };
  const fever=duration=>{ startFever(c,duration); prizes.push({kind:'fever',amount:duration}); };
  switch (symbol) {
    case 'acorns': acorns(purse*(mul>1 ? CRATE.bigMul : 1),mul>1); break;
    case 'dmg': case 'rate': case 'range': case 'cheap': buff(symbol,SLOT.size[symbol]*mul); break;
    case 'fever': fever(SLOT.feverTime*mul); break;
    case 'ult':
      fillUlt(c);
      prizes.push({kind:'ult',amount:1});
      // A big one readies every hero skill too.
      if (mul>1) {
        readySkills(c);
        prizes.push({kind:'skills',amount:1});
      }
      break;
    case 'jackpot':
      if (slotRule(c)) for (const key of BUFF_KEYS) if (!(buffRoom(c,key)>0)) capped++;
      for (const key of BUFF_KEYS) buff(key,SLOT.size[key]);
      fever(SLOT.feverTime);
      acorns(Math.round(purse*(SLOT.jackpotPurse+capped*SLOT.cappedPurse)),true);
      break;
  }
  if (prizes.some(p=>p.kind==='cheap')) reconcilePrices(c);
  const amount=symbol==='jackpot' ? prizes.find(p=>p.kind==='acorns').amount : prizes[0]?.amount??0;
  c.emit('crateRoll',{id:q.id,result:symbol,tier,reel,prizes,...(capped && {capped})});
  c.emit('crateOpen',{id:q.id,reward:symbol,tier,amount});
}
// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F6, F11): a supply crate dropped now near (x, z), on the open crate spot nearest it (the spots crates() may
// use, the first of equals in the map's order: no random draw), lying ttlMul times as long. floor: its slot tier is at least this one; force: the
// tier it lands on (sim/luck.js rollSlot). A pull (a leader's second break) is the next scheduled crate come early: the crate clock starts again
// from here with the one draw a scheduled drop makes, so the next one is a whole wait away. An extra one (the festival's) leaves the clock alone.
// Returns the crate, or null when no spot is open.
export function pullCrate(c,{x,z,floor=null,force=null,extra=false,ttlMul=1}={}) {
  const s=c.s, spots=c.data.MAP.crateSpots;
  let spot=null,best=Infinity;
  for (const p of spots) {
    if (p.chapter>s.chapter || dist2(p,s.barn)>CRATE.range**2 || !walkable(c,p.x,p.z)) continue;
    const d=(p.x-x)**2+(p.z-z)**2;
    if (d<best) { best=d; spot=p; }
  }
  if (!spot) return null;
  const q={id:newId(c),x:spot.x,y:6,z:spot.z,ttl:CRATE.ttl*ttlMul,landed:false,...(floor && {floor}),...(force && {force})};
  s.crates.push(q); c.emit('crateDrop',{id:q.id,x:q.x,z:q.z,ttl:q.ttl});
  if (!extra) c.crateT=crateInterval(c);
  return q;
}
export function crates(c) {
  const s=c.s;
  if (c.rain && s.phase!=='chapterClear' && !c.replayCountdown) tickRain(c);
  if (s.wave.running.length && !(c.crateT=dec(c.crateT,DT))) {
    c.crateT=crateInterval(c);
    // (6.0.0: never so near the barn that its roof hides it.)
    const spots=c.data.MAP.crateSpots.filter(p=>p.chapter<=s.chapter && dist2(p,s.barn)<=CRATE.range**2 && (!c.v6?.curve.crateClear || dist2(p,s.barn)>=c.v6.curve.crateClear**2) && walkable(c,p.x,p.z));
    if (spots.length) {
      const spot=spots[Math.floor(random(c)*spots.length)], q={id:newId(c),x:spot.x,y:6,z:spot.z,ttl:CRATE.ttl,landed:false};
      s.crates.push(q); c.emit('crateDrop',{id:q.id,x:q.x,z:q.z,ttl:q.ttl});
    }
  }
  let keep=0;
  for (const q of s.crates) {
    if (!q.landed) { q.y=Math.max(0,q.y-6*DT/CRATE.fall); q.landed=q.y<1e-8; }
    else q.ttl=dec(q.ttl,DT);
    if (q.landed && dist2(q,s.hero)<=CRATE.openR**2) {
      openCrate(c,q);
    } else if (q.ttl) s.crates[keep++]=q;
    else c.emit('crateExpire',{id:q.id,x:q.x,z:q.z});
  }
  s.crates.length=keep;
}
