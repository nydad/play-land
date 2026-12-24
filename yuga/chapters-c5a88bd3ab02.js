'use strict';
((U)=>{
 const {button:btn,join,h,sprite,bg,tap,dialog,pressed,item}=U
 const {cards,rows}=JSON.parse(document.getElementById('chapters').textContent)
 const stored=U.read('lastGroup',0)
 let active=location.hash==='#family'?rows.length-1:Number.isInteger(stored)&&rows[stored]?stored:0
 function picture(c){
  const child=c.img.startsWith('place-')?sprite(c.actor,100,'reelKid'+(c.actor.startsWith('cast-')?' reelActor':'')):''
  return `<span class="reelArt" style="${bg(c.img)}">${child}<span class="reelAge">${h(c.short)}</span></span>`
 }
 function thumb(c,i){
  const title=`<span class="reelName">${h(c.title)}</span><span class="reelHint">${h(c.hint)}</span>`
  return btn('reelPick:'+i,picture(c)+'<span class="reelCaption">'+title+'</span>','reelCard',U.hint(c.title+' · '+c.short+' · '+c.hint+' · '+c.job+' · '+c.home))
 }
 function show(chooseTab=false){
  const menu=join(rows,([t],i)=>btn('reelTab:'+i,h(t),'reelTab',pressed(i===active)))
  const pictures=join(cards,(c,i)=>c.k===active?thumb(c,i):'')
  const resume=U.view==='home'&&U.slot()?btn('resume','이어서 하기','btn squeeze'):U.view==='live'?btn('close','돌아가기','btn squeeze'):''
  dialog('육아 1회차 · 장면 골라 보기',`
   <div class="reelControls" role="group" aria-label="이야기 묶음">${menu}</div>
   <div class="reelHeadline">${item('photo',28)}<h3>${h(rows[active][1])}</h3>${resume}</div>
   <div class="reelGrid">${pictures}</div>
   <div class="reelFoot"><span>다른 장면은 <b>메뉴 › 장면 골라 보기</b>에서 열 수 있어요.</span><span><a href="./">본편 열기</a> · 따로 저장됩니다.</span></div>`,'reel wide')
  if(chooseTab)U.pop.querySelector('.reelTab[aria-pressed="true"]').focus({preventScroll:true})
 }
 function select(i){
  const c=cards[i]
  if(!c)return
  if(!U.slot()){start(i);return}
  dialog('이 장면부터 해 볼까요?',`<div class="stack">
    ${picture(c)}
    <h3>${h(c.title)}</h3>
    <div class="reelAbout">${h(c.date)} · ${h(c.name)} · ${h(c.job)} · ${h(c.home)}</div>
    <p>장면 선택판의 자동 저장이 바뀝니다. 저장함에 따로 남긴 기록과 본편은 그대로예요.</p>
    <div class="spread">${btn('openReel','다시 고르기','btn')}${btn('reelStart:'+i,'여기서 시작','btn primary')}</div>
   </div>`,'reelConfirm','openReel')
  U.pop.querySelector('.modalTop [data-act="openReel"]').focus({preventScroll:true})
 }
 function start(i){
  if(!cards[i])return
  U.write('lastGroup',active)
  if(U.load(cards[i].z))U.speak(cards[i].title+' · '+cards[i].short)
 }
 tap('openReel',()=>show())
 tap('reelTab',k=>{if(!rows[+k])return;active=+k;show(true)})
 tap('reelPick',i=>select(+i))
 tap('reelStart',i=>start(+i))
 show()
})(globalThis.YugaUI);
