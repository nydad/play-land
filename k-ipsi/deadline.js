'use strict'
// 원서 마지막 날 오후. 창 두 개를 오가다 두 번 고르고, 한 장을 잊은 집은 마지막 60초를 진짜로 센다.
// 접수 번호는 원서를 정말 낼 때 issueReceipts 가 한 번만 만든다. 못 낸 한 장은 그 전에 봉투에서 뺀다.
function submissionPractice(s, regular, entries = []) {
  // 아이가 넣고 싶다고 한 곳은 급한 창에 둔다. 거기는 어떻게 해도 들어간다.
  const wish = currentApplicationTalk(s, regular)?.id,
    list = [...entries].sort((a, b) => (a === wish) - (b === wish))
  const one = list[0] ?? 0
  const two =
    (list.length > 1 && list.includes(wish) ? wish : list[1]) ??
    colleges.find(
      (c) => c.school !== colleges[one].school && (!regular || c.group !== colleges[one].group),
    )?.id ??
    (one + 3) % colleges.length
  return { kind: 'deadline', regular, ids: [one, two], step: 'white' }
}
// 여섯 시까지 번호를 못 받은 한 장. 봉투에서 빼고, 2월 마지막 밤에 다시 꺼내 볼 수 있게 적어 둔다.
function missDeadline(s, item) {
  const list = s[item.regular ? 'regular' : 'picks'],
    id = item.ids[0]
  if (list.includes(id)) list.splice(list.indexOf(id), 1)
  s.flags.missedMail = { year: year(s), regular: !!item.regular, id }
}
function deadlineView(item) {
  const K = admitKit,
    [late, soon] = item.ids,
    names = { 남은곳: colleges[late].title, 급한곳: colleges[soon].title, 값: item.regular ? 4 : 5 }
  const T = (text) => K.T(text, names)
  const steps = { white, chicken, awake, rush, over }
  if (!steps[item.step]) item.step = 'white'
  const tag = (item.regular ? '정시' : '수시') + ' 마지막 날'
  const clock = (time, limitAt) =>
    '<div class="ad-clock mid' +
    (limitAt - time < 16 ? ' late' : '') +
    '"><small>오후</small><b>' +
    K.clock(time) +
    '</b><small>' +
    (limitAt - time) +
    '분 남았다</small></div>'
  const sheets = (rows) =>
    '<div class="ad-sheets">' +
    rows
      .map(
        ([id, state, cls = '']) =>
          '<div class="ad-sheet ' + cls + '"><b>' + colleges[id].title + '</b><span>' + state + '</span></div>',
      )
      .join('') +
    '</div>'
  const texts = (list) => list.map((v) => ({ ...v, say: T(v.say), then: T(v.then), cost: T(v.cost) }))
  const next = (label, step) => () => btn(label, () => K.go(item, step), 'gold primary wide')
  K.music('tense')
  return steps[item.step]()

  // 4시 49분. 돈은 나갔는데 화면이 하얗다. 무엇을 누르느냐에 따라 돈이나 시간이 나간다.
  function white() {
    const got = item.said,
      rest = Math.max(0, s[item.regular ? 'regular' : 'picks'].length - 2)
    show(
      {
        // 노트북 그림은 한밤이라 오후 다섯 시에 안 맞는다. 처음부터 셋이 붙어 앉은 책상이다.
        place: 'desk',
        who: 'family',
        face: got ? 'home' : 'startled',
        tone: got ? 'smile' : 'upset',
      },
      T('{이름}'),
      got
        ? T('“원서 들어갔대. 들어갔으면 됐어.” {아이}이/가 얼른 뛰어가서 접수증부터 뽑아 왔다.')
        : T(
            '“하얘. 화면이 하얘.” 돈이 나갔다는 문자는 왔는데 접수 번호가 안 나왔다. {짝}이/가 “한 번 더 눌러 봐” 하면서 벌써 손을 뻗었다.',
          ),
      '',
      K.stay(item),
    )
    write(
      K.head(tag, got ? '접수 번호가 나왔다' : '돈을 냈는데 화면이 하얗다') +
        K.small(
          (rest ? '나머지 ' + K.count[rest] + ' 장은 세 시 전에 냈다. ' : '') +
            T('5시에 마감하는 {급한곳} 원서부터 썼다. 옛날 전화번호가 적혀 있어서 셋이 새 번호를 소리 내어 읽고 고쳤다.'),
        ) +
        clock(1009 + (got?.min || 0), 1020) +
        sheets([
          got ? [soon, '접수됐다', 'ok'] : [soon, '돈은 나갔다. 원서가 들어갔는지는 모른다', 'hot'],
          [late, '오후 6시까지. 쓰다가 저장해 뒀다'],
        ]),
    )
    const options = texts([
      {
        say: '손을 떼고 접수 내역부터 찾아본다',
        cost: '찾는 데 2분쯤 걸려요. 그동안 아무것도 안 누르고 참아야 해요.',
        fx: '신뢰+2 예민+2',
        then: '내역 맨 위에 {이름} 이름이 있었다. 벌써 들어가 있었던 거다. 한 번 더 눌렀으면 돈이 또 나갈 뻔했다.',
        min: 2,
      },
      {
        say: '한 번 더 누른다',
        cost: '화면이 바로 넘어갈 수도 있어요. 돈이 두 번 나갈 수도 있고요.',
        fx: '현금-' + names.값 + ' 스트레스+3',
        then: '문자가 또 왔다. 또 돈이 나갔다는 문자였다. 원서는 한 장만 들어갔고 {값}만 원은 돌려준다고 했다. 언제 돌려주는지는 안 알려 줬다.',
        min: 1,
        hide: '현금',
      },
      {
        say: '학부모 단톡방에 물어본다',
        cost: '우리만 이런 건지 알 수 있어요. 시간은 계속 가요.',
        fx: '정보+2 스트레스+4',
        then: '“저희도 하얘요”라는 답이 줄줄이 올라왔다. 다 읽고 나니 4시 58분이었다. 얼른 접수 내역을 열어 봤더니 {이름} 이름이 있었다.',
        min: 9,
      },
    ])
    choose('white', options, next('접수증을 냉장고에 붙인다', 'chicken'))
  }

  // 5시 8분. 접수증 한 장이 모자란 걸 알아채면 여기서 끝나고, 못 알아채면 5시 52분에 다시 만난다.
  function chicken() {
    const got = item.said
    show(
      {
        place: got ? 'desk' : 'living',
        who: 'family',
        face: got ? 'cheer' : 'home',
        tone: 'smile',
      },
      T(got ? '{이름}' : '{짝}'),
      T(
        got
          ? '“다 있다. 이제 진짜 다 냈다.” {아이}이/가 접수증을 나란히 붙이고 사진을 찍었다.'
          : '“끝났다! 치킨 시키자.” {짝}은/는 벌써 배달 앱을 열었다. {아이}은/는 접수증을 냉장고에 붙이고 있었다. 한 장이 모자랐다.',
      ),
      '',
      K.stay(item),
    )
    write(
      K.head(tag, got ? '마지막 접수 번호도 나왔다' : '치킨부터 시킬까?') +
        clock(got ? 1032 : 1028, 1080) +
        sheets([
          [soon, '접수됐다. 번호가 나왔다', 'ok'],
          got ? [late, '접수됐다. 번호가 나왔다', 'ok'] : [late, '오후 6시까지. 쓰다가 저장해 뒀다'],
        ]),
    )
    const options = texts([
      {
        say: '“접수증 한 장이 비는데?”',
        cost: '',
        fx: '신뢰+3 부부+2 현금-2',
        then: '{남은곳} 원서를 저장만 해 놓고 원서비를 안 냈다. 모르고 넘어갈 뻔했다. 5시 12분에 접수 번호를 받고 나서 치킨을 시켰다. 여섯 시 넘어서 온다는데 다 냈으니 급할 것도 없다.',
      },
      {
        say: '“두 마리 시켜. 오늘은 그래도 돼.”',
        cost: '셋 다 점심도 못 먹었어요.',
        fx: '현금-4 스트레스-3',
        step: 'awake',
      },
      {
        say: '“6시까지면 멀었네. 먹고 마저 하자.”',
        cost: '치킨은 5시 40분쯤 온대요.',
        fx: '현금-2 피로-2',
        step: 'awake',
      },
    ])
    choose('chicken', options, () => btn('다 냈으니 치킨을 기다린다', finish, 'gold primary wide'), '뭐라고 할까?')
  }

  // 5시 52분. 노트북은 꼭 이럴 때 업데이트를 한다.
  function awake() {
    show(
      { place: 'desk', who: 'family', face: 'startled', tone: 'upset' },
      T('{이름}'),
      T(
        '5시 52분에 {아이}이/가 벌떡 일어났다. “{남은곳} 안 냈잖아!” 셋 다 치킨을 한 조각씩 들고 있었다.',
      ),
      '',
      K.stay(item),
    )
    write(
      K.head(tag, '한 장이 남아 있었다') +
        '<p class="ad-did">노트북은 그새 꺼졌다. 켜는 데 2분, 업데이트에 4분, 비밀번호 찾는 데 1분이 갔다. 이제 5시 59분이다.</p>' +
        clock(1079, 1080) +
        K.small('여기서부터 60초는 진짜로 가요. 여섯 시가 되기 전에 접수 번호를 받아야 해요.'),
    )
    K.turn(
      K.foot(
        btn('“비켜 봐. 앉아, 앉아.”', () => K.go(item, 'rush', { left: 60, at: 0, ticks: [] }), 'gold primary wide'),
      ),
    )
  }

  // 진짜 60초. 맞는 창을 찾고, 확인란 셋을 누르고, 돈을 내고, 인증 번호를 고른다.
  function rush() {
    show(
      { place: 'desk', who: 'family', face: 'focus', tone: 'upset' },
      T('{짝}'),
      '“침착해. 침착하게, 빨리.”',
      // 초를 세는 동안에는 가족 줄을 깔지 않는다.
      ' ',
      K.stay(item),
    )
    write(
      K.head(tag + ', 5시 59분', T('{남은곳} 원서')) +
        '<div class="ad-rush"><div class="ad-clock mid late"><small>여섯 시까지</small><b id="ad-left">' +
        item.left +
        '</b><small>초</small></div><div class="ad-win"><div class="ad-tabs" id="ad-tabs"></div>' +
        '<div class="ad-page" id="ad-page"></div></div></div>',
    )
    const box = $('ad-left')
    const alive = () => box.isConnected && s.queue[0] === item
    const spend = (n) => {
      item.left = Math.max(0, item.left - n)
      save()
      box.textContent = item.left
    }
    const end = (won) => {
      if (!alive()) return
      if (!won) missDeadline(s, item)
      const moved = applyEffects(s, won ? '신뢰+3 부부+2 스트레스+3' : '신뢰-5 스트레스+6 예민+4')
      K.hear(won ? 'success' : 'fail')
      K.go(item, 'over', { won, fx: K.movedText(moved) })
    }
    const tick = () => {
      if (!alive()) return
      if (!$('pop').open) {
        spend(1)
        K.hear('tick')
        box.parentElement.classList.toggle('last', item.left < 11)
        if (!item.left) return end(false)
      }
      setTimeout(tick, 1000)
    }
    // 불러오는 동안에도 초는 간다. 기다리다 여섯 시가 되면 거기서 끝난다.
    const loading = (line, sec, then) => {
      $('ad-page').innerHTML =
        '<div class="ad-load"><p>' + line + '</p><div class="ad-gauge"></div></div>'
      const bar = $('ad-page').querySelector('.ad-gauge')
      let n = 0
      const step = () => {
        if (!bar.isConnected || !alive()) return
        bar.style.setProperty('--fill', (100 * n) / (sec * 2) + '%')
        if (n++ >= sec * 2) return then()
        setTimeout(step, 500)
      }
      step()
    }
    const page = (title, body, note = '') => {
      $('ad-page').innerHTML = '<h2>' + title + '</h2>' + body + '<p class="ad-slip" id="ad-slip" aria-live="polite">' + T(note) + '</p>'
    }
    const slip = (text, n) => {
      $('ad-slip').innerHTML = T(text) + ' <b>' + n + '초가 갔다.</b>'
      K.hear('bad')
      spend(n)
      if (!item.left) end(false)
    }
    // 창이 다섯 개 떠 있고 이름은 앞 몇 글자만 보인다.
    const tabs = [
      ['치킨 할인 쿠폰', '2천 원 할인 쿠폰이 떴다. 치킨은 벌써 왔다.'],
      [colleges[soon].school + ' 접수 완료', '여기는 아까 냈다. 급하면 꼭 이 창부터 누르게 된다.'],
      [colleges[late].school + ' 원서 쓰기', ''],
      ['오늘 날씨', '내일은 맑다고 한다. 지금 이걸 볼 때가 아니다.'],
      ['무릎 안 아프게 앉는 법', '{짝}이/가 보던 창이다. 이것도 아니다.'],
    ]
    const order = tabs.map((v, i) => [v, roll(s, '창' + i)]).sort((a, b) => a[1] - b[1]).map(([v]) => v)
    const showTabs = (on) => {
      $('ad-tabs').innerHTML = order.map((v) => '<i class="' + (on && !v[1] ? 'on' : '') + '">' + v[0] + '</i>').join('')
    }
    const stages = [
      () => {
        showTabs(false)
        page(
          '창이 다섯 개나 떠 있다',
          '<div class="ad-keys">' +
            order
              .map((v) =>
                btn(v[0], () => (v[1] ? slip(v[1], 4) : go(1)), 'ad-key'),
              )
              .join('') +
            '</div>',
          '원서를 쓰던 창은 어느 걸까?',
        )
      },
      () => {
        showTabs(true)
        const boxes = ['이름과 전화번호가 맞아요', '학과를 제대로 골랐어요', '한번 내면 못 고치는 걸 알아요']
        page(
          '확인했으면 모두 눌러 주세요',
          '<div class="ad-keys">' +
            boxes
              .map((v, i) =>
                btn(
                  '<i aria-hidden="true"></i>' + v,
                  () => {
                    if (!item.ticks.includes(i)) item.ticks.push(i)
                    K.hear('tick')
                    mark()
                  },
                  'ad-key check',
                ).replace('>', ' role="checkbox" aria-checked="false">'),
              )
              .join('') +
            '</div>' +
            btn('돈 내기', () => (item.ticks.length < 3 ? slip('‘모두 확인해 주세요.’ 안 누른 칸이 있었다.', 3) : go(2)), 'ad-press'),
        )
        const mark = () =>
          document.querySelectorAll('.ad-key.check').forEach((b, i) => {
            const ticked = item.ticks.includes(i)
            b.classList.toggle('on', ticked)
            b.setAttribute('aria-checked', ticked)
          })
        mark()
      },
      () =>
        loading(T('돈 내는 창을 부르고 있어요.<br>{짝}이/가 “빨리, 빨리” 하고 노트북에 대고 말했다.'), 6, () => go(3)),
      () => {
        const right = 1000 + Math.floor(roll(s, '인증 번호') * 8999),
          text = String(right)
        const near = [text, text[0] + text[2] + text[1] + text[3], text[1] + text[0] + text[2] + text[3], text.slice(0, 2) + text[3] + text[2]]
        const codes = [...new Set([...near, String((right + 90) % 9000 + 1000)])].slice(0, 3)
        codes.sort((a, b) => roll(s, '번호 자리' + a) - roll(s, '번호 자리' + b))
        page(
          '인증 번호를 눌러 주세요',
          '<p class="ad-code">' +
            T('{짝} 휴대폰으로 번호가 왔다. “불러 줄게. ') +
            [...text].map((n) => '영일이삼사오육칠팔구'[n]).join(', ') +
            '!”</p><div class="ad-keys three">' +
            codes
              .map((c) => btn(c, () => (c === text ? go(4) : slip('‘번호가 달라요.’ 새 번호를 다시 받았다. 같은 번호였다.', 6)), 'ad-key code'))
              .join('') +
            '</div>',
        )
      },
      () => loading('원서를 보내고 있어요.<br>셋 다 숨을 안 쉬었다.', 5, () => end(true)),
    ]
    const go = (n) => {
      item.at = n
      stages[n]()
    }
    go(item.at || 0)
    K.lookAt('.ad-rush')
    setTimeout(tick, 1000)
  }

  function over() {
    const won = item.won,
      left = s[item.regular ? 'regular' : 'picks'].length
    show(
      // 못 낸 날 무슨 말을 들었느냐에 따라 아이 얼굴이 달라진다.
      K.mood(item, {
        place: 'desk',
        who: 'family',
        face: won ? 'cheer' : 'quiet',
        tone: won ? 'smile' : 'awkward',
      }),
      T('{이름}'),
      T(
        won
          ? '“나왔다. 번호 나왔다!” 여섯 시까지 {초}초가 남아 있었다. 치킨은 다 식었는데 셋 다 맛있다고 했다.'
          : '‘접수 시간이 끝났습니다.’ 여섯 시가 되자 창이 저절로 닫혔다. {아이}이/가 까만 화면을 보고 말했다. “…닫혔어.”',
      ).replace('{초}', item.left),
      '',
      K.stay(item),
    )
    K.music(won ? 'warm' : 'sad')
    write(
      K.head(tag + ', 오후 6시', won ? '마지막 접수 번호도 나왔다' : '한 장을 못 냈다') +
        K.chips(item.fx) +
        sheets([
          [soon, '접수됐다. 번호가 나왔다', 'ok'],
          won ? [late, '접수됐다. 번호가 나왔다', 'ok'] : [late, '여섯 시까지 번호를 못 받았다', 'hot'],
        ]) +
        (won
          ? ''
          : K.small('안 낸 원서라 돈은 나가지 않아요. 나머지 ' + K.count[left] + ' 장은 잘 들어갔어요.')),
    )
    if (won) return K.turn(K.foot(btn('이제 숨을 쉰다', finish, 'gold primary wide')))
    K.words(
      item,
      'over',
      texts([
        {
          say: '“내 탓이야. 치킨부터 먹자고 한 건 나야.”',
          fx: '신뢰+4 체력-3',
          then: '“나도 먹었어.” {아이}이/가 말했다. 그 말이 더 미안했다.',
        },
        {
          say: '“{장} 장은 냈잖아.”'.replace('{장}', K.count[left]),
          fx: '스트레스-2 신뢰-2',
          then: '“그 {장} 장 말고 이거.” {아이}이/가 까만 화면만 봤다. 지금은 무슨 말을 해도 안 들릴 것 같다.'.replace('{장}', K.count[left]),
        },
        {
          say: '“네 원서는 네가 챙겼어야지.”',
          fx: '예민-4 신뢰-6 자율+2',
          then: '{아이}은/는 대답도 안 하고 고개를 숙였다. {짝}이/가 지금 그게 애한테 할 말이냐고 했다.',
        },
      ]),
      () => btn('치킨 상자를 치운다', finish, 'gold primary wide'),
    )
  }

  // 고르면 그 자리에서 벌어진 일을 보여 주거나, 바로 다음 장면으로 넘어간다.
  function choose(key, options, after, ask = '어떻게 할까?') {
    if (item.said?.key === key) return K.words(item, key, [], after)
    K.turn(
      stack(
        // 늘 첫째가 좋은 보기면 읽지 않고 첫째를 누른다.
        options
          .map((v, i) => [v, roll(s, '마지막 날' + key + i)])
          .sort((x, y) => x[1] - y[1])
          .map(([v]) => {
            const plain = v.hide ? v.fx.replace(new RegExp(v.hide + '\\S+ ?'), '') : v.fx
            return btn(
              v.say + (v.cost ? '<small>' + v.cost + '</small>' : '') + K.chips(plain, true),
              () => {
                if (item.said || item.step !== key) return
                const fx = K.movedText(applyEffects(s, v.fx))
                K.hear('pick')
                if (v.step) return K.go(item, v.step)
                item.said = { key, say: v.say, then: v.then, fx, min: v.min }
                item.still = true
                render()
              },
              'option',
            )
          })
          .join(''),
      ),
      ask,
    )
  }
  function finish() {
    s.flags.practiceTurn = s.turn
    note(
      s,
      item.won === false ? '여섯 시에 창이 닫혔다' : '원서 마지막 날 오후',
      T(
        item.won === false
          ? '{남은곳} 원서를 못 냈다. 60초가 모자랐다.'
          : item.won
            ? '{남은곳} 원서는 여섯 시가 되기 ' + item.left + '초 전에 들어갔다.'
            : '{급한곳}, {남은곳}. 두 장 다 제시간에 냈다.',
      ),
      'desk',
      true,
    )
    done()
  }
}
function issueReceipts(s, regular, entries, fee) {
  const group = datesFor(s).year + '학년도 ' + (regular ? '정시' : '수시')
  const records = (s.submissions ??= [])
  if (records.some((x) => x.group === group)) return null
  const receipt = {
    group,
    turn: s.turn,
    amount: entries.length * fee,
    applications: entries.map((id, i) => ({
      id,
      label: colleges[id].title,
      code: 'K' + datesFor(s).year + (regular ? 'B' : 'A') + String(i + 1).padStart(2, '0'),
    })),
  }
  records.push(receipt)
  return receipt
}
