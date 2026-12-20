# 고스트 슬러거 GHOST SLUGGER

**자정, 서울에 귀문이 열렸다. 해 뜰 때까지 친다.** SWING TILL SUNRISE

오락실 벨트스크롤 액션에 로그라이트를 얹은 1인용 웹 게임이다. 00:00 을지로 3가에서 시작해 STAGE 6개를 지나 05:47 해 뜰 때까지 버틴다. 한 판은 30~40분. 판마다 지도와 부적 조합이 달라진다. CREDIT은 FREE PLAY라 얼마든지 넣을 수 있지만, CONTINUE하면 점수가 0으로 돌아간다.

- 바로 하기: [release/GhostSlugger.html](release/GhostSlugger.html)을 내려받아 Chrome, Edge, Safari 같은 브라우저로 연다. 설치나 인터넷 연결이 필요 없다.
- 웹에 올리기: `npm run web`이 만든 `release/GhostSlugger-Web.zip`을 풀어 내용물 전체를 정적 호스팅에 올린다.

## 조작

| 동작                          | 키보드          | 패드          | 터치                      |
| ----------------------------- | --------------- | ------------- | ------------------------- |
| 이동                          | 방향키 / WASD   | 스틱 · 십자키 | 왼쪽 아무 곳(플로팅 스틱) |
| ATTACK (누르고 있으면 CHARGE) | Z / J           | X · RT        | ATK                       |
| JUMP                          | X / K / Space   | A             | JUMP                      |
| DODGE                         | C / L / Shift   | B · LB        | DODGE                     |
| SPECIAL                       | V / I           | Y · RB        | SP                        |
| PAUSE                         | Esc / Enter / P | Start         | II                        |

메뉴는 마우스 클릭과 터치로도 고른다. 폰은 가로로 든다. 탭을 벗어나면 PAUSE가 걸린다.

## 기술

| 기술                           | 방법                                 | 효과                                                                                                      |
| ------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| COMBO                          | ATTACK 연타                          | 마지막 타격이 마무리 타격이다. 날린 적이 뒤에 있는 적을 친다.                                             |
| CHARGE → SWEET SPOT → HOME RUN | ATTACK을 누르고 있다가 뗀다          | 배트가 빛날 때 떼면 SWEET SPOT, 끝까지 모으면 HOME RUN(관통, 큰 넉백).                                    |
| RUN                            | 같은 방향 두 번                      | 달리며 ATTACK은 돌진, JUMP는 멀리뛰기.                                                                    |
| POUND                          | 쓰러진 적 옆에서 ATTACK              | 바닥째 찍는다. 쓰러질 때마다 한 번.                                                                       |
| JUST DODGE                     | 맞기 직전에 DODGE                    | 시간이 느려지고 다음 타격은 CRIT. 보스와 현상범의 돌진에 성공하면 OPENING.                                |
| DODGE ATTACK                   | DODGE 도중에 ATTACK                  | 회피를 끊고 곧바로 올려친다.                                                                              |
| JUST HIT                       | 날아오는 탄에 맞춰 ATTACK            | 탄을 되받아친다. 흰 테두리 탄은 못 친다.                                                                  |
| GRAB                           | 적에게 붙어서 좌우로 민다            | ATTACK은 무릎, 방향+ATTACK은 던지기, JUMP는 메치기. OPENING 중인 보스도 잡힌다: 무릎 두 번 뒤 SLAM.       |
| SPECIAL                        | 기력 1칸                             | 단비는 백호, 태진은 WISP DASH. 잡고 쓰면 필살 던지기(HP는 안 든다). 기력이 없으면 돌려치기(맞히면 HP -8). |
| 내려찍기                       | 공중에서 ATTACK                      | 땅을 타고 오는 충격파는 JUMP로 넘는다.                                                                    |
| ITEM                           | 적도 탄도 없을 때 발밑 물건에 ATTACK | 줍는다. 들고 있으면 맞힐 적이 없을 때 ATTACK, 붙은 적이 있으면 ↑/↓+ATTACK. 아래 표 참고.                  |

빨간 테두리와 바닥의 빨간 표시는 공격 예고다. 보스는 예고가 길고 아프다.

