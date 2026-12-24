// 짧은 판 ‘고3 한 해’의 카드에 낼 집을 찾는다. 이야기나 셈이 크게 바뀐 뒤에 한 번 돌린다.
//   node tools/last_year.mjs            지금 목록이 아직 맞는지 본다. 어긋난 집을 적는다
//   node tools/last_year.mjs --find 8   사정마다 여덟 집씩 새로 찾아 lastyear.js 의 homes 에 넣을 줄을 적는다
//   node tools/last_year.mjs --find 8 --only tired
import { engine as e } from '../tests/engine.mjs'

const L = e.lastYear,
  arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d),
  only = arg('--only', ''),
  kinds = Object.keys(L.kinds).filter((k) => !only || k === only)
// 씨앗 하나를 그 사정으로만 굴린다. 맞으면 집을, 아니면 null 을 돌려준다.
function tryOne(kind, [seed, girl, mom, diff, area]) {
  const g = L.grower({ kind, seed, options: { girl, mom, diff, area } })
  for (;;) {
    const r = g.step(0)
    if (r) return r.kind === kind && r.seed === seed ? r.z : null
    if (g.missed) return null
  }
}
if (!process.argv.includes('--find')) {
  let bad = 0
  for (const kind of kinds)
    for (const row of L.homes[kind].split(', ').filter(Boolean))
      if (!tryOne(kind, row.split(' ').map(Number))) {
        bad++
        console.log(`어긋남 ${kind} ${row}`)
      }
  console.log(bad ? `${bad}집이 어긋났다. --find 로 다시 찾는다.` : '목록의 집이 모두 카드의 말과 맞다.')
  process.exitCode = bad ? 1 : 0
} else {
  const want = +arg('--find', 8),
    // 형편마다 다달이 낼 만한 동네. 월세가 싼 데부터 잘라 쓴다.
    cheap = e.towns.map((v, i) => [v[2], i]).sort((a, b) => a[0] - b[0]).map((v) => v[1]),
    townsFor = [cheap.slice(2), cheap.slice(1, 7), cheap.slice(0, 4)]
  for (const kind of kinds) {
    const found = [],
      room = (d) => found.filter((v) => v[3] === d).length < Math.ceil(want / 3) + (kind === 'broke' ? 1 : 0)
    let tried = 0
    for (; found.length < want && tried < want * 14; tried++) {
      const diff = tried % 3
      if (!room(diff) && tried < want * 9) continue
      const seed = 1000 + tried * 7717 + kind.length * 101,
        row = [seed, (tried >> 1) & 1, e.randomAt(seed, 'mom') < 0.6 ? 1 : 0, diff, townsFor[diff][Math.floor(e.randomAt(seed, 'town') * townsFor[diff].length)]]
      if (tryOne(kind, row)) found.push(row)
    }
    console.log(`    ${kind}: '${found.map((v) => v.join(' ')).join(', ')}',`)
  }
}
