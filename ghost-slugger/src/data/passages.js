// A district is one continuous pair of world axes. On a turn, x stops
// advancing and the player's depth input walks a real length of road.
// A passage spans several fights with a shared surface and mechanics.
// y is positive down. Length is the distance between *camera* positions.
const STEPS = [
  [
    [2, -1, '옹기 고개', 'jar', [264, 318]],
    [11, 1, '청사초롱 길', 'light', [280, 300]],
  ],
  [
    [5, 1, '송파 산대마당', 'beat', [300, 275, 335]],
    [12, -1, '구장 계단', 'pin', [335, 330]],
  ],
  [
    [1, 1, '지하 환승로', 'train', [415, 380, 385]],
    [12, -1, '폭풍 철교', 'signal', [441, 413]],
  ],
  [
    [3, -1, '연못 잔교', 'wave', [295, 320, 365]],
    [10, 1, '달맞이 나루', 'moon', [294, 315]],
  ],
  [
    [4, -1, '화물 승강기', 'lift', [485, 520]],
    [11, -1, '공사장 비계', 'steel', [322, 340, 367]],
  ],
  [
    [3, -1, '돌탑 고개', 'cairn', [315, 320]],
    [10, -1, '산신 오름길', 'peak', [306, 350, 357, 340]],
  ],
]

export function passage(stage, index) {
  for (const [door, [first, dir, title, kind, lengths]] of STEPS[stage].entries()) {
    const n = index - first
    if (n >= 0 && n < lengths.length)
      return {
        title,
        arch: stage * 2 + door,
        kind,
        dir,
        first,
        last: first + lengths.length - 1,
        offset: lengths.slice(0, n).reduce((a, b) => a + b, 0),
        length: lengths[n],
      }
  }
  return null
}

// One activity lasts for the whole passage. No selection and no failure
// screen. The room name, the action and its reward share the road sign.
export const ACTS = {
  jar: {
    note: '굴러오는 옹기를 옆으로 쳐서 적을 날리자',
    hint: '옹기 받아치기',
    goal: 3,
    prize: '가마터 잔치',
    delay: 4.3,
  },
  light: {
    note: '청사초롱을 모으면 적들이 한꺼번에 튕겨 나간다',
    hint: '등불 모으기',
    goal: 4,
    prize: '등불 행렬',
    delay: 2.2,
  },
  beat: {
    note: '징 둘레가 비취색일 때 치면 사자가 달려온다',
    hint: '불빛에 맞춰 징 치기',
    goal: 3,
    prize: '사자 놀음',
    delay: 5.8,
  },
  pin: {
    note: '1루부터 홈까지 밟자. 잠깐 빨라지고 공격을 피한다',
    hint: '베이스 밟기',
    goal: 4,
    prize: '홈인',
    delay: 0.9,
  },
  train: {
    note: '가방을 쳐서 유령 승객을 꺼내자. 강한 적을 덮친다',
    hint: '가방 쳐서 구출',
    goal: 4,
    prize: '막차 탑승',
    delay: 5.8,
  },
  signal: {
    note: '레버를 치면 시간이 느려지고 날아오던 탄환이 돌아간다',
    hint: '비상 레버 치기',
    goal: 3,
    prize: '급제동',
    delay: 6.3,
  },
  wave: {
    note: '파도 위로 점프하거나 초록색 틈으로 피하자',
    hint: '파도 넘기',
    goal: 3,
    prize: '물살 타기',
    delay: 5.2,
  },
  moon: {
    note: '연등을 올려치거나 점프 공격으로 터뜨리자',
    hint: '점프해 연등 치기',
    goal: 3,
    prize: '달빛 폭발',
    delay: 4.6,
  },
  lift: {
    note: '화물이 비취색으로 빛날 때 옆으로 쳐내자',
    hint: '화물 받아치기',
    goal: 3,
    prize: '쾌속 상승',
    delay: 4.75,
  },
  steel: {
    note: '붉은 줄 안으로 적을 유인하고 철골을 피하자',
    hint: '낙하물로 적 맞히기',
    goal: 4,
    prize: '철골 붕괴',
    delay: 5.4,
  },
  cairn: {
    note: '돌탑 둘레를 금빛으로 채우면 까치가 돕는다',
    hint: '돌탑 안에서 버티기',
    goal: 3,
    prize: '까치의 보은',
    delay: 3.8,
  },
  peak: {
    note: '오색 방울을 울려 산신을 깨우자',
    hint: '방울 울리기',
    goal: 5,
    prize: '산신의 포효',
    delay: 7.8,
  },
}
