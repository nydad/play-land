import {CHAPTERS} from '../data/chapters.js';
import {HIGH_GROUND,RALLY,SKILL_CHAPTER} from '../data/constants.js';
import {ENEMIES,TIERS,tierOf,tierName} from '../data/enemies.js';
import {MAP} from '../data/map.js';
import {BOSS_GIMMICK,ENEMY_ANSWER,SKILL_BRIEF} from '../data/text.js';
import {WAVES} from '../data/waves.js';
import {routes,mergeAt} from '../sim/world.js';

// Chapter briefing rows, read from the wave table: which animals use which road, what works on them
// and what does not. Nothing here lists an animal or a lane by hand, so renamed or tiered animals
// and lanes that move follow the data.
// A road is named after the side of the barn its burrow is on. The default camera looks north, so N is
// the top of the screen: a road chip's arrow points to where its animals come from (↑북 →동 ←서 ↓남).
export const SIDES={N:'북쪽',E:'동쪽',W:'서쪽',S:'남쪽'};
const SHORT={N:'북',E:'동',W:'서',S:'남'};
const ORDER=Object.keys(SIDES);
const lane=id=>MAP.paths.find(p=>p.id===id);
// A lane other than the four roads is named after the side of the barn it starts on.
function sideOf(id) {
  if(SIDES[id]) return id;
  const p=lane(id);
  if(!p) return '';
  const dx=p.points[0][0]-MAP.barn.x,dz=p.points[0][1]-MAP.barn.z;
  return Math.abs(dx)>Math.abs(dz) ? (dx>0?'E':'W') : dz>0?'S':'N';
}
// v2.1: every lane is a road on the ground; flyers follow the roads above the walkers. A line never breaks inside
// its name ('남쪽 길' with a no-break space: the briefing's boss line left '길' alone on a 320 px phone).
export function road(id) {
  const side=sideOf(id);
  return {id,side,short:SHORT[side] ?? id,name:(side ? SIDES[side] : id)+'\u00a0길'};
}
function rank(id) {
  const i=ORDER.indexOf(id);
  return i>=0 ? i : ORDER.length+Math.max(0,MAP.paths.findIndex(p=>p.id===id));
}
export const byRoad=(a,b)=>rank(a)-rank(b);
const inOrder=rows=>rows.sort((a,b)=>byRoad(a.id,b.id));
// "북쪽·동쪽" for some roads, in compass order.
export const roadNames=ids=>[...new Set(ids)].sort(byRoad).map(id=>{const side=sideOf(id);return side ? SIDES[side] : id;}).join('·');
// Korean particles after a word: 은/는, 이/가 depend on whether its last syllable has a final consonant.
export function batchim(word) {
  const last=String(word).charCodeAt(String(word).length-1);
  return last>=0xac00 && last<=0xd7a3 && (last-0xac00)%28!==0;
}
// TIERS[].tint as a CSS colour, for the ring that marks a tiered animal.
export const tierColor=tier=>'#'+TIERS[tier].tint.toString(16).padStart(6,'0');
// ENEMIES[].counter reads "what fails · what works" for an animal that shrugs a tower off.
// ENEMY_ANSWER names the towers that do work when it lists the animal.
export function matchup(id) {
  const parts=String(ENEMIES[id]?.counter || '').split(' · '),split=parts.length>1;
  const good=ENEMY_ANSWER[id] || (split?parts[parts.length-1]:'');
  return {good,bad:split?parts[0]:'',tip:good || split?'':parts[0]};
}
// What a boss does to the defence, in one sentence (text.js, numbers from ENEMIES[].ability).
export const bossGimmick=id=>BOSS_GIMMICK[id]?.(ENEMIES[id]?.ability ?? {}) ?? '';
// v2.1 colour tiers among some animals: [{tier,prefix,color,note,ids,names}] from the mildest. A caterpillar
// brings its butterflies, which wear the same chapter's tier.
function tiersOf(ids,chapter) {
  const rows=[],all=[...ids];
  if(all.includes('caterpillar') && !all.includes('butterfly') && ENEMIES.butterfly) all.push('butterfly');
  for(const id of all) {
    const tier=tierOf(id,chapter);
    if(!tier) continue;
    rows[tier]??={tier,prefix:TIERS[tier].prefix,color:tierColor(tier),note:TIERS[tier].note,ids:[]};
    rows[tier].ids.push(id);
  }
  const order=Object.keys(ENEMIES),byKind=(a,b)=>order.indexOf(a)-order.indexOf(b);
  return rows.filter(Boolean).map(r=>({...r,ids:r.ids.sort(byKind),names:r.ids.map(id=>ENEMIES[id].name)}));
}
// The distance from (x, z) to a road's own branch: its route up to `end` (v2.2: where it meets another open road; the
// stretch roads share after that belongs to none of them alone).
function roadDistance(route,x,z,end) {
  let best=Infinity;
  for(const g of route.segments) {
    if(g.start>=end) break;
    const t=Math.max(0,Math.min(Math.min(g.end,end)-g.start,(x-g.x)*g.dx+(z-g.z)*g.dz));
    best=Math.min(best,Math.hypot(g.x+g.dx*t-x,g.z+g.dz*t-z));
  }
  return best;
}
const lanes=routes(MAP);
// v2.1 high ground opened in this chapter, each with the two roads it sits between (map.js), among the roads open then.
function hillsOf(chapter) {
  const open=MAP.paths.filter(r=>r.chapter<=chapter && !r.air).map(r=>r.id);
  return MAP.plots.filter(p=>p.high && p.chapter===chapter).map(p=>({id:p.id,
    between:open.map(id=>[id,roadDistance(lanes.get(id),p.x,p.z,mergeAt(lanes,id,open))]).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([id])=>id).sort(byRoad)}));
}
// v2.2 (playtest: "Y자가 이런의미가 아닌데"): each new road of the chapter and the older road it meets (the one it
// shares the longest last stretch with). front: they meet right in front of the barn, on the stem every open road walks.
function mergesOf(chapter) {
  const ch=CHAPTERS[chapter-1],open=MAP.paths.filter(r=>r.chapter<=chapter && !r.air);
  const rows=[];
  for(const id of ch?.newPaths ?? []) {
    const route=lanes.get(id);
    if(!route || route.air) continue;
    let into=null,run=0,stem=Infinity;
    for(const other of open) {
      if(other.id===id) continue;
      const shared=route.shared.get(other.id) ?? 0;
      stem=Math.min(stem,shared);
      if(other.chapter<chapter && shared>run) { into=other.id; run=shared; }
    }
    if(into) rows.push({id,into,front:run<=stem+1e-6});
  }
  return rows;
}
// "+35%": what a hill pad adds to range, detection and pulse radius (HIGH_GROUND.range).
export const hillRange=Math.round((HIGH_GROUND.range-1)*100);
// Teach each hero skill in the stage where the player can first use it.
const skillsOf=chapter=>[
  {id:'honey',key:'F',name:'끈끈이 꿀단지',text:'무리를 느리게 해서 초소가 한 번 더 쏠 시간을 벌어요.'},
  {id:'rally',key:'C',name:'응원 나팔',text:SKILL_BRIEF.rally(RALLY)},
  {id:'ult',key:'Space',name:'솔방울 폭격',text:'힘이 차면 적이 모인 곳으로 달려가 폭격을 불러요.'},
  {id:'log',key:'V',name:'통나무 굴리기',text:SKILL_BRIEF.log()},
].filter(skill=>SKILL_CHAPTER[skill.id==='log'?'logRoll':skill.id]===chapter);
// { roads:[{id,side,short,name,isNew,busiest,animals:[{id,name,isNew,tier}]}],
//   animals:[{id,name,isNew,tier,good,bad,tip}] (this chapter's newcomers), tiers:[{tier,prefix,color,note,ids,names}],
//   boss:{id,name,road,wave,last,tip,gimmick}|null (the last wave's), returning:[same] (a boss of an earlier
//   chapter that comes back mid-chapter), hills:[{id,between}], skills:[{id,key,name,text}],
//   merges:[{id,into,front}] (v2.2: a new road and the older road it meets, front: right before the barn) }
export function chapterBrief(chapter) {
  const ch=CHAPTERS[chapter-1],waves=WAVES[chapter-1] || [];
  const roads=new Map(),seen=[],bosses=[];
  waves.forEach((wave,i)=>{
    for(const g of wave.groups) {
      const e=ENEMIES[g.enemy];
      if(!e) continue;
      let r=roads.get(g.path);
      // Everything is new in the first chapter: "new" marks only what a later chapter adds.
      if(!r) roads.set(g.path,r={...road(g.path),isNew:chapter>1 && ch.newPaths.includes(g.path),busiest:false,ids:[],count:0});
      if(e.boss) {
        bosses.push({id:g.enemy,name:e.name,road:r.name,wave:i+1,last:i===waves.length-1,tip:e.counter || '',gimmick:bossGimmick(g.enemy)});
        continue;
      }
      r.count+=g.count;
      if(!r.ids.includes(g.enemy)) r.ids.push(g.enemy);
      if(!seen.includes(g.enemy)) seen.push(g.enemy);
    }
  });
  const list=inOrder([...roads.values()]);
  if(list.length>1) list.reduce((a,b)=>b.count>a.count?b:a).busiest=true;
  const face=id=>({id,name:tierName(id,chapter),isNew:chapter>1 && ch.newEnemies.includes(id),tier:tierOf(id,chapter)});
  // v2.1: the chapter's own boss (CHAPTERS[].boss, at its last appearance) closes the chapter; another
  // chapter's boss in a wave before it is an old one returning.
  const boss=bosses.findLast(b=>b.id===ch.boss) ?? bosses.find(b=>b.last) ?? null;
  return {
    roads:list.map(({ids,count,...r})=>({...r,animals:ids.map(face)})),
    // Newcomers only: the animals met before are told by their colour tier.
    animals:seen.filter(id=>ch.newEnemies.includes(id)).map(id=>({...face(id),...matchup(id)})),
    tiers:tiersOf(seen,chapter),
    boss,returning:bosses.filter(b=>b.id!==boss?.id),
    hills:hillsOf(chapter),skills:skillsOf(chapter),merges:mergesOf(chapter),
  };
}
// Endless has no wave table: the roads of the next wave come from the sim's preview.
export function endlessBrief(s) {
  const roads=new Map(),ids=[];
  for(const row of s.wave?.preview || []) {
    let r=roads.get(row.pathId);
    if(!r) roads.set(row.pathId,r={...road(row.pathId),isNew:false,busiest:false,animals:[]});
    for(const id of row.enemies || []) {
      if(!ENEMIES[id] || r.animals.some(a=>a.id===id)) continue;
      r.animals.push({id,name:tierName(id,s.chapter),isNew:false,tier:tierOf(id,s.chapter)});
      if(!ids.includes(id)) ids.push(id);
    }
  }
  return {roads:inOrder([...roads.values()]),animals:[],tiers:tiersOf(ids,s.chapter),boss:null,returning:[],hills:[],skills:[],merges:[]};
}
