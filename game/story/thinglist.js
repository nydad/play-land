'use strict'
// 집에 남는 물건과 같이 사는 동물의 글. 셈은 engine/things.js, 그림은 screen/shelf.js 가 한다.
//   물건 { id, name, at:[놓일 자리, 앞이 먼저], from:[생기는 때], got, come, later }
//     from  '이야기:보기'(탈 안 난 날만) '이야기:보기!'(탈 난 날도) '이야기:*' 'trip:여름방학 종류' 'stage:win' 'high:won' 'high:lost'
//     if    이 집에 생길 수 있는 물건인가
//     got   눌렀을 때 나오는 한 줄. 생긴 날의 이름으로 적어 두므로 단짝이 바뀌어도 그대로다. 출처마다 다르면 { 출처: 글 }
//     come  고르지 않아도 저절로 생기는 물건의 줄. odds 는 이 집에 올 확률이다
//     later 몇 달 뒤에 한 번 나오는 줄. alone 은 아이가 기숙사에 있는 주에도 말이 되는 줄이다
//   동물 줄 { kind, t, age:[동물 나이, 달], with:[같이 산 달], st, alone, months, if, dorm, apart }
//     dorm 은 아이가 기숙사에 있을 때만, apart 는 {짝}과 따로 살 때만 나온다
// 아픈 큰일(따돌림, 할머니 병)에서 나온 물건은 만들지 않는다. 동물이 죽는 줄도 쓰지 않는다. 늙어 가는 데까지만 적는다.
const { thingList, petKinds, petLines, storiesPet } = (() => {
  const E = [0],
    M = [1],
    H = [2],
    pair = (s) => !on(s, 'separate'),
    likes = (n) => (s) => mainTrack(s) === n,
    calm = (s) => !shunned(s)
  const thingList = [
    // ── 이야기에서 고른 것 ──
    {
      id: 'umbrellaprize', name: '우산상', at: ['wall', 'shelf'], from: ['a-graduation:*'],
      // 둘째는 연필상을 받는다. 우산상은 첫째 것이다.
      if: (s) => !elderKid(s),
      got: '{아이}이/가 초등학교 졸업식에서 받은 상장이다. 비 오는 날 우산을 제일 많이 빌려주고 제일 많이 잃어버렸다고 적혀 있다.',
      later: { after: 20, place: 'room', who: 'child', face: 'startled', run: 'walk', emote: '땀', t: '우산이 또 없어졌다. {아이}이/가 방에 붙은 우산상을 가리키면서 자기는 상 받은 대로 하는 거라고 했다.' },
    },
    {
      id: 'console', name: '게임기', at: ['coffee', 'shelf', 'case'], from: ['a-console:0!', 'a-console:1'],
      got: '{짝}이/가 회사 경품이라며 안고 온 게임기다. 알고 보니 6개월 할부로 산 42만 원짜리였다.',
      later: { after: 22, place: 'living', who: 'family', face: 'cheer', run: 'cheer', emote: '!', if: pair, t: '셋이 오랜만에 게임기를 켰다. 이제 {아이}이/가 봐주면서 하는데도 내가 진다. {짝}은/는 할부 다 갚은 지가 언젠데 아직 재밌단다.' },
    },
    {
      id: 'scope', name: '휴지심 망원경', at: ['sill', 'shelf'], from: ['a-materials:2'],
      got: '휴지심을 한 개만 들려 보냈더니 {아이}이/가 미술 시간에 만들어 온 망원경이다. 다른 애들은 다섯 개로 로켓을 만들었다.',
      later: { after: 26, place: 'room', who: 'child', face: 'giggle', run: 'rest', t: '{아이}이/가 창틀에 있던 휴지심 망원경으로 나를 봤다. 버릴까 물었더니 달이 보인다며 도로 올려놨다.' },
    },
    {
      id: 'tooth', name: '젖니 상자', at: ['case', 'coffee'], from: ['a-tooth:0', 'a-tooth:2'],
      got: { 'a-tooth:0': '{아이}이/가 마지막으로 뺀 젖니를 반지 상자에 넣어 뒀다. 실로 뽑으려다 실만 빠지고 제 손으로 뺐다.', 'a-tooth:2': '{아이}의 첫 젖니가 든 반지 상자다. 여섯 살 봄에 빠졌다. 서랍 안쪽에 있던 걸 {아이}이/가 다시 보고 싶대서 꺼내 놨다.' },
      later: { after: 40, alone: true, place: 'living', who: 'me', face: 'home', run: 'rest', t: '책장을 닦다가 {아이} 젖니가 든 반지 상자를 열어 봤다. 쌀알만 하다. 지금은 신발 사러 가면 나보다 큰 걸 신는다.' },
    },
    {
      id: 'rose', name: '맥주잔에 꽂은 장미', at: ['dining', 'coffee'], from: ['a-search:0'],
      got: '아침에 내가 소리를 지른 날 {아이}이/가 4천 원을 주고 사 온 장미다. 꽃병이 없어서 맥주잔에 꽂았다.',
      later: { after: 14, alone: true, place: 'dinner', who: 'couple', face: 'home', run: 'talk', emote: '?', if: pair, t: '{짝}이/가 손님 온다고 맥주잔을 찾는데 하나가 모자란다. {아이}이/가 사 온 장미가 말라서 그 잔에 꽂혀 있다. 나는 머그컵을 꺼내 줬다.' },
    },
    {
      id: 'album', name: '똑같은 앨범', at: ['shelf', 'desk'], from: ['a-album:*'],
      got: '{아이}이/가 사진 카드를 모으려고 똑같은 아이돌 앨범을 여섯 장 샀다. 모아 둔 용돈 9만 원이 다 들었고 CD는 한 번도 안 틀었다.',
      later: { after: 30, place: 'room', who: 'child', face: 'sleepy', run: 'write', t: '{아이}이/가 앨범 여섯 장을 묶어서 책받침으로 쓰고 있다. 이제 그 가수는 안 좋아하냐고 물으니 좋아하는데 잠깐 쉬는 거란다.' },
    },
    {
      id: 'letter', name: '3년 걸려 온 편지', at: ['hook', 'desk'], from: ['b-capsule:*'],
      got: '{아이}이/가 초등학교 5학년 때 제 앞으로 쓴 편지다. 그때 담임 선생님이 3년 만에 부쳐 주셨다.',
      later: { after: 24, place: 'desk', who: 'child', face: 'giggle', run: 'rest', t: '{아이}이/가 5학년 때 쓴 편지를 다시 읽더니 글씨는 그때가 나았다고 한다. 아무리 봐도 지금이 더 삐뚤다.' },
    },
    {
      id: 'swapdiary', name: '둘이 쓰는 일기장', at: ['bed', 'desk'], from: ['b-diary:2'],
      got: '{아이} 일기장에 안 읽었다고 한 줄 써 놨더니 답이 왔다. 그 뒤로 얼굴 보고 하기 어려운 말은 여기에 적는다.',
      later: { after: 10, place: 'room', who: 'me', face: 'home', run: 'write', emote: '♪', fx: '신뢰+1', t: '일기장에 오늘 도시락 어땠냐고 적어 놨더니 ‘콩 빼고’라고 답이 와 있다. 말로 물었으면 “몰라” 했을 거다.' },
    },
    {
      id: 'flowers', name: '말린 졸업 꽃다발', at: ['sill', 'shelf'], from: ['c-grad:0'],
      got: '{아이} 중학교 졸업식에 4만 5천 원을 주고 산 꽃다발이다. {아이}은/는 사진 몇 장만 찍고 나한테 맡겼다.',
      later: { after: 12, alone: true, place: 'room', who: 'meOnly', face: 'home', run: 'rest', t: '{아이} 방 창틀을 닦다가 중학교 졸업 꽃다발을 건드렸더니 마른 잎이 우수수 떨어졌다. 리본은 아직 멀쩡해서 그대로 뒀다.' },
    },
    {
      id: 'laptop', name: '노트북', at: ['desk', 'bed'], from: ['u-mine:0'],
      got: '대학 통장에서 89만 원을 꺼내 사 준 노트북이다. 대학 가서 살 걸 미리 산 거라고 {아이}이랑/랑 약속했다.',
      later: { after: 20, place: 'desk', who: 'child', face: 'focus', run: 'write', t: '노트북 자판에서 ㅅ이 빠졌다. {아이}은/는 그것만 피해서 글을 쓴다고 한다. 보낸 카톡을 보니 정말 ㅅ이 하나도 없다.' },
    },
    {
      id: 'ticketbox', name: '영화표 상자', at: ['case', 'coffee'], from: ['b-trash:1'],
      got: '내가 스무 살 때부터 모은 영화표다. 내가 {아이} 컵 홀더를 버린 며칠 뒤에 재활용 통 옆에 나와 있어서 도로 들고 왔다.',
      later: { after: 14, alone: true, place: 'living', who: 'couple', face: 'giggle', run: 'talk', emote: '♥', if: pair, fx: '부부+2', t: '{짝}이/가 영화표 상자를 뒤지다가 우리가 처음 같이 본 영화표를 찾았다. 제목은 나왔는데 무슨 내용이었는지는 둘 다 모른다.' },
    },
    {
      id: 'cupholder', name: '종이 컵 홀더', at: ['desk', 'shelf'], from: ['b-trash:0', 'b-trash:2'],
      got: '{아이}이/가 좋아하는 가수 생일 카페에서 받아 온 컵 홀더다. 쓰레기인 줄 알고 버렸다가 내가 다시 구해 왔다.',
      later: { after: 18, place: 'room', who: 'child', face: 'home', run: 'write', t: '{아이}이/가 그 컵 홀더에 샤프심이랑 클립을 담아 쓴다. 커피 자국까지 그대로다. 나는 이제 이 방에서 아무것도 안 버린다.' },
    },
    {
      id: 'pen', name: '노란 볼펜', at: ['desk', 'shelf'], from: ['f-autopay:1'],
      got: '{짝}이/가 {아이} 책상에 놓고 나온 볼펜이다. 그날 운세에 {아이} 행운의 색이 노란색이라고 나왔다.',
      later: { after: 9, place: 'desk', who: 'child', face: 'uneasy', run: 'write', emote: '땀', if: pair, t: '{아이}이/가 노란 볼펜이 다 닳았다고 버리려는데 {짝}이/가 심만 갈아 왔다. {아이} 행운의 색이라고 나온 걸 아직도 믿는다.' },
    },
    {
      id: 'petal', name: '벚꽃 한 장', at: ['desk', 'hook'], from: ['d-cherry:2'],
      got: '고3 봄에 {아이}이/가 달리는 차 창밖으로 손을 뻗어 잡은 꽃잎이다. 잡으면 대학에 붙는다고 했다.',
      later: { after: 5, place: 'desk', who: 'child', face: 'focus', run: 'write', t: '{아이} 책상에 벚꽃 한 장이 투명 테이프로 붙어 있다. 색은 다 바랬다. 문제집을 바꿀 때마다 떼지도 않고 피해서 놓는다.' },
    },
    {
      id: 'picdiary', name: '여덟 살 그림일기', at: ['shelf', 'bed'], from: ['d-cleanup:0'],
      got: '시험 전날 밤에 방을 치우다 침대 밑에서 나왔다. 여덟 살 {아이}의 꿈은 버스였다. 기사도 아니고 버스였다.',
      later: { after: 6, place: 'wayHome', who: 'child', face: 'giggle', run: 'walk', emote: '♪', t: '버스를 기다리다가 {아이}이/가 “나 저거 되려고 했잖아” 하고 웃었다. 여덟 살 때 그림일기에 장래 희망이 버스라고 적혀 있다.' },
    },
    {
      id: 'shoes', name: '새벽 러닝화', at: ['floor', 'shelf'], from: ['d-run:0', 'd-run:1'],
      got: '{아이}이/가 새벽에 뛰겠다고 해서 산 러닝화다. 며칠이나 갈까 했는데 {아이}은/는 비 오는 날만 빼고 나갔다.',
      later: { after: 5, place: 'door', who: 'child', face: 'cheer', run: 'walk', emote: '♪', fx: '체력+1', t: '{아이} 러닝화 뒤축이 벌써 다 닳았다. 새벽에 나가는 소리에 나도 깨서, 온 김에 현관에서 물 한 컵을 들려 보낸다.' },
    },
    {
      id: 'goggles', name: '물안경', at: ['hook', 'shelf'], from: ['o-swim:*'],
      got: {
        'o-swim:*': (s) => {
          const r = matches.of(s, 'swim')
          return !r || r.out
            ? '{아이}이/가 수영 대회에 쓰고 나간 물안경이다. 천장만 보고 배영을 하다가 옆 레인으로 들어가서 실격됐다.'
            : `{아이}이/가 구청 수영 대회에 쓰고 나간 물안경이다. 배영 50미터에서 ${r.place}등을 했다.${r.place < 4 ? ` ${['', '금', '은', '동'][r.place]}메달도 같이 걸어 뒀다.` : ` ${r.time.toFixed(1)}초다.`}`
        },
      },
      later: { after: 18, place: 'room', who: 'child', face: 'giggle', run: 'rest', t: (s) => {
        const r = matches.of(s, 'swim')
        return '방 벽에 걸린 물안경을 보고 놀러 온 친구가 대회도 나갔냐고 물었다. ' + (!r || r.out ? '{아이}은/는 끝까지 갔다고만 하고 실격 얘기는 뺐다.' : r.place < 4 ? '{아이}은/는 별거 아니라면서 메달을 꺼내 왔다.' : `{아이}은/는 ${r.place}등이었다고 했다. 여섯 명이 나갔다는 얘기는 안 했다.`)
      } },
    },
    {
      id: 'guitar', name: '중고 기타', at: ['lean'], from: ['o-band:*'],
      got: '{아이}이/가 밴드를 한다고 해서 산 중고 기타다. 첫 공연 날까지 할 줄 아는 곡이 하나였다.',
      later: { after: 12, place: 'room', who: 'child', face: 'focus', run: 'rest', emote: '♪', fx: '표현+1', t: '{아이}이/가 기타 줄이 끊어져서 세 줄로만 친다. 듣다 보니 무슨 노래인지는 알겠다. 줄은 토요일에 사러 가기로 했다.' },
    },
    {
      id: 'sash', name: '회장 후보 어깨띠', at: ['wall', 'hook'], from: ['o-vote-win:*', 'o-vote-lose:*'],
      got: {
        'o-vote-win:*': '전교 회장 선거에 두르고 나간 어깨띠다. ‘화장실에 휴지가 안 떨어지게’ 하겠다고 하고 {아이}이/가 됐다.',
        'o-vote-lose:*': (s) => {
          const r = matches.of(s, 'vote')
          return `전교 회장 선거에 두르고 나간 어깨띠다. {아이}은/는 ${r ? matches.many(r.gap) : '열아홉'} 표 차이로 졌다. 이긴 애 공약은 급식에 치킨이었다.`
        },
      },
      later: { after: 16, place: 'store', who: 'child', face: 'giggle', run: 'walk', t: '마트에서 휴지를 고르는데 {아이}이/가 제일 싼 걸 집었다. 전교 회장 나갈 때 값을 다 외웠다고 한다.' },
    },
    {
      id: 'stampbook', name: '자전거 길 수첩', at: ['shelf', 'case'], from: ['o-ride:*'],
      got: '{아이}과/와 주말마다 강을 따라 자전거를 타면서 도장을 받은 수첩이다. 내가 “이따 찍자” 하고 지나치는 바람에 끝까지 갔을 때 도장이 하나 모자랐다.',
      later: { after: 14, place: 'living', who: 'me', face: 'giggle', run: 'rest', fx: '신뢰+1', t: '{아이}이/가 자전거 길 수첩을 펴 놓고 내년에는 어느 강으로 갈 거냐고 물었다. 나는 벌써 무릎이 시큰하다.' },
    },
    {
      id: 'eraser', name: '반쪽 지우개', at: ['desk', 'shelf'], from: ['l-eraser-half:*!'],
      got: '6학년 때 짝꿍 {그애}이/가 자기 지우개를 칼로 잘라서 준 반쪽이다. {아이}은/는 새 지우개를 두고 이것만 썼다.',
      later: { after: 11, place: 'room', who: 'child', face: 'shy', run: 'rest', emote: '...', t: '{아이} 서랍을 열었더니 반쪽 지우개가 작은 비닐에 들어 있다. 쓰지는 않나 보다. 나는 못 본 걸로 하고 닫았다.' },
    },
    {
      id: 'bankbook', name: '세뱃돈 통장', at: ['shelf', 'desk'], from: ['a-newyear:0'],
      got: '맡아 준 세뱃돈 61만 원을 돌려주면서 만든 {아이} 통장이다. {아이}은/는 급하면 빌려줄 테니 말하라고 했다.',
      later: { after: 13, place: 'kitchen', who: 'me', face: 'giggle', run: 'talk', emote: '돈', t: '장 보러 나가는데 지갑이 비어서 {아이}한테 만 원을 빌렸다. 제 통장 맨 뒷장에 날짜랑 내 이름을 적어 놨다. 이자는 없단다.' },
    },
    {
      id: 'ticket', name: '수능 수험표', at: ['wall', 'desk'], from: ['e-ticket:*!'],
      got: '{아이}이/가 수능 날 뒷면에 답을 적어 온 수험표다. 미용실이랑 영화관에서 할인받는 데 다 쓰고 여기 붙여 놨다.',
    },
    {
      id: 'thermos', name: '토끼 보온통', at: ['dining', 'coffee'], from: ['e-eve:2'],
      got: '{아이}이/가 초등학교 때 쓰던 보온통이다. 수능 전날 새 보온통 뚜껑이 안 열려서 이걸 다시 꺼냈다.',
    },
    {
      id: 'bigbike', name: '큰 자전거', at: ['glass'], from: ['w-bike-knee:1', 'g-ride:2'],
      got: { 'w-bike-knee:1': '{아이}이/가 넘어져서 무릎이 까진 뒤에 25만 원 주고 새로 사 준 자전거다. 앞뒤로 브레이크가 다 달렸다.', 'g-ride:2': '{아이}이/가 7시 버스를 자꾸 놓쳐서 산 중고 자전거다. 18만 원을 줬다.' },
      later: { after: 7, place: 'door', who: 'child', face: 'home', run: 'walk', t: '자전거 바퀴에 바람이 없다고 {아이}이/가 아침부터 펌프를 찾았다. 셋이 베란다를 다 뒤져서 찾고 보니 펌프에도 먼지가 가득하다.' },
    },
    // ── 여름방학과 가을 무대, 고등학교 원서 ──
    {
      id: 'nametag', name: '영어 캠프 이름표', at: ['hook', 'shelf'], from: ['trip:1'],
      got: '여름 영어 캠프에서 {아이}이/가 달고 다닌 이름표다. 원어민 선생님이 부르기 쉽게 영어 이름을 따로 지어 줬다.',
      come: { place: 'door', who: 'child', face: 'giggle', run: 'walk', t: '여름에 영어 캠프에 들고 간 가방을 치우는데 이름표가 그대로 달려 있다. 원어민 선생님이 영어 이름을 따로 지어 줬다고 한다. {아이} 방에 걸어 두기로 했다.' },
      later: { after: 8, place: 'kitchen', who: 'child', face: 'giggle', run: 'talk', t: '저녁 먹으라고 {아이}을/를 영어 캠프 이름으로 불러 봤다. 바로 나왔다. 내일은 안 통할 거라고 한다.' },
    },
    {
      id: 'postcard', name: '바다 건너온 엽서', at: ['wall', 'hook'], from: ['trip:3'],
      got: '어학연수를 간 {아이}이/가 집으로 보낸 엽서다. {아이}이/가 집에 오고 몇 주 뒤에야 도착했다.',
      come: { place: 'door', who: 'child', face: 'startled', run: 'rest', emote: '!', t: '어학연수 간 {아이}이/가 보낸 엽서가 이제야 왔다. {아이}은/는 방학이 끝나기 전에 벌써 집에 왔다. 제가 쓴 엽서를 제가 받아서 벽에 붙였다.' },
      later: { after: 15, alone: true, place: 'room', who: 'meOnly', face: 'home', run: 'rest', t: '{아이} 방에 붙은 어학연수 엽서를 다시 읽었다. 라면이 제일 맛있다는 말밖에 없다. 640만 원짜리 엽서다.' },
    },
    {
      id: 'shells', name: '조개껍데기 병', at: ['sill', 'case'], from: ['trip:4'],
      got: '여름에 셋이 간 바다에서 {아이}이/가 주워 온 조개껍데기다. 차 뒷자리에 모래도 한 줌 딸려 왔다.',
      come: { place: 'house:7', who: 'family', face: 'home', run: 'rest', t: '여름에 바다에서 입은 바지를 이제야 빠는데 {아이} 주머니마다 조개껍데기가 나온다. 세탁기를 돌리기 전에 찾아서 다행이다. 빈 잼 병에 담아 창가에 뒀다.' },
      later: { after: 9, place: 'room', who: 'child', face: 'home', run: 'rest', t: '{아이}이/가 조개껍데기 병 뚜껑을 열더니 아직 바다 냄새가 난다고 했다. 맡아 보니 비린내다. 뚜껑을 꽉 닫아 놨다.' },
    },
    {
      id: 'quilt', name: '할머니 댁 이불', at: ['bed'], from: ['trip:5'],
      got: '여름에 할머니 댁에서 일주일을 자고 온 {아이}한테 할머니가 보내 주신 이불이다. 그 더위에 {아이}을/를 세 겹이나 덮어 주셨다고 한다.',
      come: { place: 'room', who: 'child', face: 'home', run: 'rest', t: '할머니가 택배로 이불을 한 채 보내셨다. 여름에 그 더위에도 {아이}한테 세 겹씩 덮어 주시던 이불이다. 겨울에 덮으라고 하신다.' },
      later: { after: 6, place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', t: '{아이}이/가 새 이불을 놔두고 할머니 댁 이불을 덮고 잔다. 꽃무늬가 촌스럽다더니 이게 제일 따뜻하단다.' },
    },
    {
      id: 'readcard', name: '여름 독서 도장판', at: ['wall', 'hook'], from: ['trip:6'],
      got: '여름방학에 {아이}이/가 동네 도서관에서 받은 도장판이다. 열여섯 칸을 다 채웠는데 거의 다 만화책이다.',
      come: { place: 'library', who: 'child', face: 'proud', run: 'walk', emote: '♪', t: '{아이}이/가 동네 도서관에서 여름 내내 받은 독서 도장판 열여섯 칸을 다 채워 왔다. 책 이름을 보니 거의 다 만화다. 그래도 벽에 붙여 줬다.' },
      later: { after: 10, place: 'library', who: 'child', face: 'home', run: 'walk', fx: '국어+0.3', t: '도서관에 갔더니 사서 선생님이 {아이}을/를 알아보셨다. 방학에 만화책을 다 읽고 간 애라고 한다. 이번에는 소설책을 한 권 빌렸다.' },
    },
    {
      id: 'stageprize', name: '무대에서 받은 상장', at: ['wall', 'case'], from: ['stage:win'],
      got: '{아이}이/가 학교 가을 무대에서 받은 상장이다. 나는 맨 뒤에 서서 손바닥이 아플 만큼 박수를 쳤다.',
      come: { place: 'room', who: 'child', face: 'proud', run: 'cheer', emote: '반짝', t: '{아이}이/가 가을 무대에서 받은 상장을 어디에 붙일지 방을 세 바퀴 돌면서 골랐다. 결국 침대에 누우면 보이는 데다 붙였다.' },
      later: { after: 11, place: 'living', who: 'grandma', face: 'cheer', run: 'talk', emote: '♪', t: '할머니가 오셔서 {아이} 상장을 소리 내어 읽으셨다. 끝까지 다 읽고 나서 “그래서 이게 몇 등이냐” 하고 물으셨다.' },
    },
    {
      id: 'passletter', name: '고등학교 합격 통지서', at: ['wall', 'shelf'], from: ['high:won'],
      got: '{붙은학교}에서 온 합격 통지서다. {아이}이/가 직접 뽑아서 벽에 붙였다.',
      come: { place: 'room', who: 'child', face: 'proud', run: 'rest', emote: '반짝', t: '{붙은학교} 합격 통지서가 왔다. {아이}이/가 안 접히게 두 손으로 들고 가서 방 벽에 붙였다. 테이프를 네 귀퉁이에 두 겹씩 붙였다.' },
      later: { after: 13, alone: true, place: 'room', who: 'meOnly', face: 'home', run: 'rest', t: '{아이} 방에 붙은 고등학교 합격 통지서 모서리가 말려 올라가서 테이프를 새로 붙였다. 붙던 날 셋이 소리 지른 게 1년도 더 됐다.' },
    },
    {
      id: 'faillet', name: '떨어진 학교의 안내문', at: ['desk', 'shelf'], from: ['high:lost'],
      got: '{떨어진학교} 입학 안내문이다. {아이}이/가 떨어지고도 안 버리고 책상에 꽂아 놨다.',
      come: { place: 'desk', who: 'child', face: 'quiet', run: 'write', emote: '...', t: '떨어진 {떨어진학교} 안내문을 내가 치우려고 했더니 {아이}이/가 두라고 했다. 책상 책꽂이 맨 끝에 꽂아 놨다.' },
      later: { after: 11, place: 'desk', who: 'child', face: 'home', run: 'write', emote: '!', fx: '의욕+2', t: '떨어진 학교 안내문이 {아이} 수학 노트 받침이 돼 있다. 버릴까 물었더니 대학 붙으면 자기가 버리겠다고 한다.' },
    },
    // ── 고르지 않아도 살다 보면 생기는 것 ──
    {
      id: 'carnation', name: '색종이 카네이션', at: ['case', 'dining'],
      got: '초등학교 5학년 어버이날에 {아이}이/가 접어 준 카네이션이다. 풀이 덜 말라서 종일 옷에 붙어 있었다.',
      come: { from: '초5-5', to: '초5-5', odds: 0.7, place: 'dinner', who: 'me', face: 'proud', run: 'cheer', emote: '♥', fx: '신뢰+1', t: '어버이날이라고 {아이}이/가 색종이 카네이션을 달아 줬다. 풀이 덜 말라서 떼려고 하니 옷에서 안 떨어진다. 책장에 올려 두기로 했다.' },
      later: { after: 36, alone: true, place: 'living', who: 'me', face: 'home', run: 'rest', t: '책장에 있는 색종이 카네이션이 분홍색이 됐다. 처음에는 빨간색이었다. 요즘 어버이날에는 카톡 하나가 온다.' },
    },
    {
      id: 'tomato', name: '방울토마토 화분', at: ['pot', 'sill'],
      got: '과학 시간에 심은 방울토마토를 {아이}이/가 버스에 태워 집까지 들고 왔다. 물은 {아이}이/가 주기로 했는데 요일마다 다른 사람이 준다.',
      come: { from: '초5-6', to: '초5-9', odds: 0.6, place: 'door', who: 'child', face: 'cheer', run: 'walk', emote: '♪', t: '{아이}이/가 과학 시간에 심은 방울토마토를 들고 왔다. 버스에서 흙을 반쯤 쏟았다는데 줄기는 멀쩡하다. 유리문 앞에 두기로 했다.' },
      later: { after: 13, place: 'house:7', who: 'family', face: 'giggle', run: 'rest', if: pair, t: '올해는 방울토마토가 열한 개 열렸다. 셋이 나눠 먹고 하나가 남아서 가위바위보를 했다. 가위바위보는 {짝}이/가 이겼다.' },
    },
    {
      id: 'bike', name: '생일에 받은 자전거', at: ['glass'],
      got: '{아이} 생일에 할머니가 사 주신 자전거다. 금방 크니까 큰 걸로 샀다고 하셔서 처음 한 해는 발끝만 겨우 닿았다.',
      come: { from: '초5-10', to: '초6-10', months: [10], odds: 0.5, place: 'street', who: 'grandma', face: 'cheer', run: 'ride', emote: '!', light: 'day', fx: '의욕+2', t: '{아이} 생일에 할머니가 자전거를 사 오셨다. 금방 큰다고 큰 걸로 고르셔서 발끝만 닿는다. {아이}은/는 저녁까지 안 들어왔다.' },
      later: { after: 26, place: 'street', who: 'child', face: 'home', run: 'ride', light: 'day', t: '생일에 받은 자전거가 이제 {아이}한테 작다. 안장을 끝까지 올려도 무릎이 핸들에 닿는다. 그래도 편의점에는 그걸 타고 간다.' },
    },
    {
      id: 'keyring', name: '열쇠고리', at: ['hook', 'shelf'],
      got: '전학 간 옆자리 짝이 마지막 날 {아이}한테 주고 간 열쇠고리다. 둘이 하나씩 나눠 가졌다.',
      come: { from: '초6-5', to: '중1-12', odds: 0.45, if: calm, place: 'wayHome', who: 'child', face: 'quiet', run: 'walk', emote: '...', light: 'dusk', t: '{아이} 옆자리에 앉던 애가 오늘 전학을 갔다. 똑같은 열쇠고리를 하나씩 나눠 가졌다고 한다. {아이}은/는 저녁 내내 그걸 만졌다.' },
      later: { after: 21, place: 'room', who: 'child', face: 'cheer', run: 'phone', emote: '♪', fx: '친구+1', t: '전학 간 짝한테서 {아이}한테 사진이 왔다. 똑같은 열쇠고리가 다 벗겨져서 고리만 남았다. {아이} 것은 방에 걸려 있어서 새것 같다.' },
    },
    {
      id: 'novel', name: '소설 공책', at: ['shelf', 'desk'],
      got: '{아이}이/가 쓰다 만 소설 공책이다. 주인공이 3화에서 죽었다가 5화에 멀쩡하게 나온다.',
      come: { from: '초5-11', to: '초6-9', odds: 0.9, if: likes(0), place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '♪', fx: '국어+0.3', t: '{아이}이/가 쓰는 소설을 읽어 봤다. 3화에서 죽은 주인공이 5화에 나온다. 물어보니 인기가 많아서 살렸단다.' },
      later: { after: 38, place: 'room', who: 'child', face: 'shy', run: 'rest', t: '초등학교 때 쓴 소설 공책을 읽어 줬더니 {아이}이/가 이불을 뒤집어썼다. 그래 놓고 다음 권은 어디 있냐고 물었다.' },
    },
    {
      id: 'robot', name: '앞으로만 가는 로봇', at: ['shelf', 'floor'],
      got: '{아이}이/가 상자랑 모터로 만든 로봇이다. 앞으로만 가서 소파 밑에 들어가면 사람이 꺼내 줘야 한다.',
      come: { from: '초5-11', to: '초6-9', odds: 0.9, if: likes(1), place: 'living', who: 'child', face: 'proud', run: 'cheer', emote: '!', fx: '과학+0.3', t: '{아이}이/가 만든 로봇이 처음으로 움직였다. 앞으로만 가서 소파 밑으로 들어갔다. 막대기로 꺼내 주면 또 들어간다.' },
      later: { after: 38, place: 'room', who: 'child', face: 'focus', run: 'write', fx: '과학+0.3', t: '{아이}이/가 초등학교 때 만든 로봇을 뜯어서 고쳤다. 이제 뒤로도 간다. 벽에 부딪히면 돌아 나온다.' },
    },
    {
      id: 'shellbox', name: '매미 허물 상자', at: ['shelf', 'sill'],
      got: '{아이}이/가 동네 나무마다 돌면서 모은 매미 허물 서른한 개다. 날짜랑 나무 이름을 다 적어 놨다.',
      come: { from: '초5-7', to: '초6-8', months: [7, 8], odds: 0.95, if: likes(2), place: 'room', who: 'child', face: 'cheer', run: 'write', emote: '!', fx: '과학+0.3', t: '{아이} 방에서 바스락 소리가 나는 상자를 열었다가 소리를 질렀다. 매미 허물이 서른한 개다. 날짜도 다 적어 놨으니 버리지 말라고 한다.' },
      later: { after: 34, place: 'room', who: 'me', face: 'startled', run: 'rest', t: '{아이} 책장을 정리하다가 매미 허물 상자를 또 열었다. 볼 때마다 놀란다. {아이}은/는 이제 뚜껑에 ‘{나} 주의’라고 써 놨다.' },
    },
    {
      id: 'comic', name: '만화 공책', at: ['shelf', 'desk'],
      got: '{아이}이/가 그린 만화 공책이다. 악당이 잔소리를 하면서 나온다. 누구를 보고 그렸는지는 안 물어봤다.',
      come: { from: '초5-11', to: '초6-9', odds: 0.9, if: likes(3), place: 'desk', who: 'child', face: 'giggle', run: 'write', emote: '♪', fx: '표현+0.3', t: '{아이}이/가 그린 만화를 보여 줬다. 악당이 “씻었어? 숙제는?” 하면서 쫓아온다. 앞치마도 내 거랑 똑같다.' },
      later: { after: 38, place: 'room', who: 'child', face: 'proud', run: 'write', t: '초등학교 때 만화 공책을 꺼내 보던 {아이}이/가 악당 얼굴을 다시 그려 봤다. 이번에는 정말 나랑 닮아서 할 말이 없다.' },
    },
    {
      id: 'familyphoto', name: '사진관 가족사진', at: ['case', 'coffee'],
      got: '{아이} 중학교 교복을 찾은 날 동네 사진관에서 셋이 찍었다. 노란 모자는 {아이}이/가 사진관 소품 통에서 꺼내 썼다. 여섯 장을 찍었는데 셋 다 눈을 뜬 건 이거 하나다.',
      come: { from: '초6-2', to: '초6-2', odds: 0.6, if: pair, place: 'street', who: 'family', face: 'cheer', run: 'rest', light: 'day', fx: '부부+1 신뢰+1', t: '{아이} 중학교 교복을 찾은 김에 사진관에서 셋이 사진을 찍었다. 여섯 장 가운데 셋 다 눈을 뜬 건 한 장이다. 그걸로 뽑았다.' },
      later: { after: 34, alone: true, place: 'living', who: 'me', face: 'home', run: 'rest', t: '중학교 교복을 입고 찍은 가족사진을 닦았다. 사진 속 {아이}은/는 소매가 손등까지 내려온다. 그 교복은 두 해도 못 입고 작아졌다.' },
    },
    {
      id: 'doll', name: '뽑기 인형', at: ['bed', 'shelf'],
      got: '{짝}이/가 퇴근길에 뽑기 기계에 1만 4천 원을 넣고 뽑아 온 인형이다. {아이}은/는 이걸 왜 뽑았냐면서 데려가 재웠다.',
      come: { from: '중1-4', to: '중2-6', odds: 0.45, if: pair, place: 'door', who: 'partner', face: 'proud', run: 'walk', emote: '땀', fx: '짝신뢰+2', t: '{짝}이/가 술도 안 마시고 곰 인형을 안고 들어왔다. 뽑기에 1만 4천 원을 썼단다. {아이}은/는 유치하다면서 제 침대에 올려놨다.' },
      later: { after: 24, place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', t: '{아이}이/가 뽑기 인형을 베고 잔다. 하도 베서 얼굴이 납작해졌다. 빨아 준다고 하니까 냄새가 바뀐다고 안 된단다.' },
    },
    {
      id: 'mug', name: '떨이로 산 머그컵', at: ['coffee', 'dining'],
      got: '{아이}이/가 제 용돈 3천 원으로 사 온 머그컵이다. 무슨 날도 아닌데 왜 샀냐고 물으니 떨이였다고 했다.',
      come: { from: '중1-6', to: '중3-10', odds: 0.5, place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1 짜증-1', t: '{아이}이/가 머그컵을 하나 쑥 내밀었다. 무슨 날이냐고 물으니 떨이라서 샀단다. 손잡이가 조금 비뚤어서 내 손에 딱 맞는다.' },
      later: { after: 20, alone: true, place: 'office', who: 'meOnly', face: 'home', run: 'write', t: '{아이}이/가 사 준 머그컵 손잡이가 떨어졌다. 회사에 접착제를 들고 가서 점심시간에 붙였다. 물은 안 새는데 뜨거운 건 못 담겠다.' },
    },
    {
      id: 'syrup', name: '할머니 매실청', at: ['dining', 'coffee'],
      got: '할머니가 담가서 보내신 매실청이다. 뚜껑에 100일 뒤에 열라고 써 붙이셨는데 {아이}이/가 40일 만에 열었다.',
      come: { from: '중1-6', to: '중3-7', months: [6, 7], odds: 0.5, place: 'kitchen', who: 'family', face: 'home', run: 'walk', if: pair, t: '할머니가 매실청을 한 통 담가 보내셨다. 100일 있다 열라고 써 놓으셨다. {아이}이/가 달력에 동그라미를 쳤는데 날짜가 40일 뒤다.' },
      later: { after: 11, alone: true, place: 'kitchen', who: 'couple', face: 'home', run: 'talk', if: pair, t: '{짝}이/가 배 아프다고 매실청을 두 숟갈 타 마셨다. 낫는 건지는 모르겠는데 이 집에서는 다들 배만 아프면 이 통부터 찾는다.' },
    },
    {
      id: 'lostumbrella', name: '주인 모를 우산', at: ['pot', 'lean'],
      got: '비 오는 날 {아이}이/가 빌려 온 우산이다. 누가 빌려줬는지 잊어버려서 아직 못 돌려줬다.',
      come: { from: '중1-6', to: '중3-9', months: [6, 7, 8, 9], odds: 0.45, place: 'door', who: 'child', face: 'startled', run: 'walk', emote: '?', light: 'rain', t: '{아이}이/가 남의 우산을 쓰고 왔다. 학교에서 누가 빌려줬다는데 누군지 기억이 안 난단다. 같은 반인 건 맞냐고 물으니 그것도 모르겠단다.' },
      later: { after: 16, place: 'door', who: 'child', face: 'giggle', run: 'walk', emote: '!', light: 'rain', t: '드디어 우산 주인을 찾았다. 1년 넘게 옆 반에 있던 애다. 돌려주려고 했더니 새로 샀다고 가지라고 했단다. 이제 진짜 우리 우산이다.' },
    },
    {
      id: 'fourcut', name: '네 컷 사진', at: ['hook', 'wall'],
      got: '{아이}과/와 {친구}이/가 시험 끝난 날 찍은 사진이다. 넷째 칸에서는 둘 다 가발을 거꾸로 썼다.',
      come: { from: '중2-5', to: '고1-12', odds: 0.6, if: calm, place: 'room', who: 'friend', face: 'giggle', run: 'cheer', emote: '♪', fx: '친구+1', t: '{아이}이/가 {친구}과/와 찍은 사진을 벽에 꽂았다. 가발을 거꾸로 쓰고 있어서 누가 누군지 모르겠다. 내가 가리킨 건 {친구}이었다.' },
      later: { after: 15, place: 'room', who: 'child', face: 'home', run: 'rest', t: '{아이}이/가 네 컷 사진이 바랬다고 해 안 드는 쪽으로 옮겨 꽂았다. 요즘은 바빠서 새로 찍으러 갈 시간이 없다고 한다.' },
    },
    {
      id: 'clock', name: '수능 시간표 시계', at: ['desk', 'shelf'],
      got: '고3 가을에 사 준 탁상시계다. {아이}은/는 수능이랑 똑같이 아침 8시 40분에 국어를 풀기 시작한다.',
      come: { from: '고3-8', to: '고3-10', odds: 0.75, place: 'desk', who: 'child', face: 'focus', run: 'write', fx: '집중+1', t: '{아이}이/가 바늘 달린 시계를 사 달라고 했다. 수능 시험장에 전자시계는 못 들고 간다고 한다. 똑딱 소리가 안 나는 걸로 골랐다.' },
    },
  ]

  // 데려올 때 나이(달)와 돈, 같이 살면 달라지는 것. 숫자는 engine/things.js 가 읽는다.
  //   cost 한 달 만 원, calm 아이의 스트레스, walk 부모의 짜증을 덜고 체력을 쓰는 만큼, old 늙었다고 말하는 나이(달), top 이 나이부터는 더 세지 않는다
  const petKinds = {
    cat: { word: '고양이', name: '진짜', from: { 'a-cat:0': '보호소 맨 끝 칸에서 데려온 회색 고양이다. 차에서 {짝}이/가 “진짜 데려가?”를 자꾸 물어서 이름이 진짜가 됐다.' }, born: 14, grown: 18, old: 96, cost: 6, calm: 3, walk: 0 },
    dog: { word: '강아지', name: '보리', from: { 't-dog:0': '할머니 옆집이 아파트로 이사 가면서 못 데려간 네 살짜리 개다. 보리차 색이라 그 집에서 부르던 이름이 보리다.' }, born: 50, grown: 12, old: 100, cost: 12, calm: 4, walk: 1 },
    turtle: { word: '거북이', name: '번개', from: { 't-turtle:0': '{아이}이/가 두 달을 졸라서 데려온 손바닥 반만 한 거북이다. 밥 먹을 때만 빨라서 번개라고 부른다.' }, born: 10, grown: 40, old: 999, cost: 2, calm: 1.5, walk: 0 },
    hamster: { word: '햄스터', name: '반장', from: { 't-hamster:0': '{친구}네 햄스터가 낳은 여덟 마리 가운데 한 마리다. 형제들을 밟고 제일 위에 올라가 있어서 이름이 반장이다.' }, born: 1, grown: 3, old: 20, cost: 2, calm: 1.5, walk: 0 },
  }
  const petLines = [
    // ── 고양이 진짜. 어릴 때와 큰 뒤의 줄은 feed.js 에도 있다 ──
    { kind: 'cat', alone: true, place: 'living', who: 'partner', face: 'sleepy', run: 'sleep', emote: 'zzz', if: pair, t: '고양이를 제일 반대했던 {짝}이/가 회사에서 오면 손보다 먼저 “진짜야” 하고 부른다. 진짜는 한 번도 안 나와 봤다.' },
    { kind: 'cat', place: 'desk', who: 'child', face: 'giggle', run: 'write', t: '진짜가 펴 놓은 문제집 위에 엎드려서 안 비킨다. {아이}이/가 고양이가 깔고 앉은 문제는 건너뛰고 풀었다. 하필 그게 제일 쉬운 거였다.' },
    { kind: 'cat', alone: true, place: 'clinic', who: 'me', face: 'uneasy', run: 'walk', emote: '돈', fx: '현금-5', t: '진짜 예방 주사를 맞히러 동물병원에 갔다. 5만 원이다. 가방에서 안 나오려고 버티는 걸 의사 선생님이 뒤집어서 꺼내셨다.' },
    { kind: 'cat', age: [54, 999], place: 'room', who: 'child', face: 'home', run: 'rest', t: '진짜가 살이 쪄서 책상에 한 번에 못 올라간다. 꼭 의자를 밟고 올라간다. {아이}이/가 의자를 책상 옆에 붙여 놓고 다닌다.' },
    { kind: 'cat', alone: true, st: H, dorm: true, place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', t: '{아이}이/가 기숙사에 간 뒤로 진짜가 빈방 문 앞에서 잔다. 사진을 찍어 보냈더니 {아이}이/가 왜 문을 닫아 놨냐고 화를 냈다. 열어 뒀다.' },
    { kind: 'cat', alone: true, apart: true, place: 'living', who: 'me', face: 'quiet', run: 'rest', t: '{짝}이/가 나가 산 뒤로 저녁 일곱 시만 되면 진짜가 현관에 가서 앉는다. {짝}이/가 들어오던 시간이다.' },
    { kind: 'cat', alone: true, age: [76, 999], place: 'clinic', who: 'me', face: 'home', run: 'talk', t: '동물병원에서 진짜가 사람으로 치면 나랑 비슷한 나이라고 한다. 사료를 나이 든 고양이용으로 바꿨다. 나는 아직 아무거나 먹는다.' },
    // ── 강아지 보리 ──
    { kind: 'dog', with: [0, 12], place: 'living', who: 'child', face: 'startled', run: 'rest', emote: '땀', t: '보리가 {아이} 실내화 한 짝을 다 뜯어 놨다. {아이}이/가 혼낸다고 앉혀 놨는데 보리가 하품을 해서 둘 다 웃어 버렸다.' },
    { kind: 'dog', with: [0, 14], alone: true, place: 'living', who: 'me', face: 'sleepy', run: 'walk', emote: '땀', fx: '체력-1', t: '새벽 네 시에 보리가 낑낑거려서 나가 보니 거실에 오줌을 싸 놨다. 아직 우리 집 화장실이 어딘지 모르나 보다. 닦고 나니 해가 떴다.' },
    { kind: 'dog', place: 'street', who: 'child', face: 'cheer', run: 'walk', emote: '♪', light: 'day', fx: '스트레스-1', t: '{아이}이/가 보리를 데리고 나가서 한 시간이 지나도 안 온다. 전화했더니 보리가 냄새 맡는 걸 기다려 주는 중이란다.' },
    { kind: 'dog', alone: true, place: 'street', who: 'couple', face: 'home', run: 'walk', light: 'dusk', if: pair, fx: '부부+2', t: '보리 산책을 {짝}과/와 둘이 나간다. 보리 얘기만 하면서 동네를 한 바퀴 돈다. 결혼하고 이렇게 자주 걷기는 처음이다.' },
    { kind: 'dog', alone: true, place: 'elevator', who: 'moms', face: 'giggle', run: 'talk', if: (s) => pair(s) && s.area !== 5, t: '엘리베이터에서 만난 사람들이 보리 이름은 다 안다. 나는 보리 {나}, {짝}은/는 보리 {다른부모}로 통한다. {아이} 이름은 아무도 모른다.' },
    { kind: 'dog', place: 'desk', who: 'child', face: 'focus', run: 'write', fx: '집중+1', t: '{아이}이/가 공부하면 보리가 발등을 베고 잔다. 깨울까 봐 {아이}이/가 화장실도 못 가고 두 시간을 앉아 있었다.' },
    { kind: 'dog', alone: true, place: 'clinic', who: 'me', face: 'uneasy', run: 'talk', emote: '돈', fx: '현금-5', t: '보리가 초콜릿 봉지를 물고 있어서 안고 동물병원으로 뛰었다. 봉지만 씹은 거라 멀쩡했다. 5만 원을 내고 나오는데 꼬리를 흔든다.' },
    { kind: 'dog', months: [12, 1, 2], place: 'street', who: 'child', face: 'home', run: 'walk', light: 'snow', t: '눈 오는 날 산책을 나갔다가 {아이}이/가 보리를 안고 들어왔다. 발이 시려서 안 걷더란다. 9킬로그램이라 {아이} 팔이 다 풀렸다.' },
    { kind: 'dog', alone: true, st: H, dorm: true, place: 'living', who: 'meOnly', face: 'home', run: 'phone', t: '{아이}이/가 기숙사에서 영상 통화를 걸어 놓고 보리만 바꿔 달라고 한다. 나하고는 14초, 보리하고는 6분 통화했다.' },
    { kind: 'dog', alone: true, apart: true, place: 'street', who: 'meOnly', face: 'quiet', run: 'walk', light: 'dusk', t: '보리가 산책길에 {짝}과/와 비슷한 사람만 보면 줄을 당긴다. 가까이 가서 아닌 걸 알면 꼬리를 내린다.' },
    { kind: 'dog', age: [98, 999], place: 'street', who: 'child', face: 'home', run: 'walk', light: 'day', t: '보리가 산책길 계단 앞에서 멈춘다. {아이}이/가 말없이 안고 올라간다. 예전에는 보리가 먼저 올라가서 짖었다.' },
    { kind: 'dog', alone: true, age: [104, 999], place: 'living', who: 'me', face: 'home', run: 'rest', t: '보리 주둥이 털이 하얘졌다. 나도 염색한 지 한 달이 돼서 앞머리가 하얗다. {짝}이/가 둘이 닮았다고 사진을 찍었다.', if: pair },
    // ── 거북이 번개 ──
    { kind: 'turtle', place: 'living', who: 'child', face: 'giggle', run: 'rest', emote: '♪', t: '{아이}이/가 밥통만 들어도 번개가 물속에서 헤엄쳐 온다. 이름을 잘 지었다고 한다. 밥을 다 먹으면 다시 돌처럼 안 움직인다.' },
    { kind: 'turtle', alone: true, place: 'living', who: 'meOnly', face: 'home', run: 'rest', fx: '짜증-1', t: '저녁에 할 일을 두고 번개가 돌 위로 올라가는 걸 끝까지 봤다. 11분이 걸렸다. 다 올라가고 나서 설거지를 했다.' },
    { kind: 'turtle', alone: true, place: 'living', who: 'partner', face: 'uneasy', run: 'walk', emote: '땀', if: pair, fx: '짝체력-1', t: '번개 물 가는 날이다. {아이}이/가 하기로 했는데 {짝}이/가 바가지를 들고 있다. 물비린내 난다면서도 돌까지 닦아 줬다.' },
    { kind: 'turtle', place: 'living', who: 'family', face: 'startled', run: 'walk', emote: '!', t: '번개가 어항에서 없어졌다. 한 시간을 찾았는데 냉장고 밑에서 나왔다. 먼지를 뒤집어써서 {아이}이/가 칫솔로 씻겨 줬다.' },
    { kind: 'turtle', st: [1, 2, 3], place: 'living', who: 'child', face: 'quiet', run: 'rest', fx: '스트레스-1', if: (s) => !(year(s) === 4 && month(s) < 9), t: '시험을 망친 {아이}이/가 어항 앞에 앉아 있다. 번개가 목을 길게 빼고 {아이}을/를 본다. 둘이 삼십 분을 그러고 있었다.' },
    { kind: 'turtle', months: [12, 1, 2], alone: true, place: 'living', who: 'me', face: 'home', run: 'rest', t: '추워지니까 번개가 밥도 안 먹고 잠만 잔다. 놀라서 찾아봤더니 원래 그렇단다. 물 데우는 기계를 틀어 줬더니 눈을 떴다.' },
    { kind: 'turtle', alone: true, with: [10, 999], place: 'living', who: 'couple', face: 'giggle', run: 'talk', if: pair, t: '거북이는 30년도 산다고 한다. {아이}이/가 결혼할 때도 번개는 저러고 있을 거라고 했더니 {짝}이/가 그럼 자기가 업고 가겠단다.' },
    { kind: 'turtle', alone: true, st: H, dorm: true, place: 'living', who: 'meOnly', face: 'home', run: 'phone', t: '기숙사에 있는 {아이}이/가 번개 사진을 보내 달라고 해서 보냈다. 어제 것과 똑같은 사진 아니냐고 한다. 새로 찍은 거다.' },
    { kind: 'turtle', alone: true, apart: true, place: 'living', who: 'me', face: 'quiet', run: 'walk', t: '{짝}이/가 하던 번개 물갈이를 내가 했다. 바가지를 어디 뒀는지 몰라서 국그릇으로 퍼냈다. 한 시간이 걸렸다.' },
    // ── 햄스터 반장 ──
    { kind: 'hamster', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: '땀', t: '반장이 밤새 쳇바퀴를 돌려서 {아이}이/가 잠을 설쳤다. 쳇바퀴에 식용유를 한 방울 발랐더니 이제 조용한데 냄새가 고소하다.' },
    { kind: 'hamster', place: 'desk', who: 'child', face: 'giggle', run: 'write', fx: '집중+1', t: '새벽 한 시까지 안 자는 건 {아이}이랑/랑 반장뿐이다. {아이}은/는 반장이 자면 자기도 자겠다는데 반장은 아침에 잔다.' },
    { kind: 'hamster', place: 'room', who: 'family', face: 'startled', run: 'walk', emote: '!', if: pair, t: '반장이 우리 밖으로 나갔다. 셋이 손전등을 들고 바닥에 엎드렸는데 {아이} 후드 주머니에서 자고 있었다.' },
    { kind: 'hamster', alone: true, place: 'room', who: 'meOnly', face: 'giggle', run: 'rest', t: '반장이 볼에 해바라기씨를 몇 개나 넣나 세어 봤다. 열네 개까지 셌는데 나를 보더니 뒤로 돌아 버렸다.' },
    { kind: 'hamster', place: 'room', who: 'child', face: 'quiet', run: 'rest', fx: '스트레스-1', t: '모의고사를 본 날 {아이}이/가 반장한테 시험 얘기를 다 했다. 문틈으로 보니 반장은 해바라기씨를 까면서 끝까지 들어 줬다.' },
    { kind: 'hamster', alone: true, age: [16, 999], place: 'room', who: 'me', face: 'home', run: 'rest', t: '반장이 요즘은 쳇바퀴를 잘 안 돈다. {아이}이/가 씨를 까서 앞에 놔 준다. 다니기 편하라고 푹신한 톱밥을 더 깔아 줬다.' },
    { kind: 'hamster', alone: true, apart: true, place: 'room', who: 'me', face: 'home', run: 'rest', t: '따로 사는 {짝}이/가 전화해서 반장은 밥 먹었냐고 묻는다. 우리 밥은 안 묻는다. 우리도 먹었다고 말해 줬다.' },
  ]

  // 한 집은 많아야 한 마리를 만난다. 어느 집에 무엇이 올지는 homeThings.petFor 가 정한다. 고양이는 stories-a.js 의 a-cat 이다.
  const meets = (kind) => (s) => typeof homeThings !== 'undefined' && homeThings.petFor(s) === kind && !homeThings.petOf(s),
    lives = (kind, more = () => true) => (s) => typeof homeThings !== 'undefined' && homeThings.petOf(s)?.kind === kind && more(s)
  const storiesPet = [
    {
      id: 't-dog', from: '초5-7', to: '초6-11', if: (s) => pair(s) && meets('dog')(s), must: true,
      topic: '가족', place: 'grandma', who: 'family', face: 'cheer', alarm: 'talk', photo: true,
      title: '할머니 옆집에 남은 강아지',
      text: '할머니 옆집이 아파트로 이사를 가는데 네 살 된 강아지 보리는 못 데려간다고 한다. {아이}이/가 보리를 안고 마당에서 안 일어난다. “얘 갈 데가 없대. 우리가 데려가면 안 돼?”',
      pick: [
        {
          say: '“산책은 네가 시키는 거야” 하고 데려온다', mark: '돈', fx: '의욕+8 스트레스-5 현금-45 체력-5', flag: 'dog', next: 't-dog-walk:2', place: 'wayHome', face: 'cheer',
          then: '돌아오는 차에서 {아이}은/는 한 번도 안 움직였다. 보리가 무릎에서 자고 있어서다. 병원 검사에 집에 밥그릇까지 45만 원이 들었고, 첫날 밤에는 보리가 현관만 봐서 셋이 번갈아 거실에서 잤다.',
        },
        {
          say: '우리 집이 하루에 몇 시간 비는지 세어 본다', mark: '묻기', fx: '스스로+5 신뢰+2 의욕-5',
          then: '셋이 다 나가 있는 시간이 하루에 아홉 시간이었다. {아이}이/가 숫자를 보더니 보리를 할머니께 넘겨드렸다. “얘 아홉 시간 혼자 있으면 울 거야.” 돌아오는 차에서 {아이}이/가 조금 울었다.',
        },
        {
          say: '주말마다 할머니 댁에 보러 오자고 한다', mark: '함께', fx: '신뢰+3 스트레스-3 체력-6 현금-6',
          then: '보리는 할머니가 키우기로 하셨다. 네 주를 내리 할머니 댁에 갔더니 기름값도 들고 나는 토요일마다 뻗었다. {아이}이/가 가면 보리가 신발부터 물고 도망간다.',
        },
      ],
    },
    {
      id: 't-dog-walk', chain: true, if: lives('dog', pair),
      topic: '가족', place: 'door', who: 'family', face: 'sulky', alarm: 'talk', photo: true,
      title: '산책은 네가 시킨다며',
      text: '저녁 여덟 시, 보리가 목줄을 물고 현관에 앉아 있다. 산책은 {아이}이/가 시키기로 했는데 이번 주에는 하루 나갔다. 숙제가 많단다. {짝}은/는 소파에서 보리와 눈을 안 마주치려고 애쓴다.',
      pick: [
        {
          say: '셋이 가위바위보로 정한다', mark: '웃기', fx: '부부+4 스트레스-3 체력-4',
          then: '내가 4일을 내리 졌다. 보리도 이제 가위바위보를 하면 나한테 와서 앉는다. 다리는 아픈데 밤에 잠은 잘 온다. 5일째에는 {짝}이/가 불쌍하다고 같이 나와 줬다.',
        },
        {
          say: '{아이}이/가 약속한 대로 나가게 한다', mark: '규칙', fx: '스스로+7 신뢰-4 피로+3',
          then: '{아이}이/가 입을 내밀고 나갔다. 한 주를 그렇게 하더니 이제는 보리가 똥을 어디에 누는지까지 안다. 숙제는 산책하고 와서 하니까 열한 시가 넘어 끝난다.',
        },
        {
          say: '내가 새벽에 데리고 나간다', mark: '나서기', plain: true, fx: '체력+6 스트레스-2 짜증+6',
          then: '여섯 시에 나가니 개를 데리고 나온 사람이 이렇게 많은 줄 몰랐다. 걸으니 몸은 가벼워졌다. 그런데 아무도 고맙다는 말을 안 해서 아침마다 조금 화가 난다.',
        },
      ],
    },
    {
      id: 't-dog-slow', at: '고2-10', week: 2, must: true, if: lives('dog', (s) => pair(s) && !dormTerm(s)),
      topic: '가족', place: 'street', who: 'child', face: 'quiet', tone: 'listen', light: 'dusk', alarm: 'talk', photo: true,
      title: '보리 걸음이 느려졌다',
      text: '늘 돌던 산책길인데 보리가 절반에서 주저앉았다. 병원에서는 다리에 힘이 빠질 나이라고 한다. {아이}은/는 약값이 얼마냐고 물었다. “나 학원 하나 빼면 되잖아.” 약은 한 달에 8만 원이다.',
      pick: [
        {
          say: '“약값은 어른이 낼게. 너는 같이 걸어”', mark: '돈', fx: '신뢰+6 스트레스-3 현금-48',
          then: '여섯 달 치 약값 48만 원을 미리 냈다. {아이}은/는 날마다 저녁에 15분씩 보리와 걷는다. 전에는 보리가 앞장섰는데 요즘은 {아이}이/가 앞에서 기다려 준다.',
        },
        {
          say: '길을 반으로 줄이고 자주 쉰다', mark: '쉬게', fx: '스트레스-5 신뢰+2 꾸준-3',
          then: '편의점까지만 갔다가 돌아오기로 했다. 의자에 앉아서 쉬면 보리가 {아이} 신발에 턱을 올린다. 20분이면 되는 산책이 한 시간이 돼서 {아이} 숙제가 자꾸 밀린다.',
        },
        {
          say: '계단마다 낮은 발판을 만들어 준다', mark: '나서기', fx: '부부+5 의욕+3 체력-6 현금-7',
          then: '토요일 내내 {짝}과/와 톱질을 했다. 소파 앞에 하나, 현관에 하나 놨다. 보리가 냄새만 맡고 안 올라가서 {아이}이/가 먼저 밟아 보였다. 저녁에는 보리가 소파에서 자고 있었다.',
        },
      ],
    },
    {
      id: 't-turtle', from: '초5-6', to: '초6-9', if: meets('turtle'), must: true,
      topic: '가족', place: 'living', who: 'child', face: 'cheer', alarm: 'talk', photo: true,
      title: '거북이를 키우자는 이유 열 가지',
      text: '{아이}이/가 거북이를 키우고 싶다고 종이에 이유를 열 가지 적어 왔다. 1번은 안 짖는다, 4번은 털이 없다, 9번은 나보다 오래 산다. 10번은 비어 있다. “10번은 {나}이/가 생각해 봐.”',
      pick: [
        {
          say: '10번에 “나도 보고 싶다”라고 적고 사러 간다', mark: '함께', fx: '의욕+7 신뢰+4 현금-14 짜증+3', flag: 'turtle', next: 't-turtle-tank:20',
          then: '수족관에서 손바닥 반만 한 거북이를 데려왔다. 어항에 등에 돌까지 14만 원이다. 밥을 넣자 갑자기 빨라져서 이름이 번개가 됐다. 물비린내가 나는데 {아이}은/는 안 난다고 우긴다.',
        },
        {
          say: '9번이 제일 걱정이라고 말한다', mark: '묻기', fx: '스스로+5 신뢰+3 의욕-4',
          then: '30년도 산다고 했더니 {아이}이/가 손가락을 꼽았다. “그럼 나 마흔 넘어서도 물 갈아 줘야 돼?” 저녁을 먹으면서도 그 계산을 하고 있었다. 종이는 접어서 서랍에 넣었다.',
        },
        {
          say: '수족관에 가서 구경만 하고 온다', mark: '아끼기', fx: '스트레스-4 현금-2 신뢰-2',
          then: '한 시간을 구경했다. {아이}은/는 거북이 이름을 벌써 다 지어 놨다. 나올 때 아저씨가 또 왔냐고 하신다. 나 모르게 혼자 세 번을 왔던 거다.',
        },
      ],
    },
    {
      id: 't-turtle-tank', chain: true, if: lives('turtle'),
      topic: '돈', place: 'living', who: 'family', face: 'uneasy', alarm: 'talk',
      title: '번개한테 어항이 작다',
      text: '번개가 두 배로 커서 어항에서 몸을 못 돌린다. 큰 어항은 26만 원이고 거실 자리도 두 배로 먹는다. {아이}은/는 제 책상을 옆으로 밀면 자리가 난다고 한다.',
      pick: [
        {
          say: '큰 어항을 사서 거실에 놓는다', mark: '돈', fx: '의욕+5 스트레스-4 현금-26',
          then: '물을 채우니 어른 둘이 들어도 꿈쩍을 안 했다. 거실에서 제일 좋은 자리를 번개가 차지했다. 번개는 첫날 어항을 끝에서 끝까지 헤엄치고 나서 밥을 먹었다.',
        },
        {
          say: '중고로 나온 큰 어항을 받으러 간다', mark: '아끼기', fx: '스스로+3 현금-9 체력-6',
          then: '9만 원에 샀는데 이끼가 벽마다 붙어 있었다. {아이}과/와 욕실에서 저녁 내내 닦았다. 전에 살던 물고기 이름표가 바닥에 붙어 있어서 그건 안 떼고 뒀다.',
        },
        {
          say: '물을 자주 갈면서 조금 더 쓴다', mark: '기다리기', fx: '꾸준+4 스트레스+3 짜증+4',
          then: '{아이}이/가 달력에 물 가는 날을 적었다. 3일에 한 번이다. 두 달을 지키더니 이제는 물비린내만 나도 바가지를 든다. 번개는 여전히 몸을 돌리다 벽에 부딪힌다.',
        },
      ],
    },
    {
      // 햄스터는 두세 해를 산다. 그래서 고2에 온다.
      id: 't-hamster', from: '고1-10', to: '고2-9', if: (s) => meets('hamster')(s) && calm(s) && !dormTerm(s), must: true,
      topic: '가족', place: 'room', who: 'child', face: 'startled', alarm: 'talk', photo: true,
      title: '필통에서 햄스터가 나왔다',
      text: '{아이} 방에서 부스럭 소리가 났다. 빈 과자 상자에 햄스터가 한 마리 있다. {친구}네 햄스터가 새끼를 여덟 마리 낳아서 하나 맡았단다. “시험 끝날 때까지만.” 시험이 끝나려면 아직 2주가 남았다.',
      pick: [
        {
          say: '제대로 된 집부터 사 준다', mark: '돈', fx: '의욕+6 스트레스-6 현금-8 집중-3', flag: 'hamster',
          then: '집에 톱밥에 쳇바퀴까지 8만 원이 들었다. 여덟 마리 가운데 제일 위에 올라가 있었다고 이름이 반장이다. 시험이 끝났는데 데려다주자는 말은 아무도 안 한다. 밤마다 쳇바퀴 소리가 난다.',
        },
        {
          say: '“시험 끝나는 날 데려다주자”', mark: '규칙', fx: '꾸준+4 신뢰+2 의욕-4',
          then: '{아이}은/는 약속한 날 과자 상자를 안고 {친구}네로 갔다. 두 주 동안 손에서 땅콩을 받아먹던 애다. 돌아와서 책상에 떨어진 톱밥을 한 알씩 주웠다.',
        },
        {
          say: '“언제부터 여기 있었어?” 하고 묻는다', mark: '묻기', fx: '신뢰+6 스트레스-2 짜증+4',
          then: '3일 됐단다. 나만 몰랐고 {다른부모}은/는 첫날부터 알고 상추까지 갖다줬다. 햄스터는 주말에 {친구} 사촌 동생네로 갔다. 다음부터는 살아 있는 건 말하고 데려오기로 했다.',
        },
      ],
    },
  ]
  return { thingList, petKinds, petLines, storiesPet }
})()
