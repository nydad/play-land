# 남은 일

2026-12-20 03:10 UTC 기준. 브랜치 `claude/brave-johnson-majfk5`에 있는 판(4.1.0)을 기준으로 적었다. 끝낸 일은 지운다.

## 내보내기

- [ ] main 푸시와 GitHub Pages 배포. 아직 브랜치에만 있다. 허브는 세 게임(도토리 수비대 2, 참치랜드, 귀문타자)으로 맞춰 두었고 허브 검사(site 85, app)는 통과했다. 순서는 아래와 같다.
  1. `hub/scripts/deploy-pages.sh --dry-run --web-only 4.1.0 "<요약>"`
  2. 같은 명령에서 `--dry-run`을 빼고 실행
  3. `git push origin HEAD:main`
  4. 라이브 확인: 허브 카드 세 장, 귀문타자 첫 방
- [ ] 안드로이드 APK에는 귀문타자가 없다. 관리자 PC에서 서명해 다시 빌드해야 들어간다.
- [ ] Firebase 허브는 로그인한 PC에서 따로 올린다.
- [ ] `hub/scripts/deploy-pages.sh`가 `npm run site`를 빌드 잠금 없이 돌린다. 빌드가 겹칠 때만 문제가 된다.
- [ ] 허브의 `og:site_name`은 "PLAY LAND"인데 페이지는 "play land"라고 쓴다.

## 검사

- [ ] 마지막 빌드에서 `npm run check`(solo, release-input, journey), `tests/physics.mjs`, `tests/spacing.mjs`. 단위 테스트 129개와 빌드는 통과했다.
- [ ] 실제 폰에서 터치 플레이와 소리를 귀로 확인. 지금까지는 헤드리스 브라우저와 파형 테스트로만 확인했다.

## 밸런스

중간 보스 고유 기술이 들어간 지금 판을 60시드, GATE 0으로 쟀다(판당 CONTINUE, novice / average / expert, ±는 표준오차). BALANCE.md의 표는 그 전(설정 c)에 쟀다.

| 슬러거 | novice    | average   | expert    | expert 1CC |
| ------ | --------- | --------- | --------- | ---------- |
| 단비   | 5.23±0.40 | 2.85±0.26 | 1.83±0.20 | 15/60      |
| 태진   | 4.93±0.41 | 2.70±0.25 | 1.82±0.21 | 15/60      |

- [ ] novice가 목표(4±0.5)보다 1쯤 어렵다. 설정 c에서는 4.45와 4.17이었으니 중간 보스 고유 기술 몫이다. 새 기술을 붙인 에이전트도 novice STAGE 4의 방당 죽음이 0.92에서 1.54로 는 것을 쟀다. 백랑이 공중에 떠 있어 맞지 않는 시간 때문으로 보이나 확인하지 않았다.
- [ ] 태진 novice 시드 20이 STAGE 6 보스 방에서 240초 안에 못 깼다(9번 죽음). 막힌 것이 아니라 봇이 못 이긴 경우지만 목표는 0건이다.
- [ ] expert 1CC가 25%로 상한 20%를 넘는다(설정 c에서는 33%, 28%). LIFE·EXTEND·REBIRTH 구조를 바꿔야 잡힌다. 숫자만으로는 expert 평균 목표와 함께 맞출 수 없었다(BALANCE.md "지금: 마지막 조정").
- [ ] average(2.8±0.4)는 맞고 expert(1.5~1.8)는 위쪽 끝이다.
- [ ] 다시 불러오기가 방 하나를 공짜로 다시 하게 해 준다(M4).

## 화면과 손맛

- [ ] 방을 깬 순간 PERFECT, RANK, SWEET SPOT, HOME RUN!, 피해 숫자가 한 프레임에 쌓이고 배너가 슬러거 머리를 덮는다. 큰 글자가 살아 있는 동안 CLEAR 배너를 미루는 방법이 있다(`src/view/hud.js`).
- [ ] GO 표지가 슬러거 머리를 가린다(`src/view/world.js` `drawGo`). 머리가 표지 아래에 오면 표지를 위로 올리고, 위쪽 줄처럼 올릴 자리가 없으면 슬러거가 지나갈 때까지 숨긴다.
- [ ] 근접전에서 적끼리 겹치는 문제는 그대로다. 시도한 패치는 STAGE 6 겹침을 10.2%에서 10.6%로 오히려 늘려서 넣지 않았다.
- [ ] 보상 점수 `+10,000`이 화면 오른쪽 끝에 떠서 MID BOSS 글자와 멀다. `src/sim/bounty.js`의 두 `w.pop`에 점수를 같이 쓰는 편이 깔끔하다.
- [ ] 중간 보스: 사슬이 그냥 흰 선으로 그려진다. 백랑은 공중에서 그림자도 몸도 없고 붉은 원만 보인다. CHAIN LASH는 JUST DODGE로 OPENING이 나지 않는다(SHIELD WALL은 난다).
- [ ] 밤 시계가 10초쯤에 1분씩 가다가 CLEAR에서 2~3분 건너뛴다. 보스 방은 4분밖에 움직이지 않는다.
- [ ] 엔딩 크레딧: GATE가 열리지 않은 판은 마지막 얼굴 아래에 빈 그늘이 40px쯤 남는다.
- [ ] CONTINUE?: 판(x 128~352) 밖에 선 오락기의 글씨는 어둡게만 가려진다. 완전히 지우려면 `drawWorld`가 그 글씨를 건너뛰어야 한다.
- [ ] 첫 판 안내: 첫 풀 CHARGE가 대개 HOME RUN으로 끝나서 가운데 안내 두 개는 거의 보이지 않는다. `RELEASE!  SWEET SPOT`이 판정 시간(0.16초)이 지나도 남는다. 다시 불러오면 처음부터 다시 나온다.
- [ ] PROLOGUE: Enter가 확인과 멈춤을 겸해서 한 번 누르면 이야기를 통째로 건너뛴다. 터치에는 건너뛰기가 없다.
- [ ] REST: HP가 가득하고 부적이 모두 LV 4면 이 칸에서 할 일이 없다.
- [ ] RECORDS와 데모 화면의 HI-SCORE는 태진이 잠겨 있어도 TAEJIN이라고 쓴다(`src/view/ui.js` `hiChar`). SELECT와 HOW TO PLAY는 `?`로 쓴다.
- [ ] HOW TO PLAY 2쪽이 열 줄이라 빽빽하고, ITEM 줄이 둘이다.

## 터치

- [ ] 터치에서는 메뉴 줄이 손가락에 비해 작다(`src/view/ui.js`).
- [ ] 타이틀의 TAP TO START는 `matchMedia`를 본다. 다른 화면처럼 `game.touchMode`를 보게 맞춘다(`src/scenes/title.js`).
- [ ] HOW TO PLAY의 PAUSE 줄은 터치에서도 키 이름을 쓴다.

## 그림

- [ ] 태진 홈런 정지 그림(story_homer)의 주먹을 다시 그린다.
- [ ] 포스터 호랑이의 입이 1x에서는 읽히지만 스티커처럼 붙어 보인다.
- [ ] PACK LEADER의 HUD 얼굴이 가장 약하다.
- [ ] 뒤쪽 줄에 선 OKSAJANG은 머리가 HUD에 닿는다.

## 주인이 정할 것

- [ ] 크레딧의 `GENERATED ART · PIXEL EDIT` 줄을 그대로 둘지.
- [ ] BAT 부적 이름: 지금은 모두 '배트'(불꽃 배트, 번개 배트)다. '불방망이'처럼 '방망이'로 통일하는 쪽도 있다.
