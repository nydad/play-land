'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict')
let accepted=0,rejected=0,matches=0,checked={}
const copy=x=>JSON.parse(JSON.stringify(x))
const by=data=>({positions:data.positions,tick:data.tick,prompt:data.prompt?.key||data.prompt?.id,stage:data.stage,d:data.d,m:data.m,week:data.w,decisions:data.decisions,actions:data.actions,points:data.points,diary:data.weeknotes.map(d=>[d.d,d.beat]),items:Y.packed(data),record:data.pocket,story:data.firstEnd,full:data.fullEnd})
function roundtrip(s,label){
 let x=Y.replay(Y.save(s))
 const a=by(x),b=by(s)
 for(const k in b){try{assert.deepEqual(a[k],b[k])}catch{throw Error(label+' '+s.d+' '+k+' 상태 불일치')}}
 checked[label]=(checked[label]||0)+1
 accepted++
}
function invalid(z,mutate){
 let x=copy(z);mutate(x)
 assert.throws(()=>Y.replay(x))
 rejected++
}
const N=+process.argv[2]||3
for(let j=0;j<N;j++){
 const s=Y.start({seed:29+j*2671,dob:Y.iso(Date.UTC(2026,0,1+j*176%365)),job:['hybrid','commute','shift'][j%3],home:['lean','two','close'][j%3],parent:j%2?'아빠':'엄마',kid:j%2?'bomi':'maru',name:j%2?'윤별':'소담',previous:j?Object.keys(Y.all).slice(0,130):[]})
 let early=Y.save(s)
 roundtrip(s,'first')
 if(!j){
  for(const [k,v] of Object.entries({seed:'23',dob:'2026-02-29',name:'봄<봄>',job:'constructor',home:['close'],previous:['__proto__'],turn:10000,parent:'임의',kid:'kid'}))invalid(early,x=>x.options[k]=v)
  for(let g of [a=>a.d=-3,a=>a.d=1.5,a=>a.version=2,a=>a.game='other',a=>a.stage='end',a=>a.prompt='other',a=>a.actions={},a=>a.actions=[['__proto__',0]],a=>a.options.previous=[['first-1']],a=>a.draft=[1,[]]])invalid(early,g)
  for(let a of [['story',0,'x',0,'me'],['game',0,'grab',['thread'],'me'],['plan',0,false,false],['keep',0,'not-found'],['fund',0,1],['tile',0,0],['more',0],['story',0,s.prompt.id,0,'oops'],['story',0,s.prompt.id,'0','me'],['story',0,s.prompt.id,1,'me','extra']])invalid(early,x=>{x.actions.push(a);x.positions.push(1)})
 }
 let count=0
 while(s.stage!=='end'){
  assert(count++<1800)
  if(s.stage==='entry'){roundtrip(s,'entry');assert(Y.stepOn(s));roundtrip(s,'resume');continue}
  const w=s.w
  if(!s.prompt)Y.advance(s)
  if(s.w>w&&s.w%67===1)roundtrip(s,'week')
  if(!s.prompt)continue
  const p=s.prompt
  if(p.kind==='plan'){
   if(s.m===0)roundtrip(s,'board')
   const b=Y.preset(s,'share','flex',10);assert(Y.prepare(s,b))
   if(s.m===0){
    const z=Y.save(s)
    for(const a of [x=>x.slots[0]='__proto__',x=>x.slots[2]=['home'],x=>x.role=['week'],x=>x.dir=['share'],x=>x.fundRate=-10])invalid(z,q=>a(q.actions.at(-1)[2]))
    roundtrip(s,'boardSet')
   }
   continue
  }
  if(p.kind==='game'){
   roundtrip(s,p.key+'Ready')
   if(p.key==='match'){
    let found=new Set()
    for(let i=0;i<p.tiles.length;i++)if(!found.has(p.tiles[i])){
     assert(Y.turnTile(s,i))
     roundtrip(s,'matchHalf')
     assert(Y.turnTile(s,p.tiles.lastIndexOf(p.tiles[i])))
     found.add(p.tiles[i])
    }
    assert(Y.playGame(s,true,'me'));matches++
    invalid(Y.save(s),z=>z.actions.at(-1)[3]='bad')
    continue
   }
   if(p.key==='exhibit'){
    p.draft=Y.autoPins(s);roundtrip(s,'draft')
    invalid(Y.save(s),z=>z.draft[1][1][0]='missing')
    invalid(Y.save(s),z=>z.draft[1][1][1]=-100)
   }
  }
  if(p.kind==='story'&&s.m>1&&s.m%11===4&&s.manualMonth!==s.m){
   assert(Y.prepare(s,Y.preset(s,'easy','week',10),true))
   if(s.points.fund>0)assert(Y.withdraw(s,1))
   roundtrip(s,'midterm')
  }
  const last=s.actions.length
  assert(Y.auto(s,'read'))
  assert.equal(s.actions.length,last+1)
  if(p.kind==='game'&&['grab','bag'].includes(p.key))invalid(Y.save(s),z=>{let a=z.actions.at(-1)[3];a[0]=[a[0]]})
  if(p.kind==='rota'){roundtrip(s,'rota');invalid(Y.save(s),z=>z.actions.at(-1)[2][1]='constructor')}
  if(p.kind==='story'&&Y.stampAt(s)){
   if(Y.chooseStamp(s,p.id)&&s.m%8===0)roundtrip(s,'drawer')
  }
 }
 assert.equal(early.actions.length,0)
 roundtrip(s,'full')
 const z=Y.save(s);assert(JSON.stringify(z).length<100000)
 invalid(z,x=>x.actions.at(-1)[1]++)
 invalid(z,x=>x.actions.splice(-2,1))
}
console.log({accepted,rejected,checked,matches})
