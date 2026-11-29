# 도토리 수비대: 배포

게임은 정적 파일뿐이다. 서버 코드도 데이터베이스도 없다. 빌드 결과를 정적 호스팅에 올리면 된다.

빌드 결과(`npm run build` → `dist/`):

- `index.html`: 게임 전부(코드·스타일 인라인).
- `public/`에서 그대로 복사된 파일: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `logo.webp`(시작 화면 간판), `og.jpg`(링크 미리보기 그림), `jua.woff2`(글꼴)와 `Jua-OFL.txt`, `sw.js`(오프라인용 서비스 워커).

모든 경로는 상대 경로다(`base: './'`). 도메인 맨 위에도, 하위 경로에도 그대로 올라간다. 글꼴까지 함께 들어 있어 게임이 바깥으로 보내는 요청이 없다.

## Firebase Hosting(공식 주소)

- 주소: <https://acorn-defense.web.app/>
- 프로젝트 `nydad-labs`, 사이트 `acorn-defense`. `.firebaserc`의 호스팅 대상 `acorn-defense`가 이 사이트를 가리킨다. 참치랜드와 같은 프로젝트의 다른 사이트다.
- 옛 주소 <https://acorn-guard.web.app/>(사이트 `acorn-guard`, 대상 `acorn-guard-redirect`)는 모든 경로를 새 주소로 영구 이동(301)시킨다. `firebase.json`의 두 번째 호스팅 설정이고, 공개 폴더는 안내 한 장짜리 `hosting-redirect/`다. 주소 뒤 `#r=` 기록 링크는 브라우저가 이동 뒤에도 그대로 붙인다.
- **호스팅만 쓴다.** 정식 배포에는 `--only hosting:acorn-defense`(옛 주소까지 함께 올릴 때는 `--only hosting:acorn-defense,hosting:acorn-guard-redirect`), 미리 보기 채널에는 `--only acorn-defense`를 쓴다. 프로젝트는 모두 `nydad-labs`다.
- `firebase.json`이 정하는 것:
  - 게임 설정: `public: dist`.
  - 문서는 `Cache-Control: no-cache`, 그림·매니페스트·글꼴은 하루 캐시.
  - 보안 헤더: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라·마이크·위치 끔), `Content-Security-Policy`.
  - CSP는 자기 출처만 연다(바깥 출처 없음). 스크립트가 HTML에 인라인이라 `script-src`에 `'unsafe-inline'`이 들어간다.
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

폰 브라우저로 게임 주소를 열고 메뉴의 '앱 설치'(크롬·삼성 인터넷) 또는 '홈 화면에 추가'(사파리)를 누르면 홈 화면 아이콘으로 깔린다. 주소창 없이 전체 화면으로 열린다(`manifest.webmanifest`의 `display: fullscreen`). 따로 받을 파일도, '출처를 알 수 없는 앱' 허용도 없다. 새로 배포하면 다음에 켤 때 새 판이 열린다.

- 오프라인: `public/sw.js`(https에서만 등록, 안드로이드 앱 안에서는 등록하지 않는다). 페이지(게임 전부가 든 `index.html`)는 인터넷을 먼저 시도하고, 꺼져 있거나 4초 안에 답이 없으면 마지막으로 받은 판을 연다. 아이콘·간판·글꼴은 캐시에서 주고 뒤에서 새로 받는다. 한 번 켠 뒤로는 인터넷 없이도 시작한다.
- 캐시 이름은 `acorn-guard-v2`다. 아이콘·글꼴처럼 캐시에서 주는 파일을 크게 바꾸면 이름의 숫자를 올린다(옛 캐시는 지운다). 게임 코드는 매번 인터넷을 먼저 보므로 올리지 않아도 된다.
- 저장은 브라우저의 그 주소(`nydad.github.io`)에 남는다. 브라우저에서 하던 판을 설치한 앱에서 이어 한다.

## Android 앱(APK)

같은 빌드(`dist/`)를 [Capacitor](https://capacitorjs.com/) 7로 감싼 안드로이드 앱이다. 게임 코드는 그대로이고, 앱 안의 웹뷰가 `https://localhost`에서 `dist/`를 연다(바깥으로 나가는 요청 없음). 저장은 웹과 같은 `localStorage`라서 앱 데이터에 남는다. 앱을 지우면 저장도 지워진다.

- 앱 ID `io.github.nydad.acornguard`, 이름 '도토리 수비대', 버전 `2.0.0`(versionCode 20000). 최소 Android 6.0(API 23), 대상 API 35.
- 받기: <https://nydad.github.io/play-land/apk/acorn-guard.apk>. 게임 목록 첫 화면에 작은 링크가 있다(웹 설치가 먼저다). 폰에서 받아 열고 '출처를 알 수 없는 앱 설치'를 한 번 허용하면 깔린다(스토어 앱이 아니다).
- 앱에서 달라지는 것(`android/app/src/main/java/.../MainActivity.java`): 상태 줄과 내비게이션 줄을 숨긴다(가장자리를 밀면 잠깐 나온다). 게임 중에는 화면이 꺼지지 않는다. 뒤로 가기 버튼은 게임의 Esc와 같다(멈춤 메뉴를 열고 닫는다). 1.5초 안에 두 번 누르면 나간다. 기록 공유 링크는 `https://localhost` 대신 공개 주소를 쓴다(`src/ui/share.js`의 `shareBase`).
- 아이콘과 시작 그림은 `public/icon-512.png`, `public/logo.webp`로 `python3 tools/android-assets.py`가 만든다.

### 빌드

필요한 것: JDK 21, Android SDK(플랫폼 35, 빌드 도구 35.0.0). `android/local.properties`에 `sdk.dir=…`를 적거나 `ANDROID_HOME`을 둔다.

```bash
npm test
node tests/smoke.mjs
npm run apk                   # vite build → cap sync android → gradlew assembleRelease
```

결과는 `android/app/build/outputs/apk/release/app-release.apk`다. 올릴 때는 `gh-pages` 브랜치의 `apk/acorn-guard.apk`로 바꿔 넣는다.

### 서명 키

- 릴리스 서명은 `android/keystore.properties`(`storeFile`, `storePassword`, `keyAlias`, `keyPassword`)와 그 키 파일(`*.jks`)을 읽는다. 둘 다 git에 올리지 않는다(`android/.gitignore`).
- 파일이 없으면 디버그 키로 서명한다. 그래도 깔리지만, 서명이 다른 APK는 기존 앱 위에 덮어 깔 수 없다. 지우고 다시 깔면 저장이 사라진다. 다음 판도 덮어 깔리게 하려면 v2.0.0을 서명한 키(`acorn-guard-release.jks`, SHA-256 `775b0595…084e6c`)로 다시 서명한다.
- 이 컨테이너에서 Maven Central(`repo.maven.apache.org`)이 429를 돌려줄 때는 `~/.gradle/init.d/`에 구글의 Maven Central 미러(`maven-central.storage-download.googleapis.com/maven2/`)로 바꾸는 초기화 스크립트를 두고 빌드했다. 저장소의 빌드 설정은 그대로다.
