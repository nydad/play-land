'use strict'
// 열 번의 봄. 2월에 고른 작은 약속, 3~5월 행동, 몇 년 뒤 돌아올 장면을 같은 물건에 연결한다.
// [이름, 아이가 건넨 말, 바람 A/B, 다시 꺼내는 달, 나중의 한마디, 장소]
const memoryRows = [
  [
    '합창단의 토요일',
    '공연 끝나고 맨 처음 누구 얼굴을 찾았게?',
    'family',
    'listen',
    27,
    '종이 사진 밑에 카메라를 그렸다. “다음번에는 내가 찍어 주면 어때?”',
    23,
  ],
  [
    '손잡이 닳은 줄넘기',
    '계속 걸리는 날엔 일찍 가고 싶어. 잘되는 날엔 같이 한 번만 더.',
    'move',
    'rest',
    48,
    '새 교복을 입고 나서 줄을 늘려 봤다. 예전에는 매듭을 세 번 묶어야 맞았다.',
    13,
  ],
  [
    '38초의 첫 영상',
    '찍히기 싫은 친구가 있으면 꺼 줄 수 있어야 하잖아.',
    'create',
    'listen',
    57,
    '사진을 올리기 전 물어봐 주기로 한 약속을 이번엔 자기가 친구에게 먼저 얘기했다.',
    26,
  ],
  [
    '아파트 열쇠고리',
    '서로 다른 학교에 가도 같이 만날 날을 만들어 줬으면 좋겠어.',
    'friend',
    'calendar',
    79,
    '단톡방에 처음 보는 교복이 많아졌다. 사진 뒷배경의 놀이터는 다 똑같았다.',
    16,
  ],
  [
    '점심방송 대본',
    '남들 앞에서 잘하는 것도 중요한데, 내 얘기를 끝까지 써 보고 싶어.',
    'book',
    'advice',
    96,
    '학교 축제 때 틀었던 방송을 꺼냈다. 한참 고민하다 지운 첫 줄을 정확히 기억하고 있었다.',
    23,
  ],
  [
    '둘이 먹던 떡볶이',
    '누구랑 놀았는지 내가 먼저 말할 때까지 기다려 줄래?',
    'listen',
    'friend',
    102,
    '시험이 끝나고 오랜만에 간 분식집. 옆자리에 앉았던 사람 얘기를 아이가 먼저 꺼냈다.',
    14,
  ],
  [
    '첫 통학 교통카드',
    '아침에는 멀어도 괜찮을 것 같은데, 돌아올 때 너무 피곤할까 봐.',
    'swap',
    'rest',
    109,
    '지갑에 여전히 그 카드가 있다. “대학 고를 때도 집까지 오는 길을 한 번은 가 보자.”',
    22,
  ],
  [
    '실험 노트의 물 자국',
    '친구들이 내 답을 고치려고 할 때 내가 한 말 기억해? 한 번 더 재 보자고 했잖아.',
    'experiment',
    'study',
    115,
    '6분 옆에 동그라미가 있다. 해석에 실패한 날 배운 것을 면접 준비 첫 문장으로 골랐다.',
    11,
  ],
  [
    '반으로 접은 원서표',
    '다들 좋은 데 가라고만 해. 내가 가고 싶은 데부터 적을래.',
    'check',
    'honor',
    117,
    '원서표를 펴 놓고 처음 접었던 선을 짚었다. “우리 이 날 진짜 오래 얘기했지.”',
    21,
  ],
  [
    '새 주소가 적힌 편지',
    '다음에 여기 오는 건 학생일 때랑 좀 다르겠지?',
    '',
    '',
    -1,
    '열 번의 봄이 지나도 가족이 쓰는 냉장고 달력의 크기는 그대로였다.',
    35,
  ],
]
const magnetTasks = {
  family: [
    '가족 나들이 한 번',
    1,
    '신뢰+3 부부+4',
    '같이 찍은 사진이 하나 늘었다.',
    '덜 바쁜 날을 찾다가 꽃이 졌다.',
  ],
  listen: [
    '부모 행동으로 두 달간 말 끊지 않기',
    2,
    '신뢰+5 스트레스-4',
    '아이 얘기를 전보다 한 마디 더 들었다.',
    '말을 꺼내려던 아이가 그냥 자기 방으로 갔다.',
  ],
  move: [
    '운동·산책 두 달',
    2,
    '피로-6 성실+2',
    '운동화 끈 길이까지 스스로 맞춘다.',
    '한쪽 손잡이가 다시 서랍 구석으로 밀렸다.',
  ],
  rest: [
    '온전히 쉬는 시간 두 달',
    2,
    '피로-7 열정+4',
    '친구들보다 늦게 일어나는 날도 좋단다.',
    '집에서도 시계를 자꾸 본다.',
  ],
  create: [
    '그림·영상 두 달',
    2,
    '표현+1 예술+2',
    '영상 마지막에 가족 이름이 한 줄 올라갔다.',
    '영상 프로젝트의 수정 날짜가 두 달 전이다.',
  ],
  friend: [
    '친구와 약속 두 달',
    2,
    '친구+6 자율+2',
    '서로 다른 학교의 급식 메뉴를 줄줄 외운다.',
    '메시지 창에 다음에 보자는 말만 남았다.',
  ],
  calendar: [
    '부모 행동으로 학부모 모임 한 번',
    1,
    '친구+4 부부+2',
    '가족들이 함께 비울 수 있는 오후를 찾았다.',
    '다른 가족들 달력을 끝내 맞추지 못했다.',
  ],
  book: [
    '글쓰기·독서 두 달',
    2,
    '국어+1 표현+1',
    '짧은 글 하나를 고쳐서 남겼다.',
    '책을 펴니 지난번에 접은 쪽이 그대로다.',
  ],
  advice: [
    '부모 행동으로 학교 상담 한 번',
    1,
    '자율+4 열정+3',
    '어떤 역할을 했는지 동아리 선생님께 들었다.',
    '선생님과 얘기할 날짜를 자꾸 놓쳤다.',
  ],
  swap: [
    '부모 행동으로 배우자와 두 번 교대',
    2,
    '배우자+6 부부+5',
    '가족 셋이 색연필을 하나씩 쥐고 표를 고쳤다.',
    '당번표는 여전히 한 사람의 색으로 가득하다.',
  ],
  experiment: [
    '작은 실험 두 달',
    2,
    '과학+1 자연+1',
    '실패한 값도 선을 긋지 않고 남겨 뒀다.',
    '실험 재료가 아까워질 만큼 시간이 지났다.',
  ],
  study: [
    '부모 행동으로 함께 문제 보기 두 번',
    2,
    '집중+4 성실+3',
    '내가 틀린 걸 아이가 고쳐 주다가 둘 다 웃었다.',
    '풀어 보자던 문제가 식탁에 그대로 남았다.',
  ],
  check: [
    '부모 행동으로 공고 확인 한 번',
    1,
    '자율+4 예민-4',
    '작년 시각이 적힌 메모를 바꿨다.',
    '공고를 보자는 말만 몇 번 했다.',
  ],
  honor: [
    '두 달 동안 아이의 쪽지대로',
    2,
    '열정+4 신뢰+4',
    '“내가 계획해도 되는 시간이 생겼어.”',
    '어른들이 적은 달력에는 아이의 색이 없었다.',
  ],
}
const iconPixels = [
  [
    '..............',
    '.....rr.......',
    '.bbbbbbbbbbb..',
    '.bwwwwwwwwwb..',
    '.bwuuyuuuuwb..',
    '.bwuyyyuuuwb..',
    '.bwuuuuuguwb..',
    '.bwgguggggwb..',
    '.bwgggggggwb..',
    '.bwwwwwwwwwb..',
    '.bwwwrrwwwrb..',
    '.bbbbbbbbbbb..',
  ],
  [
    '...bbbbbbb....',
    '..br......b...',
    '.br.......br..',
    '.br.......br..',
    '.br.......br..',
    '..br......br..',
    '..br......br..',
    '..bbyb..bybb..',
    '..byyb..byyb..',
    '..byyb..byyb..',
    '..bbbb..bbbb..',
    '..............',
  ],
  [
    '..............',
    '.....bbbb.....',
    '..bbbyyyyb....',
    '.brrrbbbbbbb..',
    '.bybbbuubbub..',
    '.byybuuuuwub..',
    '.byybuwuuuub..',
    '.byybbuuuubb..',
    '.brrrbbbbbrb..',
    '.bbbbbbbbbbb..',
    '..............',
    '..............',
  ],
  [
    '....bbb.......',
    '...byyyb......',
    '..byywyyb.....',
    '..byy.byb.....',
    '..byybyyb.....',
    '...byyyyb.....',
    '....bbbbbb....',
    '.......bybb...',
    '........bybb..',
    '.........byyb.',
    '..........bb..',
    '..............',
  ],
  [
    '.....bbb......',
    '....bwwwb.....',
    '...buuuuub....',
    '...bwwwwwb....',
    '...buuuuub....',
    '...bwwwwwb....',
    '....brrrb.....',
    '.....bub......',
    '.....bub......',
    '.....bbb......',
    '....brrrb.....',
    '...bbbbbbb....',
  ],
  [
    '...w....w.....',
    '....w..w......',
    '...wrw..w.....',
    '...ryrryry....',
    '..byrryryrb...',
    '.bwwwwwwwwwb..',
    '..brrrwrrrb...',
    '..brrwwwrrb...',
    '...brrwrrb....',
    '....bbbbb.....',
    '..............',
    '..............',
  ],
  [
    '..............',
    '..bbbbbbbbb...',
    '.bgggggggggb..',
    '.bgwwwwwwwgb..',
    '.bguuuuuuugb..',
    '.bgwwwwwwwgb..',
    '.bgggggggggb..',
    '.byygggggyyb..',
    '..bbbbbbbbb...',
    '...bb...bb....',
    '..............',
    '..............',
  ],
  [
    '......bbbbbb..',
    '......bwwwwb..',
    '.......b..b...',
    '......bw.b....',
    '......bw.b....',
    '.....buwb.....',
    '.....buub.....',
    '....buwb......',
    '...buuub......',
    '...bwub.......',
    '....bb........',
    '..............',
  ],
  [
    '.....bbbb.....',
    '.....brrb.....',
    '....bbbbbb....',
    '...bwwbwwwb...',
    '..bwwwbwwwb...',
    '..bwwwbbbwb...',
    '..bwwwwwwwb...',
    '...bwwwwwb....',
    '....bbbbbb....',
    '.....brrb.....',
    '.....bbbb.....',
    '..............',
  ],
  [
    '..............',
    '.....bb.......',
    '....brrb......',
    '...byyyyb.....',
    '..byyyyyyb....',
    '.bbbbbbbbbb...',
    '.bwbbwwwbbwb..',
    '.bwwbbbbbwwb..',
    '.bwwwbbbwwwb..',
    '.bwwwwwwwwwb..',
    '.bbbbbbbbbbb..',
    '..............',
  ],
]
function magnetIcon(id) {
  const palette = { y: '#ffcd64', b: '#392f4d', r: '#e47a68', g: '#62b699', w: '#fffbea', u: '#82b8ea' }
  let pixels = ''
  iconPixels[id].forEach((str, y) =>
    [...str].forEach((ch, x) => {
      if (palette[ch])
        pixels += '<rect width="1" height="1" x="' + x + '" y="' + y + '" fill="' + palette[ch] + '"/>'
    }),
  )
  return '<svg viewBox="0 0 14 12" aria-hidden="true" shape-rendering="crispEdges">' + pixels + '</svg>'
}
function currentPromise(s) {
  return s.keepsakes.find((r) => r.key && r.resolved == null)
}
function newMagnet(s, key) {
  const grade = year(s),
    config = memoryRows[grade]
  if (!config || s.keepsakes.some((row) => row.grade === grade)) return false
  if (key && ![config[2], config[3]].includes(key)) return false
  const thing = grade === 0 && s.flags.memory ? s.flags.memory : config[0]
  s.keepsakes.push({ grade, turn: s.turn, thing, key, done: 0, resolved: key ? null : 'open' })
  note(
    s,
    thing,
    key ? '봄에 할 일 · ' + magnetTasks[key][0] : '약속을 얹지 않고 추억만 남겼다.',
    config[6],
    true,
  )
  return true
}
function checkMagnet(s, b) {
  const r = currentPromise(s)
  if (!r || s.turn <= r.turn || s.turn > r.turn + 3) return
  const hobby = { family: 7, move: 3, rest: 0, create: 5, friend: 1, book: 4, experiment: 2 }
  const action = { calendar: 'meet', check: 'verify' }[r.key] || r.key
  const progress =
    r.key === 'honor'
      ? b.honor
      : Object.hasOwn(hobby, r.key)
        ? s.plan.hobby === hobby[r.key]
        : s.actions.some((a) => a.key === action)
  if (progress) r.done++
}
function finishPromise(s) {
  const r = currentPromise(s)
  if (!r || s.turn < r.turn + 4) return null
  const [task, count, reward, good, bad] = magnetTasks[r.key]
  r.resolved = r.done >= count ? 'kept' : 'missed'
  const ok = r.resolved === 'kept',
    line = ok ? good : bad,
    fx = ok ? reward : '신뢰-3 스트레스+2'
  if (ok && r.key === 'create') s.flags.video = (s.flags.video || 0) + 1
  if (ok && r.key === 'experiment') s.portfolio += 0.6
  if (!ok) s.broken++
  applyEffects(s, fx)
  note(s, r.thing + ' · ' + (ok ? '지킨 약속' : '미안한 저녁'), line, 21, true)
  return {
    kind: 'receipt',
    title: task + '　' + r.done + '/' + count,
    body: line,
    fx,
    scene: { place: 21, who: 'self', mood: ok ? 'cheer' : 'quiet' },
  }
}
function memoryEcho(s) {
  const entry = s.keepsakes.find((m) => memoryRows[m.grade][4] === s.turn && !m.echoed)
  if (!entry) return null
  entry.echoed = true
  const row = memoryRows[entry.grade],
    ok = entry.resolved === 'kept',
    missed = entry.resolved === 'missed'
  const extra = ok
    ? ' “그때 했던 약속도 진짜 지켜 줬잖아.”'
    : missed
      ? ' “그 봄에는 좀 서운했어. 오늘은 잠깐 얘기해도 돼?”'
      : ''
  const fx = ok ? '신뢰+2 열정+2' : missed ? '자율+2' : '열정+1'
  applyEffects(s, fx)
  note(s, '꺼내 본 ' + entry.thing, row[5] + extra, row[6], true)
  return {
    kind: 'receipt',
    title: evidenceLabel(entry),
    body: row[5] + extra,
    fx,
    scene: { place: row[6], who: 'self', mood: ok ? 'cheer' : 'kids' },
  }
}
const evidenceLabel = (r) => grades[r.grade] + '의 기억 · ' + r.thing

