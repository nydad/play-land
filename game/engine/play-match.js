'use strict'
// 승부의 날 넷의 셈과 글. 화면(DOM)은 모른다. 화면은 screen/ui-match.js 에 있다.
//   matches.swim(s, 신호들)              초5 8월 수영 대회. 신호는 fast, keep, straight. 네 번을 다 정하면 전광판이 나온다
//   matches.vote(s, 공약, 답장)          초6 4월 전교 회장 선거. 공약은 ball, meal, time
//   matches.sprint(s, 신겨 본 것, 한마디) 중1 5월 시 대회 100미터. 신발은 1, 2, 3(양말 켤레)과 0(운동화)
//   matches.ends.swim(결과) …           결과 종이에 적을 것 { title, body, fx, scene, keep, album }
//   matches.of(s, kind)                  뒤에 오는 이야기가 읽는 기록. 놀이가 없던 저장이면 null
//   matches.many(19) '열아홉'            표와 등수를 우리말로 센다
// 운은 모두 roll(s, 'match/…')로 정한다. 다시 열어도 같은 물에서 같은 순위가 나온다.
const matches = (() => {
  const ones = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'],
    tens = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'],
    many = (n) => (n < 1 || n > 99 ? String(n) : n === 20 ? '스무' : tens[Math.floor(n / 10)] + ones[n % 10]),
    nth = (n) => (n === 1 ? '첫' : ones[n]) + ' 번째',
    luck = (s, key) => roll(s, 'match/' + key),
    // 가운데가 0 이고 양쪽으로 1 까지 가는 값
    sway = (s, key) => luck(s, key) + luck(s, key + '/2') - 1,
    of = (s, kind) => eventPlays.last(s, kind),
    // 그달부터 지금까지 그 저녁을 보낸 수. 한 칸은 한 달에 네 번이고 이번 달은 지나간 주만 센다.
    nightsSince = (s, from, fits) =>
      sum((s.history || []).filter((h) => h.turn >= from && h.turn < s.turn).map((h) => 4 * (h.board || []).filter(fits).length)) + (s.week || 0) * (s.board || []).filter(fits).length,
    two = (s, key, list) => list[luck(s, 'say/' + key) < 0.5 ? 0 : 1]

  // ── 수영 대회 ─────────────────────────────────────────
  const lane = 4,
    // 네 번 정하고 나서 와 있는 데(미터)와, 정하기 전에 보이는 말
    spots = [15, 25, 40, 50],
    calls = {
      fast: { name: '수건을 빙빙 돌린다', word: '세게', cost: 2 },
      keep: { name: '수건을 한 번 든다', word: '지금처럼', cost: 1 },
      straight: { name: '천장을 가리킨다', word: '똑바로', cost: 0 },
    },
    asks = [
      '곧 출발이다. {아이}이/가 물속에서 나를 본다.',
      '벽이 가까워진다. {아이}이/가 고개를 살짝 돌려 나를 찾는다.',
      '벽을 짚고 돌았다. 이제 온 만큼 돌아가면 된다.',
      '10미터 남았다. {아이}이/가 마지막으로 나를 본다.',
    ]
  const swimNights = (s) => nightsSince(s, 27, (k) => k === 'hobby:3')
  function swimmer(s) {
    const nights = swimNights(s)
    return {
      nights,
      power: nights < 18 ? 4 : nights < 34 ? 5 : 6,
      // 세게 저었을 때 옆으로 휠 확률. 집중을 잘하면 줄어든다.
      bend: s.집중 >= 70 ? 0.2 : s.집중 >= 60 ? 0.3 : 0.4,
      tired: s.피로 >= 55,
    }
  }
  const costOf = (who, call, at) => (calls[call].cost ? calls[call].cost + (at === 3 && who.tired ? 1 : 0) : 0)
  // 다섯 레인의 구간 기록. 하나는 돌고 나서 갑자기 빨라진다.
  function rivals(s) {
    const order = [1.45, 1, 0.3, -0.6, -1.9].map((gap, i) => ({ gap, at: luck(s, 'swim/lane' + i) })).sort((a, b) => a.at - b.at)
    const lanes = [1, 2, 3, 5, 6],
      late = lanes[Math.floor(luck(s, 'swim/late') * 5)]
    return lanes.map((no, i) => {
      const total = 47.3 - order[i].gap + sway(s, 'swim/pace' + no) * 1.5,
        parts = [0.3, 0.2, 0.3, 0.2].map((part) => total * part),
        wave = [0, 1].map((k) => sway(s, 'swim/wave' + no + k) * 0.4)
      parts[0] += wave[0]
      parts[1] += wave[1]
      parts[2] -= wave[0]
      parts[3] -= wave[1]
      if (no === late) {
        parts[0] += 0.5
        parts[1] += 0.4
        parts[2] -= 0.9
      }
      return { no, parts, late: no === late }
    })
  }
  function swim(s, list = []) {
    const who = swimmer(s),
      others = rivals(s),
      base = 48.05 - (who.power - 5) * 0.2 - limit((s.열정 - 60) * 0.012, -0.4, 0.4),
      steps = []
    let power = who.power,
      drift = 0,
      mine = 0,
      out = false,
      place = 4
    const sumTo = (r, n) => sum(r.parts.slice(0, n))
    for (const [k, raw] of list.slice(0, 4).entries()) {
      if (out) break
      const call = costOf(who, raw, k) > power ? 'straight' : raw,
        was = { drift, place }
      power -= costOf(who, call, k)
      const rope = call === 'keep' && drift > 0
      if (call === 'fast' && luck(s, 'swim/bend' + k) < who.bend) drift++
      if (call === 'straight') drift = 0
      out = drift > 1
      mine += base * [0.3, 0.2, 0.3, 0.2][k] + (call === 'fast' ? (drift > was.drift ? -0.5 : -1.1) : call === 'keep' ? (rope ? 0.5 : 0) : was.drift ? 0.5 : 0.8)
      place = 1 + others.filter((r) => sumTo(r, k + 1) < mine).length
      steps.push({ k, call, drift, was, power, place, rope, out, mine, others: others.map((r) => sumTo(r, k + 1)) })
      steps.at(-1).say = swimSay(s, steps.at(-1), others)
    }
    const n = steps.length,
      done = out || n === 4,
      // 앞에 있는 아이와 몇 초 차이인가
      last = steps.at(-1),
      ahead = last ? others.map((r, i) => ({ no: r.no, gap: last.mine - last.others[i] })).filter((r) => r.gap > 0).sort((a, b) => a.gap - b.gap)[0] || null : null,
      behind = last ? others.map((r, i) => ({ no: r.no, gap: last.others[i] - last.mine })).filter((r) => r.gap >= 0).sort((a, b) => a.gap - b.gap)[0] || null : null
    return {
      ...who, left: power, drift, place, out, done, steps, at: n, ahead, behind,
      lanes: [1, 2, 3, 4, 5, 6].map((no) => ({ no, mine: no === lane, at: n ? spotOf(last, others, no, n, out) : 0 })),
      board: done ? swimBoard(others, mine, last, out) : null,
      ask: tell(s, asks[Math.min(n, 3)]),
      options: Object.keys(calls).map((key) => ({ key, ...calls[key], cost: costOf(who, key, Math.min(n, 3)), shut: costOf(who, key, Math.min(n, 3)) > power })),
    }
  }
  // 기록 차이를 레인 위의 거리로. 1초가 1.6미터쯤인데 눈에 보이게 조금 벌린다.
  function spotOf(last, others, no, n, out) {
    const best = Math.min(last.mine, ...last.others),
      time = no === lane ? last.mine : last.others[others.findIndex((r) => r.no === no)],
      // 다 온 아이들도 순서가 보이게 앞에서 조금씩 벌려 세운다.
      most = n === 4 || out ? 1 : spots[n - 1] / 50
    return limit(most - (time - best) * 0.045, 0, 1)
  }
  function swimBoard(others, mine, last, out) {
    const list = others.map((r) => ({ no: r.no, time: sum(r.parts) }))
    if (!out) list.push({ no: lane, mine: true, time: mine })
    list.sort((a, b) => a.time - b.time)
    // 전광판에는 0.1초까지만 나온다. 같은 숫자가 둘이면 누가 앞인지 알 수 없어서 하나를 0.1초 늦춘다.
    let was = 0
    const rows = list.map((r, i) => {
      const time = Math.max(Math.round(r.time * 10), was + 1)
      was = time
      return { ...r, place: i + 1, time: time / 10 }
    })
    if (out) rows.push({ no: lane, mine: true, place: 0, time: 0 })
    return rows
  }
  function swimSay(s, step, others) {
    const { k, call, drift, was, place, rope, out } = step
    if (out) return tell(s, '{아이}이/가 줄 밑으로 쑥 들어갔다. 이제 5번 레인이다. 천장만 보고 있어서 혼자만 모른다.')
    const bent = drift > was.drift,
      act = bent
        ? '세게 젓다가 몸이 옆으로 휘었다. 팔이 5번 레인 줄에 닿는다.'
        : call === 'fast'
          ? ['신호를 보자마자 치고 나갔다.', '벽까지 쉬지 않고 팔을 돌렸다.', '벽을 세게 차고 나왔다.', '남은 힘을 다 썼다.'][k]
          : call === 'keep'
            ? rope
              ? '팔이 자꾸 줄에 걸려서 느려졌다.'
              : ['연습한 대로 출발했다.', '팔을 똑같이 돌린다.', '돌고 나서도 그대로 간다.', '끝까지 하던 대로 갔다.'][k]
            : was.drift
              ? '천장에 있는 등을 보고 다시 한가운데로 왔다.'
              : '똑바로 간다. 대신 조금 느려졌다.',
      late = k === 2 && others.find((r) => r.late),
      gone = k === 2 && step.others[others.indexOf(late)] < step.mine,
      moved = was.place - place,
      where =
        k === 3
          ? ''
          : late && gone
            ? ` ${late.no}번이 갑자기 빨라져서 {아이}은/는 ${nth(place)}다.`
            : k === 0
              ? ` 지금 ${nth(place)}다.`
              : moved > 0
                ? ` ${['', '하나를', '둘을', '셋을', '넷을', '다섯을'][moved]} 제치고 ${nth(place)}다.`
                : moved < 0
                  ? ` ${nth(place)}로 밀렸다.`
                  : ` 그대로 ${nth(place)}다.`
    return tell(s, act + where)
  }
  // 메달 밖에서도 아이가 어떤 신호를 봤는지 차 안에서 돌려준다.
  // 앞선 세 구간의 순위는 메달 판정에 쓰지 않는다.
  function rideHome(r, time) {
    const steps = r.steps || [], last = steps.at(-1)
    if (steps.some((v) => v.was.drift && v.call === 'straight'))
      return '차 문을 열자 {아이}이/가 검지만 쭉 펴서 위를 가리켰다. “이거 봤어. 줄에 팔 닿았을 때.”'
    if (steps.some((v) => v.rope))
      return '“팔이 줄에 걸렸는데 그때도 한 번만 들었잖아.” {아이}이/가 차에서 수건을 한 번 들어 보였다. “그때는 천장 가리켜 줘.”'
    if (r.drift)
      return '주차장에서 {아이}이/가 내 옆으로 바짝 붙었다. “수건 돌릴 때 옆으로 이만큼 갔어. 나 옆 레인으로 넘어가는 줄 알았어.”'
    if (last && last.place < last.was.place)
      return '“끝에 내가 따라잡는 거 봤어?” 고개를 끄덕였더니 {아이}이/가 물었다. “눈으로 봤어, 전광판으로 봤어?”'
    if (steps.length === 4 && steps.every((v) => v.call === 'keep'))
      return '“왜 네 번 다 똑같이 들었어?” 차에 타자마자 {아이}이/가 물었다. “네 번 다 잘 가고 있길래.” {아이}이/가 창문 쪽으로 고개를 돌리고 웃었다.'
    if (steps.length === 4 && steps.every((v) => v.call === 'straight'))
      return '차에 타자마자 {아이}이/가 위를 가리켰다. “천장에 뭐 있어?” 내가 쳐다봤더니 깔깔 웃었다. “나도 아까 계속 봤잖아.”'
    if (last?.call === 'fast')
      return '집에 오는 차 안에서 {아이}이/가 수건을 빙빙 돌렸다. “마지막에 이거 보고 진짜 있는 힘 다 썼어.”'
    if (steps[2]?.call === 'fast')
      return '“벽 차고 나올 때 수건 돌렸지?” 고개를 끄덕이니 {아이}이/가 웃었다. “나도 딱 그때 세게 가려고 했는데.”'
    if (last?.call === 'straight' && last.power >= costOf(r, 'fast', last.k))
      return '“나 끝에 힘 좀 남았는데.” {아이}이/가 두 팔을 한 번씩 돌렸다. “다음엔 마지막에 수건 돌려 줄래?”'
    if (steps[0]?.call === 'fast' && r.left === 0)
      return '차에 타자마자 {아이}이/가 물을 한 병 다 마셨다. “맨 처음에 수건 돌렸잖아. 그때 힘 너무 많이 썼나 봐.”'
    return `집에 오는 차 안에서 {아이}은/는 ${time.toFixed(1)}초를 외우고 또 외웠다. 집에 오자마자 그 숫자를 종이에 써서 냉장고에 붙였다.`
  }
  const swimEnd = (s, r) => {
    const { place, time, out } = { ...r, ...swimKeep(r) },
      medal = ['', '금', '은', '동'][place] || '',
      // 전광판을 닫고 차로 돌아온 아이의 말이다.
      body = out
        ? two(s, 'swim', [
            '벽을 짚고 일어난 {아이}은/는 그제야 5번 레인에 서 있는 걸 알았다. 방송에서 ‘4번 실격’이라고 했다. 집에 오는 차 안에서 수건을 머리에 뒤집어쓰고 있었다.',
            '{아이}은/는 벽을 짚고 두 손을 번쩍 들었다가 자기가 5번 레인에 있는 걸 봤다. 집에 오는 차 안에서 “방송으로 실격이라고까지 해야 돼?” 했다.',
          ])
        : place === 1
          ? two(s, 'swim', [
              '물 밖으로 나온 {아이}이/가 관중석부터 봤다. 나는 수건을 든 채로 소리를 지르고 있었다. 집에 오는 차 안에서 {아이}은/는 “진짜 나였지?” 하고 세 번을 물었다.',
              '전광판 맨 위에 {아이} 이름이 떴다. {아이}은/는 그 자리에서 펄쩍 뛰다가 미끄러질 뻔했다. 집에 오는 차 안에서도 금메달을 안 벗었다.',
            ])
          : place < 4
            ? two(s, 'swim', [
                '{아이}이/가 물 밖으로 나오자마자 관중석부터 봤다. 내가 수건을 돌리자 손을 흔들었다. 집에 오는 차 안에서 메달을 창문에 비춰 봤다.',
                `{아이}이/가 집에 오는 차 안에서 ${medal}메달을 내 목에 한 번 걸어 줬다. 그러고는 바로 다시 가져갔다.`,
              ])
            : rideHome(r, time)
    return {
      title: out ? '배영 50미터, 옆 레인으로 들어왔다' : `배영 50미터 ${place}등, ${time.toFixed(1)}초`,
      body,
      fx: out ? '의욕-2 신뢰+4' : place === 1 ? '의욕+8 신뢰+4' : place < 4 ? '의욕+6 신뢰+3' : '의욕+3 꾸준+2',
      scene: { place: out ? 'moments8:3' : 'moments8:4', who: out ? 'child' : 'none', face: out ? 'uneasy' : place < 4 ? 'cheer' : 'giggle' },
      keep: swimKeep(r),
      album: out ? '구청 어린이 수영 대회 배영 50미터. 4번에서 출발해 5번으로 들어와서 실격이다. 그래도 끝까지 헤엄쳤다.' : `구청 어린이 수영 대회 배영 50미터에서 ${place}등을 했다. ${time.toFixed(1)}초.${medal ? ` ${medal}메달을 받았다.` : ''} 나는 관중석에서 수건으로 신호를 보냈다.`,
    }
  }
  const swimKeep = (r) => {
    const row = r.board.find((x) => x.mine)
    return { place: row.place, time: row.time, out: !!r.out }
  }
  // 화면 없이 지나가는 집의 신호. 휘면 바로잡고, 힘이 남을 때만 세게 간다.
  function swimAuto(s) {
    const list = []
    for (let r = swim(s, list); !r.done; r = swim(s, list)) list.push(r.drift ? 'straight' : r.left > 4 - r.at && !r.options[0].shut ? 'fast' : !r.options[1].shut ? 'keep' : 'straight')
    return swim(s, list)
  }

  // ── 전교 회장 선거 ─────────────────────────────────────
  const classes = [
      { grade: 4, size: 90 },
      { grade: 5, size: 100 },
      { grade: 6, size: 110 },
    ],
    wishes = {
      ball: ['운동장 공이 다 바람이 빠졌다고 했다.', '공이 모자라서 맨날 싸운다고 했다.'],
      meal: ['급식 얘기만 한다.', '월요일마다 똑같은 국이 나온다고 했다.'],
      time: ['밥을 먹고 나면 바로 종이 친단다.', '점심때 놀 시간이 없다고 했다.'],
      tissue: ['휴지 얘기에 제일 많이 웃었다.', '화장실에 휴지가 없어서 큰일 난 적이 있단다.'],
    },
    // 어느 학년이 무엇을 바라는지는 집마다 다르다. 세 공약이 저마다 제일 나은 집이 고르게 있도록 맞춘 묶음이다.
    moods = [
      ['ball', 'meal', 'tissue'],
      ['ball', 'time', 'tissue'],
      ['meal', 'meal', 'ball'],
      ['meal', 'meal', 'tissue'],
      ['time', 'time', 'meal'],
      ['time', 'time', 'ball'],
      ['time', 'meal', 'tissue'],
    ]
  function voters(s) {
    const mood = moods[Math.floor(luck(s, 'vote/mood') * moods.length)],
      turn = [0, 1, 2].map((i) => ({ i, at: luck(s, 'vote/seat' + i) })).sort((a, b) => a.at - b.at),
      used = {}
    // 선생님이 점심시간을 늘려 주실 마음이 있는 학교도 있다.
    const kind = luck(s, 'vote/teacher') < 0.4
    return {
      kind,
      refuse: kind ? 0.2 : 0.4,
      rows: classes.map((c, k) => {
        const wish = mood[turn[k].i],
          from = (used[wish] = (used[wish] ?? -1) + 1)
        return { ...c, wish, note: wishes[wish][(from + (luck(s, 'vote/note' + wish) < 0.5 ? 0 : 1)) % 2] }
      }),
    }
  }
  const pledges = {
    ball: { name: '축구공을 새로 산다', say: '“공 얘기한 애들은 다 나 찍을걸?”', word: '공을 바라는 학년에서만 많이 올라요' },
    meal: { name: '먹고 싶은 급식을 투표로 정한다', say: '“{이웃}이랑/랑 겹치잖아.”', word: '급식을 바라는 학년에서 {이웃} 표를 나눠 가져요' },
    time: { name: '점심시간을 10분 늘린다', say: '“이거 하면 다 좋아해.”', word: '어느 학년이나 조금씩 올라요' },
  }
  function vote(s, key = '', reply = '') {
    const who = voters(s),
      refused = key === 'time' && luck(s, 'vote/refuse') < who.refuse,
      speech = limit((s.표현 - normOf(s)) * 0.006, -0.05, 0.07),
      friend = limit((s.친구 - 55) * 0.004, -0.12, 0.12)
    // 두 학년이 다 바라면 {이웃}도 거기에 힘을 준다.
    const twice = who.rows.filter((c) => c.wish === 'meal').length > 1
    const rows = who.rows.map((c) => {
      const lift = !key || refused ? (refused ? -0.02 : 0) : key === 'ball' ? (c.wish === 'ball' ? 0.13 : 0) : key === 'meal' ? (c.wish === 'meal' ? (twice ? 0.085 : 0.125) : 0) : c.wish === 'time' ? 0.095 : 0.045,
        // 겹치는 공약은 {이웃}의 표를 곧장 가져온다.
        taken = key === 'meal' ? 0.85 : 0.65,
        fresh = c.grade === 6 ? friend : speech,
        share = 0.35 + fresh + lift + (c.wish === 'tissue' ? 0.04 : 0) + sway(s, 'vote/n' + c.grade) * 0.14,
        foeShare = 0.43 - fresh * 0.6 - Math.max(0, lift) * taken + (c.wish === 'meal' ? 0.03 : 0) + sway(s, 'vote/m' + c.grade) * 0.14,
        // 셋째 후보도 몇 표는 받는다.
        fit = Math.min(1, 0.93 / (share + foeShare)),
        mine = Math.round(c.size * share * fit),
        foe = Math.round(c.size * foeShare * fit)
      return { ...c, mine, foe, other: c.size - mine - foe, lift }
    })
    let mine = sum(rows.map((r) => r.mine)),
      foe = sum(rows.map((r) => r.foe))
    // 표가 똑같으면 6학년에서 한 표가 갈린다.
    if (mine === foe) {
      const r = rows[2],
        up = luck(s, 'vote/tie') < 0.5
      r[up ? 'mine' : 'foe']++
      r.other--
      mine += up
      foe += !up
    }
    const won = mine > foe,
      // {아이}네 반은 스물여섯 명이다. 6학년 표보다 많을 수는 없다.
      home = limit(Math.round(rows[2].mine / 4), 4, 11)
    return { ...who, key, refused, reply, rows, mine, foe, won, gap: Math.abs(mine - foe), home }
  }
  const replies = {
    sure: { say: '벌써 이긴 거나 마찬가지야', word: '이기면 더 신나고, 지면 더 속상해요', back: '“진짜지? 진짜 그렇지?”' },
    out: { say: '나와서 친구들이랑 같이 들어', word: '져도 혼자가 아니에요', back: '“알았어. 나갈게. 다들 복도에 있대.”' },
    joke: { say: '거기 휴지는 있어?', word: '웃겨요. 결과는 안 바뀌어요', back: '“ㅋㅋㅋㅋ 있어. 한 칸.”' },
  }
  const voteEnd = (s, r) => {
    const gap = r.gap === 1 ? '한 표' : many(r.gap) + ' 표',
      after = r.won
        ? { sure: ' 의욕+3', out: ' 친구+3', joke: ' 신뢰+2 스트레스-2' }[r.reply]
        : { sure: ' 스트레스+3', out: ' 친구+3', joke: ' 신뢰+2 스트레스-2' }[r.reply],
      best = r.rows.reduce((a, b) => (r.won ? b.mine - b.foe > a.mine - a.foe : b.mine - b.foe < a.mine - a.foe) ? b : a),
      body = r.won
        ? two(s, 'vote', [
            '문자 다음에 바로 전화가 왔다. 여보세요 소리도 없이 복도를 뛰는 소리만 들렸다. 한참 뒤에 {아이}이/가 “{나}, 들었어?” 했다.',
            '전화를 받자마자 애들이 소리를 지르는 게 들렸다. {아이}은/는 숨이 차서 “됐어, 나 됐어”만 되풀이했다.',
          ])
        : two(s, 'vote', [
            '답장을 뭐라고 쓸지 한참 고르는데 문자가 하나 더 왔다. ‘나 이따 집에 천천히 갈게.’',
            '전화를 걸었더니 {아이}이/가 작은 목소리로 받았다. “교실이야. 끊어.” 그러고도 바로 안 끊었다.',
          ])
    return {
      title: r.won ? `${r.mine} 대 ${r.foe}, 전교 회장이 됐다` : `${r.mine} 대 ${r.foe}, ${gap} 차이로 졌다`,
      body,
      fx: (r.won ? '의욕+8 친구+5 스스로+3 스트레스+4' : '의욕-3 신뢰+4 표현+2') + (after || ''),
      scene: { place: 'moments8:7', who: 'none' },
      keep: { won: r.won, mine: r.mine, foe: r.foe, gap: r.gap, home: r.home, pledge: r.refused ? '' : r.key, reply: r.reply, best: best.grade, rows: r.rows.map((x) => [x.mine, x.foe, x.other]) },
      album: r.won
        ? `전교 회장 선거에서 ${r.mine} 대 ${r.foe}${particle(String(r.foe), '으로/로')} {이웃}을/를 이겼다. ${best.grade}학년에서 제일 많이 앞섰다. 공약은 ‘화장실에 휴지가 안 떨어지게’였다.`
        : `전교 회장 선거에서 ${r.mine} 대 ${r.foe}${particle(String(r.foe), '으로/로')} 졌다. ${best.grade}학년에서 제일 많이 밀렸다. 이긴 {이웃}은/는 급식에 치킨이 나오게 하겠다고 했다.`,
      best,
    }
  }
  // 결과 이야기는 떠날 때 하나로 정해져 온다. 개표가 끝나면 그 이름을 개표 결과에 맞춘다.
  function voteTurn(s, item, won) {
    const id = won ? 'o-vote-win' : 'o-vote-lose'
    if (item.id === id) return
    for (const row of s.album || []) if (row.once === item.id) row.once = id
    item.id = id
  }
  // 쪽지에 두 번 적힌 것이 있으면 그걸 고르고, 없으면 공이다.
  const voteAuto = (s) => {
    const list = voters(s).rows.map((r) => r.wish)
    return ['time', 'meal', 'ball'].find((k) => list.filter((w) => w === k).length > 1) || (list.includes('ball') ? 'ball' : 'time')
  }

  // ── 시 대회 100미터 ────────────────────────────────────
  const tries = [10, 7, 4, 1],
    late = [0, 0, 0.13, 0.3],
    shoesName = ['신던 운동화', '양말 한 켤레', '양말 두 켤레 겹치기', '양말 세 켤레 겹치기'],
    cheers = {
      steady: { say: '“연습한 대로만 해.”', mark: '규칙' },
      push: { say: '“앞에 있는 애 하나만 따라잡아 봐.”', mark: '밀기' },
      treat: { say: '“꼴찌 해도 떡볶이 사 줄게.”', mark: '웃기' },
    }
  function runner(s) {
    const fit = 1 + Math.floor(luck(s, 'sprint/fit') * 3),
      nights = typeof gifts === 'undefined' ? 0 : gifts.count(s, 3)
    // 빌려 온 신발이 얼마나 큰지. 열에 여덟은 맞는 켤레 수와 같다.
    const seen = luck(s, 'sprint/clue') < 0.8 ? fit : fit === 2 ? (luck(s, 'sprint/clue2') < 0.5 ? 1 : 3) : 2
    return {
      fit, nights,
      clue: ['', '{아이} 발에 조금 크다.', '{아이} 발보다 한 치수가 크다.', '{아이} 발보다 두 치수는 크다.'][seen],
      form: limit(Math.min(nights, 60) * 0.007 + (s.성실 - 50) * 0.008 - Math.max(0, s.피로 - 45) * 0.008, -0.3, 0.6),
    }
  }
  function feelOf(who, shoe) {
    if (!shoe) return { key: 'old', say: '“편해. 근데 바닥이 좀 미끄러워.”' }
    const d = shoe - who.fit
    return d < -1
      ? { key: 'loose', say: '“걸을 때마다 뒤꿈치가 쑥 빠져.”' }
      : d < 0
        ? { key: 'bit', say: '“뒤꿈치가 살짝 들려. 끈을 꽉 묶으면 될 것 같기도 해.”' }
        : d === 0
          ? { key: 'fit', say: '“어, 이거 안 움직인다.”' }
          : d === 1
            ? { key: 'tight', say: '“안 벗겨지긴 하는데 발가락이 접혀.”' }
            : { key: 'squeeze', say: '“발이 안 들어가. 억지로 넣으면 아파.”' }
  }
  const offAt = { loose: 0.8, bit: 0.3 },
    shoeTime = { old: 0, loose: -0.1, bit: -0.44, fit: -0.5, tight: -0.16, squeeze: 0.2 }
  // 한마디가 {아이}한테 통하나. 밀어주면 달리는 아이와 굳는 아이가 있다.
  function cheerOf(s, key) {
    if (!cheers[key]) return 0
    const like = likes(s, cheers[key].mark)
    return key === 'push' ? (like > 0 ? -0.18 : like < 0 ? 0.15 : -0.03) : key === 'treat' ? (s.스트레스 > 45 ? -0.1 : 0) + (like > 0 ? -0.06 : like < 0 ? 0.05 : 0) : s.성실 >= 58 ? -0.12 : -0.05
  }
  // 뛰는 중에 관중석에서 지르는 말. 신발이 벗겨질 아이인지, 떨고 있는 아이인지에 따라 약이 되기도 하고 독이 되기도 한다.
  const shouts = {
    arms: { say: '“팔! 팔을 더 흔들어!”', note: '덜 떨면 빨라지고, 긴장하면 폼이 무너져요' },
    shoe: { say: '“신발 벗겨져도 그냥 뛰어!”', note: '벗겨지면 도움 돼요. 아니면 발밑을 봐요' },
    hush: { say: '소리치지 않고 끝까지 본다', note: '빠르기는 그대로. 제 힘으로 뛰어요' },
  }
  const shoutOf = (s, key, off) => (key === 'arms' ? (s.스트레스 < 45 ? -0.14 : 0.12) : key === 'shoe' ? (off ? -1.5 : 0.07) : 0)
  function sprint(s, tried = [], cheer = '', shout = '') {
    const who = runner(s),
      shoe = tried.at(-1),
      feel = shoe == null ? null : feelOf(who, shoe),
      off = !!feel && luck(s, 'sprint/off') < (offAt[feel.key] || 0),
      slow = late[Math.min(3, tried.length)],
      help = cheerOf(s, cheer),
      mine = 14.4 - who.form + (feel ? shoeTime[feel.key] : 0) + slow + help + sway(s, 'sprint/me') * 0.18 + shoutOf(s, shout, off) + (off ? 2.6 : 0),
      // 여덟 가운데 일곱. 5번 줄이 {아이}다.
      gaps = [-0.56, -0.42, -0.24, -0.06, 0.12, 0.32, 0.58].map((gap, i) => ({ gap, at: luck(s, 'sprint/lane' + i) })).sort((a, b) => a.at - b.at)
    const others = [1, 2, 3, 4, 6, 7, 8].map((no, i) => ({ no, time: 13.6 + gaps[i].gap + sway(s, 'sprint/n' + no) * 0.34, start: sway(s, 'sprint/start' + no) * 0.16 }))
    const meStart = slow * 0.6 + (feel?.key === 'old' ? 0.06 : 0) - 0.02
    let was = 0
    const board = [...others, { no: 5, mine: true, time: mine }]
      .sort((a, b) => a.time - b.time)
      .map((r, i) => {
        // 0.01초까지 재고, 같은 숫자는 만들지 않는다.
        const time = Math.max(Math.round(r.time * 100), was + 1)
        was = time
        return { ...r, place: i + 1, time: time / 100 }
      })
    const row = board.find((r) => r.mine),
      // 세 장면의 자리: 출발 직후, 60미터, 결승선
      at = [
        (r) => (r.mine ? meStart : r.start) + r.time * 0.01,
        (r) => (r.mine ? 7.9 + (mine - (off ? 2.6 : 0) - 13.6) * 0.6 + (off ? 0.35 : 0) + slow * 0.3 : 7.9 + (r.time - 13.6) * 0.6 + r.start * 0.3),
        (r) => r.time,
      ],
      all = [...others, { no: 5, mine: true, time: mine }],
      scenes = at.map((f, k) => {
        const times = all.map((r) => ({ no: r.no, mine: !!r.mine, t: f(r) })).sort((a, b) => a.t - b.t),
          first = times[0].t
        return {
          place: times.findIndex((r) => r.mine) + 1,
          lanes: [1, 2, 3, 4, 5, 6, 7, 8].map((no) => {
            const r = times.find((x) => x.no === no)
            return { no, mine: no === 5, at: limit([0.12, 0.62, 1][k] - (r.t - first) * [0.3, 0.16, 0.14][k], 0, 1) }
          }),
        }
      })
    return { ...who, tried, shoe, feel, off, cheer, help, slow, left: tries[Math.min(3, tried.length)], shout, board, place: row.place, time: row.time, scenes }
  }
  function sprintSay(s, r, k) {
    const at = r.scenes[k],
      where = nth(at.place)
    if (!k) return tell(s, r.slow > 0.2 ? `탕! 몸이 덜 풀려서 {아이}이/가 늦게 나왔다. ${where}다.` : r.feel.key === 'old' ? `탕! {아이} 발이 살짝 미끄러졌다. ${where}다.` : at.place > 4 ? `탕! {아이}이/가 조금 늦게 나왔다. ${where}다.` : `탕! {아이}이/가 잘 튀어 나갔다. ${where}다.`)
    if (k === 1) {
      if (r.off) return tell(s, '한 짝이 덜렁거린다 싶더니 벗겨졌다. {아이}은/는 멈추지 않는다. 한쪽은 양말 바람이다.')
      const up = r.scenes[0].place - at.place,
        shoe = { fit: '신발이 발에 딱 붙어 있다.', bit: '뒤꿈치가 들리는데 아직 안 벗겨졌다.', loose: '신발이 덜렁거리는데 용케 안 벗겨졌다.', tight: '발가락이 접힌 채로 뛴다.', squeeze: '발이 아픈지 얼굴을 찡그린다.', old: '늘 신던 신발이라 발은 편해 보인다.' }[r.feel.key]
      return tell(s, `60미터. ${shoe} ${up > 0 ? `${['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'][up]}${up === 1 ? '를' : '을'} 제쳤다. ${where}다.` : up < 0 ? `앞의 아이들이 더 빠르다. ${where}다.` : `그대로 ${where}다.`}`)
    }
    const near = r.board.filter((x) => Math.abs(x.time - r.time) < 0.11).length
    return tell(s, r.off ? `${r.shout === 'shoe' ? '내 말을 들었는지 {아이}은/는 벗겨진 신발을 돌아보지도 않았다. ' : ''}한쪽은 양말 바람으로 결승선까지 다 뛰었다. 관중석에서 박수가 제일 크게 나왔다.` : near > 2 ? '셋이 거의 한꺼번에 들어왔다. 선생님들이 화면을 다시 돌려 본다.' : near > 1 ? '옆 줄 아이와 거의 같이 들어왔다. 누가 먼저인지 여기서는 안 보인다.' : '{아이}이/가 결승선을 지나고도 한참을 더 뛰었다. 등수는 아직 안 나왔다.')
  }
  const sprintKeep = (r) => ({ place: r.place, time: r.time, off: r.off, shoe: r.shoe, feel: r.feel.key })
  const clockSay = (time) => time.toFixed(2) + '초'
  const sprintEnd = (s, r) => {
    const medal = r.off ? '' : ['', '금메달', '은메달', '동메달'][r.place] || '',
      body = r.off
        ? two(s, 'sprint', ['{아이}이/가 벗겨진 신발 한 짝을 들고 돌아왔다. 선생님들까지 일어나서 박수를 치셨다. {아이}은/는 고개를 안 들었다.', '결승선에서 어떤 엄마가 {아이} 신발 한 짝을 주워다 주셨다. “끝까지 뛰는 거 봤어.” {아이}은/는 고맙다고만 했다.'])
        : medal
          ? two(s, 'sprint', [`시상대에 선 {아이}이/가 나를 찾느라 두리번거렸다. ${r.shoe ? '발뒤꿈치가 까졌는데 메달만 만진다.' : '신던 운동화 그대로 올라갔다.'}`, `체육 선생님이 나보다 더 크게 소리를 지르셨다. {아이}은/는 메달을 깨물어 보더니 진짜 쇠라고 했다.`])
          : r.place < 7
            ? two(s, 'sprint', ['기록판을 본 {아이}이/가 제자리에서 한 번 뛰었다. 연습 때보다 0.2초 빨랐단다.', `“${r.place}등이면 시에서 ${r.place}등이잖아.” {아이}이/가 물을 마시면서 말했다. 연습 때보다 0.2초 빨랐다.`])
            : two(s, 'sprint', ['{아이}이/가 숨을 고르면서 웃었다. 앞에 애들이 너무 빨라서 뛰면서 구경했단다.', '“다들 새처럼 뛰어.” {아이}이/가 바닥에 누워서 말했다. 옆에 나도 앉았다.'])
    return {
      title: r.off ? `100미터 ${r.place}등, 한쪽은 양말 바람으로 뛰었다` : `100미터 ${r.place}등, ${clockSay(r.time)}${medal ? `. ${medal}` : ''}`,
      body,
      fx: (r.shout === 'hush' ? '신뢰+3 ' : '') + (r.off ? '스스로+4 의욕-4 스트레스+5 피로+6' : medal ? '의욕+10 꾸준+4 피로+6' : r.place < 7 ? '의욕+4 꾸준+5 피로+5' : '신뢰+5 스트레스-3 피로+5'),
      scene: { place: r.place === 1 && !r.off ? 'moments8:6' : 'moments8:5', who: 'child', face: r.off ? 'quiet' : medal ? 'cheer' : 'giggle' },
      keep: sprintKeep(r),
      album: r.off
        ? '시 대회 100미터에서 빌린 육상화 한 짝이 벗겨졌다. {아이}은/는 한쪽은 양말 바람으로 결승선까지 다 뛰었다.'
        : `시 대회 100미터에서 ${r.place}등을 했다. ${clockSay(r.time)}.${medal ? ` ${medal}을 받았다.` : ''} ${r.shoe ? '빌린 육상화에 양말을 겹쳐 신고 뛰었다.' : '여덟 명 가운데 혼자 운동화를 신고 뛰었다.'}`,
    }
  }
  // 어림한 켤레부터 신겨 보고, 안 맞으면 느낌대로 한 번 바꾼다.
  function sprintAuto(s) {
    const clue = Math.max(1, ['', '조금', '한 치수', '두 치수'].findIndex((w) => w && runner(s).clue.includes(w))),
      list = [clue],
      feel = sprint(s, list).feel.key
    if (feel !== 'fit' && feel !== 'bit') list.push(limit(clue + { loose: 2, tight: -1, squeeze: -2 }[feel], 1, 3))
    return sprint(s, list, 'steady', 'hush')
  }

  const ends = { swim: swimEnd, vote: voteEnd, sprint: sprintEnd }
  return { shouts, swim, swimAuto, swimSay, vote, voteAuto, voteTurn, sprint, sprintAuto, sprintSay, feelOf, ends, of, many, nth, clockSay, calls, pledges, replies, cheers, shoesName, swimNights }
})()
eventPlays.add('swim', { name: '수영 대회', stop: true, front: (s, id) => id === 'o-swim', auto: (s) => matches.ends.swim(s, matches.swimAuto(s)) })
eventPlays.add('vote', {
  name: '전교 회장 선거',
  stop: true,
  front: (s, id) => id === 'o-vote-win' || id === 'o-vote-lose',
  auto(s, item) {
    const r = matches.vote(s, matches.voteAuto(s), 'out')
    matches.voteTurn(s, item, r.won)
    eventPlays.duel(s, r.won)
    return matches.ends.vote(s, r)
  },
})
eventPlays.add('sprint', { name: '시 대회 100미터', stop: true, front: (s, id) => id === 'v-track-race', auto: (s) => matches.ends.sprint(s, matches.sprintAuto(s)) })
