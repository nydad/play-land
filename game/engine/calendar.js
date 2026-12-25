'use strict'
// 달마다 벌어질 일을 고르고, 한 번의 선택을 끝까지 책임진다.
// 모든 일은 s.queue 에 week(0~3)와 함께 들어가고, 그 주가 되면 화면이 멈춰 선다.
const lastWeek = 3
function turnOf(text) {
  const m = /^(초5|초6|중1|중2|중3|고1|고2|고3|재수)-(\d{1,2})$/.exec(text || '')
  return m ? grades.indexOf(m[1]) * 12 + ((+m[2] + 9) % 12) : null
}
let storyIndex = null
// 달이 적힌 글이 아니면 어느 달에 와도 된다. from ~ to 에 big, must, arc, odds 가운데 하나라도 붙은 이야기는
// 섞어 뽑지 않고, 집마다 그 안에서 달 하나를 뽑아 둔다(ownTurn). 같은 이야기라도 집마다 다른 달에 온다.
const roams = (e) => !!(e.big || e.must || e.arc || e.odds != null)
function storyBook() {
  if (storyIndex) return storyIndex
  const packs = [
    typeof storiesA === 'undefined' ? [] : storiesA,
    typeof storiesB === 'undefined' ? [] : storiesB,
    typeof storiesC === 'undefined' ? [] : storiesC,
    typeof storiesD === 'undefined' ? [] : storiesD,
    typeof storiesE === 'undefined' ? [] : storiesE,
    typeof storiesF === 'undefined' ? [] : storiesF,
    typeof storiesZ === 'undefined' ? [] : storiesZ,
    typeof storiesG === 'undefined' ? [] : storiesG,
    // 고등학교 입시. p 는 원서를 낼 때까지, q 는 들어간 뒤다.
    typeof storiesP === 'undefined' ? [] : storiesP,
    typeof storiesQ === 'undefined' ? [] : storiesQ,
    typeof storiesM === 'undefined' ? [] : storiesM,
    // 이번 계절에만 고를 수 있던 카드의 뒷이야기(once.js)
    typeof storiesOnce === 'undefined' ? [] : storiesOnce,
    typeof storiesFund === 'undefined' ? [] : storiesFund,
    // n 은 둘째를 키우는 집, y 는 앞 회차의 아이가 부모가 된 집, r 은 친구 넷과 부모 자신의 이야기다.
    typeof storiesN === 'undefined' ? [] : storiesN,
    typeof storiesY === 'undefined' ? [] : storiesY,
    typeof storiesR === 'undefined' ? [] : storiesR,
    // s 는 소소한 하루, l 은 첫사랑과 연애다.
    typeof storiesS === 'undefined' ? [] : storiesS,
    typeof storiesL === 'undefined' ? [] : storiesL,
    // u 는 고를 일이 비던 달(고2~고3 여름, 방학)의 이야기다.
    typeof storiesU === 'undefined' ? [] : storiesU,
    // v 는 그러고도 심심하던 봄, 중1 여름, 고2 11월, 고3 1월의 이야기다.
    typeof storiesV === 'undefined' ? [] : storiesV,
    // w 는 첫사랑 사이사이에 부모가 고르는 일과 가족 여행에서 벌어진 일이다.
    typeof storiesW === 'undefined' ? [] : storiesW,
    // q2 는 합격 발표가 난 뒤의 밤이다. aspiration.js 의 collegeNights 가 연다.
    typeof storiesQ2 === 'undefined' ? [] : storiesQ2,
    // z2 는 큰일이 없는 2학기의 짧은 줄기와 통장이 오래 마이너스인 집의 이야기다. affairs.js 의 yarnWeek 가 연다.
    typeof storiesZ2 === 'undefined' ? [] : storiesZ2,
    // hx 는 고등학교의 위기 다섯이다. senior.js 의 crux 가 연다.
    typeof storiesHx === 'undefined' ? [] : storiesHx,
    // ho 는 첫 봄에 그 동네와 그 형편의 집에만 나는 이야기다. 아래 issueMonth 가 homeTale 로 부른다.
    typeof storiesHo === 'undefined' ? [] : storiesHo,
    // 같이 사는 동물(thinglist.js)
    typeof storiesPet === 'undefined' ? [] : storiesPet,
    affairStories,
  ].flat()
  const book = { all: new Map(), fixed: new Map(), pool: [], roam: [] }
  for (const e of packs) {
    book.all.set(e.id, e)
    // day 가 붙은 이야기는 달력(scheduledTasks)이 그날에 부른다. 여기서 또 부르면 두 번 온다.
    if (e.at && !e.day)
      for (const at of [e.at].flat()) {
        const t = turnOf(at)
        if (!book.fixed.has(t)) book.fixed.set(t, [])
        book.fixed.get(t).push(e)
      }
    // 큰돈 이야기(stories-m.js)와 소소한 하루(stories-s.js)는 섞어 뽑지 않고 moneyStory 와 hearts.small 이 때를 정한다.
    else if (!e.day && e.from && e.money == null && !e.small) book[roams(e) ? 'roam' : 'pool'].push({ e, a: turnOf(e.from), b: turnOf(e.to) })
  }
  for (const e of typeof crises === 'undefined' ? [] : crises) book.all.set(e.id, e)
  // 고른 일이 게이지에서 티가 나게 무게를 싣는다. 저절로 지나가는 작은 일은 가볍게, 직접 고르는 일은 무겁게.
  for (const e of book.all.values()) weighStory(e, isLight(e) ? 0.78 : 1.1)
  return (storyIndex = book)
}
const storyOf = (id) => storyBook().all.get(id)
// 별거 중에는 짝이 집에 있는 이야기를 보내지 않는다. 조건에 separate 를 직접 적은 이야기와 고비는 그 조건대로 둔다.
const bothHome = new WeakMap()
const tellsOfBoth = (e) => {
  if (!bothHome.has(e))
    bothHome.set(
      e,
      !(String(e.if || '') + String(e.crisis || '')).includes('separate') &&
        (/[{](짝|다른부모)[}]|셋이|세 식구/.test([e.text, e.lines, ...(e.pick || []).map((p) => p.say)].map(String).join(' ')) ||
          // 고른 뒤의 글에도 집에 없는 {짝}이 식탁에 앉아 있으면 안 된다. ‘애들 셋이’처럼 식구가 아닌 말은 여기서 안 따진다.
          /[{](짝|다른부모)[}]|세 식구/.test((e.pick || []).flatMap((p) => [p.then, p.risk?.then]).map(String).join(' '))),
    )
  return bothHome.get(e)
}
// 달력에 적힌 날(day)의 글은 따로 사는 집에 맞춰 스스로 바뀐다.
const needsBoth = (e) => !e.crisis && !e.day && tellsOfBoth(e)
// 절교한 단짝이 그 뒤에 놀러 오는 이야기({단짝})는 보내지 않는다.
const tellsOfPal = (e) => (e.palTold ??= /\{단짝\}/.test([e.text, e.title, ...(e.pick || []).map((p) => p.then)].map(String).join(' ')))
const palGone = (s) => s.flags?.parted != null && buddyAt(s, s.seen?.['f-fridge'] ?? s.turn) !== buddyName(s)
// 회사에 뽑힌 고3의 집에는 어른끼리 하는 수능이나 대학 얘기도 오지 않는다. 와도 되는 것은 highs.js 의 jobOk 에 적혀 있다.
const tellsOfCollege = (e) =>
  (e.collegeTold ??= /수능|모의고사|원서|대학|등급|수시|정시|재수|의대/.test([e.title, e.text, e.lines, ...(e.pick || []).flatMap((p) => [p.say, p.then])].map(String).join(' ')))
const jobMisses = (s, e) => hiredNow(s) && !jobOk.has(e.id) && !e.id.startsWith('g-work-') && tellsOfCollege(e)
// 기숙사에 사는 아이는 방학에 집에 와 있어도 큰일을 새로 시작하지 않는다. 개학하면 이어 갈 수가 없다.
// 밤마다 집이 쿵쿵거린다는 인터폰, 아이가 다니던 학원 일, 아이가 학원에 있을 시간에 온 우는 전화도 아이가 집에 살아야 벌어진다.
const dormMisses = (s, e) => highs[highKind(s)].dorm && (affairs[affairByOpen(e.id)]?.who === 'child' || ['floor', 'hakwon', 'voice'].includes(affairByOpen(e.id)))
// 부부 사이가 바닥인 집에서 둘이 노을을 보러 가거나 극장에 가면 화면의 숫자가 거짓말처럼 보인다.
const warmTales = new Set(['b-heart', 'b-kickout', 'c-christmas', 'c-trip', 'd-chicken-car', 'e-tuesday', 'f-rooftop', 'z-eun-walk'])
// 아이가 학교에 다니는 날이어야 말이 되는 이야기. 방학이거나 학교에 못 가는 동안에는 미룬다.
const classTales = new Set('b-witness-after b-exam-low b-exam-mid b-table b-knit b-smoke b-mic h-visit h-nap d-baby d-bell d-seteuk c-cheat'.split(' '))
const classMisses = (s, e) => classTales.has(e.id) && (isVacation(s) || absentNow(s))
const fits = (s, e) => !classMisses(s, e) && !(s.부부 < 30 && warmTales.has(e.id)) && !highMisses(s, e) && !jobMisses(s, e) && !dormMisses(s, e) && !(typeof nextMisses === 'function' && nextMisses(s, e)) && !affairSkips(s, e) && !(palGone(s) && tellsOfPal(e)) && (!e.if || !!e.if(s)) && !playDays.hides(s, e) && !(on(s, 'separate') && needsBoth(e))
// 예전 화면이 쓰던 이름. 이야기 하나를 몇 달 뒤로 예약한다.
function queueKey(s, id, delay = 0, from = null) {
  if (!storyOf(id)) return false
  if (s.due.some((d) => d.id === id) || s.queue.some((q) => q.id === id)) return false
  if (delay) s.due.push({ turn: s.turn + delay, id, from })
  else s.queue.push({ kind: 'story', id, week: s.week, from })
  return true
}
// ── 고등학교 입시의 날 ──
// 학교마다 발표 봉투가 오는 [달, 주]. 영재학교는 8월 이야기(p-sci-won, p-sci-aug)가 알려 주므로 여기 없다.
const highDays = { art: [79, 3], work: [80, 0], job: [80, 3], sci: [81, 0], lang: [81, 3], jasa: [81, 3] }
// 그달에 올 봉투. 앞으로의 달을 미리 볼 때는 낸 것만 적고 붙었는지는 정하지 않는다.
// 과학고에 떨어진 집은 봉투 대신 다음 원서를 고르는 이야기(p-sci-dec)를 겪는다.
const envelopes = (s, turn = s.turn) =>
  Object.entries(highDays)
    .filter(([key, [at]]) => {
      const row = at === turn && s.high?.sent?.[key]
      return row && !row.gone && row.open == null && (key !== 'sci' || turn !== s.turn || resultHigh(s, key).in)
    })
    .map(([key, [, week]]) => ({ kind: 'highday', key, week }))
// 추첨이 아니라 원서를 내서 갈 학교가 정해진 집
const byLetter = (s) => !!highWon(s) || on(s, 'jasago')
// 고등학교를 정하고 원서를 내는 이야기
const aboutHigh = (id) => /^(p-|c-(fork|interview|pass|fail))/.test(id)
// 입시가 생기면서 새로 멈춘 수. 자사고 원서(c-)는 전에도 있던 이야기라 세지 않는다.
// 앞 회차를 이은 집에만 오는 이야기(stories-n.js, stories-y.js)
const kinTale = (e) => /^[ny]-/.test(e.id)
// 한 달에 한 편만 나가는 이야기 줄기
const strand = (id) => (id.startsWith('r-') ? 'r' : /^(l|w-love)-/.test(id) ? 'l' : '')
// 둘째를 키우는 집과 다음 세대의 집에서 그 집에만 오는 이야기로 멈춘 수. 그만큼 보통 이야기가 자리를 비켜서 한 판에 멈추는 횟수는 그대로다.
const kinSeats = (s) => (s.elder ? Object.keys(s.seen).filter((id) => kinTale({ id }) && !isLight(storyOf(id))).length : 0)
// 친구 넷과 내 얘기(stories-r.js), 사진과 놀이(playdays.js)가 온 수. 이만큼 보통 이야기가 자리를 비킨다. 갈림길은 덤으로 더 멈추는 날이라 세지 않는다.
const pathSeats = (s) => Object.keys(s.seen).filter((id) => id.startsWith('r-') && !paths.roads.has(id) && !canPass(storyOf(id))).length + playDays.seats(s)
// 소소한 하루, 첫사랑, 내 얘기가 온 만큼 비켜야 할 자리. 온 만큼 다 비키게 했더니 재미있는 옛 이야기까지 안 와서 넷에 셋만 비킨다.
const owedSeats = (s) => Math.round((hearts.seats(s) + pathSeats(s)) * 0.75)
// 이 집에서 자리를 비키는 이야기인가. 고등학교가 본편이라 중학교까지가 더 많이 비킨다.
const gives = (s, e, full) => roll(s, 'gives/' + e.id, 0) < (full ? 0.9 : early(s) ? 0.5 : 0.3)
const highSeats = (s) => Object.keys(s.seen).filter((id) => id.startsWith('p-')).length + Object.values(s.high?.sent || {}).filter((row) => row.open != null).length
// 회사에 뽑힌 고3에게 안 오는 날. 학부모 단톡방도 대학 얘기뿐이라 뺀다.
const collegeDays = 'recommend mock apply e-pray e-pray-again exam interview e-essay e-essay-again audition decisions regular rush shortlist notice eve'.split(' ')
const collegeDay = (q) => collegeDays.includes(q.kind === 'story' ? q.id : q.kind)
const hiredNow = (s) => on(s, 'hired')
const rideDue = (s) => !s.flags?.rode && !highs[highKind(s)].dorm
function scheduledTasks(s, turn = s.turn) {
  const y = year({ turn }),
    m = month({ turn }),
    tasks = [],
    task = (kind, week) => tasks.push({ kind, week }),
    // 그날에 이야기 한 편이 온다. 달력에 적히는 이름은 이야기의 day 에 있다.
    tale = (id, week) => tasks.push({ kind: 'story', id, week })
  if (typeof asks !== 'undefined') tasks.push(...asks.tasks(s, turn))
  // 달만 넣고 묻는 자리(달력)에는 저녁 기록이 없어서 힘을 셀 수 없다.
  if (typeof gifts !== 'undefined' && s.history) tasks.push(...gifts.tasks(s, turn))
  // 여름 여행과 가을 무대가 어느 해에 오는지는 yeardays.js 에 있다.
  const trip = yearDays.tripOn(y),
    show = yearDays.stageOn(y)
  if (trip && m === 7) task('holiday', 3)
  // 가족 여행을 고른 집은 여행지에서 한 번 멈춘다.
  if (m === 8 && s.holiday?.kind === 4 && s.holiday.turn === turn && typeof tripTale === 'function') tale(tripTale(s), 1)
  // 다녀온 사진은 방학이 끝나는 8월 넷째 주에 앨범에 끼운다.
  if (trip && m === 8 && (turn !== s.turn || s.holiday)) task('summer', 3)
  // 무대 신청서는 9월 첫째 주에 온다. 저녁을 정하기 전에 와야 그 저녁이 연습이 된다.
  if (show && m === 9) task('stageform', 0)
  if (show && m === 10) task('stageday', y >= 4 ? 3 : 2)
  // 초6 가을과 겨울은 읽고 고르는 일만 이어진다. 손으로 하는 짧은 일 둘이 그 사이에 온다.
  if (y === 3 && m === 10) task('grad', 2)
  if (y === 3 && m === 2) task('uniform', 2)
  // 초6 2월에는 졸업식과 교복까지 있어서 사진은 1월 방학에 미리 고른다.
  if (y === 3 && m === 1) task('photo', 2)
  if (y < 9 && m === 2) {
    // 중3은 셋째 주 졸업식 날 찍은 사진이 그해 사진이 된다.
    if (y !== 3) task('photo', y === 6 ? 2 : 3)
    // 한 학년이 끝나는 자리. 고르는 일이 아니라서 멈춘 수로 세지 않는다.
    task('yearend', 3)
  }
  // 수련회 전날 밤의 가방과 설날 윷놀이(playdays.js, 화면은 pack.js)
  if (playDays.campOn(turn, s)) task('camp', 2)
  if (playDays.yutOn(turn, s)) task('yut', 3)
  // 봄에 아이가 달력에 동그라미를 친 날. 초등학교에서 보내는 마지막 어린이날이라 어느 집이나 온다.
  if (y === 3 && m === 5) tale('v-lastday', 0)
  // 고1 6월 실험은 7월 성적표의 과학에, 고2 4월 발표는 7월 성적표의 사회에 들어간다.
  if (y === 7 && m === 6) tale('c-socks', 2)
  if (y === 8 && m === 4) tale('d-survey', 1)
  for (const day of envelopes(s, turn)) tasks.push(day)
  // 원서를 내서 갈 학교가 정해진 집은 일반고 지망을 적지 않는다. 1월에는 추첨 결과 대신 입학 안내문이 온다.
  if (y === 6 && m === 12 && !highTaken(s)) task('school', 1)
  if (y === 6 && m === 1 && (!s.school || highWon(s))) task('placement', 3)
  // 배정이 2월에 오던 때의 저장
  if (y === 6 && m === 2 && turn === s.turn && !s.school && !highTaken(s)) task('placement', 0)
  if ((y === 7 || y === 8) && m === 9) task('course', 2)
  if ((y === 7 || y === 8) && (m === 7 || m === 12)) task('term', 2)
  if (y === 9 && m === 7) task('term', 2)
  // 수강 신청은 두 번이다. 고1 11월에 배우고 고3 8월(재수하면 또 한 번)에 어려운 판을 한다.
  // 고2 12월에는 자리가 저절로 이어지고(keepSeat), 흐르는 화면에 한 줄로 알린다.
  if ((y === 7 && m === 11) || (y >= 9 && m === 8)) task('rush', 1)
  // 밤에 차로 데려오는 날. 이야기에서 벌써 데리러 갔거나 기숙사에 사는 아이의 집에는 안 온다.
  if (y === 8 && m === 5 && rideDue(s)) task('route', 1)
  // 영재학교는 등급이 없어서 추천으로 쓸 수 있는 대학이 하나도 없다. 그 집에는 신청하는 날도 안 온다.
  if (y === 9 && m === 5 && colleges.some((c) => c.recommended && !highBars(s, c))) task('recommend', 2)
  if (y >= 9) {
    if (m === 6) task('mock', y === 9 ? 0 : 3)
    // 2028학년도부터 하반기 모의평가는 8월 말, 수시 원서는 성적표가 나온 뒤인 9월 하순이다.
    if (m === 8) task('mock', 3)
    if (m === 9) task('apply', 2)
    // 재수하면 같은 날이 한 번 더 온다. 이야기는 다른 편이다.
    const again = y === 10 ? '-again' : ''
    if (m === 10) tale('e-pray' + again, 2)
    if (m === 11) {
      task('exam', 2)
      const kinds = (s.picks || []).filter((i) => eligibleForTest(s, i)).map((i) => colleges[i].kind)
      if (kinds.includes('종합')) task('interview', 3)
      if (kinds.includes('논술')) tale('e-essay' + again, 3)
      if (kinds.includes('실기')) task('audition', 3)
    }
    if (m === 12) task('decisions', 2)
    // 전문대 수시도 하나라도 붙으면 그해 정시는 쓸 수 없다.
    if (m === 1 && !s.offers?.length && !juniorWon(s)) task('regular', 1)
  }
  return hiredNow(s) ? tasks.filter((t) => !collegeDay(t)) : tasks
}
// 달력에 미리 적혀 있는 큰 고비
// [달, 이름, 몇째 주, 할 일의 종류]
const milestones = [
  [46, '중학교 배정', 3],
  [47, '초등학교 졸업식', 1],
  [55, '태어나서 처음 보는 중간고사', 1],
  [61, '중2 첫 중간고사', 3],
  [71, '중학교 마지막 봄방학', 2],
  [81, '고등학교 고르기', 1, 'school'],
  [84, '고등학교 첫 모의고사', 3],
  [88, '대학에 내는 첫 성적표', 2],
  [90, '고1 9월 모의고사', 0],
  [90, '고2 선택과목 정하기', 2, 'course'],
  [99, '고2 6월 모의고사', 0],
  [102, '고3 선택과목 정하기', 2, 'course'],
  [111, '6월 모의고사', 0, 'mock'],
  [113, '8월 모의고사', 3, 'mock'],
  [114, '수시 원서', 2, 'apply'],
  [116, '수능', 2, 'exam'],
  [117, '합격자 발표', 2, 'decisions'],
  [119, '졸업식', 0],
  [119, '마지막 가족회의', 3],
  [126, '두 번째 원서', 2, 'apply'],
  [128, '두 번째 수능', 2, 'exam'],
  [131, '재수 끝나는 날', 3],
]
// 목표가 있는 집에만 있는 날. 원서를 이야기에서 쓰므로 그 이야기가 오는 주를 적는다.
const aimDays = {
  sci: [[74, '영재학교 원서', 1], [77, '과학고 원서', 2]],
  art: [[79, '실기 시험', 2]],
  work: [[79, '마이스터고 원서', 2]],
  lang: [[81, '외고 면접', 2]],
  jasa: [[81, '자사고 면접', 2]],
}
// 이 집의 달력. 목표와 낸 원서에 따라 날이 더해지고, 갈 학교가 정해졌거나 회사에 뽑힌 집은 안 가는 날이 빠진다.
function milestonesOf(s) {
  const sent = s.high?.sent || {},
    aim = s.high?.aim,
    extra = [
      ...(aim && year(s) < 7 && !highTaken(s) ? aimDays[aim] || [] : []).filter(
        ([t]) => !(aim === 'sci' && (t === 77 ? sent.sci : sent.gift)) && !(['art', 'work'].includes(aim) && sent[aim]),
      ),
      ...Object.entries(highDays)
        .filter(([key]) => sent[key] && !sent[key].gone && sent[key].open == null)
        .map(([key, [t, week]]) => [t, highName(s, key) + ' 발표', week]),
    ],
    gone = (kind) => (kind === 'school' && highTaken(s) && year(s) < 7) || (hiredNow(s) && collegeDays.includes(kind)),
    list = milestones.filter(([, , , kind]) => !gone(kind))
  if (hiredNow(s)) extra.push([114, '현장 실습 첫 주', 1])
  return extra.length ? [...list, ...extra].sort((a, b) => a[0] - b[0] || a[2] - b[2]) : list
}
function milestone(s) {
  // 이번 달 일이라도 벌써 해낸 것은 건너뛴다. 방금 낸 지망을 또 내라고 하지 않는다.
  const left = (kind) => !kind || !!s.queue?.some((q) => q.kind === kind)
  const next = milestonesOf(s).find(
    ([t, , week, kind]) => t > s.turn || (t === s.turn && s.week <= week && left(kind)),
  )
  if (!next || next[0] > lastTurn(s)) return null
  const [turn, name, week] = next
  return { turn, name, months: turn - s.turn, weeks: (turn - s.turn) * 4 + week - s.week }
}
const agendaNames = {
  season: '방향 정하기',
  holiday: '여름방학 계획 세우기',
  summer: '여름방학 사진',
  stageform: '가을 무대 신청서',
  stageday: '가을 무대',
  photo: '올해의 사진 고르기',
  camp: '수련회 가방 싸기',
  yut: '설날 윷놀이',
  grad: '졸업 앨범 사진 찍는 날',
  uniform: '중학교 교복 맞추기',
  yearend: '한 학년 끝',
  asks: '냉장고에 쪽지가 붙었다',
  school: '고등학교 지망',
  placement: '3월부터 다닐 고등학교',
  highday: '고등학교 합격 발표',
  course: '선택과목 정하기',
  notice: '학부모 단톡방',
  term: '학기말 성적표',
  rush: '인기 강의 신청',
  route: '밤에 데리러 가는 날',
  recommend: '학교장 추천',
  mock: '모의고사',
  apply: '수시 원서',
  exam: '수능',
  interview: '면접',
  audition: '실기',
  decisions: '합격자 발표',
  regular: '정시 원서',
  end: '마지막 가족회의',
  eve: '시험 전날 밤',
  marks: '점수 나온 날',
}
// 줄에 선 일의 이름. 달력에 적힌 날의 이야기는 그날의 이름으로 부르고, 불쑥 오는 이야기는 이름이 없다.
const dayName = (q) => (q.kind === 'story' ? storyOf(q.id)?.day : agendaNames[q.kind]) || ''
function comingUp(s, count = 4) {
  const list = []
  for (let turn = s.turn + 1; turn <= lastTurn(s) && list.length < count; turn++) {
    // 학년이 끝나는 것은 달력에 적어 두고 기다리는 날이 아니다.
    const names = scheduledTasks(s, turn).filter((t) => t.kind !== 'yearend').map((t) => (t.kind === 'highday' ? highName(s, t.key) + ' 발표' : dayName(t)))
    // 영재학교 발표는 이야기로 온다.
    if (turn === 77 && s.high?.sent?.gift?.in === null) names.push(highNames.gift + ' 발표')
    const exam = examName({ turn })
    if (exam) names.unshift(exam)
    if (turn === lastTurn(s)) names.push(agendaNames.end)
    if (names.length) list.push({ turn, month: stamp({ turn }), names })
  }
  return list
}
// 주제(topic)가 달라도 되풀이되면 같은 이야기로 읽히는 소재. 요 몇 달 사이에 나온 소재의 이야기는 뒤로 미룬다.
const motifs = {
  종이: /계약서|각서|쪽지|벌점표|종이[를에] |(써|적어)서? (내|냈|줬|왔|놨|들|붙)/,
  부장: /박 부장/,
  단톡방: /단톡방|단체 대화방/,
  휴대폰: /휴대폰|폰[을은이] /,
  할머니: /할머니/,
}
const motifBook = new WeakMap()
function motifsOf(e) {
  if (!motifBook.has(e)) {
    const text = [e.title, e.text, e.lines].map(String).join(' ')
    motifBook.set(e, Object.keys(motifs).filter((k) => motifs[k].test(text) || (k === '단톡방' && e.form === 'chat')))
  }
  return motifBook.get(e)
}
// 같은 소재가 나온 지 이번 달이면 0.05, 다섯 달 전이면 0.8. 처음이면 1.
function staleness(s, e, taken = []) {
  const now = taken.flatMap((id) => motifsOf(storyOf(id)))
  return motifsOf(e).reduce((n, k) => n * ([0.05, 0.1, 0.2, 0.4, 0.6, 0.8][now.includes(k) ? 0 : s.turn - (s.motif?.[k] ?? -99)] ?? 1), 1)
}
// 요 앞에 멈춘 이야기 다섯 편과 얼마나 닮았나. 자리, 사람, 화제, 보기 묶음, 다투는 자리인지를 하나씩 견준다.
// 바로 앞일수록, 한 편과 여러 가지가 겹칠수록 크게 친다. 0이면 하나도 안 닮았고, 1을 넘으면 또 이거냐는 소리가 나온다.
const pickMarks = (e) => (e.markSet ??= new Set(e.pick.map((p) => p.mark)))
const quarrels = (e) => e.tone === 'upset' || e.face === 'sulky'
const alikeBy = [1, 0.8, 0.6, 0.45, 0.35]
function alike(s, e, taken = []) {
  const last = [...taken].reverse().concat([...(s.recent || [])].reverse()).slice(0, alikeBy.length),
    who = castOf(s, e)
  return sum(
    last.map((id, i) => {
      const x = storyOf(id)
      if (!x) return 0
      const shared = [...pickMarks(e)].filter((m) => pickMarks(x).has(m)).length,
        same =
          (x.place === e.place ? 1 : 0) +
          (x.topic === e.topic ? 1 : 0) +
          // 나와 아이가 마주 앉는 자리는 이 게임의 바탕이라 조금만 친다.
          (castOf(s, x) === who ? (who === 'me' ? 0.4 : 0.9) : 0) +
          (shared > 2 ? 1 : shared > 1 ? 0.4 : 0) +
          (quarrels(x) && quarrels(e) ? 0.8 : 0)
      return alikeBy[i] * (same > 1.3 ? same * 0.6 : same * 0.3)
    }),
  )
}
// 앞의 이야기를 겪어야만 오는 이야기(f-mail 다음의 f-heater 같은 것)
const followsUp = (e) => /(?:^|[^!\w])s\.seen\['[\w-]+'\](?!\s*[=!]=)/.test(String(e.if || ''))
// 달을 뽑아 두는 이야기가 이 집에 올 달. 그달이 바쁘거나 형편이 안 맞으면 다음 달로 미루고, b 를 넘기면 오지 않는다.
function ownTurn(s, { e, a, b }) {
  const turns = []
  for (let turn = a; turn <= b; turn++) if (!e.months || e.months.includes(month({ turn }))) turns.push(turn)
  // 첫사랑 사이의 일(w-love-)은 세 달씩 띄워 오므로(hearts.side) 제 달을 앞쪽에 둔다. 안 그러면 한 해가 다 가도록 안 온다.
  return turns[Math.floor(roll(s, 'when/' + e.id, 0) * (e.id.startsWith('w-love-') ? Math.min(5, turns.length) : turns.length))]
}
// 이달을 넘기면 올 수 있는 달이 몇 번 남았나
const monthsLeft = (s, { e, b }) => {
  let n = 0
  for (let turn = s.turn + 1; turn <= b; turn++) if (!e.months || e.months.includes(month({ turn }))) n++
  return n
}
// 이달에 와도 되는 이야기인가. from ~ to 와 months, 시험 주까지 본다.
const inSeason = (s, { e, a, b }) =>
  s.turn >= a &&
  s.turn <= b &&
  (!e.months || e.months.includes(month(s))) &&
  // 시험 앞뒤의 이야기는 시험이 있는 달에만 온다.
  (typeof e.week !== 'string' || examWeek(s) >= 0)
