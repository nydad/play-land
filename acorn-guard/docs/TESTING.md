# 도토리 수비대: 검사

검사는 세 갈래다. 노드에서 시뮬레이션과 자료만 보는 검사, 봇으로 다섯 장을 끝까지 돌리는 밸런스 도구, 빌드한 게임을 헤드리스 크로미움으로 여는 브라우저 검사다. 앞의 둘은 브라우저가 없어 빠르다.

## 준비

```bash
npm ci
npx playwright install chromium     # 브라우저 검사 전에 한 번
```

브라우저 검사는 GPU(`--use-angle=d3d11`)로 그린다. GPU가 없는 곳에서는 `scripts/browser.mjs`가 SwiftShader로 물러난다(몇 배 느리다). 이 PC는 여러 세션이 함께 쓰므로 브라우저 검사는 한 번에 하나만 돌리고, `E:/workspace/resmon/logs/status.json`이 `OK`일 때만 돈다(`tests/smoke.mjs`가 먼저 확인한다).

## 도구

| 명령 | 보는 것 | 브라우저 |
| --- | --- | --- |
| `npm test` | `tests/sim.test.mjs`(피해·갑옷·숨음·날기·갈래·서서 내기·팔기·도둑·변신·껍질·기절과 깨우기·카드·결정성·저장본 되돌리기·장 넘어가기·끝없는 숲·최대 부하 한 틱 시간) + `tests/data.test.mjs`(자료 검사) | 없음 |
| `node tools/validate-data.mjs` | 지도 규칙(터 간격·길과 거리·모든 패드에 걸어서 닿음·보급 지점·장식 비킴), 길 이어짐, 웨이브 참조와 길이, 카드 효과, 장 자료, 글. 끝에 웨이브별 체력 예산 표 | 없음 |
| `npm run balance -- [옵션]` | 봇이 다섯 장을 끝까지 돈다. 웨이브마다 걸린 초·놓친 적·곳간 체력·지갑·초소 수와 단계·DPS·레벨·처치·주운/저절로 들어온/도둑맞은 도토리, 장마다 걸린 분·결과·다시 하기, 판 전체 분·레벨업 수. 끝에 목표를 못 맞춘 줄은 `CHECKS MISSED` | 없음 |
| `node tests/smoke.mjs` | 빌드한 게임(`dist/`): 봇 120초(콘솔 에러 없음, 웨이브가 나아가는지, 처치·초소가 생기는지), 시작 화면, 저장 후 이어 하기, 5장 연습 판 1분, 세로·가로 스크린샷(`tests/out/`) | 있음 |
| `node tools/shot-game.mjs` | 개발 서버로 띄워 봇 장면 스크린샷(`tools/out/game-*.png`) | 있음 |
| `node tools/shot-art.mjs` | 모델 갤러리 스크린샷(`tools/out/art-*.png`) | 있음 |
| `node scripts/make-og.mjs [--icons]` | 링크 미리보기 그림(`public/og.jpg`)과 아이콘 PNG를 굽는다 | 있음 |

### 밸런스 도구 옵션

- `--skill=good|normal|lazy|all`(기본 all), `--seeds=3`, `--difficulty=easy|normal|hard`, `--chapters=1-5`, `--quiet`.
- `--tune`: 장 순서대로 배율(`countMul`·`intervalMul`·`chapterHpMul`·`bossHpMul`·`coinMul`, 경험치 곡선)을 찾아 `src/data/tuning.js`에 쓴다. 규칙·자료를 바꾸면 다시 돌린다.
- 맞추는 기준(보통 난이도): 보통 봇이 장마다 곳간 체력 40~85를 남기고 다시 하기 없이 이긴다(씨앗 셋 중 둘 이상), 판 전체 55~65분, 레벨업 약 24번, 첫 레벨업은 1웨이브 안. 느긋 봇은 판 전체에서 1~4번 진다. 잘함 봇은 거의 안 진다.
- 시뮬레이션 시간 기준이다. 사람은 카드 고르기·장 끝 카드·메뉴에서 멈춘 시간과 다시 하기가 더해져 대략 1시간이 된다.
- 결과 기록은 `tools/out/balance-report-*.txt`.

### 주소 뒤 옵션

| 옵션 | 뜻 |
| --- | --- |
| `?bot` `?bot=normal` `?bot=lazy` | 봇이 수비대장을 몬다(기본 good) |
| `?speed=N` | 시뮬레이션 배속(검사용, 0.05~60) |
| `?seed=N` | 씨앗 고정 |
| `?nosave` | 저장하지 않음 |
| `?chapter=N` | N장 시작으로 건너뛴 연습 판(저장 안 함, 기록에 연습 판으로 표시) |
| `?fixed` | 자동 화질 조절 끔 |
| `?nofx` | 후처리 끔 |
| `?dpr=N` | 렌더 배율 |
| `?stats` | 그리기 수·삼각형 수 표시 |

봇·연습 판·`?nosave`·검사 손잡이(`window.acornDock`)를 쓴 판은 저장하지 않고 기록에 연습 판으로 남는다.

### 검사 손잡이

`window.acornDock`: `sim`, `view`, `ui`, `jump(장)`, `speed(n)`, `bot(on, skill)`, `state()`. 꺼내는 순간 그 판은 연습 판이 된다.

## 사람이 할 검사

자동 검사가 못 보는 것: 실제 폰에서의 손맛(조이스틱, 패드에 서는 느낌, 카드 누르기), 프레임, 소리 크기, 한 시간 동안의 재미와 난이도 곡선. 장마다 걸린 시간과 진 횟수를 적어 주면 `tuning.js`를 다시 맞춘다.
