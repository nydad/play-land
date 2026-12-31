import { BOOMERANG, DAMAGE, DIFFICULTY, DT, FIRE, HERO, HONEY, MATCHUP, STATUS, SYNERGY, PERK_RULE as R, ULT, FLIGHT, CRATE, ENDLESS, FEVER, RALLY, LOGROLL, TRAP, SKILL_CHAPTER, GROUNDED } from '../data/constants.js';
import { towerMemory } from './towers.js';
import { addSlow, status, thresholds, waveHp, guardOf, darkened, splitWorm, leaderShare, holdWind, washSlime, holdable, waitAtBush, flipTurtle, stagDown } from './enemies.js';
import { spray, muskRate } from './musk.js';
import { guardMul, learn, tell, soak } from './guests.js';
import { omenFx } from './omen.js';
import { AFFIXES } from '../data/omens.js';
import { TIERS, ENEMIES, frostResistOf } from '../data/enemies.js';
import { newId, bump, random, dist2, position, dec, mix } from './world.js';
import { stat } from './perks.js';
import { matchupOf, huntable, preyMul } from './roles.js';
import { abState, tickTimed, vitalShot, vitalLine, addEmber, addFire, spreadPoison, pierceLine, giantTrap, mineAgain, iceSheet, extraBeams, seedPuff, seedShower, bellCheer, hasteOf } from './awaken.js';
import { ringStopped, chime } from './ward.js';
import { markBonus } from './hunt.js';
import { ZONE } from '../data/zones.js';
import { GEAR, gearAt } from '../data/gear.js';
import { resinAt, resinOn, resinHere } from './zones.js';
import { V5_WET_ELEC, V5_FROZEN_BLAST, V5_MATCH } from '../data/v5/tuning.js';
import { v5Affinity, v5Wary, v5Dealt, v5Vuln, v5Payload, v5Aim, v5Volley, v5Drop, v5Surface, roadSpot } from './v5.js';
import { deadRoad } from './v5-set.js';
import { climbLog, climbPush } from './v5-climb.js';
import { growDamage, growSpeed, growShot, growSteam, jarred, busyThrow, twoPots, stepSlow, glued, trapJam, secret, shareMark, scorch, rollBack } from './v5-grow.js';
import { V5_GROW } from '../data/v5/grow.js';
import { isSmall } from '../data/v5/horde.js';
import { bossHit } from './v5-bosses.js';

