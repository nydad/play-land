'use strict'
// 가족 판과 수첩. 수치는 언제나 주인의 얼굴 곁에, 두 사람 사이의 일은 둘을 잇는 줄에 보인다.
const {
  familyPanel,
  familyStrip,
  panelMoved,
  panelHint,
  panelRefresh,
  panelMarks,
  chipRow,
  movedChips,
  gaugeRows,
  moodOf,
  notebook,
} = (() => {
  // 수치마다 [주인, 판에 쓰는 이름, 걱정할 선, 위험한 선]. 위험한 선은 달마다 큰 고비를 세는 선과 같다.
  const meta = {
    열정: ['child', '의욕', 45, 25],
    피로: ['child', '피곤함', 50, 70],
    스트레스: ['child', '스트레스', 50, 70],
    성실: ['child', '꾸준함', 45, 30],
    집중: ['child', '집중력', 45, 30],
    자율: ['child', '스스로 하기', 42, 28],
    친구: ['child', '친구 사이', 44, 32],
    행운: ['child', '수능 날 운', 0, 0],
    체력: ['me', '체력', 45, 25],
    예민: ['me', '짜증', 35, 60],
    정보: ['me', '입시 정보', 0, 0],
    배우자: ['partner', '체력', 45, 25],
    신뢰: ['bond', '나랑 사이', 54, 35],
    다른신뢰: ['other', '{짝}이랑/랑 사이', 54, 35],
    부부: ['couple', '우리 부부', 50, 30],
  }
  const five = ['국어', '수학', '영어', '사회', '과학'],
    six = [...five, '표현']
  const subject = (key) => (key === '표현' ? '예체능' : key)
  // 소리 내어 읽을 이름. 화면에서는 얼굴과 줄이 대신한다.
  const aloud = (s, key) =>
    ({ 신뢰: tell(s, '{아이}이랑/랑 나 사이'), 다른신뢰: tell(s, '{아이}이랑/랑 {짝} 사이') })[key] ||
    statName(s, key)
  // 좋음 good, 걱정 mid, 위험 bad. 화면에 적힌 숫자와 어긋나지 않게 반올림한 값으로 본다.
  function state(key, exact) {
    const v = Math.round(exact)
    if (key === '현금') return v < 0 ? 'bad' : v < 150 ? 'mid' : 'good'
    const [, , warn, danger] = meta[key] || [0, 0, 0, 0]
    const past = (line) => line > 0 && (badWhenHigh.includes(key) ? v >= line : v <= line)
    return past(danger) ? 'bad' : past(warn) ? 'mid' : 'good'
  }
  // 두 사람 사이를 한마디로 [이 값부터, 말]. 앞에 누구 사이인지가 붙는다.
  const bondWords = [
    [85, '단짝이다'],
    [70, '가깝다'],
    [55, '잘 지낸다'],
    [43, '그저 그렇다'],
    [36, '서먹하다'],
    [0, '말을 안 한다'],
  ]
  const coupleWords = [
    [85, '신혼 같다'],
    [70, '사이좋다'],
    [51, '무난하다'],
    [41, '데면데면하다'],
    [31, '말수가 줄었다'],
    [0, '냉전 중이다'],
  ]
  const between = (key, v) =>
    (key === '부부' ? coupleWords : bondWords).find(([from]) => Math.round(v) >= from)[1]
  // 만 원 단위의 돈. 12345 는 '1억 2,345만'
  function man(n) {
    const all = Math.abs(Math.round(n)),
      big = Math.floor(all / 10000),
      rest = all % 10000
    const words = [big && big + '억', (rest || !big) && rest.toLocaleString('ko-KR') + '만']
      .filter(Boolean)
      .join(' ')
    return (n < 0 && all ? '−' : '') + words
  }
  const signed = (n, tail = '') =>
    (n > 0 ? '+' : n < 0 ? '−' : '') + Math.round(Math.abs(n)).toLocaleString('ko-KR') + tail
  const arrow = (up, level = 1) => (up ? '▲' : '▼').repeat(level)
  const face = (s, who, look, size) => (typeof avatar === 'function' ? avatar(s, who, look, size) : '')
  const pic = (name, size) => (typeof icon === 'function' ? icon(name, size) : '')
  // 달 번호를 함께 주면 그 철의 사진이 나온다.
  // 앨범과 같은 사진이다. 그날 있던 사람이 함께 선다.
  const snap = (r) =>
    typeof photoWithUs === 'function' && s
      ? photoWithUs(r, s)
      : typeof albumImage === 'function'
        ? albumImage(r.place, r.turn)
        : ''
  const still = () =>
    typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

  // ── 형편을 사람 말로 ─────────────────────────────────
  // [언제, 표정, 줄들]. heavy 는 위에서부터 처음 맞는 것 하나만, 걸리는 게 없으면 light 에서 맞는 것을 다 섞는다.
  // 줄 하나에 [언제, 글]을 쓰면 그때만 나온다.
  const calm = (s) => s.열정 >= 58 && s.피로 <= 46 && s.스트레스 <= 46
  const does = (key) => (s) => has(s, key)
  const goes = (s) => lessonCount(s.board) > 0
  const older = (s) => stage(s) > 0
  const learning = (s) => !finished(s)
  const pupil = (s) => stage(s) < 3 && learning(s)
  const atSchool = (s) => pupil(s) && !isVacation(s)
  const phone = (s) => on(s, 'phone')
  // 시험 앞은 -1, 시험 치는 주는 0, 끝난 뒤 한 주는 1
  const exam =
    (...times) =>
    (s) =>
      typeof examPhase === 'function' && times.includes(examPhase(s))
  // 기숙 학원에 들어간 재수생은 휴대폰을 맡기고 한 달에 한 번 집에 온다.
  const boarding = (s) => s.repeatMode === 3 && stage(s) === 3 && !finished(s)
  // 고2 1월에 캠프를 보낸 달에는 집에 한 번도 안 온다.
  const camp = (s) => typeof atCamp === 'function' && atCamp(s)
  const away = (s) => boarding(s) || camp(s)
  // 기숙사 고등학교의 학기 중. 방학에는 집에 있어서 다른 집과 같은 말을 쓴다.
  const roomer = (s) => typeof dormTerm === 'function' && dormTerm(s)
  const apart = (s) => on(s, 'separate')
  const city = (s) => s.area !== 5
  const under = (s) => !apart(s)
  const moods = {
    child: {
      heavy: [
        [
          (s) => on(s, 'burnout'),
          'quiet',
          [
            '며칠째 책상 앞에 앉지 않는다',
            '좋아하던 것도 “그냥 그래”라고 한다',
            '밥을 반만 먹고 일어난다',
            '알람이 다 울려도 이불 속에 있다',
            '지금은 쉬게 해 줘야 한다',
          ],
        ],
        [
          (s) => s.피로 >= 78,
          'sleepy',
          [
            '눈 밑이 까맣다',
            '책상에 엎드려 잔다',
            '숟가락을 든 채로 존다',
            '칫솔을 입에 물고 존다',
            '문제집을 베고 잠들었다',
            '알람을 다 끄고 도로 잔다',
            [older, '버스에서 졸다 두 정거장을 더 갔다'],
            [pupil, '지금은 숙제보다 잠이 급하다'],
          ],
        ],
        [
          (s) => on(s, 'closed') || s.신뢰 <= 35,
          'sulky',
          [
            '방문을 두드리면 “왜”만 나온다',
            '“어”랑 “아니”로만 대답한다',
            '내 발소리가 들리면 방 불이 꺼진다',
            '밥 먹자고 하면 나중에 먹는다고 한다',
            [phone, '내가 들어가면 휴대폰을 엎어 놓는다'],
            [phone, '카톡을 보내면 ‘ㅇㅇ’이 온다'],
            [(s) => atSchool(s) && s.다른신뢰 >= 50, '학교에서 있었던 일을 {짝}한테만 말한다'],
          ],
        ],
        [
          (s) => s.스트레스 >= 72,
          'uneasy',
          [
            '손톱을 다 물어뜯었다',
            '별말 안 했는데 눈물이 고인다',
            '“나 망했어”로 아침을 시작한다',
            [(s) => !older(s), '밥 먹다가 한숨을 쉰다. 초등학생이 벌써'],
            [older, '시험 얘기만 나오면 배가 아프다고 한다'],
            [older, '잠꼬대로 시험 범위를 말했다'],
          ],
        ],
        [
          (s) => s.열정 <= 27,
          'quiet',
          [
            '뭘 물어도 “그냥”이라고 한다',
            [pupil, '문제집이 며칠째 같은 쪽이다'],
            '하고 싶은 거 있냐니까 “없는데”라고 한다',
            '주말에 나가자고 해도 고개를 젓는다',
            '제일 좋아하는 떡볶이를 남겼다',
          ],
        ],
        [
          (s) => s.피로 >= 60,
          'sleepy',
          [
            '눈 밑이 거뭇하다',
            '아침마다 “5분만” 하고 또 잔다',
            '가방을 멘 채로 소파에 눕는다',
            '차에 타면 바로 잠든다',
            '주말에는 열두 시까지 잔다',
            '티셔츠를 뒤집어 입고 나갔다',
            '하품하면서 “안 졸려”라고 한다',
          ],
        ],
        [
          (s) => s.스트레스 >= 58,
          'uneasy',
          [
            '밥 먹으라는 말에 “알았다고!”가 날아온다',
            '지우개를 콩알만 하게 뜯어 놨다',
            '“알아서 할게”가 부쩍 늘었다',
            '문을 쾅 닫고 바람이 그랬다고 한다',
            '아침마다 화장실 때문에 나랑 싸운다',
            '말끝마다 “아, 왜”가 나온다',
          ],
        ],
        [
          (s) => s.열정 <= 43,
          'quiet',
          [
            '책상 앞에서 의자만 돌린다',
            '밖에 나가자고 하면 “귀찮아”부터 나온다',
            [learning, '“이거 왜 해야 돼?”라고 묻는다'],
            [learning, '새로 산 문제집이 아직도 깨끗하다'],
            [learning, '공부는 안 하고 연필만 깎는다'],
            [learning, '공부했냐고 물으면 물을 마시러 간다'],
            [goes, '학원 가방이 유난히 무겁다고 한다'],
          ],
        ],
        [
          (s) => s.친구 < 32,
          'quiet',
          [
            '요즘 친구 이야기를 안 한다',
            '주말에 약속이 없다고 한다',
            [atSchool, '급식을 누구랑 먹었냐고 하면 말을 돌린다'],
            [atSchool, '쉬는 시간에 뭐 했냐니까 잤다고 한다'],
            [(s) => stage(s) === 3, '친구 전화를 안 받고 울리게 둔다'],
          ],
        ],
        [
          (s) => on(s, 'weak'),
          'quiet',
          [
            '아직 기운이 다 안 돌아왔다',
            '저녁에 죽을 반 그릇 먹었다',
            [atSchool, '오늘은 체육을 쉬었다고 한다'],
          ],
        ],
        [
          (s) => s.신뢰 <= 45,
          'sulky',
          [
            '묻는 말에 반만 대답한다',
            '“괜찮아” 한마디 하고 방에 들어간다',
            '용돈 이야기만 먼저 꺼낸다',
            '내가 웃기려고 하면 창밖을 본다',
            [older, '옆에 앉으면 이어폰을 낀다'],
            [phone, '눈이 마주치면 휴대폰을 본다'],
          ],
        ],
        [
          exam(-1, 0),
          'focus',
          [
            '시험 범위를 어제 알았다고 한다',
            '시험 기간이라 방 청소부터 한다',
            '오답 노트를 베개 밑에 넣고 잔다',
            '벼락치기 계획표만 예쁘게 짰다',
            '영어 단어를 외우다 국을 흘렸다',
            '“내일부터 한다”고 한다. 어제도 그랬다',
            '형광펜을 칠하다 보니 책이 다 노랗다',
            '“이거 시험에 나와?”라고 나한테 묻는다',
            '시험 끝나는 날 뭐 할지부터 정했다',
            '도서관에 가서 돈가스를 먹고 왔다',
            '교과서를 펴 놓고 멍하니 있다',
            '친구한테 설명해 주다 자기도 이해했다',
          ],
        ],
      ],
      light: [
        [
          exam(1),
          'giggle',
          [
            '시험 끝나고 다음 날 점심때까지 잤다',
            '교과서를 베고 낮잠을 잔다',
            '“끝난 걸 왜 맞춰 봐”라고 한다',
            '노래방에서 목이 쉬어서 왔다',
            '책가방을 열었더니 만화책만 들어 있다',
          ],
        ],
        [
          calm,
          'cheer',
          [
            '현관 거울 앞에서 춤을 춘다',
            '콧노래를 부르며 양말을 신는다',
            '묻지도 않은 이야기를 신나서 한다',
            '현관에서부터 “있잖아”로 시작한다',
            '밥을 두 그릇 먹고 과일을 찾는다',
            '깨우러 갔더니 벌써 일어나 있다',
            '부르면 바로 온다. 웬일이지',
            '어깨를 주물러 준다더니 금방 갔다',
            '욕실에서 노래하느라 안 나온다',
            '{친구}이랑/랑 통화하다 배를 잡고 웃는다',
            [pupil, '숙제를 끝냈다고 자랑하러 왔다'],
          ],
        ],
        [
          (s) => !calm(s),
          'home',
          [
            '별일 없다고 한다. 진짜 없는 것 같다',
            '소파에서 나랑 자리싸움을 한다',
            '냉장고 문을 열고 서서 생각한다',
            [pupil, '숙제 있냐고 물으면 “있긴 있어”라고 한다'],
            [(s) => atSchool(s) && goes(s), '학교, 학원, 집. 평소대로다'],
          ],
        ],
        [
          () => true,
          'home',
          [
            '저녁 반찬부터 물어본다',
            '지나간 방마다 불이 켜져 있다',
            '양말을 한 짝씩 다른 방에 벗어 놓는다',
          ],
        ],
        [
          (s) => stage(s) === 0,
          'home',
          [
            '주머니에서 돌멩이가 나왔다',
            '하루에 두 번 키를 잰다',
            [atSchool, '급식표를 한 달 치 외우고 있다'],
            [atSchool, '내일 준비물을 밤 열 시에 말한다'],
            [atSchool, '실내화 한 짝을 학교에 두고 왔다'],
            '젤리 하나를 셋으로 나눠 준다',
            '{친구} 집 저녁 반찬까지 안다',
            '가방 밑에서 지난달 안내문이 나왔다',
            '우산을 세 개째 잃어버렸다',
          ],
        ],
        [
          (s) => stage(s) === 1,
          'home',
          [
            '앞머리에 20분을 쓴다',
            '이어폰을 낀 채로 대충 대답한다',
            '내 후드티를 말도 없이 입고 나갔다',
            '친구 앞에서는 나를 모르는 척한다',
            '방에 들어올 때 노크하라고 한다',
            '말은 짧아지고 샤워는 길어졌다',
            '“몰라” 하고 갔다가 와서 다 말한다',
          ],
        ],
        [(s) => stage(s) === 1 && !s.family.girl, 'home', ['목소리가 굵어졌다. 전화를 잘못 건 줄 알았다']],
        [
          (s) => stage(s) === 2 && !finished(s),
          'home',
          [
            '밤 열 시 반에 들어와 라면을 찾는다',
            '등급 계산은 나보다 빠르다',
            '편의점 새 과자를 다 먹어 봤다',
            '현관문을 열면서 “배고파”부터 외친다',
            '아침밥을 포기하고 10분을 더 잔다',
            [atSchool, '교복은 안 입고 체육복만 입고 다닌다'],
          ],
        ],
        [
          (s) => s.heights.at(-1)?.cm > (s.family.mom ? 166 : 178),
          'home',
          ['나를 내려다보며 용돈을 달라고 한다'],
        ],
        [
          (s) => year(s) === 9 && !s.sat,
          'focus',
          [
            '수능까지 며칠인지 나보다 잘 안다',
            '필통에 샤프심이 잔뜩 들어 있다',
            '같은 문제집을 세 번째 푼다',
            '“{나}이/가 왜 더 떨어?”라고 묻는다',
          ],
        ],
        [
          (s) => finished(s),
          'giggle',
          [
            '하루에 열두 시간을 잔다',
            '3일 연속 영화를 보러 갔다',
            '문제집을 묶어 현관에 내놨다',
            '머리를 무슨 색으로 할지 고민한다',
          ],
        ],
        [
          (s) => stage(s) === 3 && !finished(s),
          'focus',
          [
            '나한테 미안한지 자꾸 농담을 한다',
            [phone, '친구들 엠티 사진을 보다 화면을 끈다'],
            '작년 문제집은 보기 싫다고 한다',
            [(s) => s.repeatMode === 0, '책상에 앉았다가 금방 냉장고를 연다'],
            [(s) => s.repeatMode === 1, '독서실 옆 사람이 코를 곤다고 투덜댄다'],
            [(s) => s.repeatMode === 2, '아침 여덟 시에 나가 밤 열 시에 온다'],
            [(s) => s.repeatMode > 0, '도시락을 싹 비워 온다'],
          ],
        ],
        [
          // 수능을 세 달 앞둔 8월은 방학이 아니다.
          (s) => isVacation(s) && !(year(s) === 9 && !s.sat),
          'giggle',
          [
            '방학이라 하루 종일 잠옷이다',
            '점심이 첫 끼다',
            [(s) => stage(s) < 2, '방학 숙제는 개학 전날 하는 거라고 한다'],
          ],
        ],
        [
          (s) => month(s) === 3 && year(s) < 10,
          'home',
          ['새 학기라고 볼펜을 잔뜩 샀다', '새로 만난 짝 이야기만 한다'],
        ],
        [(s) => on(s, 'cat'), 'giggle', ['고양이한테는 말을 잘한다', [phone, '휴대폰에 고양이 사진만 잔뜩 있다']]],
        [phone, 'giggle', ['이불 속에서 휴대폰 불빛이 샌다', '밥 먹으면서 상 밑으로 카톡을 한다']],
        [does('hobby:1'), 'giggle', ['친구들이랑 떡볶이 먹은 얘기를 한다']],
        [does('hobby:2'), 'home', ['냉동실에 실험하는 컵을 넣어 놨다']],
        [does('hobby:3'), 'cheer', ['뛰고 와서 밥을 두 그릇 먹었다']],
        [does('hobby:4'), 'home', ['책을 들고 화장실에 들어가 안 나온다']],
        [does('hobby:5'), 'home', ['손에 물감이 묻은 채로 밥을 먹는다']],
        [
          does('family'),
          'home',
          ['셋이 걸으면 꼭 가운데에 선다', [(s) => stage(s) < 2, '저녁 먹고 셋이 끝말잇기를 하자고 한다']],
        ],
      ],
    },
    // 기숙 학원에 간 아이. 전화와 집에 오는 하루로만 안다.
    away: {
      heavy: [
        [
          (s) => on(s, 'burnout') || s.피로 >= 66,
          'sleepy',
          [
            '집에 온 날 저녁을 먹다 말고 잠들었다',
            '전화하면서 계속 하품을 한다',
            '집에 와서 짐도 안 풀고 바닥에 누웠다',
          ],
        ],
        [
          (s) => s.신뢰 <= 45,
          'sulky',
          [
            '전화가 3분을 안 넘는다',
            '전화를 받으면 “왜”부터 나온다',
            [(s) => s.다른신뢰 >= 50, '집에 오는 날을 {짝}한테만 말했다'],
          ],
        ],
        [
          (s) => s.스트레스 >= 58,
          'uneasy',
          ['전화로 자꾸 괜찮다고만 한다', '모의고사 이야기를 하다 말이 끊겼다', '주말에 데리러 오면 안 되냐고 한다'],
        ],
        [(s) => s.열정 <= 43, 'quiet', ['전화로 집에 가고 싶다고 했다', '전화해 놓고 할 말이 없다고 한다']],
      ],
      light: [
        [
          () => true,
          'focus',
          [
            '일주일 치 소식을 10분 통화로 듣는다',
            '집에 오면 먹을 걸 줄줄 불러 줬다',
            '기숙 학원 돈가스가 종이처럼 얇다고 한다',
            '빨래 한 가방을 메고 집에 왔다',
            '기숙 학원은 열한 시 반에 불을 끈다고 한다',
            '같은 방 친구 코 고는 소리를 흉내 낸다',
            '전화 끝에 “밥은 먹었어?”라고 나한테 묻는다',
          ],
        ],
      ],
    },
    // 기숙사가 있는 고등학교에 다니는 아이. 전화와, 두 주에 한 번 집에 온 주말로만 안다.
    dorm: {
      heavy: [
        [
          (s) => on(s, 'burnout') || s.피로 >= 66,
          'sleepy',
          ['전화하면서 계속 하품을 한다', '집에 오면 짐도 안 풀고 잠부터 잔다', '두 주 만에 봤는데 눈 밑이 까맣다'],
        ],
        [
          (s) => s.신뢰 <= 45,
          'sulky',
          [
            '전화가 3분을 안 넘는다',
            '전화를 받으면 “왜”부터 나온다',
            '집에 와도 방에만 있다가 간다',
            [(s) => s.다른신뢰 >= 50, '집에 오는 시간을 {짝}한테만 말한다'],
          ],
        ],
        [
          (s) => s.스트레스 >= 58,
          'uneasy',
          ['전화로 자꾸 괜찮다고만 한다', '집에 올 때마다 손톱이 다 뜯겨 있다', '일요일 저녁만 되면 배가 아프다고 한다'],
        ],
        [(s) => s.열정 <= 43, 'quiet', ['학교 어떠냐고 물으면 똑같다고 한다', '집에 와서 책가방을 한 번도 안 연다']],
        [(s) => s.친구 < 32, 'quiet', ['방을 같이 쓰는 애 얘기를 안 한다', '급식을 누구랑 먹냐고 하면 말을 돌린다']],
      ],
      light: [
        [
          () => true,
          'home',
          [
            '급식 사진을 보내면서 맛없다고 한다',
            '빨래를 한 가방 메고 집에 온다',
            '먹고 싶은 걸 문자로 미리 보낸다',
            '방 친구가 코 고는 소리를 흉내 낸다',
            '집에 오면 냉장고부터 연다',
            '전화 끝에 “밥은 먹었어?”라고 나한테 묻는다',
            '기숙사 불 끌 시간이라며 전화를 끊는다',
          ],
        ],
        [exam(-1, 0), 'focus', ['시험이라 통화를 1분만 하자고 한다', '집에 온 주말에도 문제집을 편다']],
      ],
    },
    // 방학 캠프에 들어간 한 달. 휴대폰을 맡겨서 짧은 문자와 사감 선생님 전화로만 안다.
    camp: {
      heavy: [],
      light: [
        [
          () => true,
          'focus',
          [
            '문자가 하루 한 통 온다. 오늘은 “밥 먹음”이다',
            '캠프 단체 사진에서 뒤통수만 찾았다',
            '양말을 더 보내 달라는 문자가 왔다',
            '같은 방 애들이랑 라면을 숨겨 놨다고 한다',
          ],
        ],
      ],
    },
    me: {
      heavy: [
        [
          (s) => s.체력 <= 27,
          'tired',
          [
            '신발도 못 벗고 현관에 앉아 있다',
            '계단에서 난간을 잡고 쉰다',
            '씻으려고 앉았다가 그대로 잤다',
            '거울에 우리 {어른}이/가 서 있다',
            '하루만 누워 있고 싶다',
          ],
        ],
        [
          (s) => s.예민 >= 50,
          'nag',
          [
            '양말 뒤집어 놓은 걸로 화를 냈다',
            '“좋게 말할 때 해”가 입에 붙었다',
            '내 목소리에 내가 놀랐다',
            '짜증이 나서 숟가락을 탁 내려놨다',
          ],
        ],
        [
          (s) => s.현금 < 0,
          'think',
          [
            '월급이 들어오자마자 다 나갔다',
            '장바구니에서 딸기를 뺐다',
            '카드값 문자를 못 본 척했다',
            '회식이 반갑다. 저녁값이 굳는다',
            '두부 두 모를 들고 값을 견줘 봤다',
            '택시비가 아까워 세 정거장을 걸었다',
            '몇 번 안 탄 실내 자전거를 중고로 판다',
            '외식하자는 말에 집밥 먹자고 했다',
            '커피는 쿠폰이 다 찬 날만 마신다',
            '통장 앱을 열기가 겁난다',
            '청첩장을 받고 축의금부터 걱정했다',
            '마트 떨이 시간에 맞춰 장을 본다',
            '집에 중고로 팔 게 있나 둘러봤다',
            [(s) => !away(s), '영상 구독을 끊었다가 바로 들켰다'],
            [(s) => seasonOf(s) === 1, '전기료가 무서워서 에어컨을 1도 올렸다'],
            [(s) => seasonOf(s) === 3, '가스비가 무서워서 보일러를 1도 내렸다'],
          ],
        ],
        [
          (s) => s.체력 <= 46,
          'tired',
          [
            '커피를 네 잔 마셨다',
            '설거지하다 존다',
            '소파에 앉으면 못 일어난다',
            '냉장고를 열고 왜 열었는지 잊었다',
            '리모컨이 냉동실에서 나왔다',
            '영양제를 먹고 하품한다',
          ],
        ],
        [
          (s) => s.예민 >= 30,
          'awkward',
          [
            [(s) => under(s) && !away(s), '한숨을 쉬었더니 둘 다 나를 본다'],
            '“나 화 안 났어”를 크게 말했다',
            '닦은 식탁을 또 닦고 있다',
            [pupil, '“숙제했어?”를 간신히 삼켰다'],
          ],
        ],
      ],
      light: [
        [
          (s) => s.체력 >= 60,
          'smile',
          [
            '오랜만에 여섯 시간을 잤다',
            '커피를 한 잔만 마셨다',
            '나도 모르게 콧노래가 나온다',
            '회사에서 계단으로 걸어 올라갔다',
            '오늘은 잔소리를 두 번만 했다',
            '맥주 한 캔에 온 식구가 예뻐 보인다',
          ],
        ],
        [
          () => true,
          'smile',
          [
            '저녁에 뭐 먹을지 아침부터 고민한다',
            '회사에서도 집에서도 나만 찾는다',
            '운동화를 샀다. 산책은 아직이다',
            '10분만 눕겠다고 한 게 한 시간 전이다',
            '{아이} 어릴 때 사진을 보다 버스를 놓쳤다',
            '흰머리를 하나 뽑았더니 또 보인다',
            '마트에서 {아이} 좋아하는 젤리를 집었다',
            '동창 모임에서 애 이야기만 하다 왔다',
            '주말인데 여섯 시에 눈이 떠진다',
            [city, '주차장에서 노래 한 곡을 다 듣고 올라왔다'],
            [(s) => !city(s), '대문 앞에 차를 세우고 노래 한 곡을 다 들었다'],
            '{이웃} 엄마 카톡은 하루 묵혔다 읽는다',
            '휴대폰 글씨를 한 칸 더 키웠다',
            '건강검진 문자를 받고 샐러드를 샀다',
            '광고 전화를 못 끊고 끝까지 들었다',
            '{아이}이/가 쓴 줄임말 뜻을 몰라서 찾아봤다',
            '택배를 뜯고서야 뭘 샀는지 알았다',
            '분리수거 날을 이번 주에도 놓쳤다',
            '냉장고에 붙인 식단표가 지난달 것이다',
            '{아이}이/가 좋아하는 가수 이름을 또 틀렸다',
            [goes, '학원비 문자를 보고 한숨이 나왔다'],
            [(s) => !away(s), '자다 깨서 {아이} 방 불이 꺼졌나 본다'],
          ],
        ],
        [
          (s) => s.role === 'near',
          'smile',
          [
            '차 뒷자리가 과자 부스러기투성이다',
            [goes, '학원 앞 차 댈 자리를 세 군데 안다'],
            [pupil, '숙제를 봐주다 답안지를 찾는다'],
            [(s) => !away(s), '“오늘 뭐 했어?”를 참고 “배고프지?”라고 했다'],
          ],
        ],
        [
          (s) => s.role === 'work',
          'call',
          [
            '박 부장이 또 “잠깐이면 돼”라고 했다',
            '야근하느라 편의점 도시락만 먹는다',
            '집에 오면 다들 자고 있다',
            '회사 복도에서 {아이} 전화를 받는다',
          ],
        ],
        [
          (s) => s.role === 'info',
          'listen',
          [
            '학부모 단톡방 톡이 잔뜩 밀려 있다',
            '설명회에서 볼펜만 네 자루 받았다',
            '전형 이름을 외우다 밥을 태웠다',
            '{이웃} 엄마 말은 반만 믿기로 했다',
          ],
        ],
        [
          (s) => s.role === 'us' && under(s),
          'smile',
          [
            '{짝}이랑/랑 걷다가 치킨집에 들어갔다',
            '둘이 커피를 마셨다. 결국 애 이야기를 했다',
            [city, '주차장까지 {짝} 손을 잡고 걸었다'],
            [(s) => !city(s), '{짝} 손을 잡고 방파제 끝까지 걸었다'],
          ],
        ],
        [exam(-1, 0), 'listen', ['시험은 애가 보는데 잠은 내가 설친다', '“시험 잘 봤어?”를 하루 참기로 했다']],
        [
          (s) => year(s) === 9 && !s.sat,
          'listen',
          ['수능 날 도시락 반찬을 세 달째 고민한다', '수능이 며칠 남았는지 나 혼자 센다'],
        ],
        [
          (s) => stage(s) === 3 && !finished(s),
          'listen',
          ['대학 물어볼까 봐 친척 전화를 안 받는다'],
        ],
        [(s) => finished(s), 'smile', ['애를 안 깨워도 되는 아침이 어색하다']],
        [(s) => stage(s) === 0, 'smile', ['초등 수학을 다시 배우는 중이다', '알림장 글씨를 못 읽어 다른 집에 물어봤다']],
      ],
    },
    partner: {
      heavy: [
        [
          (s) => s.배우자 <= 28,
          'tired',
          [
            '말을 걸면 “응” 하고 눈을 감는다',
            '옷도 못 갈아입고 잠들었다',
            '주말 내내 누워 있었다. 그럴 만했다',
            [under, '소파에서 자고 아침에 방으로 간다'],
            [apart, '전화기 너머로 코 고는 소리가 난다'],
          ],
        ],
        [
          (s) => s.부부 <= 33,
          'upset',
          [
            '“알았어” 하고 말을 끊는다',
            [under, '할 말을 카톡으로 한다. 옆방에서'],
            [under, '나랑 눈이 마주치면 딴 데를 본다'],
            [under, '밥을 따로 먹은 지 일주일이다'],
            [apart, '영상 통화가 1분 만에 끝난다'],
            [apart, '이번 주말에는 못 온다는 문자가 왔다'],
          ],
        ],
        [apart, 'call', ['{아이}한테만 저녁마다 전화한다', '{시댁} 반찬이 짜다고 문자가 왔다', '토요일에 들러 속옷만 챙겨 갔다']],
        [
          (s) => on(s, 'jobless'),
          'think',
          ['이력서에 10년 전 사진을 붙였다', '낮에 장을 봐서 저녁을 차린다', '“일자리 금방 구해”라고 하루에 한 번 말한다'],
        ],
      ],
      light: [
        [
          (s) => s.partner.mode === 'off',
          'smile',
          [
            '이번 달은 쉰다더니 낮잠 알람까지 맞췄다',
            '운동복만 새로 샀다',
            '리모컨을 쥐고 잠들었다',
            '밀린 드라마를 하루에 다 봤다',
            '하루 종일 소파에서 안 일어난다',
            '동네를 한 바퀴 돌고 등산했다고 한다',
          ],
        ],
        [
          (s) => s.partner.mode === 'work',
          'tired',
          [
            '3일째 야근이라 얼굴을 못 봤다',
            '밤 열한 시에 들어와 컵라면을 먹는다',
            '“먼저 먹어” 문자가 매일 온다',
            '식탁에서도 회사 메일을 본다',
            '주말인데 부장 전화를 서서 받는다',
            '퇴근한다는 문자가 열 시에 왔다',
            '회식에서 남은 고기를 싸 왔다',
            '저녁을 먹다 회사 전화를 받으러 나간다',
          ],
        ],
        [
          (s) => s.partner.mode === 'study',
          'think',
          [
            '입시 카페를 새벽 한 시까지 읽는다',
            '설명회 영상을 두 배속으로 본다',
            '처음 듣는 전형 이름을 자꾸 말한다',
            '입시 책에 줄을 쳐 가며 읽는다',
            '“그 학교는 말이야”로 말을 시작한다',
            '뉴스에 입시 얘기만 나오면 소리를 키운다',
            [learning, '학원 여기저기에 전화를 돌린다'],
            [(s) => learning(s) && !away(s), '저녁 먹으면서도 입시 얘기만 한다'],
          ],
        ],
        [
          (s) => s.partner.mode === 'care',
          'smile',
          [
            '카레를 끓였다. 4일은 먹겠다',
            '저녁은 맡기라더니 배달 앱을 켠다',
            '김치볶음밥에 달걀을 두 개 올렸다',
            '된장찌개를 끓였는데 두부를 빼먹었다',
            '설거지를 해 놓고 봤냐고 묻는다',
            '빨래를 갰다. 양말 짝이 안 맞는다',
            '장을 보러 가서 맥주를 먼저 담았다',
            [pupil, '숙제를 봐주다 같이 틀렸다'],
            [goes, '학원 앞에 10분 일찍 가 있다'],
            [(s) => !away(s), '{아이} 운동화를 빨아 널었다'],
            [atSchool, '{아이} 가방을 대신 메고 들어온다'],
          ],
        ],
        [
          (s) => s.partner.mode === 'talk' && !away(s),
          'smile',
          [
            '나만 빼고 둘이 편의점에 갔다',
            '{아이} 비밀을 하나 안다고 자랑한다',
            '{아이}한테 게임을 배우다 목이 쉬었다',
            '둘이 웃다가 내가 가면 멈춘다',
            '{아이} 방문 앞에서 헛기침을 한다',
            '유행어를 배워 와서 틀리게 쓴다',
            '둘이 라면을 끓였다. 냄비는 내가 닦는다',
            '둘이 웹툰 하나를 같이 본다',
          ],
        ],
        [
          (s) => s.partner.mode === 'talk' && away(s),
          'smile',
          ['{아이} 전화를 먼저 받으려고 뛴다', '비어 있는 {아이} 방에 하루 한 번 들어간다'],
        ],
        [
          (s) => s.부부 >= 68,
          'smile',
          ['퇴근길에 내 커피까지 사 왔다', '내 휴대폰까지 충전해 놨다', '내 농담에 웃어 준다. 고맙다'],
        ],
        [
          (s) => s.부부 <= 46,
          'awkward',
          ['요즘은 불러도 대답이 늦다', '이어폰을 끼고 저녁을 먹는다', '“피곤해” 하고 먼저 방에 들어간다'],
        ],
      ],
    },
  }
  // 표정 그림만으로 모자란 형편은 얼굴 귀퉁이의 만화 기호가 알려 준다.
  const spellFace = { child: 'quiet', me: 'tired', partner: 'tired' }
  const signFor = {
    sleepy: '졸림',
    tired: '졸림',
    uneasy: '땀',
    think: '땀',
    awkward: '땀',
    nag: '욱',
    upset: '욱',
    sulky: '점점점',
    quiet: '점점점',
  }
  const elder = (s) => (s.family.mom ? '엄마' : '아버지')
  // 수와 단위가 줄 끝에서 갈라지지 않게 붙인다.
  const together = (text) =>
    text.replace(
      /(^| )(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두|열네|몇) (?=[가-힣])/g,
      '$1$2\u00a0',
    )
  // 한 달 동안은 같은 줄을 보이고, 달이 바뀌면 요즘 안 쓴 줄로 넘어간다.
  const spent = { s: null, now: new Map(), used: {} }
  function moodOf(s, who = 'child') {
    if (!s?.family) return { face: 'normal', text: '', sign: '', heavy: false }
    if (spent.s !== s) Object.assign(spent, { s, now: new Map(), used: { child: [], me: [], partner: [] } })
    const { heavy, light } = who !== 'child' ? moods[who] : camp(s) ? moods.camp : away(s) ? moods.away : roomer(s) ? moods.dorm : moods.child
    const rank = heavy.findIndex(([when]) => when(s)),
      key = [who, s.turn, rank, who === 'partner' ? s.partner.mode : who === 'child' && camp(s)].join('/')
    // 힘든 철에는 두 달에 한 번쯤 그 얘기를 한다.
    const now = affairSays(s, who),
      hard = now || (rank < 0 ? spellSays(s, who) : '')
    if (hard) return { face: spellFace[who], text: together(tell(s, hard)), sign: signFor[spellFace[who]], heavy: true }
    if (!spent.now.has(key)) {
      const used = spent.used[who]
      const pool = (rank < 0 ? light.filter(([when]) => when(s)) : [heavy[rank]])
        .flatMap(([, look, lines]) =>
          lines.flatMap((l) => (typeof l === 'string' ? [[look, l]] : l[0](s) ? [[look, l[1]]] : [])),
        )
        .sort((a, b) => randomAt(s.seed, a[1]) - randomAt(s.seed, b[1]))
      // 달마다 황금비만큼 건너뛰어 고른다. 껐다 켜도 처음 줄이나 지난달 줄로 돌아가지 않는다.
      const from = Math.floor(((s.turn * 0.618034) % 1) * pool.length)
      const fresh = [...pool.slice(from), ...pool].find(([, text]) => !used.includes(text)),
        // 다 한 번씩 썼으면 가장 오래전에 쓴 것부터 다시 쓴다.
        old = used.find((text) => pool.some(([, t]) => t === text))
      // 고쳐 넣은 저장처럼 모르는 형편이면 할 말이 없다. 그때는 아무 말도 안 한다.
      const line = fresh || pool.find(([, text]) => text === old) || ['normal', '']
      spent.used[who] = [...used.filter((text) => text !== line[1]), line[1]]
      spent.now.set(key, line)
    }
    const [look, text] = spent.now.get(key)
    return {
      face: look,
      text: together(tell(s, text, { 어른: elder(s) })),
      sign: rank >= 0 ? signFor[look] || '' : look === 'cheer' ? '음표' : '',
      heavy: rank >= 0,
    }
  }

  // 얼굴을 누르면 한마디 한다. 표정에 맞는 줄이 있으면 그것부터 쓰고, 아이는 나이에 맞는 줄을 섞는다.
  const quips = {
    child: {
      sulky: ['“왜.”', '“노크 좀.”', '“나중에.”', '“나가 있어 줘.”'],
      sleepy: ['“5분만….”', '“나 안 잤어.”', '“눈만 감은 거야.”', '“방금 누웠단 말이야.”'],
      uneasy: ['“아, 왜.”', '“지금 말 걸지 마.”', '“할 거야. 할 거라고.”', '“나 뭐 잘못했어?”'],
      quiet: ['“그냥.”', '“몰라.”', '“괜찮아.”', '“응.”'],
      focus: ['“이것만 풀고.”', '“말 시키면 까먹어.”', '“지금 37번이야.”', '“쉿.”'],
      any: ['“왜, 왜, 왜?”', '“나 키 큰 것 같지 않아?”', '“오늘 저녁 뭐야?”', '“잠깐만. 지금 딱 재밌는 데야.”'],
      age: [
        ['“{나}, 이거 봐 봐!”', '“간지러워!”', '“나 천 원만.”', '“한 번 더 눌러 봐. 이번엔 안 웃을게.”'],
        ['“아, 뭐야.”', '“앞머리 건드리지 마.”', '“나 5천 원만.”', '“친구 있을 때는 하지 마.”'],
        [
          '“왜, 용돈 주게?”',
          '“나 이제 애 아니거든.”',
          '“막 공부하려고 했는데 누르니까 하기 싫어졌어.”',
          '“얼굴 누를 시간에 라면 끓여 줘.”',
        ],
        ['“나 공부하던 거 맞아.”', '“올해는 진짜야.”', '“누르면 1점씩 올라?”', '“커피 사 왔어?”'],
      ],
    },
    me: {
      tired: ['“앉으면 못 일어나는데.”', '“커피, 커피부터.”', '“눈 뜨고 있어. 자는 거 아니야.”'],
      nag: ['“나 화 안 났다니까.”', '“좋게 말할 때 누르지 마.”', '“누가 양말을 여기 뒀어.”'],
      think: ['“이번 달 카드값이 얼마더라.”', '“월급날이 언제지.”', '“천 원이라도 아끼자.”'],
      any: [
        '“나? 나까지 챙겨 주는 거야?”',
        '“흰머리 아니야. 조명이야.”',
        '“허리 펴자. 허리.”',
        '“오늘 저녁 뭐 하지.”',
        '“내 얼굴 볼 시간에 애를 봐.”',
        '“이래 봬도 어제 여섯 시간 잤어.”',
      ],
    },
    partner: {
      tired: ['“응…. 말해. 듣고 있어.”', '“나 안 잤어.”', '“딱 10분만 있다가.”'],
      upset: ['“나중에 얘기해.”', '“됐어.”', '“왜 나한테만 그래.”'],
      call: ['“여보세요? 잘 안 들려.”', '“나 이따 다시 걸게.”'],
      any: [
        '“왜? 나 뭐 잘못했어?”',
        '“리모컨 못 봤어?”',
        '“또 학원 알아봤어?”',
        '“밥은 먹었어?”',
        '“누르지 말고 말로 해.”',
        '“나 지금 바빠. …사실 안 바빠.”',
      ],
    },
  }
  let pokes = 0
  function quip(s, who) {
    const set = quips[who],
      lines = set[moodOf(s, who).face] || [...(set.age?.[stage(s)] || []), ...set.any]
    return tell(s, lines[(s.turn + pokes++) % lines.length])
  }

  // ── 판 그리기 ────────────────────────────────────────
  // 마지막으로 보여 준 값. 판을 새로 그려도 막대는 보던 자리에서 미끄러진다.
  const shown = { s: null, v: {} }
  const seenValue = (s, key) => (shown.s === s && shown.v[key] != null ? shown.v[key] : s[key])
  const heartPath =
    'M2 0h3v1h1v1h1v-1h1v-1h3v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1' +
    'h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-4h1v-1h1z'
  const heartArt = (cls, path = heartPath) =>
    `<svg class="${cls}" viewBox="-1 -1 15 14" aria-hidden="true"><path d="${path}"/></svg>`
  const track = '<span class="fp-t"><u class="fp-f"></u></span>'
  // 내리막이 있는 수치. 붉은 눈금 아래로 내려가면 매주 떨어지고, 초록 눈금을 넘으면 그친다.
  const fallOf = (key) => slideByKey[key] || ''
  const notes = (s, key) => (fallOf(key) ? slideNote(s, fallOf(key)) : null)
  const falling = (s, key) => notes(s, key)?.state || ''
  // 이번 계절을 시작할 때보다 얼마나 움직였나. 3보다 적게 바뀐 것은 없던 일로 친다.
  const drift = (s, key, v = s[key]) => {
    const from = s.since?.[key],
      n = Number.isFinite(from) ? Math.round(v) - Math.round(from) : 0
    return Math.abs(n) < 3 ? 0 : n
  }
  // 막대 위에 시작 때 자리를 표시하고(was), 숫자 옆에 바뀐 만큼을 적는다(by).
  const wasTick = (s, key, v) =>
    `<s class="fp-was" style="--at:${limit(s.since?.[key] ?? 0)}"${drift(s, key, v) ? '' : ' hidden'}></s>`
  function byText(s, key, v) {
    const n = drift(s, key, v)
    return n ? arrow(n > 0) + Math.abs(n) : ''
  }
  // 접힌 판에는 위험하거나 8 넘게 바뀐 것(loud)만 나온다.
  const byLook = (s, key, v) => {
    const n = drift(s, key, v)
    return !n ? '' : (better(key, n) ? 'good' : 'bad') + (Math.abs(n) > 8 || state(key, v) === 'bad' ? ' loud' : '')
  }
  const byMark = (s, key, v) =>
    `<small class="fp-by" data-look="${byLook(s, key, v)}" aria-hidden="true">${byText(s, key, v)}</small>`
  const valueText = (s, key, v) => {
    const n = drift(s, key, v)
    return Math.round(v) + (n ? `, 이번 계절에 ${Math.abs(n)} ${n > 0 ? '올라서' : '내려가서'} ${better(key, n) ? '좋아졌어요' : '나빠졌어요'}` : '')
  }
  // 내리막이 있는 수치는 떨어지기 시작하는 자리에, 나머지는 위험한 칸이 시작하는 자리에 붉은 눈금을 긋는다.
  const redLine = (key) => (fallOf(key) ? slides[fallOf(key)].edge : meta[key]?.[3] || 0)
  const rail = (s, key, v) =>
    `<span class="fp-t"><u class="fp-f"></u><s class="fp-edge" style="--at:${redLine(key)}"></s>` +
    `${fallOf(key) ? `<s class="fp-safe" style="--at:${slides[fallOf(key)].safe}"></s>` : ''}${wasTick(s, key, v)}</span>`
  // 하트에는 막대가 없다. 내리막인 동안만 하트 곁에 눈금 막대를 하나 달아 준다.
  const slope = (s, key) => {
    const v = seenValue(s, key),
      { edge } = slides[fallOf(key)]
    return `<span class="fp-slope" data-k="${key}" data-slide="${falling(s, key)}" data-lv="${state(key, v)}" style="--v:${limit(v)};--z:${edge}" aria-hidden="true">${rail(s, key, v)}</span>`
  }
  const number = (v) => `<b class="fp-n">${Math.round(v)}</b>`
  // 하트는 값만큼 아래에서부터 차오른다.
  function heart(s, key) {
    const v = seenValue(s, key)
    return (
      `<span class="fp-heart" data-slide="${falling(s, key)}" data-k="${key}" data-lv="${state(key, v)}" style="--v:${limit(v)}">` +
      `${heartArt('fp-shell')}<span class="fp-fill">${heartArt('fp-blood')}</span>` +
      `${heartArt('fp-crack', 'M7 1v3h-2v2h3v3h-2v2')}${number(v)}${byMark(s, key, v)}</span>`
    )
  }
  function gauge(s, key) {
    const v = seenValue(s, key),
      high = badWhenHigh.includes(key) ? 'data-high' : ''
    return `data-k="${key}" data-slide="${falling(s, key)}" data-lv="${state(key, v)}" ${high} style="--v:${limit(v)};--z:${meta[key][3]}"`
  }
  function bar(s, key) {
    const v = seenValue(s, key)
    return (
      `<span class="fp-bar" ${gauge(s, key)} role="meter" aria-label="${aloud(s, key)}" ` +
      `aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}" aria-valuetext="${valueText(s, key, v)}"${key === '친구' && !lonely(s) ? ' hidden' : ''}>` +
      `<i class="fp-l">${meta[key][1]}</i>${rail(s, key, v)}${number(v)}${byMark(s, key, v)}</span>`
    )
  }
  const names = (s) => ({ child: s.name, me: '나', partner: tell(s, '{짝}') })
  // 무대 위 기호와 같은 도트다. X 는 제 색, o 는 흰 점, k 는 먹색이다.
  const signs = {
    졸림: [
      '#fffdf5',
      '....XXXXX',
      '.......X.',
      '......X..',
      '.....X...',
      'XXX.XXXXX',
      '..X......',
      '.X.......',
      'XXX......',
    ],
    땀: ['#6db7ee', '..X..', '..X..', '.XXX.', 'XXXXX', 'XoXXX', '.XXX.'],
    욱: [
      '#f0564a',
      '..X....X..',
      '..X....X..',
      'XXX....XXX',
      '..........',
      '..........',
      '..........',
      '..........',
      'XXX....XXX',
      '..X....X..',
      '..X....X..',
    ],
    점점점: ['#fffdf5', '.XXXXXXXX.', 'XXXXXXXXXX', 'XkkXkkXkkX', 'XkkXkkXkkX', 'XXXXXXXXXX', '.XXXXXXXX.'],
    음표: ['#ffce72', '...XXX.', '...X.XX', '...X..X', '...X...', '...X...', '.XXX...', 'XXXX...', '.XX....'],
  }
  function sign(name) {
    if (!signs[name]) return ''
    const [fill, ...rows] = signs[name],
      w = rows[0].length,
      h = rows.length
    const dots = (look, ok) =>
      `<path ${look} d="${rows
        .flatMap((row, y) => [...row].map((c, x) => (ok(c) ? `M${x} ${y}h1v1h-1z` : '')))
        .join('')}"/>`
    return (
      `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" style="--w:${w + 2};--h:${h + 2}" ` +
      'shape-rendering="crispEdges" aria-hidden="true">' +
      dots('class="fp-rim"', (c) => c !== '.') +
      dots(`fill="${fill}"`, (c) => c === 'X') +
      dots('fill="#fff"', (c) => c === 'o') +
      dots('', (c) => c === 'k') +
      '</svg>'
    )
  }
  const plate = (s, who) => names(s)[who] + (who === 'child' ? `<i>${grades[year(s)]}</i>` : '')
  const frame = (s, who, size) =>
    `<span class="fp-frame" data-face="${who}" data-look="${moodOf(s, who).face}" data-size="${size}">` +
    `<span class="fp-pic">${face(s, who, moodOf(s, who).face, size)}</span></span>` +
    `<span class="fp-sign" data-sign="${who}">${sign(moodOf(s, who).sign)}</span>`
  const tagged = (s, who, text) =>
    `<span class="fp-name" ${names(s)[who].length > 4 ? 'data-long' : ''}>${text}</span>`
  const person = (s, who, size) =>
    `<button type="button" class="fp-who fp-${who}" data-who="${who}" data-fp="poke:${who}" ` +
    `aria-label="${names(s)[who]} 얼굴 눌러 보기">${frame(s, who, size)}${tagged(s, who, plate(s, who))}</button>`
  // 문장 끝에서 줄을 바꾼다. 뒤에 붙는 짧은 한마디가 혼자 서야 웃긴다.
  // 닫는 따옴표 뒤의 토씨는 따로 떨어지지 않게 묶는다.
  const beats = (text) =>
    `<span>${text.replace(/”(?=[가-힣])/g, '”\u2060').replace(/([.?!]) /g, '$1</span> <span>')}</span>`
  const spoken = (s, who) => beats(moodOf(s, who).text)
  const words = (s, who) => `<p class="fp-words" data-mood="${who}"><span>${spoken(s, who)}</span></p>`
  // 이번 계절에 하기로 한 일. 짝은 달마다 스스로 정한다.
  const enrolled = (s) => s.registered != null
  const plans = {
    child: (s) => ['이번 ' + seasons[seasonOf(s)], enrolled(s) ? '실컷 논다' : onceNow(s)?.name || childDirs[s.dir]?.name],
    // 기숙 학원에 보낸 동안에는 옆에 있어 줄 수가 없다. 계절 화면의 카드와 같은 말로 적는다.
    me: (s) => [
      '이번 ' + seasons[seasonOf(s)],
      enrolled(s) ? '한숨 돌린다' : boarding(s) && s.role === 'near' ? '전화를 기다린다' : meRoles[s.role]?.name,
    ],
    // 일자리를 잃은 동안에는 엔진이 야근을 골라도 그렇게 적지 않는다.
    partner: (s) => ['이번 달', on(s, 'jobless') ? '일자리 찾기' : s.partner.label],
  }
  const planText = (s, who) => {
    const [when, what] = plans[who](s)
    // 조금 넘치는 말은 글자를 줄여 한 줄에 넣는다. 많이 긴 말은 두 줄로 둔다.
    const [from, to] = who === 'child' ? [7, 8] : [10, 12]
    const snug = what?.length >= from && what.length <= to
    return what ? `<i>${when}</i><b${snug ? ' data-snug' : ''}>${what}</b>` : ''
  }
  const plan = (s, who) => `<span class="fp-plan" data-plan="${who}">${planText(s, who)}</span>`
  // 하트가 누구와 누구 사이인지. 선택지의 이름표와 같은 꼴이다. 긴 이름은 판 밖으로 나가서 줄인다.
  const withWhom = (s, key) =>
    key === '부부'
      ? '우리 부부'
      : `${s.name.length > 3 ? '아이' : s.name}<u>♥</u>${key === '신뢰' ? '나' : tell(s, '{짝}')}`
  // 숫자가 왜 이런지. 이야기에서 크게 움직인 것은 calendar.js 의 choose 가 s.why 에 적어 둔다.
  // 적힌 것이 없으면 엔진이 그 수치를 끌고 가는 까닭을 같은 조건에서 읽는다.
  const recent = ['이번 달', '지난달', '두 달 전']
  // 얼굴 밑은 한두 줄뿐이다. 이야기 제목이 다 안 들어가면 자르지 않고, 무엇에 관한 일이었는지만 말한다.
  const topicWords = {
    학교: '학교 일로',
    가족: '가족 일로',
    돈: '돈 문제로',
    이웃: '이웃 일로',
    학원: '학원 일로',
    친구: '친구 일로',
    몸: '건강 문제로',
    부부: '우리 부부 일로',
    집: '집에 생긴 일로',
    꿈: '진로 이야기로',
    입시: '입시 이야기로',
    놀이: '놀다가 생긴 일로',
    직장: '회사 일로',
    사춘기: '사춘기 일로',
    폰: '휴대폰 일로',
    할머니: '할머니 일로',
    사랑: '좋아하는 애 일로',
    명절: '명절에 있던 일로',
  }
  // s.why 에는 제목만 남아 있어 이야기책에서 주제를 되찾는다. 전에 저장한 판도 그대로 읽힌다.
  const topics = new Map()
  const topicOf = (s, name) => {
    const at = s.seed + '/' + name
    if (!topics.has(at))
      topics.set(at, [...storyBook().all.values()].find((e) => e.title === name || tell(s, e.title) === name)?.topic)
    return topics.get(at)
  }
  // 띄어쓰기와 따옴표는 반 글자가 안 된다. 상자 한 줄과 말풍선 두 줄에 들어가는 만큼만 제목을 쓴다.
  const wide = (text) => text.replace(/[ ‘’“”.,]/g, '').length + text.replace(/[^ ‘’“”.,]/g, '').length * 0.35
  const roomy = { child: 14.5, me: 9.6, partner: 9.6, couple: 13 }
  // 짧은 이름이면 '지난달 야근 때문에', 이야기 제목이면 따옴표로 묶어 '지난달 ‘전단지 돌리는 {아이}’ 일로'.
  const because = (s, { say, from }, who) => {
    const when = recent[limit(s.turn - from, 0, 2)],
      name = tell(s, say),
      plain = /^[가-힣 ]{1,7}$/.test(name) && !/([다요까니고서며면지기]|[^가-힣]달)$/.test(name),
      full = when + ' ' + (plain ? name + ' 때문에' : (/[“”‘’]/.test(name) ? name : `‘${name}’`) + ' 일로')
    if (wide(full) <= roomy[who]) return full
    const topic = topicWords[topicOf(s, name)]
    return topic ? when + ' ' + topic : when + '에 있던 일로'
  }
  const outings = (s) => s.board.filter((k) => acts[splitSlot(k)[0]].out).length
  const roots = {
    체력: (s) => [
      [s.role === 'work', `이번 ${seasons[seasonOf(s)]} 야근 때문에`],
      [apart(s), '혼자 다 하느라'],
      [s.role === 'near' && outings(s) >= 3, '학원에 데려다주느라'],
      [monthsSince(s, 'us') >= 8, '오래 못 쉬어서'],
    ],
    예민: (s) => [
      [s.현금 < 0, '통장이 비어서'],
      [s.체력 < 52, '내 몸이 지쳐서'],
      [s.부부 < 45, '부부 사이가 안 좋아서'],
      [s.스트레스 > 60, '아이가 힘들어해서'],
    ],
    배우자: (s) => [
      [s.partner.mode === 'work' && !on(s, 'jobless'), '이번 달 야근 때문에'],
      [s.role !== 'near' && outings(s) >= 3, '학원에 데려다주느라'],
    ],
    열정: (s) => [
      [s.피로 > 57, '몸이 지쳐서'],
      [s.스트레스 > 50, '스트레스가 쌓여서'],
      [lessonCount(s.board) > comfort(s), '학원이 너무 많아서'],
    ],
    피로: (s) => [
      [camp(s), '캠프가 빡빡해서'],
      [lessonCount(s.board) >= 3, `${has(s, 'academy') ? '학원이' : '과외가'} 주 ${lessonCount(s.board)}번이라`],
      [s.commute > 24, '학교가 멀어서'],
    ],
    스트레스: (s) => [
      [examName(s), '시험이 코앞이라'],
      [s.피로 > 57, '몸이 지쳐서'],
      [s.부부 < 40, '부부 사이가 안 좋아서'],
      [year(s) === 9 && learning(s), '고3이라'],
    ],
    신뢰: (s) => [
      [lessonCount(s.board) > comfort(s), '학원이 너무 많아서'],
      [monthsSince(s, 'near') >= 5, '옆에 오래 못 있어 줘서'],
      [year(s) >= 4 && year(s) <= 6, '사춘기라서'],
    ],
    부부: (s) => [
      [apart(s), '따로 지내서'],
      [s.현금 < 0, '돈 때문에'],
      [putOff(s, 'us') >= 5, `둘이 외출한 지 ${monthsWord(putOff(s, 'us'))} 돼서`],
      [s.role === 'work', '야근 때문에'],
    ],
  }
  const hurts = (key, n) => (badWhenHigh.includes(key) ? n > 0 : n < 0)
  // 한 사람에 하나만. 나빠진 까닭이 먼저고, 그중에는 크게 움직인 것이 먼저다.
  function whyOf(s, who) {
    const keys = { child: ['열정', '피로', '스트레스', '신뢰'], me: ['체력', '예민'], partner: ['배우자'], couple: ['부부'] }[who]
    const told = keys
      .map((key) => [key, s.why?.[key]])
      .filter(([key, w]) => w?.say && s.turn <= w.until && (hurts(key, w.by) || state(key, s[key]) === 'good'))
      .sort(([a, x], [b, y]) => hurts(b, y.by) - hurts(a, x.by) || Math.abs(y.by) - Math.abs(x.by))[0]
    if (told) return [told[0], told[1].by > 0, because(s, told[1], who)]
    const rank = (key) => ['good', 'mid', 'bad'].indexOf(state(key, s[key]))
    for (const key of [...keys].sort((a, b) => rank(b) - rank(a))) {
      const root = rank(key) && roots[key](s).find(([ok]) => ok)
      if (root) return [key, badWhenHigh.includes(key), root[1]]
    }
    return null
  }
  const whyText = (s, who) => {
    // 자리가 한 줄뿐이라, 내리막인 동안에는 까닭보다 그 말이 먼저다. 얼마나 더 올라와야 끝나는지도 적는다.
    const fall = notes(s, { couple: '부부', child: '열정' }[who])
    if (fall) return `<b class="${fall.state === 'held' ? 'good' : 'bad'}">${who === 'child' ? '의욕 ' : ''}${fall.word}</b> ${fall.left}`
    const [key, up, text] = whyOf(s, who) || []
    if (!key) return ''
    // 부부 하트 밑에는 이름이 벌써 적혀 있다.
    const name = who === 'couple' ? '' : meta[key][1] + ' '
    return `<b class="${hurts(key, up ? 1 : -1) ? 'bad' : 'good'}">${name}${arrow(up)}</b> ${text}`
  }
  const why = (s, who) => `<span class="fp-why" data-why="${who}">${whyText(s, who)}</span>`
  // 선 아래로 내려가 매주 더 멀어지는 사이에는 그렇게 적어 둔다.
  const slideWord = (s, key) => {
    const fall = notes(s, key)
    return fall ? `<span>${fall.word}</span><span>${fall.left}</span>` : ''
  }
  const sliding = (s, key) => `<em class="fp-slide" data-fall="${key}" data-slide="${falling(s, key)}">${slideWord(s, key)}</em>`
  function tie(s, key, at) {
    const v = seenValue(s, key)
    return (
      `<span class="fp-tie fp-${at}" role="meter" aria-label="${aloud(s, key)}" ` +
      `aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}" aria-valuetext="${valueText(s, key, v)}">${heart(s, key)}` +
      (key === '부부' ? slope(s, key) : '') +
      `<span class="fp-tag" data-word="${key}"><i>${withWhom(s, key)}</i> ` +
      `<b>${(key === '부부' && coupleState(s)) || between(key, v)}</b></span>${key === '부부' ? why(s, 'couple') : ''}` +
      `${key === '신뢰' ? `<span class="fp-fell">${slope(s, key)}${sliding(s, key)}</span>` : ''}</span>`
    )
  }
  function rope(s, key, d) {
    const v = seenValue(s, key)
    return (
      `<g class="fp-rope" data-k="${key}" data-lv="${state(key, v)}" style="--v:${limit(v)}">` +
      ['a', 'b', 'c'].map((c) => `<path class="${c}" d="${d}"/>`).join('') +
      '</g>'
    )
  }
  // 피곤함과 스트레스가 위험한 선에 가깝거나 10 넘게 움직였을 때만 무슨 뜻인지 한 줄로 풀어 준다.
  const pressing = ['피로', '스트레스']
  function gaugeNote(s, key, n) {
    if (!pressing.includes(key) || enrolled(s)) return null
    const now = Math.round(limit(s[key])),
      was = Math.round(limit(limit(s[key]) - n)),
      by = Math.abs(now - was),
      line = redLine(key),
      left = line - now,
      tired = key === '피로',
      name = tired ? '피곤함이' : '스트레스가',
      // 해마다 같은 글만 나오지 않게 달을 보고 돌려쓴다.
      turn = (...texts) => texts[s.turn % texts.length]
    const harm = tired
      ? turn('배운 게 잘 안 남아요', '코피를 쏟거나 앓아누울 수 있어요')
      : has(s, 'academy') && !highs[highKind(s)].dorm
        ? turn('학원을 빠지거나 방문을 잠글 수 있어요', '의욕도 같이 떨어져요')
        : '의욕도 같이 떨어져요'
    const say = (rank, text) => ({ key, rank: rank * 1000 + by, text })
    if (left <= 0 && was < line) return say(5, `${name} ${line}을 넘었어요. 이대로 두면 ${harm}.`)
    if (left <= 0 && now > was)
      return say(4, `${name} 벌써 ${line}을 넘었는데 더 올랐어요. ${turn('쉬는 저녁을 늘려 주세요.', '당분간은 좀 쉬게 해 주세요.')}`)
    if (left <= 0) return say(3, `${name} 좀 내려왔지만 아직 위험해요. ${line} 아래로 내려갈 때까지 더 쉬게 해 주세요.`)
    if (was >= line)
      return say(3, `${name} ${line} 아래로 내려왔어요. ${tired ? '이제 배운 게 전보다 잘 남아요.' : '한고비는 넘겼어요.'}`)
    if (left <= 10 && now > was) return say(2, `${name} ${line}을 넘으면 ${harm}. 이제 ${left} 남았어요.`)
    if (by < 10) return null
    if (now > was) return say(1, `${name} 한꺼번에 ${by} 올랐어요. 위험한 ${line}까지는 ${left} 남았어요.`)
    // 배우는 힘은 피곤함 56부터, 의욕은 스트레스 50부터 깎인다.
    if (was > 56) return say(1, `${name} ${by} 줄었어요. ${tired ? '덜 지치면 같은 시간을 공부해도 더 많이 배워요.' : '이만하면 의욕도 덜 떨어져요.'}`)
    // 한참 낮은데 ‘위험한 데까지 얼마’라고 하면 걱정하라는 말로 들린다.
    if (now < 40) return say(1, `${name} ${by} 줄었어요. ${turn('이 정도면 한동안 걱정 없어요.', '지금은 마음 놓아도 돼요.')}`)
    return say(1, `${name} ${by} 줄어서 위험한 ${line}까지 ${left} 남았어요.`)
  }
  // 고른 일로 막대가 어디에서 어디로 갔는지. 크게 움직인 것부터 넷까지 보이고, 돈과 과목은 칩으로 남긴다.
  function gaugeRows(s, moved) {
    if (!ready() || s.turn === lastTurn(s)) return chipRow(movedChips(s, moved))
    const list = tidy(moved),
      heart = list.filter(([key, n]) => Math.abs(n) >= 1 && !moneyKeys.includes(key) && meta[key] && s[key] != null && !skills.includes(key)),
      top = heart.toSorted((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4),
      rest = list.filter((m) => !top.includes(m)),
      // 풀이는 한 줄만. 둘 다 할 말이 있으면 더 급한 쪽 것을 적는다.
      note = top.map(([key, n]) => gaugeNote(s, key, n)).filter(Boolean).sort((a, b) => b.rank - a.rank)[0]
    const rows = top.map(([key, n]) => {
      const [owner, what] = chipName(key),
        now = limit(s[key]),
        was = limit(now - n),
        good = better(key, n),
        by = Math.round(now) - Math.round(was),
        high = badWhenHigh.includes(key),
        // 얼마나 급한지도 같이 적는다. 위험한 칸에 들어간 수치는 붉은 글씨다.
        lv = state(key, now)
      return (
        `<li class="${good ? 'good' : 'bad'}" data-lv="${lv}" style="--a:${Math.min(was, now)};--b:${Math.max(was, now)};--was:${was};--now:${now};--z:${redLine(key)}">` +
        `<span><i>${owner}</i> ${what}</span><em class="fl-track"><u></u><s></s>` +
        `<i class="fl-zone${high ? ' high' : ''}">${pressing.includes(key) ? `<small>${redLine(key)}</small>` : ''}</i></em>` +
        `<b><small>${Math.round(was)}</small><i> → </i>${Math.round(now)}</b>` +
        `<strong class="fl-by">${by ? arrow(by > 0) + Math.abs(by) : ''}</strong></li>` +
        (note?.key === key ? `<li class="fl-gnote" data-lv="${lv}">${note.text}</li>` : '')
      )
    })
    return (rows.length ? `<ul class="fl-gauges">${rows.join('')}</ul>` : '') + chipRow(movedChips(s, rest))
  }
  const bars = (s, keys, tail = '') =>
    `<div class="fp-bars" title="검은 눈금은 이번 계절을 시작할 때 값이고, 붉은 눈금부터는 위험해요.">${keys.map((key) => bar(s, key)).join('')}${tail}</div>`
  const desk = (s, who, keys) =>
    `<div class="fp-box fp-of-${who}">${words(s, who)}${bars(s, keys, why(s, who) + plan(s, who))}</div>`
  const home = (s) =>
    '<div class="fp-home">' +
    '<svg class="fp-ropes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="fp-roof" d="M50 20L91 84H9Z"/>' +
    rope(s, '신뢰', 'M50 24L10 82') +
    rope(s, '다른신뢰', 'M50 24L90 82') +
    rope(s, '부부', 'M12 80Q50 87 88 80') +
    '</svg>' +
    `<div class="fp-top"><div class="fp-say">${words(s, 'child')}${why(s, 'child')}</div>${person(s, 'child', 104)}` +
    `${bars(s, ['친구', '열정', '피로', '스트레스'])}${plan(s, 'child')}</div>` +
    tie(s, '신뢰', 'left') +
    tie(s, '다른신뢰', 'right') +
    `<div class="fp-base">${person(s, 'me', 84)}${tie(s, '부부', 'mid')}${person(s, 'partner', 84)}</div>` +
    `<div class="fp-boxes">${desk(s, 'me', ['체력', '예민'])}${desk(s, 'partner', ['배우자'])}</div></div>`

  // 누르면 수첩의 그 갈피가 열리는 칸
  const door = (cls, tab, title, body, more = '') =>
    `<button type="button" class="${cls}" data-fp="book:${tab}"${more} title="${title}">${body}</button>`
  const shades = ['bad', 'mid', 'good', 'good', 'good']
  // 대학에 등록하면 과목 점수는 할 일을 다 했다. 그 자리에 어디로 가는지를 적는다.
  function campus(s) {
    const weeks = (lastTurn(s) + 1 - s.turn) * 4 - s.week
    return (
      `<div class="fp-campus">${pic('cap', 40)}<p><i>${tell(s, '{아이}이/가 갈 곳')}</i>` +
      `<b>${colleges[s.registered].title}</b><span>${weeks > 0 ? `입학까지 <b>${weeks}주</b>` : '이제 입학이에요'}</span></p></div>`
    )
  }
  function subjects(s) {
    if (enrolled(s)) return campus(s)
    const cells = six.map((key) => {
      const v = seenValue(s, key),
        { level, word } = standing(s, key)
      return (
        `<span class="fp-sub" data-k="${key}" data-lv="${shades[level]}" ` +
        `style="--v:${limit(v)};--p:${normOf(s)}">` +
        `<i>${subject(key)}</i>${number(v)}${track}<em>${word}</em></span>`
      )
    })
    // 숫자만 여섯 개 있으면 누구 점수인지 모른다. 얼굴 아래 이름표와 같은 색으로 주인을 적는다.
    return (
      `<div class="fp-grades"><span class="fp-whose">${s.name}의 과목 실력</span>` +
      `${door('fp-subs', '아이', '세로줄은 같은 학년 보통 실력이에요. 누르면 자세히 볼 수 있어요.', cells.join(''))}</div>`
    )
  }
  function monthly(s) {
    const { net } = monthMoney(s, true),
      plus = net > 0
    if (Math.abs(net) < 1) return '보통 한 달에 <b>남는 돈이 없어요</b>'
    const rest = `${arrow(plus)} ${man(Math.abs(net))} ${plus ? '남아요' : '모자라요'}`
    return `보통 한 달에 <b class="${plus ? 'up' : 'down'}">${rest}</b>`
  }
  function bank(s) {
    const v = seenValue(s, '현금')
    return door(
      'fp-bank',
      '우리 집',
      '살림을 자세히 봐요',
      `${pic('현금', 30)}<span class="fp-cash"><i>통장</i><b class="fp-n" data-cash>${man(v)}</b></span>` +
        `<span class="fp-net"><span data-net>${monthly(s)}</span><small data-debt>${owed(s)}</small></span>`,
      ` data-k="현금" data-lv="${state('현금', v)}"`,
    )
  }
  // 은행에서 빌린 500만 원은 1년에 한 번 갚을지 정하는 돈이라 다달이 갚는 대출과 따로 센다(crises.js).
  const loan = (s) => (on(s, 'debt') ? 500 : 0)
  const debts = (s) => s.debt + loan(s)
  // 통장 칸의 작은 줄. 갚을 돈과, 보통 달에는 없는 이번 달 목돈을 적는다.
  const owed = (s) => {
    const bill = yearlyBills[month(s)]
    return [
      // 둘 다 있는 달에는 낮은 화면에서 덜 급한 말(span)을 빼고 한 줄로 적는다.
      debts(s) > 0 && (bill ? '<span>갚을 </span>대출 ' : '갚을 대출 ') + man(debts(s)),
      bill && `<span>이번 달은 </span>${bill[0]} ${bill[1]}만 더${debts(s) > 0 ? '<span> 나가요</span>' : ' 나가요'}`,
    ]
      .filter(Boolean)
      .join(', ')
  }
  function left({ months, weeks }) {
    if (weeks <= 0) return '바로 지금이에요'
    if (weeks <= 1) return '다음 주예요'
    if (months < 3) return weeks + '주 남았어요'
    const y = Math.floor(months / 12),
      m = months % 12
    return [y && y + '년', m && (y ? m + '개월' : monthWords[m] + ' 달')].filter(Boolean).join(' ') + ' 남았어요'
  }
  // 졸업이나 방학은 고비가 아니라 그냥 오는 날이다. 시험 앞에서만 지금 이대로면 어디쯤인지 함께 적는다.
  const easyDay = /졸업|방학|끝나는 날|가족회의/
  const ahead = (goal) => {
    const easy = easyDay.test(goal.name),
      word = !easy && typeof paceWord === 'function' ? paceWord(s) : ''
    return (
      `<span><i>${easy ? '다가오는 날' : '다음 고비'}</i> <b>${plain(goal.name)}</b>` +
      `${word ? `<small>${word}</small>` : ''}</span><em>${left(goal)}</em>`
    )
  }
  function nextGoal(s) {
    const goal = milestone(s)
    return goal ? door('fp-next', '학교', '다가오는 일을 봐요', pic('calendar', 24) + ahead(goal)) : ''
  }
  // 접힌 줄에는 한 사람에 하나씩, 가장 걱정되는 것만 보인다. 다 괜찮으면 첫째 것이다.
  // 화면이 길어 자리가 남으면 나머지도 다 보인다(panel.css).
  const theirs = { me: ['체력', '예민'], child: ['친구', '열정', '피로', '스트레스'], partner: ['배우자'] }
  const grave = (s, key) => ['good', 'mid', 'bad'].indexOf(state(key, s[key]))
  // 친구 사이는 보통 때는 안 보인다. 친구를 잃는 큰일이 벌어졌거나 45 아래로 내려가면 꺼내 놓는다.
  const lonely = (s) =>
    !finished(s) && (Math.round(s.친구) < 45 || [affairOf(s), scarOf(s)].some((e) => e?.push?.친구))
  // 접힌 줄에서 아이 몫은 셋이다. 친구 사이가 들어오면 가장 덜 급한 하나가 비켜 준다. must 는 방금 움직인 수치다.
  const urgent = (s, key) => grave(s, key) * 100 + (badWhenHigh.includes(key) ? s[key] : 100 - s[key])
  function lineup(s, who, must) {
    if (who !== 'child') return theirs[who]
    let list = ['열정', '피로', '스트레스']
    for (const key of [lonely(s) && '친구', must])
      if (key && !list.includes(key)) {
        const out = list.filter((k) => k !== '친구').reduce((a, b) => (urgent(s, b) < urgent(s, a) ? b : a))
        list = theirs.child.filter((k) => k === key || (k !== out && list.includes(k)))
      }
    return list
  }
  const worst = (s, who) => lineup(s, who).reduce((a, b) => (grave(s, b) > grave(s, a) ? b : a))
  function mini(s, who, size) {
    const now = worst(s, who),
      list = lineup(s, who)
    const lines = theirs[who].map(
      (key) =>
        `<span class="fp-line${key === now ? ' on' : ''}${key === list[0] ? ' first' : ''}" ${gauge(s, key)}${list.includes(key) ? '' : ' hidden'}><i>${meta[key][1]}</i>` +
        `${number(seenValue(s, key))}${byMark(s, key, seenValue(s, key))}${rail(s, key, seenValue(s, key))}</span>`,
    )
    return (
      `<span class="fp-mini" data-who="${who}">${frame(s, who, size)}` +
      `${tagged(s, who, names(s)[who])}${lines.join('')}</span>`
    )
  }
  // 접힌 줄의 한마디는 지금 가장 힘든 사람 것이다. 똑같이 나쁘면 빨간 것이 많은 사람, 다 괜찮으면 아이.
  const cares = { child: ['열정', '피로', '스트레스', '신뢰'], me: ['체력', '예민', '현금'], partner: ['배우자', '부부'] }
  const strain = (s, who) => {
    const marks = cares[who].map((key) => grave(s, key))
    return Math.max(...marks) * 10 + (moodOf(s, who).heavy ? 5 : 0) + marks.filter((n) => n > 1).length
  }
  function mutter(s) {
    const who = ['child', 'me', 'partner'].reduce((a, b) => (strain(s, b) > strain(s, a) ? b : a))
    // 자리가 한 줄이라 한 주는 한마디, 한 주는 숫자의 까닭을 적는다.
    const root = s.week % 2 && whyText(s, who)
    return `<i data-of="${who}">${names(s)[who]}</i><span>${root || moodOf(s, who).text}</span>`
  }
  const soon = (s) => {
    const goal = milestone(s)
    return goal ? ahead(goal) : ''
  }
  // ── 요즘 챙길 것 ──
  // 접힌 줄에는 한 줄만 들어간다. 아직 못 챙기는 것이 먼저고, 둘 다 못 챙기면 한 주씩 번갈아 적는다.
  function careLine(s) {
    const all = caresOf(s),
      bad = all.filter((t) => !t.ok),
      t = (bad.length ? bad : all)[bad.length > 1 ? s.week % 2 : 0]
    return t ? `<span class="fp-care" data-kind="${t.kind}" data-hot="${t.hot}"${t.ok ? ' data-ok' : ''}><b>${t.name}</b><span>${t.brief}</span></span>` : ''
  }
  // 휴대폰의 접힌 줄 맨 위에는 이대로면 어디쯤인지가 늘 있고, 챙길 일이 있으면 그 이름이 옆에 붙는다.
  const topLine = (s) => {
    const way = typeof wayWord === 'function' ? wayWord(s) : ''
    return (way && `<span class="fp-way">${way}</span>`) + careLine(s)
  }
  // 펼친 판의 맨 위. 무슨 일이고, 얼마나 심하고, 무엇을 하면 되고, 지금 고른 것이 도움이 되는지 적는다.
  const quotedName = (x) => `‘${x}’`
  function careNow(s, t) {
    const job = meRoles[s.role]?.name,
      way = childDirs[s.dir]?.name,
      { role = [], dir = [] } = t.help || {},
      good = [role.includes(s.role) && job, dir.includes(s.dir) && way].filter(Boolean)
    if (good.length) return `지금 고른 ${good.map(quotedName).join(', ')} 덕분에 ${{ affair: '더 커지지 않아요', slide: '매주 조금씩 올라가요', spell: '빨리 지나가요', scar: '나아지고 있어요' }[t.kind]}.`
    if (t.ok) return '얼마 전에 잘 챙긴 덕분에 한 달 남짓은 더 안 내려가요.'
    // 카드 이름은 모두 ‘-다’로 끝나서 조사가 하나로 맞는다.
    return `지금 고른 ${[job, way].filter(Boolean).map(quotedName).join('와 ')}는 도움이 안 돼요. ${
      role.length && !camp(s) ? '‘시간표 바꾸기’에서 내가 할 일을 바꿀 수 있어요.' : '다음 계절 방향을 정할 때 바꿀 수 있어요.'
    }`
  }
  const careCards = (s) =>
    caresOf(s)
      .map((t) => {
        const { slide } = t,
          v = slide ? slide.now : t.heat
        const how = slide
          ? `<em>${slide.word}</em>`
          : t.kind === 'affair'
            ? `<small>${t.weeks}주째</small><em>${t.word}</em>`
            : ''
        const line =
          v == null
            ? ''
            : `<span class="fp-meter" data-kind="${t.kind}" style="--v:${v};--z:${slide?.edge || 0};--end:${slide?.safe || 100}" role="img" aria-label="${slide ? `지금 ${v}, ${slide.left}` : `${bigForms.wordOf(v)}`}">` +
              `<i>${slide ? { 부부: '부부 사이', 신뢰: tell(s, '{아이}이랑/랑 나'), 열정: tell(s, '{아이} 의욕') }[slide.key] : '얼마나 심한지'}</i>` +
              `<span class="fp-t"><u class="fp-f"></u>${slide ? `<s class="fp-edge" style="--at:${slide.edge}"></s><s class="fp-safe" style="--at:${slide.safe}"></s>` : ''}</span>` +
              `<b class="fp-n">${slide ? v : t.kind === 'affair' ? '' : v}</b>${slide ? `<small>${slide.left}</small>` : ''}</span>`
        return (
          `<article class="fp-card" data-kind="${t.kind}" data-hot="${t.hot}"${t.ok ? ' data-ok' : ''}><h3>${t.name}${how}</h3>${line}` +
          `<p>${slide ? `${t.ok ? '' : `${t.tip}. `}${slide.safe}를 넘으면 챙기지 않아도 저절로 ${slide.fall}지지 않아요.` : t.tip.replace(/([가-힣])$/, '$1.')}</p>` +
          `<p class="fp-nowdo">${careNow(s, t)}</p></article>`
        )
      })
      .join('')
  // 좁은 화면에서는 다음 고비 대신 배치표를 붙인다. 다음 고비는 맨 위 길에 적혀 있다.
  const rungsOf = (s) => (typeof ladderStrip === 'function' ? ladderStrip(s) : soon(s))
  // 휴대폰에서 접혀 있는 한 줄. 펼친 판처럼 아이가 가운데고 내가 왼쪽, 짝이 오른쪽이다.
  function strip(s) {
    const v = seenValue(s, '현금'),
      kid = s.name.length > 2 ? '아이' : s.name,
      both = (key, name) => `<span class="fp-both">${heart(s, key)}<i>${name}</i></span>`
    return (
      '<button type="button" class="fp-strip" data-fp="fold" ' +
      'aria-expanded="false" aria-controls="fp-full" aria-label="가족 판 펼치기">' +
      `<span class="fp-careline" data-careline="top">${topLine(s)}</span>` +
      `<span class="fp-chain">${mini(s, 'me', 44)}${both('신뢰', '나·' + kid)}` +
      `${mini(s, 'child', 44)}${both('다른신뢰', kid + '·' + tell(s, '{짝}'))}` +
      `${mini(s, 'partner', 44)}${both('부부', '부부')}</span>` +
      `<span class="fp-purse" data-k="현금" data-lv="${state('현금', v)}"><i>통장</i>` +
      `<b class="fp-n" data-cash style="--len:${man(v).length}">${man(v)}</b><em></em></span>` +
      `<span class="fp-mutter">${mutter(s)}</span><span class="fp-ladder" data-ladder>${rungsOf(s)}</span></button>`
    )
  }
  function familyPanel(s) {
    if (!s?.family) return ''
    const html =
      '<section class="fp" aria-label="우리 가족">' +
      '<button type="button" class="fp-below" data-fp="below" tabindex="-1" ' +
      'aria-hidden="true" hidden></button>' +
      `${strip(s)}<div class="fp-full" id="fp-full"><div class="fp-cares" data-cares>${careCards(s)}</div>` +
      `${home(s)}<p class="fp-key"><b>이번 계절을 시작할 때 값</b><b>여기부터 위험해요</b></p>${subjects(s)}${typeof fridgeDoor === 'function' ? fridgeDoor(s) : ''}${bank(s)}<div data-next>${nextGoal(s)}</div></div>` +
      '<p class="fp-sr fp-voice" role="status"></p></section>'
    glide(s)
    return html
  }
  // 붙은 다음 화면에서 지금 값으로 미끄러진다.
  function glide(s) {
    if (shown.s !== s) {
      Object.assign(shown, { s, v: {} })
      purse = null
    }
    release()
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => requestAnimationFrame(settle))
  }
  // 시험이나 원서처럼 오른쪽 종이를 다른 일에 쓰는 화면에서 그림 아래에 놓는 납작한 줄
  function familyStrip(s) {
    if (!s?.family) return ''
    const v = seenValue(s, '현금')
    const one = (who) =>
      `<span class="fp-one" data-who="${who}">${frame(s, who, 56)}${tagged(s, who, names(s)[who])}</span>`
    const html =
      '<section class="fp fp-lean" aria-label="우리 가족"><div class="fp-crew">' +
      `${one('me')}<span class="fp-near">${heart(s, '신뢰')}<span data-word="신뢰"><i>${withWhom(s, '신뢰')}</i> ` +
      `<b>${between('신뢰', seenValue(s, '신뢰'))}</b></span></span>` +
      `${one('child')}${bar(s, '피로')}${one('partner')}` +
      `<span class="fp-till" data-k="현금" data-lv="${state('현금', v)}"><i>통장</i>` +
      `<b class="fp-n" data-cash>${man(v)}</b></span></div>` +
      `<p class="fp-mutter">${mutter(s)}</p><p class="fp-careline" data-careline>${careLine(s)}</p><p class="fp-sr fp-voice" role="status"></p></section>`
    glide(s)
    return html
  }

  // ── 움직임 ──────────────────────────────────────────
  // 가족 판이 있으면 그 판, 없으면 그림 아래의 납작한 줄
  const box = () =>
    typeof document === 'undefined'
      ? null
      : document.querySelector('.fp:not(.fp-lean)') || document.querySelector('.fp-lean')
  const ready = () => typeof s !== 'undefined' && !!s?.family
  // 접힌 줄과 펼친 판에 같은 수치가 있다. 지금 눈에 보이는 쪽만 고른다.
  const seen = (root, query) => {
    const skip = root.dataset.open === 'true' ? '.fp-ropes, .fp-strip' : '.fp-ropes'
    return [...root.querySelectorAll(query)].find((el) => el.getClientRects().length && !el.closest(skip))
  }
  const again = (el, cls, ms) => {
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
    clearTimeout(el[cls])
    el[cls] = setTimeout(() => el.classList.remove(cls), ms)
  }
  let purse = null,
    goal = null,
    turning = 0
  // 통장은 숫자가 굴러가다 멈춘다.
  function rollCash(root, to) {
    const nodes = root.querySelectorAll('[data-cash]')
    const put = (n) =>
      nodes.forEach((el) => {
        el.textContent = man((purse = n))
        el.style.setProperty('--len', el.textContent.length)
      })
    if (goal === to && turning) return
    cancelAnimationFrame(turning)
    turning = 0
    goal = to
    if (purse == null || still() || Math.abs(to - purse) < 1) return put(to)
    const from = purse
    let start = 0
    const step = (now) => {
      start ||= now
      const t = limit((now - start) / 480, 0, 1)
      put(t < 1 ? from + (to - from) * (1 - (1 - t) ** 3) : to)
      turning = t < 1 ? requestAnimationFrame(step) : 0
    }
    turning = requestAnimationFrame(step)
  }
  // 접힌 줄에서 한 사람의 어느 수치를 보일지 바꾼다.
  function spotlight(mini, key, moved = false) {
    const list = lineup(s, mini.dataset.who, key)
    for (const line of mini.querySelectorAll('.fp-line')) {
      const now = line.dataset.k === key
      if (now && !line.classList.contains('on')) again(line, 'fp-pop', 400)
      // 접힌 줄에서는 괜찮은 수치를 안 적는다. 방금 움직인 것은 잠깐 적어 둔다.
      if (now && moved) again(line, 'fp-lit', 3200)
      line.classList.toggle('on', now)
      line.classList.toggle('first', line.dataset.k === list[0])
      line.hidden = !list.includes(line.dataset.k)
    }
  }
  function jump(el, v) {
    el.classList.add('fp-jump')
    el.style.setProperty('--v', limit(v))
    void el.getBoundingClientRect()
    el.classList.remove('fp-jump')
  }
  function setValue(el, key, v) {
    const own = six.includes(key)
    el.style.setProperty('--v', limit(v))
    el.dataset.lv = own ? shades[standing(s, key).level] : state(key, v)
    if (own) {
      el.style.setProperty('--p', normOf(s))
      el.querySelector('em').textContent = standing(s, key).word
    }
    const n = el.querySelector('.fp-n')
    if (n) n.textContent = Math.round(v)
    const meter = el.closest('[role=meter]')
    meter?.setAttribute('aria-valuenow', Math.round(v))
    if (own) return
    meter?.setAttribute('aria-valuetext', valueText(s, key, v))
    const by = el.querySelector('.fp-by'),
      was = el.querySelector('.fp-was')
    if (by) {
      by.textContent = byText(s, key, v)
      by.dataset.look = byLook(s, key, v)
    }
    if (was) {
      was.hidden = !drift(s, key, v)
      was.style.setProperty('--at', limit(s.since?.[key] ?? 0))
    }
  }
  // 바뀐 글만 갈아 끼운다. 브라우저가 고쳐 적은 HTML 과는 글자로 비교할 수 없어 마지막에 쓴 것을 기억한다.
  const wrote = new WeakMap()
  function swap(el, html, quiet) {
    const last = wrote.get(el)
    wrote.set(el, html)
    if (last === html) return
    if (last == null) {
      const t = document.createElement('template')
      t.innerHTML = html
      if (t.innerHTML === el.innerHTML) return
    }
    el.innerHTML = html
    if (!quiet) again(el, 'fp-pop', 400)
  }
  function poke(who) {
    const root = box(),
      spot = root?.querySelector(`.fp-${who}`)
    if (!spot) return
    again(spot.querySelector('.fp-frame'), 'fp-squish', 420)
    const said = root.querySelector(`.fp-full [data-mood=${who}]`)
    swap(said.firstElementChild, `<q>${quip(s, who)}</q>`)
    clearTimeout(said.back)
    said.back = setTimeout(() => said.isConnected && swap(said.firstElementChild, spoken(s, who)), 2600)
  }
  // 판을 다시 그리지 않고 지금 값으로 맞춘다.
  function panelRefresh() {
    release()
    settle()
  }
  // 내리막에 들어서거나 멈춘 주에 하트와 막대의 화살표를 바로 바꾼다.
  function panelMarks() {
    const root = box()
    if (!root || !ready()) return
    for (const el of root.querySelectorAll('[data-slide][data-k]')) el.dataset.slide = falling(s, el.dataset.k)
    for (const el of root.querySelectorAll('[data-fall]')) {
      el.dataset.slide = falling(s, el.dataset.fall)
      swap(el, slideWord(s, el.dataset.fall))
    }
    for (const who of ['couple', 'child']) root.querySelectorAll(`[data-why=${who}]`).forEach((el) => swap(el, whyText(s, who)))
    for (const el of root.querySelectorAll('.fp-bar[data-k="친구"]')) el.hidden = !lonely(s)
    root.querySelectorAll('[data-careline]').forEach((el) => swap(el, el.dataset.careline ? topLine(s) : careLine(s)))
    root.querySelectorAll('[data-cares]').forEach((el) => swap(el, careCards(s), true))
    if (typeof fridgeRefresh === 'function') fridgeRefresh()
  }
  // 월말에는 값이 먼저 바뀌고 종이는 조금 뒤에 뜬다. 그 사이 통장 숫자는 종이를 기다린다.
  // 종이가 끝내 안 오거나 판을 새로 그리면 그냥 지금 값으로 맞춘다.
  let waiting = 0
  function release() {
    clearTimeout(waiting)
    waiting = 0
  }
  function settle() {
    const root = box()
    if (!root || !ready()) return
    for (const mini of root.querySelectorAll('.fp-mini'))
      if (!mini.busy) spotlight(mini, worst(s, mini.dataset.who))
    for (const el of root.querySelectorAll('[data-k]')) {
      const key = el.dataset.k
      if (key === '현금' && waiting) continue
      if (key === '현금') el.dataset.lv = state(key, s[key])
      else setValue(el, key, s[key])
      shown.v[key] = s[key]
    }
    shown.s = s
    if (!waiting) rollCash(root, s.현금)
    for (const el of root.querySelectorAll('[data-word]'))
      el.querySelector('b').textContent = (el.dataset.word === '부부' && coupleState(s)) || between(el.dataset.word, s[el.dataset.word])
    for (const el of root.querySelectorAll('[data-mood]'))
      swap(el.firstElementChild, spoken(s, el.dataset.mood))
    for (const el of root.querySelectorAll('[data-face]')) {
      const { face: who, look, size } = el.dataset,
        now = moodOf(s, who).face
      if (now === look) continue
      el.dataset.look = now
      el.firstElementChild.innerHTML = face(s, who, now, +size)
      again(el, 'fp-hop', 420)
    }
    for (const el of root.querySelectorAll('[data-sign]')) swap(el, sign(moodOf(s, el.dataset.sign).sign))
    panelMarks()
    const put = (query, html) => root.querySelectorAll(query).forEach((el) => swap(el, html))
    for (const who of ['child', 'me', 'partner']) put(`[data-plan=${who}]`, planText(s, who))
    for (const who of ['child', 'me', 'partner', 'couple']) put(`[data-why=${who}]`, whyText(s, who))
    put('[data-net]', monthly(s))
    put('[data-debt]', owed(s))
    put('[data-next]', nextGoal(s))
    put('.fp-mutter', mutter(s))
    put('[data-ladder]', rungsOf(s))
    put('.fp-child > .fp-name', plate(s, 'child'))
    peek()
    // 새 화면은 그림 높이가 정해진 뒤에 한 번 더 잰다.
    setTimeout(peek, 360)
  }
  // 휴대폰에서는 접힌 줄이 보기를 가릴 때가 있다. 고르기 전에 볼 값까지 다 보여야 보인 것이다.
  function behind() {
    const root = box()
    if (!root?.querySelector('.fp-strip')?.getClientRects().length || root.dataset.open === 'true') return []
    const edge = root.getBoundingClientRect().top - 2,
      low = (el) => el.getBoundingClientRect().bottom > edge
    return [...document.querySelectorAll('#under .fl-pick, #under .fl-next')]
      .map((el) => ({ el, end: el.querySelector('.fl-body') || el, name: el.querySelector('.fl-body > b') || el }))
      .filter(({ end }) => low(end))
      .map((x) => ({ ...x, whole: low(x.name) }))
  }
  // 가려진 것이 있으면 줄 안 오른쪽에 알린다. 줄 밖에 걸면 보기의 말을 덮는다. 선택지가 떠오르는 때에 맞춰 뜬다.
  function peek() {
    const root = box(),
      tip = root?.querySelector('.fp-below')
    if (!tip) return
    root.born ??= performance.now()
    const left = behind(),
      gone = left.filter((x) => x.whole && x.el.matches('.fl-pick')).length
    const text = !left.length
      ? ''
      : gone
        ? `고를 게 아래에 ${['', '하나', '둘', '셋', '넷'][gone] || gone + '개'} 더`
        : left[0].el.querySelector('.chipRow')
          ? '바뀌는 게 더 있어요'
          : '아래에 더 있어요'
    if (text === tip.textContent) return
    const wait = parseFloat(left[0]?.el.parentElement.style.getPropertyValue('--wait')) || 0
    tip.style.setProperty('--wait', Math.max(0, root.born + wait - performance.now()) + 'ms')
    tip.textContent = text
    tip.hidden = !text
  }
  function goBelow() {
    const last = behind().at(-1)
    if (!last) return
    const far = last.el.getBoundingClientRect().bottom - box().getBoundingClientRect().top
    scrollBy({ top: far + 12, behavior: still() ? 'auto' : 'smooth' })
  }
  // 움직인 것을 합치고 큰 것부터 줄 세운다. 과목은 한 점이 크고, 돈은 한 자리가 다르다.
  const weigh = ([key, n]) => Math.abs(n) * (moneyKeys.includes(key) ? 0.12 : six.includes(key) ? 2.5 : 1)
  function tidy(moved) {
    const total = new Map()
    for (const [name, n] of moved || []) {
      const key = effectAlias[name] || name
      total.set(key, (total.get(key) || 0) + n)
    }
    return [...total].filter(([, n]) => Math.abs(n) >= 0.5).sort((a, b) => weigh(b) - weigh(a))
  }
  const better = (key, n) => (badWhenHigh.includes(key) ? n < 0 : n > 0)
  const ownerOf = (key) => meta[key]?.[0] || (moneyKeys.includes(key) ? 'home' : 'child')
  const label = (key) =>
    meta[key] ? tell(s, meta[key][1]) : six.includes(key) ? subject(key) : statName(s, key)
  const faceSpot = (root, key) =>
    seen(root, `[data-who=${{ me: 'me', partner: 'partner' }[ownerOf(key)] || 'child'}] .fp-frame`)
  // 숫자가 뜰 자리. 접힌 줄은 막대가 가늘어 주인 얼굴 위에 이름까지 붙여 띄운다.
  function spotOf(root, key) {
    const bare = seen(root, `[data-k="${key}"]`),
      line = bare?.classList.contains('fp-line')
    return { at: (!line && bare) || faceSpot(root, key), named: !bare || line }
  }
  function badge(cls, key, text, named) {
    const tag = document.createElement('span')
    tag.className = cls
    tag.setAttribute('aria-hidden', 'true')
    const about = named ? label(key) : ['bond', 'other', 'couple'].includes(ownerOf(key)) ? '♥' : ''
    tag.innerHTML = (about && `<i>${about}</i>`) + text
    return tag
  }
  // 바뀌는 숫자는 가리지 않는다. 막대는 숫자 왼쪽, 나머지는 위쪽 모서리에 앉고, 곁의 것과 겹치면 위로 비킨다.
  // 휴대폰의 접힌 줄은 글자가 촘촘해서, 얼굴 그림 위와 하트 머리와 '통장' 글자 왼쪽의 빈자리만 쓴다.
  function perch(root, at, tag, taken) {
    const beside = at.classList.contains('fp-bar'),
      face = at.classList.contains('fp-frame'),
      heart = at.classList.contains('fp-heart'),
      cash = at.dataset.k === '현금',
      cell = at.classList.contains('fp-sub'),
      inside = !!at.closest('.fp-strip')
    // 접힌 줄과 납작한 줄의 통장은 '통장' 글자 왼쪽이 빈다.
    const title = cash && !at.classList.contains('fp-bank') && at.querySelector('i'),
      open = title && title.getClientRects().length > 0
    tag.classList.toggle('slim', beside || cash || cell || (inside && heart))
    tag.classList.toggle('tall', inside && face)
    // 큰 모니터에서는 판이 통째로 커진다. 화면에서 잰 길이를 판 안의 길이로 되돌린다.
    const r = root.getBoundingClientRect(),
      scale = r.width / root.offsetWidth || 1
    const spot = (el) => {
      const q = el.getBoundingClientRect()
      const [x, y, w, h] = [q.left - r.left, q.top - r.top, q.width, q.height].map((n) => n / scale)
      return { x, y, w, h }
    }
    const high = tag.offsetHeight,
      half = tag.offsetWidth / 2,
      inner = cash && inside ? 'em' : cash || beside ? '.fp-n' : '',
      a = spot(open ? title : inner ? at.querySelector(inner) : at)
    // 판의 통장은 숫자 오른쪽에 자리가 있으면 거기에, 없으면 칸 위에 뜬다.
    const net = cash && at.querySelector('.fp-net'),
      after = net && spot(net).x - a.x - a.w > half * 2 + 8
    // 판 밖으로 5px 까지는 나가도 되지만, 튀어 오르며 커졌을 때 화면에서 잘리면 안 된다.
    const wide = half * 1.2
    const x = limit(
      a.x + (beside || open ? -half - 3 : after ? a.w + half + 5 : a.w / 2),
      Math.max(half - 5, wide - r.left / scale),
      Math.min(r.width / scale - half + 5, (innerWidth - r.left) / scale - wide),
    )
    let y = a.y + (a.h - high) / 2
    if (inside && face) y = spot(at.parentElement.querySelector('.fp-name')).y - high + 2
    else if (inside && heart) y = a.y - high + 5
    else if (face) y = a.y - 4
    // 과목은 이름이, 통장은 숫자가 맨 위에 있어 칸 바깥 틈으로 올린다.
    else if (!beside && !inside && !open && !after)
      y = a.y - high + (cell ? 3 : cash ? 1 : 5)
    if (!beside && !inside) {
      for (const t of taken.sort((p, q) => q.y - p.y))
        if (Math.abs(t.x - x) < t.half + half + 1 && Math.abs(t.y - y) < high + 2) y = t.y - high - 2
    }
    tag.spot = { x, y, half }
    taken.push(tag.spot)
    tag.classList.toggle('low', !face || inside)
    tag.style.top = y + 'px'
    tag.style.left = x + 'px'
  }
  // 한자리에는 하나씩 차례로 뜬다. 잇달아 불러도 겹치지 않고, 너무 밀리면 작은 것은 건너뛴다.
  const lanes = new WeakMap()
  function inTurn(at, run) {
    const lane = lanes.get(at) || { due: 0 },
      now = performance.now(),
      due = Math.max(now, lane.due)
    lanes.set(at, lane)
    if (due - now > 2300) return
    lane.due = due + 780
    setTimeout(() => {
      lane.tag?.remove()
      lane.tag = run()
    }, due - now)
  }
  function floater(root, key, n) {
    const { at, named } = spotOf(root, key)
    if (!at) return
    const good = better(key, n)
    inTurn(at, () => {
      if (!at.isConnected || !at.getClientRects().length) return
      const near = [...root.querySelectorAll('.fp-up')].map((el) => el.spot)
      const tag = badge('fp-up ' + (good ? 'good' : 'bad'), key, signed(n, moneyKeys.includes(key) ? '만' : ''), named)
      root.append(tag)
      perch(root, at, tag, near)
      setTimeout(() => tag.remove(), 1200)
      for (const el of root.querySelectorAll(`[data-k="${key}"]`)) again(el, good ? 'fp-good' : 'fp-bad', 900)
      const who = faceSpot(root, key)
      if (who && !['home', 'bond', 'other', 'couple'].includes(ownerOf(key))) again(who, 'fp-hop', 420)
      return tag
    })
  }
  function panelMoved(moved) {
    const root = box()
    if (!root || !ready()) return
    const list = tidy(moved)
    panelHint(null)
    // 접힌 줄은 방금 가장 크게 움직인 것을 잠깐 보여 준다.
    for (const mini of root.querySelectorAll('.fp-mini')) {
      const [key] = list.find(([k]) => theirs[mini.dataset.who].includes(k)) || []
      if (!key) continue
      spotlight(mini, key, true)
      clearTimeout(mini.busy)
      mini.busy = setTimeout(() => {
        mini.busy = 0
        if (mini.isConnected) settle()
      }, 3200)
    }
    // 누가 먼저 판을 새로 그렸어도 이전 자리에서 출발한다.
    for (const [key, n] of list)
      if (key !== '현금' && Math.abs((shown.v[key] ?? s[key]) - s[key]) < 0.01)
        for (const el of root.querySelectorAll(`[data-k="${key}"]`)) jump(el, s[key] - n)
    const [, cash] = list.find(([key]) => key === '현금') || []
    release()
    if (cash) {
      if (goal === s.현금 && !turning) purse = s.현금 - cash
      if (purse !== s.현금) goal = null
    } else if (purse != null && Math.abs(purse - s.현금) >= 1) waiting = setTimeout(panelRefresh, 30000)
    settle()
    list
      .slice(0, 6)
      .forEach(([key, n], i) => setTimeout(() => root.isConnected && floater(root, key, n), i * 90))
    const told = list.slice(0, 6).map(([key, n]) => aloud(s, key) + ' ' + signed(n))
    if (told.length) root.querySelector('.fp-voice').textContent = told.join(', ')
  }
  // 손을 올린 선택지가 건드릴 자리에 화살표를 붙인다. null 이면 거둔다.
  function panelHint(chips) {
    const root = box()
    if (!root) return
    root.classList.remove('fp-hinting')
    root
      .querySelectorAll('.fp-hint')
      .forEach((el) => el.classList.remove('fp-hint', 'good', 'bad', 'rise', 'fall'))
    root.querySelectorAll('.fp-point').forEach((el) => el.remove())
    if (!chips?.length || !ready()) return
    root.classList.add('fp-hinting')
    const taken = [],
      pointed = new Set()
    for (const c of chips) {
      const cls = [c.good ? 'good' : 'bad', c.up ? 'rise' : 'fall']
      for (const el of root.querySelectorAll(`[data-k="${c.key}"]`)) el.classList.add('fp-hint', ...cls)
      const { at, named } = spotOf(root, c.key)
      // 접힌 줄에서는 한 얼굴에 하나만 붙인다. 쌓으면 고르는 단추를 덮는다.
      if (!at || (at.closest('.fp-strip') && pointed.has(at))) continue
      pointed.add(at)
      const point = badge('fp-point ' + cls.join(' '), c.key, c.text || arrow(c.up, c.level), named)
      root.append(point)
      perch(root, at, point, taken)
    }
  }

  // ── 칩 ───────────────────────────────────────────────
  // 주인별로 묶어 이름은 한 번만 적는다. 이름표가 누구 것인지, 그 뒤가 무엇이 어떻게 되는지다.
  function chipName(key) {
    const child = s.name,
      mate = tell(s, '{짝}')
    const pair = (a, b) => `${a}<u>♥</u>${b}`
    return (
      {
        신뢰: [pair(child, '나'), '사이'],
        다른신뢰: [pair(child, mate), '사이'],
        부부: ['우리 부부', '사이'],
        현금: ['통장', ''],
        대학통장: ['대학 통장', ''],
        행운: [child, '수능 날 운'],
        정보: ['나', '입시 정보'],
      }[key] || [
        { me: '나', partner: mate, child }[ownerOf(key)],
        meta[key]
          ? meta[key][1]
          : six.includes(key)
            ? subject(key)
            : (statNames[key] || key).replace(/\{이름\} ?/, ''),
      ]
    )
  }
  const howMuch = ['', '조금', '꽤', '많이']
  function chip(c, what) {
    const sign = c.text
      ? `<b>${c.text}</b>`
      : `<b aria-hidden="true">${arrow(c.up, c.level)}</b>` +
        `<span class="fp-sr">${howMuch[c.level]} ${c.up ? '올라요' : '내려가요'}</span>`
    return `<span class="fp-chip ${c.good ? 'good' : 'bad'}">${what && `<span>${what}</span> `}${sign}</span>`
  }
  // 졸업식과 마지막 가족회의에서는 점수표를 접는다. 사이와 통장만 남긴다.
  const lasting = ['신뢰', '다른신뢰', '부부', '현금', '대학통장']
  function chipRow(chips) {
    if (ready() && s.turn === lastTurn(s)) chips = chips?.filter((c) => lasting.includes(c.key))
    if (!chips?.length || !ready()) return ''
    const sets = new Map()
    // 좋아지는 것을 앞에 모아 두면 얻는 것과 잃는 것이 한눈에 갈린다.
    for (const c of [...chips].sort((a, b) => b.good - a.good)) {
      const [owner, what] = chipName(c.key)
      if (!sets.has(owner)) sets.set(owner, { of: ownerOf(c.key), list: [] })
      // 발표와 면접에서 오른 표현은 calendar.js 가 ‘말하기’라고 이름을 지어 보낸다.
      sets.get(owner).list.push(chip(c, c.label === '말하기' ? c.label : what))
    }
    const first = ['child', 'bond', 'me', 'other', 'partner', 'couple', 'home']
    const rows = [...sets]
      .sort(([, a], [, b]) => first.indexOf(a.of) - first.indexOf(b.of))
      .map(
        ([owner, { of, list }]) =>
          `<span class="fp-set" data-owner="${of}"><i>${owner}</i> ` +
          `<span class="fp-segs">${list.join(' ')}</span></span>`,
      )
    return `<span class="chipRow fp-chips">${rows.join(' ')}</span>`
  }
  // 실제로 움직인 만큼을 숫자로 적은 칩. 큰 것부터.
  function movedChips(s, moved) {
    if (!s) return []
    return tidy(moved).flatMap(([key, n]) =>
      effectChips(s, key + (n > 0 ? '+' : '-') + Math.abs(n)).map((c) => ({
        ...c,
        text: signed(n, moneyKeys.includes(key) ? '만' : ''),
      })),
    )
  }

  function fold(open) {
    const root = box(),
      strip = root?.querySelector('.fp-strip')
    if (!strip) return
    const now = open ?? root.dataset.open !== 'true'
    root.dataset.open = now
    strip.setAttribute('aria-expanded', now)
    strip.setAttribute('aria-label', now ? '가족 판 접기' : '가족 판 펼치기')
    if (now) root.querySelector('.fp-full').scrollTop = 0
    peek()
    // 펼친 판이 이야기를 가리는 동안 시간을 세울지는 흐름이 정한다.
    if (typeof flowSync === 'function') flowSync()
  }
  // ── 수첩 ────────────────────────────────────────────
  const tabs = { 아이: '자율', '우리 집': '현금', 물건: 'mug', 기록: 'album', 학교: 'cap' }
  const soft = (text) => (text ? `<p class="fp-soft">${text}</p>` : '')
  const quote = (text) => (text ? `<p class="fp-quote">${text}</p>` : '')
  const list = (cls, rows) => `<ul class="${cls}">${rows.join('')}</ul>`
  const section = (title, body, note) =>
    `<section class="fp-part"><h3>${title}</h3>${soft(note)}${body}</section>`
  const more = (title, body, open) =>
    `<details class="fp-more"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`
  const table = (heads, rows) =>
    `<table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead>` +
    `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  const line = (name, value, cls = '') =>
    `<div class="fp-row ${cls}"><span>${name}</span><b>${value}</b></div>`

  // 이름, 막대, 숫자, 그리고 지금 어느 정도인지 한마디
  const trait = (s, key, text, name = meta[key][1]) =>
    `<li data-lv="${state(key, s[key])}" style="--v:${limit(s[key])}">${pic(key, 22)}<b>${name}</b>` +
    `${track}${number(s[key])}<small>${tell(s, text)}</small></li>`
  const saying = (words, v) => words.find(([from]) => Math.round(v) >= from)[1]

  // 버릇마다 지금 어느 정도인지 [이 값부터, 말]
  const habits = {
    성실: [
      [75, '시키지 않아도 매일 해요'],
      [62, '한번 시작하면 일주일은 가요'],
      [48, '한번 시작하면 3일은 가요'],
      [32, '하루 하고 이틀 쉬어요'],
      [0, '계획표를 짜는 데까지는 해요'],
    ],
    집중: [
      [75, '불러도 못 들어요'],
      [62, '한 시간은 앉아 있어요'],
      [48, '30분은 앉아 있어요'],
      [32, '10분마다 물을 마시러 나와요'],
      [0, '앉자마자 일어나요'],
    ],
    자율: [
      [75, '알아서 하고 나한테 알려 줘요'],
      [62, '한 번 말하면 해요'],
      [48, '두 번 말하면 해요'],
      [32, '내가 옆에 앉아 있어야 해요'],
      [0, '양말도 찾아 줘야 해요'],
    ],
    친구: [
      [75, '주말마다 약속이 있어요'],
      [62, '집에 같이 오는 친구가 있어요'],
      [48, '밥을 같이 먹는 친구가 있어요'],
      [32, '요즘은 친구 이야기가 드물어요'],
      [0, '쉬는 시간에 혼자일 때가 많은 것 같아요'],
    ],
  }
  // 아직 모르는 칸에 적는 물음. 해 보면 답이 채워진다.
  const wonders = {
    함께: '내가 옆에 붙어 있으면?',
    쉬게: '쉬라고 하면?',
    웃기: '농담으로 넘기면?',
    맡기기: '혼자 해 보라고 맡기면?',
    묻기: '이유를 물어보면?',
    규칙: '규칙을 정해 주면?',
    기다리기: '내가 말없이 기다리면?',
    나서기: '내가 대신 나서면?',
    밀기: '등을 떠밀면?',
    돈: '선물이나 돈으로 달래면?',
    아끼기: '아끼자고 하면?',
    정보: '내가 이것저것 알아 오면?',
  }
  const ways6 = ['academy', 'tutor', 'study', 'self', 'online', 'live']
  // 타고난 성향 일곱 가지. 알아낸 것은 이름과 뜻이, 아직 모르는 것은 물음과 지금까지 온 단서 수가 보인다.
  function natureCards(s) {
    // 이 아이에게서 제일 두드러진 둘. 알아낸 다음에만 ‘특히’가 붙는다.
    const bold = boldNatures(s),
      told = bold.some((k) => s.natures?.[k] != null)
    const rows = natures.map((n) => {
      const seen = s.natures?.[n.key] != null && natureCard(s, n.key),
        sense = Math.min(2, Math.floor((natureSense(s, n) / natureNeed) * 3))
      return seen
        ? `<li class="on">${pic(natureIcons[n.key], 26)}<span><b>${bold.includes(n.key) ? '<i>특히</i> ' : ''}${seen.name}</b><small>${seen.line}</small>${seen.tip ? `<em>${seen.tip}</em>` : ''}</span></li>`
        : `<li>${pic('ask', 26)}<span><b>${n.ask}?</b><small>${sense ? (sense > 1 ? '거의 알 것 같다' : '단서를 하나 봤다') : '아직 모른다'}</small></span></li>`
    })
    const know = natureCount(s)
    return section(
      tell(s, '{아이}은/는 어떤 아이일까'),
      list('fp-natures', rows),
      know
        ? `일곱 가지 가운데 ${know}가지를 알아냈어요. 하나를 알 때마다 공부가 조금 더 잘되고 사이도 덜 멀어져요.${told ? ' ‘특히’는 이 아이에게서 제일 두드러진 성향이에요.' : ''}`
        : '아이마다 타고난 성향이 달라요. 지내다 보면 단서가 보여요. 단서를 떠올려서 잘 고르면 하나씩 드러나요.',
    )
  }
  function manual(s) {
    const cards = [],
      asks = [],
      untried = []
    for (const [mark, ask] of Object.entries(wonders)) {
      const like = s.known[mark]
      if (like) cards.push({ like, text: tell(s, learnedLines[mark][like > 0 ? 1 : 0]) })
      // 다른 사람한테만 써 본 방식은 아이 반응을 아직 모른다.
      else if (s.style[mark] && !likes(s, mark)) cards.push({ like: 0, text: ask })
      else asks.push(ask)
    }
    for (const type of ways6) {
      const like = s.known['fit:' + type],
        name = acts[type].name
      if (like)
        cards.push({ like, text: name + particle(name, '이/가') + (like > 0 ? ' 잘 맞는다.' : ' 잘 안 맞는다.') })
      else if (type !== 'live' || stage(s) > 1) untried.push(name)
    }
    const known = cards.length,
      all = known + asks.length + untried.length
    if (untried.length)
      asks.push(
        untried.length > 1
          ? untried.join(', ') + ' 가운데 잘 맞는 건?'
          : untried[0] + particle(untried[0], '은/는') + ' 잘 맞을까?',
      )
    const looks = {
      1: ['good', pic('heart', 20), '좋아해요'],
      '-1': ['bad', pic('alert', 20), '싫어해요'],
      0: ['even', '–', '시큰둥했어요'],
    }
    const rows = cards
      .sort((a, b) => !!b.like - !!a.like)
      .map(({ like, text }) => {
        const [cls, art, word] = looks[like]
        return (
          `<li class="${cls}"><span class="fp-sticker">${art}</span>` +
          `<span><b>${text}</b><small>${word}</small></span></li>`
        )
      })
    return section(
      `${s.name} 사용 설명서`,
      (rows.length ? list('fp-manual', rows) : '') +
        (asks.length
          ? `<h4 class="fp-still">아직 모르는 것</h4>` +
            list(
              'fp-asks',
              asks.map((text) => `<li>${text}</li>`),
            )
          : ''),
      '어떻게 해 주면 좋아하고 싫어하는지, 겪을 때마다 하나씩 적어요. ' +
        (known ? `${all}가지 가운데 ${known}가지를 알아냈어요.` : '아직 알아낸 게 없어요.'),
    )
  }
  // pledges 는 아이가 하자는 대로 정한 계절, broken 은 넣어 준다고 하고 뺀 원서다.
  function promises(s) {
    const { pledges, broken } = s
    return tell(
      s,
      (pledges ? `{아이}이/가 하자는 대로 보낸 계절이 ${pledges > 9 ? pledges : ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"][pledges]} 번이에요. ` : '') +
        (broken ? `{아이}은/는 내가 안 지킨 약속 ${broken}개를 다 기억해요.` : ''),
    )
  }
  // 취미로 몸에 붙은 힘 다섯 가지(gifts.js). 공부한 저녁도 같은 자리에 세어 준다.
  function powers(s) {
    if (typeof gifts === 'undefined') return ''
    const study = s.history.reduce((n, h) => n + (h.board || []).filter((k) => /^(academy|tutor|self)/.test(k)).length * 4, 0),
      rows = gifts.rows(s).map((r) => {
        const now = r.lv ? tell(s, `{아이} ${gifts.gain(r.key, r.lv)}. `) : '',
          pick = r.side && giftLines[r.key].day[r.side],
          way = pick ? `‘${pick.name}’${particle(pick.name, '을/를')} 골라서 ${pick.gain} ` : '',
          next = r.next == null ? '' : `${r.lv + 1}단계까지 ${r.need}번 남았어요.`
        return `<li data-on="${r.lv ? 1 : 0}">${pic(slotIcon('hobby:' + r.hobby), 22)}<b>${r.name}</b>${giftDay.pips(r.lv)}<em>${r.did} ${r.n}번</em><small>${now}${tell(s, way)}${next}</small></li>`
      })
    rows.push(`<li data-on="1">${pic(slotIcon('self:1'), 22)}<b>공부</b><i></i><em>공부한 저녁 ${study}번</em><small>학원, 과외, 혼자 공부를 합쳤어요. 이 저녁은 과목 실력에 들어갔어요.</small></li>`)
    return section(tell(s, '{아이}이/가 할 줄 아는 것'), list('fp-list fp-powers', rows), '취미를 오래 하면 아래 힘이 한 단계씩 올라가요. 세 달마다 무슨 취미를 시킬지 고를 수 있어요.')
  }
  const calledBy = (s) => {
    const nick = typeof gifts === 'undefined' ? '' : gifts.nick(s)
    return nick ? `<span class="fp-nick">반 애들은 ‘${nick}’${particle(nick, '이라고/라고')} 불러요</span>` : ''
  }
  function pageChild(s) {
    const mood = moodOf(s, 'child'),
      norm = normOf(s)
    // 이번 계절 저녁 가운데 이 과목에 쓰는 날
    const lessons = (i) => {
      const all = s.board
        .map(splitSlot)
        .filter(([type, n]) => type !== 'hobby' && Number(n ?? -1) === i)
        .map(([type]) => acts[type].name)
      return [...new Set(all)].map((name) => `${name} ${all.filter((x) => x === name).length}번`).join(', ')
    }
    const rows = six.map((key, i) => {
      const { level, word } = standing(s, key),
        now = lessons(i)
      return (
        `<li data-lv="${shades[level]}" style="--v:${limit(s[key])};--p:${norm}">` +
        `${pic(key, 22)}<b>${subject(key)}</b>${track}${number(s[key])}<em>${word}</em>` +
        `${now ? `<small>일주일에 ${now}</small>` : ''}</li>`
      )
    })
    const ways = Object.entries(habits).map(([key, words]) => trait(s, key, saying(words, s[key])))
    ways.push(trait(s, '행운', '수능 날 찍은 문제가 맞을 운이에요. 한 과목에서만 쓸 수 있어요'))
    return (
      '<div class="fp-intro"><span class="fp-frame">' +
      `<span class="fp-pic">${face(s, 'child', mood.face, 84)}</span></span>` +
      `<div><b>${s.name}, ${grades[year(s)]} ${seasons[seasonOf(s)]}</b>${calledBy(s)}` +
      `<p class="fp-words">${beats(mood.text)}</p>` +
      `<small>요즘 ${trackText(s)} 쪽에 관심이 많아요. ${promises(s)}</small></div></div>` +
      powers(s) +
      natureCards(s) +
      section(
        '과목',
        list('fp-list fp-lessons', rows),
        `막대의 세로줄은 ${year(s) === 10 ? '재수하는' : grades[year(s)]} 보통 아이의 실력이에요.`,
      ) +
      manual(s) +
      section('버릇과 마음', list('fp-list', ways))
    )
  }

  // 한 칸씩 눌러 읽는 막대 그림. items = [{ v, foot, read }]
  function columns(items, name, floor = 0, top = null) {
    const hi = Math.max(top ?? 0, ...items.map((r) => r.v), 1),
      lo = Math.min(floor, ...items.map((r) => r.v)),
      span = hi - lo
    const cols = items
      .map((r, i) => {
        const size = Math.max((Math.abs(r.v) / span) * 100, 1.2),
          zero = (-lo / span) * 100
        return (
          `<button type="button" data-fp="col" data-read="${r.read}" ` +
          `aria-pressed="${i === items.length - 1}" aria-label="${r.read}"><span class="fp-plot">` +
          `<i class="${r.v < 0 ? 'neg' : ''}" style="--h:${size}%;--b:${zero - (r.v < 0 ? size : 0)}%"></i>` +
          `</span><span class="fp-foot">${r.foot}</span></button>`
        )
      })
      .join('')
    return (
      '<div class="fp-chart"><div class="fp-said">' +
      `<p class="fp-read" aria-live="polite">${items.at(-1).read}</p>` +
      `${items.length > 1 ? '<small>막대를 누르면 그달이 보여요</small>' : ''}</div>` +
      `<div class="fp-cols" role="group" aria-label="${name}" ` +
      `style="--zero:${(-lo / span) * 100};--n:${items.length}">${cols}</div></div>`
    )
  }
  // 통장이 마이너스면 무슨 일이 생기는지. 벌써 벌어진 줄에는 색이 들어온다. 넉넉한 집에서는 접어 둔다.
  function redBox(s) {
    if (finished(s) || year(s) >= 10) return ''
    const rows = redSteps(s)
        .map(([at, text]) => {
          const on = at ? s.현금 < -at : s.현금 < 0
          return `<li${on ? ' class="on"' : ''}><b>${at ? man(-at) + ' 아래' : '마이너스가 되면'}</b><span>${tell(s, text)}</span></li>`
        })
        .join(''),
      box = `<ol class="fp-red">${rows}</ol>`
    return s.현금 < 300 ? section('통장이 마이너스면', box) : more('통장이 마이너스가 되면 어떻게 돼요?', box)
  }
  // 이 집을 시작한 달보다 두 사람 월급이 얼마나 올랐나
  const paidMore = (s) => sum(s.salary) - sum(presets[s.family.diff].salary)
  function pageHome(s) {
    const money = monthMoney(s, true),
      come = money.rows.filter(([, v]) => v > 0),
      go = money.rows.filter(([, v]) => v < 0)
    const most = Math.max(...money.rows.map(([, v]) => Math.abs(v)), 1)
    const entry = ([name, v]) =>
      `<li style="--w:${(Math.abs(v) / most) * 100}%">` +
      `<span>${tell(s, name)}</span><b>${signed(v, '만')}</b></li>`
    const bill = yearlyBills[month(s)]
    const past = s.history.filter((h) => Number.isFinite(h.cash)).slice(-12)
    const chart = past.length
      ? columns(
          past.map((h, i) => ({
            v: h.cash,
            foot: month(h) + (i === 0 || month(h) === 3 ? `<em>${grades[year(h)]}</em>` : ''),
            read: `${stamp(h)} 말 통장 ${man(h.cash)}`,
          })),
          '지난 열두 달 통장',
        ) +
        more(
          '숫자로 보기',
          table(
            ['달', '학원비', '지난달보다', '통장'],
            [...past].reverse().map((h) => {
              const moved = `<span class="${h.change < 0 ? 'down' : 'up'}">${signed(h.change, '만')}</span>`
              return [stamp(h), man(h.tuition), moved, man(h.cash)]
            }),
          ),
        )
      : soft('한 달이 지나면 여기에 통장 그래프가 생겨요.')
    // 형편보다 비싼 동네에서 시작한 집. s.보증금 에는 우리 돈만 들어 있다.
    const lent = s.flags.lent || 0,
      town = towns[s.area],
      canMove = typeof moveView === 'function' && !s.repeatMode && !finished(s)
    return (
      `<div class="fp-passbook">${pic('현금', 40)}<div><span>통장에 있는 돈</span>` +
      `<b class="${s.현금 < 0 ? 'down' : ''}">${man(s.현금)}</b></div><p>${monthly(s)}</p></div>` +
      (s.fund
        ? btn(
            tell(s, `<b>{아이} 대학 통장 ${man(s.대학통장)}</b> `) +
              `<small>${s.fund.closed ? '이제 더 안 넣어요' : s.fund.each ? `다달이 ${s.fund.each}만 원씩 넣고 있어요` : '아직 안 넣고 있어요'}</small>`,
            fundSheet,
            'wide fd-open',
          )
        : '') +
      section(
        '보통 한 달 살림',
        list('fp-ledger in', come.map(entry)) +
          list('fp-ledger out', go.map(entry)) +
          line(
            money.net < 0 ? '모자라는 돈' : '남는 돈',
            signed(money.net, '만'),
            'total ' + (money.net < 0 ? 'down' : 'up'),
          ),
        [
          paidMore(s) > 0 && `월급은 처음보다 ${paidMore(s)}만 원 올랐어요. 해마다 3월에 조금씩 오르고, 승진하면 더 올라요.`,
          bill && `이번 달은 ${bill[0]}${particle(bill[0], '으로/로')} ${bill[1]}만 원이 더 나가요.`,
          s.fund && !s.fund.closed && looseSpending(s) >= 10 && '통장에 3천만 원이 넘게 있으면 씀씀이도 커져요. 대학 통장으로 옮긴 돈은 안 새요.',
        ]
          .filter(Boolean)
          .join(' '),
      ) +
      redBox(s) +
      section('지난 열두 달', chart) +
      section(
        '집과 빚',
        line('집주인에게 맡긴 보증금', man(s.보증금 + lent)) +
          (lent ? line('그중 할머니가 보태 주신 보증금', man(lent)) : '') +
          (s.debt > 0 || !loan(s) ? line('갚을 대출', s.debt > 0 ? man(s.debt) : '없어요') : '') +
          (loan(s) ? line('마이너스 통장으로 빌린 돈', man(loan(s))) : '') +
          line(
            !lent
              ? '통장과 보증금에서 대출을 뺀 돈'
              : debts(s) > 0
                ? '할머니 돈과 대출을 다 갚으면 남는 돈'
                : '할머니 돈을 돌려드리면 남는 돈',
            man(s.현금 + s.보증금 - debts(s)),
            'total',
          ),
        [
          s.debt > 0 && '대출은 한 달에 20만 원까지 갚고, 이자는 따로 나가요.',
          loan(s) && '은행에서 빌린 500만 원은 1년에 한 번, 갚을지 더 둘지 정해요.',
          lent && '할머니 돈은 이 집에서 이사 나갈 때 돌려드려요.',
        ]
          .filter(Boolean)
          .join(' '),
      ) +
      section(
        townName(s),
        `<p class="fp-town">${town[6]}</p>` +
          line('큰 학원가까지', town[3] + '분') +
          line('월세와 관리비', man(money.housing)) +
          (canMove ? btn('이사 알아보기', () => (setClose(), moveView()), 'wide') : ''),
      )
    )
  }
  const townName = (s) => tell(s, '우리 동네, {동네}')

  function pageRecord(s, grade = null) {
    const post = (r) => {
      // 고른 말과 그 뒤에 벌어진 일이 한 줄에 화살표로 이어져 있다.
      // 짝이 봐 준 일은 내가 고른 말이 없으므로 벌어진 일만 적는다.
      const [did, ...then] = r.body.replace(/^\S+ 골랐다: .*? → /, '').split(' → ')
      return (
        `<li class="fp-post">${r.place != null ? `<span class="fp-shot">${snap(r)}</span>` : ''}<div>` +
        `<small>${r.stamp || stamp(r)}</small><b>${r.title}</b>` +
        `${then.length ? `<p class="fp-did">${did}</p><p>${then.join(' ')}</p>` : `<p>${did}</p>`}</div></li>`
      )
    }
    // 처음 몇 개만 보이고 나머지는 접어 둔다.
    const heap = (rows, first, rest) => {
      const posts = rows.map(post),
        hidden = posts.splice(first)
      return (
        list('fp-posts', posts) + (hidden.length ? more(rest(hidden.length), list('fp-posts', hidden)) : '')
      )
    }
    const tall = s.heights.at(-1)
    const height = !tall
      ? soft('해마다 3월에 문틀 앞에서 키를 재요.')
      : (typeof doorFrame === 'function'
          ? doorFrame(s)
          : s.heights.map((h) => line(grades[h.grade], h.cm + 'cm')).join('')) + quote(tall.line)
    const snaps =
      typeof keepsakesPanel === 'function'
        ? keepsakesPanel(s.keepsakes)
        : s.keepsakes.length
          ? heap(s.keepsakes, 9)
          : soft('2월마다 그해 사진을 한 장 골라요.')
    const album = s.album.slice().reverse(),
      // 앨범에 꽂힌 일은 아래에서 또 적지 않는다.
      kept = new Set(album.map((r) => r.turn + r.title)),
      lately = s.log.filter((r) => !kept.has(r.turn + r.title))
    if (grade != null) return oneGrade(s, grade, album, lately, heap)
    if (onPhone()) return recordShelf(s, album, lately, height, heap)
    return (
      (typeof bookmarks === 'function' && !preview
        ? btn('여기서 저장해 두기', () => bookmarks(), 'mint wide fp-save')
        : '') +
      (preview ? '' : buzzbox.door('wide')) +
      section('문틀에 잰 키', height) +
      section('올해의 사진', snaps + (preview ? '' : photoBook('wide'))) +
      section(
        '앨범',
        album.length
          ? heap(album, 5, (n) => `앨범 ${n}장 더 보기`)
          : soft('기억에 남을 날이 오면 사진이 꽂혀요.'),
      ) +
      section(
        '요즘 있었던 일',
        lately.length
          ? heap(
              lately.slice(0, 40).map((r) => ({ ...r, place: null })),
              6,
              (n) => `지난 일 ${n}개 더 보기`,
            )
          : soft('아직 아무 일도 없었어요. 곧 생겨요.'),
      )
    )
  }

  // ── 휴대폰의 수첩 ──
  // 갈피마다 첫 화면 하나만 보여 주고, 나머지는 이름만 늘어놓는다. 누르면 그 부분만 열린다. 넓은 화면은 한 번에 다 편다.
  const onPhone = () => innerWidth <= 810
  let parts = [],
    partOf = ''
  const partArt = [
    [/어떤 아이/, 'heart'],
    [/^과목/, '국어'],
    [/사용 설명서/, 'album'],
    [/버릇/, '자율'],
    [/살림/, '현금'],
    [/열두 달/, 'calendar'],
    [/빚/, 'family'],
    [/동네|사는 곳/, 'compass'],
    [/입시 정보/, '정보'],
    [/대학에 낼/, '성실'],
    [/모의고사/, '시간'],
    [/시험|성적/, 'letter'],
    [/키/, 'up'],
    [/요즘/, 'chat'],
    [/다가오는/, 'calendar'],
  ]
  const partButton = (title, what, small = '') =>
    `<button type="button" class="fp-part-go" data-fp="${what}">${pic(partArt.find(([re]) => re.test(title))?.[1] || 'cap', 22)}` +
    `<span><b>${title}</b>${small ? `<small>${small}</small>` : ''}</span></button>`
  // keep 는 첫 화면에 그대로 펴 둘 부분의 수. 부분(section)이 아닌 것은 늘 첫 화면에 남는다.
  function folded(html, name, keep = 0) {
    const box = document.createElement('div')
    box.innerHTML = html
    parts = []
    partOf = name
    let shown = 0
    for (const n of [...box.children]) {
      if (!n.matches('section.fp-part') || shown++ < keep) continue
      parts.push([n.querySelector('h3').textContent, n.outerHTML])
      n.remove()
    }
    // 다가오는 일은 서넛만 첫 화면에 두고 나머지는 한 번 눌러 본다.
    const days = [...box.querySelectorAll('.fp-agenda li')]
    const room = parts.length > 7 ? 3 : 4
    if (days.length > room) {
      parts.unshift(['다가오는 일 모두', box.querySelector('.fp-agenda').closest('section').outerHTML])
      for (const n of days.slice(room)) n.remove()
    }
    return box.innerHTML + `<div class="fp-parts">${parts.map(([title], i) => partButton(title, 'part:' + i)).join('')}</div>`
  }
  const backTo = (name) => `<button type="button" class="fp-back" data-fp="tab:${name}"><i aria-hidden="true">‹</i> ${name === '아이' ? '요즘 우리 아이' : name === '학교' ? '다가오는 일' : name}</button>`
  // 첫 쪽. 지금 아이가 어떤지 그림과 말 한마디로 본다.
  function childNow(s) {
    const mood = moodOf(s, 'child'),
      best = six.reduce((a, b) => (s[b] > s[a] ? b : a)),
      least = six.reduce((a, b) => (s[b] < s[a] ? b : a)),
      room = typeof photoWithUs === 'function' ? photoWithUs({ place: 'room', who: 'child', face: mood.face, turn: s.turn }, s) : ''
    return (
      `<div class="fp-now">${room}<div><b>${s.name}, ${grades[year(s)]} ${seasons[seasonOf(s)]}</b>${calledBy(s)}` +
      `<p class="fp-words">${beats(mood.text)}</p>` +
      `<small>${subject(best)}${particle(subject(best), '을/를')} 제일 잘하고 ${subject(least)}${particle(subject(least), '이/가')} 제일 약해요. ${trackText(s)} 쪽에 관심이 많아요. ${promises(s)}</small></div></div>`
    )
  }
  // 기록은 학년으로 접는다. 그해 사진이 문패다.
  // 해마다 넘겨 보고 한 장을 냉장고에 붙이는 사진첩(snaps.js)
  const photoBook = (cls, grade) => (typeof snapDay !== 'undefined' && (s.album.length || s.snaps?.length) ? btn('사진첩 펴기', () => snapDay.book(grade), 'mint ' + cls) : '')
  function recordShelf(s, album, lately, height, heap) {
    const turns = [...album, ...lately, ...s.keepsakes].map((r) => Math.floor(r.turn / 12)),
      all = [...new Set([...turns, year(s)])].filter((g) => grades[g]).sort((a, b) => b - a)
    parts = [
      ['문틀에 잰 키', section('문틀에 잰 키', height)],
      [
        '요즘 있었던 일',
        section(
          '요즘 있었던 일',
          lately.length
            ? heap(lately.slice(0, 40).map((r) => ({ ...r, place: null })), 4, (n) => `지난 일 ${n}개 더 보기`)
            : soft('아직 아무 일도 없었어요. 곧 생겨요.'),
        ),
      ],
    ]
    partOf = '기록'
    const tile = (g) => {
      const kept = s.keepsakes.find((r) => r.grade === g) || album.find((r) => Math.floor(r.turn / 12) === g && r.place != null)
      return (
        `<button type="button" class="fp-year" data-fp="grade:${g}">${kept ? snap(kept) : pic('album', 26)}` +
        `<span><b>${grades[g]}</b><small>${kept?.title ? photoTitle(kept, s) : '아직 사진이 없어요'}</small></span></button>`
      )
    }
    return (
      '<div class="fp-parts">' +
      (typeof bookmarks === 'function' && !preview ? btn('여기서 저장해 두기', () => bookmarks(), 'mint fp-save') : '') +
      (preview ? '' : buzzbox.door('fp-buzz')) +
      (preview ? '' : photoBook('fp-save')) +
      partButton('문틀에 잰 키', 'part:0', s.heights.at(-1) ? s.heights.at(-1).cm + 'cm' : '') +
      partButton('요즘 있었던 일', 'part:1') +
      '</div>' +
      section('학년마다 있었던 일', `<div class="fp-years">${all.map(tile).join('')}</div>`)
    )
  }
  function oneGrade(s, g, album, lately, heap) {
    const mine = (list) => list.filter((r) => Math.floor(r.turn / 12) === g),
      kept = s.keepsakes.find((r) => r.grade === g),
      shots = mine(album),
      days = mine(lately).map((r) => ({ ...r, place: null }))
    return (
      backTo('기록') +
      `<h2 class="fp-grade">${grades[g]}</h2>` +
      (shots.length && !preview ? photoBook('wide', g) : '') +
      (kept ? `<figure class="snap big">${snap(kept)}<figcaption><small>${stamp(kept)}</small><b>${photoTitle(kept, s)}</b><span>${kept.line || ''}</span></figcaption></figure>` : '') +
      (shots.length ? section('앨범', heap(shots, 2, (n) => `앨범 ${n}장 더 보기`)) : '') +
      (days.length ? more(`그 밖에 있었던 일 ${days.length}개`, heap(days, days.length)) : '') +
      (kept || shots.length || days.length ? '' : soft('아직 아무 일도 없었어요. 곧 생겨요.'))
    )
  }
  // 갈피 한 쪽. 휴대폰에서는 접고 넓은 화면에서는 그대로 편다.
  function leafOf(name) {
    const html = pages[name](s)
    if (!onPhone() || name === '기록') return html
    return folded(name === '아이' ? childNow(s) + html.slice(html.indexOf('<section')) : html, name, name === '학교' ? 1 : 0)
  }

  const plain = (name) => name.replaceAll('모의평가', '모의고사')
  // 견줄 지난번이 없으면 빈칸이다.
  const change = (d) =>
    d == null
      ? ''
      : Math.round(d) === 0
        ? '<i class="fp-flat">그대로</i>'
        : `<i class="${d > 0 ? 'up' : 'down'}">${arrow(d > 0)}${Math.round(Math.abs(d))}</i>`
  // 영재학교는 등급을 안 매기므로 ‘내신 2등급쯤’을 적지 않는다.
  function marks(rows) {
    const near = (grade = '') => (/등급쯤$/.test(grade) && s.school === highNames.gift ? '' : grade)
    const cards = rows.map(
      (r) =>
        `<li><span>${subject(r.sub)}</span><b>${r.score}</b>` +
        `<em>${near(r.grade ?? '')}</em>${change(r.diff)}</li>`,
    )
    return `<ul class="fp-marks" style="--n:${rows.length}">${cards.join('')}</ul>`
  }
  // 고등학교 시험은 점수 옆에 내신으로 몇 등급쯤인지도 적는다. 중학교 시험에는 등급이 없다.
  const bandOf = (rows) => {
    const bands = rows.map((r) => r.band).filter(Boolean)
    return bands.length ? gradeText(mean(bands)) : ''
  }
  const testMean = (r) => `평균 ${Math.round(r.mean)}점` + (bandOf(r.rows) ? `, 내신 ${bandOf(r.rows)}쯤` : '')
  const counts = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
  // 많이 알수록 고른 일이 틀어질 확률이 준다(calendar.js 의 riskOf).
  const rumors = [
    [80, '{이웃} 엄마가 나한테 물어봐요'],
    [60, '설명회에 가면 거의 다 아는 얘기예요'],
    [40, '수시와 정시가 뭐가 다른지 설명할 수 있어요'],
    [20, '설명회는 몇 번 가 봤는데 아직 헷갈려요'],
    [0, '“학종”이나 “정시”가 무슨 말인지 아직 몰라요'],
  ]
  const when = (gap) =>
    gap < 1 ? '이번 달' : gap < 2 ? '다음 달' : counts[gap] ? counts[gap] + ' 달 뒤' : '내년'
  // comingUp 은 다음 달부터 센다. 이번 달에 아직 안 치른 일은 줄 서 있는 일에서 찾는다.
  function thisMonth(s) {
    const names = (s.queue || []).filter((q) => q.kind !== 'season').map(dayName),
      test = examName(s)
    if (test && !(s.marksLog || []).some((r) => r.turn === s.turn)) names.unshift(test)
    if (s.turn === lastTurn(s)) names.push(agendaNames.end)
    return [...new Set(names.filter(Boolean))]
  }
  function pageSchool(s) {
    const now = thisMonth(s),
      soon = comingUp(s, now.length ? 5 : 6)
    // 학교 일에는 안 들어 있어도 가족 판이 세는 모의고사와 졸업식은 여기에도 적는다.
    const end = soon.at(-1)?.turn ?? 0
    for (const [turn, name] of milestonesOf(s)) {
      const word = ['모의고사', '졸업식'].find((w) => name.includes(w))
      if (!word || turn <= s.turn || turn > end) continue
      const row = soon.find((r) => r.turn === turn)
      if (!row) soon.push({ turn, month: stamp({ turn }), names: [word] })
      else if (!row.names.some((n) => plain(n).includes(word))) row.names.unshift(word)
    }
    soon.sort((a, b) => a.turn - b.turn).splice(now.length ? 5 : 6)
    if (now.length) soon.unshift({ turn: s.turn, month: stamp(s), names: now })
    const days = soon.map(
      (r) =>
        `<li${r.turn === s.turn ? ' class="now"' : ''}><b>${r.month}</b>` +
        `<span>${r.names.map(plain).join(', ')}</span><em>${when(r.turn - s.turn)}</em></li>`,
    )
    const agenda = days.length
      ? `<ol class="fp-agenda">${days.join('')}</ol>`
      : soft('이제 남은 학교 일이 없어요.')
    const exams = s.marksLog || [],
      last = exams.at(-1)
    const tests = !last
      ? soft(
          year(s) < 4
            ? '초등학교에는 중간고사와 기말고사가 없어요. 중학교 1학년 가을에 첫 시험을 봐요.'
            : '아직 본 시험이 없어요.',
        )
      : `<div class="fp-sheet"><p><b>${grades[year(last)]} ${last.name}</b> ` +
        `평균 <b>${Math.round(last.mean)}점</b> ${change(last.diff)}` +
        `${bandOf(last.rows) ? ` 내신 <b>${bandOf(last.rows)}</b>쯤` : ''}</p>` +
        `${marks(last.rows)}${quote(last.line)}</div>` +
        (exams.length > 2
          ? columns(
              exams.slice(-12).map((r, i, all) => ({
                v: r.mean,
                foot: month(r) + (year(r) === year(all[i - 1] || {}) ? '' : `<em>${grades[year(r)]}</em>`),
                read: `${stamp(r)} ${r.name} ${testMean(r)}`,
              })),
              '지난 시험 평균',
              0,
              100,
            )
          : '')
    const high = year(s) >= 7 ? highSchool(s) : null
    const cards = [...(s.flags.reports || [])]
      .reverse()
      .map((r, i) => more(r.name, marks(r.rows) + quote(r.line), !i && !high))
    return (
      section('다가오는 일', agenda) +
      wishSchool(s) +
      section(
        '내가 아는 입시 정보',
        list('fp-list', [trait(s, '정보', saying(rumors, s.정보), '아는 만큼')]),
        '많이 알수록 잘못 고르는 일이 줄어요.',
      ) +
      (high?.power || '') +
      (high?.tested ? high.mocks : '') +
      section('지난 시험', tests) +
      (high ? (high.tested ? '' : high.mocks) + high.terms : '') +
      (cards.length ? section('중학교 성적표', cards.join('')) : '') +
      livedIn(s) +
      (!s.school
        ? ''
        : year(s) === 10
          ? section('졸업한 학교', line(s.school, '졸업했어요'))
          : section(year(s) < 7 ? '3월부터 다닐 학교' : '다니는 학교', line(s.school, dormSchool(s) ? '기숙사' : '집에서 ' + s.commute + '분')))
    )
  }
  // 기숙사 학교에 다니는 아이는 평일에 집에 없다. 통학 시간을 0분이라고 적지 않는다.
  const dormSchool = (s) => typeof highs !== 'undefined' && highs[wentTo(s)].dorm
  // 중학생이 가고 싶은 고등학교. 냉장고에 붙인 쪽지와 같은 그림이고, 누르면 그 학교가 보는 것이 나온다.
  function wishSchool(s) {
    const a = typeof aimOf === 'function' ? aimOf(s) : null
    // 배정까지 끝난 집은 맨 아래 ‘3월부터 다닐 학교’에 적힌다.
    if (!a || s.school) return ''
    return section(
      a.won ? '3월부터 다닐 고등학교' : '가고 싶은 고등학교',
      `<button type="button" class="fr-aim fr-page" data-fr="aim"><span class="fr-ahead"><b>${a.school}</b>${a.by ? `<i>${a.by}</i>` : ''}<small>${a.left}</small></span>${aimWay(s, a, 30, 44, true)}${a.lack ? `<span class="fr-lack">${a.lack}</span>` : ''}</button>`,
    )
  }
  // 어디에서 자랐는지로 원서를 낼 수 있는 전형. 앞에 굵은 이름이 있는 줄만 전형이고 나머지는 설명이다.
  function livedIn(s) {
    const notes = typeof qualificationNotes === 'function' ? qualificationNotes(s) : []
    if (!notes?.length) return ''
    const ways = [],
      hints = []
    for (const text of notes) {
      const [, name, rest] = /^<b>(.+?)<\/b> (.+)$/.exec(text) || []
      if (!name) {
        hints.push(text)
        continue
      }
      const [, now, why] = /^(못 써요|아직 쓸 수 있어요|쓸 수 있어요)\. ?(.*)$/.exec(rest) || [0, '쓸 수 있어요', rest],
        no = now === '못 써요'
      ways.push(
        `<li class="${no ? 'no' : 'yes'}"><b>${name}</b>` +
          `<em>${no ? '✕' : '○'} ${now}</em><small>${why}</small></li>`,
      )
    }
    return section(
      '사는 곳을 보는 대학 전형',
      (ways.length ? list('fp-ways', ways) : '') + list('fp-hints', hints.map((text) => `<li>${text}</li>`)),
    )
  }
  function highSchool(s) {
    const terms = s.academic
      .map((r, i) => {
        // 영재학교는 등수를 안 매기고 과목마다 학점을 준다.
        const gifted = typeof giftedCard === 'function' && giftedCard(s, r)
        const rows = r.rows.map((q) => (gifted ? [q.name, Math.round(q.score), creditGrade(q)] : [q.name, Math.round(q.score), q.level, q.band ? q.band + '등급' : '–']))
        return more(
          `고${Math.floor(i / 2) + 1} ${(i % 2) + 1}학기, 평균 ` +
            (!gifted && bandOf(r.rows) ? `${bandOf(r.rows)} (${Math.round(r.score)}점)` : `${Math.round(r.score)}점`),
          table(gifted ? ['과목', '점수', '학점'] : ['과목', '점수', '성취도', '등급'], rows) +
            soft(r.support && `${r.support}과목은 보충 수업을 듣고 학점을 받아요.`),
          i === s.academic.length - 1,
        )
      })
      .reverse()
      .join('')
    // 수능 등급은 성적표가 오는 12월부터 보인다.
    const sats = [s.lastExam, month(s) === 11 ? null : s.sat].filter(Boolean)
    const rows = [...(s.trials || []), ...(s.lastMock || []), ...s.mock, ...sats]
      .sort((a, b) => b.turn - a.turn)
      .map((t) => [
        `${grades[year(t)]} ${sats.includes(t) ? '수능' : month(t) + '월'}<small>${pctText(pctNow(t))}</small>`,
        ...t.scores.slice(0, 5).map((q) => q.grade + '등급'),
      ])
    const mocks = rows.length
      ? `<div class="fp-wide">${table(['시험', '국어', '수학', '영어', '사회', '과학'], rows)}</div>`
      : soft('고1 3월 모의고사부터 등급과 백분위가 여기에 쌓여요.')
    const last = [...(s.trials || []), ...s.mock, ...sats].toSorted((a, b) => a.turn - b.turn).at(-1)
    const power = s.academic.length ? standsAt(s, last, sats.includes(last)) : ''
    const chosen = s.subjects.map((i) => menus[i]?.name).filter(Boolean)
    return {
      power,
      tested: rows.length,
      mocks: section(
        sats.length ? '모의고사와 수능' : '모의고사',
        mocks,
        rows.length ? '여기 등급은 1부터 9까지 있어요. 5까지 있는 내신 등급보다 촘촘하게 나눈 거예요.' : '',
      ),
      terms: section(
        '고등학교 성적',
        line('지금까지 모은 학점', `${s.credits}/192`) +
          (chosen.length ? line('고른 과목', chosen.join(', ')) : '') +
          (terms || soft('학기가 끝나면 여기에 성적표가 쌓여요.')),
      ),
    }
  }

  // 지금 원서를 쓰면 대학이 볼 세 가지. 내신은 등급, 수능은 백분위, 활동 기록은 원서 화면과 같은 말(besideGrade)로 적는다.
  function standsAt(s, exam, real) {
    const way = roadmap(s),
      gifted = typeof giftedCard === 'function' && giftedCard(s, s.academic.at(-1)),
      grade = gradeSent(s),
      pct = exam ? pctNow(exam) : 0,
      top = Math.min(99, Math.round(pct)),
      paper = colleges.find((c) => c.kind === '종합' && !c.special && c.field === mainTrack(s)) || colleges.find((c) => c.kind === '종합')
    const rows = [
      // 영재학교는 등급을 안 매긴다.
      !gifted && ['cap', '학교 성적', ((5 - grade) / 4) * 100, gradeText(grade)],
      ['성실', '활동 기록', 50 + (earlyScore(s, paper) - placed(recordOf(grade), 74.7)) * 2.5, besideGrade(s, paper).replace(/^활동 기록[은이] /, '')],
      exam && ['시간', real ? '수능' : '모의고사', pct, pctText(pct)],
    ].filter(Boolean)
    const words = [
      !gifted && '학교 성적은 내신 등급이에요. 등급은 1이 가장 좋고 5까지 있어요.',
      exam && `백분위 ${top}${particle(String(top), '은/는')} 100명 가운데 ${top}명보다 잘했다는 뜻이에요.`,
      // 수능을 본 뒤에는 준비하라는 말이 늦고, 고3 모의고사를 보기 전에는 견줄 것이 없다.
      !finished(s) && way.ready && way.hint,
    ].filter(Boolean)
    return section(
      '대학에 낼 성적과 기록',
      list(
        'fp-list fp-stand',
        rows.map(([art, name, v, word]) => `<li style="--v:${limit(v)}">${pic(art, 22)}<b>${name}</b>${track}<b class="fp-n">${word}</b></li>`),
      ),
      words.join(' '),
    )
  }

  const pages = { 아이: pageChild, '우리 집': pageHome, 물건: (s) => homeShelf.page(s), 기록: pageRecord, 학교: pageSchool }
  function notebook(tab = '아이') {
    if (!ready()) return
    const now = pages[tab] ? tab : '아이'
    const marks = Object.entries(tabs).map(
      ([name, art]) =>
        `<button type="button" data-fp="tab:${name}" aria-pressed="${name === now}">` +
        `${name === '물건' ? homeShelf.thumb(art, 24) : pic(art, 20)}<span>${name}</span></button>`,
    )
    modal(
      tell(s, '{아이}네 수첩'),
      `<div class="fp-book"><div class="fp-tabs" role="group" aria-label="수첩 갈피">${marks.join('')}</div>` +
        `<div class="fp-page">${leafOf(now)}</div></div>`,
    )
  }
  // html 을 주면 갈피는 그대로 두고 그 안의 한 부분만 편다.
  function turnTo(name, html = '') {
    const book = document.querySelector('.fp-book')
    if (!book || !pages[name]) return
    book
      .querySelectorAll('.fp-tabs button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.fp === 'tab:' + name))
    const page = book.querySelector('.fp-page')
    page.innerHTML = html || leafOf(name)
    again(page, 'fp-turn', 260)
    const pop = book.closest('dialog')
    if (pop) pop.scrollTop = 0
  }
  const noise = (name) => typeof sfx === 'function' && sfx(name)
  // 판은 화면이 바뀌어도 살아 있어서, 화면마다 새로 매기는 단추 번호를 쓰지 않고 스스로 듣는다.
  if (typeof document !== 'undefined') {
    const opened = () => box()?.dataset.open === 'true'
    addEventListener('scroll', peek, { passive: true })
    addEventListener('resize', peek)
    // 그림 높이가 뒤늦게 맞춰지면 보기도 따라 움직인다.
    new ResizeObserver(peek).observe(document.getElementById('left'))
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && opened() && !document.querySelector('dialog[open]')) fold(false)
    })
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-fp]')
      if (!b && opened() && !e.target.closest('.fp, dialog')) fold(false)
      if (!b || !ready()) return
      const [what, name] = b.dataset.fp.split(':')
      if (what === 'below') goBelow()
      else if (what === 'fold') {
        noise('tick')
        fold()
      } else if (what === 'poke') {
        noise('pop')
        poke(name)
      } else if (what === 'book') {
        noise('page')
        notebook(name)
      } else if (what === 'tab') {
        noise('page')
        turnTo(name)
      } else if (what === 'part') {
        noise('page')
        if (parts[name]) turnTo(partOf, backTo(partOf) + parts[name][1])
      } else if (what === 'grade') {
        noise('page')
        turnTo('기록', pageRecord(s, +name))
      } else if (what === 'col') {
        const chart = b.closest('.fp-chart')
        chart.querySelectorAll('[data-fp=col]').forEach((c) => c.setAttribute('aria-pressed', c === b))
        chart.querySelector('.fp-read').textContent = b.dataset.read
      }
    })
  }
  return {
    familyPanel,
    familyStrip,
    panelMoved,
    panelHint,
    panelRefresh,
    panelMarks,
    chipRow,
    movedChips,
    gaugeRows,
    moodOf,
    notebook,
  }
})()
