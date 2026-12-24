/* 0~8세의 대화 장면. 정면 인물은 말할 때, 생활 동작은 행동을 볼 때에 쓴다. */
'use strict';
((U,Y)=>{
 const {A,item,h,join,bg,portrait,sprite,emote}=U
 const has=(list,t)=>list.split(' ').includes(t)
 const office=k=>has('office meeting workplace remote train commute lift canteen late',k)
 const adults=k=>has('self mate mom dad',k)
 const trouble=t=>has('fever absence cry allergy',t)
 const closeup='tummy roll stand step firstwalk finger sleep boots bib eat spoon point blocks clap peek show dance chair hundred twohundred threehundred dol high hand hug wipe hugback dancebig tie flower jump draw race cape band tooth pack school'.split(' ')
 const teaching='teacher nursery guide nurse gran gramps doctor coach care'.split(' ')
 function drawing(s,k,m,v,react=false){
  const kind=v.form||'scene',tone=v.tone||'life',busy=office(v.place),bad=tone==='hard'&&!react,joy=tone==='joy'||react&&s.latest?.delta?.bond>0,night=has('night crib',v.place),call=kind==='call',child=k==='kid'
  const salty=Y.roll(s.seed,(v.id||v.title)+'-'+k),base=emote(s,k,v)
  const direction=!react&&v.when?.find(tag=>tag.startsWith(child?'mood=':adults(k)?'adult=':'guest='))
  if(direction)return +direction.split('=')[1]
  if(adults(k)){
   if(!react&&v.slot==='carestart'&&s.traits.approach<50)return 2
   const both=v.slot==='first'||v.slot==='entry'||v.slot==='eight'
   if(both)return m>=73?19:k==='self'||s.parent==='아빠'&&k==='dad'?7:1
   if(busy||call&&k==='self'&&!night&&v.place!=='table'&&v.place!=='room'){
    if(call)return joy?11:10
    return bad?9:8
   }
   if(night)return bad?(k==='mate'?13:12):joy?14:react||salty<.35?15:13
   if(m>=72&&(!bad||base!==3))return joy?17:bad?18:16
   if(bad&&k==='self'&&['pair','fight','fair'].includes(v.topic)&&salty>.63)return 6
   if(joy&&salty<.23)return 5
   if(bad&&salty>.8)return 4
   return react&&!bad?joy?1:0:base
  }
  if(child){
   if(v.slot==='first')return 3
   if(v.pose==='sleep'||(night&&v.topic!=='night'&&m<14))return 3
   if(!react&&v.slot==='carestart'&&s.traits.approach<50)return 2
   if(!react&&v.topic==='cling')return 2
   if(!react&&has('sick warm yawn sad',v.pose))return 3
   if(!react&&has('startle shy nervous',v.pose))return m>=36?4:0
   if(!react&&v.pose==='cry'||v.pose==='wail')return 2
   if(v.pose==='tantrum'||v.pose==='pout')return m>=36?7:2
   if(bad&&(trouble(v.topic)||v.pose==='sick'||v.pose==='warm'))return v.topic==='cry'?2:3
   if(joy)return m>=36&&salty<.36?5:1
   if(bad)return m>=36?(salty<.48?4:salty<.81?2:6):2
   if(m>=36&&salty<.24)return 4
   if(react)return 0
   return m>=36&&salty>.83?6:base
  }
  if(k==='nursery')return call?0:1
  if(k==='gramps')return joy?1:0
  if(k==='boss')return bad?0:1
  return bad?1:0
 }
 function stageHead(s,k,expression,d){
  const m=Y.monthNo(s,d),band=m<3?'N':m<14?'0':m<36?'1':m<73?'2':'3'
  const id=k==='kid'?s.kid+band+expression:adults(k)?(has('self mate',k)?U.adult(s,k):k)+expression:'npc'+((Y.faces[k]??3)+16*expression)
  if(A['cast-'+id])return sprite('cast-'+id,'100%','portrait')
  return portrait(s,k,'100%',k==='kid'?expression%4:expression,d)
 }
 function close(s,v,d,react){
  let m=Y.monthNo(s,d),k=v.voice||'self',tone=v.tone,pose=v.pose,t=v.topic,slot=v.slot
  const work=office(v.place),fixed=v.form==='call',atPhone=has('call chat note bill letter',v.form),festival=!!Y.festivals[slot],isKid=has('kid friend friend2 seatmate classmate',k)
  const seed=Y.roll(s.seed,'scene.'+v.id+d)
  if(!v.id||!v.options)return ''
  const inPerson=v.when?.includes('together')||slot==='carestart'
  if(!react&&!inPerson&&slot!=='first'&&(!atPhone&&!work&&(festival&&!['entry','eight'].includes(slot)||closeup.includes(pose)&&(seed<.53||has('walk roll four',slot)))||has('tummy roll',pose)&&v.voice!=='doctor'))return ''
  const heads=[],baby=m<3?65:m<14?70:m<36?74:m<72?83:89
  function add(w,x,H,mirror,front=false,mood=null){
   const frame=mood??drawing(s,w,m,v,react)
   const who=stageHead(s,w,frame,d)
   heads.push(`<span class="speaking ${front?'focusPerson':''}" style="--h:${H}%;--left:${x}%;--mirror:${mirror?-1:1};--pause:${heads.length*.065}s">${who}</span>`)
  }
  let fx='',split='',tip=''
  const sound=(icon,x,y=16)=>{fx=`<span class="cueBox" style="left:${x}%;top:${y}%">${item(icon,'100%')}</span>`}
  const pickTalk=(p,actor)=>{split=`<div class="splitOther" style="${bg('place-'+(A['place-'+p]?p:'room'))}"></div>`
   tip=`<span class="splitWhose">${h(Y.profile(s,actor))}</span>`}
  if(t==='fever'&&slot==='sickcall'&&!react){
   pickTalk('naproom','nursery')
   add('self',26,100,false,false,10);add('nursery',77,93,true,false,0);add('kid',59,55,false,true,m<14?2:3)
   sound('phone',50,12)
  }else if(atPhone&&!has('self us bank group kid',k)&&(!react||work)){
   const place=({mate:'living',gran:'kitchen',gramps:'living',boss:'office',staff:'office',service:'center',nursery:'playroom',teacher:'kindergarten',guide:'hall',nurse:'clinic',doctor:'visit',coach:'center',clerk:'center',care:'living',pal:'park',neighbor:'living'})[k]||'room'
   pickTalk(place,k)
   add('self',25,98,false);add(k,76,isKid?82:97,true)
   sound(fixed?'phone':v.form==='letter'?'letter':'message',50,19)
  }else if(work){
   add('self',29,100,false)
   if(k==='boss'||k==='staff'||k==='mate'&&v.form==='scene')add(k,73,97,true)
   else if(tone==='hard'||atPhone)sound(v.form==='bill'?'coin':'message',61,25)
  }else if(v.slot==='first'||v.slot==='entry'||v.slot==='eight'||k==='us'&&seed<.68&&!has('money pair pay work return',t)){
   add('mom',24,98,false);add('dad',77,99,true)
   add('kid',50,baby+1,seed>.49,true,v.slot==='first'?react?1:3:null)
   sound(tone==='hard'?'moon':'heart',50,v.slot==='first'?12:4)
  }else if(isKid||k==='self'||k==='mate'&&(seed<.55||t==='word')){
   if(isKid&&k!=='kid'){
    add('kid',30,baby+4,false);add(k,70,m<36?78:92,true)
   }else{
    add(k==='mate'?'mate':'self',28,98,false)
    add('kid',71,baby+3,true,true)
   }
   if(tone==='joy')sound(has('word sound music',t)?'note':'heart',51,13)
  }else if(teachers(k)){
   add(k,26,97,false)
   if(inPerson||tone==='hard'||seed>.42){
    add('self',75,95,true);if(m<=72||inPerson)add('kid',51,Math.min(baby-9,68),true,true)
   }else add('kid',71,baby,true)
  }else if(has('mate us group bank',k)){
   add('self',28,98,false);add('mate',72,96,true)
   if(atPhone)sound(k==='bank'?'coin':'message',50,14)
   else if(tone==='joy')sound('heart',50,10)
  }else{
   add('self',28,96,false);add(k,72,95,true)
  }
  return `<div class="sceneClose">${split}${heads.join('')}${tip}${fx}</div>`
 }
 function teachers(k){return teaching.includes(k)}
 Object.assign(U,{drawing,stageHead,close})
})(globalThis.YugaUI,globalThis.Yuga);
