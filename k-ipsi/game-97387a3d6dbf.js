'use strict';
const packedArt={"kids":"assets/kids-082aefe05788.webp","quiet":"assets/quiet-07b95c5231f0.webp","cheer":"assets/cheer-f74b57cbddc4.webp","phone":"assets/phone-50bf0fc2ce2a.webp","focus":"assets/focus-1e9cb9fc4b7e.webp","family":"assets/family-b70128d0b5ba.webp","years":"assets/years-8bfc6f33e2f8.webp","town":"assets/town-0a3827943158.webp","after":"assets/after-ee488bf07cb9.webp","dream":"assets/dream-5f2d4fba4ae8.webp","season":"assets/season-23465c7aa638.webp"}
;
// 월은 3월부터 세는 학년 내 월 번호. 선택 효과는 게임용 수치다.
const stories = `
초3|3|첫 공연과 대체 근무|토요일에 합창단 첫 공연이래. 맨 뒤에 서도 나 보일까?|맨 앞에서 사진 찍기|신뢰+8 체력-4|근무하고 영상 부탁하기|현금+18 신뢰-2
초3|6|하교는 두 시 십 분|돌봄이 끝난 뒤 퇴근까지 50분. 태권도장 차가 학교 앞에 선다.|태권도 체험|현금-12 기분+7|교대로 반차 내기|체력-7 부부+4
초3|9|학원 가방 속 가정통신문|어제까지였던 방과후 신청서가 구겨져 있다. 아직 빈자리가 한 곳 있다.|아이가 고른 바둑반|현금-7 수리+2|집에서 함께 책 읽기|체력-4 언어+2
초3|12|구구단을 노래로|답이 생각 안 나면 처음부터 노래해야 돼. 시험 때도 불러도 돼?|블록으로 묶음 만들기|수리+3 체력-5|노래를 녹음해 주기|신뢰+5 기분+4
초4|3|이번에도 맨 뒷자리|칠판 글자가 겹쳐 보인다고 한다. 학교에서 받은 검사 안내를 꺼낸다.|주말에 함께 검사|현금-5 신뢰+6|평일 일정을 비워 검사|체력-5 기분+7
초4|6|숫자만 보면 맞는데|문장제에서 ‘더 적다’만 나오면 더한다. 선생님은 식보다 그림을 먼저 보자고 했다.|문제 속 상황 그리기|언어+3 체력-4|같은 식으로 문제 만들기|수리+2 신뢰+2
초4|9|줄넘기 급수표|친구들은 두 줄 넘기를 하는데 나는 한 줄도 자꾸 걸려.|운동장에 같이 남기|체력-6 신뢰+7|친구에게 배우기|표현+2 기분+3
초4|12|겨울방학 점심|학교 급식이 없는 날이 이렇게 많았나. 냉장고에 반찬 통 세 개가 보인다.|도시락 신청|현금-16 체력+7|둘이 주말에 미리 만들기|부부+5 체력-5
초5|3|상위반은 7시 반|레벨 테스트는 통과했다. 그런데 그 반에는 아는 애가 한 명도 없다.|한 달만 체험|현금-20 수리+3 기분-5|짝과 서로 풀이 설명|표현+2 신뢰+3
초5|6|영어책 대여 가방|읽은 책 권수는 늘었는데 줄거리를 묻자 표지만 쳐다본다.|한 권을 역할극으로|표현+3 체력-4|듣고 따라 읽기|영어+2 기분+3
초5|9|반 단톡방의 사진|다른 집 아이가 벌써 중학 교재를 푼다는 사진. 배우자가 휴대폰을 내려놓는다.|이번 주 진도부터 확인|부부+5 신뢰+3|진단 수업만 예약|현금-8 수리+2
초5|12|과학관 마지막 표|방학 특강이랑 별자리 관측일이 겹쳐. 망원경은 진짜로 볼 수 있대.|별 보러 가기|현금-9 탐구+3|특강에서 질문하기|수리+2 표현+1
초6|3|갱신할까요|계약 만기 석 달 전. 이사 후보지에서 아침 8시에 버스를 타 보자는 말이 나온다.|평일 답사|체력-6 부부+6|동네 친구 부모와 상담|표현+1 신뢰+4
초6|6|중학교보다 가까운 친구|전학하면 내 생일에 누가 와? 달력에 생일이 크게 적혀 있다.|약속을 먼저 잡기|신뢰+6 현금-5|영상 모임 준비|표현+2 기분+2
초6|9|오픈 채팅에 뜬 배정표|작년 캡처에 우리 동 아파트만 빠져 있다. 이게 올해도 맞을까?|교육지원청 공고 대조|체력-3 부부+6|학교 상담 예약|체력-4 신뢰+6
초6|12|졸업 문집 한 줄|장래 희망 칸에 작게 ‘아직’이라고 써 놓았다.|그대로 두기|신뢰+6 기분+4|관심 직업을 함께 검색|탐구+2 언어+1
중1|3|교복 위의 체육복|첫 등교. 체육복을 어디서 갈아입는지부터 걱정한다.|함께 정문까지 걷기|체력-4 신뢰+5|버스 타는 친구 연결|기분+5 표현+1
중1|6|자유학기 라디오|우리 학교 이번 학기 활동은 점심 방송. 목소리 출연은 싫단다.|대본 쓰기|언어+3|음향 조작 맡기|탐구+2 기분+3
중1|9|수학 노트 검사|답지로 고쳐 놓은 식에 설명이 한 줄도 없다. 오답 두 개만 다시 보기로 했다.|내가 학생 역할 하기|체력-5 표현+3|오답 원인을 색으로 표시|수리+2 기분+2
중1|12|중등 인강 완강률|강의는 100%인데 예제는 빈칸. 자동 재생이었단다.|다음 문제부터 먼저 풀기|수리+3 기분-2|같이 웃고 진도 초기화|신뢰+6 기분+4
중2|3|첫 시험 시간표|학교 시험 범위와 학원 시험 범위가 다르다. 교과서 귀퉁이에 별표가 있다.|수업 필기부터 정리|언어+2 탐구+1|학원에 보강 문의|현금-6 수리+2
중2|6|모둠 채팅방 47개|발표 전날 한 명이 아프다. 자료를 만든 아이가 발표까지 맡게 됐다.|요약 발표 리허설|표현+3 기분-3|선생님께 역할 조정 문의|신뢰+4 기분+4
중2|9|영어 말하기 마지막 질문|외운 자기소개가 끝나자 선생님이 어제 저녁을 물어보셨대.|식탁에서 즉흥 대화|영어+2 표현+1|짧은 답변 녹음|영어+3 체력-3
중2|12|기말 뒤 채점 확인|서술형 부분점수 표에 단위가 빠졌다. 확인 기간은 내일까지다.|기준 읽고 직접 묻기|표현+3|풀이 노트 고치기|수리+2 기분+2
중3|3|학교 설명회 두 곳|한 곳은 버스로 12분, 다른 곳은 과학 선택과목이 많다.|평일 통학 체험|체력-5 신뢰+5|교육과정표 비교|탐구+2 부부+2
중3|6|친구 따라 지원할까|제일 친한 친구와 다른 학교를 쓰면 같이 못 다니겠지?|각자 희망표 작성|신뢰+5 표현+1|같은 동아리 찾아보기|탐구+2 기분+2
중3|9|담임 상담 15분|아이는 통학 시간을, 부모는 대학 실적을 먼저 물으려 한다.|아이 질문부터|신뢰+6 표현+1|과목 개설 이력 확인|체력-3 탐구+2
중3|12|지망 마감 전날|선발 학교와 추첨 배정 학교가 섞인 메모. 지원 방식부터 나눠야 한다.|학교별 요강 확인|체력-5 부부+5|담임과 희망 순위 점검|표현+2 신뢰+3
고1|3|첫 학력평가|같은 원점수인데 과목마다 위치가 다르다. 학원 상담 전화가 온다.|취약 단원 진단|수리+2 영어+1|아이 해석 먼저 듣기|신뢰+6 기분+3
고1|6|단열재 실험|물 온도가 한 번만 튄다. 친구가 그때 뚜껑을 열었다고 말한다.|변인을 적고 다시 측정|탐구+4 기분-3|한계와 개선점을 발표|표현+3 탐구+1
고1|9|사라진 선택과목|수요 조사 때 있었던 과목이 최종 시간표에 없다.|공동교육과정 알아보기|체력-6 탐구+4|교내 연관 수업 찾아보기|언어+2 기분+3
고1|12|다시 잡힌 수행평가|재시행 공지가 떴다. 대상 반과 평가 시간이 다르다. 하필 과외 날이다.|보강 날짜 바꾸기|체력-5 탐구+3|과외 한 번 쉬기|기분+6 신뢰+3
고2|3|수강 정정 마지막 날|친구가 고른 과목은 석차가 안 나온대. 그런데 난 물리가 좋아.|희망 학과 권장과목 확인|탐구+3|교과 선생님 상담|표현+2 신뢰+3
고2|6|교실 맨 뒤 포스터|학교 축제 실험 부스에 관객이 안 온다. 제목부터 바꾸자고 한다.|질문으로 제목 고치기|언어+2 표현+2|시연 영상 만들기|탐구+3 기분+2
고2|9|통학 버스 막차|거점학교 수업이 끝나면 마지막 마을버스가 떠난다.|교대로 데리러 가기|체력-7 부부+3 탐구+2|온라인 개설 상담|표현+2 체력+3
고2|12|겨울 자습실 지정석|창가 자리만 남았다. 집에서는 고양이가 자꾸 책상에 올라온다.|한 달 등록|현금-22 수리+3|거실 저녁 TV 끄기|부부-3 영어+2 신뢰+3
고3|3|지원표 첫 줄|부모가 적어 둔 대학 이름 옆에 아이는 학과부터 적었다.|각자 세 곳씩 조사|체력-4 신뢰+6|학과 수업 목록 읽기|언어+2 탐구+1
고3|6|6월 모평 뒤|가채점 결과보다 영어 듣기에서 놓친 두 문제가 자꾸 생각난대.|오답 소리 내어 읽기|영어+3|산책하고 내일 보기|기분+8 신뢰+3
고3|8|수시 기준일 전|마지막 학기 활동을 확인하다 출석 기록에 낯선 날짜가 보인다.|사실과 증빙 확인 요청|체력-3 신뢰+4|담임께 절차 문의|표현+2
고3|10|논술과 면접 사이|오전 고사 퇴실 시각과 오후 입실 마감 사이 75분. 지도에는 이동만 70분이다.|하나에 집중|표현+3 기분+2|전날 숙소에서 동선 점검|현금-14 체력-6 표현+4
고3|11|수능 전날의 도시락|새로 산 보온통 뚜껑이 너무 뻑뻑하다. 혼자 열 수 있을까?|평소 먹던 반찬과 익숙한 통|기분+7|직접 여닫고 메뉴 고르기|신뢰+5 기분+3
재수|3|개강 사진|친구들 과잠 사진을 보고 아이가 단체 채팅 알림을 끈다.|오후 산책|기분+8 신뢰+4|이번 달 목표를 작게 나누기|수리+2 영어+1
재수|6|졸업생 모평|학원 신청 안내가 떴다. 작년처럼 교실에 앉아 있으면 되는 줄 알았다.|접수처와 기간 확인|체력-4 수리+3|아이가 직접 문의|표현+2 신뢰+3
재수|8|졸업생 추천 조건|작년 전형 카드에 올해도 지원할 수 있는지 표시가 없다.|대학 요강과 모교에 확인|체력-4 부부+4|다른 전형 비교|언어+2 표현+1
재수|10|작년 오답 봉투|안 열어 본 봉투 안에서 작년 시험지와 편지가 나왔다.|틀린 이유만 다시 쓰기|수리+3|편지를 함께 읽기|신뢰+7 기분+4
재수|11|두 번째 아침|올해는 혼자 정문을 지나고 싶다고 한다.|버스에서 먼저 내리기|신뢰+6 기분+3|멀리서 손만 흔들기|기분+6 체력+3
`
  .trim()
  .split('\n')
  .map((row) => row.split('|'))

;
'use strict'
const grades = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
const skills = ['국어', '수학', '영어', '사회', '과학', '표현'],
  tracks = ['인문사회', '자연공학', '보건의약', '예술체육']
const patterns = [
  [0, 3, 5],
  [1, 4, 2],
  [4, 2, 1],
  [5, 0, 2],
]
const presets = [
  { name: '초급', tag: '여유 있는 출발', salary: [420, 300], bank: 3400, base: 412, area: 2 },
  { name: '중급', tag: '맞벌이의 저녁', salary: [310, 220], bank: 1850, base: 339, area: 0 },
  { name: '상급', tag: '빠듯한 한 달', salary: [265, 105], bank: 720, base: 251, area: 0 },
]
// 보증금, 주거비, 학원 편도, 가상 학교군, 지망 학교
const towns = [
  [
    '솔빛동',
    1000,
    92,
    46,
    '강솔서원',
    ['솔샘고', '하늘담고'],
    '도서관은 코앞. 학원가까지 버스를 두 번 탄다.',
  ],
  ['대한티동', 3850, 184, 10, '강솔서원', ['휘온고', '중담고'], '한 블록 안에 단과와 자습관이 있다.'],
  [
    '목솔동',
    2850,
    149,
    18,
    '강서해솔',
    ['목솔고', '강솔고'],
    '아파트 단지 사이를 걸어가면 내신관과 별관이 있다.',
  ],
  [
    '정원동',
    2350,
    131,
    25,
    '분하',
    ['정원빛고', '분하고'],
    '역 앞 셔틀과 과학실. 부모는 광역버스로 출퇴근한다.',
  ],
  [
    '범솔동',
    1700,
    110,
    19,
    '수림',
    ['범솔고', '달구고'],
    '큰길 건너 학원가. 이사 뒤에는 친구가 그립다.',
  ],
  [
    '물안리',
    580,
    64,
    68,
    '남해솔',
    ['들녘고', '바다샘고'],
    '저렴한 집과 넓은 마당. 막차는 일찍 끊긴다.',
  ],
  [
    '해솔센텀동',
    1850,
    124,
    16,
    '해오름',
    ['양솔고', '해송빛고'],
    '바다와 가까운 학원가. 하교 시간에는 다리 앞이 붐빈다.',
  ],
  [
    '은계동',
    2150,
    132,
    17,
    '동북솔',
    ['대림빛고', '선덕샘고'],
    '은행나무 사거리 주변에 내신관과 자습실이 모여 있다.',
  ],
  [
    '평샘동',
    2380,
    144,
    14,
    '안솔',
    ['평샘고', '범가람고'],
    '버스 정류장 너머 학원길. 휴일이면 도서관 좌석이 부족하다.',
  ],
  [
    '둔솔동',
    1720,
    117,
    16,
    '한밭서원',
    ['둔솔고', '충솔고'],
    '과학 동아리와 학원 셔틀. 설명회 날이면 주차 줄이 길다.',
  ],
  [
    '봉샘동',
    1540,
    115,
    19,
    '빛고을남',
    ['빛나고', '대광솔고'],
    '작은 수학 교습소와 큰 학원이 함께 있는 아파트 단지다.',
  ],
]
const lessons = [
  { name: '교내 질문·EBS', cost: 3, hours: 14, trips: 0, load: 4, gain: 1.02, place: 15 },
  { name: '동네 학원', cost: 33, hours: 26, trips: 12, load: 9, gain: 1.4, place: 3 },
  { name: '방문 과외', cost: 47, hours: 19, trips: 0, load: 7, gain: 1.53, place: 10 },
  { name: '주말 현강', cost: 54, hours: 23, trips: 4, load: 11, gain: 1.82, place: 29 },
  { name: '친구와 스터디', cost: 6, hours: 18, trips: 4, load: 6, gain: 1.16, place: 15 },
  { name: '쉬어 가기', cost: 0, hours: 0, trips: 0, load: -10, gain: 0, place: 6 },
]
const hobbies = [
  ['온전히 쉬기', 0, 0, 0, 6, '이번 달은 빈칸을 남겨 두고 싶어.'],
  ['친구와 약속', 3, 9, 2, 14, '친구랑 떡볶이 먹고 좀 걸어도 돼?'],
  ['작은 실험', 5, 12, 1, 11, '과학관에서 본 걸 직접 해 보고 싶어.'],
  ['운동·산책', 4, 12, 2, 13, '딱 한 시간만 운동장에서 뛰고 올게.'],
  ['글쓰기·독서', 1, 11, 0, 15, '요즘 읽던 책이 자꾸 생각나. 끝까지 볼래.'],
  ['그림·영상', 8, 13, 1, 1, '내가 만든 거, 이번엔 끝까지 해 볼래.'],
  ['약점 복습', 1, 13, 0, 10, '밀린 오답을 혼자 한번 풀어 볼게.'],
  ['가족 나들이', 9, 9, 7, 6, '다 같이 좀 걸을까? 우리 셋이서.'],
]
const seasons = ['봄', '여름', '가을', '겨울']
const limit = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
const round = (v) => Math.round(10 * v) / 10,
  sum = (arr) => arr.reduce((a, b) => a + b, 0),
  mean = (arr) => (arr.length ? sum(arr) / arr.length : 0)
const year = (s) => Math.floor(s.turn / 12),
  month = (s) => ((s.turn + 2) % 12) + 1,
  monthInSchool = (s) => s.turn % 12,
  stamp = (s) => grades[year(s)] + ' ' + month(s) + '월'
const stage = (s) => (year(s) < 2 ? 0 : year(s) < 4 ? 1 : year(s) < 7 ? 2 : 3)
// 가족과 월, 사건의 조합으로 난수를 정한다. 화면을 다시 열어도 결과는 같다.
function randomAt(seed, key) {
  let h = seed | 0
  for (const ch of String(key)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function roll(s, key, t = s.turn) {
  return randomAt(s.seed, t + '/' + key)
}
function pickOne(s, key, pool, t = s.turn) {
  return pool[Math.floor(roll(s, key, t) * pool.length)]
}
const parents = (s) => (s.family.mom ? ['엄마', '아빠'] : ['아빠', '엄마'])
const indexMax = (arr) => arr.indexOf(Math.max(...arr)),
  mainTrack = (s) => indexMax(s.interests)
const chooseSubject = (s) => patterns[mainTrack(s)][0]
const trackText = (s) =>
  ['글과 사회 이야기', '수학과 과학 탐구', '생명과 건강', '몸으로 해 보는 일'][mainTrack(s)]
function note(s, title, body = '', place = 0, keep = false) {
  const entry = { turn: s.turn, title, body, place, stamp: stamp(s) }
  s.log.unshift(entry)
  s.log = s.log.slice(0, 150)
  if (keep) s.album.push(entry)
}
function adjust(s, key, d) {
  if (!Object.hasOwn(s, key) || typeof s[key] !== 'number' || !Number.isFinite(d))
    throw Error('알 수 없는 효과 ' + key)
  s[key] = key === '현금' ? s[key] + d : limit(s[key] + d)
}
function applyEffects(s, e) {
  const alias = { 수리: '수학', 언어: '국어', 탐구: '과학', 기분: '열정' }
  for (const [, tag, qty] of String(e).matchAll(/([가-힣]+)([+-]\d+)/g)) {
    const k = alias[tag] || tag
    if (['시간', '부모시간', '동반시간'].includes(k)) s.extra[k] = Math.max(0, s.extra[k] + Number(qty))
    else if (['인문', '자연', '의약', '예술'].includes(k))
      s.interests[['인문', '자연', '의약', '예술'].indexOf(k)] += Number(qty)
    else adjust(s, k, Number(qty))
  }
}
function makeFamily(options, seed) {
  const cfg = { girl: 1, mom: 0, diff: 1, random: false, ...options }
  if (cfg.random) {
    cfg.diff = Math.floor(randomAt(seed, 'home') * 3)
    cfg.girl = +(randomAt(seed, 'child') > 0.5)
    cfg.mom = +(randomAt(seed, 'parent') > 0.5)
  }
  const level = presets[cfg.diff],
    r = (k) => randomAt(seed, 'born/' + k)
  const disposition = {
    social: r('e') > 0.5,
    detail: r('s') > 0.5,
    reason: r('t') > 0.5,
    order: r('j') > 0.5,
    sensitive: r('sensitive') > 0.56,
    competitive: r('match') > 0.5,
    resilient: r('rest') > 0.48,
  }
  const area = cfg.random ? [0, 2, 3, 4, 5, 6, 7, 8, 9, 10][Math.floor(r('town') * 10)] : level.area
  const s = {
    version: 2,
    family: cfg,
    seed,
    name: cfg.girl ? '서윤' : '지호',
    temper: disposition,
    aptitude: limit(1 + (r(1) - r(2)) * 0.062 + (1 - cfg.diff) * 0.009, 0.94, 1.06),
    affinity: Math.floor(r(3) * 6),
    interests: Array.from({ length: 4 }, (_, i) => Math.floor(r('want' + i) * 7)),
    salary: [...level.salary],
    living: level.base,
    area,
    현금: level.bank,
    보증금: towns[area][1],
    debt: 0,
    체력: 82,
    배우자: 79,
    부부: 72,
    스트레스: 19,
    열정: 65,
    신뢰: 70,
    피로: 17,
    집중: 52,
    자율: 42,
    친구: 46,
    행운: 12,
    예민: 16,
    성실: 48,
    다른신뢰: 68,
    turn: 0,
    queue: [],
    flags: {},
    seen: {},
    due: [],
    album: [],
    log: [],
    history: [],
    record: [],
    cards: [],
    notices: [],
    keepsakes: [],
    residences: [],
    recommendations: [],
    schoolArea: null,
    school: '',
    commute: area === 5 ? 28 : 12,
    subjects: [],
    joints: [],
    crossTerms: [],
    registered: null,
    academic: [],
    grades: [],
    marks: [],
    mock: [],
    sat: null,
    offers: [],
    picks: [],
    regular: [],
    pending: [],
    portfolio: 0,
    review: 0,
    credits: 0,
    attendance: 0,
    examPractice: 0,
    aid: 0,
    plan: { lesson: 0, subject: 1, hobby: 0, drive: 0, intent: 0, pace: 1 },
    lastPlan: null,
    repeatFee: 0,
    repeatMode: 0,
    holiday: null,
    holidayHistory: [],
    pledges: 0,
    broken: 0,
    life: '',
    admission: '',
    choice: null,
    achievements: [],
    end: null,
    spouse: { policy: ['study', 'care', 'work', 'talk'][Math.floor(r('spouse') * 4)], streak: 0 },
    lastEvent: -10,
    admitPath: null,
    costs: { 학비: 0, 이동: 0, 여가: 0, 추가소득: 0 },
    stage: 0,
  }
  skills.forEach((k, i) => (s[k] = 19 + Math.floor(r('skill' + i) * 10) + (i === s.affinity ? 2 : 0)))
  s.interests[s.affinity === 5 ? 3 : s.affinity === 4 ? 2 : s.affinity === 1 ? 1 : 0] += 3
  s.plan.subject = chooseSubject(s)
  return s
}
function vibe(s) {
  const t = s.temper
  return (t.social ? 'E' : 'I') + (t.detail ? 'S' : 'N') + (t.reason ? 'T' : 'F') + (t.order ? 'J' : 'P')
}
const familyName = (s) => (s.family.girl ? '딸' : '아들')
function partnerMonth(s) {
  const policy = s.spouse.policy,
    need = s.배우자 < 34 || s.spouse.streak >= 3
  const mode = need
    ? 'off'
    : s.부부 < 46
      ? 'talk'
      : s.현금 < 230
        ? 'work'
        : s.피로 > 68
          ? 'care'
          : pickOne(s, 'partner', [policy, policy, 'study', 'talk', 'care', 'work'])
  return {
    off: {
      label: '개인 약속',
      hours: 0,
      energy: 17,
      money: 0,
      line: '이번 달은 나도 하루쯤 내 시간을 갖고 싶어.',
    },
    work: {
      label: '추가 근무',
      hours: 10,
      energy: -7,
      money: 23,
      line: '추가 근무를 잡았어. 평일에 데리러 가긴 어려워.',
    },
    study: {
      label: '진학 정보 찾기',
      hours: 17,
      energy: -2,
      money: 0,
      line: '학교에서 안내가 왔어. 내가 먼저 알아볼게.',
    },
    care: {
      label: '저녁·돌봄',
      hours: 26,
      energy: 1,
      money: 0,
      line: '오늘은 내가 저녁 챙길게. 너무 늦게만 잡지 말자.',
    },
    talk: {
      label: '아이와 대화',
      hours: 20,
      energy: 3,
      money: 0,
      line: '요즘 무슨 생각인지 궁금해. 같이 산책할까?',
    },
  }[mode]
}
function wants(s) {
  const t = s.temper,
    main = mainTrack(s)
  if (s.피로 >= 67 || s.스트레스 > 71) return 0
  if (s.flags.dateUntil >= s.turn && s.turn % 2 === 0) return 1
  if (s.친구 < 29) return 1
  const love = [4, 2, 2, 5][main]
  return pickOne(s, 'request', [
    love,
    love,
    t.social ? 1 : 4,
    t.order ? 6 : 3,
    t.sensitive ? 0 : 7,
    7,
    3,
    6,
  ])
}
function clearMonth(s) {
  recordLocation(s)
  s.openingCash = s.현금
  s.extra = { 시간: 0, 부모시간: 0, 동반시간: 0 }
  s.personalHours =
    (s.family.diff === 0 ? 38 : s.family.diff === 2 ? 32 : 34) + Math.floor((s.체력 - 50) / 8)
  s.actions = []
  s.partner = partnerMonth(s)
  s.partner.busy = Math.floor(roll(s, 'busy') * 4)
  s.wish = wants(s)
  s.notes = []
  s.receipt = null
  s.activity = null
  s.plan.intent = 0
  careHours(s)
  if (!s.partner.hours && s.plan.drive === 1) s.plan.drive = 0
  if (!availableClasses(s).includes(s.plan.lesson)) s.plan.lesson = 0
  if (s.flags.follow === s.turn && s.plan.lesson !== 5) s.extra.시간 += 3
  if (s.flags.device === s.turn) {
    s.extra.시간 += 2
    s.notes.push('실시간 공동교육과정 기기 점검에 2시간을 썼습니다.')
  }
  if (s.holiday && s.holiday.turn < s.turn) s.holiday = null
  if (s.pledge && s.pledge.turn === s.turn) {
    s.wish = s.pledge.kind
    s.plan.intent = 1
  }
  if (s.flags.careUntil >= s.turn) adjust(s, '피로', -4)
  if (s.flags.partnerJob === s.turn) {
    s.salary[1] += 18
    s.notes.push('배우자의 급여가 매달 18만 원 올랐다.')
  }
}
const vacationTypes = [
  {
    title: '동네에서 느긋하게',
    cost: 0,
    time: 0,
    parent: 3,
    place: 16,
    effect: '피로-15 스트레스-8 자율+3',
    line: '혼자서 점심도 차려 봤어. 계란은 조금 탔지만.',
  },
  {
    title: '공공 영어 체험',
    cost: 9,
    time: 20,
    parent: 4,
    place: 2,
    effect: '영어+1 표현+1 친구+3',
    line: '아는 말로 설명하려고 손짓까지 다 썼어.',
  },
  {
    title: '방학 집중반',
    cost: 58,
    time: 34,
    parent: 9,
    place: 3,
    effect: '피로+8 집중+5',
    line: '끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.',
  },
  {
    title: '2주 해외 어학연수',
    cost: 325,
    time: 48,
    parent: 12,
    place: 9,
    effect: '영어+2 자율+4 표현+2 피로+7',
    line: '길 묻는 건 됐는데, 밤에는 집 냄새가 생각났어.',
  },
  {
    title: '가족 기차 여행',
    cost: 38,
    time: 14,
    parent: 13,
    place: 6,
    effect: '부부+6 신뢰+5 피로-9 스트레스-7',
    line: '창가 자리 양보해 준 거, 고마워.',
  },
  {
    title: '도서관·운동장',
    cost: 3,
    time: 16,
    parent: 2,
    place: 15,
    effect: '국어+1 피로-6 자율+4',
    line: '혼자 이 두꺼운 책을 다 읽었어.',
  },
]
function budget(s, p = s.plan) {
  const y = year(s),
    m = month(s),
    b = s.partner,
    town = towns[s.area],
    actionTime = sum(s.actions.map((a) => a.hours))
  const camp = s.holiday?.turn === s.turn ? vacationTypes[s.holiday.kind] : null
  const boarding = s.repeatMode === 3 && monthInSchool(s) < 10
  const lesson = lessons[p.lesson],
    trips = boarding ? 0 : lesson.trips
  const way = p.lesson === 1 ? Math.min(22, town[3]) : p.lesson === 4 ? 12 : town[3]
  const transport = ridesFor(s, p, trips, way),
    driver = transport.driver
  const travel = trips ? Math.ceil((way * 2 * trips) / 60) + transport.wait : 0
  const school =
    y === 10 || camp || [8, 1, 2].includes(m)
      ? 0
      : Math.round((s.commute * 2 * 19) / 60) +
        (s.crossTerms.some((t) => s.turn >= t && s.turn < t + 5) ? 4 : 0)
  const rides = transport.fare
  const hobby = hobbies[p.hobby]
  const spent = actionTime + s.extra.부모시간 + hobby[3] + transport.mine + (camp?.parent || 0)
  const shared = s.extra.동반시간 + transport.other
  const personalHours = s.personalHours
  const volunteer = s.actions.find((a) => a.key === 'overtime')
  const pace = p.lesson === 5 ? 0 : p.pace === 0 ? 0.73 : p.pace === 2 ? 1.36 : 1
  const capacity = (y < 4 ? 66 : y < 7 ? 74 : 82) + ([8, 1].includes(m) ? 38 : 0)
  const childHours =
    school +
    travel +
    Math.round(lesson.hours * pace) +
    hobby[2] +
    s.extra.시간 +
    (camp?.time || 0) +
    (boarding ? 18 : 0)
  const margin = capacity - childHours
  const paid = s.flags.noTuition === s.turn || boarding ? 0 : lesson.cost
  const repeat = y === 10 && monthInSchool(s) < 10 ? s.repeatFee : 0
  const fixed = s.living + (y < 4 ? 0 : y < 7 ? 13 : 27) + (s.flags.career ? 8 : 0)
  const work = s.salary[0] + s.salary[1] + b.money
  const housing = town[2] + (s.flags.bump >= s.turn ? 3 : 0),
    repay = Math.min(20, s.debt),
    interest = Math.ceil(s.debt * 0.004)
  const net = work - fixed - housing - paid - repeat - rides - hobby[1] - repay - interest
  const strain = Math.max(0, spent - personalHours)
  const examSeason = y >= 4 && [4, 6, 7, 10, 11, 12].includes(m)
  const baseline = 20 + Math.min(10, y) + (examSeason ? 5 : 0) + (s.temper.sensitive ? 5 : 0)
  const load = lesson.load * pace + travel * 0.36 + school * 0.14 + Math.max(0, 12 - margin) * 0.6
  const fatigue = Math.round(
    (baseline - s.피로) * 0.16 +
      load -
      (s.temper.resilient ? 7 : 6) -
      (p.hobby === 0 ? 4 : p.hobby === 3 ? 2 : 0) +
      (boarding ? 4 : 0),
  )
  const energy = Math.round(
    (76 - s.체력) * 0.12 +
      5 -
      spent * 0.52 -
      (volunteer ? [5, 2, 8][volunteer.job ?? 0] : 0) +
      (p.hobby === 7 ? 3 : 0),
  )
  const partnerEnergy = Math.round((75 - s.배우자) * 0.12 + 3 + b.energy - shared * 0.68)
  const blocked =
    shared > b.hours && shared > s.extra.동반시간
      ? 'partner'
      : strain > 0 && spent > actionTime + s.extra.부모시간 + (camp?.parent || 0)
        ? 'parent'
        : margin < 0
          ? 'child'
          : s.현금 + net < 0 && (![0, 5].includes(p.lesson) || hobby[1])
            ? 'money'
            : ''
  return {
    transport,
    work,
    fixed,
    housing,
    net,
    interest,
    repay,
    repeat,
    paid,
    rides,
    travel,
    driver,
    school,
    way,
    childHours,
    margin,
    spent,
    personalHours,
    shared,
    capacity,
    fatigue,
    energy,
    partnerEnergy,
    lesson,
    hobby,
    pace,
    boarding,
    blocked,
  }
}

;
// 부모가 직접 쓰는 행동 3칸. 효과는 한 번만 반영하고 월말에 시간과 피로를 합산한다.
const actions = [
  ['success', '잘된 집 소식', 2, '다른 집 소식에 어떤 말을 붙일지 정한다.'],
  ['caution', '아쉬운 사례', 2, '남의 실수를 꺼내기 전에 어떻게 말할지 고른다.'],
  ['meet', '학부모 모임', 5, '교통과 식사 2만 원. 설명회와 빈자리 소식이 들어온다.'],
  ['overtime', '저녁 부업', 6, '시간에 맞춰 재택·야간·주말 중 선택 · +15~53만'],
  ['listen', '말 끊지 않기', 4, '일단 듣는다. 아이가 대화를 먼저 끝낼 수 있다.'],
  ['swap', '배우자와 교대', 5, '이번 주 집안일을 더 맡아 배우자에게 시간을 준다.'],
  ['rest', '일찍 잠들기', 2, '저녁 약속 하나를 비워 기력을 되찾는다.'],
  ['verify', '공고 확인', 3, '단톡방 정보와 요강을 대조한다.'],
  ['study', '함께 문제 보기', 5, '풀이는 아이가 하고 나는 질문을 하나만 한다.'],
  ['advice', '학교 상담', 6, '관심 과목과 수업 중 어떤 모습인지 듣는다.'],
  ['luck', '응원하러 가기', 4, '수능 직전 한 번, 가족이 마음을 가다듬는다.'],
].map(([key, label, hours, desc]) => ({ key, label, hours, desc }))
function actionReason(s, a) {
  if (!a) return '해당 행동이 없어요.'
  if (s.actions.length >= 3) return '이번 달 세 칸을 다 썼어요.'
  if (s.actions.some((t) => t.key === a.key)) return '이번 달에 이미 했어요.'
  if (a.key === 'luck' && !(year(s) >= 9 && month(s) === 10)) return '고3·재수 10월에 열립니다.'
  if (a.key === 'overtime' && s.체력 < 23) return '체력이 23 이상이어야 해요.'
  const b = budget(s)
  if (
    sum(s.actions.map((c) => c.hours)) +
      a.hours +
      s.extra.부모시간 +
      (s.holiday?.turn === s.turn ? vacationTypes[s.holiday.kind].parent : 0) >
    b.personalHours
  )
    return '이미 정해진 일정으로 시간이 부족해요.'
  if (a.key === 'meet' && !availableTips(s, s.turn + 1).length)
    return '다음 달에 맞는 새 소식이 없어요. 모임 비용과 행동은 쓰지 않아요.'
  if (a.key === 'meet' && s.현금 < 2) return '식사비가 부족해요.'
  return ''
}
function parentAction(s, a) {
  if (a?.key === 'overtime' && a.job == null) a = gigOptions(s)[0]
  if (actionReason(s, a)) return false
  const t = s.temper,
    first = !s.actions.some((c) => ['success', 'caution'].includes(c.key))
  const recently = s.flags['last_' + a.key] >= s.turn - 1,
    tooMuch = !first || recently || s.스트레스 > 65
  s.actions.push(a)
  s.flags['last_' + a.key] = s.turn
  let message = '',
    fx = '',
    location = 0
  switch (a.key) {
    case 'success':
    case 'caution': {
      const news = tellNeighbor(s, a, tooMuch)
      s.flags.comparisons = (s.flags.comparisons || 0) + 1
      s.flags.lastComparison = s.turn
      message = news.message
      fx = news.fx
      break
    }
    case 'meet':
      location = 30
      fx = '현금-2 예민+4'
      s.flags.info = s.turn + 1
      message =
        [
          '“저번에 그 설명회, 신청 순서가 따로 있대요.”',
          '“같은 학교여도 반에 따라 날짜가 다르더라고요.”',
          '“그 사진 원본도 좀 보내주실래요? 연도가 안 보여서요.”',
          '“대기 명단은 또 따로 받아요? 그건 몰랐어요.”',
        ][s.turn % 4] + ' 다음 달에 배우자가 소식 하나를 가져오기로 했다.'
      break
    case 'overtime': {
      const gig = gigs[a.job ?? 0]
      location = gig.place
      fx = '현금+' + gig.pay + ' 예민+' + gig.irritation
      s.costs.추가소득 += gig.pay
      if (a.job === 1 && s.신뢰 < 55) fx += ' 신뢰-1'
      if (a.job === 2 && s.partner.money) fx += ' 부부-2'
      message =
        gig.line +
        ' ' +
        (s.partner.money
          ? '“둘 다 일을 잡았네. 저녁은 미리 정하자.”'
          : '“일 끝나면 말해. 나도 내일 아침 일찍 일어나야 해.”')
      break
    }
    case 'listen':
      location = 6
      fx = '신뢰+5 스트레스-5 예민-2'
      if (recently && s.스트레스 < 48 && !t.social) {
        fx = '신뢰+1 피로-2'
        message = '“오늘은 더 할 얘기 없어. 그냥 옆에 앉아 있어도 돼?”'
        break
      }
      message = t.reason
        ? '“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”'
        : '“해결해 달란 건 아니었어. 편들어 줘서 고마워.”'
      break
    case 'swap':
      fx = '배우자+8 부부+6 예민-3'
      s.partner.hours += 5
      message = '“오늘은 내가 운동 다녀올게. 다음번엔 당신이 다녀와.”'
      break
    case 'rest':
      location = 1
      fx = '체력+14 예민-9'
      message = '휴대폰을 식탁에 두고 먼저 누웠다. 내일 할 일은 종이에 적었다.'
      break
    case 'verify':
      fx = '예민-3 자율+2'
      s.flags.checked = s.turn + 2
      message =
        year(s) < 7
          ? '작년 블로그에 적힌 접수일과 올해 가정통신문이 다르다. 가족 달력을 고쳤다.'
          : '모집단위마다 최저 반영 방식이 다르다. 추천과 지원 자격은 따로 표시했다.'
      break
    case 'study':
      location = 10
      if (t.detail) {
        message = '“풀이를 한 줄씩 보니까 내가 어디서 틀렸는지 보이네.”'
        fx = '집중+4 자율+2 피로+2'
      } else {
        message = '“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.'
        fx = '표현+1 열정+3'
      }
      s.review++
      break
    case 'advice':
      location = 5
      fx = '자율+2 신뢰+1'
      message = t.social
        ? '“친구가 막힐 때 잘 풀어 줘요. 대신 자기 답안 마지막 줄을 놓치네요.”'
        : '“손들기는 어려워해도 수업 끝에 남아서 정확히 짚어 물어요.”'
      s.flags.advice = (s.flags.advice || 0) + 1
      break
    case 'luck':
      return { title: '수능 전날을 위한 응원', location: 18, task: 'prayer' }
  }
  applyEffects(s, fx)
  note(s, a.label, message, location)
  return { title: a.label, message, fx, location }
}
function deadline(t) {
  return Math.floor(t / 12) * 12 + 11
}
function availableClasses(s) {
  if (s.repeatMode === 3 && monthInSchool(s) < 10) return [0, 4, 5]
  return [0, 1, 2, ...(s.flags.classUntil >= s.turn ? [3] : []), 4, 5]
}
function labelReason(reason) {
  return (
    {
      partner: '배우자의 시간을 넘겼어요. 픽업을 바꿔 주세요.',
      child: '아이 시간이 부족해요. 가벼운 수업이나 휴식을 골라 주세요.',
      parent: '내 시간이 부족해요. 이동이나 가족 약속을 조정해 주세요.',
      money: '예산이 부족해요. 수업을 줄이거나 부업으로 보태 주세요.',
    }[reason] || ''
  )
}
function safePlan(s) {
  const p = s.plan
  if (!availableClasses(s).includes(p.lesson)) p.lesson = 0
  if (budget(s).blocked) {
    p.drive = 2
    if (budget(s).blocked) {
      p.pace = 0
      p.hobby = 0
      p.intent = 0
    }
    if (budget(s).blocked) p.lesson = 0
    if (budget(s).blocked) p.lesson = 5
  }
  return !budget(s).blocked
}
function learningStyle(s, p) {
  const t = s.temper
  const tell = (...lines) => lines[(s.turn + stage(s) + p.subject) % lines.length]
  let group = [1, 3, 4].includes(p.lesson),
    rest = p.lesson === 5,
    fit = 1,
    drain = 0,
    story = ''
  if (rest)
    return {
      fit: 0,
      drain: -3,
      story: tell(
        '가방을 안 열고 쉬었다. 모처럼 저녁이 길었다.',
        '알람을 끄고 다시 눈을 감았다. 일어났을 땐 해가 한 뼘 더 올라와 있었다.',
        '늦은 저녁 대신 일찍 밥을 먹었다. 씻고 나서도 시간이 남는 게 신기하단다.',
      ),
    }
  if (group && t.social) {
    fit += 0.12
    drain -= 1
    story = tell(
      '친구에게 설명하며 신이 났다. 마지막 확인은 잊었다.',
      '틀린 걸 서로 설명하다가 둘이 동시에 답을 찾았다. 나머지 한 쪽은 못 봤다.',
      '의자를 돌려 놓고 친구와 머리를 맞댔다. 수업 끝날 때까지 질문이 이어졌다.',
      '친구가 툭 던진 한마디에 막혔던 게 풀렸다. 공책에 그 말까지 적어 왔다.',
    )
  }
  if (group && !t.social) {
    fit += t.detail ? 0.01 : -0.05
    drain += 3
    story = tell(
      '필기는 꼼꼼했다. 모르는 건 끝나고 따로 물었다.',
      '다른 아이들이 동시에 말하면 한 발 물러났다. 집에서 다시 쓴 정리는 깔끔했다.',
      '먼저 손을 들지는 않았다. 쉬는 동안 옆자리 친구에게 빼곡한 공책을 보여 줬다.',
      '답은 종이에 써 뒀는데, 말을 꺼내기 전에 다음 문제로 넘어갔단다.',
    )
  }
  if (!group && !t.social) {
    fit += 0.1
    story = tell(
      '옆자리 소리가 없으니 한 문제를 끝까지 붙들었다.',
      '답을 바로 알려 주지 않았더니 조용히 페이지를 몇 번이나 넘나들었다.',
      '잠깐 눈을 감더니 다시 연필을 들었다. 정리하다 생긴 질문은 따로 표시해 뒀다.',
      '대답하기까지 한참 걸렸다. 막상 시작하니 왜 그렇게 생각했는지 끝까지 설명했다.',
    )
  }
  if (!group && t.social) {
    fit -= 0.07
    story = tell(
      '누가 옆에서 같이 풀어 주면 좋겠다고 했다.',
      '혼자 책을 보는 것보다 읽고 난 뒤 얘기하는 시간이 더 길었다.',
      '“여기까지는 알겠거든? 내가 설명해도 돼?” 식탁에 앉자마자 책부터 폈다.',
      '창문 너머 웃음소리에 연필을 놨다. 친구한테 전화로 설명한 뒤에야 생각이 정리됐단다.',
    )
  }
  if (t.order && s.lastPlan?.subject === p.subject) {
    fit += 0.09
    story = tell(
      '지난달과 같은 시간. 정해 둔 장수보다 두 장 더 풀었다.',
      '다음 진도에 작은 표시를 했다. 책을 펴면 바로 시작할 수 있어서 좋다고 했다.',
      '“오늘은 여기까지만 해도 돼.” 달력에 비워 둔 칸이 하나씩 채워졌다.',
      '지난달 남은 한 줄을 먼저 지웠다. 빈칸 없이 이어지는 계획표가 마음에 든단다.',
      '조금 지루해질 만도 한데 오히려 속도가 붙었다. 순서를 아니까 마음이 놓인단다.',
    )
  }
  if (!t.order && s.lastPlan?.subject !== p.subject) {
    fit += 0.09
    story = tell(
      '새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.',
      '새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.',
      '이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.',
      '“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.',
    )
  }
  if (!t.order && p.pace === 2) {
    fit -= 0.06
    drain += 2
    story = tell(
      '하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.',
      '마지막 한 장을 남기고 책상 정리에 손이 갔다. 한꺼번에 너무 많이 펼쳤단다.',
      '정해진 분량을 끝내자마자 자리에서 일어났다. 아까 궁금해하던 건 잊어버렸단다.',
    )
  }
  if (t.sensitive && p.pace === 2) drain += 3
  if (t.detail && p.subject === 1) fit += 0.03
  if (s.피로 >= 64 || s.스트레스 >= 70)
    story = tell(
      '세 번 읽고도 같은 줄이다. “나 오늘은 여기까지만 할래.”',
      '눈을 비비는 동안 연필이 바닥에 굴러떨어졌다. 고개를 숙인 채 가만히 있었다.',
      '가방을 멘 채로 소파에 주저앉았다. 내일 들고 갈 책은 나중에 챙기겠다고 했다.',
    )
  return { fit, drain, story }
}
function planPreview(s, p = s.plan) {
  let b = budget(s, p),
    t = s.temper,
    style = learningStyle(s, p),
    honor = p.hobby === s.wish,
    defer = p.intent === 2 && !honor
  let missed = s.pledge?.turn === s.turn && !honor
  const fatigue = b.fatigue + style.drain
  const pressure =
    20 +
    year(s) * 2 +
    (year(s) >= 9 && [8, 9, 10, 11].includes(month(s)) ? 19 : 0) +
    (t.sensitive ? 6 : 0)
  const tension = Math.round(
    (pressure - s.스트레스) * 0.16 +
      (s.부부 >= 78 ? -1 : s.부부 < 40 ? 2 : 0) +
      (s.피로 + fatigue >= 64 ? 4 : s.피로 + fatigue < 20 ? -1 : 0) +
      (s.예민 > 63 ? 3 : 0) +
      (p.pace === 2 && p.lesson !== 5 ? 3 : 0) +
      (honor ? -3 : defer ? 0 : 1) +
      (missed ? 6 : 0),
  )
  const spirit = Math.round(
    (59 - s.열정) * 0.065 +
      (honor ? 3 : defer ? 0 : -1) +
      (p.subject === s.affinity && p.lesson !== 5 ? 1 : 0) +
      (style.fit > 1.08 ? 1 : 0) -
      (s.스트레스 > 60 ? 3 : 0) -
      (missed ? 7 : 0),
  )
  return { ...b, style, honor, defer, missed, fatigue, tension, spirit }
}
function estimateTired(s, b, p = s.plan) {
  const after = limit(s.피로 + b.fatigue)
  return limit(after - (p.hobby === 3 ? 3 : 0)) - s.피로
}
// 월초 통장부터 실제 결산까지. 부업·사건·이사비는 이미 반영된 현금이고
// 두 급여와 월 고정비만 월말에 정산한다. 지난달의 수입을 다시 더하지 않는다.
function monthlyCash(s, b = budget(s)) {
  const gig = s.actions.find((a) => a.key === 'overtime')
  const paid = gig ? gigs[gig.job ?? 0].pay : 0
  const start = s.openingCash ?? s.현금 - paid
  const other = s.현금 - start - paid
  const housing = b.housing + b.repay + b.interest
  const tuition = b.paid + b.repeat
  const rides = b.rides + b.hobby[1]
  const change = s.현금 - start + b.net
  return { start, paid, other, housing, tuition, rides, change, end: s.현금 + b.net }
}
function settlePlan(s) {
  const p = s.plan,
    b = planPreview(s),
    y = year(s),
    k = skills[p.subject],
    t = s.temper
  if (b.blocked) return null
  const before = s[k],
    care = s.partner.label === '아이와 대화'
  const flow = monthlyCash(s, b)
  adjust(s, '현금', b.net)
  s.debt -= b.repay
  s.costs.학비 += b.paid + b.repeat
  s.costs.이동 += b.rides
  s.costs.여가 += b.hobby[1]
  adjust(s, '체력', b.energy)
  adjust(s, '배우자', b.partnerEnergy)
  s.spouse.streak = b.shared > 10 ? s.spouse.streak + 1 : 0
  adjust(
    s,
    '예민',
    Math.round(
      (18 - s.예민) * 0.14 + (s.체력 < 32 ? 6 : -2) + (s.배우자 < 32 ? 4 : 0) + (s.현금 < 80 ? 3 : 0),
    ),
  )
  adjust(s, '피로', b.fatigue)
  adjust(s, '스트레스', b.tension - (care ? 2 : 0))
  adjust(s, '열정', b.spirit)
  adjust(
    s,
    '신뢰',
    (53 - s.신뢰) * 0.047 +
      (b.honor ? 1.5 : b.missed ? -6 : care ? 0.1 : year(s) >= 4 ? -0.7 : -0.2) -
      (s.체력 < 30 && s.예민 > 60 ? 1 : 0),
  )
  adjust(
    s,
    '부부',
    (58 - s.부부) * 0.048 +
      (s.예민 > 56 || s.배우자 < 25 ? -3 : b.shared > 12 ? -2 : b.honor && b.shared <= 10 ? 0.55 : 0),
  )
  if (b.transport.split && s.체력 >= 40 && s.배우자 >= 40) adjust(s, '부부', 1.7)
  if (b.missed) s.broken++
  const routine =
    (s.lastPlan?.subject === p.subject ||
      s.history.at(-3)?.subject === p.subject ||
      s.history.at(-5)?.subject === p.subject) &&
    p.lesson !== 5 &&
    p.pace === 1
  const diligent = (routine || p.hobby === 6 || p.hobby === 5) && s.피로 < 66
  adjust(
    s,
    '성실',
    ((t.order ? 52 : 48) - s.성실) * 0.032 +
      (diligent ? 0.65 : 0) +
      (p.pace === 2 && s.피로 > 58 ? -1 : 0) +
      (s.열정 < 24 ? -1 : 0),
  )
  adjust(
    s,
    '다른신뢰',
    (57 - s.다른신뢰) * 0.028 +
      (care || s.partner.label === '저녁·돌봄' ? 1 : s.배우자 < 25 ? -2 : s.partner.money ? -0.65 : 0),
  )
  if (s.부부 >= 78 && s.스트레스 < 40) adjust(s, '집중', 0.4)
  adjust(s, '집중', (54 - s.집중) * 0.04 - (s.스트레스 > 58 ? 0.8 : 0))
  adjust(s, '자율', (52 - s.자율) * 0.04)
  if (s.부부 < 42 && s.예민 > 45) adjust(s, '신뢰', -1)
  if (b.honor) s.pledges++
  checkMagnet(s, b)
  if (b.defer && !b.missed) s.pledge = { kind: s.wish, turn: s.turn + 1 }
  else s.pledge = null
  const practice = [0, 5, 4, 5, 0, 5, 1, 3][p.hobby]
  if (p.hobby) {
    adjust(s, skills[practice], 0.31)
    if (p.hobby === 1) adjust(s, '친구', 4)
    if (p.hobby === 3) adjust(s, '피로', -3)
    if (p.hobby === 7) adjust(s, '부부', 3)
    if (p.hobby === 6) s.review++
  }
  const focus = limit(
    0.46 +
      s.성실 * 0.002 +
      s.열정 * 0.004 +
      s.집중 * 0.002 +
      Math.min(s.자율, 75) * 0.002 -
      Math.max(0, s.피로 - 35) * 0.006 -
      Math.max(0, s.스트레스 - 42) * 0.005,
    0.28,
    1.18,
  )
  // 아이가 내린 작은 결정은 학습량 일부만 바꾼다.
  const initiative =
    roll(s, 'initiative') < 0.04 + Math.max(0, 38 - s.신뢰) * 0.004 + (s.스트레스 > 78 ? 0.13 : 0)
  if (initiative && p.lesson !== 5) {
    if (s.피로 > 55) {
      adjust(s, '피로', -6)
      b.style.story = '계획보다 한 시간 일찍 책을 덮었다. “내일 다시 할게.”'
    } else {
      adjust(s, skills[s.affinity], 0.38)
      b.style.story = '진도표를 접고 좋아하는 ' + skills[s.affinity] + ' 문제부터 풀었다.'
    }
  }
  const growth =
    0.82 *
    (initiative ? 0.72 : 1) *
    b.lesson.gain *
    b.pace *
    b.style.fit *
    focus *
    (s[k] < 65 ? s.aptitude : 1) *
    (p.subject === s.affinity ? 1.14 : 1) *
    (s.flags.missed === s.turn && s.flags.missedLesson === p.lesson ? 0.72 : 1)
  const independent = y === 10 && monthInSchool(s) < 10 ? [0, 0.035, 0.057, 0.07][s.repeatMode] : 0
  skills.forEach((sub, i) => {
    const base = y === 10 ? 0.075 : 0.128
    adjust(
      s,
      sub,
      (base + independent + (i === p.subject ? growth : 0)) *
        (s[sub] > 90 ? 0.38 : s[sub] > 75 ? 0.74 : 1),
    )
  })
  if (p.lesson === 0 && p.pace === 1) adjust(s, '자율', 0.55)
  if (p.lesson === 4) adjust(s, '친구', 2)
  if (b.margin < 5) adjust(s, '집중', -2)
  if (p.hobby === 0 && b.margin > 20) adjust(s, '집중', 0.5)
  if (y >= 7 && p.hobby === 6) s.examPractice += 0.25
  if (y >= 7 && p.hobby === 2) s.portfolio += 0.12
  if (p.lesson !== 5)
    s.interests[p.subject === 1 ? 1 : p.subject === 4 ? 2 : p.subject === 5 ? 3 : 0] += 0.28
  s.history.push({
    turn: s.turn,
    lesson: p.lesson,
    hobby: p.hobby,
    subject: p.subject,
    net: b.net,
    cash: flow.end,
    change: flow.change,
    tuition: flow.tuition,
    hours: b.childHours,
    travel: b.school + b.travel,
    driver: b.travel ? p.drive : -1,
    withMe: b.transport.ridesWithMe,
    actions: s.actions.map((a) => a.key),
    agreed: s.flags.acceptedOffer === s.turn,
  })
  const title = b.lesson.name + ' · ' + k + ' +' + round(s[k] - before)
  let message = b.style.story
  if (b.missed) message = '“미루자고 한 게 두 번째잖아.” ' + message
  else if (b.honor && s.lastPlan?.intent === 2) message = '“진짜 기억했네.” ' + message
  if (b.transport.ridesWithMe && s.신뢰 > 66 && roll(s, 'backseat') < 0.45) {
    message = '돌아오는 차에서 말문이 열렸다. ' + message
    adjust(s, '신뢰', 2)
  }
  // 취미 뒤의 회복, 귀가 중 대화까지 마친 월말 상태를 남긴다.
  s.record.push({
    turn: s.turn,
    trust: s.신뢰,
    other: s.다른신뢰,
    stress: s.스트레스,
    diligence: s.성실,
    drive: s.열정,
    bond: s.부부,
    tired: s.피로,
  })
  note(s, title, message, b.lesson.place, b.missed || [11, 47, 83, 107].includes(s.turn))
  s.lastPlan = { ...p }
  s.plan.intent = 0
  return {
    title,
    message,
    location: b.lesson.place,
    net: b.net,
    travel: b.travel + b.school,
    delta: round(s[k] - before),
    honor: b.honor,
  }
}
function relocation(s, index, loan = false) {
  const from = towns[s.area],
    to = towns[index],
    cost = nearby(s.area, index) ? 180 : 260
  const balance = s.현금 + s.보증금 - to[1] - cost
  const room = Math.min(2400 - s.debt, Math.floor(to[1] * 0.65) - s.debt)
  const draw = loan ? Math.max(0, Math.min(room, 200 - balance)) : 0
  return {
    index,
    cost,
    draw,
    after: balance + draw,
    interest: Math.ceil((s.debt + draw) * 0.004),
    debt: s.debt + draw,
    eligible: from !== to && balance + draw >= 0 && s.flags.moved !== s.turn,
  }
}
function relocate(s, index, loan) {
  const q = relocation(s, index, loan)
  if (!q.eligible) return false
  s.flags.moved = s.turn
  s.debt = q.debt
  s.현금 = q.after
  s.area = index
  s.보증금 = towns[index][1]
  afterRelocation(s, index)
  adjust(s, '친구', -9)
  adjust(s, '피로', 6)
  adjust(s, '배우자', -8)
  note(
    s,
    towns[index][0] + '의 첫날',
    '이사비 ' + q.cost + '만 원. 전학과 배정은 주소만으로 결정되지 않는다.',
    16,
    true,
  )
  if (!s.seen.moved && !s.due.some((item) => item.id === 'moved')) queueKey(s, 'moved', 1)
  else s.flags.unpack = s.turn + 1
  return true
}

;
'use strict'
// 생활권은 교통과 배정, 권역은 전형 자격에만 쓴다. 모든 지명과 학교는 가상이다.
const regions = [
  '수도권',
  '수도권',
  '수도권',
  '수도권',
  '대구·경북권',
  '부산·울산·경남권',
  '부산·울산·경남권',
  '수도권',
  '수도권',
  '충청권',
  '호남권',
]
const localCities = [
  '서울',
  '서울',
  '서울',
  '분하',
  '수림',
  '남해솔',
  '해오름',
  '서울',
  '안솔',
  '한밭',
  '빛고을',
]
const cityZone = (i) => localCities[i] === '서울'
const nearby = (a, b) => localCities[a] === localCities[b]
function recordLocation(s) {
  const t = s.turn
  if (t < 48 || t >= 120) return
  // 이사 직전까지의 사실을 지우지 않는다. 한 달 안에 바뀐 이력도 모두 보존한다.
  const school = t < 84 ? s.area : (s.schoolArea ?? s.area)
  const last = s.residences.at(-1)
  if (last?.turn === t && last.area === s.area && last.school === school) return
  s.residences.push({ turn: t, area: s.area, school })
}
function eligibility(s, c) {
  if (!c?.special) return ''
  const a = s.residences
  if (!a.length || a[0].turn > 48) return '중1 기록 확인'
  const present = new Set(a.map((row) => row.turn))
  for (let t = 48; t <= Math.min(s.turn, 119); t++) if (!present.has(t)) return '재학·거주 기록 확인'
  if (c.special === '농어촌 6년') {
    // 한 집에 함께 사는 부모와 아이. 학생만 전입하는 경우는 지원하지 않는다.
    if (!a.every((row) => row.area === 5 && row.school === 5)) return '농어촌 이력 불충족'
    return ''
  }
  const middle = a.filter((row) => row.turn < 84),
    high = a.filter((row) => row.turn >= 84)
  if (
    !middle.every((row) => regions[row.school] !== '수도권' && regions[row.area] === regions[row.school])
  )
    return '중학 이력 불충족'
  if (
    !high.every(
      (row) => regions[row.school] === regions[c.area] && regions[row.area] === regions[row.school],
    )
  )
    return '고교 권역 불충족'
  return ''
}
function qualificationNotes(s) {
  const middle = s.residences.filter((r) => r.turn < 84),
    hs = s.residences.filter((r) => r.turn >= 84)
  const urban = middle.some((t) => regions[t.area] === '수도권' || regions[t.school] !== regions[t.area])
  const farm = s.residences.every((row) => row.area === 5 && row.school === 5)
  const stage = year(s)
  const status =
    stage < 4
      ? '중1 3월부터 거주·재학 기록이 시작됩니다.'
      : (urban
          ? '비수도권 중학 전 과정 요건 미충족'
          : '중학 전 과정 요건 ' + (stage < 7 ? '확인 중' : '충족')) +
        ' · ' +
        (farm ? '농어촌 연속 거주 중' : '농어촌 6년형 미충족')
  const hsZones = [...new Set(hs.map((h) => regions[h.school]))]
  return [
    status,
    hs.length ? '고교 권역 ' + hsZones.join(' → ') : '고교 입학 전입니다.',
    stage >= 10 ? '졸업한 날까지의 기록만 봐요.' : '이사 전에 자격 변화를 먼저 확인하세요.',
  ]
}
function moveConsequence(s, index) {
  const transfer = s.school && !nearby(s.schoolArea ?? s.area, index) && year(s) < 10
  const current = year(s) >= 4 && year(s) < 10
  const disrupt =
    current &&
    ((s.area === 5 && index !== 5) ||
      (year(s) >= 7 && regions[s.area] !== regions[index]) ||
      (year(s) < 7 && regions[index] === '수도권' && regions[s.area] !== '수도권'))
  const transferInfo = transfer
    ? '가상 전학 상담을 거쳐 ' + towns[index][5][0] + '에서 이어서 공부합니다.'
    : s.school && year(s) < 10
      ? '같은 생활권의 학교를 유지합니다.'
      : '학교 배정을 보장하지 않습니다.'
  return (
    transferInfo + (disrupt ? ' 거주 요건이 끊기면 지역인재나 농어촌 지원·등록을 잃을 수 있습니다.' : '')
  )
}
function afterRelocation(s, index) {
  let home = towns[index][5]
  if (s.school && year(s) < 10 && !nearby(s.schoolArea ?? s.area, index)) {
    const old = s.school
    s.schoolArea = index
    s.school = home[0]
    s.flags.lab = false
    note(
      s,
      '학교를 옮기던 날',
      old + '에서 ' + s.school + '로 전학했다. 이어 들을 수업과 이미 들은 수업을 따로 확인했다.',
      5,
      true,
    )
  }
  s.commute = s.school
    ? home.includes(s.school)
      ? s.school === home[0]
        ? 12
        : 28
      : 48
    : index === 5
      ? 28
      : 12
  recordLocation(s)
  if (s.registered != null && eligibility(s, colleges[s.registered])) {
    note(
      s,
      '등록 자격 재확인',
      colleges[s.registered].title + ' 거주 요건이 끊겨 등록을 이어 갈 수 없다.',
      5,
      true,
    )
    s.registered = null
  }
}
const admissionDates = [
  {
    year: 2028,
    apply: '9.20~23',
    exam: '11.18',
    score: '12.10',
    early: '12.22~24',
    call: '12.26~30',
    regular: '1.3~6',
    register: '2.11~14',
    wait: '2.15~20',
    last: '2.21',
    extra: '2.22~29',
  },
  {
    year: 2029,
    apply: '9.18~21',
    exam: '11.16',
    score: '12.8',
    early: '12.20~22',
    call: '12.23~28',
    regular: '1.2~5',
    register: '2.7~9',
    wait: '2.14~19',
    last: '2.20',
    extra: '2.21~28',
  },
]
const datesFor = (s) => admissionDates[year(s) >= 10 ? 1 : 0]
function districtBox(s) {
  const d = datesFor(s),
    [a, b, c] = qualificationNotes(s)
  return (
    '<details><summary>거주 이력 · 특별전형 · 입시 일정</summary>' +
    noteBox(a + '<br>' + b + '<br>' + c, 'post') +
    '<p class="small">우리 집은 모두 함께 삽니다. 의약계열 지역인재는 중학교 내내 비수도권 학교와 해당 지역 거주, 고교 내내 대학 권역의 학교와 거주를 확인해요. 농어촌 6년형은 중·고교 재학과 학생·부모 거주가 모두 물안리에서 연속되어야 해요. 졸업까지 다시 확인합니다.</p>' +
    '<small>지역의사선발, 학교장 추천, 농어촌 12년형은 별도 기준입니다. 이 게임에서는 가상 지역인재·농어촌 6년 카드만 이력으로 판단합니다.</small>' +
    noteBox(
      '<b>가족 달력 · ' +
        d.year +
        '학년도 사례</b><br>수시 접수 ' +
        d.apply +
        ' 중 3일 이상<br>수능 ' +
        d.exam +
        ' → 성적 ' +
        d.score +
        '<br>수시 등록 ' +
        d.early +
        ' → 충원 통보 ' +
        d.call +
        '<br>정시 접수 ' +
        d.regular +
        ' 중 3일 이상<br>정시 등록 ' +
        d.register +
        ' → 충원 통보 ' +
        d.wait +
        '<br>추가모집 ' +
        d.extra,
      'tip',
    ) +
    '</details>'
  )
}

;
'use strict'
// 게임의 일반고 과정. 이수와 성적, 대학 지원 자격, 수능 환산은 분리한다.
const menus = [
  { name: '사회문제 탐구', field: 0, topic: '우리 동네 버스가 왜 먼저 끊길까?', exam: 3, rank: false },
  { name: '미적분Ⅱ', field: 1, topic: '목표 온도에 닿는 데 몇 분이 걸릴까?', exam: 1, rank: true },
  {
    name: '세포와 물질대사',
    field: 2,
    topic: '효소의 작용은 온도에 따라 어떻게 달라질까?',
    exam: 4,
    rank: true,
  },
  {
    name: '미술 창작',
    field: 3,
    topic: '같은 골목을 소리 없이 표현할 수 있을까?',
    exam: 5,
    rank: false,
  },
  {
    name: '독서 토론과 글쓰기',
    field: 0,
    topic: '추천 알고리즘은 누구의 취향을 만들까?',
    exam: 0,
    rank: true,
  },
  {
    name: '역학과 에너지',
    field: 1,
    topic: '같은 거리를 가도 버스가 더 흔들리는 이유는?',
    exam: 4,
    rank: true,
  },
  {
    name: '화학 반응의 세계',
    field: 2,
    topic: '조건 하나만 다르게 하고 비교하려면?',
    exam: 4,
    rank: true,
  },
  { name: '스포츠 과학', field: 3, topic: '연습 기록은 어떻게 남겨야 할까?', exam: 5, rank: false },
]
function schoolOptions(s) {
  const local = towns[s.area][5]
  return cityZone(s.area)
    ? [towns.filter((_, i) => cityZone(i)).flatMap((row) => row[5]), local]
    : [local]
}
function assignSchool(s, pairs) {
  const lists = schoolOptions(s)
  if (
    lists.length !== pairs.length ||
    pairs.some(
      (pair, i) => pair.length !== 2 || pair[0] === pair[1] || pair.some((k) => !lists[i].includes(k)),
    )
  )
    return false
  const local = lists.at(-1)
  const level = pairs.findIndex((_, i) => roll(s, '배정' + i) < (i === 0 ? 0.33 : 0.57))
  s.school = level < 0 ? pickOne(s, 'last', local) : pairs[level][roll(s, '내지망') < 0.63 ? 0 : 1]
  s.schoolArea = towns.findIndex((t) => t[5].includes(s.school))
  s.commute = local.includes(s.school) ? (s.school === local[0] ? 12 : 28) : 48
  s.flags.lab = towns.some((town) => town[5][1] === s.school)
  s.flags.allocation = !cityZone(s.area)
    ? '지역 배정'
    : level < 0
      ? '3단계 통학권'
      : level + 1 + '단계 지망'
  note(
    s,
    s.school + ' 배정',
    s.flags.allocation +
      ' · 편도 ' +
      s.commute +
      '분. ' +
      (s.flags.lab ? '실험 동아리' : '독서회') +
      ' 안내가 왔다.',
    13,
    true,
  )
  return true
}
function courseChoice(s, id, online = false) {
  if (!Number.isInteger(id) || !menus[id] || s.subjects.includes(id)) return false
  const item = menus[id],
    joint = jointCourse(s, id)
  s.subjects.push(id)
  s.interests[item.field] += 4
  adjust(s, skills[item.exam], 1.3)
  s.joints.push(joint ? (online ? 'online' : 'school') : 'local')
  if (joint) {
    const start = deadline(s.turn) + 1
    if (online) {
      s.flags.device = start
      adjust(s, '자율', 3)
    } else {
      s.crossTerms.push(start)
      adjust(s, '친구', 4)
    }
  }
  if (item.field === mainTrack(s)) adjust(s, '열정', 5)
  note(s, item.name + (joint ? ' · 공동교육과정' : ''), item.topic, 2, true)
  return true
}
function jointCourse(s, i) {
  return s.area === 5 ? i > 1 : s.flags.lab ? [3, 4].includes(i) : [2, 5].includes(i)
}
function coursePass(common, attendanceRate, achievement) {
  return attendanceRate >= 2 / 3 && (!common || achievement >= 40)
}
function classBand(rank, n = 200) {
  return [10, 34, 66, 90, 100].findIndex((x) => rank * 100 <= x * n) + 1
}
function labComponents(s, practical) {
  const mid = Math.round(
    limit(0.85 * s.과학 + 0.09 * s.성실 + 0.1 * s.집중 + (roll(s, '중간') - 0.5) * 8 + 3),
  )
  const oral = Math.round(
    limit(
      0.06 * s.표현 + 0.025 * s.성실 + 0.015 * s.자율 + (s.flags.experiment === 'explain' ? 0.8 : 0),
      0,
      10,
    ),
  )
  return { mid, oral, practical }
}
function labTotal({ mid, oral, practical }, final) {
  return round(mid * 0.3 + final * 0.3 + oral * 2 + practical * 2)
}
function recordTerm(s) {
  if (s.academic.some((r) => r.turn === s.turn)) return s.academic.at(-1)
  const first = s.academic.length === 0,
    common = year(s) === 7
  const kTerm = year(s) - 8,
    course = common ? null : menus[s.subjects[kTerm]]
  const joint = ['school', 'online'].includes(s.joints[kTerm])
  const list =
    [
      ['공통국어1', '공통수학1', '공통영어1', '통합사회1', '통합과학1', '미술'],
      ['공통국어2', '공통수학2', '공통영어2', '통합사회2', '통합과학2', '음악'],
      ['문학', '대수', '영어Ⅰ', '세계시민과 지리', '생명과학', '운동과 건강'],
      ['독서와 작문', '미적분Ⅰ', '영어Ⅱ', '현대사회와 윤리', '화학', '스포츠 문화'],
      ['화법과 언어', '확률과 통계', '영어 독해와 작문', '사회와 문화', '물리학', '스포츠 생활1'],
      ['주제 탐구 독서', '기하', '심화 영어', '정치', '지구과학', '스포츠 생활2'],
    ][s.academic.length] || skills
  const assessment = first && s.flags.labReport ? { ...s.flags.labReport } : null
  const rows = skills.map((name, k) => {
    const raw = limit(
      s[name] * 0.93 +
        3 +
        s.성실 * 0.063 +
        (roll(s, '교실' + k) - 0.5) * 10 -
        Math.max(0, s.피로 - 55) * 0.08,
    )
    const task = limit(
      (s.turn === 100 && k === 3 ? 44 + 4 * (s.flags.presentation || 0) : 50) +
        s.성실 * 0.27 +
        s.표현 * 0.21 +
        s.자율 * 0.13 +
        (roll(s, '수행' + k) - 0.5) * 10,
    )
    if (k === 4 && assessment) assessment.final = Math.round(raw)
    const score =
      k === 4 && assessment
        ? labTotal(assessment, assessment.final)
        : first && k === 4 && s.flags.experimentMark != null
          ? s.flags.experimentMark
          : Math.round(raw * 0.65 + task * 0.35)
    const rank = limit(Math.round((100 - score) * 3.8 + roll(s, '순위' + k) * 8), 1, 200)
    const selected = course?.exam === k
    const attended = 1 - Math.min(1, (s.flags.schoolMiss || 0) / 48)
    const art = k === 5,
      level = art
        ? score >= 80
          ? 'A'
          : score >= 60
            ? 'B'
            : 'C'
        : score >= 90
          ? 'A'
          : score >= 80
            ? 'B'
            : score >= 70
              ? 'C'
              : score >= 60
                ? 'D'
                : 'E'
    return {
      name: selected ? course.name : list[k],
      score,
      level,
      art,
      rank,
      band: (selected ? !course.rank || joint : k === 5) ? null : classBand(rank),
      attended,
      pass: coursePass(common && k !== 5, attended, score),
    }
  })
  const low = rows.filter((r) => !r.pass)
  const r = {
    turn: s.turn,
    rows,
    assessment,
    score: round(mean(rows.filter((q) => !q.art).map((q) => q.score))),
    credits: 32 - low.length,
    support: low.length,
  }
  s.academic.push(r)
  s.marks.push(r.score)
  s.credits += r.credits
  if (s.academic.length === 6) s.transcript = completedSchool(s)
  s.flags.schoolMiss = 0
  return r
}
function extraClass(s) {
  const r = s.academic.at(-1)
  if (!r?.support || r.credits === 32) return
  s.credits += r.support
  r.credits = 32
  // 학교에서 안내한 별도 보충·재이수 기회를 마친 게임 내 경로. 석차를 다시 산출하지 않는다.
  adjust(s, '피로', 6)
  s.extra.시간 += 4
  note(
    s,
    '보장지도와 이수 확인',
    '보충 활동 후 담당 교사가 이수 여부를 확인했다. 원래 평가 점수는 유지된다.',
    2,
  )
}
const averageRecords = (s) =>
  s.marks.length ? mean(year(s) === 9 ? s.marks.slice(0, 5) : s.marks) : mean(skills.map((k) => s[k]))
const mockSubjects = ['국어', '수학', '영어', '통합사회', '통합과학', '한국사']
const weatherDB = [
  {
    name: '물수능',
    detail: '문항이 평이했다. 한 문제 차이로 같은 점수대에 많이 몰렸다.',
    delta: 5,
    spread: 1.21,
  },
  {
    name: '평년 수준',
    detail: '연습 때의 시간 배분을 얼마나 지켰는지가 중요했다.',
    delta: 0,
    spread: 1,
  },
  {
    name: '불수능',
    detail: '낯선 문항이 많았다. 모두의 원점수가 내려가고 끝까지 버틴 힘이 드러났다.',
    delta: -7,
    spread: 0.89,
  },
]
function examDifficulty(s, mod = 'real') {
  const r = roll(s, 'weather/' + mod, year(s) * 12)
  return r < 0.22 ? 0 : r < 0.78 ? 1 : 2
}
function csat(s, mod = 'real', override) {
  const type = override ?? examDifficulty(s, mod),
    w = weatherDB[type],
    real = mod === 'real'
  // 같은 해 지원자 풀과 공유하는 난도. 영어·한국사는 절대평가, 나머지는 가상의 동료 집단에서의 위치.
  const condition = limit((s.열정 + s.집중 + s.성실 - s.스트레스 - s.피로 - 120) * 0.035, -4, 2.5)
  const fortuity = real ? (roll(s, 'luckyDay') < Math.min(0.68, 0.06 + s.행운 * 0.01) ? 1.2 : 0) : 0
  const skillBonus = Math.min(3, s.examPractice * 0.45)
  const scores = mockSubjects.map((name, k) => {
    const rawBase = k === 5 ? Math.min(100, s.사회 * 0.64 + s.국어 * 0.36 + 5) : s[skills[k]]
    const coping = type === 2 ? (s.집중 - 48) * 0.04 : type === 0 ? (s.성실 - 55) * 0.035 : 0
    const extra = real ? (k === 1 ? s.flags.examBonus || 0 : 0) + (k === s.seed % 5 ? fortuity : 0) : 0
    const normal = limit(
      rawBase * 0.95 +
        3 +
        condition +
        skillBonus +
        coping +
        extra +
        (roll(s, mod + '점수' + k) - 0.5) * (s.피로 > 70 ? 9 : 6),
    )
    const displayed = Math.round(limit(normal + w.delta) / (k > 2 ? 2 : 1)),
      raw = displayed * (k > 2 ? 2 : 1)
    const converted = limit(round(73 + (raw - w.delta - 73) * w.spread))
    const band =
      k === 2
        ? Math.max(1, Math.ceil((100 - raw) / 10))
        : k === 5
          ? Math.max(1, Math.ceil((80 - raw) / 10) + 1)
          : 1 + [91, 85, 79, 70, 60, 52, 44, 36].filter((c) => converted < c).length
    return {
      name,
      raw: displayed,
      point: k === 2 || k === 5 ? raw : converted,
      grade: limit(band, 1, 9),
    }
  })
  return {
    type,
    turn: s.turn,
    scores,
    fortuity,
    mean: round(mean(scores.slice(0, 5).map((r) => r.point))),
  }
}
function mockTest(s) {
  if (s.mock.at(-1)?.turn === s.turn) return s.mock.at(-1)
  const r = csat(s, 'mock' + s.turn)
  s.mock.push(r)
  s.examPractice += 0.45
  note(
    s,
    month(s) + '월 모의평가',
    r.scores
      .slice(0, 5)
      .map((t) => t.name + ' ' + t.grade)
      .join(' · '),
    2,
  )
  return r
}
// 졸업 뒤에도 수능 준비도는 변하지만 재학 중 수업이나 성적은 바뀌지 않는다.
function completedSchool(s) {
  const 내신 = round(mean(s.marks))
  const 학종 = round(
    내신 * 0.6 + s.표현 * 0.16 + s.성실 * 0.12 + s.자율 * 0.12 + Math.min(s.portfolio, 7),
  )
  return { 내신, 학종, 성실: s.성실, fields: patterns.map((t) => mean(t.map((k) => s[skills[k]]))) }
}
function roadmap(s) {
  const 내신 = round(averageRecords(s))
  const 학종 =
    year(s) === 10 && s.transcript
      ? s.transcript.학종
      : round(내신 * 0.6 + s.표현 * 0.16 + s.성실 * 0.12 + s.자율 * 0.12 + Math.min(s.portfolio, 7))
  const 정시 = s.mock.length
    ? round(mean(s.mock.slice(-2).map((t) => t.mean)))
    : round(mean(skills.slice(0, 5).map((t) => s[t])))
  const diff = 학종 - 정시
  return {
    내신,
    학종,
    정시,
    hint:
      diff > 3 ? '수업 과정과 설명에 강점' : diff < -3 ? '실전 문제에 강점' : '교실과 실전을 함께 준비',
    ready: s.mock.length > 0,
  }
}
// 교명과 모집단위, 가중치, 최저, 비용, 컷은 전부 창작. 서로 다른 문턱을 설명하는 가상 일반대 전형들.
const colleges = [
  // 학교, 학과, 전형, 진로, 가군 등, 수시 기준, 정시 기준, 최저, 졸업예정 추천 여부, 생활권
  ['한국대', '의예과', '종합', 2, '나', 91, 94, '의약', false, 0],
  ['영세대', '의예과', '교과', 2, '가', 90, 93, '의약', true, 0],
  ['고람대', '의예과', '종합', 2, '가', 88, 92, '의약', false, 0],
  ['성림관대', '약학과', '교과', 2, '나', 86, 90, '의약', true, 0],
  ['영세대', '약학과', '논술', 2, '가', 85, 90, '약술', false, 0],
  ['한국대', '컴퓨터공학', '종합', 1, '나', 87, 91, '국수', false, 0],
  ['고람대', '경영학', '교과', 0, '가', 85, 89, '교과', true, 0],
  ['영세대', '언론영상', '종합', 0, '가', 83, 87, '교과', false, 0],
  ['한국대', '국어국문', '종합', 0, '나', 85, 88, '없음', false, 0],
  ['서강림대', '경제학', '논술', 0, '나', 81, 85, '국수', false, 0],
  ['한양솔대', '반도체공학', '교과', 1, '다', 81, 86, '교과', false, 0],
  ['경하대', '한의예과', '종합', 2, '가', 86, 90, '의약', false, 0],
  ['동해국립대', '의예과', '종합', 2, '다', 85, 91, '의약', false, 4],
  ['한빛국립대', '약학과', '교과', 2, '다', 83, 88, '의약', false, 4],
  ['동해국립대', '기계공학', '교과', 1, '가', 74, 77, '교과', false, 4],
  ['한빛국립대', '사회복지', '종합', 0, '나', 70, 74, '없음', false, 4],
  ['중원예술대', '시각디자인', '실기', 3, '다', 76, 78, '없음', false, 0],
  ['푸른솔대', '콘텐츠제작', '실기', 3, '가', 65, 68, '없음', false, 3],
  ['해온대', '간호학', '교과', 2, '나', 72, 76, '교과', false, 3],
  ['달구빛대', '체육교육', '실기', 3, '나', 67, 72, '없음', false, 4],
  ['누리샘대', '환경공학', '종합', 1, '다', 65, 67, '없음', false, 3],
  ['모래울대', '자율전공', '교과', 0, '다', 57, 58, '없음', false, 5],
  ['가람한대', '소프트웨어', '교과', 1, '가', 62, 63, '없음', false, 5],
  ['봄여울대', '문화기획', '종합', 0, '나', 60, 62, '없음', false, 5],
  ['해솔국립대', '의예과', '교과', 2, '가', 85, 92, '평균의', false, 6, '지역인재'],
  ['해솔국립대', '약학과', '교과', 2, '나', 83, 89, '수학약', false, 6, '지역인재'],
  ['범하국립대', '치의예과', '종합', 2, '나', 84, 91, '의약', false, 4, '지역인재'],
  ['한밭샘대', '의예과', '종합', 2, '나', 87, 93, '의약', false, 9, '지역인재'],
  ['무등솔대', '간호학', '교과', 2, '다', 73, 78, '교과', false, 10, '지역인재'],
  ['남해솔대', '환경공학', '교과', 1, '다', 66, 72, '없음', false, 5, '농어촌 6년'],
  ['해솔국립대', '치의예과', '교과', 2, '가', 86, 92, '평균치', false, 6, '농어촌 6년'],
  ['빛나래대', '식품영양', '종합', 1, '다', 71, 74, '없음', false, 10],
  ['정원공대', 'AI융합', '교과', 1, '가', 82, 86, '국수', false, 3],
  ['한솔교대', '초등교육', '종합', 0, '나', 79, 83, '교과', false, 9],
  ['새온대', '심리학', '교과', 0, '가', 76, 81, '교과', false, 8],
  ['별빛대', '실용음악', '실기', 3, '다', 71, 73, '없음', false, 7],
].map(([school, major, kind, field, group, bar, cut, min, recommended, area, special = ''], id) => ({
  special,
  id,
  school,
  major,
  kind,
  field,
  group,
  bar,
  cut,
  min,
  recommended,
  area,
  title: school + ' ' + major,
}))
// 일부 학종은 서류 일괄합산으로 선발한다. 면접을 치르지 않는 카드는 겹치는 고사가 없다.
function hasInterview(c) {
  return c.kind === '종합' && ![12, 15, 23, 31].includes(c.id)
}
function admissionLabel(c) {
  return c.kind === '종합' ? (hasInterview(c) ? '종합 · 면접형' : '종합 · 서류형') : c.kind
}
const rules = {
  없음: '수능최저 없음',
  평균의: '수학 포함 3합 4 · 탐구 평균 · 한국사 응시',
  평균치: '수학 포함 3합 5 · 탐구 평균 · 한국사 응시',
  수학약: '수학 포함 3합 4 · 탐구 상위 1 · 한국사 응시',
  의약: '국·수·영·탐(상위 1) 중 3합 4, 한국사 5 이내',
  교과: '국·수·영·탐(상위 1) 중 2합 5, 한국사 5 이내',
  약술: '국·수·탐(상위 1) 3합 5, 영어 3·한국사 4 이내',
  국수: '국·수·탐(상위 1) 3합 6, 영어 3·한국사 4 이내',
}
function gate(c, exam) {
  if (c.min === '없음') return true
  if (!exam) return null
  const [a, b, e, f, g, h] = exam.scores.map((t) => t.grade),
    top = Math.min(f, g)
  if (['평균의', '수학약', '평균치'].includes(c.min)) {
    const inquiry = c.min === '수학약' ? top : (f + g) / 2
    return (
      b + sum([a, e, inquiry].sort((x, y) => x - y).slice(0, 2)) <= (c.min === '평균치' ? 5 : 4) &&
      Number.isFinite(h)
    )
  }
  const best = [a, b, e, top].sort((m, n) => m - n)
  if (c.min === '의약') return sum(best.slice(0, 3)) <= 4 && h <= 5
  if (c.min === '교과') return best[0] + best[1] <= 5 && h <= 5
  return a + b + top <= (c.min === '약술' ? 5 : 6) && e <= 3 && h <= 4
}
function canApply(s, id, prior = s.picks) {
  const c = colleges[id]
  if (!c) return '없는 모집단위'
  if (prior.includes(id)) return '이미 선택한 전형'
  if (c.special && eligibility(s, c)) return eligibility(s, c)
  if (prior.length >= 6) return '6회 사용'
  if (c.recommended && year(s) === 10) return '졸업예정자 추천 전용'
  if (c.recommended && !s.recommendations.includes(c.school)) return '교내 추천 없음'
  if (prior.some((i) => colleges[i].school === c.school && colleges[i].kind === c.kind))
    return '같은 대학·같은 전형 중복'
  return ''
}
function earlyScore(s, c) {
  const profile = roadmap(s),
    t = patterns[c.field],
    fit = s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0
  const record = year(s) === 10 ? s.transcript : null
  const field =
    record && ['종합', '교과'].includes(c.kind)
      ? record.fields[c.field]
      : mean(t.map((k) => s[skills[k]]))
  if (c.special && c.kind === '교과')
    return round(
      profile.내신 * 0.8 +
        (0.4 * field + 0.35 * profile.내신 + 0.25 * (record?.성실 ?? s.성실) + fit) * 0.2,
    )
  if (c.kind === '교과') return round(profile.내신 * 0.84 + field * 0.16)
  if (c.kind === '실기')
    return round(
      s.표현 * 0.5 +
        profile.내신 * 0.32 +
        s.성실 * 0.18 +
        Math.min(9, s.history.filter((h) => [3, 5].includes(h.hobby)).length * 0.4),
    )
  if (c.kind === '논술')
    return round(s.국어 * 0.35 + s.표현 * 0.28 + field * 0.37 + (s.flags.essay || 0))
  return round(profile.학종 * 0.8 + field * 0.2 + fit + (hasInterview(c) ? s.flags.interview || 0 : 0))
}
const subjectWeights = [
  [0.38, 0.23, 0.24, 0.15],
  [0.22, 0.39, 0.17, 0.22],
  [0.23, 0.34, 0.15, 0.28],
  [0.38, 0.18, 0.25, 0.19],
]
// 모집단위별 가상 정시. 의예 단계형은 수능으로 1단계를 통과한 경우에만 면접이 열린다.
function regularType(c) {
  return c.kind === '실기'
    ? '실기'
    : c.school === '해솔국립대'
      ? '충실도'
      : c.school !== '영세대'
        ? '수능'
        : c.major === '의예과'
          ? '단계형'
          : '서류'
}
function regularParts(s, c, exam = s.sat) {
  const [a, b, e, f, g, h] = exam.scores,
    weights = subjectWeights[c.field]
  const test = round(
    sum([a, b, f, g].map((t, i) => t.point * weights[i])) -
      Math.max(0, e.grade - 1) * 1.35 -
      Math.max(0, h.grade - 4),
  )
  const doc = s.transcript || completedSchool(s)
  const file = round(
    limit(
      doc.학종 * 0.72 +
        doc.fields[c.field] * 0.28 +
        (s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0),
    ),
  )
  const type = regularType(c)
  const threshold =
    type === '단계형' ? round(c.cut - 5 + roll(s, '정시1단계' + c.id, year(s)) * 2) : null
  return {
    test,
    file,
    practical: earlyScore(s, c),
    type,
    threshold,
    invited: type === '단계형' && test >= threshold,
  }
}
function mixRegular(parts, interview) {
  const { test, file, practical, type } = parts
  if (type === '충실도') return round(test * 0.8 + file * 0.2)
  if (type === '서류') return round(test * 0.9 + file * 0.1)
  if (type === '단계형') return round(test * 0.85 + file * 0.1 + (interview ?? 80) * 0.05)
  if (type === '실기') return round(test * 0.6 + practical * 0.4)
  return test
}
function regularScore(s, c, exam = s.sat) {
  return mixRegular(regularParts(s, c, exam), s.flags.winterInterview)
}
function freezeRegular(s) {
  const results = {}
  for (const id of s.regular) results[id] = regularParts(s, colleges[id])
  return results
}
function evaluateOffers(s, regular = false) {
  const ids = regular ? s.regular : s.picks
  return ids.map((id) => {
    const c = colleges[id],
      saved = s.scoreFreeze?.[id]
    const bonus = hasInterview(c)
      ? s.flags.interview || 0
      : c.kind === '논술'
        ? s.flags.essay || 0
        : c.kind === '실기'
          ? s.flags.audition || 0
          : 0
    const frozen = regular ? s.winterFreeze?.[id] || regularParts(s, c) : null
    const score = regular
        ? mixRegular(frozen, s.flags.winterInterview)
        : saved != null
          ? round(saved + bonus)
          : earlyScore(s, c),
      pass = regular || gate(c, s.sat)
    const uncertainty = (roll(s, '경쟁' + id + (regular ? '정' : '수')) - 0.5) * 4
    const cut = round((regular ? c.cut : c.bar) + uncertainty)
    const stageMiss = regular
        ? frozen.type === '단계형' && !frozen.invited
        : hasInterview(c) && s.flags.finalists && !s.flags.finalists.includes(id),
      excluded = !!eligibility(s, c) || (!regular && c.recommended && !!canApply(s, id, [])),
      missed = !regular && s.flags.forgone === id,
      gap = round(score - cut),
      qualified = s.credits >= 160 && !excluded && !stageMiss,
      wait = pass && qualified && !missed && gap < 0 && gap >= -2
    const direct = pass && qualified && !missed && gap >= 0
    return {
      id,
      cut,
      score,
      result: excluded
        ? '자격 미충족'
        : stageMiss
          ? regular
            ? '수능 1단계 마감'
            : '서류 단계 마감'
          : missed
            ? '대학별 고사 결시'
            : !qualified
              ? '이수 확인 필요'
              : !pass
                ? '최저 미충족'
                : direct
                  ? '최초 합격'
                  : wait
                    ? '예비 ' + Math.ceil(-gap * 5) + '번'
                    : '불합격',
      win: direct,
      wait,
      call: wait && roll(s, '충원' + id + (regular ? '정' : '수')) < 0.77 + gap * 0.24,
    }
  })
}
function validRegular(s, ids) {
  return (
    s.offers.length === 0 &&
    ids.length <= 3 &&
    ids.every((id) => colleges[id] && !eligibility(s, colleges[id])) &&
    new Set(ids.map((i) => colleges[i].group)).size === ids.length
  )
}
function captureOffers(s, regular) {
  s.outcomes = evaluateOffers(s, regular)
  s.offers = s.outcomes.filter((r) => r.win).map((r) => r.id)
  s.pending = s.outcomes.filter((r) => r.call).map((r) => r.id)
  s.admission = regular ? '정시' : '수시'
}
function offerCosts(s, c) {
  const local = nearby(s.area, c.area)
  const fee =
    c.major.includes('의예') || c.major === '약학과'
      ? 490
      : c.school.includes('국립')
        ? 210
        : c.field === 3
          ? 410
          : 340
  const aid = (s.family.diff === 2 ? 90 : 0) + (s.성실 >= 76 && s.자율 >= 56 ? 80 : 0)
  const travel = local ? 36 : 156
  return { local, fee, aid, travel, total: fee + travel - aid }
}
function startRetake(s, mode) {
  s.winterFreeze = null
  s.flags.winterInterview = undefined
  s.lastExam = s.sat
  s.lastMock = s.mock
  s.mock = []
  s.lastOutcomes = s.outcomes
  s.turn = 120
  s.recommendations = []
  s.offers = []
  s.picks = []
  s.regular = []
  s.pending = []
  s.outcomes = []
  s.sat = null
  s.registered = null
  s.flags.forgone = undefined
  s.flags.skipExam = false
  s.flags.audition = 0
  s.flags.finalists = null
  s.scoreFreeze = null
  s.flags.prayerOffered = false
  s.flags.submitted = false
  s.admission = ''
  s.repeatMode = mode
  s.repeatFee = repeatOptions[mode].fee
  s.flags.examBonus = 0
  s.flags.essay = 0
  s.flags.interview = 0
  s.flags.classUntil = -1
  s.flags.candidate = undefined
  s.plan = { lesson: 0, subject: chooseSubject(s), hobby: 0, drive: 0, intent: 0, pace: 1 }
  s.pledge = null
  s.행운 = Math.min(22, s.행운)
  s.due = []
  note(
    s,
    '다시 돌아온 3월',
    '기록은 그대로다. 올해는 ' +
      ['집에서', '관리형 독서실에서', '재수종합반에서', '기숙 학원에서'][mode] +
      ' 시작한다.',
    mode === 3 ? 17 : 1,
    true,
  )
}

const repeatOptions = [
  { title: '집에서 독학', fee: 0, info: '정규 수업료 없음 · 매달 직접 계획' },
  { title: '관리형 독서실', fee: 60, info: '정해진 등원 시간 · 자습실 자리' },
  { title: '재수종합반', fee: 135, info: '과목별 수업과 모의평가가 늘어난다' },
  { title: '기숙 학원', fee: 255, info: '원내 수업료 포함 · 외부 수업 제한 · 생활관 피로' },
]
// 원서 정보는 지원 시점에 고정한다. 수능 이후에는 실제 고사의 결과만 보탠다.
function freezeApplication(s) {
  const card = {}
  for (const i of s.picks) card[i] = earlyScore(s, colleges[i])
  return card
}
function regularHint(c) {
  const shares = subjectWeights[c.field].map((x) => Math.round(100 * x)).join('·')
  const scheme = {
    충실도: '수능 80 · 학업충실도 20',
    실기: '수능 60 · 실기 40',
    서류: '수능 90 · 서류 10',
    단계형: '1단계 수능 → 수능 85 · 서류 10 · 면접 5',
    수능: '수능 100',
  }
  return scheme[regularType(c)] + '%<br>국·수·사·과 ' + shares + ' · 영·한 감점'
}

function listFinalists(s) {
  return s.picks.filter((i) => {
    const c = colleges[i]
    if (!hasInterview(c) || eligibility(s, c)) return false
    const record = s.scoreFreeze?.[i] ?? earlyScore(s, c)
    return record >= c.bar - 7 + roll(s, '서류' + i) * 2
  })
}
function eligibleForTest(s, i) {
  return (
    s.flags.forgone !== i &&
    (colleges[i].kind !== '종합' ||
      (hasInterview(colleges[i]) && (!s.flags.finalists || s.flags.finalists.includes(i))))
  )
}
function canJoinExtra(s) {
  return s.admission === '정시' && s.registered == null && s.credits >= 192
}
function lastVacancies(s) {
  return [14, 15, 18, 20, 21, 22, 23, 31, 34]
    .sort((a, b) => roll(s, '추가' + a) - roll(s, '추가' + b))
    .slice(0, 3)
}
function extraResults(s, i) {
  if (!canJoinExtra(s) || !lastVacancies(s).includes(i)) return null
  const course = colleges[i],
    score = regularScore(s, course),
    cut = round(course.cut + roll(s, '추가경쟁' + i) * 6 - 2)
  return { id: i, score, cut, result: score >= cut ? '합격' : '불합격', win: score >= cut }
}

;
'use strict'
// 입학 결과를 모르는 시점의 희망 원서. 추첨된 경쟁선, 합격 판정, 진학 후 결과는 참조하지 않는다.
const wishLines = {
  의예과: [
    '병원에서 다음 사람 부르는 소리가 들려도, 아직 할 말이 남은 사람을 알아보는 의사가 되고 싶어.',
    '몸이 아픈 이유를 그림으로 설명해 주던 선생님 있잖아. 나도 그만큼 알고 싶어.',
  ],
  약학과: [
    '약국에서 설명 듣고도 집에 와서 자꾸 봉투를 뒤집어 보잖아. 그런 걸 바꿔 보고 싶어.',
    '같은 성분인데 한 알은 물에 녹고 한 알은 한참 걸려. 그걸 만드는 일이 궁금해.',
  ],
  치의예과: [
    '치과 갈 때 바늘보다 소리가 더 무서웠어. 치료 순서를 먼저 설명해 주는 사람이 되고 싶어.',
    '이를 본뜨고 나면 윗니랑 아랫니가 어떻게 딱 맞게 만들어지는지 궁금했어.',
  ],
  한의예과: [
    '아픈 날 뭘 먹었는지 어떻게 잤는지 물어보는 게 좋았어. 그런 질문을 배워 보고 싶어.',
    '한약재 이름이 같은데 어느 부분을 쓰느냐에 따라 달라진대. 들어 보고 싶은 수업이 있어.',
  ],
  간호학: [
    '새벽에 아픈 사람이 다시 혼자가 된 기분이 안 들었으면 좋겠어.',
    '교대할 때 뭘 말해야 다음 사람이 놓치지 않을까. 그게 궁금해서 수업표를 찾아봤어.',
  ],
  컴퓨터공학: [
    '우리 학교 시간표 앱 있잖아. 진짜 쓰는 친구들이랑 다시 만들어 보고 싶어.',
    '한 시간 동안 안 되던 게 한 줄 고치니까 되더라. 그날 저녁도 잊어버렸어.',
  ],
  경영학: [
    '축제 때 줄이 더 긴 반이 꼭 돈을 많이 버는 건 아니었어.',
    '재료가 남으면 잘 팔아도 손해더라. 장부랑 행사 사진을 같이 보니까 재밌었어.',
  ],
  언론영상: [
    '인터뷰를 해 보니까 질문 한 줄을 바꿀 때마다 대답도 달라져.',
    '같은 장면 순서만 바꿨는데 주인공이 달라 보여. 편집을 더 해 보고 싶어.',
  ],
  국어국문: [
    '친구랑 같은 소설을 읽었는데 밑줄 친 데가 하나도 안 겹쳤어.',
    '할머니가 쓰는 말 중에 사전에서 못 찾은 게 있어. 직접 모아 보고 싶어.',
  ],
  경제학: [
    '어떤 날은 버스 한 대 늘리는 게 요금을 낮추는 것보다 낫대. 왜 그런지 알고 싶어.',
    '우리 동네 월세랑 가게 수를 표로 만들어 봤는데, 같이 움직이다가 딱 한 번 어긋나.',
  ],
  반도체공학: [
    '부품을 나눠 만들고 마지막에 맞춰 보는 과정에 끼고 싶어.',
    '작은 먼지 하나 때문에 얼마나 많은 게 달라지는지 실습해 보고 싶어.',
  ],
  기계공학: [
    '고장 난 선풍기를 고쳐 줬을 때 엄청 뿌듯했어. 이번엔 직접 만들고 싶어.',
    '자전거 변속할 때 소리가 나면 꼭 내려서 들여다보게 돼.',
  ],
  사회복지: [
    '도움받을 수 있는데 그걸 몰라서 못 받는 일부터 줄이고 싶어.',
    '우리 동네에 복지관은 있는데 올라가는 길에 계단이 많아. 그 길부터 확인하고 싶어.',
  ],
  시각디자인: [
    '축제 안내판을 새로 붙였더니 길 물어보는 사람이 진짜 줄었어.',
    '글자를 똑같이 써도 간격 때문에 전혀 다른 목소리로 읽히더라.',
  ],
  콘텐츠제작: [
    '엔딩 자막에 같이 만든 사람 이름이 올라가는 게 아직도 좋아.',
    '가족 영상에 현관문 소리만 남겨 봤더니 그날이 더 잘 생각나더라.',
  ],
  체육교육: [
    '팀 뽑을 때 늘 마지막에 남는 애도 같이 뛰게 하고 싶어.',
    '같은 설명을 다른 시범으로 보여 주면 금방 알아듣는 친구가 있어.',
  ],
  환경공학: [
    '비 온 뒤 하천에 거품이 왜 생기는지 직접 재서 동네에 알려 주고 싶어.',
    '물이 지나가는 길을 지도에 그렸는데, 우리 동네가 생각보다 넓더라.',
  ],
  자율전공: [
    '처음부터 하나만 골라야 한다면 못 가 본 수업이 계속 생각날 것 같아.',
    '관심 있는 두 전공이 딱 붙어 있어. 같이 들을 수 있는 시간표를 벌써 그려 봤어.',
  ],
  소프트웨어: [
    '급식 메뉴를 읽어 주는 기능 하나가 친구한테 제일 편했대.',
    '지난주에 쓴 코드를 다시 보니까 더 짧게 만들 수 있겠더라.',
  ],
  문화기획: [
    '동네 작은 무대에 올릴 팀을 직접 찾아보고 싶어.',
    '책 한 권 소개하는 행사에도 조명하고 의자 간격이 중요하대.',
  ],
  식품영양: [
    '밥을 같이 못 먹는 친구까지 생각해서 식단을 짜 보고 싶어.',
    '급식에 같은 재료가 또 나왔는데 씹는 느낌이 완전히 달라. 왜 그런지 알고 싶어.',
  ],
  AI융합: [
    '우리 집 목소리를 잘 못 알아듣는 기계가 있어. 누구 목소리로 배웠는지 궁금해.',
    '표본을 바꿨더니 결과가 거꾸로 나왔어. 왜 그런지 끝까지 확인하고 싶어.',
  ],
  초등교육: [
    '어떤 애들은 질문하고 싶을 때 손을 못 들어. 예전의 내가 그랬거든.',
    '나눗셈을 처음 가르칠 때 어떤 물건을 세어 보면 좋을지 벌써 생각했어.',
  ],
  심리학: [
    '고개를 끄덕이는 게 항상 동의한다는 뜻은 아니잖아. 제대로 듣는 법을 더 배우고 싶어.',
    '설문 문항 한 단어를 바꾸면 대답이 바뀌는 이유를 알아보고 싶어.',
  ],
  실용음악: [
    '혼자 맞춘 박자가 합주 때 한 번에 딱 맞는 순간을 또 느끼고 싶어.',
    '반주에 소리 하나를 빼니까 듣고 싶던 선율이 그제야 들려.',
  ],
}
function currentApplicationTalk(s, regular) {
  return s.conversations?.find((v) => v.year === year(s) && v.regular === regular)
}
function childCard(s, regular) {
  const existing = currentApplicationTalk(s, regular)
  if (existing) return colleges[existing.id]
  const t = s.temper
  const choices = colleges.filter(
    (c) => c.field === mainTrack(s) && (regular ? !eligibility(s, c) : !canApply(s, c.id, [])),
  )
  const wish = (c) => {
    const estimate = regular ? regularScore(s, c) : earlyScore(s, c)
    const delta = estimate - (regular ? c.cut : c.bar)
    const commute = nearby(s.area, c.area)
    const cost = offerCosts(s, c)
    // 관심 계열 안에서 도전 성향, 집에서 통학할 수 있는지, 요즘 활동과 닮았는지로 순서를 정한다.
    const target = t.competitive ? -2 : t.order ? 4 : 0
    const ownWork = {
      콘텐츠제작: 5,
      언론영상: 5,
      실용음악: 5,
      시각디자인: 5,
      국어국문: 4,
      체육교육: 3,
      식품영양: 2,
      환경공학: 2,
    }[c.major]
    const recent = s.history.slice(-18).filter((r) => r.hobby === ownWork).length
    return (
      -Math.min(8, Math.abs(delta - target) * 0.32) +
      (commute ? (s.피로 >= 55 || t.sensitive ? 4 : 1.5) : 0) +
      (s.현금 < cost.total && cost.fee < 350 ? 2 : 0) +
      Math.min(recent * 0.65, 3) +
      roll(s, '내가 접은 원서' + c.id) * 5
    )
  }
  return choices.map((c) => [c, wish(c)]).sort((a, b) => b[1] - a[1])[0]?.[0]
}
function discussApplication(s, regular, promise) {
  if (currentApplicationTalk(s, regular) || s.extra.부모시간 + 2 > s.personalHours) return null
  const c = childCard(s, regular)
  if (!c) return null
  const row = { year: year(s), regular, id: c.id, promise, when: stamp(s) }
  ;(s.conversations ??= []).push(row)
  s.extra.부모시간 += 2
  const words = promise
    ? '“꼭 합격하겠다는 건 아니야. 한 장은 내가 고르게 해 줘서 고마워.”'
    : s.temper.order
      ? '“왜 이 수업이 듣고 싶은지부터 적어 볼게. 비교할 때 그 줄부터 보자.”'
      : '“아직 바뀔 수도 있어. 그래도 여길 왜 고른 건지 이제 알겠지?”'
  applyEffects(s, promise ? '열정+2' : '스트레스-2')
  note(s, c.title + ' 이야기를 나눴다', words, 21, true)
  return words
}
function resolveApplicationTalk(s, regular, entries) {
  const t = currentApplicationTalk(s, regular)
  if (!t || t.resolved) return ''
  t.resolved = true
  t.sent = entries.includes(t.id)
  if (!t.promise) return ''
  if (!t.sent) s.broken++
  applyEffects(s, t.sent ? '신뢰+3 열정+1' : '신뢰-5 스트레스+3')
  const line = t.sent
    ? '“접수증이 진짜 나왔네.” 지원 목록의 한 줄을 아이가 직접 표시했다.'
    : '“빠진 거 알아. 안 될 수도 있다고 미리 얘기해 줬으면 좋았을 텐데.”'
  note(s, t.sent ? '직접 고른 한 장' : '접수증에 없는 이름', line, 21, true)
  return line
}
function applicationEcho(s, finalId) {
  const history = s.conversations || []
  const v =
    history.findLast((r) => r.id === finalId && r.resolved && r.sent) ||
    history.findLast((r) => r.resolved)
  if (!v) return ''
  const name = colleges[v.id].title
  if (!v.sent && v.promise)
    return (
      '“' + name + ' 지원 얘기 기억해? 그때 못 한 얘기가 아직 있어. 언제 한 번 같이 앉아서 해 보자.”'
    )
  if (v.sent && v.id === finalId)
    return '“' + name + ' 얘기를 제일 먼저 꺼냈던 날 기억하지? 그땐 수업표를 열 번도 더 봤어.”'
  if (v.sent)
    return (
      '“' +
      name +
      ' 원서에 내 이름을 쓴 건 잘한 것 같아. 다른 길로 와서도 그때 하려던 일은 종종 생각해.”'
    )
  return '“' + name + ' 수업표 펴고 같이 고민하던 거 기억해? 내 생각을 끝까지 얘기한 날이었어.”'
}

;
'use strict'
// 전공 수업과 활동 이력이 만날 때의 후일담. 어느 학교인지, 부모와 얼마나 가까운지는 참조하지 않는다.
// 각 행은 두 장면을 가르는 생활 습관, 장면 A와 B다. 가족의 편지는 이와 독립적으로 계산한다.
const workingLives = {
  의예과: [
    '환자',
    [
      '문턱이 낮은 진료실',
      '동네에서 아이들 이름을 가장 많이 아는 의사가 됐다. 학교가 끝날 무렵이면 대기실에서 웃는 소리가 난다.',
      24,
    ],
    [
      '기록지 여백의 질문',
      '수련을 마친 뒤에도 환자가 마지막에 했던 말을 따로 적었다. 서두르지 않는 설명을 들으러 먼 곳에서 오는 사람이 생겼다.',
      24,
    ],
  ],
  치의예과: [
    '손',
    [
      '보라색 틀니 상자',
      '방문 진료를 갈 때면 한쪽에 이름을 크게 적은 상자를 챙긴다. 오늘은 어르신이 보라색이 좋다고 하셨다.',
      24,
    ],
    [
      '무서운 소리의 정체',
      '어린 환자가 진료대에 올라오기 전 가장 큰 소리가 나는 도구부터 보여 준다. 긴장을 풀고 손을 펴는 순간을 기다린다.',
      24,
    ],
  ],
  한의예과: [
    '기록',
    [
      '계절이 바꾼 한 줄',
      '동네 어르신들이 아프다고 찾아온 날을 짚어 보니 모내기철이었다. 내년엔 한 달 앞서 찾아뵐 길을 그려 본다.',
      24,
    ],
    [
      '오래 듣는 진료',
      '한의원을 열고 첫 문진표에 잠은 어떤지, 하루 중 가장 바쁜 시간은 언제인지부터 묻는 칸을 만들었다.',
      24,
    ],
  ],
  약학과: [
    '과학',
    [
      '연구실의 불빛',
      '실패한 실험 노트를 지우지 않던 습관이 남아 있다. 제약 연구소에서 첫 공동 연구 발표를 마쳤다.',
      11,
    ],
    [
      '설명서보다 쉬운 말',
      '동네 약국에서 어르신에게 복약 시간을 큰 글씨로 그려 준다. 냉장고에 붙여 놓기 좋다는 답이 돌아왔다.',
      25,
    ],
  ],
  간호학: [
    '움직임',
    [
      '비 오는 날의 방문 가방',
      '방문 간호를 시작한 뒤 가방 옆주머니에 여벌 양말이 생겼다. 퇴원한 분의 집까지 버스에서 내려 한참 걸었다.',
      7,
    ],
    [
      '첫 야간 인계',
      '병동의 조용한 새벽. 신규 간호사에게 물려준 수첩 첫 장에 ‘모르면 같이 물어보자’고 적었다.',
      24,
    ],
  ],
  초등교육: [
    '발표',
    [
      '합창단 맨 뒷줄',
      '무대 뒤에서 어린 단원들의 옷깃을 펴 준다. “뒷줄도 사진에 다 나와요?” 어릴 적 자신이 했던 질문이 들린다.',
      23,
    ],
    [
      '첫 번째 가정통신문',
      '시간도 준비물도 글씨를 크게 썼다. 첫 줄은 “아이와 달력에 동그라미를 해 주세요.” 퇴근길 부모들이 버스 안에서 읽을 수 있도록 한 장으로 끝냈다.',
      2,
    ],
  ],
  컴퓨터공학: [
    '탐구',
    [
      '야간 버스의 빈자리',
      '막차가 자주 만원인 정류장을 찾아내는 일을 맡았다. 검토용 지도에 한때 자신이 서 있던 골목이 찍혀 있다.',
      22,
    ],
    [
      '첫 사용자는 열세 명',
      '학교 방송부 시간표가 자꾸 꼬인다던 후배를 위해 작은 프로그램을 만들었다. 앱을 고치는 첫 회의는 방과 후 분식집에서 열렸다.',
      14,
    ],
  ],
  경영학: [
    '현장',
    [
      '첫 손님의 발걸음',
      '상인들과 가게 앞에 서서 어느 쪽에서 손님이 오는지 지켜봤다. 행사 매대를 다섯 걸음 옮겼더니 시장 끝까지 사람이 돌았다.',
      14,
    ],
    [
      '가장 자주 지운 칸',
      '작은 공연장의 살림을 맡았다. 아무리 계산해도 적자인 수요일 낮 공연을 남기려고 일주일 내내 협찬사를 찾아다녔다.',
      33,
    ],
  ],
  언론영상: [
    '발표',
    [
      '누구의 저녁인가요',
      '밤 열 시에 끝나는 일터를 취재한다. 첫 회에 야간 근무를 마치고 학원 앞에서 아이를 기다리는 사람이 나왔다.',
      26,
    ],
    [
      '열한 초의 침묵',
      '처음 맡은 다큐멘터리의 마지막 인터뷰. 말이 끊긴 부분을 자르지 않고 남겼다. 시사회에서 그 장면 얘기가 가장 길었다.',
      26,
    ],
  ],
  국어국문: [
    '기록',
    [
      '서점 한쪽의 첫 책',
      '통학 버스에서 쓰던 짧은 글들을 모아 작은 책을 냈다. 출간 행사 첫 질문은 중학교 때 짝이 해 주었다.',
      15,
    ],
    [
      '듣고 적은 동네말',
      '동네에서만 쓰던 말이 하나둘 사라져서 녹음기를 들고 시장을 돈다. 할머니의 목소리로 뜻풀이를 듣는 사전을 만들었다.',
      15,
    ],
  ],
  경제학: [
    '탐구',
    [
      '막차 한 대의 값',
      '야간 버스를 한 대 늘렸을 때 사람들이 돌려받는 시간을 계산했다. 보고서 끝에 늦은 귀갓길에 대한 짧은 면담도 실었다.',
      22,
    ],
    [
      '아이들의 첫 가계부',
      '청소년 경제 교실에서 첫 수업을 맡았다. 이번 달 돈이 모자란다는 아이가 하굣길에 사 먹는 저녁값을 빼먹은 걸 함께 발견했다.',
      2,
    ],
  ],
  반도체공학: [
    '탐구',
    [
      '작은 점이 나타난 날',
      '검사 화면에서 일정한 간격으로 다시 나타나는 점을 찾았다. 퇴근하던 동료가 발길을 돌려 옆자리에 앉았다.',
      11,
    ],
    [
      '작업복 주머니의 그림',
      '새 팀원들에게 장비를 설명할 때마다 그렸던 그림을 모았다. 교대 근무가 바뀌는 시간, 그 그림이 붙은 수첩이 건너간다.',
      33,
    ],
  ],
  기계공학: [
    '손',
    [
      '수리하는 토요일',
      '회사에선 설비를 설계한다. 토요일이면 자전거를 고치러 온 동네 아이 손에 꼭 맞는 공구를 찾아 준다.',
      34,
    ],
    [
      '소리를 따라간 일주일',
      '새 모델에서 한 번씩 나는 소리를 찾으러 버스를 탔다. 운동장 옆 과속방지턱을 지나는 순간 녹음기의 눈금이 뛰었다.',
      7,
    ],
  ],
  사회복지: [
    '현장',
    [
      '계단 아래의 상담실',
      '거동이 불편한 주민의 얘기를 듣고 아파트 관리실 한쪽을 빌렸다. 처음 온 분이 옆집 친구를 데려와도 되는지 물었다.',
      5,
    ],
    [
      '분홍색 서류철',
      '돌봄 신청이 어렵다는 가족을 만날 때마다 안내문을 조금씩 고쳤다. 분홍색 한 장으로 줄인 신청 순서를 동네 학교에도 돌렸다.',
      33,
    ],
  ],
  시각디자인: [
    '손',
    [
      '처음 와도 길을 잃지 않게',
      '역 환승 표지판을 새로 그렸다. 처음 온 사람이 어디서 속도를 늦추는지 보려고 출근길보다 한 시간 먼저 집을 나선다.',
      22,
    ],
    [
      '세 번째 표지',
      '첫 소설의 표지 시안을 작가에게 보냈다. 책을 다 읽고 나면 표지에 있던 빈 의자의 뜻을 알 수 있다.',
      15,
    ],
  ],
  콘텐츠제작: [
    '발표',
    [
      '한밤의 제작 회의',
      '작은 웹 예능의 첫 촬영을 마쳤다. 출연자보다 먼저 웃는 목소리가 녹음돼서 이번엔 자기 얼굴도 자막 옆에 넣었다.',
      26,
    ],
    [
      '화면 밖에 내 이름',
      '마을 행사 영상을 편집하다 독립 제작사 일을 맡았다. 엔딩 자막 끝에 자기 이름을 직접 올렸다.',
      26,
    ],
  ],
  체육교육: [
    '움직임',
    [
      '마지막 한 바퀴',
      '기록을 재기 전에 운동장 크기부터 같이 쟀다. 늘 체육복을 잊었다던 학생이 오늘은 마지막 한 바퀴를 더 뛰고 돌아왔다.',
      13,
    ],
    [
      '반 대항전의 새 규칙',
      '한 사람도 공을 못 만지고 끝나는 일이 없도록 규칙을 바꿨다. 체육 시간마다 심판만 보겠다던 아이가 운동화 끈을 고쳐 맸다.',
      13,
    ],
  ],
  환경공학: [
    '탐구',
    [
      '비가 온 다음 아침',
      '하천 모니터링을 맡은 날. 비가 오면 운동화를 두 켤레 챙긴다. 매주 같은 다리에서 관찰해 온 작은 물고기 떼가 돌아왔다.',
      34,
    ],
    [
      '지붕 위에 내린 비',
      '빗물이 모이는 길을 아이들과 함께 그렸다. 학교에 새로 생긴 정원에 첫 물을 줬다는 사진 한 장이 도착했다.',
      13,
    ],
  ],
  자율전공: [
    '기록',
    [
      '두 학과 사이의 빈 시간',
      '과학 글쓰기를 배워 실험실을 취재한다. 연구자가 그린 그림과 독자가 이해한 그림을 한 페이지 위에 포개는 일을 좋아한다.',
      15,
    ],
    [
      '처음 만든 시간표',
      '전공을 바꿀 때 만난 선배와 진로 탐색 모임을 열었다. 첫날은 하고 싶은 일보다 일주일 중 제일 좋았던 시간을 물어본다.',
      8,
    ],
  ],
  소프트웨어: [
    '기록',
    [
      '고친 사람의 이름',
      '오래 쓰던 프로그램의 작은 오류를 고쳤다. 외국에서 온 감사 편지를 번역하다 보니 자기 이름이 다음 버전의 변경 기록에 들어 있다.',
      33,
    ],
    [
      '한 손으로 열리는 메뉴',
      '짐이 많으면 화면 위쪽이 안 닿는다는 이야기를 들었다. 팀원들에게 가방을 하나씩 들려 주고 다시 시험해 봤다.',
      33,
    ],
  ],
  문화기획: [
    '현장',
    [
      '막이 오른 날',
      '작은 공연의 기획을 맡았다. 객석이 반밖에 차지 않아도 무대 뒤에는 사람들의 이름이 빼곡했다.',
      23,
    ],
    [
      '오래된 사진을 빌려주세요',
      '사라질 동네 극장의 마지막 행사를 열었다. 오래전 그 객석에서 찍은 사진을 들고 사람들이 한 명씩 들어왔다.',
      23,
    ],
  ],
  식품영양: [
    '탐구',
    [
      '국자 한 번의 차이',
      '조리실에서 같은 양을 매일 담는 일이 얼마나 어려운지 배웠다. 영양사로 만든 첫 메뉴의 잔반량을 작은 공책에 따로 적었다.',
      21,
    ],
    [
      '같이 먹는 식탁',
      '알레르기가 있는 아이도 같은 모양의 간식을 먹을 수 있도록 식단을 바꿨다. 급식실 앞 건의함에 그림 한 장이 들어왔다.',
      21,
    ],
  ],
  AI융합: [
    '탐구',
    [
      '버스 안에서 들은 목소리',
      '음성 안내가 자꾸 놓치는 동네 이름을 찾았다. 다른 지역에서 자란 동료들과 그 이름을 몇 가지 방법으로 소리 내어 읽었다.',
      22,
    ],
    [
      '모델이 틀린 문제들',
      '학생들이 특히 헷갈리는 질문을 모아 학습 도구를 만든다. 첫 번째 수업에서는 오히려 기계가 자신 있게 틀린 답을 찾아본다.',
      2,
    ],
  ],
  심리학: [
    '기록',
    [
      '설문지의 빈칸',
      '청소년 연구팀에 들어갔다. 아이가 고를 수 있는 답이 없어서 비워 둔 문항을 찾아 다음 조사부터는 질문을 바꾸기로 했다.',
      33,
    ],
    [
      '질문하는 법을 배우다',
      '상담 수련을 시작했다. 집에 돌아오는 길, 해 줄 말을 생각하느라 놓친 이야기를 잊지 않으려고 공책을 편다.',
      5,
    ],
  ],
  실용음악: [
    '발표',
    [
      '앙코르가 끝나고',
      '연주가 끝나자 객석의 아이가 악기를 만져 봐도 되냐고 물었다. 다음 공연은 무대 위에 작은 의자를 하나 더 놓기로 했다.',
      23,
    ],
    [
      '소리로 만든 골목',
      '영상에 들어갈 음악을 만든다. 가장 최근 쓴 곡은 어릴 때 다니던 분식집 문에 달린 종소리로 시작한다.',
      26,
    ],
  ],
}
function workAfterSchool(s, c, m, practice) {
  const work = workingLives[c.major]
  if (!work)
    return [
      '손으로 고른 길',
      '면접에서 전공을 고른 이유를 묻자 낡은 공책부터 꺼냈다. 드디어 자기 말로 설명할 수 있었다.',
      8,
    ]
  const t = s.temper
  const style = {
    환자: t.social,
    손: t.detail || practice.sports >= 12 || practice.experiments >= 15,
    기록: practice.story >= 11 || (t.order && m.steady >= 60),
    과학: s.과학 > s.표현 || practice.experiments >= 13,
    움직임: practice.sports >= 10 || (t.social && m.spirit >= 65),
    현장: t.social || (s.친구 > 72 && m.spirit > 52),
    탐구: practice.experiments >= 10 || (t.reason && m.steady >= 55),
    발표: t.social || (s.표현 > 84 && m.spirit >= 72),
  }
  return work[style[work[0]] ? 1 : 2]
}

;
'use strict'
// 진학, 그 뒤의 일, 가족 관계, 부부의 생활은 각각 판정한다.
const endings = {
  home: [
    '우리 집 금요일',
    '집 앞 정류장에 닿으면 가족 대화방에 한 글자만 올린다. “밥?” 짧은 답이 두 개 올라오고, 누군가 수저를 세 벌 놓는다.',
  ],
  distance: [
    '택배 송장에 남은 안부',
    '설날 아침에야 안부가 왔다. 집에 갈 날짜는 아직 못 정했다고 했다. 반찬을 보내려고 적어 둔 주소 끝에 물음표가 남아 있다.',
  ],
  repair: [
    '요즘은 십 분씩',
    '한동안 성적 얘기밖에 못 했다. 지난달부터는 일요일마다 딱 십 분만 통화한다. 어제는 알람이 울려도 먼저 끊지 않았다.',
  ],
  breath: [
    '쉬었다 갈 수 있는 집',
    '한동안 쉬어도 될지 묻는 목소리가 떨렸다. 그날 셋이서 가장 먼저 지운 것은 냉장고에 붙어 있던 복귀 날짜였다.',
  ],
  uneven: [
    '한 사람에게 먼저',
    '먼저 소식을 들은 쪽이 다른 한 사람에게 전하려다 멈춘다. “네가 얘기할 때까지 기다릴게.” 저녁을 먹는 시간이 조금씩 길어진다.',
  ],
  separate: [
    '서로의 토요일',
    '매주 오던 아이가 이젠 한 달에 한 번 온다. 주말에 뭐 했냐고 물으면 며칠 뒤 제법 긴 사진 편지가 온다.',
  ],
  listener: [
    '내 편이던 뒷좌석',
    '어려운 일이 생긴 날이면 둘이 차에 오른다. 목적지는 없다. 예전 학원 앞을 지나면서야 오늘 있었던 일을 꺼낸다.',
  ],
}
function endingMetrics(s) {
  const rows = s.record.length
    ? s.record
    : [
        {
          trust: s.신뢰,
          other: s.다른신뢰,
          stress: s.스트레스,
          bond: s.부부,
          diligence: s.성실,
          drive: s.열정,
          tired: s.피로,
        },
      ]
  const blend = (k, v) =>
    round(mean(rows.map((r) => r[k])) * 0.4 + mean(rows.slice(-24).map((r) => r[k])) * 0.32 + v * 0.28)
  return {
    self: blend('trust', s.신뢰),
    partner: blend('other', s.다른신뢰),
    stress: blend('stress', s.스트레스),
    bond: blend('bond', s.부부),
    steady: blend('diligence', s.성실),
    spirit: blend('drive', s.열정),
    tired: blend('tired', s.피로),
  }
}
function relationshipEnding(s, m) {
  const warmth =
    (m.self + m.partner) / 2 +
    (m.bond - 60) * 0.14 -
    Math.min(9, s.broken * 1.7) -
    Math.max(0, m.stress - 44) * 0.22
  if (warmth < 43 || Math.max(m.self, m.partner) < 40) return 'distance'
  if (Math.abs(m.self - m.partner) > 30) return 'uneven'
  if (m.stress > 60 || m.tired > 69) return warmth >= 62 ? 'breath' : 'repair'
  if (warmth < 60) return 'repair'
  if (warmth >= 72 && s.history.filter((r) => r.driver === 0 || r.withMe > 0).length > 16)
    return 'listener'
  return warmth >= 73 ? 'home' : 'separate'
}
function careerEnding(s, c, m) {
  const t = s.temper,
    creative = s.history.filter((v) => v.hobby === 5).length + (s.flags.video || 0) * 1.5
  const story = s.history.filter((v) => v.hobby === 4).length
  const sports = s.history.filter((v) => v.hobby === 3).length
  const experiments = s.history.filter((v) => v.hobby === 2).length,
    match = c && c.field === mainTrack(s)
  const risk = roll(s, 'afterlife', 0)
  if (m.stress > 72 && m.spirit < 42)
    return [
      '속도를 늦춘 해',
      '남들이 다 잡은 기회를 놓칠까 불안했다. 한동안 쉬고 수영부터 배웠다. 요즘은 처음 해 본 일들을 한 줄씩 쓴다.',
      6,
    ]
  if (
    creative >= 13 &&
    m.steady >= 56 &&
    (s.표현 >= 65 || creative >= 22) &&
    risk < 0.49 + s.행운 * 0.003
  )
    return [
      '구독자 십만 번째 밤',
      '급식 먹고 촬영한 학교 방송부 영상부터였다. 아무도 안 보던 채널에 매주 한 편씩 올렸다. 처음 받은 광고비로 산 것은 편집용 의자와 가족용 마이크였다.',
      26,
    ]
  if (m.spirit < 37 && m.steady > 55)
    return [
      '남의 목표를 내려놓고',
      '주어진 일은 끝까지 해냈다. 이제야 마음에 남는 일을 찾아보겠다며 야간 강좌의 맨 앞자리로 갔다.',
      15,
    ]
  const practice = { creative, story, sports, experiments }
  // 하나의 예상 진로 밖에서 오래 해 온 일로 옮겨 가기도 한다.
  if (c && ['의예과', '치의예과', '한의예과', '약학과', '간호학', '초등교육'].includes(c.major))
    return workAfterSchool(s, c, m, practice)
  if (creative >= 13 && c?.major !== '콘텐츠제작' && c?.major !== '언론영상')
    return workingLives.콘텐츠제작[2]
  if (story > 11 && s.국어 > 76 && (!c || (story > 22 && c.major !== '국어국문')))
    return workingLives.국어국문[1]
  if (sports >= 10 && m.spirit > 60 && (!c || (sports >= 20 && c.major !== '체육교육')))
    return [
      '운동장의 저녁 반',
      '퇴근 후 아이들과 뛰기로 했다. 동네 생활체육 모임의 첫 규칙은 늦더라도 누구든 들어와도 된다는 것.',
      13,
    ]
  if (experiments >= 10 && m.steady >= 55 && (!c || (experiments > 20 && c.field !== 1)))
    return [
      '오늘도 시제품',
      '손바닥만 한 장치가 작동하는 순간, 작업실 단체 채팅에 동영상을 보냈다. 첫 댓글은 “이번에도 단위 썼지?”였다.',
      11,
    ]
  if (!c) {
    if (m.steady >= 56)
      return [
        '첫 월급의 쓰임',
        '직업 훈련을 마치고 현장에 들어갔다. 첫 급여명세서를 펼쳐 보고 자기가 좋아하는 일을 더 배울 돈부터 떼어 놓는다.',
        22,
      ]
    if (t.social && s.친구 >= 55)
      return [
        '둘이 빌린 가게',
        '학교 친구와 주말에만 여는 작은 가게를 빌렸다. 비가 온 첫날에는 손님이 둘뿐이었지만 둘 다 다음 주에 또 오겠다고 했다.',
        14,
      ]
    return [
      '진로를 묻는 대신',
      '정류장 앞 작은 가게에서 일을 시작했다. 올해는 무엇이 되고 싶은지보다 오늘 어떤 일이 재미있었는지부터 적는다.',
      12,
    ]
  }
  if (!match && s.자율 > 57)
    return [
      '원래 전공 옆에',
      '전공은 입학 때 그대로다. 하지만 매주 기다리는 건 다른 학과 수업이다. 두 분야를 묶은 졸업 작품에 이름을 올렸다.',
      8,
    ]
  return workAfterSchool(s, c, m, practice)
}
function epilogue(s, id) {
  const c = colleges[id],
    metrics = endingMetrics(s),
    tie = relationshipEnding(s, metrics)
  const [headline, body, place] = careerEnding(s, c, metrics)
  const duo =
    metrics.bond > 78
      ? '둘은 바쁘던 저녁 시간에 저녁 산책을 시작했다.'
      : metrics.bond < 43
        ? '당번표를 떼고 나서야 서로가 미뤄 온 일들을 듣기 시작했다.'
        : '한 사람은 요리를, 다른 한 사람은 오래 접어 둔 취미를 다시 시작했다.'
  const cost = c ? offerCosts(s, c) : null
  const memories = s.album.filter(
    (v, i) => i === 0 || i === Math.floor(s.album.length / 2) || i === s.album.length - 1,
  )
  const t = s.temper
  const signature =
    parents(s)[0] +
    '가 남긴 ' +
    (s.flags.memory || '낡은 가족 달력') +
    '. ' +
    s.name +
    '의 가방에 넣어 준 마지막 물건이다.'
  const echo =
    (t.social
      ? '일을 하다 막히면 먼저 사람부터 찾는다. 머릿속에 든 생각을 쏟아내다 중요한 걸 빠뜨리기도 한다.'
      : '회의 시간에는 말을 아낀다. 돌아오는 길에야 떠오른 답을 다음 날 메모로 건넨다.') +
    ' ' +
    (t.order
      ? '독립한 뒤에도 냉장고에는 작은 달력이 붙어 있다.'
      : '일정표엔 늘 새 계획이 들어갈 여백을 남겨 둔다.')
  const trait =
    vibe(s) +
    '에 가까운 모습. ' +
    (t.detail ? '작은 차이를 먼저 알아봤다.' : '연결되지 않던 두 가지를 함께 떠올렸다.') +
    ' ' +
    (t.reason ? '납득할 때까지 이유를 찾았다.' : '사람들의 표정부터 읽었다.') +
    ' ' +
    (t.sensitive ? '큰 소리가 가라앉을 때까지 한참 걸렸다.' : '낯선 곳에도 제법 금방 적응했다.')
  const origin = { seed: s.seed, name: s.name, family: { ...s.family }, rewind: s.rewind || '' }
  const counts = {
    pledges: s.pledges,
    broken: s.broken,
    rides: sum(s.history.map((h) => h.withMe || 0)),
  }
  if (s.history.every((h) => h.actions)) {
    const keys = s.history.flatMap((h) => h.actions)
    counts.listen = keys.filter((k) => k === 'listen').length
    counts.news = keys.filter((k) => k === 'success' || k === 'caution').length
    counts.agreed = s.history.filter((h) => h.agreed).length
  }
  return {
    id,
    metrics,
    origin,
    counts,
    chosen: applicationEcho(s, id),
    headline,
    body,
    place,
    tie,
    duo,
    memories,
    years: schoolYears(s),
    quote: lastWords(s, metrics),
    keepsakes: s.keepsakes,
    cost,
    signature,
    trait,
    echo,
    runId: [s.seed, s.turn, s.family.mom, s.family.girl, s.family.diff, s.edition || ''].join('-'),
    title: c ? c.title + ' 입학' : '대학 진학을 내려놓은 봄',
    description: c
      ? s.admission +
        ' · ' +
        (s.admission === '수시' ? c.kind : s.admission === '추가모집' ? '결원 선발' : c.group + '군') +
        ' · ' +
        (year(s) === 10 ? '한 번 더 도전한 해' : '졸업하던 해')
      : '원서를 접고 다음 일정을 직접 정했다.',
  }
}
function enroll(s, id) {
  if (
    s.end ||
    !(
      id === -1 ||
      (s.offers.includes(id) && s.registered === id && s.credits >= 192 && !eligibility(s, colleges[id]))
    )
  )
    return false
  s.end = epilogue(s, id)
  if (s.end.cost) {
    const net = s.현금 - s.end.cost.total
    s.end.loan = Math.max(0, -net)
    s.현금 = Math.max(0, net)
  }
  s.end.money = {
    cash: s.현금,
    deposit: s.보증금,
    debt: s.debt + (s.end.loan || 0),
    lessons: s.costs.학비,
    extra: s.costs.추가소득,
  }
  return true
}

// 월별 기록을 학년으로 묶어 현재 가족과 졸업 앨범 양쪽에서 사용한다.
function schoolYears(s) {
  const groups = []
  for (const row of s.record) {
    const id = Math.floor(row.turn / 12)
    if (!groups[id]) groups[id] = []
    groups[id].push(row)
  }
  return groups.flatMap((rows, n) => {
    const item = { label: grades[n], months: rows.length }
    for (const k of ['trust', 'other', 'bond', 'diligence', 'stress', 'tired', 'drive'])
      item[k] = Math.round(mean(rows.map((row) => row[k])))
    return [item]
  })
}
function lastWords(s, m) {
  const t = s.temper
  if (m.self < 36)
    return t.reason
      ? '“안부를 물을 땐, 내가 대답을 끝낼 때까지 조금만 기다려 줬으면 좋겠어.”'
      : '“지금도 번호가 뜨면 그날 무슨 얘길 들었는지부터 떠올라. 천천히 다시 시작하자.”'
  if (m.stress > 64 || m.tired > 70)
    return t.order
      ? '“다음에 만날 땐 계획표는 두고 나갈게. 별일 없이 먹던 저녁이 그립다.”'
      : '“내가 아무것도 안 해도 되던 날 기억나? 그날 하루만 더 있으면 좋겠어.”'
  if (s.broken > 4) return '“다음에 하자고 한 것 중에 못 한 거, 하나는 아직 생각나. 이번 일요일 어때?”'
  if (m.steady > 65 && m.self > 70)
    return t.social
      ? '“이번엔 내가 자리를 잡을게. 우리 셋이 같이 먹자. 얘기할 게 진짜 많아.”'
      : '“바빠도 금요일에 쓰던 짧은 메모는 안 빼먹었어. 집에 오면 냉장고부터 봐.”'
  if (m.bond >= 76)
    return '“두 사람이 늦은 밤 부엌에서 웃던 소리가 아직 기억나. 그날은 잠이 참 잘 왔어.”'
  if (m.self > 68 && s.keepsakes.some((r) => r.resolved === 'kept'))
    return '“우리가 봄에 한 약속 중에 지켰던 거 있잖아. 나도 요즘 그런 어른이 되고 싶어.”'
  return t.detail
    ? '“아직도 물병에 이름 쓴 종이가 붙어 있어. 지울까 하다 그냥 뒀어.”'
    : '“학원 끝나고 집에 올 때 하던 엉뚱한 얘기를 가끔 생각해. 다 기억하지?”'
}
const exampleLetters = [
  ['같은 의예과 · 우리 집 금요일', '진학에 힘쓰며 서로의 저녁도 지킨 집'],
  ['같은 의예과 · 오랜만의 연락', '성실하게 공부했지만 가족의 약속이 자주 어긋난 집'],
  ['대학 대신 · 첫 제작비', '매주 영상을 한 편씩 만들었던 집'],
]
// 비교 체험용으로 만든 이력. 첫 두 장은 동일한 아이·학과에 가족 기록만 바꾼다. 결말 문구는 본편과 같은 판정을 쓴다.
function exampleFamily(setup, index) {
  const z = makeFamily({ ...setup, random: false }, 115)
  const far = index === 1,
    creator = index === 2
  z.turn = 119
  clearMonth(z)
  z.sample = 'letters'
  z.example = index
  z.credits = 192
  z.admission = creator ? '' : '수시'
  z.registered = creator ? null : 0
  z.offers = creator ? [] : [0]
  z.성실 = 82
  z.열정 = 77
  z.표현 = 88
  z.과학 = 94
  z.자율 = 76
  z.interests = creator ? [5, 3, 6, 30] : [5, 3, 30, 6]
  z.현금 = 1890
  z.피로 = far ? 62 : 31
  z.스트레스 = far ? 68 : 24
  z.신뢰 = far ? 24 : 89
  z.부부 = far ? 39 : 86
  z.다른신뢰 = far ? 53 : 79
  z.broken = far ? 7 : 1
  z.flags.memory = '첫 합창 때 맨 앞줄에서 찍은 사진'
  z.flags.video = creator ? 5 : 0
  z.costs.학비 = creator ? 1250 : 4080
  z.costs.추가소득 = 670
  for (let turn = 0; turn < 119; turn++) {
    const elapsed = turn / 118
    const wave = Math.round(Math.sin(turn / 8) * 5)
    const soften = (a, b) => limit(a * (1 - elapsed) + b * elapsed + wave)
    z.record.push({
      turn,
      trust: soften(71, z.신뢰),
      other: soften(67, z.다른신뢰),
      bond: soften(71, z.부부),
      stress: soften(25, z.스트레스),
      tired: soften(18, z.피로),
      drive: soften(68, z.열정),
      diligence: soften(48, 82),
    })
    z.history.push({
      turn,
      hobby: creator && turn % 4 === 0 ? 5 : 0,
      driver: turn % 9 ? 2 : 0,
      withMe: turn % 9 ? 0 : 1,
    })
  }
  for (const [turn, title, body, place] of [
    [0, '첫 공연', '카메라를 흔들자 뒷줄에서 작은 손이 올라왔다.', 23],
    [
      51,
      creator ? '소리가 먼저인 영상' : '저녁 열 시의 엘리베이터',
      creator
        ? '수업이 끝난 복도를 혼자 걸으며 발자국 소리를 녹음했다.'
        : far
          ? '저녁을 같이 먹자던 말은 이번에도 지키지 못했다.'
          : '오늘 재미있었던 일은 현관까지 가는 동안 다섯 번이나 바뀌었다.',
      creator ? 26 : 21,
    ],
    [
      116,
      '수능 날',
      far
        ? '“잘 봤어.” 말이 끝나자 이어폰을 꽂았다.'
        : '“오늘은 우리 셋이 뭐 먹지?” 휴대폰을 들고 뛰어왔다.',
      28,
    ],
  ]) {
    z.turn = turn
    note(z, title, body, place, true)
  }
  z.turn = 119
  enroll(z, creator ? -1 : 0)
  return z
}

;
'use strict'
// 학년 묶음·장소·제목·대사·두 가지 행동과 결과. 효과는 선택 후에 보여 준다.
const everyday = `
0|16|아파트 정문이 두 개|학원 버스가 후문에 섰단다. 아이가 경비실 전화로 울먹인다.|함께 길을 두 번 걸어 본다|부모시간+3 신뢰+4 자율+2|정류장이 가까운 반에 문의한다|현금-4 배우자-3 피로-3
0|21|하교 문자 한 통|집에 왔다는 문자 뒤로 한 시간이 조용하다. 전화기 너머로 만화 소리가 난다.|알람을 맞추고 같이 간식 챙기기|부모시간+2 자율+3|근처 돌봄 프로그램에 문의하기|현금-5 친구+4
0|2|칠판의 오늘 할 일|알림장에 ‘가위’만 쓰여 있다. 무얼 자르는 날인지 기억이 안 난다.|알림장을 친구와 대조한다|친구+3 자율+2|학교 알림 앱을 같이 확인한다|성실+3 부모시간+1
0|10|받아쓰기 뒷장|틀린 낱말 밑에 조그맣게 새 이름이 적혀 있다. 창밖에 처음 보는 새가 왔단다.|동네 도감에서 찾아본다|과학+1 열정+4|그 낱말로 한 문장 만들어 본다|국어+1 신뢰+2
0|14|분식집 천 원|옆 반 친구가 자꾸 간식을 사 준대. 다음 주엔 나도 사 주고 싶어.|같이 먹을 작은 간식 준비|현금-1 친구+4|용돈 쓰임을 먼저 정하기|자율+3 성실+2
0|13|수영 가방 챙겼어?|첫 생존수영 날. 물에 얼굴을 넣을 생각에 배가 아프다며 슬리퍼부터 찾는다.|선생님께 무서운 점 말씀드리기|스트레스-6 신뢰+3|함께 수영장에 익숙해지기|부모시간+4 현금-2 열정+4
0|16|친구가 다른 반이래|아이 손에 실내화 주머니가 두 개다. 친구에게 주려고 기다리는 중이란다.|같이 기다리기|부모시간+2 친구+5|약속 시간을 아이가 정하기|자율+3 신뢰+2
0|15|도서관 연체표|대출 정지 기간이 꼭 읽고 싶은 신간 예약일과 겹쳤다.|열람실에서 함께 읽는다|국어+1 부모시간+3|다음 대출일을 스스로 써 둔다|성실+3 자율+2
0|7|차에서 잠들었네|벨트를 풀어주려는데 손에 아직 학습지 연필이 들려 있다.|오늘 한 장은 쉬자|피로-8 스트레스-4|다음 날 오전에 함께 풀자|수학+1 부모시간+2
0|2|대회 대신 응원단|달리기 대표는 떨어졌다. 이름표를 구겨 가방에 넣었다.|응원 깃발을 디자인한다|예술+2 친구+4|근처 공원에서 기록을 재 본다|부모시간+2 성실+3 피로+2
0|23|피아노를 그만둘래|발표회에서 음을 한 번 놓쳤다. 문을 닫고 들어가서도 두 소절을 계속 흥얼거린다.|한 달 쉬기로 약속|열정+3 신뢰+4|좋아하는 노래로 바꾸기|현금-7 표현+1 예술+2
0|2|빨간 펜 세 자루|틀린 곳마다 선이 너무 굵어 아이 풀이가 가려졌다.|풀이를 다시 말로 들어 본다|부모시간+3 표현+1|틀린 곳에 작은 점만 찍는다|성실+2 스트레스-3
0|21|책가방 속 물통|책 뒤가 전부 젖었다. 수업 시작까지 이십 분 남았다.|먼저 학교에 이야기한다|부모시간+2 신뢰+4|아이가 직접 도움을 청한다|자율+3 표현+1
0|0|주말마다 조부모님 전화|할머니는 받아쓰기 몇 점이냐고 묻는다. 아이가 내 얼굴을 본다.|학교에서 웃은 일부터 말한다|신뢰+3 표현+1|가족이 따로 시험 얘기를 조율한다|부부+4 예민-3
0|6|킥보드 대신 걸어갈래|등굣길 문방구 강아지가 창밖을 본다. 아침마다 인사하고 싶단다.|십 분 일찍 걸어 나간다|부모시간+2 열정+4|주말에 함께 산책한다|신뢰+3 피로-3
0|1|밤에 울린 반 알림|내일 가져갈 물건이 하나 더 생각났다며 친구가 늦게 메시지를 보냈다.|침실 바깥에서 충전한다|피로-4 집중+3|스스로 알림 끄는 법을 배운다|자율+3 신뢰+2
1|1|인강 재생 속도|두 배속으로 다 들었는데 오늘의 퀴즈에는 손이 멈춘다.|한 단원만 천천히 보기|집중+3 자율+2|친구에게 설명할 예시 고르기|표현+1 친구+3
1|3|진도표에 없는 주|학교는 분수 응용을 배우는데 학원은 다음 학기 첫 장으로 넘어갔다.|같은 반 아이들과 복습 약속|수학+1 친구+2|학원에 진도 조정 요청|부모시간+2 스트레스-4
1|2|영재원 공개 수업|신청 조건보다 먼저 ‘주말 축구 못 가는 거야?’라고 묻는다.|체험 하루만 가 본다|자연+3 부모시간+3|축구 약속을 지킨다|신뢰+4 친구+3
1|21|학습지 자동이체|지난달에 끝난 줄 알았는데 한 번 더 빠졌다. 못 푼 종이는 두껍다.|약관을 대조해 다음 달 정리|부모시간+2 예민-3|남은 것만 요일별로 나눈다|성실+3 피로+2
1|15|독서 퀴즈와 만화책|아이가 책을 집어 든 이유는 그림이다. 퀴즈는 글만 묻는다.|한 장면을 네 컷으로 옮긴다|예술+3 표현+1|비슷한 주제의 얇은 책을 읽는다|인문+2 국어+1
1|23|반장 연설문|공약이 온통 급식 메뉴다. 교실에서 실천할 수 있는 건 뭐가 있을까?|아이디어를 친구에게 묻는다|친구+4 표현+1|가능한 공약 하나만 남긴다|자율+3 성실+2
1|13|체육복이 짧아졌다|지난 학기엔 바짓단을 두 번 접었다. 체육 있는 수요일이 신경 쓰인다.|한 치수 큰 걸 산다|현금-4 스트레스-4|학교 나눔 장터를 같이 둘러본다|부모시간+2 신뢰+3
1|10|엄마표와 아빠표|나눗셈 풀이를 두 사람이 서로 다르게 가르쳤다. 아이가 지우개를 탁 내려놓는다.|학교에서 쓴 풀이로 맞춘다|수학+1 부부+4|오늘은 아이가 선생님|표현+1 열정+4
1|16|같은 단지 다른 학원|늘 같이 내려오던 친구가 심화반으로 옮겼다. 엘리베이터가 조용하다.|주말 운동 약속을 잡는다|친구+5 스트레스-3|아이에게 반을 옮기고 싶은지 묻는다|자율+2 신뢰+4
1|5|상담은 평일 낮뿐|담임과 통화할 수 있는 시간과 직장 주간회의가 겹친다.|아침 전화 가능 여부 문의|체력-3 신뢰+3|배우자가 대신 참석하고 메모 공유|배우자-4 부부+4
1|26|촬영 버튼을 눌렀다|블록 만드는 영상을 올리고 싶단다. 창밖에 동 이름이 보인다.|공개 범위와 배경부터 확인|부모시간+3 예술+3 자율+3|가족끼리 첫 상영회|표현+1 신뢰+4
1|13|미세먼지 주의보|운동장 수업이 체육관으로 옮겨졌다. 방과후 체육도 쉬는 날이다.|거실에서 체조 함께하기|부모시간+2 피로-4|집 근처 실내 수업 알아보기|현금-3 친구+3
1|0|중고로 산 문제집|답이 연필로 아주 작게 적혀 있다. 한 장씩 지우다 저녁이 됐다.|답이 맞는지 검토해 보기|수학+1 집중+2|빈 문제 위주로 다시 구성|부모시간+3 성실+3
1|6|친구들끼리만 간대|문구점과 도서관 사이를 나란히 다녀오고 싶다. 부모가 어디까지 따라가야 할까?|만날 곳과 시간만 정한다|자율+4 친구+3|중간 지점에서 한 번 합류|부모시간+2 신뢰+2
1|11|관찰 일지의 마지막 날|싹이 날 줄 알았는데 아무 변화도 없다. 친구 사진을 빌리자는 말이 나왔다.|변화가 없었다고 기록한다|과학+1 성실+4|원인이 될 조건을 찾아본다|자연+3 집중+2
1|14|급식 메뉴를 찍어 왔다|친구가 안 먹는 반찬을 대신 먹어 줬다가 속이 불편했단다.|친구에게 거절할 말 연습|표현+1 신뢰+2|식사 약속을 함께 바꿔 보기|스트레스-4 친구+2
2|2|손 들지 않는 아이|정답은 다 알고 있었다는데 발표 시간에 한마디를 못 했다.|짝에게 먼저 설명해 본다|표현+1 스트레스-4|다음엔 질문 하나만 준비|성실+2 집중+3
2|3|첫 내신 대비반|학교는 자유학기 활동 중인데 학원은 옆 학교 진도로 시험 대비에 들어간다.|학교 교육계획을 확인한다|부모시간+2 자율+3|이번만 소규모 질문반으로|현금-8 수학+1
2|1|새벽에 울리는 단체방|모둠 친구들이 역할을 바꾸자며 밤늦게 연락한다. 아침에 봐도 될까?|지금은 자고 내일 조율|피로-5 자율+2|공지 요점만 정리하고 알림 끄기|성실+3 친구+2
2|22|교통카드를 잃어버렸다|버스에서 내렸을 때 주머니가 비었다. 다음 차까지 칠 분이다.|분실 신고와 임시 교통비|현금-2 자율+3|정류장으로 데리러 간다|부모시간+3 신뢰+4
2|2|개인 사물함의 실내화|다른 친구가 장난으로 숨겼다는데 아이 표정이 굳었다. 이번이 처음이 아니란다.|아이와 사실을 정리해 담임에게 알린다|신뢰+6 부모시간+3|상담 선생님과 안전한 자리 정하기|스트레스-6 부모시간+3
2|1|집중 모드 비밀번호|게임을 껐다는 말과 화면 시간이 다르다. 학원 영상도 같은 기기로 본다.|사용 내역과 수업 시간을 함께 구분|신뢰+4 자율+3|두 사람 모두 저녁엔 거실 충전|부부+3 피로-4
2|7|학원 숙제의 끝|혼자 풀 시간은 없고 답을 옮기는 시간이 더 길어졌다.|대표 문제만 남겨 달라 요청|부모시간+2 수학+1 스트레스-3|학원 하루를 빼고 스스로 복습|성실+3 자율+4
2|14|식사까지 십오 분|학교와 학원 사이, 밥을 먹으면 간신히 종 칠 때 도착한다.|조금 늦은 반을 알아본다|부모시간+3 피로-5|미리 주문해 앉아서 먹는다|현금-4 열정+3
2|23|밴드부 추가 모집|선배가 기타를 빌려준대. 다음 연습은 시험 전 주다.|공연 한 곡만 맡는다|친구+4 예술+3 피로+2|음향 담당으로 참여|자연+2 성실+3
2|0|성적표 사진 보낼까|친척 단체방에 사촌의 성적표가 올라왔다. 아이가 내 휴대폰 화면을 덮는다.|우리 집 성적은 공유하지 않는다|신뢰+6 스트레스-3|아이와 축하받고 싶은 일만 고른다|자율+3 부부+2
2|5|수행 결시 공지|몸이 안 좋아 수업 중 발표를 못 했다. 계획서에 추가 기회와 인정점 절차가 나뉘어 있다.|아이가 담당 교사에게 일정을 묻는다|자율+4 성실+2|필요한 증빙과 기한을 같이 확인|부모시간+2 신뢰+3
2|10|서술형 반 점|풀이 중간에 조건이 하나 빠졌다. ‘답 맞았는데!’라는 목소리가 높아진다.|평가 기준을 들고 확인한다|수학+1 집중+3|의견을 정리하고 이의 절차 확인|자율+3 표현+1
2|16|두 번째 교복 바지|늦게까지 자습실에 앉아 있으니 허리가 꽉 끼인단다.|수선집에 함께 간다|현금-2 신뢰+3|생활복 착용 규정 확인|부모시간+1 자율+2
2|6|멀어지는 절친|학원이 갈리면서 학원 얘기만 하는 친구들 사이에 낄 수 없다고 했다.|말없이 걸으며 듣는다|신뢰+5 스트레스-4|새 동아리 맛보기|친구+5 열정+2
2|3|강사가 갑자기 바뀌었다|설명은 또렷한데 질문을 받을 시간이 없대. 남은 등록 기간은 한 달이다.|질문 노트로 상담 예약|집중+3 자율+2|근처 다른 수업을 체험|현금-4 열정+3
2|15|스터디카페 첫날|자리 잡는 데만 삼십 분. 옆 사람의 샤프 소리가 계속 들린다.|도서관 조용한 층으로 옮긴다|집중+4 피로-3|친구와 시간 맞춰 쉬기|친구+3 성실+2
2|11|진로 체험 신청|동물병원 체험은 마감. 남은 곳은 약국과 동네 방송국이다.|약사에게 물어볼 질문 준비|의약+4 과학+1|라디오 원고 읽어 보기|표현+1 예술+3
2|13|체력 측정 앞자리|친구가 기록을 놀릴까 봐 운동화 끈을 계속 매고 있다.|내 페이스로 한 바퀴|열정+4 스트레스-3|선생님께 조용히 고민 전하기|신뢰+4 표현+1
2|24|교정 장치와 영어 발표|발음이 새는 것 같아 발표를 못 하겠단다. 정기 진료가 이번 주다.|미리 불편한 점을 적는다|자율+3 피로-3|집에서 첫 문장만 읽어 보기|영어+1 신뢰+3
2|1|게임 길드의 시험 약속|시험 전엔 길드원이 서로 접속하지 말자고 했다. 친구 하나가 몰래 접속 중이다.|내 접속 시간부터 지킨다|성실+4 집중+2|친구에게 같이 쉬자고 말한다|친구+3 표현+1
3|2|수행평가의 작은 글씨|표지보다 자료 출처와 해석이 큰 배점이다. 첫 장만 계속 꾸미고 있다.|근거 문장부터 표시한다|성실+3 국어+1|시각 자료와 결론을 맞춘다|예술+2 표현+1
3|1|과학 선택 인원 감소|친구들이 다른 반으로 빠진다. 관심 과목의 남은 수강 인원이 신경 쓰인대.|석차 산출 여부부터 확인|집중+3 자율+3|다음 학년 연계 과목을 상담|자연+3 부모시간+2
3|26|AI가 찾아 준 논문|수업에서 받은 도구가 제시한 논문을 도서관에서 찾을 수 없다. 평가계획에 확인 절차가 있다.|원문을 직접 찾을 수 있는 자료로|성실+4 국어+1|불확실한 문장을 빼고 이유를 쓴다|표현+1 자율+3
3|3|현강 교재 품절|첫 수업은 내일이다. 중고 장터 가격이 두 배로 뛰었다.|학원에 첫 주 대여 문의|부모시간+2 자율+2|강사 공지의 공통 자료로 예습|집중+3 성실+2
3|2|수행 주간 겹치기|과학 실험, 사회 토론, 체육 실기가 연달아 잡혔다. 학원 숙제까지 전부 하기는 어렵다.|학원에 분량 조절 요청|스트레스-5 성실+3|빈 시간 두 칸을 복습에 쓴다|집중+3 피로+3
3|5|학생부 열람 기간|실제로 참여한 수업 날짜가 다르게 기록된 것 같다. 근거를 어떻게 전할까?|사실과 자료를 모아 문의|성실+3 자율+3|정정 가능 범위를 먼저 묻는다|신뢰+2 부모시간+2
3|7|야간 자율학습|조용한 교실은 좋은데, 끝나는 시각에 맞는 마을버스가 없다.|교대로 데리러 간다|체력-4 배우자-4 집중+3|도서관에서 한 시간 일찍 귀가|피로-5 자율+3
3|17|기숙형 주말 특강|친구 둘이 같이 가자고 한다. 정작 쉬기로 한 주말이다.|하루만 체험한다|현금-15 수학+1 피로+3|집에서 오전만 모의고사|성실+2 피로-4
3|15|진학 상담 예약 마감|온라인 예약이 끝났다. 교실 게시판에는 다른 시간이 적혀 있다.|학교에 취소 자리 확인|부모시간+2 자율+3|공공 진학 상담 이용|스트레스-4 집중+2
3|11|추가 실험을 할까|모둠 결과와 문헌값이 다르다. 기구 사용은 선생님이 계실 때만 가능하다.|허용 시간 안에 다시 측정|과학+1 자연+3|오차 원인을 분석해 기록|표현+1 성실+3
3|23|축제 상영작 동의서|친구 얼굴이 나온 장면을 두고 의견이 갈렸다.|사용 동의를 받고 범위를 좁힌다|친구+4 성실+2|사람 대신 빈 교실로 편집|예술+3 표현+1
3|14|카페인 캔 세 개|학원 가방 안에서 빈 캔들이 굴러 나왔다. 잠이 와서 샀단다.|오늘 야간 수업 대신 수면|피로-10 스트레스-3|다음 주 등하교 시간 다시 짜기|부모시간+3 신뢰+4
3|22|모의고사 전날 환승 공사|익숙한 계단이 막혔다. 우회로에 십 분이 더 든다.|같은 시간에 한 번 타 본다|부모시간+3 행운+3|좀 더 일찍 나가 아침 먹기|현금-1 집중+3
3|23|친구의 수상 소식|축하해 줬는데 돌아오는 길엔 말이 없다. 비교부터 한 자신이 싫단다.|그냥 안아 준다|신뢰+4 스트레스-5|자기가 늘었던 일 세 가지 찾기|열정+4 자율+3
3|2|낮아진 영어 듣기|독해는 남았는데 듣기에서 두 문제를 놓쳤다. 스피커 옆에서만 연습했단다.|낯선 자리에서 연습|영어+1 집중+3|실수 유형을 짧게 녹음|표현+1 성실+2
3|1|다 쓴 플래너|자습 일지를 비워 둔 날마다 검은 줄을 그었다. 휴식일도 실패한 걸까?|쉰 날엔 달 모양을 그린다|스트레스-5 열정+3|주간 단위로 계획을 낮춘다|성실+3 피로-4
3|5|전공 설명회에서|부모는 안정적인 직업을, 아이는 연구실 체험을 먼저 물었다.|연구실 질문부터|자율+4 자연+3|졸업생의 진로 사례를 모은다|부모시간+2 인문+2
3|3|학원가 시험 종료 날|끝나자마자 다음 학기 특강 홍보물이 도착했다. 아이 발걸음이 느리다.|이번 주는 푹 쉬자|피로-7 신뢰+4|맛보기 영상 하나만 보자|집중+2 자율+2
3|0|학교 추천 상담|친구가 받은 추천을 우리 아이도 받을 수 있을까. 신청서 하단에 학교 내부 일정이 있다.|절차부터 확인|부모시간+2 자율+3|추천 없는 전형도 비교|집중+2 스트레스-3
3|16|온라인 공동교육과정|수업 중에 집 인터넷이 끊겼다. 공동 수업 출결이 마음에 걸린다.|교사에게 상황과 접속 기록 전달|자율+4 성실+2|학교 기기 대여 창구 문의|부모시간+2 신뢰+3
4|17|재수 첫 쉬는 날|함께 공부하는 친구가 먼저 쉬는 날을 잡았다. 올해 첫 재충전이다.|밀린 잠부터 잔다|피로-10 스트레스-3|가족과 머리도 자르고 밥도 먹는다|현금-4 신뢰+6
4|15|기출의 답이 외워졌다|문제 첫 줄만 봐도 번호가 떠오르지만 이유는 설명하기 어렵다.|오답 선지를 고쳐 쓴다|국어+1 성실+4|낯선 모의 문항을 구한다|현금-2 집중+4
4|6|동창의 축제 초대|친구가 축제에 놀러오라고 한다. 만나는 게 반갑고 또 겁난다.|낮에 한 시간만 다녀온다|친구+6 열정+2|수능 이후에 꼭 만나기로|집중+2 신뢰+3
4|14|혼밥에 지친 날|재수 첫 달엔 편했는데 이제 밥 먹을 때가 가장 조용하단다.|점심 짝에게 먼저 인사|친구+5 표현+1|일주일에 하루 가족과 식사|부모시간+3 신뢰+5
4|5|작년 담임께 문자|다시 찾아가면 실망하실까 봐 문장을 지웠다 썼다 한다.|짧게 안부부터 보낸다|자율+4 열정+3|상담받고 싶은 것만 정리한다|집중+3 성실+3
4|22|모교에 가는 버스|졸업생 접수 가능 장소를 확인했더니 예전 학교가 보인다. 같이 갈까?|필요 서류만 같이 대조한다|신뢰+3 성실+3|같이 가서 밖에서 기다린다|부모시간+3 스트레스-5
4|1|연락처에 남은 별명|옛 반 친구가 영상 통화를 걸었다. 작년 수능 얘기는 하기 싫다.|다른 얘기를 해 달라고 말한다|친구+4 표현+1|오늘은 음성 메시지만 남긴다|신뢰+3 피로-3
4|0|다시 드는 비용|한 번 더 공부할 수 있게 해 준 게 미안하단다. 냉장고에 영수증이 꽂혀 있다.|감당 가능한 범위를 함께 적는다|자율+4 부부+4|가족끼리 이번 달 외식 대신 요리|신뢰+5 스트레스-4
`
  .trim()
  .split('\n')
  .map((row) => row.split('|'))

// 장기 사건은 다음 장면의 이름과 지연 개월을 각각 선택지에 연결한다.
const branchRows = `
acne|1|사진 찍는 날은 금요일|앞머리를 몇 번이나 내린다. “사진 찍을 때 내 얼굴만 크게 보일까 봐 싫어. 피부과 갈 때 같이 있어 줄래?”|이번 주 진료 시간 맞추기|신뢰+4 부모시간+2|아이와 다음 주 예약 잡기|자율+3 신뢰+2|0:clinic|0:clinic
mirror|4|거울 앞에서 멈춘 손|예전보다 덜 신경 쓰인 날도, 다시 속상한 날도 있단다. 오늘은 친구들 앞에서 피부 얘기를 꺼내지 말아 달라고 한다.|남들 앞에서는 묻지 않겠다고 약속|신뢰+6 스트레스-4|다음 진료 때 궁금한 점만 적어 둔다|자율+4 신뢰+2|2:photo|2:photo
photo|16|작은 네 컷 사진|아이 손에 즉석 사진 한 장이 있다. “냉장고 안쪽에만 붙여 놔. 단톡방은 안 돼.”|사진 뒷면에 날짜만 쓴다|열정+4 신뢰+4|아이가 직접 보관하게 둔다|자율+3 스트레스-4
smoke|5|생활교육 담당 선생님의 전화|교내 흡연을 확인했다는 전화다. 아이가 눈을 피한다. “처음부터 화내지 말고 좀 들어주면 안 돼?”|아이 말을 들은 뒤 학교에 회신|부모시간+2 신뢰+3|학교에서 부모와 함께 사실 확인|부모시간+3 스트레스+2|0:talk|0:talk
smokeHelp|5|상담실에 누구와 갈까|학교 금연 프로그램 일정을 확인했다. 아이가 혼자 들어가겠다고 한다. “문 앞에만 잠깐 있어 줘.”|밖에서 기다리고 귀가 때 만나기|부모시간+3 신뢰+5|원하는 상담 창구와 후속 날짜 정하기|자율+4 부모시간+2|2:smokeLater|2:smokeLater
smokeLater|6|같은 길을 만날 때|“친구들이 그 길로 가자고 하면 거절하기 어려워.” 조용히 먼저 전화를 해 왔다. 한 번의 상담으로 끝날 일이 아니었다.|도움을 청할 어른을 같이 정한다|신뢰+5 스트레스-5|안전한 하굣길을 같이 걸어 본다|부모시간+4 자율+3 피로-3
crush|14|두 개의 종이컵|평소 안 먹던 매운 떡볶이를 주문했다. “우리 반에 좀 좋아하는 애가 있어. 다른 사람한테는 말하지 마.”|어떤 점이 좋은지 물어본다|친구+3 신뢰+4|말하고 싶을 때까지만 듣는다|신뢰+5 자율+2|2:dates|2:letters
letters|1|지우지 못한 초안|“지금 답 안 줘도 된다고 쓰면 너무 티 나?” 화면에는 아직 보내지 않은 문장 한 줄.|부담 주지 않는 말 한 줄을 같이 고른다|표현+1 신뢰+3|결정은 네가 하면 된다고 한다|자율+4 스트레스-3|2:dates|3:friendOnly
friendOnly|13|좋은 친구로 남기로|친구가 지금처럼 지내고 싶다고 답했다. “어색해도 인사는 해야겠지?”|속상한 마음을 먼저 들어 준다|스트레스-6 신뢰+4|상대의 대답을 존중한 점을 말해 준다|자율+3 친구+3
dates|6|처음 잡은 데이트|“사귀기로 했어. 토요일에 영화도 보려고.” 늘 비워 뒀던 토요일과 보강이 겹친다. 친구도 시간 조절을 원한다.|약속과 안전한 귀가 시간부터 정한다|시간+5 신뢰+5 친구+5|끝나고 잠깐 만나는 쪽을 제안한다|자율+3 친구+3|3:dateExam|3:dateExam
dateExam|15|중간고사 옆 작은 하트|기념일을 시험이 끝난 뒤로 옮길지 의논 중이란다. 연락이 뜸하면 불안하다는 말을 뒤늦게 꺼낸다.|서로 집중할 시간과 연락 시간을 정한다|성실+3 친구+3 스트레스-3|오늘은 시험보다 속상한 얘기부터|신뢰+4 피로-3|4:dateFuture|4:dateFuture
dateFuture|12|서로에게 필요한 거리|“요즘은 둘 다 혼자 있을 시간이 필요해.” 부모의 눈치부터 살피던 아이가 말을 잇는다.|상대도 원한 일인지 조용히 묻는다|자율+3 신뢰+3|둘의 선택을 존중한다|스트레스-3 친구+2|2:dateResolve|2:dateResolve
part|1|저장해 둔 영화표|“우리 어제 헤어졌어.” 시험은 코앞인데 아이가 평소보다 일찍 불을 끈다.|오늘은 말없이 간식만 둔다|신뢰+5 스트레스-6|먼저 산책을 제안하고 기다린다|피로-5 부모시간+2
stay|14|기념일은 시험 다음 날|“둘 다 약속을 미뤘어. 대신 매일 점심에 같이 먹어.” 시험 날 가방에서 작은 응원 쪽지가 나왔다.|그들만의 계획을 응원한다|친구+4 열정+4|저녁 귀가 약속을 다시 확인한다|자율+3 신뢰+3
moved|16|새 동네의 첫 주말|같은 아파트에 학원 셔틀이 세 대나 서지만 같이 탈 친구가 없다. 전 동네 단체방만 들여다본다.|옛 친구와 만날 날짜 잡기|현금-3 친구+4|동네 도서관 활동에 가 보기|친구+3 자율+3|2:townWalk|2:townWalk
townWalk|22|지름길의 발견|아이가 버스보다 빨리 오는 길을 그려 왔다. 해가 지면 한 구간이 어둡다.|함께 밝은 큰길로 걸어 본다|부모시간+3 신뢰+4|저녁엔 셔틀 정류장에서 만난다|체력-3 친구+2
career|33|새 업무 지원서|회사에서 주말 교육을 두 달 들으면 부서 이동 기회가 생긴다. 배우자가 먼저 근무표를 펼친다.|두 달의 당번을 교환한다|배우자-6 부부+3 부모시간+5|이번엔 배우자의 연수부터|체력-5 부부+6|1:career2|2:partnerJob
career2|7|회사에서 나온 시각|연수 끝나는 날이 학원 보강일과 또 겹쳤다. 약속한 사람이 움직여야 한다.|시간을 쪼개 연수를 마친다|체력-7 부모시간+4 성실+1|다음 기수로 미루고 오늘은 픽업|신뢰+5 피로-4|1:promotion|2:second
promotion|21|바뀐 급여명세서|새 업무로 월수입이 22만 원 늘었다. 조용히 급여표를 보던 배우자가 먼저 말을 건다. “나도 금요일은 좀 쉬고 싶어.”|번갈아 쉬는 저녁을 비운다|배우자+7 부부+5|가계 여유를 비상금에 남긴다|부부+3 예민-3
partnerJob|0|배우자의 명함|먼저 연수를 마친 배우자가 첫 명함을 건넨다. 다음 달부터 급여가 18만 원 늘어난다. 이제 당신 차례라고 한다.|기념 저녁을 산다|현금-7 부부+8|새 일정을 같이 적는다|예민-5 배우자+4
second|33|다시 온 연수 안내|지난번과 달리 온라인 과정도 있다. 한 달 동안 저녁을 세 번 비워야 한다.|가족과 날짜를 정하고 지원|부모시간+6 체력-4|지금의 저녁 시간을 지킨다|신뢰+3 부부+3|2:promotion|
camera|23|무대 뒤가 좋아|공연에서 마이크를 잡기보다 촬영하겠단다. 친구들이 화면에 나오는 건 괜찮을까?|허락받은 장면만 편집한다|예술+3 표현+1|빈 무대와 소리로 만든다|예술+4 자율+3|2:cut|2:cut
cut|26|첫 편집본 38초|자막 하나를 고치는 데 한 시간. “힘들어도 이건 시간 가는 줄 모르겠어.”|주말에 편집 시간을 정한다|성실+4 열정+4 시간+4|학교 방송부에 피드백을 청한다|친구+3 표현+1|3:cinema|3:cinema
cinema|23|상영 후 작은 박수|교실에서 영상을 틀었다. 조회 수는 친구들 수보다 적지만 처음으로 누군가 다음 편을 물어봤다.|두 번째 편의 주제를 궁리한다|열정+5 예술+4|첫 작품을 가족 앨범에 보관한다|신뢰+5 표현+1
loan|0|전세 갱신 이야기|계약 만기 전에 집주인이 보증금을 더 올리는 안과 월 부담을 조정하는 안을 보내 왔다.|계약 조건을 확인하고 80만 원 추가 예치|예민+3|같은 집에 머물고 4개월간 월 3만 원 추가|부부+2|2:settle|2:settle
settle|21|이사 가는 집, 남는 집|옆집이 먼저 이사를 나간다. 친했던 이웃이 아파트 단톡방에 인사를 남겼다.|아이와 작별 카드를 쓴다|표현+1 친구+3|이삿날 짐 옮기기를 돕는다|체력-4 부부+4
elder|21|할머니의 무릎|월요일마다 아이를 기다리던 할머니가 당분간 쉬어야 한단다. 다음 주 계획부터 빈칸이다.|부부가 번갈아 비운다|체력-3 배우자-3 부부+3|방과후 프로그램을 알아본다|현금-7 친구+3|2:elder2|2:elder2
elder2|6|할머니의 산책길|“이젠 내가 가방 들어 드릴래.” 아이가 평소보다 작은 걸음으로 걷는다.|오래된 사진 속 동네 찾기|인문+2 신뢰+4|같이 쉬어 갈 벤치 고르기|의약+2 피로-4
reading|15|책에 붙은 노란 쪽지|아이가 책에 질문을 붙이고 있다. 작가가 다음 달 지역 도서관에 온단다.|아이 이름으로 공개 질문을 보낸다|인문+3 표현+1|행사에 함께 앉아 듣기로 한다|부모시간+3 신뢰+3|1:author|1:author
author|15|저는 그 대목이 어려웠어요|작가가 모르는 부분을 그냥 지나치지 않은 것이 좋다고 했다. 집에 오는 길에 아이가 질문을 다시 읽는다.|서평 한 줄 기록|성실+3 국어+1|모임에서 다른 사람 생각 듣기|친구+3 인문+2
bus|22|마지막 마을버스|학원이 끝나면 버스까지 6분이다. 친구와 얘기하다 놓칠까 봐 매번 뛰어간단다.|한 타임 이른 수업에 문의|부모시간+2 피로-4|가족 당번표를 일주일 바꿔 본다|배우자-3 부부+3|1:ride|1:ride
ride|7|가방 옆 식지 않은 도시락|정류장이 아니라 편의점 옆에서 만나자는 문자가 왔다. 보강 교실이 본관이 아닌 별관이란다.|하교부터 저녁까지 순서를 짜자|부모시간+2|교통비를 조금 더 쓰고 같이 이동|현금-3|0:route|0:route
health|2|보건실에서 온 연락|아침부터 열이 나서 보건실에서 쉬고 있단다. 오후 수행평가도 있다. 필요한 진료와 귀가를 먼저 챙겼다.|학교에 결시 절차 문의|현금-3 부모시간+3 신뢰+4|배우자와 역할을 나눠 증빙 확인|현금-3 배우자-3 부부+3|1:makeup|1:makeup
makeup|5|다시 주어진 발표 시간|교과 평가계획에 따른 추가 응시 시간이다. 친구들 앞 대신 선생님 앞에서 설명해야 한다.|첫 문장만 소리 내어 연습|표현+1 스트레스-3|자료의 출처를 한 번 더 점검|성실+3 자율+3
team|13|골대 앞에서|대표 선발에 한 자리 차이로 떨어졌다. 다음은 응원단이 아니라 훈련 파트너를 모집한다.|훈련 파트너로 남는다|성실+4 친구+4|새 운동에 도전한다|피로-3 열정+3|3:team2|2:team2
team2|13|처음 달린 기록|이전보다 기록은 조금 줄었다. 무엇보다 운동장을 함께 돌 사람이 생겼다.|개인 기록을 꾸준히 남긴다|성실+4 예술+2|같이 갈 친구를 더 초대한다|친구+4 열정+3
social|1|단체방에 퍼진 사진|잘못 찍힌 사진을 허락 없이 올렸다. 아이가 지워 달라고 말하고 싶다고 했다.|아이와 사실을 정리하고 학교에 도움 요청|부모시간+2 신뢰+5|기록을 보관하고 함께 삭제 요청|부모시간+2 자율+3|1:social2|1:social2
social2|5|누구까지 알아도 될까|상담 선생님이 편히 이야기할 자리를 잡았다. 참석자를 정하기 전에 아이의 뜻을 먼저 물어본다.|함께 가되 아이 먼저 말하기|신뢰+5 스트레스-5|선생님과 아이의 개별 상담을 기다린다|자율+4 스트레스-4
spat|21|파란색이 너무 많아|당번표에 한 사람 색깔만 빼곡하다. “내 일도 바쁜데 왜 늘 내가 먼저 나와?” 아이가 방문을 살짝 닫는다.|내가 이번 달 저녁을 더 맡는다|부모시간+6 배우자+8 부부+5|셔틀에 자리가 있는지 묻는다|현금-13 배우자+6 예민-3|1:reconcile|1:reconcile
reconcile|10|작게 적은 고맙다는 말|배우자가 남긴 쪽지. “다음 주 회의는 내가 조정했어. 어제는 목소리가 컸지.” 아이가 읽었는지 묻는다.|아이 앞에서도 서로 사과한다|부부+6 신뢰+4 스트레스-5|저녁을 같이 만들며 얘기한다|부부+4 다른신뢰+5 피로-3
work|32|추가 근무 연락|다음 달에도 같은 시간에 나와 줄 수 있느냐는 연락이 왔다. 배우자도 이미 그날 일정을 적어 놨다.|하루만 더 한다|현금+12 체력-5 배우자-3|고정 약속은 잡지 않는다|부부+4 체력+4|1:work2|1:work2
work2|21|공동 가계부 첫 줄|아이가 묻는다. “내가 과외 그만두면 더 일 안 해도 돼?” 돈 얘기가 문밖까지 들렸다.|돈은 어른이 책임진다고 말한다|신뢰+5 스트레스-5|아이가 원하는 공부 방식을 다시 듣는다|자율+3 열정+4
path|5|진로검사 두 장|검사에 나온 직업과 친구들에게 말하던 직업이 다르다. 반에서 간호사와 게임 개발자를 불러 진로 수업을 연다.|돌봄과 생명에 관한 직업|의약+5 표현+1|수학으로 움직임 만드는 수업|자연+5 수학+1|3:shadow|3:shadow
shadow|11|방문 뒤의 질문|일하는 사람을 만나고 나니 좋은 점보다 힘든 점이 더 궁금해졌단다.|하루 일과를 써 본다|성실+3 자율+3|다른 직업과 비교해 본다|인문+3 표현+1
course|2|아무도 신청하지 않은 과목|희망 조사에 쓴 과목이 다음 학기 학교 편성표에 없다. 담당 선생님에게 공동교육과정 공지가 왔다.|거점학교의 이동 시간 확인|시간+4 자연+3|온라인 수업 가능 여부 상담|자율+4 부모시간+1|2:course2|2:course2
course2|22|멀리서 온 친구|같은 과목을 고른 다른 학교 아이가 말을 걸었다. 주말에 같이 도서관에 가기로 했다.|서로 모르는 단원 설명|친구+3 표현+1|관심 전공 책 빌리기|자율+3 과학+1
switch|29|하루 체험한 상위반|칠판을 찍어만 놓고 돌아왔다. “모르는 줄부터 말하기가 무서웠어.”|반을 내리고 첫 단원부터 다시|성실+4 스트레스-6|보강을 한 번 받고 다시 결정|현금-6 수학+1 피로+3|1:switch2|1:switch2
switch2|10|사진 속 한 줄|휴대폰 속 판서부터 꺼냈다. 드디어 막혔던 한 줄을 자기 말로 설명한다.|어디서 막혔는지 기록|수학+1 성실+4|나도 학생인 척 질문한다|신뢰+4 표현+1
club|23|면접에서 떨어졌어|선배들 앞에서 자기소개를 잊었다. 지원서를 접어 가방 깊숙이 넣었다.|다른 동아리도 열어 보자|친구+3 열정+3|하고 싶었던 일을 둘이 해 본다|부모시간+3 신뢰+5|2:club2|2:club2
club2|15|복도 게시판 새 모집|자리가 하나 났다. 다시 지원해도 된다는데 지금 하고 있는 활동도 좋단다.|그동안 한 일을 얘기한다|표현+1 자율+3|지금 함께하는 친구들과 남는다|성실+3 친구+4
wish|1|제 얘기도 들어 보세요|“해 보겠다고 한 건 나였는데, 언제부터 그만둘 수도 없는 일이 된 거야?” 책상에 지난달 계획표가 놓여 있다.|이번 달은 스스로 고르게 한다|자율+5 신뢰+4|줄이고 싶은 일부터 지운다|피로-7 스트레스-6|1:wish2|1:wish2
wish2|6|비어 있던 저녁|학원에 안 가던 저녁을 기억한 아이가 저녁 산책을 먼저 제안한다.|바로 운동화를 신는다|신뢰+5 피로-3 부모시간+2|이번 주 금요일로 정한다|자율+3 부부+3
peer|5|지난주 금연 교육 뒤|아이가 먼저 말을 꺼냈다. “친구가 담배를 권하면 거절해도 계속 물어볼까 봐 겁나.”|싫다고 말하고 자리를 떠나는 연습|신뢰+4 자율+3|도와줄 선생님과 친구를 찾는다|친구+3 스트레스-4
prep|1|모의고사 다음 날|“잘 봤는데도 불안해.” 성적 캡처를 다시 열었다가 닫는다.|시험 직후 한 일부터 복기한다|성실+3 집중+3|오늘만은 산책하고 잔다|피로-8 스트레스-5
mature|17|스스로 쓴 계약서|재수 비용의 일부를 갚겠다고 써 온 장난스러운 각서 맨 아래 날짜가 비어 있다.|돈 대신 하루 생활계획을 의논한다|자율+5 신뢰+4|한 달에 한 번 식사를 같이 하자|부부+4 다른신뢰+4
dorm|17|첫 정기 외출|기숙학원에서 한 달 만에 나온 아이가 머리를 자르고 열네 시간을 잤다. 일요일 복귀까진 여섯 시간이다.|아무 일정 없이 저녁만 함께|신뢰+6 피로-7|필요한 물건을 사며 같이 걷는다|현금-5 다른신뢰+4 피로-4
tutor|10|답은 맞았는데|선생님이 식을 가리킨다. “여기서 왜 셋으로 나눴을까?” 아이가 연필을 굴린다. 거실에서 문고리를 잡았다.|문 밖에서 기다린다|신뢰+4 자율+3|끝난 뒤 설명을 한 번 더 듣는다|표현+1 부모시간+2|1:tutor2|1:tutor2
tutor2|10|공책에 그려진 세 상자|지난번에 막혔던 문제가 다시 나왔다. 이번엔 말보다 그림이 먼저 나왔다.|설명을 끝까지 듣는다|수학+1 신뢰+3|같은 원리의 다른 문제를 만든다|수학+1 자율+3
lateTrain|22|한 정거장 더|“우리 학교가 달라지고 나서는 내려야 하는 역도 달라졌어.” 중학교 때부터 사귀던 친구와, 요즘은 배웅만 하다 헤어진다고 했다.|둘이 편한 날을 다시 정해 보라고 한다|자율+3 친구+3 시간+2|만나는 게 의무처럼 느껴지는지 듣는다|신뢰+4 스트레스-3|2:librarySeat|1:stayFriends
librarySeat|15|열람실 번호가 달라도|“토요일에 같이 공부하고 저녁 먹기로 했어. 근데 자꾸 휴대폰을 보게 돼.” 둘이 정한 시작 시간보다 벌써 십 분 늦었다.|쉬는 시간에 만날 장소만 정해 둔다|성실+3 집중+2 시간+2|책을 덮고 오늘 할 일을 둘이 다시 정한다|자율+4 친구+2 피로-3
stayFriends|6|내일도 인사할까|며칠을 얘기한 둘이 더는 사귀지 않기로 했다. “싫어져서 그런 게 아닌데, 만나면 인사해도 되나?”|서로 거리를 둘 때가 있다는 말을 건넨다|신뢰+4 스트레스-4|강변을 한 바퀴 더 돌 때까지 같이 걷는다|부모시간+2 피로-4 신뢰+3
sharedRadio|26|방송실의 같은 신청곡|“그때 이후론 한참 아무도 안 좋아할 줄 알았거든.” 이번엔 옆 반 친구가 점심 방송에 보낸 노래가 자기 추천곡과 같았다고 했다.|신청곡이 뭐였는지 물어본다|신뢰+3 예술+2|아직 비밀이면 듣고만 있겠다고 한다|자율+3 신뢰+3|1:noteAgain|2:schoolFriends
noteAgain|1|답장을 기다리는 밤|“주말에 둘이 만나 보자고 했는데 답이 없었거든. 지금 왔어. 좋대!” 잠금 화면을 보여 주려다가 다시 덮었다.|대화는 둘만 보라며 축하한다|신뢰+4 열정+3|둘이 의논해서 귀가 시간을 알려 달라고 한다|자율+4 친구+3 시간+2
schoolFriends|14|넷이서 먹은 떡볶이|“다 같이 보자고 해서 친구들끼리 만났어. 아쉽긴 한데 넷이 먹으니까 순대도 시킬 수 있어서 좋았어.”|좋았던 것부터 한 가지만 듣는다|친구+5 열정+2|다음번에 먹을 간식을 같이 고른다|부모시간+1 신뢰+4 스트레스-2
myStory|21|내 소식은 누구한테 해?|“그 집 애도 밥 먹을 때 내 얘기 들어?” 식탁에서 또 다른 집 이야기를 꺼내려다 입을 다물었다.|비교했던 걸 사과하고 한 달 동안 끊기로 한다|자율+2 신뢰+2|걱정돼서 그랬다고 먼저 설명한다|예민-2 스트레스+3 신뢰-1|2:silence|1:compareAgain
silence|0|식탁 맨 끝의 의자|지난번에 한 달 동안 남의 집 이야기를 쉬기로 했다. 오늘은 내가 먼저 의자를 당겼다.|아이가 먼저 입을 열 때까지 저녁을 먹는다|스트레스-3 신뢰+2|주말에 둘이 하고 싶은 일을 물어본다|열정+2 부모시간+2|2:chalk|2:chalk
compareAgain|1|오늘은 밀어서 닫은 문|“걱정되는 건 알겠어. 근데 다른 애가 잘해야 나도 잘하고 싶을 거라고 생각해?” 문틈으로 목소리가 새어 나왔다.|방문 앞에서 내 말이 길었다고 사과한다|신뢰+3 예민-3|조금 이따가 얘기하자고 쪽지를 남긴다|자율+2 스트레스-3|2:chalk|2:chalk
chalk|13|기록은 내가 잴게|운동장 한 바퀴를 돌고 아이가 손을 흔든다. “지난번 나랑만 비교해 줘.” 오늘은 마지막 반 바퀴를 걸었다고 한다.|달린 거리만큼 분필로 칠해 준다|열정+3 신뢰+4|다음에 멈추고 싶은 지점을 아이가 고른다|자율+4 스트레스-3
missedCall|7|부재중 전화 세 통|“가져온 우산은 하나인데 둘 다 늦으니까 누가 오는지 모르겠어.” 비가 그치고도 현관에 작은 장화가 한참 놓여 있다.|이번에는 내가 다음 당번을 맡는다|부모시간+4 배우자+5 부부+3|배우자와 비 올 때의 약속 장소를 정한다|부모시간+2 부부+3 자율+2|1:sideDish|2:togetherDinner
sideDish|21|끝내 데우지 못한 국|내가 데리러 간 날, 배우자는 저녁을 차리고도 소파에서 잠들었다. 식탁에는 세 사람 몫의 수저가 놓여 있다.|둘이서 상을 치우고 배우자 몫을 챙긴다|체력-4 신뢰+3 부부+4|내일 아침 설거지부터 맡기로 한다|부모시간+2 배우자+6 부부+2
togetherDinner|14|노란 간판 아래서|“오늘은 둘 다 왔네!” 비가 내리자 약속한 분식집으로 세 사람이 모였다. 배우자가 아이 쪽으로 접시를 밀어 준다.|퇴근길에 못다 한 얘기를 듣는다|신뢰+4 부부+2 부모시간+1|다음번엔 누가 올지 달력에 표시한다|부부+4 예민-4 자율+2
radioDay|26|마이크를 끈 줄 알았어|자유학기 때 해 본 라디오를 다시 편집하던 아이가 손을 멈췄다. “친구가 웃긴 얘기를 했는데, 녹음될 줄 몰랐대.”|허락받은 부분만 따로 이어 보자고 한다|표현+1 자율+3 시간+3|그 장면은 빼고 함께 새로 녹음할지 묻는다|친구+4 예술+2 시간+2|1:patchAudio|2:endCredit
patchAudio|26|비어 있는 7초|“그 친구가 그 부분은 빼 달래. 웃음소리까지 지웠더니 여기만 뚝 끊겨.” 빈 파형 위에서 커서가 가만히 깜박인다.|학교 종소리를 직접 녹음해 보자고 한다|예술+2 표현+1 시간+2|빈칸에 넣을 한 문장을 아이가 적어 본다|자율+3 국어+1
endCredit|23|점심 방송의 마지막 이름|새로 녹음한 부분에 친구가 자기 목소리를 넣어 줬다. “이름 대신 별명을 쓰고 싶대. 나도 그러고 싶어.”|어디까지 공개할지 둘이 정하도록 한다|자율+3 친구+3|교내 방송으로만 들을 수 있게 선생님께 묻는다|신뢰+3 시간+1 표현+1
`
  .trim()
  .split('\n')
  .map((r) => r.split('|'))
const branches = Object.fromEntries(branchRows.map((r) => [r[0], r]))

;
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

;
'use strict'
// 열 번의 봄. 2월에 고른 작은 약속, 3~5월 행동, 몇 년 뒤 돌아올 장면을 같은 물건에 연결한다.
// [이름, 아이가 건넨 말, 바람 A/B, 다시 꺼내는 달, 나중의 한마디, 장소]
const memoryRows = [
  [
    '합창단의 토요일',
    '공연 끝나고 맨 처음 누구 얼굴을 찾았게?',
    'family',
    'listen',
    27,
    '종이 사진 밑에 카메라를 그렸다. “다음번에는 내가 찍어 주면 어때?”',
    23,
  ],
  [
    '손잡이 닳은 줄넘기',
    '계속 걸리는 날엔 일찍 가고 싶어. 잘되는 날엔 같이 한 번만 더.',
    'move',
    'rest',
    48,
    '새 교복을 입고 나서 줄을 늘려 봤다. 예전에는 매듭을 세 번 묶어야 맞았다.',
    13,
  ],
  [
    '38초의 첫 영상',
    '찍히기 싫은 친구가 있으면 꺼 줄 수 있어야 하잖아.',
    'create',
    'listen',
    57,
    '사진을 올리기 전 물어봐 주기로 한 약속을 이번엔 자기가 친구에게 먼저 얘기했다.',
    26,
  ],
  [
    '아파트 열쇠고리',
    '서로 다른 학교에 가도 같이 만날 날을 만들어 줬으면 좋겠어.',
    'friend',
    'calendar',
    79,
    '단톡방에 처음 보는 교복이 많아졌다. 사진 뒷배경의 놀이터는 다 똑같았다.',
    16,
  ],
  [
    '점심방송 대본',
    '남들 앞에서 잘하는 것도 중요한데, 내 얘기를 끝까지 써 보고 싶어.',
    'book',
    'advice',
    96,
    '학교 축제 때 틀었던 방송을 꺼냈다. 한참 고민하다 지운 첫 줄을 정확히 기억하고 있었다.',
    23,
  ],
  [
    '둘이 먹던 떡볶이',
    '누구랑 놀았는지 내가 먼저 말할 때까지 기다려 줄래?',
    'listen',
    'friend',
    102,
    '시험이 끝나고 오랜만에 간 분식집. 옆자리에 앉았던 사람 얘기를 아이가 먼저 꺼냈다.',
    14,
  ],
  [
    '첫 통학 교통카드',
    '아침에는 멀어도 괜찮을 것 같은데, 돌아올 때 너무 피곤할까 봐.',
    'swap',
    'rest',
    109,
    '지갑에 여전히 그 카드가 있다. “대학 고를 때도 집까지 오는 길을 한 번은 가 보자.”',
    22,
  ],
  [
    '실험 노트의 물 자국',
    '친구들이 내 답을 고치려고 할 때 내가 한 말 기억해? 한 번 더 재 보자고 했잖아.',
    'experiment',
    'study',
    115,
    '6분 옆에 동그라미가 있다. 해석에 실패한 날 배운 것을 면접 준비 첫 문장으로 골랐다.',
    11,
  ],
  [
    '반으로 접은 원서표',
    '다들 좋은 데 가라고만 해. 내가 가고 싶은 데부터 적을래.',
    'check',
    'honor',
    117,
    '원서표를 펴 놓고 처음 접었던 선을 짚었다. “우리 이 날 진짜 오래 얘기했지.”',
    21,
  ],
  [
    '새 주소가 적힌 편지',
    '다음에 여기 오는 건 학생일 때랑 좀 다르겠지?',
    '',
    '',
    -1,
    '열 번의 봄이 지나도 가족이 쓰는 냉장고 달력의 크기는 그대로였다.',
    35,
  ],
]
const magnetTasks = {
  family: [
    '가족 나들이 한 번',
    1,
    '신뢰+3 부부+4',
    '같이 찍은 사진이 하나 늘었다.',
    '덜 바쁜 날을 찾다가 꽃이 졌다.',
  ],
  listen: [
    '부모 행동으로 두 달간 말 끊지 않기',
    2,
    '신뢰+5 스트레스-4',
    '아이 얘기를 전보다 한 마디 더 들었다.',
    '말을 꺼내려던 아이가 그냥 자기 방으로 갔다.',
  ],
  move: [
    '운동·산책 두 달',
    2,
    '피로-6 성실+2',
    '운동화 끈 길이까지 스스로 맞춘다.',
    '한쪽 손잡이가 다시 서랍 구석으로 밀렸다.',
  ],
  rest: [
    '온전히 쉬는 시간 두 달',
    2,
    '피로-7 열정+4',
    '친구들보다 늦게 일어나는 날도 좋단다.',
    '집에서도 시계를 자꾸 본다.',
  ],
  create: [
    '그림·영상 두 달',
    2,
    '표현+1 예술+2',
    '영상 마지막에 가족 이름이 한 줄 올라갔다.',
    '영상 프로젝트의 수정 날짜가 두 달 전이다.',
  ],
  friend: [
    '친구와 약속 두 달',
    2,
    '친구+6 자율+2',
    '서로 다른 학교의 급식 메뉴를 줄줄 외운다.',
    '메시지 창에 다음에 보자는 말만 남았다.',
  ],
  calendar: [
    '부모 행동으로 학부모 모임 한 번',
    1,
    '친구+4 부부+2',
    '가족들이 함께 비울 수 있는 오후를 찾았다.',
    '다른 가족들 달력을 끝내 맞추지 못했다.',
  ],
  book: [
    '글쓰기·독서 두 달',
    2,
    '국어+1 표현+1',
    '짧은 글 하나를 고쳐서 남겼다.',
    '책을 펴니 지난번에 접은 쪽이 그대로다.',
  ],
  advice: [
    '부모 행동으로 학교 상담 한 번',
    1,
    '자율+4 열정+3',
    '어떤 역할을 했는지 동아리 선생님께 들었다.',
    '선생님과 얘기할 날짜를 자꾸 놓쳤다.',
  ],
  swap: [
    '부모 행동으로 배우자와 두 번 교대',
    2,
    '배우자+6 부부+5',
    '가족 셋이 색연필을 하나씩 쥐고 표를 고쳤다.',
    '당번표는 여전히 한 사람의 색으로 가득하다.',
  ],
  experiment: [
    '작은 실험 두 달',
    2,
    '과학+1 자연+1',
    '실패한 값도 선을 긋지 않고 남겨 뒀다.',
    '실험 재료가 아까워질 만큼 시간이 지났다.',
  ],
  study: [
    '부모 행동으로 함께 문제 보기 두 번',
    2,
    '집중+4 성실+3',
    '내가 틀린 걸 아이가 고쳐 주다가 둘 다 웃었다.',
    '풀어 보자던 문제가 식탁에 그대로 남았다.',
  ],
  check: [
    '부모 행동으로 공고 확인 한 번',
    1,
    '자율+4 예민-4',
    '작년 시각이 적힌 메모를 바꿨다.',
    '공고를 보자는 말만 몇 번 했다.',
  ],
  honor: [
    '두 달 동안 아이의 쪽지대로',
    2,
    '열정+4 신뢰+4',
    '“내가 계획해도 되는 시간이 생겼어.”',
    '어른들이 적은 달력에는 아이의 색이 없었다.',
  ],
}
const iconPixels = [
  [
    '..............',
    '.....rr.......',
    '.bbbbbbbbbbb..',
    '.bwwwwwwwwwb..',
    '.bwuuyuuuuwb..',
    '.bwuyyyuuuwb..',
    '.bwuuuuuguwb..',
    '.bwgguggggwb..',
    '.bwgggggggwb..',
    '.bwwwwwwwwwb..',
    '.bwwwrrwwwrb..',
    '.bbbbbbbbbbb..',
  ],
  [
    '...bbbbbbb....',
    '..br......b...',
    '.br.......br..',
    '.br.......br..',
    '.br.......br..',
    '..br......br..',
    '..br......br..',
    '..bbyb..bybb..',
    '..byyb..byyb..',
    '..byyb..byyb..',
    '..bbbb..bbbb..',
    '..............',
  ],
  [
    '..............',
    '.....bbbb.....',
    '..bbbyyyyb....',
    '.brrrbbbbbbb..',
    '.bybbbuubbub..',
    '.byybuuuuwub..',
    '.byybuwuuuub..',
    '.byybbuuuubb..',
    '.brrrbbbbbrb..',
    '.bbbbbbbbbbb..',
    '..............',
    '..............',
  ],
  [
    '....bbb.......',
    '...byyyb......',
    '..byywyyb.....',
    '..byy.byb.....',
    '..byybyyb.....',
    '...byyyyb.....',
    '....bbbbbb....',
    '.......bybb...',
    '........bybb..',
    '.........byyb.',
    '..........bb..',
    '..............',
  ],
  [
    '.....bbb......',
    '....bwwwb.....',
    '...buuuuub....',
    '...bwwwwwb....',
    '...buuuuub....',
    '...bwwwwwb....',
    '....brrrb.....',
    '.....bub......',
    '.....bub......',
    '.....bbb......',
    '....brrrb.....',
    '...bbbbbbb....',
  ],
  [
    '...w....w.....',
    '....w..w......',
    '...wrw..w.....',
    '...ryrryry....',
    '..byrryryrb...',
    '.bwwwwwwwwwb..',
    '..brrrwrrrb...',
    '..brrwwwrrb...',
    '...brrwrrb....',
    '....bbbbb.....',
    '..............',
    '..............',
  ],
  [
    '..............',
    '..bbbbbbbbb...',
    '.bgggggggggb..',
    '.bgwwwwwwwgb..',
    '.bguuuuuuugb..',
    '.bgwwwwwwwgb..',
    '.bgggggggggb..',
    '.byygggggyyb..',
    '..bbbbbbbbb...',
    '...bb...bb....',
    '..............',
    '..............',
  ],
  [
    '......bbbbbb..',
    '......bwwwwb..',
    '.......b..b...',
    '......bw.b....',
    '......bw.b....',
    '.....buwb.....',
    '.....buub.....',
    '....buwb......',
    '...buuub......',
    '...bwub.......',
    '....bb........',
    '..............',
  ],
  [
    '.....bbbb.....',
    '.....brrb.....',
    '....bbbbbb....',
    '...bwwbwwwb...',
    '..bwwwbwwwb...',
    '..bwwwbbbwb...',
    '..bwwwwwwwb...',
    '...bwwwwwb....',
    '....bbbbbb....',
    '.....brrb.....',
    '.....bbbb.....',
    '..............',
  ],
  [
    '..............',
    '.....bb.......',
    '....brrb......',
    '...byyyyb.....',
    '..byyyyyyb....',
    '.bbbbbbbbbb...',
    '.bwbbwwwbbwb..',
    '.bwwbbbbbwwb..',
    '.bwwwbbbwwwb..',
    '.bwwwwwwwwwb..',
    '.bbbbbbbbbbb..',
    '..............',
  ],
]
function magnetIcon(id) {
  const palette = { y: '#ffcd64', b: '#392f4d', r: '#e47a68', g: '#62b699', w: '#fffbea', u: '#82b8ea' }
  let pixels = ''
  iconPixels[id].forEach((str, y) =>
    [...str].forEach((ch, x) => {
      if (palette[ch])
        pixels += '<rect width="1" height="1" x="' + x + '" y="' + y + '" fill="' + palette[ch] + '"/>'
    }),
  )
  return '<svg viewBox="0 0 14 12" aria-hidden="true" shape-rendering="crispEdges">' + pixels + '</svg>'
}
function currentPromise(s) {
  return s.keepsakes.find((r) => r.key && r.resolved == null)
}
function newMagnet(s, key) {
  const grade = year(s),
    config = memoryRows[grade]
  if (!config || s.keepsakes.some((row) => row.grade === grade)) return false
  if (key && ![config[2], config[3]].includes(key)) return false
  const thing = grade === 0 && s.flags.memory ? s.flags.memory : config[0]
  s.keepsakes.push({ grade, turn: s.turn, thing, key, done: 0, resolved: key ? null : 'open' })
  note(
    s,
    thing,
    key ? '봄에 할 일 · ' + magnetTasks[key][0] : '약속을 얹지 않고 추억만 남겼다.',
    config[6],
    true,
  )
  return true
}
function checkMagnet(s, b) {
  const r = currentPromise(s)
  if (!r || s.turn <= r.turn || s.turn > r.turn + 3) return
  const hobby = { family: 7, move: 3, rest: 0, create: 5, friend: 1, book: 4, experiment: 2 }
  const action = { calendar: 'meet', check: 'verify' }[r.key] || r.key
  const progress =
    r.key === 'honor'
      ? b.honor
      : Object.hasOwn(hobby, r.key)
        ? s.plan.hobby === hobby[r.key]
        : s.actions.some((a) => a.key === action)
  if (progress) r.done++
}
function finishPromise(s) {
  const r = currentPromise(s)
  if (!r || s.turn < r.turn + 4) return null
  const [task, count, reward, good, bad] = magnetTasks[r.key]
  r.resolved = r.done >= count ? 'kept' : 'missed'
  const ok = r.resolved === 'kept',
    line = ok ? good : bad,
    fx = ok ? reward : '신뢰-3 스트레스+2'
  if (ok && r.key === 'create') s.flags.video = (s.flags.video || 0) + 1
  if (ok && r.key === 'experiment') s.portfolio += 0.6
  if (!ok) s.broken++
  applyEffects(s, fx)
  note(s, r.thing + ' · ' + (ok ? '지킨 약속' : '미안한 저녁'), line, 21, true)
  return {
    kind: 'receipt',
    title: task + '　' + r.done + '/' + count,
    body: line,
    fx,
    scene: { place: 21, who: 'self', mood: ok ? 'cheer' : 'quiet' },
  }
}
function memoryEcho(s) {
  const entry = s.keepsakes.find((m) => memoryRows[m.grade][4] === s.turn && !m.echoed)
  if (!entry) return null
  entry.echoed = true
  const row = memoryRows[entry.grade],
    ok = entry.resolved === 'kept',
    missed = entry.resolved === 'missed'
  const extra = ok
    ? ' “그때 했던 약속도 진짜 지켜 줬잖아.”'
    : missed
      ? ' “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”'
      : ''
  const fx = ok ? '신뢰+2 열정+2' : missed ? '자율+2' : '열정+1'
  applyEffects(s, fx)
  note(s, '꺼내 본 ' + entry.thing, row[5] + extra, row[6], true)
  return {
    kind: 'receipt',
    title: evidenceLabel(entry),
    body: row[5] + extra,
    fx,
    scene: { place: row[6], who: 'self', mood: ok ? 'cheer' : 'kids' },
  }
}
const evidenceLabel = (r) => grades[r.grade] + '의 기억 · ' + r.thing

function fridgeLine(r) {
  if (!r.key) return '이야기만 간직한 날'
  const task = magnetTasks[r.key]
  return (
    task[0] + ' · ' + ({ kept: '약속을 지켰다', missed: '다음으로 미뤘다' }[r.resolved] || '기록 중')
  )
}
function keepsakesPanel(items) {
  return items.length
    ? items
        .slice()
        .reverse()
        .map((r) => {
          const task = magnetTasks[r.key]
          return (
            '<div class="memento">' +
            magnetIcon(r.grade) +
            '<div><b>' +
            evidenceLabel(r) +
            '</b><br><span>' +
            memoryRows[r.grade][1] +
            '</span><br><small>' +
            (r.resolved ? fridgeLine(r) : task[0] + ' · ' + r.done + '/' + task[1]) +
            '</small>' +
            (r.echoed ? '<p>' + memoryRows[r.grade][5] + '</p>' : '') +
            '</div></div>'
          )
        })
        .join('')
    : noteBox(
        '초3 2월에 냉장고에 첫 자석을 붙여요. 첫 공연에서 어떤 선택을 했는지 기억해 두세요.',
        'post',
      )
}
function magnetStrip() {
  const r = currentPromise(s),
    task = r ? magnetTasks[r.key] : null
  let label = r
    ? '5월까지 · ' + task[0] + ' ' + r.done + '/' + task[1]
    : '우리 집 냉장고 · ' + s.keepsakes.length + '/10'
  const shelf = memoryRows
    .map((m, i) => {
      const item = s.keepsakes.find((r) => r.grade === i)
      return (
        '<span class="magnet ' +
        (item ? item.resolved || 'active' : 'empty') +
        '">' +
        (item ? magnetIcon(i) : grades[i]) +
        '</span>'
      )
    })
    .join('')
  return btn(
    '<span class="fridgeTitle">' + label + '　›</span><span class="magnetRow">' + shelf + '</span>',
    () =>
      modal(
        '우리 집 냉장고',
        noteBox(
          '매년 2월 한 가지 추억을 붙이고, 원하면 새 학기 약속을 더합니다. 약속은 3월부터 5월까지 한 달에 한 번씩 기록하고 6월에 돌아봐요.',
          'post',
        ) + keepsakesPanel(s.keepsakes),
      ),
    'fridge',
  )
}
function keepView() {
  const i = year(s),
    card = memoryRows[i],
    label = i === 0 && s.flags.memory ? s.flags.memory : card[0]
  show({ place: 31, who: 'self', mood: 'kids' }, s.name + '의 겨울 정리', '“' + card[1] + '”')
  const saveKey = (key) => {
    newMagnet(s, key)
    done()
  }
  const keyOption = (key) => btn(magnetTasks[key][0], () => saveKey(key), 'option')
  const changes = s.record.slice(-11)
  const results = changes.length
    ? noteBox(
        field('이번 학년 평균 피로', Math.round(mean(changes.map((r) => r.tired)))) +
          field('이번 학년 평균 열정', Math.round(mean(changes.map((r) => r.drive)))) +
          field('아이와 보낸 달', s.record.length + '개월'),
        'tip',
      )
    : ''
  write(
    header(grades[i] + '　/　냉장고 속 한 해', label) +
      '<div class="memento hero">' +
      magnetIcon(i) +
      '<p>다음 봄에 함께할 약속 하나를 붙일까요? <b>3월부터 5월까지</b> 생활에 반영돼요.</p></div>' +
      stack(
        keyOption(card[2]) + keyOption(card[3]) + btn('일단 추억만 남기자', () => saveKey(null), 'pale'),
      ) +
      results,
  )
}

;
'use strict'
// 같은 사건이라도 선택한 쪽에서만 목격할 수 있는 작은 변화가 있다.
// 첫 장면·실험 등 다음 달에 영향을 주는 결정은 calendar.js에서 별도로 보존한다.
const baseReplies = `
카메라를 흔들어 주자 맨 뒤 작은 손이 올라왔다.|퇴근하고 함께 영상을 돌려 봤다. “여기, 여기서 객석을 봤거든.” 일시정지 버튼을 두 번 눌렀다.
띠에는 아직 이름표도 없는데 돌아오는 차에서 벌써 앞차기를 세 번 가르쳐 줬다.|교문 앞에서 처음 보는 표정이었다. “이 시간에 어른들도 길에 다녀?”
“여기다 놓으면 안 잡혀.” 저녁 밥상에서 검은콩 두 알이 바둑돌이 됐다.|책에 종잇조각이 한 장 꽂혀 있다. 그 뒷면에 다음 신청 날짜가 쓰여 있다.
“여섯 개씩 네 줄이랑 네 개씩 여섯 줄이랑 똑같아!” 접시를 돌려 보여 줬다.|녹음 끝에 같이 웃는 소리까지 들렸다. 그 부분은 절대 자르지 말란다.
검사실에서 나오더니 월요일엔 선생님께 자리를 옮겨 달라고 해 보겠단다.|“칠판 탓인 줄만 알았어.” 진료를 마치고 학교에 보여 줄 안내를 가방 앞칸에 넣었다.
긴 막대와 짧은 막대를 그렸다. “이만큼 적은데 왜 더했지?” 말풍선까지 달아 놓았다.|내가 낸 문제의 사과 가격이 너무 비싸단다. 한참 실랑이를 하고 나서야 식을 썼다.
줄이 또 운동화에 걸렸다. 그래도 어제보다 한 번 더 넘은 건 둘 다 봤다.|친구가 줄을 잡고 아이가 뛰었다. 다섯 번째에는 두 사람의 박수가 겹쳤다.
도시락 뚜껑에 이름이 적혀 있었다. “학교 아닌 데서 급식 먹는 것 같아.”|냉동실에서 월요일부터 금요일까지 작은 통들이 줄을 섰다. 둘이 남은 반찬으로 늦은 점심을 먹었다.
칠판은 잘 보였다. 수업이 끝난 뒤 문 앞에서 신발 끈을 묶을 때까지 아는 목소리가 없었다.|짝의 설명을 듣다 “어, 그리면 더 빠른데?” 공책을 가로로 돌렸다.
배역을 바꿔 가며 읽다가 안 나오던 뒷이야기가 줄줄 나왔다.|녹음에서 들리는 작은 숨소리까지 따라 했다. 같은 문장을 자발적으로 한 번 더 틀었다.
두 사람은 캡처를 닫고 아이의 책을 펼쳤다. 페이지 모서리마다 모른다는 작은 세모가 보였다.|상담이 끝났다. 아이가 가져온 건 상위반 시간표 대신 다시 볼 단원 세 줄이었다.
수평으로 보이던 별 둘이 망원경 안에서는 위아래로 보인단다. 버스 창에 손가락으로 그렸다.|“선생님, 별 사이 거리는 어떻게 재요?” 특강 끝에 질문이 하나 더 생겼다.
지도에는 12분이라던 버스를 눈앞에서 놓쳤다. 다음 버스에 탄 배우자가 도착 시간을 적었다.|통학길 사진보다 유용했던 건 “비 올 때는 저 횡단보도에 물이 차요”라는 한마디였다.
생일 전날까지 남겨 둔 빈칸 하나에 친구 이름을 먼저 썼다.|시험 통화부터 했다. 화면 뒤로 익숙한 거실이 보이자 둘이 동시에 웃었다.
스크린샷 맨 아래 잘린 한 줄에 적용 연도가 적혀 있었다. 올해 공고 링크를 함께 저장했다.|“지금 주소라면요?” 아이가 먼저 묻자 선생님이 지도의 경계선을 따라 그어 주셨다.
문집을 받아 온 날 그 단어 밑에 작은 괄호가 생겼다. “여긴 나중에 쓸 자리야.”|낯선 직업 이름 셋을 적었다가 하나를 지우고 그 자리에 물음표를 그렸다.
정문까지 다 와서 아이가 반 발 먼저 걸었다. “여기서부턴 내가 갈게.”|가방이 같은 아이 둘이 버스 뒷문으로 들어갔다. 두 정거장쯤 지나 짧은 문자가 왔다. “잘 탐.”
첫 멘트가 급식 메뉴판보다 짧아졌다. 점심시간, 스피커에서 자기가 쓴 문장이 흘러나왔다.|방송이 끝나기 직전 음악이 서서히 작아졌다. “그거 내가 한 거야.”
일부러 틀린 식을 썼다. “거기서 이미 분모가 달라졌잖아.” 기다리던 설명이 나왔다.|빨간색은 계산, 파란색은 조건. 한 페이지가 온통 파란색이었다.
첫 문제에서 막히자 필요한 강의 4분만 다시 찾아 들었다. 재생 바가 중간에서 멈춰 있다.|“이게 다 내 실력이었으면 벌써 대학 갔겠다.” 웃고 첫 강의의 예제 하나를 남겼다.
꼬깃한 학습지 구석에 수업 중 선생님이 두 번 말씀하신 문장이 있었다.|보강 교실에서 같은 학교 친구를 만났다. 둘이 범위표를 펼쳐 표시가 다른 데만 짚었다.
발표를 재 보니 40초가 길었다. 제일 아끼던 표 하나를 빼는 일이 제일 어려웠단다.|선생님이 각자 한 일을 물으셨다. 아픈 친구의 자료와 오늘 설명할 부분을 구분해 적었다.
“제육볶음을 영어로 뭐라 하지?” 고기 이름 대신 어제 먹은 맛을 설명해 보기로 했다.|두 번째 파일이 첫 번째보다 짧았다. 중간에 한 번 멈춘 건 그대로 남겼다.
확인 시간에 기준표와 풀이를 맞춰 보았다. 결과와 별개로 다음 시험엔 어디까지 써야 할지 알겠단다.|정답 옆에 빈 네모를 한 칸 만들었다. 마지막에 단위를 확인하는 자기만의 표시란다.
내려야 할 정류장을 지나칠 뻔했다. 아이가 돌아오는 길 환승 시간까지 휴대폰에 적었다.|같은 이름의 과목인데 한 학교는 격년 개설이었다. 옆에 작은 별표를 붙였다.
희망표를 뒤집어 놓고 하나, 둘, 셋. 결과를 본 두 사람이 주말 약속부터 잡았다.|서로 다른 학교에도 같은 종목의 동아리가 있었다. 다음 해 연합 활동을 찾아봤다.
“비 오면 버스 한 대 보내야 돼요?” 선생님이 재학생들 얘기를 들려주는 동안 나는 질문지를 접었다.|교육과정표 옆에 실제로 반이 열렸던 해를 적었다. 종이 두 장을 대고 보니 차이가 눈에 들어왔다.
쪽지 세 장에 지원, 추첨, 등록이라고 적고 날짜 순으로 다시 놓았다.|아이의 1지망과 내 마음속 1지망이 달랐다. 어떤 아침을 보내고 싶은지부터 물었다.
성적표를 접어 두고 틀린 번호에 단원 이름을 달았다. 같은 단어가 세 번 나왔다.|“내가 시간이 부족했던 데는 여기야.” 상담 전화가 오기 전에 아이가 먼저 시험지를 펼쳤다.
뚜껑을 연 시각과 새 측정값을 각각 적었다. 처음 나온 값도 지우지 않았다.|“다음에는 온도계를 고정할래요.” 발표가 끝나자 다른 모둠에서 질문 하나가 돌아왔다.
거점학교에서 오는 막차부터 확인했다. 배울 과목 옆에 이제 정류장 이름이 있다.|교내 과목 설명서에서 비슷한 단원을 찾았다. 다음 시간에 물어볼 질문을 한 줄 적었다.
가능한 시간을 두 개 보냈다. “다음번엔 공지가 뜨면 내가 바로 적을게.”|오랜만에 비어 있는 저녁을 보고 아이가 물었다. “오늘은 일찍 자도 돼?”
학과마다 적어 둔 말이 다르다. ‘필수’와 ‘권장’을 다른 색으로 칠했다.|“첫 시간에 뭘 배우나요?” 등급 얘기보다 그 대답이 더 오래 기억에 남았단다.
‘왜 여름엔 버스 뒷자리가 더 더울까?’ 첫 손님이 표지판 앞에서 멈췄다.|15초 영상을 세 번 찍었다. 지나가던 후배가 “저도 만져 봐도 돼요?” 하고 물었다.
해 지는 시각과 막차 시각을 나란히 적었다. 두 사람 근무표에 처음으로 같은 색이 생겼다.|같은 이름의 수업도 실시간 출석이 필요하단다. 마이크를 켜고 첫 접속을 연습했다.
창가 자리에 앉자 아파트 창문마다 불이 켜졌다. 가방에 담요를 한 장 더 넣었다.|리모컨 건전지를 빼 둔 채 가족이 앉았다. 제일 먼저 얌전해진 건 고양이였다.
목록 여섯 줄 중 두 줄이 겹쳤다. 대학 이름보다 먼저, 왜 그 두 곳인지 서로에게 물었다.|“이름만 보고 생각한 수업이랑 완전히 다른데?” 전공 첫 학기 시간표를 다시 찾았다.
처음에 못 들은 건 단어가 아니라 바로 앞 문장의 끝이었다. 구간 반복을 멈추고 다시 읽었다.|집을 한 바퀴 돌아오는 길, 아이가 먼저 내일 다시 들을 부분을 이야기했다.
일정표와 학교 기록을 대조하고 담임께 날짜를 전했다. 사실 확인 뒤 절차를 기다리기로 했다.|“틀린 게 맞는지부터 보고 싶어요.” 아이가 절차와 확인 기간을 직접 받아 적었다.
두 장의 수험표 중 하나만 책상 위에 올려놓았다. 무엇을 남길지는 지금 고른다.|퇴실 동선과 입실 건물까지 걸어 봤다. 시간을 다시 적고 다음 날 탈 차를 정했다.
뚜껑이 한 번에 열렸다. 남은 반찬으로 마주 앉아 저녁을 먹었다.|“내일은 국물 조금만.” 주방에서 혼자 열고 닫는 소리가 세 번 났다.
걷는 동안 친구들 얘기도 대학 얘기도 없었다. 돌아오는 길에 꽃 핀 나무 사진을 한 장 찍었다.|벽을 가득 채웠던 연간 계획표가 이번 주의 조그만 할 일 세 줄로 줄었다.
어디서 접수하고 어디서 응시하는지 두 칸으로 나눴다. 작년 수험표는 서랍에 다시 넣었다.|전화를 끊더니 메모를 보여 줬다. “사진도 미리 챙겨야겠네.”
작년에 쓰던 추천표에 올해 졸업생 지원 가능 여부를 덧붙였다. 이름이 같아도 다시 보기로 했다.|처음 본 전형의 서류 목록에 형광펜을 그었다. “여긴 내가 직접 해 볼게.”
작년엔 몰랐던 것과 급해서 놓친 것이 섞여 있었다. 시험지에 새 색깔 표시가 생겼다.|편지 마지막에 쓰인 ‘내년 이맘때’에서 한참을 멈췄다. “그게 벌써 오늘이네.”
한 정거장 먼저 내렸다. 창가에 앉은 아이가 길게 손을 흔들었다.|교문을 다 지나 들어간 줄 알았는데 한 번 돌아봤다. 서로가 보일 만큼만 손을 들었다.
`
  .trim()
  .split('\n')
  .map((r) => r.split('|'))

const sequelReplies = {
  lateTrain: [
    '다음 주 달력에 작은 네모 하나가 생겼다. “긴 얘기는 그때 하려고.”',
    '“한 번 못 봤다고 계속 미안해지면 좀 이상한 거지?” 대답을 기다리지 않고 말을 이었다.',
  ],
  librarySeat: [
    '왼쪽 끝 창가와 오른쪽 끝 창가에 앉았다. 간식 시간에는 정수기 앞에서 만났단다.',
    '한 사람은 수학을, 한 사람은 국어를 골랐다. 책 두 권은 다시 가방에 넣었다.',
  ],
  stayFriends: [
    '“일단 서로 시험 잘 보라고만 보낼래.” 썼던 문장을 세 줄 지웠다.',
    '건너편 가로등이 켜질 때쯤 조금 춥다며 내 소매를 잡았다.',
  ],
  sharedRadio: [
    '이어폰 한쪽을 받았다. 후렴이 끝나기 전부터 입꼬리가 올라가기 시작했다.',
    '“나중에 말할게.” 주머니에 넣었던 이어폰을 다시 꺼냈다.',
  ],
  noteAgain: [
    '가장 먼저 떠오른 말이 뭔지 물어봤더니 비밀이라며 방문을 닫았다. 안에서 웃음소리가 났다.',
    '저녁 여섯 시에 지하철에서 연락하겠단다. 약속을 써 둔 달력에 하트를 하나 더 그렸다.',
  ],
  schoolFriends: [
    '“순대보다, 다음에도 보자고 다 같이 말한 게 좋았어.” 고춧가루 묻은 소매를 접었다.',
    '다음번엔 붕어빵이란다. 팥 두 개, 슈크림 두 개. 벌써 취향을 다 외웠다.',
  ],
  myStory: [
    '“까먹으면 내가 얘기해도 돼?” 이번엔 내 대답을 듣고 나서야 숟가락을 들었다.',
    '“결국 그 집 얘긴 맞네.” 아이가 자기 그릇을 먼저 들고 일어났다.',
  ],
  silence: [
    '한동안 들리던 건 숟가락 소리뿐이었다. 국을 한 번 더 뜨며 아이 쪽으로 냄비를 밀었다.',
    '“운동장 몇 바퀴나 도나 한번 볼래?” 아이 앞으로 달력과 연필을 밀어 줬다.',
  ],
  compareAgain: [
    '잠시 후 문이 다시 열렸다. “다음에는 그 걱정부터 말해 줘.”',
    '늦은 밤 쪽지가 접혀 나왔다. 뒤에는 ‘내일 아침 먹고’라고 적혀 있었다.',
  ],
  chalk: [
    '분필 한 줄 옆에 아이가 날짜를 적었다. 짧은 줄도 함부로 지우지 말란다.',
    '“여기까지 달리고 나머진 같이 걸어.” 운동장 모퉁이에 돌 하나를 놓았다.',
  ],
  missedCall: [
    '가방 앞주머니에서 젖은 알림장이 나왔다. 내 이름과 데리러 갈 시간을 적은 종이를 새로 끼웠다.',
    '늦으면 노란 간판 아래에서 만나기로 했다. 배우자가 같은 자리를 가리키는 사진을 보내왔다.',
  ],
  sideDish: [
    '아이와 함께 국그릇에 뚜껑을 덮었다. ‘여기 밥 있음’이라고 쓴 쪽지가 아침까지 붙어 있었다.',
    '“그럼 나는 아침에 조금 더 잘게.” 배우자가 알람을 삼십 분 늦췄다.',
  ],
  togetherDinner: [
    '뜨거운 어묵을 식히는 동안 오늘 제일 많이 웃은 일을 한 가지씩 말했다.',
    '이름 옆의 작은 우산을 보더니 다음번엔 간판 말고 우리 얼굴부터 찾겠단다.',
  ],
  radioDay: [
    '녹음 파일 두 개에 ‘물어보기’와 ‘써도 됨’이라는 이름을 붙였다.',
    '친구에게 먼저 들려준 뒤 어떤 부분을 다시 읽을지 같이 고르기로 했다.',
  ],
  patchAudio: [
    '두 번의 종소리 사이에 조용히 이어지는 발소리도 살렸다. “학교에 있는 것 같지?”',
    '일곱 초에 맞추려고 읽어 보니 꼬박 네 글자가 남았다. 결국 수식어 하나를 지웠다.',
  ],
  endCredit: [
    '마지막에 별명 두 개가 나란히 들렸다. “누군지 아는 애들만 웃었어.”',
    '학교 방송실에서만 파일을 보관하기로 했다. 집에서는 두 사람이 번갈아 대사를 읽어 줬다.',
  ],
  moved: [
    '예전 동네에 가는 버스가 몇 번인지 벌써 외웠다.',
    '“저 애도 우리 반이야.” 집에 올 때는 먼저 인사했다.',
  ],
  townWalk: [
    '새로 문을 연 빵집까지는 환하다. “조금 늦어도 이쪽으로 올래.”',
    '정류장 벤치에 둘이 앉았다. 셔틀에 타는 다른 아이가 반갑게 손을 흔들었다.',
  ],
  career: [
    '한 사람이 회사에 갈 때마다 다른 한 사람은 아이와 공원에 가기로 했다.',
    '배우자가 지원서 끝에 서명하고 나서야 미뤄 뒀던 달력을 넘겼다.',
  ],
  career2: [
    '출석 확인이 끝난 화면을 닫고 뛰었다. 차 문을 여니 아이가 물을 내밀었다.',
    '문 앞에 기다리고 있던 아이가 차에 타자마자 오늘 있었던 일을 쏟아 냈다.',
  ],
  promotion: [
    '금요일 저녁 하나씩에 자기 이름을 적었다. 일정표에 처음으로 ‘아무 일 없음’이 생겼다.',
    '두 통장 사이에서 돈을 옮기고 잔액을 다시 봤다. “이번엔 보일러가 고장 나도 되겠네.”',
  ],
  partnerJob: [
    '명함은 지갑 맨 앞에 들어갔다. 오늘은 먼저 끝난 사람이 줄을 섰다.',
    '새 회의 시간에 장보기 담당을 바꿨다. 빈칸에는 내 다음 연수 날짜를 써 줬다.',
  ],
  second: [
    '화요일은 배우자가 식탁을 치우고 나는 이어폰을 꼈다. “이번엔 끝까지 들어.”',
    '퇴근하고도 한참 밝았다. 셋이 같은 시간에 밥을 먹었다.',
  ],
  camera: [
    '친구 한 명이 빼 달라는 장면에서 화면을 잘랐다. 짧아진 영상을 같이 돌려 봤다.',
    '강당 바닥에 빛이 지나갔다. “박수 소리만 나와도 누가 웃었는지 알겠어.”',
  ],
  cut: [
    '토요일 두 시간째, 마지막 자막이 화면에 걸렸다. 종료 시간을 지키고 다음 파일 이름만 적었다.',
    '“네가 제일 좋아하는 장면은 뭐야?” 물음 하나에 순서가 통째로 바뀌었다.',
  ],
  cinema: [
    '다음 제목 아래 연필로 한 줄. ‘청소 끝난 교실이 되게 조용해지는 순간.’',
    '파일을 저장하며 날짜를 물어봤다. 첫 상영일이라고 쓰고 나니 영화제 같았다.',
  ],
  settle: [
    '새 주소를 모르니 엘리베이터 앞에서 직접 건넸다. 이웃도 봉투를 하나 꺼냈다.',
    '텅 빈 현관에 물 두 병만 남았다. 작별 인사를 하고 계단을 천천히 내려왔다.',
  ],
  elder: [
    '각자 반차 표시에 동그라미를 쳤다. 할머니는 이번 주 처음으로 늦잠을 주무셨다.',
    '첫날엔 신발장 앞에서 망설였다. 둘째 날엔 같은 모둠 친구가 마중 나왔다.',
  ],
  elder2: [
    '같은 나무 옆에서 찍은 사진 속 아이가 나라는 사실에 몇 번을 웃었다.',
    '벤치에 앉은 아이가 손바닥에 지도를 그렸다. “여기서 한 번, 저기서 한 번 쉬면 되겠다.”',
  ],
  reading: [
    '입술을 움직이며 질문을 세 번 읽고 난 뒤에야 전송을 눌렀다.',
    '맨 뒤에 앉아도 되는지부터 물었다. 책갈피를 두 개 더 챙겼다.',
  ],
  author: [
    '“이분도 다 아는 건 아니었어.” 그 한 문장 아래 오늘 날짜를 썼다.',
    '옆자리 친구가 좋아하는 문장에 다른 색 쪽지가 붙어 있었다. 서로 하나씩 바꿔 왔다.',
  ],
  bus: [
    '상담실에선 어느 반이 빠른지보다 어느 반이 일찍 끝나는지 먼저 물었다.',
    '이번 주만 그려 본 새 당번표를 전등 스위치 밑에 붙였다.',
  ],
  ride: [
    '하교부터 출발까지 누가 어디에 있어야 하는지 종이 한 장에 그렸다.',
    '차가 없어도 같이 움직일 방법을 찾았다. 남은 문제는 저녁이었다.',
  ],
  makeup: [
    '처음 한 줄을 무사히 말하고 나니 나머지는 선생님과의 대화가 됐다.',
    '자료 아래 작은 글씨의 출처를 짚었다. 이유를 설명할 때 제법 목소리가 컸다.',
  ],
  team: [
    '훈련이 끝나고도 같이 공을 주웠다. “다음 선발엔 또 나가 볼래.”',
    '평소 보지도 않던 운동장 한쪽을 가리켰다. “저긴 처음 하는 애도 된대.”',
  ],
  team2: [
    '숫자를 적는 칸 옆에 바람이 얼마나 불었는지도 적었다.',
    '둘이 돌던 운동장을 이제 네 명이 돈다. 맨 뒤에 맞춰 속도를 줄였다.',
  ],
  work: [
    '시급을 더한 가계부 옆에서 배우자가 지운 약속 하나가 눈에 밟혔다.',
    '“그날만은 먼저 집에 가 있을게.” 두 사람이 모처럼 같은 날 먼저 퇴근했다.',
  ],
  path: [
    '영양제를 물어보려던 아이가 야간 근무 뒤에는 언제 자는지 물었다.',
    '키보드를 한 번 눌렀는데 화면 속 공이 계속 움직였다. “왜 계속 가요?”',
  ],
  shadow: [
    '점심 칸을 채우지 못했다. “바쁜 날엔 밥을 언제 먹는지 못 물어봤네.”',
    '다른 두 직업에 똑같이 ‘이야기 듣는 일’이 있었다. 밑줄이 두 개 그어졌다.',
  ],
  course: [
    '버스를 갈아타며 시계를 봤다. 한 시간 수업을 들으려면 돌아오는 시간도 계산해야 했다.',
    '시간표에 없는 수업도 다른 학교 친구들과 같이 들을 수 있다는 답이 왔다.',
  ],
  course2: [
    '처음 보는 교과서 그림을 펼쳐 놓고 설명했다. 둘의 모교 이름이 다른 게 새삼 신기했단다.',
    '책 대출일을 맞췄다. 다 읽으면 도서관에서 다시 만나기로 했다.',
  ],
  switch: [
    '막혔던 첫 단원을 푸는 데 생각보다 오래 걸렸다. 그래도 답지 사진은 찍지 않았다.',
    '“이번엔 질문을 적어 갔어.” 공책 맨 위 한 줄 옆에 체크 표시가 있다.',
  ],
  switch2: [
    '‘왜?’ 하나를 적은 종이가 다음 수업의 첫 질문이 됐다.',
    '“일단 여기까진 알겠어?” 어느새 자리를 바꿔 앉았다.',
  ],
  club: [
    '마감하지 않은 곳에 작은 별을 찍었다. 목소리가 조금씩 밝아졌다.',
    '둘이 시작하니 역할은 금방 정해졌다. 나는 의자를 옮기고 아이는 시범을 보였다.',
  ],
  club2: [
    '새 지원서 첫 줄은 더 이상 자기소개가 아니었다. 지난번 문을 닫고 나온 뒤에 한 일부터 썼다.',
    '“내가 나가면 쟤 혼자 남잖아. 근데, 나도 여기가 좋아.”',
  ],
  wish: [
    '아이가 고른 첫 일정은 저녁 여덟 시에 집에 오는 것이었다.',
    '종이를 뒤집더니 한 주에 저녁 하나씩 비워 달랬다.',
  ],
  wish2: [
    '아이는 앞서 가다 몇 번이나 걸음을 멈추고 나를 기다렸다.',
    '금요일 저녁에 비가 와도 우산 쓰고 꼭 나가기로 했다.',
  ],
  prep: [
    '점수 옆에 ‘끝나고 친구들과 바로 답을 맞춰 봄’이라고 적었다. 다음번엔 휴대폰을 넣어 두겠단다.',
    '걷다 보니 대화가 동네 고양이 이야기로 옮겨 갔다. 휴대폰은 끝내 꺼내지 않았다.',
  ],
  mature: [
    '맨 아래에 점심을 먹는 시간부터 적었다. 도장 대신 둘이 이름을 썼다.',
    '“월말에 내가 먼저 전화할게.” 다음 달 달력에 작은 숟가락이 그려졌다.',
  ],
  dorm: [
    '먹고 싶은 게 있냐고 묻자 집에서 쓰던 컵을 먼저 찾았다.',
    '목록에는 물티슈와 얇은 양말, 집에서 쓰던 샴푸가 적혀 있었다.',
  ],
}

// 작은 일은 긴 교훈을 붙이지 않고 일어난 일로만 끝낸다.
const dayReplies = `
두 번째에는 아이가 내 손을 잡고 앞장섰다. “빨간 우체통 있는 쪽이야.”|새 정류장 사진을 확인했다. 경비실 앞이라는 같은 말도 동이 다르면 달랐다.
알람이 울리기 전에 문자가 왔다. “간식 어디 있는지 찾음!”|교실에는 방금 하교한 같은 반 친구도 있었다.
친구 수첩에는 색종이도 있었다. 책상 서랍부터 열어 봤다.|“이것도 준비물이었어?” 알림에 붙은 그림을 크게 키웠다.
노란 배가 닮은 새를 찾았다. 받아쓰기 공책 뒷장이 도감이 됐다.|‘새가 날아가기 전에 연필을 놓았다.’ 그날 처음 맞힌 문장이었다.
작은 봉지를 둘로 나눴다. 다음 날 빈 통이 두 개 돌아왔다.|용돈 봉투에 적은 첫 번째 약속은 ‘매번 사 주진 않기’였다.
“눈 뜨는 게 제일 무서워요.” 한 마디 꺼내고 나서야 가방이 닫혔다.|물가를 걷고 발을 담갔다. 돌아오는 길엔 수건 색깔을 골랐다.
복도 끝에서 두 아이가 동시에 주머니를 흔들었다.|“종 치고 큰 시계 밑.” 다른 반끼리만 아는 암호 같았다.
반납하는 곳 옆자리에서 마지막 장까지 읽었다.|달력에 꾹꾹 눌러 쓴 날짜가 뒷장에도 보인다.
손가락 사이 연필을 빼고 가방 지퍼를 닫았다.|아침에 연필을 찾던 아이가 한 장뿐이냐며 웃었다.
깃발엔 자기 반과 자기 이름을 나란히 적었다.|운동화 끈을 매더니 이번엔 신호를 자기가 주겠단다.
피아노 덮개는 닫혀 있었지만 욕실에서 멜로디가 들렸다.|익숙한 노래의 첫 음을 짚느라 건반을 열 번은 눌렀다.
“여기까지는 맞았어.” 아이가 가려진 풀이를 손으로 다시 썼다.|빨간 점 밑에 지우개 가루가 남았다. 식은 끝까지 보였다.
선생님이 마른 종이를 사이에 끼울 수 있게 챙겨 주셨다.|수업 전에 짝에게 책을 같이 보자고 이야기했단다.
“오늘 급식 때 말이야…” 웃는 소리가 전화기 밖으로 새어 나왔다.|다음 전화가 왔다. “오늘은 무슨 색 옷 입었어?”
강아지는 안 보였다. 대신 문방구 사장님과 아침 인사를 했다.|강아지가 창에 앞발을 댔다. 아이도 가만히 손을 들었다.
전화기 두 대가 나란히 누웠다. 알람 소리는 문 너머까지 들렸다.|불빛 하나 없는 화면을 자랑스럽게 뒤집어 보여 줬다.
한 줄을 듣더니 스스로 일시 정지했다. “여기서 잠깐, 왜?”|그림 하나 설명하려고 앞 강의를 두 번 더 돌려 봤단다.
친구들끼리 못 푼 번호를 모으니 묘하게 한 단원에 몰렸다.|이번 주만큼은 새 페이지를 펴기 전에 지난 단원을 다시 보기로 했다.
나오는 길에 오늘 제일 어려웠던 문제 얘기부터 꺼냈다.|골은 못 넣어도 약속한 시간에 공을 들고 나갔다.
자동이체 날짜에 두 줄을 긋고 남은 교재를 세었다.|수요일만 얇다. “그날은 일찍 자고 싶어서.”
주인공은 한 칸 안에서 네 번 표정이 바뀌었다.|만화에서는 딱 두 컷이었던 장면이 세 페이지에 걸쳐 있었다.
“사물함 위에 분실물 바구니 어때?” 연설문에 처음으로 친구 말이 들어갔다.|전날 길게 외우던 연설이 반으로 줄었다. 이제 나를 보고 말했다.
옷에 이름을 쓰는데 아이가 제 손으로 쓴다며 펜을 가져갔다.|풀어 놓은 바짓단에 누군가 남겨 둔 바늘땀이 보였다.
두 사람이 각자 지우개를 집었다. 책상 가운데에 아이 풀이 하나가 남았다.|“일단 내 설명을 다 듣고 손 들어.” 학생 두 명이 나란히 고개를 끄덕였다.
엘리베이터에서 다시 만났다. 이번엔 손에 공이 있었다.|“반은 지금이 좋은데, 집에 올 때가 심심해.”
출근 버스를 한 대 보냈다. 선생님이 오늘 교실에서 있었던 일을 먼저 얘기해 주셨다.|배우자의 메모 끝엔 ‘이건 당신이 직접 물어봐 줘’라는 문장이 있었다.
카메라를 책상 쪽으로 돌렸다. 이번엔 손과 블록만 보인다.|불을 끄고 소파에 붙어 앉았다. 엔딩 자막에서 온 가족이 박수를 쳤다.
아랫집에 들리지 않게 발뒤꿈치를 내렸다. 숨이 먼저 찬 쪽은 나였다.|대기 명단에 이름을 적으니 입구에 붙은 환기 시간표가 눈에 들어왔다.
이전 주인의 풀이에서 틀린 부호를 하나 찾았다.|남겨 둔 문제에 번호를 다시 매기니 한 장 분량이 됐다.
약속 시간보다 2분 먼저 도착한 쪽은 아이들이었다.|멀리서 내 얼굴을 보더니 손을 흔들었다. 거기까지 오면 됐단다.
흙만 보이는 마지막 사진을 붙였다. “이것도 관찰이잖아.”|빛과 물, 온도 옆에 다음번에 바꿔 볼 조건 하나를 적었다.
“이제 배불러.” 그게 가장 편하게 나오는 문장이었다.|다른 사람 접시에 옮기지 말고 각자 먹을 만큼 받기로 했단다.
짝이 한 번 더 묻는 순간, 아이도 자기 설명에서 빠진 곳을 알았다.|답을 말하는 대신 질문에 손을 들겠단다. 연습한 건 딱 한 줄이었다.
학원 진도표를 접고 이번 주 학교 활동에 필요한 준비물을 적었다.|다른 교과서로 배우는 아이끼리 공통으로 어려워하는 부분만 물었다.
아침에 보니 밤사이 역할이 또 바뀌어 있었다. 최종 확인을 부탁했다.|날짜와 담당자만 두 줄로 적고 화면을 뒤집었다.
분실 신고를 마친 뒤에야 아이가 한숨을 길게 내쉬었다.|가로등 밑에 서 있던 아이가 차에 타자마자 주머니를 뒤집어 보였다.
언제 어디서 있었는지 적었다. 다음에 바로 도움을 청할 선생님도 정했다.|복도를 지날 때 불안하다는 말에, 같이 갈 사람과 만날 장소를 정했다.
한 화면에 섞여 있던 수업과 놀이가 두 줄의 기록으로 갈라졌다.|“그럼 먼저 놓는 사람이 이긴다.” 아이보다 몇 초 늦었다.
숙제보다 질문할 문제가 더 선명해졌다. 공책에 별표를 두 개 붙였다.|풀이가 세 줄쯤 길어졌지만 처음부터 끝까지 자기 글씨였다.

밥 먹을 시간은 생기지만 집에는 늦게 온다. 일주일만 해 보고 정하잔다.|의자에 앉으면서부터 열리던 가방 지퍼가 오늘은 한참 닫혀 있었다.
헷갈리는 첫 마디만 따로 표시했다. 연습실 문이 닫혀도 발끝이 움직였다.|선배가 손을 들자 아이가 소리를 천천히 올렸다. 연주가 또렷이 들리는 자리를 찾았다.
내 휴대폰 대신 아이 손을 뒤집어 봤다. 시커먼 연필 자국을 보고 둘이 웃었다.|단체방에는 숫자 대신 드디어 물어본 질문 하나가 올라갔다.
끝나고 교무실에 들렀다. 가방 지퍼 안에 확인해야 할 날짜가 적혀 있었다.|제출처와 마감일을 다른 색으로 표시했다. 집에서는 그 두 칸만 챙기기로 했다.
아이 목소리가 낮아졌다. “여긴 조건을 쓰는 데도 배점이 있었네.”|답안지를 보는 시간과 의견을 낼 수 있는 기간이 달랐다. 내일 묻기로 했다.
앉았다 일어나 보라고 하니 교실 책상을 당기는 흉내까지 냈다.|다음 날 입을 옷을 스스로 골랐다. 주머니에 학생증도 미리 넣었다.
길모퉁이를 돌 무렵에야 “같이 놀 사람이 없는 건 아니야”라는 말이 나왔다.|처음 들어간 방에서 같은 취미를 가진 옆 반 아이를 만났다.
수업이 끝나기 전 질문 시간을 적어 달라는 부탁을 남겼다.|칠판보다 먼저 눈에 들어온 건 손을 든 채 기다리는 아이가 몇 명인지였다.
페이지를 넘기는 소리까지 크게 들린단다. 창가 끝 자리를 골랐다.|끝나고 보니 쉬는 시간에 얘기하려고 적은 질문이 세 개였다.
“약이 모자라면 누구한테 전화해요?” 약국에 들어가기 전부터 질문이 길었다.|신호를 기다렸다가 첫 줄을 읽었다. 마이크를 끈 뒤에도 목소리에 힘이 남았다.
다른 아이들이 들어간 뒤까지 뛰었다. 숨을 고르고 스스로 기록을 확인했다.|기록을 확인하는 방법을 따로 여쭤봤다. 손에 쥐던 신발 끈이 느슨해졌다.
진료 때 물어보려고 특히 불편한 소리가 나는 단어를 두 개 적었다.|중간에 한 번 웃다가 처음부터 다시 읽었다. 이번엔 내가 내용에 대해 한 가지 물었다.
접속 목록을 닫았더니 친구가 마지막으로 무슨 게임을 했는지 더는 보이지 않았다.|“나도 하고 싶어.” 서로 같은 말이 올라와 피식 웃고 접속을 끊었다.
색이 예쁜 표지는 일단 접었다. 어디까지가 자료에 있던 말인지 원문 옆에서 표시했다.|표에서 보이지 않는 내용을 결론에서 하나 덜었다.
선생님이 과목 유형까지 확인해야 한다고 했다. 단체방 예상 인원 옆에 물음표를 그렸다.|다음 학기에 듣고 싶은 수업을 상담지 맨 위에 적었다. 숫자 이야기는 잠시 뒤로 갔다.
저자가 같은 다른 글을 찾았다. 원래 주장보다 훨씬 좁은 내용이라 결론을 다시 썼다.|확인하지 못한 대목을 적었다. 빈자리가 줄어들수록 질문은 오히려 또렷해졌다.
정가로 받을 수 있는 날짜를 적고 첫 시간에 쓸 부분을 따로 문의했다.|모르는 용어에만 표시했다. 내일 강의 전 질문이 한 줄 생겼다.
평일 과제를 덜어 내니 체육복 세탁부터 눈에 들어왔다.|달력 속 두 칸에는 토론 자료 확인과 실험 과정 떠올리기가 각각 들어갔다.
당시 수업 공지 날짜를 찾았다. 실제 참여한 날과 공지를 받은 날이 달랐다.|어떤 내용을 어떤 자료로 확인하는지 들었다. 표현을 바꾸고 싶어 하던 메모는 접었다.
저녁 쪽지에 유난히 진하게 적힌 두 글자. “도착.”|한 시간 먼저 나서니 다시 집까지 오는 버스가 있었다.
일과표 맨 아래 기상 시간이 먼저 보였다. 집에 온 아이가 자명종을 뒤집어 놓았다.|종이 울리자 방에서 나와 냉장고를 열었다. 오후에는 모처럼 점심을 천천히 먹었다.
취소 자리가 나면 연락받을 번호를 확인했다. 질문은 미리 세 개만 골랐다.|상담 전에 학교 자료와 모평 결과를 한 봉투에 넣었다.
선생님과 기구를 다시 확인했다. 숫자는 여전히 달랐다. 그것도 결과에 썼다.|문헌에 적힌 실내 온도가 달랐다. 확실한 것과 추측을 나눠 적었다.
상영 장소와 기간까지 적었다. 친구 하나가 그제야 고개를 끄덕였다.|창밖 빛이 사라지는 장면 위로 복도 소리만 한동안 이어졌다.
필통 옆에 물컵을 두고 오늘은 불부터 껐다. 밤새 가방이 그대로였다.|첫차에 맞춘 자습을 하나 지웠다. 시간표 맨 위에 기상 시간을 다시 썼다.
가림막 뒤로 난 길을 돌아서 교문에 도착했다. 시간을 재니 딱 버스 한 대 차이였다.|일찍 나선 덕분에 길 건너 불 켜진 가게에서 따뜻한 걸 먹을 수 있었다.
“걔가 미운 건 진짜 아닌데.” 어깨에 힘이 빠지는 게 느껴졌다.|두 개를 쓰고 멈췄다. 세 번째는 자기가 생각나면 적겠다고 했다.
처음으로 스피커에서 제일 먼 자리에 앉았다. 들린 말만 적어 봤다.|답을 고르느라 다음 문장의 앞부분을 놓친다는 얘기가 두 번 나왔다.
검은 줄 사이에 달 하나가 떴다. 내일 할 일은 세 가지만 썼다.|요일마다 되풀이하던 일을 묶고 금요일 저녁에 빈칸을 뒀다.
“실험이 안 된 날에도 여전히 여기 오고 싶으세요?” 연구실 문 앞에서 선배가 웃었다.|학과 이름과 다른 일을 하는 졸업생이 눈에 들어왔다. 아이가 먼저 연락 방법을 물었다.
홍보물을 신발장에 두고 집에 들어왔다. 모처럼 현관에 신발 세 켤레가 다 있었다.|첫 강의가 끝날 무렵 화면을 멈췄다. “이건 들을 만해. 근데 세 개 다는 무리야.”
신청한다고 바로 추천되는 건 아니었다. 학교 내부 마감이 원서보다 먼저였다.|같은 전공을 찾았지만 최저를 계산하는 방법이 달랐다. 표를 한 줄 더 만들었다.
접속이 끊긴 시각을 전했다. 담당 선생님께 출결 확인 절차를 안내받았다.|다음 접속 전에 기기와 학교의 학습 공간을 이용할 수 있는지 답을 받았다.
일어나 보니 해가 기울었다. 시간을 확인하더니 “진짜 잘 잤다”고 했다.|거울 앞에서 짧아진 머리를 만져 봤다. 사진 한 장 찍고 국수를 먹으러 갔다.
정답을 가리고 보기를 한 줄씩 바꿨다. 왜 틀렸는지 말할 때는 속도가 확 느려졌다.|첫 장부터 생각보다 시간이 걸렸다. “이게 지금 내 속도구나.”
친구가 구경시켜 준 건 강의실보다 동아리방이었다. 돌아갈 시간이 되자 정문까지 함께 걸었다.|달력 저 멀리에 만날 날짜를 적었다. 시험 다음 날 일정이 하나 생겼다.
“여기 앉아도 돼요?” 두 사람이 나란히 밥 먹는 소리가 났다.|가장 바쁜 요일을 피해 한 끼를 골랐다. 식당 이름을 정하는 데만 한참이 걸렸다.
답장이 금방 왔다. “안 그래도 어떻게 지내는지 궁금했어.”|세 줄만 적고 보냈다. 선생님 답장엔 다른 이야기 할 시간도 남겨 두라는 말이 있었다.
준비물에 체크한 뒤 혼자 가방에 넣었다. “교무실 위치는 아직 기억해.”|운동장 담을 반 바퀴 걸었을 무렵, 아이가 정문으로 혼자 나왔다.
통화가 끝날 때까지 어제 본 영화 얘기만 했다. 목소리가 조금씩 커졌다.|별명이 들리는 첫 부분을 두 번 들었다. 답장을 녹음하는 목소리에도 웃음이 묻어났다.
각자 감당할 시간까지 써 본 뒤에야 아이가 영수증을 내려놓았다.|양파를 썬 사람은 상을 차리지 않기로 했다. 재수 얘기도 오늘 밥상에선 빼기로 했다.
`
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((r) => r.split('|'))

// 월초의 희망과 달리, 부모가 조립한 시간표 전체를 본 다음 아이가 먼저 꺼내는 타협안이다.
function counterOffer(s) {
  const p = s.plan,
    b = planPreview(s),
    t = s.temper
  if (b.blocked || s.flags.discussed === s.turn || p.lesson === 5) return null
  const exhausted = s.피로 >= 78 || s.스트레스 >= 81
  const packed = p.pace === 2 || p.lesson === 3 || b.margin < 8 || b.fatigue >= 6
  const broken = b.missed || (!b.honor && !b.defer && s.broken >= 2 && s.신뢰 < 50)
  if (s.turn - (s.flags.discussed ?? -6) < (exhausted ? 3 : 5)) return null
  if (!exhausted && !broken && !(packed && (s.피로 >= 60 || s.스트레스 >= 59 || s.열정 < 28)))
    return null
  const offer = { ...p, pace: 0 }
  if (exhausted) {
    offer.lesson = 5
    offer.hobby = 0
    offer.intent = 0
  }
  if (!exhausted && !broken && p.hobby === 6) offer.hobby = 0
  if (broken || (exhausted && b.missed)) {
    offer.hobby = s.wish
    offer.intent = 1
  }
  if (budget(s, offer).blocked) offer.lesson = 5
  if (budget(s, offer).blocked) {
    offer.hobby = 0
    offer.intent = 0
  }
  if (offer.hobby === p.hobby && offer.pace === p.pace && offer.lesson === p.lesson) return null
  const reason =
    broken && !b.missed
      ? '“자꾸 미뤄도 된다고 하니까 진짜 미뤄도 되는 줄 알았어? 나도 하고 싶은 거 있어.”'
      : broken
        ? '“지난번에 ' + hobbies[s.wish][0] + ', 이번엔 된다고 했잖아. 달력 어디에 있어?”'
        : exhausted
          ? '“요즘은 학원에 도착하기도 전에 배터리가 다 닳은 것 같아. 나 이번 달은 좀 쉴래.”'
          : t.order
            ? '“숙제 끝나고 몇 시인지 계산해 봤어? 난 밥 먹는 시간도 적어 봤어.”'
            : t.social
              ? '“수업에선 괜찮은데 집에 오면 한마디도 하기 싫어져. 오늘 저녁은 그냥 같이 있고 싶어.”'
              : '“아무한테도 대답 안 해도 되는 시간이 조금만 있으면 좋겠어.”'
  const insist =
    t.competitive && !exhausted
      ? '집중+3 신뢰-3 스트레스+4'
      : t.sensitive
        ? '피로+4 신뢰-4 스트레스+5'
        : '열정-3 신뢰-3 스트레스+4'
  const agree = t.reason ? '자율+4 신뢰+2' : '신뢰+3 스트레스-3'
  const line = broken
    ? '“다음 달로 넘겨 버릴 줄 알았는데.” 냉장고에 옮긴 칸을 손가락으로 두드렸다.'
    : exhausted
      ? '서랍 속 가방을 보다가 제 손으로 달력에 작은 동그라미를 쳤다.'
      : '비워 둔 시간의 첫 10분 동안, 아이는 문턱에 앉아 발을 까딱였다.'
  return { offer, reason, agree, insist, exhausted, broken, line }
}
function respondToOffer(s, accept) {
  const n = counterOffer(s)
  if (!n) return null
  const p = accept ? n.offer : s.plan
  if (budget(s, p).blocked) return null
  const fx = accept ? n.agree : n.insist
  const message = accept
    ? n.line
    : s.temper.competitive && !n.exhausted
      ? '“알았어. 이번엔 끝까지 해 볼게. 다음 달은 나랑 얘기하고 정해.”'
      : '자리에 앉았지만 꺼내려던 말을 도로 삼켰다. 식탁에는 아이가 적어 온 시간표가 남았다.'
  s.flags.discussed = s.turn
  if (accept) s.flags.acceptedOffer = s.turn
  s.plan = { ...p }
  applyEffects(s, fx)
  note(s, accept ? '아이가 다시 그린 달력' : '원래 달력을 남긴 달', message, 21, true)
  return { fx, message }
}
function offerView() {
  const n = counterOffer(s)
  if (!n) return done()
  const describe = (p) => {
    const b = planPreview(s, p)
    const load = p.lesson === 5 ? '' : ' · ' + ['가볍게', '평소대로', '집중해서'][p.pace]
    return (
      lessons[p.lesson].name +
      load +
      ' · ' +
      hobbies[p.hobby][0] +
      '<br><small>아이 ' +
      b.childHours +
      'h · 피로 ' +
      times(estimateTired(s, b, p)) +
      ' · 월말 ' +
      times(b.net) +
      '만</small>'
    )
  }
  const decide = (yes) => {
    const r = respondToOffer(s, yes)
    if (!r) return
    if (preview && s.sample === 'pushback')
      return complete(
        '식탁에 남은 달력',
        r.message,
        r.fx,
        { who: 'self', mood: yes ? 'kids' : 'crossed', place: 21 },
        null,
        false,
      )
    s.queue.shift()
    advance(false, r)
  }
  show(
    { who: 'self', mood: 'crossed', place: 21 },
    s.name + '의 다른 의견',
    n.reason,
    '<div class="paperMini">' + childStats() + '</div>',
  )
  write(
    header('식탁 회의　/　' + stamp(s), '“이대로 한 달 다 해야 해?”') +
      noteBox('<b>내가 짠 일정</b><br>' + describe(s.plan)) +
      noteBox('<b>' + s.name + '의 제안</b><br>' + describe(n.offer), 'tip') +
      '<small>일정을 고르면 이번 달을 보냅니다. 다시 짤 수도 있어요.</small>' +
      stack(
        btn('아이 제안으로 한 달 살기', () => decide(true), 'gold') +
          btn('원래 계획으로 한 달 살기', () => decide(false)) +
          (!preview || s.sample === 'apply' ? btn('달력으로 돌아가 조정', () => done(), 'pale') : ''),
      ),
  )
}

// 소식을 들려준다는 같은 행동이라도 다른 집의 결과를 들이미는지, 우리 집 얘기로 바꾸는지 고른다.
const neighborStories = [
  [
    [
      '옆 동 친구는 구구단을 거꾸로도 다 외운대.',
      '걔도 구구단을 노래로 불렀대?',
      '어제 틀린 단 하나만 같이 불러 볼까?',
    ],
    [
      '같은 반 친구는 도서관에서 벌써 서른 권을 빌렸대.',
      '어느 책이 제일 재밌었대?',
      '권수 말고 네가 두 번 읽은 책은 뭘까?',
    ],
    [
      '친구가 신청서를 책상에 놓고 와서 방과후 수업을 놓쳤대.',
      '나는 가방 앞칸에 넣을래.',
      '우리 신청서는 어디 두면 보일까?',
    ],
    [
      '옆집 아이가 준비물을 못 찾아 아침부터 울었대.',
      '가방을 미리 싸 놔야겠다.',
      '우리도 오늘 저녁에 가방을 같이 볼까?',
    ],
  ],
  [
    [
      '어제 만난 애는 수학반을 두 단계나 건너뛰었대.',
      '무슨 문제를 풀어야 거기 갈 수 있어?',
      '우리는 지금 반에서 어떤 문제가 제일 재밌어?',
    ],
    [
      '도서관에서 글 쓰던 친구가 교지에 글을 실었대.',
      '맨 처음 쓴 것도 보여 줄 수 있을까?',
      '네가 한 줄만 남긴다면 뭘 쓰고 싶어?',
    ],
    [
      '옆집 친구는 선행반에서 따라가기 버거워서 다시 옮겼대.',
      '진도표보다 문제를 먼저 봐야겠어.',
      '우리 수업에서 멈추고 싶은 데가 있어?',
    ],
    [
      '아는 집은 이사하고 하루 첫 버스를 잘못 탔대.',
      '지도에서 정류장 이름부터 볼래.',
      '우리도 평일 아침에 한 번 걸어 볼까?',
    ],
  ],
  [
    [
      '같이 놀던 친구가 이번에 서술형을 하나도 안 틀렸대.',
      '부분점수 기준은 어떻게 알았대?',
      '네가 채점자라면 어디에 점수를 줄래?',
    ],
    [
      '친구는 발표할 때 대본을 한 번도 안 봤대.',
      '떨릴 때 어디부터 봤대?',
      '우리 둘이 첫 한 문장만 읽어 볼까?',
    ],
    [
      '작년 선배가 소문만 믿고 원하던 학교 지망을 못 했대.',
      '진짜 일정은 어디에 나와?',
      '학교에 물어볼 걸 고른다면 뭐가 있을까?',
    ],
    [
      '선배 하나가 게임하다가 모둠 발표 준비를 놓쳤대.',
      '우리 방 공지부터 볼게.',
      '너희 모둠에서는 역할을 어떻게 나눴어?',
    ],
  ],
  [
    [
      '같이 학원 다니던 애는 원하던 의예과에 붙었대.',
      '그 선배는 수업 시간에 뭘 했대?',
      '그 학과 얘기 들으면 네 생각은 어때?',
    ],
    [
      '선배가 수능 직전까지 오답 한 권만 보고 점수를 올렸대.',
      '틀린 걸 몇 번씩 다시 봤대?',
      '다시 보고 싶은 문제 딱 하나만 고를까?',
    ],
    [
      '아는 선배가 면접 입실 시간을 착각해 못 들어갔대.',
      '지금부터는 입실 마감을 따로 써야지.',
      '고사장 가는 길은 같이 확인할까?',
    ],
    [
      '아는 집은 다른 전형 최저를 보고 원서를 냈다가 난감했대.',
      '그럼 학과 이름까지 확인해야겠다.',
      '어느 조건부터 따로 적어 둘까?',
    ],
  ],
  [
    [
      '재수하던 친구가 여름부터 아침 시간을 지켜 성적을 올렸대.',
      '평일에 몇 시에 일어났대?',
      '지금 하루 중에 제일 좋은 시간은 언제야?',
    ],
    [
      '같은 독서실 선배가 작년보다 원서를 두 장 덜 쓰고도 붙었대.',
      '결국 어느 학과를 제일 가고 싶었대?',
      '붙어도 가지 않을 곳이 있으면 먼저 말해 줘.',
    ],
    [
      '졸업생 한 명이 학원 모평 접수처를 잘못 찾아갔대.',
      '공고에서 확인한 주소를 다시 적어 둘게.',
      '모교랑 시험장이 다를 수도 있는데 같이 볼까?',
    ],
    [
      '기숙에서 무리한 선배가 가을에 잠을 잘 못 잤대.',
      '이번 주부터는 잠자리에 드는 시간도 적을래.',
      '요즘 밤에 생각이 많아져서 못 자는 날도 있어?',
    ],
  ],
]
function peerStory(s, key) {
  const pool = neighborStories[year(s) === 10 ? 4 : stage(s)]
  const offset = key === 'success' ? 0 : 2
  return pool[offset + (roll(s, '소식' + key) < 0.5 ? 0 : 1)]
}
function tellNeighbor(s, a, tired) {
  const [gossip, enthusiasm, prompt] = peerStory(s, a.key),
    success = a.key === 'success',
    t = s.temper
  let message = '“' + gossip + '” ',
    fx = ''
  if (a.frame === 'invite') {
    message += '“' + prompt + '” '
    if (tired) {
      message += '“다음엔 그냥 내 얘기부터 물어보면 안 돼?”'
      fx = '스트레스+2 신뢰-1'
    } else if (t.reason || t.order) {
      message += '“' + enthusiasm + '”'
      fx = '자율+3 집중+1'
    } else {
      message += '잠시 머뭇거리더니 자기 이야기를 시작했다.'
      fx = '신뢰+2 열정+1'
    }
  } else if (success && tired) {
    message += '“오늘도 다른 집 얘기야? 밥 먹을 땐 잠깐 쉬자.”'
    fx = '신뢰-4 열정-2 스트레스+7'
  } else if (success && t.competitive) {
    message += '“' + enthusiasm + '”'
    fx = '집중+4 열정+6 스트레스+3'
  } else if (success) {
    message += '“내 얘기도 그 집에 가서 똑같이 해?” 수저 소리만 남았다.'
    fx = '신뢰-3 스트레스+5'
  } else if (!tired && (t.order || t.reason) && !t.sensitive) {
    message += '“' + enthusiasm + '”'
    fx = '자율+5 집중+3 스트레스+2'
  } else {
    message += '“나도 그렇게 될까 봐 그러는 거지?” 하던 얘기를 멈췄다.'
    fx = '스트레스+6 열정-3 신뢰-2'
  }
  return { message, fx }
}
function peerPanel(a) {
  const [story, , question] = peerStory(s, a.key)
  modal(
    '오늘 들은 이야기',
    noteBox('“' + story + '”', 'post') +
      '<p>어떤 말로 이어 갈까요?</p>' +
      stack(
        btn('소식만 전하고 아이 반응을 본다', () => takeAction({ ...a, frame: 'direct' }), 'option') +
          btn('“' + question + '”', () => takeAction({ ...a, frame: 'invite' }), 'option') +
          btn('오늘은 전하지 않기', actionSheet, 'pale'),
      ) +
      '<small>소식을 전하면 부모 행동 1회와 2시간을 써요. 비슷한 이야기가 잦으면 아이가 부담을 느낄 수 있어요.</small>',
  )
}

// 대화의 변주는 같은 달에 시간표를 만져도 다시 추첨하지 않는다.
const wishLetters = [
  [
    '낮잠 자다 깨도 시간이 많이 남았으면 좋겠어.',
    '오늘은 책가방을 그대로 두면 안 돼?',
    '종이 치고 아무것도 안 하는 날도 있었으면 좋겠어.',
    '잠깐만 달력에서 내 이름을 지워 줘. 쉬는 날이 필요해.',
  ],
  [
    '놀이터에서 딱 한 판만 더 하고 와도 돼?',
    '학교 끝나면 같이 가기로 했어. 기다려 줘도 돼?',
    '친구랑 분식집에서 할 얘기가 좀 있어.',
    '서로 학교 얘기 말고 딴 얘기도 좀 해 보고 싶어.',
  ],
  [
    '얼음이 더 늦게 녹는 컵이 있대. 집에서 해 볼래.',
    '베란다에서 싹을 키워서 매일 길이를 재 볼까?',
    '뭐가 달라지는지 직접 해 보고 사진으로 찍어 볼래.',
    '저번엔 조건을 두 개 바꿔서 애매했어. 다시 해 볼래.',
  ],
  [
    '운동화 묶을 줄 알아. 이제 혼자 달려 보고 싶어!',
    '바람 안 불 때 배드민턴 치러 갈까?',
    '계속 앉아 있으니까 몸이 굳어. 한 바퀴만 뛰고 올래.',
    '언덕을 다 오르면 복잡한 생각이 좀 가라앉더라.',
  ],
  [
    '읽다 만 책이 있어. 뒤에 무슨 일이 생기게?',
    '주인공이 나였으면 어땠을까? 뒷이야기를 써 보고 싶어.',
    '도서관에 기다리던 책이 들어왔대. 빌려 올게.',
    '갑자기 쓰고 싶은 말이 떠올랐어. 오늘 좀 써 두고 싶어.',
  ],
  [
    '그림으로 오늘 일기 써도 돼?',
    '끝까지 그린 다음에 제일 먼저 보여 줄게.',
    '찍어 둔 게 쌓였어. 한 장면만이라도 끝내고 싶어.',
    '이걸 계속 만들면 나한테 뭐가 맞는지 좀 알 것 같아.',
  ],
  [
    '틀린 건데, 지우고 다시 해 볼래.',
    '답을 외워 버린 것 같아. 숫자만 바꿔서 해 볼래.',
    '틀리는 데가 비슷해. 일단 세 문제만 다시 풀어 볼게.',
    '작은 구멍부터 메우고 싶어. 오답 노트 볼 시간을 남겨 줘.',
  ],
  [
    '우리 셋이 손잡고 편의점 한 바퀴 돌까?',
    '가족사진에 셋 다 나온 게 없네. 같이 돌아다니자.',
    '우리도 한 번쯤 밥 먹고 그냥 걸을까?',
    '목적지 없이 나갔다 오자. 요즘 셋이 있는 시간이 귀해.',
  ],
]
function wantedLine(s) {
  if (s.flags.dateUntil >= s.turn && s.wish === 1)
    return [
      '약속한 날에는 저녁을 같이 먹고 싶어.',
      '둘이 만나기로 한 시간까지만 비워 둘게.',
      '요즘은 서로 스케줄 맞추기가 더 어려워. 그날은 남겨 둘래.',
    ][Math.floor(s.turn / 2) % 3]
  if (s.pledge?.turn === s.turn)
    return '지난달에 약속했잖아. 이번 달엔 ' + hobbies[s.wish][0] + ', 기억하지?'
  if (s.wish === 0 && s.피로 >= 75) return '나 옷만 갈아입고 조금 잘래. 눈이 자꾸 감겨.'
  if (s.wish === 0 && s.스트레스 >= 75) return '할 일 얘기는 조금 있다 하자. 가만히 있고 싶어.'
  const category = s.history.slice(-4).filter((r) => r.hobby === s.wish).length
  if (s.turn % 3 === 0 && !category) return hobbies[s.wish][5]
  if (s.wish === 7 && s.부부 < 45) return '오늘은 다 같이 나가자. 산책할 때만큼은 둘이 안 싸우잖아.'
  return wishLetters[s.wish][stage(s)]
}
function partnerLine(s) {
  const work = s.partner.label
  if (s.flags.last_swap === s.turn) return '오늘 내 몫까지 해 줘서 고마워. 달력에 내 시간이 좀 생겼네.'
  if (s.flags.last_overtime === s.turn && s.partner.money)
    return '우리 둘 다 늦겠네. 밥은 누가 챙길지 먼저 정하자.'
  if (s.flags.last_meet === s.turn) return '거기서 들은 건 같이 확인해 보자. 작년 안내일 수도 있어.'
  if (s.spouse.streak >= 3 && !s.partner.hours)
    return '세 번 연달아 맡았더니 힘들다. 이번 달은 픽업을 좀 부탁해.'
  if (s.부부 < 46 && work === '아이와 대화') return '우리 말다툼을 들었나 봐. 일단 내가 좀 들어 볼게.'
  if (s.현금 < 230 && s.partner.money) return '이번엔 내가 더 일할게. 이번 달 통장부터 다시 보자.'
  if (s.피로 > 68 && work === '저녁·돌봄') return '애가 지쳐 보이네. 내가 일찍 와서 저녁부터 챙길게.'
  if (s.flags.last_listen === s.turn && work === '아이와 대화')
    return '둘이 얘기했어? 나는 캐묻지 않고 산책만 다녀올게.'
  if (year(s) === 10 && work === '진학 정보 찾기')
    return '졸업생도 신청할 수 있는지 올해 공고에서 다시 찾아볼게.'
  const lines = {
    '개인 약속': [
      '오늘 저녁은 내 약속 먼저 잡을게. 데리러 못 갈 것 같아.',
      '이번에는 저녁 당번을 쉬고 싶어.',
    ],
    '추가 근무': [
      '내가 조금 더 벌어 올게. 학원 가는 날 누가 데리러 가지?',
      '추가 근무야. 데리러 갈 수 있는 날이 몇 번 없어.',
    ],
    '진학 정보 찾기': [
      '학부모 단체방에 뭐가 올라왔네. 날짜부터 볼게.',
      '학교 홈페이지 좀 살펴볼게. 안내장이 바뀐 것 같아.',
    ],
    '저녁·돌봄': [
      '이번 달은 내가 돌아오는 길을 같이할 수 있어.',
      '오늘은 내가 밥할게. 다 같이 먹을 수 있을까?',
    ],
    '아이와 대화': [
      '모처럼 단둘이 마실 좀 다녀올게.',
      '작년 이맘때 얘기를 하더라. 내가 마저 듣고 올게.',
    ],
  }
  return [s.partner.line, ...(lines[work] || [])][s.turn % 3] || s.partner.line
}

;
'use strict'
// 월초 사건 → 생활·학교 결정 → 월말 결산 순서. 같은 달에 사건이 겹쳐도 앞선 결정을 버리지 않는다.
const stageLocations = [
  23, 16, 2, 10, 24, 10, 13, 21, 3, 15, 21, 11, 16, 16, 21, 1, 2, 23, 10, 1, 3, 2, 2, 2, 13, 14, 5, 21,
  2, 11, 2, 2, 2, 23, 22, 3, 21, 1, 5, 22, 21, 6, 5, 5, 1, 7,
]
const leads = [
  [
    '봄학기 작은 설명회',
    '같은 반 부모가 학교 선택과목 설명회 얘기를 해 줬어. 토요일에 갈까?',
    5,
    '부모시간+4 자율+2 집중+2',
    '성실+2',
    '지역 교육청 자료집에 학교별 개설표가 있었다.',
    '전화로 자료 신청만 했다.',
  ],
  [
    '인기 반에 빈자리 하나',
    '오늘 안에 등록하면 된대. 체험부터 해 볼까? 단톡방 얘기라 아직 확인은 못 했어.',
    3,
    '현금-8 피로+4 수학+1',
    '스트레스-3',
    '한 수업을 들었다. 모르는 단어를 따로 적어 왔다.',
    '자기 속도에 맞는 반을 더 둘러보기로 했다.',
  ],
  [
    '독서 모임 첫 자리',
    '도서관에서 부모가 번갈아 진행하는 모임을 만든대. 시간 낼 수 있을까?',
    15,
    '부모시간+5 국어+1 친구+3',
    '자율+2',
    '친구들과 같은 책을 읽고도 다른 말을 하는 게 신기했단다.',
    '대신 참여 도서 목록만 받았다.',
  ],
  [
    '강의 잘한다는 분',
    '개인 과외를 소개받았어. 첫 상담 비용이 든다는데 한 번 만나 볼까?',
    10,
    '현금-5 부모시간+2 열정+3',
    '부부+2',
    '칠판보다 질문을 받아 주는 방식이 눈에 들어왔다.',
    '우선 지금 선생님께 막히는 단원을 물어보기로 했다.',
  ],
  [
    '아는 집의 작년 원서표',
    '작년 이 점수로 붙었다면서 추천해 준 전형이 있어. 올해도 같을까?',
    21,
    '부모시간+3 집중+4 자율+1',
    '부부+3',
    '모집단위와 최저 조건을 대조해 보니 학과가 달랐다.',
    '지난해 사례로 아이를 재촉하지 않기로 했다.',
  ],
  [
    '주말 공동 셔틀',
    '근처 가족끼리 돌아가며 픽업하재. 우리 쪽만 매번 늦게 끝나면 어떡하지?',
    7,
    '부모시간+4 배우자+6 부부+3',
    '예민-3',
    '운전 당번인 주와 일찍 쉴 수 있는 주를 나눴다.',
    '이번에는 우리 식구 시간표부터 안정시키기로 했다.',
  ],
  [
    '새로 생긴 무료 특강',
    '학교 선생님이 주말에 진로 체험 자리가 남는다고 했대. 아이한테 먼저 물어볼까?',
    11,
    '시간+3 과학+1 의약+2',
    '친구+2',
    '들고 온 팸플릿에 질문 표시가 세 개다.',
    '친구들과 약속한 시간이 더 소중하다고 했다.',
  ],
  [
    '중고 문제집 묶음',
    '주민 모임에서 교재를 나눠 준대. 올해 교육과정과 맞는지 한번 볼까?',
    0,
    '부모시간+2 성실+2 현금+2',
    '피로-2',
    '필요한 판본만 골라 교재 예산 2만 원을 아꼈다.',
    '책꽂이에 아직 해결하지 못한 문제집부터 보였다.',
  ],
  [
    '마을 체육관 여름반',
    '동네 체육관에 생존수영을 낯설어하는 아이를 위한 적응반이 있대. 같이 물어볼까?',
    13,
    '현금-3 부모시간+2 피로-5',
    '자율+2',
    '기다리는 내내 힘을 주던 발가락이 풀렸다. 다음번엔 물가에 조금 더 오래 있고 싶단다.',
    '방금 학교에서 받은 수업 안내를 함께 읽었다.',
    0,
    3,
  ],
  [
    '현관 앞 귀가 짝',
    '같은 아파트 친구와 번갈아 데려다주재. 하교 시간이 달라도 괜찮을까?',
    16,
    '부모시간+4 친구+5 부부+2',
    '예민-3',
    '다른 날에는 누가 데려오는지 아이들 손에도 작은 표를 하나씩 쥐여 줬다.',
    '가끔 하교 시간이 달라져 지금 방식대로 만나기로 했다.',
    0,
    3,
  ],
  [
    '달력에 없는 임시 휴업일',
    '개교기념일에 학교 안 돌봄이 열리는지 단체방에서 말이 달라. 확인해 볼까?',
    21,
    '부모시간+2 배우자+4',
    '부모시간+4 신뢰+3',
    '대상이 정해져 있어서 먼저 신청해야 했다. 사정을 공유하고 대기 명단도 확인했다.',
    '그날만은 미리 반차를 내고 함께 먹을 점심을 골랐다.',
    0,
    3,
  ],
  [
    '자유학기 공방 추첨',
    '희망자가 많아 공방 반은 추첨한대. 떨어지면 어떤 활동이 좋은지 물어볼까?',
    5,
    '시간+2 자율+4 표현+1',
    '신뢰+2',
    '아이에게 두 번째 희망을 물어보니 생각도 못 한 라디오 방송 이야기가 나왔다.',
    '친구들과 상의하고 학교에서 직접 정하겠단다.',
    4,
    4,
  ],
  [
    '축제 날과 레벨 테스트',
    '다른 중학교는 시험 끝난 주에 진단을 본대. 우리 학교는 축제랑 겹치는데 시간을 바꿀 수 있을까?',
    23,
    '부모시간+2 열정+3',
    '친구+3',
    '선생님이 다른 학교의 시험 주간도 받아 적더니 다음 회차를 안내했다.',
    '“이번엔 축제를 끝까지 보고 싶어.” 참가 신청서에 직접 이름을 적었다.',
    4,
    6,
  ],
  [
    '고등학교 수업 공개일',
    '학교 설명회에만 가지 말고 실제 수업하는 걸 보러 가 보재. 평일 오후야.',
    2,
    '부모시간+5 자율+3 열정+2',
    '부부+2',
    '질문이 오가는 시간을 보자 어떤 수업에 들어가고 싶은지 감이 잡혔다.',
    '아이와 함께 집에서 학교 교육과정표를 펴 보기로 했다.',
    5,
    6,
  ],
  [
    '공동교육과정 장비 점검',
    '헤드셋 대여가 된대. 집에서 실시간 수업을 들을 때 필요한 장비부터 확인해 볼까?',
    10,
    '부모시간+2 집중+3 자율+3',
    '피로-4',
    '소리가 안 들렸던 건 선이 빠져서였다. 다음 주에 일찍 접속해 보기로 했다.',
    '교내의 학습 공간을 확인해 두고 그날은 일찍 잤다.',
    7,
    8,
  ],
  [
    '공공 대입 상담 주간',
    '학교 밖에서도 선생님께 전화로 원서 상담을 받을 수 있대. 질문을 정리해 볼까?',
    5,
    '부모시간+3 표현+1 예민-5',
    '신뢰+2',
    '“학과가 둘인데 최저가 같은가요?” 먼저 말문을 연 쪽은 아이였다.',
    '학교 상담 때 먼저 물어보겠다고 메모장을 꺼냈다.',
    8,
    10,
  ],
  [
    '돌봄 교실 귀가 명단',
    '친구 할머니가 한 번 같이 데려오실 수 있대. 인계 가능한 사람이 정해져 있는지 확인해 볼까?',
    16,
    '부모시간+2 배우자+4 부부+2',
    '체력-2 신뢰+3',
    '정해진 신청서에 인계할 사람과 날짜를 썼다. 아이와도 만날 장소를 같이 확인했다.',
    '그날은 내가 미리 퇴근하기로 했다. 아이는 현관에서 기다리겠다며 손가락을 걸었다.',
    0,
    2,
  ],
  [
    '방학 중 문 닫는 도서관',
    '아동 자료실이 공사한대. 아파트 작은 도서관 개방 시간이 바뀌었다던데 둘러볼까?',
    15,
    '시간+2 부모시간+2 국어+1',
    '자율+2',
    '열 시 전에는 문이 닫혀 있었다. 아이가 문 앞에 붙은 운영표에서 갈 수 있는 날을 찾았다.',
    '친구와 한 권씩 바꿔 읽기로 했다. 다 읽을 때까지 표지에 끼울 책갈피 두 개를 골랐다.',
    0,
    3,
    [6, 7, 12, 1],
  ],
  [
    '수행평가가 몰린 주',
    '단체방에서는 제출일이 목요일이래. 안내문에는 수업 중 개별 발표라고 적혀 있어. 같이 읽을까?',
    21,
    '부모시간+2 자율+3 성실+1',
    '신뢰+2',
    '반별 시간표가 달랐다. 아이가 자기 반 발표일과 준비물을 수첩에 따로 표시했다.',
    '담당 선생님께 직접 물어보겠다고 내일 아침 알람에 한 줄 적었다.',
    4,
    8,
    [4, 5, 6, 9, 10, 11],
  ],
  [
    '축구부 친구가 쓰던 교복',
    '졸업한 선배네 체육복이 남는대. 학교에서 여는 나눔 장터도 알아볼까?',
    28,
    '부모시간+3 현금+3 부부+1',
    '자율+2',
    '허리가 맞는 체육복 바지 한 벌을 찾았다. 이름표를 바꿔 달고 남은 옷은 다시 장터에 냈다.',
    '작년에 입던 바지 단을 풀어 보겠단다. 한 뼘은 더 남았다며 발끝을 내밀었다.',
    4,
    8,
    [2, 3, 4, 10, 11],
  ],
  [
    '고교 과목 수요 조사',
    '신청을 빨리 해야 자리가 난다는데 안내장에는 수요 조사라고 돼 있어. 아이와 같이 볼까?',
    10,
    '부모시간+3 자율+3 집중+2',
    '피로-2',
    '정식 수강 신청은 따로 있었다. 일단 배우고 싶은 것과 이유부터 쓰기로 했다.',
    '“과목 이름부터 찾아볼래.” 아이가 학교 홈페이지에서 과목 소개를 읽었다.',
    7,
    8,
    [4, 5, 6, 7, 8],
  ],
  [
    '거점학교에 가는 저녁',
    '다른 학교에서 듣는 과목은 우리 학교 시험이 끝난 뒤에도 수업이 있대. 두 학교 일정을 맞춰 볼까?',
    22,
    '부모시간+3 성실+2 예민-2',
    '자율+2',
    '다른 학교 시험 주간이 달랐다. 학원 보강을 잡으면 안 되는 날을 찾아 동그라미를 쳤다.',
    '담당 선생님께 운영 달력을 먼저 요청하겠다고 학급방에 질문을 올렸다.',
    7,
    8,
  ],
  [
    '졸업생도 접수하는 날',
    '모평을 어디서 치는지 같이 확인해 줄까? 작년처럼 알아서 신청되는 건 아니잖아.',
    5,
    '부모시간+2 성실+2 자율+2',
    '신뢰+3',
    '모교와 지정 학원 공고를 대조해 접수처와 준비물을 적어 뒀다.',
    '“내가 직접 전화해 봤어.” 작년에 쓰던 수첩에 통화 시간을 남겨 놨다.',
    10,
    10,
    [3, 4, 5, 6, 7],
  ],
  [
    '대학별 고사 셔틀',
    '학교 정문까지 전철로 가면 빠르대. 근데 시험 보는 건물이 다른 캠퍼스라는데 같이 볼까?',
    22,
    '부모시간+3 예민-4 성실+2',
    '자율+2',
    '인터넷 지도에 같은 대학의 두 캠퍼스가 떴다. 고사장 공지에서 확인할 주소와 입실 마감을 같이 적었다.',
    '수험표를 받으면 아이가 직접 경로를 정해 보고 교통편이 이상할 때만 같이 보기로 했다.',
    9,
    10,
    [7, 8, 9, 10],
  ],
]
function arcAt(s) {
  const y = year(s),
    m = month(s),
    timing = roll(s, 'curve')
  if (s.turn === 0) return null
  if (s.turn === 91) {
    if (s.seen.stay) return 'lateTrain'
    if ((s.seen.part || s.seen.friendOnly) && roll(s, 'radioSong', 0) < 0.52) return 'sharedRadio'
  }
  if (s.turn === 55 && (s.plan.hobby === 5 || s.flags.video >= 2) && timing < 0.75) return 'radioDay'
  if (
    y >= 1 &&
    y <= 3 &&
    [5, 7, 9].includes(m) &&
    !s.seen.missedCall &&
    (s.spouse.streak >= 2 ||
      (s.flags.last_overtime >= s.turn - 1 &&
        (s.partner.money || s.체력 < 50 || s.flags.last_meet >= s.turn - 2)))
  )
    return 'missedCall'
  if (
    y >= 3 &&
    s.turn < 94 &&
    !s.seen.myStory &&
    !s.queue.length &&
    s.flags.comparisons >= 3 &&
    s.flags.lastComparison >= s.turn - 2 &&
    (s.스트레스 >= 57 || s.신뢰 < 45)
  )
    return 'myStory'
  if (s.turn === 27 && !s.seen.camera) return 'camera'
  if (s.turn === 52 && roll(s, 'complexion', 0) <= 0.85 && !s.seen.acne) return 'acne'
  if (s.turn === 61 && !s.seen.crush) return roll(s, 'affection', 0) > 0.82 ? 'friendOnly' : 'crush'
  if (s.turn === 66 && roll(s, 'smoke', 0) < 0.08) return 'smoke'
  if (!s.seen.health && [7, 8].includes(y) && [5, 10].includes(m) && s.피로 >= 67 && timing < 0.38)
    return 'health'
  if (!s.seen.spat && (s.부부 < 50 || s.spouse.streak >= 3 || s.예민 >= 59)) return 'spat'
  if (!s.seen.work && s.costs.추가소득 >= 105) return 'work'
  if (!s.seen.wish && (s.broken >= 2 || s.신뢰 < 45 || s.피로 > 85)) return 'wish'
  const anchors = {
    1: 'elder',
    7: 'reading',
    14: 'team',
    21: 'career',
    27: 'camera',
    34: 'loan',
    38: 'bus',
    43: 'health',
    49: 'path',
    52: 'acne',
    57: 'social',
    61: 'crush',
    66: 'peer',
    73: 'club',
    79: 'switch',
    87: 'course',
    93: 'prep',
    99: 'bus',
    103: 'prep',
    121: 'mature',
    124: 'dorm',
  }
  if (s.turn === 124 && s.repeatMode !== 3) return null
  if (s.turn === 52 && roll(s, 'complexion', 0) > 0.85) return 'health'
  const arc = anchors[s.turn]
  if (
    arc &&
    !s.seen[arc] &&
    (['acne', 'crush', 'career', 'camera', 'peer', 'mature', 'dorm'].includes(arc) || timing < 0.64)
  )
    return arc
  return null
}
function queueKey(s, k, delay = 0) {
  if (k === 'dateResolve') k = roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay'
  const item = Object.hasOwn(branches, k) ? { kind: 'event', source: 'arc', id: k } : { kind: k }
  if (delay > 0) {
    s.due.push({ turn: s.turn + delay, ...item })
    return
  }
  s.queue.push(item)
}
// 학년과 실제 모집 시기가 맞는 처음 듣는 정보만 뽑는다. 공고 대조는 별도 행동이다.
function availableTips(s, turn = s.turn) {
  const y = year({ turn }),
    m = month({ turn })
  if (y >= 9 && [1, 2, 11, 12].includes(m)) return []
  return leads.flatMap((row, i) => {
    const min = row[7] ?? (i === 4 ? 8 : i === 0 ? 5 : 0)
    const max = row[8] ?? (i === 0 ? 8 : 10)
    const season = row[9] || { 0: [2, 3, 4, 5], 8: [5, 6, 7], 11: [3, 4, 5, 6] }[i]
    if (s.seen['tip' + i] || y < min || y > max || (season && !season.includes(m))) return []
    return [i]
  })
}
function dynamicArticle(s) {
  const ids = availableTips(s)
  if (!ids.length) return null
  return { kind: 'event', source: 'tip', id: pickOne(s, 'tip', ids) }
}
// 무작위 일상에도 맥락이 있다. 특히 학원을 선택하지 않은 집에 학원 숙제를 배정하지 않는다.
function dayFits(s, id) {
  const y = year(s),
    m = month(s),
    school = y < 10
  if (
    school &&
    [1, 8].includes(m) &&
    [
      2, 5, 6, 9, 12, 14, 15, 21, 22, 25, 27, 31, 32, 34, 36, 39, 40, 42, 43, 48, 49, 50, 51, 52, 54, 56,
      61, 62,
    ].includes(id)
  )
    return false
  if ([17, 24, 38, 39, 46, 56].includes(id)) return [1, 3].includes(s.plan.lesson)
  if (id === 0) return s.plan.lesson === 1
  if (id === 5) return [4, 5, 6, 7, 9, 10].includes(m)
  if (id === 21) return [3, 4, 8, 9].includes(m)
  if (id === 33) return y === 4 && m >= 3 && m <= 7
  if (id === 53) return y < 9
  if (id === 70) return y === 8 || (y === 9 && [3, 4, 5].includes(m))
  if ([40, 43, 51].includes(id)) return y !== 4 || [9, 10, 11, 12].includes(m)
  return true
}
function issueMonth(s) {
  s.queue = []
  clearMonth(s)
  const y = year(s),
    m = month(s)
  if (s.flags.unpack === s.turn) {
    const call = s.친구 < 42
    const msg = call
      ? '이삿짐을 풀다가 예전 반 단체 사진이 나왔다. 주말에 친구와 영상 통화하기로 했다.'
      : '체육복을 넣은 상자에 친구가 써 준 새 동네 버스 번호가 보인다. 첫날엔 같이 가 준단다.'
    applyEffects(s, call ? '친구+2 신뢰+1' : '친구+1 피로-2')
    s.notes.push(msg)
    note(s, '두 번째부터는 달랐던 짐 정리', msg, 16)
  }
  if (y === 9 && m === 2) newMagnet(s, null)
  if (y >= 9 && m === 2) {
    if (s.admission === '정시') s.queue.push({ kind: 'decisions', regular: true })
    else s.queue.push({ kind: 'end' })
    return
  }
  const due = s.due
    .filter((e) => e.turn <= s.turn)
    .map((e) =>
      e.id === 'dateResolve' ? { ...e, id: roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay' } : e,
    )
  s.due = s.due.filter((e) => e.turn > s.turn)
  s.queue.push(...due)
  const remembered = finishPromise(s),
    echo = memoryEcho(s)
  if (remembered) s.queue.push(remembered)
  if (echo) s.queue.push(echo)
  if (s.holiday?.turn === s.turn) s.queue.push({ kind: 'holidayResult' })
  if (y >= 9 && m === 10) {
    s.flags.finalists = listFinalists(s)
    if (s.picks.some((id) => hasInterview(colleges[id]))) s.queue.push({ kind: 'shortlist' })
  }
  const id = stories.findIndex((r) => r[0] === grades[y] && +r[1] === m)
  if (id >= 0) {
    const skipInterview =
      y === 9 &&
      m === 10 &&
      !(
        s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '종합') &&
        s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '논술')
      )
    if (!skipInterview) s.queue.push({ kind: 'event', source: 'base', id })
  }
  const arc = arcAt(s)
  if (arc && !s.seen[arc]) queueKey(s, arc)
  const tip =
    s.flags.info === s.turn ||
    (s.turn > 0 &&
      !s.queue.length &&
      s.partner.label === '진학 정보 찾기' &&
      roll(s, 'news') < 0.17 &&
      s.turn - (s.flags.lastLead ?? -4) > 3)
  if (tip) {
    const news = dynamicArticle(s)
    if (news) {
      s.queue.push(news)
      s.flags.lastLead = s.turn
    }
  }
  // 재수는 고정 원서·시험 일정과 일상 사이에 비는 달이 없다.
  // 일상끼리만 간격을 둔다. 수능 뒤에 ‘첫 휴일’이나 접수 이야기가 나오지 않게 한다.
  const repeat = y === 10
  const hasGap = s.turn - (repeat ? (s.flags.lastRepeatDay ?? -4) : (s.flags.lastFreeDay ?? -4)) > 1
  const openForDay = repeat ? [5, 7, 9].includes(m) : !scheduledTasks(s).length
  const everydayChance = y === 9 ? 0.26 : s.turn - s.lastEvent > 1 ? 0.55 : 0.33
  if (!s.queue.length && hasGap && openForDay && roll(s, 'chance') < (repeat ? 0.76 : everydayChance)) {
    const pool = everyday
      .map((r, i) => [+r[0], i])
      .filter(
        ([stage, i]) =>
          stage === (repeat ? 4 : y < 2 ? 0 : y < 4 ? 1 : y < 7 ? 2 : 3) &&
          !s.seen['life' + i] &&
          (!repeat || !((i === 72 && m !== 5) || (i === 74 && m === 7) || (i === 77 && m === 5))),
      )
    const fit = pool.filter(([, id]) => dayFits(s, id))
    if (fit.length) {
      // 학기와 시간표가 맞아야만 만나는 사건에 짧은 기회를 준다.
      const narrow = fit.filter(([, i]) => [0, 5, 17, 21, 24, 33, 38, 39, 46, 56, 70].includes(i))
      const first = pickOne(s, 'day', pool)[1]
      const selected = dayFits(s, first) ? first : pickOne(s, 'otherDay', fit)[1]
      const id =
        narrow.length && roll(s, 'onlyThisMonth') < 0.4 ? pickOne(s, 'seasonDay', narrow)[1] : selected
      s.queue.push({ kind: 'event', source: 'day', id })
      if (repeat) s.flags.lastRepeatDay = s.turn
      else s.flags.lastFreeDay = s.turn
    }
  }
  const fixed = scheduledTasks(s)
  if (fixed.includes('pray')) s.flags.prayerOffered = false
  s.queue.push(...fixed.map((kind) => ({ kind })))
  if (s.queue.length) s.lastEvent = s.turn
}
// 미리 보는 일정과 실제 월초의 공유 달력. 확정되지 않은 개인 사건은 예고하지 않는다.
function scheduledTasks(s, turn = s.turn) {
  const y = year({ turn }),
    m = month({ turn }),
    tasks = []
  const task = (kind) => tasks.push(kind)
  if ([1, 6].includes(turn)) task('care')
  if (y < 9 && [7, 12].includes(m)) task('holiday')
  if (y === 6 && m === 12) task('school')
  if (y === 9 && m === 5) task('recommend')
  if (y === 6 && m === 2) task('placement')
  if (y < 9 && m === 2 && !s.keepsakes.some((r) => r.grade === y)) task('keep')
  if ((y === 4 && m === 4) || (y === 7 && m === 3)) task('dream')
  if ((y === 5 && m === 5) || (y === 8 && m === 4)) task('rubric')
  if (y === 7 && m === 6) task('experiment')
  if ([7, 8].includes(y) && m === 9) task('course')
  if ([7, 8, 9].includes(y) && [7, 12].includes(m)) task('term')
  if ((y === 7 && m === 11) || (y === 8 && m === 12)) task('rush')
  if (y >= 9) {
    if (m === 6 || m === 8) task('mock')
    if (m === 8) task('rush')
    if (m === 9) task('apply')
    if (m === 10) task('pray')
    if (m === 11) {
      task('exam')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '종합')) task('interview')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '논술')) task('essay')
      if (s.picks.some((i) => colleges[i].kind === '실기')) task('audition')
    }
    if (m === 12) task('decisions')
    if (m === 1 && !s.offers.length) task('regular')
  }
  return tasks
}
const agendaNotes = {
  care: ['방과후·돌봄', '이용권 잔액과 하교 뒤 가족이 올 때까지의 빈 시간을 살펴요.'],
  holiday: ['방학 일정 고르기', '다음 달에 쓸 아이 시간과 부모 시간, 여행·특강 비용을 같이 생각해요.'],
  school: ['고교 지망표', '생활권과 가능한 학교, 통학 시간과 선택과목을 비교해요.'],
  recommend: ['학교장 추천', '내신과 학교 기준을 보고 교내 절차에 지원할지 정해요.'],
  placement: ['고교 배정', '입학할 학교가 정해져요. 배정과 실제 통학을 구분해요.'],
  keep: ['가족 자석', '올해의 기억과 봄에 지킬 약속을 하나 고릅니다.'],
  dream: ['진로 탐색', '지금 좋아하는 분야를 묻고 다른 분야도 넓게 살펴봐요.'],
  rubric: ['발표 수행', '수업 시간에 제시한 평가 기준과 친구의 질문을 챙겨요.'],
  experiment: ['과학 실험', '변인은 하나만 바꾸고 원자료에 단위와 시간을 적어요.'],
  course: ['선택과목', '희망 분야 외에 실제 개설 여부와 다른 학교까지의 거리도 봐요.'],
  term: ['학기 성적표', '이수 기준과 부족한 학점, 보충 기회를 확인해요.'],
  rush: ['현강 접수', '반 이름과 요일을 확인하고 신청 뒤 확정까지 눌러요. 천천히 하는 방식도 있어요.'],
  mock: ['모의평가', '약한 영역을 찾아요. 수능 최저는 실제 수능에서 다시 따져요.'],
  apply: ['수시 원서', '일반대 최대 6회. 합격하면 등록을 포기해도 그해 정시는 지원할 수 없어요.'],
  pray: ['시험 전 응원', '한 번만 쓸 수 있어요. 절·성당·교회·집 모두 같은 보상이에요.'],
  exam: ['수능', '남은 시간을 과목에 나눠요. 대학별 고사는 지원 내역에 따라 달라져요.'],
  interview: ['면접', '본인의 수업 과정과 직접 맡은 일을 떠올려요.'],
  essay: ['논술', '주장과 자료, 근거를 대조해요.'],
  audition: ['실기', '컨디션과 준비 과정을 함께 살펴요.'],
  decisions: ['수시 결과', '예비 순번과 충원 합격은 달라요. 입학처 공지를 대조해요.'],
  regular: ['정시 지원 기회', '수시 합격이 없다면 가·나·다군에 한 장씩 지원할 수 있어요.'],
  end: ['마지막 가족회의', '진학과 가족의 안부를 따로 돌아봐요.'],
}
function comingUp(s) {
  const result = []
  for (let turn = s.turn + 1; turn <= (year(s) === 10 ? 131 : 119) && result.length < 3; turn++) {
    const ids = scheduledTasks(s, turn)
    if ([119, 131].includes(turn)) ids.push('end')
    if (ids.length)
      result.push({ turn, month: stamp({ turn }), entries: ids.map((k) => agendaNotes[k]) })
  }
  return result
}
function imageMode(id, body) {
  if (
    [
      'crush',
      'letters',
      'dateExam',
      'dates',
      'stay',
      'lateTrain',
      'librarySeat',
      'sharedRadio',
      'noteAgain',
    ].includes(id)
  )
    return 'shy'
  if (['wish', 'social', 'switch', 'myStory', 'compareAgain'].includes(id)) return 'crossed'
  if (
    [
      'tutor',
      'switch2',
      'cut',
      'reading',
      'prep',
      'tutor2',
      'retakeScene',
      'silence',
      'patchAudio',
      'credits',
    ].includes(id) ||
    /성적표|풀이|재측정|문제집|수학 노트|학습지|문장제|구구단|채점표|풀어|공식|탐구|조사|자료|수행평가|단어장|시험지|보고서|문제|과제|발표|분석|실험|계산|증명|그래프|연습|규정|공부|수학|수업표|집중/.test(
      body,
    )
  )
    return 'focus'
  if (
    [
      'acne',
      'smoke',
      'social',
      'part',
      'wish',
      'health',
      'spat',
      'peer',
      'switch',
      'smokeHelp',
      'club',
      'reconcile',
      'makeup',
      'missedCall',
      'sideDish',
      'stayFriends',
    ].includes(id)
  )
    return 'quiet'
  if (
    [
      'photo',
      'cinema',
      'crush',
      'friendOnly',
      'stay',
      'dates',
      'author',
      'team2',
      'tutor2',
      'club2',
      'elder2',
      'promotion',
      'togetherDinner',
      'chalk',
      'radioDay',
      'endCredit',
    ].includes(id) ||
    /신나|기쁘|웃음|웃었|축하|즐거|박수|설렌|신기|칭찬|좋아하|반가|뿌듯|설레|자랑|경기|선물|축제|웃는|도전|반갑|해냈/.test(
      body,
    )
  )
    return 'cheer'
  return /속상|어렵|눈물|고민|긴장|걱정|피곤|잠들|아프|서운|배가 아|힘들|아파|걸려|놀릴|곤란|멀어|겁이|겁나|무섭|속이|열이|떨려|울먹|탈락|실수|싫어|무거|지쳤|피해|울음|무서|한숨|갈등|불안|답답|거리다|싸웠|늦어|빼앗|밀린|떨어졌/.test(
    body,
  )
    ? 'quiet'
    : 'kids'
}
function article(s, item) {
  const { source, id } = item
  if (source === 'tip') {
    const [title, text, place, fxA, fxB] = leads[id]
    return {
      title,
      text: '“' + text + '”',
      place,
      who: 'partnerOnly',
      mood: 'kids',
      options: [
        [id === 4 ? '올해 기준을 확인한다' : '해 보자', fxA],
        ['이번엔 넘어가자', fxB],
      ],
    }
  }
  const row = source === 'base' ? stories[id] : source === 'day' ? everyday[id] : branches[id]
  let [, place, title, text, a, fx, b, fy, nextA, nextB] = row
  if (source === 'day') {
    if (id === 55 && s.plan.lesson !== 3) {
      text =
        '내일은 학원가 공개 체험 수업이다. 신청자에게서 교재가 품절됐다는 연락이 왔다. 중고 가격은 두 배다.'
      title = '공개 체험 수업의 교재'
    }
    if (id === 63 && ![1, 3].includes(s.plan.lesson)) {
      text = '가방 안에서 빈 캔들이 굴러 나왔다. 자습하다가 자꾸 졸려서 샀단다.'
      a = '오늘 저녁 공부 대신 수면'
    }
    if (id === 70 && year(s) === 8)
      text =
        '한 학년 위 선배가 학교 추천을 받았대. 우리 학교는 어떤 절차를 거치는지 지난해 안내를 찾았다.'
    if (id === 71) {
      place = 10
      if (s.joints[year(s) - 8] !== 'online') {
        title = '온라인 체험 수업'
        text = '공동교육과정 맛보기 수업 도중에 집 인터넷이 끊겼다. 다음에 신청해도 될지 걱정이란다.'
      }
    }
  }
  if (source === 'day' && id === 72 && s.repeatMode !== 3) place = 0
  if (source === 'day' && id === 74 && s.repeatMode === 3)
    text = '정기 외출 날, 동창이 축제에 초대했다. 만나는 게 반갑고 또 겁난다.'
  if (source === 'day' && id === 75 && s.repeatMode === 3) b = '외출 때 가족과 밥 먹기'
  if (source === 'base') {
    place = stageLocations[id]
    if (id === 20 && ![1, 3].includes(s.plan.lesson)) {
      text = '학교 시험 범위와 집에서 풀던 문제집의 단원 순서가 다르다. 교과서 귀퉁이에 별표가 있다.'
      b = '학교 보충 수업 문의'
    }
    if (id === 2) {
      if (![1, 3].includes(s.plan.lesson)) title = '책가방 속 가정통신문'
      const covered = Math.min(remainingCare(s), 7)
      a = '학교 바둑반 · 이용권 ' + covered + '만'
      fx = (covered < 7 ? '현금-' + (7 - covered) + ' ' : '') + '수리+2'
      text += ' 목요일 바둑반 수강료는 7만 원이다.'
    }
    if (id === 24)
      text = '한 곳은 아침에 가깝고 다른 곳은 선택과목이 많다. 등굣길과 수업표가 자꾸 마음에 걸린다.'
    if (id === 31 && s.plan.lesson !== 2) {
      text = '수행평가 순서가 바뀌어 하교가 늦어질 수 있단다. 시간표에 이미 잡힌 저녁 약속과 겹친다.'
      a = '저녁 약속 시간 바꾸기'
      b = '오늘만 저녁 일정 비우기'
    }
    if (id === 32 && mainTrack(s) !== 1)
      text =
        '친구가 고른 과목은 석차가 안 나온대. 그런데 나는 ' +
        ['사회문화', '물리학', '생명과학', '문학'][mainTrack(s)] +
        '에 더 마음이 가.'
    if (id === 34 && !s.crossTerms.length)
      text =
        '공동교육과정 안내를 보니 거점학교 수업이 끝나면 마지막 마을버스가 떠난다. 신청 전에 귀가 방법부터 알아볼까?'
    if (id === 35 && s.area === 5)
      text = '읍내 자습실에는 창가 자리만 남았다. 집에서는 고양이가 자꾸 책상에 올라온다.'
  }
  if (id === 'friendOnly' && !s.seen.crush)
    text =
      '“사실 좋아하던 애가 있었어.” 어제 처음 마음을 전했다는데, 친구는 지금처럼 지내고 싶다고 답했단다. “어색해도 인사는 해야겠지?”'
  if (id === 'silence') {
    text +=
      (s.flags.comparisons || 0) === (s.flags.tablePromise || 0)
        ? ' 아이가 먼저 앉는다. “진짜 한 번도 그 집 얘기 안 했네.”'
        : ' 아이가 숟가락으로 그릇을 톡 건드린다. “지난주에 또 했잖아.”'
  }
  if (id === 'bus' && ![1, 3].includes(s.plan.lesson))
    text =
      '다음 달 들어가 볼 반의 시간표를 받아 왔다. 끝나고 정류장까지 걸으면 막차까지 6분밖에 안 남는다.'
  if (id === 'acne' && [1, 2, 3].includes(s.plan.lesson)) text += ' 공교롭게도 빈 시간은 수업과 겹친다.'
  if (id === 'tutor' && year(s) >= 7)
    text =
      '과외 선생님이 멈춰 섰다. “인원이 다른 두 반이잖아. 그런데 넌 왜 셋으로 나눴어?” 아이가 종이에 세 칸을 그린다.'
  if (id === 'smoke' && s.신뢰 < 45)
    text =
      '생활교육 담당 선생님이 흡연 사실을 확인했다고 한다. 아이가 문을 닫으며 한마디 한다. “어차피 날 안 믿잖아.”'
  if (source === 'base' && id === 0)
    text =
      '“' + parents(s)[0] + ', 합창할 때 나 보일까? 맨 뒷줄인데.” 토요일 대체 근무와 첫 공연이 겹쳤다.'
  if (
    [
      'loan',
      'career',
      'spat',
      'promotion',
      'work',
      'partnerJob',
      'second',
      'career2',
      'reconcile',
    ].includes(id)
  )
    return {
      title,
      text,
      place: +place,
      mood: id === 'spat' ? 'quiet' : 'kids',
      who: 'parents',
      upset: id === 'spat',
      options: [
        [a, fx, nextA],
        [b, fy, nextB],
      ],
    }
  const teacher = +place === 5 || id === 'health'
  const friend =
    year(s) >= 4 &&
    [6, 14].includes(+place) &&
    !['part', 'dateFuture', 'stayFriends', 'togetherDinner'].includes(id)
  return {
    title,
    text,
    place: +place,
    mood: imageMode(id, title + ' ' + text),
    who:
      id === 'togetherDinner'
        ? 'all'
        : teacher
          ? 'teacher'
          : id === 'tutor' || id === 'tutor2'
            ? 'tutor'
            : friend
              ? 'friend'
              : 'self',
    options: [
      [a, fx, nextA],
      [b, fy, nextB],
    ],
  }
}
// 기질은 행동에 드는 노력과 얻는 힘을 모두 바꾼다. 다음 대사와 분리해 장면에 없는 행동을 지어내지 않는다.
function responseEffect(s, e, index) {
  const t = s.temper,
    what = e.options[index][0]
  if (e.who === 'parents') return ''
  if (/발표|연습|물어|상담|질문|직접 묻|함께|친구|만나|공연/.test(what))
    return t.social ? '열정+2 집중-1' : '표현+1 피로+2'
  if (/고친|과정|확인|조건|정하|점검|순서|계획|일정|절차|정리|표시/.test(what))
    return t.order ? '집중+2 스트레스+1' : '자율+1 피로+1'
  if (/그리|자체|다른|함께 검색|해석|만들/.test(what)) return t.detail ? '집중+2' : '표현+1'
  if (/쉬|산책|위로|듣|안아/.test(what)) return t.sensitive ? '스트레스-3' : '피로-2'
  if (roll(s, 'reply-' + e.title) < 0.28) return t.sensitive ? '스트레스+2' : '피로-2'
  return t.reason ? (index ? '성실+1' : '자율+1') : index ? '신뢰+1' : '친구+1'
}
function chooseArticle(s, item, index) {
  const e = article(s, item),
    [pick, fx, next] = e.options[index],
    key = item.id
  if (key === 'loan' && !index && s.현금 < 80) return null
  let after = {
    base: baseReplies[key],
    day: dayReplies[key],
    arc: privateLines[key] || sequelReplies[key],
  }[item.source]?.[index]
  let bonus = responseEffect(s, e, index)
  if (item.source === 'tip') {
    s.flags.lastTip = key
    after = leads[key][index ? 6 : 5]
    bonus = index ? '부부+1' : '부부+3'
    if (
      !index &&
      [1, 2, 3, 5, 6, 8, 9, 11, 13].includes(key) &&
      !(s.flags.checked >= s.turn) &&
      roll(s, 'oldTip') < 0.27
    ) {
      after = '전화를 해 보니 지난달에 끝난 모집이었다. 배우자와 다음부터는 날짜부터 확인하기로 했다.'
      bonus = '예민+4'
      s.seen['tip' + key] = true
      applyEffects(s, bonus)
      note(s, e.title, after, e.place)
      return { body: after, effect: bonus }
    }
    s.seen['tip' + key] = true
  }
  if (item.source === 'day') {
    s.seen['life' + key] = true
    if (+everyday[key][1] === 26) s.flags.video = (s.flags.video || 0) + 1
  }
  if (item.source === 'base') {
    if (!key) {
      s.flags.memory = index ? '근무 뒤 같이 본 공연 영상' : '첫 합창 때 맨 앞줄에서 찍은 사진'
    }
    if (key === 2 && !index) {
      const used = Math.min(7, remainingCare(s))
      s.careUsed = (s.careUsed || 0) + used
      s.costs.학비 += 7 - used
    }
    if (key === 29) s.flags.experiment = index ? 'explain' : 'control'
    if (key === 39 && !index) {
      s.flags.skipExam = true
      s.queue.splice(1, 0, { kind: 'clash' })
    }
  }
  if (item.source === 'arc') {
    s.seen[key] = true
    if (key === 'loan') {
      if (index) s.flags.bump = s.turn + 3
      else {
        s.보증금 += 80
        s.현금 -= 80
      }
      after = index ? '네 달 동안 주거비가 3만 원씩 오른다.' : '통장의 80만 원이 보증금으로 옮겨 갔다.'
      bonus = ''
    }
    if (key === 'promotion') s.salary[0] += 22
    if (key === 'partnerJob') s.flags.partnerJob = s.turn + 1
    if (key === 'camera' || key === 'cut' || key === 'cinema') s.flags.video = (s.flags.video || 0) + 1
    if (key === 'dates') s.flags.dateUntil = s.turn + 12
    if (key === 'stay') s.flags.dateUntil = 91
    if (key === 'lateTrain') s.flags.dateUntil = s.turn + (index ? 1 : 2)
    if (key === 'librarySeat' || key === 'noteAgain') s.flags.dateUntil = s.turn + 11
    if (['part', 'stayFriends'].includes(key)) s.flags.dateUntil = -1
    if (key === 'myStory' && !index) s.flags.tablePromise = s.flags.comparisons || 0
    if (key === 'silence') {
      const held = (s.flags.comparisons || 0) === (s.flags.tablePromise || 0)
      bonus += held ? ' 신뢰+6 스트레스-5' : ' 신뢰-3 스트레스+3'
      after += held
        ? ' 오랜만에 아이가 자기 얘기를 먼저 꺼냈다.'
        : ' “다음엔 약속부터 지켜 줘.” 아직 시간이 필요해 보였다.'
      s.flags.keptDinner = held
    }
    if (key === 'radioDay' || key === 'patchAudio' || key === 'endCredit')
      s.flags.video = (s.flags.video || 0) + 1
    if (key === 'course2') s.portfolio += 1
    if (key === 'health') {
      // 초·중학교 때의 결시가 몇 년 뒤 고교 첫 학기 출석부로 넘어가지 않는다.
      if (year(s) >= 7 && year(s) < 10) s.flags.schoolMiss = (s.flags.schoolMiss || 0) + 1
      after = index
        ? '배우자는 병원에 필요한 서류를 물었고 나는 담임에게 연락했다. 약 봉투 옆에 제출 날짜를 적어 뒀다.'
        : '교과 선생님이 평가 계획에서 결시 조항을 짚어 주셨다. “회복하고 나면 발표 날짜부터 다시 잡자.”'
    }
    if (key === 'acne') {
      s.flags.clinicNext = !!index
      bonus = '스트레스+6'
      after = index
        ? '“사진은 그대로 찍을게. 다음 주에는 내가 시간 고를래.” 아이가 예약표를 자기 쪽으로 당겼다.'
        : '“이번 주에 같이 가 줘. 금방 안 나아도 괜찮아.” 금요일 옆에 그려 놓았던 먹구름을 조금 지웠다.'
    }
    if (key === 'smoke') {
      bonus = '스트레스+5'
      after = index
        ? '“내가 먼저 설명해도 돼?” 학교에 함께 가서 아이가 기억하는 일을 들었다. 생활지도와 별개로 집에서도 이야기하기로 했다.'
        : '“다 말할 때까지 잠깐만 기다려 줘.” 아이의 얘기를 끝까지 듣고 선생님께 전화를 걸었다. 학교의 생활지도 절차도 확인했다.'
    }
    if (privateLines[key]) {
      after = privateLines[key][index]
      bonus = s.temper.reason ? (index ? '자율+1' : '신뢰+1') : index ? '신뢰+1' : '스트레스-1'
    }
  }
  if (!after) throw Error('빠진 대사 ' + item.source + '/' + key)
  const effect = fx + ' ' + bonus
  applyEffects(s, effect)
  if (next) {
    const [delay, k] = next.split(':')
    if (+delay > 0) s.due.push({ turn: s.turn + +delay, kind: 'event', source: 'arc', id: k })
    else s.queue.splice(1, 0, { kind: k })
  }
  note(
    s,
    e.title,
    pick + ' · ' + after,
    e.place,
    item.source === 'arc' || (item.source === 'base' && [0, 15, 29, 40].includes(key)),
  )
  return { body: after, effect }
}
const privateLines = {
  smokeHelp: [
    '교문에서 기다리니 아이가 먼저 우산 안으로 들어왔다.',
    '그 자리에서 다음 상담 날짜를 직접 정했다.',
  ],
  smokeLater: [
    '“그럼 다음에도 전화해도 돼?” 연락처 맨 위에 두 사람 이름이 올라갔다.',
    '한 블록 더 걸었지만 마음은 가벼웠다.',
  ],
  peer: [
    '“한마디 하고 그냥 가도 되는구나.” 짧은 말이 한결 편하단다.',
    '믿을 수 있는 친구 한 명과 선생님 한 분의 이름을 종이에 적었다.',
  ],
  part: [
    '방문 앞에 빈 접시가 나와 있었다. 쪽지에는 짧게 고맙다고 적혀 있었다.',
    '한참 뒤 양말을 신은 채 현관으로 따라왔다.',
  ],
  social: [
    '아이와 합의한 사람에게만 상황을 공유했다.',
    '조용한 자리에서 원하지 않는 사진임을 분명히 알렸다.',
  ],
  social2: [
    '아이의 첫 문장을 서두르지 않고 기다렸다.',
    '상담이 끝날 무렵 아이가 들어와도 된다고 손짓했다.',
  ],
  mirror: [
    '“친구 엄마랑도 얘기 안 하기다.” 새끼손가락을 내민다.',
    '궁금한 걸 두 개 적고 나서 스스로 공책을 덮었다.',
  ],
  photo: ['나란히 찍은 두 사람 밑에 오늘 날짜를 적었다.', '좋아하는 책 사이에 사진을 끼워 놓았다.'],
  crush: [
    '“급식에서 내가 못 먹는 거, 걔는 기억하더라.”',
    '몇 분 뒤 “이거 진짜 비밀이야” 하며 더 가까이 온다.',
  ],
  letters: ['이번에는 몇 번 지워도 끝까지 기다려 줬다.', '전송 버튼을 누를지 말지 스스로 정했다.'],
  dateExam: ['늦게 답해도 괜찮다고 서로 말해 두었다.', '상대가 시험을 망칠까 자기도 걱정됐다고 했다.'],
  dates: [
    '영화 제목보다 집에 오는 길 이야기가 더 길었다.',
    '영화 대신 짧은 산책을 골랐다. 정류장까지 함께 걸었단다.',
  ],
  stay: ['둘의 시험표에는 같은 날에 작게 별이 그려져 있었다.', '늦지 않게 버스를 탔다는 문자가 왔다.'],
  dateFuture: [
    '마침내 둘이 먼저 이야기를 해 보겠단다.',
    '가방에 달린 뱃지를 만지작거리다 고개를 끄덕였다.',
  ],
  friendOnly: [
    '바로 괜찮아지지는 않았지만 내일 인사는 할 수 있겠단다.',
    '“솔직하게 말해 줘서 고맙다고 하려고.”',
  ],
  spat: ['배우자가 당번표를 다시 썼다. 다른 색도 조금씩 보인다.', '셔틀이 다니지 않는 금요일만 남았다.'],
  reconcile: [
    '아이는 그날부터 저녁 다시 먹자고 두 사람을 불렀다.',
    '한 사람은 물기를 닦고 한 사람은 접시를 포갰다.',
  ],
  work2: ['“내가 돈 얘기 물어봐도 되는 거지?”', '아이 입에서 과외보다 필요한 시간이 뭔지 처음 들었다.'],
  tutor: [
    '연필 소리가 났다. 아이가 세 개의 상자를 나란히 그렸다.',
    '선생님이 나가자 보란 듯이 공책을 내밀었다.',
  ],
  tutor2: ['“이제 그림 없이도 할 수 있어.”', '비슷한 문제를 하나 더 만들고 둘이 답을 확인했다.'],
}

;
'use strict'
const assets = [
  'kids',
  'quiet',
  'cheer',
  'phone',
  'focus',
  'family',
  'years',
  'town',
  'after',
  'dream',
  'season',
]
const locationNames = [
  '우리 집 거실',
  '아이 방',
  '학교 교실',
  '학원가',
  '피부과 대기실',
  '상담실',
  '강변 산책로',
  '돌아오는 길',
  '대학 교정',
  '출국장',
  '거실 공부방',
  '과학실',
  '겨울 정류장',
  '학교 운동장',
  '분식집',
  '동네 도서관',
  '아파트 놀이터',
  '기숙 학원',
  '산사',
  '성당',
  '교회',
  '부엌',
  '지하철',
  '강당',
  '진료실',
  '약국',
  '편집실',
  '고사장 교실',
  '학교 정문',
  '현강 강의실',
  '학부모 모임',
  '겨울 거실',
  '야간 편의점',
  '사무실',
  '강변 자전거길',
  '봄의 캠퍼스',
]
const board = document.querySelector('#stage'),
  pen = board.getContext('2d')
const gallery = {},
  bgName = (i) => ['town', 'after', 'dream', 'season'][Math.floor(i / 9)]
let tableau = null,
  frameId = 0,
  quietMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
function artLoad() {
  for (const name of assets) {
    const pic = new Image()
    gallery[name] = pic
    pic.onload = () => paint(frameId)
    pic.src = typeof packedArt === 'undefined' ? 'assets/' + name + '.webp' : packedArt[name]
  }
}
function albumImage(i = 0) {
  const src = gallery[bgName(i)].src
  // 빌드판에서도 대용량 주소를 반복 삽입하지 않도록 배경을 문서에서 공유한다.
  if (!document.body.style.getPropertyValue('--' + bgName(i)))
    document.body.style.setProperty('--' + bgName(i), 'url("' + src + '")')
  return `<span class="photo" role="img" aria-label="${locationNames[i]}" style="background-image:var(--${bgName(i)});background-position:${(i % 3) * 50}% ${Math.floor((i % 9) / 3) * 50}%"></span>`
}
function portrait(pic, idx, x, h, flipped = false) {
  const img = gallery[pic]
  if (!img?.naturalWidth) return
  const w = img.naturalWidth / 4,
    k = img.naturalHeight / 2
  const dx = (idx % 4) * w + 4,
    dy = Math.floor(idx / 4) * k + (pic === 'focus' && idx > 3 ? 16 : 5)
  pen.save()
  if (flipped) {
    pen.translate(x + h, 0)
    pen.scale(-1, 1)
  }
  pen.drawImage(
    img,
    dx,
    dy,
    w - 8,
    k - (pic === 'focus' && idx > 3 ? 16 : 9),
    flipped ? 0 : x,
    316 - h,
    h,
    h,
  )
  pen.restore()
}
function spriteRect(x, y, w, h, col) {
  pen.fillStyle = col
  pen.fillRect(Math.round(x), Math.round(y), w, h)
}
function glow(x, y, t, kind) {
  const col = kind === 'pink' ? '#ffc7dc' : kind === 'spark' ? '#fff2a1' : '#fff8e8'
  spriteRect(x, y, 3, 3, col)
  if (kind === 'spark' && t % 16 < 5) {
    spriteRect(x - 3, y + 1, 9, 1, col)
    spriteRect(x + 1, y - 3, 1, 9, col)
  } else if (kind === 'pink') {
    spriteRect(x + 2, y + 2, 4, 2, '#ffafbb')
    spriteRect(x - 1, y, 3, 2, '#ffe8db')
  }
}
function drawProps(t) {
  const { place: loc, mood } = tableau
  if ([6, 8, 12, 18, 35].includes(loc) || ([13, 16].includes(loc) && [3, 4].includes(tableau.month)))
    for (let n = 0; n < 18; n++) {
      const x = (n * 147 + Math.sin(t * 0.08 + n) * 11 + 560) % 560,
        y = ((n * 43 + t * (1 + (n % 3))) % 330) - 7
      glow(x, y, t + n, loc === 12 ? 'white' : loc === 8 || loc === 18 || loc === 35 ? 'spark' : 'pink')
    }
  if (loc === 7 || loc === 3)
    for (let i = 0; i < 33; i++) {
      const x = (i * 173 - t * 3 + 560 * 60) % 560,
        y = (i * 37 + t * 10) % 310
      spriteRect(x, y, 1, 5, '#a2c9ff70')
      spriteRect(x - 1, y + 4, 1, 5, '#a2c9ff70')
    }
  if (loc === 14 || loc === 10 || loc === 21) {
    for (const x of loc === 14 ? [260, 282, 399] : loc === 21 ? [253] : [196]) {
      for (let k = 0; k < 16; k++)
        spriteRect(
          x + Math.cos(t / 3 + k / 5) * 4,
          (loc === 14 ? 172 : loc === 21 ? 218 : 167) - k * 3 - (t % 5),
          3,
          3,
          'rgba(255,251,239,' + (0.48 - k * 0.027) + ')',
        )
    }
  }
  if ([18, 19, 20].includes(loc))
    for (let i = 0; i < 14; i++) glow((i * 83 + 7) % 560, 296 - ((i * 41 + t * 2) % 232), t + i, 'spark')
  if (mood === 'cheer' && loc !== 4)
    for (let n = 0; n < 6; n++) glow(65 + n * 82, 65 + ((t + 19 * n) % 52), t + n, 'spark')
}
function paint(t) {
  if (!tableau) return
  const { place, who, mood, age, girl, mom, late, upset } = tableau
  const bg = gallery[bgName(place)]
  pen.imageSmoothingEnabled = false
  if (bg?.naturalWidth) {
    const w = bg.naturalWidth / 3,
      h = bg.naturalHeight / 3
    pen.drawImage(
      bg,
      (place % 3) * w + 2,
      Math.floor((place % 9) / 3) * h + 2,
      w - 4,
      h - 4,
      0,
      0,
      560,
      315,
    )
  } else spriteRect(0, 0, 560, 315, '#6e5575')
  drawProps(t)
  const special = age >= 2 && ['shy', 'crossed'].includes(mood)
  const sheet = special ? 'phone' : gallery[mood] ? mood : mood === 'crossed' ? 'quiet' : 'kids'
  const child = special
      ? age - 2 + (girl ? 0 : 2) + (mood === 'crossed' ? 4 : 0)
      : age + (!girl ? 4 : 0),
    size = [196, 217, 235, 250][age],
    adult = mom ? 0 : 2
  const familySheet = upset ? 'years' : 'family'
  const pIndex = adult + (late ? 1 : 0),
    qIndex = 2 - adult + (late ? 1 : 0)
  if (who === 'none') return
  if (who === 'parents') {
    portrait(familySheet, pIndex, -3, 249)
    portrait(familySheet, qIndex, 314, 249, true)
    return
  }
  if (who === 'selfOnly') {
    portrait(familySheet, pIndex, 20, 250)
    return
  }
  if (who === 'all') {
    portrait('family', pIndex, 0, 222)
    portrait('family', qIndex, 335, 230, true)
    portrait(sheet, child, 188, size - 14)
    return
  }
  if (who === 'later' || who === 'grad') {
    portrait('years', (girl ? 4 : 6) + (who === 'later' ? 1 : 0), 15, 258)
    return
  }
  if (who === 'prayer') {
    portrait('years', pIndex, -4, 209)
    return
  }
  const peer = { partner: qIndex, self: pIndex, friend: girl ? 6 : 7, tutor: 4, teacher: 5 }[who]
  if (peer != null)
    portrait(
      peer > 3 ? 'family' : familySheet,
      peer,
      who === 'friend' ? 335 : 304,
      who === 'friend' ? 225 : 250,
      true,
    )
  if (who === 'partnerOnly') {
    portrait(familySheet, qIndex, 30, 246)
    return
  }
  portrait(sheet, child, peer == null ? 45 : 10, size)
}
function setScene(
  s,
  { place = 0, who = 'self', mood = 'kids', tag = '', upset = false, turn = s.turn } = {},
) {
  const age = stage({ turn }),
    f = s.family,
    m = month({ turn })
  if (![3, 4].includes(m)) {
    if (place === 0) place = [1, 2, 12].includes(m) ? 31 : 21
    if (place === 6) place = [6, 7, 8, 9, 5].includes(m) ? 34 : [10, 11].includes(m) ? 28 : 12
    if (place === 2 && [10, 11, 12, 1, 2].includes(m)) place = 27
    if (place === 2 && [5, 6, 7, 8, 9].includes(m) && tag === '모의평가') place = 27
  }
  if ((m === 1 || m === 2) && place === 13) place = 28
  tableau = {
    place,
    who,
    age,
    month: m,
    mood,
    girl: f.girl,
    mom: f.mom,
    late: year({ turn }) >= 5,
    upset: upset || (['quiet', 'worry'].includes(mood) && ['parents', 'self', 'partner'].includes(who)),
  }
  document.querySelector('#location').textContent = tag || locationNames[place]
  const [me, partner] = parents(s)
  const learner =
    (year({ turn }) >= 10 ? '재수생' : age === 3 ? '고등학생' : age === 2 ? '중학생' : '초등학생') +
    ' ' +
    s.name
  const people = {
    none: '',
    selfOnly: me,
    partnerOnly: partner,
    parents: me + ', ' + partner,
    prayer: me,
    child: learner,
    all: learner + ', ' + me + ', ' + partner,
    self: learner + ', ' + me,
    partner: learner + ', ' + partner,
    teacher: learner + ', 선생님',
    tutor: learner + ', 과외 선생님',
    friend: learner + ', 친구',
    grad: '졸업한 ' + s.name,
    later: '몇 해 뒤의 ' + s.name,
  }
  const description = people[who] ?? learner
  board.setAttribute('aria-label', locationNames[place] + (description ? ' · ' + description : ''))
  paint(frameId)
}
let synth,
  hasSound = false
function chime(notes = [523, 659], long = false) {
  if (!hasSound) return
  try {
    synth ??= new (window.AudioContext || window.webkitAudioContext)()
    if (synth.state === 'suspended') synth.resume()
    notes.forEach((note, i) => {
      const o = synth.createOscillator(),
        v = synth.createGain(),
        time = synth.currentTime + i * (long ? 0.16 : 0.07)
      o.type = 'triangle'
      o.frequency.value = note
      v.gain.setValueAtTime(0.0001, time)
      v.gain.exponentialRampToValueAtTime(0.065, time + 0.009)
      v.gain.exponentialRampToValueAtTime(0.0001, time + (long ? 0.5 : 0.18))
      o.connect(v)
      v.connect(synth.destination)
      o.start(time)
      o.stop(time + (long ? 0.55 : 0.22))
    })
  } catch {
    hasSound = false
  }
}
setInterval(() => {
  if (!document.hidden && !quietMotion && tableau) {
    frameId = (frameId + 1) % 5600
    paint(frameId)
  }
}, 115)

;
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

;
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

;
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

;
'use strict'
// 고2 3월의 책갈피와 두 졸업 기록. tests/smoke.py의 PAIRED=1, SPRING_EXPORT=spring.js로 갱신한다.
// 초3부터 실제로 진행한 고정 사례의 차이만 저장한다. 성향과 기초 능력은 같은 시작값으로 다시 생성한다.
const springStories = [{"years":[{"label":"초3","months":12,"trust":96,"other":69,"bond":72,"diligence":49,"stress":13,"tired":25,"drive":88},{"label":"초4","months":12,"trust":97,"other":70,"bond":71,"diligence":55,"stress":9,"tired":23,"drive":97},{"label":"초5","months":12,"trust":97,"other":72,"bond":77,"diligence":58,"stress":10,"tired":25,"drive":96},{"label":"초6","months":12,"trust":97,"other":73,"bond":80,"diligence":58,"stress":12,"tired":25,"drive":97},{"label":"중1","months":12,"trust":97,"other":73,"bond":77,"diligence":57,"stress":15,"tired":27,"drive":96},{"label":"중2","months":12,"trust":96,"other":73,"bond":72,"diligence":57,"stress":17,"tired":27,"drive":94},{"label":"중3","months":12,"trust":96,"other":73,"bond":68,"diligence":58,"stress":20,"tired":26,"drive":95},{"label":"고1","months":12,"trust":96,"other":76,"bond":68,"diligence":62,"stress":20,"tired":27,"drive":97},{"label":"고2","months":12,"trust":91,"other":79,"bond":68,"diligence":67,"stress":27,"tired":27,"drive":94},{"label":"고3","months":11,"trust":93,"other":78,"bond":68,"diligence":66,"stress":35,"tired":25,"drive":94}],"counts":{"pledges":34,"broken":9,"rides":0,"listen":40,"news":0,"agreed":0},"tie":"home","headline":"기록지 여백의 질문","title":"한국대 의예과 입학","place":24,"origin":{"seed":4,"name":"서윤","family":{"girl":1,"mom":0,"diff":1,"random":false},"rewind":""}},{"years":[{"label":"초3","months":12,"trust":96,"other":69,"bond":72,"diligence":49,"stress":13,"tired":25,"drive":88},{"label":"초4","months":12,"trust":97,"other":70,"bond":71,"diligence":55,"stress":9,"tired":23,"drive":97},{"label":"초5","months":12,"trust":97,"other":72,"bond":77,"diligence":58,"stress":10,"tired":25,"drive":96},{"label":"초6","months":12,"trust":97,"other":73,"bond":80,"diligence":58,"stress":12,"tired":25,"drive":97},{"label":"중1","months":12,"trust":97,"other":73,"bond":77,"diligence":57,"stress":15,"tired":27,"drive":96},{"label":"중2","months":12,"trust":96,"other":73,"bond":72,"diligence":57,"stress":17,"tired":27,"drive":94},{"label":"중3","months":12,"trust":96,"other":73,"bond":68,"diligence":58,"stress":20,"tired":26,"drive":95},{"label":"고1","months":12,"trust":96,"other":76,"bond":68,"diligence":62,"stress":20,"tired":27,"drive":97},{"label":"고2","months":12,"trust":60,"other":79,"bond":68,"diligence":66,"stress":56,"tired":23,"drive":76},{"label":"고3","months":11,"trust":32,"other":78,"bond":72,"diligence":67,"stress":67,"tired":17,"drive":55}],"counts":{"pledges":45,"broken":9,"rides":0,"listen":32,"news":31,"agreed":3},"tie":"repair","headline":"기록지 여백의 질문","title":"한국대 의예과 입학","place":24,"origin":{"seed":4,"name":"서윤","family":{"girl":1,"mom":0,"diff":1,"random":false},"rewind":"고2 3월"}}]
function springBookmark() {
  const initial = makeFamily({"girl":1,"mom":0,"diff":1,"random":false}, 4)
  return Object.assign(initial, {
    "interests": [24.520000000000017,6.480000000000004,28.88000000000001,13],
    "salary": [332,220],
    "현금": 6931,
    "체력": 90,
    "배우자": 100,
    "부부": 68.24316350469554,
    "스트레스": 22,
    "열정": 95,
    "신뢰": 95.11872299999999,
    "피로": 27,
    "집중": 87.70486265987013,
    "자율": 69.07383279090224,
    "친구": 57,
    "예민": 1,
    "성실": 64.66503332893028,
    "다른신뢰": 78.46016029747352,
    "turn": 96,
    "flags": {"memory":"첫 합창 때 맨 앞줄에서 찍은 사진","last_listen":93,"last_study":94,"lastFreeDay":85,"video":3,"clinicNext":false,"missed":52,"missedLesson":2,"preferences":[["솔샘고","하늘담고"],["솔샘고","하늘담고"]],"requestArea":0,"lab":false,"allocation":"2단계 지망","experiment":"control","labReport":{"mid":94,"oral":8,"practical":10},"schoolMiss":0,"dateUntil":103},
    "seen": {"tutor":true,"tutor2":true,"life3":true,"life8":true,"team":true,"team2":true,"life12":true,"career":true,"career2":true,"promotion":true,"life22":true,"camera":true,"wish":true,"cut":true,"wish2":true,"life27":true,"cinema":true,"life31":true,"path":true,"life33":true,"shadow":true,"acne":true,"mirror":true,"photo":true,"social":true,"social2":true,"friendOnly":true,"peer":true,"life36":true,"club":true,"club2":true,"switch":true,"switch2":true,"life65":true,"sharedRadio":true,"noteAgain":true,"prep":true},
    "album": [
      {"turn":0,"title":"첫 공연과 대체 근무","body":"맨 앞에서 사진 찍기 · 카메라를 흔들어 주자 맨 뒤 작은 손이 올라왔다.","place":23,"stamp":"초3 3월"},
      {"turn":0,"title":"답은 맞았는데","body":"문 밖에서 기다린다 · 연필 소리가 났다. 아이가 세 개의 상자를 나란히 그렸다.","place":10,"stamp":"초3 3월"},
      {"turn":1,"title":"공책에 그려진 세 상자","body":"설명을 끝까지 듣는다 · “이제 그림 없이도 할 수 있어.”","place":10,"stamp":"초3 4월"},
      {"turn":1,"title":"화요일 2시 10분","body":"내가 앉자 읽던 책을 거꾸로 돌려 읽어 줬다. 내가 그네를 밀면 아이가 발로 하늘을 찼다.","place":16,"stamp":"초3 4월"},
      {"turn":5,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초3 8월"},
      {"turn":6,"title":"화요일 2시 10분","body":"내가 앉자 읽던 책을 거꾸로 돌려 읽어 줬다. 내가 그네를 밀면 아이가 발로 하늘을 찼다.","place":16,"stamp":"초3 9월"},
      {"turn":10,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초3 1월"},
      {"turn":11,"title":"첫 합창 때 맨 앞줄에서 찍은 사진","body":"봄에 할 일 · 가족 나들이 한 번","place":23,"stamp":"초3 2월"},
      {"turn":11,"title":"방문 과외 · 영어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"초3 2월"},
      {"turn":14,"title":"골대 앞에서","body":"훈련 파트너로 남는다 · 훈련이 끝나고도 같이 공을 주웠다. “다음 선발엔 또 나가 볼래.”","place":13,"stamp":"초4 5월"},
      {"turn":15,"title":"첫 합창 때 맨 앞줄에서 찍은 사진 · 미안한 저녁","body":"덜 바쁜 날을 찾다가 꽃이 졌다.","place":21,"stamp":"초4 6월"},
      {"turn":17,"title":"처음 달린 기록","body":"개인 기록을 꾸준히 남긴다 · 숫자를 적는 칸 옆에 바람이 얼마나 불었는지도 적었다.","place":13,"stamp":"초4 8월"},
      {"turn":17,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초4 8월"},
      {"turn":21,"title":"새 업무 지원서","body":"두 달의 당번을 교환한다 · 한 사람이 회사에 갈 때마다 다른 한 사람은 아이와 공원에 가기로 했다.","place":33,"stamp":"초4 12월"},
      {"turn":22,"title":"회사에서 나온 시각","body":"시간을 쪼개 연수를 마친다 · 출석 확인이 끝난 화면을 닫고 뛰었다. 차 문을 여니 아이가 물을 내밀었다.","place":7,"stamp":"초4 1월"},
      {"turn":22,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초4 1월"},
      {"turn":23,"title":"바뀐 급여명세서","body":"번갈아 쉬는 저녁을 비운다 · 금요일 저녁 하나씩에 자기 이름을 적었다. 일정표에 처음으로 ‘아무 일 없음’이 생겼다.","place":21,"stamp":"초4 2월"},
      {"turn":23,"title":"손잡이 닳은 줄넘기","body":"봄에 할 일 · 운동·산책 두 달","place":13,"stamp":"초4 2월"},
      {"turn":27,"title":"손잡이 닳은 줄넘기 · 미안한 저녁","body":"한쪽 손잡이가 다시 서랍 구석으로 밀렸다.","place":21,"stamp":"초5 6월"},
      {"turn":27,"title":"꺼내 본 첫 합창 때 맨 앞줄에서 찍은 사진","body":"종이 사진 밑에 카메라를 그렸다. “다음번에는 내가 찍어 주면 어때?” “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":23,"stamp":"초5 6월"},
      {"turn":27,"title":"무대 뒤가 좋아","body":"허락받은 장면만 편집한다 · 친구 한 명이 빼 달라는 장면에서 화면을 잘랐다. 짧아진 영상을 같이 돌려 봤다.","place":23,"stamp":"초5 6월"},
      {"turn":28,"title":"제 얘기도 들어 보세요","body":"이번 달은 스스로 고르게 한다 · 아이가 고른 첫 일정은 저녁 여덟 시에 집에 오는 것이었다.","place":1,"stamp":"초5 7월"},
      {"turn":29,"title":"첫 편집본 38초","body":"주말에 편집 시간을 정한다 · 토요일 두 시간째, 마지막 자막이 화면에 걸렸다. 종료 시간을 지키고 다음 파일 이름만 적었다.","place":26,"stamp":"초5 8월"},
      {"turn":29,"title":"비어 있던 저녁","body":"바로 운동화를 신는다 · 아이는 앞서 가다 몇 번이나 걸음을 멈추고 나를 기다렸다.","place":6,"stamp":"초5 8월"},
      {"turn":29,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초5 8월"},
      {"turn":32,"title":"상영 후 작은 박수","body":"두 번째 편의 주제를 궁리한다 · 다음 제목 아래 연필로 한 줄. ‘청소 끝난 교실이 되게 조용해지는 순간.’","place":23,"stamp":"초5 11월"},
      {"turn":34,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초5 1월"},
      {"turn":35,"title":"38초의 첫 영상","body":"봄에 할 일 · 그림·영상 두 달","place":26,"stamp":"초5 2월"},
      {"turn":39,"title":"38초의 첫 영상 · 미안한 저녁","body":"영상 프로젝트의 수정 날짜가 두 달 전이다.","place":21,"stamp":"초6 6월"},
      {"turn":41,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초6 8월"},
      {"turn":45,"title":"졸업 문집 한 줄","body":"그대로 두기 · 문집을 받아 온 날 그 단어 밑에 작은 괄호가 생겼다. “여긴 나중에 쓸 자리야.”","place":1,"stamp":"초6 12월"},
      {"turn":46,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"초6 1월"},
      {"turn":47,"title":"아파트 열쇠고리","body":"봄에 할 일 · 친구와 약속 두 달","place":16,"stamp":"초6 2월"},
      {"turn":47,"title":"방문 과외 · 국어 +1.9","body":"새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.","place":10,"stamp":"초6 2월"},
      {"turn":48,"title":"꺼내 본 손잡이 닳은 줄넘기","body":"새 교복을 입고 나서 줄을 늘려 봤다. 예전에는 매듭을 세 번 묶어야 맞았다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":13,"stamp":"중1 3월"},
      {"turn":49,"title":"진로검사 두 장","body":"돌봄과 생명에 관한 직업 · 영양제를 물어보려던 아이가 야간 근무 뒤에는 언제 자는지 물었다.","place":5,"stamp":"중1 4월"},
      {"turn":51,"title":"아파트 열쇠고리 · 미안한 저녁","body":"메시지 창에 다음에 보자는 말만 남았다.","place":21,"stamp":"중1 6월"},
      {"turn":52,"title":"방문 뒤의 질문","body":"하루 일과를 써 본다 · 점심 칸을 채우지 못했다. “바쁜 날엔 밥을 언제 먹는지 못 물어봤네.”","place":11,"stamp":"중1 7월"},
      {"turn":52,"title":"사진 찍는 날은 금요일","body":"이번 주 진료 시간 맞추기 · “이번 주에 같이 가 줘. 금방 안 나아도 괜찮아.” 금요일 옆에 그려 놓았던 먹구름을 조금 지웠다.","place":1,"stamp":"중1 7월"},
      {"turn":52,"title":"진료를 마치고","body":"진료가 끝난 뒤 함께 천천히 걸어왔다. 한 번으로 다 끝나진 않는다고 했다. 이번 달 수업은 한 회 쉬고 보강을 잡지 않았다.","place":4,"stamp":"중1 7월"},
      {"turn":53,"title":"거울 앞에서 멈춘 손","body":"남들 앞에서는 묻지 않겠다고 약속 · “친구 엄마랑도 얘기 안 하기다.” 새끼손가락을 내민다.","place":4,"stamp":"중1 8월"},
      {"turn":53,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중1 8월"},
      {"turn":55,"title":"작은 네 컷 사진","body":"사진 뒷면에 날짜만 쓴다 · 나란히 찍은 두 사람 밑에 오늘 날짜를 적었다.","place":16,"stamp":"중1 10월"},
      {"turn":57,"title":"꺼내 본 38초의 첫 영상","body":"사진을 올리기 전 물어봐 주기로 한 약속을 이번엔 자기가 친구에게 먼저 얘기했다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":26,"stamp":"중1 12월"},
      {"turn":57,"title":"단체방에 퍼진 사진","body":"아이와 사실을 정리하고 학교에 도움 요청 · 아이와 합의한 사람에게만 상황을 공유했다.","place":1,"stamp":"중1 12월"},
      {"turn":58,"title":"누구까지 알아도 될까","body":"함께 가되 아이 먼저 말하기 · 아이의 첫 문장을 서두르지 않고 기다렸다.","place":5,"stamp":"중1 1월"},
      {"turn":58,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중1 1월"},
      {"turn":59,"title":"점심방송 대본","body":"봄에 할 일 · 글쓰기·독서 두 달","place":23,"stamp":"중1 2월"},
      {"turn":61,"title":"좋은 친구로 남기로","body":"속상한 마음을 먼저 들어 준다 · 바로 괜찮아지지는 않았지만 내일 인사는 할 수 있겠단다.","place":13,"stamp":"중2 4월"},
      {"turn":62,"title":"소설 한 편, 나만의 해석","body":"선생님이 ‘구체적인 장면’ 옆에 연필로 동그라미를 쳤다. 다음엔 내 말로 한 문장을 더 해 보겠단다.","place":2,"stamp":"중2 5월"},
      {"turn":63,"title":"점심방송 대본 · 미안한 저녁","body":"책을 펴니 지난번에 접은 쪽이 그대로다.","place":21,"stamp":"중2 6월"},
      {"turn":65,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중2 8월"},
      {"turn":66,"title":"지난주 금연 교육 뒤","body":"싫다고 말하고 자리를 떠나는 연습 · “한마디 하고 그냥 가도 되는구나.” 짧은 말이 한결 편하단다.","place":5,"stamp":"중2 9월"},
      {"turn":70,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중2 1월"},
      {"turn":71,"title":"둘이 먹던 떡볶이","body":"봄에 할 일 · 부모 행동으로 두 달간 말 끊지 않기","place":14,"stamp":"중2 2월"},
      {"turn":73,"title":"면접에서 떨어졌어","body":"다른 동아리도 열어 보자 · 마감하지 않은 곳에 작은 별을 찍었다. 목소리가 조금씩 밝아졌다.","place":23,"stamp":"중3 4월"},
      {"turn":75,"title":"둘이 먹던 떡볶이 · 미안한 저녁","body":"말을 꺼내려던 아이가 그냥 자기 방으로 갔다.","place":21,"stamp":"중3 6월"},
      {"turn":75,"title":"복도 게시판 새 모집","body":"그동안 한 일을 얘기한다 · 새 지원서 첫 줄은 더 이상 자기소개가 아니었다. 지난번 문을 닫고 나온 뒤에 한 일부터 썼다.","place":15,"stamp":"중3 6월"},
      {"turn":77,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중3 8월"},
      {"turn":79,"title":"꺼내 본 아파트 열쇠고리","body":"단톡방에 처음 보는 교복이 많아졌다. 사진 뒷배경의 놀이터는 다 똑같았다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":16,"stamp":"중3 10월"},
      {"turn":79,"title":"하루 체험한 상위반","body":"반을 내리고 첫 단원부터 다시 · 막혔던 첫 단원을 푸는 데 생각보다 오래 걸렸다. 그래도 답지 사진은 찍지 않았다.","place":29,"stamp":"중3 10월"},
      {"turn":80,"title":"사진 속 한 줄","body":"어디서 막혔는지 기록 · ‘왜?’ 하나를 적은 종이가 다음 수업의 첫 질문이 됐다.","place":10,"stamp":"중3 11월"},
      {"turn":81,"title":"고교 지망표 제출","body":"솔샘고 → 하늘담고 / 솔샘고 → 하늘담고 · 2월에 결과를 확인한다.","place":5,"stamp":"중3 12월"},
      {"turn":82,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중3 1월"},
      {"turn":83,"title":"솔샘고 배정","body":"2단계 지망 · 편도 12분. 독서회 안내가 왔다.","place":13,"stamp":"중3 2월"},
      {"turn":83,"title":"첫 통학 교통카드","body":"봄에 할 일 · 부모 행동으로 배우자와 두 번 교대","place":22,"stamp":"중3 2월"},
      {"turn":83,"title":"방문 과외 · 국어 +1.4","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중3 2월"},
      {"turn":87,"title":"첫 통학 교통카드 · 미안한 저녁","body":"당번표는 여전히 한 사람의 색으로 가득하다.","place":21,"stamp":"고1 6월"},
      {"turn":87,"title":"단열재 실험","body":"변인을 적고 다시 측정 · 뚜껑을 연 시각과 새 측정값을 각각 적었다. 처음 나온 값도 지우지 않았다.","place":11,"stamp":"고1 6월"},
      {"turn":87,"title":"단열재 실험 기록","body":"실험 수행 10/10점. 실험 1점은 학기 성적 2점이다. 다음에 비슷한 질문을 받으면 어떤 조건을 바꿨는지 설명할 수 있다.","place":11,"stamp":"고1 6월"},
      {"turn":89,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"고1 8월"},
      {"turn":90,"title":"세포와 물질대사 · 공동교육과정","body":"효소의 작용은 온도에 따라 어떻게 달라질까?","place":2,"stamp":"고1 9월"},
      {"turn":91,"title":"방송실의 같은 신청곡","body":"신청곡이 뭐였는지 물어본다 · 이어폰 한쪽을 받았다. 후렴이 끝나기 전부터 입꼬리가 올라가기 시작했다.","place":26,"stamp":"고1 10월"},
      {"turn":92,"title":"답장을 기다리는 밤","body":"대화는 둘만 보라며 축하한다 · 가장 먼저 떠오른 말이 뭔지 물어봤더니 비밀이라며 방문을 닫았다. 안에서 웃음소리가 났다.","place":1,"stamp":"고1 11월"},
      {"turn":93,"title":"모의고사 다음 날","body":"시험 직후 한 일부터 복기한다 · 점수 옆에 ‘끝나고 친구들과 바로 답을 맞춰 봄’이라고 적었다. 다음번엔 휴대폰을 넣어 두겠단다.","place":1,"stamp":"고1 12월"},
      {"turn":94,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"고1 1월"},
      {"turn":95,"title":"실험 노트의 물 자국","body":"봄에 할 일 · 작은 실험 두 달","place":11,"stamp":"고1 2월"},
      {"turn":96,"title":"꺼내 본 점심방송 대본","body":"학교 축제 때 틀었던 방송을 꺼냈다. 한참 고민하다 지운 첫 줄을 정확히 기억하고 있었다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":23,"stamp":"고2 3월"},
    ],
    "log": [
      {"turn":96,"title":"수강 정정 마지막 날","body":"희망 학과 권장과목 확인 · 학과마다 적어 둔 말이 다르다. ‘필수’와 ‘권장’을 다른 색으로 칠했다.","place":2,"stamp":"고2 3월"},
      {"turn":96,"title":"꺼내 본 점심방송 대본","body":"학교 축제 때 틀었던 방송을 꺼냈다. 한참 고민하다 지운 첫 줄을 정확히 기억하고 있었다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":23,"stamp":"고2 3월"},
      {"turn":95,"title":"방문 과외 · 영어 +1.4","body":"새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.","place":10,"stamp":"고1 2월"},
      {"turn":95,"title":"실험 노트의 물 자국","body":"봄에 할 일 · 작은 실험 두 달","place":11,"stamp":"고1 2월"},
      {"turn":94,"title":"방문 과외 · 수학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"고1 1월"},
      {"turn":94,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"고1 1월"},
      {"turn":94,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"고1 1월"},
      {"turn":93,"title":"방문 과외 · 국어 +1.8","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"고1 12월"},
      {"turn":93,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"고1 12월"},
      {"turn":93,"title":"학기 기록표","body":"91점 · 누적 64학점. 다음 학기에 다시 볼 과목을 골랐다.","place":2,"stamp":"고1 12월"},
      {"turn":93,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"고1 12월"},
      {"turn":93,"title":"모의고사 다음 날","body":"시험 직후 한 일부터 복기한다 · 점수 옆에 ‘끝나고 친구들과 바로 답을 맞춰 봄’이라고 적었다. 다음번엔 휴대폰을 넣어 두겠단다.","place":1,"stamp":"고1 12월"},
      {"turn":93,"title":"다시 잡힌 수행평가","body":"보강 날짜 바꾸기 · 가능한 시간을 두 개 보냈다. “다음번엔 공지가 뜨면 내가 바로 적을게.”","place":2,"stamp":"고1 12월"},
      {"turn":92,"title":"방문 과외 · 영어 +1.4","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"고1 11월"},
      {"turn":92,"title":"답장을 기다리는 밤","body":"대화는 둘만 보라며 축하한다 · 가장 먼저 떠오른 말이 뭔지 물어봤더니 비밀이라며 방문을 닫았다. 안에서 웃음소리가 났다.","place":1,"stamp":"고1 11월"},
      {"turn":91,"title":"방문 과외 · 수학 +1.3","body":"대답하기까지 한참 걸렸다. 막상 시작하니 왜 그렇게 생각했는지 끝까지 설명했다.","place":10,"stamp":"고1 10월"},
      {"turn":91,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"고1 10월"},
      {"turn":91,"title":"방송실의 같은 신청곡","body":"신청곡이 뭐였는지 물어본다 · 이어폰 한쪽을 받았다. 후렴이 끝나기 전부터 입꼬리가 올라가기 시작했다.","place":26,"stamp":"고1 10월"},
      {"turn":90,"title":"방문 과외 · 수학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"고1 9월"},
      {"turn":90,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"고1 9월"},
      {"turn":90,"title":"세포와 물질대사 · 공동교육과정","body":"효소의 작용은 온도에 따라 어떻게 달라질까?","place":2,"stamp":"고1 9월"},
      {"turn":90,"title":"사라진 선택과목","body":"공동교육과정 알아보기 · 거점학교에서 오는 막차부터 확인했다. 배울 과목 옆에 이제 정류장 이름이 있다.","place":2,"stamp":"고1 9월"},
      {"turn":89,"title":"방문 과외 · 국어 +1.4","body":"새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.","place":10,"stamp":"고1 8월"},
      {"turn":89,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"고1 8월"},
      {"turn":88,"title":"방문 과외 · 사회 +1.6","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"고1 7월"},
      {"turn":88,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"고1 7월"},
      {"turn":88,"title":"학기 기록표","body":"87.7점 · 누적 32학점. 다음 학기에 다시 볼 과목을 골랐다.","place":2,"stamp":"고1 7월"},
      {"turn":88,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"고1 7월"},
      {"turn":87,"title":"방문 과외 · 영어 +1.8","body":"정해진 분량을 끝내자마자 자리에서 일어났다. 아까 궁금해하던 건 잊어버렸단다.","place":10,"stamp":"고1 6월"},
      {"turn":87,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"고1 6월"},
      {"turn":87,"title":"단열재 실험 기록","body":"실험 수행 10/10점. 실험 1점은 학기 성적 2점이다. 다음에 비슷한 질문을 받으면 어떤 조건을 바꿨는지 설명할 수 있다.","place":11,"stamp":"고1 6월"},
      {"turn":87,"title":"단열재 실험","body":"변인을 적고 다시 측정 · 뚜껑을 연 시각과 새 측정값을 각각 적었다. 처음 나온 값도 지우지 않았다.","place":11,"stamp":"고1 6월"},
      {"turn":87,"title":"첫 통학 교통카드 · 미안한 저녁","body":"당번표는 여전히 한 사람의 색으로 가득하다.","place":21,"stamp":"고1 6월"},
      {"turn":86,"title":"방문 과외 · 수학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"고1 5월"},
      {"turn":85,"title":"방문 과외 · 사회 +1.6","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"고1 4월"},
      {"turn":85,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"고1 4월"},
      {"turn":85,"title":"친구의 수상 소식","body":"그냥 안아 준다 · “걔가 미운 건 진짜 아닌데.” 어깨에 힘이 빠지는 게 느껴졌다.","place":23,"stamp":"고1 4월"},
      {"turn":84,"title":"방문 과외 · 국어 +2","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"고1 3월"},
      {"turn":84,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"고1 3월"},
      {"turn":84,"title":"진로 체험","body":"아이는 낯선 직업을 공책에 적었다. 원래 갖고 있던 꿈도 그 옆에 남겨 뒀다.","place":25,"stamp":"고1 3월"},
      {"turn":84,"title":"첫 학력평가","body":"취약 단원 진단 · 성적표를 접어 두고 틀린 번호에 단원 이름을 달았다. 같은 단어가 세 번 나왔다.","place":2,"stamp":"고1 3월"},
      {"turn":83,"title":"방문 과외 · 국어 +1.4","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중3 2월"},
      {"turn":83,"title":"첫 통학 교통카드","body":"봄에 할 일 · 부모 행동으로 배우자와 두 번 교대","place":22,"stamp":"중3 2월"},
      {"turn":83,"title":"솔샘고 배정","body":"2단계 지망 · 편도 12분. 독서회 안내가 왔다.","place":13,"stamp":"중3 2월"},
      {"turn":82,"title":"방문 과외 · 사회 +1.6","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중3 1월"},
      {"turn":82,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중3 1월"},
      {"turn":82,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중3 1월"},
      {"turn":81,"title":"방문 과외 · 영어 +1.4","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중3 12월"},
      {"turn":81,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중3 12월"},
      {"turn":81,"title":"고교 지망표 제출","body":"솔샘고 → 하늘담고 / 솔샘고 → 하늘담고 · 2월에 결과를 확인한다.","place":5,"stamp":"중3 12월"},
      {"turn":81,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중3 12월"},
      {"turn":81,"title":"지망 마감 전날","body":"학교별 요강 확인 · 쪽지 세 장에 지원, 추첨, 등록이라고 적고 날짜 순으로 다시 놓았다.","place":21,"stamp":"중3 12월"},
      {"turn":80,"title":"방문 과외 · 과학 +1.8","body":"정해진 분량을 끝내자마자 자리에서 일어났다. 아까 궁금해하던 건 잊어버렸단다.","place":10,"stamp":"중3 11월"},
      {"turn":80,"title":"사진 속 한 줄","body":"어디서 막혔는지 기록 · ‘왜?’ 하나를 적은 종이가 다음 수업의 첫 질문이 됐다.","place":10,"stamp":"중3 11월"},
      {"turn":79,"title":"방문 과외 · 국어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중3 10월"},
      {"turn":79,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중3 10월"},
      {"turn":79,"title":"하루 체험한 상위반","body":"반을 내리고 첫 단원부터 다시 · 막혔던 첫 단원을 푸는 데 생각보다 오래 걸렸다. 그래도 답지 사진은 찍지 않았다.","place":29,"stamp":"중3 10월"},
      {"turn":79,"title":"꺼내 본 아파트 열쇠고리","body":"단톡방에 처음 보는 교복이 많아졌다. 사진 뒷배경의 놀이터는 다 똑같았다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":16,"stamp":"중3 10월"},
      {"turn":78,"title":"방문 과외 · 사회 +2.1","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중3 9월"},
      {"turn":78,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중3 9월"},
      {"turn":78,"title":"담임 상담 15분","body":"아이 질문부터 · “비 오면 버스 한 대 보내야 돼요?” 선생님이 재학생들 얘기를 들려주는 동안 나는 질문지를 접었다.","place":5,"stamp":"중3 9월"},
      {"turn":77,"title":"방문 과외 · 영어 +1.4","body":"진도표를 접고 좋아하는 사회 문제부터 풀었다.","place":10,"stamp":"중3 8월"},
      {"turn":77,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중3 8월"},
      {"turn":76,"title":"방문 과외 · 과학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중3 7월"},
      {"turn":76,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중3 7월"},
      {"turn":76,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중3 7월"},
      {"turn":75,"title":"방문 과외 · 수학 +2.2","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"중3 6월"},
      {"turn":75,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중3 6월"},
      {"turn":75,"title":"친구 따라 지원할까","body":"각자 희망표 작성 · 희망표를 뒤집어 놓고 하나, 둘, 셋. 결과를 본 두 사람이 주말 약속부터 잡았다.","place":14,"stamp":"중3 6월"},
      {"turn":75,"title":"복도 게시판 새 모집","body":"그동안 한 일을 얘기한다 · 새 지원서 첫 줄은 더 이상 자기소개가 아니었다. 지난번 문을 닫고 나온 뒤에 한 일부터 썼다.","place":15,"stamp":"중3 6월"},
      {"turn":75,"title":"둘이 먹던 떡볶이 · 미안한 저녁","body":"말을 꺼내려던 아이가 그냥 자기 방으로 갔다.","place":21,"stamp":"중3 6월"},
      {"turn":74,"title":"방문 과외 · 수학 +1.4","body":"진도표를 접고 좋아하는 사회 문제부터 풀었다.","place":10,"stamp":"중3 5월"},
      {"turn":73,"title":"방문 과외 · 영어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중3 4월"},
      {"turn":73,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중3 4월"},
      {"turn":73,"title":"면접에서 떨어졌어","body":"다른 동아리도 열어 보자 · 마감하지 않은 곳에 작은 별을 찍었다. 목소리가 조금씩 밝아졌다.","place":23,"stamp":"중3 4월"},
      {"turn":72,"title":"방문 과외 · 과학 +1.8","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"중3 3월"},
      {"turn":72,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중3 3월"},
      {"turn":72,"title":"학교 설명회 두 곳","body":"평일 통학 체험 · 내려야 할 정류장을 지나칠 뻔했다. 아이가 돌아오는 길 환승 시간까지 휴대폰에 적었다.","place":13,"stamp":"중3 3월"},
      {"turn":71,"title":"방문 과외 · 사회 +2.1","body":"새 과목에 흥미가 붙었다. 시간 가는 줄 몰랐다.","place":10,"stamp":"중2 2월"},
      {"turn":71,"title":"둘이 먹던 떡볶이","body":"봄에 할 일 · 부모 행동으로 두 달간 말 끊지 않기","place":14,"stamp":"중2 2월"},
      {"turn":70,"title":"방문 과외 · 수학 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중2 1월"},
      {"turn":70,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중2 1월"},
      {"turn":70,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중2 1월"},
      {"turn":69,"title":"방문 과외 · 국어 +1.9","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중2 12월"},
      {"turn":69,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중2 12월"},
      {"turn":69,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중2 12월"},
      {"turn":69,"title":"기말 뒤 채점 확인","body":"기준 읽고 직접 묻기 · 확인 시간에 기준표와 풀이를 맞춰 보았다. 결과와 별개로 다음 시험엔 어디까지 써야 할지 알겠단다.","place":2,"stamp":"중2 12월"},
      {"turn":68,"title":"방문 과외 · 과학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중2 11월"},
      {"turn":68,"title":"개인 사물함의 실내화","body":"아이와 사실을 정리해 담임에게 알린다 · 언제 어디서 있었는지 적었다. 다음에 바로 도움을 청할 선생님도 정했다.","place":2,"stamp":"중2 11월"},
      {"turn":67,"title":"방문 과외 · 사회 +2.7","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"중2 10월"},
      {"turn":67,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중2 10월"},
      {"turn":66,"title":"방문 과외 · 수학 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중2 9월"},
      {"turn":66,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중2 9월"},
      {"turn":66,"title":"지난주 금연 교육 뒤","body":"싫다고 말하고 자리를 떠나는 연습 · “한마디 하고 그냥 가도 되는구나.” 짧은 말이 한결 편하단다.","place":5,"stamp":"중2 9월"},
      {"turn":66,"title":"영어 말하기 마지막 질문","body":"식탁에서 즉흥 대화 · “제육볶음을 영어로 뭐라 하지?” 고기 이름 대신 어제 먹은 맛을 설명해 보기로 했다.","place":2,"stamp":"중2 9월"},
      {"turn":65,"title":"방문 과외 · 영어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중2 8월"},
      {"turn":65,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중2 8월"},
      {"turn":64,"title":"방문 과외 · 과학 +1.4","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중2 7월"},
      {"turn":64,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중2 7월"},
      {"turn":64,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중2 7월"},
      {"turn":63,"title":"방문 과외 · 수학 +1.9","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중2 6월"},
      {"turn":63,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중2 6월"},
      {"turn":63,"title":"모둠 채팅방 47개","body":"요약 발표 리허설 · 발표를 재 보니 40초가 길었다. 제일 아끼던 표 하나를 빼는 일이 제일 어려웠단다.","place":2,"stamp":"중2 6월"},
      {"turn":63,"title":"점심방송 대본 · 미안한 저녁","body":"책을 펴니 지난번에 접은 쪽이 그대로다.","place":21,"stamp":"중2 6월"},
      {"turn":62,"title":"방문 과외 · 사회 +2.7","body":"마지막 한 장을 남기고 책상 정리에 손이 갔다. 한꺼번에 너무 많이 펼쳤단다.","place":10,"stamp":"중2 5월"},
      {"turn":62,"title":"소설 한 편, 나만의 해석","body":"선생님이 ‘구체적인 장면’ 옆에 연필로 동그라미를 쳤다. 다음엔 내 말로 한 문장을 더 해 보겠단다.","place":2,"stamp":"중2 5월"},
      {"turn":61,"title":"방문 과외 · 영어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중2 4월"},
      {"turn":61,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중2 4월"},
      {"turn":61,"title":"좋은 친구로 남기로","body":"속상한 마음을 먼저 들어 준다 · 바로 괜찮아지지는 않았지만 내일 인사는 할 수 있겠단다.","place":13,"stamp":"중2 4월"},
      {"turn":60,"title":"방문 과외 · 과학 +1.9","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중2 3월"},
      {"turn":60,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중2 3월"},
      {"turn":60,"title":"첫 시험 시간표","body":"수업 필기부터 정리 · 꼬깃한 학습지 구석에 수업 중 선생님이 두 번 말씀하신 문장이 있었다.","place":3,"stamp":"중2 3월"},
      {"turn":59,"title":"방문 과외 · 영어 +1.4","body":"진도표를 접고 좋아하는 사회 문제부터 풀었다.","place":10,"stamp":"중1 2월"},
      {"turn":59,"title":"점심방송 대본","body":"봄에 할 일 · 글쓰기·독서 두 달","place":23,"stamp":"중1 2월"},
      {"turn":58,"title":"방문 과외 · 사회 +2.1","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중1 1월"},
      {"turn":58,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중1 1월"},
      {"turn":58,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중1 1월"},
      {"turn":58,"title":"누구까지 알아도 될까","body":"함께 가되 아이 먼저 말하기 · 아이의 첫 문장을 서두르지 않고 기다렸다.","place":5,"stamp":"중1 1월"},
      {"turn":57,"title":"방문 과외 · 국어 +2.4","body":"정해진 분량을 끝내자마자 자리에서 일어났다. 아까 궁금해하던 건 잊어버렸단다.","place":10,"stamp":"중1 12월"},
      {"turn":57,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중1 12월"},
      {"turn":57,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중1 12월"},
      {"turn":57,"title":"단체방에 퍼진 사진","body":"아이와 사실을 정리하고 학교에 도움 요청 · 아이와 합의한 사람에게만 상황을 공유했다.","place":1,"stamp":"중1 12월"},
      {"turn":57,"title":"중등 인강 완강률","body":"다음 문제부터 먼저 풀기 · 첫 문제에서 막히자 필요한 강의 4분만 다시 찾아 들었다. 재생 바가 중간에서 멈춰 있다.","place":1,"stamp":"중1 12월"},
      {"turn":57,"title":"꺼내 본 38초의 첫 영상","body":"사진을 올리기 전 물어봐 주기로 한 약속을 이번엔 자기가 친구에게 먼저 얘기했다. “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”","place":26,"stamp":"중1 12월"},
      {"turn":56,"title":"방문 과외 · 과학 +1.9","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중1 11월"},
      {"turn":55,"title":"방문 과외 · 영어 +1.9","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중1 10월"},
      {"turn":55,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중1 10월"},
      {"turn":55,"title":"작은 네 컷 사진","body":"사진 뒷면에 날짜만 쓴다 · 나란히 찍은 두 사람 밑에 오늘 날짜를 적었다.","place":16,"stamp":"중1 10월"},
      {"turn":54,"title":"방문 과외 · 사회 +2.1","body":"“이건 좀 더 해 봐도 돼?” 처음 보는 문제에서 좀처럼 손을 못 뗐다.","place":10,"stamp":"중1 9월"},
      {"turn":54,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중1 9월"},
      {"turn":54,"title":"수학 노트 검사","body":"내가 학생 역할 하기 · 일부러 틀린 식을 썼다. “거기서 이미 분모가 달라졌잖아.” 기다리던 설명이 나왔다.","place":10,"stamp":"중1 9월"},
      {"turn":53,"title":"방문 과외 · 영어 +1.9","body":"새 단원 첫 그림을 보더니 배운 것과 연결해 질문을 쏟아 냈다.","place":10,"stamp":"중1 8월"},
      {"turn":53,"title":"방학 집중반","body":"끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.","place":3,"stamp":"중1 8월"},
      {"turn":53,"title":"거울 앞에서 멈춘 손","body":"남들 앞에서는 묻지 않겠다고 약속 · “친구 엄마랑도 얘기 안 하기다.” 새끼손가락을 내민다.","place":4,"stamp":"중1 8월"},
      {"turn":52,"title":"방문 과외 · 과학 +2.1","body":"마지막 한 장을 남기고 책상 정리에 손이 갔다. 한꺼번에 너무 많이 펼쳤단다.","place":10,"stamp":"중1 7월"},
      {"turn":52,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중1 7월"},
      {"turn":52,"title":"방학 집중반 예약","body":"다음 달 34시간 · 58만 원","place":3,"stamp":"중1 7월"},
      {"turn":52,"title":"진료를 마치고","body":"진료가 끝난 뒤 함께 천천히 걸어왔다. 한 번으로 다 끝나진 않는다고 했다. 이번 달 수업은 한 회 쉬고 보강을 잡지 않았다.","place":4,"stamp":"중1 7월"},
      {"turn":52,"title":"사진 찍는 날은 금요일","body":"이번 주 진료 시간 맞추기 · “이번 주에 같이 가 줘. 금방 안 나아도 괜찮아.” 금요일 옆에 그려 놓았던 먹구름을 조금 지웠다.","place":1,"stamp":"중1 7월"},
      {"turn":52,"title":"방문 뒤의 질문","body":"하루 일과를 써 본다 · 점심 칸을 채우지 못했다. “바쁜 날엔 밥을 언제 먹는지 못 물어봤네.”","place":11,"stamp":"중1 7월"},
      {"turn":51,"title":"방문 과외 · 수학 +2.4","body":"하고 싶은 건 많은데 뒤로 갈수록 시선이 시계로 갔다.","place":10,"stamp":"중1 6월"},
      {"turn":51,"title":"말 끊지 않기","body":"“내가 화난 건 그 애 말이 앞뒤가 안 맞아서야. 처음부터 얘기할게.”","place":6,"stamp":"중1 6월"},
      {"turn":51,"title":"자유학기 라디오","body":"대본 쓰기 · 첫 멘트가 급식 메뉴판보다 짧아졌다. 점심시간, 스피커에서 자기가 쓴 문장이 흘러나왔다.","place":23,"stamp":"중1 6월"},
      {"turn":51,"title":"아파트 열쇠고리 · 미안한 저녁","body":"메시지 창에 다음에 보자는 말만 남았다.","place":21,"stamp":"중1 6월"},
      {"turn":50,"title":"방문 과외 · 영어 +1.9","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중1 5월"},
      {"turn":50,"title":"첫 내신 대비반","body":"학교 교육계획을 확인한다 · 학원 진도표를 접고 이번 주 학교 활동에 필요한 준비물을 적었다.","place":3,"stamp":"중1 5월"},
      {"turn":49,"title":"방문 과외 · 사회 +2.1","body":"이번엔 순서를 뒤집어 뒤에서부터 시작해 봤다. 어제와 다른 게 재밌단다.","place":10,"stamp":"중1 4월"},
      {"turn":49,"title":"함께 문제 보기","body":"“다른 방법으로 그려 봐도 돼?” 공책이 온통 그림으로 찬다.","place":10,"stamp":"중1 4월"},
      {"turn":49,"title":"진로 체험","body":"아이는 낯선 직업을 공책에 적었다. 원래 갖고 있던 꿈도 그 옆에 남겨 뒀다.","place":25,"stamp":"중1 4월"},
      {"turn":49,"title":"진로검사 두 장","body":"돌봄과 생명에 관한 직업 · 영양제를 물어보려던 아이가 야간 근무 뒤에는 언제 자는지 물었다.","place":5,"stamp":"중1 4월"},
    ],
    "history": [
      {"turn":0,"lesson":2,"hobby":4,"subject":4,"net":51,"cash":1901,"change":51,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":1,"lesson":2,"hobby":7,"subject":2,"net":43,"cash":1944,"change":43,"tuition":47,"hours":51,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":2,"lesson":2,"hobby":0,"subject":2,"net":52,"cash":1996,"change":52,"tuition":47,"hours":35,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":3,"lesson":2,"hobby":6,"subject":2,"net":74,"cash":2058,"change":62,"tuition":47,"hours":55,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":4,"lesson":2,"hobby":0,"subject":4,"net":52,"cash":2052,"change":-6,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":5,"lesson":2,"hobby":0,"subject":2,"net":52,"cash":2104,"change":52,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":6,"lesson":2,"hobby":0,"subject":0,"net":52,"cash":2156,"change":52,"tuition":47,"hours":35,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":7,"lesson":2,"hobby":4,"subject":2,"net":74,"cash":2230,"change":74,"tuition":47,"hours":53,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":8,"lesson":2,"hobby":0,"subject":4,"net":52,"cash":2282,"change":52,"tuition":47,"hours":35,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":9,"lesson":2,"hobby":6,"subject":3,"net":51,"cash":2275,"change":-7,"tuition":47,"hours":47,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":10,"lesson":2,"hobby":0,"subject":0,"net":52,"cash":2327,"change":52,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":11,"lesson":2,"hobby":0,"subject":2,"net":52,"cash":2379,"change":52,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":12,"lesson":2,"hobby":0,"subject":4,"net":52,"cash":2426,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":13,"lesson":2,"hobby":4,"subject":0,"net":51,"cash":2477,"change":51,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":14,"lesson":2,"hobby":3,"subject":2,"net":48,"cash":2525,"change":48,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":15,"lesson":2,"hobby":7,"subject":3,"net":43,"cash":2568,"change":43,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":16,"lesson":2,"hobby":0,"subject":4,"net":75,"cash":2585,"change":17,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":17,"lesson":2,"hobby":0,"subject":2,"net":52,"cash":2637,"change":52,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":18,"lesson":2,"hobby":3,"subject":1,"net":48,"cash":2685,"change":48,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":19,"lesson":2,"hobby":3,"subject":2,"net":71,"cash":2756,"change":71,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":20,"lesson":2,"hobby":4,"subject":4,"net":74,"cash":2830,"change":74,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":21,"lesson":2,"hobby":0,"subject":3,"net":52,"cash":2808,"change":-22,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":22,"lesson":2,"hobby":0,"subject":1,"net":52,"cash":2860,"change":52,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":23,"lesson":2,"hobby":0,"subject":0,"net":74,"cash":2934,"change":74,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":24,"lesson":2,"hobby":7,"subject":4,"net":88,"cash":3002,"change":68,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":25,"lesson":2,"hobby":0,"subject":2,"net":74,"cash":3072,"change":70,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":26,"lesson":2,"hobby":3,"subject":0,"net":70,"cash":3142,"change":70,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":27,"lesson":2,"hobby":6,"subject":2,"net":73,"cash":3215,"change":73,"tuition":47,"hours":47,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":28,"lesson":2,"hobby":0,"subject":4,"net":97,"cash":3254,"change":39,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":29,"lesson":2,"hobby":0,"subject":3,"net":74,"cash":3328,"change":74,"tuition":47,"hours":57,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":30,"lesson":2,"hobby":0,"subject":0,"net":74,"cash":3402,"change":74,"tuition":47,"hours":34,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":31,"lesson":2,"hobby":4,"subject":1,"net":73,"cash":3475,"change":73,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":32,"lesson":2,"hobby":0,"subject":4,"net":74,"cash":3549,"change":74,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":33,"lesson":2,"hobby":4,"subject":2,"net":73,"cash":3555,"change":6,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":34,"lesson":2,"hobby":0,"subject":3,"net":74,"cash":3629,"change":74,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":35,"lesson":2,"hobby":0,"subject":0,"net":74,"cash":3703,"change":74,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":36,"lesson":2,"hobby":6,"subject":4,"net":96,"cash":3799,"change":96,"tuition":47,"hours":47,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":37,"lesson":2,"hobby":0,"subject":1,"net":74,"cash":3873,"change":74,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":38,"lesson":2,"hobby":0,"subject":3,"net":74,"cash":3947,"change":74,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":39,"lesson":2,"hobby":3,"subject":0,"net":70,"cash":4012,"change":65,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":40,"lesson":2,"hobby":4,"subject":4,"net":96,"cash":4050,"change":38,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":41,"lesson":2,"hobby":0,"subject":1,"net":74,"cash":4124,"change":74,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":42,"lesson":2,"hobby":0,"subject":2,"net":97,"cash":4221,"change":97,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":43,"lesson":2,"hobby":7,"subject":3,"net":65,"cash":4286,"change":65,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":44,"lesson":2,"hobby":0,"subject":4,"net":74,"cash":4360,"change":74,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":45,"lesson":2,"hobby":0,"subject":1,"net":74,"cash":4376,"change":16,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":46,"lesson":2,"hobby":0,"subject":2,"net":97,"cash":4473,"change":97,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":47,"lesson":2,"hobby":0,"subject":0,"net":74,"cash":4547,"change":74,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":48,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":4608,"change":61,"tuition":47,"hours":34,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":49,"lesson":2,"hobby":0,"subject":3,"net":84,"cash":4692,"change":84,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":50,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":4753,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":51,"lesson":2,"hobby":7,"subject":1,"net":52,"cash":4805,"change":52,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":52,"lesson":2,"hobby":2,"subject":4,"net":79,"cash":4822,"change":17,"tuition":47,"hours":48,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":53,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":4883,"change":61,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":54,"lesson":2,"hobby":0,"subject":3,"net":61,"cash":4944,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":55,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":5005,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":56,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":5066,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":57,"lesson":2,"hobby":7,"subject":0,"net":52,"cash":5060,"change":-6,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":58,"lesson":2,"hobby":0,"subject":3,"net":61,"cash":5121,"change":61,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":59,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":5182,"change":61,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":60,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":5243,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":61,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":5304,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":62,"lesson":2,"hobby":4,"subject":3,"net":83,"cash":5387,"change":83,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":63,"lesson":2,"hobby":0,"subject":1,"net":61,"cash":5448,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":64,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":5451,"change":3,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":65,"lesson":2,"hobby":0,"subject":2,"net":84,"cash":5535,"change":84,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":66,"lesson":2,"hobby":0,"subject":1,"net":61,"cash":5596,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":67,"lesson":2,"hobby":2,"subject":3,"net":79,"cash":5675,"change":79,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":68,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":5736,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":69,"lesson":2,"hobby":0,"subject":0,"net":61,"cash":5739,"change":3,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":70,"lesson":2,"hobby":0,"subject":1,"net":61,"cash":5800,"change":61,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":71,"lesson":2,"hobby":0,"subject":3,"net":61,"cash":5861,"change":61,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":72,"lesson":2,"hobby":4,"subject":4,"net":83,"cash":5944,"change":83,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":73,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":6005,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":74,"lesson":2,"hobby":0,"subject":1,"net":61,"cash":6066,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":75,"lesson":2,"hobby":4,"subject":1,"net":60,"cash":6126,"change":60,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":76,"lesson":2,"hobby":0,"subject":4,"net":61,"cash":6129,"change":3,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":77,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":6190,"change":61,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":78,"lesson":2,"hobby":0,"subject":3,"net":61,"cash":6251,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":79,"lesson":2,"hobby":0,"subject":0,"net":61,"cash":6312,"change":61,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":80,"lesson":2,"hobby":3,"subject":4,"net":57,"cash":6369,"change":57,"tuition":47,"hours":46,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":81,"lesson":2,"hobby":0,"subject":2,"net":61,"cash":6372,"change":3,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":82,"lesson":2,"hobby":0,"subject":3,"net":61,"cash":6433,"change":61,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":83,"lesson":2,"hobby":0,"subject":0,"net":61,"cash":6494,"change":61,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":84,"lesson":2,"hobby":4,"subject":0,"net":46,"cash":6540,"change":46,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":85,"lesson":2,"hobby":0,"subject":3,"net":47,"cash":6587,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":86,"lesson":2,"hobby":0,"subject":1,"net":47,"cash":6634,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":87,"lesson":2,"hobby":4,"subject":2,"net":46,"cash":6680,"change":46,"tuition":47,"hours":45,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":88,"lesson":2,"hobby":0,"subject":3,"net":47,"cash":6669,"change":-11,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":89,"lesson":2,"hobby":0,"subject":0,"net":47,"cash":6716,"change":47,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":90,"lesson":2,"hobby":0,"subject":1,"net":47,"cash":6763,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":91,"lesson":2,"hobby":0,"subject":1,"net":47,"cash":6810,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":92,"lesson":2,"hobby":0,"subject":2,"net":47,"cash":6857,"change":47,"tuition":47,"hours":27,"travel":8,"driver":-1,"withMe":0,"actions":[],"agreed":false},
      {"turn":93,"lesson":2,"hobby":7,"subject":0,"net":38,"cash":6837,"change":-20,"tuition":47,"hours":43,"travel":8,"driver":-1,"withMe":0,"actions":["listen"],"agreed":false},
      {"turn":94,"lesson":2,"hobby":0,"subject":1,"net":47,"cash":6884,"change":47,"tuition":47,"hours":53,"travel":0,"driver":-1,"withMe":0,"actions":["study"],"agreed":false},
      {"turn":95,"lesson":2,"hobby":0,"subject":2,"net":47,"cash":6931,"change":47,"tuition":47,"hours":19,"travel":0,"driver":-1,"withMe":0,"actions":[],"agreed":false},
    ],
    "record": [
      {"turn":0,"trust":87.855,"other":68.692,"stress":15,"diligence":48,"drive":69,"bond":71.878,"tired":21},
      {"turn":1,"trust":95.340815,"other":69.36462399999999,"stress":14,"diligence":48,"drive":78,"bond":74.761856,"tired":26},
      {"turn":2,"trust":93.15079669500001,"other":70.018414528,"stress":16,"diligence":48.65,"drive":77,"bond":73.957286912,"tired":22},
      {"turn":3,"trust":97.52870925033501,"other":69.00389892121599,"stress":12,"diligence":49.279199999999996,"drive":85,"bond":73.741337140224,"tired":28},
      {"turn":4,"trust":95.53585991556926,"other":69.66778975142195,"stress":12,"diligence":49.2382656,"drive":86,"bond":72.98575295749325,"tired":24},
      {"turn":5,"trust":96.1956744995375,"other":69.31309163838213,"stress":14,"diligence":49.848641100799995,"drive":89,"bond":72.26643681553357,"tired":26},
      {"turn":6,"trust":97.591,"other":69.96832507250744,"stress":12,"diligence":49.78948458557439,"drive":90,"bond":71.58164784838796,"tired":22},
      {"turn":7,"trust":96.995223,"other":68.95521197047724,"stress":13,"diligence":49.73222107883601,"drive":95,"bond":71.47972875166533,"tired":27},
      {"turn":8,"trust":95.02744751899999,"other":69.62046603530388,"stress":13,"diligence":49.67679000431326,"drive":96,"bond":70.83270177158539,"tired":23},
      {"turn":9,"trust":99.291,"other":69.26709298631538,"stress":10,"diligence":50.273132724175234,"drive":99,"bond":70.7667320865493,"tired":28},
      {"turn":10,"trust":96.915323,"other":68.92361438269855,"stress":13,"diligence":50.20039247700163,"drive":97,"bond":70.15392894639493,"tired":29},
      {"turn":11,"trust":94.651302819,"other":68.58975317998299,"stress":15,"diligence":50.12997991773758,"drive":95,"bond":69.57054035696797,"tired":24},
      {"turn":12,"trust":97.891,"other":69.26524009094346,"stress":11,"diligence":50.06182056036997,"drive":93,"bond":69.01515441983351,"tired":22},
      {"turn":13,"trust":97.28112300000001,"other":69.92181336839705,"stress":6,"diligence":49.995842302438135,"drive":98,"bond":69.0364270076815,"tired":19},
      {"turn":14,"trust":96.699910219,"other":70.56000259408194,"stress":7,"diligence":53.80397534876011,"drive":99,"bond":69.05667851131278,"tired":20},
      {"turn":15,"trust":98.052014438707,"other":71.18032252144764,"stress":5,"diligence":53.618248137599785,"drive":100,"bond":72.07595794276976,"tired":26},
      {"turn":16,"trust":95.73456976008778,"other":70.1332734908471,"stress":9,"diligence":53.438464197196595,"drive":97,"bond":71.4003119615168,"tired":22},
      {"turn":17,"trust":93.52604498136365,"other":70.76554183310338,"stress":12,"diligence":57.786433342886305,"drive":95,"bond":70.757096987364,"tired":25},
      {"turn":18,"trust":99.291,"other":71.3801066617765,"stress":7,"diligence":57.47326747591394,"drive":97,"bond":70.69475633197052,"tired":23},
      {"turn":19,"trust":99.291,"other":70.32746367524675,"stress":9,"diligence":57.1701229166847,"drive":100,"bond":70.63540802803594,"tired":23},
      {"turn":20,"trust":98.615323,"other":69.30429469233984,"stress":11,"diligence":56.876678983350786,"drive":100,"bond":70.57890844269022,"tired":28},
      {"turn":21,"trust":97.891,"other":69.95977444095432,"stress":8,"diligence":56.59262525588356,"drive":98,"bond":72.83112083744109,"tired":24},
      {"turn":22,"trust":97.891,"other":70.5969007566076,"stress":9,"diligence":57.28566124769529,"drive":97,"bond":72.11922703724392,"tired":26},
      {"turn":23,"trust":95.581123,"other":71.21618753542258,"stress":12,"diligence":56.98852008776904,"drive":95,"bond":76.2015041394562,"tired":21},
      {"turn":24,"trust":99.291,"other":70.16813428443075,"stress":10,"diligence":56.70088744496043,"drive":92,"bond":78.8778319407623,"tired":25},
      {"turn":25,"trust":96.915323,"other":70.79942652446668,"stress":9,"diligence":56.4224590467217,"drive":93,"bond":77.87569600760571,"tired":22},
      {"turn":26,"trust":96.351302819,"other":71.41304258178161,"stress":9,"diligence":56.152940357226605,"drive":95,"bond":77.47166259924063,"tired":23},
      {"turn":27,"trust":97.719791586507,"other":72.00947738949172,"stress":9,"diligence":56.542046265795356,"drive":97,"bond":77.08702279447708,"tired":27},
      {"turn":28,"trust":97.591,"other":70.93921202258595,"stress":12,"diligence":56.2687007852899,"drive":97,"bond":76.17084570034218,"tired":23},
      {"turn":29,"trust":97.891,"other":71.54891408595354,"stress":13,"diligence":59.87610236016062,"drive":98,"bond":75.29864510672576,"tired":23},
      {"turn":30,"trust":97.891,"other":72.14154449154684,"stress":12,"diligence":59.496067084635484,"drive":95,"bond":79.22831014160292,"tired":25},
      {"turn":31,"trust":97.28112300000001,"other":72.71758124578352,"stress":11,"diligence":59.128192937927146,"drive":99,"bond":78.75935125480598,"tired":28},
      {"turn":32,"trust":95.29991021900001,"other":73.27748897090159,"stress":11,"diligence":58.772090763913475,"drive":97,"bond":77.76290239457529,"tired":22},
      {"turn":33,"trust":99.291,"other":73.82171927971635,"stress":7,"diligence":58.42738385946824,"drive":99,"bond":77.36428307963568,"tired":26},
      {"turn":34,"trust":97.215323,"other":74.3507111398843,"stress":9,"diligence":58.74370757596526,"drive":98,"bond":76.43479749181317,"tired":28},
      {"turn":35,"trust":95.237202819,"other":74.86489122796753,"stress":10,"diligence":59.04990893353437,"drive":95,"bond":75.54992721220614,"tired":23},
      {"turn":36,"trust":99.291,"other":73.71467427358444,"stress":7,"diligence":59.34631184766127,"drive":97,"bond":80.96953070602025,"tired":29},
      {"turn":37,"trust":96.915323,"other":74.24666339392407,"stress":10,"diligence":58.98322986853611,"drive":97,"bond":79.86699323213128,"tired":25},
      {"turn":38,"trust":94.951302819,"other":74.7637568188942,"stress":11,"diligence":58.63176651274295,"drive":96,"bond":78.81737755698897,"tired":22},
      {"turn":39,"trust":99.291,"other":74.26637162796516,"stress":10,"diligence":58.29154998433518,"drive":98,"bond":78.3681434342535,"tired":21},
      {"turn":40,"trust":98.615323,"other":73.13291322238213,"stress":12,"diligence":57.96222038483645,"drive":100,"bond":77.94047254940934,"tired":27},
      {"turn":41,"trust":96.271402819,"other":72.68119165215543,"stress":15,"diligence":57.643429332521684,"drive":97,"bond":76.98332986703768,"tired":29},
      {"turn":42,"trust":97.591,"other":71.59211828589508,"stress":13,"diligence":57.33483959388099,"drive":95,"bond":81.78413003341987,"tired":23},
      {"turn":43,"trust":96.995223,"other":72.18353897389002,"stress":14,"diligence":57.0361247268768,"drive":100,"bond":84.19249179181571,"tired":29},
      {"turn":44,"trust":96.633447519,"other":72.7583998826211,"stress":16,"diligence":56.74696873561674,"drive":97,"bond":82.93525218580855,"tired":27},
      {"turn":45,"trust":97.891,"other":73.31716468590771,"stress":11,"diligence":56.467065736077004,"drive":97,"bond":81.73836008088973,"tired":23},
      {"turn":46,"trust":95.581123,"other":72.2102840747023,"stress":13,"diligence":56.19611963252254,"drive":97,"bond":80.59891879700703,"tired":26},
      {"turn":47,"trust":93.679810219,"other":72.78439612061064,"stress":13,"diligence":55.933843804281814,"drive":95,"bond":79.51417069475069,"tired":22},
      {"turn":48,"trust":97.891,"other":73.34243302923353,"stress":12,"diligence":55.6799608025448,"drive":93,"bond":78.48149050140266,"tired":26},
      {"turn":49,"trust":95.081123,"other":72.234844904415,"stress":15,"diligence":55.43420205686336,"drive":95,"bond":77.49837895733533,"tired":24},
      {"turn":50,"trust":93.203310219,"other":72.80826924709137,"stress":16,"diligence":55.196307591043734,"drive":93,"bond":76.56245676738324,"tired":22},
      {"turn":51,"trust":94.719754638707,"other":73.36563770817281,"stress":13,"diligence":54.966025748130335,"drive":95,"bond":79.22145884254884,"tired":27},
      {"turn":52,"trust":99.291,"other":72.25739985234398,"stress":16,"diligence":57.64711292419016,"drive":99,"bond":78.7528288181065,"tired":30},
      {"turn":53,"trust":97.091,"other":71.83019265647835,"stress":15,"diligence":57.98840531061607,"drive":96,"bond":77.75669303483738,"tired":32},
      {"turn":54,"trust":97.091,"other":72.41494726209696,"stress":14,"diligence":58.31877634067636,"drive":95,"bond":76.80837176916519,"tired":28},
      {"turn":55,"trust":97.891,"other":72.98332873875825,"stress":15,"diligence":58.63857549777472,"drive":97,"bond":75.90556992424526,"tired":25},
      {"turn":56,"trust":95.881123,"other":73.53579553407302,"stress":16,"diligence":58.29814108184593,"drive":95,"bond":75.04610256788149,"tired":23},
      {"turn":57,"trust":99.291,"other":74.07279325911897,"stress":14,"diligence":57.96860056722686,"drive":95,"bond":77.77788964462317,"tired":30},
      {"turn":58,"trust":97.091,"other":74.59475504786364,"stress":13,"diligence":57.6496053490756,"drive":98,"bond":76.82855094168126,"tired":32},
      {"turn":59,"trust":94.31872299999999,"other":74.10210190652346,"stress":16,"diligence":57.34081797790518,"drive":95,"bond":75.92478049648055,"tired":27},
      {"turn":60,"trust":96.44174301899999,"other":73.6232430531408,"stress":15,"diligence":57.04191180261222,"drive":93,"bond":75.06439103264948,"tired":25},
      {"turn":61,"trust":97.091,"other":73.15779224765285,"stress":13,"diligence":56.75257062492863,"drive":94,"bond":74.24530026308231,"tired":23},
      {"turn":62,"trust":96.518723,"other":72.05537406471856,"stress":16,"diligence":58.40848836493091,"drive":100,"bond":74.01552585045437,"tired":29},
      {"turn":63,"trust":95.679343019,"other":72.63382359090645,"stress":17,"diligence":58.07541673725312,"drive":95,"bond":73.24678060963255,"tired":28},
      {"turn":64,"trust":93.773413897107,"other":73.19607653036107,"stress":18,"diligence":57.75300340166102,"drive":95,"bond":72.51493514037018,"tired":25},
      {"turn":65,"trust":91.15706344394297,"other":72.09258638751096,"stress":21,"diligence":57.440907292807864,"drive":93,"bond":71.81821825363241,"tired":28},
      {"turn":66,"trust":97.891,"other":72.66999396866066,"stress":17,"diligence":57.78879825943801,"drive":91,"bond":71.15494377745806,"tired":23},
      {"turn":67,"trust":97.28112300000001,"other":71.58123413753816,"stress":19,"diligence":57.475556715135994,"drive":97,"bond":71.07350647614007,"tired":30},
      {"turn":68,"trust":97.891,"other":72.1729595816871,"stress":20,"diligence":57.172338900251646,"drive":95,"bond":70.44597816528534,"tired":28},
      {"turn":69,"trust":97.891,"other":72.74811671339985,"stress":16,"diligence":56.878824055443594,"drive":93,"bond":69.84857121335165,"tired":27},
      {"turn":70,"trust":95.881123,"other":73.30716944542466,"stress":17,"diligence":56.5947016856694,"drive":94,"bond":69.27983979511077,"tired":29},
      {"turn":71,"trust":93.965710219,"other":73.85056870095278,"stress":18,"diligence":56.31967123172798,"drive":93,"bond":68.73840748494545,"tired":24},
      {"turn":72,"trust":99.291,"other":72.7287527773261,"stress":16,"diligence":56.053441752312686,"drive":95,"bond":68.77296392566808,"tired":28},
      {"turn":73,"trust":96.415323,"other":72.28834769956096,"stress":20,"diligence":55.79573161623868,"drive":97,"bond":68.25586165723601,"tired":26},
      {"turn":74,"trust":94.474802819,"other":72.86027396397326,"stress":21,"diligence":55.546268204519045,"drive":95,"bond":67.76358029768868,"tired":23},
      {"turn":75,"trust":99.291,"other":72.416186292982,"stress":20,"diligence":55.304787621974434,"drive":96,"bond":67.84492844339962,"tired":28},
      {"turn":76,"trust":96.415323,"other":72.9845330767785,"stress":23,"diligence":55.07103441807125,"drive":96,"bond":67.37237187811644,"tired":26},
      {"turn":77,"trust":94.474802819,"other":73.5369661506287,"stress":23,"diligence":54.84476131669297,"drive":94,"bond":66.92249802796685,"tired":29},
      {"turn":78,"trust":97.891,"other":74.0739310984111,"stress":19,"diligence":54.625728954558795,"drive":93,"bond":66.49421812262445,"tired":27},
      {"turn":79,"trust":95.081123,"other":73.59586102765559,"stress":17,"diligence":58.28570562801291,"drive":94,"bond":66.08649565273848,"tired":25},
      {"turn":80,"trust":94.60331021900001,"other":73.13117691888124,"stress":19,"diligence":61.8285630479165,"drive":96,"bond":66.24834386140704,"tired":25},
      {"turn":81,"trust":97.512954638707,"other":73.67950396515256,"stress":16,"diligence":61.38604903038317,"drive":94,"bond":70.6124233560595,"tired":24},
      {"turn":82,"trust":97.091,"other":74.2124778541283,"stress":20,"diligence":60.95769546141091,"drive":98,"bond":70.00702703496864,"tired":27},
      {"turn":83,"trust":94.31872299999999,"other":73.7305284742127,"stress":23,"diligence":60.543049206645755,"drive":95,"bond":69.43068973729015,"tired":23},
      {"turn":84,"trust":98.64174301899999,"other":74.26207367693475,"stress":19,"diligence":60.14167163203309,"drive":96,"bond":69.43201662990022,"tired":29},
      {"turn":85,"trust":97.091,"other":73.77873561398057,"stress":18,"diligence":60.40313813980803,"drive":97,"bond":68.883279831665,"tired":25},
      {"turn":86,"trust":95.11872299999999,"other":74.30893101678912,"stress":20,"diligence":60.00623771933417,"drive":95,"bond":68.36088239974508,"tired":22},
      {"turn":87,"trust":96.545143019,"other":74.82428094831903,"stress":18,"diligence":61.55803811231548,"drive":97,"bond":68.41356004455731,"tired":29},
      {"turn":88,"trust":94.598521297107,"other":75.3252010817661,"stress":20,"diligence":61.77418089272138,"drive":98,"bond":67.91370916241857,"tired":27},
      {"turn":89,"trust":92.74339079614298,"other":75.81209545147665,"stress":21,"diligence":61.983407104154296,"drive":95,"bond":67.43785112262248,"tired":30},
      {"turn":90,"trust":95.74045142872426,"other":76.28535677883531,"stress":18,"diligence":61.53593807682136,"drive":97,"bond":66.98483426873659,"tired":27},
      {"turn":91,"trust":96.69065021157422,"other":76.74536678902791,"stress":20,"diligence":61.75278805836307,"drive":97,"bond":66.55356222383723,"tired":27},
      {"turn":92,"trust":97.891,"other":77.19249651893513,"stress":21,"diligence":61.962698840495456,"drive":97,"bond":66.14299123709304,"tired":23},
      {"turn":93,"trust":99.291,"other":77.62710661640494,"stress":17,"diligence":64.41989247759959,"drive":99,"bond":69.30212765771257,"tired":28},
      {"turn":94,"trust":97.091,"other":78.0495476311456,"stress":21,"diligence":64.5444559183164,"drive":97,"bond":68.75962553014237,"tired":31},
      {"turn":95,"trust":95.11872299999999,"other":78.46016029747352,"stress":22,"diligence":64.66503332893028,"drive":95,"bond":68.24316350469554,"tired":26},
    ],
    "keepsakes": [
      {"grade":0,"turn":11,"thing":"첫 합창 때 맨 앞줄에서 찍은 사진","key":"family","done":0,"resolved":"missed","echoed":true},
      {"grade":1,"turn":23,"thing":"손잡이 닳은 줄넘기","key":"move","done":1,"resolved":"missed","echoed":true},
      {"grade":2,"turn":35,"thing":"38초의 첫 영상","key":"create","done":0,"resolved":"missed","echoed":true},
      {"grade":3,"turn":47,"thing":"아파트 열쇠고리","key":"friend","done":0,"resolved":"missed","echoed":true},
      {"grade":4,"turn":59,"thing":"점심방송 대본","key":"book","done":1,"resolved":"missed","echoed":true},
      {"grade":5,"turn":71,"thing":"둘이 먹던 떡볶이","key":"listen","done":1,"resolved":"missed"},
      {"grade":6,"turn":83,"thing":"첫 통학 교통카드","key":"swap","done":0,"resolved":"missed"},
      {"grade":7,"turn":95,"thing":"실험 노트의 물 자국","key":"experiment","done":0,"resolved":null},
    ],
    "residences": [
      {"turn":48,"area":0,"school":0},
      {"turn":49,"area":0,"school":0},
      {"turn":50,"area":0,"school":0},
      {"turn":51,"area":0,"school":0},
      {"turn":52,"area":0,"school":0},
      {"turn":53,"area":0,"school":0},
      {"turn":54,"area":0,"school":0},
      {"turn":55,"area":0,"school":0},
      {"turn":56,"area":0,"school":0},
      {"turn":57,"area":0,"school":0},
      {"turn":58,"area":0,"school":0},
      {"turn":59,"area":0,"school":0},
      {"turn":60,"area":0,"school":0},
      {"turn":61,"area":0,"school":0},
      {"turn":62,"area":0,"school":0},
      {"turn":63,"area":0,"school":0},
      {"turn":64,"area":0,"school":0},
      {"turn":65,"area":0,"school":0},
      {"turn":66,"area":0,"school":0},
      {"turn":67,"area":0,"school":0},
      {"turn":68,"area":0,"school":0},
      {"turn":69,"area":0,"school":0},
      {"turn":70,"area":0,"school":0},
      {"turn":71,"area":0,"school":0},
      {"turn":72,"area":0,"school":0},
      {"turn":73,"area":0,"school":0},
      {"turn":74,"area":0,"school":0},
      {"turn":75,"area":0,"school":0},
      {"turn":76,"area":0,"school":0},
      {"turn":77,"area":0,"school":0},
      {"turn":78,"area":0,"school":0},
      {"turn":79,"area":0,"school":0},
      {"turn":80,"area":0,"school":0},
      {"turn":81,"area":0,"school":0},
      {"turn":82,"area":0,"school":0},
      {"turn":83,"area":0,"school":0},
      {"turn":84,"area":0,"school":0},
      {"turn":85,"area":0,"school":0},
      {"turn":86,"area":0,"school":0},
      {"turn":87,"area":0,"school":0},
      {"turn":88,"area":0,"school":0},
      {"turn":89,"area":0,"school":0},
      {"turn":90,"area":0,"school":0},
      {"turn":91,"area":0,"school":0},
      {"turn":92,"area":0,"school":0},
      {"turn":93,"area":0,"school":0},
      {"turn":94,"area":0,"school":0},
      {"turn":95,"area":0,"school":0},
      {"turn":96,"area":0,"school":0},
    ],
    "schoolArea": 0,
    "school": "솔샘고",
    "subjects": [2],
    "joints": ["school"],
    "crossTerms": [96],
    "academic": [
      {"turn":88,"rows":[{"name":"공통국어1","score":86,"level":"B","art":false,"rank":55,"band":2,"attended":1,"pass":true},{"name":"공통수학1","score":88,"level":"B","art":false,"rank":48,"band":2,"attended":1,"pass":true},{"name":"공통영어1","score":86,"level":"B","art":false,"rank":54,"band":2,"attended":1,"pass":true},{"name":"통합사회1","score":86,"level":"B","art":false,"rank":60,"band":2,"attended":1,"pass":true},{"name":"통합과학1","score":92.4,"level":"A","art":false,"rank":29,"band":2,"attended":1,"pass":true},{"name":"미술","score":94,"level":"A","art":true,"rank":27,"band":null,"attended":1,"pass":true}],"assessment":{"mid":94,"oral":8,"practical":10,"final":94},"score":87.7,"credits":32,"support":0},
      {"turn":93,"rows":[{"name":"공통국어2","score":93,"level":"A","art":false,"rank":34,"band":2,"attended":1,"pass":true},{"name":"공통수학2","score":89,"level":"B","art":false,"rank":46,"band":2,"attended":1,"pass":true},{"name":"공통영어2","score":87,"level":"B","art":false,"rank":57,"band":2,"attended":1,"pass":true},{"name":"통합사회2","score":90,"level":"A","art":false,"rank":41,"band":2,"attended":1,"pass":true},{"name":"통합과학2","score":96,"level":"A","art":false,"rank":19,"band":1,"attended":1,"pass":true},{"name":"음악","score":100,"level":"A","art":true,"rank":2,"band":null,"attended":1,"pass":true}],"assessment":null,"score":91,"credits":32,"support":0},
    ],
    "marks": [87.7,91],
    "portfolio": 1.7000000000000002,
    "review": 36,
    "credits": 64,
    "plan": {"lesson":2,"subject":2,"hobby":0,"drive":0,"intent":0,"pace":1},
    "lastPlan": {"lesson":2,"subject":2,"hobby":0,"drive":0,"intent":0,"pace":1},
    "holidayHistory": [
      {"kind":2,"turn":5,"ideal":2},
      {"kind":2,"turn":10,"ideal":5},
      {"kind":2,"turn":17,"ideal":4},
      {"kind":2,"turn":22,"ideal":2},
      {"kind":2,"turn":29,"ideal":3},
      {"kind":2,"turn":34,"ideal":5},
      {"kind":2,"turn":41,"ideal":5},
      {"kind":2,"turn":46,"ideal":5},
      {"kind":2,"turn":53,"ideal":5},
      {"kind":2,"turn":58,"ideal":2},
      {"kind":2,"turn":65,"ideal":1},
      {"kind":2,"turn":70,"ideal":1},
      {"kind":2,"turn":77,"ideal":5},
      {"kind":2,"turn":82,"ideal":2},
      {"kind":2,"turn":89,"ideal":1},
      {"kind":2,"turn":94,"ideal":2},
    ],
    "pledges": 31,
    "broken": 7,
    "lastEvent": 96,
    "costs": {"학비":4512,"이동":0,"여가":1041,"추가소득":0},
    "국어": 86.68727028140927,
    "수학": 85.28940618389933,
    "영어": 85.24391366319962,
    "사회": 84.58096898325762,
    "과학": 100,
    "표현": 99.25360000000006,
    "openingCash": 6931,
    "extra": {"시간":0,"부모시간":0,"동반시간":0},
    "personalHours": 39,
    "actions": [],
    "partner": {"label":"아이와 대화","hours":20,"energy":3,"money":0,"line":"요즘 무슨 생각인지 궁금해. 같이 산책할까?","busy":0},
    "wish": 1,
    "notes": [],
    "receipt": null,
    "activity": null,
    "pledge": null,
    "careUsed": 7,
    "afterSchool": {"start":6,"parent":8,"names":["보호자와 책 읽기","보호자와 놀이터"]},
  })
}

;
'use strict'
// 자동 저장과 책갈피를 분리한다. 새 경로에서도 타고난 성향과 같은 달의 난수는 보존한다.
const bookmarkKey = 'kipsi-bookmarks-1',
  previousKey = 'kipsi-previous-1'
function canMakeCopy() {
  return (
    !preview &&
    view !== 'start' &&
    s &&
    !s.end &&
    (view === 'plan' || ['event', 'apply', 'regular', 'end'].includes(s.queue[0]?.kind))
  )
}
function summaryOf(z) {
  return z.name + ' · ' + parents(z)[0] + ' · ' + presets[z.family.diff].name + ' · ' + towns[z.area][0]
}
function returnTo(z, fromStart = false) {
  const old = read(slot)
  const resume = () => {
    if (old) put(previousKey, old)
    const copy = fromStart ? makeFamily(z.family, z.seed) : structuredClone(z)
    if (fromStart) issueMonth(copy)
    // 판을 구분하는 번호만 다르다. 한 앨범 안에서 여러 결말을 비교할 수 있다.
    copy.edition = String(Date.now())
    copy.rewind = stamp(copy)
    s = copy
    setup = { ...copy.family, random: false }
    view = 'game'
    preview = false
    miniRun = null
    render()
  }
  const where = fromStart ? '초3 3월 첫 공연' : stamp(z)
  if (old)
    ask(
      '수첩을 바꿀까요?',
      where +
        '부터 다른 선택을 해 봅니다. 현재 자동 저장은 ‘직전 수첩’으로 옮깁니다. 책갈피 세 개와 졸업 앨범은 남아요.',
      resume,
      '이때부터 시작',
    )
  else resume()
}
function bookmarks(info = '') {
  if (preview) return
  const pinned = read(bookmarkKey, [null, null, null]),
    previous = read(previousKey)
  const can = canMakeCopy()
  const keep = (i) => {
    const pin = () => {
      pinned[i] = structuredClone(s)
      put(bookmarkKey, pinned)
      bookmarks(problem || stamp(s) + '을 ' + (i + 1) + '번에 보관했어요.')
    }
    if (pinned[i])
      ask(
        '책갈피 바꾸기',
        i + 1 + '번의 ' + stamp(pinned[i]) + '을 지금 장면으로 바꿉니다.',
        pin,
        '덮어쓰기',
      )
    else pin()
  }
  const list = pinned
    .map((v, i) => {
      const q = i + 1 + '번'
      return (
        '<div class="bookmark">' +
        (v
          ? '<b>' +
            q +
            '　' +
            stamp(v) +
            '</b><small>' +
            summaryOf(v) +
            ' · ' +
            v.현금.toLocaleString('ko-KR') +
            '만</small>'
          : '<b>' + q + '　빈 책갈피</b>') +
        row(
          (can ? btn(v ? '지금으로 변경' : '여기에 보관', () => keep(i), v ? 'pale' : 'mint') : '') +
            (v ? btn('여기서 계속', () => returnTo(v), 'gold') : ''),
        ) +
        '</div>'
      )
    })
    .join('')
  modal(
    '우리 집 책갈피',
    (info ? noteBox(info, 'tip') : '') +
      noteBox(
        can
          ? '지금 수첩을 복사해 두세요. 나중에 이 달부터 같은 아이와 다른 선택을 할 수 있어요.'
          : '가족 달력, 일상 사건, 원서 접수 또는 마지막 가족회의에서 새 책갈피를 남길 수 있어요.',
        'post',
      ) +
      list +
      (previous
        ? btn(
            '직전 수첩으로 돌아가기 <small>' +
              stamp(previous) +
              ' · ' +
              summaryOf(previous) +
              '</small>',
            () => returnTo(previous),
            'wide',
          )
        : '') +
      '<p class="sub">기기에 저장된 세 칸은 새 가족을 시작해도 남습니다. 자동 저장을 바꿀 때 직전 수첩 한 권도 따로 남겨요. 브라우저 데이터를 지우면 사라집니다.</p>',
  )
}
function lineage(r) {
  const o = r.origin
  return o
    ? o.name +
        ' · ' +
        (o.family.mom ? '엄마' : '아빠') +
        ' · ' +
        presets[o.family.diff].name +
        ' · ' +
        (o.rewind ? o.rewind + '부터' : '첫 달부터')
    : '이전 기록'
}
function sameBeginning(a, b) {
  return (
    a.origin &&
    b.origin &&
    a.origin.seed === b.origin.seed &&
    ['girl', 'mom', 'diff'].every((k) => a.origin.family[k] === b.origin.family[k])
  )
}
// 실제로 두 번 플레이한 사례는 사용자 앨범과 구별한다. 관람만 할 때는 아무것도 저장하지 않는다.
function springIntro() {
  const bookmark = springBookmark()
  const own = read(archiveKey, []).filter((r) => sameBeginning(r, springStories[0]))
  modal(
    '고2 3월의 갈림길',
    noteBox(
      '<b>서윤 · 아빠 · 중급</b><br>' +
        bookmark.school +
        ' 2학년, 새 반에 들어간 첫 달입니다. 초3부터 함께 보낸 여덟 해가 냉장고에 남아 있어요.',
      'tip',
    ) +
      noteBox(
        '“아빠, ' +
          wantedLine(bookmark) +
          '”<br><br>과외 선생님은 이번 학기부터 복습을 늘려도 좋겠다고 합니다. 엄마가 메모를 남겼어요. “' +
          partnerLine(bookmark) +
          '” 오늘 저녁은 어떻게 보낼까요?',
        'post',
      ) +
      childStats(bookmark) +
      '<p class="sub">고3 졸업까지 24개월. 이전 성적과 가족의 약속이 이어집니다. 원하는 진학과 진로를 직접 고르세요. 재수와 비진학도 열려 있습니다.</p>' +
      btn('내가 고2부터 해 보기', () => returnTo(bookmark), 'gold primary wide') +
      '<hr><b>결말을 먼저 봐도 괜찮다면</b><p class="sub">같은 날부터 다른 대화 습관으로 끝까지 진행한 게임 기록입니다. 두 편지를 읽고 신뢰·성실·스트레스의 변화를 비교해 보세요.</p>' +
      btn('두 번의 플레이 비교', () => springCompare(), 'mint wide') +
      (own.length
        ? btn('내 졸업 기록과 비교 · ' + own.length + '권', () => springCompare(own[0]), 'wide')
        : '') +
      btn('장면 목록으로', samples, 'text wide'),
  )
}
function springCompare(selected) {
  const own = read(archiveKey, []).filter((r) => sameBeginning(r, springStories[0]))
  const entries = [
    { ...springStories[0], guide: '말 끊지 않기' },
    { ...springStories[1], guide: '다른 집 소식' },
    ...own.map((r, i) => ({ ...r, guide: '내 기록 ' + (own.length - i) })),
  ]
  const index = selected ? entries.findIndex((r) => r.runId === selected.runId) : -1
  compareLetters(entries, index >= 2 ? index : 0, index >= 2 ? 0 : 1)
}
function albumView() {
  const entries = read(archiveKey, [])
  const open = (r, i) =>
    modal(
      '우리 집의 후일담',
      noteBox(lineage(r), 'tip') +
        archiveStory(r) +
        (sameBeginning(r, springStories[0])
          ? btn('고2 갈림길 기록과 비교', () => springCompare(r), 'mint wide')
          : '') +
        (entries.length > 1
          ? btn('두 기록 나란히 보기', () => compareLetters(entries, i), 'mint wide')
          : '') +
        (r.origin ? btn('같은 가족으로 다시 시작', () => returnTo(r.origin, true), 'wide') : '') +
        btn('목록으로', albumView, 'text wide'),
    )
  modal(
    '졸업 앨범',
    entries.length
      ? (entries.length > 1
          ? btn('두 기록 나란히 보기', () => compareLetters(entries, 0), 'mint wide')
          : '') +
          stack(
            entries
              .map((r, i) =>
                btn(
                  '제' +
                    (entries.length - i) +
                    '권　' +
                    r.title +
                    '<small>' +
                    lineage(r) +
                    '<br>' +
                    r.headline +
                    ' · ' +
                    endings[r.tie][0] +
                    '</small>',
                  () => open(r, i),
                  'option',
                ),
              )
              .join(''),
          )
      : '<p>최근 열두 번의 졸업 이야기를 보관해요. 같은 가족으로 두 번 완주하면 서로 다른 선택의 흔적을 나란히 볼 수 있습니다.</p>',
  )
}
function compareLetters(entries, left = 0, right = -1, key = 'trust') {
  const a = entries[left]
  if (right === -1) right = entries.findIndex((r, i) => i !== left && sameBeginning(a, r))
  if (right === -1) right = left === 0 ? 1 : 0
  const b = entries[right]
  if (!a || !b || left === right) return
  const same = sameBeginning(a, b)
  const isSpring = !!a.guide
  const names = {
    trust: '나와 신뢰',
    other: '배우자와 신뢰',
    stress: '스트레스',
    diligence: '성실',
    drive: '열정',
    tired: '피로',
    bond: '부부',
  }
  const selectBook = (id, tag, selected, omit) =>
    select(
      id,
      tag,
      entries.flatMap((r, i) =>
        i === omit
          ? []
          : [[i, r.guide || '제' + (entries.length - i) + '권 · ' + (r.origin?.name || r.title)]],
      ),
      selected,
    )
  const refreshChart = (next) => {
    // 작은 화면에서 지표만 바꿔도 열어 본 표와 읽던 위치는 유지한다.
    const offset = $('pop').scrollTop
    const expanded = Array.from($('inside').querySelectorAll('details'), (el) => el.open)
    compareLetters(entries, left, right, next)
    $('inside')
      .querySelectorAll('details')
      .forEach((el, i) => {
        el.open = expanded[i]
      })
    $('pop').scrollTop = offset
    $('inside').querySelector('button.on')?.focus({ preventScroll: true })
  }
  const changes = Object.entries(names)
    .map(([k, n]) => btn(n, () => refreshChart(k), key === k ? 'on' : ''))
    .join('')
  const overview = (r) =>
    '<div class="comparison">' +
    (r.guide ? '<strong>' + (r === a ? 'A' : 'B') + ' · ' + r.guide + '</strong>' : '') +
    albumImage(r.place) +
    '<b>' +
    r.title +
    '</b><small>' +
    r.headline +
    '</small><strong>' +
    endings[r.tie][0] +
    '</strong><p>' +
    lineage(r) +
    '</p></div>'
  const table = (title, items) =>
    '<table><thead><tr><th>' +
    title +
    '</th><th>A</th><th>B</th></tr></thead><tbody>' +
    items
      .map(
        ([t, x, y]) =>
          '<tr><th>' + t + '</th><td>' + (x ?? '—') + '</td><td>' + (y ?? '—') + '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  const byGrade = Array.from(new Set([...(a.years || []), ...(b.years || [])].map((y) => y.label)))
  const series = byGrade.map((label) => ({
    label,
    a: a.years?.find((y) => y.label === label)?.[key],
    b: b.years?.find((y) => y.label === label)?.[key],
  }))
  const lines = [
    ['a', 'A · ' + (a.guide || '제' + (entries.length - left) + '권'), '#126758', ''],
    ['b', 'B · ' + (b.guide || '제' + (entries.length - right) + '권'), '#904171', '5 3'],
  ]
  const actions = [
    ['들어준 바람', 'pledges'],
    ['지키지 못한 약속', 'broken'],
    ['픽업 횟수', 'rides'],
    ['말 끊지 않기', 'listen'],
    ['다른 집 소식', 'news'],
    ['아이의 제안 수용', 'agreed'],
  ]
  const together = actions
    .map(([label, k]) => [label, a.counts?.[k], b.counts?.[k]])
    .filter(([, x, y]) => x != null || y != null)
  const chart = series.length
    ? '<div class="chips">' +
      changes +
      '</div><h3>학년별 ' +
      names[key] +
      '</h3>' +
      drawHistory(series, lines) +
      '<details><summary>학년별 수치 보기</summary>' +
      table(
        '학년',
        series.map((y) => [y.label, y.a, y.b]),
      ) +
      '</details>'
    : ''
  modal(
    '두 기록 나란히 보기',
    (entries.length > 2
      ? '<div class="two">' +
        selectBook('which-a', '기록 A', left, right) +
        selectBook('which-b', '기록 B', right, left) +
        '</div>'
      : '') +
      noteBox(
        isSpring
          ? '두 완주 사례는 고2 3월부터 대화 습관이 달라졌어요. 같은 원칙으로 공부해도 그날의 몸과 마음에 따라 시간표가 바뀝니다.'
          : same
            ? '같은 아이, 같은 출발이에요. 어느 해부터 두 집의 기억이 달라졌나요?'
            : '서로 다른 가족의 기록입니다. 이름이 같아도 출발점과 성향이 다를 수 있어요.',
        'tip',
      ) +
      '<div class="two">' +
      overview(a) +
      overview(b) +
      '</div>' +
      chart +
      (isSpring
        ? '<details><summary>두 통의 안부 편지</summary>' +
          [a, b]
            .map((r, i) =>
              noteBox(
                '<b>' + (i ? 'B' : 'A') + ' · ' + endings[r.tie][0] + '</b><br>' + endings[r.tie][1],
                'post',
              ),
            )
            .join('') +
          '</details>'
        : '') +
      (together.length ? table('함께 보낸 날들', together) : '') +
      '<p class="sub">그래프는 학년별 월말 평균이에요. 재수는 그해를 보낸 쪽만 표시해요. 진학 학교와 가족의 안부는 별도로 결정됩니다.</p>' +
      (isSpring
        ? btn('고2 3월의 갈림길로', springIntro, 'mint wide')
        : btn('앨범으로', albumView, 'wide')),
  )
  if (entries.length <= 2) return
  $('which-a').onchange = (ev) => compareLetters(entries, +ev.target.value, right, key)
  $('which-b').onchange = (ev) => compareLetters(entries, left, +ev.target.value, key)
}

;
'use strict'
const $ = (id) => document.getElementById(id)
const slot = 'kipsi-diaries-2',
  archiveKey = 'kipsi-album-2'
let s = null,
  setup = { girl: 1, mom: 0, diff: 1 },
  preview = false,
  view = 'start',
  H = [],
  timer = null,
  miniRun = null,
  problem = '',
  locked = false
// 저장 공간이 잠겨도 현재 창을 열어 둔 동안은 홈과 앨범을 오갈 수 있다.
const volatileCopies = new Map()
function read(k, def = null) {
  if (volatileCopies.has(k)) return structuredClone(volatileCopies.get(k))
  try {
    return JSON.parse(localStorage.getItem(k)) ?? def
  } catch {
    return def
  }
}
function put(k, obj) {
  try {
    localStorage.setItem(k, JSON.stringify(obj))
    volatileCopies.delete(k)
    if (!volatileCopies.size) problem = ''
  } catch {
    volatileCopies.set(k, structuredClone(obj))
    problem =
      '이 브라우저의 저장이 제한됐어요. 창을 닫거나 새로고침하면 일부 진행 내용이 사라질 수 있어요.'
  }
}
function save() {
  if (!preview && s && view !== 'start') put(slot, s)
}
function btn(text, fn, cls = '', disabled = false, title = '') {
  const n = H.push(fn) - 1
  return `<button type="button" data-click="${n}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${text}</button>`
}
function select(key, name, values, current) {
  return `<label>${name}<select id="${key}">${values
    .map((v, i) => {
      const [num, title] = Array.isArray(v) ? v : [i, v]
      return (
        '<option value="' + num + '" ' + (num === current ? 'selected' : '') + '>' + title + '</option>'
      )
    })
    .join('')}</select></label>`
}
const noteBox = (v, cls = 'note') => `<div class="${cls}">${v}</div>`
const stack = (text) => '<div class="stack">' + text + '</div>'
const row = (text) => '<div class="row">' + text + '</div>'
const times = (v) => (v > 0 ? '+' : '') + round(v)
const diff = (v) => '<b class="' + (v >= 0 ? 'positive' : 'negative') + '">' + times(v) + '</b>'
const field = (name, content) => `<div class="space"><span>${name}</span><b>${content}</b></div>`
function header(tag, title) {
  return '<div class="tag">' + tag + '</div><h1>' + title + '</h1>'
}
function compactEffects(str) {
  return (
    str
      ?.replaceAll('기분', '열정')
      .replaceAll('수리', '수학')
      .replaceAll('언어', '국어')
      .replaceAll('탐구', '과학')
      .replace(
        /([가-힣]+)([+-]\d+)/g,
        (_, k, v) => k + ' ' + v + (k === '현금' ? '만' : k.endsWith('시간') ? 'h' : ''),
      ) || ''
  )
}
function resetView(type = 'game', top = true) {
  H = []
  view = type
  clearInterval(timer)
  timer = null
  if ($('pop').open) $('pop').close()
  $('paper').className = ''
  if (top) window.scrollTo(0, 0)
}
function write(html) {
  $('paper').innerHTML = html
}
function modal(title, body) {
  $('inside').innerHTML =
    '<div class="space"><h2>' + title + '</h2>' + btn('닫기', () => setClose(), 'icon') + '</div>' + body
  if (!$('pop').open) $('pop').showModal()
  miniRun?.clock?.sync()
  $('pop').scrollTop = 0
}
function setClose() {
  if ($('pop').open) $('pop').close()
}
function ask(title, text, fn, ok = '확인') {
  modal(
    title,
    '<p>' +
      text +
      '</p>' +
      row(
        btn('취소', setClose) +
          btn(
            ok,
            () => {
              setClose()
              fn()
            },
            'gold',
          ),
      ),
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-click]')
  if (!b || b.disabled || locked || !b.isConnected) return
  const handle = H[+b.dataset.click]
  if (!handle) return
  locked = true
  try {
    handle()
    if (!b.isConnected && view !== 'race') chime([520])
  } finally {
    locked = false
  }
})
function meter(label, n, shade = '') {
  return `<div>${label} <b>${Math.round(n)}</b><div class="meter"><span class="${shade}" style="width:${limit(n)}%"></span></div></div>`
}
const familyIndicators = [
  ['열정', '열정', 'sun'],
  ['피로', '피로', 'hot'],
  ['스트레스', '스트레스', 'hot'],
  ['신뢰', '신뢰'],
  ['성실', '성실'],
  ['체력', '내 기력', 'cool'],
  ['배우자', '배우자 기력', 'cool'],
  ['부부', '부부', 'sun'],
]
function childStats(values = s) {
  return (
    '<div class="stats">' +
    familyIndicators
      .map(([k, label, shade]) => meter(k === '배우자' ? '배우자' : label, values[k], shade))
      .join('') +
    '</div>'
  )
}
// 달력을 넘기면 다음 달의 돌봄·약속이 먼저 적용된다. 지난달 보고서에는 실행 직후의 값만 남긴다.
function planSnapshot() {
  return Object.fromEntries([...familyIndicators.map(([key]) => [key, s[key]]), ['현금', s.현금]])
}
function planChanges(before, after) {
  return familyIndicators
    .flatMap(([key, label]) => {
      const difference = Math.round(after[key]) - Math.round(before[key])
      return difference ? [(label + ' ' + times(difference)).replaceAll(' ', '\u00a0')] : []
    })
    .join(' · ')
}
function familyLog() {
  if (!s) return
  const members = parents(s)
  const hist = s.log
    .map(
      (v) =>
        `<div class="entry">${albumImage(v.place)}<div><small>${v.stamp}</small><br><b>${v.title}</b><p>${v.body}</p></div></div>`,
    )
    .join('')
  const memories = s.album
    .slice()
    .reverse()
    .map(
      (v) =>
        `<div class="entry">${albumImage(v.place)}<div><small>${v.stamp}</small><br><b>${v.title}</b><p>${v.body}</p></div></div>`,
    )
    .join('')
  const route = roadmap(s)
  const traits =
    '<div class="stats3">' +
    skills.map((k) => meter(k, s[k])).join('') +
    meter('집중', s.집중) +
    meter('자율', s.자율) +
    meter('또래 관계', s.친구) +
    meter('행운', s.행운, 'sun') +
    meter('예민함', s.예민, 'hot') +
    meter(members[1] + '와 신뢰', s.다른신뢰) +
    '</div>'
  modal(
    s.name + '의 가족 수첩',
    noteBox(
      stamp(s) +
        ' · ' +
        towns[s.area][0] +
        ' · ' +
        (s.school || '가족 달력') +
        '<br>요즘 관심은 ' +
        trackText(s) +
        '<br>들어준 바람 ' +
        s.pledges +
        '회 · 지키지 못한 약속 ' +
        s.broken +
        '회',
      'tip',
    ) +
      (preview ? '' : btn('책갈피 보관과 불러오기', bookmarks, 'mint wide')) +
      childStats() +
      yearChart(schoolYears(s)) +
      receiptBook(s) +
      '<hr>' +
      traits +
      '<p class="sub">내 기력과 배우자는 두 보호자의 체력입니다. 신뢰는 나와 아이의 관계예요. 수치는 이 게임 안에서만 쓰는 지표입니다.</p>' +
      (year(s) >= 7
        ? noteBox(
            `<b>${route.hint}</b><br>교과 기록 ${route.내신} · 학종 준비 ${route.학종} · ${route.ready ? '모평 흐름' : '실전 예상'} ${route.정시}<br>학점 ${s.credits} / 192 · ${s.subjects.map((i) => menus[i].name).join(', ') || '공통과목'}<br><small>가상 준비도입니다. 모평은 최근 2회까지 반영합니다.</small>`,
          )
        : '') +
      '<details><summary>냉장고에 붙인 자석</summary>' +
      keepsakesPanel(s.keepsakes) +
      '</details>' +
      districtBox(s) +
      '<details><summary>가계 기록과 월 지출</summary>' +
      finance(s) +
      '</details><details><summary>학교 · 성적표 · 모의평가</summary>' +
      reportCards() +
      '</details><details open><summary>앨범에 남은 날들　' +
      s.album.length +
      '</summary>' +
      (memories || '기억에 남을 날이 여기에 쌓입니다.') +
      '</details><details><summary>최근 가족 일지</summary>' +
      hist +
      '</details>',
  )
}
function finance(z) {
  const b = budget(z),
    flow = monthlyCash(z, b)
  const recent = z.history
    .filter((r) => Number.isFinite(r.cash))
    .slice(-12)
    .reverse()
  const won = (v) => v.toLocaleString('ko-KR') + '만'
  const record = recent.length
    ? '<details class="cashHistory"><summary>지난 ' +
      recent.length +
      '개월 통장 · 만 원</summary>' +
      '<p class="small">수지는 월초에서 월말까지 실제로 변한 금액이에요. 수업료는 매월 낸 수업과 재수 비용만 따로 적었어요.</p>' +
      '<table><thead><tr><th>기간</th><th>수업료</th><th>수지</th><th>잔액</th></tr></thead><tbody>' +
      recent
        .map(
          (r) =>
            `<tr><td>${stamp(r)}</td><td>${r.tuition}</td><td>${diff(r.change)}</td><td>${r.cash.toLocaleString('ko-KR')}</td></tr>`,
        )
        .join('') +
      '</tbody></table></details>'
    : ''
  const current = field('지금 잔액', won(z.현금))
  const final = year(z) >= 9 && month(z) === 2
  const monthEntries = final
    ? current +
      '<p class="small">2월은 가족회의와 등록만 남았어요. 급여와 생활비 정산은 지난달에 끝났습니다.</p>'
    : field('월초 잔액', won(flow.start)) +
      (flow.paid ? field('이미 받은 부업비', times(flow.paid) + '만') : '') +
      (flow.other ? field('사건·이사 등 변동', times(flow.other) + '만') : '') +
      current +
      '<hr>' +
      field(parents(z)[0] + ' 급여', '+' + won(z.salary[0])) +
      field(parents(z)[1] + ' 급여와 수당', '+' + won(z.salary[1] + z.partner.money)) +
      field('정기 생활비', '−' + won(b.fixed)) +
      field('주거·대출 원리금', '−' + won(flow.housing)) +
      field('수업 · 재수 추가비', '−' + won(flow.tuition)) +
      field('이동 · 여가', '−' + won(flow.rides)) +
      field('월말에 들어오고 나갈 돈', diff(b.net) + '만') +
      '<hr>' +
      field('한 달 전체 수지', diff(flow.change) + '만') +
      field('예상 잔액', won(flow.end)) +
      (b.blocked ? '<p class="negative">일정 조정 전의 예상 금액이에요.</p>' : '') +
      (flow.end < 0
        ? '<p class="negative">예상 부족분 ' +
          won(-flow.end) +
          ' 원이 다음 달로 넘어가요. 교내 수업·쉬어 가기와 저녁 부업을 살펴보세요.</p>'
        : '')
  return (
    '<div class="note ledger">' +
    monthEntries +
    '<hr>' +
    field('보증금 / 남은 대출', won(z.보증금) + ' / ' + won(z.debt)) +
    (year(z) === 0 ? field('방과후 이용권 잔액', remainingCare(z) + '만') : '') +
    field('현재 순자산', won(z.현금 + z.보증금 - z.debt)) +
    '<p class="sub">부업·사건·이사비는 선택한 날에 반영됩니다. 대출 이자는 월 0.4%, 원금 상환은 월 최대 20만 원입니다.</p></div>' +
    record
  )
}
function reportCards() {
  return (
    s.academic
      .map(
        (v, i) =>
          '<details><summary>고' +
          (Math.floor(i / 2) + 1) +
          ' · ' +
          ((i % 2) + 1) +
          '학기　' +
          v.score +
          '점</summary>' +
          termTable(v) +
          '</details>',
      )
      .join('') +
    [...(s.lastMock || []), ...s.mock]
      .map((t) =>
        noteBox(
          (t.turn >= 120 ? '재수' : '고3') + ' ' + (((t.turn + 2) % 12) + 1) + '월 모평' + scoreTable(t),
        ),
      )
      .join('') +
    (s.lastExam
      ? noteBox('고3 수능 · ' + weatherDB[s.lastExam.type].name + scoreTable(s.lastExam))
      : '') +
    (s.sat && month(s) !== 11 ? scoreTable(s.sat) : '') +
    (!s.academic.length ? '고등학교 진학 뒤 기록이 열립니다.' : '')
  )
}
function help() {
  modal(
    '우리 집 달력 쓰는 법',
    `<div class="note"><b>한 달에 내 행동 세 번</b><p>먼저 아이의 쪽지와 배우자 일정을 살피세요. 부모 행동은 선택한 즉시 반영되고, 수업과 돌봄은 월말에 정산해요. 바빠도 세 칸을 다 채울 필요는 없어요.</p><b>시간은 어떻게 읽나요?</b><p>정규 수업과 일상에 필요한 시간을 제외한 월별 여유분입니다. 학교·학원 이동, 수업, 복습, 돌봄, 취미를 여기에서 씁니다. 부모와 아이의 시간은 따로 계산해요.</p><b>빠르게 진행하기</b><p>‘월말 결산만 한 줄로 보기’를 켜면 한 달씩 살면서 지난달 결과를 다음 달력과 수첩에서 읽어요. ‘다음 사건까지’는 같은 계획을 최대 네 달 반복하되 약속, 사건, 과로와 예산 부족 앞에서 멈춰요.</p><b>같은 아이의 다른 봄</b><p>수첩에서 책갈피를 꽂으면 그 달부터 다시 선택할 수 있어요. 두 번 졸업하면 앨범에서 학년별 변화와 편지를 나란히 봅니다.</p><b>아이와 대화하기</b><p>같은 말도 다르게 받아들여요. 피곤한 아이는 먼저 쉬고 싶어 합니다. 미룬 약속은 다음 달에 돌아옵니다. 성적이나 대학이 부모와의 관계를 직접 바꾸지는 않아요.</p><b>학교와 입시</b><p>가상 연도의 일반고와 일반대 진학을 다뤄요. 2028학년도 주요 원칙을 바탕으로 전형을 줄였습니다. 대학과 학교, 지명, 합격선, 생활비, 확률은 창작이며 실제 지원을 예측할 수 없습니다.</p><b>저장</b><p>기기와 브라우저에 한 가족을 자동 저장합니다. 체험은 본편을 덮지 않아요. 진행 중인 미니게임을 다시 열면 해당 판 안내에서 재개합니다. 소리는 기본으로 꺼져 있어요.</p></div><details><summary>만든 방식 · 글꼴</summary><p>독자적인 도트 원화, 캔버스 효과, 합성음으로 만든 play land 게임입니다. 배경과 초상은 생성 도구로 제작했습니다. 조사 출처는 개발 문서에 있습니다.</p><small>Galmuri © 2019–2025 Lee Minseo (quiple@quiple.dev) · SIL OFL 1.1</small></details>`,
  )
}
function goHome() {
  save()
  home()
}
function soundToggle() {
  hasSound = !hasSound
  put('k-sound', hasSound)
  if (hasSound) chime([523, 659, 784])
  $('sound-toggle').textContent = hasSound ? '소리 켬' : '소리 끔'
}
function navBar() {
  const sound = btn(
    '<span id="sound-toggle">' + (hasSound ? '소리 켬' : '소리 끔') + '</span>',
    soundToggle,
  )
  $('nav').innerHTML =
    (view === 'start'
      ? btn('하는 법', help)
      : btn('수첩', familyLog) + btn(preview ? '체험 종료' : '저장·홈', goHome)) + sound
  $('foot').innerHTML =
    '<span>' +
    (problem ||
      (preview
        ? s?.sample === 'letters'
          ? '결말 비교용 가상 기록 · 저장하지 않음'
          : '한 장면 미리보기 · 본편 저장과 별개'
        : view === 'start'
          ? 'PLAY LAND　 /　두 번째 봄'
          : '이 기기에 자동 저장 · 가상 전형')) +
    '</span>' +
    btn('게임 안내', help)
}
function show(scene, who, line, extra = '', opts = {}) {
  resetView(opts.view || 'game', !opts.still)
  navBar()
  setScene(s, scene)
  $('time').textContent = opts.date || stamp(s)
  $('book').dataset.view = view
  const quick = btn(
    (view === 'plan' ? '달력' : view === 'start' ? '시작 설정' : '선택') + ' ↓',
    () => {
      $('paper').scrollIntoView({ block: 'start' })
      $('paper').focus({ preventScroll: true })
    },
    'jump',
  )
  $('caption').innerHTML = `<div class="capHead">${who} ${quick}</div>${line}`
  $('under').innerHTML = extra
}
function home(still = false) {
  preview = false
  miniRun = null
  s = makeFamily(setup, 2701)
  clearMonth(s)
  const old = read(slot)
  show(
    { place: 0, who: 'all', tag: '우리 집 · 토요일 오후' },
    s.name + ' · ' + familyName(s),
    '“' + parents(s)[0] + ', 나 토요일에 뭐 있는지 기억하지?”',
    '<div class="paperMini small">냉장고에 종이가 두 장 붙었다. 합창단 첫 공연과 회사 대체 근무표. 같은 날, 같은 시간이다.</div>',
    { view: 'start', date: '초3 · 새 학기', still },
  )
  $('under').insertAdjacentHTML(
    'beforeend',
    btn(
      '고2부터 시작하기　·　서윤과 아빠<small>졸업까지 24개월　/　두 번의 플레이 비교</small>',
      springIntro,
      'wide',
    ),
  )
  const choice = (key, arr) =>
    row(
      arr
        .map((name, i) =>
          btn(
            name,
            () => {
              setup[key] = i
              home(true)
              $('paper')
                .querySelector('[data-setup="' + key + i + '"]')
                ?.focus({ preventScroll: true })
            },
            setup[key] === i ? 'on' : '',
          ).replace(
            '<button ',
            '<button data-setup="' + key + i + '" aria-pressed="' + (setup[key] === i) + '" ',
          ),
        )
        .join(''),
    )
  const d = presets[setup.diff]
  write(
    header('새 가족 수첩　/　3월', '우리 집에 온 열 번의 봄') +
      (old?.version === 2
        ? btn(
            '이어하기　·　' + old.name + ' ' + stamp(old) + (old.end ? ' 후일담' : ''),
            () => {
              s = old
              view = 'game'
              render()
            },
            'mint wide',
          )
        : '') +
      '<div class="two"><div><div class="subhead">아이</div>' +
      choice('girl', ['아들', '딸']) +
      '</div><div><div class="subhead">내 역할</div>' +
      choice('mom', ['아빠', '엄마']) +
      '</div></div><div class="subhead">살림 난이도</div>' +
      choice(
        'diff',
        presets.map((v) => v.name),
      ) +
      noteBox(
        '<b>' +
          d.tag +
          '</b>　' +
          towns[d.area][0] +
          '<br>월수입 ' +
          sum(d.salary) +
          '만 · 시작 현금 ' +
          d.bank.toLocaleString('ko-KR') +
          '만<br><small>한 달 한 턴 · 초3부터 고3, 원하면 재수까지</small>',
        'post',
      ) +
      stack(
        btn('우리 가족 시작', () => launch(false), 'gold primary') +
          btn('어떤 집에서 시작할까?　무작위', () => launch(true), 'pale'),
      ) +
      '<hr>' +
      row(
        btn('한 장면 먼저', samples, 'deep') +
          btn('졸업 앨범　' + read(archiveKey, []).length, albumView, 'deep'),
      ) +
      (old || read(bookmarkKey)?.some(Boolean)
        ? btn('책갈피 · 다른 달부터 이어하기', bookmarks, 'text wide')
        : ''),
  )
}
function launch(random) {
  const run = () => {
    const old = read(slot)
    if (old) put(previousKey, old)
    preview = false
    view = 'game'
    s = makeFamily({ ...setup, random }, Math.floor(Math.random() * 4294967296))
    issueMonth(s)
    chime([392, 494, 588, 784], true)
    render()
  }
  if (read(slot))
    ask(
      '새 수첩을 쓸까요?',
      '진행 중인 가족 한 칸을 새 가족으로 바꿉니다. 완성된 졸업 앨범은 남습니다.',
      run,
      '새로 시작',
    )
  else run()
}
const samplesList = [
  ['첫 공연과 대체 근무', 0, 'intro'],
  ['화요일의 돌봄', 1, 'care'],
  ['아이의 반대 제안', 92, 'pushback'],
  ['과외 첫날', 13, 'tutor'],
  ['피부과와 학원', 52, 'acne'],
  ['선생님의 전화', 66, 'smoke'],
  ['첫사랑의 약속', 61, 'crush'],
  ['학교가 달라진 첫사랑', 91, 'lateTrain'],
  ['식탁에서 한 약속', 74, 'myStory'],
  ['점심 방송의 7초', 55, 'radioDay'],
  ['부부의 저녁 당번', 69, 'spat'],
  ['수행평가 실험실', 87, 'experiment'],
  ['간식과 학원 픽업', 79, 'route'],
  ['방학과 어학연수', 64, 'holiday'],
  ['배우자가 들은 정보', 87, 'lead'],
  ['단톡방 팩트 체크', 113, 'notice'],
  ['현강 광클', 101, 'rush'],
  ['수능 전 기도', 115, 'pray'],
  ['수능 마지막 12분', 116, 'exam'],
  ['원서 마감 연습', 114, 'deadline'],
  ['수시 6장부터 졸업까지', 114, 'apply'],
  ['정시 의예과 면접', 118, 'winterStage'],
]
function samples() {
  modal(
    '한 장면 먼저',
    '<p class="small">선택한 가족으로 한 장면을 체험합니다. 첫사랑과 병원 이야기 등은 다음 장면도 미리 볼 수 있어요.</p><div class="two">' +
      samplesList.map(([name, turn, k]) => btn(name, () => sample(k, turn), '')).join('') +
      '</div><hr>' +
      btn('고2 3월의 갈림길 · 직접 이어 하기', springIntro, 'gold wide') +
      btn('결말 비교 · 같은 의예과, 다른 편지', examples, 'mint wide'),
  )
}
function sample(k, turn) {
  setClose()
  preview = true
  view = 'game'
  s = makeFamily(setup, Math.floor(Math.random() * 4294967296))
  s.turn = turn
  s.sample = k
  if (turn >= 84) {
    s.recommendations = ['영세대', '고람대']
    s.school = towns[s.area][5][0]
    s.schoolArea = s.area
    skills.forEach((x, i) => (s[x] = [84, 90, 87, 81, 91, 86][i]))
    s.subjects = [2, 6]
    s.성실 = 80
    s.자율 = 74
    s.집중 = 75
    s.portfolio = 5
    s.examPractice = 3
    if (turn >= 114) {
      for (const t of [88, 93, 100, 105, 112]) {
        s.turn = t
        recordTerm(s)
      }
      s.turn = 113
      mockTest(s)
      s.turn = turn
    }
  }
  // 장면 체험은 현재 집에서 중학교 입학 때부터 계속 거주한 가상 가족을 사용한다.
  if (turn >= 48) {
    for (s.turn = 48; s.turn < turn; s.turn++) recordLocation(s)
    s.turn = turn
  }
  if (k === 'acne' || k === 'route') s.plan.lesson = 1
  clearMonth(s)
  if (k === 'pushback') {
    s.피로 = 82
    s.스트레스 = 74
    s.plan = { ...s.plan, pace: 2, lesson: 2, hobby: 6 }
    s.wish = 0
  }
  if (k === 'intro') issueMonth(s)
  else if (k === 'apply') s.queue.push({ kind: 'apply' })
  else if (k === 'deadline') s.queue.push(submissionPractice(s, false))
  else if (k === 'winterStage') {
    s.turn = 117
    recordTerm(s)
    s.turn = turn
    s.admission = '정시'
    s.regular = [1]
    s.winterFreeze = { 1: { type: '단계형', invited: true, test: 94, file: 88, threshold: 89 } }
    queueKey(s, k)
  } else if (k === 'lead') s.queue.push(dynamicArticle(s))
  else if (k === 'notice') return takeAction(actions.find((a) => a.key === 'verify'))
  else queueKey(s, k)
  render()
}
function finishSample() {
  show(
    { place: 6, who: 'self', mood: 'cheer' },
    '한 장면의 끝',
    '이 결정은 본편의 가족 기록에는 남지 않습니다.',
  )
  write(
    header('한 장면 먼저', '이번에 함께한 일들') +
      s.log
        .slice(0, 4)
        .map((v) => noteBox('<b>' + v.title + '</b><br>' + v.body))
        .join('') +
      row(btn('다른 장면', samples, 'mint') + btn('처음으로', home, 'gold')),
  )
}
function done(front) {
  s.queue.shift()
  if (front) s.queue.unshift(typeof front === 'string' ? { kind: front } : front)
  s.activity = null
  miniRun = null
  render()
}
function complete(
  title,
  body,
  fx = '',
  scene = { place: 0, who: 'self' },
  next = null,
  saveNote = true,
) {
  if (saveNote) note(s, title, body, scene.place || 0)
  if (next) s.queue.splice(1, 0, typeof next === 'string' ? { kind: next } : next)
  s.queue[0] = { kind: 'receipt', title, body, fx, scene }
  render()
}
function render() {
  if (view === 'start') view = 'game'
  save()
  if (s.end) return endingView()
  let item = s.queue[0]
  if (!item && preview && s.sample !== 'apply') {
    if (s.due.length) {
      s.turn = s.due[0].turn
      clearMonth(s)
      item = s.due.shift()
      if (item.id === 'dateResolve') item.id = roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay'
      s.queue.push(item)
    } else if (s.holiday && s.holiday.turn > s.turn) {
      s.turn++
      clearMonth(s)
      item = { kind: 'holidayResult' }
      s.queue.push(item)
    } else return finishSample()
  }
  if (!item) return planner()
  const views = {
    boxes: boxesView,
    notice: verificationView,
    deadline: deadlineView,
    care: careView,
    winterStage: winterStageView,
    pushback: offerView,
    keep: keepView,
    event: eventView,
    receipt: receiptView,
    holiday: holidayView,
    holidayResult: holidayResult,
    dream: dreamView,
    school: schoolView,
    placement: placementView,
    course: courseView,
    term: termView,
    mock: mockView,
    apply: applyView,
    regular: regularView,
    exam: examView,
    decisions: decisionsView,
    end: endChoice,
    retake: retakeView,
    clash: clashView,
    additional: additionalView,
    recommend: recommendView,
    audition: auditionView,
    shortlist: shortlistView,
    pray: prayView,
    clinic: clinicView,
    talk: talkView,
    route: routeView,
    rubric: rubricView,
    experiment: experimentView,
    rush: rushView,
    interview: interviewView,
    essay: essayView,
    wait: waitView,
  }
  if (!views[item.kind]) throw Error('누락된 장면 ' + item.kind)
  if (item.kind === 'pray' && Number.isInteger(item.site)) calmView(item.site)
  else views[item.kind](item)
}
function eventView(item) {
  const e = article(s, item)
  show(
    e,
    ['partner', 'parents', 'partnerOnly'].includes(e.who) ? parents(s)[1] : s.name + '의 하루',
    e.text,
    '<div class="paperMini">' + childStats() + '</div>',
  )
  const a = e.options
    .map(([text, fx], i) => {
      const costs = fx.match(/현금-\d+|부모시간\+\d+|시간\+\d+/g) || []
      const spend = Number(fx.match(/현금-(\d+)/)?.[1] || 0)
      return btn(
        text + (costs.length ? '<small>' + compactEffects(costs.join('　')) + '</small>' : ''),
        () => {
          const reply = chooseArticle(s, item, i)
          if (!reply) return
          const mood =
            e.mood === 'shy' && item.id !== 'dateExam'
              ? 'shy'
              : /스트레스\+[4-9]/.test(reply.effect)
                ? 'quiet'
                : e.mood === 'quiet'
                  ? 'kids'
                  : /열정\+|친구\+/.test(reply.effect)
                    ? 'cheer'
                    : e.mood
          complete(
            e.title,
            reply.body,
            reply.effect,
            { ...e, mood, upset: false },
            item.id === 'tutor2' ? 'boxes' : null,
            false,
          )
        },
        'option',
        (item.id === 'loan' && i === 0 && s.현금 < 80) ||
          (spend > 0 && spend > s.현금 && e.options.some((a) => !a[1].includes('현금-'))),
      )
    })
    .join('')
  const verify = actions.find((a) => a.key === 'verify')
  const check =
    item.source === 'tip'
      ? s.flags.checked >= s.turn
        ? noteBox('최근 공고와 날짜를 대조했어요.', 'tip')
        : btn(
            '결정 전 공고 확인 · 부모 행동 1회 / 3h',
            () => takeAction(verify),
            'text wide',
            !!actionReason(s, verify),
          )
      : ''
  write(
    header(
      item.source === 'tip' ? '가족 대화방　/　들어온 소식' : stamp(s) + '　/　오늘의 일',
      e.title,
    ) +
      stack(a) +
      check +
      '<hr>' +
      balanceLine(),
  )
}
function balanceLine(amount = s.현금) {
  return (
    '<div class="space small"><span>가족 통장</span><b>' +
    amount.toLocaleString('ko-KR') +
    '만 원</b></div>'
  )
}
function receiptView(item) {
  show(
    item.scene,
    '그날의 기억',
    item.body,
    '<div class="paperMini">' + childStats(item.snapshot) + '</div>',
    {
      date: item.period,
    },
  )
  write(
    header(item.period || stamp(s), item.title) +
      (item.fx ? noteBox(compactEffects(item.fx), 'tip') : '') +
      (item.changes ? noteBox('<b>계획을 실행한 뒤</b><br>' + item.changes, 'note') : '') +
      balanceLine(item.snapshot?.현금) +
      btn(
        s.queue.length > 1
          ? '다음 이야기'
          : preview && s.sample !== 'apply'
            ? '계속 보기'
            : '이번 달 계획',
        () => done(),
        'gold primary wide',
      ),
  )
}

// 냉장고 달력. 조절한 값은 미리보기로, 부모 행동은 즉시 반영한다.
function placeForPlan(b) {
  if (s.plan.lesson === 2) return { place: 10, who: 'tutor', mood: 'focus' }
  if (b.boarding) return { place: 17, who: 'child', mood: 'focus' }
  if (b.travel && s.plan.drive === 0) return { place: 7, who: 'self' }
  if (s.plan.lesson === 3) return { place: 29, who: 'child', mood: 'focus' }
  if (s.holiday?.turn === s.turn) return { place: vacationTypes[s.holiday.kind].place, who: 'self' }
  if (s.flags.dateUntil >= s.turn && s.wish === 1) return { place: 1, who: 'child', mood: 'shy' }
  if (s.피로 > 65) return { place: 1, who: 'self', mood: 'quiet' }
  return {
    place: [21, 0, 1, 21, 6, 0][s.turn % 6],
    who: year(s) > 8 ? 'self' : 'all',
    mood: s.열정 > 84 ? 'cheer' : 'kids',
  }
}
function familyAgenda() {
  const next = comingUp(s)
  if (!next.length) return ''
  const summary = next[0]
  const items = next
    .map(
      (d) =>
        '<p><b>' +
        d.month +
        '</b><br>' +
        d.entries.map(([what, how]) => '<strong>' + what + '</strong> · ' + how).join('<br>') +
        '</p>',
    )
    .join('')
  return (
    '<details class="ahead"' +
    (agendaOpen ? ' open' : '') +
    '><summary>다가올 ' +
    summary.month +
    '　' +
    summary.entries.map(([name]) => name).join(' · ') +
    '</summary><div>' +
    items +
    '<small>게임 속 학교 일정입니다. 지원·합격 여부에 따라 다음 일정이 달라져요.</small></div></details>'
  )
}
let agendaOpen = false
function planner(still = false) {
  agendaOpen = still && !!document.querySelector('#paper details.ahead[open]')
  const b = planPreview(s),
    p = s.plan,
    f = parents(s)
  const quote = wantedLine(s)
  const pledge = s.pledge?.turn === s.turn
  show(
    placeForPlan(b),
    s.name + (pledge ? ' · 지난달 약속' : '의 쪽지'),
    '“' + quote + '”' + '<br><small>' + f[1] + '　' + partnerLine(s) + '</small>',
    '<div class="paperMini">' + childStats() + '</div>',
    { view: 'plan', still },
  )
  $('under').innerHTML +=
    `<div class="space" style="margin-top:10px">${btn('부모 행동　' + s.actions.length + '/3', actionSheet, 'gold')}${btn('이사 · 대출', moveView)}${btn('가계부', () => modal('이번 달 가계부', finance(s)))}</div>`
  $('under').innerHTML += magnetStrip()
  $('time').textContent = stamp(s) + ' · ' + s.현금.toLocaleString('ko-KR') + '만'
  const when = monthInSchool(s)
  const grid =
    '<div id="cal">' +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<span class="' +
        (i < when ? 'done' : i === when ? 'current' : '') +
        '">' +
        (((i + 2) % 12) + 1) +
        '</span>',
    ).join('') +
    '</div>'
  const warning = labelReason(b.blocked)
  if (
    !preview &&
    !warning &&
    s.현금 + b.net >= 0 &&
    s.history.length &&
    !pledge &&
    !s.pledge &&
    p.intent !== 2
  ) {
    const cost = times(b.net) + '만'
    const desc = lessons[p.lesson].name + ' · ' + hobbies[p.hobby][0]
    $('under').insertAdjacentHTML(
      'beforeend',
      '<div class="phonePlan">' +
        btn(
          '지금 일정으로 진행　' + cost + '<small>' + desc + '</small>',
          () => advance(false),
          'phoneGo',
        ) +
        btn(
          '조정하기',
          () => {
            $('paper').scrollIntoView({ block: 'start' })
            $('paper').focus({ preventScroll: true })
          },
          'icon',
        ) +
        '</div>',
    )
  }
  const timesRow = `<div class="stats3"><div>아이 시간<br><b class="${b.margin < 0 ? 'negative' : ''}">${b.childHours} / ${b.capacity}h</b></div><div>나 · ${f[0]}<br><b class="${b.spent > b.personalHours ? 'negative' : ''}">${b.spent} / ${b.personalHours}h</b></div><div>배우자 · ${f[1]}<br><b class="${b.shared > s.partner.hours ? 'negative' : ''}">${b.shared} / ${s.partner.hours}h</b></div></div>`
  const calendar = `<div class="space"><span class="tag">${stamp(s)}　/　가족 달력</span><small>${towns[s.area][0]} ${s.school || ''}</small></div>${grid}`
  const lessonsList = availableClasses(s).map((i) => [
    i,
    lessons[i].name + ' ' + (b.boarding ? 0 : lessons[i].cost) + '만',
  ])
  const planFields =
    '<div class="two">' +
    select(
      'subject',
      '집중할 과목',
      skills.map((k) => k + '　' + Math.round(s[k])),
      p.subject,
    ) +
    select('lesson', '배우는 곳', lessonsList, p.lesson) +
    select('pace', '복습 분량', ['가볍게', '평소대로', '집중해서'], p.pace) +
    select(
      'drive',
      '학원 이동',
      [f[0] + ' 픽업', f[1] + ' 픽업', year(s) < 4 ? '셔틀' : '셔틀·버스', '교대 당번표'],
      p.drive,
    ) +
    '</div>'
  const duty = b.travel
    ? btn(p.drive === 3 ? '교대 중 · 주별 당번 바꾸기' : '한 달을 네 주로 나눠 맡기', shiftPanel, 'text')
    : ''
  const hob =
    `<div class="subhead">아이의 시간 <small>${b.honor ? '♥ 이번 달 바람과 같아요' : b.missed ? '지난달 미룬 약속이에요' : b.defer ? '다음 달에 다시 약속해요' : '바람은 ' + hobbies[s.wish][0]}</small></div>` +
    '<div class="two">' +
    select(
      'hobby',
      '실제 일정',
      hobbies.map((h) => h[0] + ' ' + h[1] + '만'),
      p.hobby,
    ) +
    (b.honor
      ? '<span class="tip" style="margin:0;align-self:end">함께 정한 약속</span>'
      : row(
          btn(
            '들어주기',
            () => {
              p.hobby = s.wish
              p.intent = 1
              save()
              planner(true)
            },
            'icon mint',
          ) +
            btn(
              b.defer ? '약속 취소' : '다음 달',
              () => {
                p.intent = b.defer ? 0 : 2
                save()
                planner(true)
              },
              'icon',
              !!pledge,
            ),
        )) +
    '</div>'
  const forecast = noteBox(
    timesRow +
      `<div class="sub">한 달 등하교 ${b.school}h · 수업 이동 ${b.travel}h · ${s.partner.label}</div>
 <div class="space"><span>피로 ${times(estimateTired(s, b, p))} · 열정 ${times(b.spirit)}</span><span>월말 예상 ${diff(b.net)}만</span></div><div class="sub">스트레스 ${times(b.tension - (s.partner.label === '아이와 대화' ? 2 : 0))} · 내 기력 ${times(b.energy)} · 배우자 ${times(b.partnerEnergy)}</div>`,
  )
  const shortage =
    !warning && s.현금 + b.net < 0
      ? noteBox(
          '월말에 ' +
            (-(s.현금 + b.net)).toLocaleString('ko-KR') +
            '만 원이 부족해요. 적자는 다음 달로 넘어갑니다. 가계부에서 내역을 확인하세요.',
          'alert',
        )
      : ''
  const reason = warning
    ? noteBox(
        warning +
          btn(
            '무리 없는 일정으로',
            () => {
              safePlan(s)
              save()
              planner(true)
            },
            'text',
          ),
        'alert',
      )
    : ''
  const noteLine = s.notes.length ? noteBox(s.notes.join('<br>'), 'post') : ''
  write(
    calendar +
      familyAgenda() +
      planFields +
      duty +
      hob +
      forecast +
      shortage +
      reason +
      row(
        btn('한 달 살기', () => advance(false), 'gold primary', !!warning) +
          btn('다음 사건까지', () => advance(true), 'mint', !!warning),
      ) +
      (preview
        ? ''
        : '<label class="receiptSwitch"><input type="checkbox" id="short-mode" ' +
          (read('k-quick', false) ? 'checked' : '') +
          '>월말 결산만 한 줄로 보기</label>') +
      noteLine +
      `<details><summary>시간표와 수입 자세히</summary>${field('등하교와 수업 이동', b.school + b.travel + 'h') + field('수업과 복습', Math.round(b.lesson.hours * b.pace) + 'h') + field(b.hobby[0], b.hobby[2] + 'h') + field('사건과 기타 일정', b.childHours - b.school - b.travel - Math.round(b.lesson.hours * b.pace) - b.hobby[2] + 'h')}<small>여유 시간에는 필수 등하교를 포함합니다. 정규 수업 시간과 수면은 제외했어요. 강사와 학원, 게임 속 가격은 가상입니다.</small>${finance(s)}</details>`,
  )
  for (const key of ['lesson', 'subject', 'pace', 'drive', 'hobby']) {
    $(key).onchange = (e) => {
      if (key === 'drive' && +e.target.value === 3) {
        e.target.value = p.drive
        shiftPanel()
        return
      }
      p[key] = +e.target.value
      if (key === 'hobby') p.intent = 0
      save()
      planner(true)
      $(key).focus({ preventScroll: true })
    }
  }
  if ($('short-mode')) $('short-mode').onchange = (e) => put('k-quick', e.target.checked)
  $('pace').disabled = p.lesson === 5
  $('drive').disabled = !b.travel
}
function actionSheet() {
  const behind = s.actions.length
    ? '<small>이번 달　' + s.actions.map((a) => a.label).join(' · ') + '</small>'
    : '<small>세 칸을 다 쓰지 않아도 됩니다. 행동은 즉시 반영돼요.</small>'
  modal(
    parents(s)[0] + '의 저녁　' + s.actions.length + '/3',
    behind +
      noteBox(
        '남은 시간 ' +
          (budget(s).personalHours - budget(s).spent) +
          'h · 기력 ' +
          Math.round(s.체력) +
          ' · 예민함 ' +
          Math.round(s.예민),
        'tip',
      ) +
      '<div class="two">' +
      actions
        .filter((a) => a.key !== 'luck' || (!s.flags.prayerOffered && year(s) >= 9 && month(s) === 10))
        .map((a) => {
          const reason = actionReason(s, a)
          return btn(
            a.label +
              ' · ' +
              (a.key === 'overtime' ? '6~17' : a.hours) +
              'h<small>' +
              (reason || a.desc) +
              '</small>',
            () => {
              if (a.key === 'overtime') jobPanel()
              else if (['success', 'caution'].includes(a.key)) peerPanel(a)
              else takeAction(a)
            },
            'option',
            !!reason,
          )
        })
        .join('') +
      '</div>',
  )
}
function moveView() {
  const d = towns[s.area],
    loanAvailable = s.debt < 2400
  modal(
    '어디에서 살까?',
    balanceLine() +
      districtBox(s) +
      noteBox(
        `현재 ${d[0]} · 보증금 ${s.보증금}만 · 남은 대출 ${s.debt}만<br><small>반환받은 보증금을 더하고 이사비와 새 보증금을 뺍니다. 다른 생활권으로 전입하면 학교 상담 후 전학하는 경우를 가정합니다.</small>`,
      ) +
      towns
        .map(([name, deposit, rent, dist, zone, pair, text], i) => {
          if (i === s.area) return ''
          const opt = relocation(s, i),
            credit = relocation(s, i, true)
          function move(loan) {
            const future = relocationPreview(s, i, loan)
            if (!future) return
            const { info: x, before, after, commute, school, signUp } = future
            const flows = (old, now, unit = 'h') => old + unit + ' → ' + now + unit
            const effect = noteBox(
              '<b>같은 시간표를 유지한다면</b><br>' +
                (year(s) < 10 ? field(school + ' · 통학 편도', flows(s.commute, commute, '분')) : '') +
                field(
                  '아이 · 등하교와 수업 이동',
                  flows(before.travel + before.school, after.travel + after.school),
                ) +
                field(
                  '부모 픽업 · 두 사람 합계',
                  flows(
                    before.transport.mine + before.transport.other,
                    after.transport.mine + after.transport.other,
                  ),
                ) +
                field('월말 수지', flows(times(before.net), times(after.net), '만')) +
                (after.blocked ? '<small>' + labelReason(after.blocked) + '</small>' : ''),
              'tip',
            )
            const risk =
              signUp == null && s.registered != null
                ? noteBox(colleges[s.registered].title + '의 자격을 잃어 등록이 취소됩니다.', 'alert')
                : ''
            ask(
              name + ' 계약서',
              `이사비 ${x.cost}만, 보증금 ${deposit}만, 대출 증가 ${x.draw}만. 이자는 이달 ${x.interest}만, 원금은 월 최대 20만 원씩 갚습니다. 이사 직후 통장에 ${x.after}만 원이 남습니다.` +
                effect +
                moveConsequence(s, i) +
                risk,
              () => {
                if (!relocate(s, i, loan)) return
                s.notes.push(name + '으로 이사했어요. 다음 달에 아이와 동네를 걸어 보세요.')
                save()
                planner()
              },
              '이사한다',
            )
          }
          return noteBox(
            `<b>${zone} · ${name}</b>　현강 편도 ${dist}분<br>${text}<br><small>${regions[i]} · ${pair.join(' / ')}<br>보증금 ${deposit}만 / 월 ${rent}만 / 잔액 ${opt.after}만</small>` +
              row(
                btn('현금 이사', () => move(false), 'icon', !opt.eligible) +
                  (loanAvailable && credit.draw > 0
                    ? btn('대출 ' + credit.draw + '만 포함', () => move(true), 'icon', !credit.eligible)
                    : ''),
              ),
          )
        })
        .join('') +
      btn('계약 유지', setClose, 'wide'),
  )
}
function advance(fast, discussion = null) {
  let elapsed = 0,
    receipt
  if (s.plan.lesson === 2 && !s.seen.tutor) {
    s.seen.tutor = true
    queueKey(s, 'tutor')
    return render()
  }
  do {
    const ending = year(s) >= 9 && month(s) === 2
    if (ending || budget(s).blocked) break
    if (counterOffer(s)) {
      s.queue.unshift({ kind: 'pushback' })
      break
    }
    const before = !fast && planSnapshot()
    const n = settlePlan(s)
    if (!n) break
    if (discussion) n.message = discussion.message + ' ' + n.message
    if (!fast) {
      n.snapshot = planSnapshot()
      n.changes = planChanges(before, n.snapshot)
    }
    receipt = n
    elapsed++
    s.turn++
    issueMonth(s)
    if (
      s.queue.length ||
      s.pledge?.turn === s.turn ||
      s.체력 < 26 ||
      s.배우자 < 27 ||
      s.피로 > 61 ||
      s.스트레스 > 59 ||
      s.현금 < 100 ||
      budget(s).net < 0 ||
      budget(s).blocked ||
      s.notes.length
    )
      break
  } while (fast && elapsed < 4)
  const brief = !preview && read('k-quick', false) && !discussion
  if (receipt && !fast && !brief) {
    const last = s.history.at(-1)
    const loc = last.lesson === 2 ? 10 : receipt.location
    const wishResult = receipt.honor
      ? '바람을 이뤘어요'
      : s.pledge
        ? '다음 달에 함께하기로'
        : '바람과 다른 일정'
    s.queue.unshift({
      kind: 'receipt',
      period: stamp({ turn: s.turn - 1 }),
      title: receipt.title,
      body: receipt.message,
      snapshot: receipt.snapshot,
      changes: receipt.changes,
      fx:
        (discussion ? discussion.fx + '<br>' : '') +
        `이동 ${receipt.travel}h　·　잔액 변화 ${times(receipt.net)}만<br>${hobbies[last.hobby][0]}　·　${wishResult}`,
      scene: {
        place: loc,
        turn: s.turn - 1,
        who: loc === 10 ? 'tutor' : 'self',
        mood: s.피로 > 68 ? 'quiet' : receipt.honor ? 'cheer' : loc === 6 ? 'kids' : 'focus',
      },
    })
  } else if (receipt) {
    const entry = fast
      ? elapsed + '개월 경과'
      : '지난달 · ' + receipt.title + ' · ' + times(receipt.net) + '만'
    s.notes.push(entry + ' · ' + receipt.message)
  }
  render()
}
function holidayView() {
  const winter = month(s) === 12,
    ideal = s.피로 > 50 ? 0 : pickOne(s, 'vacation', [1, 2, 3, 4, 5, mainTrack(s) === 0 ? 5 : 1])
  show(
    { place: winter ? 12 : 16, who: 'self' },
    '방학을 앞두고',
    '“이번에는 ' + vacationTypes[ideal].title + ' 쪽이 좋아. 내 시간도 좀 있었으면 좋겠어.”',
  )
  write(
    header(winter ? '겨울방학 · 1월' : '여름방학 · 8월', '방학 달력에 뭘 붙일까?') +
      balanceLine() +
      stack(
        vacationTypes
          .map((v, i) =>
            btn(
              v.title +
                '　' +
                v.cost +
                '만' +
                (ideal === i ? '　♥' : '') +
                '<small>다음 달 아이 ' +
                v.time +
                'h · 보호자 ' +
                v.parent +
                'h</small>',
              () => {
                s.holiday = { kind: i, turn: s.turn + 1, ideal }
                s.현금 -= v.cost
                s.costs.여가 += v.cost
                s.holidayHistory.push({ ...s.holiday })
                note(s, v.title + ' 예약', '다음 달 ' + v.time + '시간 · ' + v.cost + '만 원', v.place)
                done()
              },
              ideal === i ? 'mint' : '',
              v.cost > 0 && v.cost > s.현금,
            ),
          )
          .join(''),
      ) +
      '<p class="sub">날짜와 비용은 가상입니다. 해외 일정은 방학 중 인솔자가 동행하는 프로그램입니다.</p>',
  )
}
function holidayResult() {
  const { kind, ideal } = s.holiday,
    v = vacationTypes[kind]
  const fx =
    v.effect +
    (kind === ideal ? ' 열정+5 신뢰+3' : '') +
    (kind === 2 ? ' ' + skills[s.plan.subject] + '+2' : '')
  applyEffects(s, fx)
  note(s, v.title, v.line, v.place, true)
  complete(
    v.title,
    '“' + v.line + '”',
    fx,
    { place: v.place, who: kind === 3 ? 'child' : 'self', mood: ideal === kind ? 'cheer' : 'kids' },
    null,
    false,
  )
}
function dreamView() {
  const prefs = ['도서관 사서·기자', '버스 노선 설계·개발자', '약사·간호사·의사', '무대 연출·그림 작가']
  show(
    { place: 5, who: 'teacher' },
    '진로 시간',
    '“요즘 제일 궁금한 건 ' + trackText(s) + '예요.” 관심은 자랄 때마다 바뀔 수 있다.',
  )
  write(
    header('진로 탐색', '어느 팀을 구경할까?') +
      stack(
        prefs
          .map((p, i) =>
            btn(
              p,
              () => {
                const favorite = mainTrack(s) === i
                s.interests[i] += 4
                s.자율 = limit(s.자율 + 3)
                if (favorite) adjust(s, '열정', 5)
                complete(
                  '진로 체험',
                  favorite
                    ? '“이걸 하는 사람한테 묻고 싶은 게 더 생겼어.”'
                    : '아이는 낯선 직업을 공책에 적었다. 원래 갖고 있던 꿈도 그 옆에 남겨 뒀다.',
                  favorite ? '열정+5 자율+3' : '자율+3',
                  { place: [15, 22, 25, 23][i], who: 'child', mood: favorite ? 'cheer' : 'kids' },
                )
              },
              'option',
            ),
          )
          .join(''),
      ),
  )
}
artLoad()
hasSound = read('k-sound', false)
home()

;

if (isSecureContext && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load',()=>navigator.serviceWorker.register('../sw.js').catch(()=>{}),{once:true})
}