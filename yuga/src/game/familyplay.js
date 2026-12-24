/* The album is derived entirely from the ordinary calendar and action log.
   A save made before this chapter gets new invitations only after its last recorded tick. */
'use strict';
((Y)=>{
 const {familyPages,byPage,byMemory,at,weekDay,monthDay,menus}=Y
 const active=s=>s.tick>s.transition
 const familyGame=p=>p?.kind==='game'&&['family','bakery'].includes(p.key)
 const startDay=(s,t)=>typeof t.from==='number'?monthDay(s,t.from):at(s,t.from)
 const onTime=(s,t,d)=>!Y.holiday(s,d)&&weekDay(s,d)<5&&
   (t.id!=='wayhome'||!Y.recess(s,d))
 function dateNear(s,t){
  const d=at(s,t.day)
  const choices=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7].map(n=>n+d)
   .filter(d=>!['signal','clockout','wayhome'].includes(t.id)||onTime(s,t,d))
  const gap=d=>Math.min(...s.agenda.map(a=>Math.abs(a.d-d)))
  return choices.find(d=>gap(d)>2)??choices.find(d=>gap(d)>0)??choices[0]
 }
 function scheduleFamily(s){
  for(const page of familyPages){
   const d=dateNear(s,page)
   if(d>s.d)Y.add(s,d,'game','family',{occasion:page.id,priority:2})
  }
  Y.scheduleBakery(s)
 }
 const games=s=>s.through.filter(a=>a.memento)
 const familyTitle=p=>p.key==='family'?byPage[p.occasion].title:'용이 사는 빵집 · '+Y.bakeryDays[p.occasion]
 const ideaText=plan=>plan.includes('share')&&plan.includes('rest')?'교대·휴식 이틀, 둘 다 한 번씩 쉬기':
  plan.map(k=>({share:'둘 다 한 번씩 쉬기',rest:'교대·휴식 이틀',work:'업무 정리나 인계',pair:'대화나 둘의 저녁'})[k]||menus[k][0]).join(' + ')
 function meets(z,plan){return plan.every(k=>Y.matches(z,k))}
 const daysTogether=(s,c)=>s.prep[c.id]?.length||0
 function cause(s,c){
  if(!c.plan.length)return ''
  if(c.also?.[2](s))return c.also[1]
  if(daysTogether(s,c)>=2)return ideaText(c.plan)+' · 2주'
  return ''
 }
 const opportunity=(s,soon=false)=>s.agenda.find(a=>a.key==='family'&&
   (soon||s.d>=startDay(s,byPage[a.occasion])))
 function familyWeek(s,z){
  const a=opportunity(s)
  if(!a)return
  for(const c of byPage[a.occasion].choices){
   if(!c.plan.length||daysTogether(s,c)>=2||!meets(z,c.plan))continue
   ;(s.prep[c.id]??=[]).push(s.d)
  }
 }
 // Preserve a specific intention only while its matching page is still ahead.
 function aimFor(s,id){
  const a=opportunity(s)
  return a&&byPage[a.occasion].choices.find(c=>c.plan.length&&c.id===id)
 }
 function intention(s,page){
  return s.receipts.findLast(r=>r.b.aim&&page.choices.some(c=>c.id===r.b.aim))?.b.aim
 }
 function readyToPlan(s,a=opportunity(s)){
  if(!a||s.stage!=='running')return []
  const window=byPage[a.occasion],picked=intention(s,window)
  return window.choices.filter(c=>c.plan.length).map(c=>{
   const reason=cause(s,c),left=reason?0:2-daysTogether(s,c)
   const possible=!!reason||s.nextWeek+7*(left-1)<a.d
   return {c,reason,left,possible,picked:picked===c.id,d:a.d,title:window.title,plan:ideaText(c.plan)}
  })
 }
 function familyScene(s,p=s.prompt){
  if(!familyGame(p))return null
  if(p.key==='bakery')return Y.bakeryScene(s,p)
  const page=byPage[p.occasion],picked=intention(s,page)
  const children=page.choices.map(c=>{
   const reason=cause(s,c)
   return {id:c.id,icon:c.icon,label:c.label,reason,like:c.like,picked:picked===c.id,
    locked:!!c.plan.length&&!reason,hint:c.plan.length?ideaText(c.plan)+' · 2주':c.title}
  })
  return {...page,tone:'joy',kicker:'우리 집 놀이',body:page.voice(s),options:children}
 }
 const bonus={rest:{a:4,b:4,rest:3},work:{pair:5,aWork:3,bWork:3}}
 function familyAuto(s,p=s.prompt){
  if(p.key==='bakery')return Y.bakeryAuto(s,p)
  const open=familyScene(s,p).options.filter(o=>!o.locked)
  const score=o=>Number(o.picked)*10+(o.reason?2:0)+(s.board?.want===o.like?1:0)+
   (s.traits[Y.natural[o.like]]||34)/130+Y.draw(s,p.occasion+'.offer.'+o.id)
  return open.sort((a,b)=>score(b)-score(a))[0].id
 }
 function familyResult(s,p,id){
  if(typeof id!=='string')return
  if(p.key==='bakery')return Y.bakeryResult(s,p,id)
  const v=familyScene(s,p),option=v.options.find(c=>c.id===id&&!c.locked)
  if(!option)return
  const c=byMemory[id]
  return {d:s.d,key:p.key,occasion:p.occasion,answer:id,memento:id,choice:c.label,
   stamp:v.title,label:c.title,icon:c.icon,pose:c.pose,place:v.place,line:c.line,reason:option.reason,
   after:c.after,letter:c.letter,reply:c.reply,bonus:bonus[c.like]||{bond:4,[c.like]:4}}
 }
 function keepFamily(s,r,by){
  r.by=by
  if(r.memento){
   s.daysOut[r.memento]=s.d
   r.later=s.d+8+Math.floor(Y.draw(s,'post.'+r.memento)*5)
   s.deferred.push({d:r.later,line:r.after,keeps:r.memento})
  }
 }
 function markFamily(s,id){
  if(s.stage!=='running'||typeof id!=='string'||s.focus===id||id!==''&&!games(s).some(r=>r.memento===id))return false
  s.focus=id;Y.logAction(s,['focus',s.d,id]);return true
 }
 Object.assign(Y,{familyActive:active,familyGame,scheduleFamily,familyWeek,opportunity,readyToPlan,aimFor,
  familyTitle,familyScene,familyAuto,familyResult,keepFamily,markFamily,daysTogether,ideaText,
  familyMoments:games,planFits:meets,planReason:cause})
})(globalThis.Yuga);
