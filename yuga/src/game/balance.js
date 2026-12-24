/* 금액은 해당 가족이 쓰는 가상의 만원 단위 가계부다. 실제 급여나 제도 수급액과 무관하다. */
'use strict';
((Y)=>{
 const {cap,sum,interests,terrain,jobs,homes,top,monthDay,draw,record,one}=Y
 const stateKeys=['a','b','rest','bond','pair','aWork','bWork']
 const round=n=>Math.round(n*100)/100
 const merge=(...values)=>{
  const r={}
  for(let val of values)for(let [k,n] of Object.entries(val||{}))r[k]=round((r[k]||0)+n)
  return Object.fromEntries(Object.entries(r).filter(([,n])=>n))
 }
 function apply(s,change){
  let actual={}
  for(const [k,v] of Object.entries(change)){
   if(!Number.isFinite(v)||!Object.hasOwn(s.points,k))throw Error('변화량 오류 '+k+' '+v)
   const old=s.points[k]
   let next=round(old+v)
   if(stateKeys.includes(k))next=cap(next)
   else if(k==='kin'||k==='net')next=cap(next,0,6)
   else if(k!=='cash') next=Math.max(0,next)
   s.points[k]=next
   if(next!==old)actual[k]=round(next-old)
  }
  return actual
 }
 // Recovery is sticky. Flags switch on and off at different values. No adverse flag is a medical diagnosis.
 const warning={
  a:[30,46,'내 기운이 바닥','내가 쉬는 저녁을 두 칸 이상 잡아요.'],
  b:[30,46,'배우자가 버거운 한 주','배우자가 쉬는 날을 두 칸 이상 비워요.'],
  pair:[38,53,'말 한마디가 날카로운 날','둘이 이야기하거나 함께 쉬는 저녁을 넣어요.'],
  bond:[38,54,'서로 눈 맞출 틈이 없다','아이가 좋아하는 놀이와 조용한 저녁을 섞어요.'],
  rest:[33,48,'요 며칠 유난히 고단해요','약속을 줄이고 집에서 쉬는 저녁을 늘려요.'],
  aWork:[27,42,'내 일이 쌓인다','업무를 정리할 시간이나 인계를 확보해요.'],
  bWork:[27,42,'배우자의 밀린 일','배우자가 일할 시간이나 인계를 확보해요.'],
  cash:[0,45,'비상 생활비를 쓰는 중','저금을 꺼내거나 고정비를 줄여요. 급한 돌봄은 계속 받을 수 있어요.']
 }
 function warn(s){
  let out=[]
  for(let [k,[a,b,title,advice]] of Object.entries(warning)){
   if(!s.alarms[k]&&s.points[k]<a){s.alarms[k]={d:s.d,title,advice};s.count.alarms++;out.push(title+' · '+advice)}
   else if(s.alarms[k]&&s.points[k]>=b){delete s.alarms[k];out.push(terrain[k]+'에 다시 여유가 생겼다.')}
  }
  return out
 }
 // Story actions. In a choice the base vector can be modified by a price, resource, risk, activity, or agreement.
 const acts={
  A:['내가 맡기',{a:-9,b:5,bond:2}],
  B:['배우자가 맡기',{b:-9,a:5,pair:1}],
  T:['교대',{a:-4,b:-4,pair:7}],
  P:['준비',{a:-5,b:-2,rest:5}],
  N:['곁에 있기',{a:-6,rest:3,bond:6}],
  D:['함께 의논',{a:-3,b:-2,pair:6,bond:1}],
  R:['한숨 돌리기',{a:7,b:6,bond:-2}],
  E:['도움받기',{a:7,b:5,cash:-16}],
  H:['직접 하기',{a:-5,b:-4,pair:3}],
  V:['나들이',{a:-3,b:-2,bond:6,cash:-6}],
  F:['내 반차',{aOff:-1,a:4,b:3,rest:5,aWork:-6}],
  G:['배우자 반차',{bOff:-1,b:4,a:3,rest:5,bWork:-6}],
  W:['내 일 조정',{a:-6,aWork:10,pair:-3}],
  J:['배우자 일 조정',{b:-6,bWork:10,pair:-3}],
  U:['무급으로 하루 쉬기',{cash:-19,rest:6,bond:5,a:4}],
  L:['천천히 듣기',{a:-5,bond:8}],
  M:['한 번 더 부탁',{kin:-1,a:7,b:5,pair:2}],
  K:['이웃과 인계',{net:-1,a:5,b:6,rest:3}],
  I:['거리 두기',{a:4,b:3,pair:-4,rest:3}],
  O:['함께 놀기',{a:-4,b:-3,bond:7,rest:-2}],
  C:['만나서 풀기',{a:-5,b:-2,pair:2,net:1}],
  S:['작게 하기',{a:3,b:4,bond:1}],
  Q:['한 박자 쉬기',{a:4,rest:7,bond:-2}],
  Y:['기다려 보기',{a:-3,b:-2,rest:5,bond:4}],
  Z:['무리하기',{a:-9,b:-5,bond:8,rest:-3}],
  X:['업무 교환',{aWork:-12,a:6,b:3,pair:2}],
  XX:['배우자 업무 교환',{bWork:-12,b:6,a:3,pair:2}],
  AA:['내가 더 벌기',{a:-10,pair:-4,cash:24}],
  BB:['배우자가 더 벌기',{b:-10,pair:-4,cash:24}],
  TT:['둘만의 시간',{pair:10,rest:2,cash:-12}],
  JJ:['나눔',{a:-6,net:1,bond:2}],
  GG:['가족 방문',{a:-4,b:-4,kin:1,pair:3}],
  HH:['손수 아끼기',{a:-6,b:-5,cash:9}],
  CC:['전문가에게 묻기',{a:-4,cash:-5,rest:5,pair:4}],
  DD:['경계 세우기',{pair:-3,a:6,b:3,rest:3}],
  VV:['큰맘 먹고',{cash:-28,rest:4,bond:7,pair:2}]
 }
 const pacts={
  rest:['저녁을 비워 두자','휴식 또는 교대',3,{a:7,b:7,rest:4}],
  pair:['불 끄기 전 십 분','둘이 대화',2,{pair:9}],
  walk:['바람 쐬러 같이 가자','밖으로',2,{bond:7,walk:4}],
  book:['한 쪽씩 읽어 줄게','이야기',2,{bond:7,book:4}],
  make:['같이 만들어 보자','만들기',2,{bond:7,make:4}],
  sound:['우리 집 노래 시간','소리',2,{bond:7,sound:4}],
  meet:['같이 만나러 가자','이웃',2,{net:1,bond:5,meet:4}],
  share:['번갈아 쉬자','내 휴식과 배우자 휴식',2,{pair:8,a:4,b:4}],
  work:['밀린 것부터 끝내자','업무 정리',2,{aWork:9,bWork:9}],
  save:['있는 걸로 한 달','주간 지출 5만 이하',3,{cash:16,pair:4}]
 }
 function sign(s,key,from){
  if(!pacts[key])throw Error('약속 '+key)
  const old=s.contracts.find(p=>p.key===key)
  if(old){old.last=s.w+4;old.more=(old.more||0)+1;return old}
  const p={key,d:s.d,last:s.w+4,from:from||'우리의 계획',met:0}
  s.contracts.push(p)
  return p
 }
 function checkPromises(s,summary){
  let notes=[],next=[]
  for(let p of s.contracts){
   const [title,,target,bonus]=pacts[p.key],kept=matches(summary,p.key)
   if(kept)p.met++
   if(p.met>=target||s.w>=p.last){
    const win=p.met>=target
    const deltas=apply(s,win?bonus:p.key==='work'?{aWork:-4,bWork:-4}:p.key==='save'?{pair:-3}:interests.includes(p.key)?{bond:-5}:{pair:-5})
    s.count[win?'kept':'changed']++
    record(s.done,{...p,win,ended:s.d,deltas},120)
    notes.push('“'+title+'” '+(win?'달력의 마지막 칸까지 채웠다.':'산더미 같은 일을 덜고 다시 날짜를 잡았다.'))
   }else next.push(p)
  }
  s.contracts=next
  return notes
 }
 function matches(z,key){
  if(key==='share')return z.freeA>0&&z.freeB>0
  if(key==='rest')return z.quiet>=2
  if(key==='save')return z.cost<=5
  if(key==='work')return !!z.work
  if(key==='pair')return !!z.pair
  return !!z.how[key]
 }
 function ready(s,key){
  const p=s.points
  if(key==='F'&&p.aOff<1)return '내 반차를 다 썼어요'
  if(key==='G'&&p.bOff<1)return '배우자 반차가 없어요'
  if(key==='M'&&!p.kin)return '지금 시간을 낼 수 있는 가족이 없어요'
  if(key==='K'&&!p.net)return '도와줄 이웃과 미리 연결해 두세요'
  if(key==='X'&&p.aWork<36)return '내 업무 여유 36 이상'
  if(key==='XX'&&p.bWork<36)return '배우자 업무 여유 36 이상'
  return ''
 }
 function ledger(s,delta,title,kind='story'){
  if(delta)record(s.ledger,{d:s.d,title,delta,cash:s.points.cash,kind},200)
 }
 function withdraw(s,amount){
  let n=Math.min(s.points.fund,Math.max(0,Math.trunc(amount)||0))
  if(!n||s.stage!=='running')return false
  apply(s,{cash:n,fund:-n});ledger(s,n,'돌봄 저금 꺼내기','fund')
  if(s.points.cash>=45)delete s.alarms.cash
  s.count.drops+=n
  Y.logAction(s,['fund',s.d,n]);return true
 }
 Object.assign(Y,{stateKeys,round,merge,apply,warning,warn,acts,pacts,sign,checkPromises,matches,ready,ledger,withdraw})
})(globalThis.Yuga);
