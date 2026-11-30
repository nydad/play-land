import { noJackpotIncome, practiceKills } from '../data/practice-kills.js';
import { CHAPTERS } from '../data/chapters.js';
import { ENEMIES } from '../data/enemies.js';
import { createSim } from '../sim/index.js';
import { baseBounty, clearBonus, vacuum } from '../sim/economy.js';
import { levels, pick, stat } from '../sim/perks.js';
import { padCommand } from '../sim/towers.js';
import { earnMoney, random } from '../sim/world.js';
import { groupCount, nextChapter, startWave } from '../sim/waves.js';

// Invest earlier stages' levels in the same road positions the bots use. W2 is
// rebuilt in stage four, while T1 retains its investment throughout the campaign.
const garrisons = [
  [['N3','sling','B'], ['N2','cannon','A'], ['T1','tree','A'], ['N5','sling','B'], ['N7','cannon','A'], ['N6','sling','B']],
  [['E3','trap','B'], ['H1','sling','A'], ['E5','cannon','A'], ['E2','fountain','A'], ['N1','trap','A'], ['E4','sling','B'], ['E1','cannon','A']],
  [['W3','trap','B'], ['W1','hive','B'], ['H2','sling','A'], ['W2','sling','A'], ['W4','hive','A']],
  [['S2','shroom','A'], ['H3','cannon','A'], ['S3','fountain','A'], ['H4','sling','A'], ['W2','shroom','A']],
  [['F1','mirror','B'], ['F2','mirror','A'], ['N4','mirror','A']],
];

// Spend only the common base drops of observed clears. A seed can schedule
// fewer animals of a species; the smaller count always wins. Tree income,
// wave bonuses and stage gifts follow the purchases in this particular replay.
function collectWave(c,wave,receipts,ceiling) {
  const s=c.s, w=s.wave, rate=stat(c,'eco','coinValue',1);
  const available={...receipts};
  let purse=0;
  for (const g of wave.groups) {
    const type=g.enemy, key=type+(g.elite?'*':'');
    const count=Math.min(available[key]??0,groupCount(c,g,w.mod,s.chapter,w.surge));
    if (!count) continue;
    available[key]-=count;
    const exact=count*baseBounty(c,type,w.latest,g.elite,rate)+(c.coinCarry[type]??0);
    const whole=Math.floor(exact+1e-9);
    purse+=whole; c.coinCarry[type]=Math.max(0,exact-whole);
    s.hero.xp+=count*ENEMIES[type].xp;
    c.seen.add(type);
  }
  vacuum(c);
  const bonus=clearBonus(c,w.latest);
  const collected=Math.min(purse,Math.max(0,ceiling-(c.income??0)-bonus));
  earnMoney(c,collected+bonus);
}

function planSites(s) {
  const seats=new Map();
  const hasOrchard=s.plots.some(p=>p.orchard);
  const legal=(p,type)=>p.open && (!hasOrchard || !!p.orchard===(type==='tree'));
  for (const [id,type,branch] of garrisons.slice(0,s.chapter).flat()) {
    const p=s.plots.find(p=>p.id===id);
    if (p && legal(p,type) && s.unlocked.includes(type)) seats.set(p.id,{p,type,branch});
  }
  for (const type of s.unlocked) {
    if ([...seats.values()].some(row=>row.type===type)) continue;
    const p=s.plots.find(p=>legal(p,type) && !seats.has(p.id));
    if (p) seats.set(p.id,{p,type,branch:'A'});
  }
  return [...seats.values()];
}

function spend(c,seats) {
  const s=c.s;
  // Fill legal sites, then raise the lowest level. Rotate equal-level combat
  // seats using the run seed, then focus star purchases on combat towers.
  const offset=Math.floor(random(c)*Math.max(1,seats.length));
  const order=[...seats.slice(offset),...seats.slice(0,offset)];
  for (;;) {
    const choices=order.map(row=>{
      const t=c.towerById.get(row.p.towerId);
      return {...row,t,depth:t?.type===row.type ? t.level+t.starUps.length : 0};
    }).filter(({t,depth})=>!(t?.type==='tree' && depth>=5));
    choices.sort((a,b)=>a.depth-b.depth);
    let bought=false;
    for (const {p,type,branch,t} of choices) {
      s.hero.padPlotId=p.id;
      if (t && t.type!==type) padCommand(c,{type:'sell',plotId:p.id});
      const cmd=!p.towerId ? {type:'build',family:type} : t.level===3 ? {type:'branch',branch} : {type:'upgrade'};
      if (!padCommand(c,{...cmd,plotId:p.id})) { bought=true; break; }
    }
    if (!bought) break;
  }
  s.hero.padPlotId=null;
  if (s.run.starReceipts) s.run.starReceipts.length=0; // these purchases occurred before practice
}

function rehearse(c,stage,skill) {
  const s=c.s;
  s.run.practiceStart=stage;
  while (s.chapter<stage) {
    const seats=planSites(s), waves=c.data.WAVES[s.chapter-1];
    const openingIncome=c.income??0;
    const ceiling=c.data.jackpots===false ? openingIncome+(noJackpotIncome[s.chapter-1]??Infinity) : Infinity;
    for (let i=0;i<waves.length;i++) {
      if (i || s.chapter>1) startWave(c,false);
      collectWave(c,waves[i],practiceKills[s.chapter-1]?.[i],ceiling);
      s.wave.running.length=0; c.waveById.clear();
      c.phase('countdown');
      levels(c);
      if (s.perks.offer) {
        const {id,cards}=s.perks.offer;
        // Take the best offered damage or coverage improvement for the standing army.
        const priority=card=>{
          const effect=c.cards.get(card.id).effect;
          if (effect.kind==='special' || effect.kind==='multi') return 3;
          if (effect.kind!=='towerStat' || effect.family==='tree') return 0;
          return effect.family==='all' ? 5 : 1+2*s.towers.filter(t=>t.type===effect.family).length/Math.max(1,s.towers.length);
        };
        const index=skill==='good' ? cards.reduce((best,x,i)=>priority(x)>priority(cards[best]) ? i : best,0) : 0;
        pick(c,{type:'pickPerk',offerId:id,index:Math.max(0,index)});
      }
      spend(c,seats);
    }
    nextChapter(c);
    c.events.length=0;
  }
}

export function practiceSim(chapter, options={}) {
  const stages=options.data?.CHAPTERS ?? CHAPTERS;
  if (!Number.isInteger(chapter) || chapter<1 || chapter>stages.length) throw new RangeError('Unknown practice stage');
  const settings={...options,practice:true};
  if (chapter===1) return createSim(settings);
  const opening=createSim(settings,c=>rehearse(c,chapter,options.skill));
  return createSim({...settings,save:opening.save()});
}
