# 서드파티 고지 (Third-party notices)

슝달 썰매(Swoosh Otter)의 빌드(`dist/index.html`)에는 다음 오픈 소스가 들어 있다.
This build bundles the following open-source software.

| 이름 | 버전 | 라이선스 | 쓰는 곳 |
| --- | --- | --- | --- |
| three.js | 0.186.1 | MIT | 3D 그리기(BufferGeometryUtils 포함) |
| Jua 글꼴 | (Google Fonts) | SIL Open Font License 1.1 | 화면 글씨. 게임이 쓰는 글자만 남긴 사본(`src/jua-ui.woff2`)이 빌드 안에 들어 있다. 라이선스 전문은 `public/Jua-OFL.txt` |

Vite 6.4.5(MIT), vite-plugin-singlefile 2.1.0(MIT), Playwright 1.64.1(Apache-2.0)은 빌드와 검사에만 쓴다.
글꼴을 줄이는 `scripts/subset-font.py`는 fontTools(MIT)와 brotli(MIT)를 쓰고, 빌드에는 들어가지 않는다.

이 게임의 3D 모델, 텍스처, 소리, 노래, 아이콘, 허브 배너(`public/logo.webp`, `scripts/make-logo.mjs`가 게임 화면에서 굽는다)는 이 저장소의 코드로 만들었다.

게임 자체의 라이선스는 정해지지 않았다.

## 라이선스 전문

### three.js (MIT)

```text
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### Jua (SIL OFL 1.1)

`public/Jua-OFL.txt`에 전문이 있다. 사이트 빌드에서는 `swoosh-otter/Jua-OFL.txt`로 함께 올라간다.
