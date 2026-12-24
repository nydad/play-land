/* 요일별 저녁 일정과 돌봄 시간표 */
'use strict';
((U,Y)=>{
 const {ico,item,sprite,portrait,button:btn,hint,iconButton:ic,join,each,h,html,pressed,disable,number,banner,actions,tiny,tap,bar,change,money,dayText,stage,brand,markRadio,glanceBar,travelTime,deltas,schedulePic,magnets}=U
 const {jobs,menus,roles,stances,terrain,age,monthDay,monthNo,cap,gist,profile,wish,summarize,preset,forecast,available,helper,draft,pacts}=Y
 const days='월화수목금토일'
 function getDraft(s,mid=false){
  if(!U.planDraft||mid!==U.planDraft.mid||U.planDraft.revision!==s.actions.length){
   let recommended=draft(s,U.prefs.style)
   const b=mid?{...s.board,slots:[...s.board.slots]}:recommended.board
   U.planDraft={mid,b,index:mid?Y.weekDay(s):0,revision:s.actions.length,reason:mid?'한 달에 한 번 계획을 고칠 수 있어요.':recommended.reason}
  }
  return U.planDraft
 }
 function preview(s,b,f){
  const warn=Object.entries(f.points).filter(([k,v])=>Y.warning[k]&&v<=Y.warning[k][0]).map(([k])=>terrain[k])
  const cost=Y.summarize(s,b).cost,ds=f.delta
  const term=Y.duty(s)
  const rings=['a','b','pair','bond','rest','cash']
  const want=b.want,count=f.summary.wanted,key=want==='home'?'rest':want
  const wish=want==='home'?'집에서 쉬는 날':menus[want][0]
  let words=warn.length?'조금 부족해요 · '+warn.join(' · '):count?wish+' 주 '+count+'회'+(s.m>=24&&count>=2&&!U.planDraft?.mid?' · 아이와 약속':''):'아이가 원해요 · '+wish
  return `<section class="outlook">
   <div class="between"><h4>${f.weeks}주 뒤 예상</h4><b class="caption">주간 활동비 ${money(cost)}</b></div>
   <div class="prevRow">${join(rings,k=>`<div class="prevChip"><small>${k==='cash'?'통장':k==='b'?Y.spouse(s)+' 기운':terrain[k]}</small><b>${k==='cash'?money(f.points[k]):number(f.points[k])}</b><span class="${ds[k]>0?'teal':ds[k]<0?'hot':'muted'}">${ds[k]?change(ds[k])+(k==='cash'?'만 원':''):'–'}</span></div>`)}</div>
   <div class="between"><small class="${warn.length?'hot':'teal'}">${words}</small>${btn('forecast','계산 방식 '+ico('about',15),'bare')}</div>
   ${s.m>=24&&count>=2&&!U.planDraft?.mid?`<small class="teal">${Y.promiseGoal(key)}</small>`:''}
   ${U.planNotes(f)}
   ${s.trouble?`<div class="caption">${h(s.trouble.title)} · ${Y.arcs[s.trouble.key].hint}</div>`:''}
   ${Y.artActive(s)?U.exhibitProgress(s,f.summary):''}
   ${term?`<div class="caption ${Y.dutyMatch(term,f.summary)?'teal':'hot'}">${term.label} · ${term.hint}　${Y.dutyMatch(term,f.summary)?'✓':'○'} ${s.serviceTerm.met}/14주</div>`:''}
   ${s.contracts.length?`<div class="planPacts">${join(s.contracts,p=>{let done=Y.matches(f.summary,p.key);return `<span class="stick ${done?'leaf':'red'}">${ico(done?'ok':'clock',13)}${pacts[p.key][0]} · ${done?'지킴':pacts[p.key][1]}</span>`})}</div>`:''}
  </section>`
 }
 function planTable(s,mid=false){
  let draft=getDraft(s,mid),{b,index}=draft
  let f=forecast(s,b),k=b.slots[index],role=roles[b.role]
  let locked=mid&&s.manualMonth===s.m
  const want=b.want
  return `<div class="planPage">
   ${mid?'':`<div class="between"><h2>${s.m?Y.age(s):'첫 3개월'} · 저녁 계획</h2>${btn('recPlan',ico('loop',15)+'배우자의 제안','btn squeeze')}</div>`}
   ${!mid&&s.period?`<details class="earlierQuarter"><summary>지난 3개월 돌아보기</summary>${review(s,Y.periodReview(s))}</details>`:''}
   <div class="desire">
    ${portrait(s,'kid',48,0)}<span class="grow"><b>${s.name} · ${menus[want][0]}</b><span>${html(s,gist(s,want))}</span></span>
    ${mid?btn('recPlan',ico('loop',15)+'배우자의 제안','btn squeeze'):wishButton(s,b)}
   </div>
   ${U.invitation(s,b)}
   <div class="planControls">
    <div class="between"><h4>저녁 일정</h4>${btn('aboutPlan','각 일정의 효과 '+ico('about',15),'bare')}</div>
    <div class="tabs presets">${each(stances,(id,stance)=>btn('stance:'+id,stance[0],'',pressed(b.dir===id)))}</div>
    ${magnets(s,b,'weekday',index)}
    <div class="planFocus"><b>${days[index]}요일 · ${menus[k][0]}</b><span>${menus[k][2]}</span></div>
    <div class="actGrid">${each(menus,(id,menu)=>{
     const why=available(s,id,index,b.slots)
     return btn('addAct:'+id,schedulePic(s,id,24)+`<span>${menu[0]}${Y.cost(s,id)?`<small>${money(Y.cost(s,id))}</small>`:''}</span>${why?ico('lock',12):''}`,'actOpt '+(why?'lockedAct':''),hint(why||menu[2])+pressed(k===id))
    })}</div>
   </div>
   <div class="rolesBox">
    <div class="between"><h4>내가 맡을 일</h4><small>${role[1]}</small></div>
    <div class="tabs">${each(roles,(id,role)=>btn('role:'+id,role[0],'',pressed(id===b.role)))}</div>
   </div>
   <div class="saving"><b>매달 돌봄 저금</b><div class="tabs">${join([0,5,10,20,35],n=>btn('funds:'+n,n?money(n):'없음','',pressed(n===b.fundRate)))}</div></div>
   ${preview(s,b,f)}
   ${draft.reason?`<p class="proposal">${portrait(s,'mate',32,0)}${h(draft.reason)}</p>`:''}
   <div class="between finishPlan">
    ${s.board?btn('keepPlan','기존 일정 가져오기','bare'):btn('autoplan',U.prefs.autoplan?'다음 일정은 배우자가 짜요':'다음 일정도 내가 짜요','bare',pressed(U.prefs.autoplan))}
    ${btn('setPlan',(locked?'이번 달 수정 완료':mid?'일정 바꾸기':'이렇게 지내기')+ico(locked?'lock':'ok',18),'btn primary',disable(locked))}
   </div>
  </div>`
 }
 // Non-blocking proposal. The player can take over before it goes into effect.
 function review(s,r,short=false){
  if(!r)return ''
  const score=(k,title)=>`<span><small>${title}</small><b>${number(r.before[k])}<i> → </i>${number(r.after[k])}</b></span>`
  const good=s.decisions.find(q=>q.id===r.memory)
  const title=good?Y.all[good.id].title:''
  return `<div class="planReview">
   <div class="between"><b>${short?'지난 3개월':Y.date(s,r.start)+' ~ '+Y.date(s,r.d)}</b>
    <small>${r.wakes?'밤에 달랜 기록 '+r.wakes+'회':'밤에 깬 기록 없음'} · 지킨 약속 ${r.kept}개</small></div>
   <div class="miniCompare">${score('rest','아이의 편안함')}${score('a',s.parent+' 기운')}${score('b',s.partner+' 기운')}${short?'':score('bond','교감')+score('pair','부부 사이')+score('cash','잔액(만 원)')}</div>
   ${good?btn('recall:'+good.id,item('photo',19)+`<span>${Y.date(s,good.d)} · ${html(s,title)}</span>`+ico('right',15),'rememberMoment'):''}
  </div>`
 }
 function wishButton(s,b){
  const focus=wish(s),proposed=Y.followWish(s,b)
  if(!proposed)return ''
  const key=focus==='home'?'rest':focus,extra=summarize(s,proposed).cost-summarize(s,b).cost
  return btn('tryWish',ico('heart',15)+'약속해 볼까?', 'wishAction',hint('일정 미리 보기 · '+Y.pacts[key][0]+' · 주 2회'+(extra?' · 주당 '+Y.price(extra):'')))
 }
 function planOffer(s){
  const a=U.autoChoice,b=a.value,want=b.want||wish(s),f=forecast(s,b),r=Y.periodReview(s)
  const scene={plan:true,place:s.d<30?'room':({walk:'park',meet:'garden',make:'table',book:'living',sound:'room',home:'sofa'})[want],
   tone:'joy',topic:want,form:'scene',voice:'kid',title:Y.say(s,'@의 저녁')}
  if(s.m>=8&&s.m<36){
   scene.pose=({home:s.m<16?'rock':'up',book:'lap',sound:'clap',make:s.m<12?'peek':'blocks',
    walk:Y.canWalk(s)?'finger':'return',meet:Y.canWalk(s)?'bubble':'lap'})[want]
  }else if(s.m>=36){
   const older=s.d>=s.entry,poses=older?
    {home:'hugback',book:'think',sound:'dancebig',walk:'hand',meet:'high',make:'desk'}:
    {home:'hug',book:'book',sound:'jump',walk:'run',meet:'greet',make:'draw'}
   scene.pose=poses[want]
  }
  const next=Y.ahead(s),year=Y.age(s)
  return `<article class="livePanel sheet offerPage">
   ${stage(s,scene,{cls:'offerArt',caption:false})}
   <section class="planOffer paper">
    <div class="between"><h2>${s.m?year:'우리 집 첫 3개월'}</h2>${btn('book:calendar',ico('clock',15)+h(next.title)+' · '+(next.d>s.d?'D-'+(next.d-s.d):'오늘'),'upcoming')}</div>
    <div class="offerVoice">${portrait(s,'kid',42,1)}<span class="grow">${html(s,gist(s,want))}</span>${wishButton(s,b)}</div>
    ${review(s,r,true)}
    ${U.invitation(s,b,true)}
    <div class="offerBoard">
     <small>${Y.spouse(s)}의 제안 · 앞으로 3개월</small>
     <div class="between"><b>${stances[b.dir][0]} · ${roles[b.role][0]}</b><small>주 ${money(f.summary.cost)}</small></div>
     ${magnets(s,b,'plan')}
     <p>${html(s,a.reason)}</p>
    </div>
    ${U.planNotes(f)}
    <div class="between acceptRow">${btn('take',ico('pen',15)+'일정 바꾸기','btn')}${btn('accept','이대로 지내기'+ico('ok',16),'btn primary')}</div>
    ${U.prefs.pause||U.waitForReader(s)?'<div class="proposalTip">일정을 확인해 주세요. 매달 한 번 바꿀 수 있어요.</div>':`<div class="proposalTip">잠시 후 이 일정으로 시작해요. 한 달에 한 번 바꿀 수 있어요.</div>
    <span class="autoLine" style="--wait:${U.proposalTime()}ms"></span>`}
   </section>
  </article>`
 }
 function planning(s,mid){
  if(!mid&&U.autoChoice?.kind==='plan')return planOffer(s)
  return `<article class="livePanel paper planOuter">${planTable(s,mid)}</article>`
 }
 function updatePlan(){
  const p=U.planDraft
  if(!p)return
  const old=U.$('.planPage')
  if(old)old.outerHTML=planTable(U.s,p.mid)
 }
 function alter(fn,comment=''){
  const t=U.planDraft
  if(!t)return
  if(t.mid&&U.s.manualMonth===U.s.m){banner('이번 달은 이미 한 번 고쳤어요. 다음 달에 다시 열려요.');return}
  fn(t.b,t);t.reason=comment
  U.snd?.('plan');updatePlan()
 }
 function startEdit(i){
  let s=U.s
  if(!s.board&&s.prompt?.kind!=='plan')return U.dialog('첫 일주일',`<div class="stack"><p>태어난 다음 날 첫 일정을 시작해요. 월요일부터 일요일까지 저녁을 어떻게 보낼지 정해요.</p><p>도움이 필요할 때는 언제든 아래 진행 메뉴에서 배우자의 역할을 바꿀 수 있어요.</p></div>`)
  if(s.stage!=='running')return
  if(s.prompt?.kind==='plan'){if(U.autoChoice||!U.planDraft)actions.take();if(i!==undefined)actions.weekday(i);else U.$('.planPage')?.scrollIntoView({block:'start'});return}
  U.planDraft=null
  const t=getDraft(s,true)
  if(i!==undefined)t.index=Number(i)
  U.dialog('저녁 계획 바꾸기',planTable(s,true),'wide schedule')
 }
 tap('tryWish',()=>{
  const s=U.s
  if(s?.prompt?.kind!=='plan')return
  const b=U.autoChoice?.value||U.planDraft?.b
  const next=b&&Y.followWish(s,b)
  if(!next)return
  // No action, date change or deduction until the player accepts.
  const want=wish(s),key=want==='home'?'rest':want
  const old=summarize(s,b),z=summarize(s,next)
  const edits=next.slots.flatMap((k,i)=>b.slots[i]===k?[]:[[i,b.slots[i],k]])
  const review=`<div class="stack wishSheet">
   <div class="flex">${portrait(s,'kid',58,1)}<p>${html(s,gist(s,want))}</p></div>
   <h3>“${Y.pacts[key][0]}”</h3>
   ${join(edits,([i,a,k])=>`<div class="wishDiff"><b>${days[i]}요일</b><span>${menus[a][0]}</span>${ico('right',15)}<b>${menus[k][0]}</b></div>`)}
   <div class="between"><b>${menus[want][0]}</b><span>매주 ${next.slots.flatMap((k,i)=>k===want?[days[i]+'요일']:[]).join('·')}</span></div>
   <div class="between"><b>주간 활동비</b><span>${money(old.cost)} → <b>${money(z.cost)}</b></span></div>
   <p>${Y.promiseGoal(key)}</p>
   <div class="flex"><small>지키면</small>${deltas(Y.pacts[key][3],true)}</div>
   <div class="between">${btn('close','돌아가기','btn')}${btn('promiseWish',ico('heart',18)+'이대로 약속하기','btn primary')}</div>
  </div>`
  U.dialog('아이와 약속하기',review)
 })
 tap('promiseWish',()=>{
  const s=U.s,b=U.autoChoice?.value||U.planDraft?.b
  if(s.prompt?.kind!=='plan'||!b)return
  const board=Y.followWish(s,b)
  if(!board)return
  U.dismiss(false);U.prefs.pause=false
  U.take({kind:'plan',value:board},'me')
 })
 tap('plan',startEdit)
 tap('weekday',i=>{U.planDraft.index=Number(i);updatePlan()})
 tap('stance',key=>alter((b,t)=>{t.b=preset(U.s,key,b.role,b.fundRate);t.b.want=b.want},stances[key][1]))
 tap('role',key=>alter(b=>{b.role=key},roles[key][1]))
 tap('funds',n=>alter(b=>{b.fundRate=Number(n)},n==='0'?'새 저금은 잠시 쉬어요.':'통장에서 저금으로 옮겨요. 언제든 다시 꺼낼 수 있어요.'))
 tap('addAct',key=>{
  const t=U.planDraft,{b,index}=t
  const need=available(U.s,key,index,b.slots)
  if(need)return banner(need)
  alter((b,t)=>{b.slots[index]=key})
 })
 tap('keepPlan',()=>alter((b,t)=>{t.b={...U.s.board,want:b.want,slots:[...U.s.board.slots]}}))
 tap('recPlan',()=>{
  const d=draft(U.s,U.prefs.style)
  alter((b,t)=>{t.b=d.board},d.reason)
 })
 tap('setPlan',()=>{
  let s=U.s,t=U.planDraft
  if(!t)return
  if(t.mid){
   const latest=s.latest
   if(Y.prepare(s,t.b,true)){
    s.latest=latest;U.planDraft=null;U.persist();U.dismiss(false);U.refresh()
    banner('일정을 바꿨어요. 다음 달에 다시 바꿀 수 있어요.')
   }
  }else U.take({kind:'plan',value:t.b},'me')
 })
 tap('aboutPlan',()=>{
  const s=U.s,explain=`<p class="small">먼저 요일을 누르고 아래의 일정을 골라 바꿔요. 아이의 관심과 가족의 기운에 따라 같은 활동도 다르게 느껴요.</p>
  <div class="explainActs">${each(menus,(k,v)=>`<div class="flex">${schedulePic(s,k,25)}<span><b>${v[0]}</b> · ${money(Y.cost(s,k))} <small>${v[2]}</small></span></div>`)}</div>`
  U.dialog('요일별 저녁 일정',explain,'normal','backPlan')
 })
 tap('backPlan',()=>{if(U.planDraft?.mid)U.dialog('저녁 계획 바꾸기',planTable(U.s,true),'wide schedule');else U.dismiss()})
 tap('forecast',()=>{
  const t=U.planDraft,{bill,weeks}=forecast(U.s,t.b)
  let desc=`<div class="stack"><p>지금 일정으로 ${weeks}주를 보냈을 때의 예상치예요. 밤에 깨는 횟수는 평균값으로 넣고, 앞으로 벌어질 사건과 약속 보상은 빼고 계산했어요.</p>
   <div class="subhead">이번 달 예상 가계부</div>
   ${join([['부부 합산 수입',bill.income],['추가 근무',bill.work],...(bill.assignment?[['6개월 근무 조정',bill.assignment]]:[]),['고정비',-bill.rent],['돌봄 등',-bill.care],[h(bill.article),-bill.basics],...(bill.wardrobe?[[h(bill.label),-bill.wardrobe]]:[]),['휴직 중 줄어든 수입',-bill.leave],['비상 생활비 이자',-bill.interest],['돌봄 저금',-bill.funding]],([label,v])=>`<div class="between"><span>${label}</span><b>${Y.price(v)}</b></div>`)}
   <p class="small">월급과 고정비는 매달 아이가 태어난 날짜에 정산해요. 이미 정산했다면 추가 근무와 저금은 다음 달부터 반영해요. 활동비는 매주 따로 나가요. 3·6·9·12월에는 계절옷도 사요. 금액은 게임용으로 정한 값이에요.</p></div>`
  U.dialog('예상 비용 계산',desc,'normal','backPlan')
 })
 const helperArt={club:'bag',sitter:'help',flex:'case',unpaid:'calendar'}
 function hicon(s,key,n=36){
  return ['a','b','kin'].includes(key)?portrait(s,key==='a'?'self':key==='b'?'mate':'gran',n,1):item(helperArt[key]||'clock',n)
 }
 const shortCrew={a:'나',b:'배우자',kin:'할머니',sitter:'시간제',flex:'근무 변경',club:'돌봄교실',unpaid:'무급 휴가'}
 function rotaDraw(s){
  if(!U.rota||U.rota.day!==s.d){
   const p=Y.arr(s)
   U.rota={day:s.d,p,values:p.periods.map(()=>''),index:0,why:'',example:null}
  }
  return U.rota
 }
 function rotaTable(s){
  let t=rotaDraw(s),{p,values,index}=t,q=Y.quote(s,p,values,true)
  let progress=q.coverage/p.total*100
  const choice=(key)=>{
   let ready=Y.legal(s,p,values,index,key),selected=values[index]===key
   let hint={a:'반차 '+s.points.aOff+'회',b:'반차 '+s.points.bOff+'회',kin:'도움 '+s.points.kin+'회',sitter:'연결 '+s.help.service+'회',flex:'변경 '+s.help.flex+'회',club:p.club?'13:00~'+Y.clock(p.until):'배정 없음',unpaid:'−24만 원'}[key]
   if(key==='club'&&!p.school)return ''
   const title=key==='club'&&p.seat==='center'?'지역 센터':shortCrew[key]
   return btn('crew:'+key,hicon(s,key,32)+`<span><b>${title}</b><small>${selected?'선택됨':hint}</small></span>${!ready.ok?ico('lock',13):''}`,'crewChoice '+(!ready.ok?'lockedAct':''),pressed(selected)+' title="'+h(ready.ok?helper[key][1]:ready.why)+'"')
  }
  return `<div class="rotaSheet">
  <div class="between"><h2>${h(p.title)}</h2>${btn('rotainfo',ico('about',16)+'방법','bare')}</div>
  <p class="rotaLead">${p.body}</p>
  <div class="routeProgress">
   <div class="between"><b>${Y.clock(p.begin)} → ${Y.clock(p.end)}</b><span>${q.done?'빈 시간 없음':Y.duration(p.total-q.coverage)+' 남음'}</span></div>
   ${bar(progress)}
   <div class="periods">${join(p.periods,(x,i)=>{
    let val=values[i],label=val==='club'&&p.seat==='center'?'지역 센터':shortCrew[val]
    return btn('period:'+i,`<b>${Y.clock(x.from)}</b><span>${val?hicon(s,val,33):ico('plus',20)}</span><b>${val?label:'비어 있음'}</b><small>~ ${Y.clock(x.to)}</small>`,'period '+(val?'covered':''),pressed(index===i)+hint(x.label+' · '+(label||'비어 있음')))
   })}</div>
  </div>
  <div class="between pickCrew"><b>${p.periods[index].label} 담당</b>${btn('clearPeriod',ico('x',14)+(values[index]==='unpaid'?'모두 비우기':'한 칸 비우기'),'bare',disable(!values[index]))}</div>
  <div class="crew">${join(Object.keys(helper),choice)}</div>
  <div class="rotaFee">
   <span class="${!q.ok||t.why?'hot':'muted'}">${h(!q.ok?q.why:t.why||t.hint||(q.done?'빈 시간 없이 다 정했어요.':'시간대를 고른 뒤 아이를 돌볼 사람을 눌러 주세요.'))}</span>
   ${q.charges.length?`<span>${q.charges.join(' · ')} · 인계 ${q.transfers}회</span>`:''}
   ${deltas(q.delta)}
  </div>
  <div class="between"><div class="flex">${btn('fill',ico('pen',16)+'배우자의 제안','btn')}${ic('undoFill','loop','처음부터 채우기')}</div>
  ${btn('setRoute','일정 확정 '+ico('ok',15),'btn primary',disable(!q.ok||!q.done))}</div>
  </div>`
 }
 function rotaPanel(s){
  let t=rotaDraw(s),v={place:t.p.place,pose:t.p.school?'nervous':s.m>36?'shy':'cling',title:t.p.title}
  return `<article class="livePanel sheet">${stage(s,v,{cls:'rotaStage',occasion:Y.duration(t.p.total)+' 돌봄'})}${rotaTable(s)}</article>`
 }
 function paintRoute(){
  const el=U.$('.rotaSheet')
  if(el)el.outerHTML=rotaTable(U.s)
 }
 tap('period',n=>{
  const t=U.rota,k=t.values[n];t.index=Number(n);t.why='';t.hint=k?helper[k][1]:''
  paintRoute()
 })
 tap('crew',k=>{
  const t=U.rota,i=t.index,q=Y.legal(U.s,t.p,t.values,i,k)
  if(!q.ok){t.why=q.why;paintRoute();banner(t.why);return}
  t.hint=helper[k][1];t.why='';t.values=Y.placeCrew(t.values,i,k)
  let next=t.values.findIndex((v,j)=>j>i&&!v)
  if(next<0)next=t.values.indexOf('')
  t.index=next<0?i:next;U.snd('plan');paintRoute()
 })
 tap('clearPeriod',()=>{let t=U.rota;t.why='';t.hint='';t.values=Y.placeCrew(t.values,t.index,'');paintRoute()})
 tap('undoFill',()=>{U.rota=null;paintRoute()})
 tap('fill',()=>{
  const t=U.rota
  t.example=t.example||Y.suggested(U.s,t.p,U.prefs.style);t.values=[...t.example]
  t.why='';t.hint='배우자가 짜 본 시간표예요. 바꾸고 싶은 시간을 눌러 보세요.';U.snd('plan');paintRoute()
 })
 tap('rotainfo',()=>{
  const s=U.s,p=U.rota.p
  U.dialog('돌봄 시간표 짜는 법',`<div class="stack">
  <p>아이를 데리러 가서 부모 중 한 명이 집에 올 때까지 ${Y.duration(p.total)} 동안 돌봐야 해요. 시간을 고르고 담당자를 누르면 다음 빈칸으로 이동해요.</p>
  <p class="small">오늘은 내가 ${Y.clock(p.back[0])}, 배우자가 ${Y.clock(p.back[1])}에 집에 와요. 중간에 돌보는 사람이 자주 바뀌면 아이가 피곤할 수 있어요.</p>
  ${each(helper,(k,[a,b])=>`<div class="flex">${hicon(s,k,36)}<div><b>${a}</b><p class="small">${b}</p></div></div>`)}
  <div class="subnote">${ico('about')}<span>시간과 이용료, 반차 횟수는 이 가족의 게임 설정이에요. 실제 제도는 수첩에서 확인해요.</span></div></div>`)
 })
 tap('setRoute',()=>U.take({kind:'rota',value:U.rota.values},'me'))
 Object.assign(U,{getDraft,review,planTable,planning,updatePlan,preview,rotaPanel,rotaDraw,paintRoute,hicon,shortCrew})
})(globalThis.YugaUI,globalThis.Yuga);
