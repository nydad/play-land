// A tower owns its stacks. Branch traits enter the pool once that branch is built.
const trait = (id, family, name, desc, effect, branch = null) =>
  ({ id, family, branch, name, desc, max: effect.special ? 1 : 2, effect });

export const TOWER_TRAITS = [
  trait('slingCrit', 'sling', '매의 눈', '치명 확률이 4%p 올라요.', { stat: 'crit', add: 0.04 }),
  trait('slingRate', 'sling', '재빠른 장전', '공격 속도가 8% 빨라져요.', { stat: 'rate', mul: 1.08 }),
  trait('slingRange', 'sling', '긴 고무줄', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),
  trait('sniperHunt', 'sling', '큰 사냥감', '정예·보스·갑옷 적 사냥 배율이 0.15 올라요.', { special: 'hunt' }, 'A'),
  trait('rapidHunt', 'sling', '날랜 사냥감', '빠른 적과 하늘 적 사냥 배율이 0.15 올라요.', { special: 'hunt' }, 'B'),

  trait('cannonSplash', 'cannon', '넓은 폭발', '폭발 반경이 8% 늘어요.', { stat: 'splash', mul: 1.08 }),
  trait('cannonDamage', 'cannon', '묵직한 밤송이', '피해가 8% 늘어요.', { stat: 'dmg', mul: 1.08 }),
  trait('cannonRange', 'cannon', '긴 포신', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),
  trait('cannonShrapnel', 'cannon', '밤송이 파편', '포탄이 터지면 파편이 흩어져요.', { special: 'shrapnel' }),

  trait('fountainSlow', 'fountain', '찬물', '느려짐이 3%p 강해져요.', { stat: 'slow', add: 0.03 }),
  trait('fountainWet', 'fountain', '흠뻑 젖기', '젖음이 0.5초 더 오래가요.', { stat: 'wet', add: 0.5 }),
  trait('fountainDamage', 'fountain', '센 물살', '피해가 8% 늘어요.', { stat: 'dmg', mul: 1.08 }),
  trait('fountainRange', 'fountain', '먼 물결', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),

  trait('hiveBees', 'hive', '일벌 한 마리', '공격할 때 벌이 한 마리 더 나가요.', { stat: 'bees', add: 1 }),
  trait('hivePoison', 'hive', '짙은 독', '독 피해가 8% 늘어요.', { stat: 'poison', mul: 1.08 }),
  trait('hiveRange', 'hive', '먼 나들이', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),
  trait('hivePlague', 'hive', '번지는 독', '이 벌집이 독을 묻힌 적이 쓰러지면 독이 퍼져요.', { special: 'plague' }),

  trait('shroomChain', 'shroom', '번개 한 줄기', '번개가 한 마리 더 맞혀요.', { stat: 'chains', add: 1 }),
  trait('shroomWetShock', 'shroom', '빗물 번개', '젖은 적에게 전기 피해 보너스가 20%p 더 붙어요.', { stat: 'wetShock', add: 0.2 }),
  trait('shroomRange', 'shroom', '긴 번개', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),
  trait('coilHunt', 'shroom', '감전 사냥', '정예·보스 사냥 배율이 0.15 올라요.', { special: 'hunt' }, 'B'),

  trait('mirrorHeat', 'mirror', '빠른 가열', '빛이 달아오르는 속도가 15% 빨라져요.', { stat: 'rampSpeed', mul: 1.15 }),
  trait('mirrorBeam', 'mirror', '밝은 광선', '광선 피해가 8% 늘어요.', { stat: 'dmg', mul: 1.08 }),
  trait('mirrorCrit', 'mirror', '빛의 초점', '치명 확률이 4%p 올라요.', { stat: 'crit', add: 0.04 }),
  trait('mirrorRange', 'mirror', '먼 햇살', '사거리가 8% 늘어요.', { stat: 'range', mul: 1.08 }),

  trait('lanternDetect', 'lantern', '밝은 등불', '숨은 적을 찾는 반경이 8% 늘어요.', { stat: 'detect', mul: 1.08 }),
  trait('lanternFear', 'lantern', '놀라는 불빛', '공포의 느려짐이 2%p 강해져요.', { stat: 'fear', add: 0.02 }),
  trait('bellBuff', 'lantern', '우렁찬 종', '곁 초소의 피해 보너스가 3%p 올라요.', { stat: 'dmgBuff', add: 0.03 }, 'A'),
  trait('owlMark', 'lantern', '부엉이 표식', '부엉이가 맞힌 적에게 표식을 남겨요.', { special: 'mark' }, 'B'),

  trait('treeAcorns', 'tree', '도토리 송이', '기본 수확이 4개 늘어요.', { stat: 'yield', add: 4 }),
  trait('treeYield', 'tree', '풍성한 가지', '수확이 8% 늘어요.', { stat: 'yield', mul: 1.08 }),
  trait('goldtreeGold', 'tree', '황금 열매', '황금 도토리가 열릴 확률이 3%p 올라요.', { stat: 'goldShare', add: 0.03 }, 'A'),
  trait('marketBonus', 'tree', '단골손님', '장터의 웨이브 보너스가 2%p 올라요.', { stat: 'waveBonus', add: 0.02 }, 'B'),
];
