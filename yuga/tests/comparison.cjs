'use strict'
/* Same pair seeds as 01-review. To reproduce the grouped metrics use
   node tests/comparison.cjs 0 144 qa/comparison.json */
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const [lo=0,groups=144,out]=process.argv.slice(2)
const data=[],trials=[],names=r=>r.map(v=>v.id)
const compare=(a,b)=>{const ids=new Set(a);return b.filter(x=>ids.has(x)).length/b.length}
const play=(s)=>{assert(Y.auto(s,'read'))}
const read=(x)=>x.seq.map(q=>q.id)
function branch(s,d,base,choice,seed){
 const prompt=s.prompt.id
 assert(Y.choose(s,choice,'read'))
 while(s.stage==='running'&&s.d<d+336){
  if(!s.prompt)Y.advance(s)
  if(s.prompt&&s.d<d+336)play(s)
 }
 const y=s.decisions.slice(base.skip).filter(q=>q.d<d+336)
 const x=base.list.slice(base.skip).filter(q=>q.d<d+336)
 const seq=(list,days)=>names(list.filter(q=>q.d<d+days)).join('|')
 const changed=day=>seq(x,day)!==seq(y,day)
 const common=x.filter(q=>y.some(other=>q.id===other.id&&q.open!==other.open))
 trials.push({seed,id:prompt,d,short:changed(84),annual:changed(336),stock:common.length,deltaN:y.length-x.length})
}
function journey(seed,previous=[],run=-1,through=true){
 const s=Y.start({seed,name:'봄이',kid:'bomi',parent:'엄마',job:'commute',home:'two',dob:'2026-07-01',previous,turn:previous.length?2:1})
 let agenda=[],eligible=0,marks={},entry,full
 let totals={options:0,blocked:0,risk:0,troubled:0,joy:0,life:0,hard:0,important:0,rota:0,game:0,plan:0}
 function snap(){
  return {ids:names(s.decisions),stats:{n:s.decisions.length,days:s.d,weeks:s.w,...totals,
   callback:s.decisions.filter(q=>q.from).length,echo:s.crumbs.filter(p=>p.from).length,
   keepsakes:Y.collection(s).length,arcs:s.arcs.length,contract:s.done.length,kept:s.count.kept,mini:s.through.length}}
 }
 while(s.stage!=='end'){
  if(s.stage==='entry'){
   entry=snap()
   if(!through)break
   assert(Y.stepOn(s));continue
  }
  const w=s.w
  if(!s.prompt)Y.advance(s)
  if(s.w>w&&s.trouble)totals.troubled++
  if(!s.prompt)continue
  if(s.prompt.kind==='story'){
   const v=Y.view(s),legal=v.options.filter(q=>!q.why).map(q=>q.i)
   totals.options+=v.options.length
   if(legal.length<v.options.length)totals.blocked++
   if(v.options.some(o=>o.risk))totals.risk++
   if(Y.important(s))totals.important++
   totals[v.tone]++
   assert(legal.length)
   if(run>=0&&s.entry-s.d>=365&&legal.length>=2&&eligible++%10===run%10){
    const actual=Y.recommend(s,'read').value,choice=legal[(legal.indexOf(actual)+1)%legal.length]
    assert.notEqual(choice,actual)
    agenda.push({before:structuredClone(s),skip:s.decisions.length+1,d:s.d,choice})
   }
  }else totals[s.prompt.kind]++
  play(s)
 }
 for(const r of agenda)branch(r.before,r.d,{list:s.decisions,skip:r.skip},r.choice,seed)
 if(through)full=snap()
 return {entry,full}
}
for(let i=+lo;i<+lo+ +groups;i++){
 const seed=2*i+1,a=journey(seed,[],i),b=journey(seed+1)
 const p=journey(seed+1,a.entry.ids,-1,false),f=journey(seed+1,a.full.ids)
 let pair={seed}
 for(let k of ['entry','full']){
  const hist=k==='entry'?p[k]:f[k]
  pair[k]={a:a[k].stats,b:b[k].stats,bHistory:hist.stats,baseline:compare(a[k].ids,b[k].ids),withHistory:compare(a[k].ids,hist.ids)}
 }
 data.push(pair)
 if(data.length%8===0)console.log('pairs',data.length,'sample',trials.length)
}
if(out)fs.writeFileSync(out,JSON.stringify({data,trials}))
console.log('probes',trials.length,'84-day',trials.filter(q=>q.short).length,'336-day',trials.filter(q=>q.annual).length,'stock',trials.filter(q=>q.stock).length)