export const skillFrom=(c,id)=>c.rules?.skills?.[id] ?? SKILL_CHAPTER[id];
export function charge(c,amount) {
  const h=c.s.hero;
  if (c.s.chapter<skillFrom(c,'ult') || h.casting) return;
  h.ult=Math.min(1,h.ult+amount);
  if (h.ult===1 && !h.ultReady) { h.ultReady=true; c.emit('ultReady',{}); }
}
// On merged roads, the animal with the shortest way left is in front.
// 3.5.0 오소리: a digging badger is aimed at by its tunnel's head (`dig` of the way from where it stands to the barn), so a tower that reaches its 삽
// spot turns to it as the tunnel nears the barn (balance: on the plain 'first' order the towers kept shooting the wave walking past it, and two
// badgers in three broke out in front of a stage 16 board that covered every spot).
// The trial (c.rules.hoard): a thief on its way home (e.home) comes after every animal still on its way in; the hero looks at thieves first (act).
const left=(c,e)=>(c.paths.get(e.pathId).length-e.d)*(e.digging ? 1-e.dig : 1);
const after=e=>e.home ? 1e6 : 0;
const fleeing=e=>e.home;
function targetScore(c,source,e,mode,air,min,secondary) {
  // A 그림자 body that is blurred (e.blur, v3.1.6) cannot be aimed at, like a buried mole; pulses and area damage still reach it.
  if (e.hp<=0 || (!air && e.flying) || (!secondary && ((e.hidden && !e.revealed) || e.blur))) return null;
  // v3.1.7 the owl's night hunt: up in the sky, out of the hero's reach (only the towers that aim at the sky hit it).
  if (e.high && source===c.s.hero) return null;
  if (min || mode==='close') {
    const d2=dist2(source,e);
    if (min && d2<Math.max(0,min-e.size)**2) return null;
    if (mode==='close') return after(e)+d2;
  }
  if (mode==='strong') return after(e)-e.maxHp;
  return after(e)+(mode==='last' ? -left(c,e) : left(c,e));
}
export function select(c,source,r,mode,air,min=0,eligible=null,exclude=null,secondary=false) {
  let best=null, bestScore=Number.MAX_VALUE;
  for (const e of c.grid.near(source.x,source.z,r,c.targets)) {
    if (exclude?.includes(e.id) || (eligible && !eligible(e))) continue;
    const score=targetScore(c,source,e,mode,air,min,secondary);
    if (score===null) continue;
    if (!best || score<bestScore || (score===bestScore && e.id<best.id)) { best=e; bestScore=score; }
  }
  return best;
}
export function payload(c,owner,family,branchId,dmg,dtype,air,by='tower') {
  // Public projectile.payload is the fire-time snapshot. Only the receiving
  // enemy's vulnerabilities, defenses and remaining HP are read on impact.
  return { owner,family,branchId,dmg,dtype,air,by,crit:false,armorPierce:0,splash:0,knock:0,wet:0,slow:0,freeze:0,stun:0,
    poison:0,poisonMax:0,shred:0,melt:0,hunt:0,mark:0,bare:0,burst:null,shards:0,pierce:1,stagger:0,staggerT:0,flinch:0,castId:0,
    wetShock:(c.special.wetShock??0)*R.wetShock,
    shatter:(c.special.shatter??0)*R.shatter,bossHunter:(c.special.bossHunter??0)*R.bossHunter };
}
// roll=false (an awakened ability's own hits): no crit draw from c.rng, the caller decides p.crit from a mix() hash.
export function towerPayload(c,t,b,roll=true) {
  const p=payload(c,t.id,t.type,b.id,b.dmg,b.dtype,b.air);
  p.crit=roll && b.crit>0 && random(c)<b.crit; p.armorPierce=b.armorPierce;
  p.splash=b.splash; p.knock=b.knock; p.wet=b.wet; p.slow=b.slow; p.stun=b.stun;
  p.poison=b.poison; p.poisonMax=b.poisonMax; p.shred=b.shred; p.melt=b.melt; p.hunt=b.hunt; p.pierce=b.pierce; p.bare=b.bare;
  if (b.burst) p.burst={...b.burst};
  if (t.type==='cannon' && c.special.shrapnel) {
    p.shards=R.shards+c.special.shrapnel-1; p.shardSplash=stat(c,t.type,'splash',FLIGHT.shrapnelSplash);
  }
  if (b.id==='sniper' || t.type==='trap') p.mark=(c.special.mark??0)*R.mark;
  // 3.4.0 the dandelion's puff bursts in the air (areaHit) and seednet's grounds a bird `ground` s (hit); other payloads keep their shape.
  if (b.airBurst) { p.airBurst=true; p.ground=b.ground; }
  // 3.1.5 awakening: only the rows that ride on the payload set a field (a plain payload keeps its shape).
  const ab=b.ability;
  if (ab!==null) {
    if (ab.id==='legion') p.spread=ab.spread;
    else if (ab.id==='overcharge') p.bossStun=ab.boss;
    else if (ab.id==='lethal') p.lethal=t.id;
    // 3.4.0 끈끈 홀씨: the bird stays down `more` s longer and takes `mark` more while it is down (hit).
    else if (ab.id==='stickySeed') { p.ground+=ab.more; p.stick=ab.mark; }
  }
  if (c.rules?.v5) v5Payload(b,p);
  return p;
}
// v2 third round: a hornet's poison also melts the animal (`melt`): while poisoned it takes that
// much more damage from every source.
export function poison(c,e,stacks,dps,max,shred,owner,melt=0,time=STATUS.poisonTime,lethal=null) {
  // 3.6.0 a slick golden toad (sim/enemies.js spawn) takes no venom: only the hero's catch takes it (economy.catchToads).
  if (e.slick) return;
  const pool=c.mob.get(e).pool;
  pool.max=Math.max(pool.max,max); pool.stacks=Math.min(pool.max,pool.stacks+stacks);
  pool.dps=Math.max(pool.dps,dps); pool.shred=Math.max(pool.shred,shred); pool.melt=Math.max(pool.melt,melt);
  // A longer time (the hornet's lethal venom, 3.1.5) never shortens a venom that still has longer to run (3.2.0: a plain sting is 4 s
  // and used to cut a 5 s venom back to it).
  pool.owner=owner; pool.t=Math.max(pool.t,time); e.poison=pool.stacks;
  // 3.2.0: the awakened hornet whose venom is on the body stays on the pool while the pool lasts (`lethal`: its tower id, from the sting's
  // payload), whoever stung last, so 치명 독 spreads on the death whenever its venom is there. A spread carries the same hornet on.
  if (lethal!==null) pool.lethal=lethal;
  // 3.2.0: the armour the venom takes off now (points), for the view's cue on the body (only a venom that shreds sets it).
  if (pool.shred>0) e.shred=pool.shred*pool.stacks;
  // v3.0.7 sting: say it when the venom has eaten half and then all of an armoured animal's armour (the view flakes it off).
  const cut=e.armor>0 ? Math.min(1,pool.shred*pool.stacks/e.armor) : 0;
  if (cut>=0.5 && (cut>=1 ? pool.cut<1 : pool.cut<0.5)) c.events.push({type:'status',id:e.id,status:'shred',on:true,cut});
  pool.cut=cut;
}
// 3.7.0: also the resin's slow (enemies.moveEnemies).
export const slowFor=(e,amount)=>e.boss?amount*STATUS.bossSlow:amount;
// 3.4.0 홀씨 그물 (3.7.0: shared with the eagle's net and the feather pad): the bird drops to the road for `time` s, a ground body for every tower
// meanwhile (enemies.moveEnemies counts it down and lifts it again), and cannot be dropped again for `immune` s once it is up.
export function groundFlyer(c,e,m,time,immune) {
  m.grounded=Math.max(m.grounded,time); m.upImmune=immune; e.flying=false; e.grounded=true; status(c,e,'grounded',true);
}
// Seconds a new freeze/stun/flinch may still hold the animal: a stop starts with its first
// application and ends no later than start + the longest single duration applied to it (D3).
// m.stopT counts the stop's elapsed seconds in moveEnemies (not the tick counter, which saturates).
// v2.1 blue tier: freezes and stuns last TIER_TRAIT.frostResist as long (slows are cut where they apply); v3.1.6 silver: half as long.
// v3.1.8 얼음 길: on top of it, the stage's omen cuts an animal's freezes and stuns too (a boss has its own rules).
export const frostResist=(e,c)=>frostResistOf(TIERS[e.tier??0].trait)*(e.boss ? 1 : omenFx(c,e.wave)?.frost ?? 1);
export function stopFor(c,e,m,duration) {
  if ((!e.frozen && !e.stunned) || !Number.isFinite(m.stopT)) m.stopT=0;
  return Math.max(0,duration-m.stopT);
}
// A boss can be knocked back at most bossKnockCap m within any bossKnockWindow s (D3).
function bossKnockAllowance(c,m) {
  m.knockLog??=[];
  const window=Math.round(STATUS.bossKnockWindow/DT);
  let keep=0, used=0;
  for (const row of m.knockLog) if (c.tick-row.tick<window) { m.knockLog[keep++]=row; used+=row.d; }
  m.knockLog.length=keep;
  return Math.max(0,STATUS.bossKnockCap-used);
}
// Still resting from a freeze or a stun (D3). 3.2.0: the rest after the ice sheet's own short freeze (빙결 지대 II) is the sheet's alone
// (`sheetStop`, awaken.js touch): it keeps the sheet from freezing again at once, but it never blocks the pulse's longer freeze or a stun,
// so ★8 freezes at least as much as ★5.
const resting=m=>m.controlImmune>0 && !m.sheetStop;
// A freeze or a stun lands: the event first, then the longer of the time it holds and the new one; the ice sheet's own rest (sheetStop) is over.
const freezeFor=(c,e,m,time)=>{ if (!e.frozen) status(c,e,'frozen',true); e.frozen=Math.max(e.frozen,time); m.sheetStop=false; };
export const stunFor=(c,e,m,time)=>{ if (!e.stunned) status(c,e,'stun',true); e.stunned=Math.max(e.stunned,time); m.sheetStop=false; };
const ARMORED=['armored'];
// A mark: the body takes `value` more damage for `time` s. Marks never add (3.4.0: the scarecrow's rattle and the decoy's taunt meet
// the sniper's and the trap's card marks here). 3.4.0 review: the stronger live mark counts for its own time only. A stronger mark
// takes over and the weaker one waits underneath (m.underValue for m.under s, enemies.js brings it back when the stronger ends); an
// equal one refreshes; a weaker one never lengthens a stronger one. Before, the value and the time were maxed apart, so a rattle
// (0.12-0.18 for 3 s, every ~2 s) kept the decoy's 0.25 taunt alive for as long as it rattled instead of WARD.tauntTime.
// The old families only ever put one value on a body (the card mark), which refreshes exactly as before.
export function markFor(m,value,time) {
  if (!(m.mark>0)) { m.markValue=value; m.mark=time; }
  else if (value===m.markValue) m.mark=Math.max(m.mark,time);
  else if (value>m.markValue) { markUnder(m,m.markValue,m.mark); m.markValue=value; m.mark=time; }
  else markUnder(m,value,time);
}
// The mark waiting under the live one: the higher value wins, an equal one refreshes.
function markUnder(m,value,time) {
  if (!(m.under>0) || value>m.underValue) { m.underValue=value; m.under=time; }
  else if (value===m.underValue) m.under=Math.max(m.under,time);
}
// The hits whose damage follows the wave's health (w.hpMul, heroScale, chainPop): the hero's throw, the burst, the fire and a chain pop (the log's
// crush is weighed where it is made, logs).
const RISING=new Set(['hero','ult','fire','pop']);
// 3.9.0 꽃밭: a fountain's water hits a 도롱뇽 this many times as hard (its pulses also wash the slime, fire).
const WASHED=ENEMIES.salamander.ability.slime.fountain;
export function hit(c,e,p,x,z,scale=1,area=p.splash>0 || p.dtype==='elec' || p.dtype==='beam') {
  // 3.6.0 a slick golden toad takes no hit at all (it is off c.grid, so nothing aims at it; this stops a hit by id): the hero catches it.
  if (e.hp<=0 || e.slick) return;
  // v2.1 black tier: the first hit on a shielded animal does nothing but break the shield.
  if (e.shield) { e.shield=false; e.hitT=0; c.emit('shieldBreak',{id:e.id,x:e.x,z:e.z,...p.contact}); return; }
  const m=c.mob.get(e), table=DAMAGE[p.dtype];
  if (e.home && p.by==='hero') scale*=(c.rules.hoard ?? c.rules.v5).heroHome;
  const v5=c.rules?.v5;
  // 4.0.0 풍차 언덕 (sim/enemies.js): a leaf trap's pop flips a 거북 and a log flips one in its shell; a log or the ult fells a 큰뿔 사슴 in its charge's
  // warning or run. Before the hit, so the hit that does it lands at the new take (guardOf).
  if (e.type==='turtle' && (p.dtype==='spring' || (p.by==='log' && m.shell>0))) flipTurtle(c,e,m);
  else if (e.type==='stag' && (p.by==='log' || p.by==='ult')) stagDown(c,e,m);
  // v3.0.7 pairings (SYNERGY): wet animals take more lightning, frozen ones more cannon fire.
  const shock=e.wet && p.dtype==='elec', shatter=e.frozen && p.dtype==='blast';
  // 3.6.0 대장 사냥 표식: the endless forest's marks join the 보스 사냥꾼 card's term on every hit a leader takes, read at the hit (sim/hunt.js markBonus),
  // so a shot, a trap or a venom pool made before the last mark counts it too; 0 before the first mark and off the endless forest.
  const vuln=(m.mark>0?m.markValue:0)+m.pool.melt+(e.frozen?p.shatter:0)+(shock?(v5 ? V5_WET_ELEC : SYNERGY.shock.elec)+p.wetShock:0)+
    (shatter?(v5 ? (p.soak ? 0 : V5_FROZEN_BLAST) : SYNERGY.shatter.blast):0)+(v5 ? v5Vuln(e,p)+jarred(c,m,p,e) : 0)+(e.boss?p.bossHunter+markBonus(c.s):0);
  const cover=area && e.hidden && !e.revealed ? STATUS.hiddenAreaDamage : 1;
  // 3.6.0: a wave-scaled hit on an endless leader follows the leader's rise (enemies.leaderShare; the log's crush takes it in logs).
  const base=p.dmg*scale*cover*(e.boss && p.by==='ult' ? ULT.bossDamage : 1)*(e.boss && RISING.has(p.by) ? leaderShare(c,e.wave) : 1);
  // Archetype matchups (§20.D D1) come before armor: e.g. armored takes phys ×0.5, runners blast ×0.6.
  // Fourth round: branch specials hunt their prey (`hunt: { mul, tags }`).
  // v3.0.7 sting / flip: shredded armour (a flipped animal counts as all gone) also eases the armoured penalty.
  const cut=e.bare>0 ? 1 : e.armor>0 ? Math.min(1,m.pool.shred*m.pool.stacks/e.armor) : 0;
  const penalty=(v5 ? V5_MATCH : MATCHUP).armored[p.dtype]??1, eased=cut>0 && penalty<1 && huntable(e,ARMORED) ? (penalty+(1-penalty)*cut)/penalty : 1;
  // 3.5.0: a 고라니 running free and a 청개구리 hit by the family it wears take a share of the hit (sim/guests.js), so it prints as a resisted hit;
  // neither share is low enough for the resist notice (STATUS.resistNote): no single family is bad against them.
  // 5.0.0: 상성과 전공이 한 숫자다 (v5.js v5Affinity: 바닥 0.35, 꼭대기 2.2). 갑옷은 그 안에서 센다.
  const prey=v5 ? 1 : preyMul(e,p.hunt), affinity=v5 ? (typeof p.owner==='number' ? v5Affinity(c,e,p.dtype,p.hunt,{cut,pierce:p.armorPierce}) : 1) : (e.rolling?table.rolling:1)*matchupOf(e,p.dtype)*eased*(m.guest ? guardMul(e,m,p) : 1)*
    (e.type==='salamander' && p.family==='fountain' ? WASHED : 1);
  // v3.1.7: the ant king's ants and a curled hedgehog king take a share of every hit (enemies.guardOf).
  // v3.1.8 방벽: a steel-ringed elite takes AFFIXES.barrier.take of its first AFFIXES.barrier.hits hits (a venom tick is not a hit).
  const steel=m.barrier>0 && p.by!=='dot' ? (m.barrier--, AFFIXES.barrier.take) : 1;
  // 5.2.0 큰 놈은 요즘 너무 많이 쓴 종류의 초소에 대비하고 온다 (v5.js v5Wary).
  const wary=v5 && !isSmall(e) && c.towerById.has(p.owner) ? v5Wary(c,e,c.towerById.get(p.owner)) : 1;
  const raw=base*(p.crit?STATUS.critMul:1)*(1+vuln)*affinity*prey*(m.pher>0 || m.curl || m.shell>0 || m.take>0 ? guardOf(m,p) : 1)*steel*(v5 && e.openT>0 ? v5.open : 1)*wary;
  // Third round: say it once per tower family and animal when the matchup leaves little.
  if (affinity<=STATUS.resistNote && p.by==='tower') {
    const seen=(c.resistSeen??={})[p.family]??=new Set();
    if (!seen.has(e.type)) { seen.add(e.type); c.emit('resist',{family:p.family,enemy:e.type}); }
  }
  // v2.1: a flipped (bare) animal's armour counts nothing for any hit.
  const armor=v5 ? 0 : (e.bare>0?0:Math.max(0,e.armor-m.pool.shred*m.pool.stacks))*(1-p.armorPierce);
  const net=Math.max(raw*table.floor,raw-armor*table.armor);
  // 3.5.0 지렁이: a big direct hit only cuts it in two (enemies.splitWorm).
  if (e.gen!==undefined && splitWorm(c,e,m,p,net,x,z)) return;
  // 3.5.0 쇠똥구리: a hit can spend the snowball (m.ball, 0 for every other body) as well as the body.
  const hp=e.hp, ball=m.ball;
  let dmg=Math.min(hp+ball,Math.round(net*10)/10);
  // Spend actual damage after vulnerabilities and armour. Splash shares one cast budget across the field.
  if (p.by==='ult' && p.castId) {
    const ledger=c.ultLedger?.castId===p.castId ? c.ultLedger : c.prevUltLedger?.castId===p.castId ? c.prevUltLedger : null;
    const used=ledger?.dealt.get(e.id)??0, cap=(e.boss?ULT.bossCap:v5 && isSmall(e) ? 1 : ULT.targetCap)*e.maxHp;
    const left=Math.max(0,Math.floor(Math.min(cap-used,ledger?.remaining??0)*10+1e-6)/10);
    dmg=Math.min(dmg,left);
    if (ledger && dmg) {ledger.dealt.set(e.id,used+dmg);ledger.remaining-=dmg;}
  } else if (p.by==='log') {
    // 5.1.0: 통나무에 깔린 작은 놈은 다 쓰러진다.
    if (v5 && isSmall(e)) dmg=hp;
    else {
      const cap=Math.floor(e.maxHp*(e.boss?LOGROLL.bossCap:LOGROLL.hitCap)*(p.part ?? 1)*10+1e-6)/10;   // part: 되굴러오는 통나무 (v5-grow.js rollBack)
      dmg=Math.min(dmg,cap);
    }
  }
  // 5.1.0 비법은 정예와 보스를 정한 만큼까지만 깎는다 (v5-grow.js burn).
  else if (p.by==='secret') dmg=Math.min(dmg,p.most);
  // 5.2.0 더 버티기: 통나무는 체력의 몫으로 깎으므로 오래 버틴 뒤에는 큰 놈이 거기에도 익숙해진다 (v5-climb.js climbLog).
  if (v5 && (p.by==='log' || p.by==='ult' || p.by==='fire') && c.s.grow.climb && !isSmall(e)) dmg=Math.floor(dmg*climbLog(c)*10)/10;
  // 3.5.0 쇠똥구리: the snowball takes the hit first and the rest spills into the body (sim/guests.js soak); the log and fire melt it and land on the
  // body. `dmg` stays the whole hit (the tower's credit, the gauge), white snow numbers where the ball took a share (`ball`).
  const soaked=ball>0 ? soak(c,e,m,p,dmg) : 0;
  dmg=Math.min(dmg,hp+soaked);
  e.hp=Math.max(0,e.hp-(dmg-soaked));
  if (p.by==='dot' || p.by==='fire') c.events.push({type:'dot',id:e.id,dmg,dtype:p.dtype,...(soaked>0 && {ball:true})});
  else if (p.by==='secret' && (p.dtype==='fire' || p.dtype==='poison')) c.events.push({type:'dot',id:e.id,dmg,dtype:p.dtype,by:p.by});   // 끓는 꿀, 탄 자국, 독 구름
  else {
    e.hitT=0; e.hitX=e.x-x; e.hitZ=e.z-z;
    // syn: which pairing made this hit hit harder (the view colours its number): shock, shatter, sting or flip. 3.2.0: the sting and the flip
    // only when they really changed this hit: it is compared with the same hit against a body whose armour is whole (the flip's own
    // pops pierce armour, a sling hit on an armourless body gains nothing: neither wears the word).
    let syn=shock ? 'shock' : shatter ? 'shatter' : null;
    if (v5) { if (syn===null && cut>0 && penalty<1 && p.armorPierce<cut && p.family!=='hive' && huntable(e,ARMORED)) syn=e.bare>0?'flip':'sting'; }
    else if (syn===null && cut>0 && p.family!=='hive') {
      const plain=raw/eased, whole=Math.max(plain*table.floor,plain-e.armor*(1-p.armorPierce)*table.armor);
      if (Math.round(Math.min(hp,net)*10)>Math.round(Math.min(hp,whole)*10)) syn=e.bare>0?'flip':'sting';
    }
    c.events.push({type:'hit',id:e.id,dmg,dtype:p.dtype,crit:p.crit,blocked:net<raw*(1-STATUS.blockMark),resist:affinity*wary<=STATUS.resistMark,x:e.x,y:e.y,z:e.z,big:dmg>=50||p.crit,by:p.by,...(syn&&{syn}),...(soaked>0 && {ball:true}),...p.contact});
    // 3.5.0 the first guarded hit on a 고라니 and the first hit a 청개구리 takes in the colour it wears tell the rule once (sim/guests.js tell). The
    // frog's colour is still the one this hit was priced by (learn comes after).
    if (m.guest) {
      if (e.winded===false) tell(c,'waterDeer');
      else if (e.tint && p.owner!=='hero' && e.tint===p.family) tell(c,'treeFrog',{family:p.family});
    }
  }
  const t=c.towerById.get(p.owner);
  if (t) {
    t.dmgDealt+=dmg; if (v5 && !isSmall(e)) v5Dealt(c,t,dmg);
    const tm=towerMemory(c,t), stats=c.s.stats.chapterStats;
    tm.chapterDamage+=dmg;
    tm.recent.add(dmg);
    if (stats.mvp?.towerId===t.id) stats.mvp.dmgDealt=tm.chapterDamage;
    else if (!stats.mvp || tm.chapterDamage>stats.mvp.dmgDealt ||
      (tm.chapterDamage===stats.mvp.dmgDealt && t.id<stats.mvp.towerId)) {
      stats.mvp={towerId:t.id,family:t.type,dmgDealt:tm.chapterDamage};
    }
  }
  c.s.stats.dmgDealt+=dmg; c.s.stats.chapterStats.dmgDealt+=dmg;
  // 3.2.3: the burning log's own crush, fire and bombardment do not refill the gauge that fired them. 3.6.0: nor does anything while the log is
  // still in the air or rolling (the throw is 0.45 s where the old acorns fell for 1.6 s: the gauge stays as still as long as it did).
  // 5.1.0: 본편의 통나무는 피해가 아니라 잡은 점수로 찬다 (v5-grow.js growKill).
  if (!v5 && p.by!=='ult' && p.by!=='log' && p.by!=='fire' && !c.s.hero.casting && !c.s.logs?.length && (p.owner==='hero'||typeof p.owner==='number')) {
    const cost=c.data.TUNING.ultCost;
    const chapterCost=Array.isArray(cost)?cost[c.s.chapter-1]:cost;
    charge(c,dmg*c.ultCharge/(chapterCost*c.s.wave.hpMul));
  }
  m.lastBy=p.by; m.lastTower=typeof p.owner==='number'?p.owner:null;
  if (v5) growSteam(c,e,m,p);
  if (p.poison) {
    const fresh=p.spread && !e.poison;
    poison(c,e,1,p.poison,p.poisonMax,p.shred,p.owner,p.melt,STATUS.poisonTime*(p.wetPoison && e.wet ? p.wetPoison : 1),p.lethal ?? null);
    if (v5) m.pool.hunt=p.hunt;
    if (fresh) spreadPoison(c,e,p);
  }
  if (e.boss || e.type==='snail') thresholds(c,e);
  if (!e.hp) { c.deaths.push(e); return; }
  // 3.3.0 스컹크: a tower's shot that leaves it alive makes it spray a cloud where it stands (a kill, the hero's boomerang, venom and fire do not).
  if (e.type==='skunk' && p.by==='tower') spray(c,e,m);
  // 3.5.0 청개구리: a tower's hit that leaves it alive paints it in the tower's family (sim/guests.js learn).
  if (e.tint!==undefined) learn(c,e,p);
  // 3.5.0 쇠똥구리: the hit that broke or melted its snowball dazes it `daze` s, a stun under the usual rules (control recovery, a blue or silver
  // tier's and the 얼음 길's resistance).
  if (ball>0 && !m.ball) {
    const time=stopFor(c,e,m,ENEMIES.dungBeetle.ability.daze*frostResist(e,c));
    if (time>0 && (e.stunned || !resting(m))) stunFor(c,e,m,time);
  }
  if (p.wet) {
    if (!e.wet) status(c,e,'wet',true);
    const slow=slowFor(e,p.slow);
    e.wet=Math.max(e.wet,p.wet); addSlow(m,slow,p.wet); e.slow=Math.max(e.slow,slow);
  }
  // Control recovery (D3): a fresh freeze or stun needs the last one to have worn off controlImmune s ago,
  // and one stop (overlapping freezes and stuns) never outlasts its longest single application, so
  // staggered freeze fountains or coils cannot hold an animal in place.
  if (p.freeze) {
    if (e.boss) { addSlow(m,STATUS.bossFreeze,p.freeze); e.slow=Math.max(e.slow,STATUS.bossFreeze); }
    else if (e.frozen || !resting(m)) {
      const time=stopFor(c,e,m,p.freeze*frostResist(e,c));
      if (time>0) freezeFor(c,e,m,time);
    }
  }
  // Hero throws stagger (bosses take half) and, once evolved, make crowned animals flinch.
  if (p.stagger) {
    const amount=p.stagger*(e.boss?HERO.bossStagger:1);
    addSlow(m,amount,p.staggerT); e.slow=Math.max(e.slow,amount);
  }
  // The evolved flinch is a 0.4 s stop after resistance (bosses are not reduced), 4 s per target.
  if (p.flinch && (e.elite || e.boss) && !m.flinch && (e.stunned || !resting(m))) {
    const time=stopFor(c,e,m,p.flinch);
    if (time>0) { stunFor(c,e,m,time); m.flinch=HERO.flinchCooldown; }
  }
  if (p.stun && (e.stunned || !resting(m))) {
    // bossStun (the awakened coil, 3.1.5): a boss is stunned that long instead of the reduced share.
    const time=stopFor(c,e,m,(e.boss && p.bossStun ? p.bossStun : p.stun*(e.boss?STATUS.bossControl:1))*frostResist(e,c));
    if (time>0) stunFor(c,e,m,time);
  }
  if (p.mark) { markFor(m,p.mark,R.markTime); if (v5 && p.by!=='rattle') shareMark(c,e,p.mark,R.markTime); }
  // 3.4.0 홀씨 그물 (owner: "초소 2종류 발굴해봐"): a seed puff glues a flyer's wings and it drops to the road for `ground` s, a ground body
  // for every tower meanwhile (enemies.moveEnemies counts it down and lifts it again). Never a leader; never the glider or the hare, which
  // take off and land by themselves (moveEnemies sets their `flying`); never again within GROUNDED.immune s of getting up.
  // 3.7.0 솔숲 독수리 대장 (its row's `net`): the one leader a seed net brings down, for net.ground s, then net.immune s not; its next gust waits net.delay
  // s more (enemies.holdWind, at most a period).
  if (p.ground && e.flying && !(m.groundImmune>0)) {
    const net=m.species.ability.net;
    if (!e.boss && e.type!=='glider' && e.type!=='hare') { groundFlyer(c,e,m,p.ground,GROUNDED.immune); if (p.lay) v5Drop(c,e,p.owner); }
    else if (net) { groundFlyer(c,e,m,net.ground,net.immune); holdWind(c,e,m,net.delay); }
  }
  if (v5 && e.boss) bossHit(c,e,m,p);
  // 끈끈 홀씨 (awakened seednet): a bird that is down takes `stick` more from every hit for as long as it stays down (the mark keeps the
  // higher of two marks, never their sum).
  if (p.stick && m.grounded>0) markFor(m,p.stick,m.grounded);
  // v2.1 flip trap: turned over, the animal's armour counts nothing for `bare` s (bosses TRAP.bossBare of it).
  if (p.bare) {
    const time=e.boss ? p.bossBare || p.bare*TRAP.bossBare : p.bare;
    if (!(e.bare>0)) status(c,e,'bare',true);
    e.bare=Math.max(e.bare,time);
  }
  if (p.knock && !e.flying && !m.knock) {
    const ox=e.x, oz=e.z;
    let distance=Math.min(e.d,e.boss && p.bossPush ? p.bossPush : p.knock*(e.boss?STATUS.bossControl:1));
    if (e.boss) distance=Math.min(distance,bossKnockAllowance(c,m));
    if (c.rules?.v5) distance=climbPush(c,e,m,distance);
    if (distance>0) {
      if (e.boss) m.knockLog.push({tick:c.tick,d:distance});
      e.d-=distance; position(e,c.paths.get(e.pathId),m); c.grid.moved(e,ox,oz);
      m.knock=STATUS.knockImmune; c.events.push({type:'knock',id:e.id,dist:distance,...p.contact});
      // 3.5.0 오소리: pushed off its spot it stops digging now (guests.guestMove sets it to work again when it is back), not at the next tick.
      if (e.digging) { e.digging=false; status(c,e,'dig',false); }
    }
  }
}
export function launch(c,kind,source,target,p,height=1.1) {
  const tx=target.x, ty=target.id!=null?target.y+target.size*0.6:0.12, tz=target.z;
  const q={ id:newId(c),kind,x:source.x,y:height,z:source.z,vx:0,vy:0,vz:0,targetId:target.id??null,owner:p.owner,payload:p };
  const ballistic=kind==='chestnut'||kind==='mortar'||kind==='spike'||kind==='ultCone';
  // Lobbed shells land where the target stood at launch (no lead).
  const m={ age:0,tx,ty,tz,sx:q.x,sy:q.y,sz:q.z,ballistic,life:Math.max(DT,Math.hypot(tx-q.x,ty-q.y,tz-q.z)/FLIGHT.speed[kind]),
    reach:0,impactKind:null };
  c.shotMem.set(q,m); c.s.projectiles.push(q);
  c.events.push({type:'shot',owner:p.owner,family:p.family,branchId:p.branchId,kind,x:q.x,y:q.y,z:q.z,tx,ty,tz,targetId:q.targetId});
  return m;
}
export function areaHit(c,x,z,p,kind,all=false) {
  c.emit('explode',{x,z,r:p.splash,kind,power:Math.min(1,0.2+p.dmg/300)});
  // 3.4.0: a puff that bursts in the air (p.airBurst, the dandelion) reaches flyers and the owl's high hunt too, as the towers that aim at
  // the sky do (combat.js targetScore); every other splash stays on the ground.
  const sky=!!p.airBurst;
  // 5.0.0: 폭발은 가까운 p.cap마리만 온전히 맞고 나머지는 덜 맞는다.
  if (c.rules?.v5 && p.cap) {
    const near=c.grid.near(x,z,p.splash,c.area).filter(e=>e.hp>0 && (all||sky||!e.flying) && (sky||!e.high)).sort((a,b)=>dist2(a,{x,z})-dist2(b,{x,z}) || a.id-b.id);
    for (let i=0;i<near.length;i++) hit(c,near[i],p,x,z,i<p.cap ? 1 : c.rules.v5.spill);
    return;
  }
  for (const e of c.grid.near(x,z,p.splash,c.area)) if ((all||sky||!e.flying) && (sky||!e.high)) hit(c,e,p,x,z);
}
function shards(c,q,m,p,count,dmg,r,impactKind) {
  const phase=random(c)*Math.PI*2;
  for (let i=0;i<count;i++) {
    const angle=phase+2*Math.PI*i/count, radius=(FLIGHT.shardMinR+random(c)*FLIGHT.shardSpread)*p.splash;
    const part={...p,dmg,splash:r,knock:0,burst:null,shards:0};
    launch(c,'spike',q,{x:m.tx+Math.cos(angle)*radius,z:m.tz+Math.sin(angle)*radius},part,0.65).impactKind=impactKind;
  }
}
function impact(c,q,m) {
  const p=q.payload;
  if (p.splash) {
    const kind=q.kind==='ultCone'?'ult':m.impactKind??q.kind;
    // 5.0.0: 박격포와 왕대포의 착탄은 땅속 놈을 튀어나오게 한다.
    if (c.rules?.v5 && q.kind==='mortar') for (const e of c.grid.near(m.tx,m.tz,p.splash,c.area)) if (e.hp>0 && e.hidden) v5Surface(c,e);
    areaHit(c,m.tx,m.tz,p,kind,q.kind==='ultCone');
    if (p.ember && q.kind==='mortar') addEmber(c,m.tx,m.tz,p);
    if (p.scorch && q.kind==='spike') addEmber(c,m.tx,m.tz,{owner:p.owner,dmg:p.dmg,ember:{id:'ember',tier:1,r:p.scorch.burnR,time:p.scorch.burnTime,burn:p.scorch.burn}});
    if (p.burst) shards(c,q,m,p,p.burst.count,p.burst.dmg,p.burst.splash,'spike');
    if (p.shards) shards(c,q,m,p,p.shards,p.dmg*R.shardDmg,p.shardSplash,'shrapnel');
    if (p.shower) seedShower(c,q,m,p);   // 3.4.0 홀씨 소나기: this burst throws small puffs at the flyers around it
    return;
  }
  const e=c.enemyById.get(q.targetId);
  if (e && e.hp>0 && (p.air||!e.flying) && !(e.high && p.owner==='hero')) {
    if (p.line) vitalLine(c,m,p,e); else hit(c,e,p,m.sx,m.sz);
  }
  if (q.kind==='jet' && p.pierce>1) {
    const dx=m.tx-m.sx,dz=m.tz-m.sz,len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len,candidates=[];
    const jetRadius=0.2;
    for (const other of c.grid.near(m.sx,m.sz,m.reach,c.area)) {
      if (other===e||other.flying||other.hp<=0) continue;
      const dx=other.x-m.sx,dz=other.z-m.sz,along=dx*ux+dz*uz;
      const nearest=Math.min(m.reach,Math.max(0,along));
      if ((dx-nearest*ux)**2+(dz-nearest*uz)**2 <= (other.size+jetRadius)**2) candidates.push({other,along});
    }
    candidates.sort((a,b)=>a.along-b.along || a.other.id-b.other.id);
    for (let i=0;i<Math.min(p.pierce-1,candidates.length);i++) hit(c,candidates[i].other,p,m.sx,m.sz,1,true);
  }
}
// ---- 도토리 부메랑 (3.2.3): the hero's own throw ----
// The way out is straight, along the line from the hero's hand to the animal it was thrown at (the line turns with that animal while it lives, so a
// runner is still struck), `reach` m, slowing toward the turn. The way home is the same line bowed `bend` m to one side, so the two passes sweep two
// lanes beside each other. The base of the loop slides from the throwing point to the hero's hand wherever he has run to.
const smooth=u=>u*u*(3-2*u);
function throwBoomerang(c,h,aim,p,stage,sd) {
  const dx=aim.x-h.x, dz=aim.z-h.z, len=Math.hypot(dx,dz)||1, ux=dx/len, uz=dz/len;
  const kind=stage>=5 ? 'boomerang3' : stage>=3 ? 'boomerang2' : 'boomerang';
  const q={ id:newId(c),kind,x:h.x,y:0.85,z:h.z,vx:0,vy:0,vz:0,targetId:aim.id??null,owner:'hero',payload:p };
  const m={ age:0,boom:true,ux,uz,sx:h.x,sz:h.z,sd,pass:0,hits:0,seen:new Set(),back:{...p,dmg:p.dmg*BOOMERANG.back} };
  c.shotMem.set(q,m); c.s.projectiles.push(q);
  c.events.push({type:'shot',owner:'hero',family:'hero',branchId:null,kind,x:q.x,y:q.y,z:q.z,tx:h.x+ux*BOOMERANG.reach,ty:0.85,tz:h.z+uz*BOOMERANG.reach,targetId:q.targetId});
}
// One tick of a boomerang: moves it along its loop and strikes every body it touches (once a pass, at most BOOMERANG.maxHits a pass). True when it is home.
function flyBoomerang(c,q,m) {
  const h=c.s.hero, u=Math.min(1,m.age/BOOMERANG.flight), turn=2*Math.PI*u, w=smooth(u);
  const bx=m.sx+(h.x-m.sx)*w, bz=m.sz+(h.z-m.sz)*w;
  if (m.pass===0) {
    const e=c.enemyById.get(q.targetId);
    if (e && e.hp>0) {
      const dx=e.x-bx, dz=e.z-bz, len=Math.hypot(dx,dz);
      if (len>0.5) { m.ux=dx/len; m.uz=dz/len; }
    }
    if (u>=0.5) { m.pass=1; m.hits=0; m.seen.clear(); q.payload=m.back; }
  }
  // (ux, uz) is the way out; (-uz, ux) its left.
  const a=(1-Math.cos(turn))*0.5*BOOMERANG.reach, bow=m.pass===0 ? 0 : -BOOMERANG.bend*Math.sin(turn)*m.sd;
  q.x=bx+m.ux*a-m.uz*bow;
  q.z=bz+m.uz*a+m.ux*bow;
  q.y=0.85+0.3*Math.sin(Math.PI*u);
  if (u<1) {
    const near=c.grid.near(q.x,q.z,BOOMERANG.width,c.area);
    for (let i=0;i<near.length && m.hits<BOOMERANG.maxHits;i++) {
      const e=near[i];
      if (e.hp<=0 || e.high || e.blur || (e.hidden && !e.revealed) || m.seen.has(e.id)) continue;
      m.seen.add(e.id); m.hits++;
      hit(c,e,q.payload,q.x,q.z);
    }
  }
  return u>=1;
}
export function projectiles(c) {
  const list=c.s.projectiles;
  let keep=0;
  for (let i=0;i<list.length;i++) {
    const q=list[i], m=c.shotMem.get(q); m.age+=DT;
    const ox=q.x,oy=q.y,oz=q.z;
    let arrived=false;
    if (m.boom) {
      arrived=flyBoomerang(c,q,m);
      q.vx=(q.x-ox)/DT; q.vy=(q.y-oy)/DT; q.vz=(q.z-oz)/DT;
      if (!arrived) list[keep++]=q;
      continue;
    }
    if (m.ballistic) {
      const f=Math.min(1,m.age/m.life);
      q.x=m.sx+(m.tx-m.sx)*f; q.z=m.sz+(m.tz-m.sz)*f;
      q.y=m.sy+(m.ty-m.sy)*f+4*f*(1-f)*(q.kind==='ultCone'?0:q.kind==='mortar'?3:1);
      arrived=f>=1;
    } else {
      let e=c.enemyById.get(q.targetId);
      if (q.targetId!==null && (!e || e.hp<=0 || (e.flying && !q.payload.air))) {
        e=select(c,q,FLIGHT.retarget,'close',q.payload.air,0,q.payload.airBurst ? low : null); q.targetId=e?.id??null;
      }
      if (e) { m.tx=e.x; m.ty=e.y+e.size*0.6; m.tz=e.z; }
      const dx=m.tx-q.x,dy=m.ty-q.y,dz=m.tz-q.z,l=Math.hypot(dx,dy,dz);
      const f=l?Math.min(1,DT*FLIGHT.speed[q.kind]/l):1;
      q.x+=dx*f; q.y+=dy*f; q.z+=dz*f; arrived=f>=1;
    }
    q.vx=(q.x-ox)/DT; q.vy=(q.y-oy)/DT; q.vz=(q.z-oz)/DT;
    if (arrived) impact(c,q,m);
    else if (m.age<FLIGHT.life) list[keep++]=q;
  }
  list.length=keep;
}
// Secondary arcs can reach the older flying species. A glider evades even a jump during its glide.
const anyArc=e=>(!e.flying || e.type!=='glider') && !e.high;
// 5.0.0: 땅 초소의 번개는 새에게 튀지 않는다 (벼락 버섯의 공명만 하늘에 닿는다).
const landArc=e=>!e.flying && !e.high;
// 폭풍새총의 공명: 화살이 닿을 놈에서 셋에게 튀는 번개 한 줄기.
export function launchArc(c,t,b,first,arcs,dmg) {
  lightning(c,t,{id:'storm',chains:arcs,jump:3,air:true,ability:null},{...payload(c,t.id,t.type,'storm',dmg,'elec',true),hunt:b.hunt},first);
}
// power (3.1.5 낙뢰): how many times as hard the first body is struck; sky: the bolt comes down from the clouds, not from the tower.
export function lightning(c,t,b,p,first,power=1,sky=false) {
  const arcReaches=c.rules?.v5 && !b.air ? landArc : anyArc;
  const points=[sky ? [first.x,10,first.z] : [t.x,1.2,t.z]], used=c.chainIds;
  used.length=0;
  // v3.0.7 감전: a bolt that crosses a wet body jumps one more time (up to SYNERGY.shock.extraJumps) and reaches
  // further from it. A single big bolt (chains 1: the coil) keeps its one body.
  let e=first,scale=1,extra=0;
  // The awakened coil's extra arcs carry less of the big bolt than a storm's chain does (ab.falloff).
  const fall=b.ability?.falloff ?? STATUS.chainFalloff;
  for (let i=0;e && i<b.chains+extra;i++) {
    points.push([e.x,e.y+e.size,e.z]); used.push(e.id);
    const strike=i===0 ? scale*power : scale;
    if (p.splash) {
      for (const other of c.grid.near(e.x,e.z,p.splash,c.area)) if (arcReaches(other)) hit(c,other,p,t.x,t.z,strike);
    } else hit(c,e,p,t.x,t.z,strike);
    scale*=fall;
    const wet=b.chains>1 && e.wet>0;
    if (wet && extra<SYNERGY.shock.extraJumps) extra++;
    if (i+1<b.chains+extra) e=select(c,e,b.jump*(wet?SYNERGY.shock.jumpMul:1),'close',true,0,arcReaches,used,true);
  }
  c.emit('chain',{points,kind:b.id??'shroom',shock:extra>0,...(b.ability!==null && {awake:b.ability.tier})});
}
function beams(c,t,b,p,first,elapsed,m) {
  const used=c.chainIds, previous=t.beams, next=[], ab=b.ability;
  used.length=0;
  // 3.1.5: the awakened lens keeps heat across targets and pierces at full heat; the prism has beams more for a few seconds
  // after each kill (sim/awaken.js).
  const focus=ab!==null && ab.id==='focus' ? abState(m,ab) : null, count=ab!==null && ab.id==='rainbow' ? b.beam.beams+extraBeams(c,m,ab) : b.beam.beams;
  let e=first;
  for (let i=0;i<count && e;i++) {
    const old=previous.find(v=>v.targetId===e.id);
    let heat=old ? Math.min(1,old.heat+elapsed/b.beam.rampTime) : 0;
    if (focus!==null && !old && i===0 && c.tick-focus.lastTick<=FOCUS_TICKS) heat=Math.min(1,focus.last*(b.reso?.keepMarked && c.mob.get(e).mark>0 ? 1 : ab.keep)+elapsed/b.beam.rampTime);
    next.push({targetId:e.id,heat}); used.push(e.id);
    const scale=(1+heat*(b.beam.mult-1))/4;
    hit(c,e,p,t.x,t.z,scale);
    if (c.rules?.v5) scorch(c,e);
    if (focus!==null && i===0 && heat>=1) pierceLine(c,t,p,e,ab,focus,scale);
    if (i+1<count) e=select(c,t,t.range,t.targetMode,true,0,false,used,true);
  }
  if (focus!==null) { focus.last=next[0]?.heat ?? 0; focus.lastTick=c.tick; }
  t.beams=next;
}
// How long the lens remembers the heat of the target it lost (ticks).
const FOCUS_TICKS=Math.round(1.5/DT);
export function queenTargets(c,t,b) {
  const picks=c.swarmTargets, scores=c.swarmScores;
  picks.length=scores.length=0;
  for (const e of c.grid.near(t.x,t.z,t.range,c.targets)) {
    const score=targetScore(c,t,e,t.targetMode,b.air,b.minRange,false);
    if (score===null) continue;
    let at=picks.length;
    while (at>0 && (score<scores[at-1] || (score===scores[at-1] && e.id<picks[at-1].id))) at--;
    if (at>=b.bees) continue;
    for (let i=Math.min(picks.length,b.bees-1);i>at;i--) {
      picks[i]=picks[i-1];
      scores[i]=scores[i-1];
    }
    picks[at]=e;
    scores[at]=score;
  }
  return picks;
}
function fire(c,t,b,e,elapsed,swarm) {
  const m=towerMemory(c,t), p=towerPayload(c,t,b);
  if (t.type==='fountain' && b.id!=='jet') {
    bump(m,'pulses'); if (b.freezeEvery && m.pulses%b.freezeEvery===0) p.freeze=b.freezeDur;
    c.emit('pulse',{towerId:t.id,x:t.x,z:t.z,r:t.range,kind:b.id??'fountain'});
    for (const other of c.grid.near(t.x,t.z,t.range,c.area)) if (!other.flying) hit(c,other,p,t.x,t.z,1,true);
    if (c.slime?.length) washSlime(c,t.x,t.z,t.range);
    // 3.1.5 빙결 지대: every few pulses an ice sheet lies on the road ahead of the front animal.
    if (b.ability!==null && b.ability.id==='iceField' && m.pulses%b.ability.every===0) iceSheet(c,t,m,b.ability,e);
  } else if (t.type==='shroom') lightning(c,t,b,p,e);
  else if (b.beam) beams(c,t,b,p,e,elapsed,m);
  else {
    let kind=b.id;
    if (t.type==='hive') kind=b.id==='hornet'?'hornet':'bee';
    if (t.type==='sling'&&!kind) kind='pinecone';
    if (t.type==='dandelion'&&!kind) kind='puff';   // 3.4.0: Lv1-3 puffs; the branches fly as 'fluff' and 'seednet'
    if (t.type==='cannon' && kind!=='mortar') kind='chestnut';
    const shots=b.bees||b.shots, ab=b.ability;
    if (ab!==null && ab.id==='ember') p.ember=ab;
    for (let i=0;i<shots;i++) {
      const plain=i?{...p,crit:b.crit>0 && random(c)<b.crit}:p;
      // 3.1.5 급소 사격: every few shots the sniper's dart is a piercing one (a copy; the sling's second shot stays plain).
      // 3.4.0 홀씨 소나기: every few puffs carry the seed shower to their burst (awaken.seedPuff, seedShower).
      const part=i===0 && ab!==null ? ab.id==='vital' ? vitalShot(m,ab,plain) : ab.id==='seedShower' ? seedPuff(m,ab,plain) : plain : plain;
      launch(c,kind,t,swarm?swarm[i%swarm.length]:e,part).reach=t.range;
      if (i===0 && b.reso?.arcEvery) v5Volley(c,t,m,b,e);
      if (t.type==='sling' && c.doubleShot && random(c)<c.doubleShot) {
        launch(c,kind,t,e,{...plain,crit:b.crit>0 && random(c)<b.crit});
      }
    }
  }
}
export function act(c) {
  const h=c.s.hero;
  c.heroCooldown-=DT;
  // 5.0.0: 초소를 받치는 동안 대장은 던지지 않는다 (5.1.0: 바쁜 손을 들면 던진다).
  if (c.rules?.v5 && h.boost!=null && !secret(c,'throw')) c.heroCooldown=Math.max(0,c.heroCooldown);
  else if (c.heroCooldown<=1e-9) {
    const e=(c.rules?.hoard || c.rules?.v5 ? select(c,h,HERO.range,'close',true,0,fleeing) : null) ?? select(c,h,HERO.range,'first',true);
    if (e) {
      const stage=h.stage??0, p=heroPayload(c);
      p.dmg*=BOOMERANG.dmg[Math.min(stage,BOOMERANG.dmg.length-1)];
      p.stagger=stage>=1?HERO.staggerEvolved:HERO.stagger; p.staggerT=HERO.staggerTime;
      p.flinch=stage>=3?HERO.flinch:0;
      p.crit=random(c)<c.heroCrit;
      // The loop swings to a side that the tick decides (a hash, not the run's random stream); the second boomerang takes the other.
      const sd=mix(c.s.run.seed,c.tick,0xb0e)<0.5 ? -1 : 1;
      throwBoomerang(c,h,e,p,stage,sd); h.throwT=0;
      // Evolution 2: a second animal in reach takes its own boomerang (own crit roll).
      const second=stage>=2 ? select(c,h,HERO.range,'first',true,0,false,[e.id]) : null;
      if (second) throwBoomerang(c,h,second,{...p,crit:random(c)<c.heroCrit},stage,-sd);
      if (!h.moving) h.yaw=Math.atan2(e.x-h.x,e.z-h.z);
      c.heroCooldown=Math.max(-DT,c.heroCooldown)+1/BOOMERANG.rate;
      if (c.rules?.v5) busyThrow(c);
    } else c.heroCooldown=0;
  }
  const bossAlive=c.s.bosses.length>0, night=omenFx(c)?.range ?? 1;
  for (let i=0;i<c.s.towers.length;i++) {
    const t=c.s.towers[i];
    // v3.1.7 the owl's darkness: a tower inside a dark circle reaches ENEMIES.owl.ability.darkReach of its range for the tick (the leaf trap's
    // laying reach is not a sight line and stays as it is). v3.1.8 밤: the stage's night takes its own share off every sight line, and the two multiply.
    const reach=t.type==='trap' ? 1 : (bossAlive && darkened(c,t) ? DARK_REACH : 1)*night;
    if (reach<1) { const full=t.range; t.range=full*reach; actTower(c,t); t.range=full; }
    else actTower(c,t);
  }
}
const DARK_REACH=ENEMIES.owl.ability.darkReach;
// 3.4.0 홀씨 (owner: "초소 2종류 발굴해봐"): the puff is aimed at a flyer before anything on the ground, but never at the owl up in its high
// hunt (a floating puff cannot chase it up there); a burst beside it still reaches it (areaHit), the one way a puff touches it.
const skyward=e=>e.flying && !e.high, low=e=>!e.high;
function actTower(c,t) {
  const m=towerMemory(c,t), b=m.base;
  if (t.stunned || t.disabled) { t.targetId=null; t.beams.length=0; return; }
  if (!b.rate) return;
  // The rally horn adds to the hero's own cheer (v2.1).
  // 3.3.0 스컹크: a tower inside a skunk's cloud fires at a part of that speed (musk.js).
  // 3.4.0 종소리 응원: a tower an awakened chime woke fires faster for a few seconds (sim/awaken.js).
  const speed=(1+(t.cheered?c.cheer:0)+(c.s.hero.rallyT>0?RALLY.rate:0))*(t.overdrive?1+CRATE.rate:1)*(c.s.fever.t?FEVER.rate:1)*(c.fields.length ? muskRate(c,t) : 1)*
    (m.haste>c.tick ? hasteOf(m) : 1)*(c.rules?.v5 ? growSpeed(c,t,m) : 1);
  // 3.1.5 each awakened ability on a timer (the sling's shower, the jet's wave, the storm's bolt) runs on the tower's own speed.
  if (b.ability!==null && b.ability.timed) tickTimed(c,t,m,b,b.ability,speed);
  // Cooldown is measured in attack cycles, so aura changes apply immediately.
  m.cooldown-=DT*b.rate*speed;
  // 5.1.0 이어쏘기: 덤으로 받은 한 발은 제 박자를 안 건드린다 (v5-grow.js growShot).
  const extra=m.gift===true && m.cooldown>1e-9, beat=m.cooldown;
  if (m.cooldown>1e-9 && !extra) return;
  if (extra) {
    m.cooldown=0;
    actShot(c,t,m,b,speed);
    if (m.cooldown>0) m.gift=false;
    m.cooldown=beat; return;
  }
  actShot(c,t,m,b,speed);
  if (c.rules?.v5 && m.cooldown>0) growShot(c,t,m);
}
function actShot(c,t,m,b,speed) {
  // v2.1 leaf trap: a full stock keeps the cooldown at 0, so a popped trap is replaced on the next tick.
  if (t.type==='trap') { m.cooldown=lay(c,t,b) ? Math.max(-DT*b.rate*speed,m.cooldown)+1 : 0; return; }
  // 3.4.0 the scarecrow's rattle needs no target lock either; with nothing to rattle it waits at a ready cooldown, as the trap does.
  if (t.type==='scarecrow') { m.cooldown=rattle(c,t,b,m) ? Math.max(-DT*b.rate*speed,m.cooldown)+1 : 0; return; }
  // A self-centered water pulse needs no target lock; even a hidden ground
  // animal can be inside it. Jets still acquire a visible primary target.
  const pulse=t.type==='fountain' && b.id!=='jet';
  const swarm=b.id==='queen' ? queenTargets(c,t,b) : null;
  // 3.4.0 the dandelion (an air-burst tower) looks for a flyer in reach first and only then at the ground (sky first).
  const e=swarm ? swarm[0] : c.rules?.v5 && v5Aim(c,t,b,o=>targetScore(c,t,o,'first',b.air,b.minRange,false)!==null) || (b.airBurst ? select(c,t,t.range,t.targetMode,true,0,skyward) ?? select(c,t,t.range,t.targetMode,true,b.minRange,low) :
    select(c,t,t.range,t.targetMode,b.air,b.minRange,false,null,pulse));
  t.targetId=e && (!pulse || !e.hidden || e.revealed)?e.id:null;
  if (!e) { t.beams.length=0; m.cooldown=0; return; }
  t.yaw=Math.atan2(e.x-t.x,e.z-t.z);
  fire(c,t,b,e,t.fireT,swarm); t.fireT=0;
  m.cooldown=Math.max(-DT*b.rate*speed,m.cooldown)+1;
}
// ---- 3.4.0 짚 허수아비 (scarecrow): the rattle ----
// What a rattle reaches: a living body that is not hidden (unless revealed) and not up in the owl's night hunt; flyers too.
const rattled=e=>e.hp>0 && !e.high && !(e.hidden && !e.revealed);
// Every body in reach takes the rattle (by 'rattle': a skunk sprays only at a tower's shot) and is marked `scare` more damage for
// R.markTime s (hit's mark: the higher mark wins, none adds). The chime (b.ring) also rattles for a tower a leader stopped inside its
// ring: it wakes it, digs a buried one b.dig s out and blows the skunks' clouds away (sim/ward.js). A fallen scarecrow (t.straw) does
// nothing. Its crit comes from a hash of the tick, not the run's random stream. Returns whether it rattled.
function rattle(c,t,b,m) {
  if (t.straw>0) { t.targetId=null; return false; }
  const near=c.grid.near(t.x,t.z,t.range,c.area);
  // 5.0.0: 종소리에 두더지가 솟는다.
  if (c.rules?.v5 && b.ring>0) for (const e of near) if (e.hp>0 && e.hidden) v5Surface(c,e);
  let first=null;
  for (let i=0;i<near.length && first===null;i++) if (rattled(near[i])) first=near[i];
  const ring=b.ring>0 && ringStopped(c,t,b.ring);
  t.targetId=first?.id ?? null;
  if (first===null && !ring) return false;
  bump(m,'pulses');
  c.emit('pulse',{towerId:t.id,x:t.x,z:t.z,r:t.range,kind:b.id??'scarecrow'});
  if (first!==null) {
    const p=towerPayload(c,t,b,false);
    p.by='rattle'; p.mark=b.scare; p.crit=b.crit>0 && mix(c.s.run.seed,c.tick,t.id*64+1)<b.crit;
    if (b.reso?.stunEvery && m.pulses%b.reso.stunEvery===0) p.stun=b.reso.stun;
    t.yaw=Math.atan2(first.x-t.x,first.z-t.z);
    for (let i=0;i<near.length;i++) if (rattled(near[i])) hit(c,near[i],p,t.x,t.z,1,true);
    // 5.2.0 덤으로 찍기: 다 찍은 뒤에 번진다. 그래야 소리가 안 닿는 놈에게 간다.
    if (c.rules?.v5 && secret(c,'markshare')) for (const e of [...near]) if (rattled(e)) shareMark(c,e,p.mark,R.markTime);
  }
  if (ring) {
    const woken=chime(c,t,b);
    if (woken.length && b.ability!==null && b.ability.id==='bellCheer') bellCheer(c,t,b.ability,woken);
  }
  t.fireT=0;
  return true;
}
// ---- v2.1 낙엽 덫 (leaf trap) ----
// Trap spots of a tower: the road points k × TRAP.spacing before the barn door (one global lattice, so two towers share
// spots; v2.2: counted from the door, so roads that merge share the spots of the stretch they share) inside its circle,
// on every open ground road. Per road they are ranked by route distance (rank 0: where animals enter the reach); the
// list interleaves the roads rank by rank. A shared spot is listed once per road that walks it. Cached per reach and
// open roads.
function spotsFor(c,t) {
  const m=towerMemory(c,t), key=t.range+'|'+c.s.openPaths.join(',');
  if (m.spotKey===key) return m.spots;
  const spots=[];
  const dead=c.rules?.v5 ? deadRoad(c) : null;   // 5.0.0: 울타리가 뚫린 뒤 아무도 안 걷는 길
  c.s.openPaths.forEach((pathId,road)=>{
    const route=c.paths.get(pathId);
    if (!route || route.air || pathId===dead) return;
    const list=[], seen=new Set(), length=route.length;
    // The chord of the circle on each segment, as in world.coverage.
    for (const g of route.segments) {
      const dx=t.x-g.x, dz=t.z-g.z, along=dx*g.dx+dz*g.dz, half2=t.range**2-(dx*g.dz-dz*g.dx)**2;
      if (half2<=0) continue;
      const half=Math.sqrt(half2), lo=g.start+Math.max(0,along-half), hi=g.start+Math.min(g.end-g.start,along+half);
      for (let k=Math.ceil((length-hi)/TRAP.spacing-1e-9); k*TRAP.spacing<=length-lo+1e-9; k++) {
        if (seen.has(k)) continue;
        seen.add(k);
        const d=length-k*TRAP.spacing;
        list.push({pathId,road,d,x:g.x+g.dx*(d-g.start),z:g.z+g.dz*(d-g.start)});
      }
    }
    list.sort((a,b)=>a.d-b.d).forEach((spot,rank)=>{ spot.rank=rank; spots.push(spot); });
  });
  spots.sort((a,b)=>a.rank-b.rank || a.road-b.road);
  m.spots=spots; m.spotKey=key;
  return spots;
}
// No trap of any tower lies on the spot (v2.2: on the ground, whichever road laid it: merged roads share their spots).
const free=(c,spot)=>!c.s.traps.some(q=>(q.x-spot.x)**2+(q.z-spot.z)**2<(TRAP.spacing/2)**2);
// The flip's prey: the ground animal with the largest max HP that its hunt names (snails, beetles, the king beetle, the
// bear, crowned elites and every boss), within reach + look. Ties go to the lower id.
function heaviest(c,t) {
  let best=null;
  for (const e of c.grid.near(t.x,t.z,t.range+TRAP.look,c.targets))
    if (e.hp>0 && !e.flying && huntable(e,['armored','tank']) && (!best || e.maxHp>best.maxHp || (e.maxHp===best.maxHp && e.id<best.id))) best=e;
  return best;
}
// Lay one trap, unless the tower's stock is on the road already. In front of the newest arrival within reach + look
// (hidden ones too, never a flyer), or at the feet of the flip's heavy prey; else at the first free entrance spot.
// refill (wave start) always takes the entrance spots. Never rolls the RNG and ignores the target mode.
export function lay(c,t,b,refill=false) {
  t.targetId=null;
  let owned=0;
  for (let i=0;i<c.s.traps.length;i++) if (c.s.traps[i].owner===t.id && !c.s.traps[i].free) owned++;
  if (owned>=b.traps) return false;
  const spots=spotsFor(c,t);
  let e=null, spot=null;
  if (!refill) {
    const heavy=b.bare>0 ? heaviest(c,t) : null;
    e=heavy ?? select(c,t,t.range+TRAP.look,'last',false,0,false,null,true);
    if (e) {
      const ahead=e.d+(heavy?TRAP.heavyLead:TRAP.lead)-1e-9;
      for (const s of spots) if (s.pathId===e.pathId && s.d>=ahead && (!spot || s.d<spot.d) && free(c,s)) spot=s;
    }
  }
  spot??=spots.find(s=>free(c,s));
  if (!spot) return false;
  const q={id:newId(c),owner:t.id,pathId:spot.pathId,d:spot.d,x:spot.x,z:spot.z,armT:TRAP.arm};
  c.s.traps.push(q);
  t.yaw=Math.atan2(q.x-t.x,q.z-t.z); t.fireT=0; t.targetId=e?.id ?? null;
  c.emit('trapLay',{towerId:t.id,id:q.id,x:t.x,z:t.z,tx:q.x,tz:q.z});
  return true;
}
// Every wave starts with full stocks (a visible ritual). Traps still on the road stay where they are; the missing ones go
// to the entrance spots, so after a retry or a reload (no trap survives a restore) every trap starts there.
export function refillTraps(c) {
  for (const t of c.s.towers) if (t.type==='trap' && !t.stunned && !t.disabled) {
    const b=towerMemory(c,t).base;
    while (lay(c,t,b,true));
  }
}
// An armed trap pops under the frontmost ground animal touching it (a mole digging into it from below too). The pop
// hits in full (no hidden cover), tosses the animal (stun, D3) and throws a mole up for `surface` s; a burrowed boss is
// only revealed. The carpet (pop > 0) tosses every ground animal within pop m. Traps keep working while their tower is
// stunned or buried; only laying stops.
const skyTrap=(c,q)=>c.rules?.v5 && !!towerMemory(c,c.towerById.get(q.owner) ?? c.s.towers[0]).base.reso?.sky;
export function traps(c) {
  const list=c.s.traps;
  if (!list.length) return;
  let keep=0;
  for (let i=0;i<list.length;i++) {
    const q=list[i];
    if (q.armT>0) { q.armT=dec(q.armT,DT); list[keep++]=q; continue; }
    let front=null, ahead=0;
    for (const e of c.grid.near(q.x,q.z,TRAP.trigger,c.area)) {
      if (e.hp<=0 || (e.flying && !skyTrap(c,q)) || e.airborne) continue;
      const way=after(e)+left(c,e);
      if (!front || way<ahead || (way===ahead && e.id<front.id)) { front=e; ahead=way; }
    }
    if (!front) { list[keep++]=q; continue; }
    const owner=c.towerById.get(q.owner);
    if (!owner) continue;
    const om=towerMemory(c,owner), b=om.base, p=towerPayload(c,owner,b), ab=b.ability;
    // 3.1.5: the awakened flip's every n-th pop is a giant trap (sim/awaken.js giantTrap sets the payload; the radius is widened here).
    const giant=ab!==null && ab.id==='giantTrap' && giantTrap(om,ab,p);
    if (q.mines && ab!==null && ab.id==='minefield') p.dmg*=ab.mul;
    const radius=giant ? Math.max(TRAP.trigger,ab.r) : b.pop;
    const victims=giant || b.pop>0 ? c.grid.near(q.x,q.z,Math.max(TRAP.trigger,radius,b.reso?.sky ?? 0),c.area).filter(e=>e.hp>0 && !e.airborne && (b.reso?.sky ? e.flying || dist2(e,q)<=(Math.max(TRAP.trigger,radius)+e.size)**2 : !e.flying)) : [front];
    for (const e of victims) {
      if (e.hidden) {
        const m=c.mob.get(e);
        if (e.boss) m.reveal=Math.max(m.reveal,TRAP.bossReveal);
        else m.surfaceT=Math.max(m.surfaceT,b.surface);
      }
      hit(c,e,p,q.x,q.z,1,false);
    }
    // 홀라당 덫의 공명: 덫이 터지며 둘레를 친다.
    if (b.reso?.blast) areaHit(c,q.x,q.z,{...p,dtype:'blast',dmg:p.dmg*b.reso.blast,splash:b.reso.blastR,stun:0,bare:0,bossBare:0},'spike');
    if (c.rules?.v5) trapJam(c,q);
    const perk=c.doubleShot>0 && random(c)<c.doubleShot;
    // 3.1.5 지뢰밭: the awakened carpet arms a popped trap again (a trap that sprang by the perk keeps only the perk's second pop).
    const mine=!perk && ab!==null && ab.id==='minefield' && mineAgain(q,ab);
    const rearm=perk || mine;
    c.emit('trapPop',{id:q.id,towerId:q.owner,x:q.x,z:q.z,ids:victims.map(e=>e.id),rearm,...(giant && {giant:radius}),...(mine && {mine:true})});
    if (rearm) { q.armT=TRAP.arm; list[keep++]=q; }
  }
  list.length=keep;
}
export function dots(c) {
  const enemies=c.s.enemies;
  for (let i=0;i<enemies.length;i++) {
    const e=enemies[i];
    if (e.hp<=0 || !e.poison) continue;
    const pool=c.mob.get(e).pool;
    pool.clock+=DT; pool.t=Math.max(0,pool.t-DT);
    if (pool.clock>=STATUS.dotPeriod-1e-9) {
      pool.clock=0;
      const p=payload(c,pool.owner,'hive',null,pool.dps*pool.stacks*STATUS.dotPeriod,'poison',true,'dot');
      if (c.rules?.v5) p.hunt=pool.hunt;
      hit(c,e,p,e.x,e.z);
    }
    if (pool.t<=1e-9 && e.hp>0) { pool.t=pool.max=pool.dps=pool.shred=pool.melt=pool.stacks=pool.clock=pool.cut=e.poison=0; pool.owner=pool.lethal=null; if (e.shred!==undefined) e.shred=0; }
  }
}
const living = e => e.hp > 0;
// 3.6.0 불 통나무, one throw (owner: "대장의 통나무랑 폭격이 같이 있는 것도 이상하고 맞추기도 힘들어"). 3.2.3 rolled the log down the road beside the
// hero, the way he faced, and dropped the bombardment where it stopped, so a log thrown the wrong way spent both halves on an empty road. Now the
// button throws the burning log at a spot the sim chooses (logTarget): it lands on the road there, bursts (a budget in the old bombardment's form, its
// acorn 22 + 4.2 a wave, in one blast: logBurst) and rolls from there back up the road toward the burrow, through the file that walks into it, crushing (logs() below) and laying
// fire (awaken.js addFire). The gauge is the old bombardment's and empties at the press; the skill is refused while the last log still rolls or the
// hero is still in the throw ('busy') and when nothing is within reach ('noTarget': the gauge stays full).
export function startUlt(c) {
  const h=c.s.hero;
  if (!h.ultReady) return 'notReady';
  if (h.casting>0 || c.s.logs.length) return 'busy';
  // The aim the HUD showed, while its body is still a valid throw; else the best one now.
  const spot=logTarget(c,h.logPreview);
  if (!spot) return 'noTarget';
  const route=c.paths.get(spot.pathId), wide=logWide(c), reach=logReach(c);
  const log={id:newId(c),pathId:spot.pathId,d:spot.at,end:0,dir:-1,x:0,z:0,yaw:0,wide,fire:true};
  const mem={segment:0,hit:new Set(),road:logRoad(c,spot.pathId),width:wide?LOGROLL.evolvedWidth:LOGROLL.width,hits:c.rules?.v5 ? Infinity : wide?LOGROLL.evolvedHits:LOGROLL.maxHits,
    dmg:(LOGROLL.dmg+LOGROLL.waveDmg*Math.min(c.s.wave.latest,ENDLESS.maxRewardIndex))*c.s.wave.hpMul,laid:spot.at,start:spot.at,fire:firePayload(c)};
  position(log,route,mem);
  // Back up the road toward the burrow, through the file behind the spot; a spot at the very mouth rolls toward the barn instead.
  if (spot.at<LOGROLL.turn) log.dir=1;
  log.end=log.dir<0 ? Math.max(0,spot.at-reach) : Math.min(route.length,spot.at+reach);
  (c.logMem??=new WeakMap()).set(log,mem);
  c.s.logs.push(log);
  h.ult=0; h.ultReady=false; h.logPreview=null; c.logAim=null;
  h.casting=ULT.throwTime; c.cast={crateCharge:0};
  h.yaw=Math.atan2(log.x-h.x,log.z-h.z);
  c.emit('logRoll',{...log,length:Math.abs(log.d-log.end),from:{x:h.x,z:h.z},targetId:spot.id});
  logBurst(c,log.x,log.z);
  layFire(c,log,mem);
}
// The burst where the log lands: the old bombardment's budget (ULT.count acorns of its hit, the same +12% a hero stage to the Lv20 evolution) in one
// blast of radius ULT.burst (Lv29: ULT.evolvedBurst) on every body there, flyers too (the owl's high hunt excepted), shared out evenly: each body's
// share is at most what is left over the bodies left, so a lone body takes the whole of it up to its cap (ULT.targetCap of its health, a leader
// ULT.bossCap, and a leader takes ULT.bossDamage of a hit, as the acorns did). Nearest first, ties by id. The ledger (hit) keeps the totals.
export function logBurst(c,x,z) {
  const h=c.s.hero, grand=(h.stage??0)>=ULT.evolvedStage, r=grand ? ULT.evolvedBurst : ULT.burst;
  const per=(ULT.dmg+ULT.waveDmg*Math.min(c.s.wave.latest,ENDLESS.maxRewardIndex))*c.s.wave.hpMul*(1+ULT.evolutionDmg*Math.min(h.stage??0,ULT.evolutionStages));
  c.castSeq=(c.castSeq??0)+1; c.prevUltLedger=c.ultLedger??null;
  c.ultLedger={castId:c.castSeq,dealt:new Map(),remaining:ULT.count*per};
  const bodies=c.grid.near(x,z,r,[]).filter(e=>e.hp>0 && !e.high)
    .map(e=>({e,d:(e.x-x)**2+(e.z-z)**2})).sort((a,b)=>a.d-b.d || a.e.id-b.e.id);
  c.emit('ult',{x,z,r});
  for (let i=0;i<bodies.length;i++) {
    const ledger=c.ultLedger;
    if (ledger.remaining<=0) break;
    const e=bodies[i].e;
    if (e.hp<=0) continue;
    const p=payload(c,'hero','hero',null,ledger.remaining/(bodies.length-i),'blast',true,'ult');
    p.knock=ULT.knock; p.castId=ledger.castId;
    // Area damage, as the acorns' splash was (areaHit): a buried, unrevealed body takes STATUS.hiddenAreaDamage of its share (CONTRACT D7).
    hit(c,e,p,x,z,1,true);
  }
}
export function finishCast(c) {
  c.s.hero.casting=0;
  if (c.cast?.crateCharge) charge(c,c.cast.crateCharge);
  c.cast=null;
}

