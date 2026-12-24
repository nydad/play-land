'use strict'
// 그림 층. 무대 캔버스(1120x630), 흐르는 화면, 길 그림, 아이콘, 얼굴 사진을 맡는다.
// 인물은 한 칸 443px 짜리 4x2, 장소는 한 칸 557x313 짜리 3x3 이다. 새 그림은 artlist.js 에 적힌 것만 쓴다.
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
// 받아 둔 그림. 표지와 기념사진이 여기서 꺼내 쓴다.
const gallery = {}
const {
  // 무대
  artLoad,
  setScene,
  setRun,
  paint,
  // 화면 곳곳에 끼우는 조각
  drawRoad,
  icon,
  avatar,
  photo,
  albumImage,
  photoSpot,
  cardArt,
  placeName,
  // 보내는 그림에 쓰는 장면 한 장
  sceneShot,
  // 새 그림이 오면 쓰는 자리. 없으면 빈 글이나 지금 그림을 준다.
  troubleCss,
  bodyOf,
  cutCss,
  sheetCss,
} = (() => {
  const W = 1120,
    H = 630,
    CELL = 443.5,
    INK = '#2a1b33'
  const board = document.querySelector('#stage'),
    pen = board.getContext('2d')
  const bgName = (i) => ['town', 'after', 'dream', 'season'][Math.floor(i / 9)]
  // tableau 는 지금 무대에 올린 장면이다.
  let tableau = null,
    frameId = 0,
    quietMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
  const words = (text) => text.trim().split(/\s+/)
  const ease = (x) => 1 - (1 - clamp(x)) ** 3
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)
  }
  // 자리마다 늘 같은 값이 나오는 흔들림. 눈송이와 꽃잎의 자리를 정한다.
  const noise = (n) => {
    const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
    return x - Math.floor(x)
  }
  const sheetOf = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }

  // ── 장소 ──────────────────────────────────────────────
  // 빛: d 낮, s 노을, l 등불, n 밤, x 네온과 눈, m 어두운 실내, c 새벽
  const lightOf = 'sndnddsnddldxdlddnsmddsmddxdsmdlmmdd'
  const tints = {
    s: '#ffe0cc',
    l: '#f8d6c0',
    n: '#c0b2e6',
    x: '#cab8ee',
    m: '#dacdee',
    c: '#bcc0ec',
    h: '#dedcf4',
  }
  // 열쇠말: 보이는 이름, 지금 그림 번호, 새 그림(1부터 세는 칸), 새 그림의 빛, 지금 그림을 다시 칠하는 법
  const places = {
    living: ['우리 집 거실', 0, 'daily:1', 'd'],
    room: ['아이 방', 1, 'rooms:1', 'n'],
    roomDay: ['아이 방', 1, 'rooms:1', 'n'],
    desk: ['거실 공부 책상', 10],
    kitchen: ['부엌', 21],
    kitchenNight: ['부엌', 21, 'daily:2', 'l', { light: 'lamp' }],
    door: ['현관', 0, 'daily:3', 'l', { draw: 'door' }],
    shutDoor: ['닫힌 방문 앞', 1, 'moments:3', 'n', { draw: 'shutDoor' }],
    dinner: ['저녁 밥상', 21, 'moments:8', 'l', { light: 'lamp', shot: [0.26, 0.24, 0.74] }],
    paper: ['식탁 위', 10, 'moments:6', 'l', { shot: [0.1, 0.36, 0.64] }],
    chat: ['단톡방', 21, 'moments:5', 'l'],
    fridge: ['냉장고 앞', 21, 'moments:9', 'd', { shot: [0, 0.08, 0.6] }],
    screen: ['노트북 앞', 10, 'moments:2', 'l'],
    peek: ['아이 등 뒤', 1, 'moments2:4', 'n'],
    street: ['학원가', 3],
    academy: ['학원 교실', 29, 'daily:5', 'l', { shot: [0, 0.2, 0.8] }],
    academyDesk: ['학원 상담실', 5, 'daily:6', 'd'],
    carsNight: ['밤 열 시 학원 앞', 3, 'daily:7', 'n'],
    carFront: ['학원 앞', 7, 'moments2:2', 'n', { shot: [0.02, 0.02, 0.66] }],
    carBack: ['차 뒷자리', 7, 'moments2:1', 'n'],
    wayHome: ['집에 가는 길', 7],
    shadows: ['밤 산책길', 6, 'moments:7', 'n', { light: 'night' }],
    umbrella: ['비 오는 길', 3, 'moments2:3', 'n'],
    studyCafe: ['스터디카페', 15, 'daily:8', 'l', { light: 'lamp' }],
    liveClass: ['현강 강의실', 29],
    busStop: ['마을버스 정류장', 12, 'daily:9', 'x'],
    subway: ['지하철', 22],
    playground: ['아파트 놀이터', 16],
    river: ['강변 산책로', 6],
    riverBike: ['강변 자전거길', 34],
    beach: ['바닷가', 34, 'moments3:6', 'd'],
    snack: ['분식집', 14],
    store: ['편의점', 32],
    library: ['동네 도서관', 15, 'outside:7', 'd'],
    pharmacy: ['약국', 25],
    clinic: ['동네 병원', 4],
    hospital: ['진료실', 24],
    er: ['응급실', 24, 'outing:4', 'm', { light: 'night' }],
    office: ['회사', 33, '', '', { noon: true }],
    bank: ['은행', 33, 'outing:5', 'd', { noon: true }],
    pcRoom: ['PC방', 26, 'outing:6', 'x', { shot: [0.42, 0.3, 0.56] }],
    elevator: ['아파트 엘리베이터', 0, 'outing:7', 'h', { draw: 'elevator' }],
    moving: ['이사하는 날', 0, 'outing:3', 'd'],
    grandma: ['할머니 댁', 31, 'outing:1', 'l', { patch: 'paperDoor' }],
    train: ['기차 안', 22, 'outing:8', 'd'],
    airport: ['공항', 9],
    moms: ['동네 카페', 30],
    gate: ['학교 정문', 28, 'campus:1', 'd'],
    classroom: ['학교 교실', 2],
    meeting: ['학부모 총회', 2, 'campus:2', 'd'],
    hallway: ['학교 복도', 2, 'campus:3', 's'],
    lab: ['과학실', 11],
    field: ['학교 운동장', 13],
    club: ['학교 방송실', 26, 'campus:4', 'l'],
    cafeteria: ['급식실', 14, 'campus:5', 'd'],
    nurse: ['보건실', 24, 'campus:6', 'd'],
    gym: ['학교 체육관', 23, 'campus:7', 'd'],
    hall: ['학교 강당', 23],
    counsel: ['학교 상담실', 5],
    tripBus: ['학교 버스', 7, 'campus:9', 'd'],
    editRoom: ['편집실', 26],
    examRoom: ['시험장', 27],
    interviewRoom: ['면접장', 5, 'campus:8', 'd'],
    dawn: ['수능 날 아침', 28, 'moments:1', 'c', { light: 'dawn' }],
    lunchbox: ['도시락 싸는 부엌', 21, 'moments2:5', 'l', { light: 'lamp' }],
    graduation: ['졸업식', 28, 'moments:4', 'd'],
    univ: ['대학 교정', 8],
    univSpring: ['봄의 대학 캠퍼스', 35],
    dorm: ['기숙사 앞', 8, 'moments2:6', 'd'],
    bootcamp: ['기숙 학원', 17],
    temple: ['절', 18],
    cathedral: ['성당', 19],
    church: ['교회', 20],
    // 열쇠말 표에는 없지만 요청서의 그림을 바로 부를 수 있게 둔 자리
    title: ['학교 가는 길', 35, 'title:1', 'd'],
    emptyRoom: ['아이가 떠난 방', 1, 'rooms:9', 'd'],
    restStop: ['고속도로 휴게소', 14],
    stars: ['별 보는 날', 12, 'outing:9', 'n'],
    ward: ['병실', 24, 'moments2:7', 'm', { light: 'night' }],
    drawer: ['책상 서랍', 10, 'moments2:8', 'l', { shot: [0.1, 0.36, 0.64] }],
    ruler: ['문틀의 키 눈금', 0, 'moments2:9', 'd'],
  }
  // 이름만 알고 부르는 'works:3' 같은 자리. 그림이 없을 때 대신할 번호와 이름이다. 'l'은 밤에 등불만 켠 자리다.
  const spare = {
    works: [
      [24, '밤의 병동'],
      [11, '연구실'],
      [26, '공장'],
      [23, '무대 뒤'],
      [14, '시장 골목 가게'],
      [33, '책 만드는 사무실'],
      [26, '촬영 현장'],
      [34, '하천 관측소'],
      [13, '저녁 체육관'],
    ],
    moments3: [
      [0, '짧아진 소매'],
      [13, '출발선'],
      [0, '창가 화분'],
      [10, '아이 채널'],
      [0, '첫 교복', 'l'],
      [34, '바닷가'],
      [31, '설날 아침'],
      [34, '둔산동'],
      [16, '봉선동'],
    ],
    regions: [
      [16, '은평구'],
      [3, '대치동'],
      [34, '목동'],
      [3, '중계동'],
      [34, '분당'],
      [3, '평촌'],
      [6, '수성구'],
      [6, '해운대'],
      [34, '남해'],
    ],
    house: [
      [0, '우리 집 거실'],
      [0, '우리 집 거실'],
      [31, '우리 집 거실'],
      [0, '우리 집 거실', 'l'],
      [21, '부엌'],
      [21, '부엌', 'l'],
      [0, '베란다'],
      [0, '욕실'],
      [1, '안방', 'l'],
    ],
    places: [
      [12, '버스 정류장'],
      [3, '동네 상가'],
      [14, '고깃집', 'l'],
      [14, '국밥집'],
      [14, '햄버거 가게'],
      [7, '버스 안', 'n'],
      [7, '지하 주차장', 'm'],
      [16, '분리수거장', 'n'],
      [23, '동네 헬스장'],
    ],
    moments4: [
      [7, '차 뒷자리', 'n'],
      [7, '학원 앞', 'n'],
      [10, '식탁 위', 'l'],
      [21, '단톡방'],
      [34, '바닷가'],
      [34, '바닷가'],
      [8, '기숙사 앞'],
      [2, '학교 교실'],
      [16, '옥상', 's'],
    ],
    outside: [
      [32, '동네 마트'],
      [15, '동네 서점'],
      [3, '시장'],
      [2, '야간 자율 학습', 'h'],
      [3, '고속도로 휴게소'],
      [3, '극장', 'x'],
      [15, '구립 도서관'],
      [23, '예식장'],
      [14, '치킨집', 'l'],
    ],
    meals: [
      [21, '저녁 밥상', 'l'],
      [21, '저녁 밥상', 'l'],
      [21, '저녁 밥상', 'l'],
      [21, '밤중의 식탁', 'l'],
      [21, '아침 밥상'],
      [21, '생일상', 'l'],
      [21, '저녁 밥상', 'l'],
      [21, '늦은 저녁', 'l'],
      [21, '저녁 밥상', 'l'],
    ],
    // 칸을 나누지 않은 한 장(singles)
    noodles: [[14, '중국집', 'l']],
    house2: [
      [0, '현관'],
      [0, '현관', 'l'],
      [21, '부엌', 'l'],
      [21, '부엌'],
      [0, '우리 집 거실', 'l'],
      [0, '우리 집 거실'],
      [10, '거실 공부 책상'],
      [10, '거실 공부 책상', 'l'],
      [1, '방문 앞', 'l'],
    ],
    moments5: [
      [10, '책상 위'],
      [10, '책가방 옆'],
      [10, '책상 위', 'l'],
      [21, '밤의 부엌', 'l'],
      [0, '거실'],
      [21, '식탁 위', 'l'],
      [16, '저녁 벤치', 's'],
      [15, '도서관 책상'],
      [0, '현관'],
    ],
  }
  // 나중에 온 그림(docs/art-request.md, 옛 요청서는 docs/history/art). 들어와 등록되면, 빌려 쓰던 자리 대신 이름표가 맞는 이야기에 쓴다.
  // [새 그림, 빌려 쓰던 자리, 이름표나 글에 있어야 할 말, 그 빛일 때만]
  const singles = new Set(['title', 'noodles'])
  const lent = [
    ['places:3', 'snack street', /고기|고깃|갈빗/],
    ['noodles:1', 'snack dinner', /중국집/],
    ['places:4', 'snack', /국밥|국집|순두부|냉면|칼국|우동|돈가스|중국집/],
    ['places:5', 'snack', /햄버거/],
    ['places:9', 'street', /헬스장$/],
    ['places:2', 'street', /안경점|교복|수선|구둣|신발|화장품|대리점|선물|치과|상가/, /day/],
    ['places:6', 'busStop tripBus', /버스$|버스 안/, /night|dusk|rain/],
    ['places:7', 'playground wayHome living elevator', /지하 주차장|마트 주차장|아파트 주차장/],
    ['places:8', 'playground shadows', /분리수거장/],
    ['house:5', 'kitchen kitchenNight', /아침/],
    ['outside:5', 'store carFront snack', /휴게소/],
    ['outside:1', 'store', /마트/],
    ['outside:6', 'street', /극장/],
    ['outside:2', 'street store', /서점/],
    ['outside:3', 'street', /시장/, /day/],
    ['outside:8', 'hall', /예식장/],
    // ‘치킨집 앞’은 길에 서 있는 날이라 가게 안을 보여 주지 않는다.
    ['outside:9', 'snack street', /(치킨집|호프집)$/],
  ].map(([to, from, tag, light]) => ({ to, from: new Set(words(from)), tag, light }))
  function lentTo({ place, tag = '', light = '' }) {
    const hit = lent.find((v) => v.from.has(place) && v.tag.test(tag) && (!v.light || v.light.test(light)) && listed(v.to.split(':')[0]))
    return hit ? hit.to : place
  }
  // ‘집에 가는 길’ 그림은 차 안이다. 걸어서 온 날은 우리 동네 길을, 버스를 탄 날은 버스 안을 보여 준다.
  function homeward(place, { text = '', light = '' }, o) {
    if (place !== 'wayHome' || /차 안|차에서|차에 |차를 |차 댈|창문을 내|운전|조수석|뒷자리|주차|신호|시동|택시/.test(text)) return place
    if (/걸었|걸어[왔오갔]|걸으면|걷자|걸음|나란히 걷/.test(text)) return /night|dusk/.test(light) ? 'busStop' : 'area:' + (o.area || 0)
    return /버스에서|버스 안/.test(text) && listed('places') ? 'places:6' : place
  }
  // 이름표 없이 철과 시간으로 갈아 끼우는 자리. 열쇠말은 그대로 둔다.
  function redecorated(key, o, light) {
    const m = o.month,
      cold = m > 11 || m < 3
    // 우리 집을 다른 쪽에서 본 그림. 장면을 차릴 때 tableauOf 가 정해 둔다.
    if (o.view?.[0] === key) return o.view[1]
    if (key === 'living')
      return light === 'night'
        ? 'house:4'
        : light === 'day'
          ? { spring: 'house:1', fall: 'house:2', winter: 'house:3' }[cold ? 'winter' : termOf(m)]
          : ''
    if (key === 'kitchen' || key === 'kitchenNight') return light === 'dusk' ? 'house:6' : ''
    if (key === 'busStop') return light === 'day' && o.area !== 5 ? 'places:1' : ''
    if (key === 'beach') return cold ? 'moments4:5' : m > 5 && m < 10 ? 'moments4:6' : ''
    if (key === 'chat') return light === 'day' ? 'moments4:4' : ''
    // 뒷자리에서 자는 그림은 두꺼운 겉옷을 입고 있다.
    if (key === 'carBack') return light === 'night' && (m > 9 || m < 4) ? 'moments4:1' : ''
    return ''
  }
  // 동네 번호(0 은평 … 10 봉선)를 동네 그림의 칸으로
  const areaArt = words(`regions:1 regions:2 regions:3 regions:5 regions:7 regions:9
    regions:8 regions:4 regions:6 moments3:8 moments3:9`)
  // 바깥 풍경인 그림에는 비와 눈이 화면 가득 내린다. 나머지는 창유리 자리(꼭짓점 x, y)에만 내린다.
  const outside = new Set([3, 6, 8, 12, 13, 16, 18, 28, 34, 35])
  const panes = {
    0: [
      [0.324, 0.07, 0.338, 0.07, 0.338, 0.425, 0.318, 0.425],
      [
        0.35, 0.07, 0.476, 0.07, 0.476, 0.66, 0.405, 0.66, 0.404, 0.62, 0.42, 0.6, 0.43, 0.56, 0.436, 0.51,
        0.42, 0.47, 0.4, 0.43, 0.38, 0.41, 0.36, 0.42, 0.35, 0.41,
      ],
      [0.486, 0.07, 0.52, 0.07, 0.52, 0.66, 0.486, 0.66],
      [
        0.535, 0.07, 0.742, 0.06, 0.742, 0.53, 0.722, 0.53, 0.722, 0.56, 0.7, 0.56, 0.68, 0.535, 0.67, 0.55,
        0.648, 0.53, 0.648, 0.58, 0.655, 0.66, 0.632, 0.66, 0.636, 0.61, 0.632, 0.57, 0.615, 0.54, 0.59,
        0.525, 0.565, 0.53, 0.54, 0.55, 0.535, 0.56,
      ],
      [
        0.77, 0.07, 0.83, 0.07, 0.83, 0.425, 0.812, 0.42, 0.8, 0.45, 0.79, 0.48, 0.795, 0.51, 0.79, 0.53,
        0.77, 0.53,
      ],
    ],
    1: [0.345, 0.02, 0.735, 0.02, 0.735, 0.42, 0.345, 0.42],
    2: [
      [0.052, 0.035, 0.248, 0.075, 0.248, 0.54, 0.045, 0.545, 0.034, 0.36, 0.042, 0.2],
      [0.137, 0, 0.238, 0, 0.238, 0.036],
      [0.267, 0, 0.353, 0, 0.417, 0.023, 0.417, 0.103, 0.267, 0.049],
      [0.437, 0.037, 0.466, 0.05, 0.466, 0.123, 0.437, 0.113],
      [0.267, 0.105, 0.338, 0.12, 0.338, 0.535, 0.267, 0.54],
      [0.352, 0.125, 0.42, 0.145, 0.42, 0.525, 0.352, 0.535],
      [0.437, 0.155, 0.467, 0.165, 0.467, 0.53, 0.437, 0.53],
    ],
    4: [0.01, 0.06, 0.2, 0.04, 0.2, 0.25, 0.15, 0.45, 0.01, 0.52],
    5: [
      [0.656, 0, 0.677, 0, 0.677, 0.455, 0.656, 0.455],
      [0.703, 0, 0.823, 0, 0.823, 0.07, 0.703, 0.085],
      [0.703, 0.13, 0.823, 0.115, 0.823, 0.47, 0.703, 0.455],
      [0.85, 0, 1, 0, 1, 0.03, 0.85, 0.055],
      [0.85, 0.11, 1, 0.09, 1, 0.485, 0.85, 0.47],
    ],
    7: [0.13, 0.16, 0.86, 0.16, 0.86, 0.3, 0.78, 0.34, 0.77, 0.52, 0.25, 0.52, 0.23, 0.34, 0.13, 0.3],
    9: [0.24, 0.1, 0.5, 0.02, 1, 0, 1, 0.55, 0.24, 0.6],
    10: [0.93, 0, 1, 0, 1, 0.4, 0.93, 0.38],
    11: [0, 0, 0.49, 0.03, 0.49, 0.38, 0, 0.44],
    14: [0.6, 0, 1, 0, 1, 0.25, 0.6, 0.22],
    15: [
      [
        0.636, 0, 1, 0, 1, 0.5, 0.97, 0.48, 0.957, 0.55, 0.936, 0.525, 0.925, 0.558, 0.905, 0.545, 0.905,
        0.53, 0.888, 0.506, 0.868, 0.503, 0.848, 0.52, 0.843, 0.548, 0.872, 0.555, 0.872, 0.614, 0.636, 0.614,
      ],
      [
        0.655, 0.572, 0.66, 0.552, 0.68, 0.548, 0.692, 0.572, 0.678, 0.58, 0.678, 0.612, 0.668, 0.612, 0.668,
        0.58,
      ],
      [
        0.7, 0.57, 0.71, 0.546, 0.734, 0.546, 0.746, 0.57, 0.73, 0.58, 0.728, 0.612, 0.718, 0.612, 0.718,
        0.58,
      ],
      [
        0.782, 0.572, 0.79, 0.55, 0.81, 0.55, 0.82, 0.572, 0.808, 0.58, 0.806, 0.612, 0.798, 0.612, 0.798,
        0.58,
      ],
    ],
    17: [0.35, 0.03, 0.56, 0.03, 0.56, 0.47, 0.35, 0.47],
    20: [0, 0.03, 0.19, 0.1, 0.19, 0.5, 0, 0.6],
    21: [
      [
        0.63, 0.094, 0.773, 0.077, 0.773, 0.458, 0.739, 0.458, 0.735, 0.43, 0.725, 0.424, 0.713, 0.432, 0.711,
        0.458, 0.696, 0.458, 0.704, 0.412, 0.692, 0.38, 0.672, 0.382, 0.664, 0.344, 0.645, 0.33, 0.636, 0.345,
        0.63, 0.34,
      ],
      [
        0.788, 0.07, 0.858, 0.062, 0.864, 0.118, 0.876, 0.122, 0.874, 0.15, 0.863, 0.178, 0.874, 0.205, 0.872,
        0.232, 0.884, 0.24, 0.884, 0.271, 0.897, 0.271, 0.904, 0.292, 0.926, 0.292, 0.926, 0.22, 0.945, 0.22,
        0.945, 0.37, 0.918, 0.35, 0.9, 0.352, 0.885, 0.39, 0.856, 0.388, 0.838, 0.425, 0.818, 0.42, 0.803,
        0.44, 0.806, 0.458, 0.788, 0.458,
      ],
      [0.717, 0.437, 0.731, 0.437, 0.732, 0.458, 0.716, 0.458],
    ],
    22: [0.19, 0.21, 0.82, 0.21, 0.82, 0.57, 0.19, 0.57],
    24: [
      [0, 0, 0.095, 0.01, 0.095, 0.27, 0.07, 0.26, 0.04, 0.265, 0.02, 0.29, 0, 0.27],
      [
        0.112, 0.015, 0.208, 0.05, 0.208, 0.445, 0.165, 0.445, 0.168, 0.475, 0.112, 0.475, 0.118, 0.43, 0.115,
        0.4, 0.13, 0.36, 0.12, 0.3, 0.112, 0.29,
      ],
      [
        0.232, 0.06, 0.385, 0.11, 0.385, 0.25, 0.365, 0.245, 0.365, 0.475, 0.272, 0.475, 0.268, 0.445, 0.232,
        0.445,
      ],
    ],
    25: [0, 0.06, 0.34, 0.1, 0.34, 0.42, 0, 0.5],
    27: [0.06, 0, 0.38, 0.02, 0.38, 0.48, 0.06, 0.55],
    29: [0, 0.06, 0.44, 0.1, 0.44, 0.47, 0, 0.49],
    30: [
      [
        0.475, 0.06, 0.624, 0.035, 0.624, 0.51, 0.6, 0.51, 0.58, 0.495, 0.555, 0.515, 0.545, 0.49, 0.505,
        0.49, 0.503, 0.44, 0.53, 0.43, 0.52, 0.385, 0.5, 0.36, 0.495, 0.3, 0.478, 0.29,
      ],
      [
        0.645, 0.03, 0.9, 0, 0.9, 0.505, 0.865, 0.5, 0.865, 0.475, 0.857, 0.475, 0.855, 0.5, 0.8, 0.505, 0.8,
        0.545, 0.795, 0.5, 0.775, 0.485, 0.755, 0.487, 0.742, 0.51, 0.745, 0.55, 0.645, 0.55,
      ],
      [0.92, 0, 1, 0, 1, 0.485, 0.965, 0.485, 0.955, 0.5, 0.92, 0.505],
    ],
    31: [0.41, 0.09, 0.83, 0.09, 0.83, 0.62, 0.41, 0.66],
    32: [0.23, 0.16, 0.83, 0.16, 0.83, 0.25, 0.23, 0.25],
    33: [0.31, 0, 1, 0, 1, 0.3, 0.82, 0.3, 0.82, 0.4, 0.31, 0.34],
  }

  // ── 불러오기 ──────────────────────────────────────────
  const extra = typeof extraArt === 'undefined' ? [] : extraArt
  const packed = typeof packedArt === 'undefined' ? null : packedArt
  // 배포판이 넣어 준 표에 없으면 없는 그림으로 친다.
  const listed = (name) => (packed ? !!packed[name] : assets.includes(name) || extra.includes(name))
  const inHand = new Set(),
    asked = new Set()
  let queue = [],
    loading = 0
  const srcOf = (name) => (packed ? packed[name] : 'assets/' + name + '.webp')
  function fetchArt(name, hurry = false) {
    if (!listed(name) || asked.has(name)) return
    // 웹 빌드가 미리 띄워 둔 표지가 있으면 그것을 그대로 쓴다.
    const pic = document.querySelector(`img[data-art="${name}"]`) || gallery[name] || new Image()
    gallery[name] = pic
    if (hurry) pic.fetchPriority = 'high'
    // 급해도 두 장씩만 받는다. 느린 회선에서 여러 장을 한꺼번에 부르면 모두 늦게 온다.
    if (hurry && loading > 1) return later([name])
    asked.add(name)
    pic.decoding = 'async'
    loading++
    pic.onload = async () => {
      loading--
      pump()
      // 지금 장면이 기다리던 그림이면 쓸 칸부터 오려 놓고 바꿔 끼운다.
      if (tableau) await cutOut(cellsOf(tableau, name))
      inHand.add(name)
      arrived(name)
    }
    // 회선이 끊겨 못 받았으면, 5초 지나 그 그림이 또 나올 때 다시 부른다.
    pic.onerror = () => {
      loading--
      setTimeout(() => asked.delete(name), 5000)
      pump()
    }
    if (!pic.complete) return
    if (pic.naturalWidth) queueMicrotask(pic.onload)
    else pic.src = srcOf(name)
  }
  // 앞의 것을 다 부른 다음에 줄을 설 묶음. 아이 그림은 딸인지 아들인지 정해진 뒤에 고른다.
  const bundles = [
    // 첫 세 달에 자주 나오는 것
    () => [
      kidSheet(),
      ...words(
        'momdad1 mini-parents momdad2 people1 proud buddy moments campus startled sulky sleepy season',
      ),
    ],
    // 나머지. 다른 학년의 아이 그림은 그 학년이 다가올 때 받는다.
    () => [...assets, ...extra.filter((name) => !name.startsWith('mini-'))],
  ]
  function pump() {
    while (started && loading < 2 && (queue.length || bundles.length))
      if (queue.length) fetchArt(queue.shift())
      else later(bundles.shift()())
    // 다 받았다고 알린다. 웹 빌드는 이때부터 오프라인에 쓸 파일을 챙긴다.
    if (started && !loading) dispatchEvent(new Event('artdone'))
  }
  // 줄 맨 앞에 세운다. 줄에 선 그림도 gallery 에 빈 채로 넣어 두어, 다른 화면이 같은 것을 또 부르지 않게 한다.
  function later(names) {
    names = names.filter((name) => listed(name) && !asked.has(name))
    for (const name of names) gallery[name] ||= new Image()
    queue = [...new Set([...names, ...queue])]
    pump()
  }
  let started = false
  // 제목 그림부터 부르고 나머지는 두 장씩 이어서 받는다. 이름을 주면 그 그림들을 줄 맨 앞에 세운다.
  function artLoad(names) {
    if (names) return later(names)
    started = true
    fetchArt('title', true)
    // 제목 화면에는 굵은 글꼴만 나온다. 다음 화면의 글이 딴 글꼴로 떴다 바뀌지 않게 보통 글꼴도 부른다.
    document.fonts?.load?.('12px Gal').catch(() => {})
    // 하던 집이 있으면 자주 나오는 장소와 아이 얼굴(다른 얼굴이 올 때까지 대신 서는 kids)부터 받는다.
    // 처음이면 나오는 차례대로 받는다: 이름 짓기, 우리 집, 동네(regions), 첫날 이야기, 계절 계획(home 부터).
    const old = typeof read === 'function' && read(slot)
    later(
      old?.family && !old.end
        ? [
            ...words('home daily kids startled'),
            kidSheet(),
            ...words('momdad1 momdad4 mini-parents season after'),
          ]
        : [
            ...words('family kids town daily momdad4 cheer rooms homefocus regions after years uneasy'),
            ...words('home dream cards moments2 icons giggle moments3'),
          ],
    )
  }
  // 지금 키우는 아이의 온몸 그림. ahead 는 몇 달 뒤인지다.
  // 게임을 열기 전에는 방금 고른 아이를, 아직 안 골랐으면 하던 집의 아이를 본다.
  function kidSheet(ahead = 0) {
    const picked = typeof setup === 'undefined' ? null : setup.girl,
      old = picked == null && typeof read === 'function' ? read(slot) : null,
      home = (typeof s !== 'undefined' && s) || old,
      girl = home?.family?.girl ?? picked ?? true
    return miniSheet('child', facts({ turn: (home?.turn ?? 24) + ahead, family: { girl } }))
  }

  // ── 칸 오려 두기 ──────────────────────────────────────
  // 시트를 무대에 바로 그리면 처음 한 번은 50ms 쯤 멈추고, 다 풀린 그림이 한 장에 6MB 를 차지한다.
  // 그래서 장면에 쓸 칸만 뒤에서 오려 풀어 두고, 오래 안 쓴 칸은 버린다.
  const cuts = new Map(),
    files = new Map()
  // 꺼낸 것은 맨 뒤로 옮긴다. 앞에 있을수록 오래 안 쓴 것이다.
  function recall(map, key) {
    const old = map.get(key)
    if (old) (map.delete(key), map.set(key, old))
    return old
  }
  // 오래 안 쓴 것부터 버린다. 휴대폰이 자리를 바로 돌려받게 캔버스는 크기를 0 으로 줄인다.
  function trim(map, room) {
    for (const [key, old] of map) {
      if (map.size <= room) return
      map.delete(key)
      if (old?.getContext) old.width = 0
      else old?.job.then(() => old.pic?.close())
    }
  }
  function cutOut(cells) {
    const fresh = {}
    for (const [name, i] of cells)
      if (!recall(cuts, name + ':' + i)) {
        const bit = { i, pic: null }
        cuts.set(name + ':' + i, bit)
        ;(fresh[name] ||= []).push(bit)
      }
    for (const [name, bits] of Object.entries(fresh)) {
      const job = snip(name, bits)
      for (const bit of bits) bit.job = job
    }
    const jobs = cells.map(([name, i]) => cuts.get(name + ':' + i).job)
    trim(cuts, 24)
    return Promise.all(jobs)
  }
  // 시트를 뒤에서 한 번 풀어 칸들을 오리고, 시트는 바로 버린다.
  async function snip(name, bits) {
    try {
      if (!files.has(name))
        files.set(
          name,
          fetch(srcOf(name)).then((r) => r.blob()),
        )
      const all = await createImageBitmap(await files.get(name))
      for (const bit of bits) {
        const { x, y, w, h } = cellIn(name, bit.i),
          [l, t] = [Math.floor(x), Math.floor(y)]
        if (singles.has(name)) bit.pic = all
        else bit.pic = await createImageBitmap(all, l, t, Math.ceil(x + w) - l, Math.ceil(y + h) - t)
      }
      if (!singles.has(name)) all.close()
    } catch {
      // 파일을 바로 연 화면이나 오래된 브라우저에서는 오리지 못한다. 그때는 시트를 그대로 그린다.
    }
  }
  // 시트에서 그 칸이 놓인 자리. 인물은 4x2, 장소는 3x3 이다.
  function cellIn(name, i) {
    const pic = gallery[name],
      [cols, rows] = pic.width > pic.height * 1.9 || name === 'troubles' ? [4, 2] : [3, 3],
      w = pic.width / cols,
      h = pic.height / rows
    return { pic, x: (i % cols) * w, y: Math.floor(i / cols) * h, w, h }
  }
  // 그 칸을 그릴 재료. 오려 둔 것이 없으면 이번에는 시트에서 그리고, 다음에 쓰게 오려 둔다.
  function cellOf(name, i) {
    const cell = cellIn(name, i),
      cut = cuts.get(name + ':' + i)
    if (!cut) cutOut([[name, i]])
    return cut?.pic ? { ...cell, pic: cut.pic, x: cell.x % 1, y: cell.y % 1 } : cell
  }
  // 이 장면에 그릴 칸들. coming 은 방금 와서 아직 손에 넣기 전인 그림이다.
  function cellsOf(t, coming) {
    const o = t.facts,
      spot = findPlace(t.key, o, t.light),
      cast = makeCast(t, o),
      have = (name) => inHand.has(name) || name === coming,
      list = [spot.art && have(spot.art[0]) ? spot.art : [bgName(spot.no), spot.no % 9]]
    // 아이 방은 창을 다른 칸에서 빌린다.
    if (list[0][0] === 'rooms')
      list.push(
        ['rooms', 6],
        ...(spot.noon
          ? [
              ['daily', 0],
              ['daily', 3],
            ]
          : []),
      )
    const small = fitsSmall(t, cast) && cast.every((a) => have(miniSheet(a.role, o)))
    for (const { role, art, mug } of cast) {
      const [sheet, idx] = (mug || art).find((v) => sheetsOf(v).every(have)) || []
      if (small)
        list.push(...posesOf(role, t.act, t.face).map((i) => [miniSheet(role, o), i + rowOf(role, o)]))
      else if (sheet) list.push(...partsOf([sheet, idx]))
    }
    return list.filter(([name]) => have(name))
  }

  // ── 철 따라 칠하기 ────────────────────────────────────
  // 장소를 바꾸지 않고 잎과 꽃만 골라 그 철의 색으로 옮긴다. 좌표는 553x310 칸 기준이다.
  const CW = 553,
    CH = 310
  const ramps = {
    green: '21402b 3a6b34 68a03e aacd5c e6f0a6',
    fall: '4a1f22 8f3a22 d3702a f2ae42 ffe39a',
    snow: '4c5079 7a81ab adb6d9 dde5f8 ffffff',
    straw: '4d3d35 80694a b49a63 d9c48a f4e8bb',
    petal: '7a2f55 b5537f e58aae ffbdd1 fff0f4',
    bare: '5b4874 725d8c 8b74a1 a58bb2 c2a6c4',
    // 방 안의 것을 옮길 때 쓰는 색: 밤하늘, 불 끈 커튼, 딸의 이불
    sky: '1b2454 1f2a60 243069 2a3772 303e7c',
    shade: '5c3d70 8f6299 a578a8 b98fb8 c8a2c4',
    lilac: '8f66b4 b389d0 c9a3da e6c2e6 fbe6f0',
  }
  const stops = [0, 0.3, 0.55, 0.8, 1]
  const lutOf = (() => {
    const made = {}
    return (name) => {
      if (made[name]) return made[name]
      const c = ramps[name].split(' ').map((h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)))
      const lut = new Uint8Array(256 * 3)
      for (let i = 0; i < 256; i++) {
        let j = 0
        while (j < 3 && i / 255 > stops[j + 1]) j++
        const t = clamp((i / 255 - stops[j]) / (stops[j + 1] - stops[j]))
        for (let k = 0; k < 3; k++) lut[i * 3 + k] = c[j][k] + (c[j + 1][k] - c[j][k]) * t
      }
      return (made[name] = lut)
    }
  })()
  const blossom = { hue: [296, 378], sat: 0.09, val: 0.42, lum: [0.35, 0.97], white: true }
  const greens = { hue: [48, 165], sat: 0.22, val: 0.08, lum: [0.05, 0.85] }
  const golds = { hue: [16, 62], sat: 0.42, val: 0.3, lum: [0.1, 0.9] }
  const turned = { summer: 'green', fall: 'fall', winter: 'snow' }
  const leaves = {
    0: [
      {
        ...blossom,
        area: ['178,21 186,21 186,120 178,120', '194,21 262,21 262,60 250,118 232,122 194,126'],
        rough: 0.05,
        to: turned,
      },
    ],
    2: [
      {
        ...blossom,
        area: ['27,9 133,28 132,134 19,134 24,60', '95,0 131,0 131,9 95,3', '46,141 76,141 76,160 46,160'],
        to: turned,
      },
      {
        ...blossom,
        white: false,
        area: ['147,33 186,40 186,80 174,84 172,112 147,124', '147,0 192,0 187,18 147,14'],
        to: turned,
      },
    ],
    6: [
      {
        ...blossom,
        area: ['0,0 316,0 318,26 298,58 262,70 242,88 210,104 186,122 190,160 150,164 100,168 0,168'],
        keep: [
          '102,84 130,84 130,114 102,114',
          '78,132 92,132 92,152 78,152',
          '150,132 163,132 163,152 150,152',
        ],
        rough: 0.12,
        to: turned,
      },
    ],
    8: [
      {
        ...golds,
        area: [
          '0,0 300,0 300,82 247,96 222,112 221,140 214,150 205,236 0,236',
          '430,0 553,0 553,120 470,64',
          '205,150 553,150 553,236 205,236',
        ],
        keep: [
          '116,92 132,92 132,128 116,128',
          '492,118 508,118 508,146 492,146',
          '222,112 247,96 327,84 327,34 470,34 470,206 214,206 214,150 221,140',
        ],
        to: { spring: 'petal', summer: 'green', winter: 'snow' },
      },
      {
        ...golds,
        hue: [30, 62],
        sat: 0.55,
        area: ['440,24 553,24 553,150 520,140 470,96 448,60'],
        keep: ['492,118 508,118 508,146 492,146'],
        to: { spring: 'petal', summer: 'green', winter: 'snow' },
      },
      {
        ...golds,
        area: ['0,236 553,236 553,310 0,310'],
        to: { spring: 'petal', summer: 'bare', winter: 'snow' },
      },
    ],
    13: [
      { ...greens, to: { fall: 'fall', winter: 'snow' } },
      { ...greens, area: ['0,176 553,176 553,247 330,226 0,226'], to: { fall: 'straw', winter: 'straw' } },
      {
        ...blossom,
        white: false,
        sat: 0.3,
        area: [
          `0,229 10,217 25,218 35,224 36,231 47,229 58,234 64,245 77,238 83,240 94,245 95,257 102,262
            109,265 111,279
           122,285 133,283 138,291 147,301 147,310 0,310`,
        ],
        to: { fall: 'fall', winter: 'snow' },
      },
    ],
    16: [
      { ...greens, to: { fall: 'fall', winter: 'snow' } },
      {
        ...blossom,
        hue: [225, 300],
        sat: 0.2,
        area: ['0,196 150,196 150,310 0,310'],
        to: { fall: 'fall', winter: 'snow' },
      },
    ],
    18: [
      {
        hue: [345, 422],
        sat: 0.42,
        val: 0.2,
        lum: [0.08, 0.85],
        area: [
          '396,0 553,0 553,104 520,96 500,70 470,48 430,40 396,30',
          '214,62 300,40 420,48 500,76 520,120 214,120',
        ],
        keep: ['276,84 512,84 512,130 276,130'],
        to: { spring: 'green', summer: 'green', winter: 'snow' },
      },
    ],
    21: [
      {
        ...blossom,
        lum: [0.3, 1.08],
        area: ['372,26 426,24 426,104 390,110 372,90', '434,30 480,20 478,36 452,60 434,66'],
        to: turned,
      },
    ],
    28: [
      {
        ...golds,
        area: [
          '0,0 298,0 298,30 262,40 205,62 130,86 126,125 0,130',
          '196,48 312,48 312,196 196,196',
          '0,176 132,176 132,224 0,224',
          '498,176 553,176 553,224 498,224',
        ],
        to: { spring: 'petal', summer: 'green', winter: 'snow' },
      },
      {
        ...golds,
        area: ['0,226 553,226 553,310 0,310'],
        to: { spring: 'petal', summer: 'bare', winter: 'snow' },
      },
      {
        hue: [348, 398],
        sat: 0.62,
        val: 0.24,
        lum: [0.08, 0.72],
        area: [
          '366,0 553,0 553,116 512,112 508,82 480,72 440,84 366,60',
          '136,40 215,58 315,58 372,136 372,182 306,182 306,104 170,104',
        ],
        to: { spring: 'green', summer: 'green', winter: 'bare' },
      },
      {
        hue: [338, 398],
        sat: 0.4,
        val: 0.14,
        lum: [0.08, 0.6],
        area: ['306,134 372,134 372,182 306,182'],
        to: { spring: 'green', summer: 'green', winter: 'bare' },
      },
    ],
    34: [
      { ...greens, to: { fall: 'fall', winter: 'snow' } },
      { ...greens, area: ['120,168 553,176 553,310 230,310'], to: { fall: 'straw', winter: 'straw' } },
    ],
  }
  // 창밖으로 나무가 보이는 방. 창유리 자리의 초록만 그 철의 색으로 옮긴다.
  for (const no of [4, 5, 11, 15, 21, 24, 25, 30]) {
    const list = Array.isArray(panes[no][0]) ? panes[no] : [panes[no]]
    leaves[no] = [
      ...(leaves[no] || []),
      {
        ...greens,
        area: list.map((one) =>
          one.map((v, i) => (i % 2 ? `${Math.round(v * CH)} ` : `${Math.round(v * CW)},`)).join(''),
        ),
        // 약국 선반에 늘어진 화분은 방 안의 것이다.
        ...(no === 25 && { keep: ['0,18 52,18 52,84 0,84'] }),
        to: { fall: 'fall', winter: 'snow' },
        // 부엌 창밖의 노란 나무는 가을에만 노랗다.
        ...(no === 21 && { hue: [36, 165], sat: 0.14, lum: [0, 1.06], to: turned }),
      },
    ]
  }
  // 새 그림은 'outing:3' 같은 이름으로 적는다. 꽃은 창틀과 담장도 보랏빛이라 색을 더 좁게 고른다.
  const petals = { hue: [296, 356], sat: 0.16, val: 0.55, lum: [0.35, 0.97] }
  const inPane = { ...petals, sat: 0.1, white: true }
  const snowed = { hue: [212, 330], sat: 0.02, val: 0.5, lum: [0.3, 1.05], white: true }
  const cold = { fall: 'fall', winter: 'snow' }
  Object.assign(leaves, {
    // 아이 방의 낮 창밖으로 빌려 쓰는 두 창
    'daily:1': [{ ...greens, hue: [56, 165], area: ['300,21 412,21 412,138 300,138'], to: cold }],
    'daily:4': [{ ...greens, hue: [52, 165], area: ['290,10 385,10 385,113 290,113'], to: cold }],
    'daily:3': [
      { ...greens, area: ['244,54 317,54 317,164 244,164', '244,166 286,166 286,226 244,226'], to: cold },
    ],
    'daily:6': [{ ...greens, area: ['0,0 76,0 76,62 62,76 52,100 58,124 66,140 60,160 0,166'], to: cold }],
    'daily:7': [
      {
        ...greens,
        area: [
          '0,0 122,0 122,60 84,60 84,140 60,140 40,170 0,190',
          '306,24 470,24 470,200 306,200',
          '0,250 66,250 66,310 0,310',
          '492,120 553,120 553,152 492,152',
        ],
        to: cold,
      },
    ],
    'daily:9': [
      {
        ...greens,
        area: [
          '0,0 250,0 250,104 206,104 118,150 118,206 138,206 138,262 0,300',
          '250,40 553,40 553,152 500,124 330,122 276,136 250,136',
        ],
        to: cold,
      },
    ],
    // 노트북 뒤 창밖의 눈송이는 겨울에만 날린다.
    'moments:2': [
      {
        hue: [180, 340],
        sat: 0,
        val: 0.34,
        lum: [0.2, 1],
        area: ['88,0 172,0 172,24 144,74 144,100 100,100', '166,0 470,0 470,100 362,100 362,72 166,72'],
        to: { spring: 'sky', summer: 'sky', fall: 'sky' },
      },
    ],
    'moments:7': [
      {
        hue: [38, 62],
        sat: 0.7,
        val: 0.4,
        lum: [0.2, 0.8],
        to: { spring: 'petal', summer: 'green', winter: 'bare' },
      },
    ],
    // 시험 전날 밤, 딸의 방에는 딸의 이불을 덮어 둔다.
    'rooms:7': [
      {
        hue: [0, 360],
        sat: 0,
        val: 0.3,
        lum: [0.1, 0.72],
        area: [
          `32,217 80,192 100,183 112,181 195,181 228,185 240,191 249,208 252,222 249,231 239,250 231,267
            221,287 215,299 210,299 196,289 191,285 150,285 150,242 32,242`,
        ],
        to: { girl: 'lilac' },
      },
    ],
    // 해가 진 뒤에는 커튼과 마루에 노을이 남지 않는다.
    'rooms:8': [
      {
        hue: [0, 360],
        sat: 0,
        val: 0.3,
        lum: [0.25, 0.9],
        area: ['144,8 300,8 300,158 143,156'],
        to: { night: 'shade' },
      },
    ],
    // 할머니 댁 창밖의 눈 쌓인 소나무
    'outing:1': [
      {
        ...snowed,
        area: ['117,8 229,20 229,98 117,98', '117,138 229,138 229,167 117,167'],
        to: { spring: 'green', summer: 'green', fall: 'green' },
      },
    ],
    'outing:3': [
      {
        ...petals,
        area: ['216,24 300,24 308,60 306,88 262,96 262,116 240,122 216,118'],
        rough: 0.12,
        to: turned,
      },
    ],
    'outing:5': [
      {
        ...greens,
        area: ['0,0 212,40 212,132 0,150'],
        keep: ['0,78 40,70 96,84 98,130 70,176 20,176 0,160'],
        to: cold,
      },
    ],
    // 기차 창밖. 논은 가을에만 누렇다.
    'outing:8': [
      { ...greens, hue: [66, 165], area: ['200,30 553,8 553,216 220,206 200,180'], to: cold },
      {
        ...golds,
        hue: [38, 66],
        area: ['200,60 553,60 553,216 220,206 200,190'],
        to: { spring: 'green', summer: 'green', winter: 'snow' },
      },
    ],
    // 오월의 교문에는 벚꽃이 없다.
    'campus:1': [
      {
        ...inPane,
        area: ['0,0 300,0 296,26 256,50 160,84 120,90 60,96 0,98', '200,104 300,100 300,126 260,140 200,140'],
        keep: ['246,40 300,34 300,66 256,66'],
        to: turned,
      },
      {
        ...petals,
        hue: [296, 366],
        area: ['200,104 350,104 350,176 200,176', '404,96 440,96 440,134 404,134'],
        to: turned,
      },
      {
        ...greens,
        hue: [44, 165],
        area: [
          '0,86 150,64 300,20 320,60 334,112 346,150 322,170 240,184 200,196 0,190',
          '0,196 104,196 104,250 0,250',
          '496,196 553,196 553,250 496,250',
          '440,0 553,0 553,140 520,140 500,80 440,40',
          '396,98 452,98 452,186 396,186',
        ],
        keep: ['60,84 160,84 160,190 60,190', '270,56 356,52 356,108 300,108 270,84'],
        to: cold,
      },
      {
        ...golds,
        hue: [30, 62],
        area: ['440,0 553,0 553,140 520,140 500,80 440,40'],
        to: { summer: 'green', winter: 'snow' },
      },
    ],
    'campus:3': [
      {
        ...inPane,
        area: ['0,0 97,38 97,160 0,160', '139,46 178,68 178,150 139,150', '195,92 206,98 206,140 195,140'],
        to: turned,
      },
      {
        ...greens,
        area: [
          '0,120 97,130 97,206 0,210',
          '139,120 178,130 178,184 139,184',
          '226,122 274,122 274,160 226,160',
        ],
        keep: ['50,150 97,150 97,206 50,206'],
        to: cold,
      },
    ],
    'campus:5': [
      {
        ...greens,
        area: ['0,6 102,24 102,108 0,110', '132,36 224,46 224,108 132,108'],
        keep: ['76,84 100,84 100,108 76,108'],
        to: cold,
      },
    ],
    'campus:6': [
      {
        ...inPane,
        area: ['0,4 95,18 95,150 0,152', '98,20 152,32 152,146 98,146'],
        keep: ['86,98 146,98 146,150 86,150'],
        to: turned,
      },
      {
        ...greens,
        area: ['0,60 95,60 95,150 0,152', '98,40 152,40 152,146 98,146'],
        keep: ['86,98 146,98 146,150 86,150'],
        to: cold,
      },
    ],
    'campus:8': [
      {
        ...snowed,
        area: ['144,0 444,0 444,113 144,113'],
        keep: ['264,36 352,30 352,100 306,100 264,66'],
        to: { spring: 'green', summer: 'green', fall: 'fall' },
      },
    ],
    'moments2:3': [
      {
        ...petals,
        sat: 0.2,
        area: [
          '0,0 250,0 200,60 200,110 0,120',
          '0,135 40,125 104,150 104,200 70,215 0,205',
          '400,126 480,126 480,152 400,152',
          '496,140 553,140 553,172 496,172',
        ],
        to: { summer: 'green', fall: 'fall', winter: 'bare' },
      },
    ],
    'moments2:6': [
      {
        ...petals,
        area: ['0,0 262,0 262,50 220,80 214,96 130,140 0,140', '0,120 200,130 205,190 110,200 100,300 0,300'],
        keep: ['62,206 172,206 172,310 62,310'],
        to: turned,
      },
      {
        ...petals,
        hue: [300, 400],
        sat: 0.05,
        val: 0.7,
        area: ['520,164 553,160 553,262 520,250'],
        rough: 0.2,
        to: turned,
      },
      {
        ...greens,
        area: [
          '0,100 226,120 226,200 100,300 0,300',
          '296,140 356,140 356,250 296,250',
          '508,0 553,0 553,270 508,270',
        ],
        keep: ['62,206 226,206 226,310 62,310'],
        to: cold,
      },
    ],
    'moments2:7': [
      {
        ...inPane,
        area: ['0,0 109,0 109,80 0,80', '136,0 222,0 222,80 136,80', '252,0 304,0 304,78 252,78'],
        to: turned,
      },
      {
        ...greens,
        sat: 0.1,
        area: ['0,0 109,0 109,80 0,80', '136,0 222,0 222,80 136,80', '252,0 304,0 304,78 252,78'],
        to: cold,
      },
    ],
    'moments3:2': [{ ...greens, area: ['314,20 553,30 553,106 314,106'], to: cold }],
    'moments3:3': [
      { ...inPane, area: ['228,0 452,0 440,74 228,48'], to: turned },
      { ...greens, area: ['420,40 553,40 553,90 440,80'], to: cold },
    ],
    // 사는 동네. 어느 달에나 나오므로 잎과 꽃을 그 철로 옮긴다.
    'regions:1': [
      {
        ...greens,
        area: ['0,0 553,0 553,200 400,216 384,250 334,256 270,280 240,310 0,310'],
        keep: ['484,160 508,160 508,190 484,190'],
        to: cold,
      },
      { ...petals, area: ['0,160 96,160 96,246 0,246'], to: turned },
      {
        ...golds,
        hue: [34, 62],
        area: ['0,0 246,0 242,30 200,34 166,68 130,46 96,52 80,108 52,108 50,62 0,94'],
        to: { spring: 'green', ...turned },
      },
    ],
    'regions:2': [
      {
        ...greens,
        hue: [44, 165],
        area: [
          '0,140 26,140 30,172 60,172 60,200 40,206 34,236 18,236 0,214',
          '184,146 206,136 240,140 240,200 220,206 220,222 206,222 206,206 184,204',
          '252,158 278,150 300,152 300,206 284,210 280,222 268,222 262,206 252,200',
          '304,172 334,172 334,204 304,206',
          '350,170 384,176 384,206 350,204',
          '504,140 530,128 530,82 553,80 553,216 532,216 532,196 504,196',
        ],
        keep: ['520,118 534,118 534,310 520,310', '240,158 256,158 256,200 240,200'],
        to: cold,
      },
    ],
    'regions:3': [
      {
        ...greens,
        area: ['0,0 553,0 553,300 500,284 430,230 330,200 290,200 160,310 0,310'],
        keep: ['126,30 162,30 162,72 126,72', '362,158 414,158 414,310 362,310'],
        to: cold,
      },
      {
        ...petals,
        hue: [280, 366],
        area: ['0,180 60,180 140,206 140,226 200,214 200,268 126,310 0,310'],
        to: turned,
      },
      // 자전거 탄 아이의 반팔은 여름에만 어울린다.
      {
        hue: [0, 360],
        sat: 0,
        val: 0.35,
        lum: [0.2, 1],
        area: [
          '369,197 379,197 378,221 370,223 362,231 357,235 352,235 353,229 359,218 360,214 365,202',
          '399,197 404,204 410,215 412,223 411,241 406,236 405,217 401,205',
          '367,249 382,252 380,274 374,274 370,262',
          '394,255 402,250 402,263 394,263',
        ],
        to: { spring: 'sky', fall: 'sky', winter: 'sky' },
      },
    ],
    // 은행잎은 가을에만 노랗다. 길에 떨어진 잎은 다른 철에 길의 색으로 덮는다.
    'regions:4': [
      { ...greens, hue: [64, 165], area: ['290,30 480,30 480,200 290,200'], to: { winter: 'snow' } },
      {
        ...golds,
        hue: [24, 64],
        val: 0.5,
        area: [
          `0,0 234,0 206,26 206,34 186,58 162,64 160,86 146,92 134,106 126,124 134,166 130,192 104,200
            0,200`,
          '296,128 350,124 366,164 414,176 420,204 380,208 330,216 296,196',
          '436,166 462,146 494,168 494,200 470,214 440,206',
          '462,0 553,0 553,156 536,146 490,142 484,112 462,100',
        ],
        keep: ['68,150 86,150 86,172 68,172'],
        to: { spring: 'green', summer: 'green', winter: 'snow' },
      },
      {
        ...golds,
        hue: [20, 64],
        area: ['0,274 156,274 186,290 206,262 260,256 260,310 0,310'],
        to: { spring: 'bare', summer: 'bare', winter: 'snow' },
      },
    ],
    'regions:5': [
      { ...greens, hue: [54, 165], to: cold },
      {
        ...petals,
        hue: [300, 380],
        area: ['44,194 96,194 96,224 44,224', '150,190 244,196 244,238 180,232 150,208'],
        to: turned,
      },
    ],
    'regions:6': [
      {
        ...greens,
        hue: [54, 165],
        area: [
          '0,66 40,74 56,130 48,170 30,204 0,210',
          '0,240 34,240 34,262 0,262',
          '130,120 162,120 162,138 130,138',
          '138,178 250,178 250,216 138,232',
          '300,178 470,178 470,226 400,230 300,214',
          '398,98 553,70 553,206 516,170 478,140 398,140',
        ],
        to: cold,
      },
    ],
    'regions:7': [
      // 여름 잎은 벚꽃보다 짙다.
      ...[{ summer: 'green' }, cold].map((to) => ({
        ...petals,
        hue: [318, 366],
        sat: 0.13,
        lum: [0.35, to.summer ? 1.25 : 0.97],
        area: [
          `0,0 306,0 306,28 280,30 276,64 236,60 200,64 200,98 186,112 186,152 130,160 100,176
            0,176`,
          '10,180 66,180 66,208 10,208',
        ],
        keep: ['74,44 108,44 108,82 74,82', '130,98 148,98 148,126 130,126'],
        rough: 0.08,
        to,
      })),
      {
        ...greens,
        area: [
          '140,80 553,40 553,170 140,170',
          '0,176 100,176 116,310 0,310',
          '160,184 206,184 206,214 160,214',
        ],
        keep: ['412,150 446,150 446,176 412,176'],
        to: cold,
      },
    ],
    // 남해는 눈이 드물다. 가을에만 다랑논이 누렇게 익는다.
    'regions:9': [
      { ...greens, to: { fall: 'fall' } },
      {
        ...greens,
        hue: [48, 70],
        lum: [-0.7, 0.95],
        area: ['174,170 250,120 430,40 553,44 553,96 400,100 340,176 260,200 180,206'],
        to: { fall: 'fall' },
      },
      {
        ...petals,
        hue: [310, 372],
        area: ['0,180 60,180 106,214 106,310 0,310', '526,150 553,150 553,270 526,270'],
        to: { fall: 'fall' },
      },
    ],
    'moments3:8': [
      {
        ...greens,
        area: [
          '0,0 320,0 320,40 226,70 226,120 553,120 553,176 0,190',
          '0,180 160,186 553,240 553,310 260,310 140,240 0,230',
        ],
        to: cold,
      },
      {
        ...petals,
        area: ['0,218 80,218 124,280 124,310 0,310', '96,178 176,178 176,202 96,202'],
        to: turned,
      },
    ],
    'moments3:9': [
      {
        ...greens,
        hue: [42, 165],
        area: [
          '0,0 96,0 96,40 118,52 118,70 74,96 60,130 0,150',
          '0,182 48,182 48,226 30,242 0,244',
          '18,248 80,248 80,284 18,284',
          '146,242 186,242 186,272 146,272',
          '172,80 200,80 252,130 250,180 210,210 172,190',
          '192,254 252,254 252,290 192,290',
          '262,172 312,172 312,200 346,206 346,250 262,246',
          '350,206 452,206 452,284 262,290 262,262 350,250',
          '452,78 553,78 553,310 510,310 510,262 474,250 474,200 452,160',
        ],
        to: cold,
      },
    ],
    // 우리 집을 다른 쪽에서 본 그림과 동네 바깥. 창밖과 길가의 나무만 옮기고 방 안의 화분과 채소는 둔다.
    'house2:4': [
      {
        ...greens,
        area: ['360,18 553,18 553,157 360,157'],
        keep: ['358,98 402,98 402,160 358,160', '466,126 498,126 498,160 466,160', '500,98 553,98 553,160 500,160', '508,0 553,0 553,92 524,92'],
        to: cold,
      },
    ],
    'house2:6': [{ ...greens, sat: 0.12, hue: [48, 190], area: ['138,2 484,2 484,296 170,296 138,190'], to: { fall: 'fall', winter: 'bare' } }],
    'house2:7': [{ ...greens, area: ['162,6 482,6 482,178 162,178'], keep: ['228,134 280,134 280,200 228,200'], to: cold }],
    'outside:1': [{ ...greens, area: ['178,50 434,50 434,136 236,136 236,106 178,106'], to: cold }],
    'outside:2': [{ ...greens, area: ['200,60 384,60 384,150 200,150'], keep: ['198,106 264,106 264,152 198,152'], to: cold }],
    'outside:5': [
      { ...greens, area: ['0,36 148,36 148,152 0,152', '408,56 553,56 553,152 408,152', '0,204 82,204 82,300 0,300'], to: cold },
      { hue: [240, 310], sat: 0.12, val: 0.35, lum: [0.2, 1], area: ['0,204 76,204 80,262 0,262'], to: { fall: 'bare', winter: 'snow' } },
    ],
    'outside:7': [{ ...greens, area: ['214,60 553,60 553,146 240,146 240,116 214,116'], to: cold }],
    'works:5': [{ ...petals, area: ['498,6 553,0 553,120 500,104'], rough: 0.1, to: turned }],
    'works:8': [
      {
        ...inPane,
        area: ['0,0 206,0 200,24 176,64 120,92 0,110', '0,186 60,186 84,250 124,300 124,310 0,310'],
        keep: ['90,60 180,60 180,100 90,100'],
        to: turned,
      },
      {
        ...greens,
        area: ['0,96 100,108 100,150 0,160', '264,96 553,96 553,150 264,146', '0,150 553,150 553,310 0,310'],
        keep: ['140,236 226,236 226,290 140,290'],
        to: cold,
      },
    ],
  })
  // 뒷모습 그림 속 아이는 초등학생 키다. 중학생과 고등학생이 되면 그 아이만 오려 발끝을 붙잡고 키운다.
  // at 은 발끝, by 는 두 번의 키, hide 는 삐져나올 옛 소매를 덮을 조각 [x, y, 너비, 높이, 옮길 x, y].
  const growing = {
    'moments3:6': {
      at: [275, 254],
      by: [1.2, 1.34],
      hide: [
        [241, 188, 11, 15, 241, 174],
        [295, 191, 11, 14, 298, 177],
      ],
      body: `262,144 261,140 262,137 264,134 266,131 269,129 281,129 284,131 285,134 288,137 288,143 286,146
        290,149 291,152 293,154 293,159 296,161 298,168 299,172 304,178 308,181 308,185 302,190 297,190
        295,187 293,187 293,203 289,206 288,228 286,230 285,240 286,245 286,252 285,255 270,255 270,240
        268,235 265,232 262,214 262,206 257,202 257,188 256,186 247,187 243,182 242,175 250,174 252,168
        254,163 258,160 258,153 260,150 262,148`,
    },
    'moments2:3': {
      at: [320, 310],
      by: [1.1, 1.2],
      hide: [[353, 238, 7, 14, 346, 238]],
      body: `312,120 303,123 296,131 291,138 289,144 289,152 291,160 293,163 292,170 289,174 285,184 282,194
        280,203 281,211 284,216 289,221 290,245 293,252 298,253 299,275 300,295 302,310 342,310 342,253
        348,250 351,244 352,230 356,224 359,214 359,203 355,192 351,182 346,174 346,165 343,161 336,158
        337,142 334,135 330,128 323,121 318,120`,
    },
  }
  function grownUp(spot, base) {
    const { at, by, hide, body } = growing[spot.sheet + ':' + (spot.cell + 1)],
      k = by[spot.tall - 1],
      c = sheetOf(CW, CH),
      kid = sheetOf(CW, CH),
      g = c.getContext('2d'),
      q = kid.getContext('2d')
    if (base) g.drawImage(base, 0, 0)
    else drawCell(g, spot.sheet, spot.cell, 0, 0, CW, CH)
    q.beginPath()
    words(body).forEach((p) => q.lineTo(...p.split(',').map(Number)))
    q.clip()
    q.drawImage(c, 0, 0)
    for (const [x, y, w, h, u, v] of hide) g.drawImage(c, x, y, w, h, u, v, w, h)
    g.imageSmoothingEnabled = false
    g.drawImage(kid, at[0] * (1 - k), at[1] * (1 - k), CW * k, CH * k)
    kid.width = 0
    return c
  }
  const termOf = (m) =>
    m === 3 || m === 4 ? 'spring' : m > 4 && m < 10 ? 'summer' : m > 9 && m < 12 ? 'fall' : 'winter'
  const homeTerm = { 0: 'spring', 2: 'spring', 6: 'spring', 21: 'spring', 8: 'fall', 18: 'fall', 28: 'fall' }
  const maskOf = (areas, w = CW, h = CH) => {
    const g = sheetOf(w, h).getContext('2d', { willReadFrequently: true })
    for (const text of areas) {
      g.beginPath()
      words(text).forEach((p) => g.lineTo(...p.split(',').map(Number)))
      g.fill()
    }
    return g.getImageData(0, 0, w, h).data
  }
  // 오래 걸리는 칠은 줄 몇 개마다 쉬어 갈 수 있게(yield) 적는다. 급하면 한 번에 끝낸다.
  function rush(job) {
    let r = job.next()
    while (!r.done) r = job.next()
    return r.value
  }
  // 한 번에 8ms 쯤만 칠하고 화면에 자리를 내준다.
  const slowly = (job, rest) =>
    new Promise((done) => {
      const go = () => {
        const end = clock() + 8
        let r = job.next()
        while (!r.done && clock() < end) r = job.next()
        if (r.done) done(r.value)
        else rest(go)
      }
      rest(go)
    })
  const repainted = new Map()
  const stash = (key, made) => {
    repainted.set(key, made)
    trim(repainted, 16)
    return made
  }
  function* leafSteps(no, term) {
    const rules = (leaves[no] || []).filter((r) => r.to[term])
    if (!rules.length || homeTerm[no] === term) return null
    const key = no + term
    if (repainted.has(key)) return recall(repainted, key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      [sheet, cell] = no >= 0 ? [bgName(no), (no % 9) + 1] : no.split(':')
    drawCell(g, sheet, cell - 1, 0, 0, CW, CH)
    let made = null
    try {
      const shot = g.getImageData(0, 0, CW, CH),
        d = shot.data,
        n = CW * CH,
        lum = new Float32Array(n)
      yield
      for (let i = 0; i < n; i++) lum[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255
      // 매끈한 하늘과 자글자글한 꽃잎을 가른다.
      const busy = (i) => {
        const x = i % CW,
          y = (i / CW) | 0
        let lo = 1,
          hi = 0
        for (let v = Math.max(0, y - 2); v <= Math.min(CH - 1, y + 2); v++)
          for (let u = Math.max(0, x - 2); u <= Math.min(CW - 1, x + 2); u++) {
            const l = lum[v * CW + u]
            if (l < lo) lo = l
            if (l > hi) hi = l
          }
        return hi - lo
      }
      const src = new Uint8ClampedArray(d)
      for (const r of rules) {
        const inside = r.area && maskOf(r.area),
          kept = r.keep && maskOf(r.keep),
          lut = lutOf(r.to[term])
        for (let i = 0; i < n; i++) {
          if (i % (CW * 12) === 0) yield
          const j = i * 4
          if ((inside && !inside[j + 3]) || (kept && kept[j + 3])) continue
          const R = src[j],
            G = src[j + 1],
            B = src[j + 2],
            hi = Math.max(R, G, B),
            gap = hi - Math.min(R, G, B),
            sat = hi ? gap / hi : 0
          const pale = r.white && sat < 0.12 && hi > 219
          if (!pale) {
            if (sat < r.sat || hi < r.val * 255) continue
            const hue =
              60 * (hi === R ? ((G - B) / gap + 6) % 6 : hi === G ? (B - R) / gap + 2 : (R - G) / gap + 4)
            if ((hue - r.hue[0] + 360) % 360 > r.hue[1] - r.hue[0]) continue
          }
          if (r.rough && busy(i) < r.rough) continue
          const at = Math.round(clamp((lum[i] - r.lum[0]) / (r.lum[1] - r.lum[0])) * 255) * 3
          d[j] = lut[at]
          d[j + 1] = lut[at + 1]
          d[j + 2] = lut[at + 2]
        }
      }
      g.putImageData(shot, 0, 0)
      made = c
    } catch {
      // 파일을 바로 연 화면에서는 그림의 색을 읽을 수 없다. 원래 그림으로 둔다.
    }
    return stash(key, made)
  }

  // 밤 그림뿐인 사무실의 낮. 방에서 보랏빛을 덜어 내고 창밖을 낮으로 바꾼다.
  // [값, 색] 사이를 이어 붙인 색 사다리
  const ladder = (list) => {
    const stops = list.split(' ').map((v) => {
      const [at, col] = v.split(':')
      return [+at, ...[0, 2, 4].map((k) => parseInt(col.slice(k, k + 2), 16))]
    })
    return (x) => {
      let j = 0
      while (j < stops.length - 2 && x > stops[j + 1][0]) j++
      const [p, q] = [stops[j], stops[j + 1]],
        t = clamp((x - p[0]) / (q[0] - p[0]))
      return [1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * t)
    }
  }
  // 창의 한 점을 낮의 색으로 돌려준다. 창이 아니면 비워 둔다. near 는 햇빛이 드는 창 앞이다.
  const noonViews = {
    33: () => {
      const gain = [1.13, 1.04, 0.93]
      const sky = ladder('0:86c6ee .12:a9d8f3 .3:d3ecf6 .5:eef4ee'),
        near = ladder('.05:6f86a0 .14:8a9fb6 .24:a3b4c6 .5:c3d2dd .95:e6f1f5'),
        far = ladder('.05:93a9c0 .16:a9bccf .3:bccbd8 .6:d5e0e7 .95:edf4f6'),
        glass = maskOf([
          '174,24 248,24 248,177 174,177',
          '173,0 248,0 248,13 173,17',
          '261,21 452,10 452,177 261,177',
          '261,0 420,0 261,12',
          '465,10 553,6 553,177 465,177',
        ]),
        // 스탠드와 화면, 화분은 창 앞에 있다.
        front = maskOf([
          '170,128 202,111 209,104 214,102 223,104 225,113 238,126 245,138 243,143 228,149 201,150 203,124 174,143',
          '157,138 171,138 181,178 158,178',
          '260,129 388,129 386,177 258,177',
          '491,158 527,158 527,178 491,178',
        ]),
        close = maskOf(['174,20 326,20 332,21 353,29 353,177 174,177']),
        away = maskOf([
          '374,61 408,61 408,46 442,46 442,62 447,62 447,76 453,76 453,177 353,177 353,92 374,90',
          '464,80 474,76 474,25 503,25 503,78 507,78 507,19 542,19 542,78 553,78 553,177 464,177',
        ]),
        leaf = maskOf(['444,86 553,86 553,177 444,177'])
      return {
        near: [0.62, 0.26],
        gain,
        look(u, v, lum, r, gr, b, j) {
          if (!glass[j + 3] || front[j + 3]) return null
          if (leaf[j + 3] && gr > r * 0.72 && b < Math.max(r, gr) * 0.62 + 0.02) return null
          return (close[j + 3] ? near : away[j + 3] ? far : null)?.(lum) || sky(v)
        },
      }
    },
  }
  function* noonSteps(no) {
    const key = 'noon' + no
    if (repainted.has(key)) return recall(repainted, key)
    let made = null
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true })
    drawCell(g, bgName(no), no % 9, 0, 0, CW, CH)
    try {
      const { near: sun, look, gain } = noonViews[no](),
        shot = g.getImageData(0, 0, CW, CH),
        d = shot.data
      for (let i = 0; i < CW * CH; i++) {
        if (i % (CW * 12) === 0) yield
        const u = (i % CW) / CW,
          v = Math.floor(i / CW) / CH,
          [r, gr, b] = [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255],
          lum = r * 0.3 + gr * 0.59 + b * 0.11
        let out = look(u, v, lum, r, gr, b, i * 4)
        if (!out) {
          const near = 0.88 + 0.2 * Math.exp(-(((u - sun[0]) / 0.42) ** 2) - ((v - sun[1]) / 0.62) ** 2),
            lift = (x, k) => (1 - Math.exp(-2.15 * x ** 1.12)) * k * near
          out = [lift(r / 0.9, gain[0]), lift(gr / 0.715, gain[1]), lift(b, gain[2])]
          // 켜 둔 스탠드는 낮이라 노란빛이 옅다.
          const gray = out[0] * 0.3 + out[1] * 0.59 + out[2] * 0.11,
            pale = clamp((r - b - 0.18) / 0.4) * 0.42
          out = out.map((x, k) => x + (gray * [1.04, 0.99, 0.9][k] - x) * pale)
          out = out.map((x) => Math.min(1, x) * 255)
        }
        for (let k = 0; k < 3; k++) d[i * 4 + k] = out[k]
      }
      g.putImageData(shot, 0, 0)
      made = c
    } catch {
      // 파일을 바로 연 화면에서는 그림의 색을 읽을 수 없다. 밤 그림으로 둔다.
    }
    return stash(key, made)
  }
  // 아이 방 그림은 창밖이 거의 저녁이다. 창만 갈아 끼워 밤과 낮을 만든다.
  // [일곱째 칸보다 왼쪽으로 밀린 만큼, 앞에 놓인 물건을 비킨 창 자리]
  const roomPanes = [
    [0, '227,9 404,9 404,142 227,142'],
    [3, '224,9 401,9 401,142 224,142'],
    [3, '224,9 401,9 401,130 394,130 394,142 224,142'],
    [0, '227,9 405,9 405,142 227,142'],
    [2, '225,9 402,9 402,142 225,142'],
    [3, '224,9 401,9 401,112 368,112 368,142 224,142'],
    [0, '227,9 404,9 404,142 227,142'],
    [2, '301,9 402,9 402,137 301,137'],
  ]
  const clipTo = (g, area) => {
    g.beginPath()
    words(area).forEach((p) => g.lineTo(...p.split(',').map(Number)))
    g.clip()
  }
  // 창 앞에 아무것도 없는 일곱째 칸(시험 전날)의 밤 창을 옮겨 붙인다.
  function nightPane(g, cell) {
    const [shift, area] = roomPanes[cell]
    g.save()
    clipTo(g, area)
    drawCell(g, 'rooms', 6, -shift, 0, CW, CH)
    g.restore()
  }
  // 낮의 창밖은 낮에 그린 여름 거실(1)과 아이 방(4)의 창에서 빌린다. 나무는 그 철의 색이다.
  function* dayView(g, from, term, x, y, k) {
    const made = yield* leafSteps('daily:' + from, term)
    if (made) g.drawImage(made, x, y, CW * k, CH * k)
    else drawCell(g, 'daily', from - 1, x, y, CW * k, CH * k)
  }
  function* roomNoon(cell, term) {
    const key = 'noon' + cell + term
    if (repainted.has(key)) return recall(repainted, key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      [shift, area] = roomPanes[cell],
      lift = (x) => (x > 1 ? 1 : x * (1.3 - 0.3 * x))
    drawCell(g, 'rooms', cell, 0, 0, CW, CH)
    nightPane(g, cell)
    let made = null
    try {
      const shot = g.getImageData(0, 0, CW, CH),
        d = shot.data
      for (let i = 0; i < CW * CH; i++) {
        if (i % (CW * 12) === 0) yield
        const j = i * 4,
          r = d[j] / 255,
          gr = d[j + 1] / 255,
          b = d[j + 2] / 255,
          // 벽과 가구에서는 보랏빛을 걷고, 이불처럼 본래 푸른 것은 제 색을 남긴다.
          blue = clamp((b / (r || 0.001) - 0.98) / 0.22),
          u = ((i % CW) / CW - 0.57) / 0.42,
          v = (i / CW / CH - 0.24) / 0.62,
          // 창 앞이 가장 환하다.
          near = 237 + 33 * Math.exp(-u * u - v * v),
          x = lift(r * (1.3 - 0.18 * blue)),
          y = lift(gr * (1.62 - 0.24 * blue)),
          z = lift(b * (1 + 0.06 * blue)),
          gray = x * 0.3 + y * 0.59 + z * 0.11,
          // 켜 둔 스탠드는 낮이라 노란빛이 옅다.
          pale = clamp((r - b - 0.3) / 0.5) * 0.5
        d[j] = (x + (gray * 1.05 - x) * pale) * near
        d[j + 1] = (y + (gray - y) * pale) * near
        d[j + 2] = (z + (gray * 0.92 - z) * pale) * near
      }
      g.putImageData(shot, 0, 0)
      for (const [from, x, w, ...at] of [
        [4, 228, 88, -124, 2, 1.21],
        [1, 328, 74, -39, -9.5, 1.07],
      ]) {
        g.save()
        clipTo(g, area)
        g.translate(-shift, 0)
        g.beginPath()
        g.rect(x, 14, w, 8)
        g.rect(x, 30, w, 107)
        g.clip()
        yield* dayView(g, from, term, ...at)
        g.restore()
      }
      made = c
    } catch {
      // 파일을 바로 연 화면에서는 그림의 색을 읽을 수 없다. 밤 그림으로 둔다.
    }
    return stash(key, made)
  }
  // 아침 현관. 열린 문 밖만 낮으로 바꾼다.
  function* doorNoon(term) {
    const key = 'noon' + term
    if (repainted.has(key)) return recall(repainted, key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d')
    yield* dayView(g, 3, term, 0, 0, 1)
    g.save()
    clipTo(g, '245,163 318,163 318,227 245,227')
    cover(g, '#8c98a0', 'screen')
    g.restore()
    clipTo(g, '245,55 340,55 318,65 318,163 245,163')
    yield* dayView(g, 4, term, -69, 44, 1.08)
    return stash(key, c)
  }
  // 낮의 거실. 노을 지는 창밖에서 하늘과 산, 아파트만 낮의 색으로 옮긴다. 나무는 그 철의 색이다.
  function* livingNoon(term) {
    const key = 'noonLiving' + term
    if (repainted.has(key)) return recall(repainted, key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      // 본래 봄 그림이다. 다른 철로 칠했을 때 색이 바뀌는 자리가 나무다.
      tree = yield* leafSteps(0, term === 'spring' ? 'summer' : term),
      read = () => g.getImageData(0, 0, CW, CH)
    let made = null
    try {
      drawCell(g, bgName(0), 0, 0, 0, CW, CH)
      const raw = read()
      g.drawImage(tree, 0, 0)
      const leafy = read(),
        shot = term === 'spring' ? raw : leafy,
        [was, leaf, d] = [raw.data, leafy.data, shot.data],
        glass = maskOf([
          '179,22 187,22 187,132 176,132',
          `194,22 263,22 263,205 224,205 223,192 232,186 238,174 241,158 232,146 221,133 211,127 199,130
            194,127`,
          '269,22 288,22 288,205 269,205',
          `296,22 410,19 410,164 399,164 399,174 387,174 376,166 370,170 358,164 358,180 362,205 350,205
            352,189 350,177 340,167 326,163 312,164 299,170 296,174`,
          '426,22 459,22 459,132 449,130 442,140 437,149 440,158 437,164 426,164',
        ]),
        above = maskOf([
          `178,20 460,20 460,79 451,79 451,74 440,74 440,81 430,81 430,87 402,87 390,84 380,81 370,78
            363,76 358,78 350,79 340,81 332,84 320,87 310,89 296,91 178,93`,
        ]),
        hill = maskOf([
          `178,93 296,91 310,89 320,87 332,84 340,81 350,79 358,78 363,76 370,78 380,81 390,84 402,87
            409,87 409,95 403,97 393,97 393,89 382,89 382,96 373,97 367,90 354,90 354,97 348,98 348,106
            340,106 339,99 331,91 322,92 320,99 312,99 312,106 303,106 301,100 296,100 287,105 282,98
            273,98 270,104 258,104 250,100 232,97 178,97`,
        ]),
        sky = ladder('.06:5ea6e6 .18:8cc4f0 .3:c4e2f4'),
        slope = ladder('.3:6f9c90 .45:86b09c .7:a8cbb0'),
        blocks = ladder('.12:52647f .28:7488a4 .42:9dafc5 .56:c2cfdc .75:e4ebf0 1:ffffff')
      for (let i = 0; i < CW * CH; i++) {
        if (i % (CW * 12) === 0) yield
        const j = i * 4,
          r = was[j],
          gr = was[j + 1],
          b = was[j + 2],
          lum = (r * 0.3 + gr * 0.59 + b * 0.11) / 255
        if (!glass[j + 3]) {
          // 방 안에서는 노을빛을 조금 덜어 낸다.
          d[j] *= 0.985
          d[j + 1] *= 1.03
          d[j + 2] *= 1.07
          continue
        }
        if (leaf[j] !== r || leaf[j + 1] !== gr || leaf[j + 2] !== b) continue
        let out = null
        if (above[j + 3]) {
          const cloud = clamp((lum - 0.7) / 0.2) * 0.85
          if (lum > 0.36) out = sky(i / CW / CH).map((v) => v + (254 - v) * cloud)
        } else if (hill[j + 3]) out = lum > 0.25 && slope(lum)
        // 화분의 잎과 어두운 창틀은 그대로 둔다.
        else if (lum > 0.16 && !(gr > b * 1.3 && gr > r * 0.85)) out = blocks(lum)
        if (out) for (let k = 0; k < 3; k++) d[j + k] = out[k]
      }
      g.putImageData(shot, 0, 0)
      made = c
    } catch {
      // 파일을 바로 연 화면에서는 그림의 색을 읽을 수 없다. 저녁 그림으로 둔다.
    }
    return stash(key, made)
  }
  // 낮 그림이 따로 없는 곳의 낮
  function* noonOf(spot, term) {
    if (spot.key === 'living') return yield* livingNoon(term)
    if (!spot.fresh) return noonViews[spot.no] ? yield* noonSteps(spot.no) : null
    if (spot.sheet === 'rooms') return yield* roomNoon(spot.cell, term)
    return spot.key === 'door' ? yield* doorNoon(term) : null
  }
  // 겨울 거실의 눈 내리는 창에 한지 문을 닫아, 어느 철에 가도 어울리는 할머니 댁으로 바꾼다.
  const patches = {
    paperDoor(g) {
      const c = sheetOf(CW, CH),
        q = c.getContext('2d'),
        box = (x, y, w, h, col) => {
          q.fillStyle = col
          q.fillRect(x, y, w, h)
        }
      const [x0, y0, x1, y1] = [223, 25, 459, 214],
        dark = '#4f2e2c',
        wood = '#8d5638',
        shine = '#c08150'
      box(x0, y0, x1 - x0, y1 - y0, dark)
      box(x0, y0 + 1, x1 - x0, 5, wood)
      box(x0, y0 + 1, x1 - x0, 1, shine)
      box(x0, y1 - 6, x1 - x0, 5, wood)
      box(x0, y1 - 6, x1 - x0, 1, shine)
      for (let n = 0; n < 4; n++) {
        const l = x0 + 1 + n * 59,
          w = 57,
          top = y0 + 8,
          tall = y1 - y0 - 16
        box(l, top, w, tall, wood)
        box(l, top, 1, tall, shine)
        box(l + w - 1, top, 1, tall, '#6b3f30')
        // 종이는 등불 쪽이 노랗고 위로 갈수록 어스름하다.
        for (let y = 0; y < tall - 44; y++) {
          const k = y / (tall - 44),
            glow = clamp(1 - Math.abs(n - 0.3) * 0.17 - Math.abs(k - 0.55) * 0.3)
          box(l + 5, top + 5 + y, w - 10, 1, `rgb(${186 + glow * 66},${160 + glow * 68},${146 + glow * 44})`)
        }
        // 가는 살. 세로는 고르게, 가로는 위와 가운데와 아래에 모아 댄다.
        const paper = tall - 44
        for (let i = 1; i < 6; i++) box(l + 5 + i * 8 - 1, top + 5, 1, paper, wood)
        for (const at of [0.06, 0.12, 0.18, 0.44, 0.5, 0.56, 0.82, 0.88, 0.94])
          box(l + 5, top + 5 + Math.round(paper * at), w - 10, 1, wood)
        // 아래 널판
        box(l + 5, top + tall - 34, w - 10, 29, '#a2683f')
        box(l + 5, top + tall - 34, w - 10, 1, '#6b3f30')
        box(l + 7, top + tall - 31, w - 14, 23, '#94593a')
        box(l + 7, top + tall - 31, w - 14, 1, '#6b3f30')
        // 둥근 문고리
        if (n === 1 || n === 2) {
          const h = n === 1 ? l + w - 4 : l + 1
          box(h, top + 82, 3, 7, '#2f2230')
          box(h + 1, top + 84, 1, 3, '#d9b26a')
        }
      }
      // 등갓, 컵, 귤은 문 앞에 있다.
      q.globalCompositeOperation = 'destination-out'
      for (const text of ['222,87 226,87 231,124 222,124', '281,203 297,203 297,215 281,215'])
        q.fill(new Path2D('M' + text.split(' ').join('L') + 'Z'))
      for (const [x, y, r] of [
        [320, 211, 5],
        [311, 215, 6],
        [329, 215, 7],
      ]) {
        q.beginPath()
        q.arc(x, y, r, 0, 7)
        q.fill()
      }
      g.drawImage(c, 0, 0, W, H)
    },
  }

  // ── 배경 ──────────────────────────────────────────────
  // 3x3 장소 그림에서 한 칸. 칸 사이가 번진 두 줄은 잘라 낸다.
  function drawCell(g, name, cell, x, y, w, h, shot = [0, 0, 1]) {
    const from = cellOf(name, cell),
      cw = from.w - 4,
      ch = from.h - 4
    g.drawImage(
      from.pic,
      from.x + 2 + shot[0] * cw,
      from.y + 2 + shot[1] * ch,
      cw * shot[2],
      ch * shot[2],
      x,
      y,
      w,
      h,
    )
  }
  // 가족을 만들기 전의 화면은 초5 3월의 딸과 엄마로 본다.
  const nobody = { turn: 24, family: { girl: 1, mom: 1 } }
  function facts(s, turn) {
    s ||= nobody
    turn ??= s.turn
    const y = Math.floor(turn / 12)
    return {
      turn,
      year: y,
      month: ((turn + 2) % 12) + 1,
      girl: !!s.family.girl,
      mom: !!s.family.mom,
      // 부모는 한꺼번에 늙지 않는다. 아빠는 고1에, 엄마는 고3에 흰머리와 안경이 생긴다.
      lateDad: y >= 7,
      lateMom: y >= 9,
      name: s.name,
      seed: s.seed >>> 0, // | 0 은 요즘 시각을 음수로 만들어 담임의 칸 번호가 어긋난다
      area: s.area,
      sat: !!s.sat,
      // 새 그림의 열(초5–6, 중, 고, 스무 살)과 지금 그림의 열(초3–4, 초5–6, 중, 고)
      now: y < 4 ? 0 : y < 7 ? 1 : y < 10 ? 2 : 3,
      old: y < 2 ? 0 : y < 4 ? 1 : y < 7 ? 2 : 3,
    }
  }
  // 거실은 달에 따라, 거실과 아이 방은 낮과 밤에 따라 그림이 바뀐다. 다른 장소는 잎 색만 옮긴다.
  function findPlace(place, o, light = '') {
    let key = place === 0 || place == null || place === '' ? 'living' : place
    const m = o.month,
      // 십일월은 아직 눈 대신 단풍이다.
      cold = m > 11 || m < 3
    if (typeof key === 'string' && key.startsWith('area:')) key = areaArt[+key.slice(5)] || areaArt[0]
    if (typeof key === 'number') {
      const no = clamp(Math.round(key), 0, 35)
      // 눈 내리는 거실은 겨울에만 쓴다. 다른 달에 찍힌 옛 기록은 그달의 거실로 보여 준다.
      if (no === 31 && !cold) return findPlace('living', o)
      return { key: no, no, name: locationNames[no], light: lightOf[no], bare: true }
    }
    const [lib, cell] = key.split(':')
    if (cell) {
      // 표에 이름이 있는 그림을 칸 번호로 불러도 그 이름과 빛을 쓴다.
      const own = Object.values(places).find((row) => row[2] === key)
      const [no, name, glow = 'd'] =
        spare[lib]?.[cell - 1] || (own ? [own[1], own[0], own[3]] : [0, locationNames[0]])
      const spot = { key, no, name, art: [lib, cell - 1], glow, light: lightOf[no] }
      return glow === 'l' ? { ...spot, wash: 'lamp', light: 'l' } : spot
    }
    const fresh = redecorated(key, o, light)
    if (fresh && listed(fresh.split(':')[0])) {
      const spot = findPlace(fresh, o)
      // 문이 조금 열린 복도에는 ‘닫힌 방문 앞’이라고 적지 않는다.
      return { ...spot, key, ...(fresh !== 'house2:9' && { name: places[key][0] }), ...(o.view?.[2] && { mood: o.view[2] }) }
    }
    const row = places[key] || places.living
    let [name, no, art, glow, fix = {}] = row
    if (key === 'living') {
      const noon = light === 'day'
      if (cold && !noon) return { key, no: 31, name, light: 'l' }
      // 선풍기를 튼 거실은 여름 낮에만 쓴다. 다른 철의 낮에는 노을 진 거실의 창밖만 바꾼다.
      if (termOf(m) !== 'summer' || /night|dusk/.test(light))
        return { key, no: 0, name, light: noon ? 'd' : 's', noon }
    }
    if (key === 'room' || key === 'roomDay') {
      const noon =
          (light === 'day' || (key === 'roomDay' && !/night|dusk/.test(light))) && inHand.has('daily'),
        // 고3 십일월, 수능을 치르기 전까지는 입고 갈 옷을 걸어 둔 시험 전날 밤의 방이다.
        eve = !noon && o.year === 9 && m === 11 && !o.sat
      art = 'rooms:' + (o.year > 9 ? 8 : eve ? 7 : (o.girl ? 1 : 4) + Math.min(o.now, 2))
      fix = { noon, mood: eve && o.girl ? 'girl' : light === 'dusk' ? 'dusk' : 'night' }
      if (noon) glow = 'd'
    }
    if (key === 'door' && light === 'day') [fix, glow] = [{ ...fix, noon: true }, 'd']
    // 눈 덮인 옛 정류장은 겨울에만 쓴다. 다른 철에는 새 그림을, 받는 동안에는 밤거리를 보여 준다.
    if (key === 'busStop') {
      // 두 그림이 모두 저녁이라, 낮에는 버스가 오는 동네 길을 빌린다. 남해는 남해의 정류장이다.
      if (light === 'day') return { ...findPlace(o.area === 5 ? 'regions:9' : 'regions:1', o), name }
      cold ? (art = null) : (no = 3)
    }
    if (key === 'river' && termOf(m) === 'fall') [art, glow] = ['outing:2', 's']
    // 봄꽃 핀 교문에는 교복 입은 아이들이 서 있다. 초등학생과 재수생에게는 쓰지 않는다.
    if (key === 'gate' && ((light !== 'day' && (m < 3 || m > 5)) || o.year < 4 || o.year > 9)) art = null
    const spot = { key, no, name, light: lightOf[no], ...fix }
    if (fix.light) {
      spot.wash = fix.light
      spot.light = { dawn: 'c', lamp: 'l' }[fix.light] || (lampRooms[no] === 0 ? 'h' : 'n')
    }
    if (fix.noon) spot.light = 'd'
    if (art) {
      const [sheet, i] = art.split(':')
      spot.art = [sheet, i - 1]
      spot.glow = glow
      if (growing[art] && o.year > 3) spot.tall = o.year < 7 ? 1 : 2
    }
    return spot
  }
  // 물건이나 뒷모습 하나로 말하는 그림. 그 위에 사람을 세우지 않는다.
  const wordless = (spot) => spot.fresh && /^(moments|meals)/.test(spot.sheet) && !(spot.sheet === 'moments3' && spot.cell > 6)
  // 표지와 중국집은 칸을 나누지 않은 한 장이다. 3x3 칸으로 치면 첫 칸의 세 배 크기다.
  const wholeOf = (sheet) => (singles.has(sheet) ? [0, 0, 3] : null)
  // 새 그림이 손에 있으면 그것을, 아니면 지금 그림이나 코드로 그린 장면을 고른다.
  function settle(spot) {
    if (spot.art && listed(spot.art[0])) {
      const [sheet, cell] = spot.art
      if (inHand.has(sheet))
        return { ...spot, sheet, cell, fresh: true, light: spot.glow, wash: '', shot: wholeOf(sheet) }
      fetchArt(spot.art[0], true)
    }
    const painted = sketches[spot.draw]
    if (painted)
      return { ...spot, sheet: 'sketch', cell: spot.draw, fresh: true, light: spot.glow, wash: '', painted }
    // 옛 그림은 새 그림이 올 때까지만 쓰는 것이라, 그것까지 받느라 새 그림을 늦추지 않는다.
    if (!listed(spot.art?.[0])) fetchArt(bgName(spot.no), true)
    return { ...spot, sheet: bgName(spot.no), cell: spot.no % 9, fresh: false }
  }
  const backs = new Map(),
    easels = new Map()
  // rest 를 주면 틈틈이 칠하고 다 된 때를 알려 준다. 벌여 놓은 칠이 있으면 남은 줄부터 잇는다.
  function backdrop(spot, term, sky, rest) {
    const wash = [spot.wash, sky].filter(Boolean).join('+')
    const key = [
      spot.sheet + spot.cell,
      [term, spot.noon, spot.mood, spot.fresh ? spot.tall : spot.patch].join('.'),
      wash,
      spot.shot || '',
    ].join('/')
    const old = recall(backs, key)
    if (old) return old
    const job = easels.get(key) || paintBack(spot, term, wash)
    easels.set(key, job)
    const done = (c) => {
      easels.delete(key)
      if (c) (backs.set(key, c), trim(backs, 4))
      return c
    }
    return rest ? slowly(job, rest).then(done) : done(rush(job))
  }
  // 장소 한 곳을 큰 캔버스에 그린다. 바탕 그림이 아직 없으면 null 이다.
  function* paintBack(spot, term, wash) {
    if (!spot.painted && !inHand.has(spot.sheet)) return null
    const c = sheetOf(W, H),
      g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    const lamp = !spot.fresh && spot.no in lampRooms && /lamp|night/.test(wash)
    let dusky = null
    if (spot.painted) g.drawImage(yield* spot.painted(), 0, 0, W, H)
    else {
      const noon = spot.noon && !wash.includes('night') && (yield* noonOf(spot, term)),
        room = spot.fresh && spot.sheet === 'rooms' && spot.cell < 8
      dusky = lamp && (yield* eveningSteps(spot.no, term))
      const leafy =
          noon ||
          dusky ||
          (yield* leafSteps(
            spot.fresh ? `${spot.sheet}:${spot.cell + 1}` : spot.no,
            room ? spot.mood : term,
          )),
        tall = spot.fresh && spot.tall && grownUp(spot, leafy),
        painted = tall || leafy
      if (painted) {
        const [x, y, k] = spot.shot || [0, 0, 1]
        g.drawImage(painted, x * CW, y * CH, k * CW, k * CH, 0, 0, W, H)
        if (tall) tall.width = 0
      } else drawCell(g, spot.sheet, spot.cell, 0, 0, W, H, spot.shot || undefined)
      if (room && !noon && spot.mood !== 'dusk') {
        g.save()
        g.scale(W / CW, H / CH)
        nightPane(g, spot.cell)
        g.restore()
      }
      if (spot.patch && !spot.fresh) patches[spot.patch](g)
      if (spot.mood === 'tv') tvOn(g)
    }
    if (!spot.fresh && outside.has(spot.no) && spot.no !== 12) {
      if (term === 'winter') cover(g, '#e2e8fb', 'multiply')
      if (term === 'fall') cover(g, '#fff0dc', 'multiply')
    }
    if (lamp) lampLight(g, spot, dusky)
    else for (const kind of new Set(wash.split('+'))) repaintLight(g, kind, spot)
    return c
  }
  // 텔레비전을 보는 저녁. 그림 속 화면은 꺼져 있어서 켜 준다. 어떤 방송이든 어울리게 풍경을 둔다.
  function tvOn(g) {
    const [x, y, w, h] = [178, 61, 210, 113].map((n) => (n * W) / 557),
      px = 8,
      put = (u, v, a, b, col) => {
        g.fillStyle = col
        g.fillRect(x + u * w, y + v * h, a * w, b * h)
      }
    for (let v = 0; v < h; v += px) {
      const t = v / h
      g.fillStyle = `rgb(${Math.round(96 + 70 * t)},${Math.round(138 + 56 * t)},${Math.round(196 + 22 * t)})`
      g.fillRect(x, y + v, w, Math.min(px, h - v))
    }
    // 바닷가 풍경. 해와 먼 산, 물결
    put(0.62, 0.2, 0.07, 0.13, '#fff1c9')
    for (const [u, top, wide] of [[0, 0.46, 0.3], [0.05, 0.4, 0.18], [0.66, 0.48, 0.34], [0.74, 0.42, 0.18]]) put(u, top, wide, 0.6 - top, '#7f93c0')
    put(0, 0.6, 1, 0.4, '#5f8fb4')
    for (const [u, v, a] of [[0.08, 0.68, 0.2], [0.54, 0.66, 0.24], [0.3, 0.77, 0.26], [0.7, 0.82, 0.18], [0.04, 0.88, 0.22], [0.46, 0.92, 0.2]]) put(u, v, a, 0.03, '#a9d0de')
    put(0, 0, 1, 0.03, '#dfeaff')
    halo(g, x + w / 2, y + h / 2, 340, '#4a68a8', 0.5)
  }
  function cover(g, col, mode = 'source-over', alpha = 1) {
    g.save()
    g.globalCompositeOperation = mode
    g.globalAlpha = alpha
    g.fillStyle = col
    g.fillRect(0, 0, W, H)
    g.restore()
  }
  function halo(g, x, y, r, col, alpha = 1) {
    const light = g.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, col)
    light.addColorStop(1, 'rgba(0,0,0,0)')
    g.save()
    g.globalCompositeOperation = 'screen'
    g.globalAlpha = alpha
    g.fillStyle = light
    g.fillRect(x - r, y - r, r * 2, r * 2)
    g.restore()
  }
  const slope = (g, ...cols) => {
    const line = g.createLinearGradient(0, 0, 0, H)
    cols.forEach((c, i) => line.addColorStop(i / (cols.length - 1), c))
    return line
  }
  // 밤으로 바꿀 때 켤 등불 [x, y, 반지름]과 불 켜진 창 [x, y]. 553x310 칸 기준이다.
  const lamps = {
    21: {
      lamp: [
        [430, 176, 170],
        [290, 4, 70],
      ],
      lit: [
        [443, 64, 5],
        [451, 64, 5],
        [471, 61, 5],
        [460, 76, 5],
        [443, 89, 5],
        [471, 88, 5],
      ],
    },
    15: {
      lamp: [
        [258, 170, 100],
        [328, 176, 70],
        [403, 182, 80],
        [486, 168, 90],
      ],
      lit: [],
    },
    6: {
      lamp: [
        [116, 100, 90],
        [85, 142, 46],
        [156, 141, 46],
        [214, 136, 30],
        [264, 136, 30],
      ],
      lit: [],
    },
    24: {
      lamp: [[320, 6, 200]],
      lit: [
        [84, 75, 4],
        [89, 86, 4],
        [78, 97, 4],
      ],
    },
    0: {
      lamp: [[286, -8, 200]],
      lit: `303,112 309,126 318,104 327,118 322,131 340,100 346,114 341,128 352,106 362,121 371,104 377,117
        384,98
        392,110 388,127 401,118 434,98 441,112 436,126 449,92 454,108 448,124 230,124 241,130 272,112 276,126`
        .split(/\s+/)
        .map((p) => [...p.split(',').map(Number), 3]),
    },
    2: {
      lamp: [[455, 10, 190]],
      lit: [
        [211, 82, 4],
        [226, 82, 4],
        [213, 104, 4],
        [243, 80, 4],
        [250, 102, 4],
      ],
    },
    5: { lamp: [[300, 60, 170]], lit: [] },
    16: {
      lamp: [[78, 96, 90]],
      lit: [
        [176, 118],
        [250, 120],
        [300, 90],
        [372, 60],
        [420, 96],
        [460, 40],
        [505, 74],
      ],
    },
    13: {
      lamp: [[330, 100, 120]],
      lit: [
        [376, 96],
        [402, 92],
        [440, 88],
      ],
    },
    28: {
      lamp: [
        [152, 137, 60],
        [494, 132, 60],
      ],
      lit: [],
    },
    30: {
      lamp: [[212, 36, 110]],
      lit: [
        [440, 74, 4],
        [452, 82, 4],
        [478, 66, 4],
        [524, 62, 4],
        [534, 76, 4],
        [518, 90, 4],
      ],
    },
  }
  const K = W / CW
  // 밤이면 등을 켜는 방. 1 은 노란 등, 0 은 흰 형광등이다.
  const lampRooms = { 0: 1, 15: 1, 21: 1, 30: 1, 2: 0, 5: 0, 24: 0 }
  // 창 앞에 선 화분 자리(553x310 칸 기준). 밤에는 잎과 꽃만 남기고 사이로 보이는 바깥을 어둡게 한다.
  const pots = {
    0: [
      '194,122 246,122 246,206 201,206 201,186 194,186',
      '178,131 187,131 187,186 178,186',
      '296,154 357,154 357,204 296,204',
      '426,122 458,122 458,163 426,163',
    ],
    21: [
      '350,101 391,101 391,141 350,141',
      '443,104 522,104 522,133 493,133 493,141 443,141',
      '515,133 522,133 522,141 515,141',
      '473,18 523,14 523,70 514,70 514,92 498,92 495,84 488,84 478,72 473,36',
    ],
    24: ['5,76 52,76 52,146 46,146 46,128 5,128', '62,84 80,84 80,146 62,146'],
    30: ['260,85 298,85 298,150 280,150 280,130 260,130'],
  }
  const leafy = (r, g, b) =>
    (g > r - 10 && g > b + 14 && b < 110) ||
    (r > 120 && g > b + 70 && b < 135) ||
    (r > g + 50 && r > b + 22) ||
    (r + g + b < 170 && b < r + 14)
  // 밤이면 없어야 할 햇살. [자리, 이보다 밝으면 햇살(빨강, 초록, 파랑), 그 자리의 본래 색]
  const sunlit = {
    2: [
      ['391,57 553,46 553,167 391,162', [105, 100, 0], [60, 84, 71]],
      ['388,178 553,178 553,244 498,244 498,212 503,208 503,199 388,196', [230, 184, 124], [207, 155, 140]],
      ['368,92 386,92 386,120 368,120', [236, 190, 136], [212, 156, 137]],
      ['303,147 371,147 371,202 303,202', [230, 148, 0], [188, 114, 76]],
      ['470,252 553,250 553,310 470,310', [232, 166, 0], [180, 120, 107]],
      ['350,268 470,268 470,310 350,310', [232, 166, 0], [180, 120, 107]],
    ],
    21: [
      ['88,172 129,165 129,292 88,292', [248, 210, 0], [241, 190, 149]],
      ['108,138 120,138 120,162 108,162', [248, 210, 0], [240, 189, 149]],
      ['136,194 185,190 185,296 136,306', [212, 184, 0], [189, 158, 122]],
      ['186,190 232,183 232,284 186,296', [212, 184, 0], [165, 151, 123]],
      ['328,24 340,24 340,152 328,152', [246, 208, 150], [225, 176, 150]],
      ['228,296 305,292 305,310 228,310', [235, 200, 0], [199, 142, 116]],
    ],
  }
  // 불 켠 저녁의 방. 창밖을 밤으로 바꾸고 벽과 가구에 비친 햇살을 지운다.
  function* eveningSteps(no, term) {
    const key = 'night' + no + term
    if (repainted.has(key)) return recall(repainted, key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      n = CW * CH
    drawCell(g, bgName(no), no % 9, 0, 0, CW, CH)
    let made = null
    try {
      const raw = g.getImageData(0, 0, CW, CH).data,
        base = yield* leafSteps(no, term)
      if (base) g.drawImage(base, 0, 0)
      const shot = g.getImageData(0, 0, CW, CH),
        d = shot.data
      for (const rule of sunlit[no] || []) {
        yield
        unshine(raw, d, rule)
      }
      yield
      const m = sheetOf(CW, CH).getContext('2d', { willReadFrequently: true })
      m.scale(CW / W, CH / H)
      if (panes[no]) {
        glass(m, { no })
        m.fillRect(0, 0, W, H)
      }
      const pane = m.getImageData(0, 0, CW, CH).data,
        zone = pots[no] && maskOf(pots[no]),
        // 화분 자리에서 잎이 아닌 점은 0, 나머지는 1
        leaf = new Uint8Array(n).fill(1)
      if (zone)
        for (let j = 0; j < n * 4; j += 4)
          if (zone[j + 3] > 127 && !leafy(raw[j], raw[j + 1], raw[j + 2])) leaf[j / 4] = 0
      for (let i = 0; i < n; i++) {
        if (i % (CW * 40) === 0) yield
        const j = i * 4
        let a = pane[j + 3] / 255
        if (zone && a < 1 && zone[j + 3] > 127) {
          // 혼자 떨어진 점은 잎이 아니고, 잎에 둘러싸인 점은 잎이다.
          const up = i - CW,
            low = i + CW
          const near =
            leaf[i - 1] +
            leaf[i + 1] +
            leaf[up - 1] +
            leaf[up] +
            leaf[up + 1] +
            leaf[low - 1] +
            leaf[low] +
            leaf[low + 1]
          if (leaf[i] ? near < 3 : near < 7) a = 1
        }
        if (!a) continue
        // 남색을 곱하고 그 위에 짙은 남색을 0.42 만큼 덮는다.
        d[j] += (d[j] * 0.173 + 14.7 - d[j]) * a
        d[j + 1] += (d[j + 1] * 0.196 + 17.6 - d[j + 1]) * a
        d[j + 2] += (d[j + 2] * 0.378 + 42.8 - d[j + 2]) * a
      }
      g.putImageData(shot, 0, 0)
      g.fillStyle = '#ffd982'
      for (const [x, y, size = 6] of lamps[no]?.lit || [])
        if (pane[(Math.round(y + size / 2) * CW + Math.round(x + size / 2)) * 4 + 3] > 200)
          g.fillRect(x, y, size, Math.round(size * 1.2))
      made = c
    } catch {
      // 파일을 바로 연 화면에서는 색을 읽을 수 없어 창유리 자리만 어둡게 덮는다.
    }
    return stash(key, made)
  }
  // 햇살 한 조각을 그 자리의 본래 색으로 덮는다. 번진 가장자리까지 두 겹 넓혀 지운다.
  function unshine(raw, d, [area, [r, gr, b], own]) {
    const inside = maskOf([area]),
      hit = new Uint8Array(CW * CH),
      dim = own[0] * 0.3 + own[1] * 0.59 + own[2] * 0.11,
      lumAt = (j) => raw[j] * 0.3 + raw[j + 1] * 0.59 + raw[j + 2] * 0.11
    const spots = words(area).map((p) => p.split(',').map(Number)),
      span = (k, end) => [
        Math.max(1, Math.min(...spots.map((p) => p[k]))),
        Math.min(end - 1, Math.max(...spots.map((p) => p[k]))),
      ],
      [x0, x1] = span(0, CW),
      [y0, y1] = span(1, CH)
    const sweep = (each) => {
      for (let y = y0; y < y1; y++)
        for (let i = y * CW + x0; i < y * CW + x1; i++) if (inside[i * 4 + 3] > 127) each(i, i * 4)
    }
    let sum = 0,
      count = 0
    sweep((i, j) => {
      if (raw[j] < r || raw[j + 1] < gr || raw[j + 2] < b) return
      hit[i] = 1
      sum += lumAt(j)
      count++
    })
    const near = (v, ring) => v > 0 && v < ring
    for (const ring of [2, 3])
      sweep((i, j) => {
        if (hit[i] || lumAt(j) <= dim * 1.04) return
        if (
          near(hit[i - 1], ring) ||
          near(hit[i + 1], ring) ||
          near(hit[i - CW], ring) ||
          near(hit[i + CW], ring)
        )
          hit[i] = ring
      })
    sweep((i, j) => {
      if (!hit[i]) return
      const k = hit[i] > 1 ? 1 : 0.55 + (0.45 * lumAt(j) * count) / sum
      d[j] = own[0] * k
      d[j + 1] = own[1] * k
      d[j + 2] = own[2] * k
    })
  }
  // 창유리 자리만 남기고 가린다. 화분과 스탠드는 구멍으로 빼 둔다.
  function glass(g, spot) {
    const [sx, sy, sk] = (!spot.fresh && spot.shot) || [0, 0, 1],
      list = panes[spot.no]
    g.beginPath()
    for (const one of Array.isArray(list[0]) ? list : [list]) {
      for (let i = 0; i < one.length; i += 2)
        g[i ? 'lineTo' : 'moveTo'](((one[i] - sx) / sk) * W, ((one[i + 1] - sy) / sk) * H)
      g.closePath()
    }
    g.clip('evenodd')
  }
  // 등을 켠 부엌과 자습실. 창밖만 밤이고 식탁 둘레는 환하다.
  function lampLight(g, spot, painted) {
    const { lamp = [], lit = [] } = lamps[spot.no] || {},
      [sx, sy, sk] = spot.shot || [0, 0, 1],
      at = (x, y) => [((x / CW - sx) / sk) * W, ((y / CH - sy) / sk) * H]
    if (panes[spot.no] && !painted) {
      g.save()
      glass(g, spot)
      cover(g, '#4c56a6', 'multiply')
      cover(g, '#232a66', 'source-over', 0.42)
      for (const [x, y, size = 6] of lit) {
        g.fillStyle = '#ffd982'
        g.fillRect(...at(x, y), (size * K) / sk, (size * 1.2 * K) / sk)
      }
      g.restore()
    }
    const [[lx, ly]] = lamp.length ? lamp : [[CW / 2, CH / 2]],
      [x, y] = at(lx, ly)
    const pool = g.createRadialGradient(x, y, 40, x, y, W * 0.86),
      warm = lampRooms[spot.no]
    const cols = warm
      ? ['#fff0cf', '#f0c4a2', '#a9809c', '#75618f']
      : ['#f6f6ff', '#d5d6ee', '#a4a2ca', '#77739f']
    cols.forEach((c, i) => pool.addColorStop([0, 0.36, 0.72, 1][i], c))
    cover(g, pool, 'multiply')
    halo(g, x, y, 420, warm ? '#7a4218' : '#3c4468', 0.8)
  }
  // 낮으로 그려진 새 그림에서 밤이 보일 곳(553x310 칸 기준)과 나머지를 누르는 색
  const nightPanes = {
    'outside:1': ['177,48 434,48 434,137 236,137 236,107 177,107', '#e6dfee'],
    'outside:2': ['200,61 384,61 384,149 262,149 262,108 200,108', '#f0d6c4'],
    // 휴게소는 불 켜진 가게만 남기고 둘레를 밤으로 바꾼다.
    'outside:5': ['0,0 84,0 85,18 144,50 144,214 133,214 137,299 418,299 424,214 409,214 409,50 468,18 468,0 553,0 553,310 0,310', '#e8d3d2'],
    'outside:7': ['216,60 553,60 553,146 240,146 240,118 216,118', '#dedaec'],
  }
  function repaintLight(g, kind, spot) {
    // 비 오는 거실은 비 오는 날의 빛으로 그려져 있다.
    if (kind === 'rain' && spot.sheet === 'house2') return
    const glow = spot.fresh || (spot.noon && kind !== 'night') ? spot.light : lightOf[spot.no]
    const dark = 'nxlmch'.includes(glow)
    const [sx, sy, sk] = (!spot.fresh && spot.shot) || [0, 0, 1],
      at = (x, y) => [((x / CW - sx) / sk) * W, ((y / CH - sy) / sk) * H]
    const late = kind === 'night' && spot.fresh && nightPanes[spot.sheet + ':' + (spot.cell + 1)]
    if (late) {
      // 창이 어디인지 아는 새 실내 그림은 창밖만 밤으로 바꾸고 방에는 등을 켜 둔다.
      const [area, tone] = late
      g.save()
      g.beginPath()
      words(area).forEach((p) => g.lineTo(...p.split(',').map((n) => +n * K)))
      g.clip()
      cover(g, '#4c56a6', 'multiply')
      cover(g, '#1d2458', 'source-over', 0.5)
      g.restore()
      cover(g, tone, 'multiply')
    } else if (kind === 'night' && !dark && spot.fresh && !outside.has(spot.no)) {
      // 창이 어디인지 모르는 새 실내 그림은 방에 불을 켠 저녁으로만 낮춘다.
      cover(g, slope(g, '#b795a6', '#c9a08f', '#8d76a0'), 'multiply')
      halo(g, W * 0.5, H * 0.02, 420, '#7a4a22', 0.8)
    } else if (kind === 'night' && !dark) {
      cover(g, slope(g, '#40418a', '#565098', '#4a3f7c'), 'multiply')
      const { lamp = [], lit = [] } = (!spot.fresh && lamps[spot.no]) || {}
      for (const [x, y] of lit) {
        g.fillStyle = '#ffd982'
        g.fillRect(...at(x, y), (6 * K) / sk, (7 * K) / sk)
      }
      for (const [x, y, r] of lamp) {
        halo(g, ...at(x, y), (r * K) / sk, '#c9762f', 0.95)
        halo(g, ...at(x, y), (r * K * 0.45) / sk, '#ffcf80', 0.55)
      }
    }
    if (kind === 'dusk' && !dark && glow !== 's') {
      cover(g, slope(g, '#ffb68a', '#f4a08c', '#c98aa6'), 'multiply', spot.noon ? 0.62 : 1)
      halo(g, W * 0.72, H * 0.3, 460, '#a4502a', 0.7)
    }
    if (kind === 'dawn') {
      cover(g, slope(g, '#4a5596', '#c98f94', '#5d5a92'), 'multiply')
      halo(g, W * 0.42, H * 0.52, 420, '#8a4a30', 0.8)
    }
    if (kind === 'rain' && dark) cover(g, '#b7bbdb', 'multiply')
    if (kind === 'snow' && dark) cover(g, '#dfe4fa', 'multiply')
    if ((kind === 'rain' || kind === 'snow') && !dark) {
      // 파란 하늘에 비가 내리지 않게 색을 빼고 위쪽에 구름을 덮는다.
      const wet = kind === 'rain'
      cover(g, '#808080', 'saturation', wet ? 0.5 : 0.36)
      if (outside.has(spot.no))
        cover(g, slope(g, wet ? '#8f99b4' : '#c5cde2', '#8f99b400'), 'source-over', 0.62)
      cover(g, wet ? slope(g, '#98a1c2', '#a9adca', '#9191b6') : '#d5def4', 'multiply')
    }
  }
  // ── 코드로 그린 장면 ──────────────────────────────────
  // 지금 그림에 없는 닫힌 방문, 엘리베이터, 현관. 새 그림이 오면 저절로 물러난다.
  // 한 점씩 빛을 셈해 560x315 로 그리고 두 배로 키운다.
  const sketches = (() => {
    const SW = 560,
      SH = 315,
      rgb = (h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16) / 255),
      dice = (x, y) => {
        const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
        return v - Math.floor(v)
      },
      // 부드럽게 이어지는 얼룩. 나뭇결과 벽지의 고르지 않은 색에 쓴다.
      cloud = (x, y) => {
        const a = Math.floor(x),
          b = Math.floor(y),
          u = x - a,
          v = y - b,
          mix = (p, q, t) => p + (q - p) * t * t * (3 - 2 * t)
        return mix(mix(dice(a, b), dice(a + 1, b), u), mix(dice(a, b + 1), dice(a + 1, b + 1), u), v)
      },
      grid = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    // 네모난 방 안. 안쪽 벽(box)을 마주 보고 선다. look 은 [바탕색, 빛] 을 돌려준다.
    function* room(box, vx, vy, look, steps = 13) {
      const c = sheetOf(SW, SH),
        g = c.getContext('2d'),
        shot = g.createImageData(SW, SH),
        [l, t, r, b] = box
      for (let y = 0; y < SH; y++) {
        if (y % 8 === 0) yield
        for (let x = 0; x < SW; x++) {
          const sides = {
            back: 1,
            left: (x - vx) / (l - vx),
            right: (x - vx) / (r - vx),
            roof: (y - vy) / (t - vy),
            floor: (y - vy) / (b - vy),
          }
          let side = 'back'
          for (const name in sides) if (sides[name] > sides[side]) side = name
          const k = sides[side],
            u = vx + (x - vx) / k,
            v = vy + (y - vy) / k
          const [skin, light] = look(side, u, v, 300 * (1 - 1 / k), x, y),
            tone = skin.map((n, i) => n * light[i]),
            lum = tone[0] * 0.3 + tone[1] * 0.59 + tone[2] * 0.11,
            // 밝기를 몇 층으로 끊고 사이는 점으로 섞는다.
            cut = Math.floor(lum * steps + (grid[(y % 4) * 4 + (x % 4)] + 0.5) / 16) / steps,
            put = lum > 0.002 ? cut / lum : 0,
            i = (y * SW + x) * 4
          for (let n = 0; n < 3; n++) shot.data[i + n] = 255 * Math.min(1, tone[n] * (put * 0.72 + 0.28))
          shot.data[i + 3] = 255
        }
      }
      g.putImageData(shot, 0, 0)
      return c
    }
    const once = (make) => {
      let c = null
      return function* () {
        return (c ||= yield* make())
      }
    }
    // 그림 위에 네모를 얹는 붓. tilt 는 옆벽에 걸린 것의 기울기다.
    const brushOn = (c) => {
      const g = c.getContext('2d')
      const rect = (x, y, w, h, col) => {
        g.fillStyle = col
        g.fillRect(x, y, w, h)
      }
      const hang = (x, y, tilt, paint) => {
        g.save()
        g.transform(1, tilt, 0, 1, x, y)
        paint()
        g.restore()
      }
      return [rect, hang, g]
    }
    // 글자표로 찍는 작은 도트 그림
    const stamp = (rect, x, y, rows, cols, px = 1) =>
      rows.forEach((row, j) =>
        [...row].forEach((n, i) => n !== '.' && rect(x + i * px, y + j * px, px, px, cols[n])),
      )

    // 어두운 복도 끝의 아이 방. 문 밑으로 불빛이 샌다.
    const shutDoor = once(function* () {
      const box = [146, 14, 424, 262],
        door = [226, 48, 354, 262],
        paper = rgb('b9a3c4'),
        wood = rgb('c78a5c'),
        trim = rgb('e6cdb4'),
        plank = rgb('b87a50')
      const c = yield* room(box, 290, 142, (side, u, v, far, x, y) => {
        const gap = Math.max(door[0] - u, 0, u - door[2]),
          low = Math.max(0, 262 - v),
          reach = Math.hypot(gap, low * 0.9, far),
          // 빛은 바닥으로 길게 눕고, 벽과 문짝에는 조금만 되비친다.
          spill =
            (Math.exp(-reach / 34) * 1.5 + Math.exp(-reach / 105) * 0.4) * (side === 'floor' ? 1.12 : 0.42),
          hall = side === 'left' ? 0.5 : 0.34,
          back = Math.exp(-Math.pow((far - 210) / 120, 2)) * 0.32
        const light = [
          0.3 + hall * 0.2 + spill + back,
          0.22 + hall * 0.16 + spill * 0.76 + back * 0.72,
          0.38 + hall * 0.2 + spill * 0.36 + back * 0.5,
        ]
        const dim = (k) => light.map((n) => n * k)
        if (side === 'floor') {
          const lane = Math.floor((u + 6) / 23),
            seam = (u + 6) % 23 < 0.9,
            cross = Math.abs(((far + lane * 71) % 118) - 59) < 1.4,
            vein = cloud(u * 0.9 + lane * 9, far * 0.05) * 0.3 + 0.82
          return [plank, dim((seam || cross ? 0.5 : vein) * (0.94 + dice(lane, 3) * 0.14))]
        }
        if (side === 'roof') return [paper, dim(0.5)]
        const rail = v > 250 && !(side === 'back' && gap < 11),
          crown = v < 21
        if (rail || crown) return [trim, dim(rail && v < 251.4 ? 0.62 : crown && v > 19.4 ? 0.6 : 0.92)]
        const across = side === 'back' ? u : far * 0.6,
          stripe = Math.floor(across / 7) % 2 ? 1 : 0.93
        if (side !== 'back') return [paper, dim(stripe * (0.76 + cloud(across * 0.08, v * 0.05) * 0.14))]
        const [l, t, r] = door
        if (u > l - 11 && u < r + 11 && v > t - 11) {
          if (u < l || u > r || v < t) {
            const lip = u < l - 9 || u > r + 9 || v < t - 9
            return [trim, dim(lip ? 0.66 : u > r || v < t ? 0.86 : 1)]
          }
          if (v > 259)
            return [
              [1, 0.92, 0.6],
              [1.3, 1.2, 1.1],
            ]
          if (u < l + 1.4)
            return [
              [1, 0.78, 0.42],
              [0.9, 0.9, 0.8],
            ]
          if (u > r - 1.2 || v < t + 1.2) return [wood, dim(0.3)]
          // 위아래 두 칸으로 파인 문짝
          const cut = [
            [l + 19, t + 18, r - 19, t + 92],
            [l + 19, t + 112, r - 19, 246],
          ].find((p) => u > p[0] - 3 && u < p[2] + 3 && v > p[1] - 3 && v < p[3] + 3)
          let k = 0.86 + cloud(u * 0.55, v * 0.035) * 0.26 + (cloud(u * 1.7, v * 0.06) > 0.8 ? -0.12 : 0)
          if (cut) {
            const edge = Math.min(u - cut[0], cut[2] - u, v - cut[1], cut[3] - v)
            if (edge < 1.6) k *= u - cut[0] < 1.6 || v - cut[1] < 1.6 ? 0.5 : 1.36
            else k *= 0.9
          }
          return [wood, dim(k)]
        }
        return [paper, dim(stripe * (0.9 + cloud(u * 0.06, v * 0.05) * 0.16))]
      })
      const [rect, hang, g] = brushOn(c)
      // 손잡이
      rect(333, 158, 11, 24, '#2b1b33')
      rect(334, 159, 9, 22, '#a9793f')
      rect(335, 160, 3, 20, '#e2b566')
      rect(317, 165, 21, 6, '#2b1b33')
      rect(318, 166, 20, 3, '#f1cd7e')
      rect(318, 169, 20, 1, '#a9793f')
      // 문에 붙인 쪽지와 별
      rect(270, 74, 41, 28, '#2b1b33')
      rect(271, 75, 39, 26, '#cdb8bd')
      rect(271, 75, 39, 2, '#e4d2cf')
      rect(286, 71, 9, 6, '#c86f86')
      g.font = '700 14px Gal, sans-serif'
      g.textAlign = 'center'
      g.fillStyle = '#4a3357'
      g.fillText('노크!', 290, 95)
      // 벽의 액자와 전등 스위치
      const frame = (x, y, w, h, tilt, art) =>
        hang(x, y, tilt, () => {
          rect(-1, -1, w + 2, h + 2, '#23172c')
          rect(0, 0, w, h, '#6b4a45')
          rect(3, 3, w - 6, h - 6, '#a898b3')
          art(w, h)
        })
      frame(52, 74, 40, 52, 0.27, (w, h) => {
        rect(3, h - 20, w - 6, 17, '#5d6a8c')
        rect(9, h - 28, 9, 12, '#4d3b52')
        rect(20, h - 24, 7, 10, '#6b4a5e')
        rect(10, h - 33, 7, 7, '#c79c92')
        rect(20, h - 30, 6, 6, '#c79c92')
      })
      frame(102, 92, 26, 36, 0.24, (w, h) => {
        rect(3, h - 14, w - 6, 11, '#59705f')
        rect(12, 7, 6, 6, '#d3b06d')
      })
      rect(382, 150, 13, 19, '#2b1b33')
      rect(383, 151, 11, 17, '#b8a4b6')
      rect(386, 155, 5, 9, '#8d7893')
      rect(386, 155, 5, 4, '#d8c6d2')
      return c
    })

    // 아파트 엘리베이터 안. 문을 보고 선다.
    const elevator = once(function* () {
      const box = [150, 22, 410, 268],
        steel = rgb('b4bccb'),
        warm = rgb('dfae86'),
        stone = rgb('8a7396')
      const c = yield* room(box, 280, 138, (side, u, v, far, x, y) => {
        const lamp = Math.exp(-Math.pow((v - 20) / 190, 2)),
          deep = 0.94 - (far / 300) * 0.2,
          light = [0.6 + lamp * 0.5, 0.55 + lamp * 0.47, 0.7 + lamp * 0.27].map((n) => n * deep),
          dim = (k) => light.map((n) => n * k),
          brush = 0.93 + cloud(u * 1.3, v * 0.012) * 0.13
        if (side === 'roof') {
          const pane = Math.abs(u - 280) < 78 && far > 24 && far < 210
          return pane
            ? [
                [1, 0.98, 0.9],
                [1.1, 1.1, 1.1],
              ]
            : [warm, dim(0.8)]
        }
        if (side === 'floor') {
          const seam = Math.abs((u - 20) % 52) < 0.9 || Math.abs((far % 74) - 37) < 1,
            grit = dice(Math.floor(x / 2), Math.floor(y / 2))
          return [stone, dim(seam ? 0.55 : grit > 0.93 ? 1.28 : grit < 0.08 ? 0.72 : 0.94)]
        }
        if (side !== 'back') {
          if (v > 252) return [steel, dim(0.52)]
          // 손잡이 봉과 그 아래 판
          if (Math.abs(v - 172) < 3.2) return [steel, dim(v < 171 ? 1.4 : 0.74)]
          if (Math.abs(v - 177) < 1.8) return [steel, dim(0.45)]
          if (side === 'left' && v > 40 && v < 156 && far > 14 && far < 250) {
            const glare = Math.floor((far * 0.9 + v) / 26) % 5
            return [
              [0.7, 0.79, 0.86],
              dim(v < 43 || v > 153 ? 0.6 : glare === 0 ? 1.34 : glare === 1 ? 1.16 : 0.98),
            ]
          }
          return [
            warm,
            dim((Math.abs((far % 60) - 30) < 0.8 ? 0.7 : 0.86) * (0.95 + cloud(far * 0.1, v * 0.4) * 0.08)),
          ]
        }
        // 문틀과 두 짝 문
        if (u > 178 && u < 366 && v > 58) {
          if (u < 186 || u > 358 || v < 66) return [steel, dim(u < 180 || v < 60 ? 1.28 : 0.72)]
          const seam = Math.abs(u - 272)
          if (seam < 0.8) return [steel, dim(0.22)]
          if (seam < 3) return [steel, dim(u < 272 ? 0.78 : 1.3)]
          const sheen = Math.exp(-Math.pow((((u + v * 0.22) % 86) - 40) / 13, 2)) * 0.24
          return [steel, dim((0.86 + sheen) * brush)]
        }
        if (v > 256) return [steel, dim(0.5)]
        return [steel, dim(0.78 * brush)]
      })
      const [rect, hang] = brushOn(c)
      // 층 표시
      rect(236, 30, 72, 23, '#241a33')
      rect(238, 32, 68, 19, '#120d1f')
      const up = ['...#...', '..###..', '.#####.', '#######', '.......', '#######']
      stamp(rect, 246, 34, up, { '#': '#ffb14a' }, 2)
      stamp(rect, 270, 34, ['.#..###', '##....#', '.#..###', '.#..#..', '###.###'], { '#': '#ff6a4d' }, 3)
      // 층 단추
      rect(376, 92, 24, 104, '#4a4660')
      rect(377, 93, 22, 102, '#dfe3ec')
      rect(377, 93, 22, 2, '#ffffff')
      for (let i = 0; i < 14; i++) {
        const x = 380 + (i % 2) * 9,
          y = 99 + Math.floor(i / 2) * 13,
          lit = i === 9
        rect(x, y, 7, 8, '#3b3450')
        rect(x + 1, y + 1, 5, 6, lit ? '#ffb14a' : '#a9afc2')
        rect(x + 1, y + 1, 5, 2, lit ? '#fff0b8' : '#eef1f6')
      }
      // 옆벽에 붙은 관리사무소 안내문
      const note = (x, y, w, h, tilt, col, lines) =>
        hang(x, y, tilt, () => {
          rect(-1, -1, w + 2, h + 2, '#8b7a7d')
          rect(0, 0, w, h, '#fbf6ea')
          rect(3, 4, w - 6, 5, col)
          for (let i = 0; i < lines; i++) rect(4, 14 + i * 6, w - 8 - (i % 3) * 5, 2, '#a79fae')
        })
      note(436, 66, 34, 50, -0.3, '#d9705a', 5)
      note(484, 52, 40, 60, -0.36, '#4f86b8', 7)
      return c
    })

    // 센서등이 켜진 현관. 거실 쪽에서 문을 본다.
    const door = once(function* () {
      const box = [170, 20, 396, 246],
        gate = [218, 46, 340, 246],
        paper = rgb('d9bfae'),
        steel = rgb('8b6d62'),
        trim = rgb('efe0cd'),
        closet = rgb('f0dfca'),
        tile = rgb('cbb9b4'),
        plank = rgb('c58a58')
      const c = yield* room(box, 282, 132, (side, u, v, far, x, y) => {
        // 등은 문 바로 앞 천장에 있다. 멀어질수록 보랏빛 저녁이 된다.
        const d = Math.hypot(u - 280, (v - 18) * 0.72, (far - 46) * 1.15),
          lamp = 1.66 / (1 + (d / 112) ** 2),
          light = [0.33 + lamp * 0.9, 0.25 + lamp * 0.72, 0.43 + lamp * 0.38],
          dim = (k) => light.map((n) => n * k)
        if (side === 'roof') {
          const disc = Math.hypot(u - 280, (far - 46) * 0.9)
          if (disc < 19)
            return [
              [1, 0.96, 0.8],
              [1.2, 1.2, 1.2],
            ]
          return [paper, dim(disc < 22 ? 0.6 : 0.84)]
        }
        if (side === 'floor') {
          if (far < 58) {
            const line = Math.abs((u - 12) % 32) < 0.8 || Math.abs((far % 29) - 14) < 0.7
            return [
              tile,
              dim(line ? 0.66 : 0.92 + dice(Math.floor((u - 12) / 32), Math.floor((far + 15) / 29)) * 0.12),
            ]
          }
          if (far < 63) return [trim, dim(far < 59.4 ? 0.42 : 1.12)]
          const lane = Math.floor((u + 4) / 21),
            seam = (u + 4) % 21 < 0.9,
            cross = Math.abs(((far + lane * 53) % 96) - 48) < 1.2
          return [
            plank,
            dim((seam || cross ? 0.55 : 0.84 + cloud(u * 0.9 + lane * 7, far * 0.05) * 0.28) * 1.02),
          ]
        }
        if (side === 'left') {
          // 천장까지 짠 신발장. 가운데 선반에 열쇠와 화분을 둔다.
          if (far < 8) return [paper, dim(0.86)]
          const shelf = v > 118 && v < 148 && far > 12
          if (shelf) return [rgb('b98a68'), dim(v > 144 ? 1.2 : 0.5 + ((v - 118) / 30) * 0.36)]
          const leaf = (far - 8) % 46,
            lip = leaf < 1 || Math.abs(v - 117) < 1 || Math.abs(v - 149) < 1 || v < 23 || v > 236
          if (lip) return [closet, dim(0.52)]
          if (leaf > 38 && leaf < 41 && ((v > 92 && v < 110) || (v > 156 && v < 174)))
            return [rgb('c79b58'), dim(1.25)]
          return [closet, dim(0.88 + (leaf < 2.4 ? 0.16 : 0))]
        }
        if (v > 235 && !(side === 'back' && u > gate[0] - 8 && u < gate[2] + 8))
          return [trim, dim(v < 236.4 ? 0.62 : 0.94)]
        if (side === 'right') {
          // 온몸이 비치는 거울
          if (far > 14 && far < 62 && v > 40 && v < 224) {
            if (far < 17 || far > 59 || v < 43 || v > 221) return [rgb('a8714a'), dim(1)]
            const glare = Math.floor((far * 1.4 + v * 0.8) / 24) % 6
            return [[0.74, 0.76, 0.84], dim(glare === 0 ? 1.3 : glare === 1 ? 1.12 : 0.9)]
          }
          return [paper, dim(0.88 + cloud(far * 0.08, v * 0.06) * 0.04)]
        }
        const [l, t, r] = gate
        if (u > l - 8 && u < r + 8 && v > t - 8) {
          if (u < l || u > r || v < t) return [steel, dim(u < l - 6 || v < t - 6 ? 1.2 : 0.62)]
          if (u < l + 1 || u > r - 1 || v < t + 1) return [steel, dim(0.3)]
          // 세로로 길게 눌러 낸 두 줄과 가운데 판
          const groove = [l + 24, l + 28, r - 40, r - 36].findIndex((at) => Math.abs(u - at) < 1),
            sheen = Math.exp(-(((u - l - 60) / 22) ** 2)) * 0.12
          if (groove >= 0 && v > t + 14 && v < 232) return [steel, dim(groove % 2 ? 1.34 : 0.55)]
          return [steel, dim((0.92 + sheen) * (0.95 + cloud(u * 1.1, v * 0.03) * 0.1))]
        }
        return [paper, dim(0.96 + cloud(u * 0.06, v * 0.06) * 0.04)]
      })
      const [rect, hang] = brushOn(c)
      // 문을 천천히 닫아 주는 팔
      rect(292, 50, 34, 9, '#3a2838')
      rect(293, 51, 32, 7, '#b7aeb6')
      rect(293, 51, 32, 2, '#dcd5d8')
      rect(268, 48, 26, 2, '#3a2838')
      rect(268, 47, 26, 1, '#cfc6cb')
      // 밖을 보는 구멍
      rect(275, 96, 8, 8, '#3a2838')
      rect(276, 97, 6, 6, '#c9a86c')
      rect(278, 99, 2, 2, '#1d1424')
      // 번호 자물쇠와 손잡이
      rect(315, 122, 17, 44, '#1d1424')
      rect(316, 123, 15, 42, '#332a40')
      rect(316, 123, 15, 1, '#6c6080')
      for (let i = 0; i < 12; i++)
        rect(
          319 + (i % 3) * 4,
          128 + Math.floor(i / 3) * 5,
          2,
          2,
          i === 9 || i === 11 ? '#5fd0ff' : '#c9f0ff',
        )
      rect(319, 151, 10, 2, '#7be3a0')
      rect(311, 156, 21, 6, '#1d1424')
      rect(312, 157, 19, 4, '#d8d2da')
      rect(312, 157, 19, 1, '#ffffff')
      // 신발장 가운데 선반의 화분과 열쇠
      stamp(
        rect,
        122,
        126,
        ['.g.G.g..', 'gGgGgG..', '.GgGg...', '..GG....', '.oooo...', '.oOOo...', '.oOOo...'],
        {
          g: '#8fbf5c',
          G: '#4f8a46',
          o: '#a9573f',
          O: '#d97f56',
        },
        3,
      )
      // 바닥에 벗어 둔 신발. 어른 구두와 단화, 아이 운동화
      const shoe = {
        k: '#2a1c33',
        b: '#4b3a4f',
        B: '#786177',
        t: '#b98a6c',
        T: '#e0b893',
        r: '#c9473f',
        R: '#ef7a62',
        w: '#fff6e6',
      }
      const pair = (x, y, rows, gap) => [0, gap].forEach((dx) => stamp(rect, x + dx, y, rows, shoe, 2))
      pair(210, 252, ['..kkkkk...', '.kbbbbbk..', 'kbBBbbbbk.', 'kbbbbbbbbk', 'kkkkkkkkkk'], 22)
      pair(258, 256, ['..kkkk....', '.ktttTk...', 'kttTTTTk..', 'kkkkkkkk..'], 18)
      pair(299, 252, ['..kkkk....', '.krrrRkk..', 'krwrwrRRk.', 'kwwwwwwwwk', 'kkkkkkkkkk'], 22)
      // 구석에 세워 둔 젖은 우산
      hang(368, 176, 0, () => {
        rect(4, 0, 3, 14, '#2a1c33')
        rect(5, 1, 1, 12, '#d9a765')
        rect(1, -3, 6, 3, '#2a1c33')
        rect(2, -2, 4, 1, '#d9a765')
        for (let i = 0; i < 48; i++) {
          const w = 9 - Math.abs(i - 14) * 0.17
          rect(5.5 - w / 2 - 1, 14 + i, w + 2, 1, '#241a3c')
          rect(5.5 - w / 2, 14 + i, w, 1, '#3f4f8f')
          rect(5.5 - w / 2, 14 + i, w * 0.32, 1, '#6d84c8')
        }
        rect(5, 62, 1, 7, '#d9d2dc')
      })
      return c
    })
    return { shutDoor, elevator, door }
  })()

  // ── 인물 ──────────────────────────────────────────────
  // 칸마다 가까운 눈 상자, 먼 눈 상자, 정수리, 턱, 아래 끝.
  // 웃느라 감은 눈과 눈물 고인 눈은 깜빡이지 않게 얼굴 가운데만 적는다.
  const faces = {
    kids: `217 188 259 223 303 179 332 213 53 300 435 / 207 150 249 183 290 145 319 177 29 268 435 /
      223 155 268 187 305 170 332 201 17 278 435 / 200 136 245 166 287 136 316 165 8 258 435 /
      210 178 251 212 299 169 327 204 36 300 434 / 204 148 247 178 289 160 315 189 13 278 435 /
      204 146 245 175 284 163 312 191 9 280 434 / 203 134 246 157 288 145 319 165 4 272 434`,
    quiet: `209 242 256 263 294 243 322 265 51 328 437 / 203 209 249 233 286 215 315 238 33 300 437 /
      218 214 265 239 298 225 326 247 5 320 437 / 217 157 259 183 299 148 329 172 14 268 437 /
      207 224 253 249 293 225 322 250 29 322 440 / 203 184 248 210 284 198 311 221 7 297 439 /
      211 188 253 214 287 209 315 231 9 308 439 / 222 145 266 163 304 164 330 183 4 283 439`,
    cheer: `260 37 300 439 / 179 148 225 184 265 126 297 159 13 272 439 / 280 12 295 439 /
      177 134 224 168 269 116 302 142 8 268 439 / 261 18 297 441 / 187 140 232 177 273 129 305 163 6 283 440 /
      240 5 290 441 / 187 132 230 168 278 118 313 151 5 275 441`,
    phone: `242 195 287 225 313 217 340 243 8 288 440 / 203 181 249 211 280 198 308 223 14 290 440 /
      202 191 247 218 276 211 303 234 13 298 440 / 207 178 251 202 283 200 310 219 11 293 440 /
      236 166 279 193 307 188 334 211 3 277 442 / 209 147 251 174 282 169 310 193 3 272 442 /
      209 150 246 175 276 178 303 200 3 276 442 / 218 141 261 166 292 168 319 190 3 276 442`,
    focus: `222 252 265 282 303 257 331 285 59 340 442 / 217 229 260 260 296 236 325 264 47 325 442 /
      244 238 290 269 321 253 350 278 17 335 443 / 238 224 285 253 320 237 349 262 32 322 442 /
      217 236 261 268 298 245 326 272 44 322 442 / 214 222 256 253 288 237 317 263 26 322 442 /
      218 219 261 248 293 241 320 262 25 326 442 / 238 216 281 242 316 236 342 255 22 328 442`,
    family: `217 162 259 194 298 152 326 182 33 280 437 / 220 169 260 197 296 154 324 183 30 287 437 /
      214 155 253 175 293 145 320 164 19 283 437 / 215 155 252 177 291 144 318 168 16 282 437 /
      222 147 260 175 300 142 327 172 17 279 439 / 207 152 245 183 287 141 316 171 26 283 439 /
      202 150 245 182 285 141 314 172 16 278 439 / 230 163 273 194 313 149 341 180 14 281 439`,
    years: `234 181 277 204 313 166 340 189 33 297 438 / 229 182 269 205 306 165 331 190 27 297 438 /
      220 164 261 187 298 153 325 174 16 292 438 / 233 196 273 211 311 190 333 205 16 310 438 /
      214 148 259 178 299 139 329 168 14 272 442 / 217 145 257 173 296 131 324 160 16 268 442 /
      209 144 245 169 286 140 312 165 6 276 442 / 215 134 252 155 290 133 316 156 6 272 442`,
    home: `215 177 261 208 303 172 331 202 21 296 442 / 233 180 280 212 315 183 345 214 21 292 442 / 224 171
      271 202 308 178 336 205 22 291 442 / 217 154 263 185 300 154 328 182 21 275 442 / 212 176 258 208 300
      178 328 209 21 297 442 / 226 175 269 201 304 182 334 207 21 296 442 / 219 168 264 193 299 177 327 201
      20 292 442 / 217 155 259 178 297 166 325 189 21 286 442`,
    uneasy: `225 188 272 218 311 180 339 205 22 302 442 / 247 198 291 227 323 192 351 218 22 300 442 / 237
      185 281 213 320 177 347 205 22 298 442 / 228 166 272 192 308 154 336 180 21 281 442 / 230 190 274 221
      311 186 338 213 20 305 442 / 237 181 281 209 317 180 345 205 20 298 442 / 235 176 279 200 311 174 339
      200 20 297 442 / 228 165 272 188 305 163 330 187 25 290 442`,
    sulky: `206 214 250 238 291 202 320 227 21 305 442 / 236 215 280 239 312 214 340 236 21 302 442 / 223
      207 267 233 302 201 330 225 21 298 442 / 228 185 272 209 304 179 331 203 22 282 442 / 203 203 247 228
      284 201 312 223 20 303 442 / 205 196 249 219 282 200 310 221 20 300 442 / 212 187 256 209 286 195 315
      216 21 300 442 / 212 174 256 195 289 183 316 204 20 294 442`,
    sleepy: `216 221 260 240 303 210 333 229 21 321 442 / 240 223 288 245 325 218 355 240 21 317 442 / 224
      204 276 227 315 203 344 223 21 308 442 / 218 191 266 215 303 190 333 213 35 300 442 / 210 208 256 231
      298 207 329 229 21 315 442 / 231 207 275 227 310 208 339 230 21 315 442 / 219 198 268 218 307 205 333
      224 20 311 442 / 221 191 264 211 299 198 328 220 33 304 442`,
    giggle: `222 209 267 241 303 220 332 251 21 321 442 / 240 222 284 251 313 235 341 264 22 327 442 / 232
      209 279 238 311 224 340 249 22 323 442 / 227 198 271 226 305 212 336 241 21 318 442 / 213 200 260 232
      295 209 324 244 21 317 442 / 230 199 273 231 296 210 326 241 21 318 442 / 218 193 262 218 297 208 326
      233 21 316 442 / 234 191 273 215 307 203 336 228 24 315 442`,
    homefocus: `209 228 252 259 280 235 315 260 30 318 442 / 230 229 276 260 304 238 336 267 21 321 442 /
      213 220 262 251 292 230 325 260 31 310 442 / 216 212 266 242 294 218 327 247 28 301 442 / 220 210 266
      240 302 225 330 249 20 317 442 / 225 213 266 240 301 228 329 251 23 322 442 / 229 205 272 232 300 215
      331 244 22 312 442 / 237 205 281 232 309 214 338 241 30 313 442`,
    proud: `203 172 248 202 289 166 317 194 21 290 442 / 237 173 280 201 314 177 342 203 21 291 442 / 222
      156 269 187 305 161 333 188 21 278 442 / 212 146 258 176 296 145 325 172 21 266 442 / 198 168 244 198
      283 169 312 198 21 294 442 / 220 165 262 192 298 173 327 199 20 292 442 / 217 158 259 185 289 165 319
      191 20 286 442 / 216 145 257 168 294 158 322 179 20 282 442`,
    startled: `212 162 262 201 300 158 329 196 21 292 442 / 242 166 288 205 321 166 348 204 21 291 442 / 228
      151 277 189 313 150 341 188 21 284 442 / 222 141 270 179 306 139 335 178 21 271 442 / 210 163 260 203
      297 164 326 202 20 296 442 / 233 158 280 195 316 163 345 200 20 296 442 / 227 150 275 187 310 158 338
      194 20 292 442 / 226 138 271 173 310 147 337 183 21 286 442`,
    momdad1: `228 183 274 215 304 169 331 196 21 302 442 / 236 183 281 214 309 169 340 197 22 300 442 / 236
      180 280 206 315 168 345 194 21 306 442 / 243 185 282 212 315 178 340 201 22 312 442 / 242 188 281 212
      308 173 334 192 20 299 442 / 231 188 276 210 310 173 340 193 21 300 442 / 236 180 287 204 317 170 347
      189 20 303 442 / 240 187 281 211 314 173 345 194 21 305 442`,
    momdad2: `214 181 264 210 298 163 330 191 22 302 442 / 230 183 277 212 303 166 336 194 21 304 442 / 223
      177 271 205 303 165 335 191 21 304 442 / 232 179 282 207 309 170 342 198 21 312 442 / 268 20 301 442 /
      270 21 301 442 / 277 20 301 442 / 280 20 305 442`,
    momdad3: `231 186 276 215 304 172 334 199 21 309 442 / 239 187 285 217 311 170 342 199 21 308 442 / 240
      181 282 208 312 167 340 194 22 310 442 / 242 187 284 213 312 177 343 202 22 315 442 / 241 185 282 216
      307 169 338 197 21 303 442 / 240 184 285 212 313 166 344 194 21 307 442 / 244 175 286 205 318 164 346
      190 21 305 442 / 242 182 283 208 315 170 343 194 20 310 442`,
    momdad4: `226 211 281 238 304 212 335 238 21 315 442 / 234 215 281 240 309 216 341 242 21 322 442 / 232
      205 275 229 300 212 331 237 21 320 442 / 241 215 284 240 310 221 341 245 21 323 442 / 255 177 298 207
      322 176 353 203 21 305 442 / 251 181 295 212 319 175 351 203 21 307 442 / 242 170 290 200 320 166 351
      197 20 309 442 / 256 184 299 211 323 182 356 211 21 317 442`,
    people1: `266 21 279 442 / 236 182 280 207 304 170 332 193 21 296 442 / 207 161 251 186 286 147 316 172
      22 280 442 / 234 171 277 196 300 163 332 189 22 280 442 / 226 156 266 183 292 148 321 175 20 275 442 /
      219 155 259 178 289 140 319 165 20 268 441 / 232 142 276 168 298 134 325 154 20 269 441 / 231 136 275
      160 295 130 323 150 21 267 441`,
    people2: `286 22 298 442 / 218 156 261 182 294 145 323 170 22 285 442 / 221 150 263 175 288 143 322 170
      24 285 442 / 206 148 250 178 282 138 312 165 21 280 442 / 221 159 266 188 295 150 326 177 20 276 442 /
      217 154 255 177 284 140 316 164 20 283 442 / 225 140 267 166 288 134 322 160 28 273 442 / 268 20 281
      442`,
    buddy: `221 166 270 199 316 148 344 180 27 288 442 / 209 158 259 189 302 148 330 178 21 284 442 / 216
      164 264 195 308 154 336 183 21 287 442 / 212 152 261 181 304 141 332 170 21 278 442 / 216 155 263 185
      308 147 336 177 21 286 442 / 212 142 259 169 306 141 334 168 21 278 441 / 213 146 260 170 304 143 332
      166 20 279 441 / 213 137 261 162 303 135 331 157 20 274 441`,
    buddy2: `213 187 257 211 297 175 329 199 21 301 442 / 233 176 275 199 314 167 342 188 21 295 442 / 231
      179 271 203 306 170 334 191 22 299 442 / 226 174 266 197 300 168 328 187 21 299 442 / 221 186 266 221
      301 172 329 202 20 311 442 / 211 169 256 194 297 159 325 185 20 301 442 / 242 217 289 244 328 219 356
      244 21 320 442 / 256 210 305 237 337 213 369 241 20 322 442`,
    grown: `212 150 255 178 289 145 316 169 21 259 442 / 215 150 257 177 291 145 319 170 21 259 442 / 212
      151 255 178 288 145 315 169 21 259 442 / 213 150 256 178 290 143 318 170 21 259 442 / 216 141 256 164
      281 141 311 165 21 260 441 / 215 141 255 164 280 141 310 165 21 260 442 / 215 141 255 164 279 141 310
      165 21 260 441 / 212 141 253 164 277 141 307 165 21 260 441`,
    worried: `232 201 276 226 309 186 334 207 17 314 442 / 238 201 282 226 321 186 345 209 17 318 442 / 242
      198 286 221 321 184 346 205 17 321 442 / 249 201 289 225 326 189 350 212 17 326 442 / 239 185 287 211
      320 174 344 198 18 304 442 / 234 181 287 207 319 172 343 195 18 304 442 / 225 173 270 200 303 161 328
      185 18 298 442 / 221 178 267 205 302 166 328 191 18 302 442`,
    'pals-girl': `211 155 256 191 299 143 322 175 22 285 442 / 217 168 259 193 303 158 328 179 21 290 442 /
      217 164 260 197 303 148 327 179 22 289 442 / 208 159 258 193 298 140 322 169 22 279 442 / 212 167 257
      200 299 157 322 186 20 289 442 / 228 210 268 221 309 193 333 205 21 304 442 / 211 176 259 207 300 159
      327 190 20 292 442 / 221 182 274 211 311 160 337 191 20 291 442`,
    'pals-boy': `226 150 274 180 314 144 337 172 22 287 442 / 230 172 266 191 309 169 333 186 21 293 442 /
      214 160 257 190 299 149 325 179 21 290 442 / 212 159 258 189 298 145 322 174 21 291 442 / 227 156 275
      189 316 147 342 178 20 290 442 / 230 223 267 238 309 217 335 230 20 321 442 / 214 179 260 207 300 163
      327 193 20 299 442 / 220 197 275 219 313 180 339 203 20 308 442`,
    winter: `218 169 262 201 303 164 332 196 21 288 442 / 208 196 266 216 301 191 331 209 21 296 442 / 270
      21 286 442 / 220 168 268 197 307 157 333 182 21 279 442 / 223 169 263 195 302 173 328 198 21 296 442 /
      219 188 265 207 303 188 327 207 20 300 442 / 266 21 293 442 / 233 161 275 182 313 164 335 184 21 284
      442`,
    bowed: `220 235 275 258 311 245 337 262 21 320 442 / 231 249 281 272 313 263 336 278 21 330 442 / 220
      235 275 261 308 251 335 268 22 323 442 / 220 234 275 258 311 247 337 263 22 320 442 / 220 224 273 250
      308 236 336 257 20 319 442 / 235 230 280 253 313 236 338 257 21 322 442 / 233 226 277 247 311 233 337
      251 20 318 442 / 228 224 271 244 304 231 333 249 20 318 442`,
    elder: `217 154 260 182 299 146 325 174 21 267 442 / 226 188 268 207 304 194 329 213 21 293 442 / 244
      220 288 242 322 229 348 248 21 323 442 / 213 154 255 182 292 145 320 174 21 278 442 / 225 151 257 169
      294 148 317 167 20 276 442 / 235 188 272 204 307 189 330 204 20 300 442 / 244 202 281 216 312 212 333
      226 21 313 442 / 226 155 261 174 297 151 321 169 20 284 442`,
    second: `230 21 310 442 / 226 170 268 207 309 150 333 188 21 287 442 / 211 179 249 205 291 161 318 187
      21 305 442 / 210 182 251 209 291 164 317 192 21 307 442 / 230 21 308 442 / 227 169 266 205 306 156 326
      191 20 293 442 / 220 178 256 193 295 160 318 178 21 306 442 / 221 177 258 200 298 159 323 183 21 307
      442`,
    crush2: `222 182 262 213 302 173 328 206 25 301 442 / 205 217 257 240 289 212 319 236 25 311 442 / 217
      174 261 213 301 167 326 204 25 301 442 / 214 191 264 213 300 183 325 202 22 299 442 / 243 183 285 218
      324 168 350 204 20 296 442 / 221 223 275 244 305 215 336 238 20 314 442 / 242 179 285 219 322 163 347
      201 20 296 442 / 234 192 285 220 319 176 346 202 21 296 442`,
  }
  for (const [name, text] of Object.entries(faces))
    faces[name] = text.split('/').map((row) => {
      const n = words(row).map(Number)
      if (n.length < 11) return { cx: n[0], top: n[1], chin: n[2], bot: n[3] }
      return {
        near: n.slice(0, 4),
        far: n.slice(4, 8),
        cx: (n[0] + n[6]) / 2 - 8,
        top: n[8],
        chin: n[9],
        bot: n[10],
      }
    })
  // 온몸 그림은 정수리와 발치를 투명도로 재어 쓴다.
  const sizes = new Map()
  function sizeUp(sheet, idx) {
    const key = sheet + idx
    if (sizes.has(key)) return sizes.get(key)
    if (!inHand.has(sheet)) return null
    let out = null
    try {
      const n = 56,
        g = sheetOf(n, n).getContext('2d'),
        { pic, x, y, w, h } = cellOf(sheet, idx)
      g.drawImage(pic, x + 2, y + 2, w - 4, h - 4, 0, 0, n, n)
      const dots = g.getImageData(0, 0, n, n).data,
        rows = []
      for (let y = 0; y < n; y++) {
        rows[y] = []
        for (let x = 0; x < n; x++) if (dots[(y * n + x) * 4 + 3] > 110) rows[y].push(x)
      }
      const inked = rows.map((r, y) => (r.length > 1 ? y : -1)).filter((y) => y >= 0)
      if (inked.length) {
        const head = rows.slice(inked[0], inked[0] + 12).flat(),
          k = CELL / n
        out = {
          top: inked[0] * k,
          bot: (inked.at(-1) + 1) * k,
          mid: (head.reduce((a, b) => a + b, 0) / head.length + 0.5) * k,
        }
      }
    } catch {}
    sizes.set(key, out)
    return out
  }
  function faceOf(sheet, idx) {
    const worn = sheet === 'sewn' && sewing[idx],
      { face = [sheet, idx], dx = 0, dy = 0 } = worn || {},
      f = faces[face[0]]?.[face[1]] || { cx: 258, top: 20, chin: 296, bot: 442 },
      move = (e) => e && [e[0] + dx, e[1] + dy, e[2] + dx, e[3] + dy]
    return {
      near: move(f.near),
      far: move(f.far),
      cx: f.cx + dx,
      top: f.top + dy,
      chin: f.chin + dy,
      bot: worn ? 442 : f.bot,
    }
  }
  // 칸에서 잘라 올 자리. focus 아랫줄은 윗칸 그림이 번져 있어 조금 더 내려 자른다.
  function cellBox(sheet, idx) {
    const { pic, x, y, w, h } = cellOf(sheet, idx),
      skip = sheet === 'focus' && idx > 3 ? 16 : 4
    return [pic, x + 3, y + skip, w - 6, h - skip - 1, skip, CELL / w]
  }
  // ── 갈아입기 ──────────────────────────────────────────
  // 표정 그림은 한 표정에 옷이 한 벌뿐이고 손에 휴대폰이나 종이를 들고 있기도 하다. 그래서 집 옷, 교복,
  // 출근 옷을 빈손으로 입은 몸에 얼굴만 옮겨 붙인다. 한 벌마다 몸 시트와 칸, 얼굴 시트와 칸,
  // 얼굴을 옮길 거리 x y, 왼쪽에서 오른쪽으로 가는 이음선의 점들을 적는다. 선 위가 얼굴이다.
  const sewing = {}
  for (const row of `
    home 0 giggle 0 6 -11 0,314 68,314 72,300 80,294 104,292 134,278 150,278 178,320 204,332 228,356 240,356
    252,352 258,340 266,340 340,266 360,256 442,254 / home 1 giggle 1 10 -14 0,382 64,382 88,386 96,392
    112,374 132,376 144,366 158,368 164,362 180,362 192,364 198,370 212,370 224,382 264,386 270,374 296,358
    306,338 306,324 336,296 442,298 / home 2 giggle 2 4 -6 0,266 60,266 88,284 98,284 106,276 128,284
    146,284 176,312 174,318 186,330 200,334 220,348 234,368 262,364 282,340 288,324 296,316 312,314 338,288
    360,286 370,280 442,280 / home 3 giggle 3 16 -20 0,276 66,276 88,280 96,286 122,280 154,282 158,278
    178,278 198,260 206,260 212,276 232,296 232,306 256,332 268,332 284,314 300,304 336,302 354,286 378,286
    390,280 442,280 / home 4 giggle 4 16 3 0,272 146,272 166,278 188,274 226,322 228,334 242,348 252,350
    278,330 290,330 300,324 328,290 442,290 / home 5 giggle 5 22 8 0,320 138,320 154,328 168,342 188,344
    192,336 224,334 240,338 260,330 270,334 302,334 340,296 442,296 / home 6 giggle 6 16 -2 0,268 158,268
    172,282 190,288 242,342 254,342 276,326 294,322 336,284 442,284 / home 7 giggle 7 11 -5 0,274 154,274
    174,290 182,290 198,300 242,344 264,344 286,314 306,314 312,304 318,304 338,284 442,284 / home 0 proud 0
    11 4 0,328 86,328 100,296 108,296 114,290 140,290 168,274 204,278 232,300 300,304 312,290 326,284
    330,262 338,250 362,232 376,228 442,228 / home 1 proud 1 0 9 0,286 76,284 80,288 102,288 110,296 158,298
    168,308 198,308 214,318 238,318 262,308 274,308 294,312 318,336 442,336 / home 2 proud 2 -2 11 0,260
    66,260 82,268 90,278 134,274 168,286 186,282 214,290 234,290 240,296 266,298 272,294 298,296 304,292
    352,234 442,236 / home 3 proud 3 2 6 0,268 90,270 94,264 130,254 152,256 168,252 188,256 198,266 238,266
    264,284 300,290 360,258 442,258 / home 4 proud 4 16 10 0,286 172,288 182,278 190,278 202,282 246,324
    256,328 282,328 296,310 442,310 / home 5 proud 5 8 7 0,270 162,270 170,258 184,256 232,304 256,310
    442,310 / home 6 proud 6 10 6 0,278 184,280 200,292 224,294 234,304 442,304 / home 7 proud 7 4 4 0,270
    158,270 164,260 164,248 174,246 186,250 224,288 234,286 254,294 442,296 / home 1 startled 1 -4 3 0,288
    68,290 76,278 108,274 124,260 146,258 166,244 184,260 212,268 224,290 236,290 250,304 284,302 326,342
    442,342 / home 2 startled 2 -6 10 0,268 62,268 78,274 90,258 104,258 114,246 124,246 136,236 152,234
    168,256 192,256 202,270 216,270 228,282 238,282 258,298 278,304 294,302 322,272 342,266 352,256 442,256
    / home 5 startled 5 -11 3 0,280 166,280 170,276 170,262 176,256 184,256 210,290 222,296 230,294 244,306
    262,302 270,308 442,308 / home 6 startled 6 -10 2 0,278 156,278 162,282 204,282 218,276 244,302 260,298
    276,304 442,304 / home 3 startled 3 -5 3 0,80 106,80 138,52 142,64 164,80 166,92 166,106 144,132 146,164
    140,172 140,182 148,190 146,206 150,216 164,240 202,250 242,286 272,278 298,280 342,224 442,224 / home 7
    startled 7 -7 -1 0,286 158,286 164,290 208,290 238,300 266,292 280,296 442,296 / home 0 quiet 1 13 -5
    0,320 82,320 116,282 130,276 138,282 158,284 174,296 196,298 202,292 218,290 222,294 234,292 248,304
    300,300 330,268 340,244 342,224 356,206 370,214 442,214 / home 1 quiet 2 22 7 0,278 72,278 84,262
    140,264 158,252 172,252 206,268 214,296 242,330 250,326 294,326 310,330 332,344 442,342 / startled 2
    quiet 3 7 -9 0,248 68,248 88,252 98,242 108,216 122,214 130,222 160,224 174,244 198,246 206,258 212,258
    248,294 278,304 288,288 318,284 326,276 328,258 350,230 360,234 442,234 / home 4 quiet 5 30 9 0,272
    146,272 160,274 166,280 208,278 242,310 266,312 284,312 288,308 442,308 / home 5 quiet 6 30 14 0,270
    164,270 170,256 178,254 192,268 210,312 234,338 258,326 278,332 442,332 / startled 6 quiet 7 18 17 0,270
    164,270 172,250 184,244 198,258 212,286 234,282 254,302 270,298 288,306 442,306 / home 1 cheer 2 16 20
    0,438 66,438 78,418 84,396 100,374 100,366 118,356 146,322 168,322 190,314 204,302 206,290 216,290
    230,302 236,302 244,332 258,338 280,358 286,358 314,334 352,336 358,342 442,342 / home 5 cheer 6 10 27
    0,314 150,314 162,316 170,324 204,322 216,334 230,338 276,332 442,332 / startled 1 home 1 4 -6 0,284
    64,284 70,290 80,290 92,282 116,288 148,288 158,276 172,274 176,282 192,280 202,296 224,296 240,310
    252,298 286,298 330,340 442,340 / startled 2 home 2 5 -13 0,248 108,250 114,244 124,244 142,222 154,220
    174,246 200,250 246,286 260,284 278,294 302,290 320,274 342,274 348,268 442,268 / startled 5 home 5 8 -4
    0,264 170,264 180,254 192,252 234,294 246,294 258,304 442,306 / startled 6 home 6 10 1 0,280 184,280
    198,290 228,292 234,298 248,296 254,300 268,296 280,302 442,302 / startled 1 uneasy 1 -1 -6 0,284 68,284
    74,280 84,284 94,272 122,278 128,272 154,270 164,260 184,256 200,260 208,268 210,286 236,308 250,310
    288,298 330,340 442,340 / startled 2 uneasy 2 -1 -9 0,386 28,386 44,362 56,364 78,334 90,308 102,302
    130,270 186,272 200,286 216,292 250,292 268,308 276,304 284,290 300,294 310,306 324,308 344,306 378,290
    442,290 / startled 5 uneasy 5 4 -14 0,260 164,260 174,250 184,250 202,260 254,314 266,304 442,306 /
    startled 6 uneasy 6 -3 -4 0,252 154,252 164,240 182,240 250,316 256,316 272,300 442,302 / startled 1
    sleepy 1 -2 -26 0,264 54,264 62,258 74,266 94,234 108,234 136,252 154,252 168,238 178,238 198,256
    232,272 252,266 304,274 340,238 442,234 / startled 2 sleepy 2 6 -23 0,224 70,224 88,248 98,250 108,250
    118,238 148,234 168,246 182,246 188,252 208,244 222,254 224,262 242,260 274,266 300,266 314,254 352,260
    442,258 / startled 5 sleepy 5 8 -16 0,268 172,268 182,252 190,252 196,258 216,254 238,270 270,278
    294,278 316,256 328,252 340,256 442,256 / startled 6 sleepy 6 10 -18 0,246 148,246 160,256 168,256
    182,242 204,260 220,254 230,264 250,264 268,272 284,272 306,256 316,256 328,264 442,264 / startled 1
    giggle 1 17 -22 0,282 62,282 84,262 102,262 126,274 134,282 138,298 152,298 166,286 178,300 198,310
    218,308 236,318 250,318 268,306 282,306 290,312 316,312 344,284 356,278 366,258 442,258 / startled 2
    giggle 2 17 -21 0,276 64,276 72,270 82,270 86,264 104,268 114,258 132,262 174,260 186,248 194,248
    208,252 218,262 220,278 228,288 250,310 258,310 262,306 318,300 340,282 344,272 356,270 364,260 380,256
    442,256 / startled 5 giggle 5 28 -12 0,280 180,280 184,264 192,260 202,262 212,272 214,282 244,312
    254,308 312,312 346,278 442,278 / startled 6 giggle 6 22 5 0,274 164,274 178,284 204,288 250,332 264,322
    286,326 298,316 318,316 342,292 442,292 / startled 1 proud 1 4 0 0,284 68,284 78,274 88,276 98,266
    118,266 132,252 148,258 184,252 192,260 194,282 212,300 214,308 252,314 274,300 316,300 336,278 354,242
    442,240 / startled 2 proud 2 7 3 0,316 46,316 78,324 102,300 120,302 142,282 190,270 216,270 230,274
    240,284 256,282 284,292 306,284 326,284 336,274 338,262 346,252 346,236 352,226 360,226 368,234 442,234
    / startled 5 proud 5 16 2 0,286 196,286 214,294 226,306 244,310 262,304 276,308 442,308 / startled 6
    proud 6 16 4 0,284 212,284 220,286 234,300 250,298 272,306 442,306 / momdad1 0 momdad4 4 -5 3 0,332
    36,332 40,328 62,332 90,318 116,324 146,302 168,300 184,304 192,296 202,300 226,298 248,310 282,308
    298,318 316,316 328,308 356,308 364,316 376,316 390,326 442,326 / momdad1 1 momdad4 5 2 5 0,300 142,300
    154,290 168,288 180,296 192,296 200,304 214,304 222,312 256,308 268,316 286,314 296,320 442,320 /
    momdad1 2 momdad4 6 11 -2 0,282 172,282 180,286 192,278 222,308 246,310 272,330 280,330 298,312 442,314
    / momdad1 3 momdad4 7 7 -5 0,280 176,282 190,274 224,314 238,316 248,326 262,330 272,330 288,318 294,324
    302,320 442,320 / momdad4 4 momdad1 0 7 0 0,330 44,330 52,326 68,332 100,324 108,318 122,322 144,300
    174,298 188,302 196,294 204,294 212,298 230,296 252,308 270,306 280,312 302,312 312,320 314,332 332,352
    358,348 368,342 376,348 442,348 / momdad4 5 momdad1 1 -1 -3 0,298 142,298 150,288 204,282 214,284
    234,304 254,304 274,312 282,308 292,314 442,314 / momdad4 6 momdad1 2 -11 1 0,282 160,282 172,286
    182,280 210,308 242,314 258,330 268,330 286,314 442,316 / momdad4 7 momdad1 3 -6 8 0,286 170,286 182,278
    218,320 236,320 256,338 264,338 280,326 288,330 442,328 / momdad4 4 momdad2 0 7 3 0,330 44,330 48,326
    70,330 98,316 120,322 138,306 154,300 194,304 200,298 220,300 236,296 254,308 272,306 284,314 292,310
    306,314 318,334 318,346 330,354 348,354 362,360 442,360 / momdad4 5 momdad2 1 6 -2 0,298 156,298 160,288
    178,276 188,280 206,276 218,288 228,288 234,294 242,292 274,312 442,314 / momdad4 6 momdad2 2 -7 1 0,282
    180,282 224,318 244,326 268,326 286,312 294,316 442,316 / momdad4 7 momdad2 3 -8 6 0,286 176,288 196,308
    212,310 236,330 260,338 290,324 442,326 / momdad4 4 momdad3 0 9 -5 0,330 44,330 54,326 66,342 114,334
    126,324 170,330 182,316 188,296 212,276 222,276 248,300 260,298 278,310 294,308 316,316 336,316 358,308
    368,320 384,318 394,330 442,330 / momdad4 5 momdad3 1 -5 -8 0,292 138,292 182,284 204,290 222,304
    256,302 268,312 282,308 292,314 442,314 / momdad4 6 momdad3 2 -12 4 0,286 168,288 176,284 194,294
    222,320 240,322 260,338 270,338 284,322 442,322 / momdad4 7 momdad3 3 -7 3 0,286 170,288 180,284 188,286
    212,310 234,318 250,334 264,334 280,326 442,326 / buddy 4 buddy2 2 2 -9 0,282 194,280 210,296 244,296
    254,292 274,304 442,304 / buddy2 5 buddy 5 0 24 0,296 164,296 174,308 204,306 236,314 256,310 262,302
    276,302 292,310 442,310 / buddy2 5 buddy 6 -1 23 0,290 170,290 208,314 240,314 244,308 256,310 262,302
    292,310 442,310 / buddy2 5 buddy2 7 -10 8 0,294 166,294 170,304 182,304 204,316 220,316 248,356 268,354
    282,346 442,346 / buddy2 5 buddy2 2 -13 13 0,294 168,294 180,298 204,318 224,318 250,344 266,344 270,348
    278,342 442,342 / buddy2 5 buddy2 3 -7 12 0,302 168,302 172,306 182,304 204,318 236,318 248,330 276,338
    442,336 / buddy2 5 buddy 1 1 0 0,318 160,318 200,304 218,304 230,306 250,322 262,322 268,308 276,302
    292,310 442,310 / buddy2 5 buddy 2 -18 10 0,340 134,340 146,328 160,328 194,298 230,304 256,296 284,306
    280,336 286,342 442,344 / buddy2 5 buddy2 6 -10 3 0,324 142,324 144,328 224,324 242,342 258,338 276,348
    442,348 / buddy 1 buddy2 6 -5 -12 0,318 138,318 170,308 198,312 214,306 228,308 246,326 272,314 294,328
    314,332 442,332 / buddy 5 buddy2 7 -8 -17 0,270 168,270 170,278 218,292 256,330 268,328 282,318 296,322
    442,322 / buddy 4 buddy2 7 -8 -7 0,264 168,264 182,252 190,252 200,262 202,290 250,338 274,328 278,332
    442,332`.split('/')) {
    const [body, at, face, from, dx, dy, ...seam] = words(row)
    sewing[[body, at, face, from].join(' ')] = {
      body: [body, +at],
      face: [face, +from],
      dx: +dx,
      dy: +dy,
      seam,
    }
  }
  // 갈아입은 그림은 몸과 얼굴 두 칸으로 되어 있다. 얼굴이 뒤에 온다.
  const partsOf = ([sheet, idx]) => (sheet === 'sewn' ? [sewing[idx].body, sewing[idx].face] : [[sheet, idx]])
  const PADX = 14
  function pasteCell(g, name, i, dx = 0, dy = 0) {
    const [pic, sx, sy, sw, sh, skip, k] = cellBox(name, i)
    g.drawImage(pic, sx, sy, sw, sh, PADX + 3 * k + dx, skip * k + dy, sw * k, sh * k)
  }
  function stitch(g, { body, face, dx, dy, seam }) {
    const top = sheetOf(g.canvas.width, g.canvas.height),
      h = top.getContext('2d'),
      above = new Path2D(`M${-PADX},0V${seam[0].split(',')[1]}L${seam.join('L')}H${CELL + PADX}V0Z`)
    pasteCell(g, ...body)
    pasteCell(h, ...face, dx, dy)
    for (const [c, rule] of [
      [g, 'destination-out'],
      [h, 'destination-in'],
    ]) {
      c.save()
      c.translate(PADX, 0)
      c.globalCompositeOperation = rule
      c.fill(above)
      c.restore()
    }
    // 이은 자리가 비치지 않게 두 조각의 가장자리를 더한다.
    g.globalCompositeOperation = 'lighter'
    g.drawImage(top, 0, 0)
    g.globalCompositeOperation = 'source-over'
  }
  const baked = new Map()
  // 인물 한 칸에 그림자, 장소의 빛, 눈꺼풀, 홍조까지 얹어 구워 둔다. 매 장면 다시 칠하지 않는다.
  function bake(sheet, idx, { tint = '', lids = 0, blush = false, tear = false, rim = '' } = {}) {
    const key = [sheet, idx, tint, lids, blush, tear, rim].join()
    const old = recall(baked, key)
    if (old) return old
    const c = sheetOf(Math.ceil(CELL) + PADX * 2, Math.ceil(CELL)),
      g = c.getContext('2d')
    if (sheet === 'sewn') stitch(g, sewing[idx])
    else pasteCell(g, sheet, idx)
    const f = faceOf(sheet, idx)
    if (f.near && lids) {
      const thin = glasses.has(partsOf([sheet, idx]).at(-1).join(''))
      for (const [i, eye] of [f.near, f.far].entries()) shutEye(g, eye, lids, i, thin)
    }
    if (f.near && blush) for (const [i, eye] of [f.near, f.far].entries()) redden(g, eye, i)
    if (f.near && tear) weep(g, f.near)
    if (tint) {
      const m = sheetOf(c.width, c.height),
        t = m.getContext('2d')
      // 반쯤 비치는 가장자리가 밝은 테로 남지 않도록 어두운 바닥 위에서 칠하고 다시 오려 낸다.
      t.fillStyle = INK
      t.fillRect(0, 0, m.width, m.height)
      t.drawImage(c, 0, 0)
      t.globalCompositeOperation = 'multiply'
      t.fillStyle = tint
      t.fillRect(0, 0, m.width, m.height)
      t.globalCompositeOperation = 'destination-in'
      t.drawImage(c, 0, 0)
      g.clearRect(0, 0, c.width, c.height)
      g.drawImage(m, 0, 0)
    }
    if (rim) rimLight(g, c, rim)
    // 배경과 떨어져 보이도록 옅은 그림자를 뒤에 깐다.
    const shade = sheetOf(c.width, c.height),
      d = shade.getContext('2d')
    d.drawImage(c, 0, 0)
    d.globalCompositeOperation = 'source-in'
    d.fillStyle = '#1d1230'
    d.fillRect(0, 0, c.width, c.height)
    g.globalCompositeOperation = 'destination-over'
    g.globalAlpha = 0.26
    g.drawImage(shade, -9, 6)
    baked.set(key, c)
    trim(baked, 20)
    return c
  }
  // 눈꺼풀. 1 반쯤, 2 감음. 살색을 가장자리가 번지게 덮고 속눈썹을 다시 긋는다.
  // 안경 낀 얼굴은 테가 지워지지 않게 좁게 덮는다.
  const glasses = new Set(
    words(`kids:67 quiet:67 cheer:7 phone:2367 focus:67 family:1345 years:1367 momdad1:1357 momdad2:1357
      momdad3:1357 momdad4:1357 people1:5 people2:4 buddy2:0123 grown:4567 home:567 uneasy:567 sulky:567
      sleepy:567 giggle:567 homefocus:567 proud:567 startled:567 worried:13 winter:4567 bowed:567
      pals-girl:15 pals-boy:15 elder:4567 second:2367`).flatMap((row) => {
      const [sheet, cells] = row.split(':')
      return [...cells].map((i) => sheet + i)
    }),
  )
  function softPatch(g, x, y, w, h, soft, col, hardFoot) {
    const m = sheetOf(Math.ceil(w), Math.ceil(h)),
      t = m.getContext('2d'),
      r = Math.min(w, h) * 0.34
    t.fillStyle = col
    for (let i = 0; i <= soft; i++) {
      const [x1, y1, x2, y2] = [i, i, w - i, hardFoot ? h + r : h - i]
      t.globalAlpha = 1 / (soft - i + 1)
      t.beginPath()
      t.moveTo(x1 + r, y1)
      t.arcTo(x2, y1, x2, y2, r)
      t.arcTo(x2, y2, x1, y2, r)
      t.arcTo(x1, y2, x1, y1, r)
      t.arcTo(x1, y1, x2, y1, r)
      t.fill()
    }
    g.drawImage(m, x, y)
  }
  function shutEye(g, [x0, y0, x1, y1], lids, far, thin) {
    const w = x1 - x0,
      h = y1 - y0,
      col = far ? '#f9bb96' : '#fbbe98',
      out = thin ? 2 : 5,
      left = PADX + x0
    if (lids === 2) {
      softPatch(g, left - out, y0 - out - 1, w + out + (far ? 1 : out), h + out * 2 + 4, out, col)
      const p = (u, v) => [left + w * u, y0 + h * v]
      const [a, b, low] = far ? [p(0.04, 0.66), p(0.97, 0.52), 0.5] : [p(0, 0.56), p(0.96, 0.66), 0.46]
      g.fillStyle = '#23131a'
      g.beginPath()
      g.moveTo(...a)
      g.quadraticCurveTo(...p(low, 1.2), ...b)
      g.quadraticCurveTo(...p(low, 0.86), ...a)
      g.fill()
      if (!far) {
        g.beginPath()
        g.moveTo(a[0] - 4, a[1] + 1)
        g.lineTo(a[0] + 3, a[1] - 1)
        g.lineTo(a[0] + 5, a[1] + 4)
        g.fill()
      }
      return
    }
    const lash = Math.round(h * 0.36),
      drop = Math.round(h * 0.26)
    const from = sheetOf(Math.ceil(w) + 4, lash),
      f = from.getContext('2d')
    f.drawImage(g.canvas, left - 2, y0, w + 4, lash, 0, 0, w + 4, lash)
    // 옮긴 속눈썹의 양 끝이 칼로 자른 듯하지 않게 흐린다.
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 3; i++) {
      f.globalAlpha = 0.75 - i * 0.25
      f.fillRect(i, 0, 1, lash)
      f.fillRect(from.width - 1 - i, 0, 1, lash)
    }
    softPatch(g, left - out, y0 - out, w + out + (far ? 0 : out), drop + out + 3, out, col, true)
    g.drawImage(from, left - 2, y0 + drop)
  }
  function redden(g, [x0, , x1, y1], far) {
    g.save()
    g.strokeStyle = '#f0625f'
    g.globalAlpha = 0.6
    g.lineWidth = 2.4
    const n = far ? 3 : 4,
      gap = (x1 - x0) / (n + 1.5)
    g.beginPath()
    for (let i = 0; i < n; i++) {
      const x = PADX + x0 + gap * (i + 1)
      g.moveTo(x + 6, y1 + 10)
      g.lineTo(x - 3, y1 + 22)
    }
    g.stroke()
    g.restore()
  }
  // 방의 등 쪽에서 오는 빛. 넓게 한 겹, 가장자리에 가늘게 한 겹 얹는다. rim 은 '+#색' 이면 오른쪽 빛이다.
  function rimLight(g, c, rim) {
    const side = rim[0] === '+' ? 1 : -1,
      col = rim.slice(1)
    const layer = (paint) => {
      const m = sheetOf(c.width, c.height),
        t = m.getContext('2d')
      t.drawImage(c, 0, 0)
      paint(t)
      return m
    }
    const broad = layer((t) => {
      const fade = t.createLinearGradient(side > 0 ? c.width : 0, 0, c.width * (side > 0 ? 0.35 : 0.65), 0)
      fade.addColorStop(0, col)
      fade.addColorStop(1, col + '00')
      t.globalCompositeOperation = 'source-in'
      t.fillStyle = fade
      t.fillRect(0, 0, c.width, c.height)
    })
    const thin = layer((t) => {
      // 검은 테두리는 남기고 그 안쪽만 밝힌다.
      t.globalCompositeOperation = 'destination-in'
      t.drawImage(c, -side * 3, 2)
      t.globalCompositeOperation = 'destination-out'
      t.drawImage(c, -side * 9, 5)
      t.globalCompositeOperation = 'source-in'
      t.fillStyle = col
      t.fillRect(0, 0, c.width, c.height)
    })
    g.save()
    g.globalCompositeOperation = 'overlay'
    g.globalAlpha = 0.5
    g.drawImage(broad, 0, 0)
    g.globalCompositeOperation = 'screen'
    g.globalAlpha = 0.14
    g.drawImage(broad, 0, 0)
    g.globalAlpha = 0.42
    g.drawImage(thin, 0, 0)
    g.restore()
  }
  function weep(g, [x0, , , y1]) {
    const x = PADX + x0 + 9
    g.fillStyle = '#9fd4f5'
    g.fillRect(x - 3, y1 + 2, 6, 11)
    g.fillRect(x - 5, y1 + 8, 10, 7)
    g.fillStyle = '#ffffff'
    g.fillRect(x - 3, y1 + 8, 3, 4)
  }
  // 인물을 가로 띠로 나눠 그린다. 몸은 붙박이고 어깨와 고개만 움직여 이음매가 보이지 않는다.
  function drawStrips(g, img, x, base, size, flip, bend, alpha = 1) {
    const k = size / CELL,
      top = base - size,
      left = x - size / 2 - PADX * k,
      w = img.width * k,
      gap = 4
    g.save()
    g.globalAlpha *= alpha
    g.imageSmoothingEnabled = true
    if (flip) {
      g.translate(x * 2, 0)
      g.scale(-1, 1)
    }
    let y = Math.floor(top - 16)
    const at = (v) => {
      const u = (base - v) / size,
        [dx, dy] = bend(u)
      return [dx, (v - dy - top) / k]
    }
    let [dx, from] = at(y)
    for (; y < H; y += gap) {
      const [nx, to] = at(y + gap)
      if (to > 0 && from < CELL && to > from)
        g.drawImage(img, 0, from, img.width, to - from, left + dx, y, w, gap)
      dx = nx
      from = to
    }
    g.restore()
  }
  // 담임은 학교에만 있다. 학원 선생님, 체육관 코치, 집에 온 과외 선생님은 저마다 다른 사람이다.
  // 전화는 우리 집에서 받으니 누가 걸었는지만 본다.
  const teachers = [
    ['academy academyDesk bootcamp liveClass hall', ['people1', 4]],
    ['gym field', ['people2', 2]],
    ['door kitchen living room desk', ['family', 4]],
  ].map(([row, cell]) => [new Set(words(row)), cell])
  const otherTeacher = ({ key, caller }) => !caller && teachers.find(([places]) => places.has(key))?.[1]
  // 배역의 그림 후보. 앞의 것일수록 좋고, 아직 없으면 다음 것을 쓴다.
  // 담임은 해마다 바뀐다. 초5부터 고3까지 여덟 사람이고, 어느 해에 누구를 만날지는 집마다 다르다.
  const homeroom = (o) =>
    listed('teachers') && o.year < 10 ? [['teachers', (o.year + (o.seed || 0) * 3) % 8]] : []
  const cram = (low) => (listed('people3') ? [['people3', low ? 5 : 4]] : [])
  const worried = (t, i) => (t.worry ? [['worried', i]] : [])
  const people = {
    teacher: {
      art: (o, t) => {
        const other = otherTeacher(t)
        return [
          ...(other ? (other[1] === 4 && other[0] === 'people1' ? cram() : []) : homeroom(o)),
          other || ['family', 5],
        ]
      },
      sad: (o, t) => {
        const other = otherTeacher(t)
        return other ? (other[0] === 'people1' ? cram(true) : []) : [...homeroom(o), ['people1', 5]]
      },
    },
    teacherM: { art: () => [...cram(), ['people1', 4]], sad: () => cram(true) },
    tutor: { art: () => [['family', 4]] },
    crush: { art: crushArt },
    // 2회차의 첫째. 따로 그린 그림이 오기 전에는 졸업한 뒤의 모습(years)으로 선다.
    elder: {
      art: (o, { first = {} }) => {
        const row = first.girl ? 0 : 4
        return [['elder', row + (first.look || 0)], ['years', first.girl ? 5 : 7]]
      },
    },
    laundry: { art: () => [['people3', 0]] },
    aunt: { art: () => [['people3', 1]] },
    landlord: { art: () => [['people3', 2]] },
    barista: { art: () => [['people3', 6]] },
    police: { art: () => [['people3', 7]] },
    friend: { art: friendArt },
    // 3회차의 할머니나 할아버지는 앞 회차에 내가 하던 부모다. kin 은 그 얼굴이 있는 칸이다.
    grandma: { art: (o, t) => [...(t.kin === 2 ? [['second', 2]] : []), ['people1', 0]], sad: (o, t) => [...(t.kin === 2 ? [['second', 3]] : []), ['people1', 1]] },
    grandpa: { art: (o, t) => [...(t.kin === 6 ? [['second', 6]] : []), ['people2', 0]], sad: (o, t) => (t.kin === 6 ? [['second', 7]] : []) },
    choi: { art: () => [['people1', 2]] },
    // 걱정하거나 굳은 얼굴은 worried 가 들어온 뒤에만 쓴다. 어느 장면인지는 아래의 worryOf 가 고른다.
    moms: { art: (o, t) => [...worried(t, t.worry === 'hard' ? 5 : 4), ['people1', 3]] },
    boss: { art: () => [['people1', 6]] },
    neighborDad: { art: () => [['people1', 7]] },
    doctor: { art: (o, t) => [...worried(t, 6), ['people2', 1]] },
    discipline: { art: () => [['people2', 2]] },
    nurse: { art: () => [['people2', 3]] },
    interviewer: { art: () => [['people2', 4]] },
    counselor: { art: () => [['people2', 5]] },
    consultant: { art: () => [['people2', 6]] },
    cook: { art: () => [['people2', 7]] },
    leader: { art: (o, t) => [...worried(t, 7), ['people2', 3]] },
    upstairs: { art: () => [['people2', 5]] },
    guard: { art: () => [...(listed('people3') ? [['people3', 3]] : []), ['people2', 0]] },
    principal: { art: () => [['people2', 4]] },
    rival: { art: rivalArt },
    mate: { art: (o) => [['buddy2', o.girl ? 4 : 5]] },
  }
  // 그 몸에 그 얼굴을 얹은 그림. 둘 다 [시트, 칸] 이고, 옮겨 둔 것이 없으면 빈 목록이다.
  function dressed(body, face, look) {
    const key = [...body, ...face].join(' ')
    return sewing[key] ? [['sewn', key, look]] : []
  }
  // 중고등학생은 학교에서 늘 교복을 입고, 학원과 길에서는 방학이 아닐 때 입는다.
  // 셋째 줄은 또래와 함께 있을 때만 교복이다. 나머지는 모두 집 옷이다.
  const uniforms = [
    'gate classroom meeting hallway lab field club cafeteria nurse gym hall counsel graduation',
    `street academy academyDesk carsNight carFront liveClass studyCafe library subway busStop
      regions:2`,
    'snack store wayHome playground pcRoom river riverBike umbrella',
  ].map((row) => new Set(words(row)))
  function inUniform({ key, face, who }, o) {
    if (o.now !== 1 && o.now !== 2) return false
    if (face === 'school' || uniforms[0].has(key)) return true
    return ![1, 2, 8].includes(o.month) && (uniforms[1].has(key) || (peers.has(who) && uniforms[2].has(key)))
  }
  // 좋아하는 그 애. 활짝 웃는 옛 그림 하나로 버티다가, 새 그림이 오면 표정을 갈아 끼운다.
  // 학교 밖에서는 사복 차림(crush2)이다. 머리를 물들인 아이의 얼굴은 하나뿐이다. 풀 죽은 얼굴은 교복 그림에만 있다.
  function crushArt(o, { face, tone, yellow }, uniform) {
    const row = o.girl ? 0 : 4,
      plain = yellow ? 3 : uniform || mirror[face] || face === 'sulky' ? (face === 'startled' && !uniform ? 2 : -1) : face === 'focus' ? 1 : 0,
      cell = /quiet|tears/.test(face)
        ? 2
        : /uneasy|sulky/.test(face) || tone === 'awkward'
          ? 1
          : o.now === 1
            ? 3
            : 0
    return [
      ...(plain < 0 ? [] : [['crush2', row + plain]]),
      ...(/cheer|proud|giggle/.test(face) ? [] : [['crush', row + cell]]),
      ['family', o.girl ? 6 : 7],
    ]
  }
  // 단짝은 아이와 함께 갈아입고, 아이가 풀 죽은 장면에서는 같이 걱정한다.
  function friendArt(o, t, uniform) {
    const i = o.now + (o.girl ? 0 : 4),
      own = ['buddy', i],
      // 단짝 말고 다른 친구. 열다섯쯤으로 그려져 있어서 중고등학생 때만 쓴다.
      pal = t.pal >= 0 && o.now % 3 ? [[o.girl ? 'pals-girl' : 'pals-boy', t.pal + (mirror[t.face] || t.face === 'sulky' ? 4 : 0)]] : [],
      low = o.now < 3 && /uneasy|quiet|tears|sulky/.test(t.face) && ['buddy2', o.girl ? 6 : 7],
      body = o.now % 3 && !uniform ? ['buddy2', 5] : own,
      worried = low && body === own && listed('buddy3') ? [['buddy3', i]] : []
    return [
      ...pal,
      ...worried,
      ...dressed(body, low || own),
      low && o.now === 2 ? low : own,
      ['family', o.girl ? 7 : 6],
    ]
  }
  // 경쟁하는 친구는 딸이든 아들이든 같은 아이, 이웃집 아들이다.
  function rivalArt(o, t, uniform) {
    const face = ['buddy2', o.now > 1 ? 3 : 2]
    return [...(uniform ? [] : dressed(o.now ? ['buddy2', 5] : ['buddy', 4], face)), face]
  }
  const sad = new Set(['listen', 'tired', 'awkward', 'tears', 'upset'])
  // 어른 표정을 적지 않은 장면. 시무룩한 아이 옆에서 부모가 활짝 웃지 않게 한다.
  const mirror = Object.fromEntries(
    words('uneasy quiet startled sulky sleepy tears').map((face) => [face, 'listen']),
  )
  // 부모의 표정마다 [시트, 첫 칸, 회사에서 웃옷 입은 몸에 옮길 얼굴].
  // 칸은 젊은 엄마, 중년 엄마, 젊은 아빠, 중년 아빠 차례다.
  const tones = {
    smile: ['momdad4', 4],
    listen: ['momdad1', 0, 'momdad1'],
    tired: ['momdad1', 4, 'momdad1'],
    awkward: ['momdad2', 0, 'momdad2'],
    tears: ['momdad2', 4, 'momdad1'],
    nag: ['momdad3', 0, 'momdad3'],
    call: ['momdad3', 4],
    upset: ['years', 0, 'momdad3'],
    think: ['momdad4', 0, 'momdad1'],
    work: ['momdad4', 4],
  }
  function parentArt(o, mine, { key, face, worry }, tone) {
    const mum = mine === o.mom,
      i = (mum ? 0 : 2) + ((mum ? o.lateMom : o.lateDad) ? 1 : 0),
      mood = tones[tone] ? tone : 'smile',
      [sheet, first, coat] = tones[mood],
      cell = [sheet, i + first],
      weep = mood === 'tears' && { tear: true },
      // 새 그림이 오기 전에는 웃거나 언짢은 옛 얼굴로 선다.
      old = [sad.has(mood) || mood === 'nag' ? 'years' : 'family', i]
    if (key === 'office' && mood === 'call' && listed('momdad5')) return [['momdad5', i + 4], cell, old]
    if (key === 'office') return [...(coat ? dressed(['momdad4', i + 4], [coat, i], weep) : []), cell, old]
    // 학교나 다른 집에서 온 걱정스러운 전화는 웃으면서 받지 않는다.
    if (worry && mood === 'call') return [['worried', i], cell, old]
    // 활짝 웃는 얼굴은 출근 차림으로만 그려져 있다.
    if (mood === 'smile') return [...dressed(['momdad1', i], cell), old]
    // 우는 그림은 웃으면서 운다. 아이가 풀 죽은 장면에서는 걱정하는 얼굴에 눈물을 얹는다.
    const weeping = weep && mirror[face] && listed('momdad5') ? [['momdad5', i]] : []
    return [...weeping, weep && mirror[face] ? ['momdad1', i, weep] : cell, old]
  }
  // 수능을 마친 겨울에는 바깥에서 까만 패딩을 입는다.
  const outdoors = new Set(words(`street wayHome busStop playground river riverBike beach shadows umbrella gate univ univSpring dorm
    stars title carsNight graduation places:1 places:2 places:8 outside:3 outside:6 moments4:9`))
  const inPadding = (o, key) => o.year === 9 && !!o.sat && (o.month > 10 || o.month < 3) && (outdoors.has(key) || /^regions:/.test(key))
  function childArt(o, { face, tone, hold, key }, uniform) {
    const row = o.girl ? 0 : 4,
      at = o.now + row,
      was = o.old + row,
      body = [uniform ? 'startled' : 'home', at],
      // 놀란 얼굴과 뿌듯한 얼굴만 교복 차림이고, 나머지 새 얼굴은 집 옷 차림으로 그려져 있다.
      fits = (sheet) => (/startled|proud/.test(sheet) && o.now ? uniform : !uniform),
      // 손에 휴대폰이나 종이, 연필을 든 그림은 그럴 만한 장면(holding)에서만 그대로 쓴다.
      show = (sheet) =>
        fits(sheet) && (hold || !/giggle|proud/.test(sheet)) ? [[sheet, at]] : dressed(body, [sheet, at]),
      phone = (low) => [['phone', o.now - 1 + (o.girl ? 0 : 2) + (low ? 4 : 0)]],
      worn = (sheet) => [...dressed(body, [sheet, was]), [sheet, was]],
      // 고등학생부터는 눈을 뜨고 웃는다. 울면서 웃는 졸업식에서만 옛 얼굴을 쓴다.
      grin = o.now > 1 && !(uniform && tone === 'tears')
    const drawn = {
      uneasy: () => show('uneasy'),
      sleepy: () => show('sleepy'),
      startled: () => show('startled'),
      proud: () => show('proud'),
      sulky: () => (uniform ? phone(true) : show('sulky')),
      giggle: () => (uniform && hold ? phone() : show('giggle')),
      shy: () => (uniform && hold ? phone() : show('home')),
      focus: () => (!hold ? show('home') : uniform ? [['focus', was]] : show('homefocus')),
      // 빈손으로 고개 숙인 얼굴. 아직이면 공책을 든 그림을 쓴다.
      bowed: () => [['bowed', at], ...show('homefocus')],
      cheer: () => (grin ? dressed(body, ['proud', at]) : worn('cheer')),
      quiet: () => worn('quiet'),
      tears: () => worn('quiet'),
    }
    const old = mirror[face] ? 'quiet' : /giggle|proud|cheer/.test(face) ? 'cheer' : 'kids',
      look = { shy: { blush: true }, tears: { tear: true } }[face],
      padded = inPadding(o, key) ? [['winter', row + (/sleepy|quiet/.test(face) ? 1 : mirror[face] ? 3 : /giggle|cheer|proud/.test(face) ? 2 : 0)]] : []
    if (padded.length && listed('winter')) return [...padded, [old, was]]
    return [...(drawn[face] || (() => show('home')))(), [old, was]].map(([a, b]) => [a, b, look])
  }
  // ── 배역과 자리 ───────────────────────────────────────
  const oldWho = { self: 'me', parents: 'couple', selfOnly: 'meOnly', all: 'family' }
  // 왼쪽에 설 사람부터. 셋이면 아이가 가운데 앞에 선다.
  const casts = {
    me: 'me child',
    partner: 'partner child',
    couple: 'me partner',
    meOnly: 'me',
    partnerOnly: 'partner',
    family: 'me child partner',
    child: 'child',
    friend: 'child friend',
    crush: 'child crush',
    // 첫째와 나, 첫째와 아이, 셋이 다. 첫째가 없는 집에서는 첫째만 뺀다(tableauOf).
    firstMe: 'elder me',
    firstKid: 'elder child',
    firstAll: 'me child elder',
    rival: 'child rival',
    mate: 'child mate',
    teacher: 'teacher child',
    teacherMe: 'teacher me',
    teacherM: 'teacherM me',
    tutor: 'tutor child',
    grandma: 'grandma child',
    grandmaMe: 'grandma me',
    grandpa: 'grandpa child',
    grandpaMe: 'grandpa me',
    choi: 'choi me',
    moms: 'moms me',
    boss: 'boss me',
    neighborDad: 'neighborDad me',
    doctor: 'doctor child',
    nurse: 'nurse child',
    discipline: 'discipline child',
    interviewer: 'interviewer child',
    counselor: 'counselor child',
    consultant: 'consultant me',
    cook: 'cook me',
    leader: 'leader me',
    upstairs: 'upstairs me',
    guard: 'guard child',
    laundry: 'laundry me',
    aunt: 'aunt child',
    landlord: 'landlord me',
    barista: 'barista child',
    police: 'police me',
    principal: 'principal me',
    none: '',
    grad: 'grad',
    later: 'later',
    // 어른이 되어 집에 온 아이
    reunion: 'me later partner',
    visit: 'me later',
    feast: 'grandma later me',
    prayer: 'me',
  }
  const roleNames = {
    teacher: '선생님',
    teacherM: '선생님',
    tutor: '과외 선생님',
    friend: '친구',
    crush: '좋아하는 아이',
    elder: '첫째',
    grandma: '할머니',
    grandpa: '할아버지',
    choi: '최 실장',
    moms: '이웃 엄마',
    boss: '박 부장',
    neighborDad: '이웃집 아빠',
    doctor: '의사 선생님',
    nurse: '보건 선생님',
    discipline: '학생부 선생님',
    interviewer: '면접관',
    counselor: '상담 선생님',
    consultant: '원서 상담사',
    cook: '아주머니',
    leader: '반장 엄마',
    upstairs: '윗집 아저씨',
    guard: '경비 아저씨',
    laundry: '세탁소 사장님',
    aunt: '큰고모',
    landlord: '집주인',
    barista: '스터디카페 사장님',
    police: '경찰관',
    principal: '교장 선생님',
    rival: '전교 일등',
    mate: '점심 짝',
  }
  const schoolish = new Set(
    words(`street academy academyDesk carsNight liveClass studyCafe library subway busStop gate classroom
      meeting hallway lab field club cafeteria nurse gym hall counsel tripBus editRoom examRoom
      interviewRoom bootcamp`),
  )
  const oldMood = {
    quiet: 'quiet',
    worry: 'quiet',
    cheer: 'cheer',
    phone: 'giggle',
    focus: 'focus',
    shy: 'shy',
    crossed: 'sulky',
  }
  const sheetsOf = (v) => partsOf(v).map(([sheet]) => sheet)
  const usable = (v) => sheetsOf(v).every(listed)
  const ready = (v) => sheetsOf(v).every((name) => inHand.has(name))
  function artOf(role, t, o, tone) {
    const uniform = inUniform(t, o)
    if (role === 'child') return childArt(o, t, uniform)
    if (role === 'me' || role === 'partner') return parentArt(o, role === 'me', t, tone)
    if (role === 'grad') return [['years', o.girl ? 4 : 6]]
    if (role === 'later') {
      const own = t.job == null ? [] : [['grown', (o.girl ? 0 : 4) + t.job]]
      return [...own, ['years', o.girl ? 5 : 7]]
    }
    const row = people[role]
    if (!row) return []
    return [...(row.sad && sad.has(tone) ? row.sad(o, t) : []), ...row.art(o, t, uniform)]
  }
  // 말하는 사람. 따로 알려 주지 않으면 집에서는 아이, 부부끼리면 짝, 그 밖에는 찾아온 사람이다.
  function speakerOf(who, names, t) {
    if (t.speaker && names.includes(t.speaker)) return t.speaker
    if (t.tone === 'nag' || t.tone === 'call')
      return names.includes('me') && who !== 'couple' ? 'me' : 'partner'
    if (who === 'couple') return 'partner'
    if (who === 'me' || who === 'partner' || who === 'family') return 'child'
    // 또래와 있을 때는 아이가 주인공이다.
    if (peers.has(who)) return 'child'
    return names.find((n) => n !== 'child' && n !== 'me') || names[0]
  }
  const peers = new Set(['friend', 'crush', 'rival', 'mate'])
  const childSize = [430, 470, 505, 530]
  function makeCast(t, o) {
    const who = oldWho[t.who] || t.who,
      all = (casts[who] ?? casts.me).split(' ').filter(Boolean),
      speaker = speakerOf(who, all, t)
    const cast = all
      .map((role) => {
        const loud = t.tone === 'nag' || t.tone === 'call'
        const tone = loud && role !== speaker ? 'listen' : t.tone
        return {
          role,
          art: artOf(role, t, o, tone).filter(usable),
          front: role === speaker,
          // 그림을 아직 못 받은 사람은 이름을 단 그림자로 나온다.
          card: roleNames[role] && { name: t.names?.[role] || roleNames[role] },
        }
      })
      .filter((a) => a.art.length || a.card)
    // 전화 건 사람은 곁에 서 있지 않다. 이름을 단 얼굴 카드로 나온다.
    // 부모가 안 보이고 건 사람이 보이면 전화 저쪽의 모습이다. 그때는 그대로 선다.
    const call = t.caller,
      there = call && cast.find((a) => a.role === call.role)
    if (call && cast.length < 3 && (!there || cast.some((a) => a.role === 'me' || a.role === 'partner'))) {
      const card = { name: call.name, phone: true }
      for (const a of cast) a.front = false
      if (there) Object.assign(there, { mug: there.art, art: [], card, front: true })
      else {
        const mug = artOf(call.role, t, o, t.tone).filter(usable)
        cast.splice(1, 0, { role: call.role, mug, art: [], card, front: true })
      }
    }
    const n = cast.length
    cast.forEach((a, i) => {
      const kid = a.role === 'child',
        peer = peers.has(a.role)
      a.size = kid || peer ? childSize[o.old] : 520
      if (who === 'prayer') a.size = 430
      a.flip = n > 1 && i === n - 1
      if (n === 1) {
        a.x = t.run ? 440 : 400
        a.size += 25
      } else if (n === 2) a.x = i ? 836 : 284
      else {
        a.x = [208, 548, 918][i]
        a.size -= kid ? 34 : 46
        a.front = a.front || (kid && !call)
      }
      // 말하는 쪽이 한 발 나오고, 듣는 쪽은 조금 물러선다.
      if (n > 1 && !t.run) {
        a.size *= a.front ? 1.05 : 0.965
        a.x += a.front ? (i ? -14 : 14) * (n === 2) : 0
        a.dim = !a.front && !peer
      }
      a.seed = role2seed(a.role)
    })
    return cast.sort((a, b) => a.front - b.front)
  }
  const role2seed = (role) => [...role].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 997, 7)

  // ── 보이는 자리 ───────────────────────────────────────
  // 이야기 화면과 휴대폰에서는 무대가 낮게 잘려 보인다. 실제로 보이는 캔버스 자리를 재어
  // 그 안에 얼굴이 다 들어오게 세운다.
  const seen = { x: 0, y: 0, w: W, h: H, k: 1 }
  // 무대 모서리에 얹히는 장소와 날짜 쪽지. 머리 위 기호가 그 뒤로 숨지 않게 자리를 재 둔다.
  const slips = ['location', 'time'].map((id) => document.getElementById(id)).filter(Boolean)
  let slipBoxes = []
  const topAt = (x0, x1) =>
    Math.max(seen.y, ...slipBoxes.filter((b) => b.x1 > x0 && b.x0 < x1).map((b) => b.y1))
  function lookAgain() {
    const cw = board.clientWidth,
      ch = board.clientHeight
    if (!cw || !ch) return false
    const css = getComputedStyle(board),
      k = Math.max(cw / W, ch / H),
      cover = css.objectFit === 'cover',
      w = cover ? Math.min(W, cw / k) : W,
      h = cover ? Math.min(H, ch / k) : H
    const [px, py] = css.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5))
    const next = {
      x: Math.round((W - w) * px),
      y: Math.round((H - h) * py),
      w: Math.round(w),
      h: Math.round(h),
    }
    const moved = ['x', 'y', 'w', 'h'].some((key) => next[key] !== seen[key])
    Object.assign(seen, next, { k })
    // 큰 모니터에서는 책 전체가 --zoom 만큼 커진다. 화면에서 잰 자리를 캔버스 자리로 되돌린다.
    const box = board.getBoundingClientRect(),
      by = k * (box.width / cw || 1)
    slipBoxes = slips
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.top < box.top + box.height * 0.4)
      .map((r) => ({
        x0: next.x + (r.left - box.left) / by,
        x1: next.x + (r.right - box.left) / by,
        y1: next.y + (r.bottom - box.top) / by,
      }))
    return moved
  }
  // 낮게 잘린 무대에서는 배경도 볼 것이 많은 높이로 내려 맞춘다.
  const eyeLine = { 10: 0.6, 14: 0.5, 17: 0.5, 29: 0.3, 31: 0.45 },
    // 이야기의 물건이 아래쪽에 놓인 새 그림. 지우개, 편지지, 케이크, 공책
    lowLine = { 'moments5:1': 0.95, 'moments5:3': 0.75, 'moments5:4': 0.7, 'moments5:6': 0.85 }
  const drop = (spot) =>
    seen.h > H - 4 ? 0 : seen.y - (H - seen.h) * ((spot.fresh ? lowLine[spot.sheet + ':' + (spot.cell + 1)] : eyeLine[spot.no]) || 0.4)
  // 배역 하나가 설 자리. floor 는 모두가 함께 딛는 높이다.
  function standAt(p, a) {
    const fit = [0.66, 0.66, 0.58, 0.44][p.cast.length] || 0.44
    const size = (b) => Math.min(b.size, (seen.h - 18) / 0.72, seen.w * fit)
    let floor = seen.y + seen.h
    for (const b of p.cast) {
      const pick = b.art.find(ready)
      if (pick) floor = Math.max(floor, seen.y + 12 + size(b) * (1 - faceOf(pick[0], pick[1]).top / CELL))
    }
    return { x: seen.x + (a.x / W) * seen.w, size: size(a), floor }
  }

  // ── 장면 차리기 ───────────────────────────────────────
  let play = null,
    cut = null
  const clock = () => performance.now()
  // 온몸 그림이 설 수 있는 곳. 여기 없는 곳과 적히지 않은 몸짓은 표정이 보이는 상반신으로 나온다.
  // tall 고등학생의 키, wide 보여 줄 너비, y 발 닿는 높이. 모두 배경을 1로 친 값이다.
  // go 걷는 길(어디서 어디로, 끝에서 높이가 다르면 그 높이), up 서기와 뛰기, low 바닥에 앉기,
  // desk 책상이 그려진 쓰기, 졸기, 자기. 자리 둘은 같은 그림이 곧 되풀이될 때 번갈아 쓴다.
  // suit 출근 차림 부모도 다니는 곳, home 교복 차림이 어색한 집 안, wet 발밑이 비치는 젖은 길.
  const grounds = {
    street: { tall: 0.42, wide: 0.8, y: 0.945, go: [0.12, 0.6], up: [0.3, 0.54], suit: 1, wet: 1 },
    busStop: { tall: 0.47, wide: 0.88, y: 0.97, go: [0.14, 0.62, 0.92], up: [0.2, 0.54], suit: 1 },
    snowStop: { tall: 0.47, wide: 0.86, y: 0.97, go: [0.48, 0.84], up: [0.58, 0.72], suit: 1, wet: 1 },
    gate: { tall: 0.52, wide: 0.9, y: 0.985, go: [0.14, 0.6], up: [0.3, 0.6], suit: 1 },
    hallway: { tall: 0.62, wide: 0.92, y: 0.985, go: [0.22, 0.68], up: [0.4, 0.58] },
    door: { tall: 0.6, wide: 0.94, y: 0.99, go: [0.2, 0.5, 0.89], up: [0.3, 0.6], suit: 1 },
    // 신발장 쪽에서 본 현관과 거실에서 본 현관. 문 앞은 그만큼 멀다.
    'house2:1': { tall: 0.58, wide: 0.86, y: 0.985, go: [0.4, 0.62, 0.92], up: [0.5, 0.66], suit: 1 },
    'house2:2': { tall: 0.54, wide: 0.8, y: 0.985, go: [0.68, 0.59, 0.92], up: [0.56, 0.62], suit: 1 },
    'house2:6': { tall: 0.62, wide: 0.9, y: 0.985, go: [0.42, 0.72], up: [0.52, 0.6], low: [0.52, 0.6], home: 1 },
    elevator: { tall: 0.7, wide: 0.96, y: 0.995, up: [0.42, 0.6], suit: 1 },
    store: { tall: 0.58, wide: 0.9, y: 0.965, go: [0.14, 0.46], up: [0.34, 0.44], suit: 1 },
    subway: { tall: 0.56, wide: 0.9, y: 0.985, up: [0.4, 0.62], suit: 1 },
    playground: { tall: 0.46, wide: 0.84, y: 0.98, go: [0.24, 0.66], up: [0.36, 0.54], low: [0.4, 0.54] },
    river: { tall: 0.46, wide: 0.84, y: 0.98, go: [0.24, 0.62], up: [0.34, 0.5], low: [0.38, 0.5] },
    riverBike: { tall: 0.46, wide: 0.86, y: 0.985, go: [0.18, 0.6], up: [0.3, 0.5], low: [0.3, 0.5] },
    field: { tall: 0.46, wide: 0.86, y: 0.94, go: [0.36, 0.8], up: [0.46, 0.62], low: [0.46, 0.62] },
    gym: { tall: 0.5, wide: 0.88, y: 0.95, go: [0.16, 0.62], up: [0.36, 0.56], low: [0.36, 0.56] },
    living: { tall: 0.62, wide: 0.92, y: 0.99, go: [0.16, 0.66], up: [0.54, 0.5], low: [0.54, 0.5], home: 1 },
    room: { tall: 0.66, wide: 0.9, y: 0.985, up: [0.55, 0.5], low: [0.55, 0.5], desk: [0.78, 0.78], home: 1 },
    roomDay: {
      tall: 0.66,
      wide: 0.9,
      y: 0.985,
      up: [0.55, 0.5],
      low: [0.55, 0.5],
      desk: [0.78, 0.78],
      home: 1,
    },
    academy: { tall: 0.62, wide: 0.9, y: 0.99, desk: [0.54, 0.26] },
    classroom: { tall: 0.62, wide: 0.9, y: 0.99, desk: [0.42, 0.66] },
    examRoom: { tall: 0.62, wide: 0.9, y: 0.99, desk: [0.44, 0.68] },
    studyCafe: { tall: 0.62, wide: 0.9, y: 0.99, desk: [0.84, 0.2] },
    // 낮에 걷는 동네 길: 은평, 대치, 목동, 중계, 수성, 해운대, 남해, 봉선. 나머지 동네는 디딜 길이 좁다.
    'regions:1': { tall: 0.38, wide: 0.76, y: 0.985, go: [0.5, 0.9], up: [0.6, 0.8], suit: 1 },
    'regions:2': { tall: 0.4, wide: 0.82, y: 0.985, go: [0.2, 0.72], up: [0.36, 0.62], suit: 1, wet: 1 },
    'regions:3': { tall: 0.48, wide: 0.86, y: 0.985, go: [0.18, 0.5], up: [0.34, 0.46], suit: 1 },
    'regions:4': { tall: 0.4, wide: 0.82, y: 0.97, go: [0.2, 0.74], up: [0.36, 0.62], suit: 1 },
    'regions:7': { tall: 0.45, wide: 0.84, y: 0.985, go: [0.22, 0.52], up: [0.32, 0.46], suit: 1 },
    'regions:8': { tall: 0.4, wide: 0.8, y: 0.985, go: [0.5, 0.9], up: [0.66, 0.82], suit: 1 },
    'regions:9': { tall: 0.42, wide: 0.82, y: 0.985, go: [0.4, 0.8], up: [0.5, 0.68], suit: 1 },
    'moments3:9': { tall: 0.42, wide: 0.84, y: 0.98, go: [0.26, 0.76], up: [0.42, 0.62], suit: 1 },
  }
  // 정류장은 겨울에만 다른 그림이다.
  // 낮 정류장처럼 다른 곳의 그림을 빌리는 자리는 빌린 그림의 바닥을 딛는다.
  function groundOf(t) {
    const { month } = t.facts,
      // 우리 집을 다른 쪽에서 본 날은 그 그림의 바닥을 딛는다. 바닥이 안 보이는 그림에서는 상반신으로 선다.
      other = t.facts.view?.[0] === t.key && t.facts.view[1],
      key = t.floor ? '' : other || findPlace(t.key, t.facts, t.light).key
    return (t.floor ||= grounds[key === 'busStop' && (month > 11 || month < 3) ? 'snowStop' : key])
  }
  const stance = {
    walk: 'go',
    talk: 'up',
    rest: 'up',
    cheer: 'up',
    phone: 'low',
    down: 'low',
    write: 'desk',
    doze: 'desk',
    sleep: 'desk',
  }
  // 온몸 그림에서 쓰는 칸. 적히지 않은 몸짓은 걷는 두 칸으로 그린다. 부모는 걷기와 통화뿐이다.
  const poses = { write: [2], doze: [3, 2], sleep: [4], cheer: [5, 0, 1], phone: [6], down: [7] }
  // 신나게 걸어온 아이는 닿은 자리에서 깡충 뛴다.
  const hops = (role, act, face) => role === 'child' && act === 'walk' && face === 'cheer'
  const posesOf = (role, act, face) =>
    hops(role, act, face) ? [0, 1, 5] : (role === 'child' ? poses[act] : act === 'phone' && [2]) || [0, 1]
  // 온몸 그림으로 보여 줄 장면이면 자리의 이름을, 아니면 빈 글을 준다.
  function fitsSmall(t, cast) {
    const g = groundOf(t),
      kid = cast.length === 1 && cast[0].role === 'child',
      call = cast.length === 1 && !kid && t.act === 'phone',
      kind = call ? 'up' : stance[t.act]
    // 온몸 그림의 부모는 웃으면서 전화한다. 걱정스러운 전화는 얼굴이 보이게 상반신으로 둔다.
    if (!t.run || t.worry || !g?.[kind] || !cast.length || !cast.every((a) => miniSheet(a.role, t.facts)))
      return ''
    // 집에서는 책가방을 멘 채 가만히 서 있지 않는다.
    if (kid) return g.home && (t.facts.now || /^(rest|talk)$/.test(t.act)) ? '' : kind
    return g.suit && (call || kind === 'go') ? kind : ''
  }
  // 요즘 나온 장면. 같은 곳의 같은 그림이 곧 되풀이되면 서는 쪽을 바꾼다.
  const lately = []
  function timesLately(name) {
    const n = lately.filter((v) => v === name).length
    lately.push(name)
    if (lately.length > 5) lately.shift()
    return n
  }
  function perform(t) {
    // 이름표는 그림과 함께 바뀐다. 먼저 바뀌면 길 위에 ‘거실’이라고 적힌다.
    const label = document.querySelector('#location')
    if (label) label.textContent = t.title
    const o = t.facts,
      spot = findPlace(t.key, o, t.light),
      now = clock(),
      last = play
    const mark = [
      t.run ? 'run' : 'scene',
      t.key,
      t.who,
      t.face,
      t.tone,
      t.worry,
      t.act,
      t.hold,
      t.emote,
      t.light,
      t.caller?.name,
      t.job,
      t.pal,
      t.first?.look,
      o.view?.slice(1),
      o.turn,
      o.girl,
      o.mom,
    ].join('/')
    // 같은 장면을 다시 부르면 처음부터 다시 움직이지 않는다.
    if (last && last.mark === mark && !t.alarm) {
      last.tableau = t
      return
    }
    // 학년이 바뀌면 지난 학년의 얼굴은 다시 쓰지 않는다. 방금 마련한 것만 남긴다.
    if (last && last.o.now !== o.now) (trim(baked, 4), trim(cuts, 8))
    const same = last && last.spot.key === spot.key && last.sky === (t.light || '')
    if (last && !quietMotion && !document.hidden) keepOld(now, same ? 130 : t.run ? 220 : 320)
    lookAgain()
    const cast = makeCast(t, o),
      small = fitsSmall(t, cast),
      again = t.run ? timesLately(t.key + small) : 0,
      // 큰 상반신은 바깥에서만 걷는다. 안에서는 서서 말하고, 차 안에서는 앉아서 간다.
      indoors = !small && !outside.has(spot.no),
      act = t.act !== 'walk' || !indoors ? t.act : spot.no === 7 ? 'ride' : cast[1] ? 'talk' : 'rest',
      before = new Map(same ? last.cast.map((a) => [a.role, a]) : [])
    // 같은 곳에서 상반신이 되풀이되면 건너편에 서서 반대쪽을 본다.
    if (t.run && !small && cast.length === 1 && again % 2)
      Object.assign(cast[0], { x: W - cast[0].x, flip: true })
    const wait = t.big ? 1050 : same ? 0 : 90
    for (const a of cast) {
      const was = before.get(a.role),
        b = was && was.flip === a.flip ? was : null
      a.now = b ? b.now : { dim: a.dim ? 1 : 0 }
      a.born = b ? b.born : now + wait
      a.look = a.art.map((v) => v.slice(0, 2).join(':')).join()
      a.hop = b && b.look !== a.look ? now : b ? b.hop : 0
    }
    play = {
      mark,
      tableau: t,
      o,
      spot,
      cast,
      term: termOf(o.month),
      sky: t.light && t.light !== 'day' ? t.light : '',
      weather: weatherOf(spot, o, t.light),
      act,
      emote: t.emote || '',
      run: !!t.run,
      small,
      again,
      way: small && wayOf(t, small, again, last, cast.length),
      held: 0,
      big: t.big ? now : 0,
      // 화면이 알림판을 이미 띄웠으면 무대에서 같은 소리를 두 번 내지 않는다.
      alarm: t.alarm && signs[t.alarm] && !document.querySelector('.fl-alarm') ? now : 0,
      sign: signs[t.alarm],
      born: now,
      still: quietMotion || t.still,
    }
    // 지금 필요한 얼굴은 바로 부르고, 대신할 얼굴은 줄에 세운다.
    const heads = (a) => (a.mug ? a.mug : a.art)
    for (const a of cast)
      heads(a)
        .slice(0, 1)
        .flatMap(sheetsOf)
        .forEach((name) => fetchArt(name, true))
    draw(now)
    due = 0
    wake()
    warmUp()
  }
  // 잎 색을 옮긴 배경은 칠하는 데 시간이 걸린다. 자주 가는 곳은 쉬는 틈에 조금씩 미리 칠해 둔다.
  let warmed = ''
  async function warmUp() {
    const { term, o } = play,
      list = [o.month > 11 || o.month < 3 ? 21 : 0, 21, 2, 33, 16, 28, 6, 13, 15, 30, 5, 34],
      // 철이 바뀌거나 장소 그림이 새로 오면 처음부터 다시 센다.
      mine = term + ['town', 'after', 'dream', 'season'].filter((name) => inHand.has(name))
    if (warmed === mine) return
    warmed = mine
    for (const no of list) {
      if (!inHand.has(bgName(no))) continue
      await cutOut([[bgName(no), no % 9]])
      if (warmed !== mine) return
      await slowly(no === 33 ? noonSteps(no) : leafSteps(no, term), whenIdle)
      // 다 칠했으면 원래 칸은 버린다. 지금 장면의 칸이 밀려나지 않는다.
      cuts.get(bgName(no) + ':' + (no % 9))?.pic?.close()
      cuts.delete(bgName(no) + ':' + (no % 9))
    }
  }
  function describe(t, o, s) {
    const title = placeName(t.key, s)
    const who = oldWho[t.who] || t.who,
      level = o.year >= 10 ? '재수생' : ['초등학생', '중학생', '고등학생'][o.now] || '',
      kid = s?.name || o.name || '아이',
      [me, partner] = typeof parents === 'function' && s?.family ? parents(s) : ['엄마', '아빠']
    const call = {
      child: `${level} ${kid}`,
      me,
      partner,
      grad: `졸업한 ${kid}`,
      later: `몇 해 뒤의 ${kid}`,
      ...roleNames,
      ...t.names,
    }
    const names = (casts[who] ?? casts.me)
      .split(' ')
      .filter(Boolean)
      .map((r) => call[r])
    return names.length ? `${title}. ${names.join(', ')}` : title
  }
  function setScene(s, scene = {}) {
    stageUp(s, scene, {
      act: '',
      face: scene.face || oldMood[scene.mood] || '',
      emote: scene.emote || '',
      big: !!scene.big,
      alarm: scene.alarm && scene.alarm !== 'talk' ? scene.alarm : '',
    })
  }
  const motions = new Set(words('walk write doze sleep cheer phone down ride talk rest'))
  // 하루 줄의 act 는 일의 종류(school, academy…)일 때도 있다. 장소가 비어 있으면 그것으로 고른다.
  const errands = {
    school: 'classroom',
    academy: 'academy',
    tutor: 'desk',
    live: 'liveClass',
    study: 'studyCafe',
    online: 'room',
    self: 'room',
    hobby: 'playground',
    family: 'living',
    rest: 'living',
    ride: 'carBack',
    bus: 'busStop',
    partner: 'kitchen',
    me: 'office',
    money: 'paper',
    friend: 'snack',
    sleep: 'room',
    morning: 'kitchen',
    weekend: 'playground',
    exam: 'studyCafe',
    vacation: 'roomDay',
    weather: 'street',
    grandma: 'grandma',
    neighbor: 'elevator',
  }
  // 아이 없이 어른만 있는 장면
  const alone = { ...mirror, sulky: 'upset', sleepy: 'tired', focus: 'think' }
  const actTone = { down: 'tired', doze: 'tired', sleep: 'tired', phone: 'call', write: 'think' }
  function toneFor(who, face, act) {
    if ((casts[who] ?? casts.me).includes('child')) return mirror[face] || ''
    return alone[face] || actTone[act] || ''
  }
  const actFace = {
    write: 'focus',
    doze: 'sleepy',
    sleep: 'sleepy',
    cheer: 'cheer',
    phone: 'giggle',
    down: 'quiet',
  }
  // 휴대폰이나 종이를 든 그림을 쓸 만한 글
  const onPhone = /휴대폰|핸드폰|(^|[^쿠드])폰|톡방|카톡|톡으로|문자|전화|답장|메시지|영상/,
    grips = {
      giggle: onPhone,
      shy: onPhone,
      proud: /종이|시험지|성적표|상장|봉투|편지|계획표|공책|명함|목록|쪽지|통장|영수증/,
    },
    desks = new Set(
      words(`desk room roomDay living kitchen kitchenNight dinner paper screen office snack academy
        academyDesk liveClass studyCafe bootcamp classroom library lab club examRoom`),
    )
  // 연필은 책상이 있는 자리나 읽고 쓰는 글에서만 든다. 흐르는 줄은 setRun 이 미리 골라 둔다.
  function holding({ face, act }, place, text) {
    if (face === 'focus') return !!act || desks.has(place) || bookish.test(text)
    return act === 'phone' || !!grips[face]?.test(text)
  }
  // worried(docs/art-request.md 의 첫째 장)가 들어와 등록되면, 웃는 얼굴 하나로 버티던 부모의 전화와
  // 이웃 엄마, 의사, 반장 엄마가 걱정하는 장면에서 얼굴을 갈아 끼운다. 아이가 웃거나 웃고 끝나는 글이면 그대로 둔다.
  const relief = /웃으[며면셨]|웃었|먼저 계산|다 붙었|좋아[지졌]|좋죠/,
    onCall = /전화[가를로]? ?(왔|와서|받|했|하[셨셔니]|드리|돌)|통화/,
    badCall =
      /한숨|무슨 일 있으세|도박|빌렸|신고[하했를]|사고[가로]|119|쓰러|다쳤|안 (온다|탔|나온)|떨어졌다는|지구대|직접 전화하셨|죄송|놀란|얼굴이 뜨거|확인해 보겠|본 적이 없|어딘지 모르|두고 왔어|비워 드리|불안/,
    coldTalk =
      /따졌|따지[고는]|큰소리|싸웠|무슨 소리냐|목소리가 (차가|높)|목소리를 낮|어이없|맞잖아|다던데요|라면서요|아니에요\?|뒤도 안|가 버렸|인사도 없이|앞만 보고|다른 줄|고개만 (까딱|숙)|말을 뚝|얘기를 멈|어색[하했]다|하지 말아 주세요|얘기는 아니죠|는 아세요|모르시는구나/,
    sadTalk =
      /한숨|(^|[^가-힣])울[었고어먹면]|눈물|걱정|무슨 일(이| 있)|속상|서운|힘들|죄송|놀랐|머뭇|아까[워웠]|잠을|못 잤|못 보셨|심한 말|혼자 있|괜찮냐고|민원|못 받/
  // hard 는 굳은 얼굴, worry 는 걱정하는 얼굴, 빈 글이면 늘 쓰던 얼굴이다.
  function worryOf({ who, key, face, tone, act, text = '' }) {
    const low = mirror[face]
    if (!listed('worried') || (face && !low && face !== 'focus') || relief.test(text)) return ''
    if (tone === 'call') return low || badCall.test(text) ? 'worry' : ''
    // 흐르는 줄에서 혼자 전화하는 부모. 단톡방을 보는 줄은 전화가 아니고, 회사에는 따로 그린 얼굴이 있다.
    if (act === 'phone' && !/^(chat|office)$/.test(key))
      return low && tone === 'listen' && /Only$/.test(who) && onCall.test(text) ? 'worry' : ''
    if (!sad.has(tone)) return ''
    if (who === 'doctor' || who === 'leader') return 'worry'
    if (who !== 'moms') return ''
    if ((tone === 'upset' && !act) || coldTalk.test(text)) return 'hard'
    return tone === 'tears' || (tone === 'listen' && low && !act) || sadTalk.test(text) ? 'worry' : ''
  }
  // 걸을 길이 없는 곳을 걷는다고 하면 그리로 가는 길을 보여 준다. 집이면 현관이다.
  const routes = {
    academy: 'street',
    studyCafe: 'street',
    library: 'street',
    liveClass: 'busStop',
    classroom: 'gate',
    lab: 'gate',
    desk: 'door',
    room: 'door',
    roomDay: 'door',
    kitchen: 'door',
    dinner: 'door',
  }
  // ‘몰두’는 공책을 펴고 연필을 쥔 그림이다. 읽고 쓰는 글이 아니면 몸짓에 맞는 얼굴로 바꾼다.
  const bookish =
    /책(?![상장])|노트|문제|시험지|숙제|외[우운웠]|인강|수업|풀이|읽|적[었어는]|썼|펜|요점|자습|설명/
  // 어른만 있는 줄에 표정이 없으면 말풍선을 따른다. 빈 운동화를 보면서 활짝 웃지 않게 한다.
  const bubbles = { '...': 'listen', 땀: 'awkward', 욱: 'upset' }
  // 날짜가 저절로 흐르는 화면. beat.act 는 몸짓이고, 하루 줄을 통째로 넘기면 beat.run 을 몸짓으로 읽는다.
  function setRun(s, beat = {}) {
    const act = motions.has(beat.run) ? beat.run : motions.has(beat.act) ? beat.act : 'walk'
    const kind = String(beat.run ? beat.act : '').split('-')
    const who =
      beat.who && beat.who !== 'child'
        ? beat.who
        : { me: 'meOnly', money: 'meOnly', partner: 'partnerOnly' }[kind[0]]
    const errand = kind[0] === 'ride' && kind[1] === 'bus' ? 'busStop' : errands[kind[0]],
      there = beat.place || errand || 'living',
      road = (act === 'walk' && routes[there]) || there,
      // 학원가 그림은 늘 네온이 켜진 밤이다. 낮의 길은 지금 사는 동네의 그림으로 보여 준다.
      place = road === 'street' && beat.light === 'day' ? 'area:' + s?.area : road,
      idle = beat.face === 'focus' && act !== 'write' && !bookish.test(beat.text || ''),
      face = idle ? '' : beat.face,
      grown = who && !(casts[who] || '').includes('child'),
      tone = grown && !face && !actTone[act] ? bubbles[beat.emote] : ''
    stageUp(
      s,
      { ...beat, face, tone, place, who: who || beat.who || 'child' },
      {
        run: true,
        act,
        // 이 줄을 읽는 데 걸리는 시간(초). 걷는 빠르기를 여기에 맞춘다.
        span: clamp(beat.span || 1.1 + (beat.text || '').length * 0.084, 0.6, 8.4),
        face: face || actFace[act] || '',
        emote: beat.emote || { doze: 'zzz', sleep: 'zzz' }[act] || '',
        big: false,
        alarm: '',
      },
    )
  }
  const neighbors = {
    laundry: /세탁소|수선/,
    aunt: /고모/,
    landlord: /집주인/,
    guard: /경비/,
    barista: /스터디카페/,
    police: /지구대|경찰/,
  }
  // 전화 건 사람의 이름(‘할머니’, ‘최 실장’, 아이 이름)으로 배역을 찾는다. 모르는 사람은 그림자 얼굴이다.
  function callerOf(s, name) {
    // 어른이 된 아이처럼 배역을 이미 아는 사람은 그대로 쓴다.
    if (!name || name.role) return name || null
    const say = (text) => (s?.family && typeof tell === 'function' ? tell(s, text) : text),
      other = typeof parents === 'function' && s?.family ? parents(s)[1] : ''
    const role =
      { 할머니: 'grandma', 할아버지: 'grandpa', '박 부장': 'boss', '학원 선생님': 'teacherM' }[name] ||
      (name === s?.name || name === say('{아이}') ? 'child' : '') ||
      (name === say('{친구}') || name === say('{친구이름}') ? 'friend' : '') ||
      (s?.elder?.kind === 'second' && (name === say('{첫째}') || name === say('{첫째이름}')) ? 'elder' : '') ||
      (name === say('{이웃} 엄마') ? 'moms' : '') ||
      // ‘현준이 엄마’의 전화에 현준이 얼굴이 뜨지 않게, 어른인지부터 본다.
      (/ 엄마$/.test(name) ? 'leader' : '') ||
      (casting.palOf(s, name) >= 0 ? 'friend' : '') ||
      (name === other || name === say('{짝}') ? 'partner' : '') ||
      (listed('people3') && Object.entries(neighbors).find(([, who]) => who.test(name))?.[0]) ||
      (/실장/.test(name) ? 'choi' : /담임/.test(name) ? 'teacher' : /보건/.test(name) ? 'nurse' : 'stranger')
    return { name, role }
  }
  // 이웃 엄마 말고 다른 집 엄마가 나오는 글. 글에 먼저 나오는 이름이 그 자리에 선 사람이라, 얼굴도 다른 엄마로 바꾼다.
  function otherMom(s, story) {
    if (!s?.family || typeof tell !== 'function') return ''
    const at = (name) => (story.includes(name) ? story.indexOf(name) : 1e9),
      near = at(tell(s, '{이웃} 엄마')),
      tags = ['{친구}', '{상대}', '{셋째}', ...(typeof paths === 'undefined' ? [] : Object.values(paths.tags).map((tag) => `{${tag}}`))],
      names = tags.map((tag) => tell(s, tag + ' 엄마')).concat('그 집 엄마').sort((a, b) => at(a) - at(b))
    return at(names[0]) < near ? names[0] : ''
  }
  // 어른이 된 아이의 일터(works 의 칸, 0이면 그 장소 그대로)와 옷(grown 의 칸).
  // 같은 곳이라도 하는 일이 다르면 결말이 job 에 [일터, 옷]을 따로 적는다. 옷이 없으면 재킷 차림이다.
  const jobs = Object.fromEntries(
    words(`hospital:10 clinic:00 pharmacy:00 lab:20 classroom:01 counsel:01 univ:01 bank:01 office:61 snack:01
      store:01 street:01 busStop:01 subway:01 kitchen:03 cafeteria:03 hall:42 editRoom:72 carsNight:02
      wayHome:02 airport:02 riverBike:02 carFront:32 river:82 field:01 gym:91`).map((row) => {
      const [place, cells] = row.split(':')
      return [place, [...cells].map(Number)]
    }),
  )
  function tableauOf(s, scene, how) {
    const o = facts(s, scene.turn),
      work = scene.who === 'later' && (scene.job || jobs[scene.place]),
      lent = homeward(lentTo(scene), scene, o),
      where = casting.placeOf({ ...scene, place: lent, run: how.run }, o, listed)
    if (listed('house2')) {
      const kept = s?.family && typeof homeThings !== 'undefined' && homeThings.rows
      o.settled = !!kept && !!(homeThings.petOf(s) || homeThings.set(s, 'living', homeThings.slotsIn.living).length)
      // 동물 이야기는 어항이나 고양이가 보이는 쪽에서 본다.
      const pet = kept && homeThings.petOf(s),
        view = pet && where === 'living' && (scene.text || '').includes(pet.name) ? '' : casting.viewOf(where, scene, o, listed)
      if (view) o.view = [where, ...view.split('/')]
    }
    const named = findPlace(where, o),
      spot = work?.[0] && listed('works') ? findPlace('works:' + work[0], o) : named,
      story = (scene.title || '') + ' ' + (scene.text || ''),
      // 처음 마주치는 이야기에서는 아직 s.heart 가 없다. 이 집에 오기로 된 줄거리로 안다.
      yellow = !!s?.family && typeof hearts !== 'undefined' && hearts.is(s, 'secret') && /노랗게|노란 머리/.test(story),
      // 첫째가 그 자리에 안 온 글이나 전화로만 나오는 글에는 첫째를 세우지 않는다.
      firstborn = s?.elder?.kind === 'second' && !/이번 추석에도 안 왔|전화기 너머로/.test(story) ? s.elder : null
    let who = scene.who || (schoolish.has(named.key) ? 'child' : 'me')
    if (!firstborn) who = { firstMe: 'meOnly', firstKid: 'child', firstAll: 'family' }[who] || who
    // 첫째한테서 온 전화는 첫째 얼굴이 뜬다. 문자와 사진 얘기는 전화가 아니다.
    const ring = !scene.caller && firstborn && (scene.tone === 'call' || how.act === 'phone') && /Only$|^me$/.test(who) && /전화|통화|끊/.test(story) && story.includes(tell(s, '{첫째}')),
      caller = ring ? { name: tell(s, '{첫째}'), role: 'elder' } : callerOf(s, scene.caller)
    const mother = who === 'moms' ? otherMom(s, story) : ''
    if (mother) who = 'leader'
    if (who === 'me' && yellow && listed('crush2') && /물들인 애/.test(story)) who = 'crush'
    // 나이가 든 부모는 집에서 집 옷으로 돌아다닌다. 그 그림은 둘 다 나이 든 모습이라 고3부터 쓴다.
    o.homey = o.lateMom && homey.has(spot.key)
    const tone =
        scene.tone || (scene.upset ? 'upset' : toneFor(oldWho[who] || who, scene.face || how.face, how.act)),
      worry = worryOf({ ...scene, who, tone, act: how.act, key: spot.key })
    const t = {
      ...how,
      key: spot.key,
      who,
      // 혼자 전화하는 부모는 걱정하는 얼굴로도 휴대폰을 귀에 댄다.
      tone: worry && how.act === 'phone' ? 'call' : tone,
      worry,
      speaker: scene.speaker || '',
      caller,
      hold: holding(how, spot.key, scene.text || ''),
      names: s?.family && typeof tell === 'function' ? { moms: tell(s, '{이웃} 엄마'), ...(mother && { leader: mother }), ...(firstborn && { elder: tell(s, '{첫째}') }) } : {},
      pal: casting.palOf(s, (typeof scene.caller === 'string' ? scene.caller : '') + ' ' + story),
      first: firstborn && { girl: !!firstborn.girl, look: casting.firstLook({ ...scene, text: story, tone: caller?.role === 'elder' ? 'call' : tone }) },
      kin: s?.elder?.kind === 'next' ? (raisedByMom(s) ? 2 : 6) : 0,
      yellow,
      light: scene.light || '',
      still: !!scene.still,
      text: scene.text || '',
      job: work?.[1],
      facts: o,
    }
    t.title = scene.tag || (o.view ? named.name : placeName(spot.key, s))
    return t
  }
  function stageUp(s, scene, how) {
    tableau = tableauOf(s, scene, how)
    board.setAttribute('aria-label', describe(tableau, tableau.facts, s))
    getReady(tableau)
    followRoad(s)
  }
  // 무대와 따로 장면 한 장(1120x630)을 그려 준다. 보내는 그림(share.js)이 쓴다. 지금 무대에 벌어진 장면은 건드리지 않는다.
  // 그림이 오는 중이면 기다렸다가 그리고, 끝내 안 오면 온 것까지만 그린다. crowd 는 사람이 이미 그려진 곳에도 우리 식구를 세운다.
  async function sceneShot(s, scene, patience = 7000) {
    const t = tableauOf(s, scene, { act: '', face: scene.face || '', emote: '', big: false, alarm: '' }),
      o = t.facts,
      soon = (f) => setTimeout(f, 0),
      till = clock() + patience,
      sky = t.light === 'day' ? '' : t.light,
      people = makeCast(t, o).filter((a) => a.art.length || a.mug),
      names = () => {
        const spot = findPlace(t.key, o, t.light)
        return [
          ...(spot.draw && !listed(spot.art?.[0]) ? [] : [listed(spot.art?.[0]) ? spot.art[0] : bgName(spot.no)]),
          ...people.flatMap((a) => sheetsOf((a.mug || a.art)[0])),
        ]
      }
    later(names())
    while (names().some((name) => !inHand.has(name)) && clock() < till) await new Promise((f) => setTimeout(f, 60))
    const spot = settle(findPlace(t.key, o, t.light)),
      c = sheetOf(W, H),
      g = c.getContext('2d')
    await cutOut(cellsOf(t))
    const back = await slowly(paintBack(spot, termOf(o.month), [spot.wash, sky].filter(Boolean).join('+')), soon)
    if (back) {
      g.drawImage(back, 0, 0)
      back.width = 0
    } else {
      g.fillStyle = slope(g, '#3d3764', '#7d6590', '#c9908c')
      g.fillRect(0, 0, W, H)
    }
    if (wordless(spot) && !scene.crowd) return c
    const light = lightOn({ sky }, spot),
      picks = people.map((a) => [a, (a.mug || a.art).find(ready)]).filter(([, pick]) => pick),
      fit = [0.66, 0.66, 0.58, 0.44][picks.length] || 0.44,
      sizes = picks.map(([a]) => Math.min(a.size || 505, W * fit)),
      floor = Math.max(H, ...picks.map(([, [sheet, idx]], i) => 12 + sizes[i] * (1 - faceOf(sheet, idx).top / CELL)))
    for (const [i, [a, [sheet, idx, look = {}]]] of picks.entries()) {
      await new Promise(soon)
      const img = bake(sheet, idx, { ...look, tint: mix2(light, a.dim ? '#e6e0f0' : ''), rim: beamOn({ sky }, spot, a.flip) })
      drawStrips(g, img, a.x, floor + ((CELL - faceOf(sheet, idx).bot + 4) * sizes[i]) / CELL, sizes[i], a.flip, still)
    }
    return c
  }
  // 쓸 칸과 배경을 뒤에서 마련한 다음 장면을 연다. 그동안은 앞 장면이 남아 있다.
  // 마련하는 사이에 장면이 또 바뀌면 지나간 것은 건너뛴다. 1초 넘게 밀리면 마련된 것부터 보여 준다.
  let upNext = null,
    since = 0
  const passed = () => upNext && clock() - since < 1000
  async function getReady(t) {
    upNext = t
    if (since) return
    since = clock()
    try {
      while (upNext) {
        t = upNext
        upNext = null
        // 3초가 지나도 안 되거나 마련하다 틀어지면 시트에서 바로 그린다.
        const work = prepare(t).catch(() => []),
          blinks = await Promise.race([work, new Promise((late) => setTimeout(late, 3000, []))])
        if (!blinks) continue
        perform(t)
        // 깜박이는 눈은 장면을 연 다음 한 장씩 굽는다. 다음 장면이 오면 그만둔다.
        for (const one of blinks) {
          await new Promise((f) => setTimeout(f, 40))
          if (upNext) break
          bake(...one)
        }
        since = clock()
      }
    } finally {
      since = 0
    }
  }
  // 장면을 연 뒤에 구울 얼굴을 돌려준다. 그사이 지나간 장면이라 그만두었으면 null 이다.
  async function prepare(t) {
    // 다음 학년의 아이 그림은 두 달 앞서 받는다.
    later([kidSheet(2)])
    const o = t.facts,
      sky = t.light === 'day' ? '' : t.light,
      soon = (f) => setTimeout(f, 0)
    // 배경이 아직 오는 중이면 앞 장면을 조금 더 보여 준다. 그사이 장면이 또 바뀌면 그쪽을 기다린다.
    const has = (place) => ((place = settle(place)), place.painted || inHand.has(place.sheet)),
      place = findPlace(t.key, o, t.light)
    while (play && !has(place) && has(play.spot) && clock() - since < 2500) {
      if (upNext) return null
      await new Promise((f) => setTimeout(f, 60))
    }
    await cutOut(cellsOf(t))
    if (passed()) return null
    const spot = settle(findPlace(t.key, o, t.light))
    await backdrop(spot, termOf(o.month), sky, soon)
    // 사람도 한 장씩 쉬어 가며 구워 둔다. 온몸 그림은 걷는 쪽에 맞춰 두 자세를 굽는다.
    const cast = makeCast(t, o),
      small = fitsSmall(t, cast),
      light = lightOn({ sky }, spot),
      list = [],
      blinks = []
    if (small) {
      const again = t.run ? lately.filter((v) => v === t.key + small).length : 0,
        rim = beamOn({ sky }, spot, wayOf(t, small, again, play, cast.length).dir < 0)
      for (const { role } of cast)
        for (const i of posesOf(role, t.act, t.face))
          list.push([miniSheet(role, o), rowOf(role, o) + i, { tint: halfOf(light), rim }])
    } else
      for (const { role, art, dim, flip } of cast) {
        const [sheet, idx, look] = art.find(ready) || []
        if (!sheet) continue
        const face = (lids) => {
          const tint = mix2(light, dim ? '#e6e0f0' : '')
          return [sheet, idx, { ...look, lids, tint, rim: beamOn({ sky }, spot, flip) }]
        }
        const asleep = role === 'child' && /sleep|doze/.test(t.act)
        list.push(face(asleep ? 2 : look?.lids || 0))
        if (!t.still && faceOf(sheet, idx).near) blinks.push(face(1), ...(asleep ? [] : [face(2)]))
      }
    for (const one of list) {
      await new Promise(soon)
      if (passed()) return null
      bake(...one)
    }
    // 마지막 얼굴을 굽는 일과 장면을 여는 일이 한 덩어리로 붙지 않게 한 번 쉰다.
    await new Promise(soon)
    return blinks
  }

  // ── 날씨와 작은 움직임 ────────────────────────────────
  function weatherOf(spot, o, light) {
    if (light === 'rain' || light === 'snow') return light
    if (/^(carsNight|umbrella)$/.test(spot.key)) return 'rain'
    const term = termOf(o.month),
      open = outside.has(spot.no)
    // 새 그림은 하늘이 트인 곳에만 꽃잎과 낙엽, 눈을 날린다.
    if (spot.art && inHand.has(spot.art[0]))
      return /^(gate|dorm|univSpring|regions:\d)$/.test(spot.key)
        ? { spring: 'petal', fall: 'leaf', winter: 'snow' }[term] || ''
        : ''
    if (spot.no === 3 || spot.no === 7) return term === 'winter' ? 'snow' : 'rain'
    if (spot.no === 12) return 'snow'
    if (spot.no === 31) return spot.patch ? '' : 'snow'
    if ([18, 19, 20].includes(spot.no)) return 'spark'
    if (!open) return ''
    return { spring: 'petal', fall: 'leaf', winter: 'snow' }[term] || ''
  }
  const dot = (x, y, w, h, col) => {
    pen.fillStyle = col
    pen.fillRect(Math.round(x), Math.round(y), w, h)
  }
  // 새 그림 가운데 하늘이 트인 곳. 나머지 새 그림은 방 안이라 비나 눈을 날리지 않는다.
  const openAir =
    /^(carsNight|umbrella|shadows|busStop|gate|dawn|graduation|dorm|univSpring|regions:\d+|places:[128]|outside:5)$/
  function drawWeather(kind, now, spot) {
    if (!kind) return
    const t = now / 1000,
      full = spot.fresh ? openAir.test(spot.key) : outside.has(spot.no) || spot.no === 3,
      pane = !spot.fresh && !spot.patch && panes[spot.no]
    if (!full && !pane && kind !== 'spark') return
    const whole = full || kind === 'spark',
      spots = whole ? [0, 0, 1, 1] : pane.flat(),
      [sx, sy, sk] = (!whole && spot.shot) || [0, 0, 1]
    const xs = spots.filter((_, i) => i % 2 === 0).map((v) => ((v - sx) / sk) * W),
      ys = spots.filter((_, i) => i % 2).map((v) => ((v - sy) / sk) * H)
    const x0 = Math.min(...xs),
      y0 = Math.min(...ys),
      w = Math.max(...xs) - x0,
      h = Math.max(...ys) - y0
    const many = full ? 1 : 0.55
    pen.save()
    if (!whole) glass(pen, spot)
    const wrap = (v, m) => ((v % m) + m) % m
    if (kind === 'rain')
      for (let i = 0; i < 74 * many; i++) {
        const fast = 760 + noise(i) * 420,
          y = y0 + wrap(noise(i + 90) * h + t * fast, h + 40) - 30,
          x = x0 + wrap(noise(i + 7) * w * 1.3 - t * 150 - y * 0.12, w + 20) - 10
        const far = i % 3 === 0
        dot(x, y, 2, far ? 8 : 14, far ? '#c4d6ff4d' : '#d5e3ff80')
        dot(x - 2, y + (far ? 8 : 14), 2, far ? 6 : 10, far ? '#c4d6ff3d' : '#d5e3ff66')
      }
    if (kind === 'snow')
      for (let i = 0; i < 58 * many; i++) {
        const near = i % 4 === 0,
          size = near ? 7 : i % 2 ? 4 : 5,
          y = y0 + wrap(noise(i + 40) * h + t * (near ? 88 : 46 + noise(i) * 20), h + 16) - 10,
          x = x0 + wrap(noise(i + 3) * w + Math.sin(t * 0.9 + i) * 16 - t * 9, w)
        dot(x, y, size, size, near ? '#ffffffe6' : '#eef3ffb8')
      }
    if (kind === 'petal')
      for (let i = 0; i < 24; i++) {
        const y = wrap(noise(i + 21) * H + t * (34 + noise(i) * 30), H + 30) - 20,
          x = wrap(noise(i + 5) * W - t * 26 + Math.sin(t * 1.3 + i * 2) * 26, W + 30) - 15,
          turn = Math.floor(t * 3 + i) % 3
        dot(x, y, turn ? 9 : 5, turn === 1 ? 4 : 7, '#ffc3d6')
        dot(x + 2, y + 2, turn ? 4 : 2, 2, '#fff0f5')
      }
    if (kind === 'leaf')
      for (let i = 0; i < 18; i++) {
        const y = wrap(noise(i + 33) * H + t * (44 + noise(i) * 34), H + 30) - 20,
          x = wrap(noise(i + 9) * W - t * 34 + Math.sin(t * 1.7 + i) * 34, W + 30) - 15,
          turn = Math.floor(t * 3.4 + i) % 4
        const col = ['#e8923a', '#d8642c', '#f0b545'][i % 3]
        dot(x, y + 2, turn === 1 ? 5 : 11, 5, col)
        dot(x + 3, y, turn === 2 ? 3 : 5, 9, col)
        dot(x + (turn > 1 ? 9 : -2), y + 6, 4, 2, '#8a4a26')
      }
    if (kind === 'spark')
      for (let i = 0; i < 16; i++) {
        const y = H - wrap(noise(i + 60) * H + t * (12 + noise(i) * 14), H),
          x = noise(i + 13) * W + Math.sin(t * 0.7 + i) * 12,
          wink = (Math.sin(t * 2.2 + i * 1.7) + 1) / 2
        if (wink < 0.25) continue
        dot(x, y, 4, 4, '#fff2b8')
        if (wink > 0.8) {
          dot(x - 4, y + 1, 12, 2, '#fff2b8b0')
          dot(x + 1, y - 4, 2, 12, '#fff2b8b0')
        }
      }
    pen.restore()
  }
  // 김이 오르는 자리. 553x310 칸 기준.
  const steams = {
    14: [
      [257, 169],
      [278, 169],
      [394, 169],
    ],
    10: [[188, 150]],
    21: [[163, 148]],
  }
  function drawSteam(now, spot) {
    if (spot.fresh || spot.shot) return
    for (const [n, [x, y]] of (steams[spot.no] || []).entries())
      for (let i = 0; i < 7; i++) {
        const up = (now / 1000 / 2.4 + i / 7 + n * 0.3) % 1
        const r = 6 + up * 8
        dot(
          x * K + Math.sin(up * 7 + i + n) * 8 - r / 2,
          y * K - up * 74,
          r,
          r,
          `rgba(255,250,240,${0.42 * (1 - up)})`,
        )
      }
  }

  // 단톡방 그림이 오기 전까지, 혼자 휴대폰을 보는 장면에는 옆에 말풍선이 쌓이는 화면을 띄운다.
  function drawPhone(now, p) {
    const age = p.still ? 9e3 : now - p.born - 260
    if (age < 0) return
    const w = 218,
      h = Math.min(404, seen.h - 96),
      x = Math.round(seen.x + seen.w * 0.835 - w / 2),
      y = Math.round(
        seen.y + (seen.h - h) / 2 + 14 + (1 - ease(age / 320)) * 90 + (p.still ? 0 : Math.sin(now / 900) * 3),
      ),
      slab = (g, col) => {
        dot(x - g, y + 12 - g, w + g * 2, h - 24 + g * 2, col)
        dot(x + 6 - g, y + 6 - g, w - 12 + g * 2, h - 12 + g * 2, col)
        dot(x + 12 - g, y - g, w - 24 + g * 2, h + g * 2, col)
      }
    halo(pen, x + w / 2, y + h / 2, 330, '#5f7fb0', 0.7)
    slab(6, INK)
    slab(0, '#5a5273')
    dot(x + 12, y + 16, w - 24, h - 32, '#aec6db')
    pen.save()
    pen.beginPath()
    pen.rect(x + 12, y + 50, w - 24, h - 66)
    pen.clip()
    // 새 말이 하나 올 때마다 지난 말이 한 칸씩 위로 밀린다.
    const pace = 1150,
      count = Math.floor(age / pace),
      push = p.still ? 1 : ease((age % pace) / 240)
    let foot = y + h - 28
    for (let i = count; i > count - 8 && foot > y; i--) {
      const mine = '00100010010'[(i + 22) % 11] === '1',
        rows = noise(i * 3 + 5) > 0.62 ? 2 : 1,
        bw = 70 + Math.round(noise(i * 5 + 2) * 9) * 7,
        bh = 14 + rows * 14
      if (i === count) foot += (1 - push) * (bh + 14)
      const bx = mine ? x + w - 22 - bw : x + 52,
        by = Math.round(foot - bh)
      if (!mine) {
        dot(
          x + 20,
          by - 2,
          24,
          24,
          ['#f2a27e', '#8fc7a0', '#c79be0', '#f0c65e'][Math.floor(noise(i * 11) * 4)],
        )
        dot(x + 26, by + 3, 12, 8, '#fff4e2')
        dot(x + 23, by + 14, 18, 8, '#fff4e2')
      }
      dot(bx, by + 3, bw, bh - 6, mine ? '#ffe15a' : '#ffffff')
      dot(bx + 3, by, bw - 6, bh, mine ? '#ffe15a' : '#ffffff')
      dot(mine ? bx + bw : bx - 5, by + 6, 5, 5, mine ? '#ffe15a' : '#ffffff')
      for (let r = 0; r < rows; r++)
        dot(
          bx + 10,
          by + 10 + r * 14,
          r && rows > 1 ? (bw - 20) * 0.6 : bw - 20,
          5,
          mine ? '#a98524' : '#8e8aa4',
        )
      foot -= bh + 14
    }
    pen.restore()
    dot(x + 12, y + 16, w - 24, 34, '#93aecb')
    dot(x + 24, y + 28, 8, 8, '#3f4a6a')
    dot(x + 42, y + 29, 84, 7, '#3f4a6a')
    dot(x + 134, y + 29, 22, 7, '#6c7c9d')
    dot(x + w / 2 - 22, y + 6, 44, 4, '#2a2238')
  }

  // ── 몸짓 ──────────────────────────────────────────────
  // u 는 발치 0 에서 정수리 1. 어깨 아래는 붙박이고 고개만 흔들린다.
  const still = () => [0, 0]
  function bendOf(act, now, seed, front, quick) {
    const t = now / 1000 + seed * 0.37,
      neck = (u) => step(0.24, 0.42, u),
      chest = (u) => step(0, 0.32, u),
      lift = (u) => step(0, 0.2, u)
    const breath = Math.sin((t * 2 * Math.PI) / 3.4) * 2.3
    if (act === 'walk') {
      const beat = t * Math.PI * 1.75,
        up = -Math.abs(Math.sin(beat)) * 9,
        sway = Math.sin(beat) * 5
      return (u) => [sway * (0.35 + 0.65 * u), up * lift(u) - neck(u) * Math.cos(beat * 2) * 1.6]
    }
    if (act === 'write') {
      // 한참 쓰다가 잠깐 멈춰 읽는다.
      const busy = t % 3.6 < 2.7,
        pen2 = busy ? Math.sin(t * 24) * 1.6 : 0,
        read = Math.sin((t * 2 * Math.PI) / 3.6) * 2.6
      return (u) => [
        pen2 * (1 - step(0.05, 0.3, u)) + read * neck(u) * 0.8,
        breath * 0.6 * chest(u) + neck(u) * read * 0.7,
      ]
    }
    if (act === 'doze') {
      const c = t % 4.4,
        fall =
          c < 3.1
            ? (c / 3.1) ** 2 * 30
            : 30 * Math.max(0, 1 - (c - 3.1) / 0.16) -
              (c < 3.5 ? 4 * Math.sin(((c - 3.1) / 0.4) * Math.PI) : 0)
      return (u) => [fall * 0.5 * neck(u) * u, breath * 0.6 * chest(u) + fall * neck(u)]
    }
    if (act === 'sleep') {
      const slow = Math.sin((t * 2 * Math.PI) / 4.8) * 4
      return (u) => [15 * neck(u) * u, slow * chest(u) + 30 * neck(u)]
    }
    if (act === 'cheer') {
      const c = (t % 1.9) / 0.38,
        hop = c < 3 ? -Math.abs(Math.sin(c * Math.PI)) * 30 : 0
      return (u) => [Math.sin(t * 6.6) * 4 * neck(u), hop * lift(u) + (hop ? 0 : 3 * chest(u))]
    }
    if (act === 'phone') {
      const giggle = t % 3.2 < 0.7 ? Math.sin(t * 34) * 2 : 0
      return (u) => [giggle * 0.6 * neck(u), breath * chest(u) + giggle * chest(u) + 4 * neck(u)]
    }
    if (act === 'down') {
      const sigh = Math.max(0, Math.sin((t * 2 * Math.PI) / 5.2)) * 7
      return (u) => [5 * neck(u) * u, 8 * chest(u) + sigh * chest(u) + 9 * neck(u)]
    }
    if (act === 'ride') {
      const road = Math.sin(t * 31) * 1.1,
        lean = Math.sin(t * 0.9) * 6
      return (u) => [lean * u, road + Math.sin(t * 5.3) * 1.5 * chest(u)]
    }
    if (act === 'talk' || quick) {
      const say = Math.abs(Math.sin(t * 7.4)) * (Math.sin(t * 2.3) > -0.4 ? 1 : 0.15)
      return (u) => [Math.sin(t * 2.1) * 3 * neck(u), breath * chest(u) - say * 4.4 * neck(u)]
    }
    if (act === 'rest') {
      const slow = Math.sin((t * 2 * Math.PI) / 4.6)
      return (u) => [slow * 4 * neck(u), slow * 3.2 * chest(u) + 3 * neck(u)]
    }
    // 가만히 있을 때. 듣는 사람은 이따금 고개를 끄덕인다.
    const c = (t + seed) % 6.4,
      nod = !front && c < 0.9 ? Math.sin((c / 0.9) * Math.PI * 2) * 4 + 3 : 0
    return (u) => [Math.sin((t * 2 * Math.PI) / 5.6) * 1.6 * neck(u), breath * chest(u) + nod * neck(u)]
  }
  function blink(now, seed) {
    const round = 2600 + noise(seed + Math.floor(now / 4100)) * 1300,
      c = (now + seed * 97) % round
    return c < 60 || (c > 130 && c < 190) ? 1 : c < 130 ? 2 : 0
  }
  function lightOn(p, spot) {
    // 새 그림은 칸마다 빛이 정해져 있다. 낮 그림을 밤으로 바꿀 때만 안은 등불, 밖은 밤빛이다.
    if (spot.fresh && !'ds'.includes(spot.light)) return tints[spot.light] || ''
    if (spot.fresh && p.sky === 'night') return outside.has(spot.no) ? tints.n : tints.l
    if (!spot.fresh && p.sky === 'night' && spot.no in lampRooms)
      return lampRooms[spot.no] ? tints.l : tints.h
    if (p.sky === 'night') return spot.light === 'd' || spot.light === 's' ? tints.n : tints[spot.light]
    if (p.sky === 'dusk' && spot.light === 'd') return tints.s
    if ((p.sky === 'rain' || p.sky === 'snow') && 'ds'.includes(spot.light))
      return p.sky === 'rain' ? '#ccd0e6' : '#dcdff0'
    return tints[spot.light] || ''
  }
  // 장소마다 등이 있는 쪽과 그 빛깔
  const beams = {
    0: '+#ffa650',
    1: '+#ffa24e',
    3: '-#ffc84a',
    6: '+#ff9a60',
    7: '+#ff8f62',
    10: '+#ffb14a',
    12: '+#ff9fd0',
    15: '+#ffb860',
    17: '+#ffb14a',
    21: '+#ffb060',
    22: '-#ff9a8a',
    26: '+#c574ff',
    28: '+#ff9a60',
    29: '-#8c9cff',
    30: '-#ffb14a',
    31: '-#ffc060',
    32: '-#9fd4ff',
    33: '+#86bfff',
  }
  function beamOn(p, spot, flip) {
    const day = spot.light === 'd' || !spot.light
    if (spot.fresh || !beams[spot.no] || (day && !['night', 'dusk'].includes(p.sky))) return ''
    if (['rain', 'snow'].includes(p.sky) && spot.light === 's') return ''
    const [side, col] = [beams[spot.no][0], beams[spot.no].slice(1)]
    return (flip ? (side === '+' ? '-' : '+') : side) + col
  }
  const mix2 = (a, b) => {
    if (!a || !b) return a || b
    const n = (h, i) => parseInt(h.slice(i, i + 2), 16)
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round((n(a, i) * n(b, i)) / 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  }
  // 흐르는 화면에서 부모가 일부러 멈추면 아이도 걸음을 멈춘다.
  const book = document.querySelector('#book')
  const halted = () => !!book && book.classList.contains('held')
  function drawActor(a, now, p, spot) {
    const age = p.still ? 1e5 : now - a.born
    if (age < 0) return null
    const pick = a.art.find(ready)
    if (!pick) return a.card && (!a.art.length || age > 700) ? drawCard(a, now, p, age) : null
    const [sheet, idx, look = {}] = pick
    const only =
      ['doze', 'sleep', 'write', 'phone', 'down', 'cheer'].includes(p.act) &&
      a.role !== 'child' &&
      p.cast.length > 1
    let act = only ? '' : p.act
    if (halted() && ['walk', 'ride', 'cheer'].includes(act)) act = ''
    const come = ease(age / 340),
      live = a.now
    for (const [key, to] of Object.entries(standAt(p, a)))
      live[key] = live[key] == null || p.still ? to : live[key] + (to - live[key]) * 0.28
    live.dim += ((a.dim ? 1 : 0) - live.dim) * (p.still ? 1 : 0.28)
    const f = faceOf(sheet, idx),
      k = live.size / CELL,
      base = live.floor + (CELL - f.bot + 4) * k
    let lids = look.lids || 0
    if (act === 'sleep') lids = 2
    else if (act === 'doze') lids = (now / 1000 + a.seed * 0.37) % 4.4 < 3.1 ? 2 : 1
    // 장면이 열리는 동안에는 깜박이지 않는다. 그사이 감은 얼굴을 구워 둔다.
    else if (!p.still && age > 500) lids = Math.max(lids, blink(now, a.seed))
    const tint = mix2(lightOn(p, spot), live.dim > 0.5 ? '#e6e0f0' : '')
    const img = bake(sheet, idx, { ...look, lids, tint, rim: beamOn(p, spot, a.flip) })
    const hop = !p.still && now - a.hop < 260 ? -Math.sin(((now - a.hop) / 260) * Math.PI) * 11 : 0
    const chat = !p.run && a.front && p.cast.length > 1 && age < 2100
    const pose = p.still ? still : bendOf(act, now, a.seed, a.front, chat)
    // 발치는 늘 화면 밑에 붙어 있어야 잘린 자리가 드러나지 않는다.
    const bend = hop ? (u) => [pose(u)[0], pose(u)[1] + hop * step(0, 0.2, u)] : pose
    const side = a.flip ? 1 : -1
    const x = live.x + (1 - come) * 70 * side
    drawStrips(pen, img, x, base, live.size, a.flip, bend, clamp(age / 180))
    const [, sink] = bend(0.95)
    return {
      x,
      k,
      f,
      dir: a.flip ? -1 : 1,
      crown: base - live.size + f.top * k + sink,
      face: x + (f.cx - CELL / 2) * k * (a.flip ? -1 : 1),
      age,
    }
  }
  // 위의 이름표에 가리지 않는 가장 큰 자리. 낮은 화면에서는 카드가 가운데로 조금 들어온다.
  function cardSpot(home, label, tab, step) {
    for (let px = 9; ; px--)
      for (let i = 0; i < 5; i++) {
        const w = 30 * px - 4,
          half = Math.max(w, label) / 2 + 24,
          mid = clamp(home + i * step, seen.x + half, seen.x + seen.w - half),
          roof = topAt(mid - w / 2 - 24, mid + w / 2 + 24) + 10,
          tall = 29 * px + tab
        if (roof + tall <= seen.y + seen.h || (px < 6 && i > 3))
          return { px, w, mid, y: Math.round(Math.max(roof, seen.y + (seen.h - tall) / 2)) }
      }
  }
  // 전화 건 사람의 얼굴 카드. 누구인지 모르거나 그림을 아직 못 받았으면 그림자로 보인다.
  function drawCard(a, now, p, age) {
    const trio = p.cast.length > 2,
      side = a.flip ? 1 : -1,
      // 작은 화면에서도 이름이 읽히게 글자는 화면에 보이는 크기로 맞춘다.
      type = Math.round(clamp(14 / seen.k, 30, 46)),
      tab = Math.round(type * 1.5)
    pen.save()
    pen.font = `700 ${type}px Gal, sans-serif`
    const name = pen.measureText(a.card.name).width + type * 1.1,
      spot = cardSpot(seen.x + (a.x / W) * seen.w, name, tab, trio ? 0 : -60 * side),
      { px, w, mid } = spot,
      face = 26 * px,
      rim = px * 2 - 2,
      label = Math.max(w * 0.7, name),
      come = p.still ? 1 : ease(age / 340),
      x = Math.round(mid - w / 2 + (1 - come) * 90 * side),
      y = spot.y + (p.still ? 0 : Math.round(Math.sin(now / 620 + a.seed) * 3))
    const slab = (g, col) => {
      dot(x - g, y + px - g, w + g * 2, w - px * 2 + g * 2, col)
      dot(x + px - g, y - g, w - px * 2 + g * 2, w + g * 2, col)
    }
    pen.globalAlpha = clamp(age / 160)
    pen.fillStyle = '#1d12304d'
    pen.fillRect(x + 6, y + 14, w + 8, w + 4)
    slab(px, INK)
    slab(0, a.front ? '#fffdf5' : '#e6dcea')
    const own = a.mug?.find(ready)
    if (own) {
      const [sx, sy, size] = headBox(own)
      dot(x + rim, y + rim, face, face, '#e9d3c0')
      pen.imageSmoothingEnabled = true
      const mug = bake(own[0], own[1], own[2] || {})
      pen.drawImage(mug, PADX + sx, sy, size, size, x + rim, y + rim, face, face)
    } else {
      dot(x + rim, y + rim, face, face, '#d5d0de')
      for (const [l, t, wide, high] of [
        [9, 4, 8, 13],
        [8, 5, 10, 11],
        [10, 16, 6, 4],
        [6, 19, 14, 7],
        [4, 21, 18, 5],
        [3, 23, 20, 3],
      ])
        dot(x + rim + l * px, y + rim + t * px, wide * px, high * px, '#8d86a0')
    }
    if (a.card.phone) {
      // 전화로 하는 말이라는 표시
      const s = Math.max(3, px - 4),
        at = side < 0 ? x - s * 8 : x + w - s * 8,
        ring = !p.still && now % 1500 < 420 ? Math.round(Math.sin(now / 26) * 3) : 0
      icons.phone.rows.forEach((row, j) => {
        for (let i = 0; i < 16; i++)
          if (row[i] !== '.') dot(at + i * s + ring, y - s * 2 + j * s, s, s, inks[row[i]])
      })
    }
    // 이름은 턱을 가리지 않게 얼굴 바로 밑에 붙이고, 길면 마주 선 사람의 반대쪽으로 늘인다.
    const over = trio ? 0 : Math.max(0, label - w) / 2,
      tx = Math.round(x + w / 2 - label / 2 + over * side),
      ty = y + rim + face
    dot(tx - px, ty, label + px * 2, tab, INK)
    dot(tx, ty - px, label, tab + px * 2, INK)
    dot(tx, ty, label, tab, '#57418f')
    dot(tx, ty, label, Math.max(3, px - 3), '#7a63b8')
    pen.fillStyle = '#ffe9a8'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(a.card.name, Math.round(tx + label / 2), ty + tab / 2 + 3)
    // 말하는 사람에게는 말풍선이 붙는다.
    if (a.front && !p.run && !trio) {
      const bx = side < 0 ? x + w + 34 : x - 34,
        by = Math.max(topAt(bx - 42, bx + 42) + 40, y + 30)
      drawBubble(bx, by, 84, 54, -side, 4)
      for (let i = 0; i < 3; i++)
        dot(bx - 27 + i * 22, by - 5 - (!p.still && Math.floor(now / 260) % 4 === i ? 6 : 0), 10, 10, INK)
    }
    pen.restore()
    return null
  }
  // 얼굴이 가운데 오는 네모. 시트 한 칸 안의 [왼쪽, 위, 한 변] 이다.
  function headBox([sheet, idx]) {
    const f = faceOf(sheet, idx),
      side = Math.min((f.chin - f.top) * 0.94, 262)
    return [f.cx - side / 2 - 2, f.chin + 15 - side, side]
  }

  // ── 작은 온몸 그림 ────────────────────────────────────
  // 재수생에게는 아직 교복 아닌 온몸 그림이 없다. mini-girl4, mini-boy4 가 들어오면 저절로 쓴다.
  function miniSheet(role, o) {
    const name =
      role === 'child'
        ? `mini-${o.girl ? 'girl' : 'boy'}${o.now + 1}`
        : role === 'me' || role === 'partner'
          ? 'mini-parents' + (o.homey && listed('mini-parents2') ? 2 : '')
          : ''
    return listed(name) ? name : ''
  }
  const homey = new Set(words('living room roomDay desk kitchen kitchenNight dinner fridge shutDoor'))
  // 부모 그림은 윗줄이 엄마, 아랫줄이 아빠다.
  const rowOf = (role, o) => (role === 'child' || (role === 'me') === o.mom ? 0 : 4)
  // 온몸 그림이 다 들어왔는지. 아직이면 불러 두고, 큰 사람과 작은 사람이 섞이지 않게 모두 상반신으로 선다.
  function miniReady(p) {
    const need = p.small ? p.cast.map((a) => miniSheet(a.role, p.o)) : []
    need.forEach((name) => fetchArt(name, true))
    return need.length > 0 && need.every((name) => inHand.has(name))
  }
  // 어디서 어디로 가는지. 같은 곳이 이어지면 있던 자리에서 이어 가고, 길 끝이면 돌아선다.
  function wayOf(t, kind, again, last, heads) {
    const { y, [kind]: spots } = groundOf(t),
      [a, b, yb = y] = spots,
      door = t.key === 'door',
      // 현관에서는 낮이면 문으로 나가고, 저녁이면 문에서 들어온다. 다른 곳은 번갈아 오간다.
      odd = door ? t.light !== 'day' : again % 2 > 0,
      here = last?.small && groundOf(last.tableau) === groundOf(t) && last.way.left != null,
      on = here && !(door && kind === 'go') && last.way
    if (kind !== 'go') {
      const stay = on && last.act !== t.act && kind !== 'desk' && last.small !== 'desk'
      if (stay) return { x: on.x, y: on.y, dir: on.dir, from: on.left }
      // 방 책상은 늘 벽을 본다. 화면 끝에 앉으면 가운데를 본다.
      const x = odd ? b : a
      return { x, y, dir: a === b || x < 0.22 ? 1 : odd || x > 0.72 ? -1 : 1 }
    }
    const ends = [Math.min(a, b), Math.max(a, b)],
      room = on && (on.dir > 0 ? ends[1] - on.x : on.x - ends[0]),
      dir = on ? (room > 0.14 ? on.dir : -on.dir) : odd ? Math.sign(a - b) : Math.sign(b - a),
      x1 = ends[dir > 0 ? 1 : 0],
      [y0, y1] = x1 === b ? [y, yb] : [yb, y]
    if (on) return { x0: on.x, y0: on.y, x1, y1, dir, from: on.left, beat: on.step % 2 || 0 }
    // 여럿이면 뒤에 오는 사람까지 보이게 조금 들어와서 시작한다.
    return { x0: (x1 === b ? a : b) + dir * (heads - 1) * 0.1, y0, x1, y1, dir, beat: 0 }
  }
  // 걷는 그림은 두 칸뿐이다. 다리를 모았다 벌려 그 사이를 채운다. 그림 한 칸(443) 안의 자리다.
  // 칸마다 가랑이, 뒷발, 앞발의 x 와 기운 윗몸을 세우는 값. HIP 아래가 다리이고 FOOT 이 발바닥이다.
  const legs = [
    [227, 172, 284, 0],
    [213, 148, 272, 13],
  ]
  const HIP = 332,
    FOOT = 423,
    CROWN = 112,
    STRIDE = 118
  const tread = sheetOf(Math.ceil(CELL) + PADX * 2, Math.ceil(CELL))
  // step 은 걸은 걸음 수. 정수에서 다리가 가장 벌어지고 그 가운데서 모인다. 0.43 이면 서 있는 몸이 된다.
  // short 는 그림의 보폭을 얼마나 쓰는지다.
  function strideOf(pose, step, rise, lift, short = 1) {
    const turn = step % 2,
      cell = turn >= 0.5 && turn < 1.5 ? 1 : 0,
      open = Math.abs(1 - 2 * (step % 1)),
      closing = step % 1 < 0.5
    const img = pose(cell),
      g = tread.getContext('2d'),
      [mid, back, front, fix] = legs[cell],
      up = Math.round(rise * (1 - open)),
      hip = HIP - up
    g.clearRect(0, 0, tread.width, tread.height)
    // 가까운 쪽 다리를 나중에 그린다.
    for (const fore of cell ? [1, 0] : [0, 1]) {
      const raised = closing === !fore ? lift * (1 - open) : 0,
        grow = 1 + (up - raised) / (FOOT - HIP),
        x = fore ? PADX + mid : 100,
        w = fore ? 270 - mid + 100 : PADX + mid - 100,
        pull = (mid - (fore ? front : back)) * (1 - open * short)
      for (let y = hip - 3; y < tread.height; y += 3) {
        const from = HIP + (y - hip) / grow
        if (from > CELL - 5) break
        g.drawImage(img, x, from, w, 3 / grow, x + fix + (pull * (from - HIP)) / (FOOT - HIP), y, w, 3)
      }
    }
    const waist = fix ? 215 : HIP
    g.drawImage(img, 0, 0, tread.width, waist, 0, -up, tread.width, waist)
    for (let y = waist; y < HIP; y += 3)
      g.drawImage(img, 60, y, 340, 3, 60 + (fix * (y - waist)) / (HIP - waist), y - up, 340, 3)
    return tread
  }
  // 온몸 그림은 늘 웃으며 걷는다. 시무룩한 장면에서는 입을 다물린다. 입 가운데의 자리다.
  const smiles = {
    'mini-girl1': [263, 201],
    'mini-girl2': [260, 215],
    'mini-girl3': [262, 202],
    'mini-boy1': [255, 214],
    'mini-boy2': [249, 223],
    'mini-boy3': [252, 222],
    'mini-parents0': [252, 210],
    'mini-parents4': [255, 205],
    'mini-girl4': [266, 208],
    'mini-boy4': [250, 221],
    'mini-parents20': [258, 217],
    'mini-parents24': [258, 211],
  }
  const glum = new Set(words('uneasy sulky quiet sleepy focus'))
  const hushed = new WeakMap()
  function hush(img, [x, y], tint) {
    if (hushed.has(img)) return hushed.get(img)
    const c = sheetOf(img.width, img.height),
      g = c.getContext('2d'),
      left = PADX + x
    g.drawImage(img, 0, 0)
    g.drawImage(img, left - 25, y - 11, 8, 22, left - 13, y - 11, 25, 22)
    g.strokeStyle = mix2('#7a3a30', tint)
    g.lineWidth = 2.6
    g.beginPath()
    g.moveTo(left - 5, y)
    g.quadraticCurveTo(left + 1, y - 3.4, left + 7, y - 1)
    g.stroke()
    hushed.set(img, c)
    return c
  }
  // 뛰는 칸에는 책가방이 없다. 걷는 칸의 가방 옆자락을 등 뒤에 끼워 준다.
  const bagged = new WeakMap()
  function shoulder(img, from, tint) {
    if (bagged.has(img)) return bagged.get(img)
    const c = sheetOf(img.width, img.height),
      g = c.getContext('2d')
    g.fillStyle = mix2(INK, tint)
    g.fillRect(PADX + 168, 301, 24, 5)
    g.drawImage(from, PADX + 136, 238, 30, 66, PADX + 161, 236, 30, 66)
    g.drawImage(img, 0, 0)
    bagged.set(img, c)
    return c
  }
  // 얼굴에 맞는 걸음. 1초에 걷는 걸음 수와 몸이 오르내리는 폭이다.
  const gaits = {
    cheer: [2.1, 11],
    giggle: [2, 10],
    proud: [1.85, 10],
    startled: [2.8, 10],
    uneasy: [1.5, 6],
    sulky: [1.7, 6],
    quiet: [1.35, 5],
    sleepy: [1.2, 5],
  }
  const miniTime = (p, now) => (p.still ? 0 : (now - p.born - p.held) / 1000)
  function miniSize(a, p, y, z) {
    const grown = a.role === 'child' ? [0.86, 0.94, 1, 1][p.o.now] : 1.03,
      high = groundOf(p.tableau).tall * H * z * grown * (1 + (y - 0.96) * 2.2)
    return (Math.min(high, seen.h * 0.8) * CELL) / (FOOT - CROWN)
  }
  // 온몸 그림일 때 배경의 어디를 얼마나 크게 볼지. 바닥이 보이게 아래에 맞추고, 걷는 사람을 따라 옆으로 간다.
  function viewOf(p, now) {
    // 바닥에 앉으면 작아지므로 조금 다가가서 본다.
    const wide = groundOf(p.tableau).wide * (p.small === 'low' ? 0.8 : 1),
      way = p.way,
      t = miniTime(p, now),
      go = p.small === 'go',
      // 휴대폰에서는 그림이 더 높다. 배경이 위까지 차도록 그만큼 다가가서 본다.
      z = Math.ceil(Math.max(seen.w / (W * wide), seen.h / H) * (go ? 1 : 1 + 0.035 * ease(t / 7)) * 560) / 560,
      width = seen.w / (W * z)
    const leftAt = (x, share) => clamp(x - width * (way.dir > 0 ? share : 1 - share), 0, 1 - width),
      // 같은 곳에서 이어지면 보던 자리에서 시작한다. 앉으면 새로 맞춘다.
      kept = way.from == null || p.small === 'low' ? null : clamp(way.from, 0, 1 - width)
    let left
    if (go) {
      const lead = p.cast.find((a) => a.role === 'child') || p.cast.at(-1),
        full = (STRIDE * miniSize(lead, p, (way.y0 + way.y1) / 2, z)) / CELL / (W * z)
      // 짧은 길은 보폭을 줄여 종종걸음으로 간다.
      way.short ??= clamp(Math.abs(way.x1 - way.x0) / full / 4.43, 0.6, 0.86)
      const reach = full * way.short,
        [brisk, rise] = gaits[p.tableau.face] || [1.75, 8],
        // 서 있는 몸으로 끝나도록 걸음 수를 맞춘다.
        far = (Math.abs(way.x1 - way.x0) / reach + way.beat - 0.43) / 2,
        all = Math.max(1, Math.round(far)) * 2 + 0.43 - way.beat,
        // 글이 길면 걸음을 늦춰 다 읽을 때쯤 닿는다.
        pace = clamp(all / ((way.span ??= p.tableau.span) - 0.8), Math.max(1.2, brisk * 0.72), brisk),
        over = all / pace + 0.25,
        rest = over - t
      const step = p.still ? Math.floor(all) : rest > 0.5 ? t * pace : all - pace * Math.max(0, rest) ** 2
      const done = step / all
      Object.assign(way, { step: step + way.beat, all, rise, done, over, moving: !p.still && rest > 0 })
      // 새로 시작하는 길은 멈출 자리에 맞춰 거꾸로 센다. 여럿이어도 끝에서 화면 밖으로 나가지 않는다.
      if (way.from == null) way.x0 = way.x1 - way.dir * all * reach
      way.x = way.x0 + way.dir * step * reach
      way.y = way.y0 + (way.y1 - way.y0) * done
      const from = kept ?? leftAt(way.x0, 0.2),
        to = leftAt(way.x1, 0.62)
      left = from + (to - from) * done * done * (3 - 2 * done)
    } else left = kept ?? leftAt(way.x, 0.42)
    way.left = left
    return { z, x: seen.x - left * W * z, y: seen.y + seen.h - H * z }
  }
  // 온몸 그림의 숨과 고갯짓. nape 는 칸마다 고개가 시작되는 높이다.
  const nape = [0.47, 0.47, 0.44, 0.41, 0.35, 0.5, 0.32, 0.31]
  function nodOf(act, t, cell) {
    const from = nape[cell],
      neck = (u) => step(from, from + 0.07, u),
      chest = (u) => step(0.18, 0.4, u),
      breath = Math.sin((t * 2 * Math.PI) / 3.4) * 1.5
    if (act === 'write') {
      const read = Math.sin(t * 1.9)
      return (u) => [read * 2.4 * neck(u), (1.6 + Math.sin(t * 3.1) * 1.4) * neck(u)]
    }
    if (act === 'doze') {
      const c = t % 3.3,
        back = c - 2.62,
        fall = c < 2.5 ? (c / 2.5) ** 2 * 13 : back < 0 ? -3.8 - back * 140 : -3.8 * (1 - back / 0.68)
      return (u) => [fall * 0.35 * neck(u), fall * neck(u)]
    }
    if (act === 'sleep') return (u) => [0, Math.sin((t * 2 * Math.PI) / 4.4) * 2.8 * neck(u)]
    if (act === 'down') return (u) => [0, Math.max(0, Math.sin((t * 2 * Math.PI) / 4.6)) * 5 * neck(u)]
    if (act === 'phone') {
      const laugh = t % 2.8 < 0.6 ? Math.sin(t * 32) * 1.6 : 0
      return (u) => [Math.sin(t * 1.3) * neck(u), (breath + laugh) * neck(u)]
    }
    if (act === 'talk') {
      const say = Math.abs(Math.sin(t * 7.4)) * (Math.sin(t * 2.3) > -0.4 ? 1 : 0.15)
      return (u) => [Math.sin(t * 2.1) * 2 * neck(u), breath * chest(u) - say * 3.2 * neck(u)]
    }
    return (u) => [Math.sin(t * 1.4) * 1.8 * neck(u), breath * chest(u)]
  }
  const halfOf = (hex) =>
    hex.replace(/[0-9a-f]{2}/g, (v) => ((parseInt(v, 16) + 255) >> 1).toString(16).padStart(2, '0'))
  function drawMini(a, now, p, spot, view) {
    const kid = a.role === 'child',
      sheet = miniSheet(a.role, p.o),
      row = rowOf(a.role, p.o),
      way = p.way,
      flip = way.dir < 0,
      size = miniSize(a, p, way.y, view.z),
      k = size / CELL,
      t = miniTime(p, now) + (kid ? 0 : 0.7)
    // 작은 그림은 어두운 배경에 묻히기 쉬워 장소의 빛을 반만 입힌다.
    const tint = halfOf(lightOn(p, spot)),
      rim = beamOn(p, spot, flip),
      shut = kid ? glum.has(p.tableau.face) : !!p.tableau.tone,
      mouth = smiles[kid ? sheet : sheet + row]
    const pose = (n) => {
      const img = bake(sheet, row + n, { tint, rim })
      return shut && mouth && n < 2 ? hush(img, mouth, tint) : img
    }
    // 여럿이 걸으면 아이가 앞서고 부모가 반걸음 뒤에서 따라간다.
    const ahead = (b) => b !== a && (b.role === 'child' || a.role === 'partner'),
      rank = kid ? 0 : p.cast.filter(ahead).length,
      x = view.x + way.x * W * view.z - way.dir * rank * size * 0.44,
      ground = view.y + (way.y - rank * 0.006) * H * view.z
    const [first, second] = posesOf(a.role, p.act)
    let cell = first,
      air = 0,
      wide = { desk: 0.29, low: 0.19 }[p.small] || 0.15,
      img = null,
      bend = null
    if (p.small === 'go' && (way.moving || p.still) && !halted()) {
      // 다리 길이가 달라도 함께 가도록 걸음 수를 맞춘다.
      const own = miniSize(p.cast.find((b) => b.role === 'child') || p.cast.at(-1), p, way.y, view.z) / size,
        all = Math.max(1, Math.round((way.all * own - 0.43) / 2)) * 2 + 0.43,
        beat = kid || own === 1 ? way.step : way.done * all
      img = strideOf(pose, beat, way.rise, 12, way.short)
      wide += 0.05 * Math.abs(1 - 2 * (beat % 1))
    } else if (p.act === 'cheer' || (!way.moving && hops(a.role, p.act, p.tableau.face))) {
      // 무릎을 굽혔다가 뛰어오르고, 내려앉아 한숨 돌린다.
      const c = p.still ? 0.45 : p.act === 'cheer' ? (t + 0.08) % 1.5 : (t - way.over) % 2.2,
        up = clamp((c - 0.16) / 0.6)
      if (up > 0 && up < 1) {
        air = 4 * up * (1 - up)
        img = shoulder(pose(5), pose(0), tint)
      } else {
        const squat = c < 0.16 ? c / 0.16 : Math.max(0, 1 - (c - 0.76) / 0.16)
        cell = 0
        img = strideOf(pose, 0.43, 6, 0)
        bend = (u) => [0, squat * 15 * u]
      }
    } else if (cell === 0) img = strideOf(pose, 0.43, 6, 0)
    // 졸다가 고개를 번쩍 드는 짧은 동안은 눈을 뜬 그림으로 바꾼다.
    else img = pose(p.act === 'doze' && !p.still && t % 3.3 > 2.56 ? second : cell)
    if (!bend && !p.still && !air && !(p.small === 'go' && way.moving && !halted())) {
      const nod = nodOf(p.act === 'walk' ? 'rest' : p.act, t, cell)
      bend = (u) => nod(u).map((v) => v * k)
    }
    pen.fillStyle = '#1d1230'
    for (const [grow, dark] of [
      [1.22, 0.16],
      [1, 0.24],
    ]) {
      pen.globalAlpha = dark * (1 - air * 0.35)
      pen.beginPath()
      pen.ellipse(x, ground, size * wide * grow * (1 - air * 0.3), size * 0.028 * grow, 0, 0, 7)
      pen.fill()
    }
    pen.globalAlpha = 1
    const base = ground + (CELL - FOOT) * k - air * size * 0.17
    const stand = () => {
      if (bend) return drawStrips(pen, img, x, base, size, flip, bend)
      pen.save()
      pen.translate(x, base - size)
      if (flip) pen.scale(-1, 1)
      pen.imageSmoothingEnabled = true
      pen.drawImage(img, -size / 2 - PADX * k, 0, img.width * k, img.height * k)
      pen.restore()
    }
    if (groundOf(p.tableau).wet) {
      pen.save()
      pen.beginPath()
      pen.rect(0, ground, W, H)
      pen.clip()
      pen.globalAlpha = 0.3
      pen.translate(0, ground * 2)
      pen.scale(1, -1)
      stand()
      pen.restore()
    }
    stand()
    const m = sizeUp(sheet, row + cell) || { top: CROWN, mid: 240 }
    return {
      x,
      k,
      f: null,
      dir: way.dir,
      crown: base - size + m.top * k,
      face: x + (m.mid - CELL / 2) * k * way.dir,
      age: now - p.born,
      small: true,
    }
  }

  // ── 머리 위 기호 ──────────────────────────────────────
  const marks = {
    '!': ['#e0483e', '.XX.', '.XX.', '.XX.', '.XX.', '.XX.', '....', '.XX.', '.XX.'],
    '?': ['#4a63c0', '.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '......', '..XX..', '..XX..'],
    '♪': ['#57418f', '...XXX.', '...X.XX', '...X..X', '...X...', '...X...', '.XXX...', 'XXXX...', '.XX....'],
    '♥': ['#e0483e', '.XX.XX.', 'XoXXXXX', 'XoXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    욱: [
      '#d8332e',
      '..X..X..',
      '..X..X..',
      'XXX..XXX',
      '........',
      '........',
      'XXX..XXX',
      '..X..X..',
      '..X..X..',
    ],
    돈: [
      '#b8741a',
      '..XXXXX..',
      '.XyyyyyX.',
      'XyyyyyyyX',
      'XyXyXyXyX',
      'XyXyXyXyX',
      'XyyXyXyyX',
      'XyyyyyyyX',
      '.XyyyyyX.',
      '..XXXXX..',
    ],
    z: ['#fffdf5', 'XXXXX', '...X.', '..X..', '.X...', 'XXXXX'],
    땀: ['#6db7ee', '..X..', '..X..', '.XXX.', 'XXXXX', 'XoXXX', '.XXX.'],
    반짝: ['#ffe27a', '...X...', '...X...', '..XoX..', 'XXoooXX', '..XoX..', '...X...', '...X...'],
  }
  function drawMark(name, x, y, px, { rim = false, alpha = 1 } = {}) {
    const [col, ...rows] = marks[name]
    const w = rows[0].length * px,
      h = rows.length * px,
      x0 = Math.round(x - w / 2),
      y0 = Math.round(y - h / 2)
    pen.save()
    pen.globalAlpha *= alpha
    const put = (dx, dy, only) =>
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue
          pen.fillStyle = only || (row[i] === 'o' ? '#ffffff' : row[i] === 'y' ? '#ffd35c' : col)
          pen.fillRect(x0 + i * px + dx, y0 + j * px + dy, px, px)
        }
      })
    if (rim)
      for (const [dx, dy] of [
        [-px, 0],
        [px, 0],
        [0, -px],
        [0, px],
      ])
        put(dx, dy, INK)
    put(0, 0)
    pen.restore()
  }
  // 도트 말풍선. 꼬리는 말하는 얼굴 쪽으로 난다.
  function drawBubble(x, y, w, h, dir, px = 5) {
    const x0 = Math.round(x - w / 2),
      y0 = Math.round(y - h / 2)
    const body = (g, col) => {
      pen.fillStyle = col
      pen.fillRect(x0 + px * 2 - g, y0 - g, w - px * 4 + g * 2, h + g * 2)
      pen.fillRect(x0 - g, y0 + px * 2 - g, w + g * 2, h - px * 4 + g * 2)
      pen.fillRect(x0 + px - g, y0 + px - g, w - px * 2 + g * 2, h - px * 2 + g * 2)
      for (let i = 0; i < 3; i++)
        pen.fillRect(
          Math.round(x - dir * (w * 0.2 + i * px) - px) - g,
          y0 + h + i * px - g,
          px * (3 - i) + g * 2,
          px + g * 2,
        )
    }
    body(px, INK)
    body(0, '#fffdf5')
    pen.fillStyle = '#e4dcef'
    pen.fillRect(x0 + px * 2, y0 + h - px, w - px * 4, px)
  }
  function drawEmote(name, at, now, p) {
    if (!name || !at) return
    const t = now / 1000,
      age = p.still ? 9e3 : at.age - 220
    if (age < 0) return
    const pop = age < 180 ? 0.4 + (age / 180) * 0.75 : age < 260 ? 1.15 - ((age - 180) / 80) * 0.15 : 1,
      bob = p.still ? 0 : Math.round(Math.sin(t * 3.1) * 3),
      far = (at.small ? 80 : 177) * at.k
    const hx = at.face,
      top = at.crown
    if (name === 'zzz') {
      for (let i = 0; i < 3; i++) {
        const up = p.still ? i / 3 + 0.15 : (t / 3 + i / 3) % 1,
          x = hx + at.dir * (far * 0.7 + up * 74)
        drawMark('z', x, Math.max(topAt(x - 20, x + 40) + 100, top + 66) - up * 78, 4 + Math.round(up * 5), {
          rim: true,
          alpha: up > 0.8 ? (1 - up) * 5 : clamp(up * 6),
        })
      }
      return
    }
    if (name === '땀') {
      const slide = p.still ? 0.3 : (t / 1.5) % 1,
        x = hx - at.dir * far * 0.72
      drawMark('땀', x, top + (at.small ? 34 : 118) * at.k + slide * 56, 6, {
        rim: true,
        alpha: slide > 0.75 ? (1 - slide) * 4 : 1,
      })
      if (!at.small)
        drawMark('땀', x - at.dir * 40, top + 44 + slide * 26, 4, {
          rim: true,
          alpha: slide > 0.7 ? 0 : 0.95,
        })
      return
    }
    if (name === '반짝') {
      for (const [i, [dx, dy]] of [
        [1.15, 0.12],
        [-0.95, 0.3],
        [0.5, -0.14],
        [-0.35, -0.08],
      ].entries()) {
        const wink = p.still ? 1 : (Math.sin(t * 3.4 + i * 1.9) + 1) / 2,
          x = hx + at.dir * dx * far
        if (wink < 0.3) continue
        drawMark(
          '반짝',
          x,
          Math.max(topAt(x - 24, x + 24) + 34, top + dy * 260 * at.k),
          wink > 0.75 ? 6 : 4,
          { rim: true },
        )
      }
      return
    }
    const w = name === '...' ? 104 : 84,
      h = 74,
      side = clamp(hx + at.dir * (far + 38), seen.x + w / 2 + 16, seen.x + seen.w - w / 2 - 16),
      over = Math.max(top + 12, seen.y + Math.min(92, seen.h * 0.24), topAt(side - w / 2, side + w / 2) + h / 2 + 16),
      // 낮은 화면에서 이마까지 내려온 말풍선은 눈을 가린다. 그만큼 줄여서 얼굴 앞쪽 빈 곳으로 민다.
      low = clamp((over - top - 12) / 60),
      x = clamp(side + at.dir * low * 34, seen.x + w / 2 + 16, seen.x + seen.w - w / 2 - 16),
      y = over + bob - low * h * 0.32
    pen.save()
    pen.translate(x, y + h / 2)
    pen.scale(pop * (1 - low * 0.32), pop * (1 - low * 0.32))
    pen.translate(-x, -y - h / 2)
    drawBubble(x, y, w, h, at.dir)
    if (name === '...') {
      const shown = p.still ? 3 : Math.floor(t * 3) % 4
      for (let i = 0; i < 3; i++)
        dot(x - 33 + i * 27, y - 6 + (i === shown ? -5 : 0), 12, 12, i <= shown ? INK : '#c9bfd6')
    } else if (marks[name]) drawMark(name, x + (name === '♥' ? Math.sin(t * 6) : 0), y, name === '욱' ? 6 : 6)
    pen.restore()
  }

  // ── 큰일과 알림 ───────────────────────────────────────
  const signs = {
    bell: ['띵동', '#ffd35c'],
    phone: ['따르릉', '#ff9d7a'],
    chat: ['카톡', '#ffe27a'],
    letter: ['팔랑', '#fff4d5'],
    knock: ['똑똑', '#ffc98a'],
    calendar: ['오늘!', '#9fd4f5'],
    pay: ['띠링', '#ffd35c'],
    academy: ['띠링', '#a5e3c0'],
    alert: ['!!', '#ff7a66'],
  }
  function drawSign(p, now) {
    const age = now - p.alarm
    if (!p.alarm || p.still || age > 950) return
    const [word, col] = p.sign,
      pop = age < 120 ? 0.5 + (age / 120) * 0.7 : age < 200 ? 1.2 - ((age - 120) / 80) * 0.2 : 1
    pen.save()
    pen.globalAlpha = age > 720 ? (950 - age) / 230 : 1
    const x = seen.x + seen.w / 2,
      y = seen.y + Math.min(168, seen.h * 0.34)
    pen.translate(x + (age < 520 ? Math.sin(age / 17) * 6 : 0), y - Math.max(0, age - 620) * 0.09)
    pen.rotate(-0.09 + (age < 520 ? Math.sin(age / 23) * 0.025 : 0))
    pen.scale(pop, pop)
    pen.font = '700 72px Gal, sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.lineJoin = 'round'
    pen.lineWidth = 20
    pen.strokeStyle = INK
    pen.strokeText(word, 0, 6)
    pen.fillStyle = '#b0453e'
    pen.fillText(word, 0, 6)
    pen.lineWidth = 12
    pen.strokeText(word, 0, 0)
    pen.fillStyle = col
    pen.fillText(word, 0, 0)
    pen.restore()
  }

  // ── 바꿔 치기 ─────────────────────────────────────────
  // 장면이 바뀔 때 옛 화면을 도트 무늬로 흩어 보낸다.
  const bayer = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20,
    62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37,
    63, 31, 55, 23, 61, 29, 53, 21,
  ]
  const veils = []
  function veil(level) {
    if (veils[level]) return veils[level]
    const c = sheetOf(48, 48),
      g = c.getContext('2d')
    for (let i = 0; i < 64; i++)
      if (bayer[i] >= level * 4) g.fillRect((i % 8) * 6, Math.floor(i / 8) * 6, 6, 6)
    return (veils[level] = c)
  }
  const oldFrame = sheetOf(W, H),
    worn = sheetOf(W, H)
  function keepOld(now, span) {
    const g = oldFrame.getContext('2d')
    g.clearRect(0, 0, W, H)
    g.drawImage(board, 0, 0)
    cut = { now, span }
  }
  function drawCut(now) {
    if (!cut) return
    const level = Math.floor(clamp((now - cut.now) / cut.span) * 16)
    if (level >= 16) {
      cut = null
      return
    }
    const g = worn.getContext('2d')
    g.globalCompositeOperation = 'copy'
    g.drawImage(oldFrame, 0, 0)
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = g.createPattern(veil(level), 'repeat')
    g.fillRect(0, 0, W, H)
    pen.drawImage(worn, 0, 0)
  }

  // ── 한 장 그리기 ──────────────────────────────────────
  let due = 0,
    raf = 0,
    onScreen = true
  // 크게 본 배경은 한 번 늘려 두고 옮겨 그린다. 장마다 다시 늘리면 느린 기계에서 걸음이 끊긴다.
  const loupe = { of: null, z: 0, sheet: null }
  function closer(pic, z) {
    if (z === 1) return pic
    if (loupe.of !== pic || loupe.z !== z) {
      loupe.sheet ||= sheetOf(W * 1.5, H * 1.5)
      const g = loupe.sheet.getContext('2d')
      g.drawImage(pic, 0, 0, W * z, H * z)
      Object.assign(loupe, { of: pic, z })
    }
    return loupe.sheet
  }
  function draw(now) {
    const p = play
    if (!p) return
    const age = p.still ? 1e5 : now - p.born
    pen.save()
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.globalAlpha = 1
    pen.globalCompositeOperation = 'source-over'
    const spot = settle(p.spot),
      pic = backdrop(spot, p.term, p.sky === 'day' ? '' : p.sky)
    const reveal = p.big && !p.still ? now - p.big : 1e5
    if (halted()) p.held += now - (p.drawn ?? now)
    p.drawn = now
    const view = miniReady(p) ? viewOf(p, now) : null
    const walking = p.run && !p.still && !view && (p.act === 'walk' || p.act === 'ride')
    const down = drop(spot)
    // 얼굴 없는 장면은 그림 하나로 말한다. 그 위에 사람을 세우지 않는다.
    const alone = !p.cast.length || wordless(spot)
    let zoom = 1,
      slide = 0.5
    if (reveal < 1e5) zoom = 1.03 + 0.05 * ease(reveal / 2600)
    // 사람이 없는 장면은 그림이 멈춰 보이지 않게 아주 천천히 다가간다.
    else if (alone && !p.still) zoom = 1.01 + 0.06 * ease(age / 11000)
    else if (walking) {
      zoom = 1.12
      slide = 0.5 + 0.5 * Math.sin((age / 1000) * (p.act === 'ride' ? 0.5 : 0.28) - Math.PI / 2)
    } else if (p.run && !p.still) {
      // 가만히 있는 장면도 아주 조금씩 다가간다. 되풀이될 때는 더 가까이에서 다른 쪽을 본다.
      zoom = (p.again % 2 ? 1.13 : 1.02) + 0.03 * ease(age / 8000)
      slide = p.again % 2 ? 0.1 : 0.7
    }
    if (pic && view) pen.drawImage(closer(pic, view.z), Math.round(view.x), Math.round(view.y))
    else if (pic) {
      zoom = Math.round(zoom * 560) / 560
      const near = closer(pic, zoom)
      for (const y of down ? [0, down] : [0])
        pen.drawImage(near, Math.round(-W * (zoom - 1) * slide), Math.round(y - H * (zoom - 1) * 0.6))
    } else {
      pen.fillStyle = slope(pen, '#3d3764', '#7d6590', '#c9908c')
      pen.fillRect(0, 0, W, H)
    }
    pen.save()
    pen.translate(view?.x || 0, view?.y ?? down)
    if (view) pen.scale(view.z, view.z)
    drawWeather(p.weather, p.still ? 4000 : now, spot)
    if (pic && !p.still) drawSteam(now, spot)
    pen.restore()
    // 집에 남은 물건과 같이 사는 동물(shelf.js). 배경과 똑같이 밀고 키운다.
    const shelfOn = pic && typeof homeShelf !== 'undefined' && typeof s !== 'undefined' && s,
      shelf = (near) => {
        const [z, x, y] = view ? [view.z, view.x, view.y] : [zoom, -W * (zoom - 1) * slide, down - H * (zoom - 1) * 0.6],
          unit = W / 557,
          back = (n, off) => (n - off) / z / unit,
          people = alone ? [] : p.cast.map((a) => (view ? [view.x + p.way.x * W * view.z, 0.2 * miniSize(a, p, p.way.y, view.z)] : [standAt(p, a).x, 0.35 * standAt(p, a).size]))
        pen.save()
        pen.setTransform(z, 0, 0, z, x, y)
        homeShelf.stage(pen, {
          s,
          spot,
          night: p.sky === 'night' || p.sky === 'dusk',
          now,
          still: p.still,
          unit,
          turn: tableau?.facts?.turn,
          text: tableau?.text,
          near,
          // 화면에 보이는 자리와 사람이 가리는 자리. 동물은 그 사이에 놓는다.
          sight: { top: back(seen.y, y), from: back(seen.x, x), to: back(seen.x + seen.w, x), floor: back(seen.y + seen.h, y) },
          busy: people.map(([mid, half]) => [back(mid - half, x), back(mid + half, x)]),
          close: !view && people.length > 1,
        })
        pen.restore()
      }
    if (shelfOn) shelf(false)
    if (spot.key === 'chat' && !spot.fresh && p.cast.length < 2) drawPhone(now, p)
    let lead = null
    for (const a of alone ? [] : p.cast) {
      const at = view ? drawMini(a, now, p, spot, view) : drawActor(a, now, p, spot)
      if (at && (a.role === 'child' || !lead)) lead = at
    }
    if (shelfOn) shelf(true)
    if (outside.has(spot.no) && !spot.fresh && p.weather !== 'spark') drawFront(p.weather, now, p)
    drawEmote(p.emote || (p.act === 'talk' ? '...' : ''), lead, now, p)
    if (reveal < 1500) {
      // 큰일은 장소부터 보여 준다. 띠가 걷히며 사람이 들어온다.
      const bar =
        Math.min(46, seen.h * 0.1) * (reveal < 1050 ? ease(reveal / 260) : 1 - ease((reveal - 1050) / 320))
      dot(0, seen.y, W, Math.ceil(bar), '#120d1f')
      dot(0, seen.y + seen.h - bar, W, Math.ceil(bar) + 1, '#120d1f')
    }
    drawSign(p, now)
    drawCut(now)
    pen.restore()
    frameId++
  }
  // 사람 앞을 스치는 큰 조각 몇 개. 무대에 깊이가 생긴다.
  function drawFront(kind, now, p) {
    if (!kind || p.still) return
    const t = now / 1000
    for (let i = 0; i < 5; i++) {
      const y =
          ((((noise(i + 71) * H + t * (kind === 'rain' ? 1300 : 92 + i * 9)) % (H + 60)) + H + 60) %
            (H + 60)) -
          40,
        x =
          ((((noise(i + 77) * W - t * (kind === 'rain' ? 210 : 44) + Math.sin(t + i) * 30) % (W + 60)) +
            W +
            60) %
            (W + 60)) -
          30
      if (kind === 'rain') dot(x, y, 3, 26, '#e2ecff70')
      else if (kind === 'snow') dot(x, y, 10, 10, '#ffffffd9')
      else if (kind === 'petal') {
        dot(x, y, 14, 7, '#ffb4cc')
        dot(x + 3, y + 2, 6, 3, '#ffe9f0')
      } else if (kind === 'leaf') {
        dot(x, y + 3, 16, 7, '#d8642c')
        dot(x + 5, y, 7, 13, '#e8923a')
      }
    }
  }
  // 다음 차례를 기다리지 않고 지금 장면을 바로 한 장 그린다.
  const paint = () => draw(clock())
  // 새 그림이 도착하면 흩어지듯 바꿔 끼운다.
  function arrived(name) {
    if (name === 'icons') dressIcons()
    develop()
    if (!play) return
    // 집에 놓인 물건과 동물은 shelf.js 가 그린다. 멈춘 화면이면 한 번 더 그려야 나온다.
    if (play.still && /^(things\d|pets)$/.test(name)) return draw(clock())
    const uses =
      play.spot.art?.[0] === name ||
      (!play.spot.fresh && bgName(play.spot.no) === name) ||
      play.cast.some((a) => [...a.art, ...(a.mug || [])].some((v) => sheetsOf(v).includes(name))) ||
      name.startsWith('mini-')
    if (!uses) return
    play.weather = weatherOf(play.spot, play.o, play.tableau.light)
    if (play.still || document.hidden) return draw(clock())
    if (clock() - play.born > 300 && !cut) keepOld(clock(), 160)
    due = 0
    wake()
  }
  const awake = () => !document.hidden && !quietMotion && (onScreen || roads.size > 0)
  function tick() {
    raf = 0
    if (!awake()) return
    const now = clock()
    if (play && onScreen && now >= due) {
      draw(now)
      const busy = cut || play.alarm + 950 > now || play.born + 700 > now || play.big + 1700 > now
      due = now + (busy || play.way?.moving ? 26 : play.run ? 50 : 78)
    }
    for (const r of roads.values()) walkRoad(r, now)
    raf = requestAnimationFrame(tick)
  }
  function wake() {
    if (!raf && awake()) raf = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', wake)
  if (typeof ResizeObserver === 'function') {
    const watch = new ResizeObserver(() => {
      if (!lookAgain() || !play) return
      // 무대 크기가 바뀐 것이지 사람이 걸어온 것이 아니다. 미끄러지지 않고 바로 제자리에 선다.
      for (const b of play.cast) b.now = { dim: b.now.dim }
      if (play.still) draw(clock())
      due = 0
      wake()
    })
    for (const el of [board, ...slips]) watch.observe(el)
  }
  if (typeof IntersectionObserver === 'function')
    new IntersectionObserver((list) => {
      onScreen = list[list.length - 1].isIntersecting
      wake()
    }).observe(board)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    quietMotion = e.matches
    if (play) {
      play.still = quietMotion || !!play.tableau.still
      draw(clock())
    }
    wake()
  })

  // ── 도트 아이콘 ───────────────────────────────────────
  // 16x16 글자 도트. 앞의 서른두 개는 icons 그림의 칸 순서와 같다.
  const inks = {
    k: '#2a1b33',
    w: '#fffdf5',
    c: '#ffe9c2',
    y: '#ffd35c',
    o: '#f5903d',
    r: '#e0483e',
    R: '#a12c3a',
    p: '#ff9db0',
    P: '#d95f86',
    b: '#5b9bea',
    B: '#2f5fb3',
    n: '#2c3768',
    s: '#b5e0f7',
    g: '#5cb56a',
    G: '#2c7a55',
    m: '#a5e3c0',
    t: '#c98a4e',
    T: '#84512f',
    f: '#fdc69a',
    F: '#e29a6e',
    v: '#8f74d8',
    V: '#57418f',
    l: '#cdbcf2',
    a: '#d3d0de',
    A: '#9792ab',
    D: '#5f5a78',
  }
  const drawings = [
    [
      '의욕 피로 스트레스 성실 신뢰 체력',
      `
................ ................ ................ ................ ................ ................
.......kk....... ..........bbbbb. .....kkkk....... ..kkkkkkkkkkk... ................ ................
......krrk...... .............b.. ....kAAAAkkk.... .kBwwwwwwwwwwk.. ......kk.kk..... ................
......krrrk..... ....kkkkkk..b... ..kkAAaaAAAAk... kaBwwwwwwwwwwk.. .....kffkffk.... .kkkkkkkkkkkkk..
.....krrrrk..... ..kkTTTTTTkb.... .kAAAaaAAAAAAkk. .kBwwaaaaaawwk.. ....kfffkfffkk.. kwwwwwwwwwwwwwk.
.kk..krrorrk.kk. .kTTTTTTTTTbbbbb kAAAAAAAAAAAAAAk kaBwwwwwwwwwkgk. kkkkfffffkfffFkk kwkkkkkkkkkkkwk.
krrkkrroorrkkrrk .kTTTTTTTTTk.... kDAAAAAAAAAAAADk .kBwwaaaaawkggk. mmmkffffffkfFkoo kwkmmkmmkDDDkwkk
krrrrroooorrrrrk kTTTffTTffTTTk.. kDDDDAAAADDDDDDk kaBwwwwwwwkgggk. mmmkffffffffkkoo kwkggkggkDDDkwak
krrrroooyoorrrrk kTffffffffffTk.. .kkDDDDDDDDDDkk. .kBwkgkwwkgggk.. mmmkfffffffffkoo kwkggkggkDDDkwak
krrooooyyoooorrk kfffffffffffFk.. ...kkkkkkykkk... kaBwkggkkgggkk.. mmmkkffkffkfFkoo kwkggkggkDDDkwak
krrooyyyyyyoorrk kfkkffffkkfFFk.. ..b...kyykk..b.. .kBwkgggggggkk.. mmmkfkffkffkFkoo kwkGGkGGkDDDkwkk
krrooyywwyyoorrk kffkkkfffkkkFk.. .bb..kyyyyk.bb.. kaBwwkgggggkwk.. GGGkffkffkffkkRR kwkkkkkkkkkkkwk.
.krroywwwwyorrk. .kpffffffffpk... .b....kkyyk.b... .kBwwwkgggkwwk.. kkkkkffkffkkkkkk kaaaaaaaaaaaaak.
.krrroywwyorrrk. .kffffkkffFFk... ...b...kyk....b. kaBwwwwkgkwwwk.. .....kkkkkk..... .kkkkkkkkkkkkk..
..kkrroooorrkk.. ..kkfffffFkk.... ..bb...kk....bb. .kBBBBBBkBBBBk.. ................ ................
....kkkkkkkk.... ....kkkkkk...... ..b....k.....b.. ..kkkkkkkkkkk... ................ ................
`,
    ],
    [
      '예민 부부 국어 수학 영어 사회',
      `
.....A...A...... ......kk.kk..... ................ ................ ................ ................
....A...A...A... .....krrkrrk.... ..kkkk....kkkk.. .k..........kkk. ..kkkkkkkkkkkk.. .........kkkk...
.....A...A.A.... .....krrrrrk.... .kwwwwkkkkwwwwk. .kk........kkbkk .kbbbbbbbbbbbbk. ........krrrrk..
................ ......krrrk..... kwwwwwwkkwwwwwwk .kyk.......kbbbk kbbbbbbwwbbbbbbk .kkkk..krrwwrrk.
......kkkk...... .......krk...... kwwwwwwakwwwwwwk .kyyk......kkbkk kbbbbbwwwwbbbbbk kmmmmkkkrwwwwrkk
.....krrrrk..... ........k....... kwrrrrwakwaaaawk .kyoyk......kkk. kbbbbbwbbwbbbbbk kmmmmgcckrwwrkmk
....kkkkkkkk.... .kkkkkkk.kkkkkk. kwwwwrwakwwwwwwk .kyyyyk......... kbbbbwwbbwwbbbbk kmmbmgccckrrkmmk
.kkkorrrrrrRk.kk kooooookkbbbbbbk kwwwwrwakwaaaawk .kyoyyyk........ kbbbbwwwwwwbbbbk kmbbmgcccckkmmmk
kork.orrrrrrRkrk kwooook.kwbbbbkb kwwwwrwakwwwwwwk .kyyykyyk..kkkk. kbbbwwwwwwwwbbbk kbbmmgcyccgmmbmk
.krrkrrrrrrrRkrk kwoooookkwbbbbkb kwwwwwwakwaaaawk .kyokkkyyk.krrk. kbbbwwbbbbwwbbbk kbmmmgycccgmbbmk
..krrwrrrrrrRkrk okooook.kbbbbbkb kwwwwwwakwwwwwwk .kyykykkyyk.kk.. kBBwwwBBBBwwwBBk kmmmmgcyycgmbmmk
...krwrrrrrrRkk. okoooookkbbbbbkk kwcccwwakwwcccwk .kyokkkkkyyk.... .kBBBBBBBBBBBBk. kmmmmgccccgmmmmk
...krrrrrrrrRk.. .kooook.kbbbbk.. kckkkkcakckkkkck .kyyyyyyyyyyk... ..kkkkBBkkkkkk.. kggmmkkkcckkmmgk
...kRRRRRRRRRk.. .kRRRRk.kBBBBk.. okkooookkooookko .kyoyoyoyoyoyk.. .....kBBk....... .kkkk...kk..kkk.
....kkkkkkkkk... ..kkkk...kkkk... .ooooookkoooooo. .kkkkkkkkkkkkkk. .....kBk........ ................
................ ................ ......kkkk...... ................ .....kk......... ................
`,
    ],
    [
      '과학 표현 현금 시간 bell phone',
      `
................ ................ ................ .....kkkkkk..... .......kk....... ................
.....kkkkkk..... ............kk.. ................ .....kTTTTk..... ......kyyk...... .b..........b...
.....kwwwak..... ....kkkkk..kTTk. kkkkkkkkkkkkkk.. ....kkkkkkkk.... .....kkkkkk..... b..kkkkkkkk..b..
......kwak...... ..kkcccccckkTTk. kmmmmmmmmmmmmk.. ...kyyyyyyyyk... ...kkyyyyyokk... b.krrrrrrrrk.b..
......kwak...... .kccrrcccckTtk.. kmggggggggggmk.. ..kywwwwwwwwyk.. ...kywyyyyyok... .krrrrrrrrrrk...
......kwak...... kcccrrccckTtkk.. kmggmmkkggggmk.. .kywwwwkwwwwwyk. ..kywyyyyyyyok.. krrrkkkkkkrrrk..
.....kwwaak..... kcccccccckttkck. kmgmmfffkgkkkk.. .kywwwwkwwwwwykk ..kywyyyyyyyok.. krrkk.kk.kkrrk..
....kwwwwaak.... kcbbccckkakkcck. kmgmmfffkkyyyyk. .kywwwwkwwwwwyok b.kywyyyyyyyok.b krrk.krrk.krrk..
...kwggggggak... kcbbcckaakyyccck kmggmkkkkyyooyyk .kywwwwkkkkwwykk b.kyyyyyyyyyok.b kkkkkrrrrkkkkk..
..kwggwggggGak.. kcccccckkcyyccck kmggggggkyoyyoyk .kywwwwwwwwwwyk. b.kyyyyyyyyyok.b ...krrwwrrk.....
.kwgggggggwgGak. kcccckkccccccck. kmmmmmmmkyoyyoyk .kywwwwwwwwwwyk. .kyyyyyyyyyyyok. ..krrwkkwrrk....
.kwgwgggggggGak. kcggcckkcvvcck.. kkkkkkkkkyoyyoyk ..kywwwwwwwwyk.. kyyyyyyyyyyyyyok .krrwkkkkwrrk...
.kwgggggggggGak. .kggccccvvkkk... ........kyyooyyk ...kyyyyyyyyk... koooooooooooooRk .krrrwkkwrrRk...
.kwwGGGGGGGGaak. ..kkcccckkk..... .........kyyyyk. ....kkkkkkkk.... .kkkkkkkkkkkkkk. .kRRRRwwRRRRk...
..kkkkkkkkkkkk.. ....kkkk........ ..........kkkk.. .....kTTTTk..... .....krrrrk..... .kkkkkkkkkkkk...
................ ................ ................ .....kkkkkk..... ......kkkk...... ................
`,
    ],
    [
      'chat letter knock calendar pay academy',
      `
................ ................ ................ ................ ................ ................
..kkkkkkkkkk.... ..kkkkkkkkk..... .....kkkkkkkkkk. ...kk......kk... ...kkkkkkkkkk... ..kkkkkkkkk.....
.kyyyyyyyyyyk... ..kwwwwwwwkk.... .....kttttttttk. ..kakk....kakk.. ...kggggggggk... ..kBBBBBBBk.....
kywyyyyyyyyyyk.. ..kwwwwwwwkak... .o...ktTTTTTTtk. kkkakkkkkkkakkkk ...kgmmkkmmgk... .kkkkkkkkkkkkkk.
kyyyyyyyyyyyyk.. ..kwrrrwwwkaak.. ..o..ktTttttTtk. krrkkrrrrrrkkrrk ...kgmkmmkmgk... .kbbbbbbbbbkrrk.
kyykkykkykkyyk.. ..kwwwwwwwkkkk.. .....ktTttttTtk. krrrrrrrrrrrrrrk .kkkkkkkkkkkkkk. .kbyybyybybkwrk.
kyykkykkykkyykk. ..kwaaaaaaaawk.. oo...ktTTTTTTtk. kRRRRRRRRRRRRRRk .kttttttttttttk. .kbyybyybybkrrk.
kyyyyyyyyykkkwwk ..kwwwwwwwwwwk.. .....kttttttttk. kwwwwwwwwwwwwwwk .kTttttttttttTk. .kbbbbbbbbbkrwk.
kyyyyyyyykwwwwwk ..kwaaaaaaaawk.. ..o..kykttttttk. kwaawaawaawaawwk .ktTttttttttTtk. .kbyybyybybkrrk.
.kyyyyyykwwwwwwk ..kwwwwwwwwwwk.. .o...kkkttttttk. kwwwwwwwrrrwwwwk .kttTtttttTtttk. .kbyybyybybkwrk.
..kkyykkkwaawaak ..kwaaaawwrrwk.. .....ktTTTTTTtk. kwaawaarwwarawwk .ktttTTTTTttttk. .kbbbbbbbbbkrrk.
...kyk..kwwwwwwk ..kwwwwwwrwwrk.. .....ktTttttTtk. kwwwwwwrwwwrwwwk .kttttttttttttk. .kbyybkkkybkkkk.
...kk...kwwwwwwk ..kwwwwwwrwwrk.. .....ktTttttTtk. kwaawaarwwarwwwk .kttcccccccctTk. .kbyybkTkybk....
.........kkkwwk. ..kwwwwwwwrrwk.. .....ktTTTTTTtk. kwwwwwwwrrrwwwwk .kttttttttttTTk. .kbbbbkTkbbk....
............kwk. ..kkkkkkkkkkkk.. .....kttttttttk. kkkkkkkkkkkkkkkk .kkkkkkkkkkkkkk. kkkkkkkkkkkkkkk.
.............kk. ................ ....kkkkkkkkkkkk ................ ................ ................
`,
    ],
    [
      'play fast pause compass hand album',
      `
................ ................ ................ .......kk....... ......kkk....... ................
....kkkkkkkk.... ................ ..kkkkk..kkkkk.. ......kyyk...... ...kkkfffkkk.... .kkkkkkkkkkkkkk.
..kkggggggggkk.. .kk.....kk...... .kwbbbBkkwbbbBk. ....kkkkkkkk.... ..kffkffFkffk... kTttttttttttttTk
.kgmmggggggggGk. .kokk...kokk.... .kwbbbBkkwbbbBk. ...kttttttttk... ..kffkffFkffkkk. kTtwwwwwwwwwwtTk
.kgmgkkggggggGk. .kyookk.kyookk.. .kwbbbBkkwbbbBk. ..ktwwwwwwwwtk.. ..kffkffFkffkffk kTtwssssssssstTk
kgmggkwkkggggGGk .kyyoookkyyoookk .kwbbbBkkwbbbBk. .ktwwwwwwwkkwtk. ..kffkffFkffkffk kTtwsssyyssswtTk
kgmggkwwwkkggGGk .kyyyooookyyyook .kwbbbBkkwbbbBk. .ktwwwwwwkrkwtk. ..kffkffFkffkffk kTtwssyyyysswtTk
kggggkwwwwwkgGGk .kyyyyoooooyyyoo .kwbbbBkkwbbbBk. kttwwwwwkrrkwttk ..kffffffffffffk kTtwggsyysggwtTk
kggggkwwwwwkgGGk .kyyyooookyyyook .kwbbbBkkwbbbBk. kTtwwwwkrrkwwtTk kkkfffffffffffFk kTtwgggssggGwtTk
kggggkwwwkkggGGk .kyyoookkyyoookk .kwbbbBkkwbbbBk. kTtwwkkakkwwwtTk kffkffffffffffFk kTtwGggggGGGwtTk
kggggkwkkgggGGGk .kyookk.kyookk.. .kwbbbBkkwbbbBk. .ktwwkaakwwwwtk. kfffffffffffffFk kTtwwwwwwwwwwtTk
.kgggkkggggGGGk. .kokk...kokk.... .kwbbbBkkwbbbBk. .ktwkaakwwwwwtk. .kffffffffffffFk kTtttttkkttttTTk
.kGggggggGGGGGk. .kk.....kk...... .kbBBBBkkbBBBBk. ..ktkkkwwwwwtk.. ..kffffffffffFk. kTtttkkrrkktttTk
..kkGGGGGGGGkk.. ................ ..kkkkk..kkkkk.. ...kttttttttk... ...kffffffffFk.. kTtttkrrrrktttTk
....kkkkkkkk.... ................ ................ ....kkTTTTkk.... ....kFFFFFFFk... .kkkkkkrrkkkkkk.
................ ................ ................ ......kkkk...... .....kkkkkkk.... .......kk.......
`,
    ],
    [
      'bookmark gear 집중 자율 친구 정보',
      `
................ ......kkkk...... .............kk. ................ ................ ................
...kkkkkkkkkk... ......kaak...... ....kkkkkk..kyk. ....kkk....kkkk. ................ .kkkkkkkkkk.....
...krrrrrrrRk... ..kk.kkaakk.kk.. ..kkrrrrrrkkyyok ..kkgmgkkkkmmgk. ..kkkkk......... .kwwwwwwwwk.....
...krpprrrrRk... .kaakaaaaaakaak. .krrwwwwwrkykkk. .kgmmggkkmmgggk. .kTTTTTk.kkkkk.. .kwbbbbbbwk.....
...krprrrrrRk... .kaaaaaaaaaaAAk. .krwwwwwwkykwrk. .kgmggggkmggGk.. kTTTTTTTkTTTTTk. .kwwwwwwwwk.....
...krrryyrrRk... ..kaaakkkkaaAk.. krwwrrrrkykrwwrk .kGggggkkkGGk... kTTffTTkTTTTTTTk .kwaaakkkkkk....
...krryyyyrRk... .kkaak....kaAkk. krwwrrwkykwrwwrk ..kGGGkGk.kk.... kTffffTkTffTTTTk .kwwwkssssssk...
...kryyyyyyRk... kaaak......kAAAk krwrrwkykwrrwrrk ...kkkkGk....... kfkfkffkfffffTTk .kwakswwssssbk..
...krryyyyrRk... kaaak......kAAAk krwrrwwkwwrrwrrk ......kGk....... kfkfkffkfkffkfTk .kwwkswsssssbk..
...krryrryrRk... .kkaak....kaAkk. krwrrwwwwrrwwrrk ......kGk....... kfffffFkfkffkfFk .kwaksssssssbk..
...krrrrrrrRk... ..kaaakkkkaAAk.. krwwrrrrrrwwrrk. ...kkkkkkkkkk... .kfwwfkkfffffFk. .kwwkssssssbbk..
...krrrkkrrRk... .kaaaaaaaAAAAAk. .krwwrrrrwwrrRk. ...kooooooook... kkkFFkkkkfwwfkk. .kwwkbsssbbbkk..
...krrk..krRk... .kaakAAAAAAkAAk. .krrwwwwwwrrRk.. ...kkooooooRkk.. kmmmmmmkokFFkook .kkkkkbbbbbkkTk.
...krk....kRk... ..kk.kkAAkk.kk.. ..kkrrrrrRRkk... ....koooooRk.... kmmmmmmkoooooook ......kkkkkkTTTk
...kk......kk... ......kAAk...... ....kkkkkkk..... ....kooooRRk.... kGmmmmGkRooooRRk ............kTTk
................ ......kkkk...... ................ ....kkkkkkkk.... kkkkkkkkkkkkkkkk .............kk.
`,
    ],
    [
      '배우자 행운 heart rest family hobby',
      `
................ ................ ................ ................ ................ ................
................ ...kkkk..kkkk... ................ ......kkkk...... .......kk....... .....kkkkkk.....
................ ..kmmggkkmmggk.. ..kkkkk..kkkkk.. ....kkyyyk...... ......krrk.kkk.. ...kkwwwwwwkk...
.kkkkkkkkkkkkk.. .kmggggggggggGk. .krrrrrkkrrrrrk. ...kyyyykk.bbbb. .....krrrrkkTk.. ..kwwkwwwwkwak..
kwwwwwwwwwwwwwk. .kmgggggggggGGk. krpwrrrrrrrrrrRk ..kyyyyk......b. ....krrrrrrkTk.. .kwwwkkwwkkwwak.
kwkkkkkkkkkkkwk. .kggggggggggGGk. krwprrrrrrrrrrRk ..kyyyk......b.. ...krrrrrrrrkk.. .kkwwwwkkwwwwkk.
kwkvvkkvkkvvkwkk ..kkgggGGgggkk.. krprrrrrrrrrrrRk .kyywyk.....b... ..krrrrrrrrrrk.. kkkwwwkkkkwwwkkk
kwkvkppkppkvkwak ...kggGGGGggk... krrrrrrrrrrrrrRk .kyywyk....bbbb. .krrrrrrrrrrrrk. kwkwwkkkkkkwwkak
kwkvkpppppkvkwak ..kkgggGGgggkk.. krrrrrrrrrrrrRRk .kyywyk......... kkkcccccccccckkk kwwwwkkkkkkwwwak
kwkvvkpppkvvkwak .kmggggggggggGk. .krrrrrrrrrrRRk. .kyywyyk........ ..kccrrccrrcck.. kwwwwwkkkkwwwaak
kwkVVVkpkVVVkwkk .kmgggggggggGGk. ..krrrrrrrrRRk.. .kyyywyyk...kk.. ..kcrrrrrrrrck.. kwkkwwwwwwwwkkak
kwkkkkkkkkkkkwk. .kggggggkgggGGk. ...krrrrrrRRk... ..kyyywyykkkok.. ..kccrrrrrrcck.. .kkkkwwwwwwkkkk.
kaaaaaaaaaaaaak. ..kGGGkGkGGGGk.. ....krrrrRRk.... ..kyyyyyyyyook.. ..kcccrrrrccck.. .kkkwwwkkwwwkak.
.kkkkkkkkkkkkk.. ...kkk.kGkkkk... .....krrRRk..... ...kkyyyyyokk... ..kccccrrcccck.. ..kwwwkkkkwwak..
................ .......kGGk..... ......kRRk...... .....kkkkkk..... ..kkkkkkkkkkkk.. ...kkwwkkaakk...
................ ........kkk..... .......kk....... ................ ................ .....kkkkkk.....
`,
    ],
    [
      'tutor live study online self ride',
      `
................ ................ ................ ................ ................ ................
....kkkkkk...... kkkkkkkkkkkkkkkk ...kkkk..kkkk... .kkkkkkkkkkkkkk. ......kkkkk..... ................
...kTTTTTTk..... kttttttttttttttk ..kTTTTkkTTTTk.. .knnnnnnnnnnnnk. ....kkbbbBkkk... ....kkkkkkkk....
..kTTTTTTTTk.... ktGGGGGGGGGGGGtk .kTTTTTkkTTTTTk. .knssssssssssnk. ...kbbbbBBkAAk.. ...kssskssssk...
..kTTTTTTTTk.... ktGwwwGGGGGGGGtk .kTfffTkkTfffTk. .knsswksssssbnk. ..kbbbbBBk.kAAk. ..ksssskssssbk..
..kTffTTfffk.... ktGGGGGGkkkGGGtk .kfkfkfkkfkfkfk. .knsswwksssbbnk. ..kkkBBBk...kAk. .kssssskssssbbk.
..kkkkffkkkkk... ktGwwGGkTTTkGGtk .kfffffkkfffffk. .knsswwwkssbbnk. ..kwwkkk....kAk. kkkkkkkkkkkkkkkk
..kwwkkkwwkkk... ktGGGGGkfffkGGtk ..kfrfk..kfrfk.. .knsswwwkssbbnk. .kwyyyk....kAk.. krrrrrrrrrrrrrrk
..kwkkfkwkkfk... ktGwwwwfkfkkGGtk .kkkkkkkkkkkkkk. .knsswwksssbbnk. .yyyyyk...kAk... kyrrrkkrrrrrrrok
..kkkkffkkkk.ky. ktGGGGGkbbbkGGtk kwwwwwwkkwwwwwwk .knsswkssbbbbnk. yyyyyy...kAk.... krrrrrrrrrrrrrRk
...kffffffk.kyok ktttttkbbbbbkttk kwaaaawkkwaaaawk .knssssbbbbbbnk. yyyyyyy.kAk..... kRRkkkkRRkkkkRRk
...kkfrrfk.kyok. kkkkkkkkkkkkkkkk kwwwwwwkkwwwwwwk .knnnnnnnnnnnnk. .kkkkkkkkAkkkkk. kkkkaakkkkaakkkk
..kvvkffkvkyok.. .kTTk.kTTk.kTTk. kwaaaawkkwaaaawk .kkkkkkkkkkkkkk. kwwwwwkwwwwwkDDk ...kaak..kaak...
.kvvvvkkvvkTk... kTTTTkTTTTkTTTTk kccccwwkkwwcccck kaaaaaaaaaaaaaak kwaaawkwaaawkDDk ...kkkk..kkkk...
.kvVvvvvvvVkk... kTTTTkTTTTkTTTTk okkkkkkcckkkkkko kAAAAkaaaakAAAAk kwwwwwkwwwwwkkkk ................
.kkkkkkkkkkkk... kkkkkkkkkkkkkkkk .ooooookkoooooo. kkkkkkkkkkkkkkkk .kkkkkkkkkkkk... ................
`,
    ],
    [
      'bus alert talk up down save',
      `
................ .......kk....... .....kkkkkkkkk.. ................ ................ ................
.kkkkkkkkkkkkkk. ......krrk...... ....kwwwwwwwwwk. .......kk....... ....kkkkkkkk.... ................
kggggggggggggggk ......krrk...... ...kwwwwwwwwwwwk ......krrk...... ....kbbbbbBk.... ......yyy.......
kgkkkkkkkkkkkkgk .....krrrrk..... ...kwwkwwkwwkwwk .....krrrrk..... ....ksbbbbBk.... .....kyoyk......
kgksskssksskskgk .....krwwrk..... ...kwwkwwkwwkwwk ....krprrrrk.... ....ksbbbbBk.... ...kkkkkkkkk....
kgksskssksskskgk ....krrwwrrk.... ...kwwwwwwwwwwwk ...krprrrrrRk... ....ksbbbbBk.... .kkppppppppPkkk.
kgksskssksskskgk ....krrwwrrk.... ....kwwwwwwwwwk. ..krprrrrrrrRk.. ....kbbbbbBk.... .kpPkkkkkppppPPk
kgkkkkkkkkkkskgk ...krrrwwrrrk... ..kkkkwwkkkkkk.. .krrrrrrrrrrrRk. kkkkkbbbbbBkkkkk .kpppppppppppppk
kggggggggggkskgk ...krrrwwrrrk... .kTTTkwk........ kkkkkrrrrrRkkkkk .kbbbbbbbbbbbBk. kkppkppppppppppk
kwwwwwwwwwwkskwk ..krrrrwwrrrrk.. kTTTTTk......... ....krrrrrRk.... ..kbbbbbbbbbBk.. kpppppppppppppPk
kyggggggggGkskok ..krrrrrrrrrrk.. kTffffTk........ ....krrrrrRk.... ...kbbbbbbbBk... kpkpppppppppppPk
kGGkkkkGGkkkkGGk .krrrrrwwrrrrrk. kfkffkfk........ ....krrrrrRk.... ....kbbbbbBk.... kkppppppppppPPk.
kkkkaakkkkaakkkk .krrrrrwwrrrrRk. kffffffk........ ....krrrrrRk.... .....kbbbBk..... ..kkpppppppPPk..
...kaak..kaak... kRRRRRRRRRRRRRRk .kfrrfk......... ....kRRRRRRk.... ......kbBk...... ...kPPkkkkPPk...
...kkkk..kkkk... kkkkkkkkkkkkkkkk kmmkkmmk........ ....kkkkkkkk.... .......kk....... ...kPPk..kPPk...
................ ................ kkkkkkkk........ ................ ................ ...kkkk..kkkk...
`,
    ],
    [
      'smile ask lock dice sound mute',
      `
................ ................ ................ ................ ................ ................
....kkkkkkkk.... ....kkkkkkkk.... .....kkkkkk..... ................ .......kk...k... .......kk.......
..kkyyyyyyyykk.. ..kkvvvvvvvvkk.. ....kaaaaaak.... ...kkkkkkkkkk... ......kak....k.. ......kak.......
.kyyyyyyyyyyyyk. .kvvvvvvvvvvvvk. ...kaakkkkaak... ..kwwwwwwwwwwk.. .....kaak.k...k. .....kaak.......
.kywyyyyyyyyyyk. .kvvvwwwwwwvvvk. ...kaak..kaAk... .kwwwwwwwwwwwwk. .kkkkaaak..k..k. .kkkkaaak.......
kyykkkyyyykkkyyk kvvvwwvvvwwvvVVk ...kaak..kaAk... .kwwrrwwwwkkwwk. kaaakaaak..k...k kaaakaaakrr..rr.
kykyyykyykyyykyk kvvvvvvvvwwvvVVk ..kkkkkkkkkkkk.. .kwwrrwwwwkkwak. kaaakaaak...k..k kaaakaaak.rrrr..
kyyyyyyyyyyyyyyk kvvvvvvwwwvvvVVk ..kyyyyyyyyyok.. .kwwwwwwwwwwwak. kaaakaaak...k..k kaaakaaak..rr...
kypyyyyyyyyyypyk kvvvvvwwvvvvvVVk ..kywyykkyyyok.. .kwwwwwkkwwwwak. kaaakaaak...k..k kaaakaaak.rrrr..
kyyykkkkkkkkyyok kvvvvvwwvvvvvVVk ..kyyykkkkyyok.. .kwwwwwkkwwwwak. kAAAkAAAk..k...k kAAAkAAAkrr..rr.
kyyykrrrrrrkyyok .kvvvvvvvvvvVVk. ..kyyykkkkyyok.. .kwwkkwwwwkkwak. .kkkkAAAk..k..k. .kkkkAAAk.......
.kyyykrrrrkyyok. .kvvvvwwvvvVVVk. ..kyyyykkyyyok.. .kwwkkwwwwkkaak. .....kAAk.k...k. .....kAAk.......
.kyyyykkkkyyook. ..kkvvwwvvVVkk.. ..kyyyykkyyyok.. .kwwwwwwwaaaaak. ......kAk....k.. ......kAk.......
..kkyyyyyooookk. ....kkkVVkkk.... ..kooooooooook.. ..kaaaaaaaaaak.. .......kk...k... .......kk.......
....kkkkkkkk.... ......kVk....... ..kkkkkkkkkkkk.. ...kkkkkkkkkk... ................ ................
................ ......kk........ ................ ................ ................ ................
`,
    ],
    [
      'camera cap spring summer fall winter',
      `
................ ................ ................ .......yy....... .......kk....... .......bb.......
................ .......kk....... ......kkkk...... ..y....yy....y.. ......krrk...... ....b..bb..b....
.....kkkkkk..... .....kknnkk..... .....kpppPk..... ...y........y... ..kk..krrk..kk.. ....bb.bb.bb....
.kkkkkaaaakkkkk. ...kknnnnnnkk... ....kppppppk.... .....kkkkkk..... ..krkkrrrrkkrk.. .b...bbbbbb...b.
kaaaaaaaaaaaaaak .kknnnnnnnnnnkk. .kkkkpppppPkkkk. ....kyyyyyyk.... ..krrkrrrrkrrk.. .bbb..bbbb..bbb.
kakkaakkkkaaarrk knnnnnnyynnnnnnk kpppPkpppPkppppk ...kywyyyyyok... kkkrrrrrrrrrrkkk ...bb..bb..bb...
kaaaakssssknaaak .kknnnnnynnnnkk. kpppppkppkpppppk ..kywyyyyyyyok.. krrrrrrryrrrrrRk bb.bbb.bb.bbb.bb
kDDDksswsssknDDk ...kknnnnynkkyk. kppppppyyppppppk yykyyyyyyyyyokyy .krrryrryrryrRk. bbbbbbbbbbbbbbbb
kDDDkswsssbkkDDk ...knkknnkkyk.y. .kPppppyyppppPk. yykyyyyyyyyyokyy ..krrryryryrRk.. bbbbbbbbbbbbbbbb
kDDDkssssbbkkDDk ...kBBBkkBBBk.y. ..kkkpkppkpkkk.. ..kyyyyyyyyyok.. .krrrrryyyrrrRk. bb.bbb.bb.bbb.bb
kDDDkssssbbkkDDk ...kBBBBBBBBk.y. ...kppkppkppk... ...kyyyyyyook... krrrrrryyrrrrRRk ...bb..bb..bb...
kDDDDkssbbknDDDk ...kBBBBBBBBkkyk ..kppppkkppppk.. ....kooooook.... kkkkrrryrrrRkkkk .bbb..bbbb..bbb.
kAAAAnkkkknAAAAk ....kkBBBBkk.kok ..kppppkkppppk.. .....kkkkkk..... ...kkkkykkkkk... .b...bbbbbb...b.
kkkkkkkkkkkkkkkk ......kkkk...kok ..kPppPkkPppPk.. ...y........y... ......kyk....... ....bb.bb.bb....
................ ..............k. ...kkkk..kkkk... ..y....yy....y.. ......kok....... ....b..bb..b....
................ ................ ................ .......yy....... .......k........ .......bb.......
`,
    ],
  ]
  const icons = {}
  for (const [names, text] of drawings) {
    const rows = text
      .trim()
      .split('\n')
      .map((r) => r.split(' '))
    names
      .split(' ')
      .forEach((name, i) => (icons[name] = { no: Object.keys(icons).length, rows: rows.map((r) => r[i]) }))
  }
  // 다른 이름으로 불러도 같은 그림이 나온다.
  const iconAlias = {
    pin: 'bookmark',
    열정: '의욕',
    꾸준: '성실',
    꾸준함: '성실',
    피곤: '피로',
    피곤함: '피로',
    짜증: '예민',
    집중력: '집중',
    스스로: '자율',
    운: '행운',
    돈: '현금',
    통장: '현금',
    debt: 'pay',
    짝: '배우자',
    짝신뢰: 'heart',
    다른신뢰: 'heart',
    짝체력: '배우자',
    사이: '부부',
    예체능: '표현',
    나서기: 'hand',
    기다리기: '시간',
    밀기: 'fast',
    쉬게: 'rest',
    아끼기: 'save',
    함께: '신뢰',
    규칙: '성실',
    웃기: 'smile',
    묻기: 'ask',
    맡기기: '자율',
    school: 'cap',
    exam: 'letter',
    money: '현금',
    friend: '친구',
    friends: '친구',
    house: 'family',
    home: 'family',
    sleep: 'rest',
    partner: '배우자',
    me: '체력',
    'ride-me': 'ride',
    'ride-partner': 'ride',
    'ride-bus': 'bus',
    morning: 'summer',
    weekend: 'family',
    vacation: 'summer',
    note: 'letter',
    month: 'calendar',
    settings: 'gear',
    dice: 'dice',
  }
  const shapes = {}
  // 같은 색끼리 모아 한 길로 그린다. 가로로 이어진 도트는 한 획이다.
  function shapeOf(name) {
    if (shapes[name]) return shapes[name]
    const lines = {}
    icons[name].rows.forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        const c = row[x]
        if (c === '.') continue
        let n = 1
        while (row[x + n] === c) n++
        lines[c] = (lines[c] || '') + `M${x} ${y}h${n}v1h-${n}z`
        x += n - 1
      }
    })
    return (shapes[name] = Object.entries(lines)
      .map(([c, d]) => `<path fill="${inks[c]}" d="${d}"/>`)
      .join(''))
  }
  const iconKey = (name) => {
    const key = typeof name === 'number' ? skills5[name] : name
    return icons[key] ? key : icons[iconAlias[key]] ? iconAlias[key] : 'ask'
  }
  const skills5 = ['국어', '수학', '영어', '사회', '과학', '표현']
  function icon(name, size = 24, label = '') {
    const key = iconKey(name),
      no = icons[key].no
    const said = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'
    const box = `width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges"`
    return `<svg class="icon" data-ico="${no}" ${box} ${said}>${shapeOf(key)}</svg>`
  }
  // 아이콘 그림이 오면 이미 화면에 있는 것까지 한꺼번에 갈아입힌다.
  function dressIcons() {
    const css = document.createElement('style')
    css.textContent =
      '.icon[data-ico]{background-repeat:no-repeat}' +
      Array.from({ length: 32 }, (_, i) => {
        const at = `.icon[data-ico="${i}"]`
        return `${at}{${crop('icons', 8, 4, i)}}${at}>*{display:none}`
      }).join('')
    document.head.append(css)
  }

  // ── 그림을 CSS 로 자르기 ──────────────────────────────
  // 큰 주소를 되풀이해 적지 않도록 그림마다 변수 하나에 담아 문서 전체가 나눠 쓴다.
  function sharedUrl(name) {
    const key = '--art-' + name,
      root = document.documentElement.style
    if (!root.getPropertyValue(key))
      root.setProperty(key, `url("${new URL(srcOf(name), document.baseURI).href}")`)
    return `var(${key})`
  }
  // cols x rows 로 나뉜 그림에서 한 칸, 또는 그 칸 안의 [x, y, 너비, 높이](0~1)만 보이게 한다.
  function cropBox(cols, rows, cell, [x, y, w, h] = [0, 0, 1, 1]) {
    const left = ((cell % cols) + x) / cols,
      top = (Math.floor(cell / cols) + y) / rows,
      wide = w / cols,
      tall = h / rows
    const n = (v) => +v.toFixed(3)
    return [
      `${n(100 / wide)}% ${n(100 / tall)}%`,
      `${n((left / (1 - wide || 1)) * 100)}% ${n((top / (1 - tall || 1)) * 100)}%`,
    ]
  }
  function crop(name, cols, rows, cell, part) {
    const [size, at] = cropBox(cols, rows, cell, part)
    return `background-image:${sharedUrl(name)};background-size:${size};background-position:${at}`
  }
  const inner = 2 / 557
  const placePart = (shot) => {
    const [x, y, k] = shot || [0, 0, 1],
      side = 1 - inner * 2
    return [inner + x * side, inner + y * side, k * side, k * side]
  }
  const stack = (layers, more = '') => {
    const pick = (i) => layers.map((l) => l[i]).join(',')
    return `background-image:${pick(0)};background-size:${pick(1)};background-position:${pick(2)}${more}`
  }
  // 칸의 비율이 어떻든 그림이 찌그러지지 않게, 16:9 조각을 가운데 맞춰 칸을 덮는다.
  const frameOf = (css, label) => {
    const said = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"',
      box = 'container-type:size;overflow:hidden;background:#6d5b8c'
    return `<span class="photo" ${said} style="${box}"><i style="${css}"></i></span>`
  }
  {
    const css = document.createElement('style')
    // iOS 15 는 칸을 재는 단위(cqw)를 몰라, 앞의 값이 없으면 사진이 통째로 안 보인다. 칸이 가로로 납작하면 조금 늘어난다.
    css.textContent =
      '.photo>i{display:block;width:100%;height:100%;background-repeat:no-repeat;image-rendering:auto}' +
      '@supports (aspect-ratio:1) and (not (width:1cqw)){' +
      '.photo>i{position:relative;left:50%;width:auto;min-width:100%;aspect-ratio:16/9;transform:translateX(-50%)}}' +
      '@supports (width:1cqw){.photo>i{width:max(100cqw,177.8cqh);height:max(100cqh,56.25cqw);' +
      'margin:calc(50cqh - max(50cqh,28.13cqw)) 0 0 calc(50cqw - max(50cqw,88.9cqh))}}'
    document.head.append(css)
  }
  // 무대에서 고쳐 그리는 곳(불 켠 밤의 방, 철 따라 칠한 나무, 코드로 그린 곳)은 그 모습을 작게 떠서 사진으로 쓴다.
  // 화면이 멈칫하지 않게 쉬는 틈에 한 장씩 뜨고, 주소는 CSS 변수에 담아 문서 전체가 나눠 쓴다.
  const prints = new Map(),
    darkroom = [],
    whenIdle = (f) => window.requestIdleCallback?.(f, { timeout: 500 }) || setTimeout(f, 30)
  let developing = false
  function printVar(spot, term) {
    const { art, tall, no, draw, noon, mood, patch, wash, shot } = spot,
      key = [art, tall, no, draw, noon, mood, patch, wash, shot, term].join('|')
    if (!prints.has(key)) {
      prints.set(key, '--print' + prints.size)
      darkroom.push([prints.get(key), spot, term])
      develop()
    }
    return prints.get(key)
  }
  async function develop() {
    if (developing) return
    developing = true
    for (;;) {
      // 바탕 그림이 아직 안 온 것은 도착할 때 다시 뜬다.
      const i = darkroom.findIndex(([, { art, draw, no }]) =>
        art && listed(art[0]) ? inHand.has(art[0]) : sketches[draw] || inHand.has(bgName(no)),
      )
      if (i < 0) break
      const [[name, spot, term]] = darkroom.splice(i, 1)
      try {
        const real = settle(spot)
        if (!real.painted) await cutOut([[real.sheet, real.cell]])
        const big = await slowly(paintBack(real, term, real.wash || ''), whenIdle),
          c = sheetOf(CW, CH),
          g = c.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.drawImage(big, 0, 0, CW, CH)
        big.width = 0
        const file = await new Promise((done) => c.toBlob(done, 'image/jpeg', 0.9)),
          url = await new Promise((done) => {
            const r = new FileReader()
            r.onload = () => done(r.result)
            r.readAsDataURL(file)
          })
        const root = document.documentElement.style
        root.setProperty(name, `url(${url})`)
        root.setProperty(name + 's', '100% 100%')
        root.setProperty(name + 'p', '0 0')
        root.setProperty(name + 'b', 'normal')
      } catch {
        // 파일을 바로 연 화면에서는 그림을 떠낼 수 없다. 색만 누른 지금 그림으로 둔다.
      }
    }
    developing = false
  }
  const shades = {
    dawn: 'linear-gradient(#8f97d6,#eab0a0)',
    lamp: 'linear-gradient(#c99a8a,#8d6f96)',
    night: 'linear-gradient(#8487cf,#a58ec6)',
  }
  // 장소 그림을 배경으로 까는 CSS. 새 그림이 오는 동안에는 옛 그림이 밑에서 보인다.
  // 옛 그림은 이미 받아 둔 것만 깐다. 잠깐 보자고 받으면 정작 새 그림이 늦어진다.
  function photoCss(place, s) {
    const o = typeof s === 'number' ? facts(null, s) : facts(s),
      spot = findPlace(place, o),
      // 언제 찍은 사진인지 모르면 두 달뿐인 벚꽃 대신 초록을 보여 준다.
      term = s != null ? termOf(o.month) : homeTerm[spot.no] === 'spring' ? 'summer' : ''
    const layers = [[sharedUrl(bgName(spot.no)), ...cropBox(3, 3, spot.no % 9, placePart(spot.shot))]]
    const fresh = spot.art && listed(spot.art[0])
    if (fresh) {
      const [sheet, cell] = spot.art
      later([sheet])
      layers.unshift([sharedUrl(sheet), ...cropBox(3, 3, cell, placePart(wholeOf(sheet)))])
      if (inHand.has(sheet) || !inHand.has(bgName(spot.no))) layers.length = 1
    }
    const no = fresh ? `${spot.art[0]}:${spot.art[1] + 1}` : spot.no,
      turns =
        // 낮으로 바꾸거나 이불을 바꾼 아이 방
        (spot.art?.[0] === 'rooms' && (spot.noon || spot.mood === 'girl')) ||
        // 동네 사진은 부동산 유리창에 붙은 것이라 찍은 철 그대로 둔다.
        (spot.art?.[0] !== 'regions' && homeTerm[no] !== term && (leaves[no] || []).some((r) => r.to[term])),
      asIs = fresh ? !spot.tall : !spot.draw && !spot.noon && !spot.wash && !spot.patch
    if (asIs && !turns) return stack(layers)
    if (spot.wash && !fresh) layers.unshift([shades[spot.wash], '100% 100%', '0 0'])
    const v = printVar(spot, turns ? term : ''),
      mix = fresh ? 'normal' : 'multiply',
      pick = (i) => layers.map((l) => l[i]).join(',')
    return (
      `background-image:var(${v},${pick(0)});background-size:var(${v}s,${pick(1)});` +
      `background-position:var(${v}p,${pick(2)});background-blend-mode:var(${v}b,${mix})`
    )
  }
  // 장소 사진 한 장. s 나 달 번호를 주면 그달의 거실이 나온다. CSS 만 필요하면 photo.css 를 부른다.
  const photo = Object.assign((place = 0, s) => frameOf(photoCss(place, s), placeName(place)), {
    css: photoCss,
  })
  // 앨범에 적힌 글로 그날 무대에 걸렸던 그림을 다시 찾는다. bare 는 사람을 세우지 않는 그림이다.
  function photoSpot(r, z) {
    if (typeof r.place !== 'string') return { place: r.place }
    const o = typeof z === 'number' ? facts(null, z) : facts(z),
      scene = { place: r.place, tag: r.tag || '', who: r.who, text: String(r.body || '') },
      place = casting.placeOf({ ...scene, place: homeward(lentTo(scene), scene, o) }, o, listed)
    // 그림이 아직 안 왔어도 사람을 뺄지는 이름으로 안다.
    const [sheet, cell] = findPlace(place, o).art || ['']
    return { place, bare: /^(moments|meals)/.test(sheet) && listed(sheet) && !(sheet === 'moments3' && cell > 6) }
  }
  // 앨범과 기록이 부르던 옛 이름
  const albumImage = photo
  // 방향 카드 1~9. 카드 그림이 오기 전에는 뜻이 통하는 장소를 쓴다.
  const cardPlaces = [[17, [0.3, 0.16, 0.7]], [21], [26], [34], [15], [10, [0.02, 0.1, 0.8]], [33], [30], [6]]
  // 중2부터는 다 큰 아이의 손과 물건이 나오는 카드(cards2)로 바뀐다.
  function cardCss(n, year = typeof s !== 'undefined' && s ? Math.floor(s.turn / 12) : 0) {
    const i = clamp(Math.round(n) || 1, 1, 9) - 1,
      [no, shot] = cardPlaces[i],
      deck = year > 4 && listed('cards2') ? 'cards2' : 'cards'
    const layers = [[sharedUrl(bgName(no)), ...cropBox(3, 3, no % 9, placePart(shot))]]
    if (listed('cards')) {
      later([deck])
      layers.unshift([sharedUrl(deck), ...cropBox(3, 3, i, placePart())])
      if (inHand.has(deck) || !inHand.has(bgName(no))) layers.length = 1
    }
    return stack(layers)
  }
  const cardArt = Object.assign((n, year) => frameOf(cardCss(n, year)), { css: cardCss })
  // 큰일이 터진 날 휴대폰을 꽉 채우는 세로 그림. 자르는 셈은 flow.css 의 .curtain[data-trouble] 이 한다.
  // sit 은 낮은 휴대폰에서 남는 높이를 위로 얼마나 자를지다. 이불 쓴 아이와 병원 의자는 머리가 이름표 밑에 들어가지 않게 가운데로 둔다.
  function troubleCss(id) {
    const cell = casting.troubleOf(id) - 1
    if (cell < 0 || !inHand.has('troubles')) return ''
    return `--trouble:${sharedUrl('troubles')};--col:${cell % 4};--row:${Math.floor(cell / 4)};--sit:${[2, 5].includes(cell) ? 0.5 : 1}`
  }
  const bodyOf = (year, girl) => casting.bodyOf(year, girl, listed)
  // 시트의 한 칸을 배경으로 쓴다. 그림이 손에 없으면 받아 두라고 이르고 빈 글을 준다.
  function cutCss(name, cell, cols = 4, rows = 2) {
    later([name])
    return inHand.has(name) ? crop(name, cols, rows, cell) : ''
  }
  function placeName(place, s) {
    const o = facts(s),
      spot = findPlace(place, o)
    if (s && ['room', 'roomDay'].includes(spot.key)) return `${s.name} 방`
    return spot.name
  }
  // 얼굴만 네모나게 자른 조각. 동그랗게 쓰려면 그 자리에서 border-radius 를 준다.
  // 시트에 없는 얼굴(눈물, 붉어진 볼)은 무대에서 고쳐 그린 그림을 작게 떠서 쓴다.
  // 파일로 바로 연 화면처럼 그림을 떠낼 수 없는 곳에서는 시트의 얼굴을 그대로 쓴다.
  const mugs = new Map()
  function mugCss([sheet, idx, look], x, y, side) {
    const key = [sheet, idx, JSON.stringify(look), Math.round(side)].join()
    if (mugs.has(key)) return mugs.get(key)
    let css = ''
    try {
      const px = side > CELL * 0.9 ? 400 : 160,
        c = sheetOf(px, px),
        g = c.getContext('2d')
      g.imageSmoothingQuality = 'high'
      g.drawImage(bake(sheet, idx, look), PADX + x, y, side, side, 0, 0, px, px)
      css = `background-image:url(${c.toDataURL('image/webp', 0.92)});background-size:100% 100%`
    } catch {}
    mugs.set(key, css)
    return css
  }
  // whole 이면 얼굴만 자르지 않고 어깨와 손까지 한 칸을 다 보여 준다(끝까지 듣기).
  function avatar(s, who = 'child', face = '', size = 48, whole = false) {
    const o = facts(s)
    // 여럿을 부르는 이름이면 그 가운데 첫 사람의 얼굴을 쓴다.
    if (!artOf(who, { key: 'living', face: '' }, o, '').length)
      who = (casts[oldWho[who] || who] || '').split(' ')[0] || who
    const adult = who === 'me' || who === 'partner'
    const t = { key: who === 'teacher' ? 'counsel' : 'living', face: adult ? '' : oldMood[face] || face }
    // 어른이 된 아이는 표정이 하나라서 표정 자리에 옷 번호를 받는다.
    if (who === 'later' && face !== '') t.job = face
    // 고개 숙인 그림은 공책을 든 그림뿐이라, 다 보여 줄 때에는 손에 든 것이 있어도 받는다.
    if (whole) t.hold = true
    // 얼굴만 보이니 갈아입은 그림은 얼굴이 온 칸을 그대로 자른다.
    const list = artOf(who, t, o, adult ? face || 'smile' : '')
      .filter(usable)
      .map((v) => [...partsOf(v).at(-1), v[2]])
    const pick = list.find(ready) || list[0]
    const [me, partner] = typeof parents === 'function' && s?.family ? parents(s) : ['엄마', '아빠']
    const name = { child: s?.name || '아이', me, partner, ...roleNames }[who] || '',
      box = `display:inline-block;flex:none;width:${size}px;height:${size}px`
    if (!pick) return icon('tutor', size)
    list.slice(0, 1).forEach((v) => later(sheetsOf(v)))
    const [x, y, side] = whole ? [0, 0, CELL] : headBox(pick)
    const redrawn = Object.values(pick[2] || {}).some(Boolean) && ready(pick)
    const css =
      (redrawn && mugCss(pick, x, y, side)) ||
      crop(pick[0], 4, 2, pick[1], [x / CELL, y / CELL, side / CELL, side / CELL])
    const skin = 'background-color:#e9c7a2;background-repeat:no-repeat'
    return `<span class="mug" role="img" aria-label="${name}" style="${box};${skin};${css}"></span>`
  }

  // ── 대학까지 가는 길 ──────────────────────────────────
  // 화면 위쪽의 긴 길. 초5 봄에서 시작해 졸업까지, 재수를 하면 한 해가 더 붙는다.
  const heads = {
    // 단발, 묶은 머리, 긴 머리 / 짧은 머리와 안경
    g0: `....kkkkkk....
         ..kkhhhhhhkk..
         .khhhhTThhhhk.
         .khhhhhhhhhhk.
         khyyhhhhhhhhhk
         khyyhhhffhfhhk
         khhhhffffffffk
         khhhfffkffkffk
         khhhfffkffkffk
         khhkfpfffffpk.
         .kk.kkffffkk..`,
    g1: `....kkkkkkk...
         .kkhhhhhhhhk..
         khhkhhTThhhhk.
         khhkhhhhhhhhk.
         khhhkyyhhhhhhk
         khhhkyyffhfhhk
         khhk.kffffffhk
         khhk.kfkffkffk
         .khk.kfkffkffk
         .khk.kpffffpk.
         ..kk..kffffk..`,
    g2: `....kkkkkk....
         ..kkhhhhhhkk..
         .khhhhTThhhhk.
         .khhhhhhhhhhk.
         khhyyhhhhhhhhk
         khhyyhhffhfhhk
         khhhhffffffffk
         khhhfffkffkffk
         khhhfffkffkffk
         khhhfpfffffphk
         khhhkkffffkkhk`,
    b0: `....kkkkkkk...
         ..kkhhhhhhhkk.
         .khhhTThhhhhhk
         .khhhhhhhhhhhk
         .khhhhhhhhhhhk
         .khhhhhfhfhhhk
         .khhffDDfDDfk.
         .kfkfDfkDfkDk.
         .kfffDfkDfkDk.
         .kkfffDDfDDk..
         ...kkffffffk..`,
    b2: `...kk.kkkkk...
         ..khhkhhhhhkk.
         .khhhTThhhhhhk
         .khhhhhhhhhhhk
         khhhhhhhffhhhk
         .khhhhhffffhhk
         .khhffDDfDDfk.
         .kfkfDfkDfkDk.
         .kfffDfkDfkDk.
         .kkfffDDfDDk..
         ...kkffffffk..`,
  }
  const coats = {
    hood: `...kXXwwXXk...
           ..kXXXXXXXXk..
           ..kxXXXXXXxk..
           ..kfXXXXXXfk..`,
    vest: `...kwwrrwwk...
           ..kwccrrccwk..
           ..kwccccccwk..
           ..kfcctccccfk.`,
    coat: `...knwrrwnk...
           ..knnwrrwnnk..
           ..knnnynnnnk..
           ..kfnnynnnfk..`,
  }
  const steps = {
    pants: [
      `...kLLLLLLk...
       ..kLLk.kLLLk..
       ..kkk...kkkk..`,
      `...kLLLLLLk...
       ....kLLLLk....
       ....kkkkkk....`,
    ],
    skirt: [
      `..kLLLLLLLLk..
       ..kffk.kfffk..
       ..kkk...kkkk..`,
      `..kLLLLLLLLk..
       ....kfkffk....
       ....kkkkkk....`,
    ],
  }
  // [머리, 웃옷, 아랫도리, 웃옷 색, 그늘, 아랫도리 색]. 초, 중, 고, 재수 차례.
  const outfits = {
    g: [
      ['g0', 'hood', 'pants', '#8fc49a', '#5f9a78', '#4a63a8'],
      ['g1', 'vest', 'skirt', '', '', '#3b4270'],
      ['g2', 'coat', 'skirt', '', '', '#5a4a72'],
      ['g2', 'hood', 'pants', '#b79be0', '#8f74c4', '#4c4668'],
    ],
    b: [
      ['b0', 'hood', 'pants', '#e0584c', '#b03a3c', '#4a63a8'],
      ['b0', 'vest', 'pants', '', '', '#3b4270'],
      ['b2', 'coat', 'pants', '', '', '#4c4668'],
      ['b2', 'hood', 'pants', '#4f8a7c', '#356658', '#4c4668'],
    ],
  }
  const walker = new Map()
  // 길 위의 아이. 도트 하나를 px 크기로 그려 둔다.
  function kidDots(o, frame, px) {
    const key = [o.girl, o.now, frame, px].join()
    if (walker.has(key)) return walker.get(key)
    const [head, top, legs, X, x, L] = outfits[o.girl ? 'g' : 'b'][o.now]
    const rows = [heads[head], coats[top], steps[legs][frame]].flatMap(words)
    const c = sheetOf(16 * px, (rows.length + 2) * px),
      g = c.getContext('2d'),
      own = { h: '#46303a', T: '#8a5a44', D: '#a58a86', X, x, L }
    const put = (dx, dy, only) =>
      rows.forEach((row, j) => {
        for (let i = 0; i < 14; i++) {
          if (row[i] === '.' || !row[i]) continue
          g.fillStyle = only || own[row[i]] || inks[row[i]]
          g.fillRect((i + 1 + dx) * px, (j + 1 + dy) * px, px, px)
        }
      })
    // 밝은 테를 둘러 어떤 배경에서도 또렷하게 한다.
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      put(dx, dy, '#fff4d5')
    put(0, 0)
    walker.set(key, c)
    return c
  }
  const roads = new Map()
  const milestones = [
    [46, '중학교 배정', '중학교 배정', '#8fd0a8'],
    [55, '첫 시험', '첫 중간고사', '#ffd35c'],
    [81, '고입', '고등학교 원서', '#7fb6f2'],
    [114, '수시', '수시 원서', '#ff9db0'],
    [116, '수능', '수능', '#ff7a5c'],
    [119, '졸업', '졸업', '#fff4d5'],
  ]
  const secondTry = [
    [126, '수시', '다시 쓰는 수시 원서', '#ff9db0'],
    [128, '수능', '두 번째 수능', '#ff7a5c'],
    [131, '새 봄', '새 봄', '#fff4d5'],
  ]
  // 달이 넘어갔어도 지난달 가계부를 보는 동안에는 길을 다시 그리지 않는다.
  const closing = (s) => typeof flow !== 'undefined' && view === 'flow' && flow.closing === s.turn
  // 저장한 곳에서 이어 할 때처럼 길을 그려 달라는 말이 없어도 장면이 바뀌면 길을 맞춰 둔다.
  function followRoad(s) {
    const canvas = document.querySelector('#roadmap'),
      r = roads.get(canvas)
    if (canvas?.clientWidth && s?.family && s.turn != null && !(r && closing(s)) && (!r || r.s !== s || r.turn !== s.turn))
      drawRoad(canvas, s)
  }
  function drawRoad(canvas, s) {
    if (!canvas || !s) return
    const r = roads.get(canvas) || { canvas, at: null, beat: 0, due: 0 }
    r.s = s
    r.turn = s.turn
    r.scene = null
    roads.set(canvas, r)
    for (const one of roads.keys()) if (one !== canvas && !one.isConnected) roads.delete(one)
    if (!r.font && document.fonts?.load) {
      r.font = true
      Promise.all(['12px Gal', '700 12px Gal'].map((f) => document.fonts.load(f, '초중고')))
        .then(() => {
          r.scene = null
          walkRoad(r, clock(), true)
        })
        .catch(() => {})
    }
    walkRoad(r, clock(), true)
    wake()
  }
  // 지금 폭에 맞춰 자리와 배율을 잰다. band 는 학년 이름이 적히는 길의 두께다.
  function measure(r) {
    const { canvas, s } = r
    const wide = canvas.clientWidth || 600,
      tall = canvas.clientHeight || 64,
      // 책 전체가 커진 만큼 촘촘히 그려야 글씨가 번지지 않는다.
      big = canvas.getBoundingClientRect().width / wide || 1,
      dpr = Math.min(3, (window.devicePixelRatio || 1) * big)
    const px = Math.max(1, Math.floor((tall < 60 ? 1.34 : 1.5) * dpr + 0.5))
    canvas.width = Math.round(wide * dpr)
    canvas.height = Math.round(tall * dpr)
    const o = facts(s),
      again = o.turn >= 120,
      last = again ? 132 : 120
    const narrow = wide < 640
    const left = Math.round((narrow ? 12 : 22) * dpr),
      right = canvas.width - Math.round((narrow ? 26 : 50) * dpr)
    return {
      dpr,
      px,
      o,
      last,
      narrow,
      left,
      right,
      band: Math.round(17 * dpr),
      ground: Math.round((tall - 17) * dpr),
      xAt: (turn) => left + ((turn - 24) / (last - 24)) * (right - left),
      goals: again ? [...milestones.slice(0, 5), ...secondTry] : milestones,
    }
  }
  const skies = {
    spring: ['#6563a3', '#b791c0', '#efbccb', '#ffc3d6', '#e58aae'],
    summer: ['#4668ab', '#76a6d2', '#c2e3e6', '#7cc566', '#46905a'],
    fall: ['#5d5390', '#c08a86', '#f4c795', '#f0a03e', '#c4602f'],
    winter: ['#565c94', '#93a1ca', '#d5def1', '#f4f8ff', '#bcc7e4'],
  }
  function roadScene(r) {
    const v = measure(r),
      { canvas } = r,
      { px, dpr, xAt, ground, band, o, last, narrow } = v,
      wide = canvas.width
    const c = sheetOf(wide, canvas.height),
      g = c.getContext('2d'),
      sky = skies[termOf(o.month)],
      [, , , leaf, shade] = sky
    const box = (x, y, w, h, col) => {
      g.fillStyle = col
      g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
    }
    // 하늘은 세 겹의 띠와 그 사이의 도트 무늬로 칠한다.
    const third = Math.ceil(ground / px / 3) * px
    for (let i = 0; i < 3; i++) box(0, third * i, wide, third, sky[i])
    for (let i = 1; i < 3; i++)
      for (let x = 0; x < wide; x += px * 4) {
        box(x, third * i - px, px * 2, px, sky[i])
        box(x + px * 2, third * i, px * 2, px, sky[i - 1])
        box(x, third * i - px * 3, px, px, sky[i])
      }
    for (let i = 0; i < wide / (px * 90); i++) {
      const x = (30 + i * 90 + noise(i + 3) * 44) * px,
        y = (3 + noise(i + 8) * 4) * px
      for (const [dx, dy, w] of [
        [2, 0, 6],
        [0, 1, 11],
        [-2, 2, 15],
      ])
        box(x + dx * px, y + dy * px, w * px, px, '#ffffff66')
    }
    // 멀리 보이는 언덕과 동네. 대학에 가까울수록 건물이 높아진다.
    for (let x = 0; x < wide; x += px) {
      const h = Math.round(8 + Math.sin(x / (px * 23)) * 3 + Math.sin(x / (px * 9.3)) * 1.4) * px
      box(x, ground - h, px, h, '#8b7bb0')
    }
    for (let x = 0, i = 0; x < wide; x += px * 13, i++) {
      if (noise(i + 20) < 0.36) continue
      const near = clamp((x - v.left) / (v.right - v.left)),
        w = (6 + Math.floor(noise(i) * 5)) * px,
        h = (4 + Math.floor(noise(i + 50) * 4 + near * 6)) * px
      box(x, ground - h, w, h, '#63578c')
      box(x + px, ground - h - px, w - px * 3, px, '#63578c')
      for (let a = px; a < w - px; a += px * 2)
        for (let b = px; b < h - px; b += px * 2)
          if (noise(i * 31 + a / px + b) > 0.6) box(x + a, ground - h + b, px, px, '#ffdf96')
    }
    // 길가의 나무는 지금 철의 색을 입는다.
    for (let i = 0; i < wide / (px * 37); i++) {
      const x = (15 + i * 37 + noise(i + 5) * 14) * px
      const tree = ['..ll..', '.llll.', 'llllls', 'llllss', '.lsss.', '..tt..', '..tt..']
      tree.forEach((row, j) => {
        for (let k = 0; k < 6; k++)
          if (row[k] !== '.')
            box(x + k * px, ground - (7 - j) * px, px, px, { l: leaf, s: shade, t: '#5a3b42' }[row[k]])
      })
    }
    // 길. 지나온 길은 볕이 들고 남은 길은 아직 저녁이다. 학년 이름을 길 위에 적는다.
    const now = xAt(o.turn)
    box(0, ground, wide, band, '#443b6b')
    box(0, ground, now, band, '#dba268')
    box(0, ground, wide, px, '#231a38')
    box(0, ground + px, now, px, '#f6cf92')
    box(now, ground + px, wide, px, '#6a5f96')
    const names = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    for (let t = 24, i = 0; t < last; t += 12, i++) {
      const a = i ? Math.round(xAt(t)) : 0,
        b = Math.round(xAt(t + 12)),
        here = o.turn >= t && o.turn < t + 12
      if (here) box(a, ground + px, b - a, band - px, '#ffd35c')
      if (i) box(a, ground + px, px, band, here || o.turn > t ? '#8a5a3c' : '#2c244a')
      if (here) box(b, ground + px, px, band, '#8a5a3c')
      g.font = `${here ? 700 : 400} ${Math.round(12 * dpr)}px Gal, sans-serif`
      g.fillStyle = here ? '#2b2540' : o.turn > t ? '#54343a' : '#cdbfe6'
      // 휴대폰처럼 길이 짧으면 지금 학년만 적고, 나머지 자리에는 먼 목표를 적는다.
      if (narrow && !here) continue
      const beside = Math.abs(t + 6 - o.turn) < 18
      if (b - a < g.measureText(names[i]).width + 7 * dpr && !here && (beside || (i && t + 12 < last))) continue
      g.fillText(names[i], Math.round((a + b) / 2 + px / 2), canvas.height - Math.round(3 * dpr))
    }
    drawCampus(box, wide - Math.round((narrow ? 25 : 42) * dpr), ground, px, leaf)
    // 큰 고비의 깃발
    v.next = v.goals.find(([t]) => t >= o.turn)
    // 하늘에 적을 가장 가까운 일과 같은 달이면 그다음 목표를 적는다.
    const soon = narrow && nearOf(v, r.s)?.turn,
      far = narrow && v.goals.find(([t]) => t >= o.turn && t !== soon)
    if (far) {
      const [t, name] = far,
        from = Math.floor((o.turn - 24) / 12) * 12 + 24,
        west = from > 24 ? Math.round(xAt(from)) : 0,
        // 학년 이름은 제 칸보다 조금 넓을 때가 있다. 그만큼 비켜서 적는다.
        east = Math.round(xAt(from + 12) + (narrow && xAt(from + 12) - west < 32 * dpr ? 5 * dpr : 0)),
        right = wide - east >= west
      g.font = `400 ${Math.round(12 * dpr)}px Gal, sans-serif`
      // 학년 금이 글자를 가로지르지 않게 글 뒤를 길 색으로 덮는다.
      const space = right ? wide - east : west,
        size = (text) => Math.ceil(g.measureText(text).width / 2 + 4 * dpr),
        said = t > o.turn ? [`${name}까지 ${t - o.turn}개월`, `${name} ${t - o.turn}개월`, name] : [`${name} 이번 달`, name],
        // 길이 짧으면 말을 줄인다. 지금 학년을 덮지 않는다.
        words = said.find((text) => size(text) * 2 <= space) ?? said.at(-1),
        half = size(words),
        mid = Math.round(right ? (east + wide) / 2 : west / 2)
      box(mid - half, ground + 2 * px, half * 2, band, right ? '#443b6b' : '#dba268')
      g.fillStyle = right ? '#f4ecff' : '#2b1420'
      g.fillText(words, mid, canvas.height - Math.round(3 * dpr))
    }
    const taken = []
    const names2 = v.next ? [v.next, ...v.goals.filter((one) => one !== v.next)] : v.goals
    for (const goal of names2) {
      const [t, name, , col] = goal,
        x = Math.round(xAt(t)),
        done = t < o.turn,
        up = (narrow ? 8 : 10) * px
      if (goal !== v.next) {
        box(x - px, ground - up - px, px * 6, px * 5, '#2a1b33')
        box(x - px, ground - up, px * 3, up, '#2a1b33')
        box(x, ground - up, px, up, done ? '#cbb9c4' : '#fff4d5')
        box(x + px, ground - up, px * 4, px * 3, done ? '#a393b4' : col)
      }
      if (narrow) continue
      // 이름은 깃발 위 하늘에 적는다. 다음 고비가 먼저 자리를 잡고, 겹치는 이름은 적지 않는다.
      const text = goal === v.next ? `${name}${t > o.turn ? `까지 ${t - o.turn}개월` : ' 이번 달'}` : name.replace(' 배정', '')
      g.font = `${goal === v.next ? 700 : 400} ${Math.round(12 * dpr)}px Gal, sans-serif`
      const w = g.measureText(text).width,
        ahead = t % 12 === 6 || (goal === v.next && x > v.right - w),
        kid = 11 * px,
        away = goal === v.next && x - w < now + kid && x + w > now - kid
      let x0 = clamp(ahead ? x - w + 5 * dpr : x - 2 * dpr, 4 * dpr, wide - w - 4 * dpr)
      // 다음 고비의 깃발은 크게 펄럭이며 글 위에 그려진다. 깃발 옆 빈자리에 적는다.
      if (goal === v.next)
        x0 =
          [x + px * 10, x - px * 3 - w].find(
            (a) => a > 4 * dpr && a + w < v.right + 8 * dpr && (a > now + kid || a + w < now - kid),
          ) ?? x0
      // 아이 머리에 글자가 가리지 않게 비켜 적는다.
      if (away && x0 < now + kid && x0 + w > now - kid)
        x0 = [now + kid, now - kid - w].find((a) => a > 4 * dpr && a + w < v.right + 8 * dpr) ?? x0
      if (taken.some(([a, b]) => x0 < b + 3 * dpr && x0 + w > a - 3 * dpr)) continue
      taken.push([x0, x0 + w])
      write2(
        g,
        text,
        x0,
        Math.round(13 * dpr),
        dpr,
        goal === v.next ? '#ffe9a8' : done ? '#d9cbe6' : '#fffdf5',
      )
    }
    v.back = c
    return v
  }
  function write2(g, text, x, y, dpr, col) {
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    g.lineWidth = Math.max(3, 3.4 * dpr)
    g.strokeStyle = '#2a2145'
    g.strokeText(text, Math.round(x), y)
    g.fillStyle = col
    g.fillText(text, Math.round(x), y)
  }
  // 길 끝의 대학 정문
  function drawCampus(box, x, ground, px, leaf) {
    const rows = `.......k.......
                  ......kyk......
                  .....kwwwk.....
                  ....kwkkkwk....
                  ....kwkykwk....
                  ....kwwkwwk....
                  .kkkkwwwwwkkkk.
                  krrrkwBwBwkrrrk
                  kwwwkwwwwwkwwwk
                  kwBwkwBwBwkwBwk
                  kwwwkwwwwwkwwwk
                  kwBwkwkkkwkwBwk
                  kwwwkwkTkwkwwwk
                  kwwwkwkTkwkwwwk`
      .trim()
      .split(/\s+/)
    const fit = px
    rows.forEach((row, j) => {
      for (let i = 0; i < 15; i++)
        if (row[i] !== '.') box(x + i * fit, ground - (rows.length - j) * fit, fit, fit, inks[row[i]])
    })
    box(x - fit * 4, ground - fit * 7, fit * 4, fit * 4, leaf)
    box(x - fit * 3, ground - fit * 3, fit, fit * 3, '#5a3b42')
  }
  // 아이가 걷는다. 멈춘 동안에는 제자리에 서서 숨만 쉰다.
  function walkRoad(r, now, force = false) {
    if (!r.canvas.isConnected || !r.canvas.clientWidth) return
    if (!force && now < r.due) return
    r.due = now + 170
    const s = r.s
    if (!r.scene || (r.scene.o.turn !== s.turn && !closing(s))) r.scene = roadScene(r)
    const v = r.scene,
      { px, dpr, xAt, ground, o } = v
    const goal = xAt(Math.min(v.last - 0.6, s.turn + (s.week || 0) / 4.6))
    if (r.at == null || force === 'jump' || Math.abs(goal - r.at) > r.canvas.width * 0.2) r.at = goal
    const moving = Math.abs(goal - r.at) > px * 0.6
    r.at = quietMotion ? goal : r.at + (goal - r.at) * 0.16
    const going = !quietMotion && (moving || (book?.dataset.view === 'flow' && !halted()))
    if (going) r.beat++
    const g = r.canvas.getContext('2d')
    g.imageSmoothingEnabled = false
    g.drawImage(v.back, 0, 0)
    const frame = going ? r.beat % 2 : 1,
      kid = kidDots(o, frame, px),
      hop = going && frame ? Math.round(px * 0.7) : 0,
      x = Math.round(r.at - kid.width / 2)
    nearOf(v, s)
    drawNext(g, v, now, x, kid.width)
    g.fillStyle = '#1912304d'
    g.fillRect(x + px * 3, ground, px * 10, px)
    g.drawImage(kid, x, ground + px - kid.height - hop)
    const left = v.next ? v.next[0] - o.turn : 0
    const grade = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수'][o.year - 2] || ''
    const say = `지금 ${grade} ${o.month}월이에요.`
    const near = nearOf(v, s)
    r.canvas.setAttribute(
      'aria-label',
      say +
        (near ? ` ${near.when}: ${near.name}.` : '') +
        (v.next
          ? left
            ? ` ${v.next[2]}까지 ${monthsSaid(left)} 남았어요.`
            : ` 이번 달에 ${v.next[2]}${particle(v.next[2], '이/가')} 있어요.`
          : ''),
    )
  }
  // 다음 고비의 깃발만 크게 펄럭인다. 좁은 화면에서는 이름도 여기에 적는다.
  function drawNext(g, v, now, kidX, kidW) {
    if (!v.next) return
    const [t, name, , col] = v.next,
      { px, dpr, xAt, ground, o, narrow } = v
    const x = Math.round(xAt(t)),
      up = (narrow ? 11 : 15) * px,
      wave = quietMotion ? 0 : Math.floor(now / 340) % 2
    const box = (a, b, w, h, c) => {
      g.fillStyle = c
      g.fillRect(a, b, w, h)
    }
    box(x - px, ground - up - px, px * 3, up + px, INK)
    box(x + px, ground - up - px, px * 8, px * 7, INK)
    box(x, ground - up, px, up, '#fff4d5')
    for (let i = 0; i < 7; i++)
      box(x + px * (1 + i), ground - up + ((i + wave) % 4 > 1 ? px : 0), px, px * (i > 5 ? 3 : 4), col)
    if (!narrow) return
    // 휴대폰에서는 가장 가까운 일을 하늘에 크게 적는다. 먼 목표는 길 위에 작게 있다. 아이를 비켜서 넓은 쪽에 둔다.
    const near = v.near,
      gap = 6 * dpr,
      wide = g.canvas.width,
      east = wide - 3 * dpr - (kidX + kidW + gap),
      west = kidX - gap - 3 * dpr,
      right = east >= west,
      room = Math.max(east, west)
    if (!near) return
    const full = `${near.name} ${near.when}`,
      // 되도록 길 끝의 대학까지 가리지 않는다.
      clear = right ? room - 24 * dpr : room
    for (const [text, size, space] of [[full, 15, clear], [full, 13, clear], [full, 13, room], [near.name, 13, room]]) {
      g.font = `700 ${Math.round(size * dpr)}px Gal, sans-serif`
      const w = g.measureText(text).width
      if (w <= space) return write2(g, text, right ? kidX + kidW + gap : kidX - gap - w, Math.round(ground / 2 + size * 0.36 * dpr), dpr, '#ffe9a8')
    }
  }
  // 가장 가까운 일 하나(visit.js). 사진 고르기와 신청서 쓰기는 다른 일이 있으면 건너뛴다. 주가 바뀔 때만 다시 셈한다.
  function nearOf(v, s) {
    const mark = `${s.turn}/${s.week}/${s.queue?.length}`
    if (v.mark === mark || (v.mark && closing(s)) || typeof visit === 'undefined') return v.near
    v.mark = mark
    let list = []
    try {
      list = visit.nextUp(s, 4)
    } catch {}
    const it = list.find((one) => !/사진|신청서/.test(one.name)) || list[0]
    v.near = it && {
      turn: s.turn + it.months,
      when: it.when,
      name: it.name.replace(/^태어나서 처음 보는 /, '첫 ').replace(/^[12]학기 /, '').replace(/^3월부터 다닐 고등학교$/, '고등학교 배정').replace(/^중학교 (?=교복)/, '').replace(/ 찍는 날$/, ''),
    }
    return v.near
  }

  return {
    artLoad,
    setScene,
    setRun,
    paint,
    drawRoad,
    icon,
    avatar,
    photo,
    albumImage,
    photoSpot,
    cardArt,
    placeName,
    sceneShot,
    troubleCss,
    bodyOf,
    cutCss,
    sheetCss: crop,
  }
})()
