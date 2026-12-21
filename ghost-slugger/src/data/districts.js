// Landmark while crossing each stretch. A numeral indexes one of this
// district's three panoramas; a name uses an older location painting.
// The floor has a separate rhythm and moves at full speed underfoot.
// The last row carries on to the arena, whose panorama is number 2: no
// street may show that one first.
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
  ],
  [
    [0, 'arcade', 1],
    [1, 'east3'],
    [2, 1],
    [4, 'east2'],
    [5, 0],
    [7, 'east3'],
    [8, 1],
    [10, 0],
    [12, 'detour0'],
    [13, 'sideways1'],
    [14, 'ballpark', 3],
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
    [1, 'storm2'],
    [2, 0],
    [4, 1],
    [6, 'south2'],
    [7, 0],
    [8, 'south3'],
    [9, 1],
    [11, 'storm2'],
    [13, 'temple'],
    [14, 1],
    [15, 'temple'],
  ],
  [
    [0, 'north0', 5],
    [1, 0],
    [3, 'north1'],
    [4, 1],
    [6, 'north1'],
    [7, 0],
    [8, 'sideways3'],
    [9, 1],
    [10, 'north1'],
    [11, 'switchback3'],
    [12, 0],
    [14, 'roof'],
  ],
  [
    [0, 'forest', 6],
    [1, 0],
    [2, 'north2'],
    [4, 0],
    [5, 'forest'],
    [6, 'north3'],
    [7, 'storm1'],
    [8, 'switchback1', 7],
    [9, 1],
    [10, 'storm0'],
    [11, 'switchback1'],
    [13, 'altar'],
    [14, 1],
    [15, 'palace'],
  ],
]
// The high road of each district's fork: its own landmark over the
// district's own floor.
export const HIGH = [
  { plate: 0, ground: 0 },
  { plate: 'sideways1', ground: 1 },
  { plate: 'storm3', ground: 2 },
  { plate: 'south3', ground: 4 },
  { plate: 'roof', ground: 5 },
  { plate: 'altar', ground: 7 },
]
// A stretch longer than one painting goes on with a neighbour from the
// same district, never with the same picture again.
const neighbours = [
  { market: [0], 0: ['east1'], 1: ['east1', 'cages'], cages: ['east1'], east0: ['cages', 'east1'] },
  { arcade: ['east2'], 1: ['east3', 'arcade'], east3: ['arcade'], 0: ['detour0'], ballpark: ['detour0'] },
  { south0: ['station'], south1: ['sideways2'], storm3: ['south1', 'station'], station: ['south1'] },
  { bridge: ['south2'], 0: ['south2'], 1: ['south2', 'bridge'], storm2: ['south3'], temple: [1] },
  { 0: ['sideways3', 'north0'], 1: ['switchback3'], north1: ['switchback3'], roof: ['north0', 'north1'] },
  { 0: ['forest'], 1: ['storm0', 'altar'], north2: ['forest', 0], palace: ['north3', 'storm0'] },
]
// Every painting of the district, the neighbours of this one first, with the
// last row that is known for it.
export const nextTo = (stage, plate) => {
  const close = neighbours[stage][plate] || []
  return [...new Set([...close, ...stops[stage].map((row) => row[1])])].map((p) => ({
    plate: p,
    close: close.includes(p),
    last: stops[stage].findLast((row) => row[1] === p)?.[0] ?? -1,
  }))
}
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
