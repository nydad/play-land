'use strict'
// Source is intentionally line-oriented, so a writer can add a story and route it in the same file.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'..')
fs.mkdirSync(path.join(dir,'../qa'),{recursive:true})
const load=f=>fs.readFileSync(path.join(dir,f),'utf8')
const write=(f,s)=>fs.writeFileSync(path.join(dir,f),s+'\n')
const lines=f=>load('content/'+f).split(/\r?\n/).map(t=>t.trim()).filter(t=>t&&t[0]!=='#')
const protectedNames=new Set('toy hidden seat summerSeat breakApply schoolFirst breakFirst projectFirst summerFirst startFirst bridge sourceCall bookmark noisy soundId careApply startCrew summerCrew schoolCrew breakCrew'.split(' '))
const db={}
for(let name of ['project','signals','stories','days','health','services','development','memos','facts','daily','years','refs','holidays']){
 db[name]=JSON.parse(load('data/'+name+'.json'))
}
const desires=['home','walk','sound','make','book','meet']
db.wishes=lines('wishes.txt').map((raw,i)=>{
 const [m,...lines]=raw.split('|')
 assert(Number(m)===i*3&&lines.length===desires.length&&lines.every(Boolean),'아이의 말 '+raw)
 return Object.fromEntries(desires.map((k,j)=>[k,lines[j]]))
})
assert.equal(db.wishes.length,35)
const refs=new Set(db.refs.map(x=>x.id))
const cases={}
for(let l of lines('cases.txt')){
 const [where,title,issue,work,next,cite]=l.split('|'),[id,range,...boost]=where.split(' '),[lo,hi]=range.split('-').map(Number)
 assert(!cases[id]&&title&&issue&&work&&next&&cite&&lo>=0&&hi>=lo,l)
 const ids=cite.split(' ');assert(ids.every(k=>refs.has(k)),l)
 cases[id]={id,lo,hi,boost,title,issue,work,next,refs:ids}
}
db.cases=cases
const title=new Set(),body=new Set(),ids=new Set()
const must=(ok,row)=>assert(ok,'원고 확인 '+JSON.stringify(row).slice(0,240))
const validate=r=>{
 must(r.id&&r.title&&r.body&&!ids.has(r.id)&&!body.has(r.body)&&!title.has(r.title),r)
 ids.add(r.id);body.add(r.body);title.add(r.title)
 must(r.options.length>=2&&r.options.length<=5&&new Set(r.options.map(o=>o.label)).size===r.options.length,r)
 must(r.options.every(o=>o.label&&o.echo&&o.code),r)
 must(r.refs.every(i=>refs.has(i)),r)
 return r
}
function option(str){
 const [key,text,...extra]=str.split('|')
 const i=key.indexOf(' '),tok=key.slice(0,i)
 const [code,...attrs]=tok.split(',')
 const o={code,label:key.slice(i+1),echo:text}
 must(i>0&&text&&extra.length<=1,str)
 for(let f of attrs)if(f.startsWith('g.'))must(!protectedNames.has(f.slice(2)),str)
 const decision=attrs.find(x=>/^pick[0-3]$/.test(x))
 if(decision){o.policy=Number(decision.slice(4));attrs.splice(attrs.indexOf(decision),1)}
 if(attrs.length)o.mods=attrs
 if(extra.length)o.later=extra[0]
 return o
}
const bonus={},edits={}
if(fs.existsSync(path.join(dir,'content/choices.txt')))for(const line of lines('choices.txt')){
 const [id,...parts]=line.split(' ')
 if(id[0]==='!'){
  const [a,k]=id.slice(1).split('/')
  ;(edits[a]??={})[Number(k)]=parts[0].split(',')
 }else{
  const [key,policy]=id.split(':')
  must(!bonus[key],id)
  bonus[key]={...option(parts.join(' ')),policy:policy===undefined?2:Number(policy)}
 }
}
for(let r of db.stories){
 if(bonus[r.id])r.options.push(bonus[r.id])
 if(r.id==='sickcall-1')r.options.push(option('U,aWork-3 동료에게 발표를 맡기고 무급 휴가를 쓴다|동료에게 발표 자료를 넘기고 뛰어나왔다. 선생님이 아이가 안고 있던 토끼 인형까지 챙겨 주셨다.'))
 for(let [i,mods] of Object.entries(edits[r.id]||{}))r.options[i].mods=mods
 validate(r)
}
must(Object.keys(bonus).every(k=>ids.has(k)),Object.keys(bonus).filter(k=>!ids.has(k)))
const stories=[]
// @slug case month-month place[/pose] voice[/form] tone [flags]
// title|body
// action[,modifier,...] answer|reaction[|postscript]
// :02 place[/pose] voice[/form] tone [flags]  (a follow-up to index 0 or 2)
// A separate file prefix "arc-" denotes chapters in a sustained conflict.
const folders=fs.readdirSync(path.join(dir,'content')).filter(k=>k.endsWith('.story')).sort()
for(const file of folders){
 let root=null,scene=null,part=0
 const flush=()=>{if(scene)stories.push(validate(scene))}
 for(let l of lines(file)){
  if(l.startsWith('@')||l.startsWith(':')){
   flush()
   const h=l.split(' '),spec=h.shift()
   const child=spec.startsWith(':')
   let r
   if(!child){
    let topic=h.shift(),[lo,hi]=h.shift().split('-').map(Number)
    must(cases[topic]&&lo>=0&&hi>=lo&&hi<=105,l)
    r={id:spec.slice(1),topic,lo,hi,refs:cases[topic].refs,origin:file.startsWith('arc-')?'arc':'pool'}
    root=r;part=0
   }else{
    const route=spec.slice(1)
    must(root&&!file.startsWith('arc-')&&/^[0-4]+$/.test(route),l)
    r={id:root.id+'.'+ (++part),origin:'reply',topic:root.topic,lo:root.lo,hi:Math.min(105,root.hi+4),parent:root.id,refs:root.refs}
    root.routes??={}
    for(let i of route){
     must(root.options[i]&&!root.routes[i],l)
     root.routes[i]=r.id
    }
   }
   const [place,pose]=h.shift().split('/'),[voice,form='scene']=h.shift().split('/'),tone=h.shift()
   must(['joy','life','hard'].includes(tone)&&['scene','chat','call','bill','letter','note'].includes(form),l)
   scene={...r,place,voice,form,tone,options:[]}
   if(!child)root=scene
   if(pose)scene.pose=pose
   if(h.length)scene.when=h
   continue
  }
  must(scene,l)
  if(!scene.title){
   let [title,body,...more]=l.split('|')
   must(title&&body&&!more.length,l)
   Object.assign(scene,{title,body})
  }else scene.options.push(option(l))
 }
 flush()
}
// Each optional fourth action belongs to one scene. Its required way is the
// experience needed to try it. The action itself may exercise a different way.
const index=Object.fromEntries(db.stories.concat(stories).map(r=>[r.id,r]))
if(fs.existsSync(path.join(dir,'content/ways.txt')))for(const l of lines('ways.txt')){
 const [id,way,...parts]=l.split(' '),r=index[id],o=option(parts.join(' '))
 must(['hands','hush','town','work','team'].includes(way)&&r&&!r.routes&&(r.options.length===3||r.options.length===4&&(r.slot==='sickcall'||r.when?.includes('slot=sickcall')))&&!r.options.some(k=>k.label===o.label),l)
 must(o.later&&o.echo&&o.label&&r.origin!=='arc',l)
 r.options.push({...o,way})
}
for(let s of stories)if(s.routes)must(s.options.every((_,i)=>s.routes[i]),s)
const guides=[...db.health,...db.services,...db.daily]
for(let r of stories)for(let word of r.when||[])if(word.startsWith('shelf=')){
 for(let id of word.slice(6).split(',')){
  const record=guides.find(t=>t.id===id)
  must(record,id+' @'+r.id)
  r.refs=[...new Set([...r.refs,...record.refs])]
 }
}
db.extra=stories
db.stroll=[]
if(fs.existsSync(path.join(dir,'content/walk.txt')))for(let line of lines('walk.txt')){
 const [range,action,place,pose,...body]=line.split('|')
 const [lo,hi]=range.split('-').map(Number)
 must(lo!==undefined&&hi>=lo&&pose&&body.length,line)
 for(let text of body)db.stroll.push({lo,hi,action,place,pose,text})
}
db.marks=[]
if(fs.existsSync(path.join(dir,'content/marks.txt')))for(let line of lines('marks.txt')){
 const [slot,topic,voice,tone,place,link]=line.split(' ')
 must(cases[topic]&&db.stories.some(s=>s.slot===slot),line)
 db.marks.push({slot,topic,voice,tone,place,link})
}
write('data/cases.json',JSON.stringify(Object.values(cases),null,2))
write('data/episodes.json',JSON.stringify(stories,null,2))
write('game/data.js','globalThis.YugaDB='+JSON.stringify(db).replace(/</g,'\\u003c')+';')
const all=db.stories.concat(stories)
console.log('주제',Object.keys(cases).length,'원고',all.length,'선택',all.flatMap(i=>i.options).length,'제목',title.size,'생활',db.stroll.length,'근거',db.refs.filter(x=>!x.id.startsWith('G')).length)
for(let set of ['origin','tone']){
 const c={}
 for(let r of stories)c[r[set]]=(c[r[set]]||0)+1
 console.log(set,c)
}
