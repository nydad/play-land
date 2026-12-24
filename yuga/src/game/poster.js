/* 포스터 조작과 앨범. 저장되는 좌표는 화면의 크기와 무관한 종이의 좌표다. */
'use strict';
((U,Y)=>{
 const {A,$,app,item,ico,h,join,button:btn,hint,pressed,disable,tap,banner}=U
 const {works,artObjects,artActive,paperSize,paperColors,validPins,presetPins,cap,hintArt,artMatch}=Y
 const colors=[['#fff6d8','#d1b47f','#ce6b3c'],['#e1f3cf','#9ebc84','#316548'],['#dceef1','#95b7c5','#335c78'],['#ffded1','#dea08b','#b94933']]
 const tint=i=>'--folio:'+colors[i][0]+';--pinDot:'+colors[i][1]+';--swatch:'+colors[i][2]
 const copy=v=>[v[0],v[1].map(q=>[...q])]
 const css=q=>'--x:'+q[1]/10+'%;--y:'+q[2]/5.5+'%;--size:'+paperSize[q[3]]/10+'%;--lean:'+q[4]*11+'deg'
 const limit=q=>{
  const m=paperSize[q[3]]/2
  q[1]=cap(Math.round(q[1]),m,1000-m);q[2]=cap(Math.round(q[2]),m,550-m)
  return q
 }
 const info=(s,k)=>artObjects(s).find(r=>r.id===k)
 const selected=t=>t.sheet[1].find(q=>q[0]===t.pick)
 const editor=()=>U.s?.prompt?.key==='exhibit'&&U.play?.key==='exhibit'&&!U.pop.open&&U.play.sheet?U.play:null
 function pinSheet(s,v,t){
  const [c,labels]=v
  const dots=join(labels,q=>{
   if(!t)return `<span class="studioPin" style="${css(q)}">${item(q[0],'100%')}</span>`
   const active=q[0]===t.pick,k=info(s,q[0])
   return `<button type="button" class="studioPin" data-pin="${q[0]}" style="${css(q)}" ${pressed(active)} ${hint(k.title+' · 선택하고 방향키로 옮기기')}>${item(q[0],'100%')}</button>`
  })
  return `<div class="exhibitPaper" style="${tint(c)}" role="group" aria-label="${h(works[s.studio.key][0])} 포스터">${dots}${t&&!labels.length?'<span class="blankSheet">아래에서 그림을 골라 봐요.</span>':''}</div>`
 }
 function posterView(s,v,tools=false){
  const first=info(s,v[1][0][0]),title=works[s.studio.key][0]
  return `<section class="finishedPiece">
   <div class="between"><b>${h(title)}</b><span class="small">${h(s.name)} · ${Y.date(s,s.chosen.showcase.d,true)}</span></div>
   ${pinSheet(s,v)}
   ${tools?`<div class="between wrap"><span>${h(first.line)}</span>${btn('savePoster',ico('dl',16)+'그림 받기','btn')}</div>`:''}
  </section>`
 }
 function exhibit(s,t,p){
  if(!t.sheet){
   const pieces=artObjects(s)
   t.sheet=p.draft?copy(p.draft):[Math.floor(Y.draw(s,'poster')*4),[[pieces[0].id,500,275,3,-1]]]
   t.pick=t.sheet[1].at(-1)?.[0]||''
   t.undo=[]
  }
  const [c,pins]=t.sheet,full=pins.length>=8,items=artObjects(s),q=selected(t),k=q&&info(s,t.pick)
  const control=(id,title,label=title,off=false)=>btn('pinEdit:'+id,label,'btn pinTool',hint(title)+disable(!q||off))
  return `<div class="gameBody albumComposer">
   <div class="between"><span class="grow"><h3>${h(works[s.studio.key][0])}</h3><small>그림을 2~8개 붙이고 끌어서 옮겨요.</small></span><span class="stick leaf" aria-live="polite">${pins.length} / 8</span></div>
   <div class="artDesk">
    ${pinSheet(s,t.sheet,t)}
    <div class="artTools">
     <div class="paperSwatches">${join(paperColors,(title,i)=>btn('paperKind:'+i,'<i></i>','swatch',hint(title+' 종이')+pressed(c===i)+' style="'+tint(i)+'"'))}</div>
     <div class="pinTools">
      ${control('larger','키우기',ico('plus',17)+'<span>크게</span>',q?.[3]===3)}
      ${control('smaller','줄이기','−<span>작게</span>',q?.[3]===0)}
      ${control('turn','한 칸씩 돌리기',ico('loop',17)+'<span>회전</span>')}
      ${control('remove','고른 그림 떼기',ico('x',17)+'<span>떼기</span>')}
     </div>
     ${btn('pinUndo',ico('left',14)+'되돌리기','bare undoArt',disable(!t.undo.length))}
    </div>
   </div>
   <div class="artCaption" aria-live="polite">${k?`<b>${h(k.title)}</b> ${h(k.line)}`:'그림을 골라서 빈 곳을 누르거나 방향키로 움직여요.'}</div>
   <div class="pinTray" style="--pin-count:${items.length}">${join(items,o=>{
    const ix=pins.findIndex(x=>x[0]===o.id)
    const chosen=ix>=0
    return btn('insertPin:'+o.id,item(o.id,'100%')+(o.bakery?`<span class="bakeryPin">${ico('heart',14)}</span>`:'')+(chosen?`<em>${ix+1}</em>`:''),'trayIcon '+(chosen?'pinned':'')+(o.id===t.pick?' focusPin':''),hint((o.bakery?'다섯 살 때 본 그림책 · ':'')+o.title+(chosen?' 선택':' 붙이기'))+pressed(chosen))
   })}</div>
   <div class="between">
    ${btn('tidyPins',ico('star',15)+'자동 배치','bare')}
    <span class="artNum">${full?'가득 붙였어요':pins.length>1?'앨범에도 남아요':'한 장 더 붙여 봐요'}</span>
    ${btn('publishPins',item('chest',23)+'전시하기','btn primary',disable(!validPins(s,t.sheet)))}
   </div>
  </div>`
 }
 function saveOld(t,before=t.sheet){
  t.undo.push(copy(before));if(t.undo.length>40)t.undo.shift()
 }
 function refreshArt(t,focus=''){
  if(editor()!==t)return
  U.s.prompt.draft=copy(t.sheet)
  const el=document.activeElement,key=el?.closest('.albumComposer')?.querySelector(':focus')?.dataset?.act
  U.redrawGame()
  if(focus)$(`[data-pin="${focus}"]`)?.focus({preventScroll:true})
  else if(key&&/^([A-Za-z0-9]+:?[A-Za-z0-9]*)$/.test(key))$(`[data-act="${key}"]`)?.focus({preventScroll:true})
  U.persist()
 }
 function nextSlot(a){
  const open=presetPins.find(e=>a.every(q=>Math.hypot(q[1]-e[0],q[2]-e[1])>128))
  return open||presetPins[a.length]
 }
 tap('insertPin',id=>{
  const t=editor(),s=U.s
  if(!t||!info(s,id))return
  const a=t.sheet[1]
  if(!a.some(q=>q[0]===id)){
   if(a.length>=8)return banner('먼저 붙인 그림을 골라 하나 떼어 주세요.')
   saveOld(t)
   a.push(limit([id,...nextSlot(a)]))
   U.snd('plan')
  }
  t.pick=id;refreshArt(t)
 })
 tap('paperKind',i=>{
  const t=editor()
  if(!t||!colors[i]||t.sheet[0]===+i)return
  saveOld(t);t.sheet[0]=+i;refreshArt(t)
 })
 tap('pinEdit',act=>{
  const t=editor(),q=t&&selected(t)
  if(!q)return
  saveOld(t)
  if(act==='larger')q[3]=Math.min(3,q[3]+1)
  if(act==='smaller')q[3]=Math.max(0,q[3]-1)
  if(act==='turn')q[4]=q[4]===2?-2:q[4]+1
  if(act==='remove'){const a=t.sheet[1];a.splice(a.indexOf(q),1);t.pick=a.at(-1)?.[0]||''}
  limit(q);refreshArt(t)
 })
 tap('pinUndo',()=>{
  const t=editor()
  if(!t?.undo.length)return
  t.sheet=t.undo.pop();t.pick=t.sheet[1].at(-1)?.[0]||''
  refreshArt(t)
 })
 tap('tidyPins',()=>{
  const t=editor()
  if(!t)return
  saveOld(t)
  if(t.sheet[1].length<2)t.sheet[1]=Y.autoPins(U.s)[1]
  else{
   const n=t.sheet[1].length,cols=Math.ceil(n/(n<4?1:2)),size=n===2?3:n<7?2:1
   t.sheet[1]=t.sheet[1].map(([id],i)=>{
    const row=i<cols?0:1,k=row?n-cols:cols
    return limit([id,(i%cols+.5)*1000/k,n<4?275:row?404:145,size,i%2?-1:1])
   })
  }
  t.pick=t.sheet[1][0][0]
  refreshArt(t)
 })
 tap('publishPins',()=>{
  const t=editor()
  if(!t||!validPins(U.s,t.sheet))return
  U.take({kind:'game',value:copy(t.sheet)},'me')
 })
 let drag=null
 app.addEventListener('pointerdown',e=>{
  const t=editor(),b=e.target.closest('.albumComposer [data-pin]')
  if(!t||!b||!e.isPrimary||e.button!==0)return
  const board=b.parentElement.getBoundingClientRect(),id=b.dataset.pin
  t.pick=id
  const q=selected(t)
  if(!q)return
  drag={t,id,q,b,board,before:copy(t.sheet),x:q[1],y:q[2],px:e.clientX,py:e.clientY,p:e.pointerId}
  b.setPointerCapture(e.pointerId)
  for(let k of b.parentElement.querySelectorAll('[data-pin]'))k.setAttribute('aria-pressed',k===b?'true':'false')
  b.classList.add('dragging')
 })
 app.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.p||!drag.b.isConnected)return
  const {b,q,x,y,px,py,board}=drag
  q[1]=x+(e.clientX-px)*1000/board.width
  q[2]=y+(e.clientY-py)*550/board.height
  limit(q);b.style.cssText=css(q)
 })
 function release(e){
  if(!drag||e.pointerId!==drag.p)return
  const {t,q,b,before,x,y}=drag;drag=null
  if(editor()!==t)return
  b.classList.remove('dragging')
  if(e.type==='pointercancel')t.sheet=before
  else if(x!==q[1]||y!==q[2])saveOld(t,before)
  refreshArt(t,t.pick)
 }
 document.addEventListener('pointerup',release)
 document.addEventListener('pointercancel',release)
 app.addEventListener('click',e=>{
  const t=editor(),board=e.target.closest('.albumComposer .exhibitPaper')
  if(!t||!board)return
  const pin=e.target.closest('[data-pin]')
  if(pin){t.pick=pin.dataset.pin;refreshArt(t,t.pick);return}
  const q=selected(t);if(!q)return
  const r=board.getBoundingClientRect()
  saveOld(t)
  q[1]=(e.clientX-r.left)*1000/r.width;q[2]=(e.clientY-r.top)*550/r.height
  limit(q);refreshArt(t,t.pick)
 })
 app.addEventListener('keydown',e=>{
  const t=editor(),id=e.target.closest('[data-pin]')?.dataset.pin
  if(!t||!id||e.ctrlKey||e.altKey||e.metaKey)return
  const way=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
  if(!way&&!['Backspace','Delete'].includes(e.key))return
  t.pick=id;e.preventDefault()
  if(!way){U.actions.pinEdit('remove');return}
  const q=selected(t)
  if(!e.repeat)saveOld(t)
  q[1]+=way[0]*(e.shiftKey?48:10);q[2]+=way[1]*(e.shiftKey?48:10)
  limit(q);refreshArt(t,id)
 })
 function exhibitProgress(s,z=Y.summarize(s),short=false){
  const t=artActive(s)
  if(!t)return ''
  const good=artMatch(t.key,t.way,z)
  return `<span class="exhibitHint ${good?'met':'todo'}">${good?'✓':'○'} ${h(hintArt(t.key,t.way))}${short?'':' · '+(good?'이번 주 한 장':'계획에서 바꿔요')}</span>`
 }
 function artStrip(s){
  const a=artActive(s)
  if(!a)return ''
  return btn('book:family',item(Y.stampCode(a.key,a.pieces.at(-1)??0),36)+`<span class="grow"><small>전시회 · ${8-a.weeks}주 남음</small>${exhibitProgress(s,Y.summarize(s),true)}</span><span class="daysLeft">${a.pieces.length}점</span>`,'forecastLine')
 }
 function studioInfo(s){
  const t=s.studio
  if(!t)return ''
  const title=works[t.key][0],img=t.art?posterView(s,t.art,true):''
  const items=artObjects(s).slice(0,t.pieces.length)
  return `<section class="studioCard"><h3 class="flex">${item('chest',27)}작은 전시회 · ${t.pieces.length}점</h3>
   ${img||`<b>${h(title)}</b>`}
   <div class="pinRow">${join(Array.from({length:8}),(_,i)=>{
    const row=t.log[i],q=row?.met?items[row.index]:null
    return `<span class="pinRowItem" ${hint((i+1)+'번째 주 · '+(q?.title||(row?'다른 일을 했어요':'준비 중')))}>${q?item(q.id,'100%'):row?'·':i+1}</span>`
   })}</div>
   ${!t.done?`<p class="small">8주 동안 매주 작품을 하나씩 모아 보세요. 4점 이상 모으면 전시회 날 다른 이야기를 볼 수 있어요. 못 모은 자리에도 우리 집 물건을 놓을 수 있어요.</p>${exhibitProgress(s)}${artActive(s)?btn('plan','일주일 저녁 열기','btn block'):''}`:''}
   ${items.length?`<details><summary>그림과 아이가 남긴 말</summary>${join(items,i=>`<div class="flex">${item(i.id,41)}<p><b>${h(i.title)}</b><br>${h(i.line)}</p></div>`)}</details>`:''}
  </section>`
 }
 Object.assign(U,{exhibit,exhibitProgress,studioInfo,artStrip,posterView,paperStyles:colors})
})(globalThis.YugaUI,globalThis.Yuga);

