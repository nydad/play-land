import { CHAPTERS } from './chapters.js';
import { SKILL_CHAPTER, LOGROLL, LAST_STAND, ROAR, SUPPLY, PERK_RULE, TOAD } from './constants.js';
import { ABILITIES, AWAKEN_AT } from './abilities.js';
import { AWAKEN } from './v6/awaken.js';
import { OMENS, TILT, TILT_OMENS, TWIST, SURPRISE_FROM } from './omens.js';
import { batchim, percent, ro } from './units.js';
import { ENDLESS_PAY } from './endless-pay.js';
import { WILD } from './v6/wild/index.js';

export const STORY = {
  tagline: '첫눈이 올 때까지, 다람쥐 마을의 도토리를 지켜요!',
  chapters: CHAPTERS.map(({ intro, clear }) => ({ intro, clear })),
  finale: [
    '꼬르륵! 대왕 곰이 배를 문지르며 풀썩 앉아요.',
    '수비대장이 도토리를 한 바구니 건네요. 곰은 한 알을 오독 씹고 활짝 웃어요.',
    '곰이 바구니를 꼭 안고 겨울잠을 자러 가요.',
    '지붕에 눈이 소복이 쌓였어요. 마을 친구들이 곳간 앞에서 도토리 축제를 열어요!',
  ],
  lost: '곳간을 지키지 못했어요. 괜찮아요, 다시 지켜 봐요!',
  bossRule: '보스가 곳간에 닿으면 크게 털려요!',
  bearRule: '곰이 곳간에 닿으면 져요!',
  // 3.6.0: in the endless forest the bear bites the barn instead of ending the run (data/endless-pay.js bearBite, sim/economy.js leaks).
  endlessBearRule: '곰이 곳간에 닿으면 곳간이 ' + ENDLESS_PAY.bearBite + ' 털려요!',
};
// The bear's rule for the run's mode (the boss bar and the to-do line).
// 4.0.0 봄 잔치: in 2부 (s, the state) the bear is the 봄곰 (SPRING_NAMES).
// 6.0.0: on a new run (s.run.v6) the bear bites by the health it has left instead of ending the stage (data/v6/threat.js bossBite).
export const bearRule = (mode, s) => {
  const name = mode === 'endless' ? null : enemyName('bear', s);
  if (mode !== 'endless' && s?.run?.v6) { const who = name || '곰'; return who + (batchim(who) ? '이' : '가') + ' 곳간에 닿으면 왕창 털려요!'; }
  return mode === 'endless' ? STORY.endlessBearRule : name ? name + (batchim(name) ? '이' : '가') + ' 곳간에 닿으면 져요!' : STORY.bearRule;
};

