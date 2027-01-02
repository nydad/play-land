import { HERO, HONEY, COIN, STATUS, PERK_RULE as R, SKILL_CHAPTER, SLOT, SUPPLY, LOGROLL, FIRE, ENDLESS } from '../data/constants.js';
import { ENDLESS_PAY } from '../data/endless-pay.js';
import { ENEMIES, TRANSFORMS } from '../data/enemies.js';
import { TOWER_ORDER } from '../data/towers.js';
import { plainWaves } from '../data/v6/index.js';
import { newId, addMoney, bump, clamp, random, mix } from './world.js';
import { groupCount, firstGlobal } from './waves.js';
import { supplyStage } from '../data/late.js';
import { forestKeystones, giftWaiting, milestoneAt } from './hunt.js';
import { retryWaits } from './feel.js';
import { formCheck, formInfo, formSeed, giftHolds, giftOpens, giftTick, giftWaits } from './combine.js';

export const PERK_STATS = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','traps','crit','restraw'],
  heroStat: ['dmg','magnet','speed','auraR','cheer','ultCharge','honeyR','honeyCd','rallyT','rallyCd'],
  eco: ['waveBonus','upgradeCost','coinValue','goldChance','barnDamage'],
  special: ['wetShock','shatter','plague','shrapnel','mark','chainPop','bossHunter','doubleShot'],
  instant: ['money'], multi: ['effects'],
};
const SKILL_STAT = { honeyR:'honey', honeyCd:'honey', rallyT:'rally', rallyCd:'rally', ultCharge:'ult' };
function effectUnlocked(effect,chapter) {
  if (effect.kind==='multi') return effect.effects.every(child=>effectUnlocked(child,chapter));
  if (effect.from) return chapter>=effect.from;   // 6.0.0 통나무 되돌이 waits for the log
  const skill=effect.kind==='heroStat' ? SKILL_STAT[effect.stat] : null;
  return !skill || chapter>=SKILL_CHAPTER[skill];
}
const BAG = { id: 'acornBag', name: '도토리 주머니', desc: '도토리를 스테이지 번호 × 100개 받아요.', rarity: 'common', max: 99,
  effect: { kind: 'instant', money: R.fallbackMoney, perChapter: true } };
