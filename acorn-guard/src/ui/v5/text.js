// 5.0.0 every word of the v5 screens that does not come from the sim. Short, dry, plain '-다'. New letters need scripts/subset-v5-fonts.py.
import { ENEMIES } from '../../data/enemies.js';
import { batchim } from '../../data/units.js';
import { V5_STAGES } from '../../data/v5/stages.js';
import { V5_GROW } from '../../data/v5/grow.js';
import { V5_NIGHTS } from '../../data/v5/vary.js';

// The third medal is the sim's (data/v5/stages.js): its judge and its words change together.
const STAGE_ROWS = [
  { name: '갈림목', brief: ['한 길이 두 번 꺾인다.', '떼가 먼저 오고 빠른 놈이 뒤를 민다.'], threats: ['swarm', 'fast'], bosses: ['boar'] },
  { name: '두 갈래 능선', brief: ['두 길이 가운데서 스쳐 간다.', '둘을 다 보는 터가 귀하다.'], threats: ['armored', 'flying', 'swarm'], bosses: ['crowking'] },
  { name: '안개 늪길', brief: ['길이 길고 두더지는 땅속으로 온다.', '앞에서 막을지 뒤에서 막을지 정한다.'], threats: ['hidden', 'swarm', 'flying'], bosses: ['moleking'] },
  { name: '검은 솔밭', brief: ['길이 셋이다.', '다 막을 돈은 없다.'], threats: ['armored', 'swarm', 'flying'], bosses: ['hedgeking'] },
  { name: '마지막 곳간', brief: ['지금까지 본 놈이 다 온다.', '두 우두머리가 다른 길로 온다.'], threats: ['swarm', 'fast', 'armored', 'flying', 'hidden'], bosses: ['antking', 'bear'] },
];
export const STAGES = Object.freeze(STAGE_ROWS.map((row, i) => Object.freeze({ ...row, medal: V5_STAGES[i]?.special ?? { id: '', text: '' } })));
export const STAGE_COUNT = STAGES.length;
export const MEDALS = stage => ['깬다', '곳간 80 이상으로 깬다', STAGES[stage - 1]?.medal.text ?? ''];
// D3: what the night takes away, a stage each (the sim's own words).
export const NIGHT = Object.freeze(V5_NIGHTS.map(n => n.text));
// D2: what the ground of a site favours. The stage-2 thing is 바위, so the trait says 돌밭.
export const TRAITS = Object.freeze({ water: { name: '물가', families: ['fountain', 'shroom', 'hive'] }, sun: { name: '볕', families: ['mirror', 'dandelion', 'scarecrow'] }, stone: { name: '돌밭', families: ['sling', 'cannon', 'trap'] } });
export const traitLine = (t, nameOf) => TRAITS[t] ? TRAITS[t].name + (batchim(TRAITS[t].name) ? '이다. ' : '다. ') + TRAITS[t].families.map(nameOf).join('·') + ' 사거리 +25%' : '';
export const THREAT = Object.freeze({ swarm: '떼', fast: '빠른 적', armored: '갑옷', flying: '새', hidden: '숨은 적', rolling: '구르는 적', healer: '치료', elite: '정예', tank: '정예·우두머리', boss: '우두머리' });
export const ROMAN = Object.freeze(['', 'I', 'II', 'III']);
export const ROADS = Object.freeze({ N: '북', E: '동', W: '서', S: '남', NE: '북동', NW: '북서', SE: '남동', SW: '남서', N2: '샛', E2: '굴' });
export const roadWord = id => ROADS[id] ?? ROADS[String(id).toUpperCase()] ?? String(id ?? '').slice(0, 2);

export const REJECT = Object.freeze({ money: '도토리가 모자란다', needsNeighbour: '이어진 터에 다른 종류 2단이 있어야 연다', unique: '같은 종류의 완성형은 하나뿐이다',
  notOnPad: '초소 곁에 서야 한다', phase: '지금은 안 된다', occupied: '이미 초소가 있다', empty: '초소가 없다', maxed: '더 자랄 데가 없다', max: '더 댈 곳이 없다', noCall: '아직 부를 수 없다',
  cooldown: '아직 찬다', notReady: '아직 찬다', noTarget: '던질 만한 놈이 없다', busy: '통나무가 구르고 있다', badArg: '지금은 안 된다',
  night: '이 밤에는 못 판다', noSell: '이 밤에는 못 판다', shut: '막힌 터다', locked: '아직 때가 아니다', used: '이미 썼다' });
