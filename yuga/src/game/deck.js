/* 카드의 등장 범위, 생활 단서, 앞선 선택과 뒤의 일. */
'use strict';
((Y)=>{
 const {db,cap,one,draw,pick,top,summarize,ageBand,roles,menus,terrain,record,monthDay,at,stamp,seasonName,workDay}=Y
 const cast={
  us:'둘이서',self:'나',mate:'짝',kid:'아이',gran:'할머니',gramps:'할아버지',nursery:'반짝반 선생님',teacher:'햇살반 선생님',guide:'담임 선생님',nurse:'간호사',doctor:'소아청소년과',coach:'센터 선생님',pal:'은재네',neighbor:'윤호네',boss:'팀장님',staff:'선배',friend:'은재',friend2:'윤호',classmate:'소라',seatmate:'준서',clerk:'안내 창구',care:'돌봄 선생님',group:'보호자 단체방',bank:'카드 알림',service:'돌봄 담당자'
 }
 const faces={gran:0,gramps:1,nursery:2,teacher:3,guide:4,doctor:5,nurse:6,coach:7,pal:8,neighbor:9,boss:10,staff:11,friend:12,friend2:13,classmate:14,seatmate:15,clerk:11,care:7,service:7}
 const profile=(s,k)=>k==='kid'?s.name:k==='self'?s.parent:k==='mate'?s.partner:cast[k]
 const topics=db.cases,slots={},all={},marks=Object.fromEntries(db.marks.map(x=>[x.slot,x])),ties={},groups={},choices={}
 for(const sc of db.stories){
  const mark=marks[sc.slot]
  if(!mark)throw Error('누락된 가족 달력 '+sc.slot)
  const [voice,form='scene']=(sc.voice||mark.voice).split('/')
  const x={...sc,origin:'fixed',place:mark.place==='-'?sc.place:mark.place,voice,form,topic:sc.topic||mark.topic,tone:sc.tone||mark.tone,link:mark.link}
  if(['wake-2','secondnight-2','lateawake-2','handoff-2','spit-4','feet-2','size-3','follow-3'].includes(x.id))x.tone='life'
  if(['roll-2','word-1','word-2','talk-1','follow-2','sound-2','twohundred-1'].includes(x.id))x.tone='joy'
  if(['roll-1','talk-2','talk-3','size-1','compare-1'].includes(x.id))x.tone='hard'
  x.place=({'size-3':'dentist','roll-1':'visit','roll-2':'mat','roll-3':'kitchen','talk-1':'check','talk-4':'check','word-2':'living','word-4':'kitchen','late-1':'workplace','late-2':'remote','clinic4-1':'visit','clinic4-2':'check','center-1':'center','center-2':'center','boost-1':'check','newclass-2':'playroom'})[x.id]||x.place
  if(['roll-2','roll-3','compare-2','respond-2'].includes(x.id)){x.voice='self';x.form='scene'}
  ;(slots[x.slot]??=[]).push(x);all[x.id]=x
 }
 const basics=Object.fromEntries(db.days.map(v=>[v.slot,v]))
 const pool=[]
 for(let x of db.extra){
  all[x.id]=x
  if(x.origin!=='pool')continue
  const tag=x.when?.find(k=>k.startsWith('slot=')||k.startsWith('link=')||k.startsWith('special='))
  if(!tag)pool.push(x)
  else{
   const [key,id]=tag.split('=')
   if(key==='slot'){x.slot=id;x.origin='fixed';(choices[id]??=[]).push(x)}
   if(key==='link'){x.origin='linked';(ties[id]??=[]).push(x)}
   if(key==='special'){
    x.origin='fixed';x.slot=id;x.link=x.when.find(k=>k.startsWith('prev='))?.slice(5)
    ;(groups[id]??=[]).push(x)
   }
  }
 }
 const past=(s,key)=>s.chosen[key]
 function test(s,rule,slot,z){
  if(!rule||rule==='*')return true
  if(rule.includes('&'))return rule.split('&').every(v=>test(s,v,slot,z))
  if(rule.includes('/'))return rule.split('/').some(v=>test(s,v,slot,z))
  if(rule[0]==='!')return !test(s,rule.slice(1),slot,z)
  if(rule==='wake')return draw(s,'night.'+slot)<Y.wakeChance(s,slot,z)
  let match=/^([\w.-]+)(=|<|>)([a-zA-Z0-9_.-]+)$/.exec(rule)
  if(match){
   let [,key,op,v]=match
   if(key.startsWith('until.')&&!s.agenda.some(x=>x.kind==='mark'&&x.key===key.slice(6)))return false
   let n=key.startsWith('count.')?s.count[key.slice(6)]||0:key.startsWith('action.')?all[s.chosen[key.slice(7)]?.id]?.options[s.chosen[key.slice(7)]?.i]?.code:key.startsWith('chance.')?Math.trunc(draw(s,'household.'+key.slice(7))*100):key==='wellDays'?s.d-(s.decisions.findLast(x=>['fever','absence','allergy'].includes(x.topic))?.d??-800):key.startsWith('until.')?s.agenda.find(x=>x.kind==='mark'&&x.key===key.slice(6))?.d-s.d:key==='kid'?s.kid:key==='parent'?(s.parent==='아빠'?'dad':'mom'):key==='work'?s.job:key==='home'?s.home:key==='m'?s.m:key==='grade'?Y.grade(s):key==='idea'?Y.idea(s):key==='pieces'?s.studio?.pieces.length:key==='schoolDays'?s.d-s.entry:key==='mon'?Y.parts(stamp(s))[1]:key==='fav'?top(s):key==='role'?s.board?.role:key==='dir'?s.board?.dir:key==='join'?s.join:key==='heat'?s.trouble?.heat:key.startsWith('p.')?s.points[key.slice(2)]:key.startsWith('f.')?s.flags[key.slice(2)]:key.startsWith('opt.')?s.chosen[key.slice(4)]?.i:key.startsWith('use.')?s.choiceCount[key.slice(4)]||0:Object.hasOwn(s.traits,key)?s.traits[key]:Object.hasOwn(s.points,key)?s.points[key]:s.pick[key]
   return op==='='?String(n)===v:op==='>'?n>+v:n<+v
  }
  if(['commute','shift','hybrid'].includes(rule))return s.job===rule
  if(['two','lean','close'].includes(rule))return s.home===rule
  if(rule==='weekday')return workDay(s,s.d)===s.d
  if(rule==='term')return s.d>=s.entry&&!Y.recess(s)
  if(rule==='vacant')return !!Y.recess(s)
  if(rule==='summerbreak')return Y.recess(s)==='여름방학'
  if(rule==='winterbreak')return Y.recess(s)==='겨울방학'||Y.recess(s)==='학년말 방학'
  if(rule==='holiday')return !!Y.holiday(s)
  if(rule==='dutyOK')return !!s.serviceTerm&&s.serviceTerm.met>=s.serviceTerm.target
  if(rule==='duty')return !!Y.duty(s)
  if(rule==='join')return !!past(s,'carestart')&&!past(s,'winter')&&s.d<s.entry
  if(rule==='school')return s.d>=s.entry
  if(rule==='night')return !!s.weeknotes.at(-1)?.night
  if(rule==='noisy')return s.flags.noisy>=s.w||!!z&&z.busy>=3
  if(rule==='strain')return !!s.alarms.a||!!s.alarms.b||!!s.alarms.pair
  if(rule==='service')return s.help.service>0
  if(rule==='flex')return s.help.flex>0
  if(rule==='friend')return s.points.net>0
  if(rule==='debt')return s.points.cash<0
  if(rule==='moving')return canWalk(s)
  if(rule==='step')return s.d>=s.entry-100
  if(rule==='clear')return !s.trouble
  if(rule==='near')return s.points.kin>0
  if(rule==='grand')return s.home==='close'||s.points.kin>0
  if(rule==='any')return true
  if(rule==='awake')return s.count.wakes>0
  if(rule==='kindergarten')return s.pick.joinKind===1&&!!past(s,'newclass')&&test(s,'join')
  if(rule==='nursery')return test(s,'join')&&(s.pick.joinKind!==1||!past(s,'newclass'))
  if(rule==='proof')return !!s.flags.proof
  if(rule.startsWith('flag.'))return !!s.flags[rule.slice(5)]
  if(rule.startsWith('s.'))return seasonName(stamp(s))===({spring:'봄',summer:'여름',autumn:'가을',winter:'겨울'})[rule.slice(2)]
  if(rule.startsWith('promise.'))return s.contracts.some(p=>p.key===rule.slice(8))
  if(Object.hasOwn(roles,rule))return s.board?.role===rule
  if(Object.hasOwn(menus,rule))return (z?.how[rule]||0)>0||top(s)===rule
  return !!s.chosen[rule]||!!s.used[rule]
 }
 // Narrative branch dates help the illustrations and later references agree. They are not clinical cut-offs.
 function walkMonth(s){return s.traits.walk<18?20+Math.floor(draw(s,'step.later')*6):s.traits.walk<38?18:s.traits.walk<55?15:13}
 function canWalk(s){return s.m>=walkMonth(s)}
 const regularPlaces=new Set('office meeting workplace canteen remote commute nursery class kindergarten lunchroom naproom careclass desk hall'.split(' '))
 const dayDuty=new Set('teacher nursery guide boss staff clerk care service'.split(' '))
 function dailyRule(r){
  const w=r.when||[]
  if(w.includes('anyday'))return ''
  const day=w.find(t=>/^day=[0-6]$/.test(t))
  if(day)return day
  if(w.includes('offday'))return 'off'
  if(w.includes('?term')||w.includes('?weekday')||w.includes('weekday')||dayDuty.has(r.voice)||regularPlaces.has(r.place)||w.includes('?nursery')&&r.place==='yard')return 'work'
  return ''
 }
 function dayFor(s,r,d){
  const rule=dailyRule(r)
  if(!rule)return d
  const w=Y.weekDay(s,d)
  if(rule==='off')return w>4?d:d+5-w
  if(rule==='work'){
   d=workDay(s,d)
   if(r.when?.includes('?term'))while(Y.recess(s,d))d=workDay(s,d+1)
   return d
  }
  const goal=Number(rule.at(-1))
  d+=(goal-w+7)%7
  while(goal<5&&Y.holiday(s,d))d+=7
  return d
 }
 // A reply needs a date compatible with the school day, weekend, or shift its scene describes.
 function replyDay(s,r,d,end,from=s.d+1){
  const day=dayFor(s,r,Math.max(d,from))
  if(day<=end)return day
  for(let k=end;k>=from;k--)if(dayFor(s,r,k)===k)return k
  return null
 }
 function eligible(s,r,z,checkAge=true){
  if(Y.earlyCalendar(s)){
   if(/^drawer-|^child-(temp|close|night|remote|park|meter|picture|topup|note|fare|chair|read)$/.test(r.id)||r.id==='spit-ink'||r.id==='recover-team')return false
   if(r.id==='tiny-200')return test(s,'hundred=1&sense<59')
   if(r.id==='tiny-carrot')return test(s,'!hundred=1')
  }
  return (!checkAge||(s.m>=r.lo&&s.m<=r.hi))&&(!r.when||r.when.every(t=>t[0]!=='?'||test(s,t.slice(1),r.id,z)))
 }
 const seasonKeys={blossom:'봄',green:'여름',leaves:'가을',snow:'겨울',sea:'여름',rainy:'여름',pool:'여름'}
 const ageclass=(s)=>s.d>=s.entry?'school':s.m>=36?'young':s.m>=12?'toddler':'baby'
 // What the family actually did changes its next opportunities. Health and
 // developmental concerns never use this interest weighting.
 const patterns=[
  ['산책과 바깥 놀이','+walk p.walk','nature move seasons route'],
  ['함께 읽은 이야기','+book p.book','story why pretend'],
  ['손으로 만든 물건','+make p.make','creative focus pretend'],
  ['함께 낸 소리','+sound p.sound','stage sound smile'],
  ['같이 놀 친구','+meet p.meet','friends help center pals shy'],
  ['업무를 조정한 날','F G W J X XX AA BB cut.flex p.work','office hybrid shift handoff'],
  ['익숙해진 사람들','E M K GG JJ C cut.service','kin help center shared'],
  ['둘이 나눈 시간','D T TT p.share p.pair','pair shared home'],
  ['살림살이를 바꾼 날','HH VV AA BB U p.save','money'],
  ['여유를 둔 저녁','R S Q p.rest','home less alone story']
 ].map(([label,cause,list])=>({label,cause:new Set(cause.split(' ')),topics:list.split(' ')}))
 const connects=Object.fromEntries(Object.keys(topics).map(k=>[k,patterns.filter(r=>r.topics.includes(k))]))
 function trail(s,r){
  if(Y.earlyCalendar(s)||r.origin!=='pool'||!connects[r.topic]?.length)return
  for(let i=s.decisions.length-1;i>=0;i--){
   const d=s.decisions[i],gap=s.d-d.d
   if(gap>56)break
   if(!gap||d.topic===r.topic)continue
   const o=all[d.id].options[d.i]
   const link=connects[r.topic].find(a=>a.cause.has(o.code)||o.mods?.some(t=>a.cause.has(t)))
   if(link)return {label:link.label,gap,prior:whose(s,d.key)}
  }
 }
 function weight(s,r,z,urgent=false){
  const c=topics[r.topic],when=r.when||[]
  let n=10
  if(c)for(let t of c.boost)if(test(s,t,r.id,z))n+=6
  for(let t of when)if(t[0]==='+'&&test(s,t.slice(1),r.id,z))n+=27
  if(seasonKeys[r.place])n*=seasonName(stamp(s))===seasonKeys[r.place]?1.9:.42
  if(s.previous.includes(r.id)&&!urgent)n*=.075
  let last=s.decisions.slice(-6)
  if(!urgent){
   const link=trail(s,r)
   if(link)n*=link.gap<=21?2.55:1.67
   if(last.some(a=>a.topic===r.topic))n*=.32
   if(last.at(-1)?.tone==='hard')n*=r.tone==='joy'?2.35:r.tone==='hard'?.09:.77
   if(!last.slice(-3).some(a=>a.tone==='joy')&&r.tone==='joy')n*=5
   if(last.slice(-2).every(a=>a.tone==='joy')&&r.tone==='joy')n*=.25
   if(s.trouble&&r.tone==='hard')n*=.21
   if(r.tone==='joy')n*=1.28
   if(r.hi-r.lo<10)n*=1.52
   else if(r.hi-r.lo>48)n*=.63
   if(last.some(a=>a.place===r.place))n*=.66
   if(r.routes&&s.reply.length>=3)n*=.3
   if(s.trouble&&r.topic===({dawn:'night',bridge:'leave',door:'cling',plate:'meal',granny:'kin',bank:'money',twojobs:'pair',hurry:'office',sand:'friends',torch:'media',show:'stage',schoolroad:'route'})[s.trouble.key])n*=.14
  }
  return n
 }
 function findPool(s){
  const z=summarize(s),seen=s.used
  const end=(s.after?s.finish:s.entry)-2
  const a=pool.filter(r=>!seen[r.id]&&eligible(s,r,z)&&dayFor(s,r,s.d)===s.d&&
   (!r.routes||s.d+8<=end&&Object.values(r.routes).every(id=>dayFor(s,all[id],s.d+4)<=end)))
  if(!a.length)return
  let list=a,prior=s.decisions.slice(-3),quiet=prior.length>=2&&!prior.some(d=>d.tone==='joy')
  if(quiet){
    const joys=a.filter(r=>r.tone==='joy')
    if(joys.length)list=joys
  }
  const followers=s.count.other%5<2&&s.reply.length<=2&&s.d+47<(s.after?s.finish:s.entry)
  const targets=list.filter(r=>!!r.routes===followers)
  if(targets.length)list=targets
  return pick(s,'event.at.'+s.d,list,r=>weight(s,r,z))
 }
 function mark(s,key){
  if(groups[key])return drawFrom(s,key,groups)
  let r=slots[key].find(x=>test(s,x.id==='twohundred-1'&&Y.earlyCalendar(s)?'hundred=1&sense<59':x.rule,key))
  if(!r)throw Error('달력의 빈칸 '+key)
  const alt=choices[key]
  if(alt){
   const z=s.board?summarize(s):null,open=alt.filter(x=>eligible(s,x,z))
   if(open.length)r=pick(s,'alternate.'+key,open.some(x=>x.when.includes('prefer'))?open.filter(x=>x.when.includes('prefer')):[r,...open],x=>weight(s,x,z))
  }
  return r
 }
 function drawFrom(s,id,bucket,tags=''){
  const z=s.board?summarize(s):null,a=(bucket[id]||[]).filter(x=>!s.used[x.id]&&eligible(s,x,z,bucket===groups))
  const preferred=a.filter(x=>x.when?.includes('prefer'))
  return pick(s,'fixed.'+id+tags,preferred.length?preferred:a,x=>weight(s,x,z,true))
 }
 function whose(s,key){
  let c=past(s,key)
  if(!c)return null
  let r=all[c.id]
  return {title:r.title,day:c.d,label:r.options[c.i].label,id:c.id,index:c.i}
 }
 const marked=Object.keys(slots)
 const weekdays=new Set('paper vaccine leave wait respond return carestart follow talk late sickcall clinic4 size lastcheck schoolcare visit confirm notice newclass boost lunch alone buddy redbag second winter summermeal summer sport lastparty quarrel roll eat potty friend tie decision vacation'.split(' '))
 function dates(s){
  const rows=marked.map(key=>{
   let d=at(s,slots[key][0].anchor)
   if(key==='handoff')d=Math.max(d,at(s,'JOIN')+4)
   if(key==='late')d=Math.max(d,at(s,'JOIN')+12)
   if(key==='sickcall')d=Math.max(at(s,'JOIN')+25,monthDay(s,20+Math.floor(draw(s,'fever.date')*5))+Math.floor(draw(s,'fever.day')*21))
   if(weekdays.has(key))d=workDay(s,d)
   if(['center','center2'].includes(key)){
    while(Y.holiday(s,d))d++
   }
   if(key==='sickcall'){
    while(workDay(s,d+1)!==d+1)d=workDay(s,d+1)
   }
   return {d,key,kind:'mark'}
  })
  rows.find(r=>r.key==='recover').d=rows.find(r=>r.key==='sickcall').d+1
  for(let [key,set] of Object.entries(groups)){
   if(Y.earlyCalendar(s)&&['talkDay','third','oldBox','wishBox','relayNight','nextRing','askBaby'].includes(key))continue
   const anchor=set.find(v=>v.when?.some(q=>q.startsWith('at=')))?.when.find(q=>q.startsWith('at='))?.slice(3)
   if(!anchor)throw Error('날짜를 정하지 않은 장면 '+key)
   if(anchor==='WALK'&&s.traits.walk>=18)continue
   if(anchor==='TURN'&&s.traits.roll>=35)continue
   const d=anchor==='WALK'?monthDay(s,walkMonth(s))+3:anchor==='TURN'?monthDay(s,7)+11+Math.floor(draw(s,'turn.additional')*39):at(s,anchor)
   const appointment=set.some(t=>t.when?.includes('weekday'))
   rows.push({d:appointment?workDay(s,d):d,key,kind:'mark'})
  }
  return rows.filter(v=>v.d<s.finish||v.d===s.finish&&(v.key==='back'||Y.earlyCalendar(s))).sort((a,b)=>a.d-b.d)
 }
 Object.assign(Y,{trail,dailyRule,dayFor,replyDay,basics,cast,faces,profile,topics,all,slots,pool,ties,groups,marks,choices,past,test,eligible,weight,findPool,mark,drawFrom,whose,canWalk,walkMonth,dates,ageclass})
})(globalThis.Yuga);
