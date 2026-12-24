/* 육아 1회차 · 달력과 가족. UTC 자정으로만 계산한다. */
'use strict';
globalThis.Yuga = ((db) => {
 const DAY=86400000, cap=(n,min=0,max=100)=>Math.max(min,Math.min(max,n))
 const sum=a=>a.reduce((n,x)=>n+x,0), pad=n=>('0'+n).slice(-2)
 const iso=d=>new Date(d).toISOString().slice(0,10)
 const parts=t=>{let d=new Date(t);return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()]}
 const stamp=(s,d=s.d)=>s.birth+d*DAY
 function monthDay(s,n){
  let [y,m,d]=parts(s.birth)
  return (Date.UTC(y,m-1+n,Math.min(d,new Date(Date.UTC(y,m+n,0)).getUTCDate()))-s.birth)/DAY
 }
 function monthNo(s,d=s.d){
  const a=parts(s.birth),b=parts(stamp(s,d)),n=12*(b[0]-a[0])+b[1]-a[1]
  return n-Number(d<monthDay(s,n))
 }
 function date(s,d=s.d,long=false){
  let [y,m,t]=parts(stamp(s,d))
  return (long?y+'년 ':'')+m+'월 '+t+'일'
 }
 const year=(s,d=s.d)=>parts(stamp(s,d))[0]
 const weekDay=(s,d=s.d)=>(new Date(stamp(s,d)).getUTCDay()+6)%7
 const closed=new Map(Object.entries(db.holidays).map(([d,t])=>[Date.parse(d+'T00:00:00Z'),t]))
 const holiday=(s,d=s.d)=>closed.get(stamp(s,d))||''
 function workDay(s,d){
  while(weekDay(s,d)>4||holiday(s,d))d++
  return d
 }
 // 학사일정은 가상 학교의 연간계획이다. 시작과 끝이 모두 포함된 휴업일을 따로 둔다.
 function grade(s,d=s.d){
  if(d<s.entry)return 0
  if(d<workDay(s,at(s,'Y8.03.07')))return 1
  if(d<workDay(s,at(s,'Y9.03.05')))return 2
  return 3
 }
 function recess(s,d=s.d){
  if(d<s.entry)return ''
  const n=year(s,d)-year(s,0)
  if(d>=at(s,'Y'+n+'.7.22')&&d<workDay(s,at(s,'Y'+n+'.8.29')))return '여름방학'
  if(d>=at(s,'Y'+n+'.12.31')||d<workDay(s,at(s,'Y'+n+'.01.25')))return '겨울방학'
  if(n>7&&d>=at(s,'Y'+n+'.02.13')&&d<workDay(s,at(s,'Y'+n+(n===8?'.3.7':'.3.5'))))return '학년말 방학'
  return ''
 }
 function age(s,d=s.d,short=false){
  let m=monthNo(s,d)
  if(!d)return '태어난 날'
  // Count keepsake days from the date of birth inclusive. Check-up windows
  // and monthly age use elapsed calendar time, calculated separately above.
  if(m<2||[99,199,299,999].includes(d))return (d+1).toLocaleString('ko-KR')+'일째'
  if(m<36)return (short?'':'생후 ')+m+'개월'
  return '만 '+Math.floor(m/12)+'세'+(short||! (m%12)?'':' '+(m%12)+'개월')
 }
 function at(s,anchor){
  let m
  if(typeof anchor==='number')return anchor
  if(anchor==='JOIN')return workDay(s,monthDay(s,s.join)+3)
  if((m=/^D(-?\d+)$/.exec(anchor)))return +m[1]
  if((m=/^M(\d+)(?:\+(\d+))?$/.exec(anchor)))return monthDay(s,+m[1])+(+m[2]||0)
  if((m=/^E(-?\d+)$/.exec(anchor)))return s.entry+ +m[1]
  if((m=/^Y(\d+)\.(\d+)\.(\d+)$/.exec(anchor)))return (Date.UTC(year(s,0)+Number(m[1]),+m[2]-1,+m[3])-s.birth)/DAY
  throw Error('기준일 확인 '+anchor)
 }
 // A year in the notebook is a calendar year. The month a window opens
 // belongs to this family's birth date. These are reminders, not appointments.
 function yearbook(s){
  const marks=[[0,'태어난 날'],[49,'50일'],[99,'백일'],[199,'200일'],[299,'300일'],[999,'1,000일'],[s.entry,'첫 등교']]
  for(let i=1;i<=8;i++)marks.push([monthDay(s,i*12),i===1?'첫돌':'만 '+i+'세 생일'])
  marks.sort((a,b)=>a[0]-b[0])
  const checks=db.health.filter(t=>['검진','구강','접종'].includes(t.group))
   .map(t=>({id:t.id,d:at(s,t.anchor),title:t.title,when:t.when})).sort((a,b)=>a.d-b.d)
  return db.years.flatMap((r,i)=>{
   const start=Math.max(0,at(s,'Y'+i+'.1.1')),end=Math.min(s.finish,at(s,'Y'+i+'.12.31'))
   if(start>end)return []
   const take=d=>d>=start&&d<=end
   const short=m=>!m?'생후 1개월 미만':m<12?'생후 '+m+'개월':'만 '+Math.floor(m/12)+'세'+(m%12?' '+m%12+'개월':'')
   const range=[start===0?'출생':short(monthNo(s,start)),short(monthNo(s,end))]
   const a=monthNo(s,start),b=monthNo(s,end)
   const age=end===0?'태어난 날':!b?'생후 1개월 미만':b<36?
    (a?'생후 '+a:start?'첫 달':'출생')+'~'+b+'개월':[...new Set(range)].join('~')
   const y=year(s,start)
   return [{...r,age,period:y+'년',year:y,start,end,current:take(s.d),
    marks:marks.filter(([d])=>take(d)),checks:checks.filter(t=>take(t.d))}]
  })
 }
 // All random draws are keyed to the situation. Inspecting previews never spends a draw.
 function roll(seed,key){
  let n=1779033703^seed
  for(let i=0;i<key.length;i++){n=Math.imul(n^key.charCodeAt(i),3432918353);n=n<<13|n>>>19}
  n=Math.imul(n^(n>>>16),2246822507);n=Math.imul(n^(n>>>13),3266489909)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 const draw=(s,key)=>roll(s.seed,key)
 const one=(s,key,items)=>items[Math.floor(draw(s,key)*items.length)]
 function pick(s,key,items,weight){
  const weights=items.map((o,i)=>Math.max(0,weight(o,i)))
  let target=draw(s,key)*sum(weights)
  for(let i=0;i<items.length;i++){target-=weights[i];if(target<0)return items[i]}
  return items.at(-1)
 }
 // All balances and expenses in the engine use 만 원. Keep the unit on screen.
 const won=n=>Math.round(n)===0?'0원':Math.round(n).toLocaleString('ko-KR')+'만 원'
 const price=n=>(Math.round(n)>0?'+':'')+won(n)
 const clock=n=>Math.floor(n/60)+':'+pad(n%60)
 const duration=n=>(n>=60?Math.floor(n/60)+'시간':'')+(n%60?(n>=60?' ':'')+n%60+'분':n?'':'0분')
 const seasonName=t=>['겨울','봄','여름','가을'][Math.floor((parts(t)[1]%12)/3)]
 function ends(name){
  const n=name.charCodeAt(name.length-1)
  if(n>=44032&&n<=55203)return (n-44032)%28
  if(/[l]$/i.test(name))return 8
  return /(?:ng|m|n|k|p|t)$/i.test(name)?1:0
 }
 function particle(name,post){
  const n=ends(name)
  return name+({는:n?'은':'는',은:n?'은':'는',가:n?'이':'가',이:n?'이':'가',를:n?'을':'를',을:n?'을':'를',과:n?'과':'와',와:n?'과':'와',야:n?'아':'야',아:n?'아':'야',로:n&&n!==8?'으로':'로',랑:n?'이랑':'랑',에게:n?'이에게':'에게',한테:n?'이한테':'한테'}[post]||post||'')
 }
 const spouse=s=>s?.partner==='엄마'?'아내':'남편'
 function say(s,line=''){
  const child=ends(s.name)&&/[가-힣]$/.test(s.name)?s.name+'이':s.name
  return line.replaceAll('{돌잡이}',globalThis.Yuga.toys?.[s.flags?.toy]?.[0]||'돌잡이 물건').replace(/\{배우자\}(이었다|였다|[은는이가와과을를로랑])?/gu,(_,p)=>p==='이었다'||p==='였다'?spouse(s)+(ends(spouse(s))?'이었다':'였다'):particle(spouse(s),p))
    .replace(/@(이었다|였다|이다|다|에게|한테|[는은가이를을과와야아로랑의도])/gu,(_,p)=>{
     if(p==='였다'||p==='이었다')return s.name+(ends(s.name)?'이었다':'였다')
     if(p==='다'||p==='이다')return s.name+(ends(s.name)?'이다':'다')
     if('야아로'.includes(p))return particle(s.name,p)
     if(p==='한테'||p==='에게')return child+p
     return particle(child,p)
    })
    .replaceAll('@',s.name)
    .replaceAll('{나}',s.parent).replaceAll('{짝}',s.partner).replaceAll('{아이}',s.name)
 }
 const jobs={
  commute:{name:'둘 다 출근',when:'18:45 · 19:00',desc:'둘 다 오후 6시에 퇴근해요. 나는 버스를 갈아타고, 배우자는 지하철을 타요.',back:[1125,1140],income:590,fixed:491,flex:[3,2]},
  hybrid:{name:'재택과 출근',when:'18:10 · 19:10',desc:'나는 주 3일 재택근무를 해요. 회의하는 동안엔 아이를 봐 줄 사람이 필요해요.',back:[1090,1150],income:554,fixed:469,flex:[5,2]},
  shift:{name:'교대근무',when:'16:50 · 21:00',desc:'먼저 퇴근한 사람이 아이를 데리러 가요. 일주일마다 근무 시간이 바뀌어요.',back:[1010,1260],income:610,fixed:500,flex:[2,4]}
 }
 const homes={
  close:{name:'할머니 댁까지 5분',desc:'외할머니가 걸어서 5분 거리에 살아요. 부탁드리기 전에 할머니 일정도 확인해야 해요.',cash:365,kin:3,offset:-12},
  two:{name:'우리 둘이서',desc:'근처에 친척이 없어요. 대신 돌봄 비용으로 쓸 돈을 미리 모아 뒀어요.',cash:510,kin:0,offset:0},
  lean:{name:'이사한 지 한 달',desc:'이사하면서 산 가전제품 할부가 2년 남았어요. 이웃과는 아직 인사만 하는 사이예요.',cash:245,kin:0,offset:0}
 }
 const traitsName=Object.fromEntries(db.signals.map(t=>[t.id,t.axis]))
 const terrain={rest:'편안함',bond:'교감',a:'내 기운',b:'배우자 기운',pair:'둘 사이',cash:'통장',aOff:'내 반차',bOff:'배우자 반차',aWork:'내 업무 여유',bWork:'배우자 업무 여유',kin:'가족 도움',net:'이웃 도움',fund:'돌봄 저금',walk:'산책',book:'이야기',make:'만들기',sound:'소리',meet:'어울리기'}
 const interests=['walk','book','make','sound','meet']
 const natural={walk:'move',book:'listen',make:'focus',sound:'sense',meet:'approach'}
 const config=(key,choices,d)=>Object.hasOwn(choices,key)?key:d
 function init(o={}){
  const kid=o.kid==='maru'?'maru':'bomi', job=config(o.job,jobs,'commute'),home=config(o.home,homes,'two')
  const dob=o.dob||'2026-07-01',birth=Date.parse(dob+'T00:00:00Z')
  if(!/^2026-\d\d-\d\d$/.test(dob)||!Number.isFinite(birth)||iso(birth)!==dob)throw Error('2026년의 생일을 확인해 주세요.')
  const seed=cap(Math.round(Number(o.seed)||167),1,999999),name=String(o.name||'').trim().normalize('NFC').replace(/[^가-힣a-zA-Z]/g,'').slice(0,6)||(kid==='bomi'?'봄이':'마루')
  const traits=Object.fromEntries(db.signals.map(t=>[t.id,1+Math.floor(roll(seed,'t.'+t.id)*100)]))
  const parent=o.parent==='아빠'?'아빠':'엄마',partner=parent==='아빠'?'엄마':'아빠'
  let s={v:2,transition:o.transition??0,early:o.early===true,prep:{},daysOut:{},laterPlans:{},mended:[],focus:'',taste:o.taste===1?1:2,seed,kid,parent,partner,name,dob,birth,traits,job,home,turn:cap(Math.trunc(o.turn||1),1,9999),join:16,
   d:0,m:0,w:0,nextWeek:7,nextMonth:0,entry:0,finish:0,after:false,stage:'running',prompt:null,
   points:{rest:72,bond:58,a:73,b:74,pair:70,cash:homes[home].cash,aOff:8,bOff:8,aWork:62,bWork:64,kin:homes[home].kin,net:0,fund:0,walk:0,book:0,make:0,sound:0,meet:0},
   previous:Array.isArray(o.previous)?[...new Set(o.previous)]:[],pick:{},chosen:{},used:{},choiceCount:{},themes:{},flags:{},alarms:{},months:[],weeknotes:[],
   trouble:null,arcs:[],contracts:[],done:[],through:[],meetings:[],photos:[],calls:[],receipts:[],saved:[],actions:[],tick:0,positions:[],promises:[],messages:[],ledger:[],
   votes:{},support:{},delivery:[],deferred:[],queue:[],reply:[],stamps:{},decisions:[],latest:null,board:null,revision:-1,
   count:{wakes:0,kept:0,changed:0,called:0,own:0,bill:0,errand:0,skips:0,alarms:0,other:0,drops:0},
   mood:'',press:{},tops:{},fundRate:0,help:{near:0,service:0,flex:0},bondKey:'',debtPaid:0,carried:0,manualMonth:-1}
  s.entry=workDay(s,at(s,'Y7.3.3'))
  s.finish=at(s,'M105')
  return s
 }
 const earlyCalendar=s=>s.early&&s.tick<=s.transition
 const curve=(s,key)=>s.points[key]||0
 const top=(s)=>[...interests].sort((a,b)=>(s.points[b]+s.traits[natural[b]]*.12)-(s.points[a]+s.traits[natural[a]]*.12))[0]
 const ageBand=s=>s.d>=s.entry?'school':s.m<3?'new':s.m<12?'baby':s.m<36?'toddler':s.m<60?'young':'older'
 const record=(list,data,limit=42)=>{list.push(data);if(list.length>limit)list.splice(0,list.length-limit)}
 // A six-month change of schedule. Numbers belong to this fictional workplace.
 const dutyPlans=[
  {label:'새 업무 전담',pay:24,late:55,hint:'주 1회 업무 정리 또는 업무 인계',check:'work'},
  {label:'동료와 분담',pay:9,late:20,hint:'둘 다 일주일에 하루 이상 쉬기',check:'share'},
  {label:'근무 시간 단축',pay:-18,late:-45,hint:'일주일에 이틀 이상 아이와 놀기',check:'play'}
 ]
 const duty=(s,m=s.m)=>{
  if(!s.serviceTerm||m<50||m>=56)return null
  let mode=m>=53&&s.pick.midWork!==undefined?s.pick.midWork:s.pick.offerWork
  return {...dutyPlans[mode],mode,side:s.serviceTerm.side}
 }
 const onTime=(s,w=s.w)=>jobs[s.job].back.map((v,i)=>s.job==='shift'&&w%2?jobs.shift.back[1-i]:v)
 const jobTimes=(s,w=s.w,m=s.m)=>{
  const z=duty(s,m),row=onTime(s,w)
  if(z)row[z.side==='a'?0:1]+=z.late
  return row
 }
 const dutyText=plan=>'월급 '+won(Math.abs(plan.pay))+(plan.pay>0?' 증가':' 감소')+' · 귀가 '+duration(Math.abs(plan.late))+(plan.late>0?' 늦어짐':' 빨라짐')
 // A calendar date can include a birthday, a game, and a weekly update.
 // Preserve their actual order on save, including pauses between two of them.
 function logAction(s,a){s.positions.push(s.tick);s.actions.push(a)}
 return {logAction,yearbook,db,DAY,cap,sum,pad,iso,parts,stamp,monthDay,monthNo,date,age,year,weekDay,workDay,holiday,grade,recess,at,roll,draw,one,pick,won,price,clock,duration,seasonName,particle,spouse,say,jobs,homes,terrain,traitsName,interests,natural,init,earlyCalendar,curve,top,ageBand,record,dutyPlans,duty,onTime,dutyText,jobTimes}
})(globalThis.YugaDB);