export const rejectWord = reason => REJECT[reason] ?? '지금은 안 된다';
// Why an evolution cannot be bought now, on its button.
export const BLOCK = Object.freeze({ money: n => '도토리 ' + n + '개 모자란다', needsNeighbour: () => '이어진 다른 2단이 없다', unique: () => '이미 하나 있다', notOnPad: () => '곁에 서야 한다' });

export const enemyWord = id => (ENEMIES[id]?.name ?? id).replace(/ 대장$/, '');
export const is = name => name + (batchim(name) ? '이' : '가');
export const it = name => name + (batchim(name) ? '을' : '를');
// Counted in words up to 99: 열한 마리. More than that stays a number.
export const native = n => { const m = Math.round(n); if (!(m > 0 && m < 100)) return String(m); const tens = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'][Math.floor(m / 10)], ones = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][m % 10]; return m === 20 ? '스무' : tens + ones; };
// 하나, 둘: a count that stands alone.
export const alone = n => { const m = Math.round(n); return !(m > 0 && m < 100) ? String(m) : ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'][Math.floor(m / 10)] + ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'][m % 10]; };
export const by = name => { const code = name.charCodeAt(name.length - 1) - 0xac00, end = code >= 0 && code < 11172 ? code % 28 : 0; return name + (end === 0 || end === 8 ? '로' : '으로'); };

// ---- the stages' own things (docs/V5-DIRECTION.md B, I `s.set`): what each state says as it begins: [title, line, grade, tone].
export const SET = Object.freeze({
  fence: { crack: ['울타리에 금이 갔다', '큰 놈이 받으면 뚫린다', 1, 'bad'], hit1: ['멧돼지가 울타리를 받는다', '세 번이면 뚫린다', 2, 'bad'], hit2: ['울타리가 휘었다', '한 번 남았다', 1, 'bad'], broken: ['울타리가 뚫렸다', '지름길이 열린다', 2, 'bad'], held: ['울타리가 버텼다', '멧돼지가 비틀거린다. 피해 1.5배', 2, 'good'] },
  rock: { ready: ['바위를 굴릴 수 있다', '곁에 서면 굴린다. 한 번뿐이다', 2, 'good'] },
  mound: { stir: ['흙이 솟는다', '길 가운데가 들썩인다', 1, 'bad'], crack: ['흙더미에 금이 갔다', '저기서 굴이 난다', 1, 'bad'], open: ['길 한가운데 굴이 났다', '도둑도 이 굴로 달아난다', 2, 'bad'] },
  pines: { felled: road => [road + '쪽 길을 막았다', '두 웨이브 동안 막힌다', 2, 'good'], creak: ['나무가 삐걱댄다', '막힌 길이 곧 열린다', 1, 'bad'], cleared: ['막힌 길이 열렸다', '', 2, 'bad'] },
  pile: { ready: ['더미를 풀 수 있다', '곁에 서면 푼다. 한 번뿐이다', 2, 'good'] },
});
// The two sites that hold something to roll: the card a shut site opens instead of the build sheet.
export const ROLL = Object.freeze({
  rock: { name: '바위', text: '굴리면 가운데 길을 쓴다.', act: '굴린다', sure: '한 번 더 눌러 굴린다', wait: '3웨이브부터 굴린다', verb: '굴리면' },
  pile: { name: '통나무 더미', text: '풀면 문 앞 길을 쓴다.', act: '푼다', sure: '한 번 더 눌러 푼다', wait: '3웨이브부터 푼다', verb: '풀면' },
});
export const BOSS_LINE = Object.freeze({ boar: '꿀을 밟으면 자빠진다', crowking: '내려앉으면 땅 초소도 친다', moleking: '솟을 때만 겨눌 수 있다', hedgeking: '구를 때는 번개가 듣는다', antking: '서쪽 길로 온다', bear: '북쪽 길로 온다' });
// A leader's moves: `bar` is the line under its bar while the tell runs, `say` the moment's title for the two or three that change the field.
export const MOVE = Object.freeze({
  charge: { bar: '내달린다' }, ram: { bar: '울타리를 받는다', say: who => who + ' 울타리를 받는다', line: '세 번이면 뚫린다. 그 전에 몰아친다' }, perch: { bar: '내려앉는다', say: who => who + ' 내려앉는다', line: '땅 초소도 칠 수 있다', ready: '앉은 바위를 굴리면 떨어진다', sat: rock => '앉아 있다 · ' + (rock ? '지금 바위를 굴린다' : '땅 초소도 친다') },
  swoop: { bar: '덮친다' }, burrow: { bar: '밑에서 솟는다' }, tunnel: { bar: '굴로 건너뛴다', say: () => '굴이 흔들린다', line: '흙더미에 올라서면 막는다' }, roll: { bar: '몸을 만다' }, thorns: { bar: '가시를 세우고 구른다', say: who => who + ' 구른다', line: '꿀을 밟으면 뒤집힌다' },
  quills: { bar: '가시를 쏜다' }, acid: { bar: '산을 뱉는다' }, column: { bar: '행렬을 부른다' }, slam: { bar: '내려찍는다' }, roar: { bar: '울부짖는다' }, sprint: { bar: '마지막으로 내달린다' },
});
// A site nothing can be built on for the whole run (plot.shut): its name, and the line on its sheet. An unknown word reads as the fallen tree.
export const SHUT = Object.freeze({ night: { name: '무너진 터', text: '밤에 무너졌다. 이 판에는 못 짓는다' }, vary: { name: '막힌 터', text: '나무가 쓰러져 있다. 이 판에는 못 짓는다' } });
export const shutOf = why => SHUT[why] ?? SHUT.vary;
// Where a leader's bar changes hands: shares of its health (the phases that wait for a place on the road have no mark).
export const PHASE_MARKS = Object.freeze({ boar: [.3], crowking: [.3], moleking: [.35], hedgeking: [.55, .3], antking: [.5], bear: [.66, .3] });

