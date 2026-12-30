// Bake the exact in-game model. Run from wing-dive after installing the
// Playwright Chromium runtime or provide the CHROME executable path.
// Run with --quarter [kit numbers] to bake only the diagonal-camera assets.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { KIT_FILES, PILOT_FILES, QUARTER_FILES, SUITS } from '../src/flight/pilot-canvas.js';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const out = process.env.PILOT_OUT || 'assets';
const quarter = process.argv.includes('--quarter');
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
  import { Pilot } from './src/flight/pilot.js';
  import { capturePose, PILOT_GRID, PILOT_TILE, QUARTER_TILE } from './src/flight/pilot-canvas.js';
  import { WebGLRenderer, PerspectiveCamera, Scene } from 'three';
  const renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\\n'));
  };
  const scene=new Scene();
  const canvas=(w,h)=>{
    const frame=document.createElement('canvas');
    frame.width=w;
    frame.height=h;
    const ctx=frame.getContext('2d');
    ctx.imageSmoothingQuality='high';
    return ctx;
  };
  const bytes=(image,quality)=>image.canvas.toDataURL('image/webp',quality).split(',')[1];
  function cameraAt(width,height,x,y,z,target,fit){
    const camera=new PerspectiveCamera(30,width/height,.05,40);
    camera.position.set(x,y,z);
    camera.lookAt(0,0,target);
    camera.fov=360/Math.PI*Math.atan(1.24/camera.position.length()/camera.aspect/fit);
    camera.updateProjectionMatrix();
    return camera;
  }
  window.bake=({kit,quarter})=>{
    const pilot=new Pilot(kit);
    scene.add(pilot.group);
    let cover;
    if(!quarter){
      // Supersampled close-up looking up the sleeve towards the face shield.
      cover=canvas(840,560);
      renderer.setSize(1680,1120);
      const front=cameraAt(840,560,1.45,1.13,-2.45,-.23,1.093);
      pilot.group.rotation.z=-.303;
      pilot.update({v:65,bank:.408,tuck:.032,flare:.1},.85);
      renderer.render(scene,front);
      cover.drawImage(renderer.domElement,21,-13,840,560);
    }

    const tile=quarter?QUARTER_TILE:PILOT_TILE;
    const side=tile*PILOT_GRID;
    const layers=quarter?2:1;
    const atlas=canvas(side,side*layers);
    const source=tile+96;
    renderer.setSize(source,source);
    for(let i=0;i<PILOT_GRID*PILOT_GRID*layers;i++){
      const p=capturePose(i,quarter);
      const roll=p.bank+p.spin;
      // A downstroke compresses the foreshortening of the wing. During a
      // spin render the visor, harness and underside in their own frames.
      const chase=cameraAt(1,1,p.side||0,p.rise,p.reach,0,p.fit);
      chase.rotateZ(-roll);
      pilot.group.rotation.z=-roll;
      pilot.update(p,p.time);
      renderer.render(scene,chase);
      atlas.drawImage(renderer.domElement,i%PILOT_GRID*tile,
        Math.floor(i/PILOT_GRID)*tile,tile,tile);
    }
    scene.remove(pilot.group);
    pilot.dispose();
    if (quarter) {
      // WebP stores transparency losslessly. Four-bit edge coverage leaves
      // room for the portrait orbit without reducing the colour detail.
      const pixels=atlas.getImageData(0,0,side,side*layers);
      const data=pixels.data;
      for(let i=3;i<data.length;i+=4) data[i]=Math.round(data[i]/17)*17;
      atlas.putImageData(pixels,0,0);
      return {quarter:bytes(atlas,.76)};
    }
    return { cover:bytes(cover,.943), flight:bytes(atlas,.812) };
  };
  `,
  },
  bundle: true,
  write: false,
});
const chrome =
  process.env.CHROME || process.env.AG_CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath: chrome, args: ['--enable-unsafe-swiftshader'] });
try {
  const p = await browser.newPage();
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await p.addScriptTag({ content: outputFiles[0].text });
  const requested = process.argv
    .slice(2)
    .filter((arg) => arg !== '--quarter')
    .map(Number);
  for (const i of SUITS.keys()) {
    if (requested.length && !requested.includes(i)) continue;
    const finished = await p.evaluate((args) => window.bake(args), { kit: i, quarter });
    const images = quarter
      ? [[QUARTER_FILES[i], finished.quarter]]
      : [
          [KIT_FILES[i], finished.cover],
          [PILOT_FILES[i], finished.flight],
        ];
    for (const [name, data] of images) {
      const file = Buffer.from(data, 'base64');
      if (file.toString('ascii', 8, 12) !== 'WEBP' || file.length < 5000)
        throw Error('Missing or empty render for suit ' + i);
      writeFileSync(join(out, name), file);
      console.log(SUITS[i].name, name, file.length);
    }
  }
} finally {
  await browser.close();
}
