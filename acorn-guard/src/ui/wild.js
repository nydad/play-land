// 6.0.0 the new things in words (docs/V6.md section 20). Everything a player reads about one is in its data file, data/v6/wild/<thing>.js `text`; nothing is written here.
//   text.name   what it is called in a horde's warning ('호박 멘 개미 떼', without its count)        text.icon   the icon of its lines
//   text.says   { eventType: [title, line, { once (the default: true, once a run), by (only when the event's own `by` is this), duration, ttl, priority, kind }] }, one line on the screen as it happens (text[skin].says: a skin's own)
//   text.buzz   { eventType: ms, or { n, ms }: only from n bodies up }, what the hand feels
import { WILD, wildOn } from '../data/v6/wild/index.js';
import { v6Of } from '../data/v6/index.js';

const LINES = Object.entries(WILD).filter(([, row]) => row.text);
// The words of a thing: a ball and a tree have one set a skin.
const wordsOf = (key, skin) => WILD[key].text[skin] ?? WILD[key].text;
// The title of a horde's warning when it has a trick, or '' (ui/index.js hordeWarn).
export const hordeName = e => e.trick && WILD[e.trick] ? wordsOf(e.trick, e.skin).name ?? '' : '';
// ui/index.js, every event of a flagged run. tell: { enqueue, told(key), haptic }.
export function wildSays(e, s, tell) {
  const v6 = v6Of(s);
  for (const [key, row] of LINES) {
    if (!wildOn(v6, key)) continue;
    const buzz = row.text.buzz?.[e.type], line = (row.text[e.skin]?.says ?? row.text.says)?.[e.type];
    if (buzz && (buzz.n ?? 0) <= (e.n ?? 0)) tell.haptic(buzz.ms ?? buzz);
    if (!line) continue;
    const [title, desc, more = {}] = line, { once = true, kind = 'ambush', by, ...how } = more;
    if (by && e.by !== by) continue;
    if (!once || tell.told('wild:' + e.type)) tell.enqueue(title, desc ?? '', row.text.icon ?? 'warn', kind, { duration: 3200, ttl: 3000, ...how });
  }
}
