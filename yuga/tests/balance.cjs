'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const n=+process.argv[2]||27,file=process.argv[3],results={},tails={},sums={},all={}
const standard=Object.keys(Y.styles),modes=(process.argv[4]||'read,child,rest,save,random,together,small,work,over,away,first').split(',')
const row=(s,p)=>({a:p.a,b:p.b,bond:p.bond,pair:p.pair,rest:p.rest,job:Math.min(p.aWork,p.bWork),cash:p.cash,fund:p.fund,net:p.net,kin:p.kin})
const add=(v,k,n=1)=>v[k]=(v[k]||0)+n
const unique=(s,v)=>Object.fromEntries(Object.keys(v).map(k=>[k,+(v[k]/s).toFixed(1)]))
const pred=(s,i,b)=>b.dir
const summary={},pct={},history={},rows=[]
for(let mode of modes){
 const tot={},vals={},levels={},extreme={},age={},families=[],market={}
 const pick=standard.includes(mode)?mode:mode==='random'?'random':'read'
 for(let i=0;i<n;i++){
  const job=['commute','shift','hybrid'][i%3],home=['two','lean','close'][Math.trunc(i/3)%3]
  const s=Y.start({seed:47987*i%999994+384,dob:Y.iso(Date.UTC(2026,0,1+i*67%365)),job,home,parent:i%5<3?'아빠':'엄마',kid:i%4<2?'maru':'bomi'})
  let guard=0,edit=0,fog=0,arcs=0,capacity=0,choices=0,risk=0,cred=0,alternative=0
  while(s.stage!=='end'){
   assert(++guard<1600)
   if(s.stage==='entry'){
    add(all,mode+' entry '+s.firstEnd.key);Y.stepOn(s);continue
   }
   const w=s.w,p=Y.advance(s)
   if(s.w>w){
    const a=age[Math.floor(s.m/12)]??={}
    add(a,'n')
    const ps=row(s,s.points)
    for(const [k,v] of Object.entries(ps)){
     add(vals,k,v);add(a,k,v)
     if(v>=98)add(extreme,k)
     if(v<=7)add(levels,k)
    }
    add(tot,'w')
    if(s.trouble)arcs++
    if(s.points.cash<0)cred++
    if(Object.keys(s.alarms).length)fog++
   }
   if(!p)continue
   const v=Y.view(s)
   if(v){
    choices+=v.options.length
    risk+=+v.options.some(o=>!o.why&&o.risk)
    capacity+=+v.options.some(o=>o.why)
    alternative+=+v.options.some(o=>o.why&&!o.risk)
   }
   if(p.kind==='plan'&&!standard.includes(mode)&&mode!=='random'){
    let m=({first:['share','week'],together:['share','beside'],small:['easy','week'],work:['share','earn'],over:['love','beside'],away:['out','link']})[mode]
    let board=Y.preset(s,...m,5)
    if(mode==='over'&&s.m>=6)board.slots=['work','walk','make','meet','work','class','walk']
    if(mode==='work')board.slots[6]='work'
    assert(Y.prepare(s,board))
   }else if(mode==='first'&&v){
    assert(Y.choose(s,v.options.findIndex(o=>!o.why)))
   }else assert(Y.auto(s,pick),s.d+' '+p.kind)
  }
  assert(!s.trouble,mode+' 진행 중인 큰일 '+s.trouble?.key+' '+s.d)
  add(all,mode+' final '+s.fullEnd.key)
  for(const k of ['wakes','alarms','kept','skips','smiles'])add(tot,k,s.count[k])
  const r={...row(s,s.points),fog,cred,capacity,choices,risk,arcs,story:s.decisions.length,entry:s.entryChoices,own:s.count.own,loose:s.arcs.filter(t=>!t.win).length,moves:s.studio.pieces.length}
  for(let [k,b] of Object.entries(r))add(tot,k,b)
  add(tails,s.fullEnd.key)
  families.push({...r,job,home,i,end:s.fullEnd.key})
 }
 rows.push({mode,...unique(n,tot)})
 const av=unique(tot.w,vals),low=unique(tot.w/100,levels),high=unique(tot.w/100,extreme)
 for(const [y,r] of Object.entries(age))age[y]=unique(r.n,r)
 results[mode]={avg:unique(n,tot),av,low,high,age,families}
 console.error(mode,'끝')
}
console.table(rows.map(({a,b,bond,pair,rest,job,cash,fund,fog,cred,capacity,loose,mode,moves,alarms})=>({mode,a,b,bond,pair,rest,job,cash,fund,fog,cred,capacity,loose,moves,alarms})))
console.table(Object.entries(results).map(([mode,{high,av,low}])=>({mode,...av,maxBond:high.bond,maxA:high.a,maxB:high.b,maxPair:high.pair,maxRest:high.rest,zeroA:low.a,zeroB:low.b})))
console.log(tails)
if(file)fs.writeFileSync(file,JSON.stringify({modes,n,results,tails,all},null,1))
