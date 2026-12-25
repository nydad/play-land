// 그림 8·9에서 빈 배경과 배역을 요청한 장면을 따로 렌더링해 인물이 실제로 보이는지 검사한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync}from 'node:fs'
import assert from 'node:assert/strict'
const [out,mode='new',n='8',families='0,3']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const server=await serve(resolve('dist')),browser=await launch(),errors=[]
mkdirSync(out,{recursive:true})
const positive=n==='8'?[2,3,5,6]:[4,5]
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 page.setDefaultTimeout(180000)
 page.on('pageerror',x=>errors.push(x.message.slice(0,180)))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1))})
 await page.goto(server.url,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
 for(const h of families.split(',').map(Number)){
   await page.evaluate(({h,n})=>{
     s=makeFamily({girl:h%2,mom:h>>1&1,diff:h%3,name:h%2?'하은':'지우'},510007+h*7919)
     s.turn=turnOf('초6-9');s.board=planBoard(s,'balance');issueMonth(s)
     artLoad(['moments'+n,'kids','momdad1','momdad2','startled','quiet','proud','cheer','sulky','home','boys','girls'])
   },{h,n})
   for(let cell=1;cell<=9;cell++){
     const name=h+'-'+cell,isCast=positive.includes(cell)
     const result=await page.evaluate(async({n,cell,isCast})=>{
       const place='moments'+n+':'+cell,story=n==='9'
       const want=(story&&cell===4)?'me':(!story&&cell===2)?'family':'child'
       const face=story?(cell===4?'startled':'quiet'):cell===5?'giggle':cell===2?'home':'cheer'
       const light=story?cell===5?'dusk':[1,9].includes(cell)?'night':'day':'day'
       const v={place,who:want,face,light}
       const keep=JSON.stringify(s)
       const one=await sceneShot(s,v,35000),plain=await sceneShot(s,{...v,who:'none'},35000)
       const rgb=(sheet)=>sheet.getContext('2d').getImageData(0,0,sheet.width,sheet.height).data
       const a=rgb(one),b=rgb(plain)
       let changed=0,sum=0,box=[one.width,one.height,0,0]
       for(let i=0;i<a.length;i+=4){
         const v=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
         if(v<=32)continue
         sum+=v;changed++
         const x=i/4%one.width,y=Math.floor(i/4/one.width)
         box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]
       }
       const img=one.toDataURL('image/png').split(',')[1]
       return {place,want,face,changed,box,share:Math.round(1000*changed/(one.width*one.height))/10,same:keep===JSON.stringify(s),img}
     },{n,cell,isCast})
     writeFileSync(join(out,name+'.png'),Buffer.from(result.img,'base64'))
     const should=isCast&&mode==='new'
     console.log([name,result.place,result.want,result.face,result.changed,result.share,result.box.join('/'),result.same].join('\t'))
     assert.equal(result.same,true)
     if(should){if(result.changed<6500)errors.push(name+'에 배역이 보이지 않음')}
     else if(result.changed>0)errors.push(name+'에 불필요한 배역이 나타남')
   }
 }
 assert.deepEqual(errors,[])
 await page.close()
}finally{await browser.close();server.close()}
