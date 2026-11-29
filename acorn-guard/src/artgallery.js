import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer,RenderPass,EffectPass,Effect,EffectAttribute,BloomEffect,ToneMappingEffect,ToneMappingMode,SMAAEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import * as art from './art/index.js';

import { ko } from './content/text.ko.js';
import { FAMILIES, STARS } from './content/families.js';
import { ENEMIES } from './content/enemies.js';
import { towerForm } from './art/star-forms.js';
import { RigBatches } from './view/art.js';

const sections={hero:ko('symbol.wild'),enemies:ko('wave.forecast'),bosses:ko('tag.boss'),towers:ko('odds.family'),
  barn:ko('hud.barnName'),props:'🌳',projectiles:ko('machine.acorns')};
const enemies=Object.fromEntries(Object.values(ENEMIES).filter(e=>!e.boss).map(e=>[e.id,ko(e.nameKey)]));
Object.assign(enemies,{snail_cracked:ko('enemy.snail')+' ◒',mound:ko('hud.burrow'),hedgehog_ball:ko('enemy.hedgehog')+' · '+ko('tag.rolling')});
const bosses=Object.fromEntries(Object.values(ENEMIES).filter(e=>e.boss).map(e=>[e.id,ko(e.nameKey)]));
const towers=Object.fromEntries(Object.values(FAMILIES).map(f=>[f.id,[ko(f.nameKey),ko(f.branches.A.nameKey),ko(f.branches.B.nameKey)]]));
const props={mapleOrange:'🍁',mapleRed:'🍁',mapleYellow:'🍂',pine:'🌲',bush:'🌿',rock:'🪨',mushroom:'🍄',bigMushroom:'🍄',
  leafPile:'🍂',fence:'🪵',hut:'🏡',windmill:'🌀',flowers:'🌼',lantern:ko('family.lantern'),bunting:'⚑',stump:'🪵',log:ko('hero.log'),
  burrow:ko('hud.burrow'),barricade:'🪵',bridge:'🌉',footbridge:'🌉',stage:'⚑',cloudPuff:'☁'};
const items={pinecone:ko('family.sling'),rapid:ko('branch.rapid'),sniper:ko('branch.sniper'),chestnut:ko('family.cannon'),
  mortar:ko('branch.mortar'),spike:ko('branch.burst'),jet:ko('branch.jet'),bee:ko('family.hive'),hornet:ko('branch.hornet'),
  owl:ko('symbol.feather'),acornCoin:ko('machine.acorns')};
const step=BigInt(STARS.levelsPerStar);
const forms=[...new Set(['1','2','3',String(step+1n),...[1,2,3,4,5,6,7,8,9,10,11,300].map(n=>String(BigInt(n)*step))])]
  .sort((a,b)=>BigInt(a)<BigInt(b)?-1:1);
const starsAt=level=>String(BigInt(level)/step);
let inspectedLevel=String(step);
const $=s=>document.querySelector(s);
const canvas=$('canvas'), main=$('main'),labelLayer=$('#labels');
$('#title').textContent=ko('menu.title');$('h1 small').textContent=ko('menu.guide');
document.title=ko('menu.guide')+' · '+ko('menu.title');
for(const selector of ['canvas','nav']) $(selector).setAttribute('aria-label',ko('menu.guide'));
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#dde3b9');
const camera=new THREE.OrthographicCamera(-8,8,5,-5,.1,150);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true; controls.minZoom=.32;controls.maxZoom=7;controls.maxPolarAngle=Math.PI*.48;
const pmrem=new THREE.PMREMGenerator(renderer), studio=new RoomEnvironment();
scene.environment=pmrem.fromScene(studio,.035).texture;scene.environmentIntensity=.27;
studio.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight('#fff9ed','#e2dced',1.68));
const sun=new THREE.DirectionalLight('#fff3dc',2.25);
sun.position.set(-12,18,7);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.015;sun.shadow.bias=-.00022;sun.shadow.radius=3;
const fill=new THREE.DirectionalLight('#e0edff',.64);fill.position.set(5,7,-9);scene.add(fill);
const floor=new THREE.PlaneGeometry(150,150,70,70).rotateX(-Math.PI/2);
const floorColors=[],base=new THREE.Color('#9fb364'), tint=new THREE.Color();
for(let i=0;i<floor.attributes.position.count;i++){
  const x=floor.attributes.position.getX(i),z=floor.attributes.position.getZ(i);
  tint.copy(base).multiplyScalar(.97+.035*Math.sin(x*1.22+z)*Math.cos(z*.7)+.016*Math.sin(z*3+x));
  floorColors.push(tint.r,tint.g,tint.b);
}
floor.setAttribute('color',new THREE.Float32BufferAttribute(floorColors,3));
const ground=new THREE.Mesh(floor,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
ground.receiveShadow=true;ground.position.y=-.014;scene.add(ground);
const composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType});
composer.addPass(new RenderPass(scene,camera));
const ao=new N8AOPostPass(scene,camera,64,64);
ao.autoDetectTransparency=false;
Object.assign(ao.configuration,{transparencyAware:false,halfRes:renderer.extensions.has('EXT_color_buffer_float'),aoRadius:.51,intensity:2.5,distanceFalloff:.8,color:new THREE.Color('#4b363f')});
ao.setQualityMode('Low');composer.addPass(ao);
// Screen-space depth curvature outlines creases as well as outer silhouettes.
const ink=new Effect('ForestInk',`
  float distanceAt(vec2 p){return -getViewZ(readDepth(p));}
  void mainImage(const in vec4 c,const in vec2 uv,const in float depth,out vec4 outColor){
    float z=-getViewZ(depth);
    vec2 dx=vec2(texelSize.x,0.0)*1.15,dy=vec2(0.0,texelSize.y)*1.15;
    float ex=abs(distanceAt(uv-dx)+distanceAt(uv+dx)-2.0*z);
    float ey=abs(distanceAt(uv-dy)+distanceAt(uv+dy)-2.0*z);
    outColor=vec4(mix(c.rgb,vec3(.075,.044,.033),.51*smoothstep(.045,.18,max(ex,ey))),c.a);
  }`,{attributes:EffectAttribute.DEPTH});
