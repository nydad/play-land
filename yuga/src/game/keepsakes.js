/* 가족이 실제로 만난 물건만 서랍에 들어간다. 아이가 고른 세 가지는 편지와 엽서에 남는다. */
'use strict';
((Y)=>{
 const {all,say,one,toys,schoolBag}=Y
 const box={
  first:['booties','처음 신은 덧신','내 발이 저기 다 들어갔을 때는 손가락도 작았어?','처음 사진 찍어 준 사람들 얼굴도 옆에 그려 줘.','지금 내 손 잡아 봐. 그때보다 힘이 세졌지?','나 처음 불러 준 목소리 또 들려줄래?'],
  night:['moon','첫 새벽 당번표','내가 자면 둘이서 뭐 했어? 지금은 내가 먼저 잘 자라고 해 줄게.'],
  fifty:['ribbon','50일 사진','내 50일 사진 봤어? 나만 쿨쿨 자네. 엄마 아빠도 그때 좀 잤어?'],
  hundred:['photo','백일의 얼굴','나 아기 때 웃기려고 어떻게 했는지 다시 보여 줘.'],
  twohundred:['duck','200일 사진','내가 저 오리보다 작았어? 옆에 대 봐도 돼?'],
  threehundred:['print','300일 손도장','여기 내 손 올려 봐. 손가락이 이만큼이나 삐져나와!'],
  firstVisit:['health','첫 건강 수첩','맨 앞 장 이름은 누가 썼어? 이제 내 이름은 내가 써.'],
  carestart:['tag','첫 번째 이름표','나 처음 어린이집에 가던 날, 문 앞에 오래 서 있었어?'],
  sickcall:['thermo','만지면 삑, 체온계','내가 아팠을 때 달려온 얘기, 마지막에 집에 가는 데까지 들려줘.'],
  size:['jacket','소매 끝을 접은 옷','옷이 또 작아지면 주머니만 떼서 보관할 수 있을까?'],
  thousand:['cake','태어난 지 1,000일','내가 태어난 지 1,000일 되던 날에도 우리 케이크 먹었어?'],
  oldBox:['chest','다시 꺼낸 상자','우리 다음엔 서로 모르는 물건 하나씩 보여 주자.'],
  why:['bubble','처음 모은 질문','나 궁금한 게 하나 더 생겼어. 지금 물어봐도 돼?'],
  newclass:['pouch','다시 싼 가방','내가 아는 길도 가끔은 손잡고 가면 좋겠어.'],
  askBaby:['draw','아기 적 그림','내가 기억 못 하는 얘기를 해 주면 거기 내가 들어가서 보고 오는 것 같아.'],
  offerWork:['case','두 사람의 달력','달력에 별 그려 놓은 날이 우리 셋 다 쉬는 날이야.'],
  teethLast:['toothbox','치아 보관함','다음에 이가 빠지면 여기다 넣고 아침에 같이 열어 보자.'],
  five:['beanie','내가 고른 색','내가 좋아하는 색, 그때랑 지금이랑 좀 달라.'],
  wishBox:['bookmark','상자 속 책갈피','어릴 때 상자 또 열어 볼까? 어른들 것도 보고 싶어.'],
  lastparty:['ticket','고이 접은 초대장','구경하러 오면 내가 먼저 찾아낼 수 있어. 거기서 손만 들어 줘.'],
  winter:['jacket','돌려받은 여벌 옷','원에서 입던 작은 옷 있지? 주머니 안에 아직도 모래가 있을까?'],
  lunch:['lunch','학교 앞 첫 점심','일찍 끝나는 날에 우리 다시 같이 밥 먹어도 돼?'],
  firstTray:['supper','첫 급식 식판','학교에서 나온 반찬을 집에서도 해 보자. 나는 옆에서 맛볼게.'],
  firstBreak:['bucket','방학 바구니','다음에 우리 셋 다 방학인 날을 딱 하루만 만들자.'],
  reopen:['pencil','다시 깎은 연필','내 이름 쓸 때 작은 연필이 더 잘 써져. 버리지 말아 줘.'],
  eight:['letter','여덟 번째 생일','눈 감으라고 할 때 눈 뜨는 거 다 봤어. 나중엔 내가 선물도 포장할게.'],
  talkDay:['tape','전시회 뒷장','처음 보여 준 데가 우리 집이어서 좋았어. 다음에도 첫 손님 해 줘.']
 }
 const events={
  'drawer-side':['crayon','바닥에 그린 내 옆모습','내가 누워서 봤다는 세상, 나중에 같이 누워서 보자.'],
  'drawer-feet':['boots','두 팔 사이 첫 길','내 첫걸음만큼 양팔을 벌려 줘. 내가 거기로 달려갈게.'],
  'drawer-word':['rain','물고기와 우산','우산 옆에 물고기 기억나? 그 물고긴 아직도 배를 타.'],
  'drawer-shirt':['pouch','작은 주머니','주머니에 넣어 둔 얘기 잊어버리지 말고 또 해 줘.'],
  'drawer-burp':['bib','옛날 턱받이','나 아기 때 쓰던 턱받이 있지? 내 곰 인형한테 딱 맞아.'],
  'drawer-bus':['train','파란 버스','우리 그 파란 버스 타러 가자. 내가 창가에 앉아도 돼?'],
  'drawer-once':['read','덮지 못한 그림책','나 그때처럼 말해도 돼? 또. 한 번만 또.'],
  'drawer-view':['supper','그날의 간식 접시','나중엔 내가 제일 맛있는 걸로 하나 골라 줄게. 같이 먹자.'],
  'drawer-tram':['print','어른용 칭찬 도장','나랑 같이 잘해 온 일에도 도장 하나 찍어 줄게.'],
  'drawer-empty':['supper','세 사람의 저녁','우리 셋이 하는 회식, 한 번만 더 가자. 내가 예약할래.'],
  'drawer-bath.1':['tape','문 두 번, 웃음 한 번','내가 어릴 때 웃었던 소리가 똑똑, 이거 맞아?'],
  'drawer-card.2':['sock','신발장 앞의 맨발','오늘 누구 오는 날인지 신발장 보면 알 수 있어.'],
  'child-8present':['ribbon','비밀 생일 선물','그때 비밀 지켜 준 사람 이름, 난 아직도 알아.'],
  'child-picture':['photo','운동장 위의 세 친구','우리 사진도 같이 찍을래? 보낼 땐 나도 한번 보여 줘.'],
  'child-note':['coin','돌아온 동전','내가 계산해 줄게. 오늘은 두 번 주면 안 돼.'],
  'child-remote':['case','거실에 생긴 회사','내 회사도 놀러 와. 새로 들어오면 의자부터 골라.'],
  'child-park.1':['ball','일요일의 후보 선수','다음 공놀이 때도 같은 편 할 거지?'],
  'child-park.2':['ball','저녁 여섯 시 리그','우리 그때 저녁에 만난 친구랑 공 차러 또 가자.'],
  'tiny-mirror':['ribbon','거울 속 친구','거울에 나랑 같이 들어가 줘. 아기 때 어떻게 생겼는지 보여 줄게.'],
  'out-beach':['shell','바닷가의 소리','파도가 또 오면 같이 피하자. 손 놓으면 안 돼.'],
  'out-bus':['rain','웅덩이 옆 장화','다음에 비 오면 또 장화 신고 웅덩이에 뛰어들어도 돼?'],
  'out-house':['snow','추운 날의 우리 셋','다음 겨울에 그때처럼 우리 셋이 밖에 나갈 수 있지?'],
  'break-river':['bucket','물가의 여름','물 묻은 거 다 마르면 다음 여름에 또 쓰면 되겠다.'],
  'break-careful':['moon','함께 찾은 별','그날 우리끼리 본 별을 기억하는 사람 손 들어 봐.'],
  'break-leaf':['leaf','주머니 속 가을','첫 잎을 주워 왔는데, 누가 제일 먼저 보면 좋을지 알아?'],
  'small-sock':['sock','아기 양말','그 양말이 내 손에도 작아. 내 발이 진짜 이렇게 작았어?']
 }
 const toyLines={
  thread:'내가 돌잡이 때 그 실을 잡아당겨서 {나}도 딸려 왔다며?',
  pencil:'내가 코에 갖다 댄 붓으로 우리 셋 그림 그리자.',
  bell:'그때 딸랑 소리 나고 나서 나 보면서 누가 먼저 웃었어?',
  ball:'내가 처음 굴린 공 생각나? 이번엔 그쪽에서 굴려 줘.',
  read:'그림책 모서리 맛이 어땠는지 기억 안 나. 다시 읽어 줄래?',
  heart:'내가 처음 안았다는 인형 있잖아. 오늘은 인형까지 다 같이 자자.'
 }
 const bagLines={note:'처음 가방 속에 있었던 쪽지, 다음에는 내가 써 줄게.',flower:'다음에 그 꽃 또 피면 같이 주우러 가자.',draw:'우리 셋 그림에 오늘 일도 그려 넣고 싶어.',photo:'그날 웃긴 일 기억해? 이번엔 내가 사진 찍어 줄게.',music:'가방에서 꺼낸 그 노래, 우리 둘이 흥얼거렸잖아.'}
 const getToy=k=>({bell:'rattle',pencil:'brush',heart:'doll'})[k]||k
 const getBag=k=>k==='note'?'letter':k
 function keepsake(s,d){
  if(!d)return null
  let row=events[d.id]||box[d.key]
  const k=s.flags.toy,b=s.flags.hidden
  if(d.key==='dol'&&k)row=[getToy(k),'돌잡이 · '+toys[k][0],toyLines[k]]
  if(d.key==='eve'&&b)row=[getBag(b),'책가방 · '+schoolBag[b][0],bagLines[b]]
  if(d.key==='oldBox'&&k)row=['chest','상자 속 '+toys[k][0],toyLines[k]]
  if(d.key==='nextRing')row=['phone','두 번째 전화','내가 어린이집에 있을 때 선생님이 {나}한테 무슨 얘기 해 줬어?']
  if(d.key==='showcase'&&s.studio?.art)row=[s.studio.art[1][0][0],'우리 집 전시회','맨 처음 붙인 그림 말이야. 다음번엔 내 방에도 걸어 줘.']
  if(!row)return null
  const [icon,title,word]=row
  return {id:d.id,key:d.key,d:d.d,icon,title,line:say(s,row[3+d.i]||word)}
 }
 function collection(s){
  return s.decisions.map(d=>keepsake(s,d)).filter(Boolean)
 }
 function stampAt(s,r=s.latest){
  if(!r)return null
  const id=r.kind==='story'?r.id:s.chosen[({grab:'dol',bag:'eve',exhibit:'showcase'})[r.moment?.key]]?.id
  return id?keepsake(s,s.decisions.find(d=>d.id===id)):null
 }
 function chooseStamp(s,id){
  if(s.stage!=='running'||typeof id!=='string'||!keepsake(s,s.decisions.find(d=>d.id===id)))return false
  const list=s.pocket||=[]
  const index=list.indexOf(id)
  if(index>=0)list.splice(index,1)
  else {list.push(id);if(list.length>3)list.shift()}
  Y.logAction(s,['keep',s.d,id])
  return true
 }
 function packed(s){
  const a=collection(s),kept=(s.pocket||[]).map(id=>a.find(d=>d.id===id)).filter(Boolean).reverse()
  const groups=[
   s.after?['showcase','talkDay','firstBreak','lunch','reopen','eight']:['askBaby'],
   ['oldBox','why','thousand','askBaby','size'],
   ['wishBox','lastparty','newclass','winter','teethLast','offerWork']
  ]
  for(const list of groups){
   if(kept.length===3)break
   const found=a.filter(d=>list.includes(d.key)&&!kept.some(k=>k.id===d.id))
   if(found.length)kept.push(one(s,'chest.'+list[0],found))
  }
  for(let r of a)if(kept.length<3&&!kept.some(k=>k.id===r.id))kept.push(r)
  return kept
 }
 Object.assign(Y,{keepsakeKeys:Object.keys(box),keepsakeEvents:Object.keys(events),keepsake,collection,stampAt,chooseStamp,packed,getToy,getBag})
})(globalThis.Yuga);
