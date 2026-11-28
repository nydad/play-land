import { HERO, COIN, STATUS, PERK_RULE as R } from '../data/constants.js';
import { TOWER_ORDER } from '../data/towers.js';
import { newId, addMoney, clamp, random } from './world.js';

export const PERK_STATS = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','detect','yield','crit'],
  heroStat: ['dmg','magnet','speed','auraR','cheer','ultCharge'],
  eco: ['waveBonus','upgradeCost','coinValue','goldChance'],
  special: ['wetShock','shatter','plague','shrapnel','mark','chainPop','bossHunter','doubleShot'],
  instant: ['money'], multi: ['effects'],
};
const BAG = { id: 'acornBag', name: '도토리 주머니', desc: '장마다 도토리 100개씩 받아요', rarity: 'common', max: 99,
  effect: { kind: 'instant', money: R.fallbackMoney, perChapter: true } };
export function perkCatalog(cards) {
  const catalog=new Map(cards.map(card=>[card.id,card]));
  if (!catalog.has(BAG.id)) catalog.set(BAG.id,BAG);
  return catalog;
}
export function xpNext(c, level) {
  return Math.max(1, Math.round(Math.min(1e15, c.data.TUNING.xpBase * c.data.TUNING.xpGrowth ** (level - 1))));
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
  const h = c.s.hero;
  h.magnetR = stat(c,'heroStat','magnet',HERO.magnet);
  h.auraR = stat(c,'heroStat','auraR',HERO.auraR);
  c.walkSpeed = stat(c,'heroStat','speed',HERO.speed);
  c.cheer = stat(c,'heroStat','cheer',HERO.cheer);
  c.ultCharge = stat(c,'heroStat','ultCharge',1);
  c.heroCrit = Math.min(R.maxCrit,stat(c,'all','crit',STATUS.baseCrit));
  c.discount = Math.max(R.minPrice, stat(c,'eco','upgradeCost',1));
  c.goldChance = clamp(stat(c,'eco','goldChance',COIN.goldChance),0,R.maxGold);
  c.doubleShot = Math.min(R.maxDouble, (c.special.doubleShot ?? 0)*R.doubleShot);
  c.revision++;
}
function drawCards(c) {
  const cards = [], pool = [], counts = { common: 0, rare: 0, epic: 0 };
  for (const p of c.data.PERKS) {
    if (p.id===BAG.id || c.s.chapter>p.lastOfferChapter) continue;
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
  const cards = saved ? saved.cards.map(id => c.cards.get(id)) : drawCards(c);
  const id = saved ? saved.id : newId(c);
  c.savedOffer = null;
  c.s.perks.offer = { id, cards: cards.map(({id,name,desc,rarity}) => ({id,name,desc,rarity})) };
  c.emit('perkOffer', { offerId: id, cards: c.s.perks.offer.cards });
}
export function levels(c) {
  const h = c.s.hero, p = c.s.perks;
  while (h.xp >= h.xpNext) {
    h.xp -= h.xpNext; h.level++; h.xpNext = xpNext(c,h.level); p.pending++;
    c.emit('levelUp', { level: h.level });
  }
  // A carried clear-card offer follows the next chapter's opening and pauses its build timer.
  const openingBuild = c.s.phase === 'chapterIntro' && c.s.wave.latestIndex === -1;
  if (p.pending && !p.offer && !openingBuild) {
    c.s.suspended = { phase: c.s.phase, phaseT: c.s.phaseT };
    c.phase('perk'); offer(c);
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
  if (--p.pending) offer(c);
  else {
    p.offer = null;
    const { phase, phaseT } = c.s.suspended;
    c.s.suspended = null; c.phase(phase, phaseT);
  }
}
