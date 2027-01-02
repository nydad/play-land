// v3.1.2 boss disable colours (docs/CONTENT-3.2.md §1). Every boss that stops towers has a signature colour and icon, and the
// warning circle, the stopped towers, the bubble over them, the minimap and the HUD banner all wear it. This module is
// data and plain lookups (no three.js, no DOM), so the view, the UI and the tests share it.
//
// A boss has up to three rows: `stun` (the tower stands still until the hero touches it: 포효, 울음, 충격, 개미산, 가시),
// `bury` (it is held in earth or ice until the hero stands beside it for HERO.wakeTime: 두더지 왕, the bear's slam, the
// frost fox) and `dark` (the owl's night: the tower still shoots, at half range, and clears by itself). The four late bosses (3.1.7) have
// their rows beside the older five; the sim's `stun` and `disable` events name a boss with `by` = the boss id.
//
// A look: color (the boss colour), icon (a glyph of view/disable-marks.js), label (the state, as the spec table names it),
// name (the colour word in a sentence: "빨간 초소"), fix (what the player does), accent (the shared accessory under the tower:
// 'mound' or 'ice'), glow (the colour of the soft light over the stopped tower), title (the toast's headline when it lands) and verb (what happens to the towers in a warning: "멈춰요",
// "묻혀요"), dust (the colour of the puffs a buried tower throws), tint (the sync() multiply of the stopped tower), css and ink (the
// bubble's background and a readable text colour on it).

