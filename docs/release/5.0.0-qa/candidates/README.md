# 선택해서 적용하는 검수안

기준은 `hakbumo-app`의 `50ce85a5`다. 병렬 작업과 겹치지 않게 검수 기록과 게임 파일을 분리했다. 이 폴더를 받는 것만으로 게임이 바뀌지 않는다. 같은 문제를 고친 새 커밋이 있으면 해당 패치는 건너뛰고 검사만 한다.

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