export function perkCatalog(cards) {
  const catalog=new Map(cards.map(card=>[card.id,card]));
  if (!catalog.has(BAG.id)) catalog.set(BAG.id,BAG);
  return catalog;
}
function authoredXp(c,includeBonus=true,all=c.data.WAVES) {
  return all.map((stage,i)=>stage.map(w=>w.groups.reduce((sum,g)=>{
    if (g.bonusXp && !includeBonus) return sum;
    const enemy=ENEMIES[g.enemy];
    const children=TRANSFORMS[g.enemy] ? enemy.ability.children*ENEMIES[TRANSFORMS[g.enemy]].xp : 0;
    return sum+groupCount(c,g,null,i+1)*(enemy.xp+children);
  },0)));
}
const NO_PINS=Object.freeze([]);
// 3.8.0 봄숲 (M2-build §3.c.1): `pins` are the first prices as written (TUNING.xpPins; 1부 has none and runs as before). Each stands in for the
// price computed in its place, so the sums go on after them; an evolution the pins cut through keeps its own unit, so pins equal to the prices
// change no price after them either. They carry the opening adjustment, so it is not made again.
function evolutionPrices(c, stages, growth, pins=NO_PINS) {
  // Bonus arrivals pay kill XP without raising earlier stages' evolution thresholds.
  const waves=authoredXp(c,false,plainWaves(c.data.WAVES));
  const prices=[];
  let earned=0, spent=0;
  for (let stage=1;stage<=stages.at(-1);stage++) {
    // A shorter campaign projects later stages using the last authored stage.
    const rows=waves[Math.min(stage,waves.length)-1], total=rows.reduce((a,b)=>a+b,0);
    const i=stages.indexOf(stage);
    if (i>=0) {
      const target=earned+total-(i===0 ? rows.at(-1) : total)/2;
      const count=HERO.evolveAt[i]-1-prices.length;
      const weights=Array.from({length:count},(_,j)=>growth**j);
      const unit=(target-spent)/weights.reduce((a,b)=>a+b,0);
      for (const weight of weights) {
        const price=prices.length<pins.length ? pins[prices.length] : Math.max(1,Math.round(unit*weight));
        prices.push(price); spent+=price;
      }
    }
    earned+=total;
  }
  if (pins.length) return [...prices,...pins.slice(prices.length)];
  // Award the first choice on the opening wave and keep the first evolution's total price.
  c.legacyOpeningPrice=prices[0];
  const opening=Math.max(1,Math.floor(waves[0][0]*0.85));
  const saved=Math.max(0,prices[0]-opening), later=HERO.evolveAt[0]-2;
  prices[0]-=saved;
  for (let i=1;i<=later;i++) prices[i]+=Math.floor(saved/later)+(i<=saved%later ? 1 : 0);
  return prices;
}
// 3.8.0: a pinned price (TUNING.xpPins) is answered as written; evolutionPrices starts its list with the pins.
export function xpNext(c, level) {
  const {xpBase,xpGrowth,xpPins}=c.data.TUNING;
  let base=xpBase, steps=level-1;
  if (Array.isArray(xpBase)) {
    const prices=c.xpPrices??=evolutionPrices(c,xpBase,xpGrowth,xpPins);
    if (level<=prices.length) return prices[level-1];
    base=prices.at(-1); steps=level-prices.length;
  }
  return Math.max(1,Math.round(Math.min(1e15,base*xpGrowth**steps)));
}
export function heroAtStage(data,chapter) {
  const c={data};
  let xp=authoredXp(c).slice(0,chapter-1).flat().reduce((sum,n)=>sum+n,0);
  let level=1, price=xpNext(c,level);
  while (xp>=price) {
    xp-=price;
    price=xpNext(c,++level);
  }
  return {level,xp,stage:stageFor(level)};
}
// Controller evolutions (HERO.evolveAt) are a pure function of the hero level.
export function stageFor(level) {
  let stage = 0;
  for (const at of HERO.evolveAt) if (level >= at) stage++;
  return stage;
}
function apply(c, e, stacks, instant) {
  if (e.kind === 'multi') { for (const child of e.effects) apply(c, child, stacks, instant); return; }
  if (e.kind === 'instant') {
    if (instant) addMoney(c.s, Math.round(e.money * (e.perChapter ? c.s.chapter : 1)));
    return;
  }
  if (instant) return;
  if (e.kind === 'special') { c.special[e.key] = (c.special[e.key] ?? 0) + stacks; return; }
  const target = e.kind === 'towerStat' ? e.family : e.kind;
  const modifiers = c.mods[target];
  const m = modifiers[e.stat] ??= { pct: 0, add: 0 };
  m.pct += ((e.mul ?? 1) - 1) * stacks;
  m.add += (e.add ?? 0) * stacks;
}
export function stat(c, target, key, base) {
  const m = c.mods[target]?.[key], all = TOWER_ORDER.includes(target) ? c.mods.all[key] : null;
  return base * (1 + (m?.pct ?? 0) + (all?.pct ?? 0)) + (m?.add ?? 0) + (all?.add ?? 0);
}
// 6.0.0 G5: a rule card did something on the field: who (its id), where and how wide, and to or from which tower (docs/V6.md).
export const cardEffect = (c, card, { x, z, r = 0, towerId = null, ...more } = {}) => c.emit('cardEffect', { card, x, z, r, towerId, ...more });
export function refresh(c) {
  c.mods = Object.create(null);
  for (const key of [...TOWER_ORDER, 'all', 'eco', 'heroStat']) c.mods[key] = Object.create(null);
  c.special = Object.create(null);
  for (const item of c.s.perks.owned) {
    const card = c.cards.get(item.id);
    if (card) apply(c, card.effect, item.stacks, false);
  }
  // 6.0.0: whether the run owns a rule card (the one look the hot paths take, sim/rulecards.js).
  c.ruled = !!c.v6 && c.s.perks.owned.some(item => c.cards.get(item.id)?.rule);
  // 3.0.9 supply slot buffs join the cards' "every tower" modifiers: percent adds to damage and attack speed (like 수비대 훈련
  // and 숲의 축복), metres add to the reach before a hill's multiplier, and each charge of the discount takes SLOT.cheapOff off.
  const buffs = c.s.buffs;
  if (buffs) {
    const all = c.mods.all;
    for (const [key,field,amount] of [['dmg','pct',buffs.dmg],['rate','pct',buffs.rate],['range','add',buffs.range]])
      if (amount) (all[key] ??= { pct: 0, add: 0 })[field] += amount;
  }
  const h = c.s.hero;
  h.magnetR = stat(c,'heroStat','magnet',HERO.magnet);
  h.auraR = auraRadius(c,h.level);
  c.walkSpeed = stat(c,'heroStat','speed',HERO.speed);
  c.cheer = stat(c,'heroStat','cheer',HERO.cheer);
  c.ultCharge = stat(c,'heroStat','ultCharge',1);
  c.honeyR = Math.max(0.1, stat(c,'heroStat','honeyR',1));
  c.honeyCd = Math.max(0.1, stat(c,'heroStat','honeyCd',1));
  c.rallyT = Math.max(0.1, stat(c,'heroStat','rallyT',1));
  c.rallyCd = Math.max(0.1, stat(c,'heroStat','rallyCd',1));
  c.heroCrit = Math.min(R.maxCrit,stat(c,'all','crit',STATUS.baseCrit));
  c.discount = Math.max(R.minPrice, stat(c,'eco','upgradeCost',1)) * (buffs?.cheap>0 ? 1-SLOT.cheapOff : 1);
  // 3.2.0 곳간지기: the share of a leak's bite the barn takes (economy.leaks).
  c.barnDamage = Math.max(R.minBarnDamage, stat(c,'eco','barnDamage',1));
  c.goldChance = clamp(stat(c,'eco','goldChance',COIN.goldChance),0,R.maxGold);
  c.doubleShot = Math.min(R.maxDouble, (c.special.doubleShot ?? 0)*R.doubleShot);
  c.revision++;
}
// 3.2.0: where a card is drawn from. A keystone card is its own group (PERK_RULE.weights.keystone) and is offered from stage
// PERK_RULE.keystoneFrom on; every other card keeps its rarity group in every stage, so stages 1-8 draw exactly as before.
// 3.6.0: and in the endless forest (stage 8's, under keystoneFrom) from endless wave ENDLESS_PAY.keystoneFrom on, and for the forest's gift
// (sim/hunt.js forestKeystones); its waves 1-24 draw exactly as before.
const groupOf = p => p.keystone ? 'keystone' : p.rarity;
// 3.8.0: from the campaign's stage (c.rules.keystoneFrom: 1부 PERK_RULE.keystoneFrom, 2부 10).
const keystoneOpen = c => c.s.chapter >= (c.rules?.keystoneFrom ?? R.keystoneFrom) || forestKeystones(c.s);
// The `n` tower families this board has put the most acorns into (ties: the family order of TOWER_ORDER), the bot's and the practice
// garrison's idea of "its build". A pure function of the towers, so the choice it drives is deterministic.
export function topFamilies(towers, n=2) {
  const spent = new Map();
  for (const t of towers) spent.set(t.type, (spent.get(t.type) ?? 0) + (t.invested ?? 0));
  return [...spent].sort((a,b) => b[1]-a[1] || TOWER_ORDER.indexOf(a[0])-TOWER_ORDER.indexOf(b[0])).slice(0,n).map(row => row[0]);
}
// A keystone fits a board whose build it is about: the family the card is built around is one of the two most invested ones.
// A keystone about no family (곳간지기) never fits; a bot skips what does not fit.
export function keystoneFits(towers, card) {
  const family = card?.tags?.find(tag => TOWER_ORDER.includes(tag));
  return !!family && topFamilies(towers).includes(family);
}
// The winter supply (see grantSupply): a late story stage's opening, before its first wave has started. Pure state, so a reload of that
// moment (the pick still pending) and the continuous game agree; the offer screen and the offer's keystone slot read it.
// 3.8.0 봄숲: 2부's forest gift is the opening of the stages c.rules.gifts.stages names (5, 9, 13: none is built in 3.8.0).
export const supplyOpening = c => c.rules?.gifts?.stages ? c.s.mode==='story' && c.rules.gifts.stages.includes(c.s.chapter) && c.s.wave.latestIndex<0 :
  supplyStage(c.s,c.data.CHAPTERS.length);
