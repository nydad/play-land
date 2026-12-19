// The Seoul calendar day is also the challenge ID. Keep the loadout stable on retries.
export function dailyChallenge(now = Date.now()) {
  const day = Math.floor((now + 9 * 3600000) / 86400000)
  const date = new Date(day * 86400000).toISOString().slice(0, 10)
  const starter = [0, 2, 3, 5, 6, 10, 12, 15][day % 8]
  const [label, damage, hp, speed] = [
    ['광란  ·  적 속도 +15%', 1, 1, 1.15],
    ['철벽  ·  적 체력 +20%', 1, 1.2, 1],
    ['흉몽  ·  받는 피해 +25%', 1.25, 1, 1],
  ][day % 3]
  return { day, date, starter, label, damage, hp, speed, seed: Math.imul(day, 2654435761) >>> 0 }
}

// Temporary tactics are drawn independently so a reroll doesn't change combat RNG
// beyond the existing charm draw.
export const tactics = {
  ace: '강속구  ·  던지기와 몸통박치기 +60%',
  sky: '비행  ·  내려찍기와 올려치기 +40%',
  rally: '맹타  ·  8연타부터 피해 +25%',
  guts: '투혼  ·  체력 절반 이하 피해 +35%',
  steal: '도루  ·  절묘한 회피 시 체력 +5',
  bet: '승부수  ·  점수 +80%  피격 피해 +20%',
}
export function drawTactics(seed) {
  const pool = Object.keys(tactics)
  return Array.from({ length: 3 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return pool.splice(Math.floor((seed / 2 ** 32) * pool.length), 1)[0]
  })
}
export function power(g, p, tag) {
  switch (g.tactic) {
    case 'ace':
      return tag === 'throw' || tag === 'bash' ? 1.6 : 1
    case 'sky':
      return tag === 'bat' && p.attack?.kind >= 3 ? 1.4 : 1
    case 'rally':
      return g.combo >= 7 ? 1.25 : 1
    case 'guts':
      return p.hp <= p.max / 2 ? 1.35 : 1
    default:
      return 1
  }
}

export function stageRank(hits, mission) {
  if (!hits && mission) return ['S', 1800]
  if (hits <= 1 || (mission && hits <= 3)) return ['A', 900]
  if (mission || hits <= 4) return ['B', 400]
  return ['C', 0]
}
