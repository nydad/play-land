// 3.8.0 봄숲 1막 · 눈 녹는 개울: validate-data's act-1 lines (M2-build §3.a.1 and §3.7 item 7, track (a)). validate-data folds checkAct1() into its
// PASS line and runs `--bars [--write]`. Pure: it reads the data layer and prices leaders through the sim's own enemyHp.
//   --bars: act 1's leaders. Their first values come from 1부 at roadFactor 1 (the median head): stage 1 1부 stage 1's finale one to one; stages 2-3
//     the strength stage's finale plus BARS_SHARE.visit of its dropped 1부 visits (in the new leader's health); stage 4 SEQUEL F6's BARS_SHARE.f6 ×
//     the strength stage's finale. --write rewrites ACT1_LEADERS.bossHpMul in src/data/spring/tuning.js. The check: each written bossHpMul inside
//     gate 5's tuning band around its first value (BARS_BAND), each finale's pace its strength stage's first finale's (the 수달 대장 in 0.5-0.7).
//   the leader curve: each stage's leader health at the median head (the finale plus the visit's health to its break) never below 0.75 × the
//     previous stage's, and stage 4 ÷ stage 3 at most 8 (D2).
//   the composition: stages 2-4 inside act1.js BANDS (1부 species, the otter by health and by bodies, the guests).
//   the codex: the 친구 도감 rows of the otter and the 수달 대장 (name, description, counter line, introduction, counter towers, icon, trait labels,
//     the leader rule), each '·' part at most 16 syllables.
import { readFileSync, writeFileSync } from 'node:fs';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS } from '../src/data/towers.js';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { BARS } from '../src/data/bars.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { ENEMY_INTRO, ENEMY_COUNTERS, BOSS_GIMMICK, OTTER_TEXT } from '../src/data/text.js';
import { icon } from '../src/ui/icons.js';
import { ACT_MEDIAN } from '../src/data/spring/layout.js';
import { SPRING_STRENGTH } from '../src/data/spring/standin.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_TUNING, ACT1_LEADERS } from '../src/data/spring/tuning.js';
import { composition, bandErrors } from '../src/data/spring/acts/act1.js';
import { enemyHp } from '../src/sim/enemies.js';

const STAGES = [1, 2, 3, 4];
const isLeader = id => !!ENEMIES[id]?.boss;
const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;
// The shares of 1부's leaders a stage's first value takes (M2-build §3.a.1: D2's 0.3 of the dropped visit; SEQUEL F6's 0.6 of the two leaders).
export const BARS_SHARE = Object.freeze({ visit: 0.3, f6: 0.6, f6Stage: 4 });
// Gate 5's leader band (M2-build §5 gate 5, step 1): bossHpMul within ±share of its first value; the 수달 대장's pace inside `pace`.
export const BARS_BAND = Object.freeze({ hp: Object.freeze([0.15, 0.4, 0.4, 0.25]), pace: Object.freeze([0.5, 0.7]) });
// The leader curve (D2): never below `floor` × the previous stage; stage 4 at most `top` × stage 3.
export const CURVE = Object.freeze({ floor: 0.75, top: 8 });

// ---- Pricing contexts: 1부 at roadFactor 1 (each road the median of its own), 2부 at median heads (every slot's road its act median). ----
const firstIndex = (waves, stage) => 1 + waves.slice(0, stage - 1).reduce((n, w) => n + w.length, 0);
function winterCtx(k) {
  return { s: { mode: 'story', chapter: k, difficulty: 'normal' }, paths: new Map(MAP.paths.map(p => [p.id, p])),
    data: { TUNING: { ...TUNING, roadFactor: undefined }, WAVES } };
}
const MEDIAN_PATHS = new Map(Object.entries(ACT_MEDIAN[1]).map(([id, length]) => [id, { id, length }]));
function springCtx(st) {
  return { s: { mode: 'story', chapter: st, difficulty: 'normal', run: { campaign: 'spring' } }, rules: CAMPAIGNS.spring, paths: MEDIAN_PATHS,
    data: { TUNING: SPRING_TUNING, WAVES: SPRING_WAVES, CHAPTERS: SPRING_CHAPTERS } };
}
// Every leader group of a stage's waves, with its wave's global index: {enemy, path, index, finale}.
function leaders(waves, stage) {
  const first = firstIndex(waves, stage), list = waves[stage - 1];
  return list.flatMap((w, j) => w.groups.filter(g => isLeader(g.enemy)).map(g => ({ enemy: g.enemy, path: g.path, index: first + j, finale: j === list.length - 1 })));
}
const health = (c, g) => enemyHp(c, g.enemy, g.path, g.index);

