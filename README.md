# play-land

브라우저에서 바로 하는 게임 모음이다. 게임마다 폴더가 하나씩 있고, 빌드·검사·배포는 그 폴더 안에서 따로 한다.

| 게임 | 폴더 | 한 줄 | 플레이 |
| --- | --- | --- | --- |
| 참치랜드 (Tuna Land) | [tuna-land/](tuna-land/) | 참치를 잡아 손질하고 팔아서 작은 캠프를 참치랜드로 키우는 3D 아케이드 경영 게임 | <https://tuna-land.web.app/> |
| 도토리 수비대 (Acorn Guard) | [acorn-guard/](acorn-guard/) | v2.0.0 · 가을 숲에서 도토리를 줍고 초소를 키우는 3D 타워 디펜스. 다섯 장(약 1시간)을 지나 대왕 곰에게서 곳간을 지킨다. 후반은 길마다 맞는 초소와 운이 함께 승패를 가른다 | <https://nydad.github.io/play-land/acorn-guard/> (GitHub Pages, v2.0.0) · [안드로이드 APK](https://nydad.github.io/play-land/apk/acorn-guard.apk) · <https://acorn-defense.web.app/> (Firebase, 이전 판) |

게임을 띄우는 법은 각 폴더의 README에 있다. 참치랜드라면(도토리 수비대는 `cd acorn-guard`):

```bash
cd tuna-land
npm ci
npm run dev
```
