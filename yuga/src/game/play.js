/* 기념일에 손으로 남기는 놀이 */
'use strict';
((U,Y)=>{
 const {ico,item,sprite,portrait,button:btn,hint,iconButton:ic,join,each,h,html,pressed,disable,number,banner,tap,stage,markRadio,dayText,bar}=U
 const {gameNames,toys,schoolBag,albumText,age,all,draw,shots,result,gameAuto}=Y
 const ornament=(k,kind)=>({grab:{pencil:'brush',bell:'rattle',heart:'doll'},bag:{note:'letter'}}[kind]?.[k]||k)
 const nav=(s)=>{
  if(!U.play||U.play.key!==s.prompt.key||U.play.d!==s.d)U.play={key:s.prompt.key,d:s.d,chosen:[],shot:[],preview:null,input:[],show:false,heard:false,selected:null}
  return U.play
 }
 const pairIcons={booties:'첫 덧신',boots:'노란 장화',slippers:'실내화',read:'그림책',flower:'꽃',bag:'등원 가방',calendar:'일정표'}
 const palette=['#e87d61','#63986a','#458698'],tunes=['낮은 둥','가운데 짝','높은 딩']
 function keyboard(s,t,p){
  let tones=t.input,done=tones.length===p.notes.length
  return `<div class="gameBody beat">
    <p>${p.occasion==='stage'?'무대 뒤에서 손을 잡아끌었다. “거기서 이 소리 나면 나랑 같이 해.”':'“한 번 더?” 어쩌다 박자가 맞자 두 손을 번쩍 들었다. 먼저 아이의 소리를 들어 보자.'}</p>
    <div class="stripes">${join(p.notes,(v,i)=>`<span data-note="${i}" class="noteSpace" style="--p:${tones[i]===undefined?'#f0e0ba':palette[tones[i]]}">${tones[i]!==undefined?tunes[tones[i]].split(' ')[1]:i+1}</span>`)}</div>
    ${btn('listen',ico(t.show?'music':'vol')+(t.show?'눈과 귀를 쫑긋!':t.heard?'다시 듣기':'먼저 들어 보기'),'btn hearBeat',disable(t.show))}
    <div class="keyboard">${join(tunes,(tone,i)=>btn('soundkey:'+i,`<span style="--p:${palette[i]}">${item(['ball','help','bell'][i],37)}</span>${tone}`,'beatKey',disable(!t.heard||t.show||done)))}</div>
    <span class="beatTips">${tunes.map((n,i)=>'숫자 '+(i+1)+' · '+n).join('　')}</span>
    <div class="between"><span class="small">${!t.heard?'소리를 끄면 빛으로도 볼 수 있어요.':t.show?'아이가 치는 대로 기억해요.':done?'소리가 달라도 우리 집 노래가 돼요.':'아이의 순서를 따라 눌러요.'}</span>${btn('finishGame','같이 연주하기','btn primary',disable(!done||t.show))}</div>
   </div>`
 }
 function camera(s,t,p){
  let n=t.shot.length
  return `<div class="gameBody camera">
   <div class="between"><h3>백일 기념 사진</h3><span class="stick">${n}/3</span></div>
   <p>${n?t.preview.line:'한쪽 발을 가만히 못 두는 오늘의 주인공. 눈앞에서 어떻게 시선을 끌어 볼까?'}</p>
   <div class="spread">${join(shots,(name,i)=>btn('pose:'+i,item(['help','bubble','heart'][i],30)+name,'picChoice',disable(n>=3)))}</div>
   <div class="between"><span class="small">${n===3?'세 번째 사진까지 다 찍었어요.':n?'다시 찍으면 새 사진으로 바뀌어요.':'세 번까지 찍어 볼 수 있어요.'}</span>${btn('finishGame',ico('ok')+'이 사진 간직하기','btn primary',disable(!n))}</div>
  </div>`
 }
 function matchCards(s,t,p){
  const matched=p.matched.length,done=matched===p.tiles.length
  return `<div class="gameBody match">
   <div class="between"><h3>서랍 속에 누가 숨었지?</h3><span class="stick leaf">${matched/2} / ${p.tiles.length/2} 켤레</span></div>
   <p>${done?'다 모았네! 서랍 맨 안쪽에서 발바닥만 한 덧신도 나왔다.':'일찍 눕힌 날. 새로 산 신발에 물려받은 신발까지, 같은 그림을 둘씩 찾아 함께 두자.'}</p>
   <div class="matchMat">${join(p.tiles,(k,i)=>{
    const both=p.matched.includes(i),front=both||p.face.includes(i)
    return btn('pairTile:'+i,(front?item(k,69):item('sock',51))+(both?ico('ok',19):''),'pairTile '+(front?'front ':'')+(both?'found':''),hint((i+1)+'번 '+(front?pairIcons[k]:'뒷면')+(both?' 맞춤':''))+disable(both||front&&p.face.length===1))
   })}</div>
   <div class="between"><b>두 장씩 ${p.tries}번 열었어요</b>${btn('finishGame','짝 지어 두기','btn primary',disable(!done))}</div>
  </div>`
 }
 function packGame(s,t,p){
  const isBag=p.key==='bag',max=isBag?5:3,items=isBag?schoolBag:toys,next=t.chosen
  const has=k=>next.includes(k),valid=isBag?next.length===5&&next.filter(k=>items[k][1]).length===4:next.length===3
  let sentence=isBag?'준비물 네 가지와 우리만의 선물 하나. 어떤 걸 몰래 넣어 줄까?':'돌상 앞쪽에 놓을 물건을 골라요. 두 번째는 아이 손이 잘 닿는 가운데에 놓여요.'
  const cell=k=>btn('pack:'+k,item(ornament(k,p.key),38)+`<b>${items[k][0]}</b>${has(k)?`<em>${next.indexOf(k)+1}</em>`:''}`,'pickThing',pressed(has(k)))
  return `<div class="gameBody toyGame">
   <div class="between"><h3>${isBag?'지퍼를 잠그기 전':'손이 가는 대로'}</h3><span class="stick leaf">${next.length} / ${max}</span></div>
   <p>${sentence}</p>
   <div class="slotsThings ${isBag?'bagSlots':''}">${join(Array.from({length:max}),(x,i)=>{
    const k=next[i]
    return btn(k?'pack:'+k:'slotNote',k?item(ornament(k,p.key),43):ico('plus',20),'thingSpace '+(k?'filled':''),hint(k?items[k][0]+' 빼기':(i+1)+'번째 빈칸'))
   })}</div>
   ${isBag?`<b class="caption">학교에서 알려 준 준비물 · 모두 챙겨요</b><div class="stuffGrid fourThings">${join(Object.keys(items).filter(k=>items[k][1]),cell)}</div>
    <b class="caption">선물 · 하나만 골라요</b><div class="stuffGrid fiveThings">${join(Object.keys(items).filter(k=>!items[k][1]),cell)}</div>`:`<div class="stuffGrid">${join(Object.keys(items),cell)}</div>`}
   <div class="between">${btn('clearThings',ico('loop',15)+'다시 담기','bare')}${btn('finishGame',(isBag?'가방을 닫는다':'돌상을 내민다')+ico('right'),'btn primary',disable(!valid))}</div>
  </div>`
 }
 function album(s,t,p){
  let selected=t.selected&&albumText(s,t.selected)
  return `<div class="gameBody albumPlay">
    <p>${Y.festivals[p.occasion]||'생일'}이 돌아왔어요. 지난 한 해 동안 있었던 일 중 한 장을 골라 앨범에 붙여요.</p>
    <div class="photoGrid">${join(p.ids,id=>{
     const z=albumText(s,id)
     return btn('pic:'+id,stage(s,all[id],{small:true,d:z.d})+`<div class="stack"><small>${Y.date(s,z.d)} · ${age(s,z.d,true)}</small><span class="flex">${markRadio(t.selected===id)}${h(z.title)}</span></div>`,'photoTile',pressed(t.selected===id))
    })}</div>
    <div class="photoComment">${selected?html(s,selected.reply):'사진을 고르면 그날 나눈 이야기가 보여요.'}</div>
    <div class="between"><small>${s.photos.length+1}번째 해</small>${btn('finishGame',item('photo',26)+'앨범에 붙이기','btn primary',disable(!selected))}</div>
   </div>`
 }
 function gamePanel(s){
  if(Y.familyGame(s.prompt))return U.familyPanel(s)
  const p=s.prompt,t=nav(s),grab=p.key==='grab',bg=({camera:['party','hundred'],match:['wash','sit'],beat:p.occasion==='stage'?['stage','greet']:['music','dance'],grab:['party','chair'],bag:['deskroom','pack']})[p.key]
  const smallGame=['bag','grab','match'].includes(p.key)
  const v={tone:'joy',place:bg?.[0],pose:t.preview?.pose||bg?.[1],title:gameNames[p.key]}
  const more=p.key==='camera'?`<span class="camFocus"></span>${t.flash?'<span class="flash"></span>':''}`:''
  const fn=({camera,beat:keyboard,bag:packGame,grab:packGame,match:matchCards,exhibit:U.exhibit,album})[p.key]
  return `<article class="sheet livePanel miniGame play-${p.key}">${bg?stage(s,v,{cls:'playStage '+(smallGame?'shortStage':''),more,caption:p.key!=='camera'}):''}<div class="between gameTop"><h2>${item(({camera:'photo',album:'read',match:'sock',beat:'note',grab:'cake',bag:'schoolbag',exhibit:'chest'})[p.key],30)}${gameNames[p.key]}</h2>${btn('skipGame',Y.spouse(s)+'에게 맡기기 '+ico('skip',13),'bare')}</div>${fn(s,t,p)}</article>`
 }
 function redrawGame(){
  const main=U.$('.miniGame')
  if(!main||U.s.prompt?.kind!=='game')return
  const old=nav(U.s)
  main.outerHTML=gamePanel(U.s)
  old.flash=false
 }
 tap('pairTile',i=>{
  let s=U.s
  if(s.prompt?.key!=='match'||!Y.turnTile(s,Number(i)))return
  if(s.prompt.face.length===0)U.snd('gain')
  U.persist();redrawGame()
 })
 tap('listen',()=>{
  let s=U.s,p=s.prompt,t=nav(s)
  if(t.show)return
  t.show=true;t.heard=true;t.input=[];redrawGame()
  function flash(i){
   if(U.play!==t||U.s!==s||s.prompt!==p)return
   if(U.pop.open||U.view!=='live'||document.hidden){t.show=false;t.heard=false;redrawGame();return}
   if(i>=p.notes.length){t.show=false;redrawGame();return}
   let v=p.notes[i],key=U.$('[data-act="soundkey:'+v+'"]'),space=U.$('[data-note="'+i+'"]')
   if(!key||!space){t.show=false;return}
   key.classList.add('musicOn')
   space.style.setProperty('--p',palette[v]);space.textContent=tunes[v].split(' ')[1];U.snd('beat',v)
   setTimeout(()=>{key.classList.remove('musicOn')},450)
   setTimeout(()=>flash(i+1),i===p.notes.length-1?1070:710)
  }
  setTimeout(()=>flash(0),280)
 })
 tap('soundkey',i=>{
  let s=U.s,p=s.prompt,t=nav(s)
  if(!t.heard||t.show||t.input.length>=p.notes.length)return
  t.input.push(Number(i));U.snd('beat',Number(i));redrawGame()
 })
 tap('slotNote',()=>banner('아래에서 물건을 골라요. 담은 물건을 누르면 뺄 수 있어요.'))
 tap('pack',k=>{
  let s=U.s,p=s.prompt,t=nav(s)
  const q=t.chosen
  if(q.includes(k))q.splice(q.indexOf(k),1)
  else{
   if(p.key==='bag'&&!schoolBag[k][1]){
    const old=q.findIndex(x=>!schoolBag[x][1])
    if(old!==-1)q.splice(old,1)
   }
   if(q.length>=(p.key==='grab'?3:5))return banner('빈칸이 없어요. 물건을 눌러 하나 빼 주세요.')
   q.push(k)
  }
  U.snd('plan');redrawGame()
 })
 tap('clearThings',()=>{nav(U.s).chosen=[];redrawGame()})
 tap('pose',i=>{
  let s=U.s,t=nav(s)
  if(t.shot.length>=3)return
  t.shot.push(Number(i));t.preview=result(s,s.prompt,t.shot)
  t.flash=true;U.snd('shutter');redrawGame()
 })
 tap('pic',id=>{nav(U.s).selected=id;U.snd('page');redrawGame()})
 tap('finishGame',()=>{
  let s=U.s,p=s.prompt,t=nav(s)
  let value=p.key==='camera'?t.shot:p.key==='album'?t.selected:p.key==='beat'?t.input:p.key==='match'?true:t.chosen
  U.take({kind:'game',value},'me')
 })
 tap('skipGame',()=>U.take({kind:'game',value:gameAuto(U.s)},U.prefs.style))
 Object.assign(U,{ornament,gamePanel,redrawGame})
})(globalThis.YugaUI,globalThis.Yuga);
