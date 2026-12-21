'use strict'
// 교대표는 한 달의 왕복 횟수를 네 주로 나눈다. 시간과 이동비는 월 단위로 반올림한다.
function ridesFor(s, p, trips, way) {
  const schedule = p.drive === 3 ? p.shift || [0, 1, 0, 1] : Array(4).fill(p.drive)
  const inUse = trips > 0 ? trips / 4 : 0
  const cnt = [0, 1, 2].map((who) => schedule.filter((k) => k === who).length)
  const driverHours = ((way * 2 * trips) / 60) * 1.5 + trips * 0.32
  const driver = Math.ceil(driverHours),
    mine = Math.ceil((driverHours * cnt[0]) / 4),
    other = Math.ceil((driverHours * cnt[1]) / 4)
  const bus = cnt[2] * inUse
  const wait = Math.ceil((bus * 6) / 60)
  const rush = !!(trips && schedule[s.partner.busy] === 1 && s.partner.money)
  const fare = trips
    ? Math.ceil((way * trips) / 38) + Math.ceil(((year(s) >= 4 ? 5 : 12) * cnt[2]) / 4)
    : 0
  return {
    driver,
    mine,
    other: other + (rush ? 4 : 0),
    bus,
    wait,
    rush,
    fare,
    split: !!(trips && cnt[0] && cnt[1]),
    ridesWithMe: cnt[0] * inUse,
  }
}
function shiftPanel() {
  const parentsNow = parents(s),
    names = [parentsNow[0], parentsNow[1], year(s) < 4 ? '셔틀' : '셔틀·버스']
  const candidate = { ...s.plan, drive: 3, shift: [...(s.plan.shift || [0, 1, 0, 1])] }
  const draw = () => {
    const b = planPreview(s, candidate)
    const prompt = s.partner.money
      ? s.partner.busy +
        1 +
        '주차에 ' +
        parentsNow[1] +
        ' 추가 근무. 픽업을 맡으면 인수인계 4시간이 더 들어요.'
      : parentsNow[1] + ' 일정 · ' + s.partner.line
    const options = candidate.shift
      .map(
        (driver, i) =>
          '<div class="duty"><span>' +
          (i + 1) +
          '주</span>' +
          names
            .map((name, j) =>
              btn(
                name,
                () => {
                  candidate.shift[i] = j
                  draw()
                },
                driver === j ? 'icon on' : 'icon',
                j === 1 && !s.partner.hours,
              ),
            )
            .join('') +
          '</div>',
      )
      .join('')
    modal(
      '저녁 라이딩 당번표',
      noteBox(prompt, 'post') +
        options +
        noteBox(
          field('나 · ' + parentsNow[0], b.spent + ' / ' + b.personalHours + 'h') +
            field('배우자 · ' + parentsNow[1], b.shared + ' / ' + s.partner.hours + 'h') +
            field('아이 시간', b.childHours + ' / ' + b.capacity + 'h') +
            field('이동비 · 대기시간', b.rides + '만 · ' + b.transport.wait + 'h') +
            (b.blocked
              ? labelReason(b.blocked)
              : b.transport.split
                ? '둘이 한 주 이상씩 나눴습니다. 기력이 남으면 함께 쉬는 저녁이 생겨요.'
                : '다른 주도 자유롭게 바꿔 보세요.'),
          b.blocked ? 'alert' : 'tip',
        ) +
        row(
          btn(
            '셔틀로 시작',
            () => {
              candidate.shift = [2, 2, 2, 2]
              draw()
            },
            'pale',
          ) +
            btn(
              '당번표 붙이기',
              () => {
                s.plan.drive = 3
                s.plan.shift = candidate.shift
                save()
                planner(true)
              },
              'gold',
              !!b.blocked,
            ),
        ),
    )
  }
  draw()
}
const gigs = [
  {
    name: '편의점 야간 당번',
    hours: 11,
    pay: 35,
    irritation: 6,
    place: 32,
    line: '퇴근 뒤 편의점 교대를 맡았다.',
  },
  {
    name: '집에서 교정 작업',
    hours: 6,
    pay: 15,
    irritation: 3,
    place: 10,
    line: '집에 있으니까 같이 놀 수 있을 줄 알았던 아이가 조용히 방문을 닫았다.',
  },
  {
    name: '주말 행사 진행',
    hours: 17,
    pay: 53,
    irritation: 9,
    place: 23,
    line: '토요일 내내 체육관에서 안내를 마쳤다. 집에 오니 발바닥이 뜨거웠다.',
  },
]
function gigOptions(s) {
  const a = actions.find((t) => t.key === 'overtime')
  return gigs.map((g, i) => ({ ...a, hours: g.hours, label: g.name, job: i }))
}
function jobPanel() {
  const candidates = gigOptions(s)
  modal(
    '퇴근 후에 할 수 있는 일',
    noteBox(
      '중복 근무는 할 수 없어요. 부업 한 건이 부모 행동 한 칸입니다. 근무비는 지금 들어오고 피로는 월말에 함께 정산해요.',
      'post',
    ) +
      stack(
        candidates
          .map((a, i) => {
            const g = gigs[i],
              reason = actionReason(s, a)
            const msg =
              reason ||
              '예민함 +' +
                g.irritation +
                ' · ' +
                (i === 0
                  ? '야간 교대'
                  : i === 1
                    ? '아이와 같은 방에서 일한다'
                    : '토요일 저녁까지 일한다')
            return btn(
              g.name + '　+' + g.pay + '만 · ' + g.hours + 'h<small>' + msg + '</small>',
              () => takeAction(a),
              'option',
              !!reason,
            )
          })
          .join('') + btn('다른 부모 행동', actionSheet, 'pale'),
      ),
  )
}
function takeAction(a) {
  const action = parentAction(s, a)
  if (!action) return
  if (a.key === 'verify') {
    s.queue.unshift({ kind: 'notice', check: bulletinOf(s), base: action.fx })
    return render()
  }
  if (action.task) {
    s.queue.push({ kind: 'pray' })
    render()
    return
  }
  s.notes.push(action.message)
  const who =
    a.key === 'swap'
      ? 'parents'
      : ['meet', 'overtime'].includes(a.key)
        ? 'selfOnly'
        : a.key === 'advice'
          ? 'teacher'
          : 'self'
  const mood = action.fx.includes('신뢰-')
    ? year(s) >= 4
      ? 'crossed'
      : 'quiet'
    : a.key === 'study'
      ? 'focus'
      : 'kids'
  s.queue.push({
    kind: 'receipt',
    title: a.label,
    body: action.message,
    fx: action.fx,
    scene: { place: action.location, who, mood },
  })
  render()
}

