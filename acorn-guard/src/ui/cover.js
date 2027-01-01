import {byRoad,road} from './briefing.js';

// 6.0.0 the roads a site covers, in compass order, for its label and the build sheet: '북·동'. cover: sim.siteCover(plotId) ({roads:[{pathId,length}]},
// longest first). A road it only grazes (under LEAST metres, or under a fifth of its best) is left out; '' when it covers none, null when unknown.
const LEAST=3;
export function coverWord(cover) {
  if(!cover) return null;
  const best=cover.roads[0]?.length ?? 0,near=cover.roads.filter(r=>r.length>=LEAST && r.length>=best*0.2).map(r=>r.pathId);
  return [...new Set(near.sort(byRoad).map(id=>road(id).short))].join('·');
}
