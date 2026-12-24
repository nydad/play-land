'use strict'
const Y=require('../src/tools/engine.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
require('../src/game/artlist.js')
const art=globalThis.YugaArt,odd=[],dup={},words=new Set()
const all=Object.values(Y.all)
const count=(obj,k)=>obj[k]=(obj[k]||0)+1
let stats={},ton={},ch=0,replies=0,long=[],tags=new Set,loops=new Set
for(let v of all){
 const error=(msg)=>odd.push(v.id+' '+msg)
 count(stats,v.origin);count(ton,v.tone)
 if(v.routes){
  if(v.options.some((o,i)=>!Y.all[v.routes[i]]))error('누락된 경로')
  if(v.options.some((o,i)=>Y.all[v.routes[i]]?.parent!==v.id))error('다른 부모')
  if(Object.keys(v.routes).length!==v.options.length)error('더 많은 경로')
  replies++
 }
 if(!Y.cast[v.voice])error('화자 '+v.voice)
 if(!art['place-'+v.place])error('장소 '+v.place)
 if(v.pose&&v.pose!=='auto'&&(!art['bomi-'+v.pose]||!art['maru-'+v.pose]))error('동작 '+v.pose)
 for(let t of v.when||[]){
  if(t.startsWith('still=')||t.startsWith('after=')){
   const key=t.split('=')[1]
   if(!art['still-'+key])error('장면 '+key)
  }
  if(t.startsWith('link=')&&!Y.slots[t.slice(5)]&&!Y.groups[t.slice(5)])error('연결 '+t)
  if(t.startsWith('slot=')&&!Y.slots[t.slice(5)])error('달력 '+t)
  if(t.startsWith('?')||t.startsWith('+'))for(let z of t.slice(1).split(/[&/]/))tags.add(z.replace(/^!/,''))
 }
 if(/[{}@]/.test(v.title))error('제목 서식')
 ch+=v.options.length
 for(let o of v.options){
  if(!o.echo||!o.label||!Y.acts[o.code])error('답안 '+JSON.stringify(o))
  for(let t of o.mods||[]){
   if(t.startsWith('?'))for(let z of t.slice(1).split(/[&/]/))tags.add(z.replace(/^!/,''))
   if(t.startsWith('g.'))loops.add(t.slice(2))
  }
  if(words.has(o.echo))count(dup,'반응')
  if(o.label.length>59||v.body.length>149)long.push(v.id)
  words.add(o.echo)
 }
 for(let i=0;i<2;i++){
  const s=Y.start({seed:i?99821:167,parent:i?'엄마':'아빠',name:i?'봄이':'민준',kid:i?'bomi':'maru',home:i?'close':'lean'})
  s.m=v.lo||13;s.d=Y.monthDay(s,s.m)
  s.board=Y.preset(s,'share','week',0)
  if(!i)Object.assign(s.points,{cash:-2,aOff:0,bOff:0,aWork:2,bWork:1,kin:0,net:0})
  else {Object.assign(s.help,{flex:2,service:2});Object.assign(s.points,{kin:3,net:3})}
  s.prompt={kind:'story',id:v.id}
  try{
   const w=Y.view(s)
   const texts=[v.body,...w.options.flatMap(o=>[o.label,o.echo,o.later||''])]
   for(let t of texts)if(/[{}@]/.test(Y.say(s,t)))error('본문 서식 '+String(t).slice(0,28))
   if(!w.options.some(q=>!q.why))error('가능한 선택이 없음')
  }catch(e){error(e.message.slice(0,70))}
 }
}
console.log('시나리오',all.length,'가지 / 선택',ch,'갈래 / 후속편이 나뉘는 이야기',replies,'묶음',stats,ton)
const test={...Y.init().traits,...Y.init().points,...Y.slots,...Y.groups,...Y.all,...Y.menus,...Y.roles,...Object.fromEntries('join kid parent home work m mon fav role dir heat shift commute hybrid two lean close school night noisy strain service flex friend debt moving step clear near grand any awake wellDays kindergarten nursery proof wake duty dutyOK weekday grade schoolDays term vacant summerbreak winterbreak holiday idea pieces'.split(' ').map(k=>[k,true]))}
let unresolved=[...tags].filter(t=>!Object.hasOwn(test,t.split(/[<>=]/)[0])&&!/^(p|f|flag|use|opt|s|promise|until|chance|action|count)\./.test(t))
let flags=[...tags].filter(t=>t.startsWith('flag.')&&!loops.has(t.slice(5))&&!['flag.workWin','flag.schoolClub','flag.breakClub','flag.breakFlex','flag.exhibit','flag.hundredLetter'].includes(t))
if(long.length||Object.keys(dup).length)console.log('검토',dup,[...new Set(long)].slice(0,12))
if(unresolved.length||flags.length)console.log('특수 조건',unresolved,flags)
if(odd.length){console.log(odd.length,odd.slice(0,36));process.exitCode=1}
