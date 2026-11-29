# v3 계약: 강화 룰렛·특성·끝없는 강화 (2026-11-29)

`V3-PLAN.md` 2~3절의 구현 약속이다. 오너 확인: 결과 비율 강화 70 · 특성 27 · 대박 3, 4번 보정. 세 작업자(C1 시뮬·자료, C2 3D, C3 룰렛 화면·소리)가 이 이름 그대로 동시에 구현한다. 길 작업자 A와 버튼 작업자 B가 쥔 파일(`sim/combat.js`, `sim/economy.js`, `sim/checkpoint.js`, `view/index.js`, `ui/index.js`, `audio/index.js`, `style.css`)은 건드리지 않는다. 그 파일에 들어갈 연결은 마지막 통합 단계(§6)에서 한 번에 넣는다.

## 1. 굴리기

- 강화가 **완납되는 모든 경로**(강화 버튼 `upgrade`, Lv3 갈래 카드 즉시 구매, 나눠 내기 완료, 할인 뒤 `reconcilePrices`)가 한 함수 `rollUpgrade(c, t)`를 지난다. 레벨을 1 올린 다음 굴린다.
- 등급: `normal` 70%, `trait` 27%, `jackpot` 3%. 시뮬레이션의 씨앗 난수(`random(c)`)로 정하고, 결제·검사에 실패한 명령은 난수를 쓰지 않는다.
- 보정: 초소마다 `t.rollPity`(연속 `normal` 수). 4이면 이번 굴림은 `trait` 97% · `jackpot` 3%로 굴린다. `trait`·`jackpot`이 나오면 0으로 돌린다.
- `trait`: 이 초소에 붙을 수 있는 특성 중 서로 다른 둘을 후보로 뽑아 `t.traitOffer = { offerId, options:[id,id] }`. 후보가 하나면 바로 준다. 후보가 없으면 그 강화값의 10%를 돌려준다(`invested`에서도 뺀다).
- `jackpot`: 서로 다른 특성 둘을 바로 준다(하나뿐이면 하나 + 10% 환급).
- 선택이 남아 있는 초소(`t.traitOffer`)는 다음 강화를 받지 않는다(거절 사유 `pickTrait`). 패드를 떠나도 후보는 남는다.

## 2. 명령과 사건

- 새 패드 명령 `pickTrait { offerId, traitId }` — 대장이 그 초소 패드에 있을 때(기존 패드 명령과 같은 단계·검사). 거절: `noOffer`, `badArg`, `phase`.
- 사건 `upgradeRoll { towerId, plotId, level, grade, symbols, pity, guaranteeIn, offer, granted, refund }`
  - `symbols`: 룰렛이 멈출 칸 표시용. `normal`이면 `'up'`, `trait`이면 `'trait'`, `jackpot`이면 `'jackpot'` (화면은 이 칸에 불빛을 멈춘다).
  - `pity`: 굴린 뒤 `t.rollPity`. `guaranteeIn`: 특성 이상이 확정되기까지 남은 강화 수(1~5).
  - `offer`: `{ offerId, options:[{id,name,desc,stacks}] }` 또는 `null`. `granted`: 받은 특성 `[{id,name,desc,stacks}]`. `refund`: 환급 도토리(0 가능).
- 사건 `traitChosen { towerId, traitId, name, stacks }` — `pickTrait` 승인 때.
- 초소 정보(`towerInfo`)에 `traits:[{id,name,desc,stacks}]`, `rollPity`, `guaranteeIn`, `traitOffer`, `formStars`를 싣는다.

## 3. 특성 자료 `src/data/tower-traits.js`

