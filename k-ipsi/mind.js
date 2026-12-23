'use strict'
// 자동 플레이의 마음. 안 보이는 부모가 무엇을 왜 고르는지만 정한다. 화면(DOM)은 모른다.
//
// 화면이 쓰는 이름은 여섯이다.
//   autoWays                 여섯 부모 [{ key, name, line }]
//   autoPick(s, v, way)      이야기의 보기 하나 → { i, why }   (v 는 openStory 가 준 화면, i 는 picks[].i)
//   autoSeason(s, way)       계절 화면 → { dir, role, once, bet, why }
//                              once 는 한정 카드의 이름(안 고르면 ''), 그대로 setSeason(s, 결정) 에 넣는다.
//                              bet 은 아이가 약속을 걸면 받을지(true/false)
//   autoOther(s, item, way)  그 밖의 모든 일 → 아래 표. 모든 답에 why(열다섯 자 안팎의 까닭)가 있다.
//   autoPolicy(way)          fastForward 와 autoItem 에 넣는 모양. 막힌 화면은
//                              autoItem(s, item, autoPolicy(way)) 로 끝내고 render() 하면 된다.
//                              놀이, 원서, 발표처럼 결과가 있는 일은 결과 한 장(receipt)이 그 자리에 놓여서,
//                              어떻게 됐는지가 지금 있는 결과 화면(receiptView)으로 저절로 나온다.
//   autoDeed(s, item, 결정, v)  자동이 고른 큰일 한 줄(‘학원 하나를 그만뒀다’). 작은 일이면 ''.
//                              고르기 전에, 결정을 받은 그 자리에서 묻는다. v 는 이야기일 때만 준다.
// way 는 study balance like easy save heart, 또는 null('방향은 내가'. 지금 계절의 방향 s.dir 를 따른다)
//
// autoOther 가 주는 결정의 모양 (item.kind 마다). n 이 있으면 화면에 놓인 차례(0부터)다.
//   season       autoSeason 과 같다
//   story        autoPick 과 같다
//   receipt      {}                  읽을 만큼 두고 넘긴다
//   holiday      { i, n }            i 는 vacationTypes 번호(holidayChoices 의 i)
//   summer       {}                  앨범에 끼운다
//   stageform    { key, n }          key 는 stageDayOf(s).acts 의 key
//   stageday     { key, n }          신청서에 적은 무대. 못 낸 집은 여기서 정한다
//   photo        { turn, n }         n 은 photoChoices(s) 의 자리
//   move         { index, loan }     index 가 null 이면 그냥 여기 산다
//   school       { prefs }           [[1지망, 2지망], …] schoolOptions(s) 와 같은 차례
//   placement    {}                  학교 이름을 보고 넘긴다
//   highday      {}                  고등학교 발표 봉투를 연다
//   course       { n, online }       n 은 menus 번호. 우리 학교에 없는 과목이면 online 으로 화면 수업인지
//   term, mock   {}                  성적표를 보고 넘긴다
//   recommend    { id }              추천 받을 colleges 번호, 안 받으면 null
//   apply        { ids, wish }       수시 원서 여섯 장까지(colleges 번호). wish 는 아이가 고른 한 장
//   regular      { ids }             정시 원서 세 장까지(가·나·다 한 장씩)
//   deadline     {}                  고른 원서를 낸다
//   clash        { id }              겹친 두 시험 가운데 보러 갈 곳
//   shortlist    { i }               명단을 다 본 뒤에 할 말(0~2)
//   decisions    { id }              붙은 곳 가운데 자리를 잡을 곳, 없으면 null
//   wait         { id }              자리를 잡을 곳 또는 추가 합격 전화를 받아 옮겨 갈 곳, 그대로면 null
//   winterStage  { position, i }     정시 면접 날 먼저 말할지, 뭐라고 할지
//   additional   { id }              추가 모집에 낼 곳, 안 내면 null
//   end          { go, id, key }     go: 'college' 등록한 곳(id) · 'junior' 전문대(key) · 'retake' 재수 · 'other' 다른 길
//   retake       { mode }            repeatOptions 번호
//   eve          { pick }            'study' | 'sleep' | 'fruit'
//   marks        { pick, picks }     'hear' | 'fridge' | 'evening' | 'forgive' | 'keep'. picks 는 마음에 드는 차례
//   pray         { site, noise }     빌러 갈 곳 번호, 못 털어 낼 딴생각 수
//   notice       { known }           소문 셋(0~2) 가운데 맞힐 것
//   놀이         { grade, result }   exam rush rubric experiment interview essay audition talk clinic route boxes
//                                    notice pray. grade 0~3 은 얼마나 잘했는지, result 는 { title, body, fx, scene }
//   그 밖        {}
const autoWays = [
  { key: 'study', name: '공부 먼저', line: '학원부터 챙기고 성적을 가장 먼저 따져요. 그래도 아이가 지치면 쉬게 해요.' },
  { key: 'balance', name: '골고루', line: '공부도 놀기도 적당히 시켜요. 그때그때 제일 급한 것부터 챙겨요.' },
  { key: 'like', name: '아이 말대로', line: '되도록 아이가 바라는 대로 해 줘요. 형편이 안 돼서 못 해 주는 날도 있어요.' },
  { key: 'easy', name: '쉬엄쉬엄', line: '무리하지 않아요. 성적보다 저녁밥을 같이 먹는 게 먼저예요.' },
  { key: 'save', name: '아껴 쓰기', line: '학원비부터 따져 봐요. 모은 돈은 대학 갈 때 써요.' },
  { key: 'heart', name: '그때그때', line: '일이 생길 때마다 마음이 바뀌어요. 어제는 공부, 오늘은 떡볶이예요.' },
]
const { autoPick, autoSeason, autoOther, autoPolicy, autoDeed } = (() => {
  const five = ['study', 'balance', 'like', 'easy', 'save']
  // ── 그 집의 형편 ──────────────────────────────────────
  // 0 은 괜찮다, 1 은 급하다. 어느 부모든 급한 것부터 본다.
  const over = (v, from, to) => limit((v - from) / (to - from), 0, 1.4),
    under = (v, from, to) => limit((from - v) / (from - to), 0, 1.4)
  const troubleOf = (s) => ({
    피로: over(s.피로, 52, 74),
    스트레스: over(s.스트레스, 52, 72),
    열정: under(s.열정, 48, 24),
    신뢰: under(s.신뢰, 56, 34),
    다른신뢰: under(s.다른신뢰, 48, 28),
    부부: under(s.부부, 54, 34),
    체력: under(s.체력, 46, 26),
    배우자: under(s.배우자, 46, 26),
    예민: over(s.예민, 36, 62),
    친구: under(s.친구, 42, 24),
    현금: s.현금 < 0 ? 1.4 : under(s.현금, 400, 60),
  })
  const worried = (t) => Math.max(t.피로, t.스트레스, t.신뢰, t.부부, t.체력, t.현금)
  // 그때그때 부모는 일마다, 계절마다 다섯 가운데 하나가 된다. 방향을 내가 정하는 집은 지금 방향을 따른다.
  function wayNow(s, way, key) {
    if (way === 'heart') return pickOne(s, 'mind/heart/' + key, five)
    return five.includes(way) ? way : five.includes(s.dir) ? s.dir : 'balance'
  }

  // ── 무엇을 얼마나 아끼나 ───────────────────────────────
  const plainCare = {
    ...{ 열정: 0.9, 피로: 0.9, 스트레스: 1, 신뢰: 1.1, 다른신뢰: 0.5, 부부: 0.9, 체력: 0.7, 배우자: 0.5, 예민: 0.5 },
    ...{ 친구: 0.6, 성실: 0.7, 집중: 0.7, 자율: 0.8, 정보: 0.6, 행운: 0.6, 실력: 1.6, 관심: 0.4, 돈: 0.03, 약속: 2, 좋아함: 2 },
  }
  const care = {
    study: { ...plainCare, 실력: 3.4, 성실: 1.2, 집중: 1.3, 정보: 1.3, 피로: 0.55, 스트레스: 0.6, 신뢰: 0.8, 친구: 0.25, 좋아함: 1 },
    balance: plainCare,
    like: { ...plainCare, 열정: 1.6, 신뢰: 1.7, 친구: 1.2, 실력: 0.9, 돈: 0.02, 좋아함: 5 },
    easy: { ...plainCare, 피로: 1.6, 스트레스: 1.7, 부부: 1.3, 체력: 1.2, 배우자: 0.9, 예민: 1, 실력: 0.6, 성실: 0.4 },
    save: { ...plainCare, 돈: 0.1, 자율: 1.3, 실력: 1.3 },
  }
  // 그 부모가 잘 쓰는 방식
  const manner = {
    study: { 밀기: 4, 정보: 2.5, 규칙: 2, 돈: 1, 나서기: 0.8, 쉬게: -2.5, 웃기: -1 },
    balance: { 묻기: 1.5, 함께: 1.2, 기다리기: 0.8, 규칙: 0.4 },
    like: { 묻기: 3, 맡기기: 3.4, 기다리기: 1.2, 웃기: 0.8, 밀기: -3, 규칙: -1.5 },
    easy: { 쉬게: 4, 웃기: 2.4, 함께: 1.6, 기다리기: 1, 밀기: -4, 정보: -1.5, 나서기: -0.8 },
    save: { 아끼기: 5, 묻기: 0.8, 맡기기: 0.8, 함께: 0.6, 돈: -4 },
  }
  // 화면의 화살표 하나, 둘, 셋을 이만큼으로 읽는다. 정확한 숫자는 사람 눈에도 안 보인다.
  const arrows = [0, 2, 5, 8],
    marksUp = [0, 1, 2, 3.4]
  const subjectKeys = new Set([...skills, '표현'])

  // ── 까닭 ─────────────────────────────────────────────
  const wayWords = {
    study: ['공부 먼저라서', '공부가 급해서', '성적이 걸린 일이라서'],
    balance: ['한쪽만 챙길 수는 없어서', '골고루 챙기려고', '이것도 저것도 필요해서'],
    like: ['{아이} 마음이 먼저라서', '{아이} 말을 들어주려고', '{아이}한테 맞춰 주려고'],
    easy: ['쉬엄쉬엄 가려고', '서두를 일이 아니라서', '마음 편한 게 먼저라서'],
    save: ['한 푼이라도 아끼려고', '돈 안 드는 쪽으로', '나중에 돈 들 일을 생각해서'],
    heart: ['왠지 마음이 그래서', '지금은 이러고 싶어서', '왠지 이게 좋아서'],
  }
  const markWords = {
    나서기: ['이럴 때는 내가 나서야 해서', '보고만 있을 수 없어서', '내가 해야 할 일이라서'],
    기다리기: ['조금 기다려 주려고', '재촉하면 더 안 할까 봐', '오늘은 그냥 두려고'],
    밀기: ['이번에는 좀 시켜 보려고', '조금만 더 하면 될 것 같아서'],
    쉬게: ['좀 쉬게 하려고', '쉴 때는 쉬어야 해서'],
    돈: ['이럴 때 쓰려고 번 돈이라서', '이건 돈을 써도 될 것 같아서', '이런 데는 안 아끼려고'],
    아끼기: ['돈을 아껴 두려고', '꼭 필요한 돈은 아니라서'],
    함께: ['같이 하는 게 좋아서', '옆에 있어 주려고'],
    규칙: ['정한 건 지켜야 해서', '한 번 봐주면 끝이 없어서'],
    웃기: ['웃고 넘기려고', '심각할 일이 아니라서', '한번 웃고 시작하려고'],
    묻기: ['먼저 물어보려고', '속마음이 궁금해서'],
    정보: ['알아보고 정하려고', '모르면 손해라서'],
    맡기기: ['{아이}한테 맡겨 보려고', '스스로 해 봐야 해서'],
  }
  // 그 방식이 그 부모다울 때만 부모의 말로 까닭을 댄다. 안 그러면 까닭과 고른 것이 따로 논다.
  const wayMarks = {
    study: '밀기 정보 규칙',
    balance: '묻기 함께 기다리기 규칙 나서기',
    like: '묻기 맡기기 기다리기',
    easy: '쉬게 웃기 기다리기 함께',
    save: '아끼기',
  }
  // 아이한테 맡긴 것도 공부를 시킨 것도 아닌 날에는 다른 말로 댄다. 병원에 가면서 아이한테 맡겨 본다고 하지 않는다.
  const wordsOf = (mark, chips) => {
    const up = (...keys) => !chips || chips.some((c) => c.good && keys.includes(c.key))
    if (mark === '맡기기' && !up('자율')) return ['내가 다 할 수는 없어서', '혼자 다 하려면 힘들어서']
    if (mark === '밀기' && !up(...subjectKeys, '집중', '성실', '정보')) return ['이번에는 내 뜻대로 해 보려고', '지금 아니면 못 할 것 같아서']
    return markWords[mark]
  }
  const say = (s, key, list) => tell(s, pickOne(s, 'mind/why/' + key, [list].flat()))
  function reasonFor(s, key, cat, { t, way, asked, mark, free, chips }) {
    const ownWords = wordsOf(mark, chips),
      hot = (k) => t[k] > 0.25,
      // 어떤 말은 그런 방식으로 골랐을 때만 맞다. 심각한 날에 신나 할 것 같다고 하지 않는다.
      only = (marks, ...words) => (marks.split(' ').includes(mark) ? words : []),
      fitting = (marks, words) => (marks.split(' ').includes(mark) || !ownWords ? words : ownWords),
      name = {
        only: '고를 수 있는 게 이것뿐이라서',
        피로: hot('피로') ? ['{아이}이/가 많이 지쳐서', '{아이}이/가 피곤해 보여서'] : ['무리하지 않으려고', '덜 피곤한 쪽으로'],
        스트레스: hot('스트레스') ? ['{아이}이/가 힘들어해서', '{아이} 얼굴이 어두워서'] : ['마음 편하게 해 주려고', '부담을 덜어 주려고', ...only('웃기 기다리기 쉬게', '별일 아닌 듯 넘기려고')],
        열정: hot('열정') ? ['{아이}이/가 기운이 없어서', '{아이} 기를 살려 주려고'] : ['{아이}이/가 힘을 냈으면 해서', '{아이} 기를 살려 주려고', ...only('웃기 돈 쉬게 함께', '기분이 좋아야 뭐든 하니까'), ...only('웃기 돈', '{아이}이/가 신나 할 것 같아서')],
        신뢰: hot('신뢰')
          ? ['{아이}과/와 서먹해서', '{아이}이/가 말을 안 해서', '더 멀어지기 전에']
          : ['{아이} 편이 되어 주려고', '{아이}과/와 더 가까워지려고', ...only('웃기 돈', '{아이}한테 점수 좀 따려고'), ...(ownWords || []), ...(ownWords || [])],
        다른신뢰: ['{아이}이/가 {짝}과/와도 친해지라고'],
        부부: hot('부부') ? ['부부 사이가 서먹해서', '우리 부부도 챙겨야 해서'] : ['부부 사이도 챙기려고', '우리 부부가 편해야 집이 편해서', '{짝}이/가 서운해할까 봐'],
        체력: hot('체력') ? ['내가 너무 지쳐서', '나부터 쓰러질 것 같아서'] : ['내 몸도 챙기려고', '내가 덜 힘든 쪽으로', ...only('쉬게 기다리기 맡기기', '나도 좀 쉬고 싶어서')],
        배우자: ['{짝}도 힘들어 보여서'],
        예민: hot('예민') ? ['내가 요즘 날카로워서'] : ['화낼 일을 줄이려고', '큰소리 내기 싫어서'],
        친구: hot('친구') ? ['{아이}한테 친구가 없을까 봐'] : ['친구도 중요해서', '친구랑 잘 지냈으면 해서'],
        성실: fitting('규칙 밀기 맡기기', ['버릇을 들여 주려고', '꾸준한 게 제일이라서', '매일 조금씩 하라고']),
        집중: ['집중하게 도와주려고', '한 가지만 제대로 하라고'],
        자율: ['혼자 하는 힘을 길러 주려고', ...only('맡기기 기다리기 묻기 규칙', '스스로 해 봐야 해서', '이제 혼자 해 볼 나이라서')],
        정보: fitting('정보 묻기 나서기', ['알아 두면 쓸 데가 있어서', '모르면 손해라서']),
        행운: ['뭐라도 해 보고 싶어서'],
        관심: ['{아이}이/가 관심 있어 해서'],
        실력: way === 'study' ? wayWords.study : ['공부에 도움이 돼서', '실력이 느는 쪽으로'],
        현금: s.현금 < 0 ? ['통장이 마이너스라서', '더 빌릴 수는 없어서'] : hot('현금') ? ['통장에 돈이 얼마 없어서', '이번 달이 빠듯해서'] : way === 'save' ? wayWords.save.slice(0, 1) : ['돈이 덜 들어서', '돈은 아껴 두려고'],
        벌이: hot('현금') ? ['통장에 돈이 얼마 없어서', '이번 달이 빠듯해서'] : ['돈도 있어야 해서'],
        좋아함: ['{아이}이/가 이런 걸 좋아해서', '{아이}한테는 이게 잘 통해서'],
        싫어함: ['{아이}이/가 싫어하는 건 피하려고'],
        탈: ['제일 무난할 것 같아서', '괜히 일을 키울까 봐'],
        늘림: way === 'study' ? wayWords.study : ['지금은 더 해도 될 것 같아서'],
        목표: {
          study: ['공부를 많이 시키는 학교라서', '잘하는 애들이랑 배워 보라고'],
          balance: ['해 볼 만한 학교라서', '선생님 말씀이 맞는 것 같아서'],
          like: ['{아이}이/가 가고 싶어 해서', '다닐 사람은 {아이}라서'],
          easy: ['아직 정하기는 일러서', '벌써부터 마음 졸이게 하기 싫어서'],
          save: ['돈이 덜 드는 쪽이라서', '다달이 나갈 돈부터 봐야 해서'],
        }[way],
        줄임: ['돈', '아끼기'].includes(mark) ? markWords.아끼기 : hot('현금') && !hot('피로') ? ['학원비가 부담돼서'] : hot('피로') || hot('스트레스') ? ['{아이}이/가 많이 지쳐서', '저녁이 너무 빡빡해서'] : ['저녁에 좀 쉬게 해 주려고'],
        약속: ['미리 정해 두면 편해서'],
        알아보기: ['왜 그러는지부터 알고 싶어서', '까닭을 모르고 정할 수는 없어서', '무슨 일이 있었는지 들어 봐야 해서'],
        이어지는일: ['더 커지기 전에 막으려고', '그냥 두면 더 커질 것 같아서', '이 일부터 풀어야 해서'],
      }[cat]
    // 급한 일이 아니면 절반은 무엇을 하는지에 맞는 말로 한다. 수치만 보고 대면 일과 겉돌 때가 있다.
    if (name && t[cat] != null && ownWords && roll(s, 'mind/plain/' + key) < (hot(cat) ? 0.2 : 0.5)) return say(s, key, ownWords)
    if (name) return say(s, key, name)
    // 아이와 상관없는 일에 아이 말이라고 하거나, 성적과 상관없는 일에 공부 때문이라고 하지 않는다.
    const about = { study: [...subjectKeys, '집중', '성실', '정보'], like: ['신뢰', '열정', '스트레스', '피로', '자율', '친구'] }[way],
      suited = !about || !chips || chips.some((c) => c.good && about.includes(c.key))
    const mine = wayMarks[way]?.split(' ').includes(mark) && (mark !== '아끼기' || free) && (suited || asked === 'heart')
    const words = mine
      ? asked === 'heart'
        ? wayWords.heart
        : roll(s, 'mind/voice/' + key) < 0.5
          ? wayWords[way]
          : ownWords
      : ownWords || (asked === 'heart' ? wayWords.heart : wayWords[way])
    return say(s, key, words)
  }

  // ── 보기 하나를 저울에 올린다 ──────────────────────────
  // 무엇 때문에 몇 점인지를 갈래마다 적어 둔다. 그래야 까닭이 거짓말을 안 한다.
  function weigh(s, p, way, t, key) {
    const w = care[way],
      put = {},
      add = (cat, n) => (put[cat] = (put[cat] || 0) + n)
    let cost = 0
    for (const c of p.chips || []) {
      const dir = c.good ? 1 : -1
      if (moneyKeys.includes(c.key)) {
        const thin = s.현금 < 0 ? 3.2 : 1 + t.현금 * 1.6,
          size = Math.abs(c.n) * (c.key === '현금' ? thin : 0.6)
        // 큰돈 앞에서는 한 푼 두 푼 따지지 않는다. 그래도 많이 들수록 망설인다.
        add(c.n < 0 ? '현금' : '벌이', dir * Math.min(size, 60 + size * 0.35) * w.돈)
        if (c.n < 0) cost -= c.n
      } else if (subjectKeys.has(c.key)) add('실력', dir * marksUp[c.level] * w.실력)
      else if (interestNames.includes(c.key)) add('관심', dir * c.level * w.관심)
      else add(c.key, dir * arrows[c.level] * (w[c.key] ?? 0.5) * (1 + (t[c.key] || 0) * 2.2))
    }
    // 빚이 있는데 또 돈을 쓰는 보기는 어느 부모든 뒤로 미룬다.
    if (cost && s.현금 < 0) add('현금', -4 - Math.min(10, cost * 0.12))
    add('방식', manner[way][p.mark] || 0)
    // 이어지는 큰일을 잦아들게 하는 쪽. 아주 급할 때일수록 크게 본다.
    if (p.heat) add('이어지는일', -p.heat * (0.12 + (s.affair?.heat ?? 40) / 420))
    // 까닭을 모를 때는 알아보는 쪽에 마음이 간다. 한 걸음 물러나 듣는 부모일수록 그렇다.
    if (p.clue) add('알아보기', { study: 2, balance: 4, like: 5, easy: 1.5, save: 2.5 }[way])
    if (p.lean) add('목표', p.lean)
    if (p.like) add(p.like > 0 ? '좋아함' : '싫어함', p.like * w.좋아함)
    if (p.rule) add('약속', w.약속 * 0.4)
    // 저녁이 늘고 주는 것은 글로 적혀 있다.
    // 가족 저녁이나 노는 저녁이 느는 것은 공부가 느는 것이 아니다.
    const more = (p.board || '').split(', ').some((v) => /늘어요/.test(v) && !/^(가족|쉬는|취미)/.test(v)),
      less = /그만둬요|쉬어요/.test(p.board)
    if (more) {
      const room = lessonCount(s.board) <= comfort(s) && t.피로 < 0.3 && t.스트레스 < 0.4 && t.현금 < 0.6
      add('늘림', room ? { study: 5, balance: 0.5, like: -0.5, easy: -4, save: -3 }[way] : -6 - t.피로 * 4 - t.현금 * 5)
    }
    if (less) {
      const tight = Math.max(t.피로, t.스트레스)
      add('줄임', { study: -4, balance: 0, like: 1.5, easy: 3.5, save: 3 }[way] + tight * 9 + t.현금 * 5)
    }
    if (p.risk) {
      const money = /통장/.test(p.risk) && t.현금 > 0.2
      add('탈', -2 - worried(t) * 6 - (money ? 6 : 0) - (way === 'easy' || way === 'save' ? 1 : 0))
    }
    // 한 방식만 되풀이하지 않는다.
    const total = sum(Object.values(s.style || {})),
      share = total > 8 ? (s.style[p.mark] || 0) / total : 0
    add('버릇', -Math.max(0, share - 0.15) * 16)
    add('기분', (roll(s, 'mind/' + key + p.i) - 0.5) * 5)
    return { p, put, cost, total: sum(Object.values(put)) }
  }
  // 고른 것이 다른 보기보다 무엇에서 가장 앞섰는지 찾는다.
  const vague = new Set(['신뢰', '부부', '스트레스', '좋아함']),
    aside = new Set(['부부', '배우자', '다른신뢰', '친구', '체력', '예민']),
    silent = new Set(['버릇', '기분', '방식', '약속'])
  function topCause(s, best, rows, key, topic) {
    const rest = rows.filter((r) => r !== best),
      cats = new Set(rows.flatMap((r) => Object.keys(r.put)))
    const causes = []
    for (const cat of cats) {
      if (cat === '버릇' || cat === '기분') continue
      const mine = best.put[cat] || 0,
        mark = best.p.mark
      // 덤으로 붙은 것을 까닭으로 대면 엉뚱하게 들린다. 아이 얘기를 다 들어 준 날에 부부 사이 때문이라고 하지 않는다.
      if (aside.has(cat) && (best.p.chips?.[0]?.key !== cat || mine < Math.max(...Object.keys(best.put).filter((k) => !silent.has(k)).map((k) => best.put[k])))) continue
      if (cat === '싫어함' && mark) continue
      // 부부 사이는 부부 이야기에서만 까닭이 된다.
      if (['부부', '배우자'].includes(cat) && topic && topic !== '부부') continue
      // 돈 얘기는 돈을 아끼는 보기에만 한다.
      if (cat === '현금' && ['묻기', '맡기기', '웃기', '함께', '나서기', '쉬게'].includes(mark)) continue
      const
        gain = mine - mean(rest.map((r) => r.put[cat] || 0))
      // 고른 보기에 없는 것을 까닭으로 대려면 남들이 그만큼 나빠야 한다.
      const heard = ['현금', '탈'].includes(cat) ? gain : Math.min(gain, mine)
      if (heard > 0.8) causes.push([cat, heard * (vague.has(cat) ? 0.7 : 1)])
    }
    if (!causes.length) return '방식'
    // 앞선 까닭이 여럿이면 늘 같은 말만 하지 않게 돌려 댄다. 훨씬 큰 까닭이 있으면 그것만 말한다.
    const top = Math.max(...causes.map((c) => c[1])),
      near = causes.filter((c) => c[1] > top * 0.6)
    let at = roll(s, 'mind/cause/' + key) * sum(near.map((c) => c[1]))
    return (near.find((c) => (at -= c[1]) <= 0) || near[0])[0]
  }
  function chooseFrom(s, picks, asked, key, topic) {
    const way = wayNow(s, asked, key),
      t = troubleOf(s),
      open = picks.filter((p) => !p.why)
    if (open.length < 2) {
      const p = open[0] || picks[0]
      return { p, why: reasonFor(s, key, 'only', { t, way, asked, mark: p?.mark }) }
    }
    let rows = open.map((p) => weigh(s, p, way, t, key))
    // 마이너스 통장으로는 돈 드는 보기를 고르지 않는다. 다른 길이 있을 때만이다.
    const free = rows.filter((r) => !r.cost)
    if (s.현금 < 0 && free.length) rows = free
    const best = rows.reduce((a, b) => (b.total > a.total ? b : a)),
      all = open.map((p) => rows.find((r) => r.p === p) || weigh(s, p, way, t, key))
    const cause = rows.length < 2 ? '현금' : topCause(s, best, all, key, topic),
      cheap = !best.cost && all.some((r) => r.cost)
    return { p: best.p, why: reasonFor(s, key, cause, { t, way, asked: asked || way, mark: best.p.mark, free: cheap, chips: best.p.chips }) }
  }
  // 고등학교를 정하는 보기는 어느 학교로 가는 길인지도 본다. 목표를 안 바꾸는 보기는 냉장고에 붙은 학교로 그대로 가는 것이다.
  // 공부 먼저는 잘하는 애들이 모이는 학교, 아이 말대로는 아이가 정한 학교, 골고루는 붙을 만한 학교, 아껴 쓰기는 돈이 안 드는 학교 쪽이다.
  function highLean(s, high, way) {
    if (/(^|\s)hired/.test(high)) return { study: -3, balance: 0, like: 1, easy: 1, save: 2 }[way]
    const [, act, what] = /(?:^|\s)(aim|send|drop):(\w+)/.exec(high) || [],
      child = highWant(s)?.kind || null,
      kind =
        act === 'send' ? highKindOf(what)
        : act === 'drop' ? 'local'
        : !act ? s.high.aim
        : ({ want: () => child, next: () => highNext(s), best: () => highBest(s, s.high.aim), off: () => null }[what] || (() => what))()
    // 아직 아무 데도 안 정하는 보기
    if (!kind) return { study: -1, balance: 0, like: act === 'aim' && child ? -2 : 0, easy: 3, save: 0 }[way]
    const { odds } = highNear(s, kind),
      // 붙을 만하면 붙여 둔 학교를 바꿀 까닭이 없다.
      keep = !act && odds >= 0.2 && way !== 'easy' && way !== 'save' ? 2.5 : 0
    // 아이가 정한 학교를 놔두고 쉬운 길로 바꾸는 것은 아이 말대로가 아니다. 많이 모자라면 조금은 흔들린다.
    if (way === 'like') return kind !== child ? -3 : (odds < 0.05 ? 5 : 9) + keep
    if (way === 'save') return highs[kind].fee ? -4 : 2
    if (way === 'easy') return kind === 'local' ? 0.7 : -0.5
    if (way === 'study') return { sci: 3, jasa: 2, lang: 1.5, art: 0, work: -3, local: -1 }[kind] + keep
    return (kind === 'local' ? 0 : odds >= 0.2 ? 2 : -1) + keep
  }
  function autoPick(s, v, asked) {
    const key = v.id + '/' + (s.count?.[v.id] || 0),
      way = wayNow(s, asked, key),
      steers = v.picks.some((p) => /aim:|send:|hired/.test(p.high || ''))
    const { p, why } = chooseFrom(s, steers ? v.picks.map((p) => ({ ...p, lean: highLean(s, p.high, way) })) : v.picks, asked, key, v.topic)
    return { i: p.i, why }
  }

  // ── 계절의 방향 ───────────────────────────────────────
  const lean = {
    study: { study: 7.6, balance: 3, like: -0.4, easy: -3, save: -0.4 },
    balance: { study: 1.6, balance: 4.4, like: 2.2, easy: 0, save: 0.6 },
    like: { study: 0, balance: 1.8, like: 3, easy: 1, save: -0.6 },
    easy: { study: -4, balance: 1.6, like: 2.4, easy: 4.6, save: 0.4 },
    save: { study: -1.6, balance: 1.4, like: 0.6, easy: 1.6, save: 4.8 },
  }
  const wantHeard = { study: 0.8, balance: 1.4, like: 4.6, easy: 1.4, save: 1 },
    wantGrow = { study: 0.55, balance: 0.4, like: 0.2, easy: 0.12, save: 0.3 }
  const seasonWords = {
    피로: ['{아이}이/가 많이 지쳐서', '이대로면 쓰러질 것 같아서'],
    스트레스: ['{아이}이/가 힘들어해서', '{아이} 얼굴이 어두워서'],
    현금: ['통장에 돈이 얼마 없어서', '학원비가 부담돼서'],
    빚: ['통장이 마이너스라서', '더 빌릴 수는 없어서'],
    바람: ['{아이}이/가 바라던 거라서', '{아이}이/가 먼저 말한 거라서'],
    철: ['요즘 힘든 일이 있어서', '지금은 이게 급해서'],
    한정: ['이번에만 할 수 있어서', '지금 아니면 못 하는 거라서'],
    반긴한정: ['{아이}이/가 해 보고 싶어 해서', '지금 아니면 못 하는 거라서'],
    고3: ['이제 고3이라서', '수능이 얼마 안 남아서'],
    재수: ['올해가 마지막이라서'],
    여유: ['모아 둔 돈이 있어서', '쓸 때는 써야 해서'],
    공부: ['성적이 오르는 쪽으로', '더 많이 배우는 쪽으로'],
    변화: ['지난번과 다르게 해 보려고', '한 가지만 하면 지루해서'],
  }
  // 이번 계절에만 있는 카드는 하나하나가 큰일이다. 왜 골랐는지도 저마다 다르다.
  const onceWhy = {
    swim: '대회에 한번 나가 보라고',
    cook: '밥은 할 줄 알아야 해서',
    vote: '사람들 앞에 서 보는 것도 공부라서',
    contest: '어디까지 하나 보고 싶어서',
    jonghap: '중학교 가서 헤맬까 봐',
    band: '좋아하는 게 하나는 있어야 해서',
    ride: '같이 달릴 날이 얼마 안 남아서',
    phone: '이제 스스로 조절해 봐야 해서',
    tour: '직접 보고 정해야 할 것 같아서',
    granny: '할머니도 {아이}을/를 보고 싶어 하셔서',
    dawn: '밤보다 아침이 나을 것 같아서',
    swap: '가르쳐 보면 더 잘 알게 돼서',
    savings: '여행 갈 돈을 셋이 모아 보고 싶어서',
    teach: '남을 가르쳐 보면 느는 게 있어서',
    desk: '셋이 거실에 모이면 덜 딴짓할 것 같아서',
    solo: '{아이}이/가 혼자 해 보겠다고 해서',
    lunch: '밥이라도 제대로 먹이고 싶어서',
  }
  // 최근에 같은 방향으로 보낸 계절 수
  function sameRun(s, dir) {
    let n = 0
    for (const h of s.history.toReversed()) {
      if (h.dir !== dir) break
      n++
    }
    return n / 3
  }
  const helpNow = (s) => {
    const all = troublesOf(s).map((t) => t.help)
    return { dir: all.flatMap((h) => h.dir || []), role: all.flatMap((h) => h.role || []) }
  }
  function autoSeason(s, asked) {
    const key = 'season',
      way = wayNow(s, asked, key),
      t = troubleOf(s),
      // 벌어진 큰일과 내리막, 힘든 철에 힘이 되는 카드를 모은다.
      helps = helpNow(s),
      // 회사에 뽑힌 고3은 수능을 안 본다.
      last = year(s) >= 9 && !on(s, 'hired')
    const rows = seasonDirs(s).map((r) => {
      const base = r.only ? r.base : r.key,
        put = {},
        add = (cat, n) => (put[cat] = (put[cat] || 0) + n)
      add('방향', lean[way][base])
      // 아끼는 집도 모일 만큼 모였으면 아이한테 쓴다.
      if (way === 'save' && base !== 'save' && base !== 'easy') add('여유', over(s.현금, 1500, 5000) * 3)
      add('공부', r.total * wantGrow[way])
      // 이미 지친 아이에게는 더 지치는 석 달을 고르지 않는다. 멀쩡해도 쓰러질 만큼은 피한다.
      add('피로', (-Math.max(0, r.after.피로 - 58) / 6) * (way === 'study' ? 0.7 : 1) - ((r.after.피로 - 45) / 7) * t.피로)
      // 목표 학교에 맞춘 저녁이 가벼워 보여도, 많이 지친 아이에게 공부에 힘주자고 하지는 않는다.
      if (base === 'study') add('피로', -Math.max(0, t.피로 - 0.5) * 6)
      add('스트레스', -Math.max(0, r.after.스트레스 - 60) / 6 - ((r.after.스트레스 - 45) / 7) * t.스트레스)
      add('마음', (r.change.열정 / 9) * (1 + t.열정) + (r.change.신뢰 / 6) * (1 + t.신뢰 * 2))
      const broke = s.현금 + r.net * 3 < 0 && r.net < 0
      add(s.현금 < 0 ? '빚' : '현금', (r.net / 22) * (t.현금 + (way === 'save' ? 0.6 : 0)) - (broke ? 3 : 0))
      if (r.wished || (r.only && onceGlad(s, r.only))) add('바람', wantHeard[way] + limit(s.unheard - 1, 0, 3) * 0.8)
      if (helps.dir.includes(base)) add('철', 2)
      if (last && base === 'study') add(year(s) > 9 ? '재수' : '고3', { study: 1.5, balance: 2, like: 1, easy: 1, save: 0.6 }[way])
      if (sameRun(s, base) > 2) add('변화', -0.7 * (sameRun(s, base) - 2))
      if (r.only) add('한정', 0.3 - (t.현금 + (way === 'save' ? 0.6 : 0)) * onceCost(r.only) * 0.04)
      add('기분', (roll(s, 'mind/dir/' + r.key) - 0.5) * 2.6)
      return { r, base, put, total: sum(Object.values(put)) }
    })
    const best = rows.reduce((a, b) => (b.total > a.total ? b : a))
    let top = ['방향', 1.2]
    for (const cat of Object.keys(best.put)) {
      if (['방향', '기분', '마음'].includes(cat)) continue
      const gain = best.put[cat] - mean(rows.filter((r) => r !== best).map((r) => r.put[cat] || 0))
      if (gain > top[1]) top = [cat, gain]
    }
    // 급하지도 않은데 지쳤다고 둘러대지 않는다. 제 방향대로 골랐으면 제 말로 한다.
    if ((top[0] === '피로' && t.피로 < 0.15) || (top[0] === '스트레스' && t.스트레스 < 0.15) || (top[0] === '현금' && t.현금 < 0.15))
      top = [best.base === way || best.base === 'study' ? '방향' : '무리', 0]
    const own = asked === 'heart' ? wayWords.heart : wayWords[best.base === way ? way : best.base]
    if (best.r.only && ['방향', '바람', '공부', '고3'].includes(top[0])) top[0] = onceGlad(s, best.r.only) ? '반긴한정' : '한정'
    const own1 = best.r.only && ['한정', '반긴한정'].includes(top[0]) && onceWhy[best.r.only.key]
    const why = own1 ? tell(s, own1) : say(s, key, top[0] === '무리' ? ['무리하지 않으려고', '숨 돌릴 틈이 필요해서'] : seasonWords[top[0]] || own)
    return {
      dir: best.base,
      role: roleFor(s, way, t, helps, best.r.net),
      once: best.r.only ? best.r.only.key : '',
      bet: t.스트레스 < 0.7 && roll(s, 'mind/bet') < { study: 0.95, balance: 0.85, like: 1, easy: 0.5, save: 0.85 }[way],
      why,
    }
  }
  // 화면은 지난 계절과 같은 방향이면 다니던 저녁을 그대로 이어 간다(season.js 의 boardOf).
  // 화면 없이 돌릴 때도 같은 저녁을 넣어야 두 집이 똑같이 자란다.
  function boardFor(s, { dir, once }) {
    if (finished(s)) return undefined
    const allDay = s.repeatMode === 2 && year(s) >= 10,
      usable = (board) => board.map((k, d) => (allDay && d < 5 ? 'self:' + [1, 2, 0, 3, 4][d] : slotReason(s, k, d, s.board) ? 'rest' : k)),
      blank = (board) => board.filter((k) => k === 'rest').length
    if (once) return usable(seasonDirs(s).find((r) => r.only)?.board || planBoard(s, dir))
    let plan = usable(planBoard(s, dir))
    if (allDay) {
      const [a, b] = weakOrder(s),
        play = 'hobby:' + favoriteHobby(s)
      const ends = { study: ['academy:' + a, 'self:' + b], balance: ['self:' + a, 'family'], like: [play, play], easy: ['rest', 'family'], save: ['self:' + a, 'self:' + b] }
      plan = usable([...plan.slice(0, 5), ...ends[dir]])
    }
    if (!s.since || s.turn === 120 || dir !== s.dir) return plan
    const old = usable(s.board)
    let n = blank(old) - blank(plan)
    if (n < 2 || s.flags.ownBoard || dir === 'easy') return old
    // 학원비가 밀려 끊긴 저녁은 빠진 과목부터 다시 채운다.
    const left = plan.filter((k) => k !== 'rest'),
      take = (i) => (i < 0 ? '' : left.splice(i, 1)[0]),
      had = old.map(slotSubject),
      fits = (k, d) => !slotReason(s, k, d, s.board)
    old.forEach((k) => take(left.indexOf(k)))
    return old.map((k, d) => {
      if (k !== 'rest' || n < 1) return k
      const at = left.findIndex((x) => fits(x, d) && !had.includes(slotSubject(x))),
        got = take(at < 0 ? left.findIndex((x) => fits(x, d)) : at)
      if (got) n--
      return got || k
    })
  }
  // 석 달 동안 내가 할 일. 급한 데로 가고, 오래 못 챙긴 일을 돌아가며 챙긴다.
  function roleFor(s, way, t, helps, net) {
    const bias = {
      study: { near: 0.25, work: 0.05, info: 0.45, us: -0.1 },
      balance: { near: 0.2, work: 0, info: 0.1, us: 0.2 },
      like: { near: 1.05, work: -0.15, info: -0.15, us: 0.05 },
      easy: { near: 0.2, work: -0.3, info: -0.35, us: 0.55 },
      save: { near: 0.05, work: 0.45, info: 0, us: 0 },
    }[way]
    const ago = (role) => Math.min(12, monthsSince(s, role))
    const need = {
      near: (62 - s.신뢰) / 18 + ago('near') / 9,
      us: Math.max((54 - s.부부) / 16, (48 - s.체력) / 14) + ago('us') / 11,
      work: (s.현금 < 0 ? 2.7 : t.현금 * 1.5) + (net < 0 ? 0.35 : -0.1) - t.체력 - t.신뢰 * 0.6,
      info: (year(s) > 5 ? 0.25 : 0) + (38 - s.정보) / 60 + ago('info') / 14 - t.체력 * 0.5,
    }
    const score = (r) => need[r] + bias[r] + (helps.role.includes(r) ? 1.1 : 0) + (roll(s, 'mind/role/' + r) - 0.5) * 0.5
    return Object.keys(need).reduce((a, b) => (score(b) > score(a) ? b : a))
  }

  // ── 해마다 오는 일 ────────────────────────────────────
  const summerMarks = ['쉬게', '정보', '밀기', '돈', '함께', '쉬게', '맡기기']
  function holiday(s, asked) {
    const list = holidayChoices(s),
      picks = list.map((h) => ({ ...h, mark: summerMarks[h.i] })),
      { p, why } = chooseFrom(s, picks, asked, 'holiday')
    return { i: p.i, n: list.findIndex((h) => h.i === p.i), why }
  }
  const signedKey = (s) => {
    const kept = s.flags.stagePick
    return kept && Math.floor(kept.turn / 12) === year(s) ? kept.key : null
  }
  function stageAct(s, asked) {
    const day = stageDayOf(s)
    if (!day) return {}
    const kept = signedKey(s),
      at = day.acts.findIndex((a) => a.key === kept)
    if (at >= 0) return { key: kept, n: at, why: '신청서에 적은 대로' }
    const way = wayNow(s, asked, 'stage'),
      love = favoriteHobby(s)
    const rows = day.acts.map((a, n) => {
      const hint = stageHint(s, a),
        sure = hint.startsWith('자신') ? 2 : hint.startsWith('해') ? 1 : 0,
        fond = a.hob === love || a.stat === skills[s.affinity] ? 1 : 0,
        fresh = (s.flags.stages || []).some((r) => r.act === a.name) ? 0 : 1
      const [x, y, z] = { study: [1.4, 0.3, 0.2], balance: [0.8, 0.7, 0.6], like: [0.3, 2.2, 0.3], easy: [0.9, 0.8, 0.2], save: [0.7, 0.7, 0.3] }[way]
      return { a, n, sure, fond, total: sure * x + fond * y + fresh * z + roll(s, 'mind/stage/' + a.key) * 1.6 }
    })
    const best = rows.reduce((a, b) => (b.total > a.total ? b : a))
    const why = best.fond && way !== 'study'
      ? '{아이}이/가 좋아하는 거라서'
      : best.sure === 2
        ? '자신 있어 보여서'
        : best.sure
          ? '해 볼 만해 보여서'
          : '떨려도 한번 해 보라고'
    return { key: best.a.key, n: best.n, why: tell(s, why) }
  }
  // 올해의 사진. 아이가 보고 있는 사진은 화면에 이름이 나온다. 기본값으로 붙는 것이 그 사진이다.
  function photo(s, asked) {
    const list = photoChoices(s)
    if (!list.length) return {}
    const way = wayNow(s, asked, 'photo'),
      trial = structuredClone(s),
      wish = list.findIndex((r) => r.title === keepPhoto(trial)?.kept.title)
    const follow = roll(s, 'mind/photo') < { study: 0.45, balance: 0.6, like: 0.95, easy: 0.7, save: 0.55 }[way]
    const n = follow && wish >= 0 ? wish : Math.floor(roll(s, 'mind/photo/mine') * list.length)
    const why =
      n === wish
        ? ['{아이}이/가 보고 있던 사진이라', '{아이}이/가 고른 것 같아서']
        : list[n].who === 'family'
          ? ['셋이 다 나온 날이라서']
          : ['나는 이날이 제일 좋아서', '이날은 안 잊고 싶어서']
    return { turn: list[n].turn, n, why: say(s, 'photo', why) }
  }

  // ── 학교와 이사 ───────────────────────────────────────
  // 학교까지 걸리는 시간은 카드에 적혀 있다: 걸어서 12분, 버스로 28분, 지하철로 48분
  function school(s, asked) {
    const way = wayNow(s, asked, 'school'),
      lists = schoolOptions(s),
      local = lists.at(-1),
      buddy = pickOne(s, '친구 지망', local),
      wish = s.temper.social ? buddy : local[0]
    const far = (n) => (n === local[0] ? 0 : n === local[1] ? 1 : 2.2),
      lab = (n) => towns.some((t) => t[5][1] === n),
      science = [1, 2].includes(mainTrack(s))
    const score = (n) =>
      -far(n) * { study: 0.5, balance: 1, like: 0.8, easy: 1.7, save: 1 }[way] +
      (n === wish ? { study: 0.4, balance: 1, like: 4, easy: 1.2, save: 0.8 }[way] : 0) +
      (lab(n) === science ? { study: 1.5, balance: 0.7, like: 0.4, easy: 0.1, save: 0.3 }[way] : 0) +
      roll(s, 'mind/school/' + n) * 0.9
    // 외고나 자사고에 낸 집은 1지망을 못 쓴다. 칸이 한 줄뿐인 동네에서는 가고 싶은 데를 2지망에 적어야 그리로 간다.
    // 남해에서는 먼 학교 한 곳만 남아서 고를 것이 없다.
    const late = shutFirst(s) && !cityZone(s.area),
      prefs = late && s.area === 5 ? [local.slice(0, 2)] : lists.map((names) => [...names].sort((a, b) => score(b) - score(a)).slice(0, 2)).map((two) => (late ? two.toReversed() : two))
    // 학교마다 까닭이 다르다. 둘째로 적은 학교에 첫째 학교의 까닭을 대지 않는다.
    const whyOf = (n) => [
      ...(n === wish && way !== 'study' && way !== 'easy'
        ? s.temper.social
          ? ['{친구}이/가 거기 쓴다고 해서']
          : ['{아이}이/가 버스를 싫어해서']
        : []),
      ...(lab(n) === science && (way === 'study' || n !== local[0]) ? [science ? '과학 동아리가 유명해서' : '책 읽는 동아리가 좋아서'] : []),
      ...(n === local[0] ? ['걸어서 다닐 수 있어서', '아침에 더 잘 수 있어서'] : n === local[1] ? ['버스로 다닐 만해서'] : ['조금 멀어도 다닐 만해서']),
    ]
    // 한 번 댄 까닭은 다시 대지 않는다.
    const whys = prefs.map((two) => {
      const said = new Set()
      return two.map((n) => {
        const why = whyOf(n).find((v) => !said.has(v)) || ''
        said.add(why)
        return tell(s, why)
      })
    })
    const why = whys.at(-1)[late ? 1 : 0]
    return { prefs, whys, why }
  }
  function course(s, asked) {
    const way = wayNow(s, asked, 'course'),
      mine = mainTrack(s),
      left = menus.map((v, n) => ({ v, n, joint: jointCourse(s, n) })).filter(({ n }) => !s.subjects.includes(n))
    const score = ({ v, n, joint }) =>
      (v.field === mine ? { study: 2.4, balance: 2.4, like: 4, easy: 2, save: 2 }[way] : 0) +
      (joint ? { study: 0, balance: -0.4, like: 0, easy: -1.6, save: -0.6 }[way] : 0) +
      (v.rank && !joint ? { study: 0.4, balance: 0, like: 0, easy: -1.2, save: 0 }[way] : 0) +
      roll(s, 'mind/course/' + n) * 1.2
    const best = left.reduce((a, b) => (score(b) > score(a) ? b : a))
    return {
      n: best.n,
      online: best.joint && (s.자율 >= 52 || s.피로 >= 56 || way === 'easy'),
      why: say(
        s,
        'course',
        best.v.field === mine
          ? ['{아이}이/가 듣고 싶다고 해서', '{아이}이/가 관심 있는 쪽이라']
          : !best.v.rank
            ? ['등수를 안 매기는 과목이라서']
            : ['대학 갈 때 도움이 될까 해서'],
      ),
    }
  }
  function move(s, asked) {
    const must = on(s, 'evict'),
      way = wayNow(s, asked, 'move'),
      t = troubleOf(s),
      money = (i, q) => monthMoney({ ...s, flags: { ...s.flags, small: false, rentCut: 0 }, area: i, debt: q.debt, 현금: q.after }, true).net
    const stay = { index: null, loan: false, why: '지금 집이 그래도 나아서' }
    const rows = towns.flatMap((to, i) => {
      const cash = relocation(s, i, false),
        q = !must && cash.eligible && cash.after > 200 ? cash : relocation(s, i, true)
      return q.eligible ? [{ i, q, loan: q !== cash, net: money(i, q), hub: to[7], rent: to[2] }] : []
    })
    if (!rows.length) return stay
    const cheapest = rows.reduce((a, b) => (b.rent < a.rent ? b : a))
    if (must) return { index: cheapest.i, loan: true, why: '월세가 제일 싼 곳이라서' }
    const here = towns[s.area],
      now = monthMoney(s, true).net,
      close = rows.filter((r) => nearby(s.area, r.i))
    // 돈이 새는 집은 싼 데로, 공부 먼저인 집은 버틸 수 있을 때만 학원가로 간다. 나머지는 구경만 하고 온다.
    if (t.현금 > 0.5 || now < -15 || way === 'save') {
      const pool = (close.length ? close : rows).filter((r) => r.rent < here[2] - 10 && r.net > now + 10)
      const best = pool.sort((a, b) => b.net - a.net)[0]
      if (best) return { index: best.i, loan: best.loan, why: t.현금 > 0.3 ? '통장에 돈이 얼마 없어서' : '월세를 줄이려고' }
    }
    if (way === 'study' || (way === 'like' && s.wishDir === 'study')) {
      const pool = (close.length ? close : rows).filter((r) => r.hub > here[7] + 0.2 && r.net > 10 && r.q.after > 300 && !r.loan)
      const best = pool.sort((a, b) => b.hub - a.hub || b.net - a.net)[0]
      if (best) return { index: best.i, loan: false, why: '학원이 가까워서' }
    }
    return { ...stay, why: say(s, 'move', now < 20 ? ['옮기면 돈이 더 들어서'] : ['{아이}이/가 친구랑 멀어져서', '지금 집이 그래도 나아서']) }
  }

  // ── 시험 전날과 점수 나온 날 ────────────────────────────
  function examNight(s, asked) {
    const way = wayNow(s, asked, 'eve'),
      t = troubleOf(s),
      bet = s.bet?.sub != null && s.bet.turn === s.turn
    const score = {
      study: { study: 3, balance: 1.6, like: 0.6, easy: -0.6, save: 1.8 }[way] + (bet ? 2 : 0) - Math.max(t.피로, t.스트레스) * 5,
      sleep: { study: 0.8, balance: 1.2, like: 0.8, easy: 2.4, save: 1.2 }[way] + Math.max(t.피로, t.스트레스) * 3,
      fruit: { study: 0.4, balance: 1, like: 2, easy: 1.6, save: 1 }[way] + t.신뢰 * 2,
    }
    const at = (k) => score[k] + roll(s, 'mind/eve/' + k) * 1.8,
      pick = Object.keys(score).reduce((a, b) => (at(b) > at(a) ? b : a))
    const why = {
      study: bet ? ['약속한 과목이 있어서'] : way === 'study' ? wayWords.study : ['한 번 더 보면 나을 것 같아서', '틀린 것만 더 보려고'],
      sleep: Math.max(t.피로, t.스트레스) > 0.2 ? ['{아이}이/가 많이 지쳐서', '졸면 다 소용없어서'] : ['푹 자는 게 나아서', '졸면 다 소용없어서'],
      fruit: t.신뢰 > 0.2 ? ['{아이}과/와 서먹해서'] : ['방해하지 않으려고', '혼자 하게 두려고'],
    }[pick]
    return { pick, why: say(s, 'eve', why) }
  }
  // 화면에 나온 버튼(keys) 가운데 고른다. keys 를 모르면 시험지를 보고 짐작한다.
  function examResult(s, item, asked, keys) {
    const way = wayNow(s, asked, 'marks'),
      t = troubleOf(s),
      slip = item?.slip,
      bet = slip?.bet || (s.bet?.sub != null && s.bet.turn === slip?.turn ? s.bet : null),
      lost = bet && slip?.rows?.[bet.sub]?.score < bet.goal
    const list = keys || (lost ? ['forgive', 'keep'] : ['hear', 'fridge', 'evening'])
    const diff = slip?.diff ?? 0,
      eased = (s.betLog || []).filter((r) => r.forgave).length
    const score = {
      forgive: { study: 0.2, balance: 1.2, like: 2.2, easy: 2.2, save: 0.8 }[way] - eased * 1.1 + t.신뢰 * 2,
      keep: { study: 2, balance: 1.2, like: 0.6, easy: 0.3, save: 1.6 }[way],
      hear: { study: 0.8, balance: 1.8, like: 2.6, easy: 2, save: 1.6 }[way] + t.신뢰 * 1.5,
      fridge: { study: 1, balance: 1, like: 1.2, easy: 1.6, save: 1.2 }[way] + (diff > 2 ? 1.2 : -0.4),
      evening: { study: 2.6, balance: 0.6, like: -0.6, easy: -2, save: -0.6 }[way] + (diff < -4 ? 1.4 : 0) - worried(t) * 5,
    }
    const at = (k) => score[k] + roll(s, 'mind/marks/' + k) * 1.4,
      picks = [...list].sort((a, b) => at(b) - at(a))
    const why = {
      forgive: ['열심히 한 건 아니까', '한 번은 봐주고 싶어서'],
      keep: ['약속은 약속이라서', '한 번 봐주면 끝이 없어서'],
      hear: ['점수보다 얘기가 궁금해서', '왜 그런지 듣고 싶어서'],
      fridge: diff > 2 ? ['자랑하고 싶어서', '오른 게 기특해서'] : ['못 봤다고 숨길 일은 아니라서'],
      evening: ['처진 과목이 걱정돼서', '더 처지기 전에 잡아 주려고'],
    }[picks[0]]
    return { pick: picks[0], picks, why: say(s, 'marks', why) }
  }

  // ── 원서 ─────────────────────────────────────────────
  // 화면에 적힌 안정·적정·소신만 보고 섞는다. 부모마다 섞는 비율과 먼저 보는 것이 다르다.
  const mixes = { study: [1, 2, 3], balance: [2, 2, 2], like: [1, 3, 2], easy: [2, 3, 1], save: [2, 3, 1] },
    // 안정을 한 장도 안 까는 집도 있다. 그래야 수시에 다 떨어지고 정시까지 가 보는 집이 나온다.
    dare = { study: 0.55, balance: 0.2, like: 0.4, easy: 0.1, save: 0.1 },
    winterMix = { study: [2, 1, 3], balance: [2, 2, 3], like: [2, 1, 3], easy: [3, 2, 2], save: [3, 2, 1] }
  function placeRank(s, way, c, { delta, level }, list) {
    const mine = mainTrack(s),
      cost = offerCosts(s, c)
    return (
      (c.field === mine ? 0 : { study: 5, balance: 7, like: 12, easy: 6, save: 6 }[way] + (mine === 3 && !c.field ? -1 : 0)) +
      list.filter((id) => colleges[id].major === c.major).length * 3 +
      (c.recommended && s.recommendations.includes(c.school) ? -9 : 0) +
      // 작년에 지원자가 적었던 곳은 올해 몰리기 쉽다고 카드에 적혀 있다. 붙으려고 넣는 원서로는 꺼린다.
      (level > 1 && quietAt(s, c) ? { study: 3, balance: 5, like: 2, easy: 6, save: 5 }[way] : 0) +
      (cost.local ? 0 : { study: 1, balance: 2, like: 1.5, easy: 5, save: 7 }[way]) +
      (cost.total / 100) * { study: 0, balance: 0.2, like: 0, easy: 0.2, save: 1.2 }[way] -
      c.cut * { study: 0.24, balance: 0.16, like: 0.1, easy: 0.06, save: 0.1 }[way] +
      Math.max(0, delta - 14) * 0.3 +
      (level === 1 ? -delta * 0.8 : 0) +
      (c.kind === '논술' && list.some((id) => colleges[id].kind === '종합') ? 9 : 0) +
      (c.kind === '종합' && list.some((id) => colleges[id].kind === '논술') ? 9 : 0) +
      roll(s, 'mind/place/' + c.id, year(s)) * 4
    )
  }
  function apply(s, asked) {
    const way = wayNow(s, asked, 'apply'),
      wish = childCard(s, false)?.id ?? null,
      list = [],
      floor = winterFloor(s),
      // 정시로 갈 수 있는 곳보다 낮은 데는 안 쓴다. 돈부터 보는 집과 마음 편한 게 먼저인 집은 그래도 쓴다.
      all = colleges
        .filter((c) => c.id === wish || (suits(s, c) && (way === 'easy' || way === 'save' || !wasteful(s, c, floor))))
        .map((c) => ({ c, ...fitAt(s, c) })),
      open = (id) => !list.includes(id) && !canApply(s, id, list),
      level = (id) => all.find((r) => r.c.id === id)?.level
    // 아이가 고른 한 장. 아이 말대로 하는 집은 무리라도 넣고, 공부 먼저인 집은 아주 먼 곳이면 뺀다.
    const hear = wish != null && open(wish) && (level(wish) > 0 || way === 'like' || roll(s, 'mind/wish') < { study: 0.3, balance: 0.6, easy: 0.7, save: 0.4 }[way])
    if (hear) list.push(wish)
    const count = (n) => list.filter((id) => level(id) === n).length
    const take = (n) => {
      const best = all.filter((r) => r.level === n && open(r.c.id)).sort((a, b) => placeRank(s, way, a.c, a, list) - placeRank(s, way, b.c, b, list))[0]
      if (best) list.push(best.c.id)
      return !!best
    }
    const [safe, even, bold] = mixes[way],
      daring = roll(s, 'mind/dare') < dare[way]
    const order = daring
      ? [[2, 1], [1, 5], [2, 6], [1, 6], [3, 6]]
      : [[3, 1], [2, even], [1, bold], [3, safe], [2, 6], [3, 6], [1, 6]]
    for (const [n, most] of order)
      while (list.length < 6 && count(n) < most && take(n));
    while (list.length < 2) {
      const near = all.filter((r) => open(r.c.id)).sort((a, b) => b.delta - a.delta)[0]
      if (!near) break
      list.push(near.c.id)
    }
    return { ids: list, wish: hear ? wish : null, why: tell(s, mixWords(s, list.map(level), way, hear)) }
  }
  const mixWords = (s, levels, way, hear) => {
    const n = (v) => levels.filter((x) => x === v).length
    if (hear && way === 'like') return '{아이}이/가 고른 곳부터 넣어서'
    if (levels.length > 3 && !n(3) && n(1) + n(0) > 3) return '붙을 곳보다 가고 싶은 곳이라서'
    if (n(1) > n(3) && way === 'study') return '조금 높은 곳도 써 보려고'
    if (n(3) > 1) return '붙을 만한 곳부터 넣어 두려고'
    return n(3) && n(1) ? '붙을 곳과 가고 싶은 곳을 섞어서' : '붙을 만한 곳으로 골라서'
  }
  function regular(s, asked) {
    const way = wayNow(s, asked, 'regular'),
      wish = childCard(s, true)?.id ?? null,
      list = []
    const groups = ['가', '나', '다'].sort((a, b) => roll(s, 'mind/group/' + a) - roll(s, 'mind/group/' + b))
    groups.forEach((g, k) => {
      const target = winterMix[way][k],
        rows = colleges
          .filter((c) => c.group === g && !eligibility(s, c) && (suits(s, c) || c.id === wish))
          .map((c) => ({ c, ...fitAt(s, c, true) }))
      const rank = (r) =>
        // 노린 칸이 비어 있으면 그 옆 칸에서, 다 멀면 가장 덜 먼 데서 고른다.
        Math.abs(r.level - target) * 7 +
        (r.level ? 0 : 9 - r.delta * 0.6) +
        placeRank(s, way, r.c, r, list) +
        (r.c.id === wish && (r.level || way === 'like') ? { study: -4, balance: -8, like: -25, easy: -8, save: -4 }[way] : 0)
      const best = rows.sort((a, b) => rank(a) - rank(b))[0]
      if (best && validRegular(s, [...list, best.c.id])) list.push(best.c.id)
    })
    const levels = list.map((id) => fitAt(s, colleges[id], true).level)
    return { ids: list, why: tell(s, mixWords(s, levels, way, list.includes(wish))) }
  }
  // 붙은 곳이 여럿이면 저마다 먼저 보는 것이 다르다.
  function bestPlace(s, ids, asked, isRegular) {
    if (!ids.length) return { id: null, why: '' }
    const way = wayNow(s, asked, 'place'),
      wish = currentApplicationTalk(s, isRegular)?.id ?? childCard(s, isRegular)?.id
    const score = (id) => {
      const c = colleges[id],
        cost = offerCosts(s, c)
      return (
        c.cut * { study: 0.5, balance: 0.28, like: 0.12, easy: 0.12, save: 0.14 }[way] +
        (c.field === mainTrack(s) ? { study: 3, balance: 5, like: 9, easy: 5, save: 3 }[way] : 0) +
        (id === wish ? { study: 2, balance: 5, like: 12, easy: 5, save: 2 }[way] : 0) +
        (cost.local ? { study: 1, balance: 2, like: 1, easy: 7, save: 5 }[way] : 0) -
        (cost.need / 100) * { study: 0.1, balance: 0.3, like: 0.1, easy: 0.3, save: 1.6 }[way] * (1 + troubleOf(s).현금)
      )
    }
    const id = [...ids].sort((a, b) => score(b) - score(a))[0],
      c = colleges[id],
      // 합격선은 화면에 적힌 숫자로 견준다. 수시는 등급, 정시는 백분위다.
      highest = ids.every((v) => (isRegular ? colleges[v].pct <= c.pct : colleges[v].grade >= c.grade))
    const why =
      ids.length < 2
        ? '붙은 곳이 여기라서'
        : id === wish && way !== 'study'
          ? '{아이}이/가 가고 싶어 해서'
          : way === 'save'
            ? '등록금이 덜 들어서'
            : way === 'easy' && offerCosts(s, c).local
              ? '집에서 다닐 수 있어서'
              : way === 'study' && highest
                ? '합격선이 제일 높은 곳이라서'
                : c.field === mainTrack(s)
                  ? '{아이}이/가 배우고 싶어 해서'
                  : '그중에 제일 나아서'
    return { id, score: score(id), why: tell(s, why) }
  }
  function recommend(s, asked) {
    if (!canBeRecommended(s)) return { id: null, why: `내신이 ${gradeText(recommendGrade)} 안에 못 들어서` }
    const way = wayNow(s, asked, 'recommend'),
      rows = colleges.filter((c) => c.recommended).map((c) => ({ c, ...fitAt(s, c) })),
      rank = (r) => (r.level ? 0 : 14 - r.delta) + placeRank(s, way, r.c, r, [])
    const best = rows.sort((a, b) => rank(a) - rank(b))[0]
    return best ? { id: best.c.id, why: '추천을 받아 두면 든든해서' } : { id: null, why: '원서 낼 만한 곳이 없어서' }
  }
  const sameDayPair = (s) => {
    const pair = ['종합', '논술'].map((k) => s.picks.find((id) => colleges[id].kind === k && eligibleForTest(s, id)))
    return s.flags.forgone == null && pair.every((id) => id != null) ? pair : null
  }
  function clash(s, asked) {
    const pair = sameDayPair(s)
    if (!pair) return { id: null }
    const way = wayNow(s, asked, 'clash'),
      wished = currentApplicationTalk(s, false)?.id,
      like = pair.includes(wished) ? wished : s.temper.social ? pair[0] : pair[1],
      [a, b] = pair.map((id) => fitAt(s, colleges[id]))
    const safe = a.level === b.level ? like : pair[+(b.level > a.level)],
      id = way === 'study' || way === 'save' ? safe : like
    return { id, why: tell(s, id === like ? '{아이}이/가 가고 싶다고 해서' : '붙을 것 같은 쪽으로') }
  }
  function additional(s, asked) {
    if (!canJoinExtra(s)) return { id: null, why: '등록해 둔 대학이 있어서' }
    const way = wayNow(s, asked, 'additional')
    if (roll(s, 'mind/extra') > { study: 0.75, balance: 0.85, like: 0.7, easy: 0.7, save: 0.8 }[way]) return { id: null, why: '여기까지 한 걸로 충분해서' }
    const rows = lastVacancies(s).map((id) => ({ id, ...fitAt(s, colleges[id], true), c: colleges[id] })),
      best = rows.sort((x, y) => y.delta - x.delta + (y.c.field === mainTrack(s) ? 4 : 0) - (x.c.field === mainTrack(s) ? 4 : 0))[0]
    return { id: best.id, why: '마지막으로 한 번 더 해 보려고' }
  }

  // ── 졸업하는 2월 ──────────────────────────────────────
  // 재수할 때 다닐 곳. 아홉 달 동안 은행이 못 빌려줄 만큼 모자라는 곳은 화면에서도 못 고른다.
  function retake(s, asked) {
    const way = wayNow(s, asked, 'retake')
    const able = (mode) => {
      if (!repeatOptions[mode].fee) return true
      const trial = structuredClone(s)
      startRetake(trial, mode)
      const short = Math.max(0, -Math.round(monthMoney(trial, true).net))
      return !short || s.현금 - short * 9 >= -overdraft(s) * 0.6
    }
    const order = { study: [2, 3, 1, 0], balance: [2, 1, 0], like: [1, 2, 0], easy: [1, 0], save: [1, 0] }[way],
      mode = order.find(able) ?? 0
    return { mode, why: mode ? (mode === 1 ? '모자란 과목만 채우려고' : '이번엔 제대로 해 보려고') : '돈을 아껴야 해서' }
  }
  function ending(s, asked) {
    const way = wayNow(s, asked, 'end'),
      c = colleges[s.registered],
      working = on(s, 'hired'),
      ready = c && s.credits >= 192 && !eligibility(s, c) && s.offers.includes(c.id),
      won = s.credits >= 192 && juniorWon(s) ? juniorBid(s).place : null,
      early = juniorWon(s) || (s.admission === '수시' && s.offers.length > 0),
      juniors = early || s.credits < 192 ? [] : juniorPlaces(s).filter((v) => v.key !== juniorBid(s)?.place.key)
    const t = troubleOf(s),
      again = year(s) === 9
    if (working) return { go: 'other', id: null, key: null, why: tell(s, '{아이}이/가 회사에 다니기로 해서') }
    if (ready) {
      // 붙은 곳이 아이 실력보다 한참 아래면 한 해 더 하자는 집도 있다.
      const spare = s.sat ? regularScore(s, c) - c.cut : -9,
        more = { study: spare > 5 ? 0.7 : 0.35, balance: 0.25, like: 0.15, easy: 0, save: 0 }[way]
      if (again && spare > (way === 'study' ? -4 : 5) && t.스트레스 < 0.5 && s.현금 > 200 && roll(s, 'mind/again') < more)
        return { go: 'retake', id: null, key: null, why: '더 높은 곳도 갈 수 있을 것 같아서' }
      return { go: 'college', id: c.id, key: null, why: tell(s, c.field === mainTrack(s) ? '{아이}이/가 배우고 싶어 해서' : '붙여 준 게 고마워서') }
    }
    if (won) return { go: 'junior', id: null, key: won.key, why: '9월에 원서를 넣은 곳에 붙어서' }
    const love = juniors.filter((v) => v.field === mainTrack(s)),
      near = (love.length ? love : juniors).slice().sort((a, b) => offerCosts(s, a).total - offerCosts(s, b).total)[0]
    const chance = { study: 0.8, balance: 0.5, like: s.열정 > 52 ? 0.55 : 0.2, easy: 0.22, save: 0.3 }[way] * (1 - t.스트레스 * 0.5) * (s.현금 < 0 ? 0.5 : 1)
    if (again && roll(s, 'mind/again') < chance) return { go: 'retake', id: null, key: null, why: say(s, 'again', ['한 번만 더 해 보려고', '이대로 끝내기 아쉬워서']) }
    if (near && roll(s, 'mind/near') < { study: 0.75, balance: 0.7, like: love.length ? 0.6 : 0.25, easy: 0.55, save: 0.8 }[way])
      return { go: 'junior', id: null, key: near.key, why: tell(s, love.length ? '{아이}이/가 배우고 싶어 해서' : '빨리 일을 배울 수 있어서') }
    return { go: 'other', id: null, key: null, why: tell(s, way === 'like' || way === 'easy' ? '{아이}이/가 하고 싶은 게 있어서' : '길이 대학만 있는 건 아니라서') }
  }

  // ── 손으로 하는 놀이 ──────────────────────────────────
  // 얼마나 잘하는지는 그날 형편과 운이 정한다. 0 은 엉망, most 는 아주 잘함이다.
  function gradeOf(s, key, base, most) {
    const tired = troubleOf(s),
      v = 0.55 + (base - 55) * 0.009 - Math.max(tired.피로, tired.체력) * 0.12 + (roll(s, 'mind/play/' + key) - 0.5) * 0.7
    return limit(Math.floor(v * (most + 1)), 0, most)
  }
  const unread = (s, list) => {
    const seen = new Set(s.log.map((r) => r.body))
    return list.find((text) => !seen.has(tell(s, text))) || list[0]
  }
  const plays = {
    exam(s) {
      const again = year(s) > 9
      return {
        grade: gradeOf(s, 'exam', s.신뢰, 2),
        why: '해 줄 게 도시락밖에 없어서',
        result: {
          title: '수능 날',
          body: again
            ? '올해도 교문 앞에서 손을 흔들었다. 작년보다 덜 떨릴 줄 알았는데 똑같이 떨렸다. 저녁에 나온 {아이}이/가 밥부터 먹자고 해서 아무것도 안 묻고 밥집에 갔다. 성적표는 12월에 나온다.'
            : '도시락을 들려 보내고 교문 앞에서 손을 흔들었다. 저녁에 나온 {아이}이/가 배고프다고 해서 고기부터 먹였다. 어땠는지 물어보고 싶은 걸 참느라 혼났다. 성적표는 12월에 나온다.',
          fx: '신뢰+2 스트레스-4 체력-3',
          scene: { place: 'gate', who: 'me', face: 'sleepy' },
          keep: true,
        },
      }
    },
    pray(s, item, asked) {
      const site = roll(s, 'mind/pray') < 0.45 ? 3 : Math.floor(roll(s, 'mind/pray/site') * 3),
        grade = gradeOf(s, 'pray', 60, 2),
        // 못 털어 낸 딴생각의 수. 화면에서 손으로 할 때와 같은 셈으로 운이 붙는다.
        noise = [4, 2, 0][grade],
        [where, place] = [['절에 가서', 'temple'], ['성당에 가서', 'cathedral'], ['교회에 가서', 'church'], ['식탁에 물 한 그릇을 떠 놓고', 'kitchen']][site]
      return {
        site,
        grade,
        noise,
        why: site === 3 ? '멀리 갈 것 없이 집에서' : '가만히 있기 힘들어서',
        result: {
          title: ['반은 딴생각이었던 기도', '짧게 하고 온 기도', '오래 앉아 있던 기도'][grade],
          body:
            where +
            ' 눈을 감았다. ' +
            [
              '자꾸 가스 불을 껐는지가 생각나서 {아이} 얘기는 끝에 조금밖에 못 했다.',
              '붙게 해 달라고 하려다가 안 아프게만 해 달라고 했다.',
              '하다 보니 한 시간이 지나 있었다. 다리는 저렸지만 마음은 좀 가라앉았다.',
            ][grade],
          fx: '행운+' + (12 - noise * 2) + ' 예민-' + (7 - noise) + ' 신뢰+1',
          scene: { place, who: 'meOnly', tone: 'listen' },
        },
      }
    },
    interview(s) {
      const grade = gradeOf(s, 'interview', (s.표현 + s.신뢰 + s.자율) / 3, 2)
      return {
        grade,
        why: '연습은 해 보고 보내려고',
        result: {
          title: ['외운 대로만 말한 면접', '반은 외우고 반은 자기 말로 한 면접', '자기 말로 다 하고 온 면접'][grade],
          body: '전날 밤 식탁에서 내가 면접관을 했다. ' +
            [
              '{아이}은/는 외운 대로만 대답했다. 면접에서도 그러다가 중간에 까먹어서 처음부터 다시 했다고 한다. 답을 외우게 한 게 두고두고 후회됐다.',
              '처음에는 책 읽듯이 하더니 뒤로 갈수록 자기 말이 나왔다. 면접에서도 비슷했다고 한다. 연습을 며칠만 더 했으면 좋았겠다 싶지만 그만하면 잘했다.',
              '{아이}이/가 겪은 일만 골라서 말하게 했다. 면접을 보고 나온 얼굴이 환했다. 떨리지도 않았는지 오는 내내 면접 얘기만 했다.',
            ][grade],
          fx: '표현+' + (grade + 1) + ' 신뢰+' + (grade + 1) + ' 체력-2',
          scene: { place: 'interviewRoom', who: 'child', face: ['quiet', 'school', 'proud'][grade] },
          keep: grade === 2,
        },
      }
    },
    essay(s) {
      const grade = gradeOf(s, 'essay', s.정보 + 20, 2)
      return {
        grade,
        why: '길이라도 같이 찾아 주려고',
        result: {
          title: ['시작종이 울릴 때 겨우 들어간 논술', '뛰어서 들어간 논술', '여유 있게 들어간 논술'][grade],
          body: [
            '건물 이름이 다 비슷해서 두 번이나 잘못 들어갔다. 종이 울릴 때 겨우 {아이}을/를 들여보내고 나니 다리에 힘이 풀렸다.',
            '건물을 한 번 잘못 찾아서 둘이 뛰었다. 겨우 시간에 맞췄는데 뛰느라 힘을 빼서 시험에 지장이 있을까 걱정됐다.',
            '표지판을 하나씩 읽고 갔더니 시간이 남았다. 자판기 앞에서 코코아를 나눠 마시고 {아이}은/는 걸어서 들어갔다.',
          ][grade],
          fx: '신뢰+' + (grade + 1) + ' 체력-3' + (grade ? '' : ' 스트레스+4'),
          scene: { place: 'univ', who: 'me', face: ['startled', 'giggle', 'home'][grade] },
          keep: grade === 2,
        },
      }
    },
    audition(s) {
      const grade = gradeOf(s, 'audition', s.표현 + Math.min(14, drillMonths(s)) - 14, 2)
      return {
        grade,
        why: '손만 풀고 들어가게 하려고',
        result: {
          title: '실기 시험을 봤다',
          body: [
            '대기실에서 너무 오래 연습하는 바람에 {아이}은/는 막상 들어가서는 힘이 빠졌다고 한다. 좀 쉬라고 말릴걸 그랬다.',
            '“한 번 삐끗했는데 그냥 계속했어.” {아이}이/가 나오면서 말했다. 안 멈추고 끝까지 한 게 어디냐고 해 줬다.',
            '“나 안 틀렸어.” {아이}이/가 나오자마자 말했다. 손이 떨려서 죽는 줄 알았다면서도 신이 나 있었다.',
          ][grade],
          fx: ['피로+4 스트레스+3', '피로+3 의욕+1', '의욕+3 피로+3'][grade],
          scene: { place: 'wayHome', who: 'me', face: ['sleepy', 'home', 'cheer'][grade] },
          keep: true,
        },
      }
    },
    rush(s, item, asked) {
      const way = wayNow(s, asked, 'rush'),
        t = troubleOf(s),
        dorm = s.repeatMode === 3,
        sub = [1, 0, 2].sort((a, b) => s[skills[a]] - s[skills[b]])[0]
      const want = { study: 0.9, balance: 0.5, like: 0.35, easy: 0.15, save: 0.12 }[way] - worried(t) * 0.7,
        grade = roll(s, 'mind/rush') < want && (dorm || s.현금 > 150) ? 1 : 0
      return {
        grade,
        sub,
        why: tell(
          s,
          grade ? (way === 'study' ? '자리 나기 어려운 수업이라' : skills[sub] + '이/가 걱정돼서') : t.현금 > 0.4 ? '통장에 돈이 얼마 없어서' : t.피로 > 0.3 ? '{아이}이/가 많이 지쳐서' : '주말은 쉬게 하려고',
        ).replace(skills[sub] + '이/가', skills[sub] + particle(skills[sub], '이/가')),
        result: grade
          ? {
              title: skills[sub] + ' 인기 강의에 자리를 잡았다',
              body: dorm
                ? '기숙 학원 안에서 여는 특강이다. {아이}이/가 줄을 서서 등록했다고 저녁에 전화로 알려 줬다. 시키지도 않았는데 알아서 했다.'
                : '접수가 열리자마자 눌렀다. 대기 없이 바로 됐다. 다른 집은 대기 번호를 받았다는데 이런 건 운이 좋았다.',
              fx: '의욕+3 피로+2',
              scene: { place: dorm ? 'bootcamp' : 'liveClass', who: 'child', face: 'school' },
            }
          : {
              title: '주말 강의는 안 듣기로 했다',
              body: '이번에는 신청하지 말자고 했다. {아이}은/는 그럼 토요일 아침에는 집에서 풀겠다고 했다. 얼마나 갈지는 두고 봐야 한다.',
              fx: '자율+2 피로-2',
              scene: { place: dorm ? 'dorm' : 'room', who: 'child', face: 'home' },
            },
      }
    },
    rubric(s, item) {
      const grade = gradeOf(s, 'rubric', (s.표현 + s.신뢰) / 2, 3)
      return {
        grade,
        why: '한 번 들어 주면 덜 떨 것 같아서',
        result: {
          title: ['작은 목소리로 한 발표', '너무 빨리 끝난 발표', '막혔다가 다시 한 발표', '끝까지 앞을 본 발표'][grade],
          body: '전날 밤 거실에서 연습을 들어 줬다. ' +
            [
              '교실에서는 목소리가 작았다고 한다. 그래도 {아이}이/가 끝까지 하기는 했다니 다음에는 나아지겠지.',
              '교실에서는 말이 빨라졌다고 한다. 3분짜리를 2분 만에 끝냈단다. 그래도 끝까지 했으니 됐다고 했다.',
              '교실에서는 한 번 막혔다가 다시 했다고 한다. 집에서 막혔던 데서 또 막혔단다. 거기를 한 번 더 해 볼걸 그랬다.',
              '교실에서는 종이를 한 번도 안 봤다고 한다. 선생님한테 칭찬도 들었단다. 저녁 내내 그 얘기를 했다.',
            ][grade],
          fx: '표현+' + Math.max(grade, 1) + ' 꾸준+2' + (grade > 1 ? ' 의욕+3' : ''),
          scene: { place: 'classroom', who: 'child', face: grade > 1 ? 'proud' : 'school' },
          keep: grade === 3,
        },
      }
    },
    experiment(s) {
      const grade = gradeOf(s, 'experiment', (s.과학 + s.집중) / 2, 2),
        score = [5, 7, 9][grade]
      return {
        grade,
        score,
        why: '집에서 한 번 해 보고 가라고',
        result: {
          title: ['온도를 군데군데 못 적은 실험', '물을 두 번 끓인 실험', '실수까지 적은 실험'][grade],
          body: [
            '밤에 부엌에서 연습을 했다. 온도를 재다가 둘 다 졸아서 숫자가 군데군데 비었다. {아이}한테 지어서 쓰지는 말자고 하고 빈칸은 그대로 뒀다.',
            '밤에 부엌에서 연습을 했다. 한 번 쏟고 물을 다시 끓였다. 숫자는 고르게 나왔고 잠은 12시에 잤다.',
            '밤에 부엌에서 연습을 하다가 내가 찬물을 부었다. {아이}은/는 그것까지 그대로 적어 냈는데 오히려 점수를 잘 받았다.',
          ][grade],
          fx: '꾸준+2 ' + (grade ? '의욕+3' : '스스로+2') + (grade === 1 ? ' 체력-2 피로+2' : ''),
          scene: { place: 'lab', who: 'child', face: grade ? 'proud' : 'school' },
          keep: grade === 2,
        },
      }
    },
    talk(s) {
      const grade = gradeOf(s, 'talk', s.신뢰 + 4 - troubleOf(s).예민 * 12, 2)
      return {
        grade,
        why: tell(s, '{아이} 말을 끝까지 들으려고'),
        result: {
          title: ['내가 말을 끊어 버린 밤', '반쯤 들어 준 밤', '끝까지 들어 준 밤'][grade],
          body: [
            '듣겠다고 앉아 놓고 내가 먼저 잔소리를 해 버렸다. {아이}은/는 됐다면서 이불을 뒤집어썼다. 미안하다고 했지만 벌써 늦었다.',
            '두 번쯤 말을 끊었다. 그래도 {아이}은/는 끝까지 얘기했다. 끊긴 데는 나중에 다시 물어봤다.',
            '나는 “응”만 했다. {아이}은/는 20분을 얘기하고 나서 이제 좀 괜찮다고 했다. 끼어들고 싶은 걸 참기를 잘했다.',
          ][grade],
          fx: ['스트레스+3 신뢰-1', '신뢰+3 스트레스-2', '신뢰+7 스트레스-4'][grade],
          scene: { place: 'room', who: 'child', face: grade ? 'home' : 'quiet' },
          keep: grade === 2,
        },
      }
    },
    clinic(s) {
      const grade = gradeOf(s, 'clinic', 62 - troubleOf(s).예민 * 12, 2)
      return {
        grade,
        why: '혼자 보내기는 마음이 쓰여서',
        result: {
          title: grade ? '조용히 다녀온 병원' : '내 목소리가 너무 컸던 병원',
          body: [
            '접수하면서 여드름 얘기를 너무 크게 했다. {아이}은/는 창피했는지 집에 올 때까지 말도 안 하고 앞에서 걸었다.',
            '작게 말한다고 했는데 한 번 목소리가 커졌다. {아이}이/가 눈치를 주더니, 나와서는 저번보다 낫다고 봐줬다.',
            '끝까지 작게 말했다. {아이}이/가 다음에도 같이 가자고 했다. 다음 진료는 2주 뒤다.',
          ][grade],
          fx: '현금-4 피로-2 스트레스-' + (grade ? 5 : 3) + ' ' + ['신뢰-1', '신뢰+3', '신뢰+6'][grade],
          scene: { place: 'pharmacy', who: 'me', face: grade ? 'home' : 'sulky' },
        },
      }
    },
    route(s) {
      const grade = gradeOf(s, 'route', s.체력, 1)
      return {
        grade,
        why: tell(s, '데리러 가면 {아이}이/가 덜 지쳐서'),
        result: {
          title: grade ? '시간 맞춰 데려다준 날' : '조금 늦은 날',
          body: grade
            ? '김밥을 사서 데리러 갔다. {아이}은/는 차에서 다 먹고 잠깐 눈도 붙였다. 조금이라도 쉬고 들어가서 다행이다.'
            : '빨간불마다 걸려서 5분 늦었다. {아이}은/는 뒷자리에서 김밥을 먹다 말고 뛰어 들어갔다. 더 일찍 나올걸 그랬다.',
          fx: grade ? '현금-1 피로-3 집중+2' : '현금-1 피로-3 스트레스+3',
          scene: { place: 'wayHome', who: 'me', face: grade ? 'giggle' : 'startled' },
        },
      }
    },
    boxes(s, item, asked) {
      const way = wayNow(s, asked, 'boxes'),
        grade = way === 'study' || way === 'save' ? 1 : 0
      return {
        grade,
        why: grade ? '봐주면 금방 알아채서' : tell(s, '{아이}이/가 이기고 싶어 해서'),
        result: {
          title: grade ? '봐주지 않은 저녁' : '설거지 내기에서 진 저녁',
          body: grade
            ? '연필 나누기 내기에서 내가 이겼다. 설거지는 {아이}이/가 했다. 하도 툴툴대서 그냥 내가 하는 게 나을 뻔했다.'
            : '연필 나누기 내기에서 져 줬다. 설거지는 내가 했다. {아이}이/가 이겼다고 좋아하는 걸 보니 져 준 보람이 있다.',
          fx: grade ? '수학+2' + (s.temper.competitive ? ' 의욕+2' : ' 의욕-1') : '수학+1 의욕+3 체력-1',
          scene: { place: 'kitchen', who: 'me', face: grade ? 'sulky' : 'giggle' },
        },
      }
    },
    notice(s) {
      const grade = gradeOf(s, 'notice', s.정보 + 22, 3)
      return {
        grade,
        // 소문 셋(0~2) 가운데 맞힌 것
        known: [0, 1, 2].sort((a, b) => roll(s, 'mind/rumor/' + a) - roll(s, 'mind/rumor/' + b)).slice(0, grade),
        why: '모르면 손해라서',
        result: {
          title: '단톡방에서 확인한 소문',
          // 단톡방은 해마다 열린다. 같은 저녁이 되풀이되지 않게 아직 안 쓴 것부터 쓴다.
          body: unread(
            s,
            [
              [
                '소문 셋이 맞는지 하나도 못 맞혔다. 앞으로 이 방에서는 아는 척하지 말고 “넵”만 해야겠다.',
                '소문 셋이 다 내가 아는 것과 달랐다. 할머니께 벌써 그렇다고 말씀드렸는데 다시 전화를 드려야 한다.',
                '소문 셋을 다 잘못 알고 있었다. 단톡방에 길게 써 놓은 것도 있는데 벌써 다들 읽었다. 창피하다.',
              ],
              [
                '소문 셋 가운데 하나만 맞혔다. {아이}한테 큰소리쳐 놨는데 다시 말해 줘야 한다.',
                '소문 셋 가운데 하나만 맞혔다. 나머지는 학교에 전화해서 물어봤다. 단톡방만 보고 며칠을 걱정했다.',
                '소문 셋 가운데 하나만 맞혔다. 나머지 둘은 여태 그런 줄 알고 학원까지 알아봤다.',
              ],
              [
                '소문 셋 가운데 둘을 맞혔다. 하나는 학교 안내문을 찾아보고 알았다.',
                '소문 셋 가운데 하나를 틀렸다. 하필 그 소문에 맞다고 단톡방에 답까지 달아 놨다.',
                '소문 셋 가운데 둘을 맞혔다. 틀린 하나는 {아이}한테 물어보니 작년 얘기라고 한다.',
              ],
              [
                '소문 셋을 다 맞혔다. 헛소문이라고 답을 달까 하다가 잘난 척하는 것 같아서 그냥 뒀다.',
                '소문 셋을 다 맞혔다. 반 엄마 하나가 다른 것도 따로 물어봐서 아는 데까지만 답해 줬다.',
                '소문 셋을 다 맞혔다. 안내문을 사진으로 찍어서 단톡방에 올려 줬다. 좀 뿌듯하다.',
              ],
            ][grade],
          ),
          fx: '정보+' + (2 + grade * 2) + (grade === 3 ? ' 예민-2' : ' 예민+' + (3 - grade)),
          scene: { place: 'chat', who: 'meOnly', tone: 'tired' },
        },
      }
    },
  }

  // ── 모든 일의 답 ──────────────────────────────────────
  const answers = {
    season: (s, item, way) => autoSeason(s, way),
    story(s, item, way) {
      const v = openStory(s, item)
      return v ? autoPick(s, v, way) : {}
    },
    holiday: (s, item, way) => holiday(s, way),
    stageform: (s, item, way) => stageAct(s, way),
    stageday: (s, item, way) => stageAct(s, way),
    photo: (s, item, way) => photo(s, way),
    move: (s, item, way) => move(s, way),
    school: (s, item, way) => school(s, way),
    course: (s, item, way) => course(s, way),
    recommend: (s, item, way) => recommend(s, way),
    apply: (s, item, way) => apply(s, way),
    regular: (s, item, way) => regular(s, way),
    clash: (s, item, way) => clash(s, way),
    shortlist(s, item, way) {
      const w = wayNow(s, way, 'shortlist'),
        yes = s.picks.some((id) => hasInterview(colleges[id]) && eligibleForTest(s, id))
      if (!yes) return { i: w === 'study' ? 0 : 1, why: w === 'study' ? '아직 수능이 남아서' : tell(s, '{아이} 기를 살려 주려고') }
      const i = w === 'study' && s.현금 > 300 ? 1 : w === 'easy' ? 2 : 0
      return { i, why: [tell(s, '{아이}과/와 같이 연습하려고'), '제대로 배워 보라고', '너무 떨지 않게 하려고'][i] }
    },
    decisions: (s, item, way) => ({ id: bestPlace(s, s.offers, way, !!item.regular).id, why: '하나씩 열어 보려고' }),
    // 자리를 잡을 때와 추가 합격 전화를 받았을 때 둘 다 쓴다. 전화를 받는 동안에는 전화 온 곳과 잡아 둔 곳만 견준다.
    wait(s, item, way) {
      const call = item.now?.id,
        ids = call != null ? [call, ...(s.registered != null ? [s.registered] : [])] : s.offers
      const best = bestPlace(s, ids, way, !!item.regular)
      if (call != null && best.id === s.registered) return { id: null, why: '먼저 등록한 대학이 더 마음에 들어서' }
      return best
    },
    winterStage(s, item, way) {
      const position = Math.floor(roll(s, 'mind/winter/first') * 3),
        i = roll(s, 'mind/winter') < 0.4 + s.자율 * 0.004 ? 0 : 1 + Math.floor(roll(s, 'mind/winter/miss') * 2)
      return { position, i, why: tell(s, '{아이}이/가 이렇게 답할 것 같아서') }
    },
    additional: (s, item, way) => additional(s, way),
    end: (s, item, way) => ending(s, way),
    retake: (s, item, way) => retake(s, way),
    eve: (s, item, way) => examNight(s, way),
    marks: (s, item, way) => examResult(s, item, way, item.keys),
  }
  function autoOther(s, item, way) {
    const kind = item?.kind
    if (plays[kind]) {
      const { result, ...d } = plays[kind](s, item, way)
      return { ...d, result: { ...result, title: tell(s, result.title), body: tell(s, result.body) } }
    }
    return answers[kind]?.(s, item, way) || {}
  }

  // ── 화면 없이 끝내기 ──────────────────────────────────
  // 결과 한 장. 그 일이 있던 자리에 놓아서 바로 다음에 읽게 한다. moved 를 주면 이미 움직인 수치라 다시 주지 않는다.
  function hand(s, item, { title, body, fx = '', scene = {}, keep = false }, moved = null) {
    const slip = { kind: 'receipt', week: s.week, title: tell(s, title), body: tell(s, body), fx, scene }
    if (moved) slip.moved = moved
    Object.assign(note(s, slip.title, slip.body, scene.place || 'living', keep), { who: scene.who, face: scene.face })
    const at = s.queue.indexOf(item)
    if (at < 0) s.queue.unshift(slip)
    else s.queue[at] = slip
    return true
  }
  // 나중에 이어질 일을 그 주 자리에 끼운다.
  function later(s, item, week) {
    if (s.queue.some((q) => q.kind === item.kind && !!q.regular === !!item.regular)) return
    const at = s.queue.findIndex((q, i) => i && (q.week ?? 0) >= week)
    s.queue.splice(at < 0 ? s.queue.length : at, 0, { ...item, week })
  }
  const titles = (ids) => ids.map((id) => colleges[id].title)
  const gone = (s, item) => {
    const at = s.queue.indexOf(item)
    if (at >= 0) s.queue.splice(at, 1)
    return true
  }
  // 놀이가 결과 말고도 남기는 것. 화면에서 손으로 했을 때(mini.js, admissions.js)와 같은 자리에 적는다.
  const leaves = {
    exam(s, d) {
      if (s.sat) return
      s.flags.examBonus = [0, 0.25, 0.5][d.grade]
      s.sat = csat(s)
      s.flags.examDay = { word: 'wave', place: 0, lunch: 2, end: 'bag' }
    },
    pray: (s) => (s.flags.prayerOffered = true),
    interview: (s, d) => (s.flags.interview = d.grade),
    essay: (s, d) => (s.flags.essay = d.grade),
    audition: (s, d) => (s.flags.audition = [-7, 0, 6][d.grade]),
    rubric(s, d) {
      if (year(s) > 6) s.portfolio += d.grade * 0.33
      s.flags.presentation = d.grade
    },
    experiment(s, d) {
      s.flags.labReport = labComponents(s, d.score)
      s.flags.labHonest = d.grade === 2
      s.flags.labMine = true
      s.portfolio += d.score * 0.17
    },
    rush(s, d) {
      if (!d.grade) return
      if (s.repeatMode === 3) return void (s.examPractice += 0.7)
      s.flags.classUntil = s.turn + 5
      s.flags.classSubject = d.sub
      if (!s.board.includes('live:' + d.sub)) changeBoard(s, '+live:' + d.sub)
    },
    notice(s, d, item) {
      s.seen.notice = s.turn
      for (const i of item.checks || []) s.seen['notice' + i] = s.turn
    },
  }
  function sendPapers(s, item, asked, isRegular) {
    const d = isRegular ? regular(s, asked) : apply(s, asked),
      entries = s[isRegular ? 'regular' : 'picks'],
      fee = isRegular ? 4 : 5
    // 사람이 고르다 만 봉투는 그대로 두고, 하나도 없을 때만 채운다.
    if (!entries.length) entries.push(...d.ids)
    const spent = entries.length * fee
    // 벌써 접수 번호를 받았으면 낸 것이다. 원서비를 두 번 내지 않는다.
    if (!issueReceipts(s, isRegular, entries, fee)) return gone(s, item)
    s.현금 -= spent
    s.costs.학비 += spent
    const said = resolveApplicationTalk(s, isRegular, entries)
    if (isRegular) {
      s.admission = '정시'
      s.winterFreeze = freezeRegular(s)
      if (entries.some((id) => s.winterFreeze[id]?.type === '단계형')) later(s, { kind: 'winterStage' }, 3)
    } else {
      s.scoreFreeze = freezeApplication(s)
      s.flags.autumn = colleges.map((c) => earlyScore(s, c))
      const way = wayNow(s, asked, 'near')
      if (juniorTime(s) && roll(s, 'mind/junior') < { study: 0.1, balance: 0.35, like: 0.3, easy: 0.5, save: 0.6 }[way]) {
        const list = juniorPlaces(s),
          place = list.find((v) => v.field === mainTrack(s)) || list[0]
        if (place) sendJunior(s, place)
      }
    }
    const names = titles(entries),
      near = !isRegular && juniorBid(s)?.place
    return hand(
      s,
      item,
      {
        title: (isRegular ? '정시' : '수시') + ' 원서 ' + entries.length + '장을 냈다',
        body: names.length
          ? names.join(', ') + (near ? '. 전문대는 ' + near.title + '에 따로 한 장을 냈다.' : '.') + ' 원서비는 ' + spent + '만 원이었다. ' + (said || (isRegular ? '발표는 2월에 난다.' : '발표는 수능이 끝나고 12월에 난다.'))
          : '이번에는 낸 곳이 없다.',
        scene: { place: 'desk', who: 'family', face: 'focus', tone: 'listen' },
        keep: true,
      },
      [],
    )
  }
  function openResults(s, item) {
    const isRegular = !!item.regular
    if (!item.calculated) {
      captureOffers(s, isRegular)
      if (!isRegular) openJunior(s)
      item.calculated = true
    }
    const won = s.offers,
      waits = s.outcomes.filter((r) => r.wait),
      near = !isRegular && juniorBid(s)
    if (won.length || waits.length) later(s, { kind: 'wait', regular: isRegular }, 3)
    else if (isRegular) later(s, { kind: 'additional' }, 3)
    // 면접이나 몰린 지원자 때문에 떨어진 곳이 있으면 그 얘기를 한 줄 적는다.
    const blown = s.outcomes.find((r) => !r.win && r.slip > 0),
      crowded = s.outcomes.find((r) => !r.win && r.rush > 0 && r.score < r.cut && r.score >= r.cut - r.rush && r.cut - colleges[r.id][isRegular ? 'cut' : 'bar'] >= 4),
      nameOf = (r) => colleges[r.id].title + particle(colleges[r.id].title, '은/는'),
      // 작년과 올해의 합격선. 실기와 논술은 내신으로 뽑지 않아서 숫자를 안 적는다.
      risen = (r) => {
        const [from, to] = [lineWords(colleges[r.id], isRegular), lineWords(colleges[r.id], isRegular, r.cut)]
        return from === to ? '많이' : `작년 ${from}에서 ${to}${particle(to, '으로/로')}`
      }
    const lines = [
      won.length ? titles(won).join(', ') + ' 합격이다.' : waits.length ? '바로 붙은 곳은 없었다.' : '한 곳도 붙지 못했다.',
      waits.length ? '앞사람이 안 가면 붙는 예비 번호는 받았다. ' + waits.map((r) => colleges[r.id].title + ' ' + r.result.replace('예비 ', '')).join(', ') + '.' : '',
      blown ? nameOf(blown) + ' 면접에서 말이 막혔다고 한다.' : crowded ? `${nameOf(crowded)} 올해 지원자가 갑자기 몰려서 합격선이 ${risen(crowded)} 올랐다.` : '',
      near ? near.place.title + (near.state === 'win' ? '에도 붙었다.' : '는 떨어졌다.') : '',
      won.length ? '{아이}이/가 화면을 한 번 더 새로 열어 봤다. 그대로였다.' : waits.length ? '{아이}은/는 예비 번호를 달력에 적어 뒀다.' : isRegular ? '{아이}은/는 아직 추가 합격이 남았다고 했다.' : '{아이}이/가 먼저 밥 먹자고 했다. 나는 밥이 잘 안 넘어갔다.',
    ]
    return hand(
      s,
      item,
      {
        title: won.length ? '합격 화면을 본 날' : '결과가 나온 날',
        body: lines.filter(Boolean).join(' '),
        fx: won.length ? '의욕+4 스트레스-4' : '의욕-3 스트레스+3',
        scene: { place: 'screen', who: 'family', face: won.length ? 'cheer' : 'quiet', tone: won.length ? 'tears' : 'listen' },
        keep: true,
      },
    )
  }
  // 붙은 곳에 자리를 잡고, 예비 번호를 받은 곳에서 전화가 오면 더 나은 쪽으로 옮긴다.
  function settle(s, item, asked) {
    const isRegular = !!item.regular,
      before = s.registered,
      called = s.pending.slice()
    if (s.registered == null) s.registered = bestPlace(s, s.offers, asked, isRegular).id
    const moves = []
    for (const id of called) {
      if (!s.offers.includes(id)) s.offers.push(id)
      const r = s.outcomes.find((v) => v.id === id)
      if (r) r.result = '추가 합격'
      if (bestPlace(s, [id, ...(s.registered != null ? [s.registered] : [])], asked, isRegular).id === id) {
        s.registered = id
        moves.push(id)
      }
    }
    s.pending = []
    if (isRegular) later(s, { kind: 'additional' }, 3)
    const id = s.registered
    if (id == null)
      return hand(s, item, {
        title: '전화를 기다린 날',
        body: '저녁 여섯 시까지 셋이 휴대폰만 보고 있었는데 학교에서는 전화가 안 왔다. {아이}은/는 괜찮다고 했지만 나는 잠이 안 왔다.',
        fx: '스트레스+3 신뢰+1',
        scene: { place: 'kitchenNight', who: 'family', face: 'quiet', tone: 'listen' },
        keep: true,
      })
    const { why } = bestPlace(s, [id, ...s.offers.filter((v) => v !== id)], asked, isRegular)
    return hand(s, item, {
      title: colleges[id].title + particle(colleges[id].title, '으로/로') + ' 정했다',
      body: moves.length
        ? '추가 합격 전화가 왔다. {아이}이/가 “네, 네” 하고 끊더니 소리를 질렀다. ' + (before != null || moves.length > 1 ? '먼저 등록한 대학은 취소하고 옮겼다.' : '셋이 얼싸안았다.')
        : s.offers.length > 1
          ? '붙은 곳이 ' + s.offers.length + '곳이라 저녁 내내 이야기했다. ' + why.replace(/서$/, '서') + ' 여기로 정했다.'
          : '붙은 곳이 하나라 고를 것이 없었다. 등록 버튼은 {아이}이/가 눌렀다.',
      fx: '신뢰+3 스트레스-3',
      scene: { place: 'kitchenNight', who: 'family', face: 'cheer', tone: 'smile' },
      keep: true,
    })
  }
  const closing = {
    receipt(s, item) {
      if (!item.moved) applyEffects(s, item.fx)
      return gone(s, item)
    },
    holiday(s, item, way) {
      if (!item.taken) takeHoliday(s, holiday(s, way).i)
      return gone(s, item)
    },
    stageform(s, item, way) {
      const { key } = stageAct(s, way)
      if (key && !signedKey(s)) s.flags.stagePick = { turn: s.turn, key }
      return gone(s, item)
    },
    stageday(s, item, way) {
      // 무대에 이미 섰으면(item.show) 다시 세우지 않는다.
      const { key } = stageAct(s, way),
        r = item.show || (key && playStage(s, key))
      if (!r) return gone(s, item)
      const face = { win: 'cheer', ok: 'home', fail: 'uneasy' }[r.grade]
      // 화면에서는 휴대폰을 내려놓고 눈으로 본다. 그만큼 가까워지는 것도 같이 셈한다.
      const moved = item.show ? [] : joinedMoves(r.moved, applyEffects(s, year(s) === 2 ? '신뢰+2' : '신뢰+1'))
      const at = s.queue.indexOf(item),
        slip = { kind: 'receipt', week: s.week, title: r.name, body: r.text, fx: '', moved, scene: { place: r.place, who: 'child', face } }
      if (at < 0) s.queue.unshift(slip)
      else s.queue[at] = slip
      return true
    },
    photo(s, item, way) {
      if (!item.result) keepPhoto(s, photo(s, way).n)
      return gone(s, item)
    },
    // 봉투를 열고, 어떻게 됐는지를 그 자리에 한 장으로 둔다. 앨범에는 여는 자리(openHigh)에서 벌써 끼웠다.
    highday(s, item) {
      const r = item.open ? null : openHigh(s, item.key)
      if (!r) return gone(s, item)
      const slip = { kind: 'receipt', week: s.week, title: r.school + (r.in ? ' 합격' : ' 불합격'), body: r.text, fx: '', moved: r.moved, scene: { place: 'living', who: 'child', face: r.in ? 'cheer' : 'quiet' } },
        at = s.queue.indexOf(item)
      if (at < 0) s.queue.unshift(slip)
      else s.queue[at] = slip
      return true
    },
    school(s, item, way) {
      const { prefs } = school(s, way),
        late = shutFirst(s) && !cityZone(s.area),
        first = late ? prefs[0][1] : prefs[0][0],
        local = prefs.at(-1)[late ? 1 : 0],
        buddy = pickOne(s, '친구 지망', schoolOptions(s).at(-1)),
        heard = local === (s.temper.social ? buddy : schoolOptions(s).at(-1)[0])
      s.flags.preferences = prefs
      s.flags.requestArea = s.area
      return hand(s, item, {
        title: '고등학교 지망을 적어 냈다',
        body: (late ? '1지망은 못 써서 2지망에 ' : '첫 줄에 ') + first + particle(first, '을/를') + ' 적었다. ' + (heard ? '“오, 내 말 들었네?” {아이}이/가 좋아했다.' : '“거기로 정했어?” {아이}은/는 더 묻지 않았다.') + ' 결과는 1월 말에 나온다.',
        fx: heard ? '신뢰+3 의욕+2' : '신뢰-2 스트레스+2',
        scene: { place: 'counsel', who: 'me', face: heard ? 'cheer' : 'sulky' },
        keep: true,
      })
    },
    course(s, item, way) {
      const { n, online } = course(s, way)
      courseChoice(s, n, online)
      return gone(s, item)
    },
    recommend(s, item, way) {
      const { id } = recommend(s, way)
      if (id == null) return gone(s, item)
      const { school: name } = colleges[id]
      if (!s.recommendations.includes(name)) s.recommendations.push(name)
      return hand(s, item, {
        title: name + ' 추천을 받았다',
        body: '담임 선생님이 추천서에 도장을 찍어 줬다. {아이}은/는 그 종이를 구겨질까 봐 파일에 넣어 왔다. 원서는 9월에 낸다.',
        fx: '의욕+3 신뢰+1',
        scene: { place: 'counsel', who: 'teacher', face: 'proud' },
      })
    },
    move(s, item, way) {
      const { index, loan } = move(s, way)
      if (index != null) relocate(s, index, loan)
      return gone(s, item)
    },
    // 마지막 날 창 두 개를 오가는 화면. 급하면 두 장 다 낸 것으로 친다.
    deadline(s, item) {
      s.flags.practiceTurn = s.turn
      return hand(s, item, {
        title: '원서 마지막 날 오후',
        body: titles(item.ids).join(', ') + '. 두 장 다 여섯 시 전에 들어갔다. {아이}이/가 접수 번호를 받아 적는 걸 보고 나서야 마음이 놓였다.',
        scene: { place: 'desk', who: 'family', face: 'focus' },
      })
    },
    apply: (s, item, way) => sendPapers(s, item, way, false),
    regular(s, item, way) {
      if (s.offers.length || !s.sat || juniorWon(s)) return gone(s, item)
      return sendPapers(s, item, way, true)
    },
    clash(s, item, way) {
      const pair = sameDayPair(s)
      if (!pair) return gone(s, item)
      const { id } = clash(s, way)
      s.flags.forgone = pair.find((v) => v !== id)
      return hand(s, item, {
        title: colleges[id].title + ' 시험으로 정했다',
        body: '두 시험이 같은 토요일에 잡혔다. ' + colleges[s.flags.forgone].title + '에는 못 간다. 원서비도 아깝고, 둘 다 보게 해 주고 싶었는데 어쩔 수 없다.',
        fx: '신뢰+1',
        scene: { place: 'kitchen', who: 'family', face: 'home' },
      })
    },
    shortlist(s, item, way) {
      const list = s.picks.filter((id) => hasInterview(colleges[id]))
      if (!list.length) return gone(s, item)
      const yes = list.filter((id) => eligibleForTest(s, id)),
        { i } = answers.shortlist(s, item, way)
      if (sameDayPair(s)) later(s, { kind: 'clash' }, s.week)
      return hand(s, item, {
        title: '면접 보러 오라는 곳',
        body: yes.length
          ? titles(yes).join(', ') + '에서 면접을 보러 오라고 한다. ' + ['저녁마다 식탁에서 연습하기로 했다.', '이틀짜리 면접 수업을 끊어 줬다.', '너무 떨지만 말라고 했다. 그런데 나도 벌써 떨린다.'][i]
          : '면접 명단에 {아이} 이름은 없었다. 전화기 너머로 한숨 소리가 났다. ' + ['이제 수능만 남았다.', '저녁에 고기를 듬뿍 넣고 김치찌개를 끓여 줬다.'][i],
        fx: yes.length ? ['집중+3 신뢰+3 체력-4', '집중+5 정보+2 현금-40', '의욕+2 스트레스+3'][i] : ['의욕+3 스트레스+3', '현금-4 신뢰+3 스트레스-3'][i],
        scene: { place: 'hallway', who: 'child', face: yes.length ? 'cheer' : 'quiet', tone: 'call' },
      })
    },
    decisions: (s, item) => openResults(s, item),
    wait: (s, item, way) => settle(s, item, way),
    winterStage(s, item, way) {
      const id = s.regular.find((v) => regularType(colleges[v]) === '단계형'),
        first = s.winterFreeze?.[id]
      if (!first) return gone(s, item)
      const { position, i } = answers.winterStage(s, item, way)
      if (first.invited) s.flags.winterInterview = limit([96, 57, 71][i] + [1, 4, 0][position])
      return hand(s, item, {
        title: colleges[id].title + ' 1단계 발표',
        body: !first.invited
          ? '면접 명단에 이름이 없었다. 다른 두 곳에 낸 원서가 아직 있기는 한데, {아이}이/가 많이 아쉬워했다.'
          : '명단에 이름이 있었다. 면접에서 두 번 대답하고 나왔다고 한다. ' + (i ? '집에 와서야 더 좋은 대답이 생각났다고 아쉬워했다.' : '“친구 비밀을 말할 거냐고 해서 안 한다고 했어.” {아이} 목소리가 평소보다 또렷했다.'),
        fx: first.invited ? '피로+3 자율+1' : '스트레스+2',
        scene: { place: first.invited ? 'busStop' : 'chat', who: 'child', face: first.invited && !i ? 'proud' : 'uneasy' },
        keep: true,
      })
    },
    additional(s, item, way) {
      const { id } = additional(s, way)
      if (id == null || item.result) return gone(s, item)
      s.현금 -= 4
      s.costs.학비 += 4
      const a = extraResults(s, id)
      if (!a) return gone(s, item)
      s.admission = '추가모집'
      s.offers = a.win ? [id] : []
      s.registered = a.win ? id : null
      s.outcomes = [a]
      return hand(s, item, {
        title: a.win ? colleges[id].title + '에 붙었다' : '마지막으로 낸 원서도 떨어졌다',
        body: a.win
          ? '자리가 남은 학교에 한 장을 더 냈는데 이틀 뒤에 합격이 떴다. {아이}이/가 화면을 {짝}한테 보여 주고 나한테 또 보여 줬다.'
          : '자리가 남은 ' + colleges[id].title + '에 한 장을 더 냈다. 이틀 뒤에 본 결과는 불합격이었다. {아이}한테 뭐라고 해 줘야 할지 모르겠다.',
        fx: a.win ? '의욕+5 스트레스-5' : '스트레스+3',
        scene: { place: 'screen', who: 'family', face: a.win ? 'cheer' : 'quiet', tone: a.win ? 'tears' : 'listen' },
        keep: true,
      })
    },
    end(s, item, way) {
      const d = ending(s, way)
      if (d.go === 'retake') {
        s.queue.unshift({ kind: 'retake', week: s.week })
        return gone(s, item)
      }
      s.junior = d.go === 'junior' ? (juniorWon(s) ? juniorBid(s).place : juniorPlaces(s).find((v) => v.key === d.key)) : null
      if (d.go !== 'college') s.registered = null
      if (!enroll(s, d.go === 'college' ? d.id : -1)) {
        // 등록한 곳에 자격이 안 맞는 집도 여기서 멈추지 않는다.
        s.registered = null
        enroll(s, -1)
      }
      return gone(s, item)
    },
    retake(s, item, way) {
      if (year(s) > 9) return gone(s, item)
      startRetake(s, retake(s, way).mode)
      issueMonth(s)
      return true
    },
  }
  // 한 가지 일을 화면 없이 끝낸다. 끝냈으면 true.
  function finishItem(s, item, way) {
    if (s.end) return gone(s, item)
    if (closing[item.kind]) return closing[item.kind](s, item, way)
    if (!plays[item.kind]) return false
    const d = autoOther(s, item, way)
    leaves[item.kind]?.(s, d, item)
    return hand(s, item, d.result)
  }
  function tellStory(s, item, way, home) {
    const v = openStory(s, item)
    if (!v) return gone(s, item)
    const r = choose(s, item, autoPick(s, v, way).i)
    if (r?.hand != null) home.lent = r.hand
    return !!r
  }
  // 작은 일은 자동 부모가 볼 때도 화면에서처럼 저절로 지나간다.
  const autoPolicy = (way, home = { lent: read('kipsi-hand', null), pass: read('kipsi-pass', true) !== false }) => ({
    way,
    season(s) {
      const d = autoSeason(s, way),
        board = boardFor(s, d)
      if (d.once || d.dir !== s.dir) delete s.flags.ownBoard
      return { ...d, board }
    },
    pick: (s, v) => autoPick(s, v, way).i,
    // autoItem 이 맨 먼저 물어본다. 여기서 끝낸 일은 다시 셈하지 않는다.
    item: (s, item) =>
      (home.pass && !s.end && !!takePass(s, item, passOf(s, item, home.lent))) ||
      (item.kind === 'story' && !s.end ? tellStory(s, item, way, home) : finishItem(s, item, way)),
    pass: home.pass,
    exam: (s, when, keys) => (when === 'eve' ? examNight(s, way).pick : examResult(s, s.queue[0], way, keys).pick),
    holiday: (s, open) => open.find((h) => h.i === holiday(s, way).i) || open[0],
    course: (s) => course(s, way).n - s.subjects.length * 4,
    recommend(s) {
      const { id } = recommend(s, way)
      return id == null ? [] : [colleges[id].school]
    },
    other: (s, item) => finishItem(s, item, way),
  })

  // 이야기에서 고른 입시를 한 줄로. 고르기 전에 묻는 것이라 낱말이 가리키는 학교를 여기서 찾는다.
  function highDeed(s, high) {
    if (/(^|\s)hired/.test(high || '')) return '대학 원서 대신 회사 면접을 보기로 했다'
    const [, sent] = /send:(\w+)/.exec(high || '') || []
    if (sent) return highName(s, sent) + '에 원서를 냈다'
    const [, what] = /aim:(\w+)/.exec(high || '') || [],
      kind = !what || what === 'off' ? null : ({ want: () => highWant(s)?.kind, next: () => highNext(s), best: () => highBest(s, s.high.aim) }[what] || (() => what))()
    if (kind === 'local') return '고등학교는 일반고로 가기로 했다'
    return kind ? '냉장고에 ' + highName(s, kind) + ' 이름을 붙였다' : ''
  }
  // 자동이 고른 큰일 한 줄: ‘학원을 하나 뺐다’. 작은 일이면 빈 글이다. 고르기 전에 물어야 한다.
  function autoDeed(s, item, d, v) {
    switch (item?.kind) {
      case 'season': {
        if (d.once) return '이번 ' + seasons[seasonOf(s)] + '에만 있는 ‘' + onceOf(d.once).name + '’' + particle(onceOf(d.once).name, '을/를') + ' 골랐다'
        return d.dir !== s.dir ? '이번 ' + seasons[seasonOf(s)] + '은 ' + { study: '공부에 힘주기로', balance: '골고루 하기로', like: '좋아하는 걸 밀어주기로', easy: '쉬엄쉬엄 가기로', save: '돈을 아끼기로' }[d.dir] + ' 했다' : ''
      }
      case 'story': {
        const p = v?.picks.find((r) => r.i === d.i)
        if (!p) return ''
        const high = highDeed(s, p.high)
        if (high) return high
        // 원서를 내면 무엇을 못 쓰는지 적은 말은 고른 일이 아니다.
        if (p.board && !/^(떨어지면|올해)/.test(p.board))
          return p.board
            .split(', ')[0]
            .replace(/ [(].*/, '')
            .replace('그만둬요', '그만뒀다')
            .replace('늘어요', '늘렸다')
            .replace('쉬어요', '쉬기로 했다')
            .replace(/(\S+)(이|가) (일주일에 하루 늘렸다)/, (all, a, b, c) => a + particle(a, '을/를') + ' ' + c)
        return v.crisis && v.level > 1 ? '‘' + v.title.replace(/[“”]/g, '') + '’: ' + p.say : ''
      }
      case 'school':
        if (!d.prefs) return ''
        return shutFirst(s) && !cityZone(s.area)
          ? '고등학교 2지망으로 ' + d.prefs[0][1] + particle(d.prefs[0][1], '을/를') + ' 적었다'
          : '고등학교 1지망으로 ' + d.prefs[0][0] + particle(d.prefs[0][0], '을/를') + ' 적었다'
      case 'course':
        return '내년에 들을 ' + menus[d.n].name + particle(menus[d.n].name, '을/를') + ' 골랐다'
      case 'move':
        return d.index == null ? '' : townShort(d.index) + particle(townShort(d.index), '으로/로') + ' 이사했다'
      case 'apply':
      case 'regular':
        return d.ids?.length ? (item.kind === 'apply' ? '수시' : '정시') + ' 원서 ' + d.ids.length + '장을 냈다' : ''
      case 'wait':
        return d.id == null || s.pending.length ? '' : colleges[d.id].title + particle(colleges[d.id].title, '으로/로') + ' 정했다'
      case 'end':
        return { college: d.id != null ? colleges[d.id].school + '에 가기로 했다' : '', junior: '전문대에 가기로 했다', retake: '한 해 더 하기로 했다', other: on(s, 'hired') ? '회사에 다니기로 했다' : '대학에 안 가기로 했다' }[d.go] || ''
      default:
        return ''
    }
  }
  return { autoPick, autoSeason, autoOther, autoPolicy, autoDeed }
})()
