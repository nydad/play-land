import { CHAPTERS } from './chapters.js';
import { SKILL_CHAPTER } from './constants.js';

export const STORY = {
  tagline: '첫눈이 올 때까지, 다람쥐 마을의 도토리를 지켜요!',
  chapters: CHAPTERS.map(({ intro, clear }) => ({ intro, clear })),
  finale: [
    '꼬르륵! 대왕 곰이 배를 문지르며 풀썩 앉아요.',
    '수비대장이 도토리를 한 바구니 건네요. 곰은 한 알을 오독 씹고 활짝 웃어요.',
    '곰이 바구니를 꼭 안고 겨울잠을 자러 가요.',
    '소복소복, 첫눈이 내려요. 마을 친구들이 곳간 앞에서 도토리 축제를 열어요!',
  ],
  lost: '곳간을 지키지 못했어요. 괜찮아요, 다시 지켜 봐요!',
  bossRule: '보스가 곳간에 닿으면 크게 털려요!',
  bearRule: '곰이 곳간에 닿으면 져요!',
};

// v2.1 chapter briefing and boss notices: each boss's gimmick in one sentence, and the two new hero skills.
// The numbers come from the data (ENEMIES[].ability, RALLY) so the words follow the tuning.
export const BOSS_GIMMICK = {
  boar: a => `포효하면 ${a.roarRadius}m 안 초소가 ${a.stun}초 멈추고, 곧장 돌진해요`,
  moleking: a => `흙에 덮일 초소가 ${a.warn}초 전에 보여요. 최대 ${a.bury}곳이 묻히고, 체력이 절반이면 다른 길로 두더지 ${a.flankCount}마리가 와요`,
  crowking: a => `내려올 때마다 울어서 ${a.screechRadius}m 안 초소를 ${a.stun}초 멈추고, 도토리 더미를 낚아채요`,
  kingbeetle: a => `껍데기가 깨질 때마다 충격파로 ${a.shock}m 안 초소를 ${a.stun}초 멈추고, 반쯤 다치면 날아올라요`,
  bear: a => `발을 구르기 ${a.warn}초 전에 초소 ${a.slamCount}곳을 겨눠요. 크게 다치면 개미 떼를 불러요 · 곳간에 닿으면 져요`,
};
// v2.1 mid-chapter crunch (src/data/waves.js `crunch`): the forecast label, and the wave-start notice that says where it comes from.
export const CRUNCH = {
  pack: { name: '왕관 무리', title: () => '왕관 무리가 와요!', line: (who, road) => `왕관 쓴 ${who}가 ${road}로 함께 달려와요` },
  pincer: { name: '양쪽 협공', title: roads => `${roads} 길에서 한꺼번에 와요!`, line: () => '길마다 초소를 키워 둬요' },
};
export const SKILL_BRIEF = {
  rally: r => `모든 초소가 ${r.time}초 동안 ${Math.round(r.rate * 100)}% 빨리 쏘고, 멈춘 초소가 깨어나요`,
  log: () => '길 옆에 서서 쓰면 통나무가 굴 쪽으로 굴러가며 걷는 적을 밀어내요',
};