// 3.2.0 what a leader does to the animals and to itself, in the words of the boss bar, the two first-time toasts (said once in a run) and the briefing. The
// numbers come from the data (constants.js LAST_STAND, ROAR). A tip names the stopper the stage has: the log roll opens at stage 4.
// 3.4.0: the briefing ends with the answer to a leader's stops, the 짚 허수아비 beside a tower (every family is open from stage 1).
export const LEADER_RULES = {
  roar: '함성: 같은 무리가 빨라요',
  roarToast: '대장이 살아 있으면 같은 무리가 빨라져요. 대장부터 잡아요!',
  standToast: chapter => '대장이 마지막 힘으로 달려요! ' + (chapter >= SKILL_CHAPTER.ult ? '꿀단지와 불 통나무로 막아요' : '꿀단지로 막아요'),
  brace: '준비!', run: '질주!',
  briefing: () => '대장 규칙 · 대장이 살아 있으면 같은 무리가 ' + percent(ROAR.mult - 1) + '% 빨라져요. 체력이 ' + percent(LAST_STAND.at) +
    '% 아래로 내려가면 ' + LAST_STAND.brace + '초 멈췄다가 ' + LAST_STAND.run + '초 동안 ' + LAST_STAND.mult + '배로 달려요(곰은 대신 화가 나요). ' +
    '대장이 초소를 멈추려 하면 곁의 짚 허수아비가 대신 맞아요',
};
// v2.1 chapter briefing and boss notices: each boss's gimmick in one sentence, and the two new hero skills.
// The numbers come from the data (ENEMIES[].ability, RALLY) so the words follow the tuning.
export const BOSS_GIMMICK = {
  boar: a => `포효하면 ${a.roarRadius}m 안 초소가 ${a.stun}초 멈추고, 곧장 돌진해요`,
  moleking: a => `초소 ${a.bury}곳에 표시가 뜨고 ${a.warn}초 뒤 흙에 묻혀요. 체력이 절반이 되면 다른 길로 두더지 ${a.flankCount}마리가 와요`,
  crowking: a => `내려올 때마다 울어서 ${a.screechRadius}m 안 초소를 ${a.stun}초 멈추고, 도토리 더미를 낚아채요`,
  kingbeetle: a => `껍데기가 깨지면 ${a.shock}m 안 초소가 ${a.stun}초 멈춰요. 체력이 절반이 되면 날아올라요`,
  // (6.0.0 s: in a new run he bites by the health he has left, as every leader does.)
  bear: (a, s) => `발을 구르기 ${a.warn}초 전에 초소 ${a.slamCount}곳을 겨눠요. 크게 다치면 개미 떼를 불러요 · ${s?.run?.v6 ? '많이 깎아 둘수록 덜 물어요' : '곳간에 닿으면 져요'}`,
  // 3.1.7 the four late leaders: what they do, then what they do at half health.
  antking: a => `${a.summonEvery}초마다 전투개미 ${a.count}마리를 낳고, ${a.aura}m 안 개미를 빠르고 단단하게 해요. 초소 ${a.acidCount}곳에 개미산을 뱉어요. 체력이 절반이 되면 굴마다 개미 ${a.callCount}마리가 와요`,
  frostfox: a => `서리 자국 앞으로 ${a.blinkDist}m를 뛰어넘고, 초소 ${a.bury}곳을 ${a.disable}초 얼려요. 체력이 절반이 되면 깜빡이는 분신 ${a.clones}마리가 함께 달려요`,
  owl: a => `${a.darkRadius}m 어둠 원을 드리워 안의 초소 사거리를 절반으로 줄이고, 까마귀를 불러요. 체력이 절반이 되면 ${a.huntDur}초 동안 높이 날아 하늘 초소만 맞혀요`,
  hedgeking: a => `${a.curl}초 웅크리면 번개 말고는 거의 안 들어가요. 풀 때 초소 ${a.thorns}곳이 가시에 ${a.stun}초 멈춰요. 체력이 절반이 되면 더 오래 웅크리고 ${a.thorns2}곳을 찔러요`,
  // 3.7.0 솔숲's master (data/enemies.js eagle): its gust and the seed net's answer.
  eagle: a => `날개 바람에 뒤 동물이 ${a.wind.time}초 빨라져요 · 홀씨 그물에 걸리면 바람이 늦어요`,
  // 3.8.0 봄숲 1막 · 버섯 개울's master (data/enemies.js otterking): its dive and the water's answer.
  otterking: a => `물속에 숨어 ${a.dive.swim}m 앞으로 헤엄쳐요 · 젖어 있으면 못 숨어요`,
  // 3.9.0 봄숲 3막 · 꽃밭's master (data/enemies.js mantis): its stop and its leap.
  mantis: a => `곁의 초소 ${a.stop.towers}곳을 ${a.stop.time}초 멈춰요 · 칸이 깨지면 ${a.leap.metres}m 앞으로 뛰어요`,
  // 4.0.0 풍차 언덕's master (data/enemies.js stag): its charge and the log's answer (first words: track (a) owns them).
  stag: a => `${a.charge.every[0]}초마다 뿔을 낮추고 ${a.charge.run}m 돌진해요 · 예고에 불 통나무를 던지면 넘어져요`,
  // 6.0.0 (data/v6/wild/tiger.js).
  tiger: () => '대장 발자국을 따라와서 덮쳐요. 동물 떼 속에 서 있다가 동그라미가 멈추면 비켜요',
};
// 3.9.0 꽃밭 (sim/enemies.js mantis, the bushes): the 꽃사마귀 여왕's first stop, landing mark and honey hold in a fight (ui/index.js bossAbility,
// [title, line] from its ability row; not BOSS_PHASE rows, whose names are the 1부 leaders'), its exit at the stage-12 clear, the word over a bush
// as an animal sits down to eat ('냠냠', view only, no sound) and the band's word the first time a stage or a zone shows the bushes.
export const MANTIS_TEXT = Object.freeze({
  stop: a => ['꽃사마귀 여왕이 초소를 멈춰요!', `곁의 초소 ${a.stop.towers}곳이 ${a.stop.time}초 멈춰요 · 허수아비가 대신 맞아요`],
  petals: a => ['꽃사마귀 여왕이 뛰려 해요!', `꽃잎 자리로 ${a.leap.metres}m 뛰어요 · 꿀 웅덩이에선 못 뛰어요`],
  stuck: a => ['꿀에 붙잡혔어요!', `꽃사마귀 여왕이 ${a.leap.honeyHold}초 못 움직여요`],
  exit: '꽃사마귀 여왕이 배가 불렀어요 · 꽃 바구니를 두고 가요',
  yum: '냠냠',
  flower: '꽃',
});
// 3.7.0 the eagle's first gust in a fight (ui/index.js bossAbility 'wind'): what it does and its answer. Not a BOSS_PHASE row, since every one of
// those has a sound (tests/bosses.test.mjs) and the wind has none.
export const EAGLE_WIND = a => ['독수리 대장이 바람을 불러요!', `뒤의 동물이 ${a.wind.time}초 빨라져요 · 홀씨 그물로 떨어뜨려요`];
// v3.1.7 what the four late leaders say the first time each does something new in a fight (title, line); the numbers come from the data.
export const BOSS_PHASE = {
  call: a => ['개미왕이 개미를 불러요!', `굴마다 개미 ${a.callCount}마리가 몰려와요 · 전투개미도 계속 나와요`],
  clone: a => ['서리 여우가 둘로 갈라졌어요!', `깜빡이는 ${a.clones}마리는 분신이에요 · 물지 않고 체력이 적어요`],
  hunt: a => ['밤 사냥이 시작돼요!', `${a.huntDur}초 동안 높이 날아요 · 하늘 초소만 맞혀요`],
  rain: a => ['가시 비가 내려요!', `웅크림이 ${a.curl2}초로 길어지고 초소 ${a.thorns2}곳에 가시가 박혀요`],
  crouch: a => ['서리 여우가 뛸 자리를 표시해요!', `서리 자국 앞 ${a.blinkDist}m로 ${a.blinkWarn}초 뒤에 뛰어요 · 그 앞에 덫과 새총을 둬요`],
  curl: a => ['고슴도치 대왕이 웅크려요!', `${a.curl}초 동안 번개 말고는 거의 안 들어가요 · 풀 때 초소 ${a.thorns}곳이 가시에 찔려요`],
  dark: a => ['부엉이가 어둠을 드리웠어요!', `남보라 원 안 초소는 사거리가 절반이에요 · ${a.darkDur}초 뒤 저절로 풀려요`],
};
// v2.1 mid-chapter crunch (src/data/waves.js `crunch`): the forecast label, and the wave-start notice that says where it comes from.
export const CRUNCH = {
  pack: { name: '왕관 무리', title: () => '왕관 무리가 와요!', line: (who, road) => `왕관 쓴 ${who}가 ${road}로 함께 달려와요` },
  pincer: { name: '양쪽 협공', title: roads => `${roads} 길에서 한꺼번에 와요!`, line: () => '길마다 초소를 키워 둬요' },
};
// 3.1.8 의외성 (data/omens.js): the briefing's lines the first time a stage can have them (stage 9), and the notices. The numbers come from the data.
export const SURPRISE = {
  briefing: [
    { icon: 'elite', text: a => `정예 특성 · 왕관 쓴 정예 둘 중 하나는 색 고리와 표시를 달고 와요. 다음 웨이브 예고에서 미리 볼 수 있어요: ${a.names}` },
    { icon: 'ambush', text: m => `매복 · 가끔 가장 조용한 길의 굴에서 한 무리가 불쑥 튀어나와요. ${m.warn}초 전에 굴이 붉게 깜빡이고 알림이 떠요. 처음 웨이브와 보스 웨이브에는 없어요` },
    { icon: 'wanted', text: w => `현상수배 · ${w.waves.join('·')}번째 웨이브의 정예 하나에 금빛 고리가 둘려요. 길의 ${percent(w.escape)}%를 지나기 전에 쓰러뜨리면 도토리 비가 내리고 대장 기술이 모두 준비돼요` },
  ],
  affixNotice: a => [a.name + ' 정예예요!', a.line + ' · ' + a.answer],
  ambush: (side, who, count, warn) => [side + ' 굴에서 기습!', `${warn}초 뒤 ${who} ${count}마리가 튀어나와요 · 그 길 초소를 살펴봐요`],
  wantedFirst: ['현상수배가 나타났어요!', '금빛 고리 정예를 길의 4분의 3을 지나기 전에 쓰러뜨려요 · 도토리 비가 내려요'],
  wantedKill: amount => ['현상수배 처치! 도토리 +' + amount, '도토리 비가 내려요 · 대장 기술이 모두 준비됐어요'],
  wantedLost: ['현상수배가 달아났어요', '이제는 평범한 정예예요 · 다음엔 더 일찍 잡아요'],
  split: ['졸개가 튀어나왔어요!', '분열 정예가 쓰러지면서 졸개 3마리를 남겼어요'],
  // 3.2.0: the first ember patch of a run (박격포 불씨 포탄): it is the player's own fire, not a warning.
  ember: ['불씨 포탄: 내 박격포가 떨어뜨린 불이에요', '들어선 동물이 타요 · 내 초소와 대장은 안 다쳐요'],
};
// 3.6.0 대장 사냥 표식 · 숲의 선물 (sim/hunt.js; data/endless-pay.js mark and milestone): the endless forest's notices, and the gift's card sheet and
// waiting chip. `bonus` is the whole percent every leader now takes more (the leaderMark event's bonus × 100).
// A count of marks as said aloud: "두 개" (up to four, never split over two lines), then "5개".
const countOf = n => n >= 1 && n <= 4 ? ['한', '두', '세', '네'][n - 1] + '\u00a0개' : n + '개';
export const HUNT = {
  mark: (marks, bonus) => ['대장 사냥 표식 ' + marks + '개!', '이제 모든 대장이 ' + bonus + '% 더 아파해요 · 피버 · 불 통나무 가득'],
  // The first mark of a run says the rule (the notice is told once a run, as the other firsts).
  firstMark: bonus => ['대장 사냥 표식!', '대장을 쓰러뜨릴 때마다 표식이 쌓여요 · 다음 대장들이 ' + bonus + '%씩 더 아파해요'],
  // 빠른 사냥 (data/endless-pay.js mark.quick, quickRoad): a leader felled while the gold notch on its bar still shows leaves `add` marks. The notch
  // sits at its road's quick line and goes when the leader's road marker reaches it (ui/boss-hud.js), so the rule is told by the notch, never by the
  // leader's health. quickRule: the leader's card as it comes in, every time (a phone has no hover; also the notch's own title). firstQuick: the
  // first quick fall of a run, with the mark rule (it may be the run's first mark: then the plain rule is not told again later). The row's beat
  // says quickBeat. 3.6.0 review: a later quick fall's title carries the run's count, as the plain mark's does ('대장 사냥 표식 N개!'): the strip
  // never queues a title twice, so two quick falls a few seconds apart (a two-leader wave) showed one '+2' and swallowed the second notice.
  // firstQuick's title has no count: it is a teaching line that may wait a while (ui/endless.js MARK_RULE_NOTICE), and its rule stays true.
  quickRule: add => '금빛 눈금이 사라지기 전에 쓰러뜨리면 표식\u00a0' + countOf(add) + '!',
  quick: (add, bonus, marks) => ['빠른 사냥! 표식 +' + add + ' · 모두 ' + marks + '개', '이제 모든 대장이 ' + bonus + '% 더 아파해요'],
  firstQuick: (add, share) => ['빠른 사냥! 표식 +' + add, '금빛 눈금이 사라지기 전이라 ' + countOf(add) + '예요 · 표식마다 대장이 ' + share + '%씩 더 아파해요'],
  quickBeat: '빠른 사냥!',
  milestone: k => [k + '웨이브 이정표 · 숲의 선물!', '결단 카드가 든 카드 한 장을 골라요 · 카드 버튼을 눌러요'],
  sheet: '숲의 선물이 왔어요',
  sheetNote: k => k + '웨이브 이정표 · 카드 한 장을 골라요',
  chip: '숲의 선물',
};
// 3.6.0 겨울 황금 두꺼비 (data/constants.js TOAD): from stage 9 and the forest's 25th wave a toad is slick, and only the leader's hand
// catches it. The spawn line under the rule, the first slick toad's rule (told once a run, in its place), the king's, the first leap's
// toast, the catch (amount already formatted) and the escape. `spawn` is the line of a toad the towers can still hit. 3.6.0 review: the rule says
// the towers' attacks slip off it (the towers shoot cones, water, bees and light: 도토리 is the purse, not a shot).
export const TOAD_TEXT = {
  spawn: ['황금 두꺼비가 왔어요!', '초소가 잡으면 도토리가 쏟아져요'],
  slick: ['황금 두꺼비가 왔어요!', '초소는 못 맞혀요 · 대장이 달려가 잡아요'],
  firstSlick: ['두꺼비가 반질반질해졌어요!', '초소 공격이 미끄러져요 · 대장이 손으로 잡아요'],
  king: ['왕두꺼비가 왔어요!', '잡으면 도토리 세 배 · 대장이 달려가 잡아요'],
  leap: '폴짝! 앞질러 가서 잡아요',
  caught: (amount, king) => [king ? '왕두꺼비를 잡았어요!' : '개굴! 두꺼비를 잡았어요', '도토리 +' + amount],
  escape: '두꺼비가 집으로 갔어요 · 다음엔 먼저 달려가요',
  home: '황금 두꺼비를 놓쳤어요 · 도토리가 한가득이었는데!',
};
// The toad spawn event's lines: the rule the first time a run meets a slick toad, then the king's or the slick one's.
export const toadNotice = (e, first) => !e.slick ? TOAD_TEXT.spawn : first ? TOAD_TEXT.firstSlick : e.king ? TOAD_TEXT.king : TOAD_TEXT.slick;
// 3.6.0 review: the toad's lines that are wrong once it is caught or gone home (ui/index.js drops them then, waiting or showing): its spawn lines and
// the first leap's '폴짝! 앞질러 가서 잡아요'. The rule ('반질반질해졌어요') stays true, and stays.
export const toadStale = title => title === TOAD_TEXT.leap || title === TOAD_TEXT.slick[0] || title === TOAD_TEXT.king[0];
export const SKILL_BRIEF = {
  rally: r => `버튼이 없어요. 힘이 차고 적이 대장 가까이 오면 저절로 울려요: 모든 초소가 ${r.time}초 동안 ${percent(r.rate)}% 빨리 쏘고, 멈춘 초소가 깨어나요`,
  // 3.6.0: the log is thrown where the sim aims (combat.js logTarget), so the brief says where it lands, not which way to face.
  fireLog: () => '누르면 대장이 '+LOGROLL.throwReach+'m 안의 가장 가까운 보스나 가장 많이 모인 무리에 불 통나무를 던져요. 떨어진 자리에서 불길이 터지고, 통나무가 무리를 거슬러 굴 쪽으로 굴러가며 최대 체력의 '+percent(LOGROLL.pctHp)+'%를 깎고(보스는 '+percent(LOGROLL.bossPct)+'%) 길에 불을 남겨요',
};

