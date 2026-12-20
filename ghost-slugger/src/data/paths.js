// World-space steps between groups of enemies, in pairs of (east, south).
// A pair marks the far corner of an area, not a waypoint the player must
// touch. A landing and its adjoining street are walkable at the same time.
// Some streets have room for a turn without a separate landmark/activity.
// prettier-ignore
const ROADS = [
  { // Euljiro. Learn the jab on level ground, then pass behind the food carts.
    0: [78,0, 123,0, 75,-34, 104,-32, 118,0],
    1: [106,52, 66,28, 247,0, 211,0],
    2: [23,-68, 142,-18, 158,0, 39,-83], // climb, cross the kiln yard, climb
    3: [159,0, 48,-73, 52,-62, 191,-8],
    6: [106,0, 59,56, 153,20, 120,0],
    8: [81,-33, 124,-49, 188,0, 127,0],
    11: [140,0, 71,42, 16,65, 135,21, 80,35],
    12: [34,63, 157,0, 41,77, 102,40],
    14: [139,0, 88,-38, 52,-57, 152,-12, 205,0],
  },
  { // Jamsil. A festival court folded back on itself between two stairways.
    0: [188,0, 140,26, 146,35, 176,0],
    2: [66,-52, 119,-21, 83,0, 69,0, 106,0],
    4: [115,0, 228,0, 144,45, 155,49, 209,0],
    5: [60,70, 90,48, 131,23, 178,0],
    6: [172,0, 86,-54, 38,-57, 132,0],
    7: [35,58, 78,47, 101,0, 142,5, 18,65],
    10: [141,0, 171,-42, 116,-38, 222,0],
    12: [38,-64, 100,-47, 158,0, 98,-64],
    13: [156,0, 28,-78, 84,-63, 123,0],
    14: [125,0, 58,42, 120,34, 136,0],
  },
  { // The station. Two escalators, the concourse and a pair of moving trains.
    0: [152,0, 89,-48, 126,-31, 244,0],
    1: [15,86, 84,62, 165,0, 81,45],
    2: [98,0, 152,0, 54,39, 48,58, 173,15],
    3: [105,33, 41,74, 100,74, 168,0],
    5: [95,-42, 37,-68, 230,0, 273,0],
    7: [168,0, 55,34, 65,35, 77,12, 101,0],
    9: [144,-34, 100,-45, 221,0, 208,0],
    12: [33,-88, 65,-54, 151,0, 119,-11, 27,-72],
    13: [156,0, 158,-7, 22,-98, 71,-81],
    15: [89,58, 82,40, 92,0, 75,0, 106,0],
  },
  { // A crooked pier curls out into the Han, then comes back towards the bank.
    0: [142,36, 212,18, 176,0, 124,37],
    2: [180,0, 111,-46, 121,-47, 211,0, 202,0],
    3: [74,-58, 68,-72, 156,-8, 74,0],
    4: [138,16, 93,54, 93,54, 132,0],
    5: [125,0, 31,-82, 78,-54, 160,-26],
    7: [111,0, 63,43, 46,39, 99,0, 119,0],
    9: [140,-39, 181,0, 170,0, 119,-45],
    10: [125,0, 48,72, 123,29, 61,69],
    11: [57,93, 184,0, 88,68],
    14: [67,-50, 107,-18, 175,0, 88,0],
  },
  { // Haebangchon. Walk across the travelling deck and out along the booms.
    0: [121,0, 97,-39, 89,-34, 138,0],
    2: [190,0, 150,39, 119,46, 201,0, 156,0],
    3: [154,0, 97,-47, 107,-37, 136,0],
    4: [14,-86, 68,-93, 92,-87, 55,-89, 29,-89],
    5: [91,-92, 67,-92, 64,-92, 85,-92],
    6: [44,48, 80,31, 142,0, 157,0],
    11: [168,0, 27,-67, 65,-47, 120,0, 69,-40],
    12: [58,61, 140,0, 120,12, 46,62],
    13: [37,-67, 174,0, 91,-38, 33,-92],
    14: [182,0, 67,-42, 47,-54, 127,0],
  },
  { // Inwangsan. Ledges of unequal length and a saddle below the altar.
    0: [112,-44, 181,0, 129,-32, 190,0],
    1: [125,0, 72,58, 91,30, 126,0],
    3: [65,-53, 153,0, 72,-56, 86,-31],
    4: [24,-81, 67,-67, 164,0, 207,0],
    7: [128,-42, 230,0, 181,0, 117,-50, 144,0],
    8: [165,0, 41,55, 67,32, 195,0],
    10: [37,-73, 93,-60, 152,0, 91,-24],
    11: [98,0, 46,-52, 132,0, 76,-33, 25,-66],
    12: [95,38, 58,63, 128,26, 203,0],
    13: [87,-46, 24,-98, 48,-52, 149,0],
    15: [109,-27, 133,0, 46,-52, 130,-18],
  },
]

// Within a stretch both coordinates are monotone. A change of slope
// sign starts the next stretch at precisely the previous endpoint.
export function road(stage, index) {
  const pairs = ROADS[stage][index]
  if (!pairs) return null
  let width = 0,
    height = 0
  const points = [{ x: 0, y: 0 }]
  for (let i = 0; i < pairs.length; i += 2) {
    width += pairs[i]
    height += pairs[i + 1]
    points.push({ x: width, y: Math.abs(height) })
  }
  return { width, height: Math.abs(height), dir: Math.sign(height), points }
}