### 두 사람

|               | DANBI 단비                                                   | TAEJIN 태진                                               |
| ------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| 스타일        | POWER, HP 100                                                | SPEED, HP 84, WISP BAT 부적을 들고 시작                   |
| COMBO         | ATTACK ×3                                                    | ATTACK ×4. 세 번째는 찔러서 세우고, 네 번째가 마무리 타격 |
| 쓰러진 적     | SLAM: POUND 대신 내려쳐서 다시 띄운다                        | POUND                                                     |
| 던지기        | GIANT SWING: 잡고 앞+ATTACK, 두 바퀴 돌려 주위를 쓸고 던진다 | 보통 던지기                                               |
| SPECIAL       | 백호: 줄을 달려 지나간다                                     | WISP DASH: 줄을 세 번 긋는다(그동안 무적)                 |
| 잡고 SPECIAL  | TIGER SWING: 세 바퀴, 더 넓고 세게                           | FUNGO: 띄워서 HOME RUN                                    |
| 공중          | 내려찍기                                                     | 올려치기, 한 번 더 누르면 내려찍기                        |
| 달리며 ATTACK | SLIDE: 미끄러져 들어가 넘어뜨린다                            | FLYING KNEE: 줄을 뚫고 마지막 적을 띄운다                 |
| 방어와 회피   | ARMOR: CHARGE 중엔 맞아도 안 밀린다(연달아 맞으면 넘어진다)  | 맞힌 순간 DODGE로 끊고, DODGE 중에 또 DODGE               |

태진은 첫 보스를 쓰러뜨리면 열린다.

### 주워 쓰는 것

| 물건                | 쓰는 법                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| BASEBALL 야구공     | 줍고 ATTACK을 누르면 띄워서 쳐 날린다(3번). 쥔 채로 누르고 있으면 CHARGE, 날아오는 탄이 있으면 배트로 JUST HIT. |
| BRIQUETTE 연탄      | 쳐 날리면 맞은 자리에서 터진다(1번).                                                                            |
| MANHOLE 맨홀 뚜껑   | 들어 올렸다가 바닥으로 굴린다. 줄에 선 적을 모두 넘어뜨린다(2번).                                               |
| FIRECRACKER 폭죽    | 던지면 1초 뒤 터져 주위를 넘어뜨린다(1번). STAGE 2부터.                                                         |
| SOJU 소주병         | 던지면 깨지며 3초 동안 불이 붙는다(2번). STAGE 4부터.                                                           |
| 밥, 치킨            | HP 15 / 40 회복. HP가 가득하면 점수(1,000 / 2,500).                                                             |
| 사이다              | 기력 +60.                                                                                                       |
| 엽전                | COINS. 24H와 이벤트에서 쓴다. 땅에 오래 두면 사라진다.                                                          |
| GOLD TOAD 금두꺼비  | 5,000점.                                                                                                        |
| BASEBALL CARD #1~#5 | 장당 2,000점. 한 CREDIT에 다섯 장을 모으면 FULL SET 30,000점.                                                   |

나무 상자와 드럼통을 부수면 이것들이 나온다. 전투 방 첫 화면에는 대개 STAGE의 물건 하나가 놓여 있다. 물건을 들고 다니는 적도 있다. 마무리 타격으로 쓰러뜨리면 가끔, ELITE는 언제나 떨어뜨린다. 보스 방은 드럼통 하나와 물건 하나로 시작하고, 보스가 바닥을 울리면 드럼통이 굴러 들어온다(20초에 한 번까지).

## 방

- FIGHT와 ELITE 방은 두 구역이다. 첫 구역을 정리하면 GO가 뜨고, 오른쪽 끝으로 걸어 나가면 다음 구역에서 마지막 웨이브가 기다린다. SIEGE와 TICKET CHECK 매복은 한 구역이다.
- BOSS와 BATTING CAGE는 한 화면짜리 경기장이다. 카메라가 고정되고 화면 끝이 벽이다.
- 적은 양쪽 끝에서 걸어 들어오거나, 양쪽에서 동시에 오거나(pincer), 위에서 떨어지거나, 뒤쪽 문에서 나온다.

### STAGE 장치