const WHITE = 0xffffff;
function mix(a, b, k) {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const x = (a >> shift) & 255, y = (b >> shift) & 255;
    out |= Math.round(x + (y - x) * k) << shift;
  }
  return out;
}
const css = hex => '#' + hex.toString(16).padStart(6, '0');
function luma(hex) {
  return (0.299 * ((hex >> 16) & 255) + 0.587 * ((hex >> 8) & 255) + 0.114 * (hex & 255)) / 255;
}
function look(color, icon, label, name, fix, extra) {
  return Object.freeze({
    color, icon, label, name, fix, accent: null, dust: color, title: '', verb: extra?.accent ? '묻혀요' : '멈춰요', ...extra,
    tint: extra?.tint ?? mix(WHITE, color, 0.8),
    // The additive glow over a stopped tower: a pale colour would burn a bright tower white, so it is dimmed.
    glow: mix(0, color, luma(color) > 0.65 ? 0.42 : 0.8),
    css: css(color), ink: luma(color) > 0.58 ? '#33210f' : '#fff7e6',
  });
}
export const DISABLE_LOOK = {
  boar: { stun: look(0xff9a3c, 'star', '포효 기절', '주황', '손길로 깨워요', { title: '멧돼지가 돌진해요!' }) },
  moleking: { bury: look(0xb8814a, 'dirt', '흙에 묻힘', '흙갈색', '곁에서 파내요', { accent: 'mound', dust: 0xb08556, title: '초소가 흙에 묻혔어요!' }) },
  crowking: { stun: look(0xa77bff, 'feather', '울음 기절', '보라', '손길로 깨워요', { title: '까마귀 왕이 울어요!' }) },
  kingbeetle: { stun: look(0xffe14d, 'bolt', '충격 기절', '노란', '손길로 깨워요', { title: '껍데기가 깨지며 충격파!' }) },
  bear: {
    stun: look(0xff5c5c, 'star', '포효 기절', '빨간', '손길로 깨워요', { title: '곰이 포효했어요!' }),
    bury: look(0xdff1ff, 'snow', '내려찍기 묻힘', '하얀', '곁에서 파내요', { accent: 'mound', dust: 0xf2f9ff, tint: 0xdfeaff, title: '곰이 내리쳤어요!' }),
  },
  antking: { stun: look(0x8be04a, 'drop', '개미산 부식', '초록', '손길로 닦아요', { title: '개미산이 튀었어요!', verb: '부식돼요' }) },
  frostfox: { bury: look(0x9fe9ff, 'flake', '얼림', '하늘색', '곁에서 깨요', { accent: 'ice', dust: 0xdaf8ff, tint: 0xc6ecff, title: '초소가 얼어붙었어요!', verb: '얼어요' }) },
  owl: { dark: look(0x6f6cff, 'moon', '어둠', '남보라', '저절로 풀려요', { title: '부엉이가 어둠을 드리웠어요!', verb: '어두워져요' }) },
  hedgeking: { stun: look(0xff6fb5, 'thorn', '가시 기절', '분홍', '손길로 깨워요', { title: '가시가 박혔어요!', verb: '찔려 멈춰요' }) },
  // 3.7.0 솔숲 독수리 대장: it stops no tower; the row is its own colour (leaderLook: its gust on the road, its bar's road marker), the wind's mint.
  eagle: { stun: look(0x6fe3c4, 'feather', '바람', '민트', '홀씨 그물로 떨어뜨려요', { title: '독수리 대장이 바람을 일으켜요!', verb: '밀려요' }) },
  // 3.8.0 봄숲 수달 대장: it stops no tower either; its row is the brook's blue (its ripple cue, its bar's road marker), with the water drop.
  otterking: { stun: look(0x4fb6e6, 'drop', '잠수', '물빛', '분수로 적셔요', { title: '수달 대장이 잠수해요!', verb: '숨어요' }) },
  // 3.9.0 꽃밭 꽃사마귀 여왕: the green stop line (grass green, apart from the ant king's acid and the eagle's mint); a scarecrow takes it.
  mantis: { stun: look(0x3ccf6e, 'burst', '낫 멈춤', '풀빛', '손길로 깨워요', { title: '꽃사마귀 여왕이 초소를 붙잡았어요!', verb: '붙잡혀요' }) },
  // 4.0.0 풍차 언덕 큰뿔 사슴: it stops no tower (it charges); the plumbing's first row is the antler's tan (hue 40), track (a)'s to finish.
  stag: { stun: look(0xd8b46a, 'star', '돌진', '황토색', '불 통나무로 넘어뜨려요', { title: '큰뿔 사슴이 뿔을 낮췄어요!', verb: '밀려요' }) },
  // 6.0.0 호랑이 대장 (data/v6/wild/tiger.js): a tower it lands beside stands still for a moment.
  tiger: { stun: look(0xff7a1f, 'star', '쿵 울림', '귤색', '손길로 깨워요', { title: '호랑이가 쿵 내려앉았어요!' }) },
};
// A boss with no row (a mod, an old save's unknown id, a state forced by hand) stops towers the way the boar always did.
const FALLBACK = {
  stun: look(0xffa447, 'star', '기절', '주황', '손길로 깨워요'),
  bury: look(0xb8814a, 'dirt', '묻힘', '흙갈색', '곁에서 파내요', { accent: 'mound', dust: 0xb8a48b }),
  dark: look(0x6f6cff, 'moon', '어둠', '남보라', '저절로 풀려요'),
};
// Which row an event names: a stun or a stun warning is a `stun`, a buried tower (event 'disable') a `bury`. Only the events that name
// towers are listed; the owl's dark circles come from the boss's own state (`boss.darkness`, `lookOf(type, 'dark')` in disable-marks.js), not an event.
const KIND = { stun: 'stun', bossStunWarn: 'stun', disable: 'bury' };
// 3.1.8: the last six are the elite affixes' glyphs (plus, chevron, burst, shield, mound) and the ambush's exclamation mark.
// 3.4.0 'hat': the scarecrow's straw hat (the badge over a sheltered tower and the glyph round a fallen scarecrow), in the atlas's last cell.
export const ICONS = ['star', 'dirt', 'feather', 'bolt', 'drop', 'flake', 'moon', 'thorn', 'snow', 'plus', 'chevron', 'burst', 'shield', 'mound', 'bang', 'hat'];

