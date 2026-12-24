/* 육·아 두 글자를 직접 찍은 저해상도 간판. 타이틀의 숫자는 집마다 달라진다. */
'use strict';
((U)=>{
 function sign(){
  const w=160,h=83,grid=Array.from({length:h},()=>Array(w).fill(''))
  function pixel(x,y,c){if(grid[y]&&x>=0&&x<w)grid[y][x]=c}
  function block(x,y,width,height,r,put){
   for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const dx=Math.min(i,width-1-i),dy=Math.min(j,height-1-j)
    if(dx>=r||dy>=r||Math.hypot(r-dx-.55,r-dy-.55)<=r)put(x+i,y+j,i,j)
   }
  }
  const fill=(x,y,w,h,color,r=0)=>block(x,y,w,h,r,(x,y)=>pixel(x,y,color))
  const contour='#302732',shade='#572c39'
  function glyph(build){
   let face=new Set,inside=(x,y)=>face.has(y*w+x)
   function add(x,y,a,b,r=0,cut=false){
    block(x,y,a,b,r,(i,j)=>cut?face.delete(j*w+i):face.add(j*w+i))
   }
   build(add)
   const scan=fn=>{for(let i of face)fn(i%w,Math.floor(i/w))}
   scan((x,y)=>fill(x-2,y-2,5,10,contour,2))
   scan((x,y)=>fill(x,y,1,6,shade))
   scan((x,y)=>fill(x,y+2,1,2,'#a14947'))
   scan((x,y)=>{
    let top=!inside(x,y-1),bottom=!inside(x,y+1),right=!inside(x+1,y),left=!inside(x-1,y)
    const d=(x+y)%2
    const c=y<26?'#fffbea':y<34?'#ffefb6':y<38&&d?'#ffedb0':y<45?'#ffda8f':y<48&&d?'#ffda8f':y<56?'#ffbc70':y<61&&d?'#ffb571':'#ff985c'
    const edge=top?'#fffffa':bottom?'#ed7152':left?'#fff2bf':right?'#ef9260':!inside(x,y+2)?'#ffad60':y>24&&!inside(x,y-2)?'#fff9d2':c
    pixel(x,y,edge)
   })
  }
  glyph(add=>{
   add(12,18,48,21,10);add(24,24,24,9,4,true)
   add(6,42,60,7,1);add(19,48,10,6);add(44,48,10,6)
   add(11,55,50,8,1);add(50,61,11,11,1)
  })
  glyph(add=>{
   add(72,21,43,45,20);add(84,30,19,27,9,true)
   add(121,16,12,55,2);add(130,37,15,10,1)
  })
  for(let [x,y] of [[17,22],[9,44],[14,57],[79,28],[124,19],[125,44],[53,63],[76,49]]){
   fill(x,y,5,1,'#ffffff');fill(x,y+1,2,1,'#ffffeb')
  }
  const palette={x:contour,h:'#fffcde',y:'#ffdf66',a:'#ffac4f',o:'#e66b44',b:'#f98b68',g:'#51956a',l:'#9edd7c',m:'#d6ee8a',c:'#326050',w:'#fff9e9',u:'#ff8285',s:'#d45257'}
  function art(x,y,str){str.split('/').forEach((row,j)=>[...row].forEach((v,i)=>{if(palette[v])pixel(x+i,y+j,palette[v])}))}
  art(22,1,'..............xxxxxx/...........xxxllmmmx/.........xxlllmmhlgx/........xlllmhhlllgx/.xxxxx.xlmmhllllggx/xmhmllxxlmlllggggcx/xllhmmlxllggggcccx/.xlllmllgggcccxxx/..xxglmgxgxxxx/....xxccxgx/......xxxgx/........xgx/........xgx/........xgx/........xxx')
  art(123,52,'........xxxxxxx/.......xyhhhhhyxx/......xyhyyyyyyyx/.....xyhyyyyyyyyyx/.....xhyyyyyyyyyax/....xxxyyxxxyyyyaax/...xoooxyxhxyyyyaax/...xoooxxxxxyybbyaax/....xxxyyyyyyybbyax...xx/......xayyyyyyyyyaax.xyyx/.....xyyyyyyyyyaaaaxxyyax/....xyyyyhhhhhyyaayyyyaax/....xyyyhyyyyyhyyyyyyaaax/....xayyhyyyyyyyyyyyaaax/....xayyyyaaaaaayyyaaax/.....xaaayyyyyyyaaaaax/......xoaaaaaaaaaaaox/.......xxoooooooooxx/.........xxxxxxxxx')
  const sparkle=(x,y)=>art(x,y,'....x/...xhx/...xhx/.xxhyhxx/xhhyyyhhx/.xxhyhxx/...xhx/...xhx/....x')
  sparkle(63,9);sparkle(142,20)
  art(61,59,'..xxx...xxx/.xhhhxxxuuhx/xhwwhhuuuhhux/xhhhuuuuuuuux/xhhhuuuuuuuux/xuuuuuuuuuusu/.xuuuuuuuussx/..xuuuuuussx/...xuuuusxx/....xussx/.....xsx/......x')
  const paths={}
  grid.forEach((row,y)=>{
   for(let x=0;x<w;x++){
    const c=row[x]
    if(!c)continue
    let n=1
    while(x+n<w&&row[x+n]===c)n++
    paths[c]=(paths[c]||'')+'M'+x+' '+y+'h'+n+'v1h-'+n+'Z'
    x+=n-1
   }
  })
  return `<svg class="titlePixels" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${Object.entries(paths).map(([c,p])=>`<path d="${p}" fill="${c}"/>`).join('')}</svg>`
 }
 U.sign=sign
})(globalThis.YugaUI);
