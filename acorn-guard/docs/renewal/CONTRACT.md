> **폐기됨 (2026-11-29 저녁)**: 1차 리뉴얼(슬롯 기계 판·카드·씨앗·대장 없음)의 문서다. 오너가 거절했다("무슨 게임인지 모르겠다", "대장도 없어졌네"). 지금 기준은 [V3-PLAN.md](V3-PLAN.md)와 [V3-CONTRACT.md](V3-CONTRACT.md)다.

# 도토리 수비대 리뉴얼 모듈 계약

`schemaVersion = 3` · `rulesetId = "ag-renewal-1"` · 기준일 2026-11-29

굴에서 나온 적은 하나의 접힌 숲길을 따라 곳간으로 온다. 플레이어는 물레에서 얻은 초소 카드를 길가에 놓고, 같은 계열을 합치고, 씨앗을 먹여 방어한다. 승패를 결정하는 자원은 곳간의 도토리 100개다. 지갑은 돌리기와 잡기에 쓰는 별도 잔액이다.

게임 결정의 원본은 [DECISIONS.md](DECISIONS.md)다. 이 문서는 그 결정을 브라우저, Node, 저장 복원에서 동일하게 실행하기 위한 규약이다. 아래의 시작 패, 가격, 별 간격, 띠 배치, 피해 계수, 편성, 심판 조건은 결정문에서 수치를 지정하지 않은 부분에 대한 **첫 구현 기본값**이다. 수치 변경은 콘텐츠 변경으로 기록한다. 1배속 약 20분은 오너 플레이테스트 목표다.

## 1. 모듈 경계

```text
src/
  content/
    index.js          RULESET, CONTENT_HASH, FAMILY_ORDER
    families.js       기본 능력치, 갈래, 특성 카드
    enemies.js        종, 단계, 보스 행동
    waves.js          스토리 30개, 겨울 숲 편성 자료
    path.js           시작 길과 두 연장 조각
    machine.js        띠 가중치, 가격, 판정선, 모임 기준
    text.ko.js        화면·접근성 문구
  core/
    index.js          createSim, 명령 경계, 관측, 고정 tick
    run.js            단계, 웨이브 준비·정산, 재도전
    rng.js            범위별 정수 난수
    machine.js        띠 빌드, 판정, 미리보기, 확률표
    growth.js         카드·씨앗·배치·합치기·별 선택
    checkpoint.js     순수 봉투 생성·검사·재생
    board.js          길·터·좌표·공간 검색·사격 구간
    battle.js         전투 한 tick, 기술
    combat.js         능력치·겨냥·발사·피해
    enemies.js        출현·이동·상태·보스
  view/               three.js 전장, 카메라, 연출
  art/                코드 모델과 유한한 외형 캐시
  ui/                 HUD, 손패, 초소 패널, 화면 전환
    slot/             machine.js, machine.css, symbols.js
  audio/              합성기, 음악, 전투음, slot-sfx.js
  game/run-save.js    브라우저 저장소와 단일 작성자
  main.js             생성·입력·루프·저장·출력 조립
tools/
  validate-renewal.mjs
  renewal-replay.mjs
```

자료 흐름은 `content → core → 공개 상태·사건 → view/ui/audio`다. 코드에서 `core`가 `content`를 import한다. `content`는 JSON으로 표현할 수 있는 규칙 자료와 순수 자료 생성 함수만 제공한다. `core`는 three.js, DOM, 저장소, 시계, `Math.random`, 브라우저 암호 API를 사용하지 않는다. `view/ui/audio`는 서로의 내부 구현을 import하지 않는다. `main`이 명령·투영·소리 콜백을 주입한다. DOM의 애니메이션 완료, 음성 재생 성공, 프레임률은 게임 상태를 바꿀 권한이 없다.

| 처리 | 기존 파일과 적용 범위 |
|---|---|
| 그대로 사용 | `vite.config.js`, `package.json`의 ESM·`npm run build`, `viteSingleFile`, `base:'./'`, ES2020 설정. `view/renderer.js`, `lighting.js`, `postfx.js`, `instances.js`, `rig-parts.js`, `portable.js`의 렌더 기반. `art/palette.js`, `geo.js`, `rig.js`, 기존 동물·보스·곳간·대장 모델. `ui/dom.js`, `ui/icons.js`, Jua, 브랜드 이미지. `audio/synth.js`, `music.js`, `effects.js`의 합성·악보·기존 전투음. 제공된 `ui/slot/**`, `audio/slot-sfx.js`는 §10의 어댑터로 연결한다. |
| 복사·개작 | `sim/index.js`의 façade와 고정 tick을 `core/index.js`로, `sim/world.js`의 `Grid`, 선분 보간·coverage를 `board.js`로 옮긴다. `sim/combat.js`, `enemies.js`, `waves.js`의 표적 선택·상태·탄·예약 출현·보스 동작을 단일 거리축으로 개작한다. `sim/checkpoint.js`에서는 참조 검증·복원 패턴을 가져온다. `data/towers.js`, `enemies.js`, `constants.js`는 §6~7의 자료 원본이다. 구판의 import 시점 범위 배율과 Lv4/5 피해 배율을 다시 곱하지 않는다. |
| 기존 진입점 개작 | `view/index.js`, `enemies.js`, `village.js`, `terrain.js`, `camera.js`, 탄·FX·숫자·누수 동물 표시와 `art/towers.js`의 외형 연결. `ui/index.js`, `screens.js`, `style.css`의 시작·설정·멈춤·결과 화면. `audio/index.js`의 사건 라우터. `main.js`의 부팅, 오디오 잠금 해제, 가시성 처리, PWA 기동. `game/save.js`의 충돌 검사·이전본·재시도 원리를 `game/run-save.js`로 옮긴다. |
| 구판 전용 | `src/sim/**`, `src/data/**`, `game/save.js`, `game/practice.js`를 새 런에서 직접 실행하지 않는다. 기존 지도·장·과수원·네 방향, 보행·자동 수금·패드 납부, 추천 발판·띠·할 일·정답 브리핑, Lv5 가속, 피버·행운 별·보급 바구니·황금 두꺼비·카드 XP는 퇴역한다. `sim/bot*`, 구판 검사·측정 도구, `ui/luck.js`, `briefing.js`, `wave-hints.js`, `counters.js`, `perk-effects.js`, `view/reward-cues.js`도 구판 경로에 둔다. 구판 파일 삭제는 필요하지 않다. |

## 2. 공용 자료형과 façade

- `N`은 0 이상의 안전한 JS 정수, `I`는 부호 있는 안전한 정수, `U32`는 `0..4294967295`다. `Id`는 런 시도 안에서 공유하는 양의 정수다. 발급 순서가 생성 순서다. 터와 타일은 별도 문자열 ID를 쓴다.
- `Nat`은 정규 십진 문자열이다. `0` 또는 선행 0이 없는 양의 정수다. 레벨, 별, 씨앗, 지갑, HP, 누적 피해처럼 계속 자라는 값에 쓴다. 계산은 `BigInt`로 하고 JSON 경계에서는 문자열로 낸다. `Number(level)`, 부동소수점 지수, 배열 길이로 성장 상한을 만들지 않는다.
- 길의 논리 단위 `U`는 **1m = 6,000U, 격자 한 변 = 2m = 12,000U**다. `Point = {xU:I,zU:I}`다. 전투 HP 단위 `M`은 `1 HP = 1,000M`이다. 비율 `Bp`는 `10000 = 1배`다. 양수 반올림 `roundDiv(a,b) = floor((2a+b)/(2b))`를 쓴다. 별도 지정이 없으면 곱셈의 분자·분모를 유지하고 해당 결과의 정수 단위에 기록할 때 한 번 반올림한다.
- `Family`의 고정 순서는 `sling, cannon, fountain, hive, shroom, mirror, lantern, tree`다. `ByFamily<T>`에는 여덟 키가 모두 있다. `Triple<T>`은 길이 3인 배열이다. `Cell = [reel,row]`, 왼쪽·위가 각각 0이다. 보드의 유일한 인덱싱은 `grid[reel][row]`다.
- 자료형 표기에서 `T?`는 `T | null`이다. 저장에서는 필드를 생략하지 않는다. 명시된 순서가 없는 엔티티 배열은 숫자 `id` 오름차순이다. 문자열 순서는 ASCII 코드 단위 순서다.

```js
import { createSim } from './core/index.js'

const sim = createSim({ seed, runId, ruleset, save })
sim.state                             // 읽기 전용 공개 상태. observe()와 같은 의미
sim.observe()                         // 현재 공개 자료, 과거 반환값을 core가 입력으로 받지 않음
sim.legalActions()                    // 명령 종류, 대상 ID/인자 범위, 비용과 비활성 사유
sim.previewNudge({ offerId, reel, dir })
sim.legalPlacements(cardId)           // plotId[], path.plots 순서
sim.towerInfo(towerId)                // 능력치, 별 선택, 사격 거리 구간
sim.odds()                            // 다음 자연 정지의 정확한 정수 분포
sim.cmd({ runId, actionId, expectedRevision, type, payload })
sim.step(realSeconds)                 // 실행한 논리 펄스 수
sim.stepTicks(n)                      // 배속과 무관한 정수 펄스 n개, 같은 실행기
sim.drainEvents()                     // 배열을 한 번 인출, 다음 호출은 새 사건만 반환
sim.save()                            // 분리된 JSON 봉투, I/O 없음
```

새 판의 기본값은 `seed=1`, `ruleset=RULESET`, `runId="ag"+seed의 8자리 소문자 16진수`다. 실제 브라우저 새 판에서는 `main`이 `crypto.getRandomValues`로 seed와 별도의 16자리 16진 `runId`를 만든다. 저장 복원은 봉투의 식별자를 사용한다. 다른 명시적 규칙·ID와 충돌하면 복원 오류다. `runId` 형식은 `[a-z0-9]{8,40}`이다.

`observe()`는 §3의 상태에서 RNG 내부값, 미출현 개체별 예약, 전투용 누산기, 영수증을 제외한 읽기 전용 투영이다. 여기에 `board`(현재 `path`), 적의 `point`·진행 방향, 초소의 `point`·`stats`·`starOffer`, 탄의 출발·목적지, `wave.preview`, `machine.grid/peek/price/holds/pity/result`를 제공한다. `hero`는 기술 상태만 가진다. `legalActions`는 이산 ID를 고정 순서로, 연속 거리·먹일 레벨 수를 닫힌 정수 범위로 제공한다. 미리보기와 조회는 ID·난수·영수증을 소비하지 않는다.

## 3. 런 상태

다음이 저장과 재생에 필요한 **논리 필드 전체**다. `파생`이라고 표시한 값은 공개 상태에 포함하고 복원 때 원본에서 재구성한다. 공간 인덱스, DOM 선택, 카메라, GPU 객체, 음성, 실제 프레임 시간은 봉투 밖에 둔다.

