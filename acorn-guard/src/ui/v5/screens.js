// The v5 screens over (or instead of) the field: title, stage select, the two-line briefing, the risk cards, pause and settings, the win and the loss.
import { h, pic, press, flag, won } from './dom.js';
import { glyph } from './glyphs.js';
import { T, STAGES, STAGE_COUNT, MEDALS, THREAT, enemyWord, lossLines, winLines, roadWord } from './text.js';
import { face } from './hud.js';
import { barnShown } from './model.js';
import { PLAY_LAND } from '../../site.js';

const TAP = 350; // a tap this soon after a screen opened belongs to the one before it
const medalRow = (got, fresh = null, cls = '') => { const n = h('span', 'v-medals ' + cls); [0, 1, 2].forEach(i => n.append(h('i', (got?.[i] ? 'on' : '') + (fresh?.[i] ? ' new' : ''), pic(glyph('medal'))))); n.setAttribute('role', 'img'); n.setAttribute('aria-label', '메달 ' + (got?.filter(Boolean).length ?? 0) + '개'); return n; };
const threatRow = st => h('span', 'v-threats', ...st.threats.map(t => { const n = h('span', 'v-threat', pic(glyph(t)), THREAT[t]); return n; }), ...st.bosses.map(b => face(b, null, 'boss')));

