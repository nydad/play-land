// 부모의 방식에 따라 결과가 얼마나 갈리는지 표로 본다. 실제 입시의 확률이 아니라 게임의 저울을 재는 자다.
//   node tests/balance.mjs [방식마다 가족 수] [--json]     기본 60. 방식마다 따로 띄워 한꺼번에 잰다.
// 이야기의 보기는 절반은 읽고 고르고(자동 플레이의 눈) 절반은 아무거나 고른다. 고른 일이 오래 남게 된 뒤로는
// 아무거나 누르기만 하는 집은 저울이 되지 못한다. 방식마다 고르는 법이 같으니 차이는 계절마다 정하는 방향에서만 온다.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { engine as e, familyOf, missing, policyOf, sayMissing, ways } from './engine.mjs'
import { countArg } from './kit.mjs'

const count = countArg(60)
const TEST = 116
// 수능 달의 다섯 과목 평균이 들어와야 하는 자리
// 공부로 밀어도 화면을 읽고 돌보면 제일 높고, 안 읽고 밀기만 하면 골고루보다 낮다.
// 큰일이 몇 달씩 이어지는 2.1부터는 2.0보다 두세 점 낮게 잡는다. 너무 쉽다는 말을 듣고 일부러 내린 것이다.
const targets = { 골고루: [67, 80], '읽는 공부': [74, 88], 공부: [60, 74], '다 시키기': [42, 58], 방치: [40, 50] }
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))]
const core = (s) => mean(e.skills.slice(0, 5).map((k) => s[k]))

function live(way, i) {
  // 앞서 쓴 저울과 견줄 수 있게 동네는 형편에 맞는 처음 동네로 둔다.
  const { options, seed } = familyOf(i)
  const s = e.startFamily({ ...options, area: undefined }, seed),
    policy = policyOf(way),
    awake = { ...policy, pick: e.autoPolicy('balance').pick },
    row = { stops: 0, passes: 0, seasons: 0, stories: 0, crises: 0, months: 0, lowest: s.현금, red: 0, gift: 0, marks: {} }
  while (s.turn < TEST) {
    const item = e.current(s)
    if (!item) {
      e.weekTick(s)
      if (s.week === 0) {
        row.months++
        row.lowest = Math.min(row.lowest, s.현금)
        if (s.현금 < 0) row.red++
        if ([48, 84, 108].includes(s.turn)) row.marks[s.turn] = core(s)
      }
      continue
    }
    // 저절로 지나가는 작은 일은 멈춤이 아니라 따로 센다.
    if (e.passOf(s, item)) row.passes++
    else {
      row.stops++
      if (item.kind === 'season') row.seasons++
      if (item.kind === 'story') e.storyOf(item.id)?.crisis ? row.crises++ : row.stories++
    }
    const before = core(s)
    e.autoItem(s, item, (row.stops + row.passes) % 2 ? awake : policy)
    row.gift += core(s) - before
  }
  const record = (k) => mean(s.record.map((r) => r[k]))
  return {
    ...row,
    diff: s.family.diff,
    power: core(s),
    cash: s.현금,
    trust: s.신뢰,
    trustMean: record('trust'),
    couple: s.부부,
    tired: record('tired'),
    stress: record('stress'),
    drive: record('drive'),
    body: s.체력,
  }
}

