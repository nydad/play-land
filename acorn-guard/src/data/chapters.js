// tour: the intro camera sweep (view) — each listed lane from its burrow along the road to the
// barn within `seconds`, before control starts. Chapter 1 sweeps the north lane.
const tour = (paths, seconds = 5) => ({ paths, seconds });
export const CHAPTERS = [
  {
    id: 1, name: '도토리 곳간',
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 북쪽 길의 빈 터 옆에서 카드를 눌러 첫 초소를 지어요.',
    clear: '마지막 도토리까지 잘 지켰어요. 동쪽 마을에서 문을 열어 줘요.',
    unlock: ['sling', 'cannon'], newPaths: ['N'], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 6, startMoney: 720,
    tour: tour(['N']),
  },
  {
    id: 2, name: '다람쥐 마을',
    intro: '동쪽 오솔길에 흙더미가 들썩여요. 길에 낙엽 덫을 깔면 두더지가 퐁 튀어나와요.',
    clear: '흙더미가 잠잠해졌어요. 서쪽 숲길도 이제 열려요.',
    unlock: ['trap', 'fountain'], newPaths: ['E'], newEnemies: ['mole', 'snail', 'raccoon'],
    barnBites: { mole: 2 }, boss: 'moleking', gift: 950,
    tour: tour(['E']),
  },
  {
    id: 3, name: '서쪽 굽잇길',
    intro: '서쪽 굴에서 까마귀가 날아와요. 길이 만나는 곳에 벌집을 세워요.',
    clear: '까마귀가 숲길에 도토리를 우수수 떨어뜨렸어요. 남쪽 버섯 숲에도 소식이 닿았어요.',
    unlock: ['hive'], newPaths: ['W'], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    // The first sky road puts more of its barn damage on the flock a sling can intercept.
    barnBites: { crow: 3.5, crowking: 30 },
    boss: 'crowking', gift: 200,
    tour: tour(['W']),
  },
  {
    id: 4, name: '버섯 숲',
    intro: '남쪽 숲에 커다란 버섯이 우산처럼 폈어요. 굽잇길에 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 풀잎 끝에 서리가 내려요.',
    unlock: ['shroom'], newPaths: ['S'], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', gift: 250,
    tour: tour(['S']),
  },
  {
    id: 5, weather: 'snow', name: '서리 내린 들길',
    intro: '풀잎에 서리가 앉았어요. 멧돼지 발자국 옆으로 두더지 굴이 길게 이어져요.',
    clear: '두 대장이 물러갔어요. 마을 친구들이 숲길에 등을 걸어요.',
    unlock: ['mirror'], newPaths: [], newEnemies: ['glider'],
    bosses: ['boar','moleking'], gift: 420,
  },
  {
    id: 6, weather: 'snow', name: '등불 켠 숲',
    intro: '등불 위로 커다란 날개 둘이 보여요. 까마귀 왕 뒤에 대왕 풍뎅이가 따라와요.',
    clear: '날갯소리가 잦아들었어요. 등불 아래로 눈송이가 내려와요.',
    unlock: [], newPaths: [], newEnemies: [],
    bosses: ['crowking','kingbeetle'], gift: 500,
  },
  {
    id: 7, weather: 'snow', name: '눈 덮인 오솔길',
    intro: '밤새 눈이 쌓였어요. 세 대장이 저마다 다른 길로 곳간을 찾아와요.',
    clear: '눈길이 다시 조용해졌어요. 곳간 앞에는 커다란 곰 발자국이 남았어요.',
    unlock: [], newPaths: [], newEnemies: [],
    bosses: ['boar','moleking','crowking'], gift: 580,
  },
  {
    id: 8, weather: 'snow', name: '겨울 곳간',
    intro: '북쪽 눈밭에서 곰이 몸을 일으켜요. 따뜻한 겨울을 보낼 마지막 도토리를 지켜요.',
    clear: '곳간 문을 활짝 열어요. 다 같이 나눠 먹을 도토리가 넉넉해요!',
    unlock: [], newPaths: [], newEnemies: [],
    boss: 'bear', gift: 650,
  },
].map(({gift,...ch}) => ({
  buildTime: 6, countdown: 5, tour: tour(['N','E','W','S']), bosses: ch.bosses ?? [ch.boss], ...ch,
  boss: ch.bosses?.[0] ?? ch.boss,
  // Keep the gift after the boss in serialized chapters.
  ...(gift === undefined ? {} : {gift}),
}));
