// 5.1.0 비법의 여섯 갈래 (docs/V5-GROWTH.md §7.7). 그림(view/v5-grow.js)과 소리(audio/v5.js)가 같은 갈래를 쓴다.
//   burst 터진다  steam 김이 솟는다  shards 깨진다  honey 꿀이 남는다  fire 탄다  light 빛이 이음을 달린다
const GROUPS = {
  burst: ['popsack', 'birdfall', 'static', 'spores'],
  steam: ['steam'],
  shards: ['shatter'],
  honey: ['sticky', 'twopots', 'trapjam'],
  fire: ['boil', 'afterglow', 'fuel', 'backroll'],
  light: ['relay', 'momentum', 'throw', 'lone', 'markshare'],
};
export const SECRET_GROUP = Object.freeze(Object.fromEntries(Object.entries(GROUPS).flatMap(([group, ids]) => ids.map(id => [id, group]))));
export const secretGroup = id => SECRET_GROUP[id] ?? 'burst';
