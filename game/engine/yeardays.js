'use strict'
// 해마다 오는 날의 셈과 글. 화면(DOM)은 모른다. 그리는 것은 yearly.js 가, 달력에 놓는 것은 calendar.js 가 한다.
//   yearDays.stageOn(y)          그해 가을에 무대가 있나. 달력, 무대 벽, ‘다음 무대’가 같이 읽는다
//   yearDays.stagesOf(s)         이 집이 서는 무대만
//   yearDays.helps(s, act)       무대까지 지낸 세 달 [{ name, word, by }]. by 가 0보다 크면 도움이 됐다
//   yearDays.rankOf(v)           그날의 점수 v 로 다섯 가운데 몇 등인지
//   yearDays.rivalRow(s, v, r)   {이웃}의 그날. 저장에는 s.flags.stages 의 rival 로 남는다
//   yearDays.board(s, rec)       등수표 다섯 줄. 1등부터
//   yearDays.rivalNews(s)        신청서에 붙는 한마디. 지난번에 누가 위였는지 기억한다
//   yearDays.rivalSays(s, rec)   끝나고 {이웃}이 하는 말
//   yearDays.talkScene(s, act)   발표하다가 막힌 장면의 글. cares 는 그때 고를 셋, careClue 는 아는 성향 한 줄, careTold 는 고른 뒤의 일
//   yearDays.duelLine(s, rec)    {이웃}과 몇 번 붙어 몇 번 이겼나
//   yearDays.grad, uniform       초6 가을의 졸업 앨범, 초6 2월의 교복
//   yearDays.yearEnd(s)          2월의 ‘한 학년 끝’에 적을 것
const yearDays = (() => {
  // 초등과 중학교는 빨리 지나가게 여름 여행과 가을 무대가 한 해씩 번갈아 온다. 고등학교부터는 해마다 온다.
  const stageOn = (y) => y < 9 && (y >= 7 || [2, 4, 6].includes(y))
  const tripOn = (y) => y < 9 && (y >= 7 || [2, 3, 5].includes(y))
  const stagesOf = () => stageDays.filter((d) => stageOn(d.year))
  const nextStage = (y) => stagesOf().find((d) => d.year > y) || null

  // ── 세 달이 무대에 닿는 길 ──
  // 가을에 고른 방향. 연습할 저녁이 남았는지를 가른다. 다 더하면 0에 가까워서 전체 난이도는 그대로다.
  const autumn = { like: 3, easy: 1, study: -2 }
  const autumnHelp = (s) => (month(s) === 10 ? autumn[s.dir] || 0 : 0)
  const practiced = (s, act) => (act.hob ? s.history.slice(-12).filter((h) => h.board?.includes('hobby:' + act.hob)).length : 0)
  function helps(s, act) {
    const at = skills.indexOf(act.stat),
      n = practiced(s, act),
      word = at < 0 ? '' : standing(s, at).word
    // 타고난 솜씨도 한 줄 적는다. 연습도 못 하고 지쳐 있는데 자신 있어 보이는 까닭이 여기에 있을 때가 많다.
    const known =
      at < 0
        ? { name: '친구 사이', word: s.친구 >= 62 ? '아주 좋아요' : s.친구 >= 45 ? '보통이에요' : '좋지 않아요', by: s.친구 >= 62 ? 1 : s.친구 >= 45 ? 0 : -1 }
        : { name: subjectName(at) + (at === 5 ? ' 솜씨' : ' 실력'), word, by: Math.sign(standing(s, at).level - 2) }
    return [
      ...(act.hob ? [{ name: `저녁에 ${hobbies[act.hob][0]}`, word: n ? `${monthsSaid(n)} 했어요` : '한 달도 못 했어요', by: n > 2 ? 1 : n ? 0 : -1 }] : []),
      known,
      { name: '가을에 정한 방향', word: (month(s) === 10 && onceNow(s) && onceSay(s, onceNow(s), 'name')) || childDirs[s.dir]?.name || '이번 가을에만 하는 일', by: Math.sign(autumnHelp(s)) },
      { name: '의욕', word: s.열정 >= 60 ? '하고 싶어 해요' : s.열정 >= 42 ? '보통이에요' : '하기 싫어해요', by: s.열정 >= 60 ? 1 : s.열정 >= 42 ? 0 : -1 },
      { name: '몸', word: s.피로 > 62 ? '많이 피곤해요' : s.피로 > 50 ? '조금 피곤해요' : '잘 쉬었어요', by: s.피로 > 62 ? -1 : s.피로 > 50 ? 0 : 1 },
    ]
  }

  // ── 등수 ──
  // 다섯 가운데 몇 등인지. 1·2등이면 잘한 날, 3·4등이면 보통, 5등이면 못한 날이다.
  const tiers = [
    [57, 1],
    [46, 2],
    [35, 3],
    [24, 4],
  ]
  const rankOf = (v) => tiers.find(([least]) => v >= least)?.[1] || 5
  // how 는 무엇으로 매긴 등수인지, rival 은 {이웃}이 하는 것, rest 는 나머지. medal 은 상이 있는 대회의 상 이름이다.
  const fields = {
    2: {
      title: '반 아이들이 뽑은 무대',
      how: '교실에 돌아가서 제일 재미있던 무대에 스티커를 하나씩 붙였어요.',
      rival: '바이올린 독주',
      rest: ['태권도 격파', '줄넘기 이단 뛰기', '리코더 이중주', '훌라후프 오래 돌리기'],
    },
    3: {
      title: '반 아이들이 뽑은 경기',
      how: '운동회가 끝나고 제일 재미있던 것에 스티커를 하나씩 붙였어요.',
      rival: '장애물 달리기',
      rest: ['큰 공 굴리기', '줄다리기', '단체 줄넘기', '박 터뜨리기'],
    },
    4: {
      title: '구경 온 사람들이 뽑은 발표',
      how: '발표를 본 사람들이 제일 좋았던 데에 스티커를 붙였어요.',
      rival: '드론 띄우기',
      rest: ['꽃 이름 40개 외우기', '구구단 랩', '내가 만든 의자', '종이비행기 멀리 날리기'],
    },
    5: {
      title: '학생들이 뽑은 무대',
      how: '축제가 끝나고 학생회에서 투표를 했어요.',
      rival: '기타 치며 노래',
      rest: ['댄스부', '교가 록 버전', '태권도 시범', '선생님 밴드'],
    },
    6: {
      title: '3학년 합창 대회 등수',
      how: '음악 선생님 세 분이 점수를 매겼어요.',
      mine: '3학년 3반',
      rival: '3학년 5반',
      rest: ['3학년 1반', '3학년 2반', '3학년 4반', '3학년 6반'],
      medal: ['', '금상', '은상'],
    },
    7: {
      title: '학생들이 뽑은 동아리',
      how: '1학년과 2학년이 제일 좋았던 동아리에 스티커를 붙였어요.',
      rival: '교내 뉴스 만들기',
      rest: ['별 사진 전시', '인사하는 로봇', '바둑 한 판 두기', '마술 카드 만들기'],
    },
    8: {
      title: '다시 가고 싶은 교실',
      how: '축제가 끝나고 학생회에서 투표를 했어요.',
      rival: '방 탈출 교실',
      rest: ['타로 보는 교실', '식혜 가게', '보드게임 카페', '사진 찍어 주는 교실'],
    },
  }
  const fieldOf = (s) => fields[year(s)] || fields[2]
  // {이웃}은 일반고까지 같은 학교에 다닌다. 우리 아이가 다른 학교에 가면 자기 학교에서 받은 등수를 말해 준다.
  const together = (s) => highKind(s) === 'local' && !railway(s)
  // {이웃}은 고1 가을에 학교를 쉬다가 기차 고치는 학교로 옮긴다(stories-f.js 의 f-rumor). 그 소문을 들은 집에서만
  // 쉬는 동안 무대에 안 나오고, 고2에는 다른 학교 아이다. 못 들은 집에서는 졸업할 때까지 같은 학교에 다닌다.
  const nextDoor = (s) => s.area !== 5 && s.flags.moved == null
  const resting = (s) => nextDoor(s) && year(s) === 7 && s.seen['f-rumor'] != null
  const railway = (s) => nextDoor(s) && year(s) === 8 && s.seen['f-rumor'] != null
  function rivalRow(s, v, rank) {
    if (resting(s)) return null
    // 보통 집이 절반쯤 이기는 실력이다. 늘 지기만 하면 다음 무대를 기다리지 않는다.
    const power = 14 + roll(s, 'stage/rival') * 38,
      here = together(s)
    let at = rankOf(power)
    // 같은 무대에 섰으면 같은 등수일 수 없다. 점수가 높은 쪽이 위다.
    if (here && at === rank) at = (power > v && rank > 1) || rank === 5 ? rank - 1 : rank + 1
    return { name: neighborName(s), act: fieldOf(s).rival, rank: at, here }
  }
  // 저장에 등수가 없는 옛 무대는 결과만 보고 놓는다.
  const board = (s, rec) => {
    const field = fields[Math.floor(rec.turn / 12)] || fields[2],
      rows = Array(6).fill(null)
    rows[rec.rank] = { mine: true, name: s.name, act: field.mine || rec.act }
    if (rec.rival?.here) rows[rec.rival.rank] = { rival: true, name: rec.rival.name, act: rec.rival.act }
    const rest = field.rest.map((act, i) => [roll({ ...s, turn: rec.turn }, 'stage/rest/' + i), act]).sort((a, b) => a[0] - b[0])
    for (let rank = 1; rank < 6; rank++) rows[rank] ||= { act: rest.pop()[1] }
    return rows.slice(1).map((row, i) => ({ rank: i + 1, medal: field.medal?.[i + 1] || '', ...row }))
  }
  const prizeOf = (rec) => {
    if (!rec?.rank) return ''
    const medal = fields[Math.floor(rec.turn / 12)]?.medal?.[rec.rank]
    return medal || rec.rank + '등'
  }
  // 반 아이들이 던지는 한마디. 초·중·고, 잘한 날 보통 날 못한 날 순서다.
  const cheers = [
    {
      win: ['한 번 더 하면 안 돼?', '나도 가르쳐 줘!'],
      ok: ['나는 네 거에 스티커 붙였어.', '재밌었어. 근데 너 떨었지?'],
      fail: ['괜찮아. 나도 3학년 때 망했어.', '앞에 나간 것만 해도 대단해.'],
    },
    {
      win: ['너 이런 것도 할 줄 알았어?', '언제 연습했어? 잘하더라.'],
      ok: ['생각보다 괜찮던데?', '중간에 웃겨서 더 좋았어.'],
      fail: ['애들 벌써 다 까먹었어.', '매점 가자. 내가 살게.'],
    },
    {
      win: ['진짜 잘하더라.', '네 덕분에 우리 쪽에 사람이 제일 많았어.'],
      ok: ['수고했다. 이 정도면 잘한 거야.', '치우고 밥 먹으러 가자.'],
      fail: ['고생했어. 치우는 거 도와줄게.', '그래도 재밌었어. 나는 만족.'],
    },
  ]
  // 학교 아이들과 얽힌 일을 겪는 아이에게는 담임 선생님이 말을 건다.
  const teacherSays = {
    win: '오늘 네 무대가 제일 좋더라.',
    ok: '떨렸을 텐데 끝까지 잘했다.',
    fail: '끝까지 한 게 어디야. 수고했어.',
  }
  function reaction(s, grade) {
    if (shunned(s)) return { who: '담임 선생님', text: teacherSays[grade] }
    const list = cheers[Math.min(2, stage(s))][grade]
    return { who: '', text: list[Math.floor(roll(s, 'stage/cheer') * list.length)] }
  }

  // ── 해마다 다시 만나는 {이웃} ──
  // 이사를 가서 이웃이 바뀌었으면 처음 보는 사이다. 예전 저장의 무대에는 등수가 없어서 기억하지 않는다.
  const metBefore = (s, till = s.turn) => (s.flags.stages || []).filter((r) => r.rival?.name === neighborName(s) && r.rank && r.turn < till)
  const whenOf = (rec) => grades[Math.floor(rec.turn / 12)] + ' ' + rec.name
  const times = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱']
  function rivalNews(s) {
    if (resting(s)) return ''
    if (railway(s)) return tell(s, '작년 가을에 한동안 학교를 안 나오던 {이웃}은/는 겨울에 기차 고치는 학교로 옮겼다. 그 학교도 다음 달에 축제를 한다고 한다.')
    const last = metBefore(s).at(-1),
      field = fieldOf(s),
      tags = { 때: last && whenOf(last), 것: field.rival },
      first = !together(s)
        ? '{이웃}네 학교도 다음 달에 축제를 한다고 한다.'
        : year(s) === 6
          ? '{이웃}은/는 {것}이다. 그 반은 벌써 아침마다 연습한다고 한다.'
          : `${last ? '' : s.area === 5 ? '한 반인 ' : '같은 동에 사는 '}{이웃}도 나온다. ‘{것}’을/를 한다고 한다.`
    const then = !last
      ? ''
      : last.rival.rank < last.rank
        ? ' {때} 때는 {이웃}이/가 {아이}보다 등수가 높았다. {아이}은/는 이번에는 이기고 싶다고 한다.'
        : ' {때} 때 {아이}한테 진 {이웃}이/가 이번에는 꼭 이기겠다고 했단다.'
    return tell(s, first + then, tags).replace(/‘([^’]+)’을\/를/, (_, w) => `‘${w}’${particle(w, '을/를')}`)
  }
  // 이번에 누가 위였는지와 지난번에 누가 위였는지, 둘을 놓고 고른다.
  function rivalSays(s, rec) {
    const now = rec.rival
    if (!now) return null
    const past = metBefore(s, rec.turn),
      last = past.at(-1),
      up = rec.rank < now.rank,
      same = rec.rank === now.rank,
      was = last && last.rank < last.rival.rank,
      old = stage(s) > 1,
      all = past.length + 1,
      wins = past.filter((r) => r.rank < r.rival.rank).length + (up ? 1 : 0)
    let text
    if (!now.here)
      text = up
        ? `우리 학교는 지난주에 했는데 나는 ${now.rank}등이었어. 이번에는 네가 이겼다.`
        : same
          ? `우리 학교는 지난주에 했는데 나도 ${now.rank}등이었어. 우리 비겼네.`
          : `우리 학교는 지난주에 했는데 나는 ${now.rank}등이었어. 이번에는 내가 이겼다.`
    // 마지막 무대에서는 그동안 몇 번 이겼는지를 세어 준다.
    else if (year(s) === 8 && all > 2)
      text = wins ? `우리 ${times[all]} 번 붙어서 네가 ${times[wins]} 번 이겼어. 나 다 세고 있었거든.` : `우리 ${times[all]} 번 붙었는데 내가 다 이겼네. 대학 가서 또 하자.`
    else if (!last) text = up ? (old ? '잘하더라. 다음에는 내가 이긴다.' : '너 이런 것도 할 줄 알았어? 다음에는 내가 이긴다!') : old ? '이번에는 내가 위네. 너도 잘했어.' : '내가 너보다 등수 높다! 다음에 또 하자.'
    else if (was) text = up ? '{때} 때도 지고 또 졌네. 너 집에서 연습 얼마나 해?' : '{때} 때 내가 졌잖아. 이제 갚았다.'
    else text = up ? '{때} 때는 내가 이겼는데. 너 그동안 연습 많이 했지?' : rec.rank < last.rank ? '이번에도 내가 위네. 그래도 너 {때} 때보다 잘하더라.' : '{때} 때도 내가 이겼잖아. 다음에는 좀 봐줄까?'
    return { name: now.name, text: tell(s, text, { 때: last && whenOf(last) }), up }
  }
  // ── 발표회(중1, 고1) ──
  // 발표하다가 말이 한 번 막힌다. 그때 내가 뒤에서 무엇을 해 줄지 한 번 고른다.
  // 막히는 자리는 순서마다 셋이고 집마다 하나가 나온다. [무슨 장면인가, 막힌 모습]. 막힌 모습이 없으면 jams 에서 고른다.
  // 결과 글(crises.js)보다 먼저 읽는 글이라 거품이 나왔는지, 반죽이 부풀었는지는 여기서 말하지 않는다.
  const talkBook = {
    bake: [['“안녕하세요. 빵이 왜 부푸는지 알아본 1학년 {이름}입니다.”'], ['{아이}이/가 효모를 담은 그릇을 들어 보였다. 물이 왜 미지근해야 하는지 말할 차례다.'], ['이제 마지막 한마디만 남았다. ‘빵은 기다려야 맛있습니다’로 끝내기로 했다.']],
    map: [['{아이}이/가 칠판에 커다란 종이를 붙였다. “저는 우리 동네를 토요일마다 걸었습니다.”'], ['{아이}이/가 막대기로 골목을 하나씩 짚는다. 여기가 왜 중요한지 말할 차례다.'], ['막대기를 내려놓고 앞으로 나왔다. 동네를 걸으면서 무엇을 느꼈는지 말할 차례다.']],
    play: [
      ['연극을 시작하기 전에 한 명씩 나와서 인사를 한다. {아이}은/는 나무 옷을 입고 세 번째로 나왔다.', '이름만 말하면 되는데 입이 안 떨어지는 모양이다. 앞줄에서 누가 기침을 했다.'],
      ['다 같이 영어 노래를 부르는 장면이다. 나무도 두 팔을 들고 같이 부른다.', '노래하다가 {아이}만 가사를 놓쳤다. 입을 다물고 바닥만 본다.'],
      ['노래가 끝났다. 이제 {아이} 대사가 나올 차례다. 다들 {아이} 쪽을 본다.', '두 팔이 자꾸 내려간다. 얼굴이 하얗다.'],
    ],
    foam: [['{아이}이/가 비커를 들었다. “안녕하세요. 거품 실험을 할 1학년 {이름}입니다.”'], ['재료를 하나씩 들어 보이면서 무엇인지 설명한다. 세 번째 병을 들었다.'], ['이제 마지막 병만 부으면 된다. 붓기 전에 왜 이 실험을 골랐는지 말할 차례다.']],
    court: [['{아이}이/가 일어났다. “놀부의 변호를 맡은 {이름}입니다.”'], ['상대편이 놀부는 욕심쟁이라고 했다. {아이}이/가 놀부 편을 들어 줄 차례다.'], ['재판장이 변호인은 마지막으로 할 말이 있느냐고 물었다. {아이}이/가 의자를 밀고 일어났다.', '일어나기만 하고 말이 없다. 종이만 앞뒤로 넘긴다.']],
    lunch: [['“1학년 {이름}입니다. 3월부터 나온 급식을 전부 세어 봤습니다.”'], ['숫자를 다 더해서 날수로 나눴다고 한다. 왜 그렇게 했는지 말할 차례다.'], ['영양사 선생님께 부탁드리고 싶은 게 있다고 한다. 마침 선생님이 교실 뒤에 와 계신다.']],
  }
  const jams = ['그런데 다음 말이 안 나온다. 앞줄에서 누가 기침을 했다.', '말을 하다가 뚝 끊겼다. 종이를 봐도 못 찾겠는지 같은 줄만 본다.', '입은 벌렸는데 소리가 안 나온다. 교실이 조용하다.']
  const talkOn = (y) => y === 4 || y === 7
  function talkScene(s, act) {
    const [text, jam] = pickOne(s, 'talk/big', talkBook[act.key] || talkBook.bake)
    return tell(s, text + ' ' + (jam || pickOne(s, 'talk/tail', jams)))
  }
  const cares = [
    { key: 'nod', say: '고개를 끄덕여 준다' },
    { key: 'lips', say: '입 모양으로 첫 낱말을 알려 준다' },
    { key: 'away', say: '일부러 다른 데를 본다' },
  ]
  // 누가 보면 더 떠는 아이와 나와 서먹한 아이는 안 봐 주는 게 낫다. 나머지는 외운 대로 해야 편한 아이면 첫 낱말, 아니면 끄덕임이 제일 잘 통한다.
  const coldTo = (s) => s.신뢰 < 45,
    watchedBad = (s) => coldTo(s) || likes(s, '나서기') < 0,
    bestCare = (s) => (watchedBad(s) ? 'away' : likes(s, '규칙') > 0 ? 'lips' : 'nod')
  const careWent = (s, care) => (care === bestCare(s) ? 'hit' : watchedBad(s) || care === 'away' ? 'miss' : 'so')
  // 벌써 아는 것만 한 줄. 답은 말하지 않는다.
  const careClue = (s) =>
    coldTo(s)
      ? tell(s, '요즘 {아이}은/는 나랑 눈이 마주치면 고개를 돌린다.')
      : tell(s, learnedLines[clueMark(s)]?.[s.known[clueMark(s)] > 0 ? 1 : 0])
  const clueMark = (s) => (s.known.나서기 < 0 || !s.known.규칙 ? (s.known.나서기 ? '나서기' : '') : '규칙')
  // 자동으로 볼 때 고를 것. 아는 집만 맞게 고른다.
  const careAuto = (s) => (coldTo(s) || s.known.나서기 < 0 || (s.known.나서기 && s.known.규칙) ? bestCare(s) : 'nod')
  // [그 자리에서 있었던 일, 집에 오는 길에 한 말]
  const careBook = {
    nod: {
      hit: ['눈이 마주쳤다. 내가 고개를 끄덕이자 {아이}이/가 숨을 한 번 크게 쉬고 다시 시작했다.', '“아까 {나} 봤어. 그래서 다음 말 생각났어.”'],
      so: ['눈이 마주치자 {아이}도 고개를 끄덕였다. 그런데 다음 말은 바로 안 나왔다. 종이를 한참 찾아보고 나서야 다시 시작했다.', '“{나}이/가 끄덕이는 건 봤는데, 다음 말이 뭔지 생각이 안 났어.”'],
      miss: ['눈이 마주치자 {아이}이/가 얼른 고개를 숙였다. 귀가 빨개졌고, 한참 뒤에야 작은 목소리로 다시 시작했다.', '“아까 나 쳐다보지 말지. 그래서 더 떨렸단 말이야.”'],
    },
    lips: {
      hit: ['내 입 모양을 보더니 {아이} 얼굴이 환해졌다. 그다음부터는 외운 대로 끝까지 말했다.', '“{나} 입만 보고 알았어. 첫마디가 생각나니까 뒤는 다 나오더라.”'],
      so: ['{아이}이/가 내 입을 보고 눈만 깜빡였다. 못 알아본 모양이다. 그냥 생각나는 말로 이어서 했다.', '“아까 뭐라고 한 거야? 하나도 모르겠던데.”'],
      miss: ['내가 입을 크게 움직이니까 앞에 앉은 애가 뒤를 돌아봤다. {아이} 얼굴이 빨개졌고, 한참 뒤에야 다시 시작했다.', '“다음에는 입으로 알려 주지 마. 애들이 다 봤잖아.”'],
    },
    away: {
      hit: ['나는 창밖을 보는 척했다. 조금 있으니 {아이} 목소리가 다시 들렸다. 아까보다 또박또박했다.', '“{나}이/가 딴 데 보고 있어서 덜 떨렸어.”'],
      miss: ['나는 창밖을 보는 척했다. {아이}이/가 뒤쪽을 몇 번이나 두리번거렸다. 나를 찾은 것 같다. 한참 만에 혼자 다시 시작했다.', '“아까 왜 딴 데 봤어? 나 계속 {나} 찾았는데.”'],
    },
  }
  // hand 는 무대에 닿은 만큼(playStage), fx 는 그 밖에 움직이는 것
  function careTold(s, care) {
    const went = careWent(s, care),
      [now, later] = careBook[care][went]
    return { went, hand: went === 'hit' ? 1 : 0, now: tell(s, now), later: tell(s, '집에 오는 길에 {아이}이/가 말했다. ' + later), fx: went === 'miss' ? '스트레스+2' : '' }
  }
  // 등수표 밑에 적는 {이웃}과의 전적. 다른 학교에 다니거나 이사를 갔거나, 마지막 무대에서 {이웃}이 벌써 세어 줬으면 적지 않는다.
  function duelLine(s, rec) {
    if (!rec.rival?.here || s.flags.moved != null || typeof eventPlays === 'undefined' || (year(s) === 8 && metBefore(s, rec.turn).length > 1)) return ''
    const [won, lost] = eventPlays.duels(s),
      all = won + lost
    if (all < 2) return ''
    const n = (v) => times[v] || v
    return tell(s, `{이웃}과/와 지금까지 ${n(all)} 번 붙어서 ${won === all ? '다 이겼다' : won ? `${n(won)} 번 이겼다` : '한 번도 못 이겼다'}.`)
  }

  // ── 초6 가을, 졸업 앨범 ──
  // 사진 세 장 가운데 하나는 아이가 마음에 들어 한다. 고른 한마디는 2월에 앨범으로 돌아오고, 중학교를 마칠 때 한 번 더 나온다.
  const shots = [
    { face: 'cheer', name: '활짝 웃은 사진', no: '이가 너무 많이 보여. 그래도 잘 나오긴 했다.' },
    { face: 'home', name: '얌전한 사진', no: '너무 얌전해서 나 아닌 것 같아.' },
    { face: 'startled', name: '놀란 사진', no: '이건 플래시 터질 때 놀란 거잖아.' },
  ]
  const shotYes = '나는 이게 제일 마음에 들어.'
  const words = [
    { key: 'pals', to: '친구들에게', text: '중학교 가도 우리 집에 놀러 와.', fx: '친구+3', then: '{아이}은/는 앨범이 나오면 애들한테 이것부터 보여 주겠다고 한다.' },
    { key: 'later', to: '10년 뒤 나에게', text: '키 많이 컸지?', fx: '의욕+3', then: '10년 뒤에 앨범을 같이 펴 보기로 {아이}과/와 약속했다.' },
    { key: 'teacher', to: '선생님께', text: '많이 떠들어서 죄송했어요.', fx: '스트레스-3', then: '수업 시간에 떠들어서 자주 혼났다고 한다. 선생님이 보시면 웃으실 것 같다.' },
  ]
  const alone = { key: 'me', to: '나에게', text: '6년 동안 수고했어.', fx: '스트레스-3', then: '{아이}이/가 한참 고민하다가 고른 말이다. 앨범이 나오면 나도 꼭 봐야겠다.' }
  const grad = {
    shots,
    wish: (s) => Math.floor(roll(s, 'grad/wish', 0) * shots.length),
    says: (s, i) => (i === grad.wish(s) ? shotYes : shots[i].no),
    // 반 아이들과 틀어진 아이는 친구들에게 쓰지 않는다.
    lines: (s) => (shunned(s) ? [alone, ...words.slice(1)] : words),
    take(s, i, n) {
      const line = grad.lines(s)[n],
        moved = joinMoved(applyEffects(s, i === grad.wish(s) ? '신뢰+3' : '신뢰+1'), applyEffects(s, line.fx)),
        body = tell(s, line.then)
      s.flags.grad = { turn: s.turn, face: shots[i].face, key: line.key }
      Object.assign(note(s, '졸업 앨범 사진 찍은 날', body, 'classroom', true), { who: 'child', face: shots[i].face })
      return { i, n, moved, body }
    },
    kept: (s) => [...words, alone].find((w) => w.key === s.flags.grad?.key) || null,
  }

  // ── 초6 2월, 중학교 교복 ──
  // 딱 맞게 사면 중1 가을에 작아지고(b-ankle), 두 치수 크게 사면 중2 봄에야 맞는다(b-fit). 한 치수는 흐르는 줄로 돌아온다.
  const sizes = [
    { name: '딱 맞게', kid: '딱 좋아! 나 이걸로 할래.', shop: '애들은 금방 커요. 가을이면 작을 수도 있어요.', fx: '의욕+5', then: '{아이}은/는 집에 와서도 교복을 안 벗었다. 할머니한테 사진까지 보내 드렸다.' },
    { name: '한 치수 크게', kid: '손등이 조금 덮이네. 이 정도는 괜찮아.', shop: '제일 많이들 이렇게 사 가세요.', fx: '의욕+2 신뢰+2', then: '소매를 한 번 접으니 딱 맞는다. {아이}도 나도 이 정도면 됐다고 했다.' },
    { name: '두 치수 크게', kid: '{나}, 나 손 없어졌어.', shop: '3년 입히려면 이 정도는 돼야죠.', fx: '의욕-2', then: '{아이}이/가 긴 소매를 펄럭거리면서 가게를 나왔다. 입학식 사진은 소매를 접고 찍기로 했다.' },
  ]
  // [고른 치수, 몇 달 뒤, 몇째 주, afterBook 의 몇째 줄]
  const sleeves = [
    [0, 2, 1, 0],
    [1, 3, 1, 1],
    [1, 13, 1, 2],
    [1, 26, 2, 3],
    [2, 2, 1, 4],
  ]
  const uniform = {
    sizes,
    take(s, i) {
      const { fx, then, name } = sizes[i],
        moved = applyEffects(s, fx),
        body = tell(s, then)
      s.flags.uniform = i
      Object.assign(note(s, '중학교 교복 맞춘 날', body, 'moments3:5', true), { who: 'child', face: ['cheer', 'home', 'startled'][i] })
      const next = [['b-ankle', 8], null, ['b-fit', 13]][i]
      if (next && !s.seen[next[0]]) s.due.push({ turn: s.turn + next[1], id: next[0], from: { title: '교복 맞추기', say: name, turn: s.turn } })
      for (const [size, months, week, row] of sleeves)
        if (size === i) (s.after ||= []).push({ id: 'uniform', i: row, at: (s.turn + months) * 4 + week, from: weekNo(s), title: '중학교 교복 맞춘 날', ago: '초6 2월' })
      return { i, moved, body }
    },
  }
  afterBook.uniform = [
    { t: '반 애들은 다 소매가 손등을 덮는데 {아이}만 교복이 몸에 딱 맞는다. 딱 맞게 사길 잘했다고 {아이}이/가 아침마다 거울을 본다.', place: 'door', who: 'child', face: 'proud', run: 'rest', emote: '♪' },
    { t: '한 치수 크게 산 교복이 {아이}한테 아직 조금 크다. 소매를 한 번 접어서 입고 다닌다. 더 크게 샀으면 어쩔 뻔했나 싶다.', place: 'door', who: 'child', face: 'home', run: 'walk' },
    { t: '한 치수 크게 산 교복이 이제 {아이}한테 딱 맞는다. 작년에 접어 입던 소매를 다 폈다. 올해는 새로 안 사도 되겠다.', place: 'door', who: 'me', face: 'home', run: 'rest', emote: '♪' },
    { t: '{아이} 교복 소매 밖으로 손목이 다 나온다. 2년 입었으니 작아질 만도 하다. 졸업이 얼마 안 남아서 새로 안 사고 소맷단만 내려 줬다.', place: 'moments3:1', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '{아이} 교복 소매에 급식 국이 또 묻었다. 두 치수나 크게 샀더니 소매가 손등을 덮어서 밥 먹을 때마다 적신다. 밤마다 소매 끝만 빨아서 넌다.', place: 'living', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
  ]

  // ── 한 학년 끝 ──
  // 3월에 문틀에 그을 키를 미리 잰다. 같은 수가 3월에 저장되므로 여기서는 복사본에서만 잰다.
  function growth(s) {
    const y = year(s),
      then = (s.heights || []).findLast((h) => h.grade <= y),
      z = structuredClone(s)
    z.turn = (y + 1) * 12
    const now = heightMark(z)
    return { then: then?.cm ?? null, now: now.cm, line: now.line }
  }
  // 올해 있었던 일. 무대 등수와 냉장고에 붙인 사진이 먼저고, 나머지는 앨범에서 채운다.
  function yearThings(s, count = 3) {
    const y = year(s),
      mine = (r) => Math.floor(r.turn / 12) === y,
      show = (s.flags.stages || []).filter(mine).at(-1),
      kept = s.keepsakes.find((k) => k.grade === y),
      rows = []
    const add = (turn, text) => turn != null && rows.length < count && !rows.some((r) => r.text === text) && rows.push({ turn, text })
    // 중학교를 졸업하는 해에는 3월부터 다닐 학교가 제일 먼저다. 원서로 붙은 학교는 붙은 달에, 추첨으로 정해진 학교는 1월에 적는다.
    if (y === 6 && s.school) {
      const won = highWon(s),
        paper = won && s.high.sent[won]
      add(won ? (paper.open ?? s.seen['p-sci-won'] ?? paper.turn) : 82, s.school + (won ? ' 합격' : ' 배정'))
    }
    if (show) add(show.turn, tell(s, show.name) + (show.rank ? ' ' + prizeOf(show) : ': ' + tell(s, show.act)))
    // 몇 달을 끈 큰일이 빠지면 그해에 무슨 일이 있었는지 모르는 목록이 된다. 그해에 터진 것 가운데 마지막 하나를 적는다.
    const trial = Object.keys(affairs)
      .map((id) => ({ id, turn: s.seen[affairs[id].open], how: s.affair?.id === id ? 'now' : s.affairs?.[id] }))
      .filter((r) => r.turn != null && mine(r) && { good: 1, bad: 1, now: 1 }[r.how])
      .sort((a, b) => b.turn - a.turn)[0]
    if (trial) add(trial.turn, tell(s, affairs[trial.id].name) + { good: ': 한고비 넘겼어요', bad: ': 막지 못했어요', now: ': 아직 안 끝났어요' }[trial.how])
    if (kept?.title && kept.title !== tell(s, show?.name || '')) add(kept.turn, kept.title)
    const rest = s.album.filter((r) => mine(r) && r.title !== kept?.title && r.title !== tell(s, show?.name || '') && !(y === 6 && s.school && r.title.includes(s.school)))
    // 앨범이 두꺼운 해에는 앞뒤에서 고르게 뽑는다.
    for (const at of [0.5, 0, 0.99, 0.25, 0.75]) add(rest[Math.floor(rest.length * at)]?.turn, rest[Math.floor(rest.length * at)]?.title)
    return rows.sort((a, b) => a.turn - b.turn).map((r) => ({ month: month(r) + '월', text: r.text }))
  }
  // few 는 자리가 좁은 휴대폰이다. 앨범 이야기가 있는 해에는 두 줄만 고른다.
  function yearEnd(s, few = false) {
    const y = year(s),
      line = grad.kept(s)
    const extra = !line
      ? ''
      : y === 3
        ? `졸업 앨범이 나왔다. {아이} 사진 밑에 ‘${line.text}’라고 적혀 있다.`
        : y === 6
          ? `책장에서 초등학교 졸업 앨범을 꺼내 봤다. {아이}이/가 ‘${line.text}’라고 쓴 걸 보더니 창피하다고 얼른 덮었다.`
          : ''
    return { grade: grades[y], next: grades[y + 1], ...growth(s), things: yearThings(s, few && extra ? 2 : 3), extra: tell(s, extra) }
  }

  return { together, stageOn, tripOn, stagesOf, nextStage, helps, autumnHelp, practiced, rankOf, fieldOf, rivalRow, rivalNews, rivalSays, board, prizeOf, reaction, talkOn, talkScene, cares, careClue, careAuto, careTold, duelLine, grad, uniform, yearEnd }
})()
