import {readFileSync,writeFileSync} from "node:fs"
import {fileURLToPath} from "node:url"
import {dirname,resolve} from "node:path"
const here=dirname(fileURLToPath(import.meta.url))
const text=file=>readFileSync(resolve(here,file),'utf8')
const data=(file,type)=>'data:'+type+';base64,'+readFileSync(resolve(here,file)).toString('base64')
const css=text('style.css').replace(/url\((assets\/[\w.-]+\.woff2)\)/g,(_,file)=>'url('+data(file,'font/woff2')+')')
let html=text('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
html=html.replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>{
  let script=text(file)
  if(file==='art.js'){
    const names=['town','after','dream','season','kids','family','cheer','phone','focus','years','quiet']
    const atlas=Object.fromEntries(names.map(n=>[n,data('assets/'+n+'.webp','image/webp')]))
    script='const packedArt='+JSON.stringify(atlas)+';\n'+script
  }
  return '<script>'+script.replaceAll('</script>','<\\/script>')+'</script>'
})
html=html.replace('</body>',()=>'<!--\n'+text('assets/LICENSE.txt').replaceAll('--','==')+'\n-->\n</body>')
writeFileSync(process.argv[2]||'K-ipsi.html',html)