// ---- --bars ----
// 1부's leaders of strength stage k at roadFactor 1: the finale's sum and the visits' sum.
export function winterLeaders(k) {
  const c = winterCtx(k), list = leaders(WAVES, k), sum = f => list.filter(f).reduce((n, g) => n + health(c, g), 0);
  return { finale: sum(g => g.finale), visits: sum(g => !g.finale), names: list.map(g => g.enemy + (g.finale ? '' : ' (visit)')) };
}
// The first value of a stage's bossHpMul: the target health over its finale species' base health.
export function solveBars() {
  return STAGES.map(st => {
    const k = SPRING_STRENGTH[st - 1], w = winterLeaders(k), boss = SPRING_CHAPTERS[st - 1].boss;
    const target = st === BARS_SHARE.f6Stage ? BARS_SHARE.f6 * w.finale : w.finale + BARS_SHARE.visit * w.visits;
    return { st, k, boss, target, solved: round(target / ENEMIES[boss].hp), written: ACT1_LEADERS.bossHpMul[st - 1], winter: w };
  });
}
// Act 1's leader health at the median head per stage: the finale's and the visit's health to its break (its story bar's first line).
export function leaderCurve() {
  return STAGES.map(st => {
    const c = springCtx(st), list = leaders(SPRING_WAVES, st), finale = list.filter(g => g.finale).reduce((n, g) => n + health(c, g), 0);
    const visit = list.filter(g => !g.finale).reduce((n, g) => n + health(c, g) * (1 - (BARS[g.enemy]?.story?.visitLines?.[0] ?? 0)), 0);
    return { st, finale, visit, total: finale + visit };
  });
}
export function checkBars() {
  const errors = [];
  for (const r of solveBars()) {
    const band = BARS_BAND.hp[r.st - 1];
    if (Math.abs(r.written / r.solved - 1) > band + 1e-9) errors.push('spring bars stage ' + r.st + ': bossHpMul ' + r.written + ' outside ±' + band * 100 + '% of ' + r.solved +
      ' (rerun --bars --write, then tune inside the band)');
  }
  // Each finale's pace: stages 1-3 copy their strength stage's first finale's; the 수달 대장's lies in the band.
  for (const st of STAGES) {
    const boss = SPRING_CHAPTERS[st - 1].boss, pace = SPRING_TUNING.finaleBossSpeed[st]?.[boss];
    if (st === BARS_SHARE.f6Stage) {
      if (!(pace >= BARS_BAND.pace[0] && pace <= BARS_BAND.pace[1])) errors.push('spring bars stage ' + st + ': ' + boss + ' pace ' + pace + ' outside ' + BARS_BAND.pace.join('-'));
    } else {
      const k = SPRING_STRENGTH[st - 1], first = leaders(WAVES, k).find(g => g.finale)?.enemy, copy = TUNING.finaleBossSpeed[k]?.[first] ?? 1;
      if (pace !== copy) errors.push('spring bars stage ' + st + ': ' + boss + ' pace ' + pace + ', not 1부 stage ' + k + '\'s ' + copy);
    }
  }
  if (!BARS.otterking?.story?.visitLines?.length) errors.push('spring bars: the 수달 대장 has no story visit line');
  const curve = leaderCurve();
  curve.forEach((r, i) => {
    if (i && r.total < CURVE.floor * curve[i - 1].total) errors.push('spring leader curve stage ' + r.st + ': ' + Math.round(r.total) + ' < ' + CURVE.floor + ' × ' + Math.round(curve[i - 1].total));
  });
  if (curve[3].total > CURVE.top * curve[2].total) errors.push('spring leader curve: stage 4 ' + Math.round(curve[3].total) + ' > ' + CURVE.top + ' × stage 3 ' + Math.round(curve[2].total));
  return errors;
}
export function writeBars() {
  const file = new URL('../src/data/spring/tuning.js', import.meta.url), src = readFileSync(file, 'utf8');
  const from = 'export const ACT1_LEADERS = Object.freeze({ bossHpMul: Object.freeze([', a = src.indexOf(from), b = src.indexOf(']),', a);
  if (a < 0 || b < 0) throw Error('tuning.js: ACT1_LEADERS.bossHpMul not found');
  writeFileSync(file, src.slice(0, a + from.length) + solveBars().map(r => r.solved).join(', ') + src.slice(b));
}

// ---- the composition ----
export function checkComposition() {
  return [2, 3, 4].flatMap(st => bandErrors(st, SPRING_WAVES[st - 1]).map(e => 'spring composition stage ' + st + ': ' + e));
}

