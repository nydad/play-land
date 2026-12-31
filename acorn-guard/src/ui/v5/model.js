// 5.0.0 what the screens read from the sim, in one place (docs/V5.md §4). Pure: no DOM. A field that is missing reads as "nothing to show", so the
// screens never throw on a sim that is a step behind them.
import { V5_STAGES } from '../../data/v5/stages.js';
import { V5_RULES } from '../../data/v5/tuning.js';
import { FORMS, nameOfFamily, resonances } from './recipes.js';
import { NIGHT, TRAITS } from './text.js';
import { V5_MOONS } from '../../data/v5/vary.js';
import { ENEMIES, flies } from '../../data/enemies.js';
import { V5_TOWERS } from '../../data/v5/towers.js';

export const stageOf = s => s?.stage5 ?? s?.run?.stage5 ?? 1;
export const barnPct = s => { const b = s.barn; return b.maxHp > 0 ? Math.max(0, Math.min(1, b.hp / b.maxHp)) : 0; };
// A barn that still stands never reads 0.
export const barnShown = s => { const hp = s.barn.hp; return hp >= 1 ? Math.floor(hp + 1e-9) : hp > 0 ? 1 : 0; };
export const plotOf = (s, id) => id == null ? null : s.plots.find(p => p.id === id) ?? null;
export const towerAt = (s, plotId) => { const p = plotOf(s, plotId); return p?.towerId != null ? s.towers.find(t => t.id === p.towerId) ?? null : null; };
// The plots linked to one plot: pairs [a,b] or {a,b}.
export function linkedPlots(s, sim, plotId) {
  const links = s.links ?? sim?.map?.links ?? [], out = [];
  for (const l of links) {
    const a = l.a ?? l[0], b = l.b ?? l[1];
    if (a === plotId) out.push(b); else if (b === plotId) out.push(a);
  }
  return out;
}
// A forecast wave as rows by road: [{road, risk, items: [{enemy, count, boss, crown}]}]. `rows` is s.wave.preview's shape: pathId, enemies (ids, or
// {enemy, count, crown}), counts by species, crowns by species, risk (a row a risk card brought).
export function forecastRows(rows) {
  return (rows ?? []).map(r => {
    const counts = r.counts ?? {}, crowns = r.crowns ?? {}, ids = r.enemies?.length ? r.enemies : Object.keys(counts), items = [];
    for (const x of ids) {
      const enemy = typeof x === 'string' ? x : x.enemy ?? x.id, count = typeof x === 'string' ? counts[x] ?? null : x.count ?? null, crown = typeof x === 'object' && !!(x.crown ?? x.elite), some = crown ? 0 : crowns[enemy] ?? 0;
      if (some) items.push({ enemy, count: some, crown: true });
      if (!some || count == null || count > some) items.push({ enemy, count: some && count != null ? count - some : count, crown });
    }
    for (const i of items) i.boss = !!ENEMIES[i.enemy]?.boss;
    // The leader first, then the crowns, then the largest crowd: a narrow phone cuts the tail.
    items.sort((a, b) => Number(b.boss) - Number(a.boss) || Number(b.crown) - Number(a.crown) || (b.count ?? 0) - (a.count ?? 0));
    return { road: r.pathId ?? r.path, risk: !!r.risk, items };
  });
}
// A sim that does not mark its crowns yet: the first board's wave table does.
function withCrowns(s, rows, index) {
  if (!rows?.length || s.vary || s.night || rows.some(r => r.crowns)) return rows;
  const groups = V5_STAGES[stageOf(s) - 1]?.data.WAVES[0][index - 1]?.groups.filter(g => g.elite) ?? [];
  return groups.length ? rows.map(r => { const crowns = {}; for (const g of groups) if (g.path === (r.pathId ?? r.path)) crowns[g.enemy] = (crowns[g.enemy] ?? 0) + g.count; return { ...r, crowns }; }) : rows;
}
// The next two waves. The first is s.wave.preview; the second s.wave.preview2 (or `after`).
export const nextWaves = s => [forecastRows(withCrowns(s, s.wave?.preview, s.wave?.next)), forecastRows(withCrowns(s, s.wave?.preview2 ?? s.wave?.after, (s.wave?.next ?? 0) + 1))];
// A risk that was taken and comes later than the two waves in the forecast: its warning stays up (A5).
export const riskLater = s => (s.riskDue ?? []).filter(r => s.wave?.next != null && r.wave > s.wave.next + 1).map(r => ({ wave: r.wave, items: (r.enemies ?? []).map(x => ({ enemy: x.enemy, count: x.count, road: x.path })) }));
export const roadsOf = s => s.openPaths ?? [];
// The build sheet's nine rows, each with the finales its linked neighbours would make resonate.
export function buildRows(s, sim, plotId) {
  return (sim.buildOptions(plotId) ?? []).map(o => {
    const here = (o.linksHere ?? linkedPlots(s, sim, plotId).map(id => { const t = towerAt(s, id); return t && { plotId: id, towerId: t.id, family: t.type, form: t.form, level: t.level }; }))
      .filter(l => l && l.family);
    const seen = new Set(), reso = [];
    for (const l of here) for (const r of resonances(o.family, l.family, null, l.form ?? towerAt(s, l.plotId)?.form ?? null)) if (!seen.has(r.form)) { seen.add(r.form); reso.push(r); }
    return { family: o.family, name: nameOfFamily(o.family), cost: o.cost, first: !!o.firstDiscount, affordable: s.money >= o.cost, short: Math.max(0, Math.ceil(o.cost - s.money)),
      locked: !!o.locked, favoured: TRAITS[plotOf(s, plotId)?.trait]?.families.includes(o.family) ?? false, job: o.job ?? o.role ?? '', beats: o.beats ?? [], loses: o.loses ?? [], links: here, reso };
  });
}
const num = v => Number.isFinite(v) ? v : null;
// What the next wave is made of, in the words the towers' beats use (data/v5/towers.js): the build sheet lights the families that answer it.
export function threatsNext(s) {
  const out = new Set();
  // (A first wave of plain mice asks for nothing: then the one after it counts.)
  for (const wave of nextWaves(s)) { if (out.size) break; for (const row of wave) for (const { enemy, boss, crown } of row.items) {
    const t = ENEMIES[enemy]?.traits ?? [];
    for (const w of ['swarm', 'armored', 'hidden']) if (t.includes(w)) out.add(w);
    if (!boss && t.includes('fast')) out.add('fast'); if (flies(enemy)) out.add('flying'); if (boss || crown) out.add('tank');
  } }
  return out;
}
// The two numbers of a card. Damage is always a second's worth, so a slow heavy shot is never read as damage times pace; a tower that only slows or
// marks shows its pace instead of the little it hurts.
export function statRows(e, support = false) {
  const b = e.before ?? {}, a = e.after ?? {};
  const rows = [support ? ['빠르기', num(b.rate), num(a.rate), '/초'] : ['초당 피해', num(b.dps), num(a.dps), ''], ['사거리', num(b.range), num(a.range), 'm']];
  return rows.filter(([, x, y]) => x != null || y != null).map(([name, from, to, unit]) => ({ name, unit, from: fine(from), to: fine(to), dir: from == null || to == null || Math.abs(to - from) < 1e-3 ? 0 : to > from ? 1 : -1 }));
}
export function fine(v) { return v == null ? '-' : v >= 100 ? String(Math.round(v)) : v >= 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100); }
// An evolution offer with what the recipe table knows added (partner, resonance words), and why it cannot be bought.
export function evolveRows(info, money) {
  return (info?.evolve ?? []).map(e => {
    const f = FORMS[e.id], partner = e.partner ?? f?.partner ?? null;
    const reason = e.ok ? null : e.reason ?? (money < e.cost ? 'money' : 'badArg');
    return { id: e.id, name: e.name ?? f?.name ?? e.id, stage: f?.stage ?? (info.level ?? 1) + 1, desc: e.desc ?? '', job: e.job ?? '', beats: e.beats ?? [], loses: e.loses ?? [], cost: e.cost,
      ok: !!e.ok, reason, short: Math.max(0, Math.ceil(e.cost - money)), partner, partnerReady: !!e.partnerReady, resoText: e.resoText || f?.reso || '', stats: statRows(e, !!V5_TOWERS[f?.family]?.support) };
  });
}
// The living links of a finale and what they give (A1). `power` is towerInfo().power; before the sim has it there is nothing to say.
const POWER_STEP = Math.round(100 * V5_RULES.linePower), POWER_MAX = V5_RULES.lineMax;
export function powerOf(s, sim, t, info, form = null) {
  if (info?.power && t.level === 3) return { lines: info.power.lines ?? t.lines ?? 0, pct: info.power.pct ?? 0, asleep: !!t.asleep, text: info.power.text ?? '' };
  if (!form || t.lines === undefined && !info?.power) return null;
  const lines = Math.min(POWER_MAX, linkedPlots(s, sim, t.plotId).map(id => towerAt(s, id)).filter(o => o && o.type !== t.type && o.level >= 2).length);
  return { lines, pct: lines * POWER_STEP, asleep: lines === 0, text: '' };
}
// 5.2.0 how much less the big ones feel this family for the wave that runs (s.grow.wary), in percent; 0 when they do not mind it.
export const waryOf = (s, family) => Math.round(100 * (s.grow?.wary?.find(o => o.family === family)?.cut ?? 0));
export const finaleCount = s => s.towers.filter(t => t.level === 3).length;
// Changes when a spend went through: the plot's tower, its stage and its form.
export const siteKey = (s, plotId) => { const t = towerAt(s, plotId); return t ? t.id + ':' + t.level + ':' + (t.form ?? '') + (t.brace ? ':' + t.brace : '') : 'empty'; };
// 5.1.0 the next step of a finished tower: { step (0-2, what it is about to get), cost, ok, short }, or null below a finale; full once all three stand.
export function braceRow(info, money) { const b = info?.brace; return !b ? null : b.reason === 'max' || b.cost == null ? { step: b.step ?? 3, full: true } : { step: b.step, cost: b.cost, ok: !!b.ok, reason: b.reason, short: Math.max(0, Math.ceil(b.cost - money)), full: false }; }
// 5.2.0 the waves wholly held so far: what a run is paid for when it ends or is left (growth.js finish). Behind a won stage the climb counts its own.
export function heldWaves(s) {
  if (s.grow?.climb) return s.grow.climb.best;
  if (s.phase === 'chapterClear') return s.wave.total ?? 7;
  const on = s.wave.running ?? [], last = s.wave.latest ?? (s.wave.latestIndex ?? -1) + 1;
  return Math.max(0, on.length ? Math.min(...on.map(r => r.globalIndex)) - 1 : last);
}
// What a night takes away, line by line: the stage's own habit first, then what each further moon adds.
export const moonRules = (stage, step) => step > 0 ? [NIGHT[stage - 1], ...V5_MOONS.slice(1, step).map(m => m.text)] : [];
export const moonOf = s => s?.moon ?? (s?.night ? 1 : 0);
