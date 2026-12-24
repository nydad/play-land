/* 요일별 저녁 일정. 월급과 고정비는 달마다 한 번만, 일정은 7일마다 한 번만 적용한다. */
'use strict';
((Y)=>{
 const {cap,sum,merge,apply,monthNo,monthDay,stamp,ageBand,record,draw,one,top,interests,terrain,jobs,homes,natural}=Y
 const menus={
  home:['집에서 교대','교대','번갈아 아이를 보며 잠깐씩 쉬어요.',0,'moon'],
  self:['내 휴식','내 휴식','배우자가 저녁을 맡고 내가 먼저 쉬어요.',0,'self'],
  mate:['배우자 휴식','배우자','내가 저녁을 맡고 배우자가 먼저 쉬어요.',0,'mate'],
  pair:['둘이 대화','대화','아이를 재우고 둘이 얘기해요. 평소보다 조금 늦게 자게 돼요.',0,'heart'],
  aid:['돌봄 도움','도움','시간제 돌봄을 이용하고 둘 다 쉬어요.',11,'help'],
  work:['업무 정리','일','한 사람이 아이를 보는 동안 다른 한 사람은 밀린 일을 해요.',0,'case'],
  walk:['바깥바람','산책','아이와 동네 한 바퀴를 돌아요.',1,'leaf'],
  book:['이야기','책','목소리를 들려주거나 함께 그림책을 봐요.',0,'read'],
  make:['손으로 놀기','만들기','블록을 쌓거나 장난감을 늘어놓으며 놀아요.',2,'blocks'],
  sound:['노래와 리듬','노래','똑같은 노래를 몇 번이고 불러요.',0,'note'],
  meet:['이웃 만나기','이웃','동네 모임에서 다른 가족을 만나요.',3,'bench'],
  class:['주말 수업','수업','아이와 문화센터에 가요. 주말에 한 번씩 다녀요.',7,'bag']
 }
 const stances={
  easy:['숨 고르기','아이 리듬에 맞춰 약속을 줄여요.','home self book mate home walk home','moon'],
  share:['같이 보내기','저녁 교대와 놀이를 골고루 해요.','book self walk mate pair make home','heart'],
  out:['동네 탐험','아이와 자주 나가서 동네 친구를 사귀어요.','walk self work meet mate class home','leaf'],
  love:['아이가 고른 대로','요즘 아이가 좋아하는 놀이를 자주 해요.','fav self fav mate pair walk book','sprout']
 }
 const roles={
  beside:['아이 곁','대화와 놀이를 늘려요. 내 기운을 더 써요.','heart'],
  earn:['추가 근무','추가로 일하고 매달 33만 원을 더 받아요.','case'],
  week:['둘의 저녁','내가 가사를 더 맡고 배우자의 휴식을 지켜요.','moon'],
  link:['도움 찾기','돌봄 연락망을 넓혀 부탁할 곳을 만들어요.','help'],
  flex:['업무 인계','미리 동료에게 업무를 공유해 두면 급할 때 근무를 바꿀 수 있어요.','clock']
 }
 const cost=(s,key)=>menus[key][3]+(key==='aid'&&s.m>=72?2:0)
 const fun=(s)=>s.m<2?'sound':s.m<6&&['walk','meet'].includes(top(s))?'book':top(s)
 function wish(s){
  if(s.taste===2&&s.m>=6)return recentWish(s)
  let k=fun(s)
  const pref=Y.one(s,'want.'+Math.floor(s.m/3),interests)
  if(s.m>=18&&s.points.rest<39)return 'home'
  if(s.m>=9&&draw(s,'try.'+Math.floor(s.m/3))<.32)k=pref
  return k
 }
 // Interests are accumulated over years, requests are short-lived. Keep both.
 // A request is stable through edits to this quarter; only a new plan may change it.
 function recentWish(s){
  if(s.board&&s.revision===s.m-s.m%3)return s.board.want
  if(s.m>=18&&s.points.rest<39)return 'home'
  const requests=s.receipts.filter(r=>r.quarter).slice(-3).map(r=>r.b.want)
  const favourite=top(s)
  const minutes=Math.max(1,...interests.map(k=>s.points[k]))
  const recent=s.decisions.slice(-9)
  return Y.pick(s,'quarter.wish.'+Math.floor(s.m/3),interests,k=>{
   let consecutive=0
   for(let i=requests.length-1;i>=0&&requests[i]===k;i--)consecutive++
   if(consecutive===3)return 0
   const liked=s.traits[natural[k]]/100
   const seen=recent.some(d=>allOption(d)?.mods?.includes('+'+k))
   const affinity=.55+2.2*liked*liked+1.5*Math.sqrt(s.points[k]/minutes)+(seen?1.2:0)
   return affinity*(favourite===k?2.4:1)*[1,1.15,.26][consecutive]
  })
 }
 function allOption(d){return Y.all[d.id]?.options[d.i]}
 function gist(s,key){
  const index=Math.min(Y.db.wishes.length-1,Math.floor(s.m/3))
  return Y.db.wishes[index][key]||Y.db.wishes[index].home
 }
 // Keep the proposed work role and savings; trade the fewest evenings possible
 // to make room for two evenings the child wants. Do not evict a rest day,
 // a promise or a special school / work commitment.
 function followWish(s,b){
  if(s.m<24)return null
  const target=wish(s),z=summarize(s,b)
  if(z.wanted>=2)return null
  const keep=s.contracts.filter(p=>Y.matches(z,p.key))
  const job=Y.duty(s)
  const drafts=[]
  function check(slots,from){
   const next={...b,slots,dir:'love',want:target}
   const summary=summarize(s,next)
   if(summary.wanted<2){
    for(let i=from;i<7;i++){
     const k=slots[i]
     if(k===target||['self','mate','aid','work'].includes(k)||available(s,target,i,slots))continue
     const repl=slots.slice();repl[i]=target;check(repl,i+1)
    }
    return
   }
   if(keep.some(p=>!Y.matches(summary,p.key)))return
   if(job&&dutyMatch(job,z)&&!dutyMatch(job,summary))return
   if(Y.artActive(s)&&Y.artMatch(s.studio.key,s.studio.way,z)&&!Y.artMatch(s.studio.key,s.studio.way,summary))return
   if(summary.cost>z.cost&&s.points.cash<summary.cost*4)return
   const score=summary.delta.bond+summary.delta.pair*1.6+summary.delta.rest-summary.cost*.13
   drafts.push({next,score})
  }
  check([...b.slots],0)
  return drafts.sort((a,b)=>b.score-a.score)[0]?.next||null
 }
 function available(s,key,day,slots){
  if(!menus[key])return '알 수 없는 일정'
  if(s.m<2&&['class','meet','walk'].includes(key))return '생후 2개월부터 할 수 있어요'
  if(s.m<5&&key==='class')return '생후 5개월부터 갈 수 있어요'
  if(key==='class'&&day<5)return '수업은 주말만 열려요'
  if(key==='class'&&slots.some((k,i)=>i!==day&&k==='class'))return '주말 수업은 주 1회만 가능해요'
  if(key==='aid'&&slots.filter((k,i)=>i!==day&&k==='aid').length>1)return '시간제 돌봄은 주 2회까지 가능해요'
  return ''
 }
 function preset(s,dir='share',role='week',fundRate=s.fundRate){
  const fav=wish(s),slots=stances[dir][2].split(' ').map(k=>k==='fav'?fav:k)
  for(let [i,key] of slots.entries())if(available(s,key,i,slots))slots[i]=key==='class'?'make':key==='meet'?'book':'sound'
  return {dir,role,slots,fundRate,want:fav}
 }
 function summarize(s,board=s.board){
  const how={},d={a:0,b:0,pair:0,rest:0,bond:0,aWork:0,bWork:0}
  let z={how,delta:d,freeA:0,freeB:0,cost:0,pair:0,work:0,busy:0,quiet:0,outside:0,play:0,wanted:0}
  const {role}=board
  const {slots,saving,resting}=Y.trimWeek(s,board)
  if(saving||resting)Object.assign(z,{saving,resting,effective:slots})
  slots.forEach((k,i)=>{
   const count=(how[k]||0)+1
   how[k]=count
   if(!saving)z.cost+=cost(s,k)
   let a=0,b=0,c=0,f=0,p=0
   const favourite=k===board.want
   if(favourite)z.wanted++
   if(k==='home'){
    a=.36;b=.36;c=.53;z.quiet++
   }else if(k==='self'||k==='mate'){
    if(k==='self'){a=1.85;b=-1.1;z.freeA++}else{a=-1.1;b=1.85;z.freeB++}
    c=.15;z.quiet++
   }else if(k==='pair'){
    a=-.4;b=-.35;p=count===1?1.38:.53;z.pair++
   }else if(k==='work'){
    if((s.w+i)%2){a=-.85;b=-.45;d.aWork+=3}else{a=-.45;b=-.85;d.bWork+=3}
    z.work++;z.busy++;p=-.29
   }else if(k==='aid'){
    a=1.28;b=1.24;z.freeA++;z.freeB++;p=.39;c=s.traits.adapt<45?-.53:0
   }else{
    let key=k==='class'?fun(s):k
    if(k==='class'||k==='meet'||k==='walk')z.outside++
    z.play++
    let lively=['class','meet','walk','make'].includes(k)
    let gain=1+s.traits[natural[key]]*.006+(favourite?.32:0)
    if(saving&&cost(s,k))gain*=.75
    if(count>=3)gain*=.36
    d[key]=(d[key]||0)+gain
    if(lively)z.busy++
    a=lively?-.56:-.25;b=lively?-.46:-.15;c=lively?-.38:.1
    if(k==='class'){c-=.52;a-=.34;b-=.31}
    f=(count<3?.45:.17)+(favourite?.26:0)
   }
   d.a+=a;d.b+=b;d.rest+=c;d.bond+=f;d.pair+=p
  })
  if(z.freeA&&z.freeB)d.pair+=.55
  let diff=z.freeA-z.freeB
  if(Math.abs(diff)>1)d.pair-=Math.abs(diff)*.63
  const extra=Math.max(0,z.busy-(s.traits.sense>=70?2:3))
  if(extra>0){d.rest-=extra*.89;d.bond-=extra*.55;d.a-=.32*extra;d.b-=.32*extra}
  if(z.play<1)d.bond-=1.8
  if(z.play>4)d.rest-=1.18
  if(!z.wanted&&s.m>=24)d.bond-=.66
  if(z.quiet>4)d.bond-=.65
  if(role==='earn'){d.a-=1.36;d.pair-=.57;d.aWork+=.7}
  if(role==='beside'){d.a-=.9;d.bond+=.99;d.rest+=.51}
  if(role==='week'){d.b+=.76;d.a-=.44;d.pair+=.84;z.pair++}
  if(role==='flex'){d.aWork+=1.28;d.bWork+=1.23;d.a-=.45;d.b-=.43;z.work++}
  if(role==='link'){d.a-=.68;d.b-=.2}
  d.cash=-z.cost
  return z
 }

 // A number here is a game weight for showing a hard night, not a population probability.
 function wakeChance(s,slot='regular',z=s.board&&summarize(s)){
  const t=s.traits
  const x={wake:0,secondnight:.03,lateawake:.11,handoff:.08}[slot]||0
  let base=.12+t.sense*.0054+(100-t.rhythm)*.0016+(100-t.soothe)*.0012+x
  if(slot==='regular'){
   base*=s.m<3?1.12:s.m<10?.9:s.m<21?.61:s.m<36?.38:s.m<60?.21:.1
   base+=Math.max(0,(z?.busy||0)-2)*.036+(s.points.rest<40?.09:0)
  }
  if(s.flags.noisy>=s.w)base+=.04+t.sense*.0011
  if(s.pick.secondnight===1)base-=.035
  if(s.support.night>s.w)base-=.08
  if(z?.quiet>=3)base-=.045
  return cap(base,.02,.94)
 }
 function night(s,z,forecast=false){
  const p=wakeChance(s,'regular',z)
  const awake=forecast?p:Number(draw(s,'wake.'+s.w)<p)
  if(!awake)return {awake:0,delta:{}}
  let person=s.w%2===0?'a':'b'
  if(s.support.shift>s.w)person=s.support.duty==='a'?'a':s.support.duty==='b'?'b':person
  else if(z.freeA>z.freeB)person='b'
  else if(z.freeA<z.freeB)person='a'
  else if(s.job==='shift')person=s.w%2?'b':'a'
  const loss=(s.m<18?3.4:2.3)*(s.support.night>s.w?.68:1)
  const d=s.support.duty==='us'&&s.support.shift>s.w?{a:-.6*loss,b:-.6*loss}:{[person]:-loss,[person==='a'?'b':'a']:-.48}
  return {awake,person,delta:Object.fromEntries(Object.entries({...d,rest:-1.17}).map(([k,n])=>[k,n*awake]))}
 }
 // Consumables and clothes are part of this fictional family's budget, paid once on the monthly date.
 function basicsBill(s,m=s.m){
  const school=monthDay(s,m)>=s.entry,diaper=m<24,kid=m>=36
  const at=diaper?9:!kid?11:school?16:14
  const article=diaper?'기저귀와 소모품':!kid?'간식과 위생용품':school?'간식과 학용품':'간식과 생활용품'
  const [,mm]=Y.parts(stamp(s,monthDay(s,m)))
  const wardrobe=[3,6,9,12].includes(mm)&&m>1?(diaper?14:!kid?21:school?37:28):0
  const label=wardrobe?({3:'봄옷과 신발',6:'여름옷과 모자',9:'가을옷과 신발',12:'겨울옷과 장갑'})[mm]:''
  return {article,basics:at,wardrobe,label}
 }
 function monthBill(s,m=s.m,board=s.board){
  const j=jobs[s.job],rent=j.fixed-homes[s.home].offset+(s.home==='lean'&&m<24?32:0)
  let work=board?.role==='earn'?33:0
  let leave=m<3?62:m<(s.pick.leave===1?s.join:11)?55:0
  if(m>=3&&m<6&&s.pick.leave===0)leave+=24
  let care=m<11?8:m<s.join&&s.pick.leave!==1?(s.flags.bridge==='flex'?36:s.flags.bridge==='help'?63:76):m<s.join?13:m<36?32:m<60?38:monthDay(s,m)<s.entry?43:49
  const ride=s.flags.outside&&monthDay(s,m)<s.entry?10:0
  care+=ride
  let funding=board?.fundRate||0
  const interest=s.points.cash<0?Math.min(14,Math.ceil(-s.points.cash*.015)):0
  const assignment=Y.duty(s,m)?.pay||0
  const bill=basicsBill(s,m)
  if(Y.earlyCalendar(s)){bill.basics=0;bill.wardrobe=0}
  const net=j.income+work+assignment-rent-care-leave-interest-bill.basics-bill.wardrobe
  const paused=Y.familyActive(s)&&funding>0&&(s.points.cash<0||s.points.cash+net<funding+20)
  if(paused)funding=0
  return {m,...bill,...(paused?{paused:true}:{}),income:j.income,work,assignment,rent,care,ride,leave,interest,net,funding,delta:net-funding}
 }
 function pay(s,estimate=false){
  const a=monthBill(s)
  const changes={cash:a.delta,fund:a.funding}
  if(s.m&&s.m%12===0){
   changes.aOff=Math.min(11,s.points.aOff+8)-s.points.aOff
   changes.bOff=Math.min(11,s.points.bOff+8)-s.points.bOff
  }
  if(s.home==='close'&&s.m%3===2&&s.points.kin<3)changes.kin=1
  if(s.m%3===2&&s.board?.role==='link'){
   changes.net=1;s.help.service++
   if(s.home==='close')changes.kin=1
  }
  if(s.m%3===2&&s.board?.role==='flex')s.help.flex=Math.min(3,s.help.flex+1)
  if(s.points.cash<0&&s.points.fund>0&&a.funding>0){ // pause saving while borrowing
   changes.cash+=a.funding;changes.fund=0;a.delta+=a.funding;a.funding=0
  }
  apply(s,changes)
  if(!estimate){
   record(s.months,{...a,cash:s.points.cash,d:s.d},110)
   Y.ledger(s,a.delta,'월 수입과 고정비','month')
  }
  return a
 }
 const dutyMatch=(t,z)=>t.check==='play'?z.play>=2:Y.matches(z,t.check)
 function weekStep(s,forecast=false){
  const z=summarize(s),p=s.points
  const drift={a:1.92+(60-p.a)*.041,b:1.05+(60-p.b)*.041,pair:-1.64+(56-p.pair)*.029,rest:-.13+(63-p.rest)*.034,bond:-1.94+(62-p.bond)*.026,
   aWork:-.2+(60-p.aWork)*.036,bWork:-.2+(60-p.bWork)*.036}
  // There is more room for a helpful evening after a hard week. A great day can still hit 100.
  if(Y.earlyCalendar(s)){
   Object.assign(drift,{a:1.52+(60-p.a)*.035,b:1.31+(60-p.b)*.035,pair:-.8+(56-p.pair)*.022,
    rest:.26+(63-p.rest)*.029,bond:-1.16+(62-p.bond)*.019})
  }else for(let k of ['a','b','pair','bond','rest']){
   const top=k==='pair'||k==='bond'?.096:k==='rest'?.073:.055
   drift[k]+=Math.max(0,40-p[k])*.057-Math.max(0,p[k]-69)*top
  }
  if(s.m<3){drift.a+=.59;drift.b+=.59}
  if(s.job==='shift'){drift.pair-=.25;drift.b-=.2}
  if(s.job==='hybrid'){drift.a+=.23;drift.aWork-=.24}
  const t=Y.duty(s)
  if(t){
   let who=t.side,other=who==='a'?'b':'a',met=dutyMatch(t,z)
   drift[who]+=[-.82,-.33,.68][t.mode]
   drift[other]+=[-.55,-.24,.48][t.mode]
   drift[who+'Work']+=[-.81,-.35,-.13][t.mode]+(met?.55:0)
   if(met)drift.pair+=.15
   if(!forecast){s.serviceTerm.weeks++;if(met)s.serviceTerm.met++}
  }
  if(s.m>=11&&s.m<s.join&&s.pick.leave!==1){drift.a-=.39;drift.b-=.41}
  if(s.pick.leave===1&&s.m>=9&&s.m<s.join)drift.b-=.4
  // This particular family has a short morning bus route, while its former nursery combined groups in the evening.
  if(s.flags.outside&&s.d<s.entry){drift.a+=.29;drift.b+=.23}
  if(s.w%6===0&&z.how.meet)drift.net=1
  if(s.alarms.a&&z.freeA===0){drift.a-=.95;drift.pair-=.39}
  if(s.alarms.b&&z.freeB===0){drift.b-=.95;drift.pair-=.39}
  if(s.alarms.pair&&!z.pair){drift.pair-=.79;drift.rest-=.22}
  if(s.alarms.bond&&!z.wanted)drift.bond-=.78
  if(s.alarms.rest&&z.quiet<2)drift.rest-=1.24
  if(s.alarms.aWork&&!z.work)drift.a-=.55
  if(s.alarms.bWork&&!z.work)drift.b-=.55
  if(s.alarms.cash){drift.pair-=.46;drift.a-=.24}
  if(s.support.early>s.w){drift.a+=.53;drift.b+=.52;drift.cash=-3}
  if(s.support.help>s.w){drift.a+=.8;drift.b+=.82}
  if(s.support.tight>s.w){drift.a-=.9;drift.b-=.52}
  const n=night(s,z,forecast)
  const strain=s.trouble&&Y.arcWeek?Y.arcWeek(s,z,forecast):{}
  let delta=merge(z.delta,drift,n.delta,strain)
  const changes=apply(s,delta)
  if(forecast)return z
  if(n.awake)s.count.wakes++
  Y.ledger(s,changes.cash,'일주일 생활비','week')
  const notes=Y.checkPromises(s,z).concat(Y.warn(s))
  const adjusted=Y.reducedNote(z)
  if(adjusted&&adjusted!==s.weeknotes.at(-1)?.adjusted)notes.unshift(adjusted)
  Y.familyWeek(s,z)
  if(s.studio)Y.nextArt(s,z,notes)
  const frame={d:s.d,w:s.w,delta:changes,night:n.awake?n.person:'',notes,z}
  if(s.board.want&&z.wanted&&s.w%3===0)s.count.own++
  if(Y.addBeat)Y.addBeat(s,frame)
  return frame
 }
 function forecast(s,board){
  const f={...s,points:{...s.points},alarms:{...s.alarms},count:{...s.count},help:{...s.help},board,trouble:s.trouble&&{...s.trouble}}
  // Forecast known work and major bills only. Unseen choices and future windfalls are excluded.
  let reduced=0,rested=0,paused=0
  if(!s.months.length&&s.m===0&&pay(f,true).paused)paused++
  let end=Math.min(s.finish,monthDay(s,s.m+3))
  for(;;){
   const next=Math.min(f.nextWeek,monthDay(f,f.nextMonth))
   if(next>=end)break
   f.d=next
   if(f.d===monthDay(f,f.nextMonth)){
    f.m=f.nextMonth++;if(pay(f,true).paused)paused++
   }
   if(f.d===f.nextWeek){
    f.nextWeek+=7;f.w++
    const t=weekStep(f,true)
    if(t.saving)reduced++
    if(t.resting)rested++
    Y.warn(f)
   }
  }
  return {points:f.points,reduced,rested,paused,weeks:f.w-s.w,delta:Object.fromEntries(Object.keys(f.points).map(k=>[k,Math.round(f.points[k]-s.points[k])])),bill:monthBill(s,s.m,board),summary:summarize(s,board)}
 }
 // A quarterly snapshot is reconstructed from the normal action log, including in
 // version 3 saves. A mid-month edit never resets the beginning of the period.
 const measures=['rest','bond','a','b','pair','cash']
 function periodStart(s){
  return {d:s.d,w:s.w,wakes:s.count.wakes,kept:s.count.kept,
   since:s.decisions.length,values:Object.fromEntries(measures.map(k=>[k,Math.round(s.points[k])]))}
 }
 function periodReview(s,start=s.period){
  if(!start||s.d<=start.d)return null
  const now=periodStart(s)
  const events=s.decisions.slice(start.since)
  const memories=events.filter(q=>q.tone==='joy')
  const memory=memories.find(q=>Y.isFestival(q.key))||memories.find(q=>q.by==='me')||memories.at(-1)
  return {start:start.d,d:s.d,weeks:s.w-start.w,wakes:s.weeknotes.slice(start.w).filter(a=>a.night).length,kept:now.kept-start.kept,
   joy:memories.length,count:events.length,memory:memory?.id||'',before:start.values,after:now.values}
 }
 const nods={
  home:['아이가 내 무릎으로 기어 올라왔다.','“그럼 오늘은 잠옷 입고 놀아도 돼?”','“그럼 오늘은 다 같이 쉴까?” 아이가 소파에 앉아 양옆으로 자리를 만든다.'],
  walk:['아이가 벌써 신발 한 짝을 가져왔다.','“내가 길 알아. 따라와!” 그러고는 내 손부터 찾는다.','“갈 땐 내가 길 정할게. 올 땐 같이 정하자.” 내 손을 잡은 아이가 앞장선다.'],
  book:['책을 펼친 아이가 내 자리를 두드렸다.','“딱 하나만 더 읽어 달라고 해도 돼?”','“주인공은 내가 할게. 나머지는 다 해 줘.” 아차, 오늘은 등장인물이 많은데.'],
  make:['아이가 서랍 앞으로 나를 끌고 갔다.','“그럼 이거 안 치워도 되지? 내일 할 거니까.”','“이번에는 내가 가르쳐 줄게.” 내가 뭘 물어보기도 전에 시범부터 보인다.'],
  sound:['벌써 고개가 까딱까딱 움직인다.','“내가 하나, 둘, 셋 하면 시작해.” 셋을 기다리다 둘 다 숨이 찼다.','“다른 사람이 들으면 안 돼.” 문을 꼭 닫고는 내 귀에 대고 노래를 시작했다.'],
  meet:['아이가 현관 쪽을 가리켰다.','“나랑 같이 가 줄 거지?”','“친구한테 뭐 하고 싶은지도 물어봐야겠다.” 혼자 고르던 장난감을 도로 넣었다.']
 }
 function promiseGoal(key){
  if(key==='rest')return '일주일에 이틀은 저녁에 쉬거나 교대해요. 4주 중 3주만 지키면 돼요.'
  const action={walk:'함께 산책해요',book:'함께 책을 읽어요',sound:'함께 노래해요',make:'같이 만들기를 해요',meet:'동네 친구를 만나요'}[key]
  return '한 주에 한 번 '+action+'. 4주 중 2주만 지키면 돼요.'
 }
 function confirmBoard(s,board,between=false){
  if(s.stage!=='running'||(between?!s.board||s.manualMonth===s.m||s.prompt?.kind==='plan':s.prompt?.kind!=='plan'))return false
  const {dir,role,slots,fundRate}=board
  if(typeof dir!=='string'||typeof role!=='string'||!Object.hasOwn(stances,dir)||!Object.hasOwn(roles,role)||!Array.isArray(slots)||slots.length!==7||slots.some((k,i)=>typeof k!=='string'||!Object.hasOwn(menus,k)||available(s,k,i,slots))||![0,5,10,20,35].includes(fundRate))return false
  if(board.aim!==undefined&&(typeof board.aim!=='string'||!Object.hasOwn(Y.byMemory,board.aim)))return false
  const aim=Y.aimFor(s,board.aim)?.id
  if(board.retry!==undefined&&!Y.retryFits(s,board))return false
  const retry=board.retry
  const want=between?s.board.want:wish(s)
  const report=between?null:periodReview(s)
  if(!between)s.period=periodStart(s)
  const b=s.board={dir,role,slots:[...slots],fundRate,want,...(aim?{aim}:{})}
  s.fundRate=fundRate
  if(between)s.manualMonth=s.m
  else{s.prompt=null;s.revision=s.m}
  Y.logAction(s,['plan',s.d,retry?{...b,retry}:b,between])
  record(s.receipts,{kind:'plan',d:s.d,title:stances[dir][0]+' · '+roles[role][0],desc:slots.map(k=>menus[k][1]).join(' / '),b,report,quarter:!between},150)
  const z=summarize(s)
  const agreement=z.wanted>=2&&s.m>=24&&!between?(want==='home'?'rest':want):''
  if(retry)Y.sign(s,retry,'날짜를 바꿔 다시 한 약속')
  if(agreement&&agreement!==retry)Y.sign(s,agreement,'@와 정한 저녁 계획')
  if(!between){
   const line=agreement?nods[want][s.m<42?0:s.m<72?1:2]:s.m<24?gist(s,want):roles[role][1]
   s.latest={title:'우리 집 저녁 계획',line,kind:'plan',d:s.d,agreement,
    changes:[...(agreement?[promiseGoal(agreement)]:[]),...(retry?['다시 잡은 약속 · '+Y.pacts[retry][0]]:[])]}
  }
  return true
 }
 Object.assign(Y,{menus,stances,roles,preset,available,fun,wish,gist,followWish,cost,summarize,wakeChance,night,basicsBill,monthBill,pay,dutyMatch,weekStep,forecast,periodReview,promiseGoal,confirmBoard})
})(globalThis.Yuga);
