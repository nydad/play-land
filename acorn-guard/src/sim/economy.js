import { COIN, CRATE, DT, ENDLESS, WAVE, PERK_RULE as R, DIFFICULTY, FEVER, LUCK, PRESSURE } from '../data/constants.js';
import { chapterSkills } from '../data/chapters.js';
import { ENEMIES, TIERS } from '../data/enemies.js';
import { newId, addMoney, random, dist2, walkable, dec } from './world.js';
import { removeEnemy, spawn, waveHp } from './enemies.js';
import { payload, areaHit, poison, charge } from './combat.js';
import { stat } from './perks.js';
import { towerMemory } from './towers.js';
import { canStar, giveStar, killFever, startFever } from './luck.js';

export function drop(c,x,z,amount,goldChance,loot=false,lucky=false,height=0.25) {
  if (amount<=0) return 0;
  const count=c.s.coins.length>COIN.compact?1:Math.min(amount,1+Math.floor(random(c)*COIN.pieces));
  const base=Math.floor(amount/count), extra=amount%count, ids=[];
  let value=0;
  for (let i=0;i<count;i++) {
    const goldPiece=goldChance>0 && random(c)<goldChance;
    const q={ id:newId(c),x,y:height,z,value:(base+Number(i<extra))*(goldPiece?COIN.goldMul:1),golden:lucky||goldPiece,loot,age:0,state:'air' };
    const a=random(c)*Math.PI*2,speed=0.8+random(c)*1.4;
    c.coinMem.set(q,{ vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:3+random(c)*1.5,bounces:0,flight:0,claimed:false });
    c.s.coins.push(q); ids.push(q.id); value+=q.value;
  }
  c.emit('coinSpawn',{ids,x,z,value}); return value;
}
// Tree harvests follow an independent per-chapter curve (TUNING.treeMul, default 1).
export function treeScale(c,chapter=c.s.chapter) {
  return c.data.TUNING.treeMul?.[Math.min(c.data.TUNING.treeMul.length,chapter)-1] ?? 1;
}
export function treeYield(c,b,chapter) { return Math.max(0,Math.round(b.yield*treeScale(c,chapter))); }
export function treeIncome(c) {
  for (const t of c.s.towers) if (t.type==='tree') {
    const b=towerMemory(c,t).base, amount=treeYield(c,b);
    if (b.direct) addMoney(c.s, amount); else drop(c,t.x,t.z,amount,b.goldShare);
  }
}
export function clearBonus(c,index) {
  let first=0, second=0;
  for (const t of c.s.towers) if (t.type==='tree') {
    const b=towerMemory(c,t).base.waveBonus;
    if (b>=first) { second=first;first=b; } else second=Math.max(second,b);
  }
  return Math.floor(wavePurse(c,index)*(stat(c,'eco','waveBonus',1)+first+second)+1e-9);
}
export function wavePurse(c,index) {
  const step=c.s.mode==='endless'?COIN.endlessWaveStep:c.data.TUNING.waveStep?.[c.s.chapter-1]??COIN.waveStep;
  return COIN.waveBase+step*Math.min(index,ENDLESS.maxRewardIndex);
}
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
export function deaths(c) {
  const s=c.s;
  let count=0,x=0,z=0;
  for (let i=0;i<c.deaths.length;i++) {
    const e=c.deaths[i], m=c.mob.get(e), a=ENEMIES[e.type], ch=s.chapter-1;
    if (m.dead) continue;
    removeEnemy(c,e);
    const mod=c.waveById.get(e.wave).mod;
    // Kill values stay fractional (§20.D D14): each species carries its remainder, so a cheap swarm
    // is not floored at one acorn per body.
    const exact=a.coin*TIERS[e.tier??0].coin*(1+COIN.growth*Math.min(e.wave-1,ENDLESS.maxRewardIndex))*DIFFICULTY[s.difficulty].coin*
      c.data.TUNING.coinMul[ch]*stat(c,'eco','coinValue',1)*(e.elite?WAVE.eliteCoin:1)*
      (1+PRESSURE.coin*((c.waveById.get(e.wave).pressure??1)-1));
    // v2: a boss pays its fixed bounty (a jackpot tier on a boss could fund a whole chapter). The roll
    // is still drawn so every other outcome keeps its place in the stream.
    const roll=random(c);
    const tier=e.boss?null:roll<LUCK.megaChance?'mega':roll<LUCK.megaChance+c.goldChance?'gold':null;
    const waveMul=mod==='rush'?1.3:mod==='gold'?2:mod==='surge'?WAVE.surgeCoin:1;
    const carry=c.coinCarry??=Object.create(null);
    const total=exact*waveMul*(s.fever.t?FEVER.coins:1)*(tier==='mega'?LUCK.megaCoins:tier==='gold'?LUCK.goldCoins:1)+(carry[e.type]??0);
    const amount=Math.floor(total+1e-9);
    carry[e.type]=Math.min(1-1e-9,Math.max(0,total-amount));
    const value=drop(c,e.x,e.z,amount,0,false,!!tier)+drop(c,e.x,e.z,Math.floor(e.pouch*COIN.recovery),0,true);
    s.stats.kills++; s.stats.chapterStats.kills++; s.hero.xp+=a.xp;
    const t=c.towerById.get(m.lastTower);
    if (t) t.kills++;
    c.emit('kill',{id:e.id,enemy:e.type,x:e.x,y:e.y,z:e.z,elite:e.elite,boss:e.boss,value,by:m.lastBy,towerId:t?.id??null});
    if (tier) c.emit('jackpot',{x:e.x,z:e.z,amount,tier});
    if (e.type==='toad') c.emit('jackpot',{x:e.x,z:e.z,amount,tier:'toad'});
    killFever(c);
    count++; x+=e.x; z+=e.z;
    if (e.type==='caterpillar') {
      const ids=[];
      const route=c.paths.get(e.pathId), spacing=Math.min(0.6,route.length-route.spawnD);
      const back=Math.max(route.spawnD,e.d-spacing);
      for (let j=0;j<a.ability.children;j++) {
        ids.push(spawn(c,'butterfly',e.pathId,e.wave,false,back+j*spacing,j===0?-0.5:0.5,false,'transform').id);
      }
      c.emit('transform',{fromId:e.id,toIds:ids,enemy:'butterfly'});
    }
    if (e.boss && s.mode==='endless' && s.barn.hp>0) s.barn.hp=Math.min(s.barn.maxHp,s.barn.hp+ENDLESS.heal);
    const pool=m.pool, plague=(c.special.plague??0)+Number(!!pool.localPlague);
    if (plague && e.poison) {
      for (const other of c.grid.near(e.x,e.z,R.plagueR,c.effects)) if (other.hp>0) {
        poison(c,other,R.plagueStacks*plague,pool.dps,pool.max,pool.shred,pool.owner,pool.melt,pool.localPlague);
      }
    }
    if (c.special.chainPop && random(c)<Math.min(1,R.popChance*c.special.chainPop)) {
      const p=payload(c,m.lastTower??(m.lastBy==='hero'?'hero':null),null,null,R.popDmg*waveHp(c,e.wave),'blast',true,'pop');
      p.splash=R.popR; areaHit(c,e.x,e.z,p,'pop',true);
    }
    s.stats.combo++; c.comboT=WAVE.comboTime; s.stats.bestCombo=Math.max(s.stats.combo,s.stats.bestCombo);
    if (WAVE.milestones.includes(s.stats.combo)) c.emit('combo',{count:s.stats.combo});
  }
  c.deaths.length=0;
  if (count) recordKills(c,count,x,z);
}
export function leaks(c) {
  const s=c.s;
  let fatalBoss=null,keep=0;
  for (const e of s.enemies) {
    if (e.hp<=0) continue;
    if (!fatalBoss && (s.barn.hp>0 || e.type==='bear') && e.d>=c.paths.get(e.pathId).length) {
      removeEnemy(c,e);
      // Crowned elites bite harder.
      const bite=ENEMIES[e.type].bite*(e.elite?WAVE.eliteBite:1);
      if (bite || e.boss) { s.stats.leaks++; s.stats.chapterStats.leaks++; }
      if (bite) {
        const row=c.waveById.get(e.wave);
        if (row) row.leaked=true;
        const before=s.barn.hp;
        s.barn.hp=Math.max(0,before-bite); s.barn.hitT=0;
        // A flying leak points the next hints at the sky lane it came down (v2, not persisted).
        if (e.flying && !e.boss) c.airLeak={t:s.t,path:e.pathId};
        c.emit('leak',{id:e.id,enemy:e.type,bite,hp:s.barn.hp});
        if (before>=WAVE.barnLow && s.barn.hp<WAVE.barnLow) c.emit('barnLow',{hp:s.barn.hp});
      }
      if (e.boss) {
        if (e.type==='bear' || s.barn.hp===0) fatalBoss=e;
        else c.emit('bossLeak',{id:e.id,enemy:e.type,lost:false});
      }
    } else s.enemies[keep++]=e;
  }
  s.enemies.length=keep;
  if (fatalBoss || s.barn.hp<=0) {
    s.perks.pending=0; s.perks.offer=null;
    c.phase('lost');
    if (fatalBoss) c.emit('bossLeak',{id:fatalBoss.id,enemy:fatalBoss.type,lost:true});
    c.emit('lost',{chapter:s.chapter,globalIndex:s.wave.latest,reason:fatalBoss?.type==='bear'?'boss':'barn'});
    return true;
  }
  return false;
}
function pickup(c,q) {
  c.streak=c.pickT?c.streak+1:1; c.pickT=COIN.streak;
  addMoney(c.s, q.value); c.s.stats.collected+=q.value; c.s.stats.chapterStats.collected+=q.value;
  c.emit('coinPick',{value:q.value,x:q.x,z:q.z,golden:q.golden,streak:c.streak});
}
function stealable(c,q) {
  return q.state==='rest' && !q.loot && !c.coinMem.get(q).claimed;
}
function steal(c,e,m) {
  const crow=e.type==='crowking', r=crow?ENEMIES.crowking.ability.radius:COIN.theftR;
  if (crow && !m.swoop || !crow && m.pouchCount>=COIN.pouch) return;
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
    if (!best) return;
    coins=c.coinGrid.near(best.x,best.z,COIN.theftR,c.coinsNear);
  }
  let value=0,count=0;
  for (const q of coins) {
    if (!stealable(c,q)||dist2(e,q)>r*r) continue;
    value+=q.value; count++; c.coinMem.get(q).claimed=true; m.pouchCount++;
    if (!crow && m.pouchCount>=COIN.pouch) break;
  }
  if (count) { e.pouch+=value; c.s.stats.stolen+=value; c.emit('coinSteal',{thiefId:e.id,value,count}); }
}
export function coins(c) {
  const s=c.s, h=s.hero, grid=c.coinGrid;
  grid.clear(); c.pickT=dec(c.pickT,DT);
  const landed=c.coinsLanded??=[];
  landed.length=0;
  for (const q of s.coins) {
    const m=c.coinMem.get(q); q.age+=DT;
    if (q.state==='air') {
      m.vy-=DT*COIN.gravity; q.y+=m.vy*DT; q.x+=m.vx*DT; q.z+=m.vz*DT;
      if (q.y<=0.1 && m.vy<0) {
        q.y=0.1;
        if (++m.bounces>COIN.bounces) { q.state='rest'; m.restSince=q.age; landed.push(q); continue; }
        m.vy*=-COIN.restitution; m.vx*=COIN.friction; m.vz*=COIN.friction;
      }
    }
    if (q.state!=='magnet') grid.add(q);
  }
  // Pieces that came to rest this tick look for a pile among everything already on the ground.
  for (const q of landed) if (!pile(c,q,grid)) grid.add(q);
  for (const q of grid.near(h.x,h.z,h.magnetR,c.coinsNear)) q.state='magnet';
  for (const q of s.coins) if (q.state==='magnet') {
    const m=c.coinMem.get(q); m.flight+=DT;
    const dx=h.x-q.x,dy=0.55-q.y,dz=h.z-q.z,d=Math.hypot(dx,dy,dz);
    const step=DT*(COIN.magnetSpeed+COIN.magnetAccel*m.flight);
    if (d<=step+0.12 || m.flight>=COIN.magnetTime) { m.claimed=true; pickup(c,q); }
    else { q.x+=dx*step/d; q.z+=dz*step/d; q.y+=dy*step/d; }
  }
  for (const e of s.enemies) if (e.type==='raccoon'||e.type==='crowking') {
    const m=c.mob.get(e);
    if (s.coins.length) steal(c,e,m); else m.swoop=false;
  }
  // v2.1: nothing expires. Claimed pieces (picked up, stolen or joined to a pile) leave the list.
  let keep=0;
  for (const q of s.coins) if (!c.coinMem.get(q).claimed) s.coins[keep++]=q;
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
  c.s.coins.length=0; addMoney(c.s, total); c.s.stats.collected+=total; c.s.stats.chapterStats.collected+=total;
  return total;
}
export function crateInterval(c) { return CRATE.minTime+random(c)*(CRATE.maxTime-CRATE.minTime); }
function scatter(c,amount,rain) {
  const angle=random(c)*Math.PI*2, radius=Math.sqrt(random(c))*(rain?3.5:2);
  const {x,z}=c.s.hero;
  drop(c,x+radius*Math.cos(angle),z+radius*Math.sin(angle),amount,0,false,false,rain?5:0.6);
}
const rainTicks=Math.round(CRATE.rainTime/DT), rainPeriod=Math.round(CRATE.rainInterval/DT);
// Crate purses follow the chapter's coin scale (coinMul relative to chapter 1), scaled down by CRATE.scale.
export function cratePurse(c,wave,chapter=c.s.chapter) {
  const mul=c.data.TUNING.coinMul, scale=(mul?.[Math.min(mul.length,chapter)-1]??1)/(mul?.[0]||1);
  return Math.max(1,Math.round((CRATE.money+CRATE.waveMoney*Math.min(wave,ENDLESS.maxRewardIndex))*CRATE.scale*scale));
}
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
function openCrate(c,q) {
  const s=c.s, reel=chapterSkills(s,c.data.CHAPTERS).includes('ult') ? CRATE.reel : CRATE.reel.filter(kind=>kind!=='ult');
  let nearest=null, nearestDistance=Infinity;
  for (const t of s.towers) {
    if (!canStar(c,t,towerMemory(c,t).base)) continue;
    const distance=dist2(s.hero,t);
    if (distance<nearestDistance || (distance===nearestDistance && t.id<nearest.id)) {
      nearest=t; nearestDistance=distance;
    }
  }
  const eligible=nearest?reel:reel.filter(kind=>kind!=='star');
  const result=eligible[Math.floor(random(c)*eligible.length)];
  const purse=cratePurse(c,s.wave.latest);
  let amount;
  c.emit('crateRoll',{result,reel:[...reel]});
  switch (result) {
    case 'shower':
      amount=purse;
      for (let i=0;i<6;i++) scatter(c,Math.floor(purse/6)+Number(i<purse%6),false);
      break;
    case 'ult':
      amount=1;
      if (s.hero.casting) c.cast.crateCharge=1;
      else charge(c,1);
      break;
    case 'fever':
      amount=FEVER.duration; startFever(c); break;
    case 'star':
      amount=1; giveStar(c,nearest); break;
    case 'xp':
      amount=CRATE.xp*s.hero.xpNext; s.hero.xp+=amount; break;
    case 'rain':
      amount=purse; c.rain={ticks:rainTicks,remaining:purse}; tickRain(c); break;
  }
  c.emit('crateOpen',{id:q.id,reward:result,amount});
}
export function crates(c) {
  const s=c.s;
  if (c.rain && s.phase!=='chapterClear' && !c.replayCountdown) tickRain(c);
  if (s.wave.running.length && !(c.crateT=dec(c.crateT,DT))) {
    c.crateT=crateInterval(c);
    const spots=c.data.MAP.crateSpots.filter(p=>p.chapter<=s.chapter && dist2(p,s.barn)<=CRATE.range**2 && walkable(c,p.x,p.z));
    if (spots.length) {
      const spot=spots[Math.floor(random(c)*spots.length)], q={id:newId(c),x:spot.x,y:6,z:spot.z,ttl:CRATE.ttl,landed:false};
      s.crates.push(q); c.emit('crateDrop',{id:q.id,x:q.x,z:q.z});
    }
  }
  let keep=0;
  for (const q of s.crates) {
    if (!q.landed) { q.y=Math.max(0,q.y-6*DT/CRATE.fall); q.landed=q.y<1e-8; }
    else q.ttl=dec(q.ttl,DT);
    if (q.landed && dist2(q,s.hero)<=CRATE.openR**2) {
      openCrate(c,q);
    } else if (q.ttl) s.crates[keep++]=q;
  }
  s.crates.length=keep;
}
