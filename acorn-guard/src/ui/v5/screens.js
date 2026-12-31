// The v5 screens over (or instead of) the field: title, stage select, 도감, the briefing, the risk and the pine cards, pause and settings, the win and the loss.
import { h, pic, press, flag, won } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { GROW, T, alone, STAGES, STAGE_COUNT, MEDALS, NIGHT, THREAT, TRAITS, enemyWord, lossLines, native, winLines, winStory, recordLine, roadWord } from './text.js';
import { FAMILY_ORDER, FORMS, nameOfFamily } from './recipes.js';
import { face } from './hud.js';
import { barnShown } from './model.js';
import { roadMap } from './roadmap.js';
import { GUARD } from './spend.js';
import { emblem, pips } from './draft.js';
import { SECRETS } from '../../data/v5/secrets.js';
import { stageArt } from './stage-art.js';
import { V5_MAPS } from '../../data/v5/maps.js';
import { V5_RULES } from '../../data/v5/tuning.js';
import { PLAY_LAND, TRIAL } from '../../site.js';

const TAP = 350; // a tap this soon after a screen opened belongs to the one before it
const FIRM = 600; // the cards that come up by themselves over a fight wait longer: a thumb may be on its way down
const medalRow = (got, fresh = null, cls = '') => { const n = h('span', 'v-medals ' + cls); [0, 1, 2].forEach(i => n.append(h('i', (got?.[i] ? 'on' : '') + (fresh?.[i] ? ' new' : ''), pic(glyph('medal'))))); n.setAttribute('role', 'img'); n.setAttribute('aria-label', '메달 ' + (got?.filter(Boolean).length ?? 0) + '개'); return n; };
const threatRow = st => h('span', 'v-threats', ...st.threats.map(t => { const n = h('span', 'v-threat', pic(glyph(t)), THREAT[t]); return n; }), ...st.bosses.map(b => face(b, null, 'boss')));