;((U,Y)=>{
 const {A,paperStyles,asset}=U
 // Same frame coordinates as the sticker editor. No external images are read.
 async function posterPng(s,v=s.studio?.art){
  if(!Y.validPins(s,v))throw Error('전시회에 붙인 그림을 확인해 주세요.')
  const imgs=new Map()
  function load(id){
   const z=A['item-'+id]
   if(imgs.has(z.file))return imgs.get(z.file)
   const img=new Image()
   img.src=asset(z.file)
   const ready=img.decode().then(()=>img)
   imgs.set(z.file,ready);return ready
  }
  const [paper,pins]=v
  const layers=await Promise.all(pins.map(async pin=>({pin,src:await load(pin[0]),a:A['item-'+pin[0]]})))
  const c=document.createElement('canvas')
  c.width=1664;c.height=1264
  const g=c.getContext('2d')
  g.scale(1.5,1.5)
  const w=c.width/1.5,H=c.height/1.5
  const [fill,dots,swatch]=paperStyles[paper]
  const ink='#45313b'
  const box=(x,y,W,h,color)=>{g.fillStyle=color;g.fillRect(x,y,W,h)}
  const text=(str,x,y,n,max,color=ink,family='Dot',align='left')=>{
   g.font='700 '+n+'px '+family+',Gal,sans-serif'
   g.fillStyle=color;g.textAlign=align
   g.fillText(str,x,y,max)
  }
  await document.fonts.ready
  box(0,0,w,H,swatch)
  for(let x=0;x<w+H;x+=13){
   g.strokeStyle='#ffe3ad2e';g.lineWidth=2
   g.beginPath();g.moveTo(x,0);g.lineTo(x-H,H);g.stroke()
  }
  box(19,19,w-38,H-38,ink);box(23,23,w-46,H-46,'#fff7df')
  box(30,30,w-60,H-60,dots);box(32,32,w-64,H-64,'#fff9e8')
  text('우리 집 전시회',58,76,24,400,swatch)
  text(Y.date(s,s.chosen.showcase.d,true),1052,76,22,335,swatch,'Gal','right')
  text(Y.works[s.studio.key][0],56,129,43,740)
  text('작가  '+s.name,1052,129,28,245,ink,'Dot','right')
  g.save()
  g.translate((w-1000)/2,160)
  box(-4,-4,1008,558,ink)
  g.beginPath();g.rect(0,0,1000,550);g.clip()
  box(0,0,1000,550,fill)
  for(let x=9;x<1000;x+=22)for(let y=10;y<550;y+=22)box(x,y,2,2,dots)
  for(let {a,src,pin:[,x,y,k,r]} of layers){
   const size=Y.paperSize[k],sw=src.naturalWidth/a.cols,sh=src.naturalHeight/a.rows
   g.save();g.translate(x,y);g.rotate(r*11*Math.PI/180)
   g.shadowOffsetY=4;g.shadowColor='#78492544';g.shadowBlur=1
   g.drawImage(src,sw*a.x,sh*a.y,sw,sh,-size/2,-size/2,size,size);g.restore()
  }
  g.restore()
  const first=Y.artObjects(s).find(i=>i.id===pins[0][0])
  text(first.line,55,772,27,777,ink,'Gal')
  text('육아 '+s.turn+'회차',1053,772,23,209,swatch,'Dot','right')
  return new Promise((yes,no)=>c.toBlob(blob=>blob?yes(blob):no(Error('PNG')),'image/png'))
 }
 U.tap('savePoster',async()=>{
  const s=U.s
  if(!s.studio?.art||U.exporting)return
  U.exporting=true
  try{
   const b=await posterPng(s)
   U.download(b,'육아'+s.turn+'회차-'+s.name+'-전시회.png')
   U.banner('우리 집 전시회 그림을 만들었어요.')
  }catch(e){U.banner('그림을 받지 못했어요. 앨범에서 다시 시도해 주세요.')}
  finally{U.exporting=false}
 })
 Object.assign(U,{posterPng})
})(globalThis.YugaUI,globalThis.Yuga);
