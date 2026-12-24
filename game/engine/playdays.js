'use strict'
// 사진 찍는 날, 가방 싸기, 설날 윷놀이의 셈과 글. 화면(DOM)은 모른다. 그리는 것은 snaps.js 와 pack.js 가 한다.
//   playDays.summerOn(s)        이번 여름 사진을 내가 찍나 (초6, 중2)
//   playDays.stageOn(s)         이번 무대에서 사진을 찍나 (초5, 중3, 고1)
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
  // 중1은 할 말을 알려 주고 고2는 셋이 찍는다. 나머지 세 해에 아이를 찍는다.
  const stageOn = (s) => [2, 6, 7].includes(year(s))
  // 아이가 힘든 가을. 무대에서 딱 한 번만 웃는다.
  const hardDay = (s) => !calmHome(s)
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
    phone: { tier: 1, tag: '딴 데 봄' },
  }
  // 앨범에 적히는 이름. 뒤의 말이 있는 것은 그런 날에만 쓴다.
  const names = {
    star: [
      ['공중에 뜬 {이름}', 'stage summer3'],
      ['내가 찍은 것 가운데 제일 잘 나온 {이름}'],
      ['{아이}이/가 먼저 브이를 한 날', 'summer5'],
      ['꽃다발 들고 크게 웃은 {이름}', 'grad'],
      ['{나}를 보고 뛰어오르는 {이름}', 'stage summer3'],
    ],
    smile: [
      ['활짝 웃은 {이름}', 'stage summer3 grad'],
      ['입꼬리만 올라간 {이름}', 'summer5'],
      ['안 웃는 척하다가 웃은 {이름}', 'summer5'],
      ['잇몸까지 다 보이는 {이름}', 'stage summer3'],
      ['웃음 참다가 터진 {이름}', 'stage summer3 grad'],
      ['할머니한테 보낼 사진'],
      ['찍는 줄 모르고 웃은 {이름}', 'summer5 grad stage6 stage7'],
    ],
    calm: [['증명사진처럼 나온 {이름}'], ['차렷하고 선 {이름}'], ['입은 다물었지만 잘 나온 {이름}']],
    shut: [['또 눈 감은 {이름}'], ['눈만 빼면 다 잘 나온 사진'], ['서서 자는 것처럼 나온 {이름}'], ['하필 눈 감을 때 누른 사진']],
    blur: [['너무 빨라서 못 찍은 {이름}'], ['얼굴이 두 개로 나온 {이름}'], ['내 손이 떨려서 번진 사진'], ['누군지 우리만 아는 사진']],
    out: [['반쪽만 나온 {이름}'], ['{아이}은/는 거의 없고 배경만 나온 사진'], ['화면 밖으로 도망간 {이름}']],
    block: [['{이름} 대신 찍힌 남의 뒤통수'], ['모르는 사람 뒤통수가 제일 잘 나온 사진'], ['{아이}은/는 어디 있을까요']],
    wow: [['누가 불러서 깜짝 놀란 {이름}'], ['귀신이라도 본 것 같은 {이름}']],
    pout: [['그만 좀 찍으라는 {이름}'], ['열 장째 찍히고 삐진 {이름}'], ['입이 한 뼘은 나온 {이름}']],
    yawn: [['하품하다 딱 걸린 {이름}'], ['교장 선생님 말씀을 듣는 {이름}', 'stage grad'], ['오늘도 졸린 {이름}']],
    phone: [['여기까지 와서 휴대폰만 보는 {이름}', 'summer'], ['사진은 안 보고 휴대폰만 보는 {이름}']],
  }
  const dayKey = (s, id) => (id === 'grad' ? 'grad' : id + year(s))
  // 한 집에서 같은 이름을 두 번 쓰지 않는다. 다 썼으면 처음부터 다시 쓴다.
  function nameShot(s, id, kind, taken = []) {
    const key = dayKey(s, id),
      open = names[kind].filter(([, only]) => !only || only.split(' ').some((k) => key.startsWith(k))).map(([t]) => t),
      used = new Set([...(s.snaps || []).flatMap((r) => r.shots.map((v) => v.name)), ...taken]),
      fresh = open.filter((t) => !used.has(tell(s, t)))
    return tell(s, pickOne(s, 'snap/' + kind + taken.length, fresh.length ? fresh : open))
  }
  const bestOf = (shots) => shots.reduce((a, v, i) => (kinds[v.k].tier > kinds[shots[a].k].tier ? i : a), 0)

  // 사진 밑에 붙는 뒷이야기. [잘 나온 날, 얌전한 날, 다 망한 날]
  const after = {
    stage2: [
      '집에 오는 길에 {아이}이/가 사진을 스무 번은 넘게 봤다. 그러더니 할머니한테도 보내 달라고 했다.',
      '{아이}이/가 사진을 보더니 자기가 이렇게 얌전히 서 있었냐고 했다. 무대에서는 떨려서 아무 생각도 안 났단다.',
      '세 장 다 망했다. {아이}은/는 보자마자 배를 잡고 웃더니 하나도 지우지 말라고 했다.',
    ],
    stage6: [
      '{아이}이/가 웃은 사진을 반 단톡방에 올려도 되냐고 먼저 물었다. 밤까지 답장이 스무 개 넘게 왔다고 한다.',
      '{아이}이/가 사진을 보더니 가운뎃줄은 원래 얼굴이 작게 나온다고 했다. 그래도 지우라는 말은 안 했다.',
      '제대로 나온 게 하나도 없다. {아이}이/가 “{나}, 휴대폰 바꿔야겠다” 하면서 웃느라 말을 못 했다.',
    ],
    stage7: [
      '{아이}이/가 이 사진은 자기한테도 보내 달라고 했다. 프로필 사진이 그날 밤에 바뀌어 있었다.',
      '{아이}이/가 이만하면 괜찮다고 했다. 고등학생이 되고 나서 사진을 찍게 해 준 게 어디냐 싶다.',
      '세 장을 다 보여 줬더니 {아이}이/가 친구들한테 이걸 보여 주면 큰일 난다고 했다. 나만 갖고 있기로 했다.',
    ],
    summer3: [
      '{아이}이/가 이 사진을 자기 책상 앞에 붙이겠다고 해서 저녁에 한 장 뽑아 줬다.',
      '{아이}이/가 웃는 걸 찍고 싶었는데 휴대폰만 들면 차렷을 한다. 그것도 나중에 보면 웃길 것 같다.',
      '잠깐도 서 있지를 않아서 다 이렇게 나왔다. {짝}한테 보여 줬더니 이게 제일 우리 애 같다고 한다.',
    ],
    summer5: [
      '중2가 웃는 사진은 올해 이게 처음이다. {아이}은/는 어디 올리지만 않으면 괜찮다고 했다.',
      '{아이}이/가 사진을 넘겨 보더니 하나만 남기고 지우라고 했다. 알았다고 하고 세 장 다 앨범에 꽂았다.',
      '{아이}은/는 휴대폰만 들면 얼굴부터 돌린다. 잘 나온 건 없는데 중2 여름이 딱 이랬다.',
    ],
    grad: [
      '{아이}이/가 사진을 보더니 교복 입은 건 이게 제일 낫다고 했다. 집에 오자마자 뽑아서 냉장고에 붙였다.',
      '{아이}은/는 졸업식 내내 이 얼굴이었다. 친구들 앞이라 웃기가 쑥스러웠다고 한다.',
      '3년 만의 졸업식인데 사진은 이렇게 나왔다. {아이}이/가 그래도 냉장고에는 하나 붙이자고 했다.',
    ],
  }
  const hard = [
    '오늘 딱 한 번 웃었는데 그때 눌렀다. 요즘 통 못 보던 얼굴이라 집에 와서도 몇 번을 다시 봤다.',
    '{아이}은/는 끝날 때까지 이 얼굴이었다. 그래도 무대에 안 올라가겠다는 말은 안 했다.',
    '제대로 나온 게 없다. {아이}이/가 지우라고 하길래 지우는 척하고 남겨 뒀다.',
  ]
  const alone = {
    summer3: '잠깐도 서 있지를 않아서 다 이렇게 나왔다. 할머니한테 보내 드렸더니 이게 제일 {아이} 같다고 하신다.',
  }
  const rung = (kind) => [2, 2, 1, 0, 0][kinds[kind].tier]
  function afterLine(s, id, kind) {
    const key = dayKey(s, id),
      n = rung(kind)
    if (id === 'stage' && hardDay(s)) return tell(s, hard[n])
    return tell(s, (n === 2 && on(s, 'separate') && alone[key]) || (after[key] || after.stage2)[n])
  }
  // 잘 나오면 아이와 가까워지고, 다 망하면 같이 웃는다.
  const gains = (s, kind) => (kind === 'star' ? '신뢰+3 스트레스-2' : kind === 'smile' ? '신뢰+2 스트레스-1' : kind === 'calm' ? '신뢰+1' : hardDay(s) ? '신뢰+1' : on(s, 'separate') ? '스트레스-2' : '부부+1 스트레스-2')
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
      text = afterLine(s, id, kind),
      rec = { id, turn: s.turn, place, title, shots, best, text }
    ;(s.snaps ||= []).push(rec)
    if (id === 'summer') took(s)
    // 그날 앨범에 이미 꽂힌 사진이 있으면 내가 찍은 것으로 바꾼다.
    for (const list of [s.album, s.log]) {
      const row = list.findLast((r) => r.turn === s.turn && (r.title === title || r.title === '여름방학: ' + title))
      if (row) Object.assign(row, { place, shot: shots[best] })
    }
    return { rec, best, kind, text, moved: applyEffects(s, gains(s, kind)) }
  }
  // 화면 없이 지나가는 집의 사진. 체력이 좋은 부모가 조금 더 잘 찍는다.
  function autoShots(s, id) {
    const bag = 'smile smile star calm calm shut blur out block wow pout yawn phone'.split(' ')
    // 그 종류로 찍혔을 때의 모습. 숫자의 뜻은 snaps.js 에 적혀 있다.
    const key = dayKey(s, id),
      casual = /^(stage2|summer)/.test(key),
      calm = { m: casual ? 'home' : 'kids' },
      smile = { m: key === 'summer5' ? 'home' : 'cheer' }
    const looks = {
      star: key === 'summer5' ? { m: 'home', p: 'v' } : key === 'grad' ? { m: 'cheer', p: 'flowerUp' } : { m: 'b5', y: 0.26 },
      smile,
      calm,
      shut: { ...calm, e: 1 },
      blur: { ...smile, u: 0.6 },
      out: { ...calm, x: -0.44, f: 1 },
      block: { ...calm, h: [0.04, year(s) % 3] },
      wow: { m: 'startled' },
      pout: { m: casual ? 'sulky' : 'cross' },
      yawn: { m: 'sleepy' },
      phone: { m: casual ? 'giggle' : 'phone' },
    }
    return [0, 1, 2].map((i) => {
      const n = roll(s, `snap/auto/${id}/${i}`) * bag.length - (s.체력 > 60 ? 1 : 0)
      const k = casual || bag[Math.max(0, Math.floor(n))] !== 'yawn' ? bag[Math.max(0, Math.floor(n))] : 'pout'
      return { k, x: 0, y: 0, ...(key === 'grad' && { p: 'flower' }), ...looks[k] }
    })
  }

  // 여름 사진은 다녀온 그곳에서 찍는다. 번호는 calendar.js 의 vacationTypes 와 같다.
  const summerPlace = (s) => ({ 1: 'gym', 4: s.area === 6 ? 'regions:9' : 'regions:8' })[s.holiday.kind] || vacationTypes[s.holiday.kind].place
  // 졸업식 사진은 그날 앨범에 끼우고 그해 냉장고 사진으로도 쓴다.
  function gradRow(s, r) {
    Object.assign(note(s, '중학교 졸업식', r.text, 'gate', true), { who: 'child', face: 'cheer', shot: r.rec.shots[r.best] })
  }
  const pinGrad = (s, rec, i) => pin(s, { turn: rec.turn, title: rec.shots[i].name, body: rec.text, place: 'gate', who: 'child', face: 'home', shot: rec.shots[i] })
  // 화면을 안 여는 집의 사진 찍는 날. 무대는 playStage 를 부른 다음에 부른다.
  function autoDay(s, id) {
    if (id === 'stage') {
      const day = stageOn(s) && stageDayOf(s)
      return day ? keep(s, { id, place: day.place, title: tell(s, day.name), shots: autoShots(s, id) }) : null
    }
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
  // 가방은 가로 다섯 칸, 세로 네 칸. 물건마다 [가로, 세로]가 다르다. must 는 꼭 챙길 것, kid 는 아이가 넣고 싶어 하는 것,
  // ban 은 시험장에 못 가져가는 것이다. say 는 넣을 때 하는 말, yes 와 no 는 넣었을 때와 뺐을 때 벌어진 일이다.
  const WIDE = 5,
    TALL = 4
  const bags = {
    camp: {
      place: 'tripBus',
      tag: '수련회 전날 밤',
      title: '내일부터 2박 3일, 가방 싸기',
      text: '{아이}이/가 내일 아침 여덟 시에 수련회 버스를 탄다. 침대 위에 다 꺼내 놨는데 가방에는 절반밖에 안 들어간다.',
      rule: '물건을 끌어서 가방에 맞춰 넣어요. 노란 별 다섯 가지는 꼭 넣어야 해요.',
      stake: '잘 챙기면 {아이}이/가 덜 지치고, 아이가 좋아하는 것을 넣으면 친구 사이가 좋아져요.',
      go: '가방 열기',
      skip: '{아이}이/가 혼자 싸게 두기',
      close: '지퍼 닫기',
      items: [
        { id: 'wear', name: '여벌 옷', w: 2, h: 2, must: 1, say: '“티셔츠 세 장이면 되지?”', no: '갈아입을 옷이 없어서 첫날 입은 옷을 3일 내내 입었다고 한다.' },
        { id: 'coat', name: '겉옷', w: 2, h: 2, must: 1, say: '“더운데 이걸 왜 가져가?”', no: '밤에 캠프파이어를 하는데 겉옷이 없어서 {친구} 담요에 같이 들어가 있었다고 한다.' },
        { id: 'towel', name: '수건', w: 2, h: 1, must: 1, say: '“수건은 숙소에 있는 거 아니야?”', no: '숙소에 수건이 없어서 티셔츠로 머리를 말렸다고 한다.' },
        { id: 'wash', name: '세면도구', w: 1, h: 2, must: 1, say: '“치약은 {친구} 거 쓰면 되는데.”', no: '칫솔이 없어서 {친구} 치약을 손가락에 짜서 이를 닦았다고 한다.' },
        { id: 'pill', name: '멀미약', w: 1, h: 1, must: 1, say: '“버스 타기 전에 먹으면 되지?”', no: '버스에서 멀미가 나서 맨 앞 선생님 옆자리로 옮겨 앉았다고 한다.' },
        { id: 'umbrella', name: '우산', w: 1, h: 3, say: '“비 안 온다던데.”', rain: ['둘째 날 비가 왔는데 우산이 있어서 {친구}이랑/랑 같이 쓰고 다녔다고 한다.', '둘째 날 비가 쏟아졌는데 우산이 없어서 모자만 쓰고 뛰었다고 한다.'], yes: '비는 한 방울도 안 왔다. 우산은 묶인 그대로 돌아왔다.' },
        { id: 'snack', name: '과자', w: 2, h: 1, kid: 1, say: '“이건 꼭 가져가야 돼.”', yes: '밤에 과자를 뜯었더니 옆방 애들까지 열 명이 몰려왔다고 한다.', no: '과자가 없어서 {친구} 것을 얻어먹었다고 한다. 다음에는 꼭 넣어 달란다.' },
        { id: 'game', name: '보드게임', w: 2, h: 2, kid: 1, say: '“이거 있으면 애들이 다 우리 방으로 와.”', yes: '보드게임을 꺼냈더니 말도 안 해 본 애들까지 와서 같이 했다고 한다.', no: '밤에 할 게 없어서 다 같이 천장만 보고 누워 있었다고 한다.' },
        { id: 'torch', name: '손전등', w: 1, h: 1, kid: 1, say: '“담력 훈련 한대. 이거 있어야 돼.”', yes: '담력 훈련 때 손전등이 있어서 {아이}이/가 맨 앞에 섰다고 한다.', no: '담력 훈련 때 앞이 안 보여서 {친구} 옷을 붙잡고 따라갔다고 한다.' },
        { id: 'doll', name: '작은 인형', w: 1, h: 1, kid: 1, say: '“…그거 넣어 줘. 애들한테는 말하지 말고.”', yes: '인형은 베개 밑에 숨겨 놓고 잤는데 아무한테도 안 들켰다고 한다.', no: '인형이 없어서 첫날은 잠이 잘 안 왔다고 나한테만 말했다.' },
        { id: 'shoes', name: '슬리퍼', w: 2, h: 1, say: '“방에서만 신을 거야.”', yes: '슬리퍼를 가져온 애가 셋뿐이라 화장실 갈 때마다 빌려줬다고 한다.' },
        { id: 'book', name: '문제집', w: 1, h: 2, say: '“수련회에 문제집을 왜 가져가?”', yes: '문제집은 한 장도 안 펴고 그대로 돌아왔다. 무겁기만 했다고 한다.' },
      ],
    },
    exam: {
      place: 'roomDay',
      tag: '수능 전날 밤',
      title: '내일 시험장에 가져갈 가방',
      text: '{아이}이/가 싸 놓은 가방이 너무 무거워서 열어 봤다. 문제집이 반이고 시험장에 못 가져가는 것도 셋이나 들어 있다.',
      rule: '빨간 가위표는 끌어서 꺼내고, 노란 별 네 가지를 빈자리에 맞춰 넣어요.',
      stake: '잘 챙기면 {아이}이/가 덜 긴장하고 시험에 더 집중해요. 잘못 챙겨도 시험은 볼 수 있어요.',
      go: '가방 다시 싸기',
      skip: '{아이}이/가 싼 대로 두기',
      close: '지퍼 닫기',
      start: { workbook: 0, workbook2: 2, phone: 4, watch0: 9, ear: 14, note: 10 },
      items: [
        { id: 'ticket', name: '수험표', w: 1, h: 1, must: 1, say: '“아까 책상에 뒀는데 여기 있었네.”', no: '수험표를 두고 가서 시험장 본부에서 다시 받았다고 한다. 들어가기도 전에 땀을 흘렸단다.' },
        { id: 'idcard', name: '신분증', w: 1, h: 1, must: 1, say: '“학생증 말고 이거 가져가면 되지?”', no: '신분증이 없어서 본부에 가서 확인을 받고 들어갔다고 한다.' },
        { id: 'lunch', name: '도시락통', w: 2, h: 2, must: 1, say: '“이거 넣을 자리는 있어야지. 내일 밥 담아 줘.”', no: '도시락이 가방에 안 들어가서 손에 따로 들고 갔다고 한다.' },
        { id: 'watch', name: '바늘 시계', w: 1, h: 1, must: 1, say: '“교실에 시계가 없대. 이건 가져가도 된대.”', no: '교실에 시계가 없어서 시간이 얼마나 남았는지 몰라 불안했다고 한다.' },
        { id: 'coat', name: '겉옷', w: 2, h: 2, say: '“더우면 벗고 추우면 입을게.”', yes: '히터 때문에 더웠다가 추웠다가 했는데 겉옷이 있어서 괜찮았다고 한다.' },
        { id: 'seat', name: '방석', w: 2, h: 1, say: '“이거 독서실에서 쓰던 거야.”', yes: '의자가 딱딱했는데 방석이 있어서 살았다고 한다.' },
        { id: 'choco', name: '초콜릿', w: 1, h: 1, say: '“하나만 까 놓으면 안 돼? 소리 나잖아.”', yes: '영어 듣기 전에 초콜릿을 하나 먹었더니 정신이 들었다고 한다.' },
        { id: 'tissue', name: '휴지', w: 1, h: 1, say: '“콧물 나면 큰일이니까.”', yes: '옆자리 애가 코를 훌쩍거려서 휴지를 나눠 줬다고 한다.' },
        { id: 'note', name: '오답 노트', w: 1, h: 2, say: '“쉬는 시간에 이것만 볼 거야.”', yes: '쉬는 시간에 오답 노트를 봤는데 거기 있던 게 진짜 나왔다고 한다.' },
        { id: 'workbook', name: '수학 책', w: 2, h: 2, say: '“어차피 못 볼 건 아는데 없으면 불안해.”', yes: '문제집은 꺼내 보지도 못했다. 어깨만 아팠다고 한다.' },
        { id: 'workbook2', name: '국어 책', w: 2, h: 2, say: '“한 권만 빼면 안 돼?”', yes: '문제집은 꺼내 보지도 못했다. 어깨만 아팠다고 한다.' },
        { id: 'phone', name: '휴대폰', w: 1, h: 1, ban: 1, say: '“끄고 넣어 두면 되는 거 아니야?”', yes: '가방에 휴대폰이 있어서 1교시 전에 감독 선생님한테 냈다고 한다.' },
        { id: 'watch0', name: '전자시계', w: 1, h: 1, ban: 1, say: '“숫자 나오는 건 안 된대.”', yes: '전자시계를 차고 있다가 안 된다고 해서 시험 전에 냈다고 한다.' },
        { id: 'ear', name: '이어폰', w: 1, h: 1, ban: 1, say: '“아침에 노래 들으면서 가려고 했는데.”', yes: '이어폰도 못 가져간다고 해서 시험 전에 감독 선생님한테 냈다고 한다.' },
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
  // 다 싸고 나면 벌어지는 일. 잘못 싼 것부터 세 줄까지 말한다.
  function settleBag(s, kind, packed) {
    const { items } = bags[kind],
      inside = (v) => packed[v.id] != null,
      rains = roll(s, 'camp/rain') < 0.5,
      lines = [],
      say = (text, good) => text && lines.length < 3 && !lines.some((l) => l.text === tell(s, text)) && lines.push({ text: tell(s, text), good })
    const must = items.filter((v) => v.must),
      missed = must.filter((v) => !inside(v)),
      banned = items.filter((v) => v.ban && inside(v)),
      liked = items.filter((v) => v.kid && inside(v))
    missed.slice(0, 2).forEach((v) => say(v.no, false))
    banned.slice(0, 1).forEach((v) => say(v.yes, false))
    const umbrella = items.find((v) => v.rain)
    if (umbrella && rains) say(umbrella.rain[inside(umbrella) ? 0 : 1], inside(umbrella))
    // 넣은 것과 뺀 것이 하나씩은 꼭 나온다. 같은 물건을 싸도 집마다 다른 얘기가 나온다.
    const rest = items.filter((v) => !v.must && !v.ban && !(v.rain && rains)),
      by = (v) => roll(s, 'bag/' + v.id)
    const good = rest.filter((v) => inside(v) && v.yes).sort((a, b) => by(a) - by(b)),
      sorry = rest.filter((v) => !inside(v) && v.no).sort((a, b) => by(a) - by(b))
    const mix = [good[0], sorry[0], ...good.slice(1), ...sorry.slice(1)].filter(Boolean)
    for (const v of mix) say(inside(v) ? v.yes : v.no, inside(v))
    const ready = must.length - missed.length,
      fx =
        kind === 'camp'
          ? [!missed.length ? '신뢰+2 피로-3' : missed.length < 3 ? '신뢰+1' : '', liked.length ? '친구+' + Math.min(4, liked.length + (packed.game != null ? 1 : 0)) : '', !missed.length ? '스스로+1' : '']
          : [!missed.length && !banned.length ? '스트레스-6 집중+3 신뢰+2' : missed.length + banned.length < 3 ? '스트레스-3 신뢰+1' : '신뢰+1']
    return { lines, ready, need: must.length, missed: missed.map((v) => v.id), banned: banned.map((v) => v.id), rains, wet: !!umbrella && rains && !inside(umbrella), fx: fx.filter(Boolean).join(' ') }
  }
  const campOn = (turn, s) => turn === 50 && (turn !== s.turn || calmHome(s))
  function keepBag(s, kind, packed) {
    const r = settleBag(s, kind, packed)
    r.moved = r.fx ? applyEffects(s, r.fx) : []
    s.flags[kind === 'camp' ? 'campBag' : 'examBag'] = { turn: s.turn, missed: r.missed, banned: r.banned, lines: r.lines.map((l) => l.text) }
    if (kind === 'camp') took(s)
    if (kind === 'camp') Object.assign(note(s, '수련회에 다녀온 날', r.lines.slice(0, 2).map((l) => l.text).join(' '), 'tripBus', true), { who: 'child', face: r.missed.length > 1 || r.wet ? 'sleepy' : 'cheer' })
    return r
  }
  // 화면 없이 지나가는 집은 꼭 필요한 것부터 넣고 남는 자리에 이것저것 넣는다.
  function autoBag(s, kind) {
    const packed = {}
    for (const v of bags[kind].items.toSorted((a, b) => (b.must || 0) - (a.must || 0) || roll(s, 'bag/auto/' + a.id) - roll(s, 'bag/auto/' + b.id))) {
      if (v.ban || /^(work)?book/.test(v.id)) continue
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
  // 던진 세기(0~1)에 따라 나오는 것. 세게 던질수록 윷과 모가 잘 나오지만 노란 칸을 넘기면 멍석 밖으로 나간다.
  const YUT_SWEET = [0.68, 0.88]
  const oddsOf = (power) => {
    if (power > YUT_SWEET[1]) return [0.7, 0.1, 0.1, 0.1, 0, 0]
    if (power >= YUT_SWEET[0]) return [0, 0.08, 0.24, 0.3, 0.24, 0.14]
    if (power > 0.35) return [0, 0.22, 0.38, 0.28, 0.08, 0.04]
    return [0, 0.5, 0.38, 0.12, 0, 0]
  }
  function castYut(power, luck) {
    let n = luck
    return throws[Math.max(0, oddsOf(power).findIndex((p) => (n -= p) < 0))] || throws[1]
  }
  // 판을 새로 놓는다. 어느 쪽이 유리하지 않게 남은 칸 수를 맞춘다.
  const yutStart = (s) => pickOne(s, 'yut/start', [
    { us: [17, 11], them: [15, 13] },
    { us: [16, 12], them: [18, 11] },
    { us: [14, 13], them: [17, 11] },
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
  const aheadYut = (board) => {
    const left = (side) => board[side].reduce((n, p) => n + (p === 99 ? 0 : leftTo(p)), 0)
    return left('us') <= left('them') ? 'us' : 'them'
  }
  const yutSays = {
    intro: [
      '떡국을 먹고 할머니가 윷을 꺼내셨다. 할머니와 내가 한편, {짝}과/와 {아이}이/가 한편이다. 지는 편이 설거지를 한다.',
      '설거지가 산더미다. 할머니가 지는 편이 다 하자면서 윷을 꺼내셨다. 나는 할머니 편이고 {짝}과/와 {아이}이/가 한편이다.',
    ],
    alone: '떡국을 먹고 할머니가 윷을 꺼내셨다. 할머니와 내가 한편, {아이}과/와 사촌이 한편이다. 지는 편이 설거지를 한다.',
    more: ['할머니: “옳지! 한 번 더!”', '할머니: “윷이야! 봤지?”', '할머니: “손목이 살아 있네. 또 던져라.”'],
    ok: ['할머니: “그만하면 됐다.”', '할머니: “천천히 가자. 급할 거 없다.”', '할머니: “잘했다. 이제 쟤들 차례다.”'],
    low: ['할머니: “그렇게 살살 던지면 도밖에 안 나온다.”', '할머니: “팔이 아프니?”'],
    out: ['{아이}: “낙이다! 멍석 밖으로 나갔어!”', '윷가락 하나가 소파 밑으로 들어갔다. 낙이라서 한 번 쉰다.'],
    catch: ['할머니: “잡았다! 한 번 더 던져!”', '{아이}: “아, 거의 다 왔는데!”', '할머니: “그러게 왜 거기 서 있니?”'],
    caught: ['{아이}: “잡았다! {나}, 처음부터 다시 가!”', '{아이}이/가 우리 말을 집어서 할머니 앞에 내려놨다.', '할머니: “괜찮다. 또 가면 되지.”'],
    join: ['할머니: “업었다. 이제 둘이 같이 간다.”'],
    home: ['할머니: “하나는 벌써 나갔다! 이제 하나만 더 나가면 돼.”'],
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
    seats, summerOn, stageOn, gradOn, hardDay, kinds, nameShot, bestOf, keep, autoShots, autoDay, summerPlace, gradRow, pinGrad, afterLine, pin, pageOf, pagesOf,
    bags, WIDE, TALL, cellsOf, roomFor, firstRoom, settleBag, keepBag, autoBag, campOn,
    yutOn, hides, walk, leftTo, throws, YUT_SWEET, castYut, oddsOf, yutStart, moveYut, wonYut, spots, bestYut, aheadYut, yutSays, settleYut, autoYut,
  }
})()
