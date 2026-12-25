'use strict'
// 첫사랑이 이어지는 동안 사이사이에 흐르는 줄(hearts.js 의 line). 겪고 있는 줄거리와 지금 형편에 맞는 줄만 나온다.
// 소소한 하루에는 흐르는 줄이 없다. 한 장으로 끝나는 이야기라 그렇다.
const linesL = (() => {
  // 줄거리 id 를 겪는 집에서, 상태가 states 가운데 하나고, more 도 맞을 때
  const on1 = (id, states, more) => (s) => s.heart?.id === id && (!states || states.split(' ').includes(s.heart.state)) && (!more || !!more(s)),
    seen = (s, id) => s.seen?.[id] != null,
    school = (s) => !isVacation(s) && !schoolOut(s),
    open = (s) => hearts.tells(s),
    shut = (s) => !hearts.tells(s),
    // 아직 아무 일도 없던 때의 조짐(hearts.js 의 omen). 어느 줄거리에나 맞게 쓴다.
    before = (more) => (s) => !s.heart && s.seen?.['f-shampoo'] == null && (!more || !!more(s)),
    row = (cond, place, who, face, run, t, more = {}) => ({ act: 'heart', if: cond, place, who, face, run, t, ...more })
  const eraser = (states, more) => on1('eraser', states, more),
    pal = (states, more) => on1('pal', states, more),
    refuse = (states, more) => on1('refuse', states, more),
    secret = (states, more) => on1('secret', states, more),
    broken = (states, more) => on1('breakup', states, more),
    library = (states, more) => on1('library', states, more),
    silent = (states, more) => on1('silent', states, more)
  return [
    // ── 첫 이야기가 오기 전 ──
    row(before((s) => school(s)), 'door', 'child', 'shy', 'walk', '{아이}이/가 학교에 가려다가 신발을 벗고 도로 들어와서 거울을 봤다. 앞머리를 한 번 만지고 다시 나갔다.', { emote: '...' }),
    row(before(), 'room', 'child', 'giggle', 'rest', '{아이} 방에서 노랫소리가 난다. 사랑 노래만 네 곡째다. 노크를 했더니 뚝 그쳤다.'),
    row(before((s) => school(s)), 'dinner', 'child', 'uneasy', 'talk', '“{나}은/는 {다른부모} 처음에 어떻게 만났어?” {아이}이/가 밥을 먹다가 물었다. 왜 묻냐고 하니 그냥 궁금하단다.'),
    row(before(), 'living', 'child', 'shy', 'rest', '드라마에서 고백하는 장면이 나오자 {아이}이/가 갑자기 물을 마시러 갔다. 끝날 때쯤 돌아와서 어떻게 됐냐고 물었다.'),
    row(before((s) => school(s)), 'desk', 'child', 'focus', 'write', '{아이}이/가 옷장에서 티셔츠를 다 꺼내 놓고 내일 입을 걸 고른다. 어제까지는 맨 위에 있는 걸 그냥 입던 애다.'),
    row(before(), 'kitchen', 'child', 'shy', 'talk', '“사귀는 건 몇 살부터 돼?” {아이}이/가 등을 돌린 채로 물었다. 누구 얘기냐고 하니 반 애들 얘기란다.'),

    // ── 반쪽 지우개 ──
    row(eraser('', (s) => year(s) === 3 && school(s) && open(s)), 'desk', 'child', 'home', 'write', '{아이}이/가 숙제를 하다가 글자를 틀리면 짝꿍이 준 반쪽 지우개부터 찾는다. 벌써 손톱만 해졌다. 다 닳으면 어떡하냐고 나한테 묻는다.'),
    row(eraser('', (s) => year(s) === 3 && school(s) && open(s)), 'kitchen', 'child', 'giggle', 'talk', '자리를 바꾼 날이다. {아이}은/는 {그애}이랑/랑 이제 세 줄이나 떨어졌다고 한다. {그애}은/는 우유를 못 먹는데 급식 우유를 누가 대신 먹어 주냐고 걱정한다.', { emote: '?' }),
    row(eraser('', (s) => year(s) === 3 && !school(s) && on(s, 'phone')), 'roomDay', 'child', 'uneasy', 'phone', '방학이라 {그애}을/를 못 본다. {아이}이/가 반 단톡방에 심심하다고 썼는데 답은 {친구}만 했다고 한다.', { light: 'day' }),
    row(eraser('', (s) => year(s) === 4), 'street', 'me', 'startled', 'walk', '{그애}이/가 다니는 중학교 교복을 입은 애들이 지나가자 {아이}이/가 고개를 돌려 끝까지 봤다. {그애}은/는 없었다.', { light: 'dusk' }),
    row(eraser('', (s) => year(s) === 4 && open(s)), 'chat', 'child', 'focus', 'phone', '{아이}이/가 {그애} 프로필 사진이 바뀌었다고 보여 줬다. 강아지 사진이다. 강아지를 키우는지 아닌지를 두고 저녁 내내 고민한다.'),
    row(eraser('', (s) => year(s) >= 5 && year(s) <= 6), 'moments2:8', 'child', 'quiet', 'rest', '{아이} 서랍을 정리하다가 반쪽짜리 지우개를 봤다. 초6 때 {그애}이/가 준 거다. 버릴 물건 쪽에 뒀더니 이튿날 서랍에 도로 들어가 있다.'),
    row(eraser('', (s) => seen(s, 'l-eraser-again') && year(s) < 9), 'store', 'child', 'home', 'talk', '{아이}이/가 {그애} 커피 취향까지 안다. 우유를 못 마셔서 두유로 바꿔야 한단다. 초6 때도 급식 우유를 안 먹던 애다.'),
    row(eraser('', (s) => seen(s, 'l-eraser-again') && open(s)), 'wayHome', 'me', 'giggle', 'talk', '{그애}이/가 {아이}한테 초등학교 때보다 목소리가 작아졌다고 했단다. {아이}은/는 그날부터 거실에서 크게 말하는 연습을 한다.'),
    row(eraser('', (s) => seen(s, 'l-eraser-again') && shut(s)), 'door', 'child', 'sulky', 'walk', '{아이}이/가 집에 십 분 늦게 들어왔다. {그애}이랑/랑 왔냐고 물었더니 못 들은 척 들어간다. 창밖을 보니 {그애}이/가 아직 우리 집 앞에 서 있다.', { light: 'night' }),
    row(eraser('dating', null), 'desk', 'child', 'cheer', 'phone', '{아이}이/가 달력에 {그애}이랑/랑 영화 볼 날을 적었다. 그 밑에 풀 문제집 이름을 네 개 적었는데 하나는 벌써 줄을 그었다.', { emote: '♥', fx: '의욕+1' }),

    // ── 단짝을 좋아하는 아이 ──
    row(pal('like', (s) => year(s) < 6 && school(s)), 'classroom', 'child', 'uneasy', 'rest', '{그애}이/가 또 {친구} 옆자리에 앉았다고 한다. {아이}은/는 그 뒤에 앉아서 둘의 뒤통수만 보고 왔단다.'),
    row(pal('like', (s) => year(s) < 7 && open(s)), 'dinner', 'child', 'sulky', 'talk', '“{친구}은/는 아무것도 몰라.” {그애}이/가 준 초콜릿을 {친구}이/가 반 애들한테 다 나눠 줬단다. {아이}도 하나 먹었는데 맛은 있었다고 한다.', { emote: '욱' }),
    row(pal('like', (s) => year(s) < 7), 'room', 'child', 'shy', 'rest', '{아이}이/가 거울 앞에서 {친구}처럼 앞머리를 넘겨 본다. 내가 지나가니 얼른 도로 내렸다. 넘긴 것도 괜찮았다.'),
    row(pal('like', (s) => year(s) < 7), 'chat', 'child', 'startled', 'phone', '{그애}이/가 {아이}한테 문자를 여섯 개나 보냈다고 좋아한다. 다섯 개가 {친구} 얘기였다는 건 저녁을 다 먹고 말했다.', { emote: '...' }),
    row(pal('', (s) => seen(s, 'l-pal-no') && year(s) < 8), 'living', 'friend', 'home', 'rest', '{친구}이/가 놀러 와서 {아이}이랑/랑 게임을 했다. {그애} 이름은 둘 다 한 번도 안 꺼냈다. 전에는 두 마디에 한 번씩 나왔다.'),
    row(pal('like friend', (s) => year(s) >= 7), 'busStop', 'child', 'home', 'walk', '{아이}이/가 {그애}이/가 다니는 학교 앞 떡볶이가 맛있다고 한다. 우리 집에서 버스로 열한 정거장이다. 언제 갔냐고 물으니 말을 돌렸다.'),
    row(pal('dating', null), 'kitchen', 'child', 'cheer', 'talk', '{그애}이/가 이제 {아이} 얘기에 제일 크게 웃는단다. 그 말을 하면서 {아이}이/가 시키지도 않은 설거지를 했다.', { emote: '♥', fx: '의욕+1' }),
    row(pal('dating', (s) => !seen(s, 'l-pal-secret')), 'snack', 'child', 'uneasy', 'rest', '셋이 떡볶이를 먹는데 {그애}이/가 {아이} 접시에만 계란을 덜어 줬단다. {친구}이/가 그걸 쳐다봐서 {아이}은/는 계란을 안 먹고 남겼다고 한다.', { emote: '땀' }),
    row(pal('dating', (s) => seen(s, 'l-pal-secret')), 'snack', 'friend', 'giggle', 'talk', '{친구}이/가 {아이}이랑/랑 {그애} 사이에 끼어 앉아서 떡볶이를 먹었단다. 둘이 손잡는 건 자기가 간 다음에 하라고 했다고 한다.'),
    row(pal('friend', null), 'room', 'child', 'home', 'phone', '{아이}이/가 {그애} 연애 상담을 해 준다. 전에는 {그애} 문자 하나에 밥을 남기던 애다. 이제는 답장하면서 라면도 먹는다.'),

    // ── 거절하는 법 ──
    row(refuse('like', (s) => year(s) < 7 && s.heart.note === 'said'), 'moments2:8', 'child', 'quiet', 'rest', '{아이}이/가 {그애}한테 받은 편지를 서랍 맨 아래에 넣었다. 버리면 나쁜 사람 같고 갖고 있으면 이상하단다.'),
    row(refuse('like', (s) => year(s) < 7 && s.heart.note === 'blur' && school(s)), 'gate', 'child', 'uneasy', 'walk', '{아이}이/가 {그애}을/를 피해서 후문으로 다닌다. 후문은 집에서 십 분이 더 걸린다. 싫다고 한마디 하는 게 더 빠를 텐데 못 하겠단다.'),
    row(refuse('', (s) => year(s) < 7 && school(s)), 'cafeteria', 'child', 'startled', 'rest', '급식실에서 {그애}이/가 {아이} 앞자리에 앉았단다. 둘이 한마디도 안 하고 밥만 먹었는데 {아이}은/는 평소보다 5분 일찍 다 먹었다고 한다.', { emote: '땀' }),
    row(refuse('friend', (s) => year(s) < 8), 'classroom', 'child', 'home', 'write', '{그애}이/가 {아이}한테 수행평가 준비물을 빌려 갔다고 한다. 고맙다는 말도 했단다. {아이}은/는 이제 후문으로 안 다닌다.'),
    row(refuse('', (s) => year(s) >= 6 && year(s) < 8), 'living', 'child', 'home', 'phone', '학원 상담 전화에 {아이}이/가 직접 대답했다. “고맙지만 안 다닐래요.” 나는 그 말을 못 해서 작년에 학습지를 두 개나 받았다.'),
    row(refuse('', (s) => seen(s, 'l-refuse-late') && !seen(s, 'l-refuse-bus') && school(s)), 'busStop', 'child', 'shy', 'walk', '{아이}이/가 요즘 버스에서 서서 온다. 자리가 나도 안 앉는다. {그애}이/가 뒷문 쪽에 서 있어서 그렇다는 건 {친구}한테 들었다.'),
    row(refuse('', (s) => seen(s, 'l-refuse-late') && open(s)), 'kitchenNight', 'me', 'quiet', 'talk', '“그때 좋다고 했으면 어땠을까?” {아이}이/가 귤을 까다가 물었다. 그랬으면 중3 때쯤 벌써 헤어졌을 거라고 하니 {아이}이/가 그만 말하라며 내 입에 귤을 넣었다.', { light: 'night' }),
    row(refuse('like', (s) => year(s) >= 8), 'room', 'child', 'focus', 'write', '{아이} 연습장에 {그애} 이름이 적혀 있다. 그 옆에 ‘영어 단어 40개’도 적혀 있다. 단어 쪽은 다 외웠는지 줄이 그어져 있다.'),
    row(refuse('dating', null), 'busStop', 'crush', 'giggle', 'walk', '{아이}이랑/랑 {그애}이/가 정류장에 나란히 서 있는 걸 봤다. 버스가 왔는데 둘 다 안 타고 다음 걸 기다린다. 나도 못 본 척 지나갔다.', { emote: '♥' }),
    row(refuse('friend', (s) => year(s) === 9 && school(s)), 'busStop', 'crush', 'home', 'walk', '{그애}이/가 아침마다 먼저 버스에 타서 {아이} 자리를 맡아 놓는다. 그 버스를 놓치기 싫어서 {아이}은/는 요즘 한 번도 지각을 안 했다.', { fx: '꾸준+1' }),

    // ── 노란 머리 ──
    row(secret('like', (s) => shut(s)), 'room', 'child', 'uneasy', 'phone', '문을 열었더니 {아이}이/가 폰을 이불 속에 넣었다. 영어 듣기를 한다는데 이불에서 웃음소리가 났다.', { light: 'night', emote: '!' }),
    row(secret('like', (s) => open(s)), 'pharmacy', 'me', 'home', 'talk', '{아이}이/가 약국에서 염색약에 손이 텄을 때 바르는 걸 물었다. 우리 집에는 염색한 사람이 없다. 연고를 하나 사서 말없이 건네줬다.'),
    row(secret('', (s) => !seen(s, 'l-secret-meet')), 'door', 'child', 'shy', 'walk', '{아이}한테서 미용실 냄새가 난다. 머리는 그대로인데 어디 다녀왔냐고 물으니 친구 따라 갔다 왔단다.', { emote: '...' }),
    row(secret('dating', (s) => shut(s) && school(s)), 'library', 'meOnly', undefined, 'walk', '{아이}이/가 도서관에 간 날이라 간식을 들고 가 봤다. 자리에 가방만 있다. 간식을 가방 위에 올려놓고 왔는데 저녁에 아무 말이 없다.', { emote: '?' }),
    row(secret('dating', (s) => open(s)), 'dinner', 'child', 'proud', 'talk', '{그애}이/가 미용 실기 시험에서 떨어졌다가 두 번째에 붙었단다. {아이}이/가 제 시험 붙은 것처럼 세 번을 말했다.', { emote: '♥' }),
    row(secret('dating', (s) => seen(s, 'l-secret-meet')), 'living', 'me', 'giggle', 'rest', '{그애}이/가 나를 현관에서 잠깐 본 게 다인데 내 옆머리 길이가 서로 다르다고 했단다. 거울을 보니 정말 왼쪽이 더 길다. 10년 다닌 미용실에서도 안 해 준 말이다.'),
    row(secret('dating', (s) => month(s) === 12 || month(s) === 1), 'door', 'child', 'home', 'walk', '{아이}이/가 목도리를 안 하고 들어왔다. 아침에는 하고 나갔다. {그애}이/가 미용실에서 나올 때 추워 보여서 줬다고 한다.', { light: 'night' }),
    row(secret('over', null), 'house:8', 'child', 'quiet', 'rest', '{아이}이/가 앞머리를 집에서 혼자 잘랐다. 삐뚤삐뚤하다. 미용실에 가자고 하니 {그애}이/가 일하는 데는 안 간단다. 나는 딴 데로 갈 생각이었다.'),
    row(secret('over', (s) => year(s) >= 8), 'street', 'me', 'uneasy', 'walk', '{그애}이/가 일하는 미용실 앞을 지나는데 {아이}이/가 길을 건너서 걷는다. 유리문 안에서 {그애}이/가 수건을 개고 있었다.', { light: 'dusk' }),
    row(secret('dating friend', (s) => year(s) === 9), 'desk', 'child', 'home', 'write', '{그애}이/가 아침마다 ‘일어났냐’고 문자를 보낸다. 미용실에 여덟 시까지 가야 해서 그 시간에 깬단다. 덕분에 나는 {아이}을/를 안 깨운다.', { fx: '꾸준+1' }),

    // ── 고2에 헤어지다 ──
    row(broken('dating', (s) => open(s) && !seen(s, 'l-breakup-end')), 'kitchen', 'child', 'giggle', 'talk', '{아이}이/가 {그애} 얘기를 하느라 밥 먹는 데 한 시간이 걸린다. 오늘은 {그애}이/가 모기를 맨손으로 잡은 얘기다.'),
    row(broken('dating', (s) => shut(s) && !seen(s, 'l-breakup-end')), 'shutDoor', 'meOnly', undefined, 'walk', '{아이} 방에서 소곤소곤 통화하는 소리가 난다. 내가 물을 마시러 나가면 뚝 끊긴다. 물을 세 번 마셨더니 배가 부르다.', { light: 'night' }),
    row(broken('dating', (s) => !seen(s, 'l-breakup-end')), 'subway', 'crush', 'shy', 'ride', '지하철에서 {아이}이랑/랑 {그애}이/가 이어폰을 한 쪽씩 끼고 있는 걸 봤다. 나는 다음 칸으로 갔다. 집에는 내가 더 늦게 왔다.'),
    row(broken('dating', (s) => !seen(s, 'l-breakup-end')), 'desk', 'child', 'sulky', 'phone', '{아이}이랑/랑 {그애}이/가 시험 끝나고 뭘 먹을지로 싸웠단다. 떡볶이냐 돈가스냐로 이틀째 말을 안 한다고 한다.', { emote: '욱' }),
    row(broken('over', (s) => !seen(s, 'l-breakup-slump') && seen(s, 'l-breakup-cake')), 'dinner', 'child', 'quiet', 'rest', '텔레비전에 케이크 굽는 장면이 나오자 {아이}이/가 얼른 리모컨을 찾았다. 작년에 {그애} 생일 케이크를 굽던 애다. 나도 모르는 척 뉴스로 돌렸다.'),
    row(broken('over', (s) => !seen(s, 'l-breakup-slump')), 'chat', 'child', 'uneasy', 'phone', '{아이}이/가 {그애} 프로필 사진을 봤다가 껐다가 한다. 바뀐 건 없다는데 십 분 뒤에 또 본다.', { light: 'night' }),
    row(broken('over', (s) => school(s)), 'hallway', 'child', 'uneasy', 'walk', '학교에서 {그애}을/를 만나면 뭐라고 해야 되냐고 {아이}이/가 물었다. 그냥 지나가면 된다고 했는데, 오늘 둘 다 비키다가 같은 쪽으로 세 번 비켰단다.', { emote: '땀' }),
    row(broken('over', (s) => seen(s, 'l-breakup-slump')), 'desk', 'child', 'focus', 'write', '{아이}이/가 접어 뒀던 수학 문제집을 끝까지 풀었다. 책 뒤에 날짜를 적는 칸이 있는데 ‘드디어’라고 적어 놨다.', { fx: '집중+1' }),
    row(broken('friend', null), 'studyCafe', 'crush', 'home', 'rest', '{그애}이/가 독서실에서 졸고 있길래 {아이}이/가 책상을 툭 치고 지나갔단다. 다음 날에는 {아이}이/가 졸다가 {그애}한테 똑같이 당했다.'),
    row(broken('dating', (s) => seen(s, 'l-breakup-seat')), 'street', 'child', 'shy', 'walk', '{아이}이랑/랑 {그애}이/가 독서실 문 닫는 시간에 같이 나온다. 헤어졌던 얘기는 수능 끝나고 하기로 했단다.', { light: 'night', emote: '♥' }),

    // ── 같이 도서관에 ──
    row(library('like dating', (s) => school(s) && year(s) < 9), 'library', 'crush', 'focus', 'write', '{아이}이/가 도서관에서 쉬는 시간을 {그애}이랑/랑 맞춘다. 50분 풀고 10분 쉬는데 쉬는 10분이 제일 바쁘단다.', { fx: '꾸준+1' }),
    row(library('', (s) => year(s) <= 7 && s.heart.state !== 'over'), 'desk', 'child', 'proud', 'write', '{아이}이/가 나한테 이차방정식을 설명해 준다. {그애}이/가 이렇게 알려 줬다는데 학원에서 들을 때보다 쉽단다. 나는 반만 알아들었다.', { fx: '수학+1' }),
    row(library('', (s) => open(s) && s.heart.state !== 'over'), 'lunchbox', 'child', 'home', 'talk', '{그애}은/는 단무지를 안 먹어서 김밥에서 하나씩 빼 {아이} 입에 넣어 준단다. 다음부터 {그애} 것은 단무지를 빼고 싸 줄까 물으니 그건 싫다고 한다.'),
    row(library('', (s) => shut(s) && s.heart.state !== 'over'), 'door', 'child', 'sulky', 'walk', '도서관에 가는 {아이}한테 {그애}도 오냐고 물었다. “몰라.” 가방에는 샤프가 두 자루, 음료수가 두 병 들어 있다.', { light: 'day' }),
    row(library('like dating', (s) => month(s) >= 3 && month(s) <= 5), 'street', 'child', 'giggle', 'walk', '벚꽃이 폈는데 {아이}은/는 {그애}이랑/랑 도서관에 간다. 길에서 5분 보고 들어갔단다. 문제집 사이에서 꽃잎이 한 장 나왔다.', { light: 'day' }),
    row(library('over', null), 'library', 'child', 'quiet', 'write', '{아이}이/가 토요일에 다시 도서관에 간다. 자리는 2층으로 옮겼단다. 3층에는 {그애}이/가 있다고 한다.'),
    row(library('dating', null), 'busStop', 'crush', 'shy', 'walk', '도서관 문 닫는 시간에 가 보니 둘이 버스를 세 대째 보내고 있었다. 수학 문제 하나가 안 풀려서 그랬다고 한다.', { light: 'night', emote: '♥' }),
    row(library('dating friend', (s) => year(s) >= 8), 'desk', 'child', 'focus', 'phone', '{아이}이/가 밤마다 {그애}이랑/랑 틀린 문제를 하나씩 바꿔 푼다. 오늘 {그애}이/가 보낸 건 별표가 네 개다.', { light: 'night', fx: '집중+1' }),
    row(library('friend', null), 'kitchen', 'child', 'home', 'talk', '{그애}이/가 이번 모의고사를 망쳤다고 {아이}이/가 컵라면을 사 들고 나갔다. 전에는 {그애}이/가 사 온 적도 있었단다.'),
    row(library('', (s) => year(s) === 9 && s.heart.state !== 'over'), 'library', 'child', 'sleepy', 'doze', '{아이}이/가 도서관에서 졸다가 {그애}이/가 찍은 사진에 나왔다. 볼에 볼펜 자국이 있다. 그 사진을 나한테 보여 준 건 {아이} 자기다.', { emote: 'zzz' }),

    // ── 끝까지 말 안 한 아이 ──
    row(silent('', (s) => year(s) === 4 && school(s) && open(s)), 'hall', 'child', 'shy', 'write', '{아이}이/가 합창 연습에서 뒷줄로 옮겼다고 좋아한다. 노래 부르는 애가 왜 뒤로 가냐고 했더니, 거기가 피아노 치는 {그애}이/가 제일 잘 보이는 자리란다.'),
    row(silent('', (s) => year(s) === 5 && school(s)), 'cafeteria', 'child', 'uneasy', 'walk', '{아이}이/가 {그애}이랑/랑 급식 줄에서 앞뒤로 섰단다. 할 말을 생각하다가 {아이} 차례가 와서 “많이 주세요”만 했다고 한다.', { emote: '땀' }),
    row(silent('', (s) => year(s) <= 6 && school(s) && open(s)), 'wayHome', 'me', 'home', 'talk', '“{그애} 오늘 안경 썼더라.” {아이}이/가 차에서 이 말만 하고 창밖을 본다. 그런 얘기를 하는 사람은 나뿐인 모양이다.'),
    row(silent('', (s) => year(s) <= 6 && shut(s)), 'room', 'child', 'quiet', 'phone', '{아이}이/가 책상에 세워 둘 사진으로 제 눈이 감긴 걸 골랐다. 잘 나온 것도 많은데 왜 그거냐고 물으니 그냥이란다. 자세히 보니 뒤에 {그애}이/가 서 있다.'),
    row(silent('', (s) => year(s) >= 7 && year(s) < 9), 'busStop', 'child', 'shy', 'walk', '{아이}이/가 {그애}이랑/랑 같은 버스를 타려고 십 분 일찍 나간다. 같이 탄 날에도 인사는 못 했다고 한다. 지각은 안 한다.', { fx: '꾸준+1' }),
    row(silent('', (s) => year(s) >= 7 && open(s) && !seen(s, 'l-silent-other')), 'kitchenNight', 'me', 'giggle', 'talk', '{그애}이/가 {아이} 이름을 잘못 불렀단다. 중1 때부터 봤는데 어떻게 그러냐고 하면서도 웃는다. 이름을 불러 준 게 처음이라고 한다.', { light: 'night', emote: '...' }),
    row(silent('', (s) => seen(s, 'l-silent-song')), 'wayHome', 'child', 'quiet', 'ride', '라디오에서 {그애}이/가 치던 피아노곡이 나왔다. {아이}이/가 소리를 키웠다. 집 앞에 다 왔는데 끝날 때까지 차에서 안 내렸다.', { light: 'night' }),
    row(silent('', (s) => seen(s, 'l-silent-other')), 'river', 'me', 'quiet', 'walk', '{아이}이/가 저녁에 산책을 같이 가자고 했다. 삼십 분을 걷는 동안 {그애} 얘기는 안 했다. 돌아오는 길에 {아이} 혼자 떡볶이 2인분을 먹었다.', { light: 'dusk' }),
    row(silent('', (s) => seen(s, 'l-silent-other') && year(s) === 9), 'desk', 'child', 'focus', 'write', '{아이} 책상에 붙어 있던 합창 대회 사진이 없어졌다. 그 자리에 수능까지 남은 날짜가 붙었다. 사진은 책 사이에 끼워 놨다.', { fx: '집중+1' }),
    row(silent('', (s) => year(s) >= 7 && month(s) === 11 && seen(s, 'l-silent-snack')), 'store', 'child', 'shy', 'rest', '{아이}이/가 편의점에서 막대 과자를 집었다가 도로 놨다. 중학교 때 {그애} 주려고 샀던 것과 똑같은 과자다. 11월만 되면 한 번씩 저런다.'),
  ]
})()
feedLines.push(...linesL)