// 아이 성향에 맞는 이야기는 조금 더 자주 온다(nature.js). 꼭 오는 이야기와 앞을 겪은 이야기에는 듣지 않는다.
const storyLean = (s, e) => (!storyLeans[e.id] || e.must || everyHome.includes(e.id) || followsUp(e) ? 1 : leanOf(s, storyLeans[e.id]))
function poolPick(s, taken, salt, around = () => true) {
  const ready = storyBook().pool.filter(
    (r) =>
      inSeason(s, r) &&
      !s.seen[r.e.id] &&
      !taken.includes(r.e.id) &&
      !s.due.some((d) => d.id === r.e.id) &&
      !outbid(s, r.e) &&
      // 동네 이야기는 서너 개뿐이라 다 부르면 같은 동네의 두 번째 판이 똑같다. 집마다 하나쯤 빠진다.
      (!r.e.id.startsWith('z-') || roll(s, 'comes/' + r.e.id, 0) < (s.flags.met?.includes(r.e.id) ? 0.35 : 0.6)) &&
      !affairHushes(s, r.e) &&
      fits(s, r.e) &&
      around(r.e),
  )
  if (!ready.length) return null
  // 앞으로 나올 수 있는 달이 얼마 안 남은 이야기를 먼저 꺼낸다. 설날 이야기는 한 해에 한 번뿐이다.
  const chances = ({ e, b }) => {
    let n = 0
    for (let turn = s.turn; turn <= b && n < 6; turn++)
      if (!e.months || e.months.includes(month({ turn }))) n++
    return n
  }
  // 사는 동네의 이야기는 한 해에 한 번쯤은 온다. 어디 사는지가 느껴져야 한다.
  const local = (id) => id.startsWith('z-'),
    longAgo =
      s.turn -
        Math.max(
          START,
          ...Object.keys(s.seen)
            .filter(local)
            .map((id) => s.seen[id]),
        ) >=
      9,
    same = new Set(taken.map((id) => storyOf(id)?.topic))
  const weight = (r) =>
    (r.e.weight || 1) *
    // 잘 오는 이야기가 집마다 다르다. 절반쯤은 좀처럼 안 온다. 그래야 다음 판에 못 본 이야기가 남는다.
    (roll(s, 'mine/' + r.e.id, 0) < 0.45 ? 0.15 : 1) *
    (r.e.pick.some((p) => p.next) ? 0.5 : 1) *
    (longAgo && local(r.e.id) ? (canPass(r.e) ? 6 : 5) : 1) *
    (s.topics.at(-1) === r.e.topic ? 0.2 : s.topics.slice(-4).includes(r.e.topic) ? 0.35 : 1) *
    staleness(s, r.e, taken) *
    // 앞의 이야기들과 닮았으면 차례를 미룬다. 늘 하나를 뽑으므로 이야기 수는 그대로다.
    0.12 ** alike(s, r.e, taken) *
    // 한 달에 같은 얘기를 두 번 하지 않는다.
    (same.has(r.e.topic) ? 0.08 : 1) *
    (r.e.if ? 1.35 : 1) *
    ([0, 2.6, 1.9, 1.5, 1.25, 1.1][chances(r)] || 1) *
    (s.flags.met?.includes(r.e.id) ? 0.15 : 1) *
    storyLean(s, r.e)
  let at = roll(s, 'pool/' + salt) * sum(ready.map(weight))
  for (const r of ready) if ((at -= weight(r)) <= 0) return r.e
  return ready.at(-1).e
}
// 정해진 달의 이야기도 집마다 다 오지는 않는다. 그래야 둘째 아이의 십 년이 첫째와 다르다.
// 크게 걸린 일은 처음 키울 때 빠지지 않는다. 전에 겪은 이야기는 덜 온다.
const arcs = ['할머니', '이웃', '친구', '직장']
// 어느 집이든 겪는 날. 둘째 아이 때도 빠지지 않는다.
const everyHome = [
  'a-assign',
  'a-graduation',
  'b-exam-low',
  'b-exam-mid',
  'b-exam-high',
  'c-fork',
  'e-eve',
  'e-graduation',
  // 고등학교 이름이 처음 나오는 날
  'p-name',
]
// 처음 키우는 부모라면 웬만하면 겪는 날. 교복을 맞추고, 첫 성적표를 받는다.
const firstTime = [
  'b-uniform',
  'b-report',
  'b-parents',
  'c-first-day',
  'd-gosam',
  // 아이가 꾸는 꿈의 첫 장면. 여기서 만나야 고2까지 이어지는 뒤 세 편을 본다.
  'f-radio',
  'f-robot',
  'f-clinic',
  'f-flipbook',
]
// 처음 하는 사람에게 할 줄 알아야 하는 것을 알려 주는 이야기. 배치표의 자석과 휴대폰.
// 한 번 키워 본 부모에게는 열 집에 한 집만 온다. 배치표는 초5 7월에, 휴대폰은 중1 3월에 이야기 없이도 이어진다.
const guides = ['a-chart', 'a-phone']
// 비슷한 자리를 놓고 다투는 이야기. 한 집에는 이 가운데 하나만 온다. 그래야 둘째 아이의 여덟 해가 첫째와 다르다.
const sameSeat = [
  ['a-level-test', 'a-quit-call'], // 학원 시험에 떨어지거나, 아이가 학원을 그만두거나
  ['f-songpyeon', 'a-chuseok'], // 초등학교 때 큰집 추석
  ['b-door', 'b-run'], // 싸우고 문을 닫거나, 싸우고 집을 나가거나
  ['a-bill', 'f-autopay'], // 나가는 돈을 다 더해 본 날
  ['b-cars', 'c-night-ride'], // 밤에 차를 대고 아이를 기다린 날
  ['c-chuseok', 'd-chuseok'], // 고등학생이 된 뒤의 추석
  ['v-locked', 'v-contest'], // 발표와 중간고사가 있는 고2 4월
]
// 이름만 다르고 거의 같은 일. 한쪽을 겪은 집에는 다른 쪽이 오지 않는다. 고비(h-)도 여기에 넣는다.
const twins = [
  ['f-busy', 'h-big-care'], // 할머니가 마당에서 다치신 날
  ['a-skip', 'h-skip', 'z-bong-tv'], // 학원에 간 줄 알았는데 딴 데 있던 날
  ['b-pc', 'h-lie'], // 간다던 데에 없던 날
  ['c-lunch', 'c-flu'], // 열이 나는데 학교에 간 날
  ['a-recorder', 'c-noise'], // 아랫집에서 온 쪽지
  ['d-yearend', 'm-tax'], // 연말정산
  ['d-umbrella', 'h-umbrella'], // 비 오는 날 우산을 들고 간 마중
  ['h-fridge', 'h-big-summer'], // 고장 난 가전
  ['u-uncle', 'h-big-loan'], // 돈을 빌려 달라는 부탁
  ['r-cram', 'd-quitall'], // 학원을 다 끊은 아이
]
const twinMet = (s, e) => twins.some((ids) => ids.includes(e.id) && ids.some((id) => id !== e.id && s.seen[id] != null))
function outbid(s, e) {
  if (twinMet(s, e)) return true
  const group = sameSeat.find((ids) => ids.includes(e.id))
  if (!group) return false
  // 하던 집에서 벌써 하나를 겪었으면 나머지는 오지 않는다. 앞에 키운 아이가 겪은 것은 순서가 밀린다.
  if (group.some((id) => s.seen[id] != null)) return true
  const rank = (id) => roll(s, 'rival/' + id, 0) + (s.flags.met?.includes(id) ? 0 : 1)
  return group.some((id) => id !== e.id && rank(id) > rank(e.id))
}
// 일부러 드물게 둔 이야기: 큰일 도중에 이사한 집(-away, z-moved), 겨울 캠프에 보낸 집(f-winter-camp), 먼 자사고에 다니는 집(g-far),
// 전화가 없는 집(b-parents-borrow), 두 번 바닥난 집(h-broke-again), 이번 계절 카드(o-). 그 집에서만 말이 되므로 넓히지 않는다.
function comesTo(s, e) {
  const met = s.flags.met || [],
    // 성향에 맞아도 꼭 오지는 않고, 안 맞아도 아주 안 오지는 않는다.
    lean = storyLean(s, e),
    by = (n) => (lean === 1 ? n : Math.min(Math.max(n, 0.92), n * lean))
  if (outbid(s, e)) return false
  // odds 는 이 집에 올 확률이다. 앞에 키운 아이와 겪은 일은 그 넷에 하나만 온다.
  if (e.odds != null && roll(s, 'odds/' + e.id, 0) >= by(e.odds * (met.includes(e.id) ? 0.25 : 1))) return false
  if (guides.includes(e.id) && met.includes(e.id)) return roll(s, 'comes/' + e.id, 0) < (e.odds != null ? 0.4 : 0.1)
  if (e.arc) {
    // 여러 해 이어지는 갈래는 통째로 오거나 통째로 빠진다. 넷 가운데 하나가 빠지고, 셋에 한 집과 다 겪어 본 집은 둘이 빠진다.
    if (!arcs.includes(e.arc)) return !met.includes(e.id) || roll(s, 'comes/' + e.arc, 0) < 0.4
    const known = arcs.filter((arc) => met.some((id) => storyOf(id)?.arc === arc))
    const rank = (arc) =>
      // 남해 집에는 같은 동 이웃이 없다.
      arc === '이웃' && s.area === 5 ? -1 : roll(s, 'arc/' + arc, 0) + (known.includes(arc) ? 0 : 1)
    const gone = [...arcs].sort((a, b) => rank(a) - rank(b)).slice(0, known.length > 2 || roll(s, 'arc/two', 0) < 0.35 ? 2 : 1)
    return !gone.includes(e.arc)
  }
  const known = met.includes(e.id),
    luck = roll(s, 'comes/' + e.id, 0)
  // 자사고에 간 집의 이야기는 그 집만 겪는다. 앞에 키운 아이가 겪은 일만 덜 온다.
  if (e.id.startsWith('g-')) return !known || luck < 0.5
  // 앞 이야기를 겪은 집은 그 뒤도 본다. 앞뒤를 따로 뽑으면 끝까지 보는 집이 거의 없다.
  if (followsUp(e)) return !known || luck < 0.4
  if (e.must || e.odds != null) return true
  // 회사에 뽑힌 고3에게는 올 수 있는 이야기가 몇 없어서 거르지 않는다.
  if (hiredNow(s) && jobOk.has(e.id)) return true
  if (e.big) return everyHome.includes(e.id) || luck < by(known ? 0.3 : 0.86)
  // 재수하는 해는 한 해뿐이라 웬만하면 온다.
  if (year(s) >= 10) return luck < by(known ? 0.35 : 0.75)
  // 처음 키울 때는 정해진 달의 일이 웬만하면 온다. 두 번째 아이부터는 못 본 이야기에 자리를 내준다.
  if (!met.length) return firstTime.includes(e.id) || luck < by(0.62)
  return luck < by(known ? 0.08 : 0.55)
}
// 한 달에 멈춰서 직접 고르는 횟수의 목표. 고3은 원서와 시험이 몰려 저절로 바쁘다.
// 멈추는 달과 그냥 흐르는 달이 갈려야 시간이 흐르는 것이 느껴진다.
// 초등과 중학교는 드물게 멈추고 고등학교부터 자주 멈춘다. 저절로 지나가는 작은 일은 여기에 넣지 않고 따로 부른다.
// 기숙사 학교에 간 집은 아이가 집에서 겪는 큰일이 없는 만큼 다른 이야기를 더 부른다.
const stopsWanted = (s) => (year(s) >= 10 ? 1.7 : year(s) === 9 && !hiredNow(s) ? 1.4 : early(s) ? 0.36 : highs[highKind(s)].dorm ? 1.2 : 0.98)
// 아이 학년이 글에 안 나와서 몇 해 늦게 와도 말이 되는 이야기
const lateTales = ['f-anniversary', 'f-autopay', 'z-eun-walk', 'z-bun-bus']
const passesWanted = (s) => (year(s) >= 9 ? 0.45 : early(s) ? 0.5 : 0.7)
// 저녁마다 해 온 취미로 무대에 설 수 있게 된 해. 키운 것을 써먹는 자리라서 신청서를 저절로 넘기지 않는다.
const stageEarned = (s) => !!stageDayOf(s)?.acts.some((a) => a.hob && s.history.slice(-12).filter((h) => h.board?.includes('hobby:' + a.hob)).length >= 6)
// 이번 달 일 가운데 저절로 지나갈 것. 누가 할지까지 정하지는 않고, 지나갈 수 있는 일인지만 본다.
const passesBy = (s, q) =>
  !q.mine &&
  s.turn >= START + 2 &&
  (q.kind === 'story'
    ? !q.affair && !q.crisis && !(q.from && !q.from.his && tailMine(storyOf(q.id))) && canPass(storyOf(q.id)) && !eventPlays.stops(s, q)
    : q.kind === 'notice' || (q.kind === 'summer' && !playDays.summerOn(s)) || (q.kind === 'placement' && byLetter(s)) || (q.kind === 'term' && s.academic.length > 0 && year(s) < 9) || (q.kind === 'photo' && year(s) !== 6) || (q.kind === 'stageform' && year(s) >= 4 && !stageEarned(s)))
