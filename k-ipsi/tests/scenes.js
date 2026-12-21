// 실제 달력에서 찾은 사건 직전 상태로 돌아가 두 선택을 각각 누른다.
function exerciseScenes(batch) {
  const report = []
  const check = (ok, reason) => {
    if (!ok) throw new Error(reason)
  }
  const intact = (badge) => {
    const body = $('book').innerText
    check(
      !/NaN|Infinity|undefined|아이큐|IQ|aptitude|\b[EI][SN][TF][JP]\b/.test(body),
      badge + ' 잘못된 표시',
    )
    check(document.documentElement.scrollWidth <= innerWidth + 1, badge + ' 가로 넘침')
    check(
      [...document.querySelectorAll('#paper button')].some((b) => !b.disabled && b.offsetHeight > 0),
      badge + ' 누를 수 있는 곳 없음',
    )
    check(tableau.place >= 0 && tableau.place < locationNames.length, badge + ' 장면')
    check(gallery[bgName(tableau.place)].naturalWidth > 0, badge + ' 배경')
  }
  for (const [key, raw] of batch) {
    const out = { key, choices: [] }
    for (const choice of [0, 1]) {
      const mark = key + '-' + choice
      s = JSON.parse(raw)
      preview = false
      view = 'game'
      const item = s.queue[0]
      check(item.source + '/' + item.id === key, mark + ' 잘못된 순서')
      const entry = article(s, item)
      const baseline = s.현금
      const counts = s.log.length
      const pending = s.due.length
      const blocked = structuredClone(s)
      const expected = chooseArticle(blocked, item, choice)
      render()
      intact(mark)
      out.title = entry.title
      out.at = stamp(s)
      out.place = locationNames[tableau.place]
      const imageText = $('stage').getAttribute('aria-label')
      check(imageText.startsWith(out.place), mark + ' 대체 설명의 장소')
      if (['base/4', 'day/50'].includes(key)) check(out.place === '진료실', mark + ' 검사와 교정')
      if (key === 'arc/mirror') check(out.place === '피부과 대기실', mark + ' 피부과 상담')
      if (['parents', 'selfOnly', 'partnerOnly'].includes(tableau.who)) {
        check(!imageText.includes(s.name), mark + ' 부모만 있는 장면')
        if (tableau.who === 'partnerOnly')
          check(imageText.endsWith(parents(s)[1]), mark + ' 배우자 호칭')
      } else if (year(s) === 10 && tableau.who !== 'none') {
        check(imageText.includes('재수생 ' + s.name), mark + ' 졸업 뒤 재수')
      }
      out.mood = tableau.mood
      out.seed = s.seed
      const opts = [...$('paper').querySelectorAll('button.option')]
      check(opts.length === 2 && !opts[choice].disabled, mark + ' 선택 불가')
      const button = opts[choice]
      const [label, fx, next] = entry.options[choice]
      check(button.textContent.includes(label), mark + ' 표시된 선택')
      button.click()
      intact(mark + ' 결과')
      const slip = s.queue[0]
      check(slip.kind === 'receipt' && slip.body && slip.body === expected.body, mark + ' 응답 불일치')
      check($('caption').innerText.includes(slip.body), mark + ' 대사 누락')
      check(s.log.length === Math.min(150, counts + 1) && s.log[0].title === entry.title, mark + ' 기록')
      check(!s.end && read(slot).queue[0].body === slip.body, mark + ' 결과 저장')
      for (const k of [
        ...skills,
        '현금',
        '열정',
        '신뢰',
        '스트레스',
        '성실',
        '피로',
        '부부',
        '예민',
        '배우자',
      ]) {
        check(Number.isFinite(s[k]) && s[k] === blocked[k], mark + ' ' + k)
      }
      const json = JSON.stringify(s)
      button.click()
      check(JSON.stringify(s) === json, mark + ' 중복 반영')
      if (next) {
        const [delay, dest] = next.split(':')
        if (+delay)
          check(
            s.due.length > pending && s.due.some((x) => x.id === dest && x.turn === s.turn + +delay),
            mark + ' 다음 달',
          )
        else check(s.queue[1]?.kind === dest, mark + ' 바로 이어지는 조작')
      }
      s = read(slot)
      render()
      check(JSON.stringify(s) === json, mark + ' 복원 뒤 재정산')
      out.choices.push({
        label,
        fx: slip.fx,
        reply: slip.body,
        cash: s.현금 - baseline,
        next: next || s.queue[1]?.kind || '',
      })
      const forward = $('paper').querySelector('button.primary')
      check(forward, mark + ' 확인')
      forward.click()
      intact(mark + ' 다음 장면')
    }
    check(out.choices[0].label !== out.choices[1].label, key + ' 같은 행동')
    check(out.choices[0].reply !== out.choices[1].reply, key + ' 같은 대답')
    report.push(out)
  }
  return report
}
