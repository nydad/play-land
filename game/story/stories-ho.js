'use strict'
// 그 집에서만 나는 이야기. 초5 4월과 5월에 하나씩 온다. 같은 첫 학기라도 사는 동네와 집안 형편이 다르면 다른 장면을 본다.
// 달력에는 없고 아래의 homeTale 이 때를 본다(calendar.js 의 issueMonth 가 부른다). 온 만큼 어느 집에나 나는 이야기가 비킨다.
//   ho-t-  사는 동네   그 동네의 옛 이야기(stories-z.js 의 z-)와 섞어서 하나를 고른다
//   ho-r-  넉넉한 집   ho-w- 맞벌이 집   ho-p- 빠듯한 집(옛 이야기 a-support 와 섞는다)
// 며칠 뒤에 돌아오는 줄(afterBook)은 이 파일 아래에 있다. 초5 겨울의 소소한 하루(s-)가 이듬해 봄에 돌아오는 줄도 거기 있다.
const storiesHo = (() => {
  const tale = (id, topic, more) => ({ id: 'ho-' + id, mine: true, chain: true, plain: true, topic, ...more })
  return [
    // ── 동네 ──
    tale('t-swing', '친구', {
      if: (s) => s.area === 1,
      place: 'playground', who: 'child', face: 'quiet', tone: 'awkward', light: 'day',
      title: '놀이터에 {아이} 혼자다',
      text: '토요일 두 시에 놀러 나간 {아이}이/가 네 시가 되도록 놀이터에서 혼자 그네를 탄다. 같이 놀 애가 한 명도 안 왔다. 여기 대치동 애들은 이 시간에 다 학원에 가 있다. {아이}이/가 그네를 멈추고 물었다. “{나}, 나도 학원에 다녀야 친구가 생겨?”',
      pick: [
        { say: '옆 그네에 앉아서 내가 같이 논다', mark: '함께', fx: '신뢰+7 스트레스-4 체력-6', then: '누가 더 높이 올라가나 내기를 했다. 내가 어지러워서 먼저 내려왔다. {아이}이/가 “{나} 못 타네” 하고 배를 잡고 웃었다. 집에 갈 때는 친구 얘기를 한 번도 안 했다.', who: 'me', face: 'giggle' },
        { say: '학원 쉬는 시간에 떡볶이를 들고 가 보라고 한다', mark: '맡기기', fx: '친구+8 스스로+5 현금-1 스트레스+2', then: '{아이}이/가 떡볶이 컵 네 개를 들고 학원 건물 앞에 섰다. 네 시 반에 애들이 우르르 나왔다. 쉬는 시간은 10분이었는데 {아이}은/는 그사이에 이름 셋을 외워 왔다. 토요일에 만날 약속까지 잡았단다.', place: 'academy', who: 'friend', face: 'cheer' },
        { say: '놀이터 기둥에 “토요일 5시, 놀 사람” 하고 써 붙인다', mark: '규칙', fx: '스스로+6 친구+4 의욕+2 체력-3', then: '{아이}이/가 종이 맨 밑에 ‘늦게 와도 됨’이라고 덧붙였다. 다섯 시에는 아무도 안 왔다. 다섯 시 반에 학원 가방을 멘 애가 하나 와서 여기 맞냐고 물었다. {아이}이/가 뛰어나갔다.', who: 'child', face: 'proud' },
      ],
    }),
    tale('t-bus', '학원', {
      if: (s) => s.area === 2,
      place: 'academyDesk', who: 'child', face: 'startled', tone: 'call', alarm: 'phone', light: 'day',
      title: '남의 학원에 앉아 있다',
      text: '네 시면 목동 학교 앞에는 노란 학원 버스가 아홉 대 선다. {아이}은/는 반 애들이 타길래 집 쪽으로 가는 줄 알고 따라 탔다. 내려 보니 처음 보는 영어 학원이었다. 학원에서 전화가 왔다. “명단에 없는 학생이 맨 앞에서 제일 열심히 듣고 있어요.”',
      pick: [
        { say: '바로 데리러 간다', mark: '나서기', fx: '신뢰+6 체력-6 스트레스-3', then: '학원에 가 보니 {아이}이/가 이름표까지 달고 앉아 있었다. 선생님이 써 주신 거란다. 집에 오는 길에 왜 안 나왔냐고 물었다. “다들 아는 척하길래 나도 그랬지.” 둘이 걷다 말고 웃었다.', place: 'wayHome', who: 'me', face: 'giggle' },
        { say: '“온 김에 끝까지 듣고 와”', mark: '맡기기', fx: '영어+2 스스로+5 피로+4', then: '{아이}은/는 두 시간을 다 듣고 숙제까지 받아 왔다. 상담 실장님은 다음 달부터 다니라고 전화를 하셨다. {아이}은/는 숙제가 있는 줄 알았으면 안 탔을 거라고 한다.', place: 'door', who: 'child', face: 'sleepy' },
        { say: '기사님께 집 앞에 내려 달라고 부탁한다', mark: '묻기', fx: '스트레스-4 신뢰+4 스스로-3', then: '기사님이 {아이}을/를 옆자리에 태우고 동네를 다 도셨다. 단지마다 애들이 내리고 {아이}이/가 마지막이었다. “오늘 우리 버스 최고 손님이야.” 기사님이 창문을 내리고 손을 흔들어 주셨다.', place: 'gate', who: 'child', face: 'cheer' },
      ],
    }),
    tale('t-field', '학교', {
      if: (s) => s.area === 5,
      place: 'field', who: 'grandmaMe', face: 'cheer', tone: 'call', alarm: 'bell', light: 'day',
      title: '스피커에서 우리 집을 부른다',
      text: '동네 스피커에서 이장님 목소리가 나왔다. “{아이} 집, 운동회에 사람이 모자랍니다. 얼른 오이소.” {아이} 학교는 전교생이 서른한 명이라 운동회에 온 동네가 다 나간다. 운동장에 가 보니 할머니들이 줄다리기 줄을 잡고 나만 기다리신다. {아이}은/는 창피하다고 얼굴을 가렸다.',
      pick: [
        { say: '할머니 팀에 들어가서 줄을 당긴다', mark: '함께', fx: '신뢰+6 스트레스-5 체력-9', then: '밭일하시는 할머니들은 정말 세다. 나는 줄에 매달려만 있었는데 우리 편이 이겼다. 상으로 양파를 한 자루씩 받았다. {아이}이/가 뛰어와서 “봤어? 제일 뒤가 우리 {나}이야/야!” 하고 애들한테 자랑했다.', face: 'cheer' },
        { say: '{아이} 이어달리기를 옆에서 같이 뛴다', mark: '밀기', fx: '의욕+8 신뢰+3 체력-6 피로+3', then: '전교생이 다 뛰는 이어달리기다. {아이}이/가 넘어졌다가 벌떡 일어났다. 나는 줄 밖에서 같이 뛰면서 소리를 질렀다. 꼴찌로 들어왔는데 할머니들이 일등보다 크게 박수를 쳐 주셨다.', who: 'me', face: 'proud' },
        { say: '밥하는 데로 가서 국을 푼다', mark: '기다리기', fx: '신뢰+4 친구+4 체력-5', then: '국밥을 백 그릇쯤 펐다. {아이} 반 애들 여섯 명 이름을 그날 다 외웠다. 누구네 집에 강아지가 태어났는지까지 들었다. 다음 날부터 버스 정류장에서 다들 “국밥!” 하고 나한테 인사한다.', place: 'dinner', who: 'friend', face: 'giggle' },
      ],
    }),
    tale('t-sand', '놀이', {
      if: (s) => s.area === 6,
      place: 'living', who: 'child', face: 'focus', tone: 'awkward',
      title: '욕조에 모래가 반이다',
      text: '물이 안 내려가서 욕조를 봤더니 모래가 반쯤 차 있다. 해운대에는 봄마다 모래로 커다란 조각을 만드는 축제가 있다. {아이}은/는 거기 나갈 용을 만드는 중이란다. 학교가 끝나면 주머니에 모래를 담아서 매일 날랐다. 벌써 열흘째다.',
      pick: [
        { say: '양동이를 들고 바다로 같이 나간다', mark: '함께', fx: '신뢰+7 표현+2 체력-7', then: '욕조 모래를 다 퍼서 도로 바다에 갖다 놨다. 백사장에서 만드니 용이 {아이} 키만 해졌다. 지나가던 외국인이 사진을 찍어도 되냐고 물었다. {아이}은/는 용 옆에 서서 브이를 했다.', place: 'beach', who: 'me', face: 'cheer' },
        { say: '“완성하면 네가 다 치워” 하고 둔다', mark: '맡기기', fx: '스스로+7 표현+2 짜증+5', then: '우리 식구는 3일 동안 세면대에서 머리를 감았다. 용은 꼬리까지 다 만들었다. {아이}은/는 사진을 스무 장 찍고 나서 정말로 혼자 다 치웠다. 모래를 담은 봉지가 여덟 개였다.', face: 'proud' },
        { say: '배수구부터 뚫고 모래는 금지한다', mark: '규칙', fx: '꾸준+4 짜증-4 신뢰-4', then: '기사님이 배수구에서 모래를 한 바가지 꺼내셨다. {아이}은/는 옆에서 용 머리를 휴지에 싸서 들고 있었다. 저녁에 보니 용 머리가 책상 위에 있다. 그것까지 버리라고는 못 했다.', place: 'desk', face: 'quiet' },
      ],
    }),
    tale('t-flea', '돈', {
      if: (s) => s.area === 8 && !on(s, 'separate'),
      place: 'playground', tag: '평촌 중앙공원', who: 'child', face: 'proud', tone: 'awkward', light: 'day',
      title: '{짝} 시계를 천 원에 팔았다',
      text: '토요일마다 평촌 중앙공원에서는 안 쓰는 물건을 파는 장이 선다. {아이}이/가 돗자리를 펴고 앉아서 한 시간 만에 9천 원을 벌었다. 그런데 {짝}이/가 첫 월급으로 산 시계도 천 원에 팔아 버렸다. 멈춰 있어서 안 쓰는 건 줄 알았단다. 산 사람은 아직 공원에 있을 거다.',
      pick: [
        { say: '{아이}이랑/랑 공원을 뛰어다니며 찾는다', mark: '함께', fx: '신뢰+6 체력-8 스트레스+2', then: '분수대 앞에서 시계를 찬 할아버지를 만났다. {아이}이/가 숨을 몰아쉬면서 다 말했더니 웃으면서 풀어 주셨다. 천 원은 끝까지 안 받으셨다. {짝}은/는 그날 바로 시계 약을 갈았다.', who: 'me', face: 'cheer' },
        { say: '{짝}한테 전화해서 사실대로 말하게 한다', mark: '밀기', fx: '스스로+8 짝신뢰+4 스트레스+5', then: '{아이}이/가 전화기를 두 손으로 잡고 말했다. 전화기 너머가 잠깐 조용하더니 {짝}이/가 물었다. “그거 천 원밖에 안 해?” 저녁에 {아이}은/는 번 돈 9천 원을 봉투에 담아 {다른부모} 베개 밑에 넣었다.', place: 'living', who: 'family', face: 'shy' },
        { say: '중고 시계를 사서 도로 넣어 둔다', mark: '돈', fx: '부부+3 현금-6 신뢰-3', then: '비슷한 시계를 6만 원에 구해서 서랍에 넣었다. {짝}은/는 2주 뒤에 시계를 차 보더니 말했다. “이거 왜 가지?” 멈춘 시계가 가니까 들킨 거다. {아이}이/가 제일 먼저 웃어 버렸다.', place: 'living', who: 'family', face: 'giggle' },
      ],
    }),
    tale('t-bread', '놀이', {
      if: (s) => s.area === 9 && !on(s, 'separate'),
      place: 'snack', tag: '줄 선 빵집', who: 'me', face: 'uneasy', tone: 'tired', light: 'day',
      title: '빵 스물네 개를 부탁받았다',
      text: '대전에 산다고 하면 다들 그 유명한 빵집 얘기부터 한다. 이번 주말에 {시댁}에 가는데 부탁받은 빵이 스물네 개다. {아이}이랑/랑 줄을 선 지 한 시간째인데 앞에 아직 마흔 명쯤 있다. {아이}이/가 물었다. “우리는 여기 사는데 왜 맨날 남의 빵만 사?”',
      pick: [
        { say: '한 개를 먼저 사서 {아이}부터 먹인다', mark: '나서기', fx: '신뢰+7 스트레스-5 현금-2', then: '{아이}은/는 빵집 앞 계단에 앉아서 뜨거운 빵을 호호 불어 먹었다. 가루를 입에 잔뜩 묻히고 말했다. “이래서 사 오라는 거구나.” 그러고는 줄을 한 번 더 서자고 했다.', place: 'snack', who: 'child', face: 'cheer' },
        { say: '“줄은 네가 맡아 봐” 하고 돈을 준다', mark: '맡기기', fx: '스스로+8 수학+1 피로+4', then: '{아이}이/가 스물네 개 값을 손바닥에 적어 가며 계산했다. 거스름돈도 백 원까지 맞았다. 뒤에 서 계시던 할머니가 똑똑하다고 하시자 {아이}은/는 빵 봉지를 머리 위로 들고 나왔다.', who: 'child', face: 'proud' },
        { say: '“올해는 못 사 가요” 하고 전화한다', mark: '규칙', fx: '체력+5 짜증-5 부부-3', then: '전화를 끊고 둘이 줄에서 나왔다. 남는 시간에 냇가에서 돌을 던지며 놀았다. {시댁}에 빈손으로 갔더니 다들 {아이} 얼굴보다 내 손부터 봤다. {아이}이/가 “빵은 제가 다 먹었어요” 하고 편을 들어 줬다.', place: 'river', who: 'me', face: 'giggle' },
      ],
    }),
    // ── 넉넉한 집 ──
    tale('r-desk', '가족', {
      if: (s) => s.family.diff === 0 && !on(s, 'separate'),
      place: 'roomDay', who: 'child', face: 'uneasy', tone: 'awkward', alarm: 'bell', light: 'day',
      title: '{시댁}에서 보낸 책상',
      text: '현관에 어른 키만 한 상자가 왔다. {시댁}에서 사 주신 180만 원짜리 책상이다. 위에 ‘우리 집 첫 박사님께’라고 쓴 카드가 붙어 있다. 카드를 읽은 {아이}이/가 책상 밑으로 들어가서 안 나온다. “여기 앉으면 나 박사 해야 돼?”',
      pick: [
        { say: '나도 책상 밑으로 들어간다', mark: '함께', fx: '신뢰+8 스트레스-6 체력-4', then: '밑에 둘이 앉으니 무릎이 닿았다. “그럼 여기를 본부로 하자.” {아이}이/가 이불하고 손전등을 가져왔다. 그날 숙제는 책상 밑에서 했다. 비싼 책상이라 밑도 넓다.', who: 'me', face: 'giggle' },
        { say: '“박사는 안 해도 돼” 하고 카드를 뗀다', mark: '나서기', fx: '신뢰+6 의욕+3 부부-4', then: '{아이}이/가 책상 밑에서 나와 의자에 앉아 봤다. 빙글빙글 세 바퀴를 돌더니 마음에 든단다. {짝}은/는 부모님이 아시면 서운해하실 거라고 카드를 주워서 서랍에 넣었다.', face: 'home' },
        { say: '감사하다고 전화를 드리게 한다', mark: '규칙', fx: '꾸준+5 부부+4 스트레스+6', then: '“네, 열심히 할게요.” 전화를 끊은 {아이}이/가 한숨을 쉬었다. 책상에 앉아서 공책을 폈는데 연필만 세 번 깎았다. 그날은 결국 거실 바닥에 엎드려서 숙제를 했다.', place: 'living', face: 'quiet' },
      ],
    }),
    tale('r-treat', '친구', {
      if: (s) => s.family.diff === 0,
      place: 'store', who: 'child', face: 'quiet', tone: 'listen', light: 'day',
      title: '“너네 집 부자잖아”',
      text: '{아이} 용돈이 3일 만에 다 없어졌다. 편의점에서 반 애들 간식을 매일 사 줬단다. “너네 집 부자잖아” 하고 애들이 조른다고 한다. 그래도 사 주면 좋아한다고 말하는 {아이} 목소리가 작다. 어제 피구 할 때는 {아이}만 빼고 편을 짰다고 한다.',
      pick: [
        { say: '“한 번 안 사 줘 봐. 누가 남나 보자”', mark: '맡기기', fx: '스스로+9 친구-3 스트레스+4', then: '다음 날 {아이}은/는 돈이 없다고 말했다. 넷이 가고 하나가 남았다. 남은 애가 가방에서 꽈배기를 꺼내 반으로 잘라 줬단다. {아이}은/는 그 얘기를 하면서 그 애 이름을 세 번 말했다.', place: 'classroom', who: 'friend', face: 'home' },
        { say: '애들을 집으로 불러 한 번 제대로 먹인다', mark: '돈', fx: '친구+7 현금-7 체력-6 스스로-2', then: '피자 네 판을 시켰다. 애들이 집을 구경하느라 바빴는데 한 명은 {아이} 그림만 들여다봤다. 다들 간 뒤에 {아이}이/가 말했다. “걔는 피자 안 줘도 또 올 것 같아.”', place: 'dinner', who: 'friend', face: 'cheer' },
        { say: '“속상했겠다” 하고 얘기를 더 듣는다', mark: '묻기', fx: '신뢰+9 스트레스-5 체력-5', then: '{아이}은/는 처음에는 괜찮다고 하다가 나중에는 울었다. 안 사 주면 아무도 안 놀아 줄까 봐 그랬단다. 다 울고 나서 아이스크림을 먹었다. 그건 내가 샀다. “내가 안 사 줘도 {나}은/는 놀아 주네.”', place: 'living', who: 'me', face: 'quiet' },
      ],
    }),
    // ── 맞벌이 집 ──
    tale('w-rice', '가족', {
      if: (s) => s.family.diff === 1 && !on(s, 'separate'),
      place: 'office', who: 'meOnly', face: 'startled', tone: 'call', alarm: 'phone', light: 'night',
      title: '문자가 열한 통 와 있다',
      text: '저녁 회의가 끝나고 보니 {아이}한테서 문자가 열한 통 와 있다. ‘몇 시에 와?’가 네 통이다. 마지막은 사진이다. 식탁에 밥그릇 세 개가 놓여 있고 랩까지 씌워 놨다. ‘내가 밥했어. 물은 손등까지 부었어.’ {짝}도 나도 아직 회사다.',
      pick: [
        { say: '가방을 들고 택시를 잡는다', mark: '나서기', fx: '신뢰+9 현금-2 체력-5 짜증+2', then: '집에 오니 {아이}이/가 식탁에 엎드려 자고 있었다. 랩을 벗기니 밥이 아직 따뜻했다. 조금 질었는데 두 그릇을 먹었다. {아이}은/는 “{나}은/는 진밥 좋아하는구나” 했다. 다음부터 우리 집 밥은 진밥이 됐다.', place: 'dinner', who: 'me', face: 'cheer' },
        { say: '셋이 영상 통화를 켜고 같이 먹는다', mark: '함께', fx: '신뢰+5 부부+5 짜증-2 체력-3', then: '나는 회의실에서 김밥을, {짝}은/는 차에서 샌드위치를 먹었다. {아이}은/는 화면을 식탁에 세워 놓고 우리 밥그릇 앞에 하나씩 놨다. “자, 다 모였지? 먹자.” 옆자리 직원이 부럽다고 했다.', place: 'screen', who: 'child', face: 'giggle' },
        { say: '“먼저 먹어. 금방 갈게” 하고 답한다', mark: '기다리기', fx: '스스로+7 신뢰-5 스트레스+3', then: '금방이라고 했는데 열 시가 넘었다. {아이}은/는 자고, 밥그릇 두 개는 냉장고에 들어가 있었다. 뚜껑에 ‘{나} 거’, ‘{다른부모} 거’라고 붙여 놨다. {짝}이랑/랑 부엌에 서서 그 밥을 다 먹었다.', place: 'kitchenNight', who: 'couple', face: 'quiet' },
      ],
    }),
    tale('w-reasons', '집', {
      if: (s) => s.family.diff === 1 && !on(s, 'separate'),
      place: 'dinner', who: 'family', face: 'uneasy', tone: 'awkward', alarm: 'letter',
      title: '혼자 있어도 되는 이유 다섯 가지',
      text: '금요일에 {아이} 학교만 쉰다. {짝}도 나도 회사에 가야 해서, 누가 휴가를 낼지 10분째 서로 달력만 본다. {아이}이/가 종이를 한 장 내밀었다. ‘나 혼자 있어도 되는 이유 다섯 가지.’ 다섯째 줄에는 이렇게 적혀 있다. ‘내가 혼자 있으면 {나}이랑/랑 {다른부모}이/가 안 싸운다.’',
      pick: [
        { say: '내가 휴가를 낸다', mark: '나서기', fx: '신뢰+8 부부+3 체력+3 짜증+5', then: '박 부장이 한숨 쉬는 소리를 듣고 휴가를 냈다. 금요일에 둘이 늦잠을 자고 낮 영화를 봤다. {아이}이/가 종이를 꺼내더니 다섯째 줄에 줄을 그었다. “안 싸우고도 되네.”', place: 'street', who: 'me', face: 'cheer' },
        { say: '오전은 {짝}, 오후는 내가 맡는다', mark: '규칙', fx: '부부+7 신뢰+4 체력-6', then: '열두 시 반에 현관에서 {짝}이랑/랑 손뼉을 치고 교대했다. {아이}이/가 옆에서 “선수 교체!” 하고 소리쳤다. 점심을 두 번 먹어서 {아이} 배가 볼록하다.', place: 'door', who: 'family', face: 'giggle' },
        { say: '네 이유를 믿고 혼자 있게 한다', mark: '맡기기', fx: '스스로+9 짜증-3 신뢰-3', then: '한 시간마다 {아이}이/가 사진을 보냈다. 라면 대신 식빵, 잠근 현관문, 다 푼 문제집 두 쪽이다. 네 시에 온 사진은 창밖이었다. ‘언제 와?’라고만 적혀 있었다. 그날은 둘 다 뛰어서 퇴근했다.', place: 'living', who: 'child', face: 'home' },
      ],
    }),
    // ── 빠듯한 집 ──
    tale('p-drone', '돈', {
      if: (s) => s.family.diff === 2,
      place: 'desk', who: 'child', face: 'quiet', tone: 'listen', alarm: 'letter',
      title: '‘희망 안 함’에 그린 동그라미',
      text: '방과 후 드론반 신청서가 왔다. 재료비까지 세 달에 21만 원이다. 이번 달 쓸 돈은 벌써 다 정해 놔서 뺄 데가 없다. {아이}은/는 나한테 묻지도 않고 ‘희망 안 함’에 동그라미를 쳐 놨다. “나 드론 별로 안 좋아해.” 그런데 책상 밑에 드론 그림이 세 장이나 있다.',
      pick: [
        { say: '동그라미를 지우고 ‘희망함’에 친다', mark: '돈', fx: '의욕+9 신뢰+6 과학+2 현금-21', then: '{아이}이/가 “진짜? 진짜로?”를 네 번 물었다. 그달에는 외식을 한 번도 못 했다. 첫날 드론이 천장에 부딪쳐서 날개가 부러졌다는데, {아이}은/는 그 얘기를 하는 내내 웃었다.', face: 'cheer' },
        { say: '학교에 지원받을 수 있는지 물어본다', mark: '정보', fx: '신뢰+5 의욕+6 현금-6 체력-5 짜증+3', then: '전화하는 게 부끄러워서 두 번을 망설였다. 담당 선생님은 재료비 6만 원만 내면 된다고 하셨다. “왜 이제 전화하셨어요. 자리 하나 남았어요.” {아이} 그림 세 장은 냉장고로 옮겼다.', place: 'fridge', who: 'me', face: 'home' },
        { say: '“지금은 못 해. 가을에는 꼭 하자”', mark: '규칙', fx: '스스로+5 신뢰+3 의욕-5 짜증+2', then: '“괜찮다니까.” {아이}은/는 그러면서 달력 9월에 작게 드론을 그려 넣었다. 나는 그날부터 커피값을 봉투에 모은다. 봉투에는 ‘드론’이라고 썼다.', place: 'fridge', face: 'shy' },
      ],
    }),
    tale('p-wash', '집', {
      if: (s) => s.family.diff === 2 && !on(s, 'separate'),
      place: 'store', tag: '빨래방', who: 'family', face: 'home', tone: 'tired', light: 'night',
      title: '밤에 셋이 간 빨래방',
      text: '세탁기가 또 멈췄다. 고치는 데 9만 원이라 월급날까지는 못 고친다. 밤 아홉 시에 셋이 이불을 이고 빨래방까지 걸었다. 빨래가 도는 40분 동안 할 게 없어서 나란히 앉아 있었다. {아이}이/가 돌아가는 이불을 보면서 말했다. “여기 좋다. 우리 맨날 오자.”',
      pick: [
        { say: '컵라면 두 개를 사서 셋이 나눠 먹는다', mark: '함께', fx: '신뢰+6 부부+5 현금-1 피로+3', then: '한 젓가락씩 돌아가며 먹었다. {짝}이/가 국물을 마시다가 {아이}한테 딱 걸렸다. 이불에서 뜨거운 김이 나는 걸 {아이}이/가 온몸에 둘렀다. 집에 오는 길에는 이불이 걸어 다니는 것 같았다.', who: 'family', face: 'giggle' },
        { say: '“세탁기 고치면 안 와도 돼” 하고 사과한다', mark: '묻기', fx: '신뢰+5 스트레스-3 체력-4', then: '{아이}이/가 이상하다는 얼굴로 나를 봤다. “왜 미안해? 셋이 앉아 있는 거 오랜만인데.” 나는 할 말이 없어서 동전만 하나 더 넣었다. 빨래는 벌써 다 말라 있었다.', who: 'me', face: 'quiet' },
        { say: '집에서 이불을 밟아 빨기로 한다', mark: '아끼기', fx: '꾸준+4 현금+1 스트레스-4 체력-8', then: '다음 날 욕조에 이불을 넣고 셋이 들어가 밟았다. {아이}이/가 노래를 틀고 {짝}이/가 춤을 추다 미끄러졌다. 물이 부엌까지 나왔다. 이불은 덜 빨렸는데 아무도 말을 안 했다.', place: 'living', who: 'family', face: 'cheer' },
      ],
    }),
  ]
})()
// 이 집의 봄에 올 이야기 하나. 없으면 빈 글. 동네 이야기와 형편 이야기가 집마다 다른 차례로 4월과 5월에 온다. 밀리면 6월에 온다.
// 앞 회차의 아이가 있는 집은 3월에 그 집만의 이야기(n-, y-)를 벌써 겪었으므로 하나만 더 온다.
function homeTale(s, taken = [], may = () => true) {
  const at = s.turn - START
  if (at < 1 || at > 3) return ''
  const mine = [storiesHo.filter((e) => e.id.startsWith('ho-t-')), storiesHo.filter((e) => !e.id.startsWith('ho-t-')).concat(storyOf('a-support') || [])]
  // 옛 동네 이야기 가운데 이 동네에서만 나고, 이달에 와도 되는 것. 뒷이야기로만 오는 것(from 없음)은 뺀다.
  mine[0].push(...storiesZ.filter((e) => e.from && /s\.area === \d/.test(String(e.if)) && turnOf(e.from) <= s.turn && (!e.months || e.months.includes(month(s)))))
  const came = (list) => list.some((e) => s.seen[e.id] != null || taken.includes(e.id)),
    order = roll(s, 'home/first', 0) < 0.5 ? [0, 1] : [1, 0],
    left = order.filter((k) => !came(mine[k]))
  if (left.length < 2 && (at === 1 || s.elder)) return ''
  for (const k of left) {
    const ready = mine[k].filter((e) => (!e.months || e.months.includes(month(s))) && !affairHushes(s, e) && fits(s, e) && may(e)),
      // 앞에 키운 아이와 겪은 이야기는 못 본 것이 없을 때만 온다.
      fresh = ready.filter((e) => !s.flags.met?.includes(e.id)),
      list = fresh.length ? fresh : ready
    if (list.length) return pickOne(s, 'home/tale' + k, list, 0).id
  }
  return ''
}
Object.assign(afterBook, {
  'ho-t-swing': [
    { w: 4, t: '토요일마다 그네 내기를 하는 게 버릇이 됐다. 오늘은 옆에서 보던 애 둘이 자기들도 끼워 달라고 했다. 나는 심판이 됐다.', place: 'playground', who: 'friend', face: 'cheer', run: 'cheer' },
    { w: 4, t: '학원 앞에서 떡볶이를 나눠 먹은 애 셋이 우리 집 벨을 눌렀다. 이번에는 걔네가 떡볶이를 사 왔다.', place: 'door', who: 'friend', face: 'cheer', run: 'talk' },
    { w: 4, t: '놀이터에 붙여 둔 종이에 이름이 일곱 개로 늘었다. 맨 밑에 누가 ‘나도 됨?’이라고 써 놨다. {아이}이/가 동그라미를 쳤다.', place: 'playground', who: 'child', face: 'proud', run: 'write' },
  ],
  'ho-t-bus': [
    { w: 4, t: '{아이}은/는 그 영어 학원 이름표를 책가방에 아직 달고 다닌다. 반 애들이 언제부터 다니냐고 물으면 한 번 다녔다고 한단다.', place: 'gate', who: 'child', face: 'giggle', run: 'walk' },
    { w: 4, t: '그날 받아 온 영어 숙제를 {아이}이/가 다 했다. 낼 데도 없는데 아까워서 했단다. 냉장고에 붙여 줬다.', place: 'fridge', who: 'child', face: 'proud', run: 'write' },
    { w: 4, t: '노란 버스가 우리 앞에서 빵빵 했다. 그때 그 기사님이다. {아이}이/가 손을 흔드니 “손님, 오늘은 안 타요?” 하신다.', place: 'gate', who: 'me', face: 'cheer', run: 'talk' },
  ],
  'ho-t-field': [
    { w: 5, t: '운동회에서 받은 양파를 아직 먹는다. 양파국, 양파전, 양파볶음이다. {아이}이/가 내년에는 져 달라고 한다.', place: 'dinner', who: 'me', face: 'giggle', run: 'rest' },
    { w: 5, t: '{아이}이/가 저녁마다 마을 길을 한 바퀴 뛴다. 내년 이어달리기에서는 안 넘어지겠단다. 할머니들이 대문 앞에서 박수를 쳐 주신다.', place: 'wayHome', who: 'child', face: 'proud', run: 'walk' },
    { w: 5, t: '국밥 풀 때 얘기한 집에서 강아지가 눈을 떴다고 연락이 왔다. {아이}이/가 신발도 제대로 안 신고 뛰어나갔다.', place: 'door', who: 'child', face: 'cheer', run: 'walk' },
  ],
  'ho-t-sand': [
    { w: 5, t: '{아이}이/가 만든 모래 용 사진이 모르는 외국인 계정에 올라와 있다. ‘부산에서 만난 꼬마 예술가’란다. {아이}이/가 꼬마는 빼 달라고 한다.', place: 'living', who: 'child', face: 'proud', run: 'phone' },
    { w: 5, t: '욕조는 깨끗해졌는데 {아이} 바지 주머니에서는 아직도 모래가 나온다. 세탁기를 돌릴 때마다 바닷가 냄새가 난다.', place: 'living', who: 'me', face: 'giggle', run: 'rest' },
    { w: 5, t: '책상 위의 용 머리가 다 말라서 부서졌다. {아이}이/가 가루를 작은 병에 담았다. 병에 ‘용’이라고 써 붙였다.', place: 'desk', who: 'child', face: 'quiet', run: 'write' },
  ],
  'ho-t-flea': [
    { w: 5, t: '{짝}이/가 약을 간 시계를 매일 차고 다닌다. 회사에서 누가 물으면 천 원짜리라고 자랑한단다.', place: 'door', who: 'partner', face: 'proud', run: 'walk' },
    { w: 5, t: '{짝}이/가 베개 밑에서 나온 9천 원으로 {아이}한테 치킨을 사 줬다. 모자라는 돈은 자기가 냈다. 시계 얘기는 이제 웃으면서 한다.', place: 'dinner', who: 'family', face: 'cheer', run: 'rest' },
    { w: 5, t: '벼룩시장에서 {짝} 시계를 산 할아버지가 {아이}을/를 알아보셨다. 약을 갈았더니 아주 잘 간다고 하신다. {짝}은/는 돌려 달라는 말을 못 했다.', place: 'street', who: 'family', face: 'startled', run: 'talk' },
  ],
  'ho-t-bread': [
    { w: 5, t: '{아이}이/가 그 빵집 앞을 지나다가 줄 선 사람들을 보고 말했다. “아저씨, 뜨거울 때 드세요. 그게 제일 맛있어요.” 여기 사는 사람 같았다.', place: 'street', who: 'child', face: 'proud', run: 'talk' },
    { w: 5, t: '{시댁}에서 전화가 왔다. 빵 심부름을 한 {아이}한테 용돈을 보내셨단다. {아이}은/는 다음에는 서른 개도 살 수 있다고 큰소리를 쳤다.', place: 'living', who: 'child', face: 'cheer', run: 'phone' },
    { w: 5, t: '냇가에서 주워 온 돌이 신발장 위에 다섯 개 있다. {아이}이/가 그날이 빵보다 좋았다고 한다.', place: 'door', who: 'child', face: 'home', run: 'rest' },
  ],
  'ho-r-desk': [
    { w: 5, t: '{시댁}에서 책상 사진을 보내 달라고 하셨다. 책상 밑에서 손전등을 들고 웃는 {아이}을/를 찍어 보냈다. 답장은 ‘거기 넓니?’였다.', place: 'roomDay', who: 'child', face: 'giggle', run: 'rest' },
    { w: 5, t: '{아이}이/가 서랍에서 그 카드를 찾아냈다. ‘박사님’에 줄을 긋고 ‘{아이}한테’라고 고쳐서 책상에 도로 붙여 놨다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { w: 5, t: '새 책상에는 문제집만 쌓여 있고 {아이}은/는 여전히 거실 바닥에서 숙제를 한다. 주말에 책상을 거실로 옮겨 볼까 한다.', place: 'living', who: 'child', face: 'focus', run: 'write' },
  ],
  'ho-r-treat': [
    { w: 5, t: '꽈배기를 나눠 준 그 애가 우리 집에 왔다. 이번에는 {아이}이/가 제 식빵을 반으로 잘라 줬다. 비싼 과자는 둘 다 안 찾는다.', place: 'kitchen', who: 'friend', face: 'cheer', run: 'talk' },
    { w: 5, t: '그림만 보고 있던 그 애가 정말로 또 왔다. 피자는 없었는데 둘이 저녁때까지 그림을 그렸다.', place: 'desk', who: 'friend', face: 'focus', run: 'write' },
    { w: 5, t: '{아이}이/가 용돈 받은 날 아이스크림을 두 개 사 왔다. 하나는 내 거란다. “사 달라고 안 한 사람한테 사 주는 거야.”', place: 'living', who: 'me', face: 'home', run: 'rest' },
  ],
  'ho-w-rice': [
    { w: 5, t: '{아이}이/가 목요일마다 밥을 한다. 여전히 질다. {짝}이/가 된밥이 좋다고 했다가 나한테 발을 밟혔다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest' },
    { w: 5, t: '늦는 날이면 {아이}이/가 먼저 영상 통화를 건다. 오늘은 휴대폰 앞에 숟가락까지 놓아 줬다. 회의실에서 “잘 먹겠습니다” 하고 말해 버렸다.', place: 'office', who: 'meOnly', face: 'giggle', run: 'phone' },
    { w: 5, t: '오늘은 여섯 시에 퇴근했다. {아이}이/가 시계를 보더니 “금방이라고 안 했는데 금방 왔네” 했다. 셋이 따뜻한 밥을 먹었다.', place: 'dinner', who: 'family', face: 'cheer', run: 'rest' },
  ],
  'ho-w-reasons': [
    { w: 5, t: '줄을 그은 그 종이가 냉장고에 붙어 있다. 밑에 {아이}이/가 새로 썼다. ‘여섯째, 같이 있으면 더 좋다.’', place: 'fridge', who: 'child', face: 'shy', run: 'write' },
    { w: 5, t: '아침에 {짝}이랑/랑 말다툼을 하려는데 {아이}이/가 “선수 교체!” 하고 끼어들었다. 뭐 때문에 싸우려고 했는지 잊어버렸다.', place: 'kitchen', who: 'family', face: 'giggle', run: 'talk' },
    { w: 5, t: '{짝}이/가 휴대폰 첫 화면을 바꿨다. 혼자 있던 날 {아이}이/가 보낸 창밖 사진이다. 요즘은 둘 가운데 하나는 여섯 시에 나온다.', place: 'living', who: 'partner', face: 'home', run: 'phone' },
  ],
  'ho-p-drone': [
    { w: 5, t: '드론반 발표 날 {아이} 드론이 운동장을 한 바퀴 돌았다. 부러진 날개에는 반창고가 감겨 있었다. 나는 외식 세 번보다 배가 불렀다.', place: 'field', who: 'child', face: 'proud', run: 'cheer' },
    { w: 5, t: '드론반에서 {아이}이/가 우리 집을 찍어 왔다. 하늘에서 보니 빨래가 널려 있다. 내 양말까지 보인다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { w: 5, t: '‘드론’ 봉투에 만 원이 더 들어 있다. 내가 넣은 적이 없는 돈이다. 물어보니 {아이}이/가 물만 마시고 있다.', place: 'fridge', who: 'child', face: 'shy', run: 'rest' },
  ],
  'ho-p-wash': [
    { w: 5, t: '세탁기를 고쳤다. {아이}이/가 제일 서운해한다. 한 달에 한 번은 그냥 빨래방에 가기로 했다. 이불은 핑계다.', place: 'living', who: 'family', face: 'home', run: 'rest' },
    { w: 5, t: '{아이}이/가 일기에 빨래방 얘기를 썼다. 선생님이 ‘선생님도 가 보고 싶네요’라고 적어 주셨다. 그날 미안하다고 한 게 좀 우습다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { w: 5, t: '이제 {아이}은/는 이불 빨래하는 날을 기다린다. 발 닦고 노래까지 골라 놨다. {짝}은/는 허리에 파스를 붙이고 들어간다.', place: 'living', who: 'family', face: 'giggle', run: 'cheer' },
  ],

  // ── 초5 겨울의 소소한 하루(stories-s.js)가 이듬해 봄에 돌아온다 ──
  's-overdue': [
    { w: 11, t: '도서관에서 또 문자가 왔다. 책이 늦은 줄 알고 놀랐는데 {아이}이/가 신청한 3권이 들어왔단다. {아이}은/는 저녁밥을 두고 뛰어나갔다.', place: 'library', who: 'child', face: 'cheer', run: 'walk' },
    { w: 11, t: '우리 식구가 다시 책을 빌릴 수 있게 됐다. {아이}이/가 제일 먼저 내 책을 골라 왔다. 날짜는 자기가 챙기겠단다.', place: 'library', who: 'me', face: 'proud', run: 'talk' },
    { w: 11, t: '사서 선생님이 {아이}한테 책 꽂는 일을 맡기셨다. 책을 3주나 안 내던 애가 이제 남이 늦은 책을 세고 있다.', place: 'library', who: 'child', face: 'focus', run: 'write' },
  ],
  's-ramen': [
    { w: 11, t: '늦게 퇴근했더니 냄비에 쪽지가 붙어 있다. ‘이번에는 물 조금 넣었음. 그동안 싱거웠다며?’ {아이}이/가 언제 알았는지 모르겠다.', place: 'kitchenNight', who: 'meOnly', face: 'startled', run: 'rest', emote: '♥' },
    { w: 11, t: '{아이}이/가 라면에 파를 넣었다. 가위로 잘라서 길이가 다 다르다. 오늘은 내가 국물에 밥까지 말아 먹었다.', place: 'dinner', who: 'me', face: 'cheer', run: 'rest' },
    { w: 11, t: '저녁에 와 보니 식탁에 주먹밥이 네 개 있다. 불을 안 쓰는 걸로 {아이}이/가 혼자 찾아서 만들었단다. 안에 참치도 들었다.', place: 'dinner', who: 'child', face: 'proud', run: 'talk' },
  ],
  's-gacha': [
    {
      w: 11, t: '문방구 뽑기에서 나온 개구리들로 {아이}이/가 {친구} 생일 목걸이를 만들었다. {친구}이/가 고양이보다 좋다고 했단다.', place: 'desk', who: 'child', face: 'proud', run: 'write',
      slip: { w: 11, t: '창틀에 세워 둔 개구리 열한 마리로 {아이}이/가 {친구} 생일 목걸이를 만들었다. {친구}이/가 고양이보다 좋다고 했단다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    },
    { w: 11, t: '{아이}이/가 {친구}한테 뽑기 확률을 설명해 주고 있다. 종이에 동그라미를 여덟 개 그렸다. 설명을 듣고 나서 둘이 뽑으러 나갔다.', place: 'desk', who: 'friend', face: 'focus', run: 'write' },
    { w: 11, t: '{아이}이/가 봉투에 모은 돈으로 고양이 열쇠고리를 그냥 샀다. 문방구에서 따로 팔고 있었단다. 3천 원이다. 뽑기에 쓴 돈보다 싸다.', place: 'places:2', who: 'child', face: 'startled', run: 'talk' },
  ],
  's-order': [
    { w: 11, t: '저녁이 늦어서 미안하다고 전화했더니 {아이}이/가 벌써 치킨을 시켜 놨단다. 이번에는 종이도 안 보고, 양념인지 후라이드인지도 말했다.', place: 'door', who: 'child', face: 'proud', run: 'phone' },
    { w: 11, t: '치킨집 사장님이 이제 {아이} 목소리를 아신다. “오늘도 반반이지?” 하셨단다. {아이}이/가 우리 집 주문 담당이 됐다.', place: 'living', who: 'child', face: 'cheer', run: 'phone' },
    { w: 11, t: '치킨을 시키려는데 {아이}이/가 전화기를 먼저 집었다. 주머니에서 그때 접어 둔 종이가 나왔다. 첫 줄 ‘여보세요’만 보고 나머지는 외워서 했다.', place: 'living', who: 'child', face: 'proud', run: 'phone' },
  ],
  's-spelling': [
    { w: 11, t: '냉장고에 새 쪽지가 붙었다. ‘{나} 힘들면 쉬어’. 이번에는 틀린 글자가 없다. 다 쓰고 사전을 찾아봤단다.', place: 'fridge', who: 'me', face: 'cheer', run: 'rest', emote: '♥' },
    { w: 11, t: '냉장고에 다시 쪽지가 붙었다. ‘{나} 감기 조심. 맞춤법 확인했음.’ 이번에는 빨간 펜 대신 하트를 하나 그려 줬다.', place: 'fridge', who: 'me', face: 'giggle', run: 'write', emote: '♥' },
    { w: 11, t: '학교에서 ‘낫다’와 ‘낳다’를 가려 쓰는 문제가 나왔는데 {아이}이/가 바로 맞혔단다. 까닭을 묻는 선생님께는 집안일이라고 했단다.', place: 'classroom', who: 'child', face: 'proud', run: 'write' },
  ],
})
