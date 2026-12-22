// 지금은 없는 단계와 패드의 값(굳은 표). 옛 저장을 접을 때 낸 돈을 돌려주는 데만 쓴다(game.js foldOld45·foldLate410·retiredRefund).
// 그 저장들이 실제로 낸 값이라 게임 값이 바뀌어도 이 표는 고치지 않는다. 순수 자료만 둔다(config.js를 부르지 않는다).
// 새 해금 id는 이 파일의 어느 id와도 겹치지 않게 짓는다: 옛 저장이 그 id를 들고 온다(tests/tree.mjs가 본다).

// 규칙 6 이하 저장(4.0.0 전)의 4·5단계 해금과 강화다. 그 저장은 3단계 끝으로 접고 낸 돈을 돌려준다.
// 고래 감개(whalewinch)·금빛 작살대(launcher)·금빛 다리(goldbridge)는 아래 두 표와도 겹친다: 규칙 6 이하 저장은 이 표가 먼저
// 돌려주고 id를 지우므로 다른 표가 다시 돌려주지 않는다(한 번만).
export const OLD_STAGE45 = {
  ids: ['feastgate', 'onimold', 'bigport', 'snack', 'bigstand', 'whalewinch', 'omaster', 'twingrill', 'bigsushi', 'oserver', 'bigpot', 'bigbasket', 'jcart', 'mayo', 'bigdiner', 'bigtable', 'bigfeast',
    'nursegate', 'feedtub', 'releasegate', 'pearltill', 'pondkeeper', 'goldbridge', 'greet', 'launcher', 'eggnet', 'pearlport', 'goldlight', 'eggworker', 'pearlsushi', 'slide', 'pearlstand', 'pearldiner', 'farewell'],
  costs: { feastgate: 430000, onimold: 260000, bigport: 370000, snack: 430000, bigstand: 580000, whalewinch: 500000, omaster: 600000, twingrill: 990000, bigsushi: 800000, oserver: 780000, bigpot: 710000, bigbasket: 710000, jcart: 1050000, mayo: 1990000, bigdiner: 570000, bigtable: 1420000, bigfeast: 1560000,
    nursegate: 2690000, feedtub: 1560000, releasegate: 1820000, pearltill: 2110000, pondkeeper: 2360000, goldbridge: 2360000, greet: 4600000, launcher: 1190000, eggnet: 2750000, pearlport: 2600000, goldlight: 2040000, eggworker: 2750000, pearlsushi: 3100000, slide: 2960000, pearlstand: 1300000, pearldiner: 2200000, farewell: 5400000 },
  // 강화에 낸 돈은 이 줄의 값 배율(costMult, costFrom 1)로 trackCost에서 다시 센다.
  tracks: { onigiri: { costMult: 50, costFrom: 1 }, pearl: { costMult: 200, costFrom: 1 } },
  // 그 저장의 끝 시각 통계(feastTime·farewellTime)와 이 기기 기록 열쇠
  timeStats: ['feastTime', 'farewellTime'],
  bestKeys: ['tuna-camp-best4-v1', 'tuna-camp-best5-v1'],
};

// 4.1.0(저장 v4)의 4~6단계(참치 파티 · 참치 나라 · 참치 페스티벌). 5.0.0에서 새 4단계 하나로 바뀌었다.
export const OLD_STAGE456 = {
  costs: {
    partygate: 650000, trawler: 600000, ucounter: 1100000, sushirail: 1000000, rollmaster: 2600000,
    platter: 1700000, partytime: 3100000, platmaster: 3900000, kingparty: 6000000,
    nationgate: 1600000, fleet: 5000000, whalewinch: 4000000, whalecook: 7000000, whalewatch: 6500000,
    whalecart: 7500000, whalelane: 5000000, nationday: 10000000,
    festgate: 4500000, roaststage: 4500000, tasting: 8000000, roastmaster: 20000000,
    banquetlane: 15000000, banquet: 30000000,
  },
  // 강화 한 단계씩의 값(1~6단계). 그보다 위는 4.1.0 전 저장에만 있고 여섯째 값을 되풀이해 냈다
  tracks: {
    moduum: [520000, 780000, 1040000, 1300000, 1560000, 1820000],
    kimbap: [480000, 800000, 1070000, 1340000, 1610000, 1880000],
    whale: [545000, 815000, 1090000, 1360000, 1630000, 1900000],
    course: [1900000, 2850000, 3800000, 4750000, 5700000, 6650000],
  },
  timeStats: ['time4', 'time5', 'time6'],
  // 한 번 알림 열쇠: 문 패드·목표·끝 준비·사건 조건·패드 닫힘·첫 안내
  firsts: /^(stage[456]pad|goal[456]|needs-(party|nation|fest)|parties3|fleets3|tastings3|retire-.+|[pnf]t\d|baitBarrel)$/,
  bestKeys: ['tuna-camp-best4-v2', 'tuna-camp-best5-v2', 'tuna-camp-best6-v1'],
};

// 4.1.0 전에 하나씩 없앤 4~6단계 패드 id → 값. 산 것은 값을, 나눠 낸 것은 낸 만큼(값까지) 돌려준다.
export const RETIRED = {
  // 4단계
  partystand: 1000000, partydiner: 500000, partysushi: 500000, freezer: 1250000, partysled: 1100000, facehands: 2000000,
  feastkitchen: 2100000, window7: 700000, netC: 1000000, guilane: 1500000,
  // 5단계
  liner: 3500000, liner2: 4400000, canbelt: 4400000, trawler2: 2700000, trawler3: 5000000, bigrope: 4300000,
  crownlight: 11500000, nationstand: 6000000, nationdiner: 2000000, nationsushi: 1200000, nationport: 5600000,
  // 6단계
  otorocart: 10000000, herder: 4000000, banquetserver: 5000000, festsled: 8300000, launcher: 6400000, bigtrap: 3000000,
  festport: 9000000, whalecart2: 12000000, festsushi: 3000000, feststand: 8400000, festdiner: 3000000, goldbridge: 22000000,
};

// 여섯 단계이던 때의 단계 이름(n: 이름 · 끝 잔치). 그때 나눈 자랑 링크를 그 이름으로 다시 그린다(share.js)
export const OLD_STAGE_NAMES = [
  { n: 1, name: '참치 캠프', fest: '참치 축제' },
  { n: 2, name: '부두 시장', fest: '참치 박람회' },
  { n: 3, name: '참치 왕국', fest: '대관식' },
  { n: 4, name: '참치 파티', fest: '왕의 파티' },
  { n: 5, name: '참치 나라', fest: '참치 나라의 날' },
  { n: 6, name: '참치 페스티벌', fest: '대연회' },
];