// 6.0.0 (data/v6/cards.js CARD_RULE): may the card be dealt at all now? 찌릿 독 pops a hive's venom, so without a hive it waits for the day its tower can make the big
// form with it; what falls from the sky waits for the first stage with something up there.
function dealable(c,p) {
  const R=c.v6.cardRule;
  if (p.id==='venomZap' && !c.s.towers.some(t=>t.type==='hive')) { const form=formInfo(c,p.id)?.state; if (form!=='ready' && form!=='made') return false; }
  if (!R.flyers?.includes(p.id)) return true;
  const first=firstFlyers(c), last=(c.s.suspended?.phase ?? c.s.phase)==='chapterClear';
  return c.s.chapter>=first || (last && c.s.chapter===first-1);
}
const skies=new WeakMap();
function firstFlyers(c) {
  const waves=c.data.WAVES;
  if (!skies.has(waves)) skies.set(waves,1+Math.max(0,waves.findIndex(stage=>stage.some(w=>w.groups.some(g=>ENEMIES[g.enemy]?.traits.includes('flying'))))));
  return skies.get(waves);
}
// Does the card do nothing on this board as it stands?
function asleep(c,p) {
  const R=c.v6.cardRule, needs=R.needs?.[p.id] ?? (p.rule ? null : p.tags.filter(tag=>TOWER_ORDER.includes(tag)));
  // (얼음 조각: the fountain's big jet never freezes anybody.)
  return !!needs?.length && !c.s.towers.some(t=>needs.includes(t.type) && !(p.id==='iceShards' && t.branchId==='jet'));
}
function drawCards(c, golden=false) {
  const cards = [], pool = [], counts = { common: 0, rare: 0, epic: 0, keystone: 0 }, keystones = keystoneOpen(c);
  for (const p of c.data.PERKS) {
    if (p.id===BAG.id || c.s.chapter>p.lastOfferChapter) continue;
    if (p.keystone && !keystones) continue;
    if (!effectUnlocked(p.effect,c.s.chapter)) continue;
    if (c.v6 && !dealable(c,p)) continue;
    const families = p.tags.filter(tag => TOWER_ORDER.includes(tag));
    if (families.some(f => !c.s.unlocked.includes(f))) continue;
    if ((c.s.perks.owned.find(o => o.id === p.id)?.stacks ?? 0) >= p.max) continue;
    const preferred = families.some(f => c.s.towers.some(t => t.type === f));
    pool.push({ p, weight: (preferred ? R.ownedWeight : 1)*(c.v6 && asleep(c,p) ? c.v6.cardRule.sleepy ?? 1 : 1) });
    counts[groupOf(p)]++;
  }
  for (const row of pool) row.weight *= R.weights[groupOf(row.p)] / counts[groupOf(row.p)];
  const take = i => cards.push(pool.splice(i,1)[0].p);
  // The supply always shows SUPPLY.keystones keystone cards while any is left (a weighted draw among them), then fills up as usual.
  // These draws come from mix(seed, chapter and rerolls used, salt), never the run's stream (c.rng), so a reroll differs and nothing else shifts.
  // 3.6.0 숲의 선물: the endless forest's gift guarantees them the same way, hashed by its milestone wave (25, 50 ...: never a stage's number) in
  // place of the chapter.
  let guaranteed = 0;
  const gift = giftWaiting(c.s), seed = c.s.run.seed, index = (gift || c.s.chapter)*SUPPLY.stride + Math.max(0,R.rerolls-(c.s.perks.rerolls??0));
  // 3.8.0: 2부's forest gift guarantees them only on the stages c.rules.gifts.keystone names.
  const supply = supplyOpening(c) && (!c.rules?.gifts?.keystone || c.rules.gifts.keystone.includes(c.s.chapter));
  if (gift || supply) for (; guaranteed<SUPPLY.keystones && cards.length<R.cards; guaranteed++) {
    const rows = pool.filter(row => row.p.keystone);
    if (!rows.length) break;
    let roll = mix(seed,index,SUPPLY.saltKeystone+guaranteed) * rows.reduce((sum, a) => sum + a.weight, 0), j = 0;
    while (j+1 < rows.length && (roll -= rows[j].weight) >= 0) j++;
    take(pool.indexOf(rows[j]));
  }
  // 6.0.0 G5: a new run's hand may promise a card about a family on the board (data/v6/cards.js CARD_RULE.ownFamily), drawn by weight like the rest.
  const among = own => {
    let roll = random(c) * own.reduce((sum, a) => sum + a.weight, 0), j = 0;
    while (j+1 < own.length && (roll -= own[j].weight) >= 0) j++;
    take(pool.indexOf(own[j]));
  };
  // 한 방 싹쓸이 (sim/combine.js): the golden hand holds a card whose big form its tower can make now, or else the one that is fewest stars away.
  const rows = golden ? pool.filter(row => !c.special[row.p.id]).map(row => ({ row, form:formInfo(c,row.p.id) })).filter(r => r.form) : [];
  if (rows.length) {
    const far = r => r.form.left+Number(r.form.pair), least = Math.min(...rows.map(far));
    among(rows.filter(r => far(r)===least).map(r => r.row));
  } else if (c.v6?.cardRule.ownFamily) {
    const own = pool.filter(row => row.p.tags.some(tag => c.s.towers.some(t => t.type === tag)));
    if (own.length) among(own);
  }
  while (pool.length && cards.length < R.cards) {
    // (6.0.0: no more than CARD_RULE.asleep cards that do nothing on this board, while there are others.)
    if (c.v6 && cards.filter(p => asleep(c,p)).length>=c.v6.cardRule.asleep && pool.some(row => !asleep(c,row.p))) for (let i=pool.length-1;i>=0;i--) if (asleep(c,pool[i].p)) pool.splice(i,1);
    let roll = random(c) * pool.reduce((sum, a) => sum + a.weight, 0);
    let i = 0;
    while (i+1 < pool.length && (roll -= pool[i].weight) >= 0) i++;
    take(i);
  }
  if (!cards.length) cards.push(c.cards.get(BAG.id));
  // A guaranteed keystone sits among the others, not always first (the shuffle is hashed the same way; no other offer shuffles).
  if (guaranteed) for (let i=cards.length-1;i>0;i--) { const j=Math.floor(mix(seed,index,SUPPLY.saltShuffle+i)*(i+1)); [cards[i],cards[j]]=[cards[j],cards[i]]; }
  return cards;
}
function offer(c, golden=false) {
  const saved = c.savedOffer;
  const eligible = saved?.cards.map(id=>c.cards.get(id)).filter(card=>effectUnlocked(card.effect,c.s.chapter));
  const cards = eligible?.length ? eligible : drawCards(c, golden);
  const id = saved?.id ?? newId(c);
  // 3.6.0: a hand dealt while the forest's gift waits is the gift's (gift: its milestone wave; picking it ends the wait), and a saved hand keeps
  // what it was, so a hand dealt before the gift (a reload's, shown later) neither carries its keystone nor uses it up.
  const gift = eligible?.length ? saved.gift ?? 0 : giftWaiting(c.s);
  c.savedOffer = null;
  // owned/max let the card say "가진 것 1/3 → 2/3".
  const owned = card => c.s.perks.owned.find(o => o.id === card.id)?.stacks ?? 0;
  c.s.perks.offer = { id, cards: cards.map(card => ({ id:card.id,name:card.name,desc:card.more && owned(card) ? card.more : card.desc,rarity:card.rarity,...(card.rule && { rule:true }),
    owned:owned(card),max:card.max,...(c.v6 && formInfo(c,card.id) && { form:formInfo(c,card.id) }),...(card.keystone && { keystone:true,up:card.up,down:card.down }) })), ...(gift && { gift }) };
  c.emit('perkOffer', { offerId: id, cards: c.s.perks.offer.cards, ...(gift && { gift }) });
}
// 3.2.0 겨울 보급: the stage opening of a late story stage (chapter() calls this before the opening checkpoint) hands the player
// SUPPLY.picks free card picks through the saved pending counter: no new field. It is derived from where the game is, not remembered:
// the checkpoint taken at that opening already holds the pick, and one taken after the pick (rememberCards) holds the pick made, so a
// reload of either never grants it again, while a stage-clear checkpoint (cleared) enters the next stage through chapter() once more
// and grants exactly the stage that opens. Stages 1-8 and endless never call it with a grant. chapter() calls it right after it makes the
// stage's wave record (no wave started yet), so it is supplyOpening that decides.
export function grantSupply(c) {
  const s=c.s, p=s.perks;
  if (!supplyOpening(c) || !SUPPLY.picks) return false;
  bump(p,'pending',SUPPLY.picks);
  // The pick is due at once: this stage's opening boundary (the wave before its first), never later than a pick still waiting.
  p.nextBoundary=Math.min(p.nextBoundary??0,firstGlobal(c)-1);
  c.cardsChanged=true;
  c.emit(c.rules?.gifts?.stages ? 'forestGift' : 'winterSupply',{chapter:s.chapter,picks:SUPPLY.picks});
  return true;
}
// 3.6.0 이정표 · 숲의 선물: endless waves 25, 50, 75 ... (ENDLESS_PAY.milestone) hand out ENDLESS_PAY.milestone.picks free card picks through the
// saved pending counter as they start: startWave calls this before the wave's checkpoint, so that checkpoint holds the pick, and one taken after
// the pick (rememberCards) holds the pick made. It is derived from where the run is: only the first start of the wave in the run grants (the
// furthest endless wave reached, s.endless.wave, is still below it; startWave raises it after the checkpoint), so a reload or a retry of that wave,
// and a retry from wave 1 that plays to it again, never grant twice. s.perks.gift (made here) is the milestone whose pick waits: the hand dealt
// for it shows a keystone card (drawCards) and picking that hand ends the wait (pick). The pick is due at once (this boundary, never later than a
// pick still waiting): it opens at the next quiet moment, or mid-wave from the HUD's card button (openPerks). A milestone reached while an earlier
// gift still waits (its hand never opened: the field never cleared and the card button was never pressed) adds its pick but leaves the waiting gift
// as it is, so a hand already dealt (or saved) for that gift keeps naming the gift that waits; the later pick is dealt as an ordinary hand.
export function grantGift(c,index) {
  const s=c.s, p=s.perks, k=index-ENDLESS.offset, picks=ENDLESS_PAY.milestone.picks;
  if (s.mode!=='endless' || !milestoneAt(k) || k<=s.endless.wave || !picks) return false;
  bump(p,'pending',picks);
  if (p.gift===undefined) p.gift=k;
  p.nextBoundary=Math.min(p.nextBoundary??0,s.wave.latest);
  c.cardsChanged=true;
  c.emit('milestone',{k,picks});
  return true;
}
const auraRadius=(c,level)=>stat(c,'heroStat','auraR',HERO.auraR+HERO.levelAura*(level-1));
function improvement(c,level) {
  const evolution=HERO.evolveAt.indexOf(level);
  switch (evolution) {
    case 0: return {stat:'slow',from:HERO.stagger*100,to:HERO.staggerEvolved*100};
    case 1: return {stat:'targets',from:1,to:2};
    case 2: return {stat:'flinch',from:0,to:HERO.flinch};
    case 3: return {stat:'honey',from:HONEY.radius*c.honeyR,to:HONEY.evolvedRadius*c.honeyR};
    // 3.2.0 Lv25: the log roll's log is wider (twice the half width is the span the log crushes) and holds more animals.
    case 4: return {stat:'log',from:LOGROLL.width*2,to:LOGROLL.evolvedWidth*2};
    // Lv29: the burning log lays a wider, longer-lasting fire along a longer road, and its landing burst covers a wider circle (3.6.0; the same total damage).
    case 5: return {stat:'fire',from:FIRE.time,to:FIRE.evolvedTime};
    default: return {stat:'aura',from:auraRadius(c,level-1),to:auraRadius(c,level)};
  }
}
export function levels(c) {
  if (c.v6 && giftTick(c)) return;   // 6.0.0 싹쓸이 선물 (sim/combine.js)
  const h = c.s.hero, p = c.s.perks;
  while (h.xp >= h.xpNext) {
    h.xp -= h.xpNext; bump(h,'level'); h.xpNext = xpNext(c,h.level); if (h.level>(p.earnedLevel??0)) {
      bump(p,'pending'); p.earnedLevel=h.level;
      p.nextBoundary=Math.max(p.nextBoundary??0,c.s.wave.latest);
      c.cardsChanged=true;
    }
    h.auraR=auraRadius(c,h.level);
    c.emit('levelUp', { level: h.level, improvement:improvement(c,h.level) });
    const stage = stageFor(h.level);
    while ((h.stage ?? 0) < stage) { h.stage = (h.stage ?? 0) + 1; c.emit('heroEvolve', { stage: h.stage }); }
  }
  if (!p.pending || p.offer) return;
  const s=c.s;
  if (c.deferOpeningOffer || (c.replayCountdown && !c.savedOffer) || s.phase==='lost') return;
  const opening=s.phase==='wave' && s.wave.running.length && s.wave.running.every(w=>w.hold);
  // (6.0.0: after the campaign's last stage there is nothing left to play a card in: the ending is not kept waiting for one.)
  if (c.v6 && s.phase==='chapterClear' && s.chapter===c.rules.final) return;
  const quiet=['countdown','build','chapterClear'].includes(s.phase) || opening;
  const boundary=opening ? 0 : s.wave.latest;
  const final=s.phase==='chapterClear' && s.chapter===c.data.CHAPTERS.length;
  if (quiet && (final || boundary>=(p.nextBoundary??0)) && !(c.v6 && giftHolds(c))) {
    p.nextBoundary=boundary;
    openOffer(c);
  }
}
// The offer opens: the phase it leaves is kept in c.s.suspended (pick gives it back), the 'perk' phase starts and the hand is dealt.
function openOffer(c) {
  c.s.suspended = { phase: c.s.phase, phaseT: c.s.phaseT };
  const free = c.savedOffer?.free;   // (a golden hand that was open when the run was saved)
  c.phase('perk'); offer(c, !!c.v6 && giftWaits(c)); c.cardsChanged=true;
  if (c.v6) giftOpens(c, free);   // 6.0.0 한 방 싹쓸이: this hand is the sweep's
}
// 3.2.0 openPerks: from stage 7 on the waves never pause, so levels() finds no quiet phase and a card earned mid-stage would wait for the
// clear. The command asks for the offer at once, in the wave phase: the same state levels() builds at a quiet phase (openOffer: the 'perk' phase,
// the phase it left in c.s.suspended, the offer; and the boundary mark set here), so pickPerk / reroll give the game back exactly as from a countdown, with
// the wave's phaseT and every clock where they stood (a frozen phase runs no tick). Allowed in the wave phase only (an offer already up
// means the 'perk' phase, so it is refused as 'phase' too) and only with a pick pending (else 'noPick').
// The offer is remembered by the caller (index.js saveEarnedCards -> rememberCards) like any other, so a reload keeps the same hand.
export function openPerks(c) {
  const s = c.s, p = s.perks;
  if ((s.phase !== 'wave' && !(c.v6 && s.phase === 'countdown' && retryWaits(c))) || p.offer) return 'phase';
  if (!p.pending) return 'noPick';
  p.nextBoundary = s.wave.latest;
  openOffer(c);
}
export function pick(c, cmd) {
  const p = c.s.perks;
  if (cmd.offerId !== p.offer.id) return 'staleOffer';
  if (c.v6) formSeed(c);
  if (cmd.type === 'reroll') {
    if (!p.rerolls && !p.offer.free) return 'noReroll';
    // (6.0.0 한 방 싹쓸이: a golden hand's first reroll is a gift, and what comes is golden too.)
    const { sweep, free } = p.offer;
    if (!free) p.rerolls--;
    offer(c, !!sweep);
    if (sweep) p.offer.sweep = true;
    return;
  }
  if (!Number.isInteger(cmd.index) || cmd.index < 0 || cmd.index >= p.offer.cards.length) return 'badIndex';
  const id = p.offer.cards[cmd.index].id, card = c.cards.get(id);
  const owned = p.owned.find(o => o.id === id);
  if (owned) owned.stacks=Math.min(card.max,owned.stacks+1);
  else p.owned.push({ id, stacks: 1 });
  apply(c,card.effect,1,true); refresh(c);
  c.s.stats.picks.push(id); c.s.stats.chapterStats.picks.push(id);
  c.emit('perkPick',{id});
  if (c.v6) formCheck(c);   // 6.0.0 합체: the card may be the second half
  // 3.6.0: the forest's gift was this hand (offer): it no longer waits.
  if (p.offer.gift) delete p.gift;
  p.pending--; p.offer = null;
  p.nextBoundary=(p.nextBoundary??0)+1;
  const { phase, phaseT } = c.s.suspended;
  c.s.suspended = null; c.phase(phase, phaseT);
}

