import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Bone, SkinnedMesh } from 'three';
import { makeHero } from '../src/art/index.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { snowing } from '../src/view/weather.js';
import { isFinal } from '../src/data/late.js';
import { evolveNotice, HERO_LOOKS, SPRING_LOOKS, GEAR_LOOKS, gearNotice, gearBoth, heroPin } from '../src/ui/hero-looks.js';

// 3.1.3 hero looks (docs/CONTENT-3.2.md section 2): the hero is one skinned mesh on one material, so the looks are parts on
// extra joints of that mesh that makeHero().update shows or hides by joint scale, with nothing created per frame.
const LOOK_JOINTS=['scarfBlue','scarfRed','scarfRedTail','medal','plate','crest','cape','capeHem','crown','snowCap','muffL','muffR','tipGlow',
  'furMantle','furRuff','iceScarf','iceScarfTail','acornJewel','halo','aura','featherPad','bootL','bootR','acornPin','pinwheel'];
// Which hero stage (0 to 6 at levels 1, 5, 10, 15, 20, 25, 29) shows which joint (3.2.0: the stage 5 and 6 looks). The red scarf pair is
// the stage 1 to 4 look: from stage 5 the ice scarf takes its place.
const FROM_STAGE={scarfRed:1,scarfRedTail:1,medal:1,plate:2,crest:2,cape:3,capeHem:3,crown:4,furMantle:5,furRuff:5,iceScarf:5,iceScarfTail:5,acornJewel:6,halo:6,aura:6};
const REPLACED={scarfRed:5,scarfRedTail:5};
const scale=part=>part.scale.x;
// A joint under a hidden parent (the cape's hem) is hidden too: judge by the length of its world x axis.
const shownScale=part=>{part.updateWorldMatrix(true,false);const e=part.matrixWorld.elements;return Math.round(1000*Math.hypot(e[0],e[1],e[2]))/1000;};
function settle(hero,params,frames=60) {
  for (let i=0;i<frames;i++) hero.update(1/60,params);
}
function counts(hero) {
  let nodes=0,meshes=0,skinned=0,bones=0;
  const materials=new Set(),geometries=new Set();
  hero.root.traverse(node=>{
    nodes++;
    if (node.isBone) bones++;
    if (node.isMesh) {meshes++;materials.add(node.material);geometries.add(node.geometry);}
    if (node.isSkinnedMesh) skinned++;
  });
  return {nodes,meshes,skinned,bones,materials:materials.size,geometries:geometries.size};
}

test('the hero rig exposes every look joint as a uniquely named bone of its one skinned mesh',()=>{
  const hero=makeHero();
  let skin;
  hero.root.traverse(node=>{ if (node.isSkinnedMesh) skin=node; });
  assert.ok(skin instanceof SkinnedMesh);
  const names=skin.skeleton.bones.map(b=>b.name);
  assert.equal(new Set(names).size,names.length,'bone names stay unique (the template is re-resolved by name)');
  for (const name of LOOK_JOINTS) {
    assert.ok(hero.parts[name] instanceof Bone,name+' is a joint');
    assert.ok(skin.skeleton.bones.includes(hero.parts[name]),name+' is a bone of the hero skeleton');
  }
  // The original joints are still there for the game's other code (the muzzle, the throw, the cheer).
  for (const name of ['body','head','tail','tailPlume','tailTip','scarf','armR','armL','legR','legL','sling']) assert.ok(hero.parts[name],name);
  // Every look joint carries geometry: some skinned vertex points at it.
  const used=new Set(),index=skin.geometry.attributes.skinIndex;
  for (let i=0;i<index.count;i++) used.add(index.getX(i));
  for (const name of LOOK_JOINTS) assert.ok(used.has(skin.skeleton.bones.indexOf(hero.parts[name])),name+' has vertices');
});

