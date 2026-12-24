/* 계절에 따라 빛이 바뀌는 등굣길. 오리지널 320×22 픽셀 띠그림 */
'use strict';
((U,Y)=>{
 const pictures={}
 function draw(season){
  const [sky,mist,hill,tree,light,cream,path,flowers]={
    봄:['#8bc7e7','#ffebd5','#88ac95','#b6838a','#ffc0bc','#fff0d4','#ffe8ac','#ffdae0'],
    여름:['#6ebcdd','#c4f2eb','#539494','#3f8c7e','#9fd271','#fff7d1','#ffe6a1','#fff394'],
    가을:['#aebfdb','#ffdfbd','#969976','#ae553b','#f8b357','#ffe492','#ffcf83','#ffeb9e'],
    겨울:['#8ca6c9','#ffdcd3','#788ca5','#56738c','#b2d6d5','#eefeff','#fff5dd','#ffffff']
  }[season]
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=22
  const ctx=canvas.getContext('2d'),pen=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const rnd=(i,n)=>Math.floor(Y.roll(128,'avenue'+i)*n)
  for(let i=0;i<22;i++){
   const a=i/18
   function comp(j){return Math.round(parseInt(sky.slice(j,j+2),16)*(1-a)+parseInt(mist.slice(j,j+2),16)*a)}
   pen(0,i,320,1,'rgb('+comp(1)+','+comp(3)+','+comp(5)+')')
  }
  function cloud(x,y,n){pen(x,y,n,1,cream);pen(x+3,y-1,5,1,cream);pen(x+5,y-2,3,1,cream)}
  for(let i=0;i<10;i++)cloud(i*31+rnd(i,14),2+rnd('y'+i,6),10+rnd('n'+i,12))
  for(let i=0;i<320;i+=3)pen(i,Math.round(13+Math.sin(i/39)*2+Math.sin(i/9)*1.9+Math.cos(i/4)),3,13,hill)
  for(let x=0;x<320;x+=5){
   let base=8+rnd(74+x,7),facade=(x/5)%2===0?'#889aaf':'#7894a3'
   pen(x,base,5,13,facade);pen(x+2,base-1,2,1,facade)
   for(let y=base+1;y<18;y+=2)pen(x+2,y,2,1,rnd(y*x,5)>1?'#b7d5d1':cream)
  }
  function tall(x,y){pen(x+1,y,1,16,'#605466');pen(x,y+4,3,4,'#544560');pen(x-1,y+5,5,1,'#fddd77');pen(x+1,y,1,2,'#ffe582')}
  tall(161,2)
  function pine(x,y){
   pen(x,y,1,8,'#62434a');pen(x-3,y+1,7,4,tree);pen(x-2,y-1,5,5,light);pen(x-1,y-2,3,3,light)
   pen(x-3,y+1,2,2,light);pen(x-1,y-1,2,1,flowers);pen(x+2,y+2,1,1,flowers)
  }
  for(let i=0;i<49;i++)pine(i*7+rnd(i+66,4),12+rnd(i+1,4))
  function building(x,y,w,roof,wall){
   pen(x,y,w,17-y,'#563f47');pen(x+1,y+1,w-2,16-y,wall)
   for(let i=2;i<w-2;i+=4)pen(x+i,y+2,2,2,'#658196')
   pen(x+Math.round(w/2)-1,14,2,4,'#935448')
   pen(x-1,y-1,w+2,2,'#534358');pen(x,y-2,w,2,roof);pen(x+2,y-3,w-4,1,roof)
  }
  building(13,11,14,'#cd6a55','#ffe5ad');building(59,10,19,'#418c81','#f9d489')
  building(115,11,12,'#cc7466','#ffedc4');building(209,10,18,'#3b727b','#ffedc4')
  building(269,10,25,'#c87156','#fad888');building(276,7,11,'#d88261','#fff6cc')
  pen(281,1,1,5,'#38465a');pen(282,1,4,2,'#d15e4c');pen(281,9,2,2,'#b16e41')
  for(let i of [6,31,49,91,104,180,188,200,251,300,317])pine(i,11)
  pen(0,17,320,2,tree);pen(0,19,320,1,cream);pen(0,20,320,2,path)
  for(let i=0;i<96;i++)pen(rnd(876+i,320),17+rnd(i*14,2),1,1,rnd(i,3)?light:flowers)
  return canvas.toDataURL()
 }
 U.avenue=s=>{
  let k=Y.seasonName(Y.stamp(s))
  return pictures[k]||(pictures[k]=draw(k))
 }
})(globalThis.YugaUI,globalThis.Yuga);
