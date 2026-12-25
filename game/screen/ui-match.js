'use strict'
// 승부의 날 넷의 화면: 수영 대회, 전교 회장 선거, 시 대회 100미터.
// 셈과 글은 engine/play-match.js, 함께 쓰는 도구는 screen/ui-plays.js, 모양은 style/plays.css.
// 누를 때마다 item.play 에 적는다. 셈이 모두 정해져 있어서, 닫았다 열어도 같은 자리에서 같은 결과로 이어진다.
{
  const kit = playKit,
    say = (text, tone = '') => `<p class="pl-say" data-tone="${tone}" aria-live="polite">${tell(s, text)}</p>`,
    foot = (html) => `<div class="pl-foot">${html}</div>`,
    next = (text, fn) => foot(kit.pick(tell(s, text), fn, 'gold primary wide', true)),
    dots = (n, all) => `<span class="pl-dots" role="img" aria-label="${n}칸">${Array.from({ length: all }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`,
    // 놀이판을 펴고, 같은 판에서는 종이만 새로 쓴다. 판을 새로 펴면 화면이 맨 위로 올라가 읽던 자리를 놓친다.
    lay = (scene, html, name = '', line = '') => kit.board({ scene, name, line, pic: !!line, html: `<div class="pl">${html}</div>` }),
    redo = (item, html) => (kit.fresh(item) ? write(`<div class="pl">${html}</div>`) : render())
  // 온몸 그림에서 얼굴만 오려 레인 위에 얹는다.
  const head = (size) => {
    const name = `mini-${s.family.girl ? 'girl' : 'boy'}${stage(s) + 1}`
    return `<i style="display:block;width:${size}px;height:${size}px;border:2px solid var(--ink);border-radius:50%;background-color:#fff4d7;box-sizing:border-box;${sheetCss(name, 4, 2, 0, stage(s) ? [0.42, 0.155, 0.2, 0.2] : [0.405, 0.3, 0.27, 0.27])}"></i>`
  }
  const badge = (no, size) =>
    `<i style="display:grid;place-items:center;width:${size}px;height:${size}px;border:${size < 22 ? 1 : 2}px solid var(--ink);border-radius:50%;background:#fff;color:var(--ink);font:700 ${size < 22 ? 12 : 15}px/1 Gal,monospace;box-sizing:border-box">${no}</i>`
  // 레인을 앞의 자리에 그려 놓고, 바로 다음에 지금 자리로 옮긴다. 그래야 달리는 것이 보인다.
  function lanes(kind, rows, was, { tall, size, mark = '', shift = 0, seat = 0, state = '', tight = false }) {
    const html = rows
      .map((r, i) => {
        const here = seat ? r.no === seat : r.mine,
          mine = rows.find((x) => x.mine),
          one = (x, face, dy = 0) => `<span data-to="${x.at.toFixed(3)}" style="--at:${(was?.find((w) => w.no === x.no)?.at ?? x.at).toFixed(3)};top:calc(50% + ${dy}px)">${face}</span>`
        return `<div class="pl-lane${r.mine ? ' mine' : ''}" style="height:${tall}px">${mark}${r.mine && seat ? '' : one(r, r.mine ? head(size) : badge(r.no, size), r.mine ? shift : 0)}${here && seat ? one(mine, head(size), 0).replace('<span', '<span class="pl-over"') : ''}</div>`
      })
      .join('')
    const mine = rows.find((row) => row.mine)
    const status = state || (rows.every((r) => r.at === 0) ? '출발 전' : `지금 ${1 + rows.filter((r) => !r.mine && r.at > mine.at).length}등`)
    return `<div class="pl-lanes ${kind}" style="gap:${tight ? 2 : 4}px" role="img" aria-label="${tell(s, '{아이} · ' + status)}">${html}</div>`
  }
  const glide = () =>
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('#paper [data-to]').forEach((n) => n.style.setProperty('--at', n.dataset.to))))
  const // 레인과 표의 줄은 화면이 길면 조금씩 커진다.
    grow = (from, rows, base, most) => Math.round(limit(base + (innerHeight - from) / rows, base, most)),
    laneSize = (n) => {
      const tall = n > 6 ? grow(640, 9, 28, 44) : grow(620, 7, 21, 48)
      return { tall, size: Math.min(36, tall - 3) }
    }
  // 순위표. open 은 아래에서부터 몇 줄을 열었나
  const table = (rows, open, name, time) =>
    `<ol class="pl-rank">${rows
      .map((r, i) => {
        const seen = i >= rows.length - open
        return `<li class="${r.mine && seen ? 'mine' : ''}" style="padding-block:2px;min-height:${rows.length > 6 ? grow(600, 10, 29, 46) : grow(560, 9, 32, 52)}px"><b>${r.place ? r.place + '등' : '실격'}</b><span>${seen ? name(r) : '…'}</span><span>${seen ? time(r) : ''}</span></li>`
      })
      .join('')}</ol>`

  // ── 수영 대회 ─────────────────────────────────────────
  const poolScene = () => ({ place: 'moments8:3', who: 'child', face: 'cheer', light: 'day' })
  function swimOpen(item) {
    const now = kit.at(item)
    if (now.board != null) return swimBoard(item, true)
    if (now.calls) return swimRace(item, null)
    const { nights, power } = matches.swim(s)
    kit.intro(item, {
      scene: poolScene(),
      tag: month(s) + '월 토요일',
      title: '구청 어린이 수영 대회',
      name: '배영 50미터 결승',
      line: s.turn > 29
        ? '8월에 하려던 대회가 이제야 열린다. {아이}은/는 4번 레인이다. 물속에선 소리가 안 들려서, 오는 길에 수건으로 신호를 정했다.'
        : '{아이}은/는 4번 레인이다. 귀가 물에 잠겨서 소리는 안 들려도, 누워서 가니까 관중석은 보인다. 그래서 수영장에 걸어가면서 수건 신호를 정했다.',
      rule: `힘은 정해져 있어요. 언제 세게 갈지 신호를 보내요. 세게 갈수록 옆으로 휘기 쉬워요.<br><b>6월부터 수영한 저녁 ${nights}번 → 힘 ${power}칸</b>`,
      start: '관중석 맨 앞에 선다',
      go: () => {
        kit.save(item, { calls: [] })
        swimRace(item, null)
      },
    })
  }
  function swimRace(item, was) {
    const calls = kit.at(item).calls,
      r = matches.swim(s, calls),
      last = r.steps.at(-1),
      size = laneSize(6),
      auto = r.drift ? 'straight' : r.left > 4 - r.at && !r.options[0].shut ? 'fast' : r.options[1].shut ? 'straight' : 'keep',
      mark = '<i style="position:absolute;left:50%;top:0;bottom:0;border-left:2px dashed #ffffffb0"></i>'
    const words = {
      fast: () => `1초쯤 빨라져요. ${kit.odds(r.bend).replace(/번$/, '번은')} 옆으로 휘어요`,
      keep: () => (r.drift ? '팔이 줄에 걸려서 느려져요' : '연습한 빠르기로 가요'),
      straight: () => (r.drift ? '한가운데로 돌아와요. 조금 느려져요' : '똑바로 가면서 힘을 아껴요. 조금 느려져요'),
    }
    const gap = r.ahead ? `앞과 ${Math.max(0.1, r.ahead.gap).toFixed(1)}초 차` : r.behind ? `뒤와 ${Math.max(0.1, r.behind.gap).toFixed(1)}초 차` : ''
    const picks = r.done
      ? next('전광판을 본다', () => {
          kit.save(item, { board: r.out ? 6 : 3 })
          swimBoard(item, true)
        })
      : `<div class="pl-picks" style="margin-top:auto">${r.options
          .map((o) =>
            kit.pick(`<span style="display:flex;justify-content:space-between;gap:8px">${o.name}${o.cost ? dots(o.cost, o.cost) : '<span style="font-size:15px;font-weight:400">힘 안 씀</span>'}</span><small>${o.shut ? '힘이 모자라요' : words[o.key]()}</small>`, () => {
              const kept = r.lanes
              kit.save(item, { calls: [...calls, o.key] })
              Sound.sfx(o.key === 'fast' ? 'whoosh' : 'tap')
              swimRace(item, kept)
            }, '', o.key === auto)
              .replace('<button', o.shut ? '<button disabled' : '<button'),
          )
          .join('')}</div>`
    const end = r.done && !r.out ? (Math.min(r.ahead?.gap ?? 9, r.behind?.gap ?? 9) < 0.5 ? ' 옆 레인과 거의 같이 벽을 짚었다.' : ' {아이}이/가 벽을 짚었다.') : ''
    lay(
      poolScene(),
      `<div class="pl-top"><span>남은 힘 ${dots(r.left, r.power)}</span><span>${r.out ? '옆 레인' : r.done ? '기록 확인 중' : last ? `${r.place}등${gap ? ', ' + gap : ''}` : '출발 전'}</span></div>` +
        lanes('pl-water', r.lanes, was, { ...size, mark, shift: r.drift === 1 ? 9 : 0, seat: r.out ? 5 : 0, state: r.out ? '옆 레인' : r.done ? '기록 확인 중' : '' }) +
        say(last ? last.say + (r.done ? end : r.at === 3 ? ` 10미터 남았다.${r.tired ? ' 지쳐서 힘이 한 칸 더 든다.' : ''}` : '') : r.ask, r.out || (last && last.drift > last.was.drift) ? 'bad' : last && last.place < last.was.place ? 'good' : '') +
        picks,
    )
    glide()
  }
  function swimBoard(item, back) {
    const now = kit.at(item),
      r = matches.swim(s, now.calls),
      rows = r.board,
      open = now.board,
      at = rows.findIndex((x) => x.mine),
      mineSeen = at >= rows.length - open,
      left = rows.length - open,
      go = (n) => () => {
        kit.save(item, { board: n })
        Sound.sfx('page')
        swimBoard(item)
      }
    const top = rows[0],
      line = !left
        ? r.out
          ? '4번은 실격이다. {아이}은/는 아직 숨이 차서 전광판을 못 봤다.'
          : `${rows[at].place}등이다. ${rows[at].time.toFixed(1)}초.`
        : mineSeen
          ? r.out
            ? '4번 줄에 실격이라고 떴다.'
            : `{아이} 이름이 ${matches.nth(rows[at].place)}에 떴다.`
          : left === 2
            ? `두 줄 남았는데 {아이} 이름이 아직 안 나왔다. 1등과 2등은 ${(rows[1].time - top.time).toFixed(1)}초 차이다.`
            : left === 1
              ? '한 줄 남았다. 그 줄이 {아이}이다.'
              : open
                ? '아직 {아이} 이름은 없다.'
                : '전광판이 아래 줄부터 하나씩 켜진다.'
    const html =
      '<div class="pl-top"><span>배영 50미터 결승</span></div>' +
      table(rows, open, (x) => (x.mine ? `4번 ${tell(s, '{이름}')}` : `${x.no}번 레인`), (x) => (x.time ? x.time.toFixed(1) + '초' : '')) +
      say(line, !left || mineSeen ? (r.out ? 'bad' : at < 3 ? 'good' : '') : '') +
      (!left
        ? next('{아이}을/를 만나러 내려간다', () => kit.close(item, matches.ends.swim(s, r)))
        : mineSeen
          ? next('남은 줄도 본다', go(rows.length))
          : open < 3
            ? next('아래 세 줄을 본다', go(3))
            : open === 3 && at < 2
              ? next('3등까지 본다', go(4))
              : next('나머지 순위를 본다', go(rows.length)))
    back || !open ? lay(poolScene(), html) : redo(item, html)
  }

  // ── 전교 회장 선거 ─────────────────────────────────────
  const eveScene = () => ({ place: 'kitchenNight', who: 'child', face: 'uneasy', light: 'night' }),
    chatScene = () => ({ place: 'moments8:7', who: 'none', light: 'day' })
  function voteOpen(item) {
    const now = kit.at(item)
    if (now.pledge) return voteCount(item)
    if (now.think) return votePledge(item)
    kit.intro(item, {
      scene: eveScene(),
      tag: '전교 회장 선거',
      title: '선거 전날 밤',
      name: '연설문',
      line: '연설은 1분이고 공약은 두 개까지 말할 수 있다. {아이}은/는 하나를 벌써 정했다. ‘화장실에 휴지가 안 떨어지게.’ 나머지 하나를 못 정해서 식탁에 앉아 있다.',
      rule: '학년마다 바라는 게 달라요. 표를 더 모을 공약을 하나 골라요.',
      start: '연설문을 같이 본다',
      go: () => {
        kit.save(item, { think: true })
        votePledge(item)
      },
    })
  }
  function votePledge(item) {
    const r = matches.vote(s),
      auto = matches.voteAuto(s)
    lay(
      eveScene(),
      '<div class="pl-top"><span>{아이}이/가 적어 온 쪽지</span></div>'.replace('{아이}이/가', tell(s, '{아이}이/가')) +
        `<p class="pl-note">${r.rows.map((c) => `<b>${c.grade}학년 ${c.size}명</b> ${c.note}`).join('<br>')}</p>` +
        say(`{이웃}은/는 급식에 치킨이 나오게 하겠다고 한다.${r.kind ? ' 교감 선생님은 점심시간이 짧다고 하신 적이 있다.' : ''}`) +
        `<div class="pl-picks" style="margin-top:auto">${Object.entries(matches.pledges)
          .map(([key, p]) =>
            kit.pick(`${p.name}<small>${tell(s, p.say)} ${tell(s, p.word)}${key === 'time' ? `. ${kit.odds(r.refuse).replace(/번$/, '번은')} 선생님이 안 된다고 하세요` : ''}</small>`, () => {
              kit.save(item, { pledge: key, open: 0 })
              voteCount(item)
            }, '', key === auto),
          )
          .join('')}</div>`,
    )
  }
  // 그 학년의 표를 보고 {아이}가 문자에 붙이는 한마디
  function cheerLine(r, k) {
    const row = r.rows[k],
      ahead = (n) => sum(r.rows.slice(0, n).map((x) => x.mine - x.foe)),
      gap = row.mine - row.foe,
      was = ahead(k),
      now = ahead(k + 1)
    if (k && was < 0 && now > 0) return '뒤집었어!!'
    if (k && was > 0 && now < 0) return '뒤집혔어…'
    if (now === 0) return '지금 완전 똑같아.'
    if (gap > 14) return ['애들이 엄청 찍어 줬어.', '와, 나 여기서 이렇게 많이 나왔어.'][k % 2]
    if (gap > 0) return ['조금 이겼어.', '여기도 내가 이겼어.'][was > 0 ? 1 : 0]
    if (gap === 0) return '여기는 똑같아.'
    if (gap < -14) return row.wish === 'meal' ? '치킨이 너무 셌어.' : '많이 졌어. 어떡해.'
    return row.wish === 'meal' ? '치킨이 셌어.' : '조금 졌어.'
  }
  function voteCount(item) {
    const now = kit.at(item),
      r = matches.vote(s, now.pledge, now.reply || ''),
      open = now.open || 0,
      seen = r.rows.slice(0, open),
      foe = tell(s, '{이웃이름}'),
      total = (key) => sum(seen.map((x) => x[key])),
      go = (bits) => () => {
        kit.save(item, bits)
        Sound.sfx('phone')
        voteCount(item)
      }
    const bar = (name, n, cls = '') => `<p class="pl-row ${cls}" style="--v:${n / 1.7}"><span>${name}</span><i></i><b>${n}표</b></p>`,
      row = seen.at(-1),
      asking = open === 2 && !now.reply,
      ended = open === 3
    const line = !open
      ? r.refused
        ? '아침에 문자가 먼저 왔다. “점심시간 공약은 선생님이 안 된대. 휴지만 말했어.” 이제 학교 방송으로 학년별 결과가 나온다.'
        : '다음 날 오후, 학년별 결과가 학교 방송으로 나온다. {아이}이/가 그때마다 문자를 보내기로 했다.'
      : ended
        ? r.won
          ? r.gap === 1
            ? '“나 됐어”<br>“한 표 차이야. 한 표!!”'
            : `“나 됐어”<br>“${r.mine} 대 ${r.foe}”`
          : `“졌어”<br>“${matches.many(r.gap)} 표”`
        : asking
          ? '“나 지금 화장실에 숨어 있어. 못 듣겠어.”'
          : now.reply
            ? matches.replies[now.reply].back
            : `“${row.grade}학년: ${row.mine > row.foe ? `나 ${row.mine}, ${foe} ${row.foe}` : `${foe} ${row.foe}, 나 ${row.mine}`}, 다른 애 ${row.other}. ${cheerLine(r, open - 1)}”`
    const sent = asking ? `“5학년: ${row.mine > row.foe ? `나 ${row.mine}, ${foe} ${row.foe}` : `${foe} ${row.foe}, 나 ${row.mine}`}, 다른 애 ${row.other}. ${cheerLine(r, 1)}”<br>` : ''
    const [won, lost] = eventPlays.duels(s),
      met = won + lost + 1
    const history = ended && met > 1 ? `<p class="pl-odds">${tell(s, `{이웃}과/와는 지금까지 ${matches.many(met)} 번 붙어서 ${won + +r.won ? `${matches.many(won + +r.won)} 번 이겼다` : '한 번도 못 이겼다'}.`)}</p>` : ''
    const html =
      `<div class="pl-top"><span>${ended ? '개표가 끝났다' : '학년별 개표'}</span><span>${ended ? '' : `남은 표 ${sum(r.rows.slice(open).map((x) => x.size))}`}</span></div>` +
      bar(tell(s, '{이름}'), total('mine')) +
      bar(foe, total('foe'), 'low') +
      bar('다른 애', total('other'), 'low') +
      (open ? `<p class="pl-note">${seen.map((x) => `<b>${x.grade}학년</b> ${tell(s, '{이름}')} ${x.mine} · ${foe} ${x.foe} · 다른 애 ${x.other}`).join('<br>')}</p>` : '') +
      say(sent + line, ended ? (r.won ? 'good' : 'bad') : '') +
      history +
      (asking
        ? `<div class="pl-picks" style="margin-top:auto">${Object.entries(matches.replies)
            .map(([key, p]) => kit.pick(`${p.say}<small>${p.word}</small>`, go({ reply: key }), '', key === 'out'))
            .join('')}</div>`
        : ended
          ? next(r.won ? '전화를 받는다' : '전화를 건다', () => {
              if (item.play?.done) return
              matches.voteTurn(s, item, r.won)
              eventPlays.duel(s, r.won)
              kit.close(item, matches.ends.vote(s, r))
            })
          : next(['첫 번째 문자를 연다', '다음 문자를 연다', '마지막 문자를 연다'][open], go({ open: open + 1 })))
    if (open && kit.fresh(item)) return redo(item, html)
    lay(chatScene(), html)
  }

  // ── 시 대회 100미터 ────────────────────────────────────
  const trackScene = () => ({ place: 'moments3:2', tag: '시 대회 운동장', who: 'child', face: 'uneasy', light: 'day' })
  function sprintOpen(item) {
    const now = kit.at(item)
    if (now.board != null) return sprintBoard(item, true)
    if (now.scene != null) return sprintRace(item, true)
    if (now.ready) return sprintCheer(item)
    if (now.tried) return sprintShoes(item)
    const { clue, nights } = matches.sprint(s)
    kit.intro(item, {
      scene: trackScene(),
      tag: stamp(s),
      title: '시 대회 100미터',
      name: '출발 10분 전',
      line: `${s.turn > 50 ? '5월부터 기다린 날이다. ' : ''}여덟 명 가운데 {아이}만 그냥 운동화다. 체육 선생님이 육상화를 한 켤레 빌려 오셨다. ${clue}`,
      rule: `신겨 볼 때마다 3분이 가요. 남은 시간에는 몸을 풀어요. 몸을 못 풀면 출발이 늦어요.${nights ? `<br><b>그동안 운동한 저녁 ${nights}번</b>` : ''}`,
      start: '신발을 받는다',
      go: () => {
        kit.save(item, { tried: [] })
        sprintShoes(item)
      },
    })
  }
  function sprintShoes(item) {
    const { tried } = kit.at(item),
      r = matches.sprint(s, tried),
      shut = r.left < 3,
      felt = { loose: '많이 헐거웠다', bit: '조금 헐거웠다', fit: '딱 맞았다', tight: '좀 꼈다', squeeze: '많이 꼈다', old: '편하지만 미끄럽다' },
      best = tried.length ? 0 : Math.max(1, ['', '조금', '한 치수', '두 치수'].findIndex((w) => w && r.clue.includes(w)))
    const warm = tried.length ? ['', '지금 뛰면 몸은 충분히 풀 수 있다.', '몸 풀 시간이 모자라서 출발이 조금 늦어진다.', '몸을 못 풀어서 출발이 많이 늦어진다.'][Math.min(3, tried.length)] : '하나를 골라서 신겨 본다.',
      risk = { bit: 0.3, loose: 0.8 }[r.feel?.key]
    const card = (shoe) => {
      const on = r.shoe === shoe,
        seen = tried.includes(shoe)
      return kit
        .pick(`${shoe ? `양말 ${matches.many(shoe)} 켤레` : '신던 운동화'}<small>${seen ? felt[matches.feelOf(r, shoe).key] : shoe ? '육상화를 신긴다' : '연습 때 신던 것'}</small>`, () => {
          kit.save(item, { tried: [...tried, shoe] })
          Sound.sfx('tap')
          sprintShoes(item)
        }, 'pl-card', !tried.length && shoe === best)
        .replace('<button', `<button data-state="${on ? 'on' : ''}"${on || shut ? ' disabled style="opacity:1"' : ''}`)
    }
    const html =
      `<div class="pl-top"><span>출발까지 ${r.left}분</span><span>${dots(Math.ceil(r.left / 3), 4)}</span></div>` +
      `<div class="pl-cards">${[1, 2, 3, 0].map(card).join('')}</div>` +
      `<p class="pl-odds">${warm}${risk ? ` ${kit.odds(risk).replace(/번$/, '번은')} 뛰다가 벗겨진다.` : ''}</p>` +
      foot(
        kit
          .pick(tried.length ? '이걸로 뛴다' : '아직 안 신겨 봤어요', () => {
            kit.save(item, { ready: true })
            sprintCheer(item)
          }, 'gold primary wide', !!tried.length)
          .replace('<button', tried.length ? '<button' : '<button disabled'),
      )
    lay(trackScene(), html, r.feel ? shoeSay(r.shoe) : '빌린 육상화', r.feel ? r.feel.say : `${r.clue} 양말을 겹쳐 신으면 맞을 것 같다.`)
  }
  const shoeSay = (shoe) => (shoe ? `양말 ${matches.many(shoe)} 켤레에 육상화` : '신던 운동화')
  function sprintCheer(item) {
    const known = (key) => {
      const like = s.known[matches.cheers[key].mark] || 0
      return !like ? '' : key === 'push' ? (like > 0 ? '밀어주면 더 힘을 내는 아이예요' : '밀어붙이면 굳는 아이예요') : key === 'treat' ? (like > 0 ? '웃으면 몸이 풀리는 아이예요' : '이럴 때 농담은 안 좋아해요') : ''
    }
    const words = { steady: '하던 대로 뛰어요. 꾸준한 아이일수록 잘 통해요', push: '더 빨라질 수도, 몸이 굳을 수도 있어요', treat: '긴장이 풀려요. 스트레스가 많을수록 잘 통해요' }
    lay(
      trackScene(),
      `<div class="pl-picks" style="margin-top:auto">${Object.entries(matches.cheers)
          .map(([key, c]) =>
            kit.pick(`${c.say}<small>${known(key) || words[key]}</small>`, () => {
              kit.save(item, { cheer: key, scene: 0 })
              sprintRace(item, true)
            }, '', key === 'steady'),
          )
          .join('')}</div>`,
      '출발 직전',
      '5번 줄에 선 {아이}이/가 나를 돌아봤다. 한마디 할 시간은 있다.',
    )
  }
  function cheerBack(r) {
    if (r.cheer === 'push') return r.help < -0.1 ? '{아이}이/가 옆 줄을 한 번 보더니 이를 꽉 물었다.' : r.help > 0 ? '{아이} 어깨가 올라갔다. 괜한 말을 했나 싶다.' : '{아이}이/가 고개를 끄덕였다.'
    if (r.cheer === 'treat') return r.help < -0.05 ? '{아이}이/가 웃었다. 올라가 있던 어깨가 내려왔다.' : '“지금 떡볶이 얘기를 왜 해.” 그래도 조금 웃는다.'
    return r.help < -0.1 ? '“응. 연습한 대로.” {아이}이/가 신발 끈을 한 번 더 봤다.' : '{아이}이/가 고개를 끄덕이고 앞을 봤다.'
  }
  // 출발선, 출발, 60미터, 결승선. 출발하고 나서 관중석에서 한마디 외친다.
  function sprintRace(item, fresh) {
    const now = kit.at(item),
      r = matches.sprint(s, now.tried, now.cheer, now.shout),
      k = now.scene - 1,
      line = [1, 2, 3, 4, 5, 6, 7, 8].map((no) => ({ no, mine: no === 5, at: 0 })),
      here = k < 0 ? line : r.scenes[k].lanes,
      was = k < 0 ? null : k ? r.scenes[k - 1].lanes : line,
      tight = k === 0 && innerWidth <= 810 && innerHeight <= 720,
      track = tight ? { tall: innerHeight < 600 ? 20 : 24, size: innerHeight < 600 ? 19 : 22 } : laneSize(8)
    const html =
      `<div class="pl-top"><span>${['출발선', '출발 · 응원 한마디', '60미터', '결승선'][k + 1]}</span><span>${k < 0 ? '5번 줄' : k === 2 ? '' : `지금 ${r.scenes[k].place}등`}</span></div>` +
      lanes('pl-track', here, fresh ? null : was, { ...track, tight, state: k === 2 ? '기록 확인 중' : '' }) +
      say(k < 0 ? cheerBack(r) : matches.sprintSay(s, r, k), k === 1 && r.off ? 'bad' : '') +
      (k === 0
        ? `<div class="pl-picks pl-call">${Object.entries(matches.shouts)
            .map(([key, c]) =>
              kit.pick(`${c.say}<small>${tell(s, c.note)}</small>`, () => {
                kit.save(item, { shout: key, scene: 2 })
                Sound.sfx('whoosh')
                sprintRace(item)
              }, '', key === 'hush'),
            )
            .join('')}</div>`
        : k < 2
        ? next(k < 0 ? '출발 신호를 기다린다' : '다음 장면', () => {
            kit.save(item, { scene: now.scene + 1 })
            Sound.sfx(k < 0 ? 'bell' : 'whoosh')
            sprintRace(item)
          })
        : next('기록판을 본다', () => {
            kit.save(item, { board: 1 })
            sprintBoard(item, true)
          }))
    fresh ? lay(trackScene(), html) : redo(item, html)
    glide()
  }
  function sprintBoard(item, fresh) {
    const now = kit.at(item),
      r = matches.sprint(s, now.tried, now.cheer, now.shout),
      open = [0, 5, 8][now.board],
      at = r.board.findIndex((x) => x.mine),
      seen = at >= 8 - open
    const line = !now.board
      ? '기록판이 아래쪽부터 채워진다.'
      : now.board === 1
        ? seen
          ? `{아이} 이름은 ${r.place}등에 있다.`
          : '아래 다섯 줄에 {아이} 이름이 없다. 그러면 남은 자리는 셋이다.'
        : at < 3
          ? `${['1등이다. 금메달!', '2등이다. 은메달!', '3등이다. 동메달!'][at]} ${matches.clockSay(r.time)}.`
          : r.off
            ? `${r.place}등이다. 신발 한 짝 없이 ${matches.clockSay(r.time)}에 들어왔다.`
            : `${r.place}등, ${matches.clockSay(r.time)}이다.`
    const html =
      '<div class="pl-top"><span>100미터 기록판</span></div>' +
      table(r.board, open, (x) => (x.mine ? `5번 줄 ${tell(s, '{이름}')}` : `${x.no}번 줄`), (x) => matches.clockSay(x.time)) +
      say(line, now.board === 2 ? (at < 3 ? 'good' : r.off ? 'bad' : '') : '') +
      (now.board < 2
        ? next(now.board ? '위의 세 줄을 본다' : '아래 다섯 줄부터 본다', () => {
            kit.save(item, { board: now.board + 1 })
            Sound.sfx('page')
            sprintBoard(item)
          })
        : next('{아이}한테 간다', () => kit.close(item, matches.ends.sprint(s, r))))
    fresh ? lay(trackScene(), html) : redo(item, html)
  }

  eventPlays.view('swim', swimOpen)
  eventPlays.view('vote', voteOpen)
  eventPlays.view('sprint', sprintOpen)
}
