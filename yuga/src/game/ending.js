/* 첫 등굣날과 여덟 살. 그때의 선택을 다시 펼칠 수 있는 두 번의 마침표. */
'use strict';
((U,Y)=>{
 const {app,ico,item,sprite,portrait,button:btn,hint,iconButton:ic,bg,join,each,h,html,number,tap,dayText,stage,brand,detail,noteBox}=U
 const {jobs,homes,menus,date,age,terrain,interests,arcs,shelves,endings,all,particle}=Y
 function envelope(s,e){
  return `<div class="keptLetter">
   <div class="flex">${portrait(s,'kid',46,1,s.d)}<b>${h(e.salutation)}</b>${item('flower',34,'push')}</div>
   <p>${h(e.letter)}</p>
  </div>`
 }
 function conversation(s,e){
  return `<div class="partnerNote">${portrait(s,'mate',42,1)}
   <div><small>배우자가 보낸 메시지</small><p>${h(e.reply)}</p></div></div>`
 }
 function endArtwork(s,e,small=false){
  let key=small?'tripath':s.stage==='end'?'tripath':'stepout'
  return stage(s,{title:e.title,tone:'joy',place:'blossom'},{still:key,small,caption:false})
 }
 function finishTitle(s,e){
  return `<div class="finishTitle"><div class="flex">${item(menus[e.fav][4],20)}${h(terrain[e.fav])} · ${h(shelves[e.mode][0])}</div>
   <h1>${h(e.title)}</h1><p>${h(e.body)}</p></div>`
 }
 function timeline(s,e,archive=false){
  return `<div class="tapeGrid">${join(e.notes||[],(n,i)=>{
   const inner=`<div class="sceneBox" style="${bg('still-'+n.still)}"></div><div><small>${date(s,n.day,true)}</small><b>${h(n.label)}</b><p>${h(n.text)}</p></div>`
   return !archive&&n.id?btn('recall:'+n.id,inner,'miniTape'):`<div class="miniTape">${inner}</div>`
  })}</div>`
 }
 function ending(s){
  const more=s.stage==='entry',e=more?s.firstEnd:s.fullEnd
  if(!e)return
  U.view='live'
  const card=`<div class="postHero">
   <div class="finalShot">${endArtwork(s,e)}<span>${date(s,s.d,true)}</span></div>
   <h3>${h(e.heading)}</h3>
   <p>${h(e.intro)}</p>
   <div class="finishNumbers">${join([[s.d+1,'함께한 날'],[e.picks,'고른 이야기'],[e.smiles,'웃었던 순간'],[s.photos.length,'고른 사진']],([n,k])=>`<div><b>${number(n)}</b><small>${k}</small></div>`)}</div>
  </div>`
  const main=`<div class="finishWords">${finishTitle(s,e)}${envelope(s,e)}${U.onLetter(s,e)}${conversation(s,e)}
   <div class="endTools">
    ${btn('keepsake',ico('dl',17)+'기념 엽서 받기','btn')}${btn(more?'continue':'new',(more?'만 8세까지 이어하기':'새 가족 만나기')+ico('right',16),'btn primary')}
   </div>
   <small>${more?'여기서 마쳐도 가족 앨범에 남아요. 이어 가면 입학 뒤의 하교와 급식, 방학도 만나요.':'입학과 여덟 살의 두 편지가 가족 앨범에 남았어요.'}</small>
  </div>`
  app.innerHTML=`<div class="finale">
    <nav class="finishTop between"><div class="flex">${brand(s.turn)}<b>${h(particle(s.name,'와'))} ${h(s.parent)}</b></div><div class="flex">${btn('shelf',item('photo',21)+'가족 앨범','btn squeeze')}${ic('menu','menu','메뉴')}</div></nav>
    <div class="finishMain sheet">${card}${main}</div>
    <div class="finishBar">
    <div><h2>다시 돌아보면</h2><p class="small">${more?'한 손에 들어오던 날부터 첫 등교까지':'첫 사진부터 여덟 살까지'} · 기억을 눌러 그날의 답을 읽어 보세요.</p></div>
    <div class="flex wrap">${btn('book:album',item('photo',21)+'사진 펼치기','btn')}${btn('book:diary',item('pencil',21)+'생활 일기','btn')}</div>
    </div>${U.reunion(s,e)}${U.keepsakeRow(s,e)}${timeline(s,e)}
    ${!more&&s.studio?.art?`<section class="endExhibit">${U.posterView(s,s.studio.art,true)}</section>`:''}
    <section class="sheet paper stack finalDetails">
     <div class="between wrap"><h2>함께 넘긴 고비</h2><small>지킨 약속 ${e.kept}번 · 돌봄 시간표 ${s.meetings.length}번</small></div>
     ${join(s.arcs,r=>detail(r.title,date(s,r.start,true)+' – '+date(s,r.end,true),`<p><b>${h(r.outcome)}</b> · ${html(s,r.last)}</p>${join(r.decisions,d=>btn('recall:'+d.id,`<small>${date(s,d.d,true)}</small><b>${html(s,all[d.id].title)}</b>${ico('right',14)}`,'recordJump'))}`))}
     ${more?'':btn('pastEnd',ico('letter',18)+'첫 등교 때의 편지 다시 읽기','btn')}
    </section>
    <div class="finishBar endTail"><small>${h(jobs[s.job].name)} · ${h(homes[s.home].name)} · 가족 번호 ${s.seed}</small>
     <div class="flex wrap">${btn('files','저장함','btn')}${btn('home',ico('home',15)+'첫 화면','btn')}${more?btn('continue','만 8세까지 이어하기 '+ico('right',15),'btn primary'):btn('new','다시 시작 '+ico('right',15),'btn primary')}</div>
    </div>
   </div>`
 }
 function shelf(){
  const g=U.history
  const known=g.collect.filter(k=>endings.some(e=>e.key===k))
  let row=(z,i)=>{
   let s=Y.init(z)
   return btn('shelfRow:'+i,`${portrait(s,'kid',55,1,z.day)}<span class="grow"><small>${z.turn}회차 · ${h(s.name)} · ${z.win==='entry'?'첫 등교':'여덟 살'} · ${date(s,z.day,true)}</small><b>${h(z.title)}</b></span>${ico('right',19)}`,'settingItem archiveRow')
  }
  const endGrid=interests.map(f=>`<div class="collectionRow"><b>${item(menus[f][4],25)}${terrain[f]}</b>${join(endings.filter(e=>e.fav===f),e=>{
   const open=known.includes(e.key),icon=shelves[e.mode][1]
   const mask=open?e.title:shelves[e.mode][0]
   return btn('collect:'+e.key,(open?item(icon,29):ico('lock',20))+`<span>${h(mask)}</span>`,'collectTile '+(open?'opened':''),hint(open?mask:'아직 만나지 못한 장면 · '+mask))
  })}</div>`)
  U.dialog('가족 앨범',`<div class="stack">
   ${btn('playIndex',item('ribbon',30)+'우리 집 놀이 찾기'+ico('right',15),'btn block')}
   <div class="between"><h3>우리 집 편지함</h3><small>${g.turns.length}가족</small></div>
   ${g.turns.length?g.turns.map(row).reverse().join(''):U.empty('첫 등교를 마치면 여기에 아이가 쓴 편지와 해마다 고른 사진이 남아요.')}
   <div class="between"><h3>우리가 만난 마지막 장면</h3><b>${known.length} / ${endings.length}</b></div>
   <div class="endingCabinet">${endGrid.join('')}</div>
   ${noteBox('한 가족이 오래 즐긴 놀이와 자주 내린 결정이 만나는 자리예요. 닫힌 칸을 눌러 어떤 때 열리는지 살펴보세요.')}
   <p class="small">첫 등교까지 함께한 회차에서는 지금까지 본 이야기 ${number(g.met.length)}개를 기억해요. 새 가족은 아직 만나지 않은 일을 조금 더 자주 만나요. 이 기기에 최근 60가족의 편지를 남겨요.</p>
  </div>`,'wide')
 }
 function oldLetter(s,e,pictures=[],more=false,back=''){
  U.showEnd={s,e}
  U.dialog(e.heading,`<div class="stack archiveStory">
   ${endArtwork(s,e,true)}${finishTitle(s,e)}${envelope(s,e)}${U.onLetter(s,e,true)}${conversation(s,e)}
   <div class="between wrap">${btn('postcard',ico('dl')+'기념 엽서 받기','btn primary')}${more?btn('early:'+more,'첫 등교 때의 편지','btn'):''}</div>
   ${pictures.length?`<h3>해마다 고른 사진</h3><div class="photoGrid">${join(pictures,p=>{
    const row=all[p.id]
    return row?`<div class="photoTile">${stage(s,row,{small:true,d:p.d})}<b>${h(p.title)}</b><small>${date(s,p.d,true)}</small><p>${html(s,p.reply)}</p></div>`:''
   })}</div>`:''}
   ${U.archivePlays(s,e)}${U.reunion(s,e)}
   ${U.keepsakeRow(s,e,true)}<h3>오래 남은 기억</h3>
   ${timeline(s,e,true)}
  </div>`,'wide',back)
 }
 function readRow(i,early=false){
  const z=U.history.turns[i]
  if(!z?.end)return
  const s=Y.init(z),e=early?z.first:z.end
  s.stage=early?'entry':z.win
  s.d=early?s.entry:z.day;s.m=Y.monthNo(s)
  oldLetter(s,e,(z.pictures||[]).filter(p=>p.d<=s.d),z.win==='end'&&!early?String(i):false,early?'shelfRow:'+i:'shelf')
 }
 tap('shelf',shelf)
 tap('shelfRow',i=>readRow(i))
 tap('early',i=>readRow(i,true))
 tap('pastEnd',()=>{let s={...U.s,d:U.s.entry,stage:'entry'};oldLetter(s,s.firstEnd)})
 tap('collect',key=>{
  let open=U.history.collect.includes(key),e=endings.find(q=>q.key===key)
  if(!e)return
  let z=U.history.turns.findLast(r=>r.end?.key===key||r.first?.key===key)
  const row=z?U.history.turns.indexOf(z):-1
  U.dialog(open?e.title:'아직 접어 둔 편지',`<div class="stack"><div class="flex">${item(menus[e.fav][4],46)}<h3>${terrain[e.fav]} · ${shelves[e.mode][0]}</h3></div><p>${h(menus[e.fav][0])} 시간을 여러 번 고르고 ${h(shelves[e.mode][2])} 찾아오기 쉬워요.</p>${z?btn((z.end.key===key?'shelfRow:':'early:')+row,'편지 다시 읽기','btn primary'):''}${btn('shelf','전체 장면','btn')}</div>`,'','shelf')
 })
 tap('continue',()=>{
  if(!U.s||!Y.stepOn(U.s))return
  U.prefs.pause=false;U.prefs.auto='me';U.snd('start')
  U.advance()
 })
 tap('keepsake',()=>U.saveCard(U.s,U.s.stage==='entry'?U.s.firstEnd:U.s.fullEnd))
 tap('postcard',()=>U.showEnd&&U.saveCard(U.showEnd.s,U.showEnd.e))
 Object.assign(U,{ending,shelf,oldLetter})
})(globalThis.YugaUI,globalThis.Yuga);

