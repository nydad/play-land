/*
 * towerStat has family, stat and one of mul/add. heroStat and eco omit family.
 * mul is a factor (1.20 for +20%); add is in stat units (0.08 for eight points).
 * special uses its contract key; instant grants money × chapter; multi applies
 * its effects in order. Family tags identify relevant towers for the offer tray.
 * Cards last for the whole run (they carry across chapters). Common and rare cards stack
 * to max (3 unless set), epics once. Percent bonuses of one stat add, never compound.
 * Offers include cards that modify a hero skill once the hero learns that skill.
 *
 * 3.2.0 keystone (결단) cards: epics with `keystone: true`, a build direction with a real upside (`up`) and a smaller real downside (`down`),
 * made of the same effect kinds as every card (a multi of tower, hero and eco effects; a mul under 1 is the downside). They join the draw
 * from stage PERK_RULE.keystoneFrom (9) on as a group of their own (PERK_RULE.weights.keystone), and the winter supply (SUPPLY.keystones) always
 * puts one in front of the player. `desc` is `up + ' ' + down`; the card face shows `down` in its own colour. The numbers are first guesses
 * for the 3.2.0 balance pass: every effect below is one named line, so tuning one is a one-number change.
 */
import { WARD } from './constants.js';

const tower = (family, stat, change) => ({ kind: 'towerStat', family, stat, ...change });
const hero = (stat, change) => ({ kind: 'heroStat', stat, ...change });
const eco = (stat, change) => ({ kind: 'eco', stat, ...change });
const special = key => ({ kind: 'special', key });
const instant = money => ({ kind: 'instant', money, perChapter: true });
const card = (rarity, id, name, desc, tags, effect) => ({
  id, name, desc, rarity, max: rarity === 'epic' ? 1 : 3, tags, effect,
});

// A keystone: tags name the one family the card is built around (the offer weighs it up when you own that family; the bot keeps a keystone
// only when that family is one of its two most invested). Its `effects` mix the upside and the downside (a mul under 1).
const keystone = (id, name, up, down, tags, effects) => ({
  ...card('epic', id, name, up + ' ' + down, tags, { kind: 'multi', effects }), keystone: true, up, down,
});