// ── 붙은 학교에 들어가기까지 ──
// 어느 집이든 고1 3월에는 다닐 학교가 있어야 한다. 붙은 집이 1월 안내문을 못 받았거나(옛 저장) 배정을 건너뛴 집을 여기서 챙긴다.
function settleHigh(s) {
  const kind = highKindOf(highWon(s)),
    first = highs[kind]?.first || 0
  if (s.turn === 83 && highTaken(s) && !s.school) assignSchool(s, [])
  // 첫 등록금 이야기(c-pass, c-pass-lang, c-pass-art)를 안 겪은 집은 고지서로 낸다. 어느 학교든 들어갈 때 드는 돈은 같아야 한다.
  const told = [...Object.keys(s.seen), ...s.due.map((d) => d.id)].some((id) => id.startsWith('c-pass'))
  if (s.turn === 83 && first && !told && !s.flags.firstPaid) {
    s.flags.firstPaid = true
    applyEffects(s, '현금-' + first)
    ;(s.papers ||= []).push({ kind: 'note', title: s.school + '에 들어갈 때 드는 돈', text: `${kind === 'work' ? '교복과 실습 도구' : kind === 'sci' ? '기숙사비와 이불, 교복' : '첫 등록금과 교복'} 값으로 ${first}만 원을 냈다.` })
  }
  if (year(s) === 7 && !s.school) {
    const plain = () => schoolOptions(s).map((v) => v.slice(0, 2))
    if (!assignSchool(s, s.flags.preferences || plain())) assignSchool(s, plain())
  }
  dormAffairs(s)
}
// 기숙사에 들어가는 아이는 집에서 겪는 큰일을 새로 시작하지 않는다. 하던 큰일은 입학하기 전에 끝을 본다.
// 비는 자리에는 집에 남은 어른이 겪는 일이 온다.
function dormAffairs(s) {
  const kind = s.turn >= 82 && year(s) < 7 ? highKindOf(highWon(s)) : highKind(s),
    childs = (id) => affairs[id]?.who === 'child'
  if (!highs[kind]?.dorm) return
  const mine = (id) => !childs(id) && adultsOnly.has(castOf(s, storyOf(affairs[id].open) || {})),
    plan = s.affairPlan || []
  if (plan.some((p) => childs(p.id)))
    s.affairPlan = plan.reduce((list, p) => {
      if (!childs(p.id)) return [...list, p]
      const free = Object.keys(affairs).filter((id) => mine(id) && ![...plan, ...list].some((q) => q.id === id) && affairMay(s, id, p.turn))
      return free.length ? [...list, { ...p, id: pickOne(s, 'dorm/' + p.turn, free, 0) }] : list
    }, [])
  if (s.omen && childs(s.omen.id)) s.omen = null
  if (s.turn >= 83 && s.affair && childs(s.affair.id)) s.affair.from = Math.min(s.affair.from, weekNo(s) - (affairOf(s)?.max ?? 28))
}
// 고1 11월에 현강 자리를 잡은 집은 고2 12월에 같은 과목으로 여섯 달 더 이어진다. 그 전에는 해마다 접수를 새로 했다.
// 통장이 비어서 학원이 새 등록을 안 받는 집(slotReason 과 같은 선)은 자리를 놓친다. 어느 쪽인지는 그 주에 한 줄로 알린다(course.js 의 seatLine).
function keepSeat(s) {
  if (year(s) !== 8 || month(s) !== 12 || s.flags.classSubject == null || s.flags.seatNews || dormTerm(s)) return
  const ok = s.현금 >= -200
  if (ok) s.flags.classUntil = s.turn + 5
  s.flags.seatNews = ok ? 'kept' : 'lost'
}
function issueMonth(s) {
  s.queue = []
  s.week = 0
  s.monthStart = s.현금
  // 지난 열두 달에 달마다 고른 횟수. 예전 저장에는 없어서 그때부터 쌓인다.
  s.acts12 = [...(s.acts12 || []), s.acts?.[0] === s.turn - 1 ? s.acts[1] : 0].slice(-12)
  settleHigh(s)
  recordLocation(s)
  s.partner = partnerMonth(s)
  s.wish = wants(s)
  if (s.holiday && s.holiday.turn < s.turn) s.holiday = null
  const y = year(s),
    m = month(s),
    add = (item) => s.queue.push(item)
  // 3학년 2학기 기록은 발표보다 먼저 조용히 마감한다.
  if (y === 9 && m === 12 && s.academic.length < 6) {
    recordTerm(s)
    extraClass(s)
  }
  if (y >= 9 && m === 10) {
    s.flags.finalists = listFinalists(s)
    if (!hiredNow(s) && s.picks.some((id) => hasInterview(colleges[id]))) add({ kind: 'shortlist', week: 1 })
  }
  keepSeat(s)
  // 현강은 자리가 있는 동안만 다닌다. 자리가 끝나면 그 저녁은 혼자 복습하는 날이 된다.
  s.board.forEach((k, day) => {
    if (!k.startsWith('live') || !slotReason(s, k, day)) return
    s.board[day] = 'self:' + splitSlot(k)[1]
    ;(s.papers ||= []).push({
      kind: 'note',
      title: slotName(s, k) + '이 끝났다',
      text: '이제 ' + weekdays[day] + '요일 저녁에는 학원에 안 간다. 집에서 혼자 복습하기로 했다.',
    })
  })
  // 첫 봄의 실력을 적어 두고, 계절이 열리는 달에는 짝이 맡아 줄 일이나 처음 만났을 때와 견준 줄을 고른다.
  if (typeof backThen !== 'undefined') backThen.open(s)
  if (needsSeason(s)) {
    // 냉장고에 붙인 고등학교에 세 달 동안 얼마나 가까워졌는지. 계절 화면이 이것을 읽으니 먼저 적는다.
    aimCheck(s)
    turnSpell(s)
    s.wishDir = wantedDir(s)
    const fresh = [48, 84, 120].includes(s.turn) || s.seasonAt < 0
    const trouble = s.피로 >= 66 || s.현금 < 0 || s.board.some((k, d) => slotReason(s, k, d, s.board))
    if (fresh || trouble || s.spell?.from === s.turn || !(s.flags.keepUntil >= s.turn))
      add({ kind: 'season', week: 0 })
    else {
      s.seasonAt = s.turn
      s.since = { ...snapshot(s), turn: s.turn }
    }
  }
  if (finished(s) || (y >= 9 && m === 12)) s.board = planBoard(s)
  // 정시 발표는 2월 8일부터 10일까지라 둘째 주다. 첫째 주의 졸업식보다 뒤에 온다.
  if (y >= 9 && m === 2 && s.admission === '정시') add({ kind: 'decisions', regular: true, week: 1 })
  for (const task of scheduledTasks(s)) {
    add(task)
    if (task.kind === 'route') s.flags.rode = true
  }
  // 큰 시험이 있는 달에는 전날 밤에 한 번 멈춘다. 점수가 나온 날은 weekTick 이 그때 가서 정한다.
  // 기숙사에 있는 아이의 시험 전날 밤은 옆에서 볼 수 없고, 회사에 뽑힌 아이의 시험은 걸린 것이 없다.
  if (typeof examPlanned === 'function' && !hiredNow(s) && !dormTerm(s) && examPlanned(s)) add({ kind: 'eve', week: examWeek(s) })
  if (!hiredNow(s) && s.role === 'info' && s.turn % 3 === 1 && s.turn < 116) add({ kind: 'notice', week: 1 })
  const due = s.due.filter((d) => d.turn <= s.turn)
  s.due = s.due.filter((d) => d.turn > s.turn)
  const taken = s.queue.filter((q) => q.kind === 'story').map((q) => q.id),
    // 아이가 기숙 캠프에 가 있는 달에는 어른끼리 겪는 일만 온다.
    around = (e) =>
      !atCamp(s) ||
      e.id === 'd-winter-camp' ||
      adultsOnly.has(castOf(s, e)) ||
      String(e.if || '').includes('atCamp')
  for (const d of due) {
    const e = storyOf(d.id)
    // 두 군데에서 부른 뒷이야기도 한 번만 겪는다.
    if (!e || taken.includes(d.id) || (d.from && s.seen[d.id] != null && !e.crisis)) continue
    // 큰일에 밀려 다음 달로 넘어온 이야기가 철이 지났으면 버린다. 방학 얘기를 3월에 하지 않는다.
    if (!d.from && e.months && e.from && !e.months.includes(m)) continue
    // 겨울 장갑이나 중간고사가 나오는 뒷이야기는 그 달이 올 때까지 기다린다.
    if (e.chain && e.months && !e.months.includes(m)) {
      s.due.push({ ...d, turn: s.turn + 1 })
      continue
    }
    // 큰일이 한창이면 상관없는 뒷이야기는 그 일이 지나갈 때까지 기다린다. 이때는 미룬 횟수를 세지 않는다.
    if (affairHushes(s, e)) {
      if (!staleBy(e, s.turn + 1)) s.due.push({ ...d, turn: s.turn + 1 })
      continue
    }
    if (!fits(s, e) || !around(e)) {
      // 지금은 어울리지 않거나 아이가 집에 없는 달에 온 뒷이야기는 두 번까지 미룬다.
      if ((d.tries || 0) < 2) s.due.push({ ...d, turn: s.turn + 1, tries: (d.tries || 0) + 1 })
      continue
    }
    taken.push(d.id)
    add({ kind: 'story', id: d.id, week: storyWeek(s, e), from: d.from })
  }
  // 넉넉한 집과 맞벌이 집에도 몇 해에 한 번은 큰돈이 든다. 뒷이야기가 둘이나 온 달은 피한다.
  // 돈 얘기가 두 편 넘게 이어진 달에는 다음 달로 미룬다. 때가 지난 것은 moneyStory 가 다시 부른다.
  const costly = taken.length < 2 && s.topics.slice(-3).filter((t) => t === '돈').length < 2 && typeof moneyStory !== 'undefined' && moneyStory(s, taken)
  if (costly && around(storyOf(costly))) {
    taken.push(costly)
    add({ kind: 'story', id: costly, week: storyWeek(s, storyOf(costly)) })
  }
  // 첫 봄에는 그 집에서만 나는 이야기(stories-ho.js)가 먼저 자리를 잡고, 온 만큼 어느 집에나 나는 이야기가 비킨다.
  const ours = typeof homeTale === 'undefined' ? '' : homeTale(s, taken, around)
  if (ours) {
    taken.push(ours)
    add({ kind: 'story', id: ours, week: storyWeek(s, storyOf(ours)), mine: true })
    // 비킬 차례가 된 보통 이야기가 다 비키지는 않아서(아래의 late) 세 자리를 비우게 한다.
    s.flags.smallSeats = (s.flags.smallSeats || 0) - 3
  }
  // 소소한 하루가 먼저 자리를 잡고, 그만큼 아래의 다른 이야기가 비킨다.
  // 앞 회차를 이은 집은 그 집에만 오는 소소한 이야기가 따로 있어서 반년 걸러 한 번만 부른다.
  const homely = !(typeof homeTale !== 'undefined' && !s.elder && s.turn > START && s.turn < START + 4) && typeof hearts !== 'undefined' && !s.sat && !finished(s) && !seniorYear.full(s) && !(s.elder && roll(s, 'small/kin' + Math.floor(s.turn / 6), 0) < 0.5) && hearts.small(s, taken, around)
  if (homely) {
    taken.push(homely)
    add({ kind: 'story', id: homely, week: storyWeek(s, storyOf(homely)) })
  }
  // 벌써 여러 번 멈추는 달에는 꼭 겪을 일만 더한다. 지난달이 바빴으면 이번 달은 한 번이면 넉넉하다.
  // 고3은 원서와 시험만으로도 바빠서 세 번까지 받는다. 모의고사는 다달이 치르는 일이라 세지 않는다.
  // 고등학교 얘기로 멈춘 달과 그다음 달도 바쁜 달이다. 입시가 끼어든 만큼 다른 이야기가 자리를 비킨다.
  const aimed = early(s) && Object.keys(s.seen).some((id) => s.seen[id] >= s.turn - 1 && aboutHigh(id))
  // 제 달을 넘긴 이야기는 하나 더 겹쳐도 온다(more). 안 그러면 몇 달 안에만 올 수 있는 이야기는 끝내 못 온다.
  // 꼭 와야 하는 이야기도 세 번 멈추는 달에는 다음 달로 미룬다. 올 수 있는 마지막 달이면 그냥 온다.
  const crowded = (more = 0) =>
    aimed ||
    s.queue.some((q) => early(s) && (q.kind === 'highday' || (q.kind === 'story' && aboutHigh(q.id)))) ||
    s.queue.filter((q) => (!['season', 'mock', 'summer', 'stageform', 'yearend'].includes(q.kind) || (q.kind === 'summer' && playDays.summerOn(s))) && !passesBy(s, q)).length >=
    (y === 9 ? 2 : 1) + more
  // 가방을 싸거나 윷을 놀거나 여름 사진을 찍는 달에는 뒤가 이어지지 않는 큰 이야기도 비킨다.
  const playday = s.queue.some((q) => q.kind === 'camp' || q.kind === 'yut' || (q.kind === 'summer' && playDays.summerOn(s)))
  const planned = (storyBook().fixed.get(s.turn) || [])
    // 적힌 차례대로 자리를 주면 뒤쪽 파일의 이야기는 영영 안 온다. 집마다 차례를 섞고, 요즘 나온 소재는 뒤로 보낸다.
    .map((e) => ({ e, first: e.big || e.must ? 9 : followsUp(e) ? 5 : firstTime.includes(e.id) && !s.flags.met?.length ? 4 : roll(s, 'plan/first/' + e.id) * staleness(s, e) * 0.5 ** alike(s, e) }))
    // 이 집의 달이 된 이야기. 이달이 아니면 못 오는 이야기가 먼저고, 다음 달로 미룰 수 있는 이야기는 남은 자리에 온다.
    .concat(
      storyBook()
        .roam.filter((r) => inSeason(s, r) && s.turn >= ownTurn(s, r) && !s.due.some((d) => d.id === r.e.id))
        .map((r) => ({ e: r.e, first: r.e.must ? (r.e.id.startsWith('w-love-') ? 7 + roll(s, 'plan/first/' + r.e.id, 0) * 0.9 : 8) : followsUp(r.e) ? 5 : monthsLeft(s, r) ? -monthsLeft(s, r) : 6, late: s.turn > ownTurn(s, r) + 1 || !monthsLeft(s, r), last: !monthsLeft(s, r) })),
    )
    .sort((a, b) => b.first - a.first)
  // 두세 달 안에 나온 소재는 달이 정해진 이야기라도 셋에 둘은 거른다.
  const stale = (e) => Math.max(0.35, staleness(s, e, taken))
  // 시험과 원서와 명절이 겹쳐 벌써 붐비는 9월과 12월에는 이야기를 더 얹지 않는다.
  const thick = m === 9 || m === 12
  // 지난 한 해에 벌써 많이 고른 집에는 꼭 겪을 일만 온다. 큰일이 잦은 집만 자꾸 멈추지 않게 한다.
  // 고3 봄과 여름의 큰일이 있는 달과 꿈꾸던 대학 이야기가 온 달도 바쁜 달로 친다(senior.js).
  const heavy = yearHeavy(s) || seniorYear.full(s)
  let gave = 0
  for (const { e, late, last } of planned)
    if (
      !s.seen[e.id] &&
      !taken.includes(e.id) &&
      // 친구 넷과 내 얘기(r-)는 붐비는 9월과 12월을 비켜 간다. 올 수 있는 마지막 달이면 그냥 온다.
      !(/^r-/.test(e.id) && thick && !last) &&
      // 첫사랑(l-, w-love-)도, 친구 넷과 내 얘기(r-)도 한 달에 한 편만 나간다.
      !(strand(e.id) && taken.some((id) => strand(id) === strand(e.id))) &&
      comesTo(s, e) &&
      !affairShut(s, e.id) &&
      !affairHushes(s, e) &&
      fits(s, e) &&
      around(e) &&
      // 달을 옮길 수 있는 이야기가 앞의 것들과 닮았으면 다음 달로 미룬다. 이달의 빈자리는 아래에서 다른 이야기가 채운다.
      !(late === false && !e.must && alike(s, e, taken) >= 1) &&
      // 초등과 중학교는 달마다 정해 둔 이야기만으로 꽉 찬다. 절반 넘게 거른다. 못 본 이야기는 다음 판에서 만난다.
      // 저절로 지나갈 작은 일은 한 달에 하나까지 덜 거른다.
      // 달을 옮길 수 있는 이야기는 벌써 일이 있는 달을 비켜 간다. 꼭 와야 하는 이야기와 앞을 겪은 이야기는 두 달까지만 비킨다.
      (late != null
        ? !(canPass(e) ? s.queue.some((q) => q.kind === 'story' && passesBy(s, q)) : crowded(+(late && (last || !thick)))) || (late && (e.must || followsUp(e) || kinTale(e)) && (last || !crowded(y === 9 ? 1 : 2)))
        : (e.big && !(playday && !firstTime.includes(e.id) && !everyHome.includes(e.id) && e.topic !== '입시' && !e.pick.some((p) => p.next || p.risk?.next || p.high))) ||
        e.must ||
        followsUp(e) ||
        (canPass(e)
          ? !s.queue.some((q) => q.kind === 'story' && passesBy(s, q)) && roll(s, 'plan/' + e.id) < (early(s) ? 0.45 : 1) * stale(e)
          : // 뒤가 이어지는 이야기는 앞뒤로 두 번 멈춘다. 너무 여럿이 겹쳐 시작되지 않게 한 번 더 거른다.
            !crowded() && roll(s, 'plan/' + e.id) < (y > 6 ? 0.42 : y > 3 ? 0.24 : 0.19) * (firstTime.includes(e.id) && !s.flags.met?.length ? 2.5 : e.pick.some((p) => p.next) ? 0.6 : 1) * stale(e)))
    ) {
      // 고1까지는 멈추는 자리를 정해진 달의 이야기가 거의 다 가져간다. 자리 수는 그대로 두고 절반은 달이 열린 이야기에 내준다.
      // 앞의 이야기들과 닮은 것도 그 자리를 내준다.
      const other = y <= 8 && late == null && !(e.big || e.must || followsUp(e) || firstTime.includes(e.id) || canPass(e)) &&
        ((y <= 7 && roll(s, 'plan/other/' + e.id) < 0.5) || alike(s, e, taken) >= 1) && poolPick(s, taken, 'other', (x) => around(x) && !canPass(x))
      const came = other || e
      // 고등학교 이야기가 새로 온 수만큼 중학교 때의 보통 이야기를 한 편씩 건너뛴다. 그래야 목표가 있는 집만 자꾸 멈추지 않는다.
      if ((early(s) || s.elder) && !(came.big || came.must || followsUp(came) || firstTime.includes(came.id) || canPass(came) || kinTale(came)) && (s.flags.gaveSeats || 0) < highSeats(s) + kinSeats(s)) {
        s.flags.gaveSeats = (s.flags.gaveSeats || 0) + 1
        continue
      }
      // 소소한 하루와 첫사랑이 온 만큼도 보통 이야기가 한 편씩 자리를 비킨다. 그래야 멈추는 횟수가 늘지 않는다.
      // 비킬지 말지는 집마다 이야기 하나에 한 번만 정한다(gives). 달마다 다시 정하면 여러 달 안에 아무 때나 오는 이야기는 달마다 걸려서 끝내 못 온다.
      // 졸업식처럼 어느 집이든 겪는 날과 친구 넷의 이야기(r-)는 안 비킨다. 못 본 것은 다음 판에서 만난다.
      // 벌써 붐비는 9월과 12월에는 예전처럼 거의 다 비킨다.
      const steady = /^r-/.test(came.id) || everyHome.includes(came.id) || !gives(s, came, thick && !last) || (came.big && (came.topic === '입시' || came.pick.some((p) => p.next || p.risk?.next || p.high)))
      if (!other && !(steady || came.must || followsUp(came) || firstTime.includes(came.id) || canPass(came) || kinTale(came)) && (s.flags.smallSeats || 0) < owedSeats(s)) {
        s.flags.smallSeats = (s.flags.smallSeats || 0) + 1
        gave++
        continue
      }
      // 큰 이야기라도 뒤가 안 이어지면 비킨다. 졸업식처럼 어느 집이나 겪는 날은 온다.
      if (heavy && !(came.must || followsUp(came) || everyHome.includes(came.id) || firstTime.includes(came.id) || canPass(came) || kinTale(came) || came.topic === '입시' || (came.at && came.big))) continue
      taken.push(came.id)
      add({ kind: 'story', id: came.id, week: storyWeek(s, came) })
    }
  // 비켜 준 자리(gave)도 바빴던 것으로 친다. 안 그러면 그 자리에 바로 다른 이야기가 들어온다.
  // 멈추는 횟수를 세 달 치로 맞춘다. 지난 두 달이 바빴으면 이번 달은 흘려보내고, 조용했으면 하나를 더 부른다.
  // 저절로 지나가는 뒷이야기도 그달의 이야기다. 그 자리를 다른 멈춤으로 다 채우지 않는다.
  const busy = sum(s.queue.map((q) => (q.kind === 'yearend' ? 0 : passesBy(s, q) ? (q.from ? 0.5 : 0) : (['season', 'stageform'].includes(q.kind) || (q.kind === 'summer' && !playDays.summerOn(s))) ? 0.5 : 1))) + gave,
    past = s.stops || [],
    calm = past.length
      ? past.slice(-2).reduce((a, b) => a + b, 0) + (2 - past.length) * stopsWanted(s)
      : 2 * stopsWanted(s)
  const room = (finished(s) && busy >= 1) || heavy ? 0 : Math.max(busy < 1 && !early(s) ? 0.35 : 0, stopsWanted(s) * 3 - calm - busy - (s.affair ? 1 : 0))
  // 이야기 없이 한 달을 보냈으면 이번 달에는 하나가 꼭 온다.
  // 처음 세 달은 달마다 하나씩 온다. 늘 같은 이야기로 시작하지 않게 섞어 뽑는다.
  const dry = !finished(s) && !s.affair && !s.queue.some((q) => q.kind === 'story') && (s.turn < START + 3 || s.turn - (s.lastStory ?? s.turn) > (early(s) ? 2 : 1))
  let more = 0
  const call = (salt, which) => {
    const e = poolPick(s, taken, salt, which)
    if (!e) return false
    taken.push(e.id)
    add({ kind: 'story', id: e.id, week: storyWeek(s, e) })
    return true
  }
  // 그 집에만 오는 이야기가 가져간 자리를 다 못 비켰으면 여기서도 한 번씩 덜 부른다.
  const owed = s.elder && !dry && (s.flags.gaveSeats || 0) < highSeats(s) + kinSeats(s) && roll(s, 'more/0') < room
  if (owed) s.flags.gaveSeats = (s.flags.gaveSeats || 0) + 1
  const yarned = yarnOwes(s),
    late = !owed && !dry && (yarned || (s.flags.smallSeats || 0) < owedSeats(s)) && roll(s, 'more/0') < room && (yarned || thick || roll(s, 'more/give') < 0.5)
  if (late && yarned) s.flags.yarnGave = (s.flags.yarnGave || 0) + 1
  else if (late) s.flags.smallSeats = (s.flags.smallSeats || 0) + 1
  for (let i = owed || late ? 1 : 0; i < 2; i++) if (roll(s, 'more/' + i) < (dry && !i ? 1 : room - i) && call(i, (e) => around(e) && (s.turn < START + 2 || !canPass(e)))) more++
  // 회사에 뽑힌 고3의 가을에는 대학 일이 통째로 빠진다. 두 달 내리 조용하면 때를 놓친 부부 이야기 가운데 하나를 부른다.
  if (hiredNow(s) && s.turn >= 114 && !s.queue.some((q) => q.kind === 'story') && s.turn - (s.lastStory ?? s.turn) > 1) {
    const id = lateTales.find((id) => s.seen[id] == null && storyOf(id) && fits(s, storyOf(id)))
    if (id) add({ kind: 'story', id, week: storyWeek(s, storyOf(id)) })
  }
  // 작은 일은 멈춘 횟수와 따로 부른다. 고르지 않고 지나가므로 바쁜 달에도 집은 살아 있다. 무거운 일이 막 지나간 달은 조용히 둔다.
  const small = s.queue.filter((q) => q.kind === 'story' && passesBy(s, q)).length
  if (s.turn >= START + 2 && !(s.hush > 1) && roll(s, 'pass/more') < passesWanted(s) - small) call('pass', (e) => around(e) && canPass(e))
  thinMonth(s, homely)
  // 소소한 하루가 온 달은 조금 더 바빴던 것으로 쳐서 뒤의 두 달이 그만큼 조용해진다.
  s.stops = [...past, busy + more + (homely ? 0.5 : 0) + (late ? 1 : 0)].slice(-2)
  if (y >= 9 && m === 2) add({ kind: 'end', week: lastWeek })
  // 주가 비어 있는 이야기를 앞뒤로 멈춘 날에서 멀리 놓는다. 한 달 넘게 조용했으면 앞쪽으로 당긴다.
  const lastStop = s.lastStop ?? s.turn * 4 - 2
  for (const item of s.queue) {
    if (item.week != null) continue
    const score = (w) => {
      // 내가 고를 일은 고를 일끼리, 저절로 지나갈 일은 다른 일 모두와 떼어 놓는다.
      const near = Math.min(4, ...s.queue.filter((q) => q.week != null && (passesBy(s, item) || (!passesBy(s, q) && !plainKinds.has(q.kind)))).map((q) => Math.abs(q.week - w))),
        since = s.turn * 4 + w - (passesBy(s, item) ? lastStop : (s.acted ?? lastStop))
      const first = w === 0 && s.turn === START ? 9 : 0
      return (
        Math.min(near, since, 3) - Math.max(0, since - 4) * 0.6 - first + roll(s, 'week/' + item.id + w) * 0.9
      )
    }
    item.week = [0, 1, 2, 3].reduce((a, b) => (score(b) > score(a) ? b : a))
  }
  // 어학연수를 간 앞 두 주에는 아이가 집에 없다. 아이가 나오는 이야기는 돌아온 뒤로 미룬다.
  if (s.holiday?.kind === 3 && s.holiday.turn === s.turn) {
    const on = (w) => s.queue.filter((q) => q.week === w).length
    for (const q of s.queue)
      if (q.kind === 'story' && q.week < 2 && !adultsOnly.has(castOf(s, storyOf(q.id)))) q.week = on(3) < on(2) ? 3 : 2
  }
  dormShift(s)
  const stops = s.queue.filter((q) => q.kind !== 'season').map((q) => q.week)
  if (stops.length) s.lastStop = s.turn * 4 + Math.max(...stops)
  if (s.queue.some((q) => q.kind === 'story')) s.lastStory = s.turn
  // 시험 전날 밤 이야기는 같은 주의 시험보다 먼저 온다. eve 가 클수록 앞이다.
  // 무대 신청서는 가을 저녁을 정하는 화면보다 앞에 온다.
  // 발표는 계절 화면보다 먼저 본다. 냉장고 쪽지가 결과를 앞질러 말하면 안 된다.
  // 한 학년 끝은 그달의 마지막 일이다.
  const eve = (q) => (q.kind === 'stageform' ? 9 : q.kind === 'yearend' ? -9 : q.kind === 'highday' || q.id === 'p-sci-dec' ? 8 : q.kind === 'asks' ? 7 : storyOf(q.id)?.eve || 0)
  s.queue = s.queue
    .map((q, i) => [q, i])
    .sort((a, b) => a[0].week - b[0].week || eve(b[0]) - eve(a[0]) || a[1] - b[1])
    .map(([q]) => q)
}
// ── 박자 ──
// 고를 일이 몇 주씩 없으면 ‘다음’만 누르게 된다. 세 주(고등학교는 두 주)가 내리 비면 그 주에 하나를 세운다.
// 방향 정하기, 성적표, 사진처럼 때마다 오거나 보기만 하는 것은 고른 일로 치지 않는다.
const plainKinds = new Set('season yearend term placement asks photo notice end'.split(' '))
const stopsHere = (s, q) =>
  !plainKinds.has(q.kind) && ((typeof passes === 'function' && !passes()) || !passOf(s, q, typeof handed === 'function' ? handed() : null))
