// 실제 초5부터 고2 설까지 진행한다. 대기열과 인물 설정은 고치지 않는다.
// 같은 10월에서 기숙 캠프와 동네 독서실 두 길을 모두 확인한다.
import { strict as assert } from 'node:assert'
import { engine as e } from './engine.mjs'

const start = e.startFamily({ name: '지우', girl: 1, mom: 0, diff: 0 }, 805260)
const p = e.autoPolicy('balance')
const auto = (s) => {
  const q = e.current(s)
  if (q) e.autoItem(s, q, p)
  else e.weekTick(s)
}
while (start.turn <= 103 && e.current(start)?.id !== 'd-winter') {
  const q = e.current(start)
  if (q?.id === 't-hamster') assert.ok(e.choose(start, q, 0))
  else auto(start)
}
assert.equal(e.current(start)?.id, 'd-winter', '10월 기숙 학원 선택')
const holiday = 'f-winter-camp'
for (const id of ['d-winter-camp', holiday]) {
  const event = e.storyOf(id)
  console.log(id, '자동 통과 대상', e.canPass(event), '필수', !!event.must, '후속으로 인식', e.followsUp(event))
}
function track(i) {
  const s = structuredClone(start)
  assert.ok(e.choose(s, e.current(s), i))
  const events = []
  while (s.turn <= 106) {
    const q = e.current(s)
    if (s.turn === 106 && q?.kind === 'story') {
      const v = e.openStory(s, q)
      events.push([q.id, s.week, v.title])
      if (q.id === 'd-winter-camp' || q.id === holiday) {
        assert.ok(e.choose(s, q, 0))
        continue
      }
    }
    auto(s)
  }
  console.log(i === 0 ? '기숙 학원' : '동네 독서실', JSON.stringify(events))
  return events.map((v) => v[0])
}
const camp = track(0),
  local = track(2)
assert.ok(camp.includes('d-winter-camp'), '외출 신청서가 오지 않았다')
assert.ok(!local.includes(holiday), '집에서 설을 보내는 가족에게 기숙 학원이 언급된다')
assert.ok(!camp.includes('f-winter'), '기숙 중에 아이와 함께 설을 보냈다')
assert.equal(camp.filter((id) => id === holiday).length, 1, '아이가 없는 설날이 한 번 와야 한다')
assert.ok(camp.indexOf('d-winter-camp') < camp.indexOf(holiday), '설날 전에 캠프에 들어가야 한다')
console.log('○ 두 길에서 외출 신청서와 설날 사건이 앞선 선택과 일치한다')
