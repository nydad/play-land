// 6.0.0 the one door to the new rules (docs/V6.md). A run plays by them when s.run.v6 is true: createSim sets it on a NEW story run (1부 and 2부), saves
// carry it, a save without it plays 4.0.0, the endless forest never has it. Inside the sim read c.v6 (null on an old run); in the UI and the view v6Of(s).
import { CURVE } from './curve.js';
import { THREAT } from './threat.js';
import { HORDE, OVERLAY } from './waves.js';
import { BRANCHES, ROLES, MATCH, AIR_SHARE, PUSH } from './branches.js';
import { AWAKEN } from './awaken.js';
import { CARDS, CARD_RULE } from './cards.js';
import { STAGGER } from './stagger.js';
// dust
import { DUST } from './dust.js';
// hands
import { HANDS } from './hands.js';
// combine
import { COMBINE } from './combine.js';
// feel
import { FEEL6 } from './feel.js';
// wild
import { WILD, wildOn } from './wild/index.js';
import { ENEMIES } from '../enemies.js';
import { levelCost, towerRoles } from '../towers.js';
import { AWAKEN_AT } from '../abilities.js';
import { retryGiftOf } from '../constants.js';

export const V6 = Object.freeze({ curve: CURVE, threat: THREAT, horde: HORDE, overlay: OVERLAY, branches: BRANCHES, roles: ROLES, match: MATCH,
  airShare: AIR_SHARE, push: PUSH, awaken: AWAKEN, stagger: STAGGER, cards: CARDS, cardRule: CARD_RULE,
  // dust
  dust: DUST,
  // hands
  hands: HANDS,
  // combine
  combine: COMBINE,
  // feel
  feel: FEEL6,
  // wild
  wild: WILD,
});
export const v6Of = s => s?.run?.v6 === true && s.mode === 'story' ? V6 : null;
// A stage's entry of a per-stage list (stage 1 first, the last entry repeats).
export const atStage = (list, stage) => list[Math.min(list.length, Math.max(1, stage)) - 1];

// What a new tower costs times, with `standing` towers on the board already (curve.js crowd): the more stand, the dearer the next.
export const crowdOf = (v6, standing) => { const row = v6?.curve.crowd; return row ? Math.min(row.max, 1 + row.step * Math.max(0, standing - row.from)) : 1; };
// What every purchase of a family costs times, with `alike` of its towers on the board (the one asked about among them): curve.js same.
export const alikeOf = (v6, alike) => { const row = v6?.curve.same; return row ? Math.min(row.max, 1 + row.step * Math.max(0, alike - row.from)) : 1; };
// What a tower costs, its tags and its awakening stars under a rule set (v6 null: 4.0.0's).
export const priceOf = (v6, family, level, standing = 0, alike = 0) => { const k = v6 ? v6.curve.levelCost[level - 1] * (level === 1 ? crowdOf(v6, standing) : 1) * alikeOf(v6, alike) : 1; return k === 1 ? levelCost(family, level) : Math.round(levelCost(family, level) * k); };
export function rolesFor(v6, family, level = 1, key = null, id = null) {
  const row = towerRoles(family, level, key), over = v6 && ((id && v6.roles[id]) || v6.roles[family]);
  return over ? { ...row, ...over } : row;
}
// What the first retry of a lost wave brings (the n-th one n times as much, WAVE.retryGiftSteps at most): 4.0.0's supply times the rule set's own multiplier.
export const retryGiftFor = (v6, s) => Math.round(retryGiftOf(s.chapter) * (v6?.curve.retryGift ? atStage(v6.curve.retryGift[s.run.campaign === 'spring' ? 'spring' : 'winter'], s.chapter) : 1));
export const awakenAt = v6 => v6 ? v6.awaken.at : AWAKEN_AT;

