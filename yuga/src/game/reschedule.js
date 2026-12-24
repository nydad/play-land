/* 새 약속을 위한 일정 미리 보기. 확인하기 전에는 달력, 돈, 약속 어느 것도 바꾸지 않는다. */
'use strict';
((Y)=>{
 const {available,summarize,matches,aimFor}=Y
 const paired=['aid','self','mate']
 function postponed(s){
  return Object.values(s.laterPlans).filter(r=>!s.contracts.some(p=>p.key===r.key))
   .sort((a,b)=>b.ended-a.ended)
 }
 function mayRetry(s,key){
  return typeof key==='string'&&!!key&&postponed(s).some(r=>r.key===key)
 }
 function retryFits(s,b){
  return mayRetry(s,b.retry)&&matches(summarize(s,b),b.retry)
 }
 function rebound(s,b){
  const slots=['home','self','book','mate','pair','sound','home']
  const j=Y.duty(s)
  const role=j?.check==='work'?'flex':'week'
  return {...b,dir:'easy',slots,role,fundRate:s.points.cash<85?0:b.fundRate}
 }
 // A family can try a goal with any of the starting schedules. Prefer small
 // edits; preserve a rest day, existing promise, work plan and exhibition.
 function adjustPlan(s,b,{aim,retry}){
  const goal=aim&&aimFor(s,aim)
  if(!goal&&!mayRetry(s,retry))return null
  if(goal&&Y.planReason(s,goal))return {...b,slots:[...b.slots],aim}
  const target=goal?goal.plan:[retry],z=summarize(s,b)
  const obligations=s.contracts.filter(c=>matches(z,c.key)).map(c=>c.key)
  if(b.retry&&retryFits(s,b))obligations.push(b.retry)
  const keepJob=Y.duty(s),keepArt=Y.artActive(s)&&Y.artMatch(s.studio.key,s.studio.way,z)
  const protect=keepJob&&Y.dutyMatch(keepJob,z)
  const want=s.m>=24&&z.wanted>=2
  const memo=new Set()
  let best=null,lowest=Infinity
  function solve(board,depth){
   const slots=board.slots,hash=slots.join(' ')
   if(depth>4||memo.has(hash))return
   memo.add(hash)
   const t=summarize(s,board)
   let k=target.find(k=>!matches(t,k))
   if(!k){
    if(obligations.some(v=>!matches(t,v)))return
    if(keepArt&&!Y.artMatch(s.studio.key,s.studio.way,t)||protect&&!Y.dutyMatch(keepJob,t))return
    if(want&&t.wanted<2||t.freeA<Math.min(z.freeA,1)||t.freeB<Math.min(z.freeB,1))return
    if(t.cost>z.cost&&s.points.cash<t.cost*4)return
    const score=depth*20+t.cost*.4-t.delta.pair-t.delta.rest-t.delta.bond
    if(score<lowest){best=board;lowest=score}
    return
   }
   if(k==='share')k=t.freeA?'mate':'self'
   if(k==='rest')k='home'
   for(let i=0;i<7;i++){
    const original=slots[i]
    if(original!==b.slots[i]||original===k||paired.includes(original)&&k!=='save')continue
    const value=k==='save'?(original==='aid'?(t.freeA>1?'mate':'self'):'home'):k
    if(k==='save'&&!Y.cost(s,original)||available(s,value,i,slots))continue
    const next=[...slots];next[i]=value
    solve({...board,slots:next},depth+1)
   }
  }
  solve({...b,slots:[...b.slots]},0)
  if(!best)return null
  return {...best,...(goal?{aim}:{retry})}
 }
 // A bad week needn't turn every subsequent week into a new loan. Re-price
 // the week before applying any effects. Never count cancelled paid care or
 // a missed class towards a promise or an exhibition.
 function trimWeek(s,b){
  let slots=b.slots
  if(!Y.familyActive(s))return {slots}
  const p=s.points,optional=new Set(['class','work','walk','make','meet'])
  const packed=slots.filter(k=>optional.has(k)).length
  const resting=packed>3&&Math.min(p.a,p.b,p.rest)<14
  if(resting){
   let spare=0
   const first=p.a<=p.b?'self':'mate',second=first==='self'?'mate':'self'
   const light=[first,second,'home','book','home']
   slots=slots.map(k=>optional.has(k)&&++spare>2?light[spare-3]:k)
  }
  const cost=slots.reduce((v,k)=>v+Y.cost(s,k),0)
  const saving=cost>0&&p.cash<cost
  if(saving)slots=slots.map(k=>k==='class'?'sound':k==='aid'?'home':k)
  return {slots,resting,saving}
 }
 function reducedNote(t){
  const text=[]
  if(t.resting)text.push('기운이 달려 이번 주엔 바쁜 저녁을 이틀로 줄였다.')
  if(t.saving)text.push('이번 주엔 돈 들 일이 없도록 집이나 동네에서 놀았다.')
  return text.join(' ')
 }
 Object.assign(Y,{postponed,mayRetry,retryFits,rebound,adjustPlan,trimWeek,reducedNote})
})(globalThis.Yuga);
