# 도토리 수비대: 코드 구조

브라우저 하나로 도는 정적 게임이다. 서버가 없다. Vite가 제목 화면과 three.js로 그리는 게임 화면을 따로 묶는다(`vite.config.js`, `base: './'`). 모듈 사이의 약속(상태, 사건, 명령, API, 확정 규칙)은 [CONTRACT.md](CONTRACT.md)가 기준이다.

## 큰 그림

```
          ┌──────────── src/data (순수 자료) ───────────┐
          │ towers enemies constants map waves chapters │
          │ perks text tuning                           │
          └──────────────────────┬──────────────────────┘
                                 │
 입력 ─► src/ui ──명령──► src/sim (결정적 시뮬레이션, 노드에서도 돈다) ──사건──┬─► src/view (three.js, 타격감)
          ▲                         │  state (읽기 전용)                     ├─► src/ui (HUD·판·카드·미니맵)
          └───────── state ─────────┘                                         └─► src/audio (Web Audio 합성)
                                 src/main.js + src/game (루프, 저장, 연습 판, 검사 손잡이)
```

- **시뮬레이션과 그림을 나눴다.** `src/sim`은 three·DOM·`Math.random`·시계를 쓰지 않는다. 그래서 같은 코드가 브라우저에서도, 노드의 밸런스 도구와 검사에서도 돈다.
- 한 프레임: `sim.setMove(ui.move)` → `sim.step(dt × view.timeScale())` → `sim.drainEvents()`를 view·ui·audio에 나눠 줌 → 각자 `update(state)` → 그리기. 멈춤(창 숨김·메뉴)은 루프가 `step`을 부르지 않는 것으로 한다.
- 시뮬레이션은 1/60초 고정 틱으로 돈다. 한 번에 넘기는 시간과 틱 수에 상관없이 같은 입력이면 같은 결과다(`step(0.25)` = 1/60초씩 15번).

## src 구조

### 시뮬레이션 `src/sim`

| 파일 | 하는 일 |
| --- | --- |
| `index.js` | `createSim`(새 판·끝없는 숲·저장본에서), `step`, `cmd`, `drainEvents`, `save`, `towerInfo`, `buildOptions`, `recommendPlotId`, `todo`. 틱 차례(CONTRACT §13.1)를 돈다 |
| `world.js` | 상태 만들기, 씨앗 난수, 지도 런타임(열린 땅·길·터), 걷기 판정 |
| `waves.js` | 굴별 무리 출현, 다음 웨이브 변형 예고, 겹쳐 부르기·자동 출발과 보너스, 장 흐름·끝없는 숲 무리 만들기 |
| `enemies.js` | 길 따라 걷기, 느림·젖음·껍질·굴리기·회복·두더지 박자·뒤집힘 등 적 상태, 보스 기술과 체력 문턱 |
| `towers.js` | 초소 능력치·응원·깨우기, 버튼 결제·갈래 구매, Lv5·유료 별 룰렛과 계열별 보정, 짓기·갈래 카드와 추천 터에 쓸 값 |
| `combat.js` | 겨냥과 공격, 탄 이동·폭발·연쇄·독, 낙엽 덫 깔기·터지기(`s.traps`), 치명타와 숨은 적의 범위 피해, 솔방울 폭격 |
| `economy.js` | 처치와 곳간 피해 판정, 도토리의 생성·합치기·자석·도둑, 대박과 보급 슬롯 보상 |
| `luck.js` | 처치로 피버 게이지 채우기, 피버 시작·종료와 남은 시간, 초소에 행운 별 붙이기, 보급 슬롯 뽑기(`rollSlot`)와 전체 버프(`addBuff`). `fever`·`luckyUpgrade` 사건을 보낸다 |
| `perks.js` | 카드 효과 해석(CONTRACT §3.6), 레벨업 줄, 카드 뽑기·다시 뽑기 |
| `checkpoint.js` | 웨이브·장 저장본 찍기, 저장 묶음 검사(`badSave`), 되돌리기 |
| `todo.js` | 할 일 줄 글 |
| `bot.js` `bot-nav.js` | 자동 플레이 봇(잘함·보통·느긋)과 0.5m 격자 길찾기. 밸런스 도구·검사·`?bot`이 쓴다 |

### 자료 `src/data`

`towers.js`(초소 8종 × 단계·갈래, 값표), `enemies.js`(적·보스, 변신하는 적의 새끼 `TRANSFORMS`, 떼 몸집 `FODDER`, 날 수 있는지 `flies`), `constants.js`(조정값 한곳), `map.js`(지도·길·터·장식, 고정 씨앗으로 장식을 흩뿌림), `waves.js`(20×6웨이브), `chapters.js`, `late.js`(스테이지 9~20의 규칙: 체력 1 + 0.24d + 0.0133d² 배 · 걸음 · 마릿수, 스테이지 5·6·7의 웨이브 묶음을 돌려 쓰고 20은 곰의 8. 스테이지당 웨이브 수 `STAGE_WAVES`도 여기 한 곳), `perks.js`(카드와 대체 카드), `road-cues.js`(길의 이름 `ROAD_SIDES`·색 — 길 이름은 이 표 하나에서 읽는다), `text.js`(이야기·적 소개·팁·하는 법), `tuning.js`(밸런스 도구가 고쳐 쓰는 배율).

