import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer,RenderPass,EffectPass,Effect,EffectAttribute,BloomEffect,ToneMappingEffect,ToneMappingMode,SMAAEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import './view/shading.js';
import * as art from './art/index.js';
import { EVOLVED_FAMILIES,EVOLVED_FORMS } from './art/evolved-table.js';

const sections={hero:'수비대장',enemies:'숲 친구',bosses:'우두머리',towers:'초소',evolved:'진화 초소',barn:'곳간과 보급',props:'마을 풍경',projectiles:'탄과 도토리'};
// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the guests, the beetle's snowball and the frog's throat sac (art/enemies.js).
const enemies={mouse:'들쥐',weasel:'족제비',ant:'개미',soldierAnt:'전투개미',snail:'달팽이',snail_cracked:'깨진 달팽이',raccoon:'너구리',mole:'두더지',mound:'흙더미',crow:'까마귀',caterpillar:'애벌레',butterfly:'나비',glider:'날다람쥐',glider_spread:'활공하는 날다람쥐',beetle:'장수풍뎅이',hedgehog:'고슴도치',hedgehog_ball:'구른 고슴도치',ladybug:'무당벌레',toad:'황금 두꺼비',hare:'산토끼',skunk:'스컹크',bat:'박쥐',bat_down:'박쥐 (날개 내림)',dungBeetle:'쇠똥구리',snowball:'쇠똥구리 눈덩이',worm:'지렁이',waterDeer:'고라니',badger:'오소리',treeFrog:'청개구리',frogSac:'청개구리 울음주머니',swallow:'제비',otter:'수달',bootsPickup:'물장화',featherPickup:'깃털 어깨받이'};
const bosses={boar:'멧돼지 대장',moleking:'두더지 왕',crowking:'까마귀 왕',kingbeetle:'대왕 풍뎅이',bear:'대왕 곰',antking:'개미왕',frostfox:'서리 여우',owl:'수리부엉이',hedgeking:'고슴도치 대왕',eagle:'독수리 대장',otterking:'수달 대장'};
// 3.9.0 꽃밭: the salamander, the basket the queen leaves, and 꽃사마귀 여왕.
Object.assign(enemies,{salamander:'도롱뇽',basketPickup:'꽃 바구니'});Object.assign(bosses,{mantis:'꽃사마귀 여왕'});
// 4.0.0 풍차 언덕: the turtle (and in its shell), the pinwheel the stag leaves, and 큰뿔 사슴.
Object.assign(enemies,{turtle:'거북',turtle_shell:'거북 (껍데기)',pinwheelPickup:'바람개비'});Object.assign(bosses,{stag:'큰뿔 사슴'});
const towers={sling:['솔방울 새총','저격 망루','연발 새총'],cannon:['밤송이 대포','박격포','가시 폭탄'],fountain:['옹달샘 분수','얼음 샘','물대포'],hive:['꿀벌집','여왕벌','말벌'],shroom:['번개 버섯','천둥 버섯','감전 버섯'],mirror:['햇살 거울','돋보기','프리즘'],trap:['낙엽 덫','뒤집기 덫','줄줄이 덫'],dandelion:['민들레 홀씨포','솜털 폭죽','홀씨 그물'],scarecrow:['짚 허수아비','큰 허수아비','풍경 허수아비']};
// 5.0.0 진화 초소 (docs/V5.md §2): a row a family, 1단 then each branch and its finale.
const forms={longbow:'장궁',lance:'관통궁',repeater:'연노',gale:'폭풍노',mortar:'박격포',siege:'공성포',scatter:'산탄포',shrapnel:'파편포',flip:'전도 덫',upend:'전복 함정',carpet:'연쇄 덫',mineline:'지뢰선',frost:'서리샘',glacier:'빙결지',torrent:'격류',surge:'해일',queen:'여왕벌집',legion:'벌떼 군단',hornet:'말벌집',venom:'치명독',storm:'뇌우',skybolt:'낙뢰',coil:'전하',overload:'과전류',lens:'집광경',sunlance:'태양창',prism:'분광경',spectrum:'칠색광',skyburst:'천공포',petalfall:'낙화',net:'포획망',dragnet:'천라망',sentinel:'파수상',twin:'분신상',chime:'풍경',belfry:'종루'};
const props={mapleOrange:'주황 단풍',mapleRed:'빨강 단풍',mapleYellow:'노랑 단풍',pine:'소나무',bush:'덤불',rock:'바위',mushroom:'작은 버섯',bigMushroom:'키 큰 버섯',leafPile:'낙엽 더미',fence:'나무 울타리',hut:'다람쥐 오두막',windmill:'풍차',flowers:'들꽃',lantern:'축제 등불',bunting:'축제 깃발',stump:'그루터기',log:'통나무',burrow:'뿌리 굴 (1단계)',grownBurrow:'쌍굴 (2단계)',grownBurrow3:'뼈 굴 (3단계)',burrowSkull:'굴 해골 (3단계)',grownBurrow4:'가시 뿌리 굴 (4단계)',burrowFlagN:'굴 깃발 북 (4단계)',burrowFlagE:'굴 깃발 동',burrowFlagW:'굴 깃발 서',burrowFlagS:'굴 깃발 남',grownBurrow5:'뿔 토템 굴 (5단계)',burrowTotem:'뿔 토템 (5단계)',barricade:'숲 울타리',stage:'축제 무대',cloudPuff:'구름'};
const items={pinecone:'솔방울',boomerang:'도토리 부메랑',boomerang2:'도토리 부메랑 (Lv15)',boomerang3:'도토리 부메랑 (Lv25)',rapid:'연발 솔방울',sniper:'도토리 화살',chestnut:'밤송이',mortar:'큰 밤송이',spike:'밤 가시',jet:'물방울',bee:'꿀벌',hornet:'말벌',trap:'낙엽 덫',trapFlip:'뒤집기 덫',trapCarpet:'줄줄이 덫',leafBundle:'낙엽 뭉치',ultCone:'폭격 솔방울',acornCoin:'도토리',goldCoin:'황금 도토리',puff:'홀씨',fluff:'솜털 홀씨',seednet:'끈끈 홀씨',straw:'지푸라기'};
const heroLooks=['Lv.1 투구','Lv.5 훈장','Lv.10 갑옷','Lv.15 망토','Lv.20 왕관','Lv.25 털망토','Lv.29 황금 왕관'];
const $=s=>document.querySelector(s);
const canvas=$('canvas'), main=$('main'),labelLayer=$('#labels');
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
scene.add(new THREE.HemisphereLight('#a9c0ff','#4a3f6b',1.12));
const sun=new THREE.DirectionalLight('#ffd092',3.15);
sun.position.set(-12,18,7);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.015;sun.shadow.bias=-.00022;sun.shadow.radius=3;
const fill=new THREE.DirectionalLight('#e0edff',.35);fill.position.set(5,7,-9);scene.add(fill);
const floor=new THREE.PlaneGeometry(150,150,70,70).rotateX(-Math.PI/2);
const floorColors=[],base=new THREE.Color('#5b6a34'), tint=new THREE.Color();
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
    Object.assign(page,{cols:5,dx:1.5,dz:2,pitch:.27});
    // 3.1.3: the five looks by hero level (stage 0 to 4 at levels 1, 5, 10, 15, 20), then winter and the moving looks.
    for(const [stage,name] of heroLooks.entries()) add(art.makeHero(),name,1,{heroStage:stage},-.56);
    add(art.makeHero(),'귀마개',1,{heroStage:2,winter:true},-.56);
    add(art.makeHero(),'눈 모자',1,{heroStage:4,winter:true,snowCap:true},-.56);
    add(art.makeHero(),'뒤 망토',1,{heroStage:3,speed:5.8},2.7,(state,t)=>{state.throwT=t%1.5;});
    add(art.makeHero(),'피버 꼬리',1,{heroStage:4,fever:true},-1.1);
    add(art.makeHero(),'털망토 뒤',1,{heroStage:5,speed:5.8},2.7,(state,t)=>{state.throwT=t%1.5;});
    add(art.makeHero(),'후광 뒤',1,{heroStage:6},2.7);
    // 3.7.0 솔숲: the 깃털 어깨받이 of the endless forest from wave 49, from the front and from the hero's left.
    add(art.makeHero(),'깃털 어깨받이',1,{heroStage:2,feather:true},-.56);
    add(art.makeHero(),'깃털 어깨받이 옆',1,{heroStage:2,feather:true},-1.9);
    // 3.8.0 봄숲: the 물장화 of 2부 (from the stage-4 clear) with the 1부 acorn pin, at the first look and over the ruff (Lv.25), and walking;
    // then the boots arriving on show every three seconds (they pop on and he hops).
    add(art.makeHero(),'물장화와 도토리 핀',1,{heroStage:0,boots:true,pin:true},-.56);
    add(art.makeHero(),'도토리 핀 Lv.25',1,{heroStage:5,boots:true,pin:true},-.9);
    add(art.makeHero(),'물장화 걸음',1,{heroStage:2,boots:true,pin:true,speed:5.2},-1.4);
    add(art.makeHero(),'물장화 신는 순간',1,{heroStage:1,pin:true},.34,(state,t)=>{state.boots=t%3>1;});
    // 3.9.0 꽃밭: the 꽃 바구니 on the left hip (from the stage-12 clear) with the rest of 2부's gear, from the hero's left.
    add(art.makeHero(),'꽃 바구니',1,{heroStage:2,feather:true,boots:true,pin:true,basket:true},-1.9);
    // Evolution moment: every three seconds the next look pops on, both arms go up and the hero hops.
    add(art.makeHero(),'진화 순간',1,{heroStage:1},.34,(state,t)=>{state.heroStage=1+Math.floor(t/3)%6;});
  } else if(section==='enemies'){
    Object.assign(page,{cols:6,dx:1.58,dz:2.59,pitch:.46});
    for(const [k,name] of Object.entries(enemies)) {
      const sideView=k.startsWith('snail')||k==='beetle'||k==='weasel'||k==='ant'||k==='soldierAnt'||k==='worm'||k==='otter';
      add(mesh(art.makeEnemyGeometry(k).geometry,['toad','beetle','dungBeetle'].includes(k)?gloss:clay),name,k==='crow'||k==='bat'||k==='bat_down'||k==='swallow'?.66:k==='ant'?1.28:k==='soldierAnt'?1.05:k==='dungBeetle'||k==='treeFrog'?.94:k==='snowball'?.7:k==='frogSac'?.5:1,{},sideView?-.88:-.38);
    }
    add(mesh(art.makeCrownGeometry(),gloss),'정예 왕관',1.83);
    add(mesh(art.makePlateGeometry(),gloss),'갑옷 투구와 어깨받이',1.7);
  } else if(section==='bosses'){
    Object.assign(page,{cols:3,dx:4.05,dz:5.78,pitch:.38});
    for(const [k,name] of Object.entries(bosses)){
      const rig=art.makeBoss(k);
      add(rig,name,k==='crowking'||k==='eagle'?.85:1,{speed:.8},k==='kingbeetle'?-.64:-.43,(state,t)=>{
        const phase=t%12;
        if(k==='kingbeetle'){
          state.flying=false;
        } else if(k==='bear'){
          state.hpFrac=phase>8.5?0:1;
          state.ability=phase>4&&phase<5.1?'slam':phase>6&&phase<7?'roar':'';
        } else if(k==='boar')state.ability=phase>5&&phase<6?'roar':phase>=6&&phase<8?'charge':'';
        else if(k==='moleking')state.ability=phase>4&&phase<7?'burrow':'';
        // 3.1.7: the late leaders show their own cast every twelve seconds (acid, crouch on the frost mark, darkness then the night hunt, the curl).
        else if(k==='antking')state.ability=phase>4&&phase<5.5?'acid':phase>=7&&phase<8.5?'summon':'';
        else if(k==='frostfox')state.ability=phase>3&&phase<4.2?'crouch':phase>=7&&phase<8.2?'freeze':'';
        else if(k==='owl'){state.flying=true;state.ability=phase>3&&phase<5?'dark':phase>=7&&phase<10?'hunt':'';}
        else if(k==='hedgeking')state.ability=phase>3&&phase<6?'curl':phase>=7&&phase<8?'thorns':'';
        // 3.7.0 솔숲: the eagle flies and fans its wings wide for the wind.
        else if(k==='eagle'){state.flying=true;state.ability=phase>4&&phase<6?'wind':'';}
        // 3.8.0 봄숲: the otter king sits up on its tail (its exit) from 6 s to 10 s.
        else if(k==='otterking')state.ability=phase>6&&phase<10?'sit':'';
        else state.ability=phase>6&&phase<7.5?'swoop':'';
      });
    }
    const flying=art.makeBoss('kingbeetle');
    flying.parts.shell1.visible=flying.parts.shell2.visible=false;
    flying.update(0,{flying:true});
    add(flying,'껍질 두 겹이 깨졌어요',1,{flying:true},-.76);
  } else if(section==='towers'){
    const all=id==='towers';
    Object.assign(page,{cols:all?14:4,dx:all?2.55:2.35,pitch:all?.44:.42});
    for(const [k,names] of Object.entries(towers)){
      if(!all&&id!==k)continue;
      for(const [level,branch] of [[1,null],[2,null],[3,null],[4,'A'],[5,'A'],[4,'B'],[5,'B']]){
        const name=names[branch==='A'?1:branch==='B'?2:0];
        add(art.makeTower(k,level,branch),name+(all?'\n':' ')+level+'단계',1,{},-.32,all?undefined:(state,t)=>{
          state.fireT=t%2.3;
          state.yaw=Math.sin(t*.48)*.23;
        });
      }
    }
  } else if(section==='evolved'){
    Object.assign(page,{cols:10,dx:3.3,pitch:.62});
    for(const family of EVOLVED_FAMILIES) for(const [form,level] of [[null,1],...Object.keys(EVOLVED_FORMS).filter(id=>EVOLVED_FORMS[id].family===family).map(id=>[id,EVOLVED_FORMS[id].level])])
      add(art.makeEvolved(family,form,level,!!batches),form?forms[form]:towers[family][0],1,{},-.32,(state,t)=>{
        state.fireT=t%2.3;state.yaw=Math.sin(t*.48)*.23;state.evolveT=level>1?t%9:Infinity;
      });
  } else if(section==='barn'){
    Object.assign(page,{cols:2,dx:4.3,dz:4.7,pitch:.40});
    add(art.makeBarn(),'도토리 곳간',.78,{},-.41);
    add(art.makeCrate(),'보급 바구니',1);
    add(art.makePad(),'납부 발판',1.24);
    add(art.makePlotBase(),'빈 초소 터',1.25);
    add(art.makeHillBase(),'언덕 터',1.25);
    // v2.1 log roll: the log lies across the road (its axis along X) and rolls about it.
    const log=mesh(art.makeLogGeometry());log.position.y=art.LOG.radius;
    add(log,'굴리는 통나무',1.1,{},-.2);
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
      add(mesh(g,['acornCoin','goldCoin'].includes(k)?gloss:clay),name,.66/Math.max(extent.x,extent.y,extent.z),{},['sniper','spike'].includes(k)?-.93:-.42);
    }
  }
  pages.set(id,page);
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
  if(!Object.hasOwn(sections,id)&&!Object.hasOwn(towers,id)) id='hero';
  key=id;section=Object.hasOwn(towers,id)?'towers':id;
  if(active)scene.remove(active.root);
  if(batches) for(const record of records) batches.remove(record);
  active=pageFor(id);
  if(batches && ['towers','evolved','bosses','hero','barn'].includes(section)){
    records=active.entries.map(({wrapper},i)=>batches.attach({root:wrapper},id+'/'+i));
  } else {
    records=[];
    scene.add(active.root);
  }
  labelLayer.replaceChildren(...active.entries.map(e=>e.el));
  labelLayer.classList.toggle('dense',id==='towers'||id==='evolved'||id==='props');
  labelLayer.classList.toggle('overview',id==='towers');
  const nav=$('nav'),filters=$('#filters');
  nav.replaceChildren();filters.replaceChildren();
  for(const [k,n] of Object.entries(sections))button(nav,n,k,k===section);
  if(section==='towers') {
    button(filters,'모두','towers',id==='towers');
    for(const [k,n] of Object.entries(towers))button(filters,n[0],k,k===id);
  }
  $('#caption').textContent=section==='projectiles'?'탄과 도토리를 확대했어요':Object.hasOwn(towers,id)?towers[id][0]+' · 1~5단계':sections[section]+' · '+active.entries.length+'개';
  if(historyEntry){
    const u=new URL(location.href);u.searchParams.set('shot',id);history.pushState({},'',u);
  }
  frame();
}
addEventListener('keydown',e=>{
  const keys=Object.keys(sections),i=keys.indexOf(section);
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^[1-8]$/.test(e.key))select(keys[Number(e.key)-1],true);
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
async function start() {
  const query=new URLSearchParams(location.search);
  // The gallery also previews the game's material batches during an art shoot.
  if(query.has('batch')){
    const viewModule='./view/art.js';
    const {RigBatches}=await import(/* @vite-ignore */ viewModule);
    batches=new RigBatches(scene);
  }
  select(query.get('shot'));
  requestAnimationFrame(animate);
}
start();