export const ENEMY_INTRO = {
  elite: '왕관 쓴 정예 · 네 배 튼튼하고 더 세게 물어요 · 도토리도 세 배',
  plated: '갑옷 변종 · 도토리 투구와 나무껍질 갑옷을 둘렀어요. 갑옷이 3 더 단단하고 체력이 25% 많아요. 독·번개·박격포로 깨요.',
  mouse: '들쥐 · 굽잇길에 새총을 세워요.',
  weasel: '족제비 · 폭발 피해를 거의 받지 않아요. 새총, 그중에 연발 새총이 잘 맞혀요.',
  ant: '개미 떼 · 솔방울 피해를 절반만 받아요. 대포로 한꺼번에 막아요.',
  soldierAnt: '전투개미 · 투구를 쓴 개미 분대예요. 솔방울과 덫은 잘 안 들어가요. 여왕벌 독과 박격포, 번개 버섯으로 깨요.',
  mole: '두더지 · 땅속에 숨어도 낙엽 덫을 밟으면 튀어나와요.',
  snail: '달팽이 · 껍데기가 솔방울을 막아요. 대포로 막거나 벌집 독으로 껍데기를 깎아요.',
  raccoon: '너구리 · 도토리를 주워 가니 먼저 챙겨요.',
  crow: '까마귀 · 길 위로 날아와요. 새총, 그중에 연발 새총으로 막아요. 떼로 오면 민들레 홀씨포도 좋아요.',
  caterpillar: '애벌레 · 나비로 변하면 같은 굴에서 나비가 한 마리 더 날아와요. 연발 새총을 준비해요.',
  butterfly: '나비 · 대포와 번개가 닿지 않아요. 연발 새총으로 맞혀요.',
  glider: '날다람쥐 · 달리다가 발을 쫙 펴고 날아요. 새총은 날 때도 맞혀요.',
  beetle: '장수풍뎅이 · 벌집 독은 갑옷을 뚫고 갑옷을 깎아요. 그 뒤엔 새총도 덫도 잘 들어가요.',
  hedgehog: '고슴도치 · 구를 때는 솔방울이 잘 안 들어요. 번개 버섯이 가장 잘 통해요.',
  ladybug: '무당벌레 · 곁에 있는 적을 치료하니 먼저 막아요. 감전 버섯은 기절시켜서 치료를 멈춰요.',
  toad: '황금 두꺼비 · 도토리를 가득 품었어요 · 9스테이지와 끝없는 숲 25웨이브부터는 반질반질해서 대장이 달려가 손으로 잡아요.',
  // 3.3.0 손님 (data/visitors.js): the three that come as small squads, from stage 6, 14 and 18.
  hare: '산토끼 · 길 위를 폴짝폴짝 뛰어와요. 뛰는 동안은 낙엽 덫도 꿀도 닿지 않아요. 새총과 번개 버섯으로 바로 맞혀요.',
  skunk: '스컹크 · 맞으면 냄새 구름을 뿜어요. 구름 안의 초소는 한동안 느리게 쏴요. 멀리서 한 번에 잡거나 대장의 부메랑으로 잡아요.',
  bat: '박쥐 · 떼를 지어 지그재그로 날아와요. 하늘을 맞히는 초소만 닿고, 밤에는 더 빨라요. 민들레 홀씨포가 떼를 한꺼번에 맞혀요.',
  // 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"; sim/guests.js): each says its rule and the answer that works.
  dungBeetle: '쇠똥구리 · 눈덩이를 굴려 와요. 굴릴수록 눈덩이가 커지고, 공격은 눈덩이가 먼저 받아요. 굴 가까운 초소로 눈덩이가 작을 때 깨뜨려요. 대장의 불 통나무에 닿으면 바로 녹아요.',
  worm: '지렁이 · 센 한 방을 맞으면 둘로 갈라지고, 작아진 지렁이는 한 번 더 갈라져요. 대포·번개 버섯으로 한꺼번에 맞히거나 연발 새총으로 여러 번 맞혀요. 대장의 불 통나무는 그대로 들어가요.',
  waterDeer: '고라니 · 눈밭을 겅중겅중 달려요. 달리는 동안은 공격이 30%만 들어가요. 분수 물결·꿀·덫으로 붙잡으면 다 들어가고, 풀려난 뒤에도 잠깐 헐떡여요.',
  // 3.5.0 review: an ordinary hit never pauses the dig (sim/guests.js guestMove); the towers that reach the spot fell it there.
  badger: '오소리 · 길 한가운데 삽 표시에서 멈춰 곳간까지 땅굴을 파요. 다 파면 곳간을 세게 물어요. 삽 자리에 닿는 초소로 파는 동안 쓰러뜨려요. 얼리기·기절·밀치기나 대장이 곁에 서면 파기가 멈춰요.',
  treeFrog: '청개구리 · 마지막으로 맞힌 초소의 색으로 물들어요. 같은 색 초소의 공격은 35%만 들어가요. 다른 종류 초소가 번갈아 맞히면 다 들어가요. 대장의 부메랑은 늘 다 들어가요.',
  boar: '멧돼지 대장 · 우렁찬 소리로 초소를 놀라게 해요 · 곁으로 가서 깨워요.',
  moleking: '두더지 왕 · 표시된 초소가 흙에 묻혀요. 곁에 서서 파내요.',
  crowking: '까마귀 왕 · 도토리 더미를 낚아채요 · 날아오는 길가의 도토리를 먼저 주워요.',
  kingbeetle: '대왕 풍뎅이 · 껍데기가 깨지면 날개를 펴요 · 하늘을 지킬 초소도 세워요.',
  bear: '대왕 곰 · 발을 구르면 초소가 들썩여요 · 대장이 달려가서 깨워요.',
  antking: '개미왕 · 전투개미 분대를 낳고 곁의 개미를 북돋워요. 개미산 맞은 초소는 손길로 닦아요 · 독·박격포·번개로 갑옷을 깨요.',
  frostfox: '서리 여우 · 서리 자국 앞으로 뛰어요. 얼은 초소는 곁에 서서 깨요 · 반으로 갈라지면 깜빡이는 쪽이 가짜예요.',
  owl: '수리부엉이 · 어둠 원 안에선 초소 사거리가 절반이에요 · 새총·벌집·거울로 맞혀요. 밤 사냥 땐 하늘 초소만 닿아요.',
  hedgeking: '고슴도치 대왕 · 웅크리면 번개 말고는 안 들어가요 · 풀 때 가시 맞은 초소는 손길로 깨워요.',
  // 3.7.0 솔숲 (endless forest from wave 25): its two natives, from their rows' description and counter lines.
  swallow: '제비 · 빠르게 날다가 5초마다 내려와요 · 내려올 땐 대포도 덫도 닿아요.',
  eagle: '독수리 대장 · 날개 바람으로 뒤의 동물을 밀어 줘요 · 홀씨 그물 민들레에 걸리면 떨어져요.',
  // 3.8.0 봄숲 1막 · 버섯 개울 (2부 act 1, endless k97-120): the otter and its leader, from their rows' description and counter lines.
  otter: '수달 · 물에서 빨라요 · 젖은 수달엔 번개 버섯!',
  otterking: '수달 대장 · 잠수해서 숨었다가 앞으로 나와요 · 젖어 있으면 못 숨어요',
  // 3.9.0 봄숲 3막 · 꽃밭 (2부 act 3, endless k49-72): the salamander and its leader, from their rows' description and counter lines.
  salamander: '도롱뇽 · 미끌미끌한 자국을 남겨요 · 분수로 씻어요',
  mantis: '꽃사마귀 여왕 · 곁의 초소 둘을 멈추고 앞으로 뛰어요 · 허수아비가 대신 맞아요',
  // 4.0.0 풍차 언덕 (2부 act 4): the turtle and its leader, from their rows' description and counter lines (first words: track (a) owns them).
  turtle: '거북 · 놀라면 껍데기에 숨어요 · 덫으로 뒤집어요',
  stag: '큰뿔 사슴 · 뿔을 낮추면 곧 돌진해요 · 돌진 예고에 불 통나무를 던져요',
  // 6.0.0 the new animals: their words stand with their rules (data/v6/wild).
  ...WILD.spider.intro, ...WILD.fox.intro, ...WILD.tiger.intro,
};