test('the looks add no draw call: one skinned mesh, one material, one geometry, shared by every hero',()=>{
  const a=makeHero(),b=makeHero();
  const c=counts(a);
  assert.equal(c.meshes,1);
  assert.equal(c.skinned,1);
  assert.equal(c.materials,1);
  assert.equal(c.geometries,1);
  assert.deepEqual(counts(b),c);
  let skinA,skinB;
  a.root.traverse(n=>{ if (n.isSkinnedMesh) skinA=n; });
  b.root.traverse(n=>{ if (n.isSkinnedMesh) skinB=n; });
  assert.equal(skinA.geometry,skinB.geometry,'clones share the template geometry');
  assert.equal(skinA.material,skinB.material,'and the enamel material');
  assert.notEqual(skinA.skeleton,skinB.skeleton);
  // The vertex budget grows, not the draw count (docs/PERFORMANCE.md): keep an eye on it.
  assert.ok(skinA.geometry.attributes.position.count<7000,'hero vertices '+skinA.geometry.attributes.position.count);
  // 3.8.0 봄숲 (M2-build §3.c.3): 32 bones in 3.7.0 (with the feather pad) + the two boot joints (one a foot: a joint has one transform and
  // cannot follow both legs) + the 1부 acorn pin = 35; M4's basket and pinwheel make 37, so the cap is 37 now and M4 does not reopen it. Three.js
  // skins up to 64 bones a mesh on the phones we ship to (SEQUEL's limit); the vertex line above is what costs.
  assert.ok(skinA.skeleton.bones.length<=37,'hero bones '+skinA.skeleton.bones.length);
});

test('update() shows each look from its stage on and hides it below by joint scale',()=>{
  for (let stage=0;stage<=6;stage++) {
    const hero=makeHero();
    settle(hero,{heroStage:stage},3);
    for (const [name,from] of Object.entries(FROM_STAGE)) assert.equal(Math.round(shownScale(hero.parts[name])),stage>=from && !(stage>=(REPLACED[name]??99)) ? 1 : 0,name+' at stage '+stage);
    // The blue scarf is the stage 0 look; the red one replaces it from stage 1.
    assert.equal(scale(hero.parts.scarfBlue),stage<1 ? 1 : 0);
    assert.equal(scale(hero.parts.scarf),stage<1 ? 1 : 0);
    // No weather, no fever and no level-20 twinkle yet: no winter part, no glow.
    assert.equal(scale(hero.parts.muffL),0);
    assert.equal(scale(hero.parts.muffR),0);
    assert.equal(scale(hero.parts.snowCap),0);
    assert.equal(scale(hero.parts.tipGlow),0,'no glow at stage '+stage+' at clock 0');
  }
  // A hero fresh from makeHero() already shows the plain level 1 look, before its first update.
  const fresh=makeHero();
  assert.equal(scale(fresh.parts.scarfBlue),1);
  for (const name of ['scarfRed','medal','plate','crest','cape','crown','muffL','muffR','snowCap','tipGlow','furMantle','furRuff','iceScarf','acornJewel','halo','aura']) assert.equal(scale(fresh.parts[name]),0,name);
  // Out-of-range or missing stages clamp instead of breaking the rig.
  const odd=makeHero();
  settle(odd,{heroStage:9},3);
  assert.equal(scale(odd.parts.crown),1);
  assert.equal(scale(odd.parts.halo),1,'a stage past the last clamps to the last look');
  settle(odd,{heroStage:-3},3);
  assert.equal(scale(odd.parts.crown),0);
  assert.equal(scale(odd.parts.scarfBlue),1);
  settle(odd,{},3);
  assert.equal(scale(odd.parts.scarfBlue),1);
});

test('snow weather puts earmuffs on, the last stage adds the snow cap, a fever lights the tail tip',()=>{
  const hero=makeHero();
  settle(hero,{heroStage:2,winter:true},3);
  assert.equal(scale(hero.parts.muffL),1);
  assert.equal(scale(hero.parts.muffR),1);
  assert.equal(scale(hero.parts.snowCap),0,'the snow cap waits for the last stage');
  settle(hero,{heroStage:2,winter:true,snowCap:true},3);
  assert.equal(scale(hero.parts.snowCap),1);
  settle(hero,{heroStage:2,winter:false,snowCap:true},3);
  assert.equal(scale(hero.parts.snowCap),0,'no snow cap without snow weather');
  assert.equal(scale(hero.parts.muffL),0);
  // Fever: the tail-tip joint shows at any stage and pulses; level 20 twinkles on its own now and then.
  settle(hero,{heroStage:0,fever:true},3);
  assert.ok(scale(hero.parts.tipGlow)>.7);
  let twinkle=0;
  const king={heroStage:4,t:0};
  const second=makeHero();
  for (let i=0;i<360;i++) {king.t=i/60;second.update(1/60,king);twinkle=Math.max(twinkle,scale(second.parts.tipGlow));}
  assert.ok(twinkle>.8,'a level 20 hero twinkles within a few seconds');
  settle(second,{heroStage:4,t:0},1);
  assert.equal(scale(second.parts.tipGlow),0,'between twinkles the tip is dark');
});

