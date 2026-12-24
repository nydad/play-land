/* 인물 선택과 배치는 사건·장소·과거 시점에 맞춘다. */
'use strict';
((U,Y)=>{
 const {A,sprite,item,ico,bg,each,join,h,html}=U
 const spotNames={...Object.fromEntries(Object.entries(A).filter(([k])=>k.startsWith('place-')).map(([k,v])=>[k.slice(6),v.title]))}
 const adult=(s,k='self')=>(k==='self'?s.parent:s.partner)==='아빠'?'dad':'mom'
 function portrait(s,k='kid',n=38,mood=0,day=s.d,cls=''){
  if(['us','bank','group'].includes(k))return token(s,k,n,mood,day,cls)
  const m=Y.monthNo(s,day)
  const tag=k==='kid'?s.kid+(m<3?'N':m<14?0:m<36?1:m<73?2:3)+Math.min(mood,3):
    ['self','mate','mom','dad'].includes(k)?(['self','mate'].includes(k)?adult(s,k):k)+mood:'npc'+(Y.faces[k]??3)
  if(A['cast-'+tag])return sprite('cast-'+tag,n,cls+' portrait')
  return token(s,k,n,mood%8,day,cls)
 }
 function token(s,k='kid',n=38,mood=0,day=s.d,cls=''){
  const m=Y.monthNo(s,day)
  if(k==='kid')return sprite('face-'+s.kid+(m<14?0:m<36?1:m<73?2:3)+Math.min(3,mood),n,cls)
  if(['self','mate','mom','dad'].includes(k))return sprite('face-'+(['self','mate'].includes(k)?adult(s,k):k)+mood,n,cls)
  if(k==='us')return `<span class="twoPeople" style="--sz:${n}px">${portrait(s,'self',n*.79,mood,day)}${portrait(s,'mate',n*.79,mood,day)}</span>`
  if(k==='bank'||k==='group')return item(k==='bank'?'coin':'message',n)
  return sprite('face-npc'+(Y.faces[k]??3),n,cls)
 }
 function emote(s,k,v){
  const p=s.points,child=k==='kid',key=child?'rest':k==='self'?'a':'b'
  if(v?.tone==='hard'&&['food','fever','absence','bite','temper'].includes(v.topic))return child&&v.topic!=='temper'?3:2
  if(!child&&p[key]<30)return 3
  if(v?.tone==='joy')return 1
  if(v?.tone==='hard')return child&&s.m>=14?2:child?0:v.form==='call'?4:2
  if(!child&&s.alarms.pair)return 6
  if(p[key]<46)return child?3:2
  return child&&p.bond>80?1:0
 }
 const choose=(s,d,key,list)=>Y.one(s,'look.'+key+'.'+d,list.split(' '))
 const work='office train meeting workplace canteen lift commute late remote'.split(' ')
 const walk='street bus park market bread garden road stream bikelane crossing busstop green blossom sea leaves snow rainy yard taxi parkpm outside station trainroom mart field gate'.split(' ')
 const outside=[...walk,'camp','garden','picnic','pool','darkdoor']
 const onlyKid='cradle lap rock return cling finger hug hand wipe eat cake up high tie hugback dancebig milk'.split(' ')
 const mother='cradle rock cling hand eat up tie dancebig'.split(' ')
 const special='chair hundred twohundred threehundred dol flower'.split(' ')
 const needsWalk='finger boots speak doll step coat bubble dance'.split(' ')
 const act=(s,k,d)=>({kid:s.kid+'-',self:'person-'+adult(s),mate:'person-'+adult(s,'mate')})[k]+d
 function posture(s,m,v={},d=s.d){
  let given=v.pose,table=v.place||'living',t=v.topic
  // A floor-level sprite on an upright background can read as an infant
  // sitting alone. In the newborn period show the adult supporting them.
  if(m<3){
   if(['rock','milk','cradle','return'].includes(given))return given
   if(t==='food')return 'milk'
   if(t==='night'||t==='cry'||['sleep','startle','wail','cry'].includes(given))return 'rock'
   if(v.plan)return s.partner==='아빠'?'return':'cradle'
   return choose(s,d,v.id||t||table,'cradle return rock')
  }
  if(t==='fever')return m<6?'cradle':m<36?'warm':'sick'
  if(['four','five','six'].includes(v.slot))return 'cake'
  if(v.slot==='seven')return 'high'
  if(v.slot==='eight')return 'dancebig'
  const secret=v.id||t
  if(given&&(!A[s.kid+'-'+given]||given==='auto'))given=''
  if(given==='dol'&&v.slot==='dol')return A[s.kid+'-chair']?'chair':'dol'
  if(m<6&&['sit','crawl','alert','yawn','clap','peek','eat','bib','warm','sour','fist'].includes(given))given='cradle'
  if(given&&m<12&&['stand','speak','boots','point','step','doll','finger','cling','spoon','tantrum','blocks'].includes(given))given=m<6?'cradle':'sit'
  if(given&&m<36&&needsWalk.includes(given)&&!Y.canWalk({...s,m}))given=given==='finger'?'point':given==='boots'?'boots':given==='doll'?'cling':'blocks'
  if(given&&m>=36&&['point','speak','stand','spoon','temper','tantrum','blocks','boots','doll'].includes(given))given=({tantrum:'pout',point:'greet',speak:'greet',doll:'shy',blocks:'draw',boots:'rain'})[given]||'book'
  if(given)return given
  let joy=v.tone==='joy',hard=v.tone==='hard',isOut=walk.includes(table)
  if(m<8){
   if(t==='night')return hard?'rock':'sleep'
   if(t==='roll')return s.traits.roll>50?'roll':'tummy'
   if(t==='food')return m<6?'milk':'bib'
   return choose(s,d,secret,hard?'wail startle rock':joy?(m<6?'smile feet cradle':'smile feet fist cradle'):'tummy roll lap return')
  }
  if(m<18){
   if(['food','meal','allergy'].includes(t))return choose(s,d,secret,'eat bib sour')
   if(['fever','absence','health'].includes(t))return 'warm'
   if(t==='night')return 'yawn'
   if(hard)return choose(s,d,secret,'cry return alert')
   if(joy)return choose(s,d,secret,'peek clap sit crawl')
   return choose(s,d,secret,m>=12?'point stand blocks eat':'crawl peek lap sit')
  }
  if(m<36){
   if(['health','fever','absence'].includes(t))return 'warm'
   if(t==='night')return 'up'
   if(t==='meal')return 'spoon'
   if(t==='word')return 'point'
   if(hard)return choose(s,d,secret,'tantrum cling wipe')
   if(!Y.canWalk({...s,m}))return choose(s,d,secret,'blocks point cling up wheel')
   return choose(s,d,secret,isOut?'doll finger coat bubble':joy?'bubble dance speak wheel':'point boots blocks spoon doll')
  }
  if(['fever','health','absence'].includes(t))return 'sick'
  if(['teeth'].includes(t))return 'tooth'
  if(t==='shot')return 'band'
  if(table==='rainy')return 'rain'
  if(table==='snow')return 'sun'
  if(table==='bikelane')return 'bike'
  if(d>=s.entry-60){
   if(hard)return choose(s,d,secret,'tired nervous baggy hugback')
   if(isOut)return choose(s,d,secret,'bye hand school high paper')
   return choose(s,d,secret,joy?'show high paper dancebig hugback':'desk pack think book')
  }
  if(['meal','pretend'].includes(t))return joy?'chef':'book'
  if(t==='stage'&&joy)return 'jump'
  if(t==='creative')return 'draw'
  if(hard)return choose(s,d,secret,'shy sad pout hug')
  return choose(s,d,secret,isOut?'run race jump greet':joy?'cape greet jump draw':'book shy chef draw')
 }
 function body(id,x,height,base=5,flip=false,seq=0){
  let a=A[id];if(!a)return ''
  const desired=height/a.h,size=Math.min(1.11/(a.w||.7),desired/100)*100
  const offset=base-size*a.base
  return `<div class="actor ${seq===0?'front':'extra'}" style="left:${x}%;height:${size}%;bottom:${offset}%;--x-dir:${flip?-1:1};--ink:${a.w*80}%;--delay:${seq*.09}s"><i style="bottom:${a.base*100}%" class="shadow"></i>${sprite(id,'100%')}</div>`
 }
 const backdrop=(s,v,d)=>v.place&&spotNames[v.place]?v.place:'living'
 function cast(s,v,d=s.d,single=false){
  let m=Y.monthNo(s,d),table=backdrop(s,v,d),pose=posture(s,m,v,d),which=act(s,'kid',A[s.kid+'-'+pose]?pose:m<14?'cradle':m<36?'blocks':d<s.entry?'greet':'school')
  const focus=m<4||onlyKid.includes(pose)||special.includes(pose)
  const workMode=work.includes(table)
  const voice=v.voice,joy=v.tone==='joy',hard=v.tone==='hard',seed=v.id||v.topic||table
  if(workMode){
   let who=voice==='mate'&&v.form==='scene'?'mate':'self',phone=['call','chat'].includes(v.form)
   let frame=phone?1:['train','commute','lift'].includes(table)?0:table==='late'&&hard?4:5
   let a=act(s,who,frame)
   return body(a,phone?55:49,81,4,false)+((phone||v.topic==='fever')?`<span class="insetShot" style="${bg('place-'+(v.topic==='fever'?'naproom':m<16?'room':'playroom'))}">${body(which,50,80,5)}</span>`:'')
  }
  if(special.includes(pose)||['sleep','wail','smile','awake','startle','milk','tummy','roll','fist','feet'].includes(pose))return body(which,50,pose==='sleep'?61:70,8)
  if(onlyKid.includes(pose)){
   let solo=single||!['first','entry','carestart'].includes(v.slot)
   if(solo)return body(which,50,86,4,false)
   let other='person-'+(mother.includes(pose)?'dad':'mom')+(v.slot==='first'?3:0)
   return body(other,69,70,6,true,1)+body(which,42,84,4,false)
  }
  if(single)return body(which,50,m<18?70:78,6)
  const town={gran:1,gramps:2,nursery:3,teacher:4,guide:5,nurse:7,doctor:6,coach:9,pal:10,neighbor:11,staff:13,care:9}
  const other='person-town'+town[voice]
  if(A[other]&&!['call','chat','note','letter','bill'].includes(v.form)&&!['crib','night'].includes(table)){
   return body(other,66,78,7,true,1)+body(which,35,m<22?57:m<36?62:71,4)
  }
  const wantsBuddy=(m>=19&&['friends','pals','shy','bite','repair'].includes(v.topic))||['friend','friend2','classmate','seatmate'].includes(voice)
  let scene=Y.draw(s,'solo.'+seed+d),showBuddy=wantsBuddy||m>=25&&scene<.38&&['yard','park','field','stage','gate','club'].includes(table)
  if(showBuddy){
   const girl=voice==='friend'||voice==='classmate'||!['seatmate','friend2'].includes(voice)&&scene>.5
   const boy=!!(d>=s.entry-31||m>=60)
   const buddy=boy?(girl?4:5):(girl?(hard?2:0):table==='lunchroom'?3:1)
   return body('person-buddy'+buddy,66,66,8,true,1)+body(which,35,70,4,false)
  }
  const family=scene<.7||hard||v.voice==='mate'||v.voice==='us'||m<22
  let height=m<12?56:m<36?62:m<66?69:74
  if(!family)return body(which,50,76,6)
  const companion=voice==='mate'?'mate':scene>.38?'self':'mate'
  const workPose=table==='mart'||table==='market'?2:outside.includes(table)&&!hard?0:table==='wash'?7:['night','crib'].includes(table)?4:['book','think'].includes(pose)?6:3
  const pos=act(s,companion,workPose)
  return body(pos,65,78,6,true,1)+body(which,36,height,4)
 }
 function flecks(type,count=13,seed=34){
  return `<div class="flecks fx-${type}" aria-hidden="true">${join(Array.from({length:count}),(_,i)=>{
   const r=n=>Y.roll(seed,'dot.'+i+'-'+n)
   return `<i style="--fx:${Math.round(r(0)*104-2)}%;--fy:${Math.round(r(1)*78+4)}%;--speed:${(r(2)*3+3.45).toFixed(2)}s;--when:-${(r(3)*5.45).toFixed(2)}s;--drift:${Math.round(r(4)*112-56)}px;--alpha:${(.57+r(5)*.4).toFixed(2)}"></i>`
  })}</div>`
 }
 function seasonFx(s,place,d){
  if(place==='rainy'||place==='taxi')return 'rain'
  if(place==='snow')return 'snow'
  if(['party','studio','stage'].includes(place))return 'festival'
  if(['crib','night','sofa','late','darkdoor'].includes(place))return 'night'
  if(!outside.includes(place))return 'beam'
  return place==='leaves'?'fall':place==='blossom'?'spring':({봄:'spring',여름:'beam',가을:'fall',겨울:'snow'})[Y.seasonName(Y.stamp(s,d))]
 }
 function stage(s,v={},opts={}){
  const d=opts.d??v.d??s.d,small=!!opts.small,place=backdrop(s,v,d),season=seasonFx(s,place,d),stillName=opts.still||U.photoFor?.(s,v,d)
  const live=!!(opts.talk&&!small)
  const useShot=live&&(v.slot==='first'&&!opts.react||v.slot==='sickcall'&&!opts.react)?null:stillName
  const still=s.kid==='bomi'&&['again','tripath','craft','stepout'].includes(useShot)?useShot+'B':useShot
  const scene=still&&A['still-'+still]?'still-'+still:'place-'+place
  const label=spotNames[place]||'우리 집'
  const joy=v.tone==='joy',his=opts.occasion||Y.festivals[v.slot]
  const arts=scene.startsWith('still-')?'':opts.cast||(live?U.close(s,v,d,opts.react):'')||cast(s,v,d,opts.single)
  const badge=!small&&opts.caption!==false?`<div class="stageLabel">${item(work.includes(place)?'case':outside.includes(place)?'leaf':['night','crib','sofa'].includes(place)?'moon':['check','clinic','visit','healthcenter','ward'].includes(place)?'health':'home',19)}${h(label)}</div>`:''
  return `<div class="sceneBox ${small?'postcard':''} ${scene.startsWith('still')?'frameArt':''} ${opts.cls||''}" role="img" aria-label="${h(label+' · '+(v.title||s.name))}" style="${bg(scene)}">
   ${small||U.prefs.reduce?'':flecks(season,season==='rain'?37:12,s.seed+d)}
   <div class="people">${arts}</div>
   ${badge}
   ${!small&&his&&opts.caption!==false?`<b class="ribbon">${item('flower',22)}${h(his)}</b>`:''}
   ${!small&&joy&&!U.prefs.reduce?`<i class="shine s1"></i><i class="shine s2"></i><i class="shine s3"></i>`:''}
   ${opts.more||''}
  </div>`
 }
 function tiny(s,n=42){
  const key=s.d>=s.entry?'school':s.m>=36?'play':s.m>=14&&Y.canWalk(s)?'step':s.m>=8?'sit':'rest'
  return `<i class="bitKid ${s.kid}" aria-hidden="true" style="--dim:${n}px;--pace:${({school:950,play:850,step:1100,sit:1350,rest:2100})[key]}ms;background-image:url(${U.asset('tiny-'+key+'.png')})"></i>`
 }
 Object.assign(U,{spotNames,adult,portrait,token,emote,posture,body,cast,stage,tiny,flecks,seasonFx})
})(globalThis.YugaUI,globalThis.Yuga);