### 그림 `src/view`

| 파일 | 하는 일 |
| --- | --- |
| `index.js` | `createView`: 사건을 받아 연출을 띄우고 상태에 맞춰 모델을 움직인다. `worldToScreen`, `setOverview`, `setRecommend`, `timeScale` |
| `renderer.js` `lighting.js` `postfx.js` | 렌더러, 가을 오후 빛, 후처리(잉크 외곽선·n8ao·블룸·톤매핑·SMAA)와 자동 화질 조절 |
| `camera.js` | 수비대장 따라가기, 숲 전체 보기, 장 열림 투어, 보스 비추기, 흔들림 |
| `terrain.js` `village.js` | 땅(풀·흙길 그림), 장식·울타리·곳간·터·추천 고리, 장 열림 연출 |
| `enemies.js` `instances.js` `rig-parts.js` `art.js` `portable.js` | 적 인스턴싱(번쩍임·납작·상태 색), 보스·초소·수비대장 리그 연결, 기기 호환 |
| `disable-looks.js` `disable-marks.js` | 보스별 무력화 색·그림 표 `DISABLE_LOOK`(아홉 보스), 이벤트로 멈춘 초소의 모습을 기억하는 `DisableBook`(보기와 화면이 하나씩), 예고 원·고리·멈춘 초소의 고리·빛·그림 셋·흙더미/얼음(그림 하나, 층 셋) |
| `items.js` `effects.js` `numbers.js` `glyphs.js` `feel.js` | 탄·도토리·보급, 폭발·번개·빛줄기·쓰러짐·첫눈·축제, 피해 숫자와 ★N 글자(글자판 사각형, 장면 뒤에 그리기 호출 1번), 타격감 상수 한곳 |
| `ambient.js` `wind.js` | 마을 다람쥐·새·반딧불·낙엽을 움직인다. 바람 셰이더가 풀과 나무의 뿌리를 고정하고 끝을 흔든다 |
| `leak-runners.js` `scenery-fade.js` | 곳간을 턴 동물과 보스가 항아리를 들고 달아나는 연출, 수비대장·보스를 가리는 장식 비치게 하기 |
| `level-up.css` | 대장의 레벨업 연출이 끝나면 화면 아래에 카드 판을 펼친다. 판과 입력은 UI가 맡는다 |

### 화면 `src/ui`

- `index.js`가 HUD와 위쪽 알림 띠, 보스 등장·체력 줄, 연속 처치를 맡는다. `luck.js`는 피버 게이지·대박 효과·보급 슬롯머신과 버프 칩을 그린다. 슬롯은 알림 줄과 따로 자기 대기열을 쓰고, 시뮬레이션이 `crateRoll`로 보낸 결과에서 세 칸이 차례로 멈춘다. `stars.js`는 초소의 Lv5·유료 별 결과를 중앙 릴에서 순서대로 보여 준다(릴 하나, 클래스 `.ag-star-reel`). `clock.js`는 HUD의 주기 일(.12초 박자의 HUD 갱신, 초소 판·월드 층·미니맵·할 일의 차례, 보스 줄 초시계)을 시계 하나로 돈다.
- `wave-hints.js`는 다음 웨이브의 요령과 할 일 문구를 번갈아 보여 주고 누르면 펼친다. `tray.js`는 짓기 판·초소 판·갈래 비교·판매를, `world.js`는 패드 값표·추천 터·화면 밖 핀·미니맵(예고받은·멈춘 초소는 초소 점 뒤에 보스 색 원을 깔고, 원은 작은 지도에서도 점 밖으로 나오게 `markRadius`가 정한다)을 맡는다.
- `input.js`는 조이스틱·키보드 입력을 받고 창이 뜨거나 멈추면 이동을 비운다. `screens.js`는 시작·멈춤 메뉴·도감·설정·레벨업·장 끝 카드·패배 조언·축제 화면을 연다. `share.js`는 기록 링크와 기기 기록·설정·닉네임을 맡는다. 아이콘은 `icons.js`, 화면 스타일은 `src/style.css`에 있다.

### 모델 `src/art`

모든 모델을 코드로 깎는다. `palette.js`(색 한곳), `geo.js`·`rig.js`(정점 색·합치기·리그 캐시, 같은 모델은 지오메트리·재질 공유), `hero.js`, `enemies.js`, `bosses.js`, `towers.js`·`tower-details.js`, `village.js`(곳간·패드·터), `props.js`(나무·버섯·오두막·무대…), `items.js`(탄·낙엽 덫 더미·도토리·보급 바구니), `details.js`. `art.html` + `src/artgallery.js`는 개발용 모델 갤러리다.

