// 5.0.0 the v5 player's screens (docs/V5.md §4-5). They live in their own layer inside #ui and share nothing with the old campaigns' HUD but the settings,
// the animals' drawings and the joystick: while #ui wears `v5` the old layer is not shown and takes no keys. main.js drives them exactly as it drives
// ui/index.js: handle(events), update(state, dt), measure(), setPaused(on), move, plus timeScale() (0.25 while the sheet is open, 0 while a choice waits:
// a risk card, or the three 비법 of draft.js).
import '../v5.css';
import { h } from './dom.js';
import { makeInput } from '../input.js';
import { makeHud } from './hud.js';
import { makeSheet } from './sheet.js';
import { makeTray } from './tray.js';
import { makeWorldLayer } from './world.js';
import { makeScreens } from './screens.js';
import { tapTime } from './spend.js';
import { makeProgress, makeKeeper } from './progress.js';
import { makeGrowth, newRunKey } from './growth.js';
import { WEARS, SHOP_ITEMS } from '../../data/v5/shop.js';
import { makeTally } from './tally.js';
import { makeBanner } from './banner.js';
import { makeDraft, makeGate } from './draft.js';
import { momentOf } from './moments.js';
import { BUZZ, buzz as shake } from '../haptics.js';
import { GROW, HOLD, T, levelLine, LESSONS, MOON_WORDS, NIGHT, ROLL, SHOP, rejectWord, shutOf } from './text.js';
import { formName, nameOfFamily } from './recipes.js';
import { evolveRows, heldWaves, moonOf, moonRules, plotOf, stageOf, towerAt } from './model.js';
import { pic, press, label, visible, flag, rebuild } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
export { setFormArt } from './glyphs.js';

export const SHEET_PACE = .25;
// How long the hero stands, still, by something that can be rolled before its sheet opens by itself.
const SETTLE = .22;
// The end of a run (E8), in real seconds: when its word comes, when its card comes, and from when a tap skips to the card.
const END = { won: { word: 1.6, card: 2.9, skip: .6 }, last: { word: 2.6, card: 5, skip: .6 }, lost: { word: .9, card: 2.3, skip: .5 }, held: { word: .9, card: 3, skip: .5 }, still: { word: .1, card: 1.1, skip: .4 } };
// Thieves whose sacks are gone within this long are one line of news (E5), and the doorstep moment comes at most this often.
const LOST_TOGETHER = 1.5, DOORSTEP_REST = 8;
const FIRST_SITES = ['A', 'B', 'C'];

