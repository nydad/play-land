import { FEEL, NUMBER_STYLE, SYNERGY_HIT } from './feel.js';
import { GLYPH, GlyphAtlas, GlyphQuads } from './glyphs.js';
import { isSynergy, strongerStyle, strongerSyn } from './number-style.js';
import { compact } from '../data/units.js';
import { V5_GROW } from '../data/v5/grow.js';

const STAR_SIZE = 16;
// The word styles' words (3.6.0 '퐁!' is the rest): 3.7.0 솔숲's resin, 3.8.0 봄숲's shallows and the 수달 대장's failed dive.
const WORDS = { resin: '송진', resinAim: '송진!', shallows: '여울', splash: '첨벙!', flower: '꽃', yum: '냠냠', thud: '콰당!' };
// 3.9.0 꽃밭: every style that shows a word, not an amount ('퐁!' and the zone words: '꽃' over the bushes, '냠냠' over a bush that holds bodies).
const WORDY = new Set(['pong', 'pongBig', ...Object.keys(WORDS)]);
// 3.6.0 손맛 한 방: at most one white '퐁!' every PONG.gap seconds and PONG.alive of them at once (PONG.cheap on the phone's economy and crowded rungs).
export const PONG = Object.freeze({ gap: 0.2, alive: 3, cheap: 2 });
// 5.0.0 combat hierarchy: at most this many numbers are drawn at once, the most telling first (a bite, a purchase, a leader's or a critical hit, then the
// ordinary ones by size); the rest keep summing unseen. A number that is up stays up while its rank holds, and one that missed its moment
// (NUMBER_LATE s after its last hit) does not turn up late.
// Of those, `plain` may be ordinary hits and one may be a hit that barely worked (⊘ or the shield).
export const NUMBER_ROOM = Object.freeze({ phone: 5, desk: 9, plain: 3, weak: 1 });
const NUMBER_LATE = 0.22;
// 5.1.0: on a v5 board the blasts that fall on one horde add up to one figure: within so many metres and seconds.
const HORDE_SUM = { r: 3.2, time: 0.4 };
const rgbs = new Map();
// A CSS hex colour as sRGB floats: the label shader writes them to the canvas as they are, as the 2D canvas did.
function rgbOf(hex) {
  let rgb = rgbs.get(hex);
  if (!rgb) rgbs.set(hex, rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
  return rgb;
}

const STAR_RGB = rgbOf('#eae6ff');
// Damage numbers and the "★N" labels over towers. Their text is laid out here in CSS pixels, as it always was; the
// glyphs are quads of one instanced draw (glyphs.js) that the view renders after the scene, so no 2D canvas is
// laid over the game.
export class Numbers {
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
    this.quiet = null;
  }
  // The overlay scene and camera the view draws after the game scene (empty when nothing is showing).
  get overlay() { return this.quads.scene; }
  get overlayCamera() { return this.quads.camera; }
  get glyphs() { return this.quads.count; }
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
      // 5.1.0: a blast on a v5 board that did little says nothing.
      if (this.v5 && sum.value < V5_GROW.view.numberMin) { sum.value = 0; continue; }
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
      if (this.clock - this.lastPong < PONG.gap) return false;
      let alive = 0;
      for (const n of this.pool) if (n.active && n.style === 'pong') alive++;
      if (alive >= (this.cheap ? PONG.cheap : PONG.alive)) return false;
    }
    if (!this.add(id, 0, x, y, z, big ? 'pongBig' : 'pong')) return false;
    if (!big) this.lastPong = this.clock;
    return true;
  }
  // Returns whether the number shows (merged into one already up, or given a place): false when the budget had no room for it.
  add(id, value, x, y, z, style, blocked = false, maxHp = 0, blast = false, resist = false,
      boss = false, weight = maxHp > 0 ? Math.min(1, value / maxHp) : 0, syn = null) {
    // 5.0.0: a tick of less than one (poison, embers) is not worth a figure on a v5 board: the bar says it.
    if (this.v5 && value > 0 && value < 1) return false;
    // 5.1.0: a word stands over this place (hush below): only a leader's figures speak.
    if (this.quiet && !boss) { if (this.clock >= this.quiet.until) this.quiet = null; else if (Math.hypot(x - this.quiet.x, z - this.quiet.z) < this.quiet.r) return false; }
    const label = style === 'upgrade' || style === 'starUp';
    // 3.5.0 a worm's 둘로! is a word, not an amount: it never merges into the damage of the hits around it.
    // 3.6.0 '퐁!' is a word too, and 3.7.0 솔숲's '송진' and '송진!', and 3.8.0's '여울' and '첨벙!'.
    const pong = WORDY.has(style);
    const damage = !label && style !== 'multi' && style !== 'gold' && style !== 'split' && !pong;
    // 3.2.5 a resisted hit (⊘) is the least worth reading: it never displaces another number, crit or not (a boss's keeps its place).
    // 3.5.0 review: a snowball's ❄ number (the ball took the hit) was the first dropped under the budget and merged into the body's numbers of the
    // same window either way, so the cue was seldom seen: it ranks over an ordinary number and sums only with ❄ numbers (one per beetle a window).
    const ball = style === 'ball';
    // 3.6.0 a leader's gold '퐁!' ranks with the bites and purchases; the white one with the crits.
    const priority = label || style === 'multi' || style === 'gold' || style === 'bite' || style === 'pongBig' ? 3
      : resist && !boss ? 0 : boss || style === 'crit' || style === 'burn' || style === 'split' || pong || isSynergy(style) ? 2 : blast || ball ? 1 : 0;
    const end = priority ? this.limit : this.limit - 6;
    let chosen = null, oldest = null;
    for (let i = 0; i < end; i++) {
      const n = this.pool[i];
      if (!n.active) { chosen ??= n; continue; }
      if (label && n.style === style && n.id === id) { chosen = n; break; }
      const age = this.clock - n.born;
      const merge = blast ? n.blast && (style === 'crit') === (n.style === 'crit') &&
        age < (this.v5 ? HORDE_SUM.time : FEEL.blastNumberWindow) && (x - n.x) ** 2 + (z - n.z) ** 2 <= (this.v5 ? HORDE_SUM.r : 1.8) ** 2
        : damage && n.damage && n.id === id && !n.blast && age < FEEL.numberWindow && ball === (n.style === 'ball');
      if (merge) {
        n.value += value;
        n.weight += weight;
        n.blocked = blast ? n.blocked && blocked : n.blocked || blocked;
        n.resist = blast ? n.resist && resist : n.resist || resist;
        if (style === 'crit' || (isSynergy(style) && n.style !== 'crit') || (n.style === 'blocked' && style !== 'blocked')) n.style = style;
        n.syn = strongerSyn(n.syn, syn);
        n.boss ||= boss;
        if (priority > n.priority) { n.lift = 0; n.priority = priority; }
        n.x = x; n.y = y + 0.35; n.z = z;
        n.popped = this.clock;
        n.dirty = true;
        return true;
      }
      if (n.priority <= priority && (!oldest || n.priority < oldest.priority ||
          (n.priority === oldest.priority && n.born < oldest.born))) oldest = n;
    }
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
    n.x = x;
    n.y = y + 0.35;
    n.z = z;
    n.style = style;
    n.boss = boss;
    n.seen = false;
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
  // 5.1.0: the figures around a sweep's word or a finale's first shot make room for it (v5-grow.js), for `time` seconds.
  hush(x, z, r, time) {
    this.flushBlasts();
    for (const n of this.pool) if (n.active && !n.boss && Math.hypot(n.x - x, n.z - z) < r) { n.active = false; this.active--; }
    this.quiet = { x, z, r, until: this.clock + time };
  }
  label(n) {
    n.dirty = false;
    const amount = n.damage && n.value < 1 ? Math.round(n.value * 10) / 10 : Math.round(n.value);
    const upgrade = n.style === 'upgrade', starUp = n.style === 'starUp';
    const shown = n.style === 'bite' ? Math.max(0.1, Math.round(n.value * 10) / 10) : amount;
    const [color, base] = upgrade ? (amount===5 ? ['#d6ccff',30] : ['#ffe69a',25]) :
      starUp ? (amount===5 ? ['#d6ccff',30] : ['#c4bcff',26]) : NUMBER_STYLE[n.style];
    const word = WORDY.has(n.style);
    const size = upgrade || starUp || word || n.style === 'multi' ? base : Math.round(base * (n.boss && n.style === 'crit' ? 1.36 : 0.83 + Math.min(0.45, 0.40 * Math.sqrt(n.weight))));
    if (n.size === size && n.shown === shown && n.lastStyle === n.style && n.lastResist === n.resist && n.lastSyn === n.syn &&
        n.lastBlocked === n.blocked && n.version === this.atlas.version) return;
    n.size = size; n.shown = shown; n.lastStyle = n.style; n.lastSyn = n.syn;
    n.lastResist = n.resist; n.lastBlocked = n.blocked; n.version = this.atlas.version;
    // ⊘: this kind of attack barely works on that body (it was ▼, which read like 방어↓); the shield: armour took a real share.
    // 3.2.0: a count of damage of 10,000 or more reads in Korean units ('6만!', '불씨 1.2만': data/units.js); a bite, an acorn amount and a level
    // keep theirs. 5.0.0: a crit is gold, bigger and ends in '!'; a pairing is its icon in front.
    let text = (n.resist ? '⊘ ' : n.blocked ? '\u{1F6E1}\uFE0E ' : '') +
      (n.style === 'crit' ? (n.syn === null ? '' : SYNERGY_HIT[n.syn].word) : n.style === 'gold' ? '+' : n.style === 'burn' ? '불씨 ' :
        n.style === 'ball' ? '❄ ' : SYNERGY_HIT[n.style]?.word ?? '') + (n.damage && n.style !== 'bite' ? compact(shown) : shown) + (n.style === 'crit' ? '!' : '');
    if (n.style === 'multi') text = '×' + shown + '!';
    if (n.style === 'bite') text = '곳간 −' + shown;
    if (n.style === 'split') text = '둘로!';
    if (word) text = WORDS[n.style] ?? '퐁!';
    if (upgrade) text = 'Lv ' + shown + '!';
    if (starUp) text = '★' + shown + '!';
    // 5.1.0: the v5 boards write no exclamation mark anywhere.
    if (this.v5 && text.endsWith('!')) text = text.slice(0, -1);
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
  // Fills the glyph quads for this frame. The view draws them with the overlay scene afterwards.
  draw() {
    const quads = this.quads;
    if (!this.active && !this.starMarks.length) {
      if (this.shown) { quads.begin(); quads.end(); this.shown = 0; }
      return;
    }
    quads.begin();
    this.turn = (this.turn | 0) + 1;
    this.projectStars();
    for (let i = 0; i < this.visibleStars; i++) this.drawStar(this.projectedStars[i]);
    let placed = 0, plain = 0, weak = 0;
    const room = this.cheap ? NUMBER_ROOM.phone : this.v5 ? V5_GROW.view.numbers : NUMBER_ROOM.desk;
    // Place the bite, purchase and critical labels first so the swarm is displaced around them.
    for (let rank = 7; rank >= 0; rank--) {
      const priority = rank >> 1;
      for (const n of this.pool) {
        if (!n.active || n.priority !== priority || !!n.seen !== !!(rank & 1) || n.turn === this.turn) continue;
        n.turn = this.turn;
        // 3.7.0 솔숲: the zone's '송진' over its spots stays 2.4 s, long enough to be read once the camera is there.
        const k = (this.clock - n.born) / (n.style==='upgrade' || n.style==='starUp' ? 1.15 : n.style==='resin' || n.style==='shallows' || n.style==='flower' ? 2.4 : FEEL.numberLife);
        if (k >= 1) {
          n.active = false;
          this.active--;
          continue;
        }
        const v = this.camera.project(n.x, n.y, n.z, this.screen);
        if (!v.onScreen) continue;
        const dull = n.damage && !n.boss && (n.resist || n.blocked), minor = n.damage && priority === 0;
        if (placed >= room || (this.cheap && ((dull && weak >= NUMBER_ROOM.weak) || (minor && plain >= NUMBER_ROOM.plain))) ||
          (n.damage && !n.seen && this.clock - n.popped > NUMBER_LATE)) { n.seen = false; continue; }
        n.seen = true;
        if (dull) weak++;
        if (minor) plain++;
        if (n.dirty || n.version !== this.atlas.version) this.label(n);
        const popAge = n.popped === n.born ? k : (this.clock - n.popped) / FEEL.numberLife;
        const scale = this.calm ? 1 : popAge < 0.12
          ? 0.78 + 0.45 * Math.sin((popAge / 0.12) * Math.PI * 0.68)
          : 1 + 0.16 * Math.max(0, 1 - (popAge - 0.12) * 5);
        const x = v.x + n.drift * k, y = v.y - 10 - (this.calm ? 14 : 39) * k;
        n.left = x - n.width * scale * 0.5;
        n.right = x + n.width * scale * 0.5;
        const half = n.height * scale * 0.5;
        let center = y - n.lift;
        // Successive hits on a packed swarm should not look like one long number.
        // Place in descending screen order so one scan finds the next clear row.
        for (let i = 0; i < placed; i++) {
          const other = this.screenHits[i];
          if (n.right < other.left || n.left > other.right) continue;
          if (center + half > other.top && center - half < other.bottom) center = other.top - half - 1;
        }
        n.lift = y - center;
        n.top = center - half;
        n.bottom = center + half;
        let at = placed;
        while (at && this.screenHits[at - 1].top < n.top) at--;
        for (let j = placed; j > at; j--) this.screenHits[j] = this.screenHits[j - 1];
        this.screenHits[at] = n;
        placed++;
        n.cx = x; n.cy = center; n.alpha = Math.min(1, (1 - k) * 3.3);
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
    this.quiet = null;
    this.starMarks.length = 0;
    this.visibleStars = 0;
    this.labelsShown = 0;
    this.blast = null;
    for (const sum of this.blastTotals) sum.value = 0;
    for (const n of this.pool) n.active = false;
    this.active = this.clock = 0;
    this.lastPong = -Infinity;
    this.quads.begin();
    this.quads.end();
    this.shown = 0;
  }
  dispose() {
    this.quads.dispose();
    this.atlas.dispose();
  }
}
