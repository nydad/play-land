# 귀문타자 GHOST SLUGGER

**자정, 서울에 귀문이 열렸다. 해 뜰 때까지 배트 하나로 버틴다.**

오락실 벨트스크롤 액션에 로그라이트를 얹은 1인용 웹 게임이다. 00:00 을지로 3가에서 시작해 6개 STAGE를 지나 05:47 해 뜰 때까지 버틴다. 한 판은 30~40분. 판마다 지도와 부적 조합이 달라지고, 코인은 무제한이다. 대신 전투는 봐주지 않는다.

- 바로 하기: [release/GhostSlugger.html](release/GhostSlugger.html)을 내려받아 Chrome, Edge, Safari 같은 브라우저로 연다. 설치나 인터넷 연결이 필요 없다.
- 웹에 올리기: `npm run build`가 만든 `dist/`를 정적 호스팅에 그대로 올린다.

## 조작

| 동작 | 키보드 | 패드 | 터치 |
| --- | --- | --- | --- |
| 이동 | 방향키 / WASD | 스틱 · 십자키 | 왼쪽 아무 곳(플로팅 스틱) |
| ATTACK (누르고 있으면 CHARGE) | Z / J | X · RT | ATK |
| JUMP | X / K / Space | A | JUMP |
| DODGE | C / L / Shift | B · LB | DODGE |
| SPECIAL | V / I | Y · RB | SP |
| PAUSE | Esc / Enter / P | Start | II |

메뉴는 마우스 클릭과 터치로도 고른다. 폰은 가로로 든다. 탭을 벗어나면 자동으로 PAUSE가 걸린다.

## 핵심 기술

| 기술 | 방법 | 효과 |
| --- | --- | --- |
| COMBO | ATTACK ×3 | 세 번째가 마무리 타격이다. 맞은 적이 날아가 뒤에 있는 적을 친다. |
| SWEET SPOT / HOME RUN | ATTACK을 모았다가 뗀다 | 배트가 빛나는 순간 떼면 SWEET SPOT, 끝까지 모으면 HOME RUN. |
| JUST DODGE | 맞기 직전에 DODGE | 시간이 느려지고 다음 타격이 치명타. 보스의 돌진에 성공하면 OPENING(경직). |
| DODGE ATTACK | DODGE 도중에 ATTACK | 회피를 끊고 곧바로 올려친다. THROWING KNIFE가 있으면 비수 2개도 날아간다. |
| JUST HIT | 날아오는 탄에 맞춰 ATTACK | 탄을 되받아친다. 흰 테두리 탄은 못 받아친다. |
| GRAB | 적에게 붙어서 민다 | ATTACK은 무릎, 방향+ATTACK은 던지기. |
| SPECIAL | 기력 1칸 | 백호를 부른다. 기력이 없으면 HP를 깎아 돌려치기. |
| 내려찍기 | 공중에서 ATTACK | 착지 충격파. 땅을 타고 오는 충격파는 JUMP로 넘는다. |

빨간 테두리는 공격 예고다. 보스는 예고가 길고 아프다.

## 한 판의 구조

1. **STAGE 지도**: STAGE마다 4~5열짜리 갈림길 지도가 새로 깔린다. 다음 칸을 골라 BOSS까지 간다.

   | 칸 | 내용 |
   | --- | --- |
   | FIGHT | 일반 전투. 칸에 적힌 계열(火 雷 魂 鐵 風)의 부적이 보상으로 나온다. |
   | ELITE | 센 놈들이 나오는 전투. 부적과 보물을 함께 준다. |
   | 24H | 편의점. 부적, 보물, 컵라면, REROLL TOKEN을 엽전으로 산다. |
   | REST | HP 35% 회복, 또는 부적 하나 LV +1. |
   | ??? | 골목 이벤트. 대개 뭘 내줘야 뭘 준다. |
   | BONUS | HOME RUN DERBY. 25초 동안 몰려오는 적을 날려 점수를 번다. |
   | BOSS | STAGE 보스. 이기면 보물을 하나 고르고 HP를 회복한다. |

2. **부적(CHARM)**: 슬롯은 BAT, SWING, DODGE, SPECIAL 네 개다. 같은 슬롯에 새 부적을 넣으면 교체되고, 같은 부적을 또 얻으면 LV이 오른다(최대 4). 서로 다른 계열 두 개가 맞으면 DUO 부적이 열린다. 계열 5개(火 FIRE, 雷 THUNDER, 魂 SOUL, 鐵 IRON, 風 WIND) × 4슬롯 + DUO. 등급은 COMMON / RARE / EPIC이고, DUO는 LEGEND다.
3. **보물(TREASURE)**: 16종 패시브. 판 전체에 적용된다.
4. **LIFE와 CONTINUE**: HP가 바닥나도 LIFE가 남아 있으면 그 자리에서 다시 일어난다. LIFE를 다 잃으면 CONTINUE 화면이 뜨고, START를 누르면 같은 전투에서 이어 간다. 이어 가면 점수는 0으로 돌아가고(끝자리는 사용한 크레딧 수), HI-SCORE에는 가장 높았던 크레딧 하나의 점수가 오른다. EXTEND는 60,000 / 180,000점, 이후 250,000점마다.

