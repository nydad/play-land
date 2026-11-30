# 도토리 수비대 남은 일

[요구사항과 확인 근거](docs/REQUIREMENTS.md) · [버전별 완료 이력](docs/HISTORY.md) · [배포 절차](docs/DEPLOY.md)

## 3.0.0 소유자 플레이테스트

- [ ] **리드가 테스트판을 전달한다.** 버전·캐시·허브 카드에 3.0.0을 반영한 같은 소스를 main, GitHub Pages와 Firebase 허브, 단독 Firebase에 게시하고 각각 실제 게임에 들어가 버전을 대조한다. 재접속·오프라인에서 지연 로드되는 `assets/`도 확인한다. [GitHub Pages](https://nydad.github.io/play-land/) · [Firebase 허브](https://play-land.web.app/) · [단독판](https://acorn-defense.web.app/)
- [ ] **소유자가 한 판을 이어서 플레이한다.** 첫 처치와 첫 강화 회전 시각, 특성·대박을 본 시점, 스테이지별 소요 시간·패배·곳간 체력·남은 도토리를 기록한다. 첫 완주와 재도전·끝없는 숲에 쓴 시간은 따로 적는다. 첫 굴부터 기다림이 긴지, 기존 초소가 새 굴을 얼마나 막는지, 새총·벌·거울과 입구 얼음 샘·가시 폭탄 중 어떤 투자가 유리했는지 남긴다.
- [ ] **폰의 두 방향을 확인한다.** 390×844 세로와 740×360 가로에서 제목→브리핑→정차 건설→허가 한도·교환·판매→룰렛→보스 경고→클리어를 따라간다. 추천과 겨냥, 통나무 본체·진동, 모션 감소, 카드·보상 후 복귀를 확인한다. 무리가 몰릴 때 지속 프레임·발열·조작 지연, 1.5×의 움직임, 수동 화질과 호환 렌더러의 가독성을 실제 기기에 기록한다. 기기에서 재현되면 배경 복귀·WebView 복구, 1.5× 자세 보간 등 보류 항목을 성능 보고서(`2e0d60e:acorn-guard/docs/PERFORMANCE.md`)와 대조한다.

## 피드백 반영과 v4.0.0 공개

1. [ ] **스테이지 구간을 다시 잰다.** 피드백이 가리킨 구간부터 `acorn-guard/`에서 `node tools/stage-check.mjs --snap --chapters=2-3 --profiles=normal --seeds=2`처럼 좁혀 잰다. 곳간 체력·분당 처치·시간을 [8개 스테이지 기준](tools/targets.mjs)과 대조한다. 로컬 v3c 새총 사거리·연사 ×1.2, v3e 벌 독과 통합판 값을 비교해 추가 조정을 결정한다. 특히 스테이지 5의 시드 편차, 4·7의 5분 초과 표본, 첫 처치와 계열별 투자 효율을 함께 본다. 대박 없는 숙련·입구 방치 사례는 재현할 때만 추가한다. `tools/balance.mjs`의 `--chapters`는 문서 기준 커밋에서 5까지다. 6~8 검사는 위 스테이지 도구를 사용한다.
2. [ ] 리드가 수정분을 주제별로 통합하고 `node tests/run.mjs`, `node tools/validate-data.mjs`, 운영 빌드·스모크 및 허브 검사를 통과시킨다. 버전·잠금 파일, 두 Android 앱의 versionName·증가한 versionCode, 웹 캐시·변경 기록을 v4.0.0으로 맞춘다.
3. [ ] **기존 릴리스 키로 APK 두 개를 만든다.** JDK 21·Android SDK 35가 있는 기기에 `ANDROID_HOME`과 `acorn-guard/android/keystore.properties`·기존 키를 준비한다. `hub/`에서 `npm run apk -- --acorn-guard`를 실행한다. `hub/apk/play-land.apk`와 `hub/apk/acorn-guard.apk`의 버전, 두 인증서와 기존 배포 인증서 일치, 덮어 설치를 확인한다.
4. [ ] 두 APK를 둔 채 `hub/`에서 `npm run site`와 `npm test`를 실행한다. `site-dist/` 전체를 먼저 `gh-pages`와 Firebase 허브에 올린다. 단독판도 같은 소스 버전으로 게시하고 두 APK 내려받기·게임 진입·오프라인을 확인한다.
5. [ ] **GitHub 릴리스를 발행한다.** [release.env](../.github/release.env)의 `TAG=v4.0.0`, `TITLE="play land 4.0.0"`와 [공개 노트](../.github/release-notes.md)를 main에 반영한다. [릴리스 워크플로](../.github/workflows/release.yml)는 gh-pages의 `apk/`에서 파일을 가져온다. 릴리스 태그·커밋, APK 둘과 `SHA256SUMS.txt`를 사이트에 올린 파일과 대조한다.
