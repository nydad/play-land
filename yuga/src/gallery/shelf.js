'use strict';
(()=>{
 const $=s=>document.querySelector(s), at=k=>document.getElementById(k)
 const names=globalThis.YugaArt,{rows,motion}=globalThis.Drawings
 const bank=at('bank'),raw=bank?JSON.parse(bank.textContent):null,files={},images={}
 bank?.remove()
 function url(file){
  if(!raw)return '../game/art/'+file
  if(files[file])return files[file]
  const data=Uint8Array.from(atob(raw[file]),ch=>ch.charCodeAt(0))
  files[file]=URL.createObjectURL(new Blob([data],{type:file.endsWith('png')?'image/png':'image/webp'}))
  delete raw[file]
  return files[file]
 }
 function load(file){
  if(!images[file])images[file]=new Promise((res,rej)=>{
   const im=new Image()
   im.onload=()=>res(im);im.onerror=()=>rej(Error(file));im.src=url(file)
  })
  return images[file]
 }
 const categories={actor:'아이 동작',cast:'인물화',face:'표정',person:'가족·이웃',item:'소품',place:'장소',still:'기념 장면',cover:'표지',motion:'움직임',all:'전체'}
 for(const m of motion)m.rows.forEach((name,k)=>{
  let id=m.id+'-'+name
  rows.push({id,title:m.name,actor:name,actorKo:k?'마루':'봄이',age:({rest:'신생아',sit:'영아',step:'걸음마',play:'유아',school:'취학'})[m.key],group:'이어지는 동작',kind:'motion',ms:m.loopMs})
  names[id]={file:m.file,cols:m.columns,rows:m.rows.length,x:0,y:k,height:40}
 })
 const dict=Object.fromEntries(rows.map(r=>[r.id,r]))
 const namesOf={bomi:'봄이',maru:'마루'}
 const child=r=>r.id.includes('bomi')?'bomi':r.id.includes('maru')?'maru':''
 const name=r=>child(r)&&!r.title.includes(namesOf[child(r)])?namesOf[child(r)]+' · '+r.title:r.title
 const outdoor=r=>['place','still','cover'].includes(r.kind)
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 function display(id){
  const r=dict[id],a=names[id],x=a.x||0,y=a.y||0,C=a.cols||1,R=a.rows||1
  const pos=(n,N)=>N>1?n/(N-1)*100:0
  const bg=C>1?'background-size:'+C*100+'% '+R*100+'%;background-position:'+pos(x,C)+'% '+pos(y,R)+'%;':''
  return '<span aria-hidden="true" class="art '+(outdoor(r)?'land':r.ms?'loop':'')+'" style="background-image:url('+url(a.file)+');'+bg+(r.ms?'--ms:'+r.ms+'ms;':'')+'"></span>'
 }
 let note
 function announce(text){
  clearTimeout(note);at('notice').textContent=text
  note=setTimeout(()=>{at('notice').textContent=''},3100)
 }
 function download(c,title){
  c.toBlob(b=>{
   if(!b){announce('그림을 저장할 수 없어요.');return}
   const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=title+'.png'
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
 }
 const shots=[
  ['벚꽃길에서','place-blossom','집에 오는 길에 꽃이 한가득 피었다.',['bomi-greet',.50,.97,.81],['item-flower',.18,.94,.24]],
  ['첫 책가방','place-gate','오늘부터 교문 앞에서 한 번 더 인사한다.',['person-mom0',.33,.99,.95],['maru-school',.63,.99,.71]],
  ['태어난 지 백 일','place-party','태어난 날부터 세어 오늘이 꼭 백 일째.',['bomi-hundred',.49,1.03,.93],['item-cake',.18,.95,.28],['item-heart',.78,.33,.20]],
  ['달리기 좋은 오후','place-green','준비, 출발. 그림자는 뒤에 두고 뛰었다.',['person-buddy0',.23,.90,.56],['maru-run',.57,.99,.77],['item-ball',.85,.90,.21]],
  ['오늘은 할머니','place-nursery','할머니 손을 잡기 전에, 장화부터 내 힘으로.',['person-town1',.32,.99,.92],['bomi-boots',.65,1,.66]],
  ['우리 집 이야기','place-living','각자 다른 책을 읽다가 한 장씩 바꿔 읽는다.',['person-dad6',.36,1,.94],['maru-book',.68,1,.71]]
 ]
 let preset=0,parts=[],select=0,bg='',frame=true,serial=0
 const shot=at('shot'),ctx=shot.getContext('2d')
 let drag=null
 const rect=()=>frame?[25,25,1390,742]:[0,0,1440,900]
 const coords=p=>{
  const [x,y,w,h]=rect(),size=p[3]*h
  return [x+p[1]*w-size/2,y+p[2]*h-size,size]
 }
 function title(g,t){
  let n=42
  const label=t.trim()||'육아 1회차'
  g.font=n+'px Dot,Body'
  while(g.measureText(label).width>1280&&n>21){n--;g.font=n+'px Dot,Body'}
  g.fillStyle='#473440';g.textAlign='center';g.textBaseline='middle'
  g.fillText(label,720,830,1335)
 }
 function border(g){
  g.fillStyle='#fff9df';g.fillRect(0,0,1440,900)
  g.fillStyle='#d39351';g.fillRect(22,22,1396,748)
 }
 function piece(g,im,id,x,y,sz,flip){
  const r=names[id]
  const sw=im.width/r.cols,sh=im.height/r.rows
  g.save();g.translate(x+(flip?sz:0),y)
  if(flip)g.scale(-1,1)
  if(!['face','item','cast'].includes(dict[id].kind)){
   g.fillStyle='rgba(59,37,37,.15)'
   g.beginPath();g.ellipse(sz*.5,sz*(1-(r.base||.04)),sz*(r.w||.7)*.43,sz*.032,0,0,Math.PI*2);g.fill()
  }
  g.drawImage(im,r.x*sw,r.y*sh,sw,sh,0,0,sz,sz)
  g.restore()
 }
 async function draw(){
  const id=++serial
  const [image,...actors]=await Promise.all([bg,...parts.map(r=>r[0])].map(k=>load(names[k].file)))
  if(id!==serial)return
  const [x,y,w,h]=rect()
  ctx.save()
  ctx.imageSmoothingEnabled=false
  if(frame)border(ctx)
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
  const scale=Math.max(w/image.width,h/image.height),cw=image.width*scale,ch=image.height*scale
  ctx.drawImage(image,x+(w-cw)/2,y+(h-ch)/2,cw,ch)
  parts.forEach((p,i)=>piece(ctx,actors[i],p[0],...coords(p),p[4]))
  ctx.restore()
  if(frame)title(ctx,at('caption').value)
 }
 function current(){
  const p=parts[select]
  at('active').textContent=p?name(dict[p[0]]):'배경 · '+dict[bg].title
  for(let id of ['scale','erase','front','mirror'])at(id).disabled=!p
  if(p){at('scale').value=Math.round(p[3]*100);at('front').disabled=select===parts.length-1}
  at('loaded').textContent=parts.length+' / 5장'
  at('strip').innerHTML=parts.map((p,i)=>'<button data-part="'+i+'" aria-label="'+esc(name(dict[p[0]]))+'" aria-pressed="'+(select===i)+'">'+display(p[0])+'</button>').join('')+(parts.length<5?'<button id="add">＋ 추가</button>':'')
  if(at('add'))at('add').onclick=()=>$('.drawer').scrollIntoView()
  $('[id=toggleFrame]').setAttribute('aria-pressed',frame)
  at('toggleFrame').textContent='테두리 '+(frame?'켬':'끔')
  at('caption').disabled=!frame
  draw()
 }
 function reset(i){
  preset=(i+shots.length)%shots.length
  let [t,place,cap,...layers]=shots[preset]
  parts=layers.map(p=>p.slice());select=0;bg=place
  at('presetName').textContent=(preset+1)+' / '+shots.length+'　'+t
  at('caption').value=cap;current()
 }
 at('prev').onclick=()=>reset(preset-1)
 at('next').onclick=()=>reset(preset+1)
 at('reset').onclick=()=>reset(preset)
 at('strip').onclick=e=>{const b=e.target.closest('[data-part]');if(b){select=+b.dataset.part;current()}}
 at('caption').oninput=draw
 at('scale').oninput=e=>{parts[select][3]=+e.target.value*.01;draw()}
 at('mirror').onclick=()=>{parts[select][4]=!parts[select][4];draw()}
 at('front').onclick=()=>{parts.push(parts.splice(select,1)[0]);select=parts.length-1;current()}
 at('erase').onclick=()=>{parts.splice(select,1);select=Math.min(select,parts.length-1);current()}
 at('toggleFrame').onclick=()=>{frame=!frame;current()}
 at('export').onclick=async()=>{await document.fonts.ready;await draw();download(shot,'육아1회차-우리집사진');announce('가족사진을 PNG로 저장해요.')}
 const xy=e=>{const r=shot.getBoundingClientRect();return [(e.clientX-r.left)/r.width*1440,(e.clientY-r.top)/r.height*900]}
 shot.onpointerdown=e=>{
  const [x,y]=xy(e)
  for(let i=parts.length-1;i>=0;i--){
   const q=parts[i],[a,b,n]=coords(q),art=names[q[0]],pad=n*(1-(art.w||.92))*.5*.81
   if(x<a+pad||x>a+n-pad||y<b+n*(1-(art.h||.9))*.3||y>b+n)continue
   select=i;drag={i,x,y,ox:q[1],oy:q[2]};shot.setPointerCapture(e.pointerId);current();break
  }
 }
 shot.onpointermove=e=>{
  if(!drag)return
  const [, ,w,h]=rect(),[x,y]=xy(e)
  parts[drag.i][1]=clamp(drag.ox+(x-drag.x)/w,.01,.99)
  parts[drag.i][2]=clamp(drag.oy+(y-drag.y)/h,.035+parts[drag.i][3]*.24,1+parts[drag.i][3]*.50)
  draw()
 }
 shot.onpointerup=shot.onpointercancel=shot.onlostpointercapture=()=>{drag=null}
 shot.tabIndex=0
 shot.onkeydown=e=>{
  const p=parts[select]
  if(!p||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  p[1]=clamp(p[1]+(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*.02,.01,.99)
  p[2]=clamp(p[2]+(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*.03,.15,1.3);draw()
 }
 const box=at('box'),inside=at('inside')
 let kind='actor',limit=30,found=[],chosen=-1
 const ages=['신생아','백일','200일','300일','첫돌','영아','걸음마','유아','취학','보호자','주변 사람','공통']
 at('age').innerHTML+=ages.map(k=>'<option>'+k+'</option>').join('')
 at('nav').innerHTML=Object.entries(categories).map(([key,text])=>'<button data-kind="'+key+'">'+text+'</button>').join('')
 at('total').textContent=(rows.length-10)+'장　＋　움직임 10가지'
 function filter(again=false){
  const age=at('age').value,who=at('who').value,query=at('q').value.trim().toLowerCase().split(/\s+/)
  found=rows.filter(r=>(kind==='all'||r.kind===kind)&&(!who||child(r)===who)&&(!age||r.age.includes(age))&&query.every(w=>[r.title,r.group,r.actorKo,r.id,r.age,categories[r.kind]].join(' ').toLowerCase().includes(w)))
  if(kind==='actor')found.sort((a,b)=>ages.indexOf(a.age)-ages.indexOf(b.age)||a.key.localeCompare(b.key))
  for(let b of at('nav').children)b.setAttribute('aria-pressed',b.dataset.kind===kind)
  at('matches').textContent=found.length.toLocaleString('ko-KR')+'개'
  at('tip').textContent=kind==='motion'?'그림을 열면 여덟 칸으로 이어지는 한 줄짜리 동작 시트를 받을 수 있어요.':'그림을 누르면 크게 볼 수 있어요. 선택한 그림은 위 사진에 배치하거나 PNG로 받을 수 있어요.'
  at('tiles').classList.toggle('wide',['place','still','cover'].includes(kind))
  if(!again)limit=30
  at('tiles').innerHTML=found.slice(0,limit).map((r,i)=>'<button data-index="'+i+'" class="tile" data-kind="'+r.kind+'" title="'+esc(r.id)+'"><span class="mini '+(outdoor(r)?'land':'')+'">'+display(r.id)+'</span><small>'+esc(r.age==='공통'?r.group:r.age+' · '+r.group)+'</small><strong>'+esc(name(r))+'</strong></button>').join('')
  at('empty').hidden=!!found.length;at('more').hidden=limit>=found.length
  at('more').textContent='그림 더 보기　'+Math.min(limit,found.length)+' / '+found.length
 }
 function clear(type='all'){
  kind=type;at('age').value=at('who').value=at('q').value=''
  filter()
 }
 at('clear').onclick=()=>clear()
 at('more').onclick=()=>{limit+=30;filter(true)}
 at('age').onchange=at('who').onchange=()=>filter()
 at('q').oninput=()=>{if(at('q').value){kind='all';at('age').value=at('who').value=''}filter()}
 at('nav').onclick=e=>{const b=e.target.closest('button');if(b)clear(b.dataset.kind)}
 function modal(html){
  inside.innerHTML=html
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 async function saveDrawing(r){
  const a=names[r.id],im=await load(a.file)
  const w=im.width/(a.cols||1),h=im.height/(a.rows||1),width=r.ms?im.width:w
  const c=canvas(width,h)
  c.getContext('2d').drawImage(im,(a.x||0)*w,(a.y||0)*h,width,h,0,0,width,h)
  download(c,r.id)
 }
 function add(r){
  if(outdoor(r))bg=r.id
  else{
   if(parts.length>=5){announce('기존 그림을 한 장 빼면 더 붙일 수 있어요.');return}
   const size=({item:.21,person:.75,cast:.54,face:.32,motion:.32})[r.kind]||.8
   const col=[.5,.74,.29,.68,.22][parts.length]
   parts.push([r.id,col,.97,size]);select=parts.length-1
  }
  current();at('studio').scrollIntoView()
  announce(outdoor(r)?'사진 배경을 바꿨어요.':'사진 위에서 그림을 원하는 곳으로 옮기세요.')
 }
 function examine(i){
  if(!found.length)return
  chosen=(i+found.length)%found.length
  const r=found[chosen],a=names[r.id],full=outdoor(r)
  modal(`<h2>${esc(name(r))}</h2>
   <p>${esc(categories[r.kind])}　·　${esc(r.group)}　·　${chosen+1} / ${found.length}</p>
   <figure class="bigPreview">${display(r.id)}
    <button id="stepPrev" aria-label="앞 그림">◀</button>
    <button id="stepNext" aria-label="다음 그림">▶</button>
   </figure>
   <div class="idline"><code>${esc(r.id)}</code><span id="grade"></span></div>
   <div class="exports"><button id="sheet">${r.ms?'동작 시트':'그림'} 저장 ↓</button><button class="gold" id="put">${full?'배경으로 쓰기':r.ms?'첫 동작을 붙이기':'사진에 붙이기'}</button></div>`)
  load(a.file).then(im=>{
   if(at('grade')&&found[chosen]===r)at('grade').textContent=r.ms?'48 × 48 px · 8칸 · '+r.ms/1000+'초':(im.width/(a.cols||1))+' × '+(im.height/(a.rows||1))+' px · 게임용'
  })
  at('stepPrev').onclick=()=>examine(chosen-1);at('stepNext').onclick=()=>examine(chosen+1)
  at('sheet').onclick=()=>saveDrawing(r)
  at('put').onclick=()=>{box.close();add(r)}
 }
 at('tiles').onclick=e=>{const t=e.target.closest('[data-index]');if(t)examine(Number(t.dataset.index))}
 box.onkeydown=e=>{if(chosen>=0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();examine(chosen+(e.key==='ArrowLeft'?-1:1))}}
 at('close').onclick=()=>box.close()
 box.onclose=()=>{chosen=-1}
 box.onclick=e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}}
 at('toTop').onclick=()=>at('studio').scrollIntoView()
 at('guide').onclick=()=>modal(`<div class="info"><h2>우리 가족의 하루를 골라요</h2>
 <ol><li>사진 아래 ◀ ▶ 버튼으로 여섯 장의 예시를 넘겨 보세요. 예시를 넘기면 사진 배치와 문구가 새로 바뀌어요.</li>
 <li>그림 서랍에서 인물과 배경을 찾아요. 그림을 크게 열면 왼쪽·오른쪽 방향키로 넘겨 볼 수 있어요.</li>
 <li>그림은 한 사진에 다섯 장까지 올릴 수 있어요. 배경을 따로 고르거나 그림을 눌러 사진에 붙여요.</li>
 <li>사진 위에서 인물을 끌어 옮길 수 있어요. 작은 그림을 선택하고 사진에 초점을 맞추면 키보드 방향키로도 움직여요.</li>
 <li>한마디를 쓰고 내 사진 저장을 누르면 1,440 × 900 PNG로 내려받아요. 글씨를 빼려면 테두리를 꺼 주세요.</li></ol>
 <p>완성한 사진은 이 기기에서 만들어요. 창을 닫기 전 직접 저장하세요.</p></div>`)
 at('fonts').onclick=()=>modal(`<div class="info"><h2>그림과 글꼴</h2><p>〈육아 1회차〉를 위해 새로 제작한 게임 그림입니다. 생성형 이미지 도구로 만든 원화를 정리해 배경과 인물, 소품, 표정을 나눴습니다. 인물은 같은 두 아이를 그렸지만 원화마다 옷과 머리 모양, 눈매에 약간의 차이가 있습니다.</p><p>이 사진관에서는 게임용으로 줄인 그림을 PNG로 저장할 수 있습니다. 더 큰 개별 그림과 묶음 시트는 별도 그림 꾸러미에 있습니다. ‘움직임’은 작은 8프레임 반복 동작입니다. 동작 줄이기 설정을 켜면 미리보기가 멈춥니다.</p>${Object.entries(globalThis.YugaLicenses).map(([k,v])=>'<details><summary>'+esc(k)+' · SIL OFL</summary><pre>'+esc(v)+'</pre></details>').join('')}</div>`)
 reset(0);filter()
 document.fonts.ready.then(draw)
})()