// The row of a boss type; a boss that has no row of that kind uses the one it has (the ant king's acid is a `stun`, the frost
// fox's ice a `bury`), and an unknown boss the boar's.
export function lookOf(type, kind = 'stun') {
  const rows = DISABLE_LOOK[type];
  return rows?.[kind] ?? rows?.stun ?? rows?.bury ?? rows?.dark ?? FALLBACK[kind] ?? FALLBACK.stun;
}
// 3.2.0 the leader's own colour, the one the road marker of its bar, the roar's aura and the last stand's telegraph wear: its disable look (a stun, a burial or
// the owl's dark), and the bear's white of its slam instead of the red of its roar: the owner did not read a red ring (docs/CONTENT-3.2.md), so nothing a leader
// draws on the field is red or orange-red (tests/bosses.test.mjs reads the hue).
export const leaderLook = type => lookOf(type, type === 'bear' ? 'bury' : 'stun');
// The look of an event that names its boss: stun{towerIds,dur,by}, disable{towerId,dur,by}, bossStunWarn{id,...}. types maps a
// boss id to its type (the view's and the UI's DisableBook keep it from the spawn events); a list of the live bosses
// (state.bosses) answers too.
export function lookFor(event, types) {
  const kind = KIND[event.type] ?? 'stun', by = event.by ?? event.id;
  const type = types?.get ? types.get(by) : types?.find?.(b => b.id === by)?.type;
  return lookOf(type, kind);
}

// Which look each tower wears now. Not simulation state: events set it, the sim's own stunned/disabled seconds clear it.
// One book in the view and one in the UI, both fed the same events.
export class DisableBook {
  constructor() {
    this.types = new Map();
    this.towers = new Map();
  }
  clear() {
    this.types.clear();
    this.towers.clear();
  }
  // A boss showed up: spawn{id,enemy,boss}.
  see(event) {
    if (event.type === 'spawn' && event.boss) this.types.set(event.id, event.enemy);
  }
  typeOf(id, bosses) {
    return this.types.get(id) ?? bosses?.find(b => b.id === id)?.type;
  }
  // stun{towerIds,dur,by} and disable{towerId,dur,by}: remember the look of each tower it names (and when, on the caller's
  // clock). Returns that look.
  note(event, bosses, now = 0) {
    const kind = KIND[event.type];
    if (kind !== 'stun' && kind !== 'bury') return null;
    const found = lookOf(this.typeOf(event.by, bosses), kind);
    if (kind === 'stun') for (const id of event.towerIds ?? []) this.set(id, 'stun', found, event.dur, now);
    else this.set(event.towerId, 'bury', found, event.dur, now);
    return found;
  }
  set(id, kind, found, dur, now) {
    let r = this.towers.get(id);
    if (!r) this.towers.set(id, r = { stun: null, bury: null, stunDur: 0, buryDur: 0, stunAt: -Infinity, buryAt: -Infinity });
    r[kind] = found;
    r[kind + 'Dur'] = dur ?? 0;
    r[kind + 'At'] = now;
  }
  // The look of tower t's current state, or null when it works. A buried tower shows its burial first (it takes the longer
  // fix). A state with no event behind it (a save, a hand-forced state) wears the fallback. Clears what has run out.
  stateOf(t) {
    const r = this.towers.get(t.id);
    if (r) {
      if (!(t.stunned > 0) && r.stun) r.stun = null;
      if (!(t.disabled > 0) && r.bury) r.bury = null;
      if (!r.stun && !r.bury) this.towers.delete(t.id);
    }
    if (t.disabled > 0) return r?.bury ?? FALLBACK.bury;
    if (t.stunned > 0) return r?.stun ?? FALLBACK.stun;
    return null;
  }
  // How much of the state is left, 0..1 (1 when the event's length is not known).
  left(t) {
    const r = this.towers.get(t.id);
    if (t.disabled > 0) return r?.buryDur > 0 ? Math.min(1, t.disabled / r.buryDur) : 1;
    if (t.stunned > 0) return r?.stunDur > 0 ? Math.min(1, t.stunned / r.stunDur) : 1;
    return 0;
  }
  // How long tower t has worn its current state (Infinity when no event started it: a state forced by hand).
  age(t, now) {
    const r = this.towers.get(t.id), at = t.disabled > 0 ? r?.buryAt : r?.stunAt;
    return at === undefined ? Infinity : now - at;
  }
  // The look of a warning a boss holds (a stun circle, a burial mark or the owl's circle before it falls), by the boss's type.
  warningLook(bosses, warning) {
    for (const b of bosses) {
      if (b.burial === warning) return lookOf(b.type, 'bury');
      if (b.stunWarnings?.includes(warning)) return lookOf(b.type, 'stun');
      if (b.darkness?.includes(warning)) return lookOf(b.type, 'dark');
    }
    return FALLBACK.stun;
  }
}
