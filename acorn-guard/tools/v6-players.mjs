// 6.0.0 the scripted people of the gates (tools/v6-gates.mjs, docs/V6.md). Both see only what the screen shows (the wave forecast, the cards' and panels' own
// numbers, what walks on the field now), decide at a person's pace, walk where they go with the game's own speed and carry their acorns home by foot.
//   careful   a good player (about 3 + 2 × stage towers, levels before more of the same): looks every 0.5-1.1 s and acts 0.25-0.6 s later; weighs about eight choices (a new tower on a site, the next level, a star)
//             by the panel's forecast with a ±20% misjudgement, likes an unanswered threat answered and a mixed board, saves up for a good buy, wakes
//             stopped towers, fetches crates and acorn heaps when the front is calm, keeps the pot for a leader that stumbles and walks with it, drops honey on crowds, throws the log, picks cards that
//             fit the towers it owns.
//   careless  a lazy one: looks every 1.5-4 s, builds whatever card on whatever site is near, presses upgrade on whatever tower it stands by, takes
//             any branch and any card, leaves many acorns lying, uses a skill now and then, never thinks about the forecast. With a full purse it always presses
//             something at its next glance (whatever is near), at the same slow pace.
// `trace(list, best)` hears every choice the careful one weighs ({ id, family | level | star, price, raw: the panel's damage a hundred acorns, plain: worth before the misjudgement }).
// `block`: a player who knows the 길막 (docs/V6.md section 14) and wants it every time: plants himself before every horde he can reach in time, steps off at the last moment.
// `wild`: what he does about the new things on the field (data/v6/wild, tools/wild/<thing>.mjs): 'plain' (the careful one's own way: their trigger, as soon as he can), 'greedy'
// (waits for the better moment), 'none' (the careless one's: he never notices). Asked only while one of them is there, so a run without them plays as it did.
// Limits (`plan`): families [id or 'id:A'], sites [id], maxTowers, once (one tower of each family). A family without a branch letter lets the player choose.
import { navigator } from '../src/sim/bot-nav.js';
import { routes, sampleRoute } from '../src/sim/world.js';
import { HERO, HONEY, SKILL_CHAPTER } from '../src/data/constants.js';
import { TOWERS } from '../src/data/towers.js';
import { WILD } from '../src/data/v6/wild/index.js';
import { kitFor } from './wild/kit.mjs';
import { hand as ball } from './wild/ball.mjs';
import { hand as plank } from './wild/plank.mjs';
import { hand as spider } from './wild/spider.mjs';
import { hand as fox } from './wild/fox.mjs';
import { hand as tiger } from './wild/tiger.mjs';
import { hand as tree } from './wild/tree.mjs';
import { hand as ice } from './wild/ice.mjs';

const HANDS = { ball, plank, spider, fox, tiger, tree, ice };

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const BESIDE = 1.55;
// How much more a good player wants the next level than its own number says: the branch and the last step are what the whole climb is for.
const REACH = [1.15, 1.3, 1.7, 1.5];
// The stage's card says from the start who leads the last wave, and a crowd's tower does nothing to a leader: from the third wave on a good player wants one good
// tower (two from stage 3 on) of a family that hurts one big body, and wants it twice as much as its own number says until it stands.
const DUEL = new Set(['sling', 'mirror', 'shroom', 'trap', 'hive']);
const beside = p => { const dx = p.padX - p.x, dz = p.padZ - p.z, d = Math.hypot(dx, dz); return { x: p.x + dx / d * BESIDE, z: p.z + dz / d * BESIDE, r: 0.18, key: p.id, direct: true }; };

