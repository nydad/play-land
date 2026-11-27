# 도토리 수비대: 배포

게임은 정적 파일뿐이다. 서버 코드도 데이터베이스도 없다. 빌드 결과를 아무 정적 호스팅에 올리면 된다. **아직 어디에도 올리지 않았다.**

빌드 결과(`npm run build` → `dist/`):

- `index.html`: 게임 전부(코드·스타일 인라인).
- `public/`에서 그대로 복사된 파일: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `logo.webp`(시작 화면 간판), `og.jpg`(링크 미리보기 그림), `jua.woff2`(글꼴)와 `Jua-OFL.txt`.

모든 경로는 상대 경로다(`base: './'`). 도메인 맨 위에도, 하위 경로에도 그대로 올라간다. 글꼴까지 함께 들어 있어 바깥으로 나가는 요청이 없다.

## Firebase Hosting으로 올릴 때

`firebase.json`은 참치랜드와 같은 헤더(캐시, nosniff, Referrer-Policy, Permissions-Policy, CSP)를 쓰고 호스팅 대상 이름은 `acorn-guard`다. 사이트를 새로 만들고 대상에 묶은 뒤 올린다.

```bash
firebase hosting:sites:create acorn-guard --project nydad-labs     # 사이트 이름은 바꿔도 된다
firebase target:apply hosting acorn-guard acorn-guard --project nydad-labs
npm test && npm run build && node tests/smoke.mjs
firebase deploy --only hosting:acorn-guard --project nydad-labs
```

- 프로젝트 이름(`nydad-labs`)은 참치랜드가 쓰는 것을 예로 적었다. 다른 프로젝트에 올려도 된다.
- 올린 뒤 `og:image`를 절대 주소로 바꾸면 메신저 미리보기가 더 잘 뜬다(`index.html`의 `og.jpg` → `https://<주소>/og.jpg`).

## 다른 정적 호스팅

`dist/`를 통째로 올린다. GitHub Pages라면 저장소 하위 경로에서도 그대로 돈다. `file://`로 직접 열면 브라우저에 따라 모듈·저장이 막힐 수 있으니 `npm run preview`나 정적 서버로 연다.
