// tour: the intro camera sweep (view) — each listed lane from its burrow along the road to the
// barn within `seconds`, before control starts. Chapter 1 sweeps the north lane.
import { ENEMIES } from './enemies.js';
import { AUTHORED_STAGES, STORY_STAGES, LATE, setOf, isFinal, actOf, actTitle } from './late.js';
import { STAGE_OMEN, STAGE_TWIST } from './omens.js';
import { debutIn } from './visitors.js';
import { batchim } from './units.js';
const tour = (paths, seconds = 5) => ({ paths, seconds });
// 3.4.0 모든 초소를 처음부터 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): stage 1 unlocks every family (written out, so this
// file needs no import of data/towers.js; a data test holds it equal to TOWER_ORDER) and stages 2-5 unlock nothing new. The sim still reads
// `unlock` (sim/waves.js chapter), so a test can keep limiting the families through CHAPTERS. `spotlight`: the families a stage's briefing
// puts first ('먼저 써 볼 초소'), the old unlock lists, so each stage keeps the teaching beat it had; the dandelion joins stage 3 (the crows'
// debut) and the scarecrow stage 5 (the first leader's roar). `starter` (stage 1): the families the
// 추천 ribbon and the stand-to-build pick rank first until the player has two towers (sim/towers.js recommendedBuild).
const authored = [
  {
    id: 1, name: '도토리 곳간',
    intro: '겨울이 오기 전, 다람쥐들이 곳간에 도토리를 모았어요. 북쪽 길의 빈 터 옆에서 카드를 눌러 첫 초소를 지어요. 모든 초소를 처음부터 지을 수 있어요. 새총이나 대포부터 세워 보세요.',
    clear: '마지막 도토리까지 잘 지켰어요. 동쪽 마을에서 문을 열어 줘요.',
    unlock: ['sling', 'cannon', 'trap', 'fountain', 'hive', 'shroom', 'mirror', 'dandelion', 'scarecrow'],
    spotlight: ['sling', 'cannon'], starter: ['sling', 'cannon'],
    newPaths: ['N'], newEnemies: ['mouse', 'weasel', 'ant'],
    boss: 'boar', buildTime: 0, countdown: 6, startMoney: 720,
    tour: tour(['N']),
  },
  {
    id: 2, name: '다람쥐 마을',
    intro: '동쪽 오솔길에 흙더미가 들썩여요. 길에 낙엽 덫을 깔면 두더지가 퐁 튀어나와요.',
    clear: '흙더미가 잠잠해졌어요. 서쪽 숲길도 이제 열려요.',
    unlock: [], spotlight: ['trap', 'fountain'], newPaths: ['E'], newEnemies: ['mole', 'snail', 'raccoon'],
    barnBites: { mole: 2 }, boss: 'moleking', gift: 950,
    tour: tour(['E']),
  },
  {
    id: 3, name: '서쪽 굽잇길',
    intro: '서쪽 굴에서 까마귀가 날아와요. 길이 만나는 곳에 벌집을 세워요.',
    clear: '까마귀가 숲길에 도토리를 우수수 떨어뜨렸어요. 남쪽 버섯 숲에도 소식이 닿았어요.',
    unlock: [], spotlight: ['hive', 'dandelion'], newPaths: ['W'], newEnemies: ['crow', 'caterpillar', 'butterfly'],
    // The first sky road puts more of its barn damage on the flock a sling can intercept.
    barnBites: { crow: 3.5, crowking: 30 },
    boss: 'crowking', gift: 200,
    tour: tour(['W']),
  },
  {
    id: 4, name: '버섯 숲',
    intro: '남쪽 숲에 커다란 버섯이 우산처럼 폈어요. 굽잇길에 번개 버섯을 세워요.',
    clear: '풍뎅이가 날개를 접고 버섯 밑에서 쉬어요. 풀잎 끝에 서리가 내려요.',
    unlock: [], spotlight: ['shroom'], newPaths: ['S'], newEnemies: ['beetle', 'hedgehog', 'ladybug'],
    boss: 'kingbeetle', gift: 250,
    tour: tour(['S']),
  },
  {
    id: 5, weather: 'snow', name: '서리 내린 들길',
    intro: '풀잎에 서리가 앉았어요. 멧돼지 발자국 옆으로 두더지 굴이 길게 이어져요.',
    clear: '두 대장이 물러갔어요. 마을 친구들이 숲길에 등을 걸어요.',
    unlock: [], spotlight: ['mirror', 'scarecrow'], newPaths: [], newEnemies: ['glider'],
    bosses: ['boar','moleking'], gift: 420,
  },
  {
    id: 6, weather: 'snow', name: '등불 켠 숲',
    intro: '등불 위로 커다란 날개 둘이 보여요. 까마귀 왕 뒤에 대왕 풍뎅이가 따라와요.',
    clear: '날갯소리가 잦아들었어요. 등불 아래로 눈송이가 내려와요.',
    unlock: [], newPaths: [], newEnemies: [debutIn(6)],
    bosses: ['crowking','kingbeetle'], gift: 500,
  },
  {
    id: 7, weather: 'snow', name: '눈 덮인 오솔길',
    intro: '밤새 눈이 쌓였어요. 세 대장이 저마다 다른 길로 곳간을 찾아와요.',
    clear: '눈길이 다시 조용해졌어요. 곳간 앞에는 커다란 곰 발자국이 남았어요.',
    // 3.5.0: the 쇠똥구리 (data/visitors.js) debuts on the snowy path.
    unlock: [], newPaths: [], newEnemies: [debutIn(7)],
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

// Stages 9-20 come from one rule (late.js) and say one story (3.2.0): four acts of three stages (late.js ACTS) that carry the barn's winter from
// stage 8's retreating bear to stage 20's festival. Every stage has its own short name and its own intro and clear line (the 3.1.x rotation
// of four wordings is gone). The intros of stages 13-19 are templates over the stage's leaders (`who`, named from the data, so a changed
// lineup changes the words); stages 9-12 keep the 3.1.7 lines that introduce each new leader. The last stage ends the run: the bear's words
// and the festival are the old stage 8 ones.
const pair = (word, withFinal, without) => word + (batchim(word) ? withFinal : without);
function leaders(ids) {
  const names = ids.map(id => ENEMIES[id].name);
  return names.length === 2 ? pair(names[0], '과 ', '와 ') + names[1] : names.join(', ');
}
// [name, intro, clear] of each late stage 9-19. A function intro gets the leaders' names.
const LATE_STORY = {
  // Act 1 · 깊어지는 겨울: the bear is gone, the cold stays, and the deep forest sends its leaders one by one.
  9: ['깊어진 눈길',
    '개미 떼가 땅을 덮어요. 왕관 쓴 개미왕이 전투개미를 거느리고 멧돼지 대장과 함께 곳간을 노려요.',
    '개미왕이 땅속으로 물러가요. 곳간 문틈으로 찬바람이 스며서 마을 친구들이 짐을 꾸려 와요.'],
  10: ['밤의 숲',
    '밤하늘에 커다란 눈 두 개가 번쩍여요. 수리부엉이가 어둠을 드리우고 대왕 풍뎅이가 뒤따라와요.',
    '수리부엉이가 어둠 속으로 날아가요. 등불 아래서 다람쥐 아주머니가 따뜻한 도토리 차를 건네요.'],
  11: ['서리 여우 고개',
    '눈 위에 서리 자국이 번져요. 서리 여우가 앞서 가고 두더지 왕과 까마귀 왕이 따라와요.',
    '서리 여우의 발자국이 고개 너머로 사라져요. 겨울은 깊어 가도 곳간 불빛은 꺼지지 않아요.'],
  // Act 2 · 얼어붙은 길: the roads freeze over, the leaders come back in silver frost, the barn shelves run low.
  12: ['얼음 개울',
    '가시 왕관을 쓴 고슴도치 대왕이 굴러와요. 개미왕이 뒤를 따라 곳간으로 와요.',
    '고슴도치 대왕이 가시를 접고 굴러가요. 얼어붙은 개울 위로 친구들이 썰매를 끌고 와요.'],
  13: ['은빛 언덕',
    who => `온 숲이 은빛으로 얼어붙었어요. ${pair(who, '이', '가')} 서리를 두르고 한층 단단해져서 돌아와요.`,
    '은빛 서리가 걷히고 길이 조금 풀려요. 곳간 지붕의 고드름이 똑똑 떨어져요.'],
  14: ['꽁꽁 언 다리',
    who => `꽁꽁 언 다리 위로 ${pair(who, '이', '가')} 한꺼번에 몰려와요. 곳간 선반이 점점 비어 가요.`,
    '세 대장이 모두 물러갔어요. 친구들이 빈 선반마다 도토리를 한 줌씩 채워 줘요.'],
  // Act 3 · 긴 밤: the days get short, the barn keeps its fire, and the darkest night is held by everyone together.
  15: ['긴 밤의 시작',
    who => `해가 짧아져서 낮이 금방 저물어요. ${pair(who, '이', '가')} 어둠을 틈타 땅 위아래로 와요.`,
    '긴 밤이 시작돼요. 친구들이 곳간 앞에 모닥불을 피우고 도토리를 구워 줘요.'],
  16: ['별 없는 숲',
    who => `별 하나 없는 밤이에요. ${pair(who, '이', '가')} 어둠 속에서 눈을 번뜩이며 다가와요.`,
    '구름 사이로 별이 한 개 보여요. 친구들이 그 별을 보며 서로 어깨를 두드려요.'],
  17: ['그림자 숲',
    who => `그림자처럼 어두운 동물들이 길을 메워요. ${pair(who, '이', '가')} 가장 깊은 밤을 데리고 와요.`,
    '가장 깊은 밤이 지나가요. 동쪽 하늘이 아주 조금 밝아 와요.'],
  // Act 4 · 마지막 겨울: the last storm, one more night before dawn, then the old bear's last visit (stage 20 keeps its own words).
  18: ['마지막 눈보라',
    who => `마지막 눈보라가 몰아쳐요. ${pair(who, '이', '가')} 겨울이 끝나기 전에 곳간을 차지하려고 달려와요.`,
    '눈보라가 약해져요. 친구들이 얼어붙은 길로 도토리 자루를 나눠 들고 와요.'],
  19: ['새벽 전의 곳간',
    who => `새벽 바로 전이 가장 어두워요. ${pair(who, '이', '가')} 마지막 힘을 모아 곳간을 노려요.`,
    '동이 터 와요. 곳간 굴뚝에서 따뜻한 연기가 피어올라요. 숲 끝에서 커다란 발소리가 다가와요.'],
};
function lateStage(id) {
  const set = authored[setOf(id) - 1];
  const bosses = LATE.leaders[id] ?? set.bosses ?? [set.boss];
  // 3.1.8 omen: the stage's 겨울 징조 (data/omens.js), one authored rule that changes how the stage plays. 3.2.0 twist: the rule that joins
  // it at wave TWIST.wave (눈보라, after a longer breather). 3.2.0 act: the story chapter the stage belongs to (late.js ACTS).
  const act = actOf(id);
  const base = { id, weather: 'snow', unlock: [], newPaths: [], newEnemies: debutIn(id) ? [debutIn(id)] : [], bosses, omen: STAGE_OMEN[id], twist: STAGE_TWIST[id], act: act.id, actTitle: actTitle(id),
    gift: LATE.giftBase + LATE.giftStep * (id - AUTHORED_STAGES) };
  if (isFinal(id)) return { ...base, name: '겨울잠 전날 밤',
    intro: '대왕 곰이 겨울잠을 앞두고 마지막으로 찾아와요. 따뜻한 겨울을 보낼 마지막 도토리를 지켜요.',
    clear: '곳간 문을 활짝 열어요. 다 같이 나눠 먹을 도토리가 넉넉해요!' };
  const [name, intro, clear] = LATE_STORY[id];
  return { ...base, name, intro: typeof intro === 'function' ? intro(leaders(bosses)) : intro, clear };
}
export const CHAPTERS = [...authored, ...Array.from({ length: STORY_STAGES - AUTHORED_STAGES }, (_, i) => lateStage(AUTHORED_STAGES + 1 + i))].map(({gift,...ch}) => ({
  buildTime: 6, countdown: 5, tour: tour(['N','E','W','S']), bosses: ch.bosses ?? [ch.boss], ...ch,
  boss: ch.bosses?.[0] ?? ch.boss,
  // Keep the gift after the boss in serialized chapters.
  ...(gift === undefined ? {} : {gift}),
}));
