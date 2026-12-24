/* 하원 후의 빈 시간을 직접 메운다. 인계가 끝나지 않은 채 아이 혼자 남는 선택은 없다. */
'use strict';
((Y)=>{
 const {merge,cap,sum,clock,duration,apply,jobTimes,ledger,record,draw,price}=Y
 const helper={
  a:['나','반차를 쓰면 내가 연속 4시간까지 맡을 수 있어요.'],
  b:['배우자','반차를 쓰면 배우자가 연속 4시간까지 맡을 수 있어요.'],
  club:['돌봄교실','배정받은 시간에만 이용해요. 데려다줄 사람과 데리러 갈 사람도 필요해요.'],
  kin:['할머니','미리 말씀드린 날, 연달아 두 칸까지 부탁할 수 있어요. 기관에 할머니 연락처도 등록해요.'],
  sitter:['시간제 돌봄','예약해 둔 돌봄을 이용해요. 시간당 2만 원이며 최소 2시간부터 계산해요.'],
  flex:['근무 변경','미리 일을 넘긴 사람이 최대 2시간 일찍 퇴근해요.'],
  unpaid:['무급 휴가','한 사람이 하루 종일 돌보고 급여가 24만 원 줄어요. 다른 사람을 고르면 시간대별로 다시 정할 수 있어요.']
 }
 const puzzles={
  start:['어린이집 첫날, 오전 11시 하원','오늘은 적응 기간이라 점심 전에 끝나요. 누가 데리러 갈까요?','nursery'],
  summer:['수요일, 일찍 마치는 날','방학 중이라 통학차량이 일찍 와요. 오후 3시부터 누가 아이와 있을까요?','busstop'],
  project:['하필 오늘 오후에','건물 점검으로 오늘은 오후 2시 30분에 끝나요. 바뀐 근무표에 맞춰 하원할 사람을 정해요.','yard'],
  school:['첫 하교는 오전 11시','단축 수업이라 점심을 안 먹고 나와요. 누가 학교에 가고 누가 점심을 챙길까요?','gate'],
  break:['여름방학 첫 월요일','맞춤형 수업과 점심이 없는 날이에요. 누가 함께하고 무엇을 먹을지도 정해야 해요.','careclass']
 }
 const arr=(s,key=s.prompt?.key)=>{
  const back=jobTimes(s)
  let end=Math.min(...back),begin=key==='summer'?(s.flags.outside?900:960):key==='break'?540:key==='project'?870:660
  let limits=[begin]
  while(end-limits.at(-1)>120)limits.push(limits.at(-1)+120)
  limits.push(end)
  let periods=limits.slice(1).map((to,i)=>({from:limits[i],to,n:to-limits[i],label:clock(limits[i])+' – '+clock(to)}))
  let school=key==='school'||key==='break',seat=key==='break'?s.flags.summerSeat:key==='school'?s.flags.seat:'',club=!!seat
  const details=key==='summer'&&!s.flags.outside?['수요일, 일찍 마치는 날','오늘은 어린이집 통합보육이 오후 4시에 끝나요. 누가 데리러 갈까요?','nursery']:puzzles[key]
  let kinMid=s.flags.kinDay||s.home==='close'
  return {key,school,club,seat,back,title:details[0],body:details[1],place:details[2],end,begin,periods,total:end-begin,kinMid,until:club?(seat==='center'?1020:900):0}
 }
 function quote(s,puzzle,values,partial=false){
  let out={ok:true,done:true,why:'',coverage:0,delta:{},uses:[],paid:0,charges:[],transfers:0}
  let {periods,club,school,kinMid}=puzzle
  const fail=(why)=>Object.assign(out,{ok:false,why})
  if(!Array.isArray(values)||values.length!==periods.length)return fail('빈 시간표예요')
  let d={},n=0,hops=0,old=''
  for(let [i,x] of values.entries()){
   if(!x){out.done=false;if(!partial)return fail('비어 있는 시간을 맡아 주세요');continue}
   if(typeof x!=='string'||!Object.hasOwn(helper,x))return fail('다른 보호자를 골라 주세요')
   if(old&&old!==x)hops++
   old=x;n+=periods[i].n
  }
  out.coverage=n;out.transfers=hops
  if(values.includes('unpaid')&&values.some(t=>t!=='unpaid'))return fail('무급 휴가를 낸 사람이 하루 종일 맡아요')
  let costs=0
  for(let x of new Set(values)){
   if(!x)continue
   out.uses.push(x)
   let mine=periods.filter((_,i)=>values[i]===x),mins=sum(mine.map(p=>p.n))
   let from=mine[0].from,to=mine.at(-1).to
   if(to-from!==mins)return fail('같은 사람이 맡는 시간은 연속으로 골라 주세요.')
   if(x==='a'||x==='b'){
    if(s.points[x+'Off']<1)return fail((x==='a'?'내':'배우자')+' 반차를 다 썼어요')
    if(mins>240)return fail('반차 한 번으로는 4시간까지 가능해요')
    d=merge(d,{[x+'Off']:-1,[x+'Work']:-6,[x]:-Math.ceil(mins/42),bond:3})
    out.charges.push((x==='a'?'내':'배우자')+' 반차 1회')
   }else if(x==='sitter'){
    if(!s.help.service)return fail('이용이 확정된 돌봄이 없어요')
    let cash=2*Math.ceil(Math.max(120,mins)/60)
    costs+=cash;out.charges.push('돌봄 '+cash+'만 원')
    d=merge(d,{cash:-cash,a:2,b:2})
   }else if(x==='flex'){
    if(s.help.flex<1)return fail('미리 근무 인계가 필요해요')
    if(to!==puzzle.end||mins>120)return fail('퇴근 직전 2시간만 바꿀 수 있어요')
    const list=['a','b'].filter((t,i)=>!values.includes(t)&&puzzle.back[i]-from<=120)
    if(!list.length)return fail('반차를 쓰지 않은 사람 중 2시간 안에 올 수 있는 사람이 없어요')
    const who=list.length===1?list[0]:s.points.aWork>=s.points.bWork?'a':'b'
    d=merge(d,{[who+'Work']:-9,[who]:-4,bond:2})
    out.charges.push((who==='a'?'내':'배우자')+' 근무 변경 1회')
   }else if(x==='kin'){
    if(!s.points.kin||!kinMid)return fail('오늘은 할머니 일정이 있어요')
    if(mine.length>2||from<660||to>1020)return fail('할머니는 오전 11시부터 오후 5시 사이에 연달아 두 칸까지 맡을 수 있어요')
    d=merge(d,{kin:-1,bond:3});out.charges.push('가족 도움 1회 · 인계 등록')
   }else if(x==='club'){
    if(!school||!club)return fail('오늘 배정이 확인된 시간이 없어요')
    if(from<780||to>puzzle.until)return fail('돌봄교실은 13:00~'+clock(puzzle.until)+'에 이용할 수 있어요')
    d=merge(d,{meet:4,rest:-1})
    out.charges.push('배정 확인')
   }else if(x==='unpaid'){
    const who=s.points.a>=s.points.b?'a':'b'
    d=merge(d,{cash:-24,[who]:-5,[who+'Work']:-5,bond:5})
    out.charges.push((who==='a'?'내':'배우자')+' 무급 휴가 · 급여 24만 원 감소')
   }
  }
  if(costs>s.points.cash&&costs>0)return fail('시간제 돌봄 비용이 모자라요. 저금을 꺼낼 수 있어요')
  if(hops>1)d=merge(d,{rest:-(hops-1)*(s.traits.adapt<50?4:2),pair:-(hops-1)})
  if(values.includes('a')&&values.includes('b'))d=merge(d,{pair:6})
  if(out.done&&hops<=1)d=merge(d,{rest:4})
  out.delta=d
  return out
 }
 function placeCrew(values,index,x){
  if(x==='unpaid')return values.map(()=>'unpaid')
  let next=values.includes('unpaid')?values.map(()=>''):[...values]
  next[index]=x
  return next
 }
 function legal(s,p,values,index,x){
  let next=placeCrew(values,index,x)
  return quote(s,p,next,true)
 }
 // Every schedule consists of contiguous shifts. Price each physically possible
 // shift once per timetable, then filter out the contacts or hours this family lacks.
 const timetables=new Map()
 function timetable(s,p){
  const flags=[s.points.aWork>=s.points.bWork,s.points.a>=s.points.b,s.traits.adapt<50]
  const key=[p.begin,p.end,p.club,p.until,...p.back,...flags].join('/')
  if(timetables.has(key))return timetables.get(key)
  const z={...s,points:{...s.points,aOff:1,bOff:1,kin:1,cash:1000},help:{service:1,flex:1}},testP={...p,kinMid:true}
  const a=p.periods.map(()=>''),list=[]
  const possible=Object.keys(helper).filter(k=>k!=='unpaid'&&(k!=='club'||p.club))
  const saveRow=()=>{
   let q=quote(z,testP,a)
   if(!q.ok)return
   const {delta,transfers,uses}=q
   list.push({values:a.slice(),delta,transfers,uses,has:new Set(uses)})
  }
  const dfs=(i)=>{
   if(i===a.length){saveRow();return}
   for(const k of possible){
    if(a.includes(k))continue
    const from=p.periods[i].from
    for(let end=i;end<a.length;end++){
     let to=p.periods[end].to,minutes=to-from
     if(((k==='a'||k==='b')&&minutes>240)||(k==='kin'&&(from<660||to>1020||end-i>=2))||(k==='club'&&(from<780||to>p.until))||(k==='flex'&&minutes>120))break
     a[end]=k
     if(k!=='flex'||to===p.end)dfs(end+1)
    }
    a.fill('',i)
   }
  }
  dfs(0);a.fill('unpaid');saveRow()
  if(timetables.size>=72)timetables.delete(timetables.keys().next().value)
  timetables.set(key,list)
  return list
 }
 function routes(s,p){
  const pts=s.points
  return timetable(s,p).filter(({has,delta})=>{
   if(has.has('a')&&!pts.aOff||has.has('b')&&!pts.bOff)return false
   if(has.has('kin')&&(!p.kinMid||!pts.kin))return false
   if(has.has('sitter')&&(!s.help.service||pts.cash<-(delta.cash||0)))return false
   return !has.has('flex')||!!s.help.flex
  })
 }
 function suggested(s,p,way='read'){
  let ans=null,best=-Infinity
  for(let o of routes(s,p)){
    let v=o.delta
    let score=-(o.transfers*.6)+(v.cash||0)*(way==='save'?2:s.points.cash<100?1:.55)+(v.bond||0)*(way==='child'?1.3:.62)+(v.pair||0)*.86+(v.rest||0)*.52+(v.kin||0)*2
    for(let k of ['a','b'])score+=(v[k]||0)*(way==='rest'?2:s.points[k]<45?1.72:.58)+(v[k+'Off']||0)*(s.points[k+'Off']<3?8:4)+(v[k+'Work']||0)*(s.points[k+'Work']<38?1:.3)
    if(o.has.has('club'))score+=3
    if(score>best){best=score;ans=o.values}
  }
  return [...ans]
 }
 function settle(s,values,by='me'){
  if(s.stage!=='running'||s.prompt?.kind!=='rota')return false
  let p=arr(s),q=quote(s,p,values)
  if(!q.ok||!q.done)return false
  const delta=apply(s,q.delta)
  ledger(s,delta.cash,p.title)
  if(q.uses.includes('flex'))s.help.flex--
  if(q.uses.includes('sitter'))s.help.service--
  if(q.uses.includes('kin')){s.count.called++;s.flags.contact=true;s.flags.kinDay=true}
  const flow=values.filter((v,i)=>i===0||values[i-1]!==v).map(x=>x==='club'&&p.seat==='center'?'지역 센터':helper[x][0]).join(' → ')
  const note=q.uses.includes('kin')?'할머니가 가방을 챙겨 나서셨다. “나도 친구 만나야지. 다음엔 하루 전에만 알려 줘.”':q.uses.includes('club')?'아이 가방에 교실 이름과 만날 장소를 적은 쪽지를 넣어 뒀다.':q.uses.includes('flex')?'오늘 내 일을 맡아 준 동료에게 전화를 걸었다. 다음 주엔 내가 일찍 출근할 차례다.':q.uses.includes('unpaid')?'하루치 월급이 아깝긴 했다. 그래도 오늘은 시계를 안 보고 아이와 점심을 먹었다.':q.transfers<2?'낯익은 손을 잡고 계획대로 집으로 왔다.':'한 사람씩 바뀔 때마다 다음에 누가 오는지 다시 이야기했다.'
  const entry={d:s.d,key:p.key,by,flow,values:[...values],total:p.total,periods:p.periods,delta,transfers:q.transfers,description:note}
  s.meetings.push(entry)
  Y.logAction(s,['rota',s.d,[...values],by])
  s.latest={kind:'rota',by,title:'돌봄 일정 · '+duration(p.total),line:flow+'. '+note,delta,d:s.d,place:p.place}
  s.flags[p.key+'First']=values[0]
  s.flags[p.key+'Flex']=q.uses.includes('flex')
  s.flags[p.key+'Club']=q.uses.includes('club')
  s.flags[p.key+'Next']=values[1]||''
  s.flags[p.key+'Crew']=q.uses.includes('kin')?'kin':q.uses.includes('sitter')?'help':q.uses.includes('club')?'club':q.uses.includes('flex')?'flex':q.uses.includes('unpaid')?'day':'couple'
  s.prompt=null
  return s.latest
 }
 Object.assign(Y,{helper,puzzles,arr,quote,legal,placeCrew,routes,suggested,settle})
})(globalThis.Yuga);
