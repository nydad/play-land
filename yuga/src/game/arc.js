/* 집마다 무엇이 오래 걸리는지는 다르다. 한 번에 한 가지, 주 단위로 풀어 간다. */
'use strict';
((Y)=>{
 const {all,cap,draw,record,apply,pick,test,open,summarize,merge,whose,age}=Y
 const sets={
  dawn:['새벽 3시 당번',1,7,'rest','share','교대할 밤을 나누고 쉬는 날을 만들어요.',{a:-.57,b:-.56},['sense>60','rhythm<44','night','a<38','b<38']],
  bridge:['출근일은 다가오는데',8,14,'work','share','인계할 동료와 서로 쉴 저녁을 확보해요.',{aWork:-.68,bWork:-.64,a:-.24},['leave=0','!service','hybrid','aWork<45']],
  door:['문 앞에서 도는 발',13,25,'rest','book','작별 인사와 돌아오는 시간을 일정하게, 짧게 쉴 놀이도 넣어요.',{rest:-.85,a:-.33},['adapt<42','approach<50','rest<38'],'join'],
  plate:['저녁 한 그릇',18,34,'pair','rest','식사 앞뒤로 바쁜 약속을 줄이고 어른끼리 대화해요.',{a:-.42,bond:-.44},['texture<50','strain','noisy']],
  granny:['할머니도 약속이 있다',19,57,'share','meet','가족 말고도 부탁할 곳을 만들고 교대해요.',{pair:-.54,b:-.36},['close','flag.contact','kin<2'],'grand'],
  bank:['통장에서 새는 돈',18,61,'save','work','한 주 지출을 5만 원 이내로 줄이거나 일을 정리해요.',{cash:-6,pair:-.34},['lean','debt','cash<165','dir=out']],
  twojobs:['이번 달엔 누가 쉴까',22,53,'pair','share','서로 쉬는 날과 둘이 얘기할 밤을 잡아요.',{pair:-.85,a:-.24,b:-.18},['pair<52','a<38','b<38','shift']],
  hurry:['늘 한 명만 먼저 가는 회의',30,65,'work','pair','업무를 인계하고 저녁에 내일 일정을 맞춰요.',{aWork:-1,bWork:-.45,pair:-.31},['hybrid','aWork<40','bWork<36','role=earn']],
  sand:['놀이터의 두 사람',34,57,'meet','book','교사와 친구를 천천히 만나고 조용히 들을 시간도 남겨요.',{rest:-.43,bond:-.39},['approach<45','move>63','meet']],
  torch:['꺼지지 않는 화면',40,62,'walk','pair','바깥놀이와 두 어른이 얘기할 시간을 잡아요.',{bond:-.56,a:-.32},['strain','bond<43','hybrid','focus>66']],
  show:['무대에 서고 싶은 걸까',50,66,'sound','rest','노래로 놀되 조용한 저녁을 중간에 둬요.',{rest:-.72,b:-.28},['sense>55','sound','approach<42']],
  schoolroad:['돌아오는 길의 작은 용기',74,94,'walk','book','같이 걷는 시간과 이야기를 들을 날을 남겨요.',{bond:-.53,rest:-.52},['adapt<52','approach<53','sense>57'],'school']
 }
 const arcs=Object.fromEntries(Object.entries(sets).map(([key,[title,lo,hi,plan,second,hint,load,signals,needs]])=>[key,{key,title,lo,hi,plan,second,hint,load,signals,needs}]))
 function whenReady(s,a,z){
  return !!all[a.key+'.0']&&!s.arcs.some(r=>r.key===a.key)&&s.m>=a.lo&&s.m<=a.hi&&(!a.needs||test(s,a.needs,'',z))
 }
 const pressure=(s,a,z)=>a.signals.reduce((n,k)=>n+Number(test(s,k,a.key,z)),0)
 function startArc(s,a,z){
  const pts=pressure(s,a,z)
  s.trouble={key:a.key,title:a.title,start:s.d,w:s.w,elapsed:0,heat:Math.min(73,47+pts*5+Math.floor(draw(s,'heat.'+a.key)*10)),stage:0,next:s.w,peak:0,path:'',decisions:[],help:0}
  s.trouble.peak=s.trouble.heat
  open(s,all[a.key+'.0'],null,a.hint)
  return true
 }
 function offerArc(s,gap,room){
  const t=s.trouble
  if(t){
   if(s.w<t.next)return false
   let win=t.heat<=37
   if(t.stage===4&&!win&&t.elapsed<17)return false
   const a=arcs[t.key],p=t.decisions.at(-1),suffix=t.stage===4?(win?'a':'b'):t.stage===2?(t.heat<52?'a':'b'):t.path
   const next=all[t.key+'.'+t.stage+suffix]
   if(!next)throw Error('고비 원고가 없어요 '+t.key+' '+t.stage+' '+suffix)
   if(s.m<next.lo&&!Y.earlyCalendar(s))return false
   const when=Y.dayFor(s,next,s.d)
   if(when!==s.d&&when<s.nextWeek&&when<(s.after?s.finish:s.entry)-2){
    s.nextVisit=when
    return false
   }
   if(when!==s.d)return false
   open(s,next,whose(s,p.id),a.hint)
   return true
  }
  if((s.lastArcEnd>=0&&s.w-s.lastArcEnd<25)||room<5||gap<6||s.d<59||(s.after?s.finish:s.entry)-s.d<150)return false
  const z=summarize(s),active=Object.values(arcs).filter(a=>whenReady(s,a,z)&&Y.dayFor(s,all[a.key+'.0'],s.d)===s.d&&!(a.key==='schoolroad'&&(Y.recess(s)||s.finish-s.d<228)))
  if(!active.length)return false
  const a=pick(s,'big.'+s.w,active,a=>.35+pressure(s,a,z)*.47+1/(a.hi-s.m+1)+(s.previous.includes(a.key+'.0')?0:1.2))
  let prob=.075+.09*pressure(s,a,z)+Math.max(0,s.w-s.lastArcEnd-38)*.009
  if(s.previous.includes(a.key+'.0'))prob*=.73
  if(draw(s,'lesson.'+s.w)>Math.min(.92,prob))return false
  return startArc(s,a,z)
 }
 function arcWeek(s,z,forecast){
  const t=s.trouble,a=arcs[t.key]
  let helped=Number(Y.matches(z,a.plan))+Number(Y.matches(z,a.second))
  t.elapsed=s.w-t.w
  let change=helped===2?-2.7:helped===1?-.8:2.4
  if(z.busy>=5||z.work>=4)change+=1.2
  if(s.support.tight>s.w)change+=1
  if(a.key==='dawn'&&s.support.night>s.w)change-=1.5
  if(a.key==='bank'&&s.board.role==='earn')change-=1.4
  if(a.key==='granny'&&s.board.role==='link')change-=1.35
  if(forecast&&t.elapsed>17)return {}
  t.heat=cap(Y.round(t.heat+change),5,95)
  t.peak=Math.max(t.heat,t.peak)
  if(helped)t.help++
  const factor=t.heat>70?1.5:t.heat<32?.54:1
  return Object.fromEntries(Object.entries(a.load).map(([k,v])=>[k,k==='cash'?Math.round(factor*v):v*factor]))
 }
 function chooseArc(s,r,o,changes){
  let t=s.trouble
  if(!t)throw Error(r.id+' 진행 중인 고비가 없어요')
  const old=t.heat
  t.decisions.push({id:r.id,i:o.i,d:s.d,heat:old})
  if(t.stage===4){
   const win=r.id.endsWith('a')
   const delta=win?{pair:5,bond:3,a:4,b:4}:{a:-4,b:-3,pair:-2}
   const real=apply(s,delta)
   if(!win)s.support.tight=s.w+5
   s.arcs.push({...t,end:s.d,win,outcome:r.title,last:o.echo})
   s.lastArcEnd=s.w;s.trouble=null
   changes.push(win?'함께 풀었다. 두 사람 모두 한숨 돌린다.':'다른 방법으로 일단락했다. 밀린 일을 정리하려면 4주 정도 더 걸릴 것 같다.')
   return real
  }
  t.path=o.method||((o.i===0||o.i===2&&o.heat<0)?'a':'b')
  t.heat=cap(Y.round(old+(o.heat||0)),5,95);t.peak=Math.max(t.heat,t.peak)
  t.stage++;t.next=s.w+3
  if(t.stage===4)t.next=Math.max(t.w+12,t.next)
  changes.push('부담 '+Math.round(old)+' → '+Math.round(t.heat)+' · '+arcs[t.key].hint)
 }
 Object.assign(Y,{arcs,whenReady,pressure,startArc,offerArc,arcWeek,chooseArc})
})(globalThis.Yuga);
