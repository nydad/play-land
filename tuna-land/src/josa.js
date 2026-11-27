// 물건·코스 이름 끝 받침에 맞춰 조사를 붙인다.
// 숫자로 끝나면 읽는 소리로 가리고(0 영·1 일·3 삼·6 육·7 칠·8 팔은 받침이 있다), 한글·숫자가 아닌 끝(영문 등)은 받침이 있는 것으로 본다

// 끝 글자 받침: 0 없음, 8 ㄹ, 그 밖 있음(-1: 한글이 아님)
function lastJong(word) {
  const ch = String(word).trim().slice(-1);
  if (/[0-9]/.test(ch)) return '013678'.includes(ch) ? ('178'.includes(ch) ? 8 : 1) : 0;
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28;
  return -1;
}

const has = (word) => lastJong(word) !== 0;

export const objJosa = (word) => (has(word) ? '을' : '를');
export const subjJosa = (word) => (has(word) ? '이' : '가');
// (으)로: 받침이 없거나 ㄹ 받침이면 '로'
export const toJosa = (word) => {
  const j = lastJong(word);
  return j === 0 || j === 8 ? '로' : '으로';
};

// 이름 + 조사('고래 스테이크를', '통구이를', '여객선이')
export const withObj = (word) => `${word}${objJosa(word)}`;
export const withSubj = (word) => `${word}${subjJosa(word)}`;