const table = {}
const only = process.argv.find((a) => a.startsWith('--way='))?.slice(6)
if (only) {
  console.log(JSON.stringify(Array.from({ length: count }, (_, i) => live(only, i))))
  process.exit()
}
for (const way of Object.keys(ways)) table[way] = []
await Promise.all(
  Object.keys(ways).map(async (way) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), String(count), '--way=' + way], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    for await (const part of child.stdout) out += part
    table[way] = JSON.parse(out)
  }),
)
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(table))
  process.exit()
}
sayMissing()
const wide = (text, n) => {
  const size = [...String(text)].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 2 : 1), 0)
  return ' '.repeat(Math.max(0, n - size)) + text
}
const print = (rows) => {
  const sizes = rows[0].map((_, c) => Math.max(...rows.map((r) => [...String(r[c])].reduce((a, x) => a + (x.charCodeAt(0) > 0x2e80 ? 2 : 1), 0))))
  for (const row of rows) console.log('  ' + row.map((v, c) => wide(v, sizes[c])).join('  '))
}
const won = (n) => Math.round(n).toLocaleString('ko-KR')
let missed = 0
console.log(`\n수능 달(고3 11월)에 도착한 모습 · 방식마다 ${count}가족`)
print([
  ['방식', '실력', '하위10%', '상위10%', '목표', '판정', '통장(만)', '사이', '부부', '내 체력', '피곤', '스트레스', '의욕'],
  ...Object.entries(table).map(([way, rows]) => {
    const pick = (k) => rows.map((r) => r[k]),
      power = mean(pick('power')),
      goal = targets[way],
      ok = !goal || (power >= goal[0] && power <= goal[1])
    if (!ok) missed++
    return [
      way,
      power.toFixed(1),
      at(pick('power'), 0.1).toFixed(1),
      at(pick('power'), 0.9).toFixed(1),
      goal ? goal.join('~') : '없음',
      !goal ? '-' : ok ? '맞음' : power < goal[0] ? '낮다' : '높다',
      won(mean(pick('cash'))),
      mean(pick('trust')).toFixed(0),
      mean(pick('couple')).toFixed(0),
      mean(pick('body')).toFixed(0),
      mean(pick('tired')).toFixed(0),
      mean(pick('stress')).toFixed(0),
      mean(pick('drive')).toFixed(0),
    ]
  }),
])
console.log('\n얼마나 자주 멈추나 · 초5 3월부터 수능 전달까지')
print([
  ['방식', '한 달에 멈춘 횟수', '저절로 지나간 일', '방향 고르기', '이야기', '위기(한 판)', '마이너스 통장(달)', '가장 낮은 통장'],
  ...Object.entries(table).map(([way, rows]) => {
    const per = (k) => (mean(rows.map((r) => r[k])) / rows[0].months).toFixed(2)
    return [
      way,
      per('stops'),
      per('passes'),
      per('seasons'),
      per('stories'),
      mean(rows.map((r) => r.crises)).toFixed(1),
      mean(rows.map((r) => r.red)).toFixed(1),
      won(mean(rows.map((r) => r.lowest))),
    ]
  }),
])
console.log('\n실력이 자라는 길과 형편')
print([
  ['방식', '중1 시작', '고1 시작', '고3 시작', '수능 달', '일이 바로 올려 준 점수', '넉넉한 집 통장', '맞벌이 집 통장', '빠듯한 집 통장'],
  ...Object.entries(table).map(([way, rows]) => [
    way,
    ...[48, 84, 108].map((t) => mean(rows.map((r) => r.marks[t])).toFixed(1)),
    mean(rows.map((r) => r.power)).toFixed(1),
    mean(rows.map((r) => r.gift)).toFixed(1),
    ...[0, 1, 2].map((d) => won(mean(rows.filter((r) => r.diff === d).map((r) => r.cash)))),
  ]),
])
// 공부만 시키는 쪽이 늘 이기면 고를 까닭이 없다. 순서도 함께 본다.
const power = (way) => mean(table[way].map((r) => r.power))
const order = [
  ['읽는 공부 가 공부 보다 5점 넘게 높다', power('읽는 공부') - power('공부') > 5],
  ['골고루 가 다 시키기 보다 높다', power('골고루') > power('다 시키기')],
  ['공부 가 다 시키기 보다 높다', power('공부') > power('다 시키기')],
  ['다 시키기 가 방치 보다 높다', power('다 시키기') > power('방치')],
  ['공부 와 골고루 는 12점 넘게 벌어지지 않는다', power('공부') - power('골고루') < 12],
]
console.log('')
for (const [name, ok] of order) {
  console.log((ok ? '○ ' : '✕ ') + name)
  if (!ok) missed++
}
console.log(missed ? `\n목표에서 벗어난 것 ${missed}가지` + (missing.length ? ' (빠진 이야기 파일이 있어 다 들어온 뒤 다시 재야 한다)' : '') : '\n모두 목표 안이다.')
if (missed) process.exitCode = 1
