// 5.0.0 the v5 player's screens (docs/V5.md §4-5). They live in their own layer inside #ui and share nothing with the old campaigns' HUD but the settings,
// the animals' drawings and the joystick: while #ui wears `v5` the old layer is not shown and takes no keys. main.js drives them exactly as it drives
// ui/index.js: handle(events), update(state, dt), measure(), setPaused(on), move, plus timeScale() (0.25 while the sheet is open, 0 while a choice waits).
import '../v5.css';
import { h } from './dom.js';
import { makeInput } from '../input.js';
import { makeHud } from './hud.js';
import { makeSheet, steps } from './sheet.js';
import { makeWorldLayer } from './world.js';
import { makeScreens } from './screens.js';
import { tapTime } from './spend.js';
import { makeProgress } from './progress.js';
import { makeTally } from './tally.js';
import { T, LESSONS, enemyWord, is, rejectWord, ROMAN } from './text.js';
import { FORMS, formName, nameOfFamily } from './recipes.js';
import { evolveRows, plotOf, stageOf, towerAt } from './model.js';
import { pic, press, label, visible, flag, rebuild } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
export { setFormArt } from './glyphs.js';

export const SHEET_PACE = .25;
// How long the hero stands on an empty site, still, before its sheet opens by itself.
const SETTLE = .22;

