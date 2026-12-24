/* 일곱 저녁과 실제 분 단위의 인계표 */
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
  let words=warn.length?warn.join(' · ')+'에 여유가 적어요.':f.summary.wanted?'좋아하는 저녁이 '+f.summary.wanted+'번 있어요.':'아이가 좋아하는 일정도 하나 넣어 볼까요?'
  return `<section class="outlook">
   <div class="between"><h4>${f.weeks}주 뒤 예상</h4><b class="caption">한 주 지출 ${cost}만 원</b></div>
   <div class="prevRow">${join(rings,k=>`<div class="prevChip"><small>${k==='cash'?'통장':terrain[k]}</small><b>${k==='cash'?money(f.points[k]):number(f.points[k])}</b><span class="${ds[k]>0?'teal':ds[k]<0?'hot':'muted'}">${ds[k]?change(ds[k])+(k==='cash'?'만':''):'–'}</span></div>`)}</div>
   <div class="between"><small class="${warn.length?'hot':'teal'}">${words}</small>${btn('forecast','계산 방식 '+ico('about',15),'bare')}</div>
   ${s.trouble?`<div class="caption">${h(s.trouble.title)} · ${Y.arcs[s.trouble.key].hint}</div>`:''}
   ${Y.artActive(s)?U.exhibitProgress(s,f.summary):''}
   ${term?`<div class="caption ${Y.dutyMatch(term,f.summary)?'teal':'hot'}">${term.label} · ${term.hint}　${Y.dutyMatch(term,f.summary)?'✓':'○'} ${s.serviceTerm.met}/14주</div>`:''}
   ${s.contracts.length?`<div class="planPacts">${join(s.contracts,p=>{let done=Y.matches(f.summary,p.key);return `<span class="stick ${done?'leaf':'red'}">${ico(done?'ok':'clock',13)}${pacts[p.key][0]} · ${done?'지킴':pacts[p.key][1]}</span>`})}</div>`:''}
  </section>`
 }
 function planTable(s,mid=false){
  let draft=getDraft(s,mid),{b,index}=draft
  let f=forecast(s,b),k=b.slots[index],role=roles[b.role],dir=stances[b.dir]
  let locked=mid&&s.manualMonth===s.m
  const want=b.want
  return `<div class="planPage">
   ${mid?'':`<div class="between"><h2>${s.m?Y.monthNo(s)>=36?Y.age(s,s.d,true)+'의 '+Y.seasonName(Y.stamp(s)):'생후 '+s.m+'개월':'첫 석 달'} · 저녁 계획</h2>${btn('recPlan',ico('loop',15)+'배우자의 제안','btn squeeze')}</div>`}
   <div class="desire">
    ${portrait(s,'kid',48,0)}<span class="grow"><b>${s.name} · ${menus[want][0]}</b><span>${html(s,gist(s,want))}</span></span>
    ${mid?btn('recPlan',ico('loop',15)+'배우자의 제안','btn squeeze'):''}
   </div>
   <div class="planControls">
    <div class="between"><h4>저녁 짜기</h4>${btn('aboutPlan','각 일정의 효과 '+ico('about',15),'bare')}</div>
    <div class="tabs presets">${each(stances,(id,stance)=>btn('stance:'+id,stance[0],'',pressed(b.dir===id)))}</div>
    ${magnets(s,b,'weekday',index)}
    <div class="planFocus"><b>${days[index]}요일 · ${menus[k][0]}</b><span>${menus[k][2]}</span></div>
    <div class="actGrid">${each(menus,(id,menu)=>{
     const why=available(s,id,index,b.slots)
     return btn('addAct:'+id,schedulePic(s,id,24)+`<span>${menu[0]}${Y.cost(s,id)?`<small>${Y.cost(s,id)}만</small>`:''}</span>${why?ico('lock',12):''}`,'actOpt '+(why?'lockedAct':''),hint(why||menu[2])+pressed(k===id))
    })}</div>
   </div>
   <div class="rolesBox">
    <div class="between"><h4>이번 내 몫</h4><small>${role[1]}</small></div>
    <div class="tabs">${each(roles,(id,role)=>btn('role:'+id,role[0],'',pressed(id===b.role)))}</div>
   </div>
   <div class="saving"><b>매달 돌봄 저금</b><div class="tabs">${join([0,5,10,20,35],n=>btn('funds:'+n,n?n+'만':'없음','',pressed(n===b.fundRate)))}</div></div>
   ${preview(s,b,f)}
   ${draft.reason?`<p class="proposal">${portrait(s,'mate',32,0)}${h(draft.reason)}</p>`:''}
   <div class="between finishPlan">
    ${s.board?btn('keepPlan','기존 일정 가져오기','bare'):btn('autoplan','다음부터 배우자에게 맡기기','bare',pressed(U.prefs.autoplan))}
    ${btn('setPlan',(locked?'이번 달 수정 완료':mid?'새 저녁 적용':'이렇게 지내기')+ico(locked?'lock':'ok',18),'btn primary',disable(locked))}
   </div>
  </div>`
 }
 function planning(s,mid){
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
  if(!s.board&&s.prompt?.kind!=='plan')return U.dialog('첫 일주일',`<div class="stack"><p>태어난 다음 날 첫 일정을 시작해요. 하루에 한 칸씩, 자주 보내는 일곱 저녁을 정합니다.</p><p>도움이 필요할 때는 언제든 ‘맡기기’에서 배우자의 역할을 바꿀 수 있어요.</p></div>`)
  if(s.stage!=='running')return
  if(s.prompt?.kind==='plan'){if(i!==undefined)actions.weekday(i);else U.$('.planPage')?.scrollIntoView({block:'start'});return}
  U.planDraft=null
  const t=getDraft(s,true)
  if(i!==undefined)t.index=Number(i)
  U.dialog('저녁 계획 바꾸기',planTable(s,true),'wide schedule')
 }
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
    banner('바꾼 저녁으로 지내요. 다음 달에 다시 고칠 수 있어요.')
   }
  }else U.take({kind:'plan',value:t.b},'me')
 })
 tap('aboutPlan',()=>{
  const s=U.s,explain=`<p class="small">먼저 요일을 누르고 아래의 일정을 골라 바꿔요. 아이의 관심과 가족의 기운에 따라 같은 활동도 다르게 느껴요.</p>
  <div class="explainActs">${each(menus,(k,v)=>`<div class="flex">${schedulePic(s,k,25)}<span><b>${v[0]}</b> · ${Y.cost(s,k)}만 원 <small>${v[2]}</small></span></div>`)}</div>`
  U.dialog('일주일에 일곱 번',explain,'normal','backPlan')
 })
 tap('backPlan',()=>{if(U.planDraft?.mid)U.dialog('저녁 계획 바꾸기',planTable(U.s,true),'wide schedule');else U.dismiss()})
 tap('forecast',()=>{
  const t=U.planDraft,{bill,weeks}=forecast(U.s,t.b)
  let desc=`<div class="stack"><p>일정을 그대로 유지할 때 다음 ${weeks}주 동안 일어나는 변화예요. 밤에 깨는 횟수는 평균값으로 넣고, 앞으로 벌어질 사건과 약속 보상은 빼고 계산했어요.</p>
   <div class="subhead">이번 달의 가상 가계부</div>
   ${join([['두 사람 수입',bill.income],['추가 근무',bill.work],...(bill.assignment?[['반년 근무표',bill.assignment]]:[]),['고정비',-bill.rent],['돌봄 등',-bill.care],[h(bill.article),-bill.basics],...(bill.wardrobe?[[h(bill.label),-bill.wardrobe]]:[]),['휴직 중 줄어든 수입',-bill.leave],['비상 생활비 이자',-bill.interest],['돌봄 저금',-bill.funding]],([label,v])=>`<div class="between"><span>${label}</span><b>${change(v)}만 원</b></div>`)}
   <p class="small">월 정산은 매달 생일과 같은 날짜에 한 번 해요. 이미 정산한 달에는 추가 근무와 저금은 다음 달부터 적용합니다. 활동비는 한 주가 갈 때마다 따로 나가요. 3·6·9·12월에는 계절옷도 사요. 금액은 게임용으로 정한 값이에요.</p></div>`
  U.dialog('예상에 들어간 값',desc,'normal','backPlan')
 })
 const helperArt={club:'bag',sitter:'help',flex:'case',unpaid:'calendar'}
 function hicon(s,key,n=36){
  return ['a','b','kin'].includes(key)?portrait(s,key==='a'?'self':key==='b'?'mate':'gran',n,1):item(helperArt[key]||'clock',n)
 }
 const shortCrew={a:'나',b:'배우자',kin:'할머니',sitter:'시간제',flex:'근무 변경',club:'돌봄교실',unpaid:'하루 비움'}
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
   let hint={a:'반차 '+s.points.aOff+'회',b:'반차 '+s.points.bOff+'회',kin:'도움 '+s.points.kin+'회',sitter:'연결 '+s.help.service+'회',flex:'변경 '+s.help.flex+'회',club:p.club?'13시~'+Y.clock(p.until):'배정 없음',unpaid:'전체 −24만'}[key]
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
   <span class="${!q.ok||t.why?'hot':'muted'}">${h(!q.ok?q.why:t.why||t.hint||(q.done?'이제 일정표대로 만날 수 있어요.':'윗줄에서 시간을 고르고 맡을 사람을 눌러요.'))}</span>
   ${q.charges.length?`<span>${q.charges.join(' · ')} · 인계 ${q.transfers}회</span>`:''}
   ${deltas(q.delta)}
  </div>
  <div class="between"><div class="flex">${btn('fill',ico('pen',16)+'배우자의 제안','btn')}${ic('undoFill','loop','처음부터 채우기')}</div>
  ${btn('setRoute','인계 확정 '+ico('ok',15),'btn primary',disable(!q.ok||!q.done))}</div>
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
  t.why='';t.hint='배우자가 이렇게 이었어요. 한 칸씩 다시 바꿔 봐도 좋아요.';U.snd('plan');paintRoute()
 })
 tap('rotainfo',()=>{
  const s=U.s,p=U.rota.p
  U.dialog('빈 시간을 잇는 법',`<div class="stack">
  <p>첫 만남부터 먼저 집에 올 사람의 도착까지 ${Y.duration(p.total)}을 채워요. 위에서 시간을, 아래에서 담당자를 누르면 다음 빈칸을 골라 줘요.</p>
  <p class="small">오늘 두 사람의 도착 시각은 ${travelTime(s)}예요. 이동과 보호자 확인은 완료한 시간만 넣습니다. 인계가 잦으면 피곤할 수 있어요.</p>
  ${each(helper,(k,[a,b])=>`<div class="flex">${hicon(s,k,36)}<div><b>${a}</b><p class="small">${b}</p></div></div>`)}
  <div class="subnote">${ico('about')}<span>시간과 이용료, 반차 횟수는 이 가족의 게임 설정이에요. 실제 제도는 수첩에서 확인해요.</span></div></div>`)
 })
 tap('setRoute',()=>U.take({kind:'rota',value:U.rota.values},'me'))
 Object.assign(U,{planTable,planning,updatePlan,preview,rotaPanel,rotaDraw,paintRoute,hicon,shortCrew})
})(globalThis.YugaUI,globalThis.Yuga);
