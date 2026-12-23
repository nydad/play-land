'use strict'
// 대학 통장. 초6 봄에 하나 만들어 다달이 붓고, 급할 때는 깰지 말지 고민하고, 졸업하는 날 정리해서 첫 등록금을 낸다.
// 돈은 s.대학통장 에, 넣고 뺀 자취는 s.fund 에 있다. 달을 닫을 때 course.js 가 fundMonth 를 부른다.
const fundSteps = [0, 5, 10, 20, 30, 50]
// 사립대 등록금 어림값. 학교마다 다른 진짜 값은 붙은 뒤에 offerCosts 가 셈한다.
const fundGoals = [
  [410, '한 학기'],
  [820, '한 해'],
  [1640, '두 해'],
  [3280, '네 해'],
]
// 이야기에서 다달이 넣을 돈을 정한다. 통장이 없으면 만든다.
function openFund(s, each) {
  if (s.fund) return void (s.fund.each = each)
  s.fund = { each, from: s.turn, book: [], missed: 0, told: {} }
  s.대학통장 = 0
  fundBook(s, 0, '통장을 만들었다')
}
function fundBook(s, n, why, kind = '') {
  s.fund.book.push({ turn: s.turn, n: Math.round(n), why, kind })
}
// 이번 달에 넣을 돈. 통장이 비어 있으면 월급날에 못 넘어간다.
const fundSaving = (s) => (s.fund && !s.fund.closed && s.현금 >= 0 ? s.fund.each : 0)
function fundMonth(s, n) {
  const f = s.fund
  if (!f || f.closed) return
  const before = s.대학통장
  if (n) {
    f.missed = 0
    s.대학통장 += n
    fundBook(s, n, '', 'in')
  } else if (f.each) {
    f.missed++
    fundBook(s, 0, '', 'miss')
    if (f.missed === 1 || f.missed === 3) f.say = 'miss' + f.missed
  }
  // 설날이 든 1월을 닫을 때 넣는다. 말은 설을 쇠고 난 2월에 나온다.
  if (month(s) === 1) {
    s.대학통장 += 10
    fundBook(s, 10, '세뱃돈', 'gift')
    f.say ||= 'gift'
  }
  // 이자는 한 해 3%쯤. 한 해에 한 번 붙는다.
  if (month(s) === 12) {
    const extra = Math.round(s.대학통장 * 0.026)
    s.대학통장 += extra
    if (extra) fundBook(s, extra, '이자', 'rate')
  }
  const step = [100, 300, 500, 1000, 1500, 2000, 3000].findLast((v) => before < v && s.대학통장 >= v)
  if (step) f.say = 'at' + step
}
// 통장에 넣거나 뺀 돈이 이야기에서 나오면 자취를 남긴다. applyEffects 뒤에 부른다.
function fundMoved(s, moved, why) {
  const n = moved.find(([k]) => k === '대학통장')?.[1]
  if (n && s.fund) fundBook(s, n, why, n < 0 ? 'out' : 'back')
}
const fundLines = {
  at100: [
    'bank',
    'couple',
    '대학 통장이 100만 원을 넘었다. {짝}이/가 화면을 찍어서 나한테 보냈다. 모으면 모이기는 하는구나 싶다.',
  ],
  at300: [
    'kitchenNight',
    'me',
    '대학 통장이 300만 원을 넘었다. 은행 앱이 축하한다면서 적금을 하나 더 들라고 했다.',
  ],
  at500: [
    'dinner',
    'family',
    '대학 통장이 500만 원을 넘었다. {아이}이/가 물었다. “이거 지금 쓰면 안 되는 거지?” 안 된다고 했다. “그냥 물어본 거야.”',
  ],
  at1000: [
    'kitchenNight',
    'couple',
    '대학 통장이 천만 원을 넘었다. {짝}이/가 케이크를 사 왔다. 케이크 값은 어디서 났냐고 물으니 대답을 안 한다.',
  ],
  at1500: [
    'kitchenNight',
    'couple',
    '대학 통장이 1,500만 원을 넘었다. 그동안 아껴 쓴 보람이 있다고 {짝}과/와 맥주를 한 캔씩 마셨다.',
  ],
  at2000: [
    'kitchenNight',
    'couple',
    '대학 통장이 2천만 원을 넘었다. {짝}이/가 비밀번호를 바꾸자고 했다. 지금 번호는 {아이} 생일이라서 {아이}이/가 안다.',
  ],
  at3000: [
    'playground',
    'couple',
    '대학 통장이 3천만 원을 넘었다. {짝}이/가 차 한 대 값이라고 했다. 아무리 급해도 이 돈은 없는 셈 치기로 했다.',
  ],
  miss1: [
    'kitchenNight',
    'meOnly',
    '월급날 대학 통장으로 갈 돈이 모자랐다. 문자가 왔다. ‘보내는 분: 나. 받는 분: 나. 잔액이 부족합니다.’',
  ],
  miss1b: [
    'living',
    'couple',
    '이번 달도 대학 통장에 돈을 못 넣었다. {짝}이/가 물었다. “다음 달에 두 배로 넣으면 되지?” 지난번에도 그렇게 말했다.',
  ],
  miss3: [
    'kitchenNight',
    'meOnly',
    '대학 통장에 석 달째 돈을 못 넣었다. 은행 앱을 열었더니 ‘오랜만이에요!’ 하고 반겨 준다.',
  ],
  miss3b: [
    'kitchenNight',
    'couple',
    '대학 통장에 석 달째 돈을 못 넣었다. {짝}과/와 식탁에 앉아 줄일 데를 찾아봤는데, 뺄 만한 게 없어서 답답했다.',
  ],
  gift: [
    'living',
    'child',
    '{아이}이/가 세뱃돈 봉투에서 10만 원을 세어 대학 통장에 넣으라고 줬다. “반만이야. 나머지 반은 급하게 쓸 데가 있어.”',
  ],
  lump: [
    'kitchenNight',
    'couple',
    '남은 돈을 대학 통장으로 옮겼다. {짝}이/가 “잘했어” 하고는 쇼핑 앱 장바구니에 방금 담은 걸 도로 뺐다.',
  ],
  dip: [
    'kitchenNight',
    'meOnly',
    '대학 통장에서 100만 원을 꺼냈다. 앱이 ‘정말 꺼내시겠어요?’ 하고 또 물어서 잠깐 망설였다. 형편이 풀리면 꼭 다시 채워 놓을 생각이다.',
  ],
}
// 흐르는 화면에 섞이는 한 줄. ruleLine 과 같은 모양이다.
function fundLine(s) {
  if (s.hush > 0 || !fundLines[s.fund?.say]) return null
  const said = s.fund.say,
    // 같은 일이 또 생기면 다른 말로 한다.
    key = s.fund.told[said] != null && fundLines[said + 'b'] ? said + 'b' : said
  s.fund.say = ''
  // 같은 줄은 한 번만. 못 넣은 달은 한 해쯤 지나면 다시 말한다.
  if (
    s.fund.told[key] != null &&
    s.turn - s.fund.told[key] < (/^at/.test(key) ? 999 : key === 'gift' ? 999 : 30)
  )
    return null
  s.fund.told[key] = s.turn
  const [place, who, text] = fundLines[key]
  return {
    act: 'fund',
    text: tell(s, text),
    out: null,
    day: null,
    key: '',
    place,
    who,
    face: /^miss|dip/.test(key) ? 'uneasy' : 'home',
    run: 'walk',
    emote: '',
    light: '',
    moved: [],
  }
}
// 통장에 찍힌 줄. 다달이 넣은 것은 한 해씩 묶는다.
function fundRows(s) {
  const rows = []
  let have = 0
  const years = [...new Set(s.fund.book.map((r) => Math.floor(r.turn / 12)))]
  for (const y of years) {
    const list = s.fund.book.filter((r) => Math.floor(r.turn / 12) === y),
      put = list.filter((r) => r.kind === 'in'),
      miss = list.filter((r) => r.kind === 'miss').length,
      by = (r) => ({ when: stamp({ turn: r.turn }), why: r.why, n: r.n, kind: r.kind })
    const add = (row) => {
      have += row.n
      rows.push({ ...row, have })
    }
    for (const r of list.filter((r) => r.turn === s.fund.from && !r.kind)) add(by(r))
    if (put.length)
      add({ when: grades[y], why: `돈을 ${put.length}번 넣음`, n: sum(put.map((r) => r.n)), kind: 'in' })
    if (miss) add({ when: grades[y], why: `돈을 못 넣은 달이 ${miss}달`, n: 0, kind: 'miss' })
    for (const r of list.filter((r) => ['out', 'back', 'gift', 'rate', 'pay'].includes(r.kind))) add(by(r))
  }
  return rows
}
const fundReach = (have) => fundGoals.findLast(([v]) => have >= v)
const fundMan = (n) => Math.round(n).toLocaleString('ko-KR') + '만'
// 졸업하는 날. 봄에 갈 학교에 낼 돈을 대학 통장, 살림 통장, 학자금 대출 차례로 낸다. endings.js 의 enroll 이 부른다.
function settleTuition(s, cost) {
  const need = cost?.need || 0,
    had = s.대학통장 || 0,
    from = Math.min(had, need),
    cash = Math.min(need - from, Math.max(0, s.현금)),
    loan = need - from - cash
  if (from) fundBook(s, -from, '첫 등록금' + (cost.deposit ? '과 자취방 보증금' : ''), 'pay')
  s.대학통장 = had - from
  s.현금 -= cash
  const paid = { turn: s.turn, need, had, from, cash, loan, left: s.대학통장 }
  if (s.fund) s.fund.closed = paid
  return paid
}
// 결말의 돈 이야기에 붙는 한 줄
function fundEnding(s) {
  const f = s.fund?.closed
  if (!f || !f.had) return ''
  if (!f.need)
    return f.had >= 100
      ? `대학 통장에는 ${fundMan(f.had)} 원이 그대로 있다. 어디에 쓸지는 {아이}이/가 정하기로 했다.`
      : ''
  if (f.loan) return '대학 통장을 다 털고도 첫 등록금이 모자랐다.'
  const reach = fundReach(f.left)
  return reach
    ? `등록금을 내고도 대학 통장에 ${reach[1]} 등록금이 더 남았다.`
    : f.cash
      ? '대학 통장을 다 털고, 모자란 등록금은 살림 통장에서 보탰다.'
      : `첫 등록금은 ${stamp({ turn: s.fund.from })}부터 부은 대학 통장에서 냈다.`
}
// 한 번이라도 돈을 넣은 집만 은행에 간다.
const fundWaits = (s) => !!s.fund?.closed && !s.fund.closed.seen && s.fund.book.some((r) => r.n > 0)

