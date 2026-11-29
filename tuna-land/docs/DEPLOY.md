# 참치랜드: 배포

게임은 정적 파일뿐이다. 서버 코드도 데이터베이스도 없다. 빌드 결과를 아무 정적 호스팅에 올리면 된다.

빌드 결과(`npm run build` → `dist/`):

- `index.html`: 게임 전부(코드·스타일이 인라인).
- `public/`에서 그대로 복사된 파일: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `logo.webp`(시작 화면 간판), `og.jpg`(링크 미리보기 그림).

모든 경로는 상대 경로다(`vite.config.js`의 `base: './'`). 그래서 도메인 맨 위에도, 하위 경로(`/저장소이름/`)에도 그대로 올라간다.

## Firebase Hosting(공식 주소)

- 주소: <https://tuna-land.web.app/>
- 프로젝트 `nydad-labs`, 사이트 `tuna-land`. `.firebaserc`의 호스팅 대상 `tuna-land`가 이 사이트를 가리킨다.
- **호스팅만 쓴다.** Realtime Database·Firestore·Functions 같은 서버 기능은 쓰지 않는다. 배포 명령은 늘 `--only hosting:tuna-land`와 `--project nydad-labs`를 붙인다.
- `firebase.json`이 정하는 것:
  - `public: dist`.
  - 문서는 `Cache-Control: no-cache`(매번 다시 확인), 그림(png·jpg·webp·svg·ico)과 매니페스트는 하루 캐시.
  - 보안 헤더: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라·마이크·위치 끔), `Content-Security-Policy`.
  - CSP는 자기 출처와 Google Fonts(Jua 글꼴)만 연다. 스크립트가 HTML에 인라인이라 `script-src`에 `'unsafe-inline'`이 들어간다. `connect-src`는 `'self'`뿐이다.
- 같은 CSP가 `index.html`의 `<meta http-equiv="Content-Security-Policy">`에도 있다. 헤더 쪽에만 `frame-ancestors 'self'`가 더 붙는다(이 지시는 `<meta>`에서는 듣지 않는다). 둘 중 하나를 고치면 다른 것도 같이 고친다. `tests/pages.mjs`와 `tests/smoke.mjs`가 둘이 맞는지 본다.

### 순서

검사를 통과한 바로 그 파일을 올린다.

1. 검사하고, 빌드하고, 해시를 적는다. 검사 명령은 [TESTING.md](TESTING.md)에 있다.

   ```bash
   npm ci && npm test && npm run build
   OFFLINE=1 node tests/stagesmoke.mjs
   OFFLINE=1 node tests/reload-exploits.mjs
   OFFLINE=1 node tests/pages.mjs
   sha256sum dist/index.html
   ```

   CRLF로 받은 작업 폴더와 LF로 받은 작업 폴더는 빌드 해시가 다르다. 견줄 때는 같은 폴더에서 만든 빌드끼리 본다.

2. 미리보기 채널 `rc`에 올린다. 주소가 하나 나온다(`https://tuna-land--rc-….web.app`).

   ```bash
   npm run deploy:rc
   # = vite build && firebase hosting:channel:deploy rc --only tuna-land --project nydad-labs
   ```

   `deploy:rc`는 다시 빌드한다. 올라간 `index.html`의 해시가 1번과 같은지 본다(`curl -s <rc 주소>/ | sha256sum`).

3. 미리보기 주소에서 진짜 헤더로 확인한다.

   ```bash
   node tests/smoke.mjs https://tuna-land--rc-….web.app --headers
   ```

4. 되돌릴 때를 위해 지금 정식 버전을 적어 둔다(Firebase 콘솔 › Hosting › `tuna-land` › 출시 기록).

5. 미리보기의 파일을 그대로 정식 주소로 옮긴다.

   ```bash
   firebase hosting:clone tuna-land:rc tuna-land:live --project nydad-labs
   ```

