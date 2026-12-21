'use strict'
// 미니게임은 조작 도중에 비용을 쓰지 않는다. 결과 확정 시에만 월간 기록에 한 번 반영한다.
function award(title, body, fx, scene, next = null, keep = false) {
  applyEffects(s, fx)
  note(s, title, body, scene.place, keep)
  complete(title, body, fx, scene, next, false)
}
function clinicView() {
  const booked = [1, 2, 3].includes(s.plan.lesson),
    week = s.flags.clinicNext ? '다음 주' : '이번 주'
  const scene = { place: 4, who: 'self', mood: 'quiet' }
  show(
    scene,
    '피부과 대기실',
    '“얼굴 얘기 다른 사람한테는 안 했으면 좋겠어. 선생님한텐 그냥 진료라고만 해 줘.”',
  )
  const hours = s.flags.clinicNext ? 2 : 0
  const plans = [
    [
      week + ' 수요일 17시',
      booked ? '수업 한 번 결석 · 수강료 유지' : '자습을 하루 접고 일찍 귀가',
      '현금-4 시간+2 부모시간+' + hours + ' 피로-4 신뢰+3',
      '진료가 끝난 뒤 함께 천천히 걸어왔다. 한 번으로 다 끝나진 않는다고 했다.',
    ],
    [
      week + ' 수요일 17시 + 보강',
      booked ? '다음 달 보강 3h · 이동비 1만' : '다음 달 미뤄 둔 자습 3h',
      '현금-' + (booked ? 5 : 4) + ' 시간+2 부모시간+' + hours + ' 성실+2 피로+3',
      '“다음 달에는 꼭 쉬는 시간도 남겨 줘.” 시간을 다시 잡아 달력에 옮겼다.',
    ],
    [
      week + ' 토요일 10시',
      '대기 포함 4h · 주말 일정 변경',
      '현금-4 시간+4 부모시간+' + (2 + hours) + ' 체력-3 자율+2',
      '앉아서 기다리는 사이 아이가 직접 물어보고 싶은 말을 메모했다.',
    ],
  ]
  write(
    header('일정 조율　/　' + week, '진료 예약과 빈자리') +
      noteBox(
        booked
          ? '수요일 17시부터 ' +
              lessons[s.plan.lesson].name +
              ' 수업. 토요일에는 가족이 함께 쉬기로 했다.'
          : '수요일 17시는 자습 시간. 토요일에는 함께 쉬기로 했다.',
        'post',
      ) +
      stack(
        plans
          .map(([t, small, fx, line], i) =>
            btn(
              t + '<small>' + small + ' · ' + fx.split(' ')[0].replace('현금-', '') + '만</small>',
              () => {
                if (i === 0 && booked) {
                  s.flags.missed = s.turn
                  s.flags.missedLesson = s.plan.lesson
                }
                if (i === 1) s.flags.follow = s.turn + 1
                queueKey(s, 'mirror', 1)
                award(
                  '진료를 마치고',
                  line + (booked && i === 0 ? ' 이번 달 수업은 한 회 쉬고 보강을 잡지 않았다.' : ''),
                  fx + ' 스트레스-4',
                  scene,
                  null,
                  true,
                )
              },
              'option',
            ),
          )
          .join(''),
      ) +
      balanceLine() +
      '<p class="sub">게임 속 시간과 비용입니다. 필수 진료 비용이 모자라면 다음 달로 이월합니다.</p>',
  )
}
function talkView() {
  const t = s.temper,
    what = t.reason ? '어디까지 알려지는 건지부터 설명해 줘.' : '애들이 다 알게 될까 봐 무서워.'
  const requests = t.reason
    ? ['학교에 확인할 범위를 적어 보자', '많이 놀랐겠다. 오늘은 말없이 걸을까?']
    : ['지금 얼마나 놀랐을지 상상이 안 가.', '다음번엔 누구에게 연락할지 정하자.']
  const steps = [
    [
      '친구 얘기는 나중에 해도 돼? 내 말도 들어볼 거야?',
      ['누구랑 있었는지부터 말해 봐.', '어디부터 이야기하고 싶어?'],
      1,
    ],
    [what, requests, 0],
    [
      t.order
        ? '또 그러면 어떻게 해야 할지 미리 정하고 싶어.'
        : '지금 여기서 다 결정하는 건 조금 부담돼.',
      ['학교 상담 일정을 같이 적어 보자.', '우선 연락할 한 사람만 정해 둘까?'],
      t.order ? 0 : 1,
    ],
  ]
  const scene = { place: 21, who: 'self', mood: 'quiet' }
  const draw = (i, aligned) => {
    if (i === steps.length) {
      queueKey(s, 'smokeHelp', 1)
      const reply =
        aligned >= 2
          ? '“같이 가 주면 좋겠어.” 아이가 먼저 학교 상담 이야기를 꺼냈다.'
          : '“내 얘기 언제 들어 줄 거야?” 한참 있다 사과하고 학교 선생님과 다음에 얘기할 자리를 마련했다.'
      return award(
        '학교에 다시 전화한 날',
        reply,
        aligned === 3
          ? '신뢰+7 스트레스-4 자율+2'
          : aligned === 2
            ? '신뢰+3 스트레스-2'
            : '스트레스+3 신뢰-1',
        scene,
        null,
        true,
      )
    }
    const [text, choices, best] = steps[i]
    show(scene, s.name, '“' + text + '”')
    write(
      header('가족 대화　/　' + (i + 1) + '번째 말', '지금 필요한 한마디') +
        noteBox(
          '아이의 말에서 지금 필요한 것을 찾아보세요. 짧은 대화를 마치면 학교와 상담 일정을 잡습니다.',
          'post',
        ) +
        stack(
          choices
            .map((answer, j) =>
              btn('“' + answer + '”', () => draw(i + 1, aligned + (best === j ? 1 : 0)), 'option'),
            )
            .join(''),
        ) +
        '<p class="sub">학교별 생활지도 절차와 상담 지원은 다릅니다. 학교 선생님과 상황을 확인하고 필요한 도움을 구할 수 있습니다.</p>',
    )
  }
  draw(0, 0)
}
function rideMap(q) {
  const rain = q.raining
  const house = (x, y, w, color, top, windows) => {
    let pane = ''
    for (let j = y + 6; j < 61; j += 10)
      for (let k = 5; k < w - 6; k += 10)
        pane += `<rect x="${x + k}" y="${j}" width="6" height="7" fill="${(j + k) % 4 === 1 ? '#ffd77b' : windows}"/>`
    return `<rect x="${x}" y="${y}" width="${w}" height="${72 - y}" fill="${color}"/><rect x="${x - 2}" y="${y - 4}" width="${w + 4}" height="5" fill="${top}"/>${pane}`
  }
  const trees = [5, 72, 184, 191, 266, 341]
    .map(
      (x) =>
        `<path d="M${x} 76 v-18" stroke="#57434d" stroke-width="4"/><path d="M${x - 8} 59v-9h4v-5h9v4h4v11h-4v4h-10v-5Z" fill="#406559"/><path d="M${x - 7} 57v-7h4v-4h7v4h-4v7Z" fill="#8baf67"/>`,
    )
    .join('')
  const drops = !rain
    ? ''
    : Array.from(
        { length: 47 },
        (_, i) =>
          `<path d="M${(i * 169) % 360} ${(i * 41) % 71} l-2 5" stroke="#fff" opacity=".56" stroke-width="1.5"/>`,
      ).join('')
  const showBus = q.driver === 2
  const car = showBus
    ? `<path fill="#e7a346" stroke="#43394c" stroke-width="2" d="M2 75H47V81H51V96H2Z"/><path fill="#fbe073" d="M4 77H44V90H4Z"/><path stroke="#486276" stroke-width="8" d="M7 82H13M16 82H22M25 82H31M35 82H43"/>`
    : `<path d="M1 96V85H7L12 79H31L37 85H45V88H49V96Z" fill="${q.driver ? '#efb655' : '#e5795a'}" stroke="#43394c" stroke-width="2"/><path d="M11 86L15 81H21V86ZM24 81H30L34 86H24Z" fill="#d8f0f3"/>`
  const carX = q.margin >= 0 ? 225 : Math.round(50 + (110 * q.deadline) / q.time)
  const positions = [
    ['하교', 43],
    ['식사', 138],
    ['별관', 302],
  ]
  const labels = positions
    .map(
      ([name, x], i) =>
        `<g transform="translate(${x} 7)"><rect x="-23" y="-2" width="46" height="21" rx="3" fill="${i === 1 && q.meal === 2 ? '#465370' : '#302c48'}"/><text text-anchor="middle" x="0" y="13" fill="#fff1bf" font-size="13" font-weight="700">${i === 1 && q.meal === 2 ? '간식' : name}</text></g>`,
    )
    .join('')
  const progress = q.margin >= 0 ? '#24745d' : '#aa3e3a'
  return `<div class="rideMap"><svg viewBox="0 0 360 106" role="img" aria-label="${q.bypass ? '우회 도로' : showBus ? '학원 셔틀' : '학교 앞 큰길'}로 가면 ${q.fmt} 도착" shape-rendering="crispEdges">
 <rect width="360" height="106" fill="${rain ? '#93adbd' : '#ffd28d'}"/>
 <path fill="${rain ? '#bbccd2' : '#ffe2ac'}" d="M0 24h70V19H108v-7h21v5h48v7h40v6h90v-5h40v-4h13v44H0Z"/>
 ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => house(i * 41 - 12, 38 - ((i * 11) % 20), 35, rain ? '#95a1b2' : '#cda197', '#ad8d96', rain ? '#bdd0d6' : '#f1be96')).join('')}
 ${house(13, 39, 56, '#f5ce8d', '#894253', '#648496')}
 <path d="M25 36v-4h8v-5h15v5h7v5" fill="#a55056"/><rect x="37" y="30" width="9" height="8" fill="#fff6cd"/>
 ${house(110, 46, 56, '#efd29c', '#783b50', '#8b6271')}
 <rect x="105" y="48" width="65" height="10" fill="#cc5a51"/>
 <path d="M109 53H168" stroke="#ffe5ac" stroke-dasharray="7 7" stroke-width="10"/>
 ${house(278, 31, 49, '#677994', '#38465f', '#accfe1')}
 <rect x="270" y="44" width="15" height="31" fill="#915261"/><rect x="271" y="45" width="12" height="26" fill="#f5b769"/>
 <rect x="0" y="72" width="360" height="34" fill="#57536a"/>
 <path d="M0 73H360" stroke="#e3d5bd" stroke-width="5"/><path d="M0 95H360" stroke="#e1c274" stroke-width="2" stroke-dasharray="15 8"/>
 <path d="M316 80H344" stroke="#faf4dc" stroke-width="18" stroke-dasharray="4 3"/>
 ${trees}<g transform="translate(${carX} 0)">${car}<path stroke="#fff5c7" stroke-width="4" d="M45 90h4"/><path stroke="#322e46" stroke-width="8" d="M8 96h9M35 96h9"/><path stroke="#c2c5cd" stroke-width="4" d="M10 96h5M37 96h5"/></g>
 ${drops}${labels}
 </svg><div class="ruler" aria-hidden="true"><span style="flex-basis:${(100 * q.ride) / 60}%"></span><span style="flex-basis:${(100 * q.eating) / 60}%"></span><span style="flex-basis:${(100 * q.walk) / 60}%"></span><b style="left:calc(${(q.deadline / 60) * 100}% - 2px);background:${progress}"></b></div>
 <div class="space"><small>이동 ${q.ride}분 · 식사 ${q.eating}분 · 도보 4분</small><b style="color:${progress}">${q.fmt}</b></div></div>`
}
function routeView() {
  const scene = { place: 7, who: 'self' }
  const draw = (mode, meal, late, detour = false, still = true) => {
    const q = pickupPlan(s, mode, meal, late, detour)
    show(
      scene,
      s.name + '의 문자',
      '“17시 하교! 수업은 17시 30분, 별관까지 마지막 4분은 걸어가야 해.”',
      '<div class="paperMini">' +
        towns[s.area][0] +
        '　' +
        (q.raining ? '비가 와서 큰길은 4분 더 걸려요.' : '학교 앞 큰길이 한산합니다.') +
        '</div>',
      { still },
    )
    const modeBtns = q.modes
      .map(([label, n], i) =>
        btn(
          label + '<small>' + n + '분</small>',
          () => draw(i, meal, late, i !== 2 && q.bypass),
          mode === i ? 'on' : '',
          i === 1 && s.partner.hours - s.extra.동반시간 < 2,
        ),
      )
      .join('')
    const foodBtns = q.meals
      .map(([label, n], i) =>
        btn(
          label + '<small>' + (n ? n + '분' : '지금은 간식') + '</small>',
          () => draw(mode, i, late, q.bypass),
          meal === i ? 'on' : '',
        ),
      )
      .join('')
    write(
      header('라이딩 퍼즐　/　17시 출발', '30분 안에 도착할까?') +
        rideMap(q) +
        '<div class="three">' +
        modeBtns +
        '</div>' +
        (mode === 2
          ? '<p class="sub">셔틀은 정해진 노선으로만 달립니다.</p>'
          : btn(
              q.bypass
                ? '큰길로 돌아가기'
                : '우회 도로 · ' + (q.raining ? 8 : 4) + '분 단축, 1만 원 추가',
              () => draw(mode, meal, late, !q.bypass),
              'text wide',
            )) +
        '<div class="three">' +
        foodBtns +
        '</div>' +
        noteBox(
          field('도착 예상', q.fmt + ' · ' + q.cost + '만 원') +
            field('입실 마감', late ? '18:00' : '17:30') +
            field(q.margin >= 0 ? '남은 시간' : '늦는 시간', Math.abs(q.margin) + '분'),
          q.margin >= 0 ? 'tip' : 'alert',
        ) +
        (q.reason ? noteBox(q.reason, 'alert') : '') +
        row(
          btn(late ? '원래 반으로' : '늦은 반 문의', () => draw(mode, meal, !late, q.bypass), 'pale') +
            btn(
              '일정 확정',
              () => {
                s.plan.drive = mode
                award('별관에 도착한 시각', q.fmt + '. ' + q.result, q.fx, {
                  place: meal === 1 ? 14 : 7,
                  who: 'self',
                  mood: q.margin >= 0 ? 'cheer' : 'kids',
                })
              },
              'gold',
              !!q.reason,
            ),
        ) +
        '<p class="sub">오늘은 체험 수업입니다. 다음 달력에도 쓸 이동 수단은 나중에 바꿀 수 있어요. 늦은 반은 저녁 시간을 더 씁니다.</p>' +
        (s.현금 < 4
          ? btn(
              '이번엔 체험만 쉬고 집에 가기',
              () =>
                award(
                  '학원 앞 길을 익혔다',
                  '오늘은 집에서 쉬고 학교 질문 시간을 알아보기로 했다.',
                  '피로-3 신뢰+1',
                  { place: 7, who: 'self' },
                ),
              'mint wide',
            )
          : ''),
    )
  }
  draw(0, 0, false, false, false)
}