// ---- Hero controller (v1.2) ----
export function heroDamage(c) {
  const h=c.s.hero;
  if (c.rules?.v5) return growDamage(c);
  // 3.2.0: the throw stops growing at the Lv20 evolution; the Lv25 and Lv29 evolutions add no damage.
  const levels=Math.min(h.level,HERO.damageCap)-1;
  return stat(c,'heroStat','dmg',(HERO.dmg+levels*HERO.levelDmg)*heroScale(c));
}
// How much tougher the current wave's animals are than stage 1's first wave (no swarm discount), never below 1.
// A throw keeps its share of an animal's health from stage to stage (playtest 3.0.5).
export function heroScale(c) {
  const hpMul=c.data.TUNING?.chapterHpMul, first=hpMul ? hpMul[0]*DIFFICULTY[c.s.difficulty].hp : 0;
  const w=c.s.wave, latest=Math.max(1,w.latest||1);
  // 3.4.3: and the acorn factor of the newest story wave still out (an early-called wave that cleared first leaves the older one's), so a throw
  // keeps its share of an animal that factor made tougher.
  const scale=first>0 ? waveHp(c,latest,null)*(w.running?.at(-1)?.adapt ?? 1)/first : 1;
  return Number.isFinite(scale) ? Math.max(1,scale) : 1;
}
function heroPayload(c) { return payload(c,'hero','hero',null,heroDamage(c),'phys',true,'hero'); }
function honeyRadius(c) {
  return ((c.s.hero.stage??0)>=4?HONEY.evolvedRadius:HONEY.radius)*(c.honeyR??1);
}
export function honeyTime(c) { return (c.s.hero.stage??0)>=4?HONEY.evolvedTime:HONEY.time; }
export function honeyCooldown(c) { return (c.rules?.v5?.honeyCd ?? 1)*Math.max(HONEY.minCooldown,HONEY.cooldown*(c.honeyCd??1)); }
const honeySlow=e=>HONEY.slow*(e.boss?HONEY.bossSlow:1);
// A boss in reach first, then a requested live target in reach, then the densest group (ties: lower id).
function honeyCenter(c,targetId) {
  // 3.6.0 a requested slick golden toad is no aim (no pool finds it: it is off the grid).
  const h=c.s.hero, r=honeyRadius(c), inReach=e=>e && e.hp>0 && !e.slick && dist2(e,h)<=(HONEY.reach+e.size)**2;
  let boss=null;
  for (const hud of c.s.bosses) {
    const e=c.enemyById.get(hud.id);
    if (inReach(e) && (!boss || dist2(e,h)<dist2(boss,h))) boss=e;
  }
  if (boss) return boss;
  const wanted=targetId===undefined?null:c.enemyById.get(targetId);
  if (inReach(wanted)) return wanted;
  let best=null, bestCount=0;
  for (const e of c.grid.near(h.x,h.z,HONEY.reach,c.neighbors)) {
    if (e.hp<=0) continue;
    const count=c.grid.count(e.x,e.z,r,living);
    if (count>bestCount || (count===bestCount && best && e.id<best.id)) { best=e; bestCount=count; }
  }
  return best;
}
// The log's run grows by a metre at each of the first four evolutions (3.2.0: no further; Lv25 widens the log instead), and 3.2.3 Lv29 lays the fire
// FIRE.evolvedLength m further.
const logReach=c=>LOGROLL.length+Math.min(c.s.hero.stage??0,LOGROLL.lengthStages)*LOGROLL.evolutionLength+((c.s.hero.stage??0)>=FIRE.evolvedStage ? FIRE.evolvedLength : 0);
const logWide=c=>(c.s.hero.stage??0)>=LOGROLL.evolvedStage;
// May the log be thrown at this body: alive, walking on a ground road (no flyer, no hare in the air of a leap), seen (a hidden body only once
// revealed, a blurred 그림자 body not while blurred: aimTarget's rule), and no frost-fox look-alike.
const throwable=(c,e)=>e.hp>0 && !e.flying && !e.airborne && !(e.hidden && !e.revealed) && !e.blur && !e.decoy && !c.paths.get(e.pathId)?.air;
// 3.6.0 where the log lands (startUlt, previewLog): a spot on the road of a body within LOGROLL.throwReach m of the hero. A leader in reach comes
// first (the one nearest the hero, then the lower id: the honey pot's rule, honeyCenter); otherwise the body whose spot lets the log meet the most
// walking bodies on its way back toward the burrow (the stretch [d - reach, d + width] of its road, merged stretches included), ties: the one with
// less road left, then the lower id. The spot is LOGROLL.lead m ahead of that body (toward the barn), so the burst lands on the head of the file
// and the log rolls into it. `keep` (the aim shown last, h.logPreview) holds the aim still: while its body may still be thrown at within reach, is
// a leader or no leader is in reach, and meets at most one body fewer than the best, the aim stays on that body (its spot worked out afresh), so it
// does not flicker between near-equal files and a press throws where the HUD showed. { pathId, at, id, boss, count, x, z } or null.
// 3.7.0 솔숲 송진 (sim/zones.js): with no leader in reach, the best file whose spot lies in resin wins when it meets at least ZONE.resin.aimShare of
// the best file's count (the fire burns twice as long there), and the aim held stays in resin while it may. c.logAimTag is 'resin' when the spot
// lies in resin (the spot then carries resin: true for the view's '송진!'), else null.
export function logTarget(c,keep=null) {
  const h=c.s.hero, reach=logReach(c), throwR=LOGROLL.throwReach, width=logWide(c) ? LOGROLL.evolvedWidth : LOGROLL.width;
  const near=c.grid.near(h.x,h.z,throwR+reach+LOGROLL.lead+width,c.logNear??=[]);
  const inReach=e=>!!e && throwable(c,e) && dist2(e,h)<=throwR*throwR;
  // Where on a road the throwable bodies near the hero walk (onRoad: merged stretches included), sorted: made once per road and call, so a
  // candidate's count is two binary searches (a full gauge asks ten times a second, and a late wave keeps hundreds of bodies in reach).
  const roads=new Map();
  const along=pathId=>{
    let list=roads.get(pathId);
    if (list) return list;
    const road=logRoad(c,pathId);
    list=[];
    for (const o of near) {
      if (!throwable(c,o)) continue;
      const d=onRoad(o,c.mob.get(o).route.length-o.d,road);
      if (d!==null) list.push(d);
    }
    list.sort((x,y)=>x-y);
    roads.set(pathId,list);
    return list;
  };
  // The spot on e's road and how many walking bodies the log meets from it (a leader's is not counted: it wins on its own).
  const aimAt=e=>{
    const route=c.paths.get(e.pathId), at=landing(route,e), boss=!!e.boss;
    let count=0;
    if (!boss) {
      // The stretch the log will roll over from the spot: back toward the burrow, or toward the barn from the mouth (startUlt).
      const back=at>=LOGROLL.turn, lo=back ? at-reach : at-width, hi=back ? at+width : at+reach, list=along(e.pathId);
      count=firstAbove(list,hi)-firstFrom(list,lo);
    }
    return {id:e.id,pathId:e.pathId,route,at,left:route.length-e.d,count,boss,d2:dist2(e,h)};
  };
  const resin=resinAt(c), wet=a=>!a.boss && resinOn(resin,a.pathId,a.at);
  const more=(a,b)=>a.count>b.count || (a.count===b.count && (a.left<b.left || (a.left===b.left && a.id<b.id)));
  let best=null, soaked=null;
  c.logAimTag=null;
  for (const e of near) {
    if (!inReach(e)) continue;
    // A leader beats every file, so once one is chosen only another leader is weighed.
    if (best?.boss && !e.boss) continue;
    const a=aimAt(e);
    const better=!best || (a.boss!==best.boss ? a.boss : a.boss ? a.d2<best.d2 || (a.d2===best.d2 && a.id<best.id) : more(a,best));
    if (better) best=a;
    if (resin && wet(a) && (!soaked || more(a,soaked))) soaked=a;
  }
  if (!best) return null;
  if (soaked && !best.boss && soaked.count>=ZONE.resin.aimShare*best.count) best=soaked;
  const held=keep && keep.id!==best.id ? c.enemyById.get(keep.id) : null;
  if (inReach(held) && (held.boss || !best.boss)) {
    const a=aimAt(held);
    if (a.count>=best.count-1 && (best!==soaked || wet(a))) best=a;
  }
  const spot={d:best.at,x:0,z:0,yaw:0};
  position(spot,best.route,{segment:0});
  const tag=resin && wet(best) ? 'resin' : null;
  c.logAimTag=tag;
  return {pathId:best.pathId,at:best.at,id:best.id,boss:best.boss,count:best.count,x:spot.x,z:spot.z,...(tag && { resin:true })};
}
// In a sorted list: the index of the first value at or above v, and of the first value above v.
function firstFrom(list,v) { let lo=0, hi=list.length; while (lo<hi) { const m=(lo+hi)>>1; if (list[m]<v) lo=m+1; else hi=m; } return lo; }
function firstAbove(list,v) { let lo=0, hi=list.length; while (lo<hi) { const m=(lo+hi)>>1; if (list[m]<=v) lo=m+1; else hi=m; } return lo; }
// The spot on a body's road where the log lands: LOGROLL.lead m ahead of it, kept a log's width inside both ends of the road.
const landing=(route,e)=>Math.max(Math.min(LOGROLL.width,route.length),Math.min(route.length-LOGROLL.width,e.d+LOGROLL.lead));
function logRoad(c,id) {
  const route=c.paths.get(id);
  return {route,shared:Object.fromEntries(route.shared)};
}
// A body on a shared stretch has the same distance left on either road.
function onRoad(e,way,{route,shared}) {
  if (e.pathId===route.id) return e.d;
  if (route.back===e.pathId || (route.back===undefined && e.pathId===route.id+'~')) return route.length-e.d;
  return way<=(shared[e.pathId]??-Infinity)+1e-9 ? route.length-way : null;
}
// The aim the HUD shows (the button's 'in reach' look) and the bots read: refreshed ten times a second while the gauge is full in a wave or a
// countdown, held on its body while that body is still as good a throw (logTarget's keep). Never saved. The press throws at this aim while it is
// still valid (startUlt), so the log goes where the HUD showed; once its body is gone, out of reach or clearly outdone, the press aims afresh.
export function previewLog(c) {
  const {hero:h,phase,chapter}=c.s;
  // (none while the throw is in the air or the last log still rolls: a press would be refused 'busy', startUlt)
  if (chapter<skillFrom(c,'ult') || !h.ultReady || (phase!=='wave' && phase!=='countdown') || h.casting>0 || c.s.logs.length) {
    h.logPreview=null; c.logAim=null; return;
  }
  const aim=c.logAim;
  if (aim && --aim.ticks>0) return;
  h.logPreview=logTarget(c,h.logPreview);
  c.logAim={ticks:Math.ceil(.1/DT)};
}
// The fire the log leaves (awaken.js addFire): one patch where it was set down, then one every FIRE.spacing m of its run, and one where it stops. Lv29
// (hero stage 6) lays wider, longer-lasting patches.
const fireRadius=c=>(c.s.hero.stage??0)>=FIRE.evolvedStage ? FIRE.evolvedRadius : FIRE.radius;
const fireTime=c=>(c.s.hero.stage??0)>=FIRE.evolvedStage ? FIRE.evolvedTime : FIRE.time;
function firePayload(c) { return payload(c,'hero','hero',null,0,'fire',false,'fire'); }
// 3.7.0 솔숲 송진: a patch lit on resin (its centre in a spot, sim/zones.js) burns ZONE.resin.fireMul times as long; the landing's patch too (startUlt).
function layFire(c,log,mem) {
  mem.laid=log.d;
  const time=fireTime(c)*(resinHere(resinAt(c),log.x,log.z) ? ZONE.resin.fireMul : 1);
  addFire(c,log.x,log.z,mem.fire,fireRadius(c),time,mem.dmg*FIRE.flat*FIRE.period);
}
// The log rolls with or against the animals' march; whoever it reaches is crushed once and thrown back, and it leaves fire on its way (3.6.0: the
// burst came down where it landed, logBurst).
export function logs(c) {
  const s=c.s,list=s.logs;
  if (!list?.length) return;
  let keep=0;
  for (const log of list) {
    const mem=c.logMem.get(log), from=log.d;
    log.d=log.dir<0 ? Math.max(log.end,log.d-LOGROLL.speed*DT) : Math.min(log.end,log.d+LOGROLL.speed*DT);
    position(log,mem.road.route,mem);
    const lo=Math.min(from,log.d)-mem.width, hi=Math.max(from,log.d)+mem.width;
    for (const e of c.s.enemies) {
      if (mem.hit.size>=mem.hits) break;
      // 3.6.0 the log rolls past a slick golden toad (hit would turn it away; skipping it keeps the log's hits for the others).
      if (e.hp<=0 || e.slick || e.flying || (e.hidden && !e.revealed) || mem.hit.has(e.id)) continue;
      // v2.2: on a merged stretch it crushes the animals of every road that walks it.
      const d=onRoad(e,c.mob.get(e).route.length-e.d,mem.road);
      if (d===null || d<lo || d>hi) continue;
      mem.hit.add(e.id);
      const share=e.maxHp*(e.boss?LOGROLL.bossPct:LOGROLL.pctHp);
      const p=payload(c,'hero','hero',null,Math.max(mem.dmg*(e.boss?LOGROLL.bossDamage*leaderShare(c,e.wave):1),share),'crush',false,'log');
      if (mem.back) { p.part=mem.back.big; p.dmg*=p.part; }
      p.knock=LOGROLL.knock; p.contact={logId:log.id,contactD:log.d};
      hit(c,e,p,log.x,log.z);
    }
    if (mem.hit.size<mem.hits && log.d!==log.end) {
      // (not within half a spacing of its end: the patch where it stops comes next)
      if (!mem.back && Math.abs(log.d-mem.laid)>=FIRE.spacing-1e-9 && Math.abs(log.d-log.end)>FIRE.spacing/2) layFire(c,log,mem);
      list[keep++]=log;
    } else if (c.rules?.v5 && !mem.back && rollBack(c,log,mem)) { layFire(c,log,mem); log.end=mem.start; list[keep++]=log; }   // 5.2.0 되도는 통나무
    else {
      if (!mem.back) layFire(c,log,mem);
      c.emit('logEnd',{id:log.id,d:log.d,x:log.x,z:log.z});
    }
  }
  list.length=keep;
}
// v2.1 rally horn: all towers faster for a while, every stunned or disabled tower awake.
function rallyTime(c) { return ((c.s.hero.stage??0)>=3?RALLY.evolvedTime:RALLY.time)*(c.rallyT??1); }
export function rallyCooldown(c) { return Math.max(RALLY.minCooldown,RALLY.cooldown*(c.rallyCd??1)); }
export function startRally(c) {
  const h=c.s.hero;
  h.rallyT=rallyTime(c); h.rallyCd=h.rallyCdMax=rallyCooldown(c);
  let woke=0;
  for (const t of c.s.towers) {
    // 3.4.0: the horn stands every fallen scarecrow up too (a wake cue each, not counted among the stopped towers it woke).
    if (t.straw) { t.straw=0; c.emit('wake',{towerId:t.id,what:'straw'}); }
    if (t.stunned || t.disabled) { t.stunned=t.disabled=0; t.wakeDwell=0; woke++; c.emit('wake',{towerId:t.id,what:'rally'}); }
  }
  c.emit('rally',{time:h.rallyT,woke});
}
// 3.2.3 the horn has no button: every tenth tick, once its gauge is full and a wave is running, it sounds by itself when RALLY.minFoes animals (or a
// leader) are within RALLY.reach m of the hero (a toad does not count: it is no threat).
export function autoRally(c) {
  const h=c.s.hero;
  if (c.s.chapter<SKILL_CHAPTER.rally || h.rallyCd>1e-9 || h.rallyT>0 || c.s.phase!=='wave' || c.tick%10!==0) return;
  let foes=0, leader=false;
  for (const e of c.grid.near(h.x,h.z,RALLY.reach,c.neighbors)) {
    if (e.hp<=0 || e.type==='toad') continue;
    foes++; leader||=e.boss;
  }
  if (foes>=RALLY.minFoes || leader) startRally(c);
}
export function startHoney(c,cmd) {
  const h=c.s.hero;
  if (cmd.targetId!==undefined && !(Number.isSafeInteger(cmd.targetId) && cmd.targetId>0)) return 'badArg';
  if (h.honeyCd>1e-9) return 'cooldown';
  const center=honeyCenter(c,cmd.targetId), {x,z}=c.rules?.v5 ? roadSpot(c,center?.x??h.x,center?.z??h.z) : {x:center?.x??h.x,z:center?.z??h.z};
  let time=honeyTime(c); const pots=c.rules?.v5 ? twoPots(c,x,z,honeyRadius(c)) : null;
  let r=honeyRadius(c);
  // 5.1.0 꿀단지 두 개: 둘째가 떨어질 곳이 있으면 둘 다 그 넓이로 (v5-grow.js twoPots).
  if (pots) { r=pots.r; time*=pots.last; }
  pot(c,x,z,r,time);
  if (pots) pot(c,pots.x,pots.z,r,time);
  h.honeyCd=h.honeyCdMax=honeyCooldown(c);
}
function pot(c,x,z,r,time) {
  const p=heroPayload(c); p.dmg*=HONEY.dmg;
  const victims=c.grid.near(x,z,r,c.area).filter(e=>e.hp>0);
  let boss=false;
  for (const e of victims) {
    const amount=honeySlow(e);
    addSlow(c.mob.get(e),amount,HONEY.linger); e.slow=Math.max(e.slow,amount);
    boss||=e.boss;
    hit(c,e,p,x,z,1,true);
  }
  c.s.pools.push({id:newId(c),x,z,r,t:time,dur:time});
  // effective: a boss affected or at least three animals slowed (D11 measurement).
  c.emit('honey',{x,z,r,hits:victims.length,boss,effective:boss || victims.length>=3});
}
// The puddle keeps slowing animals that walk in: while inside and HONEY.linger s after.
// 3.7.0 깃털 어깨받이 (data/gear.js): while the hero wears it, a flyer (not a leader, nor the glider or the hare, which land by themselves) over
// live honey drops to the road for GEAR.feather.ground s, then not for GEAR.feather.immune s. Its arrival is told once a run (gearGain: also on the
// first tick after a load past its wave, since c is new then).
// 3.8.0 물장화 (data/gear.js): while the hero wears them (2부 from the stage-4 clear, endless from k121 once the brook is built), every ground body in
// live honey, leaders included, is wet while it is in and HONEY.linger s after, so a shock mushroom shocks it; the honey aims at the nearest leader
// first, so a 수달 대장 in it cannot dive. Told like the feather (gearGain, c.bootsTold): at the clear, and on the first tick after a load past it.
// 4.0.0 바람개비 (data/gear.js: 2부 from the stage-15 clear, endless from k97 with 풍차 언덕 built): told the same way (c.pinwheelTold).
// No draw: the wet is a state, not a roll.
export function honeyPools(c) {
  const gear=gearAt(c);
  if (gear.feather && !c.featherTold) { c.featherTold=true; c.emit('gearGain',{id:'feather'}); }
  if (gear.boots && !c.bootsTold) { c.bootsTold=true; c.emit('gearGain',{id:'boots'}); }
  if (gear.basket && !c.basketTold) { c.basketTold=true; c.emit('gearGain',{id:'basket'}); }
  if (gear.pinwheel && !c.pinwheelTold) { c.pinwheelTold=true; c.emit('gearGain',{id:'pinwheel'}); }
  const pools=c.s.pools;
  if (!pools?.length) return;
  let keep=0;
  for (const pool of pools) {
    for (const e of c.grid.near(pool.x,pool.z,pool.r,c.area)) if (e.hp>0) {
      const m=c.mob.get(e);
      // 5.1.0 발자국과 덫 자리의 꿀(trail)은 느리게만 한다: 큰 놈은 반만, 다른 힘은 안 붙는다.
      if (pool.trail) { addSlow(m,honeySlow(e)*stepSlow(e),HONEY.linger); glued(c,e,m,pool); continue; }
      addSlow(m,honeySlow(e),HONEY.linger);
      if (c.rules?.v5) v5Surface(c,e,HONEY.linger);   // 꿀을 밟는 동안은 땅속에 못 든다
      if (gear.feather && e.flying && !e.boss && e.type!=='glider' && e.type!=='hare' && !(m.groundImmune>0)) groundFlyer(c,e,m,GEAR.feather.ground,GEAR.feather.immune);
      if (gear.boots && !e.flying) { if (!e.wet) status(c,e,'wet',true); e.wet=Math.max(e.wet,HONEY.linger); }
    }
    // 3.9.0 꽃 바구니: a bush blooms at the pool's centre while it lives (the flower rule, sim/enemies.js waitAtBush): a body it may hold that comes
    // within ZONE.flower.r m waits once a pool (m.poolSeen) for its next release, every ZONE.flower.beat s from the pool's birth.
    if (gear.basket && !pool.trail) for (const e of c.grid.near(pool.x,pool.z,ZONE.flower.r,c.area)) {
      const m=c.mob.get(e);
      if (e.hp<=0 || !holdable(e) || m.bushWait>0 || m.poolSeen?.includes(pool.id)) continue;
      (m.poolSeen??=[]).push(pool.id);
      waitAtBush(c,e,m,'p'+pool.id,pool.x,pool.z,c.s.t-(pool.dur-pool.t));
    }
    pool.t=dec(pool.t,DT);
    if (pool.t) pools[keep++]=pool;
  }
  pools.length=keep;
}
