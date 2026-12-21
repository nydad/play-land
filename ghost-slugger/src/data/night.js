// Small, locally drawn lineups. Each pair has a job. The point screens
// the thrower, a second attacker cuts in on a rush, or a prop sets up
// a collision. Keep the six streets recognisable even with a new seed.
// CAST key order here is the intended order of entry.
export const LINEUPS = [
  { line: ['ku', '독7', '짚j', 't쇠'], rush: ['9y', 'k9', 't팽', 'y8'], trap: ['짚독', '팽t', '8t', '달짚'] },
  { line: ['0v', 'ku', '3쇠', '짚h'], rush: ['x3', 'y팽', 'n3', 'xt'], trap: ['탈3', '0짚', '팽독', '쇠x'] },
  { line: ['4연', 'ku', '4v', '짚h'], rush: ['ce', '4c', 'rn', 'yc'], trap: ['짚4', '연c', '팽4', '독t'] },
  { line: ['k연', '짚l', 'wl', '5u'], rush: ['w5', 'fq', 'we', 'c5'], trap: ['달5', 'q연', '5짚', '쇠w'] },
  { line: ['6h', 'ku', 'c연', '6v'], rush: ['1c', 'n6', 'ef', 'cy'], trap: ['백6', '쇠짚', '독r', '6팽'] },
  { line: ['6u', 'k연', '짚l', 'wu'], rush: ['w6', '1c', 'nf', 'we'], trap: ['달6', '2짚', 'w팽', '쇠6'] },
]

// A straight approach before each fork. The slope, the opposing pair,
// the first target and the scroll of the following street all follow
// the row the batter runs through. Down is the easier road.
export const ALLEYS = [
  { at: 6, high: '탈꾼 옥상', low: '유니폼 골목', gold: '백', guard: 't' },
  { at: 4, high: '응원단 단상', low: '잠실 뒷골목', gold: '탈', guard: '3' },
  { at: 7, high: '막차 차고', low: '정비창', gold: '4', guard: 'c' },
  { at: 2, high: '늑대 나루', low: '잉어 나루', gold: 'p', guard: '5' },
  { at: 6, high: '벼락 망루', low: '송전탑', gold: 'n', guard: 'r' },
  { at: 7, high: '우두 산성', low: '옛 성벽', gold: '2', guard: '6' },
]