function fridgeLine(r) {
  if (!r.key) return '이야기만 간직한 날'
  const task = magnetTasks[r.key]
  return (
    task[0] + ' · ' + ({ kept: '약속을 지켰다', missed: '다음으로 미뤘다' }[r.resolved] || '기록 중')
  )
}
function keepsakesPanel(items) {
  return items.length
    ? items
        .slice()
        .reverse()
        .map((r) => {
          const task = magnetTasks[r.key]
          return (
            '<div class="memento">' +
            magnetIcon(r.grade) +
            '<div><b>' +
            evidenceLabel(r) +
            '</b><br><span>' +
            memoryRows[r.grade][1] +
            '</span><br><small>' +
            (r.resolved ? fridgeLine(r) : task[0] + ' · ' + r.done + '/' + task[1]) +
            '</small>' +
            (r.echoed ? '<p>' + memoryRows[r.grade][5] + '</p>' : '') +
            '</div></div>'
          )
        })
        .join('')
    : noteBox(
        '초3 2월에 냉장고에 첫 자석을 붙여요. 첫 공연에서 어떤 선택을 했는지 기억해 두세요.',
        'post',
      )
}
function magnetStrip() {
  const r = currentPromise(s),
    task = r ? magnetTasks[r.key] : null
  let label = r
    ? '5월까지 · ' + task[0] + ' ' + r.done + '/' + task[1]
    : '우리 집 냉장고 · ' + s.keepsakes.length + '/10'
  const shelf = memoryRows
    .map((m, i) => {
      const item = s.keepsakes.find((r) => r.grade === i)
      return (
        '<span class="magnet ' +
        (item ? item.resolved || 'active' : 'empty') +
        '">' +
        (item ? magnetIcon(i) : grades[i]) +
        '</span>'
      )
    })
    .join('')
  return btn(
    '<span class="fridgeTitle">' + label + '　›</span><span class="magnetRow">' + shelf + '</span>',
    () =>
      modal(
        '우리 집 냉장고',
        noteBox(
          '매년 2월 한 가지 추억을 붙이고, 원하면 새 학기 약속을 더합니다. 약속은 3월부터 5월까지 한 달에 한 번씩 기록하고 6월에 돌아봐요.',
          'post',
        ) + keepsakesPanel(s.keepsakes),
      ),
    'fridge',
  )
}
function keepView() {
  const i = year(s),
    card = memoryRows[i],
    label = i === 0 && s.flags.memory ? s.flags.memory : card[0]
  show({ place: 31, who: 'self', mood: 'kids' }, s.name + '의 겨울 정리', '“' + card[1] + '”')
  const saveKey = (key) => {
    newMagnet(s, key)
    done()
  }
  const keyOption = (key) => btn(magnetTasks[key][0], () => saveKey(key), 'option')
  const changes = s.record.slice(-11)
  const results = changes.length
    ? noteBox(
        field('이번 학년 평균 피로', Math.round(mean(changes.map((r) => r.tired)))) +
          field('이번 학년 평균 열정', Math.round(mean(changes.map((r) => r.drive)))) +
          field('아이와 보낸 달', s.record.length + '개월'),
        'tip',
      )
    : ''
  write(
    header(grades[i] + '　/　냉장고 속 한 해', label) +
      '<div class="memento hero">' +
      magnetIcon(i) +
      '<p>다음 봄에 함께할 약속 하나를 붙일까요? <b>3월부터 5월까지</b> 생활에 반영돼요.</p></div>' +
      stack(
        keyOption(card[2]) + keyOption(card[3]) + btn('일단 추억만 남기자', () => saveKey(null), 'pale'),
      ) +
      results,
  )
}
