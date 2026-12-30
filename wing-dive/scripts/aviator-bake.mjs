// Optional WebGL-free fallback for BASE flight. Captures the in-game
// shader and rig, including deployment, touchdown, and helmet views.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { canvasFiles } from '../src/sim/aviator-canvas.js';
import { SUITS } from '../src/flight/pilot-canvas.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const out = process.env.PILOT_OUT || 'assets';
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three';
import {Aviator} from './src/sim/aviator.js';
import {TILE,GRID,SPAN,LONGITUDE,LATITUDE,OPENING_TIMES,LANDING_TIMES} from './src/sim/aviator-canvas.js';
import {FlightCamera} from './src/sim/camera.js';
import {smooth} from './src/math.js';
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.debug.onShaderError=(gl,program,vs,fs)=>{throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' / '))};
renderer.setSize(TILE+96,TILE+96);
const camera = new T.PerspectiveCamera(50,1,.04,50);
const chase=new FlightCamera();
const stage = new T.Scene();
const canvas=document.createElement('canvas');
canvas.width=canvas.height=GRID*TILE;
const g=canvas.getContext('2d');
g.imageSmoothingQuality='high';
const world={height:()=>-300};
function frame(a,i){
 const f={x:0,y:0,z:0,yaw:0,pitch:0,phase:'ready',phaseTime:0,tuck:0,flare:0,opening:0,v:0,airPath:0,bank:0,time:0,clearance:1,g:1};
 let x=0;
 if(i<=6)x=(3-i)*.42;
 else if(i<18){
   f.phase='exit';
   f.phaseTime=f.time=(i-6)*.85/12;
   f.pitch=-.72*smooth(f.time/.9);
   f.v=5.4;
   f.airPath=-Math.atan((f.time*9.8-.52)/5.4);
 }else if(i<29){
   f.phase='opening';f.time=61;
   f.phaseTime=OPENING_TIMES[i-18];
   f.opening=smooth((f.phaseTime-.35)/1.95);
   f.pitch=-.157+.075*f.opening;f.airPath=-.31;f.v=46-30*f.opening;f.clearance=100;
 }else if(i<36 || i===42 ||i===43){
   f.phase='canopy';f.time=75;f.phaseTime=4;f.opening=1;f.clearance=80;f.v=12;
   if(i<36)x=(32-i)*.38;
   else f.bank=(i-42.5)*1.16;
 }else if(i<42){
   f.phase='landed';f.time=95;f.phaseTime=LANDING_TIMES[i-36];
   f.opening=1;
 }else if(i<=45){
   f.phase='flight';f.time=37;f.v=76;f.tuck=1;
 }else if(i<=48){
   f.phase='canopy';f.time=68;f.opening=1;f.v=14;f.clearance=90;
   f.flare=i===46?0:.53;
 }else{
   f.phase='flight';f.time=37;f.v=55;
 }
 const first=i>=44&&i<=48;
 const eye=a.update(f,first,1,true,1.32);
 a.canopy.group.visible=false;
 if(!first){
   const c=chase.follow(world,f,eye,0,1.65,false,{x,y:0},f.phaseTime,false);
   camera.position.set(c.x,c.y,c.z);
   if(i>=49){
     const el=LATITUDE[Math.floor((i-49)/3)],az=LONGITUDE[(i-49)%3];
     camera.position.setFromSphericalCoords(5.3,Math.PI/2-el,az);
   }
   camera.lookAt(0,0,0);
   camera.fov=360/Math.PI*Math.atan(SPAN*.5/camera.position.length());
 }else{
   camera.position.copy(eye);
   const sign=i===44||i===47?1:-1;
   if(i===46){camera.rotation.set(-1.17,0,0,'YXZ');camera.fov=67;}
   else if(i<=45){camera.rotation.set(-.745,.83*sign,0,'YXZ');camera.fov=53;}
   else {camera.rotation.set(-.31,1.05*sign,0,'YXZ');camera.fov=68;}
 }
 camera.updateProjectionMatrix();
 renderer.render(stage,camera);
 g.drawImage(renderer.domElement,(i%GRID)*TILE,Math.floor(i/GRID)*TILE,TILE,TILE);
}
window.capture=kit=>{
 const actor=new Aviator(kit);
 stage.add(actor.group);g.clearRect(0,0,canvas.width,canvas.height);
 for(let i=0;i<GRID*GRID;i++) frame(actor,i);
 stage.remove(actor.group);actor.dispose();
 const image=g.getImageData(0,0,canvas.width,canvas.height);
 for(let i=3;i<image.data.length;i+=4)image.data[i]=Math.round(image.data[i]/17)*17;
 g.putImageData(image,0,0);
 return canvas.toDataURL('image/webp',.793).split(',')[1];
}
`,
  },
  bundle: true,
  write: false,
});
const chrome = process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath: chrome, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const requested = process.argv.slice(2).map(Number);
  for (const i of SUITS.keys()) {
    if (requested.length && !requested.includes(i)) continue;
    const image = await page.evaluate((k) => window.capture(k), i);
    const file = Buffer.from(image, 'base64');
    if (file.toString('ascii', 8, 12) !== 'WEBP' || file.length < 10000) throw Error('Invalid pilot atlas ' + i);
    const name = canvasFiles(i)[1];
    writeFileSync(join(out, name), file);
    console.log(name, file.length);
  }
} finally {
  await browser.close();
}
