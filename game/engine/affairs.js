'use strict'
// 앞일과 뒷일을 잇는다. 세 가지가 여기 산다.
//   이어지는 일(affairs)  따돌림, 숨긴 빚처럼 몇 달을 끄는 큰일. 세기(heat 0~100)가 있고, 한 번에 하나만 벌어진다.
//   내리막(slides)        사이나 의욕이 선 아래로 내려가면 챙길 때까지 매주 더 내려간다.
//   그 뒤(afterBook)      고른 일이 몇 주 뒤 흐르는 한 줄로 돌아온다.
// 글은 affairs-a ~ d.js 와 after-a ~ c.js 에 있다. 셈은 course.js 의 weekTick 과 calendar.js 의 choose 가 부른다.
//
// affairs[이름] = {
//   name     화면에 붙는 이름표(열두 글자 안쪽)          who   child · me · couple. 누구에게 벌어진 일인가
//   open     첫 이야기의 id. 달력(calendar.js)이 부르지 않고, 아래의 큰일 달력이 때가 되면 부른다
//   span     [['초5-5', '중2-10'], …] 시작할 수 있는 때. 집마다 이 안에서 다른 달에 온다
//   months   [3, 4, 5] 시작할 수 있는 달만 고를 때        when  (s) => 지금 형편에 맞는가
//            span 과 months 는 조짐이 시작되는 때다. 첫 이야기는 그 3~5주 뒤에 열린다. when 은 열 때에도 한 번 더 본다
//   within   'class' 반이 바뀌기 전에 끝나야 하는 일, 'school' 졸업하기 전에 끝나야 하는 일
//   girl     true 여자아이 집에만, false 남자아이 집에만. 안 적으면 누구에게나 온다
//   kind     'peer' 또래 · 'self' 아이 혼자 · 'school' 공부와 학교 · 'home' 집안. 같은 갈래가 잇달아 오지 않게 한다
//   weight   뽑힐 무게(보통 1). (s) => 수 로도 적는다      urge  (s) => 참이면 차례를 앞당겨 온다
//   short    true 면 한두 달에 끝나는 작은 일이다. 줄과 이야기가 적고 자리도 짧게 남긴다
//   truths   { 열쇠: 무게 } 같은 일이라도 집마다 다른 속사정. truthOf(s, 이름) 으로 묻는다. 첫 이야기에서는 드러나지 않는다
//   signs    [줄] 일이 터지기 몇 주 전부터 흐르는 조짐. 까닭은 적지 않고 눈에 보인 것만 적는다. first: true 를 단 줄이 맨 먼저 나온다(hint 가 그 줄의 얘기일 때)
//   ask      { open, shut } 조짐을 보고 물었을 때 듣는 말. 나랑 사이가 좋으면 open, 멀면 shut
//   hint     첫 이야기 위에 붙는 ‘전에 이런 일이 있었다’ 한 마디
//   shun     true 면 아이가 학교에서 혼자인 일이다. 친구와 노는 글이 물러난다
//   blame    true 면 우리 아이가 잘못했다는 말을 듣는 일이다. 계절 화면에서 아이가 하는 말이 달라진다
//   parts    ['bad'] 이렇게 끝나면 {친구}와 갈라서고, 그 뒤의 {친구}는 새로 사귄 아이다
//   heat     시작할 때의 세기                          creep 내버려 두면 한 주에 오르는 세기
//   push     세기가 100일 때 마음과 몸이 어디로 기우는가. 세기만큼 줄여서 매주 민다
//   help     { role: [...], dir: [...] } 이 가운데 하나를 하고 있으면 매주 식는다
//   aid      무엇을 하면 잦아드나(해요체 한 문장)         why   시작한 주에 내레이션으로 붙는 한두 문장
//   say      { hot, mid, ease } 겪는 사람의 말풍선
//   lines    [{ when: 'hot' | 'mid' | 'ease', t, place, who, face, run, emote, light, fx, if }]
//   beats    [{ id, after: 앞 이야기 뒤로 몇 주, if: (s, a) => 올까 }]
//   good · bad  잘 넘긴 끝과 못 막은 끝의 이야기 id       min · max  아무리 빨라도, 아무리 끌어도 몇 주
//   later    { good: [id, 몇 달 뒤], bad: [id, 몇 달 뒤] }
//   wake     { good: [줄], bad: [줄] } 끝난 뒤 세 달 동안 서너 주에 하나씩 흐르는 줄. 모양은 lines 와 같다
//   scar     [이름, 한 문장] 못 막은 일이 한 해 동안 남기는 자리. 가족 판과 냉장고에 붙는다
//   away     이사해서 전학하면 오는 끝 이야기의 id. '' 이면 이사하는 날 말없이 접는다
//   clash    이 일이 벌어지는 동안 오면 말이 안 되는 이야기의 id 들
//   skips    이 일을 겪은 집에는 그 뒤로도 오지 않는 이야기의 id 들. 거의 같은 일을 두 번 겪거나 앞뒤가 어긋나는 것
//   skipsIf  (s) => skips 를 정말로 막을까. 속사정에 따라 갈릴 때만 적는다
//   mute     /할머니/ 이 일이 벌어지는 동안과 못 막은 자리가 남은 동안 이 글이 든 흐르는 줄은 나오지 않는다
//   muteOn   (s) => 끝난 뒤에도 계속 막을까
//   season   { hot, mid, ease } 계절 화면의 첫 글. photo 여름 사진의 한마디, stage 가을 무대 신청서의 글
//   letter   { good, bad } 졸업 편지에 들어가는 한 문장
//   form · way · extra  큰일의 꼴(engine/forms.js)과 그 꼴에서만 오는 이야기들. affairs-r · s · t.js 가 넣는다
// }
// 어느 큰일이 어떤 모양으로 오는지(한 번에 끝나나, 가운데가 저절로 지나가나, 몇 달 뒤 다시 오나)는 affairFaces 와 affairShape 가 정한다.
// 이야기의 보기에는 heat: -14 처럼 세기를 얼마나 움직이는지 적는다. 일이 틀어졌을 때 다르면 risk 안에 따로 적는다.
//   by       { 속사정 열쇠: { then, fx, heat, clue, … } } 속사정에 따라 결과가 갈리는 보기. 사정을 알기 전에는 화면에 ‘속사정에 따라 달라요’라고 뜬다
//   clue     이 보기를 고르면 알게 되는 것 한 문장. 속사정마다 다르면 { 열쇠: 문장 } 으로 적는다. 둘을 알면 속사정을 짐작하게 되고, 그 뒤로는 보기의 결과가 제대로 보인다
const affairs = {}
const affairStories = []
const afterBook = {}
const affairOf = (s) => (s.affair && affairs[s.affair.id]) || null
// 서운해서 곧 찾아올 사람이 있는 동안(due)에는 다 풀린 것처럼 말하지 않는다.
const affairPhase = (s) => (s.affair.heat >= 60 ? 'hot' : s.affair.heat >= 30 || s.affair.due != null ? 'mid' : 'ease')
// 못 막은 일은 한 해 동안 자리를 남긴다. 처음에는 세기 50만큼 밀고 달마다 약해진다.
const scarOf = (s) => (s.scar && s.turn < s.scar.until && affairs[s.scar.id]) || null
const scarHeat = (s) => (scarOf(s) ? (50 * (s.scar.until - s.turn)) / 12 : 0)
// 무거운 일이 한창이거나 막 못 막고 끝난 집에는 신난 줄과 반가운 고비가 끼어들지 않는다.
const affairHeavy = (s) => (typeof crux !== 'undefined' && crux.heavy(s)) || (affairOf(s) ? s.affair.heat >= 42 : !!scarOf(s) && weekNo(s) - (s.affairEnd ?? -99) < 8)
// 아이가 겪는 큰일은 조금 잦아들어도 아직 웃을 때가 아니다. 다 풀려 갈 때까지 앞뒤와 상관없는 신난 줄을 쉰다.
const affairLow = (s) => affairHeavy(s) || (affairOf(s)?.who === 'child' && affairPhase(s) !== 'ease')
// 큰일이 이어지는 동안에는 말이 안 되는 이야기(clash)를 부르지 않는다.
// 한창일 때는 신난 이야기도, 아이가 겪는 일이면 친구랑 노는 이야기도 지나갈 때까지 기다린다.
const affairHushes = (s, e) => {
  const now = affairOf(s) || (affairHeavy(s) && scarOf(s))
  // 고등학교의 위기(senior.js 의 crux)가 한창이면 신난 이야기가 비킨다.
  if (!now) return affairHeavy(s) && !e.must && !e.big && !/^hx-/.test(e.id) && sunny(e)
  if (now.clash?.includes(e.id)) return true
  if (e.must || affairStories.includes(e)) return false
  return affairHeavy(s) && !e.big && (sunny(e) || (now.who === 'child' && ['친구', '놀이', '사랑'].includes(e.topic)))
}
const affairHelp = (s) => {
  const help = affairOf(s)?.help
  return help ? +(help.role || []).includes(s.role) + +(help.dir || []).includes(s.dir) : 0
}
const affairPush = (s, key) => ((affairOf(s)?.push?.[key] || 0) * (s.affair?.heat || 0) + (scarOf(s)?.push?.[key] || 0) * scarHeat(s)) / 100
// 도움이 되는 카드를 하나라도 들고 있어야 더 커지지 않는다. 그래도 정말로 가라앉히는 것은 이야기에서 고른 일이다.
const affairCool = [0, 3, 3.9]
const affairByOpen = (id) => Object.keys(affairs).find((k) => affairs[k].open === id) || ''
// 큰일을 여는 이야기는 달력이 부르지 않는다. 언제 올지는 큰일 달력이 정한다.
const affairShut = (s, id) => !!affairByOpen(id)
const affairEnds = (e) => [e.good, e.bad, e.away]
// 겪은(또는 겪고 있는) 큰일 때문에 다시 오지 않는 이야기
let skipBook = null
function affairSkips(s, e) {
  if (!skipBook) {
    skipBook = new Map()
    for (const [id, a] of Object.entries(affairs)) for (const x of a.skips || []) skipBook.set(x, [...(skipBook.get(x) || []), id])
  }
  return (skipBook.get(e.id) || []).some((id) => (s.affairs?.[id] != null || s.affair?.id === id || s.omen?.id === id) && (affairs[id].skipsIf?.(s) ?? true))
}
// 지금 나오면 말이 안 되는 흐르는 줄. 한 주에 한 번 정해 두고 줄마다 견준다.
const affairMutes = (s, but = '') =>
  Object.entries(affairs)
    .filter(([id, a]) => a.mute && id !== but && (s.affair?.id === id || s.omen?.id === id || (scarOf(s) && s.scar.id === id) || (s.affairs?.[id] != null && a.muteOn?.(s))))
    .map(([, a]) => a.mute)
