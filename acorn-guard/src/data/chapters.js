// tour: the intro camera sweep (view) — each listed lane from its burrow along the road to the
// barn within `seconds`, before control starts. Chapter 1 sweeps the north lane.
const tour = (paths, seconds = 5) => ({ paths, seconds });
export const CHAPTERS = [
  {
    id: 1, name: '도토리 곳간',
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 북쪽 길에 첫 초소를 세워요!',
    clear: '마지막 도토리까지 잘 지켰어요. 동쪽 마을에서 문을 열어 줘요.',
    unlock: ['sling', 'cannon', 'tree'], newPaths: ['N'], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 12, startMoney: 720,
    tour: tour(['N']),
  },
  {
    id: 2, name: '다람쥐 마을',
    intro: '동쪽 오솔길에 흙더미가 들썩여요. 반딧불 등을 켜서 땅속 친구들을 찾아요.',
    clear: '흙더미가 잠잠해졌어요. 개울 건너 친구들이 다리를 내려 줘요.',
    unlock: ['lantern', 'fountain'], newPaths: ['E'], newEnemies: ['mole', 'snail', 'raccoon'],
    boss: 'moleking', buildTime: 25, countdown: 12, gift: 1200,
    tour: tour(['E']),
  },
  {
    id: 3, name: '개울 건너',
    intro: '개울 위로 새 그림자가 스쳐요. 벌집을 세워 다리와 하늘을 함께 지켜요.',
    clear: '까마귀가 개울에 도토리를 우수수 놓고 갔어요. 남쪽 버섯 숲에도 소식이 닿았어요.',
    unlock: ['hive'], newPaths: ['W', 'A1'], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    boss: 'crowking', buildTime: 25, countdown: 10, gift: 200,
    tour: tour(['W', 'A1']),
  },
  {
    id: 4, name: '버섯 숲',
    intro: '남쪽 숲에 커다란 버섯이 우산처럼 폈어요. 굽잇길에 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 바람 끝에 눈 냄새가 나요.',
    unlock: ['shroom'], newPaths: ['S'], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', buildTime: 25, countdown: 10, gift: 250,
    tour: tour(['S']),
  },
  {
    id: 5, name: '첫눈 오는 날',
    intro: '축제 등을 켜자 눈발 사이로 커다란 발자국이 보여요. 네 갈래 길과 두 하늘길을 지켜요.',
    clear: '첫눈이 곳간 지붕에 소복이 쌓였어요. 이제 도토리를 나눌 시간이에요.',
    unlock: ['mirror'], newPaths: ['A2'], newEnemies: [],
    boss: 'bear', buildTime: 25, countdown: 10, gift: 350,
    tour: tour(['A2']),
  },
];
