// 고르기 전에 답이 보이는 이야기를 뽑는다. 화면에 뜨는 화살표를 그대로 읽는다.
//   node tools/one_answer.mjs [방식마다 가족 수] [--all] [--json] [--id=a-bag,b-door]
//
// 여러 집을 실제로 굴리면서 멈춰서 고르는 이야기를 만날 때마다 보기를 견준다. 많이 오는 이야기부터 고치려는 것이다.
//   답    휴대폰에 뜨는 표시만 보면 한 보기가 모든 면에서 다른 보기보다 같거나 낫다
//   기움  다 펴 보면 한 보기만 얻는 것이 크고 나머지는 모두 잃는 것이 더 크다
//   같음  두 보기에 뜨는 것이 똑같다
// 보이는 면: 화살표 수(▲ 하나에서 셋), 돈의 액수, 탈이 날 수 있다는 말, 시간표가 바뀐다는 말, ‘좋아한다’와 ‘싫어한다’.
// --all 은 굴리지 않고 모든 이야기를 보통 집에 한 번씩 물어본다. 드물게 오는 이야기까지 본다.
import { fileURLToPath } from 'node:url'
import { engine as e, familyOf, policyOf } from '../tests/engine.mjs'

const args = process.argv.slice(2),
  count = +(args.find((a) => /^\d+$/.test(a)) || 12),
  only = args.find((a) => a.startsWith('--id='))?.slice(5).split(',')

const cash = ['현금', '대학통장']
// 휴대폰에서 보기 밑에 붙는 표시. 가장 크게 움직이는 것, 그 반대쪽에서 가장 큰 것, 크게 잃는 것이다(flow.js 의 topMarks).
function phone(p) {
  const size = (c) => (cash.includes(c.key) ? (Math.abs(c.n) >= 50 ? 3.4 : Math.abs(c.n) >= 10 ? 2.9 : 1.2) : c.level + Math.min(0.09, Math.abs(c.n) / 300)),
    list = [...p.chips].sort((a, b) => size(b) - size(a)),
    lead = list.find((c) => size(c) >= 2 || !cash.includes(c.key)) || list[0]
  if (!lead) return []
  return [...new Set([lead, list.find((c) => c.good !== lead.good), ...list.filter((c) => !c.good && c.level >= 2)])].filter(Boolean)
}
// 보기 하나를 눈에 보이는 면들로 펼친다. 수가 클수록 좋다.
function faces(p, chips) {
  const f = {}
  for (const c of chips) f[c.key] = c.text ? c.n / 15 : c.level * (c.good ? 1 : -1)
  if (p.risk) f.탈 = -2
  if (p.like) f.마음 = p.like
  if (p.clue || p.safe) f.까닭 = 2
  if (p.vow) f.다짐 = p.vow.bad ? -3 : 2
  if (p.heat && p.heatShown) f.큰일 = -Math.sign(p.heat) * (Math.abs(p.heat) >= 16 ? 3 : Math.abs(p.heat) >= 8 ? 2 : 1)
  return f
}
const same = (a, b) => a.board === b.board && a.high === b.high && !a.dare && !b.dare
function gap(a, b, eye) {
  const x = faces(a, eye(a)),
    y = faces(b, eye(b))
  let ahead = 0,
    behind = 0
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const d = (x[k] || 0) - (y[k] || 0)
    if (d > 0.3) ahead += d
    if (d < -0.3) behind -= d
  }
  return { ahead, behind }
}
// 얻는 것에서 잃는 것을 뺀 것. 돈은 15만 원을, 과목은 반 점을 하나로 친다. 탈이 날 보기는 여섯을 깎는다.
const worth = (p) =>
  p.chips.reduce((n, c) => n + (c.good ? 1 : -1) * Math.abs(c.n) * (cash.includes(c.key) ? 1 / 15 : e.statSteps?.[c.key] || [...e.skills, '표현'].includes(c.key) ? 2 : 1), 0) -
  (p.risk ? 6 : 0) - (p.heat && p.heatShown ? p.heat / 2 : 0) + (p.clue || p.safe ? 5 : 0) + (p.board ? 3 : 0)