### 소리 `src/audio`

`synth.js`(목소리 제한이 있는 합성기), `effects.js`(효과음 조리법), `music.js`(장별 조성과 빠르기, 평소·웨이브·보스·축제 층과 박자 예약), `index.js`(사건 → 소리, 같은 종류 묶기, 빛줄기 지속음, 큰 사건 때 음악 줄이기).

### 묶음 `src/main.js` `src/game`

`main.js`(부팅, 주소 옵션, 메뉴 흐름, 루프, 멈춤, 충돌 화면, 검사 손잡이 `window.acornDock`), `game/save.js`(저장 묶음 읽고 쓰기, `-prev`·`-bad`, 다른 탭 감지, 저장 실패 알림), `game/practice.js`(연습 판: 원하는 장의 시작 상태 만들기).

### 측정 도구

`tools/balance.mjs`는 봇의 완주·곳간 체력·도토리 흐름을 승인 기준과 견준다. `tools/fun-metrics.mjs`(`npm run fun`)는 같은 시뮬레이션의 상태와 사건에서 첫 처치 시간, 분당 처치, 구매 간격, 폭격 충전, 행운 빈도를 집계한다. 씨앗별 결과를 모아 장별 중앙값과 범위를 출력하고, `--json`으로 원자료도 남긴다.

## 결정성

- 처치 보상·룰렛·별·웨이브 변형은 판의 씨앗 난수로 결정하고 그 상태를 저장한다. 끝없는 숲의 무리 편성은 판의 씨앗과 웨이브 번호로 따로 계산하므로 미리 보기를 열어도 다음 추첨 결과가 바뀌지 않는다.
- 배열은 순서를 지켜 줄이고(맨 끝과 바꿔 지우지 않음), 겨냥이 같으면 먼저 나온 적을 고른다.
- 그림·소리는 결정성과 상관없다(자유롭게 `Math.random`을 쓴다). 히트스톱·슬로모션은 루프가 `step`에 넘기는 시간만 줄인다.

## 저장

- 열쇠 `acorn-guard-save-v1`(스토리)과 `acorn-guard-endless-v1`(끝없는 숲): `{ v, rules, run, checkpoints: { wave, chapter }, mvp }`. 저장본은 웨이브가 시작되기 직전, 장을 깬 순간(`cleared`), 다음 장으로 넘어간 순간, 다시 하기 직후에 시뮬레이션이 스스로 찍고(`checkpoint` 사건), 루프가 그때 쓴다. 숲의 적·탄·바닥 도토리는 저장하지 않는다.
- 탭 여러 개: 놀고 있는 탭만 `acorn-guard-lease`를 5초마다 갱신한다. 다른 탭의 갱신이 15초 넘게 끊기면 이어받는다. 칸에 다른 판이나 더 진행된 저장이 들어 있으면 덮어쓰지 않고 읽기 전용이 된다. 쓰기에 실패하면 다시 시도한다.
- 쓰기 전에 앞 값을 `-prev`에 둔다. 손상된 저장은 `-bad`에, 규칙 13 이전의 진행은 `-legacy` 계열 키에 원문으로 보관한다. 보관에 실패하면 기존 슬롯을 유지한다. 이전 진행은 한 번 안내하며 기록은 남긴다. 저장이 안 되는 브라우저에서도 판은 계속된다.
- 준비 시간은 `buildLeft`, 확정한 출발은 `waveStart: { called, bonus }`로 구별한다. 출발을 복원하면 3초 동안 가속·피버·강화 유예·도토리 비를 멈춰 두고 당시 보너스를 한 번 지급한다. [모듈 계약 §13.21](CONTRACT.md)
- 연습 판·봇·`?nosave`는 저장하지 않는다. `run`(시작 난이도, 도움 받음, 연습 판)은 다시 하기로 되돌려도 지워지지 않는다.
- 그 밖의 열쇠: `acorn-guard-records-v1`(이 기기 기록·끝없는 숲 열림), `acorn-guard-settings-v1`, `acorn-guard-nick-v1`.

## 성능

- 같은 모양은 인스턴스 한 묶음으로 그린다(적 종류마다, 탄 종류마다, 도토리, 가루). 초소 리그는 메시 3개 이하, 보스 5개 이하. 정적 장식은 합친다. 매 프레임 새 객체를 만들지 않는다.
- 시뮬레이션은 공간 격자로 가까운 적을 찾는다. `tests/sim.test.mjs`의 부하 검사는 많은 적과 초소가 있는 판의 고정 틱을 측정한다.
- 성능 통합판은 프레임 시간 p95와 놓친 프레임을 보고 화질을 조절한다. 폰 자동 설정은 DPR 상한 1.25, 그림자 512², AO·블룸 끔으로 시작한다. `2e0d60e`의 `docs/PERFORMANCE.md`에 데스크톱 측정값과 실기 확인 항목이 있다.
