/* 게임 속 수첩과 각자 남긴 기록. 화면을 펼쳐도 날짜와 난수는 그대로 둔다. */
'use strict';
((U,Y)=>{
 const {$,app,ico,item,sprite,portrait,emote,button:btn,hint,iconButton:ic,bg,join,each,h,html,pressed,disable,number,banner,actions,tiny,tap,bar,change,money,dayText,stage,glanceBar,status,schedulePic,markRadio}=U
 const {db,at,date,age,all,stamp,seasonName,price,monthNo,terrain,top,interests,roles,menus,homes,jobs,traitsName,pacts,warning,profile,draw,arcs,topics,cap,ageBand,festivals}=Y
 const category={child:'아이',family:'가족',money:'가계부',calendar:'달력',diary:'일기',album:'사진'}
 const manual={health:'건강',growth:'성장',services:'제도',daily:'하루',cases:'사례',sources:'출처'}
 const references=Object.fromEntries(db.refs.map(x=>[x.id,x]))
 const publicSources=db.refs.filter(r=>!r.id.startsWith('G'))
 const booknote='게임 속 2026년생 가족에 맞춰 살펴본 일반 정보입니다. 실제 진료와 접종은 기록을 지참해 의료기관에 확인하세요. 각 제도와 일정은 이용할 해와 지역의 공고를 확인하세요.'
 const day=(s,d)=>date(s,d,true)
 const safeHref=src=>/^https?:\/\//.test(src)?h(src):'#'
 function refs(ids,full=false){
  const rows=[...new Set(ids||[])].filter(id=>references[id])
  if(!rows.length)return ''
  let lines=`<ul class="links">${join(rows,id=>{
   let r=references[id]
   return `<li><a target="_blank" rel="noopener noreferrer" href="${safeHref(r.url)}"><span class="srcNum">${id}</span>${h(r.publisher)} · ${h(r.title)} ${ico('ext',13)}</a>${full?`<small>${h(r.note)}</small>`:''}</li>`
  })}</ul>`
  return full?lines:`<details class="linkWrap"><summary>자료 ${rows.length}건 열기</summary>${lines}</details>`
 }
 function search(placeholder='제목과 본문에서 찾기'){
  return `<label class="searchWrap">${ico('search',17)}<input type="search" id="bookSearch" aria-label="수첩에서 검색" placeholder="${h(placeholder)}"></label><p hidden id="noMatch">같은 단어가 없어요. 검색어를 줄여 보세요.</p>`
 }
 U.pop.addEventListener('input',e=>{
  if(e.target.id!=='bookSearch')return
  let query=e.target.value.toLowerCase().replace(/\s/g,'')
  let count=0
  U.pop.querySelectorAll('[data-find]').forEach(el=>{
   el.hidden=!!query&&!el.textContent.toLowerCase().replace(/\s/g,'').includes(query)
   if(!el.hidden)count++
  })
  $('#noMatch').hidden=count!==0
 })
 function noteBox(line){return `<div class="subnote">${ico('about',16)}<span>${h(line)}</span></div>`}
 function detail(title,sub,body,opened=false,cls=''){
  return `<details class="bookRow ${cls}" data-find ${opened?'open':''}><summary>${sub?`<small>${h(sub)}</small>`:''}<b>${h(title)}</b>${ico('down',16)}</summary><div class="bookDetail">${body}</div></details>`
 }
 function headerRow(title,key=''){
  return `<h3 class="bookHead">${key?item(key,25):''}${h(title)}</h3>`
 }
 function buttons(data,active,prefix='book'){
  return `<div class="tabs bookTabs">${each(data,(k,label)=>btn(prefix+':'+k,h(label),'',pressed(active===k)))}</div>`
 }
 function lineItem(k,t){return `<div class="dataLine"><small>${h(k)}</small><p>${h(t)}</p></div>`}
 function sleepHistory(s){
  if(!s.weeknotes.length)return ''
  const last=s.weeknotes.slice(-4),nights=last.filter(a=>a.night)
  const count=last.length,n=nights.length
  const period=count===1?'이번 주':'최근 '+count+'주'
  const history=n===0?'한밤중에 깨서 달랜 기록이 없어요.':n===1?'한 번은 밤에 깨서 '+(nights[0].night==='a'?s.parent:s.partner)+'가 달랬어요.':'밤에 깨서 달래 준 기록이 '+n+'번 있어요.'
  return `<div class="bedtimes">
   <div class="between"><b>${period} 밤잠</b><span class="nightStrip">${join(last,a=>`<span class="${a.night?'woke':''}" title="${day(s,a.d)}">${a.night?'깸':'잠'}</span>`)}</span></div>
   <p>${history}</p>
  </div>`
 }
 function signals(s){
  const recorded={roll:['roll','compare','littleTurn'],walk:['feet','follow','lateStep'],words:['word','talk','twoWords'],listen:['respond'],growth:['size'],feed:['feeding','spit']}
  return join(db.signals,(v,i)=>{
   const value=s.traits[v.id],observed=recorded[v.id]
   if(observed){
    const prior=s.decisions.filter(d=>observed.includes(d.key)).reverse()
    const history=join(prior,d=>btn('recall:'+d.id,h(all[d.id].title)+' '+ico('right',14),'bare'))
    const body=(history||'<p>관련 장면을 만나면 이곳에서 다시 볼 수 있어요.</p>')+lineItem('함께 살펴보기',v.plus)+lineItem('기억할 점',v.basis)+refs(v.refs)
    return (i===8?headerRow('성장 기록','read'):'')+detail(v.axis,prior.length?'기록 '+prior.length+'개':'',body)
   }
   const text=value>=55?v.high:value<38?v.low:'상황에 따라 두 가지 모습이 번갈아 보여요.'
   return detail(v.axis,U.prefs.numbers?value+' / 100':'',`<p>${h(text)}</p>${lineItem('평소 모습',v.plus)}${lineItem('이럴 때 살펴보세요',v.modifier)}<p class="small">${h(v.basis)}</p>${refs(v.refs)}`)
  })
 }
 function child(s){
  const {points:p}=s
  const oldest=[...interests].sort((a,b)=>p[b]-p[a]),sum=Y.sum(oldest.map(k=>p[k]))||1
  const v=Y.view(s)
  const paths=['first','fifty','hundred','sound','compare','roll','twohundred','respond','threehundred','dol','feet','word','follow','talk','size','carestart','lateStep','littleTurn','potty','thousand','three','kind','offerKind','joinKind','newclass','four','five','lastcheck','six','notice','entry','seven','second','eight']
  let met=paths.map(k=>Y.whose(s,k)).filter(Boolean).sort((a,b)=>a.day-b.day)
  return `<div class="kidFile">
   <div class="profileFile">${portrait(s,'kid',95,emote(s,'kid',v))}<div class="grow"><h2>${h(s.name)} <small>${Y.age(s)} · ${U.kids[s.kid][1]}</small></h2>
    <p class="small">${date(s,0,true)}생 · 가족 번호 ${s.seed}</p>
    <div class="spread">${status(s,'rest')}${status(s,'bond')}</div></div></div>
   <div class="tipTags">${join(U.glance(s,3),t=>`<span class="stick leaf">${h(t)}</span>`)}</div>
   ${sleepHistory(s)}
   ${headerRow('관심을 보인 놀이','blocks')}
   ${s.m<2&&!p[oldest[0]]?'<p class="small">아이와 며칠 더 지내면 어떤 놀이를 자주 했는지 볼 수 있어요.</p>':`<div class="interests">${join(oldest,k=>`<div class="flex">${schedulePic(s,k,24)}<span>${h(terrain[k])}</span><div class="grow">${bar(p[k]/sum*100)}</div><small>${number(p[k]/sum*100)}%</small></div>`)}</div>`}
   ${headerRow('우리 아이의 기질','sprout')}
   ${noteBox('아이마다 소리나 낯선 사람을 대하는 모습이 달라요. 한창 뛰어노는 아이도 첫말은 늦을 수 있어요.'+(U.prefs.numbers?' 수치는 게임 속 성향을 나타내요.':''))}
   ${signals(s)}
   ${headerRow('처음 만난 날들','cake')}
   ${join(met,r=>btn('recall:'+r.id,`<small>${day(s,r.day)}</small><b>${h(r.title)}</b>${ico('right',15)}`,'recordJump'))}
   ${btn('book:growth','나이별 발달과 돌봄 '+ico('right',16),'btn block')}
  </div>`
 }
 function workTerm(s){
  const t=s.serviceTerm
  if(!t)return ''
  const a=Y.duty(s),name=t.side==='a'?s.parent:s.partner
  const list=[s.pick.offerWork,s.pick.midWork]
  const head=name+'의 6개월 근무표',progress=t.met+' / '+t.target+'주'
  return detail(head,progress,`<p>${date(s,Y.monthDay(s,50),true)}부터 ${date(s,Y.monthDay(s,56)-1,true)}까지 3개월씩 나눠 일정을 정해요.</p>${join(list,(i,j)=>i==null?'':lineItem((j?'이후 3개월':'처음 3개월')+' · '+Y.dutyPlans[i].label,Y.dutyText(Y.dutyPlans[i])))}${bar(t.met/t.target*100)}
    <p>${a?'이번 주는 '+a.hint+' · '+(Y.dutyMatch(a,Y.summarize(s))?'지킬 수 있어요.':'계획을 조금 바꿔 보세요.'):s.m<50?'다음 달부터 '+Y.dutyPlans[list[0]].hint+'에 도전해요.':'원래 근무표로 돌아왔어요.'}</p>
    <p class="small">${s.flags.workWin?'계획을 잘 지켜서 근무 시간을 두 번 더 바꿀 수 있어요.':s.chosen.endWork?'6개월 중 '+t.met+'주 동안 계획대로 지냈어요.':'14주 이상 계획대로 지내면 입학 전에 근무 시간을 두 번 더 바꿀 수 있어요.'}</p>`,!!a)
 }
 function familyWays(s){
  const recorded=Y.recentWays(s,true),ready=Y.recentWays(s),active=Object.keys(recorded).length
  return detail('우리 집이 익힌 방법','지난 6주 · '+active+'가지',`<p>최근에 해 본 방법 덕분에 새로운 선택지가 생길 수 있어요. 한 번 쓰면 다음 날부터 6주 동안 효과가 이어져요.</p>
   ${join(Object.entries(Y.ways),([key,[title,,copy]])=>{
    const p=recorded[key]
    return `<div class="wayLine"><span class="stick ${p?'leaf':''}">${h(title)}</span> ${p?p.d===s.d&&!ready[key]?'내일부터':p.d===s.d?'오늘도 한 번 더':p.left+'일 남음':'아직 없어요'}<p class="small">${h(copy)}</p>
    ${p?btn('recall:'+p.id,`<small>${date(s,p.d)}</small><b>${html(s,p.label)}</b>${ico('right',15)}`,'recordJump'):''}</div>`
   })}`)
 }
 function family(s){
  const j=jobs[s.job],p=s.points,z=s.board&&Y.summarize(s),t=s.trouble
  let messages=Object.entries(s.alarms)
  return `<div class="familyFile">
   <div class="profileFile">${portrait(s,'us',83,0)}<div class="grow"><h3>${j.name} · ${homes[s.home].name}</h3><p class="small">${h(j.desc)} ${h(homes[s.home].desc)}</p>${status(s,'pair')}</div></div>
   <div class="spread">${join(['a','b'],(k,i)=>`<div class="statFile"><b class="flex">${portrait(s,i?'mate':'self',37,emote(s,i?'mate':'self',Y.view(s)))}${i?s.partner:s.parent} · ${i?'배우자':'나'}</b><small>먼저 올 수 있는 시각　${Y.clock(Y.jobTimes(s)[i])}</small>${status(s,k,'기운')}${status(s,k+'Work','업무 여유')}<small>남은 반차 ${p[k+'Off']}회</small></div>`)}</div>
   ${detail(Y.spouse(s)+'의 말버릇',Y.voices[Y.character(s)][0],`<p>${Y.voices[Y.character(s)][1]}</p><p class="small">배우자에게 맡기거나 물었을 때, 비슷한 선택지 중에서 이런 쪽을 더 자주 골라요. 맡기기에서 먼저 챙길 일을 바꿀 수 있어요.</p>`)}
   ${familyWays(s)}
   ${U.studioInfo(s)}
   ${workTerm(s)}
   ${messages.length?`<div class="alarmList">${join(messages,([k,r])=>`<p><b>${h(r.title)} · ${date(s,r.d)}부터</b><br>${h(r.advice)} ${h(terrain[k])} ${warning[k][1]}부터 여유가 돌아와요.</p>`)}</div>`:''}
   ${headerRow('급할 때 쓸 수 있는 시간','help')}
   <div class="tipTags">${join([['근무 변경',s.help.flex],['돌봄 연결',s.help.service],['가족 도움',p.kin],['이웃 도움',p.net]],([k,n])=>`<span class="stick ${n?'leaf':''}">${k} ${n}회</span>`)}</div>
   <p class="small">${s.flags.contact?'급할 때 가족이 데리러 갈 수 있도록 등록을 해 뒀어요.':'기관에서 아이를 데려오려면 먼저 인계를 등록해야 해요.'} 도움은 안전하게 인계할 수 있는 경우에만 써요.</p>
   ${t?`${headerRow('요즘 마음에 걸리는 일','clock')}${detail(t.title,t.elapsed+'주째 · 부담 '+number(t.heat),`${bar(t.heat,'sun')}<p>${arcs[t.key].hint}</p><small>부담 37 이하로 낮추면 일찍 함께 마무리할 수 있어요. 높은 채로 오래가면 다른 해결책을 찾아요.</small>${join(t.decisions,r=>`<p>${h(date(s,r.d))} · ${h(all[r.id].title)}</p>`)}`,true)}`:''}
   ${headerRow('함께 한 약속','ribbon')}
   ${s.contracts.length?join(s.contracts,r=>{
    let a=pacts[r.key],ok=z&&Y.matches(z,r.key)
    return detail(a[0],r.met+' / '+a[2]+'주',`<p>${html(s,r.from)} · ${r.last-s.w}주 남음</p>
    <p>${h(a[1])} · ${ok?'지금 일정으로 지킬 수 있어요.':'저녁 계획을 바꾸면 지킬 수 있어요.'}</p>${bar(100*r.met/a[2])}${U.deltas(a[3],true)}`,true)
   }):'<p class="small">지금은 지킬 약속이 없어요.</p>'}
   <p class="small">지킨 약속 ${s.count.kept}개${s.mended.length?' (다시 잡은 약속 '+s.mended.length+'개 포함)':''} · 새벽에 깬 기록 ${s.weeknotes.filter(v=>v.night).length}회</p>
   ${s.done.length?`<details class="earlierQuarter"><summary>최근 약속 돌아보기</summary>${join(s.done.slice(-5).reverse(),v=>`<div class="planReview"><b>${day(s,v.ended)} · ${pacts[v.key][0]}</b><p>${v.again?'다시 잡아 지켰어요':v.win?'지켰어요':'미뤘어요'} · ${html(s,v.result||'')}</p>${U.deltas(v.deltas,true)}</div>`)}</details>`:''}
   ${Y.postponed(s).length&&s.stage==='running'&&s.board?btn('familyPlan',item('calendar',23)+'미룬 약속 다시 잡기','btn block'):''}
   ${s.stage==='running'?btn('editFromFamily',item('calendar',21)+'저녁 계획 열기','btn block'):''}
   ${headerRow('우리 집이 넘긴 고비','ticket')}
   ${s.arcs.length?join(s.arcs,r=>detail(r.title,r.win?'함께 풀었다':'다른 길로',`<p>${day(s,r.start)} ~ ${day(s,r.end)}</p>${join(r.decisions,d=>lineItem(all[d.id].title,Y.say(s,all[d.id].options[d.i].label)))}<p>${html(s,r.last)}</p>`)):'<p class="small">오래 걸려 해결한 일은 이곳에 모여요.</p>'}
   ${s.meetings.length?headerRow('보호자 인계표','train')+join(s.meetings,m=>detail(Y.puzzles[m.key][0],Y.duration(m.total),`<p>${h(m.flow)}</p>${join(m.periods,(period,i)=>lineItem(period.label,U.shortCrew[m.values[i]]))}<p>${h(m.description)}</p>`)):''}
  </div>`
 }
 function moneyBook(s){
  const p=s.points,b=s.months.at(-1)||Y.monthBill(s),isPlay=s.stage==='running'
  let rates=s.board?Y.summarize(s).cost:0
  return `<div class="moneyFile">
   <div class="profileFile">${item('coin',66)}<div class="grow"><small>오늘 통장 잔액</small><h2>${money(p.cash)}</h2><p class="small">돌봄 저금 ${money(p.fund)} · 한 주 활동비 ${money(rates)}</p></div></div>
   ${p.fund>0&&isPlay?`<div class="spread">${btn('spend:10','10만 원 꺼내기','btn',disable(p.fund<10))}${btn('spend:all','저금 다 꺼내기','btn')}</div>`:''}
   ${noteBox('월 수입, 휴직 중 줄어든 몫, 돌봄 비용과 반차는 이 게임 속 가족의 설정입니다. 통장이 모자라도 급한 돌봄은 비상 생활비로 이어요.')}
   ${headerRow(s.months.length?'최근 월 정산':'첫 달 예상','calendar')}
   <div class="bill">${join([['두 사람 월수입',b.income],['추가 근무',b.work],...(b.assignment?[['6개월 근무 조정',b.assignment]]:[]),['주거비와 생활비',-b.rent],['돌봄과 기관',-b.care],[h(b.article),-b.basics],...(b.wardrobe?[[h(b.label),-b.wardrobe]]:[]),['휴직으로 줄어든 수입',-b.leave],['비상 생활비 이자',-b.interest],['저금으로 옮긴 돈',-b.funding],['통장 변화',b.delta]],([label,v])=>`<div class="between"><span>${label}</span><b class="${v>0?'good':v<0?'bad':''}">${price(v)}</b></div>`)}</div>
   ${b.paused?noteBox('이번 달은 생활비부터 쓰려고 저금을 쉬었어요. 이전에 모은 돈은 그대로예요.'):''}
   ${b.ride?'<p class="small">돌봄 비용에는 통학차량과 방과후 활동비 월 10만 원이 포함돼요. 아침에 통학차량을 이용하면 두 사람의 기운이 덜 들어요.</p>':''}
   <p class="small">일주일 활동비는 매주 나가요. 3·6·9·12월에는 계절옷 비용도 잡혀 있어요. 매달 생일과 같은 날 정산해요. 그 날짜가 없으면 그달의 마지막 날이에요.</p>
   ${headerRow('최근 거래','case')}
   <div class="bill">${join(s.ledger.slice(-32).reverse(),a=>`<div class="between"><small>${date(s,a.d)}</small><span class="grow">${html(s,a.title)}</span><b class="${a.delta>0?'good':'bad'}">${price(a.delta)}</b></div>`)||'<p class="small">아직 입출금이 없어요.</p>'}</div>
   ${btn('book:services','돌봄 제도와 지원 확인하기 '+ico('right',16),'btn block')}
  </div>`
 }
 function calendar(s){
  const dates=Y.dates(s),ahead=Y.ahead(s),items=[]
  for(let r of dates){
   const who=Y.whose(s,r.key),festival=festivals[r.key]
   let label=festival||({return:'복직 준비',wait:'어린이집 대기',carestart:'첫 등원',visit:'예비소집',schoolcare:'첫 하교 준비',notice:'취학통지서',lastcheck:'마지막 영유아검진',vaccine:'접종 수첩',center:'첫 센터 수업',boost:'검진과 접종 수첩',offerWork:'6개월 근무 제안',midWork:'남은 3개월 근무표',endWork:'6개월 근무를 마치는 날',second:'2학년 새 교실',summer:'여름 돌봄 준비',winter:'졸업 뒤 빈 시간',vacation:'방학 준비',newclass:'새 반으로',kind:'어린이집과 유치원',offerKind:'새 학기 회신',joinKind:'통학과 등록 확인',entry:'입학식'})[r.key]
   if(!label)continue
   items.push({d:who?.day??r.d,title:label,who,kind:festival?'cake':'ticket'})
  }

  for(const p of [s.prompt,...s.agenda].filter(Y.familyGame)){
   const d=p===s.prompt?s.d:p.d
   items.push({d,title:Y.familyTitle(p),kind:Y.byPage[p.occasion]?.icon||'stbook3'})
  }
  for(const r of s.through.filter(r=>r.key==='family'||r.key==='bakery')){
   items.push({d:r.d,title:Y.say(s,r.label),kind:r.icon,memory:r.memento,fixed:true})
  }
  for(let r of s.agenda.filter(v=>v.kind==='rota')){
   items.push({d:r.d,title:Y.puzzles[r.key][0],kind:'clock'})
  }
  for(let m of s.meetings)items.push({d:m.d,title:Y.puzzles[m.key][0]+' · 인계 완료',kind:'clock',fixed:true})
  items.sort((a,b)=>a.d-b.d)
  const line=r=>{
   let done=r.fixed||r.who||r.d<s.d
   return `<div class="dayLine ${done?'before':''}">${item(r.kind,25)}<span class="grow"><b>${h(r.title)}</b><small>${day(s,r.d)} · ${age(s,r.d)}</small></span>${r.memory?btn('familyView:'+r.memory,'사진 보기 '+ico('right',13),'bare'):r.who?btn('recall:'+r.who.id,'다시 보기 '+ico('right',13),'bare'):`<span class="stick">${done?'지남':r.d===s.d?'오늘':'D-'+(r.d-s.d)}</span>`}</div>`
  }
  let next=items.filter(r=>r.d>=s.d&&!r.who&&!r.fixed),past=items.filter(r=>!next.includes(r)).reverse()
  return `<div class="datesFile"><div class="profileFile">${tiny(s,60)}<span><h3>${dayText(s)}</h3><small>${age(s)}${!s.d||age(s).endsWith('일째')?'':' · 태어난 날부터 '+number(s.d+1)+'일째'}${Y.grade(s)?' · 초등 '+Y.grade(s)+'학년':''}${Y.recess(s)?' · '+Y.recess(s):''}${Y.holiday(s)?' · '+Y.holiday(s):''}</small></span></div>
   ${btn('book:daily:years',item('calendar',24)+'해마다 챙길 일'+ico('right',14),'btn block')}
   ${headerRow('다가오는 날','ticket')}
   ${join(next.slice(0,6),line)||'<p>여기까지 왔어요.</p>'}
   ${next.length>6?detail('더 먼 날들',next.length-6+'건',join(next.slice(6),line)):''}
   ${headerRow('함께 보낸 날','photo')}${join(past,line)||'<p class="small">오늘의 선택을 먼저 남겨요.</p>'}
   ${noteBox('백일·200일·300일은 태어난 날을 첫날로 세고 생일은 달력으로 셉니다. 취학 시점은 아이마다 만 나이가 달라요. 이 집의 학교 행사는 게임에서 정한 날짜입니다.')}
   ${detail('학교와 쉬는 날','우리 집 달력',`<p>2026년생이 보통 취학하는 2033년 3월에 입학해요. 이 학교는 7월 22일부터 8월 28일까지, 12월 31일부터 1월 24일까지, 2월 13일부터 새 학기 전까지 쉬어요. 시작할 날이 휴일이면 다음 등교 가능일에 만나요.</p><p>주말과 주요 공휴일은 학교 행사와 정기 연락에서 피합니다. 발표된 2026~2027년 기준을 참고하고 그 뒤는 게임용으로 계산했어요. 새로운 휴일이나 선거일, 각 기관의 실제 운영은 따로 확인해요.</p>`)}
   ${btn('book:health',item('health',22)+'접종·검진 일정 열기','btn block')}
  </div>`
 }
 const empty=(label)=>`<div class="emptyPage">${item('pencil',54)}<p>${h(label)}</p></div>`
 function journal(s,filter='story'){
  const history=s.decisions.slice().reverse()
  const modes={story:'나의 선택',weekly:'매주 일기',echo:'뒷이야기',plans:'계획'}
  const rows=filter==='story'?join(history,d=>{
   let r=all[d.id],a=r.options[d.i]
   return detail(r.title,date(s,d.d,true),`<p>${html(s,r.body)}</p>${lineItem(d.by==='me'?'내가 고른 답':'배우자의 선택',Y.say(s,a.label))}<blockquote>${html(s,a.echo)}</blockquote>
    ${d.repeated?btn('recall:'+d.repeated,ico('loop',14)+'방법을 익힌 날','bare'):''}
    ${d.from?btn('recall:'+d.from,ico('loop',14)+'앞서 있었던 일','bare'):''}
    ${btn('recall:'+d.id,item('photo',19)+'그림과 함께','bare')}${btn('record:'+d.id,'자료 '+ico('about',15),'bare')}`)
  }):filter==='plans'?join(s.receipts.slice().reverse(),r=>detail(r.title,day(s,r.d),`<p>${h(r.desc)}</p><small>매달 저금 ${money(r.b.fundRate)}</small>${U.review(s,r.report)}`)):filter==='echo'?join((s.crumbs||[]).slice().reverse(),n=>detail(n.from?.title||n.title||'늦게 온 소식',day(s,n.d),`<p>${html(s,n.line)}</p>${n.from?btn('recall:'+n.from.id,ico('loop',15)+'그날로','bare'):''}`)):join(s.weeknotes.slice().reverse(),r=>detail(r.title||'우리 집 일주일',day(s,r.d),`<p>${html(s,r.line)}</p><p>${html(s,r.extra||'')}</p>${join(r.notes||[],n=>`<small>${html(s,n)}</small>`)}${U.deltas(r.delta,true)}`))
  return `<div class="journalFile">${buttons(modes,filter,'journal')}${search('기억나는 말을 입력해 보세요')}${rows||empty('조금 더 시간이 흐르면 이곳에 남을 거예요.')}</div>`
 }
 function album(s){
  const pic=photo=>{
   let z=photo.image
   return btn('recall:'+z.id,stage(s,all[z.id],{small:true,d:z.d})+`<div class="stack"><small>${photo.year}번째 해 · ${date(s,z.d)}</small><b>${h(z.title)}</b></div>`,'photoTile')
  }
  let m=s.through.filter(z=>!['album','exhibit','bakery','family'].includes(z.key))
  return `<div class="albumFile">${U.familyTiles(s)}${U.miniDrawer(s)}${U.studioInfo(s)}${headerRow('생일에 고른 한 장','cake')}
   ${s.photos.length?`<div class="photoGrid">${join(s.photos,pic)}</div>`:empty('첫돌에 한 해의 사진을 골라요.')}
   ${headerRow('기념일의 물건들','rattle')}
   ${m.length?join(m,z=>detail(z.label,day(s,z.d),`<div class="flex">${item(U.ornament(z.icon,z.key),49)}<p>${html(s,z.line)}</p></div>${z.pose?stage(s,z,{d:z.d,small:true}):''}`)):empty('백일 사진부터 차례로 한 칸씩 채워요.')}
   ${headerRow('모아 둔 웃음','heart')}
   ${join(s.saved.slice().reverse(),r=>btn('recall:'+r.id,`<small>${day(s,r.d)}</small><b>${h(all[r.id].title)}</b>${ico('right',15)}`,'recordJump'))||empty('함께 웃은 장면을 여기 모아요.')}
   ${btn('shelf','다른 회차 기억하기 '+ico('right',16),'btn block')}
   </div>`
 }
 function recall(id){
  let s=U.s,entry=s.decisions.find(x=>x.id===id)
  if(!entry||!all[id])return
  let v=all[id],o=v.options[entry.i]
  let follow=s.crumbs?.filter(t=>t.from?.id===id)||[]
  U.dialog(v.title,`<div class="stack">
    ${stage(s,v,{small:true,d:entry.d})}
    <div class="between"><b>${day(s,entry.d)}</b><small>${age(s,entry.d)} · ${entry.by==='me'?'직접':'배우자가 고름'}</small></div>
    <p>${html(s,v.body)}</p>
    <div class="adviceSlip">${html(s,o.label)}</div>
    <blockquote>${html(s,o.echo)}</blockquote>
    ${join(follow,f=>lineItem(date(s,f.d),Y.say(s,f.line)))}
    <div class="between">${entry.from?btn('recall:'+entry.from,ico('loop',14)+'이전 선택','bare'):btn('book:diary','일기 열기','bare')}${btn('record:'+v.id,'육아 수첩 '+ico('right',15),'bare')}</div>
   </div>`,'normal',U.backChapter||'')
 }

 const guideRows=[...db.health,...db.services,...db.daily]
 const extraLinks={night:['T03'],cry:['T09'],food:['T04'],fever:['T08','T12','R08'],absence:['P26','T08'],handoff:['R10'],center:['P21','P23','R04'],roll:['T07'],step:['T07'],less:['T07'],allergy:['T06'],meal:['T06'],word:['T07'],teeth:['T11'],grow:['T07'],reach:['T05'],cling:['R05'],potty:['R09'],kin:['P24'],leave:['P11','P12'],shift:['R07'],wait:['P15','P38'],daycare:['P17','R05'],office:['R06'],kind:['P28'],school:['P33'],schoolcare:['P32','P34'],route:['R15'],break:['P35']}
 function fromScene(v){
  const memos=db.memos.filter(x=>x.slot===v.slot)
  const manual=v.when?.find(a=>a.startsWith('shelf='))?.slice(6).split(',')||[]
  const items=new Set([...manual,...memos.flatMap(a=>a.sources),...(extraLinks[v.topic]||[])])
  return {memos,items}
 }
 const linked=Object.fromEntries(Object.values(all).map(v=>[v.id,fromScene(v)]))
 function historyOf(s,key){
  const open=s.decisions.filter(d=>linked[d.id]?.items.has(key)).slice(-3).reverse()
  if(!open.length)return ''
  return `<div class="relatedDiary"><b>이 주제가 나온 우리 집 일기</b>${join(open,d=>btn('recall:'+d.id,`<em>${date(s,d.d)}</em> <span>${h(all[d.id].title)}</span>`+ico('right',14),'bare'))}</div>`
 }
 function health(s,filter='due'){
  const data=db.health.map(r=>({...r,d:at(s,r.anchor)})).sort((a,b)=>a.d-b.d)
  const filterNames={due:'이 무렵',v:'예방접종',k:'검진·구강',care:'안전·상담',whole:'전부'}
  const list=data.filter(r=>{
   if(filter==='whole')return true
   if(filter==='v')return r.group==='접종'
   if(filter==='k')return ['검진','구강'].includes(r.group)
   if(filter==='care')return !['접종','검진','구강'].includes(r.group)
   return r.d<=s.d+94&&r.d>=s.d-(s.m<12?50:s.m<36?145:355)
  }).sort((a,b)=>filter==='due'?Math.abs(a.d-s.d)-Math.abs(b.d-s.d):a.d-b.d)
  return `<div class="healthFile">
   ${noteBox(booknote)}
   ${buttons(filterNames,filter,'health')}
   ${search('예방접종 이름, 구강검진, 수면 등')}
   <p class="small">${filter==='due'?'아이 나이와 가까운 항목을 우선 표시해요. ':''}실제 검진과 예방접종을 받았는지는 우리 아이의 기록과 함께 확인하세요.</p>
   ${join(list,(r,i)=>detail(r.title,r.when,`<span class="stick blue">${h(r.group)}</span><p>${h(r.facts)}</p>${lineItem('미리 챙길 일',r.prepare)}${historyOf(s,r.id)}${refs(r.refs)}`,i===0&&filter==='due'))||empty('최근에 시작하는 항목이 없어요. 전부에서 접종 내역과 확인할 일을 살펴보세요.')}
  </div>`
 }
 function growth(s){
  let list=db.development.map(r=>({...r,d:Y.at(s,r.anchor)})).sort((a,b)=>a.d-b.d)
  const current=list.filter(a=>a.d<=s.d).at(-1)
  const show=(r,current=false)=>detail(r.title,r.when,`<p>${h(r.observe)}</p>${lineItem('각자의 속도',r.variety)}${lineItem('함께 할 일',r.care)}${refs(r.refs)}`,current)
  return `<div class="growthFile">${noteBox('지금 나이와 가까운 생활 예시예요. 걱정되거나 하던 행동이 사라지면 시기를 기다리지 말고 의료진과 상담하세요.')}
  ${headerRow('지금 '+age(s),'booties')}${current?show(current,true):''}
  ${search('뒤집기, 걷기, 손짓, 말 등')}${join(list.filter(r=>r!==current),r=>show(r))}</div>`
 }
 function services(s){
  return `<div class="servicesFile">${noteBox('신청할 수 있는 시점과 실제로 맡길 수 있는 시각은 다를 수 있어요. 2026년 12월 기준으로 살펴본 자료이며 지역 사례는 다른 지역에 그대로 적용되지 않습니다.')}
  ${search('가족돌봄휴가, 어린이집, 상담 등')}
  ${join(db.services,r=>detail(r.title,r.group+' · '+r.when,`<p>${h(r.facts)}</p>${lineItem('확인할 일',r.prepare)}${lineItem('우리 집에서는',r.play)}${historyOf(s,r.id)}${refs(r.refs)}`))}</div>`
 }
 function daily(s,view='day'){
  const annual=view==='years'
  const years=annual?Y.yearbook(s):[]
  const row=r=>{
   const dates=r.marks.map(([d,title])=>date(s,d)+' '+title).join(' · ')
   const checks=r.checks.filter(t=>t.id[0]!=='V')
   const shots=r.checks.filter(t=>t.id[0]==='V')
   const group=(a,title)=>a.length?lineItem(title,a.map(t=>t.title+' ('+t.when+')').join(' · ')):''
   return detail(r.title,r.period+' · '+r.age,`<p>${h(r.life)}</p>
    ${dates?lineItem('가족 달력',dates):''}
    ${lineItem('챙길 일',r.key)}${lineItem('일과 집',r.home)}
    ${group(checks,'이 해에 시작하는 검진 기간')}${group(shots,'예방접종 수첩에서 확인해요')}
    ${r.checks.length?btn('book:health:whole','건강 수첩 열기 '+ico('right',14),'bare'):''}
    ${refs(r.refs)}`,r.current,'yearRow')
  }
  return `<div class="dailyFile">
   <div class="tabs bookTabs">${btn('book:daily:day','상황별 하루','',pressed(!annual))}${btn('book:daily:years','해마다 챙길 일','',pressed(annual))}</div>
   ${annual?`${noteBox(date(s,0,true)+'에 태어난 '+(U.s?Y.say(s,'@의'):'아이의')+' 연표예요. 검진과 접종은 표준 시기가 시작되는 해에 표시해요. 실제 일정은 접종 기록과 의료기관 안내를 확인하세요.')}
    ${search('연도, 기념일, 검진, 접종 등')}
    ${join(years,row)}`:`${noteBox('맞벌이 가족이 하루를 보내는 예시예요. 출퇴근 시간과 돌봄 여건에 따라 달라질 수 있어요.')}
   ${search('연령, 아이가 아픈 날, 돌봄 등')}
   ${join(db.daily,r=>detail(r.title,r.age,`<p>${h(r.schedule)}</p>${lineItem('흔들리는 순간',r.issue)}${lineItem('미리 나눌 일',r.backup)}${historyOf(s,r.id)}${refs(r.refs)}`))}
   `}
   </div>`
 }
 function cases(){
  return `<div class="topicsFile">${noteBox('조사에서 골라 낸 생활 주제에 창작 사건을 연결했습니다. 특정 가정의 사연을 옮긴 글이 아닙니다.')}
   ${search('분유, 등원, 야근, 친구 등')}
   ${each(topics,(k,r)=>detail(r.title,r.lo+'~'+r.hi+'개월 무렵',`<p>${h(r.issue)}</p>${lineItem('맞벌이의 고민',r.work)}${lineItem('이어질 일',r.next)}${refs(r.refs)}`))}
   </div>`
 }
 function sources(){
  return `<div class="sourcesFile">${noteBox('2026년 12월 23일 기준으로 살펴보았습니다. 링크를 누를 때만 외부 페이지가 열려요. 연구와 기관 안내를 게임의 배경으로 삼았고 게임 속 수치와 사건 빈도는 창작입니다.')}
   ${search('기관 이름, 조사 주제 등')}
   ${headerRow('조사에서 짚은 숫자','pencil')}
   ${join(db.facts,r=>detail(r.field,r.value,`<p>${h(r.population)}</p><p>${h(r.note)}</p>${lineItem('게임 설계',r.design)}${refs(r.refs)}`))}
   ${headerRow('참고 자료 '+publicSources.length+'건','read')}
   ${join(publicSources,r=>`<div class="refWrap" data-find>${refs([r.id],true)}</div>`)}
  </div>`
 }
 function recordInfo(id){
  let v=all[id],a=topics[v.topic],s=U.s,{memos,items}=linked[id],m=memos[0],guard=Y.guard(s,v)
  const matching=guideRows.filter(r=>items.has(r.id))
  const trace=s.prompt?.id===id?s.prompt.hint:s.decisions.find(q=>q.id===id)?.hint
  const facts=matching.map(r=>detail(r.title,r.when||r.age,`<p>${h(r.facts||r.schedule)}</p>${lineItem('확인할 점',r.prepare||r.issue)}${r.play||r.backup?lineItem('우리 집에서는',r.play||r.backup):''}${refs(r.refs)}`)).join('')
  U.dialog('장면 속 육아 수첩',`<div class="stack">
    <div class="flex">${item('read',45)}<span><small>${h(v.title)}</small><h3>${h(m?.title||a.title)}</h3></span></div>
    ${guard?noteBox(guard):''}
    ${trace?`<div class="adviceSlip"><b>이어진 이야기 · ${h(trace.label)}</b><p>${trace.gap}일 전 ‘${h(trace.prior.title)}’에서 이렇게 하기로 했어요. 그날의 선택으로 비슷한 일이 조금 더 자주 생겨요.</p>${btn('recall:'+trace.prior.id,ico('loop',14)+html(s,trace.prior.label),'bare')}</div>`:''}
    ${join(memos,(z,i)=>(i?`<h4>${h(z.title)}</h4>`:'')+`<p>${h(z.body)}</p>`)}
    <p>${h(a.issue)}</p>${lineItem('일하면서 부딪히는 일',a.work)}
    ${lineItem('다음에 생각할 점',a.next)}
    ${facts}${refs([...memos.flatMap(z=>z.refs),...v.refs,...a.refs])}
    <p class="small">${booknote}</p>
    <div class="spread">${btn('book:health','건강·접종','btn')}${btn('book:services','지원·돌봄','btn')}${btn('book:cases','다른 사례','btn')}</div>
  </div>`)
 }
 const fns={child,family,money:moneyBook,calendar,diary:journal,album,health,growth,services,daily,cases,sources}
 function book(k,part){
  if(!Object.hasOwn(fns,k))return
  const s=U.s||Y.init(),practical=Object.hasOwn(manual,k)
  if(!U.s&&!practical)return
  const list=practical?manual:category
  U.backChapter='book:'+k
  const body=fns[k](s,part)
  const other=U.s?btn(practical?'book:child':'book:health',item(practical?'home':'read',22)+(practical?'우리 가족으로':'육아 수첩으로')+ico('right',14),'bare farEnd'):''
  const heading=practical?'육아 수첩':s.name+'의 집'
  U.dialog(heading,`<div class="book">${buttons(list,k)}<div class="between bookSub"><h3>${h(list[k])}</h3>${other}</div>${body}</div>`,'wide journal')
 }
 tap('book',book)
 tap('health',k=>book('health',k))
 tap('journal',k=>book('diary',k))
 tap('record',recordInfo)
 tap('recall',recall)
 tap('editFromFamily',()=>{U.dismiss(false);U.actions.plan();if(!U.pop.open)U.running()})
 tap('spend',k=>{
  const s=U.s,d=k==='all'?s.points.fund:Number(k)
  if(!Y.withdraw(s,d))return
  U.persist();book('money');U.live()
 })
 Object.assign(U,{book,recall,headerRow,recordInfo,noteBox,detail,lineItem,refs,manual,category,empty,publicSources})
})(globalThis.YugaUI,globalThis.Yuga);