export function verdict(view) {
  // 아이가 어떻게 받아들일지 몰라서 물음표로 가린 것도 펴 놓고 견준다. 가린 덕에 줄어든 것을 고친 것으로 세지 않는다.
  const open = view.picks.filter((p) => !p.why).map((p) => (p.hidden ? { ...p, chips: [...p.chips, ...p.hidden.chips] } : p))
  if (view.only || open.length < 2) return ''
  const all = (p) => p.chips
  if (open.some((a) => open.every((b) => b === a || (same(a, b) && !gap(a, b, phone).behind && gap(a, b, phone).ahead)))) return '답'
  if (open.some((a) => open.some((b) => b !== a && same(a, b) && !gap(a, b, all).ahead && !gap(a, b, all).behind))) return '같음'
  const list = open.map(worth).sort((a, b) => b - a)
  // 하나만 좋다: 첫째는 얻고, 둘째부터는 다 잃고, 차이가 화살표 셋쯤 난다.
  if (list[0] >= 3 && list[1] <= 0 && list[0] - list[1] >= 9 && open.every((p) => !p.dare)) return '기움'
  return ''
}
// 아무 화면도 안 켜고 이야기 하나의 저울만 볼 때: --all --id=이름
const show = (view) =>
  view.picks
    .map((p) => `     ${p.why ? '×' : ' '} ${p.say}  (${worth(p).toFixed(0)}) ` + p.chips.map((c) => c.label + (c.text || (c.up ? '▲' : '▼').repeat(c.level))).join(' ') + (p.risk ? ' [탈]' : '') + (p.hidden ? ' [아직 모름]' : '') + (p.like ? (p.like > 0 ? ' [좋아함]' : ' [싫어함]') : '') + (p.board ? ' [' + p.board + ']' : ''))
    .join('\n')

function main() {
  const table = new Map(),
    add = (id, v, view) => {
      const row = table.get(id) || { id, n: 0, 답: 0, 기움: 0, 같음: 0, view: null }
      row.n++
      if (v) {
        row[v]++
        if (!row.view || v === '답') row.view = view
      } else if (only) row.view ||= view
      table.set(id, row)
    }
  let homes = 0
  if (args.includes('--all')) {
    const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
    Object.assign(s, { 현금: 1500, turn: 60 })
    for (const [id, story] of e.storyBook().all) {
      if (only && !only.includes(id)) continue
      try {
        const view = e.openStory(s, { kind: 'story', id })
        if (view && !e.isLight(story)) add(id, verdict(view), view)
      } catch {}
    }
    homes = 1
  } else
    for (const way of ['골고루', '읽는 공부', '공부', '아이 말대로'])
      for (let i = 0; i < count; i++) {
        const { options, seed } = familyOf(i + 7),
          s = e.startFamily(options, seed),
          policy = policyOf(way),
          awake = { ...policy, pick: e.autoPolicy('balance').pick }
        homes++
        for (let guard = 0, n = 0; s.turn < 120 && guard < 9000; guard++) {
          const item = e.current(s)
          if (!item) {
            e.weekTick(s)
            continue
          }
          if (item.kind === 'story' && !e.passOf(s, item)) {
            const view = e.openStory(s, item)
            if (view) add(item.id, verdict(view), view)
          }
          e.autoItem(s, item, n++ % 2 ? awake : policy)
        }
      }

  const rows = [...table.values()].sort((a, b) => b.답 + b.기움 + b.같음 - a.답 - a.기움 - a.같음 || b.n - a.n)
  const total = (k) => rows.reduce((n, r) => n + r[k], 0)
  if (args.includes('--json')) console.log(JSON.stringify(rows))
  else {
    for (const r of rows.filter((r) => (only ? only.includes(r.id) : r.답 + r.기움 + r.같음))) {
      console.log(`${r.id}  ${r.n}번 가운데 답 ${r.답} 기움 ${r.기움} 같음 ${r.같음}  ${r.view?.title || ''}`)
      if (r.view) console.log(show(r.view))
    }
    const per = (n) => (n / homes).toFixed(1)
    console.log(`\n${homes}집, 이야기 ${rows.length}편. 한 집에서 멈춰 고른 이야기 ${per(total('n'))}번 가운데 답 ${per(total('답'))}, 기움 ${per(total('기움'))}, 같음 ${per(total('같음'))}`)
    console.log(`한 번이라도 답이 보인 이야기 ${rows.filter((r) => r.답).length}편, 기움 ${rows.filter((r) => r.기움).length}편, 같음 ${rows.filter((r) => r.같음).length}편`)
  }
}
// 시험(tests/rules.mjs)은 verdict 만 빌려 쓴다.
if (process.argv[1] === fileURLToPath(import.meta.url)) main()
