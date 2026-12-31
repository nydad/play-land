// The v5 HUD: one walnut strip on top (acorns, stage and wave, barn, pause), the next two waves with the call button under it, a leader's bar in their
// place while one is on the field, the hero's two skills at the lower right, and one line for what just happened.
import { h, pic, press, label, visible, flag, won, rebuild } from './dom.js';
import { glyph, animalArt } from './glyphs.js';
import { T, STAGES, enemyWord, roadWord } from './text.js';
import { roadColor } from '../../data/road-cues.js';
import { barnPct, barnShown, nextWaves, roadsOf, stageOf } from './model.js';

const roadMark = id => { const n = h('i', 'v-road', roadWord(id)); n.style.setProperty('--road', roadColor(id) ?? '#b98d4b'); return n; };
export function face(id, count = null, cls = '') {
  const n = h('span', 'v-face ' + cls, pic(animalArt(id)));
  n.title = enemyWord(id); n.setAttribute('role', 'img'); n.setAttribute('aria-label', enemyWord(id) + (count ? ' ' + count : ''));
  if (count != null) n.append(h('b', '', String(count)));
  return n;
}
export function makeHud(root, { onPause, onCall, onHoney, onLog }) {
  const acorns = h('b'), stage = h('b', 'v-stage'), pips = h('span', 'v-pips'), wave = h('small'), barn = h('b'), barnFill = h('i');
  const wallet = h('div', 'v-acorns', pic(glyph('acorn')), acorns), house = h('div', 'v-barn', pic(glyph('barn')), h('span', 'v-barn-in', barn, h('span', 'v-bar', barnFill)));
  wallet.setAttribute('role', 'group'); wallet.setAttribute('aria-label', '도토리'); house.setAttribute('role', 'group'); house.setAttribute('aria-label', '곳간');
  const pause = press(h('button', 'v-pause', pic(glyph('pause'))), onPause); pause.setAttribute('aria-label', '멈춤'); pause.setAttribute('aria-keyshortcuts', 'P');
  const top = h('header', 'v-top', wallet, h('div', 'v-mid', stage, h('span', 'v-wave', wave, pips)), house, pause);
  const rows = h('div', 'v-ahead'), callSub = h('small'), callTitle = h('b', '', T.call), call = press(h('button', 'v-call', callTitle, callSub), onCall);
  call.setAttribute('aria-keyshortcuts', 'N');
  const next = h('div', 'v-next', rows, call);
  const bossName = h('b'), bossHp = h('small'), bossFill = h('i'), bossArt = h('span', 'v-boss-art'), boss = h('div', 'v-boss', bossArt, h('div', 'v-boss-in', h('span', 'v-boss-line', bossName, bossHp), h('span', 'v-bar', bossFill)));
  const noteTitle = h('b'), noteText = h('small'), note = h('div', 'v-note', h('div', '', noteTitle, noteText)); note.setAttribute('role', 'status'); note.hidden = true;
  const skill = (id, name, key, fn) => {
    const secs = h('b'), n = press(h('button', 'v-skill v-skill-' + id, h('span', 'v-ring'), pic(glyph(id)), secs), fn);
    n.setAttribute('aria-keyshortcuts', key); n._name = name; n._secs = secs; return n;
  };
  const honey = skill('honey', T.honey, 'F', onHoney), log = skill('log', T.log, 'Space', onLog);
  const skills = h('div', 'v-skills', honey, log);
  const flash = h('div', 'v-flash');
  root.append(flash, top, next, boss, note, skills);
  let shown = NaN, notes = [], left = 0, honeyMax = 1;

  function skillState(n, charge, seconds, { wait = '', cue = false } = {}) {
    const pct = Math.round(100 * Math.max(0, Math.min(1, charge))), ready = pct >= 100;
    if (n._pct !== pct) { n._pct = pct; n.style.setProperty('--charge', pct + '%'); }
    label(n._secs, ready ? '' : seconds);
    flag(n, 'ready', ready && !wait); flag(n, 'cue', ready && cue);
    const words = n._name + ' · ' + (ready ? wait || '쓸 수 있다' : seconds);
    if (n._words !== words) { n._words = words; n.setAttribute('aria-label', words); n.setAttribute('aria-disabled', String(!ready || !!wait)); }
  }
  function ahead(s) {
    const [a, b] = nextWaves(s), lanes = roadsOf(s).length > 1 || new Set([...a, ...b].map(r => r.road)).size > 1;
    const key = JSON.stringify([s.wave.next, a, b, lanes]);
    rebuild(rows, key, () => [[T.next, a], [T.after, b]].filter(([, w]) => w.length).map(([name, w], i) => {
      const line = h('div', 'v-wave-row' + (i ? ' later' : ''), h('small', '', name));
      const list = h('span', 'v-wave-list');
      for (const r of w) list.append(h('span', 'v-lane', lanes && roadMark(r.road), ...r.items.slice(0, 4).map(x => face(x.enemy, x.count, x.boss ? 'boss' : x.elite ? 'elite' : ''))));
      line.append(list); return line;
    }));
    return a.length + b.length > 0;
  }
  const api = {
    call,
    refresh(s, dt = 0) {
      const w = s.wave, n = stageOf(s), total = w.total || 7, at = Math.max(0, (w.latestIndex ?? -1) + 1);
      label(stage, STAGES[n - 1]?.name ?? '');
      label(wave, at + '/' + total);
      if (pips._at !== at + '/' + total) { pips._at = at + '/' + total; pips.replaceChildren(...Array.from({ length: total }, (_, i) => h('i', i < at - 1 ? 'done' : i === at - 1 ? 'on' : ''))); }
      label(barn, String(barnShown(s)));
      const pct = Math.round(barnPct(s) * 100);
      if (barnFill._w !== pct) { barnFill._w = pct; barnFill.style.transform = 'scaleX(' + pct / 100 + ')'; }
      flag(house, 'low', pct < 35); flag(root, 'v-low', pct < 35);
      const leader = s.bosses?.find(e => e.hp > 0) ?? s.enemies.find(e => e.boss && e.hp > 0) ?? null;
      const hasRows = ahead(s), can = !!w.canCall && w.next != null || s.phase === 'build';
      visible(boss, !!leader);
      if (leader) {
        if (boss._id !== leader.id) { boss._id = leader.id; bossArt.innerHTML = animalArt(leader.type); }
        label(bossName, enemyWord(leader.type));
        const hp = Math.max(0, leader.hp / leader.maxHp), p = Math.ceil(hp * 100);
        label(bossHp, p + '%'); if (bossFill._w !== p) { bossFill._w = p; bossFill.style.transform = 'scaleX(' + p / 100 + ')'; }
      }
      flag(next, 'with-boss', !!leader);
      visible(next, hasRows || can); visible(rows, hasRows); visible(call, can);
      if (can) {
        const secs = w.nextIn ?? (s.phase === 'build' || s.phase === 'countdown' ? s.phaseT : null);
        label(callSub, [secs != null && Number.isFinite(secs) && secs < 999 ? T.secs(Math.ceil(secs)) : '', w.callBonus ? '+' + w.callBonus : ''].filter(Boolean).join(' · '));
        flag(call, 'soon', secs != null && secs <= 5);
      }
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
      if (!note.hidden && (left -= dt) <= 0) { note.hidden = true; }
      if (note.hidden && notes.length) {
        const [title, text, kind, time] = notes.shift();
        label(noteTitle, title); label(noteText, text); visible(noteText, !!text); note.dataset.kind = kind; note.hidden = false; left = time;
      }
    },
    // kind: '' plain, 'bad', 'good'. A repeated line does not queue twice; at most three wait.
    say(title, text = '', kind = '', time = 2.4) {
      if (!note.hidden && noteTitle.textContent === title) { left = time; return; }
      if (notes.some(x => x[0] === title)) return;
      if (kind !== 'lesson' && notes.length > 2) notes.shift();
      notes.push([title, text, kind, time]);
      if (kind === 'bad' && !note.hidden && note.dataset.kind !== 'lesson') left = Math.min(left, .4);
    },
    shake(which) { const n = which === 'barn' ? house : wallet; n.classList.remove('v-hit'); void n.offsetWidth; n.classList.add('v-hit'); },
    hurt() { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); },
    gain() { wallet.classList.remove('v-gain'); void wallet.offsetWidth; wallet.classList.add('v-gain'); },
    reset() { shown = NaN; notes = []; note.hidden = true; left = 0; honeyMax = 1; boss.hidden = true; boss._id = null; rows._vKey = ''; },
  };
  return api;
}
