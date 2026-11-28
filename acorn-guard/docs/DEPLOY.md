# 도토리 수비대: 배포

게임은 정적 파일뿐이다. 서버 코드도 데이터베이스도 없다. 빌드 결과를 정적 호스팅에 올리면 된다.

빌드 결과(`npm run build` → `dist/`):

- `index.html`: 게임 전부(코드·스타일 인라인).
- `public/`에서 그대로 복사된 파일: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `logo.webp`(시작 화면 간판), `og.jpg`(링크 미리보기 그림), `jua.woff2`(글꼴)와 `Jua-OFL.txt`.

모든 경로는 상대 경로다(`base: './'`). 도메인 맨 위에도, 하위 경로에도 그대로 올라간다. 글꼴까지 함께 들어 있어 게임이 바깥으로 보내는 요청이 없다.

## Firebase Hosting(공식 주소)

- 주소: <https://acorn-guard.web.app/>
- 프로젝트 `nydad-labs`, 사이트 `acorn-guard`. `.firebaserc`의 호스팅 대상 `acorn-guard`가 이 사이트를 가리킨다. 참치랜드와 같은 프로젝트의 다른 사이트다.
- **호스팅만 쓴다.** 정식 배포에는 `--only hosting:acorn-guard`, 미리 보기 채널에는 `--only acorn-guard`를 쓴다. 프로젝트는 둘 다 `nydad-labs`다.
- `firebase.json`이 정하는 것:
  - `public: dist`.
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
firebase deploy --only hosting:acorn-guard --project nydad-labs
```

`npm run deploy`는 빌드와 배포를 한 번에 한다(검사는 따로 먼저 돌린다). 올린 뒤에는 주소를 열어 시작 화면이 뜨는지, 콘솔 에러가 없는지 본다.

### 미리 보기 채널

검사를 마친 `dist/`를 `playtest` 채널에 올린다. 명령이 출력한 주소로 접속할 수 있고, 미리 보기는 7일 뒤 만료된다.

```bash
firebase hosting:channel:deploy playtest --only acorn-guard --project nydad-labs --expires 7d
```

## 다른 정적 호스팅

`dist/`를 통째로 올린다. GitHub Pages라면 저장소 하위 경로에서도 그대로 돈다. `file://`로 직접 열면 브라우저에 따라 모듈·저장이 막힐 수 있으니 `npm run preview`나 정적 서버로 연다.
