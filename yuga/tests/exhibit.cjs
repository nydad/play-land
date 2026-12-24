'use strict'
const Y=require('../src/tools/engine.cjs')
const assert=require('node:assert/strict')
let themes={},modes=new Set,checks=0,states=0,results=new Set,gallery=new Set
const opt=i=>({seed:1539+i*89,dob:Y.iso(Date.UTC(2026,0,1+(i*103)%365)),kid:i%2?'maru':'bomi',job:Object.keys(Y.jobs)[i%3],home:Object.keys(Y.homes)[(i+7)%3]})
const clone=o=>JSON.parse(JSON.stringify(o))
function testSheet(s,key,n){
 const g=Y.artObjects(s),ids=g.map(r=>r.id)
 assert(g.length>=4+n)
 for(let i=0;i<n;i++)assert.equal(g[i].id,Y.stampCode(key,i))
 const a=Y.autoPins(s)
 assert(Y.validPins(s,a))
 assert(!Y.validPins(s,[0,[]]))
 assert(Y.validPins(s,[0,[]],true))
 for(let fail of [null,true,{},[1.1,[]],[4,[]],['0',[]],[0,[...a[1],a[1][0]]],[0,[null,null]],[0,[['__proto__',275,166,0,0],a[1][0]]],[0,[[ids[0],33,400,3,0],a[1][1]]]]){
  assert(!Y.validPins(s,fail,true))
  assert(!Y.playGame(s,fail,'me'))
 }
 for(let [pos,bad] of [[0,ids[1]],[0,'<i>'],[1,-1],[2,540],[2,null],[3,1.5],[3,4],[4,3],[4,'1']]){
  const q=clone(a)
  q[1][0][pos]=bad
  assert(!Y.validPins(s,q))
 }
 let q=clone(a)
 q[1].reverse()
 s.prompt.draft=q
 const saved=clone(Y.save(s))
 const replay=Y.replay(saved)
 assert.deepEqual(replay.prompt.draft,q)
 assert.deepEqual(replay.studio,clone(s.studio))
 if(checks<2){
  saved.draft[1][0][0]='__proto__'
  assert.throws(()=>Y.replay(saved),/전시회/)
 }
 assert(Y.playGame(s,q,'me'))
 assert.deepEqual(s.studio.art,q)
 assert.deepEqual(Y.replay(clone(Y.save(s))).studio.art,q)
 assert.equal(s.latest.icon,q[1][0][0])
 checks++
}
function plan(s,met,between){
 const t=s.studio
 let slots=Array(7).fill('pair')
 if(met){
  if(t.way===0)slots[0]=t.key
  if(t.way===1)slots[6]=t.key==='meet'?'make':'meet'
  if(t.way===2)slots[0]=slots[1]='home'
 }
 let before=clone(s)
 const board={...s.board,slots}
 const f=Y.forecast(s,board)
 assert.deepEqual(clone(s),before,'미리보기가 실제 상태를 바꿨다')
 assert.equal(Y.artMatch(t.key,t.way,f.summary),met)
 assert(Y.prepare(s,board,between))
 if(between)assert(!Y.prepare(s,board,between))
}
let count=+(process.argv[2]||42)
for(let i=0;i<count;i++){
 const s=Y.start(opt(i))
 let a=i%3,b=(i+Math.floor(i/3)+1)%3,goal=i%4*4,first=!!(goal&4),next=!!(goal&8)
 for(let j=0;j<650&&s.stage!=='end';j++){
  if(s.stage==='entry'){Y.stepOn(s);continue}
  const p=Y.toNext(s)
  if(!p)continue
  let v=Y.view(s)
  if(v?.slot==='studio'||v?.slot==='adjustStudio'){
   let firstAct=v.slot==='studio',way=firstAct?a:b
   if(!firstAct){
    assert.equal(s.studio.pieces.length,first?4:0)
    assert.equal(s.studio.weeks,4)
   }
   const key=Y.idea(s)
   assert(Y.choose(s,way,'me'))
   assert.equal(s.studio.way,way)
   assert.equal(s.studio.key,key)
   modes.add(way)
   const auto=Y.draft(s,'read')
   assert(Y.artMatch(key,way,Y.summarize(s,auto.board)))
   plan(s,firstAct?first:next,true)
  }else if(Y.artActive(s)&&p.kind==='plan'){
   plan(s,s.studio.weeks<4?first:next,false)
  }else if(v?.slot==='showcase'){
   const n=(first?4:0)+(next?4:0)
   assert.equal(s.studio.pieces.length,n)
   assert.equal(s.studio.weeks,8)
   assert.equal(s.studio.log.length,8)
   assert.equal(s.d-s.studio.from,56)
   assert(Y.auto(s))
   assert.equal(s.flags.exhibit,n>=4)
   results.add(n)
   gallery.add(v.id)
  }else if(p.kind==='game'&&p.key==='exhibit'){
   assert(s.studio.done)
   let t=s.studio
   themes[t.key]=(themes[t.key]||0)+1
   testSheet(s,t.key,t.pieces.length)
  }else assert(Y.auto(s,['read','random','save','rest','child'][i%5]))
 }
 assert(s.studio.art)
 assert.equal(s.stage,'end')
 states++
}
if(count>=36){
 assert.equal(Object.keys(themes).length,5)
 assert.equal(results.size,3);assert.equal(modes.size,3)
}
console.log('8주 전시회',checks,states,'종류',themes,'점',Array.from(results),'후일담',Array.from(gallery))
