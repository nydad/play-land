// 공연의 첫 컷과 결정 후 사진을 실제 결과창에서 확인한다. 별거는 같은 저장에 분기 조건만 추가한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync,readFileSync}from 'node:fs'
import assert from 'node:assert/strict'
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const [dir,out]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await launch(),server=await serve(process.env.DIST==='1'?resolve('dist'):undefined)
const errors=[],cases=[]
try{
 for(const width of [360,1280]){
  const p=await browser.newPage({viewport:{width,height:width<500?560:800},reducedMotion:'reduce',hasTouch:width<500,isMobile:width<500})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(server.url,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  for(const [ix,pick,apart] of [[0,-1,false],[0,0,false],[1,0,false],[2,0,false],[3,0,false],[0,0,true],[0,1,false],[0,2,false]]){
    const state=JSON.parse(readFileSync(join(dir,'band-'+ix+'.json'),'utf8'))
    const check=await p.evaluate(({state,pick,apart})=>{
       s=state
       flowClear()
       miniRun=null
       view='game'
       if(apart)s.flags.separate=true
       const item=current(s),n=s.album.findIndex(i=>i.once===item.id),r=pick===-1?openStory(s,item):choose(s,item,pick)
       if(pick===-1)render()
       else tellResult(r)
       return {place:r.place,who:r.who,album:s.album[n].place,choice:s.album[n].once,from:read(slot)?.unread?.place}
    },{state,pick,apart})
    await p.waitForTimeout(800)
    const left=await p.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth))
    const name=width+'-band-'+ix+'-'+(apart?'one':'two')+'-'+(pick<0?'before':pick)
    await p.screenshot({path:join(out,name+'.png')})
    cases.push({name,...check,left})
    console.log(name,check.place,check.who,check.album,left)
    assert.equal(check.place,pick===0&&!apart?'moments8:9':pick===2?'room':'works:4')
    if(pick===0&&!apart)assert.equal(check.who,'none')
    assert.equal(check.album,pick===0&&!apart?'moments8:9':'works:4')
    if(pick>=0)assert.equal(check.from,check.place)
    assert(left<=1)
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(join(out,'summary.json'),JSON.stringify({cases,errors},null,2))
 await browser.close()
 server.close()
}
