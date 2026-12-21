'use strict'
function schoolView() {
  const lists = schoolOptions(s),
    city = lists.length > 1
  show(
    { place: 5, who: 'teacher' },
    '담임 선생님',
    city
      ? '“첫 단계는 넓은 범위에서, 다음은 거주지 학교군에서 두 곳씩 적어요. 지망 순서대로 꼭 배정되지는 않아요.”'
      : '“우리 지역은 이 게임에서 학교 두 곳만 다뤄요. 등굣길을 직접 걸어 본 적 있나요?”',
  )
  const local = lists.at(-1)
  const pairs = lists
    .map((names, i) => {
      const near = names.indexOf(local[0])
      return (
        '<div class="subhead">' +
        (city ? ['1단계 · 시내', '2단계 · ' + towns[s.area][4] + ' 학교군'][i] : '우리 지역') +
        '</div><div class="two">' +
        select('one' + i, '1지망', names, near) +
        select('two' + i, '2지망', names, near + 1) +
        '</div>'
      )
    })
    .join('')
  write(
    header('중3 겨울　/　가상 일반고 배정', '희망 학교 두 곳') +
      noteBox(
        '집에서 ' +
          local[0] +
          ' 편도 12분 · ' +
          local[1] +
          ' 28분' +
          (city ? '<br>다른 학교는 편도 48분이 걸립니다.' : '') +
          '<br><small>독서회와 실험 동아리, 과목 개설 여건이 달라집니다.</small>',
        'post',
      ) +
      pairs +
      '<div id="dup"></div>' +
      btn(
        '지망표 내기',
        () => {
          const choices = lists.map((n, i) => [n[+$('one' + i).value], n[+$('two' + i).value]])
          if (choices.some(([a, b]) => a === b)) {
            $('dup').innerHTML = noteBox('같은 단계에서 다른 두 학교를 골라 주세요.', 'alert')
            return
          }
          s.flags.preferences = choices
          s.flags.requestArea = s.area
          note(
            s,
            '고교 지망표 제출',
            choices.map((p) => p.join(' → ')).join(' / ') + ' · 2월에 결과를 확인한다.',
            5,
            true,
          )
          done()
        },
        'gold primary wide',
      ) +
      '<small>게임 속 배정은 지역별 제도를 축약한 가상 추첨입니다. 이사로 학교군이 달라지면 지망표를 다시 씁니다.</small>',
  )
}
function placementView() {
  if (s.flags.requestArea !== s.area || !s.flags.preferences) {
    s.queue.unshift({ kind: 'school' })
    return render()
  }
  if (!s.school) {
    if (!assignSchool(s, s.flags.preferences)) {
      s.flags.preferences = null
      return placementView()
    }
    save()
  }
  const far = s.commute > 28
  show(
    { place: 13, who: 'self', mood: far ? 'kids' : 'cheer' },
    s.name,
    far ? '“40분 넘게 가네. 버스에서 책을 볼 수 있을까?”' : '“여기 학교 가는 길에 조그만 빵집이 있어.”',
  )
  write(
    header('고등학교 배정 결과', s.school) +
      noteBox(
        field('배정 단계', s.flags.allocation) +
          field('통학 시간', '편도 ' + s.commute + '분') +
          field('동아리 안내', s.flags.lab ? '실험 동아리' : '독서회'),
        'tip',
      ) +
      noteBox(
        '첫 달 월간 달력에 등하교 ' +
          Math.round((s.commute * 38) / 60) +
          '시간이 들어갑니다. 개설되지 않는 선택과목이 있으면 공동교육과정을 찾을 수 있어요.',
      ) +
      btn('교복 맞추러 가기', () => done(), 'gold primary wide'),
  )
}
function courseView() {
  const field = mainTrack(s),
    nextGrade = year(s) - 5
  show(
    { place: 2, who: 'teacher' },
    '진로 상담',
    s.name +
      ' 학생이 요즘 관심을 보인 건 ' +
      trackText(s) +
      '예요. 과목 이름보다 수업에서 무엇을 할지 읽어 봐요.',
  )
  write(
    header('다음 학년　/　선택과목 신청', '고' + nextGrade + ' 시간표의 한 칸') +
      noteBox(
        '관심 분야와 어울리는 과목에 ♥를 붙였어요. 공동교육과정은 다음 학년 첫 학기에 이동 시간이 추가됩니다.',
        'post',
      ) +
      stack(
        menus
          .map((v, id) => {
            if (s.subjects.includes(id)) return ''
            const joint = jointCourse(s, id)
            return btn(
              (v.field === field ? '♥ ' : '') +
                v.name +
                '　·　' +
                (joint ? '공동 수업' : '교내') +
                '<small>' +
                v.topic +
                '<br>' +
                (v.rank && !joint ? '석차등급 산출' : '석차등급 미산출 예시') +
                (joint ? ' · 대면 월 4h 추가 또는 온라인' : '') +
                '</small>',
              () => {
                const take = (online) => {
                  if (!courseChoice(s, id, online)) return
                  const detail = joint
                    ? online
                      ? '온라인으로 신청했다. 수업 전 기기 점검이 필요하다.'
                      : '거점학교 수업이다. 첫 학기에는 매달 네 시간을 더 비우기로 했다.'
                    : '학교 안에서 들을 수 있어 통학 부담을 덜었다.'
                  complete(
                    v.name,
                    detail + ' “' + v.topic + '”',
                    '',
                    {
                      place: joint ? (online ? 1 : 22) : 2,
                      who: 'child',
                      mood: v.field === field ? 'cheer' : 'kids',
                    },
                    null,
                    false,
                  )
                }
                if (joint)
                  modal(
                    '거점학교와 연결할까요?',
                    noteBox(
                      v.name +
                        ' · 다른 학교 학생들과 함께 듣는 가상 수업입니다. 온라인일 때도 출석과 수업 참여를 확인합니다.',
                    ) +
                      stack(
                        btn('거점학교 대면 · 친구와 토론', () => take(false), 'gold') +
                          btn('실시간 온라인 · 기기 확인', () => take(true), 'mint'),
                      ),
                  )
                else take(false)
              },
              'option',
            )
          })
          .join(''),
      ),
  )
}
function termTable(r) {
  return (
    '<table><thead><tr><th>수업</th><th>점수</th><th>성취</th><th>석차</th><th>등급</th></tr></thead><tbody>' +
    r.rows
      .map(
        (v) =>
          '<tr><td>' +
          v.name +
          (!v.pass ? ' *' : '') +
          '</td><td>' +
          (v.art ? '—' : v.score) +
          '</td><td>' +
          v.level +
          '</td><td>' +
          (v.band ? v.rank + '/200' : '—') +
          '</td><td>' +
          (v.band || '—') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>' +
    (r.rows[0]?.attended != null
      ? '<small>게임의 대표 수업 출석 ' +
        Math.round(r.rows[0].attended * 48) +
        '/48차시 · 32차시 이상 필요. 공통과목은 학업성취율 40%도 확인해요. 선택과목과 체육·예술은 출석을 봅니다.</small><br>'
      : '') +
    '<small>석차는 동점 없는 가상 200명 기준. 체육·예술은 성취도만 표시하며 5과목 평균에서 제외해요. 공동교육과정과 사회·과학 융합선택은 석차를 매기지 않아요.' +
    (r.support ? ' * 보충 대상' : '') +
    '</small>'
  )
}
function termView() {
  const r = recordTerm(s)
  save()
  const support = r.support && r.credits < 32
  show(
    { place: 2, who: 'teacher' },
    '담임 선생님',
    support
      ? '“이수 요건을 다시 확인해요. 학교에서 보충 기회를 안내했어요.”'
      : '“한 과목의 등급과 졸업에 필요한 학점은 따로 보세요. 이번에는 어느 수업이 기억나나요?”',
  )
  write(
    header(
      '학기 성장 기록　/　대표 여섯 과목',
      '고' + (year(s) - 6) + ' · ' + (month(s) === 7 ? 1 : 2) + '학기 성적표',
    ) +
      termTable(r) +
      noteBox(
        field('이번 학기 / 누적 학점', r.credits + ' / ' + s.credits + '학점') +
          '<small>게임에서는 학기당 32학점씩 졸업까지 192학점을 채워요. 교과 174학점과 창체 18학점을 묶었습니다.</small>',
        'tip',
      ) +
      (r.assessment
        ? noteBox(
            '통합과학　' +
              r.rows[4].score +
              '점<br>중간 ' +
              r.assessment.mid +
              ' · 기말 ' +
              r.assessment.final +
              ' 각 30%<br>구술 ' +
              r.assessment.oral +
              '/10 · 실험 ' +
              r.assessment.practical +
              '/10 각 20%',
          )
        : '') +
      (support
        ? noteBox(
            '공통과목은 과목 출석률 2/3와 성취율 40%, 선택과목은 출석률 2/3를 확인해요. 학교 안내에 따라 4시간을 비우고 해당 과목의 보충 과정을 마칩니다.',
            'alert',
          )
        : '') +
      btn(
        support ? '보충 절차 마치고 이수 확인' : '기록해 두기',
        () => {
          if (support) extraClass(s)
          note(
            s,
            '학기 기록표',
            r.score + '점 · 누적 ' + s.credits + '학점. 다음 학기에 다시 볼 과목을 골랐다.',
            2,
          )
          done()
        },
        'gold primary wide',
      ),
  )
}
function scoreTable(t) {
  return (
    '<table><thead><tr><th>영역</th><th>가상 원점수</th><th>등급</th></tr></thead><tbody>' +
    t.scores
      .map(
        (v, i) =>
          '<tr><td>' +
          v.name +
          '</td><td>' +
          v.raw +
          ' / ' +
          (i > 2 ? 50 : 100) +
          '</td><td>' +
          v.grade +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table><small>국어·수학·통합사회·통합과학은 가상 집단 안의 위치로 등급을 냈습니다. 영어·한국사는 절대평가입니다.</small>'
  )
}
function mockView() {
  const t = mockTest(s),
    w = weatherDB[t.type]
  save()
  show(
    { place: 2, who: 'teacher' },
    '진학 상담',
    '“' + w.detail + '” 이번 모평과 지난 기록을 비교해 다음 수업을 정해 보자.',
  )
  const r = roadmap(s)
  const target = t.scores
    .slice(0, 5)
    .reduce((worst, v, i) => (v.grade > t.scores[worst].grade ? i : worst), 0)
  write(
    header('성적 통지　/　모의평가', '가상 ' + month(s) + '월 모평') +
      scoreTable(t) +
      noteBox(
        '<b>' +
          r.hint +
          '</b><br>내신 ' +
          r.내신 +
          ' · 종합 ' +
          r.학종 +
          ' · 실전 ' +
          r.정시 +
          '<br><small>준비도는 서로 다른 게임 내 지표입니다. 실전은 최근 모평 두 회까지 반영합니다.</small>',
        'post',
      ) +
      row(
        btn(
          '이번 달 ' + skills[target] + ' 보완',
          () => {
            s.plan.subject = target
            done()
          },
          'mint',
        ) + btn('기존 계획 유지', () => done(), 'gold'),
      ),
  )
}

function applyView() {
  applicationDesk(false)
}
function regularView() {
  if (s.offers.length) return done('end')
  applicationDesk(true)
}
function applicationDesk(regular) {
  const scene = { place: 21, who: 'self' },
    type = regular ? '정시' : '수시'
  const limitCount = regular ? 3 : 6,
    key = regular ? 'regular' : 'picks'
  const profile = roadmap(s),
    sampleExam = regular ? s.sat : s.mock.at(-1)
  const entries = s[key],
    cap = regular ? '일반대 가·나·다군 최대 한 장씩' : '일반대 최대 여섯 번 · 빈칸 가능'
  const fee = regular ? 4 : 5
  let filter = '전체',
    optional = '전부',
    page = 0
  const student = childCard(s, regular)
  function studentDesk() {
    if (!student) return
    const c = student,
      talk = currentApplicationTalk(s, regular),
      cost = offerCosts(s, c)
    const entry = entries.includes(c.id),
      blocked = entry ? '' : reason(c)
    const reserve = (promise) => {
      if (promise && blocked) return
      const message = discussApplication(s, regular, promise)
      if (!message) return
      if (promise && !entry) entries.push(c.id)
      save()
      draw(true)
      modal(
        '식탁 위에 남은 수업표',
        noteBox(message, 'post') +
          noteBox(
            '부모 시간 2시간 · ' +
              (promise
                ? '열정 +2<br>합격이나 등록과 별개로 이 학교에 원서를 내기로 약속했습니다.'
                : '스트레스 −2<br>지원할지는 원서 회의에서 계속 상의합니다.'),
            'tip',
          ) +
          btn('원서 회의로', setClose, 'mint wide'),
      )
    }
    const challenge = regular ? regularScore(s, c) : earlyScore(s, c)
    const details = regular
      ? regularHint(c)
      : rules[c.min] +
        (c.min !== '없음' && sampleExam ? ' · 모평상 ' + (gate(c, sampleExam) ? '충족' : '미달') : '')
    const marker = talk
      ? noteBox(
          talk.promise
            ? '지원 약속을 한 원서예요. 등록은 합격 뒤 다시 정합니다.'
            : '왜 가고 싶은지 들었어요. 지원할지는 함께 정하기로 했어요.',
          'tip',
        )
      : ''
    const options = stack(
      btn('한 장은 네가 정해 · 지원 약속', () => reserve(true), 'gold', !!blocked) +
        btn('지금은 이유부터 들을게', () => reserve(false), 'mint'),
    )
    modal(
      s.name + '의 희망 원서',
      noteBox(
        '<b>' + c.title + '</b><br>“' + wishLines[c.major][s.temper.reason ? 1 : 0] + '”',
        'post',
      ) +
        noteBox(
          '<b>' +
            tag(c) +
            '</b> · 가상 환산 ' +
            challenge +
            ' / 예상선 ' +
            (regular ? c.cut : c.bar) +
            '<br>' +
            details +
            '<hr>' +
            field(cost.local ? '통학 준비' : '타지 정착', cost.travel + '만') +
            field('첫 학기 등록금 · 장학 지원', cost.fee + '만 · ' + cost.aid + '만') +
            field('예상 준비금', cost.total + '만') +
            '<small>가상 비용입니다. 나중에 이사하거나 장학 조건이 바뀌면 달라집니다.</small>',
        ) +
        (blocked ? noteBox(blocked + ' · 원서 목록을 먼저 조정해 주세요.', 'alert') : '') +
        (talk
          ? marker
          : '<small>두 대화 모두 이번 달 부모 시간 2시간을 씁니다. 약속하면 지원 목록에도 들어갑니다.</small>' +
            options) +
        btn(
          '이 원서 찾아보기',
          () => {
            filter = '전체'
            optional = '전부'
            page = Math.floor(c.id / 4)
            draw(true)
            document.querySelector('[data-college="' + c.id + '"]')?.scrollIntoView({ block: 'nearest' })
          },
          'text wide',
        ),
    )
  }
  function compareApplications() {
    const cards = entries
      .map((i) => {
        const c = colleges[i],
          cost = offerCosts(s, c),
          est = regular ? regularScore(s, c) : earlyScore(s, c)
        const mark = regular ? c.cut : c.bar
        const pass = regular
          ? regularHint(c)
          : rules[c.min] +
            (c.min !== '없음' && sampleExam
              ? ' · 모평상 ' + (gate(c, sampleExam) ? '충족' : '미달')
              : '')
        return noteBox(
          '<b>' +
            c.title +
            '</b>　' +
            tag(c) +
            '<br><small>' +
            pass +
            '</small><br>' +
            field('가상 환산 / 예상선', est + ' / ' + mark) +
            field(cost.local ? '통학 · 첫 학기 예상' : '타지 · 첫 학기 예상', cost.total + '만') +
            (student?.id === i ? '<small>아이가 가져온 원서</small>' : ''),
        )
      })
      .join('')
    modal(
      '우리 집 원서 비교',
      noteBox(
        '접수 비용 ' +
          entries.length * fee +
          '만 원은 모두 지불합니다. 첫 학기 준비금은 최종 진학한 한 곳만 냅니다.',
        'post',
      ) +
        cards +
        btn('원서 회의로', setClose, 'mint wide'),
    )
  }
  const tag = (c) =>
    (regular ? c.group + '군' : admissionLabel(c)) + (c.special ? ' · ' + c.special : '')
  const choices = regular ? ['전부', '가군', '나군', '다군'] : ['전부', '교과', '종합', '논술', '실기']
  function reason(c) {
    if (!regular) return canApply(s, c.id)
    if (c.special && eligibility(s, c)) return eligibility(s, c)
    if (entries.some((i) => colleges[i].group === c.group)) return c.group + '군 사용'
    return validRegular(s, [...entries, c.id]) ? '' : '지원 불가'
  }
  function change(c) {
    if (entries.includes(c.id)) entries.splice(entries.indexOf(c.id), 1)
    else if (!reason(c)) entries.push(c.id)
    save()
    draw(true)
  }
  function confirm() {
    let tips = regular
      ? '최종 합격 뒤 한 곳에만 등록할 수 있어요.'
      : '수시 최초 또는 충원 합격자는 등록을 포기해도 정시에 지원할 수 없습니다.'
    if (!entries.length)
      tips = regular
        ? '정시를 건너뜁니다. 진학을 보류하거나 졸업하는 해라면 재수를 결정할 수 있어요.'
        : '수시를 건너뜁니다. 수능 결과를 보고 정시를 결정할 수 있어요.'
    const cost = fee * entries.length
    const discussed = currentApplicationTalk(s, regular)
    if (discussed?.promise)
      tips +=
        '<br><br><b>' +
        colleges[discussed.id].title +
        '</b> ' +
        (entries.includes(discussed.id)
          ? '지원 약속을 지킵니다.'
          : '지원하겠다고 약속했지만 목록에 빠져 있습니다. 이대로 제출하면 지키지 못한 약속으로 남아요.')
    ask(
      type + ' ' + entries.length + '장 제출',
      entries.map((i) => colleges[i].title + ' · ' + tag(colleges[i])).join('<br>') +
        '<br><br>' +
        tips +
        (cost
          ? '<br>전형료 ' +
            cost +
            '만 원. 부족한 금액은 생활비처럼 이월합니다.<br><b>공통원서 저장과 접수 완료는 다릅니다.</b> 여기서 접수를 확정하면 전형료가 빠지고 원서를 고칠 수 없어요. 가상 접수 번호는 수첩에 남습니다.'
          : ''),
      () => {
        if (regular && !validRegular(s, entries)) return
        if (!regular && entries.some((v, i) => canApply(s, v, entries.slice(0, i)))) return
        const receipt = issueReceipts(s, regular, entries, fee)
        if (!receipt) return
        resolveApplicationTalk(s, regular, entries)
        s.현금 -= cost
        s.costs.학비 += cost
        if (!regular) s.scoreFreeze = freezeApplication(s)
        else {
          s.admission = '정시'
          s.winterFreeze = freezeRegular(s)
        }
        note(
          s,
          type + ' 원서 ' + entries.length + '장',
          receipt.applications.map((a) => a.label + ' · ' + a.code).join(' / ') || '접수를 건너뛰었다.',
          21,
          true,
        )
        const next =
          regular && entries.some((id) => s.winterFreeze[id].type === '단계형') ? 'winterStage' : null
        if (!entries.length) return done(next)
        complete(
          type + ' 원서 ' + entries.length + '장 접수 완료',
          '“여기, 번호까지 나왔어.” 가상 접수 번호를 가족 수첩에 남겼다. 별도 서류의 제출 기한과 고사 일정을 따로 확인하자.',
          '현금-' + cost + ' · 전형료',
          { ...scene, mood: 'cheer' },
          next,
          false,
        )
      },
      entries.length ? '접수 확정' : '건너뛰기',
    )
  }
  function card(c) {
    const picked = entries.includes(c.id)
    const blocked = reason(c)
    const estimate = regular ? regularScore(s, c) : earlyScore(s, c)
    const pass = regular ? true : gate(c, sampleExam)
    const target = regular ? c.cut : c.bar
    const delta = estimate - target
    const fit = delta >= 3 ? '여유' : delta >= -2 ? '경합' : '도전'
    const detail = regular
      ? regularHint(c)
      : rules[c.min] +
        (c.min !== '없음' && pass != null ? ' · 모평상 ' + (pass ? '충족' : '미달') : '') +
        (c.recommended ? ' · 졸업예정자 추천' : '')
    return `<article data-college="${c.id}" class="college ${picked ? 'active' : ''}"><div class="space"><b>${mainTrack(s) === c.field ? '♥ ' : ''}${c.title}</b>${btn(picked ? '빼기' : blocked || '담기', () => change(c), picked ? 'pale' : 'mint', !!blocked && !picked)}</div>
  <small>${tag(c)} · ${fit}　가상 환산 ${estimate} / 예상선 ${target}</small>
  <div class="small ${pass === false ? 'negative' : ''}">${detail}</div></article>`
  }
  function draw(still = false) {
    show(
      scene,
      s.name + '의 원서 회의',
      '“난 ' +
        trackText(s) +
        ' 쪽으로 가 보고 싶어. ' +
        (regular ? '집에서 오갈 수 있는지도 궁금해.”' : '붙으면 진짜 갈 건지, 먼저 얘기하자.”'),
      '<div class="paperMini">' +
        profile.hint +
        '<br>내신 ' +
        profile.내신 +
        ' · 종합 ' +
        profile.학종 +
        ' · 실전 ' +
        profile.정시 +
        '<br><small>학과, 전형료, 경쟁선, 가중치는 가상 설정입니다.</small></div>',
      { still },
    )
    $('under').innerHTML +=
      (student
        ? btn(
            (currentApplicationTalk(s, regular)?.promise ? '지원 약속 · ' : '아이가 접어 온 원서 · ') +
              student.title,
            studentDesk,
            'wide',
          )
        : '') + (entries.length > 1 ? btn('비용과 지원 조건 비교', compareApplications, 'wide') : '')
    const tabs = (values, key, action) =>
      '<div class="chips">' +
      values
        .map((v) =>
          btn(
            v,
            () => {
              action(v)
              page = 0
              draw(true)
            },
            key === v ? 'on' : '',
          ),
        )
        .join('') +
      '</div>'
    const set = colleges.filter(
      (c) =>
        (filter === '전체' ||
          (filter === '담은 원서' && entries.includes(c.id)) ||
          filter === tracks[c.field]) &&
        (optional === '전부' || optional === (regular ? c.group + '군' : c.kind)),
    )
    const count = Math.max(1, Math.ceil(set.length / 4))
    page = Math.min(page, count - 1)
    const list = set.slice(page * 4, page * 4 + 4)
    const basket = entries.length
      ? '<details><summary>담은 원서 ' +
        entries.length +
        '장 · 전형료 ' +
        entries.length * fee +
        '만</summary>' +
        entries.map((i) => field(colleges[i].title, tag(colleges[i]))).join('') +
        '</details>'
      : ''
    write(
      header(type + ' 원서　/　' + entries.length + '장 담음', cap) +
        noteBox(
          datesFor(s).year +
            '학년도 · ' +
            (regular ? datesFor(s).regular : datesFor(s).apply) +
            ' 중 대학별 3일 이상',
          'tip',
        ) +
        districtBox(s) +
        (s.flags.practiceTurn === s.turn
          ? noteBox(
              '마감 연습 완료 · 지금은 원서 초안입니다. 아래에서 검토한 뒤 접수를 확정하세요.',
              'tip',
            )
          : btn(
              '원서 마감 연습　/　4단계<small>공통원서, 결제 오류와 접수 번호 · 선택 사항</small>',
              () => {
                s.queue.unshift(submissionPractice(s, regular, entries))
                render()
              },
              'wide',
            )) +
        '<details><summary>전형 읽는 법과 유의 사항</summary>' +
        (regular
          ? '국어·수학·통합사회·통합과학을 학과별로 다른 비중으로 환산합니다. 영어와 한국사는 등급별 감점이 있습니다. 가·나·다군은 하나씩만 선택하세요. 해솔국립대는 학업충실도 20%, 영세대는 서류평가 10%가 있습니다. 의예과는 수능으로 1단계를 거쳐 면접을 치릅니다. 지원 시 예상 환산점은 면접 80점 가정입니다.'
          : '교과는 학기 기록, 종합은 수업과 탐구 과정, 면접형은 추가 면접까지 반영해요.  논술과 실기는 별도 역량을 주로 봅니다. 지금의 수능 최저는 모평 기준입니다. 수시에서 한 곳이라도 합격하면 정시 지원이 막힙니다. 같은 학교 같은 전형은 한 번만 받는다고 가정했어요. 졸업예정자 추천 카드는 교내 추천 절차를 거쳐야 합니다.') +
        '<p>실제 입시 상담용 자료가 아닙니다. ♥는 현재 관심 분야입니다.</p></details>' +
        tabs(['전체', ...tracks, '담은 원서'], filter, (v) => (filter = v)) +
        tabs(choices, optional, (v) => (optional = v)) +
        (list.map(card).join('') || noteBox('해당하는 원서가 없습니다. 다른 분야도 살펴보세요.')) +
        (count > 1
          ? row(
              btn(
                '이전',
                () => {
                  page--
                  draw(true)
                },
                'icon',
                page === 0,
              ) +
                '<b style="text-align:center">' +
                (page + 1) +
                ' / ' +
                count +
                '</b>' +
                btn(
                  '다음',
                  () => {
                    page++
                    draw(true)
                  },
                  'icon',
                  page === count - 1,
                ),
            )
          : '') +
        '<div class="admitSubmit">' +
        basket +
        btn(
          entries.length
            ? type + ' ' + entries.length + ' / ' + limitCount + '장 검토'
            : type + ' 건너뛰기',
          confirm,
          'gold',
        ) +
        '</div>',
    )
  }
  draw()
}
function clashView() {
  const trials = ['종합', '논술'].map(
    (k) => colleges[s.picks.find((i) => colleges[i].kind === k && eligibleForTest(s, i))],
  )
  if (trials.some((x) => !x)) return done()
  show(
    { place: 22, who: 'self' },
    '시험 날의 환승',
    '두 캠퍼스 사이에 쓸 수 있는 시간은 75분. 이동에만 70분이라 둘 중 하나에 집중하기로 했다.',
  )
  write(
    header('대학별 고사 시간표', '어느 고사장으로 갈까?') +
      stack(
        trials
          .map((c, i) =>
            btn(
              c.title +
                ' ' +
                (i === 0 ? '면접' : '논술') +
                ' 응시<small>' +
                trials[1 - i].title +
                ' 결시</small>',
              () => {
                const drop = trials[1 - i]
                s.flags.forgone = drop.id
                note(s, '겹친 고사 시간', drop.title + ' 고사에 가지 않기로 했다.', 22, true)
                done()
              },
              'option',
            ),
          )
          .join(''),
      ),
  )
}

// 통지 시점과 등록 시점을 따로 처리한다. 예비순번 자체는 정시를 막지 않는다.
function decisionsView(item) {
  const isRegular = !!item.regular,
    type = isRegular ? '정시' : '수시'
  if (!item.calculated) {
    captureOffers(s, isRegular)
    item.calculated = true
    save()
  }
  const w = weatherDB[s.sat.type]
  const offers = s.offers
  const message = offers.length
    ? '“우리도 합격이라고 뜬다. 이 화면 좀 같이 봐 줘.”'
    : s.outcomes.some((v) => v.wait)
      ? '“예비번호를 받았어. 그럼 지금은 기다리면 되는 거야?”'
      : s.outcomes.length
        ? '“일단 오늘 저녁엔 원서 얘기는 조금만 하자.”'
        : '“우리, 다음에 뭘 하고 싶다고 했더라?”'
  show(
    { place: 0, who: 'all', mood: offers.length ? 'cheer' : s.outcomes.length ? 'quiet' : 'kids' },
    s.name,
    message,
  )
  const results = s.outcomes
    .map((v) =>
      noteBox(
        '<div class="space"><b>' +
          colleges[v.id].title +
          '</b><b>' +
          v.result +
          '</b></div><small>가상 환산 ' +
          v.score +
          ' · 이번 경쟁선 ' +
          v.cut +
          '</small>',
        v.win ? 'tip' : v.wait ? 'post' : 'note',
      ),
    )
    .join('')
  const explain = offers.length
    ? '여러 곳에 합격해도 한 곳에만 등록합니다.'
    : s.outcomes.some((v) => v.wait)
      ? '예비번호만 받았다면 아직 합격이 아닙니다. 충원 기간의 공식 통지를 확인하세요.'
      : '이번 전형에서는 등록할 곳이 없습니다.'
  write(
    header(
      type + ' 발표　/　' + (isRegular ? '2월' : datesFor(s).score + ' 성적 통지'),
      isRegular ? '정시 합격 조회' : '수능 성적표 · ' + w.name,
    ) +
      (!isRegular
        ? noteBox(
            w.detail + (s.sat.fortuity ? '<br>마지막에 다시 본 문항에서 실수를 한 번 잡아냈다.' : ''),
            'post',
          ) + scoreTable(s.sat)
        : '') +
      (results || noteBox('이번 전형은 지원하지 않았습니다.')) +
      '<p>' +
      explain +
      '</p>' +
      btn(
        offers.length ? '등록 일정 확인' : '충원 공지 확인',
        () => done({ kind: 'wait', regular: isRegular, step: 'notice' }),
        'gold primary wide',
      ),
  )
}
function offerLabel(id) {
  const c = colleges[id],
    a = offerCosts(s, c)
  return (
    c.title +
    '<small>' +
    tracks[c.field] +
    ' · ' +
    (a.local ? '통학' : '타지 생활') +
    ' · 첫 학기 준비금 ' +
    a.total +
    '만</small>'
  )
}
function waitView(item) {
  const regular = item.regular,
    school = (v) => colleges[v].title
  const transfer = (id, call = false) => {
    const previous = s.registered,
      move = Number.isInteger(previous) && previous !== id
    const transferText = move
      ? school(previous) + ' 등록을 먼저 포기한 뒤 ' + school(id) + '에 등록합니다.'
      : '등록은 한 곳만 유지합니다.'
    ask(
      school(id) + ' 등록',
      transferText + (regular ? '' : ' 수시 충원 합격도 정시 지원 제한을 받습니다.'),
      () => {
        s.registered = id
        note(
          s,
          call ? '충원 등록' : '최초 등록',
          transferText + ' 최종 진학 결정은 졸업 때 한다.',
          21,
          true,
        )
        if (call) s.pending.shift()
        item.step = 'check'
        render()
      },
      move ? '기존 등록 포기 후 변경' : '등록 유지',
    )
  }
  if (item.step === 'notice' && s.offers.length) {
    show(
      { place: 21, who: 'parents' },
      parents(s)[1],
      '“장학금이 나와도 집이 멀면 방을 구해야 해. 생활비까지 적어 보자.”',
    )
    write(
      header('최초 합격　/　등록 마감 전', '우선 한 곳에 등록하기') +
        balanceLine() +
        noteBox(
          '여기서는 등록 의사만 확정합니다. 입학을 최종 선택하면 준비금이 나갑니다.' +
            (regular ? '' : ' 수시 등록을 포기해도 정시에는 지원할 수 없어요.'),
          'post',
        ) +
        stack(
          s.offers.map((id) => btn(offerLabel(id), () => transfer(id), 'option')).join('') +
            btn(
              '모두 등록 포기',
              () =>
                ask(
                  '최초 합격 등록 포기',
                  '등록하지 않은 학교는 다시 고를 수 없습니다. 충원이 오면 새로 등록할 수 있어요.',
                  () => {
                    item.step = 'check'
                    render()
                  },
                  '포기 확정',
                ),
              'pale',
            ),
        ),
    )
    return
  }
  if (s.pending.length) {
    const id = s.pending[0],
      c = colleges[id]
    if (item.step !== 'call') {
      show(
        { place: 1, who: 'self' },
        '휴대폰 알림',
        '부재중 전화 두 통, 단체방 메시지 여섯 개. 학교별 충원 발표 시간이 다르다.',
      )
      const official = () => {
        if (!s.offers.includes(id)) s.offers.push(id)
        s.outcomes.find((t) => t.id === id).result = '충원 합격'
        item.step = 'call'
        note(s, '충원 합격 통지', c.title + ' 입학처에서 합격을 확인했다.', 21, true)
        render()
      }
      write(
        header('충원 기간　/　전화가 왔다', '먼저 무엇을 확인할까?') +
          stack(
            btn(
              '단체방에서 마지막 합격번호 확인',
              () =>
                modal(
                  '어제 올라온 글',
                  '모집단위가 다른 사례예요. 올해 공식 안내와 본인 상태를 확인하세요.',
                ),
              'option',
            ) +
              btn('입학처 공고와 본인 합격 조회', official, 'option') +
              btn(
                '부재중 번호에 개인 정보 보내기',
                () =>
                  modal(
                    '보내기 전에',
                    '번호만 보고 신원을 확인할 수 없습니다. 학교 공식 연락처와 안내 창구부터 확인하세요.',
                  ),
                'option',
              ),
          ) +
          '<p class="sub">이 전형은 입학처 공식 조회를 사용하는 가상 사례입니다. 대학별 공지 방식과 시간을 확인하세요.</p>',
      )
      return
    }
    const prev = Number.isInteger(s.registered)
      ? '현재 ' + school(s.registered) + '에 등록했습니다. 변경 전 기존 등록을 먼저 포기합니다.'
      : '현재 등록한 학교가 없습니다.'
    show(
      { place: 21, who: 'self', mood: 'cheer' },
      '입학처　·　공식 통지',
      c.title + ' 충원 합격을 확인했다.',
    )
    write(
      header('충원 합격　/　한 자리', '등록을 바꿀까?') +
        noteBox(prev + (regular ? '' : ' 등록을 거절해도 정시에는 지원할 수 없습니다.'), 'post') +
        stack(
          btn(offerLabel(id), () => transfer(id, true), 'gold') +
            btn(
              '이번 충원 등록 포기',
              () =>
                ask(
                  '충원 등록 포기',
                  c.title + '의 등록을 포기합니다. 기존 등록은 유지합니다.',
                  () => {
                    s.pending.shift()
                    item.step = 'check'
                    render()
                  },
                  '포기 확정',
                ),
              'pale',
            ),
        ),
    )
    return
  }
  const outcome = Number.isInteger(s.registered)
    ? '등록한 곳은 ' + school(s.registered) + '입니다.'
    : '등록한 곳이 없습니다.'
  const line =
    outcome +
    (regular
      ? ' 이제 가족의 다음 봄을 정할 시간입니다.'
      : s.offers.length
        ? ' 수시 합격 이력이 있어 정시 원서 창은 열리지 않습니다.'
        : ' 1월 정시 지원이 가능합니다.')
  show({ place: 0, who: 'self' }, '마감 날 저녁', line)
  write(
    header('충원 마감', regular ? '정시 일정을 마쳤다' : '수시 일정을 마쳤다') +
      noteBox('합격 통지 ' + s.offers.length + '건 · ' + outcome, 'tip') +
      (s.outcomes.some((r) => r.wait && !r.call)
        ? noteBox('마지막 예비 순번은 끝내 돌아오지 않았다.')
        : '') +
      btn(
        regular ? '2월 마지막 일정' : '12월 가족 달력으로',
        () => done(regular ? 'additional' : null),
        'gold primary wide',
      ),
  )
}
function endChoice() {
  const id = s.registered,
    c = colleges[id],
    cost = c ? offerCosts(s, c) : null,
    showRetry = year(s) === 9
  const preference = c && c.field === mainTrack(s)
  const words = c
    ? preference
      ? '“나 이 수업을 들어 보고 싶다고 했던 거 기억나?”'
      : '“가 보긴 하고 싶어. 그 안에서 내 길을 또 찾아봐도 되지?”'
    : s.스트레스 > 55
      ? '“다시 같은 한 해를 보낼 수 있을지 모르겠어.”'
      : '“다른 길도 조금 더 알아보고 싶어.”'
  const scene = { place: c ? 35 : 6, who: 'self', mood: preference ? 'cheer' : 'kids' }
  show(scene, s.name + '의 다음 봄', words)
  let summary = ''
  if (c) {
    const loan = Math.max(0, cost.total - s.현금)
    summary = noteBox(
      field('가상 등록금', cost.fee + '만') +
        field(cost.local ? '통학 준비' : '타지 정착비', cost.travel + '만') +
        field('게임 속 장학 지원', cost.aid + '만') +
        field('실제 필요한 돈', cost.total + '만') +
        (loan ? '생활 적자 포함 ' + loan + '만 원을 빌려야 합니다.' : ''),
      'post',
    )
  }
  const conclude = (target) => {
    if (!enroll(s, target)) return
    chime([392, 523, 587, 659, 784], true)
    render()
  }
  write(
    header('2월　/　마지막 가족회의', c ? c.title : '진학을 잠시 멈춘 겨울') +
      balanceLine() +
      summary +
      noteBox(
        '아이의 관심은 ' +
          trackText(s) +
          ' · ' +
          s.credits +
          '학점<br>들어준 바람 ' +
          s.pledges +
          '번 · 어긴 약속 ' +
          s.broken +
          '번',
        'tip',
      ) +
      stack(
        (c
          ? btn(
              '여기로 입학하기',
              () =>
                ask(
                  c.title + ' 입학',
                  '첫 학기 준비금 ' +
                    cost.total +
                    '만 원을 정산합니다. 부족하면 대출로 충당합니다. 이번 가족의 이야기가 끝납니다.',
                  () => conclude(id),
                  '입학 결정',
                ),
              'gold primary',
            )
          : '') +
          (showRetry ? btn('재수 방법 살펴보기', () => done('retake'), 'mint') : '') +
          btn(
            '진학하지 않고 다른 길 선택',
            () =>
              ask(
                '새로운 봄',
                '이 가족은 대학 진학을 내려놓고 아이가 고른 다른 길로 나아갑니다.' +
                  (c ? ' 현재 등록도 포기합니다.' : ''),
                () => conclude(-1),
                '다른 길로',
              ),
            'pale',
          ),
      ),
  )
}
function retakeView() {
  show(
    { place: 12, who: 'self' },
    s.name,
    '“동기들이 새내기 모임 사진 올리겠지? 내가 해 볼 수 있는 만큼 계획을 짜 보자.”',
  )
  write(
    header('두 번째 3월　/　한 번의 재도전', '어디에서 다시 시작할까?') +
      balanceLine() +
      noteBox(
        '고교 6학기 기록은 유지되고 모평과 수능, 원서는 새로 시작합니다. 3월~12월 열 달 간 추가 비용이 듭니다.',
        'post',
      ) +
      stack(
        repeatOptions
          .map(({ title, fee, info }, mode) =>
            btn(
              title +
                ' · 월 ' +
                fee +
                '만<small>' +
                info +
                '<br>열 달 ' +
                (fee * 10).toLocaleString('ko-KR') +
                '만 원</small>',
              () => {
                ask(
                  title + ' 결정',
                  '현재 등록한 학교가 있다면 포기합니다. 매월 생활비와 선택한 수업료가 별도로 들고, 부족분은 가계 적자로 이월됩니다.',
                  () => {
                    startRetake(s, mode)
                    issueMonth(s)
                    render()
                  },
                  '다시 시작',
                )
              },
              'option',
            ),
          )
          .join('') + btn('가족회의로', () => done('end'), 'pale'),
      ),
  )
}

function archiveStory(r) {
  const m = r.metrics
  return (
    noteBox('<b>' + r.title + '</b><br>' + r.description, 'post') +
    '<div class="entry">' +
    albumImage(r.place) +
    '<div><h3>' +
    r.headline +
    '</h3><p>' +
    r.body +
    '</p></div></div>' +
    '<h3>' +
    endings[r.tie][0] +
    '</h3><p>' +
    endings[r.tie][1] +
    '</p><p>' +
    r.duo +
    '</p>' +
    (r.quote ? noteBox(r.quote, 'post') : '') +
    (r.signature ? noteBox(r.signature, 'tip') : '') +
    (r.chosen ? noteBox(r.chosen, 'post') : '') +
    '<details><summary>냉장고 속 자석</summary>' +
    keepsakesPanel(r.keepsakes || []) +
    '</details><details><summary>열 해의 흔적과 잔액</summary>' +
    tracePanel(r) +
    '</details>' +
    r.memories
      .map(
        (v) =>
          '<div class="entry">' +
          albumImage(v.place) +
          '<div><small>' +
          v.stamp +
          '</small><br><b>' +
          v.title +
          '</b><p>' +
          v.body +
          '</p></div></div>',
      )
      .join('')
  )
}
function tracePanel(r) {
  const m = r.metrics
  return noteBox(
    '<div class="stats3">' +
      meter('나와 신뢰', m.self) +
      meter('배우자와 신뢰', m.partner) +
      meter('부부', m.bond) +
      meter('스트레스', m.stress, 'hot') +
      meter('피로', m.tired, 'hot') +
      meter('성실', m.steady) +
      meter('열정', m.spirit, 'sun') +
      '</div><p class="sub">기록한 달 전체 40%, 마지막 24개월 32%, 지금 28%의 비중입니다. 집에서 겪은 일과 약속 이력도 함께 봅니다.</p>' +
      yearChart(r.years || []) +
      (r.money
        ? field('남은 현금 · 보증금', r.money.cash + ' · ' + r.money.deposit + '만') +
          field('대출 · 부족분', r.money.debt + '만') +
          field('부업으로 번 돈', r.money.extra + '만') +
          field('수업과 전형료', r.money.lessons + '만')
        : '') +
      (r.trait
        ? '<p>' +
          r.trait +
          '</p><small>취향을 나타내는 네 글자는 게임용 비유입니다. 실제 적성 검사와는 관련이 없습니다.</small>'
        : ''),
  )
}
function endingView(part = 0) {
  const r = s.end
  if (!preview && !r.archived) {
    r.archived = true
    const old = read(archiveKey, []).filter((o) => o.runId !== r.runId)
    put(archiveKey, [r, ...old].slice(0, 12))
    save()
  }
  if (part === 0) {
    show({ place: r.id >= 0 ? 35 : 6, who: 'grad' }, s.name + '의 봄', r.description, '', {
      date: '졸업하는 날',
    })
    const last = r.memories[0]
    write(
      header('첫 번째 편지　/　3월', r.title) +
        noteBox(r.signature, 'post') +
        (s.sample === 'letters' ? noteBox('비교 사례 · ' + exampleLetters[s.example][1], 'tip') : '') +
        (last
          ? '<div class="entry">' +
            albumImage(last.place) +
            '<div><small>' +
            last.stamp +
            '</small><p>' +
            last.body +
            '</p></div></div>'
          : '') +
        (r.cost
          ? noteBox(
              field('첫 학기 준비금', r.cost.total + '만 원') +
                (r.loan ? field('추가로 빌린 돈', r.loan + '만 원') : ''),
            )
          : '') +
        btn('몇 해 뒤의 소식', () => endingView(1), 'gold primary wide'),
    )
  } else if (part === 1) {
    show({ place: r.place, who: 'later' }, '어른이 된 ' + s.name, r.body, '', { date: '몇 해 뒤' })
    write(
      header('두 번째 편지　/　내가 고른 일', r.headline) +
        noteBox(r.echo, 'post') +
        (r.chosen ? noteBox(r.chosen, 'tip') : '') +
        btn('부모에게 안부를 묻다', () => endingView(2), 'gold primary wide') +
        btn('첫 편지로', () => endingView(0), 'text wide'),
    )
  } else {
    show(
      {
        place: 0,
        turn: s.turn + 1,
        who: 'parents',
        upset: ['distance', 'uneven', 'repair'].includes(r.tie),
      },
      '부부의 저녁',
      r.duo,
      '',
      { date: '또 한 번의 봄' },
    )
    write(
      header('세 번째 편지　/　우리 집', endings[r.tie][0]) +
        '<p>' +
        endings[r.tie][1] +
        '</p>' +
        (r.quote ? noteBox(r.quote, 'post') : '') +
        noteBox('<b>' + r.title + '</b><br>' + r.headline, 'tip') +
        row(
          btn('추억 펼치기', () => modal('세 통의 편지', archiveStory(r)), 'mint') +
            btn('처음으로', home, 'gold primary'),
        ) +
        (!preview && sameBeginning(r, springStories[0])
          ? btn('두 갈래와 내 결말 비교', () => springCompare(r), 'mint wide')
          : '') +
        (s.sample === 'letters'
          ? btn('다른 결말과 비교하기', examples, 'gold wide')
          : !preview && read(archiveKey, []).length > 1
            ? btn('졸업 앨범에서 비교', albumView, 'wide')
            : '') +
        '<details open><summary>이야기에 남은 일들</summary>' +
        tracePanel(r) +
        '</details>' +
        btn('앞 편지로', () => endingView(1), 'text wide') +
        '<p class="sub">' +
        (preview
          ? '체험은 졸업 앨범에 남지 않습니다.'
          : '졸업 앨범에 이 이야기와 세 장의 기억을 남겼습니다.') +
        '</p>',
    )
  }
}

function recommendView() {
  const cards = colleges.filter((c) => c.recommended),
    scene = { place: 5, who: 'teacher' }
  show(
    scene,
    '학교 진학부',
    '“교과 추천을 신청할 학생은 내부 기한을 놓치지 마세요. 대학에 낼 원서는 9월에 다시 선택합니다.”',
  )
  write(
    header('교내 절차　/　이 학교의 가상 기준', '학교장 추천 희망표') +
      noteBox(
        '이 학교는 1개 대학을 추천합니다. 이번에는 4학기 평균 75점 이상이면 추천할 자리가 있어요. 내 평균 ' +
          round(averageRecords(s)) +
          '점.',
        'post',
      ) +
      stack(
        cards
          .map((c) =>
            btn(
              c.title + '<small>' + rules[c.min] + '</small>',
              () => {
                const ok = averageRecords(s) >= 75
                if (ok) s.recommendations.push(c.school)
                complete(
                  '학교장 추천',
                  ok
                    ? c.school + ' 추천 명단에 올랐다. 실제 지원 여부는 원서 접수 때 정한다.'
                    : '교내 기준에 미치지 못했다. 다른 대학의 일반 교과나 종합, 정시 지원은 그대로 가능하다.',
                  '',
                  scene,
                )
              },
              'option',
            ),
          )
          .join('') + btn('이번엔 신청하지 않기', () => done(), 'pale'),
      ) +
      '<p class="sub">이 인원·기준은 게임 속 학교의 설정입니다. 지역인재와는 신청 조건이 다릅니다.</p>',
  )
}
function shortlistView() {
  const entries = s.picks.filter((id) => hasInterview(colleges[id]))
  show(
    { place: 1, who: 'self' },
    s.name,
    '“내 기록에 있는 이야기부터 찾아볼게. 실험실에서 그날 엄청 더웠는데.”',
  )
  write(
    header('학생부종합　/　서류 심사', '면접 안내가 온 곳') +
      entries
        .map((i) => {
          const next = eligibleForTest(s, i)
          return noteBox(
            '<b>' +
              colleges[i].title +
              '</b><br>' +
              (next ? '면접 안내 · 최종 결과는 수능 이후' : '서류 단계에서 마감'),
            next ? 'tip' : 'note',
          )
        })
        .join('') +
      '<small>서류형은 면접 없이 심사하므로 이 목록에는 나오지 않아요. 면접 일정과 최저는 대학마다 다릅니다.</small>' +
      btn('다음 일정', () => done(), 'gold primary wide'),
  )
}
function auditionView() {
  const scene = { place: 23, who: 'child', mood: 'focus' }
  const activity = s.picks.filter((i) => colleges[i].kind === '실기')
  const art = activity.some((i) => [16, 17, 35].includes(i))
  const reps = s.history.filter((r) => (art ? r.hobby === 5 : r.hobby === 3)).length
  const draw = (energy, practice, breaks) => {
    show(
      scene,
      '실기 대기실',
      art
        ? '“시작 부분은 연습했는데 마무리를 바꾸고 싶어. 몇 번 더 해 볼까?”'
        : '“몸을 풀고 나면 리듬은 오는데 너무 많이 하면 힘이 빠지더라.”',
      '',
      { still: true },
    )
    const focus = Math.min(3, practice) + (reps >= 6 ? 1 : 0)
    const finish = () => {
      const bonus = focus >= 3 && energy >= 2 ? 3 : focus >= 2 && energy >= 1 ? 1 : 0
      s.flags.audition = bonus
      complete(
        '무대에서 내려온 뒤',
        bonus === 3
          ? '처음과 끝이 매끄럽게 이어졌다. 긴장한 손끝까지 기억나는 날이다.'
          : '어떤 부분에서 힘을 아껴야 할지 알게 됐다. 마지막 동작까지 자기 힘으로 마쳤다.',
        '실전 보정 +' + bonus,
        { place: 23, who: 'child', mood: bonus === 3 ? 'cheer' : 'kids' },
      )
    }
    const left = 4 - practice - breaks
    write(
      header('실기　/　남은 준비 ' + left + '번', '연습과 호흡') +
        noteBox(
          field('지금 남은 힘', energy + ' / 6') +
            field('익숙한 동작', focus + ' / 4') +
            field('관련 취미를 한 달', reps + '개월'),
          'tip',
        ) +
        '<p>익숙한 동작 3칸, 남은 힘 2칸 이상이면 무대에서 안정적으로 마칠 수 있어요. 이전의 꾸준한 활동도 도움이 됩니다.</p>' +
        row(
          btn(
            '한 번 맞춰 보기',
            () => draw(energy - 1, practice + 1, breaks),
            'mint',
            !energy || !left,
          ) + btn('쉬면서 호흡', () => draw(Math.min(6, energy + 2), practice, breaks + 1), '', !left),
        ) +
        btn('실기 시작', finish, 'gold wide'),
    )
  }
  draw(s.피로 > 64 ? 2 : 4, 0, 0)
}
function additionalView(item) {
  const d = datesFor(s)
  if (s.admission !== '정시') return done('end')
  const registered = s.registered != null
  if (!item.deadline) {
    show(
      { place: 21, who: 'parents' },
      parents(s)[1],
      '“추가모집은 결원이 있는 곳만 열려. 발표 전까지 자리가 있을지도 몰라.”',
    )
    const proceed = () => {
      if (registered) {
        note(
          s,
          '정시 등록 포기',
          d.last + ' 16시 전, ' + colleges[s.registered].title + ' 등록을 포기했다.',
          21,
          true,
        )
        s.registered = null
      }
      item.deadline = true
      render()
    }
    write(
      header('정시 충원 등록 마감일　/　' + d.last, '오후 4시 전에 정할 일') +
        noteBox(
          registered
            ? '현재 ' +
                colleges[s.registered].title +
                '에 등록했습니다. 일반대 정시 등록을 유지하면 추가모집에는 지원할 수 없어요.'
            : '수시 합격 이력이 없고 정시에 등록하지 않아 추가모집을 확인할 수 있어요.',
          'post',
        ) +
        stack(
          btn(
            registered ? '등록을 지키고 가족회의로' : '추가모집을 넘기고 가족회의로',
            () => done('end'),
            'gold',
          ) +
            btn(
              registered ? '등록을 포기하고 공지 기다리기' : '추가모집 공지 기다리기',
              () =>
                registered
                  ? ask(
                      '정시 등록 포기',
                      '철회하면 되돌릴 수 없는 선택이에요. 등록 마감일 16시 전입니다. 추가모집 합격은 보장되지 않습니다.',
                      proceed,
                      '등록 포기',
                    )
                  : proceed(),
              'pale',
            ),
        ) +
        '<small>일반대만 등장합니다. 추가모집 결원은 정시 충원 마감 후 공개됩니다.</small>',
    )
    return
  }
  if (!canJoinExtra(s)) return done('end')
  show(
    { place: 1, who: 'self' },
    s.name,
    '“여긴 빈자리가 한 명이야. 붙으면 다닐 건지부터 생각해 보고 싶어.”',
  )
  write(
    header('추가모집　/　' + d.extra, '마지막으로 열린 자리') +
      noteBox(
        '가족이 한 장만 더 쓰기로 했다. 이 선택은 게임 속 가족의 사정입니다. 정시 환산을 쓰고 경쟁선은 다시 정해요.',
        'post',
      ) +
      stack(
        lastVacancies(s)
          .map((i) =>
            btn(
              colleges[i].title +
                '<small>환산 ' +
                regularScore(s, colleges[i]) +
                '점 · 전형료 4만 원</small>',
              () => {
                const a = extraResults(s, i)
                if (!a) return
                s.현금 -= 4
                s.costs.학비 += 4
                s.admission = '추가모집'
                s.offers = a.win ? [i] : []
                s.registered = a.win ? i : null
                s.outcomes = [a]
                complete(
                  colleges[i].title + ' ' + a.result,
                  '올해 추가모집 경쟁선은 ' +
                    a.cut +
                    '점. 내 환산점은 ' +
                    a.score +
                    '점이다. ' +
                    (a.win ? '등록 의사를 전했다.' : '이 해의 지원을 마쳤다.'),
                  '현금-4',
                  { place: 1, who: 'self', mood: a.win ? 'cheer' : 'kids' },
                  'end',
                )
              },
              'option',
            ),
          )
          .join('') + btn('지원하지 않기', () => done('end'), 'pale'),
      ),
  )
}

// 특정 대학의 기출이 아닌 가상 협업 상황. 선택 뒤 질문도 함께 달라진다.
function winterStageView(item) {
  const id = s.regular.find((i) => regularType(colleges[i]) === '단계형')
  const score = s.winterFreeze[id],
    target = colleges[id]
  const scene = { who: 'teacher', place: 5, tag: '겨울 면접실' }
  if (!score.invited) {
    show(
      { place: 0, who: 'all', mood: 'quiet' },
      s.name,
      '“1단계는 여기까지래. 다른 군 발표도 같이 봐 줄 거지?”',
    )
    return write(
      header('정시 1단계　/　수능', target.title) +
        noteBox(field('수능 환산', score.test) + field('가상 1단계 통과선', score.threshold), 'post') +
        '<p>면접 대상에 들지 못했습니다. 다른 모집군 원서는 그대로 유효합니다.</p>' +
        btn('다른 발표 기다리기', () => done(), 'gold wide'),
    )
  }
  const out = () => {
    const q = item.position
    const lead = [
      '약속을 어긴 모둠원이 있다는 사실을 교사에게 알리겠다고 했군요.',
      '먼저 따로 이야기해 보겠다고 했군요.',
      '본인이 일단 빈자리를 맡겠다고 했군요.',
    ][q]
    show(
      scene,
      '면접위원',
      lead +
        ' “그 학생이 가족의 건강 문제로 결석했고 자세한 사정은 알리지 말아 달라고 해요. 내일이 마감이라면요?”',
    )
    const answers = [
      [
        '사생활은 지키고 각자 한 일과 필요한 조정만 상의합니다.',
        '누구와 어디까지 이야기해도 좋을지 물은 뒤 가능한 역할을 다시 나눴다.',
        96,
      ],
      [
        '친구의 사정을 먼저 모두에게 알리고 양해를 구합니다.',
        '친구가 어디까지 공개하길 원하는지 먼저 묻지 않은 점이 마음에 남았다.',
        57,
      ],
      [
        '제가 혼자 끝내고 아무에게도 말하지 않겠습니다.',
        '마감은 지킬 수 있지만 혼자 감당할 일과 평가의 공정성에 대한 질문을 더 받았다.',
        71,
      ],
    ]
    write(
      header('영세대 의예과　/　두 번째 질문', '말하지 말아 달라는데') +
        stack(
          answers
            .map(([a, line, n]) =>
              btn(
                a,
                () => {
                  s.flags.winterInterview = limit(n + [1, 4, 0][q])
                  complete(
                    '정시 면접을 나서며',
                    line + ' “끝나니까 한마디만 더 해 볼걸 싶네.”',
                    '면접 종료 · 2월 최종 발표',
                    { place: 28, who: 'self', mood: 'kids' },
                  )
                },
                'option',
              ),
            )
            .join(''),
        ),
    )
  }
  if (item.position != null) return out()
  show(
    scene,
    '면접위원',
    '“모둠 활동 마감이 내일입니다. 한 친구가 약속한 몫을 세 번 비웠어요. 다른 두 사람은 그 친구의 이름을 빼겠다고 합니다.”',
  )
  write(
    header('영세대 의예과　/　정시 1단계 통과', '첫 질문, 무엇부터 할까요?') +
      noteBox(
        '수능 ' + score.test + ' · 서류 ' + score.file + '<br>2단계 반영　수능 85% · 서류 10% · 면접 5%',
        'tip',
      ) +
      stack(
        [
          '교사에게 진행 상황을 먼저 전합니다.',
          '친구에게 먼저 무슨 일이 있는지 묻습니다.',
          '시간이 없으니 남은 일부터 맡습니다.',
        ]
          .map((a, i) =>
            btn(
              a,
              () => {
                item.position = i
                save()
                out()
              },
              'option',
            ),
          )
          .join(''),
      ) +
      '<small>수업 중 협업을 다룬 창작 상황입니다. 실제 면접의 문항이나 채점표와 무관합니다.</small>',
  )
}

function examples() {
  modal(
    '세 가족의 졸업 편지',
    noteBox(
      '아래는 결말을 비교하도록 만든 가상 기록입니다. 첫 두 집은 아이 성향과 전공이 같습니다. 가족의 생활은 어땠을까요?',
      'post',
    ) +
      stack(
        exampleLetters
          .map(([name, text], i) =>
            btn(
              name + '<small>' + text + '</small>',
              () => {
                preview = true
                view = 'game'
                s = exampleFamily(setup, i)
                render()
              },
              'option',
            ),
          )
          .join(''),
      ) +
      btn('다른 장면 보기', samples, 'text wide'),
  )
}
function yearChart(years) {
  if (!years?.length) return ''
  const lines = [
    ['trust', '신뢰', '#126758', ''],
    ['stress', '스트레스', '#b5363d', '5 3'],
    ['diligence', '성실', '#60459b', '2 2'],
  ]
  return (
    '<details><summary>학년별 신뢰 · 스트레스 · 성실</summary>' +
    drawHistory(years, lines) +
    '<p class="sub">월말 기록이 있는 달만 평균에 포함합니다. 졸업하는 해의 2월이나 아직 지나지 않은 달은 비어 있을 수 있어요.</p><table><thead><tr><th>학년</th><th>신뢰</th><th>스트레스</th><th>성실</th><th>부부</th></tr></thead><tbody>' +
    years
      .map(
        (r) =>
          '<tr><th>' +
          r.label +
          '</th><td>' +
          r.trust +
          '</td><td>' +
          r.stress +
          '</td><td>' +
          r.diligence +
          '</td><td>' +
          r.bond +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></details>'
  )
}
function drawHistory(years, lines) {
  const X = (i) => (years.length < 2 ? 182 : 30 + (i * 322) / (years.length - 1)),
    Y = (amount) => 115 - amount
  const chart = lines
    .map(([key, name, color, dash]) => {
      const data = years
        .flatMap((r, i) => (Number.isFinite(r[key]) ? [X(i) + ',' + Y(r[key])] : []))
        .join(' ')
      return (
        '<polyline points="' +
        data +
        '" fill="none" stroke="' +
        color +
        '" stroke-width="2.4" stroke-dasharray="' +
        dash +
        '"/>' +
        years
          .map((r, i) =>
            !Number.isFinite(r[key])
              ? ''
              : '<circle fill="' +
                color +
                '" cx="' +
                X(i) +
                '" cy="' +
                Y(r[key]) +
                '" r="2.9"><title>' +
                r.label +
                ' ' +
                name +
                ' ' +
                r[key] +
                '</title></circle>',
          )
          .join('')
      )
    })
    .join('')
  const grid = [0, 25, 50, 75, 100]
    .map(
      (x) =>
        '<text x="0" y="' +
        (Y(x) + 3) +
        '">' +
        x +
        '</text><line x1="26" x2="358" y1="' +
        Y(x) +
        '" y2="' +
        Y(x) +
        '" stroke="#d6c5a5"/>',
    )
    .join('')
  const labels = years
    .map((r, i) => '<text text-anchor="middle" x="' + X(i) + '" y="135">' + r.label + '</text>')
    .join('')
  const key = lines
    .map(
      ([k, name, color, dash]) =>
        '<b style="color:' +
        color +
        '">' +
        (dash ? (k === 'stress' ? '┄ ' : '··· ') : '━ ') +
        name +
        '</b>',
    )
    .join('　')
  return (
    '<div class="timeline">' +
    key +
    '<svg viewBox="0 0 376 145" width="100%" role="img" aria-label="학년별 월 평균. 세부 수치는 아래 표를 참조하세요.">' +
    grid +
    labels +
    chart +
    '</svg></div>'
  )
}
