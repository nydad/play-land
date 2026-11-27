import { COIN, CRATE, DT, ENDLESS, WAVE, PERK_RULE as R, DIFFICULTY } from '../data/constants.js';
import { ENEMIES } from '../data/enemies.js';
import { random, dist2, walkable, dec } from './world.js';
import { removeEnemy, spawn, waveHp } from './enemies.js';
import { payload, areaHit, poison, charge } from './combat.js';
import { stat } from './perks.js';
import { towerMemory } from './towers.js';

export function drop(c,x,z,amount,goldChance) {
  if (amount<=0) return 0;
  const count=c.s.coins.length>COIN.compact?1:Math.min(amount,1+Math.floor(random(c)*COIN.pieces));
  const base=Math.floor(amount/count), extra=amount%count, ids=[];
  let value=0;
  for (let i=0;i<count;i++) {
    const golden=goldChance>0 && random(c)<goldChance;
    const q={ id:c.nextId++,x,y:0.25,z,value:(base+Number(i<extra))*(golden?COIN.goldMul:1),golden,age:0,state:'air' };
    const a=random(c)*Math.PI*2,speed=0.8+random(c)*1.4;
    c.coinMem.set(q,{ vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:3+random(c)*1.5,bounces:0,flight:0,claimed:false });
    c.s.coins.push(q); ids.push(q.id); value+=q.value;
  }
  c.emit('coinSpawn',{ids,x,z,value}); return value;
}
export function treeIncome(c) {
  for (const t of c.s.towers) if (t.type==='tree') {
    const b=towerMemory(c,t).base;
    if (b.direct) c.s.money+=b.yield; else drop(c,t.x,t.z,b.yield,b.goldShare);
  }
}
export function clearBonus(c,index) {
  let first=0, second=0;
  for (const t of c.s.towers) if (t.type==='tree') {
    const b=towerMemory(c,t).base.waveBonus;
    if (b>=first) { second=first;first=b; } else second=Math.max(second,b);
  }
  return Math.floor((COIN.waveBase+COIN.waveStep*Math.min(index,ENDLESS.maxRewardIndex))*(stat(c,'eco','waveBonus',1)+first+second)+1e-9);
}
export function deaths(c) {
  const s=c.s;
  for (let i=0;i<c.deaths.length;i++) {
    const e=c.deaths[i], m=c.mob.get(e), a=ENEMIES[e.type], ch=s.chapter-1;
    if (m.dead) continue;
    removeEnemy(c,e);
    const base=Math.max(1,Math.round(a.coin*(1+COIN.growth*Math.min(e.wave-1,ENDLESS.maxRewardIndex))*DIFFICULTY[s.difficulty].coin*
      c.data.TUNING.coinMul[ch]*stat(c,'eco','coinValue',1)*(e.elite?WAVE.eliteCoin:1)));
    const value=drop(c,e.x,e.z,base,c.goldChance)+drop(c,e.x,e.z,Math.round(e.pouch*COIN.recovery),0);
    s.stats.kills++; s.stats.chapterStats.kills++; s.hero.xp+=a.xp;
    const t=c.towerById.get(m.lastTower);
    if (t) t.kills++;
    c.emit('kill',{id:e.id,enemy:e.type,x:e.x,y:e.y,z:e.z,elite:e.elite,boss:e.boss,value,by:m.lastBy,towerId:t?.id??null});
    if (e.type==='caterpillar') {
      const ids=[];
      for (let j=0;j<a.ability.children;j++) ids.push(spawn(c,'butterfly',e.pathId,e.wave,false,e.d).id);
      c.emit('transform',{fromId:e.id,toIds:ids,enemy:'butterfly'});
    }
    if (e.boss && s.mode==='endless' && s.barn.hp>0) s.barn.hp=Math.min(s.barn.maxHp,s.barn.hp+ENDLESS.heal);
    if (c.special.plague && e.poison) {
      const pool=m.pool;
      for (const other of c.grid.near(e.x,e.z,R.plagueR,c.effects)) if (other.hp>0) {
        poison(c,other,R.plagueStacks*c.special.plague,pool.dps,pool.max,pool.shred,pool.owner);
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
}
export function leaks(c) {
  const s=c.s;
  let boss=null,keep=0,lethal=s.barn.hp<=0;
  for (const e of s.enemies) {
    if (e.hp<=0) continue;
    if (!boss && (!lethal || e.boss) && e.d>=c.paths.get(e.pathId).length) {
      removeEnemy(c,e);
      if (e.boss) { boss=e; s.stats.leaks++; s.stats.chapterStats.leaks++; continue; }
      const bite=ENEMIES[e.type].bite;
      if (bite) {
        const before=s.barn.hp;
        s.barn.hp=Math.max(0,before-bite); s.barn.hitT=0;
        s.stats.leaks++; s.stats.chapterStats.leaks++;
        c.emit('leak',{id:e.id,enemy:e.type,bite,hp:s.barn.hp});
        if (before>=WAVE.barnLow && s.barn.hp<WAVE.barnLow) c.emit('barnLow',{hp:s.barn.hp});
        lethal=!s.barn.hp;
      }
    } else s.enemies[keep++]=e;
  }
  s.enemies.length=keep;
  if (boss || lethal) {
    s.perks.pending=0; s.perks.offer=null;
    c.phase('lost');
    if (boss) c.emit('bossLeak',{id:boss.id,enemy:boss.type});
    c.emit('lost',{chapter:s.chapter,globalIndex:s.wave.latest,reason:boss?'boss':'barn'});
    return true;
  }
  return false;
}
function pickup(c,q) {
  c.streak=c.pickT?c.streak+1:1; c.pickT=COIN.streak;
  c.s.money+=q.value; c.s.stats.collected+=q.value; c.s.stats.chapterStats.collected+=q.value;
  c.emit('coinPick',{value:q.value,x:q.x,z:q.z,golden:q.golden,streak:c.streak});
}
function steal(c,e,m) {
  const crow=e.type==='crowking', r=crow?ENEMIES.crowking.ability.radius:COIN.theftR;
  if (crow && !m.swoop || !crow && m.pouchCount>=COIN.pouch) return;
  m.swoop=false;
  let coins=c.coinGrid.near(e.x,e.z,r,c.coinsNear);
  if (crow) {
    let best=null,score=0;
    for (const q of coins) if (q.state==='rest' && !c.coinMem.get(q).claimed) {
      let sum=0;
      for (const other of c.coinGrid.near(q.x,q.z,COIN.theftR,c.neighbors)) {
        if (other.state==='rest' && !c.coinMem.get(other).claimed && dist2(e,other)<=r*r) sum+=other.value;
      }
      if (sum>score || (sum===score && best && q.id<best.id)) { best=q; score=sum; }
    }
    if (!best) return;
    coins=c.coinGrid.near(best.x,best.z,COIN.theftR,c.coinsNear);
  }
  let value=0,count=0;
  for (const q of coins) {
    const cm=c.coinMem.get(q);
    if (q.state!=='rest'||cm.claimed||dist2(e,q)>r*r) continue;
    value+=q.value; count++; cm.claimed=true; m.pouchCount++;
    if (!crow && m.pouchCount>=COIN.pouch) break;
  }
  if (count) { e.pouch+=value; c.s.stats.stolen+=value; c.emit('coinSteal',{thiefId:e.id,value,count}); }
}
export function coins(c) {
  const s=c.s, h=s.hero, grid=c.coinGrid;
  grid.clear(); c.pickT=dec(c.pickT,DT);
  for (const q of s.coins) {
    const m=c.coinMem.get(q); q.age+=DT;
    if (q.state==='air') {
      m.vy-=DT*COIN.gravity; q.y+=m.vy*DT; q.x+=m.vx*DT; q.z+=m.vz*DT;
      if (q.y<=0.1 && m.vy<0) {
        q.y=0.1;
        if (++m.bounces>COIN.bounces) q.state='rest';
        else { m.vy*=-COIN.restitution; m.vx*=COIN.friction; m.vz*=COIN.friction; }
      }
    }
    if (q.state!=='magnet') grid.add(q);
  }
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
  let keep=0,auto=0;
  for (const q of s.coins) {
    if (c.coinMem.get(q).claimed) continue;
    if (q.state!=='magnet' && q.age>=COIN.age-1e-9) {
      const total=q.value*COIN.expiry+c.autoCarry, value=Math.floor(total);
      c.autoCarry=total-value; auto+=value;
    } else s.coins[keep++]=q;
  }
  s.coins.length=keep;
  if (auto) { s.money+=auto; s.stats.autoCollected+=auto; c.emit('coinAuto',{value:auto}); }
}
export function vacuum(c) {
  let total=0;
  for (const q of c.s.coins) total+=q.value;
  c.s.coins.length=0; c.s.money+=total; c.s.stats.collected+=total; c.s.stats.chapterStats.collected+=total;
  return total;
}
export function crateInterval(c) { return CRATE.minTime+random(c)*(CRATE.maxTime-CRATE.minTime); }
export function crates(c) {
  const s=c.s;
  if (s.wave.running.length && !(c.crateT=dec(c.crateT,DT))) {
    c.crateT=crateInterval(c);
    const spots=c.data.MAP.crateSpots.filter(p=>p.chapter<=s.chapter && dist2(p,s.barn)<=CRATE.range**2 && walkable(c,p.x,p.z));
    if (spots.length) {
      const spot=spots[Math.floor(random(c)*spots.length)], q={id:c.nextId++,x:spot.x,y:6,z:spot.z,ttl:CRATE.ttl,landed:false};
      s.crates.push(q); c.emit('crateDrop',{id:q.id,x:q.x,z:q.z});
    }
  }
  let keep=0;
  for (const q of s.crates) {
    if (!q.landed) { q.y=Math.max(0,q.y-6*DT/CRATE.fall); q.landed=q.y<1e-8; }
    else q.ttl=dec(q.ttl,DT);
    if (q.landed && dist2(q,s.hero)<=CRATE.openR**2) {
      const roll=random(c); let reward,amount;
      if (roll<CRATE.moneyChance) { reward='money'; amount=CRATE.money+CRATE.waveMoney*Math.min(s.wave.latest,ENDLESS.maxRewardIndex); s.money+=amount; }
      else if (roll<CRATE.moneyChance+CRATE.ultChance) { reward='ult'; amount=CRATE.charge; charge(c,amount); }
      else { reward='overdrive'; amount=CRATE.overdrive; for (const t of s.towers) t.overdrive=amount; }
      c.emit('crateOpen',{id:q.id,reward,amount});
    } else if (q.ttl) s.crates[keep++]=q;
  }
  s.crates.length=keep;
}
