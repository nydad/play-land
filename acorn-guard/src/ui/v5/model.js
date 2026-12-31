// 5.0.0 what the screens read from the sim, in one place (docs/V5.md §4). Pure: no DOM. A field that is missing reads as "nothing to show", so the
// screens never throw on a sim that is a step behind them.
import { FORMS, nameOfFamily, resonances } from './recipes.js';
import { ENEMIES } from '../../data/enemies.js';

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
// A forecast wave as rows by road: [{road, items: [{enemy, count, boss, elite}]}]. `rows` is s.wave.preview's shape: pathId, enemies, counts by species.
export function forecastRows(rows) {
  return (rows ?? []).map(r => {
    const counts = r.counts ?? {}, ids = r.enemies?.length ? r.enemies : Object.keys(counts);
    const items = ids.map(x => typeof x === 'string' ? { enemy: x, count: counts[x] ?? null } : { enemy: x.enemy ?? x.id, count: x.count ?? null, elite: !!x.elite })
      .map(x => ({ ...x, boss: !!ENEMIES[x.enemy]?.boss }));
    // The leader first, then the largest crowd: a narrow phone cuts the tail.
    items.sort((a, b) => Number(b.boss) - Number(a.boss) || (b.count ?? 0) - (a.count ?? 0));
    return { road: r.pathId ?? r.path, items };
  });
}
// The next two waves. The first is s.wave.preview; the second s.wave.preview2 (or `after`).
export const nextWaves = s => [forecastRows(s.wave?.preview), forecastRows(s.wave?.preview2 ?? s.wave?.after)];
export const roadsOf = s => s.openPaths ?? [];
// The build sheet's nine rows, each with the finales its linked neighbours would make resonate.
export function buildRows(s, sim, plotId) {
  return (sim.buildOptions(plotId) ?? []).map(o => {
    const here = (o.linksHere ?? linkedPlots(s, sim, plotId).map(id => { const t = towerAt(s, id); return t && { plotId: id, towerId: t.id, family: t.type, form: t.form, level: t.level }; }))
      .filter(l => l && l.family);
    const seen = new Set(), reso = [];
    for (const l of here) for (const r of resonances(o.family, l.family, null, l.form ?? towerAt(s, l.plotId)?.form ?? null)) if (!seen.has(r.form)) { seen.add(r.form); reso.push(r); }
    return { family: o.family, name: nameOfFamily(o.family), cost: o.cost, first: !!o.firstDiscount, affordable: s.money >= o.cost, short: Math.max(0, Math.ceil(o.cost - s.money)),
      locked: !!o.locked, job: o.job ?? o.role ?? '', beats: o.beats ?? [], loses: o.loses ?? [], links: here, reso };
  });
}
const num = v => Number.isFinite(v) ? v : null;
// [label, before, after, more-is-better, unit]: the three numbers of a card. A pair that does not change is dropped.
export function statRows(e) {
  const b = e.before ?? {}, a = e.after ?? {};
  const rows = [['피해', num(b.dps), num(a.dps), '/초'], ['사거리', num(b.range), num(a.range), 'm'], ['빠르기', num(b.rate), num(a.rate), '/초']];
  return rows.filter(([, x, y]) => x != null || y != null).map(([name, from, to, unit]) => ({ name, unit, from: fine(from), to: fine(to), dir: from == null || to == null || Math.abs(to - from) < 1e-3 ? 0 : to > from ? 1 : -1 }));
}
export function fine(v) { return v == null ? '-' : v >= 100 ? String(Math.round(v)) : v >= 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100); }
// An evolution offer with what the recipe table knows added (partner, resonance words), and why it cannot be bought.
export function evolveRows(info, money) {
  return (info?.evolve ?? []).map(e => {
    const f = FORMS[e.id], partner = e.partner ?? f?.partner ?? null;
    const reason = e.ok ? null : e.reason ?? (money < e.cost ? 'money' : 'badArg');
    return { id: e.id, name: e.name ?? f?.name ?? e.id, stage: f?.stage ?? (info.level ?? 1) + 1, desc: e.desc ?? '', job: e.job ?? '', beats: e.beats ?? [], loses: e.loses ?? [], cost: e.cost,
      ok: !!e.ok, reason, short: Math.max(0, Math.ceil(e.cost - money)), partner, partnerReady: !!e.partnerReady, resoText: e.resoText || f?.reso || '', stats: statRows(e) };
  });
}
export const finaleCount = s => s.towers.filter(t => t.level === 3).length;
// Changes when a spend went through: the plot's tower, its stage and its form.
export const siteKey = (s, plotId) => { const t = towerAt(s, plotId); return t ? t.id + ':' + t.level + ':' + (t.form ?? '') : 'empty'; };