// 이 집을 처음 알아 가는 세 달도 두 주다. 지난 한 해에 많이 고른 집은 고등학교에 가서도 세 주다.
const emptyWeeks = (s) => ((early(s) && s.turn > START + 2) || yearHeavy(s) ? 3 : 2)
// 저절로 지나갈 이야기 가운데 멈춰서 고를 맛이 나는 정도. 어느 쪽이나 비슷한 날은 0이다.
const asksMe = /[”]\s*(하고 )?(물|묻)|냐고|달라고|달라는|졸랐|졸라|부탁|허락|될까|되냐|갈까|사 줘|해 줘|보내 줘/
function pullOf(e) {
  if (flatDay(e) || e.pick.length < 2) return 0
  const worth = spread(e.pick.map(worthOf)),
    text = typeof e.text === 'function' ? '' : e.text
  return 1 + Math.min(2, worth / 6) + (e.pick.some((p) => p.risk) ? 2 : 0) + (asksMe.test(text) ? 1.5 : 0) + (new Set(e.pick.map((p) => p.mark)).size > 1 ? 0.5 : 0)
}
// 이달에 멈춰서 고르는 일의 수. 벌써 고른 것과 남은 것을 더한다. 시험 전날 밤 다음에는 점수 나온 날이 온다.
const actsLeft = (s) => s.queue.filter((q) => !plainKinds.has(q.kind) && !passesBy(s, q)).length + s.queue.filter((q) => q.kind === 'eve').length
// 한 해 내내 유난히 많이 고른 집은 한 달에 둘이면 찬 것으로 본다.
const monthFull = (s, more = 0) => (s.acts?.[0] === s.turn ? s.acts[1] : 0) + actsLeft(s) + more >= (yearHeavy(s, 4) ? 2 : 3)
// 지난 열두 달에 고른 횟수가 많은 집인가. 반년은 지나야 안다.
const yearHeavy = (s, more = 0) => (s.acts12?.length || 0) >= 6 && (sum(s.acts12) / s.acts12.length) * 12 >= (early(s) ? 21 : 26) + more
// 큰 멈춤이 셋을 넘게 몰린 달에서는 다음 달에 와도 되는 이야기를 다음 달로 옮긴다. 달이 정해진 날과 바로 이어지는 일은 그대로 둔다.
function thinMonth(s, keep) {
  const next = { ...s, turn: s.turn + 1 },
    // 벌어지는 큰일이 있으면 그 이야기도 한 편은 온다.
    // 마감이 있는 큰일은 주마다 온다.
    most = 3 - (s.affair ? (s.affair.form === 'clock' ? 2 : 1) : 0),
    may = (q) => {
      const e = q.kind === 'story' && !q.affair && !q.crisis && q.id !== keep && storyOf(q.id)
      // 큰돈 이야기는 moneyStory 가 사이를 띄워 부른다. 옮기면 다음 달에 둘이 겹친다.
      return e && e.money == null && !e.at && !e.day && e.week == null && !passesBy(s, q) && (!e.months || e.months.includes(month(next))) && (q.from || (e.to && turnOf(e.to) > s.turn))
    }
  // 지난달 넷째 주에 본 큰 시험의 점수는 이달 첫 주에 펴 본다. 그때는 아직 줄에 없다.
  const sheet = s.marksLog?.at(-1),
    marks = sheet?.stop && sheet.turn === s.turn - 1 && examWeek(sheet) === 3 ? 1 : 0
  for (let over = actsLeft(s) + marks - most; over > 0; over--) {
    const q = s.queue.filter(may).sort((a, b) => !!a.from - !!b.from || !!storyOf(a.id).must - !!storyOf(b.id).must || roll(s, 'thin/' + b.id) - roll(s, 'thin/' + a.id))[0]
    if (!q) return
    s.queue.splice(s.queue.indexOf(q), 1)
    s.due.push({ turn: s.turn + 1, id: q.id, from: q.from ?? null })
  }
}
// 한 주가 넘어갈 때마다 부른다(course.js 의 weekTick). s.acted 는 내가 마지막으로 고른 주다. 예전 저장에는 없다.
function keepPace(s) {
  const now = weekNo(s),
    here = s.queue.filter((q) => (q.week ?? 0) <= s.week)
  s.acted ??= now
  const stops = here.filter((q) => stopsHere(s, q)).length
  if (stops) {
    s.acted = now
    s.acts = [s.turn, (s.acts?.[0] === s.turn ? s.acts[1] : 0) + stops]
    return
  }
  const empty = now - s.acted - 1,
    most = emptyWeeks(s)
  if (empty < most || finished(s) || atCamp(s)) return
  // 바로 다음 주에 일이 있으면 한 주만 더 기다린다.
  if (empty === most && s.queue.some((q) => q.week === s.week + 1 && stopsHere(s, q))) return
  const item = paceStory(s, here)
  if (!item) return
  s.acted = now
  s.acts = [s.turn, (s.acts?.[0] === s.turn ? s.acts[1] : 0) + 1]
  s.lastStory = s.turn
  s.lastStop = Math.max(s.lastStop || 0, now)
  // 그만큼 다음 달에 부르는 이야기가 준다.
  if (s.stops?.length) s.stops[s.stops.length - 1]++
}
// 빈 주에 세울 일. 이달에 올 수 있는 이야기를 당겨 오고, 없으면 소소한 하루나 섞어 뽑는 이야기, 그것도 없으면 저절로 지나갈 일을 내가 고르게 세운다.
function paceStory(s, here) {
  const taken = s.queue.filter((q) => q.kind === 'story').map((q) => q.id),
    away = awayNow(s),
    now = (e) => {
      const week = storyWeek(s, e)
      return week == null || week === s.week
    },
    may = (e) => now(e) && (!away || adultsOnly.has(castOf(s, e)) || homeWeek.has(e.id)) && !(s.hush > 0 && sunny(e)),
    put = (e, more) => {
      const item = { kind: 'story', id: e.id, week: s.week, paced: true, ...more }
      slipIn(s, null, item)
      return item
    },
    ways = {
      // 아직 제 달이 안 된 이야기를 당겨 온다. 나중에 올 것이 먼저 오는 것이라 한 판의 수는 그대로다.
      roam() {
        const list = storyBook().roam.filter(
          (r) =>
            inSeason(s, r) && s.seen[r.e.id] == null && !taken.includes(r.e.id) && !s.due.some((d) => d.id === r.e.id) && !canPass(r.e) && may(r.e) &&
            !affairShut(s, r.e.id) && !affairHushes(s, r.e) && fits(s, r.e) && comesTo(s, r.e) && alike(s, r.e, taken) < 1,
        )
        // 올 수 있는 달이 얼마 안 남은 것부터 부른다.
        const n = list.map((r) => monthsLeft(s, r) + roll(s, 'pace/' + r.e.id) * 8 + alike(s, r.e, taken) * 6)
        return list.length ? list[n.indexOf(Math.min(...n))].e : null
      },
      small() {
        const id = typeof hearts !== 'undefined' && !s.sat && hearts.small(s, taken, may, true)
        return id ? storyOf(id) : null
      },
      pool: () => poolPick(s, taken, 'pace', (e) => may(e) && !canPass(e)),
    }
  const order = roll(s, 'pace/way') < 0.55 ? ['roam', 'pool', 'small'] : ['small', 'roam', 'pool']
  // 이번 주에 저절로 지나갈 일이 벌써 있고 고를 맛이 나면 그것부터 세운다.
  const lift = here
    .filter((q) => q.kind === 'story' && storyOf(q.id) && passesBy(s, q))
    .map((q) => ({ q, n: pullOf(storyOf(q.id)) }))
    .sort((a, b) => b.n - a.n)[0]
  if (lift?.n >= 2) return Object.assign(lift.q, { mine: true, paced: true })
  for (const way of order) {
    const e = ways[way]()
    if (e) return put(e, isLight(e) ? { mine: true } : {})
  }
  const e = poolPick(s, taken, 'pace', (x) => may(x) && canPass(x) && pullOf(x) >= 1.5)
  return e ? put(e, { mine: true }) : lift?.n ? Object.assign(lift.q, { mine: true, paced: true }) : null
}
// 기숙사에 사는 아이가 집에 있어야 하는 일은 집에 오는 주로 옮긴다. 학기 중에는 둘째 주와 넷째 주에 온다.
const homeScreens = ['stageform', 'stageday', 'course', 'term', 'mock', 'apply']
function dormShift(s) {
  if (!highs[highKind(s)].dorm) return
  const away = (week) => dormWeek({ ...s, week }),
    home = (week) => [week, week + 1, week - 1].find((w) => w >= 0 && w <= lastWeek && !away(w)) ?? week
  for (const q of s.queue) {
    const e = q.kind === 'story' && storyOf(q.id)
    if (e ? homeWeek.has(e.id) || (!q.affair && !adultsOnly.has(castOf(s, e)) && !e.id.startsWith('g-sci-')) : homeScreens.includes(q.kind)) q.week = home(q.week)
  }
}
// 이야기가 몇째 주에 벌어지는지. 시험 이야기는 그 달 시험 치는 주에 맞춘다.
function storyWeek(s, e) {
  const exam = examWeek(s)
  if (exam < 0) return typeof e.week === 'number' ? e.week : null
  return { before: Math.max(0, exam - 1), exam, after: Math.min(3, exam + 1) }[e.week] ?? e.week ?? null
}
// 놀이에서 이야기로 바뀐 날들. 3.1 까지 하던 집의 줄에 남아 있으면 그날의 이야기로 갈아 끼운다.
// 이야기 뒤에 붙던 놀이(연필 나누기, 피부과, 발표 연습)는 앞의 이야기가 벌써 끝났으니 말없이 뺀다.
const oldDays = { boxes: '', clinic: '', rubric: '', experiment: 'c-socks', pray: 'e-pray', essay: 'e-essay' }
function renewDays(s) {
  if (!s.queue.some((q) => q.kind in oldDays)) return
  s.queue = s.queue.flatMap((q) => {
    const id = !(q.kind in oldDays) ? null : q.kind === 'rubric' && year(s) === 8 ? 'd-survey' : year(s) === 10 && oldDays[q.kind] ? oldDays[q.kind] + '-again' : oldDays[q.kind]
    return id == null ? [q] : id ? [{ kind: 'story', id, week: q.week }] : []
  })
}
// 지금 멈춰 서서 봐야 할 일. 없으면 시간이 저절로 흐른다.
const current = (s) => (s.queue[0] && (s.queue[0].week ?? 0) <= s.week ? s.queue[0] : null)
function wants(s) {
  if (s.피로 >= 67 || s.스트레스 > 71) return 0
  if (s.친구 < 32) return 1
  const love = [4, 2, 2, 5][mainTrack(s)]
  return pickOne(s, 'wish', [love, love, s.temper.social ? 1 : 4, 3, 1])
}
// 부모의 방식과 아이의 성격. 처음에는 모르고, 단서를 보고 골라 보면 알게 된다(nature.js).
// 어느 방식이든 좋아하는 아이와 싫어하는 아이가 있다. 그래야 옆집에서 통한 말이 우리 집에서는 안 통한다.
// 이기고 싶어서 더 하는 아이. 마음이 여린 아이는 지기 싫어도 재촉을 받으면 멈춘다.
const driven = (t) => t.competitive && !t.sensitive
const tastes = {
  함께: (t) => (t.social ? 1 : -1),
  나서기: (t) => (t.social ? 1 : -1),
  기다리기: (t) => (t.sensitive ? -1 : 1),
  밀기: (t) => (driven(t) ? 1 : -1),
  쉬게: (t) => (driven(t) ? -1 : 1),
  규칙: (t) => (t.order ? 1 : -1),
  맡기기: (t) => (t.order ? -1 : 1),
  묻기: (t) => (t.reason ? 1 : -1),
  웃기: (t) => (t.reason ? -1 : 1),
  정보: (t) => (t.detail ? 1 : -1),
  돈: (t) => (t.detail ? -1 : 1),
  아끼기: (t) => (t.detail ? 1 : -1),
}
const likes = (s, mark) => tastes[mark]?.(s.temper) ?? 0
// 아이가 그 자리에 있거나 아이 마음이 움직이는 일이라야 좋고 싫음이 갈린다. 누가 쓰러진 날에는 그런 걸 따지지 않는다.
const adultsOnly = new Set(
  'couple partnerOnly meOnly grandmaMe grandpaMe choi moms leader boss neighborDad upstairs principal teacherM teacherMe consultant cook none prayer firstMe'.split(
    ' ',
  ),
)
// 누가 나오는지는 집 형편에 따라 달라질 수 있다. 따로 지내는 짝은 그 자리에 없다.
const castOf = (s, e) => (typeof e.who === 'function' ? e.who(s) : e.who)
// 아이가 그 자리에 있나
const childThere = (s, e, p) =>
  (e.level || 0) < 2 &&
  // 운은 누구의 마음도 아니다.
  // 회사에서 팀장을 맡느냐 마느냐로 아이 성격을 알 수는 없다.
  (!(adultsOnly.has(castOf(s, e)) || adultsOnly.has(p.who)) ||
    (e.topic !== '직장' && readEffects(p.fx).some(([k]) => k !== '행운' && (statOwner[k] || 'bond') === 'bond')))
const childCares = (s, e, p) => (e === p || agrees(p, likes(s, p.mark))) && childThere(s, e, p)
// 이야기에서 아이가 웃었는데 싫어한다고 하거나, 울었는데 좋아한다고 하면 앞뒤가 안 맞는다. 그런 자리에서는 좋고 싫음을 따지지 않는다.
const childMood = (fx) =>
  sum(readEffects(fx).map(([k, n]) => (k === '신뢰' || k === '열정' ? n : k === '스트레스' ? -n : 0)))
const bondOf = (fx) => sum(readEffects(fx).map(([k, n]) => (k === '신뢰' ? n : 0)))
// plain: 아이한테 한 일이 아니거나, 고른 뒤에 뜨는 말(learnedLines)과 안 이어지는 보기. 성격을 따지지 않는다.
// only: 1 이면 좋아하는 아이에게만, -1 이면 싫어하는 아이에게만 말이 된다.
// gift: 아이가 먼저 하겠다고 나선 일을 하고 나서 싫어한다고 하면 말이 안 된다.
const agrees = (p, like) => !p.plain && !(p.gift && like < 0) && !(p.only && like && p.only !== like) && like * childMood(p.fx) >= 0 && like * bondOf(p.fx) >= 0
// 아이가 좋아하는 방식이면 덤이 붙고, 싫어하는 방식이면 그만큼 깎인다.
const likeFx = { 1: '신뢰+3 의욕+3', '-1': '신뢰-2.5 스트레스+2' }
// 단서를 보고 처음으로 맞게 고른 날은 더 크게 좋아진다.
const firstFx = '신뢰+5 의욕+4 스트레스-3'
// 글에서는 아이가 웃었어도 성격에 안 맞는 방식이면 덜 가까워지고, 서운했어도 맞는 방식이면 덜 멀어진다. 1 이면 덜 멀어지는 쪽, -1 이면 덜 가까워지는 쪽이다.
const moodKeys = ['신뢰', '열정']
function halfWay(s, e, p) {
  const like = likes(s, p.mark)
  if (!like || p.plain || p.gift || p.only || childCares(s, e, p) || !childThere(s, e, p)) return 0
  return readEffects(p.fx).some(([k, n]) => moodKeys.includes(k) && n * like < 0) ? like : 0
}
const halfFx = (p, half) =>
  !half ? '' : readEffects(p.fx).filter(([k, n]) => moodKeys.includes(k) && n * half < 0).map(([k, n]) => k + (n > 0 ? '-' : '+') + round(Math.abs(n) / 2)).join(' ')
// 실제로 움직인 만큼의 반만 되돌린다. 사이가 이미 좋은 집은 오르는 폭이 작아서, 적힌 수의 반을 빼면 아이가 좋아한 날에 사이가 내려간다.
const halfMove = (s, plain, half) =>
  plain.filter(([k, n]) => moodKeys.includes(k) && n * half < 0).map(([k, n]) => [k, adjust(s, k, round(-n / 2))]).filter(([, n]) => n)
