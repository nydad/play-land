// 6.0.0 the new things in words (docs/V6.md section 20). Everything a player reads about one is in its data file, data/v6/wild/<thing>.js `text`; nothing is written here.
//   text.name   what it is called in a horde's warning ('호박 멘 개미 떼', without its count)        text.icon   the icon of its lines
//   text.says   { eventType: [title, line, { once (the default: true, once a run), duration, ttl, priority, kind, when, by }] }, one line on the screen as it happens. {길} in it is
//               the road of the event ('서쪽 길'). when: 'word' = only if the event has that field; by: only when the event's own `by` is this; a list of such lines: the first that fits is said
//               (text[skin].says: a skin's own)
//   text.rule   a leader's own line on its card, in the place of every leader's (ui/boss-hud.js)
//   text.buzz   { eventType: ms, or { n, ms }: only from n bodies up }, what the hand feels
import { WILD, wildOn } from '../data/v6/wild/index.js';
import { v6Of } from '../data/v6/index.js';
import { ENEMIES } from '../data/enemies.js';
import { road } from './briefing.js';

const LINES = Object.entries(WILD).filter(([, row]) => row.text);
// The words of a thing: a ball and a tree have one set a skin.
const wordsOf = (key, skin) => WILD[key].text[skin] ?? WILD[key].text;
// The title of a horde's warning when it has a trick, or '' (ui/index.js hordeWarn).
export const hordeName = e => e.trick && WILD[e.trick] ? wordsOf(e.trick, e.skin).name ?? '' : '';
// A leader of the new things says its own rule: '' for any other.
export const leaderRule = id => ENEMIES[id]?.wild ? WILD[ENEMIES[id].wild].text.rule ?? '' : '';
// A moment of theirs wants the field to itself: a leap to step off, a tree to run into. The site labels step back meanwhile (style: .ag-sweeping).
export const wildHush = s => !!s.wild && (!!s.wild.tiger?.some(r => r.ring || ['leap', 'slide', 'lie'].includes(r.state)) || !!s.wild.tree?.some(r => !r.shaken && r.birds >= 8));
// ui/index.js, every event of a flagged run. tell: { enqueue, told(key), haptic }.
export function wildSays(e, s, tell) {
  const v6 = v6Of(s);
  for (const [key, row] of LINES) {
    if (!wildOn(v6, key)) continue;
    const buzz = row.text.buzz?.[e.type], lines = (row.text[e.skin]?.says ?? row.text.says)?.[e.type], line = Array.isArray(lines?.[0]) ? lines.find(l => !l[2]?.when || e[l[2].when]) : lines;
    if (buzz && (buzz.n ?? 0) <= (e.n ?? 0)) tell.haptic(buzz.ms ?? buzz);
    if (!line) continue;
    const [title, desc, more = {}] = line, { once = true, kind = 'ambush', when = '', by, ...how } = more, put = text => text.replace('{길}', e.pathId ? road(e.pathId).name : '길가');
    if (by && e.by !== by) continue;
    if (!once || tell.told('wild:' + e.type + when)) tell.enqueue(put(title), put(desc ?? ''), row.text.icon ?? 'warn', kind, { duration: 3200, ttl: 3000, ...how });
  }
}
