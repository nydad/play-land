'use strict'
// 졸업하는 날 아이가 부모에게 주는 상장. 그 집이 실제로 보낸 시간만 보고 고른다.
// 한 판에 세 장. 받은 상장은 앨범의 상장 모음에 쌓인다.
const { awardsOf, awardPaper, awardShelf } = (() => {
  const shelfKey = 'kipsi-awards-2'
  const won = (n) => {
    const v = Math.round(n)
    return v >= 10000
      ? Math.floor(v / 10000) + '억' + (v % 10000 >= 100 ? ' ' + (Math.round((v % 10000) / 100) * 100).toLocaleString('ko-KR') + '만' : '') + ' 원'
      : (Math.round(v / 10) * 10).toLocaleString('ko-KR') + '만 원'
  }
  const gradeWords = { 2: '초5', 3: '초6', 4: '중1', 5: '중2', 6: '중3', 7: '고1', 8: '고2', 9: '고3', 10: '재수할' }
  function tally(s) {
    const rows = s.history || [],
      marks = s.record || [],
      style = s.style || {}
    const months = (f) => rows.filter(f).length,
      low = marks.reduce((a, r) => (r.trust < a.trust ? r : a), { trust: 101, turn: 0 })
    const ups = (s.flags?.stages || []).filter((x) => x.grade === 'win').length,
      downs = (s.flags?.stages || []).filter((x) => x.grade === 'fail').length
    return {
      s,
      n: Math.max(1, rows.length),
      years: Math.max(1, Math.round(rows.length / 12)),
      rides: sum(rows.map((r) => r.withMe || 0)),
      bill: s.costs?.학비 || 0,
      red: months((r) => r.cash < 0),
      work: months((r) => r.role === 'work'),
      near: months((r) => r.role === 'near'),
      us: months((r) => r.role === 'us'),
      info: months((r) => r.role === 'info'),
      dinner: months((r) => r.board?.includes('family')),
      empty: months((r) => r.board?.every((k) => !/^(academy|tutor|live|study|online|self)/.test(k))),
      desk: sum(rows.map((r) => (r.board || []).filter((k) => /^(self|online)/.test(k)).length)) * 4,
      lessons: rows.length ? mean(rows.map((r) => lessonCount(r.board || []))) : 0,
      picks: (k) => style[k] || 0,
      share: (k) => (style[k] || 0) / Math.max(1, sum(Object.values(style))),
      known: Object.keys(s.known || {}).filter((k) => !k.includes(':')).length,
      trips: (s.holidayHistory || []).filter((h) => h.kind === 4).length,
      crises: sum(Object.entries(s.count || {}).map(([id, c]) => (typeof storyOf === 'function' && storyOf(id)?.crisis ? c : 0))),
      moves: new Set((s.residences || []).map((r) => r.area)).size - 1,
      low,
      rift: marks.filter((r) => r.bond < 40).length,
      ups,
      downs,
    }
  }
  // [열쇠, 이름, 얼마나 어울리나(0 이면 못 받는다), 상장 글]
  const list = [
    // 부모가 가장 자주 고른 방식
    ['laugh', '부장님 개그상', (z) => z.share('웃기') * 9, (z) => `위 사람은 “수학을 포기하면 수포자, 밥을 포기하면 밥포자” 같은 말을 ${z.years}년 동안 했습니다. 솔직히 안 웃겼는데 말한 사람이 먼저 웃어서 저도 같이 웃었습니다.`],
    ['ask', '질문왕', (z) => z.share('묻기') * 9, () => '위 사람은 “왜 그렇게 생각해?”를 끝없이 물었습니다. 그때는 귀찮아서 대충 대답했습니다. 그래도 덕분에 이제는 제 생각을 말하는 게 별로 안 무섭습니다.'],
    ['wait', '방문 앞 대기상', (z) => z.share('기다리기') * 9, () => '위 사람은 제가 문을 닫아도 두드리지 않았습니다. 그런데 문 밑으로 발이 다 보였습니다. 재촉하지 않고 기다려 줘서 고맙습니다.'],
    ['beside', '옆자리상', (z) => z.share('함께') * 9, () => '위 사람은 제가 공부할 때 옆에서 같이 책을 폈습니다. 대체로 금방 졸았습니다. 그래도 옆에 있어 줘서 덜 심심했습니다.'],
    ['rule', '불 끄고 재우기상', (z) => z.share('규칙') * 9, () => '위 사람은 밤마다 일찍 자라고 불을 껐습니다. 저는 이불 속에서 웹툰을 볼 때가 많았습니다. 그래도 덕분에 키는 컸습니다.'],
    ['card', '카드 긁기상', (z) => z.share('돈') * 10, () => '위 사람은 제가 울면 지갑부터 찾았습니다. 돈 많이 쓰게 해서 죄송합니다. 그래도 그때 먹은 치킨은 맛있었습니다.'],
    ['coupon', '원 플러스 원 발굴상', (z) => z.share('아끼기') * 10, () => '위 사람은 마트에서 원 플러스 원을 귀신같이 찾아냈습니다. 창피하다고 먼저 간 적이 있는데 죄송합니다. 덕분에 간식이 모자란 적은 없었습니다.'],
    ['paper', '설명회 자료상', (z) => z.share('정보') * 9, () => '위 사람은 제 입시 때문에 설명회 자료를 엄청나게 모았습니다. 재활용 버리는 날 제가 들고 나가 봐서 압니다. 정말 무거웠습니다. 고생 많으셨습니다.'],
    ['trust', '‘네가 알아서 해’상', (z) => (Math.max(z.picks('나서기'), z.picks('밀기')) > z.picks('맡기기') ? 0 : z.share('맡기기') * 9), () => '위 사람은 “네가 알아서 해”라고 했습니다. 처음에는 무서웠고 나중에는 좋았습니다. 그런데 세탁기 돌리는 법은 아직도 모릅니다.'],
    ['push', '등 떠밀기상', (z) => z.share('밀기') * 9, () => '위 사람은 제 등을 많이 밀었습니다. 힘든 날도 있었지만 덕분에 여기까지 왔습니다. 이제는 조금만 살살 밀어 주세요.'],
    ['blanket', '이불 덮어 주기상', (z) => z.share('쉬게') * 9, () => '위 사람은 제가 힘들어하면 “오늘은 그냥 자”라고 해 줬습니다. 그 말을 들은 날은 정말 푹 잤습니다. 고맙습니다.'],
    ['phonecall', '학교에 전화하기상', (z) => z.share('나서기') * 9, () => '위 사람은 학교에도 학원에도 급식실에도 전화했습니다. 그때는 창피해서 화를 냈습니다. 지금 생각하면 제 편을 들어 준 거라 고맙습니다.'],
    // 살아온 모양
    ['driver', '모범 운전자상', (z) => (z.rides >= 260 ? 1.1 + z.rides / 900 : 0), (z) => `위 사람은 학원 앞에 비상등을 켜고 ${Math.round(z.rides / 10) * 10}번 저를 기다렸습니다. 저는 피곤해서 말을 별로 안 했지만 데리러 와 줘서 정말 좋았습니다.`],
    ['tuition', '학원비 대상', (z) => (z.bill >= 7000 ? 1 + z.bill / 14000 : 0), (z) => `위 사람은 제 학원비로 모두 ${won(z.bill)}을 냈습니다. 계산해 보니 ${z.bill < 5000 ? `치킨 ${(Math.round(z.bill / 24) * 10).toLocaleString('ko-KR')}마리` : `자동차 ${Math.max(2, Math.round(z.bill / 3200))}대`}를 살 수 있는 돈입니다. 열심히 안 한 날도 있어서 죄송합니다.`],
    ['saver', '자린고비상', (z) => (z.s.현금 >= 8000 ? 1.5 : 0), (z) => `위 사람은 영수증을 버리지 않고 모아서 통장에 ${won(z.s.현금)}을 남겼습니다. 돈이 그만큼 있는 줄 알았으면 용돈을 더 달라고 할 걸 그랬습니다.`],
    ['minus', '‘마이너스의 손’상', (z) => (z.red >= 4 ? 1.4 + Math.min(1.1, z.red / 45) : 0), (z) => `우리 집 통장은 ${monthsWord(z.red)} 동안 마이너스였습니다. 그런데도 저는 밥을 굶은 적이 없습니다. 힘들었을 텐데 티를 안 내 줘서 고맙습니다.`],
    ['night', '야근상', (z) => (z.work >= 18 ? 1.2 + z.work / 60 : 0), (z) => `위 사람은 ${monthsWord(z.work)} 동안 밤늦게 들어왔습니다. 제가 자는 줄 알았겠지만 안 자고 있었습니다. 다녀오셨냐고 인사할걸 그랬습니다.`],
    ['seminar', '설명회 개근상', (z) => (z.info >= 15 ? 1.1 + z.info / 70 : 0), () => '위 사람이 입시 설명회에서 받아 온 볼펜이 필통에 한가득입니다. 이 상장도 그 볼펜으로 쓰고 있습니다. 많이 다니느라 고생하셨습니다.'],
    ['walk', '동네 한 바퀴상', (z) => (z.us >= 15 ? 1.1 + z.us / 70 : 0), () => '두 분이 산책하고 온 날은 집이 편안했습니다. 앞으로도 많이 다녀오세요. 저는 안 데려가도 됩니다.'],
    ['table', '밥상', (z) => (z.dinner / z.n >= 0.6 ? 1.1 + z.dinner / z.n / 2 : 0), (z) => `상 중에 제일 좋은 상입니다. 셋이 앉아 먹은 저녁이 ${Math.round((z.dinner * 4) / 10) * 10}번쯤 됩니다. 반찬 투정한 날은 이 상으로 없던 일로 해 주세요.`],
    ['free', '방목상', (z) => (z.empty >= 18 ? 1.3 + z.empty / 60 : 0), () => '위 사람은 저녁에 공부를 별로 안 시키고 저를 놀게 뒀습니다. 심심해서 혼자 할 줄 아는 게 많아졌습니다. 라면은 이제 제가 끓여 드리겠습니다.'],
    ['tour', '학원 순례상', (z) => (z.lessons >= 4.2 ? 1 + z.lessons / 8 : 0), () => '위 사람은 저를 학원에 아주 많이 보냈습니다. 덕분에 동네 학원 차 기사님들과 모두 인사하는 사이가 됐습니다. 솔직히 다니느라 힘들었습니다.'],
    ['desk', '책상', (z) => (z.desk >= 600 ? 0.8 + z.desk / 2200 : 0), () => '상 이름이 책상입니다. 제가 집에서 가장 오래 앉아 있던 자리라서 그렇게 지었습니다. 비싼 거 사 줬는데 매일 엎드려 자서 죄송합니다.'],
    ['expert', '제 사용 설명서상', (z) => (z.known >= 9 ? 1.2 + z.known / 20 : 0), () => '위 사람은 제가 무슨 말을 들으면 문을 닫고 무슨 말을 들으면 나오는지 거의 다 알아냈습니다. 까다롭게 굴어서 죄송하고 맞춰 줘서 고맙습니다.'],
    ['belly', '배 집어넣기상', (z) => (z.trips >= 2 ? 1.1 + z.trips / 8 : 0), (z) => `위 사람은 저를 가족 여행에 ${z.trips}번 데려가 줬습니다. 사진마다 배에 힘을 주고 있는데 저는 그 사진들이 다 좋습니다.`],
    ['front', '객석 맨 앞상', (z) => (z.downs >= 1 ? 1.1 + z.downs / 5 : 0), () => '위 사람은 제가 무대에서 망한 날 혼자 일어나서 박수를 쳤습니다. 그때는 창피했는데 지금 생각하면 고맙습니다.'],
    ['shaky', '흔들린 카메라상', (z) => (z.ups >= 3 ? 1 + z.ups / 8 : 0), (z) => `제가 무대에서 잘한 날이 ${z.ups}번인데 제대로 찍힌 영상이 없습니다. 박수를 치면서 찍었기 때문입니다.`],
    ['tough', '맷집상', (z) => (z.crises >= 4 ? 0.9 + z.crises / 24 : 0), (z) => `우리 집에 큰일이 ${z.crises}번 났습니다. 그중 대부분은 저 때문이었습니다. 그래도 다음 날 아침에는 늘 밥을 차려 줘서 고맙습니다.`],
    // 사이
    ['bread', '붕어빵 화해상', (z) => (z.low.trust < 38 && z.s.신뢰 >= 58 ? 2.1 : 0), (z) => `${gradeWords[Math.floor(z.low.turn / 12)] || '그'} 때 우리는 사이가 나빠서 카톡으로만 말했습니다. 먼저 붕어빵을 사 온 쪽은 {나}입니다. 팥이 다 식어 있었는데 맛있었습니다.`],
    ['best', '제일 친한 사람상', (z) => (z.s.신뢰 >= 82 ? 2 : 0), () => '친구한테 하려던 얘기를 {나}한테 먼저 한 적이 많습니다. {나}은/는 가끔 비밀을 {다른부모}한테 말했습니다. 그래도 또 말하게 됐습니다.'],
    ['attend', '참가상', (z) => (z.s.신뢰 < 45 ? 2.2 : 0), () => '마지막에는 말을 안 하고 지낸 날도 많았습니다. 그래도 아침마다 식탁에 먹을 게 있었습니다. 안 먹는다고 해 놓고 다 먹고 나갔습니다.'],
    ['interpreter', '통역사상', (z) => (z.rift >= 6 ? 2 : 0), () => '두 분이 싸우면 “{다른부모}한테 밥 먹으라고 해” 하고 저한테 시켰습니다. 심부름을 많이 했으니 이 상은 제가 받아야 할 것 같습니다. 앞으로는 직접 말해 주세요.'],
    ['hands', '아직도 손잡는 부부상', (z) => (z.s.부부 >= 80 ? 1.4 : 0), () => '두 분이 손잡고 마트에 가는 걸 제 친구들이 봤습니다. 그날은 창피해서 모르는 사람이라고 했습니다. 그래도 싸우는 것보다는 훨씬 좋습니다.'],
    ['apple', '버럭상', (z) => (z.s.예민 >= 55 ? 1.6 : 0), () => '위 사람은 소리를 지르고 나면 조금 있다가 사과를 깎아 왔습니다. 미안하다는 뜻인 건 알고 있었습니다. 저도 말대꾸해서 죄송했습니다.'],
    ['nap', '‘안 잤어’상', (z) => (z.s.체력 < 38 ? 1.6 : 0), () => '위 사람은 드라마를 틀면 5분 만에 잠들었습니다. 끄면 안 잤다고 화를 냈습니다. 피곤한 거 다 압니다. 이제 그냥 들어가서 주무세요.'],
    ['boxes', '이삿짐상', (z) => (z.moves >= 1 ? 1.3 + z.moves / 6 : 0), () => '위 사람은 이삿날 제 일기장 상자는 직접 들고 갔습니다. 잃어버릴까 봐 그런 거 압니다. 읽었어도 모른 척해 줘서 고맙습니다.'],
    ['again', '‘한 번 더’상', (z) => (z.s.repeatMode > 0 || z.n > 100 ? 2.2 : 0), () => '제가 재수하겠다고 한 날 위 사람은 아무 말도 안 하고 삼겹살을 구웠습니다. 그날 혼내지 않아 줘서 고마웠습니다.'],
    // 누구나 받을 수 있는 상
    ['wake', '아침마다 깨우기상', () => 0.62, (z) => `위 사람은 ${z.years}년 동안 하루도 빠지지 않고 저를 깨웠습니다. 아침마다 짜증 내서 죄송합니다.`],
    ['raise', '용돈 인상', () => 0.5, (z) => `위 사람은 ${z.s.short ? '고3인 동안' : z.years + '년 동안'} 제 용돈을 ${z.s.short ? '한 번 올려 줬습니다. 두 번째도' : '세 번 올려 줬습니다. 네 번째도'} 기다리고 있겠습니다.`],
    ['search', '리모컨 찾기상', () => 0.45, () => '위 사람은 엉덩이 밑에 리모컨을 깔고 앉아서 저한테 온 집 안을 뒤지게 했습니다. 한두 번이 아닙니다. 그래도 같이 찾아 줘서 고맙습니다.'],
  ]
  // 고3 한 해만 한 집에만 주는 상. 그해에 실제로 한 일이 있을 때만 받는다.
  const lastOnes = [
    ['gate', '교문 앞 상', (z) => (z.s.flags?.examDay ? 2.4 : 0), () => '위 사람은 수능 날 아침에 교문까지 같이 와 줬습니다. 제가 들어간 다음에도 바로 안 가고 서 있었습니다. 돌아보면 울 것 같아서 못 돌아봤습니다.'],
    ['forms', '원서비 대상', (z) => (z.s.outcomes?.length || z.s.lastOutcomes?.length ? 1.7 : 0), () => '위 사람은 원서를 낼 때 저보다 더 떨었습니다. 접수됐다는 화면을 사진으로도 찍어 뒀습니다. 붙은 데도 떨어진 데도 같이 봐 줘서 고맙습니다.'],
  ]
  function awardsOf(s) {
    const z = tally(s),
      // 고3 한 해만 한 집은 한 해 치 숫자를 여덟 해 치 크기로 늘려서 견준다. 상장에는 실제 숫자를 적는다.
      k = s.short ? 96 / z.n : 1,
      big = s.short ? { ...z, ...Object.fromEntries(['rides', 'bill', 'red', 'work', 'us', 'info', 'empty', 'desk'].map((n) => [n, z[n] * k])) } : z
    const ready = [...list, ...(s.short ? lastOnes : [])]
      .map(([id, name, fit, text], i) => ({ id, name, text, w: fit(big) * (0.82 + randomAt(s.seed, 'award/' + id) * 0.36), kind: i < 12 ? 'way' : 'life' }))
      .filter((a) => a.w > 0.35)
      .sort((a, b) => b.w - a.w)
    // 방식 상은 한 장만. 나머지 두 장은 살아온 모양에서 고른다.
    const way = ready.find((a) => a.kind === 'way'),
      // 설명회에서 받아 온 것을 세는 상이 둘이다. 한 집에 나란히 주지 않는다.
      twin = way?.id === 'paper' ? 'seminar' : '',
      life = ready.filter((a) => a.kind === 'life' && a.id !== twin).slice(0, way ? 2 : 3)
    return [way, ...life]
      .filter(Boolean)
      .sort((a, b) => a.w - b.w)
      .map(({ id, name, text }) => ({ id, name, text: tell(s, text(z)) }))
  }
  // 도장에는 두 글자가 들어간다. 영문 이름은 첫 글자만 새긴다.
  const sealOf = (name) => (/^[A-Za-z]/.test(name) ? name[0].toUpperCase() : name.slice(0, 2))
  // 상장 한 장. 뉘어서 겹쳐 놓을 수 있게 기울기를 준다.
  const awardPaper = (s, a, i = 0) =>
    `<article class="aw" style="--i:${i}"><small>상장</small><h3>${a.name}</h3><p class="aw-to">${tell(s, '{나}')}</p><p>${a.text}</p>` +
    `<p class="aw-from">${tell(s, '{딸} {이름}')}<i class="aw-seal">${sealOf(tell(s, '{이름}'))}</i></p></article>`
  function awardShelf(add = null) {
    const got = read(shelfKey, {})
    if (add) {
      for (const a of add) got[a.id] = (got[a.id] || 0) + 1
      put(shelfKey, got)
    }
    return { found: list.filter(([id]) => got[id]).length, all: list.length, names: list.map(([id, name]) => ({ id, name, got: got[id] || 0 })) }
  }
  return { awardsOf, awardPaper, awardShelf }
})()