const storiesFund = [
  {
    id: 'u-open',
    at: '초6-4',
    week: 2,
    if: (s) => !s.fund,
    must: true,
    topic: '돈',
    place: 'bank',
    who: 'couple',
    tone: 'listen',
    alarm: 'pay',
    title: '{아이} 대학 통장 만들기',
    text: '“자녀분 앞으로 대학 통장 하나 만드시겠어요?” 은행 직원이 종이를 보여 줬다. ‘대학 4년 등록금 3,280만 원.’ 많이 드는 줄은 알았지만 숫자로 보니 {짝}도 나도 놀랐다.',
    pick: [
      {
        say: '한 달에 10만 원씩 넣는다',
        mark: '아끼기',
        fx: '부부+3 짜증+3',
        fund: 10,
        tip: '이제 다달이 대학 통장으로 10만 원이 가요. 수첩의 ‘우리 집’에서 바꿀 수 있어요.',
        then: '통장에 이름을 붙일 수 있다고 해서 {짝}이/가 ‘{아이} 대학 가자’라고 적었다. 다들 그렇게 적는단다. 집에 와서 보여 줬더니 {아이}이/가 물었다. “나 대학 가?”',
      },
      {
        say: '한 달에 30만 원씩 넣는다',
        mark: '돈',
        fx: '부부+5 짜증+6',
        fund: 30,
        tip: '이제 다달이 대학 통장으로 30만 원이 가요. 수첩의 ‘우리 집’에서 바꿀 수 있어요.',
        then: '첫 달 치를 넣고 나오는데 {짝}이/가 말했다. “우리 대단하다.” 뿌듯하기는 한데, 이제 외식은 좀 줄여야 할 것 같다. 저녁은 집에서 라면을 끓였다.',
      },
      {
        say: '통장만 만들고 돈은 나중에 넣는다',
        mark: '기다리기',
        fx: '짜증-3 부부-3',
        fund: 0,
        tip: '형편이 될 때 수첩의 ‘우리 집’에서 넣기 시작할 수 있어요.',
        then: '통장 첫 줄에 0원이 찍혔다. 집에 오는 길에 {짝}이/가 말했다. “대학까지 육 년 열한 달 남았네.” 멀어 보여도 금방일 것 같아서 마음이 급해졌다.',
      },
    ],
  },
  {
    id: 'u-raise',
    from: '중1-5',
    to: '고2-2',
    if: (s) => s.fund && s.fund.each <= 10 && s.현금 > 1300,
    weight: 4,
    topic: '돈',
    place: 'living',
    who: 'family',
    face: 'home',
    alarm: 'pay',
    title: '이번 달은 돈이 남았다',
    text: '“이번 달은 돈이 좀 남는데?” {짝}이/가 통장을 보고 좋아했다. 자주 있는 일이 아니라서 어디에 쓸지 고민이다. {아이}은/는 고기를 먹자고 한다.',
    pick: [
      {
        say: '이제 대학 통장에 30만 원씩 넣는다',
        mark: '아끼기',
        fx: '부부+3 짜증+4',
        fund: 30,
        then: '자동이체를 30만 원으로 바꿨다. “이제 돈 남는 달은 없겠다.” {짝}이/가 말했다. 저녁은 고기 대신 달걀말이를 했더니 {아이}이/가 고기 먹는 줄 알았다며 입이 나왔다.',
        face: 'giggle',
      },
      {
        say: '대학 통장에 500만 원을 한꺼번에 넣는다',
        mark: '돈',
        fx: '현금-500 대학통장+500 부부+4 짜증+4',
        who: 'couple',
        then: '막상 500만 원을 보내려니 손이 떨려서 {짝}이랑/랑 같이 눌렀다. 살림 통장이 확 줄었으니 이번 주는 냉장고에 있는 걸로 먹기로 했다.',
      },
      {
        say: '셋이 고기를 먹으러 간다',
        mark: '웃기',
        fx: '현금-18 신뢰+5 의욕+4 부부+2',
        place: 'snack',
        tag: '동네 고깃집',
        face: 'cheer',
        then: '“내가 구울게. 이거 비싼 거잖아.” {아이}이/가 집게를 안 내놓더니 한 점도 안 태웠다. 다음 달에는 남은 돈이 없었지만, 오랜만에 셋이 웃으면서 먹어서 아깝지 않았다.',
      },
    ],
  },
  {
    id: 'u-cut',
    from: '초6-8',
    to: '고3-8',
    if: (s) => s.fund?.each > 0 && s.fund.missed >= 3,
    weight: 5,
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'tired',
    alarm: 'chat',
    title: '대학 통장에 넣을 돈이 없다',
    text: '대학 통장에 석 달 넘게 돈을 못 넣었다. 월급날마다 잔액이 부족하다는 문자가 온다. {짝}이/가 말했다. “이 문자만 안 와도 살겠다.”',
    pick: [
      {
        say: '한 달에 넣는 돈을 5만 원으로 줄인다',
        mark: '아끼기',
        fx: '짜증-4 부부-2',
        fund: 5,
        no: (s) => s.fund?.each <= 5 && '벌써 한 달에 5만 원이에요.',
        then: '“이러면 대학은 1학년만 보내는 건가?” {짝}이/가 물었다. 2학년부터는 장학금을 받을 거라고 했다. {아이}한테는 아직 말 안 했다.',
        tone: 'smile',
      },
      {
        say: '형편이 나아질 때까지 돈을 안 넣는다',
        mark: '쉬게',
        fx: '짜증-6 부부-3',
        fund: 0,
        then: '자동이체를 끄려고 하니 앱이 ‘잠시 쉬어 가시겠어요?’ 하고 물었다. ‘예’를 누르고 나니 당장 숨통은 트이는데 {아이}한테 좀 미안했다.',
      },
      {
        say: '배달 음식을 끊고 넣던 만큼 넣는다',
        mark: '규칙',
        fx: '현금+30 체력-5 신뢰-2',
        who: 'family',
        place: 'dinner',
        face: 'uneasy',
        then: '배달 앱을 지웠다. 나흘째 저녁에 {아이}이/가 물었다. “왜 계속 카레야?” 대학 보낼 돈을 모으느라 그런다고 했더니, 그럼 내일은 카레 말고 다른 걸 해 달란다.',
      },
    ],
  },
  {
    id: 'u-mine',
    from: '중1-10',
    to: '중3-12',
    if: (s) => s.대학통장 >= 120,
    weight: 3,
    topic: '돈',
    place: 'kitchenNight',
    who: 'child',
    face: 'proud',
    alarm: 'talk',
    title: '“대학 통장, 내 돈이잖아”',
    text: '“이거 나 대학 갈 때 쓸 돈이지? 그럼 내 돈이네.” {아이}이/가 대학 통장 옆에 노트북 전단을 놓았다. 89만 원이다. “조금만 미리 쓰자.”',
    pick: [
      {
        say: '대학 통장에서 꺼내 사 준다',
        mark: '돈',
        fx: '대학통장-89 의욕+6 집중-4',
        then: '“대학 가서 살 걸 미리 산 거니까, 그때는 안 사 줘도 돼.” {아이}이/가 종이에 그렇게 쓰고 이름까지 적어서 통장에 끼웠다. 노트북은 게임이 아주 잘된다고 한다.',
        face: 'cheer',
      },
      {
        say: '“통장 주인은 스무 살 너야”',
        mark: '규칙',
        fx: '신뢰-4 꾸준+3',
        then: '“그럼 스무 살 나한테 물어봐.” {아이}이/가 방에 들어갔다가 목소리를 깔고 나왔다. “…사도 된대.” {짝}이/가 웃는 바람에 거의 넘어갈 뻔했다. 안 사 줬다.',
        who: 'family',
        face: 'giggle',
      },
      {
        say: '통장을 며칠 {아이}에게 맡겨 본다',
        mark: '맡기기',
        need: '신뢰>=60',
        fx: '스스로+7 신뢰+3 짜증+4',
        then: '{아이}이/가 통장을 사흘 들고 다니더니 식탁에 도로 올려놓았다. “이거 들고 있으니까 아무것도 못 사겠어.” 노트북은 나중에 사도 된단다. 언제 이렇게 컸나 싶었다.',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'u-uncle',
    from: '중3-5',
    to: '고2-7',
    months: [5, 6, 7],
    if: (s) => s.대학통장 >= 450 && !on(s, 'separate'),
    weight: 4,
    topic: '가족',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'listen',
    alarm: 'phone',
    title: '{짝} 동생이 돈을 빌려 달란다',
    text: '“동생이 가게 보증금이 모자라대. 추석까지만 빌려 달래.” {짝}이/가 전화를 끊고도 휴대폰을 내려놓지 않았다. 400만 원이다. 우리 집에서 그런 돈은 대학 통장에만 있다.',
    pick: [
      {
        say: '대학 통장에서 400만 원을 보낸다',
        mark: '함께',
        fx: '대학통장-400 부부+8',
        next: 'u-uncle-back:5',
        then: '저녁에 문자가 왔다. ‘정말 고맙습니다. 추석 전에 꼭 갚을게요.’ {짝}이/가 나한테도 고맙다고 했다. 믿고 보내기는 했는데 솔직히 좀 걱정이다.',
      },
      {
        say: '빌려주지 않고 100만 원만 그냥 준다',
        mark: '돈',
        fx: '현금-100 부부+3 짜증+4',
        then: '빌려주고 속 끓이느니 조금 주는 게 낫다고 들었다. 사흘 뒤에 곶감 한 상자가 왔다. 100만 원짜리 곶감이라 {아이}한테도 하루에 하나씩만 줬다.',
        place: 'kitchen',
        who: 'family',
      },
      {
        say: '“이 돈은 안 돼. {아이} 거야”',
        mark: '규칙',
        fx: '부부-8 짜증+3',
        then: '{짝}은/는 알았다고 하고 베란다에 나가서 전화를 했다. 유리문 너머로 고개를 여러 번 숙이는 게 보였다. 틀린 말을 한 건 아닌데 마음이 안 좋았다.',
        who: 'partner',
        tone: 'tired',
      },
    ],
  },
  {
    id: 'u-uncle-back',
    chain: true,
    topic: '가족',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'awkward',
    alarm: 'talk',
    title: '빌려준 돈이 안 들어온다',
    text: '추석이 지났다. {짝} 동생네 가게는 문을 열었는데, 추석 전에 갚겠다던 400만 원은 안 들어왔다. “오늘도 전화를 안 받네.” {짝}이/가 말했다. 그러면서 그 가게가 몇 시까지 하는지 찾아보고 있다.',
    pick: [
      {
        say: '셋이 동생네 가게에 저녁을 먹으러 간다',
        mark: '함께',
        fx: '대학통장+250 현금-6 부부+4',
        place: 'snack',
        tag: '동생네 고깃집',
        who: 'family',
        then: '시키지도 않은 고기가 먼저 나왔다. {짝} 동생이 계산대에서 봉투를 내밀었다. 250만 원이었다. “나머지는 설까지…” {짝}이/가 말을 끊었다. “고기 맛있다.” 나머지는 고기로 받은 셈 치기로 했다.',
        risk: {
          word: '동생네 가게가 문을 닫았으면',
          p: 0.35,
          fx: '부부-4 짜증+6 현금-3',
          place: 'street',
          tag: '동생네 가게 앞',
          who: 'family',
          tone: 'tired',
          then: '동생네 가게 유리문에 ‘임대’라고 붙어 있었다. {아이}이/가 배고프다고 해서 옆 가게에서 국수를 먹고 왔다. 돈도 돈이지만 {짝} 얼굴이 말이 아니라서, 그 뒤로는 빌려준 돈 얘기를 안 꺼낸다.',
        },
      },
      {
        say: '내가 돈을 갚아 달라고 문자를 보낸다',
        mark: '나서기',
        fx: '대학통장+400 부부-7',
        who: 'partner',
        tone: 'tired',
        then: '‘{아이} 대학 갈 돈이에요.’ 이 한 줄을 쓰는 데 사흘이 걸렸다. 다음 날 400만 원이 다 들어왔다. 보낸 사람 칸에 ‘죄송합니다’라고 적혀 있었다. {짝}은/는 잘됐다고 했지만 표정은 안 좋았다.',
      },
      {
        say: '못 받는 돈으로 친다',
        mark: '쉬게',
        fx: '부부+6 짜증+5',
        tone: 'smile',
        then: '“내 용돈에서 채울게.” {짝}이/가 한 달에 2만 원씩이라고 했다. 세어 보니 이백 달이었다. {짝}이/가 잠깐 생각하더니 커피를 끊고 4만 원씩 내겠다고 했다. 그래도 백 달이지만 미안해하는 게 보여서 그러라고 했다.',
      },
    ],
  },
  {
    id: 'u-count',
    from: '고2-10',
    to: '고3-7',
    if: (s) => s.fund && !s.fund.closed && s.대학통장 >= 1200,
    weight: 4,
    topic: '돈',
    place: 'dinner',
    who: 'family',
    face: 'home',
    alarm: 'talk',
    title: '“내 대학 통장에 얼마 있어?”',
    text: (s) =>
      `{아이}이/가 밥을 푸다가 물었다. 대학 통장에는 ${fundMan(s.대학통장)} 원이 있다. 초6 때부터 부은 돈이다. 들으면 힘이 날지, 어깨가 무거워질지 모르겠다.`,
    pick: [
      {
        say: '통장을 펴서 보여 준다',
        mark: '묻기',
        fx: '의욕+7 스트레스+6',
        face: 'quiet',
        then: '{아이}이/가 통장을 맨 앞 장부터 넘겨 봤다. “이때 나 초등학생이었네.” 고맙다고 하더니 그날은 밤늦게까지 책상에 앉아 있었다. 부담을 준 건 아닌지 모르겠다.',
      },
      {
        say: '“넌 신경 쓰지 마. 충분해”',
        mark: '기다리기',
        fx: '스트레스-4 신뢰-2',
        face: 'giggle',
        then: '“충분하다는 게 얼만데?” {짝}과/와 내가 동시에 대답했다. 나는 “많아”, {짝}은/는 “적당해”라고 했다. {아이}이/가 웃다가 밥을 흘렸다.',
      },
    ],
  },
  {
    id: 'u-short',
    from: '고2-10',
    to: '고3-7',
    if: (s) => s.fund && !s.fund.closed && s.대학통장 >= 20 && s.대학통장 < 1200,
    weight: 4,
    topic: '돈',
    place: 'dinner',
    who: 'family',
    face: 'home',
    alarm: 'talk',
    title: '“내 대학 통장에 얼마 있어?”',
    text: (s) =>
      `{아이}이/가 밥을 푸다가 물었다. 대학 통장에는 ${fundMan(s.대학통장)} 원이 있다. 들으면 걱정부터 할 것 같아서 {짝}도 나도 얼른 대답을 못 했다.`,
    pick: [
      {
        say: '통장을 펴서 보여 준다',
        mark: '묻기',
        fx: '신뢰+5 스스로+4 스트레스+5',
        face: 'focus',
        then: '{아이}이/가 휴대폰으로 등록금을 찾아봤다. “국립대는 등록금이 반값이래. 나 거기도 알아볼게.” 기특하면서도 벌써 그런 걱정을 하게 한 게 미안했다.',
      },
      {
        say: '“돈은 우리가 알아서 할게”',
        mark: '기다리기',
        fx: '스트레스-3 체력-4',
        who: 'couple',
        tone: 'tired',
        then: '{아이}이/가 자러 간 뒤에 {짝}과/와 통장을 다시 폈다. 몇 번을 더해 봐도 모자란다. 큰소리는 쳐 놨는데 어디서 더 줄여야 할지 막막하다.',
      },
      {
        say: '이번 달부터 술과 배달을 끊고 더 넣는다',
        mark: '아끼기',
        fx: '대학통장+60 부부+3 체력-5',
        who: 'couple',
        tone: 'smile',
        then: '냉장고에 ‘배달 금지’라고 써 붙였다. 열흘째 밤에 {짝}이/가 치킨집 앞에서 냄새만 맡고 그냥 왔다며 자랑을 했다. 좀 짠했지만 잘 참았다고 해 줬다.',
      },
    ],
  },
  {
    id: 'u-again',
    at: '재수-3',
    week: 2,
    if: (s) => s.대학통장 >= 250 && s.repeatFee > 0,
    must: true,
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'tired',
    alarm: 'pay',
    title: '재수 학원비 낼 돈이 없다',
    text: '학원비 낼 날이 사흘 남았다. “대학 가려고 쓰는 거니까 맞게 쓰는 거지.” {짝}이/가 대학 통장을 식탁에 놓았다. 말은 맞는데 둘 다 손을 안 댄다.',
    pick: [
      {
        say: '대학 통장에서 250만 원을 꺼낸다',
        mark: '돈',
        fx: '대학통장-250 현금+250 부부+2',
        then: '앱에 ‘목표를 포기하시겠어요?’ 하고 떴는데 누를 데는 예와 아니요뿐이었다. {짝}이/가 미루는 거라고 누를 데는 없냐고 했다. 할 수 없이 ‘예’를 누르고 나니 속이 쓰렸다.',
      },
      {
        say: '대학 통장은 두고 월급에서 낸다',
        mark: '아끼기',
        fx: '짜증+5 체력-4 신뢰+2',
        who: 'family',
        place: 'kitchen',
        face: 'giggle',
        then: '냉장고에 붙은 배달 전단을 다 뗐다. {아이}이/가 허전한 냉장고 문을 보더니 우리 이제 뭐 먹냐고 물었다. 밥 먹자고 했더니 그날부터 쌀을 씻어 놓고 학원에 간다. 고맙기도 하고 미안하기도 했다.',
      },
    ],
  },
]

// ── 화면
const fundTable = (rows, cls = '') =>
  `<ol class="fd-rows ${cls}">` +
  rows
    .map(
      (r) =>
        `<li class="${r.kind}"><i>${r.when}</i><span>${r.why}</span>` +
        `<b>${r.n ? (r.n > 0 ? '+' : '−') + fundMan(Math.abs(r.n)) : '–'}</b><em>${fundMan(r.have)}</em></li>`,
    )
    .join('') +
  '</ol>'
function fundBar(have) {
  const top = fundGoals.at(-1)[0],
    at = (v) => Math.sqrt(Math.min(1, v / top)) * 100
  return (
    `<div class="fd-bar" role="img" aria-label="등록금 ${fundReach(have)?.[1] || '첫 학기'} 치${fundReach(have) ? '가 모였다' : '가 아직 덜 모였다'}">` +
    `<i style="width:${at(have)}%"></i>` +
    fundGoals
      .map(
        ([v, name]) => `<span class="${have >= v ? 'on' : ''}" style="left:${at(v)}%"><b>${name}</b></span>`,
      )
      .join('') +
    '</div>'
  )
}
// 수첩의 ‘우리 집’과 계절 화면에서 여는 통장. 넣는 돈을 바꾸고, 남는 돈을 더 넣거나 급하면 꺼낸다.
function fundSheet() {
  if (!s) return
  if (!s.fund) openFund(s, 0)
  const f = s.fund,
    rows = fundRows(s),
    left = monthMoney(s, true).net
  const change = (work) => () => {
    work()
    save()
    if (typeof panelRefresh === 'function') panelRefresh()
    if (view === 'season' && typeof seasonMoney === 'function') seasonMoney()
    fundSheet()
  }
  const move = (n, why, say) => () => {
    s.대학통장 += n
    adjust(s, '현금', -n)
    fundBook(s, n, why, n < 0 ? 'out' : 'back')
    f.say = say
    f.told[say] = -99
    sfx(n > 0 ? 'coin' : 'bad')
  }
  modal(
    tell(s, '{아이} 대학 통장'),
    `<div class="fd-book"><p class="fd-have"><span>지금까지 모은 돈</span><b>${fundMan(s.대학통장)} 원</b></p>` +
      fundBar(s.대학통장) +
      (rows.length > 1 ? fundTable(rows) : '') +
      '</div>' +
      (f.closed
        ? ''
        : '<h3 class="fd-ask">다달이 넣는 돈</h3><div class="fd-steps" role="group" aria-label="다달이 넣는 돈">' +
          fundSteps
            .map((n) =>
              btn(
                n ? n + '만' : '안 넣기',
                change(() => {
                  f.each = n
                  sfx('tick')
                }),
                f.each === n ? 'on' : '',
              ),
            )
            .join('') +
          `</div><p class="fd-soft">${
            left < 0
              ? `지금 살림이면 한 달에 ${fundMan(-left)} 원씩 모자라요. 살림 통장이 마이너스인 달에는 대학 통장에 돈이 안 들어가요.`
              : `이만큼 넣고도 한 달에 살림 돈이 ${fundMan(left)} 원쯤 남아요.`
          }</p>` +
          '<div class="row">' +
          btn('100만 원 더 넣기', change(move(100, '남은 돈을 더 넣음', 'lump')), '', s.현금 < 150) +
          btn('100만 원 꺼내기', change(move(-100, '급해서 꺼냄', 'dip')), 'quiet', s.대학통장 < 100) +
          '</div>'),
  )
}
// 졸업한 뒤 결말 앞에서 한 번. 한 줄씩 찍히는 통장을 보고, 첫 등록금을 낸다.
function fundView() {
  const paid = s.fund.closed,
    all = fundRows(s),
    c = paid.need ? s.junior || colleges[s.registered] : null
  resetView('story')
  navBar()
  setScene(s, { place: 'bank', who: 'couple', tone: 'listen', tag: '은행 통장정리기 앞' })
  $('time').textContent = stamp(s)
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  $('caption').innerHTML =
    `<div class="capHead">통장 정리</div><p class="fl-text">${tell(s, `은행 기계에 {아이} 대학 통장을 밀어 넣었다. 드르륵 소리가 나더니 ${stamp({ turn: s.fund.from })}부터 넣고 뺀 돈이 한 줄씩 찍혀 나온다.`)}</p>` +
    `<div class="fd-book fd-live">${fundTable(all, 'live')}</div>`
  const list = [...$('caption').querySelectorAll('li')],
    box = $('caption').querySelector('.fd-rows')
  let at = 0
  const finish = () => {
    flowClear()
    list.forEach((n) => n.classList.add('in'))
    box.scrollTop = box.scrollHeight
    sfx(paid.loan ? 'bad' : 'stamp')
    const text = tell(s, fundLast(s, c, paid))
    $('caption').querySelector('.fl-text').textContent = text
    setScene(s, {
      place: 'bank',
      who: 'family',
      face: paid.loan ? 'quiet' : 'home',
      tone: paid.loan ? 'awkward' : 'smile',
      text,
    })
    note(s, '통장 정리', text, 'bank', true)
    paid.seen = true
    save()
    $('under').innerHTML = btn('통장을 가방에 넣는다', render, 'gold wide fl-next still')
  }
  const print = () => {
    const n = list[at++]
    if (!n) return finish()
    n.classList.add('in')
    box.scrollTop = n.offsetTop - box.clientHeight + n.offsetHeight + 8
    sfx('type')
    flowWait(at === list.length ? 900 : Math.max(240, 5200 / list.length), print)
  }
  $('under').innerHTML = btn('한꺼번에 보기', finish, 'wide')
  flowClear()
  if (calm()) return finish()
  flowWait(700, print)
}
function fundLast(s, c, paid) {
  if (!c)
    return paid.had >= 100
      ? `마지막 줄에 ${fundMan(paid.had)} 원이 찍혔다. 아직 쓸 데가 정해지지 않은 돈이다. {짝}이/가 통장을 {아이}에게 줬다. “뭘 하든 이걸로 시작해.”`
      : `마지막 줄에 ${fundMan(paid.had)} 원이 찍혔다. {짝}이/가 말했다. “이걸로 고기나 먹자.” {아이}이/가 제일 먼저 일어났다.`
  const place = `${c.school} 첫 등록금`
  if (paid.loan && !paid.had)
    return `${place}이 ${fundMan(paid.need)} 원이다. 대학 통장은 비어 있고 살림 통장도 모자라서 학자금 대출을 ${fundMan(paid.loan)} 원 받았다. {아이}이/가 서류에 자기 이름을 직접 썼다. 시작부터 빚을 지게 한 것 같아 미안했다.`
  if (paid.loan)
    return `${place} ${fundMan(paid.need)} 원에 통장에 든 돈을 다 넣었다. 그래도 모자라서 학자금 대출을 ${fundMan(paid.loan)} 원 받았다. {아이}이/가 서류에 자기 이름을 쓰면서 이건 자기가 갚겠다고 했다.`
  if (paid.cash)
    return `${place}을 내고 나니 대학 통장에 0원이 찍혔다. 모자란 ${fundMan(paid.cash)} 원은 살림 통장에서 보탰다. 0원에서 시작해서 다시 0원이 됐지만, 그동안 모아 두길 정말 잘했다.`
  const reach = fundReach(paid.left),
    asked = s.fund.book.some((r) => r.kind === 'miss')
      ? '“이때는 왜 몇 달 동안 돈을 안 넣었어?” 그때 우리 집에 돈이 없었다고 말해 줬다.'
      : '“매달 하루도 안 늦고 넣었네?” 자동이체라서 그렇다고 {짝}이/가 바로 말했다.'
  return reach
    ? `${place}을 내고도 ${fundMan(paid.left)} 원이 남았다. ${reach[1]} 등록금이 더 있는 셈이다. {아이}이/가 통장을 받아 들고 물었다. ${asked}`
    : `${place}을 대학 통장에서 냈다. ${fundMan(paid.left)} 원이 남았다. 다달이 넣을 때는 힘들었는데, 막상 이럴 때 쓰니까 모아 두길 잘했다 싶다.`
}