STAGE마다 적이 아닌 위험이 하나씩 있다. 모두 먼저 예고하고, 귀신도 똑같이 다친다. 장치는 구역마다 따로 굴린다. 그 STAGE 것이 절반 남짓, STAGE 3부터는 앞 STAGE 것이 다섯에 하나, 나머지는 없다. 지도 아래 줄과 구역 첫머리에 이름이 나온다.

| STAGE | 장치      | 내용                                                                         |
| ----- | --------- | ---------------------------------------------------------------------------- |
| 1     | 연탄 화덕 | 배트로 치면 넘어가며 터진다(빨간 원이 먼저).                                 |
| 2     | 오락기    | CONTINUE를 센다. 0이 되면 귀신이 기어 나온다. 그 전에 부순다.                |
| 3     | 막차 인파 | 줄 하나에 불이 들어오고 차임이 울린 뒤, 화면 끝에서 인파가 그 줄을 달려간다. |
| 4     | 강바람    | 꽃잎과 화살표가 먼저 오고, 모두가 바람 쪽으로 밀린다.                        |
| 5     | 낙뢰      | 옥상에 원이 그려지고 벼락이 떨어진다.                                        |
| 6     | 무당 북   | 배트로 치면 바닥을 타는 고리가 퍼져 귀신을 넘어뜨린다.                       |

## 한 판의 구조

1. **STAGE 지도**: STAGE마다 4~5열짜리 갈림길 지도가 새로 깔린다. 다음 칸을 골라 BOSS까지 간다.

   | 칸    | 내용                                                                                                    |
   | ----- | ------------------------------------------------------------------------------------------------------- |
   | FIGHT | 일반 전투. 보상 부적은 주로 칸에 적힌 계열(火 雷 魂 鐵 風)이다. STAGE 2부터 일부 칸에 방 규칙이 붙는다. |
   | ELITE | 현상범(BOUNTY)이 나오는 전투. 이기면 부적, 두 번에 한 번은 보물도 고른다.                               |
   | 24H   | 편의점. 부적 2개, 보물 1개, 컵라면, REROLL을 엽전으로 산다.                                             |
   | REST  | HP 35% 회복, 또는 부적 하나 LV +1.                                                                      |
   | ???   | 골목 이벤트 11종. 대개 뭘 내줘야 뭘 준다.                                                               |
   | BONUS | HOME RUN DERBY 또는 BATTING CAGE. 한 판에 최대 두 번, 적어도 한 번은 나온다.                            |
   | BOSS  | 1~5는 정산 후 HP 25% 회복과 보물 하나. 6은 LAST PITCH로 이어진다.                                       |