| 필드 | 형식과 의미 |
|---|---|
| `run` | `{id:string,seed:U32,rulesetId:string,contentHash:string,mode:"story"·"endless",epoch:N,revision:N,seq:N,pulse:N,combatTick:N,nextId:Id,retries:N,speed:1·2}`. `epoch`는 재도전 세대, `revision`은 확정 트랜잭션 번호, `seq`는 승인 명령 번호다. `pulse`는 전투 스케줄러 시간, `combatTick`은 실제 실행한 전투 tick 수다. 새 판에서 모두 0, `nextId=1`, `speed=1`이다. |
| `phase` | `prep`, `wave`, `actPath`, `actReel`, `lost`, `victory` 중 하나. 보스·심판은 동시에 참일 수 있는 웨이브 속성이다. |
| `rng` | `{algorithm:"fnv1a-mulberry32-v1",slot:Stream,reward:Stream,combat:Stream,spawn:Stream}`. `Stream={wave:N,ordinal:N,initial:U32,word:U32,cursor:N}`. 의미는 §8과 같다. |
| `path` | `{revision:N,choices:("inner"·"outer")[],tiles:Tile[],segments:Segment[],plots:Plot[],barnId:string,entranceId:string,lengthU:N}`. `Tile={id,x:I,z:I}`는 격자 좌표, `Segment={from:string,to:string,startU:N,endU:N}`, `Plot={id:string,x:I,z:I,openedAt:N,towerId:Id?}`. 배열에는 열린 터만 있다. 길은 곳간부터 순서대로 저장한다. |
| `machine` | `{stripRevision:N,weights:Triple<ByFamily<N>>,strips:Triple<Family[]>,stops:Triple<N>,heldReel:0·1·2·null,nudgeUsed:boolean,spinCount:N,offer:Offer?,pity:ByFamily<N>,revealLeft:N}`. `Offer={id:Id,wave:N,ordinal:N,stripRevision:N,state:"open"·"claimed"}`. `stops`는 각 열의 맨 위 정지점이다. `strips`는 가중치로 재구성·검증한다. `grid`, `peek:{top,bottom}`, `holds:Triple<boolean>`, `spinPrice:Nat`, `holdPrice:Nat`, `price:Nat`, `result:Evaluation?`, `odds`는 파생이다. `price`는 다음 승인 돌리기의 실제 총액이다. |
| `hand`, `seeds` | `hand:Card[]`, `Card={id:Id,family:Family,level:Nat,source:"starter"·"line"·"pity"·"judgement",sourceId:string}`. 손패는 웨이브·막 사이에도 보관한다. `seeds:ByFamily<Nat>`는 소비 가능한 계열별 씨앗이다. |
| `towers` | `Tower[]`. `Tower={id,plotId,family,level:Nat,stars:Nat,chosenStars:Nat,branch:"A"·"B"·null,traits:{id:string,count:Nat}[],targetMode:"first"·"last"·"strong"·"close",readyAt:N,disabledUntil:N,attackOrdinal:N,targetId:Id?,beams:{targetId:Id,heatTicks:N}[],kills:Nat,damageM:Nat}`. `stars=floor(level/4)`. `chosenStars`는 적용한 선택 수다. `stats:Stats`, `starOffer:{key:string,star:Nat,choices:[string,string]}?`는 파생이다. `readyAt` 등 `…At/…Until` 전투 시각은 `combatTick` 기준이다. |
| `wave` | `{number:N,act:N,inAct:N,tick:N,hpScaleQ:Nat,schedule:Spawn[],cursor:N,pendingChildren:Spawn[],judgement:Trial?,bossType:EnemyType?,kills:Nat,leaks:N}`. `number`는 1부터 증가한다. `act=1+floor((number-1)/10)`, `inAct=1+(number-1)%10`. `tick`은 이 웨이브에서 완료한 전투 tick 수다. `hpScaleQ`는 §7의 백만분율이다. `Spawn={at:N,group:N,index:N,type:EnemyType,elite:boolean,marked:boolean,origin:"scheduled"·"summon"·"transform",u:N?}`. `u=null`이면 현 굴에서 태어난다. |
| `wave.judgement` | `Trial={id:string,wave:N,goal:N,markedTotal:N,stopped:N,missed:N,lineU:N,result:"pending"·"passed"·"failed"}`. `wave.preview`는 편성의 종·수·단계·행동·보스·시험, `forecast`는 두 웨이브 앞까지의 예고를 제공하는 파생값이다. |
| `enemies` | `Enemy[]`. `Enemy={id,type,wave:N,origin,elite:boolean,boss:boolean,tier:0..4,tierTrait:null·"enrage"·"frost"·"regen"·"shield",traits:string[],remainingU:N,moveCarry:N,hpM:Nat,maxHpM:Nat,armorM:Nat,radiusU:N,spawnTick:N,lastHitTick:N,lastSourceId:Id?,marked:boolean,trialState:"none"·"open"·"stopped"·"missed",status:Status}`. `remainingU`는 곳간까지의 거리다. `point`, `segmentIndex`, `flying`, `hidden`, 현재 속도는 파생이다. |
| `status` | `{wetUntil:N,slowBp:N,slowUntil:N,frozenUntil:N,stunUntil:N,immuneUntil:N,knockUntil:N,revealed:boolean,shield:boolean,shellBroken:boolean,enraged:boolean,chargeUntil:N,knockHistory:{tick:N,amountU:N}[],poison:{stacks:N,dpsM:Nat,until:N,nextAt:N,ownerId:Id?}}`. 비행·숨기·구르기·보스 주기 동작은 종·상태·`combatTick-spawnTick`에서 계산한다. |
| `projectiles` | `Attack[]`. `Attack={id,ownerId:Id,family,branch,targetId:Id?,from:Point,aim:Point,firedAt:N,dueAt:N,kind:Pattern,stats:Stats,level:Nat,traits:TraitCount[],crit:boolean,ordinal:N}`. `stats`는 발사 순간의 실효값이다. 소유 초소의 합치기·진화 뒤에도 이미 발사한 탄은 그 값으로 처리한다. 즉발 공격도 같은 레코드를 해당 tick에 해결한다. |
| `effects` | 논리적으로 지속되는 `Log[]`. `Log={id,kind:"log",u:N,endU:N,moveCarry:N,damageM:Nat,hitIds:Id[]}`. 빛·폭발·숫자는 사건으로 그린다. 독은 적, 빛줄기 열은 초소에만 저장한다. |
| `hero`, `barn`, `wallet`, `interest` | `hero={logReadyAt:N,rallyReadyAt:N,rallyUntil:N}`. `barn={acorns:N,maxAcorns:100}`. `wallet={acorns:Nat}`. `interest={lastWave:N,lastBasis:Nat,lastPaid:N}`, 다음 이자 `projected=min(5,floor(wallet.acorns/10))`는 파생이다. |
| `progress`, `endless` | `progress={cleared:N,kills:Nat,leaks:Nat,judgements:{wave:N,passed:boolean}[],bosses:{wave:N,type,outcome:"defeated"·"escaped"}[],receiptIds:string[]}`. `endless={unlocked:boolean,cleared:N}`이며 `endless.cleared`는 30 이후 완료 수다. |
| 런 외부 | 명령 중복 영수증, 재도전 기준본, 영속 저장 중인 revision은 §9 봉투가 보유한다. 멈춤 메뉴·탭 숨김·활성 손패·확률 수첩·드래그 대상·소리 설정은 `main/ui` 소유다. |

새 판은 `prep/W1`, 곳간 100, 지갑 `"10"`, 손패에 `sling` Lv1 시작 카드 한 장, 씨앗·모임·기술 타이머·실적 0으로 시작한다. 첫 터는 플레이어가 선택한다. 카드·탄·적·효과·보급판 ID는 하나의 `nextId++`로 발급한다. 먼저 시작 카드를 만들고 W1 준비 절차를 실행한다. 시도 간 UI 식별자는 `(run.id,epoch,id)`다.

## 4. 물레, 지급과 경제

### 띠와 여덟 줄

1. 처음에는 세 릴 모두 `sling, cannon, fountain`의 가중치가 각각 4이고 나머지는 0이다. 손질 후에도 가능한 가중치는 0 또는 4다. 릴마다 활성 계열 2~8개를 둔다. `wild`, `seed`, `feather`는 대장·재료·예고에 사용할 제공 심볼이다. 이 규칙판에서 정지점 가중치는 0이다.
2. 각 릴의 활성 계열을 `FAMILY_ORDER`로 정렬하고 릴 번호만큼 왼쪽 순환한다. 결과 `F`에 대해 띠는 `F.flatMap(f => [f,f,f]).concat(F)`다. 각 **정지점**이 균등하다. 연속 세 칸을 볼 수 있고 세로줄도 실제로 성립한다.
3. 열 `r`의 길이가 `L`, 정지점이 `s`이면 `grid[r][j]=strip[(s+j)%L]`, `top[r]=strip[(s-1+L)%L]`, `bottom[r]=strip[(s+3)%L]`다. `dir=+1`은 손가락이 **아래**로 움직여 `top`이 들어오는 동작이다. 새 정지점은 `mod(s-dir,L)`이다. `dir=-1`은 위로 밀어 `bottom`이 들어온다.
4. 줄 ID `0,1,2`는 위·중간·아래 가로줄을 왼쪽부터 읽는다. `3,4,5`는 왼쪽·가운데·오른쪽 세로줄을 위부터 읽는다. `6`은 `[0,0],[1,1],[2,2]`, `7`은 `[0,2],[1,1],[2,0]`이다.
5. `evaluateBoard(grid,pity,activeFamilies)`는 `{lines:{lineId,family,cells:Cell[]}[],seedDelta:ByFamily<N>,guaranteed:Family[],nextPity:ByFamily<N>,nearCells:Cell[],celebration:0..3}`를 반환한다. 같은 계열 셋인 **모든 줄마다 Lv1 카드 한 장**이다. 겹친 칸은 두 줄 모두에 기여한다. 모든 성공 줄의 칸 합집합 바깥에서만 칸당 해당 계열 씨앗 한 개를 준다. 아홉 칸이 같으면 카드 8장, 씨앗 0개다.
6. 세 띠의 합집합에 있는 계열마다, 해당 계열 줄이 있으면 모임을 0으로 돌린다. 없으면 1 올린다. **4에 닿는 그 판에서** 해당 계열 카드 한 장을 추가하고 0으로 돌린다. 여러 계열의 보장이 함께 성립한다. 비활성 계열의 값은 보존한다. 미리보기에는 예상 보장과 실제 줄을 구분해 표시한다. 확정 직전 예측치를 현재값으로 저장하지 않는다.
7. 줄 0개일 때만 `nearCells`를 구한다. 고정 줄 순서에서 정확히 두 칸만 같은 첫 줄의 일치 셀 둘이며 없으면 `[]`다. `celebration`은 0줄=0, 1줄=1, 2~7줄=2, 8줄=3이다. 자연 정지와 톡은 동일한 판정 함수를 사용한다.

`spin`은 비용과 결과를 확정하고 `open` 판을 만든다. 플레이어는 공개된 위·아래 칸과 여섯 톡 후보의 최종 지급 미리보기를 본 뒤 결정한다. `nudge`는 해당 판을 교체한다. **`claim`이 최종 판에 대해 한 번만 지급한다.** 지급 순서는 줄 ID순 카드, 계열순 보장 카드, 계열별 씨앗 일괄 반영, 모임 갱신이다. 성공 영수증은 `offer/<offerId>`다. 웨이브가 정상 종료될 때 열린 판은 정산 전에 같은 `claim` 경로로 자동 수령한다. 애니메이션 건너뛰기, 셀 터치, 줄 강조는 수령이 아니다.

### 비용과 확률

- `spinCount=k`는 그 웨이브의 **승인된** 돌리기 수다. 다음 기본가는 `5*k`도토리다. 가격은 `0,5,10,15,…` 순서다. 준비와 전투가 같은 횟수를 공유한다.
- `hold`는 다음 돌리기에서 유지할 릴 하나를 선택·해제한다. 표시 비용은 3도토리다. 선택 시에는 청구하지 않고 다음 `spin`에서 기본가와 3을 한 번에 차감한다. 그 돌리기가 끝나면 잡기는 풀린다. 잡은 열은 정지점과 세 칸이 그대로다. 톡은 웨이브당 한 번 무료다.
- 새 `prep` 진입 때 `spinCount=0,nudgeUsed=false,heldReel=null,offer=null,revealLeft=0,stops=[0,0,0]`이다. 수령한 카드·씨앗·모임·잔액은 이월한다.
- `odds()`는 현재 띠와 다음 잡기를 조건으로 가능한 정지 조합을 전수 열거한다. 잡은 열은 현재 정지점 하나, 나머지는 띠의 모든 정지점이다. 반환은 `{stripRevision,heldReel,denominator:N,cellCounts:Triple<Triple<ByFamily<N>>>,lineHistogram:N[9],atLeastOneLine:ByFamily<N>,atLeastOneCard:ByFamily<N>,price:Nat}`다. `cellCounts[r][j][f]`는 조합 중 해당 칸이 `f`인 수다. `atLeastOneCard`에는 현재 모임에 따른 보장을 포함한다. 수첩에서 한 칸/한 판, 분자/분모, 잡기 조건, 톡 적용 전임을 표시한다. 열거는 순수 조회로 캐시한다.
- 처치 즉시 `max(1,roundDiv(기존 coin × tier.coin × (elite?3:1),5))`를 지갑에 넣는다. 이 식의 소수 계수는 정수 비율로 처리한다. 웨이브 방어 보너스는 `5+wave.number`다. 정산에서는 마지막 처치까지 반영된 지갑을 `lastBasis`로 잡고 `lastPaid=min(5,floor(lastBasis/10))`를 계산한 뒤 보너스와 이자를 입금한다. 예를 들어 W5 종료 직전 49개면 이자 4, 보너스 10, 최종 63개다.
- 곳간 누수는 지갑에서 차감하지 않는다. 방어 보상은 자동 입금한다. 물레 결과·모임·심판 보상은 카드나 씨앗이며 별도 화폐, 광고 재추첨, 유료 요소가 없다.

