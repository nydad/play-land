'use strict'
// 합격 발표가 난 뒤의 밤. 이름표는 q2- 로 시작한다. 달력에는 없고 engine/aspiration.js 의 collegeNights 가 때를 보고 연다.
//   q2-dream-  고1 때 책상 앞에 이름을 적어 붙인 대학이 어떻게 됐는지 이야기하는 날. 붙든 떨어지든 한 집에 하나
//   q2-night-  붙은 곳을 두고 나와 아이의 마음이 달랐던 밤이 2월에 다시 나오는 날
const storiesQ2 = (() => {
  const tale = (id, topic, more) => ({ id: 'q2-' + id, mine: true, chain: true, topic, plain: true, ...more })
  // 엔진 없이 글만 볼 때는 견본을 쓴다.
  const sample = { title: '용마대 경제학', school: '용마대', major: '경제학' },
    college = (id) => (typeof colleges !== 'undefined' && colleges[id]) || sample,
    dream = (s) => college(s.goal?.id),
    going = (s) => (s.registered != null ? college(s.registered) : null),
    end = (s) => (typeof dreamEnd === 'function' ? dreamEnd(s) : 'fail'),
    kidPlace = (s) => college(s.collegeNight?.kid),
    myPlace = (s) => college(s.collegeNight?.mine),
    // 대학 이름과 과 이름 뒤에 붙는 말
    j = (word, pair) => word + particle(word, pair),
    held = (s) => s.collegeNight?.how === 'yielded'
  // 떨어진 밤에 아이가 먼저 꺼내는 말. 원서를 냈는지, 왜 못 냈는지에 따라 다르다.
  const lostText = (s) => {
    const { school, title } = dream(s),
      now = going(s),
      why = typeof seniorYear === 'undefined' ? '' : seniorYear.lost(s),
      next = now ? ` 3월부터는 ${now.title}에 다닌다.` : ''
    if (end(s) === 'near')
      return `${now.title} 입학 안내문을 같이 보는데 {아이}이/가 말했다. “학교는 가고 싶던 데 맞는데 과가 다르잖아.” 고1 때 책상 앞에 적어 붙인 건 ${title}${hasTail(title) ? '이었' : '였'}다. 붙은 날은 좋다고만 해서 나는 몰랐다.`
    if (end(s) === 'fail')
      return `설거지를 하는데 {아이}이/가 옆에 와서 섰다. “나 ${school} 떨어진 거 있잖아.” 고1 때 책상 앞에 이름을 적어 붙인 대학이다. 발표 난 날에는 괜찮다고만 하고 방에 들어갔다.${next}`
    return (
      `설거지를 하는데 {아이}이/가 옆에 와서 섰다. “나 ${school}에는 원서도 못 넣었잖아.” 고1 때 책상 앞에 이름을 적어 붙인 대학이다. ` +
      ({ gone: '학교 추천을 {친구}이/가 받아서 못 넣었다.', rec: '학교 추천을 못 받아서 못 넣었다.' }[why] || '원서를 쓸 때 다른 대학들로 채웠다.') +
      next
    )
  }
  return [
    tale('dream-lost', '꿈', {
      place: 'kitchenNight',
      who: 'child',
      face: 'quiet',
      tone: 'listen',
      alarm: 'talk',
      light: 'night',
      title: '못 간 대학 이야기',
      text: lostText,
      pick: [
        {
          say: '“많이 가고 싶었지?” 하고 들어 준다',
          mark: '기다리기',
          fx: '신뢰+10 스트레스-9 체력-6',
          then: (s) =>
            `“응. 버스 타고 ${dream(s).school} 앞 지날 때마다 내가 거기서 내리는 생각 했어.” {아이}이/가 울었다. 나는 고무장갑을 벗고 등을 쓸어 줬다. 다 운 {아이}이/가 남은 그릇을 헹궜다. “말하니까 좀 낫네. 배고프다.” 밤 열한 시에 라면을 끓였다.`,
          face: 'quiet',
        },
        {
          say: '“{나}이/가 더 못 해 줘서 미안해” 한다',
          mark: '나서기',
          fx: '신뢰+6 부부+3 짜증-4 의욕-3',
          then: '“그게 왜 {나} 탓이야. 시험은 내가 봤는데.” {아이}이/가 고무장갑을 뺏어서 설거지를 대신했다. 나는 옆에서 그릇을 닦았다. 내가 울 것 같으니까 {아이}이/가 물을 세게 틀어 줬다. 위로는 내가 받았다.',
          face: 'home',
        },
        {
          say: '“이제 잊고 3월 준비하자” 한다',
          mark: '밀기',
          fx: '의욕+5 꾸준+3 신뢰-7',
          then: '“응.” {아이}은/는 물만 한 잔 마시고 들어갔다. 다음 날부터 아침에 일찍 일어나기는 한다. 며칠 뒤에 {짝}한테 들으니 그날 밤에 하고 싶은 말이 더 있었단다. 나한테는 안 했다.',
          place: 'room',
          face: 'quiet',
        },
      ],
    }),
    tale('dream-go', '꿈', {
      place: 'room',
      who: 'child',
      face: 'shy',
      tone: 'smile',
      alarm: 'knock',
      light: 'night',
      title: '“나 거기 가는 거 진짜 맞지?”',
      text: (s) =>
        `자려고 누웠는데 {아이}이/가 방문을 두드렸다. “나 ${dream(s).school} 가는 거 진짜 맞지?” 고1 때 책상 앞에 작은 글씨로 이름을 적어 붙인 대학이다. 합격 화면을 오늘만 여섯 번 봤단다.`,
      pick: [
        {
          say: '“3년 동안 네가 한 거야” 한다',
          mark: '함께',
          fx: '신뢰+8 의욕+6 체력-5',
          then: '{아이}이/가 이불 끝에 앉았다. 고2 겨울에 다 그만두고 싶은 날이 있었단다. 처음 듣는 말이다. “그날 {나}이/가 방에 귤 놓고 갔잖아. 그거 먹고 그냥 다시 했어.” 나는 귤을 준 기억도 없다. 둘 다 울다가 웃었다.',
          face: 'home',
        },
        {
          say: '“사실 {나}은/는 못 갈 줄 알았어” 한다',
          mark: '웃기',
          fx: '스트레스-8 신뢰+4 부부+3 의욕-2',
          then: '“알아. {나} 얼굴에 다 쓰여 있었어.” {아이}이/가 베개로 나를 때렸다. 자기도 반은 못 갈 줄 알았단다. 자던 {짝}까지 깨서 셋이 새벽 한 시까지 얘기했다. 다음 날 아침은 아무도 못 일어났다.',
          who: 'family',
          face: 'giggle',
        },
        {
          say: '“들어가서도 열심히 해야 돼” 한다',
          mark: '밀기',
          fx: '꾸준+7 정보+2 신뢰-5',
          then: '“…알아.” {아이}이/가 문을 닫고 나갔다. 다음 날 책상에 1학년 수업에서 쓰는 책이 한 권 놓여 있었다. 하루만 더 기뻐하게 둘걸 그랬다.',
          place: 'desk',
          face: 'quiet',
        },
      ],
    }),
    tale('dream-won', '꿈', {
      place: 'desk',
      who: 'child',
      face: 'quiet',
      tone: 'listen',
      alarm: 'talk',
      light: 'night',
      title: '붙었는데 안 가는 대학',
      text: (s) =>
        `{아이}이/가 휴대폰에 저장해 둔 ${dream(s).title} 합격 화면을 보고 있었다. 고1 때 책상 앞에 이름을 적어 붙인 대학이다. 붙었는데 ${going(s) ? `${j(going(s).school, '으로/로')} 가기로 했다` : '가지 않기로 했다'}. “이거 안 지워도 되지?”`,
      pick: [
        {
          say: '종이로 뽑아서 앨범에 넣어 준다',
          mark: '함께',
          fx: '신뢰+8 스트레스-5 체력-5',
          then: '합격 화면을 뽑아서 고등학교 입학 사진 옆에 꽂았다. {아이}이/가 그 밑에 ‘붙긴 붙었음’이라고 썼다. 나중에 누가 물어보면 꼭 이 얘기부터 할 거란다. 휴대폰에 있는 것도 안 지웠다.',
          face: 'home',
        },
        {
          say: '아쉽지 않냐고 물어본다',
          mark: '묻기',
          fx: '신뢰+5 스스로+5 스트레스+5',
          then: '“아쉽지. 붙었으니까 더 아쉽지.” {아이}이/가 바로 대답했다. 그래도 가기로 한 데를 안 바꾸겠단다. “아쉬운 건 아쉬운 거고.” 나는 그 말을 듣고 나니 오히려 잠이 안 왔다.',
          face: 'proud',
        },
        {
          say: '이제 지우고 새 학교 준비하자고 한다',
          mark: '규칙',
          fx: '의욕+4 꾸준+4 신뢰-6',
          then: '{아이}이/가 내 앞에서 사진을 지웠다. 며칠 뒤에 보니 휴지통에서 도로 꺼내 놨다. 나는 못 본 척했다. 그래도 새 학교 신입생 안내는 그날 밤에 끝까지 읽었다.',
          face: 'sulky',
        },
      ],
    }),

    tale('night-kid', '입시', {
      place: 'dinner',
      who: 'family',
      face: 'home',
      tone: 'listen',
      alarm: 'talk',
      title: '아이가 고른 대학의 고지서',
      text: (s) =>
        `${kidPlace(s).school} 등록금 고지서가 나왔다. 나는 ${j(myPlace(s).school, '을/를')} 바랐는데 ${held(s) ? '{아이}이/가 끝까지 가겠다고 해서' : '{아이} 말을 듣고'} 정한 대학이다. {아이}이/가 고지서를 보다가 말했다. “{나}은/는 아직도 거기가 더 좋아?”`,
      pick: [
        {
          say: '걱정되는 건 돈이라고 하고 통장을 보여 준다',
          mark: '정보',
          fx: '스스로+7 정보+2 스트레스+5',
          then: '식탁에 고지서와 통장을 같이 폈다. {아이}이/가 등록금 옆에 자기가 받을 용돈을 적고, 과외를 하나 해서 교통비는 자기가 내겠다고 했다. 정말 할지는 모르지만 적은 종이는 냉장고에 붙였다.',
          face: 'focus',
        },
        {
          say: '“아니. 네가 고른 데가 이제 나도 좋아” 한다',
          mark: '맡기기',
          fx: '신뢰+8 의욕+5 부부-4',
          then: (s) =>
            '{아이}이/가 고지서를 접어서 자기 책상 서랍에 넣었다. ' +
            (on(s, 'separate') ? '{짝}한테 전화했더니 왜 자기한테는 안 물어봤냐고 했다. ' : '{짝}은/는 방에 와서 왜 돈 걱정은 말 안 했냐고 했다. ') +
            '맞는 말이라 미안하다고 했다. 그래도 {아이}은/는 오랜만에 콧노래를 부른다.',
          face: 'cheer',
        },
        {
          say: '“장학금은 꼭 받아 와” 한다',
          mark: '밀기',
          fx: '꾸준+7 의욕-3 스트레스+6',
          then: '{아이}이/가 장학금 받는 기준을 찾아 읽더니 표정이 굳었다. 입학도 하기 전에 학점 걱정부터 한다. 그날 밤에 1학년 시간표를 세 번 다시 짰단다.',
          place: 'desk',
          face: 'uneasy',
        },
      ],
    }),
    tale('night-mine', '입시', {
      place: 'desk',
      who: 'child',
      face: 'quiet',
      tone: 'listen',
      alarm: 'talk',
      title: '마음을 바꿔 준 아이',
      text: (s) =>
        `{아이}이/가 ${myPlace(s).school} 1학년 시간표를 보고 있었다. 그날 밤에 내 말을 듣고 ${j(kidPlace(s).school, '을/를')} 포기했다. “{나}, ${kidPlace(s).school}에서 듣고 싶던 수업이 하나 있었거든. 여기에도 있나 찾아보는 중이야.”`,
      pick: [
        {
          say: '옆에 앉아서 같이 찾아본다',
          mark: '함께',
          fx: '신뢰+7 의욕+4 체력-7',
          then: '이름은 다른데 내용이 비슷한 수업을 하나 찾았다. 2학년이 돼야 들을 수 있다. {아이}이/가 달력 앱에 내년 3월로 적어 놨다. “까먹으면 {나}이/가 말해 줘.”',
          face: 'home',
        },
        {
          say: '“마음 바꿔 줘서 고마워” 한다',
          mark: '나서기',
          fx: '신뢰+5 부부+4 스트레스-4 집중-3',
          then: '“나도 생각해 보고 정한 거야. {나} 때문에만 간 거 아니야.” {아이}이/가 의자를 돌려 앉으며 말했다. 그 말이 진짜인지 나를 달래는 말인지는 모르겠다. 둘이 귤 한 바구니를 다 먹었다.',
          face: 'shy',
        },
        {
          say: '못 들은 척하고 방을 나온다',
          mark: '기다리기',
          fx: '체력+5 스스로+5 신뢰-6',
          then: '미안해서 할 말이 없었다. {아이}은/는 혼자 두 시간을 더 찾았다. 저녁에 물어보니 비슷한 수업이 있기는 하단다. “아까 {나} 들었으면서 그냥 나갔지?”',
          place: 'room',
          face: 'sulky',
        },
      ],
    }),
    tale('night-forced', '입시', {
      place: 'shutDoor',
      who: 'child',
      face: 'sulky',
      tone: 'awkward',
      alarm: 'talk',
      title: '내가 정한 대학',
      text: (s) =>
        `${myPlace(s).school} 신입생 단톡방에 들어오라는 문자가 왔는데 {아이}이/가 일주일째 안 들어갔다. ${kidPlace(s).school}에 가겠다는 걸 내가 못 가게 했다. 그 뒤로 대학 얘기만 나오면 방으로 들어간다.`,
      pick: [
        {
          say: '문 앞에서 미안하다고 말한다',
          mark: '나서기',
          fx: '신뢰+10 스트레스-6 부부-4 체력-6',
          then: (s) =>
            `“네 대학인데 내가 정했어. 미안해.” 한참 있다가 문이 열렸다. {아이}이/가 “이제 와서 ${kidPlace(s).school} 못 가잖아” 하고 울었다. 맞는 말이라 듣고만 있었다. 다음 날 {아이}이/가 단톡방에 들어갔다. 다 풀린 건 아니라고 한다.`,
          face: 'quiet',
        },
        {
          say: '입학식 날 입을 옷을 사러 가자고 한다',
          mark: '돈',
          fx: '의욕+6 스트레스-4 현금-25',
          then: '{아이}이/가 말없이 따라나섰다. 코트를 하나 골랐다. 25만 원이다. 거울 앞에서 조금 웃었다. 집에 오는 버스에서 {아이}이/가 말했다. “옷 사 줬다고 풀린 거 아니야.”',
          place: 'busStop',
          face: 'quiet',
        },
        {
          say: '“다 너 잘되라고 그런 거야” 한다',
          mark: '밀기',
          fx: '부부+4 꾸준+4 신뢰-10 스트레스+6',
          then: '“그 말 진짜 많이 들었어.” 문 너머로 그 말만 들렸다. 단톡방에는 그날 밤에 들어갔다. 인사말은 안 쓰고 읽기만 한단다. 저녁은 나랑 따로 먹는다.',
          face: 'sulky',
        },
      ],
    }),
  ]
})()
