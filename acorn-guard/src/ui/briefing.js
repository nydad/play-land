import {CHAPTERS} from '../data/chapters.js';
import {ENEMIES} from '../data/enemies.js';
import {ENEMY_ANSWER} from '../data/text.js';
import {WAVES} from '../data/waves.js';
import {burrowName,burrowSides,compass,openRoads,pathOf,roadsAt} from './roads.js';

const nameOf=id=>ENEMIES[id]?.name ?? id;
// burrow ("왼쪽 굴") stays empty while one burrow is open: a lone road needs no name.
function road(id,sides,stage) {
  return {id,side:compass(id,stage),name:pathOf(id)?.name ?? id,burrow:burrowName(sides.get(id))};
}
// ENEMIES[].counter reads "what fails · what works" for an animal that shrugs a tower off.
// ENEMY_ANSWER names the towers that do work when it lists the animal.
export function matchup(id) {
  const parts=String(ENEMIES[id]?.counter || '').split(' · '),split=parts.length>1;
  const good=ENEMY_ANSWER[id] || (split?parts[parts.length-1]:'');
  return {good,bad:split?parts[0]:'',tip:good || split?'':parts[0]};
}
// A stage's briefing, read from its wave table (`open`: the road ids the stage has open).
// { roads:[{id,side,name,burrow,isNew,busiest,animals:[{id,name,isNew}]}],
//   animals:[{id,name,isNew,good,bad,tip}], bosses:[{id,name,burrow,wave,last,tip}],
//   opened:['오른쪽'] (the sides of the burrows this stage opens beside an older one) }
export function chapterBrief(chapter,open=roadsAt(chapter)) {
  const ch=CHAPTERS[chapter-1] ?? {},waves=WAVES[chapter-1] || [];
  const sides=burrowSides(open,chapter);
  const fresh=id=>sides.size>1 && ((ch.newPaths ?? []).includes(id) || pathOf(id)?.chapter===chapter);
  const roads=new Map(),seen=[],bosses=[];
  waves.forEach((wave,i)=>{
    for(const g of wave.groups) {
      const e=ENEMIES[g.enemy];
      if(!e) continue;
      let r=roads.get(g.path);
      if(!r) roads.set(g.path,r={...road(g.path,sides,chapter),isNew:fresh(g.path),busiest:false,ids:[],count:0});
      if(e.boss) {
        // A finale may bring two or three bosses, each out of its own burrow.
        if(!bosses.some(b=>b.id===g.enemy && b.wave===i+1))
          bosses.push({id:g.enemy,name:e.name,burrow:r.burrow,wave:i+1,last:i===waves.length-1,tip:e.counter || ''});
        continue;
      }
      r.count+=g.count;
      if(!r.ids.includes(g.enemy)) r.ids.push(g.enemy);
      if(!seen.includes(g.enemy)) seen.push(g.enemy);
    }
  });
  const order=id=>(open.indexOf(id)+1) || open.length+1;
  const list=[...roads.values()].filter(r=>r.ids.length).sort((a,b)=>order(a.id)-order(b.id));
  // Only a clear lead is worth a tag: the two burrows share most waves about evenly.
  const [first,second]=[...list].sort((a,b)=>b.count-a.count);
  if(second && first.count>=second.count*1.2) first.busiest=true;
  const newEnemies=ch.newEnemies ?? [];
  const face=id=>({id,name:nameOf(id),isNew:newEnemies.includes(id)});
  return {
    roads:list.map(({ids,count,...r})=>({...r,animals:ids.map(face)})),
    // New animals first, the rest as the waves bring them.
    animals:seen.map(face).sort((a,b)=>b.isNew-a.isNew).map(a=>({...a,...matchup(a.id)})),
    bosses,
    opened:open.filter(fresh).map(id=>sides.get(id)).filter(Boolean),
  };
}
// Endless has no wave table: the roads of the next wave come from the sim's preview.
export function endlessBrief(s) {
  const sides=burrowSides(openRoads(s),s.chapter),roads=new Map();
  for(const row of s.wave?.preview || []) {
    let r=roads.get(row.pathId);
    if(!r) roads.set(row.pathId,r={...road(row.pathId,sides,s.chapter),isNew:false,busiest:false,animals:[]});
    for(const id of row.enemies || [])
      if(ENEMIES[id] && !r.animals.some(a=>a.id===id)) r.animals.push({id,name:nameOf(id),isNew:false});
  }
  return {roads:[...roads.values()],animals:[],bosses:[],opened:[]};
}