6. 정식 주소를 확인한다.

   ```bash
   node tests/smoke.mjs https://tuna-land.web.app --headers
   ```

   그다음 폰에서 첫 판과 기록 링크를 열어 본다. 메신저의 링크 미리보기는 예전 그림을 한동안 기억할 수 있다.

7. 다 끝나면 미리보기 채널을 지워도 된다: `firebase hosting:channel:delete rc --site tuna-land --project nydad-labs --force`.

- 바로 올리기: `npm run deploy`(= `vite build && firebase deploy --only hosting:tuna-land --project nydad-labs`). 미리보기를 건너뛰고 다시 빌드하므로 급할 때만 쓰고 해시를 다시 본다.
- 되돌리기: 콘솔의 출시 기록에서 앞 버전을 '롤백'한다.
- 예전 주소는 새 주소의 같은 경로로 넘겨준다(301). 예전 주소로 받은 기록 링크도 새 주소에서 열린다. 그 예전 사이트에는 올리지 않는다.

## GitHub Pages 사본

같은 빌드를 <https://se-swdp.github.io/tuna-land/>에도 올린다. 소스 저장소는 private이라 빌드 파일만 담은 public 저장소 [se-swdp/tuna-land](https://github.com/se-swdp/tuna-land)(`main` 브랜치 뿌리, Jekyll 끔)에서 연다. 소스는 그 저장소에 올리지 않는다.

Firebase 공개판을 올린 뒤 같은 `dist/`로 갱신한다.

1. `dist/` 안의 파일과 빈 `.nojekyll`만 담아 커밋한다(앞 커밋을 부모로 둔다). 공개 저장소라 작성자는 GitHub noreply 주소로 한다.
2. `se-swdp/tuna-land`의 `main`에 push하면 Pages가 1~2분 안에 다시 빌드한다.
3. `curl -sSL --compressed https://se-swdp.github.io/tuna-land/ | sha256sum`이 `dist/index.html`과 같은지, `node tests/smoke.mjs https://se-swdp.github.io/tuna-land/`가 통과하는지 본다.

## play land 사이트

<https://nydad.github.io/play-land/tuna-land/>는 도토리 수비대와 함께 올리는 play land 사이트의 한 칸이다. 저장소 맨 위의 `hub/build.mjs`(`cd ../hub && npm run site`)가 이 게임을 `PLAY_LAND_SITE=1`로 빌드해 `site-dist/tuna-land/`에 넣는다. 이 값은 `vite.config.js`가 `__PLAY_LAND__`로 넘기고 `src/playland.js`만 읽는다.

- 사이트용 빌드는 허브의 서비스 워커(`../sw.js`)를 등록하고(https와 localhost에서만), 메뉴('처음부터 다시' 위)와 시작 화면에 허브로 돌아가는 `← play land` 단추를 단다. 누르면 진행을 저장하고 허브로 간다. 가로 폰(높이 480px 이하)에서는 메뉴 단추를 카드 왼쪽 위 구석에 둔다(한 줄을 더 쓰면 844×390에서 메뉴가 스크롤된다). 이 규칙도 `playland.js`가 사이트용 빌드에만 넣는다.
- 페이지의 매니페스트, 아이폰 아이콘과 이름은 `build.mjs`가 허브의 것으로 바꾼다. 이 게임 페이지에서 설치해도 'play land'가 깔린다.
- 규칙·밸런스는 따로 하는 빌드와 같다. 따로 하는 빌드(`npm run build`)에는 이 코드가 들어가지 않는다(빌드 결과가 같다).
- 허브의 서비스 워커는 Google Fonts의 Jua를 받을 때 같이 받아 둔다. 받아 둔 것 없이 인터넷이 끊기면 기본 글꼴로 돈다.
- 저장은 `nydad.github.io` 출처에 따로 남는다(공식 주소의 판과 이어지지 않는다).

## 출시 브랜치

