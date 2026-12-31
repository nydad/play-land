// 5.0.0 every word of the v5 screens that does not come from the sim. Short, dry, plain '-다'. New letters need scripts/subset-v5-fonts.py.
import { ENEMIES } from '../../data/enemies.js';
import { batchim } from '../../data/units.js';

export const STAGES = Object.freeze([
  { name: '갈림목', brief: ['한 길이 두 번 꺾인다.', '떼가 먼저 오고 빠른 놈이 뒤를 민다.'], threats: ['swarm', 'fast'], bosses: ['boar'],
    medal: { id: 'noCannon', text: '대포 없이 깬다' } },
  { name: '두 갈래 능선', brief: ['두 길이 가운데서 만난다.', '만나는 자리의 터는 둘뿐이다.'], threats: ['armored', 'flying'], bosses: ['crowking'],
    medal: { id: 'sixTowers', text: '초소를 여섯까지만 세운다' } },
  { name: '안개 늪길', brief: ['길이 길고 두더지는 땅속으로 온다.', '앞에서 막을지 뒤에서 막을지 정한다.'], threats: ['hidden', 'swarm'], bosses: ['moleking'],
    medal: { id: 'noSack', text: '한 자루도 안 뺏긴다' } },
  { name: '검은 솔밭', brief: ['길이 셋이다.', '다 막을 돈은 없다.'], threats: ['armored', 'fast', 'flying'], bosses: ['hedgeking'],
    medal: { id: 'fourFinales', text: '완성형 넷을 세운다' } },
  { name: '마지막 곳간', brief: ['지금까지 본 놈이 다 온다.', '두 대장은 다른 길로 온다.'], threats: ['swarm', 'fast', 'armored', 'flying', 'hidden'], bosses: ['antking', 'bear'],
    medal: { id: 'twoResonances', text: '공명 둘을 한꺼번에 울린다' } },
]);
export const STAGE_COUNT = STAGES.length;
export const MEDALS = stage => ['깬다', '곳간 80 이상으로 깬다', STAGES[stage - 1]?.medal.text ?? ''];
export const THREAT = Object.freeze({ swarm: '떼', fast: '빠른 적', armored: '갑옷', flying: '새', hidden: '숨은 적', rolling: '구르는 적', healer: '치료', elite: '정예', tank: '정예·대장', boss: '대장' });
export const ROMAN = Object.freeze(['', 'I', 'II', 'III']);
export const ROADS = Object.freeze({ N: '북', E: '동', W: '서', S: '남', NE: '북동', NW: '북서', SE: '남동', SW: '남서' });
export const roadWord = id => ROADS[id] ?? ROADS[String(id).toUpperCase()] ?? String(id ?? '').slice(0, 2);

export const REJECT = Object.freeze({ money: '도토리가 모자란다', needsNeighbour: '이어진 터에 다른 2단 초소가 있어야 한다', unique: '완성형은 맵에 하나뿐이다',
  notOnPad: '초소 곁에 서야 한다', phase: '지금은 안 된다', occupied: '이미 초소가 있다', empty: '초소가 없다', maxed: '더 자랄 데가 없다', noCall: '아직 부를 수 없다',
  cooldown: '아직 찬다', notReady: '아직 찬다', noTarget: '던질 만한 놈이 없다', busy: '통나무가 구르고 있다', badArg: '지금은 안 된다' });
export const rejectWord = reason => REJECT[reason] ?? '지금은 안 된다';
// Why an evolution cannot be bought now, on its button.
export const BLOCK = Object.freeze({ money: n => '도토리 ' + n + '개 모자란다', needsNeighbour: () => '이을 2단 초소가 없다', unique: () => '이미 하나 있다', notOnPad: () => '곁에 서야 한다' });

export const enemyWord = id => (ENEMIES[id]?.name ?? id).replace(/ 대장$/, '');
export const is = name => name + (batchim(name) ? '이' : '가');
export const it = name => name + (batchim(name) ? '을' : '를');
export const by = name => { const code = name.charCodeAt(name.length - 1) - 0xac00, end = code >= 0 && code < 11172 ? code % 28 : 0; return name + (end === 0 || end === 8 ? '로' : '으로'); };