// 3.4.0 (owner: "초소 2종류 발굴해봐"): the 초소 설명 says a little more about the two new families than their card line, because what
// they do is new: a puff that bursts in the sky, a bird that falls, a stand-in that falls for its neighbours and gets back up.
export const TOWER_BOOK = {
  // 3.4.0 review: ground animals take the puff's full damage; the flyers take more (not "덜 아파요" on the ground).
  dandelion: '하늘을 향해 홀씨 뭉치를 쏘아 올려요. 홀씨는 적 곁에서 펑 터져 둘레의 적을 함께 맞혀요. 땅 위 적도 똑같이 맞히고, 나는 적에게는 더 아파요. ' +
    '홀씨 그물에 걸린 새는 잠깐 땅에 내려앉지만, 대장·날다람쥐·산토끼는 떨어지지 않아요.',
  scarecrow: '대장이 초소를 기절시키거나 흙에 묻으려 하면, 곁의 초소 대신 허수아비가 맞고 쓰러져요. 쓰러진 허수아비는 잠시 뒤 다시 일어나고, ' +
    `수비대장이 곁에 가면 바로 일어나요. 딸랑이를 흔들면 놀란 적이 ${PERK_RULE.markTime}초 동안 더 아파요.`,
};

// 3.3.0 손님: the one-line hint the forecast gives for a road that brings a squad, by species (the face and its "×N" stand beside the road's other animals).
export const VISITOR_HINTS = {
  hare: '산토끼 무리 · 뛰는 동안은 덫도 꿀도 안 통해요: 새총·번개 버섯으로 바로 맞혀요',
  skunk: '스컹크 무리 · 맞으면 냄새 구름을 뿜어요: 멀리서 한 번에 잡거나 대장의 부메랑으로',
  bat: '박쥐 떼 · 지그재그로 날아와요: 민들레 홀씨포나 하늘을 맞히는 초소를 길 곁에',
  // 3.5.0
  dungBeetle: '쇠똥구리 무리 · 굴릴수록 눈덩이가 커져요: 굴 가까운 초소로 일찍 깨뜨리거나 불 통나무로 녹여요',
  worm: '지렁이 무리 · 센 한 방엔 둘로 갈라져요: 대포·번개 버섯으로 한꺼번에, 연발 새총으로 여러 번',
  waterDeer: '고라니 무리 · 달릴 땐 공격이 30%만 들어가요: 분수·꿀·덫으로 붙잡고 때려요',
  badger: '오소리 무리 · 삽 표시에서 곳간까지 땅굴을 파요: 삽 자리에 닿는 초소로 쓰러뜨리거나 얼리기·밀치기·대장으로 멈춰요',
  treeFrog: '청개구리 무리 · 맞힌 초소 색으로 물들어 그 초소엔 35%만: 다른 종류 초소를 섞어요',
};
// 3.5.0 the five guests' one-time rule toasts (sim/guests.js tell: a 'guestRule' event the first time a run meets the rule; the UI shows it like a
// resist notice), [title, line]. The frog's names the family it took the colour of (the caller hands in TOWERS[family].name). GUEST_BREACH is the
// badger's first breakout under the barn (a `leak` event with `breach`), with what it bit.
export const GUEST_RULES = {
  dungBeetle: ['눈덩이가 깨졌어요!', '쇠똥구리가 비틀거려요 · 굴 가까이에서 깨뜨릴수록 작아요'],
  worm: ['지렁이가 둘로 갈라졌어요!', '센 한 방보다 대포·번개 버섯이나 연발 새총이 잘 들어요'],
  waterDeer: ['고라니는 달릴 때 공격이 30%만 들어가요', '분수·꿀·덫으로 붙잡으면 다 들어가요'],
  badger: ['오소리가 땅굴을 파요!', '삽 자리에 닿는 초소로 쓰러뜨려요 · 얼리기·기절·밀치기나 대장이 곁에 서면 멈춰요'],
  treeFrog: name => [`청개구리가 ${name} 색으로 물들었어요`, '같은 종류 초소는 35%만 · 다른 종류 초소가 맞히면 다 들어가요'],
  // 4.0.0 풍차 언덕: the first 거북 of a run that hides in its shell (sim/enemies.js turtleTick tells it as a guest's rule).
  turtle: ['거북이 껍데기에 숨었어요', '덫으로 뒤집어요'],
};
// 6.0.0 in a new run the mice come as a mass (data/v6/waves.js): a sling that fells them one by one is the wrong lesson there. counter: the friend book, the loss card
// and the briefing (ui/briefing.js counterLine); intro: the first sighting; families: ENEMY_COUNTERS' order.
export const MOUSE6 = Object.freeze({ counter: '떼로 와요 · 대포나 꿀단지로 한꺼번에 쓸어요', intro: '들쥐 · 떼로 몰려와요. 굽은 길에 대포를 세워 봐요.', families: Object.freeze(['cannon', 'fountain']) });
export const GUEST_BREACH = bite => ['오소리가 곳간 밑을 뚫었어요!', '곳간 −' + bite + ' · 다음엔 삽 표시 자리를 막아요'];

// Fourth round: the towers that do work when a tower barely hurts an animal (the resist notice).
// The first unlocked family is the one the briefing and the notice name (briefing.js matchup), so the order matters. 3.4.0: the
// dandelion leads on the bat flock and follows on the other flyers; the scarecrow follows the damage answers of every leader that
// stops towers, so the line still names an attacker first.
export const ENEMY_COUNTERS = {
  mouse:['sling'], weasel:['sling','shroom'], ant:['cannon','fountain'], snail:['cannon','hive'],
  mole:['trap'], raccoon:['sling'], crow:['sling','hive','mirror','dandelion'], caterpillar:['sling','hive'],
  butterfly:['sling','hive','dandelion'], glider:['sling','hive'], beetle:['hive','shroom','mirror'], hedgehog:['shroom','trap'],
  ladybug:['shroom','sling'], soldierAnt:['hive','cannon','shroom'], toad:['sling'],
  hare:['sling','shroom'], skunk:['sling','mirror'], bat:['dandelion','sling','hive','mirror'],
  // 3.5.0: the 고라니's fountain first, so the briefing names the answer that holds it (sim/guests.js).
  dungBeetle:['sling','trap','cannon'], worm:['cannon','shroom','hive','fountain'], waterDeer:['fountain','trap','shroom'],
  badger:['sling','mirror','cannon'], treeFrog:['shroom','hive','cannon','sling'],
  boar:['sling','scarecrow'], moleking:['trap','scarecrow'],
  crowking:['sling','hive','dandelion','scarecrow'], kingbeetle:['hive','mirror','scarecrow'], bear:['mirror','sling','scarecrow'],
  antking:['hive','cannon','shroom','scarecrow'], frostfox:['sling','trap','scarecrow'], owl:['sling','hive','mirror','dandelion','scarecrow'],
  hedgeking:['shroom','sling','scarecrow'],
  // 3.7.0 솔숲: the swallow's rapid sling first (its row's counter line); the eagle's seed net, which grounds it and holds its gust back.
  swallow:['sling','cannon','dandelion','hive'], eagle:['dandelion','sling','hive','mirror'],
  // 3.8.0 버섯 개울: the shroom's shock on a wet otter first; the fountain wets the 수달 대장 so it cannot dive (it stops no tower: no scarecrow).
  otter:['shroom','fountain','sling'], otterking:['fountain','shroom','sling','hive'],
  // 3.9.0 꽃밭: the fountain washes the slime and hits a salamander harder; the queen stops towers, so the scarecrow follows the damage answers.
  salamander:['fountain','cannon','trap'], mantis:['sling','cannon','hive','scarecrow'],
  // 4.0.0 풍차 언덕: the hive's poison and the mirror pass a shelled turtle and the trap flips it; the stag stops no tower (first values: track (a)'s).
  turtle:['hive','mirror','trap'], stag:['sling','cannon','hive','mirror'],
  ...WILD.spider.beats, ...WILD.fox.beats, ...WILD.tiger.beats,
};

// 3.8.0 봄숲 1막 · 버섯 개울 (M2-build §3.a.2-3): the 수달 대장's words. A failed dive (sim/enemies.js otterking: the floating '첨벙!' and the
// briefing line), the first finale break of a run (ui/index.js phaseBreak), a visit's retreat at its break (sim/phase.js bossRetreat; `name` the
// leader's name) and the stage-4 finale's exit (view/index.js), and the band's word the first time a stage or a zone shows one (F4).
export const OTTER_TEXT = Object.freeze({
  splash: '첨벙!',
  splashLine: '젖어서 못 숨어요',
  firstBreak: Object.freeze(['한 칸 깼어요!', '이제 더 자주 숨어요']),
  retreat: name => name + (batchim(name) ? '이' : '가') + ' 둘러보고 돌아가요 · 다음 스테이지에 다시 와요',
  exit: '수달 대장이 배가 불렀어요 · 물장화를 두고 가요',
  shallows: '여울',
});
// 3.9.0 솔숲 (2부 act 2): the 독수리 대장's words. Its first finale break of a run (ui/index.js phaseBreak: it does not dive, so the otter's second
// line is not its) and the stage-8 finale's exit; GEAR_EXIT is the exit line by the gear a stage row leaves (row.gear).
export const EAGLE_TEXT = Object.freeze({
  firstBreak: Object.freeze(['한 칸 깼어요!', '도토리 비가 와요 · 멈춘 초소도 깨어나요']),
  exit: '독수리 대장이 배가 불렀어요 · 깃털 어깨받이를 두고 가요',
});
// 4.0.0 풍차 언덕 (2부 act 4): the 큰뿔 사슴's words. Its first charge warning of a run and a visit's arrival (ui/index.js bossAbility), the word that
// floats over it when a log fells it (view, '콰당!'), its slip in honey, its first finale break and the stage-15 finale's exit.
export const STAG_TEXT = Object.freeze({
  charge: Object.freeze(['큰뿔 사슴이 돌진해요!', '예고 중에 불 통나무 · 콰당 넘어져요']),
  visit: Object.freeze(['큰뿔 사슴이 둘러보러 왔어요!', '첫 막대가 깨지면 돌아가요']),
  down: '콰당!',
  slip: a => ['꿀에 미끄러졌어요!', `큰뿔 사슴이 ${a.slip.time}초 못 일어나요`],
  firstBreak: Object.freeze(['한 칸 깼어요!', '이제 더 자주 돌진해요']),
  exit: '큰뿔 사슴이 배가 불렀어요 · 바람개비를 두고 가요',
});
export const GEAR_EXIT = Object.freeze({ boots: OTTER_TEXT.exit, feather: EAGLE_TEXT.exit, basket: MANTIS_TEXT.exit, pinwheel: STAG_TEXT.exit });
// 4.0.0 봄 잔치: a leader's name in 2부 where it differs from its codex name (the HUD, the briefing's leader line, the loss screen); the codex
// keeps 1부's. enemyName(id, s): s is the state (2부: s.run.campaign 'spring'). The 봄곰's howl at its first 2부 break (sim/enemies.js howl).
export const SPRING_NAMES = Object.freeze({ bear: '봄곰' });
export const enemyName = (id, s, name) => (s?.mode === 'story' && s?.run?.campaign === 'spring' && SPRING_NAMES[id]) || name;
export const BEAR_HOWL = a => ['봄곰이 울부짖어요!', `동물들이 ${a.time}초 동안 빨라져요`];

