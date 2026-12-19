// The ticket has a seat, a name and an imprint. All three live in the current run.
export const keepsakes = ['반쪽 관람권', '수놓은 이름표', '별 모양 도장']
export const cast = ['단비', '태진', '한별', '씨름도깨비 두억', '혼길지기 월하', '인왕산 산군 흑범']
export function remember(g, i, x, y) {
  if (i < 0 || i > 2 || g.memories.includes(i)) return
  g.memories.push(i)
  g.notice = { i, t: 2.6 }
  if (x != null) {
    g.effect('ring', x, y - 30, 0.43, '#ffda66', { r: 81 })
    g.text(x, y - 80, keepsakes[i], '#fff1ad', 20)
  }
  g.sound('coin')
}
export const reunited = (g) => [0, 1, 2].every((i) => g.memories.includes(i))
export function chapter(g, when = 'before') {
  const has = (i) => g.memories.includes(i),
    pages = []
  let slug = ''
  const say = (scene, speaker, line, line2 = '', name = '') =>
    pages.push({ scene, speaker, line, line2, slug, name: name || cast[speaker] || '기록원' })
  const risk = !!g.road
  if (when === 'last') {
    slug = '9회 말   /   2사 만루'
    say(6, 5, '내가 문을 열면 저 함성이 다 사라진다.', '또 빈 관중석에서 나 혼자 밤을 새우라고?')
    say(2, 2, '그럼 내일도 보러 와. 네 자리, 비워 둘게.', '단비야. 이번엔 끝까지 봐. 공에서 눈 떼지 마!')
  } else if (when === 'ending') {
    slug = '경기 종료   /   00시 00분'
    say(7, 0, '쳤다! 언니, 봤어?', '드디어 언니 공을 쳤어!')
    say(
      8,
      1,
      '막차가 홈으로 들어옵니다!',
      '잃어버린 십 년을 찾아가실 분은 모두 내려 주세요.',
      '태진  ·  구장 방송'
    )
    if (reunited(g)) {
      slug = '아침 첫 경기   /   귀가'
      say(10, 0, '3루 쪽 맨 앞줄. 한별. 그리고 이 별 도장.', '언니, 차표 다 고쳤어. 이리로 내려!')
      say(11, 2, '…너 언제 나보다 커졌냐?')
      say(11, 0, '십 년이나 걸렸거든.', '이제 아흔아홉 개 남았어. 약속 안 잊었지?')
    } else {
      slug = '아침 첫 경기   /   빈자리'
      say(9, 2, '이상하다. 내 표만 검표가 안 돼.', '단비야, 내 글러브 좀 봐 줄래?')
      say(10, 0, '언니가 큰 별. 내가 작은 별.', '맨날 하나만 그리더니… 이번엔 내 것도 그렸네.')
      say(0, 2, '…치직… 내일도 나올 거지?', '다음엔 변화구다.', '라디오 너머  ·  한별')
    }
    return pages
  } else if (when === 'after') {
    if (g.stage === 2) {
      slug = '1장 끝   /   막차를 쫓아'
      say('ballpark', 3, '그날 내가 문을 잠갔다. 너까지 사라질까 봐.', '네 언니가 관중을 전부 막차에 태웠어.')
      say(
        4,
        3,
        '내 오토바이 가져가. 막차가 다리 밑을 지날 거야.',
        '표를 물고 달아난 드론 다섯 대도 보일 게다.'
      )
    } else if (g.stage === 5) {
      slug = '2장 끝   /   한 장 모자란 표'
      say(
        'temple',
        4,
        '네 언니는 자기 표를 찢어 모두의 차표로 썼다.',
        '좌석, 이름, 별 도장. 셋이면 새 표를 끊어 주마.'
      )
      say(5, 2, '흑범은 마지막 공을 자기 궁에 숨겼어.', '그 공을 치면 이 열차도 집에 갈 수 있어.')
    }
  } else
    switch (g.stage) {
      case 0:
        slug = '을지 야시장   /   밤 11시 59분'
        say(0, 2, '…치직… 단비야.', '아직도 내 공, 기다리고 있어?', '고장 난 라디오')
        say(1, 0, '언니?', '이 라디오, 건전지도 없는데…')
        slug = '10년 전   /   결승전'
        say(2, 2, '내가 마지막 아웃 잡고 올게.', '그러고 나면 네 타격 연습, 딱 백 개다. 약속!')
        say(
          3,
          -1,
          '9회 말, 한별의 마지막 공이 허공에서 멈췄다.',
          '그날 밤 구장에선 투수와 관중 전원이 사라졌다.'
        )
        break
      case 1:
        slug = '1장   /   찢긴 표 한 장'
        say(
          risk ? 'cages' : 'arcade',
          1,
          risk ? '저 투구기, 십 년째 공 하나를 물고 있어.' : '봐. 십 년 전 결승전이 저 기계에서 계속 돌아가.',
          risk ? '귀신들을 쫓아내면 투구기가 표를 뱉을 거야.' : '저기 금빛 상자에 그날 관람권이 보여.'
        )
        break
      case 2:
        slug = '1장   /   마지막 문지기'
        say(
          'ballpark',
          3,
          '여긴 산 사람이 넘어갈 문이 아니야, 꼬맹이.',
          '정 가겠다면 나랑 씨름 한 판 하든가!'
        )
        say(
          1,
          0,
          has(0) ? '그럼 이 표는 뭔데? 우리 자리잖아.' : '거짓말. 언니가 이쪽에서 날 불렀어.',
          '그리고 나 이제 꼬맹이 아니거든!'
        )
        break
      case 3:
        slug = '2장   /   돌아오지 않는 막차'
        say(4, 1, '단비야, 창문 좀 봐. 저 사람들…', '십 년 전 그 경기 응원가를 아직 부르고 있어.')
        say(5, 2, '창문에서 떨어져! 나까지 내리면 열차가 멈춰.', '제발, 이 사람들부터 집에 보내 줘.')
        break
      case 4:
        slug = '2장   /   등번호 09'
        say(
          risk ? 'harbor' : 'bridge',
          0,
          risk ? '저 배에 걸린 유니폼, 언니 거야!' : '이 실밥… 엄마가 한 땀씩 꿰맨 거야.',
          risk ? '저 귀신들을 몰아내고 이름표를 되찾자.' : '바람에 날아간 이름표도 저 끝에 있을 거야.'
        )
        break
      case 5:
        slug = '2장   /   달빛 검표소'
        say(
          'temple',
          4,
          '약수를 길어 혼을 건네 온 지 천 년이다.',
          '만팔천 명을 살렸는데, 한 명을 더 데려가겠다고?'
        )
        say(
          'temple',
          0,
          has(1) ? '이 이름, 승객 명단에 있지? 한별.' : '아직 줄 맨 끝에 언니가 서 있어.',
          '표가 없으면 만들면 돼. 펀치 좀 빌릴게!'
        )
        break
      case 6:
        slug = '3장   /   마지막 중계'
        say(
          'roof',
          1,
          '저 범은 인왕산을 지켰어. 마을이 사라질 때까지.',
          '이젠 이 탑에서 하루 종일 그날의 함성만 틀고 있어.'
        )
        say(0, 0, '태진아, 마이크 좀 잡아 줘.', '관중들한테 알려야지. 대타가 왔다고.')
        break
      case 7:
        slug = '3장   /   구장으로 가는 샛길'
        say(
          risk ? 'altar' : 'forest',
          1,
          risk ? '산군이 제단에다 검표 도장을 숨겨 놨어.' : '저 발자국 끝에 검표소가 하나 더 있어.',
          '별 모양이야. 너희 둘이 공에 그리던 바로 그거.'
        )
        break
      case 8:
        slug = '3장   /   끝내기 타석'
        say(6, 5, '들리느냐? 저 만팔천의 함성이.', '여기선 아무도 지지 않는다. 경기가 끝나지 않으니까.')
        say(
          6,
          0,
          reunited(g) ? '검표 끝. 마지막 한 사람도 집에 데려갈 거야.' : '그 함성, 한 번만 제대로 들어 봐.',
          '다들 다음 공을 던져 달라고 외치잖아!'
        )
        break
    }
  return pages
}
export const crossings = {
  market: ['태진아, 라디오에서 또 소리가 나!', '장승의 금줄이야. 뛰어넘어!'],
  arcade: ['계속 같은 장면이야. 9회 말, 투 아웃.', '저 금빛 상자! 안에 관람권이 있어.'],
  cages: ['오른쪽 투구기에서 또 온다!', '그물이 찢어졌어. 저 너머가 구장이야.'],
  station: ['차창에 누가 썼어. 한강으로 오라고.', '차사가 온다! 오랏줄에 묶이면 귀불을 쳐내!'],
  bridge: ['응원가가 들려. 강 건너편에서!', '저기 금빛 상자에 뭔가 걸렸어.'],
  harbor: ['파도가 물러날 때 건너자!', '뱃머리 쪽이야. 이름표를 잡아!'],
  roof: ['태진아, 주파수 맞췄어. 마이크 켜!', '불가사리다! 송신탑을 통째로 먹겠어!'],
  forest: ['발자국이 두 갈래로 갈라졌어.', '검표소다! 금빛 상자부터 열자.'],
  altar: ['번개가 떨어진 자리에 별이 새겨졌어.', '저 문 너머야. 별 도장이 보여!'],
}

// The game is already won. Later pitches give more time to swing, and the
// third comes with a guided swing so timing can never block the ending.
export function pitchState() {
  return { n: 1, t: 0, impact: 2.12, swing: 0, hit: 0, perfect: false, assist: false }
}
export function swingLast(ball, sound) {
  if (ball.hit || ball.swing > 0) return
  const error = Math.abs(ball.t - ball.impact)
  ball.swing = 0.22
  if (error < (ball.n === 1 ? 0.23 : 0.36)) {
    ball.hit = 0.001
    ball.perfect = !ball.assist && error < 0.09
    sound('heavy')
    sound('ult')
  } else sound('swing')
}
export function pitchTick(ball, dt, sound) {
  ball.t += dt
  ball.swing = Math.max(0, ball.swing - dt)
  if (ball.hit) {
    ball.hit += dt
    return ball.hit >= 1.46
  }
  if (ball.n === 3 && ball.t >= ball.impact) {
    ball.assist = true
    ball.swing = 0
    swingLast(ball, sound)
  } else if (ball.t > ball.impact + 1.1) {
    ball.t = 0
    ball.n++
    ball.impact += 0.32
    ball.swing = 0
    sound('ready')
  }
  return false
}
