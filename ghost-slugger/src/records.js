export const feats = [
  { name: '불붙은 방망이', icon: 1, goal: '한 번에 30연타', test: (g) => g.best >= 30 },
  { name: '반격의 명수', icon: 0, goal: '한 판에 반사 8회', test: (g) => g.reflects >= 8 },
  {
    name: '백발백중',
    icon: 15,
    goal: '추격전 또는 더비에서 5회 전부 성공',
    test: (g) => g.derby?.hits === 5,
  },
  { name: '위험한 밤', icon: 2, goal: '위험 구역 3곳 돌파', test: (g) => g.prizes.length === 3 },
  { name: '귀문지기', icon: 10, goal: '마지막 보스 격파', test: (g) => g.cleared === 9 },
  { name: '새벽의 전설', icon: 9, goal: '악몽 난이도 완주', test: (g) => g.level === 2 && g.cleared === 9 },
]
const valid = (r) =>
  r &&
  ['score', 'stage', 'time', 'level', 'kit', 'party', 'best'].every(
    (k) => Number.isSafeInteger(r[k]) && r[k] >= 0
  ) &&
  r.stage <= 9 &&
  r.level < 3 &&
  r.kit < 4 &&
  [1, 2].includes(r.party)
export function cleanBoard(rows) {
  if (!Array.isArray(rows)) return []
  return rows
    .filter(valid)
    .sort((a, b) => b.score - a.score || b.stage - a.stage || a.time - b.time)
    .slice(0, 5)
}
export function record(run, data) {
  if (run.daily) {
    if (run.daily.day >= data.dailyDay) {
      data.dailyBest = Math.max(run.score, data.dailyDay === run.daily.day ? data.dailyBest : 0)
      data.dailyDay = run.daily.day
    }
    if (run.phase === 'won') data.wins++
    return
  }
  const row = {
    score: run.score,
    stage: run.cleared,
    time: Math.floor(run.time),
    level: run.level,
    kit: run.kit,
    party: run.players.length,
    best: run.best,
  }
  if (row.score > 0) data.board = cleanBoard([...data.board, row])
  data.high = Math.max(data.high, row.score)
  if (run.phase === 'won') data.wins++
}