export const TIPS = [
  '길이 굽은 곳에 새총을 세우면 들쥐를 더 오래 겨눌 수 있어요.',
  '빈 터 옆에서 초소 카드를 누르면 바로 지어져요.',
  '초소 옆에서 강화 비용과 효과를 확인해요.',
  '세 단계까지 키운 초소는 두 갈래 중 하나를 골라요.',
  '저격 망루는 수에 제한이 없어요. 여러 길을 겨눌 자리를 골라요.',
  '5단계에 도달하면 강화 룰렛이 돌아요. 그 뒤로는 별을 살 때마다 돌아요.',
  '수비대장은 달리면서도 가까운 적에게 도토리 부메랑을 던져요. 나갈 때도 돌아올 때도 맞혀요.',
  '대장이 흙더미 곁에 가면 두더지가 놀라 고개를 내밀어요.',
  '두더지는 다 함께 숨었다가 다 함께 고개를 내밀어요. 그때 새총이 맞혀요.',
  '보스가 초소를 멈추거나 흙으로 덮어도 길에 깔린 낙엽 덫은 그대로 터져요.',
  '대장이 지나는 길목의 초소 곁에 짚 허수아비를 세우면 기절과 흙 덮기를 대신 맞아요.',
  '낙엽 덫은 적이 들어오는 길목부터 깔려요. 웨이브가 시작되면 가득 채워져요.',
  '뒤집기 덫에 뒤집힌 적은 갑옷이 없는 것과 같아서 새총도 대포도 그대로 들어가요.',
  '꿀벌집 독이 쌓일수록 갑옷이 깎여요. 독을 맞은 적에게 새총과 덫도 잘 들어가요.',
  '얼음 샘에 언 적은 밤송이 대포를 더 세게 맞아요.',
  '굴에서 나온 길은 곳곳에서 합쳐져요. 합쳐진 길목에 초소를 세워요.',
  '까마귀는 길을 따라 그 위로 날아와요. 길마다 새총이나 벌집을 세워요.',
  '박쥐 떼가 몰려오는 길 곁에 민들레 홀씨포를 세워요. 홀씨가 하늘에서 펑 터져요.',
  '홀씨 그물로 떨어뜨린 까마귀는 대포와 번개 버섯도 맞혀요.',
  '애벌레가 나비로 변하면 같은 굴에서 나비가 한 마리 더 날아와요.',
  '분수에 젖은 적은 번개 피해를 더 받고, 번개가 젖은 적 사이로 더 튀어요.',
  '떨어진 도토리는 사라지지 않고 더미로 모여요. 너구리보다 먼저 챙겨요.',
  '너구리를 따라잡으면 자루에 담긴 도토리를 더 많이 돌려받아요.',
  '곰 발에 들썩이는 초소 곁에 잠깐 서면 다시 일을 시작해요.',
  '쓰러진 허수아비 곁에 수비대장이 가면 바로 일어나요.',
  '준비가 끝났다면 다음 무리를 일찍 불러 보너스를 받아요.',
  '미니맵을 누르면 숲 전체와 대장 주변을 번갈아 볼 수 있어요.',
  '왕관 쓴 정예를 돌려보내면 도토리를 세 배 받아요.',
  '불 통나무 버튼이 불꽃으로 빛나면 던질 적이 가까이 있어요. 보스 곁에서 누르면 보스에게 먼저 날아가요.',
];

// 3.8.0 봄숲 이야기 (M2-build §3.5): 2부's words on the title, its story cards, its briefing and its result. A stage's own words (name, intro, clear)
// are its row's (data/spring/chapters.js); these are the screens'. N is a stage number (batchim reads its last digit: '봄숲 5는').
const topic = word => word + (batchim(word) ? '은' : '는');
export const SPRING_TEXT = Object.freeze({
  start: '봄숲 이야기',
  resume: n => '이어 하기 · 봄숲 ' + n,
  waiting: n => topic('봄숲 ' + n) + ' 다음 업데이트에서 열려요',
  waitingSub: '기다리는 동안 지난 이야기를 해 봐요',
  restart: '처음부터 다시',
  replaceTitle: '기다리는 판을 지울까요?',
  replaceBody: n => '봄숲 ' + n + ' 판이 사라져요 · 다음 업데이트에서 못 이어요',
  replaceResume: '봄숲 이야기를 새로 시작할까요?',
  winter: '지난 이야기 · 겨울 곳간',
  endlessLocked: '1부나 2부를 끝까지 깨면 열려요',
  // The story cards at the first 2부 start (shown once): the three, the veteran's (a 1부 total on this device), then act 1's.
  cards: Object.freeze(['긴 겨울잠이 끝났어요. 몸이 굳어서 기술을 다시 익혀요.', '눈이 녹으면서 숲 모양이 바뀌었어요.', '깨어난 숲 친구들이 배가 고파요! 곳간을 지켜요.']),
  veteran: '겨울 곳간을 지킨 수비대장이에요 · 목도리에 금빛 도토리 핀!',
  act1: '눈이 녹아 개울이 불었어요 · 개울을 건너면 젖어요',
  // 3.9.0: a later act's start card, at its first stage's briefing once (ui/screens.js briefing).
  act2: '솔숲이 열렸어요 · 송진 냄새가 나요',
  head: (n, name) => '2부 · 스테이지 ' + n + ' · ' + name,
  // The deal line (ui/briefing.js dealLine): side '동쪽', at a head's word (data/spring/layout.js HEAD_WORD).
  dealFirst: side => '이번엔 ' + side + ' 굴이 먼저 열렸어요',
  dealFirstAt: (side, at) => '이번엔 ' + side + ' 굴이 먼저 · ' + at + '에 열렸어요',
  dealMoved: (side, at) => '이번엔 ' + side + ' 굴이 ' + at + '에 생겼어요',
  // 4.0.0 풍차 언덕: a burrow that moves between waves (data/spring/layout.js MOVES; ui/forecast.js): the chip while it is
  // coming, its detail (side '동쪽'), the banner's title once it moved (its line is dealMoved), and the briefing's rule line.
  moveChip: '굴 이사 · 다음 웨이브',
  moveDetail: side => '다음 웨이브에 ' + side + ' 굴이 이사 가요',
  moveTitle: '굴이 이사했어요!',
  moveRule: '이 언덕은 굴이 이사를 가요 · 한 웨이브 앞서 보여요',
  resting: '쉬는 초소 · 이번엔 굴이 멀어요 · 제값에 팔 수 있어요',
  advice: Object.freeze({ 1: plot => '여울 곁 빈 터(' + plot + ')에 번개 버섯을 세워요.',
    2: gift => '봄맞이 선물 · 도토리 ' + gift + '개를 받았어요. 청개구리엔 다른 종류 초소를 섞어요.',
    3: () => '수달 대장이 오면 여울 앞에서 맞혀요 · 젖으면 못 숨어요',
    4: () => '수달 대장 길의 마른 곳에 분수를 세워요 · 여울 위엔 꿀단지!',
    // 3.9.0 솔숲 (track a owns 5-8) and 꽃밭 (track b owns 9-12): one line each, no argument.
    5: () => '제비는 빨라요 · 하늘을 맞히는 초소를 섞어요',
    6: () => '왕관 쓴 정예는 단단해요 · 두꺼비는 수비대장이 잡아요',
    7: () => '독수리 대장이 둘러보러 와요 · 하늘 초소를 미리 세워요',
    8: () => '독수리 대장이 내려와요 · 하늘을 맞히는 초소를 모아요',
    9: () => '꽃 앞에서 친구들이 줄을 서요 · 한꺼번에 나올 때 대포로!',
    10: () => '현상수배 친구를 잡으면 상을 받아요',
    11: () => '꽃사마귀 여왕이 초소를 멈춰요 · 허수아비를 곁에 세워요',
    12: () => '여왕이 뛰어도 꿀 위에선 붙잡혀요 · 꿀단지를 던져요',
    // 4.0.0 풍차 언덕 and 봄 잔치 전날 (track a).
    13: () => '거북이 숨으면 덫으로 뒤집어요 · 벌집 독은 그대로 아파요',
    14: () => '오소리는 삽 표시에서 땅굴을 파요 · 큰뿔 사슴이 둘러보러 와요',
    15: () => '돌진 예고가 뜨면 불 통나무를 던져요 · 꿀 위에선 미끄러져요',
    16: s => s?.run?.v6 ? '봄곰은 남은 체력만큼 물어요 · 모든 초소를 모아요' : '봄곰이 곳간에 닿으면 끝나요 · 모든 초소를 모아요' }),
  masterRule: '대장 규칙 · 수달 대장은 막판에 달리지 않아요 · 대신 물속으로 숨어요',
  // 3.9.0: by the gear a stage row gives (row.gear, data/gear.js): the result's line and where it is first worn.
  gear: Object.freeze({ boots: '이번에 얻은 것 · 물장화', feather: '이번에 얻은 것 · 깃털 어깨받이', basket: '이번에 얻은 것 · 꽃 바구니',
    pinwheel: '이번에 얻은 것 · 바람개비' }),
  gearNext: Object.freeze({ boots: '솔숲에서 처음 신어 봐요', feather: '꽃밭에서 처음 달아 봐요', basket: '풍차 언덕에서 처음 메 봐요',
    pinwheel: '봄 잔치 전날에 처음 꽂아 봐요' }),
  // 3.9.0: the briefing's forest gift (ui/briefing.js forestGiftLine; SEQUEL F8) and its keystone note at stages 9 and 13.
  forestGift: '새 숲 선물이 왔어요 · 카드 한 장을 골라요',
  forestKeystone: '결단 카드도 한 장 들어 있어요',
  toTitle: '제목 화면',
  record: '봄숲',
  recordBest: n => '스테이지 ' + n + ' 클리어',
  shallows: Object.freeze({ title: '여울', body: '길이 개울을 건너는 얕은 물이에요.', icon: 'jet' }),
  // 3.9.0 꽃밭: act 3's start card, once at stage 9's briefing (ui/screens.js reads SPRING_TEXT['act' + act]).
  act3: '꽃밭에 꽃이 피었어요 · 배고픈 친구들이 꽃 앞에서 줄을 서요',
  // 4.0.0 풍차 언덕: act 4's start card (stage 13), the last stage's card (stage 16, once), and stage 16's ground (ui/briefing.js, the gathering).
  act4: '풍차 언덕엔 바람이 세요 · 굴이 자꾸 이사를 가요',
  final16: '봄곰이 깼어요 · 숲에서 제일 배고파요!',
  gathering: '지나온 숲이 모두 모였어요 · 여울, 송진, 꽃이 한 길씩 있어요',
  // 4.0.0 봄 잔치: the 2부 finale's result (ui/screens.js result), its festival's three cards (the third by whether the endless forest was open when
  // the run started) and the title's notice once the first 2부 clear opened the endless forest.
  finale: Object.freeze(['봄숲 이야기를 다 지켰어요!', '수비대장 덕분에 봄 잔치가 열렸어요']),
  festival: Object.freeze({ title: '봄 잔치', cards: Object.freeze(['봄곰이 도토리 바구니를 안고 웃어요.', '숲 친구들이 모두 모여 봄 잔치를 열어요.']),
    opened: '고마워요, 수비대장! 이제 끝없는 숲이 열렸어요.', open: '고마워요, 수비대장! 끝없는 숲에도 봄이 와요.' }),
  endlessOpened: '끝없는 숲이 열렸어요! · 제목 화면에서 들어가요',
});

