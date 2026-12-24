/* 우리 집 놀이 · 저녁 계획의 작은 초대장, 손으로 고르는 한 장, 편지함 */
'use strict';
((U,Y)=>{
 const {tap,h,html,join,ico,item,button:btn,pressed,disable,dayText,stage,body,adult,portrait,banner,hint}=U
 const {familyScene,familyMoments,familyGame,readyToPlan,byPage,byMemory,loaf,date,say}=Y

 // Stage these like the surrounding game. These are the same family sprites
 // from the current playthrough, including when returning to an older photo.
 function groupShot(s,r){
  const who=r.memento||r.id
  const kid=s.kid+'-'+r.pose
  const self='person-'+adult(s),mate='person-'+adult(s,'mate')
  if(['shop','menu','baton','stamp','waiter','curtain'].includes(who)){
   const tiny=who==='curtain'
   return body(self+3,22,73,7,false,1)+body(mate+3,78,73,7,true,2)+body(kid,50,tiny?54:68,3)
  }
  if(['reader','puppet','duoread','duet'].includes(who))return who==='duet'?body(kid,49,80,5):
   body(self+(who==='puppet'?6:4),67,77,4,true,1)+body(kid,34,who==='puppet'?54:72,5)
  if(['radio','draw','bench','mail','parcel','quilt','flag','fold','tap','exchange'].includes(who))return body(kid,49,78,5)
  if(who==='bakery'&&r.place==='library')return body(self+6,36,80,5,false,1)+body(kid,66,69,6)
  return ''
 }
 function familyStage(s,r,small=false){
  const call=['meeting','remote','workplace'].includes(r.place)
  const v={id:r.memento||r.id,place:r.place,pose:r.pose,title:r.title||r.label,d:r.d??s.d,tone:'joy',form:call?'call':'scene'}
  const icon=r.icon||'stbook0'
  const badge=small?'':`<span class="playMotto">${item(icon,26)}${h(r.kicker||r.label)}</span>`
  return stage(s,v,{cls:small?'storyPrint':'actualStage familyStage',caption:false,cast:groupShot(s,r),small,more:badge})
 }
 function breadBar(s,v){
  const rest=v.rest.map(r=>r==='a'?s.parent:s.partner)
  const naps=rest.length===2?'둘 다 쉬었어요':rest.length?rest[0]+' 휴식':'아직 쉰 사람 없음'
  return `<div class="breadBar">
   <span>${item('read',24)}같이 읽기 <b>${v.read}회</b></span>
   <span>${item('stbook4',24)}${naps}</span>
   ${v.past.length?btn('breadNotes',ico('loop',14)+'지난주','bare'):''}
  </div>`
 }
 function familyPanel(s){
  const p=s.prompt,v=familyScene(s),bread=p.key==='bakery'
  const open=v.options.filter(c=>!c.locked)
  const action=(c,i)=>{
   const pair=c.picked&&c.reason?'미리 고른 놀이 · '+c.reason:c.reason
   const note=pair||bread||U.prefs.numbers?`<span class="familyWhy">${pair?`<em>${ico('star',12)}${html(s,pair)}</em>`:''}${bread?html(s,c.hint):''}
    ${U.prefs.numbers?U.deltas(Y.familyResult(s,p,c.id).bonus):''}</span>`:''
   return btn('familyChoose:'+c.id,`<span class="familyItem">${item(c.icon,36)}</span>
    <span class="grow"><span class="choiceText">${html(s,c.label)}</span>${note}</span>${ico('right',15)}`,
    'choice familyChoice '+(pair?'fromFamily ':'')+(U.autoChoice?.value===c.id?'chosen':''),'aria-keyshortcuts="'+(i+1)+'"')
  }
  return `<article class="livePanel sheet miniGame familyPlay play-${p.key}">
   ${familyStage(s,v)}
   <div class="prose">
    <section class="textBox">
     <div class="familyHeading"><h2>${h(v.title)}</h2>${btn('familyHint',ico('about',14)+'놀이 힌트','bare')}</div>
     <p>${v.quote?`<b>${html(s,v.quote)}</b> `:''}${html(s,v.body)}</p>
    </section>
    ${bread?breadBar(s,v):''}
    <div class="decide">${join(open,action)}</div>
    <div class="between familyFoot">
     ${btn('book:album',item('photo',20)+'사진첩','bare')}
     ${btn('skipGame',Y.spouse(s)+'에게'+' 맡기기 '+ico('skip',13),'bare')}
    </div>
   </div>
  </article>`
 }
 tap('familyChoose',id=>{
  if(familyGame(U.s?.prompt))U.take({kind:'game',value:id},'me')
 })
 const breadRule=[
  ['reader','stbook0','다른 날에 두 번 같이 읽어요. 마지막에 다시 빌려 읽어도 돼요.'],
  ['shop','stbook3','셋째 주까지 두 번 같이 읽고, 엄마 아빠가 한 번씩 쉬어요.'],
  ['radio','tape','셋이 녹음한 이야기를 둘째 주에 집으로 보내요.'],
  ['draw','draw','반납하기 전에 새 표지를 그려요. 색연필만 있으면 돼요.']
 ]
 // The album is also a route back into the game. Show a way to prepare
 // each play without assigning a grade, streak or completion percentage.
 const periods={dawn:'생후 3개월',basket:'생후 10개월',signal:'만 1세',parcel:'만 2세',
  picnic:'만 3세',clockout:'만 4세',bakery:'만 5세',raincheck:'입학 전',wayhome:'입학 후',exchange:'만 8세'}
 function playIndex(){
  const found=new Map()
  for(const family of U.history.turns){
   for(const r of family.end?.evenings?.shelf||[])found.set(r.id,{family,r})
  }
  return found
 }
 function groupEntries(page){
  if(page.id==='bakery')return breadRule.map(([id,icon,hint])=>({id,icon,title:Y.bakeryEndings[id][0],hint}))
  return page.choices.map(c=>({...c,hint:c.plan.length?
   Y.ideaText(c.plan)+' · 2주'+(c.also?' 또는 '+c.also[1]:''):'당일에 바로 고를 수 있어요.'}))
 }
 tap('playIndex',open=>{
  const found=playIndex()
  const rows=join(Object.keys(periods),key=>{
   const page=byPage[key]||{id:'bakery',title:'용이 사는 빵집',icon:'stbook3'}
   const items=join(groupEntries(page),c=>{
    const last=found.get(c.id)?.family
    const link=last?btn('playAgain:'+key+':'+c.id,item('photo',20)+h(last.name)+' 사진 보기'+ico('right',12),'bare'):''
    return `<div class="findPlay">${item(c.icon,36)}<div><b>${h(c.title)}</b><p>${h(c.hint)}</p>${link}</div></div>`
   })
   return `<details class="playChapter" data-page="${key}" ${key===open?'open':''}>
     <summary>${item(page.icon,32)}<span><small>${periods[key]}</small><b>${h(page.title)}</b></span></summary>${items}
    </details>`
  })
  U.dialog('우리 집 놀이 찾기',`<div class="stack playGuide">
   <p>다음에는 뭘 해 볼까요? 궁금한 날을 눌러 준비 방법을 살펴보세요. 첫 등교를 마치면 그 가족의 사진도 여기서 볼 수 있어요.</p>
   <div>${rows}</div>
   ${btn('shelf','가족 앨범으로','btn')}
  </div>`,'normal','shelf')
  U.$('.playChapter[open]')?.scrollIntoView({block:'nearest'})
 })
 tap('playAgain',(key,id)=>{
  const hit=playIndex().get(id)
  if(!hit)return
  const {r,family}=hit,s=Y.init(family)
  s.d=r.d;s.m=Y.monthNo(s)
  U.dialog(r.title,`<div class="stack familyPreview">
   ${familyStage(s,r,true)}
   <b>${h(s.name)} · ${date(s,r.d,true)} · ${Y.age(s,r.d,true)}</b>
   ${r.reason?`<div class="familyThanks">${ico('star',17)}${h(r.reason)}</div>`:''}
   <h3>${h(r.choice)}</h3><p>${h(r.line)}</p>
   ${r.after?`<aside><small>그 뒤에</small><p>${h(r.after)}</p></aside>`:''}
   ${btn('playIndex:'+key,'다른 놀이 보기','btn')}
  </div>`,'normal','playIndex:'+key)
 })
 const history=s=>join(loaf(s).past,r=>`<div class="flex breadStep">${item(r.icon,43)}<div><small>${dayText(s,r.d)} · ${html(s,r.choice)}</small><b>${html(s,r.label)}</b><p>${html(s,r.line)}</p></div></div>`)
 tap('breadNotes',()=>U.dialog('빵집에서 있었던 일',`<div class="stack">${history(U.s)}</div>`))
 tap('familyHint',()=>{
  const s=U.s
  if(!familyGame(s?.prompt))return
  const v=familyScene(s)
  if(s.prompt.key==='bakery'){
   const list=join(breadRule,([id,icon,text])=>`<div class="flex breadStep">${item(icon,48)}<div><b>${Y.bakeryEndings[id][0]}</b><p>${h(text)}</p></div></div>`)
   U.dialog('반납하기 전까지',`<div class="stack">${breadBar(s,v)}
    <p>함께 읽고 쉬어 본 날에 따라 마지막에 할 수 있는 놀이가 달라져요. 그중 하나를 골라 사진첩에 남겨요.</p>
    ${list}${U.noteBox('녹음은 이야기 속에서만 해요. 기기 마이크는 쓰지 않아요.')}</div>`)
  }else{
   const rows=join(v.options,c=>{
    const data=byMemory[c.id]
    return `<div class="flex breadStep">${item(c.icon,45)}<div><small>${h(c.locked?'다음에 해 볼 놀이':c.reason?'미리 챙겼어요':'언제든 할 수 있어요')}</small>
     <b>${html(s,c.label)}</b>${c.locked?`<p>${html(s,c.hint)}${data.also?' 또는 '+h(data.also[1]):''}</p>`:c.reason?`<p>${html(s,c.reason)}</p>`:''}</div></div>`
   })
   U.dialog(v.title,`<div class="stack"><p>저녁 계획에 넣어 두거나 예전에 했던 놀이가 다시 돌아와요. 오늘은 마음에 드는 걸 하나 고르면 돼요.</p>${rows}</div>`)
  }
 })
 function markButton(s,id,dark=false){
  const marked=id===s.focus
  return s.stage==='running'?btn('familyMark:'+id,ico('heart',15)+(marked?'다음 편지에 담았어요':'다음 편지에 담기'),'markMoment '+(dark?'nightMark':''),pressed(marked)):''
 }
 tap('familyMark',id=>{
  const s=U.s
  if(!s||!Y.markFamily(s,s.focus===id?'':id))return
  if(U.planDraft)U.planDraft.revision=s.actions.length
  U.persist()
  U.refresh()
  if(U.pop.open)showFamily(id)
  banner(s.focus?(s.after?'만 8세':'첫 등교')+' 편지에 이 이야기를 남겨요.':'아이가 고른 추억을 편지에 남겨요.')
 })
 function onFilm(s,r){
  return `<div class="familyRecap">
    ${r.reason?`<span>${ico('star',15)}${html(s,r.reason)}</span>`:''}
    ${r.memento?markButton(s,r.memento,true):btn('breadNotes',item('stbook0',25)+'함께 읽은 날 보기','bare')}
   </div>`
 }
 function familyResultPanel(s){
  const a=s.latest,r=a.moment
  const img=familyStage(s,r)
  return `<article class="livePanel sheet familyResult">${img}
   <div class="replyCard">
    <div class="flex">${item(r.icon,47)}<div><small>${r.by!=='me'?Y.particle(Y.spouse(s),'가')+' 고른 답':html(s,r.stamp)}</small>
     <h3>${html(s,r.choice)}</h3></div></div>
    <blockquote>${html(s,r.line)}</blockquote>
    ${U.deltas(a.delta,true)}
    ${onFilm(s,r)}
    <div class="between replyNext">${btn('book:album',item('photo',22)+'사진첩','bare')}&nbsp;${btn('next','다음 장면'+ico('jump'),'btn primary')}</div>
    ${!U.prefs.pause&&!U.waitForReader(s)?`<span class="autoLine" style="--wait:${U.waitTime()}ms"></span>`:''}
   </div>
  </article>`
 }
 function familyTiles(s){
  const found=familyMoments(s).slice().reverse()
  if(!found.length&&!Y.familyActive(s))return ''
  const bakery=loaf(s)
  const highlighted=s.stage==='running'?s.focus:(s.stage==='entry'?s.firstEnd:s.fullEnd)?.evenings?.memory?.id
  const next=readyToPlan(s)
  const teaser=next.length?btn('planFromAlbum',item(byPage[Y.opportunity(s).occasion].icon,33)+`<span class="grow"><small>${date(s,next[0].d)} · 함께 해 볼까?</small><b>${h(next[0].title)}</b></span>`+ico('right',16),'familyInvite'):''
  const photos=join(found,r=>btn('familyView:'+r.memento,`<span class="memoryPhoto">${familyStage(s,r,true)}
   ${highlighted===r.memento?`<i>${ico('heart',16)}</i>`:''}</span>
   <span><small>${Y.age(s,r.d,true)}</small><b>${html(s,r.label)}</b></span>`,'familyTile'))
  return `<section class="familyShelf">
   <div class="between"><h3 class="flex">${item('ribbon',28)}우리 집 놀이</h3>
    ${bakery.past.length?btn('breadNotes',item('stbook3',22)+'빵집 일기','bare'):''}</div>
   ${s.stage==='running'?`<p class="small">${found.length?'사진을 눌러 다음 편지에 담을 추억을 한 장 골라요. 아이한테 맡겨도 돼요.':'저녁 계획에서 해 보고 싶은 놀이를 고르면 그날 할 수 있는 일이 더 생겨요.'}</p>`:''}
   ${teaser}${photos?`<div class="familyTiles">${photos}</div>`:''}
  </section>`
 }
 function showFamily(id){
  const s=U.s,r=familyMoments(s).find(q=>q.memento===id)
  if(!r)return
  const later=s.crumbs.find(t=>t.keeps===id)
  U.dialog(r.label,`<div class="stack familyPreview">
   ${familyStage(s,r,true)}
   <div class="between wrap"><b>${h(dayText(s,r.d))}</b>${markButton(s,id)}</div>
   ${r.reason?`<div class="familyThanks">${ico('star',17)}${html(s,r.reason)}</div>`:''}
   <h3>${html(s,r.choice)}</h3>
   <p>${html(s,r.line)}</p>
   ${later?`<aside><small>${date(s,later.d)} · 그 뒤에</small><p>${html(s,later.line)}</p></aside>`:''}
   ${r.key==='bakery'?`<details><summary>${item('stbook3',24)} 처음 빌린 날부터</summary>${history(s)}</details>`:''}
   ${btn('book:album','사진첩으로','btn')}
  </div>`,'normal','book:album')
 }
 tap('familyView',showFamily)
 tap('planFromAlbum',()=>{
  U.dismiss(false)
  const s=U.s
  if(s.prompt?.kind==='plan'||s.board&&s.stage==='running')U.actions.familyPlan()
  else U.actions.plan()
 })
 function archivePlays(s,e){
  const z=e.evenings
  if(!z?.shelf.length)return ''
  return `<details class="familyArchive"><summary>${item('ribbon',25)} 우리 집 놀이 사진첩</summary>
   <div class="photoGrid">${join(z.shelf,r=>`<div class="photoTile">${familyStage(s,r,true)}
   <small>${date(s,r.d,true)}</small><b>${h(r.title)}</b><p>${h(r.line)}</p>
   ${r.reason?`<small>${h(r.reason)}</small>`:''}</div>`)}</div></details>`
 }
 function onLetter(s,e,old=false){
  const z=e.evenings,a=z?.memory
  if(!a)return ''
  const body=`${item(a.icon,36)}<span class="grow"><small>${a.pinned?'직접 고른 추억':'아이가 고른 추억'} · ${Y.age(s,a.day,true)}</small><b>${h(a.title)}</b></span>`
  return old?`<div class="onLetter">${body}</div>`:btn('familyView:'+a.id,body+ico('right',16),'onLetter')
 }
 function reunion(s,e){
  const q=e.evenings?.recovery
  return q?`<div class="reunionNote"><div>${item('calendar',31)}<span><b>${h(q.title)}</b><small>${date(s,q.from,true)}에 미룬 약속 · ${date(s,q.d,true)}에 함께한 날</small></span></div><p>“${h(q.message)}”</p></div>`:''
 }
 Object.assign(U,{familyPanel,familyStage,familyResultPanel,familyTiles,archivePlays,onLetter,reunion})
})(globalThis.YugaUI,globalThis.Yuga);
