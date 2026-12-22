'use strict'
// 원서 마지막 날 오후. 두 학교의 창을 오가며 네 번 고른다. 여기서는 순서만 맞히고 돈은 나가지 않는다.
// 접수 번호는 원서를 정말 낼 때 issueReceipts 가 한 번만 만든다.
function submissionPractice(s, regular, entries = []) {
  const one = entries[0] ?? 0
  const two =
    entries[1] ??
    colleges.find(
      (c) => c.school !== colleges[one].school && (!regular || c.group !== colleges[one].group),
    )?.id ??
    (one + 3) % colleges.length
  return { kind: 'deadline', regular, ids: [one, two], step: 0, mistakes: 0, missed: [], explain: null }
}
// 선택지의 첫 줄이 맞는 답이다. 화면에서는 순서를 섞는다.
function checkDesk(item) {
  const [a, b] = item.ids.map((i) => colleges[i].title)
  return [
    {
      clock: '16:36',
      heading: '어느 창부터 열까?',
      speech:
        '“둘 다 오늘까지인데 시간이 달라.” {아이}이/가 창 두 개를 나란히 띄웠다. 손은 두 개인데 마우스는 하나다.',
      board: [
        [a, '저녁 6시까지. 쓰다가 저장해 뒀다'],
        [b, '저녁 5시까지. 빈칸이 남았다', 'hot'],
      ],
      after: [
        [b, '맨 앞에 열었다. 저녁 5시까지', 'hot'],
        [a, '뒤로 보냈다. 저녁 6시까지'],
      ],
      choices: [
        [
          '5시까지인 {급한곳}부터 연다',
          '급한 것부터 열었다. “{나}, 방금 좀 든든했어.” 칭찬인지 놀리는 건지 모르겠지만 받아 뒀다.',
        ],
        [
          '맨 위에 있는 {남은곳}부터 돈을 낸다',
          '거기는 6시까지다. 위에 있다고 급한 건 아니다. {짝}이/가 “시간, 시간” 하고 창을 두드렸다.',
        ],
        [
          '저장했으니까 둘 다 닫는다',
          '저장은 낸 게 아니다. 학교마다 ‘내기’를 따로 눌러야 한다. 해마다 이걸로 우는 집이 있다고 한다.',
        ],
      ],
    },
    {
      clock: '16:41',
      heading: '전화번호가 옛날 거다',
      speech:
        '“어? 이거 나 중3 때 번호인데.” 여기로 합격 전화가 가면 모르는 사람이 대신 합격한다. {아이}이/가 웃다가 말았다.',
      board: [
        ['이름과 연락처', '모든 학교가 같이 보는 종이. 새 번호로 고쳤다'],
        [b, '옛날 번호 그대로. 빈칸도 하나 남았다', 'hot'],
      ],
      after: [
        ['이름과 연락처', '새 번호. 셋이 확인했다', 'ok'],
        [b, '새 번호로 바뀌었다. 빈칸도 다 찼다', 'ok'],
      ],
      choices: [
        [
          '새 번호를 불러오고 빈칸도 채운다',
          '불러오기를 누르고 번호를 소리 내어 읽었다. {아이}이/가 읽고 {짝}이/가 맞다고 했다. 번호 하나를 셋이 확인했다.',
        ],
        [
          '{남은곳} 창에 가서 고친다',
          '급한 창은 거기가 아니다. 창이 두 개면 꼭 딴 창을 고치게 된다. 맨 위에 적힌 학교 이름부터 다시 읽었다.',
        ],
        [
          '일단 돈부터 내고 나중에 고친다',
          '한번 내면 못 고치는 칸이 있다. 손가락이 먼저 갔는데 {아이}이/가 내 손목을 잡았다.',
        ],
      ],
    },
    {
      clock: '16:49',
      heading: '돈을 냈는데 화면이 멈췄다',
      speech:
        '“하얘. 화면이 하얘.” 돈이 나갔다는 문자는 왔다. {짝}이/가 “한 번 더 눌러 봐” 하면서 손을 뻗었다.',
      board: [
        [b, '돈은 나갔다. 냈는지는 모른다', 'hot'],
        ['학부모 단톡방', '“작년에는 하루 늘려 줬대요!”'],
      ],
      after: [
        [b, '접수됐다. 번호가 나왔다', 'ok'],
        ['학부모 단톡방', '“올해는 안 늘려 준대요 ㅠㅠ”'],
      ],
      choices: [
        [
          '접수 내역을 열어 보고 바로 전화한다',
          '내역에 이름이 있었다. 들어간 거였다. 전화는 열두 번 만에 됐는데 “네, 접수됐습니다” 한마디에 셋이 의자에 털썩 앉았다.',
        ],
        [
          '내일까지 늘려 준다는 말을 믿는다',
          '작년에 늘려 줬다고 올해도 늘려 주지는 않는다. 단톡방은 원서를 받아 주는 데가 아니다.',
        ],
        [
          '될 때까지 다시 누른다',
          '두 번 나갈 수도 있고 한 번도 안 들어갔을 수도 있다. 누르기 전에 내역부터 봐야 한다. {짝}의 손은 내가 깔고 앉았다.',
        ],
      ],
    },
    {
      clock: '17:08',
      heading: '아직 한 장이 남았다',
      speech: '“끝났다! 치킨 시키자.” {짝}이/가 말했다. {아이}이/가 말없이 창 하나를 가리켰다.',
      board: [
        [b, '접수됐다. 번호가 나왔다', 'ok'],
        [a, '저녁 6시까지. 돈을 아직 안 냈다', 'hot'],
      ],
      after: [
        [b, '접수됐다. 번호가 나왔다', 'ok'],
        [a, '접수됐다. 번호가 나왔다', 'ok'],
      ],
      choices: [
        [
          '{남은곳}도 돈을 내고 번호를 받는다',
          '두 번째 번호가 나왔다. {아이}이/가 번호 두 개를 나란히 찍었다. 그제야 치킨을 시켰다. 한 시간 걸린다고 했다.',
        ],
        [
          '번호가 나왔으니 둘 다 된 걸로 친다',
          '번호는 학교마다 따로 나온다. 하나는 냈고 하나는 아직이다. {짝}이/가 전화기를 도로 내려놓았다.',
        ],
        ['둘 다 처음부터 다시 쓴다', '이미 쓴 걸 지우면 시간만 간다. 남은 건 {남은곳} 한 장이다.'],
      ],
    },
  ][item.step]
}
function checkRoll(s, item, index) {
  if (
    s.queue[0] !== item ||
    item.explain ||
    index < 0 ||
    index > 2 ||
    !Number.isInteger(index) ||
    item.missed.includes(index)
  )
    return false
  if (index) {
    item.mistakes++
    item.missed.push(index)
  }
  item.explain = { correct: !index, line: checkDesk(item).choices[index][1] }
  return true
}
function deadlineView(item) {
  const K = admitKit,
    now = checkDesk(item),
    said = item.explain,
    names = { 남은곳: colleges[item.ids[0]].title, 급한곳: colleges[item.ids[1]].title }
  const T = (text) => tell(s, text, names)
  // 잘못 고를 때마다 1분씩 간다. 그래도 다섯 시는 넘지 않는다.
  const [h, m] = now.clock.split(':').map(Number),
    time = h * 60 + m + item.mistakes,
    limitAt = item.step < 3 ? 1020 : 1080
  show(
    {
      place: 'screen',
      who: 'family',
      face: said ? (said.correct ? 'giggle' : 'startled') : item.step === 2 ? 'startled' : 'focus',
      tone: said ? (said.correct ? 'smile' : 'awkward') : item.step === 2 ? 'upset' : 'listen',
    },
    T(item.step === 3 ? '{짝}' : '{이름}'),
    T(said ? said.line : now.speech),
    '',
    { still: !!said },
  )
  K.music('tense')
  const proceed = () => {
    if (said.correct && item.step === 3) {
      const n = item.mistakes
      s.flags.practiceTurn = s.turn
      const [body, fx] = !n
        ? [
            '한 번도 안 틀렸다. “우리 집 좀 하는데?” {아이}이/가 말했다. 닭다리 두 개의 주인은 묻지도 않고 정해졌다.',
            '부부+3 신뢰+2 스트레스+2',
          ]
        : n < 4
          ? [
              '중간에 {번} 번 헛손질했다. “내년에 또 하라면 나 못 해.” {짝}이/가 말했다. 내년에 또 하는 일은 없어야 한다.',
              '부부+1 스트레스+4',
            ]
          : [
              '손이 {번} 번 딴 데를 눌렀다. {아이}이/가 마우스를 가져갔다. “{나}은/는 이제 앉아만 있어.” 그 뒤로는 안 틀렸다.',
              '자율+3 스트레스+5 예민+2',
            ]
      const text = tell(s, body, { 번: K.count[n] || n })
      note(s, '원서 마지막 날 오후', text, 'screen', true)
      return complete(
        '두 장을 먼저 냈다',
        text,
        fx,
        { place: 'dinner', who: 'family', face: 'giggle', tone: 'smile' },
        null,
        false,
      )
    }
    if (said.correct) {
      item.step++
      item.missed = []
    }
    item.explain = null
    K.hear('page')
    render()
  }
  const turnBy = Math.floor(roll(s, '원서 연습' + item.step) * 3)
  const picks = [0, 1, 2].map((n) => (turnBy + n) % 3)
  write(
    header(
      (item.regular ? '정시' : '수시') + ' 마지막 날',
      T(said ? (said.correct ? '됐다' : '아니, 잠깐') : now.heading),
    ) +
      '<div class="ad-clock mid' +
      (limitAt - time < 16 ? ' late' : '') +
      '"><small>오후</small><b>' +
      K.clock(time) +
      '</b><small>' +
      (limitAt - time) +
      '분 남았다</small></div><div class="ad-sheets">' +
      (said?.correct ? now.after : now.board)
        .map(
          ([name, state, hot]) =>
            '<div class="ad-sheet ' +
            (hot || '') +
            '"><b>' +
            name +
            '</b><span>' +
            state +
            '</span></div>',
        )
        .join('') +
      '</div>',
  )
  if (said)
    return K.turn(
      K.foot(
        btn(
          said.correct ? (item.step === 3 ? '치킨을 기다린다' : '다음 창을 본다') : '다시 고른다',
          proceed,
          'gold primary wide',
        ),
      ),
    )
  K.turn(
    stack(
      picks
        .map((i) =>
          btn(
            T(now.choices[i][0]),
            () => {
              if (!checkRoll(s, item, i)) return
              K.hear(i ? 'bad' : 'good')
              render()
            },
            'option',
            item.missed.includes(i),
          ),
        )
        .join(''),
    ),
    '어떻게 할까?',
  )
}
function issueReceipts(s, regular, entries, fee) {
  const group = datesFor(s).year + '학년도 ' + (regular ? '정시' : '수시')
  const records = (s.submissions ??= [])
  if (records.some((x) => x.group === group)) return null
  const receipt = {
    group,
    turn: s.turn,
    amount: entries.length * fee,
    applications: entries.map((id, i) => ({
      id,
      label: colleges[id].title,
      code: 'K' + datesFor(s).year + (regular ? 'B' : 'A') + String(i + 1).padStart(2, '0'),
    })),
  }
  records.push(receipt)
  return receipt
}
function receiptBook(s) {
  if (!s.submissions?.length) return ''
  return (
    '<details><summary>우리가 낸 원서</summary>' +
    s.submissions
      .slice()
      .reverse()
      .map((r) =>
        noteBox(
          '<b>' +
            r.group +
            '</b>' +
            (r.applications.length
              ? r.applications.map((a) => field(a.label, a.code)).join('') +
                field('원서값', r.amount + '만 원')
              : '<br>이해에는 내지 않았어요.'),
        ),
      )
      .join('') +
    '</details>'
  )
}
