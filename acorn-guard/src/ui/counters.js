import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES} from '../data/enemies.js';

// Threat tags of the v1.2 role table (CONTRACT §20.1 with §20.D D1; data ROLE_TAGS), in display order.
export const THREATS=['swarm','fast','armored','flying','hidden','tank'];
export const THREAT_NAMES={swarm:'떼',fast:'빠른 적',armored:'갑옷',flying:'나는 적',hidden:'숨은 적',tank:'정예·보스'};
export const THREAT_LONG={swarm:'떼로 오는 적',fast:'빠른 적',armored:'갑옷 입은 적',flying:'하늘을 나는 적',hidden:'숨은 적',tank:'튼튼한 정예·보스'};
export const THREAT_ICONS={swarm:'ant',fast:'rush',armored:'armor',flying:'air',hidden:'mound',tank:'elite'};
// D1 calls the fast archetype "runner"; the data keeps "fast". Accept both spellings.
const alias=tag=>tag==='runner'?'fast':tag;
const SUPPORT_NAMES={slow:'느리게 해요'};
// The data table wins. This copy of §20.1 / D1 keeps cards readable while the data catches up.
const FALLBACK={
  sling:{strong:['fast','flying','tank'],weak:['armored','swarm']},
  cannon:{strong:['swarm','armored'],weak:['fast','flying','hidden']},
  fountain:{strong:['fast'],weak:['tank'],support:'느리게'},
  trap:{strong:['hidden','fast'],weak:['swarm','flying']},
  hive:{strong:['armored','flying'],weak:['swarm']},
  shroom:{strong:['swarm','armored','fast'],weak:['tank','flying']},
  mirror:{strong:['tank','flying'],weak:['swarm']},
  tree:{strong:[],weak:[],support:'도토리 수확'},
};
// Branches that change a family's matchups (D1: "sniper: armored not weak"; v2: ants resist every pinecone).
const BRANCH_FALLBACK={
  sniper:{strong:['tank','flying'],weak:['swarm']},
  rapid:{strong:['fast','flying'],weak:['armored','swarm']},
};
const known=list=>Array.isArray(list) ? [...new Set(list.map(alias).filter(tag=>THREATS.includes(tag)))] : null;
function branchData(family,branchId) {
  if(!branchId) return null;
  return Object.values(TOWERS[family]?.branches || {}).find(b=>b.id===branchId) || null;
}
export function roles(family,source,branchId=source?.branchId) {
  const f=TOWERS[family],fallback=FALLBACK[family] || {strong:[],weak:[]};
  const b=branchData(family,branchId),bf=BRANCH_FALLBACK[branchId];
  return {
    strong:known(source?.strong) ?? known(b?.strong) ?? (bf && !known(f?.strong) ? bf.strong : null) ?? known(f?.strong) ?? fallback.strong,
    weak:known(source?.weak) ?? known(b?.weak) ?? (bf && !known(f?.weak) ? bf.weak : null) ?? known(f?.weak) ?? fallback.weak,
    support:SUPPORT_NAMES[b?.support ?? f?.support] || fallback.support || '',
  };
}
export const threatList=tags=>tags.map(tag=>THREAT_NAMES[tag]).join('·');
// Role chips read as sentences: "떼·갑옷에 강해요" / "빠른 적·하늘에 약해요".
export const strongLine=tags=>threatList(tags)+'에 강해요';
export const weakLine=tags=>threatList(tags)+'에 약해요';
// Unlocked families that are strong against a threat, in tray order.
export function countersFor(threat,unlocked) {
  return TOWER_ORDER.filter(f=>unlocked.includes(f) && roles(f).strong.includes(threat));
}
// Stable per-species archetypes (D1): champions add `tank` through the preview.
export function enemyThreats(id) {
  const e=ENEMIES[id];
  if(!e) return [];
  const t=e.traits || [];
  const out=[];
  if(t.includes('swarm')) out.push('swarm');
  if(!e.boss && (t.includes('fast') || t.includes('rolling'))) out.push('fast');
  if(t.includes('armored') || e.armor>0) out.push('armored');
  // A caterpillar's butterflies take to the air on its route.
  if(t.includes('flying') || id==='caterpillar') out.push('flying');
  if(t.includes('hidden')) out.push('hidden');
  if(e.boss) out.push('tank');
  return out;
}
export function previewThreats(wave) {
  const found=new Set();
  for(const route of wave?.preview || []) {
    // The sim's shared threatsOf() tags win when the preview carries them (D10).
    const tagged=known(route.threats) ?? known(route.tags);
    if(tagged) {for(const tag of tagged) found.add(tag);}
    else {
      const traits=route.traits || [];
      if(route.air || traits.includes('flying')) found.add('flying');
      if(traits.includes('swarm')) found.add('swarm');
      if(traits.includes('fast') || traits.includes('runner') || traits.includes('rolling')) found.add('fast');
      if(traits.includes('armored')) found.add('armored');
      if(traits.includes('hidden')) found.add('hidden');
      if(traits.includes('tank') || traits.includes('boss') || traits.includes('elite')) found.add('tank');
      for(const id of route.enemies || []) for(const tag of enemyThreats(id)) found.add(tag);
    }
    if(route.champions || route.elite || route.elites) found.add('tank');
  }
  if(wave?.nextMod==='swarm') found.add('swarm');
  return THREATS.filter(tag=>found.has(tag));
}
export function threatExamples(threat) {
  const names=[];
  for(const [id,e] of Object.entries(ENEMIES)) if(!e.boss && !e.traits.includes('event') && enemyThreats(id).includes(threat)) names.push(e.name);
  if(threat==='armored') names.push('대왕 풍뎅이','대왕 곰');
  if(threat==='tank') names.push('왕관 쓴 정예','보스');
  return names;
}