export function makeScreens(root, api) {
  const { progress, settings, setting, go } = api;
  const node = h('div', 'v-over'); node.hidden = true; node.dataset.widget = ''; root.append(node);
  let screen = '', cold = true, openedAt = -1e9, before = null, dark = false, page = null;
  // The page's very first screen had nothing under the finger: its first tap always counts.
  const guard = (fn, wait = TAP) => e => { if (screen !== 'brief' && e.timeStamp - openedAt < wait && e.detail > 0) return; fn(e); };
  const button = (text, fn, cls = '', ...more) => press(h('button', 'v-btn ' + cls, h('span', '', text), ...more), guard(fn));
  function open(name, title, ...kids) {
    if (!screen) before = document.activeElement;
    const same = screen === name; screen = name; openedAt = same ? openedAt : cold ? -1e9 : performance.now(); cold = false; node.dataset.screen = name; if (name !== 'stages') node.classList.remove('dark');
    const panel = h('div', 'v-panel vp-' + name, ...kids); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', title); panel.tabIndex = -1;
    node.replaceChildren(panel); node.hidden = false; panel.focus({ preventScroll: true });
  }
  function close() {
    if (!screen) return;
    screen = ''; node.hidden = true; node.replaceChildren(); node.dataset.screen = ''; node.classList.remove('dark');
    if (before?.isConnected) before.focus?.({ preventScroll: true }); before = null;
  }
  // ---- outside a run
  function title() {
    const next = progress.next, done = progress.started, run = progress.run, first = STAGES[next - 1];
    open('title', T.game,
      h('div', 'v-mast', h('span', 'v-crest', pic(glyph('acorn'))), h('h1', '', h('span', '', '도토리'), h('span', '', '수비대'))),
      h('nav', 'v-title-nav',
        run ? button(T.resumeRun(run.wave), () => go('continue'), 'main', h('small', '', run.stage + ' ' + STAGES[run.stage - 1].name + (run.night ? '. ' + T.night : ''))) : button(done ? T.choose : T.start, () => done ? stages() : go('play', 1), 'main', h('small', '', next + ' ' + first.name)),
        run && button(T.choose, stages, 'quiet'),
        h('div', 'v-row', button(T.book, book, 'quiet'), button(T.settings, () => options(title), 'quiet')),
        (!TRIAL || PLAY_LAND) && h('div', 'v-row', !TRIAL && button(T.past, () => go('past'), 'quiet slim'), PLAY_LAND && button('play land', () => go('hub'), 'quiet slim'))),
      done && h('span', 'v-title-medals', pic(glyph('medal')), progress.medals + '/' + STAGE_COUNT * 3, progress.moons > 0 && pic(glyph('moon')), progress.moons > 0 && progress.moons + '/' + STAGE_COUNT), h('small', 'v-version', 'v' + (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '')));
  }
  // A stage's face: its painted strip when it is in the tree, else its own roads. A locked one is a black shape either way.
  function strip(n) {
    const art = stageArt(n), box = h('span', 'v-strip s' + n + (art ? ' art' : ''));
    if (art) box.style.backgroundImage = 'url(' + JSON.stringify(art) + ')'; else box.innerHTML = roadMap(V5_MAPS[n - 1], { plots: false });
    box.setAttribute('aria-hidden', 'true'); return box;
  }
  function stages(night = dark) {
    dark = night && progress.started;
    const list = h('div', 'v-stages');
    STAGES.forEach((st, i) => {
      const n = i + 1, row = progress.stage(n), can = dark ? !!row : progress.open(n);
      const b = press(h('button', 'v-stage-card' + (can ? '' : ' locked') + (!dark && n === progress.next && !row ? ' next' : ''), strip(n), h('b', 'v-no', String(n)),
        h('span', 'v-stage-in', h('b', 'v-name', st.name), h('small', '', !can ? dark ? T.nightLocked : T.locked : dark ? NIGHT[i] : st.brief[1]), can && !dark && threatRow(st)),
        can ? h('span', 'v-stage-end', dark ? h('span', 'v-moon' + (progress.night(n) ? ' on' : ''), pic(glyph('moon'))) : medalRow(row?.medals), !dark && row && h('small', '', row.best > 0 ? T.best(row.best) : T.later), !dark && progress.night(n) && h('span', 'v-moon on small', pic(glyph('moon')))) : pic(glyph('lock'), 'v-lock')),
      guard(() => { if (can) go(dark ? 'night' : 'play', n); }));
      if (!can) b.setAttribute('aria-disabled', 'true');
      b.dataset.stage = n; list.append(b);
    });
    // The moon turns the list to its nights (D3): only what was won by day is there.
    const moon = progress.started && press(h('button', 'v-night' + (dark ? ' on' : ''), pic(glyph('moon')), h('b', '', T.night)), () => stages(!dark));
    if (moon) moon.setAttribute('aria-pressed', String(dark));
    open('stages', T.stages, h('header', 'v-panel-head', button('', title, 'icon back', pic(glyph('back'))), h('h2', '', T.stages), h('span', 'v-gap'), moon), dark && h('p', 'v-sub', T.nightSub), list);
    node.classList.toggle('dark', dark); node.querySelector('.back').setAttribute('aria-label', T.back);
  }
  // 도감 (D5): the eighteen finales, two under each tower's name. Every page says what its finale does and what the partner adds, built or not: the book is
  // where a combination is planned. One that was never built keeps a dim drawing.
  function book() {
    const ids = Object.keys(FORMS).filter(id => FORMS[id].stage === 3), grid = h('div', 'v-book'), more = h('div', 'v-book-more'), pages = [], marks = how => h('span', 'v-book-marks', h('i', how >= 1 ? 'on' : ''), h('i', how >= 2 ? 'on pair' : 'pair'));
    const tell = id => {
      page = id; const f = FORMS[id], how = progress.seen(id);
      for (const c of pages) { flag(c, 'on', c.dataset.form === id); c.setAttribute('aria-pressed', String(c.dataset.form === id)); }
      more.replaceChildren(h('header', '', h('b', 'v-name', f.name), h('small', '', nameOfFamily(f.family) + ' → ' + FORMS[f.from].name + ' → ' + f.name)), h('p', '', f.desc),
        h('p', 'v-pair' + (how >= 2 ? ' on' : ''), pic(glyph('link')), h('span', '', h('b', '', T.partner + ' ' + nameOfFamily(f.partner)), ' ', f.reso)),
        how ? h('p', 'v-book-legend', h('span', 'on', h('i', 'on'), T.built), h('span', how >= 2 ? 'on' : '', h('i', how >= 2 ? 'on pair' : ''), how >= 2 ? T.paired : T.unpaired)) : h('p', 'v-book-legend', T.unseen));
    };
    for (const family of FAMILY_ORDER) {
      const row = h('span', 'v-pair-row');
      for (const id of ids.filter(id => FORMS[id].family === family)) {
        const how = progress.seen(id), b = press(h('button', 'v-page' + (how ? '' : ' unseen'), pic(towerArt(family, id)), marks(how)), () => tell(id));
        b.dataset.form = id; b.setAttribute('aria-label', FORMS[id].name + (how ? '' : '. ' + T.unseen)); pages.push(b); row.append(b);
      }
      grid.append(h('section', 'v-shelf', h('h3', '', nameOfFamily(family)), row));
    }
    open('book', T.book, h('header', 'v-panel-head', button('', title, 'icon back', pic(glyph('back'))), h('h2', '', T.book), h('span', 'v-gap'), h('small', '', progress.finales + '/' + ids.length)), h('div', 'v-shelves', grid), more);
    node.querySelector('.back').setAttribute('aria-label', T.back); tell(page && ids.includes(page) ? page : ids.find(id => progress.seen(id)) ?? ids[0]);
  }
  // ---- in a run
  // The briefing keeps to the bottom 38% (E2): the field above it is what it talks about. 시작 works from the first frame.
  function brief(n, s) {
    const st = STAGES[n - 1], row = progress.stage(n), medal = MEDALS(n)[2], traits = (s.plots ?? []).filter(p => TRAITS[p.trait]), blocked = (s.plots ?? []).filter(p => p.shut === 'vary').length;
    open('brief', st.name,
      h('header', 'v-brief-head', h('b', 'v-no', String(n)), h('h2', 'v-name', st.name), s.night && pic(glyph('moon'), 'v-moon on'), h('span', 'v-gap'), medalRow(row?.medals)),
      h('p', 'v-brief', st.brief[0], h('br'), st.brief[1]),
      s.night ? h('p', 'v-brief-new night', pic(glyph('moon')), NIGHT[n - 1]) : null,
      s.vary ? h('p', 'v-brief-new', pic(glyph('stone')), h('span', '', T.changed, blocked ? '. 터 ' + alone(blocked) + (blocked > 1 ? '이' : '가') + ' 막혔다' : '', traits.length ? '. ' + [...new Set(traits.map(p => TRAITS[p.trait].name))].join('·') + ' 터가 생겼다' : '')) : null,
      !s.night && !s.vary ? h('p', 'v-brief-goal' + (row?.medals[2] ? ' on' : ''), pic(glyph('medal')), medal) : null,
      threatRow(st), button(T.start, () => go('begin'), 'main'));
  }
  // What the animals of a card would carry off if every one got home: the price of a bad answer, in the barn's own numbers.
  const stake = list => list.reduce((n, x) => n + (V5_RULES.sacks[x.enemy] ?? 0) * (x.count ?? 0) * (x.crown ? 2 : 1), 0);
  const herd = (list, road = true) => list.map(x => h('span', 'v-herd', face(x.enemy, null, x.crown ? 'crown' : ''), h('b', '', (x.crown && road ? '왕관 쓴 ' : '') + enemyWord(x.enemy) + ' ' + native(x.count ?? 0) + ' 마리'), road && x.path && h('small', '', roadWord(x.path) + '쪽 길')));
  // A choice that cannot be taken back takes two taps on its own bar: the card around it is only read.
  function firm(word, sure, fn) {
    let at = 0; // when the first tap landed: its own double tap is not the second one
    const say = h('span', '', word), b = press(h('button', 'v-deal-take', say), guard(e => {
      if (at) { if (e.detail === 0 || e.timeStamp - at > GUARD) fn(); return; }
      for (const o of node.querySelectorAll('.v-deal-take')) o._calm();
      at = e.timeStamp; flag(b, 'sure', true); say.textContent = sure;
    }, FIRM));
    b._calm = () => { at = 0; flag(b, 'sure', false); say.textContent = word; };
    return b;
  }
  // 5.1.0 what the run came to, in four numbers, and the 비법 it was played with.
  function numbers(t) {
    const g = t.grow; if (!g) return null;
    const cell = (name, value, art = null) => h('div', 'v-num' + (art ? ' top' : ''), h('dt', '', name), h('dd', '', art, h('b', '', value)));
    // A best that never happened is left out: a big 0 on a won card says nothing.
    const top = [cell(GROW.stats.kills, won(g.kills)), g.sweep > 0 && cell(GROW.stats.sweep, won(g.sweep)), g.streak > 0 && cell(GROW.stats.streak, won(g.streak))].filter(Boolean);
    const n = h('dl', 'v-nums', ...top,
      g.top && h('div', 'v-num top', h('dt', '', GROW.stats.top), h('dd', '', pic(towerArt(g.top.family, g.top.form)), h('b', '', g.top.name), h('small', '', GROW.tally(won(g.top.kills))))));
    n.style.setProperty('--n', top.length); return n;
  }
  const hand = held => held?.length ? h('div', 'v-hand', ...held.map(x => { const n = h('span', 'v-slot on', emblem(x.id, 'small'), pips(x.rank)); n.title = SECRETS[x.id]?.name ?? ''; return n; })) : null;
  // The pause card reads them out: a tap on a picture gives its name and its line.
  function heldBook(held) {
    if (!held) return null;
    if (!held.length) return h('p', 'v-sub', GROW.none);
    const line = h('p', 'v-hand-line'), row = h('div', 'v-hand big');
    const tell = i => { const x = held[i], c = SECRETS[x.id]; line.replaceChildren(h('b', '', c.name), ' ', c.text[x.rank - 1]); [...row.children].forEach((n, k) => { flag(n, 'sel', k === i); n.setAttribute('aria-pressed', String(k === i)); }); };
    held.forEach((x, i) => { const b = press(h('button', 'v-slot on', emblem(x.id, 'small'), pips(x.rank)), () => tell(i)); b.setAttribute('aria-label', SECRETS[x.id].name); row.append(b); });
    tell(held.length - 1); return h('section', 'v-held-book', row, line);
  }
  // One of two cards. options: [{name, desc, enemies: [{enemy, count, path}], dueWave, reward: {acorns}}]. The pines (kind 'pines') carry a side each.
  function risk(offer, onPick) {
    const options = offer?.options ?? offer ?? []; let done = false;
    const take = (i, side) => { if (done) return; done = true; if (onPick(i, side) === false) done = false; }, pick = i => guard(() => take(i), FIRM);
    if (offer?.kind === 'pines') { pines(offer, take); return; }
    const later = options.some(o => o.dueWave), plain = o => !o.enemies?.length && !rewardWord(o.reward);
    const cards = options.map((o, i) => plain(o) ? press(h('button', 'v-risk-card safe', h('b', '', T.safe), h('small', '', T.safeText)), pick(i))
      : h('div', 'v-risk-card hot',
        h('span', 'v-deal now', h('small', '', T.nowWord), h('span', 'v-deal-pay', pic(glyph(o.reward?.acorns ? 'acorn' : 'up')), h('b', '', o.reward?.acorns ? '+' + won(o.reward.acorns) : rewardWord(o.reward))),
          o.reward?.draft && h('span', 'v-deal-more', emblem('popsack', 'tiny'), emblem('sticky', 'tiny'), emblem('static', 'tiny'), h('b', '', GROW.riskPay))),
        h('span', 'v-deal later', h('small', '', o.dueWave ? o.dueWave + '웨이브에 더 온다' : '이번 웨이브에 더 온다'), ...herd(o.enemies ?? []), h('em', '', T.bite(stake(o.enemies ?? [])))),
        firm(T.take, T.takeSure, () => take(i))));
    cards.sort((a, b) => Number(b.classList.contains('hot')) - Number(a.classList.contains('hot')));
    open('risk', T.risk, h('h2', '', later ? T.risk : T.riskOld), h('p', 'v-sub', T.riskSub), h('div', 'v-risk-cards', ...cards));
  }
  function pines(offer, take) {
    const cards = offer.options.map((o, i) => h('div', 'v-risk-card pine', h('span', 'v-pine-head', pic(glyph('pines')), h('b', 'v-name', roadWord(o.side) + '쪽을 막는다')),
      h('small', '', T.pinesMove), h('span', 'v-herds', ...herd(o.enemies ?? [], false)), firm(T.fell, T.fellSure, () => take(i, o.side))));
    open('risk', T.pines, h('h2', '', T.pines), h('p', 'v-sub', T.pinesSub), h('div', 'v-risk-cards', ...cards), h('p', 'v-foot-note', T.birds));
  }
  function rewardWord(r) {
    return r?.acorns ? '도토리 ' + won(r.acorns) : r?.draft ? GROW.riskPay : r?.evolve ? '다음 진화 -' + Math.round(r.evolve * 100) + '%' : '';
  }
  function toggles() {
    const row = (key, name) => { const b = press(h('button', 'v-toggle', h('span', '', name), h('i')), () => { setting(key, !settings[key]); flag(b, 'on', settings[key]); b.setAttribute('aria-pressed', String(!!settings[key])); });
      flag(b, 'on', settings[key]); b.setAttribute('aria-pressed', String(!!settings[key])); return b; };
    return h('div', 'v-toggles', row('sound', T.sound), row('music', T.music), row('shake', T.shake), row('flash', T.flash), row('vibrate', T.vibrate));
  }
  function options(back) { open('options', T.settings, h('h2', '', T.settings), toggles(), button(T.back, back, 'main')); }
  let rule = ''; // what this night takes away, for as long as the run lasts
  let hands = null; // the 비법 of the run that waits
  function pause(note = rule, held = hands) {
    rule = note; hands = held;
    open('pause', T.paused, h('h2', '', T.paused), rule ? h('p', 'v-brief-new night', pic(glyph('moon')), rule) : null, button(T.goOn, () => go('resume'), 'main'), heldBook(held), toggles(), h('div', 'v-row', button(T.again, () => sure(T.again, 'again'), 'quiet'), button(T.leave, () => sure(T.leave, 'stages'), 'quiet')));
  }
  function sure(name, action) { open('sure', name, h('h2', '', name), h('p', 'v-sub', action === 'stages' && progress.run ? T.keptRun : T.lostRun), button(name, () => go(action), 'danger'), button(T.back, () => pause(), 'quiet')); }
  // D1: why, what was left unused, how much of the leader was left; where the thieves got past; and the way back in, two taps from the loss.
  function lost(s, tally, { map = null, retry = null } = {}) {
    const lines = lossLines(tally, s.loss, s.set), at = s.loss?.at ?? tally.at ?? null, drawing = roadMap(map, { at, open: s.openPaths });
    const chart = drawing ? h('figure', 'v-chart') : null; if (chart) { chart.innerHTML = drawing; if (at) chart.append(h('figcaption', '', '여기서 샜다')); }
    open('lost', T.lost, h('header', 'v-end-head', h('h2', 'v-name', T.lost), h('small', '', '웨이브 ' + tally.wave + '/' + (s.wave.total || 7))),
      h('div', 'v-end-body', h('div', 'v-why', ...(lines.length ? lines : ['막판에 밀렸다']).map((x, i) => h('p', i ? '' : 'first', x))), chart),
      numbers(tally), hand(tally.grow?.held),
      retry ? button(T.from(retry.wave), () => go('retry'), 'main', h('small', '', T.resumed)) : button(T.again, () => go('again'), 'main'),
      h('div', 'v-row', retry && button(T.again, () => go('again'), 'quiet'), button(T.toStages, () => go('stages'), 'quiet')));
  }
  function wonCard(s, n, tally, medals, fresh, { night = false, moon = false, resumed = false, first = false } = {}) {
    const story = winStory(tally, s.set), lines = winLines(tally, barnShown(s));
    open('won', T.won, h('header', 'v-end-head', h('h2', 'v-name', night ? T.nightWon : T.won), h('small', '', n + ' ' + STAGES[n - 1].name)),
      h('p', 'v-story', story ?? lines[0]), numbers(tally),
      night ? h('span', 'v-medals big', h('i', 'on moon' + (moon ? ' new' : ''), pic(glyph('moon')))) : medalRow(medals, fresh, 'big'),
      !night && h('ul', 'v-goals', ...MEDALS(n).map((m, i) => h('li', medals[i] ? 'on' : '', pic(glyph('medal')), h('span', '', m), fresh[i] && h('em', '', T.newMedal)))),
      h('div', 'v-record', h('span', '', recordLine(barnShown(s), tally)), hand(tally.grow?.held)), resumed && h('p', 'v-foot-note', T.resumed), first && h('p', 'v-foot-note moonlit', pic(glyph('moon')), T.nightOpen + '. ' + NIGHT[n - 1]),
      n < STAGE_COUNT && !night ? button(T.nextStage, () => go('play', n + 1), 'main', h('small', '', STAGES[n].name)) : button(T.toStages, () => go('stages'), 'main'),
      h('div', 'v-row', button(T.retry, () => go('anew'), 'quiet', h('small', '', T.changes)), n < STAGE_COUNT && !night && button(T.toStages, () => go('stages'), 'quiet')));
  }
  function key(e) {
    if (!screen) return;
    const items = [...node.querySelectorAll('button:not([aria-disabled="true"])')];
    if (e.code === 'Tab') {
      const first = items[0], last = items.at(-1); if (!first) return;
      if (e.shiftKey && (document.activeElement === first || !node.contains(document.activeElement) || document.activeElement.tabIndex < 0)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.repeat) return;
    if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && !e.target.closest?.('button')) { const b = node.querySelector('.v-btn.main'); if (b) { e.preventDefault(); b.click(); } return; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (screen === 'pause') go('resume'); else if (screen === 'sure') pause(); else if (screen === 'stages' || screen === 'book') title(); else if (screen === 'options') node.querySelector('.main')?.click();
    }
  }
  return { node, title, stages, book, brief, risk, pause, options, lost, won: wonCard, close, key, get screen() { return screen; } };
}