// 2026 초3 방과후 이용권을 대입한 두 번의 화요일. 이 학교는 학교 안 수강료만 차감한다.
// 두 시각 × 월 4회, 한 기수 3개월. 재료비와 사설 학원 수강료 등은 이 예에 넣지 않았다.
const afternoon = [
  [
    ['보호자와 책 읽기', 0, 4, '신뢰+2 국어+1', '내가 앉자 읽던 책을 거꾸로 돌려 읽어 줬다.'],
    ['학교 음악줄넘기', 14, 0, '친구+3 피로-2', '박자 맞춰 줄 넘는 법을 나한테도 가르쳐 줬다.'],
    ['학교 로봇 교실', 26, 0, '자연+3 수학+1', '같은 바퀴를 끼운 줄 알았는데 자꾸 왼쪽으로 돈대.'],
  ],
  [
    ['보호자와 놀이터', 0, 4, '열정+3 신뢰+1', '내가 그네를 밀면 아이가 발로 하늘을 찼다.'],
    [
      '학교 그림 동화',
      18,
      0,
      '예술+3 표현+1',
      '충분히 닮았는데 눈썹을 꼭 하나 더 그려야 나 같다고 한다.',
    ],
    ['학교 생태 실험', 24, 0, '의약+2 과학+1', '매주 같은 풀을 보겠다고 눈금 자를 필통에 넣었다.'],
  ],
]
function remainingCare(s) {
  return year(s) === 0 ? Math.max(0, 50 - (s.careUsed || 0)) : 0
}
function careBudget(s, ids) {
  if (ids.length !== 2 || !ids.every((id, i) => Number.isInteger(id) && afternoon[i][id])) return null
  const activities = ids.map((id, i) => afternoon[i][id]),
    total = sum(activities.map((a) => a[1])),
    covered = Math.min(total, remainingCare(s))
  return {
    activities,
    total,
    covered,
    cash: total - covered,
    parent: sum(activities.map((a) => a[2])),
    child: 8,
  }
}
function careHours(s) {
  const c = s.afterSchool
  if (!c || s.turn < c.start || s.turn > c.start + 2) return
  s.extra.부모시간 += c.parent
  s.extra.시간 += 8
  s.notes.push('화요일 방과후 · ' + c.names.join(' → ') + ' · 나 ' + c.parent + 'h / 아이 8h')
}
function chooseCare(s, ids) {
  const b = careBudget(s, ids)
  if (!b || ![1, 6].includes(s.turn) || s.afterSchool?.start === s.turn || b.cash > Math.max(0, s.현금))
    return null
  s.careUsed = (s.careUsed || 0) + b.covered
  s.현금 -= b.cash
  s.costs.학비 += b.cash
  s.afterSchool = { start: s.turn, parent: b.parent, names: b.activities.map((t) => t[0]) }
  const effect = b.activities.map((t) => t[3]).join(' ')
  const line = b.activities.map((t) => t[4]).join(' ')
  applyEffects(s, effect)
  careHours(s)
  note(s, '화요일 2시 10분', line, 16, true)
  return { line, effect, b }
}
function careView() {
  const scene = { place: 16, who: 'self' },
    term = s.turn === 1 ? '4~6월' : '9~11월'
  const ids = [0, 0]
  const draw = (still = false) => {
    const b = careBudget(s, ids)
    show(
      scene,
      s.name + '의 화요일',
      s.turn === 1
        ? '“수업은 두 시 십 분에 끝나. 네 시 십 분에 데리러 오면 그 전엔 누구랑 있어?”'
        : '“선생님이 그러는데 지난번에 안 쓴 이용권이 남아 있을 수도 있대.”',
      '',
      { still },
    )
    const cells = afternoon
      .map(
        (slot, i) =>
          '<div class="subhead">' +
          (i ? '15:10~16:10' : '14:10~15:10') +
          '</div><div class="three">' +
          slot
            .map(([name, cost, hrs], k) =>
              btn(
                name + '<small>' + (cost ? cost + '만' : '나 ' + hrs + 'h/월') + '</small>',
                () => {
                  ids[i] = k
                  draw(true)
                },
                ids[i] === k ? 'on' : '',
              ),
            )
            .join('') +
          '</div>',
      )
      .join('')
    write(
      header('초3 방과후　/　' + term, '화요일의 두 시간') +
        noteBox(
          '학교 수강료에 쓸 수 있는 이용권 <b>' +
            remainingCare(s) +
            '만 원</b> · 연 50만 원 한도<br><small>강좌는 석 달치입니다. 가족이 함께하면 대신 내 시간이 들어요.</small>',
          'post',
        ) +
        cells +
        noteBox(
          field('강좌 합계 · 이용권', b.total + '만 · ' + b.covered + '만') +
            field(
              '오늘 내는 돈 · 남는 이용권',
              b.cash + '만 · ' + (remainingCare(s) - b.covered) + '만',
            ) +
            field('석 달간 매월', '나 ' + b.parent + 'h · 아이 8h'),
          'tip',
        ) +
        btn(
          b.cash > Math.max(0, s.현금) ? '자부담을 줄여 주세요' : '화요일 두 칸 확정',
          () => {
            const result = chooseCare(s, ids)
            if (!result) return
            complete(
              '방과후 첫날',
              result.line,
              result.effect + '<br>이용권 ' + b.covered + '만 · 통장 지출 ' + b.cash + '만',
              scene,
              null,
              false,
            )
          },
          'gold primary wide',
          b.cash > Math.max(0, s.현금),
        ) +
        '<small>2026년 초3 지원 사례를 적용한 가상 학교입니다. 학원비와 과외비에는 쓸 수 없어요.</small>',
    )
  }
  draw()
}

