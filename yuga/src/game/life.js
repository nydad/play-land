/* 일주일이 끝나면 그 집에서 실제로 가능했던 저녁과 연락을 한 번만 꺼낸다. */
'use strict';
((Y)=>{
 const {db,cap,draw,pick,test,menus,at,top,age,terrain,say}=Y
 const headings={
  bit:'잠깐의 일기',night:'불을 낮춘 밤',start:'처음 맞는 하루',two:'우리 둘의 시간',care:'오가는 길',club:'다 같이 모여서',workday:'출근과 퇴근',kitchen:'먹고 치우고',idea:'뜻밖의 발견',word:'요즘 하는 말',joy:'같이 웃은 날',single:'서로 챙긴 저녁',eight:'학교가 끝나고',classroom:'교실에서',season:'창밖에',after:'기다리던 소식'
 }
 const groups=Array.from({length:106},()=>[])
 for(let [id,r] of db.stroll.entries()){
  let [action,rule='']=r.action.split('?')
  for(let m=r.lo;m<=r.hi;m++)groups[m].push({...r,id,action,rule})
 }
 function fit(s,r,frame){
  let a=r.action
  if(a==='night'&&!frame.night)return false
  if(a==='single'&&!frame.z.freeA&&!frame.z.freeB)return false
  if(a==='care'&&!test(s,'join'))return false
  if((a==='classroom'||a==='eight')&&s.d<=s.entry)return false
  if((a==='classroom'||a==='eight')&&(Y.recess(s)||s.d-s.entry<8))return false
  if(a==='workday'&&s.m<s.join)return false
  if(Object.hasOwn(menus,a)&&!frame.z.how[a])return false
  if(r.rule&&!test(s,r.rule,'life',frame.z))return false
  return true
 }
 function score(s,r,z){
  let n=1.1
  if(r.action==='night')n+=5.5
  if(r.rule)n+=2.7
  if(Object.hasOwn(menus,r.action))n+=Math.min(3,z.how[r.action])+.44+Number(r.action===s.board.want)
  if(r.action==='care'||r.action==='classroom')n+=.8
  if(r.hi===s.m)n+=1.5
  if(r.action==='joy')n+=.95
  if(r.hi-r.lo<6)n+=3
  if(r.lo<=1&&r.hi>40)n*=.35
  const last=s.weeknotes.at(-1)
  if(last?.action===r.action)n*=.32
  if(last?.place===r.place)n*=.52
  return n
 }
 function weeklyPick(s,frame){
  let prev=s.life,matched=[],recur=[]
  for(let r of groups[s.m]){
   if(!fit(s,r,frame))continue
   if(prev[r.id])recur.push(r)
   else matched.push(r)
  }
  if(matched.length)return pick(s,'beat.'+s.w,matched,r=>score(s,r,frame.z))
  return recur.sort((a,b)=>prev[a.id]-prev[b.id])[0]||{id:-1,place:'living',pose:'auto',action:'bit',text:'@의 얼굴을 보고 이번 주 사진을 한 장 골라 두었다.'}
 }
 function drain(s){
  let arrived=[],future=[]
  for(let p of s.deferred){
   if(p.d<=s.d){s.crumbs.push(p);arrived.push(p)}
   else future.push(p)
  }
  s.deferred=future
  return arrived
 }
 function addBeat(s,frame){
  const fresh=drain(s)
  let r=weeklyPick(s,frame)
  const it=r.action
  const title=headings[it]||menus[it]?.[0]||'한 주의 기록'
  const tone=['idea','joy','class','sound','make','walk','meet','book','word'].includes(it)?'joy':'life'
  s.life[r.id]=s.w
  const v={d:s.d,night:frame.night,line:r.text,title,action:it,beat:r.id,place:r.place,pose:r.pose,tone,notes:frame.notes.slice(),delta:frame.delta}
  if(frame.z.effective){v.adjusted=Y.reducedNote(frame.z);v.evenings=frame.z.effective}
  if(fresh.length){
   const carry=fresh.find(p=>p.from)||fresh[0]
   v.extra=carry.line
   if(carry.from)v.from=carry.from.id
   for(let m of fresh)if(m!==carry)v.notes.push(m.line)
  }
  s.weeknotes.push(v)
  return v
 }
 Object.assign(Y,{lifeGroups:groups,weeklyPick,addBeat,drain})
})(globalThis.Yuga);
