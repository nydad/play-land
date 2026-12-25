'use strict'
// 2월마다 그해에 있었던 일 하나를 골라 냉장고에 붙이고, 3월마다 문틀에 키를 잰다.
// 고른 사진과 그때 아이가 한 말은 졸업한 뒤 편지에서 다시 나온다.
const {
  photoRecord,
  photoTitle,
  photoWithUs,
  photoChoices,
  keepPhoto,
  photoView,
  fridgeStrip,
  keepsakesPanel,
  heightMark,
  heightNow,
  doorFrame,
  passedLines,
  promiseLine,
} = (() => {
  const stageOf = (grade) => (grade < 4 ? 0 : grade < 7 ? 1 : 2)
  const spread = (s) => (s.신뢰 >= 64 ? 'warm' : s.신뢰 >= 42 ? 'plain' : 'cold')

  // 냉장고에 붙이며 아이가 하는 한마디. 학년과 사이에 따라 고르고, 한 번 한 말은 다시 하지 않는다.
  const says = [
    {
      warm: [
        '“이거 나 얼굴에 밥풀 붙었는데. {나} 웃는 게 더 웃기니까 봐줄게.”',
        '“딸기 자석이랑 바나나 자석은 내 거야. 그걸로 붙여 줘.”',
        '“여기 붙이면 물 마실 때마다 보이잖아. 나 물 많이 마셔야겠다.”',
        '“내 키에 맞춰 붙여야지. 거기면 {나} 혼자만 보잖아.”',
        '“{친구} 오면 이거부터 보여 줘야지. 걔는 우리 집 오면 냉장고부터 열거든.”',
      ],
      plain: [
        '“똑바로 붙인 거 맞아? 왼쪽이 좀 내려갔는데.”',
        '“이날 나 양말 짝짝이였어. 아무도 몰랐지?”',
        '“좀 크게 뽑지. 할머니 눈 안 좋으시잖아.”',
        '“이거 말고 갈비 먹은 날은 없어? 그날 재밌었는데.”',
      ],
      cold: [
        '“마음대로 해. 어차피 {나} 냉장고잖아.”',
        '“이날 {나} 화났었잖아. 사진 찍을 때만 웃은 거야.”',
        '“붙이는 건 괜찮은데 내 얼굴은 자석으로 가려 줘.”',
        '“나 안 나온 사진은 없어? 그거 붙이면 되잖아.”',
      ],
      wish: [
        '“역시 {나}은/는 보는 눈이 있어. 내가 계속 쳐다본 거 알았지?”',
        '“나랑 똑같은 거 골랐다! 이건 내가 붙일래. 까치발 들면 돼.”',
        '“앗싸. 나도 이거 하고 싶었는데.”',
      ],
    },
    {
      warm: [
        '“친구 오면 떼도 되지? …아니다, 그냥 놔둬.”',
        '“앞머리 봐. 저때 왜 아무도 안 말렸어?”',
        '“{나} 이거 프로필 사진으로 쓰지 마. 저번에 쓴 거 애들이 다 봤어.”',
        '“인정. 올해는 이거지.”',
        '“뭐 이런 걸 붙여. 근데 잘 나왔네.”',
      ],
      plain: [
        '“어, 괜찮네. 나 이제 들어가도 돼?”',
        '“거기는 문 열 때 떨어지니까 더 위에 붙여.”',
        '“왜 하필 이거야. 딴것도 많은데.”',
        '“찍는 줄 알았으면 좀 웃었지.”',
      ],
      cold: [
        '“…붙이든가.”',
        '“이날 얘기는 안 하기로 했잖아.”',
        '“내 사진은 그만 붙이면 안 돼?”',
        '“응.” 하고 방으로 들어갔다.',
      ],
      wish: [
        '“어떻게 알았어? 나 아무 말도 안 했는데.”',
        '“오. {나} 좀 하네.”',
        '“이거 붙일 줄 알았어. 나도 이날 좋았거든.”',
      ],
    },
    {
      warm: [
        '“나 대학 가도 이거 떼지 마. 검사하러 올 거야.”',
        '“{친구}한테도 보내 줘야지. 이날 걔도 있었으면 좋았는데.”',
        '“이게 올해였어? 한 3년은 된 것 같은데.”',
        '“올해는 붙일 게 없을 줄 알았는데 있긴 있네.”',
        '“나중에 독립할 때 이거 내가 가져가도 돼?”',
      ],
      plain: [
        '“잘 붙였네. 근데 나 배고파. 뭐 있어?”',
        '“나중에 이삿짐 쌀 때 이거 누가 챙겨?”',
        '“냉장고에 자리 얼마 안 남았네.”',
        '“나 이날 세 시간 자고 간 거라 엄청 피곤했어.”',
      ],
      cold: [
        '“이제 이런 거 안 해도 되지 않아?”',
        '“{나}은/는 이런 거 진짜 좋아하네.”',
        '“사진은 잘 나왔네.”',
        '“그냥 {나}이/가 알아서 붙여. 나 들어간다.”',
      ],
      wish: [
        '“나도 이거 생각했는데. 말하기 좀 그래서 보고만 있었어.”',
        '“이날은 나도 안 잊어버리고 싶더라.”',
        '“이건 인정. 한 장 더 뽑아서 나 줘.”',
      ],
    },
  ]
  // 성격이 보이는 말. 가끔 끼어든다.
  const habits = [
    [(t) => t.detail, '“여기 구석에 {다른부모} 손가락 나왔다. 맨날 나오네.”'],
    [(t) => t.order, '“줄 맞춰서 붙이자. 삐뚤면 볼 때마다 신경 쓰여.”'],
    [(t) => t.competitive, '“내년에는 상 받은 사진으로 붙인다. 두고 봐.”'],
    [(t) => t.social, '“이거 단톡방에 올려도 돼? 애들도 보여 줘야지.”'],
    [(t) => !t.social, '“그냥 좋네.”'],
    [(t) => t.sensitive, '“이거 보니까 그날 생각난다. 또 가고 싶다.”'],
  ]
  // 아이 얼굴이 없을 만한 자리에서는 사진 속 모습을 두고 하는 말을 쓰지 않는다.
  const grownPlaces = new Set(
    'kitchenNight office bank paper academyDesk moms chat screen fridge 30 33'.split(' '),
  )
  const aboutFace = /눈 감았|앞머리|양말|얼굴|웃었지|나 안 나온|세 시간 자고|프로필/
  // 앓거나 다툰 자리는 냉장고에 붙일 사진이 아니다.
  const sorePlaces = new Set([
    ...['er', 'hospital', 'clinic', 'ward', 'nurse', 'pharmacy', 'counsel', 'shutDoor', 'examRoom'],
    ...['interviewRoom', 'office', 'bank', 'paper', 'academyDesk', 'chat', 'screen'],
  ])

  // 학원 등록이나 학교 배정처럼 앨범에는 남아도 두고두고 꺼내 볼 날은 아닌 것. 다른 사진이 없을 때만 내놓는다.
  const paperwork = /특강|배정$|원서|모의고사|수행평가|등록|사진이 없|^내년에 들을/
  // 짝에게 맡긴 일에는 예전에 ‘남편이 골랐다: ’가 앞에 붙었다. 내가 한 말이 아니니 내 말로 꺼내지 않는다.
  const theirs = /^\S+ 골랐다: /
  // 일지에는 '고른 말 → 벌어진 일'로 적힌다. 사진 밑에는 벌어진 일만 쓰고, 내가 한 말은 편지와 자막에서 다시 꺼낸다.
  function photoRecord(r) {
    const text = String(r.body || ''),
      at = text.indexOf(' → '),
      dull = paperwork.test(r.title) ? { dull: true } : {}
    // 고쳐지기 전에 냉장고에 붙은 사진에는 짝의 말이 내 말로 적혀 있다.
    if (theirs.test(r.said || r.did || '')) {
      const { said, did, ...rest } = r
      return photoRecord(rest)
    }
    if (at < 0) return { ...r, ...dull, body: text.replace(theirs, '') }
    const chosen = text.slice(0, at)
    if (theirs.test(chosen)) return { ...r, ...dull, body: text.slice(at + 3) }
    return { ...r, ...dull, body: text.slice(at + 3), [/다$/.test(chosen) ? 'did' : 'said']: chosen }
  }

  // 그해 일이 셋도 안 되면 채워 넣는 평범한 날들. 아무 일 없는 해에도 냉장고는 비지 않는다.
  const plainDays = [
    [
      0,
      '새 반 첫날',
      '{아이}은/는 새 반에 아는 애가 없을까 봐 아침 내내 걱정했다. 저녁에 물어보니 벌써 짝이랑 친해졌다고 했다. 나도 하루 종일 걱정했는데 잘됐다.',
      'classroom',
      'child',
      'shy',
    ],
    [
      4,
      '여름 저녁 산책',
      '저녁 먹고 {아이}이랑/랑 아이스크림을 하나씩 들고 걸었다. 날이 더워서 금방 녹았다. 별일 없는 저녁이었는데 그냥 좋았다.',
      'river',
      'me',
      'cheer',
    ],
    // 십이월 거실 그림에는 눈이 오고 귤이 놓여 있다.
    [
      9,
      '첫눈 오던 날',
      '{아이}이/가 눈을 맞고 놀다가 장갑 한 짝을 잃어버리고 들어왔다. 손이 꽁꽁 얼어서 귤부터 까 줬다.',
      'living',
      'child',
      'giggle',
    ],
  ]
  // 사진에 아이가 같이 있던 날만 '내가 한 말'을 남긴다. 다른 어른에게 한 말을 아이가 기억할 수는 없다.
  const withChild = new Set([
    'me',
    'child',
    'family',
    'friend',
    'classmates',
    'partner',
    'teacherMe',
    'grandmaMe',
    'grandpaMe',
    'crush',
  ])
  function slim(r) {
    const { turn, title, body, place, tag, said, who, face, shot } = photoRecord(r)
    return { turn, title, body, place, ...(tag && { tag }), who, face, ...(shot && { shot }), ...(said && withChild.has(who) ? { said } : {}) }
  }

  // 그 계절에만 있던 카드를 그냥 보낸 일. 한 줄은 카드를 만든 once.js 에 적혀 있다.
  function passedLines(s) {
    if (typeof onceDirs === 'undefined') return []
    // 한 학년에 두 줄까지만 적는다. 한 계절에 카드가 두 장씩 나와서 다 적으면 안 한 일만 스무 줄이 넘는다.
    const shown = (s.passedBy || []).filter((r, i, all) => all.slice(0, i).filter((x) => Math.floor(x.turn / 12) === Math.floor(r.turn / 12)).length < 2)
    return shown.flatMap(({ key, turn }) => {
      const missed = onceDirs.find((d) => d.key === key)?.missed,
        text = typeof missed === 'function' ? missed({ ...s, turn }) : missed
      return text
        ? [
            {
              grade: Math.floor(turn / 12),
              when: `${grades[Math.floor(turn / 12)]} ${seasons[seasonOf({ turn })]}`,
              text: tell(s, text),
            },
          ]
        : []
    })
  }
  // 점수를 걸고 아이와 한 약속. 몇 번 지켰고, 못 지킨 날 내가 몇 번 봐줬나.
  const times = (n) => (['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][n] || n) + ' 번'
  function promiseLine(s) {
    const all = (s.betLog || []).filter((r) => !r.deed),
      won = all.filter((r) => r.won).length,
      lost = all.length - won,
      eased = all.filter((r) => !r.won && r.forgave).length
    if (!all.length) return ''
    const kept = !won ? '한 번도 못 지켰다' : !lost ? '다 지켰다' : `${times(won)} 지켰다`
    const mine = !lost
      ? ''
      : !eased
        ? ' 못 지킨 날에 봐준 적은 없다.'
        : eased === lost
          ? ' 못 지킨 날은 내가 다 봐줬다.'
          : ` 못 지킨 날 가운데 ${times(eased)}은 내가 봐줬다.`
    return tell(s, `시험 점수를 걸고 약속을 ${times(all.length)} 했다. {아이}이/가 ${kept}.${mine}`)
  }

  // 한 해를 봄, 여름, 겨울로 나눠 하나씩 고른다. 앨범에 남은 일이 먼저고 모자라면 그해 일지에서 채운다.
  function photoChoices(s) {
    const from = year(s) * 12
    const list = [],
      seen = new Set(s.keepsakes.map((r) => r.title))
    const add = (r) => {
      if (list.length >= 3 || !r?.title || !r.body || seen.has(r.title)) return
      seen.add(r.title)
      list.push(slim(r))
    }
    const hard = new Set(
      (typeof crises === 'undefined' ? [] : crises).filter((e) => e.level > 1).map((e) => tell(s, e.title)),
    )
    const thisYear = (rows) => rows.filter((r) => r.turn >= from && r.turn <= s.turn)
    const calmDays = thisYear(s.log).filter((r) => !sorePlaces.has(String(r.place)) && !hard.has(r.title))
    const album = thisYear(s.album),
      nice = (r) => !paperwork.test(r.title)
    for (const rows of [album.filter(nice), calmDays.filter(nice), album]) {
      const parts = [0, 1, 2].map((part) =>
        rows.filter((r) => Math.floor((r.turn - from) / 4) === part && !seen.has(r.title)),
      )
      parts.forEach((part, i) => part.length && add(pickOne(s, 'photo/' + list.length + i, part)))
      for (let n = 0; n < rows.length && list.length < 3; n++)
        add(rows[Math.floor(roll(s, 'photo/more' + n) * rows.length)])
      rows.forEach(add)
    }
    for (const [n, title, body, place, who, face] of plainDays)
      add({ turn: from + n, title, body: tell(s, body), place, who, face })
    return list.sort((a, b) => a.turn - b.turn)
  }
  // 셋 가운데 아이가 속으로 고른 사진. 다투거나 풀이 죽은 날을 아이가 붙이자고 하지는 않는다.
  const sour = /sulky|uneasy|quiet/
  function wishOf(s, list) {
    const all = list.map((_, i) => i),
      glad = all.filter((i) => !sour.test(list[i].face || '')),
      // 아이는 자기가 나온 사진을 고른다. 부부 둘이 방문 틈으로 들여다본 날 같은 사진을 들고 오지 않는다.
      mine = glad.filter((i) => inFrame[list[i].who]?.includes('child')),
      from = mine.length ? mine : glad.length ? glad : all
    return from[Math.floor(roll(s, 'photo/wish') * from.length)]
  }

  function lineFor(s, item, wished) {
    const pool = says[stageOf(year(s))]
    const mood = spread(s)
    const shown = inFrame[item.who]?.includes('child') && !grownPlaces.has(String(item.place)),
      fits = (t) => shown || !aboutFace.test(t)
    const fresh = (t) => fits(t) && !s.keepsakes.some((r) => r.line === tell(s, t))
    const habit = habits.filter(([ok]) => ok(s.temper)).map((row) => row[1])
    const base = wished && mood !== 'cold' ? pool.wish : pool[mood]
    const list = roll(s, 'photo/habit') < 0.24 && mood !== 'cold' && !wished ? habit : base
    const usable = [list, base, pool[mood], pool.plain].map((v) => v.filter(fresh)).find((v) => v.length)
    return tell(s, pickOne(s, 'photo/line', usable || pool[mood]))
  }

  // 화면 없이도 쓸 수 있다. 앞 시간을 자동으로 흘려보낼 때와 시험에서 부른다.
  function keepPhoto(s, index = wishOf(s, photoChoices(s))) {
    const grade = year(s)
    if (s.keepsakes.some((r) => r.grade === grade)) return null
    const list = photoChoices(s),
      item = list[index],
      wish = wishOf(s, list)
    if (!item) return null
    const wished = index === wish
    const kept = { grade, ...item, line: lineFor(s, item, wished), wished }
    // 아이가 붙이고 싶어 했던 사진은 나중에 편지 봉투에서 나온다.
    if (!wished) kept.left = list[wish]
    s.keepsakes.push(kept)
    return { kept, wished, moved: applyEffects(s, wished ? '신뢰+4 의욕+2' : '신뢰+2 부부+2') }
  }

  // 장식용 자석. 학년마다 하나씩, 9×9 점으로 그린다.
  const tones = {
    k: '#392f4d',
    r: '#e0604f',
    y: '#ffcd64',
    g: '#4fa583',
    w: '#fffbea',
    b: '#5f8fd0',
    n: '#c98a4b',
    p: '#ef8fa6',
  }
  const magnets = [
    '...g.g...|..ggggg..|.krrrrrk.|krryrrrrk|krrrryrrk|krryrrrrk|.krrrryk.|..krrrk..|...kkk...',
    '.......kk|......kyk|.....kyyk|....kyyyk|...kyyyk.|.kkyyyyk.|kyyyyyk..|.kkyykk..|...kk....',
    '.........|..kkkk..k|.knnnnkkn|knknnnnnk|knnnnynnk|knyynnnnk|.knnnnkkn|..kkkk..k|.........',
    '....k....|...kyk...|...kyk...|kkkyyykkk|.kyyyyyk.|..kyyyk..|..kyyyk..|.kyykyyk.|.kkk.kkk.',
    '.........|.kkkkkkk.|kgwwgwwgk|kgwwgwwgk|kgggggggk|kggggggyk|kkkkkkkkk|.kwk.kwk.|..k...k..',
    '..kkkk...|.kwwwwkk.|kwwwwwwwk|kwwyyywwk|kwyyyyywk|kwwyyywwk|.kwwwwwk.|.kkwwwk..|...kkk...',
    '....k....|..kkbkk..|.kbbbbbk.|kbbbbbbbk|kkbkkkbkk|....k....|....k....|..k.k....|...k.....',
    '....k....|..kkbkk..|kkbbbbbkk|.kkbbbkk.|..kbbbk.y|..kbbbk.y|...kkk.yy|.........|.........',
    '.........|.kk...kk.|kppk.kppk|kpppkpppk|kpppppppk|.kpppppk.|..kpppk..|...kpk...|....k....',
  ]
  function magnet(grade) {
    const rows = (magnets[grade - 2] || magnets[8]).split('|')
    const dots = rows
      .flatMap((row, y) =>
        [...row].map((c, x) =>
          tones[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${tones[c]}"/>` : '',
        ),
      )
      .join('')
    const box = 'viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"'
    return `<svg class="fridgePin" ${box}>${dots}</svg>`
  }

  // 1.0 에서 모은 자석은 이름만 남아 있다. 옛 앨범에서도 빈칸으로 보이지 않게 같은 틀에 담는다.
  // 이야기 제목이 ‘… 걱정이다’처럼 한 문장이면 사진 이름으로는 어색하다. 그런 사진은 어디에서 누가 어떤 얼굴이었는지로 부른다.
  const spoken = /(?:[^바수]다|다며|[하보가]자|[하란]래|까|[?!…”]|요)$/,
    spots = { paper: '식탁', chat: '집', screen: '집', shutDoor: '방문 앞', wayHome: '집에 오는 길', 'moments3:5': '교복 가게' },
    looks = { cheer: '신난 ', giggle: '웃음이 터진 ', home: '웃는 ', smile: '웃는 ', proud: '뿌듯해하는 ', shy: '쑥스러워하는 ', sleepy: '졸린 ', sulky: '입이 나온 ', startled: '깜짝 놀란 ', quiet: '말이 없는 ', uneasy: '걱정이 많은 ' },
    pairs = { meOnly: '나 혼자', partnerOnly: '{짝}', couple: '{짝}이랑/랑 나', family: '셋이 같이', friend: '{아이}이랑/랑 {친구}', partner: '{아이}이랑/랑 {짝}', grandma: '{아이}이랑/랑 할머니', grandpa: '{아이}이랑/랑 할아버지', grandmaMe: '할머니랑 나', grandpaMe: '할아버지랑 나', teacherMe: '선생님이랑 나', me: '{아이}이랑/랑 나' }
  function photoTitle(r, z = s) {
    const title = r?.title || r?.thing
    if (!title) return '이름 없는 사진'
    if (!z?.family || r.place == null || !spoken.test(title.trim()) || typeof placeName !== 'function') return title
    const at = (spots[r.place] || placeName(r.place, z)).replace(/^우리 집 /, ''),
      who = r.who || z.album?.find((v) => v.turn === r.turn && v.title === r.title)?.who
    return tell(z, `${at}${at.endsWith('길') ? '에' : '에서'} ${pairs[who] || (who ? (looks[r.face] || '') + '{아이}' : '찍은 사진')}`)
  }
  const oldLine = (r) =>
    r.resolved === 'kept'
      ? '봄에 한 약속을 지킨 날'
      : r.resolved === 'missed'
        ? '봄에 한 약속을 못 지킨 해'
        : '그해 냉장고에 붙어 있던 것'
  // 그날 누가 찍혔나. 이야기에 나온 사람을 [왼쪽, 오른쪽, 가운데] 차례로 세운다. 어른끼리 만난 날은 어른만 나온다.
  const inFrame = {
    child: ['child'],
    meOnly: ['me'],
    partnerOnly: ['partner'],
    couple: ['me', 'partner'],
    family: ['me', 'partner', 'child'],
    me: ['child', 'me'],
    grandmaMe: ['me', 'grandma'],
    grandpaMe: ['me', 'grandpa'],
    teacherMe: ['me', 'teacher'],
  }
  for (const who of 'friend crush rival mate partner grandma grandpa tutor teacher guard'.split(' '))
    inFrame[who] = ['child', who]
  for (const who of 'choi moms boss neighborDad cook'.split(' ')) inFrame[who] = ['me', who]
  const bright = /cheer|giggle|home|proud|shy|smile/
  // z 는 그 사진이 찍힌 집. 앨범에서 다른 집을 펼칠 때만 준다. 아이 방 그림이 딸과 아들이 다르다.
  // 저절로 고른 사진에는 누가 있었는지가 빠져 있어서, 앨범에서 같은 날을 찾아 채운다.
  function picture(r, z = s) {
    // 내가 찍은 사진은 그때 찍힌 그대로 다시 그린다(snaps.js).
    if (r.shot && z && typeof snapDay !== 'undefined') return snapDay.picture(r, z)
    if (r.place == null) return '<span class="photo blank"></span>'
    if (!r.who) {
      const day = z?.album?.find((v) => v.turn === r.turn && v.title === r.title)
      if (day?.who) r = { ...r, who: day.who, face: day.face }
    }
    const then = z && r.turn != null ? { ...z, turn: r.turn } : null,
      seen = photoSpot({ ...r, body: photoRecord(r).body }, then || r.turn),
      frame = albumImage(seen.place, then || r.turn),
      people = (then && !seen.bare && typeof avatar === 'function' && inFrame[r.who]) || []
    // 얼굴만 네모나게 자르면 머리 위와 옆이 칼로 자른 듯 끊긴다. 어깨까지 한 칸을 다 쓴다.
    // 그달의 나이, 그날의 표정으로 사진 아래쪽에 세운다. 달을 모르는 옛 사진에는 자리만 나온다.
    const face = r.face || 'home',
      tone = bright.test(face) ? 'smile' : 'listen',
      faces = people.map((who) => avatar(then, who, who === 'child' ? face : tone, 96, true))
    if (!faces.length) return frame
    return frame.replace(/<\/span>$/, `<span class="us us${faces.length}">${faces.join('')}</span></span>`)
  }

  function fridgeStrip(s) {
    const last = s.turn >= 120 ? 10 : 9
    const cells = []
    for (let grade = 2; grade <= last; grade++) {
      const r = s.keepsakes.find((v) => v.grade === grade)
      cells.push(
        `<span class="fridgeCell${r ? '' : ' empty'}">${r ? magnet(grade) + picture(r) : '<i></i>'}<em>${
          grades[grade]
        }</em></span>`,
      )
    }
    const count = s.keepsakes.length
    return btn(
      `<span class="fridgeRow">${cells.join('')}</span>`,
      () =>
        modal(
          '냉장고에 붙인 사진',
          `<p class="small">해마다 2월에 그해 사진을 한 장 붙여요. 지금까지 ${count}장 모았어요.</p>` +
            keepsakesPanel(s.keepsakes),
        ),
      'fridgeStrip',
      false,
      '냉장고에 붙인 사진 크게 보기',
    )
  }
  function keepsakesPanel(items = [], z) {
    if (!items.length)
      return '<p class="small">아직 붙인 사진이 없어요. 2월이 되면 그해 사진을 한 장 고를 수 있어요.</p>'
    return (
      '<div class="snaps">' +
      items
        .map(
          (r) =>
            `<figure class="snap">${magnet(r.grade)}${picture(r, z)}` +
            `<figcaption><small>${grades[r.grade]}</small><b>${photoTitle(r, z)}</b>` +
            `<span>${r.line || (r.title && r.body ? photoRecord(r).body : oldLine(r))}</span>` +
            '</figcaption></figure>',
        )
        .join('') +
      '</div>'
    )
  }

  const chips = (moved) =>
    typeof chipRow === 'function' && typeof movedChips === 'function'
      ? chipRow(movedChips(s, moved))
      : '<div class="fxRow">' +
        moved
          .map(([k, n]) => {
            const good = badWhenHigh.includes(k) ? n < 0 : n > 0
            return `<span class="${good ? 'up' : 'down'}">${statName(s, k)} ${n > 0 ? '▲' : '▼'}</span>`
          })
          .join('') +
        '</div>'
  // 초5부터 고2까지 해마다 하는 말. 사이가 멀 때는 하는 말도 짧다.
  const askLines = [
    '“올해 사진 하나만 붙이는 거지? 나도 골라도 돼?”',
    '“초등학교 마지막 사진이네. 이건 신중하게 골라야 돼.”',
    '“또 사진 고르는 날이야? 빨리 골라. 나 나가야 돼.”',
    '“내 얼굴 크게 나온 건 빼 줘. 부탁이야.”',
    '“중학교도 끝이네. 냉장고에 자리 모자라지 않아?”',
    '“이거 언제까지 할 거야. …근데 올해는 뭐 있어?”',
    '“내년 2월에는 졸업 사진이겠네. 올해는 뭐 붙여?”',
  ]
  const coldAsk = ['“아무거나 붙여. 나 들어간다.”', '“사진 붙이는 거 아직도 해?”', '“올해는 붙일 거 없지 않아?”']
  // 고른 뒤 창을 닫았다가 다시 열어도 같은 자리에서 이어지도록 item 에 결과를 남긴다.
  function photoView(item = {}) {
    const grade = year(s)
    // 중학교 졸업식에는 직접 찍은 사진이 냉장고로 간다. 안 찍겠다고 한 집만 아래에서 고른다.
    if (typeof snapDay !== 'undefined' && !item.watched && !item.result && (item.shot || playDays.gradOn(s))) return snapDay.grad(item)
    if (!item.result && s.keepsakes.some((r) => r.grade === grade)) return done()
    if (item.result) {
      const { kept, moved, wished } = item.result
      if (innerWidth <= 810) {
        show({ place: 'fridge', who: 'me', face: 'home' }, '', '', '', { view: 'yr-snap' })
        write(
          `<div class="yr-snap yr-kept"><h1>${grades[grade] + particle(grades[grade], '은/는')} 이 한 장</h1>` +
            `<figure class="snap big drop">${magnet(grade)}${picture(kept)}<figcaption><small>${stamp(kept)}</small><b>${photoTitle(kept)}</b><span>${kept.body}</span></figcaption></figure>` +
            `<p class="yr-kidSay"><b>${s.name}</b> <q>${kept.line}</q></p>${chips(moved)}${fridgeStrip(s)}${btn('냉장고 문 닫기', () => done(), 'yr-go')}</div>`,
        )
        return
      }
      show({ place: 'fridge', who: 'me', face: wished ? 'cheer' : 'home' }, s.name, kept.line)
      write(
        header('2월　/　올해의 사진', grades[grade] + particle(grades[grade], '은/는') + ' 이 한 장') +
          `<figure class="snap big drop">${magnet(grade)}${picture(kept)}<figcaption><small>${stamp(
            kept,
          )}</small><b>${photoTitle(kept)}</b><span>${kept.body}</span></figcaption></figure>` +
          chips(moved) +
          fridgeStrip(s) +
          `<div class="finNav snapShut">${btn('냉장고 문 닫기', () => done(), 'gold primary')}</div>`,
      )
      return
    }
    const list = photoChoices(s),
      wish = list[wishOf(s, list)],
      far = spread(s) === 'cold'
    const take = (i) => {
      item.result = keepPhoto(s, i)
      if (typeof sfx === 'function') sfx('stamp')
      save()
      photoView(item)
    }
    // 휴대폰에서는 세 장이 처음부터 다 보이게 놓고, 아이가 보고 있는 사진에 표를 붙인다. 모양은 yearly.css 에 있다.
    if (innerWidth <= 810) {
      show({ place: 'fridge', who: 'me', face: 'home' }, '', '', '', { view: 'yr-snap' })
      write(
        '<div class="yr-snap"><h1>냉장고에 붙일 사진을 골라 주세요</h1><div class="snapPick">' +
          list.map((r, i) => btn(picture(r) + `<span><small>${stamp(r)}</small><b>${photoTitle(r)}</b><em>${r.body}</em></span>${r === wish ? `<i class="yr-wish">${tell(s, '{아이}이/가 보는 사진')}</i>` : ''}`, () => take(i), 'snapCard')).join('') +
          '</div></div>',
      )
      return
    }
    show(
      { place: 'fridge', who: 'me', face: far ? 'quiet' : ['giggle', 'home', 'home'][stageOf(grade)] },
      s.name,
      far ? pickOne(s, 'photo/ask', coldAsk) : askLines[limit(grade - 2, 0, 6)],
    )
    write(
      header('2월　/　올해의 사진', '냉장고에 붙일 한 장') +
        `<p><span class="snapLead">올해 있었던 일 가운데 셋이에요. </span>${tell(
          s,
          `{아이}은/는 아까부터 <b>‘${photoTitle(wish)}’</b> 사진을 보고 있어요.`,
        )}</p>` +
        '<div class="snapPick">' +
        list
          .map((r, i) =>
            btn(
              picture(r) +
                `<span><small>${stamp(r)}</small><b>${photoTitle(r)}</b><em>${r.body}</em></span>`,
              () => take(i),
              'snapCard',
            ),
          )
          .join('') +
        '</div><p class="sub">한 장만 붙일 수 있어요. 졸업할 때까지 냉장고에 남아요.</p>',
    )
  }

  // 2025년 학생 건강검사 평균 근처의 키(cm). 초3부터 재수까지.
  const average = [
    [134, 140, 146.4, 152.6, 161.4, 167.4, 170.9, 172.8, 173.7, 174.1, 174.3],
    [133, 140.2, 147, 152.9, 157.4, 159.8, 160.8, 161.2, 161.4, 161.5, 161.5],
  ]
  // 우리 아이는 평균보다 조금 큰 편이다. 가운데가 +2cm 이고 위아래로 6cm 까지 벌어진다.
  // 어른 키를 먼저 정하고, 빨리 크는 아이와 늦게 크는 아이를 나눈다. 해가 바뀌어도 줄어들지 않는다.
  function heightAt(s, grade) {
    const table = average[s.family.girl ? 1 : 0]
    const spread = 2 + (roll(s, 'height/a', 0) + roll(s, 'height/b', 0) - 1) * 6
    const early = (roll(s, 'height/early', 0) - 0.5) * (s.family.girl ? 0.8 : 1.1)
    const at = limit(grade + early, 0, table.length - 1),
      low = Math.floor(at)
    const base = table[low] + (table[Math.min(low + 1, table.length - 1)] - table[low]) * (at - low)
    return base + spread + (roll(s, 'height/' + grade, 0) - 0.5) * 0.5
  }
  // 푹 자고 덜 지친 해에는 더 크고, 지쳐 지낸 해에는 덜 큰다. 초5부터 고3까지 다 합쳐 많아야 3cm 이고, 크는 나이일수록 크게 친다.
  const sleepGain = [0.6, 0.6, 0.6, 0.5, 0.3, 0.2, 0.1, 0.1]
  // 그 학년에 오르기 전 한 해의 피곤함으로 셈한다. 2월은 뺀다. 2월에 미리 재는 키(yearDays.yearEnd)와 3월에 적는 키가 같아야 한다.
  function sleptWell(s, grade) {
    const from = (grade - 1) * 12,
      months = (s.record || []).filter((r) => r.turn >= from && r.turn < from + 11 && r.tired != null)
    if (months.length < 6) return 0
    const tired = months.reduce((sum, r) => sum + r.tired, 0) / months.length
    // 피곤함이 평균 RESTED 아래면 온전히 잘 잔 해, WORN 위면 내내 지친 해다.
    const rest = limit((RESTED + WORN - 2 * tired) / (WORN - RESTED), -1, 1),
      most = sleepGain[limit(grade - 3, 0, 7)]
    return Math.round(rest * (rest > 0 ? most : most * 0.6) * 10) / 10
  }
  const RESTED = 30,
    WORN = 60
  const momTall = (s) => 158.5 + roll(s, 'height/me', 0) * 6,
    dadTall = (s) => 170 + roll(s, 'height/me', 0) * 7
  const tenth = (cm) => Math.round(cm * 10) / 10
  const myHeight = (s) => tenth(s.family.mom ? momTall(s) : dadTall(s))
  // 그림이 쓰는 키 셋: 아이, 엄마, 아빠. 아이는 그 학년에 잰 키가 있으면 그 키, 없으면 나이에 맞는 키다.
  function heightNow(s, grade = year(s)) {
    const mark = (s.heights || []).findLast((r) => r.grade <= grade),
      grew = mark && mark.grade < grade ? heightAt(s, grade) - heightAt(s, mark.grade) : 0
    return [tenth(mark ? mark.cm + Math.max(0, grew) : heightAt(s, grade)), tenth(momTall(s)), tenth(dadTall(s))]
  }
  // [조건, 말]. 위에서부터 맞는 것 가운데 아직 안 쓴 말을 고른다.
  const measured = [
    [
      (r) => r.over,
      [
        '“어? {나}, 이리 와 봐. 등 대 봐. …나 {나}보다 커.”',
        '“이제 {나}이/가 나 올려다봐야 돼. 앞으로 말조심해.”',
      ],
    ],
    [
      (r) => r.diff >= 6.5,
      [
        '“작년에 산 바지 어디 갔냐고? 반바지 됐어.”',
        '“나 이제 찬장에 손 닿아. {나} 여기다 과자 숨겼었네?”',
        '“요즘 무릎이 아프더니 키 크느라 그랬나 봐.”',
        '“{친구}한테 전화해야지. 걔가 작년에 나보다 컸거든.”',
      ],
    ],
    [
      (r) => r.first,
      [
        '“까치발 안 했어. 진짜야.”',
        '“머리 너무 세게 누르지 마. 작게 나오잖아.”',
        '“여기에 내 이름이랑 날짜도 써 줘.”',
      ],
    ],
    [
      (r) => r.diff < 1 && r.grade >= 6,
      [
        '“…다시 재 봐. 아침에 재면 더 나온대.”',
        '“얼마 안 컸네. 그래도 적어 줘.”',
        '“이제 다 컸나 봐. 조금만 더 컸으면 좋겠는데.”',
        '“{나}, 나 이제 옆으로만 커.”',
      ],
    ],
    [
      (r) => r.diff < 3.5,
      [
        '“진짜 이것밖에 안 컸어? 다시 재 봐.”',
        '“{이웃}이/가 우유 먹지 말고 줄넘기를 하래. 근데 걔도 별로 안 컸어.”',
        '“양말 신고 재면 안 돼?”',
        '“괜찮아. {친구}도 요만큼 컸대. 우리 같이 천천히 크기로 했어.”',
      ],
    ],
    [
      () => true,
      [
        '“봐. 급식 두 번 받은 게 다 키로 갔잖아.”',
        '“작년 선이 이렇게 밑이었어? 나 엄청 쪼그맸네.”',
        '“{다른부모}도 불러 봐. 나 이만큼 컸다고 보여 줘야지.”',
        '“까치발 아니라니까. 뒤꿈치 봐 봐.”',
        '“나 앞으로 얼마나 더 클까?”',
      ],
    ],
  ]
  // 키 재는 날 적어 주는 까닭 한 줄
  const wellSlept = (cm) => `지난 한 해 잠을 푹 자고 덜 지쳐서 ${cm}cm 더 컸어요.`,
    poorSlept = (cm) => `지난 한 해 늘 지쳐 있어서 ${-cm}cm 덜 컸어요. 푹 자면 더 커요.`
  function heightMark(s) {
    s.heights ||= []
    const grade = year(s),
      old = s.heights.find((r) => r.grade === grade)
    if (old) return old
    const before = s.heights.at(-1)
    // 지난번에 잰 키에서 그사이 큰 만큼만 더한다. 예전 방식으로 재 둔 집도 갑자기 크거나 줄지 않는다.
    const care = before ? sleptWell(s, grade) : 0,
      grew = before ? before.cm + heightAt(s, grade) - heightAt(s, before.grade) + care : heightAt(s, grade)
    const cm = tenth(Math.max(grew, (before?.cm || 0) + 0.1))
    // 중간 학년부터 시작한 집도 한 해 치만큼만 자란 것으로 말한다.
    const last = before?.grade === grade - 1 ? before.cm : null
    const mark = { grade, turn: s.turn, cm, diff: last == null ? 0 : Math.round((cm - last) * 10) / 10 }
    mark.first = last == null
    if (care) mark.care = care
    if (care && last != null) mark.why = care > 0 ? wellSlept(care) : poorSlept(care)
    mark.over = cm > myHeight(s) && !s.heights.some((r) => r.over || r.cm > myHeight(s))
    const pool = measured.find(([fits]) => fits(mark))[1]
    const fresh = pool.filter((t) => !s.heights.some((r) => r.line === tell(s, t)))
    mark.line = tell(s, pickOne(s, 'height/line', fresh.length ? fresh : pool))
    s.heights.push(mark)
    return mark
  }

  // 문틀 그림. 고등학생 때는 선이 겹치므로 이름만 간격을 벌리고 가는 선으로 잇는다.
  function doorFrame(s, heights = s.heights || []) {
    if (!heights.length) return ''
    const mine = myHeight(s)
    const all = [...heights.map((r) => r.cm), mine]
    const low = Math.min(...all) - 3,
      high = Math.max(...all) + 2.5
    const tall = Math.max(150, 24 + (heights.length + 1) * 19),
      Y = (cm) => tall - 8 - ((cm - low) / (high - low)) * (tall - 20)
    const tags = [
      ...heights.map((r) => ({
        y: Y(r.cm),
        text: grades[r.grade] + '　' + r.cm.toFixed(1),
        now: r === heights.at(-1),
      })),
      { y: Y(mine), text: tell(s, '{나}') + '　' + mine.toFixed(1), me: true },
    ].sort((a, b) => b.y - a.y)
    // 아래 이름부터 자리를 잡고, 위로 넘치면 전체를 다시 내린다.
    tags.forEach((t, i) => (t.at = i ? Math.min(t.y, tags[i - 1].at - 17) : Math.min(t.y, tall - 8)))
    const spill = 10 - tags.at(-1).at
    if (spill > 0)
      for (let i = tags.length - 1, floor = 10; i >= 0; i--) {
        tags[i].at = Math.max(tags[i].at, floor)
        floor = tags[i].at + 17
      }
    const lines = tags
      .map(
        (t) =>
          `<g class="${t.now ? 'now' : t.me ? 'mine' : ''}">` +
          `<path d="M34 ${t.y.toFixed(1)}H84L104 ${t.at.toFixed(1)}H112"/>` +
          `<text x="117" y="${(t.at + 4.4).toFixed(1)}">${t.text}</text></g>`,
      )
      .join('')
    const ruler = Array.from({ length: Math.ceil(high - low) }, (_, i) => Math.ceil(low) + i)
      .map((cm) => `<path class="tick" d="M34 ${Y(cm).toFixed(1)}h${cm % 5 ? 4 : 8}"/>`)
      .join('')
    const label = heights.map((r) => grades[r.grade] + ' ' + r.cm + 'cm').join(', ')
    return (
      `<svg class="doorFrame" viewBox="0 0 220 ${tall}" role="img" aria-label="문틀에 잰 키. ${label}">` +
      `<rect class="wood" x="6" y="0" width="28" height="${tall}"/>` +
      `<rect class="grain" x="13" y="0" width="3" height="${tall}"/>` +
      `<rect class="edge" x="31" y="0" width="3" height="${tall}"/>${ruler}${lines}</svg>`
    )
  }

  return {
    photoRecord,
    photoTitle,
    photoWithUs: picture,
    photoChoices,
    keepPhoto,
    photoView,
    fridgeStrip,
    keepsakesPanel,
    heightMark,
    heightNow,
    doorFrame,
    passedLines,
    promiseLine,
  }
})()
