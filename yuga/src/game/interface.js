/* 화면을 그리는 공통 도구. 사용자가 쓴 문자열은 HTML로 읽지 않는다. */
'use strict';
globalThis.YugaUI=((Y,A)=>{
 const $=sel=>document.querySelector(sel),$$=sel=>Array.from(document.querySelectorAll(sel))
 const app=$('#app'),pop=$('#popup'),toast=$('#toast')
 const join=(a,fn)=>a.map(fn).join(''),each=(o,fn)=>Object.entries(o).map(([k,v],i)=>fn(k,v,i)).join('')
 const h=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
 const html=(s,line)=>h(Y.say(s,line))
 const iconPaths={
  x:'M6 6l12 12M18 6L6 18',menu:'M4 6h16M4 12h16M4 18h16',right:'M8 5l7 7-7 7',left:'M16 5l-7 7 7 7',jump:'M3 12h17m-6-6 6 6-6 6',down:'M5 8l7 7 7-7',up:'M5 16l7-7 7 7',
  music:'M10 17V5l10-2v12M10 9l10-2M10 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0',
  vol:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  play:'M6 4l14 8-14 8z',pause:'M7 4v16M17 4v16',skip:'M3 5l12 7-12 7zM19 5v14',
  plus:'M4 12h16m-8-8v16',ok:'M4 12l5 5 11-11',minus:'M5 12h14',stop:'M6 6h12v12H6z',
  loop:'M5 10a7.6 7.6 0 0 1 14-2l2 2m0-5v5h-5M19 14a7.6 7.6 0 0 1-14 2l-2-2m0 5v-5h5',
  lock:'M5 10h14v10H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v2',save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
  dl:'M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4',ul:'M12 15V3m-5 5 5-5 5 5M3 16v4h18v-4',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3',dot:'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  heart:'M12 20s-9-5.3-9-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3c0 5.7-9 11-9 11Z',
  phone:'M3 5l4-2 4 6-3 2q1.5 3.7 5 5l2-3 6 4-2 4Q5 20 3 5Z',star:'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3z',
  mark:'M12 3v10m0 5v1',home:'M2 11l10-8 10 8M5 9v11h5v-6h4v6h5V9',ask:'M7 8a5 5 0 1 1 7 4q-2 1-2 3m0 4v.2',
  pen:'M4 16L16 4l4 4L8 20H4v-4M13 7l4 4M11 20h9',about:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M11 11h1v5m0-9v.1',
  ext:'M9 5H4v15h15v-6M13 4h7v7m0-7L9 15',loud:'M4 10h4l9-5v14l-9-5H4zM7 15l2 5m11-11q3 3 0 6',
  more:'M5 12h.1m6.9 0h.1m6.9 0h.1',list:'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M20 4l-1.6 1.6M4 20l1.6-1.6',
  dice:'M4 3h16l1 1v16l-1 1H4l-1-1V4zM8 8h.1M16 16h.1M16 8h.1M8 16h.1M12 12h.1',
  fast:'M2 5l10 7-10 7zM12 5l10 7-10 7z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'
 }
 function ico(k,n=18){
  return `<svg class="ico i-${k}" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="${['play','skip','fast'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${k==='pause'||k==='more'?3.6:2.1}"><path d="${iconPaths[k]||iconPaths.star}"/></svg>`
 }
 const asset=name=>globalThis.YugaFiles?.[name]||'art/'+name
 const picture=id=>asset(A[id]?.file||A['place-living'].file)
 const bg=id=>'background-image:url('+picture(id)+')'
 function sprite(id,n=24,cls='',alt=''){
  const z=A[id]
  if(!z)return '<i class="missing" aria-hidden="true"></i>'
  const x=100*z.x/(z.cols-1||1),y=100*z.y/(z.rows-1||1)
  let pos=z.cols?`background-size:${z.cols*100}% ${z.rows*100}%;background-position:${x}% ${y}%;`:'background-size:contain;'
  return `<i class="sprite ${cls}" style="--sz:${typeof n==='number'?n+'px':n};${pos}${bg(id)}" ${alt?'role="img" aria-label="'+h(alt)+'"':'aria-hidden="true"'}></i>`
 }
 const item=(k,n=24,cls='')=>sprite('item-'+k,n,cls)
 function button(action,title,cls='',extra=''){
  return `<button type="button" class="${cls}" data-act="${h(action)}" ${extra}>${title}</button>`
 }
 const hint=(a)=>'aria-label="'+h(a)+'" title="'+h(a)+'"'
 const iconButton=(action,key,title,cls='')=>button(action,ico(key,19),'iconBtn '+cls,hint(title))
 const pressed=yes=>'aria-pressed="'+!!yes+'"'
 const disable=yes=>yes?' disabled':''
 const number=n=>Math.round(n).toLocaleString('ko-KR')
 const change=n=>(n>0?'+':'')+number(n)
 const percent=n=>Y.cap(Math.round(n))+'%'
 const money=Y.won
 const total=s=>Y.age(s,s.d,true)
 const dayText=(s,d=s.d)=>Y.date(s,d,true)+' ('+'월화수목금토일'[Y.weekDay(s,d)]+')'
 const bar=(n,cls='',label='')=>`<span class="bar ${cls}" ${label?'role="meter" aria-valuenow="'+Y.cap(Math.round(n))+'" aria-label="'+h(label)+'"':'aria-hidden="true"'}><i style="width:${percent(n)}"></i></span>`
 const tap=(k,fn)=>Object.assign(actions,{[k]:fn}),actions=Object.create(null)
 function banner(text,ms=2100){
  toast.textContent=text;toast.className='on'
  clearTimeout(U.tm);U.tm=setTimeout(()=>{toast.className=''},ms)
 }
 const speak=text=>{$('#announcement').textContent=text}
 const prefs={sound:true,music:false,speed:1,pause:false,style:'read',auto:'me',autoplan:true,reduce:matchMedia('(prefers-reduced-motion:reduce)').matches,large:false,numbers:false,hold:false}
 const U={Y,A,$,$$,app,pop,join,each,h,html,ico,asset,picture,bg,sprite,item,button,hint,iconButton,pressed,disable,number,change,percent,money,total,dayText,bar,tap,actions,banner,speak,prefs,view:'home',mode:'wait',s:null,config:null,show:'',overlay:null,draft:null,panel:'',history:{turns:[],met:[],collect:[]},busy:0,context:null}
 return U
})(globalThis.Yuga,globalThis.YugaArt);