- 항목: `{ id, family, branch: 'A'|'B'|null, name, desc, max, effect }`. `effect`는 수치형 `{ stat, mul }` 또는 `{ stat, add }`(stat: `dmg`, `rate`, `range`, `splash`, `chains`, `bees`, `slow`, `wet`, `crit`, `detect`, `fear`, `yield`, `heat`, `beam` 등 그 계열 모델에 있는 값) 또는 특수형 `{ special: 'shrapnel'|'plague'|'mark'|'hunt' }`.
- 계열마다 4~6개. 수치형은 최대 2중첩, 특수형은 1회. 예: 새총 치명 +4%p·연사 +8%·사냥 배율 +0.15(특수), 대포 폭발 반경 +8%·피해 +8%·파편(특수), 분수 둔화 +3%p·젖음 +0.5초·피해 +8%, 벌집 벌 +1·독 +8%·독 퍼짐(특수), 버섯 연쇄 +1·젖은 적 전기 +20%p·감전 사냥 +0.15(특수), 거울 가열 +15%·광선 +8%·치명 +4%p, 반딧불 등 탐지 +8%·공포 +2%p·표식(특수), 나무 수확 +4·수확 +8%·황금 +3%p.
- 수치형은 `sim/towers.js`의 초소 모델 계산에서 바로 반영한다(정보 화면·사거리 원도 같은 함수). 특수형은 모델에 플래그(`t.model.special.*`)만 세우고 실제 발동은 통합 단계(§6)에서 `sim/combat.js`·`sim/economy.js`에 잇는다.

## 4. 끝없는 강화

- 레벨 상한이 없다. Lv6 이상은 그 초소의 Lv5 줄(갈래가 있으면 갈래 Lv5)을 기본으로 `k = level − 5`일 때 피해 계열 `× (1 + 0.15k)`. 사거리·발사 수·연쇄 수 같은 개수는 레벨로 늘리지 않는다(특성이 맡는다). 나무 수확은 `× (1 + 0.06k)`, 경보 종 버프는 `+ 0.03k`.
- 값: Lv6 이상 `round(Lv5값 × 1.28^k)`, 기존 할인·나눠 내기 규칙 그대로. 유한 정수 상한(`MAX_MONEY`)을 넘지 않는다.
- Lv5 가속(boost) 구매와 '최고 단계' 표시는 없앤다. Lv5 이상에서도 U는 강화다.
- 외형: `formStars = max(0, level − 5)`를 `src/art/star-forms.js`에 넘긴다. 모델 캐시는 유한 키(`form.key`)로만 늘린다.

## 5. 화면 (룰렛은 슬롯 기계가 아니다)

- 강화 버튼: "강화 · {값}"와 그 아래 "특성까지 {guaranteeIn}번"(보정 차례면 "이번엔 특성 이상!").
- `upgradeRoll`이 오면 초소 판 위(패드 근처, 화면 아래 판의 윗부분)에 **둥근 룰렛**을 띄운다: 가운데 초소 아이콘, 둘레에 8칸(강화 5 · 특성 2 · 대박 1, 그림으로 구분). 불빛이 칸을 따라 돌다 점점 느려져 `symbols`가 가리키는 칸에 멈춘다(약 1초, 칸마다 똑딱 소리가 조금씩 올라간다). 탭하면 바로 끝난다. 대장은 계속 움직인다.
- `trait`: 멈춘 뒤 특성 카드 둘(이름·한 줄 설명·중첩)을 띄워 고르게 한다(`pickTrait`). `jackpot`: 빛줄기·잎 폭죽·큰 소리와 함께 받은 특성 둘을 보여 준다.
- 동작 줄이기 설정이면 결과를 바로 보여 준다. 카지노 모양(7, 체리, 동전, 레버, 네온)은 쓰지 않는다.
- 3D: 결과가 정해지는 순간 초소 위에 등급 색 빛(강화 흰빛, 특성 금빛, 대박 무지개 기둥)과 레벨 숫자, 새 특성이면 작은 표식. Lv6부터 별 단계 모양.

## 6. 통합 단계에서 잇는 것 (A·B가 끝난 뒤)

- `sim/combat.js`·`sim/economy.js`: 특수형 특성 발동(파편·독 퍼짐·표식·사냥 배율)을 **그 초소가 쏜 탄**에만.
- `sim/checkpoint.js`: `traits`·`rollPity`·`traitOffer` 저장과 복원, 규칙 번호.
- `view/index.js`: `upgradeRoll`·`traitChosen` → C2의 3D 연출 함수.
- `ui/index.js`: 사건 → C3의 룰렛·특성 선택 화면, 키보드(1·2로 특성 고르기).
- `audio/index.js`: C3의 룰렛 소리 연결.
