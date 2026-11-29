import {CHAPTERS} from '../data/chapters.js';
import {ENEMIES} from '../data/enemies.js';
import {MAP} from '../data/map.js';
import {ENEMY_ANSWER} from '../data/text.js';
import {WAVES} from '../data/waves.js';

// Chapter briefing rows, read from the wave table: which animals use which road, what works on them
// and what does not. Nothing here lists an animal or a lane by hand, so renamed or tiered animals
// and lanes that move follow the data.
const SIDES={N:'북쪽',E:'동쪽',W:'서쪽',S:'남쪽'};
const ORDER=Object.keys(SIDES);
const lane=id=>MAP.paths.find(p=>p.id===id);
const nameOf=id=>ENEMIES[id]?.name ?? id;
// A lane other than the four roads is named after the side of the barn it starts on.
function sideOf(id) {
  if(SIDES[id]) return id;
  const p=lane(id);
  if(!p) return '';
  const dx=p.points[0][0]-MAP.barn.x,dz=p.points[0][1]-MAP.barn.z;
  return Math.abs(dx)>Math.abs(dz) ? (dx>0?'E':'W') : dz>0?'S':'N';
}
// side: where the lane enters the map (N is the top; the barn sits in the middle).
export function road(id) {
  const side=sideOf(id);
  return {id,side,name:side ? SIDES[side]+(lane(id)?.air?' 하늘길':' 길') : id+' 길'};
}
function rank(id) {
  const i=ORDER.indexOf(id);
  return i>=0 ? i : ORDER.length+Math.max(0,MAP.paths.findIndex(p=>p.id===id));
}
const inOrder=rows=>rows.sort((a,b)=>rank(a.id)-rank(b.id));
// ENEMIES[].counter reads "what fails · what works" for an animal that shrugs a tower off.
// ENEMY_ANSWER names the towers that do work when it lists the animal.
export function matchup(id) {
  const parts=String(ENEMIES[id]?.counter || '').split(' · '),split=parts.length>1;
  const good=ENEMY_ANSWER[id] || (split?parts[parts.length-1]:'');
  return {good,bad:split?parts[0]:'',tip:good || split?'':parts[0]};
}
// { roads:[{id,side,name,isNew,busiest,animals:[{id,name,isNew}]}],
//   animals:[{id,name,isNew,good,bad,tip}], boss:{id,name,road,wave,last,tip}|null }
export function chapterBrief(chapter) {
  const ch=CHAPTERS[chapter-1],waves=WAVES[chapter-1] || [];
  const roads=new Map(),seen=[];
  let boss=null;
  waves.forEach((wave,i)=>{
    for(const g of wave.groups) {
      const e=ENEMIES[g.enemy];
      if(!e) continue;
      let r=roads.get(g.path);
      if(!r) roads.set(g.path,r={...road(g.path),isNew:ch.newPaths.includes(g.path),busiest:false,ids:[],count:0});
      if(e.boss) {
        boss??={id:g.enemy,name:e.name,road:r.name,wave:i+1,last:i===waves.length-1,tip:e.counter || ''};
        continue;
      }
      r.count+=g.count;
      if(!r.ids.includes(g.enemy)) r.ids.push(g.enemy);
      if(!seen.includes(g.enemy)) seen.push(g.enemy);
    }
  });
  const list=inOrder([...roads.values()]);
  if(list.length>1) list.reduce((a,b)=>b.count>a.count?b:a).busiest=true;
  const face=id=>({id,name:nameOf(id),isNew:ch.newEnemies.includes(id)});
  return {
    roads:list.map(({ids,count,...r})=>({...r,animals:ids.map(face)})),
    // New animals first, the rest as the waves bring them.
    animals:seen.map(face).sort((a,b)=>b.isNew-a.isNew).map(a=>({...a,...matchup(a.id)})),
    boss,
  };
}
// Endless has no wave table: the roads of the next wave come from the sim's preview.
export function endlessBrief(s) {
  const roads=new Map();
  for(const row of s.wave?.preview || []) {
    let r=roads.get(row.pathId);
    if(!r) roads.set(row.pathId,r={...road(row.pathId),isNew:false,busiest:false,animals:[]});
    for(const id of row.enemies || [])
      if(ENEMIES[id] && !r.animals.some(a=>a.id===id)) r.animals.push({id,name:nameOf(id),isNew:false});
  }
  return {roads:inOrder([...roads.values()]),animals:[],boss:null};
}