test('a level reached on screen pops its parts on, raises both arms and hops once',()=>{
  const hero=makeHero();
  settle(hero,{heroStage:1},60);
  assert.equal(scale(hero.parts.plate),0);
  const idleArm=hero.parts.armR.rotation.x;
  // Level 10 arrives: the plate and the feather start from nothing, overshoot, then rest at 1.
  const seen=[];
  let maxHop=0,armsUp=false;
  hero.update(1/60,{heroStage:2});
  seen.push(scale(hero.parts.plate));
  for (let i=0;i<90;i++) {
    hero.update(1/60,{heroStage:2});
    seen.push(scale(hero.parts.plate));
    maxHop=Math.max(maxHop,hero.parts.body.position.y);
    if (hero.parts.armR.rotation.x<-2) armsUp=true;
  }
  assert.ok(seen[0]<.2,'starts small');
  assert.ok(Math.max(...seen)>1.02 && Math.max(...seen)<1.2,'overshoots a little');
  assert.equal(seen.at(-1),1);
  assert.ok(armsUp,'both arms go up');
  assert.ok(maxHop>.1,'one hop');
  assert.equal(hero.parts.armR.rotation.x,idleArm,'and come back down');
  assert.ok(hero.parts.body.position.y<.05);
  // The older looks do not pop again, and a hero that was never shown a lower stage does not pop at all.
  assert.equal(scale(hero.parts.medal),1);
  const loaded=makeHero();
  loaded.update(1/60,{heroStage:3});
  for (const name of ['medal','plate','cape']) assert.equal(scale(loaded.parts[name]),1,name+' shows at once for a loaded game');
  assert.ok(loaded.parts.armR.rotation.x>-1,'no pose for a loaded game');
  // Losing a level (a new run on the same rig) does not pop either.
  hero.update(1/60,{heroStage:0});
  assert.equal(scale(hero.parts.plate),0);
  assert.equal(scale(hero.parts.scarfBlue),1);
});

test('the cape swings out when the hero runs and hangs when it stands',()=>{
  const hero=makeHero();
  settle(hero,{heroStage:3},60);
  const still=hero.parts.capeHem.rotation.x;
  settle(hero,{heroStage:3,speed:5.2},40);
  assert.ok(hero.parts.capeHem.rotation.x>still+.2);
  assert.ok(hero.parts.cape.rotation.x>.3);
});

