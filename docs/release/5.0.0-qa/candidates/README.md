# 선택해서 적용하는 검수안

병렬 작업과 겹치지 않게 검수 기록과 게임 파일을 분리했다. 이 폴더를 받는 것만으로 게임이 바뀌지 않는다. 같은 문제를 고친 새 커밋이 있으면 해당 패치는 건너뛰고 검사만 한다.

## c01e6da1 이후

17·18과 그림 파일은 통합됐다. [19번](19-keepsakes.patch)은 이야기 9곳의 첫 장면만 바꾼다. [20번](20-faces.patch)은 앞서 들어간 8번 시트의 4곳에만 인물을 보인다. 두 안 모두 [픽셀 비교 방법](../KEEPSAKES.md)을 확인한다.

## 8e772a8d 이후

[18번](../HEARTS.md)은 고마웠던 일을 맞히는 놀이에서 같은 달의 단서가 겹치는 경우만 고친다. 원본에서 88판의 단서부터 저장한다. 게임 코드 한 파일만 바뀐다.

14와 15는 반영됐다. 16은 새 48집으로 대체됐다. 셋 다 다시 적용하지 않는다. [17번](../MEETS.md)은 날짜가 미뤄진 대회의 안내와 대사만 고친다. 17을 넣으면 예전 버전의 7개 지연 표본을 다시 열어 볼 수 있다.

## 92fab8df 이후

[15번과 16번](../AFTER.md)은 각각 밴드부 공연 후 객석 사진과 마지막 해의 40주차 첫 난수를 다룬다. 서로 독립적이다. 원본에서 밴드부 표본을 먼저 만들면 적용 후 96개 분기를 대조할 수 있다.

05~08과 10~13은 통합됐다. 예전 명령을 반복하지 않는다. [14번 대회 화면](../MATCH.md)은 짧은 화면에서 응원 세 보기를 동시에 보여 주고 기록판을 여는 과정을 줄인 비교안이다.

## 577d6f3c에서 달라진 점

- 이미 통합된 05·07, 현재와 달라진 06·10은 적용하지 않는다. 08은 이 판에도 적용 가능하나 선택 사항이다.
- [11](11-moments8-check.patch)은 `moments8`을 장면 시트로 인식하도록 검사표에 한 줄 추가한다. [그림을 받는 순서와 주의할 점](../PLAYS.md)을 먼저 본다.
- [12](12-story-check.patch)는 검사기가 다른 프로그램 안에서 이야기만 읽어 들일 때 놀이의 기록 조회가 빠진 문제 15건과 윗점수 기준 4건을 처리한다. 실제 놀이·달리기 모듈을 읽는다. `-99`는 안내한 적 없는 달을 뜻한다. 평균 80과 대조할 값은 `topBlock`에서 읽고 찾지 못하면 실패한다. 수영과 선거가 실제로 15번 멈췄다는 뜻은 아니다.
- [13](13-career-sprint.patch)은 게임성 제안이다. 승진 탈락 뒤 상사에게 묻는 선택이 앞 두 보기보다 전부 불리했다. 첫 번째는 한 시간 남아 이유를 듣고 짜증을 덜며, 두 번째는 자리가 줄었다는 말을 듣고 정시 퇴근해 쉰다. 이 표시는 입시 정보나 다음 승진 확률을 높이지 않는다. 달리기에서 이미 신발을 잃은 뒤 저녁 선택이 또 실패하는 옛 갈래만 제거한다. 실제 경기에서 벗겨지는 결과와 저녁 문장은 그대로다. 두 승진 장면의 효과가 바뀌니 적용한다면 판의 균형과 시작 목록을 다시 본다.

검사 대상은 `once.js stories-v.js stories-r.js slides.js`에서 시작했다. 원본 전체 24개 오류 중 12번을 적용한 네 파일에서는 승진 4개와 달리기 1개가 남았다. 12와 13을 함께 적용하고 전체를 다시 검사했을 때 오류 0개, 미작성 0곳, 경고 249개다.

```sh
QA=docs/release/5.0.0-qa
git apply --check "$QA"/candidates/1[23]-*.patch
git apply "$QA"/candidates/12-*.patch
node tools/story_check.mjs once.js stories-v.js stories-r.js slides.js
# 여기서 같은 다섯 건이 남은 경우에만 13의 새 효과를 검토한다.
git apply "$QA"/candidates/13-*.patch
node tools/story_check.mjs
node "$QA"/replay/top-score.mjs
node "$QA"/replay/promotion.mjs --exact
```

