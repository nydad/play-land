import { FEEL, NUMBER_STYLE, SYNERGY_HIT } from './feel.js';
import { GLYPH, GlyphAtlas, GlyphQuads } from './glyphs.js';
import { isSynergy, strongerStyle, strongerSyn } from './number-style.js';
import { compact } from '../data/units.js';
import { cardWord, linkWord } from '../data/v6/combine.js';

const STAR_SIZE = 16;
// The word styles' words (3.6.0 '퐁!' is the rest): 3.7.0 솔숲's resin, 3.8.0 봄숲's shallows and the 수달 대장's failed dive.
export const WORDS = { resin: '송진', resinAim: '송진!', shallows: '여울', splash: '첨벙!', flower: '꽃', yum: '냠냠', thud: '콰당!',
  // 6.0.0 a tower that wakes, and the words of the rule cards (view/card-fx.js).
  awaken: '각성!', stumble: '휘청!', fallen: '쿵!', stomp: '쿵!', kick: '뻥!', slip: '쭉~',
  // docs/V6.md section 12. An entry may be a function of the number it was added with.
  // hands
  topple: '우당탕!', toppleBig: '우당탕탕!', bowled: '데굴!', potBig: n => '꿀범벅 ×' + n + '!', saved: n => '지켰어요! +' + n,
  // dust
  tail: '후다닥!', escort: '얘들아!',
  // combine
  linked: '이어졌다!', linkPair: linkWord, formed: '합체!', cardName: n => cardWord(n) + '!', chained: n => '팡! ×' + n,
  // feel
  awaken2: '각성 II!',
};
// 6.0.0 a bite of the barn: an animal's, a leader's mouthful and a leader's disaster (view/danger.js biteSize).
const BITES = new Set(['bite', 'biteBig', 'biteHuge']);
// Words as important as a purchase.
// 6.0.0 the words of a leader's stagger and fall stay over its head: a sweep's count gives way to them, not they to it.
const PINNED = new Set(['stumble', 'fallen',
  // hands
  'potBig', 'saved', 'topple', 'toppleBig',
  // combine
  'formed',
]);
const LOUD = new Set(['pongBig', 'tail', 'escort', 'awaken', 'kick', 'stumble', 'fallen',
  // hands
  'topple', 'toppleBig', 'bowled', 'potBig', 'saved',
  // combine
  'linked', 'linkPair', 'formed', 'cardName',
  // feel
  'awaken2',
]);
// 3.9.0 꽃밭: every style that shows a word, not an amount ('퐁!' and the zone words: '꽃' over the bushes, '냠냠' over a bush that holds bodies).
const WORDY = new Set(['pong', 'pongBig', ...Object.keys(WORDS)]);
// 3.6.0 손맛 한 방: at most one white '퐁!' every PONG.gap seconds and PONG.alive of them at once (PONG.cheap on the phone's economy and crowded rungs).
export const PONG = Object.freeze({ gap: 0.2, alive: 3, cheap: 2 });
// 6.0.0 a packed crowd used to print a number a body ('치명! 6' over '치명! 6' over ...: twenty rows nobody could read). Ordinary hits that land within
// CROWD.r metres of a number still fresh (FEEL.numberWindow) join it, whoever they hit: one amount a spot, one for crits and one for the rest. A leader's
// numbers stay its own. And one of these the others push more than CROWD.rise pixels up from its body is not shown at all.
export const CROWD = Object.freeze({ r: 2.6, rise: 130 });
// 6.0.0 the running count of a sweep (view/crowd.js): one big '×N!' that stays up and grows while the crowd falls, its word above it by tier.
export const SWEEP_LOOK = Object.freeze({ words: ['퐁!', '퐁퐁!', '와르르!', '싹쓸이!'], rgb: ['#fff082', '#ffe35c', '#ffc93d', '#ffb43a'], size: [38, 48, 58, 68], end: 0.55, blow: '한 방 싹쓸이!' });
// The words the field's tags step back for (ui/beats.js ag-loud), for a second each.
const BIG = new Set(['topple', 'toppleBig', 'potBig', 'awaken', 'awaken2', 'formed', 'linked', 'bowled', 'saved', 'escort', 'stumble', 'fallen']);
// One loud word at a time: a card's or a link's word waits `gap` s after the last one and never stands beside a sweep's count, which says more.
const TIDY = Object.freeze({ crowd: 120, gap: 0.8 }), PASSING = new Set(['linked', 'linkPair', 'cardName', 'chained', 'kick', 'tail']);
const kindOf = style => style === 'crit' ? 2 : style === 'poison' ? 1 : style === 'burn' || BITES.has(style) ? 3 : 0;
const rgbs = new Map();
// A CSS hex colour as sRGB floats: the label shader writes them to the canvas as they are, as the 2D canvas did.
function rgbOf(hex) {
  let rgb = rgbs.get(hex);
  if (!rgb) rgbs.set(hex, rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
  return rgb;
}

const STAR_RGB = rgbOf('#eae6ff');
// 6.0.0 the HUD's boxes over the field that a sweep's count must not go under, in the canvas's own CSS pixels (only those that show).
const BOXES = '.ag-map-control, .ag-streak > *, .ag-slot, .ag-star-reel, .ag-events, .ag-context';
export function hudBoxes(canvas, list) {
  list.length = 0; delete list.roof;
  const doc = canvas?.ownerDocument;
  if (!doc?.querySelectorAll) return list;
  const home = canvas.getBoundingClientRect();
  for (const node of doc.querySelectorAll(BOXES)) {
    const r = node.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) list.push({ left: r.left - home.left, right: r.right - home.left, top: r.top - home.top, bottom: r.bottom - home.top });
  }
  // (The bar at the top is a roof: words come up from below it, so nothing steps round it.)
  const bar = doc.querySelector?.('.ag-barn-pill')?.getBoundingClientRect();
  if (bar?.height > 4) list.roof = bar.bottom - home.top;
  return list;
}
// Damage numbers and the "★N" labels over towers. Their text is laid out here in CSS pixels, as it always was; the
// glyphs are quads of one instanced draw (glyphs.js) that the view renders after the scene, so no 2D canvas is
// laid over the game.
export class Numbers {
  // 6.0.0 (x, y): the middle of a count `half` wide, from `up` over it to `down` under it; rects: what the HUD shows now ({ left, right, top, bottom } in CSS
  // pixels). The count steps clear of them: to the left of the one it would touch if there is room, else under it. Written into `out`.
  static clear(x, y, half, up, down, rects, w, low, out) {
    // A wide screen has the HUD at both sides and a notice in the middle: the nearest free place beside or under one of them.
    if (w > 480) {
      const free = (cx, cy) => cx - half >= 6 && cx + half <= w - 6 && cy + down <= low &&
        rects.every(r => cx + half <= r.left - 4 || cx - half >= r.right + 4 || cy + down <= r.top - 4 || cy - up >= r.bottom + 4);
      let best = free(x, y) ? 0 : Infinity;
      out.x = x; out.y = y;
      const over = (cx, cy) => { const far = Math.hypot(cx - x, cy - y); if (far < best && free(cx, cy)) { best = far; out.x = cx; out.y = cy; } };
      if (best) for (const r of rects) { over(r.left - 6 - half, y); over(r.right + 6 + half, y); over(x, r.bottom + 6 + up); over(r.right + 6 + half, r.bottom + 6 + up); }
      if (best < Infinity) return out;
    }
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const r of rects) {
        if (x + half <= r.left - 4 || x - half >= r.right + 4 || y + down <= r.top - 4 || y - up >= r.bottom + 4) continue;
        if (r.left - 6 - 2 * half >= 6) x = r.left - 6 - half;
        else if (r.bottom + 6 + up <= low) y = r.bottom + 6 + up;
        else continue;
        moved = true;
      }
      if (!moved) break;
    }
    out.x = x; out.y = y;
    return out;
  }
  // combine: a word painted ahead of its use, while the field stands still.
  prepare(text) { this.atlas.layout(text); }
  // calm (reduced motion): numbers neither pop nor drift sideways, and rise less. makeCanvas paints the glyph atlas.
  constructor(canvas, camera, calm = false, makeCanvas = undefined) {
    this.camera = camera;
    this.calm = !!calm;
    this.screen = {};
    this.clock = 0;
    this.canvas = canvas;
    this.atlas = new GlyphAtlas(makeCanvas);
    this.quads = new GlyphQuads(this.atlas);
    this.atlas.settle();
    this.pool = Array.from({ length: FEEL.numberLimit }, () => ({ active: false }));
    this.active = 0;
    this.limit = FEEL.numberLimit;
    this.blastTotals = [{ value: 0 }, { value: 0 }];
    this.starMarks = [];
    this.projectedStars = [];
    this.visibleStars = 0;
    this.screenHits = [];
    this.shown = 0;
    this.cheap = false;
    this.lastPong = -Infinity;
    this.sweep = { on: false, damage: false, style: 'sweep' };
    // hands: labels that stay while somebody asks for them (tag), refilled every frame.
    this.tags = []; this.tagCount = 0;
    // 6.0.0 set by view/index.js: the HUD's boxes the count keeps clear of (read a few times a second while it is up).
    this.boxes = null;
    this.rects = []; this.rectAt = -9; this.spot = { x: 0, y: 0 };
  }
  // The overlay scene and camera the view draws after the game scene (empty when nothing is showing).
  get overlay() { return this.quads.scene; }
  get overlayCamera() { return this.quads.camera; }
  get glyphs() { return this.quads.count; }
  // 6.0.0 how many animals a new run has on the field (0: an older run). Above TIDY.crowd of them an ordinary hit may join a number that is up, but opens none of
  // its own: crits, leaders, blasts and words are what is left to read.
  calmCrowd(n) { this.tidy = n > 0; this.packed = n > TIDY.crowd; }
  setBudget(economy, crowded = false) {
    this.cheap = !!(economy || crowded);
    const limit = crowded ? 8 : economy ? 16 : FEEL.numberLimit;
    if (limit < this.limit) {
      // Let a priority cue finish when auto quality drops in the middle of it.
      for (let i = limit - 6; i < this.pool.length; i++) {
        const n = this.pool[i];
        if (n.active && !n.priority) { n.active = false; this.active--; }
      }
    }
    this.limit = limit;
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.quads.resize(w, h);
  }
  // One ordinary total and one critical total per explosion preserve both amounts. 3.2.0: the total's look does not depend on the order
  // the victims were hit in (a pairing word if any victim's hit carried one, the blocked mark only if every victim was blocked).
  addBlast(blast, value, y, style, blocked, maxHp, resist, syn = null) {
    if (this.blast !== blast) {
      this.flushBlasts();
      this.blast = blast;
    }
    const sum = this.blastTotals[style === 'crit' ? 1 : 0];
    if (!sum.value) {
      sum.y = y;
      sum.style = style;
      sum.syn = null;
      sum.weight = 0;
      sum.blocked = true;
      sum.resist = true;
    }
    sum.style = strongerStyle(sum.style, style);
    sum.syn = strongerSyn(sum.syn, syn);
    sum.value += value;
    sum.weight += maxHp > 0 ? Math.min(1, value / maxHp) : 0;
    sum.blocked &&= blocked;
    sum.resist &&= resist;
  }
  flushBlasts() {
    if (!this.blast) return;
    for (const sum of this.blastTotals) {
      if (!sum.value) continue;
      this.add(this.blast, sum.value, this.blast.x, sum.y, this.blast.z, sum.style, sum.blocked,
        0, true, sum.resist, false, sum.weight, sum.syn);
      sum.value = 0;
    }
    this.blast = null;
  }
  // 3.6.0 손맛 한 방: '퐁!' over a fall at (x, y, z). big: a leader's gold one, shown whenever the budget has room. A white one waits its turn: none
  // within PONG.gap s of the last one shown, none while PONG.alive are up (PONG.cheap on the cheaper rungs); one the budget had no room for does
  // not count as the last. Returns whether it showed.
  pong(id, x, y, z, big = false) {
    if (!big) {
      // (6.0.0: nor while a sweep's count is up: that says it for all of them.)
      if (this.sweep.on) return false;
      if (this.clock - this.lastPong < PONG.gap) return false;
      let alive = 0;
      for (const n of this.pool) if (n.active && n.style === 'pong') alive++;
      if (alive >= (this.cheap ? PONG.cheap : PONG.alive)) return false;
    }
    if (!this.add(id, 0, x, y, z, big ? 'pongBig' : 'pong')) return false;
    if (!big) this.lastPong = this.clock;
    return true;
  }
  // wild: a toy of the forest has the stage round (x, z) for `time` s (asked again every frame it lasts): the towers' amounts stay away from it, and the sweep's count, which goes on counting,
  // comes in `later` s from now at the earliest.
  stage(x, z, r, time, later = 0) { const q = this.toy ??= {}; q.x = x; q.z = z; q.r = r; q.till = this.clock + time; q.later = Math.max(q.later ?? 0, this.clock + later); }
  staged(x, z) { const q = this.toy; return !!q && this.clock < q.till && (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r; }
  // Returns whether the number shows (merged into one already up, or given a place): false when the budget had no room for it.
  add(id, value, x, y, z, style, blocked = false, maxHp = 0, blast = false, resist = false,
      boss = false, weight = maxHp > 0 ? Math.min(1, value / maxHp) : 0, syn = null) {
    const label = style === 'upgrade' || style === 'starUp', toy = this.toy;
    if (toy && !label && !boss && !PINNED.has(style) && !LOUD.has(style) && !BITES.has(style) && this.staged(x, z)) return false;
    if (this.sweep.on && this.sweep.say && LOUD.has(style)) return false;   // (one big word while the whole field goes over)
    if (this.tidy && PASSING.has(style) && !String(id).startsWith('formName')) {
      // (A link's two names stand under its word or not at all.)
      if (style === 'linkPair') { if (this.lastLink !== this.clock) return false; } else {
        if (this.sweep.on && style !== 'chained' || this.clock - (this.lastWord ?? -9) < TIDY.gap) return false;
        this.lastWord = this.clock;
        if (style === 'linked') this.lastLink = this.clock;
      }
    }
    if (this.tidy && BIG.has(style)) this.loudTill = this.clock + 1;
    // 3.5.0 a worm's 둘로! is a word, not an amount: it never merges into the damage of the hits around it.
    // 3.6.0 '퐁!' is a word too, and 3.7.0 솔숲's '송진' and '송진!', and 3.8.0's '여울' and '첨벙!'.
    const pong = WORDY.has(style);
    const damage = !label && style !== 'multi' && style !== 'gold' && style !== 'split' && !pong;
    // 3.2.5 a resisted hit (⊘) is the least worth reading: it never displaces another number, crit or not (a boss's keeps its place).
    // 3.5.0 review: a snowball's ❄ number (the ball took the hit) was the first dropped under the budget and merged into the body's numbers of the
    // same window either way, so the cue was seldom seen: it ranks over an ordinary number and sums only with ❄ numbers (one per beetle a window).
    const ball = style === 'ball';
    // 3.6.0 a leader's gold '퐁!' ranks with the bites and purchases; the white one with the crits.
    const priority = label || style === 'multi' || style === 'gold' || BITES.has(style) || LOUD.has(style) ? 3
      : resist && !boss ? 0 : boss || style === 'crit' || style === 'burn' || style === 'split' || pong || isSynergy(style) ? 2 : blast || ball ? 1 : 0;
    const end = priority ? this.limit : this.limit - 6;
    const crowd = damage && !boss && !blast && !ball && !BITES.has(style) && style !== 'burn', kind = kindOf(style);
    let chosen = null, oldest = null;
    for (let i = 0; i < end; i++) {
      const n = this.pool[i];
      if (!n.active) { chosen ??= n; continue; }
      if (label && n.style === style && n.id === id) { chosen = n; break; }
      const age = this.clock - n.born;
      const merge = blast ? n.blast && (style === 'crit') === (n.style === 'crit') &&
        age < FEEL.blastNumberWindow && (x - n.x) ** 2 + (z - n.z) ** 2 <= 1.8 ** 2
        : damage && n.damage && n.id === id && !n.blast && age < FEEL.numberWindow && ball === (n.style === 'ball');
      if (!merge && crowd && n.crowd && n.kind === kind && age < FEEL.numberWindow && (x - n.x) ** 2 + (z - n.z) ** 2 <= CROWD.r ** 2) {
        // Another body of the same knot: its damage joins the number where it stands.
        n.value += value;
        n.weight = Math.max(n.weight, weight) + 0.15 * Math.min(n.weight, weight);
        n.blocked &&= blocked;
        n.resist &&= resist;
        if (style !== 'crit' && style !== 'blocked' && (n.style === 'blocked' || isSynergy(style))) n.style = style;
        n.syn = strongerSyn(n.syn, syn);
        if (priority > n.priority) n.priority = priority;
        n.popped = this.clock;
        n.dirty = true;
        return true;
      }
      if (merge) {
        n.value += value;
        n.weight += weight;
        n.blocked = blast ? n.blocked && blocked : n.blocked || blocked;
        n.resist = blast ? n.resist && resist : n.resist || resist;
        if (style === 'crit' || (isSynergy(style) && n.style !== 'crit') || (n.style === 'blocked' && style !== 'blocked')) n.style = style;
        n.syn = strongerSyn(n.syn, syn);
        if (priority > n.priority) { n.lift = 0; n.priority = priority; }
        n.x = x; n.y = y + 0.35; n.z = z;
        n.popped = this.clock;
        n.dirty = true;
        return true;
      }
      if (n.priority <= priority && (!oldest || n.priority < oldest.priority ||
          (n.priority === oldest.priority && n.born < oldest.born))) oldest = n;
    }
    if (this.packed && crowd && style !== 'crit') return false;
    // Let a player read a new ordinary number before another target displaces it.
    if (!chosen && (!oldest || (!priority && this.clock - oldest.born < FEEL.numberWindow))) return false;
    const n = chosen || oldest;
    if (!n.active) this.active++;
    n.priority = priority;
    n.id = id;
    n.damage = damage;
    n.value = value;
    n.weight = weight;
    n.blast = blast;
    n.crowd = crowd;
    n.kind = kind;
    n.boss = boss;
    n.x = x;
    n.y = y + 0.35;
    n.z = z;
    n.style = style;
    n.syn = syn;
    n.blocked = blocked;
    n.resist = resist;
    n.born = this.clock;
    n.popped = this.clock;
    n.active = true;
    n.lift = 0;
    n.drift = style === 'multi' || this.calm ? 0 : (Math.random() - 0.5) * 20;
    n.dirty = true;
    return true;
  }
  label(n) {
    n.dirty = false;
    const amount = n.damage && n.value < 1 ? Math.round(n.value * 10) / 10 : Math.round(n.value);
    const upgrade = n.style === 'upgrade', starUp = n.style === 'starUp';
    // 6.0.0 wholeBites (a new run, view/index.js): a bite of the barn reads in whole points, at least 1.
    const shown = BITES.has(n.style) ? (this.wholeBites ? Math.max(1, Math.round(n.value)) : Math.max(0.1, Math.round(n.value * 10) / 10)) : amount;
    const [color, base] = upgrade ? (amount===5 ? ['#d6ccff',38] : ['#fff2a0',31]) :
      starUp ? (amount===5 ? ['#d6ccff',40] : ['#c4bcff',34]) : NUMBER_STYLE[n.style];
    const word = WORDY.has(n.style);
    const size = upgrade || starUp || word || n.style === 'multi' ? base : Math.round(base * (0.83 + Math.min(0.70, 0.49 * Math.sqrt(n.weight))));
    if (n.size === size && n.shown === shown && n.lastStyle === n.style && n.lastResist === n.resist && n.lastSyn === n.syn &&
        n.lastBlocked === n.blocked && n.version === this.atlas.version) return;
    n.size = size; n.shown = shown; n.lastStyle = n.style; n.lastSyn = n.syn;
    n.lastResist = n.resist; n.lastBlocked = n.blocked; n.version = this.atlas.version;
    // ⊘: this kind of attack barely works on that body (it was ▼, which read like 방어↓); the shield: armour took a real share.
    // 3.2.0: a count of damage of 10,000 or more reads in Korean units ('치명! 6만', '불씨 1.2만': data/units.js); a bite, an acorn amount and a level keep theirs.
    let text = (n.resist ? '⊘ ' : n.blocked ? '\u{1F6E1}\uFE0E ' : '') +
      (n.style === 'crit' ? '치명! ' + (n.syn === null ? '' : SYNERGY_HIT[n.syn].word) : n.style === 'gold' ? '+' : n.style === 'burn' ? '불씨 ' :
        n.style === 'ball' ? '❄ ' : SYNERGY_HIT[n.style]?.word ?? '') + (n.damage && !BITES.has(n.style) ? compact(shown) : shown);
    if (n.style === 'multi') text = '×' + shown + '!';
    if (BITES.has(n.style)) text = '곳간 −' + shown;
    if (n.style === 'split') text = '둘로!';
    if (word) { const words = WORDS[n.style] ?? '퐁!'; text = typeof words === 'function' ? words(amount) : words; }
    if (upgrade) text = 'Lv ' + shown + '!';
    if (starUp) text = '★' + shown + '!';
    // Hordes repeat amounts across many pool slots: the glyph layout of a text is shared (and cached) by the atlas.
    n.text = text;
    n.layout = this.atlas.layout(text);
    n.rgb = rgbOf(color);
    n.unit = size / GLYPH.font;
    n.width = n.layout.advance * n.unit + 6;
    n.height = size + 2;
  }
  update(dt) {
    this.flushBlasts();
    this.clock += dt;
  }
  // hands: `text` over (x, y, z) for this frame, `size` CSS pixels high, `dx` pixels to the side; the other numbers keep clear of it. Asked again every frame it
  // should stay (view/hands.js: how many he holds, how many a pot would catch).
  tag(text, x, y, z, size, color, alpha = 1, dx = 0) {
    const t = this.tags[this.tagCount] ??= { damage: false, style: 'tag' };
    this.tagCount++;
    t.text = text; t.x = x; t.y = y; t.z = z; t.size = size; t.rgb = rgbOf(color); t.alpha = alpha; t.dx = dx;
  }
  drawTags(placed) {
    for (let i = 0; i < this.tagCount; i++) {
      const t = this.tags[i], v = this.camera.project(t.x, t.y, t.z, this.screen);
      if (!v.onScreen) continue;
      if (t.last !== t.text || t.version !== this.atlas.version) { t.last = t.text; t.version = this.atlas.version; t.layout = this.atlas.layout(t.text); }
      const unit = t.size / GLYPH.font, half = t.layout.advance * unit * 0.5, w = this.sweep;
      let x = Math.max(half + 6, Math.min(this.w - half - 6, v.x + t.dx));
      // (the pot's own count steps below the sweep's while that stands over the same crowd: two '×N' in one place read as neither)
      const under = placed && this.screenHits[0] === w && x + half > w.left && x - half < w.right && v.y + t.size > w.top && v.y - t.size < w.bottom;
      let y = under ? w.bottom + t.size * 0.6 : v.y;
      // (A big word of a toy keeps clear of the HUD as the sweep's count does.)
      if (t.size >= 36 && this.boxes) { this.readBoxes(); const at = Numbers.clear(x, y, half, t.size * 0.6, t.size * 0.6, this.rects, this.w, this.h * 0.72, this.spot); x = at.x; y = at.y; }
      this.quads.put(t.layout, x, y, unit, t.rgb[0], t.rgb[1], t.rgb[2], t.alpha);
      t.cx = x; t.cy = y; t.left = x - half; t.right = x + half; t.top = y - t.size * 0.55; t.bottom = y + t.size * 0.55;
      let at = placed;
      while (at && this.screenHits[at - 1].top < t.top) at--;
      for (let j = placed; j > at; j--) this.screenHits[j] = this.screenHits[j - 1];
      this.screenHits[at] = t;
      placed++;
    }
    this.tagCount = 0;
    return placed;
  }
  projectStars() {
    let seen = 0;
    for (const {x, y, z, count} of this.starMarks) {
      const p = this.camera.project(x, y, z, this.screen);
      if (!p.onScreen) continue;
      const mark = this.projectedStars[seen++] ??= {};
      mark.x = p.x;
      mark.y = p.y;
      mark.count = count;
    }
    this.visibleStars = seen;
  }
  drawStar(mark) {
    if (mark.textCount !== mark.count || mark.textVersion !== this.atlas.version) {
      mark.text = '★' + mark.count; mark.textCount = mark.count; mark.textVersion = this.atlas.version;
      mark.layout = this.atlas.layout(mark.text);
    }
    this.quads.put(mark.layout, mark.x, mark.y, STAR_SIZE / GLYPH.font, STAR_RGB[0], STAR_RGB[1], STAR_RGB[2], 1);
  }
  // 6.0.0 the sweep's count: shown while the crowd falls (view/crowd.js calls this at every change), then it lets go over SWEEP_LOOK.end s.
  // say: a word of its own over the count instead of the tier's (view/finale-fx.js).
  sweepAt(count, tier, x, y, z, say = null) {
    const w = this.sweep;
    if (!w.on || w.leaving !== undefined) { w.on = true; w.leaving = undefined; w.x = x; w.y = y; w.z = z; w.count = 0; w.tier = 0; w.say = null; w.born = this.clock; w.ax = undefined; }
    w.x += (x - w.x) * 0.25; w.y += (y - w.y) * 0.25; w.z += (z - w.z) * 0.25;
    if (count === w.count && tier === w.tier && say === w.say) return;
    w.say = say;
    if (tier > w.tier) w.raised = this.clock;
    w.count = count; w.tier = tier; w.popped = this.clock; w.dirty = true;
  }
  sweepEnd() {
    const w = this.sweep;
    if (w.on && w.leaving === undefined) w.leaving = this.clock;
  }
  // The count sits over the fall, kept inside the middle of the screen (its head clear of the notice band): the place is where the eye already is.
  // Returns 1 when it took a place in screenHits (the other numbers keep clear of it), else 0.
  drawSweep() {
    const w = this.sweep;
    if (!w.on) return 0;
    const gone = w.leaving === undefined ? 0 : (this.clock - w.leaving) / SWEEP_LOOK.end;
    if (gone >= 1) { w.on = false; return 0; }
    if (this.toy && this.clock < this.toy.later && !w.say) return 0;
    // (A handful's count stays out from between 합체! and the name over it.)
    if (!w.tier) for (const n of this.pool) if (n.active && n.style === 'formed') return 0;
    const v = this.camera.project(w.x, w.y, w.z, this.screen);
    // (The last fall of a stage is the whole field: its count stands in the middle of the picture and points nowhere.)
    if (w.say) { v.behind = false; v.x = this.w * 0.5; v.y = this.h * 0.36 + 46; }
    if (w.dirty || w.version !== this.atlas.version) {
      w.dirty = false; w.version = this.atlas.version;
      w.text = '×' + w.count + '!'; w.word = w.say ?? SWEEP_LOOK.words[w.tier];
      w.layout = this.atlas.layout(w.text); w.wordLayout = this.atlas.layout(w.word); w.rgb = rgbOf(SWEEP_LOOK.rgb[w.tier]);
      w.version = this.atlas.version;
    }
    const small = this.w < 420 || this.h < 420 ? 0.86 : 1, age = this.clock - w.popped, rise = this.clock - (w.raised ?? -9);
    const pop = this.calm ? 1 : 1 + 0.16 * Math.max(0, 1 - age / 0.12) + 0.3 * Math.max(0, 1 - rise / 0.22) + 0.25 * gone;
    // feel: a sweep that falls off the screen says where: an arrow on that side of its count.
    const away = v.behind || v.x < 8 || v.x > this.w - 8 || v.y < 64 || v.y > this.h - 40, ax = (v.x - this.w / 2) * (v.behind ? -1 : 1), ay = (v.y - this.h / 2) * (v.behind ? -1 : 1);
    const arrow = !away ? '' : Math.abs(ax) * this.h > Math.abs(ay) * this.w ? ax < 0 ? '◀' : '▶' : ay < 0 ? '▲' : '▼', beside = arrow === '◀' || arrow === '▶';
    if (arrow && (w.arrow !== arrow || w.arrowVersion !== this.atlas.version)) { w.arrow = arrow; w.arrowVersion = this.atlas.version; w.arrowLayout = this.atlas.layout(arrow); }
    const size = SWEEP_LOOK.size[w.tier] * small * (w.say ? 1.2 : 1), unit = size / GLYPH.font * pop, half = w.layout.advance * unit * 0.5 + 4 + (beside ? 0.72 * size : 0);
    const top = Math.min(0.42 * this.h, 275), low = Math.max(top + 40, this.h * 0.62);
    let x = Math.max(half + 6, Math.min(this.w - half - 6, v.behind ? this.w * 0.5 : v.x)), y = Math.max(top, Math.min(low, v.behind ? top : v.y - 46));
    if (this.boxes) {
      this.readBoxes();
      const held = this.rects.length;
      for (const n of this.pool) if (n.active && PINNED.has(n.style) && n.width) this.rects.push(n);
      const full = w.layout.advance * size / GLYPH.font * 0.5 * 1.16 + 4, at = Numbers.clear(x, y, full, size * 1.05, size * 0.55, this.rects, this.w, this.h * 0.72, this.spot);
      this.rects.length = held;
      // It slides clear instead of jumping when a box opens beside it.
      if (w.ax === undefined) { w.ax = at.x - x; w.ay = at.y - y; }
      w.ax += (at.x - x - w.ax) * 0.3; w.ay += (at.y - y - w.ay) * 0.3;
      x += w.ax; y += w.ay;
    }
    y -= 26 * gone;
    const alpha = Math.min(1, (1 - gone) * 2.2), word = unit * 0.5, lift = size * pop * 0.74;
    this.quads.put(w.wordLayout, x, y - lift, word, 1, 1, 1, alpha);
    const inner = beside ? (arrow === '◀' ? 0.36 : -0.36) * size : 0;
    this.quads.put(w.layout, x + inner, y, unit, w.rgb[0], w.rgb[1], w.rgb[2], alpha);
    if (arrow) {
      const nudge = this.calm ? 0 : 4 * Math.sin(this.clock * 9), far = half - 0.3 * size;
      this.quads.put(w.arrowLayout, x + (arrow === '◀' ? -far - nudge : arrow === '▶' ? far + nudge : 0), y + (arrow === '▲' ? -lift * 1.75 - nudge : arrow === '▼' ? size * 0.95 + nudge : 0), unit * 0.62, 1, 0.86, 0.3, alpha);
    }
    w.cx = x; w.cy = y; w.alpha = alpha; w.size = size;
    w.left = x - half;
    w.right = x + half; w.top = y - lift - size * 0.3; w.bottom = y + size * 0.55 * pop;
    this.screenHits[0] = w;
    return 1;
  }
  readBoxes() {
    if (this.clock - this.rectAt > 0.25 || this.clock < this.rectAt) { this.rectAt = this.clock; this.boxes(this.rects); }
  }
  // Fills the glyph quads for this frame. The view draws them with the overlay scene afterwards.
  draw() {
    const quads = this.quads;
    if (!this.active && !this.starMarks.length && !this.sweep.on && !this.tagCount) {
      if (this.shown) { quads.begin(); quads.end(); this.shown = 0; }
      return;
    }
    quads.begin();
    this.projectStars();
    for (let i = 0; i < this.visibleStars; i++) this.drawStar(this.projectedStars[i]);
    let placed = this.drawTags(this.drawSweep());
    // Place the bite, purchase and critical labels first so the swarm is displaced around them.
    for (let priority = 3; priority >= 0; priority--) {
      for (const n of this.pool) {
        if (!n.active || n.priority !== priority) continue;
        // 3.7.0 솔숲: the zone's '송진' over its spots stays 2.4 s, long enough to be read once the camera is there.
        const k = (this.clock - n.born) / (n.style==='upgrade' || n.style==='starUp' ? 1.15 : n.style==='awaken' || n.style==='awaken2' || n.style==='biteHuge' || n.style==='stumble' || n.style==='saved' || n.style==='toppleBig' ? 1.5 : n.style==='resin' || n.style==='shallows' || n.style==='flower' ? 2.4 : FEEL.numberLife);
        if (k >= 1) {
          n.active = false;
          this.active--;
          continue;
        }
        const v = this.camera.project(n.x, n.y, n.z, this.screen);
        if (!v.onScreen) continue;
        if (n.dirty || n.version !== this.atlas.version) this.label(n);
        const popAge = n.popped === n.born ? k : (this.clock - n.popped) / FEEL.numberLife;
        // While a loud word stands the amounts step back: the word is the picture.
        const hush = this.tidy && this.clock < (this.loudTill ?? 0) && !LOUD.has(n.style) && !PINNED.has(n.style) && !BIG.has(n.style) ? 0.62 : 1;
        const scale = hush * (this.calm ? 1 : popAge < 0.12
          ? 0.78 + 0.45 * Math.sin((popAge / 0.12) * Math.PI * 0.68)
          : 1 + 0.16 * Math.max(0, 1 - (popAge - 0.12) * 5));
        let x = v.x + n.drift * k, y = v.y - 10 - (this.calm ? 14 : 39) * k;
        if (n.style === 'multi' && this.boxes) {
          // 6.0.0 the small count: the big one says it while it is up, and it too keeps on the screen and clear of the HUD.
          if (this.sweep.on && this.sweep.leaving === undefined) { n.active = false; this.active--; continue; }
          this.readBoxes();
          const half = n.width * 0.62, at = Numbers.clear(Math.max(half + 4, Math.min(this.w - half - 4, x)), y, half, n.height * 0.6, n.height * 0.6, this.rects, this.w, this.h * 0.72, this.spot);
          x = at.x; y = at.y;
        } else if (this.boxes && LOUD.has(n.style)) {
          // 6.0.0 a word is read whole: inside the picture and clear of the HUD, as the count is.
          this.readBoxes();
          y = Math.max(y, (this.rects.roof ?? 0) + n.height * 0.62 * scale);
          const half = n.width * 0.58, at = Numbers.clear(Math.max(half + 4, Math.min(this.w - half - 4, x)), y, half, n.height * 0.6, n.height * 0.6, this.rects, this.w, this.h * 0.8, this.spot);
          x = at.x; y = at.y;
        }
        n.left = x - n.width * scale * 0.5;
        n.right = x + n.width * scale * 0.5;
        const half = n.height * scale * 0.5;
        let center = y - n.lift;
        // Successive hits on a packed swarm should not look like one long number.
        // Place in descending screen order so one scan finds the next clear row.
        for (let i = 0; i < placed; i++) {
          const other = this.screenHits[i];
          if (other === this.sweep && PINNED.has(n.style)) continue;
          if (n.right < other.left || n.left > other.right) continue;
          if (center + half > other.top && center - half < other.bottom) center = other.top - half - 1;
        }
        // (A loud word that the others would push out at the top steps under them instead.)
        if (this.boxes && LOUD.has(n.style) && center < y && center - half < (this.rects.roof ?? 0) - 4) {
          center = y;
          for (let i = placed - 1; i >= 0; i--) {
            const other = this.screenHits[i];
            if (n.right < other.left || n.left > other.right) continue;
            if (center + half > other.top && center - half < other.bottom) center = other.bottom + half + 1;
          }
        }
        n.lift = y - center;
        // 6.0.0: pushed too far up from its body to belong to it: let it go (its amount is in the swarm's next one).
        if (n.crowd && n.lift > CROWD.rise) { n.active = false; this.active--; continue; }
        n.top = center - half;
        n.bottom = center + half;
        let at = placed;
        while (at && this.screenHits[at - 1].top < n.top) at--;
        for (let j = placed; j > at; j--) this.screenHits[j] = this.screenHits[j - 1];
        this.screenHits[at] = n;
        placed++;
        n.cx = x; n.cy = center; n.alpha = Math.min(hush < 1 ? 0.7 : 1, (1 - k) * 3.3);
        quads.put(n.layout, x, center, n.unit * scale, n.rgb[0], n.rgb[1], n.rgb[2], n.alpha);
      }
    }
    this.shown = quads.end();
    this.labelsShown = placed;
  }
  // The labels placed in the last draw, for tools and tests: text, centre in CSS pixels, opacity and font size.
  snapshot() {
    const out = [];
    for (let i = 0; i < this.labelsShown; i++) {
      const n = this.screenHits[i];
      out.push({ text: n.text, x: n.cx, y: n.cy, alpha: n.alpha, size: n.size, style: n.style });
    }
    for (let i = 0; i < this.visibleStars; i++) {
      const m = this.projectedStars[i];
      out.push({ text: m.text, x: m.x, y: m.y, alpha: 1, size: STAR_SIZE, style: 'star' });
    }
    return out;
  }
  reset() {
    this.starMarks.length = 0;
    this.visibleStars = 0;
    this.labelsShown = 0;
    this.blast = null;
    for (const sum of this.blastTotals) sum.value = 0;
    for (const n of this.pool) n.active = false;
    this.active = this.clock = 0;
    this.lastPong = -Infinity;
    Object.assign(this.sweep, { on: false, raised: undefined, leaving: undefined, count: 0, tier: 0 });
    this.toy = undefined;
    this.loudTill = 0; this.lastWord = this.lastLink = undefined;
    this.tagCount = 0;
    this.quads.begin();
    this.quads.end();
    this.shown = 0;
  }
  dispose() {
    this.quads.dispose();
    this.atlas.dispose();
  }
}
