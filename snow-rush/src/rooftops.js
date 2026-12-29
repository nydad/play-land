// Each row is one rooftop run. You enter from the street at the first
// number (a kicker), cross one or more blocks, then rejoin the street.
// [last metre, lateral centre, full width, ridge height, optional drop]
// Geometry, AI, pickups and the two renderers all share these edited paths.
export const TENEMENT = 11.6;

// prettier-ignore
const runs = {
  seoul: [
    // First left landing, cross the street, follow the snow down the eave.
    [67, [195, -3.8, 13.4, 5.1], [339, 4.9, 11.6, 5.7]],
    [443, [559, 5.6, 10.1, 4.8], [688, -5.1, 11.4, 6.3], [814, 5.9, 9.6, 4.6]],
    [931, [1064, -5.4, 10.5, 6.5], [1194, -4.1, 12.1, 4.8, 'drop']],
    [1318, [1441, 5.7, 9.7, 5.6], [1564, -5.5, 10.5, 6.8], [1737, 3.9, 13.4, 5.1]],
  ],
  paris: [
    [71, [217, 4.3, 12, 5.1], [350, -5.7, 10, 6.3], [475, 5.2, 11, 4.6, 'drop']],
    [610, [772, -6.1, 9, 5.7], [897, 4.8, 11.8, 4.3]],
    [993, [1117, 4, 13, 6.2], [1236, -5.7, 9.9, 5.8], [1368, -4.7, 11.8, 5.3]],
    [1461, [1581, -5.2, 11, 4.7], [1708, 5.7, 10.1, 6.9, 'drop']],
    [1816, [1943, 5.7, 9.9, 5.8], [2101, -4.2, 12.7, 6.5]],
  ],
  busan: [
    [76, [197, -4.3, 12.2, 5.5], [338, 5.9, 9.3, 6.4]],
    [437, [579, 5.7, 9.8, 5.9], [708, -6.1, 9, 6.9], [826, 4.5, 11.9, 5.5, 'drop']],
    [941, [1063, -5.5, 10, 4.7], [1197, -6, 9, 6.4], [1324, 5.9, 9.3, 5.8]],
    [1436, [1562, -5, 10.7, 6.5], [1687, 5.8, 9.6, 4.7]],
    [1789, [1915, 5.4, 10.1, 6.8], [2045, -5.7, 9.7, 5.4], [2170, 5.9, 9.1, 5.6], [2359, -4.3, 12.3, 6.7]],
  ],
  moscow: [
    [72, [200, -3.5, 13.9, 5], [361, 4.2, 13, 5.6]],
    [449, [572, 5.3, 10.8, 4.4], [712, -5.7, 10.5, 6.1]],
    [828, [951, 4.8, 12, 4.7], [1080, -5.8, 10.4, 6.4], [1205, 5.7, 10.5, 4.6, 'drop']],
    [1332, [1456, -5.8, 10, 5.3], [1588, 4.8, 11.9, 5.2]],
    [1677, [1798, 5, 11.8, 5.5], [1949, -4, 13.5, 6.3]],
  ],
  london: [
    [73, [210, 4.6, 12.3, 5.8], [345, -5.9, 9.7, 4.7]],
    [473, [608, 5.3, 10.9, 5.2], [738, -5.9, 9.7, 6.2], [885, -4.3, 13, 4.2, 'drop']],
    [995, [1127, -6, 9.8, 6.2], [1252, 5.2, 11.3, 4.7]],
    [1369, [1492, 5.3, 10.9, 5.6], [1631, 5.9, 9.6, 5], [1761, -5.3, 10.6, 6.3, 'drop']],
    [1873, [1998, -5.6, 10.1, 4.8], [2116, 5.7, 10.1, 5.5], [2250, -4, 13.4, 6.8]],
  ],
  newyork: [
    [64, [191, 4.8, 12.7, 5.7], [314, -6.2, 9.5, 6.8], [437, 6, 9.8, 5.6, 'drop']],
    [568, [690, -6.2, 9.8, 5.9], [812, 5.2, 11.2, 6.7]],
    [911, [1035, 6.2, 9.5, 5.9], [1154, -6.3, 9, 6.8], [1286, -4.9, 11.9, 5.1], [1408, 6, 9.4, 6.3, 'drop']],
    [1511, [1637, -5.3, 11.4, 5.8], [1765, 6.3, 9.3, 6.9]],
    [1860, [1980, 5.8, 10.3, 4.9], [2101, -6, 10, 6.6, 'drop']],
    [2209, [2332, -5.6, 10.9, 6.7], [2449, 6.2, 9.5, 5.1], [2574, -4, 13.8, 6.5]],
  ],
  sydney: [
    [75, [208, 3.7, 14, 4.8], [353, -5.6, 11, 5.8]],
    [459, [598, 5.8, 10.8, 5.1], [742, -5, 12.2, 6]],
    [852, [976, -5.6, 10.9, 5.4], [1106, 5.8, 10.5, 4.6], [1237, -5.9, 10.7, 5.4, 'drop']],
    [1350, [1477, 5.4, 11.2, 5.7], [1624, -5.7, 10.9, 6.3], [1792, 4.4, 13.9, 5.4]],
  ],
};
const skylines = [
  {
    city: 'seoul',
    name: '서울 북촌',
    en: 'SEOUL ROOFTOPS',
    length: 1900,
    width: 11.4,
    sectors: [
      [0, '북촌 한옥마을', 'start'],
      [178, '기와지붕 길', 'roofs'],
      [403, '인사동 골목', 'market'],
      [610, '청계천 다리', 'bridge'],
      [799, '을지로 옥상', 'roofs'],
      [1075, '전통 시장', 'market'],
      [1317, '남산 오르막', 'avenue'],
      [1537, '남산 스카이런', 'roofs'],
      [1752, '광장 피니시', 'finish'],
    ],
  },
  {
    city: 'paris',
    name: '파리의 지붕',
    en: 'PARIS SKYLINE',
    length: 2200,
    width: 11.3,
    sectors: [
      [0, '몽마르트르', 'start'],
      [165, '다락방 지붕', 'roofs'],
      [380, '카페 거리', 'market'],
      [550, '오페라 거리', 'avenue'],
      [791, '센강 다리', 'bridge'],
      [905, '세느 강변', 'avenue'],
      [1145, '샹젤리제', 'market'],
      [1380, '푸른 지붕', 'roofs'],
      [1650, '트로카데로', 'avenue'],
      [1860, '에펠 스카이런', 'roofs'],
      [2080, '광장 피니시', 'finish'],
    ],
  },
  {
    city: 'busan',
    name: '부산 달동네',
    en: 'BUSAN AFTERGLOW',
    length: 2500,
    width: 11.2,
    sectors: [
      [0, '달동네 출발', 'start'],
      [196, '무지개 옥상', 'roofs'],
      [398, '포장마차 골목', 'market'],
      [594, '산복도로', 'avenue'],
      [821, '항구 마을', 'harbor'],
      [1085, '광안대교', 'bridge'],
      [1306, '야시장', 'market'],
      [1518, '달맞이고개', 'roofs'],
      [1744, '해안도로', 'harbor'],
      [2036, '네온 골목', 'market'],
      [2160, '오색 옥상', 'roofs'],
      [2370, '바다 피니시', 'finish'],
    ],
  },
];

