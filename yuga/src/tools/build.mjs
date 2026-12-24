/** Produce one offline HTML file from game/. Node 18+, no server or npm dependencies. */
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,extname} from 'node:path'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url)),folder=resolve(root,'game')
const args=process.argv.slice(2)
const out=args.find(k=>!k.startsWith('--'))
const target=out?resolve(out):resolve(root,'dist/yuga.html')
const preview=args.includes('--preview')
const edition=preview?'preview-937':'stable'
const read=(p,format='utf8')=>readFileSync(resolve(folder,p),format)
const names=new Set(readdirSync(resolve(folder,'art')).filter(p=>/\.(png|webp)$/.test(p)).sort())
const pictures={}
for(let name of names){
 assert.match(name,/^[A-Za-z0-9_-]+\.(png|webp)$/)
 pictures[name]=read('art/'+name,'base64')
}
const files=`<script id="drawingBank" type="application/json">${JSON.stringify(pictures)}</script>
<script>
'use strict';
(()=>{
  globalThis.YugaEdition='${edition}'
  const el=document.getElementById('drawingBank'),table=JSON.parse(el.textContent)
  el.remove()
  const files=globalThis.YugaFiles=Object.create(null)
  for(const name of Object.keys(table)){
   Object.defineProperty(files,name,{enumerable:true,configurable:true,get(){
    const text=atob(table[name]),raw=new Uint8Array(text.length)
    for(let i=0;i<text.length;i++)raw[i]=text.charCodeAt(i)
    const url=URL.createObjectURL(new Blob([raw],{type:name.endsWith('.png')?'image/png':'image/webp'}))
    delete table[name]
    Object.defineProperty(files,name,{enumerable:true,value:url})
    return url
   }})
  }
})()
</script>`
let html=read('index.html')
const paths=[],styles=[]
html=html.replace('<meta charset="utf-8">',`<meta charset="utf-8">
<meta name="yuga-build" content="${edition}">`)
html=html.replace(/<link href="([-\w.]+\.css)" rel="stylesheet">/g,(_,path)=>{
 styles.push(path)
 return '<style>\n'+read(path).replace(/url\((fonts\/[\w.-]+\.woff2)\)/g,(_,k)=>'url(data:font/woff2;base64,'+read(k,'base64')+')')+'\n</style>'
})
html=html.replace(/<script src="([-\w.]+\.js)"><\/script>/g,(_,path)=>{
 paths.push(path)
 const js=read(path)
 new Script(js,{filename:path})
 assert(!/<\/script/i.test(js),'unexpected closing tag in '+path)
 return (paths.length===1?files+'\n':'')+'<script>\n'+js+'\n</script>'
})
assert.equal(paths.at(-1),'app.js')
assert(paths.length>20&&styles.length>=2)
assert(!html.includes('src="data.js"')&&!html.includes('url(fonts/'))
assert.equal(extname(target),'.html')
if(existsSync(target))assert(readFileSync(target,'utf8').slice(0,360).includes('name="yuga-build"'),'다른 파일을 덮어쓸 수 없습니다')
if(!args.includes('--check')){
 mkdirSync(dirname(target),{recursive:true})
 writeFileSync(target,html)
}
console.log('스크립트',paths.length,'스타일',styles.length,'그림 파일',names.size,(Buffer.byteLength(html)/1048576).toFixed(2),'MiB',target)
