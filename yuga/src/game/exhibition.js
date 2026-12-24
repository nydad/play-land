/* 8주 동안 아이가 만든 것들을 모아 가족 전시회를 연다. */
'use strict';
((Y)=>{
 const {top,terrain,menus,draw,pick,interests,natural,cap,monthNo,dayFor}=Y
 const works={
  walk:['우리 동네, 이만큼 걸었어','동네 지도','garden','walk','sparrow 우편함 옆 참새','post 한쪽 다리 우체통','acorn 모자를 쓴 도토리','village 한 정거장 버스','bun 지느러미부터 먹는 빵','alley 빵집 앞 고양이','bike 쉬는 자전거','lamp 달이 뜨기 전 가로등'],
  book:['용이 사는 빵집','그림 이야기','library','book','dragon 책 읽는 꼬마 용','crown 종이 왕관','pile 뒤가 궁금한 책','bakery 빵으로 지은 가게','cloud 자다 온 구름','castle 책을 펴면 나오는 성','scroll 비밀 주문서','jam 빨간 잼이 든 빵'],
  make:['상자 나라 발명 대회','발명품','clay','make','robot 택배 상자 로봇','sailboat 신문지 돛단배','fan 수박 부채','mill 네 가지 색 바람개비','glider 나뭇잎 비행기','button 첫 단추 꽃','scope 휴지 심 만화경','rocket 우주로 가는 물병'],
  sound:['내 귀에 들리는 노래','우리 집 소리','music','sound','wind 창가의 물고기','string 종이컵 전화기','kettle 차 끓는 주전자','box 별이 도는 오르골','drop 빗방울 하나','bars 계단 같은 실로폰','tambourine 챙챙 탬버린','cicada 숨바꼭질하는 매미'],
  meet:['우리 집에 놀러 오세요','초대장','picnic','meet','invitation 첫 번째 초대장','seat 먼저 와 있는 의자','roll 한 입 김밥','apple 안경 쓴 사과','teatime 마주 앉은 찻잔','cones 도토리 두 친구','guest 수줍은 다람쥐','picnic 바구니 가득 소풍']
 }
 const wear={
  walk:['“얘도 내가 학교 갈 때 출근해.”','“저 안엔 말이 접혀서 들어가.”','“모자가 진짜로 벗겨지더라.”','“종점엔 또 길이 있대.”','“엄청 뜨거웠던 날 생각나?”','“빵을 보지 말고 나를 봐 줘.”','“사람보다 먼저 집에 와 있어.”','“늦게 올 때 저 밑에서 손 흔들어.”'],
  book:['“불을 뿜어서 빵을 굽는대.”','“다 구운 빵 중에 대장한테만 줘.”','“오늘은 이만큼만 읽어 줘.”','“지붕은 공짜로 뜯어 먹어도 돼.”','“아침을 안 먹어서 하얀색이야.”','“불을 못 뿜는 용도 여기에 살아.”','“빵 주문이랑 마법 주문은 어떻게 달라?”','“내 건 반으로 갈라 줄게. 속 보이지?”'],
  make:['“비 오면 집에 들여놔야 해.”','“거긴 구기면 안 돼. 우리 집이야.”','“아무리 흔들어도 씨가 안 나가.”','“손으로 돌려도 바람이야.”','“나무가 탈 거라 초록색이야.”','“입는 옷마다 꽃이 하나씩 피어.”','“돌리면 내가 둘이 돼. 너도 둘.”','“내일 다시 지구로 올 거야. 저녁은 먹어야지.”'],
  sound:['“비늘에 바람이 부딪혀.”','“멀리서 해 봐. 웃는 것도 들리는지.”','“노래가 나오다가 멈추는 뚜껑이야.”','“고장이 났는데 내가 뒤에 이어 불렀어.”','“오늘 한 방울은 내가 먼저 들었어.”','“두 칸씩 건너가면 무슨 소리인지 알아?”','“이거 안 흔들리게 춤춰 볼래?”','“소리가 멈춘 쪽에 있더라.”'],
  meet:['“주소 없이도 옆자리까지 갈 수 있지.”','“누가 늦어도 저긴 비워 둬.”','“꼬투리는 누구 줄까? 두 개 있는데.”','“손님이 아니라 주인이래.”','“이제 내 얘기 들어 줄 차례야.”','“둘이 닮았지. 큰 쪽이 동생이야.”','“처음에 말 없다고 재미없는 게 아니야.”','“집에 갈 때도 하나씩 싸 줄 거야.”']
 }
 const routes=['함께 모으기','친구와 해 보기','혼자 할 저녁']
 const captions=['둘이 걷던 데도 있지?','딱 한 장만 더 보자.','여기 손 대면 움직여.','저 소리는 우리만 알아.','한 자리 더 있어. 같이 앉자.']
 function idea(s){
  if(s.studio)return s.studio.key
  const high=Math.max(1,...interests.map(k=>s.points[k]))
  const fav=top(s),hidden=Y.schoolBag[s.flags.hidden]?.[3],toy=Y.toys[s.flags.toy]?.[1]
  return pick(s,'exhibition.theme',interests,k=>.27+3.4*(s.points[k]/high)**2+(fav===k?.94:0)+(s.board?.want===k?.84:0)+(hidden===k?1.3:0)+(toy===k?.62:0)+s.traits[natural[k]]*.005)
 }
 function hintArt(k,way){
  return way===0?menus[k][0]+' 한 칸 이상':way===1?((k==='meet'?'손으로 놀기':'이웃 만나기')+' 또는 주말 수업'):'집에서 교대 두 칸 이상'
 }
 function artMatch(k,way,z){
  return way===0?!!z.how[k]:way===1?!!(z.how[k==='meet'?'make':'meet']||z.how.class):z.how.home>=2
 }
 const artActive=s=>s.studio&&!s.studio.done&&s.studio.weeks<8?s.studio:null
 function studioChoice(s,r,o,notes){
  const step=r.slot
  if(step==='studio'){
   const key=r.when.find(t=>t.startsWith('?idea=')).slice(6)
   s.studio={key,from:s.d,weeks:0,way:o.pick,log:[],pieces:[],done:false}
  }
  const t=s.studio
  if(step==='adjustStudio')t.way=o.pick
  if(step==='studio'||step==='adjustStudio'){
   notes.push('앞으로 4주 · '+hintArt(t.key,t.way)+' · 매주 한 작품씩 모은다. 이번 달에 한 번 고쳤어도 지금 다시 정할 수 있다.')
   if(s.manualMonth===s.m)s.manualMonth=-1
  }
  if(step==='showcase'){
   t.done=true
   // Capture this choice once. Changing the marked keepsakes later cannot change a completed poster.
   if(s.pocket?.length)t.kept=Y.packed(s)[0]
   const bread=Y.familyMoments(s).find(r=>r.key==='bakery')
   if(bread)t.bakery=bread.memento
   s.flags.exhibit=t.pieces.length>=4
   notes.push(t.pieces.length?'8주 동안 모은 작품 '+t.pieces.length+'점과 우리 집 추억을 꺼내 놓았다.':'오늘은 집에 있던 물건으로 전시회를 열기로 했다.')
   if(bread)notes.push('“이것도 붙일래.” 아이가 꺼내 온 건 다섯 살 때 함께 읽던 《용이 사는 빵집》이다.')
  }
 }
 const stampCode=(key,n)=>'st'+key+n
 function nextArt(s,z,notes){
  const t=artActive(s)
  if(!t)return
  const met=artMatch(t.key,t.way,z)
  const j=t.pieces.length
  t.log.push({d:s.d,way:t.way,met,index:met?j:-1})
  t.weeks++
  if(met){
   t.pieces.push(j)
   const title=works[t.key][4+j].split(' ').slice(1).join(' ')
   notes.push('전시회 · '+title+'  '+wear[t.key][j])
  }
 }
 const appearance={walk:'산책에 나선 날',book:'이야기를 읽은 날',make:'함께 만든 날',sound:'소리에 귀 기울인 날',meet:'친구를 만난 날'}
 const bakeryCaption={
  reader:'“용이 재채기하면 누가 먼저 자는지 기억나?”',
  shop:'“우리 빵집에 의자가 딱 두 개라서 두 사람만 올 수 있어.”',
  radio:'“방송 끝나고도 들어 봐. 퇴근하는 사람한테만 하는 얘기야.”',
  draw:'“여기 큰 초인종은 용이 발톱으로 누르는 거야.”'
 }
 function artObjects(s){
  const t=s.studio,pieces=[]
  const add=(id,title,line)=>{if(id&&!pieces.some(x=>x.id===id))pieces.push({id,title,line})}
  if(t)for(let j of t.pieces){
   const title=works[t.key][4+j].split(' ').slice(1).join(' ')
   add(stampCode(t.key,j),title,wear[t.key][j])
  }
  const toy=s.flags.toy,bag=s.flags.hidden
  if(t?.bakery){
   const [title,image]=Y.bakeryEndings[t.bakery],line=bakeryCaption[t.bakery]
   const used=[t.kept?.icon,toy&&Y.getToy(toy),bag&&Y.getBag(bag)]
   const palette=image==='draw'?['draw','crayon','pencil','print']:image==='tape'?['tape','phone','message','music']:[image]
   const id=palette.find(k=>!used.includes(k))||image
   const existing=pieces.find(a=>a.id===id)
   // The same dragon can be both an eight-week drawing and a remembered
   // character. Keep the earned piece rather than duplicate its pin.
   if(existing)Object.assign(existing,{bakery:true,line})
   else pieces.push({bakery:true,id,title,line})
  }
  if(t?.kept)add(t.kept.icon,t.kept.title,'“'+t.kept.line+'”')
  if(toy)add(Y.getToy(toy),Y.toys[toy][0],'“돌잡이 때 내 손이 여길 갔구나.”')
  if(bag)add(Y.getBag(bag),Y.schoolBag[bag][0],'“책가방에서 이거 나온 날 기억해?”')
  add('booties','첫 덧신','“이만한 걸 양쪽 다 신었다고?”')
  add(s.flags.song?'note':'photo',s.flags.song?'우리 집 노래':'백일 사진',s.flags.song?'“여기서 같이 박수 쳐야지.”':'“아기 때 내가 이렇게 작아?”')
  add('heart','포근한 마음','“이건 내가 줄게.”')
  return pieces
 }
 const paperColors=['보리빛','연둣빛','하늘빛','살구빛']
 const paperSize=[128,176,236,302]
 const presetPins=[[200,170,2,-1],[520,175,2,1],[816,160,2,0],[329,391,2,1],[670,398,2,-1],[111,386,1,-1],[896,407,1,1],[462,323,0,0]]
 function validPins(s,v,draft=false){
  if(!v||!Array.isArray(v)||v.length!==2)return false
  const [paper,pins]=v
  if(!Number.isInteger(paper)||!paperColors[paper]||!Array.isArray(pins)||(!draft&&pins.length<2)||pins.length>8)return false
  const items=artObjects(s),seen=new Set()
  for(let pin of pins){
   if(!Array.isArray(pin)||pin.length!==5)return false
   const [id,x,y,n,r]=pin
   if(!items.some(i=>i.id===id)||seen.has(id)||![x,y,n,r].every(Number.isInteger))return false
   if(!paperSize[n]||r< -2||r>2)return false
   const h=Math.ceil(paperSize[n]/2)
   if(x<h||x>1000-h||y<h||y>550-h)return false
   seen.add(id)
  }
  return true
 }
 function autoPins(s){
  let a=artObjects(s)
  const c=a.length>5?[a[0],a[1],a[2],a.at(-5),a.at(-4)]:a
  const bakery=a.find(q=>q.bakery)
  if(bakery&&!c.includes(bakery))c.splice(3,0,bakery)
  const ids=[...new Set(c.concat(a).map(q=>q.id))].slice(0,5)
  return [Math.floor(draw(s,'poster')*4),ids.map((id,i)=>[id,...presetPins[i]])]
 }
 function posterResult(s,v){
  if(!s.studio?.done||!validPins(s,v))return
  const t=s.studio,art=artObjects(s),first=art.find(x=>x.id===v[1][0][0])
  const label=works[t.key][0],line='“'+captions[interests.indexOf(t.key)]+'” 가장 먼저 붙인 「'+first.title+'」 앞에서 아이가 설명을 시작했다. '+first.line
  return {d:s.d,occasion:'showcase',key:'exhibit',label,pose:'show',place:works[t.key][2],icon:first.id,bonus:{bond:4,[t.key]:Math.min(10,3+t.pieces.length)},line,stamp:label,art:v.map(x=>Array.isArray(x)?x.map(k=>[...k]):x)}
 }
 Object.assign(Y,{works,wear,idea,hintArt,artMatch,artActive,studioChoice,nextArt,appearance,stampCode,artObjects,validPins,posterResult,autoPins,paperSize,paperColors,presetPins,artRoutes:routes})
})(globalThis.Yuga);