// ── 큰일의 얼굴과 모양 ──
// with 누구랑, for 무엇 때문에 벌어진 일인가. 앞뒤로 같은 것이 이어지면 이름만 바뀐 같은 일로 읽힌다. 새 일을 넣으면 여기에도 적는다.
// hand   따돌림, 학교폭력, 사고, 부부처럼 무거워서 언제나 내가 고르는 일
// row    앞 이야기를 겪어야 뒤가 통하는 일. 이야기를 건너뛰거나 차례를 바꾸지 않는다
// most   가운데 이야기를 이만큼 겪으면 끝을 본다
// back   끝난 줄 알았는데 몇 달 뒤 다시 오는 일. at 다시 올 때 여는 이야기, rest 가라앉을 때의 줄, again 다시 온 날의 줄
// calm   물어본 덕분에 터지지 않고 지나간 집에 흐르는 줄
const affairFaces = {
  left: { with: '반', for: '따돌림', hand: true, row: true },
  night: {
    with: '혼자', for: '폰', hand: true, row: true, most: 3,
    back: {
      at: ['w-night-pay'],
      rest: '요즘은 밤 열두 시 전에 {아이} 방 불이 꺼진다. 새벽까지 폰을 하던 게 고쳐진 것 같아서 나도 밤에 문을 안 열어 본다.',
      again: '새벽에 물을 마시러 나왔다가 {아이} 방 문틈으로 폰 불빛을 봤다. 몇 달 일찍 자더니 다시 새벽까지 폰을 하고 있었다.',
    },
  },
  accused: {
    with: '반', for: '따돌림', hand: true, row: true,
    back: {
      at: ['w-accused-room'],
      rest: '단톡방 일로 학교 조사를 받은 뒤로 {아이}이/가 조용히 학교에 다닌다. 이제 집에서도 그 얘기를 안 꺼내고, 나도 묻지 않는다.',
      again: '{아이}이/가 그때 같이 조사받은 애들이랑 다시 연락을 한다. 몇 달을 서로 모르는 척하더니 요즘은 저녁 내내 폰이 울린다.',
    },
  },
  debt: { with: '식구', for: '돈', hand: true, row: true, most: 4 },
  sick: { with: '혼자', for: '몸', hand: true, row: true },
  skip: { with: '혼자', for: '등교', hand: true, row: true },
  ai: { with: '선생님', for: '의심', row: true },
  lend: { with: '친구', for: '돈', calm: '{아이}이/가 이제 간식값은 각자 내기로 했다고 말해 줬다. 요즘은 용돈이 일요일까지 남는다. 그때 물어보길 잘했다.' },
  cut: { with: '단짝', for: '사이' },
  party: { with: '반', for: '따돌림', calm: '애들끼리 간다던 토요일 약속에 {아이}도 같이 갔다 왔다. 내가 물어본 날 밤에 자기도 가도 되냐고 문자를 보냈다고 한다.' },
  three: {
    with: '단짝', for: '사이',
    back: {
      at: ['w-three-chat'],
      rest: '{아이}이/가 요즘 {친구}, {셋째}과/와 다시 잘 지낸다. 짝을 지을 때는 돌아가면서 한 명씩 빠지기로 했단다. 이제 싸울 일은 없을 것 같다.',
      again: '세 명이라 짝 때문에 싸우던 게 다 풀린 줄 알았는데 {아이}이/가 또 혼자 집에 왔다. {친구}, {셋째}은/는 둘이 어디 갔다고 한다.',
    },
  },
  leak: { with: '단짝', for: '소문', calm: '저번에 좀 궁금한 애가 있다던 {아이}이/가 오늘은 그 얘기를 먼저 꺼냈다. 같은 모둠이 됐다고 좋아한다. 반 애들은 아직 아무도 모른다.' },
  talk: {
    with: '친구', for: '소문',
    back: {
      at: ['w-talk-blind', 'w-talk-teacher', 'w-talk-third', 'w-talk-sorry'],
      rest: '뒷말 때문에 싸웠던 {아이}과/와 {상대}이/가 요즘은 인사를 한다. 누가 먼저 사과했냐고 물으니 그냥 그렇게 됐단다. 이제 끝난 것 같다.',
      again: '{아이}이/가 오늘 {상대} 얘기를 하다가 울었다. 뒷말로 싸운 지 몇 달이 지나서 다 풀린 줄 알았는데 그 얘기가 반에서 또 나왔다고 한다.',
    },
  },
  copy: { with: '친구', for: '샘', calm: '{아이}이/가 안 입던 새 옷을 오늘 입고 나갔다. {상대}과/와 같은 게 많으면 어떠냐고 했더니 이제 신경 안 쓰기로 했단다.' },
  punch: {
    with: '친구', for: '폭력', hand: true, row: true,
    back: {
      at: ['w-punch-again'],
      // 신고가 들어온 집은 그 일이 끝날 때까지 조용해질 틈이 없다.
      if: (s) => s.seen['w-punch-report'] == null,
      rest: '{상대}을/를 때린 일은 이제 반에서 아무도 안 꺼낸다고 한다. {아이}은/는 점심시간에 다시 축구를 하고 온다. 나도 겨우 한숨 돌렸다.',
      again: '{아이}이/가 요 며칠 일부러 먼 길로 돌아서 집에 온다. 전에 때린 {상대}과/와 학원 끝나는 시간이 겹쳐서 길에서 자꾸 마주친단다.',
    },
  },
  team: { with: '친구', for: '따돌림', calm: '저녁에 {아이} 방에서 다시 애들이랑 떠드는 소리가 난다. 내가 물어본 다음 날 요즘 왜 안 부르냐고 애들한테 직접 말했다고 한다.' },
  boss: {
    with: '친구', for: '폭력', hand: true,
    back: {
      at: ['w-boss-bruise'],
      rest: '요즘은 저녁에 {상대} 전화가 안 온다. {아이}도 밥을 끝까지 먹고 일어난다. 불려 나가서 심부름하던 일은 이제 끝난 것 같다.',
      again: '저녁을 먹는데 {아이} 휴대폰에 {상대} 이름이 떴다. 몇 달 동안 안 오던 전화다. {아이}이/가 또 밥을 남기고 뛰어나갔다.',
    },
  },
  account: { with: '친구', for: '폰', calm: '{아이}이/가 {상대}한테 빌려준 게임 계정을 돌려받고 비밀번호도 바꿨다. 언제 돌려받냐고 내가 자꾸 물어서 귀찮았다며 투덜거린다.' },
  bet: { with: '친구', for: '돈', hand: true, row: true },
  bike: { with: '친구', for: '몸', calm: '브레이크 없는 자전거를 타던 애 하나가 넘어져서 팔꿈치를 다쳤다. {아이}은/는 내가 말린 뒤로 안 타고 그 시간에 농구를 하러 다닌다.' },
  lost: {
    with: '선생님', for: '의심',
    back: {
      at: ['w-lost-again'],
      rest: '반에서 이어폰이 없어진 일은 이제 다들 잊은 것 같다. {아이}도 급식을 다시 애들이랑 먹는다. 나도 한동안 그 생각을 안 했다.',
      again: '{아이}이/가 집에 오자마자 가방을 거실에 쏟았다. 반에서 또 물건이 없어졌는데, 몇 달 전 이어폰 때처럼 애들이 자기 가방부터 봤단다.',
    },
  },
  meme: { with: '반', for: '소문', calm: '애들이 단톡방에서 {아이} 사진으로 장난치던 게 없어졌다. 내가 물어본 날 밤에 그만하라고 한 줄 썼다고 한다. 오늘은 나랑 사진도 찍었다.' },
  scam: { with: '남', for: '돈', calm: '{아이}이/가 돈을 보내고 기다리던 물건이 열흘 만에 왔다. 모르는 사람한테 샀다길래, 다음부터는 돈을 보내기 전에 나한테 보여 주기로 했다.' },
  newkid: { with: '반', for: '따돌림' },
  vote: { with: '반', for: '샘' },
  breakup: { with: '반', for: '소문' },
  notes: { with: '단짝', for: '공부' },
  insult: { with: '친구', for: '폭력', hand: true, row: true },
  moms: {
    with: '이웃', for: '소문',
    back: {
      at: ['w-moms-mart', 'w-moms-post'],
      rest: '학부모 모임이 갈라진 뒤로 몇 주째 조용하다. 단톡방에는 급식표랑 준비물 얘기만 올라온다. 다들 바빠서 잊은 것 같다.',
      again: '학교 앞에서 만난 엄마가 아직도 {이웃} 엄마랑 말을 안 하냐고 물었다. 모임이 갈라진 지 몇 달이라 다들 잊은 줄 알았는데 아니었다.',
    },
  },
  hakwon: { with: '남', for: '공부' },
  voice: { with: '남', for: '돈', row: true },
  granny: { with: '식구', for: '몸', hand: true, row: true, most: 5 },
  floor: { with: '이웃', for: '소음' },
  group: { with: '반', for: '공부', calm: '사회 모둠 발표를 넷이 나눠서 하기로 했다. 내가 물어본 날 밤에 {아이}이/가 단톡방에 누가 뭘 할지 적어 올렸더니 다들 알겠다고 했단다.' },
  cast: { with: '반', for: '몸' },
  scold: { with: '선생님', for: '의심', calm: '선생님이 자기 이름만 부른다던 {아이}이/가 요즘은 그 말을 안 한다. 뒷자리에서 떠든 건 맞아서 앞자리로 옮겨 달라고 자기가 말했다고 한다.' },
  parttime: { with: '혼자', for: '거짓말' },
  susi: { with: '혼자', for: '원서', row: true },
  rival: { with: '단짝', for: '원서', row: true },
  fee: { with: '식구', for: '돈', row: true },
}
// 집마다 고르게 오도록 재어서 맞춘 무게. 안 적힌 일은 1이다.
const affairPull = { left: 0.63, accused: 0.52, debt: 1.34, sick: 1.36, skip: 0.62, ai: 1.06, lend: 9, cut: 1.05, party: 3.6, three: 1.25, leak: 6, punch: 0.78, team: 6, boss: 0.7, account: 6, bet: 1.1, bike: 6, lost: 0.95, meme: 1.35, scam: 0.03, newkid: 0.9, breakup: 5.3, notes: 0.69, insult: 0.86, moms: 1.7, hakwon: 0.3, voice: 0.1, granny: 0.68, floor: 0.03, group: 0.43, cast: 0.44, scold: 0.11, parttime: 0.05, talk: 1.3, copy: 0.7, vote: 1.6 }
// 고등학교 뒤쪽에는 올 수 있는 작은 일이 몇 안 돼서 무게를 낮춰도 거의 모든 집에 온다. 그런 일은 이만큼의 집에만 온다.
const affairFew = { parttime: 0.7, floor: 0.75 }
// 실제로 흔한 일은 흔하게, 드문 일은 드물게 온다(만든 사람의 뜻이다. 횟수를 다시 줄이지 않는다).
// 뒷말, 절교, 셋 중에 남은 한 명 같은 일은 8년을 키우면 거의 모든 집이 겪는다. 한 판에 세 번까지 온다.
const affairFriends = ['three', 'cut', 'party', 'talk', 'meme', 'leak', 'team', 'newkid', 'boss', 'insult']
// 드문 일은 집마다 많아야 하나다. 숫자는 이 일이 올 수 있는 집의 비율이고, 학교폭력 실태조사(2026년)의 한 해 피해 응답률
// 초등 5.7%, 중 2.3%, 고 0.8%를 8년 치로 어림해서 정했다. 자리가 겹쳐 못 오는 집이 많아서 실제로 겪는 집은 따돌림 5.5%, 나머지 둘은 1.8%다(docs/incidents.md).
const affairRare = { left: 0.25, accused: 0.11, punch: 0.09 }
const affairRareOf = (s) => {
  let n = roll(s, 'rare', 0)
  return Object.keys(affairRare).find((id) => (n -= affairRare[id]) < 0) || ''
}
const affairMet = (s) => [...Object.keys(s.affairs || {}), ...Object.keys(s.eased || {}), s.affair?.id, s.nap?.id].filter(Boolean)
const affairFull = (s, id, more = []) => affairFriends.includes(id) && new Set([...affairMet(s), ...more].filter((x) => x !== id && affairFriends.includes(x))).size >= 3
const affairBarred = (s, id) => roll(s, 'few/' + id, 0) >= (affairFew[id] ?? 1) || (id in affairRare && affairRareOf(s) !== id)
// 두 큰일이 얼마나 닮았나. 1이 넘으면 이어서 오지 않는 것이 좋다.
function affairKin(a, b) {
  const x = affairFaces[a] || {},
    y = affairFaces[b] || {},
    same = (k) => +!!(x[k] && x[k] === y[k])
  return same('with') + same('for') * 1.2 + (affairs[a]?.kind && affairs[a].kind === affairs[b]?.kind ? 0.3 : 0) + (affairs[a]?.who === affairs[b]?.who && affairs[a]?.who !== 'child' ? 0.3 : 0)
}
// 같은 일도 집마다 다른 모양으로 온다. 어느 큰일이나 열리고, 몇 주 지나고, 끝나는 것이 똑같으면 이름만 바뀐 같은 일이 된다.
//   brief  첫날에 어떻게 했느냐로 두어 주 만에 끝난다. 초등과 중학교에서는 끝도 저절로 지나간다
//   pass   가운데는 저절로 지나가고, 여는 날과 끝나는 날만 내가 고른다
//   again  가라앉았다가 몇 달 뒤 다시 온다. 한 판에 같은 일이 두 번 온 것으로 읽혀서 이제 새로 뽑지 않는다. 이 모양으로 시작한 옛 저장만 끝까지 간다
//   deep   깊어져서 여러 번 고른다. 무거운 일은 거의 이 모양이다
// 조짐만 보이고 안 터지는 집도 있다(openAffair 의 calm). 3.0에서 하던 일에는 모양이 없고, 그런 일은 예전처럼 끝까지 고른다.
function affairShape(s, id) {
  const f = affairFaces[id] || {},
    { form, short } = affairs[id],
    young = early(s),
    n = roll(s, 'shape/' + id, 0)
  // 마감이 있는 일은 날이 다 갈 때까지 한 주에 한 장면씩 온다.
  if (form === 'clock') return 'clock'
  // 편이 갈리는 일과 맡겨 두는 일은 여러 번 골라야 그 꼴이 보인다. 가운데가 저절로 지나가지 않는다.
  if (form) return short && n < 0.1 ? 'brief' : 'deep'
  const odds = affairs[id].short
      ? young ? { brief: 0.55, pass: 0.4 } : { brief: 0.3, pass: 0.2 }
      : f.hand ? {} : young ? { pass: 0.72 } : { pass: 0.15 }
  let at = 0
  return Object.keys(odds).find((k) => (at += odds[k]) > n) || 'deep'
}
// 가운데 이야기를 몇 편이나 겪나. 앞뒤가 이어지는 일은 적힌 대로 다 온다.
const affairBeatsOf = (id, shape) => (shape === 'brief' ? 0 : shape === 'clock' ? 99 : affairFaces[id]?.row ? affairFaces[id].most || 99 : affairs[id].short ? (shape === 'pass' ? 1 : 2) : { pass: 2, again: 2 }[shape] ?? 3)
// ── 고1과 고2의 긴 큰일 ──
// 고1과 고2 사이에는 어느 집이든 네 달을 넘게 끄는 큰일을 하나 겪는다. 무엇이 언제 오는지는 집마다 다르다.
// 초·중에서 따돌림이나 폭력을 겪은 집에는 비슷한 일을 또 주지 않고, 겪은 것과 까닭이 같은 일은 뒤로 미룬다.
const longWeeks = 17
const roughFor = ['따돌림', '폭력']
const isLongAffair = (id) => !affairs[id].short && !affairs[id].senior && !affairs[id].form?.includes('clock') && (affairs[id].max ?? 28) >= 16
const inHighTwo = (turn) => turn >= 84 && turn < 108
const roughMet = (s) => affairMet(s).some((id) => id !== 'newkid' && roughFor.includes(affairFaces[id]?.for))
// 고등학교에 와서 또 겪게 하지 않을 일인가
const roughTwice = (s, id, turn = s.turn) => turn >= 84 && roughFor.includes(affairFaces[id]?.for) && roughMet(s)
// 이 집의 긴 큰일이 시작될 달. 고1 4월부터 고2 6월 사이다.
// 고1에 다른 위기가 먼저 오는 집(senior.js 의 crux.early)은 고2 봄에 시작한다.
const longFrom = (s) => (typeof crux !== 'undefined' && crux.early(s) ? 96 + Math.floor(roll(s, 'long/from', 0) * 4) : 85 + Math.floor(roll(s, 'long/from', 0) * 13))
const longDue = (s) => inHighTwo(s.turn) && s.turn >= longFrom(s) && s.longHigh == null && s.turn <= 104 && !Object.keys(affairs).some((id) => isLongAffair(id) && s.seen[affairs[id].open] >= 84)
function pickLong(s, ready) {
  const why = affairMet(s).map((id) => affairFaces[id]?.for),
    list = Object.keys(affairs)
      .filter((id) => isLongAffair(id) && !affairBarred(s, id) && !roughTwice(s, id) && ready(id))
      .map((id) => ({ id, at: (why.includes(affairFaces[id]?.for) ? -0.3 : 0) + (s.flags.met?.includes(affairs[id].open) ? -0.6 : 0) + roll(s, 'long/' + id, 0) ** (1 / (affairLean(s, id) * ({ granny: 0.25, sick: 0.5 }[id] || 1))) }))
      .sort((a, b) => b.at - a.at)
  return list[0]?.id || ''
}
// 긴 큰일은 세 달쯤은 저절로 가라앉지 않는다. 이야기에서 고른 만큼은 그대로 내려가지만, 다 풀리기 전이라 주마다 조금씩 다시 오른다.
// 터지고 두 주 동안은 일이 알려지면서 한 번 더 커진다.
const longSwell = (s, was) => {
  const weeks = s.affair?.long ? weekNo(s) - s.affair.from : 99
  return weeks < 3 ? Math.min(84, was + 5) : weeks < 11 && was < 46 ? was + 1.5 : 0
}
// ── 큰일 달력 ──
// 어떤 큰일이 언제 오는지는 집마다 다르다. 여덟 해 치를 미리 뽑아 두고, 그때 형편에 안 맞으면 다른 일로 바꾼다.
// 큰 것 사이의 빈 몇 달에 작은 것이 한두 번 온다.
const lastAffairTurn = 104
const spansOf = (e) => (e.spanTurns ||= (e.span || []).map((pair) => pair.map(turnOf)))
// 반이나 학교에 묶인 일은 반이 바뀌거나 졸업하기 전에 끝나야 한다. 조짐이 보이는 한 달과 끝을 기다리는 두어 주도 셈에 넣는다.
const affairSpan = (e) => 1 + Math.ceil(((e.max ?? 28) + (e.within === 'class' && !e.short ? 3 : 0)) / 4)
const wallOf = (e, turn) => (e.within === 'class' ? Math.floor(turn / 12) * 12 + 12 : e.within === 'school' ? [48, 84, 120].find((t) => t > turn) : 999)
const affairMay = (s, id, turn = s.turn) => {
  const e = affairs[id]
  return (
    (e.girl == null || !!e.girl === !!s.family.girl) &&
    s.affairs?.[id] == null &&
    // 물어본 덕분에 터지지 않고 지나간 일
    s.eased?.[id] == null &&
    s.seen[e.open] == null &&
    !!storyOf(e.open) &&
    !affairFull(s, id) &&
    spansOf(e).some(([a, b]) => turn >= a && turn <= b) &&
    (!e.months || e.months.includes(month({ turn }))) &&
    turn + affairSpan(e) <= wallOf(e, turn)
  )
}
// 여덟 해 가운데 그 일을 시작할 수 있는 달이 몇이나 되나. 반이 바뀌기 전에 끝나야 하는 일은 몇 달 안 된다.
const openMonths = (e) =>
  (e.openCount ||= Array.from({ length: lastAffairTurn - START }, (_, n) => START + 1 + n).filter(
    (turn) =>
      spansOf(e).some(([a, b]) => turn >= a && turn <= b) &&
      (!e.months || e.months.includes(month({ turn }))) &&
      turn + affairSpan(e) <= wallOf(e, turn),
  ).length || 1)
