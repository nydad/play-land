'use strict'
/* The optional play-and-read bundle contains the separate research documents. */
const fs=require('node:fs'),path=require('node:path')
const dest=path.resolve(process.argv[2]||'collection/index.html')
const read=(f,enc='base64')=>fs.readFileSync(path.join(__dirname,'../game',f),enc)
const photo=name=>'data:image/webp;base64,'+read('art/'+name+'.webp')
const h=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const extras=[
 ['scenes.html','still-newphone','장면 골라 보기','발표 10분 전, 어린이집에서 전화가 왔다.','36개 장면 중 하나를 골라 바로 시작'],
 ['art.html','still-picturepoint','우리 가족 사진관','방금 웃었어! 한 장 더 찍을까?','인물과 배경을 골라 사진으로 저장'],
 ['cases.html','still-craftB','육아 사례집','그때 다른 답을 골랐다면 어떻게 됐을까?','사건 1,005개와 뒷이야기 · 내용 미리 보기']
]
const research=[
 ['research.pdf','PDF','나이별 육아와 게임 설계','검진·접종부터 하교까지, 36쪽'],
 ['research.xlsx','XLSX','우리 집 달력과 조사표','출생일과 퇴근 시간을 바꿔 보세요'],
 ['play-review.md','MD','두 게임을 비교한 기록','학부모 1회차와 플레이 방식 비교']
]
const html=`<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>육아 1회차 · 게임과 자료 모음</title>
<meta name="theme-color" content="#284b65"><link rel="icon" href="data:,">
<style>
@font-face{font-family:gal;src:url(data:font/woff2;base64,${read('fonts/Galmuri11.woff2')}) format('woff2');font-weight:100 599;font-display:swap}
@font-face{font-family:gal;src:url(data:font/woff2;base64,${read('fonts/Galmuri11-Bold.woff2')}) format('woff2');font-weight:600 1000;font-display:swap}
*{box-sizing:border-box}
body{font:16px/1.55 gal,system-ui,sans-serif;background:repeating-linear-gradient(45deg,transparent 0 8px,#c0efec0e 8px 10px),linear-gradient(150deg,#466f86,#27445f 90%);color:#fffae2;word-break:keep-all;overflow-wrap:anywhere;min-height:100svh;margin:0;text-wrap:pretty;font-synthesis:none;-webkit-text-size-adjust:100%}
main{max-width:1056px;margin:auto;padding:clamp(18px,4vh,44px) 24px 25px}
a{color:inherit;text-underline-offset:4px}
a:focus-visible,summary:focus-visible{outline:3px solid #fff59b;outline-offset:4px}
h1,h2,p{margin:0}
img{display:block;width:100%;image-rendering:pixelated;object-fit:cover}
header,section,nav{display:grid;gap:16px}
.frame{background:#fff4d6;color:#2e2a3a;border:2px solid #2e2738;box-shadow:0 5px #1a2b41,inset 0 -4px #eab684;overflow:hidden;border-radius:6px;text-decoration:none}
header{grid-template-columns:47% 1fr;align-items:center;gap:0}
.cover{position:relative;height:100%;min-height:288px;border-right:2px solid #2e2738}
.cover img{position:absolute;inset:0;width:100%;height:100%}
.intro{padding:24px 30px 29px}
.intro>em{font-style:normal;color:#246557;font-size:16px;font-weight:bold}
h1{font-size:clamp(45px,5.5vw,64px);letter-spacing:-.075em;line-height:1.22;margin:3px 0 9px;text-shadow:0 3px #ffca82}
h1 b{color:#a83a21}
.intro p{color:#643f31;text-wrap:balance;line-height:1.6}
.play,a.frame,.book{transition:translate .13s,filter .12s}
.play{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:20px;font-weight:bold;padding:11px 15px 13px;background:#ffca76;border:2px solid #302738;box-shadow:inset 0 3px #fff4b9,inset 0 -4px #ec9550,0 3px #432f3b;border-radius:4px;color:#3e2530;text-decoration:none;margin-top:18px}
.play:focus-visible{outline-color:#146255}
.play i{font:18px/1 system-ui}
section,nav{grid-template-columns:repeat(3,minmax(0,1fr))}
section{margin-top:22px}
.tile>img{aspect-ratio:2.45;object-position:50% 45%;border-bottom:2px solid #2e2738}
.tile>div{padding:14px 14px 18px}
.tile h2{font-size:21px;letter-spacing:-.04em;line-height:1.3;display:flex;align-items:center;justify-content:space-between;gap:10px;color:#155e53}
.tile h2 span{font:700 23px/1 system-ui}
.tile p{font-size:14px;color:#643f31;margin-top:6px;letter-spacing:-.03em}
.work{display:flex;align-items:center;gap:14px;margin:25px 0 12px}
.work h2{font-size:19px}
.work::after{content:"";height:2px;background:#80a5b5;box-shadow:0 2px #1f3750;flex:auto}
.book{text-decoration:none;display:grid;grid-template-columns:1fr auto;align-content:baseline;gap:5px 8px;padding:12px 13px 14px;border:2px solid #192e47;background:#294760;box-shadow:inset 0 2px #648399,0 3px #192e47;border-radius:5px}
.book b{font-size:16px}
.book span{font:700 12px/1.15 system-ui;color:#193844;align-self:center;background:#b5e3c9;padding:3px 6px;border-radius:2px}
.book small{font-size:14px;color:#d3eceb;grid-column:1/-1}
footer{margin-top:21px;color:#e1eeec;font-size:14px}
.shots{display:flex;flex-wrap:wrap;gap:4px 18px;margin-bottom:10px}
.shots a{color:#ffedbf}
summary{cursor:pointer;color:#ffedbf}
pre{white-space:pre-wrap;max-width:100%;font:12px/1.5 system-ui}
@media(hover:hover) and (prefers-reduced-motion:no-preference){a.frame:hover,.book:hover,.play:hover{translate:0 -2px;filter:brightness(1.05)}}
@media(max-width:860px){
 main{padding-inline:16px}.intro{padding:18px 20px 24px}.intro p{font-size:15px}.cover{min-height:255px}
 section,nav{gap:11px}.tile h2{font-size:18px}.tile p,.book small{font-size:13px}.book b{font-size:15px}.tile>div,.book{padding:11px 10px 14px}
}
@media(max-width:700px){
 main{max-width:538px;padding:13px 12px 22px}
 header,section,nav{grid-template-columns:auto}
 .cover{min-height:0;aspect-ratio:2;border:0;border-bottom:2px solid #2e2738}
 .intro{padding:14px 16px 19px}.intro>em{font-size:14px}.intro p{font-size:14px}
 h1{font-size:41px}.play{font-size:17px;margin-top:12px}
 section{margin-top:16px;gap:14px}
 .tile{display:grid;grid-template-columns:36% auto;align-items:stretch}
 .tile>img{height:100%;aspect-ratio:auto;border-bottom:0;border-right:2px solid #2e2738}
 .tile h2{font-size:17px}.tile p{line-height:1.46}.work h2{font-size:17px}.work{margin-top:20px}
 .book{padding:11px 13px}footer{font-size:13px}
}
</style></head><body>
<main>
<header class="frame">
 <div class="cover"><img src="${photo('title-morning')}" alt="아침 햇살 아래, 품에 안긴 아기에게 아빠가 인사한다."></div>
 <div class="intro">
  <em>태어난 날부터 첫 등굣길까지</em>
  <h1>육아 <b>1</b>회차</h1>
  <p>오늘은 누가 먼저 퇴근할까? 두 사람의 일정을 맞추고, 하루가 다르게 자라는 아이와 우리 집만의 추억을 만들어요.</p>
  <a class="play" href="yuga.html">본편 열기<i aria-hidden="true">▶</i></a>
 </div>
</header>
<section aria-label="장면과 그림, 사례집">
${extras.map(([file,image,title,tag,desc])=>`<a class="tile frame" href="${file}" aria-label="${h(title+' · '+desc)}"><img src="${photo(image)}" alt=""><div><h2>${title}<span aria-hidden="true">›</span></h2><p>${tag}</p><p>${desc}</p></div></a>`).join('\n')}
</section>
<div class="work"><h2>조사와 기획</h2></div>
<nav aria-label="조사와 기획">
${research.map(([file,ext,label,desc])=>`<a class="book" href="${file}"><b>${label}</b><span>${ext}</span><small>${desc}</small></a>`).join('\n')}
</nav>
<footer>
 <div class="shots"><a href="first-look.jpg">플레이 화면 모아 보기</a><a href="three-kids.jpg">같은 14개월, 세 아이의 다른 반응</a></div>
 <p>첫 등교를 기념하고 만 여덟 살까지 더 놀 수 있어요. 본편과 장면 선택판은 따로 저장됩니다.</p>
 <p>기록을 옮길 땐 저장함에서 ‘파일 받기’를 누른 뒤 다른 쪽 저장함에서 ‘저장 파일 열기’를 고르세요.</p>
 <details><summary>글꼴 사용권 · 갈무리</summary><pre>${h(read('fonts/Galmuri-LICENSE.txt','utf8'))}</pre></details>
</footer>
</main>
</body></html>`
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.writeFileSync(dest,html)
