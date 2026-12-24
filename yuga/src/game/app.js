/* 작성한 사건, 게임 엔진, 화면을 잇는다. 저장은 매번 처음 선택에서부터 검증한다. */
'use strict';
((U,Y,M)=>{
 const {$,$$,app,pop,actions,prefs,ico,h,hint,html,join,each,item,portrait,button:btn,iconButton:ic,tap,pressed,disable,banner,dayText,number,bar,speak}=U
 const key=k=>'yuga.2.'+(globalThis.YugaEdition||'stable')+'.'+k,cache=Object.create(null)
 const read=(k,d=null)=>{
  if(Object.hasOwn(cache,k))return cache[k]
  try{const value=JSON.parse(localStorage.getItem(key(k)));if(value!==null)return cache[k]=value}catch{}
  return d
 }
 function write(k,v){
  // Cache is also a fallback on browsers that deny file:// storage.
  let text=JSON.stringify(v)
  cache[k]=JSON.parse(text)
  try{localStorage.setItem(key(k),text);return true}catch{
   if(!U.noStorage){U.noStorage=true;banner('이 창에서는 브라우저 저장을 쓸 수 없어요. 저장함에서 파일로 받아 두세요.',5200)}
   return false
  }
 }
 function slot(n='current'){return read(n)}
 const saveDate=z=>{try{return Y.date(Y.init(z.options),z.d,true)}catch{return '저장한 날'}}
 function preferences(){
  let o=read('options',{})
  for(let k of ['sound','music','large','reduce','autoplan','numbers','hold'])if(typeof o[k]==='boolean')prefs[k]=o[k]
  if([1,2,4].includes(o.speed))prefs.speed=o.speed
  if(Object.hasOwn(Y.styles,o.style))prefs.style=o.style
 }
 function applySettings(){
  document.body.classList.toggle('large',prefs.large)
  document.body.classList.toggle('reduce',prefs.reduce)
  if(U.interacted)M.settings(prefs.sound,prefs.music,soundtrack())
 }
 function settingsChanged(){
  applySettings();write('options',prefs)
 }
 function soundtrack(){
  const place=U.s&&Y.view(U.s)?.place
  return ['crib','night','sofa','late'].includes(place)?'night':U.s&&U.s.m>=36?'play':'home'
 }
 function snd(k,i){
  if(!prefs.sound||document.hidden)return
  M.sound(k,i)
 }
 function saveState(){
  if(!U.s)return null
  let z=Y.save(U.s)
  z.saved=Date.now()
  z.autoPlan=prefs.autoplan
  z.mode=U.mode
  if(U.mode==='result'&&U.s.latest?.kind==='plan'&&U.s.latest.by==='me')z.planned=true
  // Never resume unattended autoplay. An explicit interruption stays put on reload.
  z.daily=prefs.auto==='some'
  z.manual=!!U.s.prompt&&U.mine===U.s.prompt
  return z
 }
 function persist(n='current'){
  let z=saveState()
  if(!z)return false
  return write(n,z)
 }
 function download(data,name,type='application/json'){
  let blob=data instanceof Blob?data:new Blob([data],{type})
  let a=document.createElement('a'),url=URL.createObjectURL(blob)
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 function saveFile(z){
  const k=z.options
  download(JSON.stringify(z),'육아'+k.turn+'회차-'+k.name+'-'+(z.d+1)+'일.json')
 }
 function register(s){
  if(!['entry','end'].includes(s.stage))return
  const g=U.history,id=[s.turn,s.name,s.dob,s.seed,s.job,s.parent,s.home,s.kid].join('-')
  const done=s.stage==='end'?s.fullEnd:s.firstEnd
  let row={id,turn:s.turn,kid:s.kid,name:s.name,day:s.d,dob:s.dob,job:s.job,parent:s.parent,win:s.stage,album:s.photos.map(a=>a.image.id),title:done?.title||'나란히 서서',letter:done?.letter||'',stamp:Date.now(),result:done?.key,end:done,first:s.firstEnd,seed:s.seed,home:s.home,pictures:s.photos.map(a=>a.image)}
  let found=g.turns.findIndex(t=>t.id===id)
  if(found<0)g.turns.push(row)
  else if(s.stage==='end'||g.turns[found].win!=='end')g.turns[found]=row
  g.met=[...new Set([...g.met,...s.decisions.map(a=>a.id)])]
  g.collect=[...new Set([...g.collect,done?.key].filter(Boolean))]
  g.high=Math.max(g.high||0,s.turn)
  if(g.turns.length>60)g.turns=g.turns.slice(-60)
  write('history',g)
 }
 function resetTemp(){
  U.play=null;U.overlay=null;U.planDraft=null;U.rota=null;U.autoChoice=null;U.mine=null
 }
 function stop(){
  clearTimeout(U.timer);U.timer=0
 }
 function after(fn,ms){
  stop();if(document.hidden||pop.open)return
  const day=U.s?.d,cur=U.s,mode=U.mode
  U.timer=setTimeout(()=>{
   if(U.s===cur&&U.mode===mode&&cur.d===day&&!pop.open&&!document.hidden&&U.view==='live')fn()
  },Math.max(35,ms))
 }
 function waitForReader(s=U.s){
  if(!s||prefs.auto==='all')return false
  if(prefs.hold)return true
  if(U.mode!=='result')return false
  const a=s.latest
  if(a?.by!=='me')return false
  if(a.kind==='game'||a.kind==='rota'||a.agreement)return true
  const v=Y.all[a.id]
  return !!v&&(Y.isFestival(v.slot)||['first','wake','spit','roll','feet','lateStep','littleTurn','word','carestart','sickcall','recover','size','offerWork','endWork','showcase','notice','eve'].includes(v.slot))
 }
 function delegated(s){
  const p=s.prompt
  if(!p||U.mine===p)return null
  if(p.kind==='plan'&&prefs.autoplan||prefs.auto==='all')return Y.recommend(s,prefs.style)
  if(prefs.auto!=='some'||p.kind!=='story')return null
  const d=Y.recommend(s,prefs.style)
  return Y.routine(s,prefs.style,d)?d:null
 }
 function proposalTime(){
  if(prefs.auto==='all')return (U.autoChoice?.kind==='story'?2660:1920)/prefs.speed
  if(U.autoChoice?.kind==='plan')return 6600/prefs.speed
  const v=Y.all[U.s.prompt?.id]
  return (3000+Math.min(4700,42*((v?.body||'').length+(v?.title||'').length)))/prefs.speed
 }
 function waitTime(){
  const a=U.s?.latest||{}
  if(a.kind==='plan')return prefs.autoplan?1220/prefs.speed:1950/prefs.speed
  const chars=(a.line?.length||0)+(a.changes||[]).join('').length
  return (a.by==='me'?2900+Math.min(6300,chars*67):1850+Math.min(3500,chars*42))/prefs.speed
 }
 function load(z){
  try{
   let s=Y.replay(z)
   if(z.planned===true&&s.latest?.kind==='plan')s.latest.by='me'
   if(typeof z.autoPlan==='boolean')prefs.autoplan=z.autoPlan
   prefs.pause=false;prefs.auto=z.daily===true?'some':'me'
   U.s=s;U.view='live'
   U.mode=s.prompt||s.stage!=='running'?'wait':z.mode==='result'&&s.latest?'result':'run'
   U.config=null;resetTemp()
   if(z.manual===true&&s.prompt)U.mine=s.prompt
   if(!s.prompt&&s.stage==='running')prefs.pause=true
   dismiss(false);persist();openPage()
   return true
  }catch(e){
   banner('이 저장본을 열 수 없어요. '+(e.message?.startsWith('저장')?e.message:'육아 1회차에서 받은 원본 파일을 확인해 주세요.'),4800)
   return false
  }
 }
 function turnHint(s){
  const k=s.prompt?.kind
  if(k==='story'){
   let v=Y.view(s)
   if(Y.isFestival(v.slot))snd('milestone')
   else if(v.form!=='scene')snd(v.form==='bill'?'chat':v.form)
   else if(v.tone==='joy')snd('gain')
   else snd('story')
   speak(dayText(s)+' · '+Y.say(s,v.title))
  }else if(k==='game')snd('gain')
  else if(k==='rota')snd('letter')
 }
 function newGame(){
  U.profile='';U.panel='';U.busy=0
  resetTemp();stop();dismiss(false);settingsChanged()
  persist();openPage();snd('start')
 }
 function running(){
  if(!U.s||U.view!=='live'||pop.open||document.hidden||U.holding)return
  const s=U.s,p=s.prompt
  if(s.stage!=='running'||prefs.pause||waitForReader(s))return
  if(U.mode==='result')return after(()=>advance(),waitTime())
  if(!p){
   const last=s.weeknotes.at(-1)
   const duration=prefs.auto==='all'?630:!last?950:last.extra||last.notes?.length?Math.min(5500,1950+38*((last.extra||'').length+(last.notes?.[0]||'').length)):1750
   return after(()=>advance(),duration/prefs.speed)
  }
  const d=U.autoChoice
  if(d&&U.mine!==p)after(()=>{
   if(s.prompt===p&&U.mine!==p&&U.autoChoice===d)take(d,prefs.style,p.kind==='plan')
  },proposalTime())
 }
 function position(){
  if(scrollY>0)window.scrollTo({top:0,left:0,behavior:'instant'})
 }
 function refresh(newTurn=false){
  stop();applySettings()
  const s=U.s
  if(U.view==='home')U.welcome()
  else if(U.view==='setup')U.setup()
  else if(U.view==='live'&&s){
   if(s.stage==='entry'||s.stage==='end')U.ending(s)
   else{
    let p=s.prompt
    U.autoChoice=delegated(s)
    U.live(s)
    if(newTurn&&p)turnHint(s)
    running()
   }
  }
 }
 function openPage(newTurn=false){position();refresh(newTurn)}
 function take(decision,by='me',quiet=false){
  if(!U.s||U.s.stage!=='running'||!decision)return false
  const s=U.s
  if(!Y.act(s,decision,by))return false
  stop();resetTemp();U.mode='result'
  if(s.latest?.kind==='plan')s.latest.by=by
  if(by==='me'&&prefs.auto==='all')prefs.auto='me'
  const saved=s.latest
  if(!quiet)snd(saved?.tone==='joy'?'gain':'ok')
  if(!s.latest)return false
  persist()
  if(s.latest.kind==='plan'&&quiet){
   advance(false,true);return true
  }
  speak(Y.say(s,s.latest.line||''))
  openPage();return true
 }
 function advance(skip=false,fromPlan=false){
  const s=U.s
  if(!s||U.view!=='live'||s.stage!=='running'||s.prompt)return
  stop();resetTemp()
  if(skip)Y.toNext(s)
  else{
   Y.advance(s)
   // Brisk play omits uneventful transitions. Every week is still simulated,
   // kept in the diary and recoverable through the normal save / replay path.
   if(prefs.speed>1&&!prefs.hold||prefs.auto==='all'){
    for(let n=0;n<20&&!s.prompt&&s.stage==='running';n++){
     const a=s.weeknotes.at(-1)
     if(!a||a.extra||a.notes.length||prefs.speed===2&&prefs.auto!=='all'&&(a.night||s.w%3===0))break
     Y.advance(s)
    }
   }
  }
  U.mode=s.prompt||s.stage!=='running'?'wait':'run'
  if(s.stage!=='running'){register(s);snd('end')}
  persist()
  openPage(!fromPlan||!!s.prompt)
 }
 function dialog(title,content,cls='',back=''){
  stop()
  const already=pop.open
  if(!already)U.oldFocus=document.activeElement?.dataset?.act
  const toast=$('#toast')
  document.body.appendChild(toast)
  pop.className=cls
  pop.innerHTML=`<header class="modalTop">${back?ic(back,'left','돌아가기'):''}<h2 id="dialog-heading">${h(title)}</h2>${ic('close','x','닫기','push')}</header><div class="modalBody">${content}</div>`
  pop.appendChild(toast)
  U.back=back
  if(!already)pop.showModal()
  pop.scrollTop=0;U.$('.modalBody').scrollTop=0
  pop.querySelector('[data-act="close"]').focus({preventScroll:true})
  document.querySelector('.autoLine')?.style.setProperty('animation-play-state','paused')
 }
 function dismiss(resume=true){
  if(!pop.open)return
  document.body.appendChild($('#toast'))
  pop.close()
  U.backChapter=null;U.showEnd=null
  pop.innerHTML='';U.back='';U.show='';U.activeShelf=null
  const f=U.oldFocus&&$$('main [data-act]').find(el=>el.dataset.act===U.oldFocus)
  if(f&&f.isConnected)f.focus({preventScroll:true})
  if(resume){
   if(U.view==='live'&&U.s?.stage==='running'&&U.s.prompt){
    refresh()
    if(U.oldFocus)$$('main [data-act]').find(el=>el.dataset.act===U.oldFocus)?.focus({preventScroll:true})
    return
   }
   let watch=$('.autoLine')
   if(watch){watch.style.animation='none';void watch.offsetWidth;watch.style.animation='';watch.style.animationPlayState=''}
   running()
  }
 }
 function settings(){
  const opt=(k,title,help)=>btn('option:'+k,`<span><b>${h(title)}</b><small>${h(help)}</small></span><em class="toggle">${prefs[k]?'켜짐':'꺼짐'}</em>`,'prefItem',pressed(prefs[k]))
  dialog('게임 설정',`<div class="stack">
  ${opt('sound','전체 소리','선택음과 메시지, 기념일 효과음')}
  ${opt('music','배경 음악','우리 집 오르골 · 전체 소리가 켜졌을 때 재생')}
  ${opt('reduce','움직임 줄이기','장식과 화면 전환에 들어가는 움직임 줄이기')}
  ${opt('large','글자 키우기','사건 본문과 선택지 글자를 키워요.')}
  ${opt('numbers','모든 수치 보기','끄면 선택에 필요한 비용과 주요 변화만 보여요.')}
  ${opt('hold','글을 직접 넘기기','이야기와 배우자의 제안, 매주 일기를 내 속도로 넘겨요. ‘모두 맡기기’에서는 자동으로 진행해요.')}
  ${opt('autoplan','사건에 집중','배우자가 3개월마다 일정을 짜요. 한 달에 한 번 ‘계획’에서 직접 바꿀 수 있어요.')}
  <div class="between"><b>진행 속도</b><div class="tabs">${join([1,2,4],n=>btn('pace:'+n,n+'배','',pressed(prefs.speed===n)))}</div></div>
  <small>2배부터는 별일 없는 주를 건너뛰어요. 건너뛴 일도 일기에서 볼 수 있어요.</small>
  </div>`,'normal','menu')
 }
 function menu(){
  const live=U.view==='live'&&U.s,home=U.view==='home'
  const tiles=[...(live?[['book:family','home','우리 가족'],['book:child','sprout','아이의 기질'],['book:calendar','calendar','달력'],['book:money','coin','가계부'],['book:diary','read','생활 일기'],['book:album','photo','올해의 사진'],['book:health','health','건강 수첩'],['book:services','bench','돌봄 정보'],['auto','help','배우자에게 맡기기']]:[]),
  ['info:play','ticket','게임 방법'],['settings','work','설정'],['files','bag','저장함'],['shelf','draw','가족 앨범'],['info:research','pencil','조사 자료'],['info:credits','flower','만든 이야기']]
  dialog('육아 '+(live?U.s.turn:1)+'회차',`<div class="stack">
   ${live?`<div class="flex modalIntro">${portrait(U.s,'kid',60,1)}<div><h3>${Y.particle(U.s.name,'와')} 함께</h3><small>${dayText(U.s)} · ${Y.age(U.s)}</small></div></div>`:''}
   <div class="menuTiles">${join(tiles,([act,icon,name])=>btn(act,item(icon,33)+name,'menuTile'))}</div>
   <div class="spread">${!home?btn('home',ico('home',17)+'첫 화면','btn'):''}${btn('close',live?'게임으로 돌아가기':'닫기','btn primary')}</div>
  </div>`)
 }
 function autoPanel(){
  if(!U.s||U.s.stage!=='running')return banner('진행 중인 이야기에서 맡길 수 있어요.')
  const {auto,style}=prefs
  let modes={me:['직접 고르기','모든 이야기에 내가 직접 답해요.'],some:['일상 맡기기','가벼운 일은 연달아 두 번까지만 맡겨요. 마지막으로 직접 고른 뒤 4주가 지나면 다시 물어봐요. 아픈 날과 기념일, 돌봄 일정은 직접 골라요.'],all:['모두 맡기기','중요한 선택과 놀이까지 배우자에게 맡겨요. 입학식과 마지막 날에는 멈춰요.']}
  dialog(Y.spouse(U.s)+'에게 맡기기',`<div class="stack">
   <div class="flex">${portrait(U.s,'mate',56,1)}<p><b>${Y.voices[Y.character(U.s)][0]}</b><br>${Y.voices[Y.character(U.s)][1]}</p></div>
   <div class="subhead">진행 방식</div>
   <div class="tabs">${each(modes,(k,v)=>btn('hand:'+k,v[0],'',pressed(auto===k)))}</div>
   <p class="small">${modes[auto][1]}</p>
   ${btn('hand:plan','저녁 계획을 맡겨요'+`<em class="toggle">${prefs.autoplan?'켜짐':'꺼짐'}</em>`,'prefItem',pressed(prefs.autoplan))}
   <div class="subhead">배우자가 중요하게 보는 것</div>
   ${each(Y.styles,(k,[name,desc])=>btn('style:'+k,U.markRadio(style===k)+`<span class="grow"><b>${name}</b><small>${desc}</small></span>`,'settingItem',pressed(style===k)))}
   <div class="between">${btn('hint',ico('ask',15)+'이번만 물어보기','bare')}${btn('returnNow',modes[auto][0]+' '+ico('play',15),'btn primary')}</div>
  </div>`)
 }
 function askAdvice(){
  const s=U.s
  if(!s?.prompt)return banner('다음 사건이 오면 배우자의 생각을 물어볼 수 있어요.')
  const d=Y.recommend(s,prefs.style)
  const title=d.kind==='story'?Y.view(s).options[d.value].label:d.kind==='plan'?Y.stances[d.value.dir][0]:d.kind==='rota'?d.value.map(v=>U.shortCrew[v]).join(' → '):Y.familyGame(s.prompt)?Y.familyScene(s).options.find(o=>o.id===d.value)?.label:Y.gameNames[s.prompt.key]
  dialog(Y.spouse(s)+'의 생각',`<div class="stack">
    <div class="flex">${portrait(s,'mate',75,1)}<p>${h(d.reason)}</p></div>
    <div class="adviceSlip">${html(s,title)}</div>
    <div class="spread">${btn('close','좀 더 생각할게','btn')}${btn('advice','이렇게 할게','btn primary')}</div>
   </div>`)
 }
 function saveCards(){
  const live=U.s&&U.view==='live'
  let cards=join(['current','one','two','three'],(n,i)=>{
   let z=slot(n),b=z&&z.options
   const title=i?'저장 '+i:'자동 저장'
   return `<section class="fileRow">
    <div class="flex">${z?spriteHead(b,z):item('bag',42)}
     <span class="grow"><b>${title}</b>${z?`<p>${h(b.name)} · ${b.turn}회차 · ${h(saveDate(z))}</p><small>${h(Y.jobs[b.job]?.name)} · 선택 ${z.actions?.length||0}회</small>`:'<p class="small">비어 있는 자리</p>'}</span>
    </div>
    <div class="flex wrap">${i&&live?btn('store:'+n,z?'덮어쓰기':'저장하기','btn squeeze'):''}${z?btn('restore:'+n,'불러오기','btn squeeze')+btn('sendfile:'+n,ico('dl',16)+'파일 받기','btn squeeze'):''}</div>
   </section>`
  })
  dialog('저장함',`<div class="stack">
   <div class="subnote">${ico('about',16)} <span>${U.noStorage?'이 창에서는 파일 저장만 안전해요.':'브라우저와 기기를 바꾸거나 기록을 지우면 저장본이 사라질 수 있어요.'} 오래 간직하려면 파일로 받아 두세요.</span></div>
   ${cards}
   ${btn('getfile',ico('ul')+'저장 파일 열기','btn')}
   <small>저장본에는 게임 속 이름, 가족 설정과 선택한 답이 들어갑니다. 입력 중인 계획과 놀이의 미확정 선택은 제외됩니다.</small>
  </div>`)
 }
 function spriteHead(b,z){
  try{let s=Y.init(b);return portrait(s,'kid',48,1,z.d)}catch{return item('bag',48)}
 }
 function confirmBox(title,prompt,accept,submit){
  dialog(title,`<div class="stack"><p>${h(prompt)}</p><div class="spread">${btn('close','돌아가기','btn')}${btn(accept,h(submit),'btn primary')}</div></div>`)
 }
 function loadFrom(z){
  if(!z)return banner('읽을 저장본이 없어요.')
  if(slot()&&slot()!==z){
   U.loading=z
   confirmBox('이 가족으로 돌아갈까요?','현재 자동 저장 자리를 불러온 가족의 기록으로 바꿔요. 다른 자리에 남긴 기록은 그대로예요.','loadNow','불러오기')
  }else load(z)
 }
 $('#filein').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value=''
  if(!f)return
  try{
   if(f.size>1500000)throw Error('size')
   let z=JSON.parse(await f.text())
   if(z?.game==='yuga'&&z.version===2){
    try{
     const s=Y.importEarlier(z)
     z={...Y.save(s),mode:z.mode==='result'?'result':'wait',autoPlan:z.autoPlan===true}
    }catch{return banner('이전 형식의 날짜와 선택이 맞지 않아요. 기존 저장은 그대로예요.',5200)}
   }
   if(!z?.options||z.game!=='yuga'||z.version!==3||!Array.isArray(z.actions))throw Error('invalid')
   loadFrom(z)
  }catch{banner('육아 1회차에서 저장한 JSON 파일을 확인해 주세요.',3500)}
 })
 tap('close',()=>dismiss())
 tap('menu',menu)
 tap('settings',settings)
 tap('option',k=>{
  if(!['sound','music','autoplan','numbers','large','reduce','hold'].includes(k))return
  prefs[k]=!prefs[k];if(k==='music'&&prefs.music)prefs.sound=true
  settingsChanged()
  if(k==='autoplan'&&U.view==='live'){
   // Changing future assistance must not discard an unfinished weekly plan.
   if(U.s?.prompt?.kind==='plan'&&!U.autoChoice&&U.planDraft)U.mine=U.s.prompt
   persist()
  }
  settings();if(U.view==='live')drawBehind();if(prefs.sound)snd('ok')
 })
 function drawBehind(){
  if(U.view==='live'&&U.s?.stage==='running')U.live()
  if(U.view==='home')U.welcome()
  if(U.view==='setup')U.setup()
 }
 tap('pace',n=>{prefs.speed=Number(n);settingsChanged();settings();drawBehind()})
 tap('autoplan',()=>{
  if(U.s?.prompt?.kind!=='plan'||!U.planDraft)return
  U.mine=U.s.prompt
  prefs.autoplan=!prefs.autoplan
  settingsChanged();persist();U.updatePlan()
 })
 tap('files',saveCards)
 tap('store',n=>{if(slot(n))confirmBox('이 자리에 덮어쓸까요?','선택한 자리의 기존 기록은 현재 가족의 기록으로 바뀝니다.','saveNow:'+n,'덮어쓰기');else actions.saveNow(n)})
 tap('saveNow',n=>{let ok=persist(n);saveCards();if(ok)banner('가족의 기록을 저장했어요.')})
 tap('restore',n=>loadFrom(slot(n)))
 tap('loadNow',()=>{let z=U.loading;U.loading=null;load(z)})
 tap('getfile',()=>$('#filein').click())
 tap('sendfile',n=>{let z=slot(n);if(z)saveFile(z)})
 tap('new',()=>{
  if(slot()&&slot().stage==='running')confirmBox('새 가족을 만날까요?','새 게임을 시작하면 지금의 자동 저장이 바뀝니다. 저장함에 따로 보관한 기록은 남아요.','newGame','가족 만들기')
  else actions.newGame()
 })
 tap('newGame',()=>{dismiss(false);resetTemp();prefs.pause=false;prefs.auto='me';U.fresh()})
 tap('resume',()=>{if(slot())load(slot())})
 tap('home',()=>{stop();dismiss(false);if(U.view==='live')persist();U.view='home';U.s=null;U.config=null;resetTemp();openPage()})
 tap('auto',autoPanel)
 tap('hand',k=>{if(k==='plan')prefs.autoplan=!prefs.autoplan;else prefs.auto=k;U.mine=null;settingsChanged();persist();autoPanel()})
 tap('style',k=>{if(Object.hasOwn(Y.styles,k))prefs.style=k;settingsChanged();autoPanel()})
 tap('returnNow',()=>{prefs.pause=false;dismiss(false);persist();refresh()})
 tap('take',()=>{
  if(!U.s?.prompt)return
  if(prefs.auto==='all')prefs.auto='me'
  U.mine=U.s.prompt;prefs.pause=false;persist();openPage()
 })
 tap('accept',()=>{
  prefs.pause=false
  if(U.autoChoice)take(U.autoChoice,prefs.style,U.autoChoice.kind==='plan')
 })
 tap('numbers',()=>{prefs.numbers=!prefs.numbers;settingsChanged();refresh()})
 tap('hint',askAdvice)
 tap('advice',()=>{let d=Y.recommend(U.s,prefs.style);dismiss(false);take(d,prefs.style)})
 tap('choice',i=>take({kind:'story',value:Number(i)},'me'))
 tap('pause',()=>{prefs.pause=!prefs.pause;refresh();banner(prefs.pause?'잠시 멈췄어요.':'계속 진행해요.')})
 tap('oneWeek',()=>{if(!U.s?.prompt&&U.mode==='run'){prefs.pause=false;advance()}})
 tap('next',()=>{
  if(U.s?.prompt)return
  if(prefs.pause)prefs.pause=false
  advance(U.mode==='run')
 })
 tap('sound',()=>{prefs.sound=!prefs.sound;settingsChanged();drawBehind();if(prefs.sound)snd('ok');banner(prefs.sound?'소리를 켰어요.':'소리를 껐어요.')})
 tap('speed',()=>{prefs.speed=({1:2,2:4,4:1})[prefs.speed];settingsChanged();refresh();banner('진행 속도 '+prefs.speed+'배')})

 function invoke(act){
  if(!act)return
  const [key,...parts]=act.split(':')
  if(!Object.hasOwn(actions,key)){console.warn('없는 동작',key);return}
  if(!U.interacted){U.interacted=true;applySettings()}
  if(!['choice','pack','pose','pairTile','listen','soundkey','start','sound','close','speed'].includes(key))snd('tap')
  actions[key](...parts)
 }
 document.addEventListener('click',e=>{
  const target=e.target.closest('[data-act]')
  if(target&&!target.disabled&&(!pop.open||pop.contains(target)))invoke(target.dataset.act)
  else if(e.target===pop){
   const r=pop.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
  }
 })
 pop.addEventListener('cancel',event=>{event.preventDefault();if(U.back)invoke(U.back);else dismiss()})
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing||pop.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
  const act=(k)=>{e.preventDefault();invoke(k)}
  if(e.key==='Escape'){if(U.view==='setup')act(U.config.page===0?'home':'setup:'+(U.config.page-1));else act('menu');return}
  if(U.view!=='live'||!U.s||U.s.stage!=='running')return
  const p=U.s.prompt
  if(/^[1-5]$/.test(e.key)){
   if(p?.kind==='story'&&!(U.autoChoice&&prefs.auto==='some'))act('choice:'+(Number(e.key)-1))
   if(Y.familyGame(p)){
    const choice=Y.familyScene(U.s).options.filter(c=>!c.locked)[Number(e.key)-1]
    if(choice)act('familyChoose:'+choice.id)
   }
   if(p?.key==='beat'&&Number(e.key)<=3)act('soundkey:'+(Number(e.key)-1))
  }
  if(e.key===' '&&e.target.tagName!=='BUTTON')act('pause')
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){if(!p)act('next');else if(U.autoChoice)act('accept')}
  if(e.key.toLowerCase()==='s')act('files')
 })
 // Long press to read. Do not let a story vanish underneath a finger.
 function holdScreen(){
  stop()
  const watch=$('.autoLine')
  if(watch)watch.style.animationPlayState='paused'
 }
 function continueScreen(){
  U.holding=false
  if(pop.open||document.hidden||U.view!=='live')return
  const watch=$('.autoLine')
  if(watch){watch.style.animation='none';void watch.offsetWidth;watch.style.animation='';watch.style.animationPlayState=''}
  running()
 }
 app.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&U.view==='live'&&U.s?.stage==='running'&&!pop.open&&e.target.closest('.playColumn')){
   U.holding=true;holdScreen()
  }
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,()=>{if(U.holding)continueScreen()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){U.holding=false;holdScreen();if(U.s)persist()}else continueScreen()})
 function initialize(){
  preferences()
  let g=read('history',null)
  if(g&&Array.isArray(g.met)&&Array.isArray(g.turns)&&Array.isArray(g.collect)){
   g.met=g.met.filter(k=>typeof k==='string'&&Object.hasOwn(Y.all,k))
   U.history=g
  }
  if('scrollRestoration' in history)history.scrollRestoration='manual'
  applySettings();openPage()
 }
 Object.assign(U,{read,write,slot,saveDate,persist,saveState,register,download,load,dialog,dismiss,settingsChanged,settings,menu,snd,invoke,stop,running,waitTime,waitForReader,proposalTime,newGame,refresh,openPage,advance,take})
 initialize()
})(globalThis.YugaUI,globalThis.Yuga,globalThis.YugaSounds);
