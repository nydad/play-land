// 시험들이 함께 쓰는 뒷받침. 화면 없이 셈과 이야기만 불러오고, 여러 가족을 여러 방식으로 굴린다.
// 게임을 흉내 낸 모델을 따로 만들지 않는다. 브라우저가 읽는 바로 그 파일을 같은 순서로 읽는다.
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInThisContext, Script } from 'node:vm'
import { codeOf, globalNames, root, seatOf } from '../build/web.mjs'
import { stop } from './kit.mjs'

// 읽는 것만으로는 화면(DOM)을 건드리지 않는 파일. 순서는 index.html 에서 가져온다.
const plain = new Set(
  `base words locations highs school aspiration careers endings homelater memories
  stories-a stories-b stories-c stories-d stories-e stories-f stories-z stories-g stories-p stories-q stories-m stories-n stories-y stories-r stories-s stories-l feed feed-home feed-n feed-y feed-r feed-l feed-kid feed-kid2 crises
  spells promises slides affairs forms senior affairs-a affairs-b affairs-c affairs-d affairs-e affairs-f affairs-g affairs-h affairs-i affairs-j affairs-k affairs-l affairs-m affairs-n affairs-o affairs-p affairs-q affairs-r affairs-s affairs-t affairs-u hear house nature leans clues-a clues-b clues-c clues-d clues-e after-a after-b after-c after-d yeardays backthen heir recall vows things buzz paths hearts bold gifts asks klass tease giftlines giftpicks asklines doorlines soonlines stories-u stories-v stories-w stories-q2 stories-z2 stories-hx stories-ho dares playdays plays play-home play-love play-match play-trip again diary thinglist buzzlines outlook course calendar examday once onlys seasonasks handed fund mind awards deadline lastyear`.split(/\s+/),
)
export const missing = []
// 상장 모음은 저장 칸을 읽는다. 화면 없이 돌 때는 늘 빈 칸이다.
globalThis.read ??= (_, def) => def
export const engine = load()
function load() {
  const page = readFileSync(resolve(root, 'index.html'), 'utf8')
  const order = [...page.matchAll(/<script src="(?:\w+\/)?([\w-]+)\.js">/g)].map((m) => m[1]).filter((n) => plain.has(n))
  const lost = [...plain].filter((n) => !order.includes(n))
  if (lost.length) stop('index.html 이 부르지 않는 엔진 파일: ' + lost.join(', '))
  const names = new Set()
  for (const name of order) {
    const file = name + '.js'
    if (!existsSync(resolve(root, seatOf(file)))) {
      missing.push(file)
      continue
    }
    const source = codeOf(file)
    try {
      new Script(source, { filename: file }).runInThisContext()
      for (const n of globalNames(source)) names.add(n)
    } catch (e) {
      stop(`${file} 을 읽지 못했다: ${String(e.stack || e).split('\n').slice(0, 5).join('\n')}`)
    }
  }
  return runInThisContext('({' + [...names].join(',') + '})')
}
export function sayMissing() {
  if (missing.length) console.log('! 아직 없는 파일을 빼고 돌린다: ' + missing.join(', '))
}

const e = engine
// 부모의 다섯 가지 방식. 계절마다 무엇을 고르는지만 다르다.
const crammed = ['academy:1', 'academy:2', 'tutor:0', 'academy:1', 'academy:4', 'tutor:1', 'academy:3']
// 화면에 적힌 것을 읽는 부모. 급한 데부터 돌보고, 힘든 철이 오면 그때만 맞춰 주고, 지치면 늦춘다.
const lackOf = (s) => {
  const [role, n] = [
    ['work', (350 - s.현금) / 350],
    ['us', Math.max((56 - s.부부) / 18, (50 - s.체력) / 16)],
    ['near', (64 - s.신뢰) / 18],
    ['info', (30 - s.정보) / 60],
  ].sort((a, b) => b[1] - a[1])[0]
  return n > 0 ? role : ['near', 'us', 'near', 'info'][Math.floor(s.turn / 3) % 4]
}
const careful = (s) => {
  // 벌어진 큰일과 내리막이 먼저다. 둘이면 하나는 방향으로, 하나는 내 시간으로 챙긴다.
  const now = e.troublesOf(s).filter((t) => t.kind !== 'spell')
  if (now.length) {
    const role = now.flatMap((t) => t.help.role || [])[0],
      dir = now.flatMap((t) => (t.help.role?.includes(role) ? [] : t.help.dir || []))[0]
    return { dir: dir || (s.피로 > 60 || s.현금 < 0 ? 'balance' : 'study'), role: role || lackOf(s) }
  }
  const help = s.spell && e.spells[s.spell.id].help
  if (help) return { dir: help.dir.includes('balance') ? 'balance' : help.dir[0], role: help.role[0] }
  return { dir: s.피로 > 66 || s.현금 < 0 ? 'balance' : 'study', role: lackOf(s) }
}
export const ways = {
  '아이 말대로': (s) => ({ dir: s.wishDir, role: 'near' }),
  골고루: (s) => ({ dir: 'balance', role: ['near', 'us', 'near', 'info'][Math.floor(s.turn / 3) % 4] }),
  '읽는 공부': careful,
  공부: () => ({ dir: 'study', role: 'near' }),
  '다 시키기': () => ({ dir: 'study', role: 'near', board: crammed }),
  방치: () => ({ dir: 'easy', role: 'work', board: Array(7).fill('rest') }),
}
export const policyOf = (way) => ({ ...e.plainPolicy, season: ways[way], other: office })

// 원서와 시험은 화면 파일이 맡는다. 여기서는 규칙만 지키며 가장 단순하게 지나간다.
export function office(s, item) {
  const near = (score, line) => (c) => [Math.abs(score(s, c) - line(c)), c]
  const sorted = (list) => list.sort((a, b) => a[0] - b[0]).map(([, c]) => c)
  if (item.kind === 'apply') {
    for (const c of sorted(e.colleges.map(near(e.earlyScore, (c) => c.bar)))) if (!e.canApply(s, c.id)) s.picks.push(c.id)
    s.scoreFreeze = e.freezeApplication(s)
  }
  if (item.kind === 'exam') s.sat = e.csat(s)
  if (item.kind === 'regular') {
    for (const c of sorted(e.colleges.map(near(e.regularScore, (c) => c.cut))))
      if (e.validRegular(s, [...s.regular, c.id])) s.regular.push(c.id)
    s.winterFreeze = e.freezeRegular(s)
  }
  if (item.kind === 'decisions') {
    e.captureOffers(s, !!item.regular)
    if (s.offers.length) s.registered = s.offers[0]
  }
}
// 마지막 가족회의. 붙은 곳에 가고, 못 붙었으면 셋에 한 집은 그대로 다른 길로, 나머지는 전문대로 간다.
export function leaveSchool(s, i) {
  const places = s.registered == null && i % 3 && s.credits >= 192 ? e.juniorPlaces(s) : []
  if (places.length) s.junior = places[i % places.length]
  return e.enroll(s, s.registered ?? -1)
}
// 이름은 받침 있는 것과 없는 것, 우리말과 영문을 섞는다.
// 처음 여섯 집은 형편에 맞는 동네에 살고, 그다음부터는 열한 동네에 돌아가며 산다.
const names = ['', '지우', '도현', '솔', '재이', '한결', 'Jay', '나윤']
export function familyOf(i) {
  const options = { girl: i % 2, mom: (i >> 1) % 2, diff: i % 3, name: names[i % names.length] }
  return { options: i < 6 ? options : { ...options, area: i % e.towns.length }, seed: 1000 + i * 77 }
}