2. **방 규칙**: HORDE(떼로 오지만 HP 0.6배), SIEGE(포장마차를 지킨다. 적 절반이 포장마차를 노린다), BLACKOUT(STAGE 3부터. 내 주위만 보인다), TIME ATTACK(제한 시간 안에 끝내면 보너스), LAST CAR(STAGE 3에만 하나. 열차 세 칸을 화면이 저절로 밀고 간다. 적은 문과 선반, 앞 칸에서 나온다). 지도에서 미리 보인다.
3. **ELITE와 현상범**: 마지막 웨이브에 이름 있는 현상범이 하나 나온다. 1.3배 크기, 체력 2.5배(무거운 적은 1.6배), 변종 표식 1~2개, 고유 기술(돌진, 부채, 회전, 질주, 연타, 지진, 포효). POISE를 다 채우거나 돌진을 JUST DODGE하면 OPENING. 쓰러뜨리면 5,000점과 야구 카드. STAGE 4부터는 변종 ELITE가 하나 더 따라 나온다. STAGE 2, 4, 5에는 MID BOSS가 하나씩 있다(OKSAJANG 옥사장, BAENGNANG 백랑, GEUMGANG 금강역사). 지도에서 MID가 붙은 방에 들어가면 나온다.
4. **변종**: 일반 적에도 표식이 붙는다. SWIFT 날쌘, ARMORED 질긴, BLAZE 불붙은, PHANTOM 흐릿한, LEECH 피 빠는. 색이 다른 친척도 있다. TWIN MASK(쓰러지면 둘로 갈라진다), EXPRESS(불 들어온 줄을 달려와 다른 귀신까지 쓸어 버린다), STOKER(서 있는 자리에 연탄을 던진다. 쳐서 돌려보낼 수 있다), BIG MASK(크고 느리다. 한 방에 넘어뜨린다), RED MASK(앞에서 친 건 막고 밀쳐 낸다), AXE CHAIN(바닥의 붉은 원만큼 사슬을 돌린다), RAZOR FAN(줄을 맞춰 두 번 돌진해 벤다), SHADE FOX(연기가 피면 등 뒤에서 벤다), PACK LEADER(울부짖으면 주위 귀신이 빨라진다).
5. **부적(CHARM)**: 슬롯은 BAT, SWING, DODGE, SPECIAL 네 개다. 같은 슬롯에 새 부적을 넣으면 SWAP, 같은 부적을 또 얻으면 LV UP(최대 4, LV3에서 효과가 하나 더 붙는다). 계열 5개 × 슬롯 4개 = 20종. 서로 다른 두 계열이 맞으면 DUO 부적 10종이 열린다. 카드 아래에 그 부적으로 열리는 DUO(DUO OPEN)와 SWAP으로 잃는 DUO(DUO LOST)가 뜬다. 받을 수 있는 DUO가 있으면 부적 보상 세 번 안에 한 번은 나온다. 등급은 COMMON, RARE, EPIC이고 DUO 카드에는 DUO라고 적힌다. 가진 부적이 있으면 카드 한 장은 LV UP이다. 카드 두 장이 SWAP이면 한 장은 쌓이는 작은 부적(MINOR)으로 바뀐다. 부적이 직접 주는 피해(불, 번개, 혼불, 잔상, 회오리)는 STAGE를 따라 커진다(STAGE 6에서 ×1.84). 카드와 BUILD 화면에서 현재 스테이지의 피해량을 확인할 수 있다.
6. **보물(TREASURE)**: 24종 패시브. BOSS 보상, 두 번에 한 번 ELITE 보상, 24H에서 얻는다. 다 가지면 보물 대신 부적이 나온다. STAGE 2 보스부터 보스 보상에는 BOSS TREASURE(코르크 배트, 작두, 짚신)가 한 장 섞인다. 규칙 하나를 바꾸고 값을 받아 간다.
7. **LIFE와 CREDIT**: CREDIT 하나에 LIFE 2(HUD에는 남은 여분이 =1로 보인다). HP가 바닥나도 LIFE가 남아 있으면 그 자리에서 다시 일어난다. LIFE를 다 잃으면 CONTINUE 화면이 뜨고, 이어 가면 같은 전투에서 새 CREDIT으로 시작한다. 점수는 0으로 돌아가고(끝자리는 쓴 CREDIT 수), HI-SCORE에는 가장 높았던 CREDIT 하나의 점수가 오른다.
8. **LAST PITCH**: 흑범 다음, 05:46에 공이 하나 더 온다. Z를 누르고 있으면 CHARGE, 공이 배트에 닿을 때 뗀다. 빠르면 EARLY, 늦으면 LATE, 안 치면 NO SWING, 셋 다 STRIKE다. STRIKE 셋이면 STRIKE OUT, 점수 없이 정산과 엔딩으로 간다.

## 점수

