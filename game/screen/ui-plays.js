'use strict'
// 이야기 앞에 서는 놀이들이 함께 쓰는 화면 도구. 셈과 약속은 engine/plays.js, 모양은 style/plays.css.
//   playKit.intro(item, { scene, tag, title, name, line, rule, start, go, skip })
//        첫 장. 규칙은 한 문장이다. 건너뛰기는 저절로 붙는다(skip 은 그 단추의 글)
//   playKit.board({ scene, name, line, html, pic })
//        놀이판. html 은 <div class="pl">…</div> 하나로 감싼다. pic: true 면 휴대폰에서도 그림과 말 상자를 남긴다(읽는 장면)
//   playKit.pick(글, 할 일, 모양, 자동)   단추. 자동이 참이면 data-auto 를 붙인다. 자동 플레이는 화면마다 그 하나를 누른다
//   playKit.save(item, {…})             item.play 에 합쳐 넣고 저장한다. 누를 때마다 부른다
//   playKit.at(item)                    지금까지 저장한 것. 처음이면 {}
//   playKit.close(item, { title, body, fx, scene, keep, album })
//        끝. keep 은 s.flags.plays[kind] 에, album 은 앨범에 남길 글. 결과 종이는 ‘확인’에서 서고, 누르면 같은 이야기가 열린다
//   playKit.skip(item)                  화면 없이 끝내고 짧은 결과 종이를 보여 준다
//   playKit.face(누구, 표정, 크기)        얼굴 그림
//   playKit.bar(이름, 값, 글)            .pl-row 한 줄
//   playKit.fresh(item)                 아직 이 놀이 화면인가. 기다렸다가 무엇을 할 때 먼저 본다
const playKit = (() => {
  const at = (item) => item.play || {}
  const pick = (text, fn, cls = '', auto = false) => {
    const html = btn(text, fn, cls)
    return auto ? html.replace('<button', '<button data-auto') : html
  }
  function store(item, bits) {
    item.play = { ...item.play, kind: item.play?.kind || eventPlays.front(s, item), ...bits }
    save()
  }
  function board({ scene, name = '', line = '', html, pic }) {
    miniKit.play(scene, name, line, pic ? 'pic' : 'board')
    $('book').dataset.game = 'play'
    $('book').classList.toggle('pl-mute', !line)
    write(html)
  }
  function intro(item, o) {
    store(item, {})
    miniKit.intro({
      fit: 'full',
      skip: '건너뛰기',
      ...o,
      pass: () => skip(item),
      picks: pick(tell(s, o.start), o.go, 'gold primary wide', true),
    })
  }
  function close(item, r) {
    miniRun = null
    if (item.play?.done) return render()
    const moved = eventPlays.close(s, item, r)
    if (typeof seasonTune === 'function') miniKit.song(seasonTune(s))
    // 끝난 놀이판의 단추가 남아 두 번 눌리지 않게 먼저 지운다.
    write('')
    if (r.title)
      s.queue.unshift({ kind: 'receipt', from: 'play', week: s.week, title: tell(s, r.title), body: tell(s, r.body), fx: '', moved, scene: r.scene })
    save()
    render()
  }
  function skip(item) {
    const kind = eventPlays.front(s, item)
    if (!kind) return render()
    item.play = { ...item.play, kind }
    close(item, eventPlays.of(kind).auto(s, item) || {})
  }
  const face = (who, mood = '', size = 56) => (typeof avatar === 'function' ? avatar(s, who, mood, size) : '')
  const bar = (name, value, text = Math.round(value), cls = '') =>
    `<p class="pl-row ${cls}" style="--v:${limit(value)}"><span>${name}</span><i></i><b>${text}</b></p>`
  const fresh = (item) => view === 'race' && current(s) === item && !item.play?.done
  return { at, pick, save: store, board, intro, close, skip, face, bar, fresh, odds: eventPlays.odds, tenth: eventPlays.tenth }
})()
// 이야기 앞의 놀이를 연다. 화면이 없는 놀이는 셈만 하고 지나간다.
eventPlays.open = (kind, item) => {
  const open = eventPlays.of(kind)?.open
  if (open) return open(item)
  eventPlays.auto(s, item)
  render()
}
