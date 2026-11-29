import { ROAD_ID } from './map.js';

const tour = { paths:[ROAD_ID], seconds:5 };
export const HERO_SKILLS = {
  honey: { name:'꿀단지', tip:'꿀을 뿌려 무리를 늦춰요' },
  rally: { name:'응원 나팔', tip:'모든 초소가 잠깐 빨라져요' },
  ult: { name:'솔방울 폭격', tip:'힘이 차면 솔방울을 퍼부어요' },
  logRoll: { name:'통나무 굴리기', tip:'길 옆에서 통나무를 굴려 무리를 밀어내요' },
};
const allSkills=Object.freeze(Object.keys(HERO_SKILLS));
export const CHAPTERS = [
  {
    id: 1, name: '도토리 곳간', skills: ['honey'],
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 숲길에 첫 초소를 세워요!',
    clear: '마지막 도토리까지 잘 지켰어요. 마을 친구들이 다음 굽이의 울타리를 열어 줘요.',
    unlock: ['sling', 'cannon', 'tree'], newPaths: [ROAD_ID], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 8, startMoney: 720,
    tour,
  },
  {
    id: 2, name: '다람쥐 마을', skills: ['honey','rally'],
    intro: '숲길이 다람쥐 마을까지 열렸어요. 흙더미가 들썩여요. 반딧불 등을 켜서 땅속 친구들을 찾아요.',
    clear: '흙더미가 잠잠해졌어요. 개울 건너 친구들이 다리를 내려 줘요.',
    unlock: ['lantern', 'fountain'], newPaths: [], newEnemies: ['mole', 'snail', 'raccoon'],
    boss: 'moleking', buildTime: 25, countdown: 8, gift: 950,
    tour,
  },
  {
    id: 3, name: '개울 건너', skills: ['honey','rally','ult'],
    intro: '숲길이 개울 다리 너머까지 열렸어요. 벌집을 세워 다리와 하늘을 함께 지켜요.',
    clear: '까마귀가 개울에 도토리를 우수수 놓고 갔어요. 버섯 숲에도 소식이 닿았어요.',
    unlock: ['hive'], newPaths: [], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    boss: 'crowking', buildTime: 25, countdown: 7, gift: 200,
    tour,
  },
  {
    id: 4, name: '버섯 숲', skills: allSkills,
    intro: '숲길이 커다란 버섯 사이로 한 굽이 더 이어져요. 굽잇길에 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 바람 끝에 눈 냄새가 나요.',
    unlock: ['shroom'], newPaths: [], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', buildTime: 25, countdown: 7, gift: 250,
    tour,
  },
  {
    id: 5, name: '첫눈 오는 날', skills: allSkills,
    intro: '숲길이 첫눈 덮인 언덕까지 열렸어요. 마지막 굽이의 굴 앞에 커다란 발자국이 보여요.',
    clear: '첫눈이 곳간 지붕에 소복이 쌓였어요. 이제 도토리를 나눌 시간이에요.',
    unlock: ['mirror'], newPaths: [], newEnemies: [],
    boss: 'bear', buildTime: 25, countdown: 7, gift: 350,
    tour,
  },
];

export function chapterSkills({chapter,mode}, chapters=CHAPTERS) {
  return mode==='endless' ? allSkills : chapters[chapter-1]?.skills ?? CHAPTERS[chapter-1]?.skills ?? allSkills;
}
export function newChapterSkills(chapter) {
  const previous=CHAPTERS[chapter-2]?.skills ?? [];
  return CHAPTERS[chapter-1].skills.filter(id=>!previous.includes(id));
}
