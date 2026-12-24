'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const runs=+(process.argv[2]||120),stop=+(process.argv[3]||105),target=process.argv[4]
let optionsSeen={},opened={},picked={},allGates={},counts={},all={},first={},linked={},sources={},eligible={},t=0,roots=new Set(),byAge={},years={},seen={},lost=[]
function add(map,k){map[k]=(map[k]||0)+1}
const pool=Y.findPool
Y.findPool=s=>{
 const z=Y.summarize(s)
 let a=Y.pool.filter(r=>!s.used[r.id]&&Y.eligible(s,r,z)&&Y.dayFor(s,r,s.d)===s.d)
 for(let r of a)add(eligible,r.id)
 add(counts,'chance')
 const r=pool(s)
 if(!r)add(counts,'none')
 return r
}
for(let i=0;i<runs;i++){
 const opts={seed:1+((i*9301+49297)*21+17)%999998,dob:Y.iso(Date.UTC(2026,0,(i*199)%365+1)),home:['lean','two','close'][i%3],parent:i%2?'아빠':'엄마',kid:i%4<2?'bomi':'maru',job:['hybrid','shift','commute'][Math.trunc(i/3)%3]}
 const s=Y.start(opts),way=i%5===1?'read':'random'
 let tries=0
 while(s.stage!=='end'&&s.m<=stop){
  assert(tries++<600,'stuck')
  if(s.stage==='entry'){Y.stepOn(s);continue}
  const p=Y.toNext(s)
  if(s.m>stop)break
  if(!p)continue
  if(p.kind==='story'){
   const v=Y.all[p.id];add(all,v.id);add(counts,v.origin)
   const menu=Y.view(s).options
   for(const a of menu){
    const id=v.id+'/'+a.i
    add(optionsSeen,id)
    if(a.way)allGates[id]=a.way
    if(!a.why)add(opened,id)
   }
   if(v.slot==='twohundred'){
    const letter=s.chosen.hundred
    assert.equal(['twohundred-1','tiny-200'].includes(v.id),!!Y.all[letter.id].options[letter.i].mods?.includes('g.pen'))
   }
   first[v.id]??=[i,s.d,s.m,s.seed]
   add(byAge,s.m);const y=Math.trunc(s.m/12)
   add(years[y]??={},v.tone);add(years[y],'n')
   if(v.origin==='pool'){add(seen,s.m);if(v.routes)roots.add(v.id)}
   if(v.origin==='reply'){assert(s.used[v.parent]);add(linked,v.id)}
   if(v.origin==='fixed'&&v.when?.some(x=>x.startsWith('special='))&&(s.m<v.lo||s.m>v.hi))lost.push([s.m,v.id])
   if(v.origin==='arc')add(sources,v.id.split('.')[0])
  }
  if(p.kind==='rota'){
   const route=Y.arr(s)
   const options=Y.routes(s,route)
   const random=typeof process.env.FULLDAY==='undefined'&&i%6!==0
   const choice=random?i%5===1?Y.suggested(s,route):Y.one(s,'roster.'+p.key,options).values:route.periods.map(_=>'unpaid')
   assert(Y.settle(s,choice))
  }
  else assert(Y.auto(s,way))
 }
 if(stop>=105){
  assert.equal(s.stage,'end');assert.equal(s.d,s.finish)
  if(s.reply.length)lost.push(['reply',s.reply])
 }
 for(const d of s.decisions)add(picked,d.id+'/'+d.i)
 t+=s.decisions.length
}
const missed=Object.values(Y.all).filter(r=>(r.lo||0)<=stop&&!all[r.id]),no=missed.filter(r=>r.origin==='pool'&&!eligible[r.id])
console.log('runs',runs,'up to',stop,'avg',Math.round(t/runs*100)/100,counts,'seen',Object.keys(all).length,'from',Object.keys(Y.all).length,'lost',lost.length)
console.table(Object.entries(years).map(([yr,v])=>({yr,freq:+(v.n/runs).toFixed(1),happy:Math.round((v.joy||0)*100/v.n),hard:Math.round((v.hard||0)*100/v.n)})))
console.log('root',roots.size,'first 2yrs',Object.keys(seen).filter(x=>+x<24).map(x=>x+'/'+seen[x]).join(' '))
console.log('unseen',missed.length,missed.map(v=>v.id).slice(0,80).join(','))
console.log('unavailable',no.length,no.map(v=>v.id).slice(0,50).join(','))
const stuck=Object.keys(optionsSeen).filter(k=>!opened[k])
console.log('options',Object.keys(optionsSeen).length,'open',Object.keys(opened).length,'picked',Object.keys(picked).length,'not opened',stuck.length,stuck.slice(0,40))
console.log('ways',Object.keys(allGates).length,Object.keys(allGates).filter(k=>opened[k]).length,Object.keys(allGates).filter(k=>picked[k]).length)
if(target)fs.writeFileSync(target,JSON.stringify({optionsSeen,opened,picked,stuck,allGates,runs,first,counts,years,sources,all,eligible,seen,byAge,missing:missed.map(x=>x.id),no:no.map(x=>x.id),lost},null,1))
assert.equal(lost.length,0)
