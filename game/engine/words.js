'use strict'
// 화면에 나가는 글은 모두 tell()을 거친다. 이름표를 사람 이름으로 바꾸고 조사를 받침에 맞춘다.
// 뒤에 붙은 괄호와 따옴표는 소리 내어 읽지 않는다.
const spoken = (word) =>
  String(word)
    .trim()
    .replace(/(\([^)]*\)|[”’"'」』》\]\s])+$/, '')
    // ‘미적분Ⅰ’의 로마 숫자는 1, 2로 읽는다.
    .replace(/Ⅰ$/, '1')
    .replace(/Ⅱ$/, '2')
// 영어 이름은 우리말로 적었을 때의 받침을 따른다. Jack은 잭, Scott은 스콧, David는 데이비드다.
const latinTail = (word) =>
  /^[A-Z0-9]+$/.test(word) ? /[LMNR]$/.test(word) : /([lmn]|ng|[aeiou](t|tt|k|ck|p|b|bb|c|g))$/i.test(word)
const hasTail = (text) => {
  const word = spoken(text),
    code = word.charCodeAt(word.length - 1)
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 > 0
  return /\d$/.test(word) ? /[013678]$/.test(word) : latinTail(word)
}
const tailIsRieul = (text) => {
  const word = spoken(text),
    code = word.charCodeAt(word.length - 1)
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 === 8
  return /[178]$/.test(word) || (/[A-Za-z]$/.test(word) && /l$/i.test(word))
}
function particle(word, pair) {
  const [closed, open] = pair.split('/')
  if (closed === '으로') return hasTail(word) && !tailIsRieul(word) ? closed : open
  return hasTail(word) ? closed : open
}
// 우리말에서 받침 있는 이름은 이야기 속에서 '서윤이'가 된다. 부를 때만 '서윤아'다.
const calledName = (name) => (hasTail(name) && /[가-힣]$/.test(name) ? name + '이' : name)
const friendNames = [
  ['도윤', '시우', '준서', '지안'],
  ['하린', '소율', '나은', '채원'],
]
const crushNames = [
  ['서아', '유나', '다인'],
  ['은우', '이안', '태오'],
]
// 우리 아이와 헷갈리는 이름. 첫 글자가 같으면(채은과 채원) 끝 글자만 다른 이름이 된다.
// flags.names 가 없는 옛 저장은 그동안 부르던 이름이 바뀌지 않게 똑같은 이름만 뺀다.
const soundsLike = (s, n) => n === s.name || (!!s.flags?.names && n[0] === s.name[0])
function otherName(s, pool, key) {
  const names = pool.filter((n) => !soundsLike(s, n))
  return names[Math.floor(randomAt(s.seed, 'name/' + key) * names.length)]
}
// 전학을 가면 단짝이 새로 생긴다. 옛 동네 단짝의 이야기를 할 때만 {옛친구}라고 적는다.
const oldBuddy = (s) => otherName(s, friendNames[s.family.girl ? 1 : 0], 'buddy'),
  // 전학을 가거나(newSchool) 절교한 채로 끝나면(parted) 그 뒤의 단짝은 새로 사귄 아이다.
  buddyAt = (s, turn) => {
    const gone = [oldBuddy(s)]
    for (const when of [s.flags?.newSchool, s.flags?.parted].filter((t) => t != null && t <= turn).sort((a, b) => a - b))
      gone.push(otherName(s, friendNames[s.family.girl ? 1 : 0].filter((n) => !gone.includes(n)), 'buddy/' + when))
    return gone.at(-1)
  }
const buddyName = (s) => buddyAt(s, s.turn)
// 큰일마다 나오는 다른 아이 둘. 일이 바뀌면 이름도 바뀐다.
const castNames = [
  ['지호', '현준', '승민', '태윤', '재민', '윤호', '성빈', '건우', '정후'],
  ['예나', '지유', '수아', '민서', '가은', '유진', '서영', '다은', '혜원'],
]
const castName = (s, n) => {
  // 우리 아이와 첫 글자가 같으면(지우와 지유) 글에서 누가 누구인지 헷갈린다.
  let names = castNames[s.family.girl ? 1 : 0].filter((x) => x[0] !== s.name[0])
  const now = affairNow(s),
    began = (id) => s.seen?.[affairs[id]?.open] ?? Infinity
  // 앞의 큰일 둘에서 나온 아이는 뺀다. 신고한 아이가 다음 해에 스터디를 같이 하자고 하면 말이 안 된다.
  const before = Object.keys(s.affairs || {})
    .filter((id) => id !== now && began(id) < began(now))
    .sort((a, b) => began(a) - began(b))
    .slice(-2)
  for (const id of before) {
    const pair = castPair(s, id, names)
    names = names.filter((x) => !pair.includes(x))
  }
  return castPair(s, now, names)[n]
}
const castPair = (s, id, names) => {
  const from = Math.floor(randomAt(s.seed, 'cast/' + id) * names.length)
  return [0, 1].map((k) => names[(from + k) % names.length])
}
// 짝사랑이 퍼진 일(leak)의 그 애는 첫사랑으로 여러 해 이어지는 아이와 다른 아이다. 예전부터 있던 장갑 이야기(hearts.js 의 gloves)만 같은 아이로 이어진다.
const crushName = (s) => {
  const pool = crushNames[s.family.girl ? 1 : 0],
    name = otherName(s, pool, 'crush')
  if (![affairAside, s.affair?.id, s.omen?.id].includes('leak') || typeof hearts === 'undefined' || hearts.is(s, 'gloves')) return name
  return pool.find((n) => n !== name && !soundsLike(s, n))
}
// 이웃도 이사를 가면 바뀐다. 카레 사진을 보고 따라 이사 온 집만 옛 이웃 그대로다.
const neighborName = (s) => {
  const old = soundsLike(s, '민준') ? '현우' : '민준'
  return s.flags?.moved == null || s.seen?.['z-moved-neighbor'] != null ? old : ['현우', '건우'].find((n) => n !== old && !soundsLike(s, n))
}
function subjectBy(s, best) {
  const core = [0, 1, 2, 3, 4].map((i) => [s[skills[i]] ?? 0, i])
  core.sort((a, b) => (best ? b[0] - a[0] : a[0] - b[0]))
  return skills[core[0][1]]
}
const raisedByMom = (s) => s.elder?.mom == null || !!s.elder.mom,
  grewElsewhere = (s) => !!townShort(s.elder?.area) && s.elder.area !== s.area
const nameTags = {
  // 앞 회차에서 키운 아이. {첫째}는 이름, {형}은 둘째가 부르는 말이다. 둘째를 키우는 집에서만 쓴다.
  첫째: (s) => (s.elder ? calledName(s.elder.name) : '첫째'),
  첫째이름: (s) => s.elder?.name || '첫째',
  형: (s) => (s.elder?.girl ? (s.family.girl ? '언니' : '누나') : s.family.girl ? '오빠' : '형'),
  // 앞 회차의 아이가 부모가 된 집에서 나를 키운 분, 곧 앞 회차의 나다. {내부모}는 내가 부르는 말, {집어른}은 ‘할머니’나 ‘할아버지’, {다른어른}은 그 짝이다.
  // {동네어른}은 아이가 부르는 말이다. 그냥 ‘할머니’라고 하면 {짝}네 할머니와 헷갈려서 ‘은평구 할머니’나 ‘외할머니’로 적는다.
  내부모: (s) => (raisedByMom(s) ? '엄마' : '아빠'),
  집어른: (s) => (raisedByMom(s) ? '할머니' : '할아버지'),
  다른어른: (s) => (raisedByMom(s) ? '할아버지' : '할머니'),
  동네어른: (s) => (grewElsewhere(s) ? townShort(s.elder.area) + ' ' : s.family.mom ? '외' : '친') + (raisedByMom(s) ? '할머니' : '할아버지'),
  // 나와 같이 자란 앞앞 회차의 아이. {형제}는 내가 부르는 말, {이모}는 우리 아이가 부르는 말이다.
  형제: (s) => (s.elder?.sib?.girl ? (s.family.mom ? '언니' : '누나') : s.family.mom ? '오빠' : '형'),
  이모: (s) => (s.elder?.sib?.girl ? (s.family.mom ? '이모' : '고모') : s.family.mom ? '외삼촌' : '큰아빠'),
  아이: (s) => calledName(s.name),
  이름: (s) => s.name,
  나: (s) => (s.family.mom ? '엄마' : '아빠'),
  다른부모: (s) => (s.family.mom ? '아빠' : '엄마'),
  짝: (s) => (s.family.mom ? '남편' : '아내'),
  딸: (s) => (s.family.girl ? '딸' : '아들'),
  친구: (s) => calledName(buddyName(s)),
  // 한 반이어야 말이 되는 이야기에 나오는 친구. 단짝과 반이 갈린 해에는 옆자리 아이가 대신 나온다(klass.js).
  반친구: (s) => {
    const row = typeof klass === 'undefined' ? null : klass.buddyIn(s)
    return calledName(row && !row.same ? castName(s, 1) : buddyName(s))
  },
  친구이름: (s) => buddyName(s),
  // 우리 집 냉장고를 처음 연 날의 단짝. 그 뒤로 전학을 가도 이 아이 이야기는 이 아이 이야기다.
  단짝: (s) => calledName(buddyAt(s, s.seen?.['f-fridge'] ?? s.turn)),
  옛친구: (s) => calledName(oldBuddy(s)),
  // 절교한 채로 멀어진 단짝. 그 일이 끝난 뒤의 글에서만 쓴다.
  멀어진친구: (s) => calledName(buddyAt(s, (s.flags?.parted ?? s.turn + 1) - 1)),
  // 지금 벌어진 큰일에서 부딪히는 아이와, 그 사이에 낀 아이
  상대: (s) => calledName(castName(s, 0)),
  셋째: (s) => calledName(castName(s, 1)),
  그애: (s) => calledName(crushName(s)),
  그애이름: (s) => crushName(s),
  이웃: (s) => calledName(neighborName(s)),
  이웃이름: (s) => neighborName(s),
  동네: (s) => townShort(s.area),
  학교: (s) => s.school || '고등학교',
  // 중학교 때 냉장고에 적어 붙인 고등학교. 영재학교 발표를 기다리는 동안에는 과학고가 아니라 그 학교다(highs.js 의 aimNote 와 같다).
  목표학교: (s) => {
    const kind = s.high?.aim,
      gift = s.high?.sent?.gift
    return kind ? highName(s, kind === 'sci' && gift && gift.in == null ? 'gift' : kind) : '가고 싶은 고등학교'
  },
  // 일반고로 옮긴 집의 전에 다니던 고등학교
  옛학교: (s) => {
    const kind = s.high?.left?.[1] ?? (s.flags?.leftJasa != null ? 'jasa' : ''),
      sent = s.high?.sent
    return kind ? highName(s, kind === 'sci' && sent?.gift?.in ? 'gift' : kind === 'work' && !sent?.work?.in && sent?.job?.in ? 'job' : kind) : '전에 다니던 학교'
  },
  // 고1 봄에 아이가 책상 앞에 붙인 대학과, 그 옆에 붙인 조금 가까운 대학
  목표: (s) => colleges[goalOf(s)].title,
  가까운목표: (s) => colleges[nearGoal(s)].title,
  약한과목: (s) => subjectBy(s, false),
  강한과목: (s) => subjectBy(s, true),
  친정: (s) => (s.family.mom ? '친정' : '본가'),
  시댁: (s) => (s.family.mom ? '시댁' : '처가'),
}
const townShort = (i) =>
  ['은평구', '대치동', '목동', '분당', '수성구', '남해', '해운대', '중계동', '평촌', '둔산동', '봉선동'][i]
// 짝을 적지 않은 '{짝}이었다'도 받침을 보고 '아내였다'로 바로잡는다.
const tagPattern =
  /\{([가-힣]+)\}(?:(이에요\/예요|이랑\/랑|으로\/로|이네\/네|이야\/야|이라\/라|이다\/다|이\/가|은\/는|을\/를|과\/와|아\/야)|(이었|이에요|이예요|이고|이지|이면|이든|이나|이니|이잖|이야(?!기)|이네|이라|이랑|이다)(?!\/))?/g
const openEnd = { 이었: '였', 이에요: '예요', 이예요: '예요' }
// extra 는 그 자리에서만 쓰는 이름표다. 예: tell(s, '{과목} 학원', { 과목: '수학' })
function tell(s, text, extra = null) {
  const body = typeof text === 'function' ? text(s) : text
  return String(body ?? '').replace(tagPattern, (whole, tag, pair, stem) => {
    const word = extra?.[tag] ?? nameTags[tag]?.(s)
    if (word == null) return whole
    if (stem) return word + (hasTail(word) ? stem : (openEnd[stem] ?? stem.slice(1)))
    return word + (pair ? particle(word, pair) : '')
  })
}
// 이야기의 조건과 글에서 함께 쓰는 짧은 물음
const has = (s, slot) =>
  (s.board || []).some((k) => k === slot || (!slot.includes(':') && k.split(':')[0] === slot))
const lessonsOf = (s) => (s.board || []).filter((k) => ['academy', 'tutor', 'live'].includes(k.split(':')[0])).length
const on = (s, flag) => {
  const v = s.flags?.[flag]
  return v === true || (typeof v === 'number' && v >= s.turn)
}
// 효과 글: '신뢰+3 현금-5'. 이야기에서는 화면 이름을, 코드에서는 예전 이름을 쓴다.
const effectAlias = {
  의욕: '열정',
  기분: '열정',
  피곤: '피로',
  짜증: '예민',
  꾸준: '성실',
  스스로: '자율',
  운: '행운',
  짝신뢰: '다른신뢰',
  짝체력: '배우자',
  돈: '현금',
  수리: '수학',
  언어: '국어',
  탐구: '과학',
}
const statNames = {
  열정: '{이름} 의욕',
  피로: '{이름} 피곤함',
  스트레스: '{이름} 스트레스',
  성실: '{이름} 꾸준함',
  집중: '{이름} 집중력',
  자율: '{이름} 스스로 하기',
  친구: '{이름} 친구 사이',
  신뢰: '{이름} ♥ 나 사이',
  다른신뢰: '{이름} ♥ {짝} 사이',
  부부: '우리 부부 사이',
  체력: '내 체력',
  예민: '내 짜증',
  배우자: '{짝} 체력',
  행운: '수능 날 운',
  정보: '입시 정보',
  현금: '통장',
  대학통장: '대학 통장',
  국어: '국어',
  수학: '수학',
  영어: '영어',
  사회: '사회',
  과학: '과학',
  표현: '예체능',
  인문: '글과 사회에 관심',
  자연: '수학과 과학에 관심',
  의약: '생명과 건강에 관심',
  예술: '예체능에 관심',
}
const badWhenHigh = ['피로', '스트레스', '예민']
function readEffects(str) {
  return [...String(str || '').matchAll(/([가-힣]+)([+-]\d+(?:\.\d+)?)/g)].map(([, k, n]) => [
    effectAlias[k] || k,
    Number(n),
  ])
}
const statName = (s, key) => tell(s, statNames[key] || key)
