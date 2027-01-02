// 6.0.0 the result card that remembers, and the loss that hands over a plan (owner: FEEL; docs/V6.md section 12). ui/screens.js (CARDS's file) asks here in
// a new run only. Pure of the DOM but for the nodes it returns.
// The stage's moments are told to `moments` by ui/beats.js as they happen; the best sweep of every stage is kept on the device (never in a save).
import { ENEMIES } from '../data/enemies.js';
import { FEEL_TEXT } from '../data/text.js';
import { road } from './briefing.js';

const KEY = 'acorn-guard-moments6-v1';
const fresh = () => ({ stage: 0, sweep: 0, wave: 0, saved: 0, forms: [], blows: 0, roads: new Map(), shown: null });
export const moments = { now: fresh(), run: 0 };
export function newStage(stage) { moments.run = Math.max(moments.run, moments.now.sweep); moments.now = { ...fresh(), stage }; }
export function newRun() { moments.now = fresh(); moments.run = 0; }

const read = () => { try { return JSON.parse(globalThis.localStorage?.getItem(KEY)) ?? {}; } catch { return {}; } };
const write = all => { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(all)); } catch {} };
const stageKey = s => (s.run?.campaign === 'spring' ? 's' : 'w') + s.chapter;
const nameOf = id => ENEMIES[id]?.name ?? '대장';
// The stage's own numbers beside the device's best before it: read once a card (the card may be drawn again).
function memory(s, ctx) {
  const m = moments.now;
  if (m.shown && m.shown.detail === ctx.detail) return m.shown;
  const all = read(), key = stageKey(s), before = Number(all[key]?.sweep) || 0, sweep = ctx.final ? Math.max(moments.run, m.sweep) : m.sweep;
  if (m.sweep > before) write({ ...all, [key]: { sweep: m.sweep } });
  return m.shown = { detail: ctx.detail, before, sweep, record: before > 0 && m.sweep > before };
}

// The stage result's cells, [{ key, value, tag, note }] in the grid's order (time first). ctx: { final, detail (the chapterClear event), mvp }. Same card, no
// more cells than it was given: the plain count of kills makes room for the biggest sweep, and the busiest tower for the door saved or the two that met.
export function resultTiles(tiles, s, ctx) {
  const m = moments.now, seen = memory(s, ctx), out = tiles.map(t => ({ ...t }));
  if (seen.sweep >= 10) out[0] = { key: FEEL_TEXT.biggest, value: FEEL_TEXT.times(seen.sweep), tag: seen.record ? FEEL_TEXT.record : '' };
  const moment = m.saved ? FEEL_TEXT.saved(m.saved) : m.forms.length ? FEEL_TEXT.formed(m.forms.at(-1)) : m.blows ? FEEL_TEXT.blown(m.blows) : '';
  if (moment && out.length > 2) out[2] = { key: FEEL_TEXT.moment, value: moment };
  return out;
}
// One line under the cells: how little was missing of a leader that got in, then one small thing to beat next time: the form whose card waits for its stars first
// (ctx.goal: sim.formGoal), which is what the next stage's acorns are for.
export function resultLine(s, ctx) {
  const e = ctx.detail, seen = memory(s, ctx), leaks = e?.stats?.leaks ?? 0, form = ctx.goal;
  if (ctx.final) return '';
  if (e?.leader === 'walked') return FEEL_TEXT.left(nameOf(e.enemy), Math.max(1, Math.round(100 * e.left))) + '\n' + FEEL_TEXT.goals.leader(nameOf(e.enemy));
  if (form?.name) return FEEL_TEXT.goals.form(form);
  if (leaks > 0 && leaks <= 12) return FEEL_TEXT.goals.clean(leaks);
  if (leaks > 60) return FEEL_TEXT.goals.fewer(Math.floor(leaks * 0.6 / 10) * 10);
  if (form && form.made < form.of) return FEEL_TEXT.goals.forms(form);
  const best = Math.max(seen.before, seen.sweep);
  return best >= 10 ? FEEL_TEXT.goals.sweep(Math.ceil((best + 5) / 10) * 10) : '';
}
// The title of a clear: '' for the card's own ('스테이지 N 클리어!').
export const resultTitle = (s, ctx) => !ctx.final && ctx.detail?.leader === 'walked' ? FEEL_TEXT.close : '';
// How little was missing of the leader that walked in, under the word on the field; '' for any other clear.
export const closeLine = (s, ctx) => resultTitle(s, ctx) && FEEL_TEXT.left(nameOf(ctx.detail.enemy), Math.max(1, Math.round(100 * ctx.detail.left)));
// The loss sheet, under its rows: lines of text. leaks: the sheet's Map (species -> { count, bite, left, horde }).
// A road is worth pointing at when this many came down it.
export const LOST_LEAST = 5;
export function lossLines(leaks, s) {
  const worst = worstRoad();
  return worst && worst.n >= LOST_LEAST && s.mode === 'story' ? [FEEL_TEXT.lostRoad(road(worst.id).name, worst.n)] : [];
}
export function worstRoad() {
  let id = null, n = 0;
  for (const [key, count] of moments.now.roads) if (count > n) { id = key; n = count; }
  return id === null ? null : { id, n };
}
