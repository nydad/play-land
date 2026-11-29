# 참치랜드 (Tuna Land)

얼음 바다 옆 작은 캠프에서 시작해 참치랜드를 만드는 3D 아케이드 경영 게임이다. 참치를 잡아 레이저 고리로 손질하고, 손님에게 팔고, 번 돈으로 설비를 사서 캠프를 키운다. 캠프는 여섯 단계를 거쳐 시장, 왕국, 파티장, 나라가 되고 마지막 페스티벌에서 참치랜드가 된다. 폰과 PC의 브라우저에서 돌고, 화면 글은 모두 한국어다.

- 플레이: <https://tuna-land.web.app/> (GitHub Pages 사본: <https://se-swdp.github.io/tuna-land/>, play land: <https://nydad.github.io/play-land/tuna-land/>)
- 버전: **4.1.0**. 바뀐 것은 [CHANGELOG.md](CHANGELOG.md)에 있다.

## 조작

할 일은 셋뿐이다. 걷기, 나르기, 발판에 서기. 놀이 중에 무엇을 고르는 창은 없다.

- **걷기**: 화면 아무 데나 누르고 끌면 그 자리에 조이스틱이 생긴다. PC는 WASD나 방향키.
- **나르기**: 더미 옆에 잠깐 서 있으면 품에 쌓인다. 받는 칸을 밟으면 내려놓는다.
- **발판에 서기**: 값이 적힌 패드에 서 있으면 돈이 들어가고, 다 차면 설비가 선다. 작살·도마·말이대 같은 일 발판은 서 있는 동안 일한다.
- **메뉴(⏸)**: 계속하기, 캠프 계획(해금 차례), 처음부터 다시, 설정(화면 거리, 닉네임).

## 여섯 단계

| 단계 | 이름 | 하는 일 | 끝 |
| --- | --- | --- | --- |
| 1 | 참치 캠프 | 참치를 잡아 스테이크·꼬치·구이·덮밥을 판다 | 참치 축제 |
| 2 | 부두 시장 | 시장에서 초밥을 팔고, 항구에서 상자를 수출선에 싣는다 | 참치 박람회 |
| 3 | 참치 왕국 | 바다에서 솟은 섬에서 참다랑어를 키워 대뱃살을 판다 | 대관식 |
| 4 | 참치 파티 | 스테이크를 김밥으로 말고, 구이와 초밥으로 모둠을 차려 파티 타임에 판다 | 왕의 파티 |
| 5 | 참치 나라 | 잡은 고래를 고래 부두에서 굽고, 손님 배에 참치캔·고래 스테이크·모둠을 싣는다 | 참치 나라의 날 |
| 6 | 참치 페스티벌 | 모둠·고래 스테이크·통구이 세 코스를 연회 손님과 임금님 시식회에 낸다 | 대연회 |

규칙과 단계마다의 조건은 [docs/GAME.md](docs/GAME.md)에 있다.

진행은 이 브라우저에 저절로 저장된다. 서버도 순위표도 없다. 단계를 끝내면 완성 카드의 **기록 자랑하기**로 닉네임과 단계 시간, 총 매출, 잡은 참치 수를 링크 하나에 담아 보낸다.

## 실행과 빌드

Node.js 20 또는 22 이상이 필요하다.

```bash
npm ci
npm run dev        # 개발 서버
npm run build      # dist/: index.html 한 장 + 아이콘·매니페스트·간판·미리보기 그림
npm run preview    # 빌드 결과를 로컬에서 띄운다
```

빌드 결과는 코드와 스타일이 모두 들어간 HTML 한 장이다. 경로가 모두 상대 경로라 어느 폴더에 올려도 돈다.

## 검사

```bash
npm test                                  # 브라우저 없는 해금표 검사
npx playwright install chromium           # 브라우저 검사 전에 한 번
npm run build
OFFLINE=1 node tests/stagesmoke.mjs       # 여섯 단계 빠른 연기 검사
OFFLINE=1 ONLY=Z4 node tests/regress.mjs  # 회귀 검사 한 구역
```

나머지 검사와 Windows PowerShell 명령은 [docs/TESTING.md](docs/TESTING.md)에 있다.

## 배포

공식 주소는 Firebase Hosting이고, 같은 빌드를 GitHub Pages 사본에도 올린다. 순서는 [docs/DEPLOY.md](docs/DEPLOY.md)에 있다.

## 만든 것과 쓴 것

- 캐릭터·모델·텍스처·UI·소리는 모두 이 저장소의 코드로 만들었다. 그림 파일은 시작 화면 간판, 아이콘, 링크 미리보기 그림뿐이다.
- 라이브러리: three(MIT), postprocessing(Zlib), n8ao(ISC / CC0 1.0). 개발용으로 vite, vite-plugin-singlefile(MIT), playwright(Apache-2.0).
- 글꼴 Jua(SIL OFL 1.1)는 Google Fonts에서 불러온다. 게임이 바깥에 보내는 요청은 이것뿐이다.
- 고지 전문은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있다.

## 문서

- [docs/GAME.md](docs/GAME.md): 이야기, 여섯 단계, 규칙
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): 코드 구조, 단계 모듈, 저장
- [docs/TESTING.md](docs/TESTING.md): 검사와 돌리는 법
- [docs/DEPLOY.md](docs/DEPLOY.md): Firebase Hosting, GitHub Pages 사본, 다른 정적 호스팅

## 라이선스

정해지지 않음.