export function makeScreens(root, api) {
  const { progress, settings, setting, go } = api;
  const node = h('div', 'v-over'); node.hidden = true; node.dataset.widget = ''; root.append(node);
  let screen = '', openedAt = -1e9, before = null;
  const guard = fn => e => { if (performance.now() - openedAt < TAP && e.detail > 0) return; fn(e); };
  const button = (text, fn, cls = '', ...more) => press(h('button', 'v-btn ' + cls, h('span', '', text), ...more), guard(fn));
  function open(name, title, ...kids) {
    if (!screen) before = document.activeElement;
    const same = screen === name; screen = name; openedAt = same ? openedAt : performance.now(); node.dataset.screen = name;
    const panel = h('div', 'v-panel vp-' + name, ...kids); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', title); panel.tabIndex = -1;
    node.replaceChildren(panel); node.hidden = false; panel.focus({ preventScroll: true });
  }
  function close() {
    if (!screen) return;
    screen = ''; node.hidden = true; node.replaceChildren(); node.dataset.screen = '';
    if (before?.isConnected) before.focus?.({ preventScroll: true }); before = null;
  }
  // ---- outside a run
  function title() {
    const next = progress.next, done = progress.started;
    open('title', T.game,
      h('div', 'v-mast', h('span', 'v-crest', pic(glyph('acorn'))), h('h1', '', h('span', '', '도토리'), h('span', '', '수비대')), h('small', '', '해질녘의 공성전')),
      h('nav', 'v-title-nav',
        button(done ? '이어서 지킨다' : T.start, () => done ? stages() : go('play', 1), 'main', h('small', '', next + ' ' + STAGES[next - 1].name)),
        h('div', 'v-row', button(T.past, () => go('past'), 'quiet'), button(T.settings, () => options(title), 'quiet')),
        PLAY_LAND && button('play land', () => go('hub'), 'quiet slim')),
      done && h('span', 'v-title-medals', pic(glyph('medal')), progress.medals + '/' + STAGE_COUNT * 3), h('small', 'v-version', 'v' + (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '')));
  }
  function stages() {
    const list = h('div', 'v-stages');
    STAGES.forEach((st, i) => {
      const n = i + 1, row = progress.stage(n), can = progress.open(n);
      const b = press(h('button', 'v-stage-card' + (can ? '' : ' locked') + (n === progress.next && !row ? ' next' : ''), h('b', 'v-no', String(n)),
        h('span', 'v-stage-in', h('b', 'v-name', st.name), h('small', '', can ? st.brief[1] : T.locked), can && threatRow(st)),
        can ? h('span', 'v-stage-end', medalRow(row?.medals), row && h('small', '', T.best(row.barn))) : pic(glyph('lock'), 'v-lock')), guard(() => { if (can) go('play', n); }));
      if (!can) b.setAttribute('aria-disabled', 'true');
      b.dataset.stage = n; list.append(b);
    });
    open('stages', T.stages, h('header', 'v-panel-head', button('', title, 'icon back', pic(glyph('back'))), h('h2', '', T.stages)), list);
    node.querySelector('.back').setAttribute('aria-label', T.back);
  }
  // ---- in a run
  function brief(n, s) {
    const st = STAGES[n - 1], row = progress.stage(n);
    const goals = h('ul', 'v-goals', ...MEDALS(n).map((m, i) => h('li', row?.medals[i] ? 'on' : '', pic(glyph('medal')), m)));
    open('brief', st.name, h('small', 'v-over-line', n + ' 스테이지'), h('h2', 'v-name', st.name), h('p', 'v-brief', st.brief[0], h('br'), st.brief[1]), threatRow(st), goals, button(T.start, () => go('begin'), 'main'));
  }
  // One of two cards. options: [{title?, text?, enemies|groups: [{enemy, count, path}], reward: {kind, value} | text}]; the plain road has neither.
  function risk(offer, onPick) {
    const options = offer?.options ?? offer ?? []; let done = false;
    const cards = options.map((o, i) => {
      const extra = o.enemies ?? o.groups ?? o.extra ?? [], pays = o.rewardText ?? rewardWord(o.reward), plain = !extra.length && !pays;
      const b = press(h('button', 'v-risk-card' + (plain ? ' safe' : ' hot'), h('b', 'v-name', o.title ?? o.name ?? (plain ? T.safe : T.more)),
        plain ? h('p', '', o.text ?? T.safeText) : h('span', 'v-risk-list', ...extra.map(x => h('span', '', face(x.enemy ?? x.id, null), h('b', '', enemyWord(x.enemy ?? x.id) + ' ' + (x.count ?? 1) + '마리'), (x.path ?? x.pathId) && h('small', '', roadWord(x.path ?? x.pathId) + '쪽 길')))),
        !plain && o.text ? h('p', '', o.text) : null,
        pays ? h('span', 'v-reward', h('small', '', T.reward), h('b', '', pays)) : null), guard(() => { if (done) return; done = true; if (onPick(i) === false) done = false; }));
      return b;
    });
    open('risk', T.risk, h('h2', '', T.risk), h('p', 'v-sub', T.riskSub), h('div', 'v-risk-cards', ...cards));
  }
  function rewardWord(r) {
    if (!r) return '';
    if (typeof r === 'string') return r;
    const n = r.value ?? r.amount ?? r.money ?? r.discount;
    return r.kind === 'discount' || r.discount != null ? '다음 진화 -' + Math.round(n <= 1 ? n * 100 : n) + '%' : '도토리 ' + won(n ?? 0);
  }
  function toggles() {
    const row = (key, name) => { const b = press(h('button', 'v-toggle', h('span', '', name), h('i')), () => { setting(key, !settings[key]); flag(b, 'on', settings[key]); b.setAttribute('aria-pressed', String(!!settings[key])); });
      flag(b, 'on', settings[key]); b.setAttribute('aria-pressed', String(!!settings[key])); return b; };
    return h('div', 'v-toggles', row('sound', T.sound), row('music', T.music), row('shake', T.shake), row('flash', T.flash));
  }
  function options(back) { open('options', T.settings, h('h2', '', T.settings), toggles(), button(T.back, back, 'main')); }
  function pause() {
    open('pause', T.paused, h('h2', '', T.paused), button(T.goOn, () => go('resume'), 'main'), toggles(), h('div', 'v-row', button(T.again, () => sure(T.again, 'again'), 'quiet'), button(T.leave, () => sure(T.leave, 'stages'), 'quiet')));
  }
  function sure(name, action) { open('sure', name, h('h2', '', name), h('p', 'v-sub', '이 판은 여기서 끝난다'), button(name, () => go(action), 'danger'), button(T.back, pause, 'quiet')); }
  function lost(s, tally) {
    const lines = lossLines(tally);
    open('lost', T.lost, h('small', 'v-over-line', '웨이브 ' + tally.wave + '/' + (s.wave.total || 7)), h('h2', 'v-name', T.lost),
      h('div', 'v-why', ...(lines.length ? lines : ['막판에 밀렸다']).map(x => h('p', '', x))), button(T.retry, () => go('again'), 'main'), button(T.toStages, () => go('stages'), 'quiet'));
  }
  function wonCard(s, n, tally, medals, fresh) {
    open('won', T.won, h('small', 'v-over-line', n + ' ' + STAGES[n - 1].name), h('h2', 'v-name', T.won), medalRow(medals, fresh, 'big'),
      h('ul', 'v-goals', ...MEDALS(n).map((m, i) => h('li', medals[i] ? 'on' : '', pic(glyph('medal')), m, fresh[i] && h('em', '', T.newMedal)))),
      h('div', 'v-why good', h('p', '', '곳간 ' + barnShown(s) + '/' + s.barn.maxHp), ...winLines(tally).map(x => h('p', '', x))),
      n < STAGE_COUNT ? button(T.nextStage, () => go('play', n + 1), 'main', h('small', '', STAGES[n].name)) : button(T.toStages, () => go('stages'), 'main'),
      h('div', 'v-row', button(T.retry, () => go('again'), 'quiet'), n < STAGE_COUNT && button(T.toStages, () => go('stages'), 'quiet')));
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
      if (screen === 'pause') go('resume'); else if (screen === 'sure') pause(); else if (screen === 'stages') title(); else if (screen === 'options') node.querySelector('.main')?.click();
    }
  }
  return { node, title, stages, brief, risk, pause, options, lost, won: wonCard, close, key, get screen() { return screen; } };
}
