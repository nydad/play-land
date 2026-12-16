import {records} from './share.js';
// 3.1.3: what the toast says at each hero evolution (hero stage 1 to 6 = hero levels 5, 10, 15, 20, 25 and 29, art/hero.js; 3.2.0 added the last
// two). The look is art only; the gain beside it is the controller evolution the level already brings.
export const HERO_LOOKS=[null,
  {line:'대장이 훈장을 받았어요',name:'훈장'},
  {line:'대장이 갑옷을 입었어요',name:'갑옷'},
  {line:'망토가 생겼어요',name:'망토'},
  {line:'숲의 왕이 되었어요',name:'숲의 왕'},
  {line:'겨울 털망토를 둘렀어요',name:'겨울 털망토'},
  {line:'황금 도토리 왕관을 썼어요',name:'황금 도토리 왕관'}];
// 3.8.0 봄숲: in a 2부 run the L25 cloak is told without the winter (M2-build §3.c.2; reached in M3). The look itself is the same.
export const SPRING_LOOKS=Object.freeze({5:Object.freeze({line:'포근한 망토를 둘렀어요',name:'포근한 망토'})});
// [title, description] for the stage just reached, or null for a stage with no new look. `gain` is the level-up line; `campaign` is
// campaignOf(s) ('spring' in 2부).
export function evolveNotice(stage,level,gain,campaign=null) {
  const look=(campaign==='spring' && SPRING_LOOKS[stage]) || HERO_LOOKS[stage];
  if(!look) return null;
  return [look.line,'대장 Lv.'+level+' · '+gain];
}
// 3.2.0 the result screen of a late stage says in one line what the stage gave: the winter supply's card (the first card picked in the
// stage, which is the supply's) and the newest look the hero got in it. `picks` are the stage's picked card ids, `names` maps id to name,
// `hero` is {from,to} (the hero stage at the opening and at the clear, the chapterClear event). '' when it gave nothing to say.
export function stageGain({late,picks=[],names,hero}) {
  if(!late) return '';
  const parts=[];
  const supply=picks[0];
  if(supply) parts.push('겨울 보급 「'+(names.get(supply)??'도토리 주머니')+'」');
  if(hero && hero.to>hero.from && HERO_LOOKS[hero.to]) parts.push('대장의 새 모습 「'+HERO_LOOKS[hero.to].name+'」');
  return parts.join(' · ');
}
// 3.7.0 the hero's gear (data/gear.js; the sim's gearGain event, once a run, and on a load past its wave): the joint the art shows it on
// (art/hero.js) and its toast. gearNotice: [title, line], or null for an unknown id.
// 3.8.0 봄숲: the water boots (two joints, one per foot). gearBoth: the one line for a load that brings more than one unseen piece at once.
export const GEAR_LOOKS=Object.freeze({feather:Object.freeze({joint:'featherPad',name:'깃털 어깨받이',toast:'깃털 어깨받이를 달았어요! · 꿀 위를 나는 동물이 잠깐 떨어져요'}),
  boots:Object.freeze({joint:'bootL',name:'물장화',toast:'물장화를 신었어요! · 꿀 웅덩이에 든 친구가 젖어요'}),
  // 3.9.0 꽃밭: the basket on the left hip (art/hero.js basket).
  basket:Object.freeze({joint:'basket',name:'꽃 바구니',toast:'꽃 바구니를 멨어요! · 꿀 웅덩이에 꽃이 피어요'}),
  // 4.0.0 풍차 언덕: the pinwheel at the back (art/hero.js pinwheel).
  pinwheel:Object.freeze({joint:'pinwheel',name:'바람개비',toast:'바람개비를 꽂았어요! · 수비대장이 더 빨리 달려요'})});
export const gearNotice=id=>GEAR_LOOKS[id] ? GEAR_LOOKS[id].toast.split(' · ') : null;
export const gearBoth=ids=>['수비대장 장비',ids.map(id=>GEAR_LOOKS[id].name).join(', ')];
// 3.8.0 봄숲: the gold acorn pin on the scarf (art/hero.js acornPin) for a player who finished 1부, fair or assisted: a 1부 row with a `total` in
// acorn-guard-records-v1 (share.js records; the same test as the title's veteran card). Read once a page load; false where storage is blocked.
let pinRead=null;
export const heroPin=(rows=null)=>{
  if(rows) return Object.values(rows).some(row=>row?.total!=null);
  return pinRead??=heroPin(records());
};
