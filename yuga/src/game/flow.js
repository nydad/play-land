/* 단일 달력. 빨리 가기와 한 주씩 보기에서 같은 순서로 일을 처리한다. */
'use strict';
((Y)=>{
 const {db,cap,one,draw,all,at,monthDay,age,dates,workDay,top,weekStep,mark,open,record,stamp,parts,seasonName,makeGame,gameAuto,festivals,say,who,apply,ledger,gift}=Y
 function sort(s){s.agenda.sort((a,b)=>a.d-b.d||(a.priority||0)-(b.priority||0))}
 function add(s,d,kind,key,option={}){
  s.agenda.push({d,kind,key,...option});sort(s)
 }
 function repopulate(s){
  s.agenda=s.agenda.filter(r=>r.kind!=='mark')
  for(let r of dates(s))if(!s.chosen[r.key]&&r.d>=s.d)s.agenda.push(r)
  sort(s)
 }
 function start(opts={}){
  const s=Y.init(opts)
  s.agenda=dates(s);s.touch=0;s.noise=0;s.lastPool=-1
  s.nextVisit=null;s.lastArcEnd=-1;s.heatStart=0;s.meter=0;s.playedWeeks=0
  s.life={};s.honours={};s.crumbs=[]
  add(s,1,'plan','firstplan')
  add(s,at(s,'D99'),'game','camera',{occasion:'hundred',priority:2})
  add(s,at(s,'M11+15'),'game','match',{occasion:'socks'})
  add(s,at(s,'M12'),'game','grab',{occasion:'dol',priority:2})
  add(s,at(s,'M27+11'),'game','beat',{occasion:'dance'})
  add(s,at(s,'Y6.11.6')+2,'game','beat',{occasion:'stage'})
  add(s,workDay(s,at(s,'M54+11')),'rota','project')
  add(s,at(s,'E-5'),'rota','school')
  add(s,at(s,'E-1'),'game','bag',{occasion:'eve',priority:2})
  add(s,at(s,'Y8.5.13'),'game','exhibit',{occasion:'showcase',priority:2})
  add(s,at(s,'E0'),'entry','entry',{priority:6})
  add(s,at(s,'M105'),'final','back',{priority:6})
  for(let i=1;i<=8;i++){
   const occ=['','dol','two','three','four','five','six','seven','eight'][i]
   add(s,at(s,'M'+i*12),'game','album',{occasion:occ,priority:4})
  }
  s.nextMonth=1
  advance(s)
  return s
 }
 function specials(s,v,o,notes){
  const key=v.slot,i=o.pick
  switch(key){
   case 'night':case 'relayNight':
    s.support.shift=s.w+5;s.support.duty=['us','a','b'][i]
    notes.push('앞으로 네 주는 '+(i===0?'두 사람이 밤을 나눈다.':(i===1?s.parent:s.partner)+'가 새벽을 먼저 맡는다.'))
    break
   case 'hundred':s.flags.hundredLetter=o.flag==='pen';break
   case 'wake':
    if(v.id==='wake-1'){s.flags.rough=true;s.count.wakes++}
    break
   case 'leave':
    s.join=cap(14+Math.floor(draw(s,'place')*5)+(i===0?-1:i===1?1:0),13,19)
    repopulate(s);notes.push('입소를 기대하는 달은 생후 '+s.join+'개월 무렵. 아직 대기 전이다.')
    break
   case 'wait':
    s.join=cap(s.join+[-1,1,0][i],13,19)
    if(i===2)s.flags.buddy=true
    repopulate(s)
    notes.push('대기한 곳의 예상 입소 시기는 생후 '+s.join+'개월. 실제 이용은 배정 뒤에 정한다.')
    break
   case 'center':
    s.flags.attended=i===0
    if((v.id==='center-1'||v.id==='tiny-quiet')&&i===0)s.flags.noisy=s.w+2
    break
   case 'return':{
    const aid=v.id==='return-1'?i===0:i===1
    s.flags.bridge=i===2?'kin':aid?'help':'flex'
    if(!aid&&i!==2)gift(s,'flex')
    if(i===2)s.flags.kinDay=true
    notes.push('생후 '+s.join+'개월에 첫 등원. 그때까지의 인계 비용이 달라진다.')
    break
   }
   case 'carestart':
    add(s,workDay(s,s.d+1),'rota','start')
    if(i===2){s.flags.kinDay=true;s.flags.contact=true}
    break
   case 'sickcall':
    s.flags.proof=true
    s.flags.sourceCall=v.id
    if(i===4){
     s.help.flex--
     notes.push('미리 맞춰 둔 근무 변경 한 번을 썼다. 선배가 내 일을 맡았다. 내일 아침에 서로 일정을 다시 맞춘다.')
    }
    if(i===2)s.count.called++
    break
   case 'late':if(i===2&&o.code==='M')s.count.called++;break
   case 'offerWork':{
    const side=Y.test(s,'chance.manager<50')?'a':'b'
    s.serviceTerm={side,weeks:0,met:0,target:14}
    notes.push((side==='a'?'내':'배우자의')+' 다음 석 달 · '+Y.dutyText(Y.dutyPlans[i])+' · '+Y.dutyPlans[i].hint)
    break
   }
   case 'midWork':
    notes.push('다음 정산부터 석 달 · '+Y.dutyText(Y.dutyPlans[i])+' · '+Y.dutyPlans[i].hint)
    break
   case 'endWork':
    if(s.serviceTerm.met>=s.serviceTerm.target){
     gift(s,'flex',2);s.flags.workWin=true
     notes.push('서로의 약속을 지킨 '+s.serviceTerm.met+'주. 입학 전에 쓸 근무 변경이 2회 늘었다.')
    }else notes.push('함께 지킨 '+s.serviceTerm.met+'주. 이제 두 사람 모두 원래 근무표로 돌아왔다.')
    break
   case 'kind':s.flags.wantsKind=i===1;break
   case 'offerKind':
    notes.push(i===2?'추가 선발을 기다리며 원마다 등록 기한을 확인한다.':i===1?'등록을 마쳤다. 방과후와 차량은 따로 확인한다.':'다니던 어린이집에서 다음 반으로 옮길 자리를 확인했다.')
    break
   case 'joinKind':
    s.flags.planKind=!!i
    notes.push(i===1?'3월에 유치원으로 간다. 아침에 차를 타면 기운이 덜 들고 매달 통학과 방과후로 10만 원이 더 든다.':'3월에도 어린이집에 다닌다. 새 반의 선생님을 미리 만나 보자.')
    break
   case 'newclass':
    s.flags.outside=s.pick.joinKind===1
    if(s.flags.outside)notes.push('다음 정산부터 통학과 방과후 비용이 돌봄비에 합쳐진다.')
    break
   case 'summer':
    add(s,Y.dayFor(s,{when:['day=2']},s.d+1),'rota','summer');break
   case 'schoolcare':{
    const center=i===1&&v.id==='schoolcare-2'
    s.flags.careApply=v.id==='schoolcare-1'&&i===0?'swap':center?'center':'school'
    if(s.flags.careApply==='swap')gift(s,'flex',2)
    notes.push(s.flags.careApply==='swap'?'두 번의 근무 교대가 잡혔다.':'신청을 마쳤다. 다음 주에 이용 가능한 시간을 확인한다.')
    break
   }
   case 'breakApply':
    s.flags.breakApply=['school','center','home'][i]
    notes.push(i===2?'방학 첫 월요일은 가족 일정 안에서 맞춘다.':'방학 자리는 별도 신청이다. 7월 초에 회신이 온다.')
    break
   case 'careReply':case 'breakReply':{
    const seat=i===0&&v.when?.find(t=>t.startsWith('offer='))?.slice(6)||''
    s.flags[key==='careReply'?'seat':'summerSeat']=seat
    const label=key==='careReply'?'첫 단축 수업일':'방학 첫 월요일'
    const notice=seat==='center'?'지역 센터 13~17시':seat==='school'?'학교 돌봄 13~15시':'배정 시간 없음'
    notes.push(label+' · '+notice+' · '+(key==='careReply'?'11시':'9시')+'부터 인계할 때 반영된다.')
    break
   }
   case 'studio':case 'adjustStudio':case 'showcase':Y.studioChoice(s,v,o,notes);break
   case 'winter':if(i===1)gift(s,'service');if(i===2)s.flags.kinDay=true;break
   case 'vacation':
    if(i===2)s.flags.kinDay=true
    add(s,Y.dayFor(s,{when:['day=0']},at(s,'Y7.7.22')),'rota','break')
    break
   case 'entry':{
    let k=s.flags.hidden
    if(k)notes.push(Y.schoolBag[k][2])
    break
   }
  }
  if(o.code==='M'&&key!=='sickcall'&&key!=='late')s.count.called++
  if((v.topic==='word'||v.topic==='teach')&&o.bonus)s.flags.childquote=true
  if(v.topic==='memory'&&o.flag==='voice')s.flags.song=true
  if(v.tone==='joy'&&key!=='entry'&&key!=='back')s.count.smiles=(s.count.smiles||0)+1
  if(s.trouble&&s.trouble.key==='dawn'&&v.topic==='night'&&o.help==='night')s.trouble.heat=Math.max(5,s.trouble.heat-4)
 }
 function agendaItem(s,r){
  switch(r.kind){
   case 'mark':{
    const scene=mark(s,r.key)
    if(!scene)break
    if(r.key==='sickcall'){
     const status=s.home==='close'&&!s.flags.contact?'할머니가 가까워도 사전 인계 등록이 필요해요.':s.flags.contact?'미리 인계 방법을 정해 두었어요.':'지금 어느 쪽이 바로 출발할 수 있을까요?'
     open(s,scene,Y.whose(s,'carestart'),status)
    }else open(s,scene)
    break
   }
   case 'plan':s.prompt={kind:'plan',key:r.key,first:r.key==='firstplan'};break
   case 'game':s.prompt=makeGame(s,r.key,r.occasion);break
   case 'rota':s.prompt={kind:'rota',key:r.key};break
   case 'entry':Y.drain?.(s);s.stage='entry';s.entryDays=s.d;s.entryChoices=s.decisions.length;s.firstEnd=Y.wrap?.(s)||null;break
   case 'final':Y.drain?.(s);s.stage='end';s.fullEnd=Y.wrap?.(s)||null;break
   default:throw Error('알 수 없는 일정 '+r.kind)
  }
 }
 function stepOn(s){
  if(s.stage!=='entry')return false
  Y.logAction(s,['more',s.d]);s.after=true;s.stage='running';s.latest=null
  return true
 }
 function processMonth(s){
  const a=Y.pay(s)
  if(s.m>0&&s.m%3===0&&s.d<s.finish&&!(s.d<s.entry&&s.entry-s.d<10)){
   if(s.revision!==s.m)add(s,s.d,'plan','quarter',{priority:3})
  }
  if(s.m>0&&s.m%12===0)s.deferred.push({d:s.d,line:'두 사람의 반차가 각각 여덟 번씩 돌아왔다. 이 집에서는 최대 열한 번까지 가지고 간다.'})
  if(s.m===1||s.m===2||s.m===4||s.m===6||s.m===12||s.m===15||s.m===18||s.m===30||s.m===42||s.m===54||s.m===66){
   const due=db.health.filter(r=>r.anchor==='M'+s.m)
   if(due.length){
    record(s.messages,{d:s.d,title:'건강 수첩 · '+s.m+'개월 무렵',line:due.map(t=>t.title).slice(0,4).join(' · ')+'을 확인할 무렵이다. 정확한 일정은 수첩과 의료기관에서 확인한다.'})
    s.flags.bookmark=s.d
   }
  }
 }
 function offer(s){
  let future=s.agenda.find(x=>x.kind==='mark'||x.kind==='rota'||x.kind==='entry'||x.kind==='final')
  let quiet=(s.decisions.at(-1)?.d??0),gap=s.d-quiet,days=future?future.d-s.d:500
  let recent=s.decisions.filter(x=>s.d-x.d<29).length
  // Only add an unplanned interruption if there is room between fixed moments.
  if(s.d<32||s.d>=s.finish-5||gap<5||days<4||s.d< s.entry&&s.entry-s.d<8||recent>=3)return false
  if(Y.offerArc?.(s,gap,days))return true
  if(s.d-s.lastPool<9||s.reply.length>=4)return false
  let want=gap>26?.99:gap>17?.76:gap>11?.51:.29
  if(recent>=2)want*=.39
  if(s.m<12)want*=.69
  if(s.trouble)want*=.71
  if(draw(s,'visit.'+s.w)>want)return false
  let r=Y.findPool(s)
  if(!r)return false
  open(s,r);s.lastPool=s.d
  return true
 }
 function nextReply(s){
  s.reply.sort((a,b)=>a.d-b.d)
  return s.reply[0]?.d??Infinity
 }
 function advance(s){
  if(s.stage!=='running'||s.prompt)return s.prompt
  s.tick++
  let ran=false
  for(let guard=0;guard<24;guard++){
   let d=Math.min(s.nextWeek,s.nextVisit??Infinity,monthDay(s,s.nextMonth),s.agenda[0]?.d??Infinity,nextReply(s))
   if(ran&&d>s.d)return null
   if(!Number.isFinite(d)||d>s.finish||d<s.d)throw Error('달력 오류 '+s.d+' > '+d)
   s.d=d
   if(s.d===monthDay(s,s.nextMonth)){
    s.m=s.nextMonth++;processMonth(s);continue
   }
   if(s.agenda[0]?.d===d){
    agendaItem(s,s.agenda.shift())
    if(s.prompt||s.stage!=='running')return s.prompt
    continue
   }
   if(nextReply(s)===d){
    const r=s.reply.shift()
    if(s.used[r.id])continue
    if(!r.precise&&s.decisions.at(-1)?.d>=s.d-1&&(s.after?s.finish:s.entry)>s.d+3){
     const revised=Y.replyDay(s,all[r.id],r.d+2,(s.after?s.finish:s.entry)-1)
     if(revised!==null){r.d=revised;s.reply.push(r);continue}
    }
    open(s,all[r.id],r.from)
    return s.prompt
   }
   if(s.nextVisit===d){
    s.nextVisit=null
    if(offer(s))return s.prompt
    continue
   }
   if(s.nextWeek===d){
    s.nextWeek+=7;s.w++;ran=true
    const frame=weekStep(s)
    if(!Y.addBeat)record(s.weeknotes,{d:s.d,night:frame.night,line:frame.notes[0]||'한 주가 지났다.'})
    s.playedWeeks++
    // The week is measured relative to the birthday. A surprise can land on any day of that week.
    const visit=s.d+Math.floor(draw(s,'weekday.'+s.w)*7)
    if(!s.prompt&&visit===s.d)offer(s)
    else if(visit<s.finish)s.nextVisit=visit
    return s.prompt
   }
  }
  throw Error('같은 날에 너무 많은 일정')
 }
 function toNext(s){
  let guard=0
  while(!s.prompt&&s.stage==='running'){advance(s);if(guard++>160)throw Error('다음 일이 없음')}
  return s.prompt
 }
 function prepare(s,b,mid=false){
  if(!Y.confirmBoard(s,b,mid))return false
  if(s.m===0&&s.months.length===0)Y.pay(s)
  return true
 }
 function ahead(s){
  const d=s.agenda.find(r=>['mark','rota','game'].includes(r.kind)&&(festivals[r.key]||r.kind==='rota'||['carestart','notice','return','visit','schoolcare','kind','offerKind','joinKind','newclass','summer','winter','vacation','offerWork','midWork','endWork','careReply','breakApply','breakReply','studio','adjustStudio','showcase'].includes(r.key)))
  if(!d)return {d:s.finish,title:'첫 사진을 펼치는 날'}
  const title=festivals[d.key]||(d.kind==='rota'?Y.puzzles[d.key][0]:({carestart:'첫 등원',notice:'취학통지서',offerWork:'반년짜리 제안',midWork:'근무표 다시 맞추기',endWork:'여섯 달을 보낸 날',return:'복직 준비',kind:'어린이집·유치원 선택',offerKind:'새 학기 회신',joinKind:'통학과 등록 확인',newclass:'새로운 반',summer:'여름 돌봄',winter:'졸업 뒤 빈 시간',visit:'예비소집',schoolcare:'첫 하교 준비',vacation:'방학 돌봄',careReply:'첫 주 돌봄 회신',breakApply:'방학 돌봄 신청',breakReply:'방학 시간 확인',studio:'아이의 제안',adjustStudio:'전시 준비',showcase:'우리 집 전시회'})[d.key])
  return {d:d.d,title}
 }
 Object.assign(Y,{sort,add,repopulate,start,specials,agendaItem,processMonth,stepOn,advance,toNext,prepare,ahead})
})(globalThis.Yuga);
