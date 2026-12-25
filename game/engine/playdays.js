'use strict'
// 사진 찍는 날, 가방 싸기, 설날 윷놀이의 셈과 글. 화면(DOM)은 모른다. 그리는 것은 snaps.js 와 pack.js 가 한다.
//   playDays.summerOn(s)        이번 여름 사진을 내가 찍나 (초6, 중2)
//   playDays.wantsOf(s, 날)      그날 부탁받은 사진 { text, list: [{ name, kinds }] }. 없으면 null
//   playDays.gradOn(s)          중학교 졸업식 날인가
//   playDays.campOn(turn, s)    중1 수련회 전날. yutOn(turn, s) 윷놀이를 하는 설날(한 판에 한 번)
//   playDays.keep(s, 날)        찍은 석 장을 s.snaps 에 남기고 움직인 수치를 돌려준다
//   playDays.pin(s, 사진)       냉장고에 붙은 그해 사진을 바꾼다
const playDays = (() => {
  // 어른의 큰일로 집이 어수선해도 사진은 찍는다. 아이가 힘든 일을 겪는 동안에만 뺀다.
  const calmHome = (s) => !aching(s) && !shunned(s) && !affairTalk(s, 'photo')
  // 여기서 새로 멈춘 수. 그만큼 보통 이야기가 자리를 비킨다(calendar.js 의 pathSeats).
  const took = (s) => (s.flags.playSeats = (s.flags.playSeats || 0) + 1)
  const seats = (s) => s.flags.playSeats || 0
  // ── 사진 찍는 날 ──────────────────────────────────────
  // 초6과 중2의 여름은 가을에 무대가 없는 해다. 특강을 다닌 여름은 찍을 것이 학원 문뿐이라 뺀다.
  const summerOn = (s) =>
    (year(s) === 3 || year(s) === 5) &&
    month(s) === 8 &&
    !!s.holiday?.text &&
    s.holiday.turn === s.turn &&
    s.holiday.kind !== 2 &&
    calmHome(s)
  const gradOn = (s) => year(s) === 6 && month(s) === 2 && calmHome(s)

  // 찍힌 것의 이름표. tier 가 높을수록 잘 나왔다. 하나도 못 웃긴 날에도 깎이는 것은 없다.
  const kinds = {
    star: { tier: 4, tag: '최고!' },
    smile: { tier: 3, tag: '웃었다' },
    calm: { tier: 2, tag: '얌전함' },
    shut: { tier: 1, tag: '눈 감음' },
    blur: { tier: 1, tag: '흔들림' },
    out: { tier: 1, tag: '반쪽만' },
    block: { tier: 1, tag: '뒤통수' },
    wow: { tier: 1, tag: '놀란 얼굴' },
    pout: { tier: 1, tag: '삐짐' },
    yawn: { tier: 1, tag: '하품' },
    phone: { tier: 1, tag: '휴대폰 봄' },
    aside: { tier: 1, tag: '딴 데 봄' },
  }
  // 앨범에 적히는 이름. 뒤의 말이 있는 것은 그런 날에만 쓴다. 흔들림, 반쪽, 뒤통수, 하품, 놀란 얼굴은 예전 저장에만 있어서 새로 짓지 않는다.
  const names = {
    star: [
      ['공중에 뜬 {이름}', 'summer'],
      ['펄쩍 뛰는 {이름}', 'summer'],
      ['내가 찍은 것 가운데 제일 잘 나온 {이름}'],
      ['꽃다발 들고 크게 웃은 {이름}', 'grad'],
    ],
    smile: [
      ['활짝 웃은 {이름}', 'summer3 grad'],
      ['안 웃는 척하다가 웃은 {이름}', 'summer5'],
      ['결국 웃어 버린 {이름}', 'summer5'],
      ['웃음 참다가 터진 {이름}', 'summer3 grad'],
      ['잇몸까지 다 보이는 {이름}', 'summer3'],
      ['할머니한테 보낼 사진'],
    ],
    calm: [['증명사진처럼 나온 {이름}'], ['차렷하고 선 {이름}'], ['입은 다물었지만 잘 나온 {이름}']],
    shut: [['또 눈 감은 {이름}'], ['눈만 빼면 다 잘 나온 사진'], ['서서 자는 것처럼 나온 {이름}'], ['하필 눈 감을 때 누른 사진']],
    pout: [['그만 좀 찍으라는 {이름}'], ['몇 장째 찍히고 삐진 {이름}'], ['입이 한 뼘은 나온 {이름}']],
    phone: [['여기까지 와서 휴대폰만 보는 {이름}', 'summer'], ['사진은 안 보고 휴대폰만 보는 {이름}'], ['{이름}이/가 아니라 휴대폰을 찍은 사진']],
    aside: [['옆만 보는 {이름}'], ['누가 불렀는지 딴 데 보는 {이름}'], ['{이름} 귀가 제일 잘 나온 사진']],
  }
  const dayKey = (s, id) => (id === 'grad' ? 'grad' : id + year(s))
  // 한 집에서 같은 이름을 두 번 쓰지 않는다. 다 썼으면 처음부터 다시 쓴다.
  function nameShot(s, id, kind, taken = []) {
    const key = dayKey(s, id),
      open = (names[kind] || names.aside).filter(([, only]) => !only || only.split(' ').some((k) => key.startsWith(k))).map(([t]) => t),
      used = new Set([...(s.snaps || []).flatMap((r) => r.shots.map((v) => v.name)), ...taken]),
      fresh = open.filter((t) => !used.has(tell(s, t)))
    return tell(s, pickOne(s, 'snap/' + kind + taken.length, fresh.length ? fresh : open))
  }
  // 부탁받은 사진. 해마다 찍어 와야 할 것이 다르다.
  const wants = {
    summer3: {
      text: '할머니가 이 둘은 꼭 보내 달라고 하셨어요.',
      list: [{ name: '뛰는 사진', kinds: ['star', 'blur'], body: true }, { name: '웃는 사진', kinds: ['smile'] }],
    },
    summer5: {
      text: '10년 뒤에 {아이}이랑/랑 같이 보면서 웃을 사진이에요.',
      list: [{ name: '삐진 사진', kinds: ['pout'] }, { name: '웃는 사진', kinds: ['smile'] }],
    },
    grad: {
      text: '얌전한 건 할머니 댁 액자에 넣고, 꽃다발 번쩍 든 건 친구들한테 보낼 거예요.',
      list: [{ name: '얌전한 사진', kinds: ['calm'] }, { name: '꽃다발 번쩍 든 사진', kinds: ['star'] }],
    },
  }
  const wantsOf = (s, id) => wants[dayKey(s, id)] || null
  // body 는 온몸이 나온 그림이어야 한다. 서서 흔들린 얼굴은 뛰는 사진이 아니다.
  const asked = (w, v) => w.kinds.includes(v.k) && (!w.body || /^b/.test(v.m))
  // 찍은 것 가운데 부탁을 채운 것. 부탁마다 처음 맞은 한 장의 자리를 돌려준다. 없으면 -1.
  const metOf = (s, id, shots) => (wantsOf(s, id)?.list || []).map((w) => shots.findIndex((v) => asked(w, v)))
  const bestOf = (shots) => shots.reduce((a, v, i) => (kinds[v.k].tier > kinds[shots[a].k].tier ? i : a), 0)

  // 사진 밑에 붙는 뒷이야기. [잘 나온 날, 얌전한 날, 다 망한 날]
  const after = {
    summer3: [
      '뛰는 사진이랑 웃는 사진을 할머니께 보내 드렸다. 할머니가 노인정에 가서 한 바퀴를 다 돌리셨다고 한다.',
      '부탁받은 둘 가운데 하나만 보내 드렸다. 할머니가 나머지 하나는 추석에 직접 찍겠다고 하셨다.',
      '할머니가 부탁한 건 하나도 못 찍었다. {짝}한테 보여 줬더니 그래도 이게 제일 우리 애 같다고 한다.',
    ],
    summer5: [
      '삐진 얼굴도 웃는 얼굴도 다 찍었다. {아이}은/는 10년 뒤에는 이 사진부터 지우겠다고 했다.',
      '둘 가운데 하나는 놓쳤다. {아이}이/가 사진을 넘겨 보더니 지우라길래 알았다고 하고 앨범에 꽂았다.',
      '{아이}은/는 휴대폰만 들면 얼굴부터 돌린다. 노린 건 하나도 못 찍었는데 중2 여름이 딱 이랬다.',
    ],
    grad: [
      '얌전한 건 할머니 댁 액자로 가고, 꽃다발을 번쩍 든 건 친구들 단톡방으로 갔다. 냉장고에도 한 장 붙이기로 했다.',
      '둘 가운데 하나만 찍었다. 나머지 하나는 집에 와서 교복을 한 번 더 입고 찍기로 했다.',
      '3년 만의 졸업식인데 찍으려던 건 하나도 못 찍었다. {아이}이/가 그래도 냉장고에는 하나 붙이자고 했다.',
    ],
  }
  const alone = {
    summer3: '할머니가 부탁한 건 하나도 못 찍었다. 그래도 보내 드렸더니 이게 제일 {아이} 같다고 하신다.',
  }
  const rung = (kind) => [2, 2, 1, 0, 0][kinds[kind].tier]
  function afterLine(s, id, kind, met = null) {
    const key = dayKey(s, id),
      n = met == null ? rung(kind) : 2 - met
    return tell(s, (n === 2 && on(s, 'separate') && alone[key]) || (after[key] || after.summer3)[n])
  }
  // 잘 나오면 아이와 가까워지고, 다 망하면 같이 웃는다.
  const gains = (s, kind) => (kind === 'star' ? '신뢰+3 스트레스-2' : kind === 'smile' ? '신뢰+2 스트레스-1' : kind === 'calm' ? '신뢰+1' : on(s, 'separate') ? '스트레스-2' : '부부+1 스트레스-2')
  // shots 는 [{ k 종류, 그리는 데 쓰는 숫자들 }]. 사진을 한 장도 안 찍었으면 아무것도 안 남긴다.
  function keep(s, { id, place, shots, title }) {
    if (!shots?.length) return null
    const taken = []
    shots.forEach((v) => {
      v.name ||= nameShot(s, id, v.k, taken)
      taken.push(v.name)
    })
    const best = bestOf(shots),
      kind = shots[best].k,
      got = metOf(s, id, shots),
      met = got.length ? got.filter((i) => i >= 0).length : null,
      text = afterLine(s, id, kind, met),
      rec = { id, turn: s.turn, place, title, shots, best, text }
    // 어느 부탁을 채운 사진인지 사진에 적어 둔다.
    got.forEach((i, n) => i >= 0 && (shots[i].ask = wantsOf(s, id).list[n].name))
    ;(s.snaps ||= []).push(rec)
    if (id === 'summer') took(s)
    // 그날 앨범에 이미 꽂힌 사진이 있으면 내가 찍은 것으로 바꾼다.
    for (const list of [s.album, s.log]) {
      const row = list.findLast((r) => r.turn === s.turn && (r.title === title || r.title === '여름방학: ' + title))
      if (row) Object.assign(row, { place, shot: shots[best] })
    }
    return { rec, best, kind, text, moved: applyEffects(s, met == null ? gains(s, kind) : ['', '신뢰+2 스트레스-1', '신뢰+3 스트레스-2'][met] || (kinds[kind].tier > 1 ? '신뢰+1' : gains(s, kind))) }
  }
  // ── 말을 걸어 표정을 바꾸는 판 ──
  // 판은 { heat 0~3, face, last, left 말 걸 횟수, shots, seen } 이고 하던 일에 그대로 저장된다.
  // heat 는 기분이다. 0 딴 데 봄, 1 굳음, 2 웃을까 말까, 3 웃음. face 는 그 순간에만 나오는 얼굴이다(pout, hop, up, shut).
  // 같은 말도 아이의 성향(tastes)에 따라 다르게 먹힌다. 어떤 말이 통하는지는 한 번 걸어 보면 안다.
  const FILM = 3
  const say3 = '“여기 봐. 하나, 둘, 셋.”'
  const talks = {
    summer3: [
      { role: 'run', say: '“저기까지 뛰어 봐.”', hop: '{아이}이/가 저만큼 뛰어가서 펄쩍 뛰어올랐다.', same: '“더워. 싫어.” {아이}은/는 꿈쩍도 안 한다.', again: '“또 뛰라고?” {아이}이/가 입을 내밀었다.' },
      { role: 'joke', mark: '웃기', say: '“너 이에 김 꼈다.”', laugh: '{아이}이/가 혀로 이를 훑다가 거짓말인 걸 알고 깔깔 웃었다.', up: '“진짜?” {아이}이/가 입을 꾹 다물고 이쪽을 봤다.' },
      { role: 'count', mark: '규칙', say: say3, calm: '{아이}이/가 똑바로 서서 이쪽을 봤다.' },
      { role: 'send', mark: '함께', say: '“할머니가 벽에 걸어 두신대.”', laugh: '“할머니!” {아이}이/가 손을 흔들면서 활짝 웃었다.', up: '“그럼 잘 나와야지.” {아이}이/가 이쪽을 봤다.', pout: '“그럼 이상하게 나오면 안 되잖아.” {아이}이/가 입을 내밀었다.' },
    ],
    summer5: [
      {
        role: 'joke',
        mark: '웃기',
        say: (s) => (s.holiday?.kind === 4 && !on(s, 'separate') && !rainyTrip(s) ? '“어제 {짝}이/가 튜브에서 뒤집어진 거 봤어?”' : '“{나} 어제 엘리베이터에서 방귀 뀌었다.”'),
        laugh: '{아이}이/가 안 웃으려고 입을 꾹 다물더니 결국 피식 웃었다.',
        up: '“그래서?” 말은 그렇게 하면서도 이쪽을 봤다.',
      },
      { role: 'count', mark: '규칙', say: say3, calm: '{아이}이/가 휴대폰을 내리고 이쪽을 봤다. 얼굴은 굳어 있다.' },
      { role: 'wait', mark: '기다리기', say: '아무 말 없이 기다린다', laugh: '아무 말도 안 하니까 {아이}이/가 “뭐 하는 거야” 하고 피식 웃었다.', up: '가만히 있으니까 {아이}이/가 “왜?” 하고 이쪽을 봤다.', down: '{아이}이/가 다시 휴대폰을 본다.' },
      { role: 'send', mark: '나서기', say: '“{친구}한테 보낼 거야.”', laugh: '“{친구}한테? 잠깐만.” {아이}이/가 머리를 넘기다가 웃었다.', up: '“이상하게 찍지 마.” {아이}이/가 머리를 넘겼다.', pout: '“그걸 왜 보내!” {아이}이/가 팔짱을 꼈다.' },
    ],
    grad: [
      { role: 'flower', say: '“꽃다발 한번 들어 봐.”', upHigh: '{아이}이/가 꽃다발을 번쩍 들었다.', up: '{아이}이/가 꽃다발을 조금 들었다가 도로 내렸다.', same: '“무거워.” 꽃다발이 도로 내려갔다.', again: '“또? 팔 아파.” {아이}이/가 입을 내밀었다.' },
      { role: 'joke', mark: '웃기', say: '“이 교복 저녁에 버린다?”', laugh: '“안 돼, 놔둬!” {아이}이/가 웃음을 터뜨렸다.', up: '“버려.” 말은 그렇게 하면서 이쪽을 봤다.' },
      { role: 'count', mark: '규칙', say: say3, calm: '{아이}이/가 똑바로 서서 이쪽을 봤다.' },
      { role: 'send', mark: '함께', say: '“할머니가 벽에 걸어 두신대.”', laugh: '“할머니, 저 졸업했어요!” {아이}이/가 활짝 웃었다.', up: '{아이}이/가 옷깃을 폈다.', pout: '“그냥 빨리 찍어.” {아이}이/가 입을 내밀었다.' },
    ],
  }
  const plainSays = {
    laugh: '{아이}이/가 웃음을 터뜨렸다.',
    up: '{아이}이/가 이쪽을 봤다.',
    calm: '{아이}이/가 똑바로 서서 이쪽을 봤다.',
    same: '{아이}은/는 표정이 그대로다.',
    down: '{아이}이/가 딴 데를 본다.',
    pout: '{아이}이/가 입을 내밀었다.',
    still: '{아이}은/는 입을 내민 채로 있다.',
    mend: '나왔던 입이 들어갔다. {아이}이/가 이쪽을 봤다.',
    shut: '“셋” 하는 순간 {아이}이/가 눈을 감아 버렸다.',
  }
  const agains = {
    joke: '“또 그 얘기야?” {아이}이/가 입을 내밀었다.',
    send: '“아까 말했잖아.” {아이}이/가 입을 내밀었다.',
    count: '“또 하나, 둘, 셋이야?” {아이}이/가 입을 내밀었다.',
    wait: '너무 오래 말이 없으니까 {아이}이/가 “안 찍을 거야?” 하고 입을 내밀었다.',
  }
  const wordsOf = (s, id) => talks[dayKey(s, id)] || talks.summer3
  // 사이가 서먹하면 말도 네 번까지만 받아 준다.
  const patience = (s) => (s.신뢰 < 45 ? 4 : 6)
  // 말 하나를 건다. 새 판과, 화면에 띄울 글 { mood, line, went } 를 돌려준다.
  function speak(s, id, mood, n) {
    const w = wordsOf(s, id)[n],
      like = w.mark ? likes(s, w.mark) : 0,
      sulk = mood.face === 'pout',
      z = { ...mood, face: '', tired: false, last: n, left: mood.left - 1 },
      was = mood.heat
    let went
    const heat = (v) => {
      z.heat = Math.max(0, Math.min(3, v))
      went = z.heat === 3 ? 'laugh' : z.heat > was ? 'up' : z.heat < was ? 'down' : 'same'
    }
    const face = (v, h = 0) => {
      z.face = went = v
      z.heat = h
    }
    if (mood.last === n) {
      face('pout')
      went = 'again'
    } else if (w.role === 'run') {
      if (sulk || !was) {
        if (sulk) z.face = 'pout'
        went = 'same'
      } else face('hop', was - 1)
    } else if (w.role === 'flower') {
      if (sulk) {
        z.face = 'pout'
        went = 'same'
      } else if (was === 3) face('up', 2)
      else {
        z.heat = was + 1
        went = 'up'
        // 꽃다발만으로는 웃지 않는다.
        if (z.heat > 2) z.heat = 2
      }
    } else if (sulk && w.role !== 'joke' && like < 0) {
      z.face = 'pout'
      went = 'still'
    } else if (sulk) {
      z.heat = 1
      went = 'mend'
    } else if (w.role === 'joke') heat(was + (like > 0 ? 2 : 1))
    else if (w.role === 'send') like > 0 ? heat(was + 2) : face('pout')
    else if (w.role === 'wait') heat(was === 3 ? 2 : was + (like > 0 ? 1 : -1))
    else if (w.role === 'count') {
      if (like > 0) {
        z.heat = 1
        went = 'calm'
      } else face('shut', was)
    }
    // 웃던 아이에게 다른 말을 더 걸면 웃음이 풀린다. 웃긴 말을 또 하면 계속 웃는다.
    z.seen = { ...mood.seen, [n]: went }
    const line = went === 'again' ? w.again || agains[w.role] : went === 'up' && z.face === 'up' ? w.upHigh : w[went] || plainSays[went]
    return { mood: z, went, line: tell(s, line) }
  }
  // 그 얼굴로 찍으면 어떤 사진이 되나. 숫자의 뜻은 snaps.js 에 적혀 있다.
  function lookOf(s, id, { heat, face }) {
    const key = dayKey(s, id),
      flower = key === 'grad' ? { p: 'flower' } : {},
      teen = key === 'summer5'
    const v =
      face === 'pout'
        ? { k: 'pout', m: key === 'grad' ? 'cross' : 'sulky' }
        : face === 'hop'
            ? { k: 'star', m: 'b5', y: 0.2 }
            : face === 'up'
              ? { k: 'star', m: 'cheer', p: 'flowerUp' }
              : face === 'shut'
                ? { k: 'shut', m: key === 'grad' ? 'kids' : 'home', e: 1 }
                : [
                    key === 'grad' ? { k: 'phone', m: 'phone' } : teen ? { k: 'phone', m: 'giggle' } : { k: 'aside', m: 'home', f: 1 },
                    { k: 'calm', m: key === 'grad' ? 'kids' : 'uneasy' },
                    { k: 'calm', m: key === 'grad' ? 'kids' : teen ? 'uneasy' : 'home' },
                    { k: 'smile', m: teen ? 'home' : 'cheer' },
                  ][heat]
    return { x: 0, y: 0, ...flower, ...v }
  }
  const faceNames = { pout: '삐진 얼굴', hop: '펄쩍 뛰는 중', up: '꽃다발을 번쩍 든 얼굴', shut: '눈을 감은 얼굴' }
  function faceName(s, id, { heat, face, tired }) {
    const key = dayKey(s, id)
    if (face) return tired && face === 'shut' ? '눈을 깜빡이는 중' : faceNames[face]
    return [/summer5|grad/.test(key) ? '휴대폰 보는 중' : '딴 데 보는 중', key === 'grad' ? '얌전한 얼굴' : '굳은 얼굴', '웃을까 말까 한 얼굴', key === 'summer5' ? '피식 웃는 얼굴' : '활짝 웃는 얼굴'][heat]
  }
  // 한 장 찍는다. 찍고 나면 표정이 풀려서 한마디 더 걸어야 눈을 뜬다. 삐진 얼굴만은 그대로다.
  function press(s, id, mood) {
    const v = lookOf(s, id, mood),
      z = { ...mood, shots: [...mood.shots, v] }
    v.name = nameShot(s, id, v.k, mood.shots.map((r) => r.name))
    if (mood.face !== 'pout') Object.assign(z, { face: 'shut', tired: true, heat: mood.face ? mood.heat : Math.max(0, Math.min(1, mood.heat - 1)) })
    return z
  }
  const filmOver = (mood) => mood.shots.length >= FILM || (mood.left < 1 && !!mood.tired)
  // 부탁받은 둘을 횟수 안에 다 찍을 길이 있나. 있는 얼굴이면 찍고, 없으면 말을 하나 걸어 본다.
  function reachable(s, id, mood) {
    const list = wantsOf(s, id)?.list
    if (!list) return true
    let row = [[mood, 0]]
    const all = (1 << list.length) - 1
    while (row.length) {
      const more = new Map()
      for (const [z, got] of row) {
        const v = lookOf(s, id, z),
          hit = list.findIndex((w, i) => !(got & (1 << i)) && asked(w, v))
        for (const [y, have] of hit < 0 ? [[z, got]] : [[z, got], [{ ...z, face: z.face === 'pout' ? 'pout' : 'shut', heat: z.face ? z.heat : Math.max(0, Math.min(1, z.heat - 1)) }, got | (1 << hit)]]) {
          if (have === all) return true
          if (y.left) for (let n = 0; n < 4; n++) {
            const to = speak(s, id, y, n).mood
            more.set([to.heat, to.face, to.last, Object.keys(to.seen).join(''), have].join(), [to, have])
          }
        }
      }
      row = [...more.values()]
    }
    return false
  }
  // 첫 얼굴은 집마다 다르다. 두 장을 다 찍을 길이 없는 집은 처음부터 조금 풀린 얼굴로 만난다.
  function moodStart(s, id) {
    const z = { heat: roll(s, 'snap/start/' + id) < 0.7 ? 0 : 1, face: '', last: -1, left: patience(s), shots: [], seen: {} }
    while (z.heat < 2 && !reachable(s, id, z)) z.heat++
    return z
  }
  // 벌써 알아낸 성향이 오늘 걸 말과 이어지면 수첩에 적힌 한 줄을 꺼내 본다. 어느 말인지는 짚어 주지 않는다.
  function wordNote(s, id) {
    const { mark } = wordsOf(s, id).find((w) => w.mark && s.known?.[w.mark]) || {}
    return mark ? tell(s, '수첩에 적어 둔 것: ' + learnedLines[mark][s.known[mark] > 0 ? 1 : 0]) : ''
  }
  // 자동으로 볼 때 누를 것. -1 은 찰칵, 나머지는 몇째 말인지다. 아무 말이나 걸다가 괜찮은 얼굴이면 찍는다. 늘 잘 찍지는 못한다.
  function autoPress(s, id, z) {
    const n = z.left * 4 + z.shots.length,
      v = lookOf(s, id, z),
      list = wantsOf(s, id)?.list,
      met = metOf(s, id, z.shots),
      good = list ? list.some((w, k) => met[k] < 0 && asked(w, v)) : v.k === 'smile' || v.k === 'star'
    if (!z.left || (good && roll(s, `snap/auto/${id}/see${n}`) < 0.8) || (!z.tired && z.left < FILM - z.shots.length + 1)) return -1
    return (z.last + 1 + Math.floor(roll(s, `snap/auto/${id}/say${n}`) * (z.last < 0 ? 4 : 3))) % 4
  }
  // 화면 없이 지나가는 집의 사진.
  function autoShots(s, id) {
    let z = moodStart(s, id)
    for (let i = 0; i < 12 && !filmOver(z); i++) {
      const n = autoPress(s, id, z)
      z = n < 0 ? press(s, id, z) : speak(s, id, z, n).mood
    }
    return z.shots
  }

  // 여름 사진은 다녀온 그곳에서 찍는다. 번호는 calendar.js 의 vacationTypes 와 같다.
  // 비만 온 바다에서 찍을 수는 없다. 하루 일찍 돌아온 집은 비 갠 우리 동네에서 찍는다.
  const rainyTrip = (s) => s.holiday?.kind === 4 && s.seen['w-trip-rain'] != null && year({ turn: s.seen['w-trip-rain'] }) === year(s)
  const homeEarly = (s) => rainyTrip(s) && /욕조/.test(s.holiday.text || '')
  const summerPlace = (s) => {
    const { kind, tripScene } = s.holiday
    if (homeEarly(s)) return 'playground'
    // 사진 찍기에는 아이가 다시 서므로 인물이 이미 있는 결과 컷은 쓰지 않는다.
    if (kind === 4 && tripScene?.id === 'w-trip-rain') return 'moments6:2'
    if (kind === 4 && tripScene?.id === 'w-trip-room') return tripScene.place === 'moments6:4' ? 'moments6:4' : 'moments6:3'
    return ({ 1: 'gym', 4: s.area === 6 ? 'regions:9' : 'regions:8' })[kind] || vacationTypes[kind].place
  }
  // 졸업식 사진은 그날 앨범에 끼우고 그해 냉장고 사진으로도 쓴다.
  function gradRow(s, r) {
    Object.assign(note(s, '중학교 졸업식', r.text, 'gate', true), { who: 'child', face: 'cheer', shot: r.rec.shots[r.best] })
  }
  const pinGrad = (s, rec, i) => pin(s, { turn: rec.turn, title: rec.shots[i].name, body: rec.text, place: 'gate', who: 'child', face: 'home', shot: rec.shots[i] })
  // 화면을 안 여는 집의 사진 찍는 날
  function autoDay(s, id) {
    if (id === 'grad') {
      const r = keep(s, { id, place: 'gate', title: '중학교 졸업식', shots: autoShots(s, id) })
      gradRow(s, r)
      pinGrad(s, r.rec, r.best)
      return r
    }
    const place = summerPlace(s),
      { title } = endHoliday(s)
    return keep(s, { id, place, title, shots: autoShots(s, id) })
  }

  // ── 냉장고 ────────────────────────────────────────────
  const pinSays = [
    ['“이거? 나 여기 콧구멍 보이는데. …그냥 붙여. 웃기니까.”', '“바꾸는 거야? 그럼 자석은 내가 고를래.”', '“이게 더 낫네. {친구} 오면 이거부터 보여 줘야지.”'],
    ['“갑자기 왜 바꿔? …뭐, 이게 낫긴 하네.”', '“친구들 올 때만 떼 줘.”', '“아, 이거 말고 딴거. …됐어, 그냥 붙여.”'],
    ['“옛날 사진을 왜 이제 와서 바꿔?” 말은 그러면서 {아이}이/가 한 번 더 보고 갔다.', '“물 마실 때마다 보이겠네. 알았어.”', '“{나}은/는 이런 거 진짜 좋아한다니까.”'],
  ]
  // 그해 냉장고 사진을 이것으로 바꾼다. 아직 안 붙인 해라면 2월을 기다리지 않고 붙인다.
  function pin(s, photo) {
    const grade = year(photo),
      at = s.keepsakes.findIndex((r) => r.grade === grade),
      now = s.keepsakes[at],
      { turn, title, body, place, who, face, shot } = photo,
      kept = { grade, turn, title, body, place, who, face, ...(shot && { shot }), line: tell(s, pickOne(s, 'pin/' + title, pinSays[Math.min(2, stage(s))])), pinned: true }
    if (now?.left) kept.left = now.left
    if (at >= 0) s.keepsakes[at] = kept
    else s.keepsakes.push(kept)
    s.keepsakes.sort((a, b) => a.grade - b.grade)
    return kept
  }
  // 사진첩 한 쪽. 내가 찍은 사진을 앞에 놓고, 그해 앨범에 꽂힌 날들이 뒤에 온다.
  function pageOf(s, grade) {
    const shots = (s.snaps || [])
        .filter((r) => year(r) === grade)
        .flatMap((r) =>
          r.shots.map((v, i) => ({ turn: r.turn, title: v.name, body: i === r.best ? r.text : tell(s, `${r.title} 때 찍은 사진이다.`), place: r.place, who: 'child', face: 'home', shot: v, mine: true, best: i === r.best })),
        ),
      days = s.album.filter((r) => year(r) === grade && !r.shot && r.place != null)
    return [...shots.toSorted((a, b) => a.turn - b.turn || b.best - a.best), ...days]
  }
  const pagesOf = (s) => [...new Set([...(s.snaps || []), ...s.album, ...s.keepsakes].map((r) => year(r)))].filter((g) => grades[g]).sort((a, b) => a - b)

  // ── 가방 싸기 ─────────────────────────────────────────
  // 가방은 가로 다섯 칸, 세로 네 칸. 물건마다 [가로, 세로]가 다르다. must 는 꼭 챙길 것, kid 는 아이가 넣고 싶어 하는 것이다.
  // say 는 넣을 때 하는 말, yes 와 no 는 넣었을 때와 뺐을 때 벌어진 일이다.
  const WIDE = 5,
    TALL = 4
  const bags = {
    camp: {
      place: 'tripBus',
      tag: '수련회 전날 밤',
      title: '내일부터 2박 3일, 가방 싸기',
      text: (s) => `{아이}이/가 내일 아침 여덟 시에 수련회 버스를 탄다. 꺼내 놓은 것의 절반밖에 안 들어간다. 둘째 날 비 올 확률은 ${Math.round(wetOdds(s) * 100)}퍼센트다.`,
      rule: '노란 별은 꼭 필요한 것, 분홍 하트는 {아이}이/가 좋아하는 것이에요.',
      stake: '별은 덜 지치게, 하트는 친구와 친해지게 해 줘요.',
      go: '가방을 연다',
      skip: '{아이}이/가 혼자 싸게 둔다',
      close: '지퍼를 닫는다',
      items: [
        { id: 'wear', name: '여벌 옷', w: 2, h: 2, must: 1, say: '“티셔츠 세 장이면 되지?”', no: '갈아입을 옷이 없어서 첫날 입은 옷을 3일 내내 입었다고 한다.' },
        { id: 'coat', name: '겉옷', w: 2, h: 2, must: 1, say: '“더운데 이걸 왜 가져가?”', no: '밤에 캠프파이어를 하는데 겉옷이 없어서 {친구} 담요에 같이 들어가 있었다고 한다.' },
        { id: 'towel', name: '수건', w: 2, h: 1, must: 1, say: '“수건은 숙소에 있는 거 아니야?”', no: '숙소에 수건이 없어서 티셔츠로 머리를 말렸다고 한다.' },
        { id: 'wash', name: '세면도구', w: 1, h: 2, must: 1, say: '“치약은 {친구} 거 쓰면 되는데.”', no: '칫솔이 없어서 {친구} 치약을 손가락에 짜서 이를 닦았다고 한다.' },
        { id: 'pill', name: '멀미약', w: 1, h: 1, must: 1, say: '“버스 타기 전에 먹으면 되지?”', no: '버스에서 멀미가 나서 맨 앞 선생님 옆자리로 옮겨 앉았다고 한다.' },
        { id: 'umbrella', name: '우산', w: 1, h: 3, say: '“우산은 자리를 너무 많이 차지해.”', rain: ['둘째 날 비가 왔는데 우산이 있어서 {친구}이랑/랑 같이 쓰고 다녔다고 한다.', '둘째 날 비가 쏟아졌는데 우산이 없어서 모자만 쓰고 뛰었다고 한다.'], yes: '비는 한 방울도 안 왔다. 우산은 묶인 그대로 돌아왔다.' },
        { id: 'snack', name: '과자', w: 2, h: 1, kid: 1, say: '“이건 꼭 가져가야 돼.”', yes: '밤에 과자를 뜯었더니 옆방 애들까지 열 명이 몰려왔다고 한다.', no: '과자가 없어서 {친구} 것을 얻어먹었다고 한다. 다음에는 꼭 넣어 달란다.' },
        { id: 'game', name: '보드게임', w: 2, h: 2, kid: 1, say: '“이거 있으면 애들이 다 우리 방으로 와.”', yes: '보드게임을 꺼냈더니 말도 안 해 본 애들까지 와서 같이 했다고 한다.', no: '보드게임을 두고 가서 둘째 날 낮에는 다들 심심해했단다.' },
        { id: 'torch', name: '손전등', w: 1, h: 1, kid: 1, say: '“담력 훈련 한대. 이거 있어야 돼.”', yes: '담력 훈련 때 손전등이 있어서 {아이}이/가 맨 앞에 섰다고 한다.', no: '담력 훈련 때 앞이 안 보여서 {친구} 옷을 붙잡고 따라갔다고 한다.' },
        { id: 'doll', name: '작은 인형', w: 1, h: 1, kid: 1, say: '“…그거 넣어 줘. 애들한테는 말하지 말고.”', yes: '인형은 베개 밑에 숨겨 놓고 잤는데 아무한테도 안 들켰다고 한다.', no: '인형이 없어서 첫날은 잠이 잘 안 왔다고 나한테만 말했다.' },
        { id: 'shoes', name: '슬리퍼', w: 2, h: 1, say: '“방에서만 신을 거야.”', yes: '슬리퍼를 가져온 애가 셋뿐이라 화장실 갈 때마다 빌려줬다고 한다.' },
        { id: 'book', name: '문제집', w: 1, h: 2, say: '“수련회에 문제집을 왜 가져가?”', yes: '문제집은 한 장도 안 펴고 그대로 돌아왔다. 무겁기만 했다고 한다.' },
      ],
    },
  }
  const cellsOf = (item, at) => {
    const x = at % WIDE,
      y = Math.floor(at / WIDE)
    if (at < 0 || x + item.w > WIDE || y + item.h > TALL) return null
    return Array.from({ length: item.w * item.h }, (_, i) => at + (i % item.w) + Math.floor(i / item.w) * WIDE)
  }
  // packed 는 { 물건: 왼쪽 위 칸 }. 그 자리에 놓을 수 있나. 자기가 있던 자리는 빈 것으로 친다.
  function roomFor(kind, packed, id, at) {
    const items = bags[kind].items,
      want = cellsOf(items.find((v) => v.id === id), at)
    if (!want) return false
    const full = new Set(Object.entries(packed).flatMap(([other, spot]) => (other === id ? [] : cellsOf(items.find((v) => v.id === other), spot))))
    return want.every((c) => !full.has(c))
  }
  const firstRoom = (kind, packed, id) => Array.from({ length: WIDE * TALL }, (_, i) => i).find((at) => roomFor(kind, packed, id, at)) ?? -1
  // 예보에 적힌 비 올 확률. 전날 밤에 보고 우산을 넣을지 정한다.
  const wetOdds = (s) => (roll(s, 'camp/sky') < 0.5 ? 0.7 : 0.3)
  // 다 싸고 나면 벌어지는 일. 잘못 싼 것부터 세 줄까지 말한다.
  function settleBag(s, kind, packed) {
    const { items } = bags[kind],
      inside = (v) => packed[v.id] != null,
      rains = roll(s, 'camp/rain') < wetOdds(s),
      lines = [],
      say = (text, good) => text && lines.length < 3 && !lines.some((l) => l.text === tell(s, text)) && lines.push({ text: tell(s, text), good })
    const must = items.filter((v) => v.must),
      missed = must.filter((v) => !inside(v)),
      liked = items.filter((v) => v.kid && inside(v))
    missed.slice(0, 2).forEach((v) => say(v.no, false))
    const umbrella = items.find((v) => v.rain)
    if (umbrella && rains) say(umbrella.rain[inside(umbrella) ? 0 : 1], inside(umbrella))
    // 넣은 것과 뺀 것이 하나씩은 꼭 나온다. 같은 물건을 싸도 집마다 다른 얘기가 나온다.
    const rest = items.filter((v) => !v.must && !(v.rain && rains)),
      by = (v) => roll(s, 'bag/' + v.id)
    const good = rest.filter((v) => inside(v) && v.yes).sort((a, b) => by(a) - by(b)),
      sorry = rest.filter((v) => !inside(v) && v.no).sort((a, b) => by(a) - by(b))
    const mix = [good[0], sorry[0], ...good.slice(1), ...sorry.slice(1)].filter(Boolean)
    for (const v of mix) say(inside(v) ? v.yes : v.no, inside(v))
    const ready = must.length - missed.length,
      fx = [!missed.length ? '신뢰+2 피로-3' : missed.length < 3 ? '신뢰+1' : '', liked.length ? '친구+' + Math.min(4, liked.length + (packed.game != null ? 1 : 0)) : '', !missed.length ? '스스로+1' : '']
    return { lines, ready, need: must.length, missed: missed.map((v) => v.id), rains, wet: !!umbrella && rains && !inside(umbrella), fx: fx.filter(Boolean).join(' ') }
  }
  const campOn = (turn, s) => turn === 50 && (turn !== s.turn || calmHome(s))
  function keepBag(s, kind, packed) {
    const r = settleBag(s, kind, packed)
    r.moved = r.fx ? applyEffects(s, r.fx) : []
    s.flags.campBag = { turn: s.turn, missed: r.missed, lines: r.lines.map((l) => l.text) }
    took(s)
    Object.assign(note(s, '수련회에 다녀온 날', r.lines.slice(0, 2).map((l) => l.text).join(' '), 'tripBus', true), { who: 'child', face: r.missed.length > 1 || r.wet ? 'sleepy' : 'cheer' })
    return r
  }
  // 화면 없이 지나가는 집은 꼭 필요한 것부터 넣고 남는 자리에 이것저것 넣는다.
  function autoBag(s, kind) {
    const packed = {}
    for (const v of bags[kind].items.toSorted((a, b) => (b.must || 0) - (a.must || 0) || roll(s, 'bag/auto/' + a.id) - roll(s, 'bag/auto/' + b.id))) {
      if (v.id === 'book') continue
      const at = firstRoom(kind, packed, v.id)
      if (at >= 0 && roll(s, 'bag/slip/' + v.id) > 0.12) packed[v.id] = at
    }
    return packed
  }

  // ── 설날 윷놀이 ───────────────────────────────────────
  // 할머니와 내가 한편, 짝과 아이가 다른 편이다. 처음부터 두면 십 분이 넘어서 말이 둘씩 남은 막판만 둔다.
  // 둘 다 먼저 내보내는 편이 이긴다. 떡국이 식기 전에 끝나게 여섯 번씩만 던지고, 그때는 앞선 편이 이긴다.
  const YUT = [46, 70, 94]
  // 한 판에 한 번. 초6, 중2, 고1 가운데 어느 설날인지는 집마다 다르다.
  const yutOn = (turn, s) => YUT[Math.floor(roll(s, 'yut/year', 0) * 3)] === turn && (turn !== s.turn || calmHome(s))
  // 윷놀이를 하는 설날에는 다른 명절 이야기가 자리를 비킨다. 수련회 사진 얘기는 다녀온 뒤에 온다.
  const hides = (s, e) => (e.topic === '명절' && month(s) === 1 && yutOn(s.turn, s)) || (e.id === 'b-photos340' && s.turn <= 50)

  // 판. 0은 집 밖, 1~19는 바깥길, 20은 집이라 밟으면 나간 것으로 친다(99). 21~28은 지름길이고 23이 방이다. 99는 다 나간 말이다.
  const next = (at, from) => {
    if (at === 5) return from ? 6 : 21
    if (at === 10) return from ? 11 : 26
    if (at === 21) return 22
    if (at === 22) return 23
    if (at === 23) return from && from < 26 ? 24 : 28
    if (at === 24) return 25
    if (at === 25) return 15
    if (at === 26) return 27
    if (at === 27) return 23
    if (at === 28) return 29
    if (at === 19 || at === 29) return 99
    return at + 1
  }
  // 멈췄다 떠날 때만 지름길로 든다. 지나갈 때는 가던 길로 간다.
  function walk(at, n) {
    const path = [at]
    let was = 0
    for (let i = 0; i < n && at !== 99; i++) {
      const to = next(at, was)
      was = at
      path.push((at = to))
    }
    return path
  }
  const leftTo = (at) => {
    let n = 0
    for (let p = at, was = 0; p !== 99 && n < 40; n++) [p, was] = [next(p, was), p]
    return n
  }
  const throws = [
    { n: 0, name: '낙', up: 2 },
    { n: 1, name: '도', up: 1 },
    { n: 2, name: '개', up: 2 },
    { n: 3, name: '걸', up: 3 },
    { n: 4, name: '윷', up: 4, more: true },
    { n: 5, name: '모', up: 0, more: true },
  ]
  // 던지는 법 셋. 차례로 낙, 도, 개, 걸, 윷, 모가 나올 확률이다. 단추에 적은 말(note)과 이 표가 같아야 한다.
  const yutWays = [
    { name: '살살 던진다', note: '윷·모 0%<br>멍석 밖 0%', odds: [0, 0.5, 0.35, 0.15, 0, 0] },
    { name: '그냥 던진다', note: '윷·모 10%<br>멍석 밖 10%', odds: [0.1, 0.2, 0.3, 0.3, 0.07, 0.03] },
    { name: '세게 던진다', note: '윷·모 30%<br>멍석 밖 30%', odds: [0.3, 0.05, 0.15, 0.2, 0.2, 0.1] },
  ]
  const oddsOf = (way) => (yutWays[way] || yutWays[1]).odds
  function castYut(way, luck) {
    let n = luck
    return throws[Math.max(0, oddsOf(way).findIndex((p) => (n -= p) < 0))] || throws[1]
  }
  // 승부욕이 있는 아이가 있는 편은 세게 던지는 날이 많다.
  const theirWay = (s, key) => (roll(s, 'yut/way/' + key) < (driven(s.temper) ? 0.7 : 0.3) ? 2 : 1)
  const throwAt = (s, side, way, key) => castYut(way, roll(s, `yut/${side}/${key}`))
  // 판을 새로 놓는다. 어느 쪽이 유리하지 않게 남은 칸 수를 맞춘다.
  const yutStart = (s) => pickOne(s, 'yut/start', [
    { us: [16, 11], them: [16, 13] },
    { us: [16, 12], them: [18, 12] },
    { us: [14, 13], them: [17, 12] },
  ])
  // 말 하나를 옮긴다. 우리 말과 만나면 업고, 상대 말과 만나면 잡는다. 업은 말은 늘 같이 간다.
  function moveYut(board, side, at, n) {
    const mine = board[side],
      other = side === 'us' ? 'them' : 'us',
      path = walk(at, n),
      to = path.at(-1),
      caught = to !== 99 && board[other].includes(to)
    return {
      path,
      to,
      caught,
      joined: to !== 99 && mine.some((p) => p === to && p !== at),
      board: {
        ...board,
        [side]: mine.map((p) => (p === at ? to : p)),
        [other]: caught ? board[other].map((p) => (p === to ? 0 : p)) : board[other],
      },
    }
  }
  const wonYut = (board) => ['us', 'them'].find((side) => board[side].every((p) => p === 99)) || ''
  const spots = (board, side) => [...new Set(board[side].filter((p) => p !== 99))]
  // 상대는 잡을 수 있으면 잡고, 나갈 수 있으면 나가고, 아니면 앞의 말을 옮긴다.
  function bestYut(board, side, n) {
    const score = (at) => {
      const r = moveYut(board, side, at, n)
      return (r.caught ? 50 : 0) + (r.to === 99 ? 40 : 0) + (r.joined ? 12 : 0) + (r.to === 5 || r.to === 10 || r.to === 23 ? 8 : 0) - leftTo(at) * 0.2
    }
    return spots(board, side).reduce((a, b) => (score(b) > score(a) ? b : a))
  }
  const leftOf = (board, side) => board[side].reduce((n, p) => n + (p === 99 ? 0 : leftTo(p)), 0)
  const aheadYut = (board) => (leftOf(board, 'us') <= leftOf(board, 'them') ? 'us' : 'them')
  // 상대가 옮길 말. 부부 사이가 좋은 집에서는 {짝}이 한 번쯤 우리 말을 못 본 척한다. { at, spared }
  function theirMove(s, board, n, used) {
    const at = bestYut(board, 'them', n),
      other = spots(board, 'them').find((p) => p !== at && !moveYut(board, 'them', p, n).caught)
    const kind = !used && !on(s, 'separate') && s.부부 > 60 && other != null && moveYut(board, 'them', at, n).caught
    return { at: kind ? other : at, spared: kind }
  }
  // 할머니의 훈수. 지금 판에서 잡거나 나갈 수 있는 눈을 세어서 말한다. 없는 말을 지어내지 않는다.
  const eyeNames = ['', '도', '개', '걸', '윷', '모']
  const cries = { more: ['옳지, 한 번 더! ', '봤지? 또 던져라. '], catch: ['잡았다! 한 번 더! ', '그러게 왜 거기 서 있니? 한 번 더 던져라. '] }
  // cry 는 방금 윷이나 모가 나왔거나(more) 상대 말을 잡았을 때(catch) 앞에 붙는 말이다.
  function granny(s, board, cry) {
    const say = grannyTip(s, board)
    return cry ? say.replace('“', '“' + pickOne(s, 'yut/cry/' + board.us.join(), cries[cry])) : say
  }
  // 할머니 말대로 던지면 어떻게 던지는 것인가.
  const grannyWay = (s, board) => (/살살|욕심|천천히/.test(grannyTip(s, board)) ? 0 : /세게|팍/.test(grannyTip(s, board)) ? 2 : 1)
  function grannyTip(s, board) {
    const mine = spots(board, 'us'),
      eyes = [1, 2, 3].map((n) => mine.map((at) => moveYut(board, 'us', at, n))),
      hit = eyes.findIndex((list) => list.some((m) => m.caught)) + 1,
      out = eyes.findIndex((list) => list.some((m) => m.to === 99)) + 1,
      last = board.us.filter((p) => p !== 99).length === 1 || (mine.length === 1 && out > 0),
      behind = leftOf(board, 'us') - leftOf(board, 'them')
    if (hit) return `“${eyeNames[hit]}만 나오면 쟤들 말 잡는다.${hit === 1 ? ' 살살 던져 봐라.' : ''}”`
    if (out === 1) return last ? '“도만 나와도 우리가 이긴다. 살살 해라.”' : '“도만 나와도 하나는 집이다. 살살 해라.”'
    if (out) return `“${eyeNames[out]}만 나와도 ${last ? '우리가 이긴다' : '하나는 집이다'}.”`
    return pickOne(s, 'yut/granny/' + board.us.join() + board.them.join(), behind > 4 ? ['“쟤들이 한참 앞섰다. 이럴 때는 세게 던져야지.”', '“이대로 가면 우리가 설거지다. 팍 던져라.”'] : behind < -4 ? ['“우리가 앞섰다. 욕심내지 마라.”', '“천천히 가자. 급할 거 없다.”'] : ['“비슷비슷하다. 네 마음대로 던져라.”', '“아직 모른다. 잘 보고 던져라.”'])
  }
  const yutSays = {
    intro: [
      '떡국을 먹고 할머니가 윷을 꺼내셨다. 할머니와 내가 한편, {짝}과/와 {아이}이/가 한편이다. 지는 편이 설거지를 한다.',
      '설거지가 산더미다. 할머니가 지는 편이 다 하자면서 윷을 꺼내셨다. 나는 할머니 편이고 {짝}과/와 {아이}이/가 한편이다.',
    ],
    alone: '떡국을 먹고 할머니가 윷을 꺼내셨다. 할머니와 내가 한편, {아이}과/와 사촌이 한편이다. 지는 편이 설거지를 한다.',
    out: ['{아이}: “낙이다! 멍석 밖으로 나갔어!”', '윷가락 하나가 소파 밑으로 들어갔다. 낙이라서 한 번 쉰다.'],
    caught: ['{아이}: “잡았다! {나}, 처음부터 다시 가!”', '{아이}이/가 우리 말을 집어서 할머니 앞에 내려놨다.', '할머니: “괜찮다. 또 가면 되지.”'],
    join: ['할머니: “업었다. 이제 둘이 같이 간다.”'],
    home: ['할머니: “하나는 벌써 나갔다! 이제 하나만 더 나가면 돼.”'],
    spared: ['{짝}이/가 할머니 눈치를 보더니 다른 말을 옮겼다. {아이}이/가 “방금 잡을 수 있었잖아!” 하고 소리쳤다.'],
    theirOut: ['윷가락이 멍석 밖으로 굴러갔다. 할머니가 “낙이다!” 하고 제일 크게 외치셨다.'],
    theirs: ['{아이}이/가 두 손으로 비비다가 던졌다.', '{아이}이/가 “모 나와라!” 하고 던졌다.', '{아이}이/가 무릎을 꿇고 앉아서 던졌다.', '{아이}이/가 눈을 감고 던졌다.'],
    win: [
      '우리가 이겼다. {짝}과/와 {아이}이/가 고무장갑을 하나씩 나눠 끼고 부엌으로 갔다. 할머니는 귤을 까 주시면서 내년에도 한편 하자고 하셨다.',
      '우리가 이겼다. {아이}이/가 한 판만 더 하자고 졸랐는데 할머니가 설거지부터 하고 오라고 하셨다. 둘이 부엌에서 떠드는 소리가 거실까지 들렸다.',
    ],
    winAlone: '우리가 이겼다. {아이}과/와 사촌이 고무장갑을 하나씩 나눠 끼고 부엌으로 갔다. 할머니는 귤을 까 주시면서 내년에도 한편 하자고 하셨다.',
    lose: [
      '졌다. 할머니는 허리가 아프다고 누우셔서 그 많은 설거지를 내가 했다. {아이}이/가 옆에서 접시를 닦아 주면서 아까 잡은 얘기를 세 번이나 했다.',
      '졌다. 고무장갑을 끼는데 {아이}이/가 와서 헹구는 건 자기가 하겠다고 했다. 이긴 사람이 왜 하냐고 했더니 심심해서 그런단다.',
    ],
  }
  function settleYut(s, won) {
    took(s)
    const apart = on(s, 'separate'),
      text = tell(s, won && apart ? yutSays.winAlone : pickOne(s, 'yut/end', yutSays[won ? 'win' : 'lose'])),
      moved = applyEffects(s, won ? (apart ? '신뢰+3 스트레스-4 체력+3' : '신뢰+3 부부+2 스트레스-4 체력+3') : '신뢰+4 스트레스-4 체력-2')
    Object.assign(note(s, won ? '설날 윷놀이에서 이긴 날' : '설날 윷놀이에서 진 날', text, 'grandma', true), { who: 'grandmaMe', face: 'cheer' })
    return { won, text, moved }
  }
  // 화면 없이 지나가는 집의 윷놀이는 반반이다.
  const autoYut = (s) => settleYut(s, roll(s, 'yut/auto') < 0.5)

  return {
    seats, summerOn, gradOn, kinds, nameShot, bestOf, keep, autoShots, autoDay, summerPlace, rainyTrip, homeEarly,
    FILM, wordsOf, patience, speak, press, lookOf, faceName, filmOver, moodStart, wordNote, autoPress, gradRow, pinGrad, afterLine, pin, pageOf, pagesOf,
    bags, WIDE, TALL, cellsOf, roomFor, firstRoom, settleBag, keepBag, autoBag, campOn,
    wantsOf, asked, metOf, yutOn, hides, walk, leftTo, leftOf, throws, yutWays, castYut, oddsOf, theirWay, throwAt, theirMove, granny, grannyWay, yutStart, moveYut, wonYut, spots, bestYut, aheadYut, yutSays, settleYut, autoYut,
  }
})()
