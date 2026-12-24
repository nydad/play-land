'use strict'
// 원서 마지막 날 오후. 냉장고에 붙인 접수증에서 빠진 한 장을 찾고, 못 찾은 집은 여섯 시까지 남은 시간을 진짜로 센다.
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
// 마지막 한 장을 낼 시간. 잘못 누를 때마다 4초씩 더 간다.
const closingSeconds = 36
function deadlineView(item) {
  const K = admitKit,
    [late, soon] = item.ids,
    list = () => s[item.regular ? 'regular' : 'picks'],
    names = { 남은곳: colleges[late].title, 급한곳: colleges[soon].title, 값: item.regular ? 4 : 5 }
  const T = (text) => K.T(text, names)
  const steps = { white, awake, rush, over }
  // 3.1 까지는 하얀 화면(white)이 먼저 나오고 치킨 시키는 장(chicken)이 따로 있었다. 거기서 끈 집은 접수증을 붙이는 장부터 이어진다.
  // 빠진 한 장을 벌써 찾은 집은 찾은 결과를 그대로 다시 읽는다. 처음부터 물으면 같은 것을 두 번 받는다.
  if (!item.all && item.step === 'white') item.said = null
  if (item.step === 'chicken' && item.said) Object.assign(item, { step: 'white', said: { ...item.said, key: 'white', min: 4 } })
  if (!steps[item.step]) Object.assign(item, { step: 'white', said: null })
  // 냉장고에 붙일 접수증. 못 낸 한 장은 봉투에서 빠지므로 처음 본 대로 적어 둔다. 늘 같은 자리에 놓이지 않게 집마다 섞는다.
  item.all ??= [...new Set(list().includes(late) ? list() : [late, soon, ...list()])].sort(
    (a, b) => roll(s, '냉장고' + a) - roll(s, '냉장고' + b),
  )
  const tag = (item.regular ? '정시' : '수시') + ' 마지막 날',
    slept = item.how === 'rest'
  const clock = (time, limitAt) =>
    '<div class="ad-clock mid' +
    (limitAt - time < 16 ? ' late' : '') +
    '"><small>오후</small><b>' +
    K.clock(time) +
    '</b><small>접수 끝까지 ' +
    (limitAt - time) +
    '분</small></div>'
  // state 는 남은 한 장이 어떤 꼴인가. 아무 말도 안 하고 도장 자리만 다르게 둔다.
  const fridge = (state, press) =>
    '<div class="ad-fridge' +
    (item.said ? ' heard' : '') +
    '"' +
    (state === 'saved' ? '' : ' data-on="after"') +
    '>' +
    item.all
      .map((id) => {
        const ok = id !== late || state === 'ok',
          [school, ...major] = colleges[id].title.split(' '),
          body =
            '<b>' + school + '</b><span>' + major.join(' ') + '</span><em>' + (ok ? '접수 완료' : state === 'shut' ? '접수 못 함' : '저장됨') + '</em>',
          cls = 'ad-rcpt' + (ok ? '' : ' no') + (state !== 'saved' && id === late ? ' new' : '')
        return press ? btn(body, () => press(id), cls) : '<div class="' + cls + '">' + body + '</div>'
      })
      .join('') +
    '</div>'
  K.music('tense')
  return steps[item.step]()

  // 5시 8분. 다 낸 줄 알고 접수증을 붙였는데 한 장은 저장만 해 둔 것이다. 글로는 말하지 않는다.
  // 도장이 다른 것을 보고 그 종이를 누르면 가장 좋고, 번호를 하나씩 불러 봐도 찾는다. 그냥 넘어가면 5시 59분에 다시 만난다.
  function white() {
    const got = item.said
    show(
      { place: got ? 'desk' : 'living', who: 'family', face: got ? 'cheer' : 'home', tone: 'smile' },
      T(got ? '{이름}' : '{짝}'),
      T(
        got
          ? '“이제 진짜 다 냈다.” {아이}이/가 번호가 찍힌 접수증을 마저 붙이고 사진을 찍었다.'
          : '“끝났다! 치킨 시키자.” {짝}은/는 배달 앱을 열고, {아이}은/는 접수증을 냉장고에 붙였다.',
      ),
      '',
      K.stay(item),
    )
    const find = (how) => {
      if (item.said || item.step !== 'white') return
      const [say, then, fx] =
        how === 'seen'
          ? [
              '“잠깐, 이건 ‘저장됨’이라고 적혀 있는데?”',
              '{남은곳} 원서는 저장만 하고 돈을 안 낸 거였다. 얼른 돈을 냈는데 이번에는 화면이 하얬다. 한 번 더 누르려는 {짝}을/를 말리고 접수 내역을 열었더니 접수 번호가 나와 있었다. 5시 14분이었다.',
              '신뢰+3 부부+2 현금-2',
            ]
          : [
              '“접수 번호부터 하나씩 불러 봐.”',
              '다들 배고프다고 투덜거렸다. 그런데 {남은곳}에서 {아이}이/가 “어, 이건 번호가 없는데?” 했다. 저장만 하고 돈을 안 낸 거였다. 5시 31분에 접수 번호를 받았다.',
              '신뢰+1 스트레스+2 부부-1',
            ]
      const moved = K.movedText(applyEffects(s, fx))
      K.hear('pick')
      item.said = { key: 'white', say: T(say), then: T(then), fx: moved, min: how === 'seen' ? 6 : 23 }
      item.still = true
      render()
    }
    write(
      K.head(got ? tag : '오후 5시 8분', got ? '빠진 한 장을 찾았다' : '치킨부터 시킬까?', got ? 'solo' : 'solo ad-door') +
        clock(1028 + (got?.min || 0), 1080) +
        fridge(got ? 'ok' : 'saved', got ? null : (id) => (id === late ? find('seen') : look())) +
        (got ? '' : '<p class="ad-hint" id="ad-hint" aria-live="polite">접수증을 누르면 자세히 봐요.</p>'),
    )
    const look = () => {
      $('ad-hint').textContent = '접수 번호가 찍혀 있다. 이 한 장은 잘 들어갔다.'
      K.hear('tick')
    }
    if (got) return K.words(item, 'white', [], () => btn('이제 치킨을 시킨다', finish, 'gold primary wide'))
    const leave = (how, fx) => () => {
      if (item.said || item.step !== 'white') return
      applyEffects(s, fx)
      K.hear('pick')
      K.go(item, 'awake', { how })
    }
    const options = [
      ['“두 마리 시켜. 오늘은 그래도 돼.”', '', '현금-4 스트레스-3', leave('chicken', '현금-4 스트레스-3')],
      ['“접수 번호부터 하나씩 불러 봐.”', '20분쯤 걸려요', '스트레스+2 부부-1', () => find('call')],
      ['“다들 고생했어. 나는 좀 누울게.”', '', '체력+3', leave('rest', '체력+3')],
    ]
    K.turn(
      stack(
        options
          .map((v, i) => [v, roll(s, '마지막 날 보기' + i)])
          .sort((x, y) => x[1] - y[1])
          .map(([[say, cost, fx, run]]) => btn(say + (cost ? '<small>' + cost + '</small>' : '') + K.chips(fx, true), run, 'option brief'))
          .join(''),
      ),
    )
  }

  // 5시 59분. 노트북은 꼭 이럴 때 업데이트를 한다.
  function awake() {
    show(
      { place: 'desk', who: 'family', face: 'startled', tone: 'upset' },
      T('{이름}'),
      T(
        slept
          ? '5시 52분에 {아이}이/가 방문을 벌컥 열었다. “{남은곳} 안 냈잖아!” 나는 누웠다가 깜빡 잠이 들어 있었다.'
          : '5시 52분에 {아이}이/가 벌떡 일어났다. “{남은곳} 안 냈잖아!” 셋 다 치킨을 한 조각씩 들고 있었다.',
      ),
      '',
      K.stay(item),
    )
    write(
      K.head(tag + ', 5시 59분', '안 낸 원서가 한 장 있었다', 'solo') +
        '<p class="ad-did">노트북이 업데이트를 하느라 이제야 켜졌다. ' +
        T('{남은곳} 원서는 여섯 시까지만 받는다.') +
        '</p>' +
        K.small(closingSeconds + '초 안에 접수 번호를 받아요. 잘못 누르면 4초씩 더 가요. 못 받으면 이 대학에는 원서를 못 내요.'),
    )
    const start = (slow) => () => K.go(item, 'rush', { left: closingSeconds, at: 0, ticks: [], slow })
    K.turn(
      K.foot(
        btn('“비켜 봐. 내가 할게.”', start(false), 'gold primary wide') +
          '<div class="ad-two">' +
          btn('천천히 하기<small>잘못 누를 때만 시간이 가요</small>', start(true), 'mint') +
          btn(
            T('{짝}에게 맡기기') + '<small>원서는 들어가요</small>',
            () => {
              const moved = applyEffects(s, '스트레스+4')
              K.go(item, 'over', { won: true, by: 'partner', left: 4, fx: K.movedText(moved) })
            },
            'plain',
          ) +
          '</div>',
      ),
    )
  }

  // 맞는 창을 찾고, 확인란 셋을 누르고, 인증 번호를 고르고, 하얀 화면 앞에서 참는다.
  function rush() {
    show(
      { place: 'desk', who: 'family', face: 'focus', tone: 'upset' },
      T('{짝}'),
      '“침착해. 침착하게, 빨리.”',
      // 초를 세는 동안에는 가족 줄을 깔지 않는다.
      ' ',
      K.stay(item),
    )
    // 휴대폰에서는 그림과 말을 접고 창 하나가 화면을 다 쓴다(admissions.css).
    $('book').dataset.mood = 'hurry'
    write(
      K.head(tag + ', 5시 59분', T('{남은곳} 원서')) +
        '<div class="ad-rush"><div class="ad-clock mid late"><small>여섯 시까지</small><b id="ad-left">' +
        item.left +
        '</b><small>초</small></div><p class="ad-oops" id="ad-oops" aria-live="polite"></p><div class="ad-win"><div class="ad-tabs" id="ad-tabs"></div>' +
        '<div class="ad-page" id="ad-page"></div></div></div>',
    )
    const box = $('ad-left')
    const alive = () => box.isConnected && s.queue[0] === item
    const spend = (n) => {
      item.left = Math.max(0, item.left - n)
      save()
      box.textContent = item.left
      box.parentElement.classList.toggle('last', item.left < 11)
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
        if (!item.left) return end(false)
      }
      setTimeout(tick, 1000)
    }
    // 불러오는 동안에도 초는 간다. 기다리다 여섯 시가 되면 거기서 끝난다.
    const loading = (line, sec, then) => {
      say('')
      $('ad-page').innerHTML = '<div class="ad-load"><p>' + line + '</p><div class="ad-gauge"></div></div>'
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
    // 틀린 까닭은 시계 바로 밑에 뜬다. 다음에 맞게 누를 때까지 안 사라진다.
    const say = (html) => ($('ad-oops').innerHTML = html)
    const page = (title, body, note = '') => {
      say(T(note))
      $('ad-page').innerHTML = '<h2>' + title + '</h2>' + body
    }
    const slip = (text, n = 4) => {
      say('<b>' + n + '초가 더 갔다.</b> ' + T(text))
      K.hear('bad')
      spend(n)
      if (!item.left) end(false)
    }
    // 창이 다섯 개 떠 있고 이름은 앞 몇 글자만 보인다.
    const tabs = [
      ['치킨 할인 쿠폰', '2천 원 할인 쿠폰 창이다. 이건 아니다.'],
      [colleges[soon].school + ' 접수 완료', '여기는 아까 냈다.'],
      [colleges[late].school + ' 원서 쓰기', ''],
      ['오늘 날씨', '내일은 맑다고 한다. 이건 아니다.'],
      ['무릎 안 아프게 앉는 법', '{짝}이/가 보던 창이다. 이건 아니다.'],
    ]
    const mixed = (rows, key) => rows.map((v, i) => [v, roll(s, key + i)]).sort((a, b) => a[1] - b[1]).map(([v]) => v),
      order = mixed(tabs, '창')
    const showTabs = (on) => {
      $('ad-tabs').innerHTML = order.map((v) => '<i class="' + (on && !v[1] ? 'on' : '') + '">' + v[0] + '</i>').join('')
    }
    const keys = (rows, cls = '') => '<div class="ad-keys' + cls + '">' + rows.join('') + '</div>'
    const stages = [
      () => {
        showTabs(false)
        page(
          '원서를 쓰던 창은 어느 걸까?',
          // ad-yes 는 자동 플레이(auto.js)가 맞는 단추를 찾는 이름이다. 모양은 똑같다.
          keys(order.map((v) => btn(v[0], () => (v[1] ? slip(v[1]) : go(1)), 'ad-key' + (v[1] ? '' : ' ad-yes')))),
        )
      },
      () => {
        const boxes = ['이름과 전화번호가 맞아요', '학과를 제대로 골랐어요', '한번 내면 못 고치는 걸 알아요']
        page(
          '확인했으면 모두 눌러 주세요',
          keys(
            boxes.map((v, i) =>
              btn(
                '<i aria-hidden="true"></i>' + v,
                () => {
                  if (!item.ticks.includes(i)) item.ticks.push(i)
                  K.hear('tick')
                  mark()
                },
                'ad-key check ad-yes',
              ).replace('>', ' role="checkbox" aria-checked="false">'),
            ),
          ) + btn('원서비 내기', () => (item.ticks.length < 3 ? slip('안 누른 칸이 있다.') : go(2)), 'ad-press'),
        )
        const mark = () =>
          document.querySelectorAll('.ad-key.check').forEach((b, i) => {
            const ticked = item.ticks.includes(i)
            b.classList.toggle('on', ticked)
            b.setAttribute('aria-checked', ticked)
          })
        mark()
      },
      () => loading(T('결제 창을 불러오고 있어요.<br>{짝}이/가 “빨리, 빨리” 하고 노트북에 대고 말했다.'), 3, () => go(3)),
      () => {
        const right = 1000 + Math.floor(roll(s, '인증 번호') * 8999),
          text = String(right)
        const near = [text, text[0] + text[2] + text[1] + text[3], text[1] + text[0] + text[2] + text[3], text.slice(0, 2) + text[3] + text[2]]
        const codes = [...new Set([...near, String(((right + 90) % 9000) + 1000)])].slice(0, 3)
        codes.sort((a, b) => roll(s, '번호 자리' + a) - roll(s, '번호 자리' + b))
        page(
          '인증 번호를 눌러 주세요',
          '<p class="ad-code">' +
            T('{짝} 휴대폰으로 번호가 왔다. “불러 줄게. ') +
            [...text].map((n) => '영일이삼사오육칠팔구'[n]).join(', ') +
            '!”</p>' +
            keys(
              codes.map((c) => btn(c, () => (c === text ? go(4) : slip('번호가 달라서 한 번 더 불러 달라고 했다.')), 'ad-key code' + (c === text ? ' ad-yes' : ''))),
              ' three',
            ),
        )
      },
      // 돈은 나갔는데 화면이 하얗다. 원서를 내 본 집이면 다 아는 그 화면이다.
      () =>
        page(
          '화면이 하얗다',
          '<p class="ad-code">돈이 나갔다는 문자는 왔는데 접수 번호가 안 나온다.</p>' +
            keys(
              mixed(
                [
                  ['접수 내역을 열어 본다', () => go(5)],
                  [
                    '한 번 더 누른다',
                    () => {
                      applyEffects(s, '현금-' + names.값)
                      slip('돈이 또 나갔다는 문자가 왔다. {값}만 원은 나중에 돌려준다고 한다.')
                    },
                  ],
                  ['단톡방에 물어본다', () => slip('“저희도 하얘요”라는 답만 올라왔다.')],
                ],
                '하얀 화면',
              ).map(([label, run]) => btn(label, run, 'ad-key' + (/내역/.test(label) ? ' ad-yes' : ''))),
            ),
        ),
      () => loading('접수 내역을 찾고 있어요.<br>셋 다 숨도 못 쉬고 화면만 봤다.', 3, () => end(true)),
    ]
    const go = (n) => {
      item.at = n
      showTabs(n > 0)
      stages[n]()
    }
    go(item.at || 0)
    K.lookAt('.ad-rush')
    if (!item.slow) setTimeout(tick, 1000)
  }

  function over() {
    const won = item.won,
      left = list().length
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
          ? (item.by
              ? '“나왔다. 번호 나왔다!” {짝}이/가 접수 번호를 받았다. 옆에서 보는 내가 더 떨렸다. '
              : '“나왔다. 번호 나왔다!” ') +
              '여섯 시까지 {초}초가 남아 있었다. ' +
              (slept ? '셋이 바닥에 주저앉아 한참 웃었다.' : '치킨은 다 식었는데 셋 다 맛있다고 했다.')
          : '‘접수 시간이 끝났습니다.’ 여섯 시가 되자 창이 저절로 닫혔다. {아이}이/가 “…닫혔어” 하고는 화면만 보고 있다.',
      ).replace('{초}', item.left),
      '',
      K.stay(item),
    )
    K.music(won ? 'warm' : 'sad')
    write(
      K.head(tag + ', 오후 6시', won ? '마지막 접수 번호도 나왔다' : '한 장을 못 냈다', won ? 'solo' : '') +
        K.chips(item.fx) +
        fridge(won ? 'ok' : 'shut') +
        (won || !left ? '' : K.small('안 낸 원서라 돈은 나가지 않아요. 나머지 ' + K.count[left] + ' 장은 잘 들어갔어요.')),
    )
    if (won) return K.turn(K.foot(btn('한숨 돌린다', finish, 'gold primary wide')))
    K.words(
      item,
      'over',
      [
        slept
          ? {
              say: '“내 탓이야. 내가 한 번 더 봤어야 했는데.”',
              fx: '신뢰+4 체력-3',
              then: '“나도 다 낸 줄 알았어.” {아이}이/가 그렇게 말해 주니까 더 미안했다.',
            }
          : {
              say: '“내 탓이야. 치킨부터 먹자고 한 건 나야.”',
              fx: '신뢰+4 체력-3',
              then: '“나도 같이 먹었잖아.” {아이}이/가 그렇게 말해 주니까 더 미안했다.',
            },
        left && {
          say: '“그래도 {장} 장은 냈잖아.”',
          fx: '스트레스-2 신뢰-2',
          then: '“낸 거 말고 이걸 못 냈잖아.” {아이}이/가 까만 화면만 봤다. 지금은 무슨 말을 해도 안 들릴 것 같다.',
        },
        {
          say: '“네 원서는 네가 챙겼어야지.”',
          fx: '예민-4 신뢰-6 자율+2',
          then: '{아이}은/는 대답도 안 하고 고개를 숙였다. 지금 그게 애한테 할 말이냐고 {짝}이/가 화를 냈다.',
        },
      ]
        .filter(Boolean)
        .map((v) => ({ ...v, say: T(v.say.replace('{장}', K.count[left])), then: T(v.then) })),
      () => btn('노트북을 덮는다', finish, 'gold primary wide'),
    )
  }
  function finish() {
    s.flags.practiceTurn = s.turn
    note(
      s,
      item.won === false ? '여섯 시에 창이 닫혔다' : '원서 마지막 날 오후',
      T(
        item.won === false
          ? '{남은곳} 원서를 못 냈다. 접수 번호를 받기 전에 여섯 시가 됐다.'
          : item.won
            ? '{남은곳} 원서는 여섯 시가 되기 ' + item.left + '초 전에 들어갔다.'
            : '냉장고에 접수증을 붙이다가 빠진 한 장을 찾았다. {남은곳} 원서도 제시간에 냈다.',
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
