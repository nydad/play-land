// The road and the camera move 1:1. The facades recede more slowly. A post
// bridges every pair of buildings, so a change of location is a landmark
// in world space rather than a fade or a texture changing beneath your feet.
import * as g from '../core/gfx.js'
import { H,W,ZOOM } from '../core/util.js'
import { FLOOR } from '../data/stages.js'
const WIDTH=W*ZOOM
const STYLES=[
  ['#ff9b43','#a33220','#3a1926','#ffda9a'],
  ['#46e8ff','#29539a','#201943','#a1faff'],
  ['#ffd549','#926527','#102140','#ffeba5'],
  ['#ff9ec7','#93385e','#271535','#ffdbec'],
  ['#98adff','#494779','#1a1837','#c4edff'],
  ['#ff513d','#8d2539','#270f26','#ffde89']
]
const cache=new WeakMap()
function layout(w){
  if(cache.has(w))return cache.get(w)
  const panels=[]
  let i=0,x=0
  while(i<w.blocks.length) {
    const a=w.blocks[i],plate=a.plate
    while(i<w.blocks.length&&w.blocks[i].plate===plate)i++
    const b=w.blocks[i-1]
    const end=b.end+(b.kind==='boss'?360:0)
    const span=(end-a.at)*ZOOM*0.68
    const count=Math.max(1,Math.round(span/745))
    for(let j=0;j<count;j++){
      const width=Math.round(span*(j+1)/count)-Math.round(span*j/count)
      panels.push({plate,x,width,n:j,id:panels.length})
      x+=width
    }
  }
  const plan={panels,rate:(x-W)/(w.blocks.at(-1).at*ZOOM)}
  cache.set(w,plan)
  return plan
}
function post(w,X,Y,i){
  const [light,mid,dark,shine]=STYLES[w.stage]
  const x=w.cam.x+X/ZOOM
  const y=w.cam.y+Y/ZOOM
  // Weathered steel, banded column or gate with a paper lantern.
  const h=Y/ZOOM+8
  g.rect(x-8,y-h,16,h+1,'#080817')
  g.rect(x-6,y-h,12,h-1,dark)
  g.rect(x-5,y-h,2,h-1,mid)
  g.rect(x+2,y-h,3,h-1,'#101022')
  for(const d of [6,49,74]){
    g.rect(x-9,y-d,18,5,'#0e0a1e')
    g.rect(x-8,y-d,16,1,mid)
    g.rect(x-6,y-d+2,1,1,shine)
  }
  g.rect(x-11,y-5,22,6,'#0a091c')
  g.rect(x-10,y-5,20,1,mid)
  g.rect(x-8,y-3,3,3,dark)
  const lamp=y-42
  if(w.stage===0||w.stage===3||w.stage===5) {
    g.ellipse(x,lamp,9,14,'#110715')
    g.ellipse(x,lamp,8,12,mid)
    g.ellipse(x,lamp-1,6,10,light)
    g.ellipse(x-1,lamp-3,3,7,shine)
    for(let j=-2;j<=2;j++)g.rect(x-7,lamp+j*4,14,0.6,mid)
    g.rect(x-6,lamp-14,12,3,'#171126')
    g.rect(x-5,lamp+11,10,3,'#171126')
    g.rect(x-1,lamp+14,2,6,light)
  }else{
    g.rect(x-3,lamp-15,6,34,'#070719')
    g.rect(x-2,lamp-14,4,32,mid)
    for(let j=-1;j<=1;j++){
      g.rect(x-1,lamp+j*10-3,2,8,light)
      g.rect(x-1,lamp+j*10-3,1,7,shine)
    }
  }
  g.alpha(0.10+0.036*Math.sin(w.time*4+i))
  g.ellipse(x,lamp,16,22,light)
  g.alpha(1)
  for(let j=0;j<9;j++) {
    g.alpha(0.28-j*0.027)
    const d=Math.round(3*Math.sin(i*j*17+j*2))
    g.rect(x+d-5,y+2+j*2,9-d,0.7,j%3?light:shine)
  }
  g.alpha(1)
}
const floorStart=plate=>Math.round((FLOOR[plate]??182)*ZOOM)
export function drawStreet(w) {
  const ctx=g.ctx,plan=layout(w)
  const d=Math.round(w.cam.x*ZOOM)
  const far=Math.round(d*plan.rate)
  const base=143
  // A common curb; sample a little further up the painting for the signs
  // and skyline. Signs retain their correct reading direction.
  ctx.fillStyle='#151029'
  ctx.fillRect(-8,-8,W+16,H+16)
  const start=Math.floor((d-8)/WIDTH)
  for(let i=start;i<=start+2;i++){
    const x=i*WIDTH-d
    if(x>W+8)break
    const block=w.blocks.find(b=>b.end>(i+0.5)*W)||w.blocks.at(-1)
    const im=g.img[block.plate]
    if(!im) continue
    const y=floorStart(block.plate)
    ctx.save()
    if(i%2!==0){ctx.translate(x+WIDTH,0);ctx.scale(-1,1)}
    ctx.drawImage(im,0,y,im.width,im.height-y,i%2!==0?0:x,base,WIDTH,H-base+9)
    ctx.restore()
  }
  // The pavement has its own texture; soften the join in one thin, dark gutter.
  for(const panel of plan.panels) {
    const sx=panel.x-far
    if(sx>W+22 || sx+panel.width< -22)continue
    const im=g.img[panel.plate]
    if(!im)continue
    const y=floorStart(panel.plate)
    const height=Math.min(y,185+(panel.n%2)*39)
    const inset=panel.n%2?44:0
    ctx.drawImage(im,inset,y-height,im.width-2*inset,height,sx,-7,panel.width,base+8)
  }
  ctx.fillStyle='rgba(12,8,32,0.36)'
  ctx.fillRect(-8,base-2,W+16,4)
  for(const panel of plan.panels) {
    const sx=panel.x-far
    if(panel.id && sx>-28&&sx<W+28)post(w,sx,base,panel.id)
  }
  // Foreground lane dashes have physical spacing. They pass under the feet
  // faster than the buildings, including while backpedalling through a group.
  const [light]=STYLES[w.stage]
  const origin=Math.floor(w.cam.x/184)*184
  for(let j=0;j<3;j++){
    const x=origin+j*184
    g.alpha(0.23)
    const y=264
    g.rect(x-18,y,24,1,light)
    g.rect(x+9,y,6,1,light)
    g.alpha(0.12)
    g.rect(x-13,y+1,14,1,'#e1ceff')
    g.alpha(1)
  }
}