export function createV5(root, { settings, onSetting, onCommand, onMenu, getSim, worldToScreen, onPreview, onSideShift, onOverview, onSound = () => {}, isBot = () => false, disabled = false }) {
  const layer = h('div', 'v-root'); layer.hidden = true;
  const game = h('div', 'v-game'), joy = h('div', 'v-joy', h('i')); joy.hidden = true; game.hidden = true;
  layer.append(game); root.append(layer);
  // The growth's save first: it pays an old player for the medals that are in the book when it wakes, not for one this session adds.
  const growth = makeGrowth({ disabled }), progress = makeProgress({ disabled }), tally = makeTally();
  let active = false, playing = false, paused = false, stage = 1, simRef = null, gen = null, over = false, risking = false, skipBrief = false, pace = 1;
  // What this run is beside its stage: a changed board, a night, a run picked up at a breather, the towers of the try before it.
  // run: the key its cones are paid under (growth.js finish); a run picked up again keeps it. night: the moon's step, 0 by day.
  const PLAIN = { vary: 0, night: 0, resumed: false, retry: false, ghosts: [], run: null };
  let felled = null; // the last leader that fell: when it was the last animal of all, the end still says its name
  let session = PLAIN, coming = null, ending = null, back = null, delayed = [], lost = { at: -9, sum: 0, count: 0 }, doorstepAt = -99, due = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let site = null, still = 0, dismissed = null, clock = 0, hudAt = 0, sheetAt = 0, box = { top: 60, bottom: 600 }, lastBarn = null, lastMoney = NaN, peekKey = '', rolling = null;
  const state = () => getSim()?.state ?? null;
  const buzz = pattern => { if (pattern) shake(pattern, settings.vibrate, reduced.matches); };
  // Done before it was said: the lesson is learned.
  const learned = id => { if (!progress.wasTold(id)) progress.told(id); banner.queue.drop('lesson-' + id); };
  // Everything the field says goes through one channel (banner.js), whoever says it: the screens here, or the view's director through ui.v5Banner.
  function v5Banner(entry) {
    if (!active || !entry?.title) return false;
    if (entry.delay) { if (entry.grade >= 2) banner.queue.hush(); delayed.push({ entry: { ...entry, delay: 0 }, left: entry.delay / 1000 }); return true; }
    const up = banner.push(entry); if (up) buzz(entry.buzz); return up;
  }
  const say = (title, line = '', tone = '', seconds = 2.2) => v5Banner({ grade: 1, title, line, tone, ms: seconds * 1000 });
  const lesson = (id, once = false) => { if (!progress.wasTold(id)) v5Banner({ grade: 1, lesson: true, once, key: 'lesson-' + id, title: LESSONS[id][0], line: LESSONS[id][1], ms: 3400, onShow: () => progress.told(id) }); };

  const hud = makeHud(game, { onPause: () => onMenu({ action: 'pause' }), onCall: call, onHoney: honey, onLog: () => command({ type: 'ult' }), onLook: () => overview(true), best: () => mark });
  const world = makeWorldLayer(game, worldToScreen);
  // The whole board at a glance, the field slowed as under the sheet. A tap anywhere, or a push of the stick, goes back to the hero.
  let wide = false;
  const wideNote = h('p', 'v-wide-note', T.overviewSub); game.append(wideNote);
  function overview(on) { if (wide === !!on) return; wide = !!on; if (wide) { closeSheet(); input.clear(); } flag(game, 'wide', wide); onOverview?.(wide); }
  addEventListener('pointerdown', () => { if (wide) overview(false); }, true);
  const banner = makeBanner(layer, (x, y, z) => worldToScreen(x, y, z));
  const peekBody = h('span', 'v-peek-in'), peek = press(h('button', 'v-peek', peekBody), () => { if (tapTime() - closedAt > 600) openSheet(); }); peek.hidden = true; game.append(peek);
  const sheet = makeSheet(game, { getSim, getState: state, onReject: reject, onPreview: preview,
    command: cmd => command(cmd, true),
    onClose: () => { dismissed = sheet.plotId; closeSheet(); },
    onDone: () => { dismissed = sheet.plotId; closeSheet(); } });
  // The one-tap strip: up whenever the hero stands at a site he can build on or at a tower. The sheet covers it.
  const tray = makeTray(game, { getSim, getState: state, onReject: reject, onPreview: (...a) => { if (!sheet.open) preview(...a); }, command: cmd => command(cmd, true),
    onDetail: plot => openSheet(plot), onDone: () => {} });
  game.append(joy);
  const screens = makeScreens(layer, { progress, growth, settings, setting: onSetting, go, buzz, sound: onSound, still: () => reduced.matches, held: () => { const s = state(); return s && !s.run?.practice ? heldWaves(s) - (paid.run === session.run ? paid.waves : 0) : 0; } });
  // 5.1.0 비법: the sim deals, the gate waits for a quiet moment, the field stands still until one is taken.
  const gate = makeGate(); let grown = '', handAt = -1e9, shotAt = -99; // shotAt: a finale's first shot has said its own number, so the sweep it makes says nothing
  // The second half of a double tap on a card must not land on what lies under it. (The stick is free at once: it takes no click.)
  game.addEventListener('click', e => { if (e.detail > 0 && performance.now() - handAt < 260) { e.stopPropagation(); e.preventDefault(); } }, true);
  const draft = makeDraft(layer, { still: () => reduced.matches, slotRect: id => hud.slotRect(id),
    onPick(pick) { const a = command({ type: 'draft', pick }, true); if (a?.ok === false) return false; progress.told('secret'); buzz(BUZZ.tap); return true; },
    onReroll() { const a = command({ type: 'reroll' }, true); if (a?.ok === false) return false; draft.refresh(state()); return true; },
    onGone() { handAt = performance.now(); tray.rest(); },
    first: () => !progress.wasTold('reroll'),
    onShown() { if ((state()?.grow?.rerolls ?? 0) > 1) progress.told('reroll'); overview(false); closeSheet(); input.clear(); banner.queue.drop('level'); } });
  // What lies over the field: a card of screens.js, or the hand.
  const cover = () => screens.screen || (draft.up ? 'draft' : '');
  const input = makeInput(joy, () => !active || !playing || paused || !!cover(), shortcut, e => { if (!active) return; if (draft.up && !screens.screen) draft.key(e); else screens.key(e); }, () => {});
  function deal(s, dt) {
    const d = s.grow?.draft ?? null;
    if (draft.up) { draft.refresh(s); return; }
    if (paused || screens.screen && !risking) return;
    if (d && isBot()) { onCommand({ type: 'draft', pick: 0 }); return; }
    if (!gate.step(d, { risk: risking || !!s.risk, busy: sheet.open || wide || world.speaking() || banner.now?.grade >= 3 || delayed.some(e => e.entry.grade >= 3) }, dt)) return;
    draft.open(s, progress.wasTold('secret') ? s.grow.draft.why === 'level' ? grown : '' : GROW.sub); grown = '';
  }

  // A thumb that rests on the open sheet still moves the hero: a drag that is not a scroll closes the sheet and becomes the stick.
  let touch = null;
  sheet.node.addEventListener('pointerdown', e => { touch = { id: e.pointerId, x: e.clientX, y: e.clientY, list: sheet.scrolls && !!e.target.closest('.v-sheet-body') }; });
  sheet.node.addEventListener('pointermove', e => {
    if (!touch || e.pointerId !== touch.id || !sheet.open) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y; if (Math.hypot(dx, dy) < 24 || touch.list && Math.abs(dy) > Math.abs(dx)) return;
    const { x, y } = touch; touch = null; dismissed = sheet.plotId; closeSheet(); input.grab(e, x, y, layer);
  });
  for (const type of ['pointerup', 'pointercancel']) sheet.node.addEventListener(type, () => { touch = null; });
  // The same for the strip, which stays: he walks off the site and it goes by itself.
  let brush = null;
  tray.node.addEventListener('pointerdown', e => { brush = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  tray.node.addEventListener('pointermove', e => {
    if (!brush || e.pointerId !== brush.id || Math.hypot(e.clientX - brush.x, e.clientY - brush.y) < 18) return;
    const { x, y } = brush; brush = null; tray.drop(); input.grab(e, x, y, layer);
  });
  for (const type of ['pointerup', 'pointercancel']) tray.node.addEventListener(type, () => { brush = null; });

  function command(cmd, quiet = false) {
    if (paused || !playing) return { ok: false, reason: 'phase' };
    const answer = onCommand(cmd);
    if (answer?.ok === false && !quiet) reject(answer.reason);
    return answer;
  }
  function reject(reason) { if (reason === 'money') hud.shake('money'); v5Banner({ grade: 1, again: true, title: rejectWord(reason), tone: 'bad', ms: 1500 }); }
  function call() { const s = state(); if (!(s?.wave.canCall || s?.phase === 'build')) return; const left = s.wave.nextIn ?? s.phaseT, a = command({ type: s.phase === 'build' ? 'ready' : 'callWave' }); if (a?.ok !== false && left > 0 && left < 999) tally.early(left); }
  function honey() {
    const s = state(); if (!s) return;
    // A leader within reach is the pool's first choice, as in the old campaigns; otherwise the sim picks the densest group.
    let best = null, near = 7 * 7;
    for (const e of s.enemies) if (e.boss && e.hp > 0) { const d = (e.x - s.hero.x) ** 2 + (e.z - s.hero.z) ** 2; if (d < near) { near = d; best = e; } }
    command(best ? { type: 'honey', targetId: best.id } : { type: 'honey' });
  }
  // The ring and the links the view draws for the picked card: (plot, family, form) or nothing.
  let previewKey = '';
  function preview(plotId, family, form) { const key = plotId + '/' + family + '/' + form; if (key !== previewKey) { previewKey = key; onPreview?.(plotId == null ? null : { plotId, family, form, range: reach(plotId, family, form) }); } }
  function reach(plotId, family, form) {
    const sim = getSim(), t = towerAt(sim.state, plotId);
    if (!t) return family ? sim.buildOptions(plotId)?.find(o => o.family === family)?.range ?? 0 : 0;
    return (form && sim.towerInfo(t.id)?.evolve?.find(e => e.id === form)?.after?.range) || t.range || 0;
  }
  function side() { onSideShift?.(sheet.open && flat.matches ? Math.round((sheet.node.offsetWidth + sheet.node.offsetLeft) / 2) : 0); }
  function openSheet(plot = site) { if (plot == null) return; const s = state(), first = towerAt(s, plot); dismissed = null; tray.hide(); sheet.show(plot, s, getSim()); peek.hidden = true; flag(game, 'sheet-open', true); side(); if (!first && !plotOf(s, plot)?.shut) lesson('link'); }
  // The strip comes up where the sheet's button was: the rest of a fast double tap must not open the sheet again.
  let closedAt = -1e9;
  function closeSheet() { if (!sheet.open) return; closedAt = performance.now(); sheet.hide(); flag(game, 'sheet-open', false); preview(null, null, null); side(); peekKey = ''; }

  function shortcut(code) {
    if (code.startsWith('Digit')) { (sheet.open || !tray.open ? sheet : tray).pickAt(Number(code.slice(5)) - 1); return; }
    switch (code) {
      case 'KeyQ': case 'KeyE': if (!sheet.open) { if (tray.open && tray.node.dataset.mode === 'tower') tray.pickAt(code === 'KeyQ' ? 0 : 1); break; } if (sheet.node.dataset.mode === 'forms') sheet.pickAt(code === 'KeyQ' ? 0 : 1); break;
      case 'Enter': if (sheet.open) sheet.confirm(); else if (site != null) openSheet(); else call(); break;
      case 'KeyN': call(); break;
      case 'KeyF': honey(); break;
      case 'KeyV': overview(!wide); break;
      case 'Space': command({ type: 'ult' }); break;
      case 'Escape': if (wide) overview(false); else if (sheet.open) { dismissed = sheet.plotId; closeSheet(); } else onMenu({ action: 'pause' }); break;
      case 'KeyP': onMenu({ action: 'pause' }); break;
    }
  }
  // Everything the overlay screens can ask for. main.js owns runs; these are its v5 actions.
  function go(what, n, step = 1) {
    switch (what) {
      case 'play': launch({}, { stage: n }); break;
      // The page was thrown away or left in the middle of a run: on from its last breather.
      case 'continue': { const r = progress.run; if (r) launch({ vary: r.vary, night: Number(r.night) || 0, resumed: true, retry: true, run: r.run ?? null }, { stage: r.stage, seed: r.data.v5.seed, resume: r.data }); break; }
      case 'night': launch({ vary: change(), night: step }, { stage: n }); break;
      // The same board again: it is what was just learned. Last try's towers stand on it as shadows until the first wave.
      case 'again': launch({ ...session, resumed: false, retry: true, ghosts: ghostsOf(state()), run: null }, { same: true }); break;
      case 'retry': launch({ ...session, resumed: true, retry: true, ghosts: ghostsOf(state()) }, { same: true, resume: back?.data }); break;
      case 'anew': launch({ vary: change(), night: session.night }, {}); break;
      case 'stay': stay(); break;
      case 'begin': screens.close(); onCommand({ type: 'skipIntro' }); break;
      case 'resume': onMenu({ action: 'resume' }); break;
      case 'stages': onMenu({ action: 'title', to: 'stages' }); break;
      case 'past': onMenu({ action: 'past' }); break;
      case 'hub': onMenu({ action: 'hub' }); break;
    }
  }
  // D2: a stage that was won comes back changed. The sim deals from (seed, stage, vary); 0 is the first board.
  const change = () => { const k = 1 + Math.floor(Math.random() * 6); return k === session.vary ? k % 6 + 1 : k; };
  const ghostsOf = s => over && s?.phase === 'lost' ? s.towers.map(t => ({ plotId: t.plotId, type: t.type, form: t.form ?? null })) : [];
  // What a run holds is his, however it ends: won, lost, left for another, or thrown away with the page and dropped now. The same run is never paid twice.
  // paid: what a card has said of this run already. banked: written down since, for the page may go any time (every wave of a climb, and whenever the page is hidden); the next card says it.
  let paid = { run: null, waves: 0 }, banked = null;
  function pay(s, more = {}) {
    if (!s || !session.run || s.run?.practice || isBot()) return null;
    const waves = more.waves ?? heldWaves(s), got = growth.finish({ run: session.run, stage: stageOf(s), waves, moon: moonOf(s), resumed: session.resumed, kills: s.grow?.kills ?? 0, sweep: s.grow?.sweep?.best ?? 0, ...more });
    const kept = banked?.run === session.run ? banked : null; banked = null;
    paid = { run: session.run, waves: Math.max(waves, paid.run === session.run ? paid.waves : 0) }; return kept ? { ...got, cones: got.cones + kept.cones, record: got.record || kept.record } : got;
  }
  function bank(s) {
    if (!playing || over || !s || !session.run || s.run?.practice || isBot()) return;
    const waves = heldWaves(s); if (waves <= growth.paidWaves(session.run)) return;
    const got = growth.finish({ run: session.run, stage: stageOf(s), waves, won: !!s.grow?.climb, moon: moonOf(s), resumed: session.resumed, kills: s.grow?.kills ?? 0, sweep: s.grow?.sweep?.best ?? 0 }), was = banked?.run === session.run ? banked : { cones: 0, record: false };
    banked = { run: session.run, cones: was.cones + got.cones, record: was.record || got.record };
  }
  const hiding = () => { if (active && playing && !over && simRef) { keep(simRef.state); bank(simRef.state); } };
  addEventListener('pagehide', hiding); document.addEventListener('visibilitychange', () => { if (document.hidden) hiding(); });
  function leaveRun() { if (!playing || over || !simRef) return; keep(simRef.state); if (heldWaves(simRef.state) > 0) pay(simRef.state); }
  function dropKept(run) { const r = progress.run; if (r?.run && r.run !== run) growth.finish({ run: r.run, stage: r.stage, waves: r.wave - 1, moon: r.night }); progress.dropRun(); }
  // 더 버티기: the won run goes on as it stands.
  function stay() {
    if (onCommand({ type: 'stay' })?.ok === false) return;
    over = false; ending = null; back = null; felled = null; mark = growth.climb(stage); flag(game, 'ending', false); screens.close(); hudAt = sheetAt = 0;
  }
  function launch(next, message) { leaveRun(); next = { ...next, run: next.run ?? newRunKey() }; dropKept(next.run); coming = { ...PLAIN, ...next }; skipBrief = coming.retry; onMenu({ action: 'v5', stage, vary: coming.vary, night: coming.night, ...message }); }
  function reset(s) {
    grown = ''; felled = null; gate.step(null); draft.close(); ending = null; back = null; delayed = []; lost = { at: -9, sum: 0, count: 0 }; doorstepAt = -99; due = null; flag(game, 'ending', false); banner.clear();
    gen = s.gen; simRef = getSim(); stage = stageOf(s); over = false; risking = false; site = null; still = 0; dismissed = null; lastBarn = s.barn.hp; lastMoney = NaN; mark = growth.climb(stage); keeper.reset();
    tally.reset(); hud.reset(); world.reset(); overview(false); closeSheet(); input.clear(); if (session.resumed) keep(s); hudAt = sheetAt = 0; peekKey = ''; peek.hidden = true;
  }
  // The last breather is written down, so a page the phone threw away can go on from it (progress.js makeKeeper: asked many times, written once a point).
  const keeper = makeKeeper(progress); let mark = 0; // mark: the climb's record as it was when this run set out
  function keep(s) { if (!isBot() && !s.run?.practice && simRef) keeper.see(simRef, { night: moonOf(s), run: session.run }); }
  // A retry has read the briefing already.
  function begin(s) { if (isBot()) return; if (skipBrief) { skipBrief = false; onCommand({ type: 'skipIntro' }); } else if (s.phase === 'chapterIntro' && !screens.screen) {
    screens.brief(stage, s);
    if (s.set?.kind === 'fence' && !reduced.matches) v5Banner({ grade: 2, title: '울타리가 낡았다', ms: 900, delay: 800 });
  } }
  // The run is over: the field has its moment first (the view's camera), then the word, then the card from below.
  function finish(s) {
    if (over) return; over = true; draft.close(); overview(false); closeSheet(); input.clear(); peek.hidden = true; delayed = [];
    const climb = s.grow?.climb?.over ? s.grow.climb : null, won = s.phase !== 'lost', last = won && felled && clock - felled.at < 1.2 ? felled : null, night = moonOf(s);
    if (!last || banner.now?.key !== 'down' + last.id) banner.clear();
    flag(game, 'ending', true); const counts = tally.end(s, simRef), plan = reduced.matches || isBot() ? END.still : climb ? END.held : won ? stage === 5 && !session.night ? END.last : END.won : END.lost;
    let show, title = won ? T.won : T.lost, line = won && stage === 5 && !session.night ? '겨울이 와도 된다' : last?.title ?? '', good = won;
    if (climb) {
      // Not a loss: how far it went is the record.
      progress.dropRun(); const was = mark, gain = pay(s, { waves: climb.best, won: true }); title = HOLD.to(climb.best); line = gain?.record ? HOLD.record : ''; good = true;
      show = () => screens.climbEnd(s, stage, counts, { best: climb.best, record: !!gain?.record, was, gain, night });
    } else if (!won) { keep(s); back = getSim().retryPoint?.() ?? null; const gain = pay(s); show = () => screens.lost(s, counts, { map: getSim()?.map ?? s.map, retry: back, gain, stage }); }
    else {
      progress.dropRun(); const real = !s.run?.practice, first = real && !night && !progress.stage(stage), medals = tally.medals(s, session.resumed);
      const fresh = night || !real ? [false, false, false] : progress.win(stage, session.resumed ? 0 : 100 * s.barn.hp / s.barn.maxHp, medals);
      if (night && real && !session.resumed) progress.winNight(stage); // the first moon has its place in the old book too
      const gain = pay(s, { waves: 7, won: true, medals: fresh.filter(Boolean).length });
      show = () => screens.won(s, stage, counts, medals, fresh, { night, moon: !!gain?.moon, resumed: session.resumed, first, gain, stay: !s.grow?.climb });
    }
    ending = { ...plan, t: 0, said: false, show, title, line, tone: good ? 'good' : 'bad' };
  }
  function endTick(dt) {
    if (!ending) return;
    ending.t += dt;
    if (!ending.said && ending.t >= ending.word) { ending.said = true; v5Banner({ grade: 4, kind: 'end', key: 'end', title: ending.title, line: ending.line, tone: ending.tone, ms: (ending.card - ending.word) * 1000 + 100 }); }
    if (ending.t >= ending.card) { const { show } = ending; ending = null; banner.clear(); show(); }
  }
  const skipEnd = () => { if (ending && ending.t >= ending.skip) ending.t = ending.card; };
  layer.addEventListener('pointerdown', skipEnd); addEventListener('keydown', e => { if (active && ending && ['Enter', 'Space', 'Escape'].includes(e.code)) skipEnd(); });
  function offerRisk(offer) {
    if (risking || !offer?.options?.length) return;
    if (isBot()) { const side = offer.options[0].side; onCommand(side ? { type: 'fell', side } : { type: 'risk', pick: 0 }); return; }
    risking = true; overview(false); closeSheet(); input.clear(); due = offer.options.find(o => o.dueWave)?.dueWave ?? null;
    screens.risk(offer, (pick, side) => { const a = onCommand(side ? { type: 'fell', side } : { type: 'risk', pick }); if (a?.ok === false) { reject(a.reason); return false; } risking = false; screens.close(); return true; });
  }

  function handle(events) {
    const s = state(); if (!active || !s) return;
    const cracked = new Set(events.filter(e => e.type === 'bossCrack').map(e => e.id));
    const named = new Set(events.filter(e => e.type === 'evolve' && e.level === 3).map(e => e.towerId)); // the name card says the resonance itself
    for (const e of events) {
      if (e.type === 'reset') { reset(s); continue; }
      if (simRef !== getSim()) reset(s);
      tally.see(e); const sim = getSim();
      const ctx = { named, cracked, retry: session.retry, due, descOf: id => sim.towerInfo(id)?.desc ?? '' };
      switch (e.type) {
        case 'evolve': learned('evolve'); if (e.level === 3 && !s.run?.practice) progress.meet(e.form, s.towers.find(t => t.id === e.towerId)?.reso ? 2 : 1); break;
        case 'resonance': { const t = s.towers.find(t => t.id === e.towerId); if (e.on && t?.form && !s.run?.practice) progress.meet(t.form, 2); break; }
        case 'build': if (s.towers.length >= 2) learned('first'); if (stage === 1 && s.towers.length === 2) lesson('joined', true); break;
        case 'thief': lesson('thief'); break;
        case 'sackBack':
          if (e.by === 'hero') { ctx.doorstepRest = clock - doorstepAt < DOORSTEP_REST; if ((e.left ?? 99) <= 3 && !ctx.doorstepRest) doorstepAt = clock; }
          if (e.spilled > 0) { hud.shake('barn'); lesson('spill'); } break;
        case 'sackLost': lost = clock - lost.at < LOST_TOGETHER ? { at: clock, sum: lost.sum + (e.value ?? 0), count: lost.count + 1 } : { at: clock, sum: e.value ?? 0, count: 1 }; ctx.lostSum = lost.sum; ctx.lostCount = lost.count; hud.shake('barn'); break;
        case 'bossLeak': hud.shake('barn'); break;
        case 'spawn': if (e.elite && !e.boss && !progress.wasTold('crown')) lesson('crown'); else if (e.elite || e.boss) lesson('hide'); break;
        case 'bossTell': hud.tell(e, s); world.tell(e, s); break;
        case 'bossOpen': hud.untell(e.id); world.untell(e.id); break;
        case 'bossDown': world.untell(e.id); felled = { id: e.id, title: momentOf(e, s, ctx)?.title ?? '', at: clock }; break;
        case 'riskOffer': offerRisk(s.risk ?? e); break;
        case 'riskTaken': risking = false; if (screens.screen === 'risk') screens.close(); break;
        case 'honeyReady': buzz(BUZZ.tap); break;
        case 'heroLevel': hud.levelUp(s); grown = levelLine(e); break;
        case 'draftTaken': hud.refresh(s); hud.took(e.id); break;
        case 'secret': hud.flash(e.id); break;
        case 'streak': hud.streakStep(e); break;
        case 'sweep': if (e.tier >= 2 && clock - shotAt > .9) world.burst({ x: e.x, z: e.z, rank: e.tier, title: (e.tier === 3 ? GROW.clean : GROW.wipe)(e.count) }); if (e.tier === 3) buzz(BUZZ.roll); break;
        case 'debut': { // a finale's first shot is worth its words even when it lands off the screen: there the banner says them
          shotAt = clock; buzz(BUZZ.roll); const name = formName(e.form) ?? '', count = e.count > 0 ? GROW.once(e.count) : '';
          if (e.count > 0 && world.onScreen(e.x, e.z)) world.burst({ x: e.x, z: e.z, rank: e.count >= 15 ? 3 : 2, over: name, title: count }); else v5Banner({ grade: 2, key: 'debut' + e.towerId, title: name + '의 첫 발', line: count, tone: 'good', ms: 1600 });
          break;
        }
        case 'rushComing': world.rush(e, sim); break;
      }
      v5Banner(momentOf(e, s, ctx));
    }
  }
  // The strip that says what stands beside the hero, and opens the sheet.
  function drawPeek(s, sim) {
    const t = towerAt(s, site), p = plotOf(s, site), here = !!p && !sheet.open && !screens.screen && !paused && !wide && !isBot();
    if (here && (t || p.open !== false && !p.shut)) { tray.show(site, s, sim); tray.refresh(s, sim); } else tray.hide();
    flag(game, 'tray-open', tray.open); if (tray.open) game.style.setProperty('--tray', tray.node.offsetHeight + 'px');
    const on = !!p && !!p.shut && !t && !sheet.open && !cover(); flag(game, 'peek-on', on);
    // The first stage teaches in one order: two sites, the line between them, then what stands on it.
    if (t && (stage !== 1 || s.towers.length >= 2)) { if (sim.towerInfo(t.id)?.evolve?.some(e => e.ok)) lesson('evolve'); }
    // From the very first tower on: the leader who stands by it does not throw, and one tower alone holds nothing.
    if (t && s.hero.boost === t.id && (stage !== 1 || s.towers.length >= 2 || s.phase === 'wave')) lesson('boost');
    visible(peek, on); if (!on) { peekKey = ''; return; }
    if (p.shut && !t) {
      const row = ROLL[p.shut], ready = !!row && s.set?.state === 'ready', key = 'shut' + p.shut + ready; if (key === peekKey) return; peekKey = key;
      flag(peek, 'can', ready); flag(peek, 'boost', false); peekBody.replaceChildren(pic(glyph(row ? p.shut : 'lock')), h('span', 'v-peek-text', h('b', '', row?.name ?? shutOf(p.shut).name)), h('em', '', ready ? row.act : T.look)); return;
    }
  }
  // A moment that waits for the view's own beat (the flash of an evolution).
  function later(dt) { if (!delayed.length) return; const ready = delayed.filter(d => (d.left -= dt) <= 0); if (ready.length) { delayed = delayed.filter(d => d.left > 0); for (const d of ready) v5Banner(d.entry); } }
  // What was made in the workshop since the last run is said once, as the run it first serves begins.
  function news() {
    if (session.resumed || isBot()) return;
    const worn = growth.worn, fresh = growth.made.filter(id => !progress.wasTold('made-' + id) && (!WEARS.includes(id) || worn.includes(id))); if (!fresh.length) return;
    for (const id of fresh) progress.told('made-' + id);
    const rows = fresh.map(id => SHOP_ITEMS[id]); v5Banner({ grade: 1, key: 'made', title: SHOP.fresh(rows[0].name, rows.length), line: rows.length > 1 ? rows.slice(0, 3).map(r => r.name).join(', ') : rows[0].text, tone: 'good', ms: 3000 });
  }
  // The first minute of the first stage (E2): two towers on the three sites by the first bend.
  function guided(s) { if (stage !== 1 || s.phase !== 'build' || s.towers.length >= 2 || progress.stage(1) || session.retry) return false; lesson('first'); return true; }
  function update(s, dt) {
    if (!active || !s) return;
    const sim = getSim(); if (!sim) return;
    if (simRef !== sim || gen !== s.gen) reset(s);
    clock += dt;
    if (s.phase === 'chapterIntro') { begin(s); later(dt); flag(banner.node, 'muted', false); banner.tick(dt); game.classList.add('intro'); return; }
    if (game.classList.contains('intro')) { game.classList.remove('intro'); if (screens.screen === 'brief') screens.close(); news(); if (s.night) v5Banner({ grade: 1, key: 'night', title: NIGHT[stage - 1], line: moonOf(s) > 1 ? MOON_WORDS[moonOf(s) - 1] + '. 이 밤 내내' : '이 밤 내내', tone: 'bad', ms: 3000 }); }
    if (s.phase === 'lost' || s.phase === 'victory' || s.phase === 'chapterClear') { if (!over) { hud.refresh(s); finish(s); } endTick(dt); banner.tick(dt); return; }
    if (s.risk?.options && !s.risk.taken && s.risk.pick == null && !risking && !paused && !draft.up) offerRisk(s.risk);
    deal(s, dt);
    // The site the hero stands at. An empty one opens its sheet once he has stopped there; a tower's strip waits for a tap, because standing beside a
    // tower is also how the hero pushes it.
    // (What can be rolled is larger than its site: the sim rolls it from the same 2.6 m, sim/v5-set.js ROLL_REACH.)
    const at = s.hero.padPlotId ?? s.plots.find(p => p.shut && p.towerId == null && Math.hypot(p.x - s.hero.x, p.z - s.hero.z) < 2.6)?.id ?? null;
    if (at !== site) { site = at; still = 0; if (dismissed !== at) dismissed = null; if (sheet.open && sheet.plotId !== at) closeSheet(); }
    // What was just rolled is watched, not built over: its sheet waits until he has stepped off and come back.
    if (rolling && s.set?.state !== rolling) { if (s.set?.state === 'rolling' || s.set?.state === 'gone') { dismissed = site; closeSheet(); } }
    rolling = s.set?.state;
    const moving = Math.hypot(input.move.x, input.move.z) > .05; if (moving && wide) overview(false); still = moving ? 0 : still + dt;
    if (site != null && !sheet.open && !paused && !isBot() && !cover() && dismissed !== site && still > SETTLE && !towerAt(s, site) && ROLL[plotOf(s, site)?.shut] && s.set?.state === 'ready') openSheet();
    if (clock >= hudAt) { hudAt = clock + .1; keep(s); if (s.grow?.climb) bank(s); hud.refresh(s); world.mark(s, sim, tray.open ? tray : sheet, { sites: guided(s) ? FIRST_SITES : [], last: s.phase === 'build' || (s.wave.latestIndex ?? -1) < 0 || session.resumed && s.phase !== 'wave' ? session.ghosts : [] }); drawPeek(s, sim); }
    if (sheet.open && clock >= sheetAt) { sheetAt = clock + .15; sheet.refresh(s, sim); }
    if (lastBarn != null && s.barn.hp > lastBarn + .01) hud.gain();
    lastBarn = s.barn.hp;
    // A card over the field holds the news back.
    const covered = !!cover(); flag(banner.node, 'muted', covered);
    if (!covered) { later(dt); flag(game, 'naming', banner.tick(dt)?.grade === 3); } hud.tick(s, dt);
    if (!paused) world.frame(s, layer.clientWidth, layer.clientHeight, box, !covered && !flat.matches && banner.now?.grade >= 2 ? box.top + 100 : 0, !covered && /^open/.test(banner.now?.key ?? ''));
  }
  // A phone that lies down: there the words stand beside the rows ahead, not under them.
  const flat = matchMedia('(max-height:500px) and (orientation:landscape)');
  function measure() {
    if (!active || !playing) return;
    const height = layer.clientHeight, end = n => n.hidden ? 0 : n.offsetTop + n.offsetHeight, boss = end(hud.boss), low = sheet.open && !flat.matches ? sheet.node.offsetTop : tray.open ? tray.node.offsetTop : height - 84;
    box.top = Math.max(66, boss, end(hud.next)) + 8; layer.style.setProperty('--under', box.top + 'px'); layer.style.setProperty('--boss', boss ? boss + 8 + 'px' : '0px');
    // The row of what comes next may run under the words in the middle: two rows between waves, long numbers lying down.
    layer.style.setProperty('--next', !hud.next.hidden && hud.next.offsetLeft + hud.next.offsetWidth > layer.clientWidth / 2 - 80 ? end(hud.next) + 4 + 'px' : '0px'); box.bottom = Math.max(box.top + 80, low - 8);
    box.streak = end(hud.streak); box.streakTop = hud.streak.hidden ? 0 : hud.streak.offsetTop;
    // What a tower's sign must not lie under: the row of what comes, the leaders, the call button, the leader's ring and his 비법, the skills.
    const at = layer.getBoundingClientRect(); box.kept = hud.solid.filter(n => !n.hidden).map(n => { const r = n.getBoundingClientRect(); return [r.left - at.left, r.top - at.top, r.right - at.left, r.bottom - at.top]; }).filter(r => r[2] > r[0]);
    // A word over a place keeps off the skills: they stand on the strip on a phone held upright, beside it on one that lies down.
    box.words = Math.max(box.top + 80, flat.matches ? box.bottom - 6 : Math.min(box.bottom, (tray.open ? tray.node.offsetTop : height) - 98));
  }
  let measured = -1;
  function show(on) { active = on; layer.hidden = !on; flag(root, 'v5', on); flag(document.documentElement, 'v5', on); if (!on) { input.clear(); closeSheet(); tray.hide(); } }
  return {
    move: input.move, progress, growth,
    get active() { return active; }, get screen() { return cover(); }, get stage() { return stage; },
    get wide() { return wide; },
    // The run's speed: the sheet slows it, a waiting choice stops it. It eases, so opening the sheet does not jerk.
    timeScale(dt = .016) {
      if (!active || !playing) return 1;
      if (risking || draft.up) return pace = 0;
      const want = sheet.open || wide ? SHEET_PACE : 1; pace += (want - pace) * Math.min(1, dt * 14); if (Math.abs(want - pace) < .01) pace = want; flag(game, 'slow', want < 1); return pace;
    },
    // { grade, title, line, tone, ms }: the one text channel of the field (V5-DIRECTION I). True when it is up or waits its turn.
    v5Banner,
    // A run that waits: a card that wants an answer, or its last moment before the card.
    get waiting() { return draft.up || !!screens.screen && !['pause', 'sure'].includes(screens.screen) || !!ending; },
    showTitle(to = 'title') { leaveRun(); playing = false; draft.close(); session = PLAIN; ending = null; banner.clear(); paused = false; simRef = null; show(true); game.hidden = true; closeSheet(); progress.reload(); growth.reload(); to === 'stages' ? screens.stages() : screens.title(); },
    start() { session = coming ?? PLAIN; coming = null; banked = null; paid = { run: session.run, waves: growth.paidWaves(session.run) }; show(true); playing = true; paused = false; pace = 1; screens.close(); game.hidden = false; },
    leave() { playing = false; draft.close(); screens.close(); show(false); },
    setPaused(on) { if (!playing || paused === !!on) return; paused = !!on; if (paused) { overview(false); input.clear(); if (!screens.screen) screens.pause(moonRules(stage, moonOf(state())), state()?.grow?.held ?? null); } else if (screens.screen === 'pause' || screens.screen === 'sure') screens.close(); },
    handle, update,
    measure() { const now = performance.now(); if (now - measured < 200) return; measured = now; measure(); },
    say, reject, session: () => session,
  };
}
