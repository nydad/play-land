// Run from yuga after npm run content. The two browser engines are executed
// independently. An optional path compares a v1.0.0 checkout prepared the same way.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {engine, familyOf, policyOf} from '../../k-ipsi/tests/engine.mjs'
const require=createRequire(import.meta.url)
const [size=144,file,previous]=process.argv.slice(2)
const n=Number(size)
assert(Number.isInteger(n)&&n>0)
const range=Array.from({length:n},(_,i)=>i)
const mean=(rows)=>Object.fromEntries(Object.keys(rows[0]).map(k=>[k,+(rows.reduce((v,r)=>v+r[k],0)/rows.length).toFixed(2)]))
function school(i){
 const {options,seed}=familyOf(i),s=engine.startFamily(options,seed),policy=policyOf('읽는 공부')
 const r={months:0,weeks:0,stories:0,manualStories:0,automatic:0,plans:0,decisions:0}
 let t=0
 while(s.turn<=116){
  assert(++t<1800)
  const item=engine.current(s)
  if(!item){
   if(engine.weekTick(s).month)r.months++
   r.weeks++
   continue
  }
  if(item.kind==='end')break
  const pass=engine.passOf(s,item)
  if(item.kind==='story'){r.stories++;r[pass?'automatic':'manualStories']++}
  if(!pass)r.decisions++
  if(item.kind==='season')r.plans++
  engine.autoItem(s,item,policy)
 }
 return r
}
function parent(Y,i){
 // Use exactly the same recommendation regardless of whether a human would
 // have to tap. Keep the author so that a personal follow-up is counted.
 const s=Y.start({seed:i*2+1,job:'commute',home:'two',dob:'2026-07-01',kid:'bomi',name:'도윤',parent:'엄마',turn:1,previous:[]})
 let t=0,entry,last='',streak=0,longest=0
 const perMonth=Array(105).fill(0),elapsed=[]
 const r={stories:0,manualStories:0,automatic:0,joy:0,plans:0,games:0,rota:0,decisions:0}
 const ids=new Set(),interests=new Set(),requests=new Set()
 const mark=()=>({...r,months:s.d*12/365.2425,weeks:s.w,duplicates:r.stories-ids.size,repeatWish:longest,activities:interests.size,requestLines:requests.size})
 while(s.stage!=='end'){
  assert(++t<1750)
  if(s.stage==='entry'){entry=mark();Y.stepOn(s);continue}
  if(!s.prompt)Y.toNext(s)
  if(!s.prompt)continue
  const p=s.prompt,record=Y.recommend(s,'read')
  let automatic=p.kind==='plan'
  if(p.kind==='plan'){
   r.plans++
   if(s.m>=9){
    const want=Y.wish(s)
    streak=last===want?streak+1:1
    longest=Math.max(longest,streak)
    last=want;interests.add(want);requests.add(Y.gist(s,want))
   }
  }else if(p.kind==='story'){
   const v=Y.view(s)
   r.stories++;ids.add(v.id)
   if(v.tone==='joy')r.joy++
   automatic=Y.routine?.(s,'read',record)??false
   r[automatic?'automatic':'manualStories']++
   if(automatic){
    const previous=s.decisions.findLast(x=>x.by==='me')
    assert(previous&&s.d-previous.d<28)
    assert(s.decisions.slice(-2).some(x=>x.by==='me'))
    const o=v.options[record.value]
    assert(!Y.isFestival(v.slot)&&!v.guard&&v.origin!=='arc'&&v.tone!=='hard')
    assert(!o.promise&&!o.why&&!o.risk&&!o.help)
    for(const key of ['aOff','bOff','cash','fund','net','kin'])assert(!(o.delta[key]<0),key)
    if(v.origin==='reply')assert(!s.decisions.some(q=>q.id===p.from?.id&&q.by==='me'))
   }
  }else if(p.kind==='game')r.games++
  else if(p.kind==='rota')r.rota++
  else assert.fail(p.kind)
  if(!automatic){
   r.decisions++
   perMonth[Math.min(104,s.m)]++
   if(!entry)elapsed.push(s.d)
  }
  // The test solver may skip the tile clicks. A real player still plays that game.
  assert(Y.act(s,record,p.kind==='story'&&!automatic?'me':'read'),[i,s.d,p.kind,p.key||p.id].join(' '))
 }
 const full=mark()
 assert.equal(s.m,105)
 assert.equal(full.duplicates,0)
 assert.equal(entry.manualStories+entry.games+entry.rota,entry.decisions)
 if(Y.followWish)assert.equal(requests.size,32)
 const gaps=elapsed.slice(1).map((d,i)=>d-elapsed[i])
 const rhythm={
  infancy:perMonth.slice(0,12).reduce((x,y)=>x+y,0)/12,
  toddler:perMonth.slice(12,36).reduce((x,y)=>x+y,0)/24,
  preschool:perMonth.slice(36,72).reduce((x,y)=>x+y,0)/36,
  beforeSchool:perMonth.slice(72,80).reduce((x,y)=>x+y,0)/8,
  afterEntry:perMonth.slice(81).reduce((x,y)=>x+y,0)/24,
  peak:Math.max(...perMonth.slice(0,80)),
  emptyMonths:perMonth.slice(0,80).filter(n=>!n).length,
  longestGap:Math.max(...gaps)
 }
 return {entry,full,rhythm}
}
function families(path){
 const Y=require(resolve(path,'src/tools/engine.cjs'))
 const households=range.map(i=>parent(Y,i))
 return {bank:Object.keys(Y.all).length,entry:mean(households.map(r=>r.entry)),full:mean(households.map(r=>r.full)),rhythm:mean(households.map(r=>r.rhythm))}
}
const outcomes={n,school:{bank:engine.storyBook().all.size,...mean(range.map(school))}}
if(previous)outcomes.baseline=families(previous)
outcomes.yuga=families(fileURLToPath(new URL('../',import.meta.url)))
console.log(JSON.stringify(outcomes,null,2))
if(file)writeFileSync(file,JSON.stringify(outcomes,null,2)+'\n')
