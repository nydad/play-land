/* The invitation suggests edits, it never spends money or accepts a plan on open. */
'use strict';
((U,Y)=>{
 const {tap,ico,h,html,join,item,button:btn,disable,banner,portrait,money}=U
 const {pacts,menus,readyToPlan,postponed,planFits,summarize,opportunity,adjustPlan,byPage,byMemory,date}=Y
 const days='월화수목금토일'
 function planNotes(t){
  const lines=[t.reduced?'잔액이 모자라 '+t.reduced+'주 동안은 돈이 들지 않는 놀이를 해요.':'',
   t.rested?'쉬는 시간이 필요해서 '+t.rested+'주 동안은 바쁜 저녁을 일주일에 이틀로 줄여요.':'',
   t.paused?'생활비부터 쓰려고 '+t.paused+'개월 동안은 저금을 쉬어요.':''].filter(Boolean)
  return lines.length?`<p class="adjustNote">${ico('about',14)}${h(lines.join(' '))}</p>`:''
 }
 function invitation(s,b,small=false){
  if(!Y.familyActive(s))return ''
  const upcoming=opportunity(s),plans=readyToPlan(s),page=upcoming&&byPage[upcoming.occasion]
  const alternate=postponed(s).find(q=>!small||s.d-q.ended<96)
  const urgent=s.points.cash<35||Math.min(s.points.a,s.points.b,s.points.rest)<24
  const active=page&&plans.find(q=>q.picked||q.c.id===b.aim)
  const fresh=!small||page&&plans.some(q=>!q.reason&&q.possible)
  let icon=urgent?'moon':page?.icon||'calendar'
  let label=urgent?'저녁에 좀 더 쉬려면?':fresh&&page?page.title:alternate?'다시 잡을 약속이 있어요':''
  if(!label)return ''
  const tip=urgent?'한숨 돌리기':fresh&&page?(active?.reason?'준비 끝':'놀이 고르기'):'일정 보기'
  return btn('familyPlan',item(icon,27)+`<span>${h(label)}</span><em>${tip} ${ico('right',14)}</em>`,'planInvitation')
 }
 function current(s){
  const mid=s.prompt?.kind!=='plan'
  if(!mid&&U.autoChoice?.kind==='plan')return {mid,b:U.autoChoice.value}
  return U.getDraft(s,mid)
 }
 function offerFamily(){
  const s=U.s
  if(!s||s.stage!=='running'||!s.board&&s.prompt?.kind!=='plan')return
  const t=current(s),b=t.b,z=summarize(s,b)
  const a=opportunity(s),v=a&&byPage[a.occasion],goals=readyToPlan(s),missed=postponed(s)
  const locked=t.mid&&s.manualMonth===s.m
  const option=q=>{
   const c=q.c,met=planFits(z,c.plan)
   const ready=!!q.reason
   const label=ready?'준비 끝':q.possible?(met?'이대로 놀 수 있어요':'일정 맞추기'):'준비 기간이 지났어요'
   const description=ready?q.reason:q.plan+' · '+(q.left===2?'2주':'한 주 더')
   const extra=q.picked?'<small>미리 고른 놀이</small>':!ready&&c.also?`<small>또는 ${h(c.also[1])}</small>`:''
   return btn('previewTogether:aim:'+c.id,`${item(c.icon,42)}<span class="grow">
    <b>${h(c.title)}</b><span>${h(description)}</span>${extra}</span><em>${ready?ico('ok',14):''}${label}</em>`,
    'togetherOption '+(ready||met?'possible':''),disable(locked||ready||!q.possible))
  }
  let top=v?`<div class="invitationTitle">${item(v.icon,43)}<div><small>${date(s,a.d,true)}에 열리는 놀이</small><h3>${h(v.title)}</h3></div></div>
    <p>같이 해 보고 싶은 놀이가 있으면 미리 시간을 내요. 두 가지를 모두 준비해도 좋아요.</p>
    ${join(goals,option)}
    <p class="small">두 조건을 함께 채운 주가 두 번이면 돼요. 중간에 쉬어도 괜찮아요. 그날 바로 할 수 있는 놀이도 두 가지 있어요.</p>`:''
  const others=join(missed,p=>btn('previewTogether:retry:'+p.key,
   `${item(menus[p.key]?.[4]||'calendar',34)}<span class="grow"><b>${h(pacts[p.key][0])}</b><span>${date(s,p.ended,true)}에 미룸 · ${h(pacts[p.key][1])}</span></span><em>다시 잡기</em>`,
   'togetherOption',disable(locked)))
  const pressure=btn('previewTogether:free:rest',item('moon',35)+`<span class="grow"><b>한숨 돌릴 저녁</b><span>활동비 없이 하루씩 쉬고 집에서 놀아요.</span></span><em>일정 보기</em>`,'togetherOption',disable(locked))
  U.dialog('우리 집 놀이와 약속',`<div class="stack invitationList">
   ${locked?U.noteBox('이번 달 계획은 이미 바꿨어요. 다음 달에 한 번 더 바꿀 수 있어요.'):''}
   ${top}${others?`<h3>미룬 약속</h3><p class="small">이제 시간을 낼 수 있다면 다시 약속해 봐요. 날짜를 옮겨서 지켜도 똑같이 기뻐해요.</p>${others}`:''}
   ${pressure}
   ${btn('leaveInvite','계획으로 돌아가기','btn')}
  </div>`,'normal','leaveInvite')
 }
 function leaveInvite(){
  if(U.planDraft?.mid&&U.pop.open)U.dialog('저녁 계획 바꾸기',U.planTable(U.s,true),'wide schedule')
  else U.dismiss()
 }
 tap('familyPlan',offerFamily)
 tap('leaveInvite',leaveInvite)
 function proposal(s,b,type,key){
  if(type==='free')return Y.rebound(s,b)
  return adjustPlan(s,b,{[type]:key})
 }
 tap('previewTogether',(type,key)=>{
  const s=U.s,{mid,b}=current(s),next=proposal(s,b,type,key)
  if(!next)return U.dialog('저녁 일정을 더 살펴볼까요?',`<div class="stack"><p>지금 약속과 쉴 시간을 남겨 두면 한 번에 바꾸기 어려워요. 저녁 계획에서 직접 하루씩 조정할 수 있어요.</p>
   ${btn('toPlan','요일별로 고치기','btn primary')}</div>`,'normal','familyPlan')
  const edits=next.slots.flatMap((k,i)=>b.slots[i]===k?[]:[[days[i]+'요일',menus[b.slots[i]][0],menus[k][0]]])
  if(next.role!==b.role)edits.push(['내 역할',Y.roles[b.role][0],Y.roles[next.role][0]])
  if(next.fundRate!==b.fundRate)edits.push(['저금',money(b.fundRate),money(next.fundRate)])
  const prior=summarize(s,b),z=summarize(s,next),after=Y.forecast(s,next)
  const c=type==='aim'?byMemory[key]:null
  const line=c?'이렇게 2주를 보내면 그날 이 놀이를 할 수 있어요. 다른 놀이를 골라도 괜찮아요.':type==='free'?'내 휴식과 배우자 휴식을 하루씩 넣고 둘이 이야기할 시간도 남겨 뒀어요.':
    pacts[key][1]+' · 4주 중 '+pacts[key][2]+'주'
  const unchanged=mid&&type!=='retry'&&!edits.length
  const stop=mid&&s.manualMonth===s.m
  const pending=s.contracts.filter(p=>Y.matches(prior,p.key)&&!Y.matches(z,p.key)).map(p=>pacts[p.key][0])
  const title=c?c.title:type==='retry'?pacts[key][0]:'우리 둘 다 쉬는 날'
  U.dialog('일정을 정하기 전에',`<div class="stack wishSheet">
   <div class="flex">${item(c?.icon||'calendar',42)}<h3>${h(title)}</h3></div>
   <p>${h(line)}</p>
   ${edits.length?join(edits,([d,x,y])=>`<div class="wishDiff"><b>${d}</b><span>${h(x)}</span>${ico('right',15)}<b>${h(y)}</b></div>`):'<p>지금 일정 그대로 할 수 있어요.</p>'}
   <div class="between"><b>한 주 활동비</b><span>${money(prior.cost)} → <b>${money(z.cost)}</b></span></div>
   ${planNotes(after)}
   ${pending.length?U.noteBox('시간이 겹치는 약속 · '+pending.join(' · ')):''}
   ${!mid&&s.m>=24&&z.wanted>=2?U.noteBox('함께 하는 약속 · '+pacts[b.want==='home'?'rest':b.want][0]):''}
   ${mid&&!unchanged?`<p class="small">${stop?'이번 달에는 이미 한 번 고쳤어요.':'지금 바꾸면 다음 달부터 다시 고칠 수 있어요.'}</p>`:''}
   <div class="between">${btn('familyPlan','돌아가기','btn')}${unchanged?btn('leaveInvite','지금 일정 유지하기','btn primary'):btn('doTogether:'+type+':'+key,'이 일정으로 시작'+ico('ok',16),'btn primary',disable(stop))}</div>
  </div>`,'normal','familyPlan')
 })
 tap('toPlan',()=>{
  if(U.planDraft?.mid)leaveInvite()
  else{U.dismiss(false);U.actions.plan()}
 })
 tap('doTogether',(type,key)=>{
  const s=U.s,{mid,b}=current(s),next=proposal(s,b,type,key)
  if(!next)return offerFamily()
  if(mid){
   if(!Y.prepare(s,next,true))return banner('이번 달에는 더 바꿀 수 없어요.')
   U.planDraft=null;U.persist();U.dismiss(false);U.refresh();banner('이번 달 일정을 바꿨어요.')
  }else{
   U.dismiss(false);U.prefs.pause=false
   U.take({kind:'plan',value:next},'me')
  }
 })
 Object.assign(U,{invitation,planNotes})
})(globalThis.YugaUI,globalThis.Yuga);
