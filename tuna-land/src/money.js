// 4~6단계처럼 값이 커지면 좁은 돈 칩·패드·계획 화면에 넣기 위해 줄여 쓴다.
//   money(1234) → '$1,234' · money(1234567) → '$1,234,567' · money(1234567, true) → '$1.23M' · money(2.5e9, true) → '$2.5B'
// short가 켜져 있을 때 백만 달러부터 줄인다. 그 아래는 달러 단위까지 쓴다.
const FULL = new Intl.NumberFormat('en-US');

export function money(v, short = false) {
  const n = Math.round(Number(v) || 0);
  const a = Math.abs(n);
  if (!short || a < 1e6) return `$${FULL.format(n)}`;
  const [d, s] = a >= 1e12 ? [1e12, 'T'] : a >= 1e9 ? [1e9, 'B'] : [1e6, 'M'];
  const x = a / d;
  // 세 자리 남짓으로 쓴다(1.23M · 12.3M · 123M). 소수점 아래 끝의 0만 지운다.
  // 정수 단위에서 먼저 내림해 2,050,000이 부동소수점 오차로 2.04M이 되지 않게 한다.
  const digits = x >= 100 ? 0 : x >= 10 ? 1 : 2;
  const unit = d / 10 ** digits;
  let t = (Math.floor(a / unit) / 10 ** digits).toFixed(digits);
  if (digits) t = t.replace(/0+$/, '').replace(/\.$/, '');
  return `${n < 0 ? '-' : ''}$${t}${s}`;
}

// 달러 기호 없이 숫자만(패드 값 글씨처럼 아이콘이 따로 있는 곳)
export function moneyNum(v, short = false) {
  return money(v, short).slice(1);
}