// ---- 5.1.0 자라는 말 (docs/V5-GROWTH.md §7.6)
export const GROW = Object.freeze({
  pick: '비법을 하나 고른다', more: '하나 더 고른다', sub: '이 판이 끝날 때까지 든다. 여섯 가지까지', mate: '어울린다', twice: '한 겹 더', reroll: n => '다시 뽑기 ' + n, held: '든 비법', none: '아직 든 비법이 없다', slots: (n, all) => n + '/' + all,
  lack: { line: '이은 초소 둘이 있어야 한다', alone: '외딴 초소가 있어야 한다' }, need: name => is(name) + ' 있어야 한다',
  level: n => '레벨 ' + n, grew: '대장이 자랐다', looks: ['', '훈장을 달았다', '부메랑이 둘이 됐다', '부메랑에 맞은 놈이 움찔한다', '꿀이 넓어졌다'],
  harder: (from, to) => '부메랑이 세졌다 ' + from + ' → ' + to,
  streak: '몰아치기', streakPay: n => '도토리 +' + n, rush: '몰려온다', wipe: n => '와르르 ' + n, clean: n => '싹쓸이 ' + n, once: n => '한 번에 ' + alone(n),
  wary: names => '큰 놈들이 ' + names + '에 익숙해졌다', waryHow: '다른 종류를 섞으면 풀린다', waryCut: pct => '큰 놈 -' + pct + '%', waryLong: pct => '큰 놈들이 이 종류에 익숙해졌다. 이번 웨이브에는 ' + pct + '% 덜 듣는다',
  crack: '틈이 났다', brace: '덧대기', braceFull: '더 댈 곳이 없다', riskPay: '비법 하나 더', riskSoon: '비법은 웨이브가 오면 고른다',
  stats: { kills: '쓰러뜨린 수', sweep: '한 번에 최고', streak: '몰아치기 최고', top: '으뜸 초소' }, tally: n => n + '마리',
});
// What this level gave him, in one line: the boomerang's own number, or what his new look can do.
const throwOf = level => Math.round(V5_GROW.hero.dmg * V5_GROW.hero.power ** (Math.min(level, V5_GROW.hero.cap) - 1));
export const levelLine = ({ level = 2, stage = 0, evolved = false }) => { const harder = GROW.harder(throwOf(level - 1), throwOf(level)); return !evolved ? harder : stage > 1 ? GROW.looks[stage] ?? '' : GROW.looks[1] + '. ' + harder; };
// What a card gives when there is no 비법 left to deal: [name, line].
export const GIFTS = Object.freeze({ acorns: ['도토리 200', '바로 받는다'], barn: ['곳간 +10', '깎인 곳간이 찬다'], log: ['통나무 가득', '바로 굴릴 수 있다'] });
// The three steps of a finished tower: what is put on, what it gives.
export const BRACES = Object.freeze([['받침돌', `힘 +${Math.round(V5_GROW.brace.power * 100)}%`, 'footing'], ['깃발', `사거리 +${Math.round(V5_GROW.brace.range * 100)}%`, 'banner'], ['등불', '우두머리도 이 초소는 못 멈춘다', 'lantern']].map(Object.freeze));
// 5.2.0 더 버티기: past the third there is more of the same strength.
export const braceStep = step => BRACES[step] ?? ['한 겹 더', `힘 +${Math.round(V5_GROW.brace.climb.power * 100)}%`, 'footing'];

