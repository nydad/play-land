'use strict'
// Play all four options on all nine family days, without setting any unlock flags.
// Keep the game on the original action log when crossing each of the two endings.
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict')
const dates=['2026-02-13','2026-12-31','2026-07-01','2026-01-02']
const paths=[
 ['roar','relay','you','reader'],
 ['tape','playback','break','shop'],
 ['tape','playback','me','radio'],
 ['pass','date','break','renew','again'],
 ['roar','date','me','draw'],
 ['pass','order','you','draw'],
 ['roar','date','reprise','shop'],
 ['tape','actor','me','reader']
]
const opened=new Set(),finals=new Set(),routes=new Set(),prepared=new Set()
assert.equal(Y.familyPages.length,9)
for(const row of Y.familyPages){
 assert.equal(row.choices.length,4)
 assert.equal(row.choices.filter(c=>!c.plan.length).length,2)
}
const same=s=>{
 const copy=Y.replay(Y.save(s))
 for(const k of ['d','stage','tick','actions','positions','points','daysOut','through','prep','focus','mended','laterPlans','firstEnd','fullEnd']){
  assert.deepEqual(copy[k],s[k],k+' at '+s.d)
 }
}
function play(j){
 const route=paths[j],i=j%4
 const s=Y.start({name:j%2?'서준':'예나',parent:j%2?'아빠':'엄마',kid:j%2?'bomi':'maru',seed:j*1729+97,
  home:['lean','two','close'][j%3],job:['shift','commute','hybrid'][j%3],dob:dates[i]})
 assert.equal(Y.markFamily(s,'birds'),false)
 const bakery=s.agenda.filter(r=>r.key==='bakery')
 assert.deepEqual(bakery.map(r=>Y.weekDay(s,r.d)),[4,4,5,4])
 let a=0,b=0,first='',last='',locked=0
 while(s.stage!=='end'){
  if(s.stage==='entry'){
   assert.equal(a,7)
   assert.equal(s.firstEnd.evenings.memory.id,first)
   assert.equal(s.firstEnd.evenings.memory.pinned,true)
   assert(s.firstEnd.letter.includes(Y.say(s,Y.byMemory[first].letter)))
   assert(Y.whose(s,'sickcall'))
   same(s)
   assert(Y.stepOn(s));assert.equal(s.focus,'')
  }
  const p=Y.toNext(s)
  if(!p)continue
  if(p.kind==='plan'){
   let board=Y.preset(s,'share','week',0)
   const q=Y.readyToPlan(s)[i]
   if(q&&!q.reason&&q.possible){
    const before=JSON.stringify([s,board])
    const next=Y.adjustPlan(s,board,{aim:q.c.id})
    assert.equal(JSON.stringify([s,board]),before)
    if(next){
     assert(Y.planFits(Y.summarize(s,next),q.c.plan))
     assert.equal(next.aim,q.c.id)
     board=next
     prepared.add(q.c.id)
    }
   }
   if(j===7&&s.m===60)board=Y.preset(s,'share','week',0)
   if(j===3&&s.m<=3)board.slots=Array(7).fill('book')
   assert(Y.prepare(s,board))
  }else if(Y.familyGame(p)){
   const before=JSON.stringify(s),scene=Y.familyScene(s)
   assert.equal(Y.playGame(s,'__proto__'),false)
   assert.equal(Y.playGame(s,[]),false)
   for(const o of scene.options){
    if(o.locked){
     assert.equal(Y.playGame(s,o.id),false)
     locked++
    }else assert(Y.familyResult(s,p,o.id))
   }
   assert.equal(JSON.stringify(s),before)
   if(p.key==='family'){
    const c=scene.options[i]
    assert(!c.locked,p.occasion+' '+c.id+' '+j)
    if(c.picked)assert.equal(Y.gameAuto(s),c.id)
    assert.equal(p.occasion,Y.familyPages[a++].id)
    assert(Y.playGame(s,c.id))
    opened.add(c.id)
    if(a===1){
     first=c.id
     assert(Y.markFamily(s,c.id))
     assert(!Y.markFamily(s,c.id))
     assert(Y.markFamily(s,''));assert(Y.markFamily(s,c.id))
     const bad=Y.save(s);bad.actions.at(-1)[2]='quilt'
     assert.throws(()=>Y.replay(bad))
    }
   }else{
    if(p.occasion==='overtime'&&s.job==='shift')assert(Y.jobTimes(s)[0]>=1140)
    const id=route[b++]
    const result=Y.playGame(s,id)
    assert(result,'unavailable '+j+' '+p.occasion+' '+id)
    routes.add(p.occasion+'/'+id)
    if(result.moment.memento){
     last=result.moment.memento
     finals.add(last)
    }
   }
   if(a===8&&!s.focus)assert(Y.markFamily(s,last))
  }else assert(Y.auto(s,'read'))
 }
 assert.equal(a,9)
 assert.equal(b,route.length)
 assert.equal(Y.familyMoments(s).length,10)
 assert.equal(s.fullEnd.evenings.shelf.length,10)
 assert.equal(s.fullEnd.smiles,s.decisions.filter(r=>r.tone==='joy').length+10)
 assert.equal(s.studio.bakery,last)
 const pin=Y.artObjects(s).filter(p=>p.bakery)
 assert.equal(pin.length,1)
 assert(pin[0].line)
 assert(Y.autoPins(s)[1].some(q=>q[0]===pin[0].id))
 if(last==='draw'||last==='radio'){
  const icon=Y.bakeryEndings[last][1]
  const clash=Y.artObjects({...s,studio:{...s.studio,kept:{title:'서랍',line:'추억',icon}}})
  assert(clash.some(x=>x.title==='서랍'&&!x.bakery))
  assert(clash.some(x=>x.bakery&&x.id!==icon))
 }
 assert.equal(Y.artObjects(s).filter(q=>q.id===pin[0].id).length,1)
 assert.equal(s.fullEnd.evenings.memory.id,last)
 assert.equal(s.fullEnd.evenings.memory.pinned,true)
 const natural=Y.familyEnding({...s,focus:''},true)
 assert(natural.memory.day>=s.entry)
 assert(!natural.memory.pinned)
 assert(s.fullEnd.letter.includes(Y.say(s,Y.bakeryEndings[last][6])))
 assert(!Y.markFamily(s,''))
 if(s.fullEnd.key===s.firstEnd.key)assert.notEqual(s.fullEnd.title,s.firstEnd.title)
 for(const r of Y.familyMoments(s))assert.equal(s.crumbs.filter(k=>k.keeps===r.memento).length,1)
 if(j===3)assert(locked>0)
 same(s)
}
for(let j=0;j<paths.length;j++)play(j)
assert.equal(opened.size,36)
assert.equal(finals.size,4)
const s=Y.start({seed:355,job:'commute'})
while(s.prompt?.kind!=='plan'){if(s.prompt)assert(Y.auto(s));Y.toNext(s)}
const base=Y.preset(s,'easy')
const slot=Y.readyToPlan(s)[0]
assert(!Y.prepare(s,{...base,aim:'missing'}))
assert(!Y.prepare(s,{...base,retry:'book'}))
const ready=Y.adjustPlan(s,base,{aim:slot.c.id})
assert(ready);assert(Y.prepare(s,ready))
while(s.w<2){if(s.prompt)assert(Y.auto(s));else Y.advance(s)}
assert(Y.readyToPlan(s)[0].reason)
assert.deepEqual(Y.adjustPlan(s,base,{aim:slot.c.id}).slots,base.slots)
// Deliberately miss and reschedule the same promise. No second reward for a single completion.
Y.sign(s,'sound','같이 부르기로 한 노래')
for(let w=0;w<4;w++){s.w++;s.d+=7;Y.checkPromises(s,{how:{}})}
assert(Y.mayRetry(s,'sound'))
const again=Y.adjustPlan(s,base,{retry:'sound'})
assert(again);assert(Y.prepare(s,again,true))
assert(!Y.mayRetry(s,'sound'))
for(let w=0;w<4;w++){s.w++;s.d+=7;Y.checkPromises(s,Y.summarize(s))}
assert.equal(s.mended.filter(z=>z.key==='sound').length,1)
assert(!Y.mayRetry(s,'sound'))
assert(Y.familyEnding(s,false).recovery.message)
// At low cash the charged activities are removed before checking promises and artwork.
// Resting and saving never rewrite the player's board or erase the existing fund.
s.m=60;s.points.cash=1;s.points.fund=60
const busy=Y.preset(s,'out','beside',35)
busy.slots=['aid','aid','meet','walk','make','class','work']
const old=busy.slots.slice(),z=Y.summarize(s,busy)
assert.equal(z.cost,0);assert(!z.how.aid&&!z.how.class)
assert(Y.monthBill({...s,points:{...s.points,cash:-10}},60,busy).paused)
s.points.a=10
const f=Y.forecast(s,busy)
assert(f.summary.resting&&f.summary.busy<=2&&f.summary.saving)
assert.deepEqual(busy.slots,old)
assert.equal(s.points.fund,60)
assert.equal(Y.summarize(s,Y.rebound(s,busy)).cost,0)
console.log({pages:Y.familyPages.length,memories:opened.size,prepared:prepared.size,bakery:finals.size,choices:routes.size,runs:paths.length})