## 5. 명령, 시간과 단계 전이

### 승인 규약

`cmd`는 현재 완료된 펄스의 **다음 펄스 전 경계**에서 동기적으로 처리한다. 한 JS 호출 중에는 다른 입력을 끼우지 않는다. 한 경계에 여러 명령이 오면 호출 순서대로 각각 완결하고 승인된 명령에 `seq`를 부여한다. `main`은 포인터 해제 시 최신 관측의 `revision`을 쓰되, 선택을 시작할 때 기억한 `offerId`, `plotId`, `pathRevision`, `choiceKey`는 그대로 검증받는다.

`actionId`는 런 안에서 유일한 1~96자 ASCII 문자열이다. 같은 `runId/actionId`와 동일한 정규 명령을 다시 보내면 최초 `{ok:true,revision,seq}`를 그대로 반환하고 사건을 내지 않는다. 같은 ID로 본문을 바꾸면 `actionConflict`다. 검증 순서는 봉투 구조·명령명 → `runId` → 승인 영수증 → `expectedRevision` → 단계 → payload 형식 → 표에 적힌 대상·조건·비용 순서다. 실패 응답은 `{ok:false,reason}`다. 거절은 상태·revision·seq·ID·RNG·비용·저장을 전혀 바꾸지 않는다. UI는 반환값으로 사유를 표시한다.

`P=prep`, `W=wave`다. 표의 payload 외 필드, 잘못된 enum·정수·십진 문자열은 `badArg`, 미등록 명령은 `unknownCommand`, 다른 런은 `wrongRun`, 과거 또는 미래 revision은 `staleRevision`, 허용하지 않은 단계는 `phase`다.

| 명령 | 단계와 payload | 승인 조건·효과와 추가 거절 사유 |
|---|---|---|
| `spin` | P/W `{}` | 공개 감속 중 `revealBusy`, 미수령 판 `offerOpen`, 잔액 부족 `insufficientAcorns`. 현재 `k`의 slot 범위에서 세 정지점을 계산한다. 잡은 열에는 원래 값을 쓴다. 비용 차감, `spinCount++`, 새 `offer`, 잡기 해제를 한 트랜잭션으로 확정한다. |
| `nudge` | P/W `{offerId,reel,dir}` | 현재 열린 판 일치, `reel=0..2`, `dir=-1·1`. 순서대로 `staleOffer`, `offerClosed`, `revealBusy`, `nudgeUsed`. 한 열만 이동하고 이번 웨이브의 톡을 소비한다. RNG 소비 0. |
| `claim` | P/W `{offerId}` | `staleOffer`, `offerClosed`, `revealBusy` 검사 후 §4 지급. 내부 웨이브 정상 종료 수령만 `revealBusy` 검사를 생략한다. |
| `hold` | P/W `{offerId,reel,on:boolean}` | 마지막 수령 판에만 가능하다. `staleOffer`, `offerOpen`, 같은 상태면 `noChange`, 다른 릴이 이미 잡혔으면 `holdOccupied`다. 해제할 때는 현재 잡은 릴이어야 한다. 실제 구매력은 `spin`에서 검사한다. |
| `place` | P/W `{cardId,plotId,pathRevision}` | `missingCard`, `stalePath`, `invalidPlot`, `occupied` 순서. 빈 열린 터에 손패 카드 한 장을 소비하고 그 레벨의 새 초소를 발급한다. 기본 표적 `first`, 첫 공격 가능 시각은 현재 `combatTick+1`이다. |
| `merge` | P/W `{source:{kind:"card"·"tower",id},targetTowerId}` | 출발·도착 존재(`missingCard` 또는 `missingTower`), 자기 자신(`sameTarget`), 같은 계열(`familyMismatch`) 검사. 도착 ID·터·갈래·기존 선택·공격 시계를 유지하고 두 레벨을 더한다. 출발 카드를 소비하거나 출발 초소와 그 터의 점유를 해제한다. 출발 초소의 특성·미선택 제안은 함께 소멸한다. 발사된 탄은 계속 간다. |
| `feed` | P/W `{towerId,levels:Nat}` | `levels≥1`, 초소 존재, 같은 계열 씨앗 `3*levels` 이상. `missingTower`, `insufficientSeeds`. 정확히 그 양을 소비하고 레벨을 더한다. |
| `chooseStar` | P/W `{towerId,choiceKey,cardId:string}` | `missingTower`, `noStarChoice`, `staleChoice`, `invalidChoice`. 다음 미선택 별 하나에 제시된 둘 중 하나를 적용한다. 이어서 선택할 별이 있으면 다음 쌍을 노출한다. |
| `setTarget` | P/W `{towerId,mode}` | `missingTower`, `noChange`. 네 표적 모드 중 하나를 적용한다. 이미 날아간 탄의 표적은 유지한다. |
| `startWave` | P `{}` | 미수령 판이면 `offerOpen`, 배치 초소가 0기면 `noDefense`. 준비에서 만든 편성 그대로 `wave`에 진입한다. 손패·씨앗·미선택 별은 보유할 수 있다. |
| `logRoll` | W `{pathRevision,u:N}` | `stalePath`, `u>=path.lengthU`이면 `invalidRoad`, 이후 `cooldown`. 터치한 길에서 굴 쪽으로 통나무를 발사한다. 대장 위치 검사는 없다. |
| `rally` | W `{}` | `cooldown` 검사 후 기절·무력화된 모든 초소를 즉시 깨우고 480 전투 tick 동안 전체 공격 속도를 35% 올린다. 재사용은 시전 후 2,400 전투 tick이다. 이미 발사한 탄의 도착 시각은 유지한다. |
| `choosePath` | `actPath` `{shape:"inner"·"outer",pathRevision}` | `stalePath`, 예약 출현·생존 적·판정 탄·효과가 남으면 `boardBusy`. 선택한 조각 하나를 붙이고 `actReel`로 간다. |
| `editReel` | `actReel` `{active:Triple<Family[]>}` | 릴별 2~8개의 서로 다른 유효 계열. 잘못된 구성은 `invalidStrip`. 세 띠 전체를 한 번에 적용한다. 현재 구성 그대로도 유효하다. 변경 시 `stripRevision++`. 다음 W의 준비로 이동한다. |
| `setSpeed` | P/W/`actPath`/`actReel` `{value:1·2}` | 같은 값은 `noChange`. 공식 2배속도 정상 기록이다. |
| `retryWave` | `lost` `{}` | 현재 웨이브 준비 기준본이 없으면 `noCheckpoint`. §9에 따라 같은 웨이브 준비로 복귀한다. 스토리·겨울 숲 모두 횟수 제한이 없다. |
| `enterEndless` | `victory` `{}` | W30 완료·해금 확인, 아니면 `locked`. 같은 런의 `mode`를 `endless`로 바꾸고 `actPath`에 진입한다. W31 전에 길과 물레를 손질한다. |

타이틀·새 판·이어하기·설정·멈춤·재개·도움말·수첩·드래그 취소는 호스트 조작이다. 일시정지가 열리면 `main`은 플레이 명령과 `step`을 중단하고 저장을 요청한다. 확률표는 준비, 전투, 막 선택, 멈춤, 결과에서 조회할 수 있다.

### 시간 규칙

`step(dt)`는 유한한 양수 `dt`에 대해 `min(dt,0.25)*60*speed`를 프레임 누산기에 더한다. 정수 부분만 `stepTicks`와 같은 펄스로 실행하고 소수는 다음 프레임으로 이월한다. 경계 오차 허용치는 `1e-10` 펄스다. `stepTicks(n)`은 정수 `n`을 직접 실행한다. **배속 곱셈은 딱 한 곳에서만 한다.** `main`은 실제 경과 초를 넘긴다. `view.timeScale()` 호출을 제거한다.

`prep`, `actPath`, `actReel`, `lost`, `victory`에서는 펄스·이동·출현·공격·쿨다운·이자가 모두 멈춘다. `wave`를 빠져나오면 남은 프레임 누산을 버린다. 숨김·재개 시 실제 시간 기준점을 다시 잡으며 백그라운드 시간을 따라잡지 않는다.

전투 중 `spin` 또는 `nudge` 승인 시 `revealLeft=18`이다. 이후 펄스마다 `pulse++`, `revealLeft--`하고, 감소 후 값이 3의 배수일 때만 전투 tick을 한 번 실행한다. 18펄스 동안 전투는 6tick 진행한다. 평상시는 펄스당 1tick이다. 감속 중 건설·합치기·기술은 가능하다. 출현, 적, 탄, 독, 기술 시계는 **모두 같은 전투 tick**을 따른다. 준비 중 공개는 게임 시간을 소모하지 않는다. 릴의 `Promise`, 빠른 표시와 동작 축소는 이 규칙을 바꾸지 않는다.

웨이브 정상 종료 때 `W1..9`, `W11..19`, `W21..29`는 다음 `prep`으로, W10·20은 `actPath`로, W30은 `victory`로 간다. 겨울 숲은 10의 배수 종료 때 `actPath`, 나머지는 다음 `prep`이다. `actPath/actReel/victory`의 `wave.number`는 방금 마친 번호다. 보스가 탈출해도 곳간이 남고 호위까지 정리되면 웨이브를 마친다. 곳간 0이면 즉시 `lost`다.

## 6. 길과 초소 콘텐츠

### 길 자료와 공간 판정

`content/path.js`는 `{tileU:12000,initial:{vertices,plots},pieces:{inner,outer}}`를 제공한다. 격자 `+x`는 오른쪽, `-z`는 화면 위 숲 방향이다. 꼭짓점 사이를 4방향 단위 타일로 전개한다. 타일 ID는 `t/<x>/<z>`, 터 ID는 `p/<x>/<z>`다. 두 이웃 타일이 화면상 가까워도 통행은 `segments`에 명시된 변으로만 가능하다.

- 시작 꼭짓점은 `(0,0) → (8,0) → (8,-2) → (0,-2)`다. 첫점은 곳간, 끝점은 굴이다. 18변, 길이 `216000U = 36m`, `path.revision=0`이다. 시작 터는 `(2,-1),(4,1),(6,-3),(2,-3)` 순이다.
- 현재 굴 `(x,z)`에서 `x`는 0 또는 8이다. `inner`는 `(x,z-2) → (8-x,z-2)`를 붙인다. `outer`는 `(x,z-6) → (8-x,z-6)`를 붙인다. 공통 접합점은 중복 저장하지 않는다. 각각 20m와 28m를 추가한다.
- 새 가로줄의 z를 `zNew`라 하면 공통 새 터는 `(2,zNew-1),(6,zNew-1)`다. `outer`는 `(3,zNew+1),(5,zNew+1)`도 연다. `openedAt`은 추가 후 revision이다. 도로와 터는 서로 겹치지 않는다. 이후 조각도 이 공식으로 생성한다.
- 연장 때 기존 타일·선분·누적 거리·터 ID·점유는 바이트 단위로 같은 접두부다. 굴만 새 끝으로 옮기고 revision을 1 올린다. 옛 길의 `u=24000` 위치는 두 선택 모두 `(xU=24000,zU=0)`이다. `(6,-3)` 터의 기본 새총은 안쪽 선택 뒤 옛 줄과 새 줄을 떨어진 두 사격 구간에서 겨눌 수 있어야 한다.
- `samplePath(path,u)`는 `0..lengthU`에서 `{point,segmentIndex,forward:{dx,dz}}`를 반환한다. 꼭짓점은 굴 쪽 선분에 속하고 마지막 끝점만 마지막 선분에 포함한다. `forward`는 적의 진행 방향, 즉 거리 감소 방향이다. 적은 이동 시 거리를 줄이고 밀치면 `min(lengthU,u+knockU)`로 늘린다. 변신 자식은 부모의 남은 거리에서 경로를 이어 간다.
- `coverageIntervals(path,point,radiusU)`는 원과 각 선분이 만나는 닫힌 정수 거리 구간을 구해 닿는 구간끼리 합친다. `legalPlacements`, 미니맵, 터치 투영, 미리보기는 이 동일한 길을 사용한다. 공간 검색은 `Grid`의 버킷 재사용을 살리고 키에 좌표 쌍을 써 긴 길에서 충돌하지 않게 한다. 최종 대상 순서는 버킷 순회 순서와 독립적이다.