// 공개 자료에 근거한 원칙과 가상의 사례를 함께 읽는 가족 정보전.
// [대상 학년, 들은 말, 비교할 항목, 단서, 다른 해석, 해설]
const bulletinChecks = [
  [
    0,
    0,
    '“초3이면 연 50만 원 나온대. 이걸로 다음 과외비 내면 되겠다.”',
    '2026년 초3 방과후 지원 사례',
    '학교 안 방과후 수강료부터 대조한다.',
    '개인 과외비 영수증을 준비한다.',
    '이 학교에서는 방과후 프로그램 수강료에서만 차감한다. 다른 사용처가 가능한지는 지역별 안내를 확인한다.',
  ],
  [
    0,
    3,
    '“작년에도 돌봄이 열렸으니까 올여름에도 같은 시간이겠지.”',
    '올해 7월 학교 알림장',
    '방학 운영일과 입실 가능한 학년을 본다.',
    '지난 학기 하교 시각을 그대로 쓴다.',
    '급식 없는 날, 신청 대상과 실제 운영 시간을 한 줄씩 표시했다.',
  ],
  [
    0,
    3,
    '“공개수업 날 신청하면 다 들을 수 있대.”',
    '가상 학교 가정통신문 · 3일부터 신청, 정원 초과 시 추첨',
    '신청 마감과 추첨 결과 발표일을 나눈다.',
    '공개수업을 들으면 신청된 것으로 본다.',
    '신청과 선발은 다르다. 결과가 나오기 전까지 귀가 계획을 하나 더 준비했다.',
  ],
  [
    0,
    3,
    '“같은 상호니까 차도 거기서 타겠지?”',
    '화요일 교습 안내 · 수업은 본관, 승차는 별관',
    '수업 건물과 승차 지점을 따로 본다.',
    '본관 앞에서 기다리라고 한다.',
    '두 건물 사이에 횡단보도가 있었다. 정류장 사진을 아이에게도 보냈다.',
  ],
  [
    0,
    4,
    '“이사만 가면 그 학교에 갈 수 있대.”',
    '교육지원청의 배정 공고',
    '학교급과 올해 주소 기준일, 배정 방법부터 본다.',
    '집에서 제일 가까운 학교 이름을 쓴다.',
    '학교급별·지역별 기준과 날짜를 대조했다. 학원가 이름만으로 배정이 결정되지 않는다.',
  ],
  [
    4,
    6,
    '“요즘 수행은 집에서 다 만들어 오라던데?”',
    '수업 중 수행평가 운영 원칙',
    '교과 평가계획에서 수업 중 평가 기준을 살핀다.',
    '완성본을 부모가 대신 만들기로 한다.',
    '학교에서 실제로 평가하는 과정과 기준부터 확인했다. 아이는 정리한 질문을 가지고 수업에 갔다.',
  ],
  [
    4,
    8,
    '“발표하는 날 결석하면 무조건 0점이래.”',
    '학교의 교과별 결시자 처리 계획',
    '추가 응시 가능 여부와 증빙 기한을 확인한다.',
    '친구가 다니는 학교 점수를 그대로 적용한다.',
    '같은 결시라도 사유와 평가계획에 따라 절차가 다르다. 제출 기한을 달력에 옮겼다.',
  ],
  [
    4,
    6,
    '“1지망으로 적으면 무조건 붙는대.”',
    '가상의 서울형 일반고 지망표',
    '학교장 선발과 교육감 배정 대상을 먼저 나눈다.',
    '그 학교 근처 학원 수강증을 찾는다.',
    '이 게임의 서울형 지망은 단계별 전산 배정이다. 학원 수강 여부는 묻지 않는다.',
  ],
  [
    5,
    8,
    '“선택과목은 40점 안 되면 졸업 못 한대.”',
    '2026학년도 고교학점제 안내',
    '공통·선택 구분과 과목 출석률을 본다.',
    '모든 과목에 같은 점수 기준을 적용한다.',
    '선택과목은 과목 출석률 3분의 2 이상이 이수 기준이다. 공통과목은 학업성취율도 40% 이상이어야 한다. 성적 기록은 별개다.',
  ],
  [
    6,
    8,
    '“인문 쪽이면 과학은 수능에서 빼도 될걸?”',
    '2028학년도 수능을 적용한 캠페인',
    '통합사회와 통합과학을 모두 준비한다.',
    '예전 선택 탐구 조합만 고른다.',
    '이 게임의 일반계 캠페인에는 두 통합과목이 모두 나온다. 대학별 최저에서 어느 과목을 쓰는지는 다시 확인한다.',
  ],
  [
    7,
    10,
    '“작년엔 9월 모평이었으니까 올해도 9월일 거야.”',
    '2028학년도부터 바뀐 하반기 모의평가',
    '8월 모의평가와 9월 수시 원서를 나눠 적는다.',
    '9월 모평을 기다렸다가 원서를 쓴다.',
    '2028학년도부터는 하반기 모의평가가 8월이다. 모평은 가늠용이고 실제 수능 최저는 본시험 결과로 본다.',
  ],
  [
    7,
    10,
    '“교과전형에서 탐구 하나만 쓴대. 의예도 그럴 거야.”',
    '가상 해솔국립대의 지역인재 전형',
    '의예과와 약학과의 탐구 반영 칸을 따로 대조한다.',
    '학교 이름만 확인한다.',
    '해솔국립대 지역인재 의예는 탐구 평균, 약학은 상위 한 과목이다. 같은 대학 안에서도 최저를 계산하는 방식이 다르다.',
  ],
  [
    8,
    10,
    '“수시 붙어도 등록만 안 하면 정시 쓰면 되지.”',
    '일반대 수시 지원 시 유의 사항',
    '최초·충원 합격 여부를 확인한다.',
    '최초 등록금 납부 여부만 본다.',
    '수시 최초·충원 합격자는 등록 의사와 관계없이 그해 정시·추가모집에 지원할 수 없다. 예비 순번만 받은 때는 다르다.',
  ],
  [
    8,
    10,
    '“공통원서 저장했으면 끝이라는데?”',
    '공통원서와 대학별 원서 확인',
    '대학별 입력과 전형료 결제, 접수 결과를 확인한다.',
    '공통원서 화면을 저장하고 닫는다.',
    '공통원서 작성은 준비 단계다. 대학별로 최종 접수와 필요 서류 제출 여부까지 확인한다.',
  ],
  [
    8,
    10,
    '“정시는 학교 서류 보지도 않는데 뭘.”',
    '가상 영세대 모집단위별 전형방법',
    '수능과 서류, 단계별 면접 유무를 확인한다.',
    '수능 환산식만 확인한다.',
    '영세대 일반 모집단위는 수능 90%, 서류 10%다. 의예과는 1단계 통과 뒤 면접까지 반영한다.',
  ],
  [
    9,
    10,
    '“추합 문자를 받았어. 링크에서 바로 등록하래.”',
    '충원 기간의 공식 입학처 공지',
    '입학처에 직접 접속해 합격과 등록 시한을 확인한다.',
    '발신인이 보낸 링크에 개인 정보를 적는다.',
    '공식 창구에서 통지와 등록 의사를 확인했다. 먼저 등록한 대학이 있다면 포기 절차를 밟고 새 학교에 등록한다.',
  ],
  [
    10,
    10,
    '“작년에 추천받았으니까 올해도 그대로 되겠지.”',
    '졸업생의 학교장 추천 자격',
    '올해 지원 학년도와 졸업예정자 제한을 다시 본다.',
    '고3 때의 추천을 자동으로 가져온다.',
    '게임의 추천 전형은 졸업예정자 전용이다. 실제 대학은 추천 가능 대상, 교내 절차와 일정이 각각 다르다.',
  ],
]
function bulletinOf(s) {
  const options = bulletinChecks
    .map((r, i) => i)
    .filter((i) => year(s) >= bulletinChecks[i][0] && year(s) <= bulletinChecks[i][1])
  const fresh = options.filter((i) => !s.seen['notice' + i])
  return pickOne(s, 'notice', fresh.length ? fresh : options)
}
function verificationView(item) {
  const id = item.check ?? bulletinOf(s),
    [, , heard, topic, yes, no, back] = bulletinChecks[id]
  const scene = { place: 21, who: 'parents' }
  show(
    scene,
    parents(s)[1] + '가 받은 메시지',
    heard + '<br><small>단체방에 올라온 말이에요. 확인이 필요합니다.</small>',
  )
  const order = roll(s, 'where-verification') < 0.5 ? [1, 0] : [0, 1]
  write(
    header('단톡방 팩트 체크　/　가족회의', '무엇을 확인할까?') +
      noteBox(topic, 'post') +
      stack(
        order
          .map((ok) =>
            btn(
              ok ? yes : no,
              () => {
                const effect = (item.base || '') + (ok ? ' 부부+2 집중+1' : '')
                if (ok) applyEffects(s, '부부+2 집중+1')
                s.seen['notice' + id] = true
                complete(
                  ok ? '두 사람이 같은 줄을 찾았다' : '배우자가 다른 줄을 짚었다',
                  back + ' 다음 두 달까지는 들은 정보를 먼저 대조한다.',
                  effect,
                  scene,
                )
              },
              'option',
            ),
          )
          .join(''),
      ) +
      '<small>정답을 놓쳐도 공고를 확인한 효과는 유지돼요. 사례에 따라 공식 원칙과 가상의 학교 규정이 섞여 있습니다.</small>',
  )
}
// 학원가에서 벌어지는 30분짜리 식사·픽업 퍼즐. 별관 앞은 도보로만 들어간다.
function pickupPlan(s, driver, meal, late, detour = false) {
  const raining = roll(s, 'rain') < 0.5
  const minutes = Math.min(22, towns[s.area][3])
  const bypass = detour && driver !== 2
  const road = bypass ? minutes - 4 : minutes + (raining ? 4 : 0)
  const modes = [
    ['내가 태우기', road, 2, '부모시간+3 체력-3'],
    [parents(s)[1] + '에게 부탁', road + 3, 2, '배우자-5 동반시간+2'],
    ['셔틀 한 정거장', minutes + 8, 1, '자율+2'],
  ]
  const meals = [
    ['미리 싼 주먹밥', 9, 0, '부모시간+1'],
    ['분식집 한 끼', 22, 1, '친구+2'],
    ['수업 뒤 저녁', 0, 2, '신뢰+2'],
  ]
  const walk = 4,
    tr = modes[driver],
    food = meals[meal]
  const time = tr[1] + food[1] + walk,
    deadline = late ? 60 : 30,
    margin = deadline - time
  const cost = tr[2] + food[2] + Number(bypass)
  const fmt = 17 + Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')
  const fx =
    tr[3] +
    ' ' +
    food[3] +
    ' 현금-' +
    cost +
    (late ? ' 피로+4 시간+2' : ' 집중+2') +
    (margin >= 0 ? ' 열정+2' : ' 스트레스+3') +
    (meal === 2 ? ' 피로+2' : '')
  const available = driver !== 1 || s.partner.hours - s.extra.동반시간 >= 2
  const reason = !available
    ? '배우자의 동행 시간이 부족해요.'
    : cost > s.현금
      ? '지금 통장 잔액이 부족해요.'
      : ''
  const result =
    margin < 0
      ? '늦는다고 미리 연락했다. 앞쪽 설명은 다음 수업 시작 전에 다시 듣기로 했다.'
      : meal === 2
        ? late
          ? '저녁 약속이 한 반 더 늦어졌다. 기다리는 동안 챙겨 온 간식부터 먹었다.'
          : '수업이 끝나면 뭘 먹을지 두 가지를 골라 문자로 보냈다.'
        : late
          ? '늦은 반 덕분에 밥을 다 먹고 들어갔다. 그만큼 귀가도 늦어졌다.'
          : margin === 0
            ? '신발 끈을 고쳐 매고 종이 울리는 순간 별관에 도착했다.'
            : '가방을 벗고 숨을 고를 시간이 있었다.'
  return {
    raining,
    modes,
    meals,
    walk,
    driver,
    meal,
    bypass,
    ride: tr[1],
    eating: food[1],
    time,
    deadline,
    margin,
    cost,
    fmt,
    fx,
    reason,
    result,
  }
}
function relocationPreview(s, index, loan) {
  const info = relocation(s, index, loan)
  if (!info.eligible) return null
  const copy = structuredClone(s)
  if (!relocate(copy, index, loan)) return null
  const before = budget(s),
    after = budget(copy)
  return {
    info,
    before,
    after,
    school: copy.school || '배정 전',
    commute: copy.commute,
    signUp: copy.registered,
  }
}