export const PERKS = [
  card('common', 'slingRate', '새총 연사', '새총이 20% 더 빨리 쏴요.', ['sling'], tower('sling', 'rate', { mul: 1.2 })),
  card('common', 'cannonRadius', '큰 밤송이', '밤송이가 터지는 반지름이 20% 커져요.', ['cannon'], tower('cannon', 'splash', { mul: 1.2 })),
  card('common', 'fountainSlow', '차가운 샘물', '분수에 맞으면 속도가 8%p 더 줄어요.', ['fountain'], tower('fountain', 'slow', { add: 0.08 })),
  card('common', 'hiveBee', '벌 한 마리 더', '벌집마다 일벌 한 마리가 더 날아요.', ['hive'], tower('hive', 'bees', { add: 1 })),
  card('common', 'shroomChain', '번개 한 번 더', '버섯 번개가 한 번 더 튀어요.', ['shroom'], tower('shroom', 'chains', { add: 1 })),
  card('common', 'mirrorHeat', '뜨거운 햇살', '거울 빛이 25% 더 빨리 뜨거워져요.', ['mirror'], tower('mirror', 'rampSpeed', { mul: 1.25 })),
  card('common', 'trapStock', '두툼한 낙엽', '낙엽 덫이 길에 하나 더 깔려요.', ['trap'], tower('trap', 'traps', { add: 1 })),
  // 3.4.0 (owner: "초소 2종류 발굴해봐"): the two new families' own cards. 'restraw' is the seconds a scarecrow lies fallen, so a mul under 1 helps.
  card('common', 'puffWide', '큰 홀씨', '민들레 홀씨가 20% 더 넓게 터져요.', ['dandelion'], tower('dandelion', 'splash', { mul: 1.2 })),
  // 3.4.0 review: never under WARD.minStraw (the lead's gate: one scarecrow never locks a leader out), so the card says where it stops.
  card('common', 'strawQuick', '빠른 짚단', `쓰러진 허수아비가 20% 더 빨리 일어나요 (가장 빨라도 ${WARD.minStraw}초).`, ['scarecrow'], tower('scarecrow', 'restraw', { mul: 0.8 })),
  card('common', 'allDmg', '수비대 훈련', '모든 초소의 피해가 6% 늘어요.', [], tower('all', 'dmg', { mul: 1.06 })),
  card('common', 'allRange', '높은 망루', '모든 초소가 6% 더 멀리 닿아요.', [], tower('all', 'range', { mul: 1.06 })),
  card('common', 'heroDmg', '대장의 팔심', '대장이 던지는 도토리 부메랑의 피해가 30% 늘어요.', [], hero('dmg', { mul: 1.3 })),
  { ...card('common', 'honeyWide', '넓은 꿀단지', '끈끈이 꿀단지가 25% 더 넓게 퍼져요.', [], hero('honeyR', { mul: 1.25 })), max: 2 },
  { ...card('common', 'honeyQuick', '재빠른 꿀단지', '끈끈이 꿀단지를 10% 더 빨리 다시 써요.', [], hero('honeyCd', { mul: 0.9 })), max: 2 },
  { ...card('common', 'rallyLong', '긴 나팔 소리', '응원 나팔이 25% 더 오래 울려요.', [], hero('rallyT', { mul: 1.25 })), max: 2 },
  { ...card('common', 'rallyQuick', '재빠른 나팔', '응원 나팔이 10% 더 빨리 다시 울려요.', [], hero('rallyCd', { mul: 0.9 })), max: 2 },
  card('common', 'magnet', '큰 볼주머니', '도토리를 35% 더 멀리서 당겨요.', [], hero('magnet', { mul: 1.35 })),
  card('common', 'speed', '날쌘 발', '대장이 10% 더 빨리 달려요.', [], hero('speed', { mul: 1.1 })),
  card('common', 'auraRange', '큰 목소리', '대장의 응원이 25% 더 멀리 닿아요.', [], hero('auraR', { mul: 1.25 })),
  card('common', 'waveBonus', '칭찬 도토리', '웨이브를 막으면 보너스를 25% 더 받아요.', [], eco('waveBonus', { mul: 1.25 })),
  card('common', 'discount', '이웃 도움', '초소 강화 값이 8% 줄어요.', [], eco('upgradeCost', { mul: 0.92 })),
  card('rare', 'wetShock', '찌릿한 물', '젖은 적에게 전기 피해 보너스가 50%p 더 붙어요.', ['fountain', 'shroom'], special('wetShock')),
  card('rare', 'shatter', '얼음 깨기', '얼어 있는 적이 받는 피해가 30% 늘어요.', ['fountain'], special('shatter')),
  card('rare', 'plague', '독 퍼짐', '독에 걸린 적이 쓰러지면 2m 안의 적에게 독 두 겹이 퍼져요.', ['hive'], special('plague')),
  card('rare', 'shrapnel', '밤 껍질 파편', '대포가 피해 30%짜리 파편 세 개를 뿌리고, 또 고르면 하나씩 늘어요.', ['cannon'], special('shrapnel')),
  card('rare', 'mark', '표적 표시', '저격 망루나 낙엽 덫에 맞으면 3초 동안 피해를 15% 더 받아요.', ['sling', 'trap'], special('mark')),
  card('rare', 'cheer', '신나는 응원', '응원하면 초소 공격 속도가 15%p 더 올라요.', [], hero('cheer', { add: 0.15 })),
  card('rare', 'ultCharge', '통나무 장작', '불 통나무의 힘이 30% 더 빨리 차요.', [], hero('ultCharge', { mul: 1.3 })),
  card('rare', 'acornValue', '통통한 도토리', '도토리 한 알의 값이 12% 올라요.', [], eco('coinValue', { mul: 1.12 })),
  card('rare', 'goldChance', '황금빛 숲', '황금 도토리가 나올 확률이 2%p 올라요.', [], eco('goldChance', { add: 0.02 })),
  card('rare', 'crit', '급소 찌르기', '대장과 초소가 두 배 피해를 줄 확률이 8%p 올라요.', [], tower('all', 'crit', { add: 0.08 })),
  card('epic', 'chainPop', '펑펑 연쇄', '적이 쓰러지면 8% 확률로 1.6m 안이 폭발하고, 폭발 피해는 웨이브의 적 체력 배율에 따라 달라져요.', [], special('chainPop')),
  card('epic', 'bossHunter', '보스 사냥꾼', '보스가 받는 피해가 25% 늘어요.', [], special('bossHunter')),
  card('epic', 'doubleShot', '두 번 쏘기', '새총은 15% 확률로 한 발 더 쏘고, 낙엽 덫은 15% 확률로 한 번 더 튀어요.', ['sling', 'trap'], special('doubleShot')),
  card('epic', 'blessing', '숲의 축복', '모든 초소가 10% 더 빨리 공격해요.', [], tower('all', 'rate', { mul: 1.1 })),
  card('epic', 'goldenAcorn', '황금 도토리', '도토리를 스테이지 번호 × 300개 받고, 이번 판 내내 도토리 값이 8% 올라요.', [], {
    kind: 'multi', effects: [instant(300), eco('coinValue', { mul: 1.08 })],
  }),
  keystone('trapMaster', '덫 장인', '낙엽 덫이 하나 더 깔리고, 덫 피해가 30% 늘어요.', '대신 새총 피해가 10% 줄어요.', ['trap'],
    [tower('trap', 'traps', { add: 1 }), tower('trap', 'dmg', { mul: 1.3 }), tower('sling', 'dmg', { mul: 0.9 })]),
  keystone('venomWoods', '독의 숲', '벌집의 침과 독이 40% 더 아파요.', '대신 대포 피해가 10% 줄어요.', ['hive'],
    [tower('hive', 'dmg', { mul: 1.4 }), tower('cannon', 'dmg', { mul: 0.9 })]),
  keystone('bombardier', '포격 대장', '대포가 터지는 반지름이 30% 커져요.', '대신 대포가 10% 느리게 쏴요.', ['cannon'],
    [tower('cannon', 'splash', { mul: 1.3 }), tower('cannon', 'rate', { mul: 0.9 })]),
  keystone('thunderWoods', '번개 숲', '버섯 번개가 두 번 더 튀어요.', '대신 버섯 사거리가 8% 줄어요.', ['shroom'],
    [tower('shroom', 'chains', { add: 2 }), tower('shroom', 'range', { mul: 0.92 })]),
  keystone('iceKingdom', '얼음 왕국', '분수가 10%p 더 느리게 하고, 물결 피해가 40% 늘어요.', '대신 모든 초소 피해가 5% 줄어요.', ['fountain'],
    [tower('fountain', 'slow', { add: 0.1 }), tower('fountain', 'dmg', { mul: 1.4 }), tower('all', 'dmg', { mul: 0.95 })]),
  keystone('barnKeeper', '곳간지기', '곳간이 받는 피해가 25% 줄어요.', '대신 처치하면 받는 도토리가 10% 줄어요.', [],
    [eco('barnDamage', { mul: 0.75 }), eco('coinValue', { mul: 0.9 })]),
  { ...card('common', 'acornBag', '도토리 주머니', '도토리를 스테이지 번호 × 100개 받아요.', [], instant(100)), max: 99, fallback: true },
];
