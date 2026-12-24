/* 손으로 해 보는 기념일. 속도나 발달 시점에 점수를 붙이지 않는다. */
'use strict';
((Y)=>{
 const {cap,record,at,apply,age,draw,one,pick,top,terrain,all,acts,say}=Y
 const festivals={
  first:'태어난 날',fifty:'50일',hundred:'100일',twohundred:'200일',threehundred:'300일',dol:'첫돌',thousand:'1,000일',two:'두 돌',three:'세 번째 생일',four:'네 번째 생일',five:'다섯 번째 생일',six:'여섯 번째 생일',seven:'일곱 번째 생일',eight:'여덟 번째 생일',entry:'입학식',back:'만 8세, 우리 집'
 }
 const toys={
  thread:['실타래','make','실 끝이 내 소매에 걸렸다. 아이가 실타래를 당기자 나까지 딸려 갔다.'],
  pencil:['붓','make','붓이 코에 닿았다. 웃다가 콧바람에 붓끝까지 들썩인다.'],
  bell:['딸랑이','sound','한 번 흔들고, 아무도 안 웃자 웃어 줄 때까지 또 흔들었다.'],
  ball:['공','walk','탁. 제일 가까이 서 있는 사람에게 공을 밀어 보냈다.'],
  read:['그림책','book','입으로 책 모서리부터 확인했다. 다들 박수를 쳤다.'],
  heart:['천 인형','meet','품에 꼭 안았다가 누군가한테 건넨다. 안아 보라는 걸까?']
 }
 const schoolBag={
  slippers:['실내화',1,'교실에서 신을 거예요.'],bottle:['물통',1,'목마를 때 열어 봐요.'],tag:['이름표',1,'학교에서 받은 이름표예요.'],
  map:['약속 지도',1,'교문 밖, 같이 만날 곳을 그렸어요.'],
  note:['짧은 쪽지',0,'첫날 가방에서 작은 편지가 나왔다.','book'],flower:['말린 꽃잎',0,'몇 달 전 같이 주운 잎을 오늘은 내 손에 다시 쥐여 줬다.','walk'],
  draw:['가족 그림',0,'그림을 편 아이가 손가락으로 우리 셋을 하나씩 짚었다.','make'],
  photo:['같이 웃은 사진',0,'그때 찍은 사진 뒷면에 아이가 오늘 날짜를 적어 달란다.','meet'],
  music:['악보 그림',0,'그림에 맞춰 혼자 흥얼거렸다가 나까지 끌어들였다.','sound']
 }
 const gameNames={family:'우리 집 놀이',bakery:'용이 사는 빵집',exhibit:'우리 집 전시회',album:'올해의 한 장',camera:'우리 집 사진관',grab:'돌잡이',bag:'첫 책가방',beat:'우리 집 박자',match:'서랍 속 짝 찾기'}
 const shots=['사뿐히 손짓','입으로 뽁','다 같이 까꿍']
 function makeGame(s,key,occasion){
  const rows={key,kind:'game',occasion}
  if(key==='camera')Object.assign(rows,{moves:[],take:0})
  if(key==='match'){
   let items=occasion==='socks'?['boots','booties','slippers']:['bag','read','calendar','flower']
   rows.tiles=items.concat(items).map((k,i)=>({k,u:draw(s,'pair.'+occasion+i)})).sort((a,b)=>a.u-b.u).map(x=>x.k)
   rows.matched=[];rows.face=[];rows.tries=0
  }
  if(key==='beat'){
   let n=occasion==='stage'?5:4
   rows.notes=Array.from({length:n},(_,i)=>Math.floor(draw(s,'song.'+occasion+'.'+i)*3))
   rows.keys=[]
  }
  if(key==='album'){
   let prev=s.photos.at(-1)?.d??-1
   const old=s.saved.filter(r=>r.d>prev&&r.d<=s.d)
   let span=old.length
   let picks=[old[0],old[Math.floor(span*.4)],old[Math.floor(span*.73)],old.at(-1)]
   rows.ids=[...new Set(picks.filter(Boolean).map(r=>r.id))]
   if(rows.ids.length<1&&s.decisions.length)rows.ids=[s.decisions.at(-1).id]
  }
  return rows
 }
 function albumText(s,id){
  const v=all[id],c=s.decisions.find(x=>x.id===id)
  if(!v||!c)return null
  return {id,title:v.title,place:v.place,pose:v.pose,d:c.d,reply:v.options[c.i].echo,line:v.options[c.i].label}
 }
 function result(s,p,value,auto=false){
  let line='',label='',icon='',pose='',place='living',bonus={},text='',extra={},stamp=''
  switch(p.key){
   case 'family':case 'bakery':return Y.familyResult(s,p,value)
   case 'exhibit':return Y.posterResult(s,value)
   case 'album':{
    if(!p.ids.includes(value))return
    const e=albumText(s,value)
    icon='photo';label=festivals[p.occasion]||'가족 사진첩'
    line='올해 한 장은 「'+e.title+'」. '+e.reply
    pose=e.pose;place=e.place;stamp=e.title
    extra={image:e,year:s.photos.length+1};bonus={pair:3,bond:3}
    break
   }
   case 'camera':{
    if(!Array.isArray(value)||!value.length||value.length>3||value.some(n=>![0,1,2].includes(n)))return
    const x=value.at(-1),t=s.traits,raw=draw(s,'shutter.'+p.occasion+'.'+value.join(''))
    const quiet=t.sense>58?0:t.approach>56?2:1
    const good=x===quiet||raw<.42
    label=festivals[p.occasion]+' · '+shots[x]
    const pic=good?(raw<.47?'smile':'hundred'):(raw>.7?'yawn':'alert')
    pose=p.occasion==='twohundred'&&good?'twohundred':pic
    place=p.occasion==='hundred'?'party':'studio'
    icon='photo';stamp=good?'웃음이 번진 순간':'오늘의 표정'
    line=good?['손가락을 천천히 흔들자 눈이 반달이 됐다.','마지막 한 번만 더, 하던 어른들 얼굴부터 무너졌다.','가리던 손이 내려가자 기다렸다는 듯 입을 활짝 벌렸다.'][x]:pic==='yawn'?'길고 노란 하품을 한 장 건졌다. 내내 웃긴 사람도 똑같은 표정이었다.':'아이 눈에 낯선 카메라가 동그랗게 비쳤다. 눈동자 속에 우리 둘도 있었다.'
    bonus=good?{bond:6,pair:2}:{rest:4,pair:4}
    break
   }
   case 'grab':{
    if(!Array.isArray(value)||value.length!==3||new Set(value).size!==3||!value.every(k=>typeof k==='string'&&Object.hasOwn(toys,k)))return
    let k=pick(s,'birthday.grab',value,(k,i)=>1+(i===1?.95:0)+(toys[k][1]===top(s)?1.25:0))
    const [name,interest,reaction]=toys[k]
    label='첫돌 · '+name;line=reaction+' 이 손으로 뭘 하게 될지는 두고 볼 일이다.'
    icon=k;pose=k==='thread'?'dol':'chair';place='party';stamp=name
    bonus={[interest]:6,bond:4};extra={interest,layout:[...value],toy:k}
    break
   }
   case 'bag':{
    if(!Array.isArray(value)||value.length!==5||new Set(value).size!==5||!value.every(k=>typeof k==='string'&&Object.hasOwn(schoolBag,k))||value.filter(k=>schoolBag[k][1]).length!==4)return
    const k=value.find(k=>!schoolBag[k][1]),[name,,future,joy]=schoolBag[k]
    label='첫 책가방 · '+name;line='스스로 꺼낼 수 있는지 한 번 열어 봤다. 남은 한 칸엔 '+name+'.'
    icon=k==='note'?'letter':k;pose='pack';place='deskroom';stamp=name
    bonus={bond:3,[joy]:5};extra={hidden:k,future}
    break
   }
   case 'beat':{
    if(!Array.isArray(value)||!value.every(x=>[0,1,2].includes(x))||value.length!==p.notes.length)return
    const hit=value.filter((v,i)=>v===p.notes[i]).length
    label=hit===p.notes.length?'우리 둘이 같은 박자':'뜻밖의 새 노래'
    icon='note';stamp='소리 '+hit+'개가 만났다'
    line=hit===p.notes.length?'맞춰 두었던 마지막 박자에 아이가 손을 번쩍 들었다. 두 사람 다 약속을 기억했다.':'한 군데가 다르다며 아이가 짚었다. 우리는 그 자리에 방금 만든 소리를 넣었다.'
    place=p.occasion==='stage'?'stage':'music';pose=p.occasion==='stage'?'greet':'blocks'
    bonus={sound:5,bond:hit+1};extra={song:[...value]}
    break
   }
   case 'match':{
    if(value!==true||!(auto||p.matched.length===p.tiles.length))return
    label=p.occasion==='socks'?'마침내 세 켤레':'내 자리를 찾았다'
    line=p.occasion==='socks'?'서랍에서 지난겨울 양말 한 켤레가 나왔다. 아이 발이 이렇게 작았다.':'찾고 보니 하나씩 가져가 제 자리에 놓는 게 더 재미있단다.'
    icon=p.occasion==='socks'?'boots':'bag';place='door';pose='boots';bonus={make:4,pair:5};stamp='한 벌이 된 날'
    break
   }
   default:return
  }
  return {d:s.d,key:p.key,occasion:p.occasion,label,icon,pose,place,line,stamp,bonus,...extra}
 }
 function playGame(s,value,by='me'){
  let p=s.prompt
  if(s.stage!=='running'||p?.kind!=='game')return false
  const r=result(s,p,value,by!=='me')
  if(!r)return false
  const delta=apply(s,r.bonus)
  if(p.key==='album')s.photos.push(r)
  if(p.key==='exhibit')s.studio.art=r.art
  if(p.key==='grab')s.flags.toy=r.toy
  if(p.key==='bag')s.flags.hidden=r.hidden
  if(p.key==='beat')s.flags.song=true
  if(Y.familyGame(p)){
   Y.keepFamily(s,r,by)
   if(p.key==='bakery'&&r.answer==='renew')Y.add(s,s.d+8,'game','bakery',{occasion:'again',priority:2})
  }
  s.through.push(r)
  Y.logAction(s,['game',s.d,p.key,value,by])
  s.latest={kind:'game',by,title:r.label,line:r.line,delta,place:r.place,pose:r.pose,d:s.d,icon:r.icon,tone:'joy',moment:r}
  s.prompt=null;return s.latest
 }
 function turnTile(s,n){
  const p=s.prompt
  if(p?.key!=='match'||!Number.isInteger(n)||n<0||n>=p.tiles.length||p.matched.includes(n))return false
  if(p.face.length>1)p.face=[]
  if(p.face.includes(n))return false
  p.face.push(n)
  if(p.face.length===2){
   p.tries++
   if(p.tiles[p.face[0]]===p.tiles[p.face[1]]){p.matched.push(...p.face);p.face=[]}
  }
  Y.logAction(s,['tile',s.d,n])
  return true
 }
 function gameAuto(s,p=s.prompt){
  if(Y.familyGame(p))return Y.familyAuto(s,p)
  if(p.key==='exhibit')return Y.autoPins(s)
  if(p.key==='album')return one(s,'album'+p.occasion,p.ids)
  if(p.key==='camera')return [s.traits.sense>58?0:s.traits.approach>56?2:1]
  if(p.key==='grab')return Object.keys(toys).sort((a,b)=>draw(s,'toy'+a)-draw(s,'toy'+b)).slice(0,3)
  if(p.key==='bag')return Object.keys(schoolBag).filter(k=>schoolBag[k][1]||schoolBag[k][3]===top(s))
  if(p.key==='beat')return [...p.notes]
  if(p.key==='match')return true
 }
 Object.assign(Y,{festivals,isFestival:k=>Object.hasOwn(festivals,k),toys,schoolBag,shots,makeGame,albumText,result,gameNames,playGame,turnTile,gameAuto})
})(globalThis.Yuga);
