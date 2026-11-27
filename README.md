# play-land

브라우저에서 바로 하는 게임 모음이다. 게임마다 폴더가 하나씩 있고, 빌드·검사·배포는 그 폴더 안에서 따로 한다.

| 게임 | 폴더 | 한 줄 | 플레이 |
| --- | --- | --- | --- |
| 참치랜드 (Tuna Land) | [tuna-land/](tuna-land/) | 참치를 잡아 손질하고 팔아서 작은 캠프를 참치랜드로 키우는 3D 아케이드 경영 게임 | <https://tuna-land.web.app/> |

게임을 띄우는 법은 각 폴더의 README에 있다. 참치랜드라면:

```bash
cd tuna-land
npm ci
npm run dev
```
