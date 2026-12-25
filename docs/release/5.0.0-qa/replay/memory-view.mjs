// 연출 전용 검수. 판정과 출현률은 별도 검사한다. 초6 2학기 저장에서 사건과 직전 선택만 고정한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync}from 'node:fs'
import assert from 'node:assert/strict'
const [out,looks='360,1280',kinds='0,1',variant='new']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const server=await serve(process.env.SOURCE==='1'?undefined:resolve('dist')),browser=await launch(),errors=[]
const scenes=['shoes-3','shoes-4','desk-1','work-2','work-3','meal-1','meal-4','red-mart','red-mate']
const checks=['shoes-1','shoes-2','desk-2','desk-3','desk-4','work-1','work-4','meal-2','meal-3','red-fee','black']
mkdirSync(out,{recursive:true})
try{
 for(const width of looks.split(',').map(Number)){
  const height=width===360?560:width===390?664:800
  const page=await browser.newPage({viewport:{width,height},isMobile:width<920,hasTouch:width<920,reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  const assets=[]
  page.on('pageerror',x=>errors.push(x.message.slice(0,140)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1));if(r.url().includes('moments9'))assets.push(r.status())})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  for(const family of kinds.split(',').map(Number)){
   const records=await page.evaluate(({family,scenes,checks,variant})=>{
    const little=(id,side=0)=>{
      const [key,step]=id.split('-'),z=makeFamily({girl:family%2,mom:family>>1&1,diff:family%3,name:family%2?'하은':'지우'},510007+family*7919)
      z.turn=turnOf('초6-9')
      z.board=planBoard(z,'balance')
      issueMonth(z)
      Object.assign(z,{affair:null,omen:null,nap:null,yarn:null,week:1,queue:[]})
      if(['shoes','meal','desk','work'].includes(key)){
       z.yarn={id:key,step:+step,at:weekNo(z),how:Array(+step-1).fill(side),told:null}
       for(let i=1;i<+step;i++)z.seen['z2-'+key+'-'+i]=z.turn-1
      }else z.현금=id==='black'?32:-120
      const item={kind:'story',id:'z2-'+id,week:1}
      z.queue=[item]
      return z
    }
    globalThis.storyQA=little
    const notes=[]
    for(const id of [...scenes,...checks])for(const side of [0,1,2]){
      const z=little(id,side),q=z.queue[0],v=openStory(z,q)
      if(!v)throw Error('대사를 열 수 없음 '+id)
      const state=JSON.stringify(z),v0=JSON.stringify(v)
      const c=variant==='new'?yarnPhoto(v):v
      const expect=scenes.indexOf(id)+1
      if(JSON.stringify(z)!==state||JSON.stringify(v)!==v0)throw Error('화면이 저장을 바꿈 '+id)
      if(expect&&variant==='new'){
         if(c.place!=='moments9:'+expect||c.who!==([4,5].includes(expect)?v.who:'none'))throw Error(id+' '+[c.place,c.who])
      }else if(c!==v)throw Error('장면이 일찍 나왔다 '+id)
      notes.push([id,side,v.place,v.who,c.place,c.who,v.title,v.picks.map(p=>p.i)])
    }
    return notes
   },{family,scenes,checks,variant})
   assert.equal(records.length,60)
   writeFileSync(join(out,width+'-'+family+'.json'),JSON.stringify(records))
   for(const [idx,id]of scenes.entries()){
    const first=await page.evaluate(({id,family})=>{
       flowClear()
       s=globalThis.storyQA(id,family%3)
       view='game';miniRun=null
       const item=current(s)
       const original=openStory(s,item)
       storyView(item)
       return {before:original.place,tag:document.getElementById('stage').getAttribute('aria-label'),title:original.title}
    },{id,family})
    if(idx===0&&variant==='new'&&!await page.evaluate(()=>!!globalThis.photoCheck)){
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('moments9')&&r.responseEnd>0))
      await page.evaluate(async()=>{
        const src=performance.getEntriesByType('resource').find(r=>r.name.includes('moments9')).name
        const im=new Image()
        im.src=src
        await im.decode()
        const a=document.createElement('canvas')
        a.width=im.naturalWidth;a.height=im.naturalHeight
        const ac=a.getContext('2d')
        ac.drawImage(im,0,0)
        const raw=ac.getImageData(0,0,a.width,a.height).data
        const get=(p,w,h,n=0,col=0,row=0,dy=0)=>{
          const pix=[]
          for(let y=2;y<=14;y+=2)for(let x=3;x<28;x+=2){
            const rgb=[0,0,0]
            for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
              const px=Math.floor((col+(x+i*.13)/28)*w/(n||1)),py=Math.min(h-1,Math.max(0,Math.floor((row+(y+j*.13)/16)*h/(n||1)+dy)))
              const pos=4*(w*py+px)
              for(let k=0;k<3;k++)rgb[k]+=p[pos+k]
            }
            pix.push((rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)/25)
          }
          return pix
        }
        // 저녁·비·형광등으로 밝기가 바뀐다. 전체와 인물 반대편의 명암 상관도를 따로 본다.
        function standard(p){
          // 두 사람이 함께 나온 로비에서는 양쪽 얼굴 사이의 화분과 위쪽 창틀·조명이 노출된다.
          const zones=[p,p.filter((_,i)=>i%13>=6),p.filter((_,i)=>i%13<7),p.slice(0,26),p.filter((_,i)=>i%13>=5&&i%13<=7)]
          return zones.map(arr=>{
            const m=arr.reduce((a,b)=>a+b,0)/arr.length
            const norm=Math.sqrt(arr.reduce((a,b)=>a+(b-m)**2,0))||1
            return arr.map(v=>(v-m)/norm)
          })
        }
        const original=Array.from({length:9},(_,k)=>standard(get(raw,a.width,a.height,3,k%3,Math.floor(k/3))))
        globalThis.photoCheck=()=>{
          const el=document.querySelector('#stage'),w=el.width,h=el.height
          // 화면 너비에 맞춰 잘린 무대의 실제 세로 이동을 되돌리고 같은 지점끼리 비교한다.
          const style=getComputedStyle(el),scale=Math.max(el.clientWidth/w,el.clientHeight/h)
          const showH=style.objectFit==='cover'?Math.min(h,Math.round(el.clientHeight/scale)):h
          const pos=style.objectPosition.split(' ')[1],py=pos?.endsWith('%')?parseFloat(pos)/100:.5
          const dy=showH>h-4?0:Math.round((h-showH)*py)-(h-showH)*.4
          const pix=standard(get(el.getContext('2d').getImageData(0,0,w,h).data,w,h,0,0,0,dy))
          return original.map((cell,i)=>{
            const scores=cell.map((p,j)=>p.reduce((s,b,k)=>s+b*pix[j][k],0))
            return {index:i+1,err:Math.round(100*(1-(.35*scores[0]+.65*Math.max(...scores))))}
          }).sort((x,y)=>x.err-y.err)
        }
      })
    }
    if(variant==='new'){
     try{
      await page.waitForFunction(cell=>{const [best,next]=photoCheck();return best.index===cell&&best.err<=54&&next.err>=best.err+5},idx+1,{polling:350,timeout:52000})
     }catch(err){
       console.error('기대 칸',idx+1,'관찰',await page.evaluate(()=>photoCheck().slice(0,3)))
       await page.screenshot({path:join(out,'miss-'+(idx+1)+'.png')})
       throw err
     }
    }
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
    const status=await page.evaluate(()=>({
      over:document.documentElement.scrollWidth-innerWidth,art:globalThis.photoCheck?.()[0],
      body:document.body.innerText.slice(0,1200),title:document.getElementById('stage').getAttribute('aria-label'),
      text:document.getElementById('book').innerText.slice(0,360)
    }))
    const name=width+'-'+family+'-'+(idx+1)+'-'+id
    await page.screenshot({path:join(out,name+'.png')})
    console.log([name,first.before,status.title,status.over,status.art?.index,status.art?.err].join('\t'))
    if(variant==='new')assert.equal(status.art.index,idx+1)
    assert(status.over<=1)
    assert(!/undefined|NaN|\[object Object\]/.test(status.body))
    assert(!errors.length,JSON.stringify(errors))
   }
  }
  if(variant==='new')assert(assets.length&&assets.every(n=>n===200),JSON.stringify(assets))
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
