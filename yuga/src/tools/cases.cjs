const fs=require('node:fs'),path=require('node:path')
const dest=path.resolve(process.argv[2]||'육아-사례.html')
const Y=require('./engine.cjs'),demo=Y.init(),all=Object.values(Y.all)
const {refs,cases,facts,extra,stories,marks}=globalThis.YugaDB
const records=Object.values(cases),byId=Object.fromEntries(refs.map(t=>[t.id,t]))
const {rows}=require('./catalog.cjs')
const boxes=Object.fromEntries(rows.map(x=>[x.id,x]))
const pic=fs.readFileSync(path.join(__dirname,'../game/art/title-blossomday.webp')).toString('base64')
const safe=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cite=keys=>keys.map(k=>{const t=byId[k];return '<a href="'+t.url+'" target="_blank" rel="noopener noreferrer">'+t.publisher+' · '+t.title+' ↗</a>'}).join('')
const chips=r=>{
 const keys={pair:'둘 사이',rest:'편안함',a:'내 기운',b:'배우자 기운',net:'이웃 도움',kin:'가족 도움',aOff:'내 반차',bOff:'배우자 반차',aWork:'내 업무 여유',bWork:'배우자 업무 여유',cash:'통장',bond:'교감',...Object.fromEntries(YugaDB.signals.map(r=>[r.id,r.axis]))}
 const labels={noisy:'외출이 많은 주',night:'밤잠을 설친 뒤',sound:'노래를 즐김',strain:'누적 피로',commute:'둘 다 출근',shift:'엇갈린 교대',hybrid:'재택과 출근',lean:'이사 직후',meet:'이웃과 교류',link:'도움을 찾는 중',close:'가까운 친척',leave:'휴직 논의 이후',join:'등원 중',sickcall:'아픈 날 인계 후',late:'귀가 지연 이후',book:'그림책',walk:'산책',make:'만들기',wait:'대기 경험'}
 return r.boost.map(v=>{let m=/^(\w+)([<>])(\d+)/.exec(v);return '<em>'+(m?(keys[m[1]]||m[1])+(m[2]==='>'?' ↑':' ↓'):labels[v]||v)+'</em>'}).join('')
}
const age=n=>n===0?'출생':n<36?n+'개월':'만 '+Math.floor(n/12)+'세'+(n%12?' '+n%12+'개월':'')
const fmt=t=>safe(Y.say(demo,t))
const script=s=>{
 const z=boxes[s.id]
 const genre={pool:'일상',fixed:'달력',arc:'이어지는 고비',linked:'앞선 선택',reply:'뒷이야기'}[s.origin],tone={joy:'기쁨',life:'생활',hard:'고민'}[s.tone]
 const cap=(s.parent?'<button class="go" data-id="'+s.parent+'">← '+Y.all[s.parent].title+'</button>':'')
 const next=i=>s.routes?'<button class="go" data-id="'+s.routes[i]+'">이후 이야기　'+Y.all[s.routes[i]].title+' →</button>':''
 return '<li id="sc-'+s.id+'" data-lo="'+z.lo+'" data-hi="'+z.hi+'" data-tone="'+s.tone+'" data-kind="'+s.origin+'"><details><summary><span class="label '+s.tone+'">'+tone+'</span> '+s.title+'</summary><small>'+genre+'　·　'+Y.profile(demo,s.voice)+'　·　'+z.label+'</small>'+cap+'<p>'+fmt(s.body)+'</p>'+s.options.map((o,i)=>'<details class="answer"><summary>'+fmt(o.label)+'</summary>'+(o.way==='team'?'<p>미리 준비한 근무 변경 한 번을 씁니다.</p>':o.way?'<p>지난 6주 사이에 「'+Y.ways[o.way][0]+'」 경험이 있는 가족이라면 이 방법도 열립니다.</p>':'')+'<p><span class="choiceTag">'+Y.acts[o.code][0]+'</span> '+fmt(o.echo)+'</p>'+(o.later?'<p>며칠 후　'+fmt(o.later)+'</p>':'')+next(i)+'</details>').join('')+'</details></li>'
}
const pane=records.map((r,i)=>{
 const ids=all.filter(s=>s.topic===r.id)
 const sources=[...new Set([...r.refs,...ids.flatMap(s=>s.refs)])]
 return '<article data-lo="'+r.lo+'" data-hi="'+r.hi+'" id="'+r.id+'"><small>'+(i+1+'').padStart(2,'0')+'　 '+age(r.lo)+' ~ '+age(r.hi)+'</small><h2>'+r.title+'</h2><div class="chips">'+chips(r)+'</div><p>'+r.issue+'</p><h3>두 직장의 일정이 겹치면</h3><p>'+r.work+'</p><h3>게임에서 이어지는 일</h3><p>'+r.next+'</p>'+(ids.length?'<button class="scripts" data-for="'+r.id+'">관련 장면 '+ids.length+'편 읽기　→</button><dialog id="book-'+r.id+'" aria-label="'+r.title+'"><div class="top"><b>'+r.title+'</b><form method="dialog"><button>닫기</button></form></div><p>보기를 누르면 그 뒤의 대화까지 펼쳐집니다. 상황에 따라 실제 게임에서는 고를 수 없는 답도 있습니다.</p><ul>'+ids.map(script).join('')+'</ul></dialog>':'')+'<details><summary>읽어 본 자료 '+sources.length+'건</summary>'+cite(sources)+'</details></article>'
}).join('\n')
const data=facts.map(f=>'<article><small>'+f.id+'</small><h2>'+f.field+'<br><strong>'+f.value+'</strong></h2><p>'+f.population+'</p><p>'+f.note+'</p><h3>게임으로 옮긴 지점</h3><p>'+f.design+'</p>'+cite(f.refs)+'</article>').join('')
fs.writeFileSync(dest,`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>육아 1회차 · 맞벌이 집의 64가지 이야기</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:24px max(16px,4%);max-width:1320px;font-family:system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#283c38;background:#f5f2e9;line-height:1.66;word-break:keep-all}header{border-radius:20px;background:linear-gradient(90deg,#ffe4b8 1%,#ffeecfee 24%,#ffefc900 60%),#f9e7ca url('data:image/webp;base64,${pic}') no-repeat right 29%/81% auto;padding:clamp(24px,5vw,76px);margin:12px 0 26px;box-shadow:0 3px 0 #c29a69}h1{margin:12px 0;font-size:clamp(26px,4.6vw,66px);line-height:1.2;letter-spacing:-.05em;color:#184b42}header b{color:#9a4b2d}aside{font-size:15px;margin:16px 0 24px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:15px}article{background:#fffef9;border-radius:13px;border:1px solid #ded9c8;padding:22px 23px;overflow-wrap:anywhere}h2{margin:3px 0 10px;font-size:22px;line-height:1.35;letter-spacing:-.04em}small,h3{font-size:13px;font-weight:750;color:#915332;margin:10px 0 2px}p{margin:0 0 10px;font-size:15px}em{font:600 13px system-ui;color:#226457;background:#e6f1e8;border-radius:6px;display:inline-block;padding:4px 7px;margin:0 5px 6px 0}strong{color:#aa4721}summary{font-size:14px;font-weight:700;cursor:pointer;padding:8px 0}details{border-top:1px dashed #d5d5bc;margin-top:10px}a{display:block;padding:7px 0;color:#22625b;font-size:14px}nav{position:sticky;top:0;padding:10px 0;z-index:3;background:#f5f2e9;display:flex;gap:7px;align-items:center;flex-wrap:wrap}nav label{flex:auto}input,select,button{font:inherit;line-height:20px;font-size:15px;min-height:44px;border:1px solid #b5bfa9;background:#fffef9;padding:8px 12px;border-radius:9px;cursor:pointer;color:inherit;min-width:0}input{flex:auto;width:16ch}button{background:#195344;color:#fff;border-color:#195344}#counts{font-weight:bold;margin:8px 0 16px}article[hidden],section[hidden]{display:none}footer{border-top:1px solid #bebaa8;margin:32px auto;padding:20px 0;color:#445f58;font-size:14px} @media(max-width:540px){body{padding:10px}header{padding:26px 17px;background-position:right 20%;background-size:100% auto,90% auto}header b{font-size:12px}h1{font-size:clamp(19px,5.6vw,25px);text-shadow:0 1px 3px #ffefd0}nav{position:static}input{flex-basis:100%}select{flex:1}article{padding:18px}}@media print{nav{display:none}article{break-inside:avoid}header{background:none}}
ul{list-style:none;padding:0}dialog{padding:0 23px 23px;max-width:min(720px,96vw);max-height:85dvh;border:1px solid #ae8a55;border-radius:12px;color:#243a36;background:#fffbef;overscroll-behavior:contain;scroll-padding-top:78px}dialog:has(details[open]) .top{border-bottom:1px solid #cbbaa1}html:has(dialog[open]){overflow:hidden}dialog::backdrop{background:#142e3abb}.top{background:#fffbef;display:flex;gap:20px;align-items:center;justify-content:space-between;position:sticky;top:0;padding:14px 0 10px;margin-bottom:6px;z-index:1}.top b{font-size:20px}form{flex-shrink:0}.go{background:#ffe7b7;border:1px solid #d5ad83;color:#743622;display:block;padding:5px 12px;text-align:left;font-size:14px;margin:6px 0 10px}.scripts{margin-top:7px}dialog summary{font-size:16px;padding:14px 0 8px}.answer{background:#fff;border:1px solid #e1dcc9;margin:5px 0;border-radius:5px;padding:0 12px}.answer p{padding:5px 0}.answer summary{color:#236455;font-size:15px;padding:8px 0}.label{display:inline-block;font-size:12px;font-weight:650;background:#e6e8e8;padding:2px 6px;border-radius:3px;color:#395774;margin:0 4px 0 0;vertical-align:1px}.label.hard{background:#ffe2ce;color:#953f21}.label.joy{background:#e3efdc;color:#185945}li:has(details[open]){padding-bottom:8px}li[hidden]{display:none}dialog small{display:block;margin:0 0 8px}section{align-items:start}h1{letter-spacing:-.052em;text-shadow:0 2px 5px #fff9d8}header b{padding:4px 8px;background:#fff7dbd6;border-radius:6px}li:focus-within{outline:2px solid #b5a06c;outline-offset:3px} @media(max-width:540px){dialog{padding:0 14px 20px}header{background-size:100% 100%,auto 143%}dialog summary{font-size:15px}.scripts{width:100%}}
.choiceTag{color:#ab4a1e;font-size:.88em;font-weight:700}.matches{font-size:.94em;margin-bottom:8px;color:#9c481b;font-weight:700}button:focus-visible,summary:focus-visible{outline:3px solid #c26628}#q{min-width:150px}nav{padding-bottom:11px}select{max-width:100%}article{min-width:0}button.scripts{width:100%}#counts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#counts span{font-weight:500;font-size:13px}dialog .top{gap:6px}.top b{font-size:17px;line-height:1.35}li:has(.answer[open])>details>summary{color:#8d4617}
@media(max-width:680px){nav{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}nav :is(select,button){font-size:14px;padding-inline:4px;min-height:40px}nav select{grid-column:span 2}nav input#q{grid-column:span 6;width:100%;grid-row:1}nav button{grid-column:span 3}nav{position:relative}}@media(max-width:360px){nav :is(select,button){font-size:12px}}
</style>
<header><b>육아 1회차　・　자료 노트</b><h1>맞벌이 집의<br>64가지 이야기</h1></header>
<aside>울음을 달래고 나니 벌써 출근 시간이다. 오늘은 누가 조금 더 잘까.<br>국내 가족 조사·상담 사례집·육아 지침을 바탕으로 일과 돌봄이 겹치는 장면을 정리했습니다. 연령과 초록색 표시는 이야기를 배치할 때 참고하는 범위와 단서입니다. 한 단서만으로 사건이 결정되지는 않습니다. 발생률과 진단 기준을 의미하지 않습니다. 가족과 대사는 모두 창작했습니다. 나이를 고르면 해당 시기에 만날 수 있는 원고를 보여 줍니다. 각 주제 카드 위의 연령은 대표 시기이고, 회상이나 뒤늦은 답장은 그 뒤에도 나옵니다.<br><b>원고까지 검색할 수 있습니다.</b> 게임 속 ${all.length.toLocaleString("ko-KR")}개 장면을 읽을 때는 엄마의 시점으로 아이를 봄이라고 부릅니다.</aside>
<nav><select id="age" aria-label="나이 선택"><option value="all">모든 나이</option>${['0~2개월','3~5개월','6~11개월','만 1세','만 2세','만 3세','만 4세','만 5세','만 6세','만 7세','만 8세'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select><select id="feel" aria-label="장면 분위기"><option value="all">모든 분위기</option><option value="joy">기쁨</option><option value="life">생활</option><option value="hard">고민</option></select><select id="kind" aria-label="사건 종류"><option value="all">모든 장면</option><option value="fixed">달력</option><option value="pool">일상</option><option value="linked">앞선 선택</option><option value="reply">뒷이야기</option><option value="arc">고비</option></select><input type="search" id="q" placeholder="예) 열이, 센터, 교대, 첫걸음" aria-label="검색"><button id="switch">조사 수치 15개</button><button id="reset">처음으로</button></nav>
<div id="counts" aria-live="polite"></div>
<section id="topics">${pane}</section><section id="survey" hidden>${data}</section>
<footer>2026년 12월 23일 정리　·　공개된 상담 자료에서는 고민의 유형과 상황만 참고했습니다. 통계는 표시한 조사와 응답 대상에 한합니다. 외국 자료의 응급 연락 체계를 한국에 적용하지 않았습니다. 아이의 실제 건강 우려는 의료진과 상의하고 긴급할 때는 119에 연락하세요. 외부 자료를 열려면 인터넷이 필요합니다.</footer>
<script>
document.addEventListener('click',e=>{
 const open=e.target.closest('.scripts')
 if(open){
  const d=document.getElementById('book-'+open.dataset.for),terms=document.getElementById('q').value.toLowerCase().trim().split(/\\s+/)
  const list=[...d.querySelectorAll('li:not([hidden])')],matched=t=>terms.every(w=>t.textContent.toLowerCase().includes(w))
  d.showModal();d.scrollTop=0
  const target=terms[0]?list.find(matched):list.length===1?list[0]:null
  if(target){target.querySelector('details').open=true;target.scrollIntoView({block:'start'})}
 }
 const jump=e.target.closest('.go')
 if(jump){
  const s=document.getElementById('sc-'+jump.dataset.id)
  s.hidden=false;s.querySelector('details').open=true;s.querySelector('summary').focus({preventScroll:true});s.scrollIntoView({block:'start'})
 }
 if(e.target.tagName==='DIALOG'){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}
})
const el=id=>document.getElementById(id),ranges=[0,3,6,12,24,36,48,60,72,84,96,108];let mode=false
function update(){
 el('topics').hidden=mode;el('survey').hidden=!mode;for(const id of ['age','feel','kind'])el(id).disabled=mode;el('switch').textContent=mode?'사례로 돌아가기':'조사 수치 15개'
 const a=el('age').value,q=el('q').value.toLowerCase().trim().split(/\\s+/)
 let n=0,seen=0
 const f=el('feel').value,k=el('kind').value
 for(let art of el(mode?'survey':'topics').children){
  if(mode){art.hidden=!q.every(w=>art.textContent.toLowerCase().includes(w));if(!art.hidden)n++;continue}
  const all=[...art.querySelectorAll('dialog > ul > li')]
  const wrap=Array.from(art.children).filter(t=>!['DIALOG','BUTTON'].includes(t.tagName)).map(t=>t.textContent).join(' ').toLowerCase()
  let count=0
  for(const t of all){
   let yes=(a==='all'||(+t.dataset.lo<ranges[+a+1]&&+t.dataset.hi>=ranges[+a]))&&(f==='all'||t.dataset.tone===f)&&(k==='all'||t.dataset.kind===k)
   if(yes&&q[0]){
    const body=t.textContent.toLowerCase()
    yes=q.every(w=>body.includes(w)||wrap.includes(w))
   }
   t.hidden=!yes
   if(yes)count++
  }
  const btn=art.querySelector('.scripts')
  if(btn)btn.textContent=(count<all.length?'해당하는 장면 ':'관련 장면 ')+count+'편 읽기　→'
  art.hidden=!count&&!!(all.length||!q.every(w=>wrap.includes(w))||f!=='all'||k!=='all'||a!=='all')
  if(!art.hidden){n++;seen+=count}
 }
 el('counts').textContent=n?(mode?'자료 '+n+'개':'생활 주제 '+n+'개　·　장면 '+seen.toLocaleString('ko-KR')+'편'):'해당 조건에 맞는 항목이 없습니다.'
}
for(let k of ['age','feel','kind'])el(k).onchange=update;el('q').oninput=update;el('switch').onclick=()=>{mode=!mode;el('q').value='';update()};el('reset').onclick=()=>{mode=false;el('q').value='';for(let k of ['age','feel','kind'])el(k).value='all';update();scrollTo(0,0)}
update()</script></html>`)
