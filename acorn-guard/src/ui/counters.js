import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES,TRANSFORMS} from '../data/enemies.js';
import {el} from './dom.js';

// Threat tags of the v1.2 role table (CONTRACT §20.1 with §20.D D1; data ROLE_TAGS), in display order.
export const THREATS=['swarm','fast','armored','flying','hidden','tank'];
export const THREAT_NAMES={swarm:'떼',fast:'빠른 적',armored:'갑옷',flying:'나는 적',hidden:'숨은 적',tank:'정예·보스'};
export const THREAT_LONG={swarm:'떼로 오는 적',fast:'빠른 적',armored:'갑옷 입은 적',flying:'하늘을 나는 적',hidden:'숨은 적',tank:'튼튼한 정예·보스'};
export const THREAT_ICONS={swarm:'ant',fast:'rush',armored:'armor',flying:'air',hidden:'mound',tank:'elite'};
// D1 calls the fast archetype "runner"; the data keeps "fast". Accept both spellings.
const alias=tag=>tag==='runner'?'fast':tag;
// 3.4.0: the scarecrow's support role, 'guard', takes a leader's stop in place of the towers beside it.
const SUPPORT_NAMES={slow:'느리게 해요',guard:'대신 맞아요'};
// The data table wins. This copy of §20.1 / D1 keeps cards readable while the data catches up.
const FALLBACK={
  sling:{strong:['fast','flying','tank'],weak:['armored','swarm']},
  cannon:{strong:['swarm','armored'],weak:['fast','flying','hidden']},
  fountain:{strong:['fast'],weak:['tank'],support:'느리게'},
  trap:{strong:['hidden','fast'],weak:['swarm','flying']},
  hive:{strong:['armored','flying'],weak:['swarm']},
  shroom:{strong:['swarm','armored','fast'],weak:['tank','flying']},
  mirror:{strong:['tank','flying'],weak:['swarm']},
  dandelion:{strong:['flying'],weak:['armored','tank']},
  scarecrow:{strong:['tank'],weak:['swarm','hidden'],support:'대신 맞아요'},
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
const threatList=tags=>tags.map(tag=>THREAT_NAMES[tag]).join('·');
// Role chips read as sentences: "떼·갑옷에 강해요" / "빠른 적·하늘에 약해요".
export const strongLine=tags=>threatList(tags)+'에 강해요';
export const weakLine=tags=>threatList(tags)+'에 약해요';
// The chips of a tower's matchups, ready to append: strong against, weak against and, with `support`, its support role.
export function roleSpans(r,support=false) {
  const chips=[];
  if(r.strong.length) chips.push(el('span','good',strongLine(r.strong)));
  if(r.weak.length) chips.push(el('span','weak',weakLine(r.weak)));
  if(support && r.support) chips.push(el('span','support',r.support));
  return chips;
}
// Unlocked families that are strong against a threat, in tray order.
export function countersFor(threat,unlocked) {
  return TOWER_ORDER.filter(f=>unlocked.includes(f) && roles(f).strong.includes(threat));
}
// Stable per-species archetypes (D1): champions add `tank` through the preview.
function enemyThreats(id) {
  const e=ENEMIES[id];
  if(!e) return [];
  const t=e.traits || [];
  const out=[];
  if(t.includes('swarm')) out.push('swarm');
  if(!e.boss && (t.includes('fast') || t.includes('rolling'))) out.push('fast');
  if(t.includes('armored') || e.armor>0) out.push('armored');
  // A caterpillar's butterflies take to the air on its route.
  if(t.includes('flying') || ENEMIES[TRANSFORMS[id]]?.traits.includes('flying')) out.push('flying');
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
  // 3.7.0: the endless forest's own natives (`spring` rows) are not story examples.
  for(const [id,e] of Object.entries(ENEMIES)) if(!e.boss && !e.spring && !e.wild && !e.traits.includes('event') && enemyThreats(id).includes(threat)) names.push(e.name);
  if(threat==='armored') names.push('대왕 풍뎅이','대왕 곰');
  if(threat==='tank') names.push('왕관 쓴 정예','보스');
  return names;
}

export { recommendedBuild } from '../sim/towers.js';
