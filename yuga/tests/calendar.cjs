'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict')
const n=Number(process.argv[2]||365),changes={},weektally=Array(7).fill(0),family=[],school=[],miss=[]
let checks=0,sampled=0,fevers=0,visitDays=[],odd=[]
for(let i=0;i<n;i++){
 const dob=Y.iso(Date.UTC(2026,0,1+(i*199)%365))
 let s=Y.start({dob,job:Object.keys(Y.jobs)[i%3],home:Object.keys(Y.homes)[Math.floor(i/3)%3],seed:9201+(i*1763)%973972,kid:i%2?'bomi':'maru'})
 assert.equal(Y.iso(s.birth),dob)
 const years=Y.yearbook(s)
 assert.equal(years[0].start,0);assert.equal(years.at(-1).end,s.finish)
 assert.equal(years.filter(t=>t.current).length,1)
 assert.equal(years.flatMap(t=>t.marks).length,15)
 assert.equal(years.flatMap(t=>t.checks).length,27)
 for(const [i,t] of years.entries()){
  if(i>0)assert.equal(t.start,years[i-1].end+1)
  for(const [d] of t.marks)assert.equal(Y.year(s,d),t.year)
  for(const m of t.checks)assert.equal(Y.year(s,m.d),t.year)
 }
 for(const job of Object.keys(Y.jobs)){
  const x=Y.start({job,dob}),parts=x.agenda.filter(Y.familyGame)
  assert.equal(parts.length,13)
  for(const item of parts){
   if(item.key==='bakery')assert.equal(Y.weekDay(x,item.d),item.occasion==='saturday'?5:4)
   if(item.occasion==='overtime'&&job==='shift')assert(Y.jobTimes(x,Math.floor((item.d-1)/7),61)[0]>=1140)
   if(['signal','wayhome','clockout'].includes(item.occasion))assert(Y.weekDay(x,item.d)<5&&!Y.holiday(x,item.d))
   if(item.occasion==='wayhome')assert.equal(Y.recess(x,item.d),'')
  }
 }
 assert.equal(Y.at(s,'D99')+1,100)
 assert.equal(Y.at(s,'D199')+1,200)
 assert.equal(Y.at(s,'D299')+1,300)
 assert.equal(Y.monthNo(s,s.entry)>=74,true)
 for(let m=1;m<106;m++){
  let d=Y.monthDay(s,m)
  assert.equal(Y.monthNo(s,d),m)
  assert.equal(Y.monthNo(s,d-1),m-1)
 }
 let future=s.agenda.filter(r=>r.kind==='mark')
 for(let v of future){
  if(Y.groups[v.key]){
   const rs=Y.groups[v.key],m=Y.monthNo(s,v.d)
   assert(rs.some(a=>a.lo<=m&&a.hi>=m),'월령 '+m+' '+v.key+' '+dob)
   checks++
  }
 }
 for(let k of ['visit','return','sickcall','carestart','entryRecord','schoolcare','lunch','buddy','second']){
  const row=future.find(r=>r.key===k)
  assert(row&&Y.weekDay(s,row.d)<=4,k+' '+dob)
 }
 let x=future.find(v=>v.key==='sickcall'),y=future.find(v=>v.key==='recover')
 assert(Y.weekDay(s,x.d)<4)
 assert.equal(y.d,x.d+1)
 if(i>=+(process.argv[3]||53))continue
 for(let guard=0;guard<600&&s.stage!=='end';guard++){
  if(s.stage==='entry'){Y.stepOn(s);continue}
  let p=Y.toNext(s)
  if(!p)continue
  if(p.kind==='rota'){
   let row=Y.arr(s)
   if(p.key==='school'||p.key==='break'){
    const key=p.key==='school'?'careReply':'breakReply'
    assert(s.chosen[key])
    let v=Y.all[s.chosen[key].id],offered=(v.when.find(x=>x.startsWith('offer='))||'').slice(6)
    assert.equal(row.seat,s.pick[key]===0?offered:'',v.id)
    assert.equal(row.club,!!row.seat)
    assert.equal(row.until,!row.club?0:row.seat==='center'?1020:900)
    if(p.key==='break'){
     assert.equal(Y.recess(s),'여름방학')
     assert(row.begin===540)
    }
   }
   if(p.key==='break')assert.equal(Y.weekDay(s),0)
   if(p.key==='start')assert(Y.weekDay(s)<5)
   if(p.key==='summer')assert.equal(Y.weekDay(s),2)
   const routes=Y.routes(s,row)
   assert(Y.settle(s,i%7?Y.one(s,'cal-roster.'+p.key,routes).values:row.periods.map(_=>'unpaid')))
  }else{
   const v=Y.view(s)
   if(v){
    const d=s.d,w=Y.weekDay(s)
    if(v.origin==='pool'){weektally[w]++;assert.equal(Y.dayFor(s,v,d),d)}
    if(['linked','reply','arc'].includes(v.origin)&&Y.dayFor(s,v,d)!==d)odd.push([i,v.id,w])
    if(v.slot==='sickcall'){fevers++;assert(s.chosen.carestart);assert(Y.weekDay(s)<4)}
    if(v.slot==='littleTurn')assert(s.traits.roll<35)
    if(v.slot==='lateStep')assert(s.traits.walk<18)
    if(v.slot==='twoWords')assert(s.traits.words<27)
    if(v.slot==='twohundred'){
     const at100=s.chosen.hundred,letter=!!Y.all[at100.id].options[at100.i].mods?.includes('g.pen')
     assert.equal(letter,['twohundred-1','tiny-200'].includes(v.id))
    }
    if(v.slot==='firstVisit')assert(d>=14&&d<=35)
    if(v.slot==='entryRecord')visitDays.push(s.m)
    if(v.slot==='lunch'){
     const expected={kin:'lunch-gran',sitter:'lunch-help',b:'lunch-other',unpaid:'lunch-day'}
     const a=s.flags.schoolNext==='club'?(s.flags.seat==='school'?'lunch-our':'lunch-1'):'lunch-2'
     assert.equal(v.id,expected[s.flags.schoolFirst]||a)
    }
    if(v.origin==='reply')assert(s.chosen[v.parent])
    if(v.origin==='pool'&&v.routes)assert(Object.keys(v.routes).length>=3)
    if(v.when?.includes('?school'))assert(s.d>=s.entry)
    if(v.when?.includes('?term'))assert(!Y.recess(s)&&s.d>=s.entry&&Y.workDay(s,d)===d)
    if(v.when?.includes('?weekday'))assert.equal(Y.workDay(s,d),d)
   }
   assert(Y.auto(s,i%4===1?'read':'random'))
  }
 }
 for(let k of ['first','hundred','twohundred','threehundred','thousand','dol','two','three','four','five','six','seven','eight','entry','back','careReply','breakApply','breakReply','entryRecord','meetingOne','firstTray','projectAfter','firstVisit','carestart','sickcall','recover'])assert(s.chosen[k],k+' 없음 '+dob)
 assert.equal(s.chosen.sickcall.d+1,s.chosen.recover.d)
 assert(s.chosen.kind.d<s.chosen.offerKind.d)
 assert(s.chosen.offerKind.d<s.chosen.joinKind.d)
 assert(s.chosen.joinKind.d<s.chosen.newclass.d)
 assert([0,1].includes(s.pick.joinKind))
 const other=s.pick.joinKind===1,route=s.pick.kind+'/'+s.pick.offerKind+'/'+s.pick.joinKind
 changes[route]=(changes[route]||0)+1
 assert.equal(s.flags.outside,other)
 assert.equal(s.chosen.summer.id==='summer-1',other)
 assert.equal(s.meetings.find(z=>z.key==='summer').periods[0].from,other?900:960)
 assert.equal(s.months.find(v=>v.m===60).ride,other?10:0)
 assert.equal(s.chosen.hundred.d,99)
 assert.equal(s.chosen.twohundred.d,199)
 assert.equal(s.chosen.threehundred.d,299)
 assert.equal(s.chosen.thousand.d,999)
 assert.equal(s.chosen.first.d,0)
 assert(s.chosen.carestart.d<s.chosen.sickcall.d)
 assert.equal(s.stage,'end')
 assert.equal(s.finish,s.d);assert.equal(s.reply.length,0)
 assert.equal(!!s.chosen.lateStep,s.traits.walk<18)
 assert.equal(!!s.chosen.littleTurn,s.traits.roll<35)
 assert.equal(!!s.chosen.twoWords,s.traits.words<27)
 assert.equal(s.photos.length,8)
 assert.equal(s.m,105)
 sampleCheck(s)
 function sampleCheck(s){
  const facts=s.decisions.map(c=>c.id)
  assert.equal(new Set(facts).size,facts.length,'반복 장면')
 }
 family.push(s.decisions.length);school.push(s.entryChoices)
 sampled++
}
console.log('kind',changes)
console.log('birthdays',n,'visits',checks,'finished',sampled,'calls',fevers,'before school check months',Math.min(...visitDays),Math.max(...visitDays))
console.log('before school/all',school.reduce((a,b)=>a+b)/sampled,family.reduce((a,b)=>a+b)/sampled,'surprise by weekday',weektally,'reply date exceptions',odd.length,odd.slice(0,14))
if(sampled>4)assert(weektally.every(Boolean))
assert.equal(odd.length,0)
