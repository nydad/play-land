> **폐기됨 (2026-11-29 저녁)**: 1차 리뉴얼(슬롯 기계 판·카드·씨앗·대장 없음)의 문서다. 오너가 거절했다("무슨 게임인지 모르겠다", "대장도 없어졌네"). 지금 기준은 [V3-PLAN.md](V3-PLAN.md)와 [V3-CONTRACT.md](V3-CONTRACT.md)다.

# 2차 계약 부록 (2026-11-29)

`CONTRACT.md`에 더하는 2차 기능이다. 근거는 판정단의 공통 접목(`drafts/judge-*.md`)이다. 아래에 없는 것은 `CONTRACT.md`를 따르고, 둘이 어긋나면 이 부록이 이긴다. 수치는 모두 `src/content`에 둔다. 사건 이름과 내용은 아래와 정확히 같아야 한다. 세 작업자가 동시에 이 이름으로 구현한다.

## F1. 다시 맞히기(재명중) — 옛 초소의 순간

- 초소의 사격 구간은 `coverageIntervals(path, plotPoint, rangeU)`로 구하며 길이 접히면 둘 이상이다. 구간 번호는 곳간에서 가까운 순서(작은 u부터)로 0, 1, 2…다.
- 명중 판정(`combat.js`의 `hit`)에서 출처가 초소이면, 적의 현재 남은 거리 u가 속한 그 초소의 구간 번호 j를 찾는다. 적은 `e.hitBands = { [towerId]: 마지막 구간 번호 }`를 기억한다. 전에 같은 초소에 다른 구간 i(≠j)에서 맞은 적이면 **다시 맞히기**다.
- 다시 맞히기마다 초소의 `rehits`(정수)를 1 올린다. 같은 초소의 같은 길 판(`path.revision`)에서 처음이면 `first:true`다.
- 사건 `rehit { towerId, enemyId, fromBand, toBand, point:{x,z}, first:boolean, rehits:number }`. 난수를 쓰지 않는다.
- 화면: `first:true`일 때만 큰 연출(두 구간의 흙길이 0.6초 금빛으로 이어지고 초소 위에 "두 번 맞혔어요!"). 그 밖에는 작은 반짝임만. 초소 판에 '다시 맞힘 n번'.

## F2. 응원 — 웨이브 중의 손

- 상태 `s.hero.cheer = { points, max, chargeTicks, chargeLeft }`. 시작 점수와 최대치, 충전 간격은 `rules.combat.cheer = { startPoints:1, maxPoints:3, chargeTicks:(12초), durationTicks:(4초), rateBp:20000 }`.
- 충전: 웨이브 단계에서만 tick마다 `chargeLeft`를 줄이고 0이 되면 점수 +1(최대치에서 멈춤, 남은 시간은 유지하지 않음) 후 `chargeLeft=chargeTicks`. 사건 `cheerCharged { points }`.
- 명령 `cheer { towerId }` — 단계 `wave`에서만. 거절 사유: `phase`, `badArg`, `noTower`, `noPoints`. 승인되면 점수 −1, 그 초소 `cheerUntil = 지금+durationTicks`, 기절·고장 즉시 해제. 사건 `cheerStarted { towerId, until, points }`, 끝날 때 `cheerEnded { towerId }`.
- 효과: 응원 중인 초소는 공격 속도 `rateBp`(×2). 나팔(rally)과 곱으로 겹친다.

## F3. 보스의 버릇 읽기 — 한 계열 몰빵 견제

- 보스(`boss:true`)는 `e.adapt = { byFamily:{계열: 누적 피해(문자열 정수)}, family:null, resistBp:0 }`를 갖는다.
- 초소 출처의 명중마다 그 계열 누적 피해에 더한다. `everyTicks`(2초)마다 가장 많이 때린 계열의 비중 s(0~1)를 구해 `resistBp = min(capBp, floor(s × gainBp))`로 둔다. 그 계열의 피해는 `× (10000 − resistBp)/10000`.
- 자료: 보스마다 `adapt = { capBp, gainBp, everyTicks }`. 대왕 곰 `capBp 6000`, 다른 보스 `3500`, `gainBp 8000`.
- 사건 `bossAdapted { enemyId, family, resistBp }` — 계열이 바뀌거나 resistBp가 직전 알림보다 1000 이상 오를 때만.
- 화면: 보스 머리 위에 그 계열 아이콘이 달린 방패 막대, 알림 "대왕 곰이 솔방울 새총에 익숙해졌어요!".