## STAGE와 BOSS

| STAGE | 시각 | 장소 | BOSS |
| --- | --- | --- | --- |
| 1 | 00:00 | MIDNIGHT MARKET 을지로 3가 | JANGSEUNG 천하대장군 · THE GENERAL |
| 2 | 01:00 | NEON ARCADE 잠실 | DUEOKSINI 두억시니 · CLEANUP HITTER |
| 3 | 02:00 | LAST TRAIN 종점 | GANGNIM 강림차사 · RED ROPE |
| 4 | 03:00 | BLOSSOM RIVER 여의도 | WOLHA 월하 · FAN DANCER |
| 5 | 04:00 | NAMSAN TOWER 해방촌 옥상 | BULGASARI 불가사리 · IRON EATER |
| 6 | 05:00 | RED MOON 인왕산 | HEUKBEOM 흑범 · MOUNTAIN KING |

보스는 체력이 줄면 RAGE, 마지막 보스는 FINAL RAGE까지 패턴이 바뀐다. 보스 체력바 아래 노란 선은 POISE다. 다 채우면 OPENING이 열린다.

## 판 밖에서 남는 것

- **DANBI / TAEJIN**: 단비는 파워형. 태진은 속공형이고, 첫 보스를 쓰러뜨리면 열린다.
- **MERIT(공덕)과 DOJO**: 판이 끝날 때마다 공덕이 쌓인다. DOJO에서 최대 HP, 공격력, 기력, REROLL, 시작 엽전, 희귀 부적 확률, 보스 후 회복, EXTRA LIFE를 영구 강화한다.
- **GATE 0~10**: 한 번 깨면 다음 GATE가 열린다. GATE마다 규칙이 하나씩 더 매워진다(물가, 회복량, 받는 피해, 적 반응 속도, LIFE 등).
- **DAILY RUN**: 날짜별 시드. 그날은 다들 같은 지도로 뛴다. DOJO 강화는 꺼진다.
- **RECORDS**: HI-SCORE 10위와 이니셜, 통계. 데이터는 브라우저 로컬 저장소에 남는다.

## 개발

Node.js 20 이상이 필요하다.

```bash
npm ci
```

```bash
npm run build      # dist/(웹 배포용)와 release/GhostSlugger.html(단일 파일)
```

```bash
npm run serve      # dist/를 http://localhost:5317 에서 띄운다
```

```bash
npm test           # 시뮬레이션 단위 테스트(전투, 보스, 지도, 부적, 결정론, 한 판 완주)
```

```bash
npm run balance    # 봇 세 단계(novice, average, expert)의 난이도 보고서
```

```bash
node tests/journey.mjs 12 expert   # 실제 빌드를 Chromium에서 봇이 끝까지 플레이, 화면마다 캡처
```

```bash
node tests/screens.mjs             # 모든 화면을 바로 열어 output/screens/에 캡처(폰 가로·세로 포함)
```

`npm run art`는 `assets/` 원화를 게임 해상도로 줄여 다시 굽는다. 결과물은 `assets/gen/`에 커밋되어 있어 평소에는 돌릴 필요가 없다.

### 구조

| 경로 | 내용 |
| --- | --- |
| `src/core/` | 픽셀 렌더러, 입력(키보드·패드·터치), 4채널 칩 사운드 |
| `src/sim/` | 게임 규칙. 브라우저 없이 Node에서 돈다(테스트와 봇이 같은 코드를 쓴다) |
| `src/data/` | 적, 보스, 부적, 보물, 스테이지, 이벤트, 음악 데이터 |
| `src/view/` | 월드, HUD, UI 그리기 |
| `src/scenes/` | 화면들: 타이틀, 선택, 지도, 전투, 보상, 상점, 휴식, 이벤트, CONTINUE, 엔딩, 기록 |
| `scripts/` | 빌드, 원화 굽기, 글꼴 추출, 로컬 서버 |
| `tests/` | 단위 테스트, 밸런스 보고서, 브라우저 플레이 테스트 |
| `docs/` | [설계](docs/DESIGN.md) · [밸런스](docs/BALANCE.md) · [원화 프롬프트](docs/ART.md) |

## 크레딧

- 원화: 이미지 생성 도구로 만들었고, 480×270(전투 화면은 1.5배)으로 줄여 팔레트를 정리했다. 프롬프트는 [docs/ART.md](docs/ART.md)에 있다.
- 글꼴: [갈무리](licenses/Galmuri.md)(게임 내 비트맵 글꼴), [Black Han Sans](licenses/BlackHanSans.txt)(타이틀 로고).
- 음악과 효과음은 게임 코드가 실시간으로 합성한다.
