// Landmark while crossing each stretch. A numeral indexes one of this
// district's three panoramas; a name uses an older location painting.
// The floor has a separate rhythm and moves at full speed underfoot.
const stops = [
  [
    [0, 'market', 0],
    [1, 0],
    [3, 'market'],
    [4, 1],
    [6, 'east1'],
    [7, 0],
    [9, 'cages'],
    [12, 'east0'],
    [14, 2],
  ],
  [
    [0, 'arcade', 1],
    [2, 1],
    [4, 'east2'],
    [5, 0],
    [7, 'east3'],
    [8, 1],
    [10, 0],
    [12, 'detour0'],
    [13, 'sideways1'],
    [14, 'ballpark', 3],
    [15, 2],
  ],
  [
    [0, 'station', 2],
    [2, 0],
    [4, 'south0'],
    [6, 'south1'],
    [8, 0],
    [10, 'sideways2'],
    [12, 1],
    [14, 'storm3'],
    [15, 1],
  ],
  [
    [0, 'bridge', 4],
    [2, 0],
    [4, 1],
    [6, 'south2'],
    [7, 0],
    [9, 1],
    [11, 'storm2'],
    [12, 'temple'],
    [13, 1],
    [15, 2],
  ],
  [
    [0, 'north0', 5],
    [1, 0],
    [3, 'north1'],
    [4, 1],
    [6, 'sideways3'],
    [7, 0],
    [9, 1],
    [11, 'switchback3'],
    [12, 0],
    [14, 'roof'],
    [15, 2],
  ],
  [
    [0, 'forest', 6],
    [1, 0],
    [3, 'north2'],
    [4, 0],
    [6, 'north3'],
    [7, 'storm1'],
    [8, 1, 7],
    [10, 'storm0'],
    [11, 'switchback1'],
    [13, 'altar'],
    [14, 1],
    [15, 'palace'],
    [16, 2],
  ],
]
export function district(stage, index, boss = false) {
  const table = stops[stage]
  let plate, ground
  for (const [i, bg, floor] of table) {
    if (i > index) break
    plate = bg
    ground = floor ?? ground
  }
  return { plate: boss ? 2 : plate, ground }
}

// None of these has a success condition. Even ignoring every device
// leaves the street open as soon as the fight rolls on.
const devices = [
  ['cart', [1, 4, 6, 8, 12], '수레를 받아쳐라'],
  ['pinball', [2, 3, 8, 9], '적을 범퍼로'],
  ['steam', [8, 9, 11, 12, 13], '증기 위로 점프'],
  ['lotus', [4, 5, 9, 10, 13, 14], '연꽃 안에서 회복'],
  ['crane', [1, 2, 7, 8, 12, 13], '철구를 받아쳐라'],
  ['idol', [1, 4, 7, 8, 10, 14, 15], '귀면을 부숴라'],
]
export function deviceAt(stage, index) {
  const [kind, list, hint] = devices[stage]
  return list.includes(index) ? { kind, hint } : null
}
