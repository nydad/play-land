# 육아 1회차

[웹에서 시작하기](https://nydad.github.io/play-land/yuga/) · [장면 골라 보기](https://nydad.github.io/play-land/yuga/scenes.html) · [게임 목록](https://nydad.github.io/play-land/)

맞벌이 두 사람이 아이를 키운다. 퇴근이 늦은 날은 누가 데리러 갈까? 밤새 아이를 안고 있던 사람은 언제 잘까? 일정을 짜고 손을 빌리다 보면 첫걸음도, 손을 놓고 등교하는 날도 찾아온다. 첫 등교 때 끝내거나 만 8세 9개월까지 이어갈 수 있다.

## 플레이

* 새로 시작할 때는 부모와 아이, 두 사람의 근무 형태와 돌봄 환경, 2026년 중 생일을 고른다. 가족 번호가 같으면 아이의 기질도 같다. 앞서 겪은 사건과 선택에 따라 같은 집에도 다른 일이 생긴다.
* 36개 장면 선택판은 일곱 가정의 실제 플레이를 저장한 지점에서 시작한다. ‘맞벌이’의 첫 장면에서 팀에 남겨 둔 인계표를 쓰면, 일을 맡아 준 선배가 다음 날 연락해 온다.
* 본편과 장면 선택판에는 각각 자동 저장 한 곳과 수동 저장 세 곳이 있다. 저장함에서 파일을 받아 두면 기기나 브라우저가 바뀌어도 불러올 수 있다. 게임 속 이름과 선택 내역이 들어 있으니 실명을 쓸 필요는 없다. 입력 중인 계획이나 아직 정하지 않은 답은 저장되지 않는다.
* 컴퓨터에서는 숫자 1~5로 답을 고르고 Esc로 메뉴, S로 저장함을 연다. 게임에서 보여 주는 검진·접종과 공공 서비스는 상황을 이해하기 위한 예시다. 날짜와 신청 요건은 의료진과 담당 기관에 확인한다.

## 빌드

Node.js 18.18 이상으로 `yuga/`에서 실행한다. 외부 패키지는 필요 없다.

```sh
npm run all
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

`http://127.0.0.1:8080/`에서 본편을 연다. `scenes.html`은 장면 선택판, `art.html`은 사진관, `cases.html`은 이야기와 선택지를 검색하는 자료다. 단독판은 파일 하나씩 내려받아 실행할 수 있다. 저장 파일은 v3 형식이다.

웹 배포용 빌드는 저장소 루트에서 `node hub/build.mjs`로 만든다. 다른 게임과 공용 서비스 워커에 관한 절차는 [루트 설명서](../README.md)에 있다. `PLAY_LAND_SITE=1`로 호출되는 `web.mjs`가 원고를 다시 빌드한다. `site-dist/yuga/`에는 본편과 장면 선택판, 공통 코드와 그림만 넣는다. 웹과 안드로이드의 포함 게임이 다르다.

## 원고와 규칙

| 고칠 내용 | 파일 |
| --- | --- |
| 사건과 후속 장면 | `src/data/stories.json`, `src/content/*.story`, `choices.txt` |
| 배경 조건과 일상 | `src/content/cases.txt`, `marks.txt`, `walk.txt`, `ways.txt` |
| 조사 자료와 출처 | `src/data/`의 월령·기관·건강 자료, `refs.json` |
| 달력과 저녁 계획 | `src/game/base.js`, `balance.js`, `week.js`, `plans.js` |
| 사건과 선택 | `deck.js`, `choice.js`, `flow.js`, `parents.js`, `arc.js` |
| 등하원·놀이·결말 | `shift.js`, `moments.js`, `exhibition.js`, `finale.js` |
| 화면과 저장함 | `src/game/index.html`에서 참조하는 스크립트와 CSS, `app.js` |
| 그림·글꼴 | `src/game/art/`, `artlist.js`, `fonts/`, `licenses.js` |
| 장면 선택판 | `src/reel/`, `src/tools/reel.cjs` |

`.story`에서 @로 시작하는 줄이 사건 ID, 분류, 월령, 장소, 화자, 조건을 정한다. 그 아래에는 제목과 본문, 선택지마다 행동과 효과, 결과 대사, 나중에 돌아올 말을 적는다. `npm run content`로 다시 만드는 `src/game/data.js`, `src/data/cases.json`, `episodes.json`, `catalog.json`은 직접 편집하지 않는다.

그림은 이 게임에 맞춰 생성한 뒤 표정과 동작을 나누어 정리했다. 게임에서 쓰는 글꼴의 사용권은 `src/game/fonts/`에 있다.

## 검사

- `npm test`에서 원고, 기본 진행, 저장과 복원을 검사한다.
- `npm run check:calendar`는 생일 365개에 따른 달력을 확인한다.
- `npm run check:coverage`는 선택지마다 실제로 열리는 경로를 찾고 끝까지 실행한다.
- `npm run check:comparison`은 다음 회차에 다시 나오는 장면 수와 선택 한 번을 바꾼 영향을 비교한다. 결과는 `qa/`에 저장한다.
- `python3 tests/website.py ../site-dist`는 실제 사이트 빌드를 대상으로 처음부터 시작, 저장·이어하기, 인터넷을 끊은 상태의 장면 전환과 엔딩을 검사한다. Python Playwright와 `/usr/bin/chromium`을 쓴다.
