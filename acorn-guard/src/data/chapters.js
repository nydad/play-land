import { ROADS } from './map.js';

const [LEFT, RIGHT] = ROADS;
// The camera tour of a stage's intro: the road that opens with it, else the first road.
const tour = road => ({ paths:[road], seconds:5 });
export const HERO_SKILLS = {
  honey: { name:'꿀단지', tip:'꿀을 뿌려 무리를 늦춰요' },
  rally: { name:'응원 나팔', tip:'모든 초소가 잠깐 빨라져요' },
  ult: { name:'솔방울 폭격', tip:'힘이 차면 솔방울을 퍼부어요' },
  logRoll: { name:'통나무 굴리기', tip:'길 옆에서 통나무를 굴려 무리를 밀어내요' },
};
const allSkills=Object.freeze(Object.keys(HERO_SKILLS));
// v4: 8 stages of 6 waves on one compact map. The left burrow is open from the start, the right one opens
// at stage 3 (`newPaths`); after that only the animals change. `boss` is the first boss of the finale
// (stages 5-7 bring back two or three at once). Stage 1 starts with `startMoney`, the others add `gift`.
export const CHAPTERS = [
  {
    id: 1, name: '도토리 곳간', skills: ['honey'],
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 곳간 앞 숲길에 첫 초소를 세워요!',
    clear: '마지막 도토리까지 잘 지켰어요. 마을 친구들이 숲길 옆에 새 터를 닦아 줘요.',
    unlock: ['sling', 'cannon', 'tree'], newPaths: [LEFT], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 6, startMoney: 720,
    tour: tour(LEFT),
  },
  {
    id: 2, name: '들썩이는 흙더미', skills: ['honey','rally'],
    intro: '숲길 곳곳에서 흙더미가 들썩여요. 반딧불 등을 켜서 땅속 친구들을 찾아요.',
    clear: '흙더미가 잠잠해졌어요. 그런데 오른쪽 숲에서 부스럭 소리가 나요.',
    unlock: ['lantern', 'fountain'], newPaths: [], newEnemies: ['mole', 'snail', 'raccoon'],
    boss: 'moleking', buildTime: 25, countdown: 5, gift: 320,
    tour: tour(LEFT),
  },
  {
    id: 3, name: '두 갈래 숲길', skills: ['honey','rally','ult'],
    intro: '오른쪽 숲에도 굴이 생겼어요. 두 길은 곳간 앞에서 하나로 만나요. 벌집을 세워 하늘도 지켜요.',
    clear: '까마귀가 도토리를 우수수 놓고 갔어요. 숲길 가에 버섯이 돋기 시작해요.',
    unlock: ['hive'], newPaths: [RIGHT], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    boss: 'crowking', buildTime: 25, countdown: 5, gift: 450,
    tour: tour(RIGHT),
  },
  {
    id: 4, name: '버섯 숲', skills: ['honey','rally','ult'],
    intro: '숲길 가에 커다란 버섯이 돋았어요. 갑옷 입은 풍뎅이가 양쪽 굴에서 와요. 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 아침 바람이 제법 차가워졌어요.',
    unlock: ['shroom'], newPaths: [], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', buildTime: 25, countdown: 5, gift: 280,
    tour: tour(LEFT),
  },
  {
    id: 5, name: '첫서리', skills: allSkills,
    intro: '숲길에 첫서리가 내렸어요. 왕관 쓴 정예들이 앞장서 와요. 햇살 거울로 오래 비춰요.',
    clear: '멧돼지와 두더지 왕이 나란히 돌아갔어요. 해가 점점 짧아져요.',
    unlock: ['mirror'], newPaths: [], newEnemies: [],
    boss: 'boar', buildTime: 25, countdown: 5, gift: 300,
    tour: tour(LEFT),
  },
  {
    id: 6, name: '달 뜨는 밤', skills: allSkills,
    intro: '달이 뜬 밤에도 숲길이 북적여요. 까마귀 왕과 대왕 풍뎅이가 양쪽 굴에서 함께 와요.',
    clear: '밤하늘이 조용해졌어요. 바람 끝에 눈 냄새가 나요.',
    unlock: [], newPaths: [], newEnemies: [],
    boss: 'crowking', buildTime: 25, countdown: 5, gift: 330,
    tour: tour(LEFT),
  },
  {
    id: 7, name: '찬 바람 부는 날', skills: allSkills,
    intro: '찬 바람을 타고 대장 셋이 한꺼번에 와요. 두 길이 만나는 곳을 단단히 지켜요.',
    clear: '세 대장이 모두 숲으로 돌아갔어요. 굴 앞에 커다란 발자국이 찍혀 있어요.',
    unlock: [], newPaths: [], newEnemies: [],
    boss: 'boar', buildTime: 25, countdown: 5, gift: 360,
    tour: tour(LEFT),
  },
  {
    id: 8, name: '첫눈 오는 날', skills: allSkills,
    intro: '첫눈이 내려요. 커다란 발자국의 주인이 굴에서 나와요. 곳간 앞에서 끝까지 지켜요!',
    clear: '첫눈이 곳간 지붕에 소복이 쌓였어요. 이제 도토리를 나눌 시간이에요.',
    unlock: [], newPaths: [], newEnemies: [],
    boss: 'bear', buildTime: 25, countdown: 5, gift: 400,
    tour: tour(LEFT),
  },
];

export function chapterSkills({chapter,mode}, chapters=CHAPTERS) {
  return mode==='endless' ? allSkills : chapters[chapter-1]?.skills ?? CHAPTERS[chapter-1]?.skills ?? allSkills;
}
export function newChapterSkills(chapter) {
  const previous=CHAPTERS[chapter-2]?.skills ?? [];
  return CHAPTERS[chapter-1].skills.filter(id=>!previous.includes(id));
}
