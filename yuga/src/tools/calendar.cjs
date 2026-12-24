'use strict'
// Frozen dates avoid relying on visitors' ICU versions. Only run when rechecking the fictional calendar.
const assert=require('node:assert/strict'),fs=require('node:fs')
const fmt=new Intl.DateTimeFormat('ko-KR-u-ca-dangi',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric'})
assert.equal(fmt.resolvedOptions().calendar,'dangi')
const stamp=d=>d.toISOString().slice(0,10)
const holidays={}
for(let y=2026;y<=2035;y++){
 const offset=n=>new Date(Date.UTC(y,0,n)),key=n=>stamp(offset(n))
 const weekday=n=>offset(n).getUTCDay()
 const marked=new Map(),substitutes=new Set
 const add=(day,title,rule='standard')=>{
  if(rule==='standard'&&[6,0].includes(weekday(day))||rule==='group'&&weekday(day)===0||marked.has(day))substitutes.add(day)
  marked.set(day,marked.has(day)?marked.get(day)+' · '+title:title)
 }
 const fixed={'01-01':['새해','plain'],'03-01':['삼일절'],'05-01':['노동절'],'05-05':['어린이날'],'06-06':['현충일','plain'],'07-17':['제헌절'],'08-15':['광복절'],'10-03':['개천절'],'10-09':['한글날'],'12-25':['성탄절']}
 if(y===2026)fixed['06-03']=['지방선거일','plain']
 const lunar={}
 for(let n=1;offset(n).getUTCFullYear()===y;n++){
  const spec=fixed[key(n).slice(5)]
  if(spec)add(n,...spec)
  const [m,d]=fmt.formatToParts(offset(n)).filter(t=>['month','day'].includes(t.type)).map(t=>t.value)
  if(m==='1'&&d==='1'||m==='4'&&d==='8'||m==='8'&&d==='15')lunar[m]=n
 }
 assert.equal(Object.keys(lunar).length,3)
 for(let i of [-1,0,1]){add(lunar[1]+i,i?'설 연휴':'설날','group');add(lunar[8]+i,i?'추석 연휴':'추석','group')}
 add(lunar[4],'부처님오신날')
 for(let day of [...substitutes].sort((a,b)=>a-b)){
  let i=day
  while([6,0].includes(weekday(++i))||marked.has(i)){}
  marked.set(i,'대체공휴일')
 }
 for(let [n,t] of [...marked].sort(([a],[b])=>a-b))holidays[key(n)]=t
 let days=0
 for(let n=1;offset(n).getUTCFullYear()===y;n++)days+=Number([6,0].includes(weekday(n))||marked.has(n))
 console.log(y,'모형 휴일',days,key(lunar[1]),key(lunar[4]),key(lunar[8]))
 if(y===2026||y===2027)assert.equal(days,y===2026?120:119)
}
const dir=__dirname+'/../data/'
fs.writeFileSync(dir+'holidays.json',JSON.stringify(holidays,null,2)+'\n')