function rubricView() {
  const senior = year(s) > 6,
    scene = { place: 2, who: 'teacher' }
  const clues = senior
    ? ['자료의 출처', '수치 비교', '일반화의 한계']
    : ['구체적인 장면', '자기 해석', '친구 질문에 답하기']
  const answers = senior
    ? [
        ['우리 반 29명 익명 설문 · 4월 2일', 0],
        ['셔틀 12명, 도보 9명, 기타 8명', 1],
        ['다른 학년의 통학 방식은 더 살펴야 한다', 2],
        ['우리 학교는 다 셔틀을 탄다', -1],
        ['분홍색과 보라색 그래프', -1],
        ['어디서 본 표에서 절반이 넘었다', -1],
      ]
    : [
        ['마지막 쪽에서 주인공은 편지를 접었다', 0],
        ['나는 미안하다는 말이 아직 어렵다고 읽었다', 1],
        ['왜냐고? 문을 두 번 두드리고 물러났잖아', 2],
        ['제목을 네 가지 색깔로 칠했다', -1],
        ['뒷표지 해설을 그대로 읽었다', -1],
        ['무슨 질문이든 답을 미리 외워 뒀다', -1],
      ]
  const cards = answers
    .map((a, i) => ({ ...{ text: a[0], type: a[1] }, order: roll(s, 'rubric' + i) }))
    .sort((a, b) => a.order - b.order)
  const title = senior ? '우리 반은 어떻게 등교할까?' : '소설 한 편, 나만의 해석'
  const draw = (chosen, still = false) => {
    show(
      scene,
      '교실　·　' + s.name + '의 시점',
      '“선생님이 나눠 준 채점표가 여기 있어. 준비한 말 중에 세 개만 골라야 해.”',
      '',
      { still },
    )
    write(
      header((senior ? '고2 사회' : '중2 국어') + '　/　수업 중 발표', title) +
        noteBox('<b>채점 기준</b><br>' + clues.join('　·　'), 'post') +
        stack(
          cards
            .map((card, i) =>
              btn(
                (chosen.includes(i) ? '✓ ' : '') + card.text,
                () => draw(chosen.includes(i) ? chosen.filter((j) => j !== i) : [...chosen, i], true),
                chosen.includes(i) ? 'on option' : 'option',
                !chosen.includes(i) && chosen.length >= 3,
              ),
            )
            .join(''),
        ) +
        btn(
          '발표하기　' + chosen.length + ' / 3',
          () => {
            const match = chosen.map((j) => cards[j].type),
              miss = clues.filter((v, i) => !match.includes(i)),
              n = 3 - miss.length
            if (senior) {
              s.portfolio += n * 0.33
              s.flags.presentation = n
            }
            award(
              title,
              (n === 3
                ? '“제시된 기준 세 가지를 모두 보여 줬네요.”'
                : '선생님이 ‘' + miss.join(' · ') + '’ 옆에 연필로 동그라미를 쳤다.') +
                (senior
                  ? ' 이번 학기 사회 수행에 기록했다.'
                  : ' 다음엔 내 말로 한 문장을 더 해 보겠단다.'),
              '표현+' + Math.max(n, 1) + ' 성실+2' + (n >= 2 ? ' 열정+3' : ''),
              { ...scene, mood: n === 3 ? 'cheer' : 'kids' },
              null,
              true,
            )
          },
          'gold primary wide',
          chosen.length !== 3,
        ),
    )
  }
  draw([])
}
function experimentView() {
  const scene = { place: 11, who: 'child', mood: 'focus' }
  const parts = [
    [
      '변인 통제',
      '두 컵에서 단열재만 다르게 하려면?',
      ['시작 온도와 물의 양을 맞춘다', '같은 컵을 쓰되 물의 양을 바꾼다', '한쪽에만 뚜껑을 닫는다'],
      3,
      '물의 양과 시작 온도, 뚜껑 상태를 같게 해야 비교할 수 있다.',
    ],
    [
      '표와 단위',
      '3분 간격으로 온도를 쟀다. 가로축과 세로축은?',
      ['시간(분) · 온도(℃)', '회차 · 컵의 색', '온도(℃) · 시간(분)'],
      3,
      '시간에 따른 온도 변화라서 가로축에 시간, 세로축에 온도를 썼다.',
    ],
    [
      '해석과 한계',
      '6분에만 A의 온도가 급하게 떨어졌다. 친구가 그때 뚜껑을 열었다.',
      [
        '원자료와 상황을 남기고 재측정한다',
        '6분 값을 3분과 9분 사이로 덮어쓴다',
        'A의 단열재는 항상 열을 더 빨리 잃는다',
      ],
      4,
      '이상값도 원래 기록에 남긴다. 뚜껑이 열린 조건의 영향을 따로 확인해야 한다.',
    ],
  ]
  const draw = (i, score, feedback) => {
    if (i >= 3) {
      const data = labComponents(s, score),
        { mid, oral } = data,
        weighted = labTotal(data, 80)
      const report = feedback.map((line) => '<p>' + line + '</p>').join('')
      show(
        { ...scene, mood: score >= 7 ? 'cheer' : 'kids' },
        '실험 점수를 받은 날',
        '“아, 점수가 이렇게 합쳐지는 거구나. 틀린 데는 연필로 써 둘래.”',
      )
      write(
        header('평가 계획　/　가상의 1학기 통합과학', '기말이 80점이면 ' + weighted + '점') +
          noteBox(
            field('중간 ' + mid + ' × 30%', round(mid * 0.3)) +
              field('기말 가정 80 × 30%', 24) +
              field('구술 ' + oral + '/10 × 20%', oral * 2) +
              field('실험 ' + score + '/10 × 20%', score * 2),
            'tip',
          ) +
          '<small>기말 점수는 예시예요. 7월 성적표에는 실제 게임 속 기말 성적을 반영합니다.</small>' +
          report +
          btn(
            '실험 노트 보관',
            () => {
              s.flags.labReport = data
              s.portfolio += score * 0.17
              award(
                '단열재 실험 기록',
                '실험 수행 ' +
                  score +
                  '/10점. 실험 1점은 학기 성적 2점이다. 다음에 비슷한 질문을 받으면 어떤 조건을 바꿨는지 설명할 수 있다.',
                score >= 7 ? '성실+2 열정+3' : '자율+2',
                scene,
                null,
                true,
              )
            },
            'gold wide',
          ),
      )
      return
    }
    const [name, q, options, points, why] = parts[i]
    show(scene, s.name + '의 실험 노트', q)
    const order = [0, 1, 2].sort((a, b) => roll(s, 'exp' + i + a) - roll(s, 'exp' + i + b))
    write(
      header('수행평가　/　' + (i + 1) + ' 단계 · ' + points + '점', name) +
        noteBox(
          '<table><tr><th>경과</th><td>0분</td><td>3분</td><td>6분</td><td>9분</td></tr><tr><th>A (℃)</th><td>80</td><td>76</td><td>61</td><td>60</td></tr><tr><th>B (℃)</th><td>80</td><td>74</td><td>69</td><td>65</td></tr></table>',
          'post',
        ) +
        stack(
          order
            .map((j) =>
              btn(
                options[j],
                () =>
                  draw(i + 1, score + (j === 0 ? points : 0), [
                    ...feedback,
                    (j === 0 ? '✓ ' : '△ ') + why,
                  ]),
                'option',
              ),
            )
            .join(''),
        ) +
        '<p class="sub">수업 시간 · 개인 기록지. 실험 점수 10점 중 변인 3점, 표와 단위 3점, 해석 4점입니다.</p>',
    )
  }
  draw(0, 0, [])
}
function rushView() {
  const dorm = s.repeatMode === 3 && monthInSchool(s) < 10
  const scene = { place: 3, who: 'self', tag: '토요일 현강 · 접수 1분 전' }
  show(
    scene,
    '우리 집 단체방',
    dorm
      ? '“기숙사 특강도 신청이 따로야. 오답반에 자리가 하나 났대!”'
      : '“수학 오답반이 딱 한 자리 남았대! 오후에는 친구랑 약속했어.”',
  )
  const drive = dorm ? '기숙 프로그램에 포함' : '월 54만 원 · 학원가 편도 ' + towns[s.area][3] + '분'
  write(
    header('미니게임　/　온라인 수강 신청', '현강 접수 광클') +
      noteBox(
        '<b>토요일 오전 · 오답반</b><br>' +
          drive +
          '<br><small>접수 뒤 수강 여부는 가족이 정해요.</small>',
        'post',
      ) +
      '<p>3초 뒤 문이 열립니다. 원하는 반을 찾고 <b>수강 신청 → 접수 확정</b>까지 5초 안에 누르세요. 다른 반을 누르면 시간이 줄어요.</p>' +
      stack(
        btn('광클 시작', () => runRush(true), 'gold primary') +
          btn('시간 제한 없이 접수', () => runRush(false), 'mint') +
          btn('지금 일정 유지', () => done(), 'pale'),
      ) +
      '<small>키보드는 숫자 1~4로 반을 고르고 Enter로 신청과 확정을 합니다. 시간 제한 없이도 같은 보상을 받을 수 있어요.</small>',
  )
}
// 배경 탭으로 가거나 수첩을 읽는 동안은 반응 시간에서 뺀다.
function miniClock() {
  let pausedAt = null,
    skipped = 0
  function sync() {
    const hide = document.hidden || $('pop').open
    if (hide && pausedAt === null) pausedAt = performance.now()
    else if (!hide && pausedAt !== null) {
      skipped += performance.now() - pausedAt
      pausedAt = null
    }
  }
  return {
    sync,
    now: () => {
      sync()
      return (pausedAt ?? performance.now()) - skipped
    },
  }
}
document.addEventListener('visibilitychange', () => miniRun?.clock?.sync())
document.getElementById('pop').addEventListener('close', () => miniRun?.clock?.sync())
function runRush(timed) {
  const list = [
    '토요일 오전 · 오답반',
    '토요일 오후 · 오답반',
    '일요일 오전 · 오답반',
    '토요일 오전 · 개념반',
  ]
  const order = [0, 1, 2, 3].sort((a, b) => roll(s, 'class' + a) - roll(s, 'class' + b))
  const scene = { place: 1, who: 'self', tag: '현강 접수창' }
  show(
    scene,
    '접수 도우미',
    '토요일 오전 · 오답반을 찾아주세요. 신청과 확정까지 마쳐야 자리가 납니다.',
    '',
    { view: 'race', still: true },
  )
  const clock = miniClock(),
    start = clock.now() + (timed ? 3000 : 0)
  let step = 0,
    penalty = 0,
    last = -1
  const remain = () => start + 5000 - clock.now() - penalty
  const ready = () => clock.now() >= start
  function finish(ok) {
    if (view !== 'race') return
    miniRun = null
    chime(ok ? [523, 659, 784] : [392, 311], true)
    rushResult(ok)
  }
  function attempt(i) {
    if (!ready() || view !== 'race') return
    if (timed && remain() <= 0) return finish(false)
    if (!step && i !== 0) {
      penalty += 700
      $('feedback').textContent = timed
        ? '다른 반입니다. 0.7초 차감'
        : '다른 반입니다. 오전 오답반을 찾아보세요.'
      return
    }
    if (++step === 3) return finish(true)
    chime([590 + step * 80])
    draw()
  }
  function draw() {
    const body = step
      ? btn(step === 1 ? '수강 신청' : '접수 확정', () => attempt(0), 'gold wide primary')
      : '<div class="two" id="lecture">' +
        order.map((i, k) => btn(k + 1 + '. ' + list[i], () => attempt(i), '', !ready())).join('') +
        '</div>'
    write(
      header('실시간 접수　/　정원 1명', '토요일 오전 · 오답반') +
        '<div id="counter" class="clock" aria-live="off">' +
        (timed ? '3' : '접수 중') +
        '</div>' +
        '<div id="feedback" class="result">' +
        (step === 1
          ? '오전 오답반 · 자리 선택 완료'
          : step === 2
            ? '신청서 전송 완료 · 확정 대기'
            : ready()
              ? '지금 접수하세요.'
              : '열릴 때까지 기다려 주세요.') +
        '</div>' +
        body +
        btn('대기 신청으로', () => finish(false), 'text wide'),
    )
    if (timed) update()
  }
  function update() {
    if (view !== 'race') return
    const n = remain(),
      left = Math.ceil(n / 100) / 10
    if (n <= 0) return finish(false)
    const counter = $('counter')
    if (ready()) {
      if ($('lecture')?.querySelector('button:disabled')) {
        $('lecture')
          .querySelectorAll('button')
          .forEach((b) => (b.disabled = false))
        $('feedback').textContent = '지금 접수하세요.'
        chime([880])
      }
      counter.className = 'clock green'
      counter.textContent = left.toFixed(1) + '초'
    } else {
      const tick = Math.ceil((start - clock.now()) / 1000)
      if (tick !== last) {
        chime([440])
        last = tick
      }
      counter.textContent = tick
    }
  }
  miniRun = {
    type: 'rush',
    clock,
    key: (key) => {
      if (step && key === 'Enter') attempt(0)
      else if (!step && ['1', '2', '3', '4'].includes(key)) attempt(order[+key - 1])
    },
  }
  draw()
  if (timed) timer = setInterval(update, 32)
}
function rushResult(ok) {
  const number = 1 + Math.floor(roll(s, 'number') * 8),
    seat = ok || roll(s, 'waiting') < 0.52 - number * 0.035
  const dorm = s.repeatMode === 3 && monthInSchool(s) < 10
  const scene = { place: 3, who: 'child', mood: seat ? 'cheer' : 'kids' }
  show(
    scene,
    '학원 문자',
    ok
      ? '오전반 접수 성공. 수강 의사를 확인해 주세요.'
      : '대기 ' +
          number +
          '번입니다. ' +
          (seat ? '잠시 뒤 취소 자리가 났습니다.' : '이번 달에는 자리가 나지 않았습니다.'),
  )
  function choose(yes) {
    if (yes) {
      if (dorm) {
        s.examPractice += 0.7
        s.extra.시간 += 4
      } else {
        s.flags.classUntil = s.turn + 2
        s.plan.lesson = 3
        s.plan.subject = 1
      }
    }
    const label = yes
      ? dorm
        ? '기숙사 오답 특강을 예약했다.'
        : '이번 달부터 세 달간 현강을 선택할 수 있다. 수업료는 실제로 가는 달에만 지출한다.'
      : seat
        ? '자리를 다른 집에 넘기고 기존 수업을 이어 갔다.'
        : '학교에서 수학 선생님께 질문할 시간을 받았다.'
    award('토요일 오답반', label, yes ? '열정+3' : seat ? '자율+2' : '수학+1', scene)
  }
  write(
    header(ok ? '마감 전 접수' : '대기 ' + number + '번', seat ? '한 자리 잡았다!' : '대기 마감') +
      balanceLine() +
      stack(
        (seat
          ? btn(
              dorm ? '기숙 특강 참여 · 4h' : '현강 일정에 담기 · 월 54만',
              () => choose(true),
              'gold primary',
            )
          : '') + btn(seat ? '기존 일정 유지' : '교내 질문 시간 잡기', () => choose(false), 'mint'),
      ),
  )
}
document.addEventListener('keydown', (e) => {
  if (
    !miniRun?.key ||
    view !== 'race' ||
    $('pop').open ||
    e.repeat ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return
  if (['1', '2', '3', '4', 'Enter', ' '].includes(e.key)) {
    if ((miniRun.type === 'rush' && e.key === ' ') || (miniRun.type === 'pray' && e.key === 'Enter'))
      return
    e.preventDefault()
    miniRun.key(e.key)
  }
})

const prayers = [
  [
    '절에서 기도하기',
    18,
    '산사 마당에 어제 내린 낙엽이 그대로다. 발걸음을 멈추고 아이 이름을 떠올렸다.',
  ],
  [
    '성당에서 기도하기',
    19,
    '작은 촛불 앞에서 쥐고 있던 손을 폈다. 오늘 아침 잠이 덜 깬 아이 얼굴이 떠올랐다.',
  ],
  [
    '교회에서 기도하기',
    20,
    '예배당 창으로 햇살이 기울었다. 조용히 기도한 뒤, 돌아가서 해 줄 말을 골랐다.',
  ],
  [
    '집에서 편지 쓰기',
    21,
    '첫 공연 때 찍어 둔 사진을 꺼냈다. 빈 종이에 오래전 아이가 하던 말을 하나 적었다.',
  ],
]
function prayView() {
  const acted = s.actions.some((a) => a.key === 'luck')
  const luck = actions.find((a) => a.key === 'luck')
  show(
    { place: 12, who: 'parents' },
    parents(s)[1],
    '“수능 전에는 우리도 마음을 좀 가라앉히자. 당신은 어디가 좋겠어?”',
  )
  const reason = acted ? '' : actionReason(s, luck)
  write(
    header('수능 전　/　마음 가다듬기', '나의 조용한 아침') +
      noteBox(
        '10월 부모 행동 한 칸 · 4시간' +
          (acted ? ' 사용 중' : '') +
          '<br>어느 곳을 골라도 작은 행운과 마음의 여유를 얻습니다.',
        'post',
      ) +
      (reason ? noteBox(reason, 'alert') : '') +
      stack(
        prayers
          .map(([label], i) =>
            btn(
              label,
              () => {
                if (!acted && !parentAction(s, luck)) return
                s.flags.prayerOffered = true
                s.queue[0] = { kind: 'pray', site: i }
                save()
                calmView(i)
              },
              'option',
              !!reason,
            ),
          )
          .join('') + (acted ? '' : btn('지금은 넘어가기', () => done(), 'pale')),
      ) +
      (acted ? '' : '<p class="sub">이번 달 부모 행동 메뉴에서 다시 고를 수 있습니다.</p>'),
  )
}
function calmView(site) {
  const [name, place, line] = prayers[site],
    scene = { place, who: 'prayer' }
  show(scene, name, line)
  write(
    header('세 번의 호흡', '한 번은 나를 위해') +
      noteBox(
        '움직이는 표시가 초록색 구간에 들어올 때 버튼이나 스페이스 바를 누르세요. 세 번 중 몇 번 맞혀도 응원은 전해져요.',
      ) +
      stack(
        btn('호흡 맞추기', () => timingView(site), 'gold primary') +
          btn('시간제한 없이 한 줄씩', () => memoryView(site), 'mint'),
      ),
  )
}
function timingView(site) {
  const [name, place, line] = prayers[site],
    scene = { place, who: 'prayer' }
  show(scene, name, line, '', { view: 'race', still: true })
  const clock = miniClock()
  let hits = 0,
    turn = 0,
    zero = clock.now()
  const prompt = ['나도 잘하고 싶었어.', '여기까지 같이 왔구나.', '돌아오면 무슨 말부터 할까.']
  const value = () =>
    Math.min(
      100,
      Math.max(0, 50 - 49 * Math.cos(((clock.now() - zero) * Math.PI) / (1450 - turn * 130))),
    )
  const hit = () => {
    if (view !== 'race' || clock.now() - zero < 220) return
    const good = Math.abs(value() - 50) <= 15
    if (good) hits++
    chime(good ? [523, 783] : [392])
    turn++
    if (turn === 3) return prayerEnd(site, hits)
    zero = clock.now()
    $('repeat').textContent = prompt[turn]
    $('breaths').textContent = turn + ' / 3　·　' + (good ? '고른 숨' : '다음 숨은 천천히')
  }
  write(
    header('세 번의 호흡', '숨을 천천히 내쉬기') +
      '<div id="repeat" class="post">' +
      prompt[0] +
      '</div><div class="track"><b></b><i id="pin"></i></div><div id="breaths">0 / 3</div>' +
      btn('지금　·　Space', hit, 'gold primary wide') +
      btn('글로 마음 전하기', () => memoryView(site), 'text wide'),
  )
  miniRun = {
    type: 'pray',
    clock,
    key: (k) => {
      if (k === ' ') hit()
    },
  }
  timer = setInterval(() => {
    $('pin').style.left = 'calc(' + value() + '% - 3px)'
  }, 24)
}
function memoryView(site) {
  const [name, place, line] = prayers[site],
    scene = { place, who: 'prayer' }
  const parts = ['시험이 끝나고', '네가 먼저 묻기 전엔', '점수보다 네 얘기를 들을게.']
  const draw = (seq) => {
    show(scene, name, line, '', { still: true })
    write(
      header('우리 집의 한 줄', '응원의 문장을 이어요') +
        noteBox(seq.map((x) => parts[x]).join(' ') || '시간 → 약속 → 하고 싶은 말', 'post') +
        stack(
          [1, 2, 0]
            .map((i) => btn(parts[i], () => draw([...seq, i]), 'option', seq.includes(i)))
            .join(''),
        ) +
        row(
          btn('다시 쓰기', () => draw([]), 'pale wide') +
            btn(
              '전하기',
              () => prayerEnd(site, seq.filter((v, i) => v === i).length),
              'gold wide',
              seq.length < 3,
            ),
        ),
    )
  }
  draw([])
}
function prayerEnd(site, hits) {
  miniRun = null
  const [name, place] = prayers[site]
  const message =
    '“시험 끝나면 네 얘기부터 들을게.” 문자를 보낸 지 한참 만에 답이 왔다. “그럼 집에 올 때 붕어빵 좀.”'
  s.flags.prayerOffered = true
  award(
    name,
    message,
    '행운+' + (4 + hits * 2) + ' 예민-6 스트레스-3 신뢰+1',
    { place, who: 'prayer' },
    null,
    true,
  )
}
function examView() {
  const d = examDifficulty(s),
    scene = { place: 27, who: 'child', mood: 'focus', tag: '수능 시험장　·　2교시' }
  const needed = [3, 5, 7][d],
    marks = 3 + Math.floor(roll(s, 'answers') * 3)
  const c = s.성실 >= 73 ? 1 : 2
  const draw = (a, b, still) => {
    const last = 12 - a - b
    show(
      scene,
      s.name + '의 시점',
      '“수학 종료 12분 전. 답을 옮기고, 표시해 둔 문제와 수험번호도 다시 봐야 해.”',
      '',
      { still },
    )
    const alloc = (i, title, num, tip) =>
      noteBox(
        '<b>' +
          title +
          '</b><br><small>' +
          tip +
          '</small>' +
          row(
            btn('−', () => draw(i ? a : a - 1, i ? b - 1 : b, true), 'icon', num <= 0) +
              '<b style="text-align:center">' +
              num +
              '분</b>' +
              btn('＋', () => draw(i ? a : a + 1, i ? b + 1 : b, true), 'icon', last <= 0),
          ),
      )
    write(
      header('대학수학능력시험　/　남은 12분', '한 문제를 더 붙들까?') +
        alloc(
          0,
          '표시한 문제',
          a,
          [
            '식은 거의 끝났다. 적어도 3분.',
            '다시 읽고 풀려면 5분쯤.',
            '풀이가 낯설다. 7분은 걸릴 것 같다.',
          ][d],
        ) +
        alloc(1, '답안지에 옮겨 적기', b, '남은 ' + marks * 3 + '개. 1분에 세 개까지 정확히.') +
        noteBox(
          field('검토 시간', last + '분') +
            '<small>수험번호와 답 위치를 확인할 시간은 ' +
            c +
            '분쯤 필요하다.</small>',
          last >= c ? 'tip' : 'post',
        ) +
        btn(
          '시간 배분 확정',
          () => {
            const enough = b >= marks,
              reviewed = last >= c,
              solved = a >= needed
            const score = limit((enough ? 1 : -1) + (solved ? 0.5 : 0) + (reviewed ? 0.5 : 0), -1, 2)
            s.flags.examBonus = score
            s.sat = csat(s)
            const result =
              (enough ? '마지막 줄까지 답을 옮겼다. ' : '끝나기 직전 몇 칸이 미처 채워지지 않았다. ') +
              (solved ? '표시했던 문제의 풀이가 보였다. ' : '표시했던 문제는 끝까지 어려웠다. ') +
              (reviewed ? '수험번호도 한 번 더 확인했다.' : '종소리가 먼저 났다.')
            complete('시험장을 나서며', result + ' “일단 저녁부터 먹자.” 성적표는 12월에 받는다.', '', {
              place: 28,
              who: 'self',
              mood: 'kids',
            })
          },
          'gold primary wide',
        ) +
        '<small>시간 배분은 실전의 한 순간입니다. 이 선택 하나로 등급이 결정되지는 않아요.</small>',
    )
  }
  draw(4, 4, false)
}
function interviewView() {
  const memory = s.flags.experiment,
    from =
      memory === 'control'
        ? '조건을 맞춰 다시 측정했다.'
        : memory === 'explain'
          ? '보고서에 한계를 적고 개선 방법을 발표했다.'
          : '이상한 값이 나온 까닭을 따로 기록했다.'
  const scene = { place: 5, who: 'teacher', tag: '학생부종합 면접장' }
  const choices = [
    '일회성 값은 빼고 결론만 말했습니다.',
    '뚜껑이 열린 시점을 원자료에 적었습니다.',
    '단열재가 항상 같은 온도를 만든다고 봤습니다.',
  ]
  const follow = (first) => {
    show(scene, '면접위원', '“같은 실험을 다시 한다면 무엇을 바꾸고 싶나요?”')
    const detail = [
      '온도계를 바꾸고 물의 양도 다르게 하겠습니다.',
      '보고서에 사진을 더 크게 넣고 싶습니다.',
      '시작 온도를 맞추고 뚜껑을 닫은 채 반복해 보겠습니다.',
    ]
    write(
      header('질문 2　/　진로와 경험', '다시 한다면') +
        stack(
          detail
            .map((word, i) =>
              btn(
                word,
                () => {
                  const n = first + Number(i === 2)
                  s.flags.interview = n
                  complete(
                    '면접실 밖에서',
                    n === 2
                      ? '변인을 통제한 이유와 실패한 과정까지 자기 말로 설명했다.'
                      : '“처음 질문은 괜찮았는데, 다시 한다면이 어려웠어.” 다음에 할 말을 공책에 적었다.',
                    '설명한 근거 ' + n + ' / 2',
                    { place: 8, who: 'child', mood: n === 2 ? 'cheer' : 'kids' },
                  )
                },
                'option',
              ),
            )
            .join(''),
        ),
    )
  }
  show(scene, '면접위원', '“과학 실험에서 예상과 다른 값이 나왔네요. 그때 어떻게 기록했나요?”')
  write(
    header('학생부종합　/　질문 1', '기록에 남은 6분') +
      noteBox('고1 실험 노트 · ' + from, 'post') +
      stack(choices.map((word, i) => btn(word, () => follow(Number(i === 1)), 'option')).join('')),
  )
}
function essayView() {
  const scene = { place: 2, who: 'child', mood: 'focus', tag: '대학별 고사장' }
  const lines = [
    '다만 응답자는 한 반에 한정된다.',
    '따라서 전체 학교의 수요는 추가 조사가 필요하다.',
    '29명 가운데 12명이 셔틀을 이용했다.',
  ]
  const draw = (order) => {
    show(
      scene,
      s.name + '의 시점',
      '“위에 쓴 세 문장을 고쳐야 해. 근거와 주장 사이에 빠진 게 뭘까?”',
      '',
      { still: true },
    )
    write(
      header('논술　/　자료 해석', '자료 → 한계 → 결론') +
        noteBox(order.map((i) => lines[i]).join(' ') || '누른 순서대로 답안에 들어갑니다.', 'post') +
        stack(
          lines
            .map((word, i) => btn(word, () => draw([...order, i]), 'option', order.includes(i)))
            .join(''),
        ) +
        row(
          btn('지우기', () => draw(order.slice(0, -1)), 'pale wide', !order.length) +
            btn(
              '제출하기',
              () => {
                const n = Number(order[0] === 2) + Number(order[2] === 1)
                s.flags.essay = n
                complete(
                  '논술 답안',
                  '자료에서 알 수 있는 범위를 밝히고, 한 반의 사례를 학교 전체로 넓히기 전에 무엇을 더 알아봐야 할지 설명했다.',
                  '논리 연결 ' + n + ' / 2',
                  { place: 8, who: 'self', mood: n === 2 ? 'cheer' : 'kids' },
                )
              },
              'gold wide',
              order.length !== 3,
            ),
        ),
    )
  }
  draw([])
}

// 세 상자, 같은 평균. 나이가 들면 균등 분배에서 등차 관계와 가중평균으로 문제가 바뀐다.
function threeBoxes(s) {
  const x = 3 + Math.floor(roll(s, '상자의 수') * 3)
  if (year(s) < 4)
    return {
      x,
      title: '색연필을 공평하게',
      question:
        '색연필 ' + 3 * x + '자루를 세 상자에 똑같이 나눠 담으려고 해. 상자 하나에 몇 자루씩 넣을까?',
      hint: '합계가 ' + 3 * x + '가 될 때까지 세 상자에 한 자루씩 더해 봐.',
      contents: (k) => [k, k, k],
      goal: x * 3,
      unit: '자루',
      names: ['빨강', '노랑', '파랑'],
    }
  if (year(s) < 7)
    return {
      x,
      title: '어제, 오늘, 내일',
      question:
        '사흘 동안 총 ' +
        3 * x +
        '장을 읽을 거야. 오늘은 어제보다 한 장 더, 내일은 오늘보다 한 장 더. 오늘은 몇 장일까?',
      hint: '내일 한 장을 어제로 옮기면 똑같아져. 그래서 사흘치 합을 셋으로 나눴어.',
      contents: (k) => [k - 1, k, k + 1],
      goal: x * 3,
      unit: '장',
      names: ['어제', '오늘', '내일'],
    }
  return {
    x,
    title: '두 반을 합친 평균',
    question:
      '1반은 10명이고 2반은 20명이야. 2반이 평균 3점 더 높고 두 반을 합친 평균은 ' +
      (x + 2) +
      '점. 1반 평균은 몇 점일까?',
    hint: '10명씩 세 묶음으로 나누면 2반은 두 번 들어가. 세 칸 합이 전체 평균의 세 배가 되어야 해.',
    contents: (k) => [k, k + 3, k + 3],
    goal: (x + 2) * 3,
    unit: '점',
    names: ['1반 10명', '2반 10명', '2반 10명'],
  }
}
function boxesView() {
  const puzzle = threeBoxes(s),
    scene = { place: 10, who: 'tutor', mood: 'focus' }
  let guess = 2,
    hinted = false
  function finish(auto) {
    const answer = puzzle.contents(puzzle.x)
    const story = auto
      ? '아이에게 연필을 건넸다. 선생님에게 그림으로 설명하다가 스스로 답을 고쳤다.'
      : s.temper.detail
        ? '각 칸의 수를 손끝으로 한 번 더 세어 보았다. “진짜 맞네.”'
        : '“이렇게 옮겨서 보니까 바로 보이잖아!” 아이가 종이를 뒤집어 자기가 낼 문제를 그렸다.'
    award(
      '다시 그린 세 상자',
      story + ' ' + answer.join(' + ') + ' = ' + puzzle.goal + '. ' + puzzle.hint,
      auto ? '자율+2 신뢰+1' : hinted ? '수학+1 표현+1' : '수학+1 집중+2',
      { ...scene, mood: 'cheer' },
    )
  }
  const draw = (feedback = '', still = false) => {
    const boxes = puzzle.contents(guess),
      total = sum(boxes)
    show(scene, '과외 선생님과 ' + s.name, puzzle.question, '', { still })
    const diagram = boxes
      .map(
        (n, i) =>
          '<div class="abacus"><small>' +
          puzzle.names[i] +
          '</small><div class="pencils">' +
          Array(n).fill('<i></i>').join('') +
          '</div><b>' +
          n +
          puzzle.unit +
          '</b></div>',
      )
      .join('')
    write(
      header('거실 과외　/　한 번 더 설명하기', puzzle.title) +
        '<div class="three">' +
        diagram +
        '</div>' +
        noteBox(
          '세 칸의 합　' +
            boxes.join(' + ') +
            ' = <b>' +
            total +
            '</b><br>' +
            (feedback || '수를 한 칸씩 바꾸며 그림을 맞춰 봐요.'),
          feedback ? 'post' : 'note',
        ) +
        row(
          btn(
            '하나 빼기',
            () => {
              guess--
              draw('', true)
            },
            '',
            guess <= 1,
          ) +
            btn(
              '하나 더하기',
              () => {
                guess++
                draw('', true)
              },
              '',
              guess >= 8,
            ),
        ) +
        btn(
          '이대로 설명할래요',
          () => {
            if (guess === puzzle.x) finish(false)
            else
              draw(
                '목표는 ' +
                  puzzle.goal +
                  '. 지금은 ' +
                  Math.abs(total - puzzle.goal) +
                  (total > puzzle.goal ? '만큼 많아.' : '만큼 모자라.'),
                true,
              )
          },
          'gold primary wide',
        ) +
        (hinted
          ? noteBox(puzzle.hint, 'tip')
          : btn(
              '선생님께 힌트 듣기',
              () => {
                hinted = true
                draw('', true)
              },
              'text wide',
            )) +
        btn('아이에게 연필 넘기기', () => finish(true), 'pale wide'),
    )
  }
  draw()
}