// 좋아하는 것도 자꾸 하면 시들하다. 요즘 고른 다섯 번 가운데 두 번이 같은 방식이면 덤이 반으로 준다.
const staleNow = (s, mark) => (s.lately || []).filter((m) => m === mark).length > 1
const staleFx = '신뢰+1 의욕+1'
// 고르기 전에는 이 방식을 아이가 어떻게 받아들일지 모르는 보기 하나. 겪어 보면 화살표가 보인다.
// 다 물음표면 고를 수가 없으니 한 이야기에 하나만 가린다. 성격에 따라 결과가 통째로 갈리는 보기가 먼저고, 그다음은 마음이 크게 움직이는 보기다.
function veiled(s, e, list) {
  if (e.crisis || s.turn < START + 1) return -1
  const rows = list
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => tastes[p.mark] && !s.known[p.mark] && !p.by && !p.dare && !p.gift && !p.plain && !p.only && childThere(s, e, p))
    .map((r) => ({ ...r, n: sum(readEffects(r.p.fx).filter(([k]) => moodKeys.includes(k)).map(([, n]) => Math.abs(n))) + (r.p.miss ? 30 : 0) }))
    .filter((r) => r.n >= 3)
  return rows.length ? rows.reduce((a, b) => (b.n > a.n ? b : a)).i : -1
}
// 두 번에 나눠 움직인 수치를 하나로 더한다.
function joinMoved(...lists) {
  const total = new Map()
  for (const [k, d] of lists.flat()) total.set(k, round((total.get(k) || 0) + d))
  return [...total].filter(([, d]) => d)
}
const learnedLines = {
  나서기: ['{나}이/가 대신 나서 주는 걸 창피해한다.', '{나}이/가 대신 나서 주면 든든해하더라.'],
  기다리기: ['{나}이/가 말없이 기다리면 화난 줄 알더라.', '{나}이/가 기다려 주면 먼저 와서 말하더라.'],
  밀기: ['더 하라고 하면 하던 것도 그만두더라.', '조금만 더 해 보라고 하면 신이 나서 한다.'],
  쉬게: ['쉬라고 하면 자기가 못해서 그러는 줄 안다.', '쉬어도 된다고 하면 얼굴이 확 펴진다.'],
  돈: ['용돈이나 선물로 달래도 별로 안 좋아하더라.', '갖고 싶던 걸 사 주면 금세 기분이 풀린다.'],
  아끼기: ['싼 걸로 해 주면 말은 안 해도 시무룩해지더라.', '아끼자고 하면 자기가 먼저 싼 걸 찾아본다.'],
  함께: ['{나}이/가 옆에 붙어 있으면 답답해하더라.', '{나}이/가 옆에 앉아만 있어도 기분이 풀린다.'],
  규칙: ['규칙을 정해 주면 더 하기 싫어한다.', '규칙을 정해 주면 오히려 편해하더라.'],
  웃기: ['진지한 얘기를 농담으로 넘기면 속상해하더라.', '{나}이/가 농담 한마디만 해도 웃고 풀린다.'],
  묻기: ['왜 그랬냐고 자꾸 물으면 입을 다문다.', '왜 그러는지 물어봐 주는 걸 좋아하더라.'],
  정보: ['{나}이/가 알아 온 걸 길게 얘기하면 딴 데를 본다.', '{나}이/가 이것저것 알아 오면 꼼꼼히 다 들여다본다.'],
  맡기기: ['혼자 알아서 하라고 하면 뭐부터 할지 몰라 헤맨다.', '혼자 해 보라고 맡기면 더 잘하더라.'],
}
// 그 자리에서는 웃었거나 서운해했지만, 성격으로는 반대인 날에 뜨는 말. [싫어하는 쪽, 좋아하는 쪽]
// 결과 글은 이야기마다 달라서 그날 아이가 무엇을 했는지는 적지 않는다. ‘이번에는’으로 그 글과 잇고, 평소에 어떤지만 말한다.
const halfLines = {
  나서기: ['{나}이/가 대신 나서는 일이 잦으면 창피해한다.', '{나}이/가 대신 나서 주면 든든해한다.'],
  기다리기: ['{나}이/가 며칠씩 말이 없으면 화난 줄 안다.', '{나}이/가 기다려 주면 먼저 와서 말한다.'],
  밀기: ['더 하라는 말을 자꾸 들으면 하던 것도 하기 싫어한다.', '조금만 더 해 보라고 하면 신이 나서 한다.'],
  쉬게: ['쉬라는 말을 자꾸 들으면 자기가 못해서 그러는 줄 안다.', '쉬어도 된다고 하면 얼굴이 펴진다.'],
  돈: ['자꾸 돈이나 선물로 달래면 별로 안 좋아한다.', '갖고 싶던 걸 사 주면 금세 기분이 풀린다.'],
  아끼기: ['돈을 아끼려고 그런 줄 알면 시무룩해진다.', '아끼자고 하면 자기가 먼저 싼 걸 찾아본다.'],
  함께: ['{나}이/가 날마다 붙어 있으면 답답해한다.', '{나}이/가 옆에 앉아만 있어도 기분이 풀린다.'],
  규칙: ['정해 준 대로 할 일이 많아지면 답답해한다.', '규칙을 정해 주면 오히려 편해한다.'],
  웃기: ['진지한 얘기까지 농담으로 넘기면 속상해한다.', '{나}이/가 농담 한마디만 해도 웃고 풀린다.'],
  묻기: ['같은 걸 자꾸 물으면 입을 다문다.', '왜 그러는지 물어봐 주는 걸 좋아한다.'],
  정보: ['설명이 길어지면 딴 데를 본다.', '{나}이/가 알아 온 걸 꼼꼼히 다 들여다본다.'],
  맡기기: ['매번 알아서 하라고 하면 뭐부터 할지 몰라 헤맨다.', '혼자 해 보라고 맡기면 더 잘한다.'],
}
// 이 방식으로 알 수 있는 성향. 얼마나 감이 왔는지를 화면이 칸으로 그린다.
function askedBy(s, mark) {
  const n = natures.find((n) => n.marks.includes(mark))
  if (!n) return null
  const known = !!s.natures?.[n.key]
  return { ask: n.ask, known, name: known ? natureCard(s, n.key).name : '', have: Math.min(natureNeed, Math.floor(natureSense(s, n))), need: natureNeed }
}
function learn(s, mark, half = 0) {
  const like = likes(s, mark)
  if (!like || s.known[mark]) return null
  s.known[mark] = like
  // 알게 된 것이 모이면 성향 하나가 드러난다.
  const nature = seeNature(s)
  return {
    mark,
    like,
    text: tell(s, (half ? `{아이}은/는 이번에는 ${like > 0 ? '안 통했지만 평소에는' : '괜찮았지만'} ` + halfLines[mark][like > 0 ? 1 : 0] : '{아이}은/는 ' + learnedLines[mark][like > 0 ? 1 : 0])),
    half: !!half,
    about: askedBy(s, mark),
    ...(nature ? { nature, moved: applyEffects(s, natureGift) } : {}),
  }
}
// 선택지 아래에 붙는 표. 누구의 무엇이 얼마나 움직이는지 고르기 전에 보여 준다.
const statOwner = {
  신뢰: 'bond',
  다른신뢰: 'partner',
  부부: 'couple',
  체력: 'me',
  예민: 'me',
  정보: 'me',
  배우자: 'partner',
  현금: 'home',
  대학통장: 'home',
}
const moneyKeys = ['현금', '대학통장']
const statSteps = {
  현금: [20, 80],
  대학통장: [50, 200],
  국어: [2, 3],
  수학: [2, 3],
  영어: [2, 3],
  사회: [2, 3],
  과학: [2, 3],
  표현: [2, 3],
}
// 발표와 면접에서 느는 것은 같은 수치라도 예체능이 아니라 말하기라고 적는다.
function speaking(s) {
  // 고르고 나면 줄에서 빠지고 다음 일이 맨 앞에 선다. 결과를 읽는 동안에는 방금 고른 이야기를 본다.
  if (s.unread) return !!s.unread.speak
  const q = current(s)
  return !!q && (q.kind === 'interview' || q.from === 'interview' || !!(q.id && storyOf(q.id)?.speak))
}
function effectChips(s, fx) {
  const total = new Map()
  for (const [key, n] of readEffects(fx)) total.set(key, (total.get(key) || 0) + n)
  return [...total].map(([key, raw]) => {
    // 거의 꽉 찼거나 바닥난 수치는 실제로 움직이는 만큼만 그린다.
    const soft = soften(s, key, raw),
      free = moneyKeys.includes(key) || interestNames.includes(key) || s[key] == null,
      real = free ? soft : Math.round(limit(s[key] + soft) - s[key]),
      n = real || Math.sign(soft)
    const size = Math.abs(n),
      [mid, big] = statSteps[key] || (interestNames.includes(key) ? [2, 3] : [6, 11])
    return {
      key,
      n,
      owner: statOwner[key] || 'child',
      label: key === '표현' && speaking(s) ? '말하기' : statName(s, key),
      level: size >= big ? 3 : size >= mid ? 2 : 1,
      up: n > 0,
      good: badWhenHigh.includes(key) ? n < 0 : n > 0,
      text: moneyKeys.includes(key) ? (n > 0 ? '+' : '−') + size.toLocaleString('ko-KR') + '만' : '',
    }
  })
}
const needWords = {
  신뢰: '{아이}이랑/랑 나 사이',
  정보: '입시 정보',
  부부: '부부 사이',
  현금: '통장',
  자율: '{이름} 스스로 하기',
  열정: '{이름} 의욕',
  친구: '{이름} 친구 사이',
  체력: '내 체력',
  성실: '{이름} 꾸준함',
  집중: '{이름} 집중력',
  다른신뢰: '{짝}과/와 {이름} 사이',
}
// 시간표에 넣겠다는 저녁이 하나도 안 들어가는 까닭. 들어가면 빈 글이다. 과목을 안 적은 보기는 changeBoard 처럼 제일 약한 과목으로 본다.
function boardShut(s, ops) {
  const adds = ops.split(/\s+/).filter((op) => op[0] === '+' && !op.startsWith('+live')).map((op) => op.slice(1).split('@')[0])
  if (!adds.length) return ''
  const whys = adds.map((what) => {
    const key = ['academy', 'tutor', 'study', 'online', 'self'].includes(what) ? what + ':' + weakOrder(s)[0] : what === 'hobby' ? what + ':' + favoriteHobby(s) : what,
      days = [...s.board.keys()].map((d) => slotReason(s, key, d))
    return days.every(Boolean) ? days[0] : ''
  })
  return whys.every(Boolean) ? whys[0] : ''
}
function pickReason(s, p) {
  // no: 숫자로 잴 수 없는 까닭으로 못 고르는 때. 까닭을 글로 돌려준다.
  const no = p.no?.(s)
  if (no) return tell(s, no)
  if (p.need) {
    const [, raw, sign, value] = /^([가-힣]+)(>=|<=)(-?\d+)$/.exec(p.need) || []
    const key = effectAlias[raw] || raw,
      now = Math.round(s[key])
    if (raw && !(sign === '>=' ? now >= +value : now <= +value))
      return tell(
        s,
        (needWords[key] || key) +
          ' ' +
          value +
          (sign === '>=' ? ' 이상' : ' 이하') +
          '일 때 고를 수 있어요. 지금 ' +
          now,
      )
  }
  const cost = -(readEffects(p.fx).find(([k]) => k === '현금')?.[1] || 0)
  if (cost > 0 && s.현금 - cost < -150) return '통장에 돈이 모자라요. ' + cost + '만 원이 들어요.'
  // 통장이 비어 학원이 새 등록을 안 받는 집에서는 학원을 늘리는 보기를 골라도 시간표가 그대로였다. 등록했다는 글만 나오지 않게 미리 막는다.
  const full = p.board && boardShut(s, boardOps(p))
  if (full) return full
  return ''
}
// 일이 잘못되면 보통 결과보다 가장 크게 나빠지는 것 하나. 어차피 잃는 것을 되풀이하면 두 번 잃는 줄 안다.
// plain 은 보통 때 바뀌는 값이다. word 는 ‘지면’, ‘떨어지면’처럼 그 일에 맞는 말이고, 없으면 ‘일이 잘못되면’이다.
function lossOf(s, risk, plain) {
  const was = new Map(effectChips(s, plain).map((c) => [c.key, c])),
    now = new Map(effectChips(s, risk.fx).map((c) => [c.key, c]))
  const worse = []
  for (const key of new Set([...now.keys(), ...was.keys()])) {
    const a = was.get(key),
      b = now.get(key),
      gap = (b?.n || 0) - (a?.n || 0)
    if (!gap || badWhenHigh.includes(key) !== gap > 0) continue
    const { label, up } = a || b,
      size = Math.abs(gap),
      // 돈은 십만 원만 더 나가도 짜증 조금보다 먼저 알아야 한다.
      [mid, big] = moneyKeys.includes(key) ? [10, 50] : statSteps[key] || [6, 11],
      more = size >= big ? 3 : size >= mid ? 2 : 1
    if (b && !b.good) {
      // 화살표 수가 보통 때와 같으면 보는 사람에게는 같은 말이다.
      if (!b.text && a && !a.good && a.level >= b.level) continue
      const also = b.text && a && !a.good ? '까지' : ''
      worse.push([more + 0.5, size, label + ' ' + (b.text || (b.up ? '▲' : '▼').repeat(b.level)) + also])
    } else if (more > 1) {
      const still = label + particle(label, '은/는') + ' 그대로예요',
        less = label + particle(label, '이/가') + ' 덜 ' + (/사이$/.test(label) ? '좋아져요' : up ? '올라요' : '줄어요')
      const cash = b ? `통장에 ${b.n}만 원만 들어와요` : '들어올 돈이 안 들어와요'
      worse.push([more, size, (b || a).text ? cash : b ? less : still])
    }
  }
  if (!worse.length) return '일이 잘못될 수도 있어요'
  return tell(s, risk.word || '일이 잘못되면') + ' ' + worse.sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][2]
}
const riskOf = (s, p) => {
  if (!p.risk) return 0
  const base = typeof p.risk.p === 'function' ? p.risk.p(s) : p.risk.p
  // 승부수는 화면에 적은 확률이 곧 셈에 쓰는 확률이다.
  if (p.dare) return base
  return limit(base, 0, 1) * (1 - s.정보 / 250)
}
// 이 집에서 고를 수 있는 보기. 겪어 본 집의 보기, 아이의 힘으로 하는 보기, 승부수 가운데 하나만 있던 자리와 바뀐다.
function picksOf(s, e, by = '') {
  const again = typeof recall === 'undefined' ? e.pick : recall.picks(s, e, by)
  if (again !== e.pick && again.some((p, i) => p !== e.pick[i])) return again
  return (typeof gifts !== 'undefined' && gifts.pick(s, e, by)) || (typeof bold !== 'undefined' && bold.pick(s, e, by)) || again
}
// 가린 보기에서는 사이와 의욕의 화살표를 빼고 물음표 하나를 놓는다. 성격에 따라 결과가 통째로 갈리면 아이 마음 가운데 양쪽에서 다르게 움직이는 것도 뺀다.
// 돈, 점수, 피곤함, 배우자와 내 몸은 언제나 보인다.
// 뺀 것은 자동 부모와 저절로 지나가는 일이 전처럼 보고 고르도록 따로 둔다.
const kidMind = ['스트레스', '성실', '집중', '자율', '친구']
function hideMood(s, p, raw) {
  const other = raw.miss && effectChips(s, raw.miss.fx || ''),
    gone = (c) => moodKeys.includes(c.key) || (other && kidMind.includes(c.key) && !other.some((o) => o.key === c.key && o.good === c.good)),
    chips = p.chips.filter((c) => !gone(c))
  return { ...p, chips, hidden: { key: '신뢰', chips: p.chips.filter(gone), say: tell(s, '{아이}이/가 어떻게 받아들일지 아직 몰라요') } }
}
function openStory(s, item) {
  const e = storyOf(item.id)
  if (!e) return null
  // 먼저 적힌 보기가 늘 좋은 답이 되지 않도록 집마다 차례를 섞는다. i 는 이야기에 적힌 자리다.
  // 겪어 본 이야기에는 두 번째 겪는 집의 보기 하나가 들어 있다(recall.js).
  const list = picksOf(s, e),
    seat = list.map((_, i) => roll(s, 'seat/' + e.id + i, 0))
  // 아이가 좋아하거나 싫어하는 줄 알게 된 방식은 그 몫까지 넣어 보여 준다.
  const liked = (p) => (!s.known[p.mark] ? '' : childCares(s, e, p) ? (s.known[p.mark] > 0 && staleNow(s, p.mark) ? staleFx : likeFx[s.known[p.mark]]) || '' : halfFx(p, halfWay(s, e, p)))
  // 속사정을 짐작하게 된 집은 그 사정에 맞는 결과를 미리 보고 고른다.
  // 까닭을 찾는 꼴이 아닌 큰일은 고르기 전에 결과를 다 보여 준다(forms.js).
  const form = bigForms.at(s, e.id),
    clear = !!form && form !== 'why',
    known = !!s.affair?.known || clear,
    veil = veiled(s, e, list)
  const picks = list
    .map((raw) => [raw, known || (raw.miss && s.known[raw.mark]) ? pickNow(s, e, raw) : raw])
    .map(([raw, p], i) => ({
      i,
      // 속사정에 따라 결과가 갈리는데 아직 그 사정을 모르는 보기. kid 는 아이 성격에 따라 갈리는 보기다.
      unsure: p.miss && !s.known[p.mark] ? 'kid' : !!p.by && !known,
      // 고르면 까닭을 하나 알게 되는 보기. 벌써 짐작하는 집에는 붙이지 않는다.
      clue: !known && cluesUs(s, e, pickNow(s, e, raw)),
      say: tell(s, p.say),
      mark: p.mark,
      chips: effectChips(s, p.fx + ' ' + liked(p)).filter((c) => Math.abs(c.n) > 0.5),
      why: pickReason(s, p),
      risk: riskOf(s, p) > 0.02 && lossOf(s, p.risk, p.fx),
      // 열 번에 몇 번 탈이 나나. 벌어질 일의 크기와 함께 적어야 걸어 볼 만한지 견줄 수 있다.
      slips: p.risk && !p.dare && riskOf(s, p) > 0.02 && typeof bold !== 'undefined' ? `열 번에 ${bold.often(riskOf(s, p) * 100)} 탈이 나요` : '',
      // 승부수. 통했을 때와 안 통했을 때를 나란히 보여 준다.
      dare: p.dare ? { ...bold.odds(s, p), win: effectChips(s, p.fx), lose: effectChips(s, p.risk.fx) } : null,
      // 아이가 제 힘으로 나서는 보기(gifts.js)
      gift: p.gift || null,
      // owe 는 공짜처럼 보이는 돈에 붙는 말이다(‘500만 원은 나중에 갚아야 해요’).
      board: p.transfer ? transferWords(s) : p.board ? tell(s, boardWords(s, boardOps(p))) : highWarn(s, p.high) || (typeof p.owe === 'function' ? tell(s, p.owe(s)) : p.owe) || '',
      // 고등학교 목표나 원서를 바꾸는 낱말. 자동 부모가 읽는다.
      high: typeof p.high === 'string' ? p.high : '',
      again: !!p.again,
      rule: (!(p.again || p.gift || p.dare) && ruleRow(e.id, i)?.months) || 0,
      // 약속을 지키는 동안 달마다 나가는 돈
      ruleWon: (!(p.again || p.gift || p.dare) && -(readEffects(ruleRow(e.id, i)?.keep || '').find(([k]) => k === '현금')?.[1] || 0)) || 0,
      bond: bondOf(p.fx),
      // 큰일이 될 이야기에서는 이름을 밝히지 않고 커질 일인지만 알려 준다.
      heat: s.affair || affairByOpen(e.id) ? p.heat || 0 : 0,
      // 까닭을 알기 전에는 커질지 잦아들지를 화면에도, 자동 부모에게도 안 알려 준다. 도와주는 곳에 알리는 보기만은 처음부터 표시한다.
      heatShown: known && form !== 'clock',
      form: raw === e.pick[i] ? bigForms.pickSays(s, e.id, i) : null,
      safe: (!known || clear) && raw === e.pick[i] && !!safePicks[e.id]?.includes(i),
      like: (childCares(s, e, p) && s.known[p.mark]) || 0,
      stale: s.known[p.mark] > 0 && staleNow(s, p.mark) && childCares(s, e, p),
      // 냉장고에 붙인 다짐이 깨지는 보기
      vow: vows.mark(s, e, p),
    }))
    // 별 붙인 통장 부탁을 이번 달에 놓치게 되는 보기
    .map((p) => ({ ...p, slip: (typeof asks !== 'undefined' && asks.slip(s, p.ruleWon - (p.chips.find((c) => c.key === '현금' && c.n < 0)?.n || 0))) || null }))
    .map((p) => (p.i === veil ? hideMood(s, p, list[p.i]) : p))
    .sort((a, b) => seat[a.i] - seat[b.i])
  // 돈이 없어 모두 막히면 가장 싼 길은 열어 둔다.
  if (picks.every((p) => p.why)) {
    const cost = ({ i }) =>
      -(readEffects(list[i].fx).find(([k]) => k === '현금')?.[1] || 0) + (list[i].need ? 9999 : 0) + (list[i].board && boardShut(s, boardOps(list[i])) ? 999 : 0)
    picks.reduce((a, b) => (cost(b) < cost(a) ? b : a)).why = ''
  }
  const lines = typeof e.lines === 'function' ? e.lines(s) : e.lines,
    only = shownOnly(s, e)
  return {
    id: e.id,
    topic: e.topic,
    title: tell(s, e.title),
    text: tell(s, e.text),
    // 전에 본 아이의 모습 가운데 지금 떠오르는 것. 어느 보기 얘기인지는 말하지 않는다.
    hint: (typeof recall !== 'undefined' && recall.hint(s, e)) || hintOf(s, e),
    // 지난번에 고른 것. 처음 겪는 일이면 null 이다.
    past: typeof recall === 'undefined' ? null : recall.past(s, e),
    form: e.form || 'scene',
    lines: (lines || []).map((l) =>
      Array.isArray(l) ? [tell(s, l[0]), typeof l[1] === 'number' ? l[1] : tell(s, l[1])] : tell(s, l),
    ),
    place: e.place,
    tag: tell(s, e.tag || ''),
    who: castOf(s, e),
    face: e.face || '',
    tone: e.tone || '',
    light: e.light || '',
    alarm: e.alarm || 'talk',
    big: !!e.big,
    crisis: !!e.crisis,
    dig: affairDig(s, e),
    look: clear ? bigForms.look(s, e.id) : null,
    warm: warmOnes.has(e.id),
    level: e.level || 0,
    photo: !!e.photo,
    // 고를 것 없이 보기만 하는 날에는 보기가 하나다.
    picks: only < 0 ? picks : picks.filter((p) => p.i === only),
    only: only >= 0,
    echo: item.from ? { ...item.from, when: stamp({ turn: item.from.turn }) } : null,
  }
}
// 원서를 내면 다른 길이 닫히는 보기에는 고르기 전에 그 말을 적는다.
function highWarn(s, high) {
  if (typeof high !== 'string') return ''
  if (/(^|\s)hired/.test(high)) return '올해 수능과 대학 원서는 안 봐요'
  if (!/(^|\s)send:(lang|jasa)/.test(high)) return ''
  return s.area === 5 ? '떨어지면 일반고는 먼 학교만 남아요' : schoolLists(s).length > 1 ? '떨어지면 일반고는 집 근처에서만 골라요' : '떨어지면 일반고 1지망은 못 써요'
}
// 글에 요일이 적힌 보기는 boardDay 로 그 요일을 정해 둔다.
const boardOps = (p) => (p.boardDay == null ? p.board : p.board + '@' + p.boardDay)
// 고르면 시간표가 어떻게 바뀌는지 미리 적는다. 그만둘 저녁이 없으면 아무 말도 하지 않는다.
function boardWords(s, ops) {
  const has = (what) => s.board.some((k) => k === what || splitSlot(k)[0] === what),
    tired = s.board.some((k) => acts[splitSlot(k)[0]].load > 0),
    name = (what) => (what.includes(':') ? slotName(s, what) : acts[what].name),
    // 달마다 나가는 돈이라 한 번 내는 값보다 크다. 얼마인지 고르기 전에 적는다.
    price = (what) =>
      slotCost(s, what.includes(':') ? what : s.board.find((k) => splitSlot(k)[0] === what) || what + ':1'),
    monthly = (what, less) => (price(what) >= 10 ? ` (달마다 ${price(what)}만 원${less ? ' 덜 나가요' : ''})` : '')
  // 같은 것을 여러 번 빼는 보기는 한 줄로 묶는다. 셋 이상 빼면 다 그만둔다는 뜻이다.
  const all = ops.split(/\s+/)
  const gone = (op) =>
    s.board.filter((k) => splitSlot(k)[0] === op.slice(1)).slice(0, all.filter((k) => k === op).length)
  const cut = (op, list) =>
    name(op.slice(1)) +
    (list.length > 2 ? ' 전부 그만둬요' : ' 둘 다 그만둬요') +
    ` (달마다 ${sum(list.map((k) => slotCost(s, k)))}만 원 덜 나가요)`
  // 요일이 정해진 저녁은 요일까지 적는다.
  const more = (what, day) =>
    name(what) + particle(name(what), '이/가') + (day ? ` ${weekdays[day]}요일에` : ' 일주일에') + ' 하루 늘어요' + monthly(what)
  return [...new Set(all)]
    .map((op) =>
      op[0] === '-' && gone(op).length > 1
        ? cut(op, gone(op))
        : op === 'rest'
          ? tired && '제일 힘든 요일 하루는 저녁에 쉬어요'
          : op[0] === '-'
            ? has(op.slice(1)) && name(op.slice(1)) + ' 하나를 그만둬요' + monthly(op.slice(1), true)
            : more(...op.slice(1).split('@')),
    )
    .filter(Boolean)
    .join(', ')
}
// 통째로 말인 보기는 따옴표를 벗기고, ‘“그만하자” 하고 일어난다’처럼 말이 섞인 보기는 그대로 적는다.
const bareSay = (t) => t.replace(/^“([^“”]*)”$/, '$1')
function putFlags(s, text) {
  for (const word of String(text || '')
    .split(/\s+/)
    .filter(Boolean)) {
    if (word[0] === '-') delete s.flags[word.slice(1)]
    else {
      const [name, months] = word.split('@')
      s.flags[name] = months ? s.turn + Number(months) - 1 : true
    }
  }
}
// 짝에게 맡길 수 있는 작은 일. 짝이 봐 준 날의 글이 따로 있는 이야기(handed.js)만 맡긴다.
// 내가 겪는 글을 그대로 쓰면 짝이 간 자리에 내가 앉아 있게 된다.
const handedRow = (e) => (typeof handedBook !== 'undefined' && e && handedBook[e.id]) || null
function canHand(s, item) {
  const e = item?.kind === 'story' && storyOf(item.id),
    row = handedRow(e)
  if (row?.pick == null || e.big || e.crisis) return false
  // 처음 두 달은 직접 고르며 익힌다. 따로 지내는 동안에는 맡길 사람이 집에 없다.
  // 내가 고른 일의 뒷이야기도 내 몫이다.
  if (s.turn < START + 2 || on(s, 'separate') || (item.from && !item.from.his)) return false
  return openStory(s, item).picks.find((p) => p.i === row.pick)?.why === ''
}
// ── 저절로 지나가는 작은 일 ──
// 작은 일은 멈춰 세우지 않고 한 장면으로 지나간다. 누가 어떻게 했는지는 아이 성격, 지금 방향, 사이를 보고 정한다.
// 무엇이 작은 일인지는 이야기의 무게로 본다. 뒤가 이어지거나, 표시나 시간표를 남기거나, 수치가 크게 움직이면 작은 일이 아니다.
const heavyMarks = ['next', 'flag', 'leave', 'board', 'mini', 'goal', 'fund', 'magnet', 'deposit', 'heat', 'hand', 'high', 'transfer']
const lightOnes = new WeakMap()
// 보기 하나가 얼마나 이로운가. 돈은 15만 원을 1로, 과목은 1점을 2로 친다.
const worthOf = (p) => sum(readEffects(p.fx).map(([k, n]) => (moneyKeys.includes(k) ? n / 15 : skills.includes(k) ? n * 2 : badWhenHigh.includes(k) ? -n : n)))
const spread = (list) => Math.max(...list) - Math.min(...list)
// 모두 더한 값이 비슷해도 얻고 잃는 것이 서로 다르면 고를 맛이 있는 날이다. 움직이는 것까지 거의 같아야 밋밋한 날이다.
const apartBy = (a, b) => {
  const was = new Map(readEffects(a.fx)),
    now = new Map(readEffects(b.fx))
  return sum([...new Set([...was.keys(), ...now.keys()])].map((k) => Math.abs((was.get(k) || 0) - (now.get(k) || 0)) * (moneyKeys.includes(k) ? 1 / 15 : skills.includes(k) ? 2 : 1)))
}
const flatDay = (e) => e.pick.length > 1 && spread(e.pick.map(worthOf)) <= 2 && e.pick.every((a) => e.pick.every((b) => apartBy(a, b) <= 10))
// 큰일을 잘 넘긴 날 가운데 어느 보기나 다 좋은 이야기는 고르지 않고 보기만 한다. 아이 성향에 맞는 쪽이 저절로 된다. 고를 것이 있으면 -1 이다.
function shownOnly(s, e) {
  if (affairs[affairIdOf(e.id)]?.good !== e.id || e.pick.length < 2) return -1
  const list = e.pick.map(worthOf)
  if (Math.min(...list) < 5 || spread(list) > 5 || e.pick.some((p) => p.risk || p.need || p.next || p.board || p.mini || pickReason(s, p))) return -1
  const rank = e.pick.map((p, i) => likes(s, p.mark) * (agrees(p, likes(s, p.mark)) ? 10 : 0) + roll(s, 'end/' + e.id + i, 0))
  return rank.indexOf(Math.max(...rank))
}
const pickSize = (p) => sum(readEffects(p.fx).map(([k, n]) => Math.abs(n) / (moneyKeys.includes(k) ? 15 : 1)))
function isLight(e) {
  if (!e) return false
  if (!lightOnes.has(e)) {
    lightOnes.set(
      e,
      !e.big &&
        !e.crisis &&
        // mine 은 수치는 작아도 내가 고를 일이다. day 는 달력에 적힌 날이라 말없이 지나가지 않는다.
        // 다만 소소한 하루 가운데 어느 쪽을 골라도 거의 같은 날은 세우지 않는다. 고르나 마나 한 고르기가 된다.
        (!e.mine || (e.small && flatDay(e))) &&
        !e.day &&
        e.money == null &&
        !(e.level > 0) &&
        !affairByOpen(e.id) &&
        !affairStories.includes(e) &&
        e.pick.every((p) => heavyMarks.every((k) => p[k] == null) && !p.risk?.next && !p.risk?.flag && !p.risk?.high && pickSize(p) <= 30),
    )
  }
  return lightOnes.get(e)
}
// 내가 고른 일의 뒷이야기는 더 가벼운 것만 지나간다. 몸, 큰돈, 경찰, 거짓말이 걸린 일의 끝은 내가 본다.
const tailsKept = new Set('a-confess a-lent-back a-level-again b-borrow-after b-recheck-late b-smoke-after c-scooter2 d-clinic d-lie-street d-winter-camp e-until-after f-yeot'.split(' '))
const tailMine = (e) => !isLight(e) || !!quietWeeks[e.id] || tailsKept.has(e.id) || e.pick.some((p) => pickSize(p) > 23)
// 내가 겪은 글을 그대로 보여 줄 수 있는 길이. 단톡방이나 명세서는 펼쳐 봐야 하므로 handed.js 에 줄인 글이 있어야 한다.
const tellsItself = (e) => !e.lines && (e.form || 'scene') === 'scene' && (typeof e.text === 'function' || e.text.length <= 150)
// 40만 원 넘게 들거나 마음이 크게 움직일 수 있는 보기가 하나라도 있으면(키 크는 주사, 패딩, 세뱃돈) 내가 정할 일이다.
const weighty = (e) => (e.weighty ??= e.pick.some((p) => readEffects(p.fx).some(([k, n]) => (k === '현금' ? n <= -40 : k === '대학통장' ? n <= -40 : stirOf([k, n]) >= 12))))
const canPass = (e) => isLight(e) && !weighty(e) && !!(handedRow(e) || tellsItself(e))
// 고르지도 않았는데 한 번에 크게 움직이면 안 된다. 마음은 8, 과목은 3점, 돈은 50만 원부터가 크다. 그런 쪽은 내가 고를 때만 한다.
const bigShift = (p) => p.chips.some((c) => (c.key === '현금' ? c.n < -50 : stirOf([c.key, c.n]) >= 8))
// 5만 원이 넘는 돈은 묻지 않고 쓰지 않는다. 저절로 지나간 날에 통장이 줄어 있으면 속은 것 같다.
const dearly = (p) => p.chips.some((c) => c.key === '현금' && c.n < -5)
// 지금 방향에 맞는 방식과, 그동안 내가 자주 고른 방식. 내가 정하지 않은 작은 일은 이대로 간다.
const dirManner = {
  study: { 밀기: 1, 정보: 0.7, 규칙: 0.5 },
  balance: { 함께: 0.6, 묻기: 0.6 },
  like: { 맡기기: 1, 묻기: 0.8, 기다리기: 0.4 },
  easy: { 쉬게: 1, 웃기: 0.8, 기다리기: 0.5 },
  save: { 아끼기: 1.4, 돈: -1.4 },
}
function usualPick(s, e, view) {
  const all = Math.max(4, sum(Object.values(s.style || {})))
  const rows = view.picks
    .filter((p) => !p.why && !p.risk && !p.gift && !p.rule && !p.vow?.bad && !bigShift(p) && !dearly(p))
    .map((p) => ({
      p,
      n:
        ((s.style[p.mark] || 0) / all) * 3 +
        (dirManner[s.dir]?.[p.mark] || 0) +
        p.like * 0.7 +
        // 고르지도 않았는데 큰돈이 나가면 안 된다.
        p.chips.reduce((a, c) => a + (c.key === '현금' && c.n < 0 ? c.n / (s.현금 < 60 ? 8 : 22) : 0), 0) +
        // 고르지도 않았는데 식구 사이가 틀어지거나 아이가 크게 실망해도 안 된다. 그런 쪽은 내가 정하겠다고 할 때만 한다.
        [...p.chips, ...(p.hidden?.chips || [])].reduce((a, c) => a + ((['신뢰', '부부'].includes(c.key) && c.n < -2) || (c.key === '열정' && c.n <= -4) ? c.n / 3 : 0), 0) +
        roll(s, 'usual/' + e.id + p.i, 0) * 0.6,
    }))
  // 고를 수 있는 것이 하나뿐이면 하던 대로 한 것이 아니라 어쩔 수 없었던 것이다. 그런 일은 내가 본다.
  // 다른 보기에 운이 걸려 있으면 탈이 없는 쪽으로 한다.
  return rows.length && view.picks.filter((p) => !p.why).length > 1 ? rows.reduce((a, b) => (b.n > a.n ? b : a)).p : null
}
// 원서를 내서 갈 학교가 정해진 집에는 배정 결과 대신 입학 안내문이 온다. 고를 것이 없으니 한 장면으로 지나간다.
function letterOf(s) {
  if (!byLetter(s)) return null
  const z = structuredClone(s)
  assignSchool(z, [])
  const row = z.log[0]?.turn === s.turn && z.log[0].title.startsWith(z.school) ? z.log[0] : null
  return {
    who: 'child',
    what: row?.body || tell(z, '{학교}에서 입학 안내문이 왔다. {아이}이/가 3월에 가져갈 것부터 읽었다.'),
    scene: { place: 'desk', who: 'child', face: 'home' },
    take: () => (assignSchool(s, []), {}),
  }
}
// 이 일이 저절로 지나가면 누가 무엇을 하나. 내가 골라야 하는 일이면 null 이다.
// lent 는 ‘작은 일은 짝에게 맡기기’: true 면 되도록 짝이, false 면 되도록 내가 한다. 정한 적이 없으면 그날 형편을 따른다.
function passOf(s, item, lent = null) {
  // 처음 두 달은 직접 고르며 이 집을 익힌다. 내가 보겠다고 한 일도 내 몫이다.
  if (!item || item.mine || s.turn < START + 2) return null
  if (item.kind === 'placement') return letterOf(s)
  if (item.kind !== 'story') return typeof passScreens === 'undefined' ? null : passScreens[item.kind]?.(s, item) || null
  if (item.affair || item.crisis) return null
  // 앞에 꼭 할 놀이가 있는 이야기
  if (eventPlays.stops(s, item)) return null
  const e = storyOf(item.id),
    row = handedRow(e),
    light = isLight(e) && !weighty(e)
  // 승부수가 걸렸거나 아이가 제 힘으로 나서는 일은 내가 고른다.
  if (light && picksOf(s, e).some((p) => p.dare || p.gift)) return null
  if (lent === true && canHand(s, item)) return { who: 'partner', pick: row.pick, what: row.what, did: row.did }
  // ‘이번 여름에만’ 카드를 골라 기다린 날은 내가 본다. 돈을 내고 기다린 대회가 저절로 지나가면 안 된다.
  if (s.album?.some((n) => n.once === e.id)) return null
  if (!light || (item.from && !item.from.his && tailMine(e))) return null
  const view = openStory(s, item),
    // 큰돈이 들거나 수치가 크게 움직이는 일은 누가 하든 나한테 먼저 묻는다.
    open = (i) => view.picks.some((p) => p.i === i && p.why === '' && !p.vow?.bad && !bigShift(p) && !dearly(p)),
    ways = []
  if (row?.pick != null && !on(s, 'separate') && open(row.pick))
    ways.push({
      who: 'partner',
      pick: row.pick,
      did: row.did,
      n: (s.role === 'work' ? 0.6 : 0.2) + (s.배우자 < 34 ? -0.8 : 0) + (s.부부 < 44 ? -0.5 : 0),
    })
  if (row?.kid && open(row.kid.pick))
    ways.push({
      who: 'child',
      pick: row.kid.pick,
      did: row.kid.did,
      n: (s.자율 - 46) / 30 + (['like', 'easy'].includes(s.dir) ? 0.3 : 0) + (s.temper.order || s.temper.resilient ? 0.25 : 0),
    })
  const mine = (row?.me || (tellsItself(e) && view.text.length <= 160)) && usualPick(s, e, view)
  if (mine)
    ways.push({ who: 'me', pick: mine.i, say: mine.say, text: row?.me ? row.what : view.text, n: (s.role === 'near' ? 0.5 : 0.1) + (lent === false ? 0.6 : 0) + (s.체력 < 36 ? -0.5 : 0) })
  if (!ways.length) return null
  const best = ways.map((w) => ({ ...w, n: w.n + roll(s, 'pass/' + e.id + w.who, 0) * 0.9 })).reduce((a, b) => (b.n > a.n ? b : a))
  return { ...best, what: best.text || row.what }
}
// 지나가는 일을 셈한다. 화면과 자동 부모와 시험이 함께 쓴다.
function takePass(s, item, way) {
  if (!way) return null
  if (item.kind === 'story') return choose(s, item, way.pick, way.who)
  const r = way.take(),
    at = s.queue.indexOf(item)
  if (at >= 0) s.queue.splice(at, 1)
  return { moved: [], ...r }
}
// 짝이 나서면 힘이 드는 것도, 아이와 가까워지는 것도 짝이다.
const hisShare = (fx) =>
  String(fx || '')
    .replace(/(^|\s)체력(?=[+-])/g, '$1배우자')
    .replace(/(^|\s)신뢰(?=[+-])/g, '$1다른신뢰')
    // 내가 겪은 일이 아니라 내 짜증은 그대로다.
    .replace(/(^|\s)예민[+-][\d.]+/g, '')
    .replace(/(^|\s)짜증[+-][\d.]+/g, '')
