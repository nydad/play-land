import { HERO, HONEY, COIN, STATUS, PERK_RULE as R, SKILL_CHAPTER, SLOT } from '../data/constants.js';
import { ENEMIES, TRANSFORMS } from '../data/enemies.js';
import { TOWER_ORDER } from '../data/towers.js';
import { newId, addMoney, bump, clamp, random } from './world.js';
import { groupCount } from './waves.js';

export const PERK_STATS = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','traps','crit'],
  heroStat: ['dmg','magnet','speed','auraR','cheer','ultCharge','honeyR','honeyCd','rallyT','rallyCd'],
  eco: ['waveBonus','upgradeCost','coinValue','goldChance'],
  special: ['wetShock','shatter','plague','shrapnel','mark','chainPop','bossHunter','doubleShot'],
  instant: ['money'], multi: ['effects'],
};
const SKILL_STAT = { honeyR:'honey', honeyCd:'honey', rallyT:'rally', rallyCd:'rally', ultCharge:'ult' };
function effectUnlocked(effect,chapter) {
  if (effect.kind==='multi') return effect.effects.every(child=>effectUnlocked(child,chapter));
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
function authoredXp(c,includeBonus=true) {
  return c.data.WAVES.map((stage,i)=>stage.map(w=>w.groups.reduce((sum,g)=>{
    if (g.bonusXp && !includeBonus) return sum;
    const enemy=ENEMIES[g.enemy];
    const children=TRANSFORMS[g.enemy] ? enemy.ability.children*ENEMIES[TRANSFORMS[g.enemy]].xp : 0;
    return sum+groupCount(c,g,null,i+1)*(enemy.xp+children);
  },0)));
}
function evolutionPrices(c, stages, growth) {
  // Bonus arrivals pay kill XP without raising earlier stages' evolution thresholds.
  const waves=authoredXp(c,false);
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
        const price=Math.max(1,Math.round(unit*weight));
        prices.push(price); spent+=price;
      }
    }
    earned+=total;
  }
  // Award the first choice on the opening wave and keep the first evolution's total price.
  c.legacyOpeningPrice=prices[0];
  const opening=Math.max(1,Math.floor(waves[0][0]*0.85));
  const saved=Math.max(0,prices[0]-opening), later=HERO.evolveAt[0]-2;
  prices[0]-=saved;
  for (let i=1;i<=later;i++) prices[i]+=Math.floor(saved/later)+(i<=saved%later ? 1 : 0);
  return prices;
}
export function xpNext(c, level) {
  const {xpBase,xpGrowth}=c.data.TUNING;
  let base=xpBase, steps=level-1;
  if (Array.isArray(xpBase)) {
    const prices=c.xpPrices??=evolutionPrices(c,xpBase,xpGrowth);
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
export function refresh(c) {
  c.mods = Object.create(null);
  for (const key of [...TOWER_ORDER, 'all', 'eco', 'heroStat']) c.mods[key] = Object.create(null);
  c.special = Object.create(null);
  for (const item of c.s.perks.owned) {
    const card = c.cards.get(item.id);
    if (card) apply(c, card.effect, item.stacks, false);
  }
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
  c.goldChance = clamp(stat(c,'eco','goldChance',COIN.goldChance),0,R.maxGold);
  c.doubleShot = Math.min(R.maxDouble, (c.special.doubleShot ?? 0)*R.doubleShot);
  c.revision++;
}
function drawCards(c) {
  const cards = [], pool = [], counts = { common: 0, rare: 0, epic: 0 };
  for (const p of c.data.PERKS) {
    if (p.id===BAG.id || c.s.chapter>p.lastOfferChapter) continue;
    if (!effectUnlocked(p.effect,c.s.chapter)) continue;
    const families = p.tags.filter(tag => TOWER_ORDER.includes(tag));
    if (families.some(f => !c.s.unlocked.includes(f))) continue;
    if ((c.s.perks.owned.find(o => o.id === p.id)?.stacks ?? 0) >= p.max) continue;
    const preferred = families.some(f => c.s.towers.some(t => t.type === f));
    pool.push({ p, weight: preferred ? R.ownedWeight : 1 });
    counts[p.rarity]++;
  }
  for (const row of pool) row.weight *= R.weights[row.p.rarity] / counts[row.p.rarity];
  while (pool.length && cards.length < R.cards) {
    let roll = random(c) * pool.reduce((sum, a) => sum + a.weight, 0);
    let i = 0;
    while (i+1 < pool.length && (roll -= pool[i].weight) >= 0) i++;
    cards.push(pool.splice(i,1)[0].p);
  }
  if (!cards.length) cards.push(c.cards.get(BAG.id));
  return cards;
}
function offer(c) {
  const saved = c.savedOffer;
  const eligible = saved?.cards.map(id=>c.cards.get(id)).filter(card=>effectUnlocked(card.effect,c.s.chapter));
  const cards = eligible?.length ? eligible : drawCards(c);
  const id = saved?.id ?? newId(c);
  c.savedOffer = null;
  // owned/max let the card say "가진 것 1/3 → 2/3".
  const owned = card => c.s.perks.owned.find(o => o.id === card.id)?.stacks ?? 0;
  c.s.perks.offer = { id, cards: cards.map(card => ({ id:card.id,name:card.name,desc:card.desc,rarity:card.rarity,
    owned:owned(card),max:card.max })) };
  c.emit('perkOffer', { offerId: id, cards: c.s.perks.offer.cards });
}
const auraRadius=(c,level)=>stat(c,'heroStat','auraR',HERO.auraR+HERO.levelAura*(level-1));
function improvement(c,level) {
  const evolution=HERO.evolveAt.indexOf(level);
  switch (evolution) {
    case 0: return {stat:'slow',from:HERO.stagger*100,to:HERO.staggerEvolved*100};
    case 1: return {stat:'targets',from:1,to:2};
    case 2: return {stat:'flinch',from:0,to:HERO.flinch};
    case 3: return {stat:'honey',from:HONEY.radius*c.honeyR,to:HONEY.evolvedRadius*c.honeyR};
    default: return {stat:'aura',from:auraRadius(c,level-1),to:auraRadius(c,level)};
  }
}
export function levels(c) {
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
  const quiet=['countdown','build','chapterClear'].includes(s.phase) || opening;
  const boundary=opening ? 0 : s.wave.latest;
  const final=s.phase==='chapterClear' && s.chapter===c.data.CHAPTERS.length;
  if (quiet && (final || boundary>=(p.nextBoundary??0))) {
    p.nextBoundary=boundary;
    c.s.suspended = { phase: c.s.phase, phaseT: c.s.phaseT };
    c.phase('perk'); offer(c); c.cardsChanged=true;
  }
}
export function pick(c, cmd) {
  const p = c.s.perks;
  if (cmd.offerId !== p.offer.id) return 'staleOffer';
  if (cmd.type === 'reroll') {
    if (!p.rerolls) return 'noReroll';
    p.rerolls--; offer(c); return;
  }
  if (!Number.isInteger(cmd.index) || cmd.index < 0 || cmd.index >= p.offer.cards.length) return 'badIndex';
  const id = p.offer.cards[cmd.index].id, card = c.cards.get(id);
  const owned = p.owned.find(o => o.id === id);
  if (owned) owned.stacks=Math.min(card.max,owned.stacks+1);
  else p.owned.push({ id, stacks: 1 });
  apply(c,card.effect,1,true); refresh(c);
  c.s.stats.picks.push(id); c.s.stats.chapterStats.picks.push(id);
  c.emit('perkPick',{id});
  p.pending--; p.offer = null;
  p.nextBoundary=(p.nextBoundary??0)+1;
  const { phase, phaseT } = c.s.suspended;
  c.s.suspended = null; c.phase(phase, phaseT);
}

// ---- Owned-card summary (pure; for the card panel and the pause menu's "내 카드") ----
const FAMILY_NAME = { all: '모든 초소', sling: '새총', cannon: '대포', trap: '낙엽 덫', fountain: '분수',
  hive: '벌집', shroom: '버섯', mirror: '거울' };
const STAT_NAME = {
  towerStat: { rate: '공격 속도', dmg: '피해', range: '사거리', splash: '폭발 반지름', slow: '느려짐', bees: '벌',
    chains: '번개 튀는 수', rampSpeed: '빛이 달아오르는 빠르기', traps: '덫 수', crit: '치명 확률' },
  heroStat: { dmg: '대장 피해', magnet: '도토리 당기는 거리', speed: '대장 빠르기', auraR: '응원 반지름',
    cheer: '응원 공격 속도', ultCharge: '폭격 충전 빠르기', honeyR: '꿀단지 넓이', honeyCd: '꿀단지 대기 시간',
    rallyT: '나팔 소리 길이', rallyCd: '나팔 대기 시간' },
  eco: { waveBonus: '웨이브 보너스', upgradeCost: '강화 값', coinValue: '도토리 값', goldChance: '황금 도토리 확률' },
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
    combined(card.effect, stacks, effects);
    rows.push({ id, name: card.name, desc: card.desc, rarity: card.rarity, stacks, max: card.max,
      effects, summary: effects.map(e => e.text).join(' · ') });
  }
  return rows;
}