// The campaign's tables with the v6 curves laid over them: a list or object comes back itself when nothing changes it, so a neutral table IS 4.0.0's.
const scaled = (list, by) => by.every(k => k === 1) ? list : list.map((v, i) => v * atStage(by, i + 1));
function tuningOf(base, v6, campaign) {
  const t = v6.threat[campaign], next = { countMul: scaled(base.countMul, t.count), chapterHpMul: scaled(base.chapterHpMul, t.hp), speedMul: scaled(base.speedMul, t.speed),
    bossHpMul: scaled(base.bossHpMul, t.bossHp), returnBossHp: scaled(base.returnBossHp, t.visitHp ?? t.bossHp), coinMul: scaled(base.coinMul, v6.curve.coin[campaign]) };
  for (const [stage, seat] of Object.entries(seatsOf(v6, campaign))) for (const key of ['finaleHpByBoss', 'finaleBossSpeed']) {
    const row = base[key]?.[stage] ?? {}, moved = { ...row };
    // (The seat keeps its weight: the same health whoever sits in it, a pace of the species' own.)
    for (const [was, now] of Object.entries(seat)) { delete moved[was]; moved[now] = key === 'finaleHpByBoss' ? (row[was] ?? 1) * ENEMIES[was].hp / ENEMIES[now].hp : row[was] ?? 1; }
    next[key] = { ...(next[key] ?? base[key]), [stage]: moved };
  }
  return Object.keys(next).every(key => next[key] === base[key]) ? base : { ...base, ...next };
}
// wild: the leaders' seats a stage gives to another (data/v6/wild/places.js `seat`, { boar: 'tiger' }): { stage: seat }, only those whose new leader is on.
const seatsOf = (v6, campaign) => Object.fromEntries(Object.entries(v6.wild?.places?.[campaign] ?? {})
  .filter(([, row]) => row.seat && Object.values(row.seat).every(id => wildOn(v6, ENEMIES[id].wild))).map(([stage, row]) => [stage, row.seat]));
