'use strict'
// 아이의 성향을 알려 주는 단서. 쓰는 법은 nature.js 맨 위에 있다.
// 이 파일은 맡기기, 묻기, 웃기. 차례는 초등 셋, 중학교 셋, 고등학교 셋이다.
{
  const atSchool = (s) => !isVacation(s) && !schoolOut(s)
  const together = (s) => !on(s, 'separate')
  // 친구들과 틀어진 동안에는 친구와 어울린 얘기를 꺼내지 않는다.
  const withPals = (s) => !shunned(s) && !affairMutes(s).some((m) => m.test('{친구}') || m.test('반 애들'))

  // 맡기기: 혼자 해 보라고 하면 잘하는 아이
  clueBook.push(
    { mark: '맡기기', like: 1, st: [0], place: 'grandma', who: 'grandma', face: 'proud', run: 'talk', emote: '반짝',
      t: '할머니가 저녁 반찬거리를 {아이}한테 알아서 사 오라고 하셨다. 두부랑 콩나물에 할머니 드실 요구르트까지 사 왔고 잔돈도 맞았다.',
      say: '할머니가 장보기를 통째로 맡기셨는데 {아이}은/는 빠뜨린 것 없이 사 왔다.' },
    { mark: '맡기기', like: 1, st: [0], if: withPals, place: 'door', who: 'friend', face: 'home', run: 'talk', emote: '♪',
      t: '{친구}이/가 여행을 가면서 햄스터를 {아이}한테 맡기고 갔다. 밥 주고 톱밥 갈아 주는 일을 {아이}은/는 시키는 사람이 없어도 날마다 혼자 다 했다.',
      say: '{친구}이/가 두고 간 햄스터를 {아이}은/는 시키지 않아도 날마다 돌봤다.' },
    { mark: '맡기기', like: 1, st: [0], place: 'playground', who: 'child', face: 'cheer', run: 'cheer', emote: '!',
      t: '동네 벼룩시장에 안 쓰는 장난감을 내놓고 {아이} 혼자 팔아 보게 했다. 값도 자기가 정해서 써 붙이더니 점심 전에 다 팔고 뛰어왔다.',
      say: '벼룩시장에서 {아이}은/는 값도 혼자 정하고 장난감도 혼자 다 팔았다.' },

    { mark: '맡기기', like: 1, st: [1], if: (s) => has(s, 'academy'), place: 'academy', who: 'teacher', face: 'focus', run: 'write', emote: '반짝',
      t: '이번 주 숙제는 몇 쪽을 풀지 각자 정하라고 학원 선생님이 말씀하셨다. {아이}은/는 전에 내주시던 것보다 많이 적어 내고 그걸 다 풀어 갔다.',
      say: '학원에서 숙제 양을 각자 정하게 한 주에 {아이}은/는 전보다 더 많이 풀어 갔다.' },
    { mark: '맡기기', like: 1, st: [1], if: withPals, place: 'street', who: 'friend', face: 'giggle', run: 'walk', emote: '♪',
      t: '{친구} 생일에 어디 가서 뭘 할지 정하는 일을 {아이}이/가 맡았다. 버스 시간에 식당 자리까지 혼자 알아보더니 저녁에 들어와서 한참 자랑을 했다.',
      say: '친구들이 {친구} 생일 계획을 맡기자 {아이}은/는 버스 시간에 식당까지 다 알아봤다.' },
    { mark: '맡기기', like: 1, st: [1], place: 'kitchenNight', who: 'me', face: 'proud', run: 'rest', emote: '♥', light: 'night',
      t: '볼일이 길어져서 저녁은 알아서 먹으라고 전화했다. 밤에 들어오니 {아이}이/가 김치볶음밥을 해 먹고 내 것까지 한 그릇 덜어 놓았다.',
      say: '저녁을 알아서 먹으라고 한 날 {아이}은/는 밥을 볶아서 내 것까지 남겨 놓았다.' },

    { mark: '맡기기', like: 1, st: [2, 3], place: 'hospital', who: 'grandma', face: 'home', run: 'talk', emote: '♥',
      t: '할머니 눈 검사 날 이모가 갑자기 못 오게 돼서 {아이}한테 부탁했다. 접수부터 약 타는 것까지 혼자 다 해 드리고 할머니를 댁까지 모셔다드렸다.',
      say: '할머니를 병원에 혼자 모시고 간 {아이}은/는 접수부터 약까지 알아서 다 챙겼다.' },
    { mark: '맡기기', like: 1, st: [2], if: atSchool, place: 'classroom', who: 'teacher', face: 'focus', run: 'write', emote: '!',
      t: '담임 선생님이 자습 계획표 검사를 그만하고 알아서들 하라고 하셨다. 검사할 때는 대충 채워 내던 {아이}이/가 요즘은 정말로 할 일을 적어 둔다.',
      say: '선생님이 계획표 검사를 그만두신 뒤에 {아이}은/는 계획을 더 제대로 적는다.' },
    { mark: '맡기기', like: 1, st: [2, 3], if: together, place: 'desk', who: 'partner', face: 'focus', run: 'write', emote: '반짝', light: 'night',
      t: '컴퓨터가 안 켜져서 기사님을 부르려는데 {짝}이/가 {아이}한테 맡겨 보자고 했다. {아이}은/는 저녁도 미루고 붙들고 있더니 자기 전에 고쳐 놓았다.',
      say: '고장 난 컴퓨터를 {짝}이/가 맡겼더니 {아이}은/는 저녁도 미루고 혼자 고쳐 놓았다.' },
  )
  // 맡기기: 혼자 해 보라고 하면 막막해하는 아이
  clueBook.push(
    { mark: '맡기기', like: -1, st: [0], if: atSchool, place: 'desk', who: 'child', face: 'uneasy', run: 'write', emote: '땀',
      t: '아무거나 마음대로 그려 오라는 학교 숙제가 있었다. {아이}은/는 저녁 내내 연필만 깎다가 흰 종이를 그대로 가방에 넣었다.',
      say: '마음대로 그려 오라는 숙제를 받은 {아이}은/는 저녁 내내 아무것도 못 그렸다.' },
    { mark: '맡기기', like: -1, st: [0], place: 'store', who: 'grandma', face: 'uneasy', run: 'walk', emote: '...',
      t: '할머니가 편의점에서 먹고 싶은 걸 알아서 고르라고 하셨다. {아이}이/가 몇 바퀴를 돌고도 빈손으로 와서 할머니가 하나 집어 주셨다.',
      say: '할머니가 과자를 알아서 고르라고 하신 날 {아이}은/는 끝내 못 골랐다.' },
    { mark: '맡기기', like: -1, st: [0], if: together, place: 'room', who: 'partner', face: 'uneasy', run: 'talk', emote: '땀',
      t: '{짝}이/가 장난감 상자를 알아서 정리해 보라고 했다. {아이}은/는 다 쏟아 놓고 앉아만 있다가, 칸마다 뭘 넣을지 말해 주니 금방 끝냈다.',
      say: '장난감을 쏟아 놓고 앉아만 있던 {아이}이/가 칸마다 뭘 넣을지 말해 주니 금방 치웠다.' },

    { mark: '맡기기', like: -1, st: [1], if: (s) => has(s, 'academy'), place: 'academy', who: 'teacher', face: 'uneasy', run: 'write', emote: '...',
      t: '학원 자습 시간에 선생님이 오늘은 각자 부족한 걸 하라고 하셨다. {아이}은/는 문제집을 이것저것 폈다 덮었다 하다가 한 장도 못 풀고 왔다.',
      say: '학원에서 각자 부족한 걸 하라고 한 날 {아이}은/는 한 장도 못 풀고 왔다.' },
    { mark: '맡기기', like: -1, st: [1], if: (s) => atSchool(s) && withPals(s), place: 'chat', who: 'friend', face: 'uneasy', run: 'phone', emote: '땀',
      t: '모둠 발표 자료를 {아이}이/가 혼자 만들기로 했는데 3일째 제목 글씨만 바꾸고 있다. 보다 못한 {친구}이/가 쓸 내용을 정해서 보내 줬다.',
      say: '발표 자료를 혼자 맡은 {아이}은/는 3일 동안 제목 글씨만 바꾸고 있었다.' },
    { mark: '맡기기', like: -1, st: [1], place: 'street', who: 'child', face: 'uneasy', run: 'phone', emote: '?',
      t: '우체국에 가서 이모한테 택배를 부치고 오라고 {아이}을/를 혼자 보냈다. 무슨 종이에 뭘 써야 하냐고 전화가 오더니 조금 뒤에 상자를 그대로 들고 돌아왔다.',
      say: '우체국에 혼자 간 {아이}은/는 뭘 써야 할지 몰라서 택배 상자를 그대로 들고 왔다.' },

    { mark: '맡기기', like: -1, st: [2, 3], if: (s) => has(s, 'tutor'), place: 'door', who: 'tutor', face: 'uneasy', run: 'talk', emote: '...',
      t: '풀고 싶은 데를 알아서 풀어 오라는 과외 숙제를 {아이}은/는 하나도 못 했다. 다음부터는 몇 쪽인지 정해 달라고 선생님한테 부탁까지 했다.',
      say: '알아서 풀어 오라는 과외 숙제를 못 한 {아이}은/는 쪽수를 정해 달라고 부탁했다.' },
    { mark: '맡기기', like: -1, st: [2], if: atSchool, place: 'classroom', who: 'teacher', face: 'focus', run: 'write', emote: '!',
      t: '탐구 보고서 주제를 마음대로 정하라는 말에 {아이}은/는 보름 동안 시작도 못 했다. 선생님이 둘 중에 고르라고 하시니 그날 바로 쓰기 시작했다.',
      say: '보고서 주제를 못 정하던 {아이}은/는 선생님이 둘 중에 고르라고 하시자 바로 시작했다.' },
    { mark: '맡기기', like: -1, st: [2, 3], place: 'store', who: 'child', face: 'startled', run: 'phone', emote: '땀',
      t: '이모가 {아이}한테 가게를 맡기고 은행에 갔는데 몇 분마다 전화가 왔다. 봉투는 어디 있는지, 이건 얼마인지 자꾸 물어서 이모가 일도 못 보고 돌아왔다.',
      say: '이모 가게를 혼자 보던 {아이}은/는 몇 분마다 이모한테 전화해서 물었다.' },
  )
  // 묻기: 까닭을 물어 주면 끝까지 설명하는 아이
  clueBook.push(
    { mark: '묻기', like: 1, st: [0], if: (s) => s.area !== 5, place: 'playground', who: 'guard', face: 'cheer', run: 'talk', emote: '!',
      t: '분리수거장에서 상자를 뒤지는 {아이}한테 경비 아저씨가 왜 그러냐고 물으셨다. {아이}은/는 길고양이 집을 지을 거라며 그림까지 그려서 보여 드리고 큰 상자를 얻어 왔다.',
      say: '상자를 왜 뒤지냐는 경비 아저씨한테 {아이}은/는 고양이 집 그림까지 그려 가며 말했다.' },
    { mark: '묻기', like: 1, st: [0], if: atSchool, place: 'classroom', who: 'teacher', face: 'home', run: 'talk', emote: '♪',
      t: '자리를 바꾸고 싶다는 말에 담임 선생님이 까닭부터 물어보셨다. {아이}은/는 칠판이 안 보이는 것부터 또박또박 말했고 그날 바로 자리를 바꿨다.',
      say: '담임 선생님이 까닭을 물어보시자 {아이}은/는 왜 자리를 바꾸고 싶은지 또박또박 말했다.' },
    { mark: '묻기', like: 1, st: [0], place: 'dinner', who: 'grandma', face: 'giggle', run: 'talk', emote: '♪',
      t: '국이 다 식을 때까지 {아이} 얘기가 안 끝났다. 할머니가 콩나물은 왜 안 먹느냐고 한마디 물으셨는데, 씹는 소리가 싫다는 것부터 할 말이 줄줄이 나왔다.',
      say: '콩나물을 왜 안 먹냐고 할머니가 물으신 날 {아이}은/는 국이 식도록 떠들었다.' },

    { mark: '묻기', like: 1, st: [1], if: (s) => has(s, 'academy'), place: 'academy', who: 'teacher', face: 'focus', run: 'talk', emote: '반짝',
      t: '{아이}이/가 학원에서 자기가 어디를 틀렸는지 스스로 찾았다. 선생님이 왜 이렇게 풀었냐고 물으셔서 칠판 앞에서 한 줄씩 설명하다가 알아챘다.',
      say: '{아이}은/는 왜 이렇게 풀었냐는 학원 선생님 말씀에 대답하다가 틀린 데를 스스로 찾았다.' },
    { mark: '묻기', like: 1, st: [1], if: withPals, place: 'playground', who: 'friend', face: 'home', run: 'talk', emote: '♪',
      t: '같이 오기로 하고 혼자 와 버린 {아이}한테 {친구}이/가 찾아와서 왜 그랬냐고 물었다. 둘이 그네에 앉아 한참 얘기하더니 웃으면서 떡볶이를 먹으러 갔다.',
      say: '혼자 먼저 와 버린 {아이}은/는 {친구}이/가 왜 그랬냐고 묻자 다 말하고 화해했다.' },
    { mark: '묻기', like: 1, st: [1], if: together, place: 'living', who: 'partner', face: 'cheer', run: 'talk', emote: '!', light: 'night',
      t: '{아이}이/가 머리를 노랗게 물들이고 싶다는데 나는 안 된다고만 했다. {짝}이/가 왜 하고 싶으냐고 묻자 {아이}은/는 사진까지 찾아와서 한 시간을 얘기했다.',
      say: '왜 염색을 하고 싶냐고 {짝}이/가 물은 날 {아이}은/는 사진까지 찾아와서 얘기했다.' },

    { mark: '묻기', like: 1, st: [2], if: atSchool, place: 'hallway', who: 'teacher', face: 'focus', run: 'talk', emote: '!',
      t: '사회 선생님이랑 얘기하느라 {아이}이/가 급식을 맨 마지막에 먹었다. 왜 그런 답을 썼냐고 선생님이 물으셔서 수업이 끝나고도 둘이 한참 더 얘기했다.',
      say: '사회 선생님이 왜 그런 답을 썼냐고 물으신 날 {아이}은/는 급식도 미루고 얘기했다.' },
    { mark: '묻기', like: 1, st: [2, 3], place: 'grandma', who: 'grandma', face: 'quiet', run: 'talk', emote: '♥',
      t: '나는 빨리 자라고만 했는데 할머니는 왜 그렇게 늦게 자느냐고 물으셨다. {아이}은/는 밤에 더 잘 외워진다는 것부터 요즘 걱정까지 할머니께 다 말했다.',
      say: '할머니가 왜 늦게 자느냐고 물으시자 {아이}은/는 요즘 걱정까지 다 털어놨다.' },
    { mark: '묻기', like: 1, st: [2, 3], if: (s) => s.area !== 5, place: 'elevator', who: 'moms', face: 'home', run: 'talk', emote: '♪',
      t: '엘리베이터에서 {이웃} 엄마가 {아이}한테 무슨 과에 가고 싶은지, 왜 거기인지 물었다. {아이}은/는 우리 층에 와서도 문을 잡고 서서 계속 대답했다.',
      say: '왜 그 과에 가고 싶냐고 {이웃} 엄마가 묻자 {아이}은/는 문을 잡고 서서 계속 대답했다.' },
  )
  // 묻기: 자꾸 물으면 입을 닫는 아이
  clueBook.push(
    { mark: '묻기', like: -1, st: [0], place: 'grandma', who: 'grandma', face: 'sulky', run: 'rest', emote: '...',
      t: '무릎이 까져서 온 {아이}한테 할머니가 어쩌다 넘어졌느냐고 자꾸 물으셨다. 이불 속에 들어간 {아이}은/는 할머니가 전을 부치러 가신 뒤에야 나왔다.',
      say: '무릎이 까진 날 할머니가 자꾸 까닭을 물으시자 {아이}은/는 이불 속에 숨었다.' },
    { mark: '묻기', like: -1, st: [0], if: atSchool, place: 'classroom', who: 'teacher', face: 'quiet', run: 'rest', emote: '땀',
      t: '준비물이 왜 없냐고 담임 선생님이 물으셨는데 {아이}은/는 고개만 숙이고 있었다. 집에 두고 왔다고 하면 되는데 그 말이 안 나왔나 보다.',
      say: '준비물이 왜 없냐는 담임 선생님 말씀에 {아이}은/는 고개만 숙이고 있었다.' },
    { mark: '묻기', like: -1, st: [0], place: 'carBack', who: 'moms', face: 'quiet', run: 'ride', emote: '...',
      t: '{이웃} 엄마가 {아이}과/와 나를 차로 데려다줬다. 오는 내내 요즘 누구랑 노는지, 왜 걔랑 노는지 묻자 떠들던 {아이}이/가 내릴 때까지 창밖만 봤다.',
      say: '{이웃} 엄마 차에서 떠들던 {아이}은/는 왜 걔랑 노냐는 질문이 이어지자 창밖만 봤다.' },

    { mark: '묻기', like: -1, st: [1], if: (s) => has(s, 'academy'), place: 'academy', who: 'teacher', face: 'uneasy', run: 'walk', emote: '땀',
      t: '학원을 하루 빠졌더니 선생님이 {아이}만 보면 왜 빠졌냐고 물으신다. {아이}은/는 쉬는 시간마다 물통을 들고 복도에 나가서 종이 울려야 들어온다.',
      say: '{아이}은/는 왜 빠졌냐고 묻는 학원 선생님을 피해 쉬는 시간마다 복도에 나가 있었다.' },
    { mark: '묻기', like: -1, st: [1], place: 'dinner', who: 'me', face: 'sulky', run: 'talk', emote: '...', light: 'night',
      t: '저녁을 먹다가 표정이 안 좋길래 {아이}한테 왜 그러냐고 자꾸 물었다. {아이}은/는 밥을 남기고 들어갔고, 방문 앞에 가서 또 물으니 안에서 불을 꺼 버렸다.',
      say: '저녁 먹다가 왜 그러냐고 자꾸 물은 날 {아이}은/는 밥을 남기고 들어가 버렸다.' },
    { mark: '묻기', like: -1, st: [1], if: (s) => atSchool(s) && withPals(s), place: 'classroom', who: 'friend', face: 'uneasy', run: 'talk', emote: '땀',
      t: '{아이}이/가 이마에 반창고를 붙이고 간 날 반 애들이 오전 내내 왜 그러냐고 물었다. {아이}은/는 몇 번 대답하다가 점심시간에 화장실에 가서 떼어 버렸다.',
      say: '이마에 왜 반창고를 붙였냐는 말을 자꾸 듣던 {아이}은/는 그냥 떼어 버렸다.' },

    { mark: '묻기', like: -1, st: [2], if: (s) => atSchool(s) && withPals(s), place: 'counsel', who: 'teacher', face: 'quiet', run: 'talk', emote: '...',
      t: '담임 선생님이 상담에서 가고 싶은 과를 왜 골랐냐고 캐물으시자 {아이}은/는 모르겠다고만 했다. 밤에는 {친구}이랑/랑 통화하면서 그 과 얘기로 한 시간을 떠들었다.',
      say: '왜 그 과에 가고 싶냐고 캐물으시는 담임 선생님한테 {아이}은/는 모르겠다고만 했다.' },
    { mark: '묻기', like: -1, st: [2, 3], place: 'room', who: 'child', face: 'sulky', run: 'phone', emote: '...', light: 'night',
      t: '이모가 전화해서 공부는 잘되냐, 목소리에 왜 힘이 없냐고 물었다. {아이}은/는 네, 아니요만 하다가 배터리가 없다며 끊었다. 폰은 충전 중이었다.',
      say: '목소리에 왜 힘이 없냐는 이모 전화를 {아이}은/는 배터리가 없다며 끊어 버렸다.' },
    { mark: '묻기', like: -1, st: [2, 3], place: 'carBack', who: 'me', face: 'sleepy', run: 'ride', emote: 'zzz',
      t: '택시 기사님이 어느 대학에 갈 거냐, 왜 거기냐고 {아이}한테 계속 물으셨다. {아이}이/가 눈을 감고 자는 척하는 바람에 내가 대신 대답했다.',
      say: '왜 그 대학이냐고 계속 묻는 택시 안에서 {아이}은/는 눈을 감고 자는 척했다.' },
  )
  // 웃기: 농담 한마디에 풀리는 아이
  clueBook.push(
    { mark: '웃기', like: 1, st: [0], place: 'grandma', who: 'grandma', face: 'giggle', run: 'talk', emote: '♪',
      t: '{아이}이/가 할머니 댁 화분을 깨고 꼼짝도 못 했다. 할머니가 화분에 발이 달렸나 보다고 웃으시니까 {아이}도 따라 웃으면서 흙을 쓸어 담았다.',
      say: '화분을 깨고 꼼짝 못 하던 {아이}이/가 할머니 농담 한마디에 웃으면서 흙을 치웠다.' },
    { mark: '웃기', like: 1, st: [0], if: atSchool, place: 'classroom', who: 'teacher', face: 'cheer', run: 'talk', emote: '!',
      t: '{아이}이/가 학교에서 발표를 끝까지 하고 왔다. 말이 꼬여서 울먹거렸는데 담임 선생님이 첫 수업 날 자기 이름도 잘못 말했다고 하셔서 웃음이 터졌다고 한다.',
      say: '담임 선생님이 웃긴 실수담을 들려주시자 {아이}은/는 울먹이다 말고 발표를 끝까지 했다.' },
    { mark: '웃기', like: 1, st: [0], if: together, place: 'riverBike', who: 'partner', face: 'giggle', run: 'cheer', emote: '♪',
      t: '자전거에서 넘어진 {아이}이/가 다시는 안 탄다고 화를 냈다. {짝}이/가 옆에 벌렁 드러누워 같이 앓는 소리를 내니 깔깔 웃고 도로 올라탔다.',
      say: '{짝}이/가 옆에 드러누워 앓는 소리를 내자 {아이}은/는 깔깔 웃고 다시 자전거를 탔다.' },

    { mark: '웃기', like: 1, st: [1], if: (s) => atSchool(s) && withPals(s), place: 'field', who: 'friend', face: 'giggle', run: 'cheer', emote: '♪',
      t: '체육 시간에 {아이}이/가 헛발질을 하자 {친구}이/가 똑같이 따라 하며 놀렸다. 얼굴이 빨개졌던 {아이}은/는 저녁까지 그 흉내를 내면서 웃었다.',
      say: '체육 시간 헛발질을 {친구}이/가 따라 하며 놀렸는데 {아이}은/는 저녁까지 웃었다.' },
    { mark: '웃기', like: 1, st: [1], if: (s) => has(s, 'academy'), place: 'academy', who: 'teacher', face: 'giggle', run: 'write', emote: '♪',
      t: '자꾸 틀려서 연필을 놓은 {아이}한테 학원 선생님이 틀린 개수로는 네가 일등이라고 하셨다. {아이}은/는 픽 웃더니 답을 지우고 처음부터 다시 풀었다.',
      say: '틀린 개수로는 일등이라는 학원 선생님 농담에 {아이}은/는 픽 웃고 다시 풀었다.' },
    { mark: '웃기', like: 1, st: [1], place: 'dinner', who: 'me', face: 'giggle', run: 'talk', emote: '♪', light: 'night',
      t: '생선을 새까맣게 태워 놓고 오징어 먹물 요리라고 우겼다. 오후 내내 한마디도 안 하던 {아이}이/가 웃으면서 젓가락을 들었다.',
      say: '탄 생선을 먹물 요리라고 내가 우기자 말도 안 하던 {아이}이/가 웃으면서 먹었다.' },

    { mark: '웃기', like: 1, st: [2], if: atSchool, place: 'classroom', who: 'teacher', face: 'giggle', run: 'talk', emote: '♪', light: 'night',
      t: '야자 시간에 졸던 {아이}한테 담임 선생님이 코 고는 소리에 옆 반도 깼다고 하셨다. 다 같이 웃은 뒤에 {아이}은/는 세수하고 와서 끝까지 남아 있었다.',
      say: '야자 때 졸던 {아이}은/는 담임 선생님이 농담으로 깨우시자 웃고 끝까지 남았다.' },
    { mark: '웃기', like: 1, st: [2, 3], place: 'room', who: 'child', face: 'giggle', run: 'phone', emote: '♪', light: 'night',
      t: '사촌이랑 통화하는 {아이} 방에서 낄낄대는 소리가 났다. 채점하고 나서 밥도 안 먹겠다더니, 사촌이 예전에 답을 다 밀려 썼다는 얘기를 듣고는 밥을 달라고 나왔다.',
      say: '밥도 안 먹겠다던 {아이}은/는 사촌이 시험 망친 얘기를 웃기게 해 주자 밥을 찾았다.' },
    { mark: '웃기', like: 1, st: [2, 3], if: (s) => together(s) && !on(s, 'jobless'), place: 'living', who: 'partner', face: 'giggle', run: 'walk', emote: '!',
      t: '{짝}이/가 자기도 늦었다며 바지를 거꾸로 입고 뛰어다녔다. 왜 안 깨웠냐고 온 집에 짜증을 내던 {아이}이/가 그걸 보고 웃느라 더는 화를 못 냈다.',
      say: '{짝}이/가 바지를 거꾸로 입고 뛰어다닌 아침에 {아이}은/는 짜증 내다 말고 웃었다.' },
  )
  // 웃기: 농담으로 넘기면 무시당했다고 느끼는 아이
  clueBook.push(
    // 마지막 젖니(a-tooth)가 빠진 집에서는 이가 또 흔들리지 않는다.
    { mark: '웃기', like: -1, st: [0], if: (s) => together(s) && s.seen?.['a-tooth'] == null, place: 'living', who: 'partner', face: 'uneasy', run: 'talk', emote: '...',
      t: '이가 흔들려서 겁이 난 {아이}한테 {짝}이/가 할머니 틀니를 빌려야겠다고 놀렸다. {아이}은/는 진짜로 묻는 거라면서 눈물을 글썽였다.',
      say: '흔들리는 이를 걱정하던 {아이}은/는 {짝}이/가 농담으로 받자 눈물을 글썽였다.' },
    { mark: '웃기', like: -1, st: [0], place: 'dinner', who: 'grandma', face: 'sulky', run: 'rest', emote: '...',
      t: '키우던 달팽이가 죽었다는 {아이} 말에 할머니가 다음에는 소를 키우라며 웃으셨다. 늘 할머니 옆에 앉던 {아이}이/가 그날은 멀찍이 앉아 밥만 먹었다.',
      say: '달팽이가 죽은 날 할머니가 우스갯소리를 하시자 {아이}은/는 멀찍이 떨어져 앉았다.' },
    { mark: '웃기', like: -1, st: [0], place: 'wayHome', who: 'moms', face: 'sulky', run: 'walk', emote: '욱',
      t: '{이웃} 엄마가 {아이}을/를 보고 먹은 밥이 다 어디로 갔냐고, 키가 그대로라고 웃었다. {아이}은/는 인사도 안 하고 집에 와서 키부터 쟀다.',
      say: '키가 그대로라는 {이웃} 엄마 농담에 {아이}은/는 인사도 안 하고 집에 와 버렸다.' },

    { mark: '웃기', like: -1, st: [1], if: withPals, place: 'chat', who: 'friend', face: 'uneasy', run: 'phone', emote: '...',
      t: '{아이}이/가 고민을 길게 써서 보냈는데 {친구}이/가 웃긴 사진 한 장으로 답했다. 그 뒤로 이틀 동안 {친구}이/가 뭘 보내도 {아이}은/는 읽지 않았다.',
      say: '고민을 보냈다가 웃긴 사진을 받은 {아이}은/는 이틀 동안 {친구} 메시지를 안 읽었다.' },
    { mark: '웃기', like: -1, st: [1], if: atSchool, place: 'field', who: 'teacher', face: 'uneasy', run: 'talk', emote: '땀',
      t: '{아이}이/가 저녁까지 분하다고 했다. 달리기에서 꼴찌로 들어왔는데 체육 선생님이 거북이랑 뛰었냐고 하셔서 다른 애들이 다 웃었다는 것이다.',
      say: '달리기에서 꼴찌를 한 날 체육 선생님이 농담을 하시자 {아이}은/는 저녁까지 분해했다.' },
    { mark: '웃기', like: -1, st: [1], place: 'living', who: 'me', face: 'sulky', run: 'talk', emote: '욱',
      t: '버스 카드가 없어졌다고 하길래 카드가 혼자 버스 타고 갔나 보다고 했다. {아이}은/는 지금 그게 웃기냐고 쏘아붙이고 방에 들어가서 혼자 찾았다.',
      say: '버스 카드를 찾던 {아이}은/는 내가 던진 농담에 그게 웃기냐고 쏘아붙였다.' },

    { mark: '웃기', like: -1, st: [2], if: atSchool, place: 'counsel', who: 'teacher', face: 'quiet', run: 'talk', emote: '...',
      t: '상담에서 {아이}이/가 잠이 안 온다고 하자 담임 선생님이 “나는 너무 잘 자서 탈인데” 하고 웃으셨다. {아이}은/는 적어 간 질문도 안 꺼내고 나왔다.',
      say: '잠이 안 온다는 말을 담임 선생님이 웃어넘기시자 {아이}은/는 상담을 일찍 끝냈다.' },
    { mark: '웃기', like: -1, st: [2, 3], place: 'dinner', who: 'grandma', face: 'uneasy', run: 'talk', emote: '...',
      t: '할머니가 대학 떨어지면 같이 고추나 심자고 웃으셨다. {아이}이/가 숟가락을 내려놓고 물었다. “할머니도 내가 떨어질 것 같아요?”',
      say: '할머니가 대학 떨어지면 고추나 심자고 웃으시자 {아이}은/는 숟가락을 내려놓았다.' },
    { mark: '웃기', like: -1, st: [2, 3], if: together, place: 'door', who: 'partner', face: 'sulky', run: 'walk', emote: '욱',
      t: '{아이}이/가 대꾸도 없이 가방을 싸서 도서관으로 갔다. 하나도 안 외워진다고 한숨을 쉬는데 {짝}이/가 그 나이에 벌써 그러면 어쩌냐고 웃어서 그런 것 같다.',
      say: '안 외워진다고 한숨 쉬던 {아이}은/는 {짝}이/가 웃어넘기자 가방을 싸서 나갔다.' },
  )
}