// 3.8.0 봄숲 아기 다람쥐 (M2-build §3.b, sim/events.js): the HUD's lines for the lost baby squirrel, 2부 and the endless forest alike.
export const EVENT_TEXT = Object.freeze({
  start: Object.freeze(['아기 다람쥐가 길을 잃었어요!', '수비대장이 달려가 데려와요']),
  card: Object.freeze(['데려왔어요!', '카드 한 장']),
  pouch: Object.freeze(['데려왔어요!', '도토리 주머니']),
  lost: '다음엔 먼저 가 봐요',
});

export const HOWTO = [
  { title: '움직이기', body: '화면을 누른 채 끌거나 방향키로 걸어요. 대장이 가까운 적에게 도토리 부메랑을 던져요.', icon: 'move' },
  { title: '도토리 줍기', body: '떨어진 도토리 곁으로 가면 주머니에 쏙 들어와요. 도토리는 사라지지 않고 더미로 모여요.', icon: 'coin' },
  { title: '초소 세우기·키우기', body: '빈 터 옆에 서면 초소 카드가 떠요. 카드를 누르면 바로 지어져요. 자리를 뜨거나 강화하기 전에 다른 카드를 고르면 처음 낸 값을 돌려받고 새 초소 값만 내요. 초소 옆에서 강화(U)를 눌러 키워요.', icon: 'build' },
  { title: '갈래 고르기', body: '세 단계까지 키우면 초소 옆에서 갈래를 골라요. 다음 두 단계는 고른 모습으로 자라요. 첫 별은 5단계 강화보다 조금 비싸고, 다음 별부터 값이 더 올라요.', icon: 'branch' },
  { title: '숨은 적·나는 적·갑옷', body: '두더지는 다 함께 숨었다가 고개를 내밀어요. 낙엽 덫을 밟으면 퐁 튀어나와요. 날면 연발 새총이나 민들레 홀씨포로 맞히고, 갑옷은 벌집 독으로 깎아요.', icon: 'target' },
  { title: '응원·꿀단지·불 통나무', body: `대장이 곁에 있으면 초소가 빨라져요. 꿀단지(F)로 무리를 늦추고, 스테이지 ${SKILL_CHAPTER.ult}부터 힘이 차면 가까운 무리에 불 통나무(Space)를 던져요. 응원 나팔은 버튼이 없고, 힘이 차면 저절로 울려요.`, icon: 'fireLog' },
];

// 6.0.0 the same page for a new run: what the new rules changed, in the order a player meets it. An old save and the endless forest read HOWTO. The screens lay
// it over HOWTO by title (`instead`) and add the rest behind.
export const HOWTO6 = {
  instead: {
    '초소 세우기·키우기': '빈 터 옆에 서서 초소 카드를 누르면 바로 지어져요. 네 번째 초소부터는 지을 때마다 새 초소 값이 올라요. 같은 초소는 셋째부터 짓는 값도 키우는 값도 비싸져서, 골고루 섞는 편이 이득이에요. 하나 더 지을지, 있는 걸 키울지 골라 봐요.',
    '갈래 고르기': `세 단계까지 키우면 갈래를 골라요. 첫 별은 아주 싸고, 별 ${AWAKEN.at[0]}개면 초소가 깨어나 새 힘을 써요. 별 ${AWAKEN.at[1]}개면 한 번 더 깨어나요. 7번째와 10번째는 둘 중 하나를 고르는 큰 별이에요.`,
  },
  more: [
    { title: '대장 동물이 쓰러지면', body: '마지막 웨이브의 대장 동물은 크게 휘청이면 떼를 불러요. 그래도 대장 동물만 쓰러뜨리면 들판에 남은 동물이 모두 와르르 넘어져요. 떼를 막을지, 대장 동물부터 칠지 골라요.', icon: 'boar' },
    { title: '먼지 떼', body: '개미와 들쥐는 흙먼지를 일으키며 굴러와요. 먼지 속에선 잘 안 맞아요. 길을 막거나 꿀단지, 샘물로 먼지를 걷어 내면 한꺼번에 쓸 수 있어요.', icon: 'ant' },
    { title: '길막', body: '길에 가만히 서면 작은 동물이 수비대장 앞에 쌓여요. 머리 위의 둥근 눈금이 다 닳기 전에 비켜서면 모두 넘어지고 도토리도 두 배로 나와요. 너무 오래 버티면 떼에 밀려나고, 그 떼가 확 달려가요.', icon: 'move' },
    { title: '꿀범벅', body: '꿀단지로 20마리 넘게 덮으면 다음 꿀단지가 금방 돌아와요. 많이 덮을수록 더 빨라요. 대장 동물이 휘청일 때 맞히면 크게 아파해요.', icon: 'honey' },
    { title: '문 앞에서 버티기', body: '문에 닿은 동물은 잠깐 문을 갉다가 도토리를 가져가요. 그 사이에 쓰러뜨리면 하나도 안 뺏겨요. 수비대장이 곁에 서 있으면 문이 더 오래 버텨요.', icon: 'barn' },
    { title: '싹쓸이 선물과 합체', body: '큰 떼를 한 방에 반 넘게 쓸면 선물 꾸러미가 나와요. 받을 카드가 있으면 합체에 가까운 카드가 오고, 없으면 도토리가 쏟아져요. 카드와 잘 맞는 초소에 별을 주면 둘이 합체해서 훨씬 커져요. 합체할 때마다 다음 합체에는 별이 더 들어요.', icon: 'evolve' },
    { title: '꼬리 뛰기', body: '웨이브 끝에 남은 몇 마리는 문으로 냅다 뛰어요. 마지막까지 길을 봐 줘요.', icon: 'rush' },
    { title: '겹쳐 부르기', body: '동물이 남아 있을 때 다음 웨이브를 부르면 도토리를 바로 받고 꿀단지와 통나무도 빨리 차요. 많이 남았을수록 더 받아요.', icon: 'coin' },
  ],
  aim: '겨냥 버튼을 누를 때마다 가장 몰린 곳, 곳간에 가까운 적, 최대 체력이 높은 적, 초소에 가까운 적, 곳간에서 먼 적 순서로 바뀌어요. 가장 몰린 곳은 여럿을 한꺼번에 때리는 초소에만 있어요.',
};