## 이하 이전 기록의 기준은 50ce85a5

## 그림의 경우

1. [codex/hakbumo-tall의 변경 8개](https://github.com/nydad/play-land/compare/50ce85a5...c79ab000)와 [64칸 미리보기](../evidence/eight-check.jpg)를 확인한다. `c79ab000`까지 받는다.
2. 여덟 장을 다 받았고 아직 세로 보정이 켜져 있을 때만 [05](05-use-new-art.patch)를 적용한다. `builds` 여덟 행의 첫 값만 1이 된다. 그림을 일부만 받은 경우 받은 시트의 행만 고친다. 초등학생, `grow`, `examcrowd`와 키의 두 번째 값은 유지한다.
3. [게임 적용 예시](../evidence/play-screen.jpg)와 [키·두 발·여백](../evidence/tall.csv), [휴대폰 70장면](../evidence/tall-screen.csv)을 확인한다. 원본 자산을 세로로 늘이는 작업 없이 다시 그린 뒤, 비율을 유지해 칸에 배치했다. 가장자리의 옅은 반투명 픽셀 탓에 알파 110 기준 선 키는 349~351px이다. 서 있는 20칸의 발목 높이 투명 간격은 66~111px이다.
4. [시험 도구](../replay/tall-screen.mjs)는 390×760 Chromium에서 게임의 그림 코드를 호출한다. 인물과 동작을 고르고 촬영 시각을 고정한 54장면, 초5부터 정상 자동 진행한 두 집의 해마다 기록을 학년말 화면에 넣어 재현한 16장면이다. 촬영용 대사를 상품 소개에 쓰지 않는다. `mini-parents2`의 표정과 자세는 시트에서 확인했고, 실제 엔진의 자르기와 키 계산은 여덟 칸까지 확인했다. 이 중년 시트가 이야기 흐름에서 얼마나 자주 노출되는지는 별도 확인 대상이다.

## 승진과 이야기 검사

- [06](06-story-check.patch)은 승진 표정 네 곳을 `listen`으로 바꾼다. 상사에게 정보를 얻는 두 선택은 진학 설명회와 학원 보강 대사를 추가했고, 부여되는 효과는 그대로다. 새 반 사건 이름을 12자 안으로 줄인다. 윗점수 검사는 안내와 `topBlock`이 읽는 다섯 과목 평균을 대조한다. 조건을 못 읽어도 실패한다.
- [07](07-promotion.patch)은 승진 확률 표기만 바꾼다. 시드 34에서 야근 이력 10개, 두 번째 심사 첫 보기의 문구는 ‘열 번에 10번은 승진해요’다. 실제 확률은 95%이고 같은 시드의 난수는 0.9694라 12월에 탈락한다. [8조건 대조](../evidence/promotion.csv)에서 안내 외의 값과 발표 결과가 모두 유지됐다. 탈락 시드만 선별했으므로 실제 승진율을 추정할 수 없다.
- `node tools/story_check.mjs`는 두 패치 적용 전 오류 11·미작성 0·경고 241, 적용 후 오류 0·미작성 0·경고 241이다. 열정·피로·신뢰·자율 네 가지 안내의 평균 79.99와 80, 재등장 4개월과 5개월 등 28건도 실제 엔진에서 확인했다. 문구를 고친 뒤 경고까지 없어졌다는 의미는 아니다.

## 저장소 루트에서 재현

```sh
QA=docs/release/5.0.0-qa
# 아래 두 줄은 이야기 안내만 적용한다. 보행 시트는 그림까지 받은 뒤 별도로 적용한다.
git apply --check "$QA"/candidates/0[67]-*.patch
git apply "$QA"/candidates/0[67]-*.patch
node tools/story_check.mjs
node "$QA"/replay/top-score.mjs
node "$QA"/replay/promotion.mjs --exact

# 그림 여덟 장이 새 버전이고 아직 세로 계수가 바뀌지 않은 경우
git apply --check "$QA"/candidates/05-*.patch
git apply "$QA"/candidates/05-*.patch
npm run build
D=$(mktemp -d)
node "$QA"/replay/tall-homes.mjs "$D/years"
node "$QA"/replay/tall-screen.mjs . "$D/frames" 6 "$D/years"
```

이미 합친 커밋이면 `git apply`는 생략한다. 승진 원문을 재현할 때는 `--exact` 없이 실행한다. 그림 도구는 일반 브라우저 빌드와 Playwright Chromium이 필요하고 시험 서버는 루프백에만 열린다. 참가자의 저장 파일을 읽지 않는다.

## 고3과 재수 시기의 거실

[08 거실 장면](08-parents-living.patch)은 `mini-parents2`를 포함한 보행 시트 여덟 장과 05를 반영한 뒤에 적용한다. 집 안에서 중년 부모를 고른 뒤 양복을 입고 나갈 수 있는 장소인지 다시 걸렀기 때문에 거실에서 이 시트를 볼 수 없었다. 고3부터 혼자 사진을 보거나 소파에서 졸거나 거실을 걸을 때 전신이 나온다. 전화·다툼·걱정은 상반신으로 두고, 졸 때는 휴대폰을 든 의자 그림과 소파 그림이 번갈아 나오지 않게 했다.

- [12장면 비교](../evidence/parents-12.jpg)에서 위 두 줄은 엄마, 아래 두 줄은 아빠로 시작한 집이다. 첫 줄은 내 휴대폰·배우자 낮잠·내가 걷는 모습이다. 다음 줄은 내가 조는 모습·일반 전화·걱정하는 통화다.
- [변경된 30개 조건](../evidence/parents-30.csv)은 화면 표시 가능 범위를 재는 시험이다. 고2·고3·재수에 부모와 아이 조합을 두 가지씩 배정해 6가지 가정을 만들었다. 여기에 장소 12곳과 주야 2종, 동작 7종, 등장인물 5종을 교차한 5,040건에서 휴대폰·수면·걷기가 각각 10건만 바뀌었다. 중년 시트가 선택된 2,520건 중 전신 출력은 0건에서 30건이 됐다. 나머지 5,010건의 표시 방식은 같다. **자연스럽게 이야기로 만날 확률은 이 비율에서 알 수 없다.**
- [휴대폰 판형 34건](../evidence/parents-34.csv)은 `showLine`에 시험 문장을 넣어 실제 캔버스를 그린 것이다. 390×760 Chromium에서 엄마와 아빠 각각 17장면을 확인했다. 통화, 문자의 걱정, 다툼, 고2, 재수, 학교, 거리도 포함한다. 출력 방식·칸·위치 또는 화면 가로 넘침에서 오류가 발견되지 않았다. 실기기의 가독성은 따로 확인한다.

```sh
QA=docs/release/5.0.0-qa
D=$(mktemp -d)
# 그림과 05까지 반영한 작업 사본에서 실행
npm run build
node "$QA"/replay/tall-places.mjs . "$D/before.json"
git apply --check "$QA"/candidates/08-*.patch
git apply "$QA"/candidates/08-*.patch
npm run build
node "$QA"/replay/tall-places.mjs . "$D/after.json"
node "$QA"/replay/parent-screen.mjs . "$D/photos"
python3 "$QA"/replay/parent-diff.py "$D/before.json" "$D/after.json" "$D/photos/status.json" "$D/compare"
```

## 월급 인상 시점

[10 월급 검사](10-march-pay.patch)는 `tests/rules.mjs` 한 곳만 변경한다. 50ce85a5의 규칙 248개 중 247개가 통과했다. 나머지 한 검사는 `s.turn = 70`인 1월에 승진한 뒤 2월 말에 다시 마감할 때, 3월 정기 인상까지 합친 월급 차를 승진액 38과 비교했다. 첫 가정에서 51이 나왔다. `game/engine/course.js`의 `closeMonth`는 그달의 승진수당을 더한 다음 다음 달이 3월이면 `payday`를 호출한다.

| 형편 | 2월 내 월급 변화 | 3월 내 월급 변화 | 3월 배우자 월급 변화 | 3월 생활비 변화 |
| --- | ---: | ---: | ---: | ---: |
| 넉넉 | +38 | +51 | +8 | +17 |
| 맞벌이 | +38 | +47 | +6 | +12 |
| 빠듯 | +38 | +45 | +4 | +8 |

단위는 1월 월급과 생활비를 기준으로 한 만 원이다. 이 세 집 모두 배우자가 재직 중이다. 수정안은 2월과 3월에 같은 발표가 다시 기록되어도 4월 초까지 승진액은 한 번만 더해지는지 각각 확인한다. 급여·물가·승진 계산이나 난수는 건드리지 않는다. `node tests/rules.mjs --only 월급` 두 건이 통과했다.

```sh
QA=docs/release/5.0.0-qa
git apply --check "$QA"/candidates/10-*.patch
git apply "$QA"/candidates/10-*.patch
node tests/rules.mjs --only 월급
```