export const T = Object.freeze({
  game: '도토리 수비대', chapter: '다섯 번째 가을', play: '지킨다', resume: n => '이어서 ' + n + '스테이지', past: '지난 이야기', pastSub: '1부 · 봄숲 · 끝없는 숲',
  stages: '어디를 지키나', locked: '앞을 깨야 열린다', best: n => '곳간 ' + n, start: '시작', back: '뒤로', settings: '설정',
  next: '다음', after: '그다음', call: '부르기', callNow: '지금 부른다', last: '마지막 웨이브', secs: n => n + '초',
  build: '빈 터', buildHere: '짓기', evolve: '진화', look: '살펴보기', first: '첫 초소 -20%', pickOne: '초소를 고른다', siteHint: '선으로 이어진 이웃',
  beats: '강하다', loses: '약하다', loseLine: '잃는 것', links: '이음', noLinks: '이어진 초소가 없다', partner: '짝', near: '곁에 있다', far: '곁에 없다', nearRaw: '아직 1단이다',
  confirm: name => by(name) + ' 진화', confirmBuild: name => name + ' 짓기', finale: '완성형', only: '맵에 하나뿐이다', reso: '공명', resoRest: '공명 쉼', sell: '팔기', sellSure: '정말 판다',
  full: '다 자랐다', boost: '대장이 받친다', recipe: '여는 법', taken: '이미 다른 터에 있다',
  risk: '위험 고르기', riskSub: '둘 중 하나. 되돌릴 수 없다', safe: '그대로 간다', safeText: '정해진 웨이브만 온다', reward: '보상', more: '더 온다',
  paused: '멈췄다', goOn: '계속', again: '처음부터', leave: '그만두기', sound: '소리', music: '음악', shake: '흔들림', flash: '번쩍임', vibrate: '진동', on: '켬', off: '끔',
  won: '지켰다', lost: '곳간이 비었다', retry: '다시', nextStage: '다음 스테이지', toStages: '스테이지 고르기', wrong: '어디서 샜나', newMedal: '새 메달',
  honey: '꿀단지', log: '불통나무', thief: '도둑', slow: '시간이 느리다', practice: '연습 판이다',
});
// The one-line lessons, each said once a device (progress.js seen).
export const LESSONS = Object.freeze({
  thief: ['도둑이다', '자루를 물고 굴로 뛴다. 닿기 전에 잡는다'],
  evolve: ['진화할 수 있다', '초소 곁에서 둘 중 하나를 고른다'],
  link: ['터가 이어져 있다', '이웃이 짝이면 완성형이 공명한다'],
  boost: ['대장이 받친다', '곁에 서 있으면 그 초소만 1.3배 빠르다'],
});

// What went wrong, from the run's own tally (tally.js): at most two lines, the largest hole first.
export function lossLines(t) {
  const lines = [];
  const worst = Object.entries(t.by ?? {}).sort((a, b) => b[1] - a[1])[0];
  if (worst) lines.push(is(enemyWord(worst[0])) + ' 곳간을 ' + Math.round(worst[1]) + ' 가져갔다');
  const road = Object.entries(t.roads ?? {}).sort((a, b) => b[1] - a[1])[0];
  const total = Object.values(t.roads ?? {}).reduce((n, v) => n + v, 0);
  if (road && Object.keys(t.roads).length > 1 && road[1] > total * .55) lines.push(roadWord(road[0]) + '쪽 길에서 거의 다 샜다');
  if (t.flying > 0 && !t.air) lines.push('새를 칠 초소가 없었다');
  else if (t.finales === 0 && t.wave >= 5) lines.push('완성형을 하나도 못 열었다');
  else if (t.idleMoney >= 120) lines.push('도토리 ' + Math.round(t.idleMoney) + '개를 안 쓰고 있었다');
  else if (t.links === 0 && t.towers >= 3) lines.push('이어 지은 초소가 하나도 없었다');
  return lines.slice(0, 2);
}
export function winLines(t) {
  const lines = [];
  if (t.sacksBack || t.sacksLost) lines.push('자루 ' + (t.sacksBack + t.sacksLost) + '개 중 ' + t.sacksBack + '개를 되찾았다');
  else lines.push('도둑이 한 놈도 없었다');
  if (t.best) lines.push(t.best.name + '의 피해가 전체의 ' + t.best.pct + '%다');
  return lines;
}
