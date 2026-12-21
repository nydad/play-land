'use strict'
// 가상의 접수 화면에서 원서 순서와 상태를 읽는 연습. 실제 전형료와 결과는 대학별로 제출을 확정할 때만 기록한다.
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
function checkDesk(item) {
  const [a, b] = item.ids.map((i) => colleges[i].title)
  return [
    {
      clock: '16:36',
      heading: '어느 창부터 열까?',
      speech: '“한 군데는 저녁까지 아닌가? 화면 두 개를 띄웠더니 헷갈려.”',
      board: [
        [a, '18시 마감 · 임시 저장'],
        [b, '17시 마감 · 추가 항목 미입력'],
      ],
      choices: [
        [
          '17시 마감 원서를 먼저 열기',
          '같은 기간에도 대학별 마감 시각은 다를 수 있다. 시간이 빠듯한 원서부터 남은 항목을 확인했다.',
        ],
        [
          '목록 맨 위 원서를 먼저 결제하기',
          '둘 다 같은 날에 마감하지만 한 시간 차이가 난다. 시각과 남은 절차부터 다시 보자.',
        ],
        [
          '공통원서 한 번만 저장하고 창 닫기',
          '공통원서 저장만으로 대학별 원서가 접수되지는 않는다. 마감 시각과 상태를 같이 보자.',
        ],
      ],
    },
    {
      clock: '16:41',
      heading: '바꾼 연락처가 안 보여',
      speech: '“집 전화번호를 고쳤는데 여기에는 예전 번호야. 저장했으니까 알아서 바뀌겠지?”',
      board: [
        ['공통원서', '새 연락처로 저장됨'],
        [b, '이전 연락처 · 추가 항목 미입력'],
      ],
      choices: [
        [
          '최신 정보 가져오기와 대학별 항목 확인',
          '가져오기를 한 뒤 연락처가 맞는지 다시 읽었다. 대학별 추가 항목까지 채웠다.',
        ],
        [
          '다른 대학 원서를 고치기',
          '수정이 필요한 화면은 지금 내려고 하는 대학의 원서다. 창 위의 모집단위를 확인하자.',
        ],
        [
          '예전 번호로 결제하고 나중에 고치기',
          '제출 뒤에는 바꾸기 어려운 항목이 있다. 결제 전에 이 대학 원서에 반영됐는지 보자.',
        ],
      ],
    },
    {
      clock: '16:49',
      heading: '결제 중 화면이 멈췄다',
      speech: '“문자는 왔어. 근데 화면이 하얘. 한 번 더 누르면 두 번 나가는 거야?”',
      board: [
        [b, '결제 요청 · 결과 미확인'],
        ['학부모 단체방', '작년에도 연장했대!'],
      ],
      choices: [
        [
          '접수 내역과 공식 공지를 확인하고 즉시 문의',
          '오류 시각과 화면을 남기고 접수처에 확인했다. 이번에는 결제와 접수가 함께 완료됐다. 장애 구제와 마감 연장은 사안마다 다르다.',
        ],
        [
          '연장된다는 소식을 믿고 내일까지 기다리기',
          '어떤 해의 장애 조치가 다음에도 적용된다는 보장은 없다. 마감 전 공식 안내를 확인하자.',
        ],
        [
          '상태 확인 없이 결제 버튼을 계속 누르기',
          '중복 요청이나 미완료가 생길 수 있다. 접수 내역과 공식 문의처에서 현재 상태부터 확인하자.',
        ],
      ],
    },
    {
      clock: '17:08',
      heading: '아직 한 줄이 비었다',
      speech: '“아까 확인한 거 다 끝났지? 수험표 두 장만 출력하면 돼?”',
      board: [
        [b, '접수 완료 · 모의번호 101'],
        [a, '18시 마감 · 결제 전'],
      ],
      choices: [
        [
          '18시 마감 원서의 전형료와 접수 완료 확인',
          '두 원서의 접수 완료 표시를 확인했다. 서류 제출처와 기한은 대학별로 따로 적었다.',
        ],
        [
          '모의번호 하나로 두 곳 모두 접수했다고 표시',
          '접수 완료 표시는 한 대학에만 있다. 나머지 한 곳의 결제 상태가 다르다.',
        ],
        [
          '공통원서를 처음부터 다시 작성하기',
          '이미 입력한 내용을 지울 필요가 없다. 마감이 남은 대학의 결제 상태를 확인하자.',
        ],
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
  const round = checkDesk(item)
  const scene = {
    place: 10,
    who: 'self',
    mood: item.explain?.correct ? 'cheer' : item.step === 2 ? 'quiet' : 'focus',
  }
  show(
    scene,
    '가상 접수 연습　/　' + round.clock,
    round.speech,
    noteBox(
      '연습용 원서 두 장 · 시각은 예시예요.<br>담아 둔 원서와 전형료는 그대로입니다.',
      'paperMini',
    ),
  )
  function proceed() {
    if (item.explain.correct && item.step === 3) {
      const perfect = !item.mistakes
      s.flags.practiceTurn = s.turn
      const message = perfect
        ? '“내가 날짜 읽을게. 옆에서 학교 이름 좀 봐 줘.” 접수 번호와 서류 마감일을 나란히 적었다.'
        : '한 번 더 짚어 본 줄이 ' +
          item.mistakes +
          '개. “다행이다. 이제 어떤 표시를 봐야 하는지 알겠어.”'
      award(
        '접수 연습 완료 · 실제 제출은 별도',
        message,
        perfect ? '예민-3 스트레스-2' : '예민-2',
        scene,
      )
      return
    }
    if (item.explain.correct) {
      item.step++
      item.missed = []
    }
    item.explain = null
    render()
  }
  const offset = Math.floor(roll(s, '원서 연습' + item.step) * 3)
  write(
    header(
      (item.regular ? '정시' : '수시') + ' 접수 연습　/　' + (item.step + 1) + ' of 4',
      round.heading,
    ) +
      '<div class="deadlineBoard">' +
      round.board
        .map(([label, value]) => '<div><b>' + label + '</b><span>' + value + '</span></div>')
        .join('') +
      '</div>' +
      (item.explain
        ? noteBox(item.explain.line, item.explain.correct ? 'tip' : 'alert') +
          btn(
            item.explain.correct ? (item.step === 3 ? '연습 마치기' : '다음 확인') : '이 줄 다시 보기',
            proceed,
            'mint primary wide',
          )
        : stack(
            [0, 1, 2]
              .map((n) => {
                const i = (offset + n) % 3
                return btn(
                  round.choices[i][0],
                  () => {
                    if (checkRoll(s, item, i)) render()
                  },
                  'option',
                  item.missed.includes(i),
                )
              })
              .join(''),
          )) +
      '<p class="sub">시간제한은 없습니다. 실제 지원할 때는 대학의 최신 모집요강과 원서 접수처 공지를 확인하세요.</p>' +
      btn(s.sample === 'deadline' ? '연습 닫기' : '원서 회의로 돌아가기', () => done(), 'text wide'),
  )
}
function issueReceipts(s, regular, entries, fee) {
  const type = regular ? '정시' : '수시'
  const group = datesFor(s).year + '학년도 ' + type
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
    '<details><summary>원서 접수 내역 · 가상 번호</summary>' +
    s.submissions
      .slice()
      .reverse()
      .map((r) =>
        noteBox(
          '<b>' +
            r.group +
            ' · ' +
            (r.applications.length ? '접수 완료' : '건너뜀') +
            '</b>' +
            r.applications.map((a) => field(a.label, a.code)).join('') +
            field('전형료', r.amount + '만 원'),
        ),
      )
      .join('') +
    '<small>대학별 접수와 별도 서류 제출, 합격과 등록은 각각 다른 단계입니다.</small></details>'
  )
}