const attacking=o=>o.kind ? o.kind==='attack' : o.family!=='tree' && o.family!=='fountain';
// The "추천" ribbon. The first defender is the cheapest attacking tower that reaches the lane (the
// chapter 1 lesson's sling), not the splash answer to the next wave. After that, the ribbon follows
// the next wave's threats that no built tower answers yet, so it teaches building wide for roles.
export function recommendedBuild(options,s) {
  const usable=options.filter(o=>!o.locked && !o.limitReached && o.covers!==false);
  const defenders=s.towers.filter(t=>t.type!=='tree' && t.type!=='fountain');
  if(!defenders.length) {
    const first=usable.filter(o=>attacking(o) && o.affordable).sort((a,b)=>a.cost-b.cost)[0];
    if(first) return first.family;
  }
  // v2.1: a card that answers a threat nobody answers yet on a road it reaches from this pad (sim: answers)
  // takes the ribbon. The marker and the todo line send the player here for that threat; the ribbon used to
  // weigh the whole village instead, and a newcomer answered "떼로 와요" on the west road with three hives.
  const urgent={hidden:8,flying:4,swarm:4,fast:4,armored:2};
  const weight=o=>(o.answers ?? []).reduce((sum,trait)=>sum+(urgent[trait] ?? 0),0);
  const answer=usable.filter(o=>weight(o)>0).sort((a,b)=>weight(b)-weight(a) || Number(b.affordable)-Number(a.affordable) || a.cost-b.cost)[0];
  if(answer) return answer.family;
  const threats=previewThreats(s.wave);
  const covered=new Set(s.towers.flatMap(t=>roles(t.type,null,t.level>=4 ? t.branchId : null).strong));
  // v2.1: the next wave's moles count only for a card that reaches their road from this pad (a leaf trap card on a
  // north pad took the ribbon while the moles walked in from the east).
  const moleRoads=new Set((s.wave?.preview || []).filter(row=>previewThreats({preview:[row]}).includes('hidden')).map(row=>row.pathId));
  const nearMoles=o=>!Array.isArray(o.lanes) || o.lanes.some(id=>moleRoads.has(id));
  let best=null,bestScore=-Infinity;
  for(const o of usable) {
    const r=roles(o.family,o);
    // fit (sim): how this family answers the threats still coming on the lanes this plot reaches,
    // after the towers that already answer them there. The next wave adds a nudge.
    let score=Number(o.affordable)*2 + Number(attacking(o)) + 8*(Number.isFinite(o.fit) ? o.fit : 0);
    for(const threat of threats) {
      if(threat==='hidden' && !nearMoles(o)) continue;
      const open=!covered.has(threat);
      if(r.strong.includes(threat)) score+=(open ? 3 : 0.5)*(threat==='hidden' && open ? 2 : 1);
      if(r.weak.includes(threat)) score-=open ? 1 : 0.25;
    }
    if(score>bestScore) {best=o;bestScore=score;}
  }
  return best?.family;
}
