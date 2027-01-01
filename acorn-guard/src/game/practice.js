import { practiceBuffs, practiceEarned, practiceKills } from '../data/practice-kills.js';
import { CHAPTERS } from '../data/chapters.js';
import { ENEMIES } from '../data/enemies.js';
import { garrisons } from '../data/garrisons.js';
import { createSim } from '../sim/index.js';
import { baseBounty, clearBonus, vacuum } from '../sim/economy.js';
import { levels, pick, stat, keystoneFits } from '../sim/perks.js';
import { BUFF_KEYS, addBuff, slotRule } from '../sim/luck.js';
import { padCommand } from '../sim/towers.js';
import { earnMoney, random } from '../sim/world.js';
import { groupCount, nextChapter, startWave, waveSpec } from '../sim/waves.js';

// The rehearsal's own rules; src/data/practice-kills.js holds only what the recorded runs measured.
export const PRACTICE = Object.freeze({
  // Receipts hold base bounty only; a run also earns call bonuses, loot recoveries and crate acorns. The rehearsal credits the
  // receipts' bounty times this (measured: boards then hold 90-95% of the good run's acorns).
  lift: 1.15,
  // A jackpot-free board stops adding kill proceeds once its stage income reaches this share of what the recorded run earned
  // in the stage, rounded down to a multiple of `step`.
  keep: 0.75, step: 50,
});
export const allowanceOf = earned => Math.floor(PRACTICE.keep * earned / PRACTICE.step) * PRACTICE.step;
export const noJackpotIncome = practiceEarned.map(allowanceOf);

// The run-wide supply buffs a board carries over from the stage before (practiceBuffs): all but the discount charges.
export const CARRIED_BUFFS = BUFF_KEYS.filter(key => key !== 'cheap');

// Spend only the common base drops of observed clears. A seed can schedule
// fewer animals of a species; the smaller count always wins. Clear rewards,
// wave bonuses and stage gifts follow the purchases in this particular replay.
function collectWave(c,wave,receipts,ceiling) {
  const s=c.s, w=s.wave, rate=stat(c,'eco','coinValue',1);
  // 6.0.0: a flagged board may be paid a share of everything its waves schedule instead of 4.0.0's recorded kills (data/v6/curve.js rehearse).
  const share=c.v6?.curve.rehearse ?? null;
  const available={...receipts};
  let purse=0;
  for (const g of wave.groups) {
    const type=g.enemy, key=type+(g.elite?'*':'');
    const sent=groupCount(c,g,w.mod,s.chapter,w.surge);
    const count=share===null ? Math.min(available[key]??0,sent) : Math.round(sent*share);
    if (!count) continue;
    if (share===null) available[key]-=count;
    const exact=count*baseBounty(c,type,w.latest,g.elite,rate)*PRACTICE.lift+(c.coinCarry[type]??0);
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

function planSites(s,v6) {
  const orders=(v6?.curve.garrisons ?? garrisons).slice(0,s.chapter).flatMap(stage=>stage.orders)
    .filter(([,type])=>s.unlocked.includes(type));
  const open=new Map(s.plots.filter(p=>p.open).map(p=>[p.id,p]));
  // Reserve authored seats first so an alternate map can fill missing IDs without
  // displacing another planned family.
  const reserved=new Set(orders.map(([id])=>id));
  const fallback=[...open.values()].filter(p=>!reserved.has(p.id));
  return orders.flatMap(([id,type,branch])=>{
    const p=open.get(id) ?? fallback.shift();
    return p ? [{p,type,branch}] : [];
  });
}

function spend(c,seats,skill) {
  const s=c.s;
  // Fill legal sites, then raise the lowest level. Rotate equal-level combat
  // seats using the run seed, then focus star purchases on combat towers.
  const offset=Math.floor(random(c)*Math.max(1,seats.length));
  const order=[...seats.slice(offset),...seats.slice(0,offset)];
  for (;;) {
    const choices=order.map(row=>{
      const t=c.towerById.get(row.p.towerId);
      let depth=t?.type===row.type ? t.level+t.starUps.length : 0;
      // An experienced player buys damage stars before adding another support star.
      if (skill==='good' && s.chapter>=2 && t?.level===5 && ['fountain','trap'].includes(t.type)) depth+=4;
      return {...row,t,depth};
    });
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
    const seats=planSites(s,c.v6), waves=c.data.WAVES[s.chapter-1];
    const openingIncome=c.income??0;
    const ceiling=c.data.jackpots===false && (c.v6?.curve.rehearse ?? null)===null ? openingIncome+(noJackpotIncome[s.chapter-1]??Infinity) : Infinity;
    for (let i=0;i<waves.length;i++) {
      if (i || s.chapter>1) startWave(c,false);
      // 3.3.0: the wave as it was played (its surge lane is the shuffled layout's, sim/roads.js).
      collectWave(c,waveSpec(c,s.wave.latest),practiceKills[s.chapter-1]?.[i],ceiling);
      s.wave.running.length=0; c.waveById.clear();
      c.phase('countdown');
      levels(c);
      if (s.perks.offer) {
        const {id,cards}=s.perks.offer;
        // Take the best offered damage or coverage improvement for the standing army.
        const priority=card=>{
          const own=c.cards.get(card.id), effect=own.effect;
          // 3.2.0 a keystone is taken when it is about one of the board's two most invested families (the bot's rule), else skipped.
          if (own.keystone) return keystoneFits(s.towers,own) ? 6 : -1;
          if (effect.kind==='special' || effect.kind==='multi') return 3;
          if (effect.kind!=='towerStat') return 0;
          // 3.4.0 balance: with every family open from stage 1, a card for a family the board does not own is a dead pick; it ranks below
          // the economy and hero cards (0) instead of above them.
          if (effect.family!=='all' && !s.towers.some(t=>t.type===effect.family)) return -1;
          return effect.family==='all' ? 5 : 1+2*s.towers.filter(t=>t.type===effect.family).length/Math.max(1,s.towers.length);
        };
        const index=skill!=='lazy' ? cards.reduce((best,x,i)=>priority(x)>priority(cards[best]) ? i : best,0) : 0;
        pick(c,{type:'pickPerk',offerId:id,index:Math.max(0,index)});
      }
      spend(c,seats,skill);
    }
    // The supply buffs a run carries out of the stage (recorded with the receipts): the board of the next stage starts with them,
    // so they go in before nextChapter takes the next stage's opening checkpoint.
    const carried=practiceBuffs[s.chapter-1];
    if (carried) for (const key of CARRIED_BUFFS) addBuff(c,key,carried[key]-s.buffs[key]);
    // 3.6.0 진짜 보급 슬롯: a run that played a stage under the new slot table (sim/luck.js slotRule) opened its crates there, about two a stage, so
    // its promised first 777 is behind it (or, after stage 3 alone, at most one crate away). The rehearsal opens none: the board after such a
    // stage carries the pity spent, so a practice board (stage-check, slot-report, the practice mode) is never promised a 777 of its own.
    if (slotRule(c)) s.slotPity={jackpotIn:0};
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