export function createV5(root, { settings, onSetting, onCommand, onMenu, getSim, worldToScreen, onPreview, onSideShift, isBot = () => false, disabled = false }) {
  const layer = h('div', 'v-root'); layer.hidden = true;
  const game = h('div', 'v-game'), joy = h('div', 'v-joy', h('i')); joy.hidden = true; game.hidden = true;
  layer.append(game); root.append(layer);
  const progress = makeProgress({ disabled }), tally = makeTally();
  let active = false, playing = false, paused = false, stage = 1, simRef = null, gen = null, over = false, risking = false, skipBrief = false, pace = 1;
  let site = null, still = 0, dismissed = null, clock = 0, hudAt = 0, sheetAt = 0, box = { top: 60, bottom: 600 }, lastBarn = null, lastMoney = NaN, peekKey = '';
  const state = () => getSim()?.state ?? null;
  const say = (...a) => hud.say(...a);
  const lesson = id => { if (!progress.told(id)) say(...LESSONS[id], 'lesson', 3.6); };

  const hud = makeHud(game, { onPause: () => onMenu({ action: 'pause' }), onCall: call, onHoney: honey, onLog: () => command({ type: 'ult' }) });
  const world = makeWorldLayer(game, worldToScreen);
  const peekBody = h('span', 'v-peek-in'), peek = press(h('button', 'v-peek', peekBody), () => { if (tapTime() - closedAt > 600) openSheet(); }); peek.hidden = true; game.append(peek);
  const sheet = makeSheet(game, { getSim, getState: state, onReject: reject, onPreview: preview,
    command: cmd => command(cmd, true),
    onClose: () => { dismissed = sheet.plotId; closeSheet(); },
    onDone: () => { dismissed = sheet.plotId; closeSheet(); } });
  game.append(joy);
  const screens = makeScreens(layer, { progress, settings, setting: onSetting, go });
  const input = makeInput(joy, () => !active || !playing || paused || !!screens.screen, shortcut, e => { if (active) screens.key(e); }, () => {});

  function command(cmd, quiet = false) {
    if (paused || !playing) return { ok: false, reason: 'phase' };
    const answer = onCommand(cmd);
    if (answer?.ok === false && !quiet) reject(answer.reason);
    return answer;
  }
  function reject(reason) { if (reason === 'money') hud.shake('money'); say(rejectWord(reason), '', 'bad', 1.6); }
  function call() { const s = state(); if (s?.wave.canCall || s?.phase === 'build') command({ type: s.phase === 'build' ? 'ready' : 'callWave' }); }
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
  function side() { onSideShift?.(sheet.open && matchMedia('(max-height:500px) and (orientation:landscape)').matches ? Math.round((sheet.node.offsetWidth + sheet.node.offsetLeft) / 2) : 0); }
  function openSheet(plot = site) { if (plot == null) return; const s = state(), first = towerAt(s, plot); dismissed = null; sheet.show(plot, s, getSim()); peek.hidden = true; flag(game, 'sheet-open', true); side(); if (!first) lesson('link'); }
  // The strip comes up where the sheet's button was: the rest of a fast double tap must not open the sheet again.
  let closedAt = -1e9;
  function closeSheet() { if (!sheet.open) return; closedAt = performance.now(); sheet.hide(); flag(game, 'sheet-open', false); preview(null, null, null); side(); peekKey = ''; }

  function shortcut(code) {
    if (code.startsWith('Digit')) { if (!sheet.open) openSheet(); sheet.pickAt(Number(code.slice(5)) - 1); return; }
    switch (code) {
      case 'KeyQ': case 'KeyE': if (!sheet.open) openSheet(); if (sheet.node.dataset.mode === 'forms') sheet.pickAt(code === 'KeyQ' ? 0 : 1); break;
      case 'Enter': if (sheet.open) sheet.confirm(); else if (site != null) openSheet(); else call(); break;
      case 'KeyN': call(); break;
      case 'KeyF': honey(); break;
      case 'Space': command({ type: 'ult' }); break;
      case 'Escape': if (sheet.open) { dismissed = sheet.plotId; closeSheet(); } else onMenu({ action: 'pause' }); break;
      case 'KeyP': onMenu({ action: 'pause' }); break;
    }
  }
  // Everything the overlay screens can ask for. main.js owns runs; these are its v5 actions.
  function go(what, n) {
    switch (what) {
      case 'play': skipBrief = false; onMenu({ action: 'v5', stage: n }); break;
      case 'again': skipBrief = true; onMenu({ action: 'v5', stage }); break;
      case 'begin': screens.close(); onCommand({ type: 'skipIntro' }); break;
      case 'resume': onMenu({ action: 'resume' }); break;
      case 'stages': onMenu({ action: 'title', to: 'stages' }); break;
      case 'past': onMenu({ action: 'past' }); break;
      case 'hub': onMenu({ action: 'hub' }); break;
    }
  }
  function reset(s) {
    gen = s.gen; simRef = getSim(); stage = stageOf(s); over = false; risking = false; site = null; still = 0; dismissed = null; lastBarn = s.barn.hp; lastMoney = NaN;
    tally.reset(); hud.reset(); world.reset(); closeSheet(); input.clear(); hudAt = sheetAt = 0; peekKey = ''; peek.hidden = true;
  }
  // A retry has read the briefing already.
  function begin(s) { if (skipBrief) { skipBrief = false; onCommand({ type: 'skipIntro' }); } else if (s.phase === 'chapterIntro' && !screens.screen) screens.brief(stage, s); }
  function finish(s) {
    if (over) return; over = true; closeSheet(); input.clear(); peek.hidden = true;
    const counts = tally.end(s, simRef);
    if (s.phase === 'lost') { screens.lost(s, counts); return; }
    const medals = tally.medals(s), fresh = s.run?.practice ? [false, false, false] : progress.win(stage, 100 * s.barn.hp / s.barn.maxHp, medals);
    screens.won(s, stage, counts, medals, fresh);
  }
  function offerRisk(offer) {
    if (risking) return; risking = true; closeSheet(); input.clear();
    screens.risk(offer, pick => { const a = onCommand({ type: 'risk', pick }); if (a?.ok === false) { reject(a.reason); return false; } risking = false; screens.close(); return true; });
  }

  function handle(events) {
    const s = state(); if (!active || !s) return;
    let hit = false;
    const named = new Set(events.filter(e => e.type === 'evolve' && e.level === 3).map(e => e.towerId)); // the name card says the resonance itself
    for (const e of events) {
      if (e.type === 'reset') { reset(s); continue; }
      if (simRef !== getSim()) reset(s);
      tally.see(e);
      switch (e.type) {
        case 'evolve': world.nameCard(e, s.towers.find(t => t.id === e.towerId)?.reso ?? false); break;
        case 'resonance': { const t = s.towers.find(t => t.id === e.towerId); if (t && !e.on) say((formName(t.form) ?? nameOfFamily(t.type)) + ' ' + T.resoRest, '짝이 사라졌다', 'bad'); else if (t && !named.has(t.id)) say((formName(t.form) ?? nameOfFamily(t.type)) + ' ' + T.reso, FORMS[t.form]?.reso ?? '', 'good', 3); break; }
        case 'thief': lesson('thief'); break;
        case 'sackBack': hud.gain(); break;
        case 'sackLost': say('자루를 뺏겼다', '곳간 -' + Math.round(e.value), 'bad', 1.8); hit = true; break;
        case 'bossLeak': say(is(enemyWord(e.enemy)) + ' 곳간을 물었다', '곳간 -' + Math.round(e.bite), 'bad', 2.6); hit = true; break;
        case 'spawn': if (e.boss) say(enemyWord(e.enemy), '대장이 들어온다', 'bad', 2.8); break;
        case 'riskOffer': offerRisk(e); break;
        case 'riskTaken': risking = false; if (screens.screen === 'risk') screens.close(); break;
        case 'callEarly': if (e.bonus) say('일찍 불렀다', '도토리 +' + e.bonus, 'good', 1.6); break;
        case 'reject': break; // answered where the tap was
      }
    }
    if (hit) { hud.shake('barn'); if (settings.flash) hud.hurt(); }
  }
  // The strip that says what stands beside the hero, and opens the sheet.
  function drawPeek(s, sim) {
    const t = towerAt(s, site), p = plotOf(s, site), on = !!p && p.open !== false && !sheet.open && !screens.screen;
    visible(peek, on); if (!on) { peekKey = ''; return; }
    const info = t && sim.towerInfo(t.id), rows = info ? evolveRows(info, s.money) : [], can = rows.some(r => r.ok), cheap = rows.length ? Math.min(...rows.map(r => r.cost)) : 0;
    const boost = t && s.hero.boost === t.id, key = [site, t?.id, t?.level, t?.form, can, boost, cheap, info?.resonance?.active].join('/');
    if (can) lesson('evolve'); if (boost) lesson('boost');
    if (key === peekKey) return; peekKey = key;
    flag(peek, 'can', can || !t); flag(peek, 'boost', !!boost);
    peekBody.replaceChildren(pic(t ? towerArt(t.type, t.form) : glyph('up')), h('span', 'v-peek-text', h('b', '', t ? formName(t.form) ?? nameOfFamily(t.type) : p.high ? '고지' : T.build), t ? steps(t.level) : h('small', '', p.high ? '사거리 ×1.35' : '')),
      ...(boost ? [h('small', 'v-peek-boost', '×1.3')] : []), h('em', '', !t ? T.buildHere : can ? T.evolve : t.level === 3 ? T.look : rows.length ? T.evolve + ' ' + cheap : T.look));
  }
  function update(s, dt) {
    if (!active || !s) return;
    const sim = getSim(); if (!sim) return;
    if (simRef !== sim || gen !== s.gen) reset(s);
    clock += dt;
    if (s.phase === 'chapterIntro') { begin(s); game.classList.add('intro'); return; }
    if (game.classList.contains('intro')) game.classList.remove('intro');
    if (s.phase === 'lost' || s.phase === 'victory' || s.phase === 'chapterClear') { if (!over) { hud.refresh(s); finish(s); } return; }
    if (s.risk?.options && !s.risk.taken && s.risk.pick == null && !risking && !paused) offerRisk(s.risk);
    // The site the hero stands at. An empty one opens its sheet once he has stopped there; a tower's strip waits for a tap, because standing beside a
    // tower is also how the hero pushes it.
    const at = s.hero.padPlotId ?? null;
    if (at !== site) { site = at; still = 0; if (dismissed !== at) dismissed = null; if (sheet.open && sheet.plotId !== at) closeSheet(); }
    const moving = Math.hypot(input.move.x, input.move.z) > .05; still = moving ? 0 : still + dt;
    if (site != null && !sheet.open && !paused && !isBot() && !screens.screen && dismissed !== site && still > SETTLE && !towerAt(s, site) && plotOf(s, site)?.open !== false) openSheet();
    if (clock >= hudAt) { hudAt = clock + .1; hud.refresh(s); world.mark(s, sim, sheet); drawPeek(s, sim); }
    if (sheet.open && clock >= sheetAt) { sheetAt = clock + .15; sheet.refresh(s, sim); }
    if (lastBarn != null && s.barn.hp > lastBarn + .01) hud.gain();
    lastBarn = s.barn.hp;
    hud.tick(s, dt); world.tick(dt);
    if (!paused) world.frame(s, layer.clientWidth, layer.clientHeight, box);
  }
  function measure() {
    if (!active || !playing) return;
    const height = layer.clientHeight, top = hud.call.parentElement, low = sheet.open && !matchMedia('(max-height:500px) and (orientation:landscape)').matches ? sheet.node.offsetTop : height - 84;
    box.top = (top.hidden ? 66 : top.offsetTop + top.offsetHeight) + 8; box.bottom = Math.max(box.top + 80, low - 8);
  }
  let measured = -1;
  function show(on) { active = on; layer.hidden = !on; flag(root, 'v5', on); flag(document.documentElement, 'v5', on); if (!on) { input.clear(); closeSheet(); } }
  return {
    move: input.move, progress,
    get active() { return active; }, get screen() { return screens.screen; }, get stage() { return stage; },
    // The run's speed: the sheet slows it, a waiting choice stops it. It eases, so opening the sheet does not jerk.
    timeScale(dt = .016) {
      if (!active || !playing) return 1;
      if (risking) return pace = 0;
      const want = sheet.open ? SHEET_PACE : 1; pace += (want - pace) * Math.min(1, dt * 14); if (Math.abs(want - pace) < .01) pace = want; flag(game, 'slow', want < 1); return pace;
    },
    showTitle(to = 'title') { playing = false; paused = false; simRef = null; show(true); game.hidden = true; closeSheet(); progress.reload(); to === 'stages' ? screens.stages() : screens.title(); },
    start() { show(true); playing = true; paused = false; pace = 1; screens.close(); game.hidden = false; },
    leave() { playing = false; screens.close(); show(false); },
    setPaused(on) { if (!playing || paused === !!on) return; paused = !!on; if (paused) { input.clear(); if (!screens.screen) screens.pause(); } else if (screens.screen === 'pause' || screens.screen === 'sure') screens.close(); },
    handle, update,
    measure() { const now = performance.now(); if (now - measured < 200) return; measured = now; measure(); },
    say, reject,
  };
}