// ---- 5.2.0 판이 끝나도 남는 것 (docs/V5-GROWTH.md §2, §3, §7.6)
export const SHOP = Object.freeze({
  name: '공방', cone: '솔방울', make: '만들기', wear: '입기', off: '벗기', worn: '입었다', done: '만들었다', lack: n => '솔방울 ' + n + ' 모자라다', later: '앞의 것부터 만든다', made: '새로 만들었다', gain: n => '솔방울 +' + n, left: n => '모두 ' + n,
  can: '만들 수 있다', canMake: name => it(name) + ' 만들 수 있다', near: n => n + ' 모자라다', moon: n => MOON_WORDS[n - 1] + '을 딴다', hold: n => n + '웨이브까지 버틴다', first: '웨이브를 넘길 때마다 솔방울 하나다', take: n => '솔방울 ' + n + '개를 챙겨 간다',
  welcome: '그동안의 몫', welcomeText: '지금까지 딴 메달과 달만큼 솔방울이 왔다', grow: n => alone(n) + ' 더 만들면 곳간이 자란다', full: '더 만들 것이 없다', two: '둘까지 입는다', instead: name => name + ' 대신', gaveWay: name => it(name) + ' 벗었다', fresh: (name, n = 1) => n > 1 ? '새로 만든 것 ' + alone(n) : '새로 만든 ' + name, carry: '공방 것을 다 들고 간다', kept: '새로 만든 것은 다음 판부터 든다',
});
export const MOON_WORDS = Object.freeze(['첫째 달', '둘째 달', '셋째 달', '넷째 달', '다섯째 달']);
// What the barn got, a size each (data/v5/shop.js BARN_STEPS).
export const BARN_GOT = Object.freeze(['', '곳간에 울타리를 둘렀다', '화분과 등이 놓였다', '지붕에 다락이 생겼다', '지붕에 풍향계가 섰다', '지붕이 금빛으로 빛난다']);
export const HOLD = Object.freeze({
  name: '더 버티기', sub: '이 판 그대로 끝없이 간다', best: n => '최고 ' + n + '웨이브', top: n => '최고 ' + n, ask: '어디까지 버티나', wave: n => n + '웨이브', to: n => n + '웨이브까지', held: '웨이브까지 버텼다', record: '새 기록', short: '첫 웨이브에서 밀렸다', newBest: '새 기록을 넘었다', was: n => '앞 기록 ' + n,
});

