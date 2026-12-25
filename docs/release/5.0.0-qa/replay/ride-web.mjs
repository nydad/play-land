// 11개의 실제 수영 경기에서 부모가 신호를 보내고, 중간에 저장을 다시 연다.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [src,examples,out,sizes='360,1280',which='all']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const rows=JSON.parse(readFileSync(examples,'utf8')),server=await serve(resolve('dist')),browser=await launch(),errors=[]
const text=t=>t.replace(/\s/g,'')
mkdirSync(out,{recursive:true})
try{
 for(const width of sizes.split(',').map(Number)){
  const height=width===360?560:width===390?664:800
  const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',x=>errors.push(String(x).slice(0,150)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1))})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  for(const row of rows){
   if(which!=='all'&&!which.split(',').map(Number).includes(row.slot))continue
   const data=JSON.parse(readFileSync(join(src,row.file),'utf8')),id=width+'-'+(row.slot+1)+'-'+row.path
   try{
    const fresh=await page.evaluate(({s:z,index})=>{
       flowClear();s=z;view='game';miniRun=null
       const it=current(s),kind=eventPlays.front(s,it)
       render()
       return kind==='swim'&&s.queue[index]===it
    },data)
    assert(fresh)
    let path='',loads=0,ok=false
    for(let k=0;k<18;k++){
     await page.waitForTimeout(240)
     const snap=await page.evaluate(()=>{
        const q=current(s),r=q.play
        const done=q.kind==='receipt'&&q.from==='play'
        const inn=document.body.innerText,over=document.documentElement.scrollWidth-innerWidth
        const result=done?eventPlays.last(s,'swim'):null
        return {done,result,inn,over,shot:r?.calls?.map(c=>c[0]).join(''),on:!!r}
     })
     assert(!/[{}]|NaN|undefined|\[object Object\]/.test(snap.inn))
     assert.equal(snap.over,0)
     if(snap.done){
       assert.equal(path,row.path)
       assert.equal(snap.result.place,row.place)
       assert.equal(snap.result.time,row.time)
       assert(text(snap.inn).includes(text(row.line)),row.line+' / '+snap.inn)
       const stable=await page.evaluate(()=>{
         const last=JSON.stringify(s),item=s.queue.find(k=>k.play?.done)
         return item&&eventPlays.close(s,item,{fx:'신뢰+9'}).length===0&&last===JSON.stringify(s)
       })
       assert(stable)
       await page.screenshot({path:join(out,id+'.png')})
       console.log([id,row.scene,row.place,row.time,k,loads,snap.over,row.line].join('\t'));ok=true
       break
     }
     const playable=snap.shot!=null&&path.length<4
     if(playable){
       assert.equal(snap.shot,path)
       if(path.length===2){
         const loaded=await page.evaluate(()=>{
            const v=current(s),a=JSON.stringify(v.play),z=read(slot)
            miniRun=null;s=z;view='game';render()
            return v.id===current(s)?.id&&a===JSON.stringify(current(s)?.play)
         })
         assert(loaded)
         loads++
       }
     }
     const call=playable?row.path[path.length]:''
     const target=playable?page.locator('button:visible:not([disabled])').filter({hasText:{f:/수건을 빙빙/,s:/천장을 가리/,k:/수건을 한 번/}[call]}).first():page.locator('button[data-auto]:visible:not([disabled])').first()
     await target.waitFor({timeout:16000})
     await target.scrollIntoViewIfNeeded()
     if(width<900)await target.tap({timeout:22000});else await target.click({timeout:22000})
     if(playable)path+=call
    }
    assert(ok&&loads===1)
    assert.deepEqual(errors,[])
   }catch(err){
    await page.screenshot({path:join(out,'fail-'+id+'.png')}).catch(()=>{})
    console.error(id,(await page.locator('body').innerText()).slice(0,390))
    throw err
   }
  }
  await page.close()
 }
}finally{await browser.close();server.close()}