/* 가족 엽서. 로컬 장면과 검증된 이름만 사용하고 업로드하지 않는다. */
((U,Y)=>{
 const {picture,h,item,button:btn,ico,tap,banner,join,headerRow,noteBox,detail}=U
 const {date,terrain,shelves,endings,menus,jobs,db}=Y
 const loadPhoto=async id=>{
  let img=new Image()
  img.src=picture('still-'+id)
  await img.decode()
  return img
 }
 async function saveCard(s,e){
  if(!e||U.exporting)return
  U.exporting=true
  const key=s.stage==='entry'?'stepout':'tripath'
  try{
   const [head,...memories]=await Promise.all([loadPhoto(key+(s.kid==='bomi'?'B':'')),...e.notes.map(n=>loadPhoto(n.still))])
   await document.fonts.ready
   const objects=(e.packed||[]).slice(0,3)
   const memory=e.evenings?.memory
   if(memory)objects.unshift({title:memory.title,icon:memory.icon,d:memory.day,selected:true})
   const strips=await Promise.all(objects.map(async v=>{
    const a=U.A['item-'+v.icon]
    if(!a)return null
    const img=new Image()
    img.src=picture('item-'+v.icon)
    await img.decode()
    return {a,img}
   }))
   const band=objects.length?305:0
   const c=document.createElement('canvas'),w=c.width=1440,H=c.height=2195+band
   const ctx=c.getContext('2d')
   const block=(x,y,width,height,r,col)=>{
    ctx.beginPath();ctx.roundRect(x,y,width,height,r)
    if(col){ctx.fillStyle=col;ctx.fill()}
   }
   const text=(str,x,y,size,family='Round',color='#452d20',max=w-180,weight=730)=>{
    ctx.font=weight+' '+size+'px '+family+',sans-serif'
    ctx.fillStyle=color
    ctx.fillText(str,x,y,max)
   }
   const wrap=(line,x,y,size,gap,width,n)=>{
    let lines
    do{
     ctx.font='580 '+size+'px Round,sans-serif'
     lines=[]
     for(const part of line.split('\n')){
      let row=''
      for(const word of part.split(' ')){
       const next=row?row+' '+word:word
       if(row&&ctx.measureText(next).width>width){lines.push(row);row=word}
       else row=next
      }
      lines.push(row)
     }
     if(lines.length<=n||size<=26)break
     size--
    }while(true)
    const step=Math.min(gap,Math.floor(gap*(n-1)/Math.max(1,lines.length-1)))
    lines.forEach((row,i)=>text(row,x,y+i*step,size,'Round','#51382e',width,580))
   }
   const photo=(image,x,y,width,height,r=18)=>{
    const crop=Math.max(width/image.naturalWidth,height/image.naturalHeight),ww=image.naturalWidth*crop,hh=image.naturalHeight*crop
    ctx.save()
    block(x,y,width,height,r);ctx.clip()
    ctx.drawImage(image,x+(width-ww)/2,y+(height-hh)/2,ww,hh)
    ctx.restore()
   }
   block(0,0,w,H,0,'#f9dfad')
   block(25,25,w-50,H-50,25,'#754a31')
   block(29,29,w-58,H-58,22,'#fff8e8')
   text('육아 '+s.turn+'회차',82,118,50,'Dot','#266548')
   text(e.heading+'   /   '+date(s,s.d,true),520,114,34,'Round','#80644a')
   photo(head,80,163,1280,641,24)
   block(138,776,170,46,5,'#f6cb7fdb')
   text(e.title,84,914,67,'Dot','#472a25',1258)
   text(e.salutation,84,987,38,'Round','#296442')
   wrap(e.letter,84,1048,36,46,1258,6)
   if(objects.length){
    block(76,1324,1288,268,16,'#f3e4bc')
    block(80,1328,1280,260,14,'#fff1cc')
    for(const [i,m] of objects.entries()){
     const q=strips[i]
     const width=1280/objects.length,center=80+(i+.5)*width,space=width-32
     if(m.selected)block(center-width/2+9,1337,width-18,242,14,'#d9ebca')
     if(q){
      const {a,img}=q,sw=img.naturalWidth/a.cols,sh=img.naturalHeight/a.rows
      ctx.drawImage(img,a.x*sw,a.y*sh,sw,sh,center-63,1348,126,126)
     }
     ctx.textAlign='center'
     text(m.title,center,1524,objects.length>3?29:32,'Dot',m.selected?'#276048':'#604524',space)
     text(date(s,m.d,true),center,1568,24,'Round',m.selected?'#37694a':'#845636',space,550)
     ctx.textAlign='left'
    }
   }
   for(let [i,n] of e.notes.entries()){
    let x=82+i%3*432,y=1365+band+Math.floor(i/3)*329
    block(x-3,y-3,414,229,21,'#d9b999')
    photo(memories[i],x,y,408,223)
    text(date(s,n.day,true),x,y+261,26,'Round','#776347',398,540)
    text(n.label,x,y+298,31,'Round','#492c24',402,800)
   }
   block(80,H-160,w-160,3,0,'#dfc4a1')
   text(terrain[e.fav]+'  ·  '+shelves[e.mode][0],84,H-82,35,'Dot','#347155',650)
   text(U.number(s.d+1)+'일    /    이야기 '+e.picks+'편    /    함께 웃은 순간 '+e.smiles+'번',763,H-82,30,'Round','#785839',585,590)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/png'))
   if(!blob)throw Error('canvas')
   U.download(blob,'육아'+s.turn+'회차-'+s.name+'-'+(s.stage==='entry'?'첫등교':'여덟살')+'.png')
   banner('우리 가족의 기념 엽서를 만들었어요.')
  }catch{
   U.download(e.title+'\n'+date(s,s.d,true)+'\n\n'+e.salutation+'\n'+e.letter+'\n\n'+e.reply+'\n\n'+e.notes.map(n=>date(s,n.day,true)+'   '+n.label+'\n'+n.text).join('\n\n'),'육아'+s.turn+'회차-편지.txt','text/plain;charset=utf-8')
   banner('이 브라우저에서는 그림 대신 편지로 저장했어요.',4200)
  }finally{U.exporting=false}
 }
 function info(k){
  const box=(i,title,text)=>`<div class="how"><span>${item(i,39)}</span><div><h4>${title}</h4><p>${text}</p></div></div>`
  const sources=`<div class="spread">${btn('book:health','육아 수첩','btn')}${btn('book:cases','육아 사례','btn')}${btn('book:sources','자료 목록','btn')}</div>`
  const about=`<div class="sceneBox aboutCover" role="img" aria-label="질주하는 아이를 바라보는 두 부모" style="${U.bg('title-maru')}"></div><h2>육아 1회차</h2>
    <p>2026년, 맞벌이 부부에게 아기가 태어났어요. 새벽 수유부터 어린이집 하원까지, 두 사람의 일과 아이의 하루를 함께 꾸려 보세요. 2033년 봄 입학식에서 마치거나 만 8세 9개월까지 더 지낼 수 있어요.</p>
    <p>먼저 손을 내미는 아이가 낯선 노랫소리엔 귀를 막기도 해요. 잠을 설치는 횟수와 말이 트이는 시기, 새로운 맛을 만나는 기분도 서로 다릅니다. 아이를 보고 오늘의 일정을 맞춰 보세요.</p>
    <div class="spread">${btn('info:play','게임 방법','btn primary')}${btn('info:research','조사 자료','btn')}</div>`
  const play=`${box('phone','연락이 오면 잠깐 멈춰요','무슨 일이 생겼는지 읽고 어떻게 할지 골라요. 미리 동료와 업무를 나눠 두면 어린이집에서 갑자기 전화가 왔을 때 바로 나설 수 있어요.')}
   ${box('clock','가벼운 일은 함께 나눠요','‘함께 키우기’로 시작하면 가벼운 일은 배우자가 맡아요. 다른 답을 고르고 싶으면 ‘직접 고르기’를 누르세요. ‘설정’에서 모든 결과를 읽고 넘기도록 바꿀 수도 있어요.')}
   ${box('calendar','저녁 일정을 정해요','‘함께 키우기’에서는 배우자가 3개월마다 저녁 일정을 짜요. 한 달에 한 번 ‘계획’에서 누가 쉴지, 아이와 뭘 할지 바꿀 수 있어요. 처음부터 직접 짜려면 설정에서 ‘사건에 집중’을 꺼 주세요.')}
   ${box('heart','기운은 두 사람 따로, 교감은 같이','밤새 아이를 돌보느라 한 사람이 지쳤다면 다른 사람이 저녁을 맡아 보세요. 가족의 얼굴을 누르면 요즘 뭐가 힘든지, 어떻게 쉬면 좋을지 볼 수 있어요.')}
   ${box('case','누가 언제 아이를 볼까요?','반차를 쓰면 연속 4시간까지, 근무 시간을 바꾸면 마지막 2시간을 맡을 수 있어요. 친척이나 돌보미에게 부탁하려면 미리 약속해 두세요. 여의찮으면 하루 무급 휴가를 쓸 수 있어요.')}
   ${box('rattle','아이와 기념일을 보내요','백일 사진을 찍고 돌상을 차려요. 아이의 작품을 모아 전시회도 열고 입학 전날엔 책가방을 같이 싸요.')}
   ${box('photo','우리 집 놀이를 준비해요','저녁 계획에서 ‘놀이 고르기’를 눌러 보세요. 미리 시간을 내면 그날 할 수 있는 놀이가 늘어요. 사진첩에서 ‘다음 편지에 담기’를 누르면 아이가 그날 이야기를 편지에 써 줘요.')}
   ${box('moon','갑자기 바빠졌다면','약속을 미뤘을 땐 가족 수첩에서 ‘미룬 약속 다시 잡기’를 눌러 보세요. 통장 잔액이 부족하면 그 주에는 돈이 들지 않는 놀이를 하고, 너무 지치면 바쁜 일정을 줄여요.')}
   ${box('letter','첫 등교 다음에는','첫 등교를 마치면 편지가 도착해요. 기념 엽서도 받고 만 8세까지 더 지내거나 새 가족으로 다른 일을 만날 수 있어요.')}
   ${detail('키보드와 저장','조작','<p>숫자 1~5로 답 고르기, 스페이스로 일시 정지, Enter로 다음, Esc로 메뉴, S로 저장함을 엽니다. 버튼은 Tab과 Enter로 조작해요. 이 게임은 서버로 기록을 전송하지 않아요. 기기나 브라우저를 바꾸려면 저장함에서 파일을 받으세요.</p>')}
   ${btn('info:research','건강과 돌봄 정보를 볼 때','btn')}`
  const research=`<p>대한민국에서 맞벌이 가정이 자주 맞닥뜨리는 문제를 시기별로 나눴어요. 검진과 접종 시기, 발달 자료, 돌봄과 일자리 제도, 보육 실태 조사 등 공개 자료 ${U.publicSources.length}건을 수첩에서 확인할 수 있어요.</p>
   ${noteBox('사람과 대화, 사건과 발생 빈도, 달력의 행사일, 돈과 휴가 조건은 게임을 위해 만든 설정입니다. 실제 발생 확률이나 의학적 판단으로 사용하지 마세요.')}
   <p>성향이 발달이나 건강 상태를 결정하지 않아요. 수첩은 확인할 시기를 알려 줍니다. 실제 기록을 바탕으로 검진기관·의료진, 해당 지역과 이용 연도의 공고에 확인하세요.</p>
   ${sources}`
  const credits=`<h3>육아 1회차 · 맞벌이 가족 이야기</h3>
   <p>한국의 출산과 보육, 입학 자료에서 시기와 갈등을 조사했습니다. 선택지와 가족 대화, 그림, 게임 규칙과 소리는 이 작품을 위해 만들었습니다. 사건은 창작한 복합 사례입니다.</p>
   <p>원화는 생성형 이미지 도구로 만든 뒤 장면, 인물과 소품으로 나누어 배치했습니다. 배경 음악과 효과음은 브라우저에서 재생하는 오리지널 곡과 합성음입니다.</p>
   <p>기획 참고 · play-land의 학부모 1회차, 0de16ba8. 이 작품은 별도로 실행됩니다.</p>
   <p>서체 · 갈무리11 Bold 이민서, Pretendard Variable 길형진. SIL Open Font License 1.1.</p>
   ${join(Object.entries(globalThis.YugaLicenses||{}),([font,license])=>detail(font,'서체 사용 허가',`<pre class="licenses">${h(license)}</pre>`))}
   <div class="spread">${btn('info:research','조사 자료','btn')}${btn('info:about','게임 소개','btn')}</div>`
  const blocks={play:['게임 방법',play],credits:['만든 이야기',credits],research:['조사 자료',research],about:['게임 소개',about]}
  if(!Object.hasOwn(blocks,k))return
  U.dialog(blocks[k][0],'<div class="stack">'+blocks[k][1]+'</div>',k==='play'?'wide':'')
 }
 tap('info',info)
 Object.assign(U,{saveCard,info})
})(globalThis.YugaUI,globalThis.Yuga);