// 아이가 알아서 한 일이면 내 몸과 마음은 그대로다.
const kidShare = (fx) => String(fx || '').replace(/(^|\s)(체력|배우자|짝체력|예민|짜증)[+-][\d.]+/g, '')
// 무거운 일이 지나가면 몇 주는 집안이 조용하다. 그동안 흐르는 줄은 웃기는 얘기를 쉬고, 반가운 고비도 기다린다.
const quietWeeks = Object.fromEntries(
  [
    [3, 'd-ambulance h-collapse h-runaway h-separate h-burnout c-bully'],
    [
      2,
      'a-left-out a-left-wait a-left-sign a-left-teacher a-left-report b-door b-swear b-only c-fail c-dropout c-dropout2 c-bully-meet d-until d-checkup f-july h-early h-fight h-hair h-doze h-shingles h-home h-rooms h-counsel h-funeral h-post',
    ],
    [
      1,
      'a-easygoing a-first-period b-skipmeal b-wronged b-borrow c-scooter c-math c-blood d-goodnight d-selfworth f-threepm h-nosebleed h-lock h-lie h-skip h-yell h-listless h-name',
    ],
  ].flatMap(([weeks, ids]) => ids.split(' ').map((id) => [id, weeks])),
)
// 고비라고 다 붉은 테를 두르지는 않는다. 웃고 끝나는 고비와 반가운 고비는 보통 이야기처럼 보인다.
const warmOnes = new Set(
  'h-answer h-echo h-desk h-secret h-jump h-cook h-umbrella h-elevator h-teach h-sorry h-onion h-blackout h-hand h-alone h-bed'.split(
    ' ',
  ),
)
// 우리 집 약속. 어떤 보기를 고르면 종이로 적혀 냉장고에 붙는다. 다달이 조금씩 값을 하다가 기한이 되면 떨어진다.
// 표는 promises.js 에 있다. 종이는 셋까지만 붙는다. 넷째가 붙으면 제일 오래된 것이 떨어진다.
const ruleRow = (id, pick) =>
  (typeof homeRules === 'undefined' ? null : homeRules.find((r) => r.id === id && r.pick === pick)) || null
