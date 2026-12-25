// 같은 집을 고3 9월까지 키우고, 수시 원서를 보내기 직전에 갈라 첫 봉투만 바꾼다.
// 저장소 루트에서 node "$QA/calibration.mjs" 24 > calibration.ndjson
// 방향은 가구마다 형편별로 순환시킨다. 사람의 실제 선택이나 입시 결과를 추정하는 실험이 아니다.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
const { engine: e } = await import(pathToFileURL(resolve('tests/engine.mjs')))
// 실제 원서 화면에서 이름표를 붙이는 부분만 원본 그대로 호출한다. 판단 과정에서 HTML은 만들지 않는다.
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
const ad = readFileSync('game/screen/admissions.js','utf8')
const cut = ad.slice(ad.indexOf('  const fits = fitNames.map('),ad.indexOf('  const floorShy = (c) =>'))
assert.ok(cut.includes('const plan = (c, regular)'))
const display=runInThisContext('(s,c)=>{'+cut+';return plan(c,false)}')
const n = Number(process.argv[2] ?? 1),
  start = Number(process.argv[3] ?? 0)
function step(s, p) {
  const q = e.current(s)
  if (q) e.autoItem(s, q, p)
  else e.weekTick(s)
}
for (let i = start; i < start + n; i++)
  for (let diff = 0; diff < 3; diff++) {
    const key = e.autoWays[(Math.floor(i / 4) + (i % 4) + diff * 2) % 6].key
    const seed = 510007 + i * 7919,
      meta = { i, diff, key, seed }
    const a = e.startFamily({ name: '지우', girl: i % 2, mom: (i >> 1) % 2, diff }, seed)
    for (let k = 0; !a.end && e.current(a)?.kind !== 'apply'; k++) {
      assert.ok(k < 7000)
      step(a, e.autoPolicy(key))
    }
    if (a.end || a.turn !== 114) {
      console.log(JSON.stringify({ ...meta, skip: a.turn }))
      continue
    }
    assert.equal(a.picks.length, 0)
    const plan = e.autoOther(a, e.current(a), key)
    const candidates = e.colleges
      .filter((c) => e.suits(a, c) && !e.canApply(a, c.id, []))
      .map((c) => ({ id: c.id, ...e.fitAt(a, c) }))
    const choices = []
    for (const mode of ['auto', 'close', 'bold', 'safe']) {
      const s = structuredClone(a)
      const policy = e.autoPolicy(key)
      if (mode !== 'auto') {
        const priority = mode === 'bold' ? [1, 0, 2, 3] : mode === 'safe' ? [3, 2, 1, 0] : [2, 1, 3, 0]
        const order = [...candidates].sort(
          (x, y) => priority.indexOf(x.level) - priority.indexOf(y.level) || Math.abs(x.delta) - Math.abs(y.delta) || x.id - y.id,
        )
        for (const { id } of order) if (s.picks.length < plan.ids.length && !e.canApply(s, id)) s.picks.push(id)
      }
      assert.equal(e.current(s).kind, 'apply')
      step(s, policy)
      if (mode === 'auto') assert.deepEqual(s.picks, plan.ids)
      const ids = [...s.picks],
        levels = ids.map((id) => e.fitAt(a, e.colleges[id]).level)
      let regular = false,
        offers = null,
        actual = null,
        got = null
      for (let k = 0; !s.end; k++) {
        assert.ok(k < 2500)
        const q = e.current(s)
        if (q?.kind === 'regular' && s.turn < 120) regular = true
        if (q?.kind === 'decisions' && !q.regular && s.turn < 120) {
          step(s, policy)
          offers = s.offers.length
          assert.equal(actual,null)
          assert.deepEqual(s.outcomes.map(v=>v.id),ids)
          actual = s.outcomes.map(({id,win,call,wait,result})=>({id,win,call,wait,result,school:e.colleges[id].school, kind:e.colleges[id].kind}))
        } else step(s, policy)
        if (got == null && s.registered != null) got = s.turn
      }
      const { head, headline, title, tie } = s.end
      choices.push({
        mode,
        ids,
        levels,
        regular,
        offers,
        actual:actual?.map((o,k)=>{
          const t=display(a,e.colleges[o.id])
          return {...o,label:t.fit[0],shown:t.floor===false?'최저 모자람':t.fit[0],know:t.know,was:t.was,now:t.now?.odds??null}
        }),
        got,
        retake: s.turn > 119,
        route: s.junior ? '전문대' : s.registered != null ? '대학' : '다른 길',
        college: s.registered,
        title,
        headline: headline || head,
        tie,
      })
    }
    console.log(JSON.stringify({ ...meta, turn: a.turn, info: a.정보, grade: e.gradeNow(a), limit: plan.ids.length, choices }))
  }