### 계열 능력치와 별

`FamilyDef={id,nameKey,strong:string[],weak:string[],base:StatsDef,branches:{A:Patch,B:Patch},starPairs:[Pair,Pair]}`다. `Patch={id,nameKey,set,add}`이며 `set` 후 `add`를 적용한다. 아래 표는 콘텐츠 작성 단위로, 피해는 HP, 사거리는 m, 주기는 전투 tick이다. 로드할 때 한 번 정수 단위로 정규화한다.

`Stats={pattern,dtype,air,rangeU,minRangeU,periodTicks,damageM,count,radiusU,jumpU,slowBp,wetTicks,freezeEvery,freezeTicks,stunTicks,knockU,poisonDpsM,poisonMax,heatMaxBp,rampTicks,detectU,allyRangeBp,allyDamageBp,critBp}`다. `Pattern=homing·blast·pulse·chain·beam`. 별도 표기가 없으면 `count=1,minRangeU=0,critBp=600,heatMaxBp=10000`, 나머지 부가 효과는 0이다. `dtype=phys·pierce·blast·frost·poison·elec·beam·crush`. `air`는 공중 표적 가능 여부다.

| 계열 | 기본 동작, 피해 / 주기 / 사거리 | 강함 · 약함 | 첫 별 A / B의 변경값 |
|---|---|---|---|
| `sling` 솔방울 새총 | `homing/phys`, 7 / 38 / 5.5, 공중 가능 | `fast,flying,tank` · `armored,swarm` | `sniper` 저격 망루, `pierce`, 피해 14, 주기 65, 거리 8 / `rapid` 연발 새총, 피해 4, 3발 |
| `cannon` 밤송이 대포 | `blast/blast`, 22 / 100 / 6, 지상, 폭발 반경 1.4 | `swarm,armored` · `fast,flying,hidden` | `mortar` 박격포, 피해 30, 거리 9.5, 최소 거리 2, 반경 1.6, 밀기 0.6 / `burst` 가시 폭탄, 피해 13, 2발, 반경 2 |
| `fountain` 옹달샘 분수 | `pulse/frost`, 4 / 72 / 5, 지상, 젖음 120tick, 감속 30% | `fast` · `tank,flying` | `freeze` 얼음 샘, 네 번째 파동마다 48tick 빙결 / `jet` 물대포, `homing`, 피해 9, 밀기 1.6 |
| `hive` 꿀벌집 | `homing/poison`, 4.25 / 60 / 6, 공중 가능, 2발, 독 3.2 HP/s, 5중첩 | `armored,flying` · `swarm` | `queen` 여왕벌, 4발을 서로 다른 표적에 분배 / `hornet` 말벌, 1발, 피해 12, 최대 7중첩 |
| `shroom` 번개 버섯 | `chain/elec`, 32 / 67 / 5.5, 지상, 총 3대상, 점프 2.5 | `swarm,armored,fast` · `tank,flying` | `storm` 천둥 버섯, 4대상, 점프 3.2 / `coil` 감전 버섯, 1대상, 피해 48, 기절 30tick |
| `mirror` 햇살 거울 | `beam/beam`, 5.025 / 15 / 6.5, 공중 가능. 같은 적 90tick에 4배 | `tank,armored` · `swarm,fast` | `lens` 돋보기, 150tick에 8배 / `prism` 프리즘, 서로 다른 3대상, 90tick에 3배 |
| `lantern` 반딧불 등 | `homing/phys`, 2 / 60 / 5.4, 지상. 탐지 5.4, 주변 공격 사거리 +10% | `hidden` · `tank` | `bell` 나무 신호북, 아군 피해 +15% / `owl` 부엉이 둥지, 공중 가능, 피해 12, 주기 50 |
| `tree` 도토리 나무 | `blast/phys`, 8 / 90 / 5, 지상, 떨어지는 열매 반경 1.1 | `swarm` · `flying,armored` | `goldtree` 단단한 열매, `homing/pierce`, 피해 17, 반경 0 / `market` 바구니 가지, 피해 6, 2발, 반경 1.7 |

등은 활성 상태일 때 탐지 반경 안 숨은 적을 드러내고 다른 계열 아군에 오라를 준다. 여러 등은 종류별 가장 큰 보너스 하나씩만 적용한다. 탐지 반경에 등 오라를 다시 적용하지 않는다. 나무는 방어용 열매를 발사한다. 기존 나무의 수익·황금 환산을 가져오지 않는다. `strong/weak`는 특성 설명용이며 실제 배율은 명시된 피해·상태 규칙에서만 생긴다.

새 카드와 초소의 기본 레벨은 1이다. 레벨 합산과 씨앗 투자는 선형이다. `L=4,8,12,…`에서 별을 얻는다. 여러 문턱을 넘으면 `stars`는 즉시 최종값이 되고, `chosenStars+1`부터 한 번에 한 쌍씩 선택한다. 대기 별 수만큼 배열을 미리 할당하지 않는다. `choiceKey="<towerId>/<다음 별 십진수>"`다.

| 선택할 별 | 둘 중 하나의 효과 |
|---|---|
| ★1 | 표의 A/B 중 하나. 선택 전에는 기본형이 전투한다. 선택한 `branch`에서 모델 키 A/B와 콘텐츠 `branchId`를 함께 파생한다. |
| ★2 | 계열별 `<family>.reach`는 기본 사거리 +0.75m, `<family>.craft`는 아래 고유 효과다. 두 카드 중 하나를 적용하면 해당 쌍을 소진한다. |
| ★3 | `<family>.focus`는 치명 확률 +600Bp, `<family>.tempo`는 기본 주기 −10%, 최소 1tick이다. |
| ★4 이상 | 매 별마다 `<family>.large`는 `tank`에게, `<family>.small`은 그 밖의 적에게 해당 계열 기본 타격량의 +20%를 더한다. 둘 다 반복 가능하다. |

`craft` 효과는 `sling` 피해 계수 +3000Bp, `cannon` 폭발 반경 +0.4m, `fountain` 젖음 +60tick, `hive` 독 최대 +2중첩, `shroom` 피해 계수 +3000Bp, `mirror` 최고 열 배율 +10000Bp, `lantern` 탐지 +1.5m, `tree` 피해 계수 +3000Bp다. 카드 자료는 `{id,family,nameKey,descriptionKey,slot,repeatable,op,field,value}`이며 `op`는 `set/add/mulBp/bonusVsTag` 중 하나다. `traits`에는 선택한 카드와 누계만 남긴다. 첫 갈래는 `branch`에만 기록한다.

각 직접 타격·독의 기본 피해에 `10000 + 1800*(level-1) + craft피해계수 + 해당 표적 반복카드계수`를 적용한다. 레벨 계수와 반복 계수를 더하므로 반복 선택이 레벨과 곱해져 폭증하지 않는다. `stats.damageM/poisonDpsM`은 일반 표적 보너스 제외 성장값을 표시하며 `towerInfo`는 `tank/other` 최종값도 준다. 공격 스냅숏은 표적별 추가분을 재구성할 수 있도록 `level,traits,family,branch`를 보존한다. 도감·패널에는 실제 적용될 전후 수치를 표시한다.

## 7. 적, 편성, 전투

### 종과 단계

`EnemyDef={id,nameKey,baseHpM,speedUPerSec,armorM,radiusU,baseCoin,bite,traits,debutAct,boss,ability}`다. 아래 HP·m/s·방어·반경·기초 처치값은 기존 `src/data/enemies.js`에서 가져온다. `bite`는 곳간 차감량이다.

| `id` | HP / 속도 / 방어 / 반경 / 기초 처치값 | 누수 | 성질 |
|---|---|---:|---|
| `mouse` | 32 / 1.7 / 0 / .55 / 5 | 1 | 일반 |
| `weasel` | 22 / 3.2 / 0 / .54 / 4 | 1 | `fast` |
| `ant` | 9 / 2 / 0 / .28 / 1 | 1 | `swarm` |
| `snail` | 110 / .9 / 5 / .65 / 10 | 2 | `armored`, HP 50% 이하에서 껍질이 깨져 방어 0, 기본 속도 1.3 |
| `raccoon` | 70 / 2 / 0 / .65 / 7 | 2 | `thief`, 곳간에서 자루를 든다 |
| `mole` | 60 / 1.6 / 0 / .52 / 8 | 1 | `hidden` |
| `crow` | 40 / 2.3 / 0 / .55 / 6 | 2 | `flying` |
| `caterpillar` | 70 / 1.2 / 0 / .60 / 5 | 2 | `transform`, 처치 시 `butterfly` 둘 |
| `butterfly` | 18 / 2.6 / 0 / .40 / 2 | 1 | `flying` |
| `beetle` | 260 / .9 / 12 / .77 / 18 | 2 | `armored` |
| `hedgehog` | 90 / 1.5 / 0 / .60 / 9 | 2 | `rolling`, 270tick부터 매 270tick의 첫 96tick 속도 ×1.8 |
| `ladybug` | 55 / 1.5 / 0 / .47 / 8 | 2 | `healer`, 60tick마다 반경 3m의 다친 아군 최대 8마리를 가까운 순으로 회복. 각 최대 HP의 4%, 보스는 0.5% |
| `boar` | 2400 / 1.1 / 3 / 1.25 / 250 | 25 | 멧돼지 대장, 540tick마다 포효. 반경 9m 초소 240tick 무력화, 자신은 150tick 속도 ×2.2 |
| `crowking` | 12000 / 1.12 / 0 / 1.35 / 800 | 35 | 까마귀 왕, `flying`. 480tick마다 급강하해 60tick 속도 ×1.5, 720tick마다 굴에서 까마귀 넷 소환 |
| `bear` | 150000 / .73 / 8 / 1.7 / 2000 | 50 | 대왕 곰, `armored`. 600tick마다 6m 포효로 240tick 무력화, 840tick마다 가까운 초소 둘을 480tick 무력화. HP 30% 이하에서 속도 ×1.4, 격노 중 생애 480tick의 배수마다 굴에서 개미 20마리 소환 |

보스 주기는 출현 후 양의 배수에서 발동한다. 동시 행동은 포효 → 돌진·급강하·내리찍기 → 소환 순이다. `moleking`, `kingbeetle`은 구판 모델 자산으로만 남기고, `toad`는 출현·확률·도감 풀에서 제외한다. 까마귀도 같은 길 위를 난다.

`debutAct`는 아래 스토리 표의 첫 출현 막이며 `butterfly`는 `caterpillar`와 같다. 일반 적의 `tier=clamp(act-debutAct,0,4)`, 보스는 0이다. 구판 `TIERS`의 다섯 `(HP,속도,처치값)` 배율은 `(1,1,1)`, `(1.25,1.04,1.15)`, `(1.5,1.08,1.3)`, `(1.8,1.12,1.45)`, `(2.2,1.16,1.6)`다. 순서대로 기본, 붉은 `enrage`(HP 절반 미만 속도 ×1.3), 푸른 `frost`(감속 강도·빙결·기절 지속 ×0.6), 보랏빛 `regen`(120tick 무피격 후 매 tick 최대 HP의 `0.025/60` 회복), 검은 `shield`(첫 피해와 부착 상태를 흡수)다. 정예는 별도 표식이며 HP ×4, 몸 반경 ×1.35, 누수 **5**다. 정예와 보스에는 `tank` 태그를 추가한다.

### 스토리와 끝없는 겨울 숲

`WaveDef={number,groups:{type,count,firstTick,gapTicks}[],bossType,judgement}`다. 표의 각 칸이 실제 웨이브 한 개다. 셀의 첫 종은 무리 0, 둘째 종은 무리 1이다.

