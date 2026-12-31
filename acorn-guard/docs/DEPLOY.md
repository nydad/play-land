# 도토리 수비대: 배포

게임은 정적 파일뿐이다. 서버 코드도 데이터베이스도 없다. 빌드 결과를 정적 호스팅에 올리면 된다.

빌드 결과(`npm run build` → `dist/`):

- `index.html`과 `assets/`를 함께 배포한다. 제목 화면, 3D 화면, 연습 봇의 코드와 그림·글꼴 파일은 내용에 따라 이름이 바뀐다.
- `public/`에서 그대로 복사된 파일: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `logo.webp`(시작 화면 간판), `og.jpg`(링크 미리보기 그림), `jua.woff2`(글꼴)와 `Jua-OFL.txt`, `sw.js`(오프라인용 서비스 워커).

모든 경로는 상대 경로다(`base: './'`). 도메인 맨 위에도, 하위 경로에도 그대로 올라간다. 글꼴까지 함께 들어 있어 게임이 바깥으로 보내는 요청이 없다.

## Firebase Hosting(단독 게임)

- 주소: <https://acorn-defense.web.app/>
- 프로젝트 `nydad-labs`, 사이트 `acorn-defense`. `.firebaserc`의 호스팅 대상 `acorn-defense`가 이 사이트를 가리킨다. 참치랜드와 같은 프로젝트의 다른 사이트다.
- 옛 주소 <https://acorn-guard.web.app/>(사이트 `acorn-guard`, 대상 `acorn-guard-redirect`)는 모든 경로를 새 주소로 영구 이동(301)시킨다. `firebase.json`의 두 번째 호스팅 설정이고, 공개 폴더는 안내 한 장짜리 `hosting-redirect/`다. 주소 뒤 `#r=` 기록 링크는 브라우저가 이동 뒤에도 그대로 붙인다.
- **호스팅만 쓴다.** 정식 배포에는 `--only hosting:acorn-defense`(옛 주소까지 함께 올릴 때는 `--only hosting:acorn-defense,hosting:acorn-guard-redirect`), 미리 보기 채널에는 `--only acorn-defense`를 쓴다. 프로젝트는 모두 `nydad-labs`다.
- `firebase.json`이 정하는 것:
  - 게임 설정: `public: dist`.
  - 문서는 `Cache-Control: no-cache`, 그림·매니페스트·글꼴은 하루 캐시.
  - 보안 헤더: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라·마이크·위치 끔), `Content-Security-Policy`.
  - CSP는 자기 출처만 연다(바깥 출처 없음). `assets/`의 파일에는 1년 캐시가 적용된다.
- 같은 CSP가 `index.html`의 `<meta http-equiv="Content-Security-Policy">`에도 있다. 헤더 쪽에만 `frame-ancestors 'self'`가 더 붙는다. 둘 중 하나를 고치면 다른 것도 같이 고친다.
- 링크 미리보기 태그(`og:url`, `og:image`, `twitter:image`)는 `index.html`에 이 주소의 절대 경로로 적혀 있다. 주소를 바꾸면 같이 고친다.

### 순서

검사를 통과한 바로 그 빌드를 올린다.

```bash
npm test                      # 규칙·자료 검사
npm run build                 # dist/
node tests/smoke.mjs          # 브라우저 연기 검사(빌드본)
firebase deploy --only hosting:acorn-defense --project nydad-labs
```

`npm run deploy`는 빌드와 배포를 한 번에 한다(검사는 따로 먼저 돌린다). 올린 뒤에는 주소를 열어 시작 화면이 뜨는지, 콘솔 에러가 없는지 본다.

### 미리 보기 채널

검사를 마친 `dist/`를 `playtest` 채널에 올린다. 명령이 출력한 주소로 접속할 수 있고, 미리 보기는 7일 뒤 만료된다.

```bash
firebase hosting:channel:deploy playtest --only acorn-defense --project nydad-labs --expires 7d
```

## 다른 정적 호스팅

`dist/`를 통째로 올린다. GitHub Pages라면 저장소 하위 경로에서도 그대로 돈다. `file://`로 직접 열면 브라우저에 따라 모듈·저장이 막힐 수 있으니 `npm run preview`나 정적 서버로 연다.