export function createPlayer(sim, { kind = 'careful', seed = 1, plan = {}, randomCards = false, hoard = false, trace = null, block = false, wild = kind === 'careful' ? 'plain' : 'none' } = {}) {
  const s = sim.state, careful = kind === 'careful', nav = navigator(s, sim.map, sim), paths = routes(sim.map), plots = new Map(s.plots.map(p => [p.id, p]));
  let rng = (Math.imul(seed + 17, 2654435761) ^ (careful ? 0x51ab : 0x93c1)) >>> 0;
  const rnd = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return rng / 4294967296; };
  for (let i = 0; i < 8; i++) rnd();
  const allowed = plan.families ? new Map(plan.families.map(f => f.split(':'))) : null;
  const left = e => (paths.get(e.pathId)?.length ?? 100) - e.d;
  let wait = 0, act = null, goal = null, path = [], replan = 0, job = null, think = 0, anchor = null, stuck = 0, dodge = null, dodgeT = 0, gen = -1, boardKey = '', retryAt = null;

  const canHit = (t, e) => (!e.flying || TOWERS[t.type].air) && !t.disabled && !t.stunned;
  const openSites = () => s.plots.filter(p => p.open && !p.towerId && (!plan.sites || plan.sites.includes(p.id)));
  const mayBuild = () => s.towers.length < (plan.maxTowers ?? Infinity);
  const branchFor = (t, choices) => {
    const fixed = allowed?.get(t.type);
    if (fixed) return fixed;
    if (!careful) return rnd() < 0.5 ? 'A' : 'B';
    // The card's own promise, misjudged a little; a guard has no damage to compare.
    const [a, b] = choices, worth = c => Math.max(0.1, c.expectedDps) * (0.8 + 0.4 * rnd());
    return worth(a) >= worth(b) ? a.key : b.key;
  };
  // ---- what to buy next ----
  function weigh() {
    const list = [], owned = new Map();
    for (const t of s.towers) owned.set(t.type, (owned.get(t.type) ?? 0) + 1);
    const blur = () => 0.8 + 0.4 * rnd();
    if (mayBuild()) {
      // A person compares a few sites, the ones that see the most road first (siteCover), not every site on the map.
      const sites = openSites().map(p => ({ p, road: (sim.siteCover(p.id)?.roads ?? []).reduce((n, r, i) => n + r.length / (i + 1), 0) * blur() })).sort((a, b) => b.road - a.road).slice(0, 4);
      for (const { p } of sites) for (const o of sim.buildOptions(p.id)) {
        if (o.locked || !o.covers || (allowed && !allowed.has(o.family)) || (plan.once && owned.has(o.family))) continue;
        const have = owned.get(o.family) ?? 0, guards = s.towers.length;
        // Partners (slow, guard) are worth a place once two attackers stand; their forecast damage says nothing about it.
        let worth = o.kind === 'support' ? (guards >= 2 && !have ? 7 : 1.5) : o.perHundred;
        worth *= (have ? have > 1 ? 0.55 : 0.8 : 1.35) * (1 + 0.6 * o.answers.length) * (guards < 2 ? 2 : 1) * (guards >= 3 + 2 * s.chapter ? 0.15 : guards >= 2 + 2 * s.chapter ? 0.6 : 1);
        list.push({ id: p.id, family: o.family, price: o.cost, raw: o.kind === 'support' ? 0 : o.perHundred, plain: worth, worth: worth * blur() });
      }
    }
    for (const t of s.towers) {
      const info = sim.towerInfo(t.id);
      if (t.level < 5) {
        const gain = info.branchChoice ? Math.max(...info.branchChoice.map(b => b.gainPerHundred)) : info.next?.gainPerHundred ?? 0;
        const plain = Math.max(TOWERS[t.type].kind === 'support' ? 3 : 0.5, gain) * REACH[t.level - 1];
        list.push({ id: t.plotId, level: t.level, price: info.due, raw: gain, plain, worth: plain * blur() });
      } else if (info.starCost) {
        // The tray says how many stars the awakening is away: the nearer, the more he wants the next one.
        // (합체 사다리: and how many its card's big form is away.)
        const need = Math.min(info.awaken?.next ? info.awaken.next - info.starLevel : Infinity, sim.formLeft?.(t.id) || Infinity), wish = need <= 3 ? 1 + 3 / need : 1;
        const plain = Math.max(1, info.expectedDps * 0.2 / info.starCost * 100) * wish;
        list.push({ id: t.plotId, star: info.starLevel, price: info.starDue, raw: info.expectedDps * 0.2 / info.starCost * 100, plain, worth: plain * blur() });
      }
    }
    const duel = s.towers.reduce((n, t) => n + (DUEL.has(t.type) ? t.level + t.starUps.length : 0), 0) < (s.chapter > 2 ? 12 : 6) && (s.wave.next - 1) % 6 >= 2;
    if (duel) { const type = new Map(s.towers.map(t => [t.plotId, t.type])); for (const row of list) if (DUEL.has(row.family ?? type.get(row.id))) { row.worth *= 2; row.plain *= 2; } }
    let best = null, top = 0;
    for (const row of list) {
      // Saving up is fine for about as much again as the purse holds; a far dearer wish waits.
      if (row.price > s.money * 2 + 150) continue;
      const k = row.worth * (row.price > s.money ? 0.75 : 1);
      if (k > top) { top = k; best = row; }
    }
    trace?.(list, best);
    return best;
  }
  // With a purse this full even the lazy one always finds something to press (`hoard`: the player of the first 6.0.0 gates, who ended stage 1 with 3,000 acorns in the pocket).
  const flush = () => !careful && !hoard && s.money >= 500 + 500 * s.chapter;
  function whim() {
    if (!flush() && rnd() < 0.35) return null;
    const near = list => list.sort((a, b) => far(s.hero, plots.get(a.id)) * (0.5 + rnd()) - far(s.hero, plots.get(b.id)) * (0.5 + rnd()))[0] ?? null;
    const free = openSites();
    if (mayBuild() && free.length && (s.towers.length < 2 || rnd() < 0.45)) {
      const p = near(free.map(q => ({ id: q.id })));
      const cards = sim.buildOptions(p.id).filter(o => !o.locked && o.affordable && (!allowed || allowed.has(o.family)));
      if (cards.length) return { id: p.id, family: cards[Math.floor(rnd() * cards.length)].family, price: 0 };
    }
    const rows = s.towers.map(t => ({ t, info: sim.towerInfo(t.id) })).filter(({ t, info }) => (t.level < 5 ? info.due : info.starDue ?? Infinity) <= s.money)
      .map(({ t, info }) => t.level < 5 ? { id: t.plotId, level: t.level, price: info.due } : { id: t.plotId, star: info.starLevel, price: info.starDue });
    return near(rows);
  }
  const jobHolds = () => {
    const p = plots.get(job?.id), t = s.towers.find(o => o.plotId === job?.id);
    return !!p?.open && (job.family ? !t : job.star !== undefined ? t?.level === 5 && t.starUps.length === job.star : t?.level === job.level);
  };
  function buy() {
    const p = plots.get(job.id);
    if (s.hero.padPlotId !== p.id) return false;
    let done;
    if (job.family) done = sim.cmd({ type: 'build', plotId: p.id, family: job.family });
    else {
      const t = s.towers.find(o => o.plotId === p.id);
      done = t.level === 3 && !t.branch ? sim.cmd({ type: 'branch', plotId: p.id, branch: branchFor(t, sim.towerInfo(t.id).branchChoice) }) : sim.cmd({ type: 'upgrade', plotId: p.id });
    }
    if (done.ok) { job = null; think = careful ? 0.4 + 0.8 * rnd() : 2 + 5 * rnd(); }
    return done.ok;
  }
  // ---- cards ----
  function pickCard() {
    const { id, cards } = s.perks.offer;
    if (!careful || randomCards) { sim.cmd({ type: 'pickPerk', offerId: id, index: Math.floor(rnd() * cards.length) }); return; }
    const mine = new Set(s.towers.map(t => t.type));
    const fit = card => { const tags = (sim.cards.get(card.id)?.tags ?? []).filter(t => TOWERS[t]); return (tags.length ? tags.every(t => mine.has(t)) ? 3 : tags.some(t => mine.has(t)) ? 2 : 0 : 1.5) + { common: 0, rare: 0.5, epic: 1 }[card.rarity] + rnd(); };
    const scores = cards.map(fit);
    if (Math.max(...scores) < 1.5 && s.perks.rerolls > 0) { sim.cmd({ type: 'reroll', offerId: id }); return; }
    sim.cmd({ type: 'pickPerk', offerId: id, index: scores.indexOf(Math.max(...scores)) });
  }
  // ---- skills ----
  function skills(boss) {
    const h = s.hero;
    if (!careful && rnd() > 0.2) return;
    if (s.phase !== 'wave' && s.phase !== 'countdown') return;
    if (s.chapter >= SKILL_CHAPTER.ult && h.ultReady && h.logPreview && (h.logPreview.boss || h.logPreview.count >= (careful ? 4 : 1))) sim.cmd({ type: 'ult' });
    if (h.honeyCd > 0) return;
    // The boss wave's line says it: the pot is worth most on a dazed leader, so a careful hand keeps it for that until the leader nears the door.
    const keep = careful && boss?.staggerT === 0 && boss.hp > boss.maxHp * 0.25 && left(boss) > 14;
    if (boss && !keep && far(h, boss) <= HONEY.reach + boss.size) { sim.cmd({ type: 'honey', targetId: boss.id }); return; }
    let crowd = 0, pressing = 0;
    for (const e of s.enemies) if (e.type !== 'toad' && far(h, e) <= HONEY.reach + e.size) { crowd++; if (left(e) < 16) pressing++; }
    // (While he keeps it only a crowd that gives the pot straight back is worth it: twenty and more, data/v6/hands.js pot.)
    if (crowd >= (!careful ? 12 : keep ? 24 : 8) || pressing >= 4) sim.cmd({ type: 'honey' });
  }
  // ---- 길막 (block) ----
  let blocking = null, rest = 0, aside = 0, leaveAt = 0.1;
  // The metre of its road where a horde is best met: under the towers, before its front is there, and he is there first.
  function meet() {
    const h = s.hero, roads = new Map();
    for (const e of s.enemies) if ((e.type === 'ant' || e.type === 'mouse') && !e.decoy) { const r = roads.get(e.pathId) ?? { front: 0, n: 0, list: [] }; r.list.push(e); roads.set(e.pathId, r); }
    let best = null, top = 0;
    for (const [id, r] of roads) {
      if (r.list.length < 20) continue;
      const route = paths.get(id);
      // The front of the crowd: its foremost body with twenty of them within nine metres behind it.
      r.list.sort((a, b) => b.d - a.d);
      const k = r.list.findIndex((e, i) => r.list[i + 19] && e.d - r.list[i + 19].d < 9);
      if (k < 0) continue;
      const front = r.list[k];
      // He has chosen his place: he waits there until they come.
      if (goal?.road === id && front.d < goal.d + 1) return goal;
      for (let d = Math.max(5, front.d + 2); d < Math.min(route.length - 3, front.d + 24); d += 1.5) {
        const p = sampleRoute(route, d, {}), time = far(h, p) / HERO.speed + 0.7;
        if (time > (d - front.d) / 1.9) continue;
        let cover = 0;
        for (const t of s.towers) if (canHit(t, front) && far(t, p) < 6) cover += t.level;
        const worth = (cover + 1) * (1 - 0.02 * time);
        if (worth > top) { top = worth; best = { x: p.x, z: p.z, r: 0.3, key: 'block' + id + Math.round(d), direct: true, road: id, d }; }
      }
    }
    // The warning names the road seconds before they come: he goes to where their dust falls off, under his towers.
    if (!best) for (const row of s.hordes ?? []) {
      if ((row.enemy !== 'ant' && row.enemy !== 'mouse') || row.count < 20 || (row.state !== 'warned' && !(row.state === 'out' && !roads.get(row.pathId)?.list.some(e => e.d > 8)))) continue;
      const route = paths.get(row.pathId);
      if (goal?.road === row.pathId) return goal;
      for (let d = 6; d < route.length * 0.55; d += 1.5) {
        const p = sampleRoute(route, d, {}), time = far(h, p) / HERO.speed + 0.7;
        if (time > row.in + d / 5) continue;
        let cover = 0;
        for (const t of s.towers) if (!t.disabled && !t.stunned && far(t, p) < 6) cover += t.level;
        const worth = (cover + 1) * (1 - 0.02 * time);
        if (worth > top) { top = worth; best = { x: p.x, z: p.z, r: 0.3, key: 'block' + row.pathId + Math.round(d), direct: true, road: row.pathId, d }; }
      }
    }
    return best;
  }
  // true: this moment is the block's. He stands while it holds, and steps off the road just before they bowl him over.
  function blockTick(dt) {
    rest -= dt;
    const hold = sim.hold;
    if (aside > 0) { aside -= dt; sim.setMove(blocking?.x ?? 1, blocking?.z ?? 0); return true; }
    if (!hold?.on || !hold.n) return false;
    if (hold.left > leaveAt) { sim.setMove(0, 0); return true; }
    const e = hold.held[0], dx = s.hero.x - e.x, dz = s.hero.z - e.z, n = Math.hypot(dx, dz) || 1;
    blocking = { x: -dz / n, z: dx / n }; aside = 0.5; rest = 5.3; leaveAt = 0.06 + 0.1 * rnd(); goal = null;
    return true;
  }
  // ---- the new things ----
  // His thumb in steps of 0.1 s, as in tools/wild/run.mjs. Nobody leaves a leader at the door or a door full of teeth for a toy.
  let kit = null, handT = 0, handOn = false;
  function wildTick(dt) {
    if ((handT -= dt) > 1e-9) return handOn;
    handT = 0.1; handOn = false;
    if (s.phase !== 'wave' || s.enemies.some(e => !e.flying && left(e) < (e.boss ? 14 : 1.5))) return false;
    kit ??= kitFor(sim, WILD);
    for (const key of Object.keys(s.wild)) if (s.wild[key].length && HANDS[key].play(kit, wild === 'greedy') !== false) { goal = null; replan = 0; return handOn = true; }
    return false;
  }
  // ---- where to stand ----
  function heap() {
    const piles = new Map();
    for (const q of s.coins) if (q.state !== 'magnet') {
      const key = Math.floor(q.x / 3) + ',' + Math.floor(q.z / 3), p = piles.get(key) ?? { x: 0, z: 0, v: 0, key: 'pile' + key };
      p.x += q.x * q.value; p.z += q.z * q.value; p.v += q.value; piles.set(key, p);
    }
    let best = null, top = careful ? 1.5 : 6;
    for (const p of piles.values()) { p.x /= p.v; p.z /= p.v; const rate = p.v / (1 + far(s.hero, p) / HERO.speed); if (rate > top) { top = rate; best = p; } }
    return best && { x: best.x, z: best.z, r: 1, key: best.key };
  }
  function standBy(e) {
    let best = null, near = Infinity;
    for (const t of s.towers) if (canHit(t, e)) { const d = far(t, e); if (d < near) { near = d; best = t; } }
    if (!best) return { x: e.x, z: e.z, r: 3, key: 'front' };
    const k = 2 / Math.max(0.01, near);
    return { x: best.x + (e.x - best.x) * k, z: best.z + (e.z - best.z) * k, r: 0.6, key: 'by' + best.id };
  }
  function look() {
    let boss = null, front = null;
    for (const e of s.enemies) if (e.type !== 'toad' && !(e.hidden && !e.revealed)) { if (!front || left(e) < left(front)) front = e; if (e.boss && !e.decoy && (!boss || left(e) < left(boss))) boss = e; }
    skills(boss);
    // feel: a retried wave runs no clock. He spends what he can first (the careful up to a minute, the careless a few seconds), then calls it.
    if (!sim.retryWaits) retryAt = null;
    else if (s.wave.canCall) {
      retryAt ??= s.t;
      const waited = s.t - retryAt, buying = job && jobHolds() && job.price <= s.money;
      if (waited > (careful ? 60 : 8) || (careful && !buying && think <= 0 && !(weigh()?.price <= s.money))) sim.cmd({ type: 'callWave' });
    }
    if (careful && s.wave.canCall && !boss && !s.enemies.length && s.barn.hp >= s.barn.maxHp * 0.5 && s.phase !== 'build' && !s.wave.preview.some(row => row.traits.includes('boss'))) sim.cmd({ type: 'callWave' });
    if (careful) {
      // A stopped tower near the fight is woken first, if it would not wake by itself before the walk is over.
      for (const t of s.towers) { const stop = Math.max(t.disabled, t.stunned); if (stop > 0.8 && far(s.hero, t) / HERO.speed + 0.3 < stop && far(s.hero, t) < 14) return { x: t.x, z: t.z, r: 2, key: 'wake' + t.id }; }
      // The last metres before the door: throw everything there.
      if (front && left(front) < 12 && !job?.family) return standBy(front);
    }
    const crate = s.crates.find(q => far(s.hero, q) / HERO.speed + 1 < q.ttl);
    if (crate && (careful || rnd() < 0.5)) return { x: crate.x, z: crate.z, r: 0.75, key: 'crate' + crate.id };
    const key = s.towers.length + '/' + s.chapter + '/' + s.wave.next;
    if (job && !jobHolds()) job = null;
    if ((!job || key !== boardKey) && think <= 0) { boardKey = key; job = careful ? weigh() : whim(); think = careful ? 2.5 + 2 * rnd() : 4 + 6 * rnd(); }
    if (job && job.price <= s.money) return beside(plots.get(job.id));
    // A leader is out and the pot is ready, or nearly: he walks with it, so that he is there when it stumbles.
    if (careful && boss && s.hero.honeyCd < 3) return { x: boss.x, z: boss.z, r: 3.5, key: 'boss' + boss.id };
    if (block && rest <= 0) { const spot = meet(); if (spot) return spot; }
    return heap() ?? (front ? standBy(front) : null);
  }
  function tick(dt) {
    if (gen !== s.gen) { gen = s.gen; job = goal = act = anchor = dodge = null; path = []; wait = replan = think = 0; }
    if (['lost', 'victory'].includes(s.phase)) { sim.setMove(0, 0); return; }
    if (['perk', 'chapterIntro', 'chapterClear'].includes(s.phase)) {
      sim.setMove(0, 0);
      if (s.phase === 'perk') pickCard(); else if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' }); else if (!s.run.waitFor) sim.cmd({ type: 'nextChapter' });
      wait = 0; return;
    }
    // kind 'off': hands off. Takes whatever card comes and starts the next stage; never walks, builds or uses a skill.
    if (kind === 'off') return;
    wait -= dt; think -= dt; replan -= dt;
    // At the site: press the button (a person is already looking at it), so a walk is not wasted on the next glance.
    if (job && job.price <= s.money && jobHolds() && s.hero.padPlotId === job.id && !act) act = { in: careful ? 0.25 + 0.3 * rnd() : 0.5 + rnd(), press: true };
    if (wait <= 0 && !act) { act = { in: careful ? 0.25 + 0.35 * rnd() : 0.6 + 0.8 * rnd(), goal: look() }; wait = careful ? 0.5 + 0.6 * rnd() : 1.5 + 2.5 * rnd(); }
    if (act && (act.in -= dt) <= 0) {
      if (act.press) { if (job && jobHolds()) buy(); } else { const next = act.goal; if (next?.key !== goal?.key || !goal || far(goal, next) > 1) replan = 0; goal = next; }
      act = null;
    }
    if (block && blockTick(dt)) return;
    if (wild !== 'none' && s.wild && wildTick(dt)) return;
    const h = s.hero;
    if (!goal || far(h, goal) <= goal.r) { sim.setMove(0, 0); stuck = 0; return; }
    if (!anchor || far(h, anchor) > 0.35) { anchor = { x: h.x, z: h.z }; stuck = 0; } else stuck += dt;
    if (stuck > 0.8) { const a = rnd() * Math.PI * 2; dodge = { x: Math.cos(a), z: Math.sin(a) }; dodgeT = 0.35; stuck = replan = 0; }
    if (dodge) { sim.setMove(dodge.x, dodge.z); if ((dodgeT -= dt) <= 0) dodge = null; return; }
    if (replan <= 0) { path = nav.route(h, goal); replan = 0.6; }
    while (path.length && far(h, path[0]) < 0.22) path.shift();
    const p = path[0] ?? (goal.direct && far(h, goal) < 1.2 ? goal : null);
    if (!p) { sim.setMove(0, 0); return; }
    const d = Math.max(HERO.speed * dt, far(h, p));
    sim.setMove((p.x - h.x) / d, (p.z - h.z) / d);
  }
  return { tick };
}