| 막 내 순번 | 1막 W1~10 | 2막 W11~20 | 3막 W21~30 |
|---:|---|---|---|
| 1 | `mouse, ant` | `crow, mouse` | `beetle, ant` |
| 2 | `ant, mouse` | `caterpillar, weasel` | `hedgehog, crow` |
| 3 | `mouse, weasel` | `snail, crow` | `ladybug, beetle` |
| 4 | `weasel, ant` | `raccoon, mole` | `caterpillar, hedgehog` |
| 5 | `mouse, weasel` | `crow, snail` | `beetle, ladybug` |
| 6 | `snail, ant` | `mole, ant` | `mole, hedgehog` |
| 7 | `ant, raccoon` | `caterpillar, crow` | `crow, beetle` |
| 8 | `weasel, snail` | `snail, raccoon` | `ladybug, caterpillar` |
| 9 | `raccoon, mouse` | `mole, weasel` | `hedgehog, mole` |
| 10 | `ant, mouse` + `boar` | `crow, caterpillar` + `crowking` | `beetle, ladybug` + `bear` |

소재 막 `a=1..3`, 순번 `j=1..10`일 때 0번 무리는 `6+2*a+j`, 1번 무리는 `4+a+j`마리다. 개미 무리는 수를 두 배로 한다. 첫 출현은 각각 전투 tick 1, 721이다. 간격은 개미 16, 족제비 42, 나머지 54tick이다. 보스는 무리 2, `count=1,firstTick=901,gapTicks=1`이다. 편성을 펼쳐 `(at,group,index)`순으로 정렬한다. W4부터 매 웨이브에 일반 예약 중 보스·개미를 제외한 후보가 있으면 `spawn` 범위에서 균등 추출한 **한 마리**를 정예로 만든다. 후보 원래 순서는 펼친 예약 순서다.

`Q(1)=1000000`, `Q(w+1)=roundDiv(Q(w)*106,100)`이다. 일반 적의 HP는 기본 HP에 `Q(w)/1000000`, 단계와 정예 배율을 곱한 값이다. 보스는 자신이 처음 나오는 W10·20·30에서 표의 HP를 사용하고, 겨울 숲에서는 `Q(w)/Q(해당 보스 첫 W)`를 곱한다. HP 성장은 `Nat` 정수 연산으로 이어간다.

W31부터 `j=1+(w-31)%10`의 3막 기본 무리 쌍을 사용한다. `lap=floor((w-31)/10)`일 때 각 기본 수에 `1+min(lap+1,8)/8`을 곱해 반올림하고, 간격은 `max(10,기본간격-min(lap+1,12))`다. 적 수·간격의 제한 뒤에도 HP는 매 웨이브 증가한다. W40·50·60은 `boar,crowking,bear` 순이고 세 종류를 반복한다. 겨울 숲에도 5단위 심판, 10단위 길 성장·손질, 보유 초소와 기술이 이어진다.

**심판.** W가 5의 배수이면 준비 진입 W−2에서 `judgementAnnounced`를 낸다. W3에서 W5, W8에서 W10, W28에서 W30을 예고하는 식이다. 시험은 “표식 셋 중 둘을 마지막 4m에 들어오기 전에 막아요”다. 정렬된 일반 예약의 첫 세 마리에 표식을 붙인다. `goal=2,markedTotal=3,lineU=24000`이다. 해당 tick의 마지막 타격과 밀치기를 처리한 뒤, 이전에 문을 통과하지 않은 표식이 `remainingU>=lineU`에서 죽으면 성공 수를 더한다. 살아서 `remainingU<lineU`가 되거나 그 거리에서 죽으면 그 표식은 실패로 확정한다. 정확히 경계에서 죽으면 막은 것이다. 보스와 심판은 W10·20·30에 함께 진행한다. 웨이브를 지키고 시험에도 성공하면 활성 계열 합집합에서 `reward`로 뽑은 Lv1 카드 한 장을 준다. 시험 실패는 해당 카드만 놓친다.

### 전투 해결

- 이동 전 속도를 정수 `U/s`로 반올림한다. `moveCarry+=speedUPerSec`, `delta=floor(moveCarry/60)`, 나머지는 `%60`으로 이월한다. 빙결·기절 중에는 이월값을 보존한다. 이동은 `remainingU=max(0,remainingU-delta)`다. 좌표는 축 정렬 선분 보간으로 구한다.
- 사거리 검사는 수평면에서 `거리² <= (사거리+적 반경)²`다. 최소 사거리도 몸 반경을 고려한다. `first`는 남은 거리 최소, `last`는 최대, `strong`은 최대 HP 최대, `close`는 발사점 거리² 최소다. 동률은 남은 거리 최소, 이어서 적 ID 최소다. 비행 적은 `air`, 숨은 적 직접 겨냥은 `revealed`를 검사한다. 지상 파동·폭발은 미노출 숨은 적에게 절반 피해를 준다. 등은 같은 평면에서 비행·지상을 모두 탐지한다.
- 발사 가능 시각에 표적이 없으면 발사·난수 소비 없이 다음 tick에 다시 검사한다. 성공 발사마다 초소의 `attackOrdinal++`. `readyAt=현재tick+max(1,roundDiv(periodTicks*10000,나팔중?13500:10000))`. 기절 중에는 발사하지 않는다. 합치기·먹이기로 재장전 시간을 초기화하지 않는다.
- `homing`은 발사 당시 거리와 22m/s, 벌은 13m/s로 도착 tick을 정한다. 거리는 정수 제곱근 올림, 비행 시간은 `max(1,ceil(distanceU*60/speedUPerSec))`이다. 도착 때 살아 있는 지정 대상에 명중한다. `blast`는 발사 때 표적 좌표를 고정하고 17m/s로 그 지점에 착탄한다. 나무 열매도 같은 규칙을 쓴다. 다른 표적에게 자동으로 탄을 돌리지 않는다. `pulse`, `chain`, `beam`은 해당 tick 즉발이다.
- `count`는 일반 탄에서 발수, 연쇄·거울에서는 총 대상 수다. 일반 연발은 같은 표적, `queen`은 표적 모드순 서로 다른 적에 순환 배분한다. 연쇄는 미중복·합법인 지상 적 중 직전 대상에 가장 가까운 순, 동률 ID순으로 잇고 타격마다 ×0.8이다. 거울은 서로 다른 합법 표적을 선택하고 연속 발사에서 유지된 표적만 주기만큼 열을 올린다. 첫 열은 0, 최대 `rampTicks`, 배율은 1에서 `heatMaxBp`까지 선형이다. 표적을 잃거나 초소가 무력화되면 해당 열을 지운다.
- 발사체 한 발 또는 즉발 공격 한 번당 `critBp>0`일 때만 `uniform(combat,10000)<critBp`를 뽑는다. 한 폭발·파동·연쇄·다중 빛줄기의 치명 결과는 해당 공격에 공유한다. 피해는 치명 ×2, 젖은 적에 전기 ×1.4, 이어서 구판 `MATCHUP`의 해당 태그 배율을 모두 곱한다. `rolling`일 때 `DAMAGE[dtype].rolling`도 곱한다. 최종 `net=max(raw*floor,raw-armorM*armorFactor)`의 반올림값과 남은 HP 중 작은 값을 적용한다. `floor/armorFactor`는 물리·서리 `.2/1`, 폭발 `.4/.5`, 그 밖은 `1/0`이다. 원본 `MATCHUP`, `DAMAGE.rolling`의 수치를 `content`에 복사한다. 치명·추가 효과는 다른 발사를 재귀적으로 유발하지 않는다.
- 상태 시간은 `[적용 tick,until)`이다. 같은 감속의 중복은 최대 강도와 최대 만료 시각을 쓴다. 감속 상한 70%, 보스에게 일반 감속 ×0.5, 빙결은 60% 감속으로 대체, 기절 지속 ×0.2다. 빙결·기절이 풀리면 45tick 제어 면역이다. 밀기는 일반 적 30tick 재적용 면역, 보스는 거리 ×0.2 및 최근 600tick 총 3m 한도다. 독은 맞을 때 한 층 추가, 240tick 갱신, 가장 강한 DPS와 최대 중첩 한도를 유지하고 마지막 부착자를 소유자로 기록한다. 첫 부착 후 매 15tick에 `dps*stacks/4`의 독 피해를 준다. 만료 tick의 마지막 예약 독 피해를 처리한 뒤 풀을 비운다.
- `logRoll`은 `u`에서 `min(u+108000,lengthU)`까지 초당 `60000U`로 굴러간다. 매 tick 쓸고 지난 거리 양끝 ±`7800U` 안의 지상·노출 적을 ID순으로 한 번씩만 타격한다. 피해는 `(18+1.2*w)*Q(w)/1000000` HP, 보스는 그 35%다. `dtype=crush`, 밀기는 3m, 재사용은 1,800 전투 tick이다. 나팔과 통나무는 지갑을 쓰지 않는다.

## 8. RNG와 검증 벡터

범위 키는 ASCII `ag3|<seed>|<stream>|<wave>|<ordinal>`이다. 정수는 선행 0 없는 십진수다. 다음 JS가 기준 구현이다.

```js
function derive(seed, stream, wave, ordinal) {
  let h = 0x811c9dc5
  for (const ch of `ag3|${seed}|${stream}|${wave}|${ordinal}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0
  }
  return h
}

