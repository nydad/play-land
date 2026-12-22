'use strict'
// 가족 판과 수첩. 수치는 언제나 주인의 얼굴 곁에, 두 사람 사이의 일은 둘을 잇는 줄에 보인다.
const { familyPanel, panelMoved, panelHint, panelRefresh, chipRow, movedChips, moodOf, notebook } = (() => {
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
  // 좋음 good, 걱정 mid, 위험 bad
  function state(key, v) {
    if (key === '현금') return v < 0 ? 'bad' : v < 150 ? 'mid' : 'good'
    const [, , warn, danger] = meta[key] || [0, 0, 0, 0]
    const past = (line) => line > 0 && (badWhenHigh.includes(key) ? v >= line : v <= line)
    return past(danger) ? 'bad' : past(warn) ? 'mid' : 'good'
  }
  // 두 사람 사이를 한마디로 [이 값부터, 말]
  const bondWords = [
    [85, '단짝이다'],
    [70, '가깝다'],
    [55, '괜찮다'],
    [43, '서먹하다'],
    [36, '말이 짧다'],
    [0, '말이 없다'],
  ]
  const coupleWords = [
    [85, '신혼 같다'],
    [70, '사이좋다'],
    [55, '무난하다'],
    [43, '데면데면하다'],
    [31, '말이 짧다'],
    [0, '냉전 중이다'],
  ]
  const between = (key, v) => (key === '부부' ? coupleWords : bondWords).find(([from]) => v >= from)[1]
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
  const snap = (place) => (typeof albumImage === 'function' ? albumImage(place) : '')
  const still = () =>
    typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

  // ── 형편을 사람 말로 ─────────────────────────────────
  // [언제, 표정, 줄들]. heavy 는 위에서부터 처음 맞는 것 하나만, 걸리는 게 없으면 light 에서 맞는 것을 다 섞는다.
  // 줄 하나에 [언제, 글]을 쓰면 그때만 나온다.
  const calm = (s) => s.열정 >= 58 && s.피로 <= 46 && s.스트레스 <= 46
  const examNow = (s) => typeof examName === 'function' && !!examName(s)
  const does = (key) => (s) => has(s, key)
  const goes = (s) => lessonCount(s.board) > 0
  const pupil = (s) => stage(s) < 3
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
            '쉬게 해 줘야 할 때다',
          ],
        ],
        [
          (s) => s.피로 >= 78,
          'sleepy',
          [
            '눈 밑이 까맣다',
            '책상에 엎드려 잔다',
            '버스에서 졸다 두 정거장을 더 갔다',
            '숟가락을 든 채로 존다',
            '알람 다섯 개를 다 끄고 잔다',
            '코피가 났다. 오늘은 일찍 재워야 한다',
            '문제집을 베고 잠들었다',
          ],
        ],
        [
          (s) => on(s, 'closed') || s.신뢰 <= 35,
          'sulky',
          [
            '말을 안 한다',
            '방문을 두드리면 “왜”만 나온다',
            '“어”랑 “아니”로만 대답한다',
            '내가 들어가면 휴대폰을 엎는다',
            '밥 먹자고 하면 나중에 먹는다고 한다',
            '학교 이야기를 {짝}한테만 한다',
            '카톡을 보내면 ‘ㅇㅇ’이 온다',
          ],
        ],
        [
          (s) => s.스트레스 >= 72,
          'uneasy',
          [
            '손톱을 다 물어뜯었다',
            '별말 아닌데 눈물이 고인다',
            '시험 말만 나오면 배가 아프다고 한다',
            '밥 먹다가 한숨을 쉰다',
            '잠꼬대로 시험 범위를 말했다',
            '“나 망했어”로 아침을 시작한다',
          ],
        ],
        [
          (s) => s.열정 <= 27,
          'quiet',
          [
            '뭘 물어도 “그냥”이라고 한다',
            '숙제장이 사흘째 같은 쪽이다',
            '하고 싶은 게 없다고 한다',
            '주말에 나가자고 해도 고개를 젓는다',
            '좋아하던 이야기를 꺼내도 웃지 않는다',
          ],
        ],
        [
          (s) => s.피로 >= 60,
          'sleepy',
          [
            '눈 밑이 거뭇하다',
            '아침마다 “5분만”을 세 번 한다',
            '가방을 멘 채로 소파에 눕는다',
            '차에 타면 3분 안에 잠든다',
            '주말에는 열두 시까지 잔다',
            '티셔츠를 뒤집어 입고 나갔다',
            '하품하면서 “안 졸려”라고 한다',
          ],
        ],
        [
          (s) => s.스트레스 >= 58,
          'uneasy',
          [
            '말투에 가시가 있다',
            '지우개를 콩알만 하게 뜯어 놨다',
            '“알아서 할게”가 부쩍 늘었다',
            '문 닫는 소리가 커졌다',
            '양말 한 짝 때문에 나랑 싸웠다',
            '말끝마다 “아, 왜”가 나온다',
          ],
        ],
        [
          (s) => s.열정 <= 43,
          'uneasy',
          [
            '“이거 왜 해야 돼?”라고 묻는다',
            '문제집이 새것처럼 깨끗하다',
            '책상 앞에서 의자만 돌린다',
            '연필만 여섯 자루째 깎는다',
            '숙제했냐고 물으면 물을 마시러 간다',
            [goes, '학원 가방이 유난히 무겁다고 한다'],
          ],
        ],
        [
          (s) => s.친구 < 32,
          'quiet',
          [
            '요즘 친구 이야기를 안 한다',
            [pupil, '급식을 누구랑 먹었는지 말을 돌린다'],
            '주말에 약속이 없다고 한다',
          ],
        ],
        [
          (s) => on(s, 'weak'),
          'quiet',
          [
            '아직 기운이 다 안 돌아왔다',
            '저녁에 죽을 반 그릇 먹었다',
            [pupil, '오늘은 체육을 쉬었다고 한다'],
          ],
        ],
        [
          (s) => s.신뢰 <= 45,
          'uneasy',
          [
            '눈이 마주치면 휴대폰을 본다',
            '묻는 말에 반만 대답한다',
            '“괜찮아” 한마디로 넘어가려 한다',
            '옆에 앉으면 이어폰을 낀다',
          ],
        ],
        [
          examNow,
          'focus',
          [
            '시험 범위를 어제 알았다고 한다',
            '시험 기간이라 방 청소부터 한다',
            '오답 공책을 베개 밑에 넣고 잔다',
            '벼락치기 계획을 다섯 색으로 짰다',
            '밥 먹으면서 영어 단어를 본다',
            '“내일부터 한다”고 한다. 어제도 그랬다',
            '형광펜을 칠하다 보니 책이 다 노랗다',
            '“이거 시험에 나와?”를 나한테 묻는다',
            '시험 끝나는 날 뭐 할지부터 정했다',
            '도서관에 가서 돈가스를 먹고 왔다',
            '교과서를 펴 놓고 천장을 본다',
            '친구한테 가르쳐 주다가 자기가 알아냈다',
          ],
        ],
      ],
      light: [
        [
          calm,
          'cheer',
          [
            '요즘 신났다',
            '콧노래를 부르며 양말을 신는다',
            '묻지도 않은 이야기를 20분째 한다',
            '현관에서부터 “있잖아”로 시작한다',
            '밥을 두 그릇 먹고 과일을 찾는다',
            '토요일인데 나보다 일찍 일어났다',
            '숙제를 끝냈다고 자랑하러 왔다',
            '부르면 바로 온다. 처음 있는 일이다',
            '어깨를 주물러 준다고 왔다. 3초 했다',
            '욕실에서 노래를 두 곡 부른다',
            '{친구}이랑/랑 통화하다 배를 잡고 웃는다',
          ],
        ],
        [
          (s) => !calm(s),
          'home',
          [
            [goes, '학교, 학원, 집. 평소대로다'],
            '별일 없다고 한다. 진짜 없는 것 같다',
            '숙제는 있는데 앉기 전이라고 한다',
            '소파에서 나랑 자리싸움을 한다',
            '냉장고 문을 열고 서서 생각한다',
          ],
        ],
        [
          () => true,
          'home',
          ['저녁 반찬부터 물어본다', '“뭐 먹어?”가 첫마디다', '양말을 한 짝씩 다른 방에 벗어 놓는다'],
        ],
        [
          (s) => stage(s) === 0,
          'home',
          [
            '주머니에서 돌멩이 세 개가 나왔다',
            '급식표를 한 달 치 외우고 있다',
            '하루에 두 번 키를 잰다',
            '내일 준비물을 밤 열 시에 말한다',
            '실내화 한 짝을 학교에 두고 왔다',
            '젤리 하나를 셋으로 나눠 준다',
            '{친구} 집 저녁 반찬까지 안다',
          ],
        ],
        [
          (s) => stage(s) === 1,
          'home',
          [
            '앞머리에 20분을 쓴다',
            '이어폰을 낀 채로 대답한다. 반은 틀린다',
            '내 후드티를 말도 없이 입고 나갔다',
            '친구 앞에서는 나를 모르는 척한다',
            '방에 들어올 때 노크하라고 한다',
            '말은 짧아지고 샤워는 길어졌다',
          ],
        ],
        [(s) => stage(s) === 1 && !s.family.girl, 'home', ['목소리가 굵어졌다. 전화 받고 놀랐다']],
        [
          (s) => stage(s) === 2,
          'home',
          [
            '밤 열 시 반에 들어와 라면을 찾는다',
            '등급 계산은 나보다 빠르다',
            '편의점 새 과자를 다 먹어 봤다',
            '“다녀왔습니다” 대신 “배고파”라고 한다',
            '체육복이 교복이 됐다',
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
            '필통에 샤프심만 세 통이다',
            '같은 문제집을 세 번째 푼다',
            '“{나}이/가 왜 더 떨어?”라고 묻는다',
          ],
        ],
        [
          (s) => finished(s),
          'giggle',
          [
            '하루에 열두 시간을 잔다',
            '사흘 연속 영화를 보러 갔다',
            '문제집을 묶어 현관에 내놨다',
            '머리를 무슨 색으로 할지 고민한다',
          ],
        ],
        [
          (s) => stage(s) === 3 && !finished(s),
          'focus',
          [
            '아침 여덟 시에 나가 밤 열 시에 온다',
            '농담이 늘었다. 미안할 때 그런다',
            '친구들 엠티 사진을 보다 덮는다',
            '작년 문제집은 보기 싫다고 한다',
            '도시락을 밥풀 하나 안 남기고 온다',
          ],
        ],
        [
          (s) => isVacation(s),
          'giggle',
          ['방학이라 하루 종일 잠옷이다', '점심이 첫 끼다', '방학 숙제는 개학 전날 하는 거라고 한다'],
        ],
        [
          (s) => month(s) === 3 && year(s) < 10,
          'home',
          ['새 학기라 볼펜을 열두 자루 샀다', '옆자리에 누가 앉는지 이틀째 말한다'],
        ],
        [(s) => on(s, 'cat'), 'giggle', ['고양이한테는 말을 잘한다', '고양이 사진만 182장이다']],
        [
          (s) => on(s, 'phone'),
          'giggle',
          ['이불 속에서 휴대폰 불빛이 샌다', '밥상 밑에서 엄지손가락이 바쁘다'],
        ],
        [does('hobby:1'), 'giggle', ['친구들이랑 먹은 떡볶이를 10분째 설명한다']],
        [does('hobby:2'), 'home', ['냉동실에 실험 중인 컵이 세 개다']],
        [does('hobby:3'), 'cheer', ['뛰고 와서 밥을 세 그릇 먹었다']],
        [does('hobby:4'), 'home', ['책을 들고 화장실에 들어가 안 나온다']],
        [does('hobby:5'), 'home', ['손에 물감이 묻은 채로 밥을 먹는다']],
        [
          does('family'),
          'home',
          [[(s) => stage(s) < 2, '저녁 먹고 셋이 끝말잇기를 하자고 한다'], '셋이 걸으면 꼭 가운데에 선다'],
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
            '숟가락 놓는 소리가 커졌다',
          ],
        ],
        [
          (s) => s.현금 < 0,
          'listen',
          [
            '월급날만 세고 있다',
            '장바구니에서 딸기를 뺐다',
            '카드값 문자를 못 본 척했다',
            '회식이 있다는 말에 반가웠다',
            '마트에서 두부 값을 견줘 봤다',
            '택시 대신 세 정거장을 걸었다',
            '실내 자전거를 중고로 내놨다. 새것이다',
            '외식하자는 말에 냉장고 속을 읊었다',
            '커피 쿠폰이 다 차기만 기다린다',
            '통장 앱 비밀번호를 까먹고 싶다',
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
            '리모컨을 찾는데 냉동실에 있었다',
            '영양제를 먹고 하품한다',
          ],
        ],
        [
          (s) => s.예민 >= 30,
          'awkward',
          [
            '“숙제했어?”를 간신히 삼켰다',
            '한숨을 쉬었더니 둘 다 나를 본다',
            '“나 화 안 났어”를 크게 말했다',
            '닦은 식탁을 또 닦고 있다',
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
            '콧노래가 나온다. 이유는 모른다',
            '계단으로 올라왔다. 3층이지만',
            '오늘은 잔소리를 두 번만 했다',
            '맥주 한 캔에 세상이 너그럽다',
          ],
        ],
        [
          () => true,
          'smile',
          [
            '저녁에 뭐 먹을지 아침부터 고민한다',
            [goes, '학원비 문자를 보고 눈을 비볐다'],
            '회사에서도 집에서도 나를 찾는다',
            '운동화를 샀다. 산책은 아직이다',
            '10분만 눕겠다고 한 게 한 시간 전이다',
            '{아이} 어릴 때 사진을 보다 버스를 놓쳤다',
            '흰머리를 하나 뽑았다. 두 개가 보인다',
            '마트에서 {아이} 좋아하는 젤리를 집었다',
            '동창 모임에서 애 이야기만 하다 왔다',
            '주말인데 여섯 시에 눈이 떠진다',
          ],
        ],
        [
          (s) => s.role === 'near',
          'smile',
          [
            [goes, '학원 앞 차 댈 자리를 세 군데 안다'],
            '숙제를 봐주다 답안지를 찾는다',
            '차 뒷자리에 과자 부스러기가 산다',
            '“오늘 뭐 했어?”를 참고 “배고프지?”라고 했다',
          ],
        ],
        [
          (s) => s.role === 'work',
          'call',
          [
            '박 부장이 또 “잠깐이면 돼”라고 했다',
            '편의점 도시락을 종류별로 안다',
            '집에 오면 다들 자고 있다',
            '회사 복도에서 {아이} 전화를 받는다',
          ],
        ],
        [
          (s) => s.role === 'info',
          'listen',
          [
            '단톡방에 안 읽은 말이 187개다',
            '설명회에서 볼펜만 네 자루 받았다',
            '전형 이름을 외우다 밥을 태웠다',
            '{이웃} 엄마 말은 반만 믿기로 했다',
          ],
        ],
        [
          (s) => s.role === 'us',
          'smile',
          [
            '{짝}이랑/랑 걷다가 치킨집에 들어갔다',
            '둘이 커피를 마셨다. 결국 애 이야기를 했다',
            '{짝} 손을 잡았다. 주차장까지만',
          ],
        ],
        [
          (s) => year(s) === 9 && !s.sat,
          'listen',
          ['도시락 반찬을 석 달째 고민한다', '달력을 볼 때마다 숫자가 줄어 있다'],
        ],
        [(s) => stage(s) === 0, 'smile', ['초등 수학을 다시 배우는 중이다', '하교 시간이 되면 창밖을 본다']],
      ],
    },
    partner: {
      heavy: [
        [
          (s) => s.배우자 <= 28,
          'tired',
          [
            '소파에서 자고 아침에 방으로 간다',
            '말을 걸면 “응” 하고 눈을 감는다',
            '외투를 입은 채로 잠들었다',
            '주말 내내 누워 있었다. 그럴 만했다',
          ],
        ],
        [
          (s) => s.부부 <= 33,
          'upset',
          [
            '할 말을 카톡으로 한다. 옆방에서',
            '“알았어” 하고 말을 끊는다',
            '나랑 눈이 마주치면 냉장고를 연다',
            '밥을 따로 먹은 지 일주일이다',
          ],
        ],
        [
          (s) => on(s, 'separate'),
          'call',
          ['금요일 밤차로 온다', '저녁을 영상 통화로 같이 먹는다', '일요일 저녁이면 가방을 싼다'],
        ],
        [
          (s) => on(s, 'jobless'),
          'listen',
          ['이력서를 세 번 고쳤다', '낮에 장을 봐서 저녁을 차린다', '“금방 구해”라고 하루에 한 번 말한다'],
        ],
      ],
      light: [
        [
          (s) => s.partner.mode === 'off',
          'smile',
          [
            '이번 달은 쉰다고 세 번 말했다',
            '운동복만 새로 샀다',
            '리모컨을 쥐고 잠들었다',
            '밀린 드라마를 열두 편 봤다',
            '소파에 사람 모양으로 자국이 났다',
            '동네를 한 바퀴 돌고 등산했다고 한다',
          ],
        ],
        [
          (s) => s.partner.mode === 'work',
          'tired',
          [
            '야근이다. 카레가 사흘째다',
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
          'listen',
          [
            '입시 카페를 새벽 한 시까지 읽는다',
            '설명회 영상을 두 배속으로 본다',
            '처음 듣는 전형 이름을 자꾸 말한다',
            '형광펜을 다섯 색으로 샀다',
            '“그 학교는 말이야”로 말을 시작한다',
            '뉴스에 입시 얘기만 나오면 소리를 키운다',
            '학원 비교표를 만들었다. 열네 곳이다',
            '{아이}한테 전형 이름을 퀴즈로 낸다',
          ],
        ],
        [
          (s) => s.partner.mode === 'care',
          'smile',
          [
            '카레를 끓였다. 나흘 치다',
            '저녁은 맡기라더니 배달 앱을 켠다',
            '숙제를 봐주다 같이 틀렸다',
            [goes, '학원 앞에 10분 일찍 가 있다'],
            '김치볶음밥에 달걀을 두 개 올렸다',
            '된장찌개를 끓였다. 두부가 없다',
            '설거지를 해 놓고 봤냐고 묻는다',
            '빨래를 갰다. 양말 짝이 안 맞는다',
            '장을 보러 가서 맥주를 먼저 담았다',
            '{아이} 운동화를 빨아 널었다',
            '{아이} 가방을 대신 메고 들어온다',
          ],
        ],
        [
          (s) => s.partner.mode === 'talk',
          'smile',
          [
            '둘이 편의점에 갔다. 나만 빼고',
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
          (s) => s.부부 >= 68,
          'smile',
          ['퇴근길에 내 커피까지 사 왔다', '내 휴대폰까지 충전해 놨다', '내 농담에 웃어 준다. 고맙다'],
        ],
        [
          (s) => s.부부 <= 46,
          'awkward',
          ['요즘 대답이 한 박자 늦다', '이어폰을 끼고 저녁을 먹는다', '“피곤해” 하고 일찍 들어간다'],
        ],
      ],
    },
  }
  // 표정 그림만으로 모자란 형편은 얼굴 귀퉁이의 만화 기호가 알려 준다.
  const signFor = {
    sleepy: '졸림',
    tired: '졸림',
    uneasy: '땀',
    listen: '땀',
    awkward: '땀',
    nag: '욱',
    upset: '욱',
    sulky: '점점점',
    quiet: '점점점',
  }
  const elder = (s) => (s.family.mom ? '엄마' : '아버지')
  // 수와 단위가 줄 끝에서 갈라지지 않게 붙인다.
  const together = (text) =>
    text.replace(/(^| )(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열두|몇) (?=[가-힣])/g, '$1$2\u00a0')
  // 한 달 동안은 같은 줄을 보이고, 달이 바뀌면 요즘 안 쓴 줄로 넘어간다.
  const spent = { s: null, now: new Map(), used: {} }
  function moodOf(s, who = 'child') {
    if (spent.s !== s) Object.assign(spent, { s, now: new Map(), used: { child: [], me: [], partner: [] } })
    const { heavy, light } = moods[who]
    const rank = heavy.findIndex(([when]) => when(s)),
      key = [who, s.turn, rank, who === 'partner' ? s.partner.mode : ''].join('/')
    if (!spent.now.has(key)) {
      const used = spent.used[who]
      const pool = (rank < 0 ? light.filter(([when]) => when(s)) : [heavy[rank]])
        .flatMap(([, look, lines]) =>
          lines.flatMap((l) => (typeof l === 'string' ? [[look, l]] : l[0](s) ? [[look, l[1]]] : [])),
        )
        .sort((a, b) => randomAt(s.seed, a[1]) - randomAt(s.seed, b[1]))
      const fresh = pool.find(([, text]) => !used.includes(text)),
        // 다 한 번씩 썼으면 가장 오래전에 쓴 것부터 다시 쓴다.
        old = used.find((text) => pool.some(([, t]) => t === text))
      const line = fresh || pool.find(([, text]) => text === old)
      spent.used[who] = [...used.filter((text) => text !== line[1]), line[1]]
      spent.now.set(key, line)
    }
    const [look, text] = spent.now.get(key)
    return {
      face: look,
      text: together(tell(s, text, { 어른: elder(s) })),
      sign: rank >= 0 ? signFor[look] || '' : look === 'cheer' ? '음표' : '',
    }
  }

  // 얼굴을 누르면 한마디 한다. 표정에 맞는 줄이 있으면 그것부터 쓴다.
  const quips = {
    child: {
      sulky: ['“왜.”', '“노크 좀.”', '“나중에.”', '“나가 있어 줘.”'],
      sleepy: ['“5분만….”', '“나 안 잤어.”', '“눈만 감은 거야.”', '“방금 누웠단 말이야.”'],
      uneasy: ['“아, 왜.”', '“지금 말 걸지 마.”', '“할 거야. 할 거라고.”', '“나 뭐 잘못했어?”'],
      quiet: ['“그냥.”', '“몰라.”', '“괜찮아.”', '“응.”'],
      focus: ['“이것만 풀고.”', '“말 시키면 까먹어.”', '“지금 37번이야.”', '“쉿.”'],
      any: [
        '“{나}, 이거 봐 봐!”',
        '“나 500원만.”',
        '“간지러워!”',
        '“오늘 저녁 뭐야?”',
        '“얼굴 누르지 마.”',
        '“나 키 큰 것 같지 않아?”',
        '“왜, 왜, 왜?”',
        '“잠깐만. 지금 딱 재밌는 데야.”',
      ],
    },
    me: {
      tired: ['“앉으면 못 일어나는데.”', '“커피, 커피부터.”', '“눈 뜨고 있어. 자는 거 아니야.”'],
      nag: ['“나 화 안 났다니까.”', '“좋게 말할 때 누르지 마.”', '“누가 양말을 여기 뒀어.”'],
      listen: ['“이번 달 카드값이 얼마더라.”', '“월급날이 언제지.”', '“천 원이라도 아끼자.”'],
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
        '“지금 회의 중이야. 거짓말이야.”',
      ],
    },
  }
  let pokes = 0
  function quip(s, who) {
    const set = quips[who],
      own = set[moodOf(s, who).face],
      lines = own || set.any
    return tell(s, lines[(s.turn + pokes++) % lines.length])
  }

  // ── 판 그리기 ────────────────────────────────────────
  // 마지막으로 보여 준 값. 판을 새로 그려도 막대는 보던 자리에서 미끄러진다.
  const shown = { s: null, v: {} }
  const seenValue = (s, key) => (shown.s === s && shown.v[key] != null ? shown.v[key] : s[key])
  const heartPath =
    'M2 0h3v1h1v1h1v-1h1v-1h3v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-4h1v-1h1z'
  const heartArt = (cls) =>
    `<svg class="${cls}" viewBox="-1 -1 15 14" aria-hidden="true"><path d="${heartPath}"/></svg>`
  // 하트는 값만큼 아래에서부터 차오른다.
  function heart(s, key) {
    const v = seenValue(s, key)
    return (
      `<span class="fp-heart" data-k="${key}" data-lv="${state(key, v)}" style="--v:${limit(v)}">${heartArt('fp-shell')}` +
      `<span class="fp-fill">${heartArt('fp-blood')}</span>` +
      '<svg class="fp-crack" viewBox="-1 -1 15 14" aria-hidden="true"><path d="M7 1v3h-2v2h3v3h-2v2"/></svg>' +
      `<b class="fp-n">${Math.round(v)}</b></span>`
    )
  }
  const track = '<span class="fp-t"><u class="fp-f"></u></span>'
  function gauge(s, key) {
    const v = seenValue(s, key),
      high = badWhenHigh.includes(key) ? 'data-high' : ''
    return `data-k="${key}" data-lv="${state(key, v)}" ${high} style="--v:${limit(v)};--z:${meta[key][3]}"`
  }
  function bar(s, key) {
    const v = Math.round(seenValue(s, key))
    return (
      `<span class="fp-bar" ${gauge(s, key)} role="meter" aria-label="${aloud(s, key)}" aria-valuemin="0" ` +
      `aria-valuemax="100" aria-valuenow="${v}"><i class="fp-l">${meta[key][1]}</i>${track}<b class="fp-n">${v}</b></span>`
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
    const dots = (ok) =>
      rows.flatMap((row, y) => [...row].map((c, x) => (ok(c) ? `M${x} ${y}h1v1h-1z` : ''))).join('')
    return (
      `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" style="--w:${w + 2};--h:${h + 2}" shape-rendering="crispEdges" aria-hidden="true">` +
      `<path class="fp-rim" d="${dots((c) => c !== '.')}"/><path fill="${fill}" d="${dots((c) => c === 'X')}"/>` +
      `<path fill="#fff" d="${dots((c) => c === 'o')}"/><path d="${dots((c) => c === 'k')}"/></svg>`
    )
  }
  const plate = (s, who) => names(s)[who] + (who === 'child' ? `<i>${grades[year(s)]}</i>` : '')
  const frame = (s, who, size) =>
    `<span class="fp-frame" data-face="${who}" data-look="${moodOf(s, who).face}" data-size="${size}">` +
    `<span class="fp-pic">${face(s, who, moodOf(s, who).face, size)}</span></span>` +
    `<span class="fp-sign" data-sign="${who}">${sign(moodOf(s, who).sign)}</span>`
  const person = (s, who, size) =>
    `<button type="button" class="fp-who fp-${who}" data-who="${who}" data-fp="poke:${who}" aria-label="${names(s)[who]} 얼굴 눌러 보기">` +
    `${frame(s, who, size)}<span class="fp-name" ${names(s)[who].length > 4 ? 'data-long' : ''}>${plate(s, who)}</span></button>`
  const words = (s, who) => `<p class="fp-words" data-mood="${who}"><span>${moodOf(s, who).text}</span></p>`
  // 이번 계절에 하기로 한 일. 짝은 달마다 스스로 정한다.
  const plans = {
    child: (s) => ['이번 ' + seasons[seasonOf(s)], childDirs[s.dir]?.name],
    me: (s) => ['이번 ' + seasons[seasonOf(s)], meRoles[s.role]?.name],
    partner: (s) => ['이번 달', s.partner.label],
  }
  const planText = (s, who) => {
    const [when, what] = plans[who](s)
    return what ? `<i>${when}</i><b>${what}</b>` : ''
  }
  const plan = (s, who) => `<span class="fp-plan" data-plan="${who}">${planText(s, who)}</span>`
  const withWhom = (s, key) =>
    key === '신뢰' ? '나랑' : key === '다른신뢰' ? tell(s, '{짝}이랑/랑') : '우리 부부'
  function tie(s, key, at) {
    const v = seenValue(s, key)
    return (
      `<span class="fp-tie fp-${at}" role="meter" aria-label="${aloud(s, key)}" aria-valuemin="0" aria-valuemax="100" ` +
      `aria-valuenow="${Math.round(v)}">${heart(s, key)}` +
      `<span class="fp-tag" data-word="${key}"><i>${withWhom(s, key)}</i> <b>${between(key, v)}</b></span></span>`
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
  const home = (s) =>
    '<div class="fp-home">' +
    '<svg class="fp-ropes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="fp-roof" d="M50 20L91 84H9Z"/>' +
    rope(s, '신뢰', 'M50 24L10 82') +
    rope(s, '다른신뢰', 'M50 24L90 82') +
    rope(s, '부부', 'M12 80Q50 87 88 80') +
    '</svg>' +
    `<div class="fp-top"><div class="fp-say">${words(s, 'child')}</div>${person(s, 'child', 104)}` +
    `<div class="fp-bars">${bar(s, '열정')}${bar(s, '피로')}${bar(s, '스트레스')}</div>${plan(s, 'child')}</div>` +
    tie(s, '신뢰', 'left') +
    tie(s, '다른신뢰', 'right') +
    `<div class="fp-base">${person(s, 'me', 84)}${tie(s, '부부', 'mid')}${person(s, 'partner', 84)}</div>` +
    `<div class="fp-boxes"><div class="fp-box fp-of-me">${words(s, 'me')}<div class="fp-bars">${bar(s, '체력')}${bar(s, '예민')}${plan(s, 'me')}</div></div>` +
    `<div class="fp-box fp-of-partner">${words(s, 'partner')}<div class="fp-bars">${bar(s, '배우자')}${plan(s, 'partner')}</div></div></div></div>`

  const shades = ['bad', 'mid', 'good', 'good', 'good']
  function subjects(s) {
    const cells = six.map((key) => {
      const v = seenValue(s, key),
        { level, word } = standing(s, key)
      return (
        `<span class="fp-sub" data-k="${key}" data-lv="${shades[level]}" style="--v:${limit(v)};--p:${gradeNorm[year(s)]}">` +
        `<i>${subject(key)}</i><b class="fp-n">${Math.round(v)}</b><span class="fp-t"><u class="fp-f"></u></span><em>${word}</em></span>`
      )
    })
    return `<button type="button" class="fp-subs" data-fp="book:아이" title="세로줄은 같은 학년 보통 실력이에요. 누르면 자세히 봐요.">${cells.join('')}</button>`
  }
  function monthly(s) {
    const { net } = monthMoney(s, true)
    if (Math.abs(net) < 1) return '보통 달이면 <b>딱 맞아요</b>'
    return `보통 달이면 <b class="${net > 0 ? 'up' : 'down'}">${arrow(net > 0)} ${man(Math.abs(net))} ${net > 0 ? '남아요' : '모자라요'}</b>`
  }
  function bank(s) {
    const v = seenValue(s, '현금')
    return (
      `<button type="button" class="fp-bank" data-fp="book:우리 집" data-k="현금" data-lv="${state('현금', v)}" title="살림을 자세히 봐요">` +
      `${pic('현금', 30)}<span class="fp-cash"><i>통장</i><b class="fp-n" data-cash>${man(v)}</b></span>` +
      `<span class="fp-net"><span data-net>${monthly(s)}</span><small data-debt>${owed(s)}</small></span></button>`
    )
  }
  const owed = (s) => (s.debt > 0 ? '갚을 대출 ' + man(s.debt) : '')
  function left({ months, weeks }) {
    if (weeks <= 0) return '바로 지금이에요'
    if (weeks <= 1) return '다음 주예요'
    if (months < 3) return weeks + '주 남았어요'
    const y = Math.floor(months / 12),
      m = months % 12
    return [y && y + '년', m && m + (y ? '개월' : '달')].filter(Boolean).join(' ') + ' 남았어요'
  }
  function nextGoal(s) {
    const goal = milestone(s)
    if (!goal) return ''
    return (
      `<button type="button" class="fp-next${goal.weeks <= 8 ? ' soon' : ''}" data-fp="book:학교" title="다가오는 일을 봐요">` +
      `${pic('calendar', 24)}<span><i>다음 고비</i> <b>${plain(goal.name)}</b></span><em>${left(goal)}</em></button>`
    )
  }
  // 접힌 줄에는 한 사람에 하나씩만 이름을 붙여 보인다. 가장 걱정되는 것, 다 괜찮으면 첫째 것이다.
  const theirs = { me: ['체력', '예민'], child: ['열정', '피로', '스트레스'], partner: ['배우자'] }
  const grave = (s, key) => ['good', 'mid', 'bad'].indexOf(state(key, s[key]))
  const worst = (s, who) => theirs[who].reduce((a, b) => (grave(s, b) > grave(s, a) ? b : a))
  function mini(s, who, size) {
    const key = worst(s, who)
    return (
      `<span class="fp-mini" data-who="${who}">${frame(s, who, size)}` +
      `<span class="fp-name" ${names(s)[who].length > 4 ? 'data-long' : ''}>${names(s)[who]}</span>` +
      `<span class="fp-line" data-of="${who}" ${gauge(s, key)}><i>${meta[key][1]}</i>` +
      `<b class="fp-n">${Math.round(seenValue(s, key))}</b>${track}</span></span>`
    )
  }
  // 휴대폰에서 접혀 있는 한 줄. 펼친 판처럼 아이가 가운데고 내가 왼쪽, 짝이 오른쪽이다.
  function strip(s) {
    const v = seenValue(s, '현금')
    return (
      '<button type="button" class="fp-strip" data-fp="fold" aria-expanded="false" aria-controls="fp-full" aria-label="가족 판 펼치기">' +
      `<span class="fp-chain">${mini(s, 'me', 44)}${heart(s, '신뢰')}${mini(s, 'child', 44)}${heart(s, '다른신뢰')}` +
      `${mini(s, 'partner', 44)}<span class="fp-both">${heart(s, '부부')}<i>부부</i></span></span>` +
      `<span class="fp-purse" data-k="현금" data-lv="${state('현금', v)}"><i>통장</i>` +
      `<b class="fp-n" data-cash style="--len:${man(v).length}">${man(v)}</b><em></em></span>` +
      `<span class="fp-mutter" data-mood="child"><span>${moodOf(s, 'child').text}</span></span></button>`
    )
  }
  function familyPanel(s) {
    const html =
      `<section class="fp" aria-label="우리 가족">${strip(s)}<div class="fp-full" id="fp-full">` +
      `${home(s)}${subjects(s)}${bank(s)}<div data-next>${nextGoal(s)}</div></div>` +
      '<p class="fp-sr fp-voice" role="status"></p></section>'
    if (shown.s !== s) {
      Object.assign(shown, { s, v: {} })
      purse = null
    }
    // 붙은 다음 화면에서 지금 값으로 미끄러진다.
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => requestAnimationFrame(panelRefresh))
    return html
  }

  // ── 움직임 ──────────────────────────────────────────
  const box = () => (typeof document === 'undefined' ? null : document.querySelector('.fp'))
  const ready = () => typeof s !== 'undefined' && !!s?.family
  // 접힌 줄과 펼친 판에 같은 수치가 있다. 지금 눈에 보이는 쪽만 고른다.
  const seen = (root, query) =>
    [...root.querySelectorAll(query)].find((el) => el.getClientRects().length && !el.closest('.fp-ropes'))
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
      const t = limit((now - start) / 640, 0, 1)
      put(t < 1 ? from + (to - from) * (1 - (1 - t) ** 3) : to)
      turning = t < 1 ? requestAnimationFrame(step) : 0
    }
    turning = requestAnimationFrame(step)
  }
  // 접힌 줄의 막대를 다른 수치로 바꾼다. 남의 값에서 미끄러지지 않게 자리부터 옮긴다.
  function feature(line, key, from) {
    if (line.dataset.k !== key) {
      line.dataset.k = key
      line.toggleAttribute('data-high', badWhenHigh.includes(key))
      line.style.setProperty('--z', meta[key][3])
      line.querySelector('i').textContent = meta[key][1]
      again(line, 'fp-pop', 400)
    }
    if (from != null) jump(line, from)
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
      el.style.setProperty('--p', gradeNorm[year(s)])
      el.querySelector('em').textContent = standing(s, key).word
    }
    const n = el.querySelector('.fp-n')
    if (n) n.textContent = Math.round(v)
    el.closest('[role=meter]')?.setAttribute('aria-valuenow', Math.round(v))
  }
  // 바뀐 글만 갈아 끼운다. 브라우저가 고쳐 적은 HTML 과는 글자로 비교할 수 없어 마지막에 쓴 것을 기억한다.
  const wrote = new WeakMap()
  function swap(el, html) {
    const last = wrote.get(el)
    wrote.set(el, html)
    if (last === html) return
    if (last == null) {
      const t = document.createElement('template')
      t.innerHTML = html
      if (t.innerHTML === el.innerHTML) return
    }
    el.innerHTML = html
    again(el, 'fp-pop', 400)
  }
  function poke(who) {
    const root = box(),
      spot = root?.querySelector(`.fp-${who}`)
    if (!spot) return
    again(spot.querySelector('.fp-frame'), 'fp-squish', 420)
    const said = root.querySelector(`.fp-full [data-mood=${who}]`)
    swap(said.firstElementChild, `<q>${quip(s, who)}</q>`)
    clearTimeout(said.back)
    said.back = setTimeout(() => said.isConnected && swap(said.firstElementChild, moodOf(s, who).text), 2600)
  }
  // 판을 다시 그리지 않고 지금 값으로 맞춘다.
  function panelRefresh() {
    const root = box()
    if (!root || !ready()) return
    for (const line of root.querySelectorAll('.fp-line')) {
      const key = worst(s, line.dataset.of)
      if (!line.busy && line.dataset.k !== key) feature(line, key, seenValue(s, key))
    }
    for (const el of root.querySelectorAll('[data-k]')) {
      const key = el.dataset.k
      if (key === '현금') el.dataset.lv = state(key, s[key])
      else setValue(el, key, s[key])
      shown.v[key] = s[key]
    }
    shown.s = s
    rollCash(root, s.현금)
    for (const el of root.querySelectorAll('[data-word]'))
      el.querySelector('b').textContent = between(el.dataset.word, s[el.dataset.word])
    for (const el of root.querySelectorAll('[data-mood]'))
      swap(el.firstElementChild, moodOf(s, el.dataset.mood).text)
    for (const el of root.querySelectorAll('[data-face]')) {
      const { face: who, look, size } = el.dataset,
        now = moodOf(s, who).face
      if (now === look) continue
      el.dataset.look = now
      el.firstElementChild.innerHTML = face(s, who, now, +size)
      again(el, 'fp-hop', 420)
    }
    for (const el of root.querySelectorAll('[data-sign]')) swap(el, sign(moodOf(s, el.dataset.sign).sign))
    const put = (query, html) => root.querySelectorAll(query).forEach((el) => swap(el, html))
    for (const who of ['child', 'me', 'partner']) put(`[data-plan=${who}]`, planText(s, who))
    put('[data-net]', monthly(s))
    put('[data-debt]', owed(s))
    put('[data-next]', nextGoal(s))
    put('.fp-child > .fp-name', plate(s, 'child'))
  }
  // 움직인 것을 합치고 큰 것부터 줄 세운다. 과목은 한 점이 크고, 돈은 한 자리가 다르다.
  const weigh = ([key, n]) => Math.abs(n) * (key === '현금' ? 0.12 : six.includes(key) ? 2.5 : 1)
  function tidy(moved) {
    const total = new Map()
    for (const [key, n] of moved || []) total.set(key, (total.get(key) || 0) + n)
    return [...total].filter(([, n]) => Math.abs(n) >= 0.5).sort((a, b) => weigh(b) - weigh(a))
  }
  const better = (key, n) => (badWhenHigh.includes(key) ? n < 0 : n > 0)
  const ownerOf = (key) => meta[key]?.[0] || (key === '현금' ? 'home' : 'child')
  const label = (key) =>
    meta[key] ? tell(s, meta[key][1]) : six.includes(key) ? subject(key) : statName(s, key)
  const faceSpot = (root, key) =>
    seen(root, `[data-who=${{ me: 'me', partner: 'partner' }[ownerOf(key)] || 'child'}] .fp-frame`)
  // 숫자가 뜰 자리. 접힌 줄에서는 이름 없는 가는 막대 대신 주인 얼굴 위에 이름까지 붙여 띄운다.
  function spotOf(root, key) {
    const bare = seen(root, `[data-k="${key}"]`),
      line = bare?.classList.contains('fp-line')
    return { at: (!line && bare) || faceSpot(root, key), named: key !== '현금' && (!bare || line) }
  }
  function badge(cls, key, text, named) {
    const tag = document.createElement('span')
    tag.className = cls
    tag.setAttribute('aria-hidden', 'true')
    const about = named ? label(key) : ['bond', 'other', 'couple'].includes(ownerOf(key)) ? '♥' : ''
    tag.innerHTML = (about && `<i>${about}</i>`) + text
    return tag
  }
  // 바뀌는 숫자는 가리지 않는다. 막대는 숫자 왼쪽, 나머지는 위쪽 모서리에 앉고, 서로 겹치면 위로 비킨다.
  function perch(root, at, tag, taken) {
    const beside = at.classList.contains('fp-bar'),
      face = at.classList.contains('fp-frame'),
      cash = at.dataset.k === '현금'
    const r = root.getBoundingClientRect(),
      a = (beside || cash ? at.querySelector('.fp-n') : at).getBoundingClientRect(),
      high = tag.offsetHeight,
      half = tag.offsetWidth / 2
    const x = limit(a.left - r.left + (beside ? -half - 3 : a.width / 2), half - 5, r.width - half + 5)
    let y = a.top - r.top + (beside ? (a.height - high) / 2 : face ? -4 : 5 - high)
    if (!beside) {
      for (const t of taken.sort((p, q) => q.y - p.y))
        if (Math.abs(t.x - x) < t.half + half + 1 && Math.abs(t.y - y) < high + 2) y = t.y - high - 2
      taken.push({ x, y, half })
    }
    tag.classList.toggle('low', !face || !!at.closest('.fp-strip'))
    tag.style.top = y + 'px'
    tag.style.left = x + 'px'
  }
  function floater(root, key, n, taken) {
    const { at, named } = spotOf(root, key)
    if (!at) return
    const good = better(key, n)
    const tag = badge('fp-up ' + (good ? 'good' : 'bad'), key, signed(n, key === '현금' ? '만' : ''), named)
    root.append(tag)
    perch(root, at, tag, taken)
    setTimeout(() => tag.remove(), 1500)
    for (const el of root.querySelectorAll(`[data-k="${key}"]`)) again(el, good ? 'fp-good' : 'fp-bad', 900)
    const who = faceSpot(root, key)
    if (who && !['home', 'bond', 'other', 'couple'].includes(ownerOf(key))) again(who, 'fp-hop', 420)
  }
  function panelMoved(moved) {
    const root = box()
    if (!root || !ready()) return
    const list = tidy(moved)
    panelHint(null)
    // 접힌 줄은 방금 가장 크게 움직인 것을 잠깐 보여 준다.
    for (const line of root.querySelectorAll('.fp-line')) {
      const [key, n] = list.find(([k]) => theirs[line.dataset.of].includes(k)) || []
      if (!key) continue
      feature(line, key, s[key] - n)
      clearTimeout(line.busy)
      line.busy = setTimeout(() => {
        line.busy = 0
        if (line.isConnected) panelRefresh()
      }, 3200)
    }
    // 누가 먼저 판을 새로 그렸어도 이전 자리에서 출발한다.
    for (const [key, n] of list)
      if (key !== '현금' && Math.abs((shown.v[key] ?? s[key]) - s[key]) < 0.01)
        for (const el of root.querySelectorAll(`[data-k="${key}"]`)) jump(el, s[key] - n)
    if (goal === s.현금 && !turning) purse = s.현금 - (list.find(([key]) => key === '현금')?.[1] || 0)
    if (purse !== s.현금) goal = null
    panelRefresh()
    const taken = []
    list
      .slice(0, 6)
      .forEach(([key, n], i) => setTimeout(() => root.isConnected && floater(root, key, n, taken), i * 90))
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
    const taken = []
    for (const c of chips) {
      const cls = [c.good ? 'good' : 'bad', c.up ? 'rise' : 'fall']
      for (const el of root.querySelectorAll(`[data-k="${c.key}"]`)) el.classList.add('fp-hint', ...cls)
      const { at, named } = spotOf(root, c.key)
      if (!at) continue
      const point = badge('fp-point ' + cls.join(' '), c.key, c.text || arrow(c.up, c.level), named)
      root.append(point)
      perch(root, at, point, taken)
    }
  }

  // ── 칩 ───────────────────────────────────────────────
  // 앞의 이름표가 누구 것인지, 뒤가 무엇이 어떻게 되는지다.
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
        행운: [child, '수능 날 운'],
        정보: ['나', '입시 정보'],
      }[key] || [
        { me: '나', partner: mate, child: six.includes(key) ? '' : child }[ownerOf(key)],
        meta[key]
          ? meta[key][1]
          : six.includes(key)
            ? subject(key)
            : (statNames[key] || key).replace(/\{이름\} ?/, ''),
      ]
    )
  }
  const spoken = ['', '조금', '꽤', '많이']
  function chipRow(chips) {
    if (!chips?.length || !ready()) return ''
    return (
      '<span class="chipRow fp-chips">' +
      chips
        .map((c) => {
          const [owner, what] = chipName(c.key)
          const sign = c.text
            ? `<span class="fp-amt">${c.text}</span>`
            : `<span class="fp-amt" aria-hidden="true">${arrow(c.up, c.level)}</span>` +
              `<span class="fp-sr">${spoken[c.level]} ${c.up ? '올라요' : '내려가요'}</span>`
          return `<span class="fp-chip ${c.good ? 'good' : 'bad'}" data-owner="${ownerOf(c.key)}">${owner ? `<i>${owner}</i>` : ''}${
            what ? `<span>${what}</span>` : ''
          }${sign}</span>`
        })
        .join(' ') +
      '</span>'
    )
  }
  // 실제로 움직인 만큼을 숫자로 적은 칩. 큰 것부터.
  function movedChips(s, moved) {
    return tidy(moved).flatMap(([key, n]) =>
      effectChips(s, key + (n > 0 ? '+' : '-') + Math.abs(n)).map((c) => ({
        ...c,
        text: signed(n, key === '현금' ? '만' : ''),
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
    // 펼친 판이 이야기를 가리는 동안 시간을 세울지는 흐름이 정한다.
    if (typeof flowSync === 'function') flowSync()
  }
  // ── 수첩 ────────────────────────────────────────────
  const tabs = { 아이: '자율', '우리 집': '현금', 기록: 'album', 학교: 'cap' }
  const section = (title, body, note = '') =>
    `<section class="fp-part"><h3>${title}</h3>${note ? `<p class="fp-soft">${note}</p>` : ''}${body}</section>`
  const line = (name, value, cls = '') =>
    `<div class="fp-row ${cls}"><span>${name}</span><b>${value}</b></div>`

  // 버릇마다 지금 어느 정도인지 [이 값부터, 말]
  const habits = {
    성실: [
      [75, '시키지 않아도 매일 해요'],
      [62, '일주일은 이어 가요'],
      [48, '사흘은 가요'],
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
      [32, '옆에 앉아 있어야 해요'],
      [0, '양말도 찾아 줘야 해요'],
    ],
    친구: [
      [75, '주말마다 약속이 있어요'],
      [62, '전화벨이 자주 울려요'],
      [48, '급식을 같이 먹는 친구가 있어요'],
      [32, '요즘은 친구 이야기가 드물어요'],
      [0, '쉬는 시간에 혼자일 때가 많은 것 같아요'],
    ],
  }
  // 아직 모르는 칸에 적는 물음. 해 보면 답이 채워진다.
  const wonders = {
    함께: '옆에 붙어 있으면?',
    쉬게: '쉬라고 하면?',
    웃기: '농담으로 넘기면?',
    맡기기: '다 맡겨 보면?',
    묻기: '이유를 물어보면?',
    규칙: '규칙을 정해 주면?',
    기다리기: '말없이 기다리면?',
    나서기: '내가 나서 주면?',
    밀기: '등을 밀어 주면?',
    돈: '돈으로 풀면?',
    아끼기: '아끼자고 하면?',
    정보: '자료를 보여 주면?',
  }
  const ways6 = ['academy', 'tutor', 'study', 'self', 'online', 'live']
  function manual(s) {
    const cards = Object.entries(wonders).map(([mark, ask]) => {
      const like = s.known[mark]
      if (like) return { like, text: tell(s, learnedLines[mark][like > 0 ? 1 : 0]) }
      return { like: s.style[mark] ? 0 : null, text: ask }
    })
    for (const type of ways6) {
      const like = s.known['fit:' + type]
      if (type === 'live' && stage(s) < 2 && !like) continue
      const name = acts[type].name
      cards.push(
        like
          ? { like, text: name + particle(name, '이/가') + (like > 0 ? ' 잘 맞는다.' : ' 잘 안 맞는다.') }
          : { like: null, text: name + particle(name, '은/는') + ' 잘 맞을까?' },
      )
    }
    const known = cards.filter((c) => c.like).length
    cards.sort((a, b) => !!b.like - !!a.like || (b.like === 0) - (a.like === 0))
    const mark = {
      1: ['heart', '좋아해요'],
      '-1': ['alert', '싫어해요'],
      0: ['', '별 반응이 없었어요'],
      null: ['', '아직 몰라요'],
    }
    const html = cards
      .map(({ like, text }) => {
        const [art, word] = mark[like]
        const cls = like > 0 ? 'good' : like < 0 ? 'bad' : like === 0 ? 'even' : 'blank'
        return `<li class="${cls}"><span class="fp-sticker">${like ? pic(art, 20) : like === 0 ? '–' : '?'}</span><span><b>${text}</b><small>${word}</small></span></li>`
      })
      .join('')
    return section(
      `${s.name} 사용 설명서`,
      `<ul class="fp-manual">${html}</ul>`,
      '설명서 없이 태어나서 겪으면서 한 줄씩 채워요. ' +
        (known ? `${cards.length}줄 가운데 ${known}줄을 알아냈어요.` : '아직 한 줄도 못 썼어요.'),
    )
  }
  function promises(s) {
    const { pledges, broken } = s
    if (!broken) return pledges ? `부탁을 ${pledges}번 들어줬고 어긴 약속은 없어요.` : ''
    const kept = pledges ? `부탁을 ${pledges}번 들어줬고 ` : ''
    return tell(s, `${kept}약속을 ${broken}번 못 지켰어요. {아이}은/는 못 지킨 쪽만 기억해요.`)
  }
  function pageChild(s) {
    const mood = moodOf(s, 'child'),
      norm = gradeNorm[year(s)]
    // 이번 계절 저녁 가운데 이 과목에 쓰는 날
    const lessons = (i) => {
      const all = s.board
        .map(splitSlot)
        .filter(([type, n]) => type !== 'hobby' && Number(n ?? -1) === i)
        .map(([type]) => acts[type].name)
      return [...new Set(all)].map((name) => `${name} ${all.filter((x) => x === name).length}번`).join(', ')
    }
    const rows = six
      .map((key, i) => {
        const { level, word } = standing(s, key),
          now = lessons(i)
        return (
          `<li data-lv="${shades[level]}" style="--v:${limit(s[key])};--p:${norm}">${pic(key, 22)}<b>${subject(key)}</b>` +
          `<span class="fp-t"><u class="fp-f"></u></span><b class="fp-n">${Math.round(s[key])}</b><em>${word}</em>` +
          `${now ? `<small>일주일에 ${now}</small>` : ''}</li>`
        )
      })
      .join('')
    const habit = (key, text) =>
      `<li data-lv="${state(key, s[key])}" style="--v:${limit(s[key])}">${pic(key, 22)}<b>${meta[key][1]}</b>` +
      `<span class="fp-t"><u class="fp-f"></u></span><b class="fp-n">${Math.round(s[key])}</b><small>${text}</small></li>`
    const ways = Object.entries(habits).map(([key, words]) =>
      habit(key, words.find(([from]) => s[key] >= from)[1]),
    )
    ways.push(habit('행운', '수능 날 실수를 한 번 잡아 줘요. 모을수록 잘 잡아요'))
    return (
      `<div class="fp-intro"><span class="fp-frame"><span class="fp-pic">${face(s, 'child', mood.face, 84)}</span></span>` +
      `<div><b>${s.name}, ${grades[year(s)]} ${seasons[seasonOf(s)]}</b><p>${mood.text}</p>` +
      `<small>요즘 ${trackText(s)} 쪽에 관심이 많아요. ${promises(s)}</small></div></div>` +
      section(
        '과목',
        `<ul class="fp-list fp-lessons">${rows}</ul>`,
        `막대의 세로줄은 ${grades[year(s)]} 보통 실력인 ${Math.round(norm)}점이에요.`,
      ) +
      section('버릇과 마음', `<ul class="fp-list">${ways.join('')}</ul>`) +
      manual(s)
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
          `<button type="button" data-fp="col" data-read="${r.read}" aria-pressed="${i === items.length - 1}" aria-label="${r.read}">` +
          `<span class="fp-plot"><i class="${r.v < 0 ? 'neg' : ''}" style="--h:${size}%;--b:${r.v < 0 ? zero - size : zero}%"></i></span>` +
          `<span class="fp-foot">${r.foot}</span></button>`
        )
      })
      .join('')
    return (
      `<div class="fp-chart"><p class="fp-read" aria-live="polite">${items.at(-1).read}</p>` +
      `<div class="fp-cols" role="group" aria-label="${name}" style="--zero:${(-lo / span) * 100};--n:${items.length}">${cols}</div></div>`
    )
  }
  function pageHome(s) {
    const money = monthMoney(s, true),
      come = money.rows.filter(([, v]) => v > 0),
      go = money.rows.filter(([, v]) => v < 0)
    const most = Math.max(...money.rows.map(([, v]) => Math.abs(v)), 1)
    const entry = ([name, v]) =>
      `<li style="--w:${(Math.abs(v) / most) * 100}%"><span>${tell(s, name)}</span><b>${signed(v, '만')}</b></li>`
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
        '<details class="fp-more"><summary>숫자로 보기</summary><table><thead><tr><th>달</th><th>학원비</th><th>늘고 준 돈</th><th>통장</th></tr></thead><tbody>' +
        past
          .slice()
          .reverse()
          .map(
            (h) =>
              `<tr><td>${stamp(h)}</td><td>${man(h.tuition)}</td><td class="${h.change < 0 ? 'down' : 'up'}">${signed(h.change, '만')}</td><td>${man(h.cash)}</td></tr>`,
          )
          .join('') +
        '</tbody></table></details>'
      : '<p class="fp-soft">한 달이 지나면 여기에 통장이 그려져요.</p>'
    const town = towns[s.area],
      canMove = typeof moveView === 'function' && !s.repeatMode && !finished(s)
    return (
      `<div class="fp-passbook">${pic('현금', 40)}<div><span>통장에 있는 돈</span><b class="${s.현금 < 0 ? 'down' : ''}">${man(s.현금)}</b></div><p>${monthly(s)}</p></div>` +
      section(
        '보통 달의 살림',
        `<ul class="fp-ledger in">${come.map(entry).join('')}</ul><ul class="fp-ledger out">${go.map(entry).join('')}</ul>` +
          line(
            money.net < 0 ? '모자라는 돈' : '남는 돈',
            signed(money.net, '만'),
            'total ' + (money.net < 0 ? 'down' : 'up'),
          ),
        bill ? `이번 달은 ${bill[0]}${particle(bill[0], '으로/로')} ${bill[1]}만 원이 더 나가요.` : '',
      ) +
      section('지난 열두 달', chart) +
      section(
        '집과 빚',
        line('집에 맡긴 보증금', man(s.보증금)) +
          line('갚을 대출', s.debt > 0 ? man(s.debt) : '없어요') +
          line('집 빼고 다 갚으면 남는 돈', man(s.현금 + s.보증금 - s.debt), 'total'),
        s.debt > 0 ? '한 달에 20만 원까지 갚고, 이자는 따로 나가요.' : '',
      ) +
      section(
        townName(s),
        `<p class="fp-town">${town[6]}</p>` +
          line('큰 학원가까지', town[3] + '분') +
          line('월세와 관리비', man(town[2])) +
          (canMove ? btn('이사 알아보기', () => (setClose(), moveView()), 'wide') : ''),
      )
    )
  }
  const townName = (s) => tell(s, '우리 동네, {동네}')

  function pageRecord(s) {
    const post = (r) => {
      // 고른 말과 그 뒤에 벌어진 일이 한 줄에 화살표로 이어져 있다.
      const [did, ...then] = r.body.split(' → ')
      return (
        `<li class="fp-post">${r.place != null ? `<span class="fp-shot">${snap(r.place)}</span>` : ''}<div>` +
        `<small>${r.stamp || stamp(r)}</small><b>${r.title}</b>` +
        `${then.length ? `<p class="fp-did">${did}</p><p>${then.join(' ')}</p>` : `<p>${did}</p>`}</div></li>`
      )
    }
    const heap = (list, first, more) =>
      list.length <= first
        ? `<ul class="fp-posts">${list.map(post).join('')}</ul>`
        : `<ul class="fp-posts">${list.slice(0, first).map(post).join('')}</ul><details class="fp-more"><summary>${more(list.length - first)}</summary><ul class="fp-posts">${list
            .slice(first)
            .map(post)
            .join('')}</ul></details>`
    const tall = s.heights.at(-1)
    const height = !tall
      ? '<p class="fp-soft">해마다 3월에 문틀 앞에서 키를 재요.</p>'
      : (typeof doorFrame === 'function'
          ? doorFrame(s)
          : s.heights.map((h) => line(grades[h.grade], h.cm + 'cm')).join('')) +
        (tall.line ? `<p class="fp-quote">${tall.line}</p>` : '')
    const snaps =
      typeof keepsakesPanel === 'function'
        ? keepsakesPanel(s.keepsakes)
        : s.keepsakes.length
          ? heap(s.keepsakes, 9)
          : '<p class="fp-soft">2월마다 그해 사진을 한 장 골라요.</p>'
    const album = s.album.slice().reverse()
    return (
      (typeof bookmarks === 'function' && !preview
        ? btn('여기서 저장해 두기', () => bookmarks(), 'mint wide fp-save')
        : '') +
      section('키 재는 문틀', height) +
      section('올해의 사진', snaps) +
      section(
        '앨범',
        album.length
          ? heap(album, 5, (n) => `앨범 ${n}장 더 보기`)
          : '<p class="fp-soft">기억에 남을 날이 오면 사진이 꽂혀요.</p>',
      ) +
      section(
        '요즘 있었던 일',
        s.log.length
          ? heap(
              s.log.slice(0, 40).map((r) => ({ ...r, place: null })),
              6,
              (n) => `지난 일 ${n}개 더 보기`,
            )
          : '<p class="fp-soft">아직 아무 일도 없었어요. 곧 생겨요.</p>',
      )
    )
  }

  const plain = (name) => name.replaceAll('모의평가', '모의고사')
  const change = (d) =>
    d == null || Math.round(d) === 0
      ? '<i class="fp-flat">–</i>'
      : `<i class="${d > 0 ? 'up' : 'down'}">${arrow(d > 0)}${Math.round(Math.abs(d))}</i>`
  function marks(rows) {
    return `<ul class="fp-marks">${rows
      .map(
        (r) =>
          `<li><span>${subject(r.sub)}</span><b>${r.score}</b><em>${r.grade ?? ''}</em>${change(r.diff)}</li>`,
      )
      .join('')}</ul>`
  }
  const counts = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
  function pageSchool(s) {
    const soon = comingUp(s, 6)
    const agenda = soon.length
      ? `<ol class="fp-agenda">${soon
          .map((r) => {
            const gap = r.turn - s.turn
            return `<li><b>${r.month}</b><span>${r.names.map(plain).join(', ')}</span><em>${gap < 2 ? '다음 달' : counts[gap] ? counts[gap] + ' 달 뒤' : '내년'}</em></li>`
          })
          .join('')}</ol>`
      : '<p class="fp-soft">이제 남은 학교 일이 없어요.</p>'
    const exams = s.marksLog || [],
      last = exams.at(-1)
    const tests = !last
      ? `<p class="fp-soft">${year(s) < 4 ? '초등학교에는 점수를 매기는 시험이 없어요. 중학교 1학년 가을에 첫 시험을 봐요.' : '아직 본 시험이 없어요.'}</p>`
      : `<div class="fp-sheet"><p><b>${grades[year(last)]} ${last.name}</b> 다섯 과목 평균 <b>${Math.round(last.mean)}점</b> ${change(last.diff)}</p>${marks(last.rows)}${
          last.line ? `<p class="fp-quote">${last.line}</p>` : ''
        }</div>` +
        (exams.length > 2
          ? columns(
              exams.slice(-12).map((r) => ({
                v: r.mean,
                foot: grades[year(r)],
                read: `${stamp(r)} ${r.name} 평균 ${Math.round(r.mean)}점`,
              })),
              '지난 시험 평균',
              0,
              100,
            )
          : '')
    const reports = (s.flags.reports || []).slice().reverse(),
      high = year(s) >= 7 ? highSchool(s) : null
    const cards = reports.length
      ? section(
          '중학교 성적표',
          reports
            .map(
              (r, i) =>
                `<details class="fp-more" ${i || high ? '' : 'open'}><summary>${r.name}</summary>${marks(r.rows)}${
                  r.line ? `<p class="fp-quote">${r.line}</p>` : ''
                }</details>`,
            )
            .join(''),
        )
      : ''
    return (
      section('다가오는 일', agenda) +
      (high?.power || '') +
      section('지난 시험', tests) +
      (high ? high.mocks + high.terms : '') +
      cards +
      (s.school ? section('다니는 학교', line(s.school, '집에서 ' + s.commute + '분')) : '')
    )
  }
  function highSchool(s) {
    const terms = s.academic
      .map((r, i) => {
        const rows = r.rows
          .map(
            (q) =>
              `<tr><td>${q.name}</td><td>${q.score}</td><td>${q.level}</td><td>${q.band ? q.band + '등급' : '–'}</td></tr>`,
          )
          .join('')
        return (
          `<details class="fp-more" ${i === s.academic.length - 1 ? 'open' : ''}><summary>고${Math.floor(i / 2) + 1} ${(i % 2) + 1}학기, 평균 ${Math.round(r.score)}점</summary>` +
          `<table><thead><tr><th>과목</th><th>점수</th><th>성취도</th><th>등급</th></tr></thead><tbody>${rows}</tbody></table>${
            r.support ? `<p class="fp-soft">${r.support}과목은 보충 수업을 듣고 학점을 받아요.</p>` : ''
          }</details>`
        )
      })
      .reverse()
      .join('')
    const papers = [
      ...(s.lastMock || []),
      ...s.mock,
      ...[s.lastExam, month(s) === 11 ? null : s.sat].filter(Boolean),
    ]
    const mocks = papers.length
      ? '<div class="fp-wide"><table><thead><tr><th>시험</th><th>국어</th><th>수학</th><th>영어</th><th>사회</th><th>과학</th></tr></thead><tbody>' +
        papers
          .slice()
          .reverse()
          .map((t) => {
            const real = t === s.sat || t === s.lastExam
            return `<tr><td>${t.turn >= 120 ? '재수 ' : ''}${real ? '수능' : month(t) + '월'}</td>${t.scores
              .slice(0, 5)
              .map((q) => `<td>${q.grade}등급</td>`)
              .join('')}</tr>`
          })
          .join('') +
        '</tbody></table></div>'
      : '<p class="fp-soft">고3 6월에 첫 모의고사를 봐요.</p>'
    const way = typeof roadmap === 'function' && s.academic.length ? roadmap(s) : null
    const power = way
      ? section(
          '지금 가진 힘',
          `<ul class="fp-list">${[
            ['cap', '학교 성적', way.내신],
            ['성실', '학교생활 기록', way.학종],
            ['시간', '수능 실력', way.정시],
          ]
            .map(
              ([art, name, v]) =>
                `<li style="--v:${limit(v)}">${pic(art, 22)}<b>${name}</b><span class="fp-t"><u class="fp-f"></u></span>` +
                `<b class="fp-n">${Math.round(v)}</b></li>`,
            )
            .join('')}</ul>`,
          way.hint,
        )
      : ''
    const list = s.subjects.map((i) => menus[i]?.name).filter(Boolean)
    return {
      power,
      mocks: section('모의고사', mocks),
      terms: section(
        '고등학교 성적',
        line('졸업까지 모은 학점', `${s.credits}/192`) +
          (list.length ? line('고른 과목', list.join(', ')) : '') +
          (terms || '<p class="fp-soft">학기가 끝나면 여기에 성적표가 쌓여요.</p>'),
      ),
    }
  }

  const pages = { 아이: pageChild, '우리 집': pageHome, 기록: pageRecord, 학교: pageSchool }
  function notebook(tab = '아이') {
    if (!ready()) return
    const now = pages[tab] ? tab : '아이'
    const marks = Object.entries(tabs).map(
      ([name, art]) =>
        `<button type="button" data-fp="tab:${name}" aria-pressed="${name === now}">${pic(art, 20)}<span>${name}</span></button>`,
    )
    modal(
      tell(s, '{아이}네 수첩'),
      `<div class="fp-book"><div class="fp-tabs" role="group" aria-label="수첩 갈피">${marks.join('')}</div>` +
        `<div class="fp-page">${pages[now](s)}</div></div>`,
    )
  }
  function turnTo(name) {
    const book = document.querySelector('.fp-book')
    if (!book || !pages[name]) return
    book
      .querySelectorAll('.fp-tabs button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.fp === 'tab:' + name))
    const page = book.querySelector('.fp-page')
    page.innerHTML = pages[name](s)
    again(page, 'fp-turn', 260)
    const pop = book.closest('dialog')
    if (pop) pop.scrollTop = 0
  }
  const noise = (name) => typeof sfx === 'function' && sfx(name)
  // 판은 화면이 바뀌어도 살아 있어서, 화면마다 새로 매기는 단추 번호를 쓰지 않고 스스로 듣는다.
  if (typeof document !== 'undefined') {
    const opened = () => box()?.dataset.open === 'true'
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && opened() && !document.querySelector('dialog[open]')) fold(false)
    })
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-fp]')
      if (!b && opened() && !e.target.closest('.fp, dialog')) fold(false)
      if (!b || !ready()) return
      const [what, name] = b.dataset.fp.split(':')
      if (what === 'fold') {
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
      } else if (what === 'col') {
        const chart = b.closest('.fp-chart')
        chart.querySelectorAll('[data-fp=col]').forEach((c) => c.setAttribute('aria-pressed', c === b))
        chart.querySelector('.fp-read').textContent = b.dataset.read
      }
    })
  }
  return { familyPanel, panelMoved, panelHint, panelRefresh, chipRow, movedChips, moodOf, notebook }
})()