// A stage's story line names the leaders who really come (the briefing).
export function introFor(s, text) {
  const v6 = v6Of(s), seat = v6 && seatsOf(v6, s.run.campaign === 'spring' ? 'spring' : 'winter')[s.chapter];
  return Object.entries(seat ?? {}).reduce((line, [was, now]) => line.replaceAll(ENEMIES[was].name, ENEMIES[now].name), text);
}
function chaptersOf(base, v6, campaign) {
  const gift = v6.curve.gift[campaign], start = v6.curve.startMoney[campaign], seats = seatsOf(v6, campaign);
  if (start === 1 && gift.every(k => k === 1) && !Object.keys(seats).length) return base;
  const sits = (id, i) => seats[i + 1]?.[id] ?? id;
  return base.map((ch, i) => ({ ...ch, ...(seats[i + 1] && { boss: sits(ch.boss, i), bosses: ch.bosses.map(id => sits(id, i)) }), ...(ch.gift && { gift: Math.round(ch.gift * atStage(gift, i + 1)) }), ...(ch.startMoney && { startMoney: Math.round(ch.startMoney * start) }) }));
}
// An ordinary group takes the wave's multipliers; a leader, a crowned pack, a guard and a horde keep their own numbers.
const ordinary = g => !ENEMIES[g.enemy]?.boss && !g.pack && !g.guard && !g.horde;
function waveOf(wave, over, ramp, local) {
  const k = key => (ramp?.[key]?.[local] ?? 1) * (over?.[key] ?? 1), count = k('count'), hp = k('hp'), pace = k('pace');
  if (!over && count === 1 && hp === 1 && pace === 1) return wave;
  // air: the flyers' own share of the wave's health, so what walks can get heavier without what flies (few towers reach it) deciding the stage alone.
  const air = over?.air ?? 1, hpOf = g => air !== 1 && ENEMIES[g.enemy].traits.includes('flying') ? hp * air : hp;
  const base = over?.replace ?? wave.groups, plain = count === 1 && hp === 1 && pace === 1 && air === 1;
  // split (G2): the named species leave the burrow given for them, marked twin: two different threats on two roads at the same time.
  const lane = g => over?.split?.[g.enemy] && ordinary(g) && !g.escort ? { ...g, path: over.split[g.enemy], twin: true } : g;
  const groups = (plain ? base : base.map(g => !ordinary(g) ? g : { ...g, ...(count !== 1 && { count: Math.max(1, Math.round(g.count * count)) }),
    ...(hpOf(g) !== 1 && { hpScale: (g.hpScale ?? 1) * hpOf(g) }), ...(pace !== 1 && { pace: (g.pace ?? 1) * pace }) })).map(lane).concat(over?.add ?? []);
  if (over?.lead !== undefined) {
    const last = groups.reduce((best, g, i) => ENEMIES[g.enemy].boss && !(groups[best]?.delay > g.delay) ? i : best, -1);
    if (last >= 0) groups[last] = { ...groups[last], delay: over.lead, lead: true };
  }
  return { ...wave, groups, ...(over?.tip !== undefined && { tip: over.tip }), ...(over?.crunch !== undefined && { crunch: over.crunch }), ...(over?.pin && { pin: true }) };
}
// wild: a place of a new thing (data/v6/wild/places.js) lays its fields over the wave's own overlay, once everything it needs is on. Nothing on: the overlay itself.
export function overlayOf(v6, campaign) {
  const over = v6.overlay[campaign], places = v6.wild?.places?.[campaign] ?? {};
  let next = over;
  for (const [stage, list] of Object.entries(places)) for (const [wave, { needs = [], ...row }] of Object.entries(list)) {
    if (wave === 'spots' || wave === 'seat' || !needs.every(key => wildOn(v6, key))) continue;
    if (next === over) next = { ...over };
    next[stage] = { ...next[stage], [wave]: { ...next[stage]?.[wave], ...row } };
  }
  return next;
}
// wild: a leader in another's seat that wants a crowd round it (`seat.before` of its thing's table, the tiger): the wave's own mass of small ones takes its road, unless one walks there
// already, and it comes in so many seconds ahead of them. Nobody is added.
function company(v6, groups, ids) {
  let list = groups;
  for (const id of ids) {
    const before = v6.wild[ENEMIES[id].wild]?.seat?.before, lead = list.find(g => g.enemy === id), small = g => g.horde && (g.enemy === 'ant' || g.enemy === 'mouse');
    const mass = before === undefined ? null : list.find(g => small(g) && g.path === lead.path) ?? list.find(small);
    if (mass) list = list.map(g => g === lead ? { ...g, delay: Math.max(0, mass.delay - before) } : g.horde && g.path === mass.path && Math.abs(g.delay - mass.delay) < 2 ? { ...g, path: lead.path } : g);
  }
  return list;
}
function wavesOf(base, v6, campaign) {
  const over = overlayOf(v6, campaign), ramp = v6.threat.ramp[campaign], seats = seatsOf(v6, campaign);
  if (!ramp && !Object.keys(over).length && !Object.keys(seats).length) return base;
  const sit = (wave, seat) => seat && wave.groups.some(g => seat[g.enemy]) ? { ...wave, groups: company(v6, wave.groups.map(g => seat[g.enemy] ? { ...g, enemy: seat[g.enemy] } : g), Object.values(seat)) } : wave;
  return base.map((stage, i) => stage.map((wave, local) => sit(waveOf(wave, over[i + 1]?.[local + 1], ramp, local), seats[i + 1])));
}
// The data a flagged run plays (createSim lays a test's injected `data` over it). Made once per rule set and campaign: waves are known by identity.
const made = new WeakMap();
const overs = new WeakMap(), laid = (v6, campaign) => { let row = overs.get(v6); if (!row) overs.set(v6, row = {}); return row[campaign] ??= overlayOf(v6, campaign); };
// The campaign tables a run really plays, for the screens that read a stage's rows outside the sim (the briefing, the lessons): `base` itself on an old run.
export const tablesFor = (s, base) => { const v6 = v6Of(s); return v6 ? { ...base, ...tablesOf(v6, s.run.campaign === 'spring' ? 'spring' : 'winter', base) } : base; };
// The line the new rules give the wave (1..) of a stage, '' when they leave 4.0.0's own.
export const waveTipOf = (s, stage, wave) => { const v6 = v6Of(s); return v6 ? laid(v6, s.run.campaign === 'spring' ? 'spring' : 'winter')[stage]?.[wave]?.tip ?? '' : ''; };
// wild: the waves as they were before the new things came. The prices of the hero's levels are written from these (sim/perks.js): a thing in stage 7 makes no level of stage 2 cheaper.
const plain = new WeakMap();
export const plainWaves = waves => plain.get(waves) ?? waves;
export function tablesOf(v6, campaign, base) {
  let rows = made.get(v6);
  if (!rows) made.set(v6, rows = {});
  if (rows[campaign]) return rows[campaign];
  const WAVES = wavesOf(base.WAVES, v6, campaign);
  if (v6.wild) plain.set(WAVES, wavesOf(base.WAVES, { ...v6, wild: null }, campaign));
  return rows[campaign] = { WAVES, CHAPTERS: chaptersOf(base.CHAPTERS, v6, campaign), TUNING: tuningOf(base.TUNING, v6, campaign), PERKS: v6.cards };
}