// 3.2.2 (audit D14) the 안내서's 겨울 규칙 page: what the winter and the late stages add, one entry each, written from the data so the words follow the numbers
// (ABILITIES.mortar, ROAR, LAST_STAND, TWIST, TILT, SUPPLY, PERK_RULE). { title, body, icon }; the page lists them in this order.
const ember = ABILITIES.mortar;
export const WINTER_BOOK = Object.freeze([
  { title: '불씨 포탄', icon: 'mortar',
    body: `박격포 갈래가 별 ${AWAKEN_AT[0]}개를 모으면 깨어나요(각성). ${ember.text[0]}. 별 ${AWAKEN_AT[1]}개(각성 Ⅱ)가 되면 ${ember.text[1]}. 불씨는 내 박격포가 놓은 불이에요: 내 초소와 대장과 도토리는 다치지 않고, 붉거나 주황빛 동그라미는 적이 보내는 경고예요.` },
  { title: '대장의 함성', icon: 'boar',
    body: `대장이 살아 있는 동안 같은 웨이브의 보통 동물이 ${percent(ROAR.mult - 1)}% 빨라져요. 대장이 쓰러지거나 곳간에 닿으면 끝나요. 대장 발밑의 부드러운 빛이 그 표시예요. 대장부터 잡아요.` },
  { title: '마지막 질주', icon: 'rush',
    body: `곰을 뺀 대장은 체력이 ${percent(LAST_STAND.at)}% 아래로 내려가면 ${LAST_STAND.brace}초 멈춰 서서 숨을 골라요(머리 위 '!', 앞길에 이어지는 색 점: 달릴 길이에요). 그다음 ${LAST_STAND.run}초 동안 제 걸음의 ${LAST_STAND.mult}배로 달려요. 초속 ${LAST_STAND.cap}m가 한계이고, 대장마다 한 번뿐이에요. 꿀단지와 통나무로 막고 느리게 해요. 곰은 대신 화가 나요.` },
  { title: '겨울 징조와 눈보라', icon: 'omenTwist',
    body: `스테이지 ${SURPRISE_FROM}부터 스테이지마다 겨울 징조가 하나 걸려요(위쪽 칩). ${TWIST.wave}번째 웨이브부터는 눈보라가 하나 더 겹쳐요. 그 앞 카운트다운은 ${TWIST.breather}초 더 길어요: 그 틈에 초소를 손보거나, 서둘러 불러 보너스를 받아요. 눈보라의 이름과 규칙은 그때 알려 줘요.` },
  ...TILT_OMENS.map(id => ({ title: OMENS[id].name, icon: OMENS[id].icon, body: {
    skyfog: `날 수 있는 동물(까마귀·나비·날다람쥐)의 체력이 +${percent(TILT.skyHp - 1)}%예요. 하늘을 겨누는 연발 새총·민들레 홀씨포·벌집·햇살 거울이 빛나요.`,
    ironsnow: `갑옷이 이미 있는 동물의 갑옷이 +${TILT.ironArmor}예요. 약한 공격은 더 막히니 센 한 방이나, 갑옷을 깎는 방어↓(벌 독·번개·박격포)가 필요해요.`,
    swarmnight: `들쥐·개미·전투개미 같은 작은 무리의 체력이 +${percent(TILT.swarmHp - 1)}%예요. 한 마리씩 때리는 것보다 범위 공격이 좋아요. 덩치 큰 동물은 그대로예요.`,
    meltroad: `${TILT.meltAfter}초 동안 맞지 않은 동물은 초당 체력 ${percent(TILT.meltRate)}%를 채워요. 쉬지 않고 때리는 초소와 계속 붙들어 두는 느려짐이 좋아요.`,
  }[id] })),
  { title: '겨울 보급', icon: 'acorn',
    body: `스테이지 ${SURPRISE_FROM}부터 스테이지가 시작할 때마다 카드 ${SUPPLY.picks}장을 공짜로 골라요. ${PERK_RULE.cards}장 가운데 결단 카드가 ${SUPPLY.keystones}장은 꼭 들어 있어요. 마음에 안 들면 다시 뽑기가 스테이지마다 ${PERK_RULE.rerolls}번 있어요.` },
  // 3.6.0 겨울 황금 두꺼비 review: the winter rule the toad follows (data/constants.js TOAD), for a player who missed its notices.
  { title: '반질반질 황금 두꺼비', icon: 'toad',
    body: `스테이지 ${TOAD.storyFrom}부터(끝없는 숲은 ${TOAD.endlessFrom}번째 웨이브부터) 황금 두꺼비가 반질반질해져요. 초소도 덫도 꿀도 불도 미끄러져서 닿지 않아요. 대장이 달려가 손으로 잡으면 도토리가 ${TOAD.catchMul}배로 쏟아지고, 왕관 쓴 왕두꺼비는 그 ${TOAD.king}배예요. 대장이 다가가면 앞으로 폴짝 뛰니 앞질러 가서 기다려요. 길이 모두 만나는 곳 앞에서는 집으로 돌아가요.` },
  { title: '결단 카드', icon: 'evolve',
    body: `스테이지 ${PERK_RULE.keystoneFrom}부터 나오는 특별한 카드예요(끝없는 숲에서는 ${ENDLESS_PAY.keystoneFrom}번째 웨이브부터). 좋은 점과 나쁜 점이 한 장에 함께 적혀 있어요: 대개 한 초소 갈래를 크게 키워 주고 다른 곳이 조금 약해져요. 지금 키우는 초소와 맞는 카드를 골라요.` },
]);
// v2.2 star upgrades (별 강화): what each roulette result is called on the reel's caption and in the tower panel.
export const STAR_RESULT = { dmg: '공격', rate: '공격 속도', range: '사거리', crit: '치명타', slow: '감속', refund: '돌려받기',
  preyDamage: '사냥 본능', blastRadius: '넓은 폭발', trapStock: '여분의 덫',
  wetTime: '오래가는 물방울', swarmSize: '벌떼', chainTargets: '갈래 번개', beamHeat: '빠른 가열',
  // 3.4.0 the dandelion's and the scarecrow's family traits. 3.4.0 review: the scarecrow's is the 짚 울타리 (one more tower sheltered),
  // not the spec's 오뚝이 (stands up sooner), which WARD.minStraw left with nothing to do at Lv5, where the stars are.
  fluffRadius: '솜털 홀씨', strawCover: '짚 울타리' };