- 처치와 타격 점수에 COMBO 배율(최대 ×3)과 GATE 배율(GATE당 +10%)이 붙는다.
- **BANK**: 5 HITS 이상 COMBO는 HITS² × 4점(최대 20,000)이 HITS 아래에 쌓이고, COMBO가 끝나면 들어온다. 먼저 맞으면 날아간다. 20,000을 넘긴 뒤에는 HITS마다 400점씩 더 쌓인다. 이 몫은 SCORE에만 들어가고 EXTEND에는 세지 않는다.
- **RANK**: FIGHT와 ELITE 방마다 시간, 받은 피해, 스타일(DOUBLE 이상 동시 타격, JUST DODGE, JUST HIT, HOME RUN)로 S/A/B/C를 매긴다. 보너스 8,000 / 4,000 / 1,500 / 0.
- **STAGE CLEAR**: BOSS 점수에 TIME BONUS, NO DAMAGE, HP BONUS, STAGE RANK 보너스를 더한다. 뒤의 넷은 STAGE 번호만큼 곱한다.
- **방 규칙 보너스**: HORDE 3,000, SIEGE 5,000(포장마차가 서 있으면), BLACKOUT 3,000, TIME ATTACK 5,000(시간 안에), LAST CAR 5,000(문이 닫히기 전에).
- **BONUS**: HOME RUN DERBY는 25초 동안 몰려오는 적을 날린다. HOME RUN 하나에 2,000, SWEET SPOT으로 치면 1,000 더. COMBO(HITS)는 없다. BATTING CAGE는 피칭 머신이 던지는 공을 표적판 셋에 꽂는다. 셋을 다 넘기면 SWEEP.
- **LAST PITCH**: CHARGE를 다 채우고 NOW!에 맞춰 떼면 SWEET SPOT 100,000, 맞히기만 하면 HOME RUN 30,000. GATE 배율은 붙고 EXTEND에는 세지 않는다. 결과는 STAGE 6 정산에 한 줄로 남는다.
- **EXTEND**: 100,000 / 600,000점, 이후 1,000,000점마다 LIFE +1. GATE 배율은 세지 않는다. MVP STAR가 있으면 75,000 / 450,000, 이후 750,000마다.

## STAGE와 BOSS

| STAGE | 시각  | 장소                       | BOSS                                |
| ----- | ----- | -------------------------- | ----------------------------------- |
| 1     | 00:00 | MIDNIGHT MARKET 을지로 3가 | JANGSEUNG 천하대장군 · THE GENERAL  |
| 2     | 01:00 | NEON ARCADE 잠실           | DUEOKSINI 두억시니 · CLEANUP HITTER |
| 3     | 02:00 | LAST TRAIN 종점            | GANGNIM 강림차사 · RED ROPE         |
| 4     | 03:00 | BLOSSOM RIVER 여의도       | WOLHA 월하 · FAN DANCER             |
| 5     | 04:00 | NAMSAN TOWER 해방촌 옥상   | BULGASARI 불가사리 · IRON EATER     |
| 6     | 05:00 | RED MOON 인왕산            | HEUKBEOM 흑범 · MOUNTAIN KING       |

보스는 체력이 줄면 RAGE, 마지막 보스는 FINAL RAGE까지 패턴이 바뀐다. 보스 체력바 아래 노란 선은 POISE다. 다 채우면 OPENING이 열린다.

보스마다 약점 계열(WEAK)이 하나 있다. 그 계열 부적의 피해가 30% 늘고, 불타는 BULGASARI는 고철을 먹지 못한다. 보스에는 그날 밤의 규칙(RULE)도 하나 붙는다. 보스마다 2~3개 중 하나다. 둘 다 지도의 BOSS 칸과 WARNING 화면에 나온다.

지도에 가끔 금색 칸이 하나 더 생긴다. 조건은 적지 않는다.

## 판 밖에서 남는 것

