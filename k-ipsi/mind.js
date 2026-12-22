'use strict'
// 자동 플레이의 마음. 안 보이는 부모가 무엇을 왜 고르는지만 정한다. 화면(DOM)은 모른다.
//
// 화면이 쓰는 이름은 다섯이다.
//   autoWays                 여섯 부모 [{ key, name, line }]
//   autoPick(s, v, way)      이야기의 보기 하나 → { i, why }   (v 는 openStory 가 준 화면, i 는 picks[].i)
//   autoSeason(s, way)       계절 화면 → { dir, role, once, bet, why }
//                              once 는 한정 카드의 이름(안 고르면 ''), 그대로 setSeason(s, 결정) 에 넣는다.
//                              bet 은 아이가 약속을 걸면 받을지(true/false)
//   autoOther(s, item, way)  그 밖의 모든 일 → 아래 표. 모든 답에 why(열다섯 자 안팎의 까닭)가 있다.
//   autoPolicy(way)          fastForward 와 autoItem 에 넣는 모양. 막힌 화면은
//                              autoItem(s, item, autoPolicy(way)) 로 끝내고 render() 하면 된다.
//                              손으로 하는 놀이는 이때 결과 한 장(receipt)이 줄 맨 앞에 놓여서,
//                              어떻게 됐는지가 지금 있는 결과 화면(receiptView)으로 저절로 나온다.
// way 는 study balance like easy save heart, 또는 null('방향은 내가'. 지금 계절의 방향 s.dir 를 따른다)
//
// autoOther 가 주는 결정의 모양 (item.kind 마다). n 이 있으면 화면에 놓인 차례(0부터)다.
//   season       autoSeason 과 같다
//   story        autoPick 과 같다
//   receipt      {}                  읽을 만큼 두고 넘긴다
//   holiday      { i, n }            i 는 vacationTypes 번호(holidayChoices 의 i)
//   summer       {}                  앨범에 끼운다
//   stageform    { key, n }          key 는 stageDayOf(s).acts 의 key
//   stageday     { key }             신청서를 못 낸 집만 쓴다. 놀이는 놀이 칸을 본다
//   photo        { turn, n }         n 은 photoChoices(s) 의 자리
//   move         { index, loan }     index 가 null 이면 그냥 여기 산다
//   notice       { right }           단톡방 소문 셋 가운데 몇 개를 맞히는지
//   school       { prefs }           [[1지망, 2지망], …] schoolOptions(s) 와 같은 차례
//   placement    {}                  학교 이름을 보고 넘긴다
//   course       { n, online }       n 은 menus 번호. 우리 학교에 없는 과목이면 online 으로 화면 수업인지
//   term, mock   {}                  성적표를 보고 넘긴다
//   recommend    { id }              추천 받을 colleges 번호, 안 받으면 null
//   apply        { ids }             수시 원서 여섯 장까지(colleges 번호)
//   regular      { ids }             정시 원서 세 장까지(가·나·다 한 장씩)
//   deadline     {}                  고른 원서를 낸다
//   clash        { id }              겹친 두 시험 가운데 보러 갈 곳
//   shortlist    { i }               명단을 다 본 뒤에 할 말(0~2)
//   decisions    { id }              붙은 곳 가운데 자리를 잡을 곳, 없으면 null
//   wait         { id }              자리를 잡을 곳 또는 추가 합격 전화를 받아 옮겨 갈 곳, 그대로면 null
//   winterStage  { i }               정시 면접 날 할 말
//   additional   { id }              추가 모집에 낼 곳, 안 내면 null
//   end          { go, id, key }     go: 'college' 등록한 곳(id) · 'junior' 전문대(key) · 'retake' 재수 · 'other' 다른 길
//   retake       { mode }            repeatOptions 번호
//   eve          { pick }            'study' | 'sleep' | 'fruit'
//   marks        { pick }            'hear' | 'fridge' | 'evening' | 'forgive' | 'keep'
//   pray         { site }            빌러 갈 곳 번호
//   놀이         { grade, result }   exam rush rubric experiment interview essay audition talk clinic route boxes
//                                    grade 0~3 은 얼마나 잘했는지, result 는 { title, body, fx, scene } 결과 한 장
//   그 밖        {}
const autoWays = [
  { key: 'study', name: '공부 먼저', line: '학원을 챙기고 시험을 먼저 봐요. 아이가 지치면 그때는 쉬게 해요.' },
  { key: 'balance', name: '골고루', line: '공부도 놀기도 적당히. 그때그때 제일 급한 것부터 챙겨요.' },
  { key: 'like', name: '아이 말대로', line: '아이가 바라는 쪽으로 가요. 못 해 주는 날도 있어요.' },
  { key: 'easy', name: '쉬엄쉬엄', line: '무리하지 않아요. 성적보다 저녁밥을 같이 먹는 게 먼저예요.' },
  { key: 'save', name: '아껴 쓰기', line: '학원비부터 따져 봐요. 모은 돈은 대학 갈 때 써요.' },
  { key: 'heart', name: '그때그때', line: '철마다 마음이 바뀌어요. 어제는 공부, 오늘은 떡볶이예요.' },
]
const { autoPick, autoSeason, autoOther, autoPolicy } = (() => {
  const autoPick = (s, v) => {
    const open = v.picks.filter((p) => !p.why)
    return { i: (open[0] || v.picks[0]).i, why: '' }
  }
  const autoSeason = (s, way) => ({
    dir: childDirs[way] ? way : s.dir,
    role: s.role,
    once: '',
    bet: true,
    why: '',
  })
  const autoOther = () => ({})
  const autoPolicy = (way) => ({
    season: (s) => autoSeason(s, way),
    pick: (s, v) => autoPick(s, v, way).i,
  })
  return { autoPick, autoSeason, autoOther, autoPolicy }
})()
