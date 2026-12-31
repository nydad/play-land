// The v5 screens over (or instead of) the field: title, stage select, 도감, the briefing, the risk and the pine cards, pause and settings, the win and the loss.
import { h, pic, press, flag, rebuild, won } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { GROW, HOLD, MOON_WORDS, SHOP, T, alone, STAGES, STAGE_COUNT, MEDALS, NIGHT, THREAT, TRAITS, enemyWord, lossLines, native, winLines, winStory, recordLine, roadWord } from './text.js';
import { FAMILY_ORDER, FORMS, nameOfFamily } from './recipes.js';
import { face } from './hud.js';
import { barnShown, moonOf, moonRules } from './model.js';
import { makeWorkshop, cones, roll } from './workshop.js';
import { itemArt, coneArt, barnArt } from './shop-art.js';
import { nextGoal } from './growth.js';
import { cleanKit } from '../../data/v5/shop.js';
import { V5_MOONS } from '../../data/v5/vary.js';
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
  const { progress, growth, settings, setting, go, buzz = () => {}, sound = () => {}, still = () => false } = api;
  const node = h('div', 'v-over'); node.hidden = true; node.dataset.widget = ''; root.append(node);
  let screen = '', cold = true, openedAt = -1e9, before = null, dark = false, page = null, bench = null, leaveShop = null;
  const steps = {}; // the moon picked on each stage's night card; without one the next that is not won
  // The page's very first screen had nothing under the finger: its first tap always counts.
  const guard = (fn, wait = TAP) => e => { if (screen !== 'brief' && e.timeStamp - openedAt < wait && e.detail > 0) return; fn(e); };
  const button = (text, fn, cls = '', ...more) => press(h('button', 'v-btn ' + cls, h('span', '', text), ...more), guard(fn));
  function open(name, title, ...kids) {
    if (!screen) before = document.activeElement;
    const same = screen === name; screen = name; openedAt = same ? openedAt : cold ? -1e9 : performance.now(); cold = false; node.dataset.screen = name; if (name !== 'stages') node.classList.remove('dark'); if (name !== 'shop') bench = null;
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
    if (growth.welcome > 0 && !greeted) { greet(); return; }
    open('title', T.game,
      h('div', 'v-mast', h('span', 'v-crest', pic(glyph('acorn'))), h('h1', '', h('span', '', '도토리'), h('span', '', '수비대'))),
      h('nav', 'v-title-nav',
        run ? button(T.resumeRun(run.wave), () => go('continue'), 'main', h('small', '', run.stage + ' ' + STAGES[run.stage - 1].name + (run.wave > 7 ? '. ' + HOLD.name : run.night ? '. ' + T.night : '')), newKit(run.data?.v5?.grow?.kit) && h('small', 'v-kept-kit', SHOP.kept)) : button(done ? T.choose : T.start, () => done ? stages() : go('play', 1), 'main', h('small', '', next + ' ' + first.name)),
        run && button(T.choose, stages, 'quiet'),
        // The barn he has built so far is the workshop's door. Before the first cone there is nothing behind it.
        growth.earned > 0 && shopDoor(() => shop(title)),
        h('div', 'v-row', button(T.book, book, 'quiet'), button(T.settings, () => options(title), 'quiet'), !TRIAL && button(T.past, () => go('past'), 'quiet')),
        PLAY_LAND && button('play land', () => go('hub'), 'quiet slim')),
      done && h('span', 'v-title-medals', pic(glyph('medal')), progress.medals + '/' + STAGE_COUNT * 3, growth.moons > 0 && pic(glyph('moon')), growth.moons > 0 && growth.moons + '/' + STAGE_COUNT * V5_MOONS.length), h('small', 'v-version', 'v' + (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '')));
  }
  function shopDoor(fn) {
    const can = growth.canBuy, b = press(h('button', 'v-door' + (can ? ' can' : ''), pic(barnArt(growth.barn), 'v-door-barn'), h('span', 'v-door-in', h('b', 'v-name', SHOP.name), h('small', '', growth.made.length + '/17')), cones(growth.cones), can && h('i', 'v-dot')), guard(fn));
    b.setAttribute('aria-label', [SHOP.name, SHOP.cone + ' ' + growth.cones, can && SHOP.canMake(nextGoal(growth, 1, null).name)].filter(Boolean).join('. ')); return b;
  }
  // Who played before there was a workshop is paid once for what he has (growth.js welcome), and sees it land.
  let greeted = false;
  function greet() {
    greeted = true; const sum = h('b', '', '0');
    open('gift', SHOP.welcome, h('i', 'v-rays'), pic(coneArt, 'v-gift-cone'), h('h2', 'v-name', SHOP.welcome), h('p', 'v-gift-sum', '+', sum), h('p', 'v-gift-text', SHOP.welcomeText), button(SHOP.name, () => shop(title), 'main'), button(T.back, title, 'quiet'));
    roll(sum, 0, growth.welcome, 1100, still(), 350); buzz(20); sound('record');
  }
  // Has he anything on or behind him that a run which began with `kit` (none: a run of 5.1.0) does not know of?
  const newKit = kit => JSON.stringify(cleanKit(growth.kit())) !== JSON.stringify(cleanKit(kit));
  // 5.2.0 공방. back: the screen under it; onward: what its big button goes on to (the next stage after a win, the same one after a loss).
  function shop(back, onward = null) {
    // A run taken up again keeps what it set out with (sim/v5.js), so after a loss the big button changes with what was just made: ways() says which.
    const foot = onward && h('footer', 'v-shop-foot'), paint = () => foot && rebuild(foot, onward.ways ? onward.ways().map(w => w.text).join() : '1', () => (onward.ways?.() ?? [onward]).map((w, i) => button(w.text, w.fn, i ? 'quiet' : 'main', w.sub && h('small', '', w.sub))));
    bench = makeWorkshop({ growth, buzz, sound, still, onChange: paint }); leaveShop = back; paint();
    open('shop', SHOP.name, h('header', 'v-panel-head', button('', () => leaveShop(), 'icon back', pic(glyph('back'))), h('h2', '', SHOP.name), h('span', 'v-gap'), bench.purse), bench.node, foot);
    node.querySelector('.back').setAttribute('aria-label', T.back);
    node.querySelector('.v-rack.can')?.scrollIntoView?.({ block: 'nearest' });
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
      const n = i + 1, row = progress.stage(n), can = dark ? !!row : progress.open(n), best = growth.climb(n), got = growth.moon(n);
      if (dark && can) { list.append(nightCard(n, st)); return; }
      const b = press(h('button', 'v-stage-card' + (can ? '' : ' locked') + (!dark && n === progress.next && !row ? ' next' : ''), strip(n), h('b', 'v-no', String(n)),
        h('span', 'v-stage-in', h('b', 'v-name', st.name), h('small', '', !can ? dark ? T.nightLocked : T.locked : st.brief[1]), can && threatRow(st)),
        can ? h('span', 'v-stage-end', medalRow(row?.medals), got > 0 && moonRow(got), row && h('small', '', row.best > 0 ? T.best(row.best) : T.later), best > 0 && h('span', 'v-best', pic(glyph('hold')), HOLD.best(best))) : pic(glyph('lock'), 'v-lock')),
      guard(() => { if (can) go('play', n); }));
      if (!can) b.setAttribute('aria-disabled', 'true');
      b.dataset.stage = n; list.append(b);
    });
    // The moon turns the list to its nights (D3): only what was won by day is there.
    const moon = progress.started && press(h('button', 'v-night' + (dark ? ' on' : ''), pic(glyph('moon')), h('b', '', T.night)), () => stages(!dark));
    if (moon) moon.setAttribute('aria-pressed', String(dark));
    open('stages', T.stages, h('header', 'v-panel-head', button('', title, 'icon back', pic(glyph('back'))), h('h2', '', T.stages), h('span', 'v-gap'), moon), dark && h('p', 'v-sub', T.nightSub), list);
    node.classList.toggle('dark', dark); node.querySelector('.back').setAttribute('aria-label', T.back);
  }
  const moonRow = got => { const n = h('span', 'v-moons', ...V5_MOONS.map((m, i) => h('i', i < got ? 'on' : '', pic(glyph('moon'))))); n.setAttribute('role', 'img'); n.setAttribute('aria-label', T.moon + ' ' + got + '/' + V5_MOONS.length); return n; };
  // Five moons a stage, each on top of the last. The card starts the one that is lit up; another that is open is one tap away.
  function nightCard(n, st) {
    const got = growth.moon(n), last = Math.min(V5_MOONS.length, got + 1), step = Math.min(last, steps[n] ?? last), rules = moonRules(n, step), start = guard(() => go('night', n, step));
    const card = press(h('button', 'v-stage-card', strip(n), h('b', 'v-no', String(n)), h('span', 'v-stage-in', h('b', 'v-name', st.name), h('small', '', rules[0]), rules.length > 1 && h('small', 'v-added', ...rules.slice(1).map(x => h('span', '', x)))), h('span', 'v-stage-go', pic(glyph('play')), h('small', '', MOON_WORDS[step - 1]))), start);
    card.dataset.stage = n;
    const row = h('div', 'v-moon-row', ...V5_MOONS.map((m, i) => { const k = i + 1, open = k <= last, b = press(h('button', (k <= got ? 'on' : '') + (k === step ? ' sel' : ''), pic(glyph(open ? 'moon' : 'lock'))), () => { if (!open) return; steps[n] = k; const old = box; old.replaceWith(nightCard(n, st)); }); b.setAttribute('aria-label', MOON_WORDS[i] + (k <= got ? '' : open ? '' : '. ' + T.locked)); if (!open) b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-pressed', String(k === step)); return b; }));
    const box = h('div', 'v-night-card' + (step > got ? ' fresh' : ''), card, row); return box;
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
      h('header', 'v-brief-head', h('b', 'v-no', String(n)), h('h2', 'v-name', st.name), s.night && h('span', 'v-brief-moon', pic(glyph('moon')), MOON_WORDS[moonOf(s) - 1]), h('span', 'v-gap'), medalRow(row?.medals)),
      h('p', 'v-brief', st.brief[0], h('br'), st.brief[1]),
      s.night ? h('ul', 'v-night-rules', ...moonRules(n, moonOf(s)).map(x => h('li', '', x))) : null,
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
  let rule = []; // what this night takes away, for as long as the run lasts
  let hands = null; // the 비법 of the run that waits
  function pause(note = rule, held = hands) {
    rule = note; hands = held;
    open('pause', T.paused, h('h2', '', T.paused), rule?.length ? h('ul', 'v-night-rules', ...rule.map(x => h('li', '', x))) : null, button(T.goOn, () => go('resume'), 'main'), heldBook(held), toggles(), h('div', 'v-row', button(T.again, () => sure(T.again, 'again'), 'quiet'), button(T.leave, () => sure(T.leave, 'stages'), 'quiet')));
  }
  function sure(name, action) { open('sure', name, h('h2', '', name), h('p', 'v-sub', action === 'stages' && progress.run ? T.keptRun : T.lostRun), api.held?.() > 0 && h('p', 'v-sure-take', pic(coneArt), SHOP.take(api.held())), button(name, () => go(action), 'danger'), button(T.back, () => pause(), 'quiet')); }
  // ---- the ends
  // One column on a phone held upright, two halves on one that lies down (v5.css .v-half).
  const half = (...kids) => h('div', 'v-half', ...kids);
  // What the next cones are for: [words, picture, how far].
  function goalWords(g) {
    switch (g?.kind) {
      case 'buy': return { text: g.name, sub: SHOP.can, art: itemArt(g.id), at: 1 };
      case 'near': return { text: g.name, sub: SHOP.near(g.short), art: itemArt(g.id), at: growth.cones / (growth.cones + g.short) };
      case 'moon': return { text: SHOP.moon(g.step), art: glyph('moon'), at: null };
      case 'climb': return { text: SHOP.hold(g.wave), art: glyph('hold'), at: null };
      default: return { text: MEDALS(g?.stage ?? 1)[g?.which ?? 0], art: glyph('medal'), at: null };
    }
  }
  // The tray every run ends on: what it brought, and the one thing that is next. It is the door to the workshop. `now` false: come back to, nothing rolls again.
  function earned(n, gain, back, onward, now = true) {
    if (!gain) return null;
    const goal = { ...nextGoal(growth, n, progress.stage(n)?.medals ?? null), stage: n }, g = goalWords(goal), can = growth.canBuy, sum = h('b', '', String(gain.cones)), fill = h('i');
    const b = press(h('button', 'v-earned' + (can ? ' can' : '') + (now ? ' fresh' : ''), h('span', 'v-earned-got', pic(coneArt, 'v-earned-cone'), now && gain.cones > 0 ? h('span', '', h('b', 'v-earned-sum', '+', sum), h('small', '', SHOP.left(growth.cones))) : h('span', '', h('b', 'v-earned-sum', String(growth.cones)), h('small', '', SHOP.cone))),
      h('span', 'v-earned-goal', h('span', 'v-earned-art' + (goal.id ? '' : ' sign'), pic(g.art)), h('span', 'v-earned-in', h('b', '', g.text), g.sub && h('small', '', gain.cones === 0 && gain.left === 0 ? SHOP.first : g.sub), g.at !== null && h('span', 'v-bar', fill))), !firstBuy(gain) && h('span', 'v-earned-door', h('b', '', SHOP.name), pic(glyph('play')), can && h('i', 'v-dot'))), guard(() => shop(back, onward), FIRM));
    fill.style.transform = 'scaleX(' + (now && !still() ? Math.max(0, (growth.cones - gain.cones) / (growth.cones + (goal.short ?? 0) || 1)) : g.at ?? 0) + ')';
    if (now) { roll(sum, 0, gain.cones, 260 + 60 * Math.min(14, gain.cones), still(), 420); requestAnimationFrame(() => setTimeout(() => { fill.style.transform = 'scaleX(' + (g.at ?? 0) + ')'; }, 460)); if (gain.cones > 0) setTimeout(() => { if (b.isConnected) sound('click'); }, 420); }
    b.setAttribute('aria-label', [now && gain.cones > 0 && SHOP.gain(gain.cones), SHOP.left(growth.cones), g.text, g.sub, SHOP.name].filter(Boolean).join('. ')); return b;
  }
  // The very first thing he can afford is worth the big button: he should go home once before he goes on.
  const firstBuy = gain => !!gain && growth.canBuy && !growth.made.length;
  function firstButton(n, back, onward) { const g = nextGoal(growth, n, null); return button(SHOP.name, () => shop(back, onward), 'main', h('small', '', SHOP.canMake(g.name))); }
  // D1: why, what was left unused, how much of the leader was left; where the thieves got past; and the way back in, two taps from the loss.
  function lost(s, tally, { map = null, retry = null, gain = null, stage = 1 } = {}, now = true) {
    const lines = lossLines(tally, s.loss, s.set), at = s.loss?.at ?? tally.at ?? null, drawing = roadMap(map, { at, open: s.openPaths });
    const chart = drawing ? h('figure', 'v-chart') : null; if (chart) { chart.innerHTML = drawing; if (at) chart.append(h('figcaption', '', '여기서 샜다')); }
    const back = () => lost(s, tally, { map, retry, gain, stage }, false), on = retry && { text: T.from(retry.wave), fn: () => go('retry') }, anew = { text: T.again, fn: () => go('again') }, first = firstBuy(gain);
    const ways = () => !on ? [anew] : newKit(retry.data?.v5?.grow?.kit) ? [{ ...anew, sub: SHOP.carry }, on] : [on, anew], onward = { ways: () => ways().filter(w => w !== anew || !on) }, [lead, other] = ways();
    open('lost', T.lost, half(h('header', 'v-end-head', h('h2', 'v-name', T.lost), h('small', '', '웨이브 ' + tally.wave + '/' + (s.wave.total || 7))),
      h('div', 'v-end-body', h('div', 'v-why', ...(lines.length ? lines : ['막판에 밀렸다']).map((x, i) => h('p', i ? '' : 'first', x))), chart),
      numbers(tally)), half(earned(stage, gain, back, onward, now), hand(tally.grow?.held),
      first && firstButton(stage, back, onward), button(lead.text, lead.fn, first ? 'quiet' : 'main', lead.sub && h('small', '', lead.sub)),
      h('div', 'v-row slim', other && button(other.text, other.fn, 'text'), button(T.toStages, () => go('stages'), 'text'))));
  }
  function wonCard(s, n, tally, medals, fresh, more = {}, now = true) {
    const { night = 0, moon = false, resumed = false, first = false, gain = null, stay = false } = more, story = winStory(tally, s.set), lines = winLines(tally, barnShown(s)), on = n < STAGE_COUNT && !night;
    const back = () => wonCard(s, n, tally, medals, [false, false, false], { ...more, moon: false }, false), buy = firstBuy(gain), onward = on ? { text: T.nextStage, sub: STAGES[n].name, fn: () => go('play', n + 1) } : { text: T.toStages, fn: () => go('stages') };
    const feat = (art, text, got, isNew) => h('li', (got ? 'on' : '') + (isNew ? ' new' : ''), pic(glyph(art)), h('span', '', text), isNew && h('em', '', '새'));
    open('won', T.won, half(h('header', 'v-end-head', h('h2', 'v-name', night ? T.nightWon : T.won), h('small', '', night ? MOON_WORDS[night - 1] : n + ' ' + STAGES[n - 1].name)),
      h('p', 'v-story', story ?? lines[0]),
      night ? h('ul', 'v-feats moons', ...V5_MOONS.map((m, i) => h('li', (i < growth.moon(n) ? 'on' : '') + (moon && i === night - 1 ? ' new' : ''), pic(glyph('moon'))))) : h('ul', 'v-feats', ...MEDALS(n).map((m, i) => feat('medal', m, medals[i], fresh[i]))),
      numbers(tally)), half(earned(n, gain, back, onward, now),
      h('div', 'v-record', h('span', '', recordLine(barnShown(s), tally)), hand(tally.grow?.held)), resumed && h('p', 'v-foot-note', T.resumed), first && h('p', 'v-foot-note moonlit', pic(glyph('moon')), T.nightOpen + '. ' + NIGHT[n - 1]),
      buy && firstButton(n, back, onward), h('div', 'v-ways' + (buy ? ' two' : ''), button(onward.text, onward.fn, buy ? 'quiet' : 'main', onward.sub && h('small', '', onward.sub)),
        stay && press(h('button', 'v-btn v-stay', pic(glyph('hold')), h('span', '', HOLD.name), h('small', '', growth.climb(n) > 0 ? HOLD.best(growth.climb(n)) : HOLD.ask)), guard(() => go('stay'), FIRM))),
      h('div', 'v-row slim', button(T.retry, () => go('anew'), 'text'), on && button(T.toStages, () => go('stages'), 'text'))));
  }
  // 5.2.0 더 버티기 is never lost: how far, and whether that is further than ever.
  function climbEnd(s, n, tally, more = {}, now = true) {
    const { best = 7, record = false, was = 0, gain = null, night = 0 } = more, back = () => climbEnd(s, n, tally, more, false), on = n < STAGE_COUNT && !night, num = h('b', '', String(best));
    const onward = on ? { text: T.nextStage, sub: STAGES[n].name, fn: () => go('play', n + 1) } : { text: T.toStages, fn: () => go('stages') }, top = Math.max(best, was, 15), marks = []; for (let k = 10; k <= top; k += 5) marks.push(k);
    const at = k => (k - 7) / (top - 7) * 100, line = h('span', 'v-hold-line', h('i', 'fill'), ...marks.map(k => { const m = h('i', 'mark' + (k <= best ? ' on' : '')); m.style.left = at(k) + '%'; return m; }), was > 7 && (() => { const m = h('i', 'was'); m.style.left = at(was) + '%'; return m; })()); line.firstChild.style.width = at(best) + '%';
    open('climb', HOLD.name, half(h('header', 'v-hold-head' + (record ? ' record' : ''), pic(glyph('hold'), 'v-hold-flag'), h('h2', '', num, h('span', '', HOLD.held)), record ? h('em', 'v-stamp', HOLD.record) : h('small', '', was > 0 ? HOLD.best(was) : HOLD.short)), line,
      numbers(tally)), half(earned(n, gain, back, onward, now), hand(tally.grow?.held), firstBuy(gain) && firstButton(n, back, onward),
      button(onward.text, onward.fn, firstBuy(gain) ? 'quiet' : 'main', onward.sub && h('small', '', onward.sub)), h('div', 'v-row slim', button(T.retry, () => go('anew'), 'text'), on && button(T.toStages, () => go('stages'), 'text'))));
    if (now && record) sound('record');
    if (now) roll(num, 7, best, 900, still(), 200);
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
      if (screen === 'pause') go('resume'); else if (screen === 'sure') pause(); else if (screen === 'stages' || screen === 'book') title(); else if (screen === 'shop') { if (!bench?.busy) leaveShop?.(); } else if (screen === 'gift') title(); else if (screen === 'options') node.querySelector('.main')?.click();
    }
  }
  return { node, title, shop, climbEnd, stages, book, brief, risk, pause, options, lost, won: wonCard, close, key, get screen() { return screen; } };
}
