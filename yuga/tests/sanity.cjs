const g=require('../src/tools/engine.cjs'),assert=require('node:assert/strict')
const rows=[]
for(let i=0;i<(+process.argv[2]||20);i++){
 let s=g.start({seed:i*47+167,kid:i%2?'bomi':'maru',name:i%4?'소율':'봄이',home:['close','two','lean'][i%3],job:['commute','hybrid','shift'][Math.floor(i/3)%3],dob:'2026-'+g.pad(i%12+1)+'-'+g.pad(i%2?1:28)})
 let t=0
 try{
 while(s.stage!=='end'&&t++<650){
  if(s.stage==='entry'){g.stepOn(s);continue}
  let p=g.toNext(s)
  if(!p)continue
  let v=g.view(s),ok=0
  if(p.kind==='plan')ok=g.prepare(s,g.preset(s,t%4?'share':'easy',g.one(s,'parent'+s.m,Object.keys(g.roles)),10))
  if(p.kind==='story'){
   let o=v.options.filter(o=>!o.why)
   let index=g.one(s,'pick'+p.id,o).i
   if(!i&&process.argv[3])console.log(s.m,s.d,s.w,p.kind,p.id,v.title,index)
   ok=g.choose(s,index)
  }
  if(p.kind==='rota')ok=g.settle(s,g.arr(s).periods.map(()=>'unpaid'))
  if(p.kind==='game')ok=g.playGame(s,g.gameAuto(s),'auto')
  assert(ok,'못 고름 '+p.kind);assert(!s.prompt)
 }
 assert.equal(s.stage,'end')
 assert.equal(s.d,g.at(s,'M105'));assert(s.m===105)
 }catch(e){console.error('family',i,s.m,s.d,s.prompt);throw e}
 rows.push({days:s.d,total:t,events:s.entryChoices,wakes:s.count.wakes,photos:s.photos.length,puzzles:s.meetings.length,...s.points})
}
let means=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,Math.round(rows.reduce((n,r)=>n+r[k],0)/rows.length)]))
console.log(rows.length,means)
