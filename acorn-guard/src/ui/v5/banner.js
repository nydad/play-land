// The one text channel of the v5 field (docs/V5-DIRECTION.md E1, I): ui.v5Banner({ grade, title, line, tone, ms }). One text at a time. A higher grade
// takes the place of a lower one; an equal or lower one waits in a queue of one per kind (a moment, a lesson), a moment for 1.2 s at most and then as a
// grade 2. The screens and the view may both report the same moment, so a title just shown is not shown again. The rules are pure (makeQueue), the drawing below.
import { h, label, visible } from './dom.js';

export const WAIT = 1.2, STALE = 3.2, ECHO = 3;
// Both the screens (moments.js) and the view's director word the same events, not always letter for letter. Whichever comes first is the one that is read.
const ALIAS = { win: 'end', loss: 'end' }, TWIN = 1.6;
export const topicOf = b => { const t = /^(evolve|reso|boss|tell|phase|open|down|set|bell|chase|lost|asleep|rollBoss|still|win|loss|end)/.exec(b.key ?? '')?.[1] ?? null; return ALIAS[t] ?? t; };
const LIFE = { 4: 1600, 3: 1700, 2: 1500, 1: 2200, 0: 1600 };
export function makeQueue() {
  let now = null, left = 0, moment = null, note = null, clock = 0;
  const recent = new Map(), topics = new Map(), name = b => b.key ?? b.title;
  const start = b => { now = b; left = b.ms / 1000; recent.set(name(b), clock); recent.set(b.title, clock); b.onShow?.(); return b; };
  return {
    get now() { return now; },
    // Returns true when the banner is up or waits its turn.
    push(raw) {
      if (!raw?.title) return false;
      const b = { line: '', tone: '', ...raw, grade: Math.max(0, Math.min(4, raw.grade ?? 1)), at: clock }; b.ms = raw.ms ?? LIFE[b.grade];
      if (now && name(now) === name(b)) { now.title = b.title; now.line = b.line || now.line; now.tone = b.tone || now.tone; if (raw.again) left = Math.max(left, b.ms / 1000); now.fresh = true; return true; }
      if (!raw.again && (clock - (recent.get(name(b)) ?? -99) < ECHO || clock - (recent.get(b.title) ?? -99) < ECHO)) return false;
      const topic = topicOf(b), from = raw.from ?? 'screen', twin = topic && topics.get(topic);
      if (twin && twin.from !== from && clock - twin.at < TWIN) return false;
      if (topic) topics.set(topic, { from, at: clock });
      if (!now) { start(b); return true; }
      if (b.grade === 4) { moment = note = null; start(b); return true; }
      // What is open only for a few seconds is not kept waiting behind another word of its rank.
      if (b.cut && b.grade === now.grade) { moment = moment?.grade > b.grade ? moment : null; start(b); return true; }
      if (b.grade > now.grade) { if (now.lesson && left > now.ms / 2000) note = now; start(b); return true; }
      if (b.grade >= 2) { if (!moment || b.grade >= moment.grade) moment = b; } else if (!note || !note.lesson || b.lesson && !note.once) note = b; // (`once`: a lesson that has a single chance to be told keeps its place)
      return true;
    },
    // A lesson whose thing was just done need not be said any more.
    drop(key) { if (note?.key === key) note = null; if (moment?.key === key) moment = null; if (now?.key === key) left = 0; },
    // A moment is on its way (an evolution before its flash): the lesson that is up steps aside and is told again after it.
    hush() { if (!now?.lesson) return; if (left > now.ms / 2000) note ??= now; now = null; left = 0; },
    // Real seconds. Returns the banner that is up, or null.
    tick(dt) {
      clock += dt;
      if (moment && moment.grade >= 3 && clock - moment.at > WAIT) { moment.grade = 2; moment.ms = Math.min(moment.ms, LIFE[2]); }
      if (now && (left -= dt) <= 0) now = null;
      if (!now) {
        if (moment && clock - moment.at > STALE) moment = null;
        if (note && !note.lesson && clock - note.at > STALE) note = null;
        const next = moment ?? note;
        if (next) { if (next === moment) moment = null; else note = null; start(next); }
      }
      return now;
    },
    clear() { now = moment = note = null; left = 0; recent.clear(); topics.clear(); },
  };
}
export function makeBanner(root, project) {
  const over = h('span', 'v-say-over'), title = h('b'), line = h('small'), body = h('div', 'v-say-in', over, title, line), node = h('div', 'v-say', body), queue = makeQueue();
  node.setAttribute('role', 'status'); node.hidden = true; root.append(node);
  let shown = null;
  function draw(b) {
    if (!b) { if (shown) { shown = null; node.hidden = true; } return; }
    if (b !== shown || b.fresh) {
      const same = b === shown; shown = b; b.fresh = false;
      node.dataset.grade = b.grade; node.dataset.tone = b.tone; node.dataset.kind = b.kind ?? ''; node.classList.toggle('long', b.title.length > 9);
      label(over, b.over ?? ''); visible(over, !!b.over); label(title, b.title); label(line, b.line ?? ''); visible(line, !!b.line);
      node.style.setProperty('--ms', b.ms + 'ms'); node.hidden = false; node.style.transform = '';
      if (!same) { body.style.animation = 'none'; void body.offsetWidth; body.style.animation = ''; }
    }
    // The name of a second form stands over its own tower (E3); off the screen it takes the usual place.
    if (b.pin) {
      const at = project(b.pin.x, b.pin.y ?? 3.4, b.pin.z), w = root.clientWidth, ok = at && !at.behind && at.x > 60 && at.x < w - 60 && at.y > 130 && at.y < root.clientHeight - 160;
      node.classList.toggle('pinned', !!ok); if (ok) node.style.transform = 'translate3d(' + Math.round(at.x - w / 2) + 'px,' + Math.round(at.y) + 'px,0)';
    } else node.classList.remove('pinned');
  }
  return { node, queue, push(b) { const ok = queue.push(b); draw(queue.now); return ok; }, tick(dt) { draw(queue.tick(dt)); return queue.now; }, clear() { queue.clear(); draw(null); }, get now() { return queue.now; } };
}
