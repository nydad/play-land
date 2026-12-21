// paths.mjs --audit로 기록한 각 집의 현역 119개월. 한 판 안의 앞뒤를 비교한다.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { runs } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert(runs.length > 0)
const totals = new Map()
for (const run of runs) {
  const story = Object.keys(run.counts)
    .filter((k) => k.startsWith('arc/'))
    .map((k) => k.slice(4))
  const has = (key) => story.includes(key)
  const explain = (...ids) => '가정 ' + run.seed + ' · ' + ids.join(' → ')
  for (const key of story) {
    assert.equal(run.counts['arc/' + key], 1, explain(key))
    totals.set(key, 1 + (totals.get(key) || 0))
  }
  function sequence(...names) {
    const indexes = names.map((k) => story.indexOf(k))
    assert(
      indexes.every((x) => x < 0) || indexes.every((x, i) => x >= 0 && (!i || x > indexes[i - 1])),
      explain(...names),
    )
  }
  function branch(start, ...options) {
    const selected = options.filter(has)
    assert.equal(selected.length, Number(has(start)), explain(start, ...options))
    if (has(start))
      assert(story.indexOf(start) < story.indexOf(selected[0]), explain(start, ...selected))
  }
  sequence('acne', 'mirror', 'photo')
  sequence('smoke', 'smokeHelp', 'smokeLater')
  assert(!(has('peer') && has('smoke')), explain('peer', 'smoke'))
  assert(!(has('dates') && has('friendOnly')), explain('dates', 'friendOnly'))
  if (has('crush')) assert(has('dates') || has('friendOnly'), explain('crush'))
  if (has('dates')) assert(has('crush'), explain('crush', 'dates'))
  sequence('dates', 'dateExam', 'dateFuture')
  branch('dateFuture', 'part', 'stay')
  sequence('stay', 'lateTrain')
  branch('lateTrain', 'librarySeat', 'stayFriends')
  if (has('sharedRadio')) {
    assert((has('part') || has('friendOnly')) && !has('stay'), explain('sharedRadio'))
  }
  branch('sharedRadio', 'noteAgain', 'schoolFriends')
  sequence('spat', 'reconcile')
  sequence('myStory', 'chalk')
  branch('myStory', 'silence', 'compareAgain')
  branch('missedCall', 'sideDish', 'togetherDinner')
  branch('radioDay', 'patchAudio', 'endCredit')
  sequence('moved', 'townWalk')
  sequence('tutor', 'tutor2')
  sequence('health', 'makeup')
  sequence('loan', 'settle')
  sequence('bus', 'ride')
  sequence('camera', 'cut', 'cinema')
  sequence('team', 'team2')
  sequence('social', 'social2')
  sequence('elder', 'elder2')
  sequence('reading', 'author')
  sequence('wish', 'wish2')
  sequence('path', 'shadow')
  sequence('course', 'course2')
  sequence('switch', 'switch2')
  sequence('club', 'club2')
  sequence('work', 'work2')
}
const groups = {
  '진료·사진': ['acne', 'mirror', 'photo'],
  '흡연·상담·귀갓길': ['smoke', 'smokeHelp', 'smokeLater'],
  '교제·시험·거리': ['dates', 'dateExam', 'dateFuture'],
  '작별 또는 지속': ['part', 'stay'],
  '고교에서 교제 지속 또는 친구': ['lateTrain', 'librarySeat', 'stayFriends'],
  '두 번째 호감과 응답': ['sharedRadio', 'noteAgain', 'schoolFriends'],
  '부부 갈등·사과': ['spat', 'reconcile'],
  '비교 이야기·식탁 또는 방문 앞': ['myStory', 'silence', 'compareAgain'],
  '픽업 당번·후속 두 장면': ['missedCall', 'sideDish', 'togetherDinner'],
  '방송부·후속 두 장면': ['radioDay', 'patchAudio', 'endCredit'],
}
for (const [name, items] of Object.entries(groups)) {
  const counts = items.map((k) => totals.get(k) || 0)
  if (runs.length >= 360)
    assert(
      counts.every((x) => x > 0),
      name,
    )
  console.log(name, counts.join(' · '))
}
console.log(runs.length, '가정 · 연속 이야기의 순서와 양립할 수 없는 갈래 검사 통과')
