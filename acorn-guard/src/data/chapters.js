// tour: the intro camera sweep (view) — each listed lane from its burrow along the road to the
// barn within `seconds`, before control starts. Chapter 1 sweeps the north lane.
import { ENEMIES } from './enemies.js';
import { AUTHORED_STAGES, STORY_STAGES, LATE, setOf, isFinal } from './late.js';
import { STAGE_OMEN, STAGE_TWIST } from './omens.js';
const tour = (paths, seconds = 5) => ({ paths, seconds });
const authored = [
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
    intro: '북쪽 눈밭에서 곰이 몸을 일으켜요. 곰이 곳간에 닿기 전에 막아요.',
    clear: '곰이 도토리를 한 알 먹고 눈 속으로 물러가요. 겨울은 이제부터가 진짜예요.',
    unlock: [], newPaths: [], newEnemies: ['soldierAnt'],
    boss: 'bear', gift: LATE.giftBase,
  },
];

// Stages 9-20 come from one rule (late.js). The names pair a winter word with a place (4 × 3 = 12 stages); the intro and
// clear lines rotate through four and five wordings (so a repeated leader set rarely repeats its words) and name the leaders. The last stage ends the run: the bear's
// words and the festival are the old stage 8 ones.
const WINTER = ['눈보라 치는', '얼어붙은', '은빛', '깊은 눈 속의'];
const PLACES = ['숲길', '언덕', '곳간'];
const batchim = word => (word.charCodeAt(word.length - 1) - 0xAC00) % 28 !== 0;
const pair = (word, withFinal, without) => word + (batchim(word) ? withFinal : without);
function leaders(ids) {
  const names = ids.map(id => ENEMIES[id].name);
  return names.length === 2 ? pair(names[0], '과 ', '와 ') + names[1] : names.join(', ');
}
const INTRO = [
  who => `${pair(who, '이', '가')} 더 단단해져서 다시 와요. 눈은 아직 그치지 않았어요.`,
  who => `눈이 더 깊이 쌓였어요. ${pair(who, '이', '가')} 한층 튼튼한 친구들을 데리고 와요.`,
  who => `바람이 매서워요. ${pair(who, '이', '가')} 이번에는 더 세게 몰려와요.`,
  who => `밤새 눈이 쌓여 길이 하얗게 덮였어요. ${pair(who, '이', '가')} 다시 곳간을 노려요.`,
];
const CLEAR = [
  '곳간을 잘 지켰어요. 눈 속에서 또 발소리가 들려요.',
  '이번 무리도 돌려보냈어요. 다음 스테이지는 한결 더 추워요.',
  '곳간 지붕에 눈이 소복해요. 그래도 아직 끝이 아니에요.',
  '눈보라가 잠깐 잦아들어요. 곳간 앞에 도토리 향이 퍼져요.',
  '친구들이 서로 어깨를 두드려요. 겨울은 아직 길어요.',
];
// v3.1.7: the stage where a new leader first comes says so in its own words (the other late stages rotate INTRO).
const FIRST_INTRO = {
  9: '개미 떼가 땅을 덮어요. 왕관 쓴 개미왕이 전투개미를 거느리고 멧돼지 대장과 함께 곳간을 노려요.',
  10: '밤하늘에 커다란 눈 두 개가 번쩍여요. 수리부엉이가 어둠을 드리우고 대왕 풍뎅이가 뒤따라와요.',
  11: '눈 위에 서리 자국이 번져요. 서리 여우가 앞서 가고 두더지 왕과 까마귀 왕이 따라와요.',
  12: '가시 왕관을 쓴 고슴도치 대왕이 굴러와요. 개미왕이 뒤를 따라 곳간으로 와요.',
};
function lateStage(id) {
  const set = authored[setOf(id) - 1], k = id - AUTHORED_STAGES - 1;
  const bosses = LATE.leaders[id] ?? set.bosses ?? [set.boss];
  // 3.1.8 omen: the stage's 겨울 징조 (data/omens.js), one authored rule that changes how the stage plays. 3.2.0 twist: the rule that joins
  // it at wave TWIST.wave (눈보라, after a longer breather).
  const base = { id, weather: 'snow', unlock: [], newPaths: [], newEnemies: [], bosses, omen: STAGE_OMEN[id], twist: STAGE_TWIST[id],
    gift: LATE.giftBase + LATE.giftStep * (id - AUTHORED_STAGES) };
  if (isFinal(id)) return { ...base, name: '겨울잠 전날 밤',
    intro: '대왕 곰이 겨울잠을 앞두고 마지막으로 찾아와요. 따뜻한 겨울을 보낼 마지막 도토리를 지켜요.',
    clear: '곳간 문을 활짝 열어요. 다 같이 나눠 먹을 도토리가 넉넉해요!' };
  return { ...base, name: WINTER[k % WINTER.length] + ' ' + PLACES[k % PLACES.length],
    intro: FIRST_INTRO[id] ?? INTRO[k % INTRO.length](leaders(bosses)), clear: CLEAR[k % CLEAR.length] };
}
export const CHAPTERS = [...authored, ...Array.from({ length: STORY_STAGES - AUTHORED_STAGES }, (_, i) => lateStage(AUTHORED_STAGES + 1 + i))].map(({gift,...ch}) => ({
  buildTime: 6, countdown: 5, tour: tour(['N','E','W','S']), bosses: ch.bosses ?? [ch.boss], ...ch,
  boss: ch.bosses?.[0] ?? ch.boss,
  // Keep the gift after the boss in serialized chapters.
  ...(gift === undefined ? {} : {gift}),
}));