export function cityTracks(base) {
  return skylines.map((desc, k) =>
    streetTrack({
      ...base[k],
      ...desc,
      id: 3 + k,
      seed: 1373 + 713 * k,
      sky: desc.city,
      fog: ['#9bc8ef', '#ffac8d', '#163768'][k],
      sun: ['#fff4ce', '#ffbb87', '#98bcff'][k],
      level: ['초급', '중급', '상급'][k],
    }),
  );
}

export function streetTrack(desc) {
  const roofs = [],
    events = [],
    lanes = [];
  const level = desc.difficulty ?? desc.id % 3;
  const pitch = { seoul: 1.95, paris: 1.78, busan: 1.44, moscow: 1.73, london: 1.93, newyork: 1.18, sydney: 1.49 }[
    desc.city
  ];
  for (const [i, [jump, ...row]] of runs[desc.city].entries()) {
    const direction = Math.sign(row[0][1]);
    // The opening take-off is wide enough to reach on a neutral launch.
    // The rest are staggered. The untouched lane is always wide enough
    // for two tubs to coast past the jump and link ground boosts instead.
    const from = i ? direction * (3.25 + level * 0.55) : direction * 0.83;
    const previous = roofs.at(-1);
    const padS = !previous ? jump - 34 : Math.round(previous.b + (jump - previous.b) * 0.55);
    events.push([padS, 'pad', i ? from * 0.6 : 0, i ? 6.6 : 7.6]);
    events.push([jump, 'ramp', from, i ? 7.65 - 0.44 * level : 9.45]);
    let prev = jump;
    for (const [k, [b, x, width, h, exit]] of row.entries()) {
      const idx = roofs.length,
        style = (idx + desc.id) % 3;
      const a = prev + (k ? 24 + (((idx + desc.id) * 7) % 13) : 21 + (((i + desc.id) * 3) % 8));
      const next = row[k + 1];
      const up = Math.ceil(h * 4.6),
        down = next || exit === 'drop' ? 0 : Math.ceil(h * 6.55);
      // Close the unreachable slot between an outside eave and the
      // pavement. Always leave the inside (street) edge where designed.
      const lo = x < 0 ? -desc.width + 0.11 : x - width / 2;
      const hi = x > 0 ? desc.width - 0.11 : x + width / 2;
      roofs.push({ a, b, lo, hi, h, up, down, pitch: pitch * (style === 2 ? 0.82 : 1), idx, style });
      // The downhill lip aims across the street. You still steer while
      // airborne, and can always slide off the eave to take the lower line.
      if (next) {
        const launchX = x + Math.sign(next[1] - x) * Math.min(width / 2 - 3.55, Math.abs(next[1] - x) * 0.22);
        events.push([b, 'ramp', launchX, 6.9 - 0.34 * level]);
      } else {
        events.push([b - (down || 13) - 4, 'pad', x, 6.3]);
      }
      const lower = -Math.sign(x) * Math.max(5.1, width / 2 - Math.abs(x) + 3.02);
      lanes.push([a + Math.round((b - a) * 0.49), 'pad', lower, 5.5]);
      prev = b;
    }
  }
  events.push([desc.length - 36, 'pad', 0, 7.2]);
  return { ...desc, events, roofs, lanes };
}

// The ridge and both eaves blend into the alley on snow banks. The
// cross-section is two planes, sampled at the same x as the runner.
export function elevation(r, s, x = (r.lo + r.hi) * 0.5) {
  const u = Math.max(0, Math.min(1, r.up ? (s - r.a) / r.up : 1, r.down ? (r.b - s) / r.down : 1));
  const fraction = Math.min(1, Math.abs(2 * x - r.lo - r.hi) / (r.hi - r.lo));
  return (r.h - (r.pitch || 0) * fraction) * u * u * (3 - 2 * u);
}
export function rooftop(ranges, s) {
  let a = 0,
    b = ranges.length;
  while (a < b) {
    const i = (a + b) >> 1,
      r = ranges[i];
    if (s < r.a) b = i;
    else if (s > r.b) a = i + 1;
    else return r;
  }
  return null;
}
