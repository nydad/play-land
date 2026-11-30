import {TOWERS,TOWER_ORDER,ROLE_TAGS} from '../data/towers.js';
import {threatsOf} from '../sim/roles.js';
import {ENEMIES} from '../data/enemies.js';

// Threat tags of the v1.2 role table (CONTRACT §20.1 with §20.D D1; data ROLE_TAGS), in display order.
export const THREATS=ROLE_TAGS;
export const THREAT_NAMES={swarm:'떼',fast:'빠른 적',armored:'갑옷',flying:'나는 적',hidden:'숨은 적',rolling:'구르는 적',healer:'치료하는 적',tank:'정예·보스'};
export const THREAT_LONG={swarm:'떼로 오는 적',fast:'빠른 적',armored:'갑옷 입은 적',flying:'하늘을 나는 적',hidden:'숨은 적',rolling:'구르는 적',healer:'치료하는 적',tank:'튼튼한 정예·보스'};
export const THREAT_ICONS={swarm:'ant',fast:'rush',armored:'armor',flying:'air',hidden:'mound',rolling:'hedgehog',healer:'ladybug',tank:'elite'};
// D1 calls the fast archetype "runner"; the data keeps "fast". Accept both spellings.
const alias=tag=>tag==='runner'?'fast':tag;
const SUPPORT_NAMES={slow:'느리게 해요'};
const known=list=>Array.isArray(list) ? [...new Set(list.map(alias).filter(tag=>THREATS.includes(tag)))] : null;
function branchData(family,branchId) {
  if(!branchId) return null;
  return Object.values(TOWERS[family]?.branches || {}).find(b=>b.id===branchId) || null;
}
export function roles(family,source,branchId=source?.branchId) {
  const f=TOWERS[family];
  const b=branchData(family,branchId);
  return {
    strong:known(source?.strong) ?? known(b?.strong) ?? known(f?.strong) ?? [],
    weak:known(source?.weak) ?? known(b?.weak) ?? known(f?.weak) ?? [],
    support:SUPPORT_NAMES[b?.support ?? f?.support] || '',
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
  return threatsOf(id);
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
      if(traits.includes('fast') || traits.includes('runner')) found.add('fast');
      if(traits.includes('armored')) found.add('armored');
      for(const tag of ['hidden','rolling','healer']) if(traits.includes(tag)) found.add(tag);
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

export { recommendedBuild } from '../sim/towers.js';
