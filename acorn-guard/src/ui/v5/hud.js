// The v5 HUD: one walnut strip on top (acorns, stage and wave, barn, pause), the next waves with the call button under it, the leaders' bars in their
// place while one is on the field, the hero's two skills at the lower right, and the hero himself at the lower left: his ring, his level and the 비법 he
// holds. The run of kills counts up at the right edge. What just happened is said by banner.js.
import { h, pic, press, label, visible, flag, won, rebuild } from './dom.js';
import { glyph, animalArt } from './glyphs.js';
import { GROW, HOLD, T, STAGES, MOVE, PHASE_MARKS, alone, enemyWord, is, roadWord } from './text.js';
import { formName, nameOfFamily } from './recipes.js';
import { V5_STAGES } from '../../data/v5/stages.js';
import { V5_GROW } from '../../data/v5/grow.js';
import { SECRETS } from '../../data/v5/secrets.js';
import { CLIMB_TWISTS } from '../../data/v5/climb.js';
import { emblem, heroRing, pips as ranks } from './draft.js';
import { roadColor } from '../../data/road-cues.js';
import { barnPct, barnShown, nextWaves, riskLater, roadsOf, stageOf } from './model.js';

const roadMark = id => { const n = h('i', 'v-road', roadWord(id)); n.style.setProperty('--road', roadColor(id) ?? '#b98d4b'); return n; };
// A run of kills shorter than this says nothing.
export const STREAK_FROM = 10;
export function face(id, count = null, cls = '') {
  const n = h('span', 'v-face ' + cls, pic(animalArt(id))), name = (cls === 'crown' ? '왕관 쓴 ' : '') + enemyWord(id);
  if (cls === 'crown') n.append(pic(glyph('crown'), 'v-crown'));
  n.title = name; n.setAttribute('role', 'img'); n.setAttribute('aria-label', name + (count ? ' ' + count : ''));
  if (count != null) n.append(h('b', '', String(count)));
  return n;
}
export function makeHud(root, { onPause, onCall, onHoney, onLog, onLook, best = () => 0 }) {
  const acorns = h('b'), stage = h('b', 'v-stage'), pips = h('span', 'v-pips'), wave = h('small'), barn = h('b'), barnFill = h('i');
  const wallet = h('div', 'v-acorns', pic(glyph('acorn')), acorns), house = h('div', 'v-barn', pic(glyph('barn')), h('span', 'v-barn-in', barn, h('span', 'v-bar', barnFill)));
  wallet.setAttribute('role', 'group'); wallet.setAttribute('aria-label', '도토리'); house.setAttribute('role', 'group'); house.setAttribute('aria-label', '곳간');
  const pause = press(h('button', 'v-pause', pic(glyph('pause'))), onPause); pause.setAttribute('aria-label', '멈춤'); pause.setAttribute('aria-keyshortcuts', 'P');
  const recordFill = h('i'), record = h('span', 'v-bar v-hold-bar', recordFill), mid = h('div', 'v-mid', stage, h('span', 'v-wave', wave, pips, record)); record.hidden = true;
  const top = h('header', 'v-top', wallet, mid, house, pause);
  const rows = h('div', 'v-ahead'), callSub = h('small'), callTitle = h('b', '', T.call), call = press(h('button', 'v-call', callTitle, callSub), onCall);
  call.setAttribute('aria-keyshortcuts', 'N');
  const twist = h('div', 'v-twist', pic(glyph('hold')), h('b')); twist.hidden = true;
  const next = h('div', 'v-next', h('div', 'v-next-left', twist, rows), call);
  // Up to two leaders side by side (stage 5): face, name, what is left, the marks where it changes, and one line for what it is about to do.
  const boss = h('div', 'v-bosses'); boss.hidden = true;
  const bars = [0, 1].map(() => {
    const art = h('span', 'v-boss-art'), name = h('b'), hp = h('small'), fill = h('i'), marks = h('span', 'v-marks'), goal = h('span', 'v-goal'), tell = h('span', 'v-tell'), n = h('div', 'v-boss', art, h('div', 'v-boss-in', h('span', 'v-boss-line', name, hp), h('span', 'v-bar', fill, marks, goal), tell));
    goal.hidden = true;
    boss.append(n); return { n, art, name, hp, fill, marks, goal, tell, id: null };
  });
  const skill = (id, name, key, fn) => {
    const secs = h('b'), n = press(h('button', 'v-skill v-skill-' + id, h('span', 'v-ring'), pic(glyph(id)), secs), fn);
    n.setAttribute('aria-keyshortcuts', key); n._name = name; n._secs = secs; return n;
  };
  const honey = skill('honey', T.honey, 'F', onHoney), log = skill('log', T.log, 'Space', onLog);
  const look = press(h('button', 'v-look', pic(glyph('map'))), onLook); look.setAttribute('aria-label', T.overview); look.setAttribute('aria-keyshortcuts', 'V');
  const skills = h('div', 'v-skills', look, honey, log);
  const ring = heroRing(), slots = h('span', 'v-slots'), growth = h('div', 'v-growth', ring.node, slots); growth.hidden = true; growth.setAttribute('role', 'group');
  const run = h('b'), runWord = h('small', '', GROW.streak), runPay = h('em'), runBar = h('i'), streak = h('div', 'v-streak', run, runWord, h('span', 'v-bar', runBar), runPay); streak.hidden = true; streak.setAttribute('aria-hidden', 'true');
  root.append(top, next, boss, skills, growth, streak);
  let payUntil = 0, runShown = 0;
  // 5.1.0 he grows: the ring fills to the next level, a 비법 sits in its slot with one or two pips.
  function growing(s) {
    const g = s.grow; visible(growth, !!g); if (!g) { visible(streak, false); return; }
    ring.set(s); flag(growth, 'full', g.xp >= 1);
    // Before the first 비법 there is only the ring; then what he holds and one faint place for the next.
    rebuild(slots, JSON.stringify([g.slots, g.held]), () => Array.from({ length: g.held.length ? Math.min(g.slots, g.held.length + 1) : 0 }, (_, i) => { const x = g.held[i], n = h('span', 'v-slot' + (x ? ' on' : '')); if (x) { n.dataset.secret = x.id; n.append(emblem(x.id, 'small'), ranks(x.rank)); } return n; }));
    const words = '대장 ' + GROW.level(s.hero.level) + (g.held.length ? '. ' + g.held.map(x => SECRETS[x.id]?.name).join(', ') : ''); if (growth._words !== words) { growth._words = words; growth.setAttribute('aria-label', words); }
    const n = g.streak?.n ?? 0, on = n >= STREAK_FROM; visible(streak, on || performance.now() < payUntil); if (!on) return;
    const step = V5_GROW.streak.at.filter(at => n >= at).length; if (streak.dataset.step !== String(step)) streak.dataset.step = step;
    if (n !== runShown) { runShown = n; label(run, String(n)); }
    const left = Math.round(100 * Math.min(1, (g.streak.left ?? 0) / V5_GROW.streak.time)); if (runBar._w !== left) { runBar._w = left; runBar.style.transform = 'scaleX(' + left / 100 + ')'; }
  }
  const again = (n, cls) => { if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
  const slotOf = id => slots.querySelector('[data-secret="' + id + '"]');
  let shown = NaN, honeyMax = 1;
  const tells = new Map(); // leader id -> { text, names, until, span, goal } (bossTell), on the sim's own clock: a slowed moment keeps its warning

  function skillState(n, charge, seconds, { wait = '', cue = false } = {}) {
    const pct = Math.round(100 * Math.max(0, Math.min(1, charge))), ready = pct >= 100;
    if (n._pct !== pct) { n._pct = pct; n.style.setProperty('--charge', pct + '%'); }
    label(n._secs, ready ? '' : seconds);
    flag(n, 'ready', ready); flag(n, 'idle', ready && !!wait); flag(n, 'cue', ready && cue);
    const words = n._name + ' · ' + (ready ? wait || '쓸 수 있다' : seconds);
    if (n._words !== words) { n._words = words; n.setAttribute('aria-label', words); n.setAttribute('aria-disabled', String(!ready || !!wait)); }
  }
  // While a wave runs only the next one is shown, and nothing of it under a leader's bar: six things on the screen at most (E11).
  function ahead(s, fighting, leader) {
    const [a, b] = nextWaves(s), later = riskLater(s), lanes = roadsOf(s).length > 1 || new Set([...a, ...b].map(r => r.road)).size > 1, short = fighting && s.wave.nextIn == null;
    const list = [[T.next, a, 0], ...(short ? [] : [[T.after, b, 1]]), ...(short ? [] : later.slice(0, 1).map(r => [r.wave + '웨이브', [{ road: r.items[0]?.road, risk: true, items: r.items }], 2]))];
    const key = JSON.stringify([s.wave.next, list, lanes, leader]), busy = Math.max(...list.map(([, w]) => w.reduce((n, r) => n + r.items.length, 0)), 0) > 5;
    rebuild(rows, key, () => leader ? [] : list.filter(([, w]) => w.length).map(([name, w, i]) => {
      const line = h('div', 'v-wave-row' + (i ? ' later' : '') + (busy && i === 1 ? ' tight' : '') + (w.some(r => r.risk) ? ' risky' : ''), h('small', '', name)), out = h('span', 'v-wave-list');
      for (const r of w) out.append(h('span', 'v-lane' + (r.risk ? ' risk' : ''), lanes && roadMark(r.road), ...r.items.slice(0, 4).map(x => face(x.enemy, x.count, x.boss ? 'boss' : x.crown ? 'crown' : ''))));
      line.append(out); return line;
    }));
    return !leader && a.length + b.length > 0;
  }
  function leaders(s) {
    const live = (s.bosses?.length ? s.bosses : s.enemies.filter(e => e.boss)).filter(e => e.hp > 0).slice(0, 2);
    visible(boss, live.length > 0); flag(boss, 'pair', live.length > 1);
    bars.forEach((b, i) => {
      const e = live[i]; visible(b.n, !!e); if (!e) { b.id = null; return; }
      if (b.id !== e.id) { b.id = e.id; b.art.innerHTML = animalArt(e.type); b.fill._w = null; const phases = PHASE_MARKS[e.type] ?? [], cracks = V5_GROW.boss.cracks.filter(x => !phases.includes(x)); b.marks.replaceChildren(...[...cracks, ...phases].map(x => { const m = h('i', cracks.includes(x) ? 'crack' : ''); m.style.left = x * 100 + '%'; m._at = x; return m; })); /* 5.1.0: he falls open at the brass ones */ }
      label(b.name, enemyWord(e.type));
      const hp = Math.max(0, Math.min(1, e.hp / e.maxHp)), p = Math.ceil(hp * 100);
      label(b.hp, p + '%'); if (b.fill._w !== p) { b.fill._w = p; b.fill.style.transform = 'scaleX(' + p / 100 + ')'; }
      for (const m of b.marks.children) flag(m, 'past', hp <= m._at);
      // (s.bosses is the bar's own short row: how long he lies open is on the animal.)
      const him = s.enemies.find(o => o.id === e.id) ?? e, openT = him.openT ?? 0, open = openT > 0, tell = tells.get(e.id), on = tell && tell.until > s.t;
      flag(b.n, 'open', open); flag(b.n, 'warn', !open && !!on);
      label(b.tell, open ? '지금 ×1.5 · ' + Math.ceil(openT) + '초' : on ? tell.text + (tell.names.length ? '. ' + is(live.length > 1 || tell.names.length > 2 ? '초소 ' + alone(tell.names.length) : tell.names.join(', ')) + ' 멈춘다' : '') :
        him.grounded && e.type === 'crowking' ? MOVE.perch.sat(s.set?.kind === 'rock' && s.set.state === 'ready') : '');
      // The fence holds if this much of him goes before the third blow: a brass notch to reach, for as long as he rams.
      visible(b.goal, !!(on && tell.goal != null)); if (on && tell.goal != null) b.goal.style.left = tell.goal * 100 + '%';
      b.n.style.setProperty('--tell', on && !open ? String(Math.max(0, (tell.until - s.t) / tell.span)) : '0');
    });
    return live.length;
  }
  const api = {
    call, next, boss, streak, solid: [rows, twist, call, boss, growth, skills],
    // 5.1.0 a level (the ring rings), a 비법 that just worked (its slot blinks), one just taken, and a step of the run of kills with its pay.
    levelUp(s) { growing(s); again(growth, 'v-up'); },
    flash(id) { again(slotOf(id), 'v-fired'); },
    took(id) { again(slotOf(id), 'v-got'); },
    // Where a 비법 sits, or will once it is taken.
    slotRect(id) { return (slotOf(id) ?? slots.querySelector('.v-slot:not(.on)') ?? ring.node).getBoundingClientRect(); },
    streakStep(e) { label(run, String(e.n)); runShown = e.n; label(runPay, e.acorns ? GROW.streakPay(e.acorns) : ''); payUntil = performance.now() + 1500; visible(streak, true); again(streak, 'v-step'); },
    refresh(s, dt = 0) {
      const w = s.wave, n = stageOf(s), total = w.total || 7, at = Math.max(0, (w.latestIndex ?? -1) + 1);
      // 더 버티기 counts on without an end: the wave is the headline, and the line under it runs to the record.
      const k = s.grow?.climb ?? null, old = k ? best(n) : 0, no = k ? w.running?.length ? k.wave : Math.max(k.wave, k.best + 1) : 0, past = k && old > 7 && no > old; flag(mid, 'hold', !!k); flag(mid, 'past', !!past); visible(pips, !k); visible(record, !!k && old > 7 && !past);
      label(stage, k ? HOLD.wave(no) : STAGES[n - 1]?.name ?? '');
      label(wave, k ? past ? HOLD.record : old > 7 ? HOLD.top(old) : HOLD.name : at + '/' + total);
      if (k && old > 7) { const w8 = Math.round(100 * Math.min(1, no / old)); if (recordFill._w !== w8) { recordFill._w = w8; recordFill.style.transform = 'scaleX(' + w8 / 100 + ')'; } }
      visible(twist, !!k?.twist && !(s.bosses?.length)); if (k?.twist) label(twist.lastChild, CLIMB_TWISTS[k.twist]?.name ?? '');
      if (!k && pips._at !== at + '/' + total) { pips._at = at + '/' + total; pips.replaceChildren(...Array.from({ length: total }, (_, i) => h('i', i < at - 1 ? 'done' : i === at - 1 ? 'on' : ''))); }
      label(barn, String(barnShown(s)));
      const pct = Math.round(barnPct(s) * 100);
      if (barnFill._w !== pct) { barnFill._w = pct; barnFill.style.transform = 'scaleX(' + pct / 100 + ')'; }
      flag(house, 'low', pct < 30); flag(root, 'v-low', pct < 30);
      const fighting = s.phase === 'wave', count = leaders(s);
      const hasRows = ahead(s, fighting, count > 0), can = !!w.canCall && w.next != null || s.phase === 'build';
      flag(next, 'with-boss', count > 0); flag(root, 'fighting', fighting);
      visible(next, hasRows || can || !twist.hidden); visible(rows, hasRows); visible(call, can);
      if (can) {
        const secs = w.nextIn ?? (s.phase === 'build' || s.phase === 'countdown' ? s.phaseT : null);
        label(callSub, [secs != null && Number.isFinite(secs) && secs < 999 ? T.secs(Math.ceil(secs)) : '', w.callBonus ? '+' + w.callBonus : ''].filter(Boolean).join(' · '));
        flag(call, 'soon', secs != null && secs <= 5);
      }
      growing(s); if (runPay._agText && performance.now() > payUntil) label(runPay, '');
      const hero = s.hero, cd = hero.honeyCd ?? 0; honeyMax = hero.honeyCdMax > 0 ? hero.honeyCdMax : Math.max(honeyMax, cd, 1);
      const fight = s.phase === 'wave' || s.phase === 'countdown';
      skillState(honey, cd > 0 ? 1 - cd / honeyMax : 1, Math.ceil(cd) + '초', { wait: fight ? '' : '적이 오면 쓴다' });
      const ult = Math.min(1, hero.ultReady ? 1 : hero.ult ?? 0);
      skillState(log, ult, Math.floor(ult * 100) + '%', { wait: fight ? '' : '적이 오면 쓴다', cue: !!hero.logPreview });
    },
    // Every frame: the acorn count rolls to its value, the note's time runs.
    tick(s, dt) {
      if (!Number.isFinite(shown)) shown = s.money;
      if (shown !== s.money) { shown += (s.money - shown) * Math.min(1, dt * 14); if (Math.abs(s.money - shown) < .6) shown = s.money; }
      const n = Math.max(0, Math.round(shown)); if (acorns._n !== n) { acorns._n = n; acorns.textContent = won(n); }
    },
    // A leader's tell (bossTell): one line under its bar, with the seconds it leaves running out of the bar's edge.
    tell(e, s) {
      const move = MOVE[e.move]; if (!move) return;
      const ram = e.move === 'ram' ? V5_STAGES[stageOf(s) - 1]?.set : null, span = Math.max(.6, (e.t ?? 1.5) * (ram?.rams ?? 1)), who = s.enemies.find(o => o.id === e.id);
      const names = (e.towers ?? []).map(id => s.towers.find(t => t.id === id)).filter(Boolean).map(t => formName(t.form) ?? nameOfFamily(t.type));
      tells.set(e.id, { text: move.bar, names, until: s.t + span, span, goal: ram?.hold && who ? Math.max(0, who.hp / who.maxHp - ram.hold) : null });
    },
    // He reels: what he was about to do is off.
    untell(id) { tells.delete(id); },
    shake(which) { const n = which === 'barn' ? house : wallet; n.classList.remove('v-hit'); void n.offsetWidth; n.classList.add('v-hit'); },
    gain() { wallet.classList.remove('v-gain'); void wallet.offsetWidth; wallet.classList.add('v-gain'); },
    reset() { shown = NaN; honeyMax = 1; tells.clear(); boss.hidden = true; for (const b of bars) b.id = null; rows._vKey = ''; ring.reset(); slots._vKey = ''; payUntil = runShown = 0; streak.hidden = true; label(runPay, ''); growth.classList.remove('v-up'); },
  };
  return api;
}