// No heap-growth test stands in for this one: a scavenge frees short-lived garbage, so a per-call object cannot be told apart
// from a clean run by a heap reading (a `new Vector3()` per update grew heapUsed by 0.4 MB over 300k calls). What holds the
// frame cost at zero is this structure check (nothing is created, nothing is replaced), the source scan of its body and review.
test('update() creates no object: the scene graph and the parts stay what they were, and its body allocates nothing',()=>{
  const hero=makeHero();
  const before=counts(hero),parts={...hero.parts};
  const params={speed:0,throwT:Infinity,cheering:false,onPad:false,t:0,heroStage:0,winter:false,snowCap:false,fever:false};
  const cycle=i=>{
    params.heroStage=(i>>5)%7;
    params.winter=(i>>3&1)===1;
    params.snowCap=(i>>4&1)===1;
    params.fever=(i>>6&1)===1;
    params.speed=(i&7)*.8;
    params.throwT=(i&15)*.02;
    params.cheering=(i&31)===0;
    params.t=i/60;
  };
  for (let i=0;i<6000;i++) {cycle(i);hero.update(1/60,params);}
  assert.deepEqual(counts(hero),before);
  for (const [name,part] of Object.entries(parts)) assert.equal(hero.parts[name],part,name);
  // And it reads as allocation-free: no constructor, closure, array literal or array copy in its body. Everything it touches is
  // resolved once in makeHero (the joints, the per-stage lists); the body writes scalars.
  const body=hero.update.toString().split('\n').slice(1).join('\n').replace(/\/\/.*$/gm,'');
  assert.ok(body.length>1500,'the scan reads the whole body');
  assert.doesNotMatch(body,/\bnew\s/);
  assert.doesNotMatch(body,/=>|\bfunction\b/);
  assert.doesNotMatch(body,/\.(map|filter|slice|concat|reduce|flatMap|from|assign)\(/);
  assert.doesNotMatch(body,/\.\.\./);
  assert.doesNotMatch(body,/[=(,:?]\s*[\[{]/);
});

test('the view picks the look from the hero stage, the weather and the stage number',()=>{
  const story=chapter=>({mode:'story',chapter});
  for (const [i,chapter] of CHAPTERS.entries()) assert.equal(snowing(story(i+1)),chapter.weather==='snow',String(i+1));
  assert.equal(snowing(story(4)),false);
  assert.equal(snowing(story(5)),true);
  assert.equal(snowing({mode:'endless',chapter:1}),true);
  assert.equal(isFinal(20),true);
  assert.equal(isFinal(19),false);
  const source=readFileSync(new URL('../src/view/village.js',import.meta.url),'utf8');
  assert.match(source,/p\.heroStage = h\.stage \?\? 0/);
  assert.match(source,/p\.winter = snowing\(s\)/);
  assert.match(source,/p\.snowCap = isFinal\(s\.chapter\)/);
  assert.match(source,/p\.fever = s\.fever\.t > 0/);
});

test('the evolution toast names the look, the level and what the level brings',()=>{
  assert.equal(HERO_LOOKS.length,7);
  assert.deepEqual(evolveNotice(1,5,'던지기 둔화 15% → 25%'),['대장이 훈장을 받았어요','대장 Lv.5 · 던지기 둔화 15% → 25%']);
  assert.equal(evolveNotice(2,10,'던지기 대상 1마리 → 2마리')[0],'대장이 갑옷을 입었어요');
  assert.equal(evolveNotice(3,15,'정예·보스 멈칫 0초 → 0.4초')[0],'망토가 생겼어요');
  assert.equal(evolveNotice(4,20,'꿀단지 반경 3.5m → 4.5m')[0],'숲의 왕이 되었어요');
  assert.deepEqual(evolveNotice(5,25,'통나무 너비 2.6m → 3.6m'),['겨울 털망토를 둘렀어요','대장 Lv.25 · 통나무 너비 2.6m → 3.6m']);
  assert.deepEqual(evolveNotice(6,29,'폭격 도토리 12개 → 16개'),['황금 도토리 왕관을 썼어요','대장 Lv.29 · 폭격 도토리 12개 → 16개']);
  assert.equal(evolveNotice(0,1,'x'),null);
  assert.equal(evolveNotice(7,40,'x'),null);
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  // The sim emits [levelUp 5, heroEvolve 1, levelUp 6] in one batch when two levels land together: each levelUp picks the
  // evolution of its own level, and the UI has no separate heroEvolve case (the event always follows its levelUp).
  assert.match(ui,/o\.type==='heroEvolve' && K\.HERO\.evolveAt\[o\.stage-1\]===e\.level/);
  // 3.8.0: with the run's campaign, for 2부's L25 line.
  assert.match(ui,/evolveNotice\(evolved\.stage,e\.level,gain,campaignOf\(live\)\)/);
  assert.doesNotMatch(ui,/case 'heroEvolve'/);
});

// ---- 3.8.0 봄숲 (M2-build §3.c.2–3): the water boots (two joints, one a foot) and the 1부 acorn pin on the scarf's knot. ----
test('3.8.0 the boots and the pin show by their flags at every stage, the boots pop on when they arrive on show and a loaded hero wears them at once',()=>{
  for (let stage=0;stage<=6;stage++) {
    const hero=makeHero();
    settle(hero,{heroStage:stage},3);
    for (const name of ['bootL','bootR','acornPin']) assert.equal(shownScale(hero.parts[name]),0,name+' hidden at stage '+stage);
    settle(hero,{heroStage:stage,boots:true,pin:true},40);
    for (const name of ['bootL','bootR','acornPin']) assert.equal(shownScale(hero.parts[name]),1,name+' shown at stage '+stage);
    settle(hero,{heroStage:stage,pin:true},3);
    assert.equal(scale(hero.parts.bootL),0,'boots off again');
    assert.equal(scale(hero.parts.acornPin),1);
  }
  // Fresh from makeHero(): hidden before the first update.
  const fresh=makeHero();
  for (const name of ['bootL','bootR','acornPin']) assert.equal(scale(fresh.parts[name]),0,name);
  // A loaded game (the first update already has them): on at once, no pose.
  const loaded=makeHero();
  loaded.update(1/60,{heroStage:2,boots:true});
  assert.equal(scale(loaded.parts.bootL),1);
  assert.ok(loaded.parts.armR.rotation.x>-1,'no pose for a loaded game');
  // Put on while shown (the share beat): they start small, overshoot a little, rest at 1, and he raises his arms and hops; no look pops again.
  const hero=makeHero();
  settle(hero,{heroStage:2},60);
  const seen=[];
  let armsUp=false,maxHop=0;
  for (let i=0;i<90;i++) {
    hero.update(1/60,{heroStage:2,boots:true});
    seen.push(scale(hero.parts.bootL));
    assert.equal(scale(hero.parts.bootR),seen.at(-1));
    assert.equal(scale(hero.parts.plate),1,'the plate does not pop again');
    if (hero.parts.armR.rotation.x<-2) armsUp=true;
    maxHop=Math.max(maxHop,hero.parts.body.position.y);
  }
  assert.ok(seen[0]<.2,'starts small');
  assert.ok(Math.max(...seen)>1.02 && Math.max(...seen)<1.2,'overshoots a little');
  assert.equal(seen.at(-1),1);
  assert.ok(armsUp && maxHop>.1,'arms up and a hop');
  // The boots are on the feet: each joint is a child of its leg, so it follows that leg's swing.
  assert.equal(hero.parts.bootL.parent,hero.parts.legL);
  assert.equal(hero.parts.bootR.parent,hero.parts.legR);
  settle(hero,{heroStage:2,boots:true,speed:5.2},20);
  const at=new hero.parts.bootL.position.constructor();
  const foot=new hero.parts.bootL.position.constructor();
  hero.parts.bootL.getWorldPosition(at);hero.parts.legL.localToWorld(foot.set(0,-.237,.049));
  assert.ok(at.distanceTo(foot)<1e-6,'the boot sits on the foot as the leg swings');
});

test('3.8.0 the gear toasts: the boots line, the combined line, the spring L25 line, and the pin read from the 1부 records',()=>{
  assert.deepEqual(gearNotice('boots'),['물장화를 신었어요!','꿀 웅덩이에 든 친구가 젖어요']);
  assert.equal(GEAR_LOOKS.boots.joint,'bootL');
  assert.deepEqual(gearBoth(['feather','boots']),['수비대장 장비','깃털 어깨받이, 물장화']);
  // 2부's L25 is told without the winter; every other look and 1부 (and endless: no campaign) are as before.
  assert.deepEqual(evolveNotice(5,25,'통나무 너비 2.6m → 3.6m','spring'),['포근한 망토를 둘렀어요','대장 Lv.25 · 통나무 너비 2.6m → 3.6m']);
  assert.equal(evolveNotice(5,25,'x','winter')[0],'겨울 털망토를 둘렀어요');
  assert.equal(evolveNotice(5,25,'x',null)[0],'겨울 털망토를 둘렀어요');
  for (const stage of [1,2,3,4,6]) assert.deepEqual(evolveNotice(stage,HERO_LOOKS.length,'x','spring'),evolveNotice(stage,HERO_LOOKS.length,'x'));
  assert.deepEqual(Object.keys(SPRING_LOOKS),['5']);
  // The pin: a 1부 total, fair or assisted (share.js records groups); none for an empty device or one with only stage times.
  assert.equal(heroPin({fair:{total:null},assisted:{total:null}}),false);
  assert.equal(heroPin({fair:{total:1520},assisted:{total:null}}),true);
  assert.equal(heroPin({fair:{total:null},assisted:{total:2210}}),true);
  // Without storage (node): no pin, read once.
  assert.equal(heroPin(),false);
  const ui=readFileSync(new URL('../src/view/village.js',import.meta.url),'utf8');
  assert.match(ui,/p\.boots = gear\.boots === true && !this\.bootsHeld/);
  assert.match(ui,/p\.pin = heroPin\(\)/);
});
