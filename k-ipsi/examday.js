'use strict'
// 시험 보는 날. 전날 밤에 한 번 고르고, 점수가 나온 날에는 식탁에서 한 과목씩 뒤집어 본다.
// 전날 밤에 고른 것은 s.eve 에, 받은 날의 셈은 s.examDay 에 적는다.
// 화면을 다시 열거나 저장했다 이어 해도 이 둘을 보고 이어 가서 같은 셈을 두 번 하지 않는다.
const { examPlanned, examStops, examGuess, eveView, marksView, autoExamDay } = (() => {
  const five = skills.slice(0, 5)
  // 한 판에 화면이 멈추는 시험. 약속이 걸리지 않은 집이라도 이쯤에서 그만 멈춘다.
  const plenty = 12
  // 뚝 떨어졌다고 할 점수
  const cliff = -10

  // ── 언제 멈추나 ──────────────────────────────────────
  const betAt = (s, turn = s.turn) =>
    s.bet && Number.isInteger(s.bet.sub) && s.bet.turn === turn ? s.bet : null
  // 새 학년 들어 처음 보는 시험인가. 중1은 2학기 중간고사가 처음이다.
  function opens(turn) {
    for (let t = turn - (turn % 12); t < turn; t++) if (examName({ turn: t })) return false
    return !!examName({ turn })
  }
  const planned = (s, turn) => !!examName({ turn }) && (opens(turn) || !!betAt(s, turn))
  const examPlanned = (s) => planned(s, s.turn)
  // 점수가 나온 날 멈출까. 멈춘 시험에는 표시를 남기고, 왜 그 점수가 나왔는지 들려줄 그날의 형편도 적어 둔다.
  function examStops(s, slip) {
    if (!slip?.rows?.length || !examName(slip)) return false
    const log = s.marksLog || [],
      at = log.findIndex((r) => r.turn === slip.turn && r.name === slip.name),
      before = at < 0 ? log.at(-1) : log[at - 1],
      worst = Math.min(...slip.rows.map((r) => r.diff ?? 0))
    let more = 0
    for (let t = slip.turn + 1; t < 120; t++) if (opens(t)) more++
    const room = log.filter((r) => r.stop && r.turn < slip.turn).length + more < plenty
    if (!planned(s, slip.turn) && !(worst <= cliff && !before?.stop && room)) return false
    // 달 끝에 보는 시험은 점수를 받기 전에 달이 넘어간다. 그사이 약속이 지워지지 않게 시험지에 같이 적어 둔다.
    const bet = betAt(s, slip.turn),
      mark = {
        stop: true,
        why: { tired: Math.round(s.피로), stress: Math.round(s.스트레스), guess: examGuess(s, slip.turn) },
        ...(bet && { bet: { sub: bet.sub, goal: bet.goal } }),
      }
    if (at >= 0) Object.assign(log[at], mark)
    Object.assign(slip, mark)
    return true
  }
  // 운을 뺀 짐작 점수 다섯 칸. 형편은 같고 그날의 운만 다른 아이 열여섯을 앉혀 보고 평균을 낸다.
  function examGuess(s, turn = s.turn) {
    const total = [0, 0, 0, 0, 0],
      many = 16,
      name = examName({ turn }) || '중간고사'
    for (let i = 1; i <= many; i++) {
      const seed = (s.seed ^ Math.imul(i, 0x9e3779b1)) | 0
      sit(s, name, { turn, seed }).forEach((n, k) => (total[k] += n))
    }
    return total.map((n) => Math.round(n / many))
  }
  // 옆에 똑같은 아이를 앉혀 시험을 보게 한다. 진짜 기록에는 아무것도 남지 않는다.
  const sit = (s, name, more) =>
    sitExam(
      { ...s, eve: null, marksLog: [], flags: { ...s.flags, examSaid: [] }, ...more },
      name,
    ).rows.map((r) => r.score)

  // ── 말 ──────────────────────────────────────────────
  // 안 쓴 말부터 고르고, 다 썼으면 가장 오래전에 한 말을 다시 쓴다. first 는 그날에만 어울리는 말이다.
  function fresh(s, box, list, x = {}) {
    const words = ((s.flags.examWords ??= {})[box] ??= [])
    const open = list
      .map((r, i) => ({ ...(typeof r === 'string' ? { t: r } : r), i }))
      .filter((r) => (!r.if || r.if(s, x)) && !(on(s, 'separate') && /[{](짝|다른부모)[}]/.test(r.t)))
    const news = open.filter((r) => !words.includes(r.i)),
      own = news.filter((r) => r.first),
      old = open.toSorted((a, b) => words.indexOf(a.i) - words.indexOf(b.i)).slice(0, 1)
    const said = pickOne(s, 'examday/' + box, [own, news, old].find((v) => v.length))
    s.flags.examWords[box] = [...words.filter((i) => i !== said.i), said.i]
    return tell(s, said.t, x)
  }
  // 중학교와 고등학교는 하는 말이 다르다.
  const level = (s) => (year(s) < 7 ? 0 : 1)
  const school = (s, box, lists, x) => fresh(s, box + level(s), lists[level(s)], x)

  const eveOpen = [
    [
      {
        first: true,
        if: (s) => s.turn === 55,
        t: '“{나}, 컴퓨터용 사인펜은 몇 개 가져가야 돼?” {아이}이/가 필통에 다섯 자루를 넣었다. 내일이 중학교 첫 시험이다.',
      },
      '“시간표 그만 봐. {나}가 시험 봐?” 냉장고에 붙은 시험 시간표를 내가 또 읽고 있었다. 1교시가 뭔지는 이제 온 식구가 안다.',
      '“공책 정리만 하면 끝이야.” 밤 열한 시다. {아이}은/는 아직 형광펜 색을 고르고 있다.',
      '“야, 거기도 범위야? 진짜?” {친구}과/와 통화하던 {아이}이/가 벌떡 일어났다. 시험은 내일이다.',
      '“나 외웠나 물어봐 줘.” {아이}이/가 책을 내 무릎에 놓았다. 첫 문제부터 나도 답이 궁금했다.',
      '“나 지금 자면 딱 여덟 시간 자는데.” {아이}이/가 시계를 봤다가 문제집을 봤다가 또 시계를 봤다.',
      '“계획표대로 했어.” 벽에 붙은 계획표에는 월요일과 화요일 칸에만 줄이 그어져 있다. 오늘은 일요일이고 시험은 내일이다.',
      '{아이}이/가 물을 마시러 부엌에 왔다. 조금 있다가 또 왔다. 식탁에 둔 문제집은 아까 그 쪽에 펴져 있다.',
      {
        if: (s) => s.marksLog.length > 1,
        t: '“나 망한 것 같아.” 아직 시험도 안 봤다. 지난번 시험 전날에도 {아이}은/는 똑같이 말했다.',
      },
      {
        if: (s) => has(s, 'academy'),
        t: '“이것만 보면 된대.” {아이}이/가 학원에서 찍어 준 문제를 들고 왔다. ‘이것만’이 스물여덟 장이다.',
      },
      '“교복 입고 자면 아침에 5분 버는데.” {아이}은/는 진심이다. 외울 것이 아직 열두 쪽 남았다.',
      '“{다른부모}은/는 중학교 때 몇 점 맞았어?” 거실 텔레비전 소리가 갑자기 작아졌다. {아이}은/는 책을 편 채로 대답을 기다린다.',
    ],
    [
      {
        first: true,
        if: (s) => s.turn === 85,
        t: '“이번 시험부터 대학에 들어가는 점수래.” 고등학교 첫 시험 전날 밤이다. {아이}이/가 샤프심을 통에 가득 채웠다.',
      },
      {
        first: true,
        if: (s) => s.turn === 109,
        t: '“학교 시험은 이제 두 번 남았어.” 좋은 소식처럼 말하는데 {아이} 얼굴은 안 그렇다. 그중 하나가 내일이다.',
      },
      {
        first: true,
        if: (s) => s.turn === 112,
        t: '“이게 마지막 내신이야.” {아이}이/가 시험 범위 종이를 폈다. 중1 때부터 이런 종이를 냉장고에 몇 장이나 붙였는지 모르겠다.',
      },
      '“한 문제에 등급이 바뀐대.” {아이}이/가 말했다. 그 말을 듣고 나니 나까지 앉아 있기가 불편하다.',
      '{아이}은/는 문제집을 풀고 나는 옆에서 드라마를 본다. 소리를 끄고 자막만 본다. 누가 우는데 왜 우는지는 모르겠다.',
      '“커피 한 잔만.” 안 된다고 했더니 {아이}이/가 편의점 봉투를 등 뒤로 숨겼다. 벌써 사 왔다.',
      '열 시에 온다던 {아이}이/가 열한 시 반에 왔다. “자리 값이 아까워서 더 하고 왔어.” 손에 떡볶이 봉지를 들고 있다.',
      '“{나}는 시험 전날에 뭐 했어?” 공부했다고 대답했다. {아이}이/가 할머니한테 물어보겠다고 한다.',
      '“수학은 배운 게 다 범위래.” {아이}이/가 시험 범위 종이를 뒤집어 봤다. 뒤에 더 있을까 봐 겁이 나는 모양이다.',
      '“배고픈 거 아니야. 긴장한 거야.” {아이}이/가 그렇게 말하면서 라면 물을 올렸다. 내일이 시험이다.',
      '{친구}한테서 전화가 왔다. 둘 다 하나도 안 했다고 한다. {아이} 책상에는 다 푼 문제집이 두 권 쌓여 있다.',
      '“내일은 깨우지 마. 내가 일어날게.” 그 말을 믿었다가 지각한 날이 두 번 있다. {아이} 휴대폰을 보니 알람이 열한 개다.',
      '밤 열두 시에 프린터가 돌아간다. “학교 홈페이지에 기출문제가 있는 걸 지금 알았어.” 벌써 서른 장이 나왔다.',
    ],
  ]
  const eveSay = {
    study: [
      { first: true, if: (s) => !!betAt(s), t: '“약속한 {과목}부터 같이 보자”' },
      { first: true, if: (s) => !!betAt(s) && level(s) > 0, t: '냉장고 쪽지를 보고 {과목} 책을 편다' },
      '“{과목} 책 가져와 봐. 같이 보자”',
      '식탁에 앉아 {과목}만 같이 본다',
      '“{과목} 틀린 것만 한 번 더 보자”',
      '{과목} 문제를 내가 소리 내어 읽어 준다',
      '“{과목}은/는 내가 물어볼게. 대답해 봐”',
      '{과목} 교과서에서 별표 친 데를 같이 본다',
    ],
    sleep: [
      '“불 끈다. 오늘은 자자”',
      '“덮어. 지금은 자는 게 이득이야”',
      '알람을 맞춰 주고 일찍 재운다',
      '책을 덮어 주고 방 불을 끈다',
      '“내일 졸면 다 소용없어. 자자”',
      '휴대폰을 거실에 두게 하고 재운다',
    ],
    fruit: [
      '방문은 안 열고 사과만 두고 온다',
      '사과 접시를 문 앞에 놓고 돌아선다',
      '“사과 여기 둘게” 하고 안 들어간다',
      '아무것도 안 묻고 사과만 갖다준다',
      '사과를 담아 문 앞에만 두고 온다',
    ],
  }
  const eveNight = {
    study: [
      [
        { first: true, if: (s) => s.피로 > 70, t: '{과목} 책을 펴자마자 {아이} 눈이 반쯤 감겼다. 세수를 시키고 한 장을 더 봤다. 한 장 더 본 게 잘한 일인지는 모르겠다.' },
        '내가 {과목}을/를 설명하면 {아이}이/가 “그게 아니고” 하면서 고쳐 줬다. 나중에는 {아이}이/가 선생님이고 내가 학생이었다.',
        '틀렸던 문제 일곱 개를 다시 풀었다. 다섯 개는 맞혔다. 나머지 두 개는 내일 안 나올 거라고 {아이}이/가 정했다.',
        '“{나}, 이거 모르지?” 모른다고 했더니 신이 나서 설명했다. {과목} 한 단원을 그렇게 다 했다.',
        '{과목}만 열두 시까지 보기로 했다. 열두 시 반에 {아이}이/가 책을 덮었다. “내일 {과목}만 봤으면 좋겠다.”',
        '내가 문제를 읽고 {아이}이/가 답했다. 한 번은 내가 답까지 읽어 버렸다. 그 문제는 절대 안 틀릴 거라고 한다.',
        '{과목} 교과서 귀퉁이에 졸라맨이 칼싸움을 하고 있다. 그 옆 네모 칸이 시험에 나온다고 해서 졸라맨까지 같이 외웠다.',
        '“여기 선생님이 별 두 개 치라고 했어.” {과목}은/는 별 친 데만 같이 외웠다. {아이}은/는 이를 닦으면서도 중얼거렸다.',
        '{아이}이/가 풀고 내가 채점했다. {과목} 문제집에 동그라미가 더 많아지니까 둘 다 목소리가 커졌다. {짝}이/가 문을 닫고 갔다.',
      ],
      [
        { first: true, if: (s) => s.피로 > 70, t: '{과목} 문제를 읽다가 {아이}이/가 같은 줄을 두 번 읽었다. 그래도 한 단원은 끝냈다. 새벽에 보니 책상 앞에서 옷도 안 갈아입고 있었다.' },
        '고등학교 {과목}은/는 문제부터 못 읽겠다. 그래서 휴대폰으로 시간을 재 줬다. 다 풀 때마다 “통과” 하고 말해 줬다.',
        '{아이}이/가 {과목} 개념을 말하고 나는 책을 보며 맞는지 봤다. 틀렸다고 했는데 알고 보니 내가 다른 쪽을 보고 있었다.',
        '“{나}는 그냥 앉아만 있어.” 정말 앉아만 있었다. {과목} 한 단원이 끝나자 {아이}이/가 “도움 됐어” 했다.',
        '{과목} 기출문제를 뽑아 줬다. 프린터 소리에 {짝}이/가 깼다. 깬 김에 {짝}이/가 채점을 하고 나는 라면을 끓였다.',
        '{과목} 오답 공책을 보니 같은 문제를 네 번 틀렸다. {아이}이/가 그 문제만 안 보고 풀 때까지 풀었다. 열한 번 걸렸다.',
        '{과목}에서 외울 것이 백 개 남았다. 오십 개씩 나눠 서로 물어봤다. {아이}은/는 마흔여섯 개, 나는 열한 개를 맞혔다.',
        '{과목} 책 한 쪽을 둘이 한 시간 동안 봤다. 새벽 한 시에 {아이}이/가 “아!” 했다. 나는 아직도 모른다.',
        '{과목} 책의 별표 친 데만 다시 봤다. 별표가 너무 많아서 별 세 개짜리만 봤다. 그래도 한 시가 넘었다.',
      ],
    ],
    sleep: [
      [
        '“아직 두 쪽 남았는데.” 두 쪽은 아침에 보기로 하고 불을 껐다. {아이}은/는 양말도 안 벗고 잠들었다.',
        '불을 껐는데 이불 속이 환하다. 휴대폰인 줄 알았더니 손전등이랑 단어장이다. 둘 다 거실에 갖다 놓았다.',
        '“안 졸려.” 그러던 {아이}이/가 열한 시 전에 잠들었다. 머리맡에 연필을 깎아 놓고 나왔다.',
        '{아이}이/가 누워서 물었다. “내일 배 아프면 어떡해?” 보건실에 가면 된다고 했다. 그 말을 듣고서야 눈을 감았다.',
        '거실 텔레비전을 끄고 다 같이 일찍 누웠다. 집에서 냉장고 소리만 난다. {아이} 방이 우리 방보다 먼저 조용해졌다.',
        '“나 자도 돼?” 그 말을 기다렸던 모양이다. {아이}은/는 바로 누웠고 펴 놓은 문제집은 내가 덮었다.',
        '일찍 재우고 나니 내가 할 일이 없다. 사인펜 뚜껑이 다 닫혔는지 보고, 필통을 닫았다가 열어서 또 봤다.',
        '“더 오래 한 애가 이기는 거 아니야?” 안 조는 애가 이긴다고 했다. {아이}은/는 그 말이 마음에 들었는지 금방 잤다.',
      ],
      [
        '“지금 자면 불안한데.” 그래도 열한 시에 불을 껐다. {아이}이/가 열두 시 전에 자는 건 오랜만이다.',
        '“반 애들은 이제 시작한대.” 단톡방에 스터디카페 사진이 올라왔다고 한다. 휴대폰을 거실에 두고 자기로 했다.',
        '{아이}을/를 재우고 가방을 들어 보니 쌀 한 포대만 하다. 내일 안 보는 책을 빼고 쪽지를 썼다. ‘버린 거 아님. 책상 위에 있음.’',
        '“다섯 시에 깨워 줘.” 알았다고 하고 여섯 시에 깨웠다. “다섯 시라며!” 화는 냈는데 얼굴은 훨씬 나았다.',
        '우유를 데워 줬다. “내가 애기야?” 하면서 다 마셨다. 컵을 씻고 오니 방 불이 꺼져 있었다.',
        '불을 끄고 나오는데 {아이}이/가 말했다. “문 조금만 열어 놔.” 초등학교 때 하던 말이라 손가락 두 개만큼 열어 두었다.',
        '“자는 것도 실력이래.” {아이}은/는 누운 지 5분 만에 잤다. 나는 그 실력이 없어서 두 시까지 못 잤다.',
        '책을 덮는 데 한참 걸렸다. “딱 한 장만”을 두 번 들어주고 불을 껐다. 아침에 깨우기 전에 {아이}이/가 먼저 일어났다.',
      ],
    ],
    fruit: [
      [
        '사과를 문 앞에 두고 두 번 두드렸다. 한참 뒤에 문이 열리고 접시만 들어갔다. 문틈으로 고맙다는 말이 들렸다.',
        '빈 접시가 부엌에 돌아와 있다. 포크까지 씻어 놓았다. {아이}이/가 설거지를 하다니 내일 시험이 정말 떨리는 모양이다.',
        '사과를 놓고 돌아서는데 방에서 노래가 들렸다. 외울 것을 노래로 만든 모양이다. 2절은 가사가 좀 이상했다.',
        '접시 밑에 쪽지를 넣었다. ‘천천히 해.’ 답장이 왔다. ‘천천히 하면 안 됨. 내일임.’',
        '들여다보고 싶은 걸 참고 거실에 앉아 귀만 세웠다. 책장 넘기는 소리가 난다. 생각해 보니 만화책도 책장은 넘어간다.',
        '“{나}, 사과 더 있어?” 문이 먼저 열렸다. 거실에서 반씩 나눠 먹었다. 시험 얘기는 둘 다 안 했다.',
        '사과를 두고 오다가 {짝}과/와 부딪쳤다. {짝}도 사과를 들고 오는 길이었다. {아이}은/는 그날 두 접시를 다 먹었다.',
        '접시를 놓았을 뿐인데 안에서 “응, 하고 있어” 소리가 났다. 아무것도 안 물어봤다. 웃음을 참고 거실로 왔다.',
      ],
      [
        '새벽에 보니 빈 접시가 문밖에 나와 있다. 위에 쪽지가 붙어 있다. ‘맛있었음. 이제 {나}도 자.’',
        '발소리도 안 내고 사과만 두고 왔다. 바로 문자가 왔다. ‘나 들었어. 발소리.’ 이 집에서 내가 가장 조용한 줄 알았다.',
        '사과 옆에 젓가락을 놓아 뒀다. {아이}은/는 책이 젖는다고 과일을 손으로 안 집는다. 이런 건 최 실장도 모른다.',
        '문 앞에 접시를 놓고 잠깐 서 있었다. 연필 소리가 멈추더니 안에서 {아이}이/가 말했다. “나 괜찮아. 들어가서 자.”',
        '두 시에 부엌에 나가니 {아이}이/가 냉장고 앞에 서서 사과를 먹고 있다. 나도 옆에 서서 먹었다. 둘 다 시험 얘기는 안 했다.',
        '방문에 종이가 붙어 있다. ‘공부 중. 과일은 환영.’ 사과만 들여보내고 나는 돌아왔다.',
        '빈 접시를 들고 나온 {아이}이/가 “나 이번엔 좀 될 것 같아” 했다. 못 들은 척 그릇을 씻었다. 자꾸 웃음이 나서 등을 돌리고 있었다.',
        '묻고 싶은 게 열 개쯤 있었는데 사과만 놓고 왔다. {아이}이/가 늘 잠그던 방문을 그날은 안 잠갔다.',
      ],
    ],
  }

  const tableOpen = [
    [
      {
        first: true,
        if: (s, x) => x.debut && x.본과목,
        t: '{본과목}은/는 벌써 봤다. 남은 네 장을 {아이}이/가 식탁에 엎어 놓았다. “하나씩 봐. 한꺼번에 보면 안 돼.”',
      },
      {
        first: true,
        if: (s, x) => x.debut && !x.본과목,
        t: '태어나서 처음 받은 점수다. {아이}이/가 시험지 다섯 장을 식탁에 엎어 놓고 그 위에 팔을 올렸다. “하나씩 볼 거야.”',
      },
      '“한꺼번에 보지 마.” {아이}이/가 시험지 다섯 장을 식탁에 엎어 놓았다. 밥그릇은 옆으로 밀어 뒀다.',
      '{아이}이/가 시험지를 엎어 놓고 순서를 두 번 바꿨다. 무슨 순서인지는 말해 주지 않는다.',
      '“{나}가 뒤집어. 난 못 보겠어.” 그러면서 {아이}은/는 의자를 식탁 쪽으로 바짝 당겼다.',
      '시험지가 가방 맨 밑에서 나왔다. 체육복과 가정통신문을 걷어 내고 나온 다섯 장을 일단 엎어 놓았다.',
      '“밥 먹고 보면 안 돼?” 국이 식는 동안 둘 다 엎어 놓은 시험지만 봤다. 먼저 보고 먹기로 했다.',
      '셋이 식탁에 앉았다. 가운데에 시험지 다섯 장이 엎어져 있다. {짝}도 나도 먼저 손을 못 댄다.',
      '“화 안 내기로 하고 보는 거야.” {아이}이/가 새끼손가락을 내밀었다. 손가락을 걸고 나서 첫 장을 잡았다.',
      '{아이}이/가 시험지 한 장을 손으로 꾹 누르고 있다. “이건 맨 나중에.” 나머지 네 장부터 보기로 했다.',
    ],
    [
      {
        first: true,
        if: (s, x) => x.turn === 85,
        t: '고등학교에 와서 받은 첫 점수다. {아이}이/가 시험지 다섯 장을 엎어 놓고 말했다. “놀라지 마. 다들 떨어졌대.”',
      },
      {
        first: true,
        if: (s, x) => x.turn === 112,
        t: '마지막 내신 점수가 나왔다. 식탁에 시험지 다섯 장이 엎어져 있다. {아이}이/가 물을 떠 와서 앉았다.',
      },
      '“나는 벌써 봤어. {나} 얼굴 볼 거야.” {아이}이/가 시험지 다섯 장을 엎어 놓고 맞은편에 앉았다.',
      '{아이}이/가 시험지를 식탁에 놓고 냉장고 문을 열었다. 꺼내는 것도 없이 서 있다. “먼저 보고 있어.”',
      '“등급은 아직 몰라. 점수만 나왔어.” 시험지 다섯 장이 식탁에 엎어진 채로 놓였다.',
      '밤 열 시에 온 {아이}이/가 가방도 안 벗고 시험지부터 꺼냈다. “빨리 보고 잘래.”',
      '시험지 다섯 장을 엎어 놓고 {아이}이/가 씻으러 들어갔다. 보지 말라는 말은 없었다. 그래도 나올 때까지 기다렸다.',
      '“누가 뒤집을래?” 가위바위보를 했다. {아이}이/가 졌다. 진 사람이 뒤집기로 했다.',
      '“좋은 것부터 볼래, 나쁜 것부터 볼래?” 섞어서 보자고 했다. {아이}이/가 시험지 다섯 장을 카드처럼 섞었다.',
      '배달 온 국밥 옆에 시험지 다섯 장이 엎어져 있다. “국물 튀기 전에 보자.” {아이}이/가 첫 장을 잡았다.',
    ],
  ]
  // 한 장을 뒤집을 때마다 나오는 아이의 한마디
  const flipSaid = {
    up2: [
      '“이거 내 거 맞아?” {아이}이/가 이름 칸을 다시 봤다.',
      '“{차}점 올랐어. 봤지? {차}점.”',
      '“찍은 거 아니야. 하나만 찍었어.”',
      '“사진 찍어도 돼.” 찍으라는 말이다.',
      '{아이}이/가 의자에서 일어났다가 다시 앉았다.',
      '“할머니한테 전화하자. 지금.”',
      '“선생님이 나 보고 웃었어. 이래서였구나.”',
      '“이제 {과목} 싫다는 말 취소.”',
      '“{점}점. 소리 내서 한 번만 읽어 줘.” 읽어 줬다.',
      '“옆자리 애가 내 점수를 두 번 봤어.”',
      '{아이}이/가 시험지로 부채질을 했다. 덥지도 않은데.',
    ],
    up: [
      '“이건 좀 봤어.”',
      '“아는 데서 나왔어.”',
      '“오, 이건 나도 몰랐네.”',
      '“서술형에서 벌었어.”',
      '“저번보다 한 문제 더 맞혔어.”',
      '“여기서 그만 볼까?”',
      '“거봐. 했다니까.”',
      '“이 선생님은 문제를 착하게 내.”',
      '{아이}이/가 별일 아니라는 얼굴을 했다. 귀가 빨갛다.',
      '“{차}점이면 떡볶이 {차}인분이지.”',
      '“이거 봐. 여기 별표 문제 맞혔어.”',
      '“이제 {과목}은/는 안 무서워.”',
      '“찍은 것도 하나 맞았어.”',
      '“떨어진 줄 알았는데.” {아이}이/가 시험지를 다시 봤다.',
      '“서술형을 다 채웠어. 끝까지.”',
    ],
    same: [
      '“{과목}은/는 늘 이 정도야.”',
      '“저번이랑 똑같네.”',
      '“이건 그냥 넘어가.”',
      '“예상한 점수.”',
      '“…다음.”',
      '“안 떨어졌으면 된 거지?”',
      '“나쁘진 않지?” 나쁘지 않다고 했다.',
      '{아이}이/가 고개를 끄덕이고 다음 장을 봤다.',
      '“이 점수는 이제 외웠어.”',
      '“여기서 두 개만 더 맞히면 되는데.”',
      '“아는 건 다 맞혔어. 모르는 건 다 틀렸고.”',
      '“이건 박수 반만 쳐.” 반만 쳤다.',
      '“공부도 지난번만큼 했어.”',
      '“이거 잘 본 거야, 못 본 거야?” 나한테 되묻는다.',
      '{아이}이/가 어깨를 으쓱했다.',
      '“이건 {나}도 별로 안 궁금했지?”',
      '“한 문제 차이야. 진짜 한 문제.”',
      '“여기까진 괜찮아.”',
      '“선생님도 그대로네, 하셨어.”',
      '“조금 올랐나? 그대로인가?” 지난번 시험지를 찾아왔다.',
      '“이건 원래 내 점수야.”',
    ],
    down: [
      '“이건 좀 어려웠어.”',
      '“다들 못 봤대.”',
      '“한 문제 고쳤는데 고친 게 틀렸어.”',
      '“그거 말고 다음 거 보자.”',
      '“시간이 모자랐어.”',
      '“아는 걸 틀렸어. 그게 더 싫어.”',
      '“아, 이건 내가 봐도 좀.”',
      '{아이}이/가 시험지 모서리를 접었다.',
      '“서술형을 하나 비웠어.”',
      '“이건 {나}가 웃어 주면 안 돼?”',
      '“마지막 장을 급하게 풀었어.”',
      '“‘아닌 것’을 고르는 문제였는데 맞는 걸 골랐어.”',
      '“다음엔 올라.” {아이}이/가 먼저 말했다.',
      '“이거 반 평균도 떨어졌어. 진짜야.”',
      '“둘 중에 고민하다가 딴 걸 썼어.”',
    ],
    down2: [
      '{아이}이/가 시험지는 안 보고 내 얼굴을 봤다.',
      '“…말하지 마.”',
      '“알아. 나도 봤어.”',
      '{아이}이/가 물컵을 들었다. 빈 컵이었다.',
      '“이건 접어 두면 안 돼?”',
      '“나도 이럴 줄은 몰랐어.”',
      '아무도 말을 안 했다. 냉장고 소리만 났다.',
      '“…미안.” 미안할 일은 아니라고 했다.',
      '“그날 배가 아팠어.” 그날은 그런 말이 없었다.',
      '“빨리 지나가자.”',
      '{아이}이/가 시험지를 도로 엎었다. 내가 다시 뒤집었다.',
      '“화났어?” 아니라고 했다. “그럼 왜 말이 없어?”',
      '“서술형을 통째로 비웠어.”',
      '“{차}점 떨어졌네.” {아이}이/가 먼저 계산했다.',
    ],
    // 견줄 지난 점수가 없는 첫 시험
    good: [
      '“{점}점이야. {점}점!”',
      '“이거 잘한 거지? 잘한 거 맞지?”',
      '“전교 평균보다 위래.”',
      '“{과목}은/는 좀 자신 있었어.”',
    ],
    fair: [
      '“딱 가운데래.”',
      '“이 정도면 괜찮은 거야?”',
      '“옆자리 애랑 똑같아.”',
      '“{과목}은/는 다음에 더 잘할 수 있어.”',
    ],
    poor: [
      '“…초등학교 때는 이런 점수 없었는데.”',
      '“반 애들이 다 어렵대.”',
      '{아이}이/가 점수를 손가락으로 가렸다.',
      '“{과목}은/는 원래 이런 거야?”',
      '“초등학교 때 시험이 쉬웠던 거였어.”',
      '“이제 알았으니까 다음엔 돼.”',
    ],
  }
  // 마지막 한 장을 앞두고
  const lastSaid = {
    bet: [
      '약속한 {과목}이다. {아이}이/가 시험지에 손을 올리고 안 뗀다. {목표}점을 넘어야 한다.',
      '마지막은 {과목}이다. 냉장고의 노란 쪽지에 {목표}점이라고 적혀 있다.',
      '“{목표}점 넘으면 진짜지?” {과목} 한 장이 남았다.',
      '{과목} 시험지만 남았다. “나 눈 감고 있을게. {목표}점인지만 말해 줘.”',
      '남은 한 장이 약속한 {과목}이다. {아이}도 나도 {목표}점 생각만 한다.',
    ],
    down: [
      '한 장 남았다. {아이}이/가 그 위에 올린 손을 안 뗀다.',
      '“이건 내일 보면 안 돼?” 마지막 {과목} 한 장이다.',
      '{아이}이/가 마지막 장을 자기 앞으로 끌어당겼다. “이건 좀 그래.”',
      '“{과목}은/는 미리 말할게. 놀라지 마.”',
      '마지막은 {과목}이다. {아이}이/가 물컵만 만지작거린다.',
      '“하나만 안 보면 안 돼? 네 개나 봤잖아.” {과목}이/가 남았다.',
    ],
    up: [
      '“이건 {나}가 뒤집어.” 마지막은 {과목}이다. {아이}이/가 벌써 웃고 있다.',
      '{아이}이/가 마지막 장을 두 손으로 덮었다. “{과목} 몇 점일 것 같아? 맞혀 봐.”',
      '“이게 진짜야.” {아이}이/가 {과목} 시험지를 톡톡 두드렸다.',
      '마지막 한 장이다. {아이}이/가 {과목} 시험지를 천천히 끌어온다. 뜸을 들이는 걸 보니 나쁘지 않은 모양이다.',
    ],
  }

  const daySay = {
    evening: {
      good: ['“이참에 {과목}도 하나 넣을까?”', '잘된 김에 {과목} 저녁을 하나 넣는다', '“{과목}만 더 잡으면 되겠다”'],
      bad: ['{과목} 저녁을 하나 넣는다', '“{과목} 하는 날을 하루 만들자”', '저녁 시간표를 펴고 {과목}을/를 넣는다'],
    },
    hear: {
      good: ['“{과목}은/는 어떻게 올린 거야?”', '{과목} 얘기를 끝까지 듣는다', '“{과목} 비결이 뭐야?” 하고 묻는다'],
      bad: ['{과목}은/는 왜 틀렸는지 듣는다', '“{과목}은/는 어디서 막혔어?”', '혼내지 않고 {과목} 얘기를 듣는다'],
      // 약속을 못 지킨 날에는 듣고 나서 정한다
      lost: [
        '정하기 전에 {과목} 얘기부터 듣는다',
        '“{과목} 얘기부터 해 볼까?”',
        '혼내지 않고 {과목} 얘기부터 듣는다',
      ],
    },
    fridge: {
      good: ['한가운데 붙이고 치킨을 시킨다', '“붙이자. 오늘은 치킨이다”', '냉장고에 붙이고 치킨을 시킨다'],
      bad: ['냉장고에 붙이고 밥부터 먹는다', '“일단 밥 먹자” 하고 냉장고에 붙인다', '시험지는 냉장고에 붙이고 밥을 푼다'],
    },
  }
  const eveningThen = [
    '“언제부터야?” 다음 주부터라고 했다. {아이}이/가 달력을 보고 고개를 끄덕였다. 점수를 본 저녁이라 싫다는 말은 없었다.',
    '{과목} 하는 저녁이 하나 늘었다. {아이}이/가 새 시간표를 휴대폰으로 찍었다. “여기서 더 늘리면 안 돼.” 그러기로 했다.',
    '“그럼 다른 거 하나는 빼 줘.” {아이}이/가 시간표를 한참 봤다. 뺄 것을 못 찾고 그냥 하기로 했다.',
    '새 시간표를 냉장고에 붙였다. {아이}이/가 {과목} 칸에 작게 ‘왜’라고 적었다. 며칠 뒤에 보니 지워져 있었다.',
    '“나도 그 생각 했어.” {아이}이/가 먼저 말했다. 정말인지 점수 때문인지는 모르겠다. 문제집은 같이 고르기로 했다.',
    '시간표에 {과목}을/를 넣고 나니 마음이 놓였다. 공부는 {아이}이/가 할 건데 마음은 내가 먼저 놓였다.',
    '“해 볼게.” 목소리가 작아서 다시 물을 뻔했다. {과목} 하는 날에는 저녁밥을 30분 일찍 먹기로 했다.',
  ]
  const otherThen = [
    '시간표를 펴 놓고 한참 얘기했다. {과목}은/는 그대로 두고 다른 저녁을 바꿨다. {아이}도 그게 낫겠다고 한다.',
    '{과목}을/를 넣으려다 다른 저녁을 바꿨다. 시간표를 고치고 보니 {아이}이/가 오늘 저녁밥을 두 그릇 먹었다.',
  ]
  const fridgeThen = {
    good: [
      '피자 쿠폰을 떼고 {과목} 시험지를 냉장고 한가운데 붙였다. 치킨은 두 마리를 시켰다. 다리가 네 개라 아무도 안 싸웠다.',
      '냉장고에 붙였더니 {아이}이/가 문을 자꾸 여닫는다. 꺼내는 건 없다. {과목} 시험지가 잘 보이는지 보는 것 같다.',
      '할머니께 {과목} 시험지 사진을 보냈다. ‘우리 강아지 예쁘다.’ 점수가 아니라 옆에 찍힌 {아이} 얼굴 얘기였다. 둘이 치킨을 먹다 말고 웃었다.',
      '치킨 상자 옆에 시험지를 놓고 셋이 사진을 찍었다. 나중에 보니 {과목} {점}점에 양념이 묻었고 {짝}은/는 눈을 감았다.',
      '“오늘은 내가 고를래.” {아이}이/가 치킨을 반반으로 시키고 치즈볼까지 넣었다. 점수가 오르면 주문도 커진다.',
      '{과목} 시험지를 냉장고에 붙이고 치킨을 뜯었다. {아이}이/가 {친구}한테 닭다리 사진을 보냈다. 점수 얘기는 안 했다고 한다.',
      '치킨이 오기 전에 시험지부터 붙였다. 배달 온 분이 현관에서 보고 “잘했네” 하셨다. 문에서 보이는 자리에 붙인 건 나다.',
    ],
    even: [
      '냉장고에 붙이려고 보니 지난번 시험지가 아직 붙어 있다. 점수가 비슷해서 날짜를 봐야 구별이 된다. 둘 다 붙여 뒀다.',
      '“이 정도면 잘한 거야, 못한 거야?” {아이}이/가 물었다. 밥부터 먹자고 했다. 밥 먹는 동안 둘 다 그 얘기를 잊어버렸다.',
      '시험지를 붙이고 볶음밥을 했다. {아이}이/가 케첩으로 자기 밥에 {점}이라고 썼다가 숟가락으로 펴 발랐다.',
      '냉장고 문에 자석이 모자라서 시험지 다섯 장을 하나로 묶었다. 맨 위에는 {과목}이/가 왔다. {아이}이/가 고른 순서다.',
      '카레를 데우는 동안 {아이}이/가 시험지를 붙였다. 삐뚤어졌길래 바로 놓아 주려다가 그냥 뒀다.',
    ],
    bad: [
      '{과목} 시험지를 냉장고에 붙였다. {아이}이/가 그 위에 치킨 쿠폰을 겹쳐 붙였다. 점수만 딱 가려졌다.',
      '밥 먹는 동안 시험 얘기는 아무도 안 했다. 계란말이를 다 먹고 나서 {아이}이/가 먼저 말했다. “다음엔 {과목}부터 할게.”',
      '“이걸 왜 붙여?” {아이}이/가 떼려고 했다. 내 건강검진 결과를 가져다 옆에 붙였다. 둘 다 재검사를 받기로 했다.',
      '김치찌개를 데웠다. “화 안 났어?” 배고프다고 했다. 정말 배가 고팠다. 둘이 밥솥을 비웠다.',
      '냉장고를 열 때마다 {과목} {점}점이 보인다. 이틀 뒤에 {짝}이/가 물병을 베란다로 옮겨 놓았다.',
      '“할머니 오시기 전에는 떼야 돼.” 떼는 날까지 정하고 붙였다. 그러고 나서 둘이 라면에 계란을 두 개 넣었다.',
      '“나 밥 먹어도 돼?” {아이}이/가 물었다. 그런 걸 왜 묻냐고 하면서 돈가스를 큰 걸로 놓아 줬다.',
      '시험지 다섯 장을 다 붙였더니 자석이 모자랐다. {과목}은/는 바닥에 떨어져 있었다. {아이}이/가 주워서 다시 붙였다.',
    ],
  }
  // 왜 그 점수가 나왔는지. weigh 가 가장 큰 까닭을 아이가 말해 준다. x 는 heardAbout 이 모은 그날의 형편이다.
  const badWhys = [
    {
      key: 'far',
      weigh: (x, s) => (s.신뢰 < 42 ? 3 : 0),
      fx: '신뢰+4 스트레스-1',
      tip: '사이가 멀면 까닭을 잘 말해 주지 않아요.',
      face: 'sulky',
      then: [
        '“몰라.” 그 뒤로 말이 없다. 옆에 앉아 사과를 먹었더니 한마디가 더 나왔다. “공부 안 했어.”',
        '“그냥 못 봤어. 됐지?” {아이}이/가 시험지를 접었다. 더 묻지 않고 같이 앉아 있었다. 방에 들어갈 때는 문을 살살 닫았다.',
      ],
    },
    {
      key: 'tired',
      weigh: (x) => (x.tired - 52) / 9,
      fx: '피로-5 신뢰+2',
      tip: '피곤함이 55를 넘으면 시험 점수가 깎여요.',
      face: 'sleepy',
      then: [
        '“뒷장은 글자가 두 개로 보였어.” 어려워서가 아니라 졸려서 못 풀었다. 그날은 열 시에 방 불을 껐다.',
        '“마지막 장은 못 풀었어.” 시간이 모자란 줄 알았더니 앞 장에서 졸았다고 한다. 이번 주는 일찍 재우기로 했다.',
        '“다 아는 건데 눈이 감겼어.” {과목}은/는 점심 먹고 바로 봤다. 오늘 숙제는 내일로 미루고 낮잠을 재웠다.',
        '{아이}이/가 {과목} 시험지 뒷장을 폈다. 거의 비어 있다. “여기서부터는 기억이 안 나.” 공부보다 잠이 먼저였다.',
      ],
    },
    {
      key: 'stress',
      weigh: (x) => (x.stress - 52) / 10,
      fx: '스트레스-5 신뢰+2',
      tip: '스트레스가 55를 넘으면 아는 것도 틀려요.',
      face: 'uneasy',
      then: [
        '“아는 건데 손이 떨려서 딴 번호에 칠했어.” 시험지에는 맞는 답이 적혀 있다. 둘이 같이 한숨을 쉬었다가 웃었다.',
        '“앞에서 하나 막히니까 그다음이 안 보였어.” 동네를 한 바퀴 돌고 와서 그 문제를 다시 봤다. 이번에는 바로 풀었다.',
        '“틀리면 {나}가 뭐라고 할까, 그 생각부터 났어.” {과목} 얘기를 들으려다 내 얘기를 들었다. 미안하다고 했다.',
      ],
    },
    {
      key: 'none',
      weigh: (x) => (x.nights ? 0 : 1.3),
      fx: '{과목}+1 신뢰+2',
      next: 2,
      tip: '{과목} 하는 저녁이 하나도 없어요. 오늘 다시 푼 만큼 다음 시험에서 2점쯤 더 나와요.',
      face: 'home',
      then: [
        '“학교에서 한 번 들은 게 다야.” 저녁 시간표를 보니 {과목} 하는 날이 없다. 주말에 틀린 것만 같이 풀었다.',
        '“처음 보는 문제였어.” 교과서 맨 뒤에 있는 문제였다. 집에서 {과목} 책을 편 날이 없으니 그럴 만했다.',
        '“{과목}은/는 언제 하는데?” {아이}이/가 되물었다. 월요일부터 일요일까지 세어 봤는데 없었다. 틀린 문제부터 같이 다시 풀었다.',
      ],
    },
    {
      key: 'misfit',
      weigh: (x) => (x.way && x.fit < 0.97 ? 0.75 : 0),
      fx: '{과목}+1 정보+2',
      tip: '{과목} {방식}이/가 {아이}한테 잘 안 맞는 것 같아요.',
      face: 'uneasy',
      then: [
        {
          if: (s, x) => ['학원', '과외', '현강'].includes(x.방식),
          t: '“{방식}은/는 벌써 다음 단원이야. 시험은 앞 단원에서 나왔고.” 전화해서 시험 기간에는 학교 진도에 맞춰 달라고 했다.',
        },
        '“들을 때는 알겠는데 혼자 풀면 막혀.” {방식}은/는 {아이}한테 잘 안 맞는 모양이다. 틀린 문제를 식탁에서 소리 내어 풀어 보게 했다.',
      ],
    },
    {
      key: 'lazy',
      weigh: (x, s) => (50 - s.성실) / 7,
      fx: '꾸준+3 신뢰+1',
      tip: '꾸준함이 오르면 시험 점수도 올라요.',
      face: 'quiet',
      then: [
        '“전날에 다 보려고 했지.” 전날은 하루뿐이고 범위는 백 쪽이었다. 다음에는 일주일 전에 같이 계획을 짜기로 했다.',
        '문제집을 펴 보니 앞의 다섯 장만 새까맣다. “앞에는 열심히 했어.” 남은 쪽을 날짜로 나눠서 적어 줬다.',
        '“시험이 이렇게 빨리 올 줄 몰랐어.” 시험 날짜는 두 달 전에 나왔다. 방문에 달력을 하나 더 걸었다.',
      ],
    },
    {
      key: 'hard',
      weigh: (x) => (x.usual - x.avg - 2) / 3,
      fx: '스트레스-4 신뢰+2',
      tip: '이번 {과목}은/는 문제가 어려워서 다들 점수가 낮아요.',
      face: 'home',
      then: [
        '“다 같이 망했어.” {과목} 전교 평균이 {평균}점이라고 한다. 시험지를 읽어 보니 나는 1번부터 무슨 말인지 모르겠다.',
        '“1번부터 어려웠어. 원래 1번은 쉬운 건데.” 전교 평균이 {평균}점이다. {친구}은/는 문제가 너무해서 웃음이 났다고 한다.',
      ],
    },
    {
      key: 'luck',
      weigh: (x) => (x.guess - x.score - 2) / 4,
      fx: '의욕+3 신뢰+2',
      tip: '실력은 {짐작}점쯤이에요. 이번에는 운이 없었어요.',
      face: 'uneasy',
      then: [
        '“두 개 남기고 찍었는데 둘 다 틀렸어.” 시험지에 답을 고친 자국이 있다. 고치기 전 것이 맞는 답이었다.',
        '“답을 한 칸씩 밀려 써서 고치다가 뒤의 걸 못 풀었어.” 다음에는 답안지부터 쓰기로 했다.',
        '“공부한 데가 안 나왔어.” 표시해 둔 쪽을 같이 봤다. 시험은 그 바로 앞쪽과 바로 뒤쪽에서 나왔다.',
      ],
    },
    {
      key: 'plain',
      weigh: () => 0.2,
      fx: '{과목}+1 집중+2',
      tip: '',
      face: 'home',
      then: [
        '“아, 이건 아는 건데.” 셋은 계산이 틀렸고 하나는 문제를 끝까지 안 읽었다. 넷 다 그 자리에서 맞혔다.',
        '틀린 문제를 {아이}이/가 설명하고 나는 고개만 끄덕였다. 설명을 하다가 {아이}이/가 멈췄다. “아, 여기서 틀렸네.”',
        '“이거 맞은 건데 선생님이 잘못 매겼어.” 둘이 답지를 찾아봤다. 선생님이 맞았다. 그래도 그 문제는 이제 안 틀린다.',
      ],
    },
  ]
  const goodWhys = [
    {
      key: 'eve',
      weigh: (x) => (x.eve === 'study' ? 3 : 0),
      fx: '신뢰+4 의욕+2',
      tip: '전날 밤에 같이 본 과목은 4점쯤 더 나와요.',
      then: [
        '“전날 밤에 {나}랑 본 게 3번에 나왔어.” 나는 그게 뭐였는지 벌써 잊어버렸다. 그래도 아는 척했다.',
        '“{나}가 읽어 준 문제가 그대로 나왔어.” 시험 보는데 내 목소리가 들렸다고 한다. 그 말을 {짝}한테 두 번 했다.',
        '“같이 본 데서 두 개 나왔어. {나}, 다음에도 할 거지?” 다음에는 내가 범위부터 물어보기로 했다.',
      ],
    },
    {
      key: 'nights',
      weigh: (x) => (x.nights ? 1 + x.nights * 0.4 : 0),
      fx: '{과목}+1 의욕+3',
      tip: '{과목} 하는 저녁이 일주일에 {횟수} 번 있어서 올랐어요.',
      then: [
        {
          if: (s, x) => ['학원', '과외', '현강'].includes(x.방식),
          t: '“{방식}에서 푼 거랑 숫자만 달랐어.” {아이}이/가 두 문제를 나란히 놓고 보여 줬다. 이번 달 {방식}비는 안 아깝다.',
        },
        {
          if: (s, x) => ['학원', '과외', '현강'].includes(x.방식),
          t: '“가기 싫었던 날 배운 게 나왔어.” 비 오는 날 등 떠밀어 보낸 {과목} {방식} 얘기다. 그날 미안했던 마음이 조금 풀렸다.',
        },
        {
          if: (s, x) => ['혼자 공부', '인강', '스터디'].includes(x.방식),
          t: '“풀던 문제집에서 비슷한 게 나왔어.” 채점도 안 해 둔 문제집이다. 오늘 둘이 채점해 보니 거의 다 맞았다.',
        },
        '{과목}은/는 일주일에 {횟수} 번씩 했다. “지겨웠는데 지겨운 만큼 나왔어.” {아이}이/가 어깨를 으쓱했다.',
      ],
    },
    {
      key: 'sleep',
      weigh: (x) => (x.eve === 'sleep' ? 1.5 : 0),
      fx: '피로-2 신뢰+3 스스로+1',
      tip: '전날 일찍 자면 졸아서 틀리는 일이 줄어요.',
      then: [
        '“하나도 안 졸렸어. 뒷장까지 다 풀고 시간이 남았어.” 일찍 재운 날 밤에 내가 얼마나 불안했는지는 말하지 않았다.',
        '“애들 다 졸 때 나만 멀쩡했어.” 책을 덮고 잔 게 맞았다. {아이}이/가 다음 시험 전날에도 일찍 자겠다고 한다.',
      ],
    },
    {
      key: 'steady',
      weigh: (x, s) => (s.성실 - 58) / 7,
      fx: '꾸준+3 의욕+2',
      tip: '꾸준함이 높아서 점수가 잘 나왔어요.',
      then: [
        '“하루에 한 장씩 했거든.” 문제집을 넘겨 보니 날짜가 하나도 안 빠졌다. 자기 생일에도 한 장을 풀었다.',
        '“그냥 하던 대로 했어.” 하던 대로가 어려운 거라고 했더니 {아이}이/가 물었다. “{나}도 운동 하던 대로 해?”',
      ],
    },
    {
      key: 'easy',
      weigh: (x) => (x.avg - x.usual - 2) / 3,
      fx: '의욕+3 스트레스-2',
      tip: '이번 {과목}은/는 문제가 쉬워서 다들 점수가 높아요.',
      then: [
        '“이번엔 다들 잘 봤어.” 전교 평균이 {평균}점이다. 그래도 {아이}은/는 {과목} 시험지를 할머니한테 찍어 보냈다.',
        '“문제가 쉬웠어. 그래도 잘 본 건 잘 본 거지?” 그렇다고 했다. {아이}이/가 시험지를 접었다가 다시 폈다.',
      ],
    },
    {
      key: 'luck',
      weigh: (x) => (x.score - x.guess - 3) / 4,
      fx: '의욕+3 신뢰+2',
      tip: '실력은 {짐작}점쯤이에요. 이번에는 운도 좋았어요.',
      then: [
        '“찍은 게 네 개 다 맞았어.” {아이}이/가 목소리를 낮췄다. {다른부모}한테는 실력이라고 하기로 했다.',
        '“아침에 버스에서 본 쪽이 나왔어.” 그날 길이 막혀서 내가 화를 냈다. 막힌 길이 이제 와서 고맙다.',
      ],
    },
    {
      key: 'plain',
      weigh: () => 0.2,
      fx: '스스로+3 의욕+2',
      tip: '',
      then: [
        '“그냥 공부했지.” 더 물으니 {친구}한테 설명해 주다가 외워졌다고 한다. {친구}이/가 몇 점인지는 안 물어봤다.',
        '“비결 같은 거 없어.” 그러면서 {아이}이/가 오답 공책을 꺼내 왔다. 보여 달라고 한 적은 없다.',
      ],
    },
  ]

  const betSaid = {
    won: [
      '“봤지? 넘는다고 했지?” {아이}이/가 냉장고에서 노란 쪽지를 떼어 왔다.',
      '약속한 {목표}점을 넘었다. {아이}이/가 주먹을 꼭 쥐었다.',
      '“나 진짜 했다.” {아이}이/가 쪽지의 {목표}점과 시험지의 {점}점을 번갈아 봤다.',
      '{목표}점을 넘겼다. “이제 {나} 차례야.” 이번에는 내가 약속을 지켜야 한다.',
      '“{목표}점 넘었으니까 이 쪽지는 내 거.” {아이}이/가 쪽지를 지갑에 넣었다.',
    ],
    lost: [
      '쪽지에는 {목표}점, 시험지에는 {점}점이다. {아이}이/가 먼저 말했다. “{모자란}점 모자라네.”',
      '약속한 {목표}점에서 {모자란}점이 모자랐다. {아이}은/는 노란 쪽지만 본다.',
      '“조금만 더 하면 됐는데.” {모자란}점이 모자랐다. 봐 달라는 말은 아직 안 했다.',
      '{목표}점은 못 넘었다. {모자란}점이 모자라다. {아이}이/가 내 입이 열리기를 기다린다.',
    ],
    forgave: [
      '“진짜? 진짜 이번만이야?” {아이}이/가 쪽지를 얼른 떼어 주머니에 넣었다. 그날 설거지는 {아이}이/가 했다. 접시를 하나 깨고는 그것도 이번만 봐 달라고 했다.',
      '두 번째로 봐줬다. “고마워.” {아이}이/가 작게 말했다. 나도 {아이}도 몇 번째인지 세고 있다.',
    ],
    spoiled: [
      '“거봐. 어차피 봐줄 줄 알았어.” {아이}이/가 시험지를 대충 접었다. 봐준 게 벌써 {번째} 번째다.',
      '“응, 봐줘.” 이제 미안한 얼굴도 안 한다. {번째} 번을 봐주는 동안 약속한 점수를 {아이}이/가 먼저 잊어버렸다.',
      '“{나}은/는 늘 봐주잖아.” 칭찬은 아니었다. {번째} 번째다. 노란 쪽지는 아무도 안 떼서 아직 붙어 있다.',
    ],
    kept: [
      '“한 번만 봐줘.” 안 된다고 했다. 말하는 나도 편하지 않았다. {아이}은/는 그날 저녁부터 {과목} 책을 폈다.',
      '“알아. 내가 하자고 한 거니까.” {아이}이/가 시간표에 {과목}을/를 적어 넣었다. 연필을 너무 세게 눌러서 종이가 찢어졌다.',
      '“다른 집은 봐준대.” 어느 집이냐고 물으니 대답이 없다. 약속대로 {과목}을/를 넣었다. 저녁 먹는 내내 반찬 얘기만 했다.',
      '{아이}이/가 쪽지를 다시 읽었다. 거기에는 내 이름도 적혀 있다. 둘이 한 약속이라 둘 다 지키기로 하고 {과목} 저녁을 늘렸다.',
    ],
  }

  // ── 전날 밤의 셈 ──────────────────────────────────────
  const eveDone = (s) => s.eve?.turn === s.turn && !!s.eve.pick
  // 까닭을 듣고 미리 받아 둔 몇 점은 전날 밤에 고른 몫과 더한다.
  const savedUp = (s) => (s.eve?.turn === s.turn ? s.eve.plus || {} : {})
  function eveSheet(s) {
    const guess = examGuess(s),
      gift = savedUp(s),
      last = s.marksLog?.at(-1),
      bet = betAt(s)
    const rows = five.map((sub, k) => ({
      sub,
      guess: Math.round(guess[k] + (gift[k] || 0)),
      before: last?.rows.find((r) => r.sub === sub)?.score ?? null,
      goal: bet?.sub === k ? bet.goal : null,
    }))
    const lows = rows.map((r) => r.guess)
    return { rows, sub: bet ? bet.sub : lows.indexOf(Math.min(...lows)), bet }
  }
  function eveChoices(s, sheet = eveSheet(s)) {
    const worn = s.피로 >= 56,
      add = s.피로 > 70 ? 3 : 4,
      sub = five[sheet.sub]
    return [
      {
        key: 'study',
        sub: sheet.sub,
        add,
        fx: '피로+6 체력-4',
        gain: { key: sub, good: true, up: true, level: 2, label: sub, text: `+${add}점` },
        hint: worn ? '지쳐 있어서 다른 과목은 떨어질 수 있어요.' : '',
      },
      {
        key: 'sleep',
        fx: '피로-8',
        hint: worn
          ? '지금 푹 자면 훨씬 덜 틀려요.'
          : s.피로 >= 44
            ? '졸다가 틀리는 게 줄어요.'
            : '별로 안 지쳐서 점수는 비슷해요.',
      },
      { key: 'fruit', fx: '신뢰+2 의욕+2', hint: '' },
    ].map((p) => ({ ...p, chips: [...(p.gain ? [p.gain] : []), ...effectChips(s, p.fx)] }))
  }
  // 푹 자면 운 나쁘게 깎일 점수를 얼마쯤 돌려받는다. 지친 아이일수록 졸아서 틀릴 것이 많아 많이 돌려받는다.
  function sleepBack(s, tired) {
    const real = sit(s, examName(s), {}),
      fair = examGuess(s),
      share = limit((tired - 38) / 40, 0.1, 0.8)
    return real.map((n, k) => Math.min(6, Math.round(Math.max(0, fair[k] - n) * share)))
  }
  const nightScenes = {
    study: { place: 'desk', who: 'me', face: 'focus', light: 'night' },
    sleep: { place: 'room', who: 'child', face: 'sleepy', light: 'night' },
    fruit: { place: 'shutDoor', who: 'meOnly', face: 'home', light: 'night' },
  }
  function takeEve(s, key, say = '') {
    if (eveDone(s) || !examName(s)) return null
    const p = eveChoices(s).find((v) => v.key === key)
    if (!p) return null
    const tired = s.피로,
      plus = { ...savedUp(s) },
      put = (k, n) => n && (plus[k] = (plus[k] || 0) + n),
      x = { 과목: five[p.sub] || '' },
      then = school(s, 'eve-' + key, eveNight[key], x),
      moved = applyEffects(s, p.fx)
    if (key === 'study') put(p.sub, p.add)
    if (key === 'sleep') sleepBack(s, tired).forEach((n, k) => put(k, n))
    s.eve = { turn: s.turn, pick: key, ...(p.sub == null ? {} : { sub: p.sub }), plus }
    // 문이 열리고 아이가 나온 밤에는 닫힌 방문을 그리지 않는다.
    const met = key === 'fruit' && /냉장고 앞|들고 나온|반씩/.test(then),
      scene = met ? { place: 'kitchenNight', who: 'me', face: 'home', light: 'night' } : nightScenes[key]
    note(s, '시험 전날 밤', then, scene.place)
    return { title: '시험 전날 밤', say, then, moved, ...scene }
  }

  // ── 점수 나온 날의 셈 ─────────────────────────────────
  const lostSlip = (s) => (s.marksLog || []).filter((r) => r.stop).at(-1)
  const promised = (s, slip) => slip.bet || betAt(s, slip.turn)
  // 다시 함께 푼 몫은 소수로 쌓인다. 시험지에 소수점은 없다.
  function plainMarks(slip) {
    for (const r of slip.rows) {
      r.score = Math.round(r.score)
      if (r.diff != null) r.diff = Math.round(r.diff)
    }
    return slip
  }
  // 받은 날 하나의 기록. 시험마다 새로 만든다.
  const dayOf = (s, slip) =>
    s.examDay?.turn === slip.turn ? s.examDay : (s.examDay = { turn: slip.turn, pick: '' })
  // 약속한 과목이나 가장 많이 떨어진 과목이 맨 나중이다. 하나도 안 떨어졌으면 가장 많이 오른 과목을 아껴 둔다.
  function orderOf(slip, bet, seen = []) {
    const rows = slip.rows.map((r, k) => ({ k, d: r.diff ?? r.score - r.avg })),
      low = rows.reduce((a, b) => (b.d < a.d ? b : a)),
      high = rows.reduce((a, b) => (b.d > a.d ? b : a)),
      star = low.d <= -3 ? low.k : high.d >= 3 ? high.k : low.k
    const end = [star, ...(bet ? [bet.sub] : [])].filter((k, i, all) => all.lastIndexOf(k) === i)
    const rest = rows.map((r) => r.k).filter((k) => !end.includes(k) && !seen.includes(k))
    return [...seen, ...rest, ...end.filter((k) => !seen.includes(k))]
  }
  // 오늘이 어떤 날인지와, 이야기할 과목 둘(low 처진 과목, high 잘 본 과목)
  function moodOfDay(slip, bet) {
    const rows = slip.rows,
      by = (f) => rows.map((_, k) => k).sort((a, b) => f(rows[a]) - f(rows[b])),
      debut = slip.diff == null,
      gap = Math.round(slip.diff ?? slip.mean - slip.avg),
      drop = Math.min(...rows.map((r) => r.diff ?? 0)),
      won = bet && rows[bet.sub].score >= bet.goal
    const tone =
      bet && !won
        ? 'bad'
        : won || gap >= 4
          ? 'good'
          : gap <= -4 || drop <= cliff
            ? 'bad'
            : rows.some((r) => (r.diff ?? 0) >= 9) && gap >= 1
              ? 'good'
              : 'even'
    const fell = by((r) => r.diff ?? r.score - r.avg),
      weak = by((r) => r.score - r.avg)
    return {
      tone,
      won,
      debut,
      low: tone !== 'good' && !debut && rows[fell[0]].diff <= -5 ? fell[0] : weak[0],
      high: won ? bet.sub : fell.at(-1),
    }
  }
  const nightsOf = (s, k) => s.board.filter((key) => slotSubject(key) === k && !key.startsWith('hobby'))
  const count = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱']
  // 그 과목이 왜 올랐고 왜 떨어졌는지, 그날의 형편에서 가장 큰 까닭을 찾는다.
  function heardAbout(s, slip, k, good) {
    const row = slip.rows[k],
      board = nightsOf(s, k),
      type = board.length ? splitSlot(board[0])[0] : '',
      usual = (slip.turn >= 84 ? [62, 52, 58, 62, 57] : [74, 65, 69, 73, 70])[k],
      eve = s.eve?.turn === slip.turn ? s.eve : {}
    const x = {
      score: row.score,
      avg: row.avg ?? usual,
      usual,
      tired: slip.why?.tired ?? s.피로,
      stress: slip.why?.stress ?? s.스트레스,
      guess: slip.why?.guess?.[k] ?? row.score,
      nights: board.length,
      way: type,
      fit: type ? fitOf(s, type) : 1,
      eve: eve.pick === 'study' && eve.sub !== k ? '' : eve.pick,
    }
    const words = {
      과목: row.sub,
      점: row.score,
      평균: Math.round(x.avg),
      짐작: Math.round(x.guess / 5) * 5,
      방식: type ? acts[type].name : '',
      횟수: count[board.length],
    }
    const why = (good ? goodWhys : badWhys)
      .map((r) => ({ r, n: r.weigh(x, s) }))
      .reduce((a, b) => (b.n > a.n ? b : a)).r
    return { why, words }
  }
  const nextExam = (s) => {
    for (let t = s.turn; t < 120; t++) if (examName({ turn: t }) && t > (s.examDay?.turn ?? s.turn)) return t
    return null
  }
  function hear(s, slip, k, good, say = '') {
    const { why, words } = heardAbout(s, slip, k, good),
      then = fresh(s, 'why-' + (good ? 'up-' : 'down-') + why.key, why.then, words),
      moved = applyEffects(s, tell(s, why.fx, words)),
      at = why.next && nextExam(s)
    // 같이 다시 푼 과목은 다음 시험에서 몇 점 더 나온다. sitExam 은 그달의 s.eve 를 읽는다.
    if (at) s.eve = { turn: at, plus: { [k]: why.next } }
    note(s, '점수 나온 날', then, 'kitchenNight')
    return {
      title: slip.name,
      say,
      then,
      moved,
      tip: tell(s, why.tip, words),
      place: 'kitchenNight',
      who: 'me',
      face: why.face || 'proud',
    }
  }
  const fridgeFx = { good: '의욕+5 신뢰+2 현금-3', even: '의욕+2 신뢰+2', bad: '스트레스-3 신뢰+3 의욕+1' }
  function onFridge(s, slip, k, tone, say = '') {
    const row = slip.rows[k],
      then = fresh(s, 'fridge-' + tone, fridgeThen[tone], { 과목: row.sub, 점: row.score }),
      moved = applyEffects(s, fridgeFx[tone])
    note(s, '점수 나온 날', then, 'fridge')
    return {
      title: slip.name,
      say,
      then,
      moved,
      place: tone === 'good' ? 'kitchenNight' : 'dinner',
      who: on(s, 'separate') ? 'me' : 'family',
      face: { good: 'cheer', even: 'giggle', bad: 'home' }[tone],
    }
  }
  // 저녁을 바꾸고 돌아온 다음. 과목 저녁이 늘었는지 보고 말을 고른다.
  function sheetClosed(s, slip, k, was, say = '') {
    const lines = s.board
      .map((key, d) => (key === was[d] ? '' : weekdays[d] + '요일 저녁은 이제 ' + slotName(s, key) + '이에요/예요'))
      .filter(Boolean)
      .map((t) => t.replace(/([가-힣A-Za-z]+)이에요\/예요$/, (_, w) => w + particle(w, '이에요/예요')))
    const more = nightsOf(s, k).length > nightsOf({ board: was }, k).length
    const then = fresh(s, more ? 'evening' : 'other', more ? eveningThen : otherThen, { 과목: slip.rows[k].sub })
    note(s, '점수 나온 날', then, 'paper')
    return {
      title: slip.name,
      say,
      then,
      moved: [],
      board: lines.slice(0, 3),
      place: 'desk',
      who: 'me',
      face: more ? 'uneasy' : 'home',
      light: 'night',
    }
  }

  // ── 약속 갚기 ────────────────────────────────────────
  // 이번 시험 말고 그동안 봐준 횟수
  const forgiven = (s, slip) => (s.betLog || []).filter((r) => r.forgave && r.turn !== slip.turn).length
  function closeBet(s, slip, won, forgave) {
    const { sub, goal } = promised(s, slip)
    // 결과를 못 보고 지나간 약속으로 먼저 적힌 줄이 있으면 오늘 일로 바꾼다.
    s.betLog = (s.betLog || []).filter((r) => r.deed || r.turn !== slip.turn)
    s.betLog.push({ turn: slip.turn, sub, goal, score: slip.rows[sub].score, won, forgave })
    if (s.bet?.turn === slip.turn) s.bet = null
    dayOf(s, slip).paid = true
  }
  const betWords = (slip, bet) => ({
    과목: five[bet.sub],
    목표: bet.goal,
    점: slip.rows[bet.sub].score,
    모자란: bet.goal - slip.rows[bet.sub].score,
  })
  const winFx = '신뢰+5 의욕+6'
  function winBet(s, slip) {
    const bet = promised(s, slip),
      then = fresh(s, 'bet-won', betSaid.won, betWords(slip, bet)),
      moved = applyEffects(s, winFx)
    // 다음 계절의 저녁 한 칸은 아이가 정한다. 계절 화면(season.js)이 이 달 번호를 읽는다.
    s.flags.childPicks = (Math.floor(s.turn / 3) + 1) * 3
    Object.assign(note(s, '약속 지킨 날', then, 'kitchenNight', true), { who: 'child', face: 'cheer' })
    closeBet(s, slip, true, false)
    return { then, moved }
  }
  const forgiveFx = (s, slip) => (forgiven(s, slip) >= 2 ? '꾸준-4 신뢰+1' : '신뢰+2 스트레스-2')
  const keepFx = '신뢰-4 꾸준+4'
  // 통장이 비어 학원을 못 넣는 집은 집에서 혼자 하는 저녁을 넣는다.
  const keepOps = (s, k) => (s.현금 < 60 ? '+self:' : '+academy:') + k
  function loseBet(s, slip, forgave, say = '') {
    const bet = promised(s, slip),
      nth = forgiven(s, slip),
      words = { ...betWords(slip, bet), 번째: ['첫', '두', '세', '네', '다섯', '여섯'][nth] || '일곱' },
      moved = applyEffects(s, forgave ? forgiveFx(s, slip) : keepFx)
    let board = forgave ? [] : changeBoard(s, keepOps(s, bet.sub))
    if (!forgave && !board.length) board = changeBoard(s, '+self:' + bet.sub)
    const then = forgave
        ? nth < 2
          ? tell(s, betSaid.forgave[nth], words)
          : fresh(s, 'bet-spoiled', betSaid.spoiled, words)
        : fresh(s, 'bet-kept', betSaid.kept, words)
    note(s, forgave ? '약속을 봐준 날' : '약속대로 한 날', then, 'kitchenNight')
    closeBet(s, slip, false, forgave)
    return {
      title: slip.name,
      say,
      then,
      moved,
      board,
      place: 'kitchenNight',
      who: 'me',
      face: forgave ? (nth < 2 ? 'cheer' : 'giggle') : 'quiet',
    }
  }

  // ── 화면 없이 ────────────────────────────────────────
  // policy.exam(s, 'eve' | 'marks', 고를 수 있는 이름들) 이 있으면 그대로 따른다.
  // 방식이 정해진 집은 형편을 보고 그럴듯하게, 아무 방식도 없는 집은 고르게 고른다.
  function autoExamDay(s, item, policy = null) {
    const ask = (when, keys, wise) => {
      const mine = policy?.exam?.(s, when, keys)
      if (keys.includes(mine)) return mine
      const even = !policy || (typeof plainPolicy !== 'undefined' && policy.season === plainPolicy.season)
      return even || !keys.includes(wise) ? pickOne(s, 'auto/exam/' + when, keys) : wise
    }
    if (item.kind === 'eve') {
      if (eveDone(s) || !examName(s)) return
      const wise = s.피로 >= 56 ? 'sleep' : betAt(s) || ['study', 'balance'].includes(s.dir) ? 'study' : 'fruit'
      return void takeEve(s, ask('eve', ['study', 'sleep', 'fruit'], wise))
    }
    const slip = item.slip?.rows ? item.slip : lostSlip(s)
    if (!slip) return
    const day = dayOf(s, plainMarks(slip))
    if (day.pick) return
    const bet = promised(s, slip)
    if (bet && slip.rows[bet.sub].score < bet.goal) {
      day.pick = ask('marks', ['forgive', 'keep'], forgiven(s, slip) ? 'keep' : 'forgive')
      loseBet(s, slip, day.pick === 'forgive')
      return
    }
    if (bet && !day.paid) winBet(s, slip)
    const { tone, low, high } = moodOfDay(slip, bet),
      room = lessonCount(s.board) < comfort(s) && !nightsOf(s, low).length
    const keys = ['hear', 'fridge', ...(room ? ['evening'] : [])],
      wise = tone === 'bad' && room ? 'evening' : s.신뢰 < 58 ? 'fridge' : 'hear'
    day.pick = ask('marks', keys, wise)
    if (day.pick === 'hear') hear(s, slip, tone === 'good' ? high : low, tone === 'good')
    else if (day.pick === 'fridge') onFridge(s, slip, tone === 'good' ? high : low, tone)
    else {
      const was = lessonCount(s.board),
        rich = s.현금 > 200 && monthMoney(s, true).net > 0
      changeBoard(s, (rich ? '+academy:' : '+self:') + low)
      applyEffects(s, courseToll(s, lessonCount(s.board) - was))
    }
  }
  // ── 화면 ─────────────────────────────────────────────
  // 고르는 물건은 가로 24칸, 세로 20칸에 네모를 놓아 그린다. 색, 왼쪽, 위, 너비, 높이 차례다.
  const inks = {
    k: '#2b2140',
    w: '#fff6df',
    d: '#dcc9a6',
    y: '#ffce72',
    r: '#c0473a',
    p: '#f0a08c',
    g: '#4f9a7c',
    m: '#90d4b5',
    b: '#5a74b8',
    v: '#7a5fa8',
    o: '#ee9440',
    n: '#8a5a3c',
  }
  // 비스듬히 놓인 연필은 한 칸씩 밀어 그린다.
  const pencil = Array.from({ length: 11 }, (_, i) => {
    const x = 19 - i,
      y = 1 + i
    return `;k ${x - 1} ${y} 6 1;${i < 2 ? 'p' : i < 3 ? 'd' : i < 9 ? 'y' : 'w'} ${x} ${y} ${i < 9 ? 4 : 2} 1`
  }).join('')
  const things = {
    study:
      'k 0 6 23 13;w 1 7 10 11;w 12 7 10 11;d 11 7 1 11;d 3 9 6 1;y 3 11 6 2;d 3 14 5 1;' +
      'd 3 16 6 1;d 14 14 6 1;' +
      'd 14 16 4 1' +
      pencil,
    sleep:
      'k 0 5 3 14;n 0 6 2 12;k 21 11 3 8;n 22 12 2 6;k 2 11 20 6;w 3 12 18 4;k 3 8 7 5;w 4 9 5 3;' +
      'k 6 6 5 6;n 7 8 4 4;' +
      'p 8 9 3 3;k 10 9 12 8;b 11 10 10 6;m 11 10 10 1;m 13 13 2 1;m 17 13 2 1;y 18 0 3 1;' +
      'y 19 1 3 1;y 20 2 3 3;' +
      'y 19 5 3 1;y 18 6 3 1;v 12 1 4 1;v 14 2 1 1;v 13 3 1 1;v 12 4 4 1',
    // 껍질째 썬 사과 네 쪽
    fruit:
      'k 1 14 22 3;w 2 14 20 2;d 5 17 14 1;' +
      [
        [3, 7],
        [12, 7],
        [7, 3],
        [16, 4],
      ]
        .map(
          ([x, y]) =>
            `k ${x} ${y} 6 7;w ${x + 1} ${y + 1} 4 4;r ${x} ${y + 5} 6 2;` +
            `r ${x} ${y + 2} 1 4;d ${x + 2} ${y + 2} 2 1`,
        )
        .join(';'),
    evening:
      'k 2 2 20 17;r 3 3 18 3;w 3 7 18 11;k 6 0 2 4;k 16 0 2 4;d 5 9 3 2;d 10 9 3 2;d 15 9 3 2;' +
      'd 5 13 3 2;' +
      'y 9 12 5 4;r 11 12 1 4;r 9 13 5 1;d 15 13 3 2',
    hear:
      'k 1 1 22 13;w 2 2 20 11;k 5 13 6 5;w 6 12 4 4;k 6 16 2 2;v 6 7 2 2;v 11 7 2 2;v 16 7 2 2',
    fridge:
      'k 4 0 16 20;m 5 1 14 18;g 17 1 2 18;k 5 7 14 1;k 6 3 1 3;k 6 9 1 5;w 9 9 7 8;d 9 16 7 1;' +
      'r 11 11 3 1;' +
      'r 11 13 3 1;y 12 8 1 2;y 9 2 3 2;p 13 3 3 2',
    chicken:
      'o 5 3 6 6;o 11 2 7 7;n 6 7 5 2;n 12 7 5 2;y 7 4 2 1;y 13 3 2 1;w 18 1 4 2;w 20 0 2 1;' +
      'k 4 9 16 2;w 5 9 14 1;' +
      'k 5 11 14 8;w 6 11 12 7;r 7 11 2 7;r 11 11 2 7;r 15 11 2 7',
    forgive:
      'k 4 2 16 16;y 5 3 14 14;o 14 13 5 4;w 15 14 5 4;n 7 6 8 1;n 7 9 6 1;r 8 12 2 2;r 11 12 2 2;' +
      'r 8 13 5 1;r 9 14 3 1;r 10 15 1 1',
    keep:
      'k 8 0 8 7;n 9 1 6 6;o 10 1 2 5;k 4 7 16 6;n 5 8 14 4;o 5 8 14 1;r 5 13 14 1;r 3 16 18 1;' +
      'r 3 19 18 1;r 3 16 1 4;r 20 16 1 4;r 7 17 3 2;r 14 17 3 2',
  }
  function picture(name) {
    return (
      '<svg class="ed-art" viewBox="0 0 24 20" aria-hidden="true">' +
      things[name]
        .split(';')
        .map((r) => {
          const [c, x, y, w, h] = r.split(' ')
          return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${inks[c]}"/>`
        })
        .join('') +
      '</svg>'
    )
  }
  // 물건 하나가 보기 하나다. 넓은 화면에서는 셋이 나란히 놓이고, 휴대폰에서는 위아래로 놓인다.
  const thingRow = (picks, wait) =>
    `<div class="fl-picks ed-picks" style="--wait:${Math.round(wait)}ms">` +
    picks
      .map((p, i) =>
        btn(
          `<span class="ed-thing">${picture(p.art)}<i>${i + 1}</i></span>` +
            `<span class="ed-say"><b>${quoted(p.say)}</b>` +
            (p.hint ? `<small>${p.hint}</small>` : '') +
            (p.board ? `<span class="fl-tag">${icon('calendar', 16)} ${p.board}</span>` : '') +
            (p.chips?.length ? chipRow(mainChips(p.chips)) : '') +
            '</span>',
          (e) => p.go(e),
          'fl-pick ed-pick' + (p.hint || p.board || sum((p.chips || []).map((c) => c.level)) > 2 ? ' ed-wide' : ''),
        ),
      )
      .join('') +
    '</div>'
  // 누른 물건만 남기고 잠깐 보여 준 뒤에 넘어간다. 멈춤을 눌러 둔 사람도 여기서는 기다리지 않는다.
  function leave(n, ms, next) {
    flowClear()
    const row = $('under').firstElementChild,
      all = [...$('under').querySelectorAll('.ed-pick')]
    all.forEach((b, i) => {
      b.disabled = true
      b.classList.toggle('mine', i === n)
    })
    row?.classList.add('gone')
    setTimeout(() => row?.isConnected && next(), calm() ? 0 : ms * Math.min(1, pace()) * flow.warp)
  }
  const speed = () => (flow.speed > 1 ? 14 : 26)
  // 작은 휴대폰에서는 셋째 물건이 맨 아래 가족 줄에 걸린다. 걸린 만큼만 화면을 올린다.
  function seeAll(again = true) {
    fitStage()
    const last = [...document.querySelectorAll('.ed-pick')].at(-1)
    // 가족 줄은 조금 늦게 자리를 잡는다.
    if (again === true) setTimeout(() => last?.isConnected && seeAll(false), 420)
    if (!last || !matchMedia('(max-width: 810px)').matches) return
    const over = last.getBoundingClientRect().bottom + 6 - $('paper').getBoundingClientRect().top
    if (over > 0 && over < 120) window.scrollBy(0, over)
  }

  function eveView(item) {
    if (!examName(s)) return done()
    if (item.after) return resultView(item.after, () => done())
    if (eveDone(s)) return done()
    const sheet = eveSheet(s),
      words = { 과목: five[sheet.sub] },
      picks = eveChoices(s, sheet)
    // 다시 열어도 같은 말이 나온다.
    item.says ||= Object.fromEntries([
      ['open', school(s, 'eve', eveOpen)],
      ...picks.map((p) => [p.key, fresh(s, 'say-' + p.key, eveSay[p.key], words)]),
    ])
    save()
    resetView('story')
    navBar()
    setScene(s, { place: 'desk', who: 'child', face: s.피로 > 65 ? 'sleepy' : 'focus', light: 'night', tag: '시험 전날 밤', text: item.says.open })
    $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
    $('week').innerHTML = ''
    $('stamp').innerHTML =
      '<div class="ed-night"><div class="ed-clock" aria-hidden="true">' +
      '<i class="h"></i><i class="m"></i><i class="s"></i></div></div>'
    const text = revealed(quoted(item.says.open), speed()),
      part = /중간/.test(examName(s)) ? ['1~3', '1~2', '1~4', '1~3', '1~2'] : ['4~6', '3~5', '5~8', '4~6', '3~5']
    $('caption').innerHTML =
      `<div class="ed-eve"><div><div class="capHead"><span>${examName(s)} 전날 밤</span></div>` +
      `<p class="fl-text">${text.html}</p></div>` +
      '<table class="ed-range"><caption>시험 범위<span>숫자는 내 짐작이에요</span></caption><tbody><tr>' +
      sheet.rows.map((r) => `<th scope="col">${r.sub}<small>${part[five.indexOf(r.sub)]}단원</small></th>`).join('') +
      '</tr><tr>' +
      sheet.rows
        .map(
          (r, k) =>
            `<td data-k="${k}"${r.goal ? ' class="goal"' : ''}><b><span>${r.guess}</span>점쯤</b>` +
            (r.goal
              ? `<em>${ring}약속 ${r.goal}</em>`
              : `<small>${r.before == null ? '첫 시험' : '지난번 ' + r.before}</small>`) +
            '</td>',
        )
        .join('') +
      '</tr></tbody></table></div>'
    picks.forEach((p, n) => {
      p.say = item.says[p.key]
      p.art = p.key
      p.go = () => {
        const r = takeEve(s, p.key, p.say)
        if (!r) return done()
        item.after = r
        save()
        const night = $('stamp').firstElementChild
        night.classList.add(p.key)
        sfx(p.key === 'study' ? 'page' : p.key === 'sleep' ? 'pick' : 'step')
        if (p.key === 'study')
          countUp($('caption').querySelector(`[data-k="${p.sub}"]`), sheet.rows[p.sub].guess, p.add)
        leave(n, 1150, () => resultView(r, () => done()))
      }
    })
    $('under').innerHTML = thingRow(picks, Math.min(2400, text.ms * 0.7))
    write(typeof familyPanel === 'function' ? familyPanel(s) : '')
    hintPicks(picks)
    requestAnimationFrame(() => seeAll())
    tune('night')
    flowSync()
    ticking(9)
  }
  // 약속한 점수에 연필로 친 동그라미
  const ring =
    '<svg viewBox="0 0 64 40" preserveAspectRatio="none" aria-hidden="true">' +
    '<path pathLength="1" d="M41 4C24 0 5 7 4 20s17 18 33 16 25-10 23-20S40 2 22 6"/></svg>'
  // 방 안에 시계 소리만 난다. 오래 두면 시끄러워서 몇 번만 울린다.
  function ticking(n) {
    if (n && !calm()) flowWait(1000, () => (sfx('tick'), ticking(n - 1)))
  }
  function countUp(cell, from, add) {
    cell?.classList.add('more')
    const n = cell?.querySelector('b span')
    if (n) rise(n, from, from + add, 500)
  }
  // 숫자가 차례로 올라가다 멈춘다. 화면이 바뀌면 그만둔다.
  function rise(node, from, to, ms, then) {
    const start = performance.now(),
      total = calm() ? 0 : ms * flow.warp
    const step = (now) => {
      if (!node.isConnected) return
      const t = total ? Math.min(1, Math.max(0, now - start) / total) : 1
      node.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 2))
      if (t < 1) requestAnimationFrame(step)
      else then?.()
    }
    step(start)
  }

  // 한 장의 표정. 지난 시험이 없으면 전교 평균과 견준다.
  const tierOf = (r) =>
    r.diff == null
      ? r.score - r.avg >= 6
        ? 'good'
        : r.score - r.avg >= -5
          ? 'fair'
          : 'poor'
      : r.diff >= 9
        ? 'up2'
        : r.diff >= 3
          ? 'up'
          : r.diff > -3
            ? 'same'
            : r.diff > -9
              ? 'down'
              : 'down2'
  const looks = {
    up2: ['cheer', 'up'],
    up: ['proud', 'up'],
    good: ['proud', 'up'],
    same: ['home', 'tick'],
    fair: ['home', 'tick'],
    down: ['uneasy', 'down'],
    poor: ['uneasy', 'down'],
    down2: ['quiet', 'down'],
  }
  const arrow = (d) => (d == null ? '' : d > 0 ? '▲' + d : d < 0 ? '▼' + -d : '그대로')
  const swayed = (d) => (d == null || !Math.round(d) ? 'same' : d > 0 ? 'up' : 'down')
  function paperSheet(r, k, i, open, fn) {
    const move =
        r.diff == null
          ? `전교 평균 ${Math.round(r.avg)}점`
          : r.diff
            ? `지난번보다 ${Math.abs(r.diff)}점 ${r.diff > 0 ? '올랐어요' : '내렸어요'}`
            : '지난번과 같아요',
      note = r.diff == null ? `평균 ${Math.round(r.avg)}` : arrow(r.diff),
      said = `${r.sub} ${r.score}점, ${move}`,
      name = open ? said : r.sub + ' 시험지 뒤집기'
    return btn(
      `<span class="ed-turn"><span class="ed-back"><b>${r.sub}</b></span>` +
        `<span class="ed-front"><b>${r.sub}</b>` +
        `<strong>${r.score}</strong><em class="${swayed(r.diff)}">${note}</em></span></span>`,
      fn,
      `ed-paper p${i}` + (open ? ' open' : ''),
      open,
    ).replace('<button', `<button data-k="${k}" data-said="${said}" aria-label="${name}"`)
  }

  function marksView(item) {
    const slip = item.slip?.rows ? item.slip : lostSlip(s)
    if (!slip) return done()
    item.slip = plainMarks(slip)
    if (item.after) return resultView(item.after, () => done())
    const day = dayOf(s, slip)
    if (day.pick) return done()
    const finish = (key, r) => {
      day.pick = key
      delete day.was
      item.after = r
      save()
      return r
    }
    if (day.was) {
      if (day.was.some((key, d) => key !== s.board[d]))
        return resultView(finish('evening', sheetClosed(s, slip, day.sub, day.was, day.said)), () => done())
      delete day.was
    }
    // 첫 시험에는 현관에서 수학 점수부터 말하는 이야기가 있다. 그 이야기를 먼저 듣고 식탁에 앉는다.
    if (!day.order) {
      const tale = s.queue.findIndex((q) => q.kind === 'story' && /^b-exam-/.test(q.id) && q.week === item.week)
      if (tale > 0) {
        s.queue.unshift(...s.queue.splice(tale, 1))
        day.seen = 1
        return render()
      }
    }
    const bet = promised(s, slip),
      open = (day.open ||= day.seen ? [1] : []),
      order = (day.order ||= orderOf(slip, bet, open)),
      last = order.at(-1),
      { tone, won, low, high, debut } = moodOfDay(slip, bet),
      star = tone === 'good' ? high : low
    day.intro ||= school(s, 'table', tableOpen, { debut, turn: slip.turn, 본과목: open.length ? slip.rows[open[0]].sub : '' })
    save()

    resetView('story')
    navBar()
    const scene = (face) =>
      setScene(s, { place: 'kitchenNight', who: 'child', face, light: 'night', tag: '우리 집 식탁' })
    $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
    $('week').innerHTML = ''
    $('stamp').innerHTML = ''
    // 식탁은 글 칸 위쪽에 놓는다. 그림 위에 올리면 점수를 보는 아이 얼굴이 가려진다.
    $('caption').innerHTML =
      '<div class="ed-table"><div class="ed-papers">' +
      order.map((k, i) => paperSheet(slip.rows[k], k, i, open.includes(k), () => touch(k))).join('') +
      '</div></div><div class="ed-talk" role="status"></div>'
    const table = $('caption').firstElementChild,
      sheetOf = (k) => table.querySelector(`[data-k="${k}"]`)
    write(typeof familyPanel === 'function' ? familyPanel(s) : '')
    const talk = (html) => (table.nextElementSibling.innerHTML = html)
    const left = () => order.filter((k) => !open.includes(k))
    // 저절로 뒤집히기까지 남은 시간이 단추 밑에 줄어드는 줄로 보인다.
    function wait(ms, word) {
      flowClear()
      $('under').innerHTML = `<div class="ed-go">${btn(word, step, 'gold wide fl-next')}</div>`
      const button = $('under').querySelector('.fl-next')
      button.style.setProperty('--wait', ms * flow.warp + 'ms')
      button.classList.toggle('still', !flow.playing)
      flowSync()
      if (flow.playing) flowWait(ms, step)
    }
    function step() {
      const [k, more] = left()
      if (k == null) return total()
      if (more == null && !day.hush) return hush(k)
      flip(k)
    }
    // 마지막 한 장 앞에서는 한 번 멈춘다.
    function hush(k) {
      const r = slip.rows[k],
        rose = (r.diff ?? r.score - r.avg) >= 3,
        kind = bet ? 'bet' : rose ? 'up' : 'down'
      day.hush = fresh(s, 'last-' + kind, lastSaid[kind], { 과목: r.sub, 목표: bet?.goal })
      save()
      table.classList.add('hush')
      scene(rose && !bet ? 'giggle' : 'shy')
      talk(`<p class="fl-text">${quoted(day.hush)}</p>`)
      sfx('heart')
      wait(2600 * pace(), '마지막 장 뒤집기')
    }
    function touch(k) {
      if (open.includes(k)) return
      if (k !== last || left().length === 1) return day.hush || k !== last ? flip(k) : step()
      const held = sheetOf(k)
      held.classList.remove('no')
      void held.offsetWidth
      held.classList.add('no')
      sfx('tick')
      talk('<p class="fl-text"><q class="fl-q">“그건 맨 나중에.”</q></p>')
    }
    function flip(k) {
      const r = slip.rows[k],
        tier = tierOf(r),
        paper = sheetOf(k),
        [face, noise] = looks[tier]
      open.push(k)
      const said = fresh(s, 'flip-' + tier, flipSaid[tier], { 과목: r.sub, 점: r.score, 차: Math.abs(r.diff ?? 0) })
      save()
      sfx('page')
      table.classList.remove('hush')
      paper.classList.add('open', 'now')
      paper.setAttribute('aria-label', paper.dataset.said)
      paper.disabled = true
      for (const other of table.querySelectorAll('.now')) if (other !== paper) other.classList.remove('now')
      talk(`<p class="fl-text"><b class="ed-sub">${r.sub}</b></p>`)
      // 점수와 아이의 말은 숫자가 멈춘 다음에 나온다.
      const roll = 620 * Math.min(1, pace())
      rise(paper.querySelector('strong'), Math.max(0, r.score - 18), r.score, roll, () => {
        paper.classList.add('stop')
        if (open.at(-1) !== k || table.matches('.all')) return
        sfx(noise)
        scene(tier === 'down2' && r.diff <= -15 ? 'tears' : face)
        talk(`<p class="fl-text"><b class="ed-sub">${r.sub} ${r.score}점</b> ${quoted(said)}</p>`)
      })
      const rest = left().length
      wait(roll + (rest ? 600 + said.length * 28 : 1300) * pace(), rest ? '다음 장 뒤집기' : '다 봤다')
    }

    function total() {
      flowClear()
      const lost = bet && !won
      if (won && !day.won) {
        day.won = winBet(s, slip)
        if (typeof familyPanel === 'function') write(familyPanel(s))
        if (typeof panelMoved === 'function') panelMoved(day.won.moved)
      }
      day.line ||= won
        ? day.won.then
        : lost
          ? fresh(s, 'bet-lost', betSaid.lost, betWords(slip, bet))
          : slip.line
      const seal = won
        ? ['good', '약속', '지켰다']
        : lost
          ? ['bad', bet.goal - slip.rows[bet.sub].score + '점', '모자람']
          : tone === 'good'
            ? ['good', '참 잘', '했어요']
            : ['', '부모님', '확인']
      const first = !table.matches('.all')
      if (first) {
        table.classList.add('all')
        sfx('stamp')
        const cry = won || tone === 'good' ? 'success' : lost ? 'fail' : 'page'
        setTimeout(() => table.isConnected && sfx(cry), 260)
        scene(won ? 'cheer' : lost ? 'quiet' : { good: 'proud', even: 'home', bad: 'uneasy' }[tone])
        tune(tone === 'good' ? 'warm' : tone === 'bad' ? 'sad' : seasonTune(s))
      }
      day.says ||= saysFor(lost)
      save()
      const heard = day.heard,
        words = heard ? heard.then : day.line,
        text = revealed(quoted(words), speed()),
        mean = (n) => Number(n).toFixed(1).replace(/\.0$/, ''),
        gap = slip.diff == null ? null : +mean(slip.diff)
      talk(
        `<p class="ed-mean"><span>다섯 과목 평균</span><strong>${mean(slip.mean)}점</strong>` +
          (gap == null
            ? `<em class="same">전교 평균 ${mean(slip.avg)}</em>`
            : `<em class="${swayed(gap)}">${slip.than || '지난 시험보다'} ${arrow(gap)}</em>`) +
          `<i class="ed-seal ${seal[0]}"${first ? '' : ' style="animation:none"'}>${seal[1]}<br>${seal[2]}</i>` +
          `</p><p class="fl-text">${text.html}</p>` +
          (heard
            ? `<div class="ed-learnt">${chipRow(movedChips(s, heard.moved))}` +
              (heard.tip ? `<p class="fl-extra learn">${icon('hand', 18)} <span>${heard.tip}</span></p>` : '') +
              '</div>'
            : won
              ? chipRow(movedChips(s, day.won.moved))
              : ''),
      )
      const picks = lost ? lostPicks(heard) : dayPicks()
      $('under').innerHTML = thingRow(picks, Math.min(2200, text.ms * 0.6 + (first ? 500 : 0)))
      hintPicks(picks)
      requestAnimationFrame(() => seeAll())
      flowSync()
    }
    function saysFor(lost) {
      const face = tone === 'good' ? 'good' : 'bad',
        about = { 과목: slip.rows[tone === 'good' ? high : low].sub }
      return {
        evening: lost ? '' : fresh(s, 'say-evening-' + face, daySay.evening[face], { 과목: slip.rows[low].sub }),
        hear: lost
          ? fresh(s, 'say-hear-lost', daySay.hear.lost, { 과목: five[bet.sub] })
          : fresh(s, 'say-hear-' + face, daySay.hear[face], about),
        fridge: lost ? '' : fresh(s, 'say-fridge-' + face, daySay.fridge[face]),
      }
    }
    const leaveWith = (n, key, make) => () => {
      const r = finish(key, make())
      table.classList.add('away')
      sfx(key === 'fridge' ? 'tick' : 'page')
      leave(n, 520, () => resultView(r, () => done()))
    }
    function dayPicks() {
      const good = tone === 'good',
        about = good ? high : low,
        why = heardAbout(s, slip, about, good)
      return [
        {
          art: 'evening',
          say: day.says.evening,
          hint: nightsOf(s, low).length
            ? `지금은 일주일에 ${count[nightsOf(s, low).length]} 번 해요.`
            : '지금은 하는 저녁이 없어요.',
          go: () => {
            Object.assign(day, { was: [...s.board], sub: low, said: day.says.evening })
            save()
            seasonSheet(low)
          },
        },
        {
          art: 'hear',
          say: day.says.hear,
          chips: effectChips(s, tell(s, why.why.fx, why.words)),
          go: leaveWith(1, 'hear', () => hear(s, slip, about, good, day.says.hear)),
        },
        {
          art: good ? 'chicken' : 'fridge',
          say: day.says.fridge,
          chips: effectChips(s, fridgeFx[tone]),
          go: leaveWith(2, 'fridge', () => onFridge(s, slip, star, tone, day.says.fridge)),
        },
      ]
    }
    // 약속을 못 지킨 날. 까닭은 고르기 전에 들어 볼 수 있고, 듣는다고 하루가 끝나지는 않는다.
    function lostPicks(heard) {
      const times = forgiven(s, slip),
        why = heard ? null : heardAbout(s, slip, bet.sub, false),
        first = heard
          ? []
          : [
              {
                art: 'hear',
                say: day.says.hear,
                chips: effectChips(s, tell(s, why.why.fx, why.words)),
                go: () => {
                  day.heard = hear(s, slip, bet.sub, false)
                  if (typeof familyPanel === 'function') write(familyPanel(s))
                  if (typeof panelMoved === 'function') panelMoved(day.heard.moved)
                  sfx('talk')
                  total()
                },
              },
            ]
      return [
        ...first,
        {
          art: 'forgive',
          say: '“이번만 봐준다”',
          hint: times ? `지금까지 ${count[times] || '여러'} 번 봐줬어요.` : '',
          chips: effectChips(s, forgiveFx(s, slip)),
          go: leaveWith(first.length, 'forgive', () => loseBet(s, slip, true, '“이번만 봐준다”')),
        },
        {
          art: 'keep',
          say: '“약속은 약속이다”',
          board: five[bet.sub] + ' 저녁 하나 더',
          chips: effectChips(s, keepFx),
          go: leaveWith(first.length + 1, 'keep', () => loseBet(s, slip, false, '“약속은 약속이다”')),
        },
      ]
    }

    tune('wait')
    if (!left().length) return total()
    scene(day.hush ? 'shy' : 'home')
    if (day.hush) table.classList.add('hush')
    const text = revealed(quoted(day.hush || day.intro), speed())
    talk(`<p class="fl-text">${text.html}</p>`)
    wait((text.ms + 1300) * Math.max(0.5, reading()), day.hush ? '마지막 장 뒤집기' : '한 장 뒤집기')
  }
  return { examPlanned, examStops, examGuess, eveView, marksView, autoExamDay }
})()