// ---- the codex ----
// Syllables of a '·' part (Hangul syllables, Latin letters and digits count one each).
const syllables = part => (part.match(/[가-힣A-Za-z0-9]/gu) ?? []).length;
const parts = s => s.split('·').map(p => p.trim());
const said = s => typeof s === 'string' && /[가-힣]/u.test(s);
// The trait labels the 도감 shows (ui/screens.js `traits`, read as text: the page needs a DOM).
const TRAIT_LABELS = (() => {
  const src = readFileSync(new URL('../src/ui/screens.js', import.meta.url), 'utf8'), m = src.match(/const traits=\{([\s\S]*?)\};/);
  return new Set(m ? [...m[1].matchAll(/(\w+):'/g)].map(x => x[1]) : []);
})();
export const CODEX = Object.freeze(['otter', 'otterking']);
export function checkCodex() {
  const errors = [], plain = icon('__none__');
  for (const id of CODEX) {
    const e = ENEMIES[id], note = what => errors.push('spring codex ' + id + ': ' + what);
    if (!e) { note('no row'); continue; }
    for (const [key, text] of [['name', e.name], ['desc', e.desc], ['counter', e.counter], ['introduction', ENEMY_INTRO[id]]]) {
      if (!said(text)) { note('no ' + key); continue; }
      for (const p of parts(text)) if (syllables(p) > 16) note(key + ' part "' + p + '" over 16 syllables');
    }
    if (said(ENEMY_INTRO[id]) && !ENEMY_INTRO[id].startsWith(e.name + ' · ')) note('the introduction does not open with its name');
    const towers = ENEMY_COUNTERS[id];
    if (!Array.isArray(towers) || !towers.length || !towers.every(f => TOWERS[f])) note('counter towers');
    if (icon(id) === plain) note('no icon of its own');
    for (const t of e.traits ?? []) if (!TRAIT_LABELS.has(t)) note('trait ' + t + ' has no 도감 label');
    if (e.boss && typeof BOSS_GIMMICK[id] !== 'function') note('no leader rule (BOSS_GIMMICK)');
  }
  for (const [key, text] of Object.entries(OTTER_TEXT)) {
    const line = typeof text === 'function' ? text(ENEMIES.otterking.name) : Array.isArray(text) ? text.join(' · ') : text;
    for (const p of parts(line)) if (syllables(p) > 16) errors.push('spring codex OTTER_TEXT.' + key + ': part "' + p + '" over 16 syllables');
  }
  const rule = BOSS_GIMMICK.otterking?.(ENEMIES.otterking.ability);
  if (rule) for (const p of parts(rule)) if (syllables(p) > 16) errors.push('spring codex leader rule part "' + p + '" over 16 syllables');
  return errors;
}

export function checkAct1() {
  return [...checkBars(), ...checkComposition(), ...checkCodex()];
}
// The report validate-data prints for --bars.
export function reportBars() {
  for (const r of solveBars()) {
    const w = r.winter;
    console.log('spring stage %d (strength %d) %s: 1부 finale %d + visits %d (%s) → %d, bossHpMul first value %s, written %s (band ±%d%%)', r.st, r.k, r.boss,
      Math.round(w.finale), Math.round(w.visits), w.names.join(', '), Math.round(r.target), r.solved, r.written, BARS_BAND.hp[r.st - 1] * 100);
  }
  const curve = leaderCurve();
  console.log('leader curve (median head, finale + the visit to its break): ' + curve.map(r => Math.round(r.total) + (r.visit ? ' (' + Math.round(r.finale) + ' + ' +
    Math.round(r.visit) + ')' : '')).join(' / ') + '; stage 4 ÷ 3 = ' + (curve[3].total / curve[2].total).toFixed(2));
  console.log('finale paces: ' + STAGES.map(st => st + ' ' + JSON.stringify(SPRING_TUNING.finaleBossSpeed[st])).join(', ') + '; the visit: returnBossHp ' +
    SPRING_TUNING.returnBossHp[ACT1_LEADERS.visit.stage - 1] + ', pace ' + SPRING_TUNING.returnBossSpeed[ACT1_LEADERS.visit.stage - 1]);
  for (const st of [2, 3, 4]) {
    const c = composition(st, SPRING_WAVES[st - 1]), pct = v => (v * 100).toFixed(1) + '%';
    console.log('composition stage %d: 1부 species %s, the otter %s (%s of bodies), guests %s', st, pct(c.keep), pct(c.friend), pct(c.friendBodies), pct(c.guests));
  }
}