// 아이들 사이의 일이 이 게임의 가운데다. 집안일은 그보다 드물게 온다.
const kindWeight = { peer: 1.25, self: 1, school: 1, home: 0.6 }
// 그 일이 올 수 있는 달을 모두 모은다. 이야기책과 시험이 견본 가족의 때를 정할 때 쓴다.
const affairTurns = (s, id) =>
  Array.from({ length: (affairs[id].senior ? 112 : lastAffairTurn) - START }, (_, n) => START + 1 + n).filter((turn) => {
    const z = { ...s, turn, week: 1, ...(affairs[id].senior ? { recommendations: s.recommendations?.length ? s.recommendations : ['용마대'] } : {}), affairs: {}, seen: {}, flags: { phone: true }, family: { ...s.family, girl: affairs[id].girl == null ? s.family?.girl : +affairs[id].girl } }
    try {
      return affairMay(z, id, turn) && (!affairs[id].when || affairs[id].when(z))
    } catch {
      return false
    }
  })
// 큰일의 꼴(engine/forms.js). 이어서 오는 두 일은 되도록 꼴이 다르다.
const formOf = (id) => affairs[id]?.form || 'why'
const sameForm = (a, b) => !!affairs[a] && !!affairs[b] && formOf(a) === formOf(b)
// 아이 성향에 맞는 일은 조금 더 잘 뽑힌다(nature.js).
const affairLean = (s, id) => leanOf(s, affairLeans[id], leanAffair)
// 그달에 올 수 있는 일 가운데 하나를 뽑는다. 앞에 키운 아이가 겪은 일은 덜 오고, 방금 온 갈래가 또 오지 않게 한다.
function affairDraw(s, turn, short, taken, salt, now = false) {
  const met = s.flags.met || [],
    kinds = taken.map((id) => affairs[id]?.kind),
    beside = [s.lastAffair, s.affairPlan?.[1]?.id]
  const list = Object.keys(affairs)
    .filter((id) => !affairs[id].senior && !!affairs[id].short === short && !taken.includes(id) && !affairFull(s, id, taken) && !affairBarred(s, id) && !roughTwice(s, id, turn) && affairMay(s, id, turn) && (!now || (!dormMisses(s, storyOf(affairs[id].open)) && (!affairs[id].when || affairs[id].when(s)))))
    .map((id) => {
      const e = affairs[id],
        same = kinds.filter((k) => k === e.kind).length
      return {
        id,
        // 올 수 있는 달이 짧은 일은 그달에 조금 더 잘 뽑혀야 긴 일과 비슷하게 온다.
        w: affairLean(s, id) * (beside.some((x) => sameForm(id, x)) ? 0.3 : 1) * (typeof e.weight === 'function' ? e.weight(s) : e.weight ?? 1) * limit((affairPull[id] ?? 1) ** 0.5, 0.25, 1.6) * 0.12 ** Math.max(0, ...beside.map((x) => affairKin(id, x) - 0.4)) * (e.girl == null ? 1 : 1.5) * (met.includes(e.open) ? 0.05 : 1) * (kinds.at(-1) === e.kind ? 0.4 : 1) * 0.75 ** same * limit(24 / openMonths(e), 0.4, 4) * (kindWeight[e.kind] ?? 1),
      }
    })
  let at = roll(s, 'affairs/' + salt, 0) * list.reduce((n, x) => n + x.w, 0)
  return (list.find((x) => (at -= x.w) <= 0) || list.at(-1))?.id || ''
}
// 달력은 일마다 제 달을 먼저 고르고 빈자리에 앉히는 식으로 짠다. 앞달부터 채우면 일찍 올 수 있는 일이 늘 첫해에 몰린다.
function planAffairs(s) {
  const chance = (key) => roll(s, 'affairs/' + key, 0),
    met = s.flags.met || [],
    first = Math.max(START + 2, s.turn) + Math.floor(chance('first') * 3),
    plan = []
  // 앞뒤로 비워 두는 달. 고등학교는 조금 촘촘하다.
  const room = (id, turn) => (affairs[id].short ? 1 : 0) + Math.ceil((affairs[id].max ?? 28) / 4) + (turn >= 84 ? 2 : 3) - (affairs[id].short ? 1 : 0),
    order = Object.keys(affairs)
      .filter((id) => !affairs[id].senior && !affairBarred(s, id))
      .map((id) => {
        const e = affairs[id],
          w = (typeof e.weight === 'function' ? e.weight(s) : e.weight ?? 1) * (affairPull[id] ?? 1) * (kindWeight[e.kind] ?? 1) * (e.girl == null ? 1 : 1.3) * (met.includes(e.open) ? 0.06 : 1) * affairLean(s, id)
        // 무게가 클수록 앞자리에 설 때가 많은 제비
        return { id, at: chance('lot/' + id) ** (1 / w) }
      })
      .sort((a, b) => b.at - a.at),
    // 앞에 키운 아이가 겪은 일은 새 일이 모자랄 때만 온다. 거의 다 겪은 집에는 이 말을 쓰지 않는다.
    lived = (id) => met.includes(affairs[id].open),
    spare = order.filter((x) => !lived(x.id)).length >= 12
  const seat = (id) => {
    if (affairFull(s, id, plan.map((p) => p.id))) return false
    const near = (turn) => ({ before: plan.findLast((p) => p.turn <= turn), after: plan.find((p) => p.turn > turn) }),
      spots = Array.from({ length: Math.max(0, lastAffairTurn - first + 1) }, (_, n) => first + n).filter((turn) => {
        if (!affairMay(s, id, turn)) return false
        const { before, after } = near(turn)
        // 바로 앞이나 뒤에 같은 사람, 같은 까닭의 일이 있는 자리에는 앉지 않는다. 두 해 넘게 떨어졌으면 괜찮다.
        if ([before, after].some((p) => p && Math.abs(p.turn - turn) < 24 && affairKin(p.id, id) >= 1)) return false
        // 겪어 본 일은 와도 고등학교에 간 뒤에나 온다.
        if (spare && lived(id) && turn < 84 && spansOf(affairs[id]).some(([, b]) => b >= 84)) return false
        return !(before && turn < before.turn + room(before.id, before.turn)) && !(after && after.turn < turn + room(id, turn))
      })
    if (!spots.length) return false
    const turn = spots[Math.floor(chance('seat/' + id) * spots.length)],
      { before, after } = near(turn)
    // 꼴이 같은 일이 잇달아 오면 다른 자리를 찾는다. 드물게 오는 무거운 일은 횟수를 지키느라 그대로 앉는다.
    if (!(id in affairRare) && [before, after].some((p) => p && sameForm(p.id, id)) && chance('form/' + id) < 0.8) return false
    // 같은 갈래가 잇달아 오는 자리는 셋에 둘을 비워 둔다.
    if ([before, after].some((p) => p && affairs[p.id].kind === affairs[id].kind && Math.abs(p.turn - turn) < 14) && chance('same/' + id) < 0.66) return false
    plan.push({ id, turn })
    plan.sort((a, b) => a.turn - b.turn)
    return true
  }
  // 큰일부터 앉히고 남은 틈에 작은 일이 들어간다.
  const left = { big: 3 + Math.floor(chance('big') * 3), small: 4 + Math.floor(chance('small') * 3) }
  for (const kind of ['big', 'small'])
    for (const again of [false, true])
      for (const { id } of order)
        // 겪어 본 일은 큰 것이든 작은 것이든 둘이 안 될 때만 채운다.
        if (left[kind] && !!affairs[id].short === (kind === 'small') && (spare && lived(id)) === again && !(again && plan.filter((p) => !!affairs[p.id].short === (kind === 'small')).length >= 2) && seat(id)) left[kind]--
  return plan
}
// 같은 일이라도 속사정은 집마다 다르다. 앞에 키운 아이 때와는 되도록 다른 사정이 온다.
const truthMark = (id, key) => '~' + id + ':' + key
function drawTruth(s, id) {
  const list = Object.entries(affairs[id].truths || {}).map(([key, w]) => ({ key, w: w * (s.flags.met?.includes(truthMark(id, key)) ? 0.1 : 1) }))
  let at = roll(s, 'truth/' + id, 0) * list.reduce((n, x) => n + x.w, 0)
  return (list.find((x) => (at -= x.w) <= 0) || list.at(-1))?.key || ''
}
// 지금(또는 막 지나간) 일의 이름. {상대} 처럼 그 일에 나오는 사람의 이름을 정할 때도 쓴다.
// 지난 일을 돌아보는 줄을 읽는 동안에는 affairAside 가 그 일이다.
let affairAside = ''
const affairNow = (s) => affairAside || s.affair?.id || s.omen?.id || s.lastAffair || ''
function besides(id, fn) {
  const was = affairAside
  affairAside = id
  try {
    return fn()
  } finally {
    affairAside = was
  }
}
const truthOf = (s, id = affairNow(s)) => s.truths?.[id] || Object.keys(affairs[id]?.truths || {})[0] || ''
// 큰일 하나에 딸린 이야기들
const pagesOfAffair = (e) => [e.open, e.good, e.bad, e.away, ...(e.beats || []).map((b) => b.id), ...(e.extra || [])].filter(Boolean)
// 이야기 하나가 어느 큰일에 딸렸는지
let affairPages = null
function affairIdOf(id) {
  if (!affairPages) {
    affairPages = new Map()
    for (const [key, e] of Object.entries(affairs))
      for (const x of [...pagesOfAffair(e), ...Object.values(e.later || {}).map((l) => l?.[0])]) if (x) affairPages.set(x, key)
  }
  return affairPages.get(id) || ''
}
// 속사정에 따라 갈리는 보기는 이 집의 사정에 맞는 결과로 바꿔 읽는다.
// miss 가 적힌 보기는 아이가 그 방식을 싫어하면 다른 결과가 된다.
// 아이에게 맡기는 꼴의 일은 맡기느냐 나서느냐에 따라 세기가 다르게 움직인다(forms.js).
const pickNow = (s, e, p) => {
  // 고등학교의 위기에서 앞에 들은 말에 맞게 골랐는지로 갈리는 보기(stories-hx.js 의 forks)
  if (p?.forks) return { ...p, ...p.forks[crux.fits(s, e.id.split('-')[1], e.pick.indexOf(p)) ? 'right' : 'wrong'] }
  const row = p?.by?.[truthOf(s, affairIdOf(e.id))],
    now = row ? { ...p, ...row } : p?.miss && likes(s, p.mark) < 0 ? { ...p, ...p.miss } : p,
    heat = now?.heat ? bigForms.heatOf(s, e, e.pick.indexOf(p), now.heat) : now?.heat
  return heat === now?.heat ? now : { ...now, heat }
}
// 아무 일도 없는 집에 조짐부터 보인다. 조짐이 안 적힌 일은 바로 연다.
function startAffair(s) {
  if (s.sat || finished(s)) return
  if (s.omen) return openAffair(s)
  const rest = weekNo(s) - (s.affairEnd ?? -99),
    ready = (id) => affairMay(s, id) && !dormMisses(s, storyOf(affairs[id].open)) && (!affairs[id].when || affairs[id].when(s)),
    // 고3 봄과 여름의 큰일은 달력에 없다(senior.js). 9월 전에 끝나야 해서 앞일이 끝나고 오래 못 쉰다.
    senior = typeof seniorYear !== 'undefined' && rest >= 5 ? seniorYear.pick(s, ready) : ''
  const long = !senior && rest >= 5 && longDue(s) ? pickLong(s, ready) : ''
  if (!senior && !long && rest < (s.affairRest ?? (early(s) ? 16 : 12))) return
  const plan = (s.affairPlan ||= planAffairs(s))
  while (plan.length && (!affairs[plan[0].id] || s.affairs?.[plan[0].id] != null)) plan.shift()
  // 아이가 많이 지쳤거나 사이가 틀어진 집에는 그 형편에서 나올 일이 먼저 온다.
  let id = senior || long || (s.week === 0 ? Object.keys(affairs).find((k) => affairs[k].urge?.(s) && !affairBarred(s, k) && !roughTwice(s, k) && ready(k) && roll(s, 'urge/' + k) < (s.flags.met?.includes(affairs[k].open) ? 0.06 : 0.4)) || '' : '')
  if (!id) {
    const next = plan[0]
    if (!next || next.turn > s.turn) return
    // 형편이 안 맞으면 두 달까지 기다려 보고, 그래도 안 맞으면 지금 올 수 있는 다른 일로 바꾼다.
    if (ready(next.id) && !roughTwice(s, next.id)) id = next.id
    else if (s.turn - next.turn < 2) return
    else id = affairDraw(s, s.turn, !!affairs[next.id].short, [...Object.keys(s.affairs || {}), ...plan.map((p) => p.id)], 'swap/' + s.turn, true)
    plan.shift()
    if (!id) return
  }
  s.affairPlan = plan.filter((p) => p.id !== id)
  s.lastAffair = id
  ;(s.truths ||= {})[id] = drawTruth(s, id)
  const now = weekNo(s)
  s.omen = { id, shape: affairShape(s, id), from: now, until: now + (affairs[id].signs?.length ? (affairs[id].senior ? 2 : 3) + Math.floor(roll(s, 'omen/' + id, 0) * (affairs[id].senior ? 2 : 3)) : 0), used: [], asked: 0 }
  return openAffair(s)
}
// 조짐이 몇 주 보인 뒤에 일이 터진다. 시험 주나 다른 일이 있는 주는 비켜 간다.
function openAffair(s) {
  const o = s.omen,
    e = affairs[o.id],
    now = weekNo(s)
  if (!e || !storyOf(e.open) || s.affairs?.[o.id] != null) return void (s.omen = null)
  if (now < o.until || s.week > 2 || examWeek(s) === s.week || awayNow(s)) return
  // 물어봤을 때 털어놓은 집 가운데 몇은 일이 커지지 않고 지나간다. 겪은 일이 아니니 affairs 에는 적지 않는다.
  if (o.asked === 2 && e.short && affairFaces[o.id]?.calm && roll(s, 'calm/' + o.id, 0) < 0.4) {
    ;(s.eased ||= {})[o.id] = s.turn
    Object.assign(s, { omen: null, calm: { id: o.id, asked: 2, eased: true }, affairEnd: now, affairRest: 6 })
    return
  }
  if (s.queue.some((q) => q.kind !== 'season' && q.week === s.week && !passesBy(s, q))) return
  if ((e.when && !e.when(s)) || !fits(s, storyOf(e.open)) || (e.senior && now > seniorYear.latest)) {
    // 여덟 주를 기다려도 때가 안 맞으면 별일 아니었던 것으로 지나간다. 조짐을 본 집에는 그 말도 한 줄 해 준다.
    if (now - o.until > 8 || (e.senior && now > seniorYear.latest)) {
      s.omen = null
      if (o.used.length) s.calm = { id: o.id, asked: o.asked }
    }
    return
  }
  const from = e.hint && o.used.length ? { title: tell(s, e.hint), say: o.asked ? askedWord : '그냥 지나쳤다', turn: Math.floor(o.from / 4), sign: true } : undefined
  s.queue.unshift({ kind: 'story', id: e.open, week: s.week, affair: true, ...(from ? { from } : {}) })
  if (s.stops?.length) s.stops[s.stops.length - 1]++
}
const askEase = [0, 5, 12],
  askedWord = '무슨 일 있냐고 물어봤다'
