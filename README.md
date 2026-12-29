# play land

[play land](https://nydad.github.io/play-land/)에서 게임을 골라 브라우저로 플레이할 수 있다. 웹 앱으로 설치하면 게임 파일을 모두 받은 뒤에 인터넷 없이도 세 게임을 연다. 안드로이드 APK에는 도토리 수비대와 참치랜드 두 편이 들어 있다.

- 도토리 수비대 v3.1.0. 두 허브와 단독판에서 같은 빌드를 제공한다(Firebase 두 곳은 로그인한 PC에서 따로 올린다). [GitHub Pages 허브](https://nydad.github.io/play-land/) · [Firebase 허브](https://play-land.web.app/) · [도토리 수비대 단독판](https://acorn-defense.web.app/)
- 안드로이드 APK: <https://nydad.github.io/play-land/apk/play-land.apk> (허브의 설치 칸에 링크가 있다)

| 게임 | 폴더 | 한 줄 | 플레이 |
| --- | --- | --- | --- |
| 참치랜드 (Tuna Land) | [tuna-land/](tuna-land/) | 참치를 잡아 손질하고 팔아서 작은 캠프를 참치랜드로 키우는 3D 아케이드 경영 게임 | <https://nydad.github.io/play-land/tuna-land/> · <https://tuna-land.web.app/> (Firebase) |
| 스노우 러시 (SNOW RUSH) | [snow-rush/](snow-rush/) | 다섯 AI 라이벌과 서울·파리·부산부터 히말라야까지 12개 코스를 달리는 대야 썰매 레이스 | [웹에서 플레이](https://nydad.github.io/play-land/snow-rush/) |
| 도토리 수비대 (Acorn Guard) | [acorn-guard/](acorn-guard/) | 가을 숲에서 도토리를 줍고 초소를 키우는 3D 타워 디펜스. 3.0.9부터 스무 스테이지·120웨이브다. 네 굴에서 합류하는 길을 지키고 마지막 대왕 곰을 막는다 | <https://nydad.github.io/play-land/acorn-guard/> · [안드로이드 APK(게임 하나)](https://nydad.github.io/play-land/apk/acorn-guard.apk) · <https://acorn-defense.web.app/> (Firebase) |

## 스노우 러시

[레이스 시작](https://nydad.github.io/play-land/snow-rush/) · [조작법과 개발 안내](snow-rush/README.md)

펭귄을 아래로 당겼다가 놓거나 스페이스 바를 길게 눌렀다 떼면 대야가 발사된다. 도시 코스에서는 골목에서 이륙해 지붕으로 뛰어오른다. 공중에서 원형 스틱을 기울여 옆 건물로 건너가거나 아래 골목의 가속 패드로 내려간다. 12개 코스의 주행로에서 고정 장애물을 없앴고, 라이벌과는 대야를 부딪히며 자리를 다툴 수 있다. 최고 기록 고스트와 겨루거나 코스 선택에서 매일 한국 시각 자정에 바뀌는 오늘의 레이스에 도전할 수 있다. 세 경기씩 달리는 도심·세계·모험·설산 컵은 다음 라운드부터 이어 할 수 있다. 일반 코스에서 별 60개를 모아 대야와 부스트 불빛을 꾸민다. 일일 기록은 브라우저에 따로 저장한다.

## 허브에서 제외한 게임

[고스트 슬러거](ghost-slugger/), [학부모 1회차](k-ipsi/), [육아 1회차](yuga/)의 소스와 기존 개별 주소는 유지한다. 세 게임 모두 허브 카드와 오프라인 설치 목록, 기본 사이트 빌드에서 제외한다.

### 육아 1회차

[본편](https://nydad.github.io/play-land/yuga/) · [장면 골라 보기](https://nydad.github.io/play-land/yuga/scenes.html) · [소스와 실행 방법](yuga/README.md)

맞벌이 부모가 갓 태어난 아이와 함께 첫 등굣날을 맞는다. 한 명이 먼저 퇴근할지, 동료에게 부탁할지, 어떤 약속을 미룰지 고른다. 입학 후엔 여덟 살까지 이어서 놀 수 있다.

### 학부모 1회차

처음 이름은 K-입시였다. 폴더와 웹 주소는 그대로 `k-ipsi`다.

[실행과 조작](k-ipsi/README.md) · [1.0.1 리뷰와 2.0의 방향](k-ipsi/docs/review.md) · 이미지 제작 요청서 [첫 번째](k-ipsi/docs/art-brief.md)·[두 번째](k-ipsi/docs/art-brief-2.md)·[세 번째](k-ipsi/docs/art-brief-3.md)·[네 번째](k-ipsi/docs/art-brief-4.md) · [모바일 게임과 견준 리뷰](k-ipsi/docs/mobile.md) · [사건 모음](k-ipsi/docs/stories/README.md)

초5 봄부터 고3, 선택하면 재수까지 이어지는 한국 가족 육성 게임이다. 1.0 때 쓴 기획서와 조사 자료, 검증 기록은 [k-ipsi/README.md](k-ipsi/README.md)의 끝에 모아 두었다.

## 기존 게임 개발

게임 하나를 띄우고 고치는 법은 각 폴더의 README에 있다. 게임마다 빌드·검사·배포(Firebase, APK)는 그 폴더 안에서 따로 한다. 참치랜드라면(도토리 수비대는 `cd acorn-guard`):

```bash
cd tuna-land
npm ci
npm run dev
```

## 사이트(play land) 만들기

[hub/](hub/)에서 참치랜드, 스노우 러시, 도토리 수비대 2와 공용 서비스 워커, 매니페스트를 `site-dist/`에 모은다.

```bash
(cd tuna-land && npm ci) && (cd snow-rush && npm ci) && (cd acorn-guard && npm ci)   # 게임 패키지(한 번)
cd hub
npm run site                                # 세 게임을 사이트용으로 빌드하고 ../site-dist/를 만든다
npm ci && npx playwright install chromium   # 검사용 Playwright(한 번)
npm test                                    # site-dist/를 /play-land/ 아래로 띄워 브라우저로 검사(포트 5303)
```

`site-dist/`(git에 올리지 않는다):

| 경로 | 무엇 |
| --- | --- |
| `index.html`, `hub.css`, `hub.js` | 허브: 게임 카드(간판, 이름, 한 줄, 버전, 플레이 단추)와 앱 설치 칸. 페이지는 `hub.css?v=…`, `hub.js?v=…`처럼 내용 해시를 붙여 부른다 |
| `manifest.webmanifest`, `icon.svg`, `icon-*.png`, `apple-touch-icon.png` | 'play land' 앱(`display: standalone`, 범위 `./`) |
| `sw.js` | 사이트의 서비스 워커 하나(캐시 `play-land-v1`). 첫 줄의 `build …`는 받아 두는 파일 전체의 해시다 |
| `acorn-guard/`, `tuna-land/` | 사이트용 게임 빌드(`PLAY_LAND_SITE=1`, Vite). 페이지가 허브의 매니페스트를 가리키고, 메뉴에 `← play land` 단추가 있다 |
| `snow-rush/` | 스노우 러시 사이트 빌드. `PLAY_LAND_SITE=1`로 해시가 붙은 스크립트와 스타일, 코스별 파일을 만들고 허브의 서비스 워커에 연결한다. |
| `acorn-guard/sw.js` | v2.0이 깔아 둔 게임 전용 서비스 워커를 물리는 사본(`hub/acorn-guard-sw.js`) |
| `apk/` | APK 파일(있을 때만) |
| `.nojekyll` | Jekyll 끄기 |

- 카드의 버전은 각 게임의 `package.json`에서 읽는다(`PLAY_LAND_KEEP`으로 라이브 판을 그대로 둔 게임은 그 판의 `sw.js` 첫 줄에서).
- 설치 칸은 폰에 맞는 방법만 보여 준다: 안드로이드는 APK 링크(크롬이 설치를 권하면 '앱 설치' 단추도), 아이폰·아이패드는 사파리의 '홈 화면에 추가', 컴퓨터는 둘 다. 설치한 앱으로 열면 방법 대신 '설치한 앱으로 열었어요'가 뜬다.
- 소스 브랜치에는 APK를 넣지 않는다. 공개용 두 파일은 `hub/apk/` 또는 `PLAY_LAND_APK_DIR`에서 사이트 빌드로 복사한다. gh-pages와 GitHub 릴리스에 같은 서명본을 올리는 순서는 [배포 절차](acorn-guard/docs/DEPLOY.md)의 "play land 사이트(GitHub Pages)"에 있다.
- `hub/scripts/deploy-pages.sh`로 배포한다. 기본 배포는 허브와 목록에 있는 세 게임, APK를 갱신하고 그 외 폴더는 그대로 둔다. 개별 배포는 선택한 게임과 허브 공용 파일만 교체한다. 배포 직전 목록의 순서와 오프라인 파일, 변경 경로를 검사한다.
- 기존 개별 주소의 게임은 전용 옵션(`--web-only`, `--k-ipsi`, `--yuga`)으로 지정할 때만 따로 빌드해 배포한다. 이 경우에도 허브의 세 카드와 오프라인 설치 대상은 그대로 유지한다.
- 스노우 러시와 허브만 올릴 때는 저장소 루트에서 `hub/scripts/deploy-pages.sh --dry-run --snow-rush 2.1.0 "변경 요약"`으로 먼저 확인한다. 게임 버전은 `snow-rush/package.json`에 맞춘다. `--dry-run`을 빼면 공개 중인 다른 게임과 APK를 유지한 채 GitHub Pages에 올린다.
- Firebase 허브(`play-land.web.app`)는 전처럼 로그인한 PC에서 따로 올린다: 저장소 뿌리에서 `firebase deploy --only hosting:play-land --project nydad-labs`(`firebase.json`이 `site-dist/`를 올리고 `apk/`는 Pages로 돌린다). Pages와 같은 판을 올리려면 배포가 끝난 뒤 `site-dist/`를 비우고 `git archive origin/gh-pages | tar -x -C site-dist`로 gh-pages의 파일을 풀어 올린다.
- 아이콘은 `hub/icon.svg`에서 `npm run icons`로 다시 그린다. 허브 스크린숏은 `npm run shots -- <폴더>`.

## 안드로이드 앱(play land APK)

허브와 두 게임(도토리 수비대, 참치랜드)을 [Capacitor](https://capacitorjs.com/) 7로 감싼 앱 하나다. 고스트 슬러거, 학부모 1회차, 육아 1회차, 스노우 러시는 웹 전용으로 `npm run app`에서 카드와 폴더를 모두 제외한다. 앱 ID `io.github.nydad.playland`, 이름 'play land', 최소 Android 6.0(API 23), 대상 API 35. 파일이 모두 폰 안에 있어 처음부터 인터넷 없이 돈다. 프로젝트는 [hub/android/](hub/android/)이고, 도토리 수비대 단독 APK(`acorn-guard/android/`)와 같은 방식으로 git에 올린다(빌드 결과, `local.properties`, 서명 키는 올리지 않는다).

```bash
(cd acorn-guard && npm ci) && (cd tuna-land && npm ci)   # 게임 패키지(한 번)
cd hub
npm ci                    # Capacitor 7.6.11, Playwright(한 번)
npm run apk               # 앱용 빌드(app-dist/) → cap sync android → gradlew assembleRelease → apk/play-land.apk
npm run site              # 사이트를 다시 만들면 apk/play-land.apk가 함께 올라가고 허브에 크기가 적힌다
npm run app && npm run test:app   # 앱용 빌드를 앱의 웹뷰처럼(https://localhost) 열어 브라우저로 검사
```

- 필요한 것: JDK 21, Android SDK(플랫폼 35, 빌드 도구 35). `ANDROID_HOME`을 두거나 `hub/android/local.properties`에 `sdk.dir=…`를 적는다.
- 서명: 도토리 수비대 APK와 **같은 릴리스 키**다. `hub/android/app/build.gradle`이 `acorn-guard/android/keystore.properties`(`hub/android`에서 `../../acorn-guard/android/keystore.properties`)를 읽고, 그 안의 `storeFile`은 이 파일이 있는 폴더 기준으로 찾는다. 다른 곳에 두었으면 `KEYSTORE_PROPERTIES=<keystore.properties 경로> npm run apk`. 키 파일을 `hub/`로 복사하지 않는다. 파일이 없으면 `npm run apk`는 빌드 전에 멈춘다(`gradlew`를 직접 부르면 디버그 키로 서명되고, 그 APK는 올리지 않는다).
- `npm run apk`는 끝에 `apksigner verify`로 서명을 확인하고(디버그 키나 서명 없는 APK는 복사하지 않는다) 인증서 SHA-256을 찍는다. `hub/apk/acorn-guard.apk`가 있으면 같은 키인지도 본다. 지금 키의 SHA-256은 `775b0595…084e6c`다.
- `npm run apk -- --acorn-guard`는 도토리 수비대 단독 APK도 만들어(`cd acorn-guard && npm run apk`) 같은 키인지 확인하고 `hub/apk/acorn-guard.apk`로 둔다.
- 파일 이름: `hub/apk/play-land.apk` → 사이트의 `apk/play-land.apk`, `hub/apk/acorn-guard.apk` → `apk/acorn-guard.apk`(단독 게임). 빌드 결과 원본은 `hub/android/app/build/outputs/apk/release/app-release.apk`다.
- 버전: `versionName`은 `hub/package.json`의 버전을 따른다. `versionCode`는 `hub/android/app/build.gradle`에서 올린다. 새 APK를 올릴 때마다 하나씩 올려야 깔린 앱 위에 덮어 깔린다.
- 아이콘과 시작 그림은 `hub/icon.svg`에서 `npm run android-assets`가 그린다(적응형 아이콘은 하늘·바다 뒷면과 앞면 그림 두 장, 시작 그림은 아이콘과 'play land' 글자). `npx cap add android`를 새로 했을 때도 이것을 돌린다.

앱에서 달라지는 것:

- 앱의 웹 파일(`app-dist/`, `npm run app`)은 사이트와 같되 `apk/`, 서비스 워커(`sw.js`), `.nojekyll`, 링크 미리보기 그림(`og.jpg`)이 없다. 앱 안의 서버가 확장자 없는 주소(`./acorn-guard/`)에 허브의 `index.html`을 주기 때문에, 허브의 카드는 `./acorn-guard/index.html`, `./tuna-land/index.html`을 가리킨다. 게임의 `← play land`는 `../`로 허브에 돌아온다.
- 설치 칸은 처음부터 숨긴다. 서비스 워커는 등록하지 않는다(허브와 두 게임이 `Capacitor.isNativePlatform()`을 보고, 그래도 등록하려 하면 앱에 `sw.js`가 없다).
- 뒤로 가기 버튼(`MainActivity.java`): 게임 안에서는 게임의 Esc와 같다(도토리 수비대는 멈춤 메뉴, 참치랜드는 메뉴). 1.5초 안에 한 번 더 누르면 게임의 `← play land` 단추를 눌러(저장하고) 허브로 간다. 허브에서는 1.5초 안에 두 번 누르면 나간다. 상태 줄과 내비게이션 줄을 숨기고, 화면이 꺼지지 않는다.
- 참치랜드의 '기록 자랑하기' 링크는 앱 주소(`https://localhost`) 대신 사이트 주소(`https://nydad.github.io/play-land/tuna-land/`)로 보낸다. 도토리 수비대는 원래 공개 주소를 쓴다.
- 저장은 앱 데이터의 `localStorage`에 남는다. 브라우저에서 하던 판, 도토리 수비대 단독 앱의 판과는 따로다. 앱을 지우면 저장도 지워진다.

## 오프라인과 저장

- 허브 또는 목록에 있는 게임에 접속하면 공용 서비스 워커가 세 게임에 필요한 파일을 받아 둔다. 최초 설치 용량은 빌드할 때 출력되는 `precache` 줄에서 확인할 수 있다. 그 뒤로는 인터넷 없이 어느 게임이든 열린다. 페이지는 인터넷을 먼저 보고(4초 안에 답이 없거나 서버가 오류를 주면 받아 둔 판), 나머지 파일은 받아 둔 것을 주고 뒤에서 새로 받는다. 받다가 빠진 파일이 있어도 설치는 끝나고, 빠진 파일은 다음에 열 때 받는다. 사이트 파일이 하나라도 바뀌면 다음 방문 때 받아 둔 판을 모두 새로 받는다.
- 참치랜드의 글꼴(Google Fonts)은 처음 받을 때 같이 받아 둔다. 받아 둔 것 없이 인터넷이 끊기면 기본 글꼴로 돈다.
- 저장은 게임마다 이 주소(`nydad.github.io`)의 브라우저 저장소에 남는다. Firebase 주소에서 하던 판과는 따로다. 허브로 돌아가도 도토리 수비대와 참치랜드의 진행 상황, 스노우 러시의 기록과 장비가 유지된다.