const traitEffect = {
  preyDamage: n=>'특화 대상 피해 배율 +'+n, blastRadius: n=>'포탄 폭발 반경 +'+n+'m',
  trapStock: n=>'설치 한도 +'+n+'개',
  wetTime: n=>'젖음·감속 +'+n+'초', swarmSize: n=>'벌 +'+n+'마리',
  chainTargets: n=>'연쇄 대상 +'+n+'마리', beamHeat: n=>'가열 속도 +'+percent(n)+'%',
  fluffRadius: n=>'홀씨 터지는 반경 +'+n+'m', strawCover: n=>'지키는 초소 +'+n+'곳',
};
export const isStarTrait = key=>Object.hasOwn(traitEffect,key);
// 3.4.0 the tower panel's words for the two new families (sim/towers.js describe), from the model's numbers (stars, cards and the hill
// already in them): what a scarecrow keeps and how long it lies fallen (while it lies, the seconds left and the hero's quick fix), and
// how long a seed net holds a bird down.
const tenths = n=>Math.round(n*10)/10;
// 3.4.0 review: a scarecrow's build card says what it is for, not a damage forecast: its rattle's chip damage ranked it above the
// sling on stage 1 although a lone scarecrow kills nothing.
export const wardCard = b=>'곁 '+tenths(b.guard)+'m 초소 '+b.cover+'곳을 지켜요 · 놀란 적 +'+percent(b.scare)+'%';
export function wardWords(b, straw = 0) {
  if (straw > 0) return ['쓰러졌어요 · '+Math.ceil(straw)+'초 뒤 일어나요', '수비대장이 곁에 가면 바로 일어나요'];
  const extra = b.ring ? '풍경 '+tenths(b.ring)+'m 안 멈춘 초소를 깨워요' : b.taunt ? '속은 대장이 받는 피해 +'+percent(b.taunt)+'%'
    : '놀란 적이 받는 피해 +'+percent(b.scare)+'%';
  return ['곁 '+tenths(b.guard)+'m 안의 초소 '+b.cover+'곳을 지켜요', '쓰러지면 '+tenths(b.restraw)+'초 뒤 일어나요', extra];
}
export const groundWords = b=>'홀씨에 걸린 새는 '+tenths(b.ground)+'초 동안 땅에 내려와요';
function starGain(key,value) {
  if (isStarTrait(key)) return STAR_RESULT[key]+' · '+traitEffect[key](Number(value.toFixed(2)));
  return STAR_RESULT[key]+' +'+percent(value)+(key==='crit' || key==='slow' ? '%p' : '%');
}
// A tower's results added up: '공격 +40% · 속도 +15% · 돌려받기 1번' ('' before the first star).
export function starLine(bonus, refunds = 0) {
  const parts = Object.keys(STAR_RESULT).filter(key => key !== 'refund' && bonus?.[key] > 0)
    .map(key => starGain(key,bonus[key]));
  if (refunds > 0) parts.push('돌려받기 ' + refunds + '번');
  return parts.join(' · ');
}
// 6.0.0 떼, 각성, 곳간 앞의 위험 (ui/index.js, ui/forecast.js). `road`: the road's name ('북쪽 길'), `who`: the animal's.
export const HORDE_TEXT = {
  // (No seconds: the notice may wait its turn and stands a while, and a number that does not count is a wrong one. The mouth itself shows how near they are.)
  warn: (road, who, count) => [who + ' 떼 ' + count + '마리!', road + '에서 곧 우르르 몰려와요'],
  // The first dust of a run: the road joins the title, for its own line teaches (DUST_TEXT.first).
  first: (road, who, count) => road + ' · ' + who + ' 떼 ' + count + '마리!',
  line: (road, who, count) => road + '에 ' + who + ' 떼 ' + count + '마리',
  twin: '서로 다른 두 무리가 함께 와요',
  tag: count => '떼 ' + count,
  near: count => '문 앞 ' + count + '마리!',
  bite: ['곳간이 물렸어요 −', '곳간이 크게 털렸어요 −', '곳간이 왕창 털렸어요! −'],
  awakening: name => '각성! ' + name,
  cover: roads => roads + '쪽 길을 지켜요',
  noRoad: '이 터는 길이 멀어요',
};
// 6.0.0 a new run's leader rules (data/v6/threat.js bossBite, the stagger), each told once a run as it first happens, and the card's own short line.
export const LEADER6 = {
  rule: '곳간에 닿기 전에 많이 깎아요',
  bite: ['대장 동물은 남은 체력만큼 물어요', '많이 깎아 두면 곳간을 조금만 잃어요'],
  roar: ['대장 동물이 있는 무리는 더 빨라요', '대장 동물부터 잡아요!'],
  stagger: ['대장 동물이 휘청! 지금 때려요', '체력이 4분의 1씩 줄 때마다 휘청거려요'],
  dazed: '휘청!',
  escort: ['대장 동물이 부하를 불러요!', '대장 동물을 잡으면 그만 와요'],
  // 와르르 마무리 (sim/finale.js): he calls his crowd; the first time the field goes with him.
  call: ['대장 동물이 떼를 불러요!', '대장 동물을 쓰러뜨리면 모두 와르르 넘어져요'],
  fall: ['대장 동물이 쓰러지니 모두 와르르!', '굴에 남은 동물은 집으로 돌아갔어요'],
  rout: ['대장 동물이 쓰러졌어요!', '놀란 동물들이 넘어졌어요 · 지금 쓸어요'],
};
// 6.0.0 the late stages' six shapes (data/v6/waves.js SHAPE), one line on the stage's card.
export const SHAPE_LINES = {
  hidden: { icon: 'snail', text: '껍데기 뒤에 숨은 떼 · 단단한 줄 뒤에 작은 동물이 잔뜩 따라와요' },
  rush: { icon: 'weasel', text: '내달리는 날 · 빠른 동물이 떼로 와요. 느리게 하는 초소를 믿어요' },
  twins: { icon: 'boar', text: '대장이 여럿 · 작은 대장들이 저마다 다른 길로 와요' },
  night: { icon: 'crow', text: '땅속과 하늘 · 두더지 떼와 까마귀 떼가 번갈아 와요' },
  siege: { icon: 'beetle', text: '끝없는 껍데기 줄 · 갑옷을 깎는 초소가 제일 바빠요' },
  storm: { icon: 'warn', text: '폭풍 전 고요 · 조용하다가 갑자기 사방에서 몰려와요. 도토리를 모아 둬요' },
};
// 6.0.0 the loss screen (ui/loss.js): a leader's reason and the one tip.
export const LOSS_TEXT = {
  head: '곳간을 이렇게 잃었어요',
  leader: left => left == null ? '많이 깎아 둘수록 덜 물어요' : left <= 20 ? '체력이 ' + left + '%만 남았어요 · 조금만 더!' :
    left >= 99 ? '거의 안 다친 채로 왔어요 · 많이 깎아 둘수록 덜 물어요' : '체력이 ' + left + '% 남은 채로 왔어요 · 더 깎아 두면 덜 물어요',
  spare: n => '안 쓴 도토리가 ' + n + '개 남았어요. 초소를 더 세우고 키워요.',
  few: n => n ? '초소가 ' + n + '곳뿐이었어요. 길마다 나눠서 더 세워 봐요.' : '초소를 하나도 안 세웠어요. 길이 굽은 곳부터 세워 봐요.',
  boss: '대장 동물이 제일 많이 가져갔어요. 꿀단지로 붙잡고 여러 초소로 함께 때려요.',
  air: '하늘로 많이 빠져나갔어요. 하늘을 맞히는 초소를 늘려 봐요.',
  horde: '작은 동물 떼에 뚫렸어요. 한꺼번에 여럿 맞히는 초소를 굽은 길에 세워 봐요.',
  door: '문 앞까지 온 동물이 많았어요. 곳간 가까이에도 초소를 세워 봐요.',
  // Every site is taken: one of the towers by the barn that cannot answer what came gives its place to one that can (ui/loss.js lossSwap).
  swap: (from, to) => '곳간 옆 ' + from + ' 하나를 ' + ro(to) + ' 바꿔 봐요. 지금은 제값에 팔 수 있어요.',
  grow: '곳간 가까운 초소부터 별을 줘 봐요. 꿀단지와 길막으로 시간을 벌어요.',
  stars: n => '별 강화 ' + n + '번을 마쳤어요',
  restart: '초소는 그대로 · 쓴 도토리는 다시 모아요',
};
// 6.0.0 the four features of docs/V6.md section 12: a block a worker.
// dust
export const DUST_TEXT = {
  // The animals that run in dust (the small ones): their first warning of a run says the rule.
  runs: who => who === 'ant' || who === 'mouse',
  first: '먼지 속에선 거의 안 맞아요! 길막·꿀단지·샘물로 걷어요',
  horde: who => who + ' 떼',
  ball: '먼지 떼',
};
// hands
export const HANDS_TEXT = {
  hold: '길에 멈춰 서면 작은 동물이 못 지나가요',
  // Over his head while his strength runs out, until he has stepped away in time twice.
  step: '지금 비켜요!',
  far: '꿀단지를 던질 동물이 멀어요',
  door: ['문을 갉고 있어요!', '곁에 가면 더 오래 버텨요'],
};
// combine
export const COMBINE_TEXT = {
  gift: '한 방 싹쓸이 선물!',
  free: '공짜로 한 번 다시 뽑기',
  blow: '한 방 싹쓸이!',
  paid: coins => '꾸러미에서 도토리 +' + coins,
  now: '합체!',
  maybe: n => '별 ' + n + '개면 합체',
  twin: '거울 둘이면 합체',
  again: '합체 중',
  // The offer's line under the card, beside the tower's picture: [a word, what the two become]. And 내 카드's, while the tower still sleeps.
  into: name => ['이 초소와', name],
  later: name => ['별을 주면', name],
  more: name => ['더 세져요', name],
  wants: (tower, name, need) => tower + ' 별 ' + need + '개면 ' + name,
  star: '별을 주면 합체!',
  left: (name, n) => name + '까지 별 ' + n + '개',
  pair: '가까이 거울이 하나 더 있으면 합체!',
  made: name => '합체! ' + name,
  link: (from, to) => '이어졌다! ' + from + ' → ' + to,
};
// feel
export const FEEL_TEXT = {
  ready: '준비 끝!',
  waits: full => full ? '팔면 제값 그대로' : '천천히 준비해요',
  swap: '이 초소를 바꿔 봐요', swapFar: '바꿀 초소', door: '문 앞',
  shop: '이제부터 첫 웨이브 전에는 초소를 제값 그대로 팔 수 있어요. 하나라도 팔면 시계가 멈추니, 이번 동물들에 맞게 바꿔 봐요.',
  dare: coins => '지금 불러요 +' + coins,
  prize: (field, secs, pot, log) => [field + '마리 남음', secs && secs + '초 뒤 시작', pot ? '꿀단지 −' + pot + '초' : log && '통나무 +' + log + '%'].filter(Boolean).join(' · '),
  dared: '겹쳐 불렀어요!',
  paid: (coins, pot, log) => ['도토리 +' + coins, pot && '꿀단지 −' + pot + '초', log && '통나무 +' + log + '%'].filter(Boolean).join(' · '),
  waveOver: (n, bonus) => n + '웨이브는 다 막았어요 · 도토리 +' + bonus,
  road: n => '여기로 ' + n + '마리 왔어요',
  lostRoad: (road, n) => road + '로 ' + n + '마리가 들어왔어요. 다시 할 때 그 길을 표시해 줄게요',
  close: '아슬아슬했어요',
  left: (name, pct) => pct <= 40 ? name + ', 체력이 ' + pct + '%밖에 안 남았었어요' : name + ' · 남은 체력 ' + pct + '%',
  biggest: '한 번에 가장 많이',
  times: n => '×' + n,
  record: '신기록!',
  moment: '최고의 순간',
  saved: n => n > 1 ? '문 앞에서 ' + n + '번 막았어요' : '문 앞에서 막았어요',
  formed: name => '합체 · ' + name,
  blown: n => n > 1 ? '한 방 싹쓸이 ' + n + '번' : '한 방에 싹 쓸었어요',
  next: '다음 목표',
  goals: {
    leader: name => '다음 목표 · 문 앞에서 ' + name + ' 쓰러뜨리기',
    form: ({ name, left, pair }) => '다음 목표 · ' + name + (pair ? ' (거울 하나 더!)' : left ? '까지 별 ' + left + '개' : ' 만들기'),
    forms: ({ made, of }) => '다음 목표 · 합체 모으기 ' + made + '/' + of,
    clean: n => '다음 목표 · 한 마리도 놓치지 않기 (이번엔 ' + n + '마리)',
    fewer: n => '다음 목표 · 놓친 친구 ' + n + '마리 아래로',
    sweep: n => '다음 목표 · 한 번에 ' + n + '마리 쓸기',
  },
};