function next32(s) {
  s.word = (s.word + 0x6d2b79f5) >>> 0
  let t = Math.imul(s.word ^ (s.word >>> 15), s.word | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  s.cursor++
  return (t ^ (t >>> 14)) >>> 0
}

function uniform(s, n) {
  const limit = 4294967296 - (4294967296 % n)
  let x
  do { x = next32(s) } while (x >= limit)
  return x % n
}
```

`1<=n<=2^32`다. 범위를 열 때 `initial=word=derive(...)`, `cursor=0`이다. 거절 표본도 cursor에 포함한다. 웨이브 준비 진입 때 네 범위를 `(wave,0)`으로 초기화한다. `spawn`은 편성의 정예 선택에만, `combat`은 실제 발사의 치명에만, `reward`는 성공한 심판 카드에만 쓴다. `slot`은 승인된 돌리기마다 `(wave,승인 직전 spinCount)`로 다시 열어 릴 0→1→2 각각 `uniform(strip.length)`을 호출한다. 잡은 열도 표본을 소비한 뒤 기존 정지점을 쓴다. 다른 웨이브에서 더 돌리거나 전투가 길어져도 다음 웨이브 최초 판은 같다. 제안 조회·톡·별·길·손질·화면 효과는 네 범위를 소비하지 않는다.

| seed / stream / wave / ordinal | `initial` | `next32` 첫 세 값 |
|---|---:|---|
| `1 / slot / 1 / 0` | 1425620740 | 1970772767, 2054869585, 360982538 |
| `1 / reward / 1 / 0` | 818477151 | 3663283530, 1507793274, 3405615260 |
| `1 / combat / 1 / 0` | 313792040 | 4122712881, 2246343693, 1541844906 |
| `1 / spawn / 1 / 0` | 3845014889 | 3405560906, 2707622058, 2333446446 |
| `1 / slot / 1 / 1` | 1442398359 | 687668501, 3237998499, 2793746610 |
| `0 / slot / 10 / 0` | 2659399635 | 43873119, 2567572139, 550387123 |

**컴포넌트 공통 예시.** 초기 띠, seed 1, W1 첫 돌리기의 정지점은 `[11,1,2]`다. `S=sling,C=cannon,F=fountain`으로 열을 위에서 아래로 쓰면 `grid=[FSS,CCF,FSS]`, `top=[C,C,F]`, `bottom=[S,F,S]`다. 그대로 수령하면 0줄, 씨앗 `S4 C2 F3`이다. `nudge({reel:0,dir:-1})`로 위로 밀면 `[0,1,2]`, `grid=[SSS,CCF,FSS]`가 된다. 이제 3번 세로줄로 새총 카드 한 장, 씨앗 `S2 C2 F2`다. 앞 판의 씨앗은 지급하지 않는다. 초기 잡기 없는 `denominator=1728`, 줄 0..8개의 정확한 `lineHistogram=[414,642,501,111,36,15,6,0,3]`이다.

## 9. tick, 사건, 저장

### 한 tick의 순서

1. 직전 펄스 경계에서 승인한 명령은 `seq`순으로 이미 적용돼 있다. 현재 전투 펄스 여부를 결정한다. 전투를 실행하면 `combatTick++`, `wave.tick++`한다.
2. 예약 출현과 이전 tick에 예약한 자식을 `(at,group,index)`순으로 꺼낸다. 같은 키의 자식은 예약 삽입순이다. 만료된 제어·기술 상태, 단계 효과와 치유를 갱신한다. 보스 주기 행동을 적 ID순으로 처리한다. 이번 tick의 소환·변신은 다음 tick 출현으로 예약한다.
3. 적을 ID순으로 이동해 좌표와 격자를 갱신한다. 등 탐지·오라를 반영하고 통나무를 효과 ID순으로 처리한다. 밀린 위치를 즉시 격자에 반영한다.
4. 초소 ID순으로 겨냥·발사한다. 새 탄 ID를 발급한다. 이후 도착한 탄과 즉발 공격을 공격 ID순, 한 타격의 피해 대상은 적 ID순으로 해결한다. 연쇄는 정해진 점프 순서다. 독은 마지막에 적 ID순이다. HP가 0인 적은 뒤 공격의 후보에서 즉시 빠진다.
5. 죽은 적을 ID순으로 제거하고 처치값을 입금한다. 변신을 예약하고 심판 표식을 판정한다. 다음으로 살아 있는 표식의 문 통과를 확정한다. 마지막으로 `remainingU=0`인 생존 적을 ID순으로 누수 처리한다. 같은 tick의 마지막 탄 또는 밀치기로 곳간을 지킬 수 있다.
6. 누수량은 `min(남은 곳간량,bite)`다. 0에 닿는 즉시 그 시도의 패배를 확정한다. 이후 같은 tick의 웨이브 성공 처리는 중단한다. 곳간이 살아 있고 **예약·자식·적·판정 탄·논리 효과가 모두 비었을 때**만 종료 정산한다. 열린 판 수령 → 심판 결과·카드 → 이자·방어 보너스 → 완료 실적 → 단계 전이 순이다. 장식 FX 수명은 전투 종료 조건에 들어가지 않는다.

### 사건 사전

이 표가 새 core의 사건 전체다. 공통 봉투는 `{type,runId,epoch,revision,seq,pulse,combatTick,index,payload}`다. `index`는 해당 트랜잭션 안에서 0부터 증가한다. 승인 명령은 revision과 seq를 각각 1 올린다. 실행한 펄스 하나도 revision을 1 올리며, 그 안의 자동 수령과 단계 전이는 같은 revision을 사용한다. 새 판의 초기 사건은 revision 0이다. 같은 사건을 `(runId,epoch,revision,index)`로 식별한다. `drainEvents`는 발행 순서를 보존한다.

`V`는 전장, `U`는 UI, `A`는 오디오, `S`는 저장 어댑터다. `Point`는 사건 당시 좌표 복사본이다. 소비자가 이미 사라진 적이나 출발 초소를 조회할 필요가 없어야 한다.

| 사건 | `payload` | 소비자 |
|---|---|---|
| `reset` | `{reason:"new"·"restore"·"retry",boardRevision}` | V/U/A. 이전 세대 연출·입력·음을 비운다. |
| `phaseChanged` | `{from:Phase?,to:Phase,wave}` | V/U/A |
| `wavePrepared` | `{wave,act,inAct,preview,bossType,judgement:Trial?}` | V/U/A |
| `judgementAnnounced` | `{wave:대상W,announcedAt:현재W,goal,markedTotal,lineU}` | V/U/A |
| `waveStarted` | `{wave,act,bossType,judgement:Trial?}` | V/U/A |
| `spinOpened` | `{offerId,ordinal,stripRevision,heldReel,cost:Nat,walletAfter:Nat,stops,grid,top,bottom,evaluation}`. `heldReel`은 이번에 실제 유지한 열이다. | U/V, A는 U의 릴 콜백 경유 |
| `boardNudged` | `{offerId,reel,dir,newColumn,stops,grid,top,bottom,evaluation}` | U, A는 U 경유 |
| `holdChanged` | `{offerId,reel,on,price:Nat}` | U/A |
| `supplyClaimed` | `{offerId,automatic:boolean,lines,cards:Card[],seedDelta,nextPity,receiptId}` | U/V |
| `towerPlaced` | `{towerId,cardId,plotId,point,family,level,stars}` | V/U/A |
| `towerMerged` | `{sourceKind,sourceId,sourcePlotId:string?,sourcePoint:Point?,towerId,plotId,point,family,fromLevel,toLevel,fromStars,toStars}` | V/U/A |
| `seedsFed` | `{towerId,plotId,point,family,spent:Nat,fromLevel,toLevel,fromStars,toStars}` | V/U/A |
| `starOffered` | `{towerId,choiceKey,star,choices:[id,id]}` | U |
| `starChosen` | `{towerId,point,family,star,cardId,branch}` | V/U/A |
| `targetChanged` | `{towerId,mode}` | U/V |
| `logStarted`, `logEnded` | 시작 `{id,u,endU,point}`, 종료 `{id,u,point}` | V/U/A |
| `rallyStarted`, `skillReady`, `rallyEnded` | 시작 `{until,readyAt,wokenIds:Id[]}`, 준비 `{skill:"rally"·"logRoll"}`, 종료 `{at:combatTick}` | V/U/A |
| `speedChanged` | `{value:1·2}` | U |
| `enemySpawned` | `{id,type,wave,point,u,tier,elite,boss,marked,origin,hpM,maxHpM}` | V/U/A |
| `bossActed` | `{id,type,action:"roar"·"charge"·"swoop"·"summon"·"slam"·"enrage",point,affectedTowerIds:Id[]}` | V/U/A |
| `statusChanged` | `{id,status,on:boolean,until:N?,point}`. `status=wet·slow·frozen·stun·revealed·shield·shellBroken·enraged·rolling·poison` | V/U/A |
| `healed` | `{id,point,amountM:Nat,hpM:Nat}` | V/A |
| `attackFired` | `{attackId,ownerId,family,branch,kind,targetId,from,aim,dueAt}` | V/A |
| `attackResolved` | `{attackId,ownerId,kind,point,points:Point[],targetIds:Id[],radiusU}`. 순차 번개는 `points`에 진행 순서를 담는다. 빗나감은 빈 대상 배열이다. | V/A |
| `hit` | `{id,sourceId:Id?,attackId:Id?,by:"tower"·"dot"·"log",dtype,point,damageM:Nat,hpM:Nat,crit,blocked}` | V/U/A |
| `knocked` | `{id,fromU,toU,point}` | V/A |
| `enemyKilled` | `{id,type,sourceId:Id?,point,u,tier,elite,boss,payout:Nat,walletAfter:Nat,children:N}` | V/U/A |
| `judgementProgress` | `{wave,id,stopped,missed,goal}` | V/U |
| `barnLeaked` | `{id,type,point,elite,boss,bite:N,acornsAfter:N}` | V/U/A |
| `judgementResolved` | `{wave,passed,stopped,missed,goal,card:Card?,receiptId}` | V/U/A |
| `waveCleared` | `{wave,kills:Nat,leaks:N,barnAcorns,interestBasis:Nat,interest:N,bonus:Nat,walletAfter:Nat,bossOutcome:null·"defeated"·"escaped",receiptId}` | V/U/A |
| `pathExtended` | `{previousRevision,revision,shape,addedTiles,addedSegments,addedPlots,oldEntranceId,entranceId,lengthU}` | V/U/A |
| `reelsEdited` | `{changed:boolean,stripRevision,weights,strips}` | U |
| `lost`, `victory` | `{wave,cleared,barnAcorns,kills:Nat,leaks:Nat,highestLevel:Nat,pathRevision}` | V/U/A/S |
| `endlessEntered` | `{fromWave:30,nextWave:31}` | V/U/A |
| `checkpoint` | `{reason:"new"·"command"·"periodic"·"boundary"·"retry",revision}` | S. 마지막 사건이다. |

명령 사건은 표의 해당 동작 하나를 먼저 낸다. 레벨이 올라 첫 미선택 제안이 새로 보이면 그 뒤 `starOffered`, `chooseStar`도 `starChosen` 뒤 남은 다음 제안을 낸다. `attackResolved` 뒤 그 타격의 `hit → statusChanged/knocked` 순이다. 통나무와 독은 `attackResolved` 없이 `hit`를 낸다. 보호막은 `hit(damageM="0",blocked=true) → statusChanged(shield,false)`다. 상태 사건은 플래그 경계에서만 낸다. 독 만료 tick 예외를 제외한 상태 해제·기술 준비 사건은 tick 2단계에서 처리한다.

단계 전이 시 `phaseChanged` 뒤 새 단계의 진입 사건을 낸다. 예를 들어 W10의 끝은 `supplyClaimed? → judgementResolved → waveCleared → phaseChanged(wave,actPath) → checkpoint`다. W9의 끝은 `waveCleared → phaseChanged(wave,prep) → wavePrepared(W10) → checkpoint`다. `wavePrepared` 뒤에 새 예고가 있으면 `judgementAnnounced`가 온다. `choosePath`는 `pathExtended → phaseChanged(actPath,actReel)`, `editReel`은 `reelsEdited → phaseChanged(actReel,prep) → wavePrepared`, 패배는 `barnLeaked → phaseChanged(wave,lost) → lost`다. 새 판은 `reset → phaseChanged(null,prep) → wavePrepared → checkpoint`다. 복원 직후에는 새 `reset(restore)`만 전달하고 화면을 관측값으로 재구성한다.

### 저장 봉투와 재도전

새 진행 키는 **`acorn-guard-run-v3`** 하나다. 같은 봉투가 스토리에서 겨울 숲으로 이어진다. `acorn-guard-save-v1`, `acorn-guard-endless-v1`, 기존 기록·설정·닉네임과 그 `-prev/-bad` 원본은 보존한다. 구판 `createSaveStore.readEntry()`는 읽기 과정에서도 격리를 예약할 수 있으므로 구판 기록 표시에는 부작용 없는 읽기 전용 reader를 쓴다.

```text
{
  schemaVersion: 3, rulesetId, contentHash, runId, revision,
  snapshot: RunState,
  retryAnchor: RunState,
  commandsAfterSnapshot: [{pulse,seq,command}],
  lastPulse, lastCombatTick,
  actionReceipts: [{actionId,canonicalCommand,revision,seq}],
  receiptIds: string[],
  checksum
}
```

- 직렬화는 UTF-8 정규 JSON이다. 객체 키는 코드 단위 오름차순, 배열은 계약 순서, 공백·`undefined`·비유한 수·`-0`은 없다. `checksum`은 자기 필드를 제외한 봉투 바이트의 FNV-1a 32비트, 소문자 8자리 16진수다. `contentHash`도 같은 방식으로 **정규 규칙 자료 전체**를 해시한다. 함수 본문은 넣지 않으며 행동 알고리즘 변경은 `rulesetId`를 올린다. 체크섬은 손상 검출용이다.
- **준비와 선택**에서는 승인 명령마다 전체 새 snapshot을 쓴다. `startWave` 직후의 W 상태를 전투 기준 snapshot으로 잡는다. **전투**에서는 그 이후 승인 명령을 적용 직전 `pulse`와 승인 `seq`로 journal에 추가한다. 명령마다, 120펄스마다, 단계 전이마다 저장하고, `visibilitychange(hidden)`·`pagehide`에서 현재 완료 경계를 flush한다. 전투 중 주기 저장은 `lastPulse/lastCombatTick`도 기록한다. 자동 정산·재도전·막 전환에서는 전체 snapshot으로 다시 기준을 잡고 journal을 비운다. `retryAnchor`는 자신이나 봉투를 포함하지 않는 독립 복사본이다.
- `receiptIds`는 최종 `progress.receiptIds`와 같고, 수령 `offer/<id>`, 심판 `judgement/<wave>`, 정산 `clear/<wave>`의 중복을 막는다. 명령 영수증은 별도다. 복원은 snapshot 시점 이하의 명령 영수증부터 시작해 같은 펄스의 명령을 `seq`순으로 실행하고 `lastPulse`까지 전진한다. 최종 revision·tick·영수증·체크섬 조건을 확인한다. 재생 내부의 피해·카드·돈 계산은 정상 실행하고 외부 소리·진동·기록 쓰기·축하만 억제한다.
- `retryAnchor`는 **현재 W의 `wavePrepared` 직후, 첫 준비 명령 전** 상태다. 길과 막 손질은 이미 포함된다. `retryWave`는 해당 준비의 곳간·지갑·모임·손패·초소·기술·네 난수·준비 편성·게임 지급 영수증까지 복원한다. 이전 시도의 구매와 처치는 함께 되감긴다. 같은 명령이면 같은 판과 전투가 나오고 다른 배치는 허용한다. `run.id`, 누적 `actionReceipts`, 단조 증가하는 현재 `revision/seq`, 현재 배속은 유지하고 `epoch`와 `retries`를 1 올린다. 게임 시간과 `nextId`는 기준본 값이다. 기존 `retrySeed`, 도토리 선물, 곳간 자동 회복을 적용하지 않는다.
- 저장 가능한 세션에서는 특히 `spin/nudge/claim`, 별 선택, 막 선택, 재도전의 **비용·결과·cursor·영수증을 한 봉투로 확정한 뒤** 해당 UI 공개를 전달한다. `main`은 쓰기가 진행 중인 트랜잭션 사이에 새 플레이 입력·`step`을 끼우지 않는다. 저장 불가 환경은 실패를 한 번 알리고 동일한 메모리 런을 계속한다. 최신 미저장 봉투만 재시도하며 다른 탭이 전진한 기록에는 적용하지 않는다.
- `game/run-save.js`는 `read()`, `commit(envelope,expectedDisk)`, `flush()`, `release()`를 제공한다. `expectedDisk`는 마지막으로 읽거나 쓴 `{runId,revision,checksum}` 또는 빈 슬롯 `null`이다. 주 저장소 하나를 일관되게 사용한다. 권장 구현은 IndexedDB의 `acorn-guard-renewal` DB, `kv` 저장소에 위 키를 두고 같은 read-write transaction에서 소유권·기대값 검사, 이전 정상본 `-prev`, 새 봉투 쓰기를 수행하는 방식이다. Web Locks가 있으면 `acorn-guard-run-v3-lock`을 함께 쓴다. 같은 DB의 `-lease`에 5초 heartbeat와 15초 만료를 적용한다. 단순 `localStorage` 읽기·쓰기 두 번으로 원자적 비교를 흉내 내지 않는다.
- 읽을 때 지원 버전 확인, checksum, 규칙 해시, ID 유일성, 길 접두부, 터↔초소 양방향 참조, 띠·정지점, 별 단계, 예약 cursor, 잔액·영수증·시간을 검증한다. 손상된 최신본은 소유권 확인 뒤 `-bad`에 격리하고 검증된 `-prev`에서 복구한다. 정상인 미지원 버전·규칙은 원본을 보존하고 “이 기록은 다른 숲 버전이에요”를 표시한다. 충돌한 탭은 읽기 전용이다. 저장 실패 재시도 간격은 실제 시간 2초다. `?nosave`와 검사 런은 진행 저장·기록 쓰기를 생략한다. W30 승리 봉투는 겨울 숲 진입점으로 유지한다.

## 10. 화면·시각·소리 계약

### 전장

`createView(canvas,options)`는 `init(boardSnapshot)`, `handle(events)`, `update(observation,combatDt,realDt)`, `render()`, `resize(w,h)`, `setFieldRect(rect)`, `worldToScreen(x,y,z)`, `pick(clientX,clientY)`, `setSelection(selection)`, `setOverview(on)`, `setSettings(settings)`, `dispose()`를 제공한다. `boardSnapshot`은 §3의 현재 `path` 전체다. `rect={left,top,width,height}`는 클라이언트 CSS px다. `worldToScreen`은 m 입력과 `{x,y,onScreen}` 클라이언트 CSS px 출력을 쓴다. `pick`은 해당 rect 안에서 `{kind:"plot",plotId,pathRevision}` 또는 `{kind:"road",u,pathRevision}` 또는 `null`을 반환한다. 겹치는 터는 투영 중심에 가까운 순, 동률이면 터 ID순이다. `setSelection(null | {plotIds,point,radiusU,intervals})`는 core가 준 합법 터와 선택한 **한 곳**의 사거리를 그린다.

`pathExtended`에서 revision이 바로 다음이면 새 타일·접합부·터만 갱신한다. 중복은 건너뛰고 revision 공백이나 WebGL 복원 시 전체 board로 `init`한다. 기존 1536² 정적 지도 마스크 전체를 매번 굽지 않는다. 옛 굴은 길로 열고 새 끝에만 굴을 세운다. 자라는 방향은 옛 굴→새 굴, 이후 한 번 흘리는 발자국은 새 굴→곳간이다. 평행한 길 사이에는 풀 띠가 남아야 한다.

34° FOV와 55° 기울기를 출발점으로, 굴이 위·곳간이 아래에 오도록 보급기 위의 가시 rect에 맞춘다. `ResizeObserver`, safe area, 접힌 물레 높이를 투영·피킹·미니맵이 공유한다. 긴 길에서는 가까운 굽이를 읽을 배율과 양 끝 방향표를 주고 지도 버튼으로 전체를 본다. 드래그 중 카메라는 고정한다.

| 대상 | 모델·연출 |
|---|---|
| 적과 보스 | `view/enemies.js`의 종·자세별 `InstancedMesh`, tier tint, 피격 flash, 기절·껍질·보스 rig·누수 달리기를 재사용한다. 적의 위치는 `remainingU`에서만 나온다. 날개 높이·개미의 좌우 흔들림은 장식이다. 누수 동물은 곳간 도토리를 안고 나간다. |
| 초소 | `makeTower(type,legacyLevel,branch)` 어댑터가 A/B 머리와 `muzzle`을 보존한다. `legacyLevel`은 기본 1~3, 갈래 적용 뒤 4~5 중에서만 고른다. 원래 `level/stars`를 기존 배열에 넣지 않는다. ★1 갈래 장비, ★2 돌받침, ★3 깃천, ★6 구조 보강, ★9 대표 형태를 쓴다. 중간 별과 ★9 이후에도 `stars%3`에 따른 깃천·나이테 변형 및 정확한 별 배지가 바뀐다. 캐시 키는 `(family,branch,formBand,ornamentVariant)`로 유한하다. |
| 계열 실루엣 | 새총은 Y자 망루·급탄대, 대포는 포구·밤깍지, 분수는 수반·잎 수로, 벌집은 곁방·밀랍 처마, 버섯은 겹갓·번개 싹, 거울은 렌즈·반사엽, 등은 청록 처마·신호북/부엉이, 나무는 층진 수관·열매 바구니다. 기절 별은 머리 위에, 성장 수치는 받침 쪽 `★수` 한 장에 둔다. |
| 사건 | 배치 0.55~0.75초는 같은 손패 문양이 실제 터에 착지한다. 합치기 0.48초는 출발·도착 두 문양, 씨앗 0.40초는 잎의 이동, 진화 0.85~1.05초는 새 머리와 발사구를 보여준다. `attackFired/Resolved/hit`은 각각 발사·착탄/번개/파동·피격이다. 심판은 표식과 문, 보스는 실루엣과 HP, 승리는 곳간 깃발과 단풍이다. `pathExtended`의 개방 연출은 약 1.9초다. 복원 시 완성 상태로 그린다. |
| 품질 목표 | 360×740 중급폰 P95 ≤20ms, 평시/연출 draw calls ≤85/100, 삼각형 ≤50만, 장식 입자 ≤240, 숫자 ≤24, DPR ≤1.5. 저사양 P95 ≤35ms, ≤70/85 calls, ≤25만 삼각형, 입자 ≤96, 숫자 ≤12, DPR ≤1.0. Sim tick 목표 P95 ≤4ms. 초소 ≤3 meshes, 보스 ≤5, 대장·곳간 각각 ≤6. `RigBatches`와 `PortableRigs` 경로를 유지한다. 품질 저하는 AO·Bloom·DPR·장식·표찰에 적용한다. |

### UI와 제공된 물레

`createUI(root,{onCommand,onMenu,onSettings,onOverview,worldToScreen,pick,onFieldRect,sound})`는 `handle(events)`, `update(observation,realDt)`, `showTitle(summary)`, `setPaused(on)`, `toast(text)`, `destroy()`를 제공한다. `main`이 `sim` 조회 함수를 읽기 전용 어댑터로 주입한다. UI는 상태 객체를 수정하지 않는다.

360×740에서 좌우 여백 8px, 물레 폭 344px, 상단 HUD와 예고 아래 약 340px를 전장에 둔다. HUD에는 **곳간 잔량/100, 주머니, 막·웨이브, 속도, 멈춤**을 표시한다. 예고에는 종·행동·심판·보스를 표시한다. 전투 중 물레를 한 줄로 접었다 다시 펼 수 있고, 통나무·응원 나팔은 접힌 상태에서도 사용한다. 손패는 빈 터로 드래그하여 `place`, 같은 계열 초소로 드래그하여 `merge`한다. 초소→초소도 같다. 카드 또는 초소 선택 후 대상 터·초소를 누르는 대체 조작, 하단 후보 목록, 키보드 확정을 제공한다. `pointercancel`과 오래된 경로 선택은 비용 없이 취소한다.

초소 패널은 계열·정확한 레벨/별·선택 갈래·실효 사거리·피해·표적 모드·보유 씨앗·먹이기·미선택 별 두 카드를 표시한다. 별 선택은 전투를 강제로 정지시키지 않는다. 막 끝 화면은 두 길의 **실제 선분과 새 터 수**를 먼저 보여주고, 다음 화면에서 릴별 계열 추가·제거 및 변경 확률을 확인한다. 시작·이어하기·멈춤·설정·결과는 기존 `screens.js`의 포커스·모달 동작을 살린다. 패배에는 `retryWave`, W30 결과에는 `enterEndless`가 있다.

`src/ui/slot/machine.js`의 `createMachine(rootEl,options)`는 다음대로 연결한다.

| 제공 API | 연결 |
|---|---|
| `labels,onSpin,onReelTap(reel)` | `labels`는 아래 한국어 표에서 공급한다. `onSpin`은 `spin`, 집게 탭은 해당 릴의 `hold` 토글이다. 미수령 판에는 별도의 “출동·씨앗 받기” 버튼을 둔다. |
| `onReelSwipe(reel,dir),onCellTap(row,reel),onRowTap(row)` | 스와이프는 `previewNudge` 결과를 띄우고 톡 확정 시 `nudge`를 한 번 보낸다. 위·아래 버튼으로도 같은 미리보기를 연다. 셀 터치는 계열 설명·모임 선택, 줄 터치는 설명만 담당한다. 기본은 `setRowTabs(false)`다. 가로 한 줄을 골라 다른 줄의 지급을 포기하는 동작은 없다. |
| `setGrid(grid),setPeek(top,bottom),setHold(reel,on)` | 최초·복원·세대 변경에 즉시 동기화한다. `spinOpened`에서는 **이번에 잡았던** 열을 먼저 `setHold`하고 `spin`을 시작한다. 착지한 뒤 다음 판의 실제 잡기 상태로 갱신한다. 프레임마다 `setGrid`를 호출하면 진행 중인 애니메이션이 종료되므로 판 버전이 바뀔 때만 갱신한다. |
| `spin({result,stopAt,quick}) → Promise` | `result=event.grid`로 잡은 열까지 세 열 모두 전달한다. `stopAt`은 정지점 번호가 아닌 **실시간 초 배열**이다. 준비 `[0.64,0.84,1.04]`, 전투 `[0.06,0.12,0.18]`을 쓴다. `quick`은 즉시 표시다. 완료 뒤 `(epoch,offerId)`가 여전히 일치할 때만 시각 후속 작업을 한다. |
| `nudge(reel,dir,newColumn) → Promise`, `highlight(cells,kind)`, `celebrate(level)` | 새 열은 승인 사건에서 가져온다. `highlight` 좌표는 `[reel,row]`이고 `onCellTap`만 인자 순서가 반대다. 성립 줄 하나씩 `line`, 마지막 합집합은 연결선 없는 `pick/big`로 표시해 다른 줄 사이에 가짜 연결선을 만들지 않는다. 축하 값은 §4다. |
| `setEnabled(on),setCounter({tickets,acorns}),setPity({value,max,label}),destroy()` | `setEnabled`는 돌리기 버튼만 막는다. 릴·셀·다른 입력도 어댑터에서 합법성 검사한다. `tickets:null`로 별도 표를 숨기고 `acorns`는 지갑을 표시한다. 큰 수는 `BigInt`로 포맷한다. `setPity`는 선택 계열의 눈금이고, 별도 모임 목록에서 여덟 계열 전부와 비활성 상태를 볼 수 있다. 언마운트시 `destroy()` 후 지연 콜백을 폐기한다. |

`src/ui/slot/symbols.js`의 `SYMBOLS[id]={name,color,svg}`는 UI 자산이다. 8계열과 `wild,seed,feather`의 그림을 사용하고 게임 자료는 SVG를 import하지 않는다. 터치 영역 최소 44×44 CSS px, 릴 그림 36~40px, 셀 목표 64×46px다. 320×568에서도 보조 장식을 먼저 접는다. 동작 축소·무음에서 같은 결과와 목적지를 읽을 수 있게 하고, `aria-live`는 판당 한 문장만 읽는다. 기계 자체의 `labels.settled`와 외부 live region의 중복 낭독을 피한다.

### 한국어 문구와 소리

| 키 | 사용자에게 보이는 말 |
|---|---|
| `machine.title / spin / nudge / hold` | 물레 / 돌려요 / 톡 / 잡기 |
| `machine.claim / lines / festival` | 출동·씨앗 받기 / `{family} 출동 {count}장` / 대풍년 |
| `machine.cost / free / holdCost` | 도토리 `{n}`개 / 이번 웨이브 첫 돌리기 무료 / 다음 돌리기에 잡기 `{n}`개 |
| `machine.pity / guaranteed / odds / workshop` | `{family} 모임 {value}/{max}` / 이번 판에 `{family}` 출동 / 확률표 / 물레 손질 |
| `hud.barn / wallet / interest` | 곳간 도토리 `{n}/100` / 주머니 `{n}`개 / 지금 남기면 이자 `{n}`개 |
| `tower.place / merge / feed / star` | 여기에 세워요 / 같은 초소 합치기 / 씨앗 3개로 1레벨 / 별 특성을 골라요 |
| `wave.start / trial / boss` | 웨이브 시작 / `{wave}`웨이브 심판 · 표식 셋 중 둘을 마지막 굽이 전에 막아요 / `{boss}` 등장 |
| `hero.log / rally` | 통나무 굴리기 / 응원 나팔 |
| `act.inner / outer` | 안으로 접어요 · 옛 초소 앞을 다시 지나가요 / 바깥으로 펴요 · 새 터가 늘어요 |
| `result.lost / retry / victory / endless` | 곳간이 비었어요 / 이 웨이브 다시 하기 / 곳간을 지켰어요 / 끝없는 겨울 숲 |
| `error.insufficientAcorns / nudgeUsed / stale / occupied` | 주머니 도토리가 모자라요 / 이번 웨이브의 톡을 썼어요 / 자리가 바뀌었어요. 다시 골라요 / 이미 초소가 있어요 |

나머지 거절 코드에도 원인과 다시 취할 수 있는 행동을 짧은 한국어로 매핑한다. 화면·ARIA·토스트·도감·공유 결과의 금칙어는 **`슬롯`, `잭팟`, `베팅`, `도박`, `대박`, `룰렛`**이다. 동전·숫자 7 심볼·체리·종·네온을 장식에 쓰지 않는다. 정상적인 웨이브·별 숫자는 그대로 표시한다. 내부 파일명과 레거시 `bell` 모델 키는 화면에 노출하지 않는다.

`createAudio()`의 `unlock/handle/update/setSettings/ui/hush`를 유지하고, `audio/index.js` 안에서 기존 `synth.effect(...,s => …)`의 `tone/noise` 컨텍스트로 `createSlotSfx(s)`를 호출한다. 상위 `createAudio()` 반환 객체를 `tone/noise` 인자로 넘기지 않는다.

- 물레 `sound`에는 게이트를 거친 `reelStart`, `reelStop(i)`, `nudge`를 전달한다. 잡힌 릴은 정지음이 없다. 각 판의 최종 표시 때 `line(n)`, `near()`, `big(level)` 중 하나만 호출한다. `n`은 완성 줄 수다. 제공 기계의 `highlight/celebrate`가 셀 수로 `line`을 부르거나 인자 없이 `big`을 부를 수 있으므로 이 두 메서드와 `near`는 기계에 전달하는 프록시에서 비워 두고, UI 어댑터가 `evaluation`으로 한 번 발음한다. `celebration=2,3`은 `big(level)`, 한 줄은 `line(1)`, 0줄이며 `nearCells`가 있을 때는 `near()`다.
- `holdChanged → hold(on)`, `towerPlaced → place()`, `towerMerged/seedsFed → merge()`, `starChosen → evolve(stage)`, `pathExtended → pathGrow()`, `judgementAnnounced → judgement()`, `barnLeaked → leak()`다. `stage`는 원시 무한 별 수를 변환하지 않고 유한 외형 단계 1~9를 넘긴다. 같은 판 결과·같은 배치·같은 누수를 기계와 사건 라우터 양쪽에서 중복 재생하지 않는다.
- 준비·막 선택은 `calm`, 일반 전투 `wave`, 살아 있는 보스 `boss`, 승리 `finale`다. `music` 10 voices, SFX 17, 거울 지속음 1의 예산을 유지한다. 큰 축하와 심판 첫 소리에서만 해당 큐의 `duck`을 한 번 호출한다. 첫 사용자 제스처에서 오디오를 열고, 탭 숨김·세대 변경은 예약음을 비운다. 복원 때 지난 정지음·축하음을 몰아서 재생하지 않는다.

## 11. 다섯 작업자의 소유권과 통합 순서

파일 하나에는 작성자 한 명만 둔다. 아래 인터페이스가 달라져야 하면 먼저 생산자와 소비자가 같은 입력·예상 출력을 계약 담당에게 전달한다. 구현 중 편의를 위해 기존 파일에 두 번째 규칙을 넣지 않는다.

| 작업자 | 단독 편집 범위 | 인계 인터페이스 |
|---|---|---|
| 1 · 전장·전투 | `src/core/{board,battle,combat,enemies}.js` | `createPath(pathDef)`, `extendPath(path,shape) → pathExtended.payload`, `samplePath`, `coverageIntervals`, `deriveStats(tower,observation,rules)`, `validateSkill(s,type,payload) → reason|null`, `applySkill(s,type,payload,ctx)`, `tickBattle(s,ctx)`. 출현·이동·공격·죽음·누수 순서를 소유한다. |
| 2 · 런·물레·성장 | `src/core/{index,run,rng,machine,growth,checkpoint}.js`, `tools/renewal-replay.mjs` | §2 façade, RNG, 지급·지갑·별·단계·봉투를 소유한다. 전장 호출에 `ctx={rules,nextId,uniformCombat,emit,onKilled,onLeak,onTrialMark}`를 주입한다. |
| 3 · 콘텐츠 | `src/content/**`, `tools/validate-renewal.mjs` | `RULESET={id,familyOrder,families,enemies,tiers,storyWaves,endless,path,machine,combat,stars,text}`, `CONTENT_HASH`, `FAMILY_ORDER`. 단위 변환된 기본값, 편성·특성·문구 및 검증기를 제공한다. |
| 4 · 전장 표현 | `src/view/**`, `src/art/**`, 필요 시 `src/artgallery.js`, `art.html` | §10 `createView`, 피킹·투영, 전장 표시·사거리·유한 모델 키. 논리 상태에 대한 쓰기 권한이 없다. |
| 5 · UI·오디오·조립 | `src/main.js`, `src/game/run-save.js`, `src/ui/**`, `src/audio/**`, `src/style.css`, 필요 시 `index.html` | §10 UI와 소리, §9 영속 저장, 입력·일시정지·조립. 선행 납품 중인 `ui/slot/**`, `audio/slot-sfx.js`는 제공자 완료본을 받아 어댑터로 통합한다. 인계 전 같은 파일을 병행 편집하지 않는다. |

`ctx.nextId()`는 하나의 ID를 발급하고, `uniformCombat(n)`은 combat 스트림만 쓴다. `emit(type,payload)`는 현재 트랜잭션 배치에 추가한다. `onKilled(enemy,sourceId)`가 처치 지갑·실적과 `enemyKilled`를, `onLeak(enemy)`가 곳간·실적과 `barnLeaked`를 단독 처리한다. `onTrialMark(enemy,"stopped"|"missed")`는 표식을 한 번만 확정한다. 전투 작업자는 해당 경계에서 콜백을 호출한 뒤 개체를 제거하며 같은 보상·사건을 직접 발행하지 않는다. `tickBattle` 반환은 `{lost:boolean,clearable:boolean}`이고 최종 단계 전이·정산은 런 작업자 소유다.

**Stub first.** 각 작성자는 자기 파일의 named export, 정상 자료형, 빈 배열·빈 관측·무음 처리부터 올린다. 작업자 3은 초기 세 띠와 W1 자료, 1은 실제 시작 길과 빈 전투 tick, 2는 W1 `prep` 관측과 명령 봉투, 4는 투영 가능한 빈 전장, 5는 실제 물레에 고정 보드를 연결한 셸을 첫 인계물로 낸다. 임시 구현은 자기 모듈 안에만 둔다. 동작 미구현을 성공 응답으로 위장하지 않는다. 최종 병합에서는 정상 경로의 stub이 없어야 한다.

병합 순서는 **계약·서명 stub → 3 콘텐츠 → 1 전장·전투 → 2 런·물레·성장 → 4 전장 표현 → 5 UI·저장·main**이다. 첫 연결 장면은 실제 명령으로 새총 카드 획득 → 빈 터 배치 → 굴에서 출현 → 첫 사격이다. 다음 연결 장면은 W10의 심판과 보스 동시 종료 → 안쪽 길 개방 → 물레 손질 → W11에서 같은 옛 초소의 재사격이다.

## 12. 빠른 인수 검사

1. 변경한 `.js/.mjs`마다 `node --check <file>`을 실행한다. `node tools/validate-renewal.mjs`는 8계열·갈래/특성 참조, 단위와 유한 수, 30개 웨이브 번호·종·보스 순서, W−2 예고, 금칙어, 두 연장 선택의 단일 연결·끝점 둘·접두부·터 비중복을 확인한다. 문자열 검사는 사용자에게 출력하는 자료를 대상으로 한다.
2. 같은 검증기에서 §8의 네 스트림 벡터, 초기 1,728판 히스토그램, seed 1의 열·peek·톡 전후, 교차 줄 중복 셀, 아홉 칸 동일 8장, 동시 모임 보장, 잡기 총액과 거절 전후 cursor 동일성을 확인한다. `choosePath(inner)` 뒤 `(6,-3)` 새총의 사격 구간과 옛 거리 좌표를 검사한다.
3. `node tools/renewal-replay.mjs --seed 1 --through 10`은 **실제 `createSim`과 정상 명령**으로 W1 준비부터 W10 정산까지 두 번 실행한다. 고정 정책은 적법 행동을 고정 순서로 선택하고, 명령의 `(pulse,seq)`를 기록한다. 두 번째 실행은 같은 명령 기록을 재생한다. 매 웨이브 종료의 정규 상태·게임 사건을 Node `SHA-256`으로 비교한다. 두 실행 모두 `cleared===10`, `phase==="actPath"`, W5·10 심판 정산 각 1회여야 통과다. 조기 패배 두 번의 같은 해시는 통과가 아니다. 첫 불일치에는 웨이브·펄스·seq·필드 경로를 출력한다.
4. 같은 짧은 재생 중 열린 판과 전투 중간 봉투를 각각 한 번 복원해 다음 판·최종 해시를 확인한다. 별도 작은 fixture로 마지막 탄과 누수의 동시 tick, 패배 후 같은 웨이브 재도전, 동일 `actionId` 재전송을 검사한다. 마지막으로 `npm run build`가 기존 Vite 설정으로 실행되고 `dist/index.html`에 게임 JS/CSS가 인라인되는지 확인한다.

이 계약의 난수·물레 예시는 계산 기준값이다. 구현 후의 완주·저장 복원·빌드·실기 성능은 위 검사와 오너 플레이테스트에서 확인한다. 장시간 밸런스 스윕은 인수 절차에 포함하지 않는다.