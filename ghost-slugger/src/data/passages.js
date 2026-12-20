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
  [[1, 1, '지하 환승로', 'train', [415, 380, 385]]],
  [
    [3, -1, '연못 잔교', 'wave', [295, 320, 365]],
    [10, 1, '달맞이 나루', 'light', [294, 315]],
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
  for (const [first, dir, title, kind, lengths] of STEPS[stage]) {
    const n = index - first
    if (n >= 0 && n < lengths.length)
      return {
        title,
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
