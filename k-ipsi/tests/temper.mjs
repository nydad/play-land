// 플레이어에게 보이지 않는 내부 수치는 출력하지 않는다. 실제 추첨으로 찾은 가족끼리 비교한다.
import { loadEngine } from './engine.mjs'
import assert from 'node:assert/strict'
const e = loadEngine()
const count = 2048
const types = new Set(),
  profiles = new Map(),
  styles = [0, 0],
  success = [0, 0],
  exams = [0, 0, 0]
const privateBits = /아이큐|성격 유형|aptitude|\b[EI][SN][TF][JP]\b|MBTI|\bIQ\b/i
const family = (seed, diff = 1, girl = 1, mom = 0) => e.makeFamily({ diff, girl, mom }, seed)
let combinations = 0,
  students = 0,
  months = 0
for (let seed = 0; seed < count; seed++) {
  const s = family(seed),
    fixed = s.temper
  const signature = JSON.stringify(fixed)
  if (!profiles.has(signature)) profiles.set(signature, seed)
  types.add(e.vibe(s))
  for (const diff of [0, 1, 2]) {
    const standard = family(seed, diff)
    for (const girl of [0, 1])
      for (const mom of [0, 1]) {
        const match = family(seed, diff, girl, mom)
        assert.equal(JSON.stringify(match.temper), signature)
        assert.equal(match.aptitude, standard.aptitude)
        assert.equal(match.affinity, standard.affinity)
        assert.deepEqual(match.interests, standard.interests)
        combinations++
      }
  }
  const school = family(seed)
  school.turn = 116
  exams[e.examDifficulty(school)]++
  e.clearMonth(s)
  const study = (lesson, pace = 1) => e.learningStyle(s, { ...s.plan, subject: 1, lesson, pace })
  const group = study(1),
    single = study(2)
  assert.equal(group.fit > single.fit, fixed.social)
  assert.equal(group.drain > single.drain, !fixed.social)
  assert.equal(study(1, 2).drain - group.drain, (fixed.sensitive ? 3 : 0) + (fixed.order ? 0 : 2))
  assert(!privateBits.test(group.story + single.story))
  styles[+(group.fit > single.fit)]++
  const first = { enthusiasm: s.열정, trust: s.신뢰, stress: s.스트레스 }
  const invite = e.tellNeighbor(s, { key: 'success', frame: 'invite' }, false)
  const news = e.parentAction(s, { ...e.actions.find((a) => a.key === 'success'), frame: 'direct' })
  assert(news && !privateBits.test(invite.message + news.message))
  assert.equal(s.열정 > first.enthusiasm, fixed.competitive)
  assert.equal(s.신뢰 < first.trust, !fixed.competitive)
  assert(s.스트레스 > first.stress)
  assert(invite.fx.includes(fixed.order || fixed.reason ? '자율' : '신뢰'))
  success[+(s.열정 > first.enthusiasm)]++
  assert.equal(JSON.stringify(s.temper), signature)
}
assert(exams.every(Boolean))
assert.equal(types.size, 16)
assert.equal(profiles.size, 128)
// 분류당 한 가정, 월별 정산만 실행하는 격리 검사다. 사건과 입시 일정은 paths.mjs에서 검증한다.
for (const [signature, seed] of profiles) {
  const s = family(seed),
    code = e.vibe(s)
  for (let turn = 0; turn < 119; turn++) {
    s.turn = turn
    e.clearMonth(s)
    s.plan.hobby = s.wish
    s.plan.lesson = turn % 3
    s.plan.pace = turn % 2
    assert(e.safePlan(s))
    const result = e.settlePlan(s)
    assert(result)
    assert(!privateBits.test(result.message))
    assert.equal(JSON.stringify(s.temper), signature)
    assert.equal(e.vibe(s), code)
    months++
  }
  students++
}
assert.equal(months, 128 * 119)
console.log(
  '출발값',
  count,
  '가족 설정',
  combinations,
  '네 글자 조합',
  types.size,
  '전체 성향 조합',
  profiles.size,
)
console.log('집단 수업의 학습 보정이 큰 경우', styles[1], '개인 수업 쪽', styles[0])
console.log('다른 집 소식을 처음 비교했을 때 열정 증가', success[1], '신뢰 하락', success[0])
console.log('본시험 물·평년·불', exams.join(' · '))
console.log('정산만 진행', students, '가정', months, '개월 동안 성향 고정 및 대사 비공개 통과')
