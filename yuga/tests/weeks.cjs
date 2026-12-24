'use strict'
const Y=require('../src/tools/engine.cjs'),g=Y,assert=require('node:assert/strict')
require('../src/game/artlist.js')
let lines=Y.db.stroll
assert.equal(new Set(lines.map(r=>r.text)).size,lines.length)
let reached=new Set(),kinds={},rep={},min=Infinity,max=0
for(let [i,r] of lines.entries()){
 assert(r.text&&r.text.trim().length>=10)
 assert(globalThis.YugaArt['place-'+r.place],r.place)
 for(let kid of ['bomi','maru'])assert(r.pose==='auto'||globalThis.YugaArt[kid+'-'+r.pose],r.pose)
}
for(let i=0;i<+(process.argv[2]||36);i++){
 let job=Object.keys(Y.jobs)[i%3],home=Object.keys(Y.homes)[Math.floor(i/3)%3],s=Y.start({seed:71*i+19,job,home,dob:'2026-'+Y.pad(1+i%12)+'-'+Y.pad(i%2===0?1:28)})
 let plan=Object.keys(Y.stances)[i%4]
 while(s.stage!=='end'){
   if(s.stage==='entry'){Y.stepOn(s);continue}
   let p=Y.toNext(s)
   if(!p)continue
   if(p.kind==='plan'){
    let board=Y.preset(s,plan,Object.keys(Y.roles)[(i+s.m)%5])
    if(i%5===1)board.slots[(i+Math.floor(s.m/3))%5]='aid'
    if(i%5===4&&s.m>=5)board.slots=['meet','sound','home','make','work','class','aid']
    assert(Y.prepare(s,board))
   }
   else if(p.kind==='rota')assert(Y.settle(s,Y.arr(s).periods.map(_=>'unpaid')))
   else assert(Y.auto(s,'random'))
 }
 assert.equal(s.weeknotes.length,s.w)
 let history=new Set()
 for(let r of s.weeknotes){
  let m=Y.monthNo(s,r.d),k=r.action
  if(history.has(r.beat)||r.beat===-1)rep[m]=(rep[m]||0)+1
  reached.add(r.beat);history.add(r.beat)
  kinds[k]=(kinds[k]||0)+1
  if(['eight','classroom'].includes(k))assert(r.d>s.entry&&!Y.recess(s,r.d))
  if(k==='night')assert(r.night)
  if(k==='care')assert(r.d>=s.chosen.carestart.d&&r.d<s.entry)
 }
 min=Math.min(min,history.size);max=Math.max(max,history.size)
 assert(s.crumbs.length>30)
}
let missed=lines.filter((r,i)=>!reached.has(i))
console.log('life sample',{lines:lines.length,min,max,missed:missed.length,repeat:rep,kinds})
console.log('unused',Array.from(new Set(missed.map(r=>r.action))).join(', '))