// ---- Owned-card summary (pure; for the card panel and the pause menu's "내 카드") ----
const FAMILY_NAME = { all: '모든 초소', sling: '새총', cannon: '대포', trap: '낙엽 덫', fountain: '분수',
  hive: '벌집', shroom: '버섯', mirror: '거울', dandelion: '민들레', scarecrow: '허수아비' };
const STAT_NAME = {
  towerStat: { rate: '공격 속도', dmg: '피해', range: '사거리', splash: '폭발 반지름', slow: '느려짐', bees: '벌',
    chains: '번개 튀는 수', rampSpeed: '빛이 달아오르는 빠르기', traps: '덫 수', crit: '치명 확률', restraw: '쓰러져 있는 시간' },
  heroStat: { dmg: '대장 피해', magnet: '도토리 당기는 거리', speed: '대장 빠르기', auraR: '응원 반지름',
    cheer: '응원 공격 속도', ultCharge: '불 통나무 충전 빠르기', honeyR: '꿀단지 넓이', honeyCd: '꿀단지 대기 시간',
    rallyT: '나팔 소리 길이', rallyCd: '나팔 대기 시간' },
  eco: { waveBonus: '웨이브 보너스', upgradeCost: '강화 값', coinValue: '도토리 값', goldChance: '황금 도토리 확률', barnDamage: '곳간이 받는 피해' },
};
const ADD_UNIT = { slow: '%p', crit: '%p', cheer: '%p', goldChance: '%p', bees: '마리', chains: '번', traps: '개' };
const SPECIAL_TEXT = {
  wetShock: n => '젖은 적 전기 피해 +' + Math.round(n * R.wetShock * 100) + '%p',
  shatter: n => '언 적이 받는 피해 +' + Math.round(n * R.shatter * 100) + '%',
  plague: n => '쓰러질 때 독 ' + n * R.plagueStacks + '겹이 퍼져요',
  shrapnel: n => '대포 파편 ' + (R.shards + n - 1) + '개',
  mark: n => '표적이 받는 피해 +' + Math.round(n * R.mark * 100) + '%',
  chainPop: n => '쓰러질 때 ' + Math.round(Math.min(1, n * R.popChance) * 100) + '% 확률로 펑',
  bossHunter: n => '보스가 받는 피해 +' + Math.round(n * R.bossHunter * 100) + '%',
  doubleShot: n => Math.round(Math.min(R.maxDouble, n * R.doubleShot) * 100) + '% 확률로 한 발 더',
};
// Stats a mul under 1 improves (a lower price, wait or damage taken): their minus sign is the card's gain.
// 3.4.0: and the seconds a scarecrow lies fallen (빠른 짚단).
const LOWER_IS_BETTER = new Set(['upgradeCost', 'honeyCd', 'rallyCd', 'barnDamage', 'restraw']);
const signed = (n, unit) => (n >= 0 ? '+' : '−') + Number(Math.abs(n).toFixed(1)) + unit;
function combined(e, stacks, out) {
  if (e.kind === 'multi') { for (const child of e.effects) combined(child, stacks, out); return; }
  if (e.kind === 'instant') {
    out.push({ kind: 'instant', money: e.money, perChapter: !!e.perChapter,
      text: '고를 때 도토리 ' + (e.perChapter ? '스테이지 번호 × ' : '') + e.money + '개' });
    return;
  }
  if (e.kind === 'special') {
    out.push({ kind: 'special', key: e.key, stacks, text: SPECIAL_TEXT[e.key]?.(stacks) ?? e.key });
    return;
  }
  const row = { kind: e.kind, stat: e.stat, ...(e.kind === 'towerStat' && { family: e.family }) };
  const who = e.kind === 'towerStat' ? FAMILY_NAME[e.family] + ' ' : '';
  const label = STAT_NAME[e.kind]?.[e.stat] ?? e.stat;
  if (e.add !== undefined) {
    row.add = e.add * stacks;
    const unit = ADD_UNIT[e.stat] ?? '';
    row.text = who + label + ' ' + signed(unit === '%p' ? row.add * 100 : row.add, unit);
  } else {
    // Same rule as stat(): percent bonuses of one stat add per stack, never compound.
    row.pct = ((e.mul ?? 1) - 1) * stacks;
    row.text = who + label + ' ' + signed(row.pct * 100, '%');
  }
  // 3.2.0: a keystone card's downside is a row that takes away (a mul under 1; for a price or a wait, over 1), written with its own sign
  // and flagged for the screens.
  const sign = Math.sign(row.pct ?? row.add);
  if (LOWER_IS_BETTER.has(e.stat) ? sign > 0 : sign < 0) row.down = true;
  out.push(row);
}
// owned: s.perks.owned rows. cards: PERKS (array) or a catalog Map. Unknown ids are skipped.
export function ownedEffects(owned, cards) {
  const catalog = cards instanceof Map ? cards : perkCatalog(cards ?? []);
  const rows = [];
  for (const { id, stacks } of owned ?? []) {
    const card = catalog.get(id);
    if (!card || !(stacks > 0)) continue;
    const effects = [];
    // A rule card's effect is its sentence (6.0.0); a percentage card's is made from its numbers.
    if (card.rule) effects.push({ kind: 'special', key: card.effect.key, stacks, text: stacks > 1 && card.more ? card.more : card.desc });
    else combined(card.effect, stacks, effects);
    rows.push({ id, name: card.name, desc: card.desc, rarity: card.rarity, stacks, max: card.max,
      effects, summary: effects.map(e => e.text).join(' · ') });
  }
  return rows;
}
