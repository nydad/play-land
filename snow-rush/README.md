# 스노우 러시 · SNOW RUSH

[바로 플레이](https://nydad.github.io/play-land/snow-rush/) · [play land](https://nydad.github.io/play-land/)

[![스노우 러시의 고글을 쓴 펭귄 보더](card.webp)](https://nydad.github.io/play-land/snow-rush/)

펭귄 보더가 다섯 명의 AI 라이벌과 달리는 싱글 플레이 스노보드 레이스다. 결승선까지 자동으로 가속한다. 카운트다운에서 **1이 보일 때 부스트**를 누르면 초반부터 앞줄을 노릴 수 있다.

| 동작 | 터치 | 키보드 | 표준 게임패드 |
| --- | --- | --- | --- |
| 방향 전환 | 좌우 화살표 또는 드래그 | ← → 또는 A D | 왼쪽 스틱, 방향 패드 |
| 점프 | 점프 버튼, 위로 쓸기 또는 탭 | Space, W, ↑ | A |
| 공중 트릭 | 공중에서 점프 한 번 더 | 공중에서 점프 한 번 더 | 공중에서 A |
| 부스트 | 번개 버튼 | Shift, X, ↓ | RT, X |
| 일시 정지 | 오른쪽 위 일시 정지 | Esc, P | Start |

- 빨간 울타리는 뛰어넘고 바위는 피한다. 파란 패드를 밟으면 가속하고 주황 점프대를 타면 더 오래 날 수 있다. 충돌 없이 트릭을 마치고 착지하면 추가 가속을 얻는다. 평지에서 트릭을 연속으로 하면 착지 간격이 1.4초 이상일 때만 가속 보상이 붙고, 점프대 트릭은 매번 보상을 받는다.
- 번개를 모으거나 앞선 보더를 바짝 따라가면 게이지가 찬다. 32%부터 부스트를 쓸 수 있다. 100%를 채워 **MAX RUSH**를 발동하면 최고 270 km/h까지 가속한다.
- 주행 중 R은 다시 시작, M은 음소거, 지원 브라우저에서 F는 전체 화면이다. 마우스로 드래그해 방향을 바꾸고 왼쪽 버튼으로 점프, 오른쪽 버튼으로 부스트를 쓸 수도 있다.

## 코스와 기록

| 코스 | 거리 | 난이도 | 시간 도전 | 트릭 도전 |
| --- | ---: | --- | ---: | ---: |
| 화이트 피크 | 1.8 km | 초급 | 37초 | 3회 |
| 선셋 캐니언 | 2.3 km | 중급 | 48초 | 5회 |
| 오로라 리지 | 2.8 km | 상급 | 56초 | 7회 |

- 코스마다 완주, 1위, 트릭, 시간, 무충돌 도전으로 별을 다섯 개씩 얻는다. 트로피 메뉴에서 장비를 바꾼다. 별 1개, 6개, 12개로 새 장비가 열린다. 성능은 네 세트 모두 같다.
- **코스 선택 → 오늘의 레이스**에서 매일 자정(한국 시각)에 바뀌는 코스 배치와 미션을 고른다. 도전 중에 날짜가 바뀌어도 출발할 때의 조건을 유지한다. 일일 최고 기록과 미션 연속 성공 일수는 일반 코스 기록과 따로 저장한다.
- 최고 기록 고스트와 구간별 시간 차이로 지난 주행과 비교한다. 완주 화면의 리플레이에서는 방금 달린 레이스를 0.25배부터 2배까지 재생하고 원하는 지점으로 이동할 수 있다. 3D에서는 추적, 정면, 공중 시점을 바꾸고 경량에서는 추적 시점을 쓴다.
- 기록, 고스트, 장비, 설정은 브라우저의 `localStorage`에 `snowRush.save.v1`이라는 키로 보관한다. 로그인과 별도 서버가 필요 없다. 다른 기기나 브라우저로 옮겨지지 않으며 사이트 데이터를 지우면 사라진다. 방금 달린 레이스의 리플레이는 메모리에만 남는다.

## 모바일과 오프라인

기본 그래픽은 **자동**이다. WebGL 2를 쓸 수 있으면 3D로 렌더링하고, 프레임 간격에 따라 해상도와 지형 표시 거리를 조절한다. 3D를 쓰기 어렵거나 GPU가 계속 지연되면 경량 경로를 쓴다. 경량 경로는 같은 물리와 코스에 원근 투영한 지형과 3D 모델에서 구운 애니메이션을 그린다. 지원 기기에서는 `OffscreenCanvas`로 화면 그리기를 워커에 맡긴다.

설정의 **고화질**은 3D를 우선한다. 배터리가 부족하거나 발열이 심할 때는 **경량**으로 바꿀 수 있다. 그래픽과 고스트 변경은 다음 레이스부터 적용된다. **화면 효과 줄이기**는 카메라 흔들림과 속도 효과를 줄인다.

play land 웹판에서는 공용 서비스 워커가 게임 파일을 모두 받은 뒤 같은 브라우저에서 오프라인으로 실행할 수 있다. 단독 빌드의 `dist/SnowRush.html`에는 그림, 글꼴, 소리와 코드가 들어 있다. 파일을 직접 열면 브라우저에 따라 저장이 제한될 수 있다.

## 로컬 실행

Node.js 24 LTS 이상과 npm을 사용한다. 이 폴더에서 실행한다.

```sh
npm ci
npm test
npm run build
npm start
```

브라우저에서 <http://localhost:3000/>을 연다. `npm start -- 4173`처럼 다른 포트도 지정할 수 있다. `npm run dev`는 디버그 빌드를 한 번 만든 뒤 서버를 시작한다. 소스를 바꾸면 다시 빌드한다.

| 위치 | 역할 |
| --- | --- |
| `src/course.js`, `src/race.js` | 코스, 충돌, 이동, 순위, AI. 화면 갱신과 독립적으로 초당 120회 시뮬레이션 |
| `src/renderer.js`, `src/rider.js`, `src/terrain.js` | 3D 카메라, 관절과 의상, 코스 분할과 셰이더 |
| `src/lite.js`, `src/lite-worker.js`, `src/track2d.js` | 경량 그리기와 워커 전환 |
| `src/recording.js`, `src/replay.js`, `src/ghost.js` | 입력 기록, 구간 탐색과 고스트 |
| `src/progression.js`, `src/daily.js` | 별과 장비, 일일 미션, 연속 성공 |
| `src/game.js`, `src/hud.js`, `src/panels.js` | 입력, 상태 전환, 기록 저장과 메뉴 |
| `src/audio.js` | 코스별 음악과 바람, 활강, 착지, 부스트 등의 효과음 믹싱 |

## 브라우저 검사

Playwright와 브라우저가 필요하다. 시스템 Chromium은 `CHROME`, WebKit은 `WEBKIT`으로 실행 파일을 지정할 수 있다. 테스트 화면은 `artifacts/`에 저장된다. 단독판을 빌드한 직후 다음 명령으로 내부 테스트 API 없이 실제 흐름을 검사한다.

```sh
npx playwright install chromium webkit
node tests/smoke.cjs web 390x844
BROWSER=webkit node tests/smoke.cjs offline 844x390
```

아래 검사는 고정된 입력과 시각을 쓰는 디버그 빌드에서 실행한다.

```sh
node scripts/build.mjs --debug
node tests/interaction.cjs
node tests/recovery.cjs
node tests/bootstrap.cjs
node tests/adaptive.cjs
BROWSER=webkit node tests/event.cjs low 393x852
BROWSER=webkit node tests/review.cjs high 786x393 1 0
node tests/bench.cjs worker,sync 390x844 2 160 240
```

`bench.cjs`는 프레임 간격, 메인 스레드 작업 시간과 워커의 화면 전달을 구분해 기록한다. 소프트웨어 GPU에서 얻은 값은 실기기의 프레임률과 다르다. 기기별 검수에서는 일반 모드와 절전 모드에서 세로·가로 전환, 두 손가락 동시 입력, 백그라운드 복귀, 연속 재도전과 발열 후 주행을 함께 확인한다.

## 리소스와 사이트 배포

- 3D 보더와 경량용 원본은 같은 모델을 사용한다. `node tests/bake.cjs`가 `artifacts/bake/`에 경량용 이미지를 만든다. 검토 후 필요한 파일만 `assets/`에 반영한다. `node tests/card.cjs`는 메인 화면으로 `card.webp`와 `og.jpg`를 만든다.
- 한글 문구가 늘면 Debian의 Noto Sans CJK와 fonttools가 있는 환경에서 `sh scripts/font.sh`로 한글 글꼴을 갱신한다. Three.js와 사용 글꼴의 라이선스는 [licenses/](licenses/)에 있고 빌드에도 포함된다.
- [허브 빌드](../hub/build.mjs)가 `PLAY_LAND_SITE=1`로 사이트용 게임을 만든다. 이때 단독 HTML과 디버그 API는 빠지고, 허브 복귀 링크와 공용 오프라인 캐시 연결이 추가된다.
- 웹 전용 게임이다. 배포 방법은 [저장소 안내](../README.md)를 따른다. 새 버전은 저장소 루트에서 `hub/scripts/deploy-pages.sh --dry-run --snow-rush 1.0.0 "변경 요약"`으로 공개 중인 다른 게임과 APK의 보존 여부를 먼저 확인할 수 있다.