## 웹에서 앱으로 설치(권장)

폰 브라우저로 게임 주소를 열고 메뉴의 '앱 설치'(크롬·삼성 인터넷) 또는 '홈 화면에 추가'(사파리)를 누르면 홈 화면 아이콘으로 깔린다. 따로 받을 파일도, '출처를 알 수 없는 앱' 허용도 없다. 새로 배포하면 다음에 켤 때 새 판이 열린다.

- GitHub Pages(<https://nydad.github.io/play-land/>)에서는 허브와 두 게임이 'play land' 앱 하나로 깔린다. 서비스 워커도 사이트 것 하나다. 아래 'play land 사이트'를 본다.
- 따로 하는 빌드(Firebase, 이 폴더의 `npm run build`)는 이 게임만 '도토리 수비대'로 깔린다. 주소창 없이 전체 화면으로 열린다(`manifest.webmanifest`의 `display: fullscreen`).
- 오프라인(따로 하는 빌드): Vite가 `public/sw.js`에 해당 빌드의 전체 파일 목록을 넣는다. https에서만 등록하며 안드로이드 앱 안에서는 등록하지 않는다. 페이지는 인터넷을 먼저 시도하고, 꺼져 있거나 4초 안에 답이 없으면 마지막으로 받은 판을 연다. 설치가 끝나면 인터넷 없이도 3D 화면까지 열 수 있다.
- 캐시 이름은 파일 목록의 해시를 붙인 `acorn-guard-<hash>`다. 새 워커가 활성화되면 이전 빌드의 캐시를 지운다.
- 저장은 브라우저의 그 주소(`nydad.github.io`, `acorn-defense.web.app`)에 남는다. 브라우저에서 하던 판을 설치한 앱에서 이어 한다.

## play land 사이트(GitHub Pages)

3.0.0 배포 기준은 GitHub Pages·Firebase의 두 허브와 단독 Firebase의 게임 버전 일치다. 허브는 `hub/`에서 `npm run site`와 `npm test`를 거친 같은 `site-dist/` 전체를 각각 `gh-pages` 뿌리와 Firebase 프로젝트 `nydad-labs`의 `play-land` 사이트에 올린다. 단독 사이트 `acorn-defense`는 같은 커밋으로 만든 게임 전용 `dist/`를 받는다. [Pages](https://nydad.github.io/play-land/) · [Firebase 허브](https://play-land.web.app/) · [단독판](https://acorn-defense.web.app/)

공개 APK는 두 앱을 같은 기존 키로 서명해 먼저 gh-pages의 `apk/`에 올린다. 그 뒤 main의 `.github/release.env`와 공개 노트로 릴리스 워크플로를 실행한다. v3.1.0이 이 순서로 나갔다(소유자가 "모든게 마무리 되면 v3.1.0 스냅샷 찍으면돼"라고 정해 계획했던 v4.0.0 대신 v3.1.0이 공개판이다).

### 사이트용 빌드

- `hub/build.mjs`가 이 게임을 `PLAY_LAND_SITE=1`로 빌드한다(`vite build --outDir ../site-dist/acorn-guard`). `vite.config.js`가 이 값을 `__PLAY_LAND__`로 넘기고 `src/site.js`의 `PLAY_LAND`가 켜진다. 따로 하는 빌드(`npm run build`, Firebase, APK)에서는 꺼져 있고, 꺼진 쪽 코드는 빌드에서 빠진다.
- 켜지면 달라지는 것:
  - 서비스 워커: `./sw.js`를 등록하지 않고 허브의 `../sw.js`를 등록한다(https와 localhost에서만, 안드로이드 앱 안에서는 하지 않는다).
  - 제목 화면과 멈춤 메뉴 맨 아래에 `← play land` 단추가 생긴다. 누르면 '제목 화면'처럼 판을 마지막 저장 지점에 두고, 저장이 다 써지기를 기다렸다가(`createSaveStore().flush()`, 길어도 1.5초) 허브(`../`)로 간다. 허브에서 다시 들어오면 '이어 하기'로 잇는다.
  - 빌드 뒤에 `build.mjs`가 페이지의 매니페스트, 아이폰 아이콘과 이름을 허브의 것(`../manifest.webmanifest`, `../apple-touch-icon.png`, 'play land')으로 바꾼다. 게임 페이지에서 설치해도 'play land'가 깔린다.
- 참치랜드도 같은 값(`src/playland.js`)으로 사이트의 워커를 등록하고 메뉴와 시작 화면에 같은 단추를 단다.

### 사이트의 서비스 워커(`hub/sw.js`)

- 사이트 맨 위(범위 `./`)의 워커 하나가 허브와 두 게임을 맡는다. 캐시 이름은 `play-land-v1`이고, 활성화할 때 다른 `play-land-` 캐시를 지운다. 받을 목록의 파일이 모두 캐시에 있으면, 목록에서 빠진 이 사이트 파일(예전 `hub.css?v=…` 같은 것)도 지운다.
- 설치할 때 사이트 파일을 모두 받아 둔다(APK, 서비스 워커, 링크 미리보기 그림 `og.jpg`를 빼고 빌드가 용량을 출력한다). 허브만 한 번 열어도 두 게임이 인터넷 없이 열린다. 파일 하나가 404이거나 받다가 끊겨도 설치는 끝나고(그 파일의 옛 사본은 그대로 남는다), 빠진 파일은 다음에 페이지를 열 때(길어도 1분에 한 번) 다시 받는다.
- 받을 목록은 `build.mjs`가 `sw.js`에 적고, 첫 줄에 받는 파일 전체의 해시(`build …`)를 적는다. 파일이 하나라도 바뀌면(버전 숫자를 올리지 않은 게임 수정도) `sw.js`가 바뀌어 브라우저가 워커를 다시 설치하고 받아 둔 판을 모두 새로 받는다. 같은 소스로 다시 빌드하면 해시도 같다.
- 허브 페이지는 `hub.css`와 `hub.js`를 내용 해시를 붙인 주소(`hub.css?v=…`, 사이트 빌드만)로 부른다. 새 허브 페이지가 캐시나 브라우저(GitHub Pages는 10분)에 남은 옛 스크립트·스타일과 섞이지 않는다.
- 페이지는 인터넷을 먼저 보고, 끊겼거나 4초 안에 답이 없거나 서버가 오류(404, 5xx)를 주면 받아 둔 판을 연다(주소 뒤 `?…`는 보지 않고 페이지마다 한 벌). 나머지 같은 출처 파일은 캐시에서 주고 뒤에서 새로 받는다. `apk/`와 `sw.js`는 건드리지 않는다.
- 참치랜드가 Google Fonts에서 받는 글꼴은 받을 때 같은 캐시에 넣는다(스타일시트는 불투명 응답 그대로). 받아 둔 것 없이 끊기면 빈 스타일시트를 줘서 기본 글꼴로 돈다.
- 캐시 방식을 크게 바꾸면 이름의 숫자를 올린다(`play-land-v2`). 게임 코드와 그림은 이름을 그대로 둬도 새로 받는다.

### v2.0의 게임 전용 워커 물리기

v2.0은 `/play-land/acorn-guard/`에 자기 워커(`acorn-guard/sw.js`, 캐시 `acorn-guard-v2`)를 깔았다. 그 범위가 사이트 워커보다 좁아서 그대로 두면 게임 페이지를 계속 옛 워커가 맡는다. 그래서 사이트는 그 주소에 물리는 사본(`hub/acorn-guard-sw.js`)을 올린다.

- 브라우저가 옛 워커의 업데이트를 확인하면(게임 페이지를 열 때, 그리고 허브와 사이트용 게임 페이지가 일부러 확인시킬 때) 이 사본이 바로 활성화된다. `acorn-guard-`로 시작하는 캐시를 지우고, 자기 등록을 지우고, 옛 워커가 맡던 게임 페이지를 한 번 다시 연다. 다시 열린 페이지는 사이트 워커 아래로 들어온다.
- 다시 열기는 한 번뿐이다. 페이지를 가져가지(claim) 않으므로 옛 워커가 맡던 페이지만 다시 열고, 등록을 지운 뒤로는 어떤 페이지도 맡지 않는다. HTTP 캐시에 남은 옛 페이지가 이 사본을 다시 등록해도 그 페이지는 다시 열지 않고 사본이 스스로 다시 물러난다.
- `hub/tests/site.mjs`가 옛 워커를 흉내 낸 워커(캐시 `acorn-guard-v2`)를 깔아 둔 브라우저로 세 경우(게임으로 바로, HTTP 캐시에 남은 옛 페이지, 허브 먼저)를 본다.
- 단독 Firebase는 출처가 달라 허브의 워커 교체와 별도로 `public/sw.js`가 맡는다.

## Android 앱(APK)

같은 빌드(`dist/`)를 [Capacitor](https://capacitorjs.com/) 7로 감싼 안드로이드 앱이다. 게임 코드는 그대로이고, 앱 안의 웹뷰가 `https://localhost`에서 `dist/`를 연다(바깥으로 나가는 요청 없음). 저장은 웹과 같은 `localStorage`라서 앱 데이터에 남는다. 앱을 지우면 저장도 지워진다.

- 앱 ID `io.github.nydad.acornguard`, 이름 '도토리 수비대', 버전은 `android/app/build.gradle`의 versionName·versionCode를 따른다. 최소 Android 6.0(API 23), 대상 API 35.
- 받기: <https://nydad.github.io/play-land/apk/acorn-guard.apk>. 폰에서 받아 열고 '출처를 알 수 없는 앱 설치'를 한 번 허용하면 깔린다(스토어 앱이 아니다). 허브의 설치 칸은 웹 설치와 허브용 APK(`apk/play-land.apk`)를 안내한다.
- 앱에서 달라지는 것(`android/app/src/main/java/.../MainActivity.java`): 상태 줄과 내비게이션 줄을 숨긴다(가장자리를 밀면 잠깐 나온다). 게임 중에는 화면이 꺼지지 않는다. 뒤로 가기 버튼은 게임의 Esc와 같다(멈춤 메뉴를 열고 닫는다). 1.5초 안에 두 번 누르면 나간다. 기록 공유 링크는 `https://localhost` 대신 공개 주소를 쓴다(`src/ui/share.js`의 `shareBase`).
- 아이콘과 시작 그림은 `public/icon-512.png`, `public/logo.webp`로 `python3 tools/android-assets.py`가 만든다.

### 빌드

필요한 것: JDK 21, Android SDK(플랫폼 35, 빌드 도구 35.0.0). `android/local.properties`에 `sdk.dir=…`를 적거나 `ANDROID_HOME`을 둔다.

```bash
npm test
node tests/smoke.mjs
npm run apk                   # vite build → cap sync android → gradlew assembleRelease
```

결과는 `android/app/build/outputs/apk/release/app-release.apk`다. 올릴 때는 `acorn-guard.apk`라는 이름으로 `hub/apk/`(또는 `PLAY_LAND_APK_DIR`)에 두고 사이트를 다시 만든다(`cd hub && npm run site`). APK는 git에 올리지 않는다. `cd hub && npm run apk -- --acorn-guard`는 play land 앱과 이 APK를 한 번에 만들고, 같은 키로 서명됐는지 확인한 뒤 `hub/apk/play-land.apk`, `hub/apk/acorn-guard.apk`로 둔다.

이 저장소를 받은 클라우드 상자(3.6.0·3.7.0·3.8.0을 여기서 만들었다)에서는 이렇게 한다.

- Android SDK가 `/opt/android-sdk`에 있다. APK를 만들 때 `ANDROID_HOME=/opt/android-sdk`를 준다(`cd hub && ANDROID_HOME=/opt/android-sdk npm run apk -- --acorn-guard`). `hub/scripts/deploy-pages.sh`도 `ANDROID_HOME`·`ANDROID_SDK_ROOT`가 없으면 `/opt/android-sdk`의 `aapt`로 두 APK의 versionName을 읽는다.
- 브라우저를 쓰는 검사와 도구(`node tests/smoke.mjs`, `tests/wallet-note.mjs`, 허브의 `npm test`, `tools/shot-game.mjs`, `tools/bench-player.mjs`)는 playwright가 받은 크로미움이 없으니 미리 깔린 것을 `AG_CHROMIUM=/opt/pw-browsers/chromium`으로 가리킨다.
- 코어 넷을 여러 일이 나눠 쓸 때는 `AG_WORKERS=2`로 `npm test`, `tools/freeze-check.mjs`, `tools/endless-econ.mjs`의 일꾼 수를 줄인다. 2부 도구(`tools/spring-boards.mjs`, `tools/stage-check.mjs`, `tools/strategy-probe.mjs`, `tools/fun-metrics.mjs`)도 같은 상한을 따른다(`fun-metrics.mjs`의 `runJobs`). 다른 일이 코어 셋을 쓰고 있으면 1로 둔다.
- GitHub Pages는 `hub/scripts/deploy-pages.sh <버전> "<요약>"`이 올린다(먼저 `--dry-run`). 두 APK가 2시간 안에 만들어졌고 versionName이 그 버전이어야 하며, rsync가 없으면 gh-pages 작업 트리를 비우고 `cp -a`로 옮긴다. 3.7.0은 `hub/scripts/deploy-pages.sh 3.7.0 "숲의 한 해 · 솔숲과 겨울숲"`, 그다음 main을 빨리 감아 올리면 `.github/release.env`의 `v3.7.0` 릴리스가 나간다. 3.8.0은 `hub/scripts/deploy-pages.sh 3.8.0 "봄숲 이야기 1막 · 눈 녹는 개울"`이고, 릴리스는 `v3.8.0`이다(play land 앱은 버전 코드 19). Firebase 두 곳은 로그인한 PC에서 올린다([남은 일](../TODO.md) §4).

### 서명 키

- 릴리스 서명은 `android/keystore.properties`(`storeFile`, `storePassword`, `keyAlias`, `keyPassword`)와 그 키 파일(`*.jks`)을 읽는다. 둘 다 git에 올리지 않는다(`android/.gitignore`).
- 파일이 없으면 디버그 키로 서명한다. 그래도 깔리지만, 서명이 다른 APK는 기존 앱 위에 덮어 깔 수 없다. 지우고 다시 깔면 저장이 사라진다. 다음 판도 덮어 깔리게 하려면 v2.0.0을 서명한 키(`acorn-guard-release.jks`, SHA-256 `775b0595…084e6c`)로 다시 서명한다.
- 같은 키가 play land 앱(`hub/android/`, 사이트의 `apk/play-land.apk`)도 서명한다. `hub/android/app/build.gradle`이 이 폴더의 `keystore.properties`를 그대로 읽고(`storeFile`은 그 파일이 있는 폴더 기준), 다른 곳에 둔 파일은 `KEYSTORE_PROPERTIES=<경로>`로 준다. 키와 설정 파일은 이 폴더에만 두고 `hub/`로 복사하지 않는다. 두 앱은 앱 ID가 달라 한 폰에 함께 깔리고, 저장도 따로다.
- 이 컨테이너에서 Maven Central(`repo.maven.apache.org`)이 429를 돌려줄 때는 `~/.gradle/init.d/`에 구글의 Maven Central 미러(`maven-central.storage-download.googleapis.com/maven2/`)로 바꾸는 초기화 스크립트를 두고 빌드했다. 저장소의 빌드 설정은 그대로다.

### play land 앱(허브 APK)

허브와 두 게임을 함께 담은 앱(앱 ID `io.github.nydad.playland`, 이름 'play land', `hub/android/`)이다. 이 게임은 사이트용 빌드(`PLAY_LAND_SITE=1`)가 들어가서 제목 화면과 멈춤 메뉴에 `← play land`가 있다. 만드는 법(`cd hub && npm run apk` → `hub/apk/play-land.apk`), 서명 확인, 앱용 웹 파일(`app-dist/`), 뒤로 가기 버튼, 검사(`npm run test:app`)는 저장소 맨 위 [README](../../README.md)의 '안드로이드 앱(play land APK)'에 있다.

## 5.0.0 웹 배포 (2026-12-31)

GitHub Pages만 올렸다(gh-pages 435b830e). APK와 Firebase는 4.0.0 그대로다. `main`의 허브에 이 가지의 `acorn-guard/`를 얹고 [hub-5.0.0.patch](hub-5.0.0.patch)를 적용한 뒤 `hub/scripts/deploy-pages.sh --acorn-guard <판> "<요약>"`으로 올린다. 다른 게임과 APK는 공개된 그대로 둔다. 허브 검사는 미리 깔린 브라우저를 쓰려면 `AG_CHROMIUM=/opt/pw-browsers/chromium`을 준다.