export const T = Object.freeze({
  game: '도토리 수비대', past: '지난 이야기', book: '도감', stages: '어디를 지키나', locked: '앞을 깨야 열린다', best: n => '곳간 ' + n, start: '시작', overview: '한눈에 보기', overviewSub: '화면을 누르면 돌아간다', choose: '스테이지 고르기', resumeRun: n => n + '웨이브부터 이어서', keptRun: '쉰 데부터 이어서 할 수 있다', lostRun: '이 판은 여기서 끝난다', later: '이어서 깼다', back: '뒤로', settings: '설정',
  next: '다음', after: '그다음', call: '부르기', secs: n => n + '초', crown: '왕관',
  build: '빈 터', detail: '자세히', undo: '무르기', needLink: '줄로 이어진 옆 터에 다른 초소 2단이 있어야 한다', aim: '노리는 놈', answers: '올 놈에 강하다', partnerOf: name => name + '의 짝', buildHere: '짓기', evolve: '진화', look: '보기', first: '첫 초소 -20%', pickOne: '초소를 고른다', siteHint: '줄로 이어진 이웃',
  beats: '강하다', loses: '약하다', links: '줄', noLinks: '이어진 터가 없다', partner: '짝', near: '곁에 있다', far: '곁에 없다', nearRaw: '아직 1단이다',
  confirm: name => by(name) + ' 진화', confirmBuild: name => name + ' 짓기', finale: '완성형', only: '같은 종류의 완성형은 하나뿐이다', reso: '공명', resoRest: '공명 쉼', sell: '팔기', sellSure: '정말 판다', sellCut: '완성형은 7할',
  taken: '이미 다른 터에 있다', need: '이어진 터에 다른 종류 2단이 있어야 연다', asleep: '이은 줄이 없다. 새 능력이 쉰다', noSell: '못 판다', stand: '올라선다',
  risk: '지금 받고 나중에 치른다', riskOld: '위험 고르기', riskSub: '둘 중 하나다. 되돌릴 수 없다', safe: '안 받는다', safeText: '정해진 웨이브만 온다', take: '받는다', nowWord: '지금', bite: n => '다 놓치면 곳간 -' + n,
  pines: '나무를 쓰러뜨린다', pinesSub: '두 웨이브 동안 막힌다. 그 길의 짐승은 북쪽으로 온다', pinesMove: '북쪽으로 옮겨 온다', birds: '새는 그대로 온다',
  paused: '멈췄다', goOn: '계속', again: '처음부터', leave: '그만두기', sound: '소리', music: '음악', shake: '흔들림', flash: '번쩍임', vibrate: '진동',
  won: '지켰다', lost: '곳간이 비었다', retry: '다시', from: n => n + '웨이브부터 다시', changes: '터와 웨이브가 바뀐다', changed: '터와 웨이브가 바뀌었다', nextStage: '다음 스테이지', toStages: '스테이지 고르기', newMedal: '새 메달', resumed: '이어서 깨면 첫 메달만 받는다',
  night: '밤', nightOpen: '밤이 열렸다', nightSub: '깬 판이 어두워진다. 달이 찰수록 하나씩 더 어려워진다', nightLocked: '낮에 깨야 밤이 온다', nightWon: '밤을 지켰다', moon: '달',
  built: '세웠다', paired: '짝을 이었다', unpaired: '짝은 아직 못 이었다', unseen: '아직 못 세웠다', takeSure: '한 번 더 눌러 받는다', fell: '쓰러뜨린다', fellSure: '한 번 더 눌러 쓰러뜨린다',
  honey: '꿀단지', log: '불통나무', open: '×1.5',
});
// The one-line lessons, each said once a device (progress.js told).
export const LESSONS = Object.freeze({
  thief: ['도둑이다', '굴에 닿기 전에 잡는다'],
  spill: ['반은 쏟았다', '대장이 잡으면 온전히 돌아온다'],
  evolve: ['진화할 수 있다', '누르면 바로 자란다. 4초 안에는 무른다'],
  link: ['터가 줄로 이어져 있다', '이웃이 짝이면 새 능력이 하나 더 붙는다'],
  boost: ['대장이 받친다', '받치는 동안 대장은 던지지 않는다'],
  first: ['초소 둘을 세운다', '빛나는 터에 서서 초소를 누른다'],
  joined: ['두 초소가 이어졌다', '둘 다 자라면 완성형이 열린다'],
  crown: ['왕관을 썼다', '세 배로 튼튼하고 자루가 두 배다'],
  hide: ['가죽이 두껍다', '왕관과 우두머리는 완성형이라야 제대로 듣는다'],
});

