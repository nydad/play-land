/* 사건 화면. 지금 오는 연락과 식구들의 시간표를 한 장에 붙인다. */
'use strict';
((U,Y)=>{
 const {app,ico,item,sprite,portrait,emote,button:btn,hint,iconButton:ic,bg,join,each,h,html,pressed,disable,number,banner,actions,tiny,tap,bar,change,money,dayText,stage,person,brand}=U
 const {terrain,cast,menus,profile,roles,stances,age,monthNo,warning,price,ahead}=Y
 const names={a:'내 기운',b:'배우자 기운',cash:'통장',pair:'부부 사이',bond:'교감',rest:'편안함',aWork:'내 업무 여유',bWork:'배우자 업무 여유',aOff:'내 반차',bOff:'배우자 반차',net:'이웃 도움',kin:'가족 도움',fund:'저금'}
 const colors={a:'me',b:'mate',rest:'sun',pair:'heart',bond:'leaf',aWork:'me',bWork:'mate',cash:'sun'}
 const glance=(s,k)=>bar(s.points[k],(s.alarms[k]?'low ': '')+colors[k],Y.terrain[k])
 const month=(s)=>Y.parts(Y.stamp(s))[1]
 const travelTime=s=>Y.jobTimes(s).map(Y.clock).join(' · ')
 const fmtTone=(v)=>v?.tone==='joy'?'leaf':v?.tone==='hard'?'red':''
 const scaleDelta=(n)=>Math.abs(n)<1?Math.abs(n)<.05?'':n>0?'↑':'↓':change(n)
 const deltaText=(delta,k,n,wide)=>`<span class="dip ${n>0?'good':'bad'}" title="${h(terrain[k])}">${h((wide&&terrain[k]||names[k]||terrain[k]).replace('배우자',U.s?Y.spouse(U.s):'배우자'))} <b>${k==='cash'||k==='fund'?price(n):scaleDelta(n)+(['kin','net','aOff','bOff'].includes(k)?'회':'')}</b></span>`
 function deltas(delta,wide=false,limit=14){
  if(!delta)return ''
  return `<span class="deltaRow">${join(Object.entries(delta).filter(([k,n])=>n&&Math.abs(n)>.03).slice(0,limit),([k,n])=>deltaText(delta,k,n,wide))}</span>`
 }
 // In the short view, never hide money, leave or favours. Show the main
 // trade-off as well so that an optional detail view isn't needed for play.
 function highlights(delta,compact,hasBadge){
  const important=['cash','fund','aOff','bOff','kin','net']
  const all=Object.entries(delta).filter(([,n])=>Math.abs(n)>.03)
  const selected=all.filter(([k])=>important.includes(k))
  const rest=all.filter(([k])=>!important.includes(k)).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
  const limit=compact&&hasBadge?1:2
  for(const sign of [-1,1]){
   if(selected.length>=limit||selected.some(([,n])=>n*sign>0))continue
   const item=rest.find(([,n])=>n*sign>0)
   if(item)selected.push(item)
  }
  return selected.length?deltas(Object.fromEntries(selected)):''
 }
 function liveDelta(s,k){
  let n=U.mode==='result'&&s.latest?.delta?.[k]
  return n&&Math.abs(n)>.03?`<span class="gain ${n>0?'good':'bad'}">${scaleDelta(n)}</span>`:''
 }
 function progress(s){
  const pct=Y.cap(s.d/s.finish*100)
  let labels=[['첫날',0],['첫돌',12],['두 돌',24],['만 3세',36],['4세',48],['5세',60],['입학',-1],['8세',96]]
  return btn('book:calendar',`<span class="track" style="--scenery:url(${U.avenue(s)})"><i style="width:${pct}%"></i>${join(labels,([label,m],i)=>{
   let at=m===-1?s.entry:Y.monthDay(s,m)
   let x=Math.round(at/s.finish*1000)/10
   return `<i class="station ${s.d>=at?'done':''}" style="left:${x}%"><em>${label}</em></i>`
  })}<span class="ontrack" style="left:${pct}%">${tiny(s,35)}</span></span>`,'journey desktop',hint(dayText(s)+' · 가족 달력 열기'))
 }
 function dateHead(s,v){
  let now=Y.seasonName(Y.stamp(s)),icon=({봄:'flower',여름:'leaf',가을:'tree',겨울:'snow'})[now]
  return btn('book:calendar',`${item(icon,29)}<span class="calendarDay"><b>${dayText(s)}</b><span>${now} · ${age(s)} </span></span>`,'dateButton')
 }
 function header(s,v){
  return `<header class="liveTop topBar flex">
   ${btn('menu',brand(s.turn),'headBrand',hint('게임 메뉴'))}
   ${dateHead(s,v)}
   ${progress(s)}
   <nav class="flex desktop" aria-label="우리 집 서랍">
    ${btn('book:album',item('photo',25)+'앨범','bare')}
    ${btn('book:health',item('health',25)+'수첩','bare')}
    ${btn('files',item('bag',24)+'저장','bare')}
   </nav>
   <div class="topBtns">${ic('sound',U.prefs.sound?'vol':'mute',U.prefs.sound?'소리 끄기':'소리 켜기','desktop')}${ic('menu','menu','메뉴')}</div>
  </header>`
 }
 function miniFamily(s,v){
  const p=s.points
  const row=(k,who,title='')=>btn('book:'+(who==='kid'?'child':'family'),portrait(s,who,34,emote(s,who,v))+`<span><span class="miniName">${title||profile(s,who)}</span><b class="${s.alarms[k]?'hot':''}">${number(p[k])}</b>${glance(s,k)}</span>`,'mobilePerson',hint(terrain[k]+' '+number(p[k])))
  return `<div class="familyStrip mobile">${row('rest','kid')}${row('a','self')}${row('b','mate')}${btn('book:money',item('coin',22)+`<b>${money(p.cash)}</b>`,'coinChip '+(p.cash<0?'hot':''),hint('통장과 돌봄 저금'))}</div>`
 }
 function status(s,k,label=''){
  return `<span class="value"><span class="between"><span>${label||terrain[k]}</span><b class="${s.alarms[k]?'hot':''}">${number(s.points[k])}${liveDelta(s,k)}</b></span>${glance(s,k)}</span>`
 }
 function family(s,v){
  const p=s.points
  const grow=(role,k)=>btn('book:family',`<span class="flex">
   <span class="cameo ${colors[k]}">${portrait(s,role,70,emote(s,role,v))}</span><span class="grow"><span class="nameTag"><b>${profile(s,role)}</b> ${role==='self'?'나':Y.spouse(s)}</span>${status(s,k,'기운')}</span></span>
   <span class="adultFine between"><span>반차 <b>${p[k+'Off']}</b>회</span><span>업무 여유 <b class="${s.alarms[k+'Work']?'hot':''}">${number(p[k+'Work'])}</b></span></span>`,'adultCard',hint(profile(s,role)+'의 시간표'))
  let word=s.m>=7&&Math.max(...Y.interests.map(t=>p[t]))>=5?menus[Y.top(s)][0]+' 좋아함':U.glance(s,1)[0]
  return `<section class="familyBoard paper">
   <div class="between boardTitle"><h2>${item('home',24)}우리 가족</h2>${btn('book:family',Y.jobs[s.job].name+ico('right',13),'bare')}</div>
   ${btn('book:child',`<span class="cameo child">${portrait(s,'kid',96,emote(s,'kid',v))}</span>
    <span class="grow detailValues"><span class="kidLabel"><b>${h(s.name)}</b><span>${h(age(s))}</span>${ico('right',15)}</span>
     <span class="taste">${item(s.m>=7?menus[Y.top(s)][4]:'sprout',18)}${h(word)}</span>
     <span class="spread">${status(s,'rest')}${status(s,'bond')}</span></span>`,'kidCard',hint('아이의 기질과 성장 보기'))}
   <div class="parentsSet">${grow('self','a')}${grow('mate','b')}</div>
   <div class="coupleRow">
    ${btn('book:family',item('heart',24)+status(s,'pair'),'pairValue')}
    ${btn('book:money',item('coin',28)+`<span><small>통장 잔액</small><b class="${p.cash<0?'hot':''}">${money(p.cash)}${liveDelta(s,'cash')}</b></span>`+ico('right',14),'moneyValue')}
   </div>
  </section>`
 }
 function schedulePic(s,k,n=30){
  if(k==='self'||k==='mate')return portrait(s,k,n,3)
  return item(menus[k]?.[4]||'sprout',n)
 }
 function magnets(s,b,action,active=-1){
  return `<div class="magnets">${join(Array.from('월화수목금토일'),(a,i)=>{
   let k=b.slots[i]
   return btn(action+':'+i,`<span>${a}</span>${schedulePic(s,k)}<b>${k==='mate'?Y.spouse(s)+' 휴식':menus[k][1]}</b>`,'magnet '+(i===active?'on ':'')+(i>=5?'weekend':''),hint(a+'요일 · '+menus[k][0]))
  })}</div>`
 }
 function agenda(s){
  const proposing=U.autoChoice?.kind==='plan',b=proposing?U.autoChoice.value:s.board,w=Y.wish(s),due=ahead(s)
  const z=b&&Y.summarize(s,b),actual=z?.effective?{...b,slots:z.effective}:b
  let alerts=Object.values(s.alarms)
  return `<section class="weekBoard paper">
   <div class="between boardTitle"><h2>${item('calendar',22)}${z?.effective?'조정한 저녁 일정':proposing?'새 저녁 일정':'이번 주 저녁'}</h2>
    ${btn('plan',b?stances[b.dir][0]+' '+ico('pen',15):'계획 안내 '+ico('right',14),'bare')}
   </div>
   ${b?magnets(s,actual,'plan'):`<div class="unplanned">${item('pencil',32)}<span>내일 첫 주 일정을 정해요.<small>${U.prefs.autoplan?Y.particle(Y.spouse(s),'가')+' 짠 일정은 한 달에 한 번 바꿀 수 있어요.':'하루씩 직접 일정을 바꿀 수 있어요.'}</small></span></div>`}
   ${b?`<div class="between boardFoot"><span>${item(roles[b.role][2],19)}${roles[b.role][0]}</span><span>${schedulePic(s,w,19)}요즘은 ${menus[w][0]}</span><span>주 ${money(z.cost)}</span></div>`:''}
   ${alerts.length?btn('book:family',ico('mark',18)+h(alerts[0].title)+(alerts.length>1?' 외 '+(alerts.length-1)+'건':'')+ico('right',14),'alertBox'):''}
  </section>
  <section class="nextStrip paper">
   ${Y.artActive(s)?U.artStrip(s):s.trouble?strain(s):s.contracts.length?deal(s):Y.duty(s)?termLine(s):btn('book:calendar',item(Y.isFestival(s.agenda.find(a=>a.d===due.d)?.key)?'cake':'ticket',37)+`<span class="grow"><small>다가오는 날 · ${Y.date(s,due.d)}</small><b>${h(due.title)}</b></span><span class="daysLeft">${due.d===s.d?'오늘':'D-'+(due.d-s.d)}</span>`,'forecastLine')}
  </section>`
 }
 function strain(s){
  let a=s.trouble
  return btn('book:family',`<span class="grow"><span class="between"><b>${h(a.title)}</b><span class="hot">부담 ${number(a.heat)}</span></span>${bar(a.heat,a.heat>52?'empty':'sun')}<small>${Y.arcs[a.key].hint}</small></span>`,'liveArc')
 }
 function termLine(s){
  const r=Y.duty(s),t=s.serviceTerm
  return btn('book:family',item('case',34)+`<span class="grow"><small>${r.side==='a'?s.parent:s.partner} · ${r.label}</small><b>${h(r.hint)}</b></span><span class="daysLeft">${t.met} / ${t.target}주</span>`,'forecastLine')
 }
 function deal(s){
  let p=s.contracts[0],a=Y.pacts[p.key]
  return btn('book:family',item('ribbon',35)+`<span class="grow"><small>함께한 약속 · ${Math.max(p.last-s.w,0)}주 남음</small><b>${h(a[0])}</b></span><span class="daysLeft">${p.met} / ${a[2]}</span>`,'forecastLine')
 }
 const verbs={call:['전화','phone'],chat:['메시지','message'],bill:['결제 알림','coin'],letter:['편지','letter'],note:['메모','pencil'],scene:['','heart']}
 function formMark(s,v){
  const format=verbs[v.form]||verbs.scene
  let act=profile(s,v.voice)
  let chat=v.form==='chat'||v.form==='call'
  return `<div class="byline">
   <span class="speaker ${chat?'litUp':''}">${portrait(s,v.voice,43,emote(s,v.voice,v))}</span>
   <b>${h(act)}</b>
   ${format[0]?`<span class="modeTag ${v.form}">${item(format[1],17)}${format[0]}</span>`:''}
   ${v.origin==='arc'?`<span class="modeTag arcName">${h(s.trouble?.title||'')} · ${(s.trouble?.stage??0)+1}/5</span>`:''}
   ${v.from?btn('recall:'+v.from.id,ico('loop',14)+`<span>${h(v.from.title)}</span>`,'recall push',hint('지난 선택 · '+Y.say(s,v.from.label))):''}
   ${!U.autoChoice?btn('numbers',U.prefs.numbers?'요약':'수치', 'effectSwitch '+(v.from?'':'push'),pressed(U.prefs.numbers)+' '+hint(U.prefs.numbers?'주요 변화만 보기':'모든 수치 보기')):''}
   ${btn('record:'+v.id,ico('about',16)+'<span>수첩</span>','openNotes '+(!v.from&&U.autoChoice?'push':''),hint('이 장면의 육아 수첩과 출처'))}
  </div>`
 }
 function option(s,v,o,sel=false,compact=false){
  const unavailable=!!o.why
  let badges=join(o.marks.filter(m=>U.prefs.numbers||!o.usedWay?.team||m!=='미리 한 업무 인계'),(m)=>`<span class="effectNote">${h(m)}</span>`)
  let risk=o.risk?`<span class="risk" title="앞으로 2주 동안 밀린 일로 저녁이 바빠질 확률">일이 밀릴 확률 ${o.risk}%</span>`:''
  const values=U.prefs.numbers?deltas(o.delta):highlights(o.delta,compact,!!(risk||badges))
  let more=unavailable?`<span class="locked">${ico('lock',13)}${h(o.why)}</span>`:(values||badges||risk)?`<span class="effect">${badges}${risk}${values}</span>`:''
  let vindex=sel?ico('ok',17):o.i+1
  return btn('choice:'+o.i,`<span class="choiceNo">${vindex}</span><span class="grow"><span class="choiceText">${html(s,o.label)}</span>${more}</span>${ico(unavailable?'lock':'right',16)}`,'choice '+(o.usedWay?'usedWay ':'')+(sel?'chosen ':'')+(unavailable?'closed':'')+(compact?' compact':''),'aria-keyshortcuts="'+(o.i+1)+'"'+disable(unavailable))
 }
 function strip(s,v){
  const a=s.trouble,r=Object.values(s.alarms)[0],p=s.contracts[0]
  let h= v.origin==='arc'&&a?'부담 '+number(a.heat)+' · '+Y.arcs[a.key].hint:r?.title||a&&a.title+' · 부담 '+number(a.heat)||p&&'약속 · '+Y.pacts[p.key][0]
  return h?btn('book:family',ico('clock',14)+h+ico('right',13),'mobile mobileHint'):''
 }
 function routineDetail(s,v,o){
  // Use a real connection, not a generic explanation recycled every week.
  const prev=s.prompt.hint?.prior
  if(o.usedWay?.id)return btn('recall:'+o.usedWay.id,ico('loop',14)+'전에 해 본 방법','routineLink')
  if(o.bonus&&s.board?.want===o.bonus)return btn('book:child',ico('heart',14)+'요즘 좋아하는 놀이 · '+h(terrain[o.bonus]),'routineLink')
  if(prev)return btn('recall:'+prev.id,ico('loop',14)+h(s.prompt.hint.label)+' · '+s.prompt.hint.gap+'일 전','routineLink')
  const active=Object.entries(s.alarms).find(([k])=>o.delta[k]>0)
  if(active)return btn('book:family',ico('about',14)+h(active[1].title),'routineLink')
  return ''
 }
 function suggestion(s,v,rec){
  const o=v.options[rec.value]
  return `<section class="suggestion paper">
    <div class="flex suggestionLead">${portrait(s,'mate',39,1)}<span class="grow"><small>${Y.spouse(s)}의 제안</small><b>${html(s,o.label)}</b></span></div>
    <div class="suggestionWhy">${routineDetail(s,v,o)}${U.prefs.numbers?deltas(o.delta):highlights(o.delta,false,false)}</div>
    <div class="between acceptRow">${btn('take',ico('pause',15)+'직접 고르기','btn')}${btn('accept','맡길게'+ico('ok',16),'btn primary')}</div>
    ${U.prefs.pause||U.waitForReader(s)?'<div class="proposalTip">제안을 받아들이거나 직접 골라 주세요.</div>':`<div class="proposalTip">잠시 후 ${Y.particle(Y.spouse(s),'가')} 이대로 진행해요.</div>
    <span class="autoLine" style="--wait:${U.proposalTime()}ms"></span>`}
   </section>`
 }
 function storyBody(s,v){
  let rec=U.autoChoice?.kind==='story'?U.autoChoice:null
  let why=v.context&&v.origin!=='arc'&&v.slot!=='sickcall'?v.context:v.slot==='first'?v.guard:''
  let safety=v.guard&&(['food','fever','absence','cry','allergy','roll','night'].includes(v.topic)||v.id==='eat-2')
  const routine=rec&&U.prefs.auto==='some'
  return `<div class="prose form-${v.form} mood-${v.tone}">
   <div class="textBox">
    ${formMark(s,v)}
    <div class="saying">
    <h1>${html(s,v.title)}</h1>
    <p>${html(s,v.body)}</p>
    ${why?`<div class="contextLine">${ico('about',14)}${html(s,why)}</div>`:''}
   </div>
   ${safety?btn('record:'+v.id,ico('about',15)+'<span>'+h(v.topic==='fever'?v.guard.split('. ')[0]+'.':v.guard)+'</span>'+ico('right',14),'safetyLine'):''}
    ${v.slot==='sickcall'&&v.options.length>3?'':strip(s,v)}
   </div>
   ${routine?suggestion(s,v,rec):`<div class="decide" aria-label="지금 나의 선택">${join(v.options,o=>option(s,v,o,rec?.value===o.i,v.options.length>3))}</div>`}
   ${rec&&!routine?btn('take',ico('pause',17)+`<span>${Y.spouse(s)}의 선택 · ${rec.value+1}번 <b>직접 고르기</b></span>`,'autoThought'):''}
   </div>`
 }
 function storyPanel(s,v){
  return `<article class="livePanel sheet">${stage(s,v,{cls:'actualStage',talk:true})}${storyBody(s,v)}</article>`
 }
 function reaction(s){
  if(['family','bakery'].includes(s.latest?.moment?.key))return U.familyResultPanel(s)
  const a=s.latest,o=a.kind==='story'?Y.all[a.id]:null
  let quote=o?o.options[a.i].label:a.kind==='game'?'사진첩에 담았다':a.kind==='rota'?'돌봄 시간표 완성':a.agreement?Y.particle(s.name,'와')+' 약속했어요':'저녁 계획을 정했어요'
  let lines=a.changes||[]
  let btnLabel=U.prefs.pause?'계속하기':'다음 장면'
  let poster=a.moment?.art
  const choice=o?.options?.[a.i],past=choice?.way?s.decisions.at(-1)?.repeated:''
  const know=choice?Y.ways[Y.wayOf(choice.code)][0]:''
  let img=poster?U.posterView(s,poster,true):stage(s,o||a,{cls:'actualStage',talk:true,react:true,occasion:a.kind==='game'?a.title:'',d:a.moment?.image?.d??a.d,still:U.resultImage?.(s,a)})
  return `<article class="livePanel sheet">${img}
    <div class="replyCard slot-${a.kind}">
     <div class="flex"><span class="replyToken">${item(a.icon&&U.A['item-'+a.icon]?a.icon:a.tone==='joy'?'heart':a.kind==='rota'?'clock':'letter',35)}</span><span class="grow"><small>${a.by&&a.by!=='me'?Y.particle(Y.spouse(s),'가')+' 고른 답':html(s,a.title)}</small><h3>${html(s,quote)}</h3></span></div>
     <blockquote>${html(s,a.line)}</blockquote>
     ${deltas(a.delta,true)}
     ${o&&(past||s.decisions.length<=2||o.options.some(k=>k.way))?btn(past?'recall:'+past:'book:family',ico('loop',14)+(past?'이 방법을 익힌 날':'우리 집이 익힌 방법 · '+h(know))+ico('right',13),'practiceLink'):''}
     ${['studio','adjustStudio'].includes(o?.slot)&&Y.artActive(s)?btn('plan',item('calendar',23)+U.exhibitProgress(s)+' '+ico('right'),'btn block activeArtEdit'):''}
     ${join(lines,t=>`<div class="effectLine">${ico('star',14)}${html(s,t)}</div>`)}
     <div class="between replyNext">${U.drawerResult(s,a)}${btn('next',btnLabel+ico('jump'),'btn primary')}</div>
     ${!U.prefs.pause&&!U.waitForReader(s)?`<span class="autoLine" style="--wait:${U.waitTime()}ms"></span>`:''}
    </div>
   </article>`
 }
 function weekly(s){
  let a=s.weeknotes.at(-1)||{place:'living',line:'첫 주가 열렸다.'}
  const v={...a,tone:a.tone||'life',title:a.title||'한 주의 기록',place:a.place||'living'}
  return `<article class="livePanel sheet">${stage(s,v,{cls:'actualStage'})}
   <div class="replyCard weekCard">
    <div class="between"><b class="flex">${item('calendar',26)} ${h(v.title)}</b><span class="stick leaf">${s.w}주째</span></div>
    <blockquote>${html(s,a.line)}</blockquote>
    ${a.extra?`<p class="afterglow">${html(s,a.extra)}</p>`:''}
    ${join(a.notes||[],t=>`<div class="effectLine">${html(s,t)}</div>`)}
    ${a.night?`<div class="caption">아이가 밤에 깨서 ${a.night==='a'?s.parent:s.partner}가 달랬어요</div>`:''}
    ${s.board?magnets(s,a.evenings?{...s.board,slots:a.evenings}:s.board,'plan'):''}
    <div class="between replyNext">${U.waitForReader(s)?btn('oneWeek','한 주씩 보기','btn'):deltas(a.delta,false,5)}${btn('next',ico('skip',15)+'다음 선택','btn')}</div>
   </div>
  </article>`
 }

 function controls(s){
  const {auto,pause,speed,style}=U.prefs
  const going=s.stage==='running'&&(!!U.autoChoice||!s.prompt)&&!U.waitForReader(s)
  return `<nav class="playBar" aria-label="진행 방식과 서랍">
    ${btn('book:diary',item('read',23)+'일기','playLink')}
    ${btn('book:album',item('photo',23)+'앨범','playLink mobile')}
    ${btn('plan',item('calendar',23)+'계획','playLink mobile')}
    ${btn('book:health',item('health',23)+'수첩','playLink mobile')}
    <div class="push"></div>
    ${btn('auto',portrait(s,'mate',26,auto==='me'?0:1)+`<span>${auto==='me'?'맡기기':auto==='some'?'일상 맡기기':Y.styles[style][0]}</span>`+ico('down',14),'playLink '+(auto!=='me'?'playing':''))}
    ${btn('speed',ico('fast',15)+speed+'배','speedControl',hint('진행 속도 변경'))}
    ${going||pause?ic('pause',pause?'play':'pause',pause?'계속하기':'자동 진행 잠시 멈춤','pauseControl'):btn('hint',ico('ask',17)+Y.spouse(s)+'의 생각','bare desktop')}
   </nav>`
 }
 function photoFor(s,v,d){
  let key=v.slot
  let fixed={first:'clutch',fifty:'picturepoint',twohundred:'twohundredtoy',threehundred:s.partner==='아빠'?'highfive':null,redbag:'bagopen',boost:v.id==='boost-2'?'clinicday':null}
  if(key==='sickcall'&&s.parent==='아빠'&&s.job==='commute'&&v.place==='meeting')return 'newphone'
  if(key==='recover'&&v.id==='recover-1')return 'therm'
  if(v.still)return v.still
  const variable=v.when?.find(f=>f.startsWith('still='))
  if(variable){
   const tag=variable.split('=')[1]
   return tag==='parkBoy'&&s.kid==='bomi'?null:tag
  }
  return fixed[key]
 }
 function resultImage(s,a){
  let v=Y.all[a.id]
  if(!v)return null
  let result={first:'clutch',night:a.i===2&&s.partner==='아빠'?'milknight':null,hundred:'hundredcake',dol:'koreanparty',leave:'emptydesk',paper:'dry',entry:s.kid==='bomi'?'stepoutB':'stepout',vaccine:null,eve:'sneakers',back:s.kid==='bomi'?'tripathB':'tripath',spit:null,feeding:null}
  if(v.slot==='sickcall')return a.i===1&&s.partner==='엄마'&&a.line.includes('택시')?'cab':'therm'
  if(a.id==='before-late'&&a.i===0)return 'cab'
  if(a.line.includes('양말')&&v.place==='wash'&&s.m<=10)return 'dry'
  const photo=v.when?.find(k=>k.startsWith('after='))
  return photo?photo.split('=')[1]:result[v.slot]
 }
 function live(s=U.s){
  const v=Y.view(s)||U.mode==='result'&&s.latest?.id&&Y.all[s.latest.id]||{}
  let inner=U.mode==='result'?reaction(s):!s.prompt?weekly(s):s.prompt.kind==='story'?storyPanel(s,v):s.prompt.kind==='game'?U.gamePanel(s):s.prompt.kind==='rota'?U.rotaPanel(s):U.planning(s,false)
  const key=s.prompt?.kind
  app.innerHTML=`<div class="page livePage scene-${key||'result'}">
   ${header(s,v)}
   ${miniFamily(s,v)}
   <div class="split">
    <section class="playColumn">${inner}</section>
    <aside class="sideColumn desktop">${family(s,v)}${agenda(s)}<div class="footbar">${controls(s)}</div></aside>
   </div>
   <div class="mobile mobileFooter">${controls(s)}</div>
  </div>`
  if(key==='story'||key==='plan'||Y.familyGame(s.prompt)||app.querySelector('.familyResult'))fit()
 }
 function fit(){
  const page=app.querySelector('.livePage')
  if(!page)return
  page.classList.remove('scrollControls')
  const panel=page.querySelector('.scene-story .livePanel, .familyPlay')
  const avoidOverlap=()=>{
   if(innerWidth>760||!page.querySelector('.familyPlay,.familyResult,.planOffer'))return
   const extra=page.querySelector('.mobileFooter').offsetHeight+5
   // Short mobile screens need to scroll through the choices. Keep targets
   // and the buttons below them in flow so the bar cannot hide a whole row.
   if(page.querySelector('.playColumn').getBoundingClientRect().bottom+scrollY+extra>innerHeight)
    page.classList.add('scrollControls')
  }
  if(!panel)return avoidOverlap()
  const image=panel.querySelector('.actualStage'),mobile=innerWidth<=760
  image.style.height=''
  panel.classList.remove('compactView')
  let available=innerHeight-panel.getBoundingClientRect().top-scrollY-(mobile?app.querySelector('.mobileFooter').offsetHeight+2:14)
  let delta=panel.offsetHeight-available
  if(delta>14){
   panel.classList.add('compactView')
   delta=panel.offsetHeight-available
  }
  const max=image.offsetHeight
  const long=panel.querySelectorAll('.decide .choice').length>=4
  const min=mobile?Math.min(147,Math.max(120,innerWidth*(long?.32:.34))):Math.min(241,Math.max(long?158:194,image.offsetWidth*(long?.219:.292)))
  if(delta>0)image.style.height=Math.min(max,Math.max(min,max-delta-1))+'px'
  avoidOverlap()
 }
 window.addEventListener('resize',fit)
 document.fonts.ready.then(fit)
 Object.assign(U,{fit,glanceBar:glance,travelTime,names,colors,scaleDelta,deltas,deltaText,liveDelta,progress,header,miniFamily,status,family,schedulePic,magnets,agenda,strain,deal,option,formMark,storyBody,storyPanel,reaction,weekly,controls,live,photoFor,resultImage})
})(globalThis.YugaUI,globalThis.Yuga);
