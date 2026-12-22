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
  cardArt,
  placeName,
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
    roomDay: ['아이 방', 1, 'daily:4', 'd', { noon: true }],
    desk: ['거실 공부 책상', 10],
    kitchen: ['부엌', 21],
    kitchenNight: ['늦은 밤 부엌', 21, 'daily:2', 'l', { light: 'lamp' }],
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
    library: ['동네 도서관', 15],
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
    tripBus: ['수학여행 버스', 7, 'campus:9', 'd'],
    editRoom: ['편집실', 26],
    examRoom: ['시험장', 27],
    interviewRoom: ['면접장', 5, 'campus:8', 'd'],
    dawn: ['수능 날 새벽', 28, 'moments:1', 'c', { light: 'dawn' }],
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
  const inHand = new Set()
  const lost = new Set()
  let queue = [],
    loading = 0,
    announce = () => {}
  const srcOf = (name) => (packed ? packed[name] : 'assets/' + name + '.webp')
  function fetchArt(name, hurry = false) {
    if (!listed(name) || gallery[name]) return
    const pic = new Image()
    gallery[name] = pic
    if (hurry) pic.fetchPriority = 'high'
    pic.decoding = 'async'
    loading++
    const done = (ok) => {
      loading--
      ;(ok ? inHand : lost).add(name)
      if (ok) arrived(name)
      announce()
      pump()
    }
    // 크게 그리기 전에 미리 풀어 두면 장면이 바뀔 때 멈칫하지 않는다.
    pic.onload = () => (pic.decode ? pic.decode().catch(() => {}) : Promise.resolve()).then(() => done(true))
    pic.onerror = () => done(false)
    pic.src = srcOf(name)
  }
  function pump() {
    while (loading < 2 && queue.length) fetchArt(queue.shift())
  }
  const later = (names) => {
    queue = [...new Set([...names.filter((n) => listed(n) && !gallery[n]), ...queue])]
    if (started) pump()
  }
  let started = false
  // 처음 화면에 필요한 그림부터 부르고, 다 오면 알린다. 나머지는 두 장씩 이어서 부른다.
  function artLoad() {
    started = true
    const first = tableau ? wanted(tableau) : ['town', 'family', 'kids']
    first.forEach((name) => fetchArt(name, true))
    // 표지가 보여 주는 차례대로 이어 받는다.
    later(['season', 'phone', 'cheer', 'quiet', 'after', 'years', ...assets, 'icons', 'cards'])
    return new Promise((resolve) => {
      const check = () => {
        if (first.every((n) => !listed(n) || inHand.has(n) || lost.has(n))) resolve()
      }
      announce = check
      check()
    })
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
        area: ['396,0 553,0 553,104 520,96 500,70 470,48 430,40 396,30', '214,62 300,40 420,48 500,76 520,120 214,120'],
        keep: ['276,84 512,84 512,130 276,130'],
        to: { spring: 'green', summer: 'green', winter: 'snow' },
      },
    ],
    21: [
      {
        ...blossom,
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
  for (const no of [4, 5, 11, 15, 24, 25, 30]) {
    const list = Array.isArray(panes[no][0]) ? panes[no] : [panes[no]]
    leaves[no] = [
      {
        ...greens,
        area: list.map((one) =>
          one.map((v, i) => (i % 2 ? `${Math.round(v * CH)} ` : `${Math.round(v * CW)},`)).join(''),
        ),
        // 약국 선반에 늘어진 화분은 방 안의 것이다.
        ...(no === 25 && { keep: ['0,18 52,18 52,84 0,84'] }),
        to: { fall: 'fall', winter: 'snow' },
      },
    ]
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
  const repainted = new Map()
  const stash = (key, made) => {
    repainted.set(key, made)
    if (repainted.size > 26) repainted.delete(repainted.keys().next().value)
    return made
  }
  function seasonal(no, term) {
    const rules = (leaves[no] || []).filter((r) => r.to[term])
    if (!rules.length || homeTerm[no] === term) return null
    const key = no + term
    if (repainted.has(key)) return repainted.get(key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      pic = gallery[bgName(no)]
    drawCell(g, pic, no % 9, 0, 0, CW, CH)
    let made = null
    try {
      const shot = g.getImageData(0, 0, CW, CH),
        d = shot.data,
        n = CW * CH,
        lum = new Float32Array(n)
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

  // 밤 그림뿐인 아이 방과 사무실의 낮. 방에서 보랏빛을 덜어 내고 창밖을 낮으로 바꾼다.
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
    1: () => {
      const walls = ladder('.1:6d86a6 .165:8aa3bf .215:c2b6bd .27:e3d5ca .34:f4e9da .5:fffaf0'),
        lamps = ladder('.12:8f93a8 .24:b9b4bb .42:cfcfd2 .7:bcd0dc .95:e4eef2'),
        sky = ladder('.03:7cc4f2 .09:bfe6fb')
      return {
        near: [0.53, 0.3],
        floor: true,
        look(u, v, lum, r, gr, b) {
          const pane = (u > 0.334 && u < 0.517) || (u > 0.5425 && u < 0.718)
          if (!pane || v <= 0.037 || v >= 0.412 || (u > 0.683 && v > 0.372)) return null
          const roof = u < 0.375 ? 0.083 : u < 0.672 ? 0.066 : 0.088
          return v < roof && lum < 0.26 ? sky(v) : (r > b * 1.02 ? lamps : walls)(lum)
        },
      }
    },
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
  const noonShots = new Map()
  function noonOf(no) {
    if (noonShots.has(no) || !inHand.has(bgName(no))) return noonShots.get(no)
    noonShots.set(no, null)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true })
    drawCell(g, gallery[bgName(no)], no % 9, 0, 0, CW, CH)
    try {
      const { near: sun, floor, look, gain = [1.06, 1.02, 0.95] } = noonViews[no](),
        shot = g.getImageData(0, 0, CW, CH),
        d = shot.data
      for (let i = 0; i < CW * CH; i++) {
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
          // 바닥에 누운 햇살 두 조각
          const slant = u + (v - 0.8) * 0.42
          if (
            floor &&
            v > 0.802 &&
            v < 0.965 &&
            ((slant > 0.452 && slant < 0.502) || (slant > 0.516 && slant < 0.566))
          )
            out = out.map((x, k) => x * [1.2, 1.15, 0.98][k] + 0.045)
          out = out.map((x) => Math.min(1, x) * 255)
        }
        for (let k = 0; k < 3; k++) d[i * 4 + k] = out[k]
      }
      g.putImageData(shot, 0, 0)
      noonShots.set(no, c)
    } catch {
      // 파일을 바로 연 화면에서는 그림의 색을 읽을 수 없다. 밤 그림으로 둔다.
    }
    return noonShots.get(no)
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
  function drawCell(g, pic, cell, x, y, w, h, shot = [0, 0, 1]) {
    const cw = pic.naturalWidth / 3 - 4,
      ch = pic.naturalHeight / 3 - 4
    g.drawImage(
      pic,
      ((cell % 3) * pic.naturalWidth) / 3 + 2 + shot[0] * cw,
      (Math.floor(cell / 3) * pic.naturalHeight) / 3 + 2 + shot[1] * ch,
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
      late: y >= 5,
      name: s.name,
      area: s.area,
      // 새 그림의 열(초5–6, 중, 고, 스무 살)과 지금 그림의 열(초3–4, 초5–6, 중, 고)
      now: y < 4 ? 0 : y < 7 ? 1 : y < 10 ? 2 : 3,
      old: y < 2 ? 0 : y < 4 ? 1 : y < 7 ? 2 : 3,
    }
  }
  // 거실만 달에 따라 그림이 바뀐다. 이야기가 정한 다른 장소는 그대로 두고 잎 색만 옮긴다.
  function findPlace(place, o) {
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
      const [no, name, glow = 'd'] = spare[lib]?.[cell - 1] || [0, locationNames[0]]
      const spot = { key, no, name, art: [lib, cell - 1], glow, light: lightOf[no] }
      return glow === 'l' ? { ...spot, wash: 'lamp', light: 'l' } : spot
    }
    const row = places[key] || places.living
    let [name, no, art, glow, fix = {}] = row
    if (key === 'living') {
      if (cold) return { key, no: 31, name, light: 'l' }
      if (m === 3 || m === 4 || m === 11) return { key, no: 0, name, light: 's' }
    }
    if (key === 'room') art = 'rooms:' + (o.year >= 10 ? 8 : (o.girl ? 1 : 4) + Math.min(o.now, 2))
    // 수능 전날 밤의 방
    if (key === 'room' && o.year === 9 && m === 11) art = 'rooms:7'
    // 눈 덮인 정류장은 겨울에만 어울린다. 다른 철에는 밤거리로 대신한다.
    if (key === 'busStop' && m < 12 && m > 2) no = 3
    if (key === 'river' && termOf(m) === 'fall') [art, glow] = ['outing:2', 's']
    if (key === 'gate' && m !== 3 && m !== 4 && m !== 5) art = null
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
    }
    return spot
  }
  // 표지는 칸을 나누지 않은 한 장이다. 3x3 칸으로 치면 첫 칸의 세 배 크기다.
  const wholeOf = (sheet) => (sheet === 'title' ? [0, 0, 3] : null)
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
    fetchArt(bgName(spot.no), true)
    return { ...spot, sheet: bgName(spot.no), cell: spot.no % 9, fresh: false }
  }
  const backs = new Map()
  function backdrop(spot, term, sky) {
    const wash = [spot.wash, sky].filter(Boolean).join('+')
    const key = [
      spot.sheet + spot.cell,
      spot.fresh ? '' : term + (spot.noon || '') + (spot.patch || ''),
      wash,
      spot.shot || '',
    ].join('/')
    const old = backs.get(key)
    if (old) {
      backs.delete(key)
      backs.set(key, old)
      return old
    }
    const c = paintBack(spot, term, wash)
    if (!c) return null
    backs.set(key, c)
    if (backs.size > 6) backs.delete(backs.keys().next().value)
    return c
  }
  // 장소 한 곳을 큰 캔버스에 그린다. 바탕 그림이 아직 없으면 null 이다.
  function paintBack(spot, term, wash) {
    const c = sheetOf(W, H),
      g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    const lamp = !spot.fresh && spot.no in lampRooms && /lamp|night/.test(wash)
    let dusky = null
    if (spot.painted) g.drawImage(spot.painted(), 0, 0, W, H)
    else {
      const pic = gallery[spot.sheet]
      if (!pic || !inHand.has(spot.sheet)) return null
      const noon = spot.noon && !spot.fresh && !wash.includes('night') && noonOf(spot.no)
      dusky = lamp && evening(spot.no, term)
      const painted = noon || dusky || (!spot.fresh && seasonal(spot.no, term))
      if (painted) {
        const [x, y, k] = spot.shot || [0, 0, 1]
        g.drawImage(painted, x * CW, y * CH, k * CW, k * CH, 0, 0, W, H)
      } else drawCell(g, pic, spot.cell, 0, 0, W, H, spot.shot || undefined)
      if (spot.patch && !spot.fresh) patches[spot.patch](g)
    }
    if (!spot.fresh && outside.has(spot.no) && spot.no !== 12) {
      if (term === 'winter') cover(g, '#e2e8fb', 'multiply')
      if (term === 'fall') cover(g, '#fff0dc', 'multiply')
    }
    if (lamp) lampLight(g, spot, dusky)
    else for (const kind of new Set(wash.split('+'))) repaintLight(g, kind, spot)
    return c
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
  function evening(no, term) {
    const key = 'night' + no + term
    if (repainted.has(key)) return repainted.get(key)
    const c = sheetOf(CW, CH),
      g = c.getContext('2d', { willReadFrequently: true }),
      base = seasonal(no, term),
      n = CW * CH
    drawCell(g, gallery[bgName(no)], no % 9, 0, 0, CW, CH)
    let made = null
    try {
      const raw = g.getImageData(0, 0, CW, CH).data
      if (base) g.drawImage(base, 0, 0)
      const shot = g.getImageData(0, 0, CW, CH),
        d = shot.data
      for (const rule of sunlit[no] || []) unshine(raw, d, rule)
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
  function repaintLight(g, kind, spot) {
    const glow = spot.fresh || (spot.noon && kind !== 'night') ? spot.light : lightOf[spot.no]
    const dark = 'nxlmch'.includes(glow)
    const [sx, sy, sk] = (!spot.fresh && spot.shot) || [0, 0, 1],
      at = (x, y) => [((x / CW - sx) / sk) * W, ((y / CH - sy) / sk) * H]
    if (kind === 'night' && !dark && spot.fresh && !outside.has(spot.no)) {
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
    function room(box, vx, vy, look, steps = 13) {
      const c = sheetOf(SW, SH),
        g = c.getContext('2d'),
        shot = g.createImageData(SW, SH),
        [l, t, r, b] = box
      for (let y = 0; y < SH; y++)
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
      g.putImageData(shot, 0, 0)
      return c
    }
    const once = (make) => {
      let c = null
      return () => (c ||= make())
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
    const shutDoor = once(() => {
      const box = [146, 14, 424, 262],
        door = [226, 48, 354, 262],
        paper = rgb('b9a3c4'),
        wood = rgb('c78a5c'),
        trim = rgb('e6cdb4'),
        plank = rgb('b87a50')
      const c = room(box, 290, 142, (side, u, v, far, x, y) => {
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
    const elevator = once(() => {
      const box = [150, 22, 410, 268],
        steel = rgb('b4bccb'),
        warm = rgb('dfae86'),
        stone = rgb('8a7396')
      const c = room(box, 280, 138, (side, u, v, far, x, y) => {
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
    const door = once(() => {
      const box = [170, 20, 396, 246],
        gate = [218, 46, 340, 246],
        paper = rgb('d9bfae'),
        steel = rgb('8b6d62'),
        trim = rgb('efe0cd'),
        closet = rgb('f0dfca'),
        tile = rgb('cbb9b4'),
        plank = rgb('c58a58')
      const c = room(box, 282, 132, (side, u, v, far, x, y) => {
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
  // 칸마다 가까운 눈 상자, 먼 눈 상자, 정수리, 턱, 아래 끝. 웃느라 감은 눈은 얼굴 가운데만 적는다.
  // 새 그림은 눈 자리를 모르니 눈을 깜빡이지 않는다. 여기에 줄을 더하면 깜빡인다.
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
  // 새로 들어온 그림은 정수리와 발치를 투명도로 재어 쓴다. 잴 수 없으면 흔한 자리로 어림한다.
  const sizes = new Map()
  function sizeUp(sheet, idx) {
    const key = sheet + idx
    if (sizes.has(key)) return sizes.get(key)
    if (!inHand.has(sheet)) return null
    let out = null
    try {
      const n = 56,
        g = sheetOf(n, n).getContext('2d'),
        pic = gallery[sheet],
        w = pic.naturalWidth / 4,
        h = pic.naturalHeight / 2
      g.drawImage(pic, (idx % 4) * w + 2, Math.floor(idx / 4) * h + 2, w - 4, h - 4, 0, 0, n, n)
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
    if (sheet !== 'hood') {
      const known = faces[sheet]?.[idx]
      if (known) return known
      const m = sizeUp(sheet, idx) || { top: 18, bot: 436 }
      return { cx: 258, top: m.top, chin: m.top + 273, bot: Math.min(m.bot, 442) }
    }
    const [from, i, dx, dy] = sewing[idx],
      f = faces[from][i],
      move = (e) => e && [e[0] + dx, e[1] + dy, e[2] + dx, e[3] + dy]
    return {
      near: move(f.near),
      far: move(f.far),
      cx: f.cx + dx,
      top: f.top + dy,
      chin: f.chin + dy,
      bot: 436,
    }
  }
  // 칸에서 잘라 올 자리. focus 아랫줄은 윗칸 그림이 번져 있어 조금 더 내려 자른다.
  function cellBox(sheet, idx) {
    const pic = gallery[sheet],
      w = pic.naturalWidth / 4,
      h = pic.naturalHeight / 2,
      skip = sheet === 'focus' && idx > 3 ? 16 : 4
    return [(idx % 4) * w + 3, Math.floor(idx / 4) * h + skip, w - 6, h - skip - 1, skip, CELL / w]
  }
  // ── 집 옷 ─────────────────────────────────────────────
  // 중고등학생이 집에서도 교복을 입지 않게 한다. 새 그림이 오기 전에는 후드 차림의 몸에 얼굴만 옮겨 붙인다.
  // [얼굴 시트, 칸, 옮길 거리 x, y, 오릴 자리, 몸 시트, 칸, 몸을 내릴 거리, 덧칠할 색과 자리]
  const sewing = {
    g2smile: [
      'kids',
      2,
      20,
      -8,
      `0,0 444,0 444,302 318,302 316,284 300,263 284,274 262,279 254,284 250,300 244,311 234,309 205,294
        180,281
       176,266 160,268 152,268 146,284 134,300 128,314 104,322 88,332 78,342 64,342 40,320 0,320`,
      'kids',
      1,
      0,
    ],
    g2laugh: [
      'cheer',
      2,
      -12,
      -12,
      `0,0 444,0 444,318 345,318 340,292 326,300 300,300 296,304 288,322 270,328 248,325 232,314 213,300
        211,290
       190,284 160,274 148,290 142,312 128,326 112,336 98,354 88,370 80,388 73,404 66,416 58,421 34,408
         8,370 0,340`,
      'kids',
      1,
      14,
    ],
    g2worry: [
      'quiet',
      2,
      26,
      -20,
      `0,0 444,0 444,330 312,330 316,300 312,274 300,286 280,303 262,316 250,317 238,312 232,326 228,335
        212,323
       195,311 178,300 176,280 170,262 150,262 140,276 134,300 120,314 98,326 80,336 66,348 56,356 40,330
         30,300 0,300`,
      'kids',
      1,
      24,
      [
        ['#fbbd93', '246,298 256,288 268,297 268,322 248,322'],
        ['#d08d6c', '238,277 262,292 274,296 272,303 262,309 250,304'],
        ['#2a1622', '198,324 198,262 200,234 204,234 203,262 202,324'],
        ['#2a1622', '271,295 275,295 274,308 272,326 268,326 270,308'],
      ],
    ],
    b2smile: [
      'kids',
      6,
      12,
      4,
      `0,0 444,0 444,204 318,204 312,214 302,240 286,260 262,283 238,284 222,277 205,267 188,254 178,243
        168,226
       156,222 149,246 148,268 144,268 138,250 124,214 100,190 0,190`,
      'kids',
      5,
      0,
    ],
    b2laugh: [
      'cheer',
      6,
      9,
      -3,
      `0,0 444,0 444,236 320,236 316,250 304,272 290,288 262,294 240,290 212,282 194,274 176,266 163,256
        155,262
       154,294 146,296 134,284 112,274 84,256 0,252`,
      'kids',
      5,
      0,
    ],
    b2worry: [
      'quiet',
      6,
      10,
      -10,
      `0,0 444,0 444,262 312,262 300,272 284,288 262,306 248,314 234,313 220,307 205,297 190,284 178,268
        163,268
       157,257 144,262 133,250 118,222 100,200 0,200`,
      'kids',
      5,
      16,
      [['#1c1019', '148,247 156,238 164,249 167,262 164,297 158,297 159,262']],
    ],
    g3smile: [
      'kids',
      3,
      8,
      14,
      `0,0 444,0 444,330 352,330 336,262 300,250 288,262 262,262 244,258 222,248 204,240 190,228 186,262
        178,274
       160,290 140,304 118,316 96,328 0,330`,
      'quiet',
      3,
      0,
    ],
    g3laugh: [
      'cheer',
      3,
      18,
      4,
      `0,0 444,0 444,196 344,196 340,262 312,270 300,271 242,271 222,265 200,256 184,247 178,262 178,296
        160,316
       140,322 110,322 88,332 0,340`,
      'quiet',
      3,
      0,
    ],
    g3focus: [
      'focus',
      3,
      8,
      -30,
      `0,0 444,0 444,262 382,266 377,272 378,300 384,330 368,390 348,390 346,300 343,272 334,284 312,306
        290,321
       276,325 262,323 248,314 236,305 222,293 210,280 203,262 188,262 172,272 158,284 140,292 110,296 92,294
       74,282 62,262 0,262`,
      'quiet',
      3,
      24,
      [
        ['#1c1019', '159,257 178,243 196,228 209,228 206,240 202,254 202,265 186,265 172,264'],
        [
          '#cd8765',
          `208,229 212,229 218,243 229,260 243,275 258,287 270,297 262,296 250,292 236,287 222,279 210,271
            200,265 202,252 206,240`,
        ],
        ['#1c1019', '298,291 316,277 320,284 310,293'],
      ],
    ],
    b3smile: [
      'kids',
      7,
      9,
      12,
      `0,0 444,0 444,190 324,190 322,214 312,240 296,260 284,274 262,276 246,272 222,262 200,249 186,237
        176,222
       161,219 160,240 158,262 152,262 146,248 140,226 120,200 0,200`,
      'quiet',
      7,
      0,
    ],
    b3laugh: [
      'cheer',
      7,
      4,
      6,
      `0,0 444,0 444,222 336,222 334,240 322,266 306,280 262,281 240,275 212,267 194,260 180,250 169,254
        164,270
       155,282 140,268 112,258 80,240 0,240`,
      'quiet',
      7,
      0,
    ],
    b3focus: [
      'focus',
      7,
      -6,
      -20,
      `0,0 444,0 444,262 352,262 336,280 314,300 298,312 284,322 272,331 258,331 240,323 226,312 212,299
        200,284
       191,268 186,260 166,260 161,252 157,246 130,230 0,230`,
      'quiet',
      7,
      18,
      [
        ['#cd8765', '162,232 181,232 185,245 192,258 203,272 196,269 187,259 181,247 162,247'],
        ['#1c1019', '157,237 163,237 162,256 160,286 155,288 158,262'],
      ],
    ],
  }
  // 몸 쪽의 본. front 는 얼굴 앞으로 다시 덮는 후드, off 는 몸에서 떼어 낼 원래 머리, dye 는 물들일 옷이다.
  const patterns = {
    kids1: {
      front: `58,444 60,434 64,420 72,404 80,397 72,388 66,376 68,356 76,336 86,326 100,319 104,298 110,291
        122,285
              140,281 164,281 180,287 200,297 216,307 232,319 244,328 254,334 264,336 276,335 272,328
              266,320 268,306
              272,297 280,299 292,304 304,308 310,318 316,323 326,322 334,330 343,342 344,352 352,360
              362,378 374,402
              382,424 386,444`,
      neck: '198,232 240,262 272,274 270,300 266,320 272,332 262,338 250,335 230,320 204,302 198,298',
      dye: ['#7f9fcd', '0,0 444,0 444,444 0,444'],
    },
    kids5: {
      off: `0,0 444,0 444,284 262,284 247,279 232,272 215,265 200,255 188,243 177,226 168,224 160,240
        159,258 160,266
            159,278 148,274 0,270`,
      dye: [
        '#5476c4',
        `0,444 0,266 148,266 159,277 160,291 180,297 200,308 224,323 240,334 246,326 243,318 246,298
          252,288 444,284
         444,444`,
      ],
    },
    quiet3: {
      front: `54,444 58,420 64,395 66,383 62,370 62,350 66,336 80,322 86,305 92,290 102,277 112,274 160,275
        178,281
              200,292 220,306 240,322 262,342 284,342 270,330 274,310 278,299 290,299 302,305 318,305
              334,311 346,325
              352,339 364,351 371,366 369,376 380,387 396,409 412,440 412,444`,
    },
    quiet7: {
      off: `0,0 444,0 444,268 292,268 262,262 240,256 215,246 192,232
          182,214 164,214 158,266 148,270 0,268`,
    },
  }
  const PADX = 14
  const trace = (g, text, dx, dy) => {
    for (const [i, p] of words(text).entries()) {
      const [x, y] = p.split(',').map(Number)
      g[i ? 'lineTo' : 'moveTo'](PADX + x + dx, y + dy)
    }
    g.closePath()
  }
  function pasteCell(g, name, i, dx = 0, dy = 0) {
    const [sx, sy, sw, sh, skip, k] = cellBox(name, i)
    g.drawImage(gallery[name], sx, sy, sw, sh, PADX + 3 * k + dx, skip * k + dy, sw * k, sh * k)
  }
  function stitch(g, key) {
    const [sheet, idx, dx, dy, face, body, at, low, mend = []] = sewing[key],
      { front, off, neck, dye } = patterns[body + at]
    const cloth = sheetOf(g.canvas.width, g.canvas.height),
      c = cloth.getContext('2d')
    if (dye) {
      c.fillStyle = INK
      c.fillRect(0, 0, cloth.width, cloth.height)
    }
    pasteCell(c, body, at, 0, low)
    if (dye) {
      // 자란 아이는 어릴 때와 다른 색 후드를 입는다. 밝기와 주름은 그대로 둔다.
      c.save()
      c.beginPath()
      trace(c, dye[1], 0, low)
      c.clip()
      c.globalCompositeOperation = 'color'
      c.fillStyle = dye[0]
      c.fillRect(0, 0, cloth.width, cloth.height)
      c.restore()
      c.globalCompositeOperation = 'destination-in'
      pasteCell(c, body, at, 0, low)
    }
    const put = (draw, area, x, y, flip) => {
      g.save()
      g.beginPath()
      if (flip) g.rect(0, 0, cloth.width, cloth.height)
      trace(g, area, x, y)
      g.clip(flip ? 'evenodd' : 'nonzero')
      draw()
      g.restore()
    }
    const wear = () => g.drawImage(cloth, 0, 0)
    if (off) put(wear, off, 0, low, true)
    else if (neck) {
      g.beginPath()
      trace(g, neck, 0, low)
      g.fillStyle = '#fbbd93'
      g.fill()
      g.fillStyle = '#2a1622'
      g.fillRect(PADX + 198, 240 + low, 4, 60)
    } else wear()
    put(() => pasteCell(g, sheet, idx, dx, dy), face, dx, dy)
    for (const [col, area] of mend) {
      g.beginPath()
      trace(g, area, 0, 0)
      g.fillStyle = col
      g.fill()
    }
    if (front) put(wear, front, 0, low)
  }
  const baked = new Map()
  // 인물 한 칸에 그림자, 장소의 빛, 눈꺼풀, 홍조까지 얹어 구워 둔다. 매 장면 다시 칠하지 않는다.
  function bake(
    sheet,
    idx,
    { tint = '', lids = 0, blush = false, tear = false, sigh = false, sweat = false, rim = '' } = {},
  ) {
    const key = [sheet, idx, tint, lids, blush, tear, sigh, sweat, rim].join()
    const old = baked.get(key)
    if (old) {
      baked.delete(key)
      baked.set(key, old)
      return old
    }
    const c = sheetOf(Math.ceil(CELL) + PADX * 2, Math.ceil(CELL)),
      g = c.getContext('2d')
    if (sheet === 'hood') stitch(g, idx)
    else pasteCell(g, sheet, idx)
    const f = faceOf(sheet, idx)
    if (f.near && lids) {
      const thin = glasses.has(sheet === 'hood' ? sewing[idx][0] + sewing[idx][1] : sheet + idx)
      for (const [i, eye] of [f.near, f.far].entries()) shutEye(g, eye, lids, i, thin)
      if (sheet + idx === 'family1') {
        // 눈꺼풀에 가려진 안경 윗테를 다시 긋는다.
        g.save()
        g.translate(PADX, 0)
        g.lineWidth = 2.8
        g.strokeStyle = '#5a2130'
        g.stroke(
          new Path2D('M216 186Q219 173 232 171.5L258 169.5Q270 170 275 180M297 178Q298 165 306 161L318 159'),
        )
        g.restore()
      }
    }
    if (f.near && blush) for (const [i, eye] of [f.near, f.far].entries()) redden(g, eye, i)
    if (sigh && lips[sheet + idx]) downturn(g, lips[sheet + idx])
    if (f.near && tear) weep(g, f.near)
    if (f.near && sweat) sweatDrop(g, f.near)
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
    if (baked.size > 28) baked.delete(baked.keys().next().value)
    return c
  }
  // 눈꺼풀. 1 반쯤, 2 감음. 살색을 가장자리가 번지게 덮고 속눈썹을 다시 긋는다.
  // 안경 낀 얼굴은 테가 지워지지 않게 좁게 덮는다.
  const glasses = new Set(
    words(`kids6 kids7 quiet6 quiet7 cheer7 phone2 phone3 phone6 phone7 focus6 focus7 family1 family3
      family4 family5 years1 years3 years6 years7`),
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
  // 웃는 그림밖에 없는 얼굴을 걱정하는 얼굴로 바꾼다. 입을 살색으로 덮고 처진 입을 그린다.
  const lips = { family1: [258, 226, 58, 30] }
  function downturn(g, [x, y, w, h]) {
    g.drawImage(g.canvas, PADX + x, y + h + 1, w, 4, PADX + x, y, w, h)
    g.save()
    g.translate(PADX + x, y)
    g.fillStyle = '#ee9d82'
    g.globalAlpha = 0.75
    g.beginPath()
    g.ellipse(w * 0.52, h * 0.68, 11, 3, -0.06, 0, 7)
    g.fill()
    g.globalAlpha = 1
    g.strokeStyle = '#35161f'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(w * 0.2, h * 0.66)
    g.quadraticCurveTo(w * 0.52, h * 0.26, w * 0.86, h * 0.54)
    g.stroke()
    g.restore()
  }
  // 난감한 웃음에는 관자놀이에 땀 한 방울.
  function sweatDrop(g, [x0, y0]) {
    const x = PADX + x0 - 15,
      y = y0 - 9
    const drop = (r, col) => {
      g.fillStyle = col
      g.beginPath()
      g.moveTo(x, y - 9 - r)
      g.quadraticCurveTo(x + 6 + r, y + 3, x + 5 + r, y + 8)
      g.arc(x, y + 8, 5 + r, 0, Math.PI)
      g.quadraticCurveTo(x - 6 - r, y + 3, x, y - 9 - r)
      g.fill()
    }
    drop(2.4, '#5b86b8')
    drop(0, '#cfe8fb')
    g.fillStyle = '#ffffff'
    g.fillRect(x - 3, y + 4, 3, 5)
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
  // 배역의 그림 후보. 앞의 것일수록 좋고, 아직 없으면 다음 것을 쓴다.
  const people = {
    teacher: { art: () => [['family', 5]], sad: () => [['people1', 5]] },
    teacherM: { art: () => [['people1', 4]] },
    tutor: { art: () => [['family', 4]] },
    crush: { art: (o) => [['family', o.girl ? 6 : 7]] },
    friend: {
      art: (o) => [
        ['buddy', o.now + (o.girl ? 0 : 4)],
        ['family', o.girl ? 7 : 6],
      ],
      sad: (o) => (o.now === 2 ? [['buddy2', o.girl ? 6 : 7]] : []),
    },
    grandma: { art: () => [['people1', 0]], sad: () => [['people1', 1]] },
    grandpa: { art: () => [['people2', 0]] },
    choi: { art: () => [['people1', 2]] },
    moms: { art: () => [['people1', 3]] },
    boss: { art: () => [['people1', 6]] },
    neighborDad: { art: () => [['people1', 7]] },
    doctor: { art: () => [['people2', 1]] },
    discipline: { art: () => [['people2', 2]] },
    nurse: { art: () => [['people2', 3]] },
    interviewer: { art: () => [['people2', 4]] },
    counselor: { art: () => [['people2', 5]] },
    consultant: { art: () => [['people2', 6]] },
    cook: { art: () => [['people2', 7]] },
    rival: { art: (o) => [['buddy2', (o.girl ? 0 : 2) + (o.now > 1 ? 1 : 0)]] },
    mate: { art: (o) => [['buddy2', o.girl ? 4 : 5]] },
  }
  const sad = new Set(['listen', 'tired', 'awkward', 'tears', 'upset'])
  // 새 표정 그림이 없을 때 부모가 쓸 얼굴. 중년 엄마의 옛 언짢은 그림은 화난 얼굴이라 위로하는 자리에 쓰지 않는다.
  const tones = {
    smile: ['', 0, 'family family family family'],
    listen: ['momdad1', 0, 'years family years years'],
    tired: ['momdad1', 4, 'years family years years'],
    awkward: ['momdad2', 0, 'family family family family'],
    tears: ['momdad2', 4, 'years family years years'],
    nag: ['momdad3', 0, 'years years years years'],
    call: ['momdad3', 4, 'family family family family'],
    upset: ['', 0, 'years years years years'],
    think: ['momdad4', 0, 'years family years years'],
    work: ['momdad4', 4, 'family family family family'],
  }
  function parentArt(o, mine, tone, atWork) {
    const i = (mine === o.mom ? 0 : 2) + (o.late ? 1 : 0)
    const [sheet, shift, olds] = tones[tone] || tones.smile
    const list = []
    if (atWork && (tone === 'smile' || !tones[tone])) list.push(['momdad4', i + 4])
    if (sheet) list.push([sheet, i + shift])
    const old = olds.split(' ')[i],
      grin = old === 'family'
    list.push([
      old,
      i,
      {
        lids: grin && tone === 'tired' ? 1 : 0,
        tear: tone === 'tears',
        sigh: grin && ['listen', 'tired', 'tears'].includes(tone),
        sweat: grin && tone === 'awkward',
      },
    ])
    return list
  }
  const homely = new Set(
    words(`living room roomDay desk kitchen kitchenNight door shutDoor dinner paper chat fridge screen
      elevator moving grandma carBack wayHome shadows umbrella playground river riverBike store snack
      lunchbox ward ruler drawer beach train airport moms bank pcRoom
      temple cathedral church restStop stars`),
  )
  // 책상 앞에서 조는 아이는 책을 펴 둔 채 눈이 감긴다.
  const seated = new Set(
    words('academy academyDesk liveClass studyCafe library classroom lab editRoom examRoom'),
  )
  function childArt(o, face, home, desk) {
    const row = o.girl ? 0 : 4,
      fresh = (sheet) => [sheet, o.now + row],
      old = (sheet, look) => [sheet, o.old + row, look],
      phone = (low) => (o.old > 1 ? [['phone', o.old - 2 + (o.girl ? 0 : 2) + (low ? 4 : 0)]] : []),
      // 스무 살이 교복을 입고 나오지 않게 한다. 집 옷 그림이 오기 전에는 후드 차림에서 얼굴만 바꾼다.
      casual = home || o.year >= 10
    const own = (look) => {
      const key = (o.girl ? 'g' : 'b') + o.old + look
      return casual && sewing[key] ? [['hood', key]] : []
    }
    switch (face) {
      case 'uneasy':
        return [fresh('uneasy'), ...own('worry'), old('quiet')]
      case 'sulky':
        return [fresh('sulky'), ...(o.year >= 10 ? [] : phone(true)), ...own('worry'), old('quiet')]
      case 'sleepy':
        if (desk) return [fresh('sleepy'), old('focus', { lids: 2 })]
        return [
          fresh('sleepy'),
          ...own('worry').map(([a, b]) => [a, b, { lids: 1 }]),
          old('quiet', { lids: 1 }),
        ]
      case 'giggle':
        return [fresh('giggle'), ...(o.year >= 10 ? own('laugh') : phone(false)), old('cheer')]
      case 'focus':
        return casual ? [fresh('homefocus'), ...own('focus'), old('focus')] : [old('focus')]
      case 'quiet':
        return [...own('worry'), old('quiet')]
      case 'tears':
        return [...own('worry'), old('quiet')].map(([a, b]) => [a, b, { tear: true }])
      case 'cheer':
        return [...own('laugh'), old('cheer')]
      case 'proud':
        return [fresh('proud'), ...own('laugh'), old('cheer')]
      case 'startled':
        return [fresh('startled'), ...own('worry'), old('quiet')]
      case 'shy':
        return [...(o.year >= 10 ? own('smile') : phone(false)), old('kids')].map(([a, b]) => [
          a,
          b,
          { blush: true },
        ])
      case 'school':
        // 아침 식탁처럼 집이어도 학교 갈 차림일 때가 있다.
        if (o.year < 10) return [old('kids')]
      // 재수생은 교복이 없으니 집 옷으로 이어진다.
      default:
        return casual ? [fresh('home'), ...own('smile'), old('kids')] : [old('kids')]
    }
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
    rival: 'child rival',
    mate: 'child mate',
    teacher: 'teacher child',
    teacherMe: 'teacher me',
    teacherM: 'teacherM me',
    tutor: 'tutor child',
    grandma: 'grandma child',
    grandmaMe: 'grandma me',
    grandpa: 'grandpa child',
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
    none: '',
    grad: 'grad',
    later: 'later',
    prayer: 'me',
  }
  const roleNames = {
    teacher: '선생님',
    teacherM: '담임 선생님',
    tutor: '과외 선생님',
    friend: '친구',
    crush: '좋아하는 아이',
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
    rival: '전교 일등',
    mate: '점심 짝',
  }
  // 아직 그림이 없는 사람의 얼굴. 26x26 도트로 머리, 옷, 소품을 겹쳐 그린다.
  // [바탕, 머리 모양, 머리 색, 옷 모양, 옷 색, 안쪽 색, 소품들]
  const cards = {
    grandma: ['#cfe3d4', 'perm', '#e4e0ea', 'cardigan', '#9a78bd', '#f6e6d2', 'flowers wrinkle blush smileEyes'],
    grandpa: ['#d8dcc4', 'hat', '#cfcbd6', 'cardigan', '#6f8a63', '#f3ead8', 'wrinkle whiteBrow'],
    choi: ['#f6dcc3', 'bob', '#4b2f38', 'suit', '#8f93a8', '#fffdf5', 'lips blush folder'],
    moms: ['#f3d6cf', 'long', '#7c4a35', 'suit', '#d9b98a', '#fbf3e6', 'shades lips'],
    boss: ['#cdd6e6', 'thin', '#6a6472', 'suit', '#3e4a78', '#fffdf5', 'tie brow wrinkle'],
    neighborDad: ['#cfe2ee', 'cap', '#3a2830', 'zip', '#a7abba', '#5f7fb0', 'stubble'],
    doctor: ['#d2ece6', 'bun', '#4b2f38', 'suit', '#fffdf5', '#7cc4b8', 'scope'],
    teacherM: ['#dfe6c8', 'short', '#3a2830', 'vest', '#5f7fa8', '#fffdf5', 'glasses lanyard'],
    nurse: ['#dff0dc', 'bun', '#6a4030', 'cardigan', '#8fcfae', '#fffdf5', 'blush'],
    discipline: ['#d6d3dc', 'short', '#2f2430', 'zip', '#8a8d9c', '#4a4f66', 'brow'],
    interviewer: ['#d5d3e2', 'bob', '#5b5260', 'suit', '#37304c', '#fffdf5', 'glasses flat'],
    counselor: ['#d9e4f0', 'short', '#4a3a3c', 'shirt', '#a9cbe8', '#8fb4d6', 'lanyard'],
    consultant: ['#efe0bd', 'slick', '#3a2830', 'suit', '#6b4f86', '#fffdf5', 'goldTie brow'],
    cook: ['#f8dcb8', 'scarf', '#5a4048', 'apron', '#fbf3e6', '#d9604f', 'blush wrinkle smileEyes'],
    rival: ['#d9e0f2', 'student', '#3a2830', 'uniform', '#d9c39a', '#fffdf5', 'glasses'],
    stranger: ['#d5d0de', 'short', '#8d86a0', 'shirt', '#8d86a0', '#8d86a0', 'shadow'],
    mate: ['#e2ddd6', 'student', '#4b332f', 'zip', '#a5a3b0', '#8a8896', 'blush'],
  }
  const faceShots = new Map()
  function cardFace(role, o, mood = '') {
    const key = [role, o.girl, mood].join()
    if (faceShots.has(key)) return faceShots.get(key)
    const [ground, hair, hue, coat, cloth, inner, more] = cards[role],
      has = new Set(words(more)),
      N = 26,
      map = Array.from({ length: N }, () => Array(N).fill('')),
      down = (col, k = 0.76) =>
        '#' +
        [1, 3, 5]
          .map((i) =>
            Math.round(parseInt(col.slice(i, i + 2), 16) * k)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
    const box = (x, y, w, h, col) => {
      for (let j = Math.max(0, y); j < Math.min(N, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(N, x + w); i++) map[j][i] = col
    }
    // 줄마다 [y, 왼쪽, 오른쪽]
    const rows = (text, col) =>
      words(text).forEach((row) => {
        const [y, l, r] = row.split(',').map(Number)
        box(l, y, r - l + 1, 1, col)
      })
    const skin = '#fdc69a',
      shade = '#e8a67c',
      dark = '#3a2230',
      low = down(hue)
    // 뒤에 오는 머리
    if (hair === 'long') rows('5,6,19 6,5,20 7,4,21 8,4,21', hue), box(4, 9, 18, 13, low)
    if (hair === 'bob') rows('5,6,19 6,5,20 7,5,20', hue), box(5, 8, 16, 10, low)
    if (hair === 'student' && o.girl) box(5, 8, 16, 14, low)
    // 어깨와 옷
    rows('20,6,19 21,4,21 22,3,22 23,2,23 24,2,23 25,2,23', cloth)
    rows('21,18,21 22,19,22 23,20,23 24,20,23 25,20,23', down(cloth, 0.86))
    box(11, 17, 4, 4, shade)
    if (coat === 'suit' || coat === 'cardigan')
      rows('20,10,15 21,10,15 22,11,14 23,11,14 24,12,13 25,12,13', inner)
    if (coat === 'suit')
      rows('21,9,9 22,10,10 23,10,10 24,11,11 21,16,16 22,15,15 23,15,15 24,14,14', down(cloth, 0.7))
    if (coat === 'cardigan') rows('23,12,13 25,12,13', down(cloth, 0.7))
    if (coat === 'zip') rows('20,9,16 21,10,15', inner), box(12, 22, 2, 4, down(cloth, 0.7))
    if (coat === 'vest' || coat === 'uniform') {
      rows('20,8,17 21,8,17 22,9,16 23,10,15 24,11,14', inner)
      box(2, 23, 3, 3, inner)
      box(21, 23, 3, 3, down(inner, 0.88))
    }
    if (coat === 'uniform') box(12, 21, 2, 4, '#3e4a78')
    if (coat === 'shirt') rows('20,9,11 20,14,16 21,10,11 21,14,15', '#fffdf5')
    if (coat === 'apron') box(8, 21, 10, 5, inner), box(8, 20, 2, 2, inner), box(16, 20, 2, 2, inner)
    if (has.has('flowers'))
      for (const [x, y] of [
        [5, 23],
        [8, 24],
        [18, 23],
        [21, 24],
      ])
        box(x, y, 1, 1, '#ffd35c'), box(x + 1, y, 1, 1, '#ffc2d6'), box(x, y + 1, 1, 1, '#ffc2d6')
    if (has.has('tie')) {
      box(12, 21, 2, 1, '#a12c3a')
      box(12, 22, 2, 4, '#d9503f')
      box(13, 23, 1, 3, '#a12c3a')
    }
    if (has.has('goldTie')) box(12, 21, 2, 5, '#e8b23f'), box(13, 23, 1, 3, '#b07d22')
    if (has.has('lanyard')) {
      rows('21,9,9 22,10,10 23,11,11 21,16,16 22,15,15 23,14,14', '#d9503f')
      box(11, 24, 4, 2, '#fff')
    }
    if (has.has('scope')) {
      rows('21,9,9 22,9,9 23,9,9 21,16,16 22,16,16 23,16,16 24,16,16', '#4a5670')
      box(8, 24, 3, 2, '#c4cede')
    }
    if (has.has('folder')) box(3, 23, 8, 3, '#e8925a'), box(3, 23, 8, 1, '#ffc48a')
    // 얼굴
    rows('6,8,17 7,7,18 16,8,17 17,9,16', skin)
    box(7, 8, 12, 8, skin)
    box(17, 9, 2, 6, '#f5b588')
    rows('16,14,17 17,11,16', shade)
    if (!['long', 'bob'].includes(hair) && !(hair === 'student' && o.girl))
      box(6, 11, 1, 3, shade), box(19, 11, 1, 3, shade)
    // 앞머리
    if (hair === 'perm') {
      rows('3,9,11 3,14,16 4,7,18 5,5,20 6,5,20 7,4,21', hue)
      rows('8,4,8 8,16,21 9,4,6 9,19,21 10,4,6 10,19,21 11,4,5 11,20,21 12,5,5 12,20,20', hue)
      for (const [x, y] of [
        [7, 5],
        [11, 5],
        [15, 5],
        [18, 6],
        [9, 7],
        [13, 7],
        [5, 8],
        [20, 9],
        [5, 11],
        [17, 8],
      ])
        box(x, y, 1, 1, low), box(x + 1, y + 1, 1, 1, low)
    }
    if (hair === 'long' || hair === 'bob') {
      rows('3,9,16 4,7,18 5,6,19 6,5,20 7,5,20', hue)
      rows('8,5,11 8,17,20 9,5,9 9,18,20 10,5,7 10,19,20', hue)
      box(5, 11, 2, hair === 'long' ? 10 : 6, hue)
      box(19, 11, 2, hair === 'long' ? 10 : 6, low)
      rows('5,9,13 6,8,10', lift(hue))
    }
    if (hair === 'bun') {
      rows('1,11,15 2,10,16 3,9,16 4,7,18 5,6,19 6,6,19 7,6,19', hue)
      rows('8,6,9 8,16,19 9,6,7 9,18,19 10,6,6 10,19,19', hue)
      rows('2,14,16 3,10,15', low)
      rows('5,9,13', lift(hue))
    }
    if (hair === 'short' || hair === 'student') {
      rows('3,9,16 4,7,18 5,6,19 6,6,19 7,6,19', hue)
      rows('8,6,8 8,10,12 8,15,19 9,6,7 9,18,19 10,6,6 10,19,19', hue)
      rows('5,9,13 6,8,9', lift(hue))
      if (hair === 'student' && o.girl) box(5, 9, 2, 11, hue), box(19, 9, 2, 11, low), rows('8,7,18', hue)
    }
    if (hair === 'slick') {
      rows('3,8,17 4,7,18 5,6,19 6,6,19 7,6,8 7,17,19 8,6,6 8,19,19 9,6,6 9,19,19', hue)
      rows('4,9,16 6,9,16', lift(hue))
    }
    if (hair === 'thin') {
      rows('5,8,17 4,9,16', skin)
      rows(
        '3,10,15 4,8,10 4,15,17 5,7,8 5,17,18 6,6,7 6,18,19 7,6,6 7,19,19 8,6,6 8,19,19 9,6,6 9,19,19',
        hue,
      )
      rows('4,11,14', low)
    }
    if (hair === 'hat') {
      rows('8,6,7 8,18,19 9,6,6 9,19,19 10,6,6 10,19,19', hue)
      rows('1,9,16 2,8,17 3,8,17 4,8,17', '#8a6a52')
      rows('5,8,17', '#4a3540')
      rows('6,4,21 7,5,20', '#6e5342')
      rows('2,9,12', '#ab8867')
    }
    if (hair === 'cap') {
      rows('8,6,7 8,18,19 9,6,6 9,19,19', hue)
      rows('2,9,16 3,7,18 4,6,19 5,6,19', '#4a78c0')
      rows('3,9,12', '#7fa8e2')
      rows('6,5,20 7,7,18', '#2f5596')
    }
    if (hair === 'scarf') {
      rows('7,6,8 7,17,19 8,6,6 8,19,19 9,6,6 9,19,19', hue)
      rows('2,9,16 3,7,18 4,6,19 5,6,19 6,6,19', '#d9503f')
      for (const x of [8, 12, 16]) box(x, 4, 1, 1, '#fff4d5'), box(x + 2, 5, 1, 1, '#fff4d5')
      rows('6,6,19', '#a83a35')
    }
    if (has.has('shades')) {
      box(7, 4, 5, 3, dark), box(14, 4, 5, 3, dark), box(12, 4, 2, 1, dark)
      box(8, 4, 2, 1, '#8f7fb8'), box(15, 4, 2, 1, '#8f7fb8')
    }
    // 눈썹, 눈, 입
    const worried = mood === 'sad',
      brow = has.has('whiteBrow') ? '#f1eef4' : has.has('brow') ? '#2a1b28' : down(hue, 0.7),
      eye = (x) => {
        if (has.has('smileEyes') && !worried) {
          box(x, 12, 1, 1, dark), box(x + 1, 11, 1, 1, dark), box(x + 2, 12, 1, 1, dark)
          return
        }
        box(x + 1, 11, 1, 3, dark), box(x + 2, 11, 1, 3, dark), box(x + 1, 11, 1, 1, '#fff')
      }
    if (worried) rows('9,10,10 10,8,9 9,15,15 10,16,17', brow)
    else if (has.has('brow')) rows('9,8,10 9,15,17 10,10,10 10,15,15', brow)
    else rows('9,8,10 9,15,17', brow)
    eye(8), eye(15)
    if (has.has('glasses'))
      for (const x of [7, 14]) {
        box(x, 10, 5, 1, '#5a4a66'), box(x, 14, 5, 1, '#5a4a66')
        box(x, 10, 1, 5, '#5a4a66'), box(x + 4, 10, 1, 5, '#5a4a66')
      }
    if (has.has('glasses')) box(12, 11, 2, 1, '#5a4a66')
    box(13, 13, 1, 1, shade)
    if (has.has('blush') || role === 'moms') box(7, 14, 2, 1, '#ff9f98'), box(17, 14, 2, 1, '#ff9f98')
    if (has.has('wrinkle')) {
      box(7, 13, 1, 1, shade)
      box(18, 13, 1, 1, '#d98f68')
      box(9, 15, 1, 1, shade)
      box(16, 15, 1, 1, shade)
    }
    if (has.has('stubble'))
      for (const x of [9, 11, 13, 15])
        box(x, 17, 1, 1, '#b98a78'), box(x + 1, 16, 1, 1, '#cf9c80')
    const lip = has.has('lips') ? '#d4474f' : '#a8505a'
    if (worried) rows('15,11,14', lip), rows('16,10,10 16,15,15', lip)
    else if (has.has('flat')) rows('15,11,14', lip)
    else rows('15,11,14', lip), rows('14,10,10 14,15,15', lip)
    // 누군지 모르는 사람은 얼굴 없이 그림자만 보인다.
    if (has.has('shadow')) for (const row of map) row.forEach((v, i) => v && (row[i] = '#8d86a0'))
    // 바깥 테두리와 바탕
    const c = sheetOf(N, N),
      g = c.getContext('2d')
    g.fillStyle = ground
    g.fillRect(0, 0, N, N)
    g.fillStyle = '#ffffff59'
    g.fillRect(0, 0, N, 9)
    g.fillStyle = '#ffffff40'
    g.fillRect(0, 9, N, 5)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const near = [map[y - 1]?.[x], map[y + 1]?.[x], map[y][x - 1], map[y][x + 1]].some(Boolean)
        const col = map[y][x] || (near ? INK : '')
        if (!col) continue
        g.fillStyle = col
        g.fillRect(x, y, 1, 1)
      }
    faceShots.set(key, c)
    return c
  }
  // 머리카락에 얹는 밝은 결
  const lift = (col) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.min(255, Math.round(parseInt(col.slice(i, i + 2), 16) * 1.25 + 14))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  const schoolish = new Set(
    words(`street academy academyDesk carsNight liveClass studyCafe library subway busStop gate classroom
      meeting hallway lab field club cafeteria nurse gym hall counsel tripBus editRoom examRoom
      interviewRoom bootcamp`),
  )
  const homelyNo = new Set([0, 1, 6, 7, 9, 10, 14, 16, 18, 19, 20, 21, 31, 32, 34])
  const oldMood = {
    quiet: 'quiet',
    worry: 'quiet',
    cheer: 'cheer',
    phone: 'giggle',
    focus: 'focus',
    shy: 'shy',
    crossed: 'sulky',
  }
  const usable = ([sheet, idx]) =>
    sheet === 'hood' ? listed(sewing[idx][0]) && listed(sewing[idx][5]) : listed(sheet)
  const ready = ([sheet, idx]) =>
    sheet === 'hood' ? inHand.has(sewing[idx][0]) && inHand.has(sewing[idx][5]) : inHand.has(sheet)
  const sheetsOf = ([sheet, idx]) => (sheet === 'hood' ? [sewing[idx][0], sewing[idx][5]] : [sheet])
  function artOf(role, t, o, tone) {
    const home = homely.has(t.key) || homelyNo.has(t.key)
    if (role === 'child') return childArt(o, t.face, home, seated.has(t.key))
    if (role === 'me' || role === 'partner') return parentArt(o, role === 'me', tone, t.key === 'office')
    if (role === 'grad') return [['years', o.girl ? 4 : 6]]
    if (role === 'later') {
      const own = t.job == null ? [] : [['grown', (o.girl ? 0 : 4) + t.job]]
      return [...own, ['years', o.girl ? 5 : 7]]
    }
    const row = people[role]
    if (!row) return []
    return [...(row.sad && sad.has(tone) ? row.sad(o) : []), ...row.art(o)]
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
          // 그림이 아직 없는 사람은 얼굴 카드로 나온다.
          card: cards[role] && { name: t.names?.[role] || roleNames[role], mood: sad.has(tone) ? 'sad' : '' },
        }
      })
      .filter((a) => a.art.length || a.card)
    // 전화 건 사람은 곁에 서 있지 않다. 이름을 단 얼굴 카드로 바꾼다.
    if (t.caller) {
      const card = { name: t.caller.name, mood: sad.has(t.tone) ? 'sad' : '', phone: true },
        there = cast.find((a) => a.role === t.caller.role)
      for (const a of cast) a.front = false
      if (there) Object.assign(there, { mug: there.art, art: [], card, front: true })
      else if (cast.length === 1) {
        const mug = artOf(t.caller.role, { ...t, face: t.face }, o, t.tone).filter(usable)
        cast.push({ role: t.caller.role, mug, art: [], card, front: true })
      } else cast.at(-1).front = true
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
        a.front = kid || a.front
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
  const eyeLine = { 10: 0.6, 14: 0.5, 17: 0.5, 29: 0.3, 31: 0.45 }
  const drop = (spot) =>
    seen.h > H - 4 ? 0 : seen.y - (H - seen.h) * ((!spot.fresh && eyeLine[spot.no]) || 0.4)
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
  // 그림을 부르는 순서를 정한다. 지금 화면에 서는 것부터 부른다.
  function wanted(t) {
    const o = t.facts,
      spot = findPlace(t.key, o)
    const names = spot.art && listed(spot.art[0]) ? [spot.art[0]] : [bgName(spot.no)]
    for (const a of makeCast(t, o))
      names.push(...[...a.art.slice(0, 1), ...(a.mug || []).slice(0, 1)].flatMap(sheetsOf))
    return [...new Set(names)]
  }
  // 온몸 그림이 어울리지 않는 자리다. 책상이나 종이를 크게 잡은 그림과 차 안.
  const closeUp = new Set(
    words(`desk paper chat fridge screen dinner lunchbox drawer ruler shutDoor carBack carFront wayHome
      tripBus`),
  )
  // 부모의 온몸 그림에는 걷기, 통화, 졸기뿐이다. 그 밖의 몸짓은 표정이 보이는 상반신이 낫다.
  function fitsSmall(t, spot, cast) {
    if (!t.run || t.act === 'ride' || closeUp.has(t.key) || (!spot.fresh && [7, 10].includes(spot.no)))
      return false
    const roles = cast.map((a) => a.role)
    if (roles.some((r) => !['child', 'me', 'partner'].includes(r))) return false
    if (!roles.includes('child')) return ['walk', 'phone', 'doze', 'sleep'].includes(t.act)
    return roles.length === 1 || t.act === 'walk'
  }
  function perform(t) {
    const o = t.facts,
      spot = findPlace(t.key, o),
      now = clock(),
      last = play
    const mark = [
      t.run ? 'run' : 'scene',
      t.key,
      t.who,
      t.face,
      t.tone,
      t.act,
      t.emote,
      t.light,
      t.caller?.name,
      o.turn,
    ].join('/')
    // 같은 장면을 다시 부르면 처음부터 다시 움직이지 않는다.
    if (last && last.mark === mark && !t.alarm) {
      last.tableau = t
      return
    }
    const same = last && last.spot.key === spot.key && last.sky === (t.light || '')
    if (last && !quietMotion && !document.hidden) keepOld(now, same ? 130 : t.run ? 220 : 320)
    lookAgain()
    const cast = makeCast(t, o),
      before = new Map(same ? last.cast.map((a) => [a.role, a]) : [])
    const wait = t.big ? 1050 : same ? 0 : 90
    for (const a of cast) {
      const b = before.get(a.role)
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
      act: t.act || '',
      emote: t.emote || '',
      run: !!t.run,
      small: fitsSmall(t, spot, cast),
      big: t.big ? now : 0,
      // 화면이 알림판을 이미 띄웠으면 무대에서 같은 소리를 두 번 내지 않는다.
      alarm: t.alarm && signs[t.alarm] && !document.querySelector('.fl-alarm') ? now : 0,
      sign: signs[t.alarm],
      born: now,
      still: quietMotion || t.still,
    }
    // 지금 필요한 얼굴은 바로 부르고, 대신할 얼굴은 줄에 세운다.
    const heads = (a) => (a.mug ? a.mug : a.art)
    for (const a of cast) heads(a).slice(0, 1).flatMap(sheetsOf).forEach((name) => fetchArt(name, true))
    later(cast.flatMap((a) => heads(a).flatMap(sheetsOf)))
    draw(now)
    due = 0
    wake()
    warmUp()
  }
  // 색을 옮긴 배경은 만드는 데 시간이 걸린다. 자주 가는 곳은 쉬는 틈에 한 장씩 미리 만들어 장면이 끊기지 않게 한다.
  let chores = [],
    warmed = '',
    resting = 0
  function warmUp() {
    const { term, o } = play
    if (warmed !== term) {
      warmed = term
      const have = (no, job) => () => inHand.has(bgName(no)) && job(no),
        green = (no) => have(no, () => seasonal(no, term)),
        dark = (no) => have(no, () => evening(no, term)),
        own = (key) => !places[key][2] || !listed(places[key][2].split(':')[0])
      chores = [
        o.month > 11 || o.month < 3 ? null : green(0),
        green(21),
        own('kitchenNight') && dark(21),
        own('door') && sketches.door,
        green(2),
        own('shutDoor') && sketches.shutDoor,
        have(33, noonOf),
        green(16),
        own('studyCafe') && dark(15),
        own('roomDay') && have(1, noonOf),
        own('elevator') && sketches.elevator,
        ...[28, 6, 13, 15, 30, 5, 34].map(green),
      ].filter(Boolean)
    }
    if (!resting && chores.length)
      resting = whenIdle(() => {
        resting = 0
        chores.shift()?.()
        if (chores.length) warmUp()
      })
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
  // 어른 표정을 적지 않은 장면. 시무룩한 아이 옆에서 부모가 활짝 웃지 않게 한다.
  const mirror = { uneasy: 'listen', quiet: 'listen', startled: 'listen', sulky: 'listen', sleepy: 'listen' }
  const alone = { ...mirror, sulky: 'upset', sleepy: 'tired', focus: 'work' }
  const actTone = { down: 'tired', doze: 'tired', sleep: 'tired', phone: 'call', write: 'work' }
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
  // 날짜가 저절로 흐르는 화면. beat.act 는 몸짓이고, 하루 줄을 통째로 넘기면 beat.run 을 몸짓으로 읽는다.
  function setRun(s, beat = {}) {
    const act = motions.has(beat.run) ? beat.run : motions.has(beat.act) ? beat.act : 'walk'
    const kind = String(beat.run ? beat.act : '').split('-')
    const who =
      beat.who && beat.who !== 'child'
        ? beat.who
        : { me: 'meOnly', money: 'meOnly', partner: 'partnerOnly' }[kind[0]]
    const errand = kind[0] === 'ride' && kind[1] === 'bus' ? 'busStop' : errands[kind[0]]
    stageUp(
      s,
      { ...beat, place: beat.place || errand || 'living', who: who || beat.who || 'child' },
      {
        run: true,
        act,
        face: beat.face || actFace[act] || '',
        emote: beat.emote || { doze: 'zzz', sleep: 'zzz' }[act] || '',
        big: false,
        alarm: '',
      },
    )
  }
  // 전화 건 사람의 이름(‘할머니’, ‘최 실장’, 아이 이름)으로 배역을 찾는다. 모르는 사람은 그림자 얼굴이다.
  function callerOf(s, name) {
    if (!name) return null
    const say = (text) => (s?.family && typeof tell === 'function' ? tell(s, text) : text),
      other = typeof parents === 'function' && s?.family ? parents(s)[1] : ''
    const role =
      { 할머니: 'grandma', 할아버지: 'grandpa', '박 부장': 'boss', '학원 선생님': 'tutor' }[name] ||
      (name === s?.name || name === say('{아이}') ? 'child' : '') ||
      (name === say('{친구}') || name === say('{친구이름}') ? 'friend' : '') ||
      (name === say('{이웃} 엄마') ? 'moms' : '') ||
      (name === other || name === say('{짝}') ? 'partner' : '') ||
      (/실장/.test(name) ? 'choi' : /담임/.test(name) ? 'teacher' : /보건/.test(name) ? 'nurse' : 'stranger')
    return { name, role }
  }
  // 어른이 된 아이의 일터와 옷(grown 의 칸). 두 그림이 들어오면 저절로 바뀐다.
  const jobs = {
    hospital: [1, 0],
    clinic: [0, 0],
    pharmacy: [0, 0],
    lab: [2, 0],
    hall: [4, 2],
    snack: [5, 3],
    store: [5, 3],
    kitchen: [0, 3],
    office: [6, 1],
    bank: [0, 1],
    classroom: [0, 1],
    editRoom: [7, 2],
    river: [8, 2],
    field: [9, 2],
    gym: [9, 2],
  }
  function stageUp(s, scene, how) {
    const o = facts(s, scene.turn),
      work = scene.who === 'later' && jobs[scene.place],
      named = findPlace(scene.place, o),
      spot = work?.[0] && listed('works') ? findPlace('works:' + work[0], o) : named
    const who = scene.who || (schoolish.has(named.key) ? 'child' : 'me')
    tableau = {
      ...how,
      key: spot.key,
      who,
      tone:
        scene.tone || (scene.upset ? 'upset' : toneFor(oldWho[who] || who, scene.face || how.face, how.act)),
      speaker: scene.speaker || '',
      caller: callerOf(s, scene.caller),
      names: s?.family && typeof tell === 'function' ? { moms: tell(s, '{이웃} 엄마') } : {},
      light: scene.light || '',
      still: !!scene.still,
      job: scene.job ?? work?.[1],
      facts: o,
    }
    const label = document.querySelector('#location')
    if (label) label.textContent = scene.tag || placeName(named.key, s)
    board.setAttribute('aria-label', describe(tableau, o, s))
    perform(tableau)
    followRoad(s)
  }

  // ── 날씨와 작은 움직임 ────────────────────────────────
  function weatherOf(spot, o, light) {
    if (light === 'rain' || light === 'snow') return light
    if (/^(carsNight|umbrella)$/.test(spot.key)) return 'rain'
    const term = termOf(o.month),
      open = outside.has(spot.no)
    if (spot.art && inHand.has(spot.art[0])) return ''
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
  const openAir = /^(carsNight|umbrella|shadows|busStop|gate|dawn|graduation|dorm|univSpring|regions:\d+)$/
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
  const minis = {
    walk: [0, 1],
    write: [2],
    doze: [3],
    sleep: [4],
    cheer: [5],
    phone: [6],
    down: [7],
    talk: [0],
    rest: [6],
  }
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
    else if (!p.still) lids = Math.max(lids, blink(now, a.seed))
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
  // 새 그림이 오기 전까지 할머니, 최 실장, 박 부장 같은 사람은 이름을 단 얼굴 카드로 무대에 나온다.
  function drawCard(a, now, p, age) {
    const px = Math.max(5, Math.floor(Math.min(seen.h * 0.6, 246) / 26)),
      face = 26 * px,
      rim = px * 2 - 2,
      w = face + rim * 2,
      // 작은 화면에서도 이름이 읽히게 글자는 화면에 보이는 크기로 맞춘다.
      type = Math.round(clamp(14 / seen.k, 30, 46)),
      tab = Math.round(type * 1.5),
      h = w + Math.round(tab * 0.55)
    pen.font = `700 ${type}px Gal, sans-serif`
    const label = Math.max(w * 0.7, pen.measureText(a.card.name).width + type * 1.1),
      come = p.still ? 1 : ease(age / 340),
      side = a.flip ? 1 : -1
    const mid = clamp(
        seen.x + (a.x / W) * seen.w,
        seen.x + Math.max(w, label) / 2 + 24,
        seen.x + seen.w - Math.max(w, label) / 2 - 24,
      ),
      x = Math.round(mid - w / 2 + (1 - come) * 90 * side),
      roof = topAt(mid - w / 2, mid + w / 2) + 12,
      bob = p.still ? 0 : Math.round(Math.sin(now / 620 + a.seed) * 3),
      y = Math.round(Math.min(Math.max(roof, seen.y + (seen.h - h) / 2), seen.y + seen.h - h - 6)) + bob
    const slab = (g, col) => {
      dot(x - g, y + px - g, w + g * 2, w - px * 2 + g * 2, col)
      dot(x + px - g, y - g, w - px * 2 + g * 2, w + g * 2, col)
    }
    pen.save()
    pen.globalAlpha = clamp(age / 160)
    pen.fillStyle = '#1d12304d'
    pen.fillRect(x + 6, y + 14, w + 8, w + 4)
    slab(px, INK)
    slab(0, a.front ? '#fffdf5' : '#e6dcea')
    const own = a.mug?.find(ready)
    if (own) {
      const [sx, sy, side] = headBox(own)
      dot(x + rim, y + rim, face, face, '#e9d3c0')
      pen.imageSmoothingEnabled = true
      const mug = bake(own[0], own[1], own[2] || {})
      pen.drawImage(mug, PADX + sx, sy, side, side, x + rim, y + rim, face, face)
    } else {
      pen.imageSmoothingEnabled = false
      const face26 = cardFace(cards[a.role] ? a.role : 'stranger', p.o, a.card.mood)
      pen.drawImage(face26, x + rim, y + rim, face, face)
    }
    if (a.card.phone) {
      // 전화로 하는 말이라는 표시
      const s = Math.max(3, px - 4),
        at = side < 0 ? x - s * 6 : x + w - s * 10,
        ring = !p.still && now % 1500 < 420 ? Math.round(Math.sin(now / 26) * 3) : 0
      icons.phone.rows.forEach((row, j) => {
        for (let i = 0; i < 16; i++)
          if (row[i] !== '.') dot(at + i * s + ring, y - s * 5 + j * s, s, s, inks[row[i]])
      })
    }
    const tx = Math.round(x + w / 2 - label / 2),
      ty = y + h - tab
    dot(tx - px, ty, label + px * 2, tab, INK)
    dot(tx, ty - px, label, tab + px * 2, INK)
    dot(tx, ty, label, tab, '#57418f')
    dot(tx, ty, label, Math.max(3, px - 3), '#7a63b8')
    pen.fillStyle = '#ffe9a8'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(a.card.name, Math.round(x + w / 2), ty + tab / 2 + 3)
    // 말하는 사람에게는 말풍선이 붙는다.
    if (a.front && !p.run) {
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
  // 온몸이 보이는 작은 그림이 있으면 그것으로 걷고 앉고 존다.
  const miniSheet = (role, o) =>
    role === 'child' ? `mini-${o.girl ? 'girl' : 'boy'}${o.now > 1 ? 3 : o.now + 1}` : 'mini-parents'
  function miniOf(a, p) {
    if (!p.small) return null
    const kid = a.role === 'child',
      sheet = miniSheet(a.role, p.o),
      all = p.cast.map((b) => miniSheet(b.role, p.o))
    // 한 사람 것만 들어왔으면 큰 사람과 작은 사람이 섞이지 않게 모두 상반신으로 둔다.
    if (!all.every(listed)) return null
    if (!all.every((name) => inHand.has(name))) {
      all.forEach((name) => fetchArt(name, true))
      return null
    }
    const mom = (a.role === 'me') === p.o.mom
    return { sheet, row: kid ? 0 : mom ? 0 : 4, kid }
  }
  function drawMini(a, mini, now, p, i) {
    const pic = gallery[mini.sheet],
      cw = pic.naturalWidth / 4,
      ch = pic.naturalHeight / 2,
      t = (now - p.born) / 1000
    const halt = p.still || (halted() && p.act === 'walk')
    let frame = 0,
      x = seen.x + seen.w * 0.375 + i * 230,
      y = 0,
      flip = false,
      lean = 0
    if (mini.kid) {
      const set = minis[p.act] || minis.walk
      frame = set[halt ? 0 : Math.floor(t * 5) % set.length]
    } else frame = { phone: 2, sleep: 3, doze: 3 }[p.act] ?? (halt ? 0 : Math.floor(t * 5) % 2)
    if (p.act === 'walk' && !p.still) {
      // 화면을 가로질러 걷다가 끝에서 돌아선다.
      const span = seen.w * 0.57,
        far = (t * 104) % (span * 2)
      flip = far > span
      x = seen.x + seen.w * 0.19 + i * 150 + (flip ? span * 2 - far : far)
      y = frame ? -5 : 0
    } else if (p.act === 'cheer' && !halt) y = -Math.abs(Math.sin(t * 6)) * 34
    else if (p.act === 'doze' && !halt) lean = Math.sin(t * 1.4) * 3
    else if (p.act === 'write' && !halt) lean = Math.sin(t * 19) * 0.8
    else if (!halt) y = Math.sin(t * 1.9) * 1.6
    const size = Math.min(mini.kid ? [330, 360, 385][Math.min(p.o.now, 2)] : 400, seen.h * 0.94),
      ground = seen.y + seen.h - 22,
      floor = ground + (20 / CELL) * size
    const cell = frame + mini.row
    pen.fillStyle = '#1d123059'
    pen.beginPath()
    pen.ellipse(x, ground - 2, size * 0.2 * (1 + y / 160), 9, 0, 0, 7)
    pen.fill()
    pen.save()
    pen.translate(x, floor + y)
    if (flip) pen.scale(-1, 1)
    pen.imageSmoothingEnabled = true
    pen.drawImage(
      pic,
      (cell % 4) * cw + 2,
      Math.floor(cell / 4) * ch + 2,
      cw - 4,
      ch - 4,
      -size / 2 + lean,
      -size,
      size,
      size,
    )
    pen.restore()
    const m = sizeUp(mini.sheet, cell) || { top: CELL * 0.26, mid: CELL / 2 },
      dir = flip ? -1 : 1
    const crown = floor + y - size * (1 - m.top / CELL),
      face = x + (m.mid / CELL - 0.5) * size * dir
    return { x, k: 0.55, f: null, dir, crown, face, age: now - p.born, small: true }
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
      far = (at.small ? 74 : 150) * at.k * (at.small ? 1 : 1.18)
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
      drawMark('땀', x, top + 74 * at.k * 1.6 + slide * 56, 6, {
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
      x = clamp(hx + at.dir * (far + 38), seen.x + w / 2 + 16, seen.x + seen.w - w / 2 - 16),
      y =
        Math.max(top + 12, seen.y + Math.min(92, seen.h * 0.24), topAt(x - w / 2, x + w / 2) + h / 2 + 16) +
        bob
    pen.save()
    pen.translate(x, y + h / 2)
    pen.scale(pop, pop)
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
    const walking =
      p.run && !p.still && (p.act === 'walk' || p.act === 'ride') && !p.cast.some((a) => miniOf(a, p))
    const down = drop(spot)
    // 얼굴 없는 장면은 그림 하나로 말한다. 그 위에 사람을 세우지 않는다.
    const alone =
      !p.cast.length ||
      (spot.fresh && spot.sheet.startsWith('moments') && !(spot.sheet === 'moments3' && spot.cell > 6))
    let zoom = 1,
      slide = 0.5
    if (reveal < 1e5) zoom = 1.03 + 0.05 * ease(reveal / 2600)
    // 사람이 없는 장면은 그림이 멈춰 보이지 않게 아주 천천히 다가간다.
    else if (alone && !p.still) zoom = 1.01 + 0.06 * ease(age / 11000)
    else if (walking) {
      zoom = 1.12
      slide = 0.5 + 0.5 * Math.sin((age / 1000) * (p.act === 'ride' ? 0.5 : 0.28) - Math.PI / 2)
    }
    if (pic) {
      pen.imageSmoothingEnabled = zoom !== 1
      for (const y of down ? [0, down] : [0])
        pen.drawImage(pic, -W * (zoom - 1) * slide, y - H * (zoom - 1) * 0.6, W * zoom, H * zoom)
    } else {
      pen.fillStyle = slope(pen, '#3d3764', '#7d6590', '#c9908c')
      pen.fillRect(0, 0, W, H)
    }
    pen.save()
    pen.translate(0, down)
    drawWeather(p.weather, p.still ? 4000 : now, spot)
    if (!p.still) drawSteam(now, spot)
    pen.restore()
    if (spot.key === 'chat' && !spot.fresh && p.cast.length < 2) drawPhone(now, p)
    let lead = null
    for (const [i, a] of alone ? [] : p.cast.entries()) {
      const mini = miniOf(a, p)
      const at = mini ? drawMini(a, mini, now, p, i) : drawActor(a, now, p, spot)
      if (at && (a.role === 'child' || !lead)) lead = at
    }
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
    // 장소 그림이 새로 오면 미리 칠해 둘 것을 다시 센다.
    warmed = ''
    develop()
    if (!play) return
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
      due = now + (busy ? 26 : play.run ? 60 : 78)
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
    css.textContent =
      '.photo>i{display:block;width:max(100cqw,177.8cqh);height:max(100cqh,56.25cqw);' +
      'margin:calc(50cqh - max(50cqh,28.13cqw)) 0 0 calc(50cqw - max(50cqw,88.9cqh));' +
      'background-repeat:no-repeat;image-rendering:auto}'
    document.head.append(css)
  }
  // 무대에서 고쳐 그리는 곳(불 켠 밤의 방, 철 따라 칠한 나무, 코드로 그린 곳)은 그 모습을 작게 떠서 사진으로 쓴다.
  // 화면이 멈칫하지 않게 쉬는 틈에 한 장씩 뜨고, 주소는 CSS 변수에 담아 문서 전체가 나눠 쓴다.
  const prints = new Map(),
    darkroom = [],
    whenIdle = (f) => window.requestIdleCallback?.(f, { timeout: 500 }) || setTimeout(f, 30)
  let developing = 0
  function printVar(spot, term) {
    const key = [spot.no, spot.draw, spot.noon, spot.patch, spot.wash, spot.shot, term].join('|')
    if (!prints.has(key)) {
      prints.set(key, '--print' + prints.size)
      darkroom.push([prints.get(key), spot, term])
      develop()
    }
    return prints.get(key)
  }
  function develop() {
    developing ||= whenIdle(() => {
      developing = 0
      // 바탕 그림이 아직 안 온 것은 도착할 때 다시 뜬다.
      const i = darkroom.findIndex(([, spot]) => sketches[spot.draw] || inHand.has(bgName(spot.no)))
      if (i < 0) return
      const [[name, spot, term]] = darkroom.splice(i, 1)
      try {
        const c = sheetOf(CW, CH),
          g = c.getContext('2d'),
          real = settle({ ...spot, art: null })
        g.imageSmoothingQuality = 'high'
        g.drawImage(paintBack(real, term, real.wash || ''), 0, 0, CW, CH)
        const root = document.documentElement.style
        root.setProperty(name, `url(${c.toDataURL('image/jpeg', 0.9)})`)
        root.setProperty(name + 's', '100% 100%')
        root.setProperty(name + 'p', '0 0')
        root.setProperty(name + 'b', 'normal')
      } catch {
        // 파일을 바로 연 화면에서는 그림을 떠낼 수 없다. 색만 누른 지금 그림으로 둔다.
      }
      develop()
    })
  }
  const shades = {
    dawn: 'linear-gradient(#8f97d6,#eab0a0)',
    lamp: 'linear-gradient(#c99a8a,#8d6f96)',
    night: 'linear-gradient(#8487cf,#a58ec6)',
  }
  // 장소 그림을 배경으로 까는 CSS. 새 그림이 있으면 위에 얹고, 받는 동안에는 지금 그림이 보인다.
  function photoCss(place, s) {
    const o = typeof s === 'number' ? facts(null, s) : facts(s),
      spot = findPlace(place, o),
      // 언제 찍은 사진인지 모르면 두 달뿐인 벚꽃 대신 초록을 보여 준다.
      term = s != null ? termOf(o.month) : homeTerm[spot.no] === 'spring' ? 'summer' : ''
    const layers = [[sharedUrl(bgName(spot.no)), ...cropBox(3, 3, spot.no % 9, placePart(spot.shot))]]
    if (spot.art && listed(spot.art[0])) {
      const [sheet, cell] = spot.art
      later([sheet])
      layers.unshift([sharedUrl(sheet), ...cropBox(3, 3, cell, placePart(wholeOf(sheet)))])
      return stack(inHand.has(sheet) ? layers.slice(0, 1) : layers)
    }
    const grown = homeTerm[spot.no] !== term && (leaves[spot.no] || []).some((r) => r.to[term])
    if (!spot.draw && !spot.noon && !spot.wash && !spot.patch && !grown) return stack(layers)
    if (spot.wash) layers.unshift([shades[spot.wash], '100% 100%', '0 0'])
    const v = printVar(spot, grown ? term : ''),
      pick = (i) => layers.map((l) => l[i]).join(',')
    return (
      `background-image:var(${v},${pick(0)});background-size:var(${v}s,${pick(1)});` +
      `background-position:var(${v}p,${pick(2)});background-blend-mode:var(${v}b,multiply)`
    )
  }
  // 장소 사진 한 장. s 나 달 번호를 주면 그달의 거실이 나온다. CSS 만 필요하면 photo.css 를 부른다.
  const photo = Object.assign((place = 0, s) => frameOf(photoCss(place, s), placeName(place)), {
    css: photoCss,
  })
  // 앨범과 기록이 부르던 옛 이름
  const albumImage = photo
  // 방향 카드 1~9. 카드 그림이 오기 전에는 뜻이 통하는 장소를 쓴다.
  const cardPlaces = [
    [17, [0.3, 0.16, 0.7]],
    [21],
    [26],
    [34],
    [15],
    [10, [0.02, 0.1, 0.8]],
    [33],
    [30],
    [6],
  ]
  function cardCss(n) {
    const i = clamp(Math.round(n) || 1, 1, 9) - 1,
      [no, shot] = cardPlaces[i]
    const layers = [[sharedUrl(bgName(no)), ...cropBox(3, 3, no % 9, placePart(shot))]]
    if (listed('cards')) {
      later(['cards'])
      layers.unshift([sharedUrl('cards'), ...cropBox(3, 3, i, placePart())])
      if (inHand.has('cards')) layers.length = 1
    }
    return stack(layers)
  }
  const cardArt = Object.assign((n) => frameOf(cardCss(n)), { css: cardCss })
  function placeName(place, s) {
    const o = facts(s),
      spot = findPlace(place, o)
    if (s && ['room', 'roomDay'].includes(spot.key)) return `${s.name} 방`
    return spot.name
  }
  // 얼굴만 네모나게 자른 조각. 동그랗게 쓰려면 그 자리에서 border-radius 를 준다.
  // 시트에 없는 얼굴(눈물, 지친 눈, 땀)은 무대에서 고쳐 그린 그림을 작게 떠서 쓴다.
  // 파일로 바로 연 화면처럼 그림을 떠낼 수 없는 곳에서는 시트의 얼굴을 그대로 쓴다.
  const mugs = new Map()
  function mugCss([sheet, idx, look], x, y, side) {
    const key = [sheet, idx, JSON.stringify(look)].join()
    if (mugs.has(key)) return mugs.get(key)
    let css = ''
    try {
      const c = sheetOf(160, 160),
        g = c.getContext('2d')
      g.imageSmoothingQuality = 'high'
      g.drawImage(bake(sheet, idx, look), PADX + x, y, side, side, 0, 0, 160, 160)
      css = `background-image:url(${c.toDataURL('image/webp', 0.92)});background-size:100% 100%`
    } catch {}
    mugs.set(key, css)
    return css
  }
  function avatar(s, who = 'child', face = '', size = 48) {
    const o = facts(s)
    // 여럿을 부르는 이름이면 그 가운데 첫 사람의 얼굴을 쓴다.
    if (!artOf(who, { key: 'living', face: '' }, o, '').length)
      who = (casts[oldWho[who] || who] || '').split(' ')[0] || who
    const adult = who === 'me' || who === 'partner'
    const t = { key: 'living', face: adult ? '' : oldMood[face] || face }
    const list = artOf(who, t, o, adult ? face || 'smile' : '').filter((v) => v[0] !== 'hood' && listed(v[0]))
    const pick = list.find(ready) || list[0]
    const [me, partner] = typeof parents === 'function' && s?.family ? parents(s) : ['엄마', '아빠']
    const name = { child: s?.name || '아이', me, partner, ...roleNames }[who] || '',
      box = `display:inline-block;flex:none;width:${size}px;height:${size}px`
    if (!pick && !cards[who]) return icon('tutor', size)
    if (!pick) {
      const shot = cardFace(who, o, sad.has(face) || mirror[face] ? 'sad' : '').toDataURL()
      return (
        `<span class="mug" role="img" aria-label="${name}" style="${box};` +
        `background:url(${shot}) 0 0/100% 100%;image-rendering:pixelated"></span>`
      )
    }
    list.slice(0, 1).forEach((v) => later(sheetsOf(v)))
    const [x, y, side] = headBox(pick)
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
    [46, '배정', '중학교 배정', '#8fd0a8'],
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
  // 저장한 곳에서 이어 할 때처럼 길을 그려 달라는 말이 없어도 장면이 바뀌면 길을 맞춰 둔다.
  function followRoad(s) {
    const canvas = document.querySelector('#roadmap'),
      r = roads.get(canvas)
    if (canvas?.clientWidth && s?.family && s.turn != null && (!r || r.s !== s || r.turn !== s.turn))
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
      Promise.all(['12px Gal', '700 12px Gal'].map((f) => document.fonts.load(f, '초중고'))).then(() => {
        r.scene = null
        walkRoad(r, clock(), true)
      })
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
      g.fillText(names[i], Math.round((a + b) / 2 + px / 2), canvas.height - Math.round(3 * dpr))
    }
    drawCampus(box, wide - Math.round((narrow ? 25 : 42) * dpr), ground, px, leaf)
    // 큰 고비의 깃발
    v.next = v.goals.find(([t]) => t >= o.turn)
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
      const text = goal === v.next ? `${name}${t > o.turn ? `까지 ${t - o.turn}달` : ' 이번 달'}` : name
      g.font = `${goal === v.next ? 700 : 400} ${Math.round(12 * dpr)}px Gal, sans-serif`
      const w = g.measureText(text).width,
        ahead = t % 12 === 6 || (goal === v.next && x > v.right - w),
        kid = 11 * px,
        away = goal === v.next && x - w < now + kid && x + w > now - kid
      let x0 = clamp(ahead ? x - w + 5 * dpr : x - 2 * dpr, 4 * dpr, wide - w - 4 * dpr)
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
    if (!r.scene || r.scene.o.turn !== s.turn) r.scene = roadScene(r)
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
    drawNext(g, v, now, x, kid.width)
    g.fillStyle = '#1912304d'
    g.fillRect(x + px * 3, ground, px * 10, px)
    g.drawImage(kid, x, ground + px - kid.height - hop)
    const left = v.next ? v.next[0] - o.turn : 0
    const grade = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수'][o.year - 2] || ''
    const say = `지금 ${grade} ${o.month}월이에요.`
    r.canvas.setAttribute(
      'aria-label',
      say +
        (v.next
          ? left
            ? ` ${v.next[2]}까지 ${left}달 남았어요.`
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
    const text = t > o.turn ? `${name}까지 ${t - o.turn}달` : `${name} 이번 달`
    g.font = `700 ${Math.round(12 * dpr)}px Gal, sans-serif`
    const w = g.measureText(text).width,
      wide = g.canvas.width,
      gap = 5 * dpr
    // 깃발 오른쪽, 왼쪽, 아이 왼쪽 차례로 빈자리를 찾는다.
    const free = [x + px * 10, x - px * 3 - w, kidX - gap - w, kidX + kidW + gap].find(
      (a) => a > 2 * dpr && a + w < wide - 2 * dpr && (a > kidX + kidW || a + w < kidX),
    )
    if (free != null) write2(g, text, free, Math.round(13 * dpr), dpr, '#ffe9a8')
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
    cardArt,
    placeName,
  }
})()