export const ENEMY_INTRO = {
  elite: '왕관 쓴 정예 · 네 배 튼튼하고 더 세게 물어요 · 도토리도 세 배',
  mouse: '들쥐 · 종종걸음으로 와요 · 굽잇길에 새총을 세워요.',
  weasel: '족제비 · 잽싸게 달려요 · 대포 폭발은 거의 안 들어요 — 새총·번개 버섯으로.',
  ant: '개미 떼 · 줄지어 몰려와요 · 솔방울은 절반만 들어요 — 밤송이 대포로 한꺼번에.',
  mole: '두더지 · 땅속으로 오다가 다 함께 고개를 내밀어요 · 숨은 동안 폭발·번개는 절반만 — 낙엽 덫을 밟으면 퐁 튀어나와요.',
  snail: '달팽이 · 단단한 껍데기를 졌어요 · 솔방울은 껍데기에 막혀요 — 대포·벌·번개로.',
  raccoon: '너구리 · 길가 도토리를 주워 가요 · 먼저 달려가서 챙겨요.',
  crow: '까마귀 · 길 위로 날아와요 · 대포·분수·번개는 못 맞혀요 — 새총·벌집·거울로.',
  caterpillar: '애벌레 · 나비로 변하면 굴에서도 한 마리가 날아와요.',
  butterfly: '나비 · 애벌레가 가던 길로 날아요 · 대포·번개는 못 맞혀요 — 새총으로 따라가요.',
  beetle: '장수풍뎅이 · 갑옷이 솔방울을 막아요 · 번개·독·햇살은 갑옷을 뚫어요.',
  hedgehog: '고슴도치 · 몸을 말고 굴러요 · 구르는 동안 솔방울·대포가 잘 안 들어요 — 벌·번개·햇살로.',
  ladybug: '무당벌레 · 곁에 있는 친구를 치료해요 · 무리에서 먼저 찾아요.',
  toad: '황금 두꺼비 · 도토리를 가득 품었어요 · 달아나기 전에 따라가요.',
  boar: '멧돼지 대장 · 우렁찬 소리로 초소를 놀라게 해요 · 곁으로 가서 깨워요.',
  moleking: '두더지 왕 · 솟아오르며 곁의 초소를 흙으로 덮어요 · 곁에 서서 파내요 — 길에 깔린 덫은 계속 터져요.',
  crowking: '까마귀 왕 · 도토리 더미를 낚아채요 · 날아오는 길가의 도토리를 먼저 주워요.',
  kingbeetle: '대왕 풍뎅이 · 껍데기가 깨지면 날개를 펴요 · 하늘을 지킬 초소도 세워요.',
  bear: '대왕 곰 · 발을 구르면 초소가 들썩여요 · 대장이 달려가서 깨워요.',
};

// Fourth round: the towers that do work when a tower barely hurts an animal (the resist notice).
export const ENEMY_ANSWER = {
  weasel: '연발 새총·천둥 버섯', hedgehog: '벌·번개·햇살·낙엽 덫', ant: '밤송이 대포·얼음 샘', snail: '대포·벌·번개',
  beetle: '벌·번개·햇살', crow: '새총·벌집·거울', butterfly: '새총·벌집', mole: '낙엽 덫',
};

export const TIPS = [
  '길이 접힌 곳에 새총을 세우면 같은 들쥐를 두 번 만나요.',
  '빈 터 옆에 잠깐 서면 지을 수 있는 초소가 보여요.',
  '초소 옆에 서면 강화 값과 늘어나는 힘이 보여요.',
  '세 단계까지 키운 초소는 두 갈래 중 하나를 골라요.',
  '저격 망루는 여덟 곳까지 세워요. 여러 길을 겨눌 자리를 골라요.',
  '다섯 단계 초소 옆에서 가속 버튼을 누르면 10초 동안 공격이 절반 더 빨라져요.',
  '수비대장은 달리면서도 가까운 적에게 솔방울을 던져요.',
  '대장이 흙더미 곁에 가면 두더지가 놀라 고개를 내밀어요.',
  '두더지는 다 함께 숨었다가 다 함께 고개를 내밀어요. 그때 새총이 맞혀요.',
  '보스가 초소를 멈추거나 흙으로 덮어도 길에 깔린 낙엽 덫은 그대로 터져요.',
  '낙엽 덫은 적이 들어오는 길목부터 깔려요. 웨이브가 시작되면 가득 채워져요.',
  '뒤집기 덫에 뒤집힌 갑옷 벌레는 새총에도 아파요.',
  '굴에서 나온 길은 곳곳에서 합쳐져요. 합쳐진 길목에 초소를 세워요.',
  '까마귀는 길을 따라 그 위로 날아와요. 길마다 새총이나 벌집을 세워요.',
  '애벌레가 나비로 변하면 같은 굴에서 한 마리가 더 날아와요.',
  '분수로 적신 친구에게는 번개가 더 따끔해요.',
  '떨어진 도토리는 사라지지 않고 더미로 모여요. 너구리보다 먼저 챙겨요.',
  '너구리를 따라잡으면 자루에 담긴 도토리를 더 많이 돌려받아요.',
  '도토리 나무 밑에는 웨이브가 시작될 때마다 열매가 떨어져요.',
  '곰 발에 들썩이는 초소 곁에 잠깐 서면 다시 일을 시작해요.',
  '준비가 끝났다면 다음 무리를 일찍 불러 보너스를 받아요.',
  '미니맵을 누르면 숲 전체와 대장 주변을 번갈아 볼 수 있어요.',
  '왕관 쓴 정예를 돌려보내면 도토리를 세 배 받아요.',
  '솔방울 폭격은 대장 근처에 떨어져요. 먼저 북적이는 길로 달려가요.',
];

