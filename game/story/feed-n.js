'use strict'
// 둘째를 키우는 집의 흐르는 줄. 줄 번호가 저장에 남으므로 뒤에만 덧붙인다.
// own 은 그 집에서만 나오는 줄이 다른 줄보다 먼저 뽑히게 하는 몫이다(course.js 의 feedLine).
// 첫째가 군대에 가 있는 동안(bigArmy, stories-n.js)에는 집에 오거나 아무 때나 전화하는 줄이 나오지 않는다.
const linesN = (() => {
  const home = elderKid,
    big = (s) => s.elder || {},
    army = (s) => elderKid(s) && on(s, 'bigArmy'),
    // 첫째가 집에 오갈 수 있는 때. 그 가운데 사이가 괜찮은 집과 멀어진 집을 가른다.
    free = (s) => elderKid(s) && !on(s, 'bigArmy'),
    near = (s) => free(s) && !big(s).far,
    far = (s) => free(s) && !!big(s).far,
    // 대학에 다니는 동안과 회사에 다니는 동안(stories-n.js 와 같은 셈)
    student = (s) => free(s) && !!big(s).college && year(s) < (big(s).girl ? 6 : 7),
    worker = (s) => free(s) && (!!big(s).hired || year(s) >= (big(s).girl ? 7 : 8)),
    sister = (s) => elderKid(s) && +!!big(s).girl === s.family.girl,
    album = (s) => elderKid(s) && on(s, 'ownAlbum')
  return [
    // ── 주말: 첫째가 오는 날과 안 오는 날
    { act: 'weekend', if: near, place: 'kitchen', who: 'firstKid', face: 'giggle', run: 'talk', emote: '♪', t: '{첫째}이/가 와서 냉장고를 열더니 “나 있을 때는 이런 거 없었는데” 했다. {아이}이/가 자기 거라며 요구르트 세 개를 방으로 들고 갔다.' },
    { act: 'weekend', if: near, place: 'living', who: 'firstKid', face: 'sulky', run: 'talk', emote: '욱', t: '{첫째}이/가 오자마자 소파 끝자리에 누웠다. 이제 거기는 {아이} 자리다. 둘이 한 시간을 다투다가 반씩 앉았다.' },
    { act: 'weekend', st: [0, 1], if: near, place: 'outside:1', who: 'firstKid', face: 'cheer', run: 'walk', emote: '♪', fx: '친구+1', t: '{첫째}이/가 {아이}을/를 데리고 마트에 갔다. 두부를 사 오랬는데 과자 네 봉지를 사 왔다. 두부는 깜빡했단다.' },
    { act: 'weekend', if: near, place: 'door', who: 'meOnly', run: 'walk', emote: '...', light: 'dusk', t: '{첫째}이/가 일요일 저녁에 반찬 통을 들고 돌아갔다. 온 집이 시끄럽더니 문이 닫히자마자 조용하다. 반찬 통은 이번에도 안 돌아오겠지.' },
    { act: 'weekend', if: far, place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', t: '{첫째}이/가 온다고 해서 밥을 한 그릇 더 펐는데 못 온다고 문자가 왔다. {아이}이/가 그 밥까지 다 먹었다.' },
    { act: 'weekend', lean: 'social', if: far, place: 'living', who: 'child', face: 'home', run: 'phone', emote: '♪', fx: '신뢰+1', t: '{아이}이/가 {첫째}이랑/랑 영상 통화를 하다가 휴대폰을 나한테 불쑥 내밀었다. {첫째}도 나도 놀라서 밥 먹었냐고만 물었다.' },
    { act: 'weekend', if: far, place: 'room', who: 'meOnly', run: 'rest', emote: '...', light: 'day', t: '{첫째} 방 창문을 열어 놓고 청소기를 돌렸다. 아무도 안 자는 방인데 먼지는 왜 이렇게 쌓이는지 모르겠다.' },
    { act: 'weekend', lean: 'social', st: [1, 2], if: near, place: 'living', who: 'firstKid', face: 'giggle', run: 'talk', emote: '♪', fx: '스트레스-1', t: '{아이}이랑/랑 {첫째}이/가 거실에서 나 흉내를 내며 논다. {첫째}은/는 잔소리하는 걸, {아이}은/는 코 고는 걸 맡았다. 둘 다 너무 똑같다.' },
    { act: 'weekend', if: worker, place: 'snack', who: 'firstAll', face: 'cheer', run: 'cheer', emote: '♥', t: '{첫째}이/가 밥값을 냈다. 말리는 척만 했다. {아이}이/가 {형}이/가 사는 줄 알았으면 제일 비싼 걸 시켰을 거라고 아쉬워한다.' },
    { act: 'weekend', st: [0, 1], if: student, place: 'univSpring', who: 'firstKid', face: 'startled', run: 'walk', emote: '!', fx: '의욕+1', t: '{첫째} 학교에 {아이}을/를 데리고 갔다. {아이}은/는 학생 식당 돈가스가 급식보다 맛있다면서 자기도 대학에 가겠다고 한다.' },
    { act: 'weekend', st: [1, 2], if: free, place: 'room', who: 'child', face: 'focus', run: 'talk', emote: '?', t: '{아이}이/가 {첫째} 방에서 옛날 학생증을 찾아 왔다. 사진이 지금 자기랑 똑같다고 한다. 머리 모양은 {첫째}이/가 더 이상했다.' },

    // ── 나
    { act: 'me', if: home, place: 'living', who: 'meOnly', run: 'rest', emote: '땀', t: '{아이}을/를 {첫째} 이름으로 불렀다. 오늘만 두 번째다. {아이}은/는 이제 고쳐 주지도 않고 그냥 대답한다.' },
    { act: 'me', if: home, place: 'office', who: 'meOnly', run: 'phone', emote: '...', light: 'day', t: '회사 서류에 자녀 이름을 적는데 {첫째} 이름만 쓰고 넘길 뻔했다. {아이} 이름을 쓸 칸이 바로 밑에 있었다.' },
    { act: 'me', st: [0, 1], if: home, place: 'office', who: 'meOnly', run: 'talk', emote: '땀', light: 'day', t: '회사 후배가 두 번째 키울 때는 쉽냐고 물었다. {첫째} 때 알던 게 {아이}한테는 하나도 안 맞는다고 했다.' },
    { act: 'me', if: home, place: 'kitchenNight', who: 'meOnly', run: 'write', emote: '...', light: 'night', t: '일기를 쓰고 보니 한 쪽이 다 {첫째} 걱정이다. {아이}이/가 읽으면 서운할까 봐 {아이} 칭찬을 급하게 두 줄 더 적었다.' },
    { act: 'me', if: near, place: 'office', who: 'meOnly', run: 'phone', emote: '♥', light: 'day', fx: '체력+1', t: '점심시간에 {첫째}이/가 자기가 끓인 김치찌개 사진을 보냈다. 물이 너무 많아 보였지만 맛있겠다고 답했다.' },
    { act: 'me', if: far, place: 'office', who: 'meOnly', run: 'phone', emote: '...', light: 'day', t: '{첫째}한테 뭐 하냐고 썼다가 지웠다. 비 오니까 우산 챙기라고 다시 썼다가 그것도 지웠다. 점심시간이 다 갔다.' },
    { act: 'me', if: far, place: 'kitchenNight', who: 'meOnly', run: 'phone', emote: '!', light: 'night', fx: '짜증-1', t: '밤에 {첫째}한테서 전화가 왔다. 잘못 눌렀다고 하는데 바로 안 끊고 {아이} 안부를 물었다. 4분을 통화했다.' },
    { act: 'me', lean: 'detail', st: [0], if: army, place: 'living', who: 'meOnly', run: 'phone', emote: '♥', t: '훈련소에서 올린 사진을 넓혀 가며 {첫째}을/를 찾았다. 다들 머리를 깎아서 누가 누군지 모르겠다. {아이}이/가 귀를 보고 찾아냈다.' },
    { act: 'me', if: army, place: 'living', who: 'meOnly', run: 'phone', emote: '♪', light: 'night', t: '저녁에 부대에서 {첫째}이/가 전화했다. 살이 쪘다고 한다. 옆에서 {아이}이/가 살찐 얼굴 좀 보여 달라고 소리를 질렀다.' },
    { act: 'me', if: army, months: [12, 1, 2], place: 'door', who: 'meOnly', run: 'rest', emote: '...', light: 'snow', t: '눈이 오면 {첫째} 생각부터 난다. 부대에서 하루 종일 눈을 치운다고 했다. {아이}은/는 학교가 쉬는지부터 찾아본다.' },
    { act: 'me', st: [1, 2], if: home, place: 'desk', who: 'meOnly', run: 'write', emote: '?', light: 'night', t: '{첫째} 때 적어 둔 입시 공책을 펴 봤다. 바뀐 게 많아서 반은 못 쓴다. 쓸모 있는 건 ‘밥 잘 챙길 것’ 하나다.' },
    { act: 'me', if: worker, place: 'office', who: 'meOnly', run: 'talk', emote: '♪', light: 'day', t: '박 부장이 우리 {첫째}은/는 잘 다니냐고 물었다. 회사 일이라면 이제 {첫째}이랑/랑 할 말이 많다. 둘이 상사 흉을 본다.' },
    { act: 'me', st: [2], if: worker, place: 'living', who: 'meOnly', run: 'phone', emote: '♥', fx: '체력+1', t: '{첫째}이/가 월급날이라며 영양제를 보내 왔다. {아이} 것도 한 통 들어 있다. 고3 때 내가 먹이던 거하고 같은 상표다.' },

    // ── 짝
    { act: 'partner', if: near, place: 'kitchen', who: 'partnerOnly', run: 'phone', emote: '♪', t: '{짝}이/가 {첫째}한테 줄 반찬을 싸다가 우리 먹을 것까지 다 담았다. 저녁에 {아이}이/가 우리 집은 반찬이 없냐고 한다.' },
    { act: 'partner', if: home, place: 'living', who: 'couple', run: 'talk', emote: '...', light: 'night', t: '{짝}이랑/랑 {첫째} 어릴 때 영상을 봤다. {아이} 영상도 찾아봤는데 세 개밖에 없다. 둘 다 할 말이 없었다.' },
    { act: 'partner', if: far, place: 'living', who: 'partnerOnly', run: 'phone', emote: '...', light: 'night', t: '{짝}이/가 {첫째}이랑/랑 통화하다가 내가 들어가니까 목소리를 낮췄다. 무슨 얘기냐고 물었더니 별거 아니란다.' },
    { act: 'partner', st: [0, 1], if: home, place: 'store', who: 'partnerOnly', run: 'walk', emote: '돈', fx: '현금-4', t: '{짝}이/가 {아이} 양말을 사면서 버릇처럼 {첫째} 것도 샀다. 집에 와서야 {첫째}이/가 나가 산다는 게 생각났단다.' },
    { act: 'partner', st: [2], if: home, place: 'kitchenNight', who: 'couple', run: 'talk', emote: '♪', light: 'night', fx: '부부+1', t: '{짝}이/가 {아이}까지 나가면 둘이 뭐 하냐고 물었다. {첫째} 나간 날에는 못 했던 얘기다. 일단 등산화부터 사기로 했다.' },
    { act: 'partner', st: [1, 2], if: home, place: 'dinner', who: 'partner', face: 'sulky', run: 'talk', emote: '땀', t: '{짝}이/가 {첫째}은/는 안 그랬다고 말하려다가 {아이} 얼굴을 보고 김치가 맛있다고 했다. {아이}은/는 다 알아들은 얼굴이다.' },
    { act: 'partner', if: army, place: 'living', who: 'partnerOnly', run: 'write', emote: '♥', t: '{짝}이/가 {첫째}한테 편지를 쓴다. 할 말이 없다더니 두 장을 썼다. 반은 밥 얘기고 반은 {아이} 흉이다.' },

    // ── 아침과 학교
    { act: 'morning', st: [0], if: home, place: 'door', who: 'child', face: 'home', run: 'walk', emote: '♪', light: 'day', t: '{아이}이/가 {형} 실내화 가방을 물려받아 들고 갔다. 이름표를 떼지 않아서 선생님이 누구 거냐고 물으셨단다.' },
    { act: 'morning', st: [1], if: home, place: 'door', who: 'me', face: 'sleepy', run: 'talk', emote: '...', light: 'day', t: '{첫째}은/는 세 번 부르면 일어났다. {아이}은/는 한 번만 불러야 한다. 두 번 부르면 이불을 뒤집어쓴다. 나는 그걸 1년이 지나서야 알았다.' },
    { act: 'morning', st: [1, 2], if: near, place: 'kitchen', who: 'child', face: 'giggle', run: 'phone', emote: '♪', light: 'day', t: '아침마다 {첫째}이/가 {아이}한테 ‘일어남?’ 하고 문자를 보낸다. 내가 깨우는 것보다 빨리 일어난다.' },
    { act: 'morning', st: [2], if: home, place: 'door', who: 'me', face: 'home', run: 'talk', emote: '...', light: 'day', t: '{첫째} 때는 아침마다 빠뜨린 게 없는지 하나하나 물었다. {아이}한테는 안 묻기로 했더니 체육복을 두고 갔다.' },
    { act: 'school', st: [0], if: home, place: 'classroom', who: 'child', face: 'proud', run: 'talk', emote: '♪', t: '가족 소개 시간에 {아이}이/가 {형} 얘기만 하고 왔단다. 나는 뭐라고 소개했냐고 물으니 시간이 모자랐다고 한다.' },
    { act: 'school', st: [1], if: (s) => home(s) && big(s).area === s.area, place: 'hallway', who: 'child', face: 'shy', run: 'walk', emote: '!', t: '{아이}이/가 학교 복도에 걸린 옛날 사진에서 {첫째}을/를 찾았다. 눈을 감고 있더란다. 친구들한테는 아직 말 안 했다고 한다.' },
    { act: 'school', lean: 'love1', st: [1, 2], if: home, place: 'classroom', who: 'child', face: 'focus', run: 'write', emote: '♪', fx: '꾸준+1', t: '{첫째}이/가 {아이}한테 필기는 색을 세 가지만 쓰라고 알려 줬다. {아이}은/는 형광펜 열두 자루를 {첫째}한테 팔았다고 한다.' },
    { act: 'school', st: [1, 2], if: home, place: 'cafeteria', who: 'friend', face: 'giggle', run: 'talk', emote: '♪', fx: '친구+1', t: '{친구}이/가 {아이}한테 {형}이/가 있어서 좋겠다고 했단다. {아이}은/는 하루만 빌려주겠다고 했다. 진심인 것 같았다.' },

    // ── 밤
    { act: 'sleep', st: [0], if: home, place: 'room', who: 'me', face: 'home', run: 'talk', emote: '?', light: 'night', fx: '신뢰+1', t: '자려고 누운 {아이}이/가 {첫째}이/가 어릴 때도 여기서 잤냐고 물었다. 그렇다고 했더니 침대 밑까지 들여다보고 잤다.' },
    { act: 'sleep', st: [1, 2], if: near, place: 'room', who: 'child', face: 'giggle', run: 'phone', emote: '♪', light: 'night', fx: '피로+1', t: '밤 열한 시에 {아이} 방에서 말소리가 난다. {첫째}이랑/랑 통화하느라 그런다. 끊으라고 문을 두드렸더니 둘 다 숨을 죽인다.' },
    { act: 'sleep', lean: 'sensitive', st: [1, 2], if: free, place: 'kitchenNight', who: 'child', face: 'home', run: 'talk', emote: '♪', light: 'night', t: '{아이}이/가 자다 말고 나와서 {형}은/는 이 시간에 혼자 뭐 하냐고 물었다. 자겠지 했더니 5분 전에 문자가 왔단다.' },
    { act: 'sleep', if: home, place: 'living', who: 'meOnly', run: 'rest', emote: '...', light: 'night', t: '자기 전에 불을 끄고 다니다가 {첫째} 방 앞에서도 멈춘다. 이제 아무도 없는데 문을 살짝 열어 보게 된다.' },
    { act: 'sleep', st: [2], if: home, place: 'desk', who: 'child', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', t: '{아이}이/가 책상에 엎드려 잔다. {첫째} 때는 깨워서 마저 하라고 했다. 오늘은 불을 끄고 담요만 덮어 줬다.' },

    // ── 돈
    { act: 'money', if: student, place: 'bank', who: 'meOnly', run: 'down', emote: '돈', t: '{첫째} 방값과 {아이} 학원비가 같은 날 나간다. 통장에 두 줄이 나란히 찍혔다. 월급은 5일 뒤에 들어온다.' },
    { act: 'money', if: near, place: 'chat', who: 'meOnly', run: 'phone', emote: '돈', fx: '현금-5', t: '{첫째}한테서 ‘{나} 뭐 해?’ 하고 문자가 왔다. 이렇게 시작하면 돈 얘기다. 5만 원을 보내 달라고 한다.' },
    { act: 'money', if: far, place: 'chat', who: 'meOnly', run: 'phone', emote: '돈', fx: '현금-5', t: '{첫째}한테 5만 원을 보냈더니 ‘왜?’ 하고 답이 왔다. 그냥이라고 했다. {첫째}은/는 이틀 뒤에야 받기를 눌렀다.' },
    { act: 'money', lean: 'reason', st: [0, 1], if: home, place: 'living', who: 'child', face: 'sulky', run: 'talk', emote: '돈', t: '{아이}이/가 “{형}은/는 내 나이 때 용돈 얼마 받았어?” 하고 따졌다. {첫째}한테 벌써 물어보고 온 모양이다. 2천 원을 올려 줬다.' },
    { act: 'money', st: [1, 2], if: worker, place: 'desk', who: 'child', face: 'proud', run: 'rest', emote: '돈', fx: '의욕+1', t: '{첫째}이/가 {아이}한테 만 원을 보냈다. 이름이 ‘간식비’다. {아이}은/는 나한테도 이런 이름으로 보내 달라고 한다.' },
    { act: 'money', if: home, place: 'moments4:3', who: 'meOnly', run: 'write', emote: '돈', light: 'night', t: '카드 명세서를 보니 휴대폰 요금이 네 사람 치다. {첫째}은/는 다음 달부터 자기가 낸다고 한 지 1년이 됐다.' },

    // ── 할머니와 이웃, 친구
    { act: 'grandma', if: home, place: 'grandma', who: 'grandma', face: 'giggle', run: 'talk', emote: '♪', t: '할머니가 {아이}을/를 {첫째}이라/라고 부르셨다가, 내 이름으로 불렀다가, 세 번째에야 맞히셨다. {아이}은/는 세 번 다 대답했다.' },
    { act: 'grandma', if: near, place: 'grandma', who: 'grandma', face: 'cheer', run: 'rest', emote: '♥', t: '할머니가 {첫째}이랑/랑 {아이}한테 똑같이 만두를 열 개씩 주셨다. 세어 보니 {첫째} 그릇에 하나가 더 있어서 난리가 났다.' },
    { act: 'grandma', st: [1, 2], if: far, place: 'grandma', who: 'grandmaMe', run: 'talk', emote: '...', t: '할머니가 {첫째}은/는 왜 안 왔냐고 물으셨다. 바쁘다고 했더니 어제 통화했는데 안 바쁘다더라 하신다.' },
    { act: 'grandma', if: army, place: 'grandma', who: 'grandmaMe', run: 'talk', emote: '♥', t: '할머니가 {첫째} 부대에 떡을 보내겠다고 하신다. 안 받는다고 했더니 그럼 {아이}이나 먹이라며 한 상자를 주셨다.' },
    { act: 'grandma', lean: 'reason', st: [0, 1], months: [1, 2, 9], if: near, place: 'grandma', who: 'firstKid', face: 'sulky', run: 'talk', emote: '돈', t: '용돈을 {첫째}은/는 5만 원, {아이}은/는 만 원을 받았다. {아이}이/가 너무하다고 따지니 {첫째}이/가 자기 봉투에서 만 원을 꺼내 줬다.' },
    { act: 'neighbor', if: (s) => home(s) && s.flags.moved == null && s.area !== 5, place: 'elevator', who: 'moms', run: 'talk', emote: '땀', t: '엘리베이터에서 {이웃} 엄마가 {첫째}은/는 요즘 뭐 하냐고 물었다. 대답하고 나니 그럼 {아이}은/는 몇 등이냐고 묻는다. 마침 문이 열렸다.' },
    { act: 'neighbor', st: [0, 1], if: home, place: 'moms', who: 'moms', run: 'talk', emote: '♪', t: '첫애를 키우는 엄마들이 {첫째}은/는 어떻게 했냐고 자꾸 묻는다. 아는 척하다가 집에 와서 옛날 공책을 찾아봤다.' },
    { act: 'neighbor', st: [1, 2], if: (s) => home(s) && !!big(s).college, place: 'moms', who: 'moms', run: 'talk', emote: '...', t: '모임에서 {첫째} 대학 보낸 얘기를 해 달라고 한다. 잘한 것보다 후회한 걸 말했더니 다들 휴대폰을 내려놓고 듣는다.' },
    { act: 'friend', st: [0, 1], if: near, place: 'pcRoom', who: 'friend', face: 'cheer', run: 'cheer', emote: '♪', fx: '친구+1', t: '{첫째}이/가 {아이}이랑/랑 {친구}한테 떡볶이를 사 줬다. {친구}은/는 {형}이/가 하나 더 있었으면 좋겠다고 한다.' },
    { act: 'friend', st: [1, 2], if: home, place: 'street', who: 'friend', face: 'giggle', run: 'walk', emote: '♪', t: '{친구}이/가 놀러 와서 {첫째} 사진을 보고 {아이}인 줄 알았다고 했다. {아이}은/는 자기가 훨씬 낫다고 우긴다.' },

    // ── 날씨와 방학, 시험
    { act: 'weather', months: [6, 7, 8], if: free, place: 'living', who: 'child', face: 'sleepy', run: 'rest', emote: '땀', t: '{첫째} 방에는 에어컨이 없다고 한다. {아이}이/가 우리 집 에어컨 앞에 누워서 {형}한테 시원하다고 사진을 보냈다.' },
    { act: 'weather', months: [11, 12, 1], if: free, place: 'chat', who: 'meOnly', run: 'phone', emote: '♥', light: 'snow', t: '춥다고 {첫째}한테 이불을 부쳤다. {아이}이/가 상자에 자기 귤도 두 개 넣었다. 하나는 눌려서 도착했단다.' },
    { act: 'weather', lean: 'detail', st: [0, 1], months: [4, 5], if: home, place: 'river', who: 'family', face: 'home', run: 'walk', emote: '♪', fx: '신뢰+1', t: '{첫째} 때 늘 앉던 나무 밑에 돗자리를 폈다. {아이}이/가 여기 사진이 앨범에 있더라며 똑같은 자리에 서서 찍어 달라고 한다.' },
    { act: 'vacation', st: [0, 1], if: near, place: 'living', who: 'firstKid', face: 'giggle', run: 'rest', emote: '♪', t: '방학이라 {첫째}이/가 며칠 와 있다. 둘이 낮 열두 시까지 잔다. 밥상을 두 번 차리는 사람은 나다.' },
    { act: 'vacation', lean: '-order', st: [0], if: home, place: 'desk', who: 'child', face: 'proud', run: 'write', emote: '♪', t: '{아이}이/가 {첫째} 초5 방학 일기를 찾아냈다. 날씨까지 똑같이 베끼려다가 8년 전 날씨라는 걸 알고 그만뒀다.' },
    { act: 'vacation', st: [1, 2], if: far, place: 'train', who: 'child', face: 'cheer', run: 'ride', emote: '♪', fx: '의욕+1', t: '{아이}이/가 혼자 기차를 타고 {첫째}한테 다녀왔다. 빈손으로 간 줄 알았는데 우리 집 김치 통이 하나 없어졌다.' },
    { act: 'exam', st: [1, 2], if: home, place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '...', t: '{아이}이/가 {첫째} 문제집을 물려받아 푼다. 앞의 스무 쪽에만 {첫째} 글씨가 있고 그 뒤는 새 책이다. {첫째}이/가 어디까지 풀고 그만뒀는지 이제야 알았다.' },
    { act: 'exam', st: [1, 2], if: near, place: 'chat', who: 'child', face: 'home', run: 'phone', emote: '♥', fx: '스트레스-1', t: '시험 전날 {첫째}이/가 {아이}한테 ‘다 찍어도 됨’ 하고 문자를 보냈다. 뭐라고 하려다가 {아이}이/가 웃길래 그냥 뒀다.' },
    { act: 'exam', st: [1, 2], if: home, place: 'dinner', who: 'me', face: 'uneasy', run: 'talk', emote: '땀', t: '시험 얘기를 하다가 {아이}이/가 “{형}은/는 이때 몇 점이었어?” 하고 물었다. 기억이 안 난다고 했는데 얼굴에 다 쓰여 있었나 보다.' },

    // ── 저녁
    { act: 'family', if: home, place: 'dinner', who: 'family', face: 'home', run: 'rest', emote: '♪', t: '{아이}이/가 밥을 먹다가 {첫째} 자리에 가방을 올려놨다. 치우라고 하려다가 비어 있는 것보다 나아서 그냥 뒀다.' },
    { act: 'family', if: near, place: 'living', who: 'family', face: 'giggle', run: 'phone', emote: '♪', fx: '신뢰+1', t: '저녁을 먹으면서 {첫째}한테 영상 전화를 걸었다. {첫째}도 밥을 먹는 중이라 휴대폰을 반찬 옆에 세워 놓고 같이 먹었다.' },
    { act: 'family', st: [1, 2], if: home, place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 카레에 감자를 빼 달라고 한다. {첫째}은/는 감자만 골라 먹었다. {첫째} 때부터 감자를 많이 넣던 버릇이 아직 그대로다.' },
    { act: 'rest', lean: 'detail', st: [0, 1], if: home, place: 'room', who: 'child', face: 'home', run: 'rest', emote: '♪', t: '{아이}이/가 {형} 만화책을 1권부터 다시 읽는다. 7권이 없어서 전화로 물어보더니 {첫째} 방 침대 밑에서 찾아냈다.' },
    { act: 'rest', st: [1, 2], if: home, place: 'living', who: 'child', face: 'sleepy', run: 'rest', emote: '...', t: '{아이}이/가 소파에 누워서 아무것도 안 한다. {첫째}이/가 저러고 있으면 뭐라도 시켰는데 오늘은 옆에 같이 누웠다.' },
    { act: 'rest', st: [2], if: worker, place: 'living', who: 'child', face: 'home', run: 'talk', emote: '?', t: '{아이}이/가 {첫째}한테 회사에 다니면 좋냐고 전화로 물었다. 대답이 길었는데 {아이}은/는 “점심은 맛있대”라고만 전해 줬다.' },
    { act: 'self', st: [1, 2], if: home, place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '♪', fx: '의욕+1', t: '{아이}이/가 책상 서랍에서 {첫째}이/가 쓰던 몽당연필을 찾아서 그걸로 문제를 푼다. 잘 풀리면 {형} 덕이고 안 풀리면 {형} 탓이란다.' },
    { act: 'self', lean: 'social', st: [0, 1], if: near, place: 'desk', who: 'child', face: 'giggle', run: 'phone', emote: '♪', t: '모르는 문제를 {아이}이/가 {첫째}한테 찍어 보냈다. 10분 뒤에 ‘나도 모름’ 하고 답이 왔다. {아이}은/는 어른도 모르는 문제라며 좋아했다.' },
    { act: 'hobby', st: [0, 1], if: sister, place: 'room', who: 'child', face: 'proud', run: 'cheer', emote: '♪', t: '{아이}이/가 {형} 옷을 꺼내 입고 거울 앞에 섰다. 소매가 손을 다 덮는다. 사진을 보냈더니 {첫째}이/가 그거 비싼 거라고 답했다.' },
    { act: 'hobby', lean: '-order', st: [0, 1], if: album, place: 'living', who: 'child', face: 'cheer', run: 'rest', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 새 앨범에 사진을 끼운다. 순서가 엉망이라 눈사람 사진 옆에 수영복 사진이 있다. “나만 알면 돼.” 그러면서 또 아무 데나 끼운다.' },
    { act: 'weekend', st: [1, 2], if: album, place: 'living', who: 'me', face: 'home', run: 'rest', emote: '♪', fx: '신뢰+1', t: '{아이} 앨범이 절반쯤 찼다. 중학교에 들어오고부터는 얼굴을 가린 사진이 많다. 그래도 {아이}은/는 그것도 다 끼워 뒀다.' },
    { act: 'ride-me', st: [1, 2], if: home, place: 'carFront', who: 'me', face: 'home', run: 'ride', emote: '...', light: 'night', t: '학원 앞에 차를 대는 자리가 {첫째} 때하고 똑같다. 8년이 지났는데 가로등은 아직도 깜박거린다.' },
    { act: 'ride-me', lean: 'social', st: [1, 2], if: home, place: 'carBack', who: 'me', face: 'home', run: 'talk', emote: '♪', light: 'night', fx: '신뢰+1', t: '{첫째}은/는 차에서 잤는데 {아이}은/는 차만 타면 말이 많다. 집 앞에 와서도 안 내리고 5분을 더 얘기했다.' },
    { act: 'dormhome', if: home, place: 'living', who: 'child', face: 'home', run: 'talk', emote: '♪', t: '기숙사에서 온 {아이}이/가 텅 빈 {첫째} 방을 보더니 자기 방도 이렇게 치울 거냐고 물었다. 절대 안 치운다고 했다.' },
    { act: 'dorm', if: home, place: 'kitchenNight', who: 'meOnly', run: 'rest', emote: '...', light: 'night', t: '{첫째}도 나가 살고 {아이}도 기숙사에 있다. 쌀을 반 컵만 씻는데도 밥이 남는다.' },
    { act: 'dorm', if: near, place: 'chat', who: 'meOnly', run: 'phone', emote: '♪', light: 'night', t: '{첫째}이/가 {아이} 기숙사로 과자를 부쳤다고 한다. 둘 다 나한테는 말을 안 했는데 택배가 도착했다는 문자가 나한테 왔다.' },
    { act: 'result', if: home, place: 'chat', who: 'child', face: 'uneasy', run: 'phone', emote: '...', t: '{첫째}이/가 {아이}한테 결과 나왔냐고 안 묻고 밥 먹었냐고만 묻는다. {아이}은/는 그게 더 티가 난다고 한다.' },
  ].map((r) => ({ ...r, own: 0.3 }))
})()
feedLines.push(...linesN)
