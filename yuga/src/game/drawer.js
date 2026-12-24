/* 물건을 고르면 그날의 아이와 사용자가 한 일을 같이 볼 수 있다. */
'use strict';
((U,Y)=>{
 const {h,html,item,bg,ico,join,button:btn,hint,pressed,tap,portrait}=U
 const {date,all,age,collection,packed,stampAt}=Y
 const active=(s,id)=>s.pocket?.includes(id)||false
 const ring=(s,i)=>active(s,i)?'<span class="dotStar" aria-hidden="true">★</span>':''
 const card=(s,r,i,thumb=false)=>btn((thumb?'drawer:':'selectMemento:')+r.id,item(r.icon,'100%')+ring(s,r.id),'mementoChip',hint(r.title+' · '+age(s,r.d)+(active(s,r.id)?' · 별표':''))+(thumb?'':pressed(i)))
 function miniDrawer(s){
  const list=collection(s)
  if(!list.length)return ''
  const stored=packed(s)
  return `<section class="miniDrawer">
   <div class="between"><h3 class="flex">${item('chest',31)}추억 서랍</h3>${btn('drawer','열기 '+ico('right',15),'bare')}</div>
   <div class="flex">${join(stored,r=>card(s,r,false,true))}<span class="grow"><b>기억 ${list.length}개</b><br><small>별표 ${s.pocket?.length||0} / 3</small></span></div>
   <p>${s.stage==='running'?'가장 나중에 별표 한 물건이 아이 편지에 나와요.':'물건을 누르면 그날의 이야기를 다시 읽을 수 있어요.'}</p>
  </section>`
 }
 function openDrawer(id,origin='album',move=false){
  const s=U.s
  if(!s)return
  const list=collection(s).reverse()
  if(!list.length)return U.banner('서랍에 넣을 첫 물건을 기다리고 있어요.')
  const selected=list.find(r=>r.id===id)||list[0]
  const d=s.decisions.find(q=>q.id===selected.id),v=all[d.id],o=v.options[d.i]
  const can=s.stage==='running',saved=active(s,d.id),marked=(s.pocket||[]).map(k=>list.find(r=>r.id===k)).filter(Boolean)
  const third=marked.length===3&&!saved
  const note=can?(third?'지금 표시하면 ‘'+marked[0].title+'’의 별표가 빠져요. 물건은 그대로 남아요.':'별표는 세 개까지, 마지막으로 고른 물건은 편지에도 나와요. 빈 자리는 아이가 골라요.'):'이 가족의 편지에 담긴 물건은 마지막 장면에서 만나요.'
  const back=origin==='album'?'book:album':''
  U.drawerOrigin=origin
  U.backChapter='drawer:'+d.id+':'+origin
  const content=`<section class="chestFile">
    <div class="keptThing">
     <div class="shelfStage" style="${bg('place-'+v.place)}">${item(selected.icon,'100%')+ring(s,d.id)}</div>
     <div class="thingCaption">
      <small>${date(s,d.d,true)} · ${age(s,d.d)}</small>
      <h3>${h(selected.title)}</h3>
      <p>“${h(selected.line)}”</p>
     </div>
    </div>
    <section class="thingReply"><b>${h(v.title)}</b><p>${html(s,o.echo)}</p></section>
    <div class="flex drawerTools">
     ${btn('recall:'+selected.id,item('read',22)+'그날의 일기','btn')}
     ${can?btn('markMemento:'+selected.id,(saved?'★ 별표 빼기':'☆ 별표 하기'),'btn '+(saved?'':'primary'),pressed(saved)):''}
    </div>
    <div class="between wrap mementoCount"><b>모은 물건 ${list.length}개</b><span>별표 ${marked.length} / 3</span></div>
    <div class="cabinet">${join(list,r=>card(s,r,r.id===d.id))}</div>
    <p class="small" aria-live="polite">${h(note)}</p>
   </section>`
  U.dialog('우리 집 추억 서랍',content,'wide chestRoom',back)
  if(move){
   const q=U.$('.chestRoom [data-act="selectMemento:'+d.id+'"]')
   if(q)q.focus({preventScroll:true})
  }
 }
 tap('drawer',(id,origin)=>openDrawer(id,origin))
 tap('selectMemento',id=>openDrawer(id,U.drawerOrigin,true))
 tap('markMemento',id=>{
  const s=U.s
  if(!s||!Y.chooseStamp(s,id))return
  U.persist();U.snd('plan')
  openDrawer(id,U.drawerOrigin)
  U.$('.chestRoom [data-act^="markMemento"]')?.focus({preventScroll:true})
 })
 function drawerResult(s,r){
  const m=stampAt(s,r)
  if(!m)return btn('book:diary',item('read',20)+'일기에 남김','bare')
  return btn('drawer:'+m.id+':direct',item(m.icon,25)+'추억 서랍 '+ico('right',13),'bare foundMemento',hint('추억 서랍 · '+m.title))
 }
 function keepsakeRow(s,e,history=false){
  if(!e.packed?.length)return ''
  return `<section class="finalTrio">
   <h3 class="flex">${item('chest',29)}편지에 담은 물건</h3>
   <div class="threeThings">${join(e.packed,r=>{
    const face=item(r.icon,59)+`<span class="grow"><small>${date(s,r.d,true)}</small><b>${h(r.title)}</b><span>“${h(r.line)}”</span></span>`
    return history?`<div class="finalThing">${face}</div>`:btn('recall:'+r.id,face,'finalThing')
   })}</div>
  </section>`
 }
 Object.assign(U,{openDrawer,miniDrawer,keepsakeRow,drawerResult})
})(globalThis.YugaUI,globalThis.Yuga);
