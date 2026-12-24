/* 같은 보기를 읽는 자동 부모와 재생. 언제든 사람에게 차례를 돌려줄 수 있다. */
'use strict';
((Y)=>{
 const {cap,one,draw,record,merge,acts,terrain,roles,menus,pacts,arcs,arr,quote,ready,view,gameAuto,gameNames,preset,summarize,price,top,wish,apply,match,all}=Y
 const styles={
  read:['같이 버티기','지금 힘든 사람과 쌓인 일을 먼저 살펴요.'],
  child:['아이 편에서','아이가 오래 좋아한 놀이와 나눈 약속부터 챙겨요.'],
  rest:['쉬는 날부터','두 사람의 기운을 먼저 채우고 바쁜 주를 줄여요.'],
  save:['살림 먼저','반차와 지출을 아껴 나중의 돌봄에 써요.']
 }
 // A preference breaks close calls. Urgent needs and the priorities chosen by the player take precedence.
 const voices={
  hands:['먼저 나누는 편','“그럼 반씩 하자. 남은 건 둘이 보면서 정하고.”','서로 맡을 일부터 나누면 좋겠어요.'],
  hush:['끝까지 듣는 편','“마저 얘기해. 오늘은 여기 좀 더 앉아 있자.”','잠깐 기다리면서 한숨 돌려요.'],
  town:['먼저 말을 거는 편','“같이 해 볼 사람, 내가 한번 알아볼게.”','지금 만난 사람과 다음에도 함께할 수 있어요.'],
  work:['앞날을 챙기는 편','“잠깐, 나 달력부터 꺼내 볼게.”','미리 시간을 맞춰 두면 마음이 좀 놓일 것 같아요.']
 }
 function character(s){return one(s,'partner.temper',Object.keys(voices))}
 function draft(s,way='read'){
  const p=s.points,low=Math.min(p.a,p.b),want=wish(s)
  let dir='share',role='beside',reason='아이와 지낼 저녁과 서로 쉴 날을 나눴어요.',fundRate=s.m>=12&&p.cash>=180?10:0
  if(way==='random')return {board:preset(s,one(s,'dir'+s.m,Object.keys(Y.stances)),one(s,'r'+s.m,Object.keys(roles)),one(s,'bank'+s.m,[0,5,10,20,35])),reason:'자동 검사'}
  if(way==='child'){dir='love';reason='요즘 '+menus[want][0]+'에 마음이 가나 봐요.'}
  if(way==='rest'){dir='easy';role='week';reason='둘 다 쉴 시간이 필요해요.'}
  if(way==='save'){dir='easy';role='earn';fundRate=p.cash>100?20:0;reason='다가오는 돌봄에 쓸 돈을 모아 볼게요.'}
  if(way==='read'){
   if(low<52||p.rest<40){dir='easy';role='week';reason=low<52?'두 사람 중 한쪽의 기운이 절반 안팎이에요.':'조금 덜 바쁜 주를 보내요.'}
   else if(p.pair<49){dir='share';role='week';reason='둘이 오래 얘기한 게 언제였는지 모르겠어요.'}
   else if(p.bond<53||s.m>20&&p.rest>65){dir='love';reason='좋아하는 놀이를 다시 할 틈이 있어요.'}
   else if(!s.help.service&&s.m>=6){role='link';reason='먼저 만난 사람이 있으면 복직이나 방학에 부탁할 수 있어요.'}
   else if(!s.help.flex||Math.min(p.aWork,p.bWork)<40){role='flex';reason='근무를 바꿔 줄 사람을 미리 정리해요.'}
   else if(p.rest>64&&low>68&&p.net<2&&s.m>=5){dir='out';role='link';reason='이번에는 이웃도 만나 볼 여유가 있겠어요.'}
   if(p.cash<160&&low>=39){dir='easy';role='earn';reason='통장에 두 달치 여유를 다시 만들어요.'}
  }
  if(way==='child'&&low<25)role='week'
  if(way!=='save'&&way!=='random'&&p.cash<95&&low>=38){
   dir='easy';role='earn';fundRate=0
   reason='쓸 수 있는 돈이 얼마 안 남았어요. 약속을 줄이고 이번에는 추가 근무를 넣어요.'
  }
  if(s.m>=72)fundRate=p.cash>240?5:0
  const b=preset(s,dir,role,fundRate)
  if(s.m>=5&&low>42&&p.cash>=130&&way!=='save'&&draw(s,'invite.'+s.m)<(way==='rest'?.29:.64)){
   const k=one(s,'curious.'+s.m,Y.interests)
   const day=way==='rest'?5:b.slots[4]==='pair'?5:4
   if(!Y.available(s,k,day,b.slots)&&!b.slots.includes(k)&&b.slots[day]!=='pair'){
    b.slots[day]=k
    reason+=' '+menus[k][0]+'도 한 번씩 해 볼게요.'
   }
  }
  if(s.trouble&&way==='read'){
   const a=arcs[s.trouble.key]
   if(a.plan==='pair')b.role='week'
   if(a.plan==='work')b.role='flex'
   if(a.plan==='save'){b.role='earn';b.slots=['home','self','book','mate','pair','sound','home']}
   if(a.plan==='rest'){b.slots[0]='home';b.slots[6]='home'}
   if(a.plan==='share'){b.slots[1]='self';b.slots[3]='mate'}
   if(['sound','walk','meet'].includes(a.plan))b.slots[4]=a.plan
   if(a.second==='book'||a.second==='meet')b.slots[5]=a.second
   reason='‘'+a.title+'’ 때문에 '+a.hint
  }
  if(way==='read'){
   const j=Y.duty(s)
   if(j&&s.serviceTerm.met<s.serviceTerm.target){
    if(j.check==='work'&&!['earn','flex'].includes(b.role))b.slots[6]='work'
    if(j.check==='share'){b.slots[1]='self';b.slots[3]='mate'}
    if(j.check==='play'&&summarize(s,b).play<2){b.slots[0]='book';b.slots[6]='sound'}
   }
   for(let promise of s.contracts){
    const z=Y.summarize(s,b)
    if(Y.matches(z,promise.key))continue
    const k=promise.key
    if(k==='share'){b.slots[1]='self';b.slots[3]='mate'}
    else if(k==='rest'){b.slots[2]='home';b.slots[6]='home'}
    else if(k==='save'){b.slots=b.slots.map(x=>Y.menus[x][3]>2?'home':x)}
    else if(Y.menus[k]&&!Y.available(s,k,4,b.slots))b.slots[4]=k
   }
   if(p.a<35)b.slots[1]='self'
   if(p.b<35)b.slots[3]='mate'
   if(low<29&&p.cash>190)b.slots[6]='aid'
  }
  if(Y.artActive(s)&&way!=='save'){
   const t=s.studio
   if(t.way===0)b.slots[4]=t.key
   if(t.way===1)b.slots[5]=t.key==='meet'?'make':'meet'
   if(t.way===2)b.slots[0]=b.slots[6]='home'
   reason='아이가 준비하는 전시회에 맞춘 저녁을 넣었어요. '+Y.hintArt(t.key,t.way)
  }
  for(let [i,k] of b.slots.entries())if(Y.available(s,k,i,b.slots))b.slots[i]='home'
  return {board:b,reason}
 }
 function forecastCost(s,o,r,way){
  const d=o.delta,p=s.points,weights={}
  let sum=0,parts=[]
  const w=way==='read'
  for(let k in d){
   let n=d[k],a=p[k],wt=1
   if(['a','b','rest','bond','pair','aWork','bWork'].includes(k)){
    wt=Math.max(.29,1+(57-a)*(w?.043:.026))
    if(a>92&&n>0)wt*=.2
    if(a<8&&n<0)wt*=1.4
    if(['aWork','bWork'].includes(k))wt*=.71
    if(way==='rest'&&['a','b'].includes(k))wt*=2.6
    if(way==='child'&&['bond','rest'].includes(k))wt*=3.1
   }else if(k==='cash')wt=way==='save'?1.12:cap(.55-(a-100)*.001,.13,1.8)
   else if(k==='net'||k==='kin')wt=cap(5-a,.65,5)
   else if(k.endsWith('Off'))wt=way==='save'?8:a<3?6:2.8
   else wt=way==='child'?1.36:k===top(s)?.72:.33
   const val=wt*n
   parts.push({k,v:val,n});sum+=val
  }
  sum-=o.heat*(w?1.22:.51)
  sum-=o.risk*.086
  if(o.promise&&s.board)sum+=Y.matches(summarize(s),o.promise)?3.2:-2
  if(o.flag&&!s.flags[o.flag])sum+=1.2
  if(o.help&&!s.help[o.help])sum+=2.4
  if(o.flag==='contact'&&s.home==='close')sum+=10
  if(o.code==='B'&&p.b<p.a-30)sum-=2
  if(r.slot==='offerWork'||r.slot==='midWork'){
   const j=Y.dutyPlans[o.pick],energy=Math.min(p.a,p.b)
   sum+=j.pay*(way==='save'||p.cash<200?.57:.16)-j.late*(way==='rest'||energy<39?.19:.042)
   if(s.board&&Y.dutyMatch(j,summarize(s)))sum+=3
  }
  if(['studio','adjustStudio'].includes(r.slot)&&s.board&&Y.artMatch(Y.idea(s),o.pick,Y.summarize(s)))sum+=10
  if(['careReply','breakReply'].includes(r.slot)&&r.when?.some(v=>v.startsWith('offer='))&&o.pick===0){
   sum+=s.points.kin<2||Math.min(p.aOff,p.bOff)<3||way==='save'?11:4
  }
  if(r.slot==='breakApply'&&o.pick!==2&&p.cash<180)sum+=5
  if(r.tone==='joy'&&o.bonus)sum+=1.75
  const good=parts.filter(x=>x.v>0).sort((a,b)=>b.v-a.v)[0]
  let reason=o.heat<-3&&w?'이어지는 부담을 지금 조금 덜어요.':o.flag==='contact'?'먼저 등록하면 급한 날 한 분 더 올 수 있어요.':o.promise&&s.board&&Y.matches(summarize(s),o.promise)?'지금 저녁 계획으로 이 약속을 지킬 수 있어요.':o.help?'다음에 일정이 겹칠 때를 준비해 둬요.':good?({a:'내가 쉴 틈이 조금 더 생겨요.',b:'배우자에게 잠깐 쉴 시간을 줘요.',rest:'아이에게 조금 느슨한 시간이 필요해요.',bond:'함께하는 시간을 지켜요.',pair:'두 사람끼리 얘기할 틈이 생겨요.',net:'동네에 다음에 만날 사람이 생겨요.',kin:'가족과 시간을 먼저 맞춰 놓아요.',cash:'통장에 남길 돈을 챙겨요.',aWork:'내 업무 여유를 남겨 둬요.',bWork:'배우자의 일을 넘겨 둘 수 있어요.'}[good.k]||'아이가 관심을 보인 '+terrain[good.k]+' 쪽으로 가 봐요.'):'지금 가진 시간 안에 나눠 할 수 있어요.'
  const kind=character(s)
  const own=Y.methods[kind][o.code]
  if(own){
   const bias=way==='read'?4.75:way==='child'?3.6:2.85
   sum+=bias*Math.min(1.2,own)
   if(!o.help&&!o.promise&&!(o.heat<0)&&o.flag!=='contact'&&(!good||good.v<bias*own))reason=voices[kind][2]
  }
  if(way==='save'&&Y.methods.work[o.code])sum+=4.5*Y.methods.work[o.code]
  if(way==='child'&&o.bonus){
   sum+=2.4+(s.traits[Y.natural[o.bonus]]||0)*.029
   if(o.bonus===s.board?.want)sum+=1.8
  }
  return {v:sum,reason}
 }
 function recommend(s,way='read'){
  const p=s.prompt
  if(!p)return null
  if(p.kind==='plan'){const z=draft(s,way);return {kind:'plan',value:z.board,reason:z.reason}}
  if(p.kind==='story'){
   let v=view(s),open=v.options.filter(k=>!k.why)
   if(way==='random')return {kind:'story',value:one(s,'choice.'+v.id,open).i,reason:'자동 검사'}
   let rank=open.map(o=>{
    let w=forecastCost(s,o,v,way)
    return {v:w.v+draw(s,'taste.'+v.id+'.'+o.i)*3.8,value:o.i,reason:w.reason,kind:'story'}
   })
   return rank.sort((a,b)=>b.v-a.v)[0]
  }
  if(p.kind==='game')return {kind:'game',value:gameAuto(s),reason:'아이 손이 가는 쪽을 먼저 볼게요.'}
  if(p.kind==='rota'){
   let j=arr(s)
   return {kind:'rota',value:Y.suggested(s,j,way),reason:'비는 시간 없이, 이어 맡을 수 있는 시간을 먼저 맞췄어요.'}
  }
 }
 function important(s,p=s.prompt){
  if(!p)return false
  if(p.kind!=='story')return true
  const v=all[p.id]
  return s.d===0||v.origin==='arc'&&(/\.0$|\.4/.test(v.id))||Y.isFestival(v.slot)||['spit','feeding','night','relayNight','leave','wait','return','center','carestart','sickcall','recover','talk','late','word','size','kind','offerKind','joinKind','newclass','notice','schoolcare','careReply','breakApply','breakReply','studio','adjustStudio','showcase','offerWork','midWork','endWork','winter','confirm','eve','lunch','vacation','second'].includes(v.slot)
 }
 function act(s,decision,by='auto'){
  if(s.prompt?.kind!==decision?.kind||!s.prompt)return false
  const d=decision.value
  if(decision.kind==='story')return Y.choose(s,d,by)
  if(decision.kind==='game')return Y.playGame(s,d,by)
  if(decision.kind==='plan')return Y.prepare(s,d)
  if(decision.kind==='rota')return Y.settle(s,d,by)
  return false
 }
 const auto=(s,way='read')=>act(s,recommend(s,way),way)
 function optionsOf(s){let {seed,kid,job,home,parent,dob,name,turn,previous}=s;return {seed,kid,job,home,parent,dob,name,turn,previous}}
 function save(s){
  const z={game:'yuga',version:3,options:optionsOf(s),actions:s.actions,positions:s.positions,tick:s.tick,d:s.d,prompt:s.prompt?.kind||'',stage:s.stage,...(s.prompt?.key==='exhibit'&&s.prompt.draft?{draft:s.prompt.draft}:{})}
  return JSON.parse(JSON.stringify(z))
 }
 function replay(z){
  if(!z||z.game!=='yuga'||z.version!==3||!z.options||!Array.isArray(z.actions)||z.actions.length>4096)throw Error('육아 1회차 저장본이 아니에요.')
  const o=z.options
  if(typeof o.name!=='string'||!/^[가-힣a-zA-Z]{1,6}$/.test(o.name)||!['아빠','엄마'].includes(o.parent)||!['bomi','maru'].includes(o.kid)
    ||typeof o.job!=='string'||!Object.hasOwn(Y.jobs,o.job)||typeof o.home!=='string'||!Object.hasOwn(Y.homes,o.home)
    ||!Number.isInteger(o.seed)||o.seed<1||o.seed>999999||!Number.isInteger(o.turn)||o.turn<1||o.turn>9999||typeof o.dob!=='string')throw Error('저장본의 가족 설정이 맞지 않아요.')
  if(!Array.isArray(o.previous)||o.previous.length>2000||!o.previous.every(k=>typeof k==='string'&&Object.hasOwn(all,k)))throw Error('이전 가족 기록을 확인해 주세요.')
  const s=Y.start(o)
  if(z.d<0||z.d>s.finish||!Number.isInteger(z.d))throw Error('저장 날짜가 맞지 않아요.')
  if(!Number.isInteger(z.tick)||z.tick<1||z.tick>2000||!Array.isArray(z.positions)||z.actions.length!==z.positions.length)throw Error('저장한 순서가 맞지 않아요.')
  function progress(d,tick){
   if(!Number.isInteger(tick)||tick<s.tick||tick>z.tick)throw Error('저장한 순서가 맞지 않아요.')
   while(s.tick<tick&&!s.prompt&&s.stage==='running')Y.advance(s)
   if(s.tick!==tick||s.d!==d)throw Error('기록을 이어갈 수 없는 날짜예요.')
  }
  for(let [index,action] of z.actions.entries()){
   if(!Array.isArray(action))throw Error('저장된 선택을 다시 확인해 주세요.')
   let [kind,d,a,b,c]=action
   const length={story:5,game:5,rota:4,plan:4,fund:3,tile:3,keep:3,more:2}
   if(typeof kind!=='string'||!Object.hasOwn(length,kind)||action.length!==length[kind]||!Number.isInteger(d)||d<s.d||d>z.d)throw Error('저장된 순서가 맞지 않아요.')
   progress(d,z.positions[index])
   const by=v=>{
    if(!['me','auto','read','rest','save','child','random'].includes(v))throw Error('저장된 선택 방식이 맞지 않아요.')
    return v
   }
   let done=false
   if(kind==='story'&&s.prompt?.id===a&&Number.isInteger(b))done=Y.choose(s,b,by(c))
   if(kind==='plan'&&typeof b==='boolean'&&a)done=Y.prepare(s,a,b)
   if(kind==='rota')done=Y.settle(s,a,by(b))
   if(kind==='game'&&s.prompt?.key===a)done=Y.playGame(s,b,by(c))
   if(kind==='keep')done=Y.chooseStamp(s,a)
   if(kind==='tile')done=Y.turnTile(s,a)
   if(kind==='more')done=Y.stepOn(s)
   if(kind==='fund'&&Number.isSafeInteger(a)&&a>0&&a<=s.points.fund)done=Y.withdraw(s,a)
   if(!done)throw Error('가족 기록을 읽을 수 없어요. '+s.actions.length+'번째 선택')
  }
  progress(z.d,z.tick)
  if(z.draft!==undefined){
   if(s.prompt?.key!=='exhibit'||!Y.validPins(s,z.draft,true))throw Error('전시회 그림을 읽을 수 없어요.')
   s.prompt.draft=z.draft
  }
  if((s.prompt?.kind||'')!==z.prompt||s.stage!==z.stage)throw Error('저장한 위치가 달라요.')
  return s
 }
 Object.assign(Y,{styles,voices,character,draft,forecastCost,recommend,important,act,auto,optionsOf,save,replay})
})(globalThis.Yuga);
