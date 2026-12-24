/* 첫 인사와 가족 만들기 */
'use strict';
((U,Y)=>{
 const {$,app,ico,item,sprite,portrait,button:btn,hint,iconButton:ic,bg,join,each,h,html,pressed,disable,number,banner,actions,tiny,tap}=U
 const kids={bomi:['봄이','딸','리본 머리핀'],maru:['마루','아들','삐죽머리']}
 function brand(turn=1){
  return `<span class="wordmark" aria-label="육아 ${turn}회차"><span>육아</span> <em>${turn}</em><span>회차</span>${item('sprout','0.72em','sprig')}</span>`
 }
 function topButtons(){
  return `<nav class="topBtns" aria-label="게임 설정">${ic('sound',U.prefs.sound?'vol':'mute',U.prefs.sound?'소리 끄기':'소리 켜기')}${ic('info:play','ask','도움말')}${ic('menu','menu','메뉴')}</nav>`
 }
 function welcome(){
  const z=U.slot?.(),more=!!z,s=z?.options
  const round=(U.history.high||U.history.turns.length)+1,turn=more?s.turn:round
  app.innerHTML=`<section class="welcome">
   <div class="fullArt" role="img" aria-label="햇살 비치는 동네에서 아기가 벚꽃 잎을 잡으려고 손을 뻗는다." style="${bg('title-blossomday')};--vertical:url(${U.picture('title-blossomphone')})">${U.flecks('spring',27)}<i class="shine s1"></i><i class="shine s2"></i></div>
   <div class="frontCover">
    <header>${topButtons()}</header>
    <section class="intro">
     <div class="lettering">
     <h1 aria-label="육아 ${turn}회차">${U.sign()}<span class="sr">육아 </span></h1>
     <div class="ribbonSign"><b>${turn}회차</b><p>태어난 날부터<br>첫 등굣길까지</p>${item('booties','1.38em')}</div>
     </div>
     <div class="startset">
      ${more?btn('resume',item('read',37)+`<span>이어하기<small>${h(s.name)} · ${h(U.saveDate(z))}</small></span>`+ico('right',19),'startBtn btn primary cont'):''}
      ${btn('new',`<span>${more?'새 가족 만들기':'처음부터 시작하기<small>둘 다 출근하는 집, 오늘부터 셋</small>'}</span>`+ico('play',20),'startBtn btn '+(more?'newstart':'primary'))}
      <div class="titleTools">
       ${btn('files',item('bag',23)+'저장함','titleTool')}
       ${btn('shelf',item('photo',24)+'가족 앨범','titleTool')}
       ${btn('info:play',item('letter',24)+'하는 법','titleTool')}
      </div>
     </div>
    </section>
    <footer>${btn('info:about','게임 소개 '+ico('right',12),'bare')}</footer>
   </div>
  </section>`
 }
 function fresh(overrides={}){
  let n=Math.floor(Math.random()*999998)+1
  const seed=n
  const o={kid:'bomi',name:'봄이',parent:'엄마',job:'commute',home:'two',dob:'2026-07-01',seed,turn:(U.history.high||U.history.turns.length)+1,previous:U.history.met||[],...overrides}
  U.config={o,page:0,drawn:false}
  U.s=null;U.view='setup';U.mode='wait';U.openPage()
 }
 const traits={
  sense:['작은 소리에 귀 쫑긋','웬만한 소리엔 쿨쿨'],move:['꼼지락꼼지락','가만히 구경하기'],approach:['먼저 손 내밀기','찬찬히 주변 살피기'],adapt:['새로운 곳도 반가워','익숙한 순서가 좋아'],focus:['한참을 들여다봐','여기저기 궁금해'],rhythm:['비슷한 시간에 쌔근','밤마다 다른 리듬'],soothe:['금세 방긋','조금만 더 안아 줘'],texture:['이것도 만져 볼래','익숙한 촉감이 좋아']
 }
 function glance(s,n=3){
  return Object.keys(traits).sort((a,b)=>Math.abs(s.traits[b]-51)-Math.abs(s.traits[a]-51)).slice(0,n).map(k=>traits[k][s.traits[k]>50?0:1])
 }
 function markRadio(on){return `<i class="radio">${on?ico('ok',14):''}</i>`}
 function routine(s){
  const icons={commute:'train',hybrid:'work',shift:'clock',two:'home',lean:'case',close:'help'}
  const list=(k,data)=>each(data,(id,v)=>{
   let yes=s[k]===id,extra=k==='job'?'귀가 '+v.when:'통장 잔액 '+Y.won(v.cash)
   return btn('config:'+k+':'+id,item(icons[id],33)+`<span class="grow"><span class="between"><b>${v.name}</b><span class="optionTime">${extra}</span></span><small>${v.desc}</small></span>${markRadio(yes)}`,'settingItem',pressed(yes))
  })
  return `<div class="stack routine">
   <div class="subhead">두 사람의 근무표</div>
   ${list('job',Y.jobs)}
   <div class="subhead">집 가까이에 누가 있나요?</div>
   ${list('home',Y.homes)}
  </div>`
 }
 function seedCard(s){
  const q=U.config
  return `<section class="stack babyCode">
   <div class="miniTitle">${portrait(s,'kid',72,1)}<div><small>${Y.date(s,0,true)} 첫 만남</small><h2>${Y.particle(s.name,'는')} 어떤 아이일까?</h2></div></div>
   <div class="flex wrap">${join(glance(s),k=>`<b class="stick leaf">${k}</b>`)}</div>
   <p class="seedLead">아이마다 14가지 특성이 달라요. 잠을 잘 자는지, 무엇에 먼저 웃는지 같이 지내며 알아가요.</p>
   <div class="formRow"><label for="seed">가족 번호</label><div class="flex"><input id="seed" value="${s.seed}" inputmode="numeric" type="number" min="1" max="999999">${btn('random',ico('dice')+'다시 뽑기','btn nowrap')}</div></div>
   <div class="caption">같은 가족 번호로 시작하면 아이의 특성은 같아요.</div>
   <div class="subhead">처음엔 어떻게 진행할까요?</div>
   ${join([[true,'함께 키우기','배우자가 가벼운 일과 3개월 일정을 맡아요. 기념일과 중요한 일은 내가 골라요.'],[false,'모두 직접','일상의 작은 선택부터 3개월마다 저녁 일정과 저축을 정하는 일까지 직접 해요.']],([v,title,description])=>btn('autob:'+Number(v),item(v?'message':'calendar',32)+`<span class="grow"><b>${title}</b><small>${description}</small></span>${markRadio(U.prefs.autoplan===v)}`,'settingItem',pressed(U.prefs.autoplan===v)))}
  </section>`
 }
 function readConfig(){
  let c=U.config
  if(!c)return false
  if($('#childname')){
   const n=$('#childname').value.trim().normalize('NFC')
   if(!/^[가-힣a-zA-Z]{1,6}$/.test(n)){banner('이름은 한글이나 영문으로 1~6자까지 적어 주세요.');$('#childname').focus();return false}
   const d=$('#birth')
   if(!d.validity.valid||!d.value.startsWith('2026-')){banner('2026년 안에서 생일을 골라 주세요.');d.focus();return false}
   c.o.name=n;c.o.dob=d.value
  }
  if($('#seed')){
   const n=Number($('#seed').value)
   if(!Number.isInteger(n)||n<1||n>999999){banner('1부터 999999 사이의 가족 번호를 적어 주세요.');$('#seed').focus();return false}
   c.o.seed=n
  }
  return true
 }
 const fillOptions=(n,now,suffix)=>join(Array.from({length:n}),(x,i)=>`<option value="${String(i+1).padStart(2,'0')}"${i+1===Number(now)?' selected':''}>${i+1}${suffix}</option>`)
 const monthLength=m=>new Date(2026,+m,0).getDate()
 function namePage(s){
  const c=U.config.o
  const options=(k,arr)=>join(arr,([id,title])=>btn('config:'+k+':'+id,(c[k]===id?ico('ok',17):'')+title,'pickBtn btn',pressed(c[k]===id)))
  const name=c.name||kids[c.kid][0]
  const [y,m,d]=c.dob.split('-')
  app.innerHTML=`<div class="birthRoom" style="${bg('place-room')}">
   ${U.flecks('beam',15)}
   <header class="entryTop">
    ${btn('home',ico('left',16)+'뒤로','darkBtn btn')}
    <div class="stepLine">${join(['가족','생활','시작'],(k,j)=>`<span class="${!j?'has':''}">${k}</span>`)}</div>
    ${btn('quick','바로 시작'+ico('fast'),'darkBtn btn',hint('둘 다 출근 · 우리 둘이서 · 함께 키우기'))}
   </header>
   <h1>아기 수첩에 이름을 적어 주세요</h1>
   <div class="oak"></div>
   <div class="birthDesk">
    <section class="introduction bigOne">
     <div class="nameActors"><span class="thinkBalloon">${h(Y.particle(name,'야'))}, 안녕!</span>${portrait(s,'self','100%',1)}</div>
     <div class="pickBtns"><b>나는</b>${options('parent',[['엄마','엄마'],['아빠','아빠']])}</div>
    </section>
    <div class="register">
     <div class="pocketBook">
       <div class="bookSky">
        <div class="cotton"></div><div class="cotton smallCloud"></div>
        <p>우리 아기 수첩</p><span class="waveGrass"></span>${item('duck','2.65em','daDuck')}
       </div>
       <div class="paperTag">
        <div class="between"><b>첫 만남</b><small id="namehelp">이름은 한글·영문 6자까지</small></div>
        <div class="cardLine"><label for="childname">이름</label><input id="childname" aria-describedby="namehelp" name="childName" maxlength="6" autocomplete="off" value="${h(c.name)}">${ic('names','dice','다른 이름')}</div>
        <div class="cardLine dob"><label for="birthMo">생일</label><input id="birth" type="hidden" value="${h(c.dob)}"><b>${y}년</b><select id="birthMo" aria-label="태어난 달">${fillOptions(12,m,'월')}</select><select id="birthDay" aria-label="태어난 일">${fillOptions(monthLength(m),d,'일')}</select></div>
       </div>
     </div>
     ${btn('setup:1',`<span class="confirmName">${h(Y.particle(name,'로'))} 할게요</span>`+ico('play',20),'btn primary nameYes')}
    </div>
    <section class="introduction littleOne">
     <div class="nameActors"><span class="thinkBalloon">응애!</span>${portrait(s,'kid','100%',1,132)}</div>
     <div class="pickBtns"><b>아이는</b>${options('kid',[['bomi','딸'],['maru','아들']])}</div>
    </section>
   </div>
  </div>`
 }
 function setup(){
  const c=U.config,{o,page:i}=c,s=Y.init(o)
  if(!i)return namePage(s)
  const main=[null,routine,seedCard][i](s)
  const sub=['아이를 만나기 전에','두 사람의 하루','태어나기 직전'][i]
  const bgKey=i===0?'room':i===1?s.job==='commute'?'train':s.job==='hybrid'?'remote':'street':'ward'
  app.innerHTML=`<div class="makeFamily page">
   <header class="flex topBar">${btn('home',brand(s.turn),'headBrand',hint('첫 화면'))}<span class="push"></span>${topButtons()}</header>
   <section class="create">
    <aside class="familyMural" style="${bg('place-'+bgKey)}">
     <p class="familyThought">${i===2?'손가락 한 번만 잡아 볼까?':s.job==='commute'?'우리 중에 누가 먼저 집에 올까?':s.job==='hybrid'?'거실에서 회의하는 날엔 어떡하지?':'이번 주엔 내가 먼저 데리러 갈게.'}</p>
     <div class="muralDuo">${portrait(s,'self','100%',i===1?8:0)}${i===2?portrait(s,'kid','100%',0,0):portrait(s,'mate','100%',8)}</div>
     <div class="muralBottom"><b>${Y.particle(s.name,'와')} 우리 둘</b><span>${Y.jobs[s.job].name} · ${Y.homes[s.home].name}</span></div>
    </aside>
    <section class="papers sheet">
     <div class="stepper">${join(['가족','생활','시작'],(k,j)=>btn('setup:'+j,`<em>${j<i?ico('ok',16):j+1}</em>${k}`,'pageBtn '+(i===j?'on':''),disable(j>i)))}</div>
     <h1>${sub}</h1>${main}
     <div class="between tail">${btn(i?'setup:'+(i-1):'home',ico('left')+(i?'이전':'첫 화면'),'bare')}${btn(i===2?'start':'setup:'+(i+1),(i===2?'우리 아이 만나기':'다음')+ico('right'),'btn primary big')}</div>
    </section>
   </section>
  </div>`
 }
 tap('names',()=>{
  const o=U.config.o
  const arr=(o.kid==='bomi'?'봄이 채원 하늬 윤서 은하 연두 지민 소담 지율 지우 이솔 한별 현서 나봄 수아 이현 도이':'마루 하람 시온 가온 서준 지후 주원 한솔 은호 이준 이든 현우 다온 윤우 연우 하온 지안').split(' ').filter(x=>x!==o.name)
  o.name=arr[Math.floor(Math.random()*arr.length)];setup()
 })
 tap('quick',()=>{if(!readConfig())return;U.prefs.autoplan=true;U.actions.start()})
 tap('config',(k,val)=>{
  let o=U.config.o
  if(k==='kid'&&o.name===kids[o.kid][0])o.name=kids[val][0]
  o[k]=val;setup()
 })
 tap('random',()=>{U.config.o.seed=Math.floor(Math.random()*999999)+1;setup()})
 tap('autob',k=>{if(!readConfig())return;U.prefs.autoplan=k==='1';setup()})
 tap('setup',k=>{if(Number(k)>U.config.page&&!readConfig())return;U.config.page=Number(k);U.openPage()})
 tap('start',()=>{
  if(!readConfig())return
  const opts=U.config.o
  U.prefs.auto=U.prefs.autoplan?'some':'me';U.prefs.pause=false;U.s=Y.start(opts);U.view='live';U.mode='wait';U.config=null;U.newGame()
 })
 app.addEventListener('input',e=>{
  let c=U.config
  if(!c||U.view!=='setup')return
  if(e.target.id==='childname'){
   c.o.name=e.target.value
   let n=c.o.name||kids[c.o.kid][0]
   $('.bigOne .thinkBalloon').textContent=Y.particle(n,'야')+', 안녕!'
   $('.confirmName').textContent=Y.particle(n,'로')+' 할게요'
  }
  if(['birthMo','birthDay'].includes(e.target.id)){
   let m=$('#birthMo').value,d=$('#birthDay').value
   if(e.target.id==='birthMo')$('#birthDay').innerHTML=fillOptions(monthLength(m),Math.min(+d,monthLength(m)),'일')
   c.o.dob=$('#birth').value='2026-'+m+'-'+$('#birthDay').value
  }
 })
 app.addEventListener('change',e=>{
  if(U.view!=='setup'||!U.config)return
  if(e.target.id==='seed'&&readConfig())setup()
 })
 Object.assign(U,{brand,topButtons,welcome,fresh,glance,markRadio,setup,kids,readConfig})
})(globalThis.YugaUI,globalThis.Yuga);
