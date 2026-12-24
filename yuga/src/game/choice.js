/* 미리 읽는 값과 실제로 드는 비용을 한 함수에서 만든다. */
'use strict';
((Y)=>{
 const {db,cap,record,merge,apply,acts,terrain,roles,interests,cast,all,test,mark,slots,at,monthDay,one,draw,pacts,sign,ready,basics,whose,dates,ledger}=Y
 const need={
  near:'오늘 올 수 있는 가족이 없어요',friend:'도와줄 이웃과 먼저 약속해요',service:'먼저 돌봄 연결을 마쳐야 해요',flex:'먼저 업무 인계를 준비해요',grand:'가족과 일정을 먼저 맞춰요',proof:'증빙을 먼저 확인해요',join:'첫 등원 후 가능해요',
  'flag.voice':'녹음한 목소리가 있어야 해요','flag.contact':'사전 인계 등록이 필요해요','flag.song':'우리 집 노래가 아직 없어요','flag.pen':'앞서 쓴 편지가 있어야 해요',
  'flag.arrive':'앞서 서로 도착 신호를 정해야 해요','flag.help':'미리 도와줄 사람을 만나요','flag.teacher':'교사와 미리 정한 약속이 필요해요','flag.room':'조용히 쉴 자리를 먼저 찾아요','flag.buddy':'친해진 이웃이 있어야 해요'
 }
 const storySafe={
  food:'계속 세게 토하거나 토사물이 녹색이거나 피가 섞여 있다면 바로 응급 진료를 받아요. 탈수가 의심돼도 바로 진료를 받아요. 숨쉬기 힘들거나 깨우기 어려우면 바로 119에 도움을 요청해요.',
  fever:'위급하면 보호자를 기다리지 말고 바로 119에 연락해요. 발열만으로 전염성이나 등원 날짜를 정하지 않아요.',
  absence:'의료진과 기관의 안내를 확인해요. 감염 아동 돌봄의 대상 여부와 실제 연결 가능 시간은 별도로 확인해요.',
  allergy:'식품 알레르기가 의심되면 의료진과 상의해요. 호흡 곤란, 혀나 목 부음 등 중증 반응이 의심되면 즉시 119에 연락하고 응급 지침을 따라요.',
  cry:'어떤 경우에도 아기를 흔들지 않아요. 버거우면 잠시 아기를 안전하게 눕히고 도움을 청해요. 평소와 다른 울음은 바로 진료받아요.'
 }
 const childNote='발달이 걱정되거나 전에 하던 동작을 더 이상 하지 못하면 바로 소아청소년과에 상담하세요.'
 const nightNote='영아를 재울 때는 이불·베개·인형 없이 단단하고 평평한 별도 잠자리에 등을 대고 눕혀요.'
 const heads={first:'내일부터 ‘계획’에서 저녁 일정을 바꿀 수 있어요.',hundred:'태어난 날부터 세어 오늘이 딱 100일째예요.',twohundred:'태어난 날부터 세어 벌써 200일째예요.',threehundred:'태어난 날을 포함해 300일째예요.',dol:'첫돌에 아직 걷지 않는 아이도 있어요. 걱정되면 검진 때 물어보세요.',word:'말이 트이는 시기는 아이마다 달라요. 손짓과 말귀를 알아듣는 모습도 함께 살펴요.',kind:'신청 후에는 선발 결과와 실제로 이용할 수 있는 시간도 확인하세요.',center:'보호자가 함께하는 수업이라 아이만 맡길 수는 없어요.',notice:'2026년생의 통상 취학 기준일은 2033년 3월 1일이에요. 행사 날짜는 학교마다 달라요.',entry:'게임에서 정한 학교의 입학식이에요. 오늘과 평소 하교 시각이 다를 수 있어요.'}
 function guard(s,r){
  if(r.id==='eat-2'||r.topic==='food'&&['spit','eat'].includes(r.slot)||r.when?.includes('vomit'))return storySafe.food
  if(r.id==='roll-3')return '먹을 땐 상체를 세워 안정적으로 앉히고 끝까지 곁에서 지켜봐요. 고개를 돌리면 억지로 먹이지 않아요.'
  if(['fever','absence','allergy','cry'].includes(r.topic)&&!(r.origin==='reply'&&r.tone==='joy'))return storySafe[r.topic]
  if(s.m<12&&['night','roll'].includes(r.topic))return nightNote
  if((['follow','talk','compare','respond','lateStep','littleTurn'].includes(r.slot)||r.when?.includes('development'))&&r.tone!=='joy'&&!['follow-3','talk-4'].includes(r.id))return childNote
  return heads[r.slot]||''
 }
 function gateReason(rule){
  if(need[rule])return need[rule]
  let m=/^([\w.]+)>(\d+)$/.exec(rule)
  if(m){const k=m[1].replace('p.','');return (terrain[k]||'준비')+' '+(+m[2]+1)+' 이상일 때 가능해요'}
  return '앞에서 준비한 경우에만 가능해요'
 }
 // A specific remedy from the past six weeks can be tried again.
 const ways={
  hands:['교대와 분담','함께 맡기','집안일과 돌봄을 나누거나 같이 해 본 경험'],
  hush:['곁에서 기다리기','잠깐 쉬기','할 일을 덜고 기다리거나 이야기를 들은 경험'],
  town:['집 밖의 도움','밖에서 찾기','집 밖에서 사람을 만나거나 지원을 찾아본 경험'],
  work:['일정과 살림','미리 준비','시간과 돈을 마련하거나 일정을 옮겨 본 경험']
 }
 function wayOf(code){
  return Object.keys(ways).find(k=>Y.methods[k][code])
 }
 function recentWays(s,includeToday=false){
  const bag={}
  for(let i=s.decisions.length-1;i>=0;i--){
   const d=s.decisions[i],ago=s.d-d.d
   if(ago>42)break
   if(!includeToday&&!ago)continue
   const k=wayOf(d.code)
   if(k&&!bag[k])bag[k]={...d,left:43-ago,title:all[d.id].title,label:all[d.id].options[d.i].label}
   if(Object.keys(bag).length===4)break
  }
  return bag
 }
 function option(s,r,o,i,z){
  const act=acts[o.code];if(!act)throw Error('알 수 없는 선택 '+r.id+' '+o.code)
  let why=ready(s,o.code),delta={...act[1]},heat=0,promise='',flag='',bonus='',risk=0,day=0,help='',marks=[],method='',gain=0
  for(const x of o.mods||[]){
   let m
   if(x[0]==='?'){if(!why&&!test(s,x.slice(1),r.id,z))why=gateReason(x.slice(1));continue}
   if(x.startsWith('p.')){promise=x.slice(2);if(!pacts[promise])throw Error('약속 '+promise);continue}
   if(x.startsWith('g.')){flag=x.slice(2);continue}
   if(x.startsWith('cut.')){help=x.slice(4);continue}
   if(x.startsWith('fix.')){method=x.slice(4);continue}
   if(x[0]==='+'){bonus=x.slice(1);if(!interests.includes(bonus))throw Error('관심 '+bonus);delta=merge(delta,{[bonus]:5});continue}
   if((m=/^r(\d+)$/.exec(x))){risk=Number(m[1]);continue}
   if((m=/^d(\d+)$/.exec(x))){day=+m[1];continue}
   if((m=/^([a-zA-Z]+)([-+]\d+)$/.exec(x))){
    if(m[1]==='heat')heat+=+m[2]
    else if(m[1]==='route')gain+=+m[2]
    else if(Object.hasOwn(terrain,m[1]))delta=merge(delta,{[m[1]]:+m[2]})
    else throw Error('조정할 값 '+m[1])
    continue
   }
   throw Error('알 수 없는 표기 '+r.id+' '+x)
  }
  const usedWay=o.way==='team'?(s.help.flex>0?{team:true}:null):o.way?recentWays(s)[o.way]:null
  if(o.way==='team'){
   if(!usedWay)why='저녁 계획에서 ‘업무 인계’를 선택해 근무 변경을 준비하세요'
   else marks.push('미리 한 업무 인계')
  }else if(o.way){
   if(!usedWay)why='지난 6주 안에 ‘'+ways[o.way][0]+'’ 경험 필요'
   else marks.push('지난번처럼 · '+ways[o.way][0])
  }
  const pick=o.policy??i
  // Everyday tradeoffs that remain in effect after this scene
  switch(r.slot){
   case 'leave':marks.push(pick===0?'함께 쉬는 달 ↑':pick===1?'이어 쉬기':'단축 협의')
    if(pick===0)delta=merge(delta,{a:9,b:9})
    else if(pick===1)delta=merge(delta,{bWork:-5})
    break
   case 'wait':marks.push(pick===0?'통근 동선':pick===1?'연장 문의':'적응 준비');break
   case 'return':marks.push((r.id==='return-1'?pick===0:pick===1)?'도움 연결':'근무 조정');break
   case 'night':case 'relayNight':marks.push(['둘이 교대','내가 새벽 담당',s.partner+' 새벽 담당'][pick]);break
   case 'sickcall':if(pick===4)marks.push('근무 변경 1회 사용');break
   case 'offerWork':case 'midWork':marks.push(Y.dutyText(Y.dutyPlans[pick]));break
   case 'kind':marks.push(pick===1?'유치원 지원':'재원 상의');break
   case 'offerKind':case 'joinKind':marks.push(pick===2?'추가 연락 대기':pick===1?'유치원 · 월 10만 원 추가':'어린이집 재원');break
   case 'studio':case 'adjustStudio':
    marks.push(Y.hintArt(Y.idea(s),pick));break
   case 'breakApply':marks.push(['학교에 신청','지역 센터에 신청','직접 돌봄'][pick]);break
   case 'careReply':case 'breakReply':
    if(r.when.some(t=>t.startsWith('offer=')))marks.push(pick===0?'배정 확인':'직접 돌봄')
    break
   case 'schoolcare':marks.push(pick===1?(r.id==='schoolcare-1'?'학교 돌봄':'지역 돌봄'):r.id==='schoolcare-1'?'교대 조정':'학교 돌봄');break
  }
  if(r.origin==='arc'&&s.trouble&&r.id.split('.')[0]===s.trouble.key&&heat)marks.push('부담 '+(heat>0?'+':'')+heat)
  const p=s.points
  if((delta.aOff||0)<0&&p.aOff<-delta.aOff)why='내게 남은 반차가 모자라요'
  if((delta.bOff||0)<0&&p.bOff<-delta.bOff)why=s.partner+' 반차가 모자라요'
  if(delta.cash<0&&p.cash<-delta.cash&&!['U','CC'].includes(o.code)&&r.options.some(a=>!['E','V','TT','VV','U','CC'].includes(a.code)&&!ready(s,a.code)&&!a.mods?.some(x=>x.startsWith('?')||x.startsWith('cash-')||x.includes('Off-'))))why='통장에 '+Y.won(-delta.cash)+' 이상 있어야 해요'
  if(risk)risk=cap(Math.round(risk+(50-Math.min(s.points.a,s.points.b))*.24+(s.press.work||0)),5,85)
  if(help)marks.push(({service:'돌봄 연결',flex:'근무 바꿈',early:'이른 귀가',night:'밤 교대',help:'방문 도움',tight:'밀린 일정'})[help]||'다음 달 준비')
  if(promise)marks.push(pacts[promise][0])
  return {...o,i,pick,why,usedWay,delta,heat,promise,flag,bonus,risk,day,help,method,marks,gain}
 }
 function view(s,p=s.prompt){
  if(!p||p.kind!=='story')return null
  const r=all[p.id],z=s.board?Y.summarize(s):null
  const options=r.options.map((o,i)=>option(s,r,o,i,z))
  if(options.every(o=>o.why))throw Error('고를 수 없음 '+r.id+' '+JSON.stringify(options.map(o=>o.why)))
  return {...r,options,guard:guard(s,r),from:p.from,context:p.context}
 }
 function since(s,topic,skip){
  for(let i=s.decisions.length-1;i>=0;i--){
   const d=s.decisions[i]
   if(d.topic===topic&&d.id!==skip&&s.d-d.d<410)return whose(s,d.key)
  }
 }
 function open(s,r,from,context){
  if(!r)throw Error('없는 장면')
  let prior=from||whose(s,r.link)||whose(s,r.when?.find(t=>t.startsWith('prev='))?.slice(5))||null
  const hint=Y.trail(s,r)
  if(!prior&&hint)prior=hint.prior
  if(!prior&&r.origin==='pool'){
    let label=r.when?.find(t=>t.startsWith('prev='))
    if(label)prior=whose(s,label.split('=')[1])
    if(!prior)prior=since(s,r.topic,r.id)||null
  }
  if((r.topic==='night'||r.topic==='space')&&s.flags.noisy>=s.w&&s.flags.soundId)prior=whose(s,s.flags.soundId)||prior
  s.prompt={kind:'story',id:r.id,from:prior,context:context||''}
  if(hint)s.prompt.hint=hint
  return s.prompt
 }
 const gift=(s,key,n=1)=>{s.help[key]=cap((s.help[key]||0)+n,0,6)}
 function choose(s,i,by='me'){
  if(s.stage!=='running'||s.prompt?.kind!=='story')return false
  let v=view(s),o=v.options[i]
  if(!o||o.why)return false
  const key=v.slot||v.id
  const open=v.options.reduce((mask,item,j)=>item.why?mask:mask|(1<<j),0)
  const memory={d:s.d,id:v.id,key,i,by,open,pick:o.pick,code:o.code,tone:v.tone,place:v.place,topic:v.topic,from:v.from?.id||''}
  if(s.prompt.hint)memory.hint=s.prompt.hint
  s.used[v.id]=s.d+1;s.pick[key]=o.pick;s.chosen[key]={id:v.id,i,d:s.d}
  s.choiceCount[o.code]=(s.choiceCount[o.code]||0)+1;s.themes[v.topic]=(s.themes[v.topic]||0)+1
  s.decisions.push(memory)
  Y.logAction(s,['story',s.d,v.id,i,by])
  let delta=apply(s,o.delta);ledger(s,delta.cash,v.title)
  let changes=[],line=o.echo
  if(o.usedWay?.team)memory.team=true
  else if(o.usedWay){
   memory.repeated=o.usedWay.id
   changes.push('「'+o.usedWay.title+'」에서 해 본 일이 도움이 됐다.')
  }
  if(o.promise)sign(s,o.promise,v.title)
  if(o.flag)s.flags[o.flag]=true
  if(o.help){
   if(['service','flex','near'].includes(o.help))gift(s,o.help)
   else s.support[o.help]=s.w+5
  }
  if(o.risk&&draw(s,'risk.'+v.id+'.'+i)*100<o.risk){
   s.support.tight=s.w+3
   changes.push('밀린 일 때문에 앞으로 2주 동안은 저녁이 바쁠 것 같다.')
   memory.slip=1;s.count.skips++
  }
  if(['class','center','stage','meet'].includes(v.topic)&&(o.code==='V'||o.code==='O'||o.code==='Z'||(v.slot==='center'&&!o.pick))){
   s.flags.noisy=s.w+2;s.flags.soundId=key
  }
  const from=whose(s,key)
  const later=o.later||(v.slot&&!v.when&&basics[v.slot]?(test(s,basics[v.slot].rule,v.slot)?basics[v.slot].yes:basics[v.slot].no):'')
  if(later)s.deferred.push({d:s.d+Math.max(1,Math.min(11,Math.floor(draw(s,'after.'+v.id)*10)+2)),line:later,from})
  if(v.routes){
   let gap=o.day||14+7*Math.floor(draw(s,'wait.'+v.id)*6)
   const end=Math.min(monthDay(s,Math.min(105,v.hi+4)),s.after?s.finish:s.entry)-2
   const d=Y.replyDay(s,all[v.routes[i]],s.d+gap,end,s.d+3)
   if(d==null)throw Error('다음 장면이 달력과 맞지 않아요 '+v.id)
   s.reply.push({d,id:v.routes[i],from})
  }
  if(v.origin==='pool')s.count.other++
  if(v.origin==='arc')delta=merge(delta,Y.chooseArc(s,v,o,changes))
  s.prompt=null
  if(Y.specials)Y.specials(s,v,o,changes)
  if(v.slot&&Y.ties[v.slot]){
   let a=Y.drawFrom(s,v.slot,Y.ties)
   if(a){let offset=Number(a.when.find(k=>k.startsWith('days='))?.slice(5)||12);s.reply.push({d:Y.dayFor(s,a,s.d+offset),id:a.id,from,precise:true})}
  }
  const notes=Y.warn(s);changes.push(...notes)
  s.latest={kind:'story',title:v.title,id:v.id,key,place:v.place,pose:v.pose,d:s.d,line,i,by,tone:v.tone,delta,changes}
  record(s.messages,{d:s.d,title:v.title,line,delta,by,changes},80)
  if(v.tone==='joy'||v.slot&&Y.isFestival?.(key))s.saved.push({d:s.d,id:v.id,i,place:v.place,pose:v.pose,line:o.echo})
  return s.latest
 }
 Object.assign(Y,{ways,wayOf,recentWays,need,storySafe,guard,gateReason,option,view,whose,since,open,gift,choose})
})(globalThis.Yuga);
