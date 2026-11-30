// tour: the intro camera sweep (view) — each listed lane from its burrow along the road to the
// barn within `seconds`, before control starts. Chapter 1 sweeps the north lane.
const tour = (paths, seconds = 5) => ({ paths, seconds });
export const CHAPTERS = [
  {
    id: 1, name: '도토리 곳간',
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 북쪽 길에 첫 초소를 세워요!',
    clear: '마지막 도토리까지 잘 지켰어요. 동쪽 마을에서 문을 열어 줘요.',
    unlock: ['sling', 'cannon', 'tree'], newPaths: ['N'], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 8, startMoney: 720,
    tour: tour(['N']),
  },
  {
    id: 2, name: '다람쥐 마을',
    intro: '동쪽 오솔길에 흙더미가 들썩여요. 길에 낙엽 덫을 깔면 두더지가 퐁 튀어나와요.',
    clear: '흙더미가 잠잠해졌어요. 서쪽 숲길도 이제 열려요.',
    unlock: ['trap', 'fountain'], newPaths: ['E'], newEnemies: ['mole', 'snail', 'raccoon'],
    boss: 'moleking', buildTime: 25, countdown: 8, gift: 950,
    tour: tour(['E']),
  },
  {
    id: 3, name: '서쪽 굽잇길',
    intro: '서쪽 굴에서 까마귀가 날아와요. 길이 만나는 곳에 벌집을 세워요.',
    clear: '까마귀가 숲길에 도토리를 우수수 떨어뜨렸어요. 남쪽 버섯 숲에도 소식이 닿았어요.',
    unlock: ['hive'], newPaths: ['W'], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    boss: 'crowking', buildTime: 25, countdown: 7, gift: 200,
    tour: tour(['W']),
  },
  {
    id: 4, name: '버섯 숲',
    intro: '남쪽 숲에 커다란 버섯이 우산처럼 폈어요. 굽잇길에 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 바람 끝에 눈 냄새가 나요.',
    unlock: ['shroom'], newPaths: ['S'], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', buildTime: 25, countdown: 7, gift: 250,
    tour: tour(['S']),
  },
  {
    id: 5, name: '첫눈 오는 날',
    intro: '축제 등을 켜자 눈발 사이로 커다란 발자국이 보여요. 네 갈래 길을 모두 지켜요.',
    clear: '첫눈이 곳간 지붕에 소복이 쌓였어요. 이제 도토리를 나눌 시간이에요.',
    unlock: ['mirror'], newPaths: [], newEnemies: [],
    boss: 'bear', buildTime: 25, countdown: 7, gift: 350,
    tour: tour(['N', 'E', 'W', 'S'], 6),
  },
];
