/* 아이가 좋아한 놀이와 어른들이 자주 고른 방식이 교차한다. 건강·발달 속도에 따른 등급은 없다. */
'use strict';
((Y)=>{
 const {age,date,say,terrain,interests,whose,all,one,schoolBag,toys,top,particle}=Y
 const shelves={
  hands:['둘이 주고받은 일','heart','서로 물어보고 교대하거나 한쪽이 맡아 줄 때'],
  hush:['한숨 돌린 저녁','moon','비워 두거나 이야기를 끝까지 들었을 때'],
  town:['얼굴을 아는 사이','bench','밖에서 함께했거나 도와줄 사람을 만났을 때'],
  work:['시간을 낸 날','case','일정을 옮기고 돈과 반차를 나눠 썼을 때']
 }
 const scenes={
  walk:{
   hands:['발자국 교대','“오늘은 내가 앞장설게.” 늘 먼저 도착한 어른 손을 잡고 걷던 아이가 횡단보도 앞에서 멈췄다. 뒤따라오던 두 손을 하나씩 잡았다.','아까는 내 오른손이 {나} 손이었잖아. 내일은 왼손 해 줄래? 오는 길에 고양이 보려면 그쪽에 서야 돼.'],
   hush:['한 칸 더 느린 길','집으로 가는 길에 나란히 앉을 수 있는 낮은 담이 있다. 오늘도 그 자리에 앉았다. 아까부터 들리던 새소리가 무슨 말인지, 의견이 영 갈렸다.','{나}가 걷다가 말고 앉자고 해 줘서 좋았어. 한 바퀴 다 안 돌아도 돼. 우리 담에 그 새가 또 올 거야.'],
   town:['우리 골목의 지도','@가 그린 길엔 편의점 강아지와 수선집 의자가 문패보다 크다. 마지막으로 동그라미를 그리더니, 여기는 우리가 다 만나 손을 흔드는 곳이란다.','{나}, 지나가는 사람 있으면 꼭 인사하고 와. 내가 그 사람 아는지 내일 그림 속에서 찾아볼게.'],
   work:['뛰지 않는 정류장','도착 안내가 떴다. 막 달리려는 내 옷자락을 아이가 잡았다. “집은 이 다음 거 타도 가잖아.” 벤치에 앉아 나란히 다리를 흔들었다.','{나}, 버스 한 대 보내면 또 한 대 오잖아. 그 사이에 그림자 밟기 한 판은 할 수 있을 것 같아.']
  },
  book:{
   hands:['두 사람이 읽어야 하는 책','아이가 두꺼운 종이를 반씩 나눠 준다. {배우자}에겐 곰 목소리, 내겐 꿀벌. 두 목소리가 동시에 필요한 마지막 장에서 아이가 손을 들어 지휘했다.','{나}는 이쪽, {짝}는 저쪽이야. 이렇게 가운데 내 자리가 있어야 이야기가 잘 들리거든.'],
   hush:['쉿, 다음 장은 내일','덮지 않은 책을 식탁 가운데 펴 놨다. 종이 한 장 위에 삐뚤빼뚤하게 “읽는 중”이라고 적혀 있다. 다음 장을 언제 열지는 일단 내일 아침에 정하기로 했다.','{나}, 여기 접힌 데가 우리가 제일 좋아하는 장이야. 오늘은 저기까지 안 가고 여기서 잘래. 그래야 내일 또 읽지.'],
   town:['빌려 온 이야기 한 장','집에서 나온 장바구니에 그림책 한 권이 더 있다. 아이는 친구가 알려 준 괴물이 책장 어디쯤 나오는지 기억했다. 내가 놀랄까 봐 그 부분만 슬쩍 가려 줬다.','{나}, 이 괴물 이름은 내가 지을 거야. 내 친구가 그림을 그려 주면 {나}한테 맨 처음 읽어 줄게.'],
   work:['영수증 책갈피','정신없이 끼운 영수증마다 줄을 그어 놨다. 그날 산 우유, 그날 탄 차, 저녁에 같이 읽은 책. “{나}가 몇 시에 왔는지도 여기 있어.”','{나} 오늘 늦으면 첫 장은 내가 읽고 있을게. 두 번째 장은 그 목소리가 좋아. 내가 책 펴 놓을게.']
  },
  make:{
   hands:['기울어도 서 있는 집','종이 집 양쪽 벽을 내가 잡고 {배우자}이 지붕을 올린다. 풀을 들고 있던 아이가 씩 웃었다. “문은 두 군데 낼까? 그래야 같이 와도 안 부딪혀.”','{나}, 한쪽 좀 잡아 줘. 이번에는 키가 이만큼 큰 집을 만들 거야. 우리 다 들어가게.'],
   hush:['덜 마른 그림','“잠깐만. 아직 만지면 안 돼.” 바닥에 종이를 펴 두고 한참 기다렸다. 햇빛이 옮겨 간 자리에 우리 셋 무릎 모양으로 물감이 말라 갔다.','{나}가 옆에 앉아서 하품하니까 나도 하품이 나왔어. 그래서 그림 속 사람들 입도 다 동그랗게 했어.'],
   town:['전시회는 현관에서','현관에 테이프로 붙인 작은 그림들. 아이가 놀러 온 사람한테 빨간 동그라미를 하나씩 그려 준다. “오늘 다 봤다는 도장이에요. 내일 오면 바뀌어요.”','{나}는 표 없어도 들어와. 그림 걸 때 저기 높은 데는 내가 팔이 안 닿아. 다음 것도 부탁해.'],
   work:['뒷면이 있는 달력','일정을 적느라 빼곡해진 달력을 뒤집었다. 아이가 퇴근한 내 얼굴과 아침에 나가는 {배우자}의 뒷모습을 나눠서 그렸다. 가운데를 접자 두 얼굴이 만났다.','{나} 내일 쓰는 종이는 내가 접어 둘게. 펼치면 우리 집 나와. 뒤에다 또 그려 줄까?']
  },
  sound:{
   hands:['세 번째 박수','한 번은 내가, 두 번째는 {배우자}이. 세 번째는 없어졌다. 아이가 아주 태연하게 “여긴 쉬는 데야”라고 했다. 넷째 박자에서 셋이 쏟아지듯 웃었다.','{나}는 짝, {짝}는 쿵. 내가 눈을 감으면 멈추는 거야. 그때 웃으면 처음부터 다시야.'],
   hush:['냉장고가 부른 노래','집 안이 조용해지자 윙 하는 소리가 났다. 아이가 낮고 작은 목소리로 화음을 얹었다. 조금 뒤 냉장고가 멈췄는데도 멜로디가 남았다.','{나}, 잘 때 조그맣게 불러 줄게. 지금도 그 노래나 그 노래나 다 아는데 맨 끝은 맨날 다르게 돼.'],
   town:['옆집도 아는 후렴','승강기 문이 열리자 인사를 나눈 이웃이 아이가 흥얼거리던 노래의 끝을 이어 받았다. 서로 배운 데가 달라서, 마지막 두 글자는 한 옥타브나 벌어졌다.','{나}, 아까 들었어? 이 노래 아는 사람 또 있대. 우리 다음에 다 같이 부를 때 {나}도 꼭 와.'],
   work:['우리 집 도착음','회사 연락이 오면 울리던 소리에 아이가 가사를 붙였다. “이제 곧 온다, 온다, 온다.” 저녁에 집 앞에서 그 가락을 흉내 냈더니 안에서 바로 답이 왔다.','{나}, 다음엔 벨 누르기 전에 그 노래 먼저 해 줘. 그러면 나도 여기서 두 번째 줄을 부를게.']
  },
  meet:{
   hands:['빈 의자를 빼 놓는 사람','식탁에 다 오기도 전에 의자가 셋 다 나와 있다. 먼저 도착한 사람이 수저를 놓고 다른 한 사람이 물을 뜬다. 오늘은 아이가 두 사람을 앉혀 준다.','{나}랑 {짝}랑 바꿔 앉아도 돼. 둘 다 나랑 친구하고 싶을 것 같아서 가운데 앉았어.'],
   hush:['나란히 있는 사이','같은 벤치에 앉아 한쪽은 끈을 만지고 한쪽은 흙을 툭툭 털었다. 한참 뒤 친구가 먼저 가자 아이가 말했다. “오늘 이만큼 길게 같이 놀았어.”','{나}, 옆에만 있어도 되니까 조금 더 앉아 있을래? 친구가 오면 여기 한 자리 더 만들게.'],
   town:['어디서든 손이 올라간다','집에 오며 몇 번이나 멈추는지 몰라 세어 보기로 했다. 시장 앞 한 번, 놀이터 두 번. 여섯 번째에는 내가 아는 얼굴을 아이가 먼저 알아봤다.','{나}, 내 손 이렇게 크게 흔들면 멀리 있어도 보이지? 못 보면 앞으로 두 발 더 와서 찾아봐.'],
   work:['만나는 자리는 여기','“어디서 만날까?” 휴대전화에 그려 둔 약속 장소를 보여 줬다. 아이가 내 손가락을 한 칸 옆으로 옮겼다. “그쪽은 해가 눈부셔. 여기면 얼굴이 잘 보여.”','{나}, 늦는 날은 누가 오는지 말해 줘. 기다리는 동안 내가 숨을 자리를 정해 놔야 깜짝 놀라지.']
  }
 }
 const methods={
  hands:{A:.64,B:.64,T:1.3,D:1.2,H:.94,TT:1.4,O:.48},
  hush:{N:.66,L:.88,R:1.17,S:.86,Q:1,Y:1,DD:.9,I:.92},
  town:{C:1.37,JJ:1.45,K:1.9,GG:1.3,M:1.32,CC:.92,V:.93,E:.88},
  work:{F:1.21,G:1.21,J:1.18,W:1.18,X:1.33,XX:1.33,U:.97,AA:1.52,BB:1.52,HH:1,VV:.86,P:.69,Z:.73}
 }
 function finishScores(s){
  const play=Object.fromEntries(interests.map(t=>[t,0]))
  const ways=Object.fromEntries(Object.keys(methods).map(k=>[k,0]))
  const access={...ways},chances={...play}
  const weighted=day=>day>=s.entry?2.65:day>s.d-544?1.32:1
  for(const d of s.decisions){
   const o=all[d.id].options[d.i]
   const w=weighted(d.d)*(d.by==='me'?1.38:1)
   // Compare how often a family took each path to how often it was actually offered.
   const offered=all[d.id].options.filter((_,j)=>!d.open||(d.open&(1<<j)))
   const weight=w/offered.length
   for(const a of offered){
    for(const m in access)access[m]+=(methods[m][a.code]||0)*weight
    for(const t of interests)if(a.mods?.includes('+'+t))chances[t]+=weight*3.5
   }
   for(let m in ways)ways[m]+=(methods[m][o.code]||0)*w
   for(let t of interests)if(o.mods?.includes('+'+t))play[t]+=w*3.5
  }
  for(let m in ways)ways[m]=90*(ways[m]+21)/(access[m]+21)
  for(let t of interests)play[t]=57*(play[t]+15)/(chances[t]+15)
  for(let a of s.actions)if(a[0]==='plan'){
   const {role,slots}=a[2],k=({beside:'hands',link:'town',week:'hush',flex:'work',earn:'work'})[role]
   const weight=weighted(a[1])*(a[3]?1.6:1)
   ways[k]+=.69*weight
   for(let t of slots)if(Object.hasOwn(play,t))play[t]+=.23*weight
  }
  for(let p of s.done)if(p.win&&Object.hasOwn(play,p.key))play[p.key]+=1.7*weighted(p.ended)
  for(let t of interests)play[t]+=Math.sqrt(s.points[t])*.48
  if(s.flags.hidden)play[schoolBag[s.flags.hidden][3]]+=5
  if(s.flags.toy)play[toys[s.flags.toy][1]]+=3
  if(s.studio?.done)play[s.studio.key]+=4+s.studio.pieces.length*.89
  for(const m of s.meetings){
   if(m.values.some(k=>['sitter','kin','club'].includes(k)))ways.town+=2.6
   if(m.values.includes('flex'))ways.work+=2.6
   if(m.values.includes('a')&&m.values.includes('b'))ways.hands+=2.6
  }
  const find=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0]
  return {play,ways,fav:find(play),mode:find(ways)}
 }
 const endings=Object.entries(scenes).flatMap(([fav,set])=>Object.entries(set).map(([mode,[title,body,letter]])=>({key:fav+'.'+mode,fav,mode,title,body,letter})))
 function wrap(s){
  const {fav,mode}=finishScores(s),key=fav+'.'+mode,row=endings.find(e=>e.key===key)
  const closing=s.stage==='end'
  let heading=closing?'여덟 살, 그림을 펴 둔 밤':'첫 등교를 마치고'
  const salutation=particle(s.name,'가')+' '+s.parent+'에게'
  const word=closing?'그리고 내일 아침엔 내가 먼저 다녀오겠다고 할게. 오늘처럼 현관에 있어 줘.':'내일 학교 갔다 오면 그 다음 얘기도 할게. 오늘은 벌써 다 얘기했어.'
  const packed=Y.packed(s),memory=packed[0]
  const letter=say(s,row.letter)+(memory?' '+memory.line:'')+' '+word
  const photo=s.through.find(r=>r.key==='camera')
  const after=s.through.find(r=>r.key==='grab')
  const fever=whose(s,'sickcall'),bag=s.through.find(r=>r.key==='bag'),first=whose(s,'first')
  const meeting=s.meetings.find(p=>p.key===(closing?'break':'school'))
  const notes=[
   first&&{day:0,label:'처음 내린 결정',text:first.label,still:'clutch',id:first.id},
   photo&&{day:photo.d,label:'백일 · '+photo.stamp,text:photo.line,still:'hundredcake',id:s.chosen.hundred?.id},
   after&&{day:after.d,label:after.label,text:after.line,still:'koreanparty',id:s.chosen.dol?.id},
   fever&&{day:fever.day,label:'어린이집에서 열이 난 날',text:fever.label,still:'newphone',id:fever.id},
   bag&&{day:bag.d,label:bag.label,text:bag.future,still:'bagopen',id:s.chosen.entry?.id},
   meeting&&{day:meeting.d,label:(closing?'방학':'첫 하교')+' 돌봄 · '+Y.duration(meeting.total),text:meeting.flow,still:closing?'stars':'waitgate'}
  ].filter(Boolean).sort((a,b)=>a.day-b.day).map(v=>({...v,label:say(s,v.label),text:say(s,v.text)}))
  const intro=closing?'눈금 하나 없는 흰 종이에 아이가 우리 집을 그렸다. 서랍에서 꺼낸 백일 사진을 옆에 붙였더니, 그림 속 신발장이 꼭 사진틀 같았다.':'집에 돌아와서야 준비물이 하나 빠진 걸 알았다. 아이가 오늘 신은 신발을 벗어 놓을 자리. 현관에 웅크리고 앉아 작은 신발들을 한 칸씩 밀었다.'
  const reply={
   hands:'우리 둘, 눈 감고도 서로 물건이 어디 있는지 다 아는 줄 알았어. 그런데 아직도 네가 처음 그 조그만 옷을 개던 날, 무슨 생각을 했는지는 못 물어봤네.',
   hush:'좀 쉬자는 말 참 오래 걸려서 배웠다. 두 사람 다 오늘은 할 일 세 개쯤 내일로 미루자. 네가 먼저 골라.',
   town:'처음에 우리 둘이 외우던 전화번호가 몇 개나 됐지? 오늘 같이 고맙다고 전하고 싶은 사람들, 한 명씩 생각해 봤어.',
   work:'휴대전화로 “지금 나가”를 참 많이 쳤다. 오늘은 그 뒤에 이것도 보낼게. 나 너랑 이 집에 사는 거 좋아.'
  }[mode]
  return {key,fav,mode,title:row.title,heading,salutation,body:say(s,row.body),letter,reply,intro,notes,packed,smiles:s.decisions.filter(d=>d.tone==='joy').length,picks:s.decisions.length,family:s.turn,kept:s.count.kept}
 }
 Object.assign(Y,{shelves,methods,finishScores,endings,wrap})
})(globalThis.Yuga);
