# 슝달 썰매 (Swoosh Otter)

빨간 목도리에 비행 고글을 쓴 꼬마 수달 **슝달이**가 맞수 넷(펭펭, 여울, 곰실, 토롱)과 겨루는 3D 눈썰매 레이스다. 화면을 좌우로 밀어 나무와 울타리를 피하고, 노란 화살표 패드로 빨라지고, 높이 뜨면 톡 눌러 공중제비를 돈다. 결승선을 몇 등으로 넘느냐로 다음 스테이지가 열리고, 바로 뒤의 큰 점프대에서 얼마나 멀리 나느냐로 x1~x5 배수가 붙는다.

play land의 세 번째 게임이다. 사이트에서는 <https://nydad.github.io/play-land/swoosh-otter/>에서 한다.

- 네 세계(솔숲 농장, 얼음 호수, 지붕 마을, 오로라 고개) × 다섯 = 스무 스테이지. 1-5를 3등 안에 들면 열리는 **끝없는 비탈**(눈사태에게 쫓긴다)
- 스테이지마다 **별 셋**: 3등 안에 골인, 1등으로 골인, 결승 점프 x5. 모두 60개
- **출발 신호**(3·2·1·출발!)에 맞춰 톡 누르면 출발 부스트. 바로 뒤에 붙으면 바람막이로 빨라지고, 옆으로 부딪히면 서로 밀린다
- 조개로 사는 **썰매 여덟**과 별로 여는 **썰매 둘**, 조개로 올리는 **강화 넷**(출발 부스트, 조개 자석, 패드 힘, 공중제비 힘)
- 빌드는 HTML 한 장(글꼴, 소리, 그림, 텍스처까지 코드로). 오프라인에서도 돈다

게임의 기획(컨셉, 규칙, 난이도, 시뮬레이션 결과)은 [docs/GAME.md](docs/GAME.md)에 있다.

## 조작

| | 폰 | 컴퓨터 |
| --- | --- | --- |
| 좌우로 가기 | 화면 어디서나 좌우로 끌기(손가락이 간 만큼 간다) | ← → 또는 A D |
| 출발 부스트 | "출발!"에 맞춰 화면 톡 | 스페이스, ↑, W |
| 깡충(울타리·통나무 넘기) | 땅에서 톡 | 스페이스, ↑, W |
| 공중제비 | 높이 떴을 때 톡(누를 때마다 한 바퀴) | 스페이스, ↑, W |
| 멈춤 | 왼쪽 위 ‖ 단추 | Esc, P |

공중제비는 땅에 닿기 전에 다 돌아야 한다. 덜 돌고 내리면 넘어진다. 깔끔히 내리면 한 바퀴마다 빨라지고 조개를 더 준다.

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
npm test                         # 시뮬레이션: 20 스테이지를 혼자, 경주로, 끝없는 비탈을 봇으로 탄다(QUICK=1이면 경주 판 수를 줄인다, ONLY=3이면 그 스테이지만)
npm run build && npm run smoke   # 브라우저: 시작·지도·가게·출발 신호·경주·멈춤·결과·별·끝없는 비탈·옛 저장, 휴대폰(세로·가로)과 넓은 화면
```

- `npm test`(tests/sim.mjs)는 브라우저 없이 코스 생성기, 물리, 경주를 돌린다. 모든 스테이지가 제대로 짜이는지(결승선 → 점프대 끝 → x2~x5 칸 차례), 잘 타는 봇(실력 1)이 혼자 타서 끝까지 가고 패드를 다 밟으면 x5에 닿는지, 보통 실력 봇(0.75)이 경주에서 1세계는 거의 1등이고 뒤로 갈수록 등수가 밀리는지, 맞수 넷이 모두 골인하는지, 끝없는 비탈을 2km 넘게 타고 눈사태가 결국 따라잡는지 본다.
- `npm run smoke`(tests/smoke.mjs)는 `dist/`를 vite preview로 띄워 크로미움으로 검사한다. `SHOTS=<폴더>`면 화면을 찍어 둔다. 크로미움은 `AG_CHROMIUM`(없으면 `/opt/pw-browsers/chromium`, 그것도 없으면 Playwright 것)을 쓴다.
- play land에 넣은 모습(← play land 단추, 허브의 서비스 워커, 안드로이드 앱)은 허브의 검사(`hub/`의 `npm test`, `npm run test:app`)가 본다.

## 폴더

| 경로 | 무엇 |
| --- | --- |
| `src/sim/` | 브라우저 없이 도는 게임의 뼈대: 코스 생성기(`gen.js`), 코스 질의와 땅 높이(`course.js`), 탄 사람 물리(`rider.js`), 경주(출발 신호, 바람막이, 부딪힘, 맞수 속도 맞추기, 눈사태 — `race.js`), 맞수와 검사용 봇(`bot.js`), 스테이지 표(`stages.js`) |
| `src/render/` | three.js 그리기: 48m 쪽으로 나눠 앞쪽만 만드는 땅·나무·건물(`world.js`), 썰매 자국(`trail.js`), 슝달이와 맞수(`riders.js`), 모델(`models.js`, `kit.js`), 코드로 만든 텍스처(`tex.js`), 하늘·산·구름·오로라(`sky.js`), 입자(`fx.js`), 후처리(`postfx.js`), 카메라와 빛(`view.js`), 세계별 빛깔(`look.js`) |
| `src/main.js` | 게임 흐름(시작 화면, 지도, 가게, 경주, 결과, 끝없는 비탈)과 HUD |
| `src/ui.js`, `src/style.css`, `index.html` | 화면 |
| `src/audio.js` | WebAudio로 만드는 효과음과 세계별 노래 |
| `src/save.js` | 저장(`localStorage`의 `swoosh-otter-save-v1`), 강화 표, 별 |
| `src/playland.js` | play land 사이트에서만: ← play land 단추와 허브의 서비스 워커 |
| `src/jua-ui.woff2` | 게임이 쓰는 글자만 남긴 Jua 글꼴. 화면 글씨를 바꾸면 `npm run font`(fontTools, brotli 필요)로 다시 만든다 |
| `scripts/` | 아이콘(`npm run icons`), 허브 카드 배너(`npm run logo`, `npm run build` 다음), 글꼴 줄이기(`npm run font`) |
| `tests/` | `sim.mjs`(시뮬레이션), `smoke.mjs`(브라우저) |

## play land에 올리기

이 폴더만 따로 올리지 않는다. `hub/`의 `npm run site`가 `PLAY_LAND_SITE=1`로 빌드해 사이트의 `swoosh-otter/`에 넣는다([루트 README](../README.md)의 '사이트(play land) 만들기').
