/* 한 가족의 금요일 네 번. 녹음은 이야기 속 행동이다. 기기나 마이크를 쓰지 않는다. */
'use strict';
((Y)=>{
 const {at,weekDay,holiday,draw}=Y
 const weeks=['borrow','overtime','saturday','returnBook','again']
 const dates=[0,7,15,21]
 const bakeryDays={borrow:'첫째 주 금요일',overtime:'둘째 주 금요일',saturday:'셋째 주 토요일',returnBook:'넷째 주 금요일',again:'다음 토요일'}
 function scheduleBakery(s){
  // Find a run of actual Fridays. On rotating shifts the player has to be
  // the late parent on the second Friday. The library opens on Saturday.
  if(s.d>=at(s,'M64'))return
  const candidates=[]
  for(let d=at(s,'M60+10');d<at(s,'M64');d++){
   if(weekDay(s,d)!==4||[0,7,22,29].some(n=>holiday(s,d+n)))continue
   // Agenda entries are played before that day's weekly change of shift.
   if(s.job==='shift'&&Y.jobTimes(s,Math.floor((d+6)/7),61)[0]<1140)continue
   const penalty=dates.reduce((sum,n)=>sum+s.agenda.reduce((a,r)=>a+[24,5,1,0][Math.min(3,Math.abs(r.d-d-n))],0),0)
   candidates.push({d,penalty:penalty+Math.abs(d-at(s,'M61+5'))*.08})
  }
  const start=candidates.sort((a,b)=>a.penalty-b.penalty)[0]?.d
  if(!start)throw Error('금요일을 찾을 수 없어요.')
  if(start<=s.d)return
  dates.forEach((n,i)=>Y.add(s,start+n,'game','bakery',{occasion:weeks[i],priority:2}))
 }
 const papers=s=>s.through.filter(r=>r.key==='bakery')
 function loaf(s){
  const past=papers(s),ids=past.map(r=>r.answer)
  const rest=[...new Set(past.flatMap(r=>r.free))]
  const read=past.filter(r=>r.read).length
  const has=k=>ids.includes(k)
  return {past,read,rest,has,delay:has('date'),voice:has('playback'),both:rest.length===2,
   together:has('date')&&(has('me')||has('again')||has('renew')||has('reprise'))}
 }
 const choice=(id,label,hint,icon,stamp,line,extra={})=>({id,label,hint,icon,stamp,line,...extra})
 function bakeryScene(s,p=s.prompt){
  const {past,rest,read,has,delay,both,voice}=loaf(s)
  const frame=(title,place,pose,quote,body,options)=>({title,place,pose,tone:'joy',quote,body,options,
   id:'bakery',icon:'stbook3',past,read,rest,kicker:'용이 사는 빵집 · '+bakeryDays[p.occasion]})
  switch(p.occasion){
   case 'borrow':return frame('용이 재채기를 하면','library','book','“{나}, 그럼 빵이 다 타?”',
    '@가 또 《용이 사는 빵집》을 골랐다. 이번엔 누가 용을 할까? 넷째 주 토요일에 돌려주기 전까지 실컷 읽어 보자.',[
     choice('roar','내가 용 목소리로 읽어 준다','함께 읽기 · {짝} 휴식','stbook0','재채기하는 용',
      '“에에엣, 취!” @가 코를 막고 깔깔 웃었다. 용이 재채기를 할 때마다 빵 하나씩을 까맣게 칠하는 시늉을 했다.',{read:true,free:['b']}),
     choice('tape','셋이 한 줄씩 읽고 녹음해 둔다','함께 읽기 · 늦는 날 틀어 줄 녹음','tape','셋이 읽은 첫 장',
      '“한 번만 더!” 웃음이 터져서 벌써 세 번째 녹음이다. 마지막엔 셋 다 배를 잡고 웃었다.',{read:true}),
     choice('pass','{짝}랑 아이가 노는 동안 먼저 쉰다','{나} 휴식 · 종이 식빵 쿠폰','ticket','식빵 쿠폰 두 장',
      '눈을 뜨니 베개 옆에 식빵 쿠폰이 두 장 놓여 있었다. 뒤에 작게 그린 건 용의 꼬리라고 했다.',{free:['a']})
    ])
   case 'overtime':{
    const line=({shift:'교대할 동료가 늦어진다. 먼저 퇴근한 {짝}가 집에서 음성 메시지를 보냈다.',
     hybrid:'퇴근하려는데 화상 회의가 길어졌다. 닫힌 방문 너머로 {짝}가 쪽지 한 장을 밀어 넣는다.',
     commute:'저녁 7시 반. 회의가 아직 안 끝났다. 집에 있는 {짝}가 아이 목소리를 보내 왔다.'})[s.job]
    const special=has('tape')?
     choice('playback','지난주 녹음을 {짝}한테 보낸다','듣는 동안 아이가 직접 책장을 넘긴다','tape','책장 넘기는 소리',
      '종이 넘기는 소리까지 녹음돼 있었다. @가 거기 맞춰 책장을 넘겼단다.',{read:true,reason:'셋이 읽고 남긴 녹음'}):
     has('roar')?
     choice('relay','오늘은 {짝}가 용을 맡는다','함께 읽기 · 두 번째 용 목소리','stbook0','두 번째 용',
      '“우리 집엔 큰 재채기 용이랑 작은 재채기 용이 살아.” 두 목소리가 어떻게 다른지 아침에 들려주겠단다.',{read:true,reason:'지난주에 내가 맡은 용'}):
     choice('order','{짝}가 쿠폰을 내고 그림책을 주문한다','함께 읽기 · 남은 쿠폰 한 장은 내 몫','ticket','그림책을 주문한 손님',
      '“책 한 권 나왔습니다.” @가 내 쿠폰은 따로 챙겨 뒀다.',{read:true,reason:'베개 옆 식빵 쿠폰'})
    const options=[special]
    if(s.daysOut.puppet||s.board?.slots.includes('book'))options.push(
     choice('actor','{짝}에게 오늘은 양말 인형으로 읽어 달라고 한다','함께 읽기 · 용이 된 양말','sock','꼬리가 긴 용',
      '발목이 긴 양말에 눈을 붙였다. 아이가 용 목소리로 답장을 보냈다. “다음에는 나도 양말 두 짝 줘.”',
      {read:true,reason:s.daysOut.puppet?'아기 때 놀던 양말 인형':'저녁에 잡아 둔 이야기 시간'}))
    options.push(choice('date','다음 주 토요일 아침으로 약속을 옮긴다','내가 읽어 주고 {짝}는 더 자기로 한다','calendar','달력 속 빵 한 개',
     '“그럼 토요일에 빵 그려 놓을게.” 달력 사진이 왔다. 토요일 칸에 김이 모락모락 나는 식빵이 있다.'))
    return frame(({commute:'끝나지 않는 회의',shift:'늦어진 교대',hybrid:'방문 밑으로 온 쪽지'})[s.job],
     ({commute:'meeting',shift:'workplace',hybrid:'remote'})[s.job],'book','“{나}, 오늘 용은 몇 시에 와?”',line,options)
   }
   case 'saturday':{
    const options=[
     choice('me','내가 책을 들고 거실로 나간다','함께 읽기 · {짝} 휴식','stbook2',delay?'다시 잡은 약속':'속삭이며 읽은 아침',
      '“쉿, {짝} 자잖아.” 둘이서 세상에서 제일 작은 재채기를 했다.',{read:true,free:['b'],reason:delay?'달력에 옮겨 적은 약속':''}),
     choice('you','{짝}가 읽어 주고 나는 조금 더 잔다','함께 읽기 · {나} 휴식','read','이불 너머 목소리',
      '이불 너머로 {짝} 목소리가 들린다. “용도 토요일에는 늦잠을 잔대.”',{read:true,free:['a']}),
     choice('break','오전과 오후로 나눠 번갈아 쉰다','둘 다 휴식 · 책은 나중에','stbook4','낮잠 시간 안내판',
      '@가 방문에 종이를 붙였다. “지금은 빵도 자요.”',{free:['a','b']})]
    if(delay&&Y.matches(Y.summarize(s),'share'))options.splice(1,0,
     choice('reprise','아침엔 내가 읽고 오후엔 {짝}가 빵집을 연다','함께 읽기 · 번갈아 쉬기','stbook3','하루 종일 연 빵집',
      '오후에 눈을 떴더니 아침에 태운 빵을 까맣게 그려 놨다. “이거 초코빵이야.”',{read:true,free:['a','b'],reason:'계획에 넣어 둔 두 사람의 휴식'}))
    return frame(delay?'달력에 빵 그린 날':'아침 7시의 손님','living','draw',delay?'“오늘이야. 여기 빵 있잖아!”':'“둘 중에 누가 먼저 일어났어?”',
     delay?'약속한 토요일 아침이다. @가 책을 펴 놓고 기다린다.':'부스럭. 잠결에 보니 베개 사이에 그림책이 한 권 끼어 있다.',options)
   }
   case 'again':
   case 'returnBook':{
    const options=[],again=p.occasion==='again'
    if(read>=2){
     options.push(choice('reader','“그럼 오늘 {나}는 뭐 하면 돼?”','아이에게 책을 건넨다','stbook0','',null,{memento:'reader',reason:'이틀 이상 함께 읽은 책'}))
     if(both)options.push(choice('shop','둘이 나란히 앉아 손님이 된다','아이에게 메뉴를 골라 달라고 한다','stbook3','',null,{memento:'shop',reason:'함께 읽고 번갈아 쉰 날들'}))
     if(voice)options.push(choice('radio','녹음 버튼을 누르고 아이에게 건넨다','아이 목소리로 새 결말을 남긴다','tape','',null,{memento:'radio',reason:'늦는 날 보내 둔 녹음'}))
    }else if(read===1){
     options.push(choice('again',again?'옆에 앉아 첫 장을 같이 편다':'책을 펴고 한 번 더 같이 읽는다',
      '함께 읽기 · 이번엔 역할 바꾸기','stbook2','',null,{read:true,memento:'reader',reason:delay?'다시 잡은 약속':''}))
    }else options.push(choice('renew','같이 읽고 다음 주에 다시 빌리기로 한다','함께 읽기 · 다음 토요일에 한 번 더','calendar','반납 전날 같이 읽은 책',
     '“다음 주에 또 올게.” 아이가 표지에 대고 속삭였다. 같은 책으로 예약을 걸어 뒀다.',{read:true}))
    options.push(choice('draw','색연필을 꺼내 표지를 같이 그린다','우리 집 그림책 만들기','draw','',null,{memento:'draw'}))
    if(again)return frame('같은 책, 같은 자리','library','book','“여기야. 우리 자리!”','예약한 책을 찾았다. @가 내 가방을 내려놓더니 옆자리를 톡톡 두드렸다.',options)
    return frame('반납 전날 밤','sofa','book',read>=2?'“{나}, 오늘은 내가 할 건데?”':'“내일 돌려주면 용은 어디서 자?”',
     read>=2?'첫 장을 펼치자 @가 내 손에서 책을 슬쩍 빼냈다. 그러더니 내 등을 소파 쪽으로 밀었다.':
      '내일이면 책을 돌려줘야 한다. @가 표지에 그려진 용을 손끝으로 살살 쓰다듬었다.',options)
   }
  }
 }
 const finals={
  reader:['오늘은 내가 읽어 줄게','stbook0','sofa','book',
   '책이 내 무릎 위에 펼쳐졌다. 마지막 장은 처음 듣는 이야기였다. “용이 재채기를 했습니다. {나}가 깜짝 놀라서… 잠이 들었습니다!”',
   '도서관에서 그 책을 다시 펼쳐 봤다. 원래 결말은 용이 재채기를 해서 밀가루가 온통 날리는 거였다.',
   '내가 처음 읽어 준 날 기억나? 자는 척하랬는데 진짜 잤잖아.',
   '그날 당신이 정말로 잠들어서 책 읽다가 둘이 소리도 못 내고 웃었잖아.'],
  shop:['손님 두 분이요','stbook3','bread','chef',
   '@가 방석 두 개를 나란히 놓고 국자를 들었다. “식빵 하나 맞죠? 두 분이 나눠 드세요. 뜨거우니까 내가 후 불어 줄게요.”',
   '아침에 식빵 한 쪽을 반으로 잘랐다. 안 불고 먹어도 되는지 먼저 물었다.',
   '{나}랑 {짝}가 나란히 앉으면 우리 빵집은 자리가 꽉 차.',
   '둘이 나란히 앉아서 뭐가 나오길 기다린 게 얼마 만이었는지 몰라.'],
  radio:['녹음 끝에 남은 소리','tape','deskroom','cape',
   '용이 날아간 다음에도 작은 목소리가 한참 이어졌다. “여기는 빵집입니다. 퇴근하시는 분, 식빵 한 개 남겨 뒀어요.”',
   '집에 거의 다 와서도 그 목소리를 한 번 더 들으려고 걸음을 늦췄다.',
   '우리 빵집 방송 또 들을래? 오늘은 퇴근하는 사람한테 잼까지 두 개 줄 거야.',
   '그 녹음은 한 번 들으면 꼭 맨 끝까지 듣게 돼. 퇴근하는 사람한테 남겨 둔 빵 때문에.'],
  draw:['우리 집 초인종은 두 개','draw','table','draw',
   '표지에 집을 그렸다. 현관 옆에 초인종을 그렸더니 @가 하나 더 그렸다. “하나는 사람 거고 하나는 용 거야. 용은 발톱이 크잖아.”',
   '엘리베이터 버튼을 보더니 “여기는 용이 어떻게 타지?” 하고 물었다.',
   '우리 집이 그려진 책 찾았어. 그건 반납하는 날이 없으니까 실컷 읽어도 돼.',
   '우리 집에 초인종 하나 더 달아 달라고 할까 봐 한동안 조마조마했어.']
 }
 function bakeryResult(s,p,id){
  const v=bakeryScene(s,p),o=v.options.find(c=>c.id===id)
  if(!o)return
  const choice={d:s.d,key:p.key,occasion:p.occasion,answer:id,choice:o.label,
   label:o.stamp,stamp:v.title,icon:o.icon,pose:v.pose,place:v.place,line:o.line,reason:o.reason||'',
   read:!!o.read,free:o.free||[],bonus:{...(o.read?{book:3,bond:3}:{pair:3}),...Object.fromEntries((o.free||[]).map(k=>[k,5]))}}
  if(o.memento){
   const [label,icon,place,pose,line,after,text,reply]=finals[o.memento]
   const {has,together,delay,voice}=loaf(s)
   const detail=together||delay&&id==='again'?'달력에 또 빵 그려 놨어. 토요일에 같이 읽자.':
    has('order')?'식빵 쿠폰 한 장은 {나} 거야.':voice?'그때 녹음한 거, 셋이 막 웃는 데가 제일 좋아.':has('actor')?'용이 된 양말도 챙겨 와.':
    has('relay')?'이번엔 작은 재채기 용도 불러 줘.':has('break')?'빵도 낮잠 자는 거 알지?':
    has('tape')?'녹음한 걸 들었더니 내 목소리가 꼭 아기 같아.':has('pass')?'베개 밑 쿠폰도 찾아봐.':'토요일에 또 만나자.'
   Object.assign(choice,{memento:o.memento,label,icon,place:p.occasion==='again'?'library':place,
    pose,line,after,letter:text+' '+detail,reply,bonus:{pair:4,bond:4,[{reader:'book',draw:'make',shop:'meet',radio:'sound'}[o.memento]]:4}})
  }
  return choice
 }
 function bakeryAuto(s,p){
  const v=bakeryScene(s,p)
  const t=Y.top(s)
  const fav={borrow:t==='sound'?'tape':t==='book'?'roar':t==='make'?'pass':'tape',
   overtime:v.options[0].id,saturday:loaf(s).delay?'me':'break',
   returnBook:({make:'draw',book:'reader',sound:'radio'})[t]||'shop',again:'again'}[p.occasion]
  return (v.options.find(o=>o.id===fav)||v.options[0]).id
 }
 Object.assign(Y,{scheduleBakery,bakeryDays,bakeryScene,bakeryResult,bakeryAuto,loaf,bakeryEndings:finals})
})(globalThis.Yuga);
