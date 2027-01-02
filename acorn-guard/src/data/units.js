// 3.2.0 compact big numbers: a count of health or damage of 10,000 or more is read in Korean units, so a late fight's '치명! 60333' and '151721' stop
// covering the screen: 1.2만, 6만, 15만, 1.2억. Pure (no DOM, no three.js), so the view's number labels, the HUD's tooltip and the tower sheet's totals share
// one rule and the tests can read its boundaries.
//
//   below 10,000          unchanged: `plain(value)` (String by default; the sheet and the tooltip pass their own grouped format, '9,999')
//   10,000 to 99,999      one decimal, a '.0' dropped:   1.2만, 6만, 9.9만
//   100,000 to 99,999,999 whole 만:                      10만, 15만, 1234만
//   100,000,000 up        one decimal under 10억, then whole:  1억, 1.2억, 15억, 1234억; 조 follows the same way from 10,000억
//
// The unit is chosen after the rounding, so a value never prints as '10.0만' or '10000만': 99,999 is 10만 and 99,999,999 is 1억. A fractional value is
// rounded to a whole one first (9,999.5 is the first to read as 1만), a negative one keeps its '-' in front, and a value that is not a number reads as zero.
// Acorn amounts (the wallet, the prices, the supply) do not go through this: they keep their own format.
// A share as a whole percent: percent(0.25) is 25 (the texts add the sign).
export const percent = value => Math.round(value * 100);
// Korean particles (은/는, 이/가, 과/와) depend on whether a word's last syllable has a final consonant. A last character that is not a Hangul
// syllable has none, except a digit (3.8.0, '봄숲 5는'): read aloud, 0, 1, 3, 6, 7 and 8 end in a consonant (영 일 삼 육 칠 팔), 2, 4, 5 and 9 do not.
const DIGIT_BATCHIM = '013678';
// '새총으로', '대포로', '거울로': a final ㄹ takes 로 as no final does.
export const ro = word => { const c = String(word).charCodeAt(String(word).length - 1) - 0xac00; return word + (batchim(word) && !(c >= 0 && c % 28 === 8) ? '으로' : '로'); };
export function batchim(word) {
  const text = String(word), last = text.charCodeAt(text.length - 1);
  if (last >= 0x30 && last <= 0x39) return DIGIT_BATCHIM.includes(text.at(-1));
  return last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
}
const UNITS = [[1e4, '만'], [1e8, '억'], [1e12, '조']];
const COMPACT_FROM = 10000;
export function compact(value, plain = String) {
  if (!Number.isFinite(value)) return plain(0);
  const a = Math.abs(value);
  if (a < COMPACT_FROM - 0.5) return plain(value);
  let at = 0, x = a / UNITS[0][0];
  while (at < UNITS.length - 1 && Math.round(x) >= 10000) x = a / UNITS[++at][0];
  const text = (x < 10 ? Math.round(x * 10) / 10 : Math.round(x)) + UNITS[at][1];
  return value < 0 ? '-' + text : text;
}
