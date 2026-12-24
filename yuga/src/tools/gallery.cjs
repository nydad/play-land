'use strict'
// Offline edition. Uses the same small atlases as the game, without a server.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..'),read=(p,enc='utf8')=>fs.readFileSync(path.join(root,p),enc)
const rows=JSON.parse(read('data/art.json')),motion=JSON.parse(read('data/motion.json'))
const source='globalThis.Drawings='+JSON.stringify({rows,motion}).replaceAll('<','\\u003c')+';\n'
fs.writeFileSync(path.join(root,'gallery','records.js'),source)
require('../game/artlist.js')
let assets={}
for(const r of rows){
 const name=YugaArt[r.id]?.file
 assert(name,r.id)
 if(!assets[name])assets[name]=read('game/art/'+name,'base64')
}
for(let a of motion)assets[a.file]=read('game/art/'+a.file,'base64')
const code=read('gallery/shelf.js')
const css=read('gallery/shelf.css').replace(/url\(\.\.\/game\/fonts\/([\w-]+\.woff2)\)/g,(_,n)=>'url(data:font/woff2;base64,'+read('game/fonts/'+n,'base64')+')')
const info=[read('game/artlist.js'),read('game/licenses.js'),source,code].join('\n')
assert(!/<\/script/i.test(info))
const html=read('gallery/index.html')
 .replace(/<link rel="stylesheet" href="shelf.css">/,()=>'<style>'+css+'</style>')
 .replace(/<script src="\.\.\/game\/artlist.js">[\s\S]*?<\/script>\s*<\/body>/,()=>'<script type="application/json" id="bank">'+JSON.stringify(assets)+'</script>\n<script>'+info+'</script></body>')
assert(!html.includes('<script src='))
const dest=path.resolve(process.argv[2]||'dist/art.html')
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html)
console.log(path.basename(dest),rows.length,'그림',motion.length*2,'동작',Object.keys(assets).length,'리소스',Math.round(Buffer.byteLength(html)/1048576*10)/10,'MiB')