// 조짐이 보인 주에 한 번 물어볼 수 있다. 사이가 좋으면 조금은 말해 주고, 그 덕에 일이 덜 커진 채로 시작한다.
const signNow = (s) => (s.omen && !s.omen.asked && s.omen.used.length && affairs[s.omen.id]?.ask ? affairs[s.omen.id] : null)
function askSign(s) {
  const e = signNow(s)
  if (!e) return null
  const open = e.who === 'child' ? s.신뢰 >= 45 : s.부부 >= 40
  s.omen.asked = open ? 2 : 1
  // 조짐을 보고 물어봐서 들은 말은 까닭을 짐작하는 첫 단서가 된다(affairChoice).
  if (open) s.omen.heard = tell(s, e.ask.open)
  const moved = applyEffects(s, e.who === 'child' ? (open ? '신뢰+2' : '신뢰-1 스트레스+1') : open ? '부부+2' : '부부-1')
  // 여는 이야기가 벌써 줄에 서 있으면 거기 적힌 말도 고친다.
  for (const q of s.queue) if (q.affair && q.from && q.id === e.open) q.from.say = askedWord
  return { text: tell(s, open ? e.ask.open : e.ask.shut), moved, open }
}
// 큰일이 끝나고 다음 일의 조짐이 보이기까지 쉬는 주
const affairRestOf = (s, e) => (e?.short ? 7 : early(s) ? 16 : 12)
// 달이 정해진 이야기(수학여행 준비물)는 한 달까지만 미룬다. 그보다 늦으면 철이 지난 얘기가 된다.
const staleBy = (e, turn) => !!e.at && turn > Math.max(...[e.at].flat().map(turnOf)) + 1
// 달을 열 때 잡아 둔 이야기라도 그사이 큰일이 커졌거나 막 못 막고 끝났으면 다음 달로 미룬다.
function hushQueue(s, now) {
  const shifted = s.queue.filter((q) => q.kind === 'story' && q.id !== now && !q.affair && !q.crisis && storyOf(q.id) && affairHushes(s, storyOf(q.id)))
  if (!shifted.length) return
  s.queue = s.queue.filter((q) => !shifted.includes(q))
  s.due.push(...shifted.filter((q) => !staleBy(storyOf(q.id), s.turn + 1)).map((q) => ({ id: q.id, turn: s.turn + 1, from: q.from })))
}
// ── 큰일이 없는 2학기의 짧은 줄기 ── 글은 story/stories-z2.js 에 있다.
// 초5부터 중2까지, 9월에서 이듬해 1월 사이에 큰일이 하나도 없는 집에 네 걸음짜리 이야기가 하나 온다. 세기도 끝의 좋고 나쁨도 없다.
//   s.yarn  { id, step 다음 걸음, at 마지막으로 고른 주, how [걸음마다 고른 자리], told 앞에서 고른 것 }     s.yarns  { 이름: 끝난 달 }
const yarnKeys = {
  shoes: (s) => s.affairs?.granny == null,
  // 학교에 가는 날이 있어야 한다. 겨울방학 전에 끝나게 10월까지만 연다.
  desk: (s) => month(s) < 11,
  work: () => true,
  meal: () => true,
}
const yarnGaps = [0, 2, 1, 2]
// 고등학교의 위기(hx-)로 멈춘 것도 같이 센다.
const isYarn = (q) => q.kind === 'story' && String(q.id).startsWith('z2-')
// 이 이야기들로 멈춘 만큼 섞어 뽑는 이야기가 덜 온다(calendar.js 의 late).
const yarnOwes = (s) => (s.flags.yarnGave || 0) < Object.keys(s.seen).filter((id) => /^(z2|hx)-/.test(id)).length
// 이달에 잡아 둔 단발 이야기도 온 만큼 자리를 내준다. 소소한 하루는 내주지 않는다. 뒤가 이어지거나 달이 정해진 이야기는 그대로 두고, 내준 이야기는 나중에 다시 뽑힐 수 있다.
// 요 두 주 사이에 고른 일이 있을 때만 비운다. 안 그러면 고를 일이 몇 주씩 빈다.
function giveWay(s) {
  if (!yarnOwes(s) || weekNo(s) - (s.acted ?? -9) > 2) return
  const at = s.queue.findIndex((q) => {
    const e = q.kind === 'story' && !q.from && !q.affair && !q.crisis && !q.play && q.week >= s.week && storyOf(q.id)
    return e && !e.small && !e.must && !e.at && !e.day && !e.big && !e.arc && !e.chain && !e.photo && e.money == null && !isYarn(q) && !/^hx-/.test(q.id) && !passesBy(s, q) && !followsUp(e) && !strand(e.id) && !kinTale(e) && !everyHome.includes(e.id) && !firstTime.includes(e.id) && !e.pick.some((p) => p.next || p.risk?.next || p.high)
  })
  if (at < 0) return
  s.queue.splice(at, 1)
  s.flags.yarnGave = (s.flags.yarnGave || 0) + 1
}
function openTale(s, id, from) {
  s.queue.unshift({ kind: 'story', id, week: s.week, ...(from ? { from } : {}) })
  if (s.stops?.length) s.stops[s.stops.length - 1]++
  s.lastStory = s.turn
  return true
}
// 이번 주에 다른 일이 있거나 시험 주면 다음 주로 미룬다.
const weekTaken = (s) => examWeek(s) === s.week || awayNow(s) || s.queue.some((q) => q.kind !== 'season' && q.week === s.week && !passesBy(s, q))
// 벌어지고 있는 줄기가 있으면 다음 걸음을 줄에 세우고 true 를 준다.
function yarnWeek(s) {
  const y = s.yarn
  if (!y) return false
  if (s.queue.some(isYarn)) return true
  while (y.step <= 4 && s.seen[`z2-${y.id}-${y.step}`] != null) y.step++
  const page = storyOf(`z2-${y.id}-${y.step}`),
    wait = weekNo(s) - y.at - (yarnGaps[y.step - 1] || 0)
  // 여덟 주를 넘게 못 이은 줄기는 접는다. 끝난 줄기는 다시 오지 않는다.
  if (!page || wait > 8 || s.sat) {
    ;(s.yarns ||= {})[y.id] = s.turn
    s.yarn = null
    return false
  }
  if (wait >= 0 && fits(s, page) && !awayNow(s) && examWeek(s) !== s.week && (wait > 2 || !weekTaken(s))) openTale(s, page.id, y.told)
  return true
}
function startYarn(s) {
  const at = s.turn % 12,
    from = s.turn - at + 6
  if (year(s) > 5 || at < 6 || at > 8 || s.yarn || s.sat || typeof storiesZ2 === 'undefined') return false
  // 이 학기에 벌써 큰일이나 줄기를 겪었거나, 1월 안에 큰일이 올 집은 기다린다.
  if ((s.affairEnd ?? -99) >= from * 4 || Object.values(s.yarns || {}).some((t) => t >= from)) return false
  if (s.affairPlan?.some((p) => p.turn > s.turn && p.turn <= from + 4)) return false
  if (s.turn < from + Math.floor(roll(s, 'yarn/when/' + from, 0) * 2) || weekTaken(s)) return false
  const rank = (id) => roll(s, 'yarn/' + id, 0) + (s.flags.met?.includes(`z2-${id}-1`) ? 1 : 0),
    [id] = Object.keys(yarnKeys)
      .filter((id) => s.yarns?.[id] == null && yarnKeys[id](s) && s.seen[`z2-${id}-1`] == null)
      .sort((a, b) => rank(a) - rank(b))
  if (!id || !fits(s, storyOf(`z2-${id}-1`))) return false
  s.yarn = { id, step: 1, at: weekNo(s), how: [], told: null }
  return openTale(s, `z2-${id}-1`)
}
// ── 통장이 오래 마이너스인 집 ──
// 세 달을 넘게 마이너스면 사람 장면이 하나씩 온다. 여덟 달은 띄우고 한 집에 셋까지다. 장면을 본 집이 0원 위로 올라온 달에는 후련한 날이 한 번 온다.
const purseTales = ['z2-red-fee', 'z2-red-mart', 'z2-red-mate']
function purseWeek(s) {
  if (year(s) > 8 || s.sat || s.week > 2 || typeof storiesZ2 === 'undefined' || s.queue.some((q) => isYarn(q) || q.crisis) || weekTaken(s)) return false
  const met = purseTales.filter((id) => s.seen[id] != null),
    last = Math.max(-99, ...met.map((id) => s.seen[id]))
  if (!s.streak.red) return met.length > 0 && s.현금 >= 10 && s.turn > last && s.seen['z2-black'] == null && !dormTerm(s) ? openTale(s, 'z2-black') : false
  // 한도가 차거나 월급날에 싸운 고비가 막 지나간 집에는 돈 얘기를 바로 또 하지 않는다.
  const sore = ['h-broke', 'h-broke-again', 'h-limit', 'h-ring'].some((id) => s.turn - (s.seen[id] ?? -99) < 4)
  if (s.streak.red <= 3 || s.현금 > -30 || s.turn - last < 8 || sore) return false
  // 학원에 다니는 동안에만 오는 장면은 조금 앞에 세운다.
  const rank = (id) => roll(s, 'purse/' + id, 0) * (id === 'z2-red-fee' ? 0.5 : 1)
  const [id] = purseTales
    .filter((id) => !met.includes(id) && fits(s, storyOf(id)) && (id === 'z2-red-mate' ? !on(s, 'moonlight') : !dormTerm(s)))
    .sort((a, b) => rank(a) - rank(b))
  return id ? openTale(s, id) : false
}
// 한 주가 지날 때마다 부른다. 세기를 옮기고, 때가 된 다음 이야기를 줄에 세운다.
function affairWeek(s) {
  if (typeof collegeNights === 'function') collegeNights(s)
  crux.tick(s)
  giveWay(s)
  if (!s.affair) {
    hushQueue(s)
    if (s.nap) return wakeNap(s)
    // 고등학교의 위기가 벌어지는 동안에는 다른 큰일이 끼어들지 않는다(senior.js).
    if (crux.week(s)) return
    // 짧은 줄기가 오는 동안에는 큰일이 끼어들지 않는다.
    if (yarnWeek(s)) return
    // 여는 이야기가 줄에 서 있으면 고를 때까지 기다린다.
    if (s.queue.some((q) => q.affair)) return
    if (!s.omen && (crux.start(s) || crux.hold(s))) return
    startAffair(s)
    if (!s.omen && !s.queue.some((q) => q.affair)) startYarn(s) || purseWeek(s)
    return
  }
  const a = s.affair,
    e = affairOf(s)
  // 대학에 가거나 글이 없어진 일은 접는다.
  if (!e || s.sat) return closeAffair(s, 'gone')
  const now = weekNo(s),
    weeks = now - a.from,
    // 고3 봄과 여름의 큰일은 원서를 내는 9월 전에 끝을 본다(senior.js).
    max = e.senior ? Math.min(e.max ?? 28, seniorYear.close - a.from) : e.max ?? 28,
    // 가운데 이야기를 이만큼 겪으면 끝을 본다.
    most = a.long ? Math.max(5, affairBeatsOf(a.id, a.shape)) : a.shape ? affairBeatsOf(a.id, a.shape) : 99
  const slid = a.heat
  a.heat = limit(a.heat + (e.creep ?? 1) - affairCool[affairHelp(s)] - (typeof gifts === 'undefined' ? 0 : gifts.calm(s)) + bigForms.drift(s))
  a.heat = Math.max(a.heat, longSwell(s, slid))
  a.slid = (a.slid || 0) + a.heat - slid
  a.peak = Math.max(a.peak, a.heat)
  // 학교에 안 가려는 일이 한창이면 한 주에 이틀쯤 빠진다. 결석은 학점과 특성화고 원서가 본다.
  if (a.id === 'skip' && a.heat >= 60 && !isVacation(s) && !schoolOut(s)) s.flags.schoolMiss = (s.flags.schoolMiss || 0) + 2
  hushQueue(s)
  // 끝 이야기를 줄에 세웠으면 고를 때까지 기다린다. 줄에서 사라졌으면 다시 부른다.
  if (s.queue.some((q) => q.affair) || awayNow(s)) return
  // 끝낼 때가 지났으면 같은 주에 다른 일이 있어도 끝부터 본다.
  // 앞 이야기를 한 지 여섯 주가 넘었으면 다음 이야기도 더 미루지 않는다. 저절로 지나가는 작은 일은 바쁜 것으로 치지 않는다.
  const late = weeks >= max || (a.over != null && now - a.over >= 2) || now - a.last >= (a.form === 'clock' ? 2 : e.short ? 3 : 6),
    // 이달에 벌써 세 번 고르는 집에서는 다음 이야기가 한두 주 기다린다.
    busy = monthFull(s) || s.queue.some((q) => q.kind !== 'season' && q.week === s.week && !passesBy(s, q))
  if ((busy && !late) || examWeek(s) === s.week) return
  // 이야기가 올 수 있는 주에만 날을 센다. 시험이나 다른 일로 못 고른 주까지 세면 손도 못 써 보고 늦는다.
  if (a.form === 'clock' && now > a.from) {
    // 학교에서만 벌어지는 장면이 남았으면 여름방학에는 날을 멈추고 개학을 기다린다.
    if (bigForms.waitsSchool(s)) return
    a.days = Math.max(0, a.days - 7)
  }
  const call = (id, mine = true) => {
    if (!storyOf(id) || s.seen[id] != null) return false
    // 저절로 지나갈 이야기는 멈추지 않고 다음 주에 흐르는 줄로 나온다(affairTale). 반쯤 멈춘 것으로 센다.
    if (!mine && talesOn(s) && talePick(s, id) >= 0) {
      a.tale = { id, at: now }
      if (s.stops?.length) s.stops[s.stops.length - 1] += 0.5
      return true
    }
    s.queue.unshift({ kind: 'story', id, week: s.week, affair: true, from: a.told })
    if (s.stops?.length) s.stops[s.stops.length - 1]++
    return true
  }
  if (a.moved) return call(e.away) ? undefined : closeAffair(s, 'moved')
  // 시간과 다투는 일은 한 주에 한 장면씩 오고, 할 일을 다 했거나 날이 다 가면 끝난다.
  if (a.form === 'clock') {
    if (now === a.last) return
    return bigForms.clockWeek(s, call, (how) => {
      // 줄에 남는 세기도 끝과 어긋나지 않게 맞춘다.
      a.heat = how === 'good' ? Math.min(a.heat, 24) : Math.max(a.heat, 62)
      a.peak = Math.max(a.peak, a.heat)
      a.ending = how
      if (!call(e[how])) closeAffair(s, how)
    })
  }
  // 말을 안 들어 줘서 서운한 사람이 찾아오는 날, 아이가 제 힘으로 해 보는 날
  const extra = a.form && now - a.last >= (e.short ? 1 : 2) ? bigForms.due(s) : ''
  if (extra && call(extra)) return void (a.more = (a.more || 0) + 1)
  if (a.tale) {
    // 지나갈 줄이 다른 줄에 밀려 세 주를 못 나왔으면 내가 고른다.
    if (now - a.tale.at < 3) return
    const { id } = a.tale
    a.tale = null
    if (call(id)) return
  }
  // 내가 방금 고른 일 때문에 벌어질 이야기가 남았으면 그것까지는 보고 끝낸다.
  const owed = a.shape !== 'brief' && a.shape !== 'pass' && (a.count || 0) === most && (e.beats || []).findIndex((b, i) => i >= a.step && mineNext(b) && s.seen[b.id] == null && b.if(s, a) && fits(s, storyOf(b.id) || {}))
  if (owed > 0) a.step = owed
  const told = a.step >= (e.beats || []).length || ((a.count || 0) >= most && !(owed > 0)),
    // 이야기를 다 했으면 한 달쯤 지켜보고 맺는다. 아무 일 없이 두 달을 끌지 않는다.
    done = told && now - a.last >= (a.shape === 'brief' ? 2 + Math.floor(roll(s, 'brief/' + a.id, 0) * 2) : e.short ? 2 : 4)
  // 더 할 이야기가 없거나 다 가라앉았으면 정해 둔 때보다 일찍 맺는다.
  // 큰일은 가운데 이야기 둘은 보고 맺는다. 한 번 잘 골라 금세 가라앉아도 한 장면은 더 온다.
  const thin = (a.long && weeks < Math.min(longWeeks, max)) || (!told && !e.short && (a.count || 0) + (a.more || 0) < 2 && weeks < max + 2),
    ending = thin ? '' : weeks < (e.min ?? 8) && !((a.heat <= 4 || done) && weeks >= (a.shape === 'brief' ? 2 : e.short ? 3 : 8)) ? '' : a.heat <= 12 ? 'good' : a.heat >= 92 ? 'bad' : done || weeks >= max ? (a.heat < 46 ? 'good' : 'bad') : ''
  // 반에서 벌어진 일은 방학에 맺지 않는다. 끝 이야기가 다 교실 얘기라서 개학하는 주까지 기다린다.
  if (ending && e.within === 'class' && isVacation(s) && weeks < max + 3) return
  if (ending) {
    a.over ??= now
    if (now - a.last < 2 || busy) if (!late) return
    a.ending = ending
    if (!call(e[ending], a.shape !== 'brief' || !early(s))) closeAffair(s, ending)
    return
  }
  while (e.beats?.[a.step] && !told) {
    if (a.shape) nextBeat(s, a, e)
    const beat = e.beats[a.step]
    if (!beat) return
    if (now - a.last < beat.after) return
    if (a.shape === 'again' && !a.back && napAffair(s, beat.id)) return
    const story = storyOf(beat.id) || {},
      open = (z) => (!beat.if || beat.if(z, a)) && fits(z, story)
    // 방학이라 못 오는 학교 이야기는 버리지 않고 개학할 때까지 기다린다.
    if (!open(s) && (isVacation(s) || schoolOut(s)) && open({ ...s, turn: s.turn + { 7: 2, 8: 1, 1: 2, 2: 1 }[month(s)], week: 1 })) return
    a.step++
    if (open(s) && call(beat.id, a.shape !== 'pass')) return void (a.count = (a.count || 0) + 1)
  }
}
// 내가 앞에서 고른 일 때문에 벌어지는 이야기인가. 깃발이 서 있어야 오는 이야기가 그렇다. 이런 이야기는 먼저 온다.
const mineNext = (b) => /(^|[^!])on\(s, '/.test(String(b.if || ''))
// 앞뒤가 이어지지 않는 일은 적힌 차례만 따르지 않는다. 지금 올 수 있는 것 가운데 요 앞에 온 이야기들과 덜 닮은 것까지 건너뛴다.
// 뒤에 남는 이야기가 모자라지 않을 만큼만 건너뛴다.
function nextBeat(s, a, e) {
  const face = affairFaces[a.id]
  if (face?.row) return
  const rows = e.beats
      .map((b, i) => ({ b, i, story: storyOf(b.id) }))
      .filter(({ b, i, story }) => i >= a.step && story && s.seen[b.id] == null && (!b.if || b.if(s, a)) && fits(s, story)),
    // 다시 온 일은 다시 온 날의 이야기부터 겪는다. 그 전에는 그 이야기를 꺼내지 않는다.
    late = (x) => a.shape === 'again' && face.back.at.includes(x.b.id),
    back = rows.filter(late),
    list = a.shape === 'again' && back.length ? (a.back || a.count ? back : rows.filter((x) => !late(x) && x.i < back[0].i)) : rows,
    need = affairBeatsOf(a.id, a.shape) - (a.count || 0),
    // 끝나는 날의 이야기와도 닮지 않아야 마지막에 또 같은 자리에 앉지 않는다.
    ends = [e.good, e.bad].map((id) => storyOf(id)).filter(Boolean),
    past = (s.recent || []).map((id) => storyOf(id)).filter(Boolean),
    // 닮은 정도만 보면 어느 집이나 같은 장면만 겪는다. 집마다 조금씩 다르게 고른다.
    [best] = list
      .slice(0, Math.max(1, list.length - need + 1))
      .map((x, k) => ({ ...x, n: sum(past.map((y) => +affairTwin(s, x.story, y))) + sum(ends.map((y) => affairTwin(s, x.story, y) * (need < 2 ? 0.8 : 0.3))) + alike(s, x.story) * 0.3 + k * 0.1 + roll(s, 'beat/' + x.b.id, 0) * 0.9 - (mineNext(x.b) ? 3 : 0) }))
      .sort((x, y) => x.n - y.n)
  if (best) a.step = best.i
}
// 자리, 사람, 화제, 보기 가운데 둘이 같으면 방금 본 이야기처럼 읽힌다.
function affairTwin(s, x, y) {
  const marks = (e) => e.pick.map((p) => p.mark).sort().join()
  return +(x.place === y.place) + (castOf(s, x) === castOf(s, y)) + (x.topic === y.topic) + (marks(x) === marks(y)) > 1
}
// 가라앉아서 끝난 줄 아는 몇 달. 그동안은 세기도 이름표도 없고, 다른 큰일도 오지 않는다. 한창 심할 때는 가라앉지 않는다.
function napAffair(s, beat) {
  const a = s.affair,
    { back } = affairFaces[a.id] || {},
    now = weekNo(s)
  if (!back?.at.includes(beat) || !a.count || a.heat >= 58 || (back.if && !back.if(s))) return false
  const until = now + 8 + Math.floor(roll(s, 'nap/' + a.id, 0) * 4) + (affairs[a.id].within ? 0 : 3),
    // 반이 바뀌거나 기숙사에 들어가기 전에 끝까지 볼 수 있을 때만 쉰다.
    wall = Math.min(wallOf(affairs[a.id], s.turn), s.turn < 82 ? 83 : 999)
  if (until + 9 > wall * 4) return false
  s.nap = { ...a, at: now, until }
  s.affair = null
  return true
}
function wakeNap(s) {
  const { at, until, said, ...a } = s.nap,
    now = weekNo(s)
  if (!affairs[a.id] || s.sat) {
    ;(s.affairs ||= {})[a.id] = 'gone'
    s.nap = null
    return
  }
  if (now < until || examWeek(s) === s.week || awayNow(s)) return
  // 학교에서 벌어지는 일은 방학에 다시 오지 않는다.
  if (affairs[a.id].within && (isVacation(s) || schoolOut(s)) && now - until < 9) return
  const heat = limit(a.heat + 6, 36, 58)
  s.nap = null
  s.affair = { ...a, from: a.from + now - at, last: now - 2, heat, peak: Math.max(a.peak, heat), back: true, again: true }
  hushQueue(s)
}
// ── 저절로 지나가는 큰일의 한 장면 ──
// 가벼운 큰일은 가운데를 멈추지 않고 지나간다. 무슨 일이 있었는지 한 줄, 내가 어떻게 했고 무엇이 달라졌는지 한 줄로 흐른다.
// 무엇을 할지는 그동안 내가 자주 고른 방식과 지금 방향을 따르고, 도움이 되는 카드를 들고 있으면 잦아드는 쪽으로 기운다.
// 메뉴에서 작은 일도 직접 고르겠다고 한 집은 여기서도 직접 고른다. 기숙사에 있는 동안에는 집에서 겪는 장면이 없다.
const talesOn = (s) => !dormTerm(s) && (typeof passes !== 'function' || passes())
const taleBars = ['next', 'board', 'mini', 'goal', 'fund', 'magnet', 'deposit', 'hand', 'high', 'transfer']
function talePick(s, id) {
  const e = storyOf(id),
    all = Math.max(4, sum(Object.values(s.style || {})))
  const { picks } = openStory(s, { id })
  // 어느 쪽을 고르느냐로 마음이 크게 달라지는 날은 저절로 지나가지 않고 내가 고른다.
  if (picks.some((p) => !p.why && bigShift(p))) return -1
  // 운이 걸렸거나, 큰돈이 들거나, 시간표나 약속이 바뀌는 보기는 내가 고를 때만 고른다.
  const rows = picks
    .filter((p) => !p.why && !p.risk && !p.rule && taleBars.every((k) => e.pick[p.i][k] == null) && !dearly(p))
    .map((p) => ({
      i: p.i,
      n:
        ((s.style?.[p.mark] || 0) / all) * 3 +
        (dirManner[s.dir]?.[p.mark] || 0) +
        p.like * 0.7 -
        (p.heat || 0) * (affairHelp(s) ? 0.07 : 0.025) +
        roll(s, 'tale/' + id + p.i, 0) * 0.6,
    }))
  return rows.length ? rows.reduce((a, b) => (b.n > a.n ? b : a)).i : -1
}
// 이번 주에 흐를 두 줄. 지나갈 것이 없으면 null.
function affairTale(s) {
  const { tale } = s.affair || {},
    e = tale && storyOf(tale.id)
  if (!e || !talesOn(s) || awayNow(s) || !fits(s, e)) return null
  const item = { kind: 'story', id: e.id, week: s.week, affair: true },
    view = openStory(s, item),
    i = talePick(s, e.id),
    { name } = affairNote(s)
  s.affair.tale = null
  const r = i < 0 ? null : choose(s, item, i, 'me')
  if (!r) return null
  if (typeof meetStory === 'function') meetStory(e.id)
  if (s.affair) s.affair.last = s.affair.line = weekNo(s)
  const first = !s.count.tale
  s.count.tale = (s.count.tale || 0) + 1
  const a = r.affair,
    row = (text, x, more) => ({ act: 'affair', text, out: null, day: null, key: '', place: x.place || 'living', who: x.who || 'child', face: x.face || '', run: 'talk', emote: '', light: x.light || '', moved: [], affair: true, tale: e.id, ...more })
  // 이 일이 어떻게 됐는지. 끝난 날에는 끝났다고 적는다.
  const went = !a
    ? ''
    : a.over === 'good'
      ? `‘${name}’ 일은 여기서 끝났다. 더 커지기 전에 넘겼다.`
      : a.over
        ? `‘${name}’ 일을 막지 못했다. ${affairLeft(s)}`
        : a.now < a.was
          ? `‘${name}’ 일이 조금 잦아들었다.`
          : a.now > a.was
            ? `‘${name}’ 일이 더 심해졌다.`
            : ''
  const why = [
    r.clue && '알게 된 것: ' + r.clue.text,
    // 알게 된 것이 있으면 조금 오르내린 것은 이름표의 칸으로만 본다. 작은 휴대폰에서는 글이 길면 단추가 밀려난다.
    (!r.clue || a?.over) && went,
    r.learned?.text,
  ].filter(Boolean)
  return [
    row(view.text, view, { back: view.title.includes(name) ? view.title : name + '. ' + view.title, tale: '', ...(first ? { why: '가벼운 날은 이렇게 멈추지 않고, 그동안 자주 고른 쪽으로 저절로 골라요. 직접 고르고 싶으면 메뉴에서 ‘작은 일은 저절로 지나가기’를 끄세요.' } : {}) }),
    row(r.then, r, {
      back: r.say,
      did: '내가 한 일: ' + r.say,
      moved: r.moved.toSorted((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 3),
      ...(why.length ? { why: why.join(' '), whyTone: a?.over ? (a.over === 'good' ? 'good' : 'bad') : a && a.now > a.was ? 'bad' : 'good' } : {}),
      ...(r.learned?.nature ? { nature: r.learned.nature } : {}),
    }),
  ]
}
// 이사해서 전학하면 그 학교의 일은 거기서 끝난다. 새 학교 첫 주의 이야기로 맺는다.
function affairMoved(s) {
  const e = affairOf(s)
  // 새 학교에서는 옛 학교의 조짐이 이어지지 않는다.
  if (s.omen && affairs[s.omen.id]?.within) s.omen = null
  if (s.nap && affairs[s.nap.id]?.within) {
    ;(s.affairs ||= {})[s.nap.id] = 'moved'
    s.nap = null
  }
  if (e?.away == null) return
  if (!e.away) {
    s.queue = s.queue.filter((q) => !q.affair)
    return closeAffair(s, 'moved')
  }
  s.affair.moved = true
  s.affair.heat = limit(s.affair.heat - 20)
  s.queue = s.queue.filter((q) => !q.affair)
}
// 2.0 에서 하던 집. 따돌림을 막 겪고 있었으면 이어지는 일로 옮기고, 오래전에 겪은 일은 다시 열지 않는다.
function adoptAffairs(s) {
  s.nearFrom = s.role === 'near' ? s.turn : null
  for (const [id, e] of Object.entries(affairs)) {
    const seen = s.seen?.[e.open]
    if (seen == null) continue
    if (id === 'left' && s.turn - seen < 6 && s.turn < 47) {
      const echo = (s.due || []).find((d) => d.id?.startsWith('a-left-'))?.from
      s.affair = { id, from: seen * 4 + 2, last: weekNo(s) - 1, heat: 55, peak: 55, step: 0, told: echo || { title: tell(s, storyOf(e.open)?.title || e.name), say: '', turn: seen } }
      s.due = (s.due || []).filter((d) => !d.id?.startsWith('a-left-'))
      s.queue = (s.queue || []).filter((q) => !q.id?.startsWith('a-left-'))
    } else s.affairs[id] = 'gone'
  }
}
function closeAffair(s, how) {
  const id = s.affair?.id,
    e = affairs[id]
  // 앨범의 ‘겪은 큰일’에 바로 적는다(lived.js). 화면 없이 셈만 하는 시험에는 이 함수가 없다.
  if (typeof keepLived === 'function') keepLived(s, how)
  s.affair = null
  s.affairEnd = weekNo(s)
  s.affairRest = affairRestOf(s, e)
  ;(s.affairs ||= {})[id] = how
  if (!e || how === 'gone') return
  if (e.parts?.includes(how)) s.flags.parted = s.turn
  // {친구}과/와 얽힌 일이 끝나고 두어 달은 까닭 없이 또 싸웠다는 줄이 나오지 않는다(course.js 의 feedLine).
  if (affairFaces[id]?.with === '단짝') s.palSore = weekNo(s) + 11
  if (how === 'bad') s.scar = { id, from: s.turn, until: s.turn + (e.short ? 4 : 12) }
  if (e.wake?.[how]?.length) s.wake = { id, how, at: weekNo(s) + 2, used: 0 }
  const [next, months] = e.later?.[how] || []
  if (next && storyOf(next)) s.due.push({ turn: s.turn + months, id: next, from: { title: e.name, say: '', turn: s.turn } })
}
// 이야기 하나를 고른 뒤에 부른다. 큰일을 열고, 세기를 옮기고, 끝을 닫는다. 화면이 보여 줄 앞뒤 세기를 돌려준다.
// auto: 멈추지 않고 저절로 지나간 날이다. 뒷이야기가 ‘고른 것’이라고 하지 않게 적어 둔다.
// i 는 고른 보기의 자리다. 자리를 빌려 온 보기(gifts, bold, recall)면 -1 이다.
// 내가 직접 고른 날만 따로 모은다. 큰일이 풀리는 날에 아이가 그 가운데 제일 고마웠던 것을 묻는다(play-home.js).
function keepSay(s, e, title, say, n, auto) {
  if (!auto && say && n) (s.affair.says ||= []).push({ id: e.id, turn: s.turn, title, say, n: Math.round(n), near: e.place })
}
function affairChoice(s, e, r, title, say, auto = false, i = -1) {
  const told = { title, say, turn: s.turn, ...(auto ? { auto } : {}) }
  const id = affairByOpen(e.id)
  if (id && !s.affair && s.affairs?.[id] == null) {
    const omen = s.omen?.id === id ? s.omen : null,
      { shape } = omen || {}
    // 한 번 고르고 끝나는 일은 첫날 잘 대하면 그걸로 거의 잡힌다. 뒤에 더 고를 기회가 없어서 그만큼 크게 친다.
    const heat = limit(affairs[id].heat + (r.heat || 0) - (s.omen?.id === id ? askEase[s.omen.asked] : 0) - (shape === 'brief' && r.heat < 0 ? 4 : 0), 20, 88)
    s.omen = null
    s.lastAffair = id
    if (!(s.truths ||= {})[id]) s.truths[id] = drawTruth(s, id)
    if (typeof meetStory === 'function' && s.truths[id]) meetStory(truthMark(id, s.truths[id]))
    s.affair = { id, from: weekNo(s), last: weekNo(s), heat, first: heat, peak: heat, step: 0, told, ...(shape ? { shape } : {}), ...(omen?.heard ? { clues: [omen.heard], heard: true } : {}), ...(omen?.seen ? { sign: omen.seen } : {}) }
    // 고1과 고2에 처음 온 큰일은 네 달을 넘게 간다.
    if (s.longHigh == null && inHighTwo(s.turn) && isLongAffair(id)) {
      s.longHigh = id
      s.affair.long = true
      if (!shape || shape === 'pass') s.affair.shape = 'deep'
    }
    bigForms.open(s, s.affair, affairs[id])
    bigForms.keepTurn(s.affair, say, r.heat || 0)
    keepSay(s, e, title, say, r.heat, auto)
    const step = bigForms.chose(s, s.affair, e, i)
    // 터진 날의 충격. 앞으로 매주 밀 방향으로 한 걸음 먼저 간다. 무엇을 골랐든 없던 일이 되지는 않는다.
    const blow = Object.entries(affairs[id].push || {})
      .map(([key, n]) => [key, Math.round((n * heat) / 100 / 4)])
      .filter(([, n]) => Math.abs(n) > 1)
    hushQueue(s, e.id)
    const shock = applyEffects(s, blow.map(([key, n]) => key + (n > 0 ? '+' : '') + n).join(' '))
    return { name: tell(s, affairs[id].name), was: null, now: Math.round(heat), aid: tell(s, affairs[id].aid || ''), shock, ...(step ? { step } : {}) }
  }
  const a = s.affair,
    def = affairOf(s)
  if (!def) return null
  if (affairEnds(def).includes(e.id)) {
    const how = e.id === def.good ? 'good' : e.id === def.away ? 'moved' : 'bad'
    const why = bigForms.reason(s, a, how),
      last = bigForms.ended(s, a, how)
    closeAffair(s, how)
    hushQueue(s, e.id)
    return { name: def.name, was: Math.round(a.heat), now: how === 'bad' ? Math.round(a.heat) : 0, over: how, end: Math.round(a.heat), first: Math.round(a.first ?? a.peak), peak: Math.round(a.peak), why, ...(last ? { shock: last.moved, by: last.why } : {}) }
  }
  // 큰일이 벌어진 동안 온 다른 이야기는 이 일의 날도, 서운함도, 다음 장면까지 기다린 주도 건드리지 않는다.
  const step = affairIdOf(e.id) === a.id ? bigForms.chose(s, a, e, i) : null
  if (!r.heat && !step) return null
  const was = Math.round(a.heat)
  a.heat = limit(a.heat + (r.heat || 0))
  bigForms.keepTurn(a, say, r.heat || 0)
  keepSay(s, e, title, say, r.heat, auto)
  a.last = weekNo(s)
  a.told = told
  hushQueue(s, e.id)
  return { name: def.name, was, now: Math.round(a.heat), turn: Math.sign(r.heat || 0), ...(step ? { step } : {}) }
}
// 고른 일로 새로 알게 된 것. 둘을 알면 무슨 일인지 짐작이 간다.
function affairClue(s, clue) {
  const text = clue && s.affair ? tell(s, typeof clue === 'object' ? clue[truthOf(s)] : clue) : ''
  if (!text || (s.affair.clues ||= []).includes(text)) return null
  s.affair.clues.push(text)
  const known = !s.affair.known && s.affair.clues.length > 1
  if (known) s.affair.known = true
  // 까닭을 찾는 꼴에서만 책갈피 칸을 센다.
  const digs = (s.affair.form || 'why') === 'why'
  return { text, known: known && digs, n: digs ? Math.min(2, s.affair.clues.length) : 0 }
}
// 이 집에서 이 보기를 고르면 새로 알게 되는 것이 있나. p 는 속사정에 맞춰 읽은 보기(pickNow)다.
const cluesUs = (s, e, p) => {
  const text = p.clue && (typeof p.clue === 'object' ? p.clue[truthOf(s, affairIdOf(e.id))] : p.clue)
  return !!text && !(s.affair?.clues || []).includes(tell(s, text))
}
// 알아보는 보기가 둘은 있어야 속사정을 짐작할 수 있다.
const digsIn = (p) => !!p.clue || Object.values(p.by || {}).some((r) => r.clue)
const affairDigs = (id) => [affairs[id].open, ...(affairs[id].beats || []).map((b) => b.id)].reduce((n, x) => n + (storyOf(x)?.pick || []).some(digsIn), 0) > 1
// 학교, 병원, 상담 전화처럼 도와주는 곳에 알리는 보기(이야기: [보기 자리]). 이런 일은 찍게 하지 않는다.
const safePicks = {
  'a-left-out': [0, 1], 'a-left-wait': [0], 'a-left-teacher': [0], 'w-left-party': [0], 'w-left-again': [0],
  'w-accused-room': [1], 'w-sick': [1], 'w-skip-wee': [2], 'w-skip-couple': [2], 'w-debt-pay': [1],
  'w-bet-list': [1], 'w-bet-police': [2], 'w-bet-mom': [2], 'w-boss-bruise': [1], 'w-scam-rest': [1], 'w-voice-mate': [1],
}
// 큰일의 이야기에서 고르기 전에 보여 줄 것: 까닭을 몇 가지나 알았나(have, 둘이면 다 안다), 전에 본 것 한 줄(seen).
// 이 일이 커질지 잦아들지는 까닭을 알아야 보인다. 정답이 적힌 보기를 누르기만 하면 넘어가는 일이 되면 안 된다.
function affairDig(s, e) {
  // 까닭을 찾는 꼴이 아니면 까닭 칸이 없다.
  if (!/^(why)?$/.test(bigForms.at(s, e.id))) return null
  const id = affairIdOf(e.id),
    open = !s.affair && affairs[id]?.open === e.id,
    a = open ? { clues: s.omen?.id === id && s.omen.heard ? [s.omen.heard] : [], heard: true, sign: s.omen?.id === id ? s.omen.seen : '' } : s.affair
  if (!id || !a || (!open && a.id !== id) || !e.pick.some((p) => p.heat || Object.values(p.by || {}).some((r) => r.heat))) return null
  const clues = a.clues || []
  return { have: Math.min(2, clues.length), known: !!a.known, seen: clues.at(-1) || a.sign || '', from: clues.length ? (a.heard && clues.length < 2 ? 'ask' : 'clue') : 'sign' }
}
// 못 막은 일이 무엇을 언제까지 남기는지 사람 말로 적는다. scar 의 앞 문장이 남는 일이다.
function affairLeft(s) {
  const e = scarOf(s),
    [name, tip] = e?.scar || []
  if (!e) return ''
  const till = Math.max(1, s.scar.until - s.turn),
    what = tip ? besides(s.scar.id, () => tell(s, tip.match(/^.*?요\.|^.*$/)[0])) : ''
  const long = till > 10 ? '1년' : monthsWord(till)
  return what ? `${what} ${long}쯤 갈 수 있어요.` : `앞으로 ${long}쯤은 ‘${tell(s, name || e.name)}’ 때문에 신경 쓸 일이 생겨요.`
}
// 흐르는 화면과 가족 판에 붙는 이름표
const heatWords = { hot: '지금이 제일 힘들어요', mid: '아직 안 끝났어요', ease: '조금씩 잦아들어요' }
function affairNote(s, flowing = false) {
  const e = affairOf(s)
  if (!e) return null
  const phase = affairPhase(s)
  return {
    id: s.affair.id,
    name: tell(s, e.name),
    who: e.who,
    heat: Math.round(s.affair.heat),
    // 흐르는 동안에는 벌써 한 주를 셈한 뒤다. 화면에 보이는 주는 그 앞 주다.
    // 셈한 주의 글을 다 읽기 전에 껐다 켜도(unsaid) 같은 주다.
    weeks: Math.max(1, weekNo(s) - s.affair.from + (flowing || s.unsaid ? 0 : 1)),
    phase,
    word: heatWords[phase],
    aid: tell(s, e.aid || ''),
    help: e.help || {},
    helped: affairHelp(s) > 0,
    clues: s.affair.clues || [],
    known: !!s.affair.known,
    // 속사정이 여럿인 일. 알아볼 것이 남아 있다.
    deep: !s.affair.form || s.affair.form === 'why' ? affairDigs(s.affair.id) : false,
    look: bigForms.look(s),
  }
}
function affairSays(s, who) {
  const e = affairOf(s)
  if (!e || who !== (e.who === 'couple' ? ['me', 'partner'][s.week % 2] : e.who)) return ''
  const list = e.say?.[affairPhase(s)] || []
  return list.length ? tell(s, list[Math.floor(roll(s, 'affair/say') * list.length)]) : ''
}

// ── 내리막 ──
// key 가 edge 아래로 내려가면 시작한다. 챙기지 않으면 한 주에 drop 씩 내려가고, 깊을수록 빨라진다.
// role · dir 을 고르고 있거나, 고른 일로 그 수치가 크게 오르면(그 뒤 여섯 주) 멈춘다. safe 를 넘으면 끝난다.
// 한 줄마다 t 는 벌어진 일, why 는 그 밑에 붙는 내레이션이다. {값}은 지금 수치다.
const slideDeep = { couple: 30, bond: 28, will: 22 }
const slideHeld = (s, id) =>
  !!slides[id].role?.includes(s.role) || !!slides[id].dir?.includes(s.dir) || (s.slides?.[id]?.care ?? -1) >= weekNo(s)
const slideByKey = { 부부: 'couple', 신뢰: 'bond', 열정: 'will' }
// 부부 사이가 바닥(30 아래)에 있은 지 몇 주인가. 큰 싸움과 별거가 이 수를 본다.
const coldWeeks = (s) => (s.slides?.couple?.coldAt != null ? weekNo(s) - s.slides.couple.coldAt : 0)
// 내리막인 수치는 제자리로 돌아가지 않고 매주 내려간다. 챙기는 동안에는 더디게라도 꼭 오르고, 한꺼번에 낫지는 않는다.
function slideAim(s, key, aim, speed) {
  const id = slideByKey[key],
    e = slides[id]
  if (!s.slides?.[id] || (e.if && !e.if(s))) return aim
  // 카드만 고른 집보다 그 사이에도 챙긴 집이 더 빨리 오른다.
  const now = s[key],
    more = key === '부부' && justRaised(s, key) ? 0.4 : 0,
    [least, most] = (e.rise || [0.35, 1]).map((n) => n + more)
  if (e.role?.includes(s.role) || e.dir?.includes(s.dir)) return limit(aim, now + least / speed, now + most / speed)
  if (slideHeld(s, id)) return limit(aim, now, now + most / speed)
  // 바닥에 닿으면 더 잃을 것이 없다.
  if (now <= 14) return now
  return Math.min(aim, now - (e.drop + (now < slideDeep[id] ? 0.25 : 0)) / speed)
}
// 고른 일로 그 수치가 꽤 올랐으면 여섯 주는 멈춘다.
function slideCare(s, moved) {
  for (const [key, n] of moved) {
    // 요즘 이 수치를 올린 일이 있었나(course.js 의 letGo)
    if (n > 0 && holdRate[key]) (s.touch ||= {})[key] = weekNo(s)
    const st = s.slides?.[slideByKey[key]]
    if (st && n >= 5) st.care = weekNo(s) + 6
  }
}
// 아직 안 나온 줄 하나. 집마다 차례가 다르다. 이 집 형편에 맞춰 쓴 줄을 먼저 꺼내고, 요즘 나온 물건이 또 나오는 줄은 미룬다. 다 썼으면 null.
function unseenRow(s, key, rows, told) {
  const [best] = rows
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => !told.includes(i) && (!r.if || r.if(s)) && !(key.startsWith('slide/') && amiss(s, String(r.t))))
    .map((x) => ({ ...x, score: roll(s, key + x.i, 0) + (x.r.if ? 0.3 : 0) - (staleStuff(s, stuffIn(x.r.t)) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
  if (!best) return null
  told.push(best.i)
  noteStuff(s, stuffIn(best.r.t))
  return best.r
}
// 오랜만에 나온 친구는 누구인지 붙이고, 이름이 나온 달을 적는다(klass.js).
const friendly = (s, t) => {
  if (typeof klass === 'undefined') return tell(s, t)
  const text = tell(s, klass.again(s, t))
  klass.spoke(s, text)
  return text
}
const sceneLine = (s, act, r, more) => ({
  act,
  text: friendly(s, r.t),
  out: null,
  day: null,
  key: '',
  place: (s.area === 5 && seaside[r.place]) || r.place || 'living',
  who: r.who || 'child',
  face: r.face || '',
  run: r.run || 'walk',
  emote: r.emote || '',
  light: r.light || '',
  moved: r.fx ? applyEffects(s, r.fx) : [],
  ...more,
})
// 카드를 골라 멈췄는지(hold), 얼마 전 이야기 덕에 잠깐 멈췄는지(free)에 따라 할 말이 다르다.
const slideWay = (s, id, kind) => (kind === 'hold' && !slideCard(s, id) ? 'free' : kind)
// 내레이션을 고르고 수를 채운다. 월말 셈이 끝난 뒤 같은 차례로 한 번 더 부른다.
// 첫 번째는 까닭과 할 일을 다 적고, 두 번째는 줄이고, 그 뒤로는 숫자만 보인다. 깊은 바닥의 경고와 따로 사는 동안의 말은 드물어서 늘 다 적는다.
function slideSaid(s, { id, kind, n, was, way = slideWay(s, id, kind) }) {
  const e = slides[id],
    why = e[way + 'Why'],
    list = [typeof why === 'function' ? why(s) : why].flat(),
    now = Math.round(s[e.key])
  return { why: tell(s, list[e.brief[way] ? n - 1 : 0] ?? [e.brief[way]].flat()[n % [e.brief[way]].flat().length], { 값: now, 앞값: was, 남은: Math.max(1, e.safe - now) }) }
}
// 월말 셈으로 수가 달라졌으면 글의 수도 맞춘다. 그 셈으로 도로 올랐으면 더 멀어졌다는 말은 지운다.
function slideSettle(s, line) {
  const { id, key, kind, was } = line.slide,
    now = Math.round(s[key])
  // 지운 말은 안 한 말이다. 다음에는 그 전에 적은 수에서 이어 간다.
  const drop = kind === 'more' && now >= was
  if (s.slides?.[id]) s.slides[id].said = drop ? was : now
  if (drop) Object.assign(line, { why: '', slide: null })
  else Object.assign(line, slideSaid(s, line.slide))
}
// 내리막이 시작되고, 깊어지고, 멈추고, 끝난 주에 한 줄씩. 사이에는 정말로 더 내려갔을 때만 말한다.
// 같은 줄은 한 판에 한 번만 나온다. 쓸 줄이 없으면 text 없이 내레이션만 돌려주고, weekLines 가 그 주의 다른 줄 밑에 붙인다.
function slideLine(s) {
  if (s.turn < START + 2) return null
  for (const [id, e] of Object.entries(slides)) {
    const now = Math.round(s[e.key]),
      week = weekNo(s)
    let st = s.slides?.[id]
    const tale = (kind, tone) => {
      const shelf = kind === 'held' ? 'start' : kind,
        way = slideWay(s, id, kind),
        mark = 'slide/' + id + (way === 'held' ? 'start' : way),
        n = (s.count[mark] = (s.count[mark] || 0) + 1),
        r = unseenRow(s, 'slide/' + id + shelf, e[shelf], ((s.slideUsed ||= {})[id + shelf] ||= [])),
        was = st?.said ?? now
      if (st) Object.assign(st, { told: week, said: now })
      s.whyAt = week
      const slide = { id, key: e.key, kind, way, n, was },
        said = { ...slideSaid(s, slide), whyTone: tone, slide }
      return r ? sceneLine(s, 'slide', r, said) : said
    }
    // 아이가 집에 없는 주에는 아이 얘기를 하지 않는다.
    if (id !== 'couple' && awayNow(s)) continue
    if (e.if && !e.if(s)) {
      // 따로 사는 동안에도 사이는 움직인다. 두 달에 한 번쯤 그 얘기를 한다.
      if (id === 'couple' && on(s, 'separate') && e.apart && st && week - (st.told ?? st.from) >= 8 && st.said - now >= 2) return tale('apart', 'bad')
      continue
    }
    const held = slideHeld(s, id)
    if (!st) {
      if (now >= e.edge) continue
      st = (s.slides ||= {})[id] = { from: week, held }
      return tale(held && e.heldWhy ? 'held' : 'start', held ? 'good' : 'bad')
    }
    if (s[e.key] >= e.safe) {
      const line = tale('over', 'good')
      delete s.slides[id]
      return line
    }
    if (now < slideDeep[id]) st.coldAt ??= week
    else delete st.coldAt
    const quiet = week - (st.told ?? st.from)
    // 한 주 만에 말을 뒤집지 않는다.
    if (held && !st.held && quiet >= 3) {
      st.held = true
      return tale('hold', 'good')
    }
    if (!held) st.held = false
    if (held) continue
    if (st.coldAt != null && !st.deep && quiet >= 2) {
      st.deep = true
      return tale('deep', 'bad')
    }
    if (week - (s.whyAt ?? -9) < 3) continue
    if (now <= 15 ? e.low && week - (st.lowAt ?? -99) >= 44 : false) {
      st.lowAt = week
      return tale('low', 'bad')
    }
    // 지난번에 말한 것보다 정말로 내려갔을 때만 더 멀어졌다고 한다. 오래 끌수록, 빨리 지나가는 초등과 중학교에서는 더 뜸하게 말한다.
    if (now > 15 && quiet >= (week - st.from > 48 ? 14 : 8) * (early(s) ? 1.5 : 1) && (st.said ?? now) - now >= 2) return tale('more', 'bad')
  }
  return null
}
// 중학생이 된 뒤로 일 년 넘게 곁에만 있으면 아이가 갑갑해한다. 여덟 달에 한 번 그 얘기를 한다.
function clingLine(s) {
  if (typeof clingLines === 'undefined' || clingMonths(s) < 12 || weekNo(s) - (s.clingAt ?? -99) < 32 || awayNow(s) || affairHeavy(s)) return null
  const r = unseenRow(s, 'cling', clingLines, (s.clingUsed ||= [])),
    why = clingWhy[(s.count.cling = (s.count.cling || 0) + 1) - 1]
  s.clingAt = weekNo(s)
  if (!r) return null
  if (why) s.whyAt = weekNo(s)
  return sceneLine(s, 'cling', r, why ? { why: tell(s, why), whyTone: 'bad' } : {})
}
// 가족 판이 하트 옆에 붙이는 표시: 'down' 내려가는 중, 'held' 멈춘 중
const slideMark = (s, key) => {
  const id = slideByKey[key]
  return s.slides?.[id] && !(slides[id].if && !slides[id].if(s)) ? (slideHeld(s, id) ? 'held' : 'down') : ''
}

// 지금 이 집이 챙겨야 할 것. 벌어진 큰일, 내리막, 힘든 철 순서로 많아야 둘. 계절 화면과 냉장고 쪽지가 읽는다.
function troublesOf(s) {
  const list = [],
    a = affairNote(s),
    c = !a && typeof crux !== 'undefined' && crux.trouble(s)
  if (c) list.push(c)
  if (a) list.push({ ...a, kind: 'affair', tip: a.aid, state: 'on', fresh: a.weeks < 5 })
  const scar = !a && scarOf(s)
  if (scar?.scar) {
    const [name, tip] = besides(s.scar.id, () => scar.scar.map((x) => tell(s, x)))
    list.push({ id: s.scar.id, kind: 'scar', who: scar.who, name, aid: tip, tip, state: 'on', help: scar.help || {} })
  }
  for (const id of ['couple', 'bond', 'will'])
    if (s.slides?.[id] && !(slides[id].if && !slides[id].if(s))) {
      const [name, aid, tip, who] = slideTalk[id].map((t) => tell(s, t))
      list.push({ id, kind: 'slide', who, name, aid, tip, state: 'on', help: { role: slides[id].role || [], dir: slides[id].dir || [] } })
    }
  const spell = spellNote(s)
  if (spell?.state === 'on') list.push({ ...spell, kind: 'spell' })
  return list.slice(0, 2)
}

// ── 처음 선을 넘은 수치 ──
// 흐르는 줄 밑에 내레이션으로 한 번 알려 준다. 한 해 반이 지나면 짧게 한 번 더 알려 주고, 그 뒤로는 가족 판의 숫자로만 본다.
function edgeNote(s) {
  if (s.turn < START + 2 || weekNo(s) - (s.whyAt ?? -9) < 2) return null
  for (const [key, past, text, again, tone = 'bad'] of edgeNotes)
    if (past(s) && s.turn - (s.flags['edge_' + key] ?? -99) >= 18 && !(s.count['edge/' + key] > 0)) {
      const first = s.flags['edge_' + key] == null
      if (!first) s.count['edge/' + key] = 1
      s.flags['edge_' + key] = s.turn
      s.whyAt = weekNo(s)
      // 기숙사에 사는 아이는 빠질 학원도 잠글 방문도 없다.
      const line = first ? text : again
      return { why: tell(s, highs[highKind(s)].dorm ? line.replace('이러다 학원을 빠지거나 방문을 잠글 수 있으니', '이러다 의욕까지 같이 떨어지니') : line), whyTone: tone }
    }
  return null
}

// ── 그 뒤 ──
// afterBook[이야기 id] = 보기마다 한 줄(없으면 null). w 는 몇 주 뒤인지(기본 두세 주), slip 은 일이 틀어졌을 때의 줄이다.
// by: 내가 멈춰서 고른 것이 아니라 저절로 지나간 일이다. 그런 일을 두고 ‘고른 것’이라고 하지 않는다.
function afterChoice(s, e, i, slipped, title, by = false) {
  const row = afterBook[e.id]?.[i],
    r = slipped ? row?.slip : row
  // 되풀이해 오는 고비는 뒷이야기까지 되풀이하지 않는다.
  if (!r || s.count['after/' + e.id + i]) return
  ;(s.after ||= []).push({ id: e.id, i, slipped: slipped || undefined, at: weekNo(s) + (r.w || 2 + Math.floor(roll(s, 'after/' + e.id) * 2)), from: weekNo(s), title, ...(by && { by }) })
}
const agoWords = (weeks) =>
  weeks < 2 ? '지난주' : weeks < 4 ? weeks + '주 전' : weeks < 7 ? '한 달 전' : weeks < 10 ? '두 달 전' : weeks < 15 ? '세 달 전' : '얼마 전'
// only 를 주면 그 줄만 본다. 이번 계절에만 고른 카드의 줄(only-)은 그 계절 안에 흘러야 해서 앞자리에서 먼저 묻는다.
function afterLine(s, only = null) {
  if (!s.after?.length) return null
  const now = weekNo(s)
  // 한 달 넘게 밀린 줄은 버린다. 철이 바뀌면 거짓말이 된다.
  // 철을 안 타는 줄(backthen.js)은 keep 에 적은 주만큼 더 기다린다.
  s.after = s.after.filter((x) => now - x.at < (x.keep || 5))
  const heavy = s.hush > 0 || affairLow(s)
  for (const x of s.after) {
    if (x.at > now || (only && !only(x))) continue
    const row = afterBook[x.id]?.[x.i],
      r = x.slipped ? row?.slip : row
    if (!r || (r.if && !r.if(s)) || (heavy && sunny(r)) || amiss(s, String(r.t))) continue
    if (on(s, 'separate') && /\{(짝|다른부모)\}|셋이|셋 다|둘 다|세 식구/.test(r.t)) continue
    if (on(s, 'hired') && !x.id.startsWith('g-work-') && collegeTalk.test(r.t)) continue
    s.after.splice(s.after.indexOf(x), 1)
    s.count['after/' + x.id + x.i] = 1
    // 몇 달을 건너 돌아오는 줄(교복)은 그때를 적어 둔 대로 부른다.
    const ago = x.ago || agoWords(now - x.from)
    return sceneLine(s, 'after', r, { back: ago + ', ' + x.title, ago, by: x.by, pick: tell(s, storyOf(x.id)?.pick?.[x.i]?.say || '') })
  }
  return null
}
// 큰일이 벌어지는 동안의 흐르는 한 줄. 두 주를 넘겨 잠잠하지 않게 한다.
// 일이 터지기 전에 흐르는 조짐. 두 주에 하나쯤, 까닭은 말하지 않는다.
const calmLines = {
  child: ['요 몇 주 {아이}이/가 이상해 보여서 눈여겨봤는데 별일은 없었다. {아이}은/는 저녁마다 밥도 잘 먹고 잘 떠든다.', '{아이}한테 무슨 일이 있나 싶어 신경이 쓰였는데, 이번 주에는 평소처럼 잘 웃고 잘 잔다. 이제 마음이 좀 놓인다.'],
  me: ['요 몇 주 신경 쓰이던 일은 별일 없이 지나갔다. 괜히 잠만 설친 것 같다.'],
  couple: ['{짝}한테 무슨 일이 있나 싶었는데 이번 주에는 평소하고 똑같다. 따로 묻지는 않았다.'],
  // 어른이 겪는 큰일은 조짐이 저마다 달라서 무슨 걱정이었는지 이름을 대 준다.
  sick: ['한동안 저녁만 먹으면 쓰리던 속이 요즘은 괜찮다. 밤에 커피를 끊어서 그런가 보다. 짬뽕도 다시 한 그릇을 다 먹었다.'],
  moms: ['조용하던 학부모 모임 방에 글이 다시 올라온다. {이웃} 엄마도 마트에서 먼저 인사를 했다. 나 혼자 괜히 신경을 쓴 것 같다.'],
  hakwon: ['선생님이 자꾸 바뀌던 {아이} 학원에 새 선생님이 와서 이제 자리를 잡았다. 문을 닫으려나 하고 괜히 걱정했다.'],
  voice: ['모르는 번호로 자꾸 오던 전화가 요즘은 뚝 끊겼다. 정말 광고 전화였나 보다. 그동안 벨만 울리면 괜히 놀랐다.'],
  granny: ['같은 걸 자꾸 물으시던 할머니가 요즘은 안 그러신다. 지난달 일도 나보다 잘 기억하신다. 그래도 전화는 전보다 자주 드린다.'],
  floor: ['밤에 바닥 밑에서 나던 똑똑 소리가 요즘은 안 난다. 아랫집에서도 별말이 없다. 우리 집 때문은 아니었나 보다.'],
  susi: ['원서 얘기만 나오면 일어나던 {아이}이/가 요즘은 앉아서 끝까지 듣는다. 어디를 쓸지는 아직 말을 안 하는데 귀는 열려 있는 것 같다.'],
  rival: ['{아이}이/가 {친구}이랑/랑 다시 같이 다닌다. 추천 때문에 서먹해지나 했는데 별일은 없었다. 오늘은 둘이 우리 집에서 라면을 끓여 먹었다.'],
  fee: ['회사 얘기를 안 하던 {짝}이/가 오늘은 부장 흉을 봤다. 회사에서 사람을 줄인다는 말은 없던 일이 됐다고 한다.'],
  debt: ['돈 얘기만 나오면 말을 돌리던 {짝}이/가 오늘은 카드 명세서를 먼저 펴 놓고 같이 보자고 했다. 별일은 없었던 모양이다.'],
}
function signLine(s) {
  // 조짐만 보이고 아무 일도 안 일어난 집. 걱정하던 것이 어떻게 됐는지는 알려 준다.
  if (s.calm) {
    const { id, asked, eased } = s.calm,
      rows = eased ? [affairFaces[id].calm] : calmLines[id] || calmLines[affairs[id]?.who] || calmLines.child
    s.calm = null
    if (affairs[id]?.who !== 'couple' || !on(s, 'separate')) return sceneLine(s, 'sign', { t: rows[(s.seed + (asked ? 1 : 0)) % rows.length], place: 'living', who: affairs[id]?.who === 'child' ? 'child' : 'me', face: 'home', run: 'rest' })
  }
  const o = s.omen,
    rows = affairs[o?.id]?.signs
  if (!rows || awayNow(s)) return null
  const now = weekNo(s)
  if (now - (o.line ?? -9) < 2) return null
  // 계절 끝에 이어질 장면으로 벌써 본 줄은 다시 안 나온다.
  const shown = typeof tease === 'undefined' ? [] : tease.used(s, o.id)
  const [best] = rows
    .map((r, i) => ({ r, i, at: roll(s, 'sign/' + o.id + i, 0) }))
    .filter(({ r, i }) => !o.used.includes(i) && !shown.includes(i) && (!r.if || r.if(s)) && !(on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t)))
    .sort((a, b) => !!b.r.first - !!a.r.first || a.at - b.at)
  if (!best) return null
  o.used.push(best.i)
  o.line = now
  const line = sceneLine(s, 'sign', best.r, { sign: true })
  // 일이 터진 날 고르는 화면에 도로 떠오른다.
  o.seen = line.text
  return line
}
function affairLine(s) {
  const e = affairOf(s),
    a = s.affair,
    now = weekNo(s)
  // 가라앉은 줄 알았던 일이 잠잠해진 날과 다시 온 날에 한 줄씩
  const turn = s.nap ? !s.nap.said && 'rest' : a?.again && 'again',
    word = turn && affairFaces[(s.nap || a).id]?.back?.[turn]
  if (word) {
    if (s.nap) s.nap.said = true
    else (a.again = false), (a.line = now)
    const { who } = affairs[(s.nap || a).id]
    return sceneLine(s, 'affair', { t: word, place: turn === 'rest' ? 'living' : 'kitchenNight', who: who === 'child' ? 'child' : 'me', face: turn === 'rest' ? 'home' : 'uneasy', run: turn === 'rest' ? 'rest' : 'talk' }, { affair: true })
  }
  if (!e) return s.nap ? null : (typeof crux !== 'undefined' && !s.omen && crux.line(s)) || signLine(s)
  if (now - (a.line ?? a.from - 1) < 2 && roll(s, 'affair/line/' + s.week) > 0.5) return null
  const phase = affairPhase(s),
    // 다른 큰일이 남긴 자리와 어긋나는 줄은 뺀다. 인사만 하게 된 이웃이 다정하게 말을 걸지 않는다.
    mutes = affairMutes(s, a.id)
  const pool = (e.lines || [])
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !mutes.some((m) => m.test(String(r.t))))
    .filter(({ r }) => a.id === 'skip' || !amiss(s, String(r.t)))
    .filter(({ r, i }) => (r.when || 'mid') === phase && !(a.used || []).includes(i) && !(s.affairSaid || []).includes(feedMark({ act: a.id, t: r.t })) && (!r.if || r.if(s)))
    .filter(({ r }) => !(on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t)))
  if (!pool.length) return null
  const { r, i } = pool[Math.floor(roll(s, 'affair/pick/' + s.week) * pool.length)]
  ;(a.used ||= []).push(i)
  // 같은 큰일이 몇 해 뒤에 또 와도 한 번 본 줄은 다시 안 나온다.
  ;(s.affairSaid ||= []).push(feedMark({ act: a.id, t: r.t }))
  a.line = now
  const first = !a.why
  a.why = true
  if (first && e.why) s.whyAt = now
  return sceneLine(s, 'affair', r, { affair: true, ...(first && e.why ? { why: tell(s, e.why), whyTone: 'bad' } : {}) })
}

// 끝난 큰일은 세 달 동안 서너 주에 한 번씩 되돌아온다. 다 끝난 줄 알았는데 급식실에서 다시 생각나는 식이다.
function wakeLine(s) {
  const w = s.wake,
    rows = affairs[w?.id]?.wake?.[w?.how]
  if (!rows) return null
  const now = weekNo(s)
  if (now < w.at || awayNow(s)) return null
  while (w.used < rows.length) {
    const r = rows[w.used++]
    if ((r.if && !r.if(s)) || (on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t))) continue
    w.at = now + 3 + Math.floor(roll(s, 'wake/' + w.used) * 2)
    return besides(w.id, () => sceneLine(s, 'wake', r, { affair: true }))
  }
  s.wake = null
  return null
}
// {친구}과/와 얽힌 큰일을 겪는 동안과 그 뒤 두어 달. 이때는 까닭 없이 또 싸웠다는 흐르는 줄이 거짓말이 된다.
const palSoreNow = (s) => affairFaces[(s.affair || s.nap || s.omen)?.id]?.with === '단짝' || weekNo(s) < (s.palSore ?? -1)
// 계절 화면, 여름 사진, 가을 무대 신청서가 지금 벌어진 큰일을 모른 척하지 않게 한다.
const affairTalk = (s, where) => {
  const e = affairOf(s)
  if (!e) return ''
  const text = where === 'season' ? e.season?.[affairPhase(s)] : s.affair.heat >= 30 ? e[where] : ''
  // 여름과 가을에 똑같은 글이 나오지 않게 계절마다 번갈아 꺼낸다.
  return text ? tell(s, Array.isArray(text) ? text[(Math.floor(s.turn / 3) + s.seed) % text.length] : text) : ''
}

// ── 고른 일의 무게 ──
// 이야기에 적힌 마음과 사이의 수치는 이만큼 크게 움직인다. 잃는 쪽이 얻는 쪽보다 크다. 돈과 과목 실력은 적힌 그대로다.
// 사이를 잃는 것이 가장 무겁다. 아이 몸과 마음은 매주 셈에서도 움직이므로 조금 덜 싣는다.
const weightOf = { gain: 1.4, loss: 1.75, body: 1.5, heat: 1.6 }
const mindKeys = ['스트레스', '열정', '피로', '집중', '성실', '자율']
const heartKeys = new Set(['신뢰', '다른신뢰', '부부', '스트레스', '열정', '친구', '체력', '배우자', '예민', '피로', '집중', '성실', '자율'])
function heavier(text, by = 1) {
  return readEffects(text)
    .map(([key, n]) => {
      if (!heartKeys.has(key) || !n) return key + (n < 0 ? n : '+' + n)
      const bad = badWhenHigh.includes(key) ? n > 0 : n < 0,
        real = Math.sign(n) * Math.max(1, Math.round(Math.abs(n) * by * (!bad ? weightOf.gain : mindKeys.includes(key) ? weightOf.body : weightOf.loss)))
      return key + (real < 0 ? real : '+' + real)
    })
    .join(' ')
}
function weighStory(e, by = 1) {
  const done = new Set() // 같은 risk 를 여러 자리에서 나눠 써도 한 번만 키운다
  const weigh = (r) => {
    if (!r || done.has(r)) return
    done.add(r)
    if (typeof r.fx === 'string') r.fx = heavier(r.fx, by)
    // 큰일의 끝은 어느 카드를 들고 있었느냐보다 이야기에서 무엇을 골랐느냐가 정한다.
    if (r.heat) r.heat = Math.round(r.heat * weightOf.heat)
  }
  // 속사정에 따라 갈리는 결과(by)도 바깥에 적힌 결과와 똑같이 키운다.
  for (const p of e.pick || []) for (const r of [p, p.miss, ...Object.values(p.by || {}), ...Object.values(p.forks || {})]) if (r) (weigh(r), weigh(r.risk))
}
