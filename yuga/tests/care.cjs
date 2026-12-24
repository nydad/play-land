'use strict'
// Exercise the same predictions and suggestions shown by the UI. No
// inspecting, cancelling, saving or reopening may move the game forward.
const assert=require('node:assert/strict')
const Y=require('../src/tools/engine.cjs')
const result={offers:0,promises:0,previews:0,routines:0,protected:0,checks:0}
const preserved=s=>({
 date:[s.d,s.tick,s.w,s.m],stats:s.points,board:s.board,receipts:s.receipts,
 current:s.period,contracts:s.contracts,wants:Y.wish(s),taste:s.taste,
 choices:s.decisions.map(q=>[q.d,q.id,q.i,q.by]),notes:s.weeknotes.map(q=>[q.d,q.beat,q.night])})
const restore=s=>{
 const z=Y.save(s)
 const reopened=Y.replay(z)
 assert.deepEqual(preserved(reopened),preserved(s))
 assert.deepEqual(Y.save(reopened),z)
 result.checks++
}
for(const [seed,job,home,style] of [[1,'commute','two','read'],[75,'hybrid','close','rest'],[266,'shift','lean','save'],[5,'commute','close','child']]){
 const s=Y.start({seed,job,home,parent:seed%2?'아빠':'엄마',name:'다솜',dob:'2026-01-31'})
 assert.equal(s.taste,2)
 const old=Y.save(s)
 delete old.options.taste
 const oldGame=Y.replay(old)
 assert.equal(oldGame.taste,1)
 assert.equal(Y.replay(Y.save(oldGame)).taste,1)
 old.options.taste=42
 assert.throws(()=>Y.replay(old))
 let count=0
 while(s.stage!=='end'){
  assert(++count<1700)
  if(s.stage==='entry'){restore(s);assert(Y.stepOn(s));continue}
  if(!s.prompt)Y.toNext(s)
  const p=s.prompt
  if(!p)continue
  const decision=Y.recommend(s,style)
  if(p.kind==='plan'){
   const b=decision.value
   const before=JSON.stringify(s)
   const review=Y.periodReview(s)
   const proposal=Y.followWish(s,b)
   const plan=Y.forecast(s,b)
   assert.deepEqual(Y.forecast(s,b),plan)
   assert.deepEqual(Y.followWish(s,b),proposal)
   assert.equal(JSON.stringify(s),before)
   result.previews++
   if(s.m){
    assert(review)
    assert.equal(review.weeks,s.w-s.period.w)
    assert.equal(review.wakes,s.weeknotes.slice(s.period.w).filter(a=>a.night).length)
    assert.equal(review.count,s.decisions.length-s.period.since)
    assert.equal(review.kept,s.count.kept-s.period.kept)
    if(review.memory)assert.equal(Y.all[review.memory].tone,'joy')
   }else assert.equal(review,null)
   if(proposal){
    result.offers++
    const want=Y.wish(s),base=Y.summarize(s,b),next=Y.summarize(s,proposal)
    assert(s.m>=24&&base.wanted<2&&next.wanted>=2)
    assert.equal(proposal.want,want)
    assert.equal(proposal.fundRate,b.fundRate)
    assert.equal(proposal.role,b.role)
    for(const [index,k] of b.slots.entries()){
     if(k===proposal.slots[index])continue
     assert(!['aid','work','self','mate'].includes(k))
     assert.equal(proposal.slots[index],want)
     assert.equal(Y.available(s,want,index,proposal.slots),'')
    }
    for(const c of s.contracts)if(Y.matches(base,c.key))assert(Y.matches(next,c.key))
    const job=Y.duty(s)
    if(job&&Y.dutyMatch(job,base))assert(Y.dutyMatch(job,next))
    if(Y.artActive(s)&&Y.artMatch(s.studio.key,s.studio.way,base))assert(Y.artMatch(s.studio.key,s.studio.way,next))
    if(next.cost>base.cost)assert(s.points.cash>=next.cost*4)
    const cash=s.points.cash
    assert(Y.prepare(s,proposal))
    assert.equal(s.points.cash,cash)
    assert.equal(s.latest.agreement,want==='home'?'rest':want)
    assert(s.contracts.some(c=>c.key===s.latest.agreement))
    result.promises++
    if(result.promises%7===1)restore(s)
   }else assert(Y.act(s,decision,style))
   assert.deepEqual(s.receipts.at(-1).report,review)
   assert.equal(Y.wish(s),s.board.want)
   continue
  }
  if(p.kind==='story'){
   const v=Y.view(s)
   const auto=Y.routine(s,style,decision)
   if(v.guard||Y.isFestival(v.slot)||s.m<2||v.tone==='hard'||v.origin==='arc'||
     ['sickcall','recover','vaccine','spit','word','size','roll','return','night','notice','entry'].includes(v.slot)||
     v.origin==='reply'&&p.from&&s.decisions.some(a=>a.id===p.from.id&&a.by==='me')){
    assert(!auto,v.id)
    result.protected++
   }
   if(auto){
    const previous=s.decisions.findLast(x=>x.by==='me')
    if(previous){
     assert(s.d-previous.d<28)
     assert(s.decisions.slice(-2).some(x=>x.by==='me'))
    }
    const o=v.options[decision.value]
    assert(!o.risk&&!o.why&&!o.promise&&!o.help)
    for(const k of ['cash','fund','aOff','bOff','kin','net'])assert(!(o.delta[k]<0),v.id)
    result.routines++
   }
   assert(Y.act(s,decision,auto?style:'me'))
   if(v.slot==='entry'){
    const first=['번갈아 찍느라','손가락을 놓을 때','재채기하던'][s.pick.first]
    assert(s.latest.changes.some(t=>t.includes(first)))
    assert(s.latest.changes.includes(Y.schoolBag[s.flags.hidden][2]))
   }
  }else{
   assert.equal(Y.routine(s,style),false)
   assert(Y.act(s,decision,style))
  }
 }
 restore(s)
}
assert(result.offers>0&&result.routines>0&&result.protected>0)
console.log('Care and save checks',result)