// What went wrong, at most three lines (D1): who took the most, what was left unused, how much of the leader was left. `s.loss` is the sim's own word;
// the run's tally (tally.js) stands in for what it does not say.
export function lossLines(t, loss = null, set = null) {
  const lines = [], total = Object.values(t.roads ?? {}).reduce((n, v) => n + v, 0);
  const worst = Object.entries(t.by ?? {}).sort((a, b) => b[1] - a[1])[0];
  if (loss?.top?.enemy) lines.push(is(enemyWord(loss.top.enemy)) + ' 자루 ' + native(loss.top.sacks) + ' 개를 가져갔다');
  else if (worst) lines.push(is(enemyWord(worst[0])) + ' 곳간을 ' + Math.round(worst[1]) + ' 가져갔다');
  // (The fence has something to say only once it was rammed: its towers are not why a run with a whole fence was lost.)
  const idleFence = set?.kind === 'fence' && ['whole', 'crack'].includes(set.state);
  if (loss?.line && !idleFence) lines.push(loss.line);
  else {
    const road = Object.entries(t.roads ?? {}).sort((a, b) => b[1] - a[1])[0];
    if (t.wave >= 5 && set?.state === 'ready' && ROLL[set.kind]) lines.push(it(ROLL[set.kind].name) + ' 끝까지 안 썼다');
    else if (t.flying > 0 && !t.air) lines.push('새를 칠 초소가 없었다');
    else if (t.noFast && (ENEMIES[loss?.top?.enemy ?? worst?.[0]]?.traits ?? []).includes('fast')) lines.push('빠른 적을 칠 초소가 없었다');
    else if (t.finales === 0 && t.wave >= 5) lines.push('완성형을 하나도 못 열었다');
    else if (t.idleMoney >= 120) lines.push('도토리 ' + Math.round(t.idleMoney) + '개를 안 쓰고 있었다');
    else if (t.links === 0 && t.towers >= 3) lines.push('이어 지은 초소가 하나도 없었다');
    else if (road && Object.keys(t.roads).length > 1 && road[1] > total * .55) lines.push(roadWord(road[0]) + '쪽 길에서 거의 다 샜다');
  }
  if (loss?.bossPct > 0) lines.push(is(enemyWord(t.boss ?? '우두머리')) + ' ' + Math.ceil(loss.bossPct) + '% 남았다');
  return lines.slice(0, 3);
}
// The win card opens with the story of this run: what became of the stage's own thing.
export function winStory(t, set = null) {
  const at = set?.state;
  if (set?.kind === 'fence') return at === 'held' || at === 'whole' || at === 'crack' ? '울타리가 끝까지 버텼다' : at === 'broken' ? '울타리가 뚫렸어도 지켰다' : null;
  if (set?.kind === 'rock' || set?.kind === 'pile') return t.rollBoss ? (set.kind === 'rock' ? '바위로 까마귀 왕을 떨어뜨렸다' : '더미가 우두머리를 덮쳤다') : t.rolled > 0 ? (set.kind === 'rock' ? '바위' : '더미') + '로 ' + native(t.rolled) + ' 마리를 쓸었다' : at === 'ready' ? it(ROLL[set.kind].name) + ' 안 쓰고 지켰다' : null;
  if (set?.kind === 'mound') return at === 'open' ? '새 굴까지 막았다' : null;
  if (set?.kind === 'pines') return set.side ? roadWord(set.side) + '쪽을 막고 지켰다' : null;
  return null;
}
// 이어서 한 판은 앞의 도둑을 모른다: 곳간이 그대로일 때만 도둑이 없었다고 한다.
export function winLines(t, barn = 100) {
  if (t.sacksBack || t.sacksLost) return ['자루 ' + (t.sacksBack + t.sacksLost) + '개 중 ' + t.sacksBack + '개를 되찾았다', ...(t.best ? [t.best.name + '의 피해가 전체의 ' + t.best.pct + '%다'] : [])];
  return [...(barn >= 100 ? ['도둑이 한 놈도 없었다'] : []), ...(t.best ? [t.best.name + '의 피해가 전체의 ' + t.best.pct + '%다'] : [])];
}
// One line of the run's own numbers (G: no score, no gold frame).
export const recordLine = (barn, t) => ['곳간 ' + barn, t.risks ? '위험 ' + alone(t.risks) : '', t.early >= 1 ? '일찍 부름 ' + Math.round(t.early) + '초' : ''].filter(Boolean).join(' · ');
