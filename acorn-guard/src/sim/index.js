import { MAP } from '../data/map.js';
import { WAVES } from '../data/waves.js';
import { CHAPTERS } from '../data/chapters.js';
import { PERKS } from '../data/perks.js';
import { TUNING } from '../data/tuning.js';
import { DT, HERO, DIFFICULTY, ENDLESS, WAVE } from '../data/constants.js';
import { initWorld, dec, clone } from './world.js';
import { refresh, levels, pick, xpNext, perkCatalog } from './perks.js';
import { capture, restore, readSave, RULES_VERSION } from './checkpoint.js';
import { prepareCoverage, padCommand, pads, wake, moveHero, auras, reconcilePrices, recommend, info, options } from './towers.js';
import { act, barrage, projectiles, dots, startUlt } from './combat.js';
import { deaths, leaks, coins, crates, crateInterval } from './economy.js';
import { moveEnemies, abilities, reveal } from './enemies.js';
import { chapterStats, chapter, finishIntro, startWave, spawner, complete, callState } from './waves.js';
import { todo } from './todo.js';
export { RULES_VERSION };
export { PERK_STATS } from './perks.js';

const phases={
  build:['build','countdown','wave','chapterClear'],branch:['build','countdown','wave','chapterClear'],
  sell:['build','countdown','wave','chapterClear'],targetMode:['build','countdown','wave','chapterClear'],
  callWave:['build','countdown','wave'],ready:['build'],ult:['countdown','wave'],pickPerk:['perk'],reroll:['perk'],
  skipIntro:['chapterIntro'],nextChapter:['chapterClear'],retry:['lost'],difficulty:['chapterIntro','build','countdown','wave','chapterClear'],
};
const frozen=phase=>phase==='perk'||phase==='lost'||phase==='victory';
function changeDifficulty(c,value) {
  if (typeof value!=='string' || !Object.hasOwn(DIFFICULTY,value)) return 'badArg';
  const s=c.s,old=DIFFICULTY[s.difficulty],next=DIFFICULTY[value];
  if (next.rank>=old.rank) return 'notLower';
  s.difficulty=s.run.difficulty=value; s.run.assisted=true;
  if (s.mode!=='endless') {
    s.barn.hp+=next.barn-s.barn.maxHp; s.barn.maxHp=next.barn;
  }
  const ratio=next.hp/old.hp;
  for (const e of s.enemies) {
    e.hp*=ratio; e.maxHp*=ratio;
    const hud=c.mob.get(e).hud;
    if (hud) { hud.hp=e.hp; hud.maxHp=e.maxHp; }
  }
  if (s.wave.latestIndex>=0) s.wave.hpMul*=ratio;
}
function command(c,cmd) {
  if (!cmd || typeof cmd!=='object' || typeof cmd.type!=='string' || !Object.hasOwn(phases,cmd.type)) return 'badArg';
  if (!phases[cmd.type].includes(c.s.phase)) return 'phase';
  switch (cmd.type) {
    case 'build': case 'branch': case 'targetMode': case 'sell': return padCommand(c,cmd);
    case 'skipIntro': finishIntro(c); break;
    case 'nextChapter': c.s.chapter++; chapter(c,false); break;
    case 'callWave': case 'ready':
      if (!c.s.wave.canCall) return 'noCall';
      startWave(c,true); break;
    case 'pickPerk': case 'reroll': {
      const reason=pick(c,cmd);
      if (!reason) { reconcilePrices(c); auras(c); callState(c); }
      return reason;
    }
    case 'ult': return startUlt(c);
    case 'difficulty': return changeDifficulty(c,cmd.value);
    case 'retry': {
      const from=cmd.from;
      if ((from!=='wave' && from!=='chapter') || !c.cp[from]) return 'noCheckpoint';
      restore(c,c.cp[from],'retry'); break;
    }
  }
}
function tick(c) {
  const s=c.s;
  c.tick++; s.t=c.tick*DT;
  if (s.barn.hitT!==null) s.barn.hitT+=DT;
  c.comboT=dec(c.comboT,DT); if (!c.comboT) s.stats.combo=0;
  moveHero(c); wake(c); pads(c);
  spawner(c);
  auras(c); moveEnemies(c); abilities(c);
  if (s.bosses.length) auras(c);
  reveal(c);
  act(c); barrage(c); projectiles(c); dots(c); deaths(c);
  if (leaks(c)) { callState(c); return; }
  coins(c); crates(c);
  s.hero.casting=dec(s.hero.casting,DT); if (!s.hero.casting) c.cast=null;
  complete(c);
  if (s.phase!=='victory') levels(c);
  callState(c);
}
function seedFor(seed) {
  if (Number.isFinite(seed)) return seed>>>0;
  let hash=2166136261;
  for (const ch of String(seed??1)) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return hash>>>0;
}
export function createSim({seed=1,difficulty='normal',mode='story',practice=false,save=null,data=null}={}) {
  const c={
    data:{MAP,WAVES,CHAPTERS,PERKS,TUNING,...data},events:[],cp:{wave:null,chapter:null},acc:0,tick:0,chapterTick:0,
    mx:0,mz:0,heroCooldown:0,rng:seedFor(seed),nextId:1,revision:0,seen:new Set(),cast:null,padId:null,deaths:[],lamps:[],
    towerMem:new WeakMap(),shotMem:new WeakMap(),coinMem:new WeakMap(),mob:new WeakMap(),schedules:new WeakMap(),
    comboT:0,pickT:0,streak:0,autoCarry:0,everUpgrade:false,
    emit(type,fields) { this.events.push({type,...fields}); },
    phase(phase,time=0) {
      const s=this.s,prev=s.phase;
      s.phase=phase; s.phaseT=time;
      if (prev!==phase) this.emit('phase',{phase,prev});
    },
    checkpoint(next) { capture(this,next); },
  };
  initWorld(c); prepareCoverage(c); c.cards=perkCatalog(c.data.PERKS);
  difficulty=typeof difficulty==='string' && Object.hasOwn(DIFFICULTY,difficulty)?difficulty:'normal';
  const endless=mode==='endless', hp=endless?ENDLESS.barn:DIFFICULTY[difficulty].barn;
  const map=c.data.MAP,[x,z]=map.heroStart;
  const s=c.s={
    gen:0,t:0,run:{seed:c.rng,startDifficulty:difficulty,difficulty,assisted:false,practice:!!practice,retries:0},
    mode:endless?'endless':'story',difficulty,chapter:endless?c.data.CHAPTERS.length:1,phase:'chapterIntro',phaseT:WAVE.intro,suspended:null,wave:null,
    money:endless?ENDLESS.money:(c.data.CHAPTERS[0].startMoney??WAVE.openingMoney),barn:{x:map.barn.x,z:map.barn.z,hp,maxHp:hp,hitT:null},
    hero:{x,z,yaw:0,speed:0,moving:false,level:1,xp:0,xpNext:xpNext(c,1),ult:0,ultReady:false,casting:0,throwT:99,
      magnetR:HERO.magnet,revealR:HERO.reveal,auraR:HERO.auraR,padPlotId:null,padDwell:0,armT:0},
    bosses:[],enemies:[],towers:[],projectiles:[],coins:[],crates:[],
    plots:map.plots.map(p=>({id:p.id,chapter:p.chapter,x:p.x,z:p.z,padX:p.pad[0],padZ:p.pad[1],towerId:null,paid:0,payCarry:0,open:false})),
    perks:{owned:[],offer:null,pending:0,rerolls:1},unlocked:[],openPaths:[],
    stats:{kills:0,leaks:0,collected:0,autoCollected:0,stolen:0,dmgDealt:0,combo:0,bestCombo:0,chapterTimes:[],chapterStats:chapterStats(),picks:[]},endless:{wave:0},
  };
  for (const p of s.plots) c.plotById.set(p.id,p);
  refresh(c);
  if (save!==null) {
    readSave(c,save);
    if (practice) s.run.practice=true;
    restore(c,c.cp.wave??c.cp.chapter,'load');
  }
  else { c.emit('reset',{gen:s.gen,reason:'start'}); c.crateT=crateInterval(c); chapter(c,true); }
  return {
    state:s,
    get checkpoints() { return Object.freeze({...c.cp}); },
    save() { return clone({v:1,rules:RULES_VERSION,run:s.run,checkpoints:c.cp}); },
    setMove(x,z) {
      if (!Number.isFinite(x)||!Number.isFinite(z)) { c.mx=c.mz=0; return; }
      const scale=Math.max(1,Math.abs(x),Math.abs(z));
      const len=Math.max(1/scale,Math.hypot(x/scale,z/scale));
      c.mx=x/scale/len; c.mz=z/scale/len;
    },
    cmd(cmd) {
      const reason=command(c,cmd);
      if (reason) { c.emit('reject',{cmd:typeof cmd?.type==='string'?cmd.type:null,reason}); return {ok:false,reason}; }
      return {ok:true};
    },
    step(dt) {
      if (!Number.isFinite(dt)||dt<=0||frozen(s.phase)) return 0;
      c.acc+=Math.min(0.25,dt);
      const count=Math.min(15,Math.floor((c.acc+1e-12)/DT));
      for (let n=0;n<count;n++) {
        tick(c);
        if (frozen(s.phase)) { c.acc=0; return n+1; }
      }
      c.acc=Math.max(0,c.acc-count*DT); return count;
    },
    drainEvents() { const batch=c.events; c.events=[]; return batch; },
    towerInfo:id=>info(c,id),buildOptions:id=>options(c,id),recommendPlotId:()=>recommend(c),todo:()=>todo(c),
  };
}
