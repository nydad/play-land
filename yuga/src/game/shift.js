/* 하원 후의 빈 시간을 직접 메운다. 인계가 끝나지 않은 채 아이 혼자 남는 선택은 없다. */
'use strict';
((Y)=>{
 const {merge,cap,sum,clock,duration,apply,jobTimes,ledger,record,draw,price}=Y
 const helper={
  a:['내가','내가 반차를 내고 데리러 가요. 이어서 4시간까지 한 번에 맡아요.'],
  b:['배우자가','배우자가 반차를 내요. 이어서 4시간까지 한 번에 맡아요.'],
  club:['돌봄교실','배정까지 확인한 시간만 쓸 수 있어요. 시작과 끝에는 어른이 인계해요.'],
  kin:['할머니','가능하다고 약속한 시간에만 부탁해요. 이어서 두 칸까지예요. 인계 전 기관에 연락처도 등록해요.'],
  sitter:['연결된 돌봄','미리 연결해 둔 돌봄을 써요. 최소 2시간으로 계산해요.'],
  flex:['근무 변경','인수인계를 마친 쪽이 퇴근을 앞당겨요. 마지막 두 시간만 가능해요.'],
  unpaid:['하루 비우기','한 사람이 하루 일을 비워 모든 칸을 맡아요. 급여가 24만 원 줄어요. 다른 사람을 누르면 한 칸씩 다시 고를 수 있어요.']
 }
 const puzzles={
  start:['낮잠 전 아침반이 끝났다','첫 적응 날은 열한 시에 나와요. 짧게 인사한 뒤 가장 먼저 돌아올 사람을 정해요.','nursery'],
  summer:['수요일, 일찍 마치는 날','신청한 날 중 하루는 방학 중 차량 시간이 달라요. 오후 세 시부터 차례를 정해요.','busstop'],
  project:['하필 오늘 오후에','건물 점검으로 오늘만 두 시 반에 나와요. 달라진 근무표에서 먼저 퇴근할 사람까지 이어요.','yard'],
  school:['첫 수업이 끝나는 열한 시','급식과 평소 시간표는 아직이에요. 점심을 챙기는 어른부터 퇴근 후 만날 사람까지 직접 이어요.','gate'],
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
  const details=key==='summer'&&!s.flags.outside?['수요일, 일찍 마치는 날','어린이집 통합 보육을 마치는 날이에요. 원과 약속한 오후 네 시에 데리러 갈 사람을 골라요.','nursery']:puzzles[key]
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
  if(values.includes('unpaid')&&values.some(t=>t!=='unpaid'))return fail('하루를 비운 사람이 처음부터 끝까지 맡아요')
  let costs=0
  for(let x of new Set(values)){
   if(!x)continue
   out.uses.push(x)
   let mine=periods.filter((_,i)=>values[i]===x),mins=sum(mine.map(p=>p.n))
   let from=mine[0].from,to=mine.at(-1).to
   if(to-from!==mins)return fail(helper[x][0]+' 몫은 붙어 있는 시간으로 골라요')
   if(x==='a'||x==='b'){
    if(s.points[x+'Off']<1)return fail(helper[x][0]+' 쓸 반차가 없어요')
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
    if(!list.length)return fail('반차와 겹치지 않고 두 시간 안에 올 수 있는 사람이 없어요')
    const who=list.length===1?list[0]:s.points.aWork>=s.points.bWork?'a':'b'
    d=merge(d,{[who+'Work']:-9,[who]:-4,bond:2})
    out.charges.push((who==='a'?'내':'배우자')+' 근무 변경 1회')
   }else if(x==='kin'){
    if(!s.points.kin||!kinMid)return fail('오늘은 할머니 일정이 있어요')
    if(mine.length>2||from<660||to>1020)return fail('할머니가 가능한 시간은 11~17시 사이 두 칸까지예요')
    d=merge(d,{kin:-1,bond:3});out.charges.push('가족 도움 1회 · 인계 등록')
   }else if(x==='club'){
    if(!school||!club)return fail('오늘 배정이 확인된 시간이 없어요')
    if(from<780||to>puzzle.until)return fail('배정된 시간은 13시~'+clock(puzzle.until)+'예요')
    d=merge(d,{meet:4,rest:-1})
    out.charges.push('배정 확인')
   }else if(x==='unpaid'){
    const who=s.points.a>=s.points.b?'a':'b'
    d=merge(d,{cash:-24,[who]:-5,[who+'Work']:-5,bond:5})
    out.charges.push((who==='a'?'내가':'배우자가')+' 하루 비움 · 24만 원')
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
  const note=q.uses.includes('kin')?'할머니는 약속한 시간에 가방을 메고 자기 일정을 보러 나섰다.':q.uses.includes('club')?'낮에 쓴 교실과 마지막에 나올 문을 적어 줬다.':q.uses.includes('flex')?'업무를 대신한 동료에게 다음 주에 내가 받을 일을 물었다.':q.uses.includes('unpaid')?'하루치 수입을 비웠다. 아이에게는 온종일 함께 있는 날이 하나 생겼다.':q.transfers<2?'낯익은 손을 잡고 계획대로 집으로 왔다.':'한 사람씩 바뀔 때마다 다음에 누가 오는지 다시 이야기했다.'
  const entry={d:s.d,key:p.key,by,flow,values:[...values],total:p.total,periods:p.periods,delta,transfers:q.transfers,description:note}
  s.meetings.push(entry)
  Y.logAction(s,['rota',s.d,[...values],by])
  s.latest={kind:'rota',title:duration(p.total)+'을 이었다',line:flow+'. '+note,delta,d:s.d,place:p.place}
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
