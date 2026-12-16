// 3.8.0 봄숲: validate-data's --xp-pins line (M2-build §3.c.1, track (c)). The hero's evolution prices read every 2부 stage's rows, stand-ins
// included, so a later act would reprice a 3.8.0 hero. The first prices are pinned (spring/tuning.js XP_PINS) through the highest level a 3.8.0
// save can hold plus one: the level every act-1 body's XP gives (authored rows and transform children, each wave at the largest body count any of
// its mods can give; toads, visitors, champions and adaptation are off in act 1). No bot: the bound is read from the data alone.
//   node tools/validate-data.mjs --xp-pins            prints the bound, the prices and the pins
//   node tools/validate-data.mjs --xp-pins --write    writes the pins (once act 1's windows pass: M2-build §6 item 3)
import { readFileSync, writeFileSync } from 'node:fs';
import { CAMPAIGNS, strengthAt } from '../src/data/campaigns.js';
import { ENEMIES, TRANSFORMS } from '../src/data/enemies.js';
import { WAVE } from '../src/data/constants.js';
import { XP_PINS } from '../src/data/spring/tuning.js';
import { groupCount } from '../src/sim/waves.js';
import { xpNext } from '../src/sim/perks.js';

const RULES = CAMPAIGNS.spring;
// A pricing context for stage st (sim/perks.js reads c.data; waves.js groupCount reads the stage's countMul). `pinned` false prices as if no pin
// were written: the prices the pins are cut from.
function ctx(st = 1, pinned = true) {
  const data = pinned ? RULES.data : { ...RULES.data, TUNING: { ...RULES.data.TUNING, xpPins: undefined } };
  return { data, rules: RULES, s: { mode: 'story', chapter: st, difficulty: 'normal', run: { campaign: 'spring' } }, paths: new Map() };
}
const xpOf = (c, g, mod, st, lane) => {
  const e = ENEMIES[g.enemy], into = TRANSFORMS[g.enemy];
  return groupCount(c, g, mod, st, lane) * (e.xp + (into ? e.ability.children * ENEMIES[into].xp : 0));
};
// The mods a story wave can roll (sim/waves.js rollModifier): none on stage 1, a crunch or a leader's wave; from stage 2 the early pool, from
// strength WAVE.surgeFrom the late one with the surge (on any of its ground lanes: the lane is the seed's).
function mods(st, wave) {
  if (st < 2 || wave.crunch || wave.groups.some(g => ENEMIES[g.enemy].boss)) return [[null]];
  const late = strengthAt(RULES, st) >= WAVE.surgeFrom, pool = late ? WAVE.lateMods : WAVE.mods;
  const lanes = [...new Set(wave.groups.map(g => g.path))];
  return [[null], ...pool.flatMap(mod => mod === 'surge' ? lanes.map(lane => [mod, lane]) : [[mod]])];
}
// 3.9.0: the stages a 3.8.0 save can have played (its build's CAMPAIGNS.spring.built): the pins' bound stays act 1's as later acts are built.
export const PIN_STAGES = 4;
// The most XP each of those stages' waves can give: [{st, authored, most}].
export function reachableXp() {
  return Array.from({ length: PIN_STAGES }, (_, i) => {
    const st = i + 1, c = ctx(st);
    let authored = 0, most = 0;
    for (const wave of RULES.data.WAVES[i]) {
      const xp = ([mod, lane]) => wave.groups.reduce((n, g) => n + xpOf(c, g, mod, st, lane), 0);
      authored += xp([null]);
      most += Math.max(...mods(st, wave).map(xp));
    }
    return { st, authored, most };
  });
}
// The level `xp` buys from level 1 at the unpinned prices: [level, xp left].
function levelOf(xp, c = ctx(1, false)) {
  let level = 1;
  while (xp >= xpNext(c, level)) xp -= xpNext(c, level++);
  return [level, xp];
}
// n: the highest level a 3.8.0 save can hold, plus one; the pins are the first n unpinned prices.
export function pinTable() {
  const stages = reachableXp(), most = stages.reduce((n, r) => n + r.most, 0), [top] = levelOf(most), n = top + 1, c = ctx(1, false);
  let sum = 0;
  return { stages: stages.map(r => ({ ...r, cum: (sum += r.most), level: levelOf(sum)[0] })), most, top, n,
    prices: Array.from({ length: n }, (_, i) => xpNext(c, i + 1)), pins: [...XP_PINS] };
}
// The check (validate-data's PASS line). No pins yet is not a failure until they are written (M2-build §6 item 3); once written they cover n and
// equal 3.8.0's prices. From 3.9.0 the rows they were cut from change and the pins stay as written (tests/spring-act1-freeze.test.mjs hashes them):
// M3 replaces the equality with that hash.
// 3.9.0: acts 2-3 replace the stand-ins, so the unpinned prices move (they read every stage's XP) and the pins stay 3.8.0's: the check holds them
// to 3.8.0's prices as shipped (PINS_380) and to covering n; `--write` is for a new campaign's first pins only.
export const PINS_380 = Object.freeze([425, 493, 572, 663, 3232, 3749, 4349, 5045, 5852, 5679, 6588, 7642, 8864]);
export function checkXpPins(t = pinTable(), shipped = PINS_380) {
  if (!t.pins.length) return [];
  const errors = [];
  if (t.pins.length < t.n) errors.push('spring xpPins: ' + t.pins.length + ' pins, a 3.8.0 save can reach Lv' + t.top + ' (needs ' + t.n + '; rerun --xp-pins --write)');
  const off = t.pins.findIndex((p, i) => p !== shipped[i]);
  if (off >= 0) errors.push('spring xpPins: Lv' + (off + 1) + '→' + (off + 2) + ' pinned ' + t.pins[off] + ', 3.8.0 shipped ' + shipped[off] + ' (the pins never move)');
  return errors;
}
export function reportXpPins(t = pinTable()) {
  for (const r of t.stages) console.log('spring stage %d: authored XP %d, at most %d (cum %d, Lv%d)', r.st, r.authored, r.most, r.cum, r.level);
  console.log('a 3.8.0 save holds at most Lv%d: n = %d pins (L1→L2 to L%d→L%d)', t.top, t.n, t.n, t.n + 1);
  console.log('prices: ' + t.prices.join(' '));
  console.log('pins:   ' + (t.pins.join(' ') || '(none written yet: --xp-pins --write after gates 5-6)'));
  const errors = checkXpPins(t);
  for (const e of errors) console.log('FAIL ' + e);
  if (t.pins.length && !errors.length) console.log('PASS the pins cover n and equal 3.8.0\'s');
}
export function writeXpPins(t = pinTable()) {
  const file = new URL('../src/data/spring/tuning.js', import.meta.url), src = readFileSync(file, 'utf8');
  const from = 'export const XP_PINS = Object.freeze([', a = src.indexOf(from), b = src.indexOf(']);\n', a);
  if (a < 0 || b < 0) throw Error('spring/tuning.js: block ' + from + ' not found');
  writeFileSync(file, src.slice(0, a) + from + t.prices.join(', ') + src.slice(b));
}
