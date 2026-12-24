// Browser release. Share content-addressed resources between the main game and the chapter selector.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { Script } from 'node:vm'
import assert from 'node:assert/strict'

const src=fileURLToPath(new URL('../',import.meta.url)),folder=join(src,'game')
const page=resolve(process.argv[2]),out=dirname(page)
assert.equal(page,join(out,'index.html'))
mkdirSync(join(out,'assets'),{recursive:true})
const text=p=>readFileSync(join(folder,p),'utf8')
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
function pack(name,raw){
 const hash=createHash('sha256').update(raw).digest('hex').slice(0,12)
 const ext=extname(name)
 const file=name.slice(0,-ext.length)+'-'+hash+ext
 writeFileSync(join(out,file),raw)
 return file
}
const art={}
for(const name of readdirSync(join(folder,'art')).sort()){
 assert.match(name,/^[\w-]+\.(png|webp)$/)
 art[name]=pack('assets/'+name,readFileSync(join(folder,'art',name)))
}
const fonts={}
for(const name of readdirSync(join(folder,'fonts')).sort().filter(k=>k.endsWith('.woff2'))){
 fonts['fonts/'+name]=pack('assets/'+name,readFileSync(join(folder,'fonts',name)))
}
const sceneJSON=execFileSync(process.execPath,[join(src,'tools','reel.cjs'),'--json'],{encoding:'utf8',maxBuffer:8000000})
const chapters=JSON.parse(sceneJSON).cards
assert.equal(chapters.length,42)
assert.equal(new Set(chapters.map(c=>c.id)).size,chapters.length,'Duplicate scene shortcut')
let html=text('index.html')
const styles=[],scripts=[]
html=html.replace(/<link href="([-\w.]+\.css)" rel="stylesheet">/g,(_,path)=>{
 styles.push(text(path).replace(/url\((fonts\/[\w.-]+\.woff2)\)/g,(_,font)=>{
  assert(fonts[font],font);return 'url('+fonts[font]+')'
 }))
 return ''
})
html=html.replace(/<script src="([-\w.]+\.js)"><\/script>/g,(_,path)=>{
 let script=text(path)
 if(path==='welcome.js'){
  const nav='<nav class="topBtns" aria-label="게임 설정">'
  script=replace(script,nav,nav+'<a class="hubLink" href="../" aria-label="play land 게임 목록">◀ 게임 목록</a>')
 }
 if(path==='app.js'){
  const menu="['info:play','ticket','게임 방법']"
  script=replace(script,menu,"...(globalThis.YugaEdition==='scenes'?[['openReel','photo','장면 골라 보기'],['mainWeb','home','본편 열기']]:home?[['webChapters','photo','장면 골라 보기']]:[]),"+menu)
 }
 scripts.push(script)
 return ''
})
assert(scripts.length>=30&&styles.length>=4)
styles.push(text('../reel/reel.css'),`
.welcome .topBtns .hubLink{font:14px/1.3 var(--dot);background:#34516e;color:#fff7d7;border:2px solid var(--rim);box-shadow:0 2px #282035,inset 0 2px #8eb1bd,inset 0 -2px #213852;border-radius:4px;text-decoration:none;display:inline-flex;align-items:center;align-self:stretch;padding:0 12px;white-space:nowrap;min-height:37px}
.welcome .topBtns .hubLink:hover{background:#457689;color:white}
.reel .reelFoot a{color:var(--pine);font-weight:bold;padding-block:3px}
@media(max-width:600px){.welcome .topBtns .hubLink{font-size:12px;padding:0 7px;min-height:35px}}
@media(max-aspect-ratio:1/1){.welcome .topBtns .hubLink{font-size:12px;padding:0 6px;min-height:36px}}
`)
const css=pack('game.css',styles.join('\n'))
scripts.unshift(`'use strict'
globalThis.YugaEdition=document.querySelector('meta[name=yuga-build]').content
globalThis.YugaFiles=${JSON.stringify(art)}`)
scripts.push(`
YugaUI.tap('webChapters',()=>location.assign('./scenes.html'))
YugaUI.tap('mainWeb',()=>{if(YugaUI.s)YugaUI.persist();location.assign('./')})
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('../sw.js').catch(()=>{}),{once:true})
`)
const code=scripts.join('\n;\n')
new Script(code)
const bundle=pack('game.js',code)
const reelCode=replace(text('../reel/reel.js'),'본편과 따로 저장됩니다.','<a href="./">본편 열기</a> · 따로 저장됩니다.')
new Script(reelCode)
const reel=pack('chapters.js',reelCode)
const base='https://nydad.github.io/play-land/yuga/'
function render(scenes){
 const title=scenes?'육아 1회차 · 장면 골라 보기':'육아 1회차 · 태어난 날부터 만 8세까지'
 const desc=scenes?'어린이집에서 전화가 온 순간부터 돌잡이와 입학까지. '+chapters.length+'개 장면 중 한 곳에서 바로 시작하세요.':'오늘은 누가 먼저 퇴근할까? 태어난 날부터 만 8세까지 맞벌이 부부의 일정을 맞추고, 우리 집만의 놀이와 추억을 만들어 보세요.'
 const tags=`<meta name="yuga-build" content="${scenes?'scenes':'stable'}">
<meta name="description" content="${desc}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob: data:; base-uri 'none'; object-src 'none'; form-action 'none'">
<link rel="manifest" href="${scenes?'..':'.'}/manifest.webmanifest">
<link rel="apple-touch-icon" href="${scenes?'..':'.'}/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="${scenes?'play land':'육아 1회차'}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:url" content="${base}${scenes?'scenes.html':''}">
<meta property="og:image" content="${base}card.webp">
<meta property="og:image:width" content="1120"><meta property="og:image:height" content="560">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="font" href="${fonts['fonts/Galmuri11-Bold.woff2']}" type="font/woff2" crossorigin>
<link rel="preload" as="image" href="${art['title-blossomphone.webp']}" media="(max-aspect-ratio:4/5)">
<link rel="preload" as="image" href="${art['title-blossomday.webp']}" media="(aspect-ratio > 4/5)">
<link rel="stylesheet" href="${css}">
<script defer src="${bundle}"></script>
${scenes?'<script defer src="'+reel+'"></script>':''}`
 let result=replace(html,'<title>육아 1회차 · 태어난 날부터 만 8세까지</title>','<title>'+title+'</title>\n'+tags)
 result=replace(result,'<link rel="icon" href="data:,">','<link rel="icon" href="../icon.svg" type="image/svg+xml">')
 if(scenes)result=replace(result,'</body>','<script id="chapters" type="application/json">'+sceneJSON.replaceAll('<','\\u003c')+'</script></body>')
 return result.replace(/\n{3,}/g,'\n')
}
writeFileSync(page,render(false))
writeFileSync(join(out,'scenes.html'),render(true))
console.log('육아 1회차 · Web',bundle,css,Object.keys(art).length,'images,',chapters.length,'chapters')