composer.addPass(new EffectPass(camera,ink,new BloomEffect({intensity:.27,luminanceThreshold:1.08,luminanceSmoothing:.15,mipmapBlur:true}),new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL})));
composer.addPass(new EffectPass(camera,new SMAAEffect()));
const clay=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
const gloss=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.70,metalness:.20});
const mesh=(g,material=clay)=>{const m=new THREE.Mesh(g,material);m.castShadow=m.receiveShadow=true;return m;};
const pages=new Map();
let active,section,key,viewWidth,viewHeight,batches;
let records=[];
function pageFor(id) {
  if(pages.has(id)) return pages.get(id);
  const section=Object.hasOwn(towers,id)?'towers':id;
  const page={root:new THREE.Group(),entries:[],cols:4,dx:2.30,dz:3.40,pitch:.47};
  function add(model,name,scale=1,state={},yaw=-.38,pose) {
    const node=model.root??model;
    const wrapper=new THREE.Group();wrapper.add(node);
    node.rotation.y=yaw;wrapper.scale.setScalar(scale);
    page.root.add(wrapper);
    const el=document.createElement('span');el.className='label';el.textContent=name;
    page.entries.push({wrapper,el,state,pose,update:model.update?.bind(model),anchor:new THREE.Vector3()});
  }
  if(section==='hero'){
    Object.assign(page,{cols:3,dx:1.38,dz:2,pitch:.27});
    add(art.makeHero(),ko('symbol.wild'),1,{},-.56);
    add(art.makeHero(),'↗',1,{speed:5.8},-.89,(state,t)=>{state.throwT=t%1.5;});
    add(art.makeHero(),ko('hero.rally'),1,{cheering:true},.34);
  } else if(section==='enemies'){
    Object.assign(page,{cols:6,dx:1.58,dz:2.59,pitch:.46});
    for(const [k,name] of Object.entries(enemies)) {
      const sideView=k.startsWith('snail')||k==='beetle'||k==='weasel'||k==='ant';
      add(mesh(art.makeEnemyGeometry(k).geometry,k==='beetle'?gloss:clay),name,k==='crow'?.66:k==='ant'?1.28:1,{},sideView?-.88:-.38);
    }
    add(mesh(art.makeCrownGeometry(),gloss),ko('tag.elite'),1.83);
  } else if(section==='bosses'){
    Object.assign(page,{cols:3,dx:4.05,dz:5.78,pitch:.38});
    for(const [k,name] of Object.entries(bosses)){
      const rig=art.makeBoss(k);
      add(rig,name,k==='crowking'?.85:1,{speed:.8},k==='kingbeetle'?-.64:-.43,(state,t)=>{
        const phase=t%12;
        if(k==='kingbeetle'){
          state.flying=false;
        } else if(k==='bear'){
          state.hpFrac=phase>8.5?0:1;
          state.ability=phase>4&&phase<5.1?'slam':phase>6&&phase<7?'roar':'';
        } else if(k==='boar')state.ability=phase>5&&phase<6?'roar':phase>=6&&phase<8?'charge':'';
        else if(k==='moleking')state.ability=phase>4&&phase<7?'burrow':'';
        else state.ability=phase>6&&phase<7.5?'swoop':'';
      });
    }
  } else if(section==='towers'){
    const all=id==='towers',stars=starsAt(inspectedLevel);
    Object.assign(page,{cols:all?4:2,dx:3.85,pitch:.47});
    for(const [family,names] of Object.entries(towers)) {
      if(!all && id!==family) continue;
      for(const branch of stars==='0'?[null]:all?['A']:['A','B']) {
        const form=towerForm({family,level:inspectedLevel,stars,branch});
        const name=names[branch==='A'?1:branch==='B'?2:0],label=(all && branch?names[0]+' · ':'')+name+' ★'+stars;
        add(art.makeTower(family,form.legacy,branch,form.band,form.ornament),label,1,{},-.33,(state,t)=>{
          state.fireT=t%2.3; state.yaw=Math.sin(t*.48)*.28;
        });
        page.entries.at(-1).formKey=form.key;
      }
    }
  } else if(section==='barn'){
    Object.assign(page,{cols:3,dx:3.9,pitch:.45});
    add(art.makeBarn(),ko('hud.barnName'),.78,{},-.41);
    add(art.makePlotBase(),ko('tower.plot'),1.25);
    add(art.makeProp('burrow'),ko('hud.burrow'),1.25);
  } else if(section==='props'){
    Object.assign(page,{cols:7,dx:2.65,dz:4.3,pitch:.48});
    for(const [k,name] of Object.entries(props)) {
      const n=k.startsWith('maple')?3:1;
      for(let v=0;v<n;v++){
        const prop=art.makeProp(k,v);
        const b=new THREE.Box3().setFromObject(prop,true).getSize(new THREE.Vector3());
        add(prop,name+(n>1?' '+(v+1):''),Math.min(2.15/Math.max(b.x,b.z),2.03/b.y,2.15),{},-.34);
      }
    }
  } else {
    Object.assign(page,{cols:4,dx:1.09,dz:1.67,pitch:.52});
    for(const [k,name] of Object.entries(items)){
      const g=art.makeProjectileGeometry(k);
      const extent=g.boundingBox.getSize(new THREE.Vector3());
      add(mesh(g,['acornCoin','goldCoin'].includes(k)?gloss:clay),name,.66/Math.max(extent.x,extent.y,extent.z),{},['sniper','owl','spike'].includes(k)?-.93:-.42);
    }
  }
  if(section!=='towers') pages.set(id,page);
  return page;
}
function button(parent,name,id,selected) {
  const b=document.createElement('button');
  b.textContent=name;b.setAttribute('aria-pressed',String(selected));b.onclick=()=>select(id,true);parent.append(b);
}
const bounds=new THREE.Box3(),corn=new THREE.Vector3();
function frame() {
  if(!active)return;
  viewWidth=main.clientWidth;viewHeight=main.clientHeight;
  renderer.setSize(viewWidth,viewHeight,false);composer.setSize(viewWidth,viewHeight);
  const compact=viewWidth<660;
  const cols=Math.min(active.entries.length,compact?Math.min(3,active.cols):active.cols);
  const rows=Math.ceil(active.entries.length/cols);
  const {pitch,dx}=active,sy=Math.cos(pitch),sz=-Math.sin(pitch);
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  let baseline=0;
  const layout=[];
  for(let row=0;row<rows;row++){
    const entries=active.entries.slice(row*cols,(row+1)*cols);
    let highest=-Infinity,lowest=Infinity;
    entries.forEach(({wrapper},i)=>{
      const x=(i-(entries.length-1)/2)*dx;
      wrapper.position.set(x,0,0);wrapper.updateMatrixWorld(true);
      wrapper.traverseVisible(o=>{
        if(!o.isMesh)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        highest=Math.max(highest,sy*bounds.max.y+sz*bounds.min.z);
        lowest=Math.min(lowest,sy*bounds.min.y+sz*bounds.max.z);
        left=Math.min(left,x-dx*.48,bounds.min.x);right=Math.max(right,x+dx*.48,bounds.max.x);
      });
    });
    const vertical=baseline-highest;
    const labelY=lowest+vertical-dx*.043;
    layout.push({entries,z:vertical/sz,labelY});
    top=Math.max(top,baseline);
    bottom=labelY-dx*.20;
    baseline=bottom-dx*(key==='towers'?.33:.10);
  }
  const midZ=(layout[0].z+layout.at(-1).z)/2;
  for(const {entries,z,labelY} of layout)for(const {wrapper,anchor} of entries){
    wrapper.position.z=z-midZ;
    anchor.set(wrapper.position.x,0,labelY/sz-midZ);
  }
  top-=sz*midZ;bottom-=sz*midZ;
  const aspect=viewWidth/viewHeight;
  const span=Math.max((right-left)/aspect,top-bottom)*1.10;
  camera.left=-span*aspect/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-span/2;
  camera.zoom=1;camera.updateProjectionMatrix();
  controls.target.set((left+right)/2,.46,(.46*sy-(top+bottom)/2)/-sz);
  camera.position.copy(controls.target).add(corn.set(0,Math.sin(pitch),Math.cos(pitch)).multiplyScalar(48));
  controls.update();
  const shadowSize=Math.max(5,(right-left)*.70,Math.abs(layout.at(-1).z-layout[0].z)*.60+dx);
  Object.assign(sun.shadow.camera,{left:-shadowSize,right:shadowSize,top:shadowSize,bottom:-shadowSize,near:.5,far:85});
  sun.shadow.camera.updateProjectionMatrix();
}
function select(id,historyEntry=false) {
  if(!Object.hasOwn(sections,id)&&!Object.hasOwn(towers,id)) id='towers';
  if(active) {
    scene.remove(active.root);
    if(section==='towers') active.root.traverse(n=>n.skeleton?.dispose());
  }
  key=id;section=Object.hasOwn(towers,id)?'towers':id;
  if(batches) for(const record of records) batches.remove(record);
  active=pageFor(id);
  if(batches && ['towers','bosses','hero','barn'].includes(section)){
    records=active.entries.map(({wrapper,formKey},i)=>batches.attach({root:wrapper},'gallery/'+(formKey??id+'/'+i)));
  } else {
    records=[];
    scene.add(active.root);
  }
  labelLayer.replaceChildren(...active.entries.map(e=>e.el));
  labelLayer.classList.toggle('dense',id==='towers'||id==='props');
  labelLayer.classList.toggle('overview',id==='towers');
  const nav=$('nav'),filters=$('#filters');
  const stages=$('#stages');nav.replaceChildren();filters.replaceChildren();stages.replaceChildren();
  for(const [k,n] of Object.entries(sections))button(nav,n,k,k===section);
  if(section==='towers') {
    const levels=document.createElement('select');levels.setAttribute('aria-label',ko('tower.level',{n:''}).trim());
    for(const level of forms) {
      const option=document.createElement('option');option.value=level;
      option.textContent=ko('tower.level',{n:level})+' · ★'+starsAt(level);levels.append(option);
    }
    levels.value=inspectedLevel;levels.onchange=()=>{inspectedLevel=levels.value;select(key);};stages.append(levels);
    button(filters,'▦','towers',id==='towers');
    for(const [k,n] of Object.entries(towers))button(filters,n[0],k,k===id);
  }
  $('#caption').textContent=(towers[id]?.[0]??sections[section])+(section==='towers'?' · '+ko('tower.level',{n:inspectedLevel}):'');
  if(historyEntry){
    const u=new URL(location.href);u.searchParams.set('shot',id);history.pushState({},'',u);
  }
  frame();
}
addEventListener('keydown',e=>{
  const keys=Object.keys(sections),i=keys.indexOf(section);
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target.tagName==='SELECT')return;
  if(/^[1-7]$/.test(e.key))select(keys[Number(e.key)-1],true);
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(keys[(i+(e.key==='ArrowRight'?1:-1)+keys.length)%keys.length],true);}
});
addEventListener('popstate',()=>select(new URLSearchParams(location.search).get('shot')));
addEventListener('resize',frame);
let last=performance.now(),elapsed=0;
const pos=new THREE.Vector3();
function animate(now){
  const dt=Math.min(.06,(now-last)/1000);last=now;elapsed+=dt;
  controls.update();
  active.entries.forEach((e,i)=>{
    if(e.update){e.state.t=elapsed+i*.73;e.pose?.(e.state,e.state.t);e.update(dt,e.state);}
    if(records[i]) batches.sync(records[i]);
    pos.copy(e.anchor).project(camera);
    const x=(pos.x*.5+.5)*viewWidth,y=(-pos.y*.5+.5)*viewHeight;
    e.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,0)';
  });
  composer.render(dt);
  if(canvas.dataset.ready!==key) {canvas.dataset.ready=key;$('#status').hidden=true;}
  requestAnimationFrame(animate);
}
function start() {
  const query=new URLSearchParams(location.search);
  // The gallery also previews the game's material batches during an art shoot.
  if(query.has('batch')){
    batches=new RigBatches(scene);
  }
  select(query.get('shot'));
  requestAnimationFrame(animate);
}
start();
