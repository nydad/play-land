# 슝달 썰매 (Swoosh Otter)

빨간 목도리를 두른 꼬마 수달 **슝달이**가 배썰매로 눈길을 미끄러져 내려가는 3D 썰매 러너다. 화면을 좌우로 밀어 장애물을 피하고, 노란 화살표 패드로 빨라지고, 점프대에서 톡 눌러 공중제비를 돈다. 솔숲 언덕에서 출발해 얼음 호수와 지붕 마을을 지나 오로라 고개의 눈꽃 축제까지 간다.

play land의 세 번째 게임이다. 사이트에서는 <https://nydad.github.io/play-land/swoosh-otter/>에서 한다.

- 네 세계 × 다섯 = 스무 스테이지와, 1-5를 깨면 열리는 **끝없는 비탈**
- 스테이지 끝의 **결승 점프**: 패드 셋을 다 밟고 점프대 위 금빛 패드까지 밟으면 가장 먼 x5 칸까지 날아간다
- 스테이지마다 숨은 **진주** 셋(모두 60개). 진주로만 여는 썰매 둘
- 조개로 사는 **썰매 여덟**과 **강화 넷**(조개 자석, 신바람 시간, 출발 부스트, 여벌 하트)
- 하트 셋과 체크포인트. 하트를 다 쓰면 조개를 내고 **이어 타기**
- 빌드는 HTML 한 장(글꼴, 소리, 그림까지 코드로). 오프라인에서도 돈다

게임의 기획(컨셉, 시나리오, 규칙, 난이도 곡선, 시뮬레이션 결과)은 [docs/GAME.md](docs/GAME.md)에 있다.

## 조작

| | 폰 | 컴퓨터 |
| --- | --- | --- |
| 좌우로 가기 | 화면 어디서나 좌우로 끌기(손가락이 간 만큼 간다) | ← → 또는 A D |
| 출발 | 좌우로 한 번 밀기 | ← → |
| 공중제비 | 공중에서 화면 톡 | 스페이스, ↑, W |
| 멈춤 | 왼쪽 위 ‖ 단추 | Esc, P |

공중제비는 땅에 닿기 전에 다 돌아야 한다. 덜 돌고 내리면 넘어진다. 높이 뜬 점프일수록 여러 바퀴를 돌 수 있고 한 바퀴마다 조개를 더 준다.

## 띄우기

```bash
cd swoosh-otter
npm ci
npm run dev        # http://localhost:5173
npm run build      # dist/index.html 한 장
```

검사용 주소: `?bot=1&speed=4`면 봇이 네 배 빠르게 탄다(`bot`은 실력 0~1, 1이 가장 잘 탄다).

## 검사

```bash
npm test                     # 시뮬레이션: 20 스테이지와 끝없는 비탈을 봇으로 탄다(RUNS=30이면 판 수를 늘린다, QUICK=1이면 줄인다)
npm run build && npm run smoke   # 브라우저: 시작·지도·가게·멈춤·결과·실패·이어 타기·끝없는 비탈, 휴대폰과 넓은 화면
```

- `npm test`(tests/sim.mjs)는 브라우저 없이 코스 생성기와 물리를 돌린다. 모든 스테이지가 제대로 짜이는지, 잘 타는 봇이 20개를 한 번도 안 넘어지고 깨며 진주 셋과 x5를 받는지(길이 늘 있다), 사람 흉내 봇(실력 0.35~0.75, 손 떨림·멍때림·늦은 반응)의 깨는 비율이 정한 곡선 안인지(1-1은 90% 넘게, 1세계는 모두 65% 넘게, 마지막 세계는 평균 25~75%), 끝없는 비탈을 2km 넘게 탈 수 있는지 본다.
- `npm run smoke`(tests/smoke.mjs)는 `dist/`를 vite preview로 띄워 크로미움으로 검사한다. `SHOTS=<폴더>`면 화면을 찍어 둔다. 크로미움은 `AG_CHROMIUM`(없으면 `/opt/pw-browsers/chromium`, 그것도 없으면 Playwright 것)을 쓴다.
- play land에 넣은 모습(← play land 단추, 허브의 서비스 워커, 안드로이드 앱)은 허브의 검사(`hub/`의 `npm test`, `npm run test:app`)가 본다.

## 폴더

| 경로 | 무엇 |
| --- | --- |
| `src/sim/` | 브라우저 없이 도는 게임의 뼈대: 코스 생성기(`gen.js`), 코스 질의(`course.js`), 탄 사람 물리(`rider.js`), 스테이지 표(`stages.js`), 검사용 봇(`bot.js`) |
| `src/render/` | three.js 그리기: 코스를 160m 쪽으로 나눠 만들고 버리는 `world.js`, 슝달이(`hero.js`), 모델(`models.js`), 하늘(`sky.js`), 입자(`fx.js`), 카메라와 빛(`view.js`), 세계별 빛깔(`look.js`) |
| `src/main.js` | 게임 흐름(시작 화면, 지도, 가게, 한 판, 결과, 실패, 이어 타기)과 HUD |
| `src/ui.js`, `src/style.css`, `index.html` | 화면 |
| `src/audio.js` | WebAudio로 만드는 효과음과 세계별 노래 |
| `src/save.js` | 저장(`localStorage`의 `swoosh-otter-save-v1`)과 강화 표 |
| `src/playland.js` | play land 사이트에서만: ← play land 단추와 허브의 서비스 워커 |
| `src/jua-ui.woff2` | 게임이 쓰는 글자만 남긴 Jua 글꼴. 화면 글씨를 바꾸면 `npm run font`(fontTools, brotli 필요)로 다시 만든다 |
| `scripts/` | 아이콘(`npm run icons`), 허브 카드 배너(`npm run logo`, `npm run build` 다음), 글꼴 줄이기(`npm run font`) |
| `tests/` | `sim.mjs`(시뮬레이션), `smoke.mjs`(브라우저) |

## play land에 올리기

이 폴더만 따로 올리지 않는다. `hub/`의 `npm run site`가 `PLAY_LAND_SITE=1`로 빌드해 사이트의 `swoosh-otter/`에 넣는다([루트 README](../README.md)의 '사이트(play land) 만들기').