export const HOWTO = [
  { title: '움직이기', body: '화면을 누른 채 끌거나 방향키로 걸어요. 대장이 가까운 적에게 솔방울을 던져요.', icon: 'move' },
  { title: '도토리 줍기', body: '떨어진 도토리 곁으로 가면 주머니에 쏙 들어와요. 도토리는 사라지지 않고 더미로 모여요.', icon: 'coin' },
  { title: '초소 짓기·키우기', body: '빈 터 옆에 서서 초소를 골라요. 초소 옆에 서서 강화 버튼(U)을 누르면 한 단계 올라요. 도토리 나무는 나무 터에만 심어요.', icon: 'build' },
  { title: '갈래 고르기', body: '세 단계까지 키우면 초소 옆에서 갈래를 골라요. 다음 두 단계는 고른 모습으로 자라요.', icon: 'branch' },
  { title: '숨은 적·나는 적·갑옷', body: '두더지는 다 함께 숨었다가 고개를 내밀어요. 낙엽 덫을 밟으면 퐁 튀어나와요. 날면 새총으로 맞히고, 갑옷은 번개로 뚫어요.', icon: 'target' },
  { title: '응원·꿀단지·폭격', body: `대장이 곁에 있으면 초소가 빨라져요. 꿀단지(F)로 무리를 늦추고, 스테이지 ${SKILL_CHAPTER.ult}부터 힘이 차면 폭격을 눌러요.`, icon: 'ult' },
];

// v2.2 star upgrades (별 강화): what each roulette result is called on the reel's caption and in the tower panel.
export const STAR_RESULT = { dmg: '공격', rate: '공격 속도', range: '사거리', crit: '치명타', slow: '감속', yield: '수확', refund: '돌려받기',
  preyDamage: '사냥 본능', blastRadius: '넓은 폭발', clearReward: '풍년 잔치', trapStock: '여분의 덫',
  wetTime: '오래가는 물방울', swarmSize: '벌떼', chainTargets: '갈래 번개', beamHeat: '빠른 가열' };
const percent = value => Math.round(value * 100);
const traitEffect = {
  preyDamage: n=>'특화 대상 피해 배율 +'+n, blastRadius: n=>'포탄 폭발 반경 +'+n+'m',
  clearReward: n=>'웨이브 보너스 +'+percent(n)+'%p', trapStock: n=>'설치 한도 +'+n+'개',
  wetTime: n=>'젖음·감속 +'+n+'초', swarmSize: n=>'벌 +'+n+'마리',
  chainTargets: n=>'연쇄 대상 +'+n+'마리', beamHeat: n=>'가열 속도 +'+percent(n)+'%',
};
export const isStarTrait = key=>Object.hasOwn(traitEffect,key);
export function starGain(key,value) {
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