- **MERIT(공덕)과 DOJO**: 판이 끝날 때마다 MERIT이 쌓인다. DOJO에서 VITALITY(최대 HP), POWER(피해), SPIRIT(전투마다 기력), REROLL, POCKET MONEY(시작 엽전), INSIGHT(희귀 부적 확률), HERBAL TONIC(보스 후 회복), EXTRA LIFE(첫 CREDIT의 LIFE +1)를 영구 강화한다. LV 1은 바로 살 수 있고, LV 2는 GATE 1, LV 3은 GATE 3, EXTRA LIFE는 GATE 2가 열려야 산다. SCOUT는 강화가 아니다. 업적으로 잠긴 부적이나 보물을 하나씩 먼저 푼다. COLOR에서 슬러거의 옷 색을 살 수 있다. 모습만 바뀌고 선택 화면에서 고른다. 공덕의 점수 몫은 BEST CREDIT으로 세므로 CONTINUE가 공덕을 깎지 않는다.
- **GATE 0~10**: 해 뜰 때까지 가면 다음 GATE가 열린다. 단 CONTINUE 2번까지, GATE 8부터는 CONTINUE 없이. GATE마다 규칙이 하나씩 쌓인다(적 HP, 물가, 회복량, 예고 시간, 보스 HP, ELITE, 받는 피해, 동시 공격, 탄속, LIFE).
- **FEATS**: 20가지 업적. 12개는 부적, DUO, 보물, 이벤트를 풀어 주고, 8개는 이름 옆에 붙는 칭호를 준다. 판 도중에 따면 화면 위에 뜬다.
- **DAILY RUN**: 한국 시각 자정에 바뀌는 날짜 시드. 그날은 다들 같은 지도로 뛴다. DOJO 강화는 꺼진다.
- **RECORDS**: HI-SCORE 10위와 이니셜, FEATS, 통계. 데이터는 브라우저 로컬 저장소에 남는다.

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
npm test           # 시뮬레이션 단위 테스트
npm run solo       # 단일 HTML의 키보드, 터치, 보상, 저장, 엔딩 검증
npm run release-input  # 게임 상태를 바꾸지 않고 실제 키 입력과 터치로 첫 전투 점검
npm run physics    # GATE 0, 5, 10에서 프레임마다 발 위치와 생존 상태 등 점검
npm run check      # 빌드, 단위 테스트, 단일 파일과 입력 검증, 브라우저 완주
npm run web        # 빌드 후 배포 ZIP 생성과 내용물 대조 (Python 3 필요)
```

```bash
npm run balance                       # 봇 세 단계(novice, average, expert)의 난이도 보고서
node tests/balance.mjs 10 5 max taejin   # 시드 10개, GATE 5, DOJO 전부, 태진
```

```bash
node tests/journey.mjs 12 expert   # 단비로 시작한 한 판에서 보스 6명과 LAST PITCH까지 검증
node tests/journey.mjs 12 average taejin   # 태진만 해금한 프로필로 선택부터 검증
```

```bash
node tests/screens.mjs             # 모든 화면을 바로 열어 output/screens/에 캡처(폰 가로·세로 포함)
```

브라우저 검증은 Chromium을 쓴다. 설치 경로가 다르면 환경 변수 `CHROMIUM`에 실행 파일 경로를 지정한다.

`npm run art`는 `assets/` 원화를 게임 해상도로 줄여 다시 굽는다. 결과물은 `assets/gen/`에 커밋되어 있어 평소에는 돌릴 필요가 없다.

### 구조

| 경로          | 내용                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/core/`   | 픽셀 렌더러, 입력(키보드·패드·터치), 4채널 칩 사운드                                                                                             |
| `src/sim/`    | 게임 규칙. 브라우저 없이 Node에서 돈다(테스트와 봇이 같은 코드를 쓴다)                                                                           |
| `src/data/`   | 적, 보스, 부적, 보물, 스테이지, 이벤트, 업적, 음악 데이터                                                                                        |
| `src/view/`   | 월드, HUD, UI 그리기                                                                                                                             |
| `src/scenes/` | 화면들: 타이틀, 선택, 지도, 전투, 보상, 상점, 휴식, 이벤트, CONTINUE, 엔딩, 기록                                                                 |
| `scripts/`    | 빌드, 원화 굽기, 글꼴 추출, 로컬 서버                                                                                                            |
| `tests/`      | 단위 테스트, 밸런스 보고서, 브라우저 플레이 테스트                                                                                               |
| `docs/`       | [설계](docs/DESIGN.md) · [밸런스](docs/BALANCE.md) · [원화 프롬프트](docs/ART.md) · [플레이 검증](docs/dev/SOLO-QA.md) · [남은 일](docs/TODO.md) |

## 출처

- 원화: 이미지 생성 도구로 만들었고, 480×270(전투 화면은 1.5배)으로 줄여 팔레트를 정리했다. 프롬프트는 [docs/ART.md](docs/ART.md)에 있다.
- 글꼴: [갈무리](licenses/Galmuri.md)(Lee Minseo, 게임 내 비트맵 글꼴), [Black Han Sans](licenses/BlackHanSans.txt)(The Black Han Sans Project Authors, 타이틀 로고). 둘 다 SIL Open Font License 1.1.
- 음악과 효과음은 게임 코드가 실시간으로 합성한다.
