// A tower owns its stacks. Branch traits enter the pool once that branch is built.
// `short` is the headline the roulette and the tower panel show ("공격 속도 +20%"); `desc` says it in a sentence.
// Numbers are per stack and big enough to see on the field: a trait is the roulette's prize, not a rounding error.
const trait = (id, family, name, short, desc, effect, branch = null) =>
  ({ id, family, branch, name, short, desc, max: effect.special ? 1 : 2, effect });

export const TOWER_TRAITS = [
  trait('slingCrit', 'sling', '매의 눈', '치명타 확률 +10%p', '치명타가 더 자주 터져요. 치명타는 피해가 2배예요.', { stat: 'crit', add: 0.1 }),
  trait('slingRate', 'sling', '재빠른 장전', '공격 속도 +20%', '솔방울을 더 빨리 쏴요.', { stat: 'rate', mul: 1.2 }),
  trait('slingRange', 'sling', '긴 고무줄', '사거리 +15%', '더 멀리 있는 적까지 쏴요.', { stat: 'range', mul: 1.15 }),
  trait('sniperHunt', 'sling', '큰 사냥감', '보스·정예·갑옷 적 피해 +0.5배', '보스·정예·갑옷 적에게 주는 피해 배율이 0.5 올라요.', { special: 'hunt' }, 'A'),
  trait('rapidHunt', 'sling', '날랜 사냥감', '빠른 적·하늘 적 피해 +0.5배', '빠른 적과 하늘 적에게 주는 피해 배율이 0.5 올라요.', { special: 'hunt' }, 'B'),

  trait('cannonSplash', 'cannon', '넓은 폭발', '폭발 범위 +20%', '밤송이가 더 넓게 터져요.', { stat: 'splash', mul: 1.2 }),
  trait('cannonDamage', 'cannon', '묵직한 밤송이', '피해 +20%', '밤송이가 더 아프게 터져요.', { stat: 'dmg', mul: 1.2 }),
  trait('cannonRange', 'cannon', '긴 포신', '사거리 +15%', '더 멀리까지 쏴요.', { stat: 'range', mul: 1.15 }),
  trait('cannonShrapnel', 'cannon', '밤송이 파편', '터질 때 파편이 튀어요', '포탄이 터지면 파편이 사방으로 흩어져 주변 적을 한 번 더 때려요.', { special: 'shrapnel' }),

  trait('fountainSlow', 'fountain', '찬물', '느려짐 +8%p', '젖은 적이 더 느려져요.', { stat: 'slow', add: 0.08 }),
  trait('fountainWet', 'fountain', '흠뻑 젖기', '젖는 시간 +1초', '적이 더 오래 젖어 있어요. 느려짐도 그만큼 오래가요.', { stat: 'wet', add: 1 }),
  trait('fountainDamage', 'fountain', '센 물살', '피해 +20%', '물결이 더 아파요.', { stat: 'dmg', mul: 1.2 }),
  trait('fountainRange', 'fountain', '먼 물결', '물결 범위 +15%', '물결이 더 멀리 퍼져요.', { stat: 'range', mul: 1.15 }),

  trait('hiveBees', 'hive', '일벌 한 마리', '벌 +1마리', '공격할 때 벌이 한 마리 더 나가요.', { stat: 'bees', add: 1 }),
  trait('hivePoison', 'hive', '짙은 독', '독 피해 +25%', '벌의 독이 더 아파요.', { stat: 'poison', mul: 1.25 }),
  trait('hiveRange', 'hive', '먼 나들이', '사거리 +15%', '벌이 더 멀리까지 날아가요.', { stat: 'range', mul: 1.15 }),
  trait('hivePlague', 'hive', '번지는 독', '독이 옆으로 번져요', '이 벌집의 독에 걸린 적이 쓰러지면 독이 주변 적에게 옮겨 가요.', { special: 'plague' }),

  trait('shroomChain', 'shroom', '번개 한 줄기', '번개 +1마리', '번개가 한 마리를 더 맞혀요.', { stat: 'chains', add: 1 }),
  trait('shroomWetShock', 'shroom', '빗물 번개', '젖은 적 피해 +30%p', '젖은 적에게 번개가 훨씬 아파요.', { stat: 'wetShock', add: 0.3 }),
  trait('shroomRange', 'shroom', '긴 번개', '사거리 +15%', '번개가 더 멀리 닿아요.', { stat: 'range', mul: 1.15 }),
  trait('coilHunt', 'shroom', '감전 사냥', '보스·정예 피해 +0.5배', '보스와 정예에게 주는 피해 배율이 0.5 올라요.', { special: 'hunt' }, 'B'),

  trait('mirrorHeat', 'mirror', '빠른 가열', '달아오르는 속도 +30%', '광선이 더 빨리 뜨거워져요.', { stat: 'rampSpeed', mul: 1.3 }),
  trait('mirrorBeam', 'mirror', '밝은 광선', '광선 피해 +20%', '광선이 더 아파요.', { stat: 'dmg', mul: 1.2 }),
  trait('mirrorCrit', 'mirror', '빛의 초점', '치명타 확률 +10%p', '치명타가 더 자주 터져요. 치명타는 피해가 2배예요.', { stat: 'crit', add: 0.1 }),
  trait('mirrorRange', 'mirror', '먼 햇살', '사거리 +15%', '광선이 더 멀리 닿아요.', { stat: 'range', mul: 1.15 }),

  trait('lanternDetect', 'lantern', '밝은 등불', '숨은 적 찾는 범위 +20%', '더 넓은 곳의 숨은 적을 드러내요.', { stat: 'detect', mul: 1.2 }),
  trait('lanternFear', 'lantern', '놀라는 불빛', '겁먹은 적 느려짐 +5%p', '불빛에 놀란 적이 더 느려져요.', { stat: 'fear', add: 0.05 }),
  trait('bellBuff', 'lantern', '우렁찬 종', '곁 초소 피해 +5%p', '종소리가 닿는 초소들이 더 아프게 쏴요.', { stat: 'dmgBuff', add: 0.05 }, 'A'),
  trait('owlMark', 'lantern', '부엉이 표식', '맞힌 적에게 표식', '부엉이가 맞힌 적에게 표식을 남겨요. 표식이 찍힌 적은 피해를 더 받아요.', { special: 'mark' }, 'B'),

  trait('treeAcorns', 'tree', '도토리 송이', '기본 수확 +6', '웨이브가 시작될 때마다 도토리를 더 따요.', { stat: 'yield', add: 6 }),
  trait('treeYield', 'tree', '풍성한 가지', '수확 +12%', '나무가 도토리를 더 많이 맺어요.', { stat: 'yield', mul: 1.12 }),
  trait('goldtreeGold', 'tree', '황금 열매', '황금 도토리 확률 +5%p', '황금 도토리가 더 자주 열려요.', { stat: 'goldShare', add: 0.05 }, 'A'),
  trait('marketBonus', 'tree', '단골손님', '웨이브 보너스 +3%p', '장터가 웨이브마다 주는 보너스가 커져요.', { stat: 'waveBonus', add: 0.03 }, 'B'),
];
// The word a roulette wedge carries.
const TAGS = {'slingCrit': '치명타', 'slingRate': '속도', 'slingRange': '사거리', 'sniperHunt': '큰 사냥', 'rapidHunt': '날랜 사냥', 'cannonSplash': '범위', 'cannonDamage': '피해', 'cannonRange': '사거리', 'cannonShrapnel': '파편', 'fountainSlow': '느려짐', 'fountainWet': '젖음', 'fountainDamage': '피해', 'fountainRange': '범위', 'hiveBees': '벌 +1', 'hivePoison': '독', 'hiveRange': '사거리', 'hivePlague': '번짐', 'shroomChain': '번개 +1', 'shroomWetShock': '빗물', 'shroomRange': '사거리', 'coilHunt': '사냥', 'mirrorHeat': '가열', 'mirrorBeam': '광선', 'mirrorCrit': '치명타', 'mirrorRange': '사거리', 'lanternDetect': '탐지', 'lanternFear': '겁주기', 'bellBuff': '종소리', 'owlMark': '표식', 'treeAcorns': '도토리', 'treeYield': '수확', 'goldtreeGold': '황금', 'marketBonus': '보너스'};
for (const t of TOWER_TRAITS) t.tag = TAGS[t.id] ?? t.name;
export const TRAIT_BY_ID = new Map(TOWER_TRAITS.map(t => [t.id, t]));
