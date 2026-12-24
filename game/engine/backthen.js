'use strict'
// 처음 만났을 때와 견주기, 그리고 우리 둘을 챙긴 계절에 짝이 맡아 주는 집안일 하나.
// 계절이 열리는 달에 한 번만 정해서 s.flags.back 에 적어 두고, 계절 화면은 그것을 읽기만 한다.
//   backThen.open(s)   달이 열릴 때(issueMonth). 첫 봄의 실력도 여기서 적어 둔다
//   backThen.row(s)    이번 계절 결과에 붙일 줄 { kind, label, text, from, to, fx }. 없으면 null
//   backThen.exam(s, slip)  시험지를 다 본 자리에 붙일 한 줄. 한 학년에 한 번쯤
const backThen = (() => {
  // 부부가 같이 지낸 세 달 뒤. offer 는 짝이 하는 말, 뒤에 흐르는 줄은 afterBook.favor 의 같은 자리다.
  const favors = [
    { name: '재활용 내놓기', offer: '“재활용은 이번 달부터 내가 내놓을게. 목요일 밤에는 그냥 누워 있어.”' },
    { name: '토요일 아침밥', offer: '“토요일 아침밥은 내가 할게. 열 시까지 자.”' },
    { name: '밤에 데리러 가기', offer: '“학원 끝날 때 {아이} 데리러 가는 거, 화요일은 내가 갈게.”', if: (s) => stage(s) > 0 && lessonCount(s.board) > 0 && !inDorm(s) },
    { name: '장보기', offer: '“이번 달 장은 내가 볼게. 살 거만 적어 줘.”' },
    { name: '학교 알림 챙기기', offer: '“학교 앱에 올라오는 거 나도 볼게. 준비물은 내가 챙긴다.”', if: (s) => year(s) < 9 },
    { name: '할머니께 전화', offer: '“할머니께 드리는 안부 전화는 이번 달에 내가 할게.”' },
    { name: '저녁 설거지', offer: '“저녁 설거지는 내가 할게. 앉아서 귤이나 먹어.”', if: (s) => [11, 12, 1, 2].includes(month(s)) },
    { name: '화장실 청소', offer: '“화장실 청소는 내가 한다. 당신이 하면 허리 아프잖아.”' },
  ]
  afterBook.favor = [
    { t: '목요일 밤에 재활용 상자가 벌써 비어 있었다. {짝}이/가 퇴근하면서 다 내놨다고 했다. 나는 그 시간에 드라마를 한 편 봤다.', place: 'living', who: 'meOnly', face: 'home', run: 'rest', light: 'night' },
    { t: '토요일에 눈을 뜨니 열 시였다. {짝}이/가 {아이}한테 볶음밥을 해 먹였다고 한다. 프라이팬에 밥이 반은 눌어붙어 있었는데 못 본 척했다.', place: 'kitchen', who: 'family', face: 'home', run: 'rest', light: 'day' },
    { t: '화요일 밤에 {짝}이/가 {아이}을/를 데리러 갔다. 둘이 컵라면을 먹고 와서는 나한테 삼각김밥 하나를 내밀었다.', place: 'door', who: 'family', face: 'giggle', run: 'rest', light: 'night' },
    { t: '{짝}이/가 장을 봐 왔는데 두부가 네 모다. 적어 준 건 한 모였다. 일주일 내내 두부를 먹었지만 마트에 안 가도 되니 편했다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'rest' },
    { t: '체육복 챙기는 날을 {짝}이/가 나보다 먼저 알고 있었다. 학교 앱을 매일 본다고 한다. 편하기는 한데 조금 분했다.', place: 'door', who: 'couple', face: 'home', run: 'rest', light: 'day' },
    { t: '{짝}이/가 할머니하고 50분을 통화했다. 끊고 나서 할머니 무릎이 어디가 어떻게 아프신지 나한테 다 옮겨 줬다. 다음 전화도 {짝} 차지다.', place: 'living', who: 'couple', face: 'home', run: 'phone', light: 'night' },
    { t: '설거지를 하던 {짝}이/가 내 컵을 깼다. 아끼던 거라 한마디 하려다가, 저녁마다 앉아 쉬는 게 어디냐 싶어서 참았다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'rest' },
    { t: '화장실에서 {짝} 콧노래가 30분 넘게 들렸다. 나와서는 줄눈까지 닦았다고 와서 보라고 한다. 세 번을 불려 갔다.', place: 'living', who: 'couple', face: 'giggle', run: 'rest', light: 'day' },
  ]
  // 그 시절에는 못 했는데 지금은 하는 것. [이 달부터, 글]
  const able = [
    // 라면은 ‘처음 혼자 끓인 라면’(s-ramen)이 그 뒤 겨울에 올 수 있어서 여기서 쓰지 않는다.
    [33, '초5 3월에는 {아이}이/가 달걀을 깨면 껍데기가 반은 같이 들어갔다. 지금은 한 손으로 깰 줄 안다며 세 개를 연달아 깼다. 그 바람에 저녁은 달걀찜이 됐다.'],
    [51, '초5 3월에는 {아이}이/가 버스를 혼자 못 타서 내가 같이 탔다. 지금은 어디서 갈아타면 빠른지 나한테 알려 준다.'],
    [66, '초5 3월에는 {아이}이/가 치킨집에 전화하는 게 떨린다고 나한테 휴대폰을 넘겼다. 지금은 자기가 시키고 쿠폰도 자기가 모은다.'],
    [81, '초5 3월에는 {아이}이/가 셔츠 단추를 한 칸씩 밀려서 채웠다. 지금은 자기 교복을 자기가 다린다. 내 셔츠도 부탁했더니 500원을 달라고 한다.'],
    [96, '초5 3월에는 {아이}이/가 천둥만 치면 베개를 들고 안방으로 왔다. 지금은 내가 {아이} 방에 들어가려면 노크를 두 번 해야 한다.'],
    [108, '초5 3월에는 {아이} 가방을 내가 싸 줬다. 지금은 내가 휴대폰을 어디 뒀는지 까먹으면 {아이}이/가 찾아 준다.'],
  ]
  const tall = [
    '초5 때 신던 실내화를 {아이}한테 신겨 봤더니 발가락만 겨우 들어간다.',
    '이제 싱크대 맨 위 칸 그릇은 {아이}이/가 꺼내 준다.',
    '문틀에 그어 둔 초5 때 키를 보고 {아이}이/가 정말 이렇게 작았냐고 물었다.',
  ]
  const studied = [
    '초5 때 {아이}은/는 한 쪽이 넘는 글이 나오면 책을 덮었다. 지금은 끝까지 읽고, 정답이 왜 이거냐고 나한테 따지기도 한다.',
    '초5 때 {아이}은/는 분수가 나오면 연필부터 내려놨다. 지금은 안 풀리는 문제를 밥상까지 들고 온다.',
    '초5 때 {아이}은/는 영어로 자기 이름만 말하고 나면 더 할 말이 없었다. 지금은 내가 틀리게 부르는 팝송 가사를 고쳐 준다.',
    '초5 때 {아이}은/는 지도에서 우리 동네를 못 찾았다. 지금은 뉴스를 보다가 저 나라가 어디 붙어 있는지 나한테 알려 준다.',
    '초5 때 {아이}은/는 건전지를 거꾸로 끼우고 고장 났다고 했다. 이번에는 내가 버리려던 선풍기를 고쳐 놨다.',
  ]
  const wait = 6
  const base = (s) => s.flags.first
  const calmHome = (s) => !affairHeavy(s) && !(s.hush > 0) && s.신뢰 >= 30 && s.turn < 114
  // 키, 할 줄 아는 것, 과목을 돌아가며 하나씩. 한 번 한 이야기는 다시 안 한다.
  function compare(s) {
    const first = base(s)
    if (!first || !calmHome(s)) return null
    const since = s.turn - (first.at ?? START + 3)
    // 휴대폰 화면에는 급한 줄이 먼저 온다. 걱정거리가 있는 계절에는 한 번 미룬다.
    if (since < wait || (since < wait * 2 && troublesOf(s).some((t) => t.state === 'on'))) return null
    const told = (first.told ||= []),
      cm0 = s.heights?.[0],
      cm1 = s.heights?.at(-1),
      kinds = {
        able: () => {
          const i = able.findLastIndex(([t]) => s.turn >= t)
          return i >= 0 && !told.includes('able' + i) && { id: 'able' + i, text: tell(s, able[i][1]) }
        },
        tall: () => {
          const i = tall.findIndex((_, k) => !told.includes('tall' + k))
          return i >= 0 && cm0?.turn === START && cm1.cm - cm0.cm >= 6 + i * 6 && { id: 'tall' + i, text: tell(s, tall[i]), name: '키', from: Math.round(cm0.cm) + 'cm', to: Math.round(cm1.cm) + 'cm' }
        },
        study: () => {
          const best = studied
            .map((text, k) => ({ k, text, up: s[skills[k]] - first.skill[k] }))
            .filter((r) => !told.includes('study' + r.k) && r.up >= 8)
            .sort((a, b) => b.up - a.up)[0]
          return best && { id: 'study' + best.k, text: tell(s, best.text), name: subjectName(best.k) + ' 실력', from: Math.round(first.skill[best.k]) + '', to: Math.round(s[skills[best.k]]) + '' }
        },
      },
      order = ['able', 'study', 'tall'],
      from = told.length % 3
    for (const kind of [...order.slice(from), ...order.slice(0, from)]) {
      const r = kinds[kind]()
      if (!r) continue
      told.push(r.id)
      first.at = s.turn
      return { kind: 'then', label: '처음 만났을 때와 지금', ...r }
    }
    return null
  }
  // 지난 세 달에 두 달 넘게 우리 둘을 챙겼으면 짝이 집안일 하나를 맡는다. 내 체력이 조금 돌아온다.
  function favor(s) {
    if (on(s, 'separate') || s.부부 < 30 || s.turn >= 118) return null
    if (s.history.filter((h) => h.turn >= s.turn - 3 && h.role === 'us').length < 2) return null
    const done = (s.flags.favors ||= []),
      may = favors.map((_, i) => i).filter((i) => !done.includes(i) && (!favors[i].if || favors[i].if(s)))
    if (!may.length) return null
    const i = pickOne(s, 'favor', may)
    done.push(i)
    const fx = applyEffects(s, '체력+3'),
      name = tell(s, `{짝}이/가 맡은 ${favors[i].name}`)
    ;(s.after ||= []).unshift({ id: 'favor', i, at: weekNo(s) + 2, keep: 18, from: weekNo(s), title: name, by: true })
    return { kind: 'favor', label: name, text: tell(s, favors[i].offer), fx }
  }
  function open(s) {
    if (s.turn === START && !s.since) s.flags.first ||= { turn: s.turn, skill: skills.map((k) => round(s[k])) }
    if (s.since && needsSeason(s)) {
      const row = favor(s) || compare(s)
      // 빈 값을 넣어 두면 저장했다 열 때 사라져서 앞뒤 순서가 달라진다. 없을 때는 지운다.
      if (row) s.flags.back = { turn: s.turn, ...row }
      else delete s.flags.back
    }
  }
  const row = (s) => (s.flags.back?.turn === s.turn ? s.flags.back : null)
  // 그림 속 아들은 중학생부터 안경을 쓴다. 교복을 맞추기 전인 초6 겨울에 안경 맞춘 이야기를 넣는다.
  const specs = { t: '{아이}이/가 칠판 글씨가 두 개로 보인다고 해서 안경점에 갔다. 양쪽 다 0.4였다. 안경을 쓰고 나오더니 길 건너 간판을 하나씩 다 읽었다.', place: 'street', who: 'me', face: 'startled', run: 'rest', light: 'day' }
  function specsLine(s) {
    if (s.family.girl || s.flags.specs || s.turn < START + 21 || s.turn > START + 23) return null
    s.flags.specs = s.turn
    return sceneLine(s, 'life', specs)
  }
  // 첫 시험과 견준다. 학교마다 평균이 달라서 점수가 아니라 전교 평균과 벌어진 만큼을 본다.
  function exam(s, slip) {
    const log = s.marksLog || [],
      was = log[0]
    if (!was || was.turn === slip.turn || year(was) >= year(slip) || slip.avg == null || was.avg == null) return ''
    const told = (s.flags.examBack ||= [])
    if (told.some((r) => r.year === year(slip) && r.turn !== slip.turn)) return ''
    const side = (r) => Math.round(r.mean - r.avg),
      [a, b] = [side(was), side(slip)]
    if (b - a < 3) return ''
    if (!told.some((r) => r.turn === slip.turn)) told.push({ year: year(slip), turn: slip.turn })
    const say = (n) => (n ? `${Math.abs(n)}점 ${n > 0 ? '높' : '낮'}` : '')
    return `${grades[year(was)]} 첫 시험 평균은 전교 평균${a ? `보다 ${say(a)}았어요` : '과 같았어요'}. 이번에는 ${b ? `${say(b)}아요` : '전교 평균과 같아요'}.`
  }
  return { open, row, exam, specsLine, specs, favors, able, studied, tall }
})()