## F4. 웨이브 공로 문장 — 지원 초소가 보이게

- 적에게 상태(느림·젖음·얼음·기절·밀치기)를 건 초소를 `e.lastControl = { towerId, tick }`로 기억한다. 다른 초소가 3초 안에 그 적을 쓰러뜨리면 (도운 초소, 마무리 초소) 쌍의 이번 웨이브 '도움'이 1 오른다.
- 웨이브가 끝날 때 사건 `waveCredit { wave, lines }`. `lines`는 최대 2개이며 이 순서로 고른다(동점은 작은 id 우선). ① 도움이 3 이상인 가장 큰 쌍 `{kind:'assist', helperId, finisherId, count}` ② 이번 웨이브 다시 맞히기가 가장 많은 초소 `{kind:'rehit', towerId, count}`(1 이상) ③ 이번 웨이브 처치가 가장 많은 초소 `{kind:'kills', towerId, count}`.
- 화면: 웨이브가 끝나면 위쪽 띠에 한 문장씩. 문구는 `text.ko.js`의 틀에 초소 이름을 넣는다(받침에 맞는 조사).

## F5. 1호 리본 — 계보

- 판의 첫 초소에 `first:true`. `s.progress.firstTowerId`에 기록한다. 1호가 다른 초소에 합쳐지면 받은 초소가 리본을 잇는다. `towerPlaced`와 합치기 사건에 `first`를 싣는다.
- 화면: 초소에 작은 빨간 리본, 초소 판 제목 앞 '1호'. 결과 화면에 1호의 피해 몫.

## F6. 대장 기술 단추 — 무엇인지 보이게

- 화면 왼쪽 아래 기술 단추 셋: **통나무**(누른 뒤 길을 누르면 그 자리부터 굴러감), **나팔**(바로), **응원**(누른 뒤 초소를 누름. 초소 판에도 '응원' 단추). 그림 아이콘과 두 글자 이름, 대기 고리, 응원 점 알갱이(최대 3).
- 조준 중에는 길(또는 초소)이 밝아지고 "굴릴 길을 눌러요"/"응원할 초소를 눌러요"가 뜨며, 빈 곳을 누르거나 3초가 지나면 취소된다.

## F7. 새 솜씨 첫 사격 조명

- 별 선택(`starChosen`) 뒤 그 초소의 첫 `attackFired`를 1초 동안 크게 비추고 "새 솜씨!"를 띄운다(화면 전용).

## 문구 키 (text.ko.js에 추가)

`rehit.toast`='두 번 맞혔어요!', `rehit.panel`='다시 맞힘 {n}번', `cheer.name`='응원', `cheer.aim`='응원할 초소를 눌러요', `cheer.noPoints`='응원 점이 모자라요', `skill.log`='통나무', `skill.logAim`='굴릴 길을 눌러요', `skill.rally`='나팔', `boss.adapted`='{boss} {family}에 익숙해졌어요!'(보스 이름 뒤 조사는 화면이 붙인다), `credit.assist`='{helper} 붙잡은 {count}마리를 {finisher} 집으로 보냈어요', `credit.rehit`='{tower} 같은 손님을 {count}번 다시 맞혔어요', `credit.kills`='{tower} {count}마리를 돌려보냈어요', `first.ribbon`='1호', `spotlight`='새 솜씨!'. 조사(이/가, 은/는)는 화면이 받침을 보고 붙인다.

## 소유권 (2차)

| 작업자 | 단독 편집 | 하는 일 |
| --- | --- | --- |
| C · 코어·콘텐츠 | `src/core/**`, `src/content/**`, `tools/validate-renewal.mjs`, `tools/renewal-replay.mjs` | F1~F5의 상태·명령·사건·자료·문구, 검증기와 재생 도구 갱신(결정성 유지) |
| V · 화면·아트 | `src/view/**`, `src/art/**` | F1 이음 연출, F2 응원 오라, F3 방패 막대, F5 리본, F7 조명, 기술 조준 중 길·초소 강조 |
| U · UI·소리·조립 | `src/ui/**`, `src/audio/**`(slot-sfx.js 포함 가능), `src/main.js`, `src/style.css`, `index.html` | F2·F6 단추와 조준 흐름, F1·F3·F4 알림과 초소 판·결과 화면, 새 사건의 소리 |
