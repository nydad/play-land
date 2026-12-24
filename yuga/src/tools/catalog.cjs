'use strict'
const Y=require('./engine.cjs'),fs=require('node:fs')
const all=Object.values(Y.all),ranges={}
const demo=Y.start({dob:'2026-07-01',seed:137})
// Nominal positioning, computed for the full 2026 birth cohort. Some slots depend on previous actions.
for(let i=0;i<365;i++){
 const s=Y.init({dob:Y.iso(Date.UTC(2026,0,i+1)),seed:1777+i*291})
 for(const {key,d} of Y.dates(s)){
  const m=Y.monthNo(s,d)
  const r=ranges[key]??=[105,0]
  r[0]=Math.min(m,r[0]);r[1]=Math.max(m,r[1])
 }
}
Object.assign(ranges,{carestart:[13,19],handoff:[18,19],late:[20,20],sickcall:[20,24],recover:[20,24]})
const gen={pool:'일상',fixed:'달력',arc:'이어지는 고비',linked:'앞선 선택',reply:'뒷이야기'}
const tones={joy:'기쁨',life:'생활',hard:'고민'}
const age=n=>n===0?'출생 무렵':n<36?n+'개월':'만 '+Math.floor(n/12)+'세'+(n%12?' '+n%12+'개월':'')
function range(r){
 const [lo,hi]=Number.isInteger(r.lo)?[r.lo,r.hi]:ranges[r.slot]||[0,105]
 let t=lo===hi?age(lo):age(lo)+' ~ '+age(hi)
 const anchor=r.anchor||Y.slots[r.slot]?.[0]?.anchor||r.when?.find(v=>v.startsWith('at='))?.slice(3)
 if(['first','fifty','hundred','twohundred','threehundred','thousand','dol','entry','sickcall','recover','carestart'].includes(r.slot)){
  t=({first:'태어난 날',fifty:'50일',hundred:'100일',twohundred:'200일',threehundred:'300일',thousand:'1,000일',dol:'첫돌',entry:'초등 입학식',sickcall:'생후 20~24개월 무렵',recover:'원에서 전화 온 다음 날',carestart:'13~19개월 무렵'})[r.slot]
 }else if(anchor?.startsWith('D'))t='생후 '+anchor.slice(1)+'일 무렵'
 if(r.when?.some(a=>a.startsWith('link=')))t+=' · 앞선 일로부터 약 '+(r.when.find(v=>v.startsWith('days='))?.slice(5)||12)+'일 뒤'
 return {lo,hi,label:t,anchor:anchor||''}
}
const rows=all.map(r=>{
 const when=r.when||[],z=range(r)
 const prev=r.parent||r.link||when.find(t=>t.startsWith('prev=')||t.startsWith('link='))?.split('=')[1]||''
 const before=prev?Y.all[prev]?[Y.all[prev]]:[...(Y.slots[prev]||[]),...(Y.choices[prev]||[]),...(Y.groups[prev]||[])]:[]
 const prerequisites=when.filter(t=>t[0]==='?').map(k=>k.slice(1))
 if(r.rule&&r.rule!=='*')prerequisites.unshift(r.rule)
 return {id:r.id,title:r.title,topic:r.topic,series:Y.topics[r.topic]?.title,origin:r.origin,kind:gen[r.origin],tone:r.tone,feeling:tones[r.tone],...z,
   voice:Y.profile(demo,r.voice),form:r.form,slot:r.slot||'',prior:prev,before:before.map(v=>v.id),required:prerequisites,
   boost:when.filter(t=>t[0]==='+').map(k=>k.slice(1)),place:r.place,pose:r.pose,body:Y.say(demo,r.body),
   choices:r.options.map((a,i)=>({label:Y.say(demo,a.label),code:a.code,category:Y.acts[a.code][0],requires:a.way==='team'?'미리 준비한 근무 변경 1회':a.way?Y.ways[a.way][0]:'',practice:Y.ways[Y.wayOf(a.code)][0],reply:Y.say(demo,a.echo),later:Y.say(demo,a.later||''),mods:a.mods||[],next:r.routes?.[i]||''})),
   refs:r.refs||[]}
})
if(require.main===module){
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(rows,null,1)+'\n')
 console.log(rows.length,'장면',rows.reduce((a,b)=>a+b.choices.length,0),'선택',rows.filter(r=>r.prior).length,'직접 연결')
}
module.exports={rows,age,gen,tones,range,ranges}
