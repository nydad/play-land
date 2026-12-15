import { SYNERGY_HIT } from './feel.js';

// What a damage number wears (3.2.0, pure so the rules can be tested without a canvas).
// A sim `hit` event gives one style: 'crit', else the pairing that strengthened it (감전 shock, 깨짐 shatter, 방어↓ sting, 약점 flip), else the
// small grey 'blocked' for armour that took a real share or a matchup that halves it, else 'poison' / 'normal'. A crit that a pairing
// strengthened keeps both: the crit's size and colour with the pairing's word too ("치명! 방어↓ 6702"), so the style stays 'crit' and the
// pairing travels beside it (`synOf`).
export const isSynergy = style => style in SYNERGY_HIT;
// 3.5.0 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): a 지렁이's split prints the soil-brown 둘로! instead of a number (split: the hit
// that split it, damage 0), and a hit a 쇠똥구리's snowball took prints snow-white with ❄ (ball), a crit too: the snow took it.
export const hitStyle = e => e.split ? 'split' : e.ball ? 'ball' : e.crit ? 'crit' : e.syn ?? (e.blocked || e.resist ? 'blocked' : e.dtype === 'poison' ? 'poison' : 'normal');
export const synOf = e => e.syn ?? null;
// 3.6.0 손맛 한 방: an animal the hero's own hand felled (his throw 'hero', the log's burst 'ult', the log rolling over it 'log', the fire it lays 'fire') goes
// '퐁!' in white over the fall; a leader's fall (whoever felled it) in gold and bigger. A tower's kill keeps its own poof, and a frost fox's look-alike is no kill.
export const PONG_BY = new Set(['hero', 'ult', 'log', 'fire']);
export const pongStyle = e => e.decoy ? null : e.boss ? 'pongBig' : PONG_BY.has(e.by) ? 'pong' : null;
// The ember's tick (a `dot` event of damage type blast) is the player's own fire, not a venom: it is drawn as 불씨, summed per patch.
export const isBurn = e => e.dtype === 'blast';

// One explosion shows one total per kind (an ordinary and a critical one). Its look does not depend on the order the victims were hit
// in: a pairing word if any victim's hit carried one (the fixed order below picks between two), then an ordinary number, and the small grey
// blocked number only when every victim's hit was blocked.
const SYN_ORDER = Object.keys(SYNERGY_HIT).reverse();      // shatter, flip, sting, shock: the later in the table, the weaker
const RANK_BLOCKED = 0, RANK_PLAIN = 1, RANK_SYN = 2;
export function styleRank(style) {
  if (style === 'crit') return 4;
  if (style === 'blocked') return RANK_BLOCKED;
  const at = SYN_ORDER.indexOf(style);
  return at < 0 ? RANK_PLAIN : RANK_SYN + (at + 1) / (SYN_ORDER.length + 1);
}
// The style that wins when two victims of one blast (or two hits merged into one number) disagree: the higher rank, the first on a tie.
export const strongerStyle = (a, b) => styleRank(b) > styleRank(a) ? b : a;
// The pairing word that wins between two (null: none).
export const strongerSyn = (a, b) => b === null ? a : a === null ? b : styleRank(b) > styleRank(a) ? b : a;
