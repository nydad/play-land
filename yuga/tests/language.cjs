'use strict'
// Screen copy in Korean. These are regression tests for particular defects,
// not a ban on counting in natural speech ("한 번", "둘이", "두 돌").
const assert=require('node:assert/strict')
const Y=require('../src/tools/engine.cjs')
const rows=[]
const add=(id,...parts)=>parts.forEach(t=>{if(t)rows.push([id,t])})
let choices=0
for(const scene of Object.values(Y.all)){
 add(scene.id,scene.title,scene.body)
 for(const [i,o] of scene.options.entries()){
  choices++
  add(scene.id+'/'+i,o.label,o.echo,o.later)
 }
}
for(const [i,a] of Y.db.stroll.entries())add('week/'+i,a.text)
for(const [i,a] of Y.db.wishes.entries())add('wish/'+i,...Object.values(a))
for(const a of Y.db.days)add('later/'+a.slot,a.yes,a.no)
for(const key of ['health','development','daily','services','years','memos','signals']){
 for(const [i,a] of Y.db[key].entries()){
  for(const t of Object.values(a))if(typeof t==='string')add(key+'/'+i,t)
 }
}
for(const t of Y.familyPages){
 for(const c of t.choices)add(c.id,c.title,c.label,c.line,c.reply,c.after,c.letter,c.also?.[1],Y.ideaText(c.plan))
}
for(const [k,v] of Object.entries(Y.bakeryEndings))add(k,v[0],...v.slice(4))
for(const e of Y.endings)add(e.key,e.title,e.letter,e.body,...Y.followEnd[e.key])
for(const r of [...Y.db.health,...Y.db.development,...Y.db.years]){
 assert.doesNotMatch(JSON.stringify(r),/연출|처리하지 않는다|달성 실패|수치가 아닌|벌점|일괄 강제|할당|플레이어/)
}
assert.equal(Y.db.wishes.length,35)
assert.equal(Y.db.stroll.length,1000)
const badNumber=/(?:석\s*달|넉\s*달|\d만원|\d천원|\d만\s{2,}원|\d+\s*개월\s*개월|\d시\s+0\d분|(?<![\d,])1000일|기운\s*기운|0시간\s+0분|(?<![0-9])0만 원)/u
for(const [id,t] of rows){
 assert.equal(typeof t,'string',id)
 assert.doesNotMatch(t,badNumber,id+' '+t)
}
const names=['도윤','하늘','나리','봄이','Ben','Eli']
for(const [i,name] of names.entries()){
 const s=Y.init({name,parent:i%2?'아빠':'엄마'})
 for(const [id,t] of rows){
  const printed=Y.say(s,t)
  assert.doesNotMatch(printed,/[{}@]|undefined|NaN|아내은|아내이 |남편가 |남편는 |남편를 |아내을 |남편와 |아내과 /u,id+' '+printed)
 }
}
const conjugations=[
 ['도윤','도윤이가 도윤이는 도윤이를 도윤이랑 도윤이의 도윤아 도윤이한테 도윤이었다 도윤이다'],
 ['하늘','하늘이가 하늘이는 하늘이를 하늘이랑 하늘이의 하늘아 하늘이한테 하늘이었다 하늘이다'],
 ['나리','나리가 나리는 나리를 나리랑 나리의 나리야 나리한테 나리였다 나리다'],
 ['봄이','봄이가 봄이는 봄이를 봄이랑 봄이의 봄이야 봄이한테 봄이였다 봄이다']
]
for(const [name,expected] of conjugations){
 assert.equal(Y.say(Y.init({name}),'@가 @는 @를 @랑 @의 @야 @한테 @였다 @다'),expected)
}
assert.equal(Y.say(Y.init({parent:'엄마'}),'{배우자}이 {배우자}은 {배우자}을 {배우자}였다'),'남편이 남편은 남편을 남편이었다')
assert.equal(Y.say(Y.init({parent:'아빠'}),'{배우자}이 {배우자}은 {배우자}을 {배우자}이었다'),'아내가 아내는 아내를 아내였다')
for(let d=0;d<365;d++){
 const s=Y.init({dob:Y.iso(Date.UTC(2026,0,1+d))})
 assert.equal(Y.age(s,0),'태어난 날')
 for(const k of [1,49,99,199,299,999])assert.equal(Y.age(s,k),(k+1).toLocaleString('ko-KR')+'일째')
 const m=Y.monthDay(s,2)
 assert.equal(Y.age(s,m-1),m+'일째')
 assert.equal(Y.age(s,m),'생후 2개월')
 assert.equal(Y.age(s,Y.monthDay(s,36)),'만 3세')
 assert.equal(Y.age(s,s.finish),'만 8세 9개월')
}
for(const [id,[name]] of Object.entries(Y.toys)){
 const s=Y.init()
 s.flags.toy=id
 assert(Y.say(s,Y.all['eve-1'].options[0].echo).includes('돌잡이 때 집은 '+name+'.'))
}
assert.equal(Y.won(0),'0원')
assert.equal(Y.price(0),'0원')
assert.equal(Y.price(1500),'+1,500만 원')
assert.equal(Y.price(-19),'-19만 원')
assert.equal(Y.duration(0),'0분')
assert.equal(Y.duration(55),'55분')
assert.equal(Y.duration(60),'1시간')
assert.equal(Y.duration(465),'7시간 45분')
console.log('Language checks',Object.keys(Y.all).length,'scenes',choices,'choices',rows.length,'strings ×',names.length,'names, 365 birth dates')
