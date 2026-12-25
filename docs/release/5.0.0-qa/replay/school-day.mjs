// 실제 초5~고3의 이벤트 직전 저장으로 아홉 칸의 노출과 예외를 확인한다.
// node school-day.mjs 저장폴더 결과폴더 360,1280 00,11 new
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync,readFileSync,existsSync}from 'node:fs'
import assert from 'node:assert/strict'
const [records,out,looks='360,1280',kinds='00,11',variant='new']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const server=await serve(process.env.SOURCE==='1'?undefined:resolve('dist')),browser=await launch(),errors=[]
const scenes=['a-chart','c-socks','a-bus','c-tasks','b-nightfood','b-pimple','c-interview','rush-t92','wait-t119']
mkdirSync(out,{recursive:true})
try{
 for(const width of looks.split(',').map(Number)){
  const height=width===360?560:width===390?664:width===412?860:800
  const page=await browser.newPage({viewport:{width,height},isMobile:width<920,hasTouch:width<920,reducedMotion:'reduce'})
  page.setDefaultTimeout(150000)
  const assets=[]
  page.on('pageerror',x=>errors.push(x.message.slice(0,140)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1));if(r.url().includes('moments10'))assets.push(r.status())})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  for(const family of kinds.split(',')){
   const result=[]
   for(const [idx,id]of scenes.entries()){
    const src=join(records,id+'-'+family+'-1.json')
    assert(existsSync(src),'실제 사건 파일이 없다. '+src)
    const {s:z,index}=JSON.parse(readFileSync(src))
    const first=await page.evaluate(({z,id,index})=>{
       flowClear();s=z;view='game';miniRun=null
       const item=current(s)
       if(item!==s.queue[index])throw Error('다른 일 '+id+' '+JSON.stringify(item))
       const before=JSON.stringify([s.turn,s.week,s.현금,s.부부,s.신뢰,s.열정,s.피로,s.offers,s.pending])
       globalThis.keepNow=()=>before===JSON.stringify([s.turn,s.week,s.현금,s.부부,s.신뢰,s.열정,s.피로,s.offers,s.pending])
       if(item.kind==='story'){
        const original=openStory(s,item)
        if(original?.id!==id)throw Error('다른 사건 '+id)
        storyView(item)
        return {before:original.place,title:original.title}
       }
       if(item.kind==='rush'){
        rushView(item)
        const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('접수 창을 연다'))
        if(!b)throw Error('접수 단추가 없다')
        return {before:'rush',title:b.innerText}
       }
       if(item.kind==='wait'){
        item.step='last'
        waitView(item)
        item.n=item.calls.findIndex(q=>q.at>1020)
        if(item.n<0)throw Error('저녁 전화가 없다')
        item.mode='ring';item.again=false
        waitView(item)
        return {before:'wait',title:item.calls[item.n].at}
       }
       throw Error('처리하지 않는 사건 '+id)
    },{z,id,index})
    if(idx===0&&variant==='new'&&!await page.evaluate(()=>!!globalThis.photoCheck)){
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('moments10')&&r.responseEnd>0))
      await page.evaluate(async()=>{
        const src=performance.getEntriesByType('resource').find(r=>r.name.includes('moments10')).name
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

    const name=width+'-'+family+'-'+(idx+1)+'-'+id
    const folded=await page.evaluate(()=>document.querySelector('#stage').clientHeight===0&&!!document.querySelector('#left .frame.ad-off')&&!!document.getElementById('ad-phone'))
    const match=variant==='new'&&!folded
    if(folded)assert.equal(idx,8)
    if(match){
     try{
      await page.waitForFunction(cell=>{const [best,next]=photoCheck();return best.index===cell&&best.err<=58&&next.err>=best.err+5},idx+1,{polling:350,timeout:30000})
     }catch{
       console.error('기대 칸',idx+1,'관찰',await page.evaluate(()=>photoCheck().slice(0,3)))
       await page.screenshot({path:join(out,'miss-'+name+'.png')})
       errors.push('그림 '+name)
     }
    }
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
    const status=await page.evaluate(()=>({
      over:document.documentElement.scrollWidth-innerWidth,art:globalThis.photoCheck?.()[0],
      body:document.body.innerText.slice(0,1200),tag:document.getElementById('stage').getAttribute('aria-label'),
      stable:globalThis.keepNow(),size:['Width','Height'].map(a=>document.querySelector('#stage')['client'+a]),
      text:document.getElementById('book').innerText.slice(0,360),view,
      buttons:[...document.querySelectorAll('button:not([disabled])')].filter(x=>x.offsetWidth).map(x=>x.innerText.trim().slice(0,28))
    }))
    await page.screenshot({path:join(out,name+'.png')})
    console.log([name,first.before,status.tag,status.over,status.art?.index,status.art?.err,status.stable,status.size.join('×'),status.view].join('\t'))
    if(!status.stable||status.over>1||!folded&&Math.min(...status.size)<=0||!status.buttons.length||/undefined|NaN|\[object Object\]/.test(status.body))errors.push('진행 '+name)
    if(idx===7)assert(await page.evaluate(()=>{
       const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('접수 창을 연다'))
       b.click()
       const q=current(s)
       return view==='race'&&q?.rush?.n===0&&document.body.innerText.includes('남은 기회')&&keepNow()
    }))
    if(idx===8)assert(await page.evaluate(()=>{
      const b=document.getElementById('ad-phone')?.querySelector('button.ad-answer')
      if(!b)return false
      const r=b.getBoundingClientRect()
      return r.width>0&&r.top>0&&r.bottom<=innerHeight+1&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }))
    result.push({name,first,status,folded})
    writeFileSync(join(out,width+'-'+family+'.json'),JSON.stringify(result))
   }
  }
  if(variant==='new')assert(assets.length&&assets.every(n=>n===200),JSON.stringify(assets))
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
