'use strict'
// 이야기 앞에 서는 놀이를 이야기와 이어 준다. 화면(DOM)은 모른다. 놀이마다 셈과 글은 play-*.js, 화면은 screen/ui-*.js 에 있다.
// (화면 파일 이름이 ui- 로 시작하는 까닭: 빌드와 시험이 폴더를 떼고 파일 이름만 보므로 engine 과 screen 에 같은 이름을 둘 수 없다.)
//
//   eventPlays.add(kind, { name, front, auto, stop })  놀이 하나를 올린다
//        name                        앨범과 시험에 보이는 이름
//        front(s, storyId, item)     이 이야기 앞에 설 날이면 true. 아무것도 바꾸지 않는다
//        auto(s, item)               화면 없이 끝낸다. 숫자를 움직이지 말고 { title, body, fx, scene, keep, album } 만 돌려준다
//        stop: true                  앞에 선 이야기가 저절로 지나가지 않는다
//   eventPlays.view(kind, open)      화면 파일이 여는 함수를 채운다. open(item) 은 처음에도, 하다 만 놀이를 다시 열 때도 불린다
//   eventPlays.front(s, item)        이 이야기 앞에 아직 안 한 놀이가 있으면 그 kind, 없으면 null
//   eventPlays.last(s, kind)         마지막 결과 { turn, …keep }. 이야기의 text, title, then 이 함수일 때 읽는다
//   eventPlays.close(s, item, 결과)   결과를 적고 숫자를 한 번만 움직인다. 화면(playKit.close)과 auto 가 함께 쓴다
//   eventPlays.auto(s, item)         화면 없이 끝낸다
//   eventPlays.duel(s, 이겼나)        {이웃}과 붙은 승부를 적는다. duels(s) 는 [이긴 수, 진 수]
//   eventPlays.tenth(p)              확률을 열에 몇으로 맞춘다(0.1~0.9). 셈에도 이 값을 쓴다
//   eventPlays.odds(p)               ‘열 번에 네 번’
const eventPlays = (() => {
  const book = {}
  const add = (kind, def) => {
    book[kind] = { ...def, kind }
  }
  const view = (kind, open) => {
    if (book[kind]) book[kind].open = open
  }
  function front(s, item) {
    if (item?.kind !== 'story' || !item.id || item.play?.done) return null
    // 하다가 닫은 놀이는 그 놀이로 다시 연다. 없어진 놀이가 남은 저장이면 새로 본다.
    if (book[item.play?.kind]) return item.play.kind
    return Object.keys(book).find((kind) => book[kind].front(s, item.id, item)) || null
  }
  const stops = (s, item) => !!book[front(s, item)]?.stop
  const last = (s, kind) => s.flags?.plays?.[kind] || null
  function close(s, item, r = {}) {
    if (item.play?.done) return []
    const kind = item.play?.kind || front(s, item)
    ;(s.flags.plays ||= {})[kind] = { turn: s.turn, ...r.keep }
    const moved = applyEffects(s, r.fx || '')
    if (r.title) {
      const seen = note(s, tell(s, r.title), tell(s, r.album || r.body || ''), r.scene?.place ?? 'living', !!r.album)
      Object.assign(seen, { who: r.scene?.who, face: r.scene?.face })
    }
    // 놀이하는 동안의 자잘한 기록은 이야기까지만 남긴다.
    item.play = { ...item.play, kind, done: true }
    return moved
  }
  function auto(s, item) {
    const kind = front(s, item)
    if (!kind) return false
    item.play = { ...item.play, kind }
    close(s, item, book[kind].auto(s, item) || {})
    return true
  }
  const duel = (s, won) => (s.flags.duels ||= []).push([s.turn, won ? 1 : 0])
  function duels(s) {
    const list = [
      ...(s.flags.duels || []).map((d) => d[1]),
      ...(s.flags.stages || []).filter((v) => v.rank && v.rival?.rank).map((v) => +(v.rank < v.rival.rank)),
    ]
    return [list.filter(Boolean).length, list.filter((n) => !n).length]
  }
  const counts = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']
  const tenth = (p) => Math.max(1, Math.min(9, Math.round(p * 10))) / 10
  const odds = (p) => `열 번에 ${counts[Math.round(tenth(p) * 10)]} 번`
  return { add, view, front, stops, last, close, auto, duel, duels, tenth, odds, all: () => Object.keys(book), of: (kind) => book[kind] }
})()