공개판은 이력 없는 커밋 하나짜리 출시 브랜치와 같은 커밋의 태그로 남긴다. 개발 이력은 `tuna-land` 브랜치에 둔다. 출시 브랜치는 마지막 것 하나만 두고, 앞 판은 태그로 남긴다.

```bash
git switch tuna-land && git status --short       # 비어 있어야 한다
git checkout --orphan tuna-land-v4.0.0
git commit -m "Tuna Land v4.0.0"
git tag -a v4.0.0 -m "Tuna Land v4.0.0 (built from tuna-land <커밋>)"
git push origin tuna-land-v4.0.0 v4.0.0
git switch -f tuna-land
git push origin --delete tuna-land-v<앞 버전>     # 앞 판은 태그 v<앞 버전>에 같은 커밋으로 남는다
```

## 다른 정적 호스팅

다른 곳에 올리고 싶으면 아래만 지키면 된다.

### 올리는 법

1. `npm run build`.
2. `dist/` 안의 파일을 그대로 올린다. `index.html` 한 장과 `public/`에서 온 그림·아이콘·매니페스트가 전부다.
3. 하위 경로에 올려도 된다. 다만 주소 끝에 `/`가 있어야 상대 경로가 맞는다(`…/tuna-land`가 아니라 `…/tuna-land/`). GitHub Pages는 `/` 없는 주소를 `/` 있는 주소로 넘겨준다.

### 알아 둘 것

- **보안 정책**: 응답 헤더를 못 정하는 호스트에서도 `index.html`의 `<meta>` CSP가 같은 정책을 건다. 헤더로만 되는 것(`frame-ancestors`로 다른 사이트의 프레임 막기, `nosniff`, `Permissions-Policy`, 캐시 기간)은 그 호스트에서는 빠진다. 게임에는 큰 문제가 없다.
- **서버 라우팅이 필요 없다**: 페이지가 하나뿐이다. 기록 링크는 주소의 `#r=…` 조각에 들어 있어 서버로 가지 않는다. `404.html` 같은 꾀가 필요 없다.
- **기록 링크는 그 호스트로 돌아온다**: 링크는 게임을 연 주소를 따른다. 링크 미리보기(`og:url`, `og:image`)는 어느 호스트에서나 공식 주소 `https://tuna-land.web.app/`를 가리킨다.
- **저장은 출처(origin)마다 따로다**: 공식 주소에서 하던 판은 다른 호스트로 이어지지 않는다. `사용자.github.io/저장소/`는 같은 사용자의 다른 Pages 저장소와 출처 하나(localStorage 하나)를 함께 쓴다. 저장에는 비밀이 없지만 알아 둔다.
- **Jekyll**: 브랜치에서 바로 올리는 GitHub Pages는 Jekyll을 돌려 `_`나 `.`로 시작하는 파일을 뺀다. 지금 `dist/`에는 그런 파일이 없다. 생기면 빈 `.nojekyll` 파일을 같이 올린다. Actions로 올리는 Pages는 Jekyll을 돌리지 않는다.
- **글꼴**: Jua 글꼴은 Google Fonts에서 온다. 막혀 있으면 기본 글꼴로 돈다.
- **크기**: `index.html`은 2 MB 안팎이다. 그림과 매니페스트는 별도 파일이다.

### 올리기 전에 로컬에서 확인하기

```bash
npm run build
OFFLINE=1 node tests/pages.mjs                     # 헤더 없는 서버로 /tuna-land/ 아래에서, 그리고 file://로
```

`vite preview`로 하위 경로를 직접 띄워 볼 수도 있다.

```bash
npx vite preview --base /tuna-land/ --port 4173 --strictPort
node tests/smoke.mjs http://127.0.0.1:4173/tuna-land            # --headers 없이: 헤더는 보지 않는다
```

올린 뒤에는 `node tests/smoke.mjs <올린 주소>`로 아이콘·콘솔 에러·첫 진행을 본다.