function rulesOf(s) {
  return (s.rules || [])
    .map((r) => ({ r, row: ruleRow(r.id, r.pick) }))
    .filter(({ r, row }) => row && r.until >= s.turn)
    .map(({ r, row }) => ({ say: tell(s, row.rule), left: r.until - s.turn + 1, fx: row.keep }))
}
function addRule(s, id, pick) {
  const row = ruleRow(id, pick)
  if (!row) return null
  const all = [
      ...(s.rules || []).filter((r) => r.id !== id),
      { id, pick, from: s.turn, until: s.turn + row.months - 1 },
    ],
    // 넷째가 붙으면 제일 오래된 것을 뗀다. 말없이 없어지지 않게 화면에 알린다.
    off = all.length > 3 ? ruleRow(all[0].id, all[0].pick) : null
  s.rules = all.slice(-3)
  return { say: tell(s, row.rule), months: row.months, off: off ? tell(s, off.rule) : '' }
}
// 달을 닫을 때 부른다. 기한이 된 종이는 떼고, 그 말을 다음 달 첫 줄로 남긴다.
function tickRules(s) {
  for (const r of s.rules || []) {
    const row = ruleRow(r.id, r.pick)
    if (!row || atCamp(s)) continue
    applyEffects(s, row.keep)
    if (r.until <= s.turn) s.ruleEnd = { id: r.id, pick: r.pick }
  }
  s.rules = (s.rules || []).filter((r) => r.until > s.turn)
}
// 약속을 지키느라 벌어진 일 한 줄(한 번만)과, 흐지부지된 날의 한 줄
function ruleLine(s) {
  if (s.hush > 0) return null
  const say = (row, text, face) =>
    row && text
      ? {
          act: 'rule',
          text: tell(s, text),
          out: null,
          day: null,
          key: '',
          place: row.place || 'kitchen',
          who: row.who || 'child',
          face,
          run: row.run || 'walk',
          emote: '',
          light: '',
          moved: [],
        }
      : null
  // 같은 약속을 두 번 붙이는 집도 있다. 한 번 한 말은 다시 하지 않는다.
  const said = (s.ruleSaid ||= []),
    once = (key) => !said.includes(key) && !!said.push(key)
  if (s.ruleEnd) {
    const { id, pick } = s.ruleEnd,
      row = ruleRow(id, pick)
    s.ruleEnd = null
    if (once(id + pick + '-')) return say(row, row?.fade, 'home')
    const again = ruleAgain.find((_, i) => once('again' + i))
    return say(row, row && again?.replace('{약속}', row.rule), 'home')
  }
  const now = (s.rules || []).find(
    (r) => !r.told && s.turn > r.from && roll(s, 'rule/' + r.id + s.week) < 0.22,
  )
  if (!now) return null
  now.told = true
  const row = ruleRow(now.id, now.pick)
  return say(row, once(now.id + now.pick) && row?.line, row?.face || 'home')
}
// ── 이야기에서 고른 입시 ──
// 보기의 high 는 highs.js 의 낱말이거나, 그 낱말을 돌려주는 함수다. 바뀐 것을 화면에 적을 말(said)과 함께 돌려준다.
function playHigh(s, high) {
  const was = structuredClone(s.high || {}),
    hired = hiredNow(s),
    words = typeof high === 'function' ? high(s) : high
  if (typeof words === 'string') highDo(s, words)
  const { aim, prep, sent } = s.high,
    said = []
  for (const key of Object.keys(sent)) {
    if (was.sent?.[key]) continue
    const [turn, week] = key === 'gift' ? [77, 2] : highDays[key]
    said.push(`${highName(s, key)}에 원서를 냈어요. 발표는 ${month({ turn })}월 ${weekNames[week]}에 나요`)
  }
  // 원서를 바로 내는 달에는 시간표를 바꿀 틈이 없다.
  if (aim && aim !== 'local' && aim !== was.aim && highDue(s, aim) - s.turn > 1) said.push(`추천 시간표가 ${highName(s, aim)}에 맞춰 바뀌어요`)
  if (aim === was.aim && prep > (was.prep || 0)) said.push('준비를 해 둔 만큼 붙을 가능성이 올랐어요')
  if (!hired && hiredNow(s)) said.push('2학기부터 회사로 현장 실습을 나가요')
  return { from: was.aim || null, aim, hired: hiredNow(s), said }
}
// 줄 가운데에 한 가지를 끼운다. 그 주의 다른 일 다음에 온다.
function slipIn(s, item, task) {
  const at = s.queue.findIndex((q) => q !== item && (q.week ?? 0) > task.week)
  s.queue.splice(at < 0 ? s.queue.length : at, 0, task)
}
// 원서를 냈거나 접었거나 목표를 뗐거나 회사에 뽑혔으면 이달에 벌써 잡아 둔 일도 거기에 맞춘다.
// 목표가 있어야 말이 되는 입시 이야기(p-)는 목표를 뗀 뒤에 열면 빈 글이 나온다.
function mendQueue(s, item) {
  const days = envelopes(s)
  s.queue = s.queue.filter(
    (q) =>
      q === item ||
      !(
        (q.kind === 'highday' && !days.some((d) => d.key === q.key)) ||
        (q.kind === 'school' && highTaken(s)) ||
        (q.kind === 'story' && q.id.startsWith('p-') && !fits(s, storyOf(q.id))) ||
        (hiredNow(s) && collegeDay(q))
      ),
  )
  for (const d of days)
    if (!s.queue.some((q) => q.kind === 'highday' && q.key === d.key)) slipIn(s, item, { ...d, week: Math.max(d.week, s.week) })
}
// 화면 없이 발표 봉투를 연다. 자동으로 지나갈 때와 시험이 쓰고, 움직이는 값은 봉투 화면(admissions.js 의 highdayView)과 같다.
// 글도 화면의 것(highMail)을 그대로 앨범에 남긴다. 부모가 정한 학교는 붙어도 덜 기쁘고, 떨어지면 부모한테 서운하다.
function openHigh(s, key) {
  const row = s.high?.sent?.[key]
  if (!row || row.open != null) return null
  const own = aimBy(s) !== 'parent',
    { in: won, school } = resultHigh(s, key),
    side = won ? 'won' : 'lost',
    mail = typeof highMail === 'undefined' ? null : highMail
  row.open = s.turn
  const words = mail?.[key] ? [own ? mail[key][side][0] : mail.mine[side], mail[key][side][1]].join(' ') : '{아이}이/가 {학교}에 ' + (won ? '붙었다.' : '떨어졌다.'),
    text = tell(s, words, { 학교: school, 달돈: s.high.fee ?? highs[highKindOf(key)].fee })
  const moved = applyEffects(s, won ? (own ? '의욕+6 스트레스-4' : '의욕+3 스트레스-4') : own ? '의욕-5 스트레스+4' : '의욕-3 스트레스+4 신뢰-1')
  // 떨어지면 냉장고 쪽지도 뗀다. 다음 원서를 바로 쓸 수 있는 학교는 이어지는 이야기가 정한다.
  if (!won && !['work', 'sci', 'gift'].includes(key)) setAim(s, null)
  note(s, school + (won ? ' 합격' : ' 불합격'), text, key === 'lang' ? 'door' : 'living', true)
  return { in: won, school, text, moved }
}
// 결과를 얼마나 크게 보여 줄까. 짜장이냐 짬뽕이냐는 작게 지나가고, 큰일이 끝난 날과 크게 움직인 날은 크게 멈춘다.
//   small 가장 크게 움직인 것이 7까지 · mid 8~14 · big 15부터, 큰일이 끝난 날, 위험한 선을 벗어난 날
// 과목은 1점이 마음의 3만큼, 돈은 10만 원이 마음의 1만큼으로 친다.
const stirOf = ([key, n]) => (moneyKeys.includes(key) ? Math.abs(n) / 10 : skills.includes(key) || key === '표현' || interestNames.includes(key) ? Math.abs(n) * 3 : Math.abs(n))
// 고른 일로 피곤함이나 스트레스가 위험한 선(70) 아래로 내려왔나
const outOfRed = (s, moved) => moved.find(([key, n]) => (key === '피로' || key === '스트레스') && n < 0 && Math.round(s[key]) < 70 && Math.round(s[key] - n) >= 70)?.[0] || ''
function resultSize(s, { moved = [], affair, slipped }) {
  const most = Math.max(0, ...moved.map(stirOf))
  if (affair?.over === 'good' || affair?.over === 'bad' || most >= 15 || outOfRed(s, moved)) return 'big'
  return most >= 8 || affair || slipped ? 'mid' : 'small'
}
// 고른 대로 한 번에 처리하고, 화면이 보여 줄 결과를 돌려준다.
// by 는 저절로 지나간 일을 한 사람(partner, child, me)이다. 내가 고른 일이면 비어 있다.
function choose(s, item, i, by = '') {
  if (by === true) by = 'partner'
  const his = by === 'partner',
    told = by && by !== 'me' && (by === 'child' ? handedRow(storyOf(item.id))?.kid : handedRow(storyOf(item.id)))
  const e = storyOf(item.id),
    p = pickNow(s, e, e && picksOf(s, e, by)[i])
  if (!p) return null
  const view = openStory(s, item)
  if (view.picks.find((v) => v.i === i)?.why) return null
  const times = s.count[e.id] || 0
  const slipped = roll(s, 'risk/' + e.id + i + '/' + times) < riskOf(s, p)
  const r = slipped ? { ...p.risk, flag: p.risk.flag ?? p.flag, next: p.risk.next ?? p.next } : p,
    share = his ? hisShare : by === 'child' ? kidShare : (fx) => fx || '',
    fx = share(r.fx)
  const cares = childCares(s, e, p),
    like = cares ? likes(s, p.mark) : 0,
    fresh = like > 0 && !told && !s.known[p.mark],
    half = slipped || told ? 0 : halfWay(s, e, p),
    stale = like > 0 && !by && staleNow(s, p.mark),
    guessed = !by && !!view.picks.find((v) => v.i === i)?.hidden,
    plain = applyEffects(s, fx),
    liked = half ? halfMove(s, plain, half) : applyEffects(s, fresh ? firstFx : share(stale ? staleFx : likeFx[like])),
    moved = joinMoved(plain, liked),
    // 무엇 때문에 더 움직였는지. 결과 화면이 ‘좋아하는 방식이라 +3’처럼 적는다.
    causes = liked.length ? [{ by: half ? (half > 0 ? 'less' : 'half') : stale ? 'stale' : like > 0 ? 'like' : 'dislike', moved: liked, nature: askedBy(s, p.mark)?.name || '' }] : []
  // 한 번 든 정과 한 번 든 서운함은 몇 해를 간다.
  for (const [k, n] of readEffects(fx)) {
    const long = k === '신뢰' || k === '부부'
    if (long || ['스트레스', '체력', '배우자', '예민', '열정'].includes(k))
      (s.root ||= {})[k] = limit((s.root[k] || 0) + n * (long ? 0.25 : 0.3), long ? -22 : -14, long ? 14 : 12)
  }
  slideCare(s, moved)
  // 가족 판이 얼굴 밑에 '왜 이런지'를 한 줄로 적을 때 읽는다. 크게 움직인 것만 두 달 남긴다.
  for (const [k, n] of moved)
    if (Math.abs(n) >= 5) (s.why ||= {})[k] = { say: view.title, by: n, from: s.turn, until: s.turn + 2 }
  const learned = (cares || half) && !told ? learn(s, p.mark, half) : null
  if (learned && guessed) learned.guessed = true
  if (learned?.moved) {
    causes.push({ by: 'nature', moved: learned.moved })
    moved.splice(0, moved.length, ...joinMoved(moved, learned.moved))
  }
  // 내가 어떤 부모인지는 내가 고른 일로만 센다.
  if (!by) {
    s.style[p.mark] = (s.style[p.mark] || 0) + 1
    s.lately = [...(s.lately || []), p.mark].slice(-5)
  }
  putFlags(s, r.flag)
  // 낱말로 못 적는 것(수행평가 점수, 빌러 간 곳)은 함수로 남긴다.
  ;(r.leave || p.leave)?.(s)
  const high = (r.high ?? p.high) ? playHigh(s, r.high ?? p.high) : null
  // 짝이 집을 나가면 이달에 잡아 둔 이야기 가운데 셋이 집에 있어야 하는 것은 뺀다.
  if (/(^|\s)separate/.test(r.flag || '')) {
    // 예약해 둔 여행은 둘이 간다.
    if (typeof tripTale === 'function') for (const q of s.queue) if (q !== item && String(q.id).startsWith('w-trip-')) q.id = tripTale(s)
    s.queue = s.queue.filter((q) => {
      const x = q !== item && q.kind === 'story' && !q.crisis && !q.affair && storyOf(q.id)
      return !x || fits(s, x)
    })
  }
  if (p.transfer) leaveHigh(s)
  if (high) mendQueue(s, item)
  // 집주인에게 더 맡긴 보증금은 이사할 때 돌아온다.
  if (r.deposit) s.보증금 += r.deposit
  if (r.rent) s.flags.rentCut = r.rent
  if (r.magnet != null) s.magnet = r.magnet
  if (p.fund != null) openFund(s, p.fund)
  // 통장 정리에는 이야기 제목이 아니라 통장에 찍힐 만한 말을 적는다.
  if (s.fund) fundMoved(s, moved, p.memo ? tell(s, p.memo) : view.title.replace(/[“”]/g, ''))
  // 다시 겪는 집의 보기, 아이가 나서는 보기, 승부수는 있던 보기의 자리를 빌린 것이다.
  // 그 자리에 정해 둔 약속, 뒷이야기, 물건은 있던 보기의 것이라 따라오면 하지도 않은 일이 된다.
  const swapped = !!(p.again || p.gift || p.dare)
  const rule = slipped || swapped ? null : addRule(s, e.id, i)
  if (r.goal) s.goal = { id: goalOf(s), turn: s.turn, ...(r.goal === 'near' ? { near: nearGoal(s) } : {}) }
  const board = p.board ? changeBoard(s, boardOps(p)).map((t) => tell(s, t)) : []
  if (high) board.push(...high.said)
  const say = told ? '' : tell(s, p.say),
    then = tell(s, told ? told.did : r.then)
  if (!by) vows.chose(s, e, p, { title: view.title, say })
  noteStuff(s, stuffIn(view.title + ' ' + view.text + ' ' + then))
  if (typeof klass !== 'undefined') klass.spoke(s, view.title + ' ' + view.text + ' ' + then)
  const affair = affairChoice(s, e, slipped ? { heat: p.risk.heat ?? p.heat } : p, view.title, say, !!by, swapped ? -1 : i)
  if (affair?.shock?.length) causes.push({ by: 'shock', name: tell(s, affair.name), why: affair.by || '', moved: affair.shock })
  for (const [k, n] of affair?.shock || []) {
    const at = moved.findIndex((m) => m[0] === k)
    if (at < 0) moved.push([k, n])
    // 이야기가 올린 만큼을 큰일이 도로 깎았으면 움직인 것이 아니다.
    else if (!(moved[at][1] = round(moved[at][1] + n))) moved.splice(at, 1)
    if (Math.abs(n) >= 5) (s.why ||= {})[k] = { say: affair.name, by: n, from: s.turn, until: s.turn + 2 }
  }
  const clue = affairClue(s, r.clue ?? p.clue)
  if (!told && !swapped) afterChoice(s, e, i, slipped, view.title, !!by)
  let later = false
  if (r.next) {
    const [id, months] = r.next.split(':'),
      from = { title: view.title, say, turn: s.turn, ...(his ? { his: true } : {}) }
    const waiting = s.due.some((d) => d.id === id) || s.queue.some((q) => q !== item && q.id === id)
    if ((!s.seen[id] || storyOf(id)?.crisis) && !waiting) {
      later = +months > 0
      if (later) s.due.push({ turn: s.turn + Number(months), id, from })
      // 이어지는 이야기에 주가 적혀 있으면 이달 그 주에 온다(면접 전날 밤). 없으면 바로 이어진다.
      else if (storyOf(id)?.week > s.week) slipIn(s, item, { kind: 'story', id, week: storyOf(id).week, from })
      else s.queue.splice(1, 0, { kind: 'story', id, week: s.week, from })
    }
  }
  const quiet = quietWeeks[e.as || e.id]
  if (quiet) s.hush = Math.max(s.hush || 0, quiet)
  s.seen[e.id] = s.turn
  s.count[e.id] = times + 1
  // 고른 일에서 집에 남는 물건이나 동물이 생긴다(things.js).
  const thing = typeof homeThings === 'undefined' || p.again ? null : homeThings.fromStory(s, e.id, swapped ? -1 : i, slipped)
  s.topics.push(e.topic)
  for (const k of motifsOf(e)) (s.motif ||= {})[k] = s.turn
  s.topics = s.topics.slice(-8)
  // 다음 이야기를 고를 때 닮은 것을 미루려고 적어 둔다. 예전 저장에는 없다.
  s.recent = [...(s.recent || []), e.id].slice(-alikeBy.length)
  // 다른 모습으로 온 고비(as)는 본디 고비를 겪은 것으로도 친다. 간격과 횟수, 갈림길이 그 수를 본다.
  if (e.as) {
    s.seen[e.as] = s.turn
    s.count[e.as] = (s.count[e.as] || 0) + 1
  }
  if (e.crisis) {
    // 반가운 일이 나쁜 고비의 차례를 뒤로 미루지 않게 따로 적는다.
    s.flags[(e.level || 1) < 2 ? 'lastWarm' : 'lastCrisis'] = s.turn
    s.crisisTopics = { ...s.crisisTopics, [e.topic]: s.turn }
    s.lastStop = Math.max(s.lastStop || 0, s.turn * 4 + s.week)
    // 고비를 겪은 달은 그만큼 바빴던 달로 센다. 다음 달에 부르는 이야기가 준다.
    if (s.stops?.length) s.stops[s.stops.length - 1] += 0.6
  }
  // 공연 전의 선택과 박수가 나온 뒤를 구분한다. 별거 중이거나 다른 사람이 정한 날엔 두 부모를 그리지 않는다.
  const applause = e.id === 'o-band' && p === e.pick[0] && !slipped && (!by || by === 'me') && !on(s, 'separate')
  const entry = note(
    s,
    view.title,
    told ? then : bareSay(say) + ' → ' + then,
    applause ? 'moments8:9' : r.place || p.place || e.place,
    !!e.photo,
  )
  // 치킨집이나 극장처럼 이름표로 정해지는 자리는 앨범에서도 그 자리로 보인다.
  const tag = r.tag || (r.place ? '' : p.tag) || (r.place || p.place ? '' : e.tag)
  if (tag) entry.tag = tell(s, tag)
  // 여름 끝에 같은 사진을 꺼낸다. 비가 쏟아져 방에만 있던 집도 맑은 바다로 돌아가던 것을 막는다.
  if (s.holiday?.kind === 4 && s.holiday.turn === s.turn && e.id.startsWith('w-trip-'))
    s.holiday.tripScene = { id: e.id, place: entry.place }
  if (e.photo) Object.assign(entry, { who: r.who || castOf(s, e), face: r.face || p.face || e.face || '' })
  if (typeof onceTold === 'function') {
    const photo = onceTold(s, e, view.title, then)
    if (applause && photo) Object.assign(photo, { place: entry.place, who: 'none' })
  }
  const at = s.queue.indexOf(item)
  if (at >= 0) s.queue.splice(at, 1)
  let mini = slipped ? p.risk.mini : p.mini
  // 아이 말을 듣는 놀이는 한 집에서 두 번까지만 한다. 그다음부터는 이야기의 글로 끝난다.
  if (mini === 'talk') {
    if (hearing.room(s)) s.flags.heard = (s.flags.heard || 0) + 1
    else mini = ''
  }
  // 데리러 가는 길은 한 집에서 한 번만 한다. 여기서 했으면 고2 5월에는 안 온다.
  if (mini === 'route') {
    if (s.flags.rode) mini = ''
    s.flags.rode = true
  }
  if (mini) s.queue.unshift({ kind: mini, week: s.week, from: e.id })
  // 승부수가 안 통한 날에는 통했을 때의 장면을 이어받지 않는다.
  const q = p.dare && slipped ? {} : p
  return {
    causes,
    // 결과 화면이 얼마나 크게 보여 줄지(resultSize)
    // 얼굴까지 보고 연 결과는 적어도 보통 크기다.
    size: ((size) => (p.dare && size === 'small' ? 'mid' : size))(resultSize(s, { moved, affair, slipped })),
    slips: slipped && !p.dare && typeof bold !== 'undefined' ? bold.often(riskOf(s, p) * 100) : '',
    dare: p.dare ? { won: !slipped, ask: tell(s, typeof p.ask === 'function' ? p.ask(s) : p.ask || ''), to: p.to || 'child' } : null,
    gift: p.gift || null,
    say,
    then,
    moved,
    speak: !!e.speak,
    like,
    learned,
    slipped,
    board,
    rule,
    high,
    later,
    affair,
    clue,
    thing,
    road: typeof paths === 'undefined' ? '' : paths.road(s, e.id),
    unlike: learned && typeof recall !== 'undefined' ? recall.unlike(s, p.mark) : '',
    tip: tell(s, p.tip || e.tip || ''),
    mini: mini || '',
    face: r.face || (slipped ? '' : p.face) || e.face || '',
    tone: r.tone || q.tone || e.tone || '',
    who: his ? 'partner' : told ? (/^(friend|family)$/.test(r.who || q.who) ? r.who || q.who : 'child') : r.who || q.who || castOf(s, e),
    place: r.place || q.place || e.place,
    light: r.light || (slipped && r.place ? '' : q.light) || (r.place || q.place ? '' : e.light) || '',
    // 자리를 옮기지 않았으면 처음 장면의 이름표를 그대로 쓴다.
    tag: tell(s, r.tag || (slipped && r.place ? '' : q.tag) || (r.place || q.place ? '' : e.tag) || ''),
    ...(applause ? { place: entry.place, who: 'none', face: '', tag: '강당 객석' } : {}),
  }
}
// 같은 까닭으로 벌어지는 고비도 집마다, 올 때마다 다른 일로 온다. 고비에 as 를 적으면 그 고비의 다른 모습이다.
// 언제 몇 번 오는지는 본디 고비가 정하고 여기서는 어느 모습으로 올지만 고른다. 안 겪은 모습부터 온다.
function crisisFace(s, e) {
  const faces = crises.filter((x) => x.as === e.id),
    all = [e, ...faces.filter((x) => (!x.if || x.if(s)) && !(on(s, 'separate') && tellsOfBoth(x)) && !highMisses(s, x))]
  if (all.length < 2) return e
  // 본디 모습으로 겪은 횟수는 다른 모습으로 겪은 횟수를 빼면 나온다. 예전 저장도 이 셈이 맞는다.
  const lived = (x) => (s.count[x.id] || 0) - (x === e ? sum(faces.map((f) => s.count[f.id] || 0)) : 0),
    least = Math.min(...all.map(lived)),
    left = all.filter((x) => lived(x) === least)
  if (left.includes(e) && e.own?.(s)) return e
  // 앞에 키운 아이와 겪은 모습은 뒤로 미룬다.
  const unmet = left.filter((x) => !s.flags.met?.includes(x.id)),
    list = unmet.length ? unmet : left
  return list[Math.floor(roll(s, 'face/' + e.id, 0) * list.length)]
}
// 큰 고비. 한 달에 하나, 나쁜 일이 연달아 덮치지는 않게 한다. 반가운 일(level 1)은 띄엄띄엄 와야 반갑다.
function findCrisis(s) {
  if (typeof crises === 'undefined') return null
  // 첫 두 달은 이 집을 알아 가는 때다. 겪지도 않은 일을 겪은 사람 취급하지 않는다.
  if (s.turn < START + 2 || awayNow(s)) return null
  // 수능을 앞둔 몇 주에는 다른 고비가 끼어들지 않는다.
  if (year(s) >= 9 && !s.sat && !hiredNow(s) && (monthInSchool(s) === 8 || (monthInSchool(s) === 7 && s.week > 1)))
    return null
  if (s.queue.some((q) => q.crisis || (q.week === s.week && storyOf(q.id)?.big))) return null
  // 멈출 일이 벌써 있는 주에는 아주 급한 고비만 온다. 나머지는 다음 주를 기다린다. 앞 주를 보내고 이번 주를 여는 자리에서 부른다.
  // 이달에 벌써 세 번 고르는 집에도 급하지 않은 고비는 다음 달에 온다.
  const busyWeek = s.queue.some((q) => q.kind !== 'season' && q.week === s.week) || monthFull(s)
  const rest = s.turn - (s.flags.lastCrisis ?? -9)
  // 부부 사이가 바닥인 채로 세 달이 가면 크게 싸우고, 그러고도 안 챙기면 갈림길이 온다. 거기서 붙잡지 않은 집만 따로 산다(crises.js 의 forkNow).
  const cold = coldWeeks(s),
    fought = s.seen['h-fight'],
    due = cold < 12 ? '' : fought == null || s.turn - fought >= 24 ? 'h-fight' : cold >= 34 && s.turn - fought >= 5 ? 'h-separate' : ''
  const forced = due && !busyWeek && rest >= 1 && (s.count[due] || 0) < 2 && storyOf(due)
  if (forced && forced.crisis(s) && !(due === 'h-separate' && s.affair?.id === 'debt')) return crisisFace(s, forced)
  // 돈 고비가 세 달마다, 몸져눕는 일이 달마다 오면 다 같은 얼굴로 보인다.
  const lately = (e) => s.turn - (s.crisisTopics?.[e.topic] ?? -9) < 6
  const ready = crises.filter((e) => {
    const last = s.seen[e.id]
    if (e.if && !e.if(s)) return false
    // 따로 지내는 동안에는 짝이 옆에 있는 고비를 돌아온 뒤로 미룬다.
    if (on(s, 'separate') && (e.level || 1) < 3 && tellsOfBoth(e)) return false
    // 크게 싸운 적도 없이 집을 나가지는 않는다. 빚 이야기가 막 시작됐으면 그 일부터 끝까지 겪는다.
    if (e.id === 'h-separate' && (s.seen['h-fight'] == null || s.affair?.id === 'debt')) return false
    if (last != null && s.turn - last < e.gap) return false
    // 같은 고비를 세 번 겪게 하지는 않는다.
    if ((s.count[e.id] || 0) >= 2) return false
    // 초등과 중학교는 고비도 드물게 온다. 대신 한 번 오면 크다.
    // 반가운 일은 앞 고비가 가라앉으면 온다. 예전에는 여덟 달을 기다리게 해서 잘 지내는 집에도 거의 안 왔다.
    if (rest < (e.soon ?? (early(s) ? [0, 6, 7, 1] : [0, 5, 6, 1])[e.level || 1])) return false
    if ((e.level || 1) < 2 && s.turn - (s.flags.lastWarm ?? -99) < 18) return false
    // 한 번 겪은 고비는 한 해 반은 지나야 다시 온다. 큰돈이 드는 일과 이어지는 갈래는 달마다 정해 둔 대로 온다.
    if (last != null && (e.level || 1) === 2 && s.turn - last < 18) return false
    if ((e.level || 1) < 3 && (busyWeek || (!e.soon && lately(e)))) return false
    // 무거운 일이 막 지나갔는데 반가운 일이 끼어들면 앞의 일이 없던 일이 된다.
    if (((e.level || 1) < 2 || warmOnes.has(e.id)) && (s.hush > 0 || affairHeavy(s))) return false
    if ((e.level || 1) < 3 && affairHushes(s, e)) return false
    if (affairSkips(s, e) || twinMet(s, e) || highMisses(s, e) || jobMisses(s, e)) return false
    // 고3 10월은 원서 뒤 할 일과 기도만으로도 바쁘다. 급하지 않은 고비는 미룬다.
    if (year(s) === 9 && monthInSchool(s) === 7 && (e.level || 1) < 2) return false
    return !!e.crisis(s)
  })
  if (!ready.length) return null
  const worst = Math.max(...ready.map((e) => e.level || 1))
  const same = ready.filter((e) => (e.level || 1) === worst),
    fresh = same.filter((e) => s.seen[e.id] == null),
    // 앞에 키운 아이와 겪지 않은 고비가 있으면 그것부터 온다.
    unmet = fresh.filter((e) => !s.flags.met?.includes(e.id)),
    pool = [unmet, fresh, same].find((list) => list.length),
    // 올 만한 고비가 여럿이면 앞의 이야기들과 덜 닮은 것이 잘 뽑힌다.
    odds = pool.map((e) => 0.12 ** alike(s, e))
  let at = roll(s, 'crisis/' + s.week) * sum(odds)
  return crisisFace(s, pool.find((e, i) => (at -= odds[i]) <= 0) || pool.at(-1))
}
// 흐르는 화면에 부모가 한 달에 한 번 끼어드는 일
function nudgeList(s) {
  if (typeof nudges === 'undefined' || s.flags.nudged === s.turn || finished(s)) return []
  return nudges
    .filter((n) => !n.if || n.if(s))
    .map((n, i) => ({ n, order: roll(s, 'nudge/' + i) + (s.count['n:' + n.id] || 0) * 0.08 }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 4)
    .map(({ n }) => ({
      id: n.id,
      icon: n.icon,
      name: tell(s, n.name),
      hint: tell(s, n.hint),
      chips: effectChips(s, n.fx),
      why: pickReason(s, n),
      risk: riskOf(s, n) > 0.02 && lossOf(s, n.risk, n.fx),
      like: (childCares(s, n, n) && s.known[n.mark]) || 0,
      vow: vows.mark(s, n, n),
    }))
}
function nudge(s, id) {
  const n = nudgeList(s).find((x) => x.id === id && !x.why)
  if (!n) return null
  const raw = nudges.find((x) => x.id === id),
    times = s.count['n:' + id] || 0
  const slipped = roll(s, 'nudge/risk/' + id) < riskOf(s, raw),
    r = slipped ? raw.risk : raw
  const cares = childCares(s, raw, raw),
    like = cares ? likes(s, raw.mark) : 0,
    moved = joinMoved(applyEffects(s, r.fx), applyEffects(s, { 1: '신뢰+1.5 의욕+1', '-1': '신뢰-1.5' }[like])),
    learned = cares ? learn(s, raw.mark) : null
  if (learned?.moved) moved.splice(0, moved.length, ...joinMoved(moved, learned.moved))
  s.count['n:' + id] = times + 1
  s.flags.nudged = s.turn
  s.style[raw.mark] = (s.style[raw.mark] || 0) + 1
  vows.chose(s, raw, raw, { title: '지금 해 줄 일', say: tell(s, n.name) })
  const lines = [r.then].flat(),
    line = lines[(times + Math.floor(roll(s, 'nudge/start/' + id, 0) * lines.length)) % lines.length]
  const then = tell(s, typeof line === 'function' ? line(s) : line)
  note(s, n.name, then, raw.place)
  return {
    id,
    name: n.name,
    then,
    moved,
    like,
    learned,
    slipped,
    place: raw.place,
    who: raw.who || 'me',
    face: r.face || raw.face || '',
  }
}
// 해마다 10월, 남들 앞에 서는 날
const stageDayOf = (s) =>
  typeof stageDays === 'undefined' ? null : stageDays.find((d) => d.year === year(s)) || null
function stageChance(s, act) {
  const known = skills.includes(act.stat),
    base = known ? (s[act.stat] - normOf(s)) * 1.3 + 14 : (s[act.stat] - 50) * 0.5 + 14
  const practice = act.hob
    ? s.history.slice(-12).filter((h) => h.board?.includes('hobby:' + act.hob)).length * 3
    : 0
  return base + Math.min(24, practice) + yearDays.autumnHelp(s) + (typeof gifts === 'undefined' ? 0 : gifts.stage(s)) + (s.열정 - 50) * 0.2 - Math.max(0, s.피로 - 50) * 0.3
}
const stageHint = (s, act) => {
  const v = stageChance(s, act) + 20
  return v >= 44 ? '자신 있어 보여요' : v >= 28 ? '해 볼 만해요' : '많이 떨고 있어요'
}
// hand 는 객석에서 내가 한 일이 무대에 닿은 만큼이다. 중1 발표에서 할 말을 알려 주는 자리에만 있다(1, 0, -1).
function playStage(s, key, hand = 0) {
  const day = stageDayOf(s),
    act = day?.acts.find((a) => a.key === key)
  if (!act) return null
  // 엉뚱한 말을 알려 줘서 웃음거리가 된 날은 아무리 잘해도 상을 못 받는다.
  const raw = stageChance(s, act) + roll(s, 'stage/' + key) * 42,
    // 셋 다 맞게 알려 준 날은 적어도 끝까지는 한다.
    v = hand < 0 ? Math.min(45, raw - 14) : hand ? Math.max(24, raw + 8) : raw
  const grade = v >= 46 ? 'win' : v >= 24 ? 'ok' : 'fail',
    rank = yearDays.rankOf(v)
  const fx = {
    win: '의욕+8 신뢰+4 피로+4 친구+3',
    ok: '의욕+4 신뢰+3 피로+3',
    fail: '의욕-2 신뢰+5 스트레스+4 피로+3',
    // 내가 틀린 말을 알려 준 날은 {아이}가 나를 원망한다. 다음부터 오지 말라는 말과 맞춘다.
    laughed: '의욕-2 신뢰-2 스트레스+4 피로+3',
  }[hand < 0 ? 'laughed' : grade]
  const moved = joinMoved(
    applyEffects(s, fx),
    applyEffects(s, skills.includes(act.stat) ? act.stat + (grade === 'fail' ? '+1' : '+2') : ''),
  )
  const text = tell(s, act[grade])
  // 등수와 {이웃}의 등수를 남긴다. 다음 무대에서 {이웃}이 이걸 기억한다.
  const rec = { turn: s.turn, name: day.name, act: act.name, grade, rank, rival: yearDays.rivalRow(s, v, rank) }
  ;(s.flags.stages ||= []).push(rec)
  // 앨범 사진에 그날 그 얼굴을 세운다.
  Object.assign(note(s, tell(s, day.name), text, day.place, true), {
    who: 'child',
    face: { win: 'cheer', ok: 'home', fail: 'uneasy' }[grade],
  })
  return { grade, text, moved, name: tell(s, day.name), place: day.place, turn: s.turn }
}
// 웃을 일이 없는 집. 큰일이 한창이거나, 못 막은 지 얼마 안 됐거나, 부부 사이가 바닥이다. 화면은 이런 집의 식구를 활짝 웃는 얼굴로 세우지 않는다.
const gloomy = (s) => affairHeavy(s) || coldWeeks(s) > 0
// 그 큰일을 아이가 겪고 있나. 이때는 보통 얼굴도 가라앉는다.
const aching = (s) => affairHeavy(s) && (affairOf(s) || scarOf(s))?.who === 'child'
// 학교 아이들과 얽힌 큰일이 벌어졌거나 막 끝난 아이. 친구랑 놀았다는 말도 놀겠다는 말도 하지 않는다.
const shunned = (s) => !!affairs[s.affair?.id || (affairHeavy(s) && s.scar?.id)]?.shun
// 여름방학
// dry 는 수영장에 안 가는 아이의 도서관이다. 수영장에 가면 학교 아이들을 만난다.
// lines 는 초등, 중등, 고등 순서다. 같은 여름을 또 고르면 다음 말이 나오므로 둘째 말부터는 지난번을 아는 말이어도 된다.
const vacationTypes = [
  {
    title: '동네에서 빈둥거리기',
    cost: 0,
    place: 'playground',
    effect: '피로-12 스트레스-8 스스로+3 집중-2',
    hint: '푹 쉬어요. 대신 공부는 멈춰요.',
    lines: [
      [
        '“{나}, 나 오늘 하루 종일 아무것도 안 했어. 너무 좋다.”',
        '“{친구}이/가 놀러 와서 하루 종일 같이 놀았어. 내일도 온대.”',
      ],
      [
        '“오늘 세 시에 일어났는데 아직도 졸려. 왜 이러지?”',
        '“하루 종일 휴대폰 봤더니 눈 아파. 내일은 좀 나갈래.”',
        '“방학이 원래 이렇게 짧았어? 한 것도 없는데 벌써 끝났어.”',
      ],
      [
        '“오늘은 그냥 누워만 있었어. 그래도 좀 살 것 같아.”',
        '“며칠 쉬니까 좀 심심하네. 그래도 공부는 아직 하기 싫어.”',
      ],
    ],
  },
  {
    title: '원어민 영어 캠프',
    cost: 28,
    place: 'classroom',
    effect: '영어+2 표현+1 친구+3 피로+4',
    hint: '영어가 늘고 친구가 생겨요.',
    lines: [
      [
        '“원어민 선생님이 내 이름을 못 불러서 그냥 ‘제이’가 됐어.”',
        '“작년 선생님이 또 왔어. 나 보자마자 ‘하이, 제이’ 하더라.”',
      ],
      [
        '“중학생은 나 하나였어. 애들이 나보고 자꾸 선생님이라고 해.”',
        '“올해도 중학생은 나 하나야. 그래도 작년보다는 말이 좀 나와.”',
      ],
    ],
  },
  {
    title: '방학 특강 4주',
    cost: 96,
    byStage: [64, 96, 150],
    place: 'academy',
    effect: '피로+12 스트레스+8 의욕-3',
    weak: 3,
    hint: '모자란 과목 실력이 확 올라요. 많이 지쳐요.',
    lines: [
      ['“방학인데 왜 학기 중보다 일찍 일어나?”', '“우리 반 애들 다 여기 있어. 학교랑 똑같은데 급식만 없어.”'],
      [
        '“특강 끝났다! …근데 내일이 개학이야.”',
        '“나 이번 방학에 특강 간 기억밖에 없어.”',
        '“특강 교재가 너무 무거워. 어깨 빠질 것 같아.”',
      ],
      [
        '“자습실에 내 자리 생겼어. 방석도 갖다 놨더니 이제 좀 편해.”',
        '“작년에 놓고 온 방석이 그대로 있더라. 그래서 또 거기 앉았어.”',
      ],
    ],
  },
  {
    title: '2주 해외 어학연수',
    cost: 640,
    place: 'airport',
    effect: '영어+4 스스로+6 표현+2 피로+5 신뢰-2',
    hint: '영어가 늘고 혼자 하는 힘이 생겨요. 많이 비싸요.',
    lines: [
      [
        '“영어는 모르겠고, 라면 끓이는 건 확실히 늘었어.”',
        '“이번엔 비행기에서 내가 영어로 물 달라고 했어. 진짜 알아듣더라.”',
      ],
      [
        '“거기도 다 한국 애들이었어. 우리 학교 애도 둘이나 있었어.”',
        '“홈스테이 할머니가 나보고 말이 없대. 무슨 말을 할지 모르겠더라고.”',
      ],
    ],
  },
  {
    title: '가족 여행 2박 3일',
    cost: 110,
    place: 'beach',
    effect: '부부+6 신뢰+6 피로-8 스트레스-8',
    hint: '셋이 가까워져요.',
    lines: [
      ['“사진 찍을 때 {나} 배 집어넣는 거 다 봤어.”', '“내년에도 또 오자. 나 아직 반밖에 안 놀았어.”'],
      [
        '“나 사진마다 눈 감았어. 일부러 그런 거 아니야.”',
        '“차에서 {나} 노래만 들었잖아. 다음엔 내 노래 틀어 줘.”',
        '“둘이 길 찾다가 싸우는 거, 그것도 해마다 하는 거지?”',
      ],
      ['“휴게소 떡볶이가 제일 맛있었어. 아, 여행도 좋았고.”', '“단어장 가져갔는데 모래만 묻혀서 왔어.”'],
    ],
  },
  {
    title: '할머니 댁에서 일주일',
    cost: 12,
    place: 'grandma',
    effect: '피로-9 신뢰+2 스스로+3 스트레스-6 집중-2',
    hint: '돈이 적게 들고 살이 쪄서 와요.',
    lines: [
      ['“할머니가 밥을 네 번 줬어. 하루에.”', '“할머니가 작년보다 밥을 더 많이 줘. 내가 커서 그렇대.”'],
      [
        '“이 더위에 이불 세 겹 덮고 잤어. 할머니가 자꾸 덮어 줘.”',
        '“할머니랑 옥상에 고추 널었어. 비 와서 다시 걷느라 힘들었어.”',
        '“할머니 휴대폰 글씨 크게 해 드렸어. 이제 잘 보인다고 엄청 좋아하셔.”',
      ],
    ],
  },
  {
    title: '도서관과 수영장',
    cost: 7,
    place: 'library',
    effect: '국어+1 피로-4 스스로+4 스트레스-3',
    hint: '아이가 하루 계획을 혼자 짜 봐요.',
    lines: [
      [
        '“오전엔 만화책, 오후엔 수영. 저녁엔 또 만화책.”',
        '“나 이제 발 안 닿는 데서도 수영해. 진짜야, 다음에 와서 봐.”',
      ],
      [
        '“도서관 에어컨이 우리 집보다 세. 나 거기서 살래.”',
        '“수영장 매점 아주머니가 나를 보면 핫바부터 꺼내.”',
        '“작년에 읽다가 만 책이 그대로 있길래 그거 마저 읽었어.”',
      ],
      [
        '“열람실 아저씨가 나보고 고생한대. 만화책 보고 있었는데 좀 찔렸어.”',
        '“수영장에 고등학생이 나밖에 없어. 한 레인을 혼자 써.”',
      ],
    ],
    dry: {
      title: '동네 도서관',
      lines: ['“도서관에 아침 일찍 가면 아무도 없어. 창가 자리가 내 자리야.”', '“도서관에서 만화책 열한 권짜리를 다 읽었어. 이제 뭐 읽지?”'],
    },
  },
]
function vacationOf(s, i) {
  const v = vacationTypes[i]
  return v.dry && shunned(s) ? { ...v, title: v.dry.title, lines: [v.dry.lines] } : v
}
function holidayChoices(s) {
  const ids = [0, 1, 2, 3, 4, 5, 6].filter((i) => {
    // 어학연수는 큰맘 먹고 가는 일이다. 다녀온 뒤 두 해는 이야기를 꺼내지 않는다.
    if (i === 3)
      return (
        s.현금 > 1000 && year(s) < 7 && !s.holidayHistory.some((h) => h.kind === 3 && s.turn - h.turn < 30)
      )
    if (i === 1) return year(s) < 6
    if (i === 5) return year(s) < 7
    // 따로 지내는 동안에는 셋이 가는 여행을 꺼내지 않는다.
    if (i === 4) return !on(s, 'separate')
    return true
  })
  const cheap = ids.filter((i) => vacationTypes[i].cost < 20),
    rest = ids.filter((i) => !cheap.includes(i))
  // 통장이 비어 있으면 돈이 안 드는 여름이 반드시 하나는 있어야 한다.
  const first = s.현금 < 60 ? 0 : pickOne(s, 'holiday/cheap', cheap)
  const others = rest
    .map((i) => [roll(s, 'holiday/' + i), i])
    .sort((a, b) => a[0] - b[0])
    .map(([, i]) => i)
  return [first, ...others.slice(0, 2)].map((i) => {
    // 특강은 학년이 오를수록 비싸다.
    const v = vacationTypes[i],
      cost = v.byStage?.[stage(s)] ?? v.cost,
      fx =
        v.effect +
        (v.weak ? ' ' + skills[weakOrder(s)[0]] + '+' + v.weak : '') +
        (cost ? ' 현금-' + cost : '')
    return {
      i,
      title: v.title,
      place: v.place,
      cost,
      hint: v.hint,
      chips: effectChips(s, fx),
      fx,
      why: pickReason(s, { fx }),
    }
  })
}
function takeHoliday(s, i) {
  const pick = holidayChoices(s).find((h) => h.i === i && !h.why)
  if (!pick) return null
  const v = vacationOf(s, i),
    moved = applyEffects(s, pick.fx),
    all = v.lines[Math.min(stage(s), v.lines.length - 1)],
    // 따돌림당하는 아이가 방학에 반 애들이나 단짝과 논 얘기를 하지는 않는다.
    alone = shunned(s) ? all.filter((t) => !/\{친구\}|애들|학교 애/.test(t)) : all,
    said = alone.length ? alone : all,
    again = s.holidayHistory.filter((h) => h.kind === i && stage(h) === stage(s)).length,
    text = tell(s, said[again % said.length])
  s.holiday = { kind: i, turn: s.turn + 1, text, title: v.title }
  s.holidayHistory.push({ turn: s.turn, kind: i })
  return { title: v.title, text, moved, place: v.place }
}
// 방학이 끝나는 8월 넷째 주. 다녀온 얘기는 이때 듣고, 사진도 이때 앨범에 끼운다. 다시 열어도 한 장만 남는다.
function endHoliday(s) {
  const h = s.holiday
  if (!h?.text || h.turn !== s.turn) return null
  const v = vacationTypes[h.kind],
    title = h.title || v.title,
    // 예전 저장과 여행 중에 따로 살게 된 집도 있다. 이미 셋이 서 있는 그림은 둘만 간 날에 쓰지 않는다.
    place = h.kind !== 4 ? v.place : on(s, 'separate') && h.tripScene?.id !== 'w-trip-two'
      ? (s.area === 6 ? 'regions:9' : 'regions:8')
      : h.tripScene?.place || v.place
  if (!h.kept) {
    h.kept = true
    // 방학 동안에도 아이의 큰일이 이어졌으면 아이는 그 얘기를 하고, 사진 속 얼굴도 웃지 않는다.
    const hurt = affairTalk(s, 'photo')
    if (hurt) h.text = hurt
    h.quiet = !!hurt || gloomy(s)
    // 앨범 사진에 그날 있던 사람을 세운다.
    Object.assign(note(s, '여름방학: ' + title, h.text, place, true), {
      who: h.kind !== 4 ? 'child' : on(s, 'separate') ? 'me' : 'family',
      face: h.quiet ? 'quiet' : 'giggle',
    })
  }
  return { i: h.kind, title, text: h.text, place, quiet: !!h.quiet }
}
// 화면 없이 혼자 진행한다. '고1부터 시작하기'와 밸런스 시험이 함께 쓴다.
const plainPolicy = {
  season: (s) => ({
    dir: roll(s, 'auto/dir') < 0.5 ? s.wishDir : 'balance',
    role: ['near', 'us', 'info'][Math.floor(roll(s, 'auto/role') * 3)],
  }),
  pick: (s, view) => {
    const open = view.picks.filter((p) => !p.why)
    return open[Math.floor(roll(s, 'auto/' + view.id) * open.length)].i
  },
}
function autoItem(s, item, policy = plainPolicy) {
  const drop = () => {
    const i = s.queue.indexOf(item)
    if (i >= 0) s.queue.splice(i, 1)
  }
  // 자동 부모(mind.js)는 화면에서 고르는 것과 같은 것을 여기서도 고른다. 결과 한 장이 있으면 그 자리에 놓고 온다.
  if (policy.item?.(s, item)) return drop()
  if (item.kind !== 'story' && policy.pass !== false && takePass(s, item, passOf(s, item))) return
  switch (item.kind) {
    case 'season':
      setSeason(s, policy.season(s))
      break
    case 'story': {
      if (policy.pass !== false && takePass(s, item, passOf(s, item))) return
      eventPlays.auto(s, item)
      const view = openStory(s, item)
      if (view && choose(s, item, policy.pick(s, view))) return
      break
    }
    case 'asks':
      return asks.auto(s, item)
    case 'gift':
      return gifts.auto(s, item)
    case 'holiday': {
      const open = holidayChoices(s).filter((h) => !h.why)
      takeHoliday(s, (policy.holiday?.(s, open) ?? open[Math.floor(roll(s, 'auto/holiday') * open.length)]).i)
      break
    }
    case 'summer':
      if (playDays.summerOn(s)) playDays.autoDay(s, 'summer')
      else endHoliday(s)
      break
    case 'camp':
      playDays.keepBag(s, 'camp', playDays.autoBag(s, 'camp'))
      break
    case 'yut':
      playDays.autoYut(s)
      break
    case 'stageday': {
      const day = stageDayOf(s)
      if (day) {
        playStage(s, day.acts[Math.floor(roll(s, 'auto/stage') * day.acts.length)].key)
      }
      break
    }
    case 'photo': {
      if (playDays.gradOn(s)) {
        playDays.autoDay(s, 'grad')
        break
      }
      const mine = s.album.filter((r) => year(r) === year(s))
      const r = mine.length ? pickOne(s, 'auto/photo', mine) : s.log[0]
      if (r && !s.keepsakes.some((k) => k.grade === year(s)))
        s.keepsakes.push({
          grade: year(s),
          turn: r.turn,
          title: r.title,
          body: r.body,
          place: r.place,
          who: r.who,
          face: r.face,
          line: '',
        })
      applyEffects(s, '신뢰+3 부부+1')
      break
    }
    // 자동으로 지나가는 집은 한 치수 크게 산다. 가게에서 제일 많이들 그렇게 산다.
    case 'grad':
      yearDays.grad.take(s, yearDays.grad.wish(s), Math.floor(roll(s, 'auto/grad') * 3))
      break
    case 'uniform':
      yearDays.uniform.take(s, 1)
      break
    case 'highday':
      openHigh(s, item.key)
      break
    case 'school':
      s.flags.preferences = schoolOptions(s).map((v) => v.slice(0, 2))
      break
    case 'placement':
      // 적어 낸 뒤에 이사했거나 칸이 달라졌으면 지금 동네에서 다시 적는다.
      if (!assignSchool(s, s.flags.preferences || [])) assignSchool(s, schoolOptions(s).map((v) => v.slice(0, 2)))
      break
    case 'course':
      courseChoice(s, (policy.course?.(s) ?? mainTrack(s)) + s.subjects.length * 4)
      break
    case 'term':
      recordTerm(s)
      extraClass(s)
      break
    case 'mock':
      mockTest(s)
      break
    case 'move': {
      // 집을 비워 줘야 하는 달에는 갈 수 있는 곳 가운데 월세가 가장 싼 동네로 간다.
      const open = towns.map((_, i) => relocation(s, i, true)).filter((q) => q.eligible)
      if (on(s, 'evict') && open.length)
        relocate(s, open.sort((a, b) => a.monthly - b.monthly)[0].index, true)
      else policy.other?.(s, item)
      break
    }
    case 'rush':
      if (roll(s, 'auto/rush') < 0.5) {
        s.flags.classUntil = s.turn + 5
        s.flags.classSubject = [0, 1, 2].sort((a, b) => s[skills[a]] - s[skills[b]])[0]
      }
      break
    case 'recommend':
      s.recommendations = policy.recommend?.(s) || []
      break
    case 'eve':
    case 'marks':
      if (typeof autoExamDay === 'function') autoExamDay(s, item, policy)
      break
    case 'notice':
      s.seen.notice = s.turn
      policy.other?.(s, item)
      break
    default:
      policy.other?.(s, item)
  }
  drop()
}
function fastForward(s, until, policy = plainPolicy) {
  for (let guard = 0; s.turn < until && guard < 9000; guard++) {
    const item = current(s)
    if (item) autoItem(s, item, policy)
    else {
      weekTick(s)
      // 조짐을 본 집의 절반쯤은 물어본다.
      if (policy.ask !== false && signNow(s) && roll(s, 'auto/ask/' + s.omen.id, 0) < 0.5) askSign(s)
    }
  }
  // 화면 없이 지나간 달의 알림은 남겨 두지 않는다.
  s.papers = []
  return s
}
function startFamily(options, seed) {
  const s = heir.inherit(makeFamily(options, seed))
  s.wish = wants(s)
  s.board = planBoard(s, 'balance')
  issueMonth(s)
  return s
}
