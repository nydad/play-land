// 밴드부를 실제로 선택한 네 가정을 찾고 같은 상태에서 세 보기, 동거와 별거, 부모가 고른 날과 본인이 정하지 않은 날을 대조한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync,readFileSync,readdirSync}from 'node:fs'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const [mode,dir]=process.argv.slice(2),clone=o=>JSON.parse(JSON.stringify(o))
mkdirSync(dir,{recursive:true})
if(mode==='capture'){
 const used=new Set()
 for(let i=0;i<36&&used.size<4;i++){
   if(used.has(i%4))continue
   const seed=510007+i*7919
   const s=e.startFamily({name:'지우',girl:i%2,mom:(i>>1)&1,diff:i%3},seed)
   const p=e.autoPolicy('balance'),season=p.season
   let chosen=false
   p.season=z=>{
     const card=e.seasonDirs(z).find(c=>c.only?.key==='band')
     if(!card)return season(z)
     chosen=true
     return {dir:card.only.base,role:'near',once:'band',board:card.board}
   }
   for(let step=0;!s.end&&s.turn<=52;step++){
     assert(step<2400)
     const q=e.current(s)
     if(!q){e.weekTick(s);continue}
     if(chosen&&q.id==='o-band'){
        assert(s.album.some(n=>n.once===q.id))
        assert(!e.on(s,'separate'))
        const file=join(dir,'band-'+i%4+'.json')
        writeFileSync(file,JSON.stringify(s))
        console.log(file,seed,s.turn,s.week,e.openStory(s,q).place)
        used.add(i%4)
        break
     }
     e.autoItem(s,q,p)
   }
 }
 assert.equal(used.size,4)
}else{
 let changed=0,paths=0
 for(const file of readdirSync(dir).filter(f=>/^band-\d.json/.test(f)).sort()){
  const base=JSON.parse(readFileSync(join(dir,file),'utf-8'))
  for(const apart of [false,true])for(const by of ['','me','partner','child'])for(const i of [0,1,2]){
    const s=clone(base),q=e.current(s)
    const slot=s.album.findIndex(r=>r.once==='o-band')
    assert.equal(q.id,'o-band')
    if(apart)s.flags.separate=true
    const v=e.openStory(s,q)
    assert.equal(v.place,'works:4')
    const r=e.choose(s,q,i,by)
    const test=(mode==='art'&&i===0&&!apart&&(!by||by==='me'))
    assert(r,JSON.stringify({file,i,apart,by}))
    assert.equal(r.place==='moments8:9',test,JSON.stringify({file,i,apart,by,place:r.place}))
    assert.equal(s.log[0].place,r.place)
    assert.equal(s.album[slot].place==='moments8:9',test)
    if(test){
      changed++
      assert.equal(r.who,'none')
      assert.equal(s.album[slot].who,'none')
      assert.equal(r.face,'')
    }
    const forStats=clone(s)
    for(const entry of [forStats.log[0],forStats.album[slot]])for(const k of ['place','who'])delete entry[k]
    const prefix=file.slice(0,-5)+'-'+Number(apart)+'-'+(by||'direct')+'-'+i
    if(mode==='base')writeFileSync(join(dir,prefix+'.txt'),JSON.stringify(forStats))
    else assert(JSON.stringify(forStats)===readFileSync(join(dir,prefix+'.txt'),'utf8'),'선택 효과, 앨범 본문 또는 진행이 원래와 달라짐 '+prefix)
    console.log([file,Number(apart),by||'direct',i,r.place,r.who,s.album[slot].place,JSON.stringify(r.moved)].join('\t'))
    paths++
  }
 }
 console.error('분기',paths,'객석',changed)
 assert.equal(paths,96)
 assert.equal(changed,mode==='base'?0:8)
}
