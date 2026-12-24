/* 한 주에 일곱 저녁. 월급과 고정비는 달마다 한 번만, 일정은 7일마다 한 번만 적용한다. */
'use strict';
((Y)=>{
 const {cap,sum,merge,apply,monthNo,monthDay,stamp,ageBand,record,draw,one,top,interests,terrain,jobs,homes,natural}=Y
 const menus={
  home:['집에서','교대','한 사람이 아이를 보며 배우자와 중간에 교대해요.',0,'moon'],
  self:['내 휴식','나 쉼','배우자가 저녁을 맡고 내가 먼저 쉬어요.',0,'self'],
  mate:['배우자 휴식','상대 쉼','내가 저녁을 맡고 배우자가 먼저 쉬어요.',0,'mate'],
  pair:['둘이 대화','대화','아이를 돌본 뒤 둘이 앉아요. 잠은 조금 늦어져요.',0,'heart'],
  aid:['돌봄 도움','도움','함께할 사람을 시간제로 불러 둘 다 쉬어요.',11,'help'],
  work:['업무 정리','일','한 명이 아이와 있고 다른 쪽이 일을 마무리해요.',0,'case'],
  walk:['바깥바람','산책','걷거나 안겨서 가까운 곳을 둘러봐요.',1,'leaf'],
  book:['이야기','책','목소리를 들려주거나 함께 그림책을 봐요.',0,'read'],
  make:['손으로 놀기','만들기','손끝으로 느끼고, 만들고, 늘어놓아요.',2,'blocks'],
  sound:['노래와 리듬','노래','똑같은 노래를 몇 번이고 불러요.',0,'note'],
  meet:['이웃 만나기','이웃','동네 모임에서 한 가족과 안부를 주고받아요.',3,'bench'],
  class:['주말 수업','수업','보호자와 함께 센터에 가요. 주말 하루만 가능해요.',7,'bag']
 }
 const stances={
  easy:['숨 고르기','아이 리듬에 맞춰 약속을 줄여요.','home self book mate home walk home','moon'],
  share:['같이 보내기','저녁 교대와 놀이를 골고루 해요.','book self walk mate pair make home','heart'],
  out:['동네 탐험','약속과 외출을 늘려 아는 얼굴을 늘려요.','walk self work meet mate class home','leaf'],
  love:['아이가 고른 대로','마음이 오래 머문 놀이에 저녁을 더 써요.','fav self fav mate pair walk book','sprout']
 }
 const roles={
  beside:['아이 곁','대화와 놀이를 늘려요. 내 기운을 더 써요.','heart'],
  earn:['한 건 더','추가 근무를 맡아요. 월 33만 원이 더 들어와요.','case'],
  week:['둘의 저녁','내가 가사를 더 맡고 배우자의 휴식을 지켜요.','moon'],
  link:['도움 찾기','돌봄 연락망을 넓혀 부탁할 곳을 만들어요.','help'],
  flex:['일 넘기기','일을 인계해 다음 근무 변경을 준비해요.','clock']
 }
 const cost=(s,key)=>menus[key][3]+(key==='aid'&&s.m>=72?2:0)
 const fun=(s)=>s.m<2?'sound':s.m<6&&['walk','meet'].includes(top(s))?'book':top(s)
 function wish(s){
  let k=fun(s)
  const pref=Y.one(s,'want.'+Math.floor(s.m/3),interests)
  if(s.m>=18&&s.points.rest<39)return 'home'
  if(s.m>=9&&draw(s,'try.'+Math.floor(s.m/3))<.32)k=pref
  return k
 }
 function gist(s,key){
  let baby=s.m<12,small=s.m<36
  return {
   home:small?'품에서 잠깐만 더.':'오늘은 아무 데도 안 가면 좋겠어.',
   walk:baby?'밖에서 나는 소리에 고개를 돌렸다.':small?'문 쪽을 보고 신발부터 가리켰다.':'그 길로 가자. 빵 냄새 나는 길!',
   sound:baby?'어제 불러 준 노래에 또 입을 오물거렸다.':small?'발뒤꿈치로 탁, 탁. 다음 소리를 기다린다.':'내가 앞에 부를게. 뒤는 같이 하자.',
   make:baby?'내 손등을 만지다 쥐었다 폈다 한다.':small?'같은 걸 또 쌓고 또 무너뜨린다.':'어제 만들던 거 버리면 안 돼. 이어서 할래.',
   book:baby?'소리 내어 읽어 주니 손을 멈추고 듣는다.':small?'다 읽자마자 첫 장을 편다.':'오늘은 내가 읽어 줄게. 그림만 보고!',
   meet:baby?'낯익은 목소리 쪽으로 얼굴을 돌린다.':small?'늘 마주치는 유모차를 보고 팔을 휘저었다.':'놀이터에서 만나면 뭐라고 할지 생각해 놨어.'
  }[key]
 }
 function available(s,key,day,slots){
  if(!menus[key])return '알 수 없는 일정'
  if(s.m<2&&['class','meet','walk'].includes(key))return '두 달 뒤부터 여는 일정이에요'
  if(s.m<5&&key==='class')return '생후 다섯 달부터 살펴봐요'
  if(key==='class'&&day<5)return '수업은 주말만 열려요'
  if(key==='class'&&slots.some((k,i)=>i!==day&&k==='class'))return '수업은 일주일에 한 번만'
  if(key==='aid'&&slots.filter((k,i)=>i!==day&&k==='aid').length>1)return '지금은 일주일에 두 번까지 가능해요'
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
  const {slots,role}=board
  slots.forEach((k,i)=>{
   const count=(how[k]||0)+1
   how[k]=count
   z.cost+=cost(s,k)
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
  const net=j.income+work+assignment-rent-care-leave-interest-bill.basics-bill.wardrobe
  return {m,...bill,income:j.income,work,assignment,rent,care,ride,leave,interest,net,funding,delta:net-funding}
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
  for(let k of ['a','b','pair','bond','rest']){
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
  if(forecast)return
  if(n.awake)s.count.wakes++
  Y.ledger(s,changes.cash,'일주일 생활비','week')
  const notes=Y.checkPromises(s,z).concat(Y.warn(s))
  if(s.studio)Y.nextArt(s,z,notes)
  const frame={d:s.d,w:s.w,delta:changes,night:n.awake?n.person:'',notes,z}
  if(s.board.want&&z.wanted&&s.w%3===0)s.count.own++
  if(Y.addBeat)Y.addBeat(s,frame)
  return frame
 }
 function forecast(s,board){
  const f={...s,points:{...s.points},alarms:{...s.alarms},count:{...s.count},help:{...s.help},board,trouble:s.trouble&&{...s.trouble}}
  // Forecast known work and major bills only. Unseen choices and future windfalls are excluded.
  if(!s.months.length&&s.m===0)pay(f,true)
  let end=Math.min(s.finish,monthDay(s,s.m+3))
  for(;;){
   const next=Math.min(f.nextWeek,monthDay(f,f.nextMonth))
   if(next>=end)break
   f.d=next
   if(f.d===monthDay(f,f.nextMonth)){
    f.m=f.nextMonth++;pay(f,true)
   }
   if(f.d===f.nextWeek){f.nextWeek+=7;f.w++;weekStep(f,true);Y.warn(f)}
  }
  return {points:f.points,weeks:f.w-s.w,delta:Object.fromEntries(Object.keys(f.points).map(k=>[k,Math.round(f.points[k]-s.points[k])])),bill:monthBill(s,s.m,board),summary:summarize(s,board)}
 }
 function confirmBoard(s,board,between=false){
  if(s.stage!=='running'||(between?!s.board||s.manualMonth===s.m||s.prompt?.kind==='plan':s.prompt?.kind!=='plan'))return false
  const {dir,role,slots,fundRate}=board
  if(typeof dir!=='string'||typeof role!=='string'||!Object.hasOwn(stances,dir)||!Object.hasOwn(roles,role)||!Array.isArray(slots)||slots.length!==7||slots.some((k,i)=>typeof k!=='string'||!Object.hasOwn(menus,k)||available(s,k,i,slots))||![0,5,10,20,35].includes(fundRate))return false
  const want=between?s.board.want:wish(s)
  const b=s.board={dir,role,slots:[...slots],fundRate,want}
  s.fundRate=fundRate
  if(between)s.manualMonth=s.m
  else{s.prompt=null;s.revision=s.m}
  Y.logAction(s,['plan',s.d,b,between])
  record(s.receipts,{kind:'plan',d:s.d,title:stances[dir][0]+' · '+roles[role][0],desc:slots.map(k=>menus[k][1]).join(' / '),b})
  const z=summarize(s)
  let foot=''
  if(z.wanted>=2&&s.m>=24&&!between){Y.sign(s,want==='home'?'rest':want,'@와 정한 계절');foot='하나 약속했다.'}
  if(!between)s.latest={title:'새 계획을 걸었다',line:stances[dir][0]+' · '+roles[role][0]+'. '+foot,kind:'plan',d:s.d}
  return true
 }
 Object.assign(Y,{menus,stances,roles,preset,available,fun,wish,gist,cost,summarize,wakeChance,night,basicsBill,monthBill,pay,dutyMatch,weekStep,forecast,confirmBoard})
})(globalThis.Yuga);
