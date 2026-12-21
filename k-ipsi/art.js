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
